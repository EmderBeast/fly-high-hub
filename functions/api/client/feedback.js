// Verbesserungsvorschläge aus dem HFH Client (15.12.2026, Emders Wunsch): Nutzer schreiben im Client Ideen, Fehler oder
// Wünsche, Emder sieht sie gesammelt (Tab "Inbox" im Client mit seinem Hub-Konto und Seite /client/feedback/).
// Eigene Datei neben [[path]].js wie board.js / social.js. Nutzt dieselbe D1 (ACCOUNTS_DB) und dieselben Client-Token.
//
//   POST /api/client/feedback {kind, text, page, version, lang}   Vorschlag senden. Mit Token (Authorization: Bearer
//        <Client-Token>) steht der Hub-Name dabei und es gehen 20 am Tag, ohne Anmeldung 5 am Tag je Anschluss
//        (chat-api/limit.js, die IP wird nicht gespeichert).
//   GET  /api/client/feedback?mine=1   eigene Vorschläge mit Status (nur mit Token)
//   GET  /api/client/feedback?who=1    {admin} – darf dieses Konto die Liste sehen?
//   GET  /api/client/feedback[?status=new|read|done]   alle Vorschläge (nur Emder: Token oder Hub-Sitzung)
//   POST /api/client/feedback mit {report?, shot?}: Knopf „An Emder senden?“ des Clients nach einer fehlgeschlagenen Automatik
//        (31.12.2026). report = Bericht als Text ohne Namen, shot = Bild vom Spiel (JPEG, base64). Beides liegt FILE_DAYS Tage,
//        höchstens FILE_MAX Stück, in client_feedback_file.
//   GET  /api/client/feedback?file=<id>   {report, shot} dazu (nur Emder)
//   POST /api/client/feedback {op:"status", id, status, note?} / {op:"delete", id}   (nur Emder)
//   POST /api/client/feedback mit  Authorization: Bot <Discord-Bot-Token>  (oder Bearer <HFH_BOT_KEY>): Knopf "Wrong?" unter
//        Antworten des HFH-Discord-Bots (15.12.2026). Geprüft wie /api/bot (chat-api/bot.js);
//        Name "Discord bot", 200 am Tag. Der Bot schickt keine Discord-Namen oder -IDs mit.
//   GET  /api/client/feedback?bot=1   (nur mit demselben Bot-Schlüssel, 22.12.2026) die "Wrong?"-Meldungen, die der Bot selbst
//        geschickt hat (src = 'bot'), damit daraus Testfragen werden (Bot: tools/falsch-pruefen.mjs). Nichts von Client-Nutzern.
//   GET  /api/client/feedback?hub=1   (derselbe Bot-Schlüssel, 23.12.2026) die Meldungen aus „Stimmt nicht?“ auf den Seiten des Hubs
//        (hub/wrong.js, page = "hub:<Adresse>", höchstens 40 Zeichen), damit dieselbe Prüfung sie holt. Ohne Namen.
// Emder = sha256 der Hub-Konto-ID wie /api/cap und /api/client/extras, oder Variable CLIENT_ADMINS / CAP_ADMINS.
import { isBot } from "../../../chat-api/bot.js";
import { take, anon } from "../../../chat-api/limit.js";
import { tokenUser, sessionUid, isAdmin, fromHere } from "../../../chat-api/token.js";
import { tables } from "../../../chat-api/once.js";
import { readJson } from "../../../chat-api/body.js";
import { hasRoom } from "../../../chat-api/room.js";
const KINDS = new Set(["idea", "bug", "other"]), STATUS = new Set(["new", "read", "done"]);
const MAX_TEXT = 2000, MIN_TEXT = 5, DAY_ANON = 5, DAY_USER = 20, DAY_BOT = 200, LIST_MAX = 500, MAX_BODY = 500e3, DAY = 864e5;
const FILE_DAYS = 30, FILE_MAX = 300, MAX_REPORT = 20000, MAX_SHOT = 320000;
const SHOT = /^\/9j\/[A-Za-z0-9+/]+={0,2}$/;   // ein JPEG als base64
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS client_feedback (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, kind TEXT, text TEXT NOT NULL,
     page TEXT, version TEXT, lang TEXT, uid TEXT, name TEXT, src TEXT, status TEXT NOT NULL DEFAULT 'new', note TEXT)`,
  `CREATE INDEX IF NOT EXISTS client_feedback_at ON client_feedback(at)`,
  `CREATE INDEX IF NOT EXISTS client_feedback_src ON client_feedback(src, at)`,
  `CREATE INDEX IF NOT EXISTS client_feedback_uid ON client_feedback(uid, at)`,
  `CREATE TABLE IF NOT EXISTS client_feedback_file (id INTEGER PRIMARY KEY, at INTEGER NOT NULL, report TEXT, shot TEXT)`,
  `CREATE INDEX IF NOT EXISTS client_feedback_file_at ON client_feedback_file(at)`
];
const ensure = tables(SCHEMA);
const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const err = (m, s = 400) => json({ error: m }, s);
const str = (v, n) => typeof v === "string" ? v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, " ").trim().slice(0, n) : "";
// keine privaten Daten in der Liste: E-Mail-Adressen und lange Ziffernfolgen (Telefon, Konto) werden unkenntlich gemacht. Lesbar bleiben ein
// Datum, Spielstände, Punkte mit Trennzeichen (924.000.000) und Links zu YouTube und Discord, denn sie sind oft der Beleg
// >>> Nummern schwärzen: dieselben Zeilen in functions/api/client/feedback.js und hub/wrong.js (tools/hub/stimmt-nicht-test.cjs vergleicht sie).
// Ohne „(?<!“, denn daran scheitert ein ganzes Skript in Safari vor 16.4
const MAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/g;
const LINK = /(^|[^\w./-])(?:https?:\/\/)?(?:(?:www|m|ptb|canary|cdn|media)\.)?(?:youtube\.com|youtu\.be|discord\.com|discord\.gg|discordapp\.(?:com|net))\/[^\s<>"']*/gi;
const D2 = "(?:0?[1-9]|[12]\\d|3[01])", DATE = new RegExp(`(^|\\D)(?:20\\d\\d[-/]${D2}[-/]${D2}|${D2}[-/]${D2}[-/]20\\d\\d)(?!\\d)`, "g"), MONTH = /(^|\D)(?:0?[1-9]|1[0-2])[-/]20[23]\d(?!\d)/g, SINCE = /(^|\D)(?:0?[1-9]|1[0-2])\/202[4-9](?= )/g;
// Spielstände wie „3-1 25-20 27-25 12-10“: bis 30 Punkte, darüber geht es nur noch mit höchstens zwei Punkten Abstand weiter
const isSet = x => { const [a, b] = x.split("-").map(Number), hi = Math.max(a, b); return !/^0\d|-0\d/.test(x) && hi <= 50 && (hi <= 30 || Math.abs(a - b) <= 2); };
const digits = m => {
  if (/^\d\d?-\d\d?(?: +\d\d?-\d\d?)+$/.test(m) && m.split(/ +/).every(isSet)) return m;
  // Datum, höchstens noch mit Uhrzeit. Nach Monat und Jahr darf nur mit Schrägstrich und Abstand noch etwas stehen („seit 12/2026 25 Züge“), denn „02-2012-3456“ ist eine Telefonnummer
  const left = t => t.replace(/\D/g, "").length, rest = m.replace(DATE, "$1 "), since = rest.replace(SINCE, "$1 ");
  if ((rest !== m && left(rest) < 5) || !left(rest.replace(MONTH, "$1 ")) || (since !== rest && left(since) < 4)) return m;
  // Neun Ziffern sind ein Punktestand oder eine Nummer, die jemandem gehört (Telefon, Konto, Spieler). Ansehen kann man es ihnen nicht, darum bleiben
  // die ersten drei stehen: Sie sagen, wie viele Millionen Punkte es sind, aber nicht, wem die Nummer gehört
  return left(m) === 9 && m[0] !== "+" ? m.replace(/\D/g, "").slice(0, 3) + "xxxxxx" : "[number]";
};
const scrub = s => {
  s = String(s || "").replace(MAIL, "[email]"); let out = "", at = 0;
  const part = t => t.replace(/\+?\d[\d \-/]{8,}\d|\b\d{9}\b/g, digits);
  s.replace(LINK, (m, a, i) => { out += part(s.slice(at, i + a.length)) + m.slice(a.length); at = i + m.length; });
  return out + part(s.slice(at));
};
// <<<

const row = r => ({ id: r.id, at: r.at, kind: r.kind, text: r.text, page: r.page || "", version: r.version || "", lang: r.lang || "",
  name: r.name || "", status: r.status, note: r.note || "", ...(r.file ? { file: r.file } : {}) });
// file: 1 = Bericht, 2 = Bericht und Bild (nur in der Liste für Emder)
const FILE = `(SELECT CASE WHEN shot IS NULL THEN 1 ELSE 2 END FROM client_feedback_file x WHERE x.id = client_feedback.id) AS file`;

export const SECOND = "https://fly-high-hub.emder.workers.dev";   // zweite Adresse des Hubs: schickt ihre Meldungen hierher und darf die Antwort lesen
export async function onRequest({ request: req, env }) {
  const r = await safe(req, env);
  if (req.method === "POST" && req.headers.get("origin") === SECOND) { r.headers.set("access-control-allow-origin", SECOND); r.headers.set("vary", "origin"); }
  return r;
}
async function safe(req, env) {
  const db = env.ACCOUNTS_DB; if (!db) return err("Suggestions are switched off at the moment", 503);
  try { await ensure(db); return await answer(req, env, db); }
  catch (e) { console.log("feedback:", String(e && e.message || e).slice(0, 200)); return err("That did not work, please try again in a moment", 500); }
}
async function answer(req, env, db) {
  const url = new URL(req.url), now = Date.now();
  const user = await tokenUser(req, db);
  const emder = async () => await isAdmin(user && user.id, env) || await isAdmin(await sessionUid(req, db), env);

  if (req.method === "GET") {
    if (url.searchParams.get("bot")) {
      if (!(await isBot(req, env))) return err("nur für den Bot", 403);
      const r = await db.prepare(`SELECT id, at, text, status FROM client_feedback WHERE src = 'bot' ORDER BY at DESC LIMIT ?`).bind(LIST_MAX).all();
      return json({ items: (r.results || []).map(x => ({ id: x.id, at: x.at, text: x.text, status: x.status })) });
    }
    if (url.searchParams.get("hub")) {
      if (!(await isBot(req, env))) return err("nur für den Bot", 403);
      const r = await db.prepare(`SELECT id, at, kind, text, page, lang, status FROM client_feedback WHERE page LIKE 'hub:%' ORDER BY at DESC LIMIT ?`).bind(LIST_MAX).all();
      return json({ items: (r.results || []).map(x => ({ ...x, page: x.page.slice(4), lang: x.lang || "" })) });
    }
    if (url.searchParams.get("who")) return json({ admin: await emder(), user: user ? user.name : null });
    if (url.searchParams.get("mine")) {
      if (!user) return err("Anmeldung nötig", 401);
      const r = await db.prepare(`SELECT * FROM client_feedback WHERE uid = ? ORDER BY at DESC LIMIT 50`).bind(user.id).all();
      return json({ items: (r.results || []).map(row) });
    }
    if (!await emder()) return err("nur für Emder", 403);
    if (url.searchParams.get("file")) {
      const x = await db.prepare(`SELECT report, shot FROM client_feedback_file WHERE id = ?`).bind(Math.floor(+url.searchParams.get("file")) || 0).first();
      return x ? json({ report: x.report || "", shot: x.shot || "" }) : err("unbekannt", 404);
    }
    const st = url.searchParams.get("status");
    const [r, c] = await db.batch([
      STATUS.has(st) ? db.prepare(`SELECT *, ${FILE} FROM client_feedback WHERE status = ? ORDER BY at DESC LIMIT ?`).bind(st, LIST_MAX) : db.prepare(`SELECT *, ${FILE} FROM client_feedback ORDER BY at DESC LIMIT ?`).bind(LIST_MAX),
      db.prepare(`SELECT status, COUNT(*) AS n FROM client_feedback GROUP BY status`)]);
    const counts = { new: 0, read: 0, done: 0 }; (c.results || []).forEach(x => { counts[x.status] = x.n; });
    return json({ items: (r.results || []).map(row), counts });
  }
  if (req.method !== "POST") return err("Methode", 405);
  let b; try { b = await readJson(req, MAX_BODY); } catch (e) { return e.message === "too_big" ? err("That is too long", 413) : err("JSON"); }

  if (b.op) {
    if (!fromHere(req)) return err("origin", 403);
    if (!await emder()) return err("nur für Emder", 403);
    const id = Number(b.id); if (!Number.isInteger(id)) return err("id");
    if (b.op === "status") {
      if (!STATUS.has(b.status)) return err("status");
      const r = await db.prepare(`UPDATE client_feedback SET status = ?, note = COALESCE(?, note) WHERE id = ?`).bind(b.status, b.note == null ? null : str(b.note, 500), id).run();
      return r.meta && r.meta.changes ? json({ ok: true }) : err("unbekannt", 404);
    }
    if (b.op === "delete") {
      await db.batch([db.prepare(`DELETE FROM client_feedback_file WHERE id = ?`).bind(id), db.prepare(`DELETE FROM client_feedback WHERE id = ?`).bind(id)]);
      return json({ ok: true });
    }
    return err("unbekannte Aktion");
  }

  const text = scrub(str(b.text, MAX_TEXT));
  if (text.length < MIN_TEXT) return err("Please write a little more");
  const kind = KINDS.has(b.kind) ? b.kind : "other";
  const bot = !user && req.method === "POST" && /^(Bot|Bearer)\s/.test(req.headers.get("authorization") || "") && await isBot(req, env);
  const src = bot ? "bot" : user ? "u:" + user.id : await anon(req, db, "feedback");
  const again = db.prepare(`SELECT id FROM client_feedback WHERE src = ? AND text = ? AND at >= ? ORDER BY id LIMIT 1`).bind(src, text, now - DAY);
  const dup = await again.first(); if (dup) return json({ ok: true, id: dup.id, dup: true });
  const t = await take(db, user ? user.id : src, "feedback", bot ? DAY_BOT : user ? DAY_USER : DAY_ANON); if (!t) return err("Enough suggestions for today, please try again tomorrow", 429);
  // derselbe Text derselben Person steht am Tag nur einmal da, auch wenn zwei Klicks zugleich ankommen
  const [put, got] = await t.run(() => db.batch([
    db.prepare(`INSERT INTO client_feedback (at, kind, text, page, version, lang, uid, name, src, status) SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, 'new'
        WHERE NOT EXISTS (SELECT 1 FROM client_feedback WHERE src = ?9 AND text = ?3 AND at >= ?10)`)
      .bind(now, kind, text, str(b.page, 40), str(b.version, 30), str(b.lang, 8), user ? user.id : null, bot ? "Discord bot" : user ? str(user.name, 60) : "", src, now - DAY), again]));
  const id = got.results[0].id;
  if (put.meta.changes) return json({ ok: true, id, ...(bot ? {} : await attach(db, env, id, b, now)) });
  await t.back(); return json({ ok: true, id, dup: true });
}
// Bericht und Bild zu einer Meldung. Klappt das nicht (Datenbank voll), ist die Meldung selbst trotzdem da: {file: false}
async function attach(db, env, id, b, now) {
  const report = str(b.report, MAX_REPORT).replace(MAIL, "[email]") || null;
  const shot = typeof b.shot === "string" && b.shot.length <= MAX_SHOT && SHOT.test(b.shot) ? b.shot : null;
  if (!report && !shot) return {};
  try {
    if (!await hasRoom(db, env, (shot || "").length + (report || "").length)) return { file: false };
    await db.batch([
      db.prepare(`INSERT OR REPLACE INTO client_feedback_file (id, at, report, shot) VALUES (?, ?, ?, ?)`).bind(id, now, report, shot),
      db.prepare(`DELETE FROM client_feedback_file WHERE at < ?`).bind(now - FILE_DAYS * DAY),
      db.prepare(`DELETE FROM client_feedback_file WHERE id <= (SELECT id FROM client_feedback_file ORDER BY id DESC LIMIT 1 OFFSET ?)`).bind(FILE_MAX)
    ]);
    return { file: true };
  } catch (e) { console.log("feedback file:", String(e && e.message || e).slice(0, 200)); return { file: false }; }
}
