// Ist das der Discord-Bot? (23.12.2026, vorher zweimal: functions/api/bot und functions/api/client/feedback.js)
// Er meldet sich mit  authorization: Bot <Discord-Token>  (Discord bestätigt, dass es unser Bot ist) oder  Bearer <HFH_BOT_KEY>.
//
// Discord begrenzt Anfragen je Adresse, und alle Dienste des Hubs teilen sich dieselben. Gefragt wird deshalb so selten wie möglich:
//  - Ein bestätigter Token gilt eine Stunde. Gemerkt wird nur sein SHA-256, in D1 für alle Instanzen.
//  - Unbekannte Token: je Anschluss 60 und zusammen 600 Nachfragen in 10 Minuten. Für den zuletzt bestätigten gilt keine Grenze.
//  - Antwortet Discord gerade nicht, gilt der zuletzt bestätigte Token bis zu einen Tag weiter.
import { take, anon } from "./limit.js";

const FRESH = 3600e3, STALE = 864e5, TEN_MIN = 600e3;
export function discordBase(env) {
  const b = env.DISCORD_API_BASE;   // nur für Tests: ein Ersatz auf dem eigenen Rechner
  return b && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(b) ? b : "https://discord.com";
}
// gleich lange Texte ohne frühen Abbruch vergleichen
function same(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let x = 0; for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return x === 0;
}
const sha256 = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, "0")).join("");

const seen = new Map();   // sha256(Token) -> {ok, until}, nur in dieser Instanz
const note = (th, ok, ms) => { if (seen.size > 200) seen.clear(); seen.set(th, { ok, until: Date.now() + ms }); return ok; };
let table = false;
async function lastGood(db) {
  if (!table) { await db.prepare(`CREATE TABLE IF NOT EXISTS bot_token (id INTEGER PRIMARY KEY CHECK (id = 1), th TEXT NOT NULL, t INTEGER NOT NULL)`).run(); table = true; }
  return db.prepare(`SELECT th, t FROM bot_token WHERE id = 1`).first();
}

export const isBot = async (req, env) => await askBot(req, env) === true;
/** true, false oder null = gerade nicht zu klären, weil Discord nicht antwortet: dann später noch einmal fragen.
 *  wait = Geduld mit Discord in ms, wenn der Token noch nicht bestätigt ist */
export async function askBot(req, env, wait = 10000) {
  const h = req.headers.get("authorization") || "", key = /^Bearer\s+(\S{24,200})$/.exec(h);
  if (key) return !!env.HFH_BOT_KEY && same(key[1], String(env.HFH_BOT_KEY));
  const m = /^Bot\s+([\w.\-]{30,120})$/.exec(h), db = env.ACCOUNTS_DB;
  if (!m || !env.DISCORD_CLIENT_ID || !db) return false;
  const th = await sha256(m[1]), now = Date.now(), had = seen.get(th);
  if (had && had.until > now) return had.ok;
  const last = await lastGood(db), age = last && last.th === th ? now - last.t : Infinity;
  if (age < FRESH) return note(th, true, Math.min(TEN_MIN, FRESH - age));
  if (age > STALE && !(await take(db, await anon(req, db, "isbot"), "isbot", 60, TEN_MIN) && await take(db, "all", "isbot", 600, TEN_MIN))) return null;
  let me = null, no = false;
  try {
    const r = await fetch(discordBase(env) + "/api/users/@me", { headers: { authorization: "Bot " + m[1] }, signal: AbortSignal.timeout(age <= STALE ? 2500 : wait) });
    if (r.ok) me = await r.json(); else no = r.status === 401 || r.status === 403;
  } catch (e) { /* Discord nicht erreichbar */ }
  if (me && me.bot && String(me.id) === String(env.DISCORD_CLIENT_ID)) {
    await db.prepare(`INSERT INTO bot_token (id, th, t) VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET th = excluded.th, t = excluded.t`).bind(th, now).run().catch(() => null);
    return note(th, true, TEN_MIN);
  }
  if (no && age <= STALE) await db.prepare(`DELETE FROM bot_token WHERE th = ?`).bind(th).run();   // Token getauscht: der alte gilt nirgends mehr
  if (!me && !no) return age <= STALE ? note(th, true, 60e3) : note(th, null, 20e3);   // bald wieder fragen, aber nicht bei jedem Aufruf
  return note(th, false, 60e3);
}
