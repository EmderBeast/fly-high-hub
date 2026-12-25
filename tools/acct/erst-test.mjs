// Erste Anmeldung auf einem Gerät, dessen Stand anders ist als der im Konto: Klappt dabei etwas nicht (Netz weg, Dienst gestört),
// darf das Gerät den Stand im Konto nicht überschreiben. Es holt die erste Anmeldung später nach. (23.12.2026)
// hub/account.js und functions/api/acct laufen echt, nur Uhr, Browser und Datenbank sind nachgebaut.   node tools/acct/erst-test.mjs
import vm from "node:vm";
import fs from "node:fs";
import { onRequest as acct } from "../../functions/api/acct/[[path]].js";
import { fakeD1, sha256 } from "../client/d1.mjs";

const CODE = fs.readFileSync(new URL("../../hub/account.js", import.meta.url), "utf8");
let bad = 0;
const ok = (c, t) => { console.log((c ? "ok   " : "FAIL ") + t); if (!c) bad++; };
const { db, raw } = fakeD1({ slow: false }), env = { ACCOUNTS_DB: db, DISCORD_CLIENT_ID: "42", DISCORD_CLIENT_SECRET: "x" };
const ORIGIN = "https://fly-high-hub.pages.dev", TEAM = "hfh-cc-sim-v1:team", LANG = "hfh:lang", TEAMS = "hfhtools:teams";
await acct({ env, request: new Request(ORIGIN + "/api/acct/me") });
raw.exec(`INSERT INTO users (id, name, avatar, created, seen) VALUES ('d1', 'Test', '', 1, 1)`);
raw.prepare(`INSERT INTO sessions (th, uid, created, expires) VALUES (?, 'd1', 1, 9e15)`).run(await sha256("s".repeat(40)));

class Ereignis { constructor(type) { this.type = type; } }
// Ein Gerät mit eigenem Speicher; answer = Antwort auf die Frage „Welcher Stand soll gelten?“, down = diese Aufrufe scheitern
async function device(store, answer) {
  const M = new Map(Object.entries(store)), jobs = [], on = { win: [], doc: [] }, dev = { asked: 0, down: null, sent: 0, acct: 0 };
  let clock = Date.parse("2026-12-23T12:00:00Z"), nr = 0, visible = true, open = 0;
  const el = () => ({ style: {}, dataset: {}, isConnected: true, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, addEventListener() {}, setAttribute() {}, appendChild() {}, focus() {},
    set innerHTML(h) { this.html = h; }, get innerHTML() { return this.html || ""; }, querySelector(q) { return q === "[data-c]" ? null : el(); },
    querySelectorAll(q) { if (q !== "[data-c]") return []; dev.asked++; return [{ dataset: { c: answer }, addEventListener: (_, f) => queueMicrotask(f) }]; } });
  const doc = { get visibilityState() { return visible ? "visible" : "hidden"; }, createElement: el, getElementById: () => null, body: el(), addEventListener: (t, f) => on.doc.push([t, f]) };
  const store2 = new Proxy({}, { ownKeys: () => [...M.keys()], getOwnPropertyDescriptor: (_, k) => M.has(k) ? { value: M.get(k), enumerable: true, configurable: true } : undefined,
    get: (_, p) => ({ getItem: k => M.get(k) ?? null, setItem: (k, v) => M.set(k, String(v)), removeItem: k => M.delete(k) })[p] });
  const later = (f, ms, again) => { jobs.push({ id: ++nr, t: clock + ms, f, ms: again && ms }); return nr; }, drop = id => { const i = jobs.findIndex(j => j.id === id); if (i >= 0) jobs.splice(i, 1); };
  const calm = async () => { for (let i = 0; i < 25; i = open ? 0 : i + 1) await new Promise(r => setImmediate(r)); };   // bis keine Anfrage mehr läuft
  const w = { document: doc, localStorage: store2, location: { hostname: "fly-high-hub.pages.dev", hash: "" }, navigator: {}, console, CustomEvent: Ereignis, Event: Ereignis, dispatchEvent: e => { if (e.type === "hfh:acct") dev.acct++; }, addEventListener: (t, f) => on.win.push([t, f]), hfhHubLang: () => "de",
    Date: class extends Date { constructor(...a) { super(...a.length ? a : [clock]); } static now() { return clock; } },
    setTimeout: (f, ms) => later(f, ms), setInterval: (f, ms) => later(f, ms, true), clearTimeout: drop,
    fetch: async (url, o = {}) => {
      if (dev.down && dev.down.test(`${o.method || "GET"} ${url}`)) throw new TypeError("Failed to fetch");
      if (o.method === "POST" && /sync$/.test(url)) dev.sent++;
      open++;
      try { return await acct({ env, request: new Request(ORIGIN + url, { method: o.method, body: o.body, headers: { ...o.headers, cookie: "hfh_s=" + "s".repeat(40), origin: ORIGIN } }) }); } finally { open--; }
    } };
  w.window = w;
  return Object.assign(dev, { M, w, api: () => w.HFHAccount,
    start: async down => { dev.down = down; vm.runInNewContext(CODE, w); await calm(); },
    wait: async s => { const end = clock + s * 1000; for (;;) { jobs.sort((a, b) => a.t - b.t); const j = jobs[0]; if (!j || j.t > end) break; clock = j.t; if (j.ms) j.t += j.ms; else jobs.shift(); j.f(); await calm(); } clock = end; },
    show: async v => { visible = v; for (const [t, f] of on.doc) if (t === "visibilitychange") f(); await calm(); } });
}
const account = k => raw.prepare(`SELECT v FROM items WHERE uid = 'd1' AND k = ?`).get(k)?.v, backups = () => raw.prepare(`SELECT label, data FROM backups ORDER BY id`).all();
const reset = () => { raw.exec(`DELETE FROM items; DELETE FROM backups; UPDATE users SET rev = 1`); for (const [k, v] of [[TEAM, "Konto-Team"], [LANG, "de"]]) raw.prepare(`INSERT INTO items (uid, k, v, rev, t) VALUES ('d1', ?, ?, 1, 1)`).run(k, v); };
const HERE = { [TEAM]: "Geräte-Team", [LANG]: "en", [TEAMS]: '{"list":[1]}' }, same = () => account(TEAM) === "Konto-Team" && account(LANG) === "de";

{ reset(); const d = await device(HERE, "acc"); await d.start(null);
  ok(d.asked === 1 && d.M.get(TEAM) === "Konto-Team" && d.M.get(LANG) === "de" && same() && account(TEAMS) === '{"list":[1]}', "Konto-Stand gewählt: das Gerät hat ihn, Neues vom Gerät kommt dazu");
  ok(backups().length === 1 && JSON.parse(backups()[0].data)[TEAM] === "Geräte-Team", "der alte Stand des Geräts liegt als Sicherung im Konto");
  ok(d.acct > 0, "die Übersicht „Ich“ erfährt, dass sich beim Konto etwas getan hat (hfh:acct)"); }

for (const [name, down] of [["die Sicherung", /POST .*backups$/], ["das Lesen des Kontos", /GET .*sync/]]) {
  reset(); const d = await device(HERE, "acc"); await d.start(down); await d.wait(80);
  ok(same() && d.M.get(TEAM) === "Geräte-Team", `${name} klappt nicht: Konto und Gerät bleiben, wie sie sind`);
  d.M.set("hfh:pins", "[]"); await d.show(false); await d.show(true); await d.wait(200);
  ok(same() && d.sent === 0, `${name} klappt nicht: auch beim Verlassen der Seite und Minuten später geht nichts hoch`);
  const asked = d.asked; d.down = null; await d.wait(100);
  ok(d.M.get(TEAM) === "Konto-Team" && same() && backups().length === 1 && d.asked <= Math.max(1, asked), `sobald es wieder geht, wird die Anmeldung nachgeholt und nur einmal gefragt (${d.asked})`);
  d.M.set(TEAM, "Neues Team"); await d.wait(6); ok(account(TEAM) === "Neues Team", "danach geht jede Änderung wie gewohnt hoch"); }

{ reset(); const d = await device(HERE, "dev"); await d.start(/POST .*backups$/); await d.wait(30); d.down = null; await d.api().sync(); await d.wait(1);
  ok(account(TEAM) === "Geräte-Team" && d.asked === 1 && backups().length === 2 && JSON.parse(backups()[1].data)[TEAM] === "Konto-Team", "Stand des Geräts gewählt, „Jetzt abgleichen“ holt es nach: beide alten Stände sind gesichert"); }

// „Meine Karten“ auf beiden Seiten: ohne Frage zusammengelegt. Je Karte zählt, was zuletzt gesagt wurde, auch „habe ich nicht“, und zwei verschiedene Spielkonten werden nie gemischt
const KARTEN = "hfh:own", karten = async (konto, geraet) => { reset(); raw.prepare(`INSERT INTO items (uid, k, v, rev, t) VALUES ('d1', ?, ?, 1, 1)`).run(KARTEN, JSON.stringify(konto));
  const d = await device({ [KARTEN]: JSON.stringify(geraet) }, "acc"); await d.start(null); await d.wait(6); const a = d.M.get(KARTEN), l = JSON.parse(a); return { d, eins: a === account(KARTEN), chars: l.chars.join(), off: (l.off || []).join(), acc: l.acc }; };
{ const alt = { v: 1, t: 5, chars: [1, 2, 3, 7], off: [4, 9], acc: "a1" }, neu = { v: 1, t: 9, chars: [3, 4, 5], off: [2, 8], acc: "a1" };
  for (const [name, x] of [["das Gerät ist neuer", await karten(alt, neu)], ["das Konto ist neuer", await karten(neu, alt)]])
    ok(!x.d.asked && x.eins && x.chars === "1,3,4,5,7" && x.off === "2,8,9" && x.acc === "a1", `Karten auf beiden Seiten, ${name}: vereinigt, die spätere Wahl zählt, Abgewähltes bleibt abgewählt (${x.chars} | ${x.off})`);
  const x = await karten({ v: 1, t: 5, chars: [1, 2] }, { v: 1, t: 9, chars: [2, 3], acc: "a1" }); ok(!x.d.asked && x.eins && x.chars === "1,2,3" && !x.off, `eine Liste von früher (ohne Abgewählte) verliert keine Karte (${x.chars})`);
  const y = await karten({ v: 1, t: 9, chars: [1, 2], off: [3], acc: "g2" }, { v: 1, t: 5, chars: [3, 4], acc: "a1" }); const rest = JSON.parse(y.d.M.get(KARTEN)).rest || {}; ok(!y.d.asked && y.eins && y.chars === "3,4" && y.acc === "a1" && JSON.stringify(rest) === '{"g2":{"chars":[1,2],"off":[3],"seit":{"1":9,"2":9,"3":9}}}', `zwei verschiedene Spielkonten: Hier bleibt die Liste des Geräts, die andere wartet auf ihren Account, gemischt wird nichts (${y.chars}, ${y.acc}, ${JSON.stringify(rest)})`);
  const z = await karten({ v: 1, t: 5, chars: "kaputt" }, { v: 1, t: 9, chars: [1] }); ok(!z.d.asked && z.eins && z.chars === "1", `eine kaputte Liste im Konto kostet die Karten des Geräts nicht (${z.chars})`); }
// Das Spielkonto ist auf beiden Seiten eingelesen: Diamanten, Pity und Potentials gelten von dort, wo es zuletzt geschah
{ const L = "hfh:konto:last", R = "hfh:konto:res", A = "hfh:konto:active", P = "hfh:konto:pots", J = JSON.stringify, game = (t, n) => ({ [L]: J({ t, capT: t }), [R]: J({ t, res: { diamonds: n } }), [A]: J({ id: n }), [P]: J({ t, list: [n] }) });
  for (const [name, here, acct, want] of [["hier später", 200, 100, 1], ["im Konto später", 100, 200, 2]]) {
    reset(); for (const [k, v] of Object.entries(game(acct, 2))) raw.prepare(`INSERT INTO items (uid, k, v, rev, t) VALUES ('d1', ?, ?, 1, 1)`).run(k, v);
    const d = await device({ ...HERE, ...game(here, 1) }, "acc"); await d.start(null); await d.wait(10);
    const all = Object.keys(game(0, 0)), soll = game(want === 1 ? here : acct, want); ok(all.every(k => d.M.get(k) === soll[k] && account(k) === soll[k]) && d.M.get(LANG) === "de", `Spielkonto auf beiden Seiten eingelesen, ${name}: Gerät und Konto haben danach den neueren Stand`); }
  reset(); for (const [k, v] of Object.entries(game(100, 2))) if (k !== P) raw.prepare(`INSERT INTO items (uid, k, v, rev, t) VALUES ('d1', ?, ?, 1, 1)`).run(k, v);
  const d = await device({ ...HERE, ...game(200, 1) }, "acc"); await d.start(null); await d.wait(10); ok(account(P) === game(200, 1)[P] && account(R) === game(200, 1)[R], "auch wenn im Konto nur ein Teil davon liegt"); }

console.log(bad ? `\n${bad} Fehler` : "\nalles ok"); process.exitCode = bad ? 1 : 0;
