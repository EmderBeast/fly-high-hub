// Konten des Fly High Hub (13.12.2026): Login per Discord, Daten geräteübergreifend speichern.
// Läuft als Cloudflare Pages Function unter /api/acct/… . Der Browser-Teil ist hub/account.js.
//
// Was gespeichert wird: Discord-ID, Anzeigename und Avatar-Kennung, dazu die Hub-Daten aus dem localStorage
// (Meine Karten, CC-Teams und Profile, Peak-Inventar, Team Builder, Rechner, Anpassen …) als Schlüssel → Text.
// Kein Passwort, keine E-Mail, kein Discord-Zugangsschlüssel (der wird nach dem Login sofort verworfen).
//
// Einstellungen (Cloudflare → Workers & Pages → fly-high-hub → Settings):
//   DISCORD_CLIENT_ID      Pflicht (Variable), aus dem Discord Developer Portal
//   DISCORD_CLIENT_SECRET  Pflicht (Secret), nie ins Repo
//   ACCOUNTS_DB            Pflicht: D1-Datenbank als Binding (Tabellen legt diese Datei selbst an)
//   ACCT_OFF               "1" schaltet Login und Speichern ab (gespeicherte Daten bleiben)
// Fehlt etwas davon, meldet /api/acct/me {on:false} und die Seite zeigt keinen Login-Knopf.
//
// Endpunkte:
//   GET  /api/acct/me                 → {on, user|null}
//   GET  /api/acct/login?back=#hash   → weiter zu Discord
//   GET  /api/acct/callback           ← Discord kommt hierher zurück
//   POST /api/acct/logout
//   GET  /api/acct/sync?since=N       → {rev, items:[{k,v,rev}]}   (v null = gelöscht)
//   POST /api/acct/sync {items:[{k,v}]} → {rev, prev}
//   GET  /api/acct/export             → alles als JSON-Datei
//   GET  /api/acct/backups            → Liste der Sicherungen
//   POST /api/acct/backups {label, data:{k:v}}  → neue Sicherung (höchstens 10, älteste fällt weg)
//   GET  /api/acct/backup?id=N        → eine Sicherung
//   POST /api/acct/delete {confirm:"DELETE"} → Konto mit allen Daten löschen

import { cookies } from "../../../chat-api/cookie.js";
import { discordBase } from "../../../chat-api/bot.js";
import { take, anon } from "../../../chat-api/limit.js";
import { cleanName } from "../../../chat-api/people.js";
const COOKIE = "hfh_s", STATE_COOKIE = "hfh_os";
const SESSION_DAYS = 180;
const MAX_KEY = 160, MAX_VALUE = 1_000_000, MAX_TOTAL = 10_000_000, MAX_ITEMS = 200, MAX_BACKUPS = 10, ROWS_PER_STMT = 20;

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, name TEXT, avatar TEXT, created INTEGER, seen INTEGER, rev INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS sessions (th TEXT PRIMARY KEY, uid TEXT NOT NULL, created INTEGER, expires INTEGER)`,
  `CREATE INDEX IF NOT EXISTS sessions_uid ON sessions(uid)`,
  `CREATE TABLE IF NOT EXISTS items (uid TEXT NOT NULL, k TEXT NOT NULL, v TEXT, rev INTEGER NOT NULL, t INTEGER, PRIMARY KEY (uid, k))`,
  `CREATE INDEX IF NOT EXISTS items_rev ON items(uid, rev)`,
  `CREATE TABLE IF NOT EXISTS backups (id INTEGER PRIMARY KEY AUTOINCREMENT, uid TEXT NOT NULL, t INTEGER, label TEXT, size INTEGER, data TEXT)`,
  `CREATE INDEX IF NOT EXISTS backups_uid ON backups(uid)`
];
let schemaOk = null;
function ensureSchema(db) {
  if (!schemaOk) schemaOk = db.batch(SCHEMA.map(s => db.prepare(s))).catch(e => { schemaOk = null; throw e; });
  return schemaOk;
}

const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), {
  status, headers: Object.assign({ "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }, headers)
});
const err = (msg, status = 400) => json({ error: msg }, status);
const enabled = env => !!(env.ACCOUNTS_DB && env.DISCORD_CLIENT_ID && env.DISCORD_CLIENT_SECRET && env.ACCT_OFF !== "1");

function setCookie(name, value, maxAge, secure) {
  return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure ? "; Secure" : ""}`;
}
const isSecure = url => url.protocol === "https:";
function randomToken(n = 32) {
  const b = crypto.getRandomValues(new Uint8Array(n));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
async function sha256(s) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, "0")).join("");
}
// Rücksprung nach dem Login: nur eine Adresse auf dieser Seite (#… oder /…), nie fremde Seiten
// Ausnahmen: Seiten des HFH Client (/client/link/?code=XXXX-XXXX, /client/accounts/) und die Besucher-Übersicht /stats/
const safeBack = b => (typeof b === "string" && (/^#[\w\/\-.]{0,120}$/.test(b) || /^\/client\/link\/\?code=[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(b) || b === "/client/accounts/" || b === "/client/mod/" || b === "/stats/")) ? b : "";   // /stats/: Besucher-Übersicht (nur Emder)

async function currentUser(req, env) {
  const tok = cookies(req)[COOKIE]; if (!tok || tok.length > 100) return null;
  const th = await sha256(tok), now = Date.now();
  const row = await env.ACCOUNTS_DB.prepare(
    `SELECT u.id, u.name, u.avatar, u.rev, u.created, s.expires FROM sessions s JOIN users u ON u.id = s.uid WHERE s.th = ?`
  ).bind(th).first();
  if (!row || row.expires < now) return null;
  // Sitzung verlängert sich bei Benutzung (höchstens einmal am Tag schreiben)
  if (row.expires - now < (SESSION_DAYS - 1) * 864e5) {
    await env.ACCOUNTS_DB.batch([
      env.ACCOUNTS_DB.prepare(`UPDATE sessions SET expires = ? WHERE th = ?`).bind(now + SESSION_DAYS * 864e5, th),
      env.ACCOUNTS_DB.prepare(`UPDATE users SET seen = ? WHERE id = ?`).bind(now, row.id)
    ]);
  }
  row.th = th;
  return row;
}
const publicUser = u => ({ id: u.id, name: u.name, avatar: u.avatar, created: u.created });

// Schreibende Anfragen nur von dieser Seite selbst (Schutz gegen fremde Formulare)
function sameOrigin(req, url) {
  const o = req.headers.get("origin");
  return o === url.origin;
}
async function readJson(req, max) {
  const len = +(req.headers.get("content-length") || 0);
  if (len > max) throw new Error("too_big");
  const t = await req.text();
  if (t.length > max) throw new Error("too_big");
  return JSON.parse(t || "{}");
}

// ---------- Login mit Discord ----------
async function login(req, env, url) {
  const state = randomToken(18), back = safeBack(url.searchParams.get("back"));
  const redirect = url.origin + "/api/acct/callback";
  const q = new URLSearchParams({ client_id: env.DISCORD_CLIENT_ID, response_type: "code", redirect_uri: redirect, scope: "identify", state, prompt: "none" });
  return new Response(null, { status: 302, headers: {
    location: discordBase(env) + "/oauth2/authorize?" + q,
    "set-cookie": setCookie(STATE_COOKIE, state + "|" + back, 600, isSecure(url)),
    "cache-control": "no-store"
  } });
}
async function callback(req, env, url) {
  const c = cookies(req)[STATE_COOKIE] || "", [state, back = ""] = c.split("|");
  const sb = safeBack(back), home = sb.startsWith("/") ? url.origin + sb : url.origin + "/" + (sb || "#account");
  const fail = why => new Response(null, { status: 302, headers: { location: url.origin + "/#account?login=" + why, "set-cookie": setCookie(STATE_COOKIE, "", 0, isSecure(url)), "cache-control": "no-store" } });
  if (url.searchParams.get("error")) return fail("cancel");
  const code = url.searchParams.get("code");
  if (!code || !state || url.searchParams.get("state") !== state) return fail("state");
  // Discord begrenzt Anfragen je Adresse, deshalb fragt der Hub je Anschluss höchstens 30-mal in 10 Minuten (siehe chat-api/bot.js)
  if (!await take(env.ACCOUNTS_DB, await anon(req, env.ACCOUNTS_DB, "login"), "login", 30, 600e3)) return fail("busy");
  const base = discordBase(env);
  const tr = await fetch(base + "/api/oauth2/token", {
    method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: env.DISCORD_CLIENT_ID, client_secret: env.DISCORD_CLIENT_SECRET, grant_type: "authorization_code", code, redirect_uri: url.origin + "/api/acct/callback" })
  });
  if (!tr.ok) return fail("token");
  const tok = await tr.json();
  const ur = await fetch(base + "/api/users/@me", { headers: { authorization: "Bearer " + tok.access_token } });
  if (!ur.ok) return fail("user");
  const du = await ur.json();
  if (!du || !/^\d{5,25}$/.test(String(du.id))) return fail("user");
  // Discord-Zugang gleich wieder zurückgeben, er wird nicht gebraucht (best effort)
  try { await fetch(base + "/api/oauth2/token/revoke", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ token: tok.access_token, token_type_hint: "access_token", client_id: env.DISCORD_CLIENT_ID, client_secret: env.DISCORD_CLIENT_SECRET }) }); } catch (e) {}

  const db = env.ACCOUNTS_DB, now = Date.now(), uid = "d" + du.id;
  const name = cleanName(du.global_name) || cleanName(du.username) || "Player";
  const avatar = du.avatar && /^(a_)?[0-9a-f]{32}$/.test(du.avatar) ? du.id + "/" + du.avatar : "";
  const sess = randomToken(32), th = await sha256(sess);
  await db.batch([
    db.prepare(`INSERT INTO users (id, name, avatar, created, seen, rev) VALUES (?, ?, ?, ?, ?, 0)
      ON CONFLICT(id) DO UPDATE SET name = excluded.name, avatar = excluded.avatar, seen = excluded.seen`).bind(uid, name, avatar, now, now),
    db.prepare(`INSERT INTO sessions (th, uid, created, expires) VALUES (?, ?, ?, ?)`).bind(th, uid, now, now + SESSION_DAYS * 864e5),
    db.prepare(`DELETE FROM sessions WHERE uid = ? AND expires < ?`).bind(uid, now)
  ]);
  const h = new Headers({ location: home, "cache-control": "no-store" });
  h.append("set-cookie", setCookie(COOKIE, sess, SESSION_DAYS * 86400, isSecure(url)));
  h.append("set-cookie", setCookie(STATE_COOKIE, "", 0, isSecure(url)));
  return new Response(null, { status: 302, headers: h });
}
async function logout(req, env, url, user) {
  if (user) await env.ACCOUNTS_DB.prepare(`DELETE FROM sessions WHERE th = ?`).bind(user.th).run();
  return json({ ok: true }, 200, { "set-cookie": setCookie(COOKIE, "", 0, isSecure(url)) });
}

// ---------- Daten ----------
async function pull(env, user, url) {
  const since = Math.max(0, Math.floor(+url.searchParams.get("since") || 0));
  const rs = await env.ACCOUNTS_DB.prepare(`SELECT k, v, rev FROM items WHERE uid = ? AND rev > ? ${since ? "" : "AND v IS NOT NULL"} ORDER BY rev`).bind(user.id, since).all();
  const rev = (await env.ACCOUNTS_DB.prepare(`SELECT rev FROM users WHERE id = ?`).bind(user.id).first()).rev;
  return json({ rev, since, items: rs.results || [] });
}
async function push(req, env, user) {
  let body; try { body = await readJson(req, MAX_TOTAL + 200_000); } catch (e) { return err(e.message === "too_big" ? "too_big" : "bad_json", e.message === "too_big" ? 413 : 400); }
  const items = Array.isArray(body.items) ? body.items : null;
  if (!items || items.length > MAX_ITEMS) return err("bad_items");
  for (const it of items) {
    if (!it || typeof it.k !== "string" || !it.k || it.k.length > MAX_KEY) return err("bad_key");
    if (it.v !== null && typeof it.v !== "string") return err("bad_value");
    if (it.v && it.v.length > MAX_VALUE) return err("value_too_big", 413);
  }
  if (!items.length) { const r = await env.ACCOUNTS_DB.prepare(`SELECT rev FROM users WHERE id = ?`).bind(user.id).first(); return json({ rev: r.rev, prev: r.rev }); }
  const db = env.ACCOUNTS_DB;
  // Gesamtgröße prüfen: was bleibt + was neu kommt (D1 erlaubt höchstens 100 Parameter je Abfrage → in JS rechnen)
  const keys = new Set(items.map(i => i.k));
  const sizes = await db.prepare(`SELECT k, LENGTH(v) AS l FROM items WHERE uid = ? AND v IS NOT NULL`).bind(user.id).all();
  const keep = (sizes.results || []).reduce((s, r) => s + (keys.has(r.k) ? 0 : (r.l || 0)), 0);
  const add = items.reduce((s, i) => s + (i.v ? i.v.length : 0), 0);
  if (keep + add > MAX_TOTAL) return err("account_full", 413);
  const bump = await db.prepare(`UPDATE users SET rev = rev + 1, seen = ? WHERE id = ? RETURNING rev`).bind(Date.now(), user.id).first();
  const rev = bump.rev, now = Date.now();
  // mehrere Zeilen je Anweisung (5 Parameter je Zeile, höchstens 100 je Abfrage), damit wenige Abfragen pro Aufruf reichen
  const stmts = [];
  for (let i = 0; i < items.length; i += ROWS_PER_STMT) {
    const part = items.slice(i, i + ROWS_PER_STMT), args = [];
    part.forEach(it => args.push(user.id, it.k, it.v, rev, now));
    stmts.push(db.prepare(`INSERT INTO items (uid, k, v, rev, t) VALUES ${part.map(() => "(?, ?, ?, ?, ?)").join(", ")}
      ON CONFLICT(uid, k) DO UPDATE SET v = excluded.v, rev = excluded.rev, t = excluded.t`).bind(...args));
  }
  await db.batch(stmts);
  return json({ rev, prev: rev - 1 });
}
async function exportAll(env, user) {
  const db = env.ACCOUNTS_DB;
  const rs = await db.prepare(`SELECT k, v, t FROM items WHERE uid = ? AND v IS NOT NULL ORDER BY k`).bind(user.id).all();
  const bs = await db.prepare(`SELECT id, t, label, size FROM backups WHERE uid = ? ORDER BY id`).bind(user.id).all();
  const data = {};
  (rs.results || []).forEach(r => { data[r.k] = r.v; });
  const own = q => db.prepare(q).bind(user.id).all().then(r => r.results || [], () => []);   // Tabellen anderer Dienste gibt es evtl. noch nicht
  const duels = await db.prepare(`SELECT at, server, state, CASE WHEN a = ?1 THEN ra ELSE rb END AS mine FROM client_duels WHERE a = ?1 OR b = ?1`).bind(user.id).all().then(r => r.results || [], () => []);
  const client = { duels, profile: (await own(`SELECT bio, vis, show FROM client_people WHERE uid = ?`))[0] || null,
    wars: await own(`SELECT region, month, club, week FROM client_wars WHERE uid = ?`), badges: (await own(`SELECT data FROM client_badges WHERE uid = ?`)).map(b => b.data),
    pictures: await own(`SELECT kind, type, size, at, state FROM client_media WHERE uid = ?`),
    messages: (await own(`SELECT room, at, body FROM client_chat WHERE uid = ? ORDER BY id`)).map(m => ({ ...m, room: /^f:/.test(m.room) ? "friends" : /^d:/.test(m.room) ? "private" : m.room })) };
  const out = { format: "fly-high-hub-account", version: 1, exported: new Date().toISOString(), user: publicUser(user), data, client, backups: bs.results || [] };
  return new Response(JSON.stringify(out, null, 1), { headers: {
    "content-type": "application/json; charset=utf-8", "cache-control": "no-store",
    "content-disposition": `attachment; filename="fly-high-hub-account-${new Date().toISOString().slice(0, 10)}.json"`
  } });
}
async function listBackups(env, user) {
  const bs = await env.ACCOUNTS_DB.prepare(`SELECT id, t, label, size FROM backups WHERE uid = ? ORDER BY id DESC`).bind(user.id).all();
  return json({ backups: bs.results || [] });
}
async function addBackup(req, env, user) {
  let body; try { body = await readJson(req, MAX_TOTAL + 100_000); } catch (e) { return err("too_big", 413); }
  const data = body && body.data;
  if (!data || typeof data !== "object" || Array.isArray(data)) return err("bad_data");
  for (const k in data) if (typeof data[k] !== "string" || k.length > MAX_KEY) return err("bad_data");
  const txt = JSON.stringify(data);
  if (txt.length > MAX_TOTAL) return err("too_big", 413);
  const label = String(body.label || "").slice(0, 120);
  const db = env.ACCOUNTS_DB;
  const r = await db.prepare(`INSERT INTO backups (uid, t, label, size, data) VALUES (?, ?, ?, ?, ?) RETURNING id`).bind(user.id, Date.now(), label, txt.length, txt).first();
  await db.prepare(`DELETE FROM backups WHERE uid = ? AND id NOT IN (SELECT id FROM backups WHERE uid = ? ORDER BY id DESC LIMIT ${MAX_BACKUPS})`).bind(user.id, user.id).run();
  return json({ id: r.id });
}
async function getBackup(env, user, url) {
  const id = Math.floor(+url.searchParams.get("id") || 0);
  const r = await env.ACCOUNTS_DB.prepare(`SELECT id, t, label, data FROM backups WHERE uid = ? AND id = ?`).bind(user.id, id).first();
  if (!r) return err("not_found", 404);
  return json({ id: r.id, t: r.t, label: r.label, data: JSON.parse(r.data) });
}
// Konto löschen = auch alles, was andere Teile des Hubs zu diesem Konto gespeichert haben (17.12.2026, Seite /legal/#privacy:
// "Konto samt Daten löschen"). Jede Zeile einzeln und still: Tabellen, die es (noch) nicht gibt, sind kein Fehler.
// Vorschläge aus dem Client bleiben für Emder lesbar, aber ohne Konto und Namen. Neue Tabellen mit uid hier eintragen.
const WIPE = [
  [`DELETE FROM client_board WHERE uid = ?`, 1], [`DELETE FROM client_board_week WHERE uid = ?`, 1],
  [`DELETE FROM client_cap_parts WHERE cap_id IN (SELECT id FROM client_caps WHERE uid = ?)`, 1], [`DELETE FROM client_caps WHERE uid = ?`, 1],
  [`DELETE FROM client_coach WHERE uid = ?`, 1], [`DELETE FROM client_profiles WHERE uid = ?`, 1],
  [`DELETE FROM client_tokens WHERE uid = ?`, 1], [`DELETE FROM client_links WHERE uid = ?`, 1],
  [`DELETE FROM client_social WHERE uid = ?`, 1], [`DELETE FROM client_friends WHERE a = ? OR b = ?`, 2], [`DELETE FROM client_invites WHERE src = ? OR dst = ?`, 2],
  [`UPDATE client_feedback SET uid = NULL, name = NULL, src = '' WHERE uid = ?`, 1],
  [`DELETE FROM bot_links WHERE uid = ?`, 1], [`DELETE FROM bot_rank WHERE uid = ?`, 1],
  [`DELETE FROM st_claims WHERE uid = ?`, 1], [`DELETE FROM st_ledger WHERE uid = ?`, 1], [`DELETE FROM st_status WHERE uid = ?`, 1],
  [`UPDATE st_items SET uid0 = NULL WHERE uid0 = ?`, 1],
  [`DELETE FROM client_help WHERE uid = ?`, 1], [`DELETE FROM client_remind WHERE uid = ?`, 1], [`DELETE FROM client_remind_user WHERE uid = ?`, 1],
  [`DELETE FROM client_wars WHERE uid = ?`, 1], [`DELETE FROM client_badges WHERE uid = ?`, 1], [`UPDATE client_war_clubs SET uid = NULL WHERE uid = ?`, 1],
  [`DELETE FROM client_duels WHERE a = ? OR b = ?`, 2], [`DELETE FROM client_people WHERE uid = ?`, 1], [`DELETE FROM client_blocks WHERE a = ? OR b = ?`, 2], [`DELETE FROM client_rate WHERE uid = ?`, 1], [`DELETE FROM rate_limits WHERE who = ?`, 1],
  [`DELETE FROM client_reports WHERE uid = ? OR target IN (SELECT 'm:' || id FROM client_chat WHERE uid = ?)`, 2],
  [`DELETE FROM client_media_parts WHERE id IN (SELECT id FROM client_media WHERE uid = ?)`, 1], [`DELETE FROM client_media WHERE uid = ?`, 1],
  [`DELETE FROM client_chat WHERE uid = ? OR room LIKE 'd:' || ? || ':%' OR room LIKE 'd:%:' || ?`, 3], [`DELETE FROM client_chat_seen WHERE uid = ?`, 1],
  [`DELETE FROM client_club_week WHERE uid = ?`, 1], [`DELETE FROM club_review WHERE uid = ?`, 1],
  [`DELETE FROM com_comments WHERE uid = ? OR target IN (SELECT 'p:' || id FROM com_posts WHERE uid = ?)`, 2],
  [`DELETE FROM com_sugs WHERE uid = ? OR post IN (SELECT id FROM com_posts WHERE uid = ?)`, 2],
  [`DELETE FROM com_posts WHERE uid = ?`, 1], [`DELETE FROM com_reports WHERE uid = ?`, 1], [`DELETE FROM com_rate WHERE uid = ?`, 1], [`DELETE FROM com_seen WHERE uid = ?`, 1],
  [`UPDATE com_posts SET n_com = (SELECT COUNT(*) FROM com_comments c WHERE c.target = 'p:' || com_posts.id), n_sug = (SELECT COUNT(*) FROM com_sugs s WHERE s.post = com_posts.id)`, 0],
  [`DELETE FROM client_faces WHERE uid = ?`, 1]   // zuletzt: bis hierher kann noch jemand einen Beitrag ansehen, der dazugehört
];
async function wipeElsewhere(db, uid) {
  for (const [q, n] of WIPE) await db.prepare(q).bind(...Array(n).fill(uid)).run().catch(() => null);
}
async function deleteAccount(req, env, url, user) {
  let body; try { body = await readJson(req, 1000); } catch (e) { return err("bad_json"); }
  if (!body || body.confirm !== "DELETE") return err("confirm");
  const db = env.ACCOUNTS_DB;
  // Meldungen zum Profil hängen an der laufenden Nummer des Kontos: vor dem Löschen der Zeile
  await db.prepare(`DELETE FROM client_reports WHERE target = (SELECT 'p:' || rowid FROM users WHERE id = ?)`).bind(user.id).run().catch(() => null);
  await db.batch([
    db.prepare(`DELETE FROM items WHERE uid = ?`).bind(user.id),
    db.prepare(`DELETE FROM backups WHERE uid = ?`).bind(user.id),
    db.prepare(`DELETE FROM sessions WHERE uid = ?`).bind(user.id),
    db.prepare(`DELETE FROM users WHERE id = ?`).bind(user.id)
  ]);
  await wipeElsewhere(db, user.id);
  return json({ ok: true }, 200, { "set-cookie": setCookie(COOKIE, "", 0, isSecure(url)) });
}

export async function onRequest(ctx) {
  const { request: req, env } = ctx, url = new URL(req.url);
  const path = url.pathname.replace(/^\/api\/acct\/?/, "").replace(/\/+$/, "");
  const m = req.method;
  if (!enabled(env)) {
    if (path === "me") return json({ on: false, user: null, ...(env.ACCT_OFF === "1" ? { off: true } : {}) });   // off = mit Absicht: dann schlägt der Alarm nicht an
    if (path === "login" || path === "callback") return new Response(null, { status: 302, headers: { location: url.origin + "/#account?login=off" } });
    return err("off", 503);
  }
  try {
    await ensureSchema(env.ACCOUNTS_DB);
    if (path === "login" && m === "GET") return login(req, env, url);
    if (path === "callback" && m === "GET") return callback(req, env, url);
    if (m !== "GET" && m !== "HEAD" && !sameOrigin(req, url)) return err("origin", 403);
    const user = await currentUser(req, env);
    if (path === "me" && m === "GET") return json({ on: true, user: user ? Object.assign(publicUser(user), { rev: user.rev }) : null });
    if (path === "logout" && m === "POST") return logout(req, env, url, user);
    if (!user) return err("login", 401);
    if (path === "sync" && m === "GET") return pull(env, user, url);
    if (path === "sync" && m === "POST") return push(req, env, user);
    if (path === "export" && m === "GET") return exportAll(env, user);
    if (path === "backups" && m === "GET") return listBackups(env, user);
    if (path === "backups" && m === "POST") return addBackup(req, env, user);
    if (path === "backup" && m === "GET") return getBackup(env, user, url);
    if (path === "delete" && m === "POST") return deleteAccount(req, env, url, user);
    return err("not_found", 404);
  } catch (e) {
    return err("server", 500);
  }
}
