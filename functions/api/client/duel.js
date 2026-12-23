// 1v1 zwischen Freunden im HFH Client (22.12.2026). Die „Friend Challenge“ im Spiel läuft immer gegen das gespeicherte Team
// des anderen, der andere muss dafür nicht online sein. Fair wird es so: Jeder spielt EIN Freundschaftsspiel gegen das Team des
// anderen, danach stehen beide Ergebnisse nebeneinander. Beide sehen den Spielstand live.
//
// Alles mit Client-Token:
//   GET  /api/client/duel                         → {duels:[{id, state, mine, name, avatar, code, server, at, me, opp, result}]}
//   POST {op:"invite", code, server}              an einen bestätigten Freund, höchstens eins offen je Paar
//   POST {op:"accept"|"decline"|"cancel", id}
//   POST {op:"live", id, host, guest, sets:[a,b]}           Spielstand des eigenen Matches (nicht mehr nach dem Ergebnis)
//   POST {op:"score", id, host, guest, sets:[a,b], win}     Ergebnis, zählt einmal
// state: invited → open → done, sonst weg (abgelehnt, abgebrochen, nach 48 Stunden verfallen).
// Sieger: wer sein Match gewonnen hat und der andere nicht; sonst mehr Sätze Vorsprung, dann mehr Punkte Vorsprung; sonst unentschieden.
// Die Zahlen meldet der Client selbst. Deshalb nur zum Spaß, kein Preis und keine Rangliste daran hängen.
import { json, err, userOf, ensurePeople, uidOfCode, line, nameOf, faces, FACE } from "../../../chat-api/people.js";
import { readJson, badBody } from "../../../chat-api/body.js";
import { take } from "../../../chat-api/limit.js";
import { tables } from "../../../chat-api/once.js";

const TTL = 48 * 36e5, KEEP = 60 * 864e5, OPEN_MAX = 20;
export const ensureDuel = tables([
  `CREATE TABLE IF NOT EXISTS client_duels (id INTEGER PRIMARY KEY AUTOINCREMENT, a TEXT NOT NULL, b TEXT NOT NULL, state TEXT NOT NULL, server TEXT, at INTEGER NOT NULL, ra TEXT, rb TEXT, done INTEGER)`,
  `CREATE INDEX IF NOT EXISTS client_duels_a ON client_duels(a, at)`, `CREATE INDEX IF NOT EXISTS client_duels_b ON client_duels(b, at)`,
  `CREATE INDEX IF NOT EXISTS client_duels_old ON client_duels(state, at)`
]);
const parse = s => { try { return s ? JSON.parse(s) : null; } catch (e) { return null; } };
export function winner(x, y) {      // 1 = x, -1 = y, 0 = unentschieden
  const d = r => [r.win ? 1 : 0, r.sets[0] - r.sets[1], r.host - r.guest], a = d(x), b = d(y);
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i] ? 1 : -1;
  return 0;
}
// Die 1v1 eines Kontos: duelsQ ist die Abfrage (social.js nimmt sie in seinen Zug auf), duelList macht aus ihren Zeilen (nach faces) die Antwort.
// Hat einer von beiden den anderen blockiert, sieht keiner mehr etwas davon (Name, Spielstand). Gelöscht wird dabei nichts.
export const duelsQ = (db, uid, now = Date.now()) => db.prepare(`SELECT d.*, u.id AS uid, u.name, ${FACE("u.id")}, s.code FROM client_duels d JOIN users u ON u.id = CASE WHEN d.a = ?1 THEN d.b ELSE d.a END
  LEFT JOIN client_social s ON s.uid = u.id WHERE (d.a = ?1 OR d.b = ?1) AND (d.state = 'done' OR d.at > ?2)
    AND NOT EXISTS (SELECT 1 FROM client_blocks x WHERE (x.a = ?1 AND x.b = u.id) OR (x.a = u.id AND x.b = ?1)) ORDER BY d.id DESC LIMIT 30`).bind(uid, now - TTL);
export const duelList = (rows, uid) => rows.map(d => {
  const own = d.a === uid, me = parse(own ? d.ra : d.rb), opp = parse(own ? d.rb : d.ra);
  return { id: d.id, state: d.state, mine: own, name: nameOf(d.name), avatar: d.avatar, code: d.code || "", server: d.server || "", at: d.at, me, opp,
    ...(d.state === "done" ? { result: ["loss", "draw", "win"][winner(me, opp) + 1] } : {}) };
});
const duelsOf = async (db, uid) => duelList(await faces(db, (await duelsQ(db, uid).all()).results || []), uid);
const int = (v, max) => Math.max(0, Math.min(max, Math.floor(+v || 0)));

export async function onRequest({ request: req, env }) {
  const db = env.ACCOUNTS_DB; if (!db || env.PEOPLE_OFF === "1") return err("off", 503);
  try {
    await ensurePeople(db); await ensureDuel(db);
    if (!/^Bearer /.test(req.headers.get("authorization") || "")) return err("token", 401);
    const u = await userOf(req, env); if (!u) return err("token", 401);
    if (req.method === "GET") return json({ duels: await duelsOf(db, u.id) });
    if (req.method !== "POST") return err("method", 405);
    let b; try { b = await readJson(req, 2000); } catch (e) { return badBody(e); }
    const now = Date.now();
    if (b.op === "invite") {
      if (u.ban) return err("banned", 403);
      const o = await uidOfCode(db, b.code); if (!o || o === u.id) return err("not_friends", 403);
      const t = await take(db, u.id, "p-duel", 20, 36e5); if (!t) return err("limit", 429);
      // eintragen nur, wenn es passt, und zwar in einem Zug: befreundet, nicht blockiert, zwischen beiden noch keins offen, nicht zu viele
      const friends = `EXISTS (SELECT 1 FROM client_friends WHERE a = ?1 AND b = ?2 AND state = 'ok') AND NOT EXISTS (SELECT 1 FROM client_blocks WHERE (a = ?1 AND b = ?2) OR (a = ?2 AND b = ?1))`;
      const open = `(SELECT COUNT(*) FROM client_duels WHERE (a = ?1 OR b = ?1) AND state != 'done')`, pair = `EXISTS (SELECT 1 FROM client_duels WHERE ((a = ?1 AND b = ?2) OR (a = ?2 AND b = ?1)) AND state != 'done')`;
      const rs = await t.run(() => db.batch([
        db.prepare(`DELETE FROM client_duels WHERE (state IN ('invited', 'open') AND at <= ?) OR (state = 'done' AND at < ?)`).bind(now - TTL, now - KEEP),
        db.prepare(`SELECT ${friends} AS friends, ${pair} AS pair, ${open} AS n`).bind(u.id, o),
        db.prepare(`INSERT INTO client_duels (a, b, state, server, at) SELECT ?1, ?2, 'invited', ?3, ?4 WHERE ${friends} AND NOT ${pair} AND ${open} < ?5`).bind(u.id, o, line(b.server, 40), now, OPEN_MAX)]));
      if (rs[2].meta.changes) return json({ duels: await duelsOf(db, u.id) });
      await t.back(); const why = rs[1].results[0];
      return !why.friends ? err("not_friends", 403) : why.pair ? err("duel_open", 409) : err("limit", 429);
    }
    const id = Math.floor(+b.id || 0), mine = `id = ?1 AND (a = ?2 OR b = ?2) AND state != 'done' AND at > ?3`, arg = [id, u.id, now - TTL], END = `LIKE '%"end":true%'`;
    const read = db.prepare(`SELECT * FROM client_duels WHERE ${mine}`).bind(...arg);
    if (b.op === "accept") {
      const [, r] = await db.batch([db.prepare(`UPDATE client_duels SET state = 'open', at = ?4 WHERE ${mine} AND b = ?2 AND state = 'invited'`).bind(...arg, now), read]), d = r.results[0];
      if (!d || d.b !== u.id) return err("not_found", 404);      // ein zweiter Klick auf „annehmen“ ändert nichts mehr
    } else if (b.op === "decline" || b.op === "cancel") {
      // wer schlecht spielt, kann es nicht verschwinden lassen: mit einem Ergebnis geht Absagen nicht mehr, auch nicht im selben Moment
      const [x, r] = await db.batch([db.prepare(`DELETE FROM client_duels WHERE ${mine} AND COALESCE(ra, '') NOT ${END} AND COALESCE(rb, '') NOT ${END}`).bind(...arg), read]);
      if (!x.meta.changes) return r.results[0] ? err("already_played", 409) : err("not_found", 404);
    } else if (b.op === "live" || b.op === "score") {
      const d = await db.prepare(`SELECT * FROM client_duels WHERE id = ? AND (a = ? OR b = ?) AND (state = 'done' OR at > ?)`).bind(id, u.id, u.id, now - TTL).first(); if (!d) return err("not_found", 404);
      const col = d.a === u.id ? "ra" : "rb";
      if (d.state === "done") return json({ duels: await duelsOf(db, u.id) });   // beide Ergebnisse stehen schon fest (z. B. dieselbe Meldung noch einmal)
      const s = Array.isArray(b.sets) ? b.sets : [], r = { host: int(b.host, 999), guest: int(b.guest, 999), sets: [int(s[0], 9), int(s[1], 9)], at: now };
      if (b.op === "score") Object.assign(r, { win: !!b.win, end: true });
      // das Ergebnis zählt einmal: danach ändert auch ein zweites Match nichts mehr. Eintragen und abschließen in einem Zug
      const rs = await db.batch([
        db.prepare(`UPDATE client_duels SET ${col} = ? WHERE id = ? AND state = 'open' AND COALESCE(${col}, '') NOT ${END}`).bind(JSON.stringify(r), d.id),
        db.prepare(`UPDATE client_duels SET state = 'done', done = ? WHERE id = ? AND state = 'open' AND ra ${END} AND rb ${END}`).bind(now, d.id),
        db.prepare(`SELECT state FROM client_duels WHERE id = ?`).bind(d.id)]), left = rs[2].results[0];
      if (!left) return err("not_found", 404);                   // inzwischen abgesagt
      if (left.state === "invited") return err("not_open", 409);
    } else return err("bad_op");
    return json({ duels: await duelsOf(db, u.id) });
  } catch (e) {   // „off“ und nicht „server“: danach schickt jeder veröffentlichte Client sein Ergebnis noch einmal
    console.log("duel:", String(e && e.message || e).slice(0, 200)); return err("off", 503);
  }
}
