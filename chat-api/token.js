// Anmeldung eines Programms am Hub-Konto (HFH Client, App):  authorization: Bearer <Token>  (Tabelle client_tokens, angelegt von
// functions/api/client/[[path]].js beim Verbinden). Gespeichert ist nur der SHA-256. Wird ein Token ein Jahr lang nicht benutzt, gilt er
// nicht mehr, und zwar bei jedem Dienst.
const YEAR = 365 * 864e5, HOUR = 36e5;
const sha256 = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, "0")).join("");

/** Wer fragt? {tid, id, name, avatar, created} oder null. */
export async function tokenUser(req, db) {
  const m = /^Bearer\s+([\w-]{20,100})$/.exec(req.headers.get("authorization") || ""); if (!m) return null;
  const r = await db.prepare(`SELECT t.id AS tid, t.seen AS used, u.* FROM client_tokens t JOIN users u ON u.id = t.uid WHERE t.th = ?`).bind(await sha256(m[1])).first();
  if (!r) return null;
  const idle = Date.now() - (r.used || 0);
  const note = q => q.run().catch(e => console.log("[token] " + (e && e.message)));   // wer fragt, steht fest: Lesen geht auch, wenn Schreiben gerade nicht geht
  if (idle > YEAR) { await note(db.prepare(`DELETE FROM client_tokens WHERE id = ?`).bind(r.tid)); return null; }
  if (idle > HOUR) await note(db.prepare(`UPDATE client_tokens SET seen = ? WHERE id = ?`).bind(Date.now(), r.tid));
  return { tid: r.tid, id: r.id, name: r.name, avatar: r.avatar, created: r.created };
}
export const tokenUid = async (req, db) => { const u = await tokenUser(req, db); return u && u.id; };
/** Darf diese Anfrage etwas ändern? Browser schicken bei POST immer den Absender mit, dann muss es der Hub selbst sein. Programme haben
 *  keinen Absender und melden sich mit einem Token (ein Cookie allein reicht nicht). */
export function fromHere(req) {
  const o = req.headers.get("origin");
  return o ? o === new URL(req.url).origin : req.headers.get("authorization") != null;
}
