// Test für Club Wars (functions/api/client/wars.js, functions/api/bot/wars.js) ohne wrangler, D1-Nachbau auf node:sqlite.
// Aufruf: node tools/client/wars-test.mjs
import { DatabaseSync } from "node:sqlite";
import { onRequest as wars, score, weeksOf, monthNow, settle, champions, ensureWars } from "../../functions/api/client/wars.js";
import { onRequest as bot } from "../../functions/api/bot/wars.js";
import { onRequest as people } from "../../functions/api/client/people.js";
import { ADMIN_H, ensurePeople } from "../../chat-api/people.js";
const raw = new DatabaseSync(":memory:");
const num = (sql, args) => { if (!/\?\d/.test(sql)) return [sql, args]; const out = []; return [sql.replace(/\?(\d+)/g, (_, n) => { out.push(args[n - 1]); return "?"; }), out]; };
const stmt = (sql, args = []) => { const go = m => { const [s, a] = num(sql, args); return raw.prepare(s)[m](...a.map(x => x === undefined ? null : x)); };
  return { bind: (...a) => stmt(sql, a), first: async () => go("get") ?? null, all: async () => ({ results: go("all") }), run: async () => ({ meta: { changes: go("run").changes } }) }; };
const db = { prepare: sql => stmt(sql), batch: async l => { const o = []; for (const s of l) o.push(await s.run()); return o; } };
raw.exec(`CREATE TABLE users (id TEXT PRIMARY KEY, name TEXT, avatar TEXT, created INTEGER, seen INTEGER); CREATE TABLE client_tokens (id INTEGER PRIMARY KEY, th TEXT, uid TEXT, seen INTEGER); CREATE TABLE sessions (th TEXT, uid TEXT, created INTEGER, expires INTEGER)`);
const sha = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, "0")).join("");
let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
let now = Date.parse("2026-12-22T10:00:00Z"); Date.now = () => now;
const env = { ACCOUNTS_DB: db, HFH_BOT_KEY: "geheimer-bot-schluessel-123456" }, tok = i => `token-nummer-${String(i).padStart(12, "0")}`, uid = i => "d" + String(100000000000000000n + BigInt(i));
await ensurePeople(db); await ensureWars(db);
for (let i = 1; i <= 12; i++) {
  raw.prepare(`INSERT INTO users VALUES (?, ?, '', 0, 0)`).run(uid(i), "Hub " + i); raw.prepare(`INSERT INTO client_tokens (th, uid) VALUES (?, ?)`).run(await sha(tok(i)), uid(i));
  raw.prepare(`INSERT INTO client_profiles (region, game_uid, uid, name) VALUES ('gl', ?, ?, ?)`).run(String(i), uid(i), "Spieler " + i);
}
ADMIN_H.push(await sha(uid(12)));
const call = async (i, q = "", body) => { const r = await wars({ env, request: new Request("https://x/api/client/wars" + q, { method: body ? "POST" : "GET", headers: i ? { authorization: "Bearer " + tok(i) } : {}, body: body && JSON.stringify(body) }) }); return { s: r.status, j: await r.json() }; };
const join = (i, club, name) => call(i, "", { op: "join", region: "gl", game_uid: String(i), club: String(club), name });
const val = (i, week, value) => raw.prepare(`INSERT OR REPLACE INTO client_board_week VALUES ('cc', 'gl', ?, ?, ?, ?, 0)`).run(week, String(i), uid(i), value);

ok(weeksOf("2027-01").join() === "2027-01-04,2027-01-11,2027-01-18,2027-01-25" && weeksOf("2027-03").length === 5 && weeksOf("2027-02")[0] === "2027-02-01", "Wochen gehören zum Monat, in dem sie beginnen");
ok(monthNow(now, "gl") === "2027-01" && monthNow(Date.parse("2027-02-01T05:00:00Z"), "gl") === "2027-01" && monthNow(Date.parse("2027-02-01T06:00:00Z"), "gl") === "2027-02", "Monat wechselt mit der Club-Contest-Woche");
// Wertung
const P = (club, n, week = "2027-01-04") => Array.from({ length: n }, (_, i) => ({ club, game_uid: club + i, uid: club + i, week }));
const W = weeksOf("2027-01").slice(0, 2);
let S = score([...P("A", 8), ...P("B", 5), ...P("C", 2)], { [W[0]]: Object.fromEntries([...Array(8)].map((_, i) => ["A" + i, 10]).concat([...Array(5)].map((_, i) => ["B" + i, 11]))) }, W);
ok(S.list.map(c => c.club).join() === "B,A" && S.list[1].sum === 50 && S.few.length === 1, "nur die fünf besten zählen, unter drei Antretenden zählt der Club nicht");
ok(S.list[0].points === 25 && S.list[1].points === 18 && S.list[0].weeks[1].points === 0, "Punkte nach Platz, eine Woche ohne Werte gibt keine");
S = score([...P("A", 3), ...P("B", 3)], { [W[0]]: { A0: 100, B0: 50 }, [W[1]]: { A0: 10, B0: 20 } }, W); ok(S.list[0].club === "A" && S.list[0].points === S.list[1].points, "Gleichstand: höhere Summe gewinnt");
S = score([...P("A", 3), ...P("B", 3)], { [W[0]]: { A0: 10, B0: 10 } }, W); ok(S.list[0].place === 1 && S.list[1].place === 1 && S.list[1].points === 25, "ganz gleich: beide Erster");
S = score([...P("A", 2), ...P("A", 1, W[1]).map(x => ({ ...x, game_uid: "A9" })), ...P("B", 3)], { [W[0]]: { A9: 999, B0: 1 } }, W); ok(S.list[0].club === "B", "wer später antritt, zählt erst ab seiner Woche");

// Antreten
ok((await call(0)).j.state === "signup" && (await call(0, "", { op: "join", region: "gl" })).s === 401, "Rangliste öffentlich, antreten nur angemeldet");
ok((await call(1, "", { op: "join", region: "gl", game_uid: "2", club: "777" })).s === 409, "nur mit dem eigenen Spielkonto");
ok((await join(1, 777, "schau discord.gg/x")).j.error === "bad_name", "kein Link im Clubnamen");
let r = (await join(1, 777, "Karasuno")).j; ok(r.me["1"].need === 2 && r.me["1"].name === "Karasuno" && r.me["1"].from === "2027-01-04" && r.few === 1, "angetreten, es fehlen zwei");
r = (await join(2, 777, "Anderer Name")).j; ok(r.me["2"].name === "Karasuno", "den Namen gibt der Erste");
await join(3, 777); for (const i of [4, 5, 6]) await join(i, 888, "Nekoma"); await join(7, 999, "Allein");
ok((await call(7, "", { op: "leave", region: "gl", game_uid: "7" })).s === 200 && !(await call(7)).j.me["7"], "zurückziehen vor dem ersten Wert");
r = (await call(0)).j; ok(r.clubs.length === 2 && !JSON.stringify(r).match(/777|888|d1000/), "Rangliste ohne Club-Nummern und Konto-IDs");
now = Date.parse("2027-01-06T10:00:00Z"); for (const [i, v] of [[1, 100], [2, 50], [3, 10], [4, 90], [5, 40], [6, 5]]) val(i, "2027-01-04", v);
r = (await call(1)).j; ok(r.state === "running" && r.clubs[0].name === "Karasuno" && r.clubs[0].sum === 160 && r.me["1"].members.length === 3 && r.me["1"].members[0].name === "Spieler 1", "laufende Rangliste, eigener Club mit Mitspielern");
ok((await join(1, 888)).j.error === "club_fixed" && (await call(1, "", { op: "leave", region: "gl", game_uid: "1" })).s === 409, "nach dem ersten Wert gilt der Club für den ganzen Monat");
ok((await call(1, "?mod=1")).s === 403 && (await call(1, "", { op: "out", region: "gl", month: "2027-01", game_uid: "4", on: 1 })).s === 403, "Prüfen nur Emder");
ok((await call(12, "?mod=1")).j.rows.length === 6, "Emder sieht alle Antretenden");
await call(12, "", { op: "out", region: "gl", month: "2027-01", game_uid: "6", on: 1 }); ok((await call(0)).j.clubs.length === 1, "aus der Wertung genommen: Club unter drei");
await call(12, "", { op: "out", region: "gl", month: "2027-01", game_uid: "6", on: 0 }); await call(12, "", { op: "name", region: "gl", club: "888", name: "" });
ok((await call(0)).j.clubs[1].name === "Club …888", "Clubname gelöscht");
await call(12, "", { op: "name", region: "gl", club: "888", name: "Nekoma" }); ok((await join(4, 888, "Neu")).j.me["4"].name === "Nekoma", "Emders Name bleibt");

// Abschluss
now = Date.parse("2027-02-03T10:00:00Z"); ok((await call(0, "?month=2027-01")).j.state === "check" && (await champions(db)).month === null, "drei Tage Prüfung");
now = Date.parse("2027-02-04T07:00:00Z"); r = (await call(0, "?month=2027-01")).j; ok(r.state === "final" && r.clubs[0].name === "Karasuno" && r.months.join() === "2027-02,2027-01", "Ergebnis steht fest");
await settle(db); val(4, "2027-01-04", 9999); r = (await call(0, "?month=2027-01")).j; ok(r.clubs[0].name === "Karasuno", "später gemeldete Werte ändern nichts mehr");
const b1 = JSON.parse(raw.prepare(`SELECT data FROM client_badges WHERE uid = ?`).get(uid(1)).data).list; ok(b1.length === 1 && b1[0].name === "Club Wars 2027-01 Global: 1st place", "Abzeichen genau einmal");
const me = await (await people({ env, request: new Request("https://x/api/client/people?code=x", { headers: { authorization: "Bearer " + tok(1) } }) })).json(); ok(me.error === "not_found", "Profil-Dienst läuft mit der Abzeichen-Tabelle");
const B = async k => { const x = await bot({ env, request: new Request("https://x/api/bot/wars", { headers: k ? { authorization: "Bearer " + k } : {} }) }); return { s: x.status, j: await x.json() }; };
ok((await B()).s === 401, "Rollenliste nur für den Bot"); r = await B(env.HFH_BOT_KEY); ok(r.j.month === "2027-01" && r.j.discord.length === 3 && r.j.discord[0] === uid(1).slice(1), "Rolle für den Siegerclub " + JSON.stringify(r.j));
ok((await call(1, "?region=xx")).s === 400 && (await call(1, "?month=2028-01")).s === 400 && (await call(1, "?region=jp")).j.clubs.length === 0, "Region und Monat geprüft, Japan getrennt");
console.log(fails ? `${fails} FEHLER` : "alles ok"); process.exit(fails ? 1 : 0);
