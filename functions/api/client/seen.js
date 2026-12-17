// "Teams der anderen" aus den Mitschnitten des HFH Client, getrennt nach Spielserver (17.12.2026, Emders Wunsch).
// Der Client liest auf Garena nur mit. Drei Pakete enthalten Teams, die nicht die eigenen sind: Match Guess (beide
// Schulteams jedes Tages, für alle auf einem Spielserver gleich, zwischen den Servern verschieden) und die Lobbys von
// Peak Challenge und Triple Clash (Teams der angebotenen Gegner). Der Client baut daraus auf dem PC eine Liste aus
// Zahlen (Erlaubt-Liste, hfh_client_seen.py) und schickt sie hierher, zusammen mit dem Spielserver des Logins
// (hfh_client_server.py: "<operator>:<Nummer des Logik-Servers>", z. B. garena:3019).
//
// Was ankommt: keine Namen, keine Spieler-IDs, kein Club, kein genauer Rang. "who" = die ersten 5 Hex-Stellen eines
// Hashes der Spieler-ID (rund eine Million Werte, je Wert etwa 20.000 mögliche IDs): damit derselbe Gegner einmal zählt,
// egal wie viele ihn sehen; zurückrechnen lässt er sich nicht. Hier wird nichts zugeordnet: kein Konto, keine IP
// (nur ein Tageshash fürs Limit und dafür, dass ein Anschluss einen Match-Guess-Stand nur einmal bestätigt).
// Alles wird neu aus geprüften Zahlen aufgebaut, unbekannte Felder fallen weg.
//
// Spielserver: Kürzel gl, na, jp, tw, sea, kr, cn. Bekannt ist, was in KNOWN steht oder was Emder benannt hat
// (client_seen_srv). Ein noch unbenannter Server wird unter seinem Rohwert geführt, bis er benannt ist; meldet er
// denselben Match-Guess-Tag wie ein benannter Server, gehört er zur selben Gruppe und bekommt dessen Kürzel von selbst.
//
//   POST /api/client/seen                      JSON {hfhseen:1, kind:"mg"|"opp", ver, ls, ...} (ohne Anmeldung)
//   GET  /api/client/seen?servers=1            {codes, map:{ls:Kürzel}, list:[{ls, code, days, teams, last}]}
//   GET  /api/client/seen?mg=1[&srv=na]        {servers:{<Kürzel|ls>:{term, captured, records:[...], reports}}}
//                                              Format wie tools/matchguess/capture/term<N>.json; je Tag der Stand, den
//                                              die meisten Anschlüsse gemeldet haben
//   GET  /api/client/seen?usage=1&srv=gl&mode=peak|tc[&season=N][&tier=1..5]
//                                              {teams, players, cards:[{id,n,st,lv,star,reso,mem,memN}], coaches, genres}
//   POST /api/client/seen {op:"label", ls, code}   Server benennen ("" = Namen wieder nehmen), nur Emder
//   POST /api/client/seen {op:"forget", ls}        alles von einem Rohwert löschen, nur Emder
// Emder = sha256 der Hub-Konto-ID wie /api/cap, oder Variable CLIENT_ADMINS / CAP_ADMINS. SEEN_OFF=1 schaltet das Annehmen ab.
const ADMIN_H = ["7f9e6da2a01dbb2eb6e7eca5e51286cf4d4e91d56a447221302d1d2f04c0d720"];
const CODES = ["gl", "na", "jp", "tw", "sea", "kr", "cn"];
const KNOWN = { "garena:3019": "gl" }; // 3019: alle drei Testkonten von Emder (Global), Mitschnitte Dezember 2026
const MAX_BODY = 300_000, PER_DAY = 300, MAX_DAYS = 40, MAX_TEAMS = 16;
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS client_seen_srv (ls TEXT PRIMARY KEY, code TEXT NOT NULL, t INTEGER, auto INTEGER DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS client_seen_mg (ls TEXT NOT NULL, term INTEGER NOT NULL, day INTEGER NOT NULL, fix TEXT NOT NULL, data TEXT NOT NULL,
     sup1 INTEGER DEFAULT 0, sup2 INTEGER DEFAULT 0, sc1 INTEGER DEFAULT 0, sc2 INTEGER DEFAULT 0, t0 INTEGER, t INTEGER,
     PRIMARY KEY (ls, term, day, fix))`,
  // wer (Tageshash des Anschlusses) welchen Stand gemeldet hat: je Anschluss und Tag zählt ein Stand einmal
  `CREATE TABLE IF NOT EXISTS client_seen_rep (ls TEXT NOT NULL, term INTEGER NOT NULL, day INTEGER NOT NULL, fix TEXT NOT NULL, k TEXT NOT NULL, t INTEGER,
     PRIMARY KEY (ls, term, day, fix, k))`,
  `CREATE TABLE IF NOT EXISTS client_seen_teams (ls TEXT NOT NULL, mode TEXT NOT NULL, season INTEGER NOT NULL, who TEXT NOT NULL, slot INTEGER NOT NULL,
     tier INTEGER, lvl INTEGER, pw INTEGER, genre INTEGER, lib INTEGER, coach INTEGER, coach_lv INTEGER, sup TEXT, fet TEXT, t INTEGER,
     PRIMARY KEY (ls, mode, season, who, slot))`,
  `CREATE TABLE IF NOT EXISTS client_seen_cards (ls TEXT NOT NULL, mode TEXT NOT NULL, season INTEGER NOT NULL, who TEXT NOT NULL, slot INTEGER NOT NULL,
     pos INTEGER NOT NULL, card INTEGER NOT NULL, lv INTEGER, star INTEGER, reso INTEGER, train INTEGER, mem INTEGER, mem_lv INTEGER,
     PRIMARY KEY (ls, mode, season, who, slot, pos))`,
  `CREATE INDEX IF NOT EXISTS client_seen_cards_card ON client_seen_cards (ls, mode, season, card)`,
  `CREATE TABLE IF NOT EXISTS client_seen_rate (k TEXT PRIMARY KEY, n INTEGER, day TEXT)`
];
let schemaOk = null;
const ensure = db => schemaOk || (schemaOk = db.batch(SCHEMA.map(s => db.prepare(s))).catch(e => { schemaOk = null; throw e; }));
const json = (d, s = 200, cache = "no-store") => new Response(JSON.stringify(d), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": cache } });
const err = (m, s = 400) => json({ error: m }, s);
async function sha256(s) { const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, "0")).join(""); }
const LS = /^[a-z0-9]{1,16}:\d{1,9}$/;

async function tokenUid(req, db) {
  const m = /^Bearer\s+([\w-]{20,100})$/.exec(req.headers.get("authorization") || ""); if (!m) return null;
  const r = await db.prepare(`SELECT uid FROM client_tokens WHERE th = ?`).bind(await sha256(m[1])).first().catch(() => null);
  return r ? r.uid : null;
}
function cookie(req, name) {
  for (const p of (req.headers.get("cookie") || "").split(/;\s*/)) { const i = p.indexOf("="); if (i > 0 && p.slice(0, i) === name) return decodeURIComponent(p.slice(i + 1)); }
  return "";
}
async function sessionUid(req, db) {
  const tok = cookie(req, "hfh_s"); if (!tok || tok.length > 100) return null;
  const row = await db.prepare(`SELECT uid, expires FROM sessions WHERE th = ?`).bind(await sha256(tok)).first().catch(() => null);
  return row && row.expires >= Date.now() ? row.uid : null;
}
async function adminUid(uid, env) {
  if (!uid) return false;
  const extra = String(env.CLIENT_ADMINS || env.CAP_ADMINS || "").split(",").map(x => x.trim()).filter(Boolean);
  return extra.includes(uid) || ADMIN_H.includes(await sha256(uid));
}

// ---- Spielserver
async function serverMap(db) {
  const rs = await db.prepare(`SELECT ls, code FROM client_seen_srv`).all().catch(() => ({ results: [] }));
  const map = {}; for (const r of rs.results || []) if (CODES.includes(r.code)) map[r.ls] = r.code;
  return Object.assign(map, KNOWN); // was belegt ist, gewinnt
}
async function relabel(db, ls, code) {
  // Match-Uploads (client_simdata) tragen das Kürzel in einer eigenen Spalte: alte Zeilen dieses Servers nachziehen
  await db.prepare(`UPDATE client_simdata SET srv = ? WHERE ls = ?`).bind(code, ls).run().catch(() => null);
}

// ---- Prüfen: nur ganze Zahlen in festen Grenzen, alles andere fällt weg
const int = (v, lo, hi) => (Number.isInteger(v) && v >= lo && v <= hi ? v : null);
const ints = (a, max, lo, hi) => (Array.isArray(a) && a.length <= max && a.every(v => int(v, lo, hi) !== null) ? a.slice() : null);
function mgTeam(t) {
  if (!t || typeof t !== "object" || !Array.isArray(t.players) || t.players.length > 7) return null;
  const o = { school: int(t.school, 1, 99), stage: int(t.stage, 1, 1e7), buff: int(t.buff, 0, 1e6), support: int(t.support, 0, 1e9), score: int(t.score, 0, 99),
    power: int(t.power ?? 0, 0, 1e10), genre: int(t.genre ?? -1, -1, 9), players: [] };
  if (Object.values(o).some(v => v === null)) return null;
  for (const p of t.players) {
    const q = { card: int(p && p.card, 1, 99999), mood_id: int(p && p.mood_id, 0, 9999), mood_val: int(p && p.mood_val, 0, 10000) };
    if (Object.values(q).some(v => v === null)) return null;
    o.players.push(q);
  }
  return o;
}
function checkMg(b) {
  const c = b.cap; if (!c || typeof c !== "object" || !Array.isArray(c.records) || !c.records.length || c.records.length > MAX_DAYS) return null;
  const term = int(c.term, 1, 9999), t = Date.parse(c.captured);
  if (term === null || !(t > 1.7e12) || t > Date.now() + 36e5 || t < Date.now() - 3 * 864e5) return null; // nur frische Stände
  const records = [];
  for (const r of c.records) {
    const day = int(r && r.day, 0, 99), a = mgTeam(r && r.team1), z = mgTeam(r && r.team2);
    if (day === null || !a || !z || a.school === z.school) return null;
    records.push({ day, team1: a, team2: z });
  }
  if (new Set(records.map(r => r.day)).size !== records.length) return null;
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

async function limit(req, env, db) {
  const day = new Date().toISOString().slice(0, 10);
  const ip = await sha256((req.headers.get("cf-connecting-ip") || "?") + "|" + day + "|" + (env.SIMDATA_SALT || "hfh-sim"));
  const r = await db.prepare(`SELECT n, day FROM client_seen_rate WHERE k = ?`).bind(ip).first();
  if (r && r.day === day && r.n >= PER_DAY) return null;
  await db.prepare(`INSERT INTO client_seen_rate (k, n, day) VALUES (?, 1, ?) ON CONFLICT(k) DO UPDATE SET n = CASE WHEN day = excluded.day THEN n + 1 ELSE 1 END, day = excluded.day`).bind(ip, day).run();
  return ip;
}

async function saveMg(db, ls, ip, m, map) {
  const now = Date.now(), rows = [];
  for (const r of m.records) {
    const side = t => ({ school: t.school, stage: t.stage, buff: t.buff, power: t.power, genre: t.genre, players: t.players });
    const data = JSON.stringify({ team1: side(r.team1), team2: side(r.team2) });
    rows.push({ day: r.day, fix: (await sha256(r.day + "|" + data)).slice(0, 16), data, sup1: r.team1.support, sup2: r.team2.support, sc1: r.team1.score, sc2: r.team2.score });
  }
  const all = JSON.stringify(rows), X = k => `json_extract(value, '$.${k}')`;
  // der ganze Upload in zwei Anweisungen: wer hat es gemeldet, und der Stand je Tag (Support wächst, das Ergebnis kommt später dazu)
  await db.batch([
    db.prepare(`INSERT OR IGNORE INTO client_seen_rep (ls, term, day, fix, k, t) SELECT ?1, ?2, ${X("day")}, ${X("fix")}, ?3, ?4 FROM json_each(?5)`).bind(ls, m.term, ip, now, all),
    db.prepare(`INSERT INTO client_seen_mg (ls, term, day, fix, data, sup1, sup2, sc1, sc2, t0, t)
      SELECT ?1, ?2, ${X("day")}, ${X("fix")}, ${X("data")}, ${X("sup1")}, ${X("sup2")}, ${X("sc1")}, ${X("sc2")}, ?3, ?3 FROM json_each(?4) WHERE true
      ON CONFLICT(ls, term, day, fix) DO UPDATE SET t = MAX(t, excluded.t),
        sup1 = CASE WHEN excluded.sup1 + excluded.sup2 >= sup1 + sup2 THEN excluded.sup1 ELSE sup1 END,
        sup2 = CASE WHEN excluded.sup1 + excluded.sup2 >= sup1 + sup2 THEN excluded.sup2 ELSE sup2 END,
        sc1 = CASE WHEN sc1 + sc2 = 0 THEN excluded.sc1 ELSE sc1 END, sc2 = CASE WHEN sc1 + sc2 = 0 THEN excluded.sc2 ELSE sc2 END`).bind(ls, m.term, m.t, all)
  ]);
  if (map[ls]) return map[ls];
  // gleicher Match-Guess-Tag wie ein benannter Server -> selbe Gruppe (nur wenn alle Treffer dasselbe Kürzel haben)
  const rs = await db.prepare(`SELECT DISTINCT m.ls AS ls FROM client_seen_mg m, json_each(?1) j
    WHERE m.term = ?2 AND m.ls != ?3 AND m.day = json_extract(j.value, '$.day') AND m.fix = json_extract(j.value, '$.fix')`).bind(all, m.term, ls).all();
  const codes = new Set((rs.results || []).map(x => map[x.ls]).filter(Boolean));
  if (codes.size === 1) {
    const code = [...codes][0];
    await db.prepare(`INSERT INTO client_seen_srv (ls, code, t, auto) VALUES (?, ?, ?, 1) ON CONFLICT(ls) DO NOTHING`).bind(ls, code, now).run();
    await relabel(db, ls, code);
    return code;
  }
  return "";
}

async function saveOpp(db, ls, o) {
  const teams = JSON.stringify(o.teams.map(t => ({ who: t.who, slot: t.slot, tier: t.tier, lvl: t.lvl, pw: t.pw, genre: t.genre, lib: t.lib, coach: t.coach[0], coach_lv: t.coach[1],
    sup: JSON.stringify(t.sup), fet: JSON.stringify(t.fet), cards: t.cards })));
  const keys = JSON.stringify(o.teams.map(t => t.who + ":" + t.slot));
  // je Gegner und Team gilt der neueste Stand: Team überschreiben, seine Karten ersetzen (3 Anweisungen für den ganzen Upload)
  await db.batch([
    db.prepare(`INSERT INTO client_seen_teams (ls, mode, season, who, slot, tier, lvl, pw, genre, lib, coach, coach_lv, sup, fet, t)
      SELECT ?1, ?2, ?3, json_extract(value, '$.who'), json_extract(value, '$.slot'), json_extract(value, '$.tier'), json_extract(value, '$.lvl'), json_extract(value, '$.pw'),
        json_extract(value, '$.genre'), json_extract(value, '$.lib'), json_extract(value, '$.coach'), json_extract(value, '$.coach_lv'), json_extract(value, '$.sup'), json_extract(value, '$.fet'), ?4
      FROM json_each(?5) WHERE true
      ON CONFLICT(ls, mode, season, who, slot) DO UPDATE SET tier = excluded.tier, lvl = excluded.lvl, pw = excluded.pw, genre = excluded.genre, lib = excluded.lib,
        coach = excluded.coach, coach_lv = excluded.coach_lv, sup = excluded.sup, fet = excluded.fet, t = excluded.t`).bind(ls, o.mode, o.season, o.t, teams),
    db.prepare(`DELETE FROM client_seen_cards WHERE ls = ?1 AND mode = ?2 AND season = ?3 AND (who || ':' || slot) IN (SELECT value FROM json_each(?4))`).bind(ls, o.mode, o.season, keys),
    db.prepare(`INSERT INTO client_seen_cards (ls, mode, season, who, slot, pos, card, lv, star, reso, train, mem, mem_lv)
      SELECT ?1, ?2, ?3, json_extract(t.value, '$.who'), json_extract(t.value, '$.slot'), json_extract(c.value, '$[0]'), json_extract(c.value, '$[1]'), json_extract(c.value, '$[2]'),
        json_extract(c.value, '$[3]'), json_extract(c.value, '$[4]'), json_extract(c.value, '$[5]'), json_extract(c.value, '$[6]'), json_extract(c.value, '$[7]')
      FROM json_each(?4) t, json_each(t.value, '$.cards') c`).bind(ls, o.mode, o.season, teams)
  ]);
}

async function upload(req, env, db, b) {
  if (env.SEEN_OFF === "1") return err("off", 503);
  if (b.hfhseen !== 1) return err("format");
  if (b.kind !== "mg" && b.kind !== "opp") return err("kind");
  const ls = String(b.ls || ""); if (!LS.test(ls)) return err("server");
  const got = b.kind === "mg" ? checkMg(b) : checkOpp(b);
  if (!got) return err("content");
  const ip = await limit(req, env, db); if (!ip) return err("limit", 429);
  const map = await serverMap(db);
  if (b.kind === "mg") return json({ ok: true, srv: await saveMg(db, ls, ip, got, map) });
  await saveOpp(db, ls, got);
  return json({ ok: true, srv: map[ls] || "" });
}

// ---- Lesen
const lsOf = (map, srv) => (CODES.includes(srv) ? Object.keys(map).filter(k => map[k] === srv) : LS.test(srv) ? [srv] : []);
const marks = n => Array.from({ length: n }, () => "?").join(",");

async function servers(db) {
  const map = await serverMap(db), list = {};
  const add = ls => (list[ls] = list[ls] || { ls, code: map[ls] || "", days: 0, teams: 0, last: 0 });
  Object.keys(map).forEach(add);
  const a = await db.prepare(`SELECT ls, COUNT(DISTINCT term * 100 + day) AS n, MAX(t) AS t FROM client_seen_mg GROUP BY ls`).all();
  for (const r of a.results || []) { const x = add(r.ls); x.days = r.n; x.last = Math.max(x.last, r.t || 0); }
  const b = await db.prepare(`SELECT ls, COUNT(*) AS n, MAX(t) AS t FROM client_seen_teams GROUP BY ls`).all();
  for (const r of b.results || []) { const x = add(r.ls); x.teams = r.n; x.last = Math.max(x.last, (r.t || 0) * 1000); }
  return json({ codes: CODES, map, list: Object.values(list).sort((x, y) => (x.code || "~" + x.ls).localeCompare(y.code || "~" + y.ls)) }, 200, "public, max-age=300");
}

async function matchGuess(db, srv) {
  const map = await serverMap(db);
  const rs = await db.prepare(`SELECT ls, term, day, fix, data, sup1, sup2, sc1, sc2, t,
      (SELECT COUNT(*) FROM client_seen_rep r WHERE r.ls = m.ls AND r.term = m.term AND r.day = m.day AND r.fix = m.fix) AS n
    FROM client_seen_mg m ORDER BY term DESC, day, t DESC LIMIT 2000`).all();
  const out = {};
  for (const r of rs.results || []) {
    const key = map[r.ls] || r.ls;
    if (srv && key !== srv && r.ls !== srv) continue;
    const s = out[key] = out[key] || { term: r.term, captured: 0, reports: 0, days: {} };
    if (r.term !== s.term) continue; // nur die jüngste Runde je Server
    const d = s.days[r.day] = s.days[r.day] || {}, f = d[r.fix] = d[r.fix] || { n: 0, t: 0, sup: [0, 0], sc: [0, 0], data: r.data };
    f.n += r.n; f.t = Math.max(f.t, r.t);  // mehrere Logik-Server einer Gruppe melden denselben Stand
    if (r.sup1 + r.sup2 >= f.sup[0] + f.sup[1]) f.sup = [r.sup1, r.sup2];
    if (f.sc[0] + f.sc[1] === 0) f.sc = [r.sc1, r.sc2];
  }
  for (const s of Object.values(out)) {
    s.records = Object.keys(s.days).map(Number).sort((a, b) => a - b).map(day => {
      const best = Object.values(s.days[day]).sort((a, b) => b.n - a.n || b.t - a.t)[0], x = JSON.parse(best.data);
      s.captured = Math.max(s.captured, best.t); s.reports = Math.max(s.reports, best.n);
      return { day, reports: best.n, team1: { ...x.team1, support: best.sup[0], score: best.sc[0] }, team2: { ...x.team2, support: best.sup[1], score: best.sc[1] } };
    });
    s.captured = new Date(s.captured).toISOString().slice(0, 19) + "Z"; delete s.days;
  }
  return json({ servers: out }, 200, "public, max-age=120");
}

async function usage(db, q) {
  const map = await serverMap(db), srv = String(q.get("srv") || "gl"), mode = q.get("mode") === "tc" ? "tc" : "peak";
  const lss = lsOf(map, srv).slice(0, 30);
  const empty = { srv, mode, season: 0, teams: 0, players: 0, updated: 0, cards: [], coaches: [], genres: {}, tiers: {} };
  if (!lss.length) return json(empty, 200, "public, max-age=300");
  const inLs = `ls IN (${marks(lss.length)})`;
  let season = int(+q.get("season"), 1, 9999);
  if (season === null) season = ((await db.prepare(`SELECT MAX(season) AS s FROM client_seen_teams WHERE ${inLs} AND mode = ?`).bind(...lss, mode).first()) || {}).s || 0;
  const tier = int(+q.get("tier"), 1, 5), tw = tier === null ? "" : " AND tier = ?", tb = tier === null ? [] : [tier];
  const base = [...lss, mode, season, ...tb];
  const tot = await db.prepare(`SELECT COUNT(*) AS n, COUNT(DISTINCT who) AS p, MAX(t) AS t FROM client_seen_teams WHERE ${inLs} AND mode = ? AND season = ?${tw}`).bind(...base).first();
  if (!tot || !tot.n) return json({ ...empty, season }, 200, "public, max-age=300");
  const tj = tier === null ? "" : ` AND EXISTS (SELECT 1 FROM client_seen_teams x WHERE x.ls = c.ls AND x.mode = c.mode AND x.season = c.season AND x.who = c.who AND x.slot = c.slot AND x.tier = ?)`;
  const cs = await db.prepare(`SELECT card, COUNT(*) AS n, SUM(CASE WHEN pos < 7 THEN 1 ELSE 0 END) AS st, AVG(lv) AS lv, AVG(star) AS star, AVG(reso) AS reso
    FROM client_seen_cards c WHERE ${inLs} AND mode = ? AND season = ?${tj} GROUP BY card ORDER BY n DESC LIMIT 400`).bind(...base).all();
  const ms = await db.prepare(`SELECT card, mem, COUNT(*) AS n FROM client_seen_cards c WHERE ${inLs} AND mode = ? AND season = ? AND mem > 0${tj} GROUP BY card, mem ORDER BY n DESC LIMIT 3000`).bind(...base).all();
  const mem = {}; for (const r of ms.results || []) if (!mem[r.card]) mem[r.card] = [r.mem, r.n];
  const co = await db.prepare(`SELECT coach AS id, COUNT(*) AS n FROM client_seen_teams WHERE ${inLs} AND mode = ? AND season = ?${tw} AND coach > 0 GROUP BY coach ORDER BY n DESC LIMIT 40`).bind(...base).all();
  const ge = await db.prepare(`SELECT genre, COUNT(*) AS n FROM client_seen_teams WHERE ${inLs} AND mode = ? AND season = ?${tw} GROUP BY genre`).bind(...base).all();
  const ti = await db.prepare(`SELECT tier, COUNT(*) AS n FROM client_seen_teams WHERE ${inLs} AND mode = ? AND season = ? GROUP BY tier`).bind(...lss, mode, season).all();
  const r1 = v => Math.round(v * 10) / 10;
  return json({ srv, mode, season, tier: tier || 0, teams: tot.n, players: tot.p, updated: (tot.t || 0) * 1000,
    cards: (cs.results || []).map(r => ({ id: r.card, n: r.n, st: r.st, lv: r1(r.lv), star: r1(r.star), reso: r1(r.reso), mem: (mem[r.card] || [0])[0], memN: (mem[r.card] || [0, 0])[1] })),
    coaches: co.results || [], genres: Object.fromEntries((ge.results || []).map(r => [r.genre, r.n])), tiers: Object.fromEntries((ti.results || []).map(r => [r.tier, r.n])) }, 200, "public, max-age=300");
}

export async function onRequest({ request: req, env }) {
  const db = env.ACCOUNTS_DB; if (!db) return err("off", 503);
  try {
    await ensure(db);
    const url = new URL(req.url), q = url.searchParams;
    if (req.method === "GET") {
      if (q.get("servers")) return servers(db);
      if (q.get("mg")) return matchGuess(db, String(q.get("srv") || ""));
      if (q.get("usage")) return usage(db, q);
      return err("what");
    }
    if (req.method !== "POST") return err("method", 405);
    if (+(req.headers.get("content-length") || 0) > MAX_BODY) return err("size", 413);
    const text = await req.text(); if (text.length > MAX_BODY) return err("size", 413);
    let peek; try { peek = JSON.parse(text); } catch (e) { return err("format"); }
    if (!peek || typeof peek !== "object" || Array.isArray(peek)) return err("format");
    if (!peek.op) return upload(req, env, db, peek);
    if (req.headers.get("authorization") == null && req.headers.get("origin") !== url.origin) return err("origin", 403);
    const admin = (await adminUid(await tokenUid(req, db), env)) || (await adminUid(await sessionUid(req, db), env));
    if (!admin) return err("forbidden", 403);
    const ls = String(peek.ls || ""); if (!LS.test(ls)) return err("server");
    if (peek.op === "label") {
      const code = String(peek.code || "");
      if (KNOWN[ls]) return err("known");
      if (code === "") { await db.prepare(`DELETE FROM client_seen_srv WHERE ls = ?`).bind(ls).run(); await relabel(db, ls, ""); return json({ ok: true }); }
      if (!CODES.includes(code)) return err("code");
      await db.prepare(`INSERT INTO client_seen_srv (ls, code, t, auto) VALUES (?, ?, ?, 0) ON CONFLICT(ls) DO UPDATE SET code = excluded.code, t = excluded.t, auto = 0`).bind(ls, code, Date.now()).run();
      await relabel(db, ls, code);
      return json({ ok: true });
    }
    if (peek.op === "forget") {
      await db.batch(["client_seen_mg", "client_seen_rep", "client_seen_teams", "client_seen_cards"].map(t => db.prepare(`DELETE FROM ${t} WHERE ls = ?`).bind(ls)));
      return json({ ok: true });
    }
    return err("op");
  } catch (e) {
    return err("server", 500);
  }
}
