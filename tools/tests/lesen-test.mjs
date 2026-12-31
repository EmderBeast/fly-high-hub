// Testliste: gerechnet wird nur nach einer Änderung (st_texts, st_marks), sonst liest ein Abruf eine Handvoll Zeilen. D1 rechnet nach gelesenen
// Zeilen ab (kostenlos 5 Millionen am Tag), und der Bot fragt jede Minute. Geprüft wird beides: dass wirklich nichts durchgesehen wird, und dass
// jede Instanz trotzdem immer dasselbe sagt wie eine frische Rechnung. Lauf: node --no-warnings tools/tests/lesen-test.mjs
import fs from "node:fs";
import { fakeD1, sha256 } from "../client/d1.mjs";
import * as eins from "../../functions/api/client/tests.js";
import * as zwei from "../../functions/api/client/tests.js?instanz=2";
import * as drei from "../../functions/api/client/tests.js?instanz=3";
import { onRequest as bot } from "../../functions/api/bot/tests.js";
import { onRequest as review } from "../../functions/api/client/review.js";
let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) fails++; console.log((c ? "ok  " : "FEHLER ") + m); };
// Die Uhr startet um 12 Uhr mittags (UTC): Um Mitternacht wird zu Recht neu gerechnet, dann stimmte „auch nach 29 Minuten nicht“ am späten Abend nicht
const MIN = 60e3, DAY = 864e5, real = Date.now; let shift = DAY / 2 - real() % DAY; Date.now = () => real() + shift;
const LIST = JSON.parse(fs.readFileSync(new URL("../../client/tests/list.json", import.meta.url), "utf8")); let list = JSON.stringify(LIST);
const { db: d1, raw, fail } = fakeD1();
// jede Abfrage mitschreiben; at = einmal etwas tun, sobald eine passende Abfrage ihr Ergebnis hat
let log = [], at = null; const after = async (sql, r) => { log.push(sql); if (at && at.re.test(sql)) { const f = at.run; at = null; await f(); } return r; };
const wrap = s => ({ ...s, sql: s.sql, args: s.args, bind: (...a) => wrap(s.bind(...a)), first: async c => after(s.sql, await s.first(c)), all: async () => after(s.sql, await s.all()), run: async () => after(s.sql, await s.run()) });
const db = { prepare: q => wrap(d1.prepare(q)), batch: async l => { const r = await d1.batch(l); for (const s of l) await after(s.sql); return r; } };
raw.exec(`CREATE TABLE users (id TEXT PRIMARY KEY, name TEXT, avatar TEXT, created INTEGER, seen INTEGER); CREATE TABLE sessions (th TEXT PRIMARY KEY, uid TEXT, expires INTEGER); CREATE TABLE client_tokens (id INTEGER PRIMARY KEY, th TEXT, uid TEXT, seen INTEGER)`);
const env = { ACCOUNTS_DB: db, HFH_BOT_KEY: "k".repeat(32), CLIENT_ADMINS: "d900000000000000000", ASSETS: { fetch: async () => new Response(list) } }, BOT = { authorization: "Bearer " + "k".repeat(32) };
const call = async (f, path, h, body) => { const r = await f({ env, request: new Request("https://x/api/" + path, { method: body ? "POST" : "GET", headers: { "content-type": "application/json", ...h }, body: body ? JSON.stringify(body) : undefined }) }); return { s: r.status, j: await r.json().catch(() => null) }; };
raw.prepare(`INSERT INTO sessions VALUES (?, 'd900000000000000000', ?)`).run(await sha256("s".repeat(40)), Date.now() + 1e11);
const EMDER = { cookie: "hfh_s=" + "s".repeat(40), origin: "https://x" }, uid = i => "d" + String(700 + i).padEnd(18, "0"), tok = i => "t".repeat(20) + String(i).padStart(4, "0");
for (let i = 1; i <= 9; i++) { raw.prepare(`INSERT INTO users VALUES (?, 'x', '', 1, 1)`).run(uid(i)); raw.prepare(`INSERT INTO client_tokens (th, uid, seen) VALUES (?, ?, ?)`).run(await sha256(tok(i)), uid(i), Date.now()); }
const queue = async () => { const r = await call(bot, "bot/tests?op=queue", BOT); return r.s === 200 ? r.j.items : [{ id: r.s }]; }, ids = async () => (await queue()).map(x => x.id).join();
ok(await ids() === "", "noch nie ein Match hochgeladen: leere Liste, kein Fehler");
raw.exec(`CREATE TABLE client_simdata (id INTEGER PRIMARY KEY AUTOINCREMENT, t INTEGER NOT NULL, kind TEXT NOT NULL, mh TEXT NOT NULL UNIQUE, ver TEXT, size INTEGER, lines INTEGER, parts INTEGER, srv TEXT DEFAULT '', ls TEXT DEFAULT '')`);
const today = new Date().toISOString().slice(0, 10), open = LIST.items.filter(x => x.g !== null && x.g <= today && !(x.base || {}).gl).map(x => x.k); let seq = 0;
const upload = (srv = "gl", age = 2e5) => { const mh = String(++seq).padStart(64, "0"); return { mh, id: Number(raw.prepare(`INSERT INTO client_simdata (t, kind, mh, ver, size, lines, parts, srv) VALUES (?, 'cc', ?, '9', 1, 1, 1, ?)`).run(Date.now() - age, mh, srv).lastInsertRowid) }; };
const claim = (i, u) => call(eins.onRequest, "client/tests", { authorization: "Bearer " + tok(i) }, { op: "claim", mh: u.mh, kind: "cc", srv: "gl" });
const scan = (u, keys) => call(bot, "bot/tests", BOT, { op: "result", id: u.id, scan: { ok: true, keys, own: keys } }), decide = (u, k, st = "y") => call(bot, "bot/tests", BOT, { op: "decide", id: u.id, by: "checker", rows: [{ k, st, why: "x" }] });
const top = () => raw.prepare(`SELECT MAX(id) AS n FROM client_simdata`).get().n || 0, mark = () => raw.prepare(`SELECT n FROM st_marks WHERE k = 'queue'`).get().n;

// ---------- Stand der Liste ----------
const says = async m => JSON.stringify([(await call(m.onRequest, "client/tests?summary=1")).j, (await call(m.onRequest, "client/tests?server=gl")).j]);
const fresh = async () => { const L = await eins.loadList(env, new Request("https://x/")), n = await eins.openCounts(d1, L, "gl"), w = await eins.pending(d1, "gl"); return JSON.stringify([await eins.summary(d1, L), { srv: "gl", need: L.need, n, p: w.p, hold: await eins.holding(d1, L, "gl", n, w.stuck) }]); };
const later = () => { shift += 21e3; }, same = async () => { later(); const want = await fresh(); return (await says(eins)) === want && (await says(zwei)) === want && (await says(drei)) === want; };
const asks = async f => { log = []; await f(); return log.filter(q => !/^\s*CREATE|PRAGMA/.test(q)).join("\n"); }, BIG = /st_items|st_proofs|st_ledger|st_checks|st_scans/;
{
  const us = []; for (let i = 0; i < 12; i++) { const u = upload(); await claim(1 + i % 9, u); await scan(u, open.slice(i, i + 6)); us.push(u); }
  ok(await same(), "drei Instanzen sagen dasselbe wie eine frische Rechnung");
  later(); let q = await asks(() => says(zwei)); ok(!BIG.test(q) && /st_texts/.test(q), "ohne Änderung liest keine Instanz die Tabellen der Testliste, nur den fertigen Text"); if (BIG.test(q)) console.log(q);
  shift += 29 * MIN; q = await asks(() => says(drei)); ok(!BIG.test(q), "  auch nach 29 Minuten nicht"); shift += 2 * MIN; q = await asks(() => says(drei)); ok(BIG.test(q), "  spätestens nach 30 Minuten wird neu gerechnet");
  // jede Änderung: gleich danach stimmt es in jeder Instanz
  const steps = {
    "neues Match geprüft, Belege warten": async () => { const u = upload(); await scan(u, open.slice(20, 26)); us.push(u); },
    "Beleg angenommen": () => decide(us[0], open[1]), "Beleg abgelehnt": () => decide(us[1], open[3], "n"),
    "von Emder freigegeben": async () => (await call(review, "client/review", EMDER, { st: "y", rows: [{ id: us[2].id, k: open[4] }] })).j.yes === 1,
    "Punkte von Hand": () => call(bot, "bot/tests", BOT, { op: "grant", discord: uid(8).slice(1), pts: 50, note: "x" }),
    "Gesamtstand des Prüfers": () => call(bot, "bot/tests", BOT, { op: "checks", data: { v: "1", gl: { k: Object.fromEntries(LIST.items.map(x => [x.k, [x.t, 0]])) }, jp: { k: {} } } }),
    "späte Meldung": async () => claim(9, us[12])
  };
  for (const [name, f] of Object.entries(steps)) {
    later(); await says(zwei); await says(drei); const before = await fresh(); const r = await f(), now = await fresh(); later();
    ok(r !== false && (await says(zwei)) === now && (await says(drei)) === now && (name === "späte Meldung" || before !== now), name + ": alle Instanzen haben den neuen Stand");
  }
  ok(JSON.parse(await fresh())[0].servers.find(x => x.id === "gl").done > 0, "  (es gibt fertige und wieder offene Einträge)");
  // während eine Instanz rechnet, ändert sich etwas: ihr Ergebnis darf niemand anderes bekommen
  let bad = 0; for (const re of [/SELECT srv, k, n FROM st_items/, /SELECT data FROM st_checks/, /FROM st_ledger WHERE pts > 0/, /SELECT k, n FROM st_items/, /FROM st_proofs WHERE st = 'p'/]) {
    const u = upload(); await scan(u, open.slice(30, 40)); const k = open[30 + bad % 9]; later();
    at = { re, run: async () => { await decide(u, open[31]); await decide(u, open[32], "n"); } }; await says(zwei); if (at) { ok(false, "Abfrage nicht gefunden: " + re); at = null; }
    later(); const now = await fresh(); if ((await says(drei)) !== now || (await says(zwei)) !== now) bad++;
  }
  ok(!bad, `Änderung mitten im Rechnen: der alte Stand bleibt nicht stehen (${bad} falsch)`);
  { const u = upload(); await scan(u, open.slice(44, 48)); later(); at = { re: /SELECT srv, k, n FROM st_items/, run: () => decide(u, open[44]) }; await call(eins.onRequest, "client/tests?summary=1"); ok(JSON.stringify((await call(eins.onRequest, "client/tests?summary=1")).j) === JSON.stringify(JSON.parse(await fresh())[0]), "die eigene Änderung sieht dieselbe Instanz sofort"); }
  // ein langsamer Aufruf mit altem Stand überschreibt den neuen nicht
  const u = upload(); await scan(u, open.slice(40, 44)); later(); at = { re: /SELECT srv, k, n FROM st_items/, run: async () => { await decide(u, open[40]); await call(drei.onRequest, "client/tests?summary=1"); } };
  await call(zwei.onRequest, "client/tests?summary=1"); later(); q = await asks(() => call(eins.onRequest, "client/tests?summary=1")); ok(!BIG.test(q) && await same(), "wer länger rechnet, überschreibt den neueren Text nicht");
  bad = 0; for (let r = 0; r < 10; r++) {
    const some = []; for (let i = 0; i < 6; i++) { const x = upload(); await scan(x, open.slice(50 + i, 56 + i)); some.push(x); } later();
    await Promise.all([...some.map((x, i) => decide(x, open[50 + i + r % 5], i % 3 ? "y" : "n")), ...some.map((x, i) => claim(1 + i, x)), ...[eins, zwei, drei, zwei, drei].map(says)]);
    if (!(await same())) bad++;
  }
  ok(!bad, `10 Runden Prüfen, Melden und Fragen im selben Moment (${bad} falsch)`);
  // Ausfall: ohne gemerkten Text stimmt die Antwort trotzdem; scheitert eine Änderung, ändert sich auch der Stand nicht
  await decide(us[3], open[5]); later(); fail.on = /INSERT INTO st_texts/; ok((await says(zwei)) === await fresh(), "Text nicht gespeichert: die Antwort stimmt trotzdem"); fail.on = null;
  later(); const was = await says(drei); fail.on = /st_marks/; const r = await decide(us[4], open[6]); fail.on = null; later(); ok(r.s === 500 && (await says(drei)) === was && was === await fresh(), "scheitert der Zug, ist auch nichts geändert");
  // neue Fassung der Liste (Deployment, Vorschau mit derselben Datenbank): eigener Text
  const old = await says(zwei); list = JSON.stringify({ ...LIST, need: LIST.need + 1 }); eins.resetList(); drei.resetList(); later();
  const want = await fresh(); ok((await says(drei)) === want && want !== old && (await says(zwei)) === old, "zwei Fassungen der Liste bringen sich nicht durcheinander"); list = JSON.stringify(LIST); eins.resetList(); drei.resetList();
  shift += 2 * DAY; later(); await says(zwei); ok(raw.prepare(`SELECT COUNT(*) AS n FROM st_texts`).get().n <= 2, "alte Texte werden weggeräumt");
}

// ---------- was noch nicht geprüft ist ----------
{
  const done = (from, to) => raw.prepare(`INSERT OR IGNORE INTO st_scans (sid, t, srv, kind, keys, err) SELECT id, 1, 'gl', kind, '[]', '' FROM client_simdata WHERE id BETWEEN ? AND ?`).run(from, to), seed = n => { const a = top() + 1; for (let i = 0; i < n; i++) upload(); return a; };
  const want = () => raw.prepare(`SELECT s.id FROM client_simdata s LEFT JOIN st_scans x ON x.sid = s.id WHERE x.sid IS NULL AND s.t < ? ORDER BY s.id LIMIT 15`).all(Date.now() - 90e3).map(r => r.id).join();
  done(1, 1e9); shift += DAY + 1; await queue(); const a = seed(500); done(a, a + 399); ok(await ids() === want() && (await queue()).length === 15 && mark() === a + 399, "400 von 500 geprüft: die Liste beginnt mit dem ältesten offenen, das Lesezeichen steht davor");
  done(a + 401, a + 499); ok(await ids() === String(a + 400) && mark() === a + 399, "eine Lücke bleibt in der Liste, bis sie geprüft ist"); await scan({ id: a + 400 }, []); ok(await ids() === "" && mark() === top(), "danach rückt es ans Ende");
  seed(3); ok(await ids() === want() && want().split(",").length === 3, "neue Matches stehen sofort darin"); done(1, 1e9); upload("gl", 30e3); ok(await ids() === "", "jünger als 90 Sekunden: noch nicht"); shift += 61e3; ok(await ids() === String(top()), "danach schon");
  raw.exec(`DELETE FROM st_scans WHERE sid = ${a + 7}`); shift += DAY + 1; ok((await queue())[0].id === a + 7, "eine zurückgesetzte Prüfung kommt spätestens am nächsten Tag wieder dran");
  fail.on = /st_marks/; ok((await queue())[0].id === 500, "Ausfall beim Lesen: Fehler statt einer falschen Liste"); fail.on = /INSERT INTO st_marks/; shift += DAY + 1; ok((await queue())[0].id === a + 7, "Lesezeichen nicht gespeichert: die Liste stimmt trotzdem"); fail.on = null; done(1, 1e9);
  // Server erst später benannt: noch einmal vorlegen
  await queue(); const b = seed(20); raw.exec(`UPDATE client_simdata SET srv = '' WHERE id >= ${b}`); raw.exec(`INSERT INTO st_scans (sid, t, srv, kind, keys, err) SELECT id, 1, '', kind, '[]', '' FROM client_simdata WHERE id >= ${b}`);
  ok(await ids() === "", "Matches ohne Server liegen nicht dauernd in der Liste"); raw.exec(`UPDATE client_simdata SET srv = 'na' WHERE id >= ${b}`);
  log = []; for (let i = 0; i < 9; i++) { shift += MIN; await queue(); } ok(!log.some(q => /FROM st_scans x CROSS/.test(q)), "  nachgesehen wird danach nur alle zehn Minuten"); shift += MIN + 1e3;
  const l = await queue(); ok(l.length === 15 && l.every(x => x.again === 1 && x.id >= b), "benannt: sie kommen noch einmal dran");
  const c = upload(); ok((await queue()).map(x => x.id + ":" + (x.again || 0)).join().startsWith(`${c.id}:0,${b}:1,`), "  auch wenn ein neues Match davor hängen bleibt");
  await scan(c, []); await scan({ id: b }, []); ok((await queue())[0].id === b + 1, "  bis sie gezählt sind");
}

// ---------- keine Abfrage des Bots geht eine ganze Tabelle durch ----------
{
  log = []; for (const p of ["bot/tests?op=queue", "bot/tests?op=pending&limit=5"]) await call(bot, p, BOT); later(); await says(zwei); shift += 31 * MIN; await says(zwei);
  const values = q => { let max = 0; for (const m of q.replace(/'(?:[^']|'')*'/g, "").matchAll(/\?(\d*)/g)) max = m[1] ? Math.max(max, +m[1]) : max + 1; return max; };
  const plans = [...new Set(log)].filter(q => /^\s*(SELECT|WITH)/.test(q)).map(q => [q, raw.prepare("EXPLAIN QUERY PLAN " + q).all(...Array(values(q)).fill(1)).map(x => x.detail).join(" | ")]);
  // in st_tries (y) steht nur, was der Bot liegen lässt
  const all = plans.filter(([q, p]) => /SCAN (?!c VIRTUAL|y \||x USING (COVERING )?INDEX st_scans_open)/.test(p) && !/FROM st_items$|FROM st_ledger WHERE pts > 0$|SELECT MAX\(id\)/.test(q));
  ok(plans.length > 9 && !all.length, `${plans.length} Abfragen: keine sieht Matches oder Belege ganz durch`); for (const [q, p] of all) console.log(q + "\n   " + p);
}
console.log(fails ? `${fails} von ${n} FEHLER` : `alle ${n} ok`); process.exit(fails ? 1 : 0);
