// Statusseite (23.12.2026, Emders Wunsch): Was läuft, was nicht, und seit wann? Gemeinsamer Teil von
//   functions/api/status.js        Zustand aller Teile, Seite: /status/
//   functions/api/bot/alive.js     Lebenszeichen des Discord-Bots, alle 5 Minuten
//   functions/api/_middleware.js   zählt Fehler der Dienste
// Alarm von außen: .github/workflows/status.yml. Erklärung: tools/status/README.md. Tests: tools/status/dienst-test.mjs
//
// Zustände: ok, warn (läuft, aber jemand sollte hinsehen), down (geht nicht), unknown (keine Auskunft).
// Gespeichert wird nichts über Personen: Zustände, Versionen, Uhrzeiten und Fehlerzahlen je Dienst.
import { dbSize, dbMax } from "./room.js";
import { anon, take } from "./limit.js";
import { LIMIT, SCHEMA as USE, isFull, midnight, percent, today } from "./quota.js";

const MIN = 60e3, HOUR = 36e5, DAY = 864e5;
export const SILENT = 12 * MIN;           // der Bot meldet sich alle 5 Minuten, erst nach 12 ohne Zeichen gilt er als weg
const BOT_LAG = DAY;                      // so lange darf der Bot nach einem neuen Simulator die alte Version haben (eigener Schritt)
const FULL = 80, SLOW = 2000;             // Prozent belegt, Millisekunden für die einfachste Abfrage
const NEAR = 70;                          // Prozent vom Tageslimit der Datenbank (quota.js). Ist es erreicht, geht bis 0 Uhr UTC nichts mehr
// Geduld in ms: Lesen, Versionen, Speichern, noch einmal Lesen. Zusammen weniger als die 15 Sekunden, die Seite und Alarm warten
const WAIT = 4500, WAIT_VER = 2500, WAIT_SAVE = 3000, WAIT_AGAIN = 2000;
const ERR_WARN = 20, ERR_MAX = 200;       // Fehler in 24 Stunden bis zum Hinweis; mehr zählt der Hub je Stunde und Dienst nicht
const ERR_EACH = 5;                       // … und nicht mehr am Tag von einem Anschluss: „viele Fehler“ heißt, dass es mehrere trifft
const KEEP = 40, SHOW = 20;               // Einträge je Teil im Verlauf und davon in der Liste. Der Alarm sucht darin das Ende eines Ausfalls
const NAMES = { srv_gl: "Server Global", srv_jp: "Server Japan" };   // stehen nur in der Antwort an Emder, nie im Text der Seite
const SERVERS = ["gl", "jp"];
const PARTS = ["hub", "db", "chat", "bot", ...SERVERS.map(s => "srv_" + s), "sim", "err"];

export const SCHEMA = [
  // bot = letztes Lebenszeichen, ver:<Ort> = Simulator-Version (tag = ETag der Seite, at = seit wann), ping = letzte Schreibprobe,
  // lag = Version, mit der der Bot zurückliegt, at = seit wann (leer = er liegt nicht zurück)
  `CREATE TABLE IF NOT EXISTS status_note (k TEXT PRIMARY KEY, v TEXT NOT NULL, tag TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL) WITHOUT ROWID`,
  // ein Eintrag je Wechsel; ein Ausfall dauert bis zum nächsten Eintrag desselben Teils. Es zählt die Uhrzeit (at), nicht die Reihenfolge des
  // Eintragens: einen Ausfall der Datenbank kann erst jemand eintragen, wenn sie wieder geht
  `CREATE TABLE IF NOT EXISTS status_log (id INTEGER PRIMARY KEY, part TEXT NOT NULL, state TEXT NOT NULL, code TEXT NOT NULL, at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS status_log_part ON status_log(part, at, id)`,
  `CREATE TABLE IF NOT EXISTS status_err (hour INTEGER NOT NULL, grp TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (hour, grp)) WITHOUT ROWID`,
  ...USE
];
/** Die Vorschau eines Branches (<Name>.<Projekt>.pages.dev) kann dieselbe Datenbank haben. Sie zeigt ihren Zustand und den Verlauf, schreibt
 *  aber nichts hinein und zählt keine Fehler: sonst stünde auf der echten Seite, was nur ein unfertiger Stand hat. */
export const isPreview = url => /^[^.]+\.[^.]+\.pages\.dev$/.test(new URL(url).hostname);

// wie in limit.js: einmal am Tag je Instanz, und gemerkt wird nur, dass es geklappt hat
let ready = 0;
async function ensure(db) {
  const now = Date.now(), day = Math.floor(now / DAY); if (ready === day) return;
  await db.batch([...SCHEMA.map(s => db.prepare(s)), db.prepare(`DELETE FROM status_err WHERE hour < ?`).bind(Math.floor(now / HOUR) - 48), db.prepare(`DELETE FROM status_use WHERE day < ?`).bind(today(now) - 14)]);
  ready = day;
}
/** Wartet höchstens ms, danach ein Fehler: eine Datenbank kann auch hängen, ohne etwas zu melden. */
export const late = (p, ms) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error("timeout")), Math.max(1, ms)); })]).finally(() => clearTimeout(t)); };
/** Ein einzelner Aussetzer ist kein Ausfall: zwei Versuche bis `until`. Der zweite beginnt nach einem Fehler gleich, sonst nach der halben Zeit, und
 *  der erste läuft dabei weiter. So zählt weder ein Hänger noch eine langsame Antwort als Ausfall. f muss zweimal laufen dürfen. */
async function steady(f, until = Date.now() + WAIT) {
  const run = async () => f(), left = () => until - Date.now(); let go, done = false;
  const start = new Promise(r => { go = r; }), timer = setTimeout(go, left() / 2), one = run(), two = start.then(() => done || left() < 100 ? one : run());
  one.catch(() => setTimeout(go, 150));
  try { return await late(Promise.any([one, two]), left()); } catch (e) { throw e.errors ? e.errors[1] : e; } finally { done = true; clearTimeout(timer); }
}

// ---------- Verlauf ----------
/** Was als Wechsel zählt: der Zustand. Nur zur Datenbank gibt es zwei verschiedene Hinweise (fast voll, nah am Tageslimit), dort auch der Grund. */
const kind = (part, state, code) => part === "db" && state === "warn" ? code : state, KIND = `CASE WHEN part = 'db' AND state = 'warn' THEN code ELSE state END`;
/** Ein Eintrag, aber nur, wenn der davor und der danach etwas anderes sagen. Prüfen und Schreiben sind eine Anweisung: so gibt es
 *  auch bei gleichzeitigen Aufrufen genau einen Eintrag je Wechsel, egal in welcher Reihenfolge sie schreiben. */
const change = (db, part, state, code, at) => db.prepare(`INSERT INTO status_log (part, state, code, at) SELECT ?1, ?2, ?3, ?4
  WHERE ?5 IS NOT (SELECT ${KIND} FROM status_log WHERE part = ?1 AND at <= ?4 ORDER BY at DESC, id DESC LIMIT 1)
    AND ?5 IS NOT (SELECT ${KIND} FROM status_log WHERE part = ?1 AND at > ?4 ORDER BY at, id LIMIT 1)`).bind(part, state, code, at, kind(part, state, code));
// je Teil begrenzt: ein Server, der ständig an- und ausgeht, verdrängt die Ausfälle der anderen nicht
const trim = (db, part) => db.prepare(`DELETE FROM status_log WHERE part = ?1 AND at <= (SELECT at FROM status_log WHERE part = ?1 ORDER BY at DESC, id DESC LIMIT 1 OFFSET ?2)`).bind(part, KEEP);
/** changes = [Teil, Zustand, Code, Zeit], dazu weitere Anweisungen, alles in einem Zug. Gibt die Antworten der weiteren zurück. */
async function record(db, changes, more = []) {
  const res = await db.batch([...changes.map(c => change(db, ...c)), ...more]);
  const grown = changes.filter((c, i) => res[i].meta.changes > 0).map(c => c[0]);
  if (grown.length) await db.batch([...new Set(grown)].map(p => trim(db, p))).catch(() => null);   // sonst beim nächsten Wechsel
  return res.slice(changes.length);
}
const LAST = db => db.prepare(`SELECT part, state, code, at FROM status_log WHERE id IN (SELECT (SELECT id FROM status_log WHERE part = p.value ORDER BY at DESC, id DESC LIMIT 1) FROM json_each(?) p)`).bind(JSON.stringify(PARTS));
const OUTAGES = db => db.prepare(`SELECT l.part, l.state, l.code, l.at, (SELECT n.at FROM status_log n WHERE n.part = l.part AND (n.at, n.id) > (l.at, l.id) ORDER BY n.at, n.id LIMIT 1) AS till
  FROM json_each(?1) p JOIN status_log l ON l.id IN (SELECT id FROM status_log WHERE part = p.value AND state IN ('down', 'warn') ORDER BY at DESC, id DESC LIMIT ?2) ORDER BY l.at DESC, l.id DESC`).bind(JSON.stringify(PARTS), SHOW);
const FIRST = db => db.prepare(`SELECT at FROM status_log ORDER BY id LIMIT 1`);
const VERSION = (db, place, v, tag, at) => db.prepare(`INSERT INTO status_note (k, v, tag, at) VALUES (?1, ?2, ?3, ?4)
  ON CONFLICT(k) DO UPDATE SET v = ?2, tag = ?3, at = CASE WHEN v = ?2 THEN at ELSE ?4 END WHERE v <> ?2 OR tag <> ?3`).bind("ver:" + place, v, tag, at);
const LAG = (db, v, at) => db.prepare(`INSERT INTO status_note (k, v, at) VALUES ('lag', ?1, ?2) ON CONFLICT(k) DO UPDATE SET v = ?1, at = ?2 WHERE v <> ?1`).bind(v, at);
// höchstens alle 10 Minuten wirklich etwas schreiben: Lesen kann gehen, während Speichern an einer Grenze hängt
const PING = (db, now, every = 600000) => db.prepare(`INSERT INTO status_note (k, v, at) VALUES ('ping', '', ?1) ON CONFLICT(k) DO UPDATE SET at = ?1 WHERE at <= ?1 - ?2`).bind(now, every);
/** Lässt sich gerade etwas speichern? Wirft nie. */
export const canWrite = db => late((async () => { await PING(db, Date.now(), 0).run(); })(), 3000).then(() => true, () => false);

// ---------- Lebenszeichen des Bots ----------
const text = (s, n, drop) => (typeof s === "string" || typeof s === "number" ? String(s) : "").normalize("NFKC").replace(drop, "").replace(/\s+/g, " ").trim().slice(0, n);
const when = (t, now) => Number.isFinite(t) && t > 0 ? Math.min(Math.floor(t), now) : 0;
/** Nur Bekanntes übernehmen: Unbekanntes und Unlesbares fällt weg. null = ohne Stand (v), das ist Pflicht.
 *  Namen der Läufe ohne Punkt und Doppelpunkt: so kann keine Adresse hineingeraten. */
export function readBeat(b, now = Date.now()) {
  const v = text(b.v, 40, /[^\w.+-]/g); if (!v) return null;
  const s = { v, jobs: {}, servers: {} };
  if (/^\d{1,4}(\.\d{1,6}){1,3}$/.test(b.sim)) s.sim = b.sim;
  if (when(b.start, now)) s.start = when(b.start, now);
  for (const [name, t] of Object.entries(b.jobs && typeof b.jobs === "object" ? b.jobs : {})) {
    const n = text(name, 40, /[^\p{L}\p{N} _\-/()+]/gu);
    if (n && (t === null || typeof t === "number") && Object.keys(s.jobs).length < 20) s.jobs[n] = when(t, now);   // 0 = noch nie geglückt
  }
  for (const x of Array.isArray(b.servers) ? b.servers : []) if (x && SERVERS.includes(x.id) && typeof x.up === "boolean") s.servers[x.id] = x.up;
  if (Array.isArray(b.lost)) s.lost = b.lost.filter(x => Array.isArray(x) && when(x[0], now)).map(([t, code]) => ({ at: when(t, now), noDb: code === 503 })).sort((x, y) => x.at - y.at);
  return s;
}
/** Was war seit dem letzten Zeichen (old)? → Einträge für den Verlauf. lost = vergebliche Versuche des Bots, undefined = er sagt nichts dazu.
 *  Nur hier kommen Ausfälle des Bots und der Datenbank in den Verlauf: Ist die Datenbank weg, kann sie niemand eintragen, und wer später
 *  nachsieht, kann nicht unterscheiden, ob der Bot schwieg oder ob seine Zeichen nicht ankamen. Der Bot weiß es. */
function past(old, lost, now) {
  if (!old || !lost) return [];
  const t = [{ at: old }, ...lost.filter(x => x.at > old), { at: now }], bot = [], base = [];
  // Länger kein einziger Versuch: da lief der Bot nicht
  for (let i = 1; i < t.length; i++) if (t[i].at - t[i - 1].at >= SILENT) bot.push(["bot", "down", "silent", t[i - 1].at], ["bot", "ok", "ok", t[i].at]);
  // „Datenbank geht nicht“ mindestens zweimal, dazwischen höchstens Versuche ohne Auskunft: ein Ausfall, vom ersten bis zum Versuch nach dem letzten.
  // Einmal ist ein Aussetzer. Kam danach länger kein Versuch, endet er mit dem letzten: mehr weiß niemand
  const no = t.map((x, i) => x.noDb ? i : 0).filter(Boolean);
  for (let from = 0, i = 1; i <= no.length; i++) {
    const last = no[i - 1]; if (i < no.length && t[no[i]].at - t[last].at < SILENT) continue;
    if (i - from > 1) base.push(["db", "down", "no_answer", t[no[from]].at], ["db", "ok", "ok", t[t[last + 1].at - t[last].at < SILENT ? last + 1 : last].at]);
    from = i;
  }
  return [...bot.slice(-10), ...base.slice(-10)];   // die letzten fünf Ausfälle genügen: D1 erlaubt im Gratis-Tarif 50 Anweisungen je Aufruf
}
export async function saveBeat(db, { lost, ...s }, now = Date.now()) {
  await ensure(db);
  const last = lastBeat(await db.prepare(`SELECT v, at FROM status_note WHERE k = 'bot'`).first());
  // Fehlt ein Server im Zeichen (frisch gestartet und noch nicht nachgesehen), gilt sein letzter Stand kurz weiter. Danach weiß niemand mehr
  // etwas über ihn: ein Ausfall läuft dann nicht für immer weiter
  const before = last ? last.servers : {}, miss = last && last.miss || {}, dropped = [];
  for (const id of Object.keys(before)) if (!(id in s.servers)) {
    const since = miss[id] || now; if (now - since >= SILENT) { dropped.push(id); continue; }
    s.servers[id] = before[id]; (s.miss ||= {})[id] = since;
  }
  await record(db, [
    ...past(last ? last.at : 0, lost, now), ["bot", "ok", "ok", now],
    ...Object.entries(s.servers).map(([id, up]) => ["srv_" + id, up ? "ok" : "down", up ? "ok" : "closed", now]),
    ...dropped.map(id => ["srv_" + id, "unknown", "none", now])
  ], [
    db.prepare(`INSERT INTO status_note (k, v, at) VALUES ('bot', ?1, ?2) ON CONFLICT(k) DO UPDATE SET v = ?1, at = ?2 WHERE at <= ?2`).bind(JSON.stringify(s), now),
    ...(s.sim ? [VERSION(db, "bot", s.sim, "", now)] : [])
  ]);
}

// ---------- Fehler der Dienste ----------
const GROUPS = new Set(["acct", "bot", "bot/alive", "bot/help", "bot/remind", "bot/tests", "bot/wars", "cap", "chat", "client", "client/access", "client/accuracy", "client/board", "client/chat", "client/duel",
  "client/feedback", "client/help", "client/people", "client/remind", "client/review", "client/scenes", "client/seen", "client/simdata", "client/social", "client/tests", "client/wars",
  "client/youtube", "com", "csp", "priv", "share", "stats", "status"]);
// feste Liste statt der Adresse selbst: in Adressen stehen Kennungen von Teams, Matches und Personen
const groupOf = path => { const [a, b] = path.replace(/^\/api\//, "").split("/"); return GROUPS.has(a + "/" + b) ? a + "/" + b : GROUPS.has(a) ? a : "other"; };
let pause = 0;   // nach einem Fehlschlag kurz nicht zählen: eine Datenbank, die klemmt, bekommt nicht noch mehr Arbeit
/** Wirft nie. Der Aufrufer hängt es an waitUntil und wartet nicht darauf. */
export async function addError(db, req, now = Date.now()) {
  if (now < pause) return;
  try {
    await late((async () => {
      if (!(await take(db, await anon(req, db, "err"), "err", ERR_EACH))) return;
      await ensure(db);
      await db.prepare(`INSERT INTO status_err (hour, grp, n) VALUES (?1, ?2, 1) ON CONFLICT(hour, grp) DO UPDATE SET n = n + 1 WHERE n < ?3`).bind(Math.floor(now / HOUR), groupOf(new URL(req.url).pathname), ERR_MAX).run();
    })(), WAIT);
  } catch (e) { pause = now + 30e3; }
}

// ---------- Simulator-Version: Kern, CC-Seite, Peak-Seite ----------
const SHOWN = /HFH\.VERSION = '([\d.]{3,20})'/;
const PLACES = { core: ["/sim/core/manifest.json", /"version":\s*"([\d.]{3,20})"/], cc: ["/cc/", SHOWN], peak: ["/peak/", SHOWN] };
const known = new Map();   // Ort -> {tag, v}. Die Seiten sind mehrere MB groß: gelesen werden sie nur, wenn ihr ETag neu ist
async function readVersion(env, url, re) {   // "" = ganz gelesen, keine Version gefunden. Das merkt sich der Hub, einen Fehler nicht
  const r = await env.ASSETS.fetch(new Request(url)); if (r.status !== 200 || !r.body) throw new Error("Antwort " + r.status);
  const rd = r.body.getReader(), dec = new TextDecoder(); let rest = "";
  for (;;) {
    const { done, value } = await rd.read(); if (done) return "";
    rest += dec.decode(value, { stream: true });
    const m = re.exec(rest); if (m) { rd.cancel().catch(() => null); return m[1]; }
    rest = rest.slice(-60);   // die Stelle kann genau auf der Grenze zwischen zwei Stücken liegen
  }
}
/** Antworten die Hauptseiten? {ok, tags} */
async function look(env, base) {
  const head = path => steady(async () => { const r = await env.ASSETS.fetch(new Request(base + path, { method: "HEAD" })); if (r.status !== 200) throw new Error("Antwort " + r.status); return r.headers.get("etag") || "-"; });
  const names = Object.keys(PLACES), [start, ...tags] = await Promise.all(["/", ...names.map(n => PLACES[n][0])].map(p => head(p).catch(() => null)));
  return { ok: !!start && names.every((n, i) => tags[i] || n === "core"), tags: Object.fromEntries(names.map((n, i) => [n, tags[i]])) };
}
/** Version je Ort; `notes` = was die Datenbank schon weiß. Ohne ETag ("-") gilt der letzte Stand dieser Instanz 10 Minuten. */
async function versions(env, base, tags, notes, now) {
  const out = {};
  await Promise.all(Object.entries(PLACES).map(async ([n, [path, re]]) => {
    const tag = tags[n], note = notes["ver:" + n], mem = known.get(n);
    if (!tag) return;
    if (tag !== "-" && note && note.tag === tag) out[n] = note.v;
    else if (mem && mem.tag === tag && (tag !== "-" || now - mem.at < 10 * MIN)) out[n] = mem.v;
    else { out[n] = await late(readVersion(env, base + path, re), WAIT_VER).catch(() => null); if (out[n] !== null) known.set(n, { tag, v: out[n], at: now }); }
  }));
  return out;
}

// ---------- Zustand aller Teile ----------
/** Was die Datenbank weiß. broken = Code, wenn etwas mit ihr nicht stimmt; blind = sie hat gar nichts gesagt. */
async function read(env, now) {
  const db = env.ACCOUNTS_DB, d = { broken: "no_answer", blind: true, ms: null, size: 0, notes: {}, errs: [], use: [] }, until = Date.now() + WAIT;
  try {
    const t = Date.now(); d.size = await steady(() => dbSize(db), until); d.ms = Date.now() - t;
    const rows = () => db.batch([
      db.prepare(`SELECT k, v, tag, at FROM status_note`),
      db.prepare(`SELECT grp, SUM(n) AS n, MAX(n) AS top, MAX(hour) AS hour FROM status_err WHERE hour > ? GROUP BY grp ORDER BY n DESC`).bind(Math.floor(now / HOUR) - 24),
      db.prepare(`SELECT day, tab, r, w FROM status_use WHERE day >= ?`).bind(today(now) - 1)
    ]);
    // Tabellen legt das Lesen nur an, wenn sie fehlen: hängt das Schreiben, soll es trotzdem gehen
    const [notes, errs, use] = await steady(() => rows().catch(e => { if (!/no such table/i.test(e && e.message)) throw e; return ensure(db).then(rows); }), until);
    d.notes = Object.fromEntries(notes.results.map(x => [x.k, x])); d.errs = errs.results; d.use = use.results;
    d.blind = false; d.broken = "";
  } catch (e) { console.log("[status] Lesen: " + (e && e.message)); if (isFull(e)) d.broken = "limit"; }
  return d;
}
function lastBeat(note) { try { return { jobs: {}, servers: {}, ...JSON.parse(note.v), at: note.at }; } catch (e) { return null; } }   // null = noch nie

const worst = parts => ["down", "warn", "unknown", "ok"].find(s => parts.some(p => p.state === s));   // der schlechteste Zustand von allen

/** Ein Tageslimit gibt es nur im Gratis-Tarif, und der hört bei 500 MB auf (room.js). */
const daily = (env, d) => dbMax(env, d.size) <= 500e6, onDay = (d, day) => d.use.filter(x => x.day === day);
/** Was die Dienste heute und gestern verbraucht haben, und welche Tabellen heute am meisten. Die genauen Zahlen bekommt nur Emder. */
function usage(env, d, now) {
  if (d.blind) return null;
  const cur = onDay(d, today(now)), was = onDay(d, today(now) - 1), all = rows => ({ r: rows.reduce((a, x) => a + x.r, 0), w: rows.reduce((a, x) => a + x.w, 0), pct: percent(rows) }), share = x => Math.max(x.r / LIMIT.r, x.w / LIMIT.w);
  return { max: daily(env, d) ? LIMIT : null, today: all(cur), before: all(was), top: cur.sort((a, b) => share(b) - share(a)).slice(0, 6).map(({ tab, r, w }) => ({ tab, r, w })), until: midnight(now) };
}

/** Aus dem, was bekannt ist, den Zustand jedes Teils machen. Fragt und speichert nichts. */
function judge(env, now, d, pagesOk, sim) {
  const out = [], add = (id, [state, code], more) => out.push({ id, state, code, at: now, since: null, ...more }), OK = ["ok", "ok"];
  add("hub", pagesOk ? OK : ["down", "page"]);

  const pct = d.size ? Math.floor(d.size / dbMax(env, d.size) * 100) : null, near = daily(env, d) && percent(onDay(d, today(now))) >= NEAR;
  const base = d.broken ? ["down", d.broken] : near ? ["warn", "near"] : pct >= FULL ? ["warn", "full"] : d.ms >= SLOW ? ["warn", "slow"] : OK;
  add("db", base, { ms: d.ms, pct, ...(near || /^limit/.test(d.broken) ? { until: midnight(now) } : {}) });

  // Ob die KI wirklich antwortet, fragt hier niemand (jede Frage kostet Geld). Ihre Fehler stehen im Zähler ganz unten
  add("chat", env.CHAT_OFF === "1" ? ["warn", "off"] : !env.ANTHROPIC_API_KEY || !env.ACCOUNTS_DB ? ["down", "no_key"] : d.broken ? ["down", "db"] : OK);

  const beat = d.blind ? null : lastBeat(d.notes.bot), heard = beat ? { at: beat.at } : {};
  // Geht die Datenbank nach einem Ausfall wieder, fehlt das Zeichen des Bots noch, bis er es das nächste Mal versucht (höchstens 5 Minuten). Die Seite
  // sagt so lange, dass er sich nicht meldet. In den Verlauf kommt das nicht, und der Alarm wartet es ab (tools/status/check.mjs)
  let bot = OK;
  if (d.blind) bot = ["unknown", "no_db"];
  else if (!beat) bot = ["unknown", "none"];
  else if (now - beat.at >= SILENT) bot = d.broken ? ["unknown", "no_db"] : ["down", "silent"];
  add("bot", bot, heard);

  for (const id of SERVERS) {
    const up = beat ? beat.servers[id] : null;
    let s = bot;                                                              // schweigt der Bot, weiß der Hub nichts über die Server …
    if (up === undefined) s = ["unknown", "none"];
    else if (up === false) s = ["down", bot === OK ? "closed" : "closed_old"];   // … außer dem letzten Stand: der Ausfall gilt, bis der Bot etwas anderes meldet
    else if (bot[0] === "down") s = ["unknown", "no_bot"];
    add("srv_" + id, s, heard);
  }

  const v = { core: sim.core || null, cc: sim.cc || null, peak: sim.peak || null, bot: bot === OK && beat.sim || null };
  const others = ["cc", "peak", "bot"], other = v.core ? others.filter(k => v[k] && v[k] !== v.core) : [];
  // Fehlt gerade eine Version, zählt ihr letzter bekannter Stand: Ein Unterschied ist nicht behoben, nur weil niemand nachsehen konnte
  const then = k => k === "bot" ? beat && beat.sim : sim[k] !== "" && (d.notes["ver:" + k] || {}).v, unsure = d.blind || others.some(k => !v[k] && then(k) && then(k) !== v.core);
  const { lag } = d.notes, soon = other.join() === "bot" && !(lag && lag.v === v.bot && now - lag.at >= BOT_LAG);
  add("sim", !v.core ? ["unknown", "none"] : other.length ? soon ? ["ok", "bot_soon"] : ["warn", "differs"] : unsure ? ["unknown", "old"] : OK, { v });

  const n = d.errs.reduce((a, e) => a + e.n, 0);
  add("err", d.blind ? ["unknown", "no_db"] : n >= ERR_WARN ? ["warn", "many"] : OK, { n: d.blind ? null : n, min: d.errs.some(e => e.top >= ERR_MAX) });
  return out;
}

const isOwn = x => (x.id || x.part).startsWith("srv_");
/** Was jeder sehen darf. Die Server gehen nur Emder etwas an: für alle anderen fehlen sie ganz, auch im Zustand oben. Der Alarm auf GitHub fragt
 *  ohne Anmeldung: own sagt ihm je Server, ob und seit wann etwas fehlt, in fester Reihenfolge und ohne Namen. */
export function forAll({ more, ...out }) {
  const parts = out.parts.filter(p => !isOwn(p)), log = out.log || [];
  return { ...out, state: worst(parts), parts, log: out.log && log.filter(o => !isOwn(o)),
    own: out.parts.filter(isOwn).map(p => ({ state: p.code === "none" ? "none" : p.state, since: p.since, log: log.filter(o => o.part === p.id).map(({ from, to }) => ({ from, to })) })) };
}

/** → {at, state, parts, log, first, more}, alles für Emder. Für die anderen: forAll. Wirft nicht: gerade wenn etwas ausfällt, muss eine Antwort kommen. */
export async function check(env, base, now = Date.now()) {
  const db = env.ACCOUNTS_DB, own = !isPreview(base), [pages, d] = await Promise.all([look(env, base), read(env, now)]), sim = await versions(env, base, pages.tags, d.notes, now);
  let parts = judge(env, now, d, pages.ok, sim), seen = [];
  const reads = () => [LAST(db), OUTAGES(db), FIRST(db)];

  if (!d.broken) {
    // Bot und Server trägt das Lebenszeichen ein (saveBeat). Langsam ist kein Ausfall
    const changes = parts.filter(p => own && p.state !== "unknown" && p.id !== "bot" && !p.id.startsWith("srv_")).map(p => p.code === "slow" ? [p.id, "ok", "ok", now] : [p.id, p.state, p.code, now]);
    const { v } = parts.find(p => p.id === "sim"), lag = v.bot === v.core ? "" : v.bot;
    const news = Object.keys(sim).filter(k => { const n = d.notes["ver:" + k]; return own && sim[k] !== null && pages.tags[k] !== "-" && !(n && n.v === sim[k] && n.tag === pages.tags[k]); });
    try {
      seen = await steady(() => record(db, changes, [...reads(), ...(own ? [PING(db, now)] : []), ...(own && v.core && v.bot && lag !== (d.notes.lag || { v: "" }).v ? [LAG(db, lag, now)] : []), ...news.map(k => VERSION(db, k, sim[k], pages.tags[k], now))]), Date.now() + WAIT_SAVE);
    } catch (e) {
      console.log("[status] Speichern: " + (e && e.message));
      d.broken = isFull(e) ? "limit_w" : e && e.message === "timeout" ? "no_answer" : "readonly"; parts = judge(env, now, d, pages.ok, sim);
    }
  }
  if (d.broken && !d.blind) seen = await steady(() => db.batch(reads()), Date.now() + WAIT_AGAIN).catch(() => []);

  const [last, outages, first] = seen.map(r => r.results), was = Object.fromEntries((last || []).map(r => [r.part, r])), same = p => was[p.id] && kind(p.id, was[p.id].state, was[p.id].code) === kind(p.id, p.state, p.code);
  // Seit wann die Datenbank weg ist, weiß hier niemand. Schweigt der Bot, begann es mit seinem letzten Zeichen, und sein Ausfall läuft noch
  const mute = parts.find(p => p.id === "bot" && p.state === "down"), log = (outages || []).map(o => ({ part: o.part, state: o.state, code: o.code, from: o.at, to: o.till }));
  if (mute) log.unshift({ part: "bot", state: mute.state, code: mute.code, from: mute.at, to: null });
  for (const p of parts) p.since = p === mute ? p.at : same(p) ? was[p.id].at : null;
  return {
    at: now, state: worst(parts), parts,
    log: outages ? log : null,   // null = Verlauf gerade nicht lesbar
    first: first && first.length ? first[0].at : null,
    more: {
      names: NAMES, bot: lastBeat(d.notes.bot), db: { size: d.size, max: dbMax(env, d.size) }, use: usage(env, d, now), err: d.errs.map(e => ({ grp: e.grp, n: e.n, at: e.hour * HOUR })),
      ver: Object.fromEntries(Object.entries(d.notes).filter(([k]) => k.startsWith("ver:")).map(([k, x]) => [k.slice(4), { v: x.v, at: x.at }]))
    }
  };
}
