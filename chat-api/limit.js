// Limits je Tag, Stunde oder Minute für alle Dienste (23.12.2026). Gezählt wird in D1 in einem einzigen Schritt: die Datenbank
// erhöht den Zähler nur, solange er unter der Grenze liegt. So bekommen auch viele Anfragen zur selben Zeit nur so viele Plätze,
// wie es gibt.
//
//   const t = await take(db, wer, "share", 40);          null = Grenze erreicht, sonst {n, left, back, run}
//   const t = await take(db, wer, "chat-min", 3, 60e3);  3 je Minute (feste Zeitfenster)
//   const t = await take(db, wer, "teams", 1000, DAY, 16); 16 auf einmal zählen: alle oder keins
//   return t.run(async () => { … });                     danach speichern: wirft die Arbeit einen Fehler, zählt der Versuch nicht
//   await t.back();                                      nichts passiert (z. B. Speicher voll): wieder abziehen
//   await t.back(19900);                                 erst geschätzt, jetzt genau: von den 20.000 gezählten waren 19.900 zu viel
//   wer = Hub-Konto-ID, "all" für alle zusammen oder ohne Konto  await anon(req, db, "share")
//
// Ohne Konto zählt der Internet-Anschluss, aber nur als Hash mit einem Zufallswert, der jeden Tag neu gewürfelt und am nächsten Tag
// gelöscht wird. Danach lässt sich aus dem Hash keine IP mehr ausrechnen (in Cloudflares Wiederherstellungs-Verlauf der Datenbank
// steht der Zufallswert noch bis zu 30 Tage). Jeder Dienst bekommt einen anderen Hash, damit sich nicht ablesen lässt, wer was
// benutzt. Abgelaufene Zähler löscht der erste Aufruf des nächsten Tages (/legal/#privacy).
// Tests: tools/client/limit-test.mjs
const DAY = 864e5;
export const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS rate_limits (who TEXT NOT NULL, k TEXT NOT NULL, slot INTEGER NOT NULL, n INTEGER NOT NULL, ends INTEGER NOT NULL, PRIMARY KEY (who, k, slot)) WITHOUT ROWID`,
  `CREATE INDEX IF NOT EXISTS rate_limits_ends ON rate_limits(ends)`,
  `CREATE TABLE IF NOT EXISTS rate_salt (day INTEGER PRIMARY KEY, s TEXT NOT NULL)`
];
// Tageszahlen anderer Dienste, die nach einer Frist weg müssen: [Tabelle, Tage]. Gelöscht wird hier mit, weil dieser Weg jeden Tag
// läuft, auch wenn der Dienst selbst gerade nichts Neues bekommt.
const KEEP = [["csp_reports", 30]];
// Einmal am Tag je Instanz: Tabellen anlegen und Abgelaufenes löschen. Gemerkt wird nur, dass es geklappt hat, nie das laufende
// Versprechen: schlägt es fehl, versucht es der nächste Aufruf wieder, und niemand wartet auf einen fremden, abgebrochenen Aufruf.
let ready = 0;
async function ensure(db) {
  const now = Date.now(), day = Math.floor(now / DAY); if (ready === day) return;
  await db.batch([...SCHEMA.map(s => db.prepare(s)), db.prepare(`DELETE FROM rate_salt WHERE day < ?`).bind(day), db.prepare(`DELETE FROM rate_limits WHERE ends <= ?`).bind(now)]);
  for (const [t, days] of KEEP) await db.prepare(`DELETE FROM ${t} WHERE day <= ?`).bind(new Date(now - days * DAY).toISOString().slice(0, 10)).run()
    .catch(e => { if (!/no such table/.test(e && e.message)) console.log(`[limit] ${t} nicht aufgeräumt: ${e && e.message}`); });   // die Tabelle legt erst der Dienst an
  ready = day;
}
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");

/** Zählt `by` dazu (meist eins), wenn die Grenze damit nicht überschritten wird. ms = Länge des Zeitfensters (Tag = Kalendertag in UTC). */
export async function take(db, who, k, max, ms = DAY, by = 1) {
  await ensure(db);
  const slot = Math.floor(Date.now() / ms);
  const r = await db.prepare(`INSERT INTO rate_limits (who, k, slot, n, ends) SELECT ?1, ?2, ?3, ?6, ?4 WHERE ?6 <= ?5
    ON CONFLICT(who, k, slot) DO UPDATE SET n = n + ?6 WHERE n + ?6 <= ?5 RETURNING n`).bind(who, k, slot, (slot + 1) * ms, max, by).first();
  if (!r) return null;
  let given = null;   // jeder Versuch lässt sich nur einmal abziehen
  const back = (many = by) => given ||= db.prepare(`UPDATE rate_limits SET n = n - ?4 WHERE who = ?1 AND k = ?2 AND slot = ?3 AND n >= ?4`).bind(who, k, slot, many).run()
    .then(() => null, e => console.log(`[limit] ${k} nicht abgezogen: ${e && e.message}`));
  const run = async work => { try { return await work(); } catch (e) { await back(); throw e; } };
  return { n: r.n, left: Math.max(0, max - r.n), back, run };
}
/** Stand im laufenden Zeitfenster, nur zum Anzeigen. Nie damit entscheiden, ob noch etwas erlaubt ist (dafür take). */
export async function used(db, who, k, ms = DAY) {
  await ensure(db);
  const r = await db.prepare(`SELECT n FROM rate_limits WHERE who = ? AND k = ? AND slot = ?`).bind(who, k, Math.floor(Date.now() / ms)).first();
  return r ? r.n : 0;
}

/** Bezahlte KI-Antwort: erst zählen (je Person und für alle zusammen), dann fragen. ask(cost) meldet über cost.paid, ob schon etwas
 *  berechnet ist (chat-api/claude.js); ein Fehler davor zählt nicht. → {answer, left} | {full: "mine"|"all"} | {error}
 *  Versuche haben dazu eine eigene, höhere Grenze, die nie zurückgeht. */
const TRIES = 3;   // Versuche je erlaubter Antwort
export async function spend(db, who, k, max, maxAll, ask) {
  if (!(await take(db, who, k + "-try", max * TRIES))) return { full: "mine" };
  const mine = await take(db, who, k, max); if (!mine) return { full: "mine" };
  const all = await mine.run(() => take(db, "all", k, maxAll)); if (!all) { await mine.back(); return { full: "all" }; }
  const cost = { paid: false };
  try { return { answer: await ask(cost), left: mine.left }; }
  catch (error) {
    if (!cost.paid) await Promise.all([mine.back(), all.back()]);
    return { error };
  }
}

/** IPv6: ein Anschluss hat ein ganzes /64-Netz und könnte sonst für jede Anfrage eine neue Adresse nehmen. */
export function netOf(ip) {
  ip = String(ip || "?").toLowerCase().replace(/^::ffff:(?=\d+\.)/, "");   // IPv4 in IPv6-Schreibweise
  if (!ip.includes(":")) return ip;
  const [a, b] = ip.split("::"), l = a ? a.split(":") : [], r = b ? b.split(":") : [];
  const all = b === undefined ? l : [...l, ...Array(Math.max(0, 8 - l.length - r.length)).fill("0"), ...r];
  return all.slice(0, 4).map(x => x.replace(/^0+(?=.)/, "")).join(":") + "::/64";
}
let salt = { day: 0, s: "" };
async function daySalt(db) {
  const day = Math.floor(Date.now() / DAY);
  if (salt.day === day) return salt.s;
  await ensure(db);
  // der erste Aufruf des Tages legt den Zufallswert an, alle anderen bekommen genau diesen
  const mine = hex(crypto.getRandomValues(new Uint8Array(16)));
  const { s } = await db.prepare(`INSERT INTO rate_salt (day, s) VALUES (?, ?) ON CONFLICT(day) DO UPDATE SET s = s RETURNING s`).bind(day, mine).first();
  salt = { day, s };
  return s;
}
/** Kennung für Anfragen ohne Konto: gilt nur heute und nur für den Dienst k, zurückrechnen geht ab morgen nicht mehr. */
export async function anon(req, db, k) {
  const s = await daySalt(db), net = netOf(req.headers.get("cf-connecting-ip"));
  return "a:" + hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s + "|" + k + "|" + net))).slice(0, 24);
}
