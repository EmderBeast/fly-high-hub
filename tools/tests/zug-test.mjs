// Testliste: ein Match wird in EINEM Zug fertig (entscheiden, zählen, gutschreiben, Meldung abschließen). Hier fällt die Datenbank an jeder
// Stelle einmal aus, viele Matches werden auf einmal freigegeben, und Aufrufe laufen gleichzeitig. Ohne Netz, eigene Datenbank im Speicher.
// Lauf: node --no-warnings tools/tests/zug-test.mjs
import fs from "node:fs";
import { fakeD1, sha256 } from "../client/d1.mjs";
import { onRequest as client, revoke, loadList, reopenedAll, allCounts } from "../../functions/api/client/tests.js";
import { onRequest as bot } from "../../functions/api/bot/tests.js";
import { onRequest as review } from "../../functions/api/client/review.js";
import { onRequest as simdata } from "../../functions/api/client/simdata.js";
let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) fails++; console.log((c ? "ok  " : "FEHLER ") + m); };
const LIST = JSON.parse(fs.readFileSync(new URL("../../client/tests/list.json", import.meta.url), "utf8"));
const { db, raw, count, fail } = fakeD1();
raw.exec(`CREATE TABLE users (id TEXT PRIMARY KEY, name TEXT); CREATE TABLE sessions (th TEXT PRIMARY KEY, uid TEXT, expires INTEGER); CREATE TABLE client_tokens (id INTEGER PRIMARY KEY, th TEXT, uid TEXT, seen INTEGER);
  CREATE TABLE client_simdata (id INTEGER PRIMARY KEY AUTOINCREMENT, t INTEGER NOT NULL, kind TEXT NOT NULL, mh TEXT NOT NULL UNIQUE, ver TEXT, size INTEGER, lines INTEGER, parts INTEGER, srv TEXT DEFAULT '', ls TEXT DEFAULT '');
  CREATE TABLE client_simdata_parts (id INTEGER NOT NULL, n INTEGER NOT NULL, data BLOB, PRIMARY KEY (id, n))`);
const env = { ACCOUNTS_DB: db, HFH_BOT_KEY: "k".repeat(32), CLIENT_ADMINS: "d900000000000000000", ASSETS: { fetch: async () => new Response(JSON.stringify(LIST)) } };
const BOT = { authorization: "Bearer " + "k".repeat(32) }, UC = "https://x/api/client/tests", UB = "https://x/api/bot/tests", UR = "https://x/api/client/review";
const call = async (f, url, headers, body) => { const c0 = count.n, r = await f({ env, request: new Request(url, { method: body ? "POST" : "GET", headers: { "content-type": "application/json", ...headers }, body: body ? JSON.stringify(body) : undefined }) }); return { s: r.status, j: await r.json().catch(() => null), n: count.n - c0 }; };
raw.prepare(`INSERT INTO sessions VALUES (?, 'd900000000000000000', ?)`).run(await sha256("s".repeat(40)), Date.now() + 1e8);
const EMDER = { cookie: "hfh_s=" + "s".repeat(40), origin: "https://x" };
const uid = i => "d" + String(700 + i).padEnd(18, "0"), tok = i => "t".repeat(20) + String(i).padStart(4, "0");
for (let i = 1; i <= 45; i++) { raw.prepare(`INSERT INTO users VALUES (?, 'x')`).run(uid(i)); raw.prepare(`INSERT INTO client_tokens (th, uid, seen) VALUES (?, ?, ?)`).run(await sha256(tok(i)), uid(i), Date.now()); }
const today = new Date().toISOString().slice(0, 10), by = new Map(LIST.items.map(x => [x.k, x]));
const free = LIST.items.filter(x => x.g !== null && x.g <= today && !(x.base || {}).gl && x.pts > 1).map(x => x.k); let next = 0; const key = () => free[next++];   // auf Global noch ganz offen
const full = k => by.get(k).pts, half = k => Math.ceil(by.get(k).pts * (LIST.half || 0.5));
let seq = 0;
const upload = (srv = "gl") => { const mh = String(++seq).padStart(64, "0"); return { mh, id: Number(raw.prepare(`INSERT INTO client_simdata (t, kind, mh, ver, size, lines, parts, srv) VALUES (?, 'cc', ?, '9', 1, 1, 1, ?)`).run(Date.now() - 2e5, mh, srv).lastInsertRowid) }; };
const claim = (i, u, srv = "gl") => call(client, UC, { authorization: "Bearer " + tok(i) }, { op: "claim", mh: u.mh, kind: "cc", srv });
const scanned = (u, keys, own = keys) => call(bot, UB, BOT, { op: "result", id: u.id, scan: { ok: true, keys, own } });
const decide = (u, rows) => call(bot, UB, BOT, { op: "decide", id: u.id, by: "checker", rows });
const match = async (i, keys, own) => { const u = upload(); if (i) await claim(i, u); await scanned(u, keys, own); return u; };
const points = i => raw.prepare(`SELECT COALESCE(SUM(pts), 0) AS p FROM st_ledger WHERE uid = ?`).get(uid(i)).p, item = (k, srv = "gl") => (raw.prepare(`SELECT n FROM st_items WHERE srv = ? AND k = ?`).get(srv, k) || { n: 0 }).n;
const report = u => raw.prepare(`SELECT state, pts, why FROM st_claims WHERE mh = ?`).get(u.mh), open = async u => ((await call(bot, UB + "?op=pending", BOT)).j.items || []).some(x => x.id === u.id);
const approve = (list, st = "y") => call(review, UR, EMDER, { st, rows: list });

// ---------- Ausfall an jeder Stelle ----------
await call(bot, UB + "?op=queue", BOT);
for (const [i, [what, re]] of [["Entscheiden", /UPDATE st_proofs SET st = /], ["Zählen", /INSERT INTO st_items/], ["Gutschreiben", /INSERT OR IGNORE INTO st_ledger/], ["Abschließen der Meldung", /UPDATE st_claims SET/]].entries()) {
  const a = key(), b = key(), no = key(), who = i + 1, u = await match(who, [a, b, no]), rows = [{ k: a, st: "y" }, { k: b, st: "y" }, { k: no, st: "n", why: "x" }];
  fail.on = re; const broken = await decide(u, rows); fail.on = null;
  const between = [points(who), item(a), report(u).state, await open(u)].join(), again = await decide(u, rows), third = await decide(u, rows);
  ok(broken.s === 500 && between === "0,0,0,true", `Ausfall beim ${what}: nichts entschieden, der Bot bekommt das Match wieder`);
  ok(again.j.yes === 2 && points(who) === full(a) + full(b) && report(u).state === 1 && report(u).pts === full(a) + full(b) && report(u).why === "ok" && third.j.yes === 0 && item(a) === 1 && item(no) === 0, `  der zweite Versuch gibt alle Punkte, genau einmal (${points(who)})`);
}
{ // zwei Schritte: beim ersten fällt die Datenbank aus, der zweite geht durch
  const a = key(), b = key(), u = await match(5, [a, b]);
  fail.on = /INSERT OR IGNORE INTO st_ledger/; await decide(u, [{ k: a, st: "y" }]); fail.on = null;
  await decide(u, [{ k: b, st: "y" }]); ok(points(5) === full(b) && await open(u), "in zwei Schritten geprüft: das Ausgefallene wartet weiter");
  await decide(u, [{ k: a, st: "y" }]); ok(points(5) === full(a) + full(b) && report(u).pts === points(5), "  und kommt danach dazu");
}

// ---------- viele auf einmal (Emders Seite) ----------
{
  const list = []; let want = 0;
  for (let i = 1; i <= 40; i++) { const k = key(), u = await match(i, [k]); await decide(u, [{ k, st: "u", why: "unklar", lines: ["Zeile"] }]); list.push({ id: u.id, k }); want += full(k); }
  const sum = () => raw.prepare(`SELECT SUM(pts) AS p FROM st_ledger`).get().p, p0 = sum(), page = await call(review, UR, EMDER);
  ok(page.j.items.length === 40 && page.j.items.every(x => x.why === "unklar" && x.lines[0] === "Zeile"), "40 unklare Matches stehen auf der Seite, mit Grund und Auszug");
  fail.on = /INSERT OR IGNORE INTO st_ledger/; const broken = await approve(list); fail.on = null;
  ok(broken.s === 500 && sum() === p0 && (await call(review, UR, EMDER)).j.items.length === 40, "Ausfall mittendrin: keins der 40 ist halb freigegeben");
  const r = await approve(list);
  ok(r.j.yes === 40 && r.j.pts === want && sum() - p0 === want && r.n <= 12, `40 Matches auf einmal freigegeben: ${r.j.pts} von ${want} Punkten, ${r.n} Abfragen`);
}
{ // derselbe Test in einem Klick bei fünf Leuten: volle Punkte, dann halbe bis "need", danach nichts
  const k = key(), us = []; for (let i = 11; i <= 15; i++) us.push(await match(i, [k]));
  const p0 = [11, 12, 13, 14, 15].map(points), r = await approve(us.map(u => ({ id: u.id, k }))), got = [11, 12, 13, 14, 15].map((i, x) => points(i) - p0[x]), need = LIST.need;
  ok(r.j.yes === 5 && item(k) === 5 && got.every((g, x) => g === (x === 0 ? full(k) : x < need ? half(k) : 0)), `derselbe Test bei fünf Leuten in einem Klick: ${got.join(", ")} Punkte`);
  ok(us.every((u, x) => report(u).state === 1 && report(u).why === (x < need ? "ok" : "all_confirmed")), "  wer zu spät kam, liest den Grund");
}
{ // eine Person, zwei Matches mit demselben Test; dazu nur die Karte des Gegners
  const k = key(), g = key(), u1 = await match(16, [k]), u2 = await match(16, [k]), u3 = await match(17, [g], []), p0 = points(16), q0 = points(17);
  const r = await approve([{ id: u1.id, k }, { id: u2.id, k }, { id: u3.id, k: g }]);
  ok(r.j.yes === 3 && points(16) - p0 === full(k) && report(u1).why === "ok" && report(u2).why === "already_yours", "zwei Matches derselben Person: Punkte einmal, beim zweiten steht warum");
  ok(points(17) === q0 && report(u3).why === "not_yours" && item(g) === 1, "nur die Karte des Gegners: zählt für die Liste, keine Punkte");
  ok((await approve([{ id: u1.id, k }, { id: 999999, k }])).j.yes === 0, "schon entschieden oder unbekannt: ändert nichts");
}
{ // ein Match mit sehr vielen unklaren Belegen
  const ks = LIST.items.filter(x => x.g !== null && x.g <= today).map(x => x.k).slice(-160), u = await match(18, ks), wait = raw.prepare(`SELECT k FROM st_proofs WHERE sid = ? AND st = 'p'`).all(u.id).map(x => x.k);
  const r = await decide(u, wait.map(k => ({ k, st: "u", why: "nicht lesbar", lines: ["a", "b"] })));
  ok(wait.length > 25 && r.j.unclear === wait.length && r.j.left === wait.length && r.n <= 8 && !(await open(u)), `${wait.length} unklare Belege in einem Match: ${r.n} Abfragen`);
}

{ // von Hand vergeben (Video statt Mitschnitt): die spätere Aufnahme zählt für den Test, gibt derselben Person aber nichts mehr
  const k = key(), other = key(), g = await call(bot, UB, BOT, { op: "grant", discord: uid(44).slice(1), pts: full(k), note: `Video statt Mitschnitt ${k}` }), p0 = points(44);
  const u = await match(44, [k, other]); await decide(u, [{ k, st: "y" }, { k: other, st: "y" }]);
  ok(g.j.ok && p0 === full(k) && points(44) === full(k) + full(other) && item(k) === 1, "von Hand vergeben, dann aufgenommen: dieser Test nur einmal, der andere normal");
  const v = await match(44, [k]); await decide(v, [{ k, st: "y" }]);
  ok(points(44) === full(k) + full(other) && report(v).why === "already_yours", "  und der Spieler liest „schon deins“");
}

// ---------- gleichzeitig ----------
{ // zwei gleiche Entscheidungen im selben Moment
  const k = key(), u = await match(19, [k]), p0 = points(19), rs = await Promise.all([1, 2, 3].map(() => decide(u, [{ k, st: "y" }])));
  ok(rs.reduce((a, r) => a + r.j.yes, 0) === 1 && item(k) === 1 && points(19) - p0 === full(k), "drei gleiche Entscheidungen zugleich: einmal gezählt, einmal Punkte");
}
{ // ohne Prüfung vor dem Zählen, Server beim Prüfen unbekannt: der Client meldet noch zweimal, während die erste Meldung noch läuft
  env.TESTS_VERIFY = "0";
  for (let i = 0; i < 12; i++) {
    const k = key(), u = upload(""); await scanned(u, [k]);
    const first = claim(20, u, "tw"); while (!report(u)) await new Promise(r => setTimeout(r, 1));
    const rs = await Promise.all([first, claim(20, u, "tw"), claim(20, u, "tw")]);
    if (item(k, "tw") !== 1 || !rs.every(r => r.s === 200)) { ok(false, `drei Meldungen zugleich: ${item(k, "tw")}-mal gezählt, Antworten ${rs.map(r => r.s)}`); break; }
    if (i === 11) ok(true, "dieselbe Meldung dreimal zugleich, Server erst jetzt bekannt: jedes Mal genau einmal gezählt");
  }
  delete env.TESTS_VERIFY;
}
{ // Punkteabzug zweimal im selben Moment: drei Gutschriften bei zwei Leuten
  const [a, b] = [key(), key()], u1 = await match(21, [a, b]), u2 = await match(22, [a]); await decide(u1, [{ k: a, st: "y" }, { k: b, st: "y" }]); await decide(u2, [{ k: a, st: "y" }]);
  raw.prepare(`UPDATE st_items SET n = 9 WHERE srv = 'gl' AND k IN (?, ?)`).run(a, b); raw.prepare(`UPDATE st_proofs SET t = 0 WHERE k IN (?, ?)`).run(a, b);
  raw.prepare(`INSERT INTO st_checks (id, v, data, t) VALUES (1, 'x', ?, 0)`).run(JSON.stringify({ gl: { k: { [a]: [by.get(a).t, 0], [b]: [by.get(b).t, 0] } } }));
  for (const k of [a, b]) by.get(k).t = "s";   // nur Skills, Resonanzen, Bonds und Memories können wieder aufgehen
  const L = await loadList(env, new Request(UC)); for (const k of [a, b]) L.by.get(k).t = "s";
  const p1 = points(21), p2 = points(22), rs = await Promise.all([1, 2, 3].map(() => revoke(db, L, { force: true })));
  const notes = raw.prepare(`SELECT text, users FROM st_notes`).all();
  ok(rs.filter(r => r.revoked === 3).length === 1 && rs.filter(r => r.revoked === 0).length === 2 && notes.length === 1, `Punkteabzug dreimal zugleich: einmal abgezogen, eine Meldung (${rs.map(r => r.revoked)})`);
  ok(p1 - points(21) === full(a) + full(b) && p2 - points(22) === half(a) && JSON.parse(notes[0].users).length === 2 && raw.prepare(`SELECT COUNT(*) AS n FROM st_ledger WHERE src = 'revoked' AND note = ?`).get("revoked:" + full(b)).n >= 1, "  jeder verliert genau seine Punkte, der alte Betrag steht dabei");
  // wieder offen: in einem Klick zwei neue Belege von zwei Leuten. Der erste schließt den Test, der zweite kommt zu spät
  const v1 = await match(23, [a]), v2 = await match(24, [a]), v3 = await match(22, [a]), q = [23, 24, 22].map(points);
  await approve([v1, v2, v3].map(u => ({ id: u.id, k: a }))); const got = [23, 24, 22].map((i, x) => points(i) - q[x]);
  ok(got.join() === [half(a), 0, half(a)].join(), `wieder offener Test, drei Belege in einem Klick: ${got.join(", ")} (der Dritte bekommt seine abgezogenen Punkte zurück)`);
}
// ---------- 31.12.2026: Wechsel- und Libero-Tests ohne Beleg sind wieder offen, Bank-Tests nicht ----------
{
  const pick = end => LIST.items.find(x => x.k.endsWith(end) && x.g !== null && x.g <= today).k, lib = pick(":lib"), out = pick(":out"), bench = pick(":bench");
  const K = Object.fromEntries(Array.from({ length: 250 }, (_, i) => ["x" + i, ["s", 1]]));   // ein voller Gesamtstand
  raw.prepare(`INSERT OR REPLACE INTO st_checks (id, v, data, t) VALUES (1, 'w', ?, 0)`).run(JSON.stringify({ gl: { k: K } }));
  for (const k of [lib, out, bench]) { raw.prepare(`DELETE FROM st_proofs WHERE k = ?`).run(k); raw.prepare(`INSERT OR REPLACE INTO st_items (srv, k, n) VALUES ('gl', ?, ?)`).run(k, LIST.need); }
  const L = await loadList(env, new Request(UC));
  const open1 = (await reopenedAll(db, L, await allCounts(db, L))).gl;
  ok(open1.has(lib) && open1.has(out) && !open1.has(bench), "ohne angenommenen Beleg: Libero- und Wechsel-Test offen, Bank-Test nicht");
  raw.prepare(`INSERT INTO st_proofs (sid, k, srv, own, cnt, st, why, t, by) VALUES (1, ?, 'gl', 1, 0, 'y', '', ?, 'x')`).run(lib, Date.now());
  ok(!(await reopenedAll(db, L, await allCounts(db, L))).gl.has(lib), "  mit angenommenem Beleg wieder zu");
}
// ---------- 01.01.2027: Wechsel- und Libero-Tests stehen in keinem Gesamtstand: er nimmt dafür keine Punkte zurück, nur Emder von Hand. Vorschau ohne Folgen ----------
{
  const free = end => LIST.items.find(x => x.k.endsWith(end) && x.g !== null && x.g <= today && !raw.prepare(`SELECT 1 FROM st_ledger WHERE k = ?`).get(x.k)).k, lib = free(":lib"), out = free(":out");
  const skill = LIST.items.find(x => x.t === "s" && x.g !== null && x.g <= today && !raw.prepare(`SELECT 1 FROM st_ledger WHERE k = ?`).get(x.k)).k, want = new Map([[lib, 7], [out, 9], [skill, 11]]);
  raw.prepare(`DELETE FROM st_ledger WHERE src = 'auto'`).run(); raw.prepare(`DELETE FROM st_notes`).run();
  for (const [k, pts] of want) { raw.prepare(`DELETE FROM st_proofs WHERE k = ?`).run(k); raw.prepare(`INSERT OR REPLACE INTO st_items (srv, k, n) VALUES ('gl', ?, ?)`).run(k, LIST.need);
    raw.prepare(`INSERT INTO st_ledger (uid, srv, k, pts, t, src, mh, note, first) VALUES ('d123456789012345678', 'gl', ?, ?, 0, 'auto', 'm', '', 0)`).run(k, pts); }
  const has = k => raw.prepare(`SELECT pts FROM st_ledger WHERE k = ? AND src = 'auto'`).get(k)?.pts || 0, send = async (op, x) => (await call(bot, UB, BOT, { op, data: { v: "neu", gl: { k: { ...Object.fromEntries(Array.from({ length: 250 }, (_, i) => ["x" + i, ["s", 1]])), [skill]: ["s", x] } }, jp: { k: {} } } })).j;
  const before = raw.prepare(`SELECT data FROM st_checks`).get().data, v1 = await send("checks-preview", 1), v2 = await send("checks-preview", 0);
  ok(v1.ok && v1.credits === 0 && v1.pts === 0 && v1.tests.length === 0, `Vorschau, alles belegt: nichts fiele weg (${JSON.stringify(v1)})`);
  ok(v2.ok && v2.credits === 1 && v2.pts === 11 && JSON.stringify(v2.tests) === JSON.stringify([{ srv: "gl", k: skill }]), `Vorschau, ein Skill nicht belegt: genau diese Gutschrift (${JSON.stringify(v2)})`);
  ok(raw.prepare(`SELECT data FROM st_checks`).get().data === before && [...want].every(([k, p]) => has(k) === p) && !raw.prepare(`SELECT COUNT(*) AS n FROM st_notes`).get().n, "  die Vorschau ändert nichts");
  const real = await send("checks", 0);
  ok(real.revoked === 1 && !has(skill) && has(lib) === 7 && has(out) === 9 && /−11 \([^,]+\)\./.test(raw.prepare(`SELECT text FROM st_notes`).get().text), `Gesamtstand: nur der Skill, Wechsel und Libero behalten ihre Punkte (${JSON.stringify(real)})`);
  const hand = await revoke(db, await loadList(env, new Request(UC)), { force: true });
  ok(hand.revoked === 2 && !has(lib) && !has(out), "  von Hand nimmt Emder auch die zurück");
}
// ---------- 02.01.2027: ausgelagerte Mitschnitte ----------
{
  const u = upload(), get = (f, url, h) => f({ env, request: new Request(url, { headers: h }) }), parts = raw.prepare(`INSERT INTO client_simdata_parts VALUES (?, ?, ?)`);
  const both = async () => [await get(bot, UB + "?op=file&id=" + u.id, BOT), await get(simdata, "https://x/api/client/simdata?id=" + u.id, EMDER)];
  parts.run(u.id, 0, new Uint8Array([1, 2])); parts.run(u.id, 1, new Uint8Array([3]));
  const there = await both(); ok(there.every(r => r.status === 200) && (await Promise.all(there.map(r => r.arrayBuffer()))).every(b => [...new Uint8Array(b)].join() === "1,2,3"), "Mitschnitt da: Bot und Emder bekommen ihn ganz");
  raw.prepare(`DELETE FROM client_simdata_parts WHERE id = ?`).run(u.id);
  const gone = await both(); ok(gone.every(r => r.status === 410) && (await gone[0].json()).error === "moved", "  ausgelagert: 410 statt einer leeren Datei, die als kaputt gälte");
  ok((await get(bot, UB + "?op=file&id=99999999", BOT)).status === 404, "  nie dagewesen: weiter 404");
}

// ---------- 02.01.2027: falsch angenommene Belege berichtigen, die Punkte bleiben ----------
{
  const [a, b] = [key(), key()], u1 = await match(31, [a, b]), u2 = await match(32, [a]), u3 = await match(33, [a]); await decide(u1, [{ k: a, st: "y" }, { k: b, st: "y" }]); await decide(u2, [{ k: a, st: "y" }]);
  const had = [31, 32].map(points), rows = [{ id: u1.id, k: a }, { id: u1.id, k: b }, { id: u2.id, k: a }], send = (rows, x = {}) => call(bot, UB, BOT, { op: "correct", rows, why: "substitution, not a libero swap", ...x }), st = (u, k) => raw.prepare(`SELECT st, by, cnt, why FROM st_proofs WHERE sid = ? AND k = ?`).get(u.id, k);
  const show = await send(rows); ok(show.j.ok && show.j.changed === 0 && show.j.rows.length === 3 && show.j.rows[0].n === 2 && item(a) === 2 && st(u1, a).st === "y", "Berichtigen ohne apply zeigt nur, was sich ändern würde");
  const bad = await send([...rows, { id: u3.id, k: a }], { apply: true }); ok(bad.s === 409 && item(a) === 2 && item(b) === 1 && st(u1, a).st === "y", "  ist einer davon nicht angenommen, ändert sich nichts");
  ok((await call(bot, UB, {}, { op: "correct", rows, why: "x", apply: true })).s === 401 && (await send(rows, { apply: true, why: "" })).s === 400, "  nur der Bot, und nur mit Grund");
  fail.on = /UPDATE st_proofs SET st = 'n'/; const broken = await send(rows, { apply: true }); fail.on = null; ok(broken.s === 500 && item(a) === 2 && item(b) === 1, "  fällt die Datenbank dabei aus, ist nichts passiert");
  const real = await send(rows, { apply: true }), twice = await send(rows, { apply: true });
  ok(real.j.changed === 3 && twice.s === 409 && item(a) === 0 && item(b) === 0 && st(u1, a).st === "n" && st(u1, a).by === "emder" && st(u1, a).cnt === 0, `  berichtigt: drei Belege zählen nicht mehr, genau einmal (${JSON.stringify([real.j.changed, item(a), item(b)])})`);
  ok([31, 32].map(points).join() === had.join() && had[0] === full(a) + full(b), "  die Punkte bleiben");
  await call(bot, UB, BOT, { op: "decide", id: u1.id, by: "recheck", rows: [{ k: a, st: "y" }] }); ok(st(u1, a).st === "n" && item(a) === 0, "  ein neuer Prüflauf ändert sie nicht wieder");
  raw.prepare(`UPDATE st_proofs SET cnt = 1 WHERE sid = ? AND k = ?`).run(u1.id, b); raw.prepare(`UPDATE st_items SET n = 1 WHERE srv = 'gl' AND k = ?`).run(b);
  const old = await send([{ id: u1.id, k: b }], { apply: true }); ok(old.j.changed === 1 && old.j.rows[0].st === "n" && item(b) === 0, "  abgelehnt, steckt aber noch im Zähler: fällt ebenso heraus");
  await decide(u3, [{ k: a, st: "y" }]); ok(item(a) === 1 && points(33) === full(a), "  der nächste richtige Beleg zählt als erster");
}
console.log(fails ? `${fails} von ${n} FEHLER` : `alle ${n} ok`); process.exit(fails ? 1 : 0);
