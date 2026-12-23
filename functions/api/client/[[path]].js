// Gemeinsamer Dienst für den HFH Client (Desktop-Programm, 14.12.2026).
// Clients melden sich über das Hub-Konto (Discord) an und veröffentlichen ihre Kosmetik (Rahmen, Titel, Avatar,
// Namensfarbe, Skins …) zu ihrer Spieler-ID. Andere Clients holen sich die Kosmetik der Spieler, die sie gerade
// sehen (Rangliste, Freundesliste, Profil …), und zeigen sie bei sich an, dazu das Abzeichen "nutzt HFH Client".
//
// Läuft als Cloudflare Pages Function unter /api/client/… und nutzt dieselbe D1-Datenbank wie die Konten
// (Binding ACCOUNTS_DB, Tabellen legt diese Datei selbst an). Die Anmeldung im Browser kommt aus /api/acct.
// Ohne ACCOUNTS_DB meldet /api/client/status {on:false}; ohne Discord-Login geht nur das Abrufen (lookup).
//
// Anmelden des Desktop-Clients (wie bei Fernseh-Apps):
//   POST /api/client/link/start [{v:2}]         → {code, secret, url, expires_in}   Client zeigt code + öffnet url
//          url enthält &k=<Bestätigungsschlüssel> (aus dem Geheimnis abgeleitet, nie angezeigt), k ist für approve Pflicht.
//          v:2 (ab Client 1.2.7) wird nur noch mitgemerkt.
//   POST /api/client/link/approve {code, k}      (Browser, angemeldet im Hub) verbindet den Code mit dem Konto
//   POST /api/client/link/poll {code, secret}    → {status:"pending"} | {status:"ok", token, user}
// Mit Token (Header  Authorization: Bearer <token>):
//   GET    /api/client/me                        → {user, profiles:[…]}
//   PUT    /api/client/profile {region, game_uid, name, cos}   eigene Kosmetik veröffentlichen
//   DELETE /api/client/profile?region=gl&game_uid=123
//   POST   /api/client/logout                    Token ungültig machen
// Öffentlich:
//   GET  /api/client/status                      → {on, login}
//   POST /api/client/lookup {region, uids:[…]}   → {profiles:{uid:{name, cos, seen}}}   (höchstens 200 IDs)
//   PUT    /api/client/konto {region, game_uid, instance, name, cap}   Konto-Mitschnitt nach jedem Login hochladen
//   PUT    /api/client/coach {v:1, region, game_uid, instance, t, engine, teams:[…]}   (Token) Ergebnis des Team Coach,
//          nur das neueste je Hub-Konto + Spielkonto; der Discord-Bot zeigt es nach /link ("Coach für mein Team 1")
//   DELETE /api/client/coach?region=gl&game_uid=123   (Token) Coach-Ergebnis wieder entfernen (Schalter im Client aus)
// Im Hub (Cookie):
//   GET  /api/client/devices                     → verbundene Clients
//   POST /api/client/devices/revoke {id}
//   GET  /api/client/konten                      → Mitschnitte je Instanz/Spieler-ID (neueste zuerst)
//   GET  /api/client/konto?id=N                  → ein Mitschnitt {hfhcap, msgs, …}
//   POST /api/client/konto/delete {id}
//   GET  /api/client/konto/own[?id=N]  (Client-Token)   eigenes Spielkonto lesen, wenn am PC kein Mitschnitt liegt
// Extras nur für Emder (15.12.2026: eine Client-Fassung für alle, Zusatzwerkzeuge nur für sein Konto):
//   GET  /api/client/extras                      (Token) → {extras:false} | {extras:true, list:[{name, ver, sha, sig, size, t}]}
//   GET  /api/client/extras/get?name=X           (Token, nur Emder) → {name, ver, sha, sig, data}   data = base64 (zip)
//   PUT  /api/client/extras {name, ver, data, sig} (Token, nur Emder) Modul hochladen; ersetzt den alten Stand
// Der Code der Extras steckt NICHT in der öffentlichen exe. Er liegt nur hier und wird nur an Emders Konto ausgeliefert.
// Der Client prüft die Ed25519-Signatur (sig über die Bytes von data) mit dem eingebauten öffentlichen Schlüssel,
// bevor er ein Modul lädt. Der Server prüft nur, wer fragt; den privaten Schlüssel kennt er nicht.

import { cookies } from "../../../chat-api/cookie.js";
import { take, anon } from "../../../chat-api/limit.js";
import { tokenUser } from "../../../chat-api/token.js";
import { hasRoom } from "../../../chat-api/room.js";
import { tables } from "../../../chat-api/once.js";
import { readJson } from "../../../chat-api/people.js";
const COOKIE = "hfh_s";
const LINK_TTL = 10 * 60e3, MAX_COS = 4096, MAX_LOOKUP = 200, MAX_PROFILES = 6;
const CAP_PART = 900_000, CAP_MAX = 8_000_000, CAPS_KEEP = 10, CAPS_USER_MAX = 120_000_000;
const EXTRA_MAX = 8_000_000, COACH_MAX = 200_000, COACH_TEAMS = 12, COACH_CHANGES = 40;
// Wer Emder ist: sha256 der Hub-Konto-ID (wie /api/cap) oder Variable CLIENT_ADMINS (Konto-IDs, mit Komma getrennt)
const ADMIN_H = ["7f9e6da2a01dbb2eb6e7eca5e51286cf4d4e91d56a447221302d1d2f04c0d720"];
const REGIONS = new Set(["gl", "jp", "pgl", "pjp"]); // Garena Global, Garena JP, Private Server Global/JP

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS client_links (code TEXT PRIMARY KEY, sh TEXT NOT NULL, uid TEXT, created INTEGER)`,
  `CREATE TABLE IF NOT EXISTS client_link_strict (code TEXT PRIMARY KEY)`,
  `CREATE INDEX IF NOT EXISTS client_links_created ON client_links(created)`,
  `CREATE TABLE IF NOT EXISTS client_tokens (id INTEGER PRIMARY KEY AUTOINCREMENT, th TEXT UNIQUE NOT NULL, uid TEXT NOT NULL, created INTEGER, seen INTEGER, label TEXT)`,
  `CREATE INDEX IF NOT EXISTS client_tokens_uid ON client_tokens(uid)`,
  `CREATE TABLE IF NOT EXISTS client_profiles (region TEXT NOT NULL, game_uid TEXT NOT NULL, uid TEXT NOT NULL, name TEXT, cos TEXT, updated INTEGER, seen INTEGER, PRIMARY KEY (region, game_uid))`,
  `CREATE INDEX IF NOT EXISTS client_profiles_uid ON client_profiles(uid)`,
  `CREATE TABLE IF NOT EXISTS client_caps (id INTEGER PRIMARY KEY AUTOINCREMENT, uid TEXT NOT NULL, region TEXT, game_uid TEXT, instance TEXT, name TEXT, t INTEGER, size INTEGER, parts INTEGER)`,
  `CREATE INDEX IF NOT EXISTS client_caps_uid ON client_caps(uid, region, game_uid, t)`,
  `CREATE TABLE IF NOT EXISTS client_cap_parts (cap_id INTEGER NOT NULL, n INTEGER NOT NULL, data TEXT, PRIMARY KEY (cap_id, n))`,
  `CREATE TABLE IF NOT EXISTS client_coach (uid TEXT NOT NULL, region TEXT NOT NULL, game_uid TEXT NOT NULL, instance TEXT, t INTEGER, data TEXT, PRIMARY KEY (uid, region, game_uid))`,
  `CREATE TABLE IF NOT EXISTS client_extras (name TEXT PRIMARY KEY, ver TEXT, sha TEXT, sig TEXT, size INTEGER, parts INTEGER, t INTEGER)`,
  `CREATE TABLE IF NOT EXISTS client_extra_parts (name TEXT NOT NULL, n INTEGER NOT NULL, data TEXT, PRIMARY KEY (name, n))`
];
const ensureSchema = tables(SCHEMA);

const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), {
  status, headers: Object.assign({ "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }, headers)
});
const err = (msg, status = 400) => json({ error: msg }, status);
const loginOn = env => !!(env.ACCOUNTS_DB && env.DISCORD_CLIENT_ID && env.DISCORD_CLIENT_SECRET && env.ACCT_OFF !== "1");

function randomToken(n = 32) {
  const b = crypto.getRandomValues(new Uint8Array(n));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
async function sha256(s) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, "0")).join("");
}
// Kurzer Code zum Abtippen: ohne leicht verwechselbare Zeichen (0/O, 1/I/L)
function linkCode() {
  const A = "ABCDEFGHJKMNPQRSTUVWXYZ23456789", b = crypto.getRandomValues(new Uint8Array(8));
  const s = [...b].map(x => A[x % A.length]).join("");
  return s.slice(0, 4) + "-" + s.slice(4);
}
const sameOrigin = (req, url) => req.headers.get("origin") === url.origin;

// Hub-Sitzung (Cookie aus /api/acct)
async function cookieUser(req, env) {
  const tok = cookies(req)[COOKIE]; if (!tok || tok.length > 100) return null;
  const row = await env.ACCOUNTS_DB.prepare(
    `SELECT u.id, u.name, u.avatar, s.expires FROM sessions s JOIN users u ON u.id = s.uid WHERE s.th = ?`
  ).bind(await sha256(tok)).first();
  return row && row.expires >= Date.now() ? row : null;
}
const publicUser = u => ({ id: u.id, name: u.name, avatar: u.avatar });

// Kosmetik prüfen: flaches Objekt, kurze Schlüssel, einfache Werte, eine Ebene Unterobjekte (z. B. skins je Charakter)
function cleanValue(v) {
  if (typeof v === "boolean") return v;
  if (typeof v === "number") return Number.isFinite(v) ? v : undefined;
  if (typeof v === "string") return v.length <= 200 ? v : undefined;
  return undefined;
}
function cleanCos(cos) {
  if (!cos || typeof cos !== "object" || Array.isArray(cos)) return null;
  const out = {};
  for (const k of Object.keys(cos).slice(0, 40)) {
    if (!/^[a-z][a-z0-9_]{0,23}$/.test(k)) return null;
    const v = cos[k];
    if (v && typeof v === "object" && !Array.isArray(v)) {
      const sub = {};
      for (const sk of Object.keys(v).slice(0, 64)) {
        if (!/^[\w-]{1,24}$/.test(sk)) return null;
        const sv = cleanValue(v[sk]); if (sv === undefined) return null;
        sub[sk] = sv;
      }
      out[k] = sub;
    } else {
      const cv = cleanValue(v); if (cv === undefined) return null;
      out[k] = cv;
    }
  }
  if (out.name_color !== undefined && !/^#[0-9a-fA-F]{6}$/.test(String(out.name_color))) return null;
  const txt = JSON.stringify(out);
  return txt.length <= MAX_COS ? txt : null;
}
const validUid = u => typeof u === "string" && /^\d{1,20}$/.test(u);

// ---------- Anmelden des Clients ----------
// Bestätigungsschlüssel: aus dem gespeicherten Hash des Client-Geheimnisses abgeleitet (der Hash verlässt den Server nie)
async function approveKey(sh) { return (await sha256("approve:" + sh)).slice(0, 24); }
async function linkStart(req, env, url) {
  let body = {}; try { body = await readJson(req, 200); } catch (e) {}
  const strict = Number(body && body.v) >= 2;
  const db = env.ACCOUNTS_DB, now = Date.now(), old = now - LINK_TTL;
  // ohne Anmeldung, deshalb eine Grenze je Anschluss: der Client fragt nur beim Verbinden
  if (!await take(db, await anon(req, db, "link"), "link", 40, LINK_TTL)) return err("limit", 429);
  await db.batch([
    db.prepare(`DELETE FROM client_link_strict WHERE code IN (SELECT code FROM client_links WHERE created < ?)`).bind(old),
    db.prepare(`DELETE FROM client_links WHERE created < ?`).bind(old)
  ]);
  for (let i = 0; i < 5; i++) {
    const code = linkCode(), secret = randomToken(24), sh = await sha256(secret);
    const [r] = await db.batch([
      db.prepare(`INSERT OR IGNORE INTO client_links (code, sh, uid, created) VALUES (?, ?, NULL, ?)`).bind(code, sh, now),
      ...(strict ? [db.prepare(`INSERT OR IGNORE INTO client_link_strict (code) SELECT code FROM client_links WHERE code = ? AND sh = ?`).bind(code, sh)] : [])
    ]);
    if (!r.meta.changes) continue;
    return json({ code, secret, url: url.origin + "/client/link/?code=" + code + "&k=" + await approveKey(sh), expires_in: LINK_TTL / 1000 });
  }
  return err("busy", 503);
}
async function linkApprove(req, env, user) {
  let body; try { body = await readJson(req, 500); } catch (e) { return err("bad_json"); }
  const code = String(body.code || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (code.length !== 8) return err("bad_code");
  const full = code.slice(0, 4) + "-" + code.slice(4), k = String(body.k || "");
  const db = env.ACCOUNTS_DB;
  const row = await db.prepare(`SELECT l.sh, s.code AS strict FROM client_links l LEFT JOIN client_link_strict s ON s.code = l.code WHERE l.code = ? AND l.uid IS NULL AND l.created >= ?`)
    .bind(full, Date.now() - LINK_TTL).first();
  if (!row) return err("expired", 404);
  // k ist immer Pflicht: alle Clients (1.2.3 bis 1.2.6 geprüft) öffnen genau die url aus link/start, die k enthält.
  // Wer nur den sichtbaren Code kennt (z. B. aus einem Stream), kann ihn so nicht an sein eigenes Konto binden.
  if (k !== await approveKey(row.sh)) return err("key", 403);
  const r = await db.prepare(`UPDATE client_links SET uid = ? WHERE code = ? AND uid IS NULL AND created >= ?`)
    .bind(user.id, full, Date.now() - LINK_TTL).run();
  if (!r.meta || r.meta.changes !== 1) return err("expired", 404);
  return json({ ok: true });
}
async function linkPoll(req, env) {
  let body; try { body = await readJson(req, 500); } catch (e) { return err("bad_json"); }
  const code = String(body.code || ""), secret = String(body.secret || "");
  if (!/^[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code) || secret.length < 20 || secret.length > 60) return err("bad_code");
  const db = env.ACCOUNTS_DB, sh = await sha256(secret), now = Date.now(), old = now - LINK_TTL;
  const row = await db.prepare(`SELECT uid FROM client_links WHERE code = ? AND sh = ? AND created >= ?`).bind(code, sh, old).first();
  if (!row) return err("expired", 404);
  if (!row.uid) return json({ status: "pending" });
  const tok = randomToken(32), th = await sha256(tok), label = String(body.label || "HFH Client").slice(0, 60);
  // Token anlegen und Code verbrauchen in einem Zug: fragt der Client zweimal zugleich, wird trotzdem nur ein Gerät verbunden
  const [ins, , , who] = await db.batch([
    db.prepare(`INSERT INTO client_tokens (th, uid, created, seen, label) SELECT ?1, l.uid, ?2, ?2, ?3 FROM client_links l JOIN users u ON u.id = l.uid WHERE l.code = ?4 AND l.sh = ?5`).bind(th, now, label, code, sh),
    db.prepare(`DELETE FROM client_links WHERE code = ? AND sh = ?`).bind(code, sh),
    db.prepare(`DELETE FROM client_link_strict WHERE code = ?1 AND NOT EXISTS (SELECT 1 FROM client_links WHERE code = ?1)`).bind(code),
    db.prepare(`SELECT u.id, u.name, u.avatar FROM client_tokens t JOIN users u ON u.id = t.uid WHERE t.th = ?`).bind(th)
  ]);
  if (!ins.meta.changes) return err("expired", 404);
  return json({ status: "ok", token: tok, user: publicUser(who.results[0]) });
}

// ---------- Kosmetik ----------
async function me(env, user) {
  const rs = await env.ACCOUNTS_DB.prepare(`SELECT region, game_uid, name, cos, updated FROM client_profiles WHERE uid = ? ORDER BY updated DESC`).bind(user.id).all();
  return json({ user: publicUser(user), profiles: (rs.results || []).map(r => ({ region: r.region, game_uid: r.game_uid, name: r.name, cos: JSON.parse(r.cos || "{}"), updated: r.updated })) });
}
/** Gehört die Spieler-ID schon einem anderen Hub-Konto? NOT_TAKEN prüft dasselbe beim Speichern (?1 = Konto, ?2 = Region, ?3 = Spieler-ID). */
const NOT_TAKEN = `NOT EXISTS (SELECT 1 FROM client_profiles WHERE region = ?2 AND game_uid = ?3 AND uid != ?1)`;
const taken = (db, region, game_uid, uid) => db.prepare(`SELECT 1 AS x FROM client_profiles WHERE region = ? AND game_uid = ? AND uid != ?`).bind(region, game_uid, uid).first();
async function putProfile(req, env, user) {
  let body; try { body = await readJson(req, MAX_COS + 2000); } catch (e) { return err(e.message === "too_big" ? "too_big" : "bad_json", e.message === "too_big" ? 413 : 400); }
  const region = String(body.region || ""), game_uid = String(body.game_uid ?? "");
  if (!REGIONS.has(region)) return err("bad_region");
  if (!validUid(game_uid)) return err("bad_game_uid");
  const cos = cleanCos(body.cos); if (cos === null) return err("bad_cos");
  const name = String(body.name || "").slice(0, 40);
  const db = env.ACCOUNTS_DB, now = Date.now();
  // Eine Spieler-ID gehört dem Hub-Konto, das sie zuerst eingetragen hat (gegen Verkleiden als fremder Spieler), und je Hub-Konto gibt es
  // höchstens MAX_PROFILES. Beides prüft die Datenbank beim Speichern, damit es auch bei Anfragen zur selben Zeit stimmt.
  const r = await db.prepare(`INSERT INTO client_profiles (region, game_uid, uid, name, cos, updated, seen) SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?6
      WHERE EXISTS (SELECT 1 FROM client_profiles WHERE region = ?1 AND game_uid = ?2) OR (SELECT COUNT(*) FROM client_profiles WHERE uid = ?3) < ?7
    ON CONFLICT(region, game_uid) DO UPDATE SET name = excluded.name, cos = excluded.cos, updated = excluded.updated, seen = excluded.seen WHERE uid = excluded.uid`)
    .bind(region, game_uid, user.id, name, cos, now, MAX_PROFILES).run();
  if (!r.meta.changes) return err(await taken(db, region, game_uid, user.id) ? "taken" : "too_many_profiles", 409);
  return json({ ok: true, updated: now });
}
async function delProfile(env, user, url) {
  const region = url.searchParams.get("region") || "", game_uid = url.searchParams.get("game_uid") || "";
  if (!REGIONS.has(region) || !validUid(game_uid)) return err("bad_profile");
  await env.ACCOUNTS_DB.prepare(`DELETE FROM client_profiles WHERE region = ? AND game_uid = ? AND uid = ?`).bind(region, game_uid, user.id).run();
  return json({ ok: true });
}
async function lookup(req, env) {
  let body; try { body = await readJson(req, 10000); } catch (e) { return err("bad_json"); }
  const region = String(body.region || "");
  if (!REGIONS.has(region)) return err("bad_region");
  const uids = [...new Set((Array.isArray(body.uids) ? body.uids : []).map(String))].filter(validUid).slice(0, MAX_LOOKUP);
  const profiles = {};
  const rs = uids.length ? await env.ACCOUNTS_DB.prepare(`SELECT game_uid, name, cos, seen FROM client_profiles WHERE region = ? AND game_uid IN (SELECT value FROM json_each(?))`).bind(region, JSON.stringify(uids)).all() : { results: [] };
  for (const r of rs.results) profiles[r.game_uid] = { name: r.name, cos: JSON.parse(r.cos || "{}"), seen: r.seen, client: true };
  return json({ region, profiles }, 200, { "cache-control": "public, max-age=30" });
}

// ---------- Extras (nur Emder) ----------
async function isAdmin(env, user) {
  const extra = String(env.CLIENT_ADMINS || env.CAP_ADMINS || "").split(",").map(x => x.trim()).filter(Boolean);
  return extra.includes(user.id) || ADMIN_H.includes(await sha256(user.id));
}
const EXTRA_NAME = /^[a-z][a-z0-9_]{0,31}$/;
async function listExtras(env, user) {
  if (!(await isAdmin(env, user))) return json({ extras: false });
  const rs = await env.ACCOUNTS_DB.prepare(`SELECT name, ver, sha, sig, size, t FROM client_extras ORDER BY name`).all();
  return json({ extras: true, list: rs.results || [] });
}
async function getExtra(env, user, url) {
  if (!(await isAdmin(env, user))) return err("forbidden", 403);
  const name = url.searchParams.get("name") || "";
  if (!EXTRA_NAME.test(name)) return err("bad_name");
  const db = env.ACCOUNTS_DB;
  const row = await db.prepare(`SELECT name, ver, sha, sig, size, parts FROM client_extras WHERE name = ?`).bind(name).first();
  if (!row) return err("not_found", 404);
  const ps = await db.prepare(`SELECT data FROM client_extra_parts WHERE name = ? ORDER BY n`).bind(name).all();
  const data = (ps.results || []).map(r => r.data).join("");
  if (data.length !== row.size) return err("incomplete", 500);
  return json({ name: row.name, ver: row.ver, sha: row.sha, sig: row.sig, data });
}
async function putExtra(req, env, user) {
  if (!(await isAdmin(env, user))) return err("forbidden", 403);
  let body; try { body = await readJson(req, EXTRA_MAX + 4000); } catch (e) { return err(e.message === "too_big" ? "too_big" : "bad_json", e.message === "too_big" ? 413 : 400); }
  const name = String(body.name || ""), ver = String(body.ver || "").slice(0, 32), data = body.data, sig = String(body.sig || "");
  if (!EXTRA_NAME.test(name)) return err("bad_name");
  if (typeof data !== "string" || !data || data.length > EXTRA_MAX || !/^[A-Za-z0-9+/]+=*$/.test(data)) return err("bad_data");
  if (!/^[A-Za-z0-9+/]{86}==$/.test(sig)) return err("bad_sig"); // Ed25519 = 64 Bytes, base64
  let bytes; try { bytes = Uint8Array.from(atob(data), c => c.charCodeAt(0)); } catch (e) { return err("bad_data"); }
  const d = await crypto.subtle.digest("SHA-256", bytes);
  const sha = [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, "0")).join("");
  const db = env.ACCOUNTS_DB, parts = Math.ceil(data.length / CAP_PART), now = Date.now();
  const stmts = [db.prepare(`DELETE FROM client_extra_parts WHERE name = ?`).bind(name)];
  for (let i = 0; i < parts; i++) stmts.push(db.prepare(`INSERT INTO client_extra_parts (name, n, data) VALUES (?, ?, ?)`).bind(name, i, data.slice(i * CAP_PART, (i + 1) * CAP_PART)));
  stmts.push(db.prepare(`INSERT OR REPLACE INTO client_extras (name, ver, sha, sig, size, parts, t) VALUES (?, ?, ?, ?, ?, ?, ?)`).bind(name, ver, sha, sig, data.length, parts, now));
  await db.batch(stmts);
  return json({ ok: true, name, ver, sha, t: now });
}

// ---------- Konto-Mitschnitte je Instanz ----------
// Der Client lädt nach jedem Login im Spiel den Mitschnitt der Login-Pakete hoch ({hfhcap:1, t, msgs:{"0901":b64,…}}).
// Je Hub-Konto und Spieler-ID bleiben die letzten CAPS_KEEP, gespeichert in Stücken (D1: höchstens ~1 MB je Wert).
const cleanInstance = s => String(s || "").replace(/[^\w .\-]/g, "").slice(0, 40);
// App exports without a player ID get a separate device slot, never a Windows profile.
const inventoryKeys = new Set(["0901","1801","3C01","5501","2501","0407","0801","0F01","0B01","1D01","0408"]);
function mobileInventory(cap) {
  if (cap?.hfhcap !== 1 || !Number.isSafeInteger(cap.t) || cap.t <= 0 || !cap.msgs?.["0901"]) return false;
  return Object.entries(cap.msgs).every(([key, data]) =>
    inventoryKeys.has(key) && typeof data === "string" && data.length > 0 &&
    data.length % 4 === 0 && /^[A-Za-z0-9+/]+={0,2}$/.test(data));
}
async function putKonto(req, env, user, mobile = false) {
  let body; try { body = await readJson(req, CAP_MAX + 4000); } catch (e) { return err(e.message === "too_big" ? "too_big" : "bad_json", e.message === "too_big" ? 413 : 400); }
  if (mobile) {
    if (body?.account !== user.id || body.consent !== true) return err("account", 403);
    if (!mobileInventory(body.cap)) return err("bad_cap");
    body.instance = "Android";
    body.name = "";
  }
  const region = String(body.region || ""), game_uid = String(body.game_uid ?? "");
  if (!REGIONS.has(region)) return err("bad_region");
  if (!validUid(game_uid) && !(mobile && /^android-[a-f0-9]{12}$/.test(game_uid))) return err("bad_game_uid");
  const cap = body.cap;
  if (!cap || cap.hfhcap !== 1 || !cap.msgs || typeof cap.msgs !== "object") return err("bad_cap");
  for (const k of Object.keys(cap.msgs)) if (!/^[0-9a-fA-F]{4}$/.test(k) || typeof cap.msgs[k] !== "string") return err("bad_cap");
  const txt = JSON.stringify({ hfhcap: 1, t: +cap.t || Date.now(), src: "client", msgs: cap.msgs });
  if (txt.length > CAP_MAX) return err("too_big", 413);
  const db = env.ACCOUNTS_DB, now = Date.now();
  // A lost response followed by a retry should not consume another history slot.
  const prefix = '{"hfhcap":1,"t":' + cap.t + ',';
  const same = `SELECT c.id FROM client_caps c JOIN client_cap_parts p ON p.cap_id = c.id AND p.n = 0 WHERE c.uid = ?1 AND c.region = ?2 AND c.game_uid = ?3 AND c.instance = 'Android' AND substr(p.data, 1, length(?4)) = ?4`;
  const before = async () => { const r = mobile && await db.prepare(`SELECT id, t FROM client_caps WHERE id IN (${same}) ORDER BY id DESC LIMIT 1`).bind(user.id, region, game_uid, prefix).first(); return r ? json({ ok: true, id: r.id, t: r.t }) : null; };
  const had = await before(); if (had) return had;
  if (!await hasRoom(db, env, txt.length)) return err("full", 507);
  const parts = Math.ceil(txt.length / CAP_PART), old = `SELECT id FROM client_caps WHERE uid = ?1 AND region = ?2 AND game_uid = ?3 ORDER BY t DESC, id DESC LIMIT -1 OFFSET ${CAPS_KEEP}`;
  // Alles in einem Zug: gehört die Spieler-ID niemand anderem (gleiche Regel wie bei der Kosmetik) und reicht das Kontingent, dann Eintrag und
  // Stücke speichern und ältere Mitschnitte derselben Spieler-ID über CAPS_KEEP hinaus löschen
  const [ins] = await db.batch([
    db.prepare(`INSERT INTO client_caps (uid, region, game_uid, instance, name, t, size, parts) SELECT ?1, ?2, ?3, ?5, ?6, ?7, ?8, ?9
      WHERE ${NOT_TAKEN} AND (SELECT COALESCE(SUM(size), 0) FROM client_caps WHERE uid = ?1) + ?8 <= ?10 AND (?4 = '' OR NOT EXISTS (${same}))`)
      .bind(user.id, region, game_uid, mobile ? prefix : "", cleanInstance(body.instance), String(body.name || "").slice(0, 40), now, txt.length, parts, CAPS_USER_MAX),
    ...Array.from({ length: parts }, (_, i) => db.prepare(`INSERT INTO client_cap_parts (cap_id, n, data) SELECT id, ?, ? FROM client_caps WHERE uid = ? AND t = ? AND size = ? ORDER BY id DESC LIMIT 1 ON CONFLICT DO NOTHING`)
      .bind(i, txt.slice(i * CAP_PART, (i + 1) * CAP_PART), user.id, now, txt.length)),
    db.prepare(`DELETE FROM client_cap_parts WHERE cap_id IN (${old})`).bind(user.id, region, game_uid),
    db.prepare(`DELETE FROM client_caps WHERE id IN (${old})`).bind(user.id, region, game_uid)
  ]);
  if (!ins.meta.changes) return await taken(db, region, game_uid, user.id) ? err("taken", 409) : await before() || err("account_full", 413);
  return json({ ok: true, id: ins.meta.last_row_id, t: now });
}
async function listKonten(env, user) {
  const rs = await env.ACCOUNTS_DB.prepare(`SELECT id, region, game_uid, instance, name, t, size FROM client_caps WHERE uid = ? ORDER BY t DESC, id DESC LIMIT 300`).bind(user.id).all();
  return json({ caps: rs.results || [] });
}
async function getKonto(env, user, url) {
  const id = Math.floor(+url.searchParams.get("id") || 0);
  const db = env.ACCOUNTS_DB;
  const c = await db.prepare(`SELECT id, region, game_uid, instance, name, t, parts FROM client_caps WHERE id = ? AND uid = ?`).bind(id, user.id).first();
  if (!c) return err("not_found", 404);
  const ps = await db.prepare(`SELECT data FROM client_cap_parts WHERE cap_id = ? ORDER BY n`).bind(id).all();
  const cap = JSON.parse((ps.results || []).map(p => p.data).join(""));
  cap.meta = { id: c.id, region: c.region, game_uid: c.game_uid, instance: c.instance, name: c.name, t: c.t };
  return json(cap);
}
// Das eigene Spielkonto für den Desktop-Client (19.12.2026): am PC gibt es noch keinen Mitschnitt, aber ein anderer PC oder die
// Handy-App hat das Konto schon in den Hub gebracht. Nur lesen, nur das Hub-Konto, dem der Client-Token gehört.
//   ohne id → {caps: [neuester Mitschnitt je Spieler-ID], app: {t, name, own, roster} | null}; ?id=N → ein Mitschnitt wie getKonto
// app = „Mein Account“ des CC-Simulators aus dem Konto-Abgleich (/api/acct/sync), nur wenn es aus dem Spiel kam (own.game).
async function ownKonto(env, user, url) {
  if (url.searchParams.has("id")) return getKonto(env, user, url);
  const db = env.ACCOUNTS_DB, seen = new Set();
  const rs = await db.prepare(`SELECT id, region, game_uid, instance, name, t FROM client_caps WHERE uid = ? ORDER BY t DESC, id DESC LIMIT 300`).bind(user.id).all();
  const caps = (rs.results || []).filter(c => { const k = c.region + ":" + c.game_uid; if (seen.has(k)) return false; seen.add(k); return true; });
  const item = k => db.prepare(`SELECT json_extract(v, '$.mine.own') AS own, json_extract(v, '$.mine.roster') AS roster, json_extract(v, '$.list') AS list, json_extract(v, '$.cur') AS cur
    FROM items WHERE uid = ? AND k = ? AND v IS NOT NULL AND json_valid(v)`).bind(user.id, "hfh-cc-sim-v1:" + k).first().catch(() => null);   // ohne Abgleich gibt es die Tabelle evtl. nicht
  const p = await item("profiles"), own = p && p.own ? JSON.parse(p.own) : null;
  let app = null;
  if (own && own.game && Array.isArray(own.chars) && own.chars.length) {
    const a = await item("accounts"), hit = a && a.list ? JSON.parse(a.list).find(x => x && x.id === a.cur) : null;
    app = { t: +own.game || 0, name: String((hit && hit.name) || "").slice(0, 40), own, roster: p.roster ? JSON.parse(p.roster) : {} };
  }
  return json({ caps, app });
}
async function delKonto(req, env, user) {
  let body; try { body = await readJson(req, 200); } catch (e) { return err("bad_json"); }
  const db = env.ACCOUNTS_DB, id = Math.floor(+body.id || 0);
  await db.batch([
    db.prepare(`DELETE FROM client_cap_parts WHERE cap_id IN (SELECT id FROM client_caps WHERE id = ? AND uid = ?)`).bind(id, user.id),
    db.prepare(`DELETE FROM client_caps WHERE id = ? AND uid = ?`).bind(id, user.id)
  ]);
  return json({ ok: true });
}

// ---------- Team Coach (16.12.2026) ----------
// Der Client lädt nach jedem Coach-Lauf das Ergebnis hoch (Vorher/Nachher je Team, Änderungen mit Gewinn und ci95).
// Es bleibt nur das neueste je Spielkonto. Der Bot liest es über /api/bot/coach (nur nach /link, ohne Spieler-ID).
const MODES = new Set(["cc", "peak_att", "peak_def", "peak_att_lobby"]);
const OPPS = new Set(["quick", "power", "block", "receive"]);
const KINDS = new Set(["swap", "sub", "pot", "memory", "coach", "cheer", "lineup"]);
const SOURCES = new Set(["skill", "resonance", "bond", "memory", "tag", "morale"]);
const num = x => (typeof x === "number" && isFinite(x) ? x : null);
const ci = x => (Array.isArray(x) && x.length === 2 && x.every(v => typeof v === "number" && isFinite(v)) ? [x[0], x[1]] : null);
const cid = x => (Number.isInteger(x) && x >= 0 && x < 1e10 ? x : null);
const score = x => (x && typeof x === "object" && num(x.score) !== null ? { score: x.score, unit: x.unit === "winrate" ? "winrate" : "M" } : null);
// Nur bekannte Felder übernehmen (der Bot gibt die Texte an Discord weiter)
function cleanCoachTeam(t) {
  if (!t || typeof t !== "object" || !MODES.has(t.mode)) return null;
  const out = {
    n: Number.isInteger(t.n) && t.n >= 1 && t.n <= 20 ? t.n : null, name: String(t.name || "").slice(0, 40), mode: t.mode,
    opp: OPPS.has(t.opp) ? t.opp : null, before: score(t.before), after: score(t.after),
    matches: Number.isInteger(t.matches) && t.matches > 0 ? t.matches : null, ci95: ci(t.ci95), changes: []
  };
  if (!out.before || !out.after) return null;
  for (const c of (Array.isArray(t.changes) ? t.changes : []).slice(0, COACH_CHANGES)) {
    if (!c || !KINDS.has(c.kind)) continue;
    const slot = Number.isInteger(c.slot) && c.slot >= 1 && c.slot <= 6 ? c.slot : c.slot === "L" ? "L" : null;
    out.changes.push({ kind: c.kind, out: cid(c.out), in: cid(c.in), slot, rally: Number.isInteger(c.rally) && c.rally >= 0 && c.rally < 100 ? c.rally : null,
      gain_pct: num(c.gain_pct), ci95: ci(c.ci95), source: SOURCES.has(c.source) ? c.source : null, text: String(c.text || "").slice(0, 200) });
  }
  const la = t.lineup_after;
  if (la && typeof la === "object") {
    out.lineup_after = {
      court: (Array.isArray(la.court) ? la.court : []).slice(0, 6).map(cid), libero: cid(la.libero),
      bench: (Array.isArray(la.bench) ? la.bench : []).slice(0, 12).map(cid).filter(x => x !== null),
      subs: (Array.isArray(la.subs) ? la.subs : []).slice(0, 12).filter(s => s && cid(s.out) !== null && cid(s.in) !== null)
        .map(s => ({ out: s.out, in: s.in, after_rally: Number.isInteger(s.after_rally) && s.after_rally >= 0 && s.after_rally < 100 ? s.after_rally : 1, after_score: !!s.after_score }))
    };
  }
  return out;
}
async function putCoach(req, env, user) {
  let body; try { body = await readJson(req, COACH_MAX); } catch (e) { return err(e.message === "too_big" ? "too_big" : "bad_json", e.message === "too_big" ? 413 : 400); }
  if (body.v !== 1) return err("bad_version");
  const region = String(body.region || ""), game_uid = String(body.game_uid ?? "");
  if (!REGIONS.has(region)) return err("bad_region");
  if (!validUid(game_uid)) return err("bad_game_uid");
  if (!Array.isArray(body.teams) || !body.teams.length || body.teams.length > COACH_TEAMS) return err("bad_teams");
  const teams = body.teams.map(cleanCoachTeam);
  if (teams.some(t => !t)) return err("bad_teams");
  const db = env.ACCOUNTS_DB, now = Date.now();
  const t = Number.isInteger(body.t) && body.t > 0 && body.t <= now + 3600e3 ? body.t : now;
  const data = JSON.stringify({ v: 1, t, engine: String(body.engine || "").slice(0, 30), teams });
  const r = await db.prepare(`INSERT INTO client_coach (uid, region, game_uid, instance, t, data) SELECT ?1, ?2, ?3, ?4, ?5, ?6 WHERE ${NOT_TAKEN}
    ON CONFLICT(uid, region, game_uid) DO UPDATE SET instance = excluded.instance, t = excluded.t, data = excluded.data`)
    .bind(user.id, region, game_uid, cleanInstance(body.instance), t, data).run();
  return r.meta.changes ? json({ ok: true, t }) : err("taken", 409);
}
async function delCoach(env, user, url) {
  const region = url.searchParams.get("region") || "", game_uid = url.searchParams.get("game_uid") || "";
  if (!REGIONS.has(region) || !validUid(game_uid)) return err("bad_account");
  await env.ACCOUNTS_DB.prepare(`DELETE FROM client_coach WHERE uid = ? AND region = ? AND game_uid = ?`).bind(user.id, region, game_uid).run();
  return json({ ok: true });
}

// ---------- Verbundene Clients im Hub ----------
async function devices(env, user) {
  const rs = await env.ACCOUNTS_DB.prepare(`SELECT id, created, seen, label FROM client_tokens WHERE uid = ? ORDER BY seen DESC`).bind(user.id).all();
  return json({ devices: rs.results || [] });
}
async function revoke(req, env, user) {
  let body; try { body = await readJson(req, 200); } catch (e) { return err("bad_json"); }
  await env.ACCOUNTS_DB.prepare(`DELETE FROM client_tokens WHERE id = ? AND uid = ?`).bind(Math.floor(+body.id || 0), user.id).run();
  return json({ ok: true });
}

export async function onRequest(ctx) {
  const { request: req, env } = ctx, url = new URL(req.url);
  const path = url.pathname.replace(/^\/api\/client\/?/, "").replace(/\/+$/, "");
  const m = req.method;
  if (!env.ACCOUNTS_DB) return path === "status" ? json({ on: false, login: false }) : err("off", 503);
  try {
    await ensureSchema(env.ACCOUNTS_DB);
    if (path === "status" && m === "GET") return json({ on: true, login: loginOn(env) });
    if (path === "lookup" && m === "POST") return await lookup(req, env);
    if (!loginOn(env)) return err("login_off", 503);

    // Vom Desktop-Client (kein Browser → kein Origin-Schutz nötig, dafür Geheimnis bzw. Token)
    if (path === "link/start" && m === "POST") return await linkStart(req, env, url);
    if (path === "link/poll" && m === "POST") return await linkPoll(req, env);
    if (path === "konto" && m === "PUT") {
      const user = await tokenUser(req, env.ACCOUNTS_DB);
      return user ? await putKonto(req, env, user) : err("token", 401);
    }
    if (path === "konto/own" && m === "GET") {
      const user = await tokenUser(req, env.ACCOUNTS_DB);
      return user ? await ownKonto(env, user, url) : err("token", 401);
    }
    if (path === "coach" && (m === "PUT" || m === "DELETE")) {
      const user = await tokenUser(req, env.ACCOUNTS_DB);
      if (!user) return err("token", 401);
      return m === "PUT" ? await putCoach(req, env, user) : await delCoach(env, user, url);
    }
    if (path === "extras" || path === "extras/get") {
      const user = await tokenUser(req, env.ACCOUNTS_DB);
      if (!user) return err("token", 401);
      if (path === "extras" && m === "GET") return await listExtras(env, user);
      if (path === "extras" && m === "PUT") return await putExtra(req, env, user);
      if (path === "extras/get" && m === "GET") return await getExtra(env, user, url);
      return err("not_found", 404);
    }
    if (path === "me" || path === "profile" || path === "logout") {
      const user = await tokenUser(req, env.ACCOUNTS_DB);
      if (!user) return err("token", 401);
      if (path === "me" && m === "GET") return await me(env, user);
      if (path === "profile" && m === "PUT") return await putProfile(req, env, user);
      if (path === "profile" && m === "DELETE") return await delProfile(env, user, url);
      if (path === "logout" && m === "POST") { await env.ACCOUNTS_DB.prepare(`DELETE FROM client_tokens WHERE id = ?`).bind(user.tid).run(); return json({ ok: true }); }
      return err("not_found", 404);
    }

    // Aus dem Hub im Browser (Cookie, nur von dieser Seite)
    if (m !== "GET" && !sameOrigin(req, url)) return err("origin", 403);
    const user = await cookieUser(req, env);
    if (!user) return err("login", 401);
    if (path === "link/approve" && m === "POST") return await linkApprove(req, env, user);
    if (path === "devices" && m === "GET") return await devices(env, user);
    if (path === "devices/revoke" && m === "POST") return await revoke(req, env, user);
    if (path === "konten" && m === "GET") return await listKonten(env, user);
    if (path === "konto" && m === "GET") return await getKonto(env, user, url);
    if (path === "konto/mobile" && m === "POST") return await putKonto(req, env, user, true);
    if (path === "konto/delete" && m === "POST") return await delKonto(req, env, user);
    return err("not_found", 404);
  } catch (e) {
    return err("server", 500);
  }
}
