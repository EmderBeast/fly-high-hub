// Bestenlisten aus HFH-Client-Daten (15.12.2026, Seite #me/leaderboard). Eigene Datei neben [[path]].js (Pages nimmt die
// genauere Route zuerst), damit der Client-Dienst selbst unberührt bleibt. Nutzt dieselbe D1 (ACCOUNTS_DB) und dieselben
// Tabellen für Token (client_tokens) und Spieler-Profile (client_profiles, Name + Kosmetik) wie /api/client.
//   GET /api/client/board?kind=cc|peak|mg|peakdef&region=gl|jp|pgl|pjp  → {kind, region, at, rows:[{name, cos, value, extra, at}]} (100 pro Seite, offset ab 0, öffentlich)
//   PUT /api/client/board {kind, region, game_uid, value, extra}  (Header Authorization: Bearer <Client-Token>)
// cc = bester Club-Contest-Score (bleibt, bis ein höherer kommt), peak = aktuelle Peak-Punkte, mg = Match-Guess-Trefferquote in %.
// peakdef = Abwehr-Siegquote in % aus dem Kampfprotokoll (extra "37/52" = gehalten/gesamt, ab 10 Abwehren), aktueller Wert.
// cc zusätzlich je Club-Contest-Woche (Tabelle client_board_week, Grundlage der Wochen-Bestenliste im Discord): PUT darf t = Zeitpunkt des
// Matches in ms mitschicken (höchstens 8 Tage alt). allTimeOnly: true setzt nur den Gesamtwert. GET ?kind=cc&week=YYYY-MM-DD (Montag) oder week=now liefert die Woche.
// Nur für Spieler-IDs, die das Hub-Konto über PUT /api/client/profile eingetragen hat. Der Wert gehört zum Spielkonto: trägt ein anderes
// Hub-Konto dieselbe Spieler-ID ein (das alte hat sie vorher freigegeben), gehört ihm mit der nächsten Meldung auch der Eintrag.
// Die öffentlichen Listen kommen kurz aus dem Speicher der Instanz (60 Sekunden), beim Club nur der Platz in der Region (5 Minuten). Die
// Reihenfolge nach Namen, von unten und ab Platz 1001 gilt 5 Minuten, und eine Liste reicht höchstens bis Platz 20.000.
import { readJson, badBody } from "../../../chat-api/body.js";
import { tokenUser, sessionUid } from "../../../chat-api/token.js";
import { tables } from "../../../chat-api/once.js";
import { memo } from "../../../chat-api/memo.js";
import { nameOf } from "../../../chat-api/people.js";
const REGIONS = new Set(["gl", "jp", "pgl", "pjp"]);
const BOARD = { cc: { max: 1e11, keep: "max" }, peak: { max: 1e7, keep: "last" }, mg: { max: 100, keep: "last" }, peakdef: { max: 100, keep: "last" } };
const PEAKDEF_MIN = 10;
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS club_review (region TEXT, week TEXT, game_uid TEXT, uid TEXT, club TEXT, value REAL,
    ref TEXT UNIQUE, details TEXT NOT NULL, PRIMARY KEY(region,week,game_uid))`,
  `CREATE TABLE IF NOT EXISTS client_club_week (region TEXT NOT NULL, week TEXT NOT NULL, game_uid TEXT NOT NULL, uid TEXT NOT NULL, club TEXT NOT NULL, updated INTEGER NOT NULL, PRIMARY KEY(region,week,game_uid))`,
  `CREATE INDEX IF NOT EXISTS client_club_owner ON client_club_week(uid,region,week)`,
  `CREATE INDEX IF NOT EXISTS client_club_week_club ON client_club_week(region, week, club)`,
  `CREATE TABLE IF NOT EXISTS client_board (kind TEXT NOT NULL, region TEXT NOT NULL, game_uid TEXT NOT NULL, uid TEXT NOT NULL, value REAL, extra TEXT, at INTEGER, PRIMARY KEY (kind, region, game_uid))`,
  `CREATE INDEX IF NOT EXISTS client_board_rank ON client_board(kind, region, value DESC)`,
  `CREATE TABLE IF NOT EXISTS client_board_week (kind TEXT NOT NULL, region TEXT NOT NULL, week TEXT NOT NULL, game_uid TEXT NOT NULL, uid TEXT NOT NULL, value REAL, at INTEGER, PRIMARY KEY (kind, region, week, game_uid))`,
  `CREATE INDEX IF NOT EXISTS client_board_week_rank ON client_board_week(kind, region, week, value DESC)`,
  `CREATE TABLE IF NOT EXISTS client_profiles (region TEXT NOT NULL, game_uid TEXT NOT NULL, uid TEXT NOT NULL, name TEXT, cos TEXT, updated INTEGER, seen INTEGER, PRIMARY KEY (region, game_uid))`
];
// Wann die Club-Contest-Woche beginnt, in Stunden nach Montag 00:00 UTC. Global Mo 06:00 UTC, Japan Mo 06:00 dort (= So 21:00 UTC): „毎週月曜日の06:00にリセット“,
// Texte des Spiels vom 12.12.2026. Dieselben Zahlen stehen in me/app.js (Auswahl „Diese Woche“).
export const ccStart = region => region === "jp" || region === "pjp" ? -3 : 6;
// Die Woche als Datum ihres Montags
export function ccWeek(t, region) {
  const d = new Date(t - ccStart(region) * 36e5);
  d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7);
  return d.toISOString().slice(0, 10);
}
const ensure = tables(SCHEMA), LIST = memo(60e3), ORDER = memo(300e3, 300), PLACE = memo(300e3, 20);
const json = (d, s = 200, h = {}) => new Response(JSON.stringify(d), { status: s, headers: Object.assign({ "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }, h) });
const err = (m, s = 400) => json({ error: m }, s);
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
  const db = env.ACCOUNTS_DB, user = await tokenUser(req, db); if (!user) return err("token", 401);
  let body; try { body = await readJson(req, new URL(req.url).searchParams.has("review") ? 48000 : 2000); } catch (e) { return badBody(e); }
  const kind = String(body.kind || ""), region = String(body.region || ""), game_uid = String(body.game_uid ?? ""), value = +body.value, B = Object.hasOwn(BOARD, kind) && BOARD[kind];
  if (!B && kind !== "club" && kind !== "review") return err("bad_kind");
  if (!REGIONS.has(region)) return err("bad_region");
  if (!/^\d{1,20}$/.test(game_uid)) return err("bad_game_uid");
  if (kind === "review") return setReview(db,user,body,region,game_uid,value);
  if (kind === "club") {
    const week = ccWeek(Date.now(), region);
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
    PLACE.drop(region + "|" + week);
    return result.meta.changes ? json({ok:true,week}) : err("no_profile",409);
  }
  if (!Number.isFinite(value) || value < 0 || value > B.max) return err("bad_value");
  const extra = String(body.extra || "").slice(0, 80), now = Date.now(), t = body.t === undefined ? now : +body.t;
  if (kind === "peakdef") { const m = /^(\d{1,5})\/(\d{1,5})$/.exec(extra); if (!m || +m[2] < PEAKDEF_MIN || +m[1] > +m[2] || Math.abs(m[1] / m[2] * 100 - value) > 1) return err("bad_extra"); }
  if (!Number.isFinite(t) || t > now + 10 * 60e3 || t < now - 8 * 864e5) return err("bad_t");
  // Alles in einem Zug, und jeder Schritt nur, wenn die Spieler-ID gerade zu diesem Hub-Konto gehört. Beim besten Wert (keep "max") zählt nur ein höherer.
  const mine = `FROM client_profiles WHERE region = ?1 AND game_uid = ?2 AND uid = ?3`, args = [region, game_uid, user.id], week = kind === "cc" && body.allTimeOnly !== true && ccWeek(t, region);
  const best = (table, x) => `SET ${["value", ...x, "at"].map(c => `${c} = CASE WHEN excluded.value > ${table}.value THEN excluded.${c} ELSE ${table}.${c} END`).join(", ")}, uid = excluded.uid WHERE excluded.value > ${table}.value OR excluded.uid != ${table}.uid`;
  const cmds = [db.prepare(`SELECT 1 AS x ${mine}`).bind(...args),
    db.prepare(`INSERT INTO client_board (kind, region, game_uid, uid, value, extra, at) SELECT ?4, region, game_uid, uid, ?5, ?6, ?7 ${mine}
      ON CONFLICT(kind, region, game_uid) DO UPDATE ${B.keep === "max" ? best("client_board", ["extra"]) : "SET value = excluded.value, extra = excluded.extra, at = excluded.at, uid = excluded.uid"}`).bind(...args, kind, value, extra, now)];
  if (week) cmds.push(
    db.prepare(`INSERT INTO client_board_week (kind, region, week, game_uid, uid, value, at) SELECT ?4, region, ?5, game_uid, uid, ?6, ?7 ${mine}
      ON CONFLICT(kind, region, week, game_uid) DO UPDATE ${best("client_board_week", [])}`).bind(...args, kind, week, value, now),
    // eine geteilte Aufstellung gilt nur für das Match mit dem besten Wert der Woche
    db.prepare(`DELETE FROM club_review WHERE region = ?1 AND week = ?4 AND game_uid = ?2 AND EXISTS (SELECT 1 ${mine})
      AND NOT EXISTS (SELECT 1 FROM client_board_week b WHERE b.kind = 'cc' AND b.region = ?1 AND b.week = ?4 AND b.game_uid = ?2 AND b.uid = club_review.uid AND b.value = club_review.value)`).bind(...args, week));
  const [own, , weekly] = await db.batch(cmds);
  if (!own.results.length) return err("no_profile", 409);
  if (week && weekly.meta.changes) PLACE.drop(region + "|" + week);
  return json({ ok: true });
}
const SORT = { rank: "place", low: "value, place", name: "name COLLATE NOCASE, place" }, PAGE = 100, DIRECT = 1000, PLACES = 20000;   // weiter hinten bekommt niemand einen Platz
// Eine Seite der öffentlichen Liste (offset = Vielfaches von 100). Die ersten 1000 Plätze liest sie genau so weit, wie der Index sortiert ist
// (zählt nur, wer ein Profil hat). Weiter hinten und in den anderen Sortierungen braucht jeder erst seinen Platz, das geht einmal durch die ganze
// Liste: diese Reihenfolge gilt dann ein paar Minuten für alle Seiten, und jede Seite liest nur noch ihre eigenen Einträge.
async function page(db, { kind, region, week, sort, offset }) {
  const table = week ? "client_board_week" : "client_board", who = [kind, region, ...(week ? [week] : [])], n = who.length + 1;
  const list = `b.kind = ?1 AND b.region = ?2${week ? " AND b.week = ?3" : ""}`, prof = `CROSS JOIN client_profiles p ON p.region = b.region AND p.game_uid = b.game_uid`, order = `b.value DESC, b.at, b.game_uid`;
  const show = `b.value, b.at, ${week ? "''" : "b.extra"} AS extra, p.name, p.cos, ${week ? `(SELECT v.value FROM client_board_week v WHERE v.kind = b.kind AND v.region = b.region AND v.week = date(b.week, '-7 days') AND v.game_uid = b.game_uid)` : "NULL"} AS previous`;
  const all = async (sql, ...a) => (await db.prepare(sql).bind(...who, ...a).all()).results || [];
  let rows, hasMore;
  if (sort === "rank" && offset < DIRECT) {
    rows = await all(`SELECT ${show} FROM ${table} b ${prof} WHERE ${list} ORDER BY ${order} LIMIT ${PAGE + 1} OFFSET ?${n}`, offset);
    hasMore = rows.length > PAGE; rows = rows.slice(0, PAGE); rows.forEach((r, i) => { r.place = offset + i + 1; });
  } else {   // die Reihenfolge in Stücken zu 100: "[[Spieler-ID, Platz], …]"
    const parts = await ORDER.get(db, [...who, sort].join("|"), async () => {
      const [{ l }] = await all(`SELECT json_group_array(json_array(game_uid, place)) AS l FROM (SELECT game_uid, place FROM
        (SELECT b.game_uid, b.value, p.name, ROW_NUMBER() OVER (ORDER BY ${order}) AS place FROM ${table} b ${prof} WHERE ${list}) ORDER BY ${SORT[sort]} LIMIT ${PLACES})`);
      const ids = JSON.parse(l), out = []; for (let i = 0; i < ids.length; i += PAGE) out.push(JSON.stringify(ids.slice(i, i + PAGE))); return out; });
    const part = parts[offset / PAGE]; hasMore = parts.length > offset / PAGE + 1;
    rows = part ? (await all(`SELECT j.key AS pos, json_extract(j.value, '$[1]') AS place, ${show} FROM json_each(?${n}) j CROSS JOIN ${table} b ON ${list} AND b.game_uid = json_extract(j.value, '$[0]') ${prof}`, part)).sort((a, b) => a.pos - b.pos) : [];
  }
  return { kind, region, ...(week ? { week } : {}), at: Date.now(), hasMore, rows: rows.map(r => ({
    rank: r.place, name: nameOf(r.name), cos: JSON.parse(r.cos || "{}"), value: r.value, extra: r.extra || "", at: r.at, ...(week ? { previous: r.previous } : {}) })) };
}
// Beginnt ein Abruf mitten in einer Seite, kommt er aus zwei Seiten. So gibt es je Liste nur so viele verschiedene Abfragen, wie sie Seiten hat.
async function between(db, o, key) {
  const off = o.offset % PAGE, from = o.offset - off, one = offset => LIST.get(db, key(offset), () => page(db, { ...o, offset }));
  const a = await one(from), b = a.hasMore ? await one(from + PAGE) : { rows: [], hasMore: false };
  return { ...a, hasMore: b.hasMore || b.rows.length > off, rows: [...a.rows.slice(off), ...b.rows.slice(0, off)] };
}
// Platz in der Region für alle, die in dieser Woche einen Club angegeben haben: {total, by: {Spieler-ID: [Platz, Wert]}}. Dafür muss man einmal
// durch die ganze Woche, darum gilt das Ergebnis für alle Clubs und ein paar Minuten.
async function places(db, region, week) {
  const r = await db.prepare(`SELECT COUNT(*) AS total, json_group_object(game_uid, json_array(place, value)) FILTER (WHERE place <= ${PLACES} AND EXISTS
      (SELECT 1 FROM client_club_week c WHERE c.region = ?1 AND c.week = ?2 AND c.game_uid = r.game_uid)) AS list
    FROM (SELECT b.game_uid, b.value, ROW_NUMBER() OVER (ORDER BY b.value DESC, b.at, b.game_uid) AS place FROM client_board_week b
      CROSS JOIN client_profiles p ON p.region = b.region AND p.game_uid = b.game_uid WHERE b.kind = 'cc' AND b.region = ?1 AND b.week = ?2) r`).bind(region, week).first();
  return { at: Date.now(), total: r.total, by: JSON.parse(r.list || "{}") };
}
// Alle eines Clubs in einer Woche, der beste zuerst (by_name = Reihenfolge nach Namen), mit Platz in der Region
async function clubList(db, region, week, club) {
  const { results: list } = await db.prepare(`SELECT b.game_uid, b.value, b.at, p.name, p.cos, v.value AS previous, x.ref AS review, ROW_NUMBER() OVER (ORDER BY p.name COLLATE NOCASE, b.value DESC, b.at, b.game_uid) AS by_name
    FROM client_club_week c CROSS JOIN client_board_week b ON b.kind = 'cc' AND b.region = ?1 AND b.week = ?2 AND b.game_uid = c.game_uid AND b.uid = c.uid
    CROSS JOIN client_profiles p ON p.region = ?1 AND p.game_uid = c.game_uid AND p.uid = c.uid
    LEFT JOIN client_board_week v ON v.kind = 'cc' AND v.region = ?1 AND v.week = date(?2, '-7 days') AND v.game_uid = c.game_uid
    LEFT JOIN club_review x ON x.region = ?1 AND x.week = ?2 AND x.game_uid = c.game_uid AND x.uid = c.uid AND x.value = b.value AND x.club = ?3
    WHERE c.region = ?1 AND c.week = ?2 AND c.club = ?3 ORDER BY b.value DESC, b.at, b.game_uid LIMIT 2000`).bind(region, week, club).all();
  const key = region + "|" + week, get = () => PLACE.get(db, key, () => places(db, region, week)), old = p => list.some(r => !(Math.abs((p.by[r.game_uid] || [])[1] - r.value) < 1));
  let p = await get();   // hat sich seitdem etwas im Club geändert, neu rechnen (höchstens alle 20 Sekunden)
  if (old(p) && p.total <= PLACES && Date.now() - p.at > 20e3) { PLACE.drop(key); p = await get(); }
  return { total: p.total, list: list.map((r, i) => ({ ...r, rank: i + 1, place: (p.by[r.game_uid] || [])[0] || null })) };
}
async function clubView(req, db, url, { region, week, sort, offset }) {
  const uid = await sessionUid(req, db); if (!uid) return err("login", 401);
  const requested = req.headers.get("X-HFH-Account"), current = ccWeek(Date.now(), region);
  const { results: mine } = await db.prepare(`SELECT c.game_uid, c.week, c.club, p.name, b.value
    FROM client_club_week c
    JOIN client_profiles p ON p.region=c.region AND p.game_uid=c.game_uid AND p.uid=c.uid
    LEFT JOIN client_board_week b ON b.region=c.region AND b.game_uid=c.game_uid AND b.uid=c.uid AND b.week=c.week AND b.kind='cc'
    WHERE c.uid=? AND c.region=? AND c.week BETWEEN date(?, '-364 days') AND ?
    ORDER BY c.week DESC,c.updated DESC,c.game_uid`).bind(uid,region,current,current).all();
  const own = new Map();
  for (const row of mine) {
    if (!own.has(row.game_uid)) own.set(row.game_uid, {id:row.game_uid,name:nameOf(row.name),history:[]});
    own.get(row.game_uid).history.push({week:row.week,value:row.value});
  }
  const accounts = [...own.values()], ref = url.searchParams.get("review");
  if (requested && !own.has(requested)) return err("account_unavailable",409);
  const selected = requested || mine.find(r => r.week === week)?.game_uid || accounts[0]?.id;
  const membership = mine.find(r => r.game_uid === selected && r.week === week);
  if (!membership) return url.searchParams.has("review") ? err("not_shared",404) : json({kind:"cc",region,week,accounts,selected,joined:false,rows:[],hasMore:false});
  const club = membership.club;
  if (ref) {
    const row = await db.prepare(`SELECT r.details,r.value FROM club_review r
      JOIN client_club_week c USING(region,week,game_uid,uid,club)
      JOIN client_board_week b USING(region,week,game_uid,uid,value)
      JOIN client_profiles p USING(region,game_uid,uid)
      WHERE r.ref=? AND r.region=? AND r.week=? AND r.club=? AND b.kind='cc'`).bind(ref,region,week,club).first();
    return row ? json({value:row.value,...JSON.parse(row.details)}) : err("not_shared",404);
  }
  const { list: all, total } = await clubList(db, region, week, club), me = all.find(r => r.game_uid === selected);
  const list = sort === "low" ? [...all].sort((a, b) => a.value - b.value || a.rank - b.rank) : sort === "name" ? [...all].sort((a, b) => a.by_name - b.by_name) : all;
  return json({ kind: "cc", region, week, joined: true, account: own.get(selected).name,
    standing: { regionRank: me ? me.place : null, regionTotal: all.length ? total : null, total: all.length, rank: me ? me.rank : null, best: all.length ? all[0].value : null },
    accounts, selected, at: Date.now(), hasMore: list.length > offset + 100,
    rows: list.slice(offset, offset + 100).map(r => ({ rank: r.rank, regionRank: r.place, review: r.review, name: nameOf(r.name), cos: JSON.parse(r.cos || "{}"), value: r.value, extra: "", at: r.at, previous: r.previous, mine: r.game_uid === selected })) });
}
async function get(env, url, req) {
  const kind = url.searchParams.get("kind") || "cc", region = url.searchParams.get("region") || "gl", db = env.ACCOUNTS_DB;
  if (!Object.hasOwn(BOARD, kind) || !REGIONS.has(region)) return err("bad_board");
  const offset = Number(url.searchParams.get("offset") || 0);
  if (!Number.isSafeInteger(offset) || offset < 0) return err("bad_offset");
  let week = url.searchParams.get("week");
  if (week) {
    if (week === "now") week = ccWeek(Date.now(), region);
    if (kind !== "cc" || !/^\d{4}-\d\d-\d\d$/.test(week)) return err("bad_week");
    const monday = new Date(week + 'T00:00:00Z');
    if (!(monday.getUTCDay() === 1 && monday.toISOString().slice(0, 10) === week)) return err("bad_week");
  }
  const sort = url.searchParams.get("sort") || "rank", clubOnly = url.searchParams.get("scope") === "club";
  if (!Object.hasOwn(SORT, sort)) return err("bad_sort");
  if (clubOnly) return week ? await clubView(req, db, url, { region, week, sort, offset }) : err("bad_week");
  const o = { kind, region, week, sort, offset }, key = from => [kind, region, week || "", sort, from].join("|"), cache = "public, max-age=60";
  if (offset >= PLACES) return json({ kind, region, ...(week ? { week } : {}), at: Date.now(), hasMore: false, rows: [] }, 200, { "cache-control": cache });
  return offset % PAGE ? json(await between(db, o, key), 200, { "cache-control": cache }) : await LIST.reply(req, db, key(offset), () => page(db, o), cache);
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
  } catch (e) { console.log("board:", String(e && e.message || e).slice(0, 200)); return err("server", 500); }
}
