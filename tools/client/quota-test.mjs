// Test für das Tageslimit der Datenbank (chat-api/quota.js, functions/api/_middleware.js): Was sagen die Dienste, wenn D1 für heute alles ablehnt,
// und zählt der Hub richtig mit? Jede Anfrage aus anfragen.mjs läuft dafür durch die Schicht vor den Diensten, wie live.
// Aufruf: node tools/client/quota-test.mjs [Wort im Namen]
import { w, F } from "./anfragen.mjs";
import { fakeD1 } from "./d1.mjs";
import { watch, due, isFull, fullSince, tableOf, today, midnight, SCHEMA } from "../../chat-api/quota.js";
import { SCHEMA as STATUS } from "../../chat-api/status.js";

let fails = 0; const say = console.log, ok = (c, m, more) => { say((c ? "ok   " : "FAIL ") + m + (c || more === undefined ? "" : "\n     " + JSON.stringify(more).slice(0, 900))); if (!c) fails++; };
const only = process.argv[2] || "", DAY = 864e5, fine = s => s >= 200 && s < 400, plain = j => JSON.stringify(j, (k, v) => typeof v === "number" && v > 1e9 ? 0 : v);
console.log = console.error = () => {}; STATUS.forEach(s => w.raw.exec(s));
const used = raw => Object.fromEntries(raw.prepare("SELECT tab, r, w FROM status_use WHERE day = ?").all(today()).map(x => [x.tab, [x.r, x.w]]));

// ---------- Limit erreicht: jede Anfrage bekommt eine klare Antwort
{ const bad = [], kept = new Set(); let no = 0, still = 0;
  const more = [["Web-Chat", "chat", "", { h: { origin: "https://fly-high-hub.emder.workers.dev" }, body: { question: "Was macht Bokuto?" } }], ["Lebenszeichen des Bots", "bot/alive", "", { bot: true, body: { v: "1" } }]];
  for (const [name, svc, query, o, { busy } = {}] of [...F, ...more]) {
    if (!name.includes(only)) continue;
    const one = async ganz => { w.back(); const r = await w.call(svc, query, { ...o, ganz }); return { ...r, all: r.s + " " + plain(r.j), keys: r.s + " " + Object.keys(r.j || {}) }; };
    const good = await one(true), bare = [await one(), await one()], as = bare[0].all === bare[1].all ? "all" : "keys";   // manche Antwort enthält einen Zufallscode
    if (good[as] !== bare[0][as]) bad.push(`${name}: durch die Schicht anders als ohne: ${good.all} / ${bare[0].all}`);
    for (const kind of ["read", "write"]) {
      w.back(); w.fail.full = kind; const t = Date.now(), r = await w.call(svc, query, { ...o, ganz: true }), own = await w.call(svc, query, o); w.back(); const cold = await w.call(svc, query, { ...o, ganz: true, i: 9 }); w.fail.full = "";
      if (`${cold.s} ${Object.keys(cold.j || {})}` !== `${r.s} ${Object.keys(r.j || {})}`) bad.push(`${name} (${kind}): eine frische Instanz sagt ${cold.s} ${JSON.stringify(cold.j).slice(0, 80)} statt ${r.s}`);
      if (fine(r.s)) { still++; continue; }   // hat die Datenbank nicht gebraucht, oder es geht auch ohne
      if (busy) { if (`${r.s} ${r.j.error}` !== busy) bad.push(`${name} (${kind}): ${r.s} ${r.j.error} statt ${busy}`); continue; }   // nur dann melden veröffentlichte Clients später noch einmal
      no++;
      if (r.s !== 503 || r.j.limit !== "db" || r.j.until !== midnight(t) || !(r.r.headers.get("content-type") || "").startsWith("application/json") || r.r.headers.has("content-length")) bad.push(`${name} (${kind}): ${r.s} ${JSON.stringify(r.j)}`);
      const word = own.s === 503 ? own.j.error : "db_limit"; if (r.j.error !== word) bad.push(`${name} (${kind}): heißt ${r.j.error} statt ${word}`); if (own.s === 503) kept.add(r.j.error);
      if (w.n(`SELECT COALESCE(SUM(n), 0) FROM status_err`)) bad.push(`${name} (${kind}): zählt als Fehler der Dienste`);
    }
    w.back(); const again = await w.call(svc, query, { ...o, ganz: true }); if (again.s !== good.s || again.j && again.j.limit === "db") bad.push(`${name}: danach ${again.s} ${JSON.stringify(again.j)}`);
  }
  ok(!bad.length, `${F.length + more.length} Anfragen bei erreichtem Limit: ${no}-mal 503 mit limit und until, ${still}-mal geht es trotzdem, danach alles wie vorher`, bad.slice(0, 6));
  ok(only || [...kept].sort().join() === "busy,db,off", `Wörter, die es vorher schon gab, bleiben: ${[...kept].sort().join(", ")}`);
}
if (only) { say(fails ? `${fails} FEHLER` : "alles ok"); process.exit(fails ? 1 : 0); }

{ // Ein anderer Fehler am selben Tag bleibt ein Fehler, auch kurz nach einer Ablehnung
  w.back(); w.fail.full = "read"; await w.call("com:posts", "", { ganz: true }); w.fail.full = ""; await new Promise(r => setTimeout(r, 5));
  w.back(); w.fail.on = /./; const r = await w.call("com:posts", "", { ganz: true }); w.fail.on = null; ok(r.s === 500 && r.j.limit === undefined, "fällt die Datenbank aus, ohne dass es am Limit liegt, bleibt es ein Fehler", [r.s, r.j]);
  // auch wenn die Datenbank im selben Augenblick eine andere Anfrage ablehnt
  { w.back(); const { onRequest: schutz } = await import("../../functions/api/_middleware.js"), go = next => schutz({ request: new Request("https://fly-high-hub.pages.dev/api/com/posts"), env: w.env, waitUntil() {}, next });
    const lehntAb = async () => { w.fail.full = "write"; await w.env.ACCOUNTS_DB.prepare("DELETE FROM users WHERE id = 'x'").run().catch(() => {}); w.fail.full = ""; }, a = await go(async () => { await lehntAb(); throw new TypeError("ein Fehler im Code"); }), b = await go(async () => { await lehntAb(); throw new Error("D1_ERROR: Your account has exceeded D1's free tier daily row write limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue."); });
    const A = await a.json(), Z = await b.json(); ok(a.status === 500 && A.limit === undefined && b.status === 503 && Z.limit === "db", "bricht ein Dienst an etwas anderem ab, während sie gerade etwas ablehnt, heißt es nicht Tageslimit", [a.status, A, b.status, Z]); }
  const before = Date.now() + 1; ok(fullSince(before) === 0 && midnight(5 * DAY) === 6 * DAY && midnight(5 * DAY - 1) === 5 * DAY, "Ende des Tages: die nächste volle 24 Uhr UTC"); }

// ---------- der Fehlertext von D1 (im Netz nachgelesen am 23.12.2026)
ok(["read", "write"].every(k => isFull(new Error(`D1_ERROR: Your account has exceeded D1's free tier daily row ${k} limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue.`))) &&
  ![new Error("D1_ERROR: D1 DB is overloaded. Requests queued for too long."), new Error("D1_ERROR: Exceeded maximum DB size"), new Error("timeout"), null, undefined, {}].some(isFull), "erkannt wird nur das Tageslimit, keine andere Meldung von D1");
ok([["SELECT a FROM json_each(?1) j JOIN com_posts p ON p.id = j.value", "com_posts"], ["INSERT INTO x_y (a) SELECT 1 FROM z", "x_y"], ["UPDATE users SET a = 1", "users"], ["DELETE FROM items WHERE 1", "items"], ["CREATE TABLE IF NOT EXISTS caps (id)", "caps"],
  ["CREATE INDEX IF NOT EXISTS i ON shares(t)", "shares"], ["SELECT * FROM (SELECT 1 FROM st_scans)", "st_scans"], ["SELECT 1", "sonst"], [undefined, "sonst"]].every(([q, t]) => tableOf(q) === t), "Tabelle einer Abfrage erkannt");

// ---------- mitzählen
{ const { db, raw } = fakeD1({ slow: false }); raw.exec("CREATE TABLE a (id INTEGER PRIMARY KEY, v TEXT); CREATE TABLE b (id INTEGER PRIMARY KEY)"); await due(db);
  const env = { ACCOUNTS_DB: db }; watch(env); watch(env); ok(env.ACCOUNTS_DB === db, "zweimal eingeschaltet zählt nicht doppelt");
  await db.batch(Array.from({ length: 60 }, (_, i) => db.prepare("INSERT INTO a (id, v) VALUES (?, ?)").bind(i, "x" + i)));
  const one = await db.prepare("SELECT id, v FROM a WHERE id = ?").bind(7).first(), col = await db.prepare("SELECT id, v FROM a WHERE id = ?").bind(7).first("v"), none = await db.prepare("SELECT v FROM a WHERE id = 99").first(), noCol = await db.prepare("SELECT v FROM a WHERE id = 99").first("v");
  const put = await db.prepare("INSERT INTO b (id) VALUES (3)").run(), back = await db.prepare("UPDATE a SET v = 'neu' WHERE id < 2 RETURNING id").all();
  ok(one.v === "x7" && col === "x7" && none === null && noCol === null && put.meta.changes === 1 && put.meta.last_row_id === 3 && back.results.length === 2, "first, all, run, batch: dieselben Antworten wie ohne Zähler", [one, col, none, noCol, put, back]);
  const rnd = Math.random; Math.random = () => 0.999999; await due(db); ok(JSON.stringify(used(raw)) === '{"a":[0,60]}', "ab 50 geschriebenen Zeilen wird sofort eingetragen, wenige gelesene werden ausgelost", used(raw));
  ok(due(db) === null, "nichts Neues, nichts zu tun"); await db.prepare("SELECT * FROM a").all(); Math.random = () => 0; await due(db); ok(used(raw).a[0] === 2000, "ausgelost: dann steht der volle Schritt da", used(raw)); Math.random = rnd;
}
{ // Stimmt die Summe? 40.000 Anfragen, die je 3 bis 60 Zeilen lesen und ab und zu eine schreiben
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, was = Math.random; Math.random = rnd; const { db, raw } = fakeD1({ slow: false }); SCHEMA.forEach(s => raw.exec(s)); await due(db); raw.exec("DELETE FROM status_use");
  let r = 0, wr = 0, jobs = 0, next = {}; const env = { ACCOUNTS_DB: { prepare: () => ({ all: async () => ({ results: [], meta: next }) }), batch: async () => [] } }; watch(env); const q = env.ACCOUNTS_DB.prepare("SELECT 1 FROM viel");
  for (let i = 0; i < 40000; i++) { next = { rows_read: 3 + Math.floor(rnd() * 58), rows_written: rnd() < 0.2 ? 2 : 0 }; r += next.rows_read; wr += next.rows_written; await q.all(); const job = due(db); if (job) { jobs++; await job; } }
  Math.random = was; const got = used(raw).viel, off = (a, b) => Math.round(Math.abs(a - b) / b * 1000) / 10;
  ok(off(got[0], r) < 8 && off(got[1], wr) < 12, `Summe nach 40.000 Anfragen: ${got[0]} von ${r} gelesen (${off(got[0], r)} % daneben), ${got[1]} von ${wr} geschrieben (${off(got[1], wr)} %)`, got);
  ok(jobs < 40000 * 0.03, `eingetragen wurde dafür nur ${jobs}-mal`);
}
{ // Fehlt die Tabelle, legt das Eintragen sie an. Geht gar nichts, stört es niemanden
  const { db, raw, fail } = fakeD1({ slow: false }), rnd = Math.random; await due(db); Math.random = () => 0; await db.prepare("SELECT 1 AS x FROM sqlite_master UNION ALL SELECT 2").all(); await due(db);
  ok(used(raw).sqlite_master[0] === 2000, "die Tabelle entsteht beim ersten Eintragen", used(raw)); await db.prepare("SELECT 1 AS x").all(); fail.full = "write"; const r = await due(db).then(() => "still", e => String(e)); fail.full = ""; Math.random = rnd; ok(r === "still", "Eintragen scheitert: kein Fehler nach außen", r); }
{ // Die Vorschau eines Branches hat dieselbe Datenbank, zählt aber nicht mit
  w.back(); w.raw.exec("DROP TABLE IF EXISTS status_use"); const rnd = Math.random; Math.random = () => 0; const { onRequest: schutz } = await import("../../functions/api/_middleware.js"), jobs = [];
  const go = at => schutz({ request: new Request(at + "/api/com/posts"), env: w.env, waitUntil: p => jobs.push(p), next: async () => { await w.env.ACCOUNTS_DB.prepare("SELECT id FROM users").all(); return Response.json({ ok: 1 }); } });
  await go("https://zweig.fly-high-hub.pages.dev"); const none = jobs.length; await go("https://fly-high-hub.pages.dev"); await Promise.all(jobs); Math.random = rnd; ok(none === 0 && jobs.length === 1 && used(w.raw).users[0] === 2000, "die Vorschau eines Branches trägt nichts ein, die echte Seite schon", [none, jobs.length]); }
{ // ohne Datenbank (nicht eingerichtet) läuft alles weiter
  const { onRequest: schutz } = await import("../../functions/api/_middleware.js"), r = await schutz({ request: new Request("https://x/api/chat"), env: {}, waitUntil() {}, next: async () => Response.json({ error: "off" }, { status: 503 }) }), j = await r.json();
  ok(r.status === 503 && j.error === "off" && j.limit === undefined, "ohne Datenbank: Antwort unverändert", j); }
say(fails ? `${fails} FEHLER` : "alles ok"); process.exit(fails ? 1 : 0);
