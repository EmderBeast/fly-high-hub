// Tabellen anlegen beim ersten Aufruf einer Instanz (chat-api/once.js): eine Anfrage, die dabei abbricht oder scheitert, darf die
// nächsten nicht aufhalten. Jeder Dienst einzeln, mit nachgebautem D1. Aufruf: node tools/client/once-test.mjs
import { readFileSync, readdirSync, statSync } from "node:fs";
import { fakeD1 } from "./d1.mjs";
let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
const ROOT = new URL("../../", import.meta.url), O = "https://fly-high-hub.pages.dev";
const TOK = { authorization: "Bearer " + "x".repeat(30) };
const L = { items: [], servers: [{ id: "gl", pool: "gl" }], need: 1 };
const ASSETS = { fetch: async () => new Response(JSON.stringify(L), { headers: { "content-type": "application/json" } }) };
const BASE = `CREATE TABLE users (id TEXT PRIMARY KEY, name TEXT, avatar TEXT, created INTEGER, seen INTEGER);
  CREATE TABLE sessions (th TEXT PRIMARY KEY, uid TEXT, created INTEGER, expires INTEGER, ua TEXT);
  CREATE TABLE client_tokens (id INTEGER PRIMARY KEY AUTOINCREMENT, th TEXT UNIQUE NOT NULL, uid TEXT NOT NULL, created INTEGER, seen INTEGER, label TEXT);`;
// Dienst, eine seiner Tabellen, eine Anfrage, die bis dahin kommt
const LIST = [
  ["functions/api/share/[[path]].js", "shares", "/api/share/abcdefg"],
  ["functions/api/cap/[[path]].js", "caps", "/api/cap/me"],
  ["functions/api/stats/[[path]].js", "stat_days", "/api/stats/hit", { method: "POST", body: '{"p":"cc"}', headers: { origin: O, "user-agent": "Mozilla/5.0" } }],
  ["functions/api/com/[[path]].js", "com_posts", "/api/com/list"],
  ["functions/api/bot/[[path]].js", "bot_links", "/api/bot/me"],
  ["functions/api/client/[[path]].js", "client_links", "/api/client/status"],
  ["functions/api/client/social.js", "client_invites", "/api/client/social", { headers: TOK }],
  ["functions/api/client/help.js", "client_help", "/api/client/help"],
  ["functions/api/client/simdata.js", "client_simdata", "/api/client/simdata?stats=1"],
  ["functions/api/client/tests.js", "st_scans", "/api/client/tests?summary=1"],
  ["functions/api/client/seen.js", "client_seen_srv", "/api/client/seen?servers=1"],
  ["functions/api/client/board.js", "client_board", "/api/client/board"],
  ["functions/api/client/remind.js", "client_remind", "/api/client/remind", { headers: TOK }],
  ["functions/api/client/feedback.js", "client_feedback", "/api/client/feedback"],
  ["functions/api/client/youtube.js", "client_youtube", "/api/client/youtube"],
  ["functions/api/client/people.js", "client_media", "/api/client/people", { headers: TOK }],
  ["functions/api/client/duel.js", "client_duels", "/api/client/duel", { headers: TOK }],
  ["functions/api/client/chat.js", "client_chat", "/api/client/chat", { headers: TOK }],
  ["functions/api/client/wars.js", "client_wars", "/api/client/wars", { headers: TOK }]
];
const env = db => ({ ACCOUNTS_DB: db, ASSETS, DISCORD_CLIENT_ID: "1", DISCORD_CLIENT_SECRET: "t" });
const late = ms => new Promise(r => setTimeout(r, ms, "hängt"));
const ask = async (mod, path, init, db) => {
  const params = { path: new URL(O + path).pathname.split("/").slice(3) };
  try { const r = await mod.onRequest({ request: new Request(O + path, init), env: env(db), params, waitUntil() {} }); return r.status; } catch (e) { return "Fehler " + e.message; }
};
const quiet = console.log; let mute = false; console.log = (...a) => { if (!mute) quiet(...a); };
let n = 0;
for (const [file, table, path, init] of LIST) {
  const url = new URL(file.replace(/[[\]]/g, c => encodeURIComponent(c)), ROOT).href, make = () => { const f = fakeD1({ slow: false }); f.raw.exec(BASE); return f; };
  const re = new RegExp(`CREATE TABLE IF NOT EXISTS ${table}\\b`);
  // der erste Aufruf wird nie fertig, der zweite muss trotzdem eine Antwort bekommen
  const a = make(), m1 = await import(url + "?once=" + n++);
  a.fail.hang = re; const first = Promise.race([ask(m1, path, init, a.db), late(60)]); await late(20); a.fail.hang = null;
  const second = await Promise.race([ask(m1, path, init, a.db), late(1500)]), hung = await first;
  // der erste scheitert, der zweite legt die Tabellen an
  const b = make(), m2 = await import(url + "?once=" + n++); mute = true;
  b.fail.on = re; const bad = await ask(m2, path, init, b.db); b.fail.on = null;
  const good = await ask(m2, path, init, b.db), there = !!b.raw.prepare(`SELECT 1 FROM sqlite_master WHERE name = ?`).get(table); mute = false;
  ok(hung === "hängt" && typeof second === "number" && second !== 500, `${file}: Aufruf nach einem abgebrochenen: ${second}`);
  ok((bad === 500 || file.includes("/stats/")) && typeof good === "number" && good !== 500 && there, `${file}: Aufruf nach einem gescheiterten: ${good}`);
}
console.log = quiet;

// ---- der Baustein selbst
const { once, tables, addColumns } = await import("../../chat-api/once.js").catch(() => ({}));
if (!once) ok(false, "chat-api/once.js fehlt");
else {
  let runs = 0, gate; const slow = once(async () => { runs++; await new Promise(r => { gate = r; }); });
  const p = slow(); await late(1); const p2 = slow(); await late(1); gate(); await p2; const r2 = runs;
  await slow(); ok(r2 === 2 && runs === 2, "zwei gleichzeitige Aufrufe bereiten je selbst vor, danach keiner mehr");
  await Promise.race([p, late(1)]);
  let tries = 0; const bad = once(async () => { if (++tries < 3) throw new Error("x"); });
  const e1 = await bad().then(() => "", e => e.message), e2 = await bad().then(() => "", e => e.message); await bad(); await bad();
  ok(e1 === "x" && e2 === "x" && tries === 3, "ein Fehler wird gemeldet und beim nächsten Aufruf neu versucht");
  const { db, raw, count } = fakeD1({ slow: false }), T = tables(["CREATE TABLE IF NOT EXISTS a (x)", "CREATE TABLE IF NOT EXISTS b (x)"]);
  await T(db); await T(db); ok(count.n === 1 && raw.prepare(`SELECT COUNT(*) AS n FROM sqlite_master`).get().n === 2, "alle Tabellen in einer Abfrage, nur einmal");
  await Promise.all([1, 2, 3].map(() => addColumns(db, { a: { y: "TEXT DEFAULT ''", z: "INTEGER NOT NULL DEFAULT 0" } })));
  ok(raw.prepare(`PRAGMA table_info(a)`).all().map(c => c.name).join() === "x,y,z", "neue Spalten auch bei drei gleichzeitigen Aufrufen genau einmal");
  const n0 = count.n; await addColumns(db, { a: { y: "TEXT" } }); ok(count.n - n0 === 1, "Spalten schon da: nur nachsehen");
  const er = await addColumns(db, { fehlt: { y: "TEXT" } }).then(() => "", e => e.message); ok(!!er, "andere Fehler kommen durch");
}

// ---- kein Dienst teilt ein laufendes Versprechen (functions/api/acct gehört einem anderen Paket)
const files = d => readdirSync(new URL(d, ROOT)).flatMap(f => { const p = d + f; return statSync(new URL(p.replace(/[[\]]/g, c => encodeURIComponent(c)), ROOT)).isDirectory() ? files(p + "/") : /\.js$/.test(p) ? [p] : []; });
const share = files("functions/").concat(files("chat-api/")).filter(f => !/^functions\/api\/acct\//.test(f) && /(\w+)\s*\|\|\s*\(\1\s*=\s*(db\.|\(?async)|if \(!(\w+)\) \3 = db\./.test(readFileSync(new URL(f.replace(/[[\]]/g, c => encodeURIComponent(c)), ROOT), "utf8")));
ok(!share.length, "kein Dienst merkt sich ein laufendes Versprechen" + (share.length ? ": " + share.join(", ") : ""));
console.log(fails ? `${fails} FEHLER` : "alles ok"); process.exit(fails ? 1 : 0);
