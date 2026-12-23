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
// Nur der Bot (Header  Authorization: Bot <Discord-Bot-Token>  oder  Bearer <HFH_BOT_KEY>, wenn gesetzt; geprüft in chat-api/bot.js):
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
// Testliste und Belohnungen für Mitschnitte: eigene Datei functions/api/bot/tests.js (/api/bot/tests).

import { cookies } from "../../../chat-api/cookie.js";
import { isBot } from "../../../chat-api/bot.js";
import { readJson } from "../../../chat-api/people.js";
import { ccWeek } from "../client/board.js";
import { tables } from "../../../chat-api/once.js";

const COOKIE = "hfh_s";
const REGIONS = new Set(["gl", "jp", "pgl", "pjp"]);
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS bot_links (uid TEXT PRIMARY KEY, linked INTEGER NOT NULL DEFAULT 0, compare INTEGER NOT NULL DEFAULT 0, t INTEGER)`,
  `CREATE TABLE IF NOT EXISTS bot_rank (uid TEXT PRIMARY KEY, joined INTEGER NOT NULL DEFAULT 0, t INTEGER)`
];
const BOARDS = new Set(["cc", "peak", "peakdef"]);
const ensureSchema = tables(SCHEMA);
const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
});
const err = (msg, status = 400) => json({ error: msg }, status);

async function sha256(s) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, "0")).join("");
}
const validDiscord = s => typeof s === "string" && /^\d{15,21}$/.test(s);
async function linkOf(db, uid) {
  const r = await db.prepare(`SELECT linked, compare, t FROM bot_links WHERE uid = ?`).bind(uid).first();
  return { linked: !!(r && r.linked), compare: !!(r && r.linked && r.compare), t: r ? r.t : null };
}
// Schalter in einem Zug umlegen. compare weggelassen = bleibt, wie es ist (ohne Verbindung immer aus)
async function setLink(db, uid, on, compare) {
  const cmp = compare === undefined || compare === null ? null : compare ? 1 : 0;
  const r = await db.prepare(`INSERT INTO bot_links (uid, linked, compare, t) VALUES (?1, ?2, ?2 AND COALESCE(?3, 0), ?4)
    ON CONFLICT(uid) DO UPDATE SET linked = excluded.linked, compare = excluded.linked AND COALESCE(?3, bot_links.linked AND bot_links.compare), t = excluded.t RETURNING linked, compare`)
    .bind(uid, on ? 1 : 0, cmp, Date.now()).first();
  return { linked: !!r.linked, compare: !!r.compare };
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
  const has = !!on && !!(await fresh(db.prepare(`SELECT 1 AS x ${OWN("client_board")} WHERE p.uid = ?1 AND b.kind IN ('cc', 'peak', 'mg', 'peakdef') LIMIT 1`).bind(uid).first(), null));
  return json({ ok: true, joined: !!on, has });
}
// Einträge der Bestenliste über die Spieler-IDs eines Hub-Kontos (client_profiles), nur wenn sie auch von ihm gemeldet sind
const OWN = table => `FROM client_profiles p CROSS JOIN ${table} b ON b.region = p.region AND b.game_uid = p.game_uid AND b.uid = p.uid`;
const fresh = (query, none) => query.catch(e => { if (/no such table/i.test(String(e && e.message))) return none; throw e; });   // noch nie benutzt: die Tabelle gibt es noch nicht
async function botBoard(env, url) {
  const kind = url.searchParams.get("kind") || "cc", region = url.searchParams.get("region") || "gl", db = env.ACCOUNTS_DB;
  let week = url.searchParams.get("week") || "";
  if (!BOARDS.has(kind) || !REGIONS.has(region)) return err("bad_board");
  if (week === "now") week = ccWeek(Date.now(), region);
  if (week && (kind !== "cc" || !/^\d{4}-\d\d-\d\d$/.test(week))) return err("bad_week");
  // MAX() mit einfachen Spalten: SQLite nimmt extra/at aus der Zeile mit dem höchsten Wert
  const rs = await fresh(db.prepare(`SELECT r.uid, MAX(b.value) AS value, ${week ? "'' AS extra" : "b.extra"}, b.at FROM (SELECT uid FROM bot_rank WHERE joined = 1) r CROSS JOIN ${OWN(week ? "client_board_week" : "client_board").slice(5)}
    WHERE p.uid = r.uid AND p.region = ?2 AND b.kind = ?1${week ? " AND b.week = ?3" : ""} GROUP BY r.uid ORDER BY value DESC, b.at LIMIT 100`).bind(kind, region, ...(week ? [week] : [])).all(), { results: [] });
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
    if (path === "user" && m === "GET") return await botUser(env, url);
    if (path === "link" && m === "POST") return await botLink(req, env);
    if (path === "rank" && m === "POST") return await botRank(req, env);
    if (path === "board" && m === "GET") return await botBoard(env, url);
    if (path === "konto" && m === "GET") return await botKonto(env, url);
    if (path === "coach" && m === "GET") return await botCoach(env, url);
    return err("not_found", 404);
  } catch (e) {
    console.log("[bot] " + String(e && e.message).slice(0, 200)); return err("server", 500);
  }
}
