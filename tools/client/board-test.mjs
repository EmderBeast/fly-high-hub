// Test für Bestenlisten (functions/api/client/board.js) und ihre Discord-Seite (/api/bot/rank, /api/bot/board) ohne wrangler.
// Aufruf: node tools/client/board-test.mjs
import { readFileSync } from "node:fs";
import { fakeD1 } from "./d1.mjs";
import { onRequest as board, ccWeek } from "../../functions/api/client/board.js";
import { onRequest as bot } from "../../functions/api/bot/[[path]].js";
import { forget } from "../../chat-api/memo.js";
const { db, raw, count } = fakeD1({ slow: false });
raw.exec(`CREATE TABLE users (id TEXT PRIMARY KEY, name TEXT); CREATE TABLE client_tokens (id INTEGER PRIMARY KEY, th TEXT, uid TEXT, seen INTEGER)`);
const sha = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, "0")).join("");
const A = "111111111111111111", B = "222222222222222222", KEY = "k".repeat(40);
const env = { ACCOUNTS_DB: db, HFH_BOT_KEY: KEY };
let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
const read = async r => ({ s: r.status, j: await r.json() });
const put = async (tok, body) => read(await board({ env, request: new Request("https://x/api/client/board", { method: "PUT", headers: { authorization: "Bearer " + tok }, body: JSON.stringify(body) }) }));
const get = async q => { forget(); return read(await board({ env, request: new Request("https://x/api/client/board" + q) })); };   // öffentliche Listen sind sonst bis zu 60 Sekunden alt
const b = async (p, body, key = KEY) => read(await bot({ env, request: new Request("https://x/api/bot/" + p, { method: body ? "POST" : "GET", headers: { authorization: "Bearer " + key }, body: body ? JSON.stringify(body) : undefined }) }));
await get("?kind=cc"); // legt die Tabellen an
const T = { a: "a".repeat(30), b: "b".repeat(30) };
for (const [t, d, g, n] of [[T.a, A, "1", "Anna"], [T.a, A, "2", "Anna2"], [T.b, B, "3", "Ben"]]) {
  raw.prepare(`INSERT OR IGNORE INTO users VALUES (?, ?)`).run("d" + d, n);
  if (g !== "2") raw.prepare(`INSERT INTO client_tokens (th, uid, seen) VALUES (?, ?, ${Date.now()})`).run(await sha(t), "d" + d);
  raw.prepare(`INSERT INTO client_profiles VALUES ('gl', ?, ?, ?, '{}', 0, 0)`).run(g, "d" + d, n);
}
const cc = (u, v, x = {}) => put(T[u === "3" ? "b" : "a"], { kind: "cc", region: "gl", game_uid: u, value: v, ...x }), now = Date.now();
ok(ccWeek(Date.UTC(2026, 11, 14, 5, 59), "gl") === "2026-12-07" && ccWeek(Date.UTC(2026, 11, 14, 6), "gl") === "2026-12-14", "Woche wechselt Mo 06:00 UTC (Global)");
ok(["jp", "pjp"].every(r => ccWeek(Date.UTC(2026, 11, 13, 21), r) === "2026-12-14" && ccWeek(Date.UTC(2026, 11, 13, 20, 59), r) === "2026-12-07"), "Woche wechselt Mo 06:00 dort (Japan)");
{ const page = readFileSync(new URL("../../me/app.js", import.meta.url), "utf8").match(/Date\.now\(\) \+ \(reg === 'jp' \? (-?\d+) : (-?\d+)\) \* 3600000/);   // die Bestenliste rechnet „Diese Woche“ selbst aus
  ok(page && ["jp", "gl"].every((r, i) => { const t = Date.UTC(2026, 11, 14) - page[i + 1] * 36e5; return ccWeek(t, r) === "2026-12-14" && ccWeek(t - 1, r) === "2026-12-07"; }), "Die Seite beginnt „Diese Woche“ zur selben Stunde wie der Server"); }
ok((await cc("1", 300e6, { t: now - 7 * 864e5 })).s === 200 && (await cc("1", 200e6)).s === 200 && (await cc("1", 150e6)).s === 200, "CC-Scores angenommen");
await cc("2", 250e6); await cc("3", 220e6);
ok((await get("?kind=cc")).j.rows[0].value === 300e6, "Gesamtliste behält den Bestwert");
await cc("1", 310e6, { allTimeOnly: true });
ok((await get("?kind=cc")).j.rows[0].value === 310e6, "Alte Rekorde erhöhen nur den Gesamtwert");
const w = (await get("?kind=cc&week=now")).j.rows;
ok(w.length === 3 && w.find(r => r.name === "Anna").value === 200e6, "Woche: Bestwert nur dieser Woche");
ok((await cc("1", 9, { t: now - 9 * 864e5 })).s === 400 && (await cc("1", 9, { t: now + 36e5 })).s === 400, "zu alte/zukünftige Zeit abgelehnt");
ok((await get("?kind=peak&week=now")).s === 400, "Woche nur für CC");
const byName = (await get("?kind=cc&week=now&sort=name")).j.rows;
const anna = byName.find(r => r.name === "Anna");
ok(anna.rank === 3 && anna.previous === 300e6 && !("game_uid" in anna), "Vorwoche pro Spielkonto, Rang bleibt erhalten");
ok(byName.filter(r => r.previous === null).length === 2, "Kein Vergleich ohne Vorwoche");
ok((await get("?kind=cc&week=now&sort=low&offset=1")).j.rows[0].rank === 2, "Sortierung vor Seitenwechsel");
ok((await get("?kind=cc&sort=low")).j.rows[0].rank === 3, "Gesamtwertung aufsteigend");
ok((await get("?kind=cc&sort=bad")).s === 400 && (await get("?kind=cc&week=2026-02-31")).s === 400, "Ungültige Sortierung und Woche abgelehnt");
raw.exec("CREATE TABLE sessions (th TEXT PRIMARY KEY, uid TEXT, expires INTEGER)");
const fixture = "local-board-fixture";
raw.prepare("INSERT INTO sessions VALUES (?,?,?)").run(await sha(fixture),"d"+A,Date.now()+60000);
const clubPath = "?scope=club&kind=cc&week=now&region=gl";
const viewClub = async () => board({env,request:new Request("https://x/api/client/board"+clubPath,{headers:{cookie:"hfh_s="+fixture}})});
const join = (key,id,club) => put(key,{kind:"club",region:"gl",game_uid:id,club,join:true});
ok((await get(clubPath)).s===401 && !(await (await viewClub()).json()).joined, "Club: nur angemeldet und nach Teilnahme");
ok((await join(T.a,"3","91")).s===409,"Club: nur das eigene Profil");
await join(T.a,"1","91"); await join(T.b,"3","91");
const response=await viewClub(), club=await response.json();
ok(response.headers.get("cache-control")==="no-store" && club.rows.length===2 && club.rows[0].name==="Ben" && club.rows[1].rank===2 && !("club" in club), "Club: eigene Rangfolge ohne fremde Clubs oder öffentliche Kennung");
ok(club.standing.rank===2 && club.standing.total===2 && club.standing.best===club.rows[0].value, "Club: Abstand zur Spitze für das ausgewählte Konto");
ok(club.standing.regionRank===3 && club.standing.regionTotal===3 &&
   club.rows.map(r=>r.regionRank).join(",")==="2,3", "Club: regionale Plätze beziehen andere Clubs ein");
ok(w.every(r=>!("regionRank" in r) && !("mine" in r)), "Allgemeine Liste ohne Clubinformationen");
const reversed=await (await board({env,request:new Request("https://x/api/client/board"+clubPath+"&sort=low",
  {headers:{cookie:"hfh_s="+fixture,"X-HFH-Account":"1"}})})).json();
ok(reversed.rows[0].rank===2 && reversed.rows[0].regionRank===3 && reversed.rows[0].mine,
   "Aufsteigende Sortierung behält Club- und Regionsplatz");
await join(T.a,"2","92");
const choose = async id => read(await board({env,request:new Request("https://x/api/client/board"+clubPath,
  {headers:{cookie:"hfh_s="+fixture,"X-HFH-Account":id}})}));
const priorWeek = ccWeek(now - 7 * 864e5, "gl");
raw.prepare("INSERT INTO client_club_week(region,week,game_uid,uid,club,updated) VALUES (?,?,?,?,?,?)")
  .run("gl",priorWeek,"1","d"+A,"88",now - 7 * 864e5);
const archive = async id => read(await board({env,request:new Request("https://x/api/client/board"+clubPath.replace("now",priorWeek),
  {headers:{cookie:"hfh_s="+fixture,"X-HFH-Account":id}})}));
const past = (await archive("1")).j, absent = (await archive("2")).j;
ok(past.standing.rank===1 && past.standing.total===1 && past.standing.best===300e6, "Club: eigene Platzierung der Archivwoche");
ok(past.standing.regionRank===1 && past.standing.regionTotal===1, "Vergleich nur mit Spielern derselben Woche");
ok(past.rows.length===1 && past.rows[0].mine && past.rows[0].value===300e6 && past.week===priorWeek,
  "Archiv zeigt den damaligen Club und Bestwert");
ok(!absent.joined && !absent.rows.length && absent.selected==="2" && absent.accounts.length===2,
  "Ohne Teilnahme kein stiller Wechsel zum anderen Konto");
const first = (await choose("1")).j, second = (await choose("2")).j;
ok(second.standing.regionRank===1 && second.standing.regionTotal===3, "Regionaler Platz folgt gewähltem Konto");
ok(first.accounts.length===2 && first.rows.find(r=>r.mine).name==="Anna" && second.rows.length===1 &&
   second.rows[0].name==="Anna2" && second.rows[0].mine, "Club: getrennte Konten und eigene Markierung");
ok(second.accounts.find(a=>a.id==="2").history[0].value===250e6 && !second.accounts.some(a=>a.id==="3"),
   "Club: Wochenverlauf nur für eigene Konten");
ok((await choose("3")).s===409, "Fremde Konten nicht wählbar");
const tactic = {court:[1101,1102,1103,1104,1105,1106],bench:[1107],libero:0,role:"off",
  gear:[1101,1102,1103,1104,1105,1106,1107].map(id=>[id,80,3,5,[[3010110,12,1000,[[1009,2]]]],[2,2,2,3]]),coach:[1,3]};
const summary = {region:"gl",game_uid:"1",kind:"review",value:200e6,t:now,subs:[[1,1101,1107]],
  tactics:tactic,replay:[[1,true,999,1101,[1101],[],false,[[1101,5,true,false],[0,6,true,true]]]],raw:"never stored"};
const detail = async (id,ref) => read(await board({env,request:new Request("https://x/api/client/board"+clubPath+"&review="+ref,
  {headers:{cookie:"hfh_s="+fixture,"X-HFH-Account":id}})}));
const refOf = async () => (await choose("1")).j.rows.find(r=>r.mine).review;
ok(!(await refOf()) && (await put(T.b,summary)).s===409 && (await put(T.a,{...summary,value:199e6})).s===409,
  "No default sharing, wrong owner and non-record rejected");
ok((await put(T.a,{...summary,replay:[[1,true,1,1,["private"],[],true]]})).s===400,
  "Reject non-numeric replay content");
ok((await put(T.a,summary)).s===200, "Share selected weekly best");
const ref = await refOf(), shown = await detail("1",ref);
ok(ref && shown.j.tactics?.gear.length===7 && shown.j.tactics.gear[0][4][0][3][0][1]===2 && shown.j.replay?.length===1 && !("raw" in shown.j) &&
  !("game_uid" in shown.j) && !JSON.stringify(raw.prepare("SELECT details FROM club_review").all()).includes("never stored"),
  "Private review: allowlisted fields only");
const missing = await board({env,request:new Request("https://x/api/client/board"+clubPath.replace("now",priorWeek)+"&review="+ref,
  {headers:{cookie:"hfh_s="+fixture,"X-HFH-Account":"2"}})});
ok(missing.status===404 && missing.headers.get("cache-control")==="no-store","A review without membership returns no details");
ok((await detail("2",ref)).s===404 && (await get(clubPath+"&review="+ref)).s===401 &&
  (await get("?kind=cc&week=now")).j.rows.every(r=>!("review" in r)), "No reviews outside club or on public board");
ok(JSON.stringify(shown.j.replay[0][7])==="[[1101,5,true,false],[0,6,false,false]]","Ordered contacts with anonymous opponent");
const revoke=async id=>read(await board({env,request:new Request("https://x/api/client/board?review="+ref,
  {method:"DELETE",headers:{origin:"https://x",cookie:"hfh_s="+fixture,"X-HFH-Account":id}})}));
ok((await revoke("2")).s===404 && (await revoke("1")).s===200 && !(await refOf()),"Revocation in the Hub is account-specific");
await put(T.a,{...summary,tactics:null});
const replayOnly=await detail("1",await refOf());
ok((await detail("1",ref)).s===404 && !replayOnly.j.tactics && replayOnly.j.replay.length===1, "Replace tactic with replay alone");
await put(T.a,{...summary,hide:true});
ok(!(await refOf()),"Hide previously shared record");
await put(T.a,{...summary,replay:null});
ok(!(await detail("1",await refOf())).j.replay,"Tactics only");
await cc("1",190e6);
ok(!!(await refOf()),"Lower result keeps the review");
await cc("1",201e6);
ok(!(await refOf()) && raw.prepare("SELECT COUNT(*) AS n FROM club_review").get().n===0,"Higher result removes outdated review");
summary.value=201e6;
await put(T.a,summary);
await join(T.a,"1","99"); await join(T.a,"1","91");
ok(!(await refOf()),"Club change drops saved sharing");
await put(T.a,summary);
await put(T.a,{kind:"club",region:"gl",game_uid:"2",leave:true});
await join(T.b,"3","92");
ok((await (await viewClub()).json()).rows.length===1,"Clubwechsel aktualisiert nur die aktuelle Woche");
await put(T.a,{kind:"club",region:"gl",game_uid:"1",leave:true});
ok(!(await (await viewClub()).json()).joined && (await get("?kind=cc&week=now")).j.rows.length===3,"Austritt lässt allgemeine Rangliste unverändert");
ok(raw.prepare("SELECT COUNT(*) AS n FROM club_review").get().n===0,"Leaving removes review");
const pd = (value, extra) => put(T.a, { kind: "peakdef", region: "gl", game_uid: "1", value, extra });
ok((await pd(71.2, "37/52")).s === 200, "Abwehr-Siegquote angenommen");
ok((await pd(100, "3/3")).s === 400 && (await pd(99, "37/52")).s === 400 && (await pd(50, "")).s === 400, "Abwehr: zu wenige Spiele / falsche Quote abgelehnt");
ok((await b("board?kind=cc&region=gl")).j.rows.length === 0, "Discord-Liste leer ohne Zustimmung");
ok((await b("rank", { discord: A, on: true })).j.has === true && (await b("rank", { discord: "333333333333333333", on: true })).j.has === false, "Zustimmung, has sagt ob es Werte gibt");
let r = (await b("board?kind=cc&region=gl&week=now")).j.rows;
ok(r.length === 1 && r[0].discord === A && r[0].value === 250e6 && !("name" in r[0]) && !JSON.stringify(r).includes("Anna"), "nur Zugestimmte, bestes Konto, kein Spielname");
ok((await b("board?kind=peakdef&region=gl")).j.rows[0].extra === "37/52", "Abwehr-Liste für den Bot");
await b("rank", { discord: A, on: false });
ok((await b("board?kind=cc&region=gl")).j.rows.length === 0, "Austritt wirkt sofort");
ok((await b("board?kind=cc", null, "x".repeat(40))).s === 401 && (await b("rank", { discord: A, on: true }, "x".repeat(40))).s === 401, "nur der Bot");
// Spielkonto wechselt das Hub-Konto: der Eintrag gehört dem, dem die Spieler-ID jetzt gehört
await b("rank", { discord: A, on: true }); await b("rank", { discord: B, on: true });
const claim = (uid, name) => raw.prepare("UPDATE client_profiles SET uid = ?, name = ? WHERE game_uid = '2'").run("d" + uid, name), discord = async q => { forget(); return (await b("board?kind=cc&region=gl" + q)).j.rows.map(x => [x.discord === A ? "A" : "B", x.value]).sort().join(" "); };
claim(B, "Ben2"); ok(!(await discord("")).includes("A,250000000") && !(await discord("&week=now")).includes("A,250000000"), "freigegebene Spieler-ID: der alte Besitzer steht nicht mehr mit ihr in der Discord-Liste: " + await discord(""));
ok((await cc("2", 260e6)).s === 409 && (await put(T.b, { kind: "cc", region: "gl", game_uid: "2", value: 230e6 })).s === 200, "nur der neue Besitzer meldet");
ok(raw.prepare("SELECT uid || value AS x FROM client_board WHERE kind = 'cc' AND game_uid = '2'").get().x === "d" + B + "250000000.0" && raw.prepare("SELECT uid || value AS x FROM client_board_week WHERE game_uid = '2'").get().x === "d" + B + "250000000.0", "der Bestwert bleibt beim Spielkonto und zählt ab jetzt für ihn");
ok(/B,250000000/.test(await discord("")) && /B,250000000/.test(await discord("&week=now")), "auch in der Discord-Liste: " + await discord(""));
claim(A, "Anna2");
// Eingaben und Zwischenspeicher
for (const x of ["null", "[]", "3", "{"]) { const r = await read(await board({ env, request: new Request("https://x/api/client/board", { method: "PUT", headers: { authorization: "Bearer " + T.a }, body: x }) })); ok(r.s === 400 && r.j.error === "bad_json", `Meldung ${x} abgelehnt (${r.s})`); }
ok((await put(T.a, { kind: "cc", extra: "x".repeat(3000) })).s === 413, "zu lang abgelehnt");
ok((await put(T.a, { kind: "constructor", region: "gl", game_uid: "1", value: 1e30 })).j.error === "bad_kind" && (await get("?kind=constructor")).j.error === "bad_board" && (await get("?kind=cc&sort=toString")).j.error === "bad_sort", "nur die vier Listen und drei Sortierungen");
const ask = h => board({ env, request: new Request("https://x/api/client/board?kind=cc&region=gl", { headers: h }) });
forget(); const l1 = await ask(), before = count.n, l2 = await ask({ "if-none-match": l1.headers.get("etag") || "-" }); ok(l2.status === 304 && count.n === before && l1.headers.get("cache-control") === "public, max-age=60", "dieselbe Liste noch einmal: aus dem Speicher, unverändert = 304");
// Eine lange Liste (2350 Einträge, viele gleiche Werte und Namen): jede Stelle stimmt, und die ganze Liste wird dafür nur einmal gelesen
{ const N = 2350, all = Array.from({ length: N }, (_, i) => ({ g: String(700000 + i), value: (i * 7919) % 400, name: "Name " + (i * 31) % 500, at: (i * 13) % 50 }));
  raw.exec("BEGIN"); const i1 = raw.prepare("INSERT INTO client_board VALUES (?, 'jp', ?, ?, ?, '', ?)"), i2 = raw.prepare("INSERT INTO client_profiles VALUES ('jp', ?, ?, ?, '{}', 0, 0)"), i3 = raw.prepare("INSERT INTO client_board_week VALUES ('cc', 'jp', '2026-11-30', ?, ?, ?, ?)");
  for (const x of all) { for (const k of ["peak", "mg"]) i1.run(k, x.g, "d" + A, x.value, x.at); i2.run(x.g, "d" + A, x.name); i3.run(x.g, "d" + A, x.value, x.at); } raw.exec("COMMIT");
  const cmp = (a, b) => a < b ? -1 : a > b ? 1 : 0, rank = [...all].sort((a, b) => b.value - a.value || a.at - b.at || cmp(a.g, b.g)); rank.forEach((x, i) => { x.rank = i + 1; });
  const want = { rank, low: [...rank].sort((a, b) => a.value - b.value || a.rank - b.rank), name: [...rank].sort((a, b) => cmp(a.name.toLowerCase(), b.name.toLowerCase()) || a.rank - b.rank) };
  const seen = []; env.ACCOUNTS_DB = { prepare: sql => { const s = db.prepare(sql), bind = s.bind.bind(s); s.bind = (...a) => { seen.push([sql, a]); return bind(...a); }; return s; }, batch: l => db.batch(l) };
  const whole = () => seen.splice(0).filter(([sql, a]) => /ROW_NUMBER/.test(sql) || (/OFFSET/.test(sql) && a.some(x => typeof x === "number" && x >= 1000))).length;
  const page = async q => read(await board({ env, request: new Request("https://x/api/client/board" + q) })), line = l => l.map(x => `${x.rank}:${x.name}:${x.value}`).join();
  for (const [q, title] of [["?kind=peak&region=jp", "Gesamt"], ["?kind=cc&region=jp&week=2026-11-30", "Woche"]]) { forget(); whole(); const bad = [];
    for (const sort of ["rank", "low", "name"]) for (const at of [0, 100, 150, 900, 950, 999, 1000, 1050, 1999, 2300, 2349, 2350, 2400, 19999, 20000, 1e9, ...Array.from({ length: 20 }, (_, i) => 1001 + i)]) {
      const r = await page(`${q}&sort=${sort}&offset=${at}`), w = want[sort].slice(at, at + 100); if (r.s !== 200 || line(r.j.rows) !== line(w) || r.j.hasMore !== at + 100 < N) bad.push(`${sort} ab ${at}: ${r.s}, ${(r.j.rows || []).length} statt ${w.length}, mehr: ${r.j.hasMore}`); }
    const n = whole(); ok(!bad.length, `${title}: jede Stelle der langen Liste stimmt${bad.length ? "  → " + bad.slice(0, 4).join(" | ") : ""}`); ok(n <= 3, `${title}: 108 Abrufe an 36 Stellen lesen die ganze Liste je Sortierung einmal (${n})`); }
  env.ACCOUNTS_DB = db; }
console.log(fails ? fails + " FEHLER" : "alles ok"); process.exit(fails ? 1 : 0);
