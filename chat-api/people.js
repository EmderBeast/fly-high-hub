// Gemeinsames für Profile, Chat, 1v1 und Club Wars des HFH Client (22.12.2026): Anmeldung, Sperren, Blockieren, Melden.
// Anmeldung immer über das Hub-Konto (Client-Token oder, für die Aufsicht im Browser, das Hub-Cookie). Nie über Namen oder IDs
// aus der Anfrage. Die interne Konto-ID (Discord-ID) geht nie an andere Nutzer raus; andere kennt man über den Freundescode
// oder über eine Nachrichten-Nummer.
import { take } from "./limit.js";
import { tokenUser, sessionUser, sha256, ADMIN_H } from "./token.js";
import { addColumns, once, tables } from "./once.js";
export { ADMIN_H, sha256 };
export { readJson } from "./body.js";

export const HIDE_AT = 3, NEW_MS = 3 * 864e5, REASONS = ["spam", "abuse", "copyright", "personal", "illegal", "other"];
export const ONLINE_MS = 200e3;   // so lange nach der letzten gespeicherten Meldung seines Clients gilt jemand als online (functions/api/client/social.js)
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
// Spitze Klammern werden zu ‹ ›: so ist ein Name in jedem Fenster einfach Text, auch in den Fassungen des Clients, die es schon gibt
const plain = s => s.replace(/</g, "‹").replace(/>/g, "›");
/** Was andere als kurzen Text in einer Zeile sehen (Server, Modus, Verein). */
export const line = (s, n) => plain(cleanLine(s == null ? "" : String(s), n));
/** Ein Name, wie ihn andere sehen. Ist nichts Sichtbares übrig, steht `none` da. */
export const nameOf = (s, none = "?") => plain(cleanName(s)) || none;
/** Höchstens n Zeilen: was danach kommt, steht mit in der letzten. Sonst schiebt ein kurzer Text alles darunter aus dem Fenster. */
export const lines = (s, n) => { const l = String(s || "").split("\n"); return l.length <= n ? l.join("\n") : [...l.slice(0, n - 1), l.slice(n - 1).filter(Boolean).join(" ")].join("\n"); };
export const hasLink = s => /(https?:\/\/|www\.|discord\.gg|\b[a-z0-9-]{2,}\.(?:com|net|org|gg|io|me|ru|xyz|info|de|co|link|app|dev|site|online|top|shop)\b)/i.test(String(s).normalize("NFKC"));
export const normCode = c => { const s = String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, ""); return s.length === 8 ? s.slice(0, 4) + "-" + s.slice(4) : null; };

/** Wer fragt: {id, name, avatar, created, admin, ban}. Client-Token zuerst, sonst das Hub-Cookie (schreibend nur von dieser Seite). */
export async function userOf(req, env) {
  const db = env.ACCOUNTS_DB, token = /^Bearer\s/.test(req.headers.get("authorization") || "");
  if (!token && req.method !== "GET" && req.headers.get("origin") !== new URL(req.url).origin) return null;
  const row = await (token ? tokenUser : sessionUser)(req, db); if (!row) return null;
  const p = await db.prepare(`SELECT ban FROM client_people WHERE uid = ?`).bind(row.id).first();
  return { id: row.id, name: nameOf(row.name), avatar: row.avatar || "", created: row.created || 0, ban: !!(p && p.ban), admin: ADMIN_H.includes(await sha256(row.id)) };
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
  // done: 0 = offen, 1 = entschieden, 2 = entschieden und danach von derselben Person noch einmal gemeldet. Die sieht Emder wieder, aber von
  // selbst ausgeblendet wird nur durch neue Leute (wie bei com_reports in functions/api/com)
  const many = u.admin ? "1" : `(SELECT COUNT(*) FROM client_reports WHERE target = '${target}' AND done = 0) >= ${HIDE_AT}`;
  await t.run(() => db.batch([db.prepare(`INSERT INTO client_reports (target, uid, at, reason, note) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(target, uid) DO UPDATE SET at = excluded.at, reason = excluded.reason, note = excluded.note, done = CASE WHEN done = 0 THEN 0 ELSE 2 END`)
    .bind(target, u.id, Date.now(), REASONS.includes(reason) ? reason : "other", clean(note, 500) || null), ...hide(many)]));
  return json({ ok: true });
}

// ---------- Bilder anderer Nutzer: die Discord-Adresse eines Bildes enthält die Discord-ID. Nach außen geht nur eine Nummer ----------
export const newId = () => { const A = "abcdefghijkmnpqrstuvwxyz23456789", b = crypto.getRandomValues(new Uint8Array(16)); return [...b].map(x => A[x % 32]).join(""); };
const ensureFaces = tables([`CREATE TABLE IF NOT EXISTS client_faces (id TEXT PRIMARY KEY, uid TEXT UNIQUE NOT NULL)`]);
/** So sehen andere jemanden: der Name geputzt, `face` = zufällige Nummer der Person (zeigt nichts über ihr Konto), statt `avatar` dieselbe Nummer.
    Das Bild dazu liefert GET /api/client/people?img= (mit Anmeldung) und /api/com/face/<Nummer> (wer in der Community zu sehen ist). Braucht `uid`
    oder `avatar`. Eine Nummer bekommt nur, wer ein Konto hat: Ist es gelöscht, entsteht keine neue. */
export async function faces(db, rows) {
  const uid = r => r.uid || (r.avatar ? "d" + r.avatar.split("/")[0] : ""), all = [...new Set(rows.map(uid).filter(Boolean))], ids = new Map();
  const get = async list => { for (const r of (await db.prepare(`SELECT id, uid FROM client_faces WHERE uid IN (SELECT value FROM json_each(?))`).bind(JSON.stringify(list)).all()).results || []) ids.set(r.uid, r.id); };
  if (all.length) try {   // höchstens drei Abfragen, egal wie viele es sind
    await ensureFaces(db); await get(all);
    const none = all.filter(x => !ids.has(x)); if (none.length) {
      await db.prepare(`INSERT OR IGNORE INTO client_faces (id, uid) SELECT json_extract(value, '$[0]'), json_extract(value, '$[1]') FROM json_each(?) WHERE EXISTS (SELECT 1 FROM users WHERE id = json_extract(value, '$[1]'))`)
        .bind(JSON.stringify(none.map(x => [newId(), x]))).run();
      await get(none);
    }
  } catch (e) { console.log("[faces] " + (e && e.message)); }   // lieber ohne Bild als gar keine Antwort
  for (const r of rows) { r.name = nameOf(r.name); r.face = ids.get(uid(r)) || ""; if (r.avatar) r.avatar = r.face; }
  return rows;
}
/** Kopfzeilen für Bilder von Nutzern: der Browser zeigt sie nur als Bild und führt nie etwas darin aus. */
export const PICTURE = { "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; sandbox", "content-disposition": "inline" };
/** Das Bild zu so einer Nummer, null = die Nummer gehört zu keinem Discord-Bild. Der Hub holt es selbst: so sieht Discord nicht, wer es ansieht. */
/* Das Discord-Banner und seine Farbe, beim Anmelden gemerkt (acct). Neue Spalten an users: erst anlegen, dann benutzen. */
export const ensureDiscordLook = once(db => addColumns(db, { users: { banner: "TEXT", accent: "INTEGER" } }));
/** what: "" = das kleine Bild wie bisher, "move" = größer und bewegt, wenn es bei Discord bewegt ist, "banner" = das Banner bei Discord. */
export async function faceOf(db, id, what = "") {
  await ensureFaces(db);
  const banner = what === "banner", f = await db.prepare(`SELECT u.${banner ? "banner" : "avatar"} AS pic FROM client_faces f JOIN users u ON u.id = f.uid WHERE f.id = ?`).bind(id).first(); if (!f) return null;
  if (!/^\d{5,25}\/(a_)?[0-9a-f]{32}$/.test(f.pic || "")) return err("not_found", 404);
  const type = what && f.pic.includes("/a_") ? "gif" : "png", size = banner ? 600 : what ? 128 : 64;
  const r = await fetch(`https://cdn.discordapp.com/${banner ? "banners" : "avatars"}/${f.pic}.${type}?size=${size}`, { signal: AbortSignal.timeout(8000), cf: { cacheEverything: true, cacheTtlByStatus: { "200-299": 86400, "300-599": 0 } } }).catch(() => null);
  if (r && r.ok) return new Response(r.body, { headers: { ...PICTURE, "content-type": "image/" + type, "cache-control": "private, max-age=86400" } });
  if (r && r.body) await r.body.cancel();
  return r && r.status === 404 ? err("not_found", 404) : err("discord", 504);   // antwortet Discord gerade nicht, gibt es das Bild trotzdem noch
}
