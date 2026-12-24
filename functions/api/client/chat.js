// Chat im HFH Client (22.12.2026): Räume main und help für alle, friends für bestätigte Freunde, dazu private Nachrichten
// zwischen Freunden. Nur mit Client-Token (Hub-Konto). Text kommt immer als reiner Text zurück, der Client zeigt ihn auch so.
//
//   GET  /api/client/chat?room=main|help|friends|<Freundescode>[&after=<nr>|&before=<nr>]
//                       → {msgs:[{id, who, team?, name, avatar, at, body, mine, hidden?}], last, me:{admin, ban, links}}   höchstens 50, älteste zuerst
//                       who = gleiche Nummer, gleicher Absender (zufällig vergeben). team = gehört wirklich zum Hub. avatar = Nummer für people?img=
//   GET  /api/client/chat?sum=1&main=<nr>&help=<nr>&friends=<nr>   → {main, help, friends, dm:[{code, name, last, new}]}
//                       Zahl neuer Nachrichten seit der zuletzt gesehenen Nummer (dm: seit dem letzten Öffnen, höchstens 99)
//   POST {op:"send", room, body, key}      key = eigene Kennung der Nachricht: derselbe key zweimal gesendet steht nur einmal da
//   POST {op:"delete", id}                 eigene Nachricht (Emder: jede)
//   POST {op:"report", id, reason, note}   ab 3 Meldungen ausgeblendet, bis Emder entscheidet (Seite /client/mod/)
//   POST {op:"seen", room:<Freundescode>, id}
// Regeln: 10 Nachrichten in der Minute, 500 Zeichen, 12 Zeilen, Links in den ersten 3 Tagen nach der Anmeldung im Hub gesperrt, blockierte
// Nutzer sehen einander nicht. Gelöscht wird nach 30 Tagen (main, help) und 90 Tagen (friends, privat).
import { json, err, userOf, ensurePeople, clean, lines, hasLink, isNew, areFriends, blocked, uidOfCode, report, ADMIN_H, sha256, faces } from "../../../chat-api/people.js";
import { readJson, badBody } from "../../../chat-api/body.js";
import { take } from "../../../chat-api/limit.js";
import { tables } from "../../../chat-api/once.js";

const MAX = 500, LINES = 12, PAGE = 50, PER_MIN = 10, DAYS = { open: 30, own: 90 };
const ensureChat = tables([
  `CREATE TABLE IF NOT EXISTS client_chat (id INTEGER PRIMARY KEY AUTOINCREMENT, room TEXT NOT NULL, uid TEXT NOT NULL, at INTEGER NOT NULL, body TEXT, hidden INTEGER NOT NULL DEFAULT 0, k TEXT)`,
  `CREATE INDEX IF NOT EXISTS client_chat_room ON client_chat(room, id)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS client_chat_key ON client_chat(uid, k) WHERE k IS NOT NULL`,
  `CREATE INDEX IF NOT EXISTS client_chat_at ON client_chat(at)`,
  `CREATE TABLE IF NOT EXISTS client_chat_seen (uid TEXT NOT NULL, room TEXT NOT NULL, id INTEGER NOT NULL, PRIMARY KEY (uid, room))`
]);
const dmRoom = (a, b) => "d:" + [a, b].sort().join(":");
const NOT_BLOCKED = `NOT EXISTS (SELECT 1 FROM client_blocks x WHERE (x.a = ?1 AND x.b = c.uid) OR (x.a = c.uid AND x.b = ?1))`;

/** Raum einer Anfrage: {room} zum Schreiben, {where} zum Lesen (?1 = eigene ID), {other} bei privaten. null = gibt es nicht. */
async function roomOf(db, u, r) {
  if (r === "main" || r === "help") return { room: r, where: `c.room = '${r}'` };
  if (r === "friends") return { room: "f:" + u.id, where: `(c.room = 'f:' || ?1 OR c.room IN (SELECT 'f:' || b FROM client_friends WHERE a = ?1 AND state = 'ok'))` };
  const o = await uidOfCode(db, r); if (!o || o === u.id || !(await areFriends(db, u.id, o)) || await blocked(db, u.id, o)) return null;
  return { room: dmRoom(u.id, o), where: `c.room = ?2`, other: o };
}
async function list(db, u, q) {
  const R = await roomOf(db, u, q.get("room") || "main"); if (!R) return err("no_room", 404);
  const after = Math.floor(+q.get("after") || 0), before = Math.floor(+q.get("before") || 0);
  // ?2 ist immer gebunden (auch wenn der Raum es nicht braucht), ?3 ist die Grenze
  const rs = await db.prepare(`SELECT c.id, c.uid, c.at, c.body, c.hidden, us.name, us.avatar FROM client_chat c JOIN users us ON us.id = c.uid
    WHERE ${R.where} AND ?2 != '' AND c.id ${before ? "<" : ">"} ?3 AND ${NOT_BLOCKED} AND (c.hidden = 0 OR c.uid = ?1 OR ?4 = 1) ORDER BY c.id ${after && !before ? "ASC" : "DESC"} LIMIT ${PAGE}`)
    .bind(u.id, R.room, before || after, u.admin ? 1 : 0).all();
  const rows = await faces(db, rs.results || []); if (!(after && !before)) rows.reverse();
  const team = new Set();   // wer wirklich zum HFH gehört, sagt der Hub, nicht der Name
  for (const id of new Set(rows.map(r => r.uid))) if (ADMIN_H.includes(await sha256(id))) team.add(id);
  return json({ msgs: rows.map(r => ({ id: r.id, ...(r.face ? { who: r.face } : {}), ...(team.has(r.uid) ? { team: true } : {}), name: r.name, avatar: r.avatar || "", at: r.at, body: lines(r.body, LINES), mine: r.uid === u.id, ...(r.hidden ? { hidden: true } : {}) })),
    last: rows.length ? rows[rows.length - 1].id : after, me: { admin: u.admin, ban: u.ban, links: !isNew(u) } });
}
async function send(db, u, b) {
  if (u.ban) return err("banned", 403);
  const body = lines(clean(b.body, MAX), LINES); if (!body) return err("empty");
  if (hasLink(body) && isNew(u)) return err("no_links_yet");
  const R = await roomOf(db, u, String(b.room || "")); if (!R) return err("no_room", 404);
  const key = /^[\w-]{8,40}$/.test(b.key || "") ? String(b.key) : null;
  const same = db.prepare(`SELECT id, at FROM client_chat WHERE uid = ? AND k = ?`).bind(u.id, key || "");
  if (key) { const old = await same.first(); if (old) return json({ id: old.id, at: old.at }); }
  const t = await take(db, u.id, "p-chat", PER_MIN, 6e4); if (!t) return err("slow_down", 429);
  // In einem Zug: derselbe key steht nur einmal da, und derselbe Text im selben Raum gleich noch einmal ist Spam (privat ist er erlaubt).
  // Die Nummer kommt aus der eigenen Zeile, nicht aus der höchsten: es können mehrere Nachrichten zugleich ankommen.
  const now = Date.now(), [put, old] = await t.run(() => db.batch([
    db.prepare(`INSERT INTO client_chat (room, uid, at, body, k) SELECT ?1, ?2, ?3, ?4, ?5
      WHERE ?6 = 0 OR (SELECT body FROM client_chat WHERE at > ?6 AND +uid = ?2 AND +room = ?1 ORDER BY id DESC LIMIT 1) IS NOT ?4
      ON CONFLICT DO NOTHING RETURNING id`).bind(R.room, u.id, now, body, key, R.other ? 0 : now - 6e4), same]));
  const mine = put.results[0], twin = key && old.results[0];
  if (!mine && !twin) return err("repeat", 429);
  if (!mine) await t.back();
  else if (Math.random() < 0.02) await sweep(db, now).catch(e => console.log("chat, aufräumen:", String(e && e.message).slice(0, 200)));   // die Nachricht steht schon da
  return json(mine ? { id: mine.id, at: now } : { id: twin.id, at: twin.at });
}
export async function sweep(db, now = Date.now()) {
  await db.batch([   // +room: gesucht wird nach der Zeit, sonst ginge es jedes Mal durch alle Nachrichten der offenen Räume
    db.prepare(`DELETE FROM client_chat WHERE at < ? AND +room IN ('main', 'help')`).bind(now - DAYS.open * 864e5),
    db.prepare(`DELETE FROM client_chat WHERE at < ?`).bind(now - DAYS.own * 864e5),
    db.prepare(`DELETE FROM client_reports WHERE target > 'm:' AND target < 'm;' AND CAST(substr(target, 3) AS INTEGER) NOT IN (SELECT id FROM client_chat)`)
  ]);
}
async function sum(db, u, q) {
  const n = (where, k) => db.prepare(`SELECT COUNT(*) AS n FROM (SELECT c.id FROM client_chat c WHERE ${where} AND c.id > ?2 AND c.uid != ?1 AND c.hidden = 0 AND ${NOT_BLOCKED} LIMIT 99)`).bind(u.id, Math.floor(+q.get(k) || 0));
  const [main, help, friends, dm] = (await db.batch([n(`c.room = 'main'`, "main"), n(`c.room = 'help'`, "help"), n(`c.room IN (SELECT 'f:' || b FROM client_friends WHERE a = ?1 AND state = 'ok')`, "friends"),
    // je Freund die letzte Nachricht und was seit dem letzten Öffnen neu ist (Raumname wie dmRoom)
    db.prepare(`WITH f AS (SELECT b AS uid, 'd:' || MIN(?1, b) || ':' || MAX(?1, b) AS room FROM client_friends WHERE a = ?1 AND state = 'ok')
      SELECT f.uid, s.code, us.name, us.avatar, l.id AS last, l.at, (SELECT COUNT(*) FROM (SELECT 1 FROM client_chat c WHERE c.room = f.room AND c.id > COALESCE((SELECT id FROM client_chat_seen WHERE uid = ?1 AND room = f.room), 0)
          AND c.uid != ?1 AND c.hidden = 0 LIMIT 99)) AS new
      FROM f JOIN client_social s ON s.uid = f.uid JOIN users us ON us.id = f.uid JOIN client_chat l ON l.id = (SELECT c.id FROM client_chat c WHERE c.room = f.room AND c.hidden = 0 ORDER BY c.id DESC LIMIT 1)
      ORDER BY l.id DESC`).bind(u.id)])).map(r => r.results);
  await faces(db, dm);
  return json({ main: main[0].n, help: help[0].n, friends: friends[0].n, dm: dm.map(r => ({ code: r.code, name: r.name, avatar: r.avatar || "", last: r.last, at: r.at, new: r.new })) });
}
/** Eine Nachricht, wenn man sie sehen darf (melden, löschen). */
async function see(db, u, id) {
  const m = await db.prepare(`SELECT * FROM client_chat WHERE id = ?`).bind(Math.floor(+id || 0)).first(); if (!m) return null;
  if (m.uid === u.id || u.admin || m.room === "main" || m.room === "help") return m;
  if (m.room.startsWith("d:")) return m.room.split(":").includes(u.id) ? m : null;
  return (await areFriends(db, u.id, m.uid)) ? m : null;
}

export async function onRequest({ request: req, env }) {
  const db = env.ACCOUNTS_DB;
  if (!db || env.PEOPLE_OFF === "1" || env.CHAT_ROOMS_OFF === "1") return err("off", 503);
  try {
    await ensurePeople(db); await ensureChat(db);
    if (!/^Bearer /.test(req.headers.get("authorization") || "")) return err("token", 401);
    const u = await userOf(req, env); if (!u) return err("token", 401);
    if (req.method === "GET") { const q = new URL(req.url).searchParams; return q.get("sum") ? await sum(db, u, q) : await list(db, u, q); }
    if (req.method !== "POST") return err("method", 405);
    let b; try { b = await readJson(req, 6000); } catch (e) { return badBody(e); }
    if (b.op === "send") return await send(db, u, b);
    if (b.op === "seen") {
      const R = await roomOf(db, u, String(b.room || "")); if (!R || !R.other) return err("no_room", 404);
      // nie weiter als die letzte Nachricht im Raum: sonst gälten auch kommende als gelesen
      await db.prepare(`INSERT INTO client_chat_seen (uid, room, id) SELECT ?1, ?2, MIN(?3, COALESCE((SELECT MAX(id) FROM client_chat WHERE room = ?2), 0)) WHERE true
        ON CONFLICT(uid, room) DO UPDATE SET id = MAX(id, excluded.id) WHERE excluded.id > client_chat_seen.id`).bind(u.id, R.room, Math.max(0, Math.floor(+b.id || 0))).run();
      return json({ ok: true });
    }
    if (b.op === "delete" || b.op === "report") {
      const m = await see(db, u, b.id); if (!m) return err("not_found", 404);
      if (b.op === "delete") {
        if (m.uid !== u.id && !u.admin) return err("forbidden", 403);
        await db.batch([db.prepare(`DELETE FROM client_chat WHERE id = ?`).bind(m.id), db.prepare(`DELETE FROM client_reports WHERE target = ?`).bind("m:" + m.id)]);
        return json({ ok: true });
      }
      if (m.uid === u.id) return err("self");
      return await report(db, u, "m:" + m.id, b.reason, b.note, many => [db.prepare(`UPDATE client_chat SET hidden = 1 WHERE id = ? AND hidden = 0 AND ${many}`).bind(m.id)]);
    }
    return err("bad_op");
  } catch (e) { console.log("chat:", String(e && e.message || e).slice(0, 200)); return err("server", 500); }
}
