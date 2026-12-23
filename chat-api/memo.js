// Kurzer Zwischenspeicher für teure Abrufe, die für alle gleich sind (23.12.2026, vorher nur in functions/api/client/tests.js).
// Offene Seiten, Client und Bot fragen oft dasselbe: gerechnet wird höchstens alle paar Sekunden, dazwischen antwortet der Speicher
// der Instanz. Das spart gelesene Zeilen in D1.
//   const M = memo(20e3);                                         so lange gilt ein Stand (in ms)
//   const d = await M.get(db, "gl", () => rechnen(db));           Daten
//   return await M.reply(req, db, "gl", () => rechnen(db));       Antwort in JSON mit ETag (unverändert = 304 ohne Inhalt)
//   M.drop("gl");                                                 nach einer eigenen Änderung, damit man sie gleich sieht
// Gemerkt wird nur ein fertiges Ergebnis, nie ein laufendes Versprechen (warum: once.js). Ist der Stand abgelaufen, rechnet einer neu,
// und alle anderen bekommen so lange den letzten. Scheitert das Rechnen, gilt der letzte Stand noch bis zu 10 Minuten weiter.
// Höchstens `max` verschiedene Abrufe, der älteste fliegt raus. Tests: tools/client/memo-test.mjs
const BUSY = 5e3, KEEP = 600e3, ALL = new Set();
/** ETag zu einem Text. */
export const tagOf = async text => '"' + [...new Uint8Array(await crypto.subtle.digest("SHA-1", new TextEncoder().encode(text)))].slice(0, 10).map(x => x.toString(16).padStart(2, "0")).join("") + '"';
class Ready { constructor(body, tag) { this.body = body; this.tag = tag; } }
/** Ein Ergebnis, das schon fertiger Text ist, zum Beispiel aus der Datenbank: reply schickt ihn so, get gibt {body, tag}. */
export const ready = (body, tag) => new Ready(body, tag);
/** Alles vergessen (für Tests, die die Datenbank am Dienst vorbei ändern). */
export const forget = () => ALL.forEach(clear => clear());

export function memo(ms, max = 100) {
  const map = new Map(); let changed = 0;   // zählt drop und clear: was davor gelesen wurde, wird danach nicht mehr gemerkt
  const clear = () => { changed++; map.clear(); }; ALL.add(clear);
  async function entry(db, key, make) {
    const now = Date.now(), was = changed, old = map.get(key), m = old && old.db === db && Math.abs(now - old.at) < KEEP ? old : null;
    if (m && (Math.abs(now - m.at) < ms || now < m.busy)) return m;
    if (m) m.busy = now + BUSY;
    let data; try { data = await make(); } catch (e) { if (!m) throw e; console.log(`[memo] ${key}: ${String(e && e.message).slice(0, 200)}`); return m; }
    const next = { at: now, db, data, body: null, tag: "", busy: 0 }, last = map.get(key);
    if (was !== changed || (last && last.db === db && last.at > now)) return next;   // inzwischen geändert oder schon neuer: nur diese Antwort
    map.delete(key); map.set(key, next);
    while (map.size > max) map.delete(map.keys().next().value);
    return next;
  }
  return {
    get: async (db, key, make) => (await entry(db, key, make)).data,
    drop: key => { changed++; map.delete(key); }, clear,
    async reply(req, db, key, make, cache = "public, max-age=5, must-revalidate") {
      const m = await entry(db, key, make);
      if (m.body == null) { const { body, tag } = m.data instanceof Ready ? m.data : { body: JSON.stringify(m.data) }; m.tag = tag || await tagOf(body); m.body = body; }
      const headers = { "content-type": "application/json; charset=utf-8", "cache-control": cache, etag: m.tag };
      const had = (req.headers.get("if-none-match") || "").replace(/^W\//, "");
      return had === m.tag ? new Response(null, { status: 304, headers }) : new Response(m.body, { headers });
    }
  };
}
