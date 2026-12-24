// "Teams der anderen" aus den Mitschnitten des HFH Client, getrennt nach Spielserver (17.12.2026, Emders Wunsch).
// Der Client liest auf Garena nur mit. Drei Pakete enthalten Teams, die nicht die eigenen sind: Match Guess (beide
// Schulteams jedes Tages, für alle auf einem Spielserver gleich, zwischen den Servern verschieden) und die Lobbys von
// Peak Challenge und Triple Clash (Teams der angebotenen Gegner). Der Client baut daraus auf dem PC eine Liste aus
// Zahlen (Erlaubt-Liste, hfh_client_seen.py) und schickt sie hierher, zusammen mit dem Spielserver des Logins
// (hfh_client_server.py: "<operator>:<Nummer des Logik-Servers>", z. B. garena:3019).
//
// Was ankommt: keine Namen, keine Spieler-IDs, kein Club, kein genauer Rang. "who" = die ersten 5 Hex-Stellen eines
// Hashes der Spieler-ID (rund eine Million Werte, je Wert etwa 20.000 mögliche IDs): damit derselbe Gegner einmal zählt,
// egal wie viele ihn sehen; zurückrechnen lässt er sich nicht. Hier wird nichts zugeordnet: kein Konto, keine IP (nur die
// Tageskennung aus chat-api/limit.js fürs Limit und dafür, dass ein Anschluss einen Stand oder eine Runde nur einmal bestätigt).
// Alles wird neu aus geprüften Zahlen aufgebaut, unbekannte Felder fallen weg.
//
// Spielserver: Kürzel gl, na, jp, tw, sea, kr, cn. Bekannt ist, was in KNOWN steht oder was Emder benannt hat
// (client_seen_srv). Ein noch unbenannter Server wird unter seinem Rohwert geführt, bis er benannt ist; meldet er
// denselben Match-Guess-Tag wie ein benannter Server, gehört er zur selben Gruppe und bekommt dessen Kürzel von selbst.
//
//   POST /api/client/seen                      JSON {hfhseen:1, kind:"mg"|"opp", ver, ls, ...} (ohne Anmeldung)
//   GET  /api/client/seen?servers=1            {codes, map:{ls:Kürzel}, list:[{ls, code, days, wait, teams, last}]}  days = bestätigte
//                                              Match-Guess-Tage, wait = Tage, die erst ein Anschluss gemeldet hat
//   GET  /api/client/seen?mg=1[&srv=na]        {servers:{<Kürzel|ls>:{term, captured, records:[...], reports}}}
//                                              Format wie tools/matchguess/capture/term<N>.json
//   GET  /api/client/seen?usage=1&srv=gl&mode=peak|tc[&season=N][&tier=1..5]
//                                              {teams, players, cards:[{id,n,st,lv,star,reso,mem,memN}], coaches, genres}, ohne season
//                                              die neueste Runde, die zwei Anschlüsse am selben Tag gemeldet haben (newest)
//   POST /api/client/seen {op:"label", ls, code}   Server benennen ("" = Namen wieder nehmen), nur Emder
//   POST /api/client/seen {op:"forget", ls}        alles von einem Rohwert löschen, nur Emder
// Emder = sha256 der Hub-Konto-ID wie /api/cap, oder Variable CLIENT_ADMINS / CAP_ADMINS. SEEN_OFF=1 schaltet das Annehmen ab.
//
// Match Guess wird erst gezeigt, wenn es bestätigt ist (23.12.2026): mindestens NEED verschiedene Anschlüsse haben am selben Tag (UTC)
// dasselbe gemeldet. Das gilt für die Aufstellungen eines Tages, für das Ergebnis und für den Support (so hoch, wie ihn zwei Anschlüsse
// gesehen haben). Bis dahin bleibt der bisherige Stand stehen; bei mehreren bestätigten gewinnt der mit den meisten Anschlüssen. Global im
// Wiki und im Discord kommt nicht von hier, sondern vom Mitschnitt des PCs (tools/matchguess/pc). Tests: tools/client/matchguess-test.mjs
import { take, anon } from "../../../chat-api/limit.js";
import { tokenUid, sessionUid, isAdmin, fromHere, sha256 } from "../../../chat-api/token.js";
import { readJson } from "../../../chat-api/body.js";
import { once, addColumns } from "../../../chat-api/once.js";
import { memo } from "../../../chat-api/memo.js";
import { ensure as matches, recount } from "./simdata.js";
const CODES = ["gl", "na", "jp", "tw", "sea", "kr", "cn"];
const KNOWN = { "garena:3019": "gl" }; // 3019: alle drei Testkonten von Emder (Global), Mitschnitte Dezember 2026
const MAX_BODY = 300_000, PER_DAY = 300, MAX_TEAMS = 16, TEAMS_PER_DAY = 1000, MAX_OPEN = 20, DAY = 864e5;
const NEED = 2, SAME = 3, FULL = 20;   // so viele Anschlüsse bestätigen einen Stand, ordnen einen neuen Spielserver einem bekannten zu; ab FULL wird an einem fertigen Tag nichts mehr mitgeschrieben
const MAX_TERM = 99, ROUND = 14;   // Runden laufen 14 Tage, etwa vier im Jahr (alle seit 2025 auf Global und JP, wiki/lib/events*.js). Spätere Tage gibt es nicht
const LATE = 3 * DAY, SPAN = ROUND * DAY + LATE;   // so alt darf ein Mitschnitt sein, und so lange nach ihrem Beginn kann eine Runde noch ankommen (danach schickt das Spiel eine leere Runde 0)
const NEXT = 42 * DAY;   // bisher lagen mindestens zehn Wochen zwischen zwei Runden. Vorher ersetzt nur eine Runde die letzte, die mehr Anschlüsse melden
const LINEUP = 16;   // die ersten 16 Zeichen von fix: dieselben Aufstellungen, ob der Tag noch offen ist oder schon ein Ergebnis hat
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS client_seen_srv (ls TEXT PRIMARY KEY, code TEXT NOT NULL, t INTEGER, auto INTEGER DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS client_seen_mg (ls TEXT NOT NULL, term INTEGER NOT NULL, day INTEGER NOT NULL, fix TEXT NOT NULL, data TEXT NOT NULL,
     sup1 INTEGER DEFAULT 0, sup2 INTEGER DEFAULT 0, sc1 INTEGER DEFAULT 0, sc2 INTEGER DEFAULT 0, t0 INTEGER, t INTEGER,
     PRIMARY KEY (ls, term, day, fix))`,
  // wer (Tageskennung des Anschlusses) welchen Stand gemeldet hat: je Anschluss und Tag zählt ein Stand einmal. day = -1: wer welche Runde
  // von Peak oder Triple Clash gemeldet hat (term = Runde, fix = Art, s1 = der wievielte Anschluss an diesem Tag)
  `CREATE TABLE IF NOT EXISTS client_seen_rep (ls TEXT NOT NULL, term INTEGER NOT NULL, day INTEGER NOT NULL, fix TEXT NOT NULL, k TEXT NOT NULL, t INTEGER,
     PRIMARY KEY (ls, term, day, fix, k))`,
  // ein Team je Gegner und Platz, seine Karten als JSON in `cards` ([[Platz, Karte, Level, Sterne, Resonanz, Training, Memory, Memory-Stufe], …])
  `CREATE TABLE IF NOT EXISTS client_seen_teams (ls TEXT NOT NULL, mode TEXT NOT NULL, season INTEGER NOT NULL, who TEXT NOT NULL, slot INTEGER NOT NULL,
     tier INTEGER, lvl INTEGER, pw INTEGER, genre INTEGER, lib INTEGER, coach INTEGER, coach_lv INTEGER, sup TEXT, fet TEXT, t INTEGER,
     PRIMARY KEY (ls, mode, season, who, slot))`,
  // nur noch gelesen: bis zum 23.12.2026 hatte jede Karte eine eigene Zeile (rund 40 geschriebene Zeilen je Team, jetzt 2)
  `CREATE TABLE IF NOT EXISTS client_seen_cards (ls TEXT NOT NULL, mode TEXT NOT NULL, season INTEGER NOT NULL, who TEXT NOT NULL, slot INTEGER NOT NULL,
     pos INTEGER NOT NULL, card INTEGER NOT NULL, lv INTEGER, star INTEGER, reso INTEGER, train INTEGER, mem INTEGER, mem_lv INTEGER,
     PRIMARY KEY (ls, mode, season, who, slot, pos))`,
  `CREATE INDEX IF NOT EXISTS client_seen_cards_card ON client_seen_cards (ls, mode, season, card)`
];
const OK = `COALESCE(n, ${NEED}) >= ${NEED}`;   // bestätigt; n leer = vor dem 23.12.2026 gespeichert, das bleibt stehen, bis es etwas Neueres gibt
const ensure = once(async db => {
  await db.batch(SCHEMA.map(s => db.prepare(s)));
  await addColumns(db, {
    client_seen_mg: { n: "INTEGER" },   // so viele Anschlüsse haben den Stand am selben Tag gemeldet (Höchstwert)
    client_seen_rep: { s1: "INTEGER", s2: "INTEGER" },   // Support, den dieser Anschluss gesehen hat
    client_seen_teams: { cards: "TEXT" }
  });
  await db.prepare(`CREATE INDEX IF NOT EXISTS client_seen_mg_ok ON client_seen_mg (ls, term, day) WHERE ${OK}`).run();
});
const M = memo(120e3), LONG = memo(600e3, 300);
const json = (d, s = 200, cache = "no-store") => new Response(JSON.stringify(d), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": cache } });
const err = (m, s = 400) => json({ error: m }, s);
const LS = /^[a-z0-9]{1,16}:\d{1,9}$/;

// ---- Spielserver
async function serverMap(db) {
  const rs = await db.prepare(`SELECT ls, code FROM client_seen_srv`).all();
  const map = {}; for (const r of rs.results || []) if (CODES.includes(r.code)) map[r.ls] = r.code;
  return Object.assign(map, KNOWN); // was belegt ist, gewinnt
}
/** Alle Logik-Server derselben Gruppe. */
const groupOf = (map, ls) => (map[ls] ? Object.keys(map).filter(k => map[k] === map[ls]) : [ls]);
// Benennen in einem Zug: der Name und das Kürzel an den Match-Uploads dieses Servers (client_simdata trägt es in einer eigenen Spalte)
async function name(db, ls, cmd) {
  const code = `COALESCE((SELECT code FROM client_seen_srv WHERE ls = ?1), '')`;
  await matches(db);   // legt die Tabelle an, falls noch nie ein Match hochgeladen wurde
  await db.batch([cmd, db.prepare(`UPDATE client_simdata SET srv = ${code} WHERE ls = ?1 AND srv IS NOT ${code}`).bind(ls), recount(db)]);
  M.clear(); LONG.clear();
}

// ---- Prüfen: nur ganze Zahlen in festen Grenzen, alles andere fällt weg
const int = (v, lo, hi) => (Number.isInteger(v) && v >= lo && v <= hi ? v : null);
const ints = (a, max, lo, hi) => (Array.isArray(a) && a.length <= max && a.every(v => int(v, lo, hi) !== null) ? a.slice() : null);
function mgTeam(t) {
  if (!t || typeof t !== "object" || !Array.isArray(t.players) || t.players.length > 7) return null;
  // Grenzen weit über dem, was das Spiel schickt (Runde 6 Global: Schule bis 8, Buff bis 236, Support bis 10.349, Ergebnis bis 5, Laune bis 25 %)
  const o = { school: int(t.school, 1, 30), stage: int(t.stage, 1, 1e7), buff: int(t.buff, 0, 9999), support: int(t.support, 0, 1e8), score: int(t.score, 0, 9),
    power: int(t.power ?? 0, 0, 1e10), genre: int(t.genre ?? -1, -1, 9), players: [] };
  if (Object.values(o).some(v => v === null)) return null;
  for (const p of t.players) {
    const q = { card: int(p && p.card, 1, 99999), mood_id: int(p && p.mood_id, 0, 999), mood_val: int(p && p.mood_val, 0, 1000) };
    if (Object.values(q).some(v => v === null)) return null;
    o.players.push(q);
  }
  return o;
}
function checkMg(b) {
  const c = b.cap; if (!c || typeof c !== "object" || !Array.isArray(c.records) || c.records.length > 2 * ROUND) return null;
  const term = int(c.term, 1, MAX_TERM), t = Date.parse(c.captured);
  if (term === null || !(t > 1.7e12) || t > Date.now() + 36e5 || t < Date.now() - LATE) return null; // nur frische Stände
  const records = [];
  for (const r of c.records) {
    const day = int(r && r.day, 0, 2 * ROUND - 1), a = mgTeam(r && r.team1), z = mgTeam(r && r.team2);
    if (day === null || !a || !z || a.school === z.school) return null;
    if (day < ROUND) records.push({ day, team1: a, team2: z });
  }
  if (!records.length || new Set(records.map(r => r.day)).size !== records.length) return null;
  return { term, t, records };
}
function checkOpp(b) {
  const season = int(b.season, 0, 9999), day = int(b.t, 1.7e9, 4e9);
  if (!["peak", "tc"].includes(b.mode) || season === null || day === null || day * 1000 > Date.now() + 864e5 || !Array.isArray(b.teams) || !b.teams.length || b.teams.length > MAX_TEAMS) return null;
  const teams = [], keys = new Set();
  for (const t of b.teams) {
    if (!t || typeof t !== "object" || typeof t.who !== "string" || !/^[0-9a-f]{5}$/.test(t.who)) return null;
    const o = { who: t.who, slot: int(t.slot, 0, 2), tier: int(t.tier, 0, 5), lvl: int(t.lvl, 0, 999), pw: int(t.pw, 0, 1e9), genre: int(t.genre ?? -1, -1, 9), lib: int(t.lib ?? 0, 0, 9),
      coach: ints(t.coach, 2, 0, 1e6), sup: ints(t.sup || [], 6, 0, 1e6), fet: ints(t.fet || [], 40, 0, 1e7), cards: [] };
    if (Object.values(o).some(v => v === null) || o.coach.length !== 2 || !Array.isArray(t.cards) || t.cards.length < 6 || t.cards.length > 13) return null;
    const LIM = [[0, 12], [1, 99999], [0, 999], [0, 99], [0, 99], [0, 99], [0, 1e7], [0, 999]]; // Platz, Karte, Level, Sterne, Resonanz, Training, Memory, Memory-Stufe
    for (const c of t.cards) {
      if (!Array.isArray(c) || c.length !== 8 || c.some((v, i) => int(v, LIM[i][0], LIM[i][1]) === null)) return null;
      o.cards.push(c.slice());
    }
    if (new Set(o.cards.map(c => c[0])).size !== o.cards.length || keys.has(o.who + ":" + o.slot)) return null;
    keys.add(o.who + ":" + o.slot);
    teams.push(o);
  }
  return { mode: b.mode, season, t: day, teams };
}

// → {srv, more}: Kürzel des Servers und wie viele Stände dieser Anschluss heute zum ersten Mal meldet
async function saveMg(db, ls, who, m, map) {
  const now = Date.now(), today = now - now % DAY, last = Math.max(...m.records.map(r => r.day)), rows = [];
  for (const r of m.records) {
    const side = t => ({ school: t.school, stage: t.stage, buff: t.buff, power: t.power, genre: t.genre, players: t.players });
    const x = JSON.stringify({ team1: side(r.team1), team2: side(r.team2) }), sup = [r.team1.support, r.team2.support], sc = [r.team1.score, r.team2.score], done = sc[0] + sc[1] > 0;
    // fix = Kennung der Aufstellungen. Ein Tag mit Ergebnis ist fertig: Support und Ergebnis gehören dann dazu (bei allen gleich). Vorher wächst der Support noch.
    // t = ein Zeitpunkt, zu dem dieser Tag der jüngste war (daraus rechnet auto.py, wann die Runde begann)
    rows.push({ d: r.day, f: (await sha256(r.day + "|" + x)).slice(0, LINEUP) + (done ? "|" + [...sup, ...sc] : ""), x, a: sup[0], b: sup[1], p: sc[0], q: sc[1], o: done ? 0 : 1, t: m.t - (last - r.day) * DAY });
  }
  const J = `(SELECT ${["d", "f", "x", "a", "b", "p", "q", "o", "t"].map(k => `json_extract(value, '$.${k}') AS ${k}`).join(", ")} FROM json_each(?3)) j`;
  const all = JSON.stringify(rows), mates = JSON.stringify(groupOf(map, ls));
  // heutige Meldungen zum Stand j, über alle Logik-Server der Gruppe (CROSS JOIN: genau in dieser Reihenfolge, über den Schlüssel)
  const same = r => `json_each(?4) l${r} CROSS JOIN client_seen_rep ${r} ON ${r}.ls = l${r}.value AND ${r}.term = ?2 AND ${r}.day = j.d AND ${r}.fix = j.f AND ${r}.t >= ?5`;
  const fits = `excluded.t > t AND excluded.t < COALESCE(t0, t) + ${DAY}`;   // ein Tag ist einen Tag lang der jüngste: so weit darf t höchstens hinter der ersten Meldung liegen
  const more = (await db.batch([
    // 1. wer hat was gemeldet
    db.prepare(`INSERT INTO client_seen_rep (ls, term, day, fix, k, t, s1, s2) SELECT ?1, ?2, d, f, ?4, ?5, a, b FROM ${J}
      WHERE o OR NOT EXISTS (SELECT 1 FROM client_seen_mg m WHERE m.ls = ?1 AND m.term = ?2 AND m.day = j.d AND m.fix = j.f AND m.n >= ${FULL})
      ON CONFLICT(ls, term, day, fix, k) DO UPDATE SET s1 = excluded.s1, s2 = excluded.s2 WHERE excluded.s1 + excluded.s2 > client_seen_rep.s1 + client_seen_rep.s2`).bind(ls, m.term, all, who, now),
    // 2. die Stände, n = so viele verschiedene Anschlüsse haben ihn heute gemeldet (IPv4 und IPv6 getrennt, ein Anschluss hat oft beides)
    db.prepare(`INSERT INTO client_seen_mg (ls, term, day, fix, data, sup1, sup2, sc1, sc2, t0, t, n) SELECT ?1, ?2, d, f, x, CASE WHEN o THEN 0 ELSE a END, CASE WHEN o THEN 0 ELSE b END, p, q, ?7, t,
        COALESCE((SELECT MAX(z) FROM (SELECT COUNT(DISTINCT r.k) AS z FROM ${same("r")} GROUP BY substr(r.k, 1, 1))), 0) FROM ${J} WHERE true
      ON CONFLICT(ls, term, day, fix) DO UPDATE SET n = MAX(COALESCE(n, 0), excluded.n), t = CASE WHEN ${fits} THEN excluded.t ELSE t END
      WHERE excluded.n >= ${NEED} AND (excluded.n > COALESCE(n, 0) OR (day = ?6 AND ${fits}))`).bind(ls, m.term, all, mates, today, last, now),
    // 3. Support des offenen Tages: der höchste, den ein zweiter Anschluss auf beiden Seiten mindestens so hoch gesehen hat (ab fünf Meldungen am selben Tag: zwei weitere)
    db.prepare(`INSERT INTO client_seen_mg (ls, term, day, fix, data, sup1, sup2) SELECT ?1, ?2, d, f, x, s1, s2 FROM (SELECT j.d, j.f, j.x, r.s1, r.s2, ROW_NUMBER() OVER (PARTITION BY j.d ORDER BY r.s1 + r.s2 DESC) AS nr
        FROM ${J} CROSS JOIN client_seen_mg m ON m.ls = ?1 AND m.term = ?2 AND m.day = j.d AND m.fix = j.f CROSS JOIN ${same("r")} AND r.s1 + r.s2 > m.sup1 + m.sup2
        WHERE j.o AND (SELECT COUNT(*) FROM (SELECT 1 FROM ${same("q")} AND q.k != r.k AND q.s1 >= r.s1 AND q.s2 >= r.s2 LIMIT 2)) > (SELECT COUNT(*) FROM (SELECT 1 FROM ${same("p")} LIMIT 5)) / 5) WHERE nr = 1
      ON CONFLICT(ls, term, day, fix) DO UPDATE SET sup1 = excluded.sup1, sup2 = excluded.sup2`).bind(ls, m.term, all, mates, today)
  ]))[0].meta.changes;
  if (map[ls]) return { srv: map[ls], more };
  // Hat ein neuer Spielserver Tage, die ein benannter genauso hat, und keinen anderen bestätigten, gehört er zu dessen Gruppe
  const rs = await db.prepare(`SELECT m.ls AS ls, SUM(m.data = x.data AND x.n >= ${SAME}) AS same, SUM(m.data != x.data) AS other FROM client_seen_mg x JOIN client_seen_mg m ON m.ls IN (SELECT value FROM json_each(?3)) AND m.term = x.term AND m.day = x.day
    WHERE x.ls = ?1 AND x.term = ?2 AND COALESCE(x.n, ${NEED}) >= ${NEED} AND x.n >= ${NEED} AND COALESCE(m.n, ${NEED}) >= ${NEED} GROUP BY m.ls`).bind(ls, m.term, JSON.stringify(Object.keys(map))).all();
  const hit = (rs.results || []).filter(x => x.same), codes = new Set(hit.map(x => map[x.ls]));
  if (codes.size !== 1 || hit.some(x => x.other)) return { srv: "", more };
  const code = [...codes][0];
  await name(db, ls, db.prepare(`INSERT INTO client_seen_srv (ls, code, t, auto) VALUES (?, ?, ?, 1) ON CONFLICT(ls) DO NOTHING`).bind(ls, code, now));
  return { srv: code, more };
}

async function saveOpp(db, ls, o, who, map) {
  const COLS = ["tier", "lvl", "pw", "genre", "lib", "coach", "coach_lv", "sup", "fet", "cards"], j = k => `json_extract(value, '$.${k}')`, all = f => COLS.map(f).join(", ");
  const teams = JSON.stringify(o.teams.map(t => ({ who: t.who, slot: t.slot, tier: t.tier, lvl: t.lvl, pw: t.pw, genre: t.genre, lib: t.lib, coach: t.coach[0], coach_lv: t.coach[1],
    sup: JSON.stringify(t.sup), fet: JSON.stringify(t.fet), cards: JSON.stringify(t.cards) })));
  const now = Date.now(), rep = `json_each(?6) l CROSS JOIN client_seen_rep r ON r.ls = l.value AND r.term = ?2 AND r.day = -1 AND r.fix = ?3`;
  await db.batch([
    // der wievielte Anschluss heute diese Runde meldet (IPv4 und IPv6 getrennt). Ist sie einmal bestätigt, muss sich das niemand mehr merken
    db.prepare(`INSERT INTO client_seen_rep (ls, term, day, fix, k, t, s1) SELECT ?1, ?2, -1, ?3, ?4, ?5, 1 + (SELECT COUNT(DISTINCT r.k) FROM ${rep} WHERE r.t >= ?7 AND r.k != ?4 AND substr(r.k, 1, 1) = substr(?4, 1, 1))
      WHERE NOT EXISTS (SELECT 1 FROM ${rep} WHERE r.s1 >= ${NEED}) ON CONFLICT DO NOTHING`).bind(ls, o.season, o.mode, who, now, JSON.stringify(groupOf(map, ls)), now - now % DAY),
    // Je Gegner und Team gilt der neueste Stand. Unverändert am selben Tag noch einmal gesehen = nichts zu schreiben
    db.prepare(`INSERT INTO client_seen_teams (ls, mode, season, who, slot, t, ${COLS}) SELECT ?1, ?2, ?3, ${j("who")}, ${j("slot")}, ?4, ${all(j)} FROM json_each(?5) WHERE true
      ON CONFLICT(ls, mode, season, who, slot) DO UPDATE SET t = excluded.t, ${all(c => `${c} = excluded.${c}`)}
      WHERE excluded.t >= client_seen_teams.t AND (excluded.t, ${all(c => "excluded." + c)}) IS NOT (client_seen_teams.t, ${all(c => "client_seen_teams." + c)})`).bind(ls, o.mode, o.season, Math.min(o.t, Math.floor(Date.now() / 1000)), teams),
    // Karten desselben Teams aus der Zeit mit einer Zeile je Karte
    db.prepare(`DELETE FROM client_seen_cards WHERE rowid IN (SELECT c.rowid FROM json_each(?4) x CROSS JOIN client_seen_teams t ON t.ls = ?1 AND t.mode = ?2 AND t.season = ?3 AND t.who = json_extract(x.value, '$.who') AND t.slot = json_extract(x.value, '$.slot')
      CROSS JOIN client_seen_cards c ON c.ls = t.ls AND c.mode = t.mode AND c.season = t.season AND c.who = t.who AND c.slot = t.slot WHERE t.cards IS NOT NULL)`).bind(ls, o.mode, o.season, teams)
  ]);
}

async function upload(req, env, db, b) {
  if (env.SEEN_OFF === "1") return err("off", 503);
  if (b.hfhseen !== 1) return err("format");
  if (b.kind !== "mg" && b.kind !== "opp") return err("kind");
  const ls = String(b.ls || ""); if (!LS.test(ls)) return err("server");
  const got = b.kind === "mg" ? checkMg(b) : checkOpp(b);
  if (!got) return err("content");
  const who = await anon(req, db, "seen"), t = await take(db, who, "seen", PER_DAY); if (!t) return err("limit", 429);
  return t.run(async () => {
    const map = await serverMap(db), id = ((req.headers.get("cf-connecting-ip") || "").includes(":") ? "6" : "4") + who;
    if (b.kind === "mg") {
      const { srv, more } = await saveMg(db, ls, id, got, map);
      if (more > 1) await take(db, who, "seen", 1e9, DAY, more - 1);   // eine Meldung kann 14 neue Stände bringen: die zählen einzeln mit
      return json({ ok: true, srv });
    }
    const n = await take(db, who, "seen-teams", TEAMS_PER_DAY, DAY, got.teams.length); if (!n) return err("limit", 429);
    await n.run(() => saveOpp(db, ls, got, id, map));
    return json({ ok: true, srv: map[ls] || "" });
  });
}

// ---- Lesen (für alle gleich, darum kurz im Speicher der Instanz: chat-api/memo.js)
const lsOf = (map, srv) => (CODES.includes(srv) ? Object.keys(map).filter(k => map[k] === srv) : LS.test(srv) ? [srv] : []);

async function servers(db) {
  const map = await serverMap(db), list = {}, add = ls => (list[ls] = list[ls] || { ls, code: map[ls] || "", days: 0, wait: 0, teams: 0, last: 0 });
  Object.keys(map).forEach(add);
  const [a, b] = await db.batch([
    db.prepare(`SELECT ls, COUNT(DISTINCT CASE WHEN ${OK} THEN term * 100 + day END) AS n, COUNT(DISTINCT term * 100 + day) AS seen, MAX(t) AS t FROM client_seen_mg GROUP BY ls`),
    db.prepare(`SELECT ls, COUNT(*) AS n, MAX(t) AS t FROM client_seen_teams GROUP BY ls`)]);
  for (const r of a.results || []) { const x = add(r.ls); x.days = r.n; x.wait = r.seen - r.n; x.last = Math.max(x.last, r.t || 0); }
  for (const r of b.results || []) { const x = add(r.ls); x.teams = r.n; x.last = Math.max(x.last, (r.t || 0) * 1000); }
  // unbenannte Server: nur die mit den meisten Daten (jede Meldung kann eine neue Nummer nennen)
  const all = Object.values(list), open = new Set(all.filter(x => !x.code).sort((x, y) => y.days - x.days || y.teams - x.teams).slice(MAX_OPEN));
  return { codes: CODES, map, list: all.filter(x => !open.has(x)).sort((x, y) => (x.code || "~" + x.ls).localeCompare(y.code || "~" + y.ls)) };
}

// Zwei Anschlüsse, die sich absprechen, bestätigen sich auch Erfundenes. Darum entscheidet, was mehr Anschlüsse melden: echte Tage, die drei
// oder mehr melden, verdeckt niemand. Andichten lassen sich einem Server nur Tage und Ergebnisse, die noch kein anderer melden kann
async function matchGuess(db) {
  const map = await serverMap(db), groups = {}, servers = {}, picks = [], start = r => r.t0 - r.day * DAY, lineup = r => r.fix.slice(0, LINEUP);   // start: früher begann die Runde nicht, wenn der Tag echt ist
  // jeder Stand einmal je Gruppe (g = Kürzel oder Rohwert), auch wenn ihn mehrere Logik-Server melden. Benannte Gruppen zuerst, dann die mit den meisten Anschlüssen
  const rs = await db.prepare(`SELECT COALESCE(json_extract(?2, '$."' || ls || '"'), ls) AS g, term, day, fix, MAX(sc1 + sc2 > 0) AS done, MIN(COALESCE(t0, t)) AS t0, MAX(t) AS t,
      MAX(COALESCE(n, (SELECT COUNT(*) FROM client_seen_rep r WHERE r.ls = m.ls AND r.term = m.term AND r.day = m.day AND r.fix = m.fix))) AS n
    FROM client_seen_mg m WHERE ${OK} AND t > ?1 GROUP BY g, term, day, fix ORDER BY instr(g, ':') > 0, n DESC, t DESC LIMIT 3000`).bind(Date.now() - 400 * DAY, JSON.stringify(map)).all();
  // je Gruppe und Nummer die Runden. Der Stand mit den meisten Anschlüssen sagt, wann eine war, die übrigen kommen dazu, wenn es zeitlich passt
  for (const r of rs.results || []) {
    const g = (groups[r.g] ||= {})[r.term] ||= []; let s = g.find(x => Math.abs(start(r) - x.start) < SPAN);
    if (!s) g.push(s = { term: r.term, start: start(r), n: r.n, rows: [] }); s.rows.push(r);
  }
  for (const [key, g] of Object.entries(groups)) {
    const s = Object.values(g).flat().sort((a, b) => a.start - b.start).reduce((a, b) => (b.start >= a.start + NEXT || b.n > a.n ? b : a)), days = {};   // die jüngste Runde
    // je Tag die Aufstellungen mit den meisten Anschlüssen, und davon der Stand mit Ergebnis, sobald es einen gibt
    for (const r of s.rows) { const d = days[r.day]; if (!d || (lineup(r) === lineup(d) && r.done && !d.done)) days[r.day] = r; }
    // Es ist immer nur der jüngste Tag offen: was nach einem offenen Tag käme und weniger Anschlüsse melden, gibt es noch nicht
    const all = Object.values(days); picks.push(...all.filter(d => !all.some(o => !o.done && o.day < d.day && o.n > d.n)));
    servers[key] = { term: s.term, captured: 0, reports: 0, records: [] };
  }
  if (!picks.length) return { map, servers };
  // Aufstellungen, Ergebnis und Support, vom Logik-Server mit dem höchsten Support
  const data = await db.prepare(`SELECT j.key AS i, m.data, m.sup1, m.sup2, m.sc1, m.sc2 FROM json_each(?) j CROSS JOIN client_seen_mg m ON m.rowid = (SELECT x.rowid FROM json_each(j.value, '$[0]') l
      CROSS JOIN client_seen_mg x ON x.ls = l.value AND x.term = json_extract(j.value, '$[1]') AND x.day = json_extract(j.value, '$[2]') AND x.fix = json_extract(j.value, '$[3]') ORDER BY x.sc1 + x.sc2 > 0 DESC, x.sup1 + x.sup2 DESC LIMIT 1)`)
    .bind(JSON.stringify(picks.map(p => [lsOf(map, p.g), p.term, p.day, p.fix]))).all();
  for (const r of data.results || []) {
    const p = picks[r.i], x = JSON.parse(r.data), o = servers[p.g]; o.captured = Math.max(o.captured, p.t); o.reports = Math.max(o.reports, p.n);
    o.records.push({ day: p.day, reports: p.n, team1: { ...x.team1, support: r.sup1, score: r.sc1 }, team2: { ...x.team2, support: r.sup2, score: r.sc2 } });
  }
  for (const [key, o] of Object.entries(servers)) { if (!o.records.length) delete servers[key]; o.records.sort((a, b) => a.day - b.day); o.captured = new Date(o.captured).toISOString().slice(0, 19) + "Z"; }
  return { map, servers };
}
// srv = Kürzel oder Rohwert (dann die Gruppe, zu der er gehört), leer = alle
const mgOf = ({ map, servers }, srv) => { const key = map[srv] || srv; return { servers: !srv ? servers : servers[key] ? { [key]: servers[key] } : {} }; };

const noUsage = (srv, mode, season) => ({ srv, mode, season, teams: 0, players: 0, updated: 0, cards: [], coaches: [], genres: {}, tiers: {} });
/** Welche Runden es je Spielserver und Art gibt (n Teams, ok = bestätigt): nur sie werden gezählt und gemerkt, alles andere hat keine Daten. */
const seasons = db => LONG.get(db, "seasons", async () => {
  const have = {}; for (const r of (await db.prepare(`SELECT ls, mode, season, COUNT(*) AS n, EXISTS (SELECT 1 FROM client_seen_rep r WHERE r.ls = t.ls AND r.term = t.season AND r.day = -1 AND r.fix = t.mode AND r.s1 >= ${NEED}) AS ok
    FROM client_seen_teams t GROUP BY ls, mode, season`).all()).results || []) (have[r.ls + "|" + r.mode] ||= []).push(r);
  return { map: await serverMap(db), have };
});
/** Die Runde, die ohne season gezeigt wird: die neueste bestätigte. Hat noch keine zwei Anschlüsse (Stand von früher, nur ein Nutzer auf diesem
 *  Server), dann die neueste, die mindestens ein Viertel so viele Teams hat wie die größte: eine einzelne Meldung reicht dafür nicht. */
function newest(rows) {
  const by = new Map(); for (const r of rows) { const x = by.get(r.season) || { season: r.season, n: 0, ok: 0 }; x.n += r.n; x.ok ||= r.ok; by.set(r.season, x); }
  const all = [...by.values()], sure = all.filter(x => x.ok), most = Math.max(0, ...all.map(x => x.n));
  return Math.max(0, ...(sure.length ? sure : all.filter(x => x.n * 4 >= most)).map(x => x.season));
}
async function usage(db, { list, srv, mode, season, tier }) {
  const ls = JSON.stringify(list), IN = `ls IN (SELECT value FROM json_each(?1)) AND mode = ?2`;
  const x = (k, n) => `json_extract(value, '$[${k}]') AS ${n}`, T = `FROM client_seen_teams WHERE ${IN} AND season = ?3 AND (?4 = 0 OR tier = ?4)`;
  // Karten: als JSON am Team, bei älteren Teams je Karte eine Zeile
  const C = `SELECT ${x(0, "pos")}, ${x(1, "card")}, ${x(2, "lv")}, ${x(3, "star")}, ${x(4, "reso")}, ${x(6, "mem")} FROM (SELECT cards ${T} AND cards IS NOT NULL) t, json_each(t.cards)
    UNION ALL SELECT c.pos, c.card, c.lv, c.star, c.reso, c.mem FROM (SELECT ls, mode, season, who, slot ${T} AND cards IS NULL) t CROSS JOIN client_seen_cards c USING (ls, mode, season, who, slot)`;
  const [groups, who, cards] = (await db.batch([
    db.prepare(`SELECT tier, genre, coach, COUNT(*) AS n, MAX(t) AS t FROM client_seen_teams WHERE ${IN} AND season = ?3 GROUP BY tier, genre, coach`).bind(ls, mode, season),
    db.prepare(`SELECT COUNT(DISTINCT who) AS n ${T}`).bind(ls, mode, season, tier),
    // erst je Karte und Memory, dann je Karte: mem kommt aus der Zeile mit dem größten memN
    db.prepare(`SELECT card, SUM(n) AS n, SUM(st) AS st, SUM(lv) AS lv, SUM(star) AS star, SUM(reso) AS reso, MAX(CASE WHEN mem > 0 THEN n ELSE 0 END) AS memN, mem
      FROM (SELECT card, mem, COUNT(*) AS n, SUM(pos < 7) AS st, SUM(lv) AS lv, SUM(star) AS star, SUM(reso) AS reso FROM (${C}) GROUP BY card, mem) GROUP BY card ORDER BY 2 DESC, card LIMIT 400`).bind(ls, mode, season, tier)
  ])).map(r => r.results || []);
  const mine = groups.filter(r => !tier || r.tier === tier), r1 = v => Math.round(v * 10) / 10;
  const count = (rows, k) => rows.reduce((o, r) => { o[r[k]] = (o[r[k]] || 0) + r.n; return o; }, {}), teams = mine.reduce((n, r) => n + r.n, 0);
  if (!teams) return noUsage(srv, mode, season);
  return { srv, mode, season, tier, teams, players: who[0].n, updated: Math.max(...mine.map(r => r.t || 0)) * 1000,
    cards: cards.map(r => ({ id: r.card, n: r.n, st: r.st, lv: r1(r.lv / r.n), star: r1(r.star / r.n), reso: r1(r.reso / r.n), mem: r.memN ? r.mem : 0, memN: r.memN })),
    coaches: Object.entries(count(mine.filter(r => r.coach > 0), "coach")).map(([id, n]) => ({ id: +id, n })).sort((a, b) => b.n - a.n).slice(0, 40), genres: count(mine, "genre"), tiers: count(groups, "tier") };
}
async function read(req, db, q) {
  if (q.get("servers")) return await LONG.reply(req, db, "servers", () => servers(db), "public, max-age=300");
  if (q.get("mg")) {
    const srv = q.get("srv") || "", all = await M.get(db, "mg", () => matchGuess(db)), known = CODES.includes(srv) || (LS.test(srv) && (all.map[srv] || all.servers[srv]));
    return await M.reply(req, db, "mg:" + (known ? srv : srv && "?"), async () => mgOf(all, known ? srv : srv && "?"), "public, max-age=120");
  }
  if (!q.get("usage")) return err("what");
  const srv = String(q.get("srv") || "gl"), mode = q.get("mode") === "tc" ? "tc" : "peak", tier = int(+q.get("tier"), 1, 5) || 0;
  const { map, have } = await seasons(db), list = lsOf(map, srv), all = list.flatMap(ls => have[ls + "|" + mode] || []), season = int(+q.get("season"), 1, 9999) || newest(all);
  if (!all.some(r => r.season === season)) return json(noUsage(srv.slice(0, 40), mode, season), 200, "public, max-age=300");
  return await LONG.reply(req, db, ["usage", srv, mode, season, tier].join("|"), () => usage(db, { list, srv, mode, season, tier }), "public, max-age=300");
}

export async function onRequest({ request: req, env }) {
  const db = env.ACCOUNTS_DB; if (!db) return err("off", 503);
  try {
    await ensure(db);
    if (req.method === "GET") return await read(req, db, new URL(req.url).searchParams);
    if (req.method !== "POST") return err("method", 405);
    let peek; try { peek = await readJson(req, MAX_BODY); } catch (e) { return e.message === "too_big" ? err("size", 413) : err("format"); }
    if (!peek.op) return await upload(req, env, db, peek);
    if (!fromHere(req)) return err("origin", 403);
    if (!await isAdmin(await tokenUid(req, db), env) && !await isAdmin(await sessionUid(req, db), env)) return err("forbidden", 403);
    const ls = String(peek.ls || ""); if (!LS.test(ls)) return err("server");
    if (peek.op === "label") {
      const code = String(peek.code || "");
      if (KNOWN[ls]) return err("known");
      if (code && !CODES.includes(code)) return err("code");
      await name(db, ls, code ? db.prepare(`INSERT INTO client_seen_srv (ls, code, t, auto) VALUES (?, ?, ?, 0) ON CONFLICT(ls) DO UPDATE SET code = excluded.code, t = excluded.t, auto = 0`).bind(ls, code, Date.now())
        : db.prepare(`DELETE FROM client_seen_srv WHERE ls = ?`).bind(ls));
      return json({ ok: true });
    }
    if (peek.op === "forget") {
      await db.batch(["client_seen_mg", "client_seen_rep", "client_seen_teams", "client_seen_cards"].map(t => db.prepare(`DELETE FROM ${t} WHERE ls = ?`).bind(ls)));
      M.clear(); LONG.clear();
      return json({ ok: true });
    }
    return err("op");
  } catch (e) {
    console.log("seen:", String(e && e.message || e).slice(0, 200)); return err("server", 500);
  }
}
