// Wer fragt? Anmeldung am Hub-Konto, gemeinsam für alle Dienste. Nie über Namen oder Kennungen aus der Anfrage.
//   tokenUser(req, db)     Programme (HFH Client, App):  authorization: Bearer <Token>   (client_tokens, legt functions/api/client/[[path]].js
//                          beim Verbinden an). Wird ein Token ein Jahr lang nicht benutzt, gilt er nicht mehr, und zwar bei jedem Dienst.
//   sessionUser(req, db)   Browser: das Cookie des Hubs   (sessions, legt functions/api/acct beim Anmelden mit Discord an)
//   isAdmin(uid, env)      Emder, oder eine Konto-ID aus den Einstellungen von Cloudflare
// Gespeichert ist von Token und Cookie nur der SHA-256. Ist die Datenbank gerade weg, werfen sie einen Fehler (Antwort 500). „Nicht
// angemeldet“ sagen sie dann nie, sonst würde ein Programm seinen Token wegwerfen.
import { cookie } from "./cookie.js";
const YEAR = 365 * 864e5, HOUR = 36e5;
export const sha256 = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, "0")).join("");
/** Für .catch(): Die Tabelle gibt es noch nicht, weil der Dienst dazu noch nie benutzt wurde. Alles andere bleibt ein Fehler. */
export const noTable = (none = null) => e => { if (/no such table/i.test(String(e && e.message))) return none; throw e; };

/** {tid, id, name, avatar, created} oder null. */
export async function tokenUser(req, db) {
  const m = /^Bearer\s+([\w-]{20,100})$/.exec(req.headers.get("authorization") || ""); if (!m) return null;
  const r = await db.prepare(`SELECT t.id AS tid, t.seen AS used, u.* FROM client_tokens t JOIN users u ON u.id = t.uid WHERE t.th = ?`).bind(await sha256(m[1])).first().catch(noTable());
  if (!r) return null;
  const idle = Date.now() - (r.used || 0);
  const note = q => q.run().catch(e => console.log("[token] " + (e && e.message)));   // wer fragt, steht fest: Lesen geht auch, wenn Schreiben gerade nicht geht
  if (idle > YEAR) { await note(db.prepare(`DELETE FROM client_tokens WHERE id = ?`).bind(r.tid)); return null; }
  if (idle > HOUR) await note(db.prepare(`UPDATE client_tokens SET seen = ? WHERE id = ?`).bind(Date.now(), r.tid));
  return { tid: r.tid, id: r.id, name: r.name, avatar: r.avatar, created: r.created };
}
export const tokenUid = async (req, db) => { const u = await tokenUser(req, db); return u && u.id; };
async function session(req, db, sql) {
  const tok = cookie(req, "hfh_s"); if (!tok || tok.length > 100) return null;
  const r = await db.prepare(sql).bind(await sha256(tok)).first().catch(noTable());
  return r && r.expires >= Date.now() ? r : null;
}
/** {id, name, avatar, created} oder null. Wer damit etwas ändert, prüft vorher den Absender (fromHere). */
export async function sessionUser(req, db) {
  const r = await session(req, db, `SELECT u.*, s.expires FROM sessions s JOIN users u ON u.id = s.uid WHERE s.th = ?`);
  return r && { id: r.id, name: r.name, avatar: r.avatar, created: r.created };
}
export async function sessionUid(req, db) { const r = await session(req, db, `SELECT uid, expires FROM sessions WHERE th = ?`); return r && r.uid; }
/** Darf diese Anfrage etwas ändern? Browser schicken bei POST immer den Absender mit, dann muss es der Hub selbst sein. Programme haben
 *  keinen Absender und melden sich mit einem Token (ein Cookie allein reicht nicht). */
export function fromHere(req) {
  const o = req.headers.get("origin");
  return o ? o === new URL(req.url).origin : req.headers.get("authorization") != null;
}
export const ADMIN_H = ["7f9e6da2a01dbb2eb6e7eca5e51286cf4d4e91d56a447221302d1d2f04c0d720"];   // Emder, sha256 der Konto-ID
/** Emder, oder in den Einstellungen genannt (`name`, sonst CAP_ADMINS): Konto-IDs mit Komma getrennt. */
export async function isAdmin(uid, env, name = "CLIENT_ADMINS") {
  if (!uid) return false;
  return String(env[name] || env.CAP_ADMINS || "").split(/[\s,]+/).includes(uid) || ADMIN_H.includes(await sha256(uid));
}
