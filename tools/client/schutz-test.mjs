// Test für die gemeinsamen Schutz-Bausteine der Dienste: Client-Token (chat-api/token.js), Bot-Prüfung (chat-api/bot.js), Platz in der
// Datenbank (chat-api/room.js) und die Grenzen beim Anmelden, Verbinden, Zählen und Melden. Ohne Netz: D1 als node:sqlite, Discord als
// Ersatz für fetch.  Aufruf: node tools/client/schutz-test.mjs
import { gzipSync } from "node:zlib";
import { fakeD1, sha256 } from "./d1.mjs";
import { tokenUser, tokenUid, fromHere } from "../../chat-api/token.js";
import { hasRoom, dbMax } from "../../chat-api/room.js";
import { claude } from "../../chat-api/claude.js";
import { onRequest as acct } from "../../functions/api/acct/[[path]].js";
import { onRequest as client } from "../../functions/api/client/[[path]].js";
import { onRequest as simdata } from "../../functions/api/client/simdata.js";
import { onRequest as feedback } from "../../functions/api/client/feedback.js";
import { onRequest as review } from "../../functions/api/client/review.js";
import { onRequest as people } from "../../functions/api/client/people.js";
import { onRequest as cap } from "../../functions/api/cap/[[path]].js";
import { onRequest as share } from "../../functions/api/share/[[path]].js";
import { onRequest as com } from "../../functions/api/com/[[path]].js";
import { onRequest as stats } from "../../functions/api/stats/[[path]].js";
import { onRequest as video } from "../../functions/wiki/vid/[[path]].js";

let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
const { db, raw, fail } = fakeD1({ slow: false });
const env = { ACCOUNTS_DB: db, DISCORD_CLIENT_ID: "42", DISCORD_CLIENT_SECRET: "x", CLIENT_ADMINS: "dBOSS", COM_ADMINS: "dBOSS", STATS_ADMINS: "dBOSS", ANTHROPIC_API_KEY: "test",
  ASSETS: { fetch: async () => Response.json({ items: [], servers: [], need: 2 }) } };
const call = async (f, url, { method = "POST", ip = "9.9.9.9", h = {}, body, e = env } = {}) => {
  const u = new URL("https://x" + url), ctx = { env: e, params: { path: u.pathname.split("/").slice(3) } };
  ctx.request = new Request(u, { method, headers: { "cf-connecting-ip": ip, ...h }, body: body == null || body instanceof Uint8Array ? body : JSON.stringify(body) });
  const r = await f(ctx).catch(x => x); if (r instanceof Error) return { s: 500, j: { error: String(r) } };
  return { s: r.status, r, j: (r.headers.get("content-type") || "").startsWith("application/json") ? await r.json() : null };
};
const fresh = () => raw.exec(`DELETE FROM rate_limits`), n = q => raw.prepare(q).get().n;
const here = { origin: "https://x" }, seq = async (k, f) => { const out = []; for (let i = 0; i < k; i++) out.push(await f(i)); return out; };
await call(acct, "/api/acct/me", { method: "GET" }); await call(client, "/api/client/me", { method: "GET" });   // Tabellen
const TOK = {}, SES = {};
for (const u of ["BOSS", "A", "B", "C", "D", "E"]) {
  TOK[u] = (u + "-").padEnd(30, "t"); SES[u] = (u + "-").padEnd(40, "s");
  raw.prepare(`INSERT INTO users (id, name, avatar, created, seen) VALUES (?, ?, '', 1, 1)`).run("d" + u, "Name " + u);
  raw.prepare(`INSERT INTO client_tokens (th, uid, created, seen, label) VALUES (?, ?, 1, ?, 'x')`).run(await sha256(TOK[u]), "d" + u, Date.now());
  raw.prepare(`INSERT INTO sessions (th, uid, created, expires) VALUES (?, ?, 1, ?)`).run(await sha256(SES[u]), "d" + u, Date.now() + 1e8);
}
const bear = u => ({ authorization: "Bearer " + TOK[u] }), cook = (u, o = here) => ({ cookie: "hfh_s=" + SES[u], ...o });

// ---------- Discord-Ersatz ----------
let asked = [], discord = () => ({ s: 401 });
globalThis.fetch = async (url, o = {}) => {
  asked.push(String(url).replace(/^https:\/\/discord\.com/, ""));
  const a = discord(String(url), o.headers && (o.headers.authorization || "")); if (a.down) throw new Error("Discord nicht erreichbar");
  return new Response(JSON.stringify(a.j || {}), { status: a.s });
};
const REAL = "Bot " + "echt.".padEnd(50, "x"), OTHER = "Bot " + "fremd.".padEnd(50, "x");
const works = (url, auth) => auth === REAL ? { s: 200, j: { id: "42", bot: true } } : auth === OTHER ? { s: 200, j: { id: "77", bot: true } } : { s: 401 };
const now0 = Date.now, later = ms => { Date.now = () => now0() + ms; };
// Jede Kopie des Moduls ist wie eine neue Instanz bei Cloudflare: ohne Gemerktes
let copy = 0; const instance = async () => (await import("../../chat-api/bot.js?i=" + copy++)).isBot;
const who = (auth, ip = "9.9.9.9") => new Request("https://x/api/bot/x", { headers: { authorization: auth, "cf-connecting-ip": ip } });

{ let isBot = await instance(); discord = works;
  ok(await isBot(who(REAL), env) === true && await isBot(who(OTHER), env) === false && await isBot(who("Bot " + "quatsch".padEnd(50, "x")), env) === false, "Bot-Prüfung: unser Bot ja, ein fremder nein, Unsinn nein");
  asked = []; for (let i = 0; i < 20; i++) await isBot(who(REAL), env); ok(asked.length === 0, "bestätigt: keine weitere Frage an Discord");
  isBot = await instance(); ok(await isBot(who(REAL), env) === true && asked.length === 0, "auch eine neue Instanz fragt nicht noch einmal");
  ok(!JSON.stringify(raw.prepare(`SELECT * FROM bot_token`).all()).includes("echt."), "gespeichert ist nur der Prüfwert des Tokens");
  fresh(); asked = []; isBot = await instance();
  await seq(200, i => isBot(who("Bot " + ("a" + i).padEnd(50, "x"), "6.6.6.6"), env));
  ok(asked.length === 60, `200 erfundene Token von einem Anschluss: höchstens 60 Fragen an Discord (${asked.length})`);
  await seq(30, ip => seq(30, i => isBot(who("Bot " + ("b" + ip + "-" + i).padEnd(50, "x"), "10.0.0." + ip), env)));
  ok(asked.length === 600, `viele Anschlüsse zusammen: höchstens 600 (${asked.length})`);
  isBot = await instance(); later(2 * 3600e3); asked = [];
  ok(await isBot(who(REAL, "6.6.6.6"), env) === true && asked.length === 1, "unser Bot kommt trotzdem durch und wird nach einer Stunde neu bestätigt");
  isBot = await instance(); later(5 * 3600e3); discord = () => ({ down: true });
  ok(await isBot(who(REAL), env) === true, "Discord antwortet nicht: unser Bot gilt weiter");
  isBot = await instance(); ok(await isBot(who("Bot " + "neu".padEnd(50, "x"), "7.7.7.7"), env) === false, "ein unbekannter Token gilt dann nicht");
  isBot = await instance(); later(40 * 3600e3); ok(await isBot(who(REAL, "8.8.8.8"), env) === false, "nach mehr als einem Tag ohne Antwort ist Schluss");
  asked = []; await seq(50, () => isBot(who(REAL, "8.8.8.8"), env)); const none = asked.length; discord = works; later(40 * 3600e3 + 21e3);
  ok(none === 0 && await isBot(who(REAL, "8.8.8.8"), env) === true, "keine Antwort ist keine Ablehnung: nach 20 Sekunden fragt er wieder, aber nicht bei jedem Aufruf", none); later(80 * 3600e3); isBot = await instance();
  { let wait = 0; const real = AbortSignal.timeout; AbortSignal.timeout = ms => { wait = ms; return real.call(AbortSignal, ms); }; await isBot(who(REAL, "8.8.8.8"), env); const long = wait; later(82 * 3600e3); isBot = await instance(); await isBot(who(REAL, "8.8.8.8"), env); AbortSignal.timeout = real; ok(long === 10000 && wait === 2500, "auf Discord wartet er kurz, wenn der Token bekannt ist, sonst länger", [long, wait]); }
  later(5 * 3600e3); raw.exec("DELETE FROM bot_token"); discord = works; isBot = await instance(); later(0); await isBot(who(REAL, "8.8.8.9"), env);
  isBot = await instance(); later(3 * 3600e3); discord = () => ({ s: 401 }); ok(await isBot(who(REAL), env) === false, "Discord sagt nein (Token getauscht): sofort nein");
  isBot = await instance(); discord = () => ({ down: true }); ok(await isBot(who(REAL), env) === false && raw.prepare(`SELECT COUNT(*) AS n FROM bot_token`).get().n === 0, "und dabei bleibt es, auch wenn Discord danach nicht antwortet");
  Date.now = now0; const K = "k".repeat(40), e = { ...env, HFH_BOT_KEY: K }; asked = []; isBot = await instance();
  ok(await isBot(who("Bearer " + K), e) === true && await isBot(who("Bearer " + "q".repeat(40)), e) === false && await isBot(who("Bearer " + K), env) === false && asked.length === 0, "eigener Bot-Schlüssel: ohne Discord geprüft"); }

// ---------- Anmelden mit Discord ----------
{ fresh(); asked = []; discord = () => ({ s: 400 });
  const back = ip => call(acct, "/api/acct/callback?code=abc&state=S", { method: "GET", ip, h: { cookie: "hfh_os=S|" } });
  const rs = await seq(50, () => back("5.5.5.5")), to = rs.map(r => r.r.headers.get("location").split("login=")[1]);
  ok(asked.length === 30 && to.filter(x => x === "token").length === 30 && to.slice(30).every(x => x === "busy"), `Anmelden: je Anschluss höchstens 30 Fragen in 10 Minuten (${asked.length}), danach „busy“`);
  ok((await back("5.5.5.6")).r.headers.get("location").endsWith("login=token"), "ein anderer Anschluss merkt nichts davon"); }

// ---------- Client-Token ----------
{ const rq = u => new Request("https://x/", { headers: bear(u) }), year = 366 * 864e5;
  ok((await tokenUser(rq("A"), db)).id === "dA" && await tokenUid(rq("A"), db) === "dA" && await tokenUid(new Request("https://x/"), db) === null, "Token gehört zum Konto");
  raw.prepare(`UPDATE client_tokens SET seen = ? WHERE uid = 'dA'`).run(Date.now() - 2 * 3600e3); await tokenUser(rq("A"), db);
  ok(Date.now() - n(`SELECT seen AS n FROM client_tokens WHERE uid = 'dA'`) < 5000, "benutzt: gilt wieder ein Jahr");
  raw.prepare(`INSERT INTO users (id, name, avatar, created, seen) VALUES ('dALT', 'Alt', '', 1, 1)`).run();
  const alt = "alt".padEnd(30, "t"), old = async () => raw.prepare(`INSERT OR REPLACE INTO client_tokens (th, uid, created, seen, label) VALUES (?, 'dALT', 1, ?, 'x')`).run(await sha256(alt), Date.now() - year);
  const svc = { help: "help?mine=1", remind: "remind", social: "social", people: "people", feedback: "feedback?mine=1", tests: "tests?me=1", board: "board" };
  const open = [];
  for (const [f, q] of Object.entries(svc)) {
    await old(); const m = await import(`../../functions/api/client/${f}.js`);
    const r = await call(m.onRequest, "/api/client/" + q, { method: f === "board" ? "PUT" : "GET", h: { authorization: "Bearer " + alt }, body: f === "board" ? { kind: "cc", region: "gl", game_uid: "1", value: 5 } : undefined });
    if (r.s === 200) open.push(f);
  }
  ok(!open.length, "ein Jahr nicht benutzt: der Token gilt bei keinem Dienst mehr" + (open.length ? " (offen: " + open + ")" : ""));
  raw.prepare(`UPDATE client_tokens SET seen = ? WHERE uid = 'dB'`).run(Date.now() - 2 * 3600e3); fail.on = /UPDATE client_tokens SET seen/;
  ok((await tokenUser(rq("B"), db)).id === "dB", "die Datenbank nimmt gerade nichts an: der Token gilt trotzdem"); fail.on = null;
  const R = (h) => fromHere(new Request("https://x/api", { method: "POST", headers: h }));
  ok(R(here) && R({ authorization: "Bearer x" }) && !R({}) && !R({ origin: "https://y" }) && !R({ origin: "https://y", authorization: "Bearer x" }) && !R({ origin: "null" }), "Absender: eigene Seite oder Programm mit Token"); }
{ // Aufsicht im Browser (Cookie): nur von der eigenen Seite
  await call(feedback, "/api/client/feedback", { body: { text: "Ein Vorschlag" }, ip: "4.4.4.4" });
  const id = n(`SELECT MAX(id) AS n FROM client_feedback`), set = h => call(feedback, "/api/client/feedback", { h, body: { op: "status", id, status: "done" } });
  ok((await set(cook("BOSS", {}))).s === 403 && (await set(cook("BOSS", { origin: "https://y" }))).s === 403 && (await set(cook("BOSS"))).s === 200, "Vorschläge bearbeiten: nur von der eigenen Seite");
  const rev = h => call(review, "/api/client/review", { h, body: { st: "y", rows: [] } });
  ok((await rev(cook("BOSS", {}))).j.error === "origin" && (await rev(cook("BOSS"))).j.error !== "origin", "Belege freigeben: nur von der eigenen Seite"); }

// ---------- Client verbinden ----------
{ fresh(); raw.exec(`DELETE FROM client_links; DELETE FROM client_link_strict`);
  raw.exec(`INSERT INTO client_links (code, sh, uid, created) VALUES ('ALT1-ALT1', 'x', NULL, 1); INSERT INTO client_link_strict VALUES ('ALT1-ALT1')`);
  const go = ip => call(client, "/api/client/link/start", { body: { v: 2 }, ip }), rs = await seq(45, () => go("3.3.3.3"));
  ok(rs.filter(r => r.s === 200).length === 40 && rs.slice(40).every(r => r.s === 429 && r.j.error === "limit"), "Verbinden: 40-mal in 10 Minuten je Anschluss");
  ok(n(`SELECT COUNT(*) AS n FROM client_links WHERE code = 'ALT1-ALT1'`) === 0 && n(`SELECT COUNT(*) AS n FROM client_link_strict`) === 40, "abgelaufene Codes sind ganz weg");
  const L = (await go("3.3.3.4")).j, k = new URL(L.url).searchParams.get("k");
  ok((await call(client, "/api/client/link/approve", { h: cook("B"), body: { code: L.code, k } })).s === 200, "der neue Code lässt sich bestätigen");
  const p = await call(client, "/api/client/link/poll", { body: { code: L.code, secret: L.secret } });
  ok(p.j.status === "ok" && (await call(client, "/api/client/me", { method: "GET", h: { authorization: "Bearer " + p.j.token } })).j.user.id === "dB", "und der Client ist verbunden");
  // am selben Tag immer wieder, je zehn Minuten später (ab Mittag, damit nie ein Tageswechsel dazwischen liegt)
  const real = Date.now, noon = Math.floor(real() / 864e5) * 864e5 + 432e5; let day = 0;
  for (let i = 0; i < 8; i++) { Date.now = () => noon + i * 600e3; day += (await seq(45, () => go("3.3.3.5"))).filter(r => r.s === 200).length; }
  Date.now = real; ok(day === 200, `Verbinden: 200-mal am Tag je Anschluss (${day})`); }

// ---------- Platz in der Datenbank ----------
const sim = (lines, i = 0) => call(simdata, "/api/client/simdata", { ip: "2.2.2." + (i >> 5), body: new Uint8Array(gzipSync(lines.join("\n"))), h: { "content-type": "application/gzip", "x-hfh-kind": "cc", "x-hfh-match": i.toString(16).padStart(64, "0") } });
const HEAD = '{"hfhsim":1,"kind":"cc"}', PKG = '{"mid":771,"body":"AAEC"}', TEAM = { slots: { 1: { id: 1101 } } }, IMG = "data:image/jpeg;base64," + Buffer.from("x".repeat(500)).toString("base64");
const JPG = [0xff, 0xd8, 0xff, 0xe0, 0, 4, 1, 2, 0xff, 0xc0, 0, 11, 8, 0, 50, 0, 40, 1, 1, 0, 0, 0xff, 0xda, 0, 4, 1, 1, 9, 9, 9, 9, 9, 9, 0xff, 0xd9];   // kleinstes Bild
const clip = new Uint8Array(gzipSync('{"hfhmatch":1}\n'.repeat(20)));
const konto = (u, len = 100, uid = "555") => call(client, "/api/client/konto", { method: "PUT", h: bear(u), body: { region: "gl", game_uid: uid, instance: "I", name: "N", cap: { hfhcap: 1, t: 5, msgs: { "0901": "A".repeat(len) } } } });
{ ok(dbMax({}, 0) === 440e6 && dbMax({}, 499e6) === 440e6 && dbMax({}, 600e6) === 9.5e9 && dbMax({ DB_MAX_MB: "800" }, 600e6) === 800e6, "Grenze: Gratis-Tarif, bezahlter Tarif, von Hand");
  fresh(); fail.size = 439e6; ok(await hasRoom(db, env, 5e5) === true && await hasRoom(db, env, 2e6) === false, "die Größe des Uploads zählt mit");
  fail.size = 445e6;
  const S = await sim([HEAD, PKG], 1), C = await call(cap, "/api/cap/upload", { body: clip, h: { "content-length": "99" } }), K = await konto("C");
  ok([S, C, K].every(r => r.s === 507 && r.j.error === "full"), `kaum noch Platz: Matches, Clips und Spielstände warten (${S.s}, ${C.s}, ${K.s})`);
  const T = await call(share, "/api/share", { h: here, body: { name: "T", team: TEAM, img: IMG } });
  ok(T.s === 200 && (await call(share, "/api/share/" + T.j.id, { method: "GET" })).s === 200 && (await call(share, `/api/share/${T.j.id}.jpg`, { method: "GET" })).s === 404, "Team teilen geht weiter, nur ohne Vorschaubild");
  const bk = kb => call(acct, "/api/acct/backups", { h: cook("C"), body: { label: "x", data: { "hfh:x": "1".repeat(kb * 1000) } } }), small = await bk(100), big = await bk(400);
  ok((await call(acct, "/api/acct/sync", { h: cook("C"), body: { rev: 0, items: [{ k: "hfh:x", v: "1" }] } })).s === 200 && small.s === 200 && big.s === 200, "Einstellungen und Sicherungen des Kontos speichern geht immer");
  const ai = asked.length, P = await call(people, "/api/client/people?up=pic", { h: { ...bear("A"), "content-type": "image/jpeg" }, body: new Uint8Array(JPG) }); ok(P.s === 507 && P.j.error === "full" && asked.length === ai, "Profilbilder warten, ohne die KI zu fragen");
  fail.size = 0;
  const T2 = await call(share, "/api/share", { h: here, body: { name: "T", team: TEAM, img: IMG } }); ok((await call(share, `/api/share/${T2.j.id}.jpg`, { method: "GET" })).s === 200, "mit Platz ist das Vorschaubild da"); }

// ---------- Matches: erst zählen, dann entpacken, beim ersten Fehler aufhören ----------
{ fresh();
  const bad = [[[], "head"], [["quatsch"], "head"], [['{"hfhsim":2}', PKG], "head"], [[HEAD, "{kaputt"], "line"], [[HEAD, PKG, '{"mid":1025}'], "not_match_packet"], [[HEAD, "null"], "not_match_packet"], [[HEAD], "kind"], [['{"hfhsim":1,"kind":"peak"}', PKG], "kind"]];
  const got = []; for (const [i, [l]] of bad.entries()) got.push((await sim(l.length ? l : ["", ""], 100 + i)).j.error);
  ok(got.join() === bad.map(b => b[1]).join().replace(/^head/, got[0]) && ["head", "format"].includes(got[0]), "falsche Dateien werden erkannt: " + got.join(", "));
  const big = await sim([HEAD, ...Array.from({ length: 3000 }, (_, i) => JSON.stringify({ mid: "0x0303", i, body: "ä🏐".repeat(100) + "\\n" }))], 130);
  ok(big.s === 200 && raw.prepare(`SELECT lines FROM client_simdata WHERE id = ?`).get(big.j.id).lines === 3000, "3.000 Zeilen mit Umlauten und Emojis über viele Stücke: jede gezählt");
  fresh(); const junk = new Uint8Array(gzipSync("x\n".repeat(19_000_000))), t0 = performance.now();
  const rs = await seq(45, i => call(simdata, "/api/client/simdata", { ip: "2.9.9.9", body: junk, h: { "content-type": "application/gzip", "x-hfh-kind": "cc", "x-hfh-match": (500 + i).toString(16).padStart(64, "0") } }));
  const ms = performance.now() - t0; ok(rs.filter(r => r.s === 400).length === 40 && rs.slice(40).every(r => r.s === 429) && ms < 3000, `45 Dateien mit 38 MB Unsinn: 40 geprüft, 5 abgelehnt, zusammen ${Math.round(ms)} ms`); }

// ---------- Speichern in einem Zug ----------
{ fresh(); fail.on = /INSERT INTO cap_parts/; const a = await call(cap, "/api/cap/upload", { body: clip, h: { "content-length": "99" } }); fail.on = null;
  ok(a.s === 500 && n(`SELECT COUNT(*) AS n FROM caps`) === 0 && n(`SELECT n FROM rate_limits WHERE k = 'cap'`) === 0, "Clip: scheitert das Speichern, bleibt kein halber Eintrag und der Versuch zählt nicht");
  const b = await call(cap, "/api/cap/upload", { body: clip, h: { "content-length": "99" } }), f = await call(cap, "/api/cap/file?id=" + b.j.id, { method: "GET", h: cook("BOSS"), e: { ...env, CAP_ADMINS: "dBOSS" } });
  ok(b.s === 200 && Buffer.from(await f.r.arrayBuffer()).equals(Buffer.from(clip)), "Clip kommt vollständig zurück");
  fail.on = /INSERT INTO client_cap_parts/; const c = await konto("C"); fail.on = null;
  ok(c.s === 500 && n(`SELECT COUNT(*) AS n FROM client_caps`) === 0, "Spielstand: scheitert das Speichern, bleibt kein leerer Eintrag");
  const d = await konto("C", 2_000_000); const g = await call(client, "/api/client/konto?id=" + d.j.id, { method: "GET", h: cook("C") });
  ok(d.s === 200 && g.j.msgs["0901"].length === 2_000_000 && n(`SELECT COUNT(*) AS n FROM client_cap_parts`) === 3, "großer Spielstand in 3 Stücken kommt vollständig zurück");
  raw.prepare(`UPDATE client_caps SET size = 119000000`).run(); ok((await konto("C", 2_000_000)).j.error === "account_full" && (await konto("C", 100)).s === 200 && (await konto("B", 2_000_000)).s === 200, "Kontingent je Konto"); }

// ---------- Besucherzählung ----------
{ const hit = (b, ip = "1.1.1.1") => call(stats, "/api/stats/hit", { ip, h: { origin: "https://fly-high-hub.pages.dev", "user-agent": "Mozilla/5.0" }, body: b }), day = new Date().toISOString().slice(0, 10);
  const get = k => (raw.prepare(`SELECT n FROM stat_days WHERE day = ? AND k = ?`).get(day, k) || {}).n || 0;
  await hit({ p: "wiki/home", v: 1, s: "discord", l: "de" }); await hit({ p: "wiki/home" }); await hit({ e: "pin", p: "wiki/home" });
  ok(get("pv") === 2 && get("pg:wiki/home") === 2 && get("src:discord") === 1 && get("ev:pin") === 1, "zählt wie bisher");
  ok(get("#n") === n(`SELECT COUNT(*) AS n FROM stat_days`) - 1, `Zahl der Schlüssel stimmt (${get("#n")})`);
  raw.prepare(`UPDATE stat_days SET n = 5000 WHERE k = '#n'`).run(); const rows = n(`SELECT COUNT(*) AS n FROM stat_days`);
  await seq(20, i => hit({ e: "erfunden" + i, p: "wiki/home" })); await hit({ p: "wiki/home" });
  ok(n(`SELECT COUNT(*) AS n FROM stat_days`) === rows && get("pv") === 3, "Tagesgrenze erreicht: keine neuen Schlüssel mehr, bekannte zählen weiter");
  const all = await call(stats, "/api/stats/sum?days=1", { method: "GET", h: cook("BOSS") }); ok(all.s === 200 && !JSON.stringify(all.j).includes("#n") && all.j.rows.length === rows - 1, "die Übersicht zeigt nur echte Schlüssel");
  await seq(80, i => hit({ p: "cc" }, "2001:db8:1:2::" + i.toString(16))); ok(get("pg:cc") === 0 && get("pv") === 63, `ein IPv6-Anschluss zählt zusammen (${get("pv")})`);
  // ein Anschluss, der eine Stunde lang jede Minute 60 neue Besuche meldet: geschriebene Zeilen sind am Tag knapp
  raw.exec(`DELETE FROM stat_days`); const real = Date.now, t0 = Math.floor(real() / 36e5) * 36e5 + 1000, sum = () => n(`SELECT COALESCE(SUM(n), 0) AS n FROM stat_days WHERE k != '#n'`);
  for (let m = 0; m < 59; m++) { Date.now = () => t0 + m * 6e4; await seq(60, () => hit({ p: "wiki/home", v: 1, s: "discord", l: "de", d: 1, n: 1, a: 1 }, "1.1.1.9")); }
  const one = sum(); await hit({ p: "wiki/home" }, "1.1.1.8"); const other = sum() - one; Date.now = () => t0 + 36e5; await hit({ p: "wiki/home" }, "1.1.1.9"); const later1 = sum() - one - other; Date.now = real;
  ok(one <= 1500 && one > 1000 && other === 2 && later1 === 2, `je Anschluss höchstens 1500 Zeilen in der Stunde (${one}), andere zählen weiter (${other}), in der nächsten Stunde geht es weiter (${later1})`); }

// ---------- Meldungen in der Community ----------
{ fresh(); const C = (u, m, p, b) => call(com, "/api/com/" + p, { method: m, h: u ? cook(u) : {}, body: b });
  const heads = { court: [1, 2, 3, 4, 5, 6].map(s => ({ i: 1100 + s, n: "S" + s, p: "WS", r: "SSR", s })), libero: { i: 1110, n: "L", p: "Li", r: "SR" }, bench: [], coach: { i: 1, n: "C" }, note: "" };
  const P = (await C("A", "POST", "posts", { title: "Mein Team", heads, team: TEAM })).j.id, target = "p:" + P, seen = async () => (await C(null, "GET", "posts/" + P)).s === 200;
  for (const u of ["B", "C"]) await C(u, "POST", "report", { target }); const two = await seen(); await C("D", "POST", "report", { target, note: "bitte ansehen" });
  ok(two && !(await seen()) && (await C("BOSS", "GET", "reports")).j.items.length === 1, "drei Meldungen blenden aus");
  await C("BOSS", "POST", "hide", { target, on: 0 }); ok(await seen() && (await C("BOSS", "GET", "reports")).j.items.length === 0, "Emder blendet wieder ein, die Meldungen sind erledigt");
  await C("E", "POST", "report", { target }); await C("B", "POST", "report", { target }); await C("C", "POST", "report", { target });
  ok(await seen(), "eine neue Meldung und zwei alte Melder: bleibt sichtbar");
  const L = (await C("BOSS", "GET", "reports")).j.items; ok(L.length === 1 && L[0].n === 3 && L[0].name === "Name A", "Emder sieht alle drei, auch die von Leuten, die schon einmal gemeldet hatten");
  raw.exec(`INSERT INTO com_reports (target, uid, created) VALUES ('${target}', 'dX', 1), ('${target}', 'dY', 1)`); await C("E", "POST", "report", { target }); ok(!(await seen()), "drei neue Leute blenden wieder aus"); }
{ // die Spalten kommen erst später dazu: scheitert das einmal, versucht es der nächste Aufruf wieder
  const one = fakeD1({ slow: false }), e = { ...env, ACCOUNTS_DB: one.db }, com2 = (await import("../../functions/api/com/[[path]].js?frisch")).onRequest, up = () => call(com2, "/api/com/posts", { method: "GET", e });
  one.fail.on = /ALTER TABLE com_reports ADD COLUMN done/; const a = await up(); one.fail.on = null; const b = await up(), c = await up();
  ok(a.s >= 500 && b.s === 200 && c.s === 200 && one.raw.prepare(`SELECT name FROM pragma_table_info('com_reports')`).all().some(x => x.name === "done"), `Tabellen anlegen: nach einem Ausfall noch einmal, danach nicht mehr (${a.s}, ${b.s}, ${c.s})`); }

// ---------- Kleinigkeiten ----------
{ let sent = ""; const f = globalThis.fetch; globalThis.fetch = async (u, o) => { sent = o.body; return Response.json({ content: [] }); };
  await claude(env, { messages: [{ role: "user", content: "Volleyball 🏐".slice(0, 12) }] }); globalThis.fetch = f;
  ok(!/\\ud8/i.test(sent) && JSON.parse(sent).messages[0].content === "Volleyball \ufffd", "ein halbes Emoji am Ende eines gekürzten Textes geht nicht an die KI"); }
{ const v = p => video({ env: { ASSETS: { fetch: async () => new Response("x", { status: 404 }) } }, request: new Request("https://x/wiki/vid/" + p) }).then(r => r.status, () => 500);
  ok(await v("%zz.mp4") === 404 && await v("a%20b.mp4") === 404, "Video mit kaputter Adresse: nicht gefunden statt Fehler"); }
{ fresh(); const png = new Uint8Array([0x89, 0x50]), up = b => call(people, "/api/client/people?up=pic", { h: { ...bear("A"), "content-type": "image/png" }, body: b });
  await seq(12, () => up(png)); ok((await up(png)).j.error === "bad_image", "Profilbild: eine kaputte Datei verbraucht keinen Versuch");
  fail.on = /INSERT INTO client_media/; const r = await up(new Uint8Array(JPG)); fail.on = null; const c = (raw.prepare(`SELECT n FROM rate_limits WHERE k = 'p-up'`).get() || {}).n;
  ok(r.s === 500 && c === 0, `Profilbild: scheitert das Speichern, zählt der Versuch nicht (${r.s}, ${r.j.error}, ${c})`); }

console.log(fails ? `\n${fails} FEHLER` : "\nalles ok");
process.exit(fails ? 1 : 0);
