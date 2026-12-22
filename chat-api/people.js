// Gemeinsames für Profile, Chat, 1v1 und Club Wars des HFH Client (22.12.2026): Anmeldung, Sperren, Blockieren, Melden.
// Anmeldung immer über das Hub-Konto (Client-Token oder, für die Aufsicht im Browser, das Hub-Cookie). Nie über Namen oder IDs
// aus der Anfrage. Die interne Konto-ID (Discord-ID) geht nie an andere Nutzer raus; andere kennt man über den Freundescode
// oder über eine Nachrichten-Nummer.
import { cookie } from "./cookie.js";

export const ADMIN_H = ["7f9e6da2a01dbb2eb6e7eca5e51286cf4d4e91d56a447221302d1d2f04c0d720"]; // Emder, sha256 der Konto-ID
export const HIDE_AT = 3, NEW_MS = 3 * 864e5, REASONS = ["spam", "abuse", "copyright", "personal", "illegal", "other"];
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS client_people (uid TEXT PRIMARY KEY, bio TEXT, vis TEXT NOT NULL DEFAULT 'friends', show TEXT, updated INTEGER, hidden INTEGER NOT NULL DEFAULT 0, ban INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS client_blocks (a TEXT NOT NULL, b TEXT NOT NULL, at INTEGER, PRIMARY KEY (a, b))`,
  `CREATE TABLE IF NOT EXISTS client_reports (target TEXT NOT NULL, uid TEXT NOT NULL, at INTEGER, reason TEXT, note TEXT, done INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (target, uid))`,
  `CREATE TABLE IF NOT EXISTS client_rate (uid TEXT NOT NULL, k TEXT NOT NULL, slot INTEGER NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (uid, k, slot))`,
  `CREATE TABLE IF NOT EXISTS client_social (uid TEXT PRIMARY KEY, code TEXT UNIQUE NOT NULL, presence TEXT, seen INTEGER)`,
  `CREATE TABLE IF NOT EXISTS client_friends (a TEXT NOT NULL, b TEXT NOT NULL, state TEXT NOT NULL, at INTEGER, PRIMARY KEY (a, b))`
];
// je Datenbank einmal; ein Fehler wird beim nächsten Aufruf neu versucht
export function schema(list) {
  let ok = null;
  return db => ok || (ok = db.batch(list.map(s => db.prepare(s))).catch(e => { ok = null; throw e; }));
}
export const ensurePeople = schema(SCHEMA);

export const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
export const err = (m, s = 400) => json({ error: m }, s);
export async function sha256(s) { const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, "0")).join(""); }
// Text von Nutzern: keine Steuerzeichen und keine Zeichen, die die Schreibrichtung umdrehen (damit täuscht man Namen und Links vor)
export const clean = (s, n) => [...String(s == null ? "" : s).replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, "").replace(/\n{3,}/g, "\n\n").trim()].slice(0, n).join("");
export const hasLink = s => /(https?:\/\/|www\.|discord\.gg|\b[a-z0-9-]{2,}\.(?:com|net|org|gg|io|me|ru|xyz|info|de|co|link|app|dev|site|online|top|shop)\b)/i.test(String(s).normalize("NFKC"));
export const normCode = c => { const s = String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, ""); return s.length === 8 ? s.slice(0, 4) + "-" + s.slice(4) : null; };

/** Wer fragt: {id, name, avatar, created, admin, ban}. Client-Token zuerst, sonst das Hub-Cookie (schreibend nur von dieser Seite). */
export async function userOf(req, env) {
  const db = env.ACCOUNTS_DB, m = /^Bearer\s+([\w-]{20,100})$/.exec(req.headers.get("authorization") || "");
  let row = null;
  if (m) row = await db.prepare(`SELECT u.id, u.name, u.avatar, u.created FROM client_tokens t JOIN users u ON u.id = t.uid WHERE t.th = ?`).bind(await sha256(m[1])).first();
  else {
    const tok = cookie(req, "hfh_s");
    if (!tok || tok.length > 100) return null;
    if (req.method !== "GET" && req.headers.get("origin") !== new URL(req.url).origin) return null;
    row = await db.prepare(`SELECT u.id, u.name, u.avatar, u.created, s.expires FROM sessions s JOIN users u ON u.id = s.uid WHERE s.th = ?`).bind(await sha256(tok)).first();
    if (row && row.expires < Date.now()) row = null;
  }
  if (!row) return null;
  const p = await db.prepare(`SELECT ban FROM client_people WHERE uid = ?`).bind(row.id).first();
  return { id: row.id, name: row.name || "?", avatar: row.avatar || "", created: row.created || 0, ban: !!(p && p.ban), admin: ADMIN_H.includes(await sha256(row.id)) };
}
export const isNew = u => Date.now() - (u.created || 0) < NEW_MS;

export async function readJson(req, max) {
  if (+(req.headers.get("content-length") || 0) > max) throw new Error("too_big");
  const t = await req.text(); if (t.length > max) throw new Error("too_big");
  const b = JSON.parse(t || "{}"); if (!b || typeof b !== "object" || Array.isArray(b)) throw new Error("bad_json");
  return b;
}
/** Höchstens `max` je `ms` (feste Zeitfenster). false = zu viel. */
export async function rate(db, uid, k, max, ms) {
  const slot = Math.floor(Date.now() / ms);
  await db.prepare(`DELETE FROM client_rate WHERE uid = ? AND k = ? AND slot < ?`).bind(uid, k, slot).run();
  await db.prepare(`INSERT INTO client_rate (uid, k, slot, n) VALUES (?, ?, ?, 1) ON CONFLICT(uid, k, slot) DO UPDATE SET n = n + 1`).bind(uid, k, slot).run();
  return (await db.prepare(`SELECT n FROM client_rate WHERE uid = ? AND k = ? AND slot = ?`).bind(uid, k, slot).first()).n <= max;
}
export async function areFriends(db, a, b) { const r = await db.prepare(`SELECT state FROM client_friends WHERE a = ? AND b = ?`).bind(a, b).first(); return !!(r && r.state === "ok"); }
/** Einer von beiden hat den anderen blockiert. */
export async function blocked(db, a, b) { return !!(await db.prepare(`SELECT 1 AS x FROM client_blocks WHERE (a = ? AND b = ?) OR (a = ? AND b = ?)`).bind(a, b, b, a).first()); }
export async function uidOfCode(db, code) { const c = normCode(code); if (!c) return null; const r = await db.prepare(`SELECT uid FROM client_social WHERE code = ?`).bind(c).first(); return r ? r.uid : null; }

/** Meldung merken. true = genug Meldungen (oder Emder selbst): der Aufrufer blendet aus. */
export async function report(db, u, target, reason, note) {
  await db.prepare(`INSERT INTO client_reports (target, uid, at, reason, note) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(target, uid) DO UPDATE SET at = excluded.at, reason = excluded.reason, note = excluded.note`)
    .bind(target, u.id, Date.now(), REASONS.includes(reason) ? reason : "other", clean(note, 500) || null).run();
  // schon entschiedene Meldungen (done) zählen nicht noch einmal
  const n = await db.prepare(`SELECT COUNT(*) AS n FROM client_reports WHERE target = ? AND done = 0`).bind(target).first();
  return u.admin || n.n >= HIDE_AT;
}
