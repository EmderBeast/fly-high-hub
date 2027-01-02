// "Help test the simulator": Testliste je Spielserver, Gutschriften und Belohnungs-Punkte (17.12.2026, Emders Auftrag).
//
// Die Liste selbst ist statisch (client/tests/list.json, tools/tests/build.cjs): jede Mechanik der SSR/UR/SP-Karten (Skill 1-4,
// Resonanz 2/4, "von der Bank"), Bonds und Memories; N/R/SR zählen nicht. Hier liegt nur, was dazukommt:
//   st_items   wie viele hochgeladene Matches einen Eintrag auf einem Server zeigen (zusätzlich zu "base" in der Liste)
//   st_scans   Ergebnis des Prüfers je Upload (client/tests/scan.cjs, läuft im Discord-Bot, nicht hier: zu viel Rechenzeit)
//   st_claims  "dieses Match war von mir": nur wer im Client "Join the rewards" einschaltet, schickt nach dem anonymen Upload
//              den Prüfwert des Matches mit seinem Hub-Token hinterher. Ohne das bleibt der Upload wie bisher ohne Konto.
//   st_ledger  Punkte je Hub-Konto (auto = aus einem geprüften Mitschnitt, grant = von Emder von Hand)
//   st_proofs  Belege, die erst geprüft werden (20.12.2026, Emders Auftrag): ein Schlüssel im Mitschnitt heißt nur, dass der
//              Skill aufgetaucht ist. Bis der Prüfer oder Emder sagt, dass das Match den Test wirklich belegt, zählt er nicht für
//              "bestätigt" und gibt keine Punkte. Das Match bleibt so lange im Zustand "wartet auf die Prüfung" (st_claims.state 0).
//              Abschalten (alte Regel, alles zählt sofort): Umgebungsvariable TESTS_VERIFY=0.
//   st_status  was der Client zuletzt gemeldet hat (Mitschnitt an/aus, Senden an/aus, Belohnungen an/aus, Server, Version)
//
// Punkte: erster Beleg eines Eintrags auf einem Server = volle Punkte, jeder weitere bis "need" (3) = die Hälfte, danach 0.
// Gezählt wird ein Beleg von beiden Seiten des Netzes; Punkte gibt es seit 19.12.2026 nur für das eigene Team ("own" vom Prüfer),
// sonst bekäme jemand Punkte für Karten, die nur sein Gegner hat. Schon vergebene Punkte bleiben. Ausnahme seit 22.12.2026:
// im Freundschaftsspiel zählt der Prüfer auch die Karten des Freundes auf dem Feld zu "own" (keine Bank-Tests).
// Je Konto, Server und Eintrag höchstens einmal. Behauptungen ohne Mitschnitt geben nichts (nur Emder kann von Hand vergeben).
//
// Öffentlich:
//   GET  /api/client/tests?server=gl        → {srv, need, n:{key: Matches aus Uploads}, p:{key: Belege, die auf die Prüfung warten},
//                                             hold:{key: 1} genug Aufnahmen, noch nicht entscheidbar}
//     (bestätigte, aber vom Prüfer nie belegte Einträge: n so, dass base + n = need - 1, siehe reopened())
//   GET  /api/client/tests?summary=1        → {servers:[{id, total, done, part}], testers, credits}
// Mit Client-Token (Authorization: Bearer …) oder Hub-Sitzung (Cookie):
//   GET  /api/client/tests?me=1             → eigener Stand (Punkte, Rang, letzte Gutschriften, letzte Matches mit Grund
//                                             und je Test tests:[{k, name, code}], code siehe verdictCode)
// Nur mit Client-Token:
//   POST /api/client/tests {op:"status", capture, simdata, rewards, srv, ver}
//   POST /api/client/tests {op:"claim", mh, kind, srv}
// Für den Bot: functions/api/bot/tests.js (benutzt die Funktionen von hier).
import { take } from "../../../chat-api/limit.js";
import { tokenUid, sessionUid, noTable } from "../../../chat-api/token.js";
import { readJson, badBody } from "../../../chat-api/body.js";
import { once, addColumns } from "../../../chat-api/once.js";
import { memo, ready, tagOf } from "../../../chat-api/memo.js";
const SERVERS = new Set(["gl", "na", "sea", "jp", "tw", "kr", "cn"]);
const KINDS = new Set(["cc", "peak", "tc", "pm", "fr"]);   // pm = Practice Match, fr = Friend Challenge (19.12.2026, nur Testliste)
// pvp_type, den der Prüfer für diese Arten sehen muss (sonst wurde ein anderes Match als Test-Match hochgeladen)
const PVP_OF = { pm: 3, fr: 21 };
const CLAIMS_PER_DAY = 60;
const CLAIMS_PER_DAY_TEST = 200;   // pm/fr aus "My list" (der Bot spielt viele Matches am Stück), eigene Zählung
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS st_scans (sid INTEGER PRIMARY KEY, t INTEGER, srv TEXT, kind TEXT, keys TEXT, err TEXT)`,
  `CREATE TABLE IF NOT EXISTS st_claims (mh TEXT PRIMARY KEY, uid TEXT NOT NULL, srv TEXT, kind TEXT, t INTEGER, sid INTEGER, state INTEGER NOT NULL DEFAULT 0, pts INTEGER NOT NULL DEFAULT 0, why TEXT)`,
  `CREATE INDEX IF NOT EXISTS st_claims_uid ON st_claims(uid, t)`,
  `CREATE INDEX IF NOT EXISTS st_claims_sid ON st_claims(sid)`,
  `CREATE TABLE IF NOT EXISTS st_items (srv TEXT NOT NULL, k TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, t0 INTEGER, uid0 TEXT, PRIMARY KEY (srv, k))`,
  `CREATE TABLE IF NOT EXISTS st_ledger (id INTEGER PRIMARY KEY AUTOINCREMENT, uid TEXT NOT NULL, srv TEXT, k TEXT, pts INTEGER NOT NULL, t INTEGER, src TEXT, mh TEXT, note TEXT, first INTEGER NOT NULL DEFAULT 0)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS st_ledger_once ON st_ledger(uid, srv, k) WHERE src = 'auto'`,
  `CREATE INDEX IF NOT EXISTS st_ledger_uid ON st_ledger(uid)`,
  `CREATE INDEX IF NOT EXISTS st_ledger_revoked ON st_ledger(srv, k, uid) WHERE src = 'revoked'`,
  // st: p = wartet, y = passt (gezählt), n = passt nicht; own = aus dem eigenen Team; cnt = steckt schon in st_items (2 = wird im selben Zug gezählt)
  `CREATE TABLE IF NOT EXISTS st_proofs (sid INTEGER NOT NULL, k TEXT NOT NULL, srv TEXT NOT NULL, own INTEGER, cnt INTEGER NOT NULL DEFAULT 0, st TEXT NOT NULL DEFAULT 'p', why TEXT, t INTEGER, by TEXT, PRIMARY KEY (sid, k))`,
  `CREATE INDEX IF NOT EXISTS st_proofs_st ON st_proofs(st, srv, k)`,
  `CREATE INDEX IF NOT EXISTS st_proofs_wait ON st_proofs(by, sid) WHERE st = 'p'`,
  // Auszug aus dem Mitschnitt zu einem unklaren Beleg (review.js) und der Gesamtstand des Prüfers für die Herkunft-Seite
  `CREATE TABLE IF NOT EXISTS st_excerpts (sid INTEGER NOT NULL, k TEXT NOT NULL, x TEXT, PRIMARY KEY (sid, k))`,
  `CREATE TABLE IF NOT EXISTS st_checks (id INTEGER PRIMARY KEY, v TEXT, data TEXT NOT NULL, t INTEGER)`,
  // Meldungen, die der Bot einmal in #help-the-sim schreibt (Punkteabzug)
  `CREATE TABLE IF NOT EXISTS st_notes (id INTEGER PRIMARY KEY AUTOINCREMENT, t INTEGER, text TEXT NOT NULL, users TEXT, posted INTEGER)`,
  `CREATE TABLE IF NOT EXISTS st_status (uid TEXT PRIMARY KEY, capture INTEGER, simdata INTEGER, rewards INTEGER, srv TEXT, ver TEXT, t INTEGER)`,
  `CREATE INDEX IF NOT EXISTS st_scans_open ON st_scans(sid) WHERE srv = '' AND err = ''`,
  // Merker: queue = bis zu welcher Nummer jedes Match geprüft ist (../bot/tests.js), rev = zählt jede Änderung (change)
  `CREATE TABLE IF NOT EXISTS st_marks (k TEXT PRIMARY KEY, n INTEGER NOT NULL, t INTEGER NOT NULL)`,
  // Matches, zu denen der Bot nichts meldet (../bot/tests.js): n = so oft vorgelegt, bad = so oft prüfte er danach nur andere, t = zuletzt vorgelegt
  `CREATE TABLE IF NOT EXISTS st_tries (sid INTEGER PRIMARY KEY, n INTEGER NOT NULL, bad INTEGER NOT NULL, t INTEGER NOT NULL, got INTEGER NOT NULL DEFAULT 0)`,
  // summary, server=… und die Punktestände ohne Konto als fertiger Text (stored)
  `CREATE TABLE IF NOT EXISTS st_texts (k TEXT PRIMARY KEY, rev INTEGER NOT NULL, t INTEGER NOT NULL, tag TEXT NOT NULL, body TEXT NOT NULL)`
];
const parseKeys = s => { try { const a = JSON.parse(s); return Array.isArray(a) ? a : null; } catch (e) { return null; } };
export const ensure = once(async db => {
  await db.batch(SCHEMA.map(s => db.prepare(s)));
  await addColumns(db, { st_scans: { own: "TEXT" } });   // Schlüssel aus dem eigenen Team (19.12.2026); leer (NULL) bei allem, was vorher geprüft wurde
});
export const json = (d, s = 200, h = {}) => new Response(JSON.stringify(d), { status: s, headers: Object.assign({ "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }, h) });
export const err = (m, s = 400) => json({ error: m }, s);

// ---------- die Liste (statische Datei der Seite), 5 Minuten im Speicher ----------
let listCache = null;
export async function loadList(env, req) {
  if (listCache && Date.now() - listCache.at < 300e3) return listCache.L;
  const r = await env.ASSETS.fetch(new Request(new URL("/client/tests/list.json", req.url)));
  if (!r.ok) throw new Error("list " + r.status);
  const text = await r.text(), L = JSON.parse(text);
  L.id = (await tagOf(text)).slice(1, 13);   // andere Liste = anderer Stand (cached)
  L.by = new Map(L.items.map(it => [it.k, it]));
  L.srv = new Map(L.servers.map(s => [s.id, s]));
  listCache = { at: Date.now(), L };
  return L;
}
export const verifyOn = env => String(env && env.TESTS_VERIFY) !== "0";
export const WAIT = "waiting for the check";
export const resetList = () => { listCache = null; };
// gibt es den Eintrag auf dem Server schon? (g/j = Start des ersten Banners, "" = immer, null = nicht geplant)
export function available(it, s, today) {
  if (!s) return false;
  if (s.pool === "all") return true;
  const a = it[s.pool === "gl" ? "g" : "j"];
  return a !== null && a !== undefined && a <= today;
}
const baseOf = (it, s) => (s.base && it.base && it.base[s.base]) || 0;
const day = (t = Date.now()) => new Date(t).toISOString().slice(0, 10);

// ---------- wieder offen (22.12.2026, Emders Auftrag) ----------
// "Bestätigt" (need Matches zeigen den Schlüssel), aber der Prüfer hat die Wirkung in keinem davon belegt: der Test steht wieder
// offen (es fehlt genau ein Beleg), neue Matches werden geprüft. Zu ist er, sobald der Gesamtstand des Prüfers ihn als belegt führt
// oder ein Beleg seit REOPEN_FROM angenommen wurde. Gutschriften von früher bleiben. Den Gesamtstand-Schlüssel gibt es für Bank-Tests
// (:bench) nicht, sie bleiben außen vor. Wechsel- und Libero-Tests (:out, :lib) zählen mit: dort gilt nur ein angenommener Beleg.
const REOPEN_FROM = Date.parse("2026-12-22T13:00:00Z");
const REOPEN_TYPES = new Set(["s", "r", "b", "m", "u", "l"]);   // u, l = Wechsel und Libero (31.12.2026)
// have = { Server: Zählung }, except = Upload, dessen eigene Belege nicht zählen (er wird gerade gutgeschrieben) → { Server: Set der Einträge }
// data = ein Gesamtstand, der noch nicht gespeichert ist (Vorschau)
export async function reopenedAll(db, L, have, except = 0, data = null) {
  const c = data || await db.prepare(`SELECT data FROM st_checks WHERE id = 1`).first(), out = {}, ask = [], today = day();
  let all = data || {}; if (!data) try { all = JSON.parse(c.data) || {}; } catch (e) { /* noch kein Gesamtstand */ }
  for (const srv of Object.keys(have)) {
    const K = all[srv] && all[srv].k, s = L.srv.get(srv); out[srv] = new Set(); if (!K || !s) continue;
    const full = Object.keys(K).length > 200;   // ein halber Gesamtstand macht nicht alles wieder auf, was darin fehlt
    for (const it of L.items) {
      const x = K[it.k];
      if (!REOPEN_TYPES.has(it.t) || (x ? x[1] > 0 : !full)) continue;
      if (available(it, s, today) && baseOf(it, s) + (have[srv][it.k] || 0) >= L.need) { out[srv].add(it.k); ask.push([srv, it.k]); }
    }
  }
  if (!ask.length) return out;
  // nur diese Einträge nachschlagen: alle angenommenen Belege durchzugehen kostet mit jedem Match mehr
  const rs = await db.prepare(`SELECT json_extract(value, '$[0]') AS srv, json_extract(value, '$[1]') AS k FROM json_each(?1) c WHERE EXISTS (SELECT 1 FROM st_proofs p
    WHERE p.st = 'y' AND p.srv = json_extract(c.value, '$[0]') AND p.k = json_extract(c.value, '$[1]') AND p.t >= ?2 AND p.sid != ?3)`).bind(JSON.stringify(ask), REOPEN_FROM, except).all();
  for (const r of rs.results || []) out[r.srv].delete(r.k);
  return out;
}
export const reopened = async (db, L, srv, except = 0, have = null) => (await reopenedAll(db, L, { [srv]: have || await counts(db, srv) }, except))[srv];
// Zählung, wie Seite, Client und Bot sie sehen: bei wieder offenen Einträgen fehlt ein Beleg (alle rechnen base + n)
export async function openCounts(db, L, srv, except = 0) {
  const n = await counts(db, srv), s = L.srv.get(srv);
  for (const k of await reopened(db, L, srv, except, n)) n[k] = L.need - 1 - baseOf(L.by.get(k), s);
  return n;
}

// ---------- Punkteabzug (22.12.2026, Emders Auftrag: "zieh beide ab") ----------
// Wer für einen wieder offenen Eintrag Punkte bekam, verliert sie: die Zeile bleibt als src 'revoked' (pts 0, note "revoked:<Punkte>"),
// der Bot schreibt die Meldung. Belegt dieselbe Person den Test später, bekommt sie genau diese Punkte zurück.
const AUTO_MAX = 10;   // mehr auf einmal zieht nur Emder ab: ein kaputter Gesamtstand nimmt nicht allen die Punkte
// Wechsel- und Libero-Tests (:out, :lib) stehen in keinem Gesamtstand. Dass sie darin fehlen, sagt also nichts: Dafür zieht nur Emder ab (01.01.2027)
const BY_HAND = new Set(["u", "l"]);
// Vorschau für den Bot: Was nähme dieser Gesamtstand zurück? Ändert nichts, nennt keine Personen
export async function revokePreview(db, L, data) { await ensure(db); const { rows } = await owed(db, L, false, data); return { credits: rows.length, pts: rows.reduce((a, r) => a + r.pts, 0), tests: [...new Map(rows.map(r => [r.srv + " " + r.k, { srv: r.srv, k: r.k }])).values()] }; }
async function owed(db, L, force, data = null) {
  const again = await reopenedAll(db, L, await allCounts(db, L), 0, data), rows = []; let tests = 0;
  if (!force) for (const ks of Object.values(again)) for (const k of ks) if (BY_HAND.has(L.by.get(k).t)) ks.delete(k);
  for (const [srv, ks] of Object.entries(again)) if (ks.size) {
    tests += ks.size; const rs = await db.prepare(`SELECT id, uid, k, pts FROM st_ledger WHERE src = 'auto' AND srv = ? AND pts > 0`).bind(srv).all();
    rows.push(...(rs.results || []).filter(r => ks.has(r.k)).map(r => ({ ...r, srv })));
  }
  return { tests, rows };
}
export async function revoke(db, L, { emder, force = false } = {}) {
  await ensure(db);
  const { tests, rows } = await owed(db, L, force);
  if (!rows.length) return { revoked: 0 };
  if (!force && rows.length > AUTO_MAX) return { revoked: 0, held: rows.length };
  const tier = p => [...(L.tiers || [])].sort((a, b) => b.pts - a.pts).find(t => p >= t.pts);
  const uids = [...new Set(rows.map(r => r.uid))], lines = [], mention = [];
  const sums = await db.prepare(`SELECT uid, SUM(pts) AS p FROM st_ledger WHERE uid IN (SELECT value FROM json_each(?)) GROUP BY uid`).bind(JSON.stringify(uids)).all();
  const before = new Map((sums.results || []).map(r => [r.uid, r.p]));
  let roleLost = false;
  for (const uid of uids) {
    const mine = rows.filter(r => r.uid === uid), lost = mine.reduce((a, r) => a + r.pts, 0), had = before.get(uid) || 0;
    if (tier(had) !== tier(had - lost)) roleLost = true;
    const name = emder && await emder(uid) ? "Emder" : /^d\d{15,21}$/.test(uid) ? `<@${uid.slice(1)}>` : "a tester";
    if (name.startsWith("<@")) mention.push(uid.slice(1));
    const names = mine.map(r => { const it = L.by.get(r.k); return it.t === "b" || it.t === "m" ? it.nm : `${it.nm}: ${it.ti}`; });
    lines.push(`${name} −${lost} (${names.join(", ")})`);
  }
  const text = `Our test checker got stricter. ${tests} tests that counted as confirmed were never actually proven by it, so they are open again in Help the sim. Nobody did anything wrong. Credits for these tests are taken back: ${lines.join(", ")}.${roleLost ? "" : " Your role stays."} Play the test again and you can earn the points once it is proven.`;
  // Meldung und Abzug in einem Zug, und nur, wenn noch alle Gutschriften so dastehen wie eben gelesen: zwei Aufrufe zugleich ziehen nur einmal ab
  const ids = JSON.stringify(rows.map(r => r.id)), same = `(SELECT COUNT(*) FROM st_ledger WHERE id IN (SELECT value FROM json_each(?1)) AND src = 'auto') = ?2`;
  const [, gone] = await change(db, [
    db.prepare(`INSERT INTO st_notes (t, text, users) SELECT ?3, ?4, ?5 WHERE ${same}`).bind(ids, rows.length, Date.now(), text.slice(0, 1900), JSON.stringify(mention)),
    db.prepare(`UPDATE st_ledger SET note = 'revoked:' || pts, src = 'revoked', pts = 0, first = 0 WHERE id IN (SELECT value FROM json_each(?1)) AND ${same} RETURNING id`).bind(ids, rows.length)
  ]);
  const done = (gone.results || []).length;
  return done ? { revoked: done, text } : { revoked: 0 };
}

// ---------- Zählen und Gutschreiben ----------
// Ein Match wird immer in EINEM Zug fertig (db.batch: ganz oder gar nicht): Belege entscheiden, zählen, Punkte gutschreiben, Meldung
// abschließen. Fällt die Datenbank dazwischen aus, ist nichts davon passiert, und der nächste Versuch macht alles.

// Was die Einträge eines Matches für den wert sind, der es gemeldet hat: seen = Belege ohne dieses Match (wieder offen: genau einer zu
// wenig), back = früher abgezogene Punkte. Läuft erst, wenn das Match schon in st_items steckt.
//   ?1 Upload, ?2 Prüfwert des Matches, ?3 Server, ?4 Einträge (worth), ?5 nötige Belege, ?6 = 1: nur angenommene Belege
const WORTH = `SELECT c.uid, x.k, x.f, x.h, x.m,
    (SELECT note FROM st_ledger r WHERE r.uid = c.uid AND r.srv = ?3 AND r.k = x.k AND r.src = 'revoked' ORDER BY r.id DESC LIMIT 1) AS back,
    CASE WHEN x.o AND NOT EXISTS (SELECT 1 FROM st_proofs q WHERE q.srv = ?3 AND q.k = x.k AND q.st = 'y' AND q.t >= ${REOPEN_FROM} AND q.sid != ?1) THEN ?5 ELSE x.b + COALESCE(i.n, 0) END - 1 AS seen
  FROM (SELECT json_extract(value, '$.k') AS k, json_extract(value, '$.b') AS b, json_extract(value, '$.f') AS f, json_extract(value, '$.h') AS h,
    json_extract(value, '$.m') AS m, json_extract(value, '$.o') AS o FROM json_each(?4)) x
  JOIN st_claims c ON c.mh = ?2 LEFT JOIN st_items i ON i.srv = ?3 AND i.k = x.k
  WHERE ?6 = 0 OR EXISTS (SELECT 1 FROM st_proofs p WHERE p.sid = ?1 AND p.k = x.k AND p.st = 'y')`;
const OPEN = `(seen < ?5 OR back IS NOT NULL)`;
// warum es keine Punkte gab (nach dem Gutschreiben gefragt)
const REASON = `(SELECT CASE WHEN MAX(m AND ${OPEN}) THEN 'already_yours' WHEN MAX(NOT m AND ${OPEN}) THEN 'not_yours' WHEN COUNT(*) THEN 'all_confirmed' END FROM (${WORTH}))`;
const NO_PROOF = "the check found no proof in it";

// Einträge für WORTH: b = Grundstock, f / h = volle / halbe Punkte, m = aus dem eigenen Team (nur die geben Punkte; own null = vor dem
// 19.12.2026 geprüft, da galten beide Seiten), o = wieder offen. Was es auf dem Server am Tag des Matches noch nicht gab, fällt heraus.
function worth(L, { srv, keys, own, t, again }) {
  const s = L.srv.get(srv), today = day(t), mine = own ? new Set(own) : null;
  return [...new Set(keys)].filter(k => L.by.has(k) && available(L.by.get(k), s, today)).map(k => {
    const it = L.by.get(k);
    return { k, b: baseOf(it, s), f: it.pts, h: Math.ceil(it.pts * (L.half || 0.5)), m: +(!mine || mine.has(k)), o: +again.has(k) };
  });
}
// Was Emder für diesen Eintrag schon von Hand vergeben hat (grant mit k, z. B. nach einem Video), gibt es nicht noch einmal ("already_yours").
// Befehle am Ende jedes Zugs: gutschreiben, Meldung abschließen (sie wartet, solange ein Beleg offen ist und es noch keine Punkte gab),
// Stand lesen. none = Grund, wenn kein Eintrag übrig war. Je Konto, Server und Eintrag gibt es nur eine Gutschrift (st_ledger_once).
function finish(db, L, { sid, mh, srv, t, rows, approved, none, ask = rows }) {
  const p = list => [sid, mh, srv, JSON.stringify(list), L.need, approved ? 1 : 0];
  const pts = `(SELECT COALESCE(SUM(l.pts), 0) FROM st_ledger l WHERE l.uid = st_claims.uid AND l.mh = st_claims.mh AND l.src = 'auto')`, waits = `EXISTS (SELECT 1 FROM st_proofs w WHERE w.sid = ?1 AND +w.st = 'p')`;
  const back = `CAST(substr(back, 9) AS INTEGER)`;   // aus "revoked:<Punkte>"
  return [
    db.prepare(`INSERT OR IGNORE INTO st_ledger (uid, srv, k, pts, t, src, mh, note, first)
      SELECT uid, ?3, k, CASE WHEN ${back} > 0 THEN ${back} WHEN seen <= 0 THEN f ELSE h END, ?7, 'auto', ?2, '', seen <= 0 FROM (${WORTH}) AS w WHERE m AND ${OPEN}
      AND COALESCE((SELECT SUM(g.pts) FROM st_ledger g WHERE g.uid = w.uid AND g.k = w.k AND g.srv IN (?3, '') AND g.src = 'grant'), 0) <= 0 RETURNING id, k, pts, first`).bind(...p(rows), t),
    db.prepare(`UPDATE st_claims SET sid = ?1, srv = ?3, pts = ${pts}, state = CASE WHEN ${pts} > 0 OR NOT ${waits} THEN 1 ELSE 0 END,
      why = CASE WHEN ${pts} > 0 THEN 'ok' WHEN ${waits} THEN '${WAIT}' ELSE COALESCE(${REASON}, ?7) END WHERE mh = ?2`).bind(...p(rows), none),
    db.prepare(`SELECT (SELECT COUNT(*) FROM st_proofs WHERE sid = ?1 AND +st = 'p') AS open, (SELECT uid FROM st_claims WHERE mh = ?2) AS uid, ${REASON} AS why`).bind(...p(ask))
  ];
}
// Antwort zu den drei Befehlen von finish()
function finished([paid, , now]) {
  const s = (now.results || [])[0] || {}, credited = (paid.results || []).map(r => ({ id: r.id, k: r.k, pts: r.pts, first: !!r.first }));
  return { uid: s.uid || null, left: s.open || 0, credited, why: credited.length ? "ok" : s.why || "" };
}
// ein Match ohne Einzelprüfung zählen (TESTS_VERIFY=0). late = beim Prüfen war der Server unbekannt: zählt nur, solange er in st_scans noch fehlt
const countAll = (db, { srv, rows, t, mh, sid, late }) => db.prepare(`INSERT INTO st_items (srv, k, n, t0, uid0)
  SELECT ?1, json_extract(value, '$.k'), 1, ?2, (SELECT uid FROM st_claims WHERE mh = ?3) FROM json_each(?4) WHERE ?5 = 0 OR EXISTS (SELECT 1 FROM st_scans WHERE sid = ?6 AND srv = '')
  ON CONFLICT(srv, k) DO UPDATE SET n = n + 1`).bind(srv, t, mh, JSON.stringify(rows), late ? 1 : 0, sid);
const nameServer = (db, sid, srv) => db.prepare(`UPDATE st_scans SET srv = ? WHERE sid = ?`).bind(srv, sid);

// Belege eines Matches zurückstellen statt zählen → { n, cmds }. Nur Einträge, die auf dem Server noch offen sind: bestätigte brauchen nichts mehr.
async function hold(db, L, { sid, srv, keys, own, t, cnt }) {
  const s = L.srv.get(srv), today = day(t), n = await counts(db, srv), mine = own ? new Set(own) : null;
  const again = await reopened(db, L, srv, 0, n);
  // abgezogene Gutschrift, noch nicht zurückverdient: bleibt belegbar, auch wenn inzwischen jemand anderes den Test belegt hat
  for (const r of (await db.prepare(`SELECT k FROM st_ledger r WHERE src = 'revoked' AND srv = ? AND NOT EXISTS (SELECT 1 FROM st_ledger a WHERE a.src = 'auto' AND a.uid = r.uid AND a.srv = r.srv AND a.k = r.k)`).bind(srv).all()).results || []) again.add(r.k);
  const open = [...new Set(keys)].filter(k => L.by.has(k) && available(L.by.get(k), s, today) && (again.has(k) || baseOf(L.by.get(k), s) + (n[k] || 0) - (cnt ? 1 : 0) < L.need));
  return { n: open.length, cmds: open.length ? [db.prepare(`INSERT OR IGNORE INTO st_proofs (sid, k, srv, own, cnt, t) SELECT ?1, json_extract(value, '$.k'), ?2, json_extract(value, '$.o'), ?3, ?4 FROM json_each(?5)`)
    .bind(sid, srv, cnt ? 1 : 0, Date.now(), JSON.stringify(open.map(k => ({ k, o: mine ? +mine.has(k) : null }))))] : [] };
}

// Entscheidungen über wartende Belege, für ein oder mehrere Matches in einem Zug (so bleiben auch 40 Matches weit unter 50 Abfragen).
//   list = [{sid, rows: [{k, st: "y" | "n" | "u", why, lines}]}] → je Match {ok, sid, srv, uid, yes, no, unclear, left, credited, why} oder {error}
// "y" zählt jetzt und gibt Punkte, "n" zählt nicht. Jeder Beleg wird nur einmal entschieden; by "recheck" darf ein "n" des Prüfers in "y" ändern.
// "u" = unklar: der Beleg wartet weiter, bekommt aber Grund und Auszug und steht damit auf Emders Seite (review.js).
export async function decideAll(db, L, list, by) {
  const ids = JSON.stringify(list.map(x => x.sid)), who = String(by || "").slice(0, 20), text = r => String(r.why || "").slice(0, 300), again = new Map();
  const [ups, held] = (await db.batch([
    db.prepare(`SELECT id, mh, t FROM client_simdata WHERE id IN (SELECT value FROM json_each(?))`).bind(ids),
    db.prepare(`SELECT sid, k, srv, own FROM st_proofs WHERE sid IN (SELECT value FROM json_each(?))`).bind(ids)
  ])).map(r => r.results || []);
  for (const srv of new Set(held.map(p => p.srv))) again.set(srv, await reopened(db, L, srv));   // fast immer ein Server
  const cmds = [], jobs = list.map(({ sid, rows }) => {
    const up = ups.find(u => u.id === sid), mine = held.filter(p => p.sid === sid), from = cmds.length;
    if (!up) return { error: "not_found" };
    if (!mine.length) return { ok: true, sid, srv: "", uid: null, yes: 0, no: 0, unclear: 0, left: 0, credited: [], why: "" };   // kein Beleg wartet, nichts zu entscheiden
    const srv = mine[0].srv, yes = new Set(rows.filter(r => r.st === "y").map(r => r.k)), all = worth(L, { srv, keys: mine.map(p => p.k), own: mine.filter(p => p.own !== 0).map(p => p.k), t: up.t, again: again.get(srv) });
    for (const r of rows) cmds.push(r.st === "u" ? db.prepare(`UPDATE st_proofs SET why = ?1, t = ?2, by = ?3 WHERE sid = ?4 AND k = ?5 AND st = 'p' RETURNING st`).bind(text(r), Date.now(), who || "bot", sid, r.k)
      : db.prepare(`UPDATE st_proofs SET st = ?1, why = ?2, t = ?3, by = ?4, cnt = CASE WHEN ?1 = 'y' AND cnt = 0 THEN 2 ELSE cnt END
        WHERE sid = ?5 AND k = ?6 AND (st = 'p' OR (?7 = 1 AND st = 'n' AND COALESCE(by, '') != 'emder')) RETURNING st`).bind(r.st, text(r), Date.now(), who, sid, r.k, by === "recheck" && r.st === "y" ? 1 : 0));
    const notes = rows.filter(r => r.st === "u").map(r => ({ k: r.k, x: JSON.stringify((Array.isArray(r.lines) ? r.lines : []).slice(0, 8).map(l => String(l).slice(0, 240))) }));
    if (notes.length) cmds.push(db.prepare(`INSERT INTO st_excerpts (sid, k, x) SELECT p.sid, p.k, json_extract(j.value, '$.x') FROM json_each(?1) j JOIN st_proofs p ON p.sid = ?2 AND p.k = json_extract(j.value, '$.k') WHERE +p.st = 'p'
      ON CONFLICT (sid, k) DO UPDATE SET x = excluded.x`).bind(JSON.stringify(notes), sid));
    cmds.push(db.prepare(`INSERT INTO st_items (srv, k, n, t0, uid0) SELECT srv, k, 1, ?1, (SELECT uid FROM st_claims WHERE mh = ?2) FROM st_proofs WHERE sid = ?3 AND cnt = 2 ON CONFLICT(srv, k) DO UPDATE SET n = n + 1`).bind(up.t, up.mh, sid),
      db.prepare(`UPDATE st_proofs SET cnt = 1 WHERE sid = ? AND cnt = 2`).bind(sid),
      ...finish(db, L, { sid, mh: up.mh, srv, t: up.t, rows: all, approved: true, none: NO_PROOF, ask: all.filter(x => yes.has(x.k)) }));
    return { sid, srv, from, n: rows.length, end: cmds.length };
  });
  const out = cmds.length ? await change(db, cmds) : [];
  return jobs.map(j => {
    if (!j.end) return j;
    const st = out.slice(j.from, j.from + j.n).flatMap(r => r.results || []).map(r => r.st), n = x => st.filter(y => y === x).length;
    return { ok: true, sid: j.sid, srv: j.srv, yes: n("y"), no: n("n"), unclear: n("p"), ...finished(out.slice(j.end - 3, j.end)) };
  });
}
export const decide = async (db, L, sid, rows, by) => (await decideAll(db, L, [{ sid, rows }], by))[0];

// Angenommene Belege berichtigen (02.01.2027, Emders Auftrag): Der Prüfer hatte normale Auswechslungen als Libero-Wechsel bestätigt. Aus "passt" wird "passt nicht", und der Beleg
// zählt nicht mehr mit. Als Emders Entscheidung eingetragen, damit sie kein Prüflauf wieder ändert. Die Punkte bleiben: Der Fehler lag beim Prüfer, nicht beim Tester.
// Alles in einem Zug, und nur, wenn noch jeder genannte Beleg auf "passt" steht oder mitzählt (ein früher von Hand abgelehnter kann noch im Zähler stecken). dry = nur zeigen. rows = Stand davor
export async function correct(db, list, why, dry) {
  const ids = JSON.stringify(list.map(r => [r.id, r.k])), want = `SELECT json_extract(value, '$[0]') AS sid, json_extract(value, '$[1]') AS k FROM json_each(?1)`, hit = `p JOIN (${want}) w ON w.sid = p.sid AND w.k = p.k WHERE (p.st = 'y' OR p.cnt = 1)`;
  const rows = (await db.prepare(`SELECT p.sid, p.k, p.srv, p.st, p.cnt, p.by, p.why, p.t, COALESCE((SELECT n FROM st_items i WHERE i.srv = p.srv AND i.k = p.k), 0) AS n FROM st_proofs ${hit} ORDER BY p.sid, p.k`).bind(ids).all()).results || [];
  if (rows.length !== list.length) return { error: "not_accepted", rows };
  if (dry) return { ok: true, changed: 0, rows };
  const all = `(SELECT COUNT(*) FROM st_proofs ${hit}) = ?2`;
  const [, out] = await change(db, [
    db.prepare(`UPDATE st_items SET n = MAX(0, n - (SELECT COUNT(*) FROM st_proofs ${hit} AND p.cnt = 1 AND p.srv = st_items.srv AND p.k = st_items.k)) WHERE k IN (SELECT k FROM (${want})) AND ${all}`).bind(ids, list.length),
    db.prepare(`UPDATE st_proofs SET st = 'n', cnt = 0, why = ?3, t = ?4, by = 'emder' WHERE (sid, k) IN (${want}) AND ${all} RETURNING sid`).bind(ids, list.length, why, Date.now())]);
  return { ok: true, changed: (out.results || []).length, rows };
}

// Warum ein Match als Ganzes nicht zählt: nicht lesbar, oder der Timer war angehalten (scan.cjs, 01.01.2027)
const badWhy = err => (err === "timer_stopped" ? "timer_stopped" : "unreadable");
// Ergebnis des Prüfers für einen Upload (vom Bot). Einmal je Upload; ein zweiter Aufruf ändert nichts.
export async function applyScan(db, L, sid, scan, verify = false) {
  const up = await db.prepare(`SELECT * FROM client_simdata WHERE id = ?`).bind(sid).first();
  if (!up) return { error: "not_found" };
  const claim = await db.prepare(`SELECT mh, uid, srv FROM st_claims WHERE mh = ?`).bind(up.mh).first();
  const srvRaw = String(up.srv || (claim && claim.srv) || ""), srv = SERVERS.has(srvRaw) ? srvRaw : "";
  const old = await db.prepare(`SELECT srv, keys, err, own FROM st_scans WHERE sid = ?`).bind(sid).first();
  // Schon geprüft. Ausnahme: der Server war damals unbekannt und ist inzwischen benannt (z. B. North America), dann zählt das Match jetzt.
  if (old && (old.srv || old.err || !srv)) return { ok: true, dup: true, credited: [] };
  const wrongPvp = scan && scan.ok && PVP_OF[up.kind] && scan.pvp !== undefined && +scan.pvp !== PVP_OF[up.kind];
  if (wrongPvp) scan = { ok: false, error: "kind_pvp" };
  const list = a => (Array.isArray(a) ? a.filter(k => typeof k === "string" && k.length < 40).slice(0, 400) : []);
  let keys = scan && scan.ok ? list(scan.keys) : [];
  let own = scan && scan.ok && Array.isArray(scan.own) ? list(scan.own) : null;
  const bad = old ? "" : !scan || !scan.ok ? String((scan && scan.error) || "unreadable").slice(0, 40) : "";
  if (old) { keys = parseKeys(old.keys) || []; own = parseKeys(old.own); }
  // "geprüft" steht im selben Zug fest wie Belege, Zählung und Punkte: bricht er ab, prüft der Bot das Match noch einmal
  const mark = [old ? nameServer(db, sid, srv)
    : db.prepare(`INSERT INTO st_scans (sid, t, srv, kind, keys, err, own) VALUES (?, ?, ?, ?, ?, ?, ?)`).bind(sid, Date.now(), srv, up.kind, JSON.stringify(keys), bad, own ? JSON.stringify(own) : null),
    db.prepare(`DELETE FROM st_tries WHERE sid = ?`).bind(sid)];
  const uid = claim ? claim.uid : null, twice = { ok: true, dup: true, credited: [] };   // zwei Ergebnisse zum selben Upload im selben Moment: das erste gilt
  const save = cmds => change(db, cmds).catch(e => { if (/UNIQUE constraint failed: st_scans/i.test(String(e && e.message))) return null; throw e; });
  if (bad || !srv) {
    const why = bad ? badWhy(bad) : "no_server";
    if (!await save([...mark, db.prepare(`UPDATE st_claims SET state = 1, sid = ?, srv = ?, pts = 0, why = ? WHERE mh = ?`).bind(sid, srv, why, up.mh)])) return twice;
    return { ok: true, sid, srv, uid, valid: 0, credited: [], why };
  }
  if (verify) {
    const h = await hold(db, L, { sid, srv, keys, own, t: up.t, cnt: 0 });
    if (!await save([...h.cmds, ...mark, ...finish(db, L, { sid, mh: up.mh, srv, t: up.t, rows: [], approved: true, none: "all_confirmed" })])) return twice;
    return { ok: true, sid, srv, uid, valid: h.n, held: h.n, credited: [], why: h.n ? WAIT : "all_confirmed" };
  }
  const rows = worth(L, { srv, keys, own, t: up.t, again: await reopened(db, L, srv, sid) });
  const out = await save([countAll(db, { srv, rows, t: up.t, mh: up.mh, sid, late: !!old }), ...mark, ...finish(db, L, { sid, mh: up.mh, srv, t: up.t, rows, approved: false, none: "no_items" })]);
  if (!out) return twice;
  const f = finished(out.slice(-3));
  return { ok: true, sid, srv, uid: f.uid, valid: rows.length, credited: f.credited, why: rows.length ? f.why : "no_items" };
}

// Alte Uploads noch einmal lesen, nachdem scan.cjs Bond-Nummern falsch zugeordnet hatte (24.12.2026, Emders Auftrag): nur die
// fehlenden Belege dieser Einträge kommen dazu und warten wie neue auf den Prüfer. Nichts wird gelöscht oder umgezählt.
export const AGAIN = /^b(1215|1216|1225|1238|1239|1259|1263)(:out|:lib)?$/;
export async function rescan(db, L, sid, scan) {
  const up = await db.prepare(`SELECT id, mh, t FROM client_simdata WHERE id = ?`).bind(sid).first();
  if (!up) return { error: "not_found" };
  const old = await db.prepare(`SELECT srv, keys, err, own FROM st_scans WHERE sid = ?`).bind(sid).first();
  if (!old || !old.srv || old.err || !scan || !scan.ok || !Array.isArray(scan.keys)) return { ok: true, added: 0 };
  const have = new Set(parseKeys(old.keys) || []), add = [...new Set(scan.keys)].filter(k => typeof k === "string" && AGAIN.test(k) && !have.has(k));
  if (!add.length) return { ok: true, added: 0 };
  const own = (Array.isArray(scan.own) ? scan.own : []).filter(k => add.includes(k)), before = parseKeys(old.own);
  const h = await hold(db, L, { sid, srv: old.srv, keys: add, own, t: up.t, cnt: 0 });
  const mark = db.prepare(`UPDATE st_scans SET keys = ?, own = ? WHERE sid = ?`).bind(JSON.stringify([...have, ...add]), before ? JSON.stringify([...new Set([...before, ...own])]) : null, sid);
  await change(db, [...h.cmds, mark, ...(h.n ? finish(db, L, { sid, mh: up.mh, srv: old.srv, t: up.t, rows: [], approved: true, none: "all_confirmed" }) : [])]);
  return { ok: true, added: h.n };
}

// "dieses Match war von mir" (Client, nach dem anonymen Upload)
async function claim(req, db, L, uid, b, verify) {
  const mh = String(b.mh || "").toLowerCase(), kind = String(b.kind || ""), srvIn = String(b.srv || "");
  if (!/^[0-9a-f]{64}$/.test(mh)) return err("match");
  if (!KINDS.has(kind)) return err("kind");
  const claimed = () => db.prepare(`SELECT uid, srv, state, pts, why FROM st_claims WHERE mh = ?`).bind(mh).first();
  const answer = c => (c.uid === uid ? json({ ok: true, dup: true, state: c.state, pts: c.pts, why: c.why }) : err("taken", 409));
  // eigene Meldung, die noch wartet: unten nachtragen, was beim ersten Mal vielleicht nicht mehr ankam (jeder Schritt zählt nur einmal)
  const old = await claimed(), again = !!old && old.uid === uid && !old.state;
  if (old && !again) return answer(old);
  const up = await db.prepare(`SELECT * FROM client_simdata WHERE mh = ?`).bind(mh).first().catch(noTable());
  if (!up) return again ? answer(old) : err("no_upload", 404);   // erst hochladen, dann melden (der Client versucht es später wieder)
  const srv = [up.srv, old && old.srv, srvIn].map(x => String(x || "")).find(x => SERVERS.has(x)) || "";
  if (!again) {
    const test = kind === "pm" || kind === "fr", t = await take(db, uid, test ? "claim-test" : "claim", test ? CLAIMS_PER_DAY_TEST : CLAIMS_PER_DAY);
    if (!t) return err("limit", 429);
    const ins = await t.run(() => db.prepare(`INSERT OR IGNORE INTO st_claims (mh, uid, srv, kind, t, sid, state) VALUES (?, ?, ?, ?, ?, ?, 0)`).bind(mh, uid, srv, kind, Date.now(), up.id).run());
    if (!ins.meta.changes) { await t.back(); const c = await claimed(); return c ? answer(c) : err("server", 500); }   // beide Spieler melden im selben Moment: nur einer bekommt es
  }
  // schon geprüft (die Meldung kam spät): jetzt nachtragen
  const sc = await db.prepare(`SELECT keys, err, srv, own FROM st_scans WHERE sid = ?`).bind(up.id).first();
  if (!sc) return again ? answer(old) : json({ ok: true, state: 0 });
  const s2 = sc.srv || srv, cmds = [];
  if (sc.err || !s2) cmds.push(db.prepare(`UPDATE st_claims SET state = 1, srv = ?, pts = 0, why = ? WHERE mh = ?`).bind(s2, sc.err ? badWhy(sc.err) : "no_server", mh));
  else {
    const held = (await db.prepare(`SELECT k, own FROM st_proofs WHERE sid = ?`).bind(up.id).all()).results || [], checked = verify || held.length > 0;
    const keys = parseKeys(sc.keys) || [], own = parseKeys(sc.own), late = !sc.srv, back = await reopened(db, L, s2, up.id);   // late = der Server war beim Prüfen noch unbekannt
    // geprüft wird erst noch, oder es ist schon entschieden: dann gibt es die Punkte für das Freigegebene jetzt
    const rows = held.length ? worth(L, { srv: s2, keys: held.map(x => x.k), own: held.filter(x => x.own !== 0).map(x => x.k), t: up.t, again: back })
      : checked ? [] : worth(L, { srv: s2, keys, own, t: up.t, again: back });
    if (checked && !held.length) cmds.push(...(await hold(db, L, { sid: up.id, srv: s2, keys, own, t: up.t, cnt: !late })).cmds);
    if (!checked && late) cmds.push(countAll(db, { srv: s2, rows, t: up.t, mh, sid: up.id, late }));
    if (late) cmds.push(nameServer(db, up.id, s2));
    cmds.push(...finish(db, L, { sid: up.id, mh, srv: s2, t: up.t, rows, approved: checked, none: held.length ? NO_PROOF : checked ? "all_confirmed" : "no_items" }));
  }
  const out = await change(db, [...cmds, db.prepare(`SELECT state, pts, why FROM st_claims WHERE mh = ?`).bind(mh)]), now = out[out.length - 1].results[0];
  return json({ ok: true, state: now.state, pts: now.pts, why: now.why });
}

async function status(db, uid, b) {
  const f = v => (v === true || v === 1 ? 1 : v === false || v === 0 ? 0 : null);
  const srv = SERVERS.has(String(b.srv || "")) ? b.srv : "", ver = String(b.ver || "").replace(/[^\w.\-]/g, "").slice(0, 20);
  await db.prepare(`INSERT INTO st_status (uid, capture, simdata, rewards, srv, ver, t) VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(uid) DO UPDATE SET capture = excluded.capture, simdata = excluded.simdata, rewards = excluded.rewards,
      srv = CASE WHEN excluded.srv = '' THEN st_status.srv ELSE excluded.srv END, ver = excluded.ver, t = excluded.t`)
    .bind(uid, f(b.capture), f(b.simdata), f(b.rewards), srv, ver, Date.now()).run();
  return json({ ok: true });
}

// ---------- Auskunft ----------
/** Die Punktestände aller, der höchste zuerst (für den Platz). Dafür müssen alle Gutschriften gelesen werden, darum nur nach einer Änderung. */
const sums = db => data(db, "sums", async () => ((await db.prepare(`SELECT SUM(pts) AS p FROM st_ledger GROUP BY uid`).all()).results || []).map(r => r.p).filter(p => p > 0).sort((a, b) => b - a));
async function points(db, uid) {
  const month = Date.parse(day().slice(0, 7) + "-01T00:00:00Z");
  const a = await db.prepare(`SELECT COALESCE(SUM(pts), 0) AS p, COUNT(*) AS n, COALESCE(SUM(first), 0) AS f, COALESCE(SUM(CASE WHEN t >= ? THEN pts ELSE 0 END), 0) AS m FROM st_ledger WHERE uid = ?`).bind(month, uid).first();
  return { points: a.p, month: a.m, credits: a.n, firsts: a.f, rank: a.p > 0 ? (await sums(db)).filter(p => p > a.p).length + 1 : null };
}
/** Punkteliste für den Bot: die besten seit einem Zeitpunkt. Mit Konto-IDs, darum nur im Speicher und nie in st_texts. */
export const topList = (db, since, limit) => TOP.get(db, `${since}|${limit}`, async () => (await db.prepare(`SELECT uid, SUM(pts) AS p, COUNT(*) AS n, SUM(first) AS f, MIN(t) AS t0 FROM st_ledger WHERE t >= ?
  GROUP BY uid HAVING p > 0 ORDER BY p DESC, t0 ASC LIMIT ?`).bind(since, limit).all()).results || []);
// Warum ein Test aus einem Match (nicht) zählt, für die Person, die ihn gespielt hat (22.12.2026, Emders Auftrag).
// Aus Entscheidung und Grund des Prüfers (verify_tests.py verdict). "cannot_check" = wir können es noch nicht nachrechnen,
// "not_triggered" / "only_marker" = die Wirkung kam im Match nicht vor. Client und Seite machen daraus den Text.
export function verdictCode(r) {
  const why = String(r.why || "");
  if (why === "timer_stopped") return "timer_stopped";
  if (r.st === "y") return r.own === 0 ? "other_team" : "counted";
  if (r.st === "p") return !why ? "waiting" : /^\d+ markers /.test(why) ? "only_marker" : "cannot_check";
  if (/nothing took effect/.test(why)) return "not_triggered";
  return /^value /.test(why) ? "other_value" : "no_fit";
}
// alles, was der Bot/Client braucht, um "warum keine Belohnung?" zu beantworten
export async function diag(db, L, uid) {
  const mine = `FROM st_claims WHERE uid = ?1`, last8 = `${mine} ORDER BY t DESC, mh LIMIT 8`;
  const [u, tok, own, rs] = await Promise.all([
    db.prepare(`SELECT id FROM users WHERE id = ?`).bind(uid).first().catch(noTable()),
    db.prepare(`SELECT MAX(seen) AS seen, COUNT(*) AS n FROM client_tokens WHERE uid = ?`).bind(uid).first().catch(noTable()),
    points(db, uid),
    db.batch([`SELECT capture, simdata, rewards, srv, ver, t FROM st_status WHERE uid = ?1`,
      `SELECT COUNT(*) AS n, MAX(t) AS t, COALESCE(SUM(CASE WHEN state = 0 THEN 1 ELSE 0 END), 0) AS open ${mine}`,
      `SELECT t, srv, kind, state, pts, why, sid ${last8}`,
      `SELECT id, srv, k, pts, t, src, note, first FROM st_ledger WHERE uid = ?1 ORDER BY id DESC LIMIT 12`,
      `SELECT sid, k, st, own, why FROM st_proofs WHERE sid IN (SELECT sid FROM (SELECT sid ${last8})) ORDER BY k`].map(q => db.prepare(q).bind(uid)))
  ]), [st, cl] = [rs[0].results[0], rs[1].results[0]], [last, led] = [rs[2], rs[3]];
  const name = k => { const it = L.by.get(k); return it ? `${it.nm}: ${it.ti}` : k || ""; };
  const proofs = {}; for (const r of rs[4].results || []) (proofs[r.sid] ||= []).push({ k: r.k, name: name(r.k), code: verdictCode(r) });
  return Object.assign({ hub: !!u, client: !!(tok && tok.n), client_seen: tok ? tok.seen : null,
    status: st ? { capture: st.capture, simdata: st.simdata, rewards: st.rewards, srv: st.srv, ver: st.ver, t: st.t } : null,
    claims: { n: cl.n, t: cl.t, open: cl.open },
    matches: (last.results || []).map(r => ({ t: r.t, srv: r.srv, kind: r.kind, state: r.state, pts: r.pts, why: r.why, tests: (proofs[r.sid] || []).slice(0, 20) })),
    ledger: (led.results || []).map(r => ({ id: r.id, srv: r.srv, k: r.k, name: name(r.k), pts: r.pts, t: r.t, src: r.src, note: r.note || "", first: !!r.first })) }, own);
}
export async function counts(db, srv) {
  const rs = await db.prepare(`SELECT k, n FROM st_items WHERE srv = ?`).bind(srv).all();
  const n = {}; for (const r of rs.results || []) n[r.k] = r.n;
  return n;
}
/** Zählung aller Server auf einmal: { Server: { Eintrag: Matches } } */
export async function allCounts(db, L) {
  const by = Object.fromEntries(L.servers.map(s => [s.id, {}]));
  for (const r of (await db.prepare(`SELECT srv, k, n FROM st_items`).all()).results || []) if (by[r.srv]) by[r.srv][r.k] = r.n;
  return by;
}
// Wartende Belege je Eintrag (p). stuck = Einträge mit mindestens HOLD Belegen, die der Prüfer gesehen und nicht entschieden hat.
// "Nur Marker" zählt dabei nicht mit: die Wirkung kam nicht vor, ein neues Match kann sie zeigen. Beides in einem Durchgang (Lesezeilen).
const HOLD = 5;
export async function pending(db, srv) {
  const rs = await db.prepare(`SELECT k, COUNT(*) AS n, SUM(why != '' AND why NOT GLOB '[0-9]* marker*') AS u FROM st_proofs WHERE st = 'p' AND srv = ? GROUP BY k`).bind(srv).all();
  const p = {}, stuck = []; for (const r of rs.results || []) { p[r.k] = r.n; if (r.u >= HOLD) stuck.push(r.k); }
  return { p, stuck };
}
export const waiting = async (db, srv) => (await pending(db, srv)).p;
// Genug Aufnahmen, noch nicht entscheidbar (31.12.2026): offen, viele unklare Belege und noch nie einer angenommen. Noch ein Match bringt
// dort vermutlich nichts, Seite, Client und App stellen den Test nach unten. Ändert weder Zählung noch Punkte.
export async function holding(db, L, srv, n, stuck) {
  const s = L.srv.get(srv), out = {}, ask = stuck.filter(k => L.by.has(k) && baseOf(L.by.get(k), s) + (n[k] || 0) < L.need);
  if (!ask.length) return out;
  const rs = await db.prepare(`SELECT value AS k FROM json_each(?2) c WHERE NOT EXISTS (SELECT 1 FROM st_proofs y WHERE y.st = 'y' AND y.srv = ?1 AND y.k = c.value)`).bind(srv, JSON.stringify(ask)).all();
  for (const r of rs.results || []) out[r.k] = 1;
  return out;
}
export async function summary(db, L) {
  const today = day(), by = await allCounts(db, L), again = await reopenedAll(db, L, by);
  const servers = L.servers.map(s => {
    let total = 0, done = 0, part = 0;
    for (const it of L.items) {
      if (!available(it, s, today)) continue;
      const n = again[s.id].has(it.k) ? L.need - 1 : baseOf(it, s) + (by[s.id][it.k] || 0);
      total++; if (n >= L.need) done++; else if (n > 0) part++;
    }
    return { id: s.id, name: s.name, flag: s.flag, cap: s.cap, total, done, part };
  });
  const t = await db.prepare(`SELECT COUNT(DISTINCT uid) AS u, COUNT(*) AS n FROM st_ledger WHERE pts > 0`).first();
  return { need: L.need, servers, testers: t.u, credits: t.n };
}

// Offene Seiten, Client und Bot fragen den Stand etwa jede Minute ab. D1 rechnet nach gelesenen Zeilen ab (kostenlos 5 Millionen am Tag),
// darum steht jede Antwort als fertiger Text in st_texts: gerechnet wird nur nach einer Änderung, sonst sind es zwei Zeilen je Abruf. Ein Text
// gilt, solange st_marks 'rev' noch die Nummer hat, die vor dem Rechnen darin stand, und höchstens 30 Minuten (falls jemand die Datenbank am
// Dienst vorbei ändert). Dazu 20 Sekunden im Speicher der Instanz und ETag (chat-api/memo.js).
const TEXT_MS = 1800e3, M = memo(20e3), TOP = memo(60e3), clear = () => { M.clear(); TOP.clear(); }; let since = 0;
/** Alles neu rechnen (für Tests, die die Datenbank am Dienst vorbei ändern). */
export const resetMemo = () => { clear(); since = Date.now(); };
/** Jede Änderung an Zählung, Belegen, Punkten oder Gesamtstand läuft hierdurch: im selben Zug steigt die Nummer, damit gilt kein alter Text mehr. */
export async function change(db, cmds) {
  try {
    return (await db.batch([...cmds, db.prepare(`INSERT INTO st_marks (k, n, t) VALUES ('rev', 1, ?) ON CONFLICT(k) DO UPDATE SET n = n + 1, t = excluded.t`).bind(Date.now())])).slice(0, -1);
  } finally { clear(); }   // auch wenn nur die Antwort der Datenbank verloren ging
}
async function stored(db, key, make) {
  const now = Date.now(), [mark, text] = (await db.batch([db.prepare(`SELECT n FROM st_marks WHERE k = 'rev'`), db.prepare(`SELECT rev, t, tag, body FROM st_texts WHERE k = ?`).bind(key)])).map(r => r.results[0]), rev = mark ? mark.n : 0;
  if (text && text.rev === rev && text.t > since && Math.abs(now - text.t) < TEXT_MS) return ready(text.body, text.tag);
  const body = JSON.stringify(await make()), tag = await tagOf(body);
  await db.batch([db.prepare(`INSERT INTO st_texts (k, rev, t, tag, body) VALUES (?, ?, ?, ?, ?) ON CONFLICT(k) DO UPDATE SET rev = excluded.rev, t = excluded.t, tag = excluded.tag, body = excluded.body WHERE excluded.rev >= rev`).bind(key, rev, now, tag, body),
    db.prepare(`DELETE FROM st_texts WHERE t < ?`).bind(now - 864e5)]).catch(e => console.log("tests: Text nicht gemerkt, " + (e && e.message)));   // dann rechnet der nächste Aufruf noch einmal
  return ready(body, tag);
}
// FORM erhöhen, wenn sich der Aufbau einer dieser Antworten ändert: Sonst käme nach dem Veröffentlichen bis zu 30 Minuten lang noch der alte Text
const FORM = 2, cached = (req, db, L, name, make) => { const key = `${FORM}|${name}|${day()}|${L.id}`; return M.reply(req, db, key, () => stored(db, key, make)); };
const data = async (db, key, make) => JSON.parse((await M.get(db, key, () => stored(db, key, make))).body);

export async function onRequest({ request: req, env }) {
  const db = env.ACCOUNTS_DB; if (!db) return err("off", 503);
  try {
    await ensure(db);
    const url = new URL(req.url), q = url.searchParams, L = await loadList(env, req);
    if (req.method === "GET") {
      if (q.get("summary")) return await cached(req, db, L, "summary", () => summary(db, L));
      if (q.get("checks")) {   // Gesamtstand des Prüfers (wie window.HFH_CHK in wiki/lib/herkunft-checks.js), leer = noch keiner
        return await M.reply(req, db, "checks", async () => { const c = await db.prepare(`SELECT data FROM st_checks WHERE id = 1`).first(); return c ? JSON.parse(c.data) : {}; }, "public, max-age=300");
      }
      if (q.get("me")) {
        const uid = (await tokenUid(req, db)) || (await sessionUid(req, db));
        if (!uid) return err("login", 401);
        return json(await diag(db, L, uid));
      }
      const srv = q.get("server") || "gl";
      if (!L.srv.has(srv)) return err("server");
      return await cached(req, db, L, "srv:" + srv, async () => {
        const n = await openCounts(db, L, srv), w = await pending(db, srv);
        return { srv, need: L.need, n, p: w.p, hold: await holding(db, L, srv, n, w.stuck) };
      });
    }
    if (req.method === "POST") {
      const uid = await tokenUid(req, db); if (!uid) return err("token", 401);
      let b; try { b = await readJson(req, 2000); } catch (e) { return badBody(e); }
      if (b.op === "status") return await status(db, uid, b);
      if (b.op === "claim") return await claim(req, db, L, uid, b, verifyOn(env));
      return err("op");
    }
    return err("method", 405);
  } catch (e) {
    console.log("tests:", String(e && e.message || e).slice(0, 200));
    // Meldungen aus dem Client: nach fünf Serverfehlern gibt er eine Gutschrift auf (gut zwei Minuten), nach 429 behält er sie und fragt weiter
    return req.method === "POST" ? json({ error: "busy" }, 429, { "retry-after": "60" }) : err("server", 500);
  }
}
