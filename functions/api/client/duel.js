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
import { json, err, userOf, ensurePeople, schema, readJson, rate, areFriends, blocked, uidOfCode, clean, faces } from "../../../chat-api/people.js";

const TTL = 48 * 36e5, KEEP = 60 * 864e5, OPEN_MAX = 20;
export const ensureDuel = schema([
  `CREATE TABLE IF NOT EXISTS client_duels (id INTEGER PRIMARY KEY AUTOINCREMENT, a TEXT NOT NULL, b TEXT NOT NULL, state TEXT NOT NULL, server TEXT, at INTEGER NOT NULL, ra TEXT, rb TEXT, done INTEGER)`,
  `CREATE INDEX IF NOT EXISTS client_duels_a ON client_duels(a, at)`, `CREATE INDEX IF NOT EXISTS client_duels_b ON client_duels(b, at)`
]);
const parse = s => { try { return s ? JSON.parse(s) : null; } catch (e) { return null; } };
export function winner(x, y) {      // 1 = x, -1 = y, 0 = unentschieden
  const d = r => [r.win ? 1 : 0, r.sets[0] - r.sets[1], r.host - r.guest], a = d(x), b = d(y);
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i] ? 1 : -1;
  return 0;
}
export async function duelsOf(db, uid, now = Date.now()) {
  const rs = await db.prepare(`SELECT d.*, u.name, u.avatar, s.code FROM client_duels d JOIN users u ON u.id = CASE WHEN d.a = ?1 THEN d.b ELSE d.a END
    LEFT JOIN client_social s ON s.uid = u.id WHERE (d.a = ?1 OR d.b = ?1) AND (d.state = 'done' OR d.at > ?2) ORDER BY d.id DESC LIMIT 30`).bind(uid, now - TTL).all();
  return (await faces(db, rs.results || [])).map(d => {
    const own = d.a === uid, me = parse(own ? d.ra : d.rb), opp = parse(own ? d.rb : d.ra);
    return { id: d.id, state: d.state, mine: own, name: d.name || "?", avatar: d.avatar || "", code: d.code || "", server: d.server || "", at: d.at, me, opp,
      ...(d.state === "done" ? { result: ["loss", "draw", "win"][winner(me, opp) + 1] } : {}) };
  });
}
const int = (v, max) => Math.max(0, Math.min(max, Math.floor(+v || 0)));

export async function onRequest({ request: req, env }) {
  const db = env.ACCOUNTS_DB; if (!db || env.PEOPLE_OFF === "1") return err("off", 503);
  try {
    await ensurePeople(db); await ensureDuel(db);
    if (!/^Bearer /.test(req.headers.get("authorization") || "")) return err("token", 401);
    const u = await userOf(req, env); if (!u) return err("token", 401);
    if (req.method === "GET") return json({ duels: await duelsOf(db, u.id) });
    if (req.method !== "POST") return err("method", 405);
    let b; try { b = await readJson(req, 2000); } catch (e) { return err("bad_json"); }
    const now = Date.now();
    if (b.op === "invite") {
      if (u.ban) return err("banned", 403);
      const o = await uidOfCode(db, b.code);
      if (!o || o === u.id || !(await areFriends(db, u.id, o)) || await blocked(db, u.id, o)) return err("not_friends", 403);
      const n = await db.prepare(`SELECT COUNT(*) AS n, SUM(CASE WHEN a IN (?1, ?2) AND b IN (?1, ?2) THEN 1 ELSE 0 END) AS pair FROM client_duels WHERE (a = ?1 OR b = ?1) AND state != 'done' AND at > ?3`).bind(u.id, o, now - TTL).first();
      if (n.pair) return err("duel_open", 409);
      if (n.n >= OPEN_MAX || !(await rate(db, u.id, "duel", 20, 36e5))) return err("limit", 429);
      await db.batch([db.prepare(`DELETE FROM client_duels WHERE (state != 'done' AND at < ?) OR at < ?`).bind(now - TTL, now - KEEP),
        db.prepare(`INSERT INTO client_duels (a, b, state, server, at) VALUES (?, ?, 'invited', ?, ?)`).bind(u.id, o, clean(b.server, 40), now)]);
      return json({ duels: await duelsOf(db, u.id) });
    }
    const d = await db.prepare(`SELECT * FROM client_duels WHERE id = ? AND (a = ? OR b = ?) AND state != 'done' AND at > ?`).bind(Math.floor(+b.id || 0), u.id, u.id, now - TTL).first();
    if (!d) return err("not_found", 404);
    const col = d.a === u.id ? "ra" : "rb";
    if (b.op === "accept") {
      if (d.b !== u.id || d.state !== "invited") return err("not_found", 404);
      await db.prepare(`UPDATE client_duels SET state = 'open', at = ? WHERE id = ? AND state = 'invited'`).bind(now, d.id).run();
    } else if (b.op === "decline" || b.op === "cancel") {
      if (parse(d.ra)?.end || parse(d.rb)?.end) return err("already_played", 409);     // wer schlecht spielt, kann es nicht verschwinden lassen
      await db.prepare(`DELETE FROM client_duels WHERE id = ?`).bind(d.id).run();
    } else if (b.op === "live" || b.op === "score") {
      if (d.state !== "open") return err("not_open", 409);
      const s = Array.isArray(b.sets) ? b.sets : [], r = { host: int(b.host, 999), guest: int(b.guest, 999), sets: [int(s[0], 9), int(s[1], 9)], at: now };
      if (b.op === "score") Object.assign(r, { win: !!b.win, end: true });
      // das Ergebnis zählt einmal: danach ändert auch ein zweites Match nichts mehr
      await db.prepare(`UPDATE client_duels SET ${col} = ? WHERE id = ? AND (${col} IS NULL OR ${col} NOT LIKE '%"end":true%')`).bind(JSON.stringify(r), d.id).run();
      await db.prepare(`UPDATE client_duels SET state = 'done', done = ? WHERE id = ? AND state = 'open' AND ra LIKE '%"end":true%' AND rb LIKE '%"end":true%'`).bind(now, d.id).run();
    } else return err("bad_op");
    return json({ duels: await duelsOf(db, u.id) });
  } catch (e) { console.log("duel:", String(e && e.message || e).slice(0, 200)); return err("server", 500); }
}
