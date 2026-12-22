// Bestenlisten aus HFH-Client-Daten (15.12.2026, Seite #me/leaderboard). Eigene Datei neben [[path]].js (Pages nimmt die
// genauere Route zuerst), damit der Client-Dienst selbst unberührt bleibt. Nutzt dieselbe D1 (ACCOUNTS_DB) und dieselben
// Tabellen für Token (client_tokens) und Spieler-Profile (client_profiles, Name + Kosmetik) wie /api/client.
//   GET /api/client/board?kind=cc|peak|mg|peakdef&region=gl|jp|pgl|pjp  → {kind, region, at, rows:[{name, cos, value, extra, at}]} (100 pro Seite, offset ab 0, öffentlich)
//   PUT /api/client/board {kind, region, game_uid, value, extra}  (Header Authorization: Bearer <Client-Token>)
// cc = bester Club-Contest-Score (bleibt, bis ein höherer kommt), peak = aktuelle Peak-Punkte, mg = Match-Guess-Trefferquote in %.
// peakdef = Abwehr-Siegquote in % aus dem Kampfprotokoll (extra "37/52" = gehalten/gesamt, ab 10 Abwehren), aktueller Wert.
// cc zusätzlich je Club-Contest-Woche (Tabelle client_board_week, Grundlage der Wochen-Bestenliste im Discord): PUT darf t = Zeitpunkt des
// Matches in ms mitschicken (höchstens 8 Tage alt). allTimeOnly: true setzt nur den Gesamtwert. GET ?kind=cc&week=YYYY-MM-DD (Montag) oder week=now liefert die Woche.
// Nur für Spieler-IDs, die das Hub-Konto über PUT /api/client/profile eingetragen hat.
import { sessionUid } from "./tests.js";
const REGIONS = new Set(["gl", "jp", "pgl", "pjp"]);
const BOARD = { cc: { max: 1e11, keep: "max" }, peak: { max: 1e7, keep: "last" }, mg: { max: 100, keep: "last" }, peakdef: { max: 100, keep: "last" } };
const PEAKDEF_MIN = 10;
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS client_club_week (region TEXT NOT NULL, week TEXT NOT NULL, game_uid TEXT NOT NULL, uid TEXT NOT NULL, club TEXT NOT NULL, updated INTEGER NOT NULL, PRIMARY KEY(region,week,game_uid))`,
  `CREATE INDEX IF NOT EXISTS client_club_owner ON client_club_week(uid,region,week)`,
  `CREATE TABLE IF NOT EXISTS client_board (kind TEXT NOT NULL, region TEXT NOT NULL, game_uid TEXT NOT NULL, uid TEXT NOT NULL, value REAL, extra TEXT, at INTEGER, PRIMARY KEY (kind, region, game_uid))`,
  `CREATE INDEX IF NOT EXISTS client_board_rank ON client_board(kind, region, value DESC)`,
  `CREATE TABLE IF NOT EXISTS client_board_week (kind TEXT NOT NULL, region TEXT NOT NULL, week TEXT NOT NULL, game_uid TEXT NOT NULL, uid TEXT NOT NULL, value REAL, at INTEGER, PRIMARY KEY (kind, region, week, game_uid))`,
  `CREATE TABLE IF NOT EXISTS client_profiles (region TEXT NOT NULL, game_uid TEXT NOT NULL, uid TEXT NOT NULL, name TEXT, cos TEXT, updated INTEGER, seen INTEGER, PRIMARY KEY (region, game_uid))`
];
// Club-Contest-Woche als Datum ihres Montags. Global wechselt Mo 06:00 UTC; Japan mit 05:00 JST angenommen (= So 20:00 UTC).
export function ccWeek(t, region) {
  const d = new Date(t + (region === "jp" || region === "pjp" ? 4 : -6) * 36e5);
  d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7);
  return d.toISOString().slice(0, 10);
}
let schemaOk = null;
const ensure = db => schemaOk || (schemaOk = db.batch(SCHEMA.map(s => db.prepare(s))).catch(e => { schemaOk = null; throw e; }));
const json = (d, s = 200, h = {}) => new Response(JSON.stringify(d), { status: s, headers: Object.assign({ "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }, h) });
const err = (m, s = 400) => json({ error: m }, s);
async function sha256(s) { const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, "0")).join(""); }
async function tokenUser(req, env) {
  const m = /^Bearer\s+([\w-]{20,100})$/.exec(req.headers.get("authorization") || ""); if (!m) return null;
  try { return await env.ACCOUNTS_DB.prepare(`SELECT uid AS id FROM client_tokens WHERE th = ?`).bind(await sha256(m[1])).first(); } catch (e) { return null; }
}
async function put(req, env) {
  const user = await tokenUser(req, env); if (!user) return err("token", 401);
  let body; try { const t = await req.text(); if (t.length > 2000) return err("too_big", 413); body = JSON.parse(t); } catch (e) { return err("bad_json"); }
  const kind = String(body.kind || ""), region = String(body.region || ""), game_uid = String(body.game_uid ?? ""), value = +body.value, B = BOARD[kind];
  if (!B && kind !== "club") return err("bad_kind");
  if (!REGIONS.has(region)) return err("bad_region");
  if (!/^\d{1,20}$/.test(game_uid)) return err("bad_game_uid");
  if (kind === "club") {
    const db = env.ACCOUNTS_DB, week = ccWeek(Date.now(), region);
    if (body.leave === true) {
      await db.prepare("DELETE FROM client_club_week WHERE region=? AND game_uid=? AND uid=? AND week=?")
        .bind(region,game_uid,user.id,week).run();
      return json({ok:true,week});
    }
    const club = String(body.club || "");
    if (body.join !== true || !/^[1-9]\d{0,19}$/.test(club) || !["gl","jp"].includes(region)) return err("bad_club");
    const result = await db.prepare(`INSERT INTO client_club_week(region,week,game_uid,uid,club,updated)
      SELECT region,?,game_uid,uid,?,? FROM client_profiles WHERE region=? AND game_uid=? AND uid=?
      ON CONFLICT(region,week,game_uid) DO UPDATE SET club=excluded.club,uid=excluded.uid,updated=excluded.updated`)
      .bind(week,club,Date.now(),region,game_uid,user.id).run();
    return result.meta.changes ? json({ok:true,week}) : err("no_profile",409);
  }
  if (!Number.isFinite(value) || value < 0 || value > B.max) return err("bad_value");
  const extra = String(body.extra || "").slice(0, 80), db = env.ACCOUNTS_DB;
  const prof = await db.prepare(`SELECT uid FROM client_profiles WHERE region = ? AND game_uid = ?`).bind(region, game_uid).first();
  if (!prof || prof.uid !== user.id) return err("no_profile", 409);
  if (kind === "peakdef") { const m = /^(\d{1,5})\/(\d{1,5})$/.exec(extra); if (!m || +m[2] < PEAKDEF_MIN || +m[1] > +m[2] || Math.abs(m[1] / m[2] * 100 - value) > 1) return err("bad_extra"); }
  const now = Date.now(), t = body.t === undefined ? now : +body.t;
  if (!Number.isFinite(t) || t > now + 10 * 60e3 || t < now - 8 * 864e5) return err("bad_t");
  const better = `excluded.value > client_board.value`;
  const at = B.keep === "max" ? 'CASE WHEN excluded.value > client_board.value THEN excluded.at ELSE client_board.at END' : 'excluded.at';
  const v = B.keep === "max" ? `CASE WHEN ${better} THEN excluded.value ELSE client_board.value END` : `excluded.value`;
  const x = B.keep === "max" ? `CASE WHEN ${better} THEN excluded.extra ELSE client_board.extra END` : `excluded.extra`;
  await db.prepare(`INSERT INTO client_board (kind, region, game_uid, uid, value, extra, at) VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(kind, region, game_uid) DO UPDATE SET value = ${v}, extra = ${x}, at = ${at}`).bind(kind, region, game_uid, user.id, value, extra, Date.now()).run();
  if (kind === "cc" && body.allTimeOnly !== true) await db.prepare(`INSERT INTO client_board_week (kind, region, week, game_uid, uid, value, at) VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(kind, region, week, game_uid) DO UPDATE SET value = MAX(client_board_week.value, excluded.value), uid = excluded.uid, at = CASE WHEN excluded.value > client_board_week.value THEN excluded.at ELSE client_board_week.at END`).bind(kind, region, ccWeek(t, region), game_uid, user.id, value, now).run();
  return json({ ok: true });
}
async function get(env, url, req) {
  const kind = url.searchParams.get("kind") || "cc", region = url.searchParams.get("region") || "gl";
  if (!BOARD[kind] || !REGIONS.has(region)) return err("bad_board");
  const offset = Number(url.searchParams.get("offset") || 0);
  if (!Number.isSafeInteger(offset) || offset < 0) return err("bad_offset");
  let week = url.searchParams.get("week");
  if (week) {
    if (week === "now") week = ccWeek(Date.now(), region);
    if (kind !== "cc" || !/^\d{4}-\d\d-\d\d$/.test(week)) return err("bad_week");
    const monday = new Date(week + 'T00:00:00Z');
    if (monday.getUTCDay() !== 1 || monday.toISOString().slice(0, 10) !== week) return err("bad_week");
  }
  const clubOnly = url.searchParams.get("scope") === "club";
  let club = null, selected = null, accounts = [];
  if (clubOnly) {
    if (!week || kind !== "cc") return err("bad_week");
    const uid = await sessionUid(req, env.ACCOUNTS_DB);
    if (!uid) return err("login",401);
    const requested = req.headers.get("X-HFH-Account");
    const { results: mine } = await env.ACCOUNTS_DB.prepare(`SELECT c.game_uid, c.week, c.club, p.name, b.value
      FROM client_club_week c
      JOIN client_profiles p ON p.region=c.region AND p.game_uid=c.game_uid AND p.uid=c.uid
      LEFT JOIN client_board_week b ON b.region=c.region AND b.game_uid=c.game_uid AND b.uid=c.uid AND b.week=c.week AND b.kind='cc'
      WHERE c.uid=? AND c.region=? AND c.week BETWEEN date(?, '-364 days') AND ?
      ORDER BY c.week DESC,c.updated DESC,c.game_uid`)
      .bind(uid,region,ccWeek(Date.now(),region),ccWeek(Date.now(),region)).all();
    const own = new Map();
    for (const row of mine) {
      if (!own.has(row.game_uid)) own.set(row.game_uid, {id:row.game_uid,name:row.name,history:[]});
      own.get(row.game_uid).history.push({week:row.week,value:row.value});
    }
    accounts = [...own.values()];
    if (requested && !own.has(requested)) return err("account_unavailable",409);
    selected = requested || mine.find(r => r.week === week)?.game_uid || accounts[0]?.id;
    const membership = mine.find(r => r.game_uid === selected && r.week === week);
    if (!membership) return json({kind,region,week,accounts,selected,joined:false,rows:[],hasMore:false});
    club = membership.club;
  }
  const sort = url.searchParams.get("sort") || "rank";
  const orders = new Map([["rank", "position"], ["low", "value ASC, position"], ["name", "name COLLATE NOCASE, position"]]);
  if (!orders.has(sort)) return err("bad_sort");
  const source = week ? "client_board_week" : "client_board";
  // Rank the whole region first so club membership, sorting and pagination cannot change it.
  const query = `WITH regional AS (
    SELECT b.kind, b.region, b.game_uid, b.value, b.at, p.name, p.cos,
      ${clubOnly ? "b.uid, p.uid AS profile_uid, COUNT(*) OVER () AS region_total," : ""}
      ${week ? "b.week, '' AS extra" : "b.extra"},
      ROW_NUMBER() OVER (ORDER BY b.value DESC, b.at ASC, b.game_uid ASC) AS position
    FROM ${source} b JOIN client_profiles p ON p.region = b.region AND p.game_uid = b.game_uid
    WHERE b.kind = ? AND b.region = ? ${week ? "AND b.week = ?" : ""}
  ), ranked AS (${clubOnly ? `
    SELECT r.*, ROW_NUMBER() OVER (ORDER BY r.position) AS club_rank
    FROM regional r JOIN client_club_week c ON c.region=r.region AND c.game_uid=r.game_uid AND c.week=r.week
      AND c.uid=r.uid AND c.uid=r.profile_uid WHERE c.club = ?` : "SELECT * FROM regional"}
  ), page AS (SELECT * FROM ranked ORDER BY ${orders.get(sort)} LIMIT 101 OFFSET ?)
  SELECT page.*, ${clubOnly ? `(SELECT COUNT(*) FROM ranked) AS total,
    (SELECT club_rank FROM ranked WHERE game_uid=?) AS myrank,
    (SELECT position FROM ranked WHERE game_uid=?) AS regional_rank,
    (SELECT MAX(value) FROM ranked) AS best,` : ""} ${week ? "prev.value" : "NULL"} AS previous FROM page
  ${week ? `LEFT JOIN client_board_week prev ON prev.kind = page.kind AND prev.region = page.region
    AND prev.game_uid = page.game_uid AND prev.week = date(page.week, '-7 days')` : ""}
  ORDER BY ${orders.get(sort).replace("value ASC", "page.value ASC")}`;
  const args = [kind, region, ...(week ? [week] : []), ...(clubOnly ? [club] : []), offset, ...(clubOnly ? [selected,selected] : [])];
  const { results } = await env.ACCOUNTS_DB.prepare(query).bind(...args).all();
  const rows = results.slice(0, 100).map(r => ({
    rank: clubOnly ? r.club_rank : r.position, ...(clubOnly ? {regionRank:r.position} : {}), name: r.name, cos: JSON.parse(r.cos || "{}"), value: r.value,
    extra: r.extra || "", at: r.at, ...(week ? { previous: r.previous } : {})
  }));
  if (clubOnly) {
    rows.forEach((row,i) => { row.mine = results[i].game_uid === selected; });
    return json({kind,region,week,joined:true,account:accounts.find(a => a.id === selected).name,
      standing:{regionRank:results[0]?.regional_rank ?? null,regionTotal:results[0]?.region_total ?? null,
        total:results[0]?.total ?? 0,rank:results[0]?.myrank ?? null,best:results[0]?.best ?? null},
      accounts,selected,at:Date.now(),hasMore:results.length>100,rows});
  }
  return json({ kind, region, ...(week ? { week } : {}), at: Date.now(), hasMore: results.length > 100, rows },
    200, { "cache-control": "public, max-age=60" });
}
export async function onRequest(ctx) {
  const { request: req, env } = ctx, url = new URL(req.url);
  if (!env.ACCOUNTS_DB) return err("off", 503);
  try {
    await ensure(env.ACCOUNTS_DB);
    if (req.method === "GET") return await get(env, url, req);
    if (req.method === "PUT") return await put(req, env);
    return err("method", 405);
  } catch (e) { return err("server", 500); }
}
