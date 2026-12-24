// Chat im HFH Client (22.12.2026): Räume main und help für alle, friends für bestätigte Freunde, dazu private Nachrichten
// zwischen Freunden. Nur mit Client-Token (Hub-Konto). Text kommt immer als reiner Text zurück, der Client zeigt ihn auch so.
//
//   GET  /api/client/chat?room=main|help|friends|<Freundescode>[&after=<nr>|&before=<nr>]
//                       → {msgs:[{id, who, team?, name, avatar, at, body, mine, hidden?}], last, me:{admin, wait}}   höchstens 50, älteste zuerst
//                       who = gleiche Nummer, gleicher Absender (zufällig vergeben). team = gehört wirklich zum Hub. avatar = Nummer für people?img=
//   GET  /api/client/chat?sum=1&main=<nr>&help=<nr>&friends=<nr>   → {main, help, friends, dm:[{code, name, last, new}]}
//                       Zahl neuer Nachrichten seit der zuletzt gesehenen Nummer (dm: seit dem letzten Öffnen, höchstens 99)
//   POST {op:"send", room, body, key}      key = eigene Kennung der Nachricht: derselbe key zweimal gesendet steht nur einmal da
//   POST {op:"delete", id}                 eigene Nachricht (Emder: jede)
//   POST {op:"report", id, reason, note}   ab 3 Meldungen ausgeblendet, bis Emder entscheidet (Seite /client/mod/)
//   POST {op:"seen", room:<Freundescode>, id}
// Regeln: 10 Nachrichten in der Minute, 500 Zeichen, Links in den ersten 3 Tagen nach der Anmeldung im Hub gesperrt, blockierte
// Nutzer sehen einander nicht. Gelöscht wird nach 30 Tagen (main, help) und 90 Tagen (friends, privat).
import { json, err, userOf, ensurePeople, schema, readJson, rate, clean, hasLink, isNew, areFriends, blocked, uidOfCode, report, ADMIN_H, sha256, faces } from "../../../chat-api/people.js";

const MAX = 500, PAGE = 50, PER_MIN = 10, DAYS = { open: 30, own: 90 };
const ensureChat = schema([
  `CREATE TABLE IF NOT EXISTS client_chat (id INTEGER PRIMARY KEY AUTOINCREMENT, room TEXT NOT NULL, uid TEXT NOT NULL, at INTEGER NOT NULL, body TEXT, hidden INTEGER NOT NULL DEFAULT 0, k TEXT)`,
  `CREATE INDEX IF NOT EXISTS client_chat_room ON client_chat(room, id)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS client_chat_key ON client_chat(uid, k) WHERE k IS NOT NULL`,
  `CREATE INDEX IF NOT EXISTS client_chat_at ON client_chat(at)`,
  `CREATE TABLE IF NOT EXISTS client_chat_seen (uid TEXT NOT NULL, room TEXT NOT NULL, id INTEGER NOT NULL, PRIMARY KEY (uid, room))`
]);
const dmRoom = (a, b) => "d:" + [a, b].sort().join(":");
const FRIENDS = `(SELECT b FROM client_friends WHERE a = ?1 AND state = 'ok')`;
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
  return json({ msgs: rows.map(r => ({ id: r.id, ...(r.face ? { who: r.face } : {}), ...(team.has(r.uid) ? { team: true } : {}), name: r.name, avatar: r.avatar || "", at: r.at, body: r.body, mine: r.uid === u.id, ...(r.hidden ? { hidden: true } : {}) })),
    last: rows.length ? rows[rows.length - 1].id : after, me: { admin: u.admin, ban: u.ban, links: !isNew(u) } });
}
async function send(db, u, b) {
  if (u.ban) return err("banned", 403);
  const body = clean(b.body, MAX); if (!body) return err("empty");
  if (hasLink(body) && isNew(u)) return err("no_links_yet");
  const R = await roomOf(db, u, String(b.room || "")); if (!R) return err("no_room", 404);
  const key = /^[\w-]{8,40}$/.test(b.key || "") ? b.key : null;
  if (key) { const old = await db.prepare(`SELECT id FROM client_chat WHERE uid = ? AND k = ?`).bind(u.id, key).first(); if (old) return json({ id: old.id }); }
  if (!(await rate(db, u.id, "chat", PER_MIN, 6e4))) return err("slow_down", 429);
  if (!R.other) {   // derselbe Text im selben Raum gleich noch einmal ist Spam
    const last = await db.prepare(`SELECT body, at FROM client_chat WHERE uid = ? AND room = ? ORDER BY id DESC LIMIT 1`).bind(u.id, R.room).first();
    if (last && last.body === body && Date.now() - last.at < 6e4) return err("repeat", 429);
  }
  const now = Date.now();
  await db.prepare(`INSERT OR IGNORE INTO client_chat (room, uid, at, body, k) VALUES (?, ?, ?, ?, ?)`).bind(R.room, u.id, now, body, key).run();
  const m = await db.prepare(`SELECT MAX(id) AS id FROM client_chat WHERE uid = ?`).bind(u.id).first();
  if (Math.random() < 0.02) await sweep(db, now);
  return json({ id: m.id, at: now });
}
export async function sweep(db, now = Date.now()) {
  await db.batch([
    db.prepare(`DELETE FROM client_chat WHERE at < ? AND room IN ('main', 'help')`).bind(now - DAYS.open * 864e5),
    db.prepare(`DELETE FROM client_chat WHERE at < ?`).bind(now - DAYS.own * 864e5),
    db.prepare(`DELETE FROM client_reports WHERE target LIKE 'm:%' AND CAST(substr(target, 3) AS INTEGER) NOT IN (SELECT id FROM client_chat)`)
  ]);
}
async function sum(db, u, q) {
  const n = async (where, from) => (await db.prepare(`SELECT COUNT(*) AS n FROM (SELECT c.id FROM client_chat c WHERE ${where} AND c.id > ?2 AND c.uid != ?1 AND c.hidden = 0 AND ${NOT_BLOCKED} LIMIT 99)`).bind(u.id, from).first()).n;
  const at = k => Math.floor(+q.get(k) || 0);
  const [main, help, friends] = [await n(`c.room = 'main'`, at("main")), await n(`c.room = 'help'`, at("help")), await n(`c.room IN (SELECT 'f:' || b FROM client_friends WHERE a = ?1 AND state = 'ok')`, at("friends"))];
  const fr = await db.prepare(`SELECT s.uid, s.code, us.name, us.avatar FROM client_social s JOIN users us ON us.id = s.uid WHERE s.uid IN ${FRIENDS}`).bind(u.id).all(), dm = [];
  const rooms = new Map((await faces(db, fr.results || [])).map(f => [dmRoom(u.id, f.uid), f]));
  if (rooms.size) {
    // je Freund die letzte Nummer und was seit dem letzten Öffnen neu ist, in einer Abfrage
    const names = [...rooms.keys()];
    for (let i = 0; i < names.length; i += 80) {
      const part = names.slice(i, i + 80);
      const rs = await db.prepare(`SELECT c.room, MAX(c.id) AS last, MAX(c.at) AS at, SUM(CASE WHEN c.uid != ?1 AND c.id > COALESCE(s.id, 0) THEN 1 ELSE 0 END) AS n FROM client_chat c
        LEFT JOIN client_chat_seen s ON s.uid = ?1 AND s.room = c.room WHERE c.hidden = 0 AND c.room IN (${part.map((_, j) => "?" + (j + 2)).join(",")}) GROUP BY c.room`).bind(u.id, ...part).all();
      for (const r of rs.results || []) { const f = rooms.get(r.room); dm.push({ code: f.code, name: f.name, avatar: f.avatar || "", last: r.last, at: r.at, new: Math.min(99, r.n) }); }
    }
  }
  return json({ main, help, friends, dm: dm.sort((a, b) => b.last - a.last) });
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
    if (req.method === "GET") { const q = new URL(req.url).searchParams; return q.get("sum") ? sum(db, u, q) : list(db, u, q); }
    if (req.method !== "POST") return err("method", 405);
    let b; try { b = await readJson(req, 6000); } catch (e) { return err(e.message === "too_big" ? "too_big" : "bad_json", e.message === "too_big" ? 413 : 400); }
    if (b.op === "send") return send(db, u, b);
    if (b.op === "seen") {
      const R = await roomOf(db, u, String(b.room || "")); if (!R || !R.other) return err("no_room", 404);
      await db.prepare(`INSERT INTO client_chat_seen (uid, room, id) VALUES (?, ?, ?) ON CONFLICT(uid, room) DO UPDATE SET id = MAX(id, excluded.id)`).bind(u.id, R.room, Math.floor(+b.id || 0)).run();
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
      if (!(await rate(db, u.id, "report", 20, 864e5))) return err("limit", 429);
      if (await report(db, u, "m:" + m.id, b.reason, b.note)) await db.prepare(`UPDATE client_chat SET hidden = 1 WHERE id = ?`).bind(m.id).run();
      return json({ ok: true });
    }
    return err("bad_op");
  } catch (e) { console.log("chat:", String(e && e.message || e).slice(0, 200)); return err("server", 500); }
}
