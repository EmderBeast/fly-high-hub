// Gemeinsames für Profile, Chat, 1v1 und Club Wars des HFH Client (22.12.2026): Anmeldung, Sperren, Blockieren, Melden.
// Anmeldung immer über das Hub-Konto (Client-Token oder, für die Aufsicht im Browser, das Hub-Cookie). Nie über Namen oder IDs
// aus der Anfrage. Die interne Konto-ID (Discord-ID) geht nie an andere Nutzer raus; andere kennt man über den Freundescode
// oder über eine Nachrichten-Nummer.
import { take } from "./limit.js";
import { tokenUser, sessionUser, sha256, ADMIN_H } from "./token.js";
import { tables } from "./once.js";
export { ADMIN_H, sha256 };
export { readJson } from "./body.js";

export const HIDE_AT = 3, NEW_MS = 3 * 864e5, REASONS = ["spam", "abuse", "copyright", "personal", "illegal", "other"];
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS client_people (uid TEXT PRIMARY KEY, bio TEXT, vis TEXT NOT NULL DEFAULT 'friends', show TEXT, updated INTEGER, hidden INTEGER NOT NULL DEFAULT 0, ban INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS client_blocks (a TEXT NOT NULL, b TEXT NOT NULL, at INTEGER, PRIMARY KEY (a, b))`,
  `CREATE TABLE IF NOT EXISTS client_reports (target TEXT NOT NULL, uid TEXT NOT NULL, at INTEGER, reason TEXT, note TEXT, done INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (target, uid))`,
  `CREATE TABLE IF NOT EXISTS client_social (uid TEXT PRIMARY KEY, code TEXT UNIQUE NOT NULL, presence TEXT, seen INTEGER)`,
  `CREATE TABLE IF NOT EXISTS client_friends (a TEXT NOT NULL, b TEXT NOT NULL, state TEXT NOT NULL, at INTEGER, PRIMARY KEY (a, b))`
];
export const ensurePeople = tables(SCHEMA);
export { tables as schema };   // unter diesem Namen benutzt es functions/api/csp.js

export const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
export const err = (m, s = 400) => json({ error: m }, s);
// Text von Nutzern: keine Steuerzeichen und keine Zeichen, die die Schreibrichtung umdrehen (damit täuscht man Namen und Links vor)
export const clean = (s, n) => [...String(s == null ? "" : s).replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, "").replace(/\n{3,}/g, "\n\n").trim()].slice(0, n).join("");
export const hasLink = s => /(https?:\/\/|www\.|discord\.gg|\b[a-z0-9-]{2,}\.(?:com|net|org|gg|io|me|ru|xyz|info|de|co|link|app|dev|site|online|top|shop)\b)/i.test(String(s).normalize("NFKC"));
export const normCode = c => { const s = String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, ""); return s.length === 8 ? s.slice(0, 4) + "-" + s.slice(4) : null; };

/** Wer fragt: {id, name, avatar, created, admin, ban}. Client-Token zuerst, sonst das Hub-Cookie (schreibend nur von dieser Seite). */
export async function userOf(req, env) {
  const db = env.ACCOUNTS_DB, token = /^Bearer\s/.test(req.headers.get("authorization") || "");
  if (!token && req.method !== "GET" && req.headers.get("origin") !== new URL(req.url).origin) return null;
  const row = await (token ? tokenUser : sessionUser)(req, db); if (!row) return null;
  const p = await db.prepare(`SELECT ban FROM client_people WHERE uid = ?`).bind(row.id).first();
  return { id: row.id, name: row.name || "?", avatar: row.avatar || "", created: row.created || 0, ban: !!(p && p.ban), admin: ADMIN_H.includes(await sha256(row.id)) };
}
export const isNew = u => Date.now() - (u.created || 0) < NEW_MS;

/** Höchstens `max` je `ms` (feste Zeitfenster). false = zu viel. Eigene Zähler neben denen der anderen Dienste ("p-"). */
export const rate = async (db, uid, k, max, ms) => !!(await take(db, uid, "p-" + k, max, ms));
export async function areFriends(db, a, b) { const r = await db.prepare(`SELECT state FROM client_friends WHERE a = ? AND b = ?`).bind(a, b).first(); return !!(r && r.state === "ok"); }
/** Einer von beiden hat den anderen blockiert. */
export async function blocked(db, a, b) { return !!(await db.prepare(`SELECT 1 AS x FROM client_blocks WHERE (a = ? AND b = ?) OR (a = ? AND b = ?)`).bind(a, b, b, a).first()); }
export async function uidOfCode(db, code) { const c = normCode(code); if (!c) return null; const r = await db.prepare(`SELECT uid FROM client_social WHERE code = ?`).bind(c).first(); return r ? r.uid : null; }

/** Eine Meldung merken und das Gemeldete ab HIDE_AT offenen Meldungen (oder wenn Emder selbst meldet) ausblenden, beides in einem Zug.
 *  hide = Abfragen zum Ausblenden: hide(wenn) bekommt die Bedingung für WHERE. Höchstens 20 am Tag, scheitert das Speichern, zählt es nicht. */
export async function report(db, u, target, reason, note, hide) {
  if (!/^[pm]:\d+$/.test(target)) return err("not_found", 404);
  const t = await take(db, u.id, "p-report", 20); if (!t) return err("limit", 429);
  // schon entschiedene Meldungen (done) zählen nicht noch einmal
  const many = u.admin ? "1" : `(SELECT COUNT(*) FROM client_reports WHERE target = '${target}' AND done = 0) >= ${HIDE_AT}`;
  await t.run(() => db.batch([db.prepare(`INSERT INTO client_reports (target, uid, at, reason, note) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(target, uid) DO UPDATE SET at = excluded.at, reason = excluded.reason, note = excluded.note`)
    .bind(target, u.id, Date.now(), REASONS.includes(reason) ? reason : "other", clean(note, 500) || null), ...hide(many)]));
  return json({ ok: true });
}
