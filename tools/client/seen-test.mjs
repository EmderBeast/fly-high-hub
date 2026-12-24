// Test für functions/api/client/seen.js ohne wrangler (node:sqlite statt D1). Aufruf: node tools/client/seen-test.mjs
import { fakeD1 } from "./d1.mjs";
import { onRequest } from "../../functions/api/client/seen.js";
import { forget } from "../../chat-api/memo.js";
const { db, raw, count } = fakeD1({ slow: false });
raw.exec(`CREATE TABLE users (id TEXT PRIMARY KEY, name TEXT, avatar TEXT); INSERT INTO users VALUES ('dBOSS', 'Boss', ''), ('dUSER', 'User', ''); CREATE TABLE client_tokens (id INTEGER PRIMARY KEY, th TEXT, uid TEXT, seen INTEGER); CREATE TABLE sessions (th TEXT PRIMARY KEY, uid TEXT, expires INTEGER);
  CREATE TABLE client_simdata (id INTEGER PRIMARY KEY, srv TEXT DEFAULT '', ls TEXT DEFAULT ''); INSERT INTO client_simdata (srv, ls) VALUES ('', 'garena:4001'), ('', 'garena:4002'), ('gl', 'garena:3019')`);
const sha = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, "0")).join("");
const TOK = { boss: "b".repeat(30), u: "u".repeat(30) };
for (const [k, id] of [["boss", "dBOSS"], ["u", "dUSER"]]) raw.prepare(`INSERT INTO client_tokens (th, uid, seen) VALUES (?, ?, ${Date.now()})`).run(await sha(TOK[k]), id);
raw.prepare(`INSERT INTO sessions VALUES (?, 'dBOSS', ?)`).run(await sha("s".repeat(40)), Date.now() + 1e6);
const env = { ACCOUNTS_DB: db, CLIENT_ADMINS: "dBOSS" };
let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
const U = "https://x/api/client/seen";
const post = async (body, ip = "1.2.3.4", h = {}) => {
  const r = await onRequest({ env, request: new Request(U, { method: "POST", headers: { "content-type": "application/json", "cf-connecting-ip": ip, ...h }, body: typeof body === "string" ? body : JSON.stringify(body) }) });
  return { s: r.status, j: await r.json() };
};
const get = async (q) => { forget(); const r = await onRequest({ env, request: new Request(U + q) }); return { s: r.status, j: await r.json(), cc: r.headers.get("cache-control") }; };
const now = () => new Date(Math.floor(Date.now() / 36e5) * 36e5).toISOString().slice(0, 19) + "Z";

// ---- Match Guess
const side = (school, stage, buff, support, score, mood = 3) => ({ school, stage, buff, support, score, power: 100000, genre: 1,
  players: Array.from({ length: 7 }, (_, i) => ({ card: 1000 + school * 100 + i + 1, mood_id: mood + (i % 2), mood_val: 150 })) });
const mg = (ls, recs, term = 6) => ({ hfhseen: 1, kind: "mg", ver: "1.3.0", srv: "", ls, cap: { term, captured: now(), records: recs } });
const GL = [{ day: 6, team1: side(5, 141503, 207, 9971, 4), team2: side(4, 141405, 210, 908, 5) }, { day: 7, team1: side(3, 141305, 125, 2731, 0), team2: side(1, 141104, 7, 4894, 0) }];
const NA = [{ day: 6, team1: side(2, 141204, 204, 500, 5), team2: side(6, 141605, 210, 2200, 4) }, { day: 7, team1: side(7, 141701, 3, 100, 0), team2: side(8, 141802, 5, 90, 0) }];
// gezeigt wird erst, was zwei Anschlüsse am selben Tag gleich melden (Einzelheiten: matchguess-test.mjs)
const both = async b => { await post(b); return await post(b, "5.5.5.5"); }; const three = async b => { await both(b); return await post(b, "6.6.6.6"); };
let r = await post(mg("garena:3019", GL));
ok(r.j.ok && r.j.srv === "gl", "Match Guess vom bekannten Server (gl) angenommen");
const q0 = count.n; await post(mg("garena:3019", GL), "5.5.5.5");
ok(count.n - q0 <= 12, `wenige Datenbank-Anweisungen je Upload (${count.n - q0})`);
ok((await both(mg("garena:4001", NA))).j.srv === "", "unbekannter Server: angenommen, ohne Kürzel");
ok((await three(mg("garena:3020", GL.map(x => ({ ...x, team1: { ...x.team1, support: x.team1.score ? x.team1.support : 1 } }))))).j.srv === "gl", "gleicher Match-Guess-Tag wie gl -> gehört zur selben Gruppe");
await post(mg("garena:3019", GL), "6.6.6.6");
let M = (await get("?mg=1")).j.servers;
ok(Object.keys(M).sort().join() === "garena:4001,gl" && M.gl.term === 6 && M.gl.records.length === 2, "je Server getrennt: " + Object.keys(M));
ok(M.gl.records[1].team2.support === 4894 && M.gl.records[0].team1.score === 4 && M.gl.records[0].reports === 3 && M.gl.records[1].team1.players[0].card === 1301, "Tagesdaten wie gemeldet, 3 Anschlüsse");
ok(M["garena:4001"].records[0].team1.school === 2 && M["garena:4001"].records[0].team1.stage === 141204, "anderer Server, andere Paarung");
// später: Support wächst, Ergebnis kommt dazu; ein einzelner abweichender Stand überstimmt die Mehrheit nicht
const later = GL.map(x => x.day === 7 ? { day: 7, team1: { ...x.team1, support: 3000, score: 5 }, team2: { ...x.team2, support: 5000, score: 3 } } : x);
await both(mg("garena:3019", later));
const fake = GL.map(x => x.day === 7 ? { day: 7, team1: side(3, 141301, 1, 99999, 0), team2: side(1, 141101, 2, 1, 5) } : x);
await post(mg("garena:3019", fake), "66.6.6.6");
M = (await get("?mg=1&srv=gl")).j.servers;
ok(Object.keys(M).join() === "gl" && M.gl.records[1].team1.support === 3000 && M.gl.records[1].team1.score === 5 && M.gl.records[1].team2.score === 3, "Support und Ergebnis nachgetragen");
ok(M.gl.records[1].team1.stage === 141305 && M.gl.records[1].reports === 2, "Mehrheit gewinnt gegen einen abweichenden Stand");
// die nächste Runde, Wochen später
{ const real = Date.now, DAY = 864e5; Date.now = () => real() + 84 * DAY;
  const next = { ...mg("garena:3019", [{ day: 0, team1: side(1, 141101, 1, 5, 0), team2: side(2, 141201, 2, 6, 0) }], 7) }; next.cap.captured = new Date(Date.now() - 6e4).toISOString();
  await both(next); M = (await get("?mg=1&srv=gl")).j.servers; Date.now = real;
  ok(M.gl.term === 7 && M.gl.records.length === 1, "neue Runde ersetzt die alte"); }
// Emder benennt den unbekannten Server
const admin = (body, who = "boss") => post(body, "1.1.1.1", who === "cookie" ? { cookie: "hfh_s=" + "s".repeat(40), origin: "https://x" } : who ? { authorization: "Bearer " + TOK[who] } : {});
ok((await admin({ op: "label", ls: "garena:4001", code: "na" }, "u")).s === 403 && (await admin({ op: "label", ls: "garena:4001", code: "na" }, null)).s === 403, "benennen nur Emder");
ok((await admin({ op: "label", ls: "garena:3019", code: "na" })).s === 400 && (await admin({ op: "label", ls: "garena:4001", code: "xx" })).s === 400, "belegte Server und unbekannte Kürzel abgelehnt");
ok((await admin({ op: "label", ls: "garena:4001", code: "na" }, "cookie")).j.ok, "garena:4001 = na (über Hub-Sitzung)");
M = (await get("?mg=1&srv=na")).j.servers;
ok(M.na && M.na.records[0].team2.school === 6, "Match Guess NA abrufbar");
const S = (await get("?servers=1")).j;
ok(S.map["garena:4001"] === "na" && S.map["garena:3020"] === "gl" && S.map["garena:3019"] === "gl" && S.codes.includes("sea"), "Server-Tabelle " + JSON.stringify(S.map));
ok(raw.prepare(`SELECT srv FROM client_simdata WHERE ls = 'garena:4001'`).get().srv === "na" && raw.prepare(`SELECT srv FROM client_simdata WHERE ls = 'garena:4002'`).get().srv === "", "Match-Uploads dieses Servers nachgezogen");

// ---- Gegner-Teams
const team = (who, cards, o = {}) => ({ who, slot: 0, tier: 4, lvl: 60, pw: 192000, genre: 1, lib: 3, coach: [18, 15], sup: [2, 5, 4], fet: [114410, 114405],
  cards: cards.map((c, i) => [i, c, 80, 6, 4, 7, 231705 + (i ? 1 : 0), 30]), ...o });
const opp = (ls, teams, mode = "peak", season = 16) => ({ hfhseen: 1, kind: "opp", ver: "1.3.0", srv: "", ls, t: Math.floor(Date.now() / 864e5) * 86400, mode, season, teams });
const A = [5001, 5504, 5005, 5003, 5701, 5202, 2513, 5102], B = [5001, 5504, 1101, 1102, 1103, 1104, 2513];
const q1 = count.n;
ok((await post(opp("garena:3019", [team("aaaaa", A), team("bbbbb", B, { tier: 1, coach: [11, 15], genre: 0 })]))).j.ok, "Gegner-Teams angenommen");
ok(count.n - q1 <= 8, `wenige Datenbank-Anweisungen je Upload (${count.n - q1})`);
await post(opp("garena:3019", [team("aaaaa", A)]), "8.8.8.8");                       // derselbe Gegner von einem anderen Nutzer gesehen
await post(opp("garena:3020", [team("ccccc", B)]), "8.8.8.8");                       // zweiter Logik-Server der Gruppe gl
await post(opp("garena:4001", [team("ddddd", [1201, 1202, 1203, 1204, 1205, 1206, 1207])]), "8.8.8.8");
let Ug = (await get("?usage=1&srv=gl&mode=peak")).j;
const card = (u, id) => u.cards.find(c => c.id === id) || {};
ok(Ug.teams === 3 && Ug.players === 3 && Ug.season === 16, `gl: 3 Teams von 3 Gegnern (${Ug.teams}/${Ug.players})`);
ok(card(Ug, 5001).n === 3 && card(Ug, 5701).n === 1 && card(Ug, 1101).n === 2 && card(Ug, 5102).st === 0 && card(Ug, 5001).st === 3, "Karten gezählt, Bank getrennt");
ok(card(Ug, 5001).mem === 231705 && card(Ug, 5001).lv === 80 && Ug.coaches[0].id === 18 && Ug.coaches[0].n === 2 && Ug.genres["1"] === 2 && Ug.tiers["1"] === 1, "Memory, Coach, Spezialität, Rangstufen");
const Un = (await get("?usage=1&srv=na&mode=peak")).j;
ok(Un.teams === 1 && card(Un, 1201).n === 1 && !card(Un, 5001).n, "na getrennt von gl");
ok((await get("?usage=1&srv=gl&mode=peak&tier=1")).j.teams === 1 && card((await get("?usage=1&srv=gl&mode=peak&tier=1")).j, 1101).n === 1, "Filter nach Rangstufe");
// der Gegner stellt um: der neue Stand ersetzt den alten
await post(opp("garena:3019", [team("aaaaa", B)]), "9.9.9.9");
Ug = (await get("?usage=1&srv=gl&mode=peak")).j;
ok(Ug.teams === 3 && !card(Ug, 5701).n && card(Ug, 1101).n === 3, "neuer Stand ersetzt den alten");
await post(opp("garena:3019", [0, 1, 2].map(s => team("eeeee", A, { slot: s })), "tc", 17));
const Ut = (await get("?usage=1&srv=gl&mode=tc")).j;
ok(Ut.teams === 3 && Ut.players === 1 && Ut.season === 17 && (await get("?usage=1&srv=jp")).j.teams === 0, "Triple Clash eigene Zählung, leerer Server leer");
ok((await get("?usage=1&srv=gl")).cc.includes("max-age"), "öffentliche Abfragen dürfen kurz zwischengespeichert werden");

// ---- was nicht ankommen darf
const bad = async (b, m, code = "content") => { const x = await post(b); ok(x.s === 400 && x.j.error === code, m + " abgelehnt (" + x.j.error + ")"); };
await bad("{", "kaputtes JSON", "format");
await bad({ kind: "mg" }, "ohne Kennung", "format");
await bad({ ...mg("garena:3019", GL), kind: "x" }, "falsche Art", "kind");
await bad(mg("Garena 3019", GL), "falscher Server-Rohwert", "server");
await bad(opp("garena:3019", [{ ...team("aaaaa", A), name: "Someone", who: "Someone" }]), "Name statt Kurz-Hash");
await bad(opp("garena:3019", [{ ...team("aaaaa", A), who: "1234567890" }]), "ganze Spieler-ID");
await bad(opp("garena:3019", [team("aaaaa", A.map((c, i) => i ? c : "Kageyama"))]), "Text statt Zahl");
await bad(opp("garena:3019", [team("aaaaa", A.slice(0, 3))]), "zu kleines Team");
await bad({ ...mg("garena:3019", GL), cap: { term: 6, captured: "2026-01-01T00:00:00Z", records: GL } }, "alter Stand");
await bad(mg("garena:3019", [{ day: 1, team1: { ...side(1, 141101, 1, 5, 0), name: "x", players: [{ card: 1, mood_id: 1, mood_val: 1, name: "y" }] }, team2: side(1, 141101, 1, 5, 0) }]), "Schule gegen sich selbst");
await post(opp("garena:3019", [{ ...team("fffff", A), name: "Someone", gid: 1940388811, extra: { deep: "x" } }]));
ok(!JSON.stringify(raw.prepare(`SELECT * FROM client_seen_teams`).all()).match(/Someone|1940388811|deep/) && !JSON.stringify(raw.prepare(`SELECT * FROM client_seen_cards`).all()).match(/Someone|1940388811/), "unbekannte Felder werden nicht gespeichert");
ok((await post("x".repeat(300001))).s === 413, "zu groß abgelehnt");
ok((await admin({ op: "forget", ls: "garena:4001" })).j.ok && (await get("?usage=1&srv=na")).j.teams === 0 && !(await get("?mg=1&srv=na")).j.servers.na, "Emder kann einen Server leeren");
let last; for (let i = 0; i < 301; i++) last = await post(opp("garena:3019", [team("aaaaa", A)]), "4.4.4.4");
ok(last.s === 429, "Tageslimit je Anschluss (300)");
env.SEEN_OFF = "1"; ok((await post(mg("garena:3019", GL))).s === 503, "SEEN_OFF schaltet ab");
console.log(fails ? `${fails} FEHLER` : "alles ok"); process.exit(fails ? 1 : 0);
