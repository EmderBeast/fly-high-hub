// Erinnerungen bei geschlossenem HFH Client (17.12.2026, Emders Wunsch): Der Client rechnet aus dem, was er beim letzten
// Login im Spiel gesehen hat, aus, WANN welche Erinnerung fällig wird (Exercising voll, Tagesreset mit offenen Peak-Angriffen,
// Match-Guess-Schluss, Event endet …) und legt diesen Plan hier ab. Der Discord-Bot holt fällige Einträge ab und schreibt
// der Person eine Direktnachricht (Teil für den Bot: ../bot/remind.js). So kommt die Erinnerung auch aufs Handy.
//
// Freiwillig: Schalter im Client, ab Werk AUS, nur mit verbundenem Hub-Konto (Discord). Gespeichert werden nur die fertigen
// Texte ("Exercising ist voll (2/2)") mit Uhrzeit, keine Mitschnitte. Schalter aus (DELETE) löscht alles sofort.
// Nichts davon geht ans Spiel oder an Garena.
//
// Mit Token (Header  Authorization: Bearer <Client-Token>):
//   GET    /api/client/remind   → {on, planned, next, sent:[k…] (letzte 3 Tage), dm_fail, day_max}
//   PUT    /api/client/remind {v:1, region, game_uid, lang, seen, list:[{k, at, title, text}]}
//          ersetzt den Plan dieses Spielkontos. at = Unix-Sekunden. Schon verschickte Einträge (gleiches k) bleiben verschickt.
//   DELETE /api/client/remind   löscht Plan und Einstellungen des Hub-Kontos (Schalter aus)
// Grenzen: 40 Einträge je Spielkonto, 6 Spielkonten, Plan höchstens 8 Tage voraus, Text 400 Zeichen.
export const LIST_MAX = 40, ACCOUNTS_MAX = 6, AHEAD_S = 8 * 86400, TEXT_MAX = 400, TITLE_MAX = 60;
export const DAY_MAX = 12;          // höchstens so viele Nachrichten je Person in 24 Stunden
export const MSG_ITEMS = 10;        // höchstens so viele Erinnerungen in einer Nachricht (gleichzeitig Fälliges wird eine)
export const LATE_S = 3 * 3600;     // älter als das: nicht mehr schicken (Bot war aus), still verwerfen
export const FAIL_PAUSE_S = 6 * 3600; // Direktnachricht ging nicht (DMs zu): so lange nicht neu versuchen
export const KEEP_S = 3 * 86400;    // verschickte Einträge so lange merken (der Client zeigt sie dann nicht noch einmal)
const REGIONS = new Set(["gl", "jp", "pgl", "pjp"]);
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS client_remind (uid TEXT NOT NULL, region TEXT NOT NULL, game_uid TEXT NOT NULL, k TEXT NOT NULL, at INTEGER NOT NULL, title TEXT, text TEXT, sent INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (uid, region, game_uid, k))`,
  `CREATE INDEX IF NOT EXISTS client_remind_due ON client_remind(sent, at)`,
  `CREATE TABLE IF NOT EXISTS client_remind_user (uid TEXT PRIMARY KEY, lang TEXT, t INTEGER, seen INTEGER, fail INTEGER NOT NULL DEFAULT 0)`
];
let schemaOk = null;
export const ensure = db => schemaOk || (schemaOk = db.batch(SCHEMA.map(s => db.prepare(s))).catch(e => { schemaOk = null; throw e; }));
export const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
export const err = (m, s = 400) => json({ error: m }, s);
async function sha256(s) { const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, "0")).join(""); }
async function tokenUser(req, db) {
  const m = /^Bearer\s+([\w-]{20,100})$/.exec(req.headers.get("authorization") || ""); if (!m) return null;
  return db.prepare(`SELECT u.id FROM client_tokens t JOIN users u ON u.id = t.uid WHERE t.th = ?`).bind(await sha256(m[1])).first();
}
const str = (v, n) => typeof v === "string" ? v.replace(/[\u0000-\u0009\u000b-\u001f]/g, " ").trim().slice(0, n) : "";
// Discord soll in einer Erinnerung niemanden anpingen und keine Links aufmachen: @ und :// entschärfen
const calm = s => s.replace(/@/g, "@\u200b").replace(/:\/\//g, ":\u200b//");
export const nowS = () => Math.floor(Date.now() / 1000);

async function view(db, user) {
  const now = nowS();
  const u = await db.prepare(`SELECT lang, t, seen, fail FROM client_remind_user WHERE uid = ?`).bind(user.id).first();
  const open = await db.prepare(`SELECT COUNT(*) AS n, MIN(at) AS next FROM client_remind WHERE uid = ? AND sent = 0 AND at > ?`).bind(user.id, now - LATE_S).first();
  const sent = await db.prepare(`SELECT k FROM client_remind WHERE uid = ? AND sent > ? ORDER BY sent DESC LIMIT 200`).bind(user.id, now - KEEP_S).all();
  return json({ on: !!u, planned: open ? open.n : 0, next: open && open.next || null, sent: (sent.results || []).map(r => r.k),
    dm_fail: u && u.fail ? u.fail : null, day_max: DAY_MAX });
}

async function put(req, db, user) {
  let b; try { const t = await req.text(); if (t.length > 60000) return err("too_big", 413); b = JSON.parse(t || "{}"); } catch (e) { return err("bad_json"); }
  const region = str(b.region, 4), game_uid = str(String(b.game_uid ?? ""), 24);
  if (b.v !== 1 || !REGIONS.has(region) || !/^\d{3,24}$/.test(game_uid) || !Array.isArray(b.list)) return err("bad_plan");
  if (b.list.length > LIST_MAX) return err("too_many");
  const now = nowS(), rows = new Map();
  for (const e of b.list) {
    const k = str(e && e.k, 80), at = Math.floor(Number(e && e.at)), text = calm(str(e && e.text, TEXT_MAX)), title = calm(str(e && e.title, TITLE_MAX));
    if (!/^[\w:.\-]{3,80}$/.test(k) || !Number.isFinite(at) || !text) return err("bad_entry");
    if (at < now - 300 || at > now + AHEAD_S) continue; // Vergangenes zeigt der Client selbst, zu Fernes kommt mit dem nächsten Plan
    rows.set(k, { k, at, title, text });
  }
  const other = await db.prepare(`SELECT COUNT(*) AS n FROM (SELECT DISTINCT region, game_uid FROM client_remind WHERE uid = ? AND NOT (region = ? AND game_uid = ?))`).bind(user.id, region, game_uid).first();
  if (other && other.n >= ACCOUNTS_MAX) return err("too_many_accounts", 409);
  const lang = /^[a-z]{2}$/.test(b.lang || "") ? b.lang : "en", seen = Math.floor(Number(b.seen)) || 0;
  const todo = [
    db.prepare(`INSERT INTO client_remind_user (uid, lang, t, seen, fail) VALUES (?, ?, ?, ?, 0)
                ON CONFLICT(uid) DO UPDATE SET lang = excluded.lang, t = excluded.t, seen = excluded.seen`).bind(user.id, lang, now, seen),
    // was noch nicht verschickt ist, gilt nur bis zum nächsten Plan; Verschicktes bleibt (sonst käme es doppelt)
    db.prepare(`DELETE FROM client_remind WHERE uid = ? AND region = ? AND game_uid = ? AND sent = 0`).bind(user.id, region, game_uid),
    db.prepare(`DELETE FROM client_remind WHERE uid = ? AND sent != 0 AND sent < ? AND at < ?`).bind(user.id, now - KEEP_S, now - KEEP_S)
  ];
  for (const r of rows.values()) todo.push(db.prepare(
    `INSERT INTO client_remind (uid, region, game_uid, k, at, title, text, sent) VALUES (?, ?, ?, ?, ?, ?, ?, 0)
     ON CONFLICT(uid, region, game_uid, k) DO NOTHING`).bind(user.id, region, game_uid, r.k, r.at, r.title, r.text));
  await db.batch(todo);
  const open = await db.prepare(`SELECT COUNT(*) AS n FROM client_remind WHERE uid = ? AND region = ? AND game_uid = ? AND sent = 0`).bind(user.id, region, game_uid).first();
  return json({ ok: true, planned: open ? open.n : 0 });
}

export async function onRequest({ request: req, env }) {
  const db = env.ACCOUNTS_DB; if (!db) return err("off", 503);
  try {
    await ensure(db);
    const user = await tokenUser(req, db);
    if (!user) return err("token", 401);
    if (!/^d\d{15,21}$/.test(user.id)) return err("no_discord", 403); // ohne Discord-Konto kann der Bot niemandem schreiben
    if (req.method === "GET") return view(db, user);
    if (req.method === "PUT") return put(req, db, user);
    if (req.method === "DELETE") {
      await db.batch([db.prepare(`DELETE FROM client_remind WHERE uid = ?`).bind(user.id), db.prepare(`DELETE FROM client_remind_user WHERE uid = ?`).bind(user.id)]);
      return json({ ok: true });
    }
    return err("method", 405);
  } catch (e) {
    return err("server", 500);
  }
}
