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
// Endpunkte (bei sync steht hier nur das Nötigste, alles Weitere unter „Abgleich“):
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
// Jede davon darf uid=… nennen, das Konto, das die Seite gerade zeigt. Hat sich in einem anderen Tab inzwischen jemand anders angemeldet, passiert
// nichts und es kommt 409 other_account.

import { cookies } from "../../../chat-api/cookie.js";
import { discordBase } from "../../../chat-api/bot.js";
import { take, anon } from "../../../chat-api/limit.js";
import { cleanName } from "../../../chat-api/people.js";
import { readJson, badBody } from "../../../chat-api/body.js";
import { once, addColumns } from "../../../chat-api/once.js";
import { isFull } from "../../../chat-api/quota.js";
const COOKIE = "hfh_s", STATE_COOKIE = "hfh_os";
const SESSION_DAYS = 180;
const MAX_KEY = 160, MAX_VALUE = 1_000_000, MAX_TOTAL = 10_000_000, MAX_ITEMS = 200, MAX_BACKUPS = 10, MAX_KEPT = 20_000_000, MAX_AUTO = 5, MAX_AUTO_KEPT = 5_000_000, ROWS_PER_STMT = 32;
const MAX_ROW = 1_900_000;   // D1 nimmt höchstens 2 MB je Zeile
const BODY = [MAX_TOTAL + 200_000, 3 * MAX_TOTAL];   // so viele Zeichen und Bytes hat eine Sendung höchstens

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, name TEXT, avatar TEXT, created INTEGER, seen INTEGER, rev INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS sessions (th TEXT PRIMARY KEY, uid TEXT NOT NULL, created INTEGER, expires INTEGER)`,
  `CREATE INDEX IF NOT EXISTS sessions_uid ON sessions(uid)`,
  `CREATE TABLE IF NOT EXISTS items (uid TEXT NOT NULL, k TEXT NOT NULL, v TEXT, rev INTEGER NOT NULL, t INTEGER, PRIMARY KEY (uid, k))`,
  `CREATE INDEX IF NOT EXISTS items_rev ON items(uid, rev)`,
  `CREATE TABLE IF NOT EXISTS backups (id INTEGER PRIMARY KEY AUTOINCREMENT, uid TEXT NOT NULL, t INTEGER, label TEXT, size INTEGER, data TEXT)`,
  `CREATE INDEX IF NOT EXISTS backups_uid ON backups(uid)`
];
const ensureSchema = once(async db => {
  await db.batch(SCHEMA.map(s => db.prepare(s)));
  await addColumns(db, { users: { sync: "TEXT" } });   // kam später dazu, siehe „Abgleich“
});
// Am Tageslimit der Datenbank geht es ohne das, was nur nebenbei geschrieben wird
const unlessFull = e => { if (!isFull(e)) throw e; };

const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), {
  status, headers: Object.assign({ "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }, headers)
});
const err = (msg, status = 400) => json({ error: msg }, status);
const elsewhere = (user, uid) => uid && uid !== user.id ? err("other_account", 409) : null;   // in einem anderen Tab hat sich jemand anders angemeldet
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
// Rücksprung nach dem Login: nur eine Adresse auf dieser Seite, nie eine fremde. Das sind die Ansichten des Hubs (#…), die Seiten unter /client/
// (/client/link/ mit seinem Code XXXX-XXXX), /stats/ und /status/. tools/acct/anmeldung-test.mjs prüft jeden Verweis, den es im Hub gibt.
const BACK = /^(#[\w\/\-.]{0,120}|\/client\/link\/\?code=[A-Z0-9]{4}-[A-Z0-9]{4}|\/client\/[a-z]{1,20}\/|\/(stats|status)\/)$/;
const safeBack = b => typeof b === "string" && BACK.test(b) ? b : "";

async function currentUser(req, env) {
  const tok = cookies(req)[COOKIE]; if (!tok || tok.length > 100) return null;
  const th = await sha256(tok), now = Date.now();
  const row = await env.ACCOUNTS_DB.prepare(
    `SELECT u.id, u.name, u.avatar, u.rev, u.created, u.sync, s.expires FROM sessions s JOIN users u ON u.id = s.uid WHERE s.th = ?`
  ).bind(th).first();
  if (!row || row.expires < now) return null;
  // Sitzung verlängert sich bei Benutzung (höchstens einmal am Tag schreiben)
  if (row.expires - now < (SESSION_DAYS - 1) * 864e5) {
    await env.ACCOUNTS_DB.batch([
      env.ACCOUNTS_DB.prepare(`UPDATE sessions SET expires = ? WHERE th = ?`).bind(now + SESSION_DAYS * 864e5, th),
      env.ACCOUNTS_DB.prepare(`UPDATE users SET seen = ? WHERE id = ?`).bind(now, row.id)
    ]).catch(unlessFull);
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

// ---------- Login mit Discord ----------
// Hat es nicht geklappt, geht es zurück in den Hub. Dort nennt das Konto-Fenster den Grund (err in hub/account.js).
const toHub = (url, why) => new Response(null, { status: 302, headers: { location: url.origin + "/#account?login=" + why, "set-cookie": setCookie(STATE_COOKIE, "", 0, isSecure(url)), "cache-control": "no-store" } });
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
  const fail = why => toHub(url, why);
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
// Am Tageslimit gibt wenigstens dieser Browser seine Anmeldung ab: An einem fremden Rechner soll niemand bis zum nächsten Tag angemeldet bleiben müssen.
// Er behält nur "-" und die Prüfsumme. Damit kommt niemand hinein, aber beim nächsten Besuch (me) endet die Sitzung auch in der Datenbank.
// Eine echte Anmeldung kann auch mit "-" beginnen, ist aber kürzer
const leftover = req => (/^-([0-9a-f]{64})$/.exec(cookies(req)[COOKIE]) || [])[1];
async function logout(req, env, url) {
  const tok = cookies(req)[COOKIE], th = leftover(req) || (tok && await sha256(tok)); let done = true;
  if (th) await env.ACCOUNTS_DB.prepare(`DELETE FROM sessions WHERE th = ?`).bind(th).run().catch(e => { unlessFull(e); done = false; });
  return json({ ok: true }, 200, { "set-cookie": done ? setCookie(COOKIE, "", 0, isSecure(url)) : setCookie(COOKIE, "-" + th, SESSION_DAYS * 86400, isSecure(url)) });
}

// ---------- Abgleich ----------
// Der Stand eines Kontos (users.rev) steigt mit jeder Sendung, jeder Eintrag trägt den Stand, mit dem er kam. Stand und Einträge werden immer in
// einem db.batch() gelesen und geschrieben, so passen sie zusammen, egal wer gleichzeitig hochlädt.
//
// Ein Gerät schickt mit, bis zu welchem Stand es alles kennt (since), wer es ist (dev) und die laufende Nummer der Sendung (n). Hat inzwischen
// ein anderes Gerät einen der Schlüssel geändert, wird von der Sendung nichts geschrieben; das Neuere kommt zurück, das Gerät führt zusammen und
// schickt noch einmal. Sonst wird alles geschrieben. Beide Male kommt mit, was seit since sonst neu ist.
//   GET  sync?since=N&dev=…&uid=…[&also=["k"]]   → {rev, since, now, items:[{k,v,rev,t}], got, at, old}   also = diese Schlüssel auf jeden Fall
//   POST sync {items:[{k,v,age}], since, dev, n, uid, done:{k:Stand}} → {ok, …wie GET}   ok false = nichts geschrieben; age = so lange ist die Änderung her
// hub/account.js bis zum 23.12.2026 schickt kein since: diese Fassungen schreiben und bekommen Antwort wie früher.
//
// users.sync (JSON, dieselbe Zeile wie rev, kostet also nichts extra):
//   m Marke der letzten angenommenen Sendung: nur wer sie trägt, schreibt seine Einträge
//   d {Gerät: [n, Stand]}  letzte angenommene Sendung je Gerät (got, at). Kam eine Antwort nie an, sieht das Gerät daran, ob die Sendung gezählt hat
//   s {Sitzung: [Stand, vorheriger Stand, Zeit]}  was ein Gerät ohne since zuletzt geholt hat
//   o {Schlüssel: [Stände]}  diese Stände des Eintrags hat ein Gerät ohne since überschrieben, bevor es sie geholt hatte (old). Wer einen davon hat,
//     arbeitet ihn wieder ein und nennt ihn in done
const DEV = /^[a-z0-9]{6,16}$/i, MANY = 20, INSIST = 10e3;
const parse = s => { try { return JSON.parse(s) || {}; } catch (e) { return {}; } }, pick = (o, k) => o && Object.hasOwn(o, k) ? o[k] : null;   // k kommt vom Gerät, und „constructor“ hat jedes Objekt
const list = x => JSON.stringify((Array.isArray(x) ? x : []).filter(k => typeof k === "string" && k && k.length <= MAX_KEY).slice(0, MAX_ITEMS));
// Von Geräten, die lange nicht da waren, reicht es, die letzten zu kennen: null nimmt json_patch() heraus
const older = o => Object.fromEntries(Object.keys(o || {}).slice(0, -MANY).map(k => [k, null]));
const NEWER = `SELECT k, v, rev, t FROM items WHERE uid = ?1 AND (rev > ?2 OR k IN (SELECT value FROM json_each(?3))) AND (v IS NOT NULL OR ?2 > 0)
  AND rev <= (SELECT CASE WHEN json_extract(sync, '$.m') = ?4 THEN rev - 1 ELSE rev END FROM users WHERE id = ?1) ORDER BY rev`;
const STATE = `SELECT rev, sync FROM users WHERE id = ?`;
const answer = (since, now, dev, state, items, more) => {
  const s = parse(state.sync);
  const [got = 0, at = 0] = pick(s.d, dev) || [];
  return Object.assign({ rev: state.rev, since, now, items }, dev && { got, at }, dev && s.o && Object.keys(s.o).length && { old: s.o }, more);
};

async function pull(env, user, url) {
  const q = url.searchParams, db = env.ACCOUNTS_DB, now = Date.now(), since = Math.max(0, Math.floor(+q.get("since") || 0));
  const dev = DEV.test(q.get("dev") || "") ? q.get("dev") : "", also = list(q.get("also") ? parse(q.get("also")) : []);
  let state = user, items = [];
  // Nichts Neues (der Normalfall jeder offenen Seite): der Stand kam schon mit der Sitzung, keine weitere Abfrage
  if (since !== user.rev || also !== "[]") {
    const [a, b] = await db.batch([db.prepare(NEWER).bind(user.id, since, also, ""), db.prepare(STATE).bind(user.id)]);
    if (!b.results[0]) return err("login", 401);
    items = a.results; state = b.results[0];
  }
  if (!dev) {
    const s = parse(state.sync).s || {}, me = user.th.slice(0, 12);
    if (!s[me] || s[me][0] !== state.rev) await db.prepare(`UPDATE users SET sync = json_patch(COALESCE(sync, '{}'), ?) WHERE id = ?`).bind(JSON.stringify({ s: { ...older(s), [me]: [state.rev, since, now] } }), user.id).run();
  }
  return json(answer(since, now, dev, state, items));
}

async function push(req, env, user) {
  let body; try { body = await readJson(req, ...BODY); } catch (e) { return badBody(e); }
  const items = Array.isArray(body.items) ? body.items : null;
  if (!items || items.length > MAX_ITEMS) return err("bad_items");
  for (const it of items) {
    if (!it || typeof it.k !== "string" || !it.k || it.k.length > MAX_KEY) return err("bad_key");
    if (it.v !== null && typeof it.v !== "string") return err("bad_value");
    if (it.v && (it.v.length > MAX_VALUE || it.v.length > MAX_ROW / 3 && new TextEncoder().encode(it.v).length > MAX_ROW)) return json({ error: "value_too_big", k: it.k }, 413);
  }
  const no = elsewhere(user, body.uid); if (no) return no;
  const db = env.ACCOUNTS_DB, uid = user.id, now = Date.now(), mark = randomToken(9);
  const fresh = Number.isSafeInteger(body.since) && body.since >= 0 && DEV.test(body.dev || "") && Number.isSafeInteger(body.n), since = fresh ? body.since : 0;
  if (!items.length && !fresh) return json({ rev: user.rev, prev: user.rev });
  // Gesamtgröße prüfen: was bleibt + was neu kommt (D1 erlaubt höchstens 100 Parameter je Abfrage → in JS rechnen)
  if (items.some(i => i.v)) {
    const own = new Set(items.map(i => i.k)), sizes = await db.prepare(`SELECT k, LENGTH(v) AS l FROM items WHERE uid = ? AND v IS NOT NULL`).bind(uid).all();
    const over = (sizes.results || []).reduce((s, r) => s + (own.has(r.k) ? 0 : (r.l || 0)), 0) + items.reduce((s, i) => s + (i.v ? i.v.length : 0), 0) - MAX_TOTAL;
    if (over > 0) return json({ error: "account_full", over }, 413);
  }
  const note = parse(user.sync), stmts = [];
  if (fresh) {
    const done = body.done && typeof body.done === "object" ? parse(list(Object.keys(body.done))) : [], o = {};   // das hat das Gerät wieder eingearbeitet
    const tied = Array.isArray(body.with) ? parse(list(body.with)) : [];   // gehört zu einem der Einträge: Gibt es davon Neueres, passt die Sendung nicht
    for (const k of done) { const rest = (pick(note.o, k) || []).filter(r => r !== body.done[k]); o[k] = rest.length ? rest : null; }
    const patch = { m: mark, d: older(note.d), o }, me = user.th.slice(0, 12); if (note.s && note.s[me]) patch.s = { [me]: null };
    stmts.push(db.prepare(`UPDATE users SET rev = rev + 1, seen = ?1, sync = json_set(json_patch(COALESCE(sync, '{}'), ?2), ?5, json_array(CAST(?6 AS INTEGER), rev + 1))
      WHERE id = ?3 AND rev >= ?4 AND COALESCE(json_extract(sync, ?5 || '[0]'), 0) < ?6
        AND NOT EXISTS (SELECT 1 FROM items WHERE uid = ?3 AND rev > ?4 AND k IN (SELECT value FROM json_each(?7)))`).bind(now, JSON.stringify(patch), uid, since, `$.d."${body.dev}"`, body.n, JSON.stringify(items.map(i => i.k).concat(done, tied))));
  } else {
    // Was kennt dieses Gerät? Was es zuletzt geholt hat. Lädt es gleich danach denselben Schlüssel hoch, hat es das Geholte nicht übernommen,
    // weil es selbst etwas geändert hatte: dann zählt der Stand davor.
    const s = (note.s || {})[user.th.slice(0, 12)], knows = s ? now - s[2] < INSIST ? Math.min(s[0], s[1]) : s[0] : Number.MAX_SAFE_INTEGER;
    stmts.push(db.prepare(`UPDATE users SET rev = rev + 1, seen = ?1, sync = json_patch(COALESCE(sync, '{}'), json_object('m', ?2,
        's', CASE WHEN ?3 IS NULL THEN json('{}') ELSE json_object(?3, json_array(CASE WHEN rev = ?4 THEN rev + 1 ELSE ?4 END, ?5, ?6)) END,
        'o', json((SELECT json_group_object(i.k, json_insert(CASE WHEN json_array_length(e.value) > 7 THEN json_remove(e.value, '$[0]') ELSE COALESCE(e.value, '[]') END, '$[#]', i.rev))
          FROM items i LEFT JOIN json_each(COALESCE(users.sync, '{}'), '$.o') e ON e.key = i.k WHERE i.uid = ?7 AND i.rev > ?8 AND i.k IN (SELECT value FROM json_each(?9))))))
      WHERE id = ?7`).bind(now, mark, s ? user.th.slice(0, 12) : null, s ? s[0] : 0, s ? s[1] : 0, s ? s[2] : 0, uid, knows, JSON.stringify(items.map(i => i.k))));
  }
  // mehrere Zeilen je Anweisung (höchstens 100 Parameter je Abfrage); geschrieben wird nur, wenn die Sendung angenommen ist (Marke). Die Zeit
  // eines Eintrags ist die der Änderung: das Gerät sagt, wie lange sie her ist, seine Uhr darf falsch gehen.
  const ago = i => now - Math.min(Math.max(0, Math.floor(+i.age) || 0), 366 * 864e5);
  for (let i = 0; i < items.length; i += ROWS_PER_STMT) {
    const part = items.slice(i, i + ROWS_PER_STMT);
    stmts.push(db.prepare(`INSERT INTO items (uid, k, v, rev, t)
      SELECT u.id, x.column1, x.column2, u.rev, x.column3 FROM users u, (VALUES ${part.map((_, j) => `(?${3 * j + 3}, ?${3 * j + 4}, ?${3 * j + 5})`).join(", ")}) x
      WHERE u.id = ?1 AND json_extract(u.sync, '$.m') = ?2
      ON CONFLICT(uid, k) DO UPDATE SET v = excluded.v, rev = excluded.rev, t = excluded.t WHERE items.v IS NOT excluded.v`).bind(uid, mark, ...part.flatMap(x => [x.k, x.v, ago(x)])));
  }
  if (fresh) stmts.push(db.prepare(NEWER).bind(uid, since, "[]", mark));
  stmts.push(db.prepare(STATE).bind(uid));
  const out = await db.batch(stmts), state = out[out.length - 1].results[0];
  if (!state) return err("login", 401);
  return json(fresh ? answer(since, now, body.dev, state, out[out.length - 2].results, { ok: parse(state.sync).m === mark }) : { rev: state.rev, prev: state.rev - 1 });
}
async function exportAll(env, user) {
  const db = env.ACCOUNTS_DB;
  const rs = await db.prepare(`SELECT k, v, t FROM items WHERE uid = ? AND v IS NOT NULL ORDER BY k`).bind(user.id).all();
  const bs = await db.prepare(BACKUPS + ` ORDER BY t`).bind(user.id).all();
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
// Eine Zeile in D1 fasst 2 MB, der Text einer großen Sicherung ist darum auf mehrere verteilt. Zusammen gehören die Zeilen mit derselben Zeit t: Jede
// Sicherung bekommt eine eigene, auch wenn zwei im selben Moment kommen. id ist die der ersten Zeile.
// Es bleiben die 10 neuesten, zusammen höchstens 20 MB. Was der Abgleich von selbst sichert (Name beginnt mit ⇄), belegt davon höchstens 5 Plätze und
// 5 MB, damit es die Sicherungen vom ersten Login oder vom Zurückholen nicht verdrängt. Die neueste bleibt immer. Ablegen und Aufräumen gehen in einem Zug.
const trim = (only, most, size) => `DELETE FROM backups WHERE uid = ?1 ${only} AND t NOT IN (SELECT t FROM (
  SELECT t, ROW_NUMBER() OVER (ORDER BY t DESC) AS n, SUM(SUM(size)) OVER (ORDER BY t DESC) AS kept FROM backups WHERE uid = ?1 ${only} GROUP BY t) WHERE n = 1 OR n <= ${most} AND kept <= ${size})`;
const BACKUPS = `SELECT MIN(id) AS id, t, label, SUM(size) AS size FROM backups WHERE uid = ? GROUP BY t`;
async function listBackups(env, user) {
  const bs = await env.ACCOUNTS_DB.prepare(BACKUPS + ` ORDER BY t DESC`).bind(user.id).all();
  return json({ backups: bs.results || [] });
}
async function addBackup(req, env, user) {
  let body; try { body = await readJson(req, ...BODY); } catch (e) { return badBody(e); }
  const data = body.data;
  if (!data || typeof data !== "object" || Array.isArray(data)) return err("bad_data");
  const no = elsewhere(user, body.uid); if (no) return no;
  for (const k in data) if (typeof data[k] !== "string" || k.length > MAX_KEY) return err("bad_data");
  const txt = JSON.stringify(data), wide = /[^\0-\x7f]/.test(txt), most = wide ? Math.floor(MAX_ROW / 3) : MAX_ROW, parts = [];   // ein Zeichen belegt bis zu 3 Bytes
  if (txt.length > MAX_TOTAL) return err("too_big", 413);
  for (let i = 0, e; i < txt.length; i = e) { e = i + most; if (/[\udc00-\udfff]/.test(txt.charAt(e))) e--; parts.push(txt.slice(i, e)); }   // kein Zeichen aus zwei Hälften zerschneiden
  const label = String(body.label || "").slice(0, 120), db = env.ACCOUNTS_DB, now = Date.now(), uid = user.id;
  const rows = parts.map((part, i) => db.prepare(`INSERT INTO backups (uid, t, label, size, data)
    SELECT ?1, MAX(?2, COALESCE(MAX(t), 0) + ${i ? 0 : 1}), ?3, ?4, ?5 FROM backups WHERE uid = ?1 RETURNING id`).bind(uid, now, label, wide ? new TextEncoder().encode(part).length : part.length, part));
  const out = await db.batch([...rows, db.prepare(trim("AND label LIKE '⇄%'", MAX_AUTO, MAX_AUTO_KEPT)).bind(uid), db.prepare(trim("", MAX_BACKUPS, MAX_KEPT)).bind(uid)]);
  return json({ id: out[0].results[0].id });
}
async function getBackup(env, user, url) {
  const id = Math.floor(+url.searchParams.get("id") || 0);
  const rows = (await env.ACCOUNTS_DB.prepare(`SELECT id, t, label, data FROM backups WHERE uid = ?1 AND t = (SELECT t FROM backups WHERE uid = ?1 AND id = ?2) ORDER BY id`).bind(user.id, id).all()).results || [];
  if (!rows.length) return err("not_found", 404);
  const head = JSON.stringify({ id: rows[0].id, t: rows[0].t, label: rows[0].label });
  return new Response(head.slice(0, -1) + ',"data":' + rows.map(r => r.data).join("") + "}", { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });   // liegt schon als JSON da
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
  let body; try { body = await readJson(req, 1000); } catch (e) { return badBody(e); }
  if (body.confirm !== "DELETE") return err("confirm");
  const no = elsewhere(user, body.uid); if (no) return no;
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

const pathOf = url => url.pathname.replace(/^\/api\/acct\/?/, "").replace(/\/+$/, "");
async function route(ctx) {
  const { request: req, env } = ctx, url = new URL(req.url), path = pathOf(url), m = req.method;
  if (!enabled(env)) {
    if (path === "me") return json({ on: false, user: null, ...(env.ACCT_OFF === "1" ? { off: true } : {}) });   // off = mit Absicht: dann schlägt der Alarm nicht an
    if (path === "login" || path === "callback") return toHub(url, "off");
    return err("off", 503);
  }
  await ensureSchema(env.ACCOUNTS_DB);
  if (path === "login" && m === "GET") return login(req, env, url);
  if (path === "callback" && m === "GET") return callback(req, env, url);
  if (m !== "GET" && m !== "HEAD" && !sameOrigin(req, url)) return err("origin", 403);
  if (path === "logout" && m === "POST") return logout(req, env, url);
  if (path === "me" && m === "GET" && leftover(req)) { const { headers } = await logout(req, env, url); return json({ on: true, user: null }, 200, { "set-cookie": headers.get("set-cookie") }); }
  const user = await currentUser(req, env);
  if (path === "me" && m === "GET") return json({ on: true, user: user ? Object.assign(publicUser(user), { rev: user.rev }) : null });
  if (!user) return err("login", 401);
  const no = elsewhere(user, url.searchParams.get("uid")); if (no) return no;
  if (path === "sync" && m === "GET") return pull(env, user, url);
  if (path === "sync" && m === "POST") return push(req, env, user);
  if (path === "export" && m === "GET") return exportAll(env, user);
  if (path === "backups" && m === "GET") return listBackups(env, user);
  if (path === "backups" && m === "POST") return addBackup(req, env, user);
  if (path === "backup" && m === "GET") return getBackup(env, user, url);
  if (path === "delete" && m === "POST") return deleteAccount(req, env, url, user);
  return err("not_found", 404);
}
// Klappt irgendwo etwas nicht, ist auch das eine Antwort: Die Seite sieht 500 und versucht es später noch einmal. Beim Anmelden steht ein Mensch
// davor, der soll kein JSON sehen: Er kommt zurück in den Hub. Für die Statusseite ist auch das ein Fehler (data.failed, siehe _middleware.js).
// Am Tageslimit der Datenbank ist es keiner, und das Fenster sagt, ab wann es wieder geht.
export const onRequest = ctx => route(ctx).catch(e => {
  const url = new URL(ctx.request.url); if (!["login", "callback"].includes(pathOf(url))) return err("server", 500);
  if (isFull(e)) return toHub(url, "limit");
  if (ctx.data) ctx.data.failed = true; return toHub(url, "db");
});
