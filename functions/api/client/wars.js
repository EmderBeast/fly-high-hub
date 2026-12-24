// Club Wars im HFH Client (22.12.2026, Emders Freigabe „freigegeben aber geldpreise noch nicht“): Clubs kämpfen jeden Monat mit ihren
// Club-Contest-Punkten. KEINE Preise mit Geldwert, nur Abzeichen im Profil und eine Discord-Rolle für den Siegerclub.
//
//   GET  /api/client/wars?region=gl|jp[&month=JJJJ-MM]   Rangliste (öffentlich) → {region, month, months, weeks, state, clubs:[…], me?}
//                                          mit Client-Token oder Hub-Anmeldung dazu me: {game_uid: {club, members:[…]}} der eigene Club
//   POST {op:"join", region, game_uid, club, name}       antreten (nur mit Client-Token); club = Club-Nummer aus dem Mitschnitt
//   POST {op:"leave", region, game_uid}                  zurückziehen, solange man in diesem Monat noch keinen Wert hat
// Nur Emder:
//   GET  ?mod=1&region=…                                 alle Antretenden mit Werten
//   POST {op:"out", region, month, game_uid, on}         Spieler aus der Wertung nehmen / zurückholen
//   POST {op:"name", region, club, name}                 Clubnamen ändern oder (leer) löschen
//
// Wertung: Ein Monat besteht aus den Club-Contest-Wochen, die in ihm beginnen. Je Woche zählen die fünf besten Spieler eines Clubs,
// die Clubs bekommen Punkte nach Platz (POINTS). Gleichstand: höhere Summe im Club Contest. Ab drei Antretenden zählt ein Club.
// Der Club gilt für den ganzen Monat; wer später antritt, zählt ab dieser Woche. Global und Japan getrennt.
// Drei Tage nach der letzten Woche steht das Ergebnis fest (settle): danach ändert sich nichts mehr, die Abzeichen werden vergeben.
// Die Punkte kommen aus client_board_week (board.js), meldet also der Client selbst. Für Geldpreise reicht das NICHT.
import { json, err, userOf, ensurePeople, line, nameOf, hasLink } from "../../../chat-api/people.js";
import { readJson, badBody } from "../../../chat-api/body.js";
import { ccWeek } from "./board.js";
import { take } from "../../../chat-api/limit.js";
import { memo } from "../../../chat-api/memo.js";
import { tables } from "../../../chat-api/once.js";

export const START = "2027-01", POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1], BEST = 5, MIN = 3;
const DAY = 864e5, REGIONS = ["gl", "jp"], CHECK = 3 * DAY, MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
export const ensureWars = tables([
  `CREATE TABLE IF NOT EXISTS client_wars (region TEXT NOT NULL, month TEXT NOT NULL, game_uid TEXT NOT NULL, uid TEXT NOT NULL, club TEXT NOT NULL, week TEXT NOT NULL, at INTEGER, out INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (region, month, game_uid))`,
  `CREATE INDEX IF NOT EXISTS client_wars_uid ON client_wars(uid)`,
  `CREATE TABLE IF NOT EXISTS client_war_clubs (region TEXT NOT NULL, club TEXT NOT NULL, name TEXT, uid TEXT, at INTEGER, PRIMARY KEY (region, club))`,
  `CREATE TABLE IF NOT EXISTS client_war_final (region TEXT NOT NULL, month TEXT NOT NULL, data TEXT NOT NULL, at INTEGER, PRIMARY KEY (region, month))`,
  `CREATE TABLE IF NOT EXISTS client_badges (uid TEXT PRIMARY KEY, data TEXT)`,
  `CREATE TABLE IF NOT EXISTS client_board_week (kind TEXT NOT NULL, region TEXT NOT NULL, week TEXT NOT NULL, game_uid TEXT NOT NULL, uid TEXT NOT NULL, value REAL, at INTEGER, PRIMARY KEY (kind, region, week, game_uid))`,
  `CREATE TABLE IF NOT EXISTS client_profiles (region TEXT NOT NULL, game_uid TEXT NOT NULL, uid TEXT NOT NULL, name TEXT, cos TEXT, updated INTEGER, seen INTEGER, PRIMARY KEY (region, game_uid))`
]);
/** Alle Montage eines Monats ("JJJJ-MM"): jede Woche gehört zu dem Monat, in dem sie beginnt. */
export function weeksOf(month) {
  const d = new Date(month + "-01T00:00:00Z"), out = [];
  d.setUTCDate(1 + (8 - d.getUTCDay()) % 7);
  for (; d.toISOString().slice(0, 7) === month; d.setUTCDate(d.getUTCDate() + 7)) out.push(d.toISOString().slice(0, 10));
  return out;
}
export const monthNow = (now, region) => { const m = ccWeek(now, region).slice(0, 7); return m < START ? START : m; };
const before = m => { const d = new Date(m + "-01T00:00:00Z"); d.setUTCMonth(d.getUTCMonth() - 1); return d.toISOString().slice(0, 7); };
/** Ab wann ein Monat feststeht: Ende der letzten Woche und drei Tage zum Prüfen. */
const closes = (month, region) => Date.parse(weeksOf(month).pop() + "T00:00:00Z") + 7 * DAY + (region === "jp" ? -4 : 6) * 36e5 + CHECK;

/** Reine Rechnung: rows = Antretende {game_uid, uid, club, week, out, name}, vals = {week: {game_uid: Wert}}. */
export function score(rows, vals, weeks) {
  const clubs = new Map();
  for (const r of rows) if (!r.out) { const c = clubs.get(r.club) || { club: r.club, players: [], points: 0, sum: 0, weeks: [] }; c.players.push(r); clubs.set(r.club, c); }
  const list = [...clubs.values()].filter(c => c.players.length >= MIN);
  for (const w of weeks) {
    const got = list.map(c => ({ c, sum: c.players.filter(p => p.week <= w).map(p => (vals[w] || {})[p.game_uid] || 0).sort((a, b) => b - a).slice(0, BEST).reduce((a, b) => a + b, 0) }));
    got.sort((a, b) => b.sum - a.sum);
    got.forEach((g, i) => {
      const place = g.sum ? got.findIndex(x => x.sum === g.sum) : -1, pts = place >= 0 ? POINTS[place] || 0 : 0;   // gleiche Summe = gleicher Platz
      g.c.points += pts; g.c.sum += g.sum; g.c.weeks.push({ week: w, sum: g.sum, place: place + 1, points: pts });
    });
  }
  list.sort((a, b) => b.points - a.points || b.sum - a.sum || (a.club < b.club ? -1 : 1));
  list.forEach((c, i) => { const p = list[i - 1]; c.place = !c.sum ? 0 : p && p.points === c.points && p.sum === c.sum ? p.place : i + 1; });
  return { list, few: [...clubs.values()].filter(c => c.players.length < MIN) };
}
async function load(db, region, month) {
  const weeks = weeksOf(month), vals = {};
  const [rs, vs, cs] = await db.batch([
    db.prepare(`SELECT w.*, p.name FROM client_wars w LEFT JOIN client_profiles p ON p.region = w.region AND p.game_uid = w.game_uid AND p.uid = w.uid WHERE w.region = ? AND w.month = ? LIMIT 5000`).bind(region, month),
    // nur Werte desselben Hub-Kontos: wer ein Spielkonto übernimmt, bekommt nicht die Punkte des Vorgängers. Gesucht wird von den
    // Antretenden aus (CROSS JOIN hält die Reihenfolge fest), sonst läse jede Rangliste alle Wochenwerte der ganzen Region
    db.prepare(`SELECT b.week, b.game_uid, b.value FROM client_wars w CROSS JOIN json_each(?3) k CROSS JOIN client_board_week b ON b.kind = 'cc' AND b.region = w.region AND b.week = k.value AND b.game_uid = w.game_uid AND b.uid = w.uid
      WHERE w.region = ?1 AND w.month = ?2`).bind(region, month, JSON.stringify(weeks)),
    db.prepare(`SELECT club, name FROM client_war_clubs WHERE region = ?1 AND club IN (SELECT club FROM client_wars WHERE region = ?1 AND month = ?2)`).bind(region, month)]);
  const rows = rs.results || [], names = new Map((cs.results || []).map(c => [c.club, nameOf(c.name, "")]));
  for (const v of vs.results || []) (vals[v.week] = vals[v.week] || {})[v.game_uid] = v.value;
  return { weeks, vals, rows, names, ...score(rows, vals, weeks) };
}
const label = (names, club) => names.get(club) || "Club …" + club.slice(-3);     // die Club-Nummer selbst geht nicht an andere Clubs
const show = (L, c) => ({ place: c.place, name: label(L.names, c.club), players: c.players.length, points: c.points, sum: c.sum, weeks: c.weeks });

/** Fertige Monate festschreiben und Abzeichen vergeben. Läuft beim Lesen mit, jeder Monat genau einmal: beides wird in einem Zug
 *  gespeichert, also ganz oder gar nicht, und bei einem Fehler holt es der nächste Aufruf nach. Der älteste zuerst, höchstens sechs
 *  (zwei Regionen, drei Monate) mit je vier Abfragen. */
let quiet = { db: null, until: 0 };   // vor `until` wird kein Monat mehr fertig: so lange fragt diese Instanz nicht mehr nach
export async function settle(db, now = Date.now()) {
  if (quiet.db === db && now < quiet.until && now > quiet.until - 40 * DAY) return;
  const due = []; let next = Infinity;
  for (const region of REGIONS) for (let m = ccWeek(now, region).slice(0, 7), i = 0; i < 4; m = before(m), i++) {
    const at = closes(m < START ? START : m, region);
    if (now < at) next = Math.min(next, at); else if (m >= START) due.push({ region, m });
  }
  const done = new Set(!due.length ? [] : (await db.prepare(`SELECT region, month FROM client_war_final WHERE month >= ?`).bind(due.reduce((a, d) => d.m < a ? d.m : a, "9")).all()).results.map(r => r.region + r.month));
  for (const { region, m } of due.filter(d => !done.has(d.region + d.m)).sort((a, b) => a.m < b.m ? -1 : a.m > b.m ? 1 : 0)) await finish(db, region, m, now);
  quiet = { db, until: next };
}
async function finish(db, region, m, now) {
  const L = await load(db, region, m), best = new Map();
  for (const c of L.list) if (c.place >= 1 && c.place <= 3) for (const p of c.players)
    if (L.weeks.some(w => p.week <= w && (L.vals[w] || {})[p.game_uid] > 0) && c.place < (best.get(p.uid) || 9)) best.set(p.uid, c.place);
  const have = (await db.prepare(`SELECT uid, data FROM client_badges WHERE uid IN (SELECT value FROM json_each(?))`).bind(JSON.stringify([...best.keys()])).all()).results || [];
  const old = new Map(have.map(r => [r.uid, r.data])), rows = [...best].map(([uid, place]) => {
    let l = []; try { l = JSON.parse(old.get(uid)).list || []; } catch (e) { l = []; }
    l.unshift({ k: "war", region, month: m, place, name: `Club Wars ${m} ${region === "jp" ? "JP" : "Global"}: ${["1st", "2nd", "3rd"][place - 1]} place` });
    return { uid, data: JSON.stringify({ list: l.slice(0, 40) }) };
  });
  const st = [db.prepare(`INSERT INTO client_war_final (region, month, data, at) VALUES (?, ?, ?, ?)`).bind(region, m, JSON.stringify({ clubs: L.list.map(c => show(L, c)), few: L.few.length }), now)];
  for (let k = 0; k < rows.length; k += 100) st.push(db.prepare(`INSERT INTO client_badges (uid, data) SELECT json_extract(value, '$.uid'), json_extract(value, '$.data') FROM json_each(?) WHERE true
    ON CONFLICT(uid) DO UPDATE SET data = excluded.data`).bind(JSON.stringify(rows.slice(k, k + 100))));
  try { await db.batch(st); }
  catch (e) { if (!await db.prepare(`SELECT 1 AS x FROM client_war_final WHERE region = ? AND month = ?`).bind(region, m).first()) throw e; }   // war ein anderer Aufruf schneller, ist schon alles da
  LISTS.clear();
}
/** Für die Discord-Rolle: Konten, die im neuesten fertigen Monat zum Siegerclub gehörten. */
export async function champions(db) {
  const last = await db.prepare(`SELECT MAX(month) AS m FROM client_war_final`).first(), month = last && last.m;
  if (!month) return { month: null, discord: [] };
  const rs = await db.prepare(`SELECT uid, data FROM client_badges WHERE data LIKE ?`).bind(`%"month":"${month}","place":1%`).all();
  return { month, discord: (rs.results || []).map(r => /^d(\d{15,21})$/.exec(r.uid)).filter(Boolean).map(m => m[1]) };
}

// Die Rangliste ist für alle gleich: höchstens alle 30 Sekunden neu rechnen. Wer angemeldet ist, sieht den eigenen Eintrag trotzdem immer
// aktuell (auch wenn er gerade auf einer anderen Instanz angetreten ist): weicht er vom gemerkten Stand ab, wird neu gerechnet.
const LISTS = memo(30e3);
const own = rows => rows.map(r => [r.game_uid, r.club, r.week, r.out].join("|")).sort().join();
async function view(db, u, region, month, now) {
  const cur = monthNow(now, region);
  if (!MONTH.test(month || "")) month = cur;
  if (month < START || month > cur) return err("bad_month");
  const months = []; for (let m = cur; m >= START && months.length < 24; m = before(m)) months.push(m);
  const key = region + month, list = () => LISTS.get(db, key, async () => ({ fin: await db.prepare(`SELECT data FROM client_war_final WHERE region = ? AND month = ?`).bind(region, month).first(), L: await load(db, region, month) }));
  let { fin, L } = await list();
  if (u) {
    const mine = (await db.prepare(`SELECT game_uid, club, week, out FROM client_wars WHERE uid = ? AND +region = ? AND +month = ?`).bind(u.id, region, month).all()).results || [];
    if (own(mine) !== own(L.rows.filter(r => r.uid === u.id))) { LISTS.drop(key); ({ fin, L } = await list()); }
  }
  const week = ccWeek(now, region);
  const out = { region, month, months, weeks: L.weeks, week, closes: closes(month, region), state: fin ? "final" : week < L.weeks[0] ? "signup" : week > L.weeks[L.weeks.length - 1] ? "check" : "running",
    ...(fin ? JSON.parse(fin.data) : { clubs: L.list.map(c => show(L, c)), few: L.few.length }) };
  if (u) {
    out.me = {};
    for (const r of L.rows.filter(x => x.uid === u.id)) {
      const c = [...L.list, ...L.few].find(x => x.club === r.club), mates = L.rows.filter(x => x.club === r.club && !x.out);
      out.me[r.game_uid] = { name: label(L.names, r.club), named: !!L.names.get(r.club), from: r.week, out: !!r.out, place: c && c.place || 0, points: c && c.points || 0, need: Math.max(0, MIN - mates.length),
        members: mates.map(m => ({ name: nameOf(m.name), me: m.uid === u.id, weeks: L.weeks.map(w => m.week <= w ? (L.vals[w] || {})[m.game_uid] || 0 : 0) })).sort((a, b) => b.weeks.reduce((x, y) => x + y, 0) - a.weeks.reduce((x, y) => x + y, 0)) };
    }
  }
  return json(out);
}
// Hat der Eintrag schon einen Wert? Ab der Woche des Antritts, die Wochen des Monats als Liste (sonst läse die Datenbank die ganze Region)
const PLAYED = weeks => `EXISTS (SELECT 1 FROM json_each('${JSON.stringify(weeks)}') k CROSS JOIN client_board_week b ON b.kind = 'cc' AND b.region = client_wars.region AND b.week = k.value AND b.game_uid = client_wars.game_uid
  WHERE b.uid = client_wars.uid AND b.value > 0 AND k.value >= client_wars.week)`;
async function join(db, u, b, region, now) {
  const id = String(b.game_uid || ""), club = String(b.club || ""), month = monthNow(now, region), weeks = weeksOf(month), wk = ccWeek(now, region);
  if (!/^\d{1,20}$/.test(id) || !/^[1-9]\d{0,19}$/.test(club)) return err("bad_club");
  const name = nameOf(line(b.name, 24), ""); if (name && hasLink(name)) return err("bad_name");
  if (u.ban) return err("banned", 403);
  const t = await take(db, u.id, "p-war", 20, 36e5); if (!t) return err("limit", 429);
  // Eintragen, wechseln und Clubname in einem Zug: nur mit dem eigenen Spielkonto, und wer schon einen Wert hat, bleibt, wo er ist
  const mine = `region = ?1 AND month = ?2 AND game_uid = ?3`;
  const rs = await t.run(() => db.batch([
    db.prepare(`INSERT INTO client_wars (region, month, game_uid, uid, club, week, at) SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7 WHERE EXISTS (SELECT 1 FROM client_profiles WHERE region = ?1 AND game_uid = ?3 AND uid = ?4)
      ON CONFLICT(region, month, game_uid) DO UPDATE SET uid = excluded.uid, club = excluded.club, week = excluded.week, at = excluded.at
        WHERE (client_wars.uid != excluded.uid OR client_wars.club != excluded.club) AND NOT ${PLAYED(weeks)}`).bind(region, month, id, u.id, club, wk > weeks[0] ? wk : weeks[0], now),
    // Der Erste gibt dem Club den Namen; danach ändert ihn nur, wer ihn gesetzt hat, oder Emder
    db.prepare(`INSERT INTO client_war_clubs (region, club, name, uid, at) SELECT ?1, ?5, ?6, ?4, ?7 WHERE ?6 != '' AND EXISTS (SELECT 1 FROM client_wars WHERE ${mine} AND uid = ?4 AND club = ?5)
      ON CONFLICT(region, club) DO UPDATE SET name = excluded.name, uid = excluded.uid, at = excluded.at WHERE client_war_clubs.uid = excluded.uid OR client_war_clubs.name IS NULL`).bind(region, month, id, u.id, club, name, now),
    db.prepare(`SELECT (SELECT uid FROM client_profiles WHERE region = ?1 AND game_uid = ?3) AS prof, (SELECT uid FROM client_wars WHERE ${mine}) AS uid, (SELECT club FROM client_wars WHERE ${mine}) AS club`).bind(region, month, id)]));
  const r = rs[2].results[0];
  if (r.prof !== u.id) return err("no_profile", 409);
  if (r.uid !== u.id) return err("taken", 409);
  if (r.club !== club) return err("club_fixed", 409);
  LISTS.drop(region + month); return view(db, u, region, month, now);
}
async function leave(db, u, b, region, now) {
  const month = monthNow(now, region), arg = [region, month, String(b.game_uid || ""), u.id], mine = `region = ? AND month = ? AND game_uid = ? AND uid = ?`;
  // zurück geht nur ohne Wert: prüfen und austragen in einem Zug, sonst verschwände ein Eintrag, dessen erster Wert gerade ankommt
  const [x, r] = await db.batch([db.prepare(`DELETE FROM client_wars WHERE ${mine} AND out = 0 AND NOT ${PLAYED(weeksOf(month))}`).bind(...arg), db.prepare(`SELECT 1 AS x FROM client_wars WHERE ${mine}`).bind(...arg)]);
  if (!x.meta.changes) return r.results.length ? err("club_fixed", 409) : err("not_found", 404);
  LISTS.drop(region + month); return view(db, u, region, month, now);
}

export async function onRequest({ request: req, env }) {
  const db = env.ACCOUNTS_DB, q = new URL(req.url).searchParams, now = Date.now(); if (!db || env.WARS_OFF === "1") return err("off", 503);
  try {
    await ensurePeople(db); await ensureWars(db);
    const u = await userOf(req, env);
    if (req.method === "GET") {
      const region = q.get("region") || "gl"; if (!REGIONS.includes(region)) return err("bad_region");
      await settle(db, now);
      if (q.get("mod")) {
        if (!u || !u.admin) return err("forbidden", 403);
        const month = MONTH.test(q.get("month") || "") ? q.get("month") : monthNow(now, region), L = await load(db, region, month);
        return json({ region, month, weeks: L.weeks, rows: L.rows.map(r => ({ game_uid: r.game_uid, name: nameOf(r.name), club: r.club, cname: L.names.get(r.club) || "", out: !!r.out, weeks: L.weeks.map(w => (L.vals[w] || {})[r.game_uid] || 0) })) });
      }
      return await view(db, u, region, q.get("month"), now);
    }
    if (req.method !== "POST") return err("method", 405);
    if (!u) return err("token", 401);
    let b; try { b = await readJson(req, 2000); } catch (e) { return badBody(e); }
    const region = String(b.region || ""); if (!REGIONS.includes(region)) return err("bad_region");
    if (b.op === "join") return await join(db, u, b, region, now);
    if (b.op === "leave") return await leave(db, u, b, region, now);
    if (b.op === "out" || b.op === "name") {
      if (!u.admin) return err("forbidden", 403);
      if (b.op === "out") await db.prepare(`UPDATE client_wars SET out = ? WHERE region = ? AND month = ? AND game_uid = ?`).bind(b.on ? 1 : 0, region, String(b.month || ""), String(b.game_uid || "")).run();
      else await db.prepare(`INSERT INTO client_war_clubs (region, club, name, uid, at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(region, club) DO UPDATE SET name = excluded.name, uid = excluded.uid`)
        .bind(region, String(b.club || "").slice(0, 20), nameOf(line(b.name, 24), "") || null, u.id, now).run();
      LISTS.clear(); return json({ ok: true });
    }
    return err("bad_op");
  } catch (e) { console.log("wars:", String(e && e.message || e).slice(0, 200)); return err("server", 500); }
}
