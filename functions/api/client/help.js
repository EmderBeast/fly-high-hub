// KI-Hilfe für Probleme mit dem HFH Client (19.12.2026, Emders Wunsch): Knopf "What's wrong?" im Client schickt einen
// Zustandsbericht ohne Namen/IDs (Version, Kanal, LDPlayer/ADB/Spiel/Relay/Mitschnitt, My-list-Status mit Gründen,
// Aufstellungen als Karten-IDs, Log-Enden). Der Dienst entfernt hier noch einmal alles, was nach Namen, IDs, E-Mails,
// Pfaden mit Benutzernamen, öffentlichen IPs oder Schlüsseln aussieht, prüft bekannte Fehler mit festen Regeln
// (chat-api/clienthelp.js) und lässt dieselbe KI wie den Web-Chat (/api/chat) antworten. Die KI liest und erklärt nur.
// Der Discord-Bot liest nach /link den letzten Bericht derselben Person (functions/api/bot/help.js).
//
//   POST /api/client/help {v:1, question, lang, page, client, status, mylist, lineups, diag, logs, history}
//        Authorization: Bearer <Client-Token> optional (ohne: kleineres Tageslimit, Bericht nicht für den Bot)
//        → {answer, findings:[{id,title,fix}], id, left}   |  {error, findings?} mit 4xx/5xx (429 Limit, 503 aus)
//   GET  /api/client/help?mine=1             (Token) eigene letzte Berichte (ohne Logs)
//   GET  /api/client/help?all=1[&before=id]  (nur Emder: Token oder Hub-Sitzung) letzte 100 Berichte aller Nutzer, ohne Namen
//   GET  /api/client/help?id=N               (nur Emder) ein Bericht ganz
//
// Einstellungen (Cloudflare Pages → Variables), alle optional: HELP_MODEL (Standard claude-haiku-5-5 wie Bot/Web-Chat),
// HELP_EFFORT (Standard high), HELP_PER_USER (10/Tag mit Hub-Konto), HELP_PER_ANON (3/Tag ohne), HELP_PER_DAY (200/Tag alle),
// HELP_OFF=1 schaltet ab. Schlüssel: ANTHROPIC_API_KEY wie beim Web-Chat.
import { HELP_SYSTEM, KNOW, scrubReport, scrubText, checkReport, summarize, isDevBuild } from "../../../chat-api/clienthelp.js";

const ADMIN_H = ["7f9e6da2a01dbb2eb6e7eca5e51286cf4d4e91d56a447221302d1d2f04c0d720"];
const MAX_BODY = 96_000, MAX_REPORT = 64_000, MAX_Q = 500, KEEP_USER = 10, KEEP_DAYS = 30, MAX_TOKENS = 3000;
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS client_help (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, uid TEXT, src TEXT NOT NULL, via TEXT,
     version TEXT, lang TEXT, question TEXT, report TEXT, findings TEXT, answer TEXT, ok INTEGER NOT NULL DEFAULT 0)`,
  `CREATE INDEX IF NOT EXISTS client_help_src ON client_help(src, at)`,
  `CREATE INDEX IF NOT EXISTS client_help_uid ON client_help(uid, at)`,
  `CREATE INDEX IF NOT EXISTS client_help_at ON client_help(at)`
];
let schemaOk = null;
export const ensure = db => schemaOk || (schemaOk = db.batch(SCHEMA.map(s => db.prepare(s))).catch(e => { schemaOk = null; throw e; }));
export const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
export const err = (m, s = 400, extra = {}) => json(Object.assign({ error: m }, extra), s);
async function sha256(s) { const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, "0")).join(""); }

async function tokenUser(req, db) {
  const m = /^Bearer\s+([\w-]{20,100})$/.exec(req.headers.get("authorization") || ""); if (!m) return null;
  return db.prepare(`SELECT u.id FROM client_tokens t JOIN users u ON u.id = t.uid WHERE t.th = ?`).bind(await sha256(m[1])).first().catch(() => null);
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

// neueste stable-Version von der Download-Seite (wird bei jedem stable-Release gepflegt), 10 Min im Speicher
let stableCache = { v: "", until: 0 };
export async function stableVersion(env, req) {
  if (env.HELP_STABLE) return String(env.HELP_STABLE);
  if (stableCache.until > Date.now()) return stableCache.v;
  let v = "";
  try {
    if (env.ASSETS) {
      const r = await env.ASSETS.fetch(new URL("/client/download/", req.url));
      const m = /id="ver">\s*(\d+\.\d+\.\d+)/.exec(await r.text());
      if (m) v = m[1];
    }
  } catch (e) { /* ohne Seite eben ohne Vergleich */ }
  stableCache = { v, until: Date.now() + 10 * 60e3 };
  return v;
}

// Bericht annehmen: Größe prüfen, scrubben, Frage kürzen
export function cleanReport(b) {
  const r = scrubReport(Object.assign({}, b, { history: undefined }));
  delete r.history;
  r.question = scrubText(String(b.question || "").slice(0, MAX_Q)).trim();
  r.lang = /^[a-z]{2}(-[A-Za-z]{2})?$/.test(String(b.lang || "")) ? String(b.lang).slice(0, 2).toLowerCase() : "";
  let s = JSON.stringify(r);
  // zu groß: zuerst Logs, dann diag kürzen (Enden behalten, dort steht der Fehler)
  for (const cut of [8000, 4000, 1500]) {
    if (s.length <= MAX_REPORT) break;
    if (r.logs && typeof r.logs === "object") for (const k of Object.keys(r.logs)) if (typeof r.logs[k] === "string") r.logs[k] = r.logs[k].slice(-cut);
    if (typeof r.diag === "string") r.diag = r.diag.slice(-cut * 2);
    s = JSON.stringify(r);
  }
  if (s.length > MAX_REPORT) { delete r.logs; r.diag = typeof r.diag === "string" ? r.diag.slice(-3000) : r.diag; }
  return r;
}
const cleanHistory = h => (Array.isArray(h) ? h : []).slice(-2).map(x => ({ q: scrubText(String((x && x.q) || "").slice(0, MAX_Q)), a: scrubText(String((x && x.a) || "").slice(0, 2500)) }));

// ---------- KI ----------
function anthropicBase(env) {
  const b = env.ANTHROPIC_API_BASE; // nur für lokale Tests
  return b && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(b) ? b : "https://api.anthropic.com";
}
export async function askHelp(env, { report, findings, history, stable, via }) {
  const model = env.HELP_MODEL || "claude-haiku-5-5", effort = env.HELP_EFFORT || "high";
  const { question, ...rest } = report;
  const hist = (history || []).map(h => `User: ${h.q}\nAssistant: ${h.a}`).join("\n\n");
  const text = `<stable_version>${stable || "unknown"}</stable_version>
<dev_build>${isDevBuild(report) ? "yes (Emder's own developer build, version number is a placeholder)" : "no"}</dev_build>
<asked_via>${via === "bot" ? "Discord bot (the user is in Discord now, not in the client; the report is the newest one the client sent)" : "the client's What's wrong? button"}</asked_via>
<report>
${JSON.stringify(rest)}
</report>
<findings_from_fixed_rules>
${findings.length ? findings.map(f => `- [${f.id}] ${f.title}. Fix: ${f.fix}`).join("\n") : "(none)"}
</findings_from_fixed_rules>
${hist ? `<earlier_in_this_help_chat>\n${hist}\n</earlier_in_this_help_chat>\n` : ""}<question>
${question || "(empty: the user only pressed the button; explain what is wrong, if anything)"}
</question>
Answer in the language of the question${question ? "" : ` (empty, so use lang "${report.lang || "en"}")`}.`;
  const r = await fetch(anthropicBase(env) + "/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({
      model, max_tokens: MAX_TOKENS, output_config: { effort },
      // Anweisung + Wissen sind immer gleich -> gecacht
      system: [{ type: "text", text: HELP_SYSTEM + "\n\n<knowledge>\n" + KNOW + "\n</knowledge>", cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: [{ type: "text", text }] }],
    }),
  });
  if (!r.ok) throw new Error(`Anthropic ${r.status}: ${(await r.text()).slice(0, 300)}`);
  const d = await r.json();
  if (d.stop_reason === "refusal") return "";
  return scrubText((d.content || []).filter(b => b.type === "text").map(b => b.text).join("").trim());
}

// ---------- Speichern / Limits ----------
const dayStart = now => Math.floor(now / 864e5) * 864e5;
export async function usedToday(db, src, now) {
  const n = await db.prepare(`SELECT COUNT(*) AS n FROM client_help WHERE src = ? AND at >= ? AND ok = 1`).bind(src, dayStart(now)).first();
  return (n && n.n) || 0;
}
export async function allToday(db, now) {
  const n = await db.prepare(`SELECT COUNT(*) AS n FROM client_help WHERE at >= ? AND ok = 1`).bind(dayStart(now)).first();
  return (n && n.n) || 0;
}
export async function store(db, { uid, src, via, report, findings, answer, now }) {
  const r = await db.prepare(`INSERT INTO client_help (at, uid, src, via, version, lang, question, report, findings, answer, ok) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(now, uid || null, src, via, String((report.client && report.client.version) || "").slice(0, 20), report.lang || "", report.question || "",
      JSON.stringify(report), JSON.stringify(findings), answer || null, answer ? 1 : 0).run();
  // aufräumen: alte Einträge weg, je Konto nur die letzten KEEP_USER
  await db.prepare(`DELETE FROM client_help WHERE at < ?`).bind(now - KEEP_DAYS * 864e5).run();
  if (uid) await db.prepare(`DELETE FROM client_help WHERE uid = ? AND via = ? AND id NOT IN (SELECT id FROM client_help WHERE uid = ? AND via = ? ORDER BY at DESC, id DESC LIMIT ?)`).bind(uid, via, uid, via, KEEP_USER).run();
  return r.meta && r.meta.last_row_id;
}
export function limits(env) {
  return { user: Number(env.HELP_PER_USER) || 10, anon: Number(env.HELP_PER_ANON) || 3, day: Number(env.HELP_PER_DAY) || 200 };
}
const listRow = (x, full) => {
  let rep = {}, fin = [];
  try { rep = JSON.parse(x.report || "{}"); } catch (e) { /* kaputt */ }
  try { fin = JSON.parse(x.findings || "[]"); } catch (e) { /* kaputt */ }
  return Object.assign({ id: x.id, at: x.at, via: x.via, version: x.version, lang: x.lang, question: x.question || "", findings: fin, answer: x.answer || "", ok: !!x.ok, hub: !!x.uid },
    full ? { report: rep } : { summary: summarize(rep) });
};

export async function onRequest({ request: req, env }) {
  const db = env.ACCOUNTS_DB; if (!db) return err("off", 503);
  try {
    await ensure(db);
    const url = new URL(req.url), now = Date.now();
    const user = await tokenUser(req, db);
    if (req.method === "GET") {
      const q = url.searchParams;
      if (q.get("mine")) {
        if (!user) return err("login", 401);
        const rs = await db.prepare(`SELECT * FROM client_help WHERE uid = ? ORDER BY at DESC, id DESC LIMIT 5`).bind(user.id).all();
        return json({ items: (rs.results || []).map(x => listRow(x, false)) });
      }
      const admin = (user && await adminUid(user.id, env)) || await adminUid(await sessionUid(req, db), env);
      if (!admin) return err("only_emder", 403);
      if (q.get("id")) {
        const x = await db.prepare(`SELECT * FROM client_help WHERE id = ?`).bind(Math.floor(+q.get("id") || 0)).first();
        return x ? json(listRow(x, true)) : err("not_found", 404);
      }
      const before = Math.floor(+q.get("before") || 0);
      const rs = before
        ? await db.prepare(`SELECT * FROM client_help WHERE id < ? ORDER BY id DESC LIMIT 100`).bind(before).all()
        : await db.prepare(`SELECT * FROM client_help ORDER BY id DESC LIMIT 100`).all();
      return json({ items: (rs.results || []).map(x => listRow(x, false)), today: await allToday(db, now) });
    }
    if (req.method !== "POST") return err("method", 405);
    // Der Client schickt keinen Origin-Header; fremde Webseiten dürfen das KI-Kontingent nicht über Browser verbrauchen
    const origin = req.headers.get("origin");
    if (origin && origin !== url.origin) return err("origin", 403);
    if (env.HELP_OFF === "1") return err("off", 503);
    if (!env.ANTHROPIC_API_KEY) return err("not_configured", 503);
    const raw = await req.text();
    if (raw.length > MAX_BODY) return err("too_big", 413);
    let b; try { b = JSON.parse(raw || "{}"); } catch (e) { return err("bad_json"); }
    if (!b || typeof b !== "object" || Array.isArray(b)) return err("bad_json");

    const report = cleanReport(b), history = cleanHistory(b.history);
    const stable = await stableVersion(env, req);
    const findings = checkReport(report, { stable });
    const L = limits(env);
    const src = user ? "u:" + user.id : "a:" + (await sha256((req.headers.get("cf-connecting-ip") || "?") + "|" + Math.floor(now / 864e5) + "|" + (env.FEEDBACK_SALT || "hfh-help"))).slice(0, 24);
    const max = user ? L.user : L.anon, used = await usedToday(db, src, now);
    // Regeln gibt es auch ohne KI (Limit voll), damit der Knopf nie ganz leer bleibt
    if (used >= max) return err("limit", 429, { findings, max, hub: !!user });
    if (await allToday(db, now) >= L.day) return err("day_full", 429, { findings });
    let answer = "";
    try { answer = await askHelp(env, { report, findings, history, stable, via: "client" }); }
    catch (e) { console.log("[help] " + (e && e.message)); }
    const id = await store(db, { uid: user && user.id, src, via: "client", report, findings, answer, now });
    if (!answer) return err("ai_error", 502, { findings, id });
    return json({ answer, findings, id, left: Math.max(0, max - used - 1) });
  } catch (e) {
    console.log("[help] server " + (e && e.message));
    return err("server", 500);
  }
}
