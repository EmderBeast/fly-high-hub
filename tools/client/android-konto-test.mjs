// The game account from the Android app: whose is it? Up to 2.6.4 the app did not say it, since 2.7.0 it does (game_uid). Every player must have one
// account in the CC simulator, with the teams he has made, whatever happens around the update. Runs hub/android-sync.js, cc/konten.js, cc/kontotake.js,
// scan/konto.js and the server on node:sqlite, with made-up players:  node tools/client/android-konto-test.mjs
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import vm from "node:vm";
import assert from "node:assert/strict";
import { fakeD1 } from "./d1.mjs";
import { onRequest } from "../../functions/api/client/[[path]].js";
const K = createRequire(import.meta.url)("../../scan/konto.js"), src = f => readFileSync(new URL("../../" + f, import.meta.url), "utf8");
let open = 0;   // questions to the server without an answer yet
const tick = async () => { for (let i = 0; i < 20; i++) { await new Promise(r => setImmediate(r)); if (open) i = 0; } };
const sha = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, "0")).join("");
let now = Date.parse("2026-12-24"); Date.now = () => ++now;
// localStorage as in the browser: the values are its own properties
const storage = () => Object.create({ getItem(k) { return Object.hasOwn(this, k) ? this[k] : null; }, setItem(k, v) { this[k] = String(v); }, removeItem(k) { delete this[k]; } });

// One login in the game. All players have the same characters, but every card has a number of its own, and the low ones are used up and replaced.
// has: so many potentials, raised: so often since the login before, full: they came with the login
const vint = v => { const o = []; for (v = BigInt(v); v > 127n; v >>= 7n) o.push(Number(v & 127n) | 128); return [...o, Number(v)]; };
const num = (n, v) => [...vint(n << 3), ...vint(v)], part = (n, b) => [...vint(n << 3 | 2), ...vint(b.length), ...b], b64 = x => Buffer.from(x).toString("base64");
function capOf(player, says, { slow = 0, full = true, has = 40, raised = 0 } = {}) {
  const t = Date.now() - slow, cards = Array.from({ length: 30 }, (_, i) => part(1, part(1, [...num(1, BigInt(player) * 10n ** 15n + BigInt(i < 15 ? i : t % 1e9 * 100 + i)), ...num(3, 1101 + i), ...num(4, i < 15 ? 80 - i : 1)])));
  return { hfhcap: 1, src: "app", t, msgs: { "0901": b64(cards.flat()), ...(full ? { "1801": b64(JSON.stringify([has, raised])) } : {}) }, ...(says ? { game_uid: player } : {}) };
}
const owner = cap => String(BigInt(K.cardIds(cap)[0]) / 10n ** 15n), SLOTS = ["I", "II", "III", "IV", "V", "VI"];
// ... and what is read from it. Potentials: one looks the same for all players, one in ten is used up and replaced, four characters wear theirs
function scanOf(cap) {
  const [has, raised] = cap.msgs["1801"] ? JSON.parse(Buffer.from(cap.msgs["1801"], "base64")) : [0, 0], pots = Array.from({ length: has }, (_, i) =>
    ({ slot: SLOTS[i % 6], set: "s" + i % 7, main: "m", lv: raised * 3, rolls: { ["of " + (i ? owner(cap) : "all")]: 1 + raised, ["b" + (i < 36 ? i : cap.t)]: 1 } }));
  return { t: cap.t, of: owner(cap), res: { spTickets: 5, ...(cap.msgs["1801"] ? { diamonds: +owner(cap) } : {}) }, players: [0, 1, 2, 3].map(i => ({ id: 1101 + i, pots: pots.slice(i * 6, i * 6 + 6) })), pots: cap.msgs["1801"] && pots.slice(24) };
}
const reader = { ...K, formations: null, toScan: cap => ({ scan: scanOf(cap), info: {} }) };

const { db, raw } = fakeD1({ slow: false }), env = { ACCOUNTS_DB: db, DISCORD_CLIENT_ID: "x", DISCORD_CLIENT_SECRET: "x" };
raw.exec("CREATE TABLE users (id TEXT PRIMARY KEY, name TEXT, avatar TEXT)"); raw.exec("CREATE TABLE sessions (th TEXT PRIMARY KEY, uid TEXT, expires INTEGER)");
let hubs = 0;
async function hubAccount() {
  const id = "u" + ++hubs;
  raw.prepare("INSERT INTO users VALUES (?,?,?)").run(id, "Player", ""); raw.prepare("INSERT INTO sessions VALUES (?,?,?)").run(await sha("test-" + id), id, now + 6e9);
  return id;
}
const server = (id, path, init = {}) => { open++; return onRequest({ env, request: new Request("https://x" + path, { method: init.method || "GET", headers: { origin: "https://x", cookie: id ? "hfh_s=test-" + id : "", "content-type": "application/json" }, body: init.body }) }).then(r => { r.headers.set("date", new Date(now).toUTCString()); return r; }).finally(() => open--); };
const upload = async (id, player, o) => {   // from another device
  const r = await server(id, "/api/client/konto/mobile", { method: "POST", body: JSON.stringify({ account: id, consent: true, region: "gl", game_uid: player, cap: capOf(player, false, o) }) }); assert.ok(r.ok); return (await r.json()).id;
};
// what is saved in a Hub account; "phone" is what came before the app said the number. The first table comes with the first question to the server
const saved = id => !raw.prepare("SELECT 1 FROM sqlite_master WHERE name = 'client_caps'").get() ? [] : raw.prepare("SELECT game_uid AS k, COUNT(*) AS n FROM client_caps WHERE uid = ? GROUP BY k ORDER BY MIN(id)").all(id).map(r => [r.k.replace(/^android-[a-f0-9]{12}$/, "phone"), r.n]);

// A device with the Hub open. id: signed in to this Hub account; saving: "Save automatically" is on; slow: how far its clock is behind; shared: all tabs of
// the simulator have the same potentials
async function device(id, { saving = true, slow = 0, shared = false } = {}) {
  let user = id, online = true, broken = 0, saves = 0, what, held, konto = reader, cc;
  const never = new Promise(() => {}), hub = (path, init) => /capmap/.test(path) && !what?.test(path) ? Promise.resolve(new Response("{}")) : !online ? init?.body ? Promise.reject(new Error("offline")) : never
    : what?.test(path) && broken-- > 0 ? Promise.resolve(new Response("", { status: 500 })) : /capmap/.test(path) ? Promise.resolve(new Response("{}"))
    : held && /konto\?id=/.test(path) ? held.then(() => server(user, path, init)) : server(user, path, init);
  const local = storage(), session = storage(), heard = {}, top = { addEventListener: (k, f) => heard[k] = f };
  let on = {}; const document = { visibilityState: "visible", getElementById: () => ({ classList: { contains: () => true }, querySelector: () => null }), addEventListener(k, f) { (on[k] ||= []).push(f); }, removeEventListener() {},
    createElement: () => ({}), head: { appendChild(tag) { if (/scan\/konto\.js/.test(tag.src)) { cc.HFHKonto = konto; tag.onload(); } } }, querySelector: () => null, documentElement: { lang: "en" } };
  vm.runInNewContext(src("hub/android-sync.js"), { window: top, document, MutationObserver: class { observe() {} disconnect() {} }, localStorage: local, sessionStorage: session, crypto, fetch: hub, setTimeout() {}, clearTimeout() {} });
  // the simulator's accounts, switched as it does it: what the player has made belongs to the account. of: whose cards are in it
  const said = [], accounts = { cur: "a1", list: [{ id: "a1", name: "Main" }], data: { a1: { roster: {} } } }, current = () => accounts.data[accounts.cur];
  const ui = { S: { accounts, prof: "mine", potShared: shared, profiles: { get mine() { return current(); } } }, saveAccounts() { saves++; }, accPr: a => accounts.data[a.id], ownIds: pr => new Set(pr.own?.chars), ownStamp() {}, cardBare: r => !r.pot, locked: () => false, switchLock: () => false, newAccountProfile: () => ({ roster: {} }), teamMembers: t => t.members,
    toast: (...text) => /^Account taken/.test(text[0]) || said.push(text.join(": ")), ch: () => true, accCur: () => accounts.list.find(x => x.id === accounts.cur), switchAccount(to) { accounts.cur = to; HFH.kontenSwitched?.(); return true; },
    accountImport({ players, pots, of, t }) {
      const circle = l => ({ own: true, slots: l.map(({ slot, rolls, ...q }) => ({ ...q, subs: rolls })) });
      Object.assign(current(), { roster: Object.fromEntries(players.map(p => [p.id, { lv: 80, pot: circle(p.pots) }])), of, t });
      if (pots) Object.assign(current(), { pots: { list: shared ? pots : [...pots, ...players.flatMap(p => p.pots)] }, potTabInit: !shared });
    } };
  const HFH = { ccApi: () => ui, POT_SLOTS: SLOTS };
  let sync;
  const page = async () => {   // the page is opened (again), what the one before still waits for is gone
    on = {}; const me = {}, fetch = (path, init) => hub(String(path), init).then(r => me.cc === cc ? r : never);
    sync = top.createAndroidSync({ user: () => user ? { id: user } : null, ready: Promise.resolve(), open() {}, render() {}, de: () => false,
      saved: (active, sourceTime) => { local.setItem("hfh:konto:active", JSON.stringify({ ...active, sourceTime })); heard["android-saved"]?.({ detail: { active, sourceTime } }); } });   // as hub/account.js
    top.HFHAccount = { android: sync };
    cc = me.cc = vm.createContext({ parent: top, HFH, Date: class extends Date { static now() { return now - slow; } }, URL, location: { href: "https://x/cc/" }, console: { warn() {} }, localStorage: local, document, setInterval() {}, clearInterval() {}, setTimeout: (f, ms) => ms < 1000 ? setImmediate(f) : setTimeout(f, 200), addEventListener() {}, fetch });
    cc.window = cc; for (const f of ["hub/klar.js", "cc/konten.js", "cc/kontotake.js"]) vm.runInContext(src(f), cc);
    const looked = cc.HFHKonten.refresh(true); if (online) await looked; await tick();
  };
  const sent = async () => { do await tick(); while (/Saving to the Hub/.test(sync.html())); await tick(); };   // ... and the simulator has heard of it
  const handOver = async cap => { local.setItem("hfh:konto:cap", JSON.stringify(cap)); await cc.HFHKontoTake.check(); await sent(); };
  await page();
  if (saving && id) { sync.action("android-on"); await tick(); }
  return { id, local, accounts, open: current, top, said, get saves() { return saves; },   // how often the simulator's accounts were saved
    // the menu below the account: the captures it offers, "" is always the newest. As in the browser, choosing what stands there already says nothing
    async pick(id) {
      const all = HFH.kontenRow(ui.accCur(), true).match(/<option[^>]*>/g), one = all.find(o => o.includes(`value="${id}"`)); assert.ok(one, "the menu offers it"); if (one === (all.find(o => /selected/.test(o)) || all[0])) return;
      const box = { value: id, addEventListener: (k, f) => { box[k] = f; } }; HFH.kontenBind({ querySelector: s => s === "#accCap" ? box : null }); await box.change(); await tick();
    },
    menu: () => [...HFH.kontenRow(ui.accCur(), true).matchAll(/value="(\d*)"/g)].map(m => m[1]), save: async () => { sync.action("android-on"); await sent(); }, look: () => cc.HFHKonten.refresh(true),
    // the Hub answers this question with an error so often; no captures come until the function it gives is called; no net
    breaks: (times = 1, path = /konto\?id=/) => { broken = times; what = path; }, hold: () => { let go; held = new Promise(ok => { go = () => { held = null; ok(); }; }); return go; }, offline: (off = true) => { online = !off; },
    // read: the copy of scan/konto.js it has
    page: async (as = user, read = konto) => { user = as; konto = read; await page(); },
    copy: other => { Object.assign(accounts, structuredClone(other.accounts)); },   // the simulator's accounts come with the Hub account (hub/account.js)
    choose: a => a && ui.switchAccount(a.id),
    // a scan of the HFH-Bot in "Export / Import", and "Load into CC Simulator" on /client/accounts/, the newest capture under this number
    scan: player => { on.click.forEach(f => f({ target: { closest: s => s === "#ioimport" ? {} : null } })); ui.accountImport(scanOf(capOf(player))); },
    async load(player) { const { id } = raw.prepare("SELECT id FROM client_caps WHERE uid = ? AND game_uid = ? ORDER BY id DESC").get(user, player); await handOver(await (await server(user, "/api/client/konto?id=" + id)).json()); },
    // the app hands over what it read: whose is it, take the cards over, offer them to the Hub account. Gives the account that is open then. says: the app says the player's number
    async login(player, says = true, o) {
      now += 6e4; await handOver(capOf(player, says, { slow, ...o }));
      assert.equal(current().of, player); assert.ok([undefined, "team of " + player].includes(current().team), "never in the account of somebody else");
      return current();
    } };
}
// somebody plays on the phone with the app up to 2.6.4, and what it reads comes from there: under the number of the phone
const viaPhone = async (id, player, o) => { const c = await upload(id, player, o); raw.prepare("UPDATE client_caps SET game_uid = (SELECT game_uid FROM client_caps WHERE uid = ? AND game_uid LIKE 'android-%') WHERE id = ?").run(id, c); return c; };
const teamOf = async (p, player, says) => (await p.login(player, says)).team;
// A player with the app up to 2.6.4 who has made a team. What tells whose account it is: the cards, noted at a login since 24.12.2026, or for a login
// before that the potentials, or nothing: he has none
async function before(by, id, o) {
  const p = await device(id === undefined ? await hubAccount() : id, o);
  await p.login("111", false); await p.login("111", false); p.open().team = "team of 111";
  if (by !== "cards") p.accounts.list.forEach(a => delete a.cards);
  if (by === "nothing") delete p.open().pots;
  return p;
}

for (const by of (process.env.BY || "cards potentials nothing").split(" ")) {
  for (const [who, id, o, inHub] of [["a guest", null, {}, []], ["not saving", undefined, { saving: false }, []], ["saving", undefined, {}, [["phone", 2], ["111", 3]]]]) {
    const p = await before(by, id, o);
    for (let i = 0; i < 3; i++) {   // the update, the same player
      if (i === 2) await p.page();
      assert.equal(await teamOf(p, "111"), "team of 111", who + ": his team is open after the update, login " + (i + 1));
      await p.look(); assert.equal(p.accounts.list.length, 1, who + ": still one account");
    }
    assert.deepEqual(saved(p.id), inHub, who + ": what is new stands under his number in the Hub, as from the PC");
    if (inHub.length) assert.equal(p.accounts.list[0].game?.key, "gl:111");
    // now and then the app cannot read whose it is, and somebody else plays on this phone, too: everybody keeps his account
    for (const [player, says] of [["111", false], ["111"], ["111", false], ["222"], ["111"], ["222", false], ["222"], ["333", false], ["333", false], ["111", false], ["333"], ["222"]]) {
      const his = await p.login(player, says); if (player !== "111") his.team = "team of " + player; else assert.equal(his.team, "team of 111");
    }
    await p.page(); await p.look(); assert.equal(p.accounts.list.length, 3, who + ": one account for each of the three");
  }
  { // the session has run out, or the Hub does not answer, when the updated app hands over for the first time
    for (const gone of [p => p.page(null), p => p.offline()]) {
      const p = await before(by); await gone(p);
      assert.equal(await teamOf(p, "111"), "team of 111"); assert.equal(p.accounts.list.length, 1);
    }
  }
  { // nothing was saved before the update, and he turns it on later
    const p = await before(by, undefined, { saving: false }); await p.login("111"); await p.save();
    assert.equal(await teamOf(p, "111"), "team of 111"); assert.deepEqual([p.accounts.list.length, saved(p.id)], [1, [["111", 2]]]);
  }
  { // a new phone, or the app is new on it: the simulator's accounts come with the Hub account, the phone's own notes are gone. First after the update, then before it
    for (const updated of [true, false]) for (const first of by === "nothing" && !updated ? ["111"] : ["111", "222"]) {
      const p = await before(by); if (updated) await p.login("111");
      const q = await device(p.id); q.copy(p);
      if (first === "222") assert.equal(await teamOf(q, "222"), undefined);
      assert.equal(await teamOf(q, "111"), "team of 111"); await q.look();
      assert.equal(q.accounts.list.length, first === "222" ? 2 : 1, "also what was saved from the phone before the update belongs to him");
    }
  }
  { // ... and a new phone that still has the old app
    const p = await before(by), q = await device(p.id); q.copy(p);
    for (let i = 0; i < 2; i++) { assert.equal(await teamOf(q, "111", false), "team of 111"); await q.look(); assert.equal(q.accounts.list.length, 1); }
  }
  if (by !== "nothing") { // nothing was saved from the phone, and then the PC client saves him: the simulator's accounts are on the PC, too
    const p = await before(by, undefined, { saving: false }), pc = await device(p.id, { saving: false }); pc.copy(p);
    await upload(p.id, "111"); await pc.look();
    assert.deepEqual([pc.accounts.list.length, pc.accounts.list[0].game?.key, pc.open().team], [1, "gl:111", "team of 111"]);
  }
  { // the Hub is open on the PC, too, and hears of the player's number before the phone's accounts have arrived there: both do the same
    const p = await before(by), pc = await device(p.id, { saving: false }); pc.copy(p);
    await p.login("111"); await pc.look();
    if (by !== "nothing") assert.deepEqual([pc.accounts.list.length, pc.accounts.list[0].game?.key, pc.open().team, pc.open().of], [1, "gl:111", "team of 111", "111"]);
    p.copy(pc); assert.equal(await teamOf(p, "111"), "team of 111"); assert.equal(p.accounts.list.length, 1);
  }
  { // a guest signs in, and his Hub account knows him from the PC
    const p = await before(by, null); await p.login("111");
    const id = await hubAccount(); await upload(id, "111"); await p.page(id);
    assert.deepEqual([p.accounts.list.length, p.accounts.list[0].game?.key, p.open().team], [1, "gl:111", "team of 111"]);
    assert.equal(await teamOf(p, "111"), "team of 111"); assert.equal(p.accounts.list.length, 1);
  }
  { // two Hub accounts on one phone, each with its own simulator accounts
    const a = await before(by), b = await before(by);
    for (const k of Object.keys(b.local)) if (k.startsWith("hfh:acct:")) a.local.setItem(k, b.local[k]);
    const mine = structuredClone(a.accounts); a.copy(b); await a.page(b.id);
    assert.equal(await teamOf(a, "111"), "team of 111"); assert.equal(a.accounts.list.length, 1);
    Object.assign(a.accounts, mine); await a.page(a.id);
    assert.equal(await teamOf(a, "111"), "team of 111"); assert.equal(a.accounts.list.length, 1);
  }
  if (by !== "nothing") { // he has a second account by his number already, from the PC or from app 2.7.0 before this was repaired: he stays in the one that is open
    for (const instance of ["Android", "LDPlayer"]) {
      const p = await before(by); await upload(p.id, "111");
      p.accounts.list.push({ id: "new", name: "", game: { key: "gl:111", instance, capId: 1 } }); p.accounts.data.new = { roster: {}, since: "then" };
      assert.equal(await teamOf(p, "111"), "team of 111");
      now += 36e5; await upload(p.id, "111"); const { t } = p.open(); await p.look(); assert.ok(p.open().t > t, "and what comes from the PC later goes in there, too");
      p.choose({ id: "new" }); await tick(); assert.ok(p.open().t > t, "as into the other one"); assert.equal((await p.login("111")).since, "then");
      assert.equal(await teamOf(p, "222"), undefined, "nobody else gets one of the two"); assert.equal((await p.login("111")).of, "111");
      await p.look(); assert.equal(p.accounts.list.length, 3);
    }
  }
  { // ... but one that nobody has ever opened, which the simulator only made because the PC client saves him, too, gives way to the one with his teams
    for (const go of [p => p.login("111"), p => p.look()]) {
      const p = await before(by); await upload(p.id, "111");
      p.accounts.list.push({ id: "g2", name: "LDPlayer", game: { key: "gl:111", instance: "LDPlayer", capId: null, capT: 0 } }); p.accounts.data.g2 = { roster: {} };
      await go(p); assert.equal(await teamOf(p, "111"), "team of 111"); assert.equal(p.accounts.list.length, 1);
    }
  }
  { // ... if there is really nothing in it, also when somebody has looked at it: then it holds what the simulator itself puts in
    const looked = { cur: 2, roster: {}, coll: { def: 0, lv: {} }, coachCfg: {}, bstar: {}, coaches: [], pots: { list: [] }, potTabInit: true, own: { chars: [], mems: {} }, cheer: { on: true, list: [{ id: "aoba", own: false, stars: 1 }] }, teams: [{ name: "Team 1", team: { members: [] } }] };
    for (const made of [{}, { teams: [{ team: { members: [1101] } }] }, { own: { chars: [1101], mems: {} } }, { own: { chars: [], mems: { 30: 5 } } }, { presets: { 1101: [{ name: "mine" }] } }, { cheer: { list: [{ id: "aoba", own: true }] } }]) {
      const p = await before(by); await upload(p.id, "111");
      p.accounts.list.push({ id: "hand", name: "LDPlayer", game: { key: "gl:111", instance: "LDPlayer", capId: null, capT: 0 } }); p.accounts.data.hand = { ...looked, ...made };
      await p.login("111"); await p.look(); assert.equal(!!p.accounts.data.hand, Object.keys(made).length > 0, "made by hand: " + JSON.stringify(made)); assert.equal(p.accounts.list.length, Object.keys(made).length ? 2 : 1);
    }
  }
  { // the simulator has lost the account, the captures are still in the Hub: nobody else gets what comes from them
    const p = await before(by); Object.assign(p.accounts, { cur: "a1", list: [{ id: "a1", name: "Main" }], data: { a1: { roster: {} } } });
    await p.login("111"); await p.look(); (await p.login("222")).team = "team of 222"; await p.look();
    for (const a of p.accounts.list) { p.choose(a); await tick(); assert.ok(!p.open().team || p.open().of === "222"); }
  }
}
{ // two players on one phone with the old app: since the Hub knows the cards, each has his own account, also on the PC, where the newest capture is of the other one
  const p = await before("cards"); (await p.login("222", false)).team = "team of 222";
  const pc = await device(p.id, { saving: false }); pc.copy(p); pc.choose(pc.accounts.list[0]); await pc.look(); await tick();
  assert.deepEqual([pc.open().team, pc.open().of], ["team of 111", "111"]);
  const { t } = await p.login("111", false); await p.login("222", false); await pc.look(); await tick();
  assert.deepEqual([pc.open().team, pc.open().of, pc.open().t], ["team of 111", "111", t], "the newest one of his own");
  for (const player of ["222", "111", "222"]) assert.equal(await teamOf(p, player), "team of " + player);
  await p.look(); assert.equal(p.accounts.list.length, 2);
}
{ // ... and they stay out of his menu when the next one is saved before this device has the list of captures
  const p = await before("cards"); await p.login("222", false); await p.login("222", false); await p.look();
  const menu = () => { p.choose({ id: "a1" }); return p.menu(); }, own = menu(); assert.equal(own.length, 2);
  p.breaks(9, /konten$/); await p.page(); await p.login("222", false); p.breaks(0); await p.look(); await tick(); assert.deepEqual(menu(), own);
}
for (const by of ["cards", "potentials"]) { // ... each with his own captures: what is somebody else's does not come into an account, also not by hand
  const p = await before("cards"); await p.look(); const { t } = p.open(), old = p.menu().at(-1);
  await p.pick(old); assert.ok(p.open().t < t, "he has chosen an older one"); await p.login("222", false); await p.login("222", false); await p.look();
  await p.pick(old); assert.deepEqual([p.open().of, p.said.length], ["222", 1], "that is not his, he is told why"); assert.ok(!p.menu().includes(old)); p.said.length = 0;
  p.choose({ id: "a1" }); await tick(); assert.deepEqual([p.menu().length, p.open().t < t], [2, true], "111, too, and has the older one still");
  await upload(p.id, "333"); raw.prepare("UPDATE client_caps SET game_uid = (SELECT game_uid FROM client_caps WHERE uid = ?1 AND game_uid LIKE 'android-%') WHERE uid = ?1 AND game_uid = '333'").run(p.id); await p.login("111", false);
  if (by === "potentials") delete p.accounts.list[0].cards;
  await p.look(); const [, other] = p.menu(); assert.equal(p.menu().length, 4, "a third one, from another device");
  await p.pick(other); assert.deepEqual([p.open().of, p.open().team, p.said.length, p.menu().length], ["111", "team of 111", 1, 3]);
  await p.pick(old); await p.pick(""); assert.deepEqual([p.open().of, p.open().t > t], ["111", true], "the newest one of his own");
  assert.equal(await teamOf(p, "111", false), "team of 111"); assert.equal((await p.login("222", false)).team, undefined);
}
for (const has of [3, 20]) { // beginners have only a few potentials, but these stay, too. He may have raised them, and one may look like that of somebody else
  const p = await device(await hubAccount()); await p.login("111", false, { has }); p.open().team = "team of 111"; delete p.accounts.list[0].cards;
  assert.equal((await p.login("222", true, { has: has - 1 })).team, undefined, "222 is somebody else"); assert.equal(p.accounts.list.length, 2);
  assert.equal((await p.login("111", true, { has: has + 2, raised: 2 })).team, "team of 111"); assert.equal(p.accounts.list.length, 2);
}
{ // somebody else with a single potential, and he has one that looks the same; a login that came without the potentials
  const p = await before("potentials"); assert.equal((await p.login("222", true, { has: 1 })).team, undefined);
  const q = await before("potentials"); assert.equal((await q.login("111", true, { full: false, has: 0 })).team, "team of 111"); assert.equal(q.accounts.list.length, 1);
}
{ // all tabs of the simulator have the same potentials, then the worn ones are only at the characters: what is older than his last login is his all the same
  const p = await device(await hubAccount(), { shared: true }); await p.login("111", false); const { t } = await p.login("111", false); delete p.accounts.list[0].cards;
  await p.look(); await p.pick(p.menu().at(-1)); assert.deepEqual([p.open().t < t, p.said.length], [true, 0], "an older one from the menu");
  const q = await device(await hubAccount(), { shared: true, saving: false }); await q.login("111", false); await upload(q.id, "111"); await q.login("111", false); delete q.accounts.list[0].cards;
  await q.look(); assert.deepEqual([q.accounts.list.length, q.accounts.list[0].game?.key], [1, "gl:111"], "the Hub knows an older login from the PC");
}
for (const by of ["load", "scan"]) for (const shared of [false, true]) { // what is somebody else's, loaded by hand into the account that is open, does not change whose account that is
  const p = await before("potentials", undefined, { shared, saving: false }); await upload(p.id, "222"); await p.page(); await p[by]("222"); assert.equal(p.open().of, "222");
  assert.equal(await teamOf(p, "222", false), undefined); assert.equal(await teamOf(p, "111"), "team of 111"); await p.look(); assert.equal(p.accounts.list.length, 2);
}
{ // ... also when it was done before the Hub noted that: what was saved from the account last tells whose it is, and what is newer comes in
  const p = await before("potentials"), pc = await device(p.id, { saving: false }); p.scan("222"); pc.copy(p); await p.login("111", false); await pc.page();
  assert.deepEqual([pc.open().of, pc.open().team, pc.menu().length, pc.accounts.list.length], ["111", "team of 111", 3, 1]);
}
{ // nobody can be sure, because nothing tells his cards: then no capture is hidden from him, and one he chooses does not say whose account this is
  const { id, accounts } = await before("cards"), p = await device(id, { saving: false }); p.copy({ accounts }); await p.login("111", false); p.accounts.list.forEach(a => delete a.cards);
  now += 36e5; const other = await viaPhone(id, "333");
  await p.page(); assert.deepEqual([p.open().of, p.menu().length], ["111", 3]); await p.pick(other); assert.deepEqual([p.open().of, p.menu().length, p.said.length], ["333", 3, 0]);
  await p.pick(""); assert.equal(p.open().of, "111", "always the newest: of those that are surely his"); await p.pick(other); assert.equal(p.open().of, "333");
  assert.equal(await teamOf(p, "111", false), "team of 111"); assert.equal(p.accounts.list.length, 1);
}
{ // ... also not when the page is opened again. It came without the potentials, so it does not even look like somebody else's
  const p = await before("cards"), other = await viaPhone(p.id, "222", { full: false }); delete p.accounts.list[0].cards; raw.prepare("DELETE FROM client_caps WHERE uid = ? AND id <> ?").run(p.id, other);
  await p.page(); await p.pick(other); assert.equal(p.open().of, "222"); await p.page(); assert.equal(p.open().of, "222", "what he has chosen stays");
  assert.equal(await teamOf(p, "111"), "team of 111"); assert.equal(p.accounts.list.length, 1);
}
for (const by of ["cards", "potentials"]) { // opening the simulator saves nothing by itself: before the Hub account is there, that would count as a change made here
  const p = await before(by), { saves } = p; p.offline(); await p.page(); p.offline(false); await p.page(); await p.page(); assert.equal(p.saves, saves);
}
{ // two players on one phone with the old app: the diamonds of one do not stand for those of the other, whose login came without them
  const p = await before("cards"); await p.login("222", false); const pc = await device(p.id, { saving: false }); pc.copy(p);
  await viaPhone(p.id, "111"); await viaPhone(p.id, "222", { full: false }); const res = async a => { pc.choose(a); await pc.look(); await tick(); return JSON.parse(pc.local["hfh:konto:res"]); };
  assert.equal((await res(pc.accounts.list[0])).res.diamonds, 111); const { vor } = await res(pc.accounts.list[1]); assert.deepEqual([pc.open().of, vor], ["222", undefined]);
  const q = await before("cards"), one = await device(q.id, { saving: false }); one.copy(q); await viaPhone(q.id, "111"); await one.look(); await viaPhone(q.id, "111", { full: false }); await one.look();
  assert.equal(JSON.parse(one.local["hfh:konto:res"]).vor.diamonds[0], 111, "but his own from the login before");
}
for (const gone of [false, true]) { // an account from before the cards were noted, on a phone he shares: what somebody else has played after him does not keep his own login from the PC out
  const p = await before("cards"); await p.login("111"); const [a] = p.accounts.list, { t } = p.open(); delete a.cards;
  await viaPhone(p.id, "222"); await upload(p.id, "111"); await viaPhone(p.id, "222"); if (gone) raw.prepare("DELETE FROM client_caps WHERE id = ?").run(a.game.capId);
  await p.page(); assert.deepEqual([p.open().of, p.open().t > t, p.open().team, p.accounts.list.length], ["111", true, "team of 111", 1]);
}
{ // ... what tells his cards does not load, and he looks at the logins of somebody else: he can go back to his own, and it stays his account
  const p = await before("cards"); await p.login("111"); const [a] = p.accounts.list, mine = a.game.capId; delete a.cards;
  const older = await viaPhone(p.id, "222"), newer = await viaPhone(p.id, "222"); p.breaks(9, RegExp("id=" + mine + "$")); await p.page(); assert.equal(p.open().of, "111");
  for (const c of [newer, older]) { await p.pick(c); assert.equal(p.open().of, "222"); } const q = await device(p.id, { saving: false }); q.copy(p); p.breaks(0);
  await p.pick(""); await p.page(); assert.deepEqual([p.open().of, p.open().team], ["111", "team of 111"]);
  await q.page(); assert.equal(q.open().of, "222", "what he has chosen stays"); assert.equal(await teamOf(q, "111", false), "team of 111"); assert.equal(q.accounts.list.length, 1);
}
{ // a login only on this phone from before the Hub noted how wrong its clock is
  const p = await device(await hubAccount(), { saving: false, slow: 36e5 }); await upload(p.id, "111"); now += 3e5; const { t } = await p.login("111"); delete p.accounts.list[0].androidBehind;
  await p.page(); assert.equal(p.open().t, t, "what the PC has saved before is older");
}
{ // he opens his account, and while its newest capture loads the app hands over a login
  const p = await before("cards"); await p.login("222", false); await upload(p.id, "111"); await p.look(); const go = p.hold(); p.choose(p.accounts.list[0]); await tick();
  const { t } = await p.login("111"); go(); await tick(); assert.deepEqual([p.open().of, p.open().t], ["111", t]);
}
{ // he has deleted the newest one on /client/accounts/: the one before comes in again
  const p = await before("cards"), { t } = p.open(); await upload(p.id, "111"); await p.look(); const [a] = p.accounts.list; assert.ok(p.open().t > t);
  assert.ok((await server(p.id, "/api/client/konto/delete", { method: "POST", body: JSON.stringify({ id: a.game.capId }) })).ok); await p.look(); assert.equal(p.open().t, t);
}
{ // what he chooses in the menu is loaded, also when it was in there before he loaded something else by hand: here the only one that is left
  const p = await before("cards"); await p.look(); const [, old] = p.menu(); await p.pick(old); const { t } = p.open(); raw.prepare("DELETE FROM client_caps WHERE uid = ? AND id <> ?").run(p.id, old);
  await p.look(); p.scan("222"); await p.pick(""); assert.deepEqual([p.open().of, p.open().t], ["111", t]);
}
{ // the Hub is opened with a login, and the first look at the Hub takes longer than that. Then the Hub does not answer any more
  const p = await before("cards"); await upload(p.id, "333"); const go = p.hold(), opening = p.page(); const { t } = await p.login("111", false);
  p.breaks(1, /konten$/); go(); await opening; await tick(); assert.deepEqual([p.open().of, p.open().t], ["111", t]);
}
{ // the device has only the scan/konto.js from before (sw.js gives it out when there is no net): the login is taken over all the same
  const p = await before("cards"); await p.page(p.id, { ...reader, cardIds: undefined });
  assert.equal(await teamOf(p, "111"), "team of 111"); assert.deepEqual([p.said.length, p.accounts.list.length], [0, 1]);
}
{ // he has chosen an older one, and what he chooses next is not his, or it does not load: it stays with the one before
  const p = await before("cards"); await p.look(); await p.pick(p.menu()[1]); const { t } = p.open(), a = p.accounts.list[0]; await p.login("222", false); const q = await device(p.id, { saving: false }); q.copy(p);
  await p.login("222", false); await p.login("222", false); q.choose(a); await q.look(); assert.equal(q.open().t, t); const strange = q.menu()[1];
  await q.pick(strange); assert.deepEqual([q.open().t, q.said.length, q.menu().includes(strange)], [t, 1, false]); q.breaks(); await q.pick(""); assert.equal(q.said.length, 2);
  await q.page(); assert.equal(q.open().t, t); await q.pick(""); assert.ok(q.open().t > t); await q.page(); assert.deepEqual([q.open().of, q.open().t > t], ["111", true]);
}
{ // he wants the newest one, that is somebody else's, and while it loads he opens the account of that one, who has something newer only here
  const p = await before("cards"); (await p.login("222", false)).team = "team of 222";
  const q = await device(p.id, { saving: false }), [a, b] = p.accounts.list; q.copy(p); await p.login("222", false);
  await q.login("111", false); const { t } = await q.login("222", false); q.choose(a); await q.look(); assert.equal(q.open().of, "111");
  const go = q.hold(), picked = q.pick(""); q.choose(b); go(); await picked; await tick(); assert.deepEqual([q.open().of, q.open().t], ["222", t]);
}
{ // two players on one phone, and one of them is deleted in the menu: the phone's number belongs to the one who played last, and he comes back as every account does
  const p = await before("cards"); await p.login("222", false); await p.login("111", false); p.choose(p.accounts.list[1]); await tick();
  p.accounts.list.shift(); delete p.accounts.data.a1; await p.look(); assert.equal(p.accounts.list.length, 2);
  p.choose(p.accounts.list[1]); await tick(); assert.equal(p.open().of, "111");
}
{ // a phone that starts with the new app: every player by his number, as from the PC
  const p = await device(await hubAccount()); await p.login("111"); await p.login("222"); await p.login("111");
  assert.deepEqual(saved(p.id), [["111", 2], ["222", 1]]); assert.equal(p.accounts.list.length, 2);
}
for (const slow of [0, 12e5]) { // what is only on this phone stays until the Hub has something newer, for example from the PC, also when the phone's clock is slow
  const p = await device(await hubAccount(), { saving: false, slow }); await upload(p.id, "111"); const { t } = await p.login("111");
  await p.page(); assert.equal(p.open().t, t, "the Hub has an older one");
  p.breaks(); await p.pick(""); assert.equal(p.said.length, 1, "he wants that, but it does not load"); await p.look(); assert.equal(p.open().t, t);
  await p.pick(""); assert.notEqual(p.open().t, t); const { t: again } = await p.login("111"); await p.page(); assert.equal(p.open().t, again);
  now += 36e5; await upload(p.id, "111"); await p.page(); assert.ok(p.open().t > again + slow, "the Hub has a newer one"); assert.equal(p.accounts.list.length, 1);
}
{ // the phone's clock is slow, and he looks at another account in between
  const p = await device(await hubAccount(), { saving: false, slow: 12e5 }); await upload(p.id, "222"); await upload(p.id, "111"); await p.look(); const { t } = await p.login("111"), mine = p.accounts.cur;
  p.choose(p.accounts.list.find(a => a.game?.key === "gl:222")); await tick(); assert.equal(p.open().of, "222"); p.choose({ id: mine }); await tick(); assert.equal(p.open().t, t);
}
{ // the phone's clock is slow, and it does not know that yet when it takes the login over: no net
  const p = await device(await hubAccount(), { saving: false, slow: 12e5 }); p.offline(); await p.page(); await upload(p.id, "111"); now += 3e5;
  const { t } = await p.login("111"); p.offline(false); await p.page(); assert.equal(p.open().t, t, "what the PC has saved before is older");
}
{ // ... and the simulator's accounts have come to the PC before it knows: the PC cannot tell what is newer, so it leaves that alone
  const p = await device(await hubAccount(), { slow: 36e5 }); p.offline(); await p.page(); await upload(p.id, "111"); now += 3e5; const { t } = await p.login("111");
  const pc = await device(p.id, { saving: false }); pc.copy(p); await pc.look(); assert.equal(pc.open().t, t);
  p.offline(false); p.copy(pc); await p.page(); assert.equal(p.open().t, t); pc.copy(p); await pc.look(); assert.equal(pc.open().t, t);
  now += 1e6; await upload(p.id, "111"); await pc.look(); assert.ok(pc.open().t > t + 36e5, "a newer one from the PC comes in");
}
{ // the newest capture of a new player cannot be read: he is there all the same, and an older one can be chosen
  const p = await before("cards"); await upload(p.id, "333"); await upload(p.id, "333");
  raw.prepare("UPDATE client_cap_parts SET data = '{\"msgs\":{}}' WHERE cap_id = (SELECT MAX(id) FROM client_caps WHERE uid = ?)").run(p.id);
  await p.look(); p.choose(p.accounts.list.find(a => a.game?.key === "gl:333")); await tick(); await p.pick(p.menu()[1]); assert.equal(p.open().of, "333");
}
for (const path of [/konto\?id=/, /capmap/]) { // the first capture under his number does not load, or what reads it: no second account until it is known whose it is
  const p = await before("cards"); await upload(p.id, "111"); p.breaks(1, path); await p.page(); assert.equal(p.accounts.list.length, 1);
  await p.look(); assert.deepEqual([p.accounts.list.length, p.accounts.list[0].game.key], [1, "gl:111"]);
}
console.log("android-konto-test ok");
