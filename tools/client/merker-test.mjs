// Merker statt ganzer Tabellen: die Zwischensumme über alle hochgeladenen Matches (client/simdata.js, client_simdata_sum) und das Lesezeichen der
// Prüfliste für den Bot (bot/tests.js, st_marks). Beide lesen nur, was seit dem letzten Mal dazukam, und müssen immer dasselbe sagen wie
// ein Blick in alle Zeilen: auch wenn gleichzeitig hochgeladen, gelöscht, benannt und geprüft wird. Aufruf: node tools/client/merker-test.mjs
import { gzipSync } from "node:zlib";
import { welt, many } from "./welt.mjs";
import { forget } from "../../chat-api/memo.js";
let fails = 0; const only = process.argv[2] || "", ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
const w = await welt({ slow: false, users: 2 }); w.env.CLIENT_ADMINS = w.uid[1]; const { raw } = w;
const real = Date.now, DAY = 864e5; let shift = 0; Date.now = () => real() + shift;
const teil = async (name, f) => { if (!name.includes(only)) return; shift = 0; w.reset(); console.log("--- " + name); await f(); w.slow(false); };
const KINDS = ["cc", "peak", "tc", "pm", "fr"], LSS = ["garena:3019", "garena:4001", "garena:4002", ""], pick = a => a[Math.floor(Math.random() * a.length)];
let nr = 0; const mh = () => (++nr).toString(16).padStart(64, "0"), ip = () => `10.${nr >> 16 & 255}.${nr >> 8 & 255}.${nr & 255}`;
const up = (kind = pick(KINDS), ls = pick(LSS)) => w.call("client/simdata", "", { ip: ip(), body: new Uint8Array(gzipSync(`{"hfhsim":1,"kind":"${kind}"}\n{"mid":771}`)), h: { "content-type": "application/gzip", "x-hfh-kind": kind, "x-hfh-match": mh(), "x-hfh-ls": ls } });
const seed = (n, t = 1) => { const q = raw.prepare(`INSERT INTO client_simdata (t, kind, mh, ver, size, lines, parts, srv, ls) VALUES (?, ?, ?, '', 1000, 1, 1, ?, ?)`); raw.exec("BEGIN"); for (let i = 0; i < n; i++) { const ls = pick(LSS); q.run(t, pick(KINDS), mh(), ls === "garena:3019" ? "gl" : "", ls); } raw.exec("COMMIT"); };
const top = () => w.n(`SELECT MAX(id) FROM client_simdata`) || 0, ids = () => w.all(`SELECT id FROM client_simdata`).map(r => r.id);

// ---------- Zwischensumme
const all = () => { const o = {}; for (const r of w.all(`SELECT kind, srv, COUNT(*) AS n FROM client_simdata GROUP BY kind, srv`)) o[(r.srv || "?") + ":" + r.kind] = r.n; return JSON.stringify(Object.entries(o).sort()); };
const said = async (i = 0) => { const r = await w.call("client/simdata", "?stats=1", { i }), o = {}; for (const [s, x] of Object.entries(r.j.srv)) for (const k of KINDS) if (x[k]) o[s + ":" + k] = x[k]; const sum = KINDS.reduce((n, k) => n + r.j[k], 0); return sum === w.n(`SELECT COUNT(*) FROM client_simdata`) ? JSON.stringify(Object.entries(o).sort()) : `Summe ${sum}`; };
const same = async i => { forget(); return (await said(i)) === all(); }, upto = () => w.n(`SELECT upto FROM client_simdata_sum`);
const label = (ls, code) => w.call("client/seen", "", { as: 1, body: { op: "label", ls, code } }), del = id => w.call("client/simdata", "", { as: 1, body: { op: "delete", id } });
await teil("Zwischensumme", async () => {
  ok(await same(), "ohne ein einziges Match"); seed(950); ok(await same() && (upto() === 0 || upto() === top()), "950 Matches"); ok(await same(1), "eine andere Instanz sagt dasselbe");
  seed(100); ok(await same() && upto() === top(), "nach 100 weiteren rückt der Merker nach"); seed(60); ok(await same() && upto() < top(), "dazwischen wird nur der Rest gezählt");
  ok((await up()).j.ok && await same(), "ein neues Match"); await label("garena:4001", "na"); ok(await same() && all().includes('"na:'), "Server benannt: seine alten Matches zählen dort");
  await del(3); ok(await same() && w.n(`SELECT COUNT(*) FROM client_simdata`) === 1110, "Match gelöscht"); await label("garena:4001", ""); ok(await same(), "Name wieder weg");
  raw.exec(`DELETE FROM client_simdata WHERE id <= 40`); shift += DAY + 1; ok(await same(), "von Hand geändert: spätestens am nächsten Tag stimmt es wieder");
});
await teil("Zwischensumme, alles zugleich", async () => {
  let bad = 0; for (let r = 0; r < 12; r++) {
    seed(90); w.slow(true);
    await many(14, i => i < 4 ? up() : i < 9 ? (forget(), w.call("client/simdata", "?stats=1", { i: i % 3 })) : i < 11 ? del(pick(ids())) : label(pick(LSS.slice(1, 3)), pick(["na", "jp", ""])));
    w.slow(false); if (!(await same()) || !(await same(1)) || !(await same(2))) bad++;
  }
  ok(!bad, `12 Runden mit Hochladen, Zählen, Löschen und Benennen im selben Moment (${bad} falsch)`);
});
await teil("Speicher voll", async () => {
  seed(5); raw.exec(`UPDATE client_simdata SET size = 399999000`); ok((await up()).j.ok, "knapp unter der Grenze geht noch eins"); raw.exec(`UPDATE client_simdata SET size = 400000000`); raw.exec(`DELETE FROM client_simdata_sum`);
  const r = await up(); ok(r.s === 507 && r.j.error === "full" && w.n(`SELECT COUNT(*) FROM client_simdata`) === 6 && w.n(`SELECT COUNT(*) FROM client_simdata_parts`) === 1, "voll: abgelehnt, nichts Halbes gespeichert");
});

// ---------- Lesezeichen der Prüfliste
const queue = async (i = 0) => { const r = await w.call("bot/tests", "?op=queue", { bot: true, i }); return r.s === 200 ? r.j.items : [{ id: r.s }]; }, mark = () => w.n(`SELECT n FROM st_marks WHERE k = 'queue'`);
const open = () => w.all(`SELECT s.id FROM client_simdata s LEFT JOIN st_scans x ON x.sid = s.id WHERE x.sid IS NULL AND s.t < ? ORDER BY s.id LIMIT 15`, Date.now() - 90e3).map(r => r.id).join(), got = async i => (await queue(i)).map(r => r.id).join();
const scan = id => w.call("bot/tests", "", { bot: true, body: { op: "result", id, scan: { v: "1", err: "kaputt", keys: [] } } }), done = (from, to) => raw.prepare(`INSERT OR IGNORE INTO st_scans (sid, t, srv, kind, keys, err) SELECT id, 1, '', kind, '[]', 'x' FROM client_simdata WHERE id BETWEEN ? AND ?`).run(from, to);
await teil("Prüfliste", async () => {
  ok(await got() === "", "nichts hochgeladen"); shift += DAY; seed(500); const a = top() - 499; done(a, a + 399); ok(await got() === open() && (await queue()).length === 15 && mark() === a + 399, "400 geprüft: das Lesezeichen steht davor, die Liste beginnt mit dem ältesten offenen");
  done(a + 401, a + 499); ok(await got() === String(a + 400) && mark() === a + 399, "eine Lücke bleibt in der Liste, bis sie geprüft ist"); await scan(a + 400); ok(await got() === "" && mark() === top(), "danach rückt es ans Ende");
  seed(3); ok(await got() === open() && open().split(",").length === 3, "neue Matches stehen sofort darin"); done(1, 1e9); ok(await got() === "" && mark() === a + 499, "wenige neue: es wird nicht jedes Mal neu geschrieben");
  raw.prepare(`INSERT INTO client_simdata (t, kind, mh, size) VALUES (?, 'cc', ?, 1)`).run(Date.now() - 30e3, mh()); ok(await got() === "", "jünger als 90 Sekunden: noch nicht"); shift += 61e3; ok(await got() === String(top()), "danach schon");
  raw.exec(`DELETE FROM st_scans WHERE sid = ${a + 7}`); shift += DAY + 1; ok((await queue())[0].id === a + 7, "eine zurückgesetzte Prüfung kommt spätestens am nächsten Tag wieder dran");
  w.fail.on = /st_marks/; ok((await queue())[0].id === 500, "Ausfall beim Lesen: Fehler statt einer falschen Liste"); w.fail.on = /INSERT INTO st_marks/; shift += DAY + 1; ok((await queue())[0].id === a + 7, "Lesezeichen nicht gespeichert: die Liste stimmt trotzdem"); w.fail.on = null;
});
await teil("Prüfliste, alles zugleich", async () => {
  let bad = 0; seed(200); done(1, 1e9); for (let r = 0; r < 12; r++) {
    seed(30); const list = w.all(`SELECT s.id FROM client_simdata s LEFT JOIN st_scans x ON x.sid = s.id WHERE x.sid IS NULL`).map(x => x.id).sort(() => Math.random() - .5); w.slow(true);
    const rs = await many(34, i => i % 3 ? scan(list[i % list.length]) : i % 2 ? got(i % 4) : (seed(1), got(i % 4))); w.slow(false); if (rs.some(r => r.s && r.s !== 200) || await got() !== open() || await got(1) !== open()) bad++;
  }
  ok(!bad, `12 Runden mit Hochladen, Prüfen und Fragen im selben Moment (${bad} falsch)`);
});
await teil("Server später benannt", async () => {
  seed(20); raw.exec(`UPDATE client_simdata SET ls = 'garena:4001', srv = ''`); raw.exec(`INSERT INTO st_scans (sid, t, srv, kind, keys, err) SELECT id, 1, '', kind, '[]', '' FROM client_simdata`);
  ok(await got() === "" && await got(1) === "", "Matches ohne Server liegen nicht dauernd in der Liste"); await label("garena:4001", "na"); shift += 600e3 + 1;
  const l = await queue(); ok(l.length === 15 && l.every(x => x.again === 1) && (await queue()).length === 15, "benannt: sie kommen noch einmal dran, bis sie geprüft sind"); for (const x of [...l, ...(await queue())]) raw.exec(`UPDATE st_scans SET srv = 'na' WHERE sid = ${x.id}`);
  ok((await queue()).length === 5, "der Rest danach"); raw.exec(`UPDATE st_scans SET srv = 'na'`); ok(await got() === "", "am Ende leer");
});
console.log(fails ? `${fails} FEHLER` : "alles ok"); process.exit(fails ? 1 : 0);
