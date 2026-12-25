/* Öffentliche Seiten im echten Browser: client/accounts, client/meta und client/tests (23.12.2026).
   node tools/client/oeffentlich-test.cjs [hub-root]   (braucht playwright, rund 25 s)
   Für jede Seite:
   - Texte mit HTML darin (Name des Kontos, Server, Gründe) stehen als lesbarer Text da, nichts davon läuft
   - ein Eintrag mit falschen Arten (Objekt statt Text, Liste, null) stört die anderen nicht
   - antwortet der Dienst nicht oder mit etwas anderem, steht ein Satz da und nicht für immer „Loading…“; die Testliste steht auch ohne ihn da */
"use strict";
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, "..", ".."));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".ico": "image/x-icon", ".webp": "image/webp", ".png": "image/png" };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(f).toLowerCase()] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? "ok  " : "FEHLER ") + t); };

const HTML = '<img src=x onerror="window.__x=1">"\' onfocus="window.__x=1" autofocus="', ODD = { toString: 1, valueOf: 2 }, T = Date.parse("2026-12-20T10:00:00Z");
const all = (o, v) => Object.fromEntries(Object.keys(o).map(k => [k, v])), odd = o => [all(o, HTML), all(o, ODD), all(o, null), all(o, [ODD]), all(o, 7), {}, null, "x"];
const J = (v, status = 200) => ({ status, contentType: "application/json", body: JSON.stringify(v) });

const capture = { id: 41, t: T, region: "gl", game_uid: "4711", instance: "Gutes Fenster", name: "Guter Name", size: 234567 }, ME = { on: true, user: { name: "Gute Person" } };
const players = [5902, 5203, 5901, 5802, 5701, 5801, 5903].map(card => ({ card, mood_id: 4 })), side = (school, support, score) => ({ school, genre: 0, support, score, buff: 1, players });
const record = (day, o) => Object.assign({ day, reports: 3, team1: side(1, 600, 2), team2: side(2, 400, 1) }, o), mg = records => ({ term: 7, captured: new Date(T).toISOString(), records });
const card = { id: 5902, n: 40, st: 30, lv: 78, mem: 1, memN: 20 }, usage = o => Object.assign({ season: 9, teams: 100, players: 80, coaches: [{ id: 1, n: 50 }], genres: { 0: 60, 1: 40 }, cards: [card] }, o);
const SERVERS = { list: [{ ls: "gl:1", code: "gl", days: 3, teams: 100 }, { ls: "x:77", code: null, days: 1, teams: 20 }], codes: ["gl", "na"] };
const match = { t: T, srv: "gl", state: 1, pts: 0, why: "no_items", tests: [{ name: "Gute Karte", code: "waiting" }] }, mine = o => Object.assign({ points: 12, rank: 3, firsts: 2, client: 1, status: { capture: 1, simdata: 1, rewards: 1 }, matches: [match] }, o);
const SUM = { servers: [{ id: "gl", done: 5, total: 50 }] };
// die Antworten der Dienste, wenn alles stimmt; je Prüfung wird einzelnes ersetzt (Schlüssel = Teil der Adresse, der erste Treffer gilt)
const GOOD = {
  "/client/accounts/": { "/api/acct/me": J(ME), "/api/client/konten": J({ caps: [capture] }), "/api/bot/me": J({ linked: true, compare: false }) },
  "/client/meta/": { "seen?servers=1": J(SERVERS), "seen?mg=1": J({ servers: { gl: mg([record(1), record(0)]) } }), "seen?usage=1": J(usage()), "simdata?who=1": J({ admin: false }) },
  "/client/tests/": { "tests?server=": J({ n: {}, p: {} }), "tests?summary=1": J(SUM), "tests?me=1": J(mine()) },
};

(async () => {
  await new Promise(done => server.listen(0, "127.0.0.1", done)); const BASE = `http://127.0.0.1:${server.address().port}`, b = await chromium.launch();
  const open = async (page, over = {}, o = {}) => {
    const c = await b.newContext({ locale: "en-US", serviceWorkers: "block", viewport: { width: 1280, height: 900 } }), p = await c.newPage(); p.errs = []; p.posts = []; p.said = []; p.on("pageerror", e => p.errs.push(e.message)); p.on("dialog", d => { p.said.push(d.message()); d.accept(); });
    if (o.clock) await p.clock.install(); const map = { ...over, ...GOOD[page.split("?")[0]], ...over };
    await c.route("**/api/**", async r => { const u = r.request().url(), k = [...Object.keys(over), ...Object.keys(map)].find(k => u.includes(k)), a = map[k]; if (r.request().method() === "POST") p.posts.push(r.request().postDataJSON()); if (!k) return r.fulfill(J({ error: "not_found" }, 404)); return typeof a === "function" ? a(r) : r.fulfill(a); });
    await p.goto(BASE + page, { waitUntil: "load" }); await p.waitForTimeout(o.wait || 300);
    p.look = () => p.evaluate(() => (document.querySelectorAll("details").forEach(d => { d.open = true; }), { text: document.querySelector("main").innerText, ran: window.__x || 0, img: document.querySelectorAll('img[src="x"]').length, attr: document.querySelectorAll("main [onfocus], main [autofocus]").length, rows: document.querySelectorAll("#rows tr .tag").length, msg: (document.querySelector("#msg:not([hidden])") || {}).innerText || "" }));
    return p;
  };
  const NEVER = () => {}, BROKEN = /\[object|NaN|undefined|Invalid Date/, part = t => (t.match(/.{0,30}(\[object|NaN|undefined|Invalid Date).{0,20}/) || [""])[0];
  const check = async (page, name, over, want, o) => {
    const p = await open(page, over, o), s = await p.look();
    ok(want.every(t => (t instanceof RegExp ? t.test(s.text) : s.text.includes(t))) && !p.errs.length, `${name} (${want.filter(t => !(t instanceof RegExp ? t.test(s.text) : s.text.includes(t))).map(t => "fehlt: " + t).concat(p.errs).join(" | ").slice(0, 200) || "alles da"})`);
    ok(!s.ran && !s.img && !s.attr && !BROKEN.test(s.text), `${name}: nichts läuft, nichts steht als „[object Object]“ da (gelaufen ${s.ran}, Bilder ${s.img}, Attribute ${s.attr}, ${part(s.text)})`);
    return p;
  };
  const closeAll = p => p.context().close();
  // sechs Arten von Ausfall; "nie" wird vorgespult
  const OUT = { "ein Fehler": J({ error: "x" }, 500), "keine Verbindung": r => r.abort(), "kein JSON": { status: 200, contentType: "text/html", body: "<h1>Wartung</h1>" }, "{}": J({}), "null": J(null), "nie eine Antwort": NEVER };
  const outage = async (page, key, expect, more = {}) => { for (const [what, a] of Object.entries(OUT)) {
    const p = await open(page, { ...more, [key]: a }, { clock: a === NEVER }); if (a === NEVER) { await p.clock.fastForward(21e3); await p.waitForTimeout(150); await p.clock.fastForward(21e3); await p.waitForTimeout(150); }
    const s = await p.look(); ok(expect(s) && !p.errs.length && !/Loading ?…/.test(s.text), `${page} ${key}: ${what}: „${(s.msg || s.text.slice(-90)).replace(/\s+/g, " ").slice(0, 80)}“${p.errs.length ? " " + p.errs[0].slice(0, 90) : ""}`); await closeAll(p); } };

  // ---------- Konten ----------
  let p = await check("/client/accounts/", "Konten: gute Einträge stehen da, auch neben unlesbaren", { "/api/client/konten": J({ caps: [capture, ...odd(capture), { ...capture, id: 42, region: "constructor", game_uid: "android-abcdef", instance: HTML, name: HTML }] }) }, ["Gutes Fenster · Guter Name", "GARENA GLOBAL", "Game ID 4711", "0.23 MB", "Android · abcdef", "<img src=x onerror="]); await closeAll(p);
  await outage("/client/accounts/", "/api/acct/me", s => /not available right now|log in with Discord/.test(s.msg));
  await outage("/client/accounts/", "/api/client/konten", s => /Could not load your captures|No captures yet/.test(s.text));
  for (const [what, a] of [["{}", J({})], ["null", J(null)], ["kein JSON", OUT["kein JSON"]]]) { p = await open("/client/accounts/", { "/api/bot/me": a }); const s = await p.look(); ok(s.text.includes("Gutes Fenster") && !p.errs.length, `Konten: der Bot-Kasten bekommt ${what}: die Konten stehen da ${p.errs[0] || ""}`); await closeAll(p); }
  // Löschen: der Eintrag geht erst, wenn der Dienst es bestätigt
  p = await open("/client/accounts/", { "konto/delete": J({ error: "x" }, 500) }); await p.click("summary"); await p.click(".del"); await p.waitForTimeout(250); let s = await p.look(); ok(p.said.length === 2 && /Could not delete/.test(p.said[1]) && s.text.includes("Gutes Fenster"), "Konten: Löschen geht nicht: das wird gesagt, und der Eintrag bleibt: " + p.said.join(" · ")); await closeAll(p);
  let gone = false; p = await open("/client/accounts/", { "konto/delete": r => { gone = true; return r.fulfill(J({ ok: 1 })); }, "/api/client/konten": r => r.fulfill(J({ caps: gone ? [] : [capture] })) }); await p.click("summary"); await p.click(".del"); await p.waitForTimeout(250); s = await p.look(); ok(JSON.stringify(p.posts) === '[{"id":41}]' && /No captures yet/.test(s.text) && p.said.length === 1, "Konten: Löschen mit der richtigen Nummer, danach ist die Liste leer " + JSON.stringify(p.posts)); await closeAll(p);
  // Laden: ist im Browser kein Platz, bleibt nichts Halbes liegen, und was dort schon lag, bleibt
  p = await open("/client/accounts/", { "konto?id=41": J({ hfhcap: 1, meta: { id: 41 }, msgs: {} }) }); await p.evaluate(() => { const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === "hfh:konto:cap:peak") throw new DOMException("voll", "QuotaExceededError"); set.call(this, k, v); }; }); await p.click('[data-to="cc"]'); await p.waitForTimeout(250);
  ok(/not enough space/i.test(p.said.join()) && await p.evaluate(() => !localStorage.getItem("hfh:konto:cap") && !document.querySelector('[data-to="cc"]').disabled), "Konten: kein Platz im Browser: das wird gesagt, und nichts Halbes bleibt liegen: " + p.said.join(" · "));
  await p.evaluate(() => { localStorage.setItem("hfh:konto:cap", "von vorher"); }); await p.click('[data-to="cc"]'); await p.waitForTimeout(250); ok(p.said.length === 2 && await p.evaluate(() => localStorage.getItem("hfh:konto:cap") === "von vorher" && !localStorage.getItem("hfh:konto:cap:peak")), "Konten: kein Platz im Browser: der Mitschnitt von vorher ist noch da"); await closeAll(p);
  // der Browser lässt die Seite gar nichts speichern
  p = await open("/client/accounts/", { "konto?id=41": J({ hfhcap: 1, meta: { id: 41 }, msgs: {} }) }); await p.evaluate(() => { Storage.prototype.getItem = Storage.prototype.setItem = () => { throw new DOMException("gesperrt", "SecurityError"); }; }); await p.click('[data-to="cc"]'); await p.waitForTimeout(250);
  ok(p.said.length === 1 && !p.errs.length && await p.evaluate(() => !document.querySelector('[data-to="cc"]').disabled), "Konten: Speicher gesperrt: das wird gesagt, und der Knopf geht wieder: " + p.said.concat(p.errs).join(" · ")); await closeAll(p);

  // ---------- Meta ----------
  p = await check("/client/meta/", "Meta: Zahlen und Match Guess", {}, ["Global", "Server 77 (not named yet)", "ROUND 7", "Karasuno", "Day 2 of this round", /\(last update 12\/20\/2026/, "Season 9 · 100 teams of 80 opponents", "40 %", "78"]); await closeAll(p);
  p = await check("/client/meta/", "Meta: gute Einträge stehen da, auch neben unlesbaren", {
    "seen?servers=1": J({ list: [...SERVERS.list, { ls: "x:78", code: null, days: 0, wait: 3, teams: 0 }, { ls: HTML, code: null, days: 1, teams: 5 }, { ls: "a", code: "constructor", days: 1, teams: 4 }, ...odd(SERVERS.list[0])], codes: ["gl", HTML, ODD] }), "simdata?who=1": J({ admin: true }),
    "seen?mg=1": J({ servers: { gl: mg([record(1, { team1: { ...side(HTML, 600, 2), genre: "constructor", buff: "constructor", players: [...players, ...odd(players[0])] } }), record(0, { team2: null }), ...odd(record(0))]) } }),
    "seen?usage=1": J(usage({ season: HTML, coaches: [{ id: 1, n: 50 }, ...odd({ id: 1, n: 1 }), { id: "constructor", n: 1 }], genres: { 0: 60, 1: ODD, constructor: 3 }, cards: [card, ...odd(card), { ...card, id: "constructor", mem: "constructor" }] })) }, ["Global", "Aoba Johsai", "Season <img src=x onerror=", "40 %", "Server <img src=x", "x:78 (0 Match Guess days, 3 more seen by one user only, 0 teams)"]); await closeAll(p);
  // das Match Guess eines Servers lässt sich nicht lesen: die Karten stehen trotzdem da
  for (const [what, v] of [["null", null], ["ohne Tage", mg([])], ["mit einer Zahl statt der Tage", mg(5)], ["ohne Teams", mg([record(1, { team1: null, team2: 5 })])]]) { p = await open("/client/meta/", { "seen?mg=1": J({ servers: { gl: v } }) }); s = await p.look(); ok(s.text.includes("Season 9") && !p.errs.length, `Meta: Match Guess ${what}: die Karten stehen trotzdem da ${p.errs[0] || ""}`); await closeAll(p); }
  // nur ein Server ohne Namen, den erst einer gesehen hat: Emder kann ihn trotzdem benennen
  p = await open("/client/meta/", { "seen?servers=1": J({ list: [{ ls: "x:78", code: null, days: 0, wait: 3, teams: 0 }], codes: ["gl", "na"] }), "seen?mg=1": J({ servers: {} }), "simdata?who=1": J({ admin: true }) }); if (await p.locator("#adm select").count()) await p.selectOption("#adm select", "na"); await p.waitForTimeout(250);
  ok(p.said.length > 0 && p.posts.length === 1 && JSON.stringify(p.posts[0]).includes("x:78"), "Meta: nur ein unbestätigter Server ohne Namen: Er lässt sich benennen (" + JSON.stringify(p.posts) + ")"); await closeAll(p);
  await outage("/client/meta/", "seen?servers=1", s => /cannot be loaded right now|No data yet/.test(s.msg));
  await outage("/client/meta/", "seen?usage=1", s => /cannot be loaded right now|No teams yet/.test(s.text));
  // schnell umgeschaltet: es gilt die letzte Wahl, auch wenn die frühere Antwort später kommt
  p = await open("/client/meta/", { "mode=peak": async r => { await new Promise(f => setTimeout(f, 500)); return r.fulfill(J(usage({ season: 111 }))).catch(() => {}); }, "mode=tc": J(usage({ season: 222 })) }); await p.click('[data-mode="tc"]'); await p.waitForTimeout(800); s = await p.look(); ok(/Season 222/.test(s.text) && !/Season 111/.test(s.text), "Meta: nach dem Umschalten stehen die Zahlen der letzten Wahl da: " + (s.text.match(/Season \d+/) || [])[0]); await closeAll(p);

  // ---------- Testliste ----------
  p = await check("/client/tests/", "Testliste: gute Einträge stehen da, auch neben unlesbaren", { "tests?me=1": J(mine({ points: HTML, rank: ODD, firsts: ODD, matches: [match, ...odd(match), { ...match, why: HTML, tests: [{ name: HTML, code: HTML }, null] }, { ...match, why: "constructor", tests: [{ name: "x", code: "constructor" }] }] })), "tests?summary=1": J({ servers: [null, ...SUM.servers, { id: "gl", done: ODD, total: HTML }] }), "tests?server=": J({ n: { [HTML]: 1, a: ODD }, p: ODD }) }, ["Your progress", "nothing from the list in this match", "5 of 50 confirmed", /open tests, \d+ shown/]);
  ok((await p.look()).rows > 100, "Testliste: die Liste steht da"); await p.click('#servers button:not([aria-pressed="true"])'); await p.waitForTimeout(250); ok((await p.look()).rows > 0 && !p.errs.length, "Testliste: ein anderer Server lässt sich wählen " + (p.errs[0] || "")); await closeAll(p);
  await outage("/client/tests/", "tests?server=", s => s.rows > 100 && /(cannot be loaded right now|\d+ shown\.$)/m.test(s.text));
  await outage("/client/tests/", "tests?me=1", s => s.rows > 100); await outage("/client/tests/", "tests?summary=1", s => s.rows > 100);
  // ohne den Dienst sagt die Seite, dass der Stand fehlt; ist er wieder da, verschwindet der Satz
  let up = false; p = await open("/client/tests/", { "tests?server=": r => (up ? r.fulfill(J({ n: {}, p: {} })) : r.fulfill(J({}, 500))) }); s = await p.look(); const without = /progress of the tests cannot be loaded right now/.test(s.text); up = true; await p.click('#servers button[aria-pressed="true"]'); await p.waitForTimeout(250); s = await p.look(); ok(without && !/progress of the tests cannot/.test(s.text) && s.rows > 100, "Testliste: ohne den Dienst steht dabei, dass der Stand fehlt, und danach nicht mehr"); await closeAll(p);
  // antwortet er langsam, steht die Liste nach wenigen Sekunden schon da
  p = await open("/client/tests/", { "tests?server=": NEVER }, { clock: true }); await p.clock.fastForward(4e3); await p.waitForTimeout(200); s = await p.look(); const soon = /latest progress of the tests is still loading/.test(s.text); await p.clock.fastForward(21e3); await p.waitForTimeout(200); const late = (await p.look()).text;
  ok(s.rows > 100 && soon && /progress of the tests cannot be loaded right now/.test(late) && !/still loading/.test(late), "Testliste: antwortet der Dienst nicht, steht die Liste nach vier Sekunden da, mit dem Hinweis, dass der Stand noch fehlt"); await closeAll(p);
  // mehrere Anfragen zum selben Server unterwegs (noch einmal gewählt, oder ein anderer und zurück): Die neueste gute Antwort gilt, ein Fehler erst, wenn keine mehr läuft
  const YES = J({ n: {}, p: {} }), NO = J({}, 500), GOT = "gut", WAIT = "still loading", GONE = "cannot be loaded right now";
  for (const [name, clicks, steps] of [
    ["die erste hängt, die zweite antwortet", ["gl"], [[1, YES, GOT], [0, NO, GOT]]], ["beide antworten mit demselben Stand", ["gl"], [[0, YES, GOT], [1, YES, GOT]]],
    ["die zweite scheitert, die erste antwortet", ["gl"], [[1, NO, WAIT], [0, YES, GOT]]], ["beide scheitern", ["gl"], [[0, NO, WAIT], [1, NO, GONE]]],
    ["ein anderer Server und zurück, die erste antwortet", ["jp", "gl"], [[0, YES, GOT], [1, YES, GOT]]], ["ein anderer Server und zurück, erst ein Fehler", ["jp", "gl"], [[0, NO, WAIT], [1, YES, GOT]]],
    ["nach der guten Antwort noch einmal gewählt, dann nur Fehler", ["gl"], [[1, YES, GOT], ["gl", 0, WAIT], [2, NO, WAIT], [0, NO, GONE]]], ["nach der guten Antwort noch einmal gewählt, die erste antwortet", ["gl"], [[1, YES, GOT], ["gl", 0, WAIT], [2, NO, WAIT], [0, YES, GOT]]]]) {
    const held = [], seen = []; p = await open("/client/tests/", { "tests?server=gl": r => new Promise(done => held.push(x => done(r.fulfill(x)))), "tests?server=": YES, "tests?summary=1": J({ servers: [...SUM.servers, { id: "jp", done: 1, total: 50 }] }) }, { clock: true });
    const say = async () => { const x = await p.look(); return x.rows > 100 ? (x.text.match(/progress of the tests (?:is )?([^,]*)/) || ["", GOT])[1] : "keine Liste"; };
    const choose = async (...ids) => { for (const id of ids) { await p.click(`#servers [data-srv="${id}"]`); await p.waitForTimeout(120); } await p.clock.fastForward(4e3); await p.waitForTimeout(120); };
    await choose(...clicks); seen.push(await say());
    for (const [i, a] of steps) { if (typeof i === "string") await choose(i); else { held[i](a); await p.waitForTimeout(200); } seen.push(await say()); }
    ok(seen.join() === [WAIT, ...steps.map(x => x[2])].join() && !p.errs.length, `Testliste: mehrere Anfragen, ${name}: ${seen.join(" | ")} ${p.errs.join()}`); await closeAll(p);
  }
  await b.close(); server.close(); console.log(bad ? `${bad} Prüfungen rot` : "alles grün"); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
