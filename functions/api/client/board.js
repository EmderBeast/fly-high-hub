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
  `CREATE TABLE IF NOT EXISTS club_review (region TEXT, week TEXT, game_uid TEXT, uid TEXT, club TEXT, value REAL,
    ref TEXT UNIQUE, details TEXT NOT NULL, PRIMARY KEY(region,week,game_uid))`,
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
// Optional, compact CC summaries. Accept only numeric game configuration and rally statistics.
function reviewFields(body) {
  function check(v) { if (!v) throw Error("invalid review"); }
  function num(v,max,min=0) { check(Number.isSafeInteger(v) && v>=min && v<=max); return v; }
  function list(v,max,fn,min=0) {
    check(Array.isArray(v) && v.length>=min && v.length<=max);
    return v.map(x=>fn(x));
  }
  const card = x=>num(x,99999,1);
  const items = (xs,n) => list(xs,n,card);
  const out = {subs:list(body.subs,64,([after,a,b])=>[num(after,300),card(a),card(b)])};
  const t = body.tactics;
  if (t) {
    const court = list(t.court,6,card,6), bench = items(t.bench,6), libero = num(t.libero,99999);
    const roster = [...court,...(libero?[libero]:[]),...bench];
    check(new Set(roster).size===roster.length && ["off","WS","OP","MB","S"].includes(t.role));
    const gear = list(t.gear,13,([id,lv,mem,mlv,pots,skills])=>[
      card(id),num(lv,999),num(mem,999999),num(mlv,999),
      pots===null ? null : list(pots,6,([conf,level,main=0,rolls=[]])=>[
        num(conf,9999999,1),num(level,99),num(main,99999),list(rolls,6,([k,n])=>[num(k,99999),num(n,99)])]),
      list(skills,4,x=>num(x,99),4)
    ],6);
    check(gear.length===roster.length && gear.every(([id],i)=>id===roster[i]));
    check(out.subs.every(([,a,b])=>roster.includes(a) && roster.includes(b)));
    out.tactics = {court,bench,libero,role:t.role,gear,coach:[num(t.coach[0],9999),num(t.coach[1],999)]};
  }
  if (body.replay) {
    let last = -1;
    out.replay = list(body.replay,300,([n,us,score,server,spikes,blocks,awake,events=[]])=>{
      check(n>last && (us===null || typeof us==="boolean") && typeof awake==="boolean");
      last = num(n,300);
      return [last,us,score===null ? null : num(score,BOARD.cc.max),num(server,99999),items(spikes,100),items(blocks,100),awake,
        list(events,250,([id,kind,ult,crit])=>{
          check(typeof ult==="boolean" && typeof crit==="boolean");
          return [num(id,99999),num(kind,8,1),!!id && ult,!!id && crit];
        })];
    },1);
  }
  check(out.replay || out.tactics);
  return out;
}
async function setReview(db,user,body,region,id,value) {
  if (!["gl","jp"].includes(region) || !Number.isSafeInteger(body.t) || body.t<1e12 || body.t>Date.now()+60000)
    return err("bad_time");
  const week = ccWeek(body.t,region);
  if (body.hide===true) {
    await db.prepare("DELETE FROM club_review WHERE region=? AND week=? AND game_uid=? AND uid=?")
      .bind(region,week,id,user.id).run();
    return json({ok:true});
  }
  let data;
  try { data=reviewFields(body); } catch { return err("bad_review"); }
  const result=await db.prepare(`INSERT INTO club_review(region,week,game_uid,uid,club,value,ref,details)
    SELECT c.region,c.week,c.game_uid,c.uid,c.club,b.value,?,?
    FROM client_club_week c JOIN client_board_week b USING(region,week,game_uid,uid)
    JOIN client_profiles p USING(region,game_uid,uid)
    WHERE c.region=? AND c.week=? AND c.game_uid=? AND c.uid=? AND b.kind='cc' AND b.value=?
    ON CONFLICT(region,week,game_uid) DO UPDATE SET uid=excluded.uid,club=excluded.club,
      value=excluded.value,ref=excluded.ref,details=excluded.details`)
    .bind(crypto.randomUUID(),JSON.stringify(data),region,week,id,user.id,value).run();
  return result.meta.changes ? json({ok:true}) : err("join_and_select_weekly_best",409);
}
async function put(req, env) {
  const user = await tokenUser(req, env); if (!user) return err("token", 401);
  let body; try { const t = await req.text(); if (t.length > (new URL(req.url).searchParams.has("review") ? 48000 : 2000)) return err("too_big", 413); body = JSON.parse(t); } catch (e) { return err("bad_json"); }
  const kind = String(body.kind || ""), region = String(body.region || ""), game_uid = String(body.game_uid ?? ""), value = +body.value, B = BOARD[kind];
  if (!B && kind !== "club" && kind !== "review") return err("bad_kind");
  if (!REGIONS.has(region)) return err("bad_region");
  if (!/^\d{1,20}$/.test(game_uid)) return err("bad_game_uid");
  if (kind === "review") return setReview(env.ACCOUNTS_DB,user,body,region,game_uid,value);
  if (kind === "club") {
    const db = env.ACCOUNTS_DB, week = ccWeek(Date.now(), region);
    if (body.leave === true) {
      await db.batch(["club_review","client_club_week"].map(table=>db.prepare(
        `DELETE FROM ${table} WHERE region=? AND game_uid=? AND uid=? AND week=?`).bind(region,game_uid,user.id,week)));
      return json({ok:true,week});
    }
    const club = String(body.club || "");
    if (body.join !== true || !/^[1-9]\d{0,19}$/.test(club) || !["gl","jp"].includes(region)) return err("bad_club");
    const [result] = await db.batch([db.prepare(`INSERT INTO client_club_week(region,week,game_uid,uid,club,updated)
      SELECT region,?,game_uid,uid,?,? FROM client_profiles WHERE region=? AND game_uid=? AND uid=?
      ON CONFLICT(region,week,game_uid) DO UPDATE SET club=excluded.club,uid=excluded.uid,updated=excluded.updated`)
      .bind(week,club,Date.now(),region,game_uid,user.id),
      db.prepare("DELETE FROM club_review WHERE region=? AND week=? AND game_uid=? AND uid=? AND club<>?")
        .bind(region,week,game_uid,user.id,club)]);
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
  if (kind === "cc" && body.allTimeOnly !== true) {
    await db.prepare(`DELETE FROM club_review WHERE region=? AND week=? AND game_uid=?
      AND NOT EXISTS (SELECT 1 FROM client_board_week b WHERE b.kind='cc' AND b.region=club_review.region
        AND b.week=club_review.week AND b.game_uid=club_review.game_uid AND b.uid=club_review.uid AND b.value=club_review.value)`)
      .bind(region,ccWeek(t,region),game_uid).run();
  }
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
    if (!membership && url.searchParams.has("review")) return err("not_shared",404);
    if (!membership) return json({kind,region,week,accounts,selected,joined:false,rows:[],hasMore:false});
    club = membership.club;
    const ref = url.searchParams.get("review");
    if (ref) {
      const row = await env.ACCOUNTS_DB.prepare(`SELECT r.details,r.value FROM club_review r
        JOIN client_club_week c USING(region,week,game_uid,uid,club)
        JOIN client_board_week b USING(region,week,game_uid,uid,value)
        JOIN client_profiles p USING(region,game_uid,uid)
        WHERE r.ref=? AND r.region=? AND r.week=? AND r.club=? AND b.kind='cc'`)
        .bind(ref,region,week,club).first();
      return row ? json({value:row.value,...JSON.parse(row.details)}) : err("not_shared",404);
    }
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
  SELECT page.*, ${clubOnly ? `(SELECT ref FROM club_review cr WHERE cr.region=page.region AND cr.week=page.week
    AND cr.uid=page.uid AND cr.game_uid=page.game_uid AND cr.value=page.value AND cr.club=?) AS review,
    (SELECT COUNT(*) FROM ranked) AS total,
    (SELECT club_rank FROM ranked WHERE game_uid=?) AS myrank,
    (SELECT position FROM ranked WHERE game_uid=?) AS regional_rank,
    (SELECT MAX(value) FROM ranked) AS best,` : ""} ${week ? "prev.value" : "NULL"} AS previous FROM page
  ${week ? `LEFT JOIN client_board_week prev ON prev.kind = page.kind AND prev.region = page.region
    AND prev.game_uid = page.game_uid AND prev.week = date(page.week, '-7 days')` : ""}
  ORDER BY ${orders.get(sort).replace("value ASC", "page.value ASC")}`;
  const args = [kind, region, ...(week ? [week] : []), ...(clubOnly ? [club] : []), offset, ...(clubOnly ? [club,selected,selected] : [])];
  const { results } = await env.ACCOUNTS_DB.prepare(query).bind(...args).all();
  const rows = results.slice(0, 100).map(r => ({
    rank: clubOnly ? r.club_rank : r.position, ...(clubOnly ? {regionRank:r.position,review:r.review} : {}), name: r.name, cos: JSON.parse(r.cos || "{}"), value: r.value,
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
    if (req.method === "DELETE") {
      const id=req.headers.get("X-HFH-Account"), ref=url.searchParams.get("review");
      if (!id || !ref || req.headers.get("origin")!==url.origin) return err("bad_request",403);
      const uid=await sessionUid(req,env.ACCOUNTS_DB);
      if (!uid) return err("login",401);
      const result=await env.ACCOUNTS_DB.prepare("DELETE FROM club_review WHERE ref=? AND game_uid=? AND uid=?")
        .bind(ref,id,uid).run();
      return result.meta.changes ? json({ok:true}) : err("not_shared",404);
    }
    if (req.method === "GET") return await get(env, url, req);
    if (req.method === "PUT") return await put(req, env);
    return err("method", 405);
  } catch (e) { return err("server", 500); }
}
