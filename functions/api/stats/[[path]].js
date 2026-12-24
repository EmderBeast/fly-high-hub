// Besucherzählung des Hubs (15.12.2026). Browser-Teil: hub/stats.js, Übersicht: /stats/ (nur Emder).
//
// Datenschutz: gespeichert werden NUR Tageszahlen je Schlüssel (z. B. "2026-12-15 | pg:wiki/events | 37").
// Keine IP, keine Cookies, keine Konto-ID, keine Kennung pro Person, keine ganzen Adressen fremder Seiten.
// Das Land kommt von Cloudflare (request.cf.country, zwei Buchstaben) und wird nur mitgezählt.
//
// Speicher: D1 (gleiche Datenbank wie die Hub-Konten, Binding ACCOUNTS_DB), Tabelle stat_days legt diese Datei selbst an.
// Einstellungen (Cloudflare → Workers & Pages → fly-high-hub → Settings), alle freiwillig:
//   STATS_OFF     "1" = nichts mehr zählen (Übersicht bleibt lesbar)
//   STATS_ADMINS  weitere Hub-Konto-IDs (d<Discord-ID>), mit Komma getrennt, die die Übersicht sehen dürfen
//
// Endpunkte:
//   POST /api/stats/hit   Körper (text/plain JSON) vom Browser:
//        Seitenaufruf {p, v?, s?, m?, a?, l?, d?, n?}   p Seite, v neuer Besuch, s Herkunft, m Handy, a als App installiert,
//                                                       l Sprache, d erster Besuch heute, n ganz neuer Besucher
//        Knopf        {e, p?}
//        HFH Client   {e: "client-<schritt>.<Tag der Installation>", p: "client"}   wie weit neue Spieler kommen (hfh_client_steps.py), je Installation und Schritt einmal, abschaltbar
//   GET  /api/stats/me    → {admin, on}
//   GET  /api/stats/sum?days=30 → {from, to, rows:[{day, k, n}]}   (nur Emder)
//
// Schlüssel: pv (Seitenaufrufe), pg:<seite>, visit (Besuche), uv (Besucher heute, je Gerät einmal am Tag), new (neue Besucher),
//   src:<herkunft>, land:<einstiegsseite>, dev:mobile|desktop, app:1 (installierte App), lang:<xx>, ctry:<XX>, ev:<knopf>, evp:<knopf>|<seite>

import { cookie } from "../../../chat-api/cookie.js";
import { netOf } from "../../../chat-api/limit.js";
const ADMIN_H = ["7f9e6da2a01dbb2eb6e7eca5e51286cf4d4e91d56a447221302d1d2f04c0d720"];   // sha256 von Emders Hub-Konto-ID (wie /api/cap)
const AREAS = new Set(["wiki", "cc", "peak", "scan", "pot", "me", "teams", "cards", "events", "tools", "pro", "video", "t", "account", "search", "page"]);   // page = feste Seiten (tools/seiten)
const BOTS = /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|embedly|whatsapp|telegrambot|discordbot|curl|wget|python|node-fetch|axios/i;
const ORIGINS = /^https:\/\/([\w-]+\.)?fly-high-hub\.pages\.dev$|^https:\/\/fly-high-hub\.emder\.workers\.dev$|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS stat_days (day TEXT NOT NULL, k TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, k))`
];
const PER_MIN = 60;   // höchstens so viele Meldungen je Anschluss und Minute (nur im Speicher, nie gespeichert)
const PER_DAY = 5000;   // so viele verschiedene Schlüssel je Tag (üblich sind ein paar hundert). Danach zählen nur noch bekannte weiter

let schemaOk = null;
const ensure = db => schemaOk || (schemaOk = db.batch(SCHEMA.map(s => db.prepare(s))).catch(e => { schemaOk = null; throw e; }));
const json = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const err = (m, s = 400) => json({ error: m }, s);
const none = () => new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
async function sha256(s) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, "0")).join("");
}
async function isAdmin(req, env) {
  if (!env.ACCOUNTS_DB) return false;
  const tok = cookie(req, "hfh_s"); if (!tok || tok.length > 100) return false;
  const row = await env.ACCOUNTS_DB.prepare(`SELECT uid, expires FROM sessions WHERE th = ?`).bind(await sha256(tok)).first().catch(() => null);
  if (!row || row.expires < Date.now()) return false;
  const extra = String(env.STATS_ADMINS || env.CAP_ADMINS || "").split(",").map(s => s.trim()).filter(Boolean);
  return extra.includes(row.uid) || ADMIN_H.includes(await sha256(row.uid));
}

const word = (s, n) => String(s == null ? "" : s).toLowerCase().replace(/[^a-z0-9._\-]/g, "").slice(0, n);
// Seite auf eine feste Form bringen: höchstens zwei Teile, Kurzlinks/Teams ohne Kennung
function pageKey(p) {
  const parts = String(p || "").toLowerCase().replace(/^#?\/*/, "").split("?")[0].split("/").filter(Boolean).map(x => x.replace(/[^\w.\-]/g, "").slice(0, 50));
  if (!parts.length) return "wiki/home";
  if (!AREAS.has(parts[0])) return "other";
  if (parts[0] === "t") return "t";
  return parts.slice(0, 2).join("/");
}

const recent = new Map(); let recentMin = 0;
function tooMany(req) {
  const m = Math.floor(Date.now() / 60000);
  if (m !== recentMin) { recent.clear(); recentMin = m; }
  const ip = netOf(req.headers.get("cf-connecting-ip")), n = (recent.get(ip) || 0) + 1;
  recent.set(ip, n);
  return n > PER_MIN;
}

async function hit(req, env) {
  if (env.STATS_OFF === "1" || !env.ACCOUNTS_DB) return none();
  const o = req.headers.get("origin"), ref = req.headers.get("referer") || "";
  if (o ? !ORIGINS.test(o) : !ORIGINS.test(ref.replace(/^(https?:\/\/[^/]+).*$/, "$1"))) return none();
  if (BOTS.test(req.headers.get("user-agent") || "")) return none();
  if (tooMany(req)) return none();
  let b; try { const t = await req.text(); if (t.length > 2000) return none(); b = JSON.parse(t); } catch (e) { return none(); }
  if (!b || typeof b !== "object") return none();
  const keys = [], page = pageKey(b.p);
  if (b.e) {
    const e = word(b.e, 40); if (!e) return none();
    keys.push("ev:" + e, "evp:" + e + "|" + page);
  } else {
    keys.push("pv", "pg:" + page);
    if (b.v) {
      keys.push("visit", "src:" + (word(b.s, 40) || "direct"), "land:" + page, "dev:" + (b.m ? "mobile" : "desktop"), "lang:" + (word(b.l, 2) || "en"));
      const c = req.cf && req.cf.country; if (c && /^[A-Z]{2}$/.test(c)) keys.push("ctry:" + c);
      if (b.a) keys.push("app:1");
      if (b.d) keys.push("uv");
      if (b.n) keys.push("new");
    }
  }
  const db = env.ACCOUNTS_DB, day = new Date().toISOString().slice(0, 10);
  await ensure(db);
  // "#n" ist die Zahl der heute angelegten Schlüssel: neu ist, was nach dem Zählen bei 1 steht
  const st = db.prepare(`INSERT INTO stat_days (day, k, n) SELECT ?1, ?2, 1
    WHERE COALESCE((SELECT n FROM stat_days WHERE day = ?1 AND k = '#n'), 0) < ?3 OR EXISTS (SELECT 1 FROM stat_days WHERE day = ?1 AND k = ?2)
    ON CONFLICT(day, k) DO UPDATE SET n = n + 1`);
  await db.batch([...keys.map(k => st.bind(day, k, PER_DAY)),
    db.prepare(`INSERT INTO stat_days (day, k, n) SELECT ?1, '#n', COUNT(*) FROM stat_days WHERE day = ?1 AND n = 1 AND k IN (${keys.map((_, i) => "?" + (i + 2)).join(", ")}) HAVING COUNT(*) > 0
      ON CONFLICT(day, k) DO UPDATE SET n = n + excluded.n`).bind(day, ...keys)]);
  return none();
}

async function sum(req, env, url) {
  if (!(await isAdmin(req, env))) return err("forbidden", 403);
  const days = Math.max(1, Math.min(400, parseInt(url.searchParams.get("days") || "30", 10) || 30));
  const to = new Date().toISOString().slice(0, 10), from = new Date(Date.now() - (days - 1) * 864e5).toISOString().slice(0, 10);
  await ensure(env.ACCOUNTS_DB);
  const rs = await env.ACCOUNTS_DB.prepare(`SELECT day, k, n FROM stat_days WHERE day >= ? AND k != '#n' ORDER BY day`).bind(from).all();
  return json({ from, to, rows: rs.results || [] });
}

export async function onRequest(ctx) {
  const { request: req, env } = ctx, url = new URL(req.url), m = req.method;
  const path = (ctx.params.path || []).join("/");
  try {
    if (path === "hit" && m === "POST") return await hit(req, env);
    if (path === "me" && m === "GET") return json({ admin: await isAdmin(req, env), on: !!env.ACCOUNTS_DB && env.STATS_OFF !== "1" });
    if (path === "sum" && m === "GET") return await sum(req, env, url);
    return err("not found", 404);
  } catch (e) {
    return path === "hit" ? none() : err("server", 500);
  }
}
