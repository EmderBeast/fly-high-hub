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
// Grenzen: 40 Einträge je Spielkonto, 6 Spielkonten, Plan höchstens 8 Tage voraus, Text 400 Zeichen, 2000 neue oder geänderte Einträge am Tag
// (danach 429 "limit", der letzte Plan gilt weiter; derselbe Plan noch einmal zählt nicht).
import { tokenUser } from "../../../chat-api/token.js";
import { tables } from "../../../chat-api/once.js";
import { readJson, badBody } from "../../../chat-api/body.js";
import { take } from "../../../chat-api/limit.js";
export const LIST_MAX = 40, ACCOUNTS_MAX = 6, AHEAD_S = 8 * 86400, TEXT_MAX = 400, TITLE_MAX = 60;
export const DAY_MAX = 12;          // höchstens so viele Nachrichten je Person in 24 Stunden
const CHANGES_MAX = 2000;           // so viele neue oder geänderte Einträge je Person und Tag: geschriebene Zeilen sind knapp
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
export const ensure = tables(SCHEMA);
export const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
export const err = (m, s = 400) => json({ error: m }, s);
const str = (v, n) => typeof v === "string" ? v.replace(/[\u0000-\u0009\u000b-\u001f]/g, " ").trim().slice(0, n) : "";
// Discord soll in einer Erinnerung niemanden anpingen und keine Links aufmachen: @ und :// entschärfen
const calm = s => s.replace(/@/g, "@\u200b").replace(/:\/\//g, ":\u200b//");
export const nowS = () => Math.floor(Date.now() / 1000);

async function view(db, user) {
  const now = nowS();
  const [us, op, sent] = await db.batch([
    db.prepare(`SELECT lang, t, seen, fail FROM client_remind_user WHERE uid = ?`).bind(user.id),
    db.prepare(`SELECT COUNT(*) AS n, MIN(at) AS next FROM client_remind WHERE uid = ? AND +sent = 0 AND at > ?`).bind(user.id, now - LATE_S),
    db.prepare(`SELECT k FROM client_remind WHERE uid = ? AND sent > ? ORDER BY sent DESC LIMIT 200`).bind(user.id, now - KEEP_S)]);
  const u = us.results[0], open = op.results[0];
  return json({ on: !!u, planned: open ? open.n : 0, next: open && open.next || null, sent: (sent.results || []).map(r => r.k),
    dm_fail: u && u.fail ? u.fail : null, day_max: DAY_MAX });
}

async function put(req, db, user) {
  let b; try { b = await readJson(req, 60000); } catch (e) { return badBody(e); }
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
  const lang = /^[a-z]{2}$/.test(b.lang || "") ? b.lang : "en", seen = Math.max(0, Math.min(now, Math.floor(Number(b.seen)) || 0));
  // Alles in einem Zug, auch die Grenze der Spielkonten: Pläne für viele Konten zur selben Zeit bekommen nur so viele Plätze, wie es gibt.
  // ?1 = Hub-Konto, ?2 und ?3 = Spielkonto. Geschrieben wird nur, was sich geändert hat (der Client schickt den ganzen Plan jedes Mal).
  const room = `(SELECT COUNT(*) FROM (SELECT DISTINCT region, game_uid FROM client_remind WHERE uid = ?1 AND NOT (region = ?2 AND game_uid = ?3))) < ${ACCOUNTS_MAX}`;
  const who = [user.id, region, game_uid], list = JSON.stringify([...rows.values()]), of = c => `json_extract(e.value, '$.${c}')`;
  const { n } = await db.prepare(`SELECT COUNT(*) AS n FROM json_each(?4) e WHERE NOT EXISTS (SELECT 1 FROM client_remind r WHERE r.uid = ?1 AND r.region = ?2 AND r.game_uid = ?3
    AND r.k = ${of("k")} AND (r.sent != 0 OR (r.at = ${of("at")} AND r.title IS ${of("title")} AND r.text IS ${of("text")})))`).bind(...who, list).first();
  const t = n ? await take(db, user.id, "remind", CHANGES_MAX, undefined, n) : { run: work => work(), back() {} }; if (!t) return err("limit", 429);
  const rs = await t.run(() => db.batch([
    db.prepare(`SELECT ${room} AS ok`).bind(...who),
    db.prepare(`INSERT INTO client_remind_user (uid, lang, t, seen, fail) SELECT ?1, ?4, ?5, ?6, 0 WHERE ${room}
      ON CONFLICT(uid) DO UPDATE SET lang = excluded.lang, t = excluded.t, seen = excluded.seen`).bind(...who, lang, now, seen),
    // was noch nicht verschickt ist, gilt nur bis zum nächsten Plan; Verschicktes bleibt (sonst käme es doppelt)
    db.prepare(`DELETE FROM client_remind WHERE uid = ?1 AND region = ?2 AND game_uid = ?3 AND sent = 0 AND k NOT IN (SELECT json_extract(value, '$.k') FROM json_each(?4)) AND ${room}`).bind(...who, list),
    db.prepare(`INSERT INTO client_remind (uid, region, game_uid, k, at, title, text, sent)
      SELECT ?1, ?2, ?3, json_extract(e.value, '$.k'), json_extract(e.value, '$.at'), json_extract(e.value, '$.title'), json_extract(e.value, '$.text'), 0 FROM json_each(?4) e WHERE ${room}
      ON CONFLICT(uid, region, game_uid, k) DO UPDATE SET at = excluded.at, title = excluded.title, text = excluded.text
        WHERE client_remind.sent = 0 AND (client_remind.at != excluded.at OR client_remind.title IS NOT excluded.title OR client_remind.text IS NOT excluded.text)`).bind(...who, list),
    db.prepare(`SELECT COUNT(*) AS n FROM client_remind WHERE uid = ? AND region = ? AND game_uid = ? AND sent = 0`).bind(...who),
    // zuletzt, damit die Grenze oben noch mit allen gerechnet hat
    db.prepare(`DELETE FROM client_remind WHERE uid = ? AND sent != 0 AND sent < ? AND at < ?`).bind(user.id, now - KEEP_S, now - KEEP_S)
  ]));
  if (!rs[0].results[0].ok) { await t.back(); return err("too_many_accounts", 409); }
  return json({ ok: true, planned: rs[4].results[0].n });
}

export async function onRequest({ request: req, env }) {
  const db = env.ACCOUNTS_DB; if (!db) return err("off", 503);
  try {
    await ensure(db);
    const user = await tokenUser(req, db);
    if (!user) return err("token", 401);
    if (!/^d\d{15,21}$/.test(user.id)) return err("no_discord", 403); // ohne Discord-Konto kann der Bot niemandem schreiben
    if (req.method === "GET") return await view(db, user);
    if (req.method === "PUT") return await put(req, db, user);
    if (req.method === "DELETE") {
      await db.batch([db.prepare(`DELETE FROM client_remind WHERE uid = ?`).bind(user.id), db.prepare(`DELETE FROM client_remind_user WHERE uid = ?`).bind(user.id)]);
      return json({ ok: true });
    }
    return err("method", 405);
  } catch (e) {
    console.log("remind:", String(e && e.message || e).slice(0, 200)); return err("server", 500);
  }
}
