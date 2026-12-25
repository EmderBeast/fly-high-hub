// Das Tageslimit der Datenbank (24.12.2026). Im kostenlosen Tarif darf D1 je Tag (0 bis 24 Uhr UTC) 5 Mio. Zeilen lesen und 100.000 schreiben.
// Danach lehnt sie jede Abfrage ab, bis der Tag um ist: am 23.12.2026 gingen deshalb bis 1 Uhr nachts weder Anmeldung noch Community. Cloudflare
// meldet sich nur per Mail und erst kurz davor. Darum zählt der Hub selbst mit, und /status/ warnt ab 70 Prozent (status.js).
//   watch(env)      ab jetzt zählt env.ACCOUNTS_DB bei jeder Abfrage mit, was sie kostet. Die Antworten bleiben dieselben
//   fullSince(t)    hat sie seit t eine Abfrage wegen des Limits abgelehnt? 0 = nein, sonst die Zeit, ab der es wieder geht
//   isFull(e)       ist e dieser Fehler?
//   due(db)         Gezähltes eintragen: ein Versprechen für waitUntil, oder null, wenn gerade nichts dran ist
//   percent(rows)   wie viel vom Tageslimit das ist (rows aus status_use)
// Das macht functions/api/_middleware.js für alle Dienste unter /api/. Was die wenigen Seiten daneben lesen (/t/, /v/ …), fehlt also. Gezählt wird
// je Tabelle: so sieht man, was die Zeilen verbraucht. Tests: tools/client/quota-test.mjs
const DAY = 864e5, RAW = Symbol("D1");
export const LIMIT = { r: 5e6, w: 1e5 };   // gelesen, geschrieben
const STEP_R = 2000, STEP_W = 50;          // so viele Zeilen auf einmal eintragen (due)
export const SCHEMA = [`CREATE TABLE IF NOT EXISTS status_use (day INTEGER NOT NULL, tab TEXT NOT NULL, r INTEGER NOT NULL, w INTEGER NOT NULL, PRIMARY KEY (day, tab)) WITHOUT ROWID`];

let hit = 0; const use = new Map();   // letzte Ablehnung; Tabelle -> {r, w}, was noch nicht eingetragen ist
/** Der Tag, nach dem Cloudflare zählt, und sein Ende. */
export const today = (now = Date.now()) => Math.floor(now / DAY);
export const midnight = (now = Date.now()) => (today(now) + 1) * DAY;
export const isFull = e => /free tier daily row (read|write) limit/i.test(e && e.message);
export const fullSince = t => hit >= t ? midnight(hit) : 0;

/** In Prozent, gelesen oder geschrieben: was näher an seiner Grenze ist. */
export const percent = rows => Math.floor(Math.max(...["r", "w"].map(k => rows.reduce((a, x) => a + x[k], 0) / LIMIT[k])) * 100);

/** Die erste Tabelle einer Anweisung. json_each ist keine, das ist nur eine Liste aus den Werten. */
export const tableOf = sql => ((/\b(?:FROM|INTO|UPDATE|JOIN|ON|TABLE(?: IF(?: NOT)? EXISTS)?)\s+(?!json_each\b)([a-z]\w*)/i.exec(sql) || [])[1] || "sonst").toLowerCase();
function count(sql, r) {
  const m = r && r.meta; if (!m || !(m.rows_read || m.rows_written)) return r;
  const tab = tableOf(sql), u = use.get(tab) || { r: 0, w: 0 };
  u.r += m.rows_read || 0; u.w += m.rows_written || 0; use.set(tab, u);
  return r;
}
const refused = e => { if (isFull(e)) hit = Date.now(); throw e; };
/** Dasselbe mit eigenen Fassungen einiger Aufrufe. Alle anderen gehen unverändert durch. */
const with_ = (x, own) => new Proxy(x, { get: (t, k) => k in own ? own[k] : typeof t[k] === "function" ? t[k].bind(t) : t[k] });
const statement = (s, sql) => with_(s, {
  [RAW]: s, sql,
  bind: (...a) => statement(s.bind(...a), sql),
  all: async () => count(sql, await s.all().catch(refused)),
  run: async () => count(sql, await s.run().catch(refused)),
  // first() verrät bei D1 nicht, was es gekostet hat, und liest trotzdem alles. Darum all() und davon die erste Zeile
  first: async col => { const row = count(sql, await s.all().catch(refused)).results[0] ?? null; return row && col ? row[col] : row; }
});
/** Einmal je Instanz, weitere Aufrufe tun nichts: alle Anfragen einer Instanz bekommen dasselbe env. */
export function watch(env) {
  const db = env.ACCOUNTS_DB; if (!db || db[RAW]) return;
  env.ACCOUNTS_DB = with_(db, {
    [RAW]: db,
    prepare: sql => statement(db.prepare(sql), sql),
    batch: async list => (await db.batch(list.map(x => x[RAW] || x)).catch(refused)).map((r, i) => count(list[i].sql, r))
  });
}

/** Nach jeder Anfrage alles einzutragen, wären selbst zu viele Zeilen. Kleine Mengen werden deshalb ausgelost: Wer 100 Zeilen gelesen hat, trägt in
 *  einem von zwanzig Fällen 2000 ein. Die Summe stimmt im Mittel, bei 3,5 Mio. Zeilen auf etwa 3 Prozent genau. Wirft nie. */
export function due(db) {
  const pick = (n, step) => n >= step ? n : Math.random() * step < n ? step : 0;
  const rows = [...use].map(([tab, u]) => [today(), tab, pick(u.r, STEP_R), pick(u.w, STEP_W)]).filter(x => x[2] || x[3]); use.clear();
  if (!rows.length) return null;
  const put = () => db.batch(rows.map(x => db.prepare(`INSERT INTO status_use (day, tab, r, w) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(day, tab) DO UPDATE SET r = r + ?3, w = w + ?4`).bind(...x)));
  return put().catch(e => { if (!/no such table/i.test(e && e.message)) throw e; return db.batch(SCHEMA.map(s => db.prepare(s))).then(put); })
    .catch(e => console.log("[quota] nicht eingetragen: " + (e && e.message)));
}
