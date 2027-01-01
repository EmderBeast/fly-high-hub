// Freunde, Status und Einladungen für den HFH Client (15.12.2026). Eigene Datei neben [[path]].js wie board.js, damit
// der Client-Dienst selbst unberührt bleibt. Nutzt dieselbe D1 (ACCOUNTS_DB) und dieselben Client-Token (client_tokens).
// Alles läuft über das Hub-Konto (Discord-Login), nichts davon geht ans Spiel oder an Garena.
//
// Mit Token (Header  Authorization: Bearer <Client-Token>):
//   GET  /api/client/social                     → {me:{code,name,avatar}, friends:[…], incoming:[…], outgoing:[…], invites:[…], duels:[…]}
//   POST /api/client/social {op:"presence", state, mode, server, detail, badge}   eigener Status (der Client schickt ihn
//                                                 bei jeder Änderung und sonst etwa jede Minute; online = in den letzten 200 s).
//                                                 Mit demselben Konto auf zwei PCs zählt der, auf dem gerade ein Match läuft
//   POST /api/client/social {op:"add", code}    Anfrage an einen Freundescode; hat der andere schon angefragt → befreundet
//   POST /api/client/social {op:"accept"|"decline"|"remove", code}
//   POST /api/client/social {op:"invite", code, server, mode, note}   Einladung an einen Freund (höchstens 20 je 10 Minuten)
//   POST /api/client/social {op:"invite_done", id}                    Einladung gesehen/erledigt
// Der Freundescode ("ABCD-EFGH") wird beim ersten Aufruf angelegt. Status sehen nur bestätigte Freunde.
import { ensureDuel, duelsQ, duelList } from "./duel.js";
import { ensurePeople, line, nameOf, faces, ONLINE_MS } from "../../../chat-api/people.js";
import { looks } from "./people.js";
import { take } from "../../../chat-api/limit.js";
import { tokenUser } from "../../../chat-api/token.js";
import { tables } from "../../../chat-api/once.js";
import { readJson, badBody } from "../../../chat-api/body.js";
const INVITE_TTL = 30 * 60e3, INVITE_WINDOW = 10 * 60e3, INVITE_MAX = 20, MAX_FRIENDS = 200, MAX_REQ = 100, MAX_IN = 200;
// Der Client meldet sich jede Minute. Unverändert wird nur jede zweite Meldung gespeichert (geschriebene Zeilen sind knapp), im Match jede. Fällt eine
// aus, gilt der letzte Stand trotzdem weiter: ONLINE_MS (chat-api/people.js) reicht für zwei Abstände und eine Minute dazu.
const SAVE_MS = 80e3;
// So lange gilt der Status eines PCs gegenüber einem zweiten: länger als zwei Minuten (Abstand beim Speichern, im Match darf eine Meldung fehlen),
// und mit einer Minute dazu noch unter ONLINE_MS: geht der eine PC aus, übernimmt der andere, bevor das Konto als offline gilt
const DEVICE_MS = 135e3;
const STATES = new Set(["menu", "lobby", "match", "idle"]);
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS client_social (uid TEXT PRIMARY KEY, code TEXT UNIQUE NOT NULL, presence TEXT, seen INTEGER)`,
  `CREATE TABLE IF NOT EXISTS client_friends (a TEXT NOT NULL, b TEXT NOT NULL, state TEXT NOT NULL, at INTEGER, PRIMARY KEY (a, b))`,
  `CREATE INDEX IF NOT EXISTS client_friends_b ON client_friends(b, state)`,
  `CREATE TABLE IF NOT EXISTS client_invites (id INTEGER PRIMARY KEY AUTOINCREMENT, src TEXT NOT NULL, dst TEXT NOT NULL, data TEXT, at INTEGER)`,
  `CREATE INDEX IF NOT EXISTS client_invites_dst ON client_invites(dst, at)`,
  `CREATE INDEX IF NOT EXISTS client_invites_src ON client_invites(src, at)`,
  `CREATE TABLE IF NOT EXISTS client_blocks (a TEXT NOT NULL, b TEXT NOT NULL, at INTEGER, PRIMARY KEY (a, b))`   // Blockieren: people.js
];
const ensure = tables(SCHEMA);
const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const err = (m, s = 400) => json({ error: m }, s);
const A = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const newCode = () => { const b = crypto.getRandomValues(new Uint8Array(8)), s = [...b].map(x => A[x % A.length]).join(""); return s.slice(0, 4) + "-" + s.slice(4); };
const normCode = c => { const s = String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, ""); return s.length === 8 ? s.slice(0, 4) + "-" + s.slice(4) : null; };
const str = (v, n) => typeof v === "string" ? line(v, n) : "";

async function myCode(db, uid) {
  const row = await db.prepare(`SELECT code FROM client_social WHERE uid = ?`).bind(uid).first();
  if (row) return row.code;
  for (let i = 0; i < 6; i++) {
    const code = newCode();
    const r = await db.prepare(`INSERT OR IGNORE INTO client_social (uid, code, presence, seen) VALUES (?, ?, NULL, 0)`).bind(uid, code).run();
    if (r.meta && r.meta.changes === 1) return code;
    const again = await db.prepare(`SELECT code FROM client_social WHERE uid = ?`).bind(uid).first();
    if (again) return again.code;
  }
  throw new Error("code");
}
async function byCode(db, code) {
  const c = normCode(code); if (!c) return null;
  const r = await db.prepare(`SELECT s.uid, s.code, u.name FROM client_social s JOIN users u ON u.id = s.uid WHERE s.code = ?`).bind(c).first();
  return r && { ...r, name: nameOf(r.name) };
}
const person = (r, now) => {
  let p = null; try { p = r.presence ? JSON.parse(r.presence) : null; if (p) delete p.pc; } catch (e) {}   // welcher PC es ist, geht niemanden etwas an
  const online = !!(r.seen && now - r.seen < ONLINE_MS && p && p.state !== "offline");
  return { code: r.code, name: r.name, avatar: r.avatar || "", online, seen: r.seen || 0, presence: online ? p : null, badge: p && p.badge || "" };
};

async function view(db, user) {
  const now = Date.now(), code = await myCode(db, user.id);
  const cols = `f.state, f.at, s.code, s.presence, s.seen, u.id AS uid, u.name, u.avatar`;
  const [out, inc, inv, duels] = await db.batch([
    db.prepare(`SELECT ${cols} FROM client_friends f JOIN client_social s ON s.uid = f.b JOIN users u ON u.id = s.uid WHERE f.a = ?`).bind(user.id),
    // Anfragen kann jeder schicken, der den Code kennt: gezeigt werden die neuesten
    db.prepare(`SELECT ${cols} FROM client_friends f JOIN client_social s ON s.uid = f.a JOIN users u ON u.id = s.uid WHERE f.b = ? AND f.state = 'req' ORDER BY f.at DESC LIMIT ?`).bind(user.id, MAX_IN),
    db.prepare(`SELECT i.id, i.data, i.at, s.code, u.name FROM client_invites i JOIN client_social s ON s.uid = i.src JOIN users u ON u.id = i.src
      WHERE i.dst = ?1 AND i.at > ?2 AND NOT EXISTS (SELECT 1 FROM client_blocks x WHERE (x.a = ?1 AND x.b = i.src) OR (x.a = i.src AND x.b = ?1)) ORDER BY i.at DESC LIMIT 20`).bind(user.id, now - INVITE_TTL),
    duelsQ(db, user.id, now)]);   // 1v1 gleich mit, damit der Client dafür nicht extra fragen muss
  const friends = [], outgoing = [], incoming = inc.results || [], vs = duels.results || [];
  for (const r of out.results || []) (r.state === "ok" ? friends : outgoing).push(r);
  await faces(db, [...friends, ...incoming, ...vs]);
  const look = await looks(db, friends.map(r => r.uid));
  return json({
    me: { code, name: nameOf(user.name), avatar: user.avatar }, duels: duelList(vs, user.id),
    friends: friends.map(r => ({ ...person(r, now), ...look.get(r.uid) })).sort((x, y) => (y.online - x.online) || (y.seen - x.seen)),
    incoming: incoming.map(r => ({ code: r.code, name: r.name, avatar: r.avatar || "", at: r.at })),
    outgoing: outgoing.map(r => ({ code: r.code, name: nameOf(r.name), at: r.at })),
    invites: (inv.results || []).map(r => { let d = {}; try { d = JSON.parse(r.data || "{}"); } catch (e) {} return Object.assign({ id: r.id, at: r.at, from: { code: r.code, name: nameOf(r.name) } }, d); })
  });
}

async function op(req, db, user) {
  let b; try { b = await readJson(req, 2000); } catch (e) { return badBody(e); }
  const now = Date.now(), o = String(b.op || "");
  if (o === "presence" || o === "offline") {   // kommt am häufigsten: der Code wird nur angelegt, wenn es ihn noch nicht gibt
    const p = { state: STATES.has(b.state) ? b.state : "menu", mode: str(b.mode, 40), server: str(b.server, 40), detail: str(b.detail, 80), badge: str(b.badge, 24), pc: user.tid };
    // Ein Konto, zwei PCs: gezeigt wird, was zuletzt gemeldet wurde. Ein laufendes Match bleibt aber stehen, solange der andere PC es weiter meldet,
    // und wer zugeht, meldet nur sich selbst ab, nicht den anderen
    const pc = `json_extract(presence, '$.pc')`, playing = `COALESCE(seen > ?2 - ${DEVICE_MS} AND ${pc} != ?3 AND json_extract(presence, '$.state') = 'match', 0)`;
    const save = o === "offline" ? db.prepare(`UPDATE client_social SET seen = ?2 - ${ONLINE_MS} - 1 WHERE uid = ?1 AND COALESCE(${pc}, ?3) = ?3`).bind(user.id, now, user.tid)
      : db.prepare(`UPDATE client_social SET presence = ?4, seen = ?2 WHERE uid = ?1 AND (presence IS NOT ?4 OR ?5 = 'match' OR seen <= ?2 - ${SAVE_MS}) AND (?5 = 'match' OR NOT ${playing})`)
        .bind(user.id, now, user.tid, JSON.stringify(p), p.state);
    const [, there] = await db.batch([save, db.prepare(`SELECT 1 AS x FROM client_social WHERE uid = ?`).bind(user.id)]);
    if (!there.results.length) { await myCode(db, user.id); await save.run(); }
    return json({ ok: true });
  }
  if (o === "invite_done") {
    await db.prepare(`DELETE FROM client_invites WHERE id = ? AND dst = ?`).bind(Math.floor(+b.id || 0), user.id).run();
    return json({ ok: true });
  }
  await myCode(db, user.id);
  const other = await byCode(db, b.code);
  if (!other) return err("unknown_code", 404);
  if (other.uid === user.id) return err("self");
  if (o === "add" || o === "accept") {
    // Beide Seiten in einem Zug: es gibt nur „befreundet auf beiden Seiten“ oder gar nicht, auch wenn der andere zur selben Zeit anfragt,
    // zurückzieht oder blockiert. Hat er schon angefragt, ist man damit befreundet. ?1 = ich, ?2 = der andere.
    const free = `NOT EXISTS (SELECT 1 FROM client_blocks WHERE (a = ?1 AND b = ?2) OR (a = ?2 AND b = ?1))
      AND (EXISTS (SELECT 1 FROM client_friends WHERE a = ?1 AND b = ?2) OR (SELECT COUNT(*) FROM client_friends WHERE a = ?1) < ?4)`;
    const theirs = `(SELECT state FROM client_friends WHERE a = ?2 AND b = ?1)`, arg = [user.id, other.uid, now, MAX_FRIENDS + MAX_REQ];
    const rs = await db.batch([
      db.prepare(`UPDATE client_friends SET state = 'ok', at = ?3 WHERE a = ?2 AND b = ?1 AND state = 'req' AND ${free}`).bind(...arg),
      db.prepare(`INSERT INTO client_friends (a, b, state, at) SELECT ?1, ?2, CASE WHEN ${theirs} = 'ok' THEN 'ok' ELSE 'req' END, ?3 WHERE ${free}${o === "accept" ? ` AND ${theirs} = 'ok'` : ""}
        ON CONFLICT(a, b) DO UPDATE SET state = 'ok', at = excluded.at WHERE excluded.state = 'ok' AND client_friends.state != 'ok'`).bind(...arg),
      db.prepare(`SELECT (SELECT state FROM client_friends WHERE a = ?1 AND b = ?2) AS mine, ${theirs} AS theirs,
        (SELECT 1 FROM client_blocks WHERE a = ?1 AND b = ?2) AS out, (SELECT 1 FROM client_blocks WHERE a = ?2 AND b = ?1) AS inn`).bind(user.id, other.uid)]);
    const r = rs[2].results[0];
    if (r.mine === "ok") return json({ ok: true, state: "friends", name: other.name });
    if (o === "accept") return r.theirs ? err("too_many", 409) : err("no_request", 404);
    if (r.out) return err("you_blocked", 409);
    // vom anderen blockiert: das wird nicht verraten, die Antwort ist dieselbe wie sonst
    return r.mine || r.inn ? json({ ok: true, state: "requested", name: other.name }) : err("too_many", 409);
  }
  if (o === "decline" || o === "remove") {
    await db.batch([
      db.prepare(`DELETE FROM client_friends WHERE a = ? AND b = ?`).bind(user.id, other.uid),
      db.prepare(`DELETE FROM client_friends WHERE a = ? AND b = ?`).bind(other.uid, user.id)
    ]);
    return json({ ok: true });
  }
  if (o === "invite") {
    const t = await take(db, user.id, "invite", INVITE_MAX, INVITE_WINDOW); if (!t) return err("slow_down", 429);
    const data = { server: str(b.server, 40), mode: str(b.mode, 40), note: str(b.note, 120) };
    const rs = await t.run(() => db.batch([
      db.prepare(`DELETE FROM client_invites WHERE at < ?`).bind(now - INVITE_TTL),
      db.prepare(`INSERT INTO client_invites (src, dst, data, at) SELECT ?1, ?2, ?3, ?4 WHERE EXISTS (SELECT 1 FROM client_friends WHERE a = ?1 AND b = ?2 AND state = 'ok')`).bind(user.id, other.uid, JSON.stringify(data), now)
    ]));
    if (rs[1].meta.changes) return json({ ok: true });
    await t.back(); return err("not_friends", 403);
  }
  return err("bad_op");
}

export async function onRequest(ctx) {
  const { request: req, env } = ctx, db = env.ACCOUNTS_DB;
  if (!db) return err("off", 503);
  try {
    await ensurePeople(db); await ensure(db); await ensureDuel(db);
    const user = await tokenUser(req, db);
    if (!user) return err("token", 401);
    if (req.method === "GET") return await view(db, user);
    if (req.method === "POST") return await op(req, db, user);
    return err("method", 405);
  } catch (e) {
    console.log("social:", String(e && e.message || e).slice(0, 200)); return err("server", 500);
  }
}
