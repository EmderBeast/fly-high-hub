// Freunde, Status und Einladungen für den HFH Client (15.12.2026). Eigene Datei neben [[path]].js wie board.js, damit
// der Client-Dienst selbst unberührt bleibt. Nutzt dieselbe D1 (ACCOUNTS_DB) und dieselben Client-Token (client_tokens).
// Alles läuft über das Hub-Konto (Discord-Login), nichts davon geht ans Spiel oder an Garena.
//
// Mit Token (Header  Authorization: Bearer <Client-Token>):
//   GET  /api/client/social                     → {me:{code,name,avatar}, friends:[…], incoming:[…], outgoing:[…], invites:[…], duels:[…]}
//   POST /api/client/social {op:"presence", state, mode, server, detail, badge}   eigener Status (der Client schickt ihn
//                                                 bei jeder Änderung und sonst etwa jede Minute; online = in den letzten 150 s)
//   POST /api/client/social {op:"add", code}    Anfrage an einen Freundescode; hat der andere schon angefragt → befreundet
//   POST /api/client/social {op:"accept"|"decline"|"remove", code}
//   POST /api/client/social {op:"invite", code, server, mode, note}   Einladung an einen Freund (höchstens 20 je 10 Minuten)
//   POST /api/client/social {op:"invite_done", id}                    Einladung gesehen/erledigt
// Der Freundescode ("ABCD-EFGH") wird beim ersten Aufruf angelegt. Status sehen nur bestätigte Freunde.
import { ensureDuel, duelsOf } from "./duel.js";
import { take } from "../../../chat-api/limit.js";
import { tokenUser } from "../../../chat-api/token.js";
import { cleanLine, cleanName, faces } from "../../../chat-api/people.js";
const ONLINE_MS = 150e3, INVITE_TTL = 30 * 60e3, INVITE_WINDOW = 10 * 60e3, INVITE_MAX = 20, MAX_FRIENDS = 200, MAX_REQ = 100;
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
let schemaOk = null;
const ensure = db => schemaOk || (schemaOk = db.batch(SCHEMA.map(s => db.prepare(s))).catch(e => { schemaOk = null; throw e; }));
const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const err = (m, s = 400) => json({ error: m }, s);
const A = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const newCode = () => { const b = crypto.getRandomValues(new Uint8Array(8)), s = [...b].map(x => A[x % A.length]).join(""); return s.slice(0, 4) + "-" + s.slice(4); };
const normCode = c => { const s = String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, ""); return s.length === 8 ? s.slice(0, 4) + "-" + s.slice(4) : null; };
const str = cleanLine;   // was andere zu sehen bekommen, ist eine Zeile ohne unsichtbare Zeichen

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
  return r && { ...r, name: cleanName(r.name) || "?" };
}
const person = (r, now) => {
  let p = null; try { p = r.presence ? JSON.parse(r.presence) : null; } catch (e) {}
  const online = !!(r.seen && now - r.seen < ONLINE_MS && p && p.state !== "offline");
  const badge = p && p.badge || ""; if (p) delete p.pc;   // welcher PC es ist, geht niemanden etwas an
  return { code: r.code, name: r.name, avatar: r.avatar, online, seen: r.seen || 0, presence: online ? p : null, badge };
};

async function view(db, user) {
  const now = Date.now(), code = await myCode(db, user.id);
  const sel = (where) => db.prepare(`SELECT f.state, f.at, s.code, s.presence, s.seen, u.name, u.avatar FROM client_friends f
      JOIN client_social s ON s.uid = ${where === "a" ? "f.b" : "f.a"} JOIN users u ON u.id = s.uid WHERE f.${where} = ?`).bind(user.id).all();
  const [out, inc] = await Promise.all([sel("a"), sel("b")]);
  const friends = [], outgoing = [], incoming = [];
  for (const r of out.results || []) (r.state === "ok" ? friends : outgoing).push(r);
  for (const r of inc.results || []) if (r.state === "req") incoming.push(r);
  const inv = await db.prepare(`SELECT i.id, i.data, i.at, s.code, u.name FROM client_invites i JOIN client_social s ON s.uid = i.src
      JOIN users u ON u.id = i.src WHERE i.dst = ? AND i.at > ? ORDER BY i.at DESC LIMIT 20`).bind(user.id, now - INVITE_TTL).all();
  await faces(db, [...out.results || [], ...inc.results || [], ...inv.results || []]);
  // 1v1 (duel.js) gleich mit, damit der Client dafür nicht extra fragen muss
  const duels = await ensureDuel(db).then(() => duelsOf(db, user.id, now)).catch(() => []);
  return json({
    me: { code, name: user.name, avatar: user.avatar }, duels,
    friends: friends.map(r => person(r, now)).sort((x, y) => (y.online - x.online) || (y.seen - x.seen)),
    incoming: incoming.map(r => ({ code: r.code, name: r.name, avatar: r.avatar, at: r.at })),
    outgoing: outgoing.map(r => ({ code: r.code, name: r.name, at: r.at })),
    invites: (inv.results || []).map(r => { let d = {}; try { d = JSON.parse(r.data || "{}"); } catch (e) {} return Object.assign({ id: r.id, at: r.at, from: { code: r.code, name: r.name } }, d); })
  });
}

async function op(req, db, user) {
  let b; try { const t = await req.text(); if (t.length > 2000) return err("too_big", 413); b = JSON.parse(t || "{}"); } catch (e) { return err("bad_json"); }
  const now = Date.now(), o = String(b.op || "");
  await myCode(db, user.id);
  if (o === "presence" || o === "offline") {   // dasselbe Konto auf zwei PCs: ein laufendes Match des einen überschreibt der andere nicht
    const r = await db.prepare(`SELECT presence, seen FROM client_social WHERE uid = ?`).bind(user.id).first();
    let p = null; try { p = JSON.parse(r.presence); } catch (e) {}
    if (p && p.pc && p.pc !== user.tid && now - r.seen < 75e3 && (o === "offline" || p.state === "match" && b.state !== "match")) return json({ ok: true });
  }
  if (o === "presence") {
    const state = STATES.has(b.state) ? b.state : "menu";
    const p = { state, mode: str(b.mode, 40), server: str(b.server, 40), detail: str(b.detail, 80), badge: str(b.badge, 24), pc: user.tid };
    await db.prepare(`UPDATE client_social SET presence = ?, seen = ? WHERE uid = ?`).bind(JSON.stringify(p), now, user.id).run();
    return json({ ok: true });
  }
  if (o === "offline") {
    await db.prepare(`UPDATE client_social SET seen = ? WHERE uid = ?`).bind(now - ONLINE_MS - 1, user.id).run();
    return json({ ok: true });
  }
  if (o === "invite_done") {
    await db.prepare(`DELETE FROM client_invites WHERE id = ? AND dst = ?`).bind(Math.floor(+b.id || 0), user.id).run();
    return json({ ok: true });
  }
  const other = await byCode(db, b.code);
  if (!other) return err("unknown_code", 404);
  if (other.uid === user.id) return err("self");
  const rel = (a, c) => db.prepare(`SELECT state FROM client_friends WHERE a = ? AND b = ?`).bind(a, c).first();
  if (o === "add") {
    // blockiert (egal von wem): keine Anfrage. Dem Blockierten wird das nicht verraten, er sieht dieselbe Antwort wie sonst
    const bl = await db.prepare(`SELECT a FROM client_blocks WHERE (a = ? AND b = ?) OR (a = ? AND b = ?)`).bind(user.id, other.uid, other.uid, user.id).all();
    if ((bl.results || []).some(x => x.a === user.id)) return err("you_blocked", 409);
    if ((bl.results || []).length) return json({ ok: true, state: "requested", name: other.name });
    const mine = await rel(user.id, other.uid), theirs = await rel(other.uid, user.id);
    if (mine && mine.state === "ok") return json({ ok: true, state: "friends" });
    const n = await db.prepare(`SELECT COUNT(*) AS n FROM client_friends WHERE a = ?`).bind(user.id).first();
    if ((n && n.n) >= MAX_FRIENDS + MAX_REQ) return err("too_many", 409);
    if (theirs && theirs.state === "req") {  // the other one asked already: friends on both sides
      await db.batch([
        db.prepare(`INSERT OR REPLACE INTO client_friends (a, b, state, at) VALUES (?, ?, 'ok', ?)`).bind(user.id, other.uid, now),
        db.prepare(`UPDATE client_friends SET state = 'ok', at = ? WHERE a = ? AND b = ?`).bind(now, other.uid, user.id)
      ]);
      return json({ ok: true, state: "friends", name: other.name });
    }
    await db.prepare(`INSERT OR IGNORE INTO client_friends (a, b, state, at) VALUES (?, ?, 'req', ?)`).bind(user.id, other.uid, now).run();
    return json({ ok: true, state: "requested", name: other.name });
  }
  if (o === "accept") {
    const theirs = await rel(other.uid, user.id);
    if (!theirs || theirs.state !== "req") return err("no_request", 404);
    await db.batch([
      db.prepare(`UPDATE client_friends SET state = 'ok', at = ? WHERE a = ? AND b = ?`).bind(now, other.uid, user.id),
      db.prepare(`INSERT OR REPLACE INTO client_friends (a, b, state, at) VALUES (?, ?, 'ok', ?)`).bind(user.id, other.uid, now)
    ]);
    return json({ ok: true, state: "friends" });
  }
  if (o === "decline" || o === "remove") {
    await db.batch([
      db.prepare(`DELETE FROM client_friends WHERE a = ? AND b = ?`).bind(user.id, other.uid),
      db.prepare(`DELETE FROM client_friends WHERE a = ? AND b = ?`).bind(other.uid, user.id)
    ]);
    return json({ ok: true });
  }
  if (o === "invite") {
    const mine = await rel(user.id, other.uid);
    if (!mine || mine.state !== "ok") return err("not_friends", 403);
    const t = await take(db, user.id, "invite", INVITE_MAX, INVITE_WINDOW); if (!t) return err("slow_down", 429);
    const data = { server: str(b.server, 40), mode: str(b.mode, 40), note: str(b.note, 120) };
    await t.run(() => db.batch([
      db.prepare(`DELETE FROM client_invites WHERE at < ?`).bind(now - INVITE_TTL),
      db.prepare(`INSERT INTO client_invites (src, dst, data, at) VALUES (?, ?, ?, ?)`).bind(user.id, other.uid, JSON.stringify(data), now)
    ]));
    return json({ ok: true });
  }
  return err("bad_op");
}

export async function onRequest(ctx) {
  const { request: req, env } = ctx, db = env.ACCOUNTS_DB;
  if (!db) return err("off", 503);
  try {
    await ensure(db);
    const user = await tokenUser(req, db);
    if (!user) return err("token", 401);
    if (req.method === "GET") return view(db, user);
    if (req.method === "POST") return op(req, db, user);
    return err("method", 405);
  } catch (e) {
    return err("server", 500);
  }
}
