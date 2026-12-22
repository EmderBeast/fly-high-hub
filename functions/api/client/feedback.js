// Verbesserungsvorschläge aus dem HFH Client (15.12.2026, Emders Wunsch): Nutzer schreiben im Client Ideen, Fehler oder
// Wünsche, Emder sieht sie gesammelt (Tab "Inbox" im Client mit seinem Hub-Konto und Seite /client/feedback/).
// Eigene Datei neben [[path]].js wie board.js / social.js. Nutzt dieselbe D1 (ACCOUNTS_DB) und dieselben Client-Token.
//
//   POST /api/client/feedback {kind, text, page, version, lang}   Vorschlag senden. Mit Token (Authorization: Bearer
//        <Client-Token>) steht der Hub-Name dabei und es gehen 20 am Tag, ohne Anmeldung 5 am Tag (Zähler über einen
//        Tageshash der IP; die IP selbst wird nicht gespeichert).
//   GET  /api/client/feedback?mine=1   eigene Vorschläge mit Status (nur mit Token)
//   GET  /api/client/feedback?who=1    {admin} – darf dieses Konto die Liste sehen?
//   GET  /api/client/feedback[?status=new|read|done]   alle Vorschläge (nur Emder: Token oder Hub-Sitzung)
//   POST /api/client/feedback {op:"status", id, status, note?} / {op:"delete", id}   (nur Emder)
//   POST /api/client/feedback mit  Authorization: Bot <Discord-Bot-Token>  (oder Bearer <HFH_BOT_KEY>): Knopf "Wrong?" unter
//        Antworten des HFH-Discord-Bots (15.12.2026). Geprüft wie /api/bot (Discord sagt, ob der Token zur Hub-App gehört);
//        Name "Discord bot", 200 am Tag. Der Bot schickt keine Discord-Namen oder -IDs mit.
//   GET  /api/client/feedback?bot=1   (nur mit demselben Bot-Schlüssel, 22.12.2026) die "Wrong?"-Meldungen, die der Bot selbst
//        geschickt hat (src = 'bot'), damit daraus Testfragen werden (Bot: tools/falsch-pruefen.mjs). Nichts von Client-Nutzern.
// Emder = sha256 der Hub-Konto-ID wie /api/cap und /api/client/extras, oder Variable CLIENT_ADMINS / CAP_ADMINS.
import { cookie } from "../../../chat-api/cookie.js";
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
// keine privaten Daten in der Liste: E-Mail-Adressen und lange Ziffernfolgen (Telefon, Konto) werden unkenntlich gemacht
const scrub = t => t.replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[email]").replace(/\+?\d[\d \-/]{8,}\d/g, "[number]");

// ---------- Discord-Bot (wie functions/api/bot) ----------
function discordBase(env) {
  const b = env.DISCORD_API_BASE;
  return b && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(b) ? b : "https://discord.com";
}
function same(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let x = 0; for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return x === 0;
}
const botOk = new Map(); // sha256(Token) -> gültig bis
async function isBot(req, env) {
  const h = req.headers.get("authorization") || "";
  const key = /^Bearer\s+(\S{24,200})$/.exec(h);
  if (key && env.HFH_BOT_KEY) return same(key[1], String(env.HFH_BOT_KEY));
  const m = /^Bot\s+([\w.\-]{30,120})$/.exec(h);
  if (!m || !env.DISCORD_CLIENT_ID) return false;
  const th = await sha256(m[1]), now = Date.now();
  if ((botOk.get(th) || 0) > now) return true;
  let me = null;
  try {
    const r = await fetch(discordBase(env) + "/api/users/@me", { headers: { authorization: "Bot " + m[1] } });
    if (r.ok) me = await r.json();
  } catch (e) { /* Discord nicht erreichbar */ }
  if (!me || !me.bot || String(me.id) !== String(env.DISCORD_CLIENT_ID)) return false;
  if (botOk.size > 50) botOk.clear();
  botOk.set(th, now + 10 * 60e3);
  return true;
}

async function tokenUser(req, db) {
  const m = /^Bearer\s+([\w-]{20,100})$/.exec(req.headers.get("authorization") || ""); if (!m) return null;
  return db.prepare(`SELECT u.id, u.name FROM client_tokens t JOIN users u ON u.id = t.uid WHERE t.th = ?`).bind(await sha256(m[1])).first();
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
const row = r => ({ id: r.id, at: r.at, kind: r.kind, text: r.text, page: r.page || "", version: r.version || "", lang: r.lang || "",
  name: r.name || "", status: r.status, note: r.note || "" });

export async function onRequest({ request: req, env }) {
  const db = env.ACCOUNTS_DB; if (!db) return err("Feedback ist nicht eingerichtet", 503);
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
  if (text.length < MIN_TEXT) return err("Text zu kurz");
  const kind = KINDS.has(b.kind) ? b.kind : "other";
  const day = Math.floor(now / 864e5);
  const bot = !user && req.method === "POST" && /^(Bot|Bearer)\s/.test(req.headers.get("authorization") || "") && await isBot(req, env);
  let src;
  if (bot) src = "bot";
  else if (user) src = "u:" + user.id;
  else src = "a:" + (await sha256((req.headers.get("cf-connecting-ip") || "?") + "|" + day + "|" + (env.FEEDBACK_SALT || "hfh-fb"))).slice(0, 24);
  const since = day * 864e5;
  const n = await db.prepare(`SELECT COUNT(*) AS n FROM client_feedback WHERE src = ? AND at >= ?`).bind(src, since).first();
  if ((n && n.n) >= (bot ? DAY_BOT : user ? DAY_USER : DAY_ANON)) return err("Für heute genug Vorschläge – morgen wieder", 429);
  const dup = await db.prepare(`SELECT id FROM client_feedback WHERE src = ? AND text = ? AND at >= ?`).bind(src, text, now - 864e5).first();
  if (dup) return json({ ok: true, id: dup.id, dup: true });
  const r = await db.prepare(`INSERT INTO client_feedback (at, kind, text, page, version, lang, uid, name, src, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'new')`)
    .bind(now, kind, text, str(b.page, 40), str(b.version, 30), str(b.lang, 8), user ? user.id : null, bot ? "Discord bot" : user ? str(user.name, 60) : "", src).run();
  return json({ ok: true, id: r.meta && r.meta.last_row_id });
}
