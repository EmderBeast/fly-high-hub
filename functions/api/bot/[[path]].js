// Discord-Bot ↔ Hub-Konto (15.12.2026, Emders Wunsch): Der HFH-Discord-Bot kennt das Spielkonto der Leute, die ihren
// HFH Client mit dem Hub verbunden haben. "rate mein Team 1", "rate meinen Spieler Oikawa", "kann ich mir den nächsten
// Banner leisten?" holt er sich dann selbst aus dem letzten Konto-Upload des Clients (/api/client/konto, Tabelle client_caps).
//
// Wer ist wer: Das Hub-Konto heißt "d" + Discord-ID (Login per Discord, /api/acct). Der Bot fragt immer nur mit der
// Discord-ID dessen, der ihm gerade schreibt (das prüft Discord, nicht der Name). Fremde Konten gibt es nur für /compare,
// und nur wenn beide zugestimmt haben.
//
// Zustimmung (Tabelle bot_links): ohne "/link" im Discord (oder den Schalter auf /client/accounts/) gibt der Dienst nichts
// heraus außer "hat Client-Daten: ja/nein". "/unlink" bzw. Schalter aus nimmt das sofort zurück. Vergleichen mit anderen
// ist ein eigener Schalter (compare), Standard aus.
//
// Nur der Bot (Header  Authorization: Bot <Discord-Bot-Token>; der Dienst fragt Discord, ob der Token zur Hub-App
// DISCORD_CLIENT_ID gehört, und merkt sich nur dessen sha256 für 10 Minuten) oder  Bearer <HFH_BOT_KEY>, wenn gesetzt:
//   GET  /api/bot/user?discord=ID                 → {hub, linked, compare, caps:n, newest, accounts:[…] (nur wenn linked)}
//   POST /api/bot/link {discord, on, compare?}    /link bzw. /unlink aus Discord
//   GET  /api/bot/konto?discord=ID[&id=N][&region=gl|jp|pgl|pjp][&purpose=compare]   → Mitschnitt {hfhcap, msgs, meta}
//   GET  /api/bot/coach?discord=ID[&id=N][&region=…]  → {v, region, instance, t, engine, teams:[…]}   neuestes Team-Coach-Ergebnis
//        aus dem HFH Client (Tabelle client_coach); id = Mitschnitt-id aus /user accounts (wählt das Spielkonto), nur nach /link
//   POST /api/bot/rank {discord, on}                        Knopf „Join the ranking“ in #leaderboards (Discord-Server)
//   GET  /api/bot/board?kind=cc|peak|peakdef&region=…[&week=YYYY-MM-DD|now]  → {rows:[{discord, value, extra, at}]}: nur Leute, die
//        dort zugestimmt haben (Tabelle bot_rank, Standard aus), je Person der beste Wert; ohne Spielname und Spieler-ID
// Im Hub (Cookie, nur eigene Daten):
//   GET  /api/bot/me                              → {linked, compare}
//   POST /api/bot/me {on, compare}
// Testliste und Belohnungen für Mitschnitte: eigene Datei functions/api/bot/tests.js (/api/bot/tests, benutzt isBot von hier).

import { ccWeek } from "../client/board.js";

const COOKIE = "hfh_s";
const REGIONS = new Set(["gl", "jp", "pgl", "pjp"]);
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS bot_links (uid TEXT PRIMARY KEY, linked INTEGER NOT NULL DEFAULT 0, compare INTEGER NOT NULL DEFAULT 0, t INTEGER)`,
  `CREATE TABLE IF NOT EXISTS bot_rank (uid TEXT PRIMARY KEY, joined INTEGER NOT NULL DEFAULT 0, t INTEGER)`
];
const BOARDS = new Set(["cc", "peak", "peakdef"]);
let schemaOk = null;
function ensureSchema(db) {
  if (!schemaOk) schemaOk = db.batch(SCHEMA.map(s => db.prepare(s))).catch(e => { schemaOk = null; throw e; });
  return schemaOk;
}
const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
});
const err = (msg, status = 400) => json({ error: msg }, status);

async function sha256(s) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, "0")).join("");
}
function cookies(req) {
  const out = {};
  (req.headers.get("cookie") || "").split(/;\s*/).forEach(p => { const i = p.indexOf("="); if (i > 0) out[p.slice(0, i)] = decodeURIComponent(p.slice(i + 1)); });
  return out;
}
// Nur für lokale Tests: Discord darf auf einen Test-Server auf localhost zeigen, sonst immer discord.com (wie /api/acct)
function discordBase(env) {
  const b = env.DISCORD_API_BASE;
  return b && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(b) ? b : "https://discord.com";
}
async function readJson(req, max) {
  const t = await req.text();
  if (t.length > max) throw new Error("too_big");
  return JSON.parse(t || "{}");
}
const validDiscord = s => typeof s === "string" && /^\d{15,21}$/.test(s);
// gleich lange Strings ohne frühen Abbruch vergleichen
function same(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let x = 0; for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return x === 0;
}

// ---------- Ist das der Bot? ----------
const botOk = new Map(); // sha256(Token) -> gültig bis
export async function isBot(req, env) {
  const h = req.headers.get("authorization") || "";
  const key = /^Bearer\s+(\S{24,200})$/.exec(h);
  if (key) return !!env.HFH_BOT_KEY && same(key[1], String(env.HFH_BOT_KEY));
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

async function linkOf(db, uid) {
  const r = await db.prepare(`SELECT linked, compare, t FROM bot_links WHERE uid = ?`).bind(uid).first();
  return { linked: !!(r && r.linked), compare: !!(r && r.linked && r.compare), t: r ? r.t : null };
}
async function setLink(db, uid, on, compare) {
  const cur = await linkOf(db, uid);
  const cmp = !on ? 0 : compare === undefined || compare === null ? (cur.compare ? 1 : 0) : (compare ? 1 : 0);
  await db.prepare(`INSERT INTO bot_links (uid, linked, compare, t) VALUES (?, ?, ?, ?)
    ON CONFLICT(uid) DO UPDATE SET linked = excluded.linked, compare = excluded.compare, t = excluded.t`)
    .bind(uid, on ? 1 : 0, cmp, Date.now()).run();
  return { linked: !!on, compare: !!cmp };
}
const hasTable = (db, name) => db.prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?`).bind(name).first();
const hasCaps = db => hasTable(db, "client_caps");

// ---------- für den Bot ----------
async function botUser(env, url) {
  const did = url.searchParams.get("discord") || "";
  if (!validDiscord(did)) return err("bad_discord");
  const db = env.ACCOUNTS_DB, uid = "d" + did;
  const u = await db.prepare(`SELECT id FROM users WHERE id = ?`).bind(uid).first();
  const link = await linkOf(db, uid);
  const out = { hub: !!u, linked: link.linked, compare: link.compare, caps: 0, newest: null };
  if (await hasCaps(db)) {
    const c = await db.prepare(`SELECT COUNT(*) AS n, MAX(t) AS t FROM client_caps WHERE uid = ?`).bind(uid).first();
    out.caps = c ? c.n : 0; out.newest = c ? c.t : null;
    // welche Spielkonten es gibt (neuester Mitschnitt je Region + Spieler-ID), nur nach Zustimmung
    if (link.linked && out.caps) {
      const rs = await db.prepare(`SELECT id, region, game_uid, instance, name, MAX(t) AS t FROM client_caps WHERE uid = ? GROUP BY region, game_uid ORDER BY t DESC LIMIT 12`).bind(uid).all();
      out.accounts = (rs.results || []).map(r => ({ id: r.id, region: r.region, instance: r.instance, name: r.name, t: r.t }));
    }
  }
  return json(out);
}
async function botLink(req, env) {
  let body; try { body = await readJson(req, 500); } catch (e) { return err("bad_json"); }
  const did = String(body.discord || "");
  if (!validDiscord(did)) return err("bad_discord");
  const r = await setLink(env.ACCOUNTS_DB, "d" + did, !!body.on, body.compare);
  return json(Object.assign({ ok: true }, r));
}
async function botRank(req, env) {
  let body; try { body = await readJson(req, 300); } catch (e) { return err("bad_json"); }
  const did = String(body.discord || "");
  if (!validDiscord(did)) return err("bad_discord");
  const db = env.ACCOUNTS_DB, uid = "d" + did, on = body.on ? 1 : 0;
  await db.prepare(`INSERT INTO bot_rank (uid, joined, t) VALUES (?, ?, ?) ON CONFLICT(uid) DO UPDATE SET joined = excluded.joined, t = excluded.t`).bind(uid, on, Date.now()).run();
  // has = gibt es schon einen Eintrag vom Client? (sonst sagt der Bot, was im HFH Client noch fehlt)
  let has = false;
  if (on && await hasTable(db, "client_board")) has = !!(await db.prepare(`SELECT 1 AS x FROM client_board WHERE uid = ? LIMIT 1`).bind(uid).first());
  return json({ ok: true, joined: !!on, has });
}
async function botBoard(env, url) {
  const kind = url.searchParams.get("kind") || "cc", region = url.searchParams.get("region") || "gl", db = env.ACCOUNTS_DB;
  let week = url.searchParams.get("week") || "";
  if (!BOARDS.has(kind) || !REGIONS.has(region)) return err("bad_board");
  if (week === "now") week = ccWeek(Date.now(), region);
  if (week && (kind !== "cc" || !/^\d{4}-\d\d-\d\d$/.test(week))) return err("bad_week");
  const table = week ? "client_board_week" : "client_board";
  if (!(await hasTable(db, table))) return json({ kind, region, week, rows: [] });
  // MAX() mit einfachen Spalten: SQLite nimmt extra/at aus der Zeile mit dem höchsten Wert
  const rs = await db.prepare(`SELECT b.uid, MAX(b.value) AS value, ${week ? "'' AS extra" : "b.extra"}, b.at FROM ${table} b JOIN bot_rank r ON r.uid = b.uid AND r.joined = 1
    WHERE b.kind = ? AND b.region = ?${week ? " AND b.week = ?" : ""} GROUP BY b.uid ORDER BY value DESC, b.at ASC LIMIT 100`).bind(...[kind, region, ...(week ? [week] : [])]).all();
  return json({ kind, region, week, rows: (rs.results || []).filter(r => /^d\d{15,21}$/.test(r.uid)).map(r => ({ discord: r.uid.slice(1), value: r.value, extra: r.extra || "", at: r.at })) });
}
async function botKonto(env, url) {
  const did = url.searchParams.get("discord") || "";
  if (!validDiscord(did)) return err("bad_discord");
  const db = env.ACCOUNTS_DB, uid = "d" + did;
  const link = await linkOf(db, uid);
  if (!link.linked) return err("not_linked", 403);
  if (url.searchParams.get("purpose") === "compare" && !link.compare) return err("no_compare", 403);
  if (!(await hasCaps(db))) return err("no_caps", 404);
  const id = Math.floor(+url.searchParams.get("id") || 0), region = url.searchParams.get("region") || "";
  let c;
  if (id) c = await db.prepare(`SELECT id, region, game_uid, instance, name, t FROM client_caps WHERE id = ? AND uid = ?`).bind(id, uid).first();
  else if (REGIONS.has(region)) c = await db.prepare(`SELECT id, region, game_uid, instance, name, t FROM client_caps WHERE uid = ? AND region = ? ORDER BY t DESC, id DESC LIMIT 1`).bind(uid, region).first();
  else c = await db.prepare(`SELECT id, region, game_uid, instance, name, t FROM client_caps WHERE uid = ? ORDER BY t DESC, id DESC LIMIT 1`).bind(uid).first();
  if (!c) return err("no_caps", 404);
  const ps = await db.prepare(`SELECT data FROM client_cap_parts WHERE cap_id = ? ORDER BY n`).bind(c.id).all();
  let cap; try { cap = JSON.parse((ps.results || []).map(p => p.data).join("")); } catch (e) { return err("broken_cap", 500); }
  // Spieler-ID bleibt beim Hub (braucht der Bot nicht)
  cap.meta = { id: c.id, region: c.region, instance: c.instance, name: c.name, t: c.t };
  return json(cap);
}

async function botCoach(env, url) {
  const did = url.searchParams.get("discord") || "";
  if (!validDiscord(did)) return err("bad_discord");
  const db = env.ACCOUNTS_DB, uid = "d" + did;
  if (!(await linkOf(db, uid)).linked) return err("not_linked", 403);
  if (!(await hasTable(db, "client_coach"))) return err("no_coach", 404);
  const id = Math.floor(+url.searchParams.get("id") || 0), region = url.searchParams.get("region") || "";
  const cols = `region, instance, t, data FROM client_coach`;
  let c;
  if (id) {
    // Spielkonto wie bei /konto über die Mitschnitt-id wählen (der Bot kennt keine Spieler-ID)
    const cap = (await hasCaps(db)) && await db.prepare(`SELECT region, game_uid FROM client_caps WHERE id = ? AND uid = ?`).bind(id, uid).first();
    if (!cap) return err("no_account", 404);
    c = await db.prepare(`SELECT ${cols} WHERE uid = ? AND region = ? AND game_uid = ?`).bind(uid, cap.region, cap.game_uid).first();
  } else if (REGIONS.has(region)) c = await db.prepare(`SELECT ${cols} WHERE uid = ? AND region = ? ORDER BY t DESC LIMIT 1`).bind(uid, region).first();
  else c = await db.prepare(`SELECT ${cols} WHERE uid = ? ORDER BY t DESC LIMIT 1`).bind(uid).first();
  if (!c) return err("no_coach", 404);
  let d; try { d = JSON.parse(c.data); } catch (e) { return err("broken_coach", 500); }
  return json({ v: d.v, region: c.region, instance: c.instance, t: c.t, engine: d.engine, teams: d.teams || [] });
}

// ---------- im Hub (eigenes Konto) ----------
async function cookieUser(req, env) {
  const tok = cookies(req)[COOKIE]; if (!tok || tok.length > 100) return null;
  const row = await env.ACCOUNTS_DB.prepare(
    `SELECT u.id, s.expires FROM sessions s JOIN users u ON u.id = s.uid WHERE s.th = ?`
  ).bind(await sha256(tok)).first();
  return row && row.expires >= Date.now() ? row : null;
}

export async function onRequest(ctx) {
  const { request: req, env } = ctx, url = new URL(req.url);
  const path = url.pathname.replace(/^\/api\/bot\/?/, "").replace(/\/+$/, "");
  const m = req.method;
  if (!env.ACCOUNTS_DB) return err("off", 503);
  try {
    await ensureSchema(env.ACCOUNTS_DB);
    if (path === "me") {
      if (m !== "GET" && req.headers.get("origin") !== url.origin) return err("origin", 403);
      const user = await cookieUser(req, env);
      if (!user) return err("login", 401);
      if (m === "GET") { const l = await linkOf(env.ACCOUNTS_DB, user.id); return json({ linked: l.linked, compare: l.compare }); }
      if (m === "POST") {
        let body; try { body = await readJson(req, 300); } catch (e) { return err("bad_json"); }
        return json(Object.assign({ ok: true }, await setLink(env.ACCOUNTS_DB, user.id, !!body.on, body.compare)));
      }
      return err("not_found", 404);
    }
    if (!(await isBot(req, env))) return err("bot_only", 401);
    if (path === "user" && m === "GET") return botUser(env, url);
    if (path === "link" && m === "POST") return botLink(req, env);
    if (path === "rank" && m === "POST") return botRank(req, env);
    if (path === "board" && m === "GET") return botBoard(env, url);
    if (path === "konto" && m === "GET") return botKonto(env, url);
    if (path === "coach" && m === "GET") return botCoach(env, url);
    return err("not_found", 404);
  } catch (e) {
    return err("server", 500);
  }
}
