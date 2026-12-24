// Community "Austausch" (17.12.2026): Teams teilen, um Hilfe fragen, Verbesserungen schicken, Kommentare (auch unter Videos).
// Lesen darf jeder, schreiben nur mit Hub-Konto (Discord-Login, Cookie aus /api/acct) und nur von dieser Seite.
//
//   GET    /api/com/posts?mode=cc|peak&kind=team|help&mine=1&before=<zeit>  → {posts:[…], me}
//   POST   /api/com/posts {kind, mode, ver, title, body, heads, team, snap}     → {id}
//          heads = kleine Übersicht fürs Anzeigen (Köpfe, Coach, Wechsel als Text), team = Team wie im Simulator,
//          snap = ganzes Konto (Inventar) als gzip, base64. Nur damit können Helfer alles umbauen.
//   GET    /api/com/posts/<id>               → {post, comments, sugs, me}
//   GET    /api/com/posts/<id>/snap          → gzip (Konto des Fragenden)
//   POST   /api/com/posts/<id>/comments {body}
//   POST   /api/com/posts/<id>/sugs {body, heads, team}     Verbesserungsvorschlag (Team mit Wechseln)
//   POST   /api/com/posts/<id>/solved {on}                  nur der Fragende
//   GET    /api/com/sugs/<nr>                → {sug, post}  (ein Vorschlag samt Team)
//   GET    /api/com/comments?target=v:<video>  → {comments, me}      POST /api/com/comments {target, body}
//   GET    /api/com/counts?targets=v:a,v:b   → {counts:{…}}
//   DELETE /api/com/posts/<id> | /api/com/comments/<nr> | /api/com/sugs/<nr>    eigener Beitrag, eigener Thread oder Emder
//   POST   /api/com/report {target:"p:<id>"|"c:<nr>"|"s:<nr>", reason?, note?}   ab 3 Meldungen ausgeblendet, bis Emder entscheidet
//          reason = spam|abuse|copyright|personal|illegal|other (17.12.2026, Seite /legal/#report), note = Freitext bis 500 Zeichen
//   GET    /api/com/face/<Nummer>            → das Discord-Bild des Verfassers. `avatar` in den Antworten ist diese Nummer: Die Adresse bei Discord
//          enthält die Discord-ID, und lesen darf hier jeder
//   GET    /api/com/reports                  → {items:[{target, n, last, hidden, reasons:{…}, notes:[…], preview, post}]}   nur Emder
//   POST   /api/com/hide {target, on}                                nur Emder
//   GET    /api/com/inbox                    → {n, items}  neue Vorschläge und Kommentare zu den eigenen Beiträgen
//   POST   /api/com/inbox/seen
// Speicher: D1 ACCOUNTS_DB (Tabellen legt die Datei selbst an). Ohne ACCOUNTS_DB: 503 {error:"off"}.
import { take } from "../../../chat-api/limit.js";
import { hasRoom } from "../../../chat-api/room.js";
import { clean, cleanName, faces, faceOf } from "../../../chat-api/people.js";

const COOKIE = "hfh_s";
const ADMIN_H = ["7f9e6da2a01dbb2eb6e7eca5e51286cf4d4e91d56a447221302d1d2f04c0d720"];
const MAX = { title: 80, body: 1500, comment: 800, team: 220 * 1024, heads: 8 * 1024, snap: 1.5 * 1024 * 1024 };
const PER_DAY = { post: 10, comment: 80, sug: 30, report: 30 };
const HIDE_AT = 3, PAGE = 30;
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS com_posts (id TEXT PRIMARY KEY, uid TEXT NOT NULL, uname TEXT, avatar TEXT, created INTEGER, kind TEXT, mode TEXT, ver TEXT,
     title TEXT, body TEXT, heads TEXT, team TEXT, snap BLOB, n_com INTEGER NOT NULL DEFAULT 0, n_sug INTEGER NOT NULL DEFAULT 0, hidden INTEGER NOT NULL DEFAULT 0, solved INTEGER NOT NULL DEFAULT 0)`,
  `CREATE INDEX IF NOT EXISTS com_posts_t ON com_posts (created)`,
  `CREATE INDEX IF NOT EXISTS com_posts_u ON com_posts (uid)`,
  `CREATE TABLE IF NOT EXISTS com_comments (id INTEGER PRIMARY KEY AUTOINCREMENT, target TEXT NOT NULL, uid TEXT NOT NULL, uname TEXT, avatar TEXT, created INTEGER, body TEXT, hidden INTEGER NOT NULL DEFAULT 0)`,
  `CREATE INDEX IF NOT EXISTS com_comments_t ON com_comments (target, id)`,
  `CREATE TABLE IF NOT EXISTS com_sugs (id INTEGER PRIMARY KEY AUTOINCREMENT, post TEXT NOT NULL, uid TEXT NOT NULL, uname TEXT, avatar TEXT, created INTEGER, body TEXT, heads TEXT, team TEXT, seen INTEGER NOT NULL DEFAULT 0, hidden INTEGER NOT NULL DEFAULT 0)`,
  `CREATE INDEX IF NOT EXISTS com_sugs_p ON com_sugs (post, id)`,
  `CREATE TABLE IF NOT EXISTS com_reports (target TEXT NOT NULL, uid TEXT NOT NULL, created INTEGER, PRIMARY KEY (target, uid))`,
  `CREATE TABLE IF NOT EXISTS com_seen (uid TEXT PRIMARY KEY, t INTEGER)`
];
// Bilder gibt es hier ohne Anmeldung nur von Leuten, von denen gerade etwas zu sehen ist. Wer nur im Chat ist, den zeigt client/people mit Anmeldung
// Unter einem ausgeblendeten Beitrag sieht auch niemand mehr Vorschläge und Kommentare
const SEEN_HERE = `SELECT 1 AS x FROM client_faces f WHERE f.id = ? AND (EXISTS (SELECT 1 FROM com_posts WHERE uid = f.uid AND hidden = 0)
  OR EXISTS (SELECT 1 FROM com_sugs s JOIN com_posts p ON p.id = s.post AND p.hidden = 0 WHERE s.uid = f.uid AND s.hidden = 0)
  OR EXISTS (SELECT 1 FROM com_comments c LEFT JOIN com_posts p ON c.target = 'p:' || p.id WHERE c.uid = f.uid AND c.hidden = 0 AND (c.target NOT LIKE 'p:%' OR p.hidden = 0)))`;
// Spalten, die nach dem ersten Anlegen dazukamen, einzeln: gibt es sie schon, meldet ALTER "duplicate column", das ist in Ordnung.
// com_reports.done: 0 = offen, 1 = entschieden, 2 = entschieden und danach von derselben Person noch einmal gemeldet
const LATER = [`ALTER TABLE com_reports ADD COLUMN reason TEXT`, `ALTER TABLE com_reports ADD COLUMN note TEXT`, `ALTER TABLE com_reports ADD COLUMN done INTEGER NOT NULL DEFAULT 0`];
let schemaOk = null;
const ensure = db => schemaOk || (schemaOk = db.batch(SCHEMA.map(s => db.prepare(s)))
  .then(() => Promise.all(LATER.map(q => db.prepare(q).run().catch(e => { if (!/duplicate column/i.test(String(e && e.message))) throw e; }))))
  .catch(e => { schemaOk = null; throw e; }));
const json = (d, s = 200, h = {}) => new Response(JSON.stringify(d), { status: s, headers: Object.assign({ "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }, h) });
const err = (m, s = 400) => json({ error: m }, s);
async function sha256(s) { const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, "0")).join(""); }
function newId() { const A = "abcdefghijkmnpqrstuvwxyz23456789", b = crypto.getRandomValues(new Uint8Array(8)); return [...b].map(x => A[x % A.length]).join(""); }
const PID = /^[a-z2-9]{8}$/, VID = /^v:[a-z0-9][a-z0-9_-]{0,60}$/;
const cookies = req => Object.fromEntries((req.headers.get("cookie") || "").split(/;\s*/).filter(Boolean).map(c => { const i = c.indexOf("="); return [c.slice(0, i), c.slice(i + 1)]; }));
const line = (s, n) => clean(s, n).replace(/\s+/g, " ");

async function userOf(req, env) {
  const tok = cookies(req)[COOKIE]; if (!tok || tok.length > 100) return null;
  const row = await env.ACCOUNTS_DB.prepare(`SELECT u.id, u.name, u.avatar, s.expires FROM sessions s JOIN users u ON u.id = s.uid WHERE s.th = ?`).bind(await sha256(tok)).first().catch(() => null);
  if (!row || row.expires < Date.now()) return null;
  const extra = String(env.COM_ADMINS || env.CAP_ADMINS || "").split(/[\s,]+/).filter(Boolean);
  row.admin = extra.includes(row.id) || ADMIN_H.includes(await sha256(row.id));
  return row;
}
const meOf = u => (u ? { name: u.name, avatar: u.avatar || "", admin: !!u.admin } : null);
async function readJson(req, max) {
  if (+(req.headers.get("content-length") || 0) > max) throw new Error("too_big");
  const t = await req.text(); if (t.length > max) throw new Error("too_big");
  return JSON.parse(t || "{}");
}
const rate = (db, uid, k) => take(db, uid, "com-" + k, PER_DAY[k]);
// Übersicht fürs Anzeigen: nur bekannte Felder, Zahlen und kurze Texte (wird auf der Seite trotzdem immer maskiert)
function headsOf(h) {
  if (!h || typeof h !== "object") return null;
  const pl = x => (x && typeof x === "object" && +x.i > 0 ? { i: Math.floor(+x.i), n: line(x.n, 40), p: line(x.p, 4), r: line(x.r, 4), s: Math.max(0, Math.min(6, Math.floor(+x.s) || 0)) } : null);
  const o = {
    court: (Array.isArray(h.court) ? h.court : []).slice(0, 6).map(pl).filter(Boolean),
    libero: pl(h.libero), bench: (Array.isArray(h.bench) ? h.bench : []).slice(0, 8).map(pl).filter(Boolean),
    coach: h.coach && typeof h.coach === "object" ? { i: Math.floor(+h.coach.i) || 0, n: line(h.coach.n, 40) } : null,
    notes: (Array.isArray(h.notes) ? h.notes : []).slice(0, 14).map(x => line(x, 140)).filter(Boolean),
    score: line(h.score, 40), name: line(h.name, 40)
  };
  const s = JSON.stringify(o); return s.length > MAX.heads ? null : s;
}
const teamOf = t => { if (!t || typeof t !== "object" || Array.isArray(t)) return null; const s = JSON.stringify(t); return s.length > MAX.team ? null : s; };
const parse = s => { try { return s ? JSON.parse(s) : null; } catch (e) { return null; } };
const postRow = (r, u, full) => ({
  id: r.id, kind: r.kind, mode: r.mode, ver: r.ver, title: r.title, body: full ? r.body : String(r.body || "").slice(0, 280), heads: parse(r.heads),
  name: r.name, avatar: r.avatar || "", created: r.created, comments: r.n_com, sugs: r.n_sug, snap: !!r.has_snap, solved: !!r.solved, hidden: !!r.hidden,
  mine: !!(u && u.id === r.uid), ...(full ? { team: parse(r.team) } : {})
});
const comRow = (r, u, owner) => ({ id: r.id, name: r.name, avatar: r.avatar || "", created: r.created, body: r.body, hidden: !!r.hidden, mine: !!(u && u.id === r.uid), can: !!(u && (u.id === r.uid || u.admin || owner)) });
// Name und Bild der Verfasser, wie andere sie sehen dürfen (vor postRow und comRow)
const shown = (env, ...lists) => faces(env.ACCOUNTS_DB, lists.flat().map(r => Object.assign(r, { name: r.uname })));
const POST_COLS = `id, uid, uname, avatar, created, kind, mode, ver, title, body, heads, n_com, n_sug, hidden, solved, (snap IS NOT NULL) AS has_snap`;

async function listPosts(env, url, u) {
  const q = url.searchParams, w = [], b = [];
  if (q.get("mode") === "cc" || q.get("mode") === "peak") { w.push("mode = ?"); b.push(q.get("mode")); }
  if (q.get("kind") === "team" || q.get("kind") === "help") { w.push("kind = ?"); b.push(q.get("kind")); }
  if (q.get("mine")) { if (!u) return json({ posts: [], me: null }); w.push("uid = ?"); b.push(u.id); }
  else if (!(u && u.admin)) { w.push(u ? "(hidden = 0 OR uid = ?)" : "hidden = 0"); if (u) b.push(u.id); }
  const before = +q.get("before") || 0; if (before) { w.push("created < ?"); b.push(before); }
  const rs = await env.ACCOUNTS_DB.prepare(`SELECT ${POST_COLS} FROM com_posts ${w.length ? "WHERE " + w.join(" AND ") : ""} ORDER BY created DESC LIMIT ${PAGE + 1}`).bind(...b).all();
  const rows = rs.results || [], page = await shown(env, rows.slice(0, PAGE));
  return json({ posts: page.map(r => postRow(r, u, false)), more: rows.length > PAGE, me: meOf(u) });
}
async function createPost(req, env, u) {
  let body; try { body = await readJson(req, MAX.team + MAX.snap * 1.4 + 20000); } catch (e) { return err(e.message === "too_big" ? "too_big" : "bad_json", e.message === "too_big" ? 413 : 400); }
  const kind = body.kind === "help" ? "help" : "team", mode = body.mode === "peak" ? "peak" : "cc", ver = body.ver === "jp" ? "jp" : "gl";
  const title = line(body.title, MAX.title), text = clean(body.body, MAX.body);
  if (title.length < 3) return err("title");
  const team = teamOf(body.team), heads = headsOf(body.heads); if (!team || !heads) return err("bad_team");
  let snap = null;
  if (body.snap) {
    if (typeof body.snap !== "string" || !/^[A-Za-z0-9+/=]+$/.test(body.snap) || body.snap.length > MAX.snap * 1.4) return err("bad_snap");
    const bin = atob(body.snap); if (bin.length > MAX.snap || bin.charCodeAt(0) !== 0x1f || bin.charCodeAt(1) !== 0x8b) return err("bad_snap");
    snap = Uint8Array.from(bin, c => c.charCodeAt(0));
  }
  const db = env.ACCOUNTS_DB;
  if (snap && !await hasRoom(db, env, snap.length)) return err("full", 507);
  const t = await rate(db, u.id, "post"); if (!t) return err("limit", 429);
  return t.run(async () => {
    for (let i = 0; i < 5; i++) {
      const id = newId();
      const res = await db.prepare(`INSERT OR IGNORE INTO com_posts (id, uid, uname, avatar, created, kind, mode, ver, title, body, heads, team, snap) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .bind(id, u.id, u.name || "?", u.avatar || "", Date.now(), kind, mode, ver, title, text, heads, team, snap).run();
      if (res.meta && res.meta.changes === 1) return json({ id });
    }
    await t.back(); return err("busy", 503);
  });
}
async function getPost(env, id, u) {
  const db = env.ACCOUNTS_DB;
  const r = await db.prepare(`SELECT ${POST_COLS}, team FROM com_posts WHERE id = ?`).bind(id).first();
  if (!r || (r.hidden && !(u && (u.admin || u.id === r.uid)))) return err("not_found", 404);
  const owner = !!(u && u.id === r.uid), adm = !!(u && u.admin);
  const [cs, ss] = await Promise.all([
    db.prepare(`SELECT * FROM com_comments WHERE target = ? ORDER BY id LIMIT 300`).bind("p:" + id).all(),
    db.prepare(`SELECT id, uid, uname, avatar, created, body, heads, seen, hidden FROM com_sugs WHERE post = ? ORDER BY id LIMIT 100`).bind(id).all()
  ]);
  const vis = x => !x.hidden || adm || (u && u.id === x.uid), cl = (cs.results || []).filter(vis), sl = (ss.results || []).filter(vis);
  await shown(env, r, cl, sl);
  return json({
    post: postRow(r, u, true),
    comments: cl.map(x => comRow(x, u, owner)),
    sugs: sl.map(x => Object.assign(comRow(x, u, owner), { heads: parse(x.heads), fresh: owner && !x.seen })),
    me: meOf(u)
  });
}
async function getSnap(env, id) {
  const r = await env.ACCOUNTS_DB.prepare(`SELECT snap, hidden FROM com_posts WHERE id = ?`).bind(id).first();
  if (!r || !r.snap || r.hidden) return err("not_found", 404);
  return new Response(new Uint8Array(r.snap), { headers: { "content-type": "application/gzip", "cache-control": "private, max-age=600" } });
}
async function getSug(env, n, u) {
  const db = env.ACCOUNTS_DB;
  const s = await db.prepare(`SELECT * FROM com_sugs WHERE id = ?`).bind(n).first(); if (!s) return err("not_found", 404);
  const p = await db.prepare(`SELECT ${POST_COLS} FROM com_posts WHERE id = ?`).bind(s.post).first(); if (!p) return err("not_found", 404);
  const owner = !!(u && u.id === p.uid);
  if ((s.hidden || p.hidden) && !(u && (u.admin || owner || u.id === s.uid))) return err("not_found", 404);
  if (owner && !s.seen) await db.prepare(`UPDATE com_sugs SET seen = 1 WHERE id = ?`).bind(n).run();
  await shown(env, s, p);
  return json({ sug: Object.assign(comRow(s, u, owner), { heads: parse(s.heads), team: parse(s.team) }), post: postRow(p, u, false) });
}
async function addComment(req, env, u, target) {
  let body; try { body = await readJson(req, 8000); } catch (e) { return err("bad_json"); }
  target = target || String(body.target || "");
  const db = env.ACCOUNTS_DB; let pid = null;
  if (/^p:/.test(target)) { pid = target.slice(2); if (!PID.test(pid) || !(await db.prepare(`SELECT 1 AS x FROM com_posts WHERE id = ?`).bind(pid).first())) return err("not_found", 404); }
  else if (!VID.test(target)) return err("bad_target");
  const text = clean(body.body, MAX.comment); if (text.length < 2) return err("empty");
  const t = await rate(db, u.id, "comment"); if (!t) return err("limit", 429);
  const now = Date.now();
  const [res] = await t.run(() => db.batch([
    db.prepare(`INSERT INTO com_comments (target, uid, uname, avatar, created, body) VALUES (?, ?, ?, ?, ?, ?)`).bind(target, u.id, u.name || "?", u.avatar || "", now, text),
    ...(pid ? [db.prepare(`UPDATE com_posts SET n_com = n_com + 1 WHERE id = ?`).bind(pid)] : [])
  ]));
  return json({ comment: { id: res.meta.last_row_id, name: u.name, avatar: u.avatar || "", created: now, body: text, hidden: false, mine: true, can: true } });
}
async function listComments(env, url, u) {
  const target = String(url.searchParams.get("target") || ""); if (!VID.test(target)) return err("bad_target");
  const rs = await env.ACCOUNTS_DB.prepare(`SELECT * FROM com_comments WHERE target = ? ORDER BY id LIMIT 300`).bind(target).all();
  const adm = !!(u && u.admin);
  const rows = await shown(env, (rs.results || []).filter(x => !x.hidden || adm || (u && u.id === x.uid)));
  return json({ comments: rows.map(x => comRow(x, u, false)), me: meOf(u) });
}
async function counts(env, url) {
  const ts = String(url.searchParams.get("targets") || "").split(",").filter(t => VID.test(t)).slice(0, 80); if (!ts.length) return json({ counts: {} });
  const rs = await env.ACCOUNTS_DB.prepare(`SELECT target, COUNT(*) AS n FROM com_comments WHERE hidden = 0 AND target IN (${ts.map(() => "?").join(",")}) GROUP BY target`).bind(...ts).all();
  return json({ counts: Object.fromEntries((rs.results || []).map(r => [r.target, r.n])) }, 200, { "cache-control": "public, max-age=60" });
}
async function addSug(req, env, u, id) {
  let body; try { body = await readJson(req, MAX.team + 30000); } catch (e) { return err(e.message === "too_big" ? "too_big" : "bad_json", e.message === "too_big" ? 413 : 400); }
  const db = env.ACCOUNTS_DB;
  const p = await db.prepare(`SELECT uid, hidden FROM com_posts WHERE id = ?`).bind(id).first(); if (!p || p.hidden) return err("not_found", 404);
  const team = teamOf(body.team), heads = headsOf(body.heads); if (!team || !heads) return err("bad_team");
  const t = await rate(db, u.id, "sug"); if (!t) return err("limit", 429);
  const now = Date.now(), own = p.uid === u.id ? 1 : 0;
  const [res] = await t.run(() => db.batch([
    db.prepare(`INSERT INTO com_sugs (post, uid, uname, avatar, created, body, heads, team, seen) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(id, u.id, u.name || "?", u.avatar || "", now, clean(body.body, MAX.comment), heads, team, own),
    db.prepare(`UPDATE com_posts SET n_sug = n_sug + 1 WHERE id = ?`).bind(id)
  ]));
  return json({ id: res.meta.last_row_id });
}
async function del(env, u, what, id) {
  const db = env.ACCOUNTS_DB;
  if (what === "posts") {
    const p = await db.prepare(`SELECT uid FROM com_posts WHERE id = ?`).bind(id).first(); if (!p) return err("not_found", 404);
    if (p.uid !== u.id && !u.admin) return err("forbidden", 403);
    await db.batch([db.prepare(`DELETE FROM com_posts WHERE id = ?`).bind(id), db.prepare(`DELETE FROM com_comments WHERE target = ?`).bind("p:" + id), db.prepare(`DELETE FROM com_sugs WHERE post = ?`).bind(id)]);
    return json({ ok: true });
  }
  const tbl = what === "sugs" ? "com_sugs" : "com_comments";
  const r = await db.prepare(`SELECT * FROM ${tbl} WHERE id = ?`).bind(+id).first(); if (!r) return err("not_found", 404);
  const pid = what === "sugs" ? r.post : /^p:/.test(r.target) ? r.target.slice(2) : null;
  const p = pid ? await db.prepare(`SELECT uid FROM com_posts WHERE id = ?`).bind(pid).first() : null;
  if (r.uid !== u.id && !u.admin && !(p && p.uid === u.id)) return err("forbidden", 403);
  await db.prepare(`DELETE FROM ${tbl} WHERE id = ?`).bind(+id).run();
  if (pid) await db.prepare(`UPDATE com_posts SET ${what === "sugs" ? "n_sug = MAX(0, n_sug - 1)" : "n_com = MAX(0, n_com - 1)"} WHERE id = ?`).bind(pid).run();
  return json({ ok: true });
}
const TGT = /^(p):([a-z2-9]{8})$|^(c|s):(\d{1,12})$/;
async function setHidden(db, target, on) {
  const m = TGT.exec(target); if (!m) return false;
  if (m[1]) await db.prepare(`UPDATE com_posts SET hidden = ? WHERE id = ?`).bind(on, m[2]).run();
  else await db.prepare(`UPDATE ${m[3] === "s" ? "com_sugs" : "com_comments"} SET hidden = ? WHERE id = ?`).bind(on, +m[4]).run();
  return true;
}
async function report(req, env, u) {
  let body; try { body = await readJson(req, 4000); } catch (e) { return err("bad_json"); }
  const target = String(body.target || ""); if (!TGT.test(target)) return err("bad_target");
  const db = env.ACCOUNTS_DB, t = await rate(db, u.id, "report"); if (!t) return err("limit", 429);
  const reason = REASONS.includes(body.reason) ? body.reason : "other", note = clean(body.note, 500);
  await t.run(() => db.prepare(`INSERT INTO com_reports (target, uid, created, reason, note) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(target, uid) DO UPDATE SET reason = excluded.reason, note = excluded.note, created = excluded.created, done = CASE WHEN done = 0 THEN 0 ELSE 2 END`).bind(target, u.id, Date.now(), reason, note || null).run());
  // ausgeblendet wird nur von selbst, wenn genug Leute melden, über deren Meldung noch niemand entschieden hat
  const n = await db.prepare(`SELECT COUNT(*) AS n FROM com_reports WHERE target = ? AND done = 0`).bind(target).first();
  if (u.admin || (n && n.n >= HIDE_AT)) await setHidden(db, target, 1);
  return json({ ok: true });
}
const REASONS = ["spam", "abuse", "copyright", "personal", "illegal", "other"];
// Offene Meldungen für Emder: je Ziel Anzahl, Gründe, Notizen (ohne wer gemeldet hat), Ausschnitt und ob schon ausgeblendet.
async function reportList(env) {
  const db = env.ACCOUNTS_DB;
  const rs = await db.prepare(`SELECT target, uid, created, reason, note FROM com_reports WHERE done != 1 ORDER BY created DESC LIMIT 500`).all();
  const by = new Map();
  for (const r of rs.results || []) {
    let x = by.get(r.target);
    if (!x) by.set(r.target, x = { target: r.target, n: 0, last: r.created, reasons: {}, notes: [] });
    x.n++; x.reasons[r.reason || "other"] = (x.reasons[r.reason || "other"] || 0) + 1;
    if (r.note && x.notes.length < 5) x.notes.push(r.note);
  }
  const items = [...by.values()].slice(0, 100);
  const rows = items.length ? await db.batch(items.map(x => {
    const m = TGT.exec(x.target);
    if (m[1]) return db.prepare(`SELECT id AS post, title AS preview, uname, hidden FROM com_posts WHERE id = ?`).bind(m[2]);
    if (m[3] === "s") return db.prepare(`SELECT post, body AS preview, uname, hidden FROM com_sugs WHERE id = ?`).bind(+m[4]);
    return db.prepare(`SELECT target AS ctarget, body AS preview, uname, hidden FROM com_comments WHERE id = ?`).bind(+m[4]);
  })) : [];
  for (const [i, x] of items.entries()) {
    const row = rows[i].results[0];
    if (!row) { x.gone = true; continue; }
    x.hidden = !!row.hidden; x.name = cleanName(row.uname); x.preview = String(row.preview || "").slice(0, 200);
    x.post = row.post || (row.ctarget && row.ctarget.startsWith("p:") ? row.ctarget.slice(2) : "");
    if (row.ctarget && row.ctarget.startsWith("v:")) x.video = row.ctarget.slice(2);
  }
  return json({ items });
}
async function inbox(env, u, markSeen) {
  const db = env.ACCOUNTS_DB;
  if (markSeen) {
    await db.batch([
      db.prepare(`INSERT INTO com_seen (uid, t) VALUES (?, ?) ON CONFLICT(uid) DO UPDATE SET t = excluded.t`).bind(u.id, Date.now()),
      db.prepare(`UPDATE com_sugs SET seen = 1 WHERE seen = 0 AND post IN (SELECT id FROM com_posts WHERE uid = ?)`).bind(u.id)
    ]);
    return json({ ok: true });
  }
  const seen = await db.prepare(`SELECT t FROM com_seen WHERE uid = ?`).bind(u.id).first(), since = seen ? seen.t : 0;
  const [ss, cs] = await Promise.all([
    db.prepare(`SELECT s.id, s.post, s.uname, s.created, p.title, p.mode FROM com_sugs s JOIN com_posts p ON p.id = s.post WHERE p.uid = ? AND s.seen = 0 AND s.hidden = 0 AND s.uid != ? ORDER BY s.id DESC LIMIT 30`).bind(u.id, u.id).all(),
    db.prepare(`SELECT c.id, c.target, c.uname, c.created, p.id AS post, p.title, p.mode FROM com_comments c JOIN com_posts p ON c.target = 'p:' || p.id WHERE p.uid = ? AND c.created > ? AND c.hidden = 0 AND c.uid != ? ORDER BY c.id DESC LIMIT 30`).bind(u.id, since, u.id).all()
  ]);
  const items = (ss.results || []).map(x => ({ kind: "sug", id: x.id, post: x.post, title: x.title, mode: x.mode, from: cleanName(x.uname), created: x.created }))
    .concat((cs.results || []).map(x => ({ kind: "com", id: x.id, post: x.post, title: x.title, mode: x.mode, from: cleanName(x.uname), created: x.created })))
    .sort((a, b) => b.created - a.created);
  return json({ n: items.length, items });
}

export async function onRequest({ request: req, env, params }) {
  const url = new URL(req.url), seg = (params.path || []).map(String), m = req.method;
  if (!env.ACCOUNTS_DB) return err("off", 503);
  try {
    await ensure(env.ACCOUNTS_DB);
    const u = await userOf(req, env);
    const write = m !== "GET" && m !== "HEAD";
    if (write) {
      if (req.headers.get("origin") !== url.origin) return err("origin", 403);
      if (!u) return err("login", 401);
    }
    const [a, b, c] = seg;
    if (a === "posts" && !b) return m === "GET" ? listPosts(env, url, u) : m === "POST" ? createPost(req, env, u) : err("method", 405);
    if (a === "posts" && PID.test(b || "")) {
      if (!c) return m === "GET" ? getPost(env, b, u) : m === "DELETE" ? del(env, u, "posts", b) : err("method", 405);
      if (c === "snap" && m === "GET") return getSnap(env, b);
      if (c === "comments" && m === "POST") return addComment(req, env, u, "p:" + b);
      if (c === "sugs" && m === "POST") return addSug(req, env, u, b);
      if (c === "solved" && m === "POST") {
        const body = await readJson(req, 500).catch(() => ({}));
        const r = await env.ACCOUNTS_DB.prepare(`UPDATE com_posts SET solved = ? WHERE id = ? AND (uid = ? OR ? = 1)`).bind(body.on ? 1 : 0, b, u.id, u.admin ? 1 : 0).run();
        return r.meta && r.meta.changes ? json({ ok: true }) : err("forbidden", 403);
      }
    }
    if (a === "sugs" && /^\d{1,12}$/.test(b || "")) return m === "GET" ? getSug(env, +b, u) : m === "DELETE" ? del(env, u, "sugs", b) : err("method", 405);
    if (a === "comments" && !b) return m === "GET" ? listComments(env, url, u) : m === "POST" ? addComment(req, env, u, null) : err("method", 405);
    if (a === "comments" && /^\d{1,12}$/.test(b || "") && m === "DELETE") return del(env, u, "comments", b);
    if (a === "counts" && m === "GET") return counts(env, url);
    if (a === "face" && m === "GET") return /^[a-z2-9]{16}$/.test(b || "") && await env.ACCOUNTS_DB.prepare(SEEN_HERE).bind(b).first().catch(() => null) && await faceOf(env.ACCOUNTS_DB, b) || err("not_found", 404);
    if (a === "report" && m === "POST") return report(req, env, u);
    if (a === "reports" && m === "GET") return u && u.admin ? reportList(env) : err("forbidden", 403);
    if (a === "hide" && m === "POST") {
      if (!u.admin) return err("forbidden", 403);
      const body = await readJson(req, 500).catch(() => ({}));
      const target = String(body.target || ""), on = body.on ? 1 : 0, db = env.ACCOUNTS_DB;
      if (!(await setHidden(db, target, on))) return err("bad_target");
      // wieder eingeblendet: die bisherigen Meldungen sind entschieden, erst drei neue Leute blenden den Beitrag wieder aus
      if (!on) await db.prepare(`UPDATE com_reports SET done = 1 WHERE target = ?`).bind(target).run();
      return json({ ok: true });
    }
    if (a === "inbox") {
      if (!u) return m === "GET" ? json({ n: 0, items: [], login: false }) : err("login", 401);
      if (!b && m === "GET") return inbox(env, u, false);
      if (b === "seen" && m === "POST") return inbox(env, u, true);
    }
    return err("not_found", 404);
  } catch (e) {
    return err("server", 500);
  }
}
