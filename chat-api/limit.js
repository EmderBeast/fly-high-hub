// Limits je Tag, Stunde oder Minute für alle Dienste (23.12.2026). Gezählt wird in D1 in einem einzigen Schritt: die Datenbank
// erhöht den Zähler nur, solange er unter der Grenze liegt. Erst lesen und danach schreiben wäre falsch, denn viele Anfragen zur
// selben Zeit lesen denselben alten Stand und kommen alle durch.
//
//   const t = await take(db, wer, "share", 40);          null = Grenze erreicht, sonst {n, left, back}
//   const t = await take(db, wer, "chat-min", 3, 60e3);  3 je Minute (feste Zeitfenster)
//   await t.back();                                      nichts passiert (z. B. KI nicht erreichbar): wieder abziehen
//   wer = Hub-Konto-ID, "all" für alle zusammen oder ohne Konto  await anon(req, db, "share")
//
// Ohne Konto zählt der Internet-Anschluss, aber nur als Hash mit einem Zufallswert, der jeden Tag neu gewürfelt und am nächsten Tag
// gelöscht wird. Danach lässt sich aus dem Hash keine IP mehr ausrechnen. Jeder Dienst bekommt einen anderen Hash, damit sich nicht
// ablesen lässt, wer was benutzt. Zähler verschwinden nach höchstens zwei Tagen von selbst (/legal/#privacy).
// Tests: tools/client/limit-test.mjs
const DAY = 864e5;
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS rate_limits (who TEXT NOT NULL, k TEXT NOT NULL, slot INTEGER NOT NULL, n INTEGER NOT NULL, ends INTEGER NOT NULL, PRIMARY KEY (who, k, slot)) WITHOUT ROWID`,
  `CREATE TABLE IF NOT EXISTS rate_salt (day INTEGER PRIMARY KEY, s TEXT NOT NULL)`
];
let schemaOk = null;
const ensure = db => schemaOk || (schemaOk = db.batch(SCHEMA.map(s => db.prepare(s))).catch(e => { schemaOk = null; throw e; }));
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");

/** Zählt eins dazu, wenn die Grenze noch nicht erreicht ist. ms = Länge des Zeitfensters (Tag = Kalendertag in UTC). */
export async function take(db, who, k, max, ms = DAY) {
  await ensure(db);
  const slot = Math.floor(Date.now() / ms);
  const r = await db.prepare(`INSERT INTO rate_limits (who, k, slot, n, ends) SELECT ?1, ?2, ?3, 1, ?4 WHERE ?5 > 0
    ON CONFLICT(who, k, slot) DO UPDATE SET n = n + 1 WHERE n < ?5 RETURNING n`).bind(who, k, slot, (slot + 1) * ms, max).first();
  if (!r) return null;
  const back = () => db.prepare(`UPDATE rate_limits SET n = n - 1 WHERE who = ? AND k = ? AND slot = ? AND n > 0`).bind(who, k, slot).run();
  return { n: r.n, left: Math.max(0, max - r.n), back };
}
/** Stand im laufenden Zeitfenster, nur zum Anzeigen. Nie damit entscheiden, ob noch etwas erlaubt ist (dafür take). */
export async function used(db, who, k, ms = DAY) {
  await ensure(db);
  const r = await db.prepare(`SELECT n FROM rate_limits WHERE who = ? AND k = ? AND slot = ?`).bind(who, k, Math.floor(Date.now() / ms)).first();
  return r ? r.n : 0;
}

/** Bezahlte KI-Antwort: erst zählen (je Person und für alle zusammen), dann fragen. ask(cost) meldet über cost.paid, ob schon etwas
 *  berechnet ist (chat-api/claude.js); ein Fehler davor zählt nicht. → {answer, left} | {full: "mine"|"all"} | {error} */
export async function spend(db, who, k, max, maxAll, ask) {
  const mine = await take(db, who, k, max); if (!mine) return { full: "mine" };
  const all = await take(db, "all", k, maxAll); if (!all) { await mine.back(); return { full: "all" }; }
  const cost = { paid: false };
  try { return { answer: await ask(cost), left: mine.left }; }
  catch (error) {
    if (!cost.paid) await Promise.all([mine.back(), all.back()]).catch(() => null);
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
  if (s === mine) await db.batch([   // einmal am Tag aufräumen
    db.prepare(`DELETE FROM rate_salt WHERE day < ?`).bind(day),
    db.prepare(`DELETE FROM rate_limits WHERE ends < ?`).bind(Date.now() - 36e5)
  ]).catch(e => console.log("[limit] aufräumen: " + (e && e.message)));
  return s;
}
/** Kennung für Anfragen ohne Konto: gilt nur heute und nur für den Dienst k, zurückrechnen geht ab morgen nicht mehr. */
export async function anon(req, db, k) {
  const s = await daySalt(db), net = netOf(req.headers.get("cf-connecting-ip"));
  return "a:" + hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s + "|" + k + "|" + net))).slice(0, 24);
}
