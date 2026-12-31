// Clubszenen, Kurzprüfungen und Clubübung für den HFH Client (31.12.2026, Ideen H38, H34, H39; Emder: „alle vier bauen“).
//
//   GET  /api/client/scenes?region=gl|jp&game_uid=…&club=…   → {scenes:[…], exercise:{…}, topic, topics, admin}
//        ohne game_uid/club nur die Kurzprüfungen (für alle Angemeldeten)
//   POST {op:"add", region, game_uid, club, kind:"club"|"check", topic, title, body, options:[…], solution, why, plan}
//   POST {op:"answer", id, pick, region, game_uid, club}     genau einmal; erst danach sieht man Verteilung und Auflösung
//   POST {op:"delete"|"flag", id, region, game_uid, club}    löschen: Verfasser oder Emder; drei Meldungen verstecken
//   POST {op:"topic", region, game_uid, club, topic}         freiwillig: wo es bei mir diese Woche hakt ("" = zurückziehen)
//
// Regeln: Szenen eines Clubs sieht nur, wer sich mit derselben Club-Nummer und einem eigenen Spielkonto meldet. Keine Namen, keine
// Konto-IDs, keine Aufzeichnungen und keine Kontodaten in den Antworten. Antworten anderer sieht man nur als Zahlen. Kurzprüfungen
// legt nur Emder an; "nicht erkennbar" ist immer wählbar (pick = Zahl der Antworten), es gibt keine Punkte dafür.
// Die Clubübung nennt nur das häufigste Thema und nur, wenn genug Leute etwas gemeldet haben: niemand ist daraus erkennbar.
import { json, err, userOf, ensurePeople, line, lines, clean, hasLink, HIDE_AT } from "../../../chat-api/people.js";
import { readJson, badBody } from "../../../chat-api/body.js";
import { ccWeek } from "./board.js";
import { take } from "../../../chat-api/limit.js";
import { tables } from "../../../chat-api/once.js";

export const TOPICS = ["receive", "serve", "set", "spike", "block", "dig", "subs", "rotation"];
export const MIN_PEOPLE = 5, MIN_SAME = 3, KEEP = 40;
const REGIONS = ["gl", "jp"], PLAN = /^HFHPLAN1\.[A-Za-z0-9_-]{1,3000}$/;
export const ensureScenes = tables([
  `CREATE TABLE IF NOT EXISTS client_scenes (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, region TEXT NOT NULL, club TEXT NOT NULL, uid TEXT NOT NULL, topic TEXT NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL, options TEXT NOT NULL, solution INTEGER NOT NULL, why TEXT NOT NULL, plan TEXT NOT NULL, created INTEGER, hidden INTEGER NOT NULL DEFAULT 0)`,
  `CREATE INDEX IF NOT EXISTS client_scenes_club ON client_scenes(kind, region, club, id)`,
  `CREATE TABLE IF NOT EXISTS client_scene_answers (scene INTEGER NOT NULL, uid TEXT NOT NULL, pick INTEGER NOT NULL, at INTEGER, PRIMARY KEY (scene, uid))`,
  `CREATE TABLE IF NOT EXISTS client_scene_flags (scene INTEGER NOT NULL, uid TEXT NOT NULL, at INTEGER, PRIMARY KEY (scene, uid))`,
  `CREATE TABLE IF NOT EXISTS client_club_topics (region TEXT NOT NULL, club TEXT NOT NULL, week TEXT NOT NULL, uid TEXT NOT NULL, topic TEXT NOT NULL, PRIMARY KEY (region, week, uid))`,
  `CREATE TABLE IF NOT EXISTS client_profiles (region TEXT NOT NULL, game_uid TEXT NOT NULL, uid TEXT NOT NULL, name TEXT, cos TEXT, updated INTEGER, seen INTEGER, PRIMARY KEY (region, game_uid))`
]);

/** Das häufigste Thema der Woche, oder wie viele noch fehlen. rows = [{topic, n}] */
export function exercise(rows) {
  const people = rows.reduce((a, r) => a + r.n, 0), top = [...rows].sort((a, b) => b.n - a.n || TOPICS.indexOf(a.topic) - TOPICS.indexOf(b.topic))[0];
  if (people < MIN_PEOPLE || !top || top.n < MIN_SAME) return { topic: null, need: Math.max(0, MIN_PEOPLE - people), min: MIN_PEOPLE };
  return { topic: top.topic, people, same: top.n, min: MIN_PEOPLE };
}

/** Der Club der Anfrage, wenn das Spielkonto diesem Hub-Konto gehört. null = keiner angegeben, false = passt nicht. */
async function clubOf(db, u, region, game_uid, club) {
  if (!game_uid && !club) return null;
  if (!REGIONS.includes(region) || !/^\d{1,20}$/.test(game_uid) || !/^[1-9]\d{0,19}$/.test(club)) return false;
  return await db.prepare(`SELECT 1 AS x FROM client_profiles WHERE region = ? AND game_uid = ? AND uid = ?`).bind(region, game_uid, u.id).first() ? { region, club } : false;
}
const COLS = `s.id, s.kind, s.uid, s.topic, s.title, s.body, s.options, s.solution, s.why, s.plan, s.created`;
async function view(db, u, c, now) {
  const where = `s.hidden = 0 AND (s.kind = 'check'${c ? ` OR (s.kind = 'club' AND s.region = ?1 AND s.club = ?2)` : ""})`;
  const q = db.prepare(`SELECT ${COLS} FROM client_scenes s WHERE ${where} ORDER BY s.id DESC LIMIT ${KEEP}`);
  const list = (await (c ? q.bind(c.region, c.club) : q).all()).results || [], ids = JSON.stringify(list.map(s => s.id));
  const got = (await db.prepare(`SELECT scene, pick, COUNT(*) AS n, MAX(uid = ?2) AS mine FROM client_scene_answers WHERE scene IN (SELECT value FROM json_each(?1)) GROUP BY scene, pick`).bind(ids, u.id).all()).results || [];
  const out = { scenes: [], topics: TOPICS, admin: !!u.admin, club: !!c };
  for (const s of list) {
    const options = JSON.parse(s.options), rows = got.filter(g => g.scene === s.id), mine = rows.find(g => g.mine), own = s.uid === u.id;
    const x = { id: s.id, kind: s.kind, topic: s.topic, title: s.title, body: s.body, options, plan: s.plan, created: s.created, own, mine: mine ? mine.pick : null };
    if (mine || own) {   // vorher weder Verteilung noch Auflösung
      x.counts = Array.from({ length: options.length + (s.kind === "check" ? 1 : 0) }, (_, i) => (rows.find(g => g.pick === i) || {}).n || 0);
      x.solution = s.solution; x.why = s.why;
    }
    out.scenes.push(x);
  }
  if (c) {
    const week = ccWeek(now, c.region);
    const [t, m] = await db.batch([db.prepare(`SELECT topic, COUNT(*) AS n FROM client_club_topics WHERE region = ? AND club = ? AND week = ? GROUP BY topic`).bind(c.region, c.club, week),
      db.prepare(`SELECT topic FROM client_club_topics WHERE region = ? AND week = ? AND uid = ?`).bind(c.region, week, u.id)]);
    out.exercise = exercise(t.results || []); out.topic = (m.results[0] || {}).topic || "";
  }
  return json(out);
}

const text = (v, max, rows) => rows ? lines(clean(String(v == null ? "" : v), max), rows).replace(/</g, "‹").replace(/>/g, "›") : line(v, max);
async function add(db, u, b, c, now) {
  const kind = b.kind === "check" ? "check" : "club";
  if (kind === "check" && !u.admin) return err("forbidden", 403);
  if (kind === "club" && !c) return err("no_club", 409);
  if (u.ban) return err("banned", 403);
  const topic = String(b.topic || ""); if (!TOPICS.includes(topic)) return err("bad_topic");
  const title = text(b.title, 80), body = text(b.body, 600, 8), why = text(b.why, 600, 8), plan = String(b.plan || "");
  const options = (Array.isArray(b.options) ? b.options : []).slice(0, 5).map(o => text(o, 80));
  if (!title || options.length < 2 || options.length > 4 || options.some(o => !o)) return err("bad_scene");
  if ([title, body, why, ...options].some(hasLink)) return err("no_links");
  const solution = Number.isInteger(b.solution) && b.solution >= 0 && b.solution < options.length ? b.solution : -1;
  if (plan && !PLAN.test(plan)) return err("bad_plan");
  const t = await take(db, u.id, "p-scene", 10, 864e5); if (!t) return err("limit", 429);
  await t.run(() => db.prepare(`INSERT INTO client_scenes (kind, region, club, uid, topic, title, body, options, solution, why, plan, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(kind, kind === "check" ? "" : c.region, kind === "check" ? "" : c.club, u.id, topic, title, body, JSON.stringify(options), solution, why, plan, now).run());
  return view(db, u, c, now);
}
/** Die Szene, wenn der Fragende sie sehen darf. */
async function seen(db, id, c) {
  const s = await db.prepare(`SELECT id, kind, region, club, uid, options FROM client_scenes WHERE id = ? AND hidden = 0`).bind(Number(id) || 0).first();
  return s && (s.kind === "check" || (c && s.region === c.region && s.club === c.club)) ? s : null;
}

export async function onRequest({ request: req, env }) {
  const db = env.ACCOUNTS_DB, q = new URL(req.url).searchParams, now = Date.now(); if (!db || env.SCENES_OFF === "1") return err("off", 503);
  try {
    await ensurePeople(db); await ensureScenes(db);
    const u = await userOf(req, env); if (!u) return err("token", 401);
    if (req.method === "GET") {
      const c = await clubOf(db, u, String(q.get("region") || ""), String(q.get("game_uid") || ""), String(q.get("club") || ""));
      if (c === false) return err("no_profile", 409);
      return await view(db, u, c, now);
    }
    if (req.method !== "POST") return err("method", 405);
    let b; try { b = await readJson(req, 9000); } catch (e) { return badBody(e); }
    const c = await clubOf(db, u, String(b.region || ""), String(b.game_uid || ""), String(b.club || ""));
    if (c === false) return err("no_profile", 409);
    if (b.op === "add") return await add(db, u, b, c, now);
    if (b.op === "topic") {
      if (!c) return err("no_club", 409);
      const week = ccWeek(now, c.region), topic = String(b.topic || "");
      if (topic && !TOPICS.includes(topic)) return err("bad_topic");
      if (!await take(db, u.id, "p-topic", 20, 864e5)) return err("limit", 429);
      if (!topic) await db.prepare(`DELETE FROM client_club_topics WHERE region = ? AND week = ? AND uid = ?`).bind(c.region, week, u.id).run();
      else await db.prepare(`INSERT INTO client_club_topics (region, club, week, uid, topic) VALUES (?, ?, ?, ?, ?) ON CONFLICT(region, week, uid) DO UPDATE SET club = excluded.club, topic = excluded.topic`)
        .bind(c.region, c.club, week, u.id, topic).run();
      return await view(db, u, c, now);
    }
    const s = await seen(db, b.id, c); if (!s) return err("not_found", 404);
    if (b.op === "answer") {
      const max = JSON.parse(s.options).length - (s.kind === "check" ? 0 : 1);
      if (!Number.isInteger(b.pick) || b.pick < 0 || b.pick > max) return err("bad_pick");
      if (s.uid === u.id) return err("own", 409);
      if (!await take(db, u.id, "p-answer", 100, 864e5)) return err("limit", 429);
      await db.prepare(`INSERT OR IGNORE INTO client_scene_answers (scene, uid, pick, at) VALUES (?, ?, ?, ?)`).bind(s.id, u.id, b.pick, now).run();
      return await view(db, u, c, now);
    }
    if (b.op === "delete") {
      if (s.uid !== u.id && !u.admin) return err("forbidden", 403);
      await db.batch([`DELETE FROM client_scene_answers WHERE scene = ?`, `DELETE FROM client_scene_flags WHERE scene = ?`, `DELETE FROM client_scenes WHERE id = ?`].map(x => db.prepare(x).bind(s.id)));
      return await view(db, u, c, now);
    }
    if (b.op === "flag") {
      if (!await take(db, u.id, "p-flag", 20, 864e5)) return err("limit", 429);
      await db.batch([db.prepare(`INSERT OR IGNORE INTO client_scene_flags (scene, uid, at) VALUES (?, ?, ?)`).bind(s.id, u.id, now),
        db.prepare(`UPDATE client_scenes SET hidden = 1 WHERE id = ?1 AND (SELECT COUNT(*) FROM client_scene_flags WHERE scene = ?1) >= ?2`).bind(s.id, HIDE_AT)]);
      return await view(db, u, c, now);
    }
    return err("bad_op");
  } catch (e) { console.log("scenes:", String(e && e.message || e).slice(0, 200)); return err("server", 500); }
}
