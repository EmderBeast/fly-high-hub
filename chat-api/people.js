// Gemeinsames für Profile, Chat, 1v1 und Club Wars des HFH Client (22.12.2026): Anmeldung, Sperren, Blockieren, Melden.
// Anmeldung immer über das Hub-Konto (Client-Token oder, für die Aufsicht im Browser, das Hub-Cookie). Nie über Namen oder IDs
// aus der Anfrage. Die interne Konto-ID (Discord-ID) geht nie an andere Nutzer raus; andere kennt man über den Freundescode
// oder über eine Nachrichten-Nummer.
import { cookie } from "./cookie.js";
import { take } from "./limit.js";
import { tokenUser } from "./token.js";

export const ADMIN_H = ["7f9e6da2a01dbb2eb6e7eca5e51286cf4d4e91d56a447221302d1d2f04c0d720"]; // Emder, sha256 der Konto-ID
export const HIDE_AT = 3, NEW_MS = 3 * 864e5, REASONS = ["spam", "abuse", "copyright", "personal", "illegal", "other"];
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS client_people (uid TEXT PRIMARY KEY, bio TEXT, vis TEXT NOT NULL DEFAULT 'friends', show TEXT, updated INTEGER, hidden INTEGER NOT NULL DEFAULT 0, ban INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS client_blocks (a TEXT NOT NULL, b TEXT NOT NULL, at INTEGER, PRIMARY KEY (a, b))`,
  `CREATE TABLE IF NOT EXISTS client_reports (target TEXT NOT NULL, uid TEXT NOT NULL, at INTEGER, reason TEXT, note TEXT, done INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (target, uid))`,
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
/* Text von Nutzern: nichts Unsichtbares (damit sieht ein Name aus wie ein anderer), nichts, was die Schreibrichtung umdreht, und keine
   Türme aus Akzenten. Manches Unsichtbare gehört in echte Texte und bleibt genau dort: in zusammengesetzten Emojis, in den Flaggen von
   England, Schottland und Wales und zwischen Buchstaben von Schriften, die damit trennen oder verbinden (Persisch, Hindi, Singhalesisch).
   Ist nichts Sichtbares übrig, ist der Text leer. */
const UNSEEN = /[\p{Cc}\p{Cf}\p{Cs}\p{Co}\p{Default_Ignorable_Code_Point}\u2800]/u, SEEN = /[\p{L}\p{N}\p{P}\p{S}]/u;
// Akzente, die auf jedem Buchstaben stehen können, höchstens drei. Die eigenen Zeichen einer Schrift dürfen mehr sein: „ကြိုး“ hat vier auf dem ersten
const MARK = /\p{M}/u, ACCENT = /\p{Script=Inherited}/u, MARKS = 8, ACCENTS = 3;
const PIC = /\p{Extended_Pictographic}/u, TINT = /[\p{Emoji_Modifier}\ufe0f]/u, KEY = /[0-9#*]/;
const JOINS = new RegExp(`[${"Arabic Syriac Devanagari Bengali Gurmukhi Gujarati Oriya Tamil Telugu Kannada Malayalam Sinhala Khmer".split(" ").map(x => `\\p{Script=${x}}`).join("")}]`, "u");
const FLAG = /^\u{1f3f4}\u{e0067}\u{e0062}(?:\u{e0065}\u{e006e}\u{e0067}|\u{e0073}\u{e0063}\u{e0074}|\u{e0077}\u{e006c}\u{e0073})\u{e007f}/u;
// So viel vom Eingeschickten wird überhaupt angesehen: Ein Text von 2 MB kostete sonst fast eine Sekunde, auch wenn am Ende 200 Zeichen übrig bleiben
const most = (s, n) => String(s == null ? "" : s).slice(0, n > 0 ? n * 8 : 4000);
export function clean(s, n) {
  // jeder Zeilenumbruch ist derselbe, ein Tabulator ist ein Leerzeichen
  const a = [...most(s, n).replace(/\r\n?|[\v\f\u0085\u2028\u2029]/g, "\n").replace(/\t/g, " ")], out = []; let base = "", marks = 0, accents = 0;   // base = letztes Zeichen, das kein Akzent ist
  for (let i = 0; i < a.length; i++) {
    const c = a[i], was = out[out.length - 1] || "", next = a[i + 1] || "";
    if (c === "\u{1f3f4}" && FLAG.test(a.slice(i, i + 7).join(""))) { out.push(...a.slice(i, i + 7)); i += 6; base = c; marks = accents = 0; continue; }
    if (c !== "\n" && UNSEEN.test(c)) {
      const letters = JOINS.test(base) && JOINS.test(next);
      if (c === "\ufe0f" ? PIC.test(was) || (KEY.test(was) && next === "\u20e3") : c === "\u200d" ? letters || ((PIC.test(was) || TINT.test(was)) && PIC.test(next)) : c === "\u200c" && letters) out.push(c);
      continue;
    }
    if (!MARK.test(c)) { base = c; marks = accents = 0; }
    else if (++marks > MARKS || (ACCENT.test(c) && ++accents > ACCENTS)) continue;
    out.push(c);
  }
  return cut(out.join("").replace(/\n(?:[^\S\n]*\n){2,}/g, "\n\n").trim(), n);
}
// kürzen, ohne ein halbes Zeichen stehen zu lassen
const cut = (t, n) => { t = [...t].slice(0, n).join("").replace(/(?:\u{1f3f4}[\u{e0020}-\u{e007e}]+|[\u200c\u200d]+)$/u, "").trim(); return SEEN.test(t) ? t : ""; };
/** Ein Name: eine Zeile, höchstens 64 Zeichen, unsichtbar verbunden sind nur Emojis. "" = kein Name. */
export const cleanName = s => cut(clean(s).replace(/\u200c|(?<![\p{Extended_Pictographic}\p{Emoji_Modifier}\ufe0f])\u200d/gu, "").replace(/\s+/g, " "), 64);
/** Ein kurzer Text in einer Zeile. */
export const cleanLine = (s, n) => typeof s === "string" ? cut(clean(most(s, n)).replace(/\s+/g, " "), n) : "";
export const hasLink = s => /(https?:\/\/|www\.|discord\.gg|\b[a-z0-9-]{2,}\.(?:com|net|org|gg|io|me|ru|xyz|info|de|co|link|app|dev|site|online|top|shop)\b)/i.test(String(s).normalize("NFKC"));
export const normCode = c => { const s = String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, ""); return s.length === 8 ? s.slice(0, 4) + "-" + s.slice(4) : null; };

/** Wer fragt: {id, name, avatar, created, admin, ban}. Client-Token zuerst, sonst das Hub-Cookie (schreibend nur von dieser Seite). */
export async function userOf(req, env) {
  const db = env.ACCOUNTS_DB;
  let row = null;
  if (/^Bearer\s/.test(req.headers.get("authorization") || "")) row = await tokenUser(req, db);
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
/** Höchstens `max` je `ms` (feste Zeitfenster). false = zu viel. Eigene Zähler neben denen der anderen Dienste ("p-"). */
export const rate = async (db, uid, k, max, ms) => !!(await take(db, uid, "p-" + k, max, ms));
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

// ---------- Bilder anderer Nutzer: die Discord-Adresse eines Bildes enthält die Discord-ID. Nach außen geht nur eine Nummer ----------
export const newId = () => { const A = "abcdefghijkmnpqrstuvwxyz23456789", b = crypto.getRandomValues(new Uint8Array(16)); return [...b].map(x => A[x % 32]).join(""); };
const ensureFaces = schema([`CREATE TABLE IF NOT EXISTS client_faces (id TEXT PRIMARY KEY, uid TEXT UNIQUE NOT NULL)`]);
/** So sehen andere jemanden: der Name geputzt, `face` = zufällige Nummer der Person (zeigt nichts über ihr Konto), statt `avatar` dieselbe Nummer.
    Das Bild dazu liefert GET /api/client/people?img= (mit Anmeldung) und /api/com/face/<Nummer> (wer in der Community zu sehen ist). Braucht `uid`
    oder `avatar`. Eine Nummer bekommt nur, wer ein Konto hat: Ist es gelöscht, entsteht keine neue. */
export async function faces(db, rows) {
  const uid = r => r.uid || (r.avatar ? "d" + r.avatar.split("/")[0] : ""), all = [...new Set(rows.map(uid).filter(Boolean))], ids = new Map();
  const get = async part => {
    const rs = await db.prepare(`SELECT id, uid FROM client_faces WHERE uid IN (${part.map(() => "?").join(",")})`).bind(...part).all();
    for (const r of rs.results || []) ids.set(r.uid, r.id);
  };
  try {
    if (all.length) await ensureFaces(db);
    for (let i = 0; i < all.length; i += 80) {
      const part = all.slice(i, i + 80); await get(part);
      const none = part.filter(x => !ids.has(x));
      if (none.length) { await db.batch(none.map(x => db.prepare(`INSERT OR IGNORE INTO client_faces (id, uid) SELECT ?, id FROM users WHERE id = ?`).bind(newId(), x))); await get(none); }
    }
  } catch (e) { console.log("[faces] " + (e && e.message)); }   // lieber ohne Bild als gar keine Antwort
  for (const r of rows) { r.name = cleanName(r.name) || "?"; r.face = ids.get(uid(r)) || ""; if (r.avatar) r.avatar = r.face; }
  return rows;
}
/** Das Bild zu so einer Nummer, null = die Nummer gehört zu keinem Discord-Bild. */
export async function faceOf(db, id) {
  const f = await ensureFaces(db).then(() => db.prepare(`SELECT u.avatar FROM client_faces f JOIN users u ON u.id = f.uid WHERE f.id = ?`).bind(id).first()).catch(() => null); if (!f) return null;
  const r = f.avatar ? await fetch(`https://cdn.discordapp.com/avatars/${f.avatar}.png?size=64`, { cf: { cacheEverything: true, cacheTtlByStatus: { "200-299": 86400, "300-599": 0 } } }).catch(() => null) : null;
  return r && r.ok ? new Response(r.body, { headers: { "content-type": "image/png", "cache-control": "private, max-age=86400", "x-content-type-options": "nosniff" } }) : err("not_found", 404);
}
