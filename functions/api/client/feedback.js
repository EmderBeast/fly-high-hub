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
//   POST /api/client/feedback {op:"status", id, status, note?} / {op:"delete", id}   (nur Emder)
//   POST /api/client/feedback mit  Authorization: Bot <Discord-Bot-Token>  (oder Bearer <HFH_BOT_KEY>): Knopf "Wrong?" unter
//        Antworten des HFH-Discord-Bots (15.12.2026). Geprüft wie /api/bot (chat-api/bot.js);
//        Name "Discord bot", 200 am Tag. Der Bot schickt keine Discord-Namen oder -IDs mit.
//   GET  /api/client/feedback?bot=1   (nur mit demselben Bot-Schlüssel, 22.12.2026) die "Wrong?"-Meldungen, die der Bot selbst
//        geschickt hat (src = 'bot'), damit daraus Testfragen werden (Bot: tools/falsch-pruefen.mjs). Nichts von Client-Nutzern.
//   GET  /api/client/feedback?hub=1   (derselbe Bot-Schlüssel, 23.12.2026) die Meldungen aus „Stimmt nicht?“ auf den Seiten des Hubs
//        (hub/wrong.js, page = "hub:<Adresse>", höchstens 40 Zeichen), damit dieselbe Prüfung sie holt. Ohne Namen.
// Emder = sha256 der Hub-Konto-ID wie /api/cap und /api/client/extras, oder Variable CLIENT_ADMINS / CAP_ADMINS.
import { cookie } from "../../../chat-api/cookie.js";
import { isBot } from "../../../chat-api/bot.js";
import { take, anon } from "../../../chat-api/limit.js";
import { tokenUser, fromHere } from "../../../chat-api/token.js";
const ADMIN_H = ["7f9e6da2a01dbb2eb6e7eca5e51286cf4d4e91d56a447221302d1d2f04c0d720"];
const KINDS = new Set(["idea", "bug", "other"]), STATUS = new Set(["new", "read", "done"]);
const MAX_TEXT = 2000, MIN_TEXT = 5, DAY_ANON = 5, DAY_USER = 20, DAY_BOT = 200, LIST_MAX = 500;
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS client_feedback (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, kind TEXT, text TEXT NOT NULL,
     page TEXT, version TEXT, lang TEXT, uid TEXT, name TEXT, src TEXT, status TEXT NOT NULL DEFAULT 'new', note TEXT)`,
  `CREATE INDEX IF NOT EXISTS client_feedback_at ON client_feedback(at)`,
  `CREATE INDEX IF NOT EXISTS client_feedback_src ON client_feedback(src, at)`,
  `CREATE INDEX IF NOT EXISTS client_feedback_uid ON client_feedback(uid, at)`
];
let schemaOk = null;
const ensure = db => schemaOk || (schemaOk = db.batch(SCHEMA.map(s => db.prepare(s))).catch(e => { schemaOk = null; throw e; }));
const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const err = (m, s = 400) => json({ error: m }, s);
async function sha256(s) { const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, "0")).join(""); }
const str = (v, n) => typeof v === "string" ? v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, " ").trim().slice(0, n) : "";
// keine privaten Daten in der Liste: E-Mail-Adressen und lange Ziffernfolgen (Telefon, Konto) werden unkenntlich gemacht. Lesbar bleiben ein
// Datum, Spielstände und Links zu YouTube und Discord, denn sie sind oft der Beleg
// >>> Nummern schwärzen: dieselben Zeilen in functions/api/client/feedback.js und hub/wrong.js (tools/hub/stimmt-nicht-test.cjs vergleicht sie).
// Ohne „(?<!“, denn daran scheitert ein ganzes Skript in Safari vor 16.4
const MAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/g;
const LINK = /(^|[^\w./-])(?:https?:\/\/)?(?:(?:www|m|ptb|canary|cdn|media)\.)?(?:youtube\.com|youtu\.be|discord\.com|discord\.gg|discordapp\.(?:com|net))\/[^\s<>"']*/gi;
const D2 = "(?:0?[1-9]|[12]\\d|3[01])", DATE = new RegExp(`(^|\\D)(?:20\\d\\d[-/]${D2}[-/]${D2}|${D2}[-/]${D2}[-/]20\\d\\d)(?!\\d)`, "g"), MONTH = /(^|\D)(?:0?[1-9]|1[0-2])[-/]20[23]\d(?!\d)/g, SINCE = /(^|\D)(?:0?[1-9]|1[0-2])\/20[23]\d(?= )/g;
// Neun Ziffern sind ein Punktestand oder eine Nummer, die jemandem gehört (Telefon, Konto, Spieler). Lesbar bleiben sie nur, wenn das nächste Wort
// in derselben Zeile sagt, dass es Punkte sind. Ein Wort aus dem Spiel („924000000 mit SP Bokuto“) zählt nur, wenn es gleich daneben steht
const SCORE = /score|punkt|point|punto|ponto|\bpts\b|\bpkt\b|r[eé][ck]ord|ergebnis|r[eé]sult|schaden|damage/gi, GAME = /\b(?:cc|sp|ur|ssr|peak|sim)\b|team|contest/gi;
const OWN = /konto|account|\bacc\b|cuenta|compte|conta\b|\bu?id\b|phone|telefon|t[eé]l[eé]fono|\bt[eé]l\b|handy|mobil|m[oó]vil|celular|whats ?app|nummer|number|n[uú]mero|num[eé]ro|user|spieler|player|jugador|joueur|jogador|\bruf|anruf|\bcall\b|ll[aá]ma|appelle/gi;
const dist = (re, a, z) => { let d = 99; a.replace(re, (m, i) => { d = a.length - i - m.length; }); z.replace(re, (m, i) => { d = Math.min(d, i); }); return d; };
const points = (a, z) => { const g = dist(GAME, a, z); return Math.min(dist(SCORE, a, z), g > 12 ? 99 : g) < dist(OWN, a, z); };
// Spielstände wie „3-1 25-20 27-25 12-10“: bis 30 Punkte, darüber geht es nur noch mit höchstens zwei Punkten Abstand weiter
const isSet = x => { const [a, b] = x.split("-").map(Number), hi = Math.max(a, b); return !/^0\d|-0\d/.test(x) && hi <= 50 && (hi <= 30 || Math.abs(a - b) <= 2); };
const digits = (m, at, all) => {
  if (/^\d{9}$/.test(m)) return points(all.slice(Math.max(0, at - 40), at).split("\n").pop(), all.slice(at + 9, at + 33).split("\n")[0]) ? m : "[number]";
  if (/^\d\d?-\d\d?(?: +\d\d?-\d\d?)+$/.test(m) && m.split(/ +/).every(isSet)) return m;
  // Datum, höchstens noch mit Uhrzeit. Nach Monat und Jahr darf nur mit Schrägstrich und Abstand noch etwas stehen („seit 12/2026 25 Züge“), denn „02-2012-3456“ ist eine Telefonnummer
  const left = t => t.replace(/\D/g, "").length, rest = m.replace(DATE, "$1 "), since = rest.replace(SINCE, "$1 ");
  return (rest !== m && left(rest) < 5) || !left(rest.replace(MONTH, "$1 ")) || (since !== rest && left(since) < 4) ? m : "[number]";
};
const scrub = s => {
  s = String(s || "").replace(MAIL, "[email]"); let out = "", at = 0;
  const part = t => t.replace(/\+?\d[\d \-/]{8,}\d|\b\d{9}\b/g, digits);
  s.replace(LINK, (m, a, i) => { out += part(s.slice(at, i + a.length)) + m.slice(a.length); at = i + m.length; });
  return out + part(s.slice(at));
};
// <<<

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
const row = r => ({ id: r.id, at: r.at, kind: r.kind, text: r.text, page: r.page || "", version: r.version || "", lang: r.lang || "",
  name: r.name || "", status: r.status, note: r.note || "" });

export const SECOND = "https://fly-high-hub.emder.workers.dev";   // zweite Adresse des Hubs: schickt ihre Meldungen hierher und darf die Antwort lesen
export async function onRequest(ctx) {
  const r = await answer(ctx);
  if (ctx.request.method === "POST" && ctx.request.headers.get("origin") === SECOND) { r.headers.set("access-control-allow-origin", SECOND); r.headers.set("vary", "origin"); }
  return r;
}
async function answer({ request: req, env }) {
  const db = env.ACCOUNTS_DB; if (!db) return err("Suggestions are switched off at the moment", 503);
  await ensure(db);
  const url = new URL(req.url), now = Date.now();
  const user = await tokenUser(req, db);
  const isAdmin = async () => (user && await adminUid(user.id, env)) || await adminUid(await sessionUid(req, db), env);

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
    if (url.searchParams.get("who")) return json({ admin: !!(await isAdmin()), user: user ? user.name : null });
    if (url.searchParams.get("mine")) {
      if (!user) return err("Anmeldung nötig", 401);
      const r = await db.prepare(`SELECT * FROM client_feedback WHERE uid = ? ORDER BY at DESC LIMIT 50`).bind(user.id).all();
      return json({ items: (r.results || []).map(row) });
    }
    if (!(await isAdmin())) return err("nur für Emder", 403);
    const st = url.searchParams.get("status");
    const r = STATUS.has(st)
      ? await db.prepare(`SELECT * FROM client_feedback WHERE status = ? ORDER BY at DESC LIMIT ?`).bind(st, LIST_MAX).all()
      : await db.prepare(`SELECT * FROM client_feedback ORDER BY at DESC LIMIT ?`).bind(LIST_MAX).all();
    const c = await db.prepare(`SELECT status, COUNT(*) AS n FROM client_feedback GROUP BY status`).all();
    const counts = { new: 0, read: 0, done: 0 }; (c.results || []).forEach(x => { counts[x.status] = x.n; });
    return json({ items: (r.results || []).map(row), counts });
  }
  if (req.method !== "POST") return err("Methode", 405);
  let b; try { b = await req.json(); } catch (e) { return err("JSON"); }
  if (!b || typeof b !== "object") return err("JSON");

  if (b.op) {
    if (!fromHere(req)) return err("origin", 403);
    if (!(await isAdmin())) return err("nur für Emder", 403);
    const id = Number(b.id); if (!Number.isInteger(id)) return err("id");
    if (b.op === "status") {
      if (!STATUS.has(b.status)) return err("status");
      const r = await db.prepare(`UPDATE client_feedback SET status = ?, note = COALESCE(?, note) WHERE id = ?`).bind(b.status, b.note == null ? null : str(b.note, 500), id).run();
      return r.meta && r.meta.changes ? json({ ok: true }) : err("unbekannt", 404);
    }
    if (b.op === "delete") {
      await db.prepare(`DELETE FROM client_feedback WHERE id = ?`).bind(id).run();
      return json({ ok: true });
    }
    return err("unbekannte Aktion");
  }

  const text = scrub(str(b.text, MAX_TEXT));
  if (text.length < MIN_TEXT) return err("Please write a little more");
  const kind = KINDS.has(b.kind) ? b.kind : "other";
  const bot = !user && req.method === "POST" && /^(Bot|Bearer)\s/.test(req.headers.get("authorization") || "") && await isBot(req, env);
  const src = bot ? "bot" : user ? "u:" + user.id : await anon(req, db, "feedback");
  const dup = await db.prepare(`SELECT id FROM client_feedback WHERE src = ? AND text = ? AND at >= ?`).bind(src, text, now - 864e5).first();
  if (dup) return json({ ok: true, id: dup.id, dup: true });
  const t = await take(db, user ? user.id : src, "feedback", bot ? DAY_BOT : user ? DAY_USER : DAY_ANON); if (!t) return err("Enough suggestions for today, please try again tomorrow", 429);
  const r = await t.run(() => db.prepare(`INSERT INTO client_feedback (at, kind, text, page, version, lang, uid, name, src, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'new')`)
    .bind(now, kind, text, str(b.page, 40), str(b.version, 30), str(b.lang, 8), user ? user.id : null, bot ? "Discord bot" : user ? str(user.name, 60) : "", src).run());
  return json({ ok: true, id: r.meta && r.meta.last_row_id });
}
