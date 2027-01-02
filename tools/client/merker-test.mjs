// Merker statt ganzer Tabellen: die Zwischensumme über alle hochgeladenen Matches (client/simdata.js, client_simdata_sum) und das Lesezeichen der
// Prüfliste für den Bot (bot/tests.js, st_marks). Beide lesen nur, was seit dem letzten Mal dazukam, und müssen immer dasselbe sagen wie
// ein Blick in alle Zeilen: auch wenn gleichzeitig hochgeladen, gelöscht, benannt und geprüft wird. Aufruf: node tools/client/merker-test.mjs
import { gzipSync } from "node:zlib";
import { welt, many } from "./welt.mjs";
import { forget } from "../../chat-api/memo.js";
let fails = 0; const only = process.argv[2] || "", ok = (c, m, more) => { console.log((c ? "ok   " : "FAIL ") + m + (c || more === undefined ? "" : "\n       " + JSON.stringify(more))); if (!c) fails++; };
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
// Ein Bot, der fragt, der Reihe nach die Dateien holt und prüft. Zu den Matches in hard meldet er nichts (crash: dort bricht er ab, off: er prüft gerade gar nichts, nur: so viele schafft er)
const good = id => w.call("bot/tests", "", { bot: true, body: { op: "result", id, scan: { ok: true, keys: [] } } }), MIN = 60e3, HALF = 30 * MIN + 1e3;
const bot = async (hard, { crash, off, nur = 99 } = {}) => { const l = (await queue()).map(x => x.id); shift += 1e3; for (const id of off ? [] : l.slice(0, nur)) { await w.call("bot/tests", "?op=file&id=" + id, { bot: true }); if (!hard.has(id)) await good(id); else if (crash) break; } return l; };
const fresh = n => { seed(n, Date.now()); raw.exec(`INSERT OR IGNORE INTO client_simdata_parts (id, n, data) SELECT id, 0, x'1f8b' FROM client_simdata`); return top() - n + 1; }, left = () => w.n(`SELECT COUNT(*) FROM client_simdata s LEFT JOIN st_scans x ON x.sid = s.id WHERE x.sid IS NULL`), closed = () => w.n(`SELECT COUNT(*) FROM st_scans WHERE err = 'no_result'`);
const tries = () => { try { return w.n(`SELECT COUNT(*) FROM st_tries`); } catch (e) { return "keine Tabelle"; } };
await teil("Prüfliste, eins lässt sich nie prüfen", async () => {
  const a = fresh(300), hard = new Set([a]); done(a + 1, a + 299); shift += DAY + 1; let n = 0;
  for (let i = 0; i < 13; i++) { shift += MIN; await bot(hard); } ok(mark() === top() && left() === 1, `es hält das Lesezeichen nicht auf (${top() - mark()} davor)`);
  for (let i = 0; i < 120; i++) { shift += MIN; if (i % 10 === 0) fresh(1); n += (await bot(hard)).includes(a); } ok(n >= 3 && n <= 5, `in den nächsten zwei Stunden kommt es alle 30 Minuten dran (${n}-mal)`); ok(left() <= 2, "  und neue werden wie immer geprüft");
  await good(a); hard.clear(); shift += 5 * MIN; await bot(hard); ok(left() === 0 && tries() === 0, "geht es doch noch, ist es geprüft und nichts bleibt zurück"); ok(await got() === "", "  die Liste ist leer");
});
await teil("Prüfliste, der Bot bricht an einem Match ab", async () => {
  const a = fresh(30), hard = new Set([a]); shift += 2 * MIN; for (let i = 0; i < 25; i++) { shift += MIN; await bot(hard, { crash: true }); } ok(left() < 8, `es kommt nach hinten, die anderen werden geprüft (${left() - 1} warten noch)`);
  for (let i = 0; i < 24 && left() > 1; i++) { shift += HALF; await bot(hard, { crash: true }); } ok(left() === 1 && closed() === 0, "  am Ende alle, und keins gilt seinetwegen als unlesbar", [left(), closed()]);
});
await teil("Prüfliste, viele lassen sich nicht prüfen", async () => {
  const a = fresh(50), hard = new Set(Array.from({ length: 45 }, (_, i) => a + i)); shift += 2 * MIN; let done = 0, past = 0;
  for (let i = 1; i <= 90 && !(done && past); i++) { shift += MIN; await bot(hard); if (!done && left() === 45) done = i; if (!past && top() - mark() < 20) past = i; } ok(done && done <= 60 && past, `45 davor, 5 dahinter: die dahinter sind nach ${done} Minuten geprüft, nach ${past} hält keins mehr das Lesezeichen auf`);
});
await teil("Prüfliste, irgendwann ist Schluss", async () => {
  const a = fresh(3), hard = new Set([a]); await good(a + 1); await good(a + 2); await w.call("client/tests", "", { as: 0, body: { op: "claim", mh: w.all(`SELECT mh FROM client_simdata WHERE id = ?`, a)[0].mh, kind: "cc", srv: "gl" } });
  for (let i = 0; i < 12; i++) { shift += MIN; await bot(hard); } let h = 0; for (; h < 100 && !closed(); h += .5) { shift += HALF; fresh(1); shift += 2 * MIN; await bot(hard); }
  ok(closed() === 1 && h >= 18 && h <= 48, `das Match gilt nach ${h} Stunden als unlesbar`); const c = w.all(`SELECT state, why FROM st_claims`)[0] || {}; ok(c.state === 1 && c.why === "unreadable", "  und der Spieler sieht es", c);
  shift += HALF; ok(!(await bot(hard)).includes(a) && tries() === 0, "  es kommt nicht mehr dran"); raw.exec(`DELETE FROM st_scans WHERE sid = ${a}`); shift += DAY + 1; ok((await bot(new Set()))[0] === a && left() === 0, "von Hand zurückgesetzt: es fängt von vorn an");
});
await teil("Prüfliste, der Bot kommt nicht hinterher", async () => {
  fresh(6); for (let i = 0; i < 130; i++) { shift += HALF; fresh(1); shift += 2 * MIN; await bot(new Set(), { nur: 1 }); } ok(closed() === 0 && left() >= 5, `fast drei Tage lang schafft er immer nur das neueste: Was er noch nicht geholt hat, gilt nicht als unlesbar (${closed()} abgeschlossen, ${left()} warten)`);
  for (let i = 0; i < 6; i++) { shift += HALF; await bot(new Set()); } ok(left() === 0 && closed() === 0, "  hat er wieder Zeit, prüft er sie alle", [left(), closed()]);
  const a = fresh(1); shift += 11 * MIN; await bot(new Set([a])); w.fail.on = /UPDATE st_tries/; const f = await w.call("bot/tests", "?op=file&id=" + a, { bot: true }); w.fail.on = null; ok(f.s === 200, "klappt das Mitzählen beim Holen nicht, kommt die Datei trotzdem", f.s);
});
await teil("Prüfliste, der Bot fragt, prüft aber nichts", async () => {
  fresh(40); await good(top()); for (let i = 0; i < 12; i++) { shift += MIN; await bot(new Set(), { off: true }); } for (let i = 0; i < 150; i++) { shift += HALF; await bot(new Set(), { off: true }); } ok(closed() === 0 && left() === 39, "drei Tage lang: kein Match gilt deshalb als unlesbar");
  for (let i = 0; i < 40; i++) { shift += MIN; if (i % 5 === 0) fresh(1); await bot(new Set()); } ok(closed() === 0 && left() <= 1, `läuft er wieder, prüft er alle (${left()} warten noch)`);
});
await teil("Prüfliste, im Alltag wird nichts mitgezählt", async () => {
  for (let i = 0; i < 90; i++) { shift += MIN; if (i % 3 === 0) fresh(2); await bot(new Set()); } ok(tries() === 0 && left() <= 4, "der Bot prüft jedes Match gleich: keine Zeile", tries());
  const a = fresh(1); shift += 11 * MIN; w.fail.on = /INSERT INTO st_tries/; ok((await bot(new Set([a])))[0] === a, "klappt das Mitzählen nicht, stimmt die Liste trotzdem"); w.fail.on = null;
});
await teil("Server später benannt, der Bot meldet nichts", async () => {
  const a = fresh(400); raw.exec(`UPDATE client_simdata SET ls = 'garena:4001', srv = ''`); const KEYS = JSON.stringify(w.list.items.filter(x => x.g === "").slice(0, 3).map(x => x.k)); raw.prepare(`INSERT INTO st_scans (sid, t, srv, kind, keys, err) SELECT id, 1, '', 'cc', ?, '' FROM client_simdata`).run(KEYS);
  raw.exec(`UPDATE client_simdata SET ls = 'garena:4002' WHERE id > ${a}`); await label("garena:4001", "na"); shift += 11 * MIN; const hard = new Set([a]); let big = 0, n = 0; w.count.on = q => { if (/FROM st_scans x CROSS JOIN client_simdata s/.test(q)) big++; };
  for (let i = 0; i < 12; i++) { shift += MIN; await bot(hard); } big = 0; for (let i = 0; i < 120; i++) { shift += MIN; n += (await bot(hard)).includes(a); } ok(n >= 3 && n <= 5 && big <= 13, `es kommt alle 30 Minuten dran (${n}-mal), alle ohne Server liest er höchstens alle zehn Minuten durch (${big}-mal)`); w.count.on = null;
  let h = 0; const name = () => w.n(`SELECT srv FROM st_scans WHERE sid = ${a}`); for (; h < 100 && !name(); h += .5) { shift += HALF; fresh(1); shift += 2 * MIN; await bot(hard); }
  ok(name() === "na" && w.n(`SELECT COUNT(*) FROM st_proofs WHERE sid = ${a} AND srv = 'na'`) === 3 && tries() === 0, `nach ${h} Stunden zählt es mit dem, was schon gelesen war`, [name(), w.all(`SELECT * FROM st_proofs`)]);
});
await teil("Server später benannt", async () => {
  seed(20); raw.exec(`UPDATE client_simdata SET ls = 'garena:4001', srv = ''`); raw.exec(`INSERT INTO st_scans (sid, t, srv, kind, keys, err) SELECT id, 1, '', kind, '[]', '' FROM client_simdata`);
  ok(await got() === "" && await got(1) === "", "Matches ohne Server liegen nicht dauernd in der Liste"); await label("garena:4001", "na"); shift += 600e3 + 1;
  const l = await queue(); ok(l.length === 15 && l.every(x => x.again === 1) && (await queue()).length === 15, "benannt: sie kommen noch einmal dran, bis sie geprüft sind"); for (const x of [...l, ...(await queue())]) raw.exec(`UPDATE st_scans SET srv = 'na' WHERE sid = ${x.id}`);
  ok((await queue()).length === 5, "der Rest danach"); raw.exec(`UPDATE st_scans SET srv = 'na'`); ok(await got() === "", "am Ende leer");
});
console.log(fails ? `${fails} FEHLER` : "alles ok"); process.exit(fails ? 1 : 0);
