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
//        Seitenaufruf {p, v?, s?, m?, a?, l?, d?, n?, c?, b?}   p Seite, v neuer Besuch, s Herkunft, m Handy, a als App installiert,
//                                                       l Sprache, d erster Besuch heute, n ganz neuer Besucher,
//                                                       c dieser Besuch hat jetzt 2, 3 oder 5 Seiten, b (nur bei 2) mit welcher Seite er anfing
//        Knopf        {e, p?}
//        Fehler       {x: 1, p, k, f, t?, b}   im Hub (hub/fehler.js) oder in der Android-App: Seite, Art, Datei:Zeile:Spalte, einer der festen Sätze (SATZ) oder nichts, Art des Browsers.
//                                                       Aus der App: p "app/<Bildschirm>", b "app-<Version>", höchstens drei je Start
//        HFH Client   {e: "client-<schritt>.<Tag der Installation>", p: "client"}   wie weit neue Spieler kommen (hfh_client_steps.py), je Installation und Schritt einmal, abschaltbar
//   GET  /api/stats/me    → {admin, on}
//   GET  /api/stats/sum?days=30 → {from, to, rows:[{day, k, n}]}   (nur Emder)
//
// Schlüssel: pv (Seitenaufrufe), pg:<seite>, visit (Besuche), uv (Besucher heute, je Gerät einmal am Tag), new (neue Besucher),
//   src:<herkunft>, land:<einstiegsseite>, dev:mobile|desktop, app:1 (installierte App), lang:<xx>, ctry:<XX>, ev:<knopf>, evp:<knopf>|<seite>,
//   deep:2|3|5 (Besuche mit so vielen Seiten), stay:<einstiegsseite> (Besuche, die danach eine zweite Seite öffneten), err:<seite>|<browser>|<art>|<datei:zeile:spalte>|<text>

import { sessionUid, isAdmin } from "../../../chat-api/token.js";
import { readText } from "../../../chat-api/body.js";
import { netOf } from "../../../chat-api/limit.js";
import { tables } from "../../../chat-api/once.js";
const AREAS = new Set(["wiki", "cc", "peak", "scan", "pot", "reso", "me", "com", "cc-home", "peak-home", "pulls", "more", "teams", "cards", "events", "tools", "pro", "video", "t", "account", "search", "page", "app"]);   // page = feste Seiten (tools/seiten), app = Bildschirme der Android-App
const BOTS = /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|embedly|whatsapp|telegrambot|discordbot|curl|wget|python|node-fetch|axios/i;
const ORIGINS = /^https:\/\/([\w-]+\.)?fly-high-hub\.pages\.dev$|^https:\/\/fly-high-hub\.emder\.workers\.dev$|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS stat_days (day TEXT NOT NULL, k TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, k))`
];
// Grenzen je Anschluss, nur im Speicher der Instanz und nie gespeichert: 60 Meldungen in der Minute und 1500 geschriebene Zeilen in der
// Stunde (ein Aufruf schreibt 2, ein neuer Besuch bis zu 12, und am Tag sind es für den ganzen Hub 100.000)
const MIN = { ms: 6e4, max: 60, t: 0, by: new Map() }, HOUR = { ms: 36e5, max: 1500, t: 0, by: new Map() };
const PER_DAY = 5000;   // so viele verschiedene Schlüssel je Tag (üblich sind ein paar hundert). Danach zählen nur noch bekannte weiter
const ERR_DAY = 100;    // davon höchstens so viele verschiedene Fehler, damit eine kaputte Fassung oder ein Spaßvogel die Übersicht nicht füllt

// Von der Meldung des Browsers wird nur gespeichert, welcher dieser Sätze darin vorkam. Alles andere könnte enthalten, was jemand eingegeben hat. Dieselbe Liste wie in hub/fehler.js
const SATZ = ["Cannot read properties of undefined", "Cannot read properties of null", "Cannot set properties of undefined", "Cannot set properties of null", "can't access property", "undefined or null to object", "Cannot destructure",
  "is not a function", "is not a constructor", "is not iterable", "is not an object", "is not defined", "Can't find variable", "before initialization", "constant variable", "readonly property", "read only property",
  "Maximum call stack", "too much recursion", "array length", "string length", "Invalid time value", "Invalid count value", "JSON", "egular expression", "Unexpected token", "Unexpected identifier", "Unexpected end", "missing )",
  "Failed to execute", "Failed to construct", "is undefined", "is null"];

const ensure = tables(SCHEMA);
const json = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const err = (m, s = 400) => json({ error: m }, s);
const none = () => new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
const emder = async (req, env) => !!env.ACCOUNTS_DB && isAdmin(await sessionUid(req, env.ACCOUNTS_DB), env, "STATS_ADMINS");

const word = (s, n) => String(s == null ? "" : s).toLowerCase().replace(/[^a-z0-9._\-]/g, "").slice(0, n);
// Seite auf eine feste Form bringen: höchstens zwei Teile, Kurzlinks/Teams ohne Kennung
function pageKey(p) {
  const parts = String(p || "").toLowerCase().replace(/^#?\/*/, "").split("?")[0].split("/").filter(Boolean).map(x => x.replace(/[^\w.\-]/g, "").slice(0, 50));
  if (!parts.length) return "wiki/home";
  if (!AREAS.has(parts[0])) return "other";
  if (parts[0] === "t") return "t";
  return parts.slice(0, 2).join("/");
}

function tooMany(W, ip, n) {
  const t = Math.floor(Date.now() / W.ms); if (t !== W.t) { W.by.clear(); W.t = t; }
  const sum = (W.by.get(ip) || 0) + n; if (sum > W.max) return true;
  W.by.set(ip, sum); return false;
}

async function hit(req, env) {
  if (env.STATS_OFF === "1" || !env.ACCOUNTS_DB) return none();
  const o = req.headers.get("origin"), ref = req.headers.get("referer") || "";
  if (o ? !ORIGINS.test(o) : !ORIGINS.test(ref.replace(/^(https?:\/\/[^/]+).*$/, "$1"))) return none();
  if (BOTS.test(req.headers.get("user-agent") || "")) return none();
  const ip = netOf(req.headers.get("cf-connecting-ip")); if (tooMany(MIN, ip, 1)) return none();
  let b; try { b = JSON.parse(await readText(req, 2000)); } catch (e) { return none(); }
  if (!b || typeof b !== "object") return none();
  const keys = [], page = pageKey(b.p);
  if (b.e) {
    const e = word(b.e, 40); if (!e) return none();
    keys.push("ev:" + e, "evp:" + e + "|" + page);
  } else if (b.x) {
    const nur = (s, weg, n) => String(s == null ? "" : s).replace(weg, "").slice(0, n).trim(), art = nur(b.k, /[^A-Za-z0-9]/g, 30); if (!art) return none();
    keys.push("err:" + [page, nur(b.b, /[^a-z0-9.\-]/g, 20), art, nur(b.f, /[^\w.:\/\-]/g, 90), SATZ.includes(b.t) ? b.t : ""].join("|"));
  } else {
    keys.push("pv", "pg:" + page);
    if ([2, 3, 5].includes(b.c)) { keys.push("deep:" + b.c); if (b.c === 2) keys.push("stay:" + pageKey(b.b)); }
    if (b.v) {
      keys.push("visit", "src:" + (word(b.s, 40) || "direct"), "land:" + page, "dev:" + (b.m ? "mobile" : "desktop"), "lang:" + (word(b.l, 2) || "en"));
      const c = req.cf && req.cf.country; if (c && /^[A-Z]{2}$/.test(c)) keys.push("ctry:" + c);
      if (b.a) keys.push("app:1");
      if (b.d) keys.push("uv");
      if (b.n) keys.push("new");
    }
  }
  if (tooMany(HOUR, ip, keys.length)) return none();
  const db = env.ACCOUNTS_DB, day = new Date().toISOString().slice(0, 10);
  await ensure(db);
  // "#n" ist die Zahl der heute angelegten Schlüssel: neu ist, was nach dem Zählen bei 1 steht
  const st = db.prepare(`INSERT INTO stat_days (day, k, n) SELECT ?1, ?2, 1
    WHERE COALESCE((SELECT n FROM stat_days WHERE day = ?1 AND k = '#n'), 0) < ?3 AND (?2 NOT LIKE 'err:%' OR (SELECT COUNT(*) FROM stat_days WHERE day = ?1 AND k >= 'err:' AND k < 'err;') < ?4)
      OR EXISTS (SELECT 1 FROM stat_days WHERE day = ?1 AND k = ?2)
    ON CONFLICT(day, k) DO UPDATE SET n = n + 1`);
  await db.batch([...keys.map(k => st.bind(day, k, PER_DAY, ERR_DAY)),
    db.prepare(`INSERT INTO stat_days (day, k, n) SELECT ?1, '#n', COUNT(*) FROM stat_days WHERE day = ?1 AND n = 1 AND k IN (${keys.map((_, i) => "?" + (i + 2)).join(", ")}) HAVING COUNT(*) > 0
      ON CONFLICT(day, k) DO UPDATE SET n = n + excluded.n`).bind(day, ...keys)]);
  return none();
}

async function sum(req, env, url) {
  if (!await emder(req, env)) return err("forbidden", 403);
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
    if (path === "me" && m === "GET") return json({ admin: await emder(req, env), on: !!env.ACCOUNTS_DB && env.STATS_OFF !== "1" });
    if (path === "sum" && m === "GET") return await sum(req, env, url);
    return err("not found", 404);
  } catch (e) {
    console.log("stats:", String(e && e.message || e).slice(0, 200)); return path === "hit" ? none() : err("server", 500);
  }
}
