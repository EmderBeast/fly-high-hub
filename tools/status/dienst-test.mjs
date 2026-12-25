// Test für die Statusseite, Teil Dienst: functions/api/status.js, functions/api/bot/alive.js, chat-api/status.js und das Zählen der
// Fehler in functions/api/_middleware.js. Ohne Netz: D1 als node:sqlite (tools/client/d1.mjs), Seiten als Ersatz für ASSETS.
// Aufruf: node tools/status/dienst-test.mjs
import { readdirSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { fakeD1, sha256 } from "../client/d1.mjs";
import { onRequest as alive } from "../../functions/api/bot/alive.js";
import { onRequest as schutz } from "../../functions/api/_middleware.js";
import { SCHEMA, forAll } from "../../chat-api/status.js";
import { SCHEMA as LIMITS } from "../../chat-api/limit.js";

let fails = 0; const ok = (c, m, more) => { console.log((c ? "ok   " : "FAIL ") + m + (c || more === undefined ? "" : "\n     " + JSON.stringify(more).slice(0, 900))); if (!c) fails++; };
const MIN = 60e3, HOUR = 36e5, KEY = "k".repeat(32), ADMIN = "d999999999999999999", V = "4.63.322";
const many = (n, f) => Promise.all(Array.from({ length: n }, (_, i) => f(i)));

// Jede Instanz bei Cloudflare hat ihren eigenen Speicher. Ein Zusatz hinter dem Dateinamen lädt den Dienst frisch, ohne Zwischenspeicher.
let inst = 0, worlds = 0; const fresh = async () => { const m = await import("../../functions/api/status.js?i=" + ++inst); return Object.assign(c => m.onRequest(c), { mem: m.mem }); };

// ---------- eine kleine Welt: Datenbank, Seiten, Einstellungen ----------
function world({ env = {}, files = {} } = {}) {
  const d1 = fakeD1(), hits = [], no = ++worlds;   // eigene ETags je Welt: eine Instanz merkt sich, was sie gelesen hat
  d1.fail.size = 100e6;
  if (no > 1) [...SCHEMA, ...LIMITS].forEach(x => d1.raw.exec(x));   // der Dienst legt die Tabellen einmal je Instanz an, das prüft die erste Welt
  const site = { "/": ["<html>", "h1"], "/cc/": [`x\nHFH.VERSION_CODE = {'a': 'b'};\nHFH.VERSION = '${V}';\n`, "c1-" + no], "/peak/": [`HFH.VERSION = '${V}';`, "p1-" + no],
    "/sim/core/manifest.json": [JSON.stringify({ about: "x", version: V, calib: 51 }), "m1-" + no], ...files };
  const ASSETS = { fetch: async req => {
    const p = new URL(req.url).pathname, f = site[p]; hits.push(req.method + " " + p);
    if (f instanceof Error) throw f;
    return f ? new Response(req.method === "HEAD" ? null : f[0], { headers: f[1] ? { etag: `"${f[1]}"` } : {} }) : new Response("", { status: 404 });
  } };
  const e = { ACCOUNTS_DB: d1.db, HFH_BOT_KEY: KEY, ANTHROPIC_API_KEY: "test", CLIENT_ADMINS: ADMIN, ASSETS, ...env };
  const w = { ...d1, env: e, site, hits,
    get: async ({ f, h = {}, method = "GET", e: other = e, at = "https://x" } = {}) => {
      f ||= await fresh(); const r = await f({ env: other, request: new Request(at + "/api/status", { method, headers: h }) });
      const t = await r.text(), byId = j => j && j.parts ? Object.fromEntries(j.parts.map(p => [p.id, p])) : {}; let j = null; try { j = JSON.parse(t); } catch (x) {}
      const all = f.mem && f.mem.out;   // all = dasselbe mit den Servern, wie es Emder bekommt
      return { s: r.status, j, t, h: r.headers, p: byId(j), all: { j: all, p: byId(all) } };
    },
    beat: async (body = {}, { h = { authorization: "Bearer " + KEY }, method = "POST" } = {}) => {
      const r = await alive({ env: e, request: new Request("https://x/api/bot/alive", { method, headers: h, body: method === "GET" ? undefined : typeof body === "string" ? body : JSON.stringify({ v: "1.0", ...body }) }) });
      return { s: r.status, j: await r.json() };
    },
    // so tun, als wäre so viel Zeit vergangen, ohne dass jemand etwas gemacht hat: alles Gespeicherte wird älter
    later: ms => d1.raw.exec(`UPDATE status_note SET at = at - ${ms}; UPDATE status_log SET at = at - ${ms}` + ["gl", "jp"].map(id => `; UPDATE status_note SET v = json_set(v, '$.miss.${id}', json_extract(v, '$.miss.${id}') - ${ms}) WHERE k = 'bot' AND json_extract(v, '$.miss.${id}') > 0`).join("")),
    log: part => d1.raw.prepare(`SELECT part, state, code, at FROM status_log WHERE part = ? ORDER BY at, id`).all(part),
    dump: () => ["status_note", "status_log", "status_err"].map(t => JSON.stringify(d1.raw.prepare(`SELECT * FROM ${t}`).all())).join("\n") };
  return w;
}
const FULL = { sim: V, start: Date.now() - 5 * HOUR, jobs: { "match guess": Date.now() - 3 * MIN }, servers: [{ id: "gl", up: true }, { id: "jp", up: true }], lost: [] };
const st = p => p && p.state + "/" + p.code;
/** Konten dazu: Emder und ein Spieler, angemeldet mit „admin-sitzung“ und „spieler-sitzung“. */
async function accounts(w) {
  w.raw.exec(`CREATE TABLE sessions (th TEXT PRIMARY KEY, uid TEXT, created INTEGER, expires INTEGER);
    CREATE TABLE users (id TEXT PRIMARY KEY, name TEXT, avatar TEXT, created INTEGER); CREATE TABLE client_people (uid TEXT PRIMARY KEY, ban INTEGER NOT NULL DEFAULT 0);
    INSERT INTO users VALUES ('${ADMIN}', 'Emder', '', 0), ('d1', 'Spieler', '', 0)`);
  const put = async (tok, uid, exp) => w.raw.prepare(`INSERT INTO sessions VALUES (?, ?, 0, ?)`).run(await sha256(tok), uid, Date.now() + exp);
  await put("admin-sitzung", ADMIN, 1e8); await put("spieler-sitzung", "d1", 1e8); await put("alte-sitzung", ADMIN, -1);
}
const never = new Promise(() => {}), STUCK = { prepare: () => ({ bind() { return this; }, run: () => never, first: () => never, all: () => never }), batch: () => never };   // eine Datenbank, die hängt

// ---------- Anmeldung und Eingaben des Lebenszeichens ----------
{ const w = world();
  ok((await w.beat({}, { h: {} })).s === 401 && (await w.beat({}, { h: { authorization: "Bearer " + "x".repeat(32) } })).s === 401, "Lebenszeichen: ohne oder mit falschem Schlüssel abgelehnt");
  ok((await w.beat({}, { method: "GET" })).s === 405, "Lebenszeichen: nur POST");
  ok((await w.beat("{kaputt")).j.error === "bad_json" && (await w.beat("[1]")).j.error === "bad_json" && (await w.beat("null")).j.error === "bad_json" && (await w.beat("")).j.error === "bad_v", "Lebenszeichen: kaputte und leere Eingaben abgelehnt");
  ok((await w.beat({ v: undefined })).j.error === "bad_v" && (await w.beat({ v: "  " })).j.error === "bad_v" && (await w.beat({ v: { a: 1 } })).j.error === "bad_v", "Lebenszeichen: der Stand (v) ist Pflicht");
  const big = "y".repeat(70000), told = await w.beat({ x: big }, { h: { authorization: "Bearer " + KEY, "content-length": "70000" } }); ok((await w.beat({ x: big })).s === 413 && told.s === 413 && told.j.error === "too_big", "Lebenszeichen: riesige Eingabe abgelehnt, mit und ohne Längenangabe");
  ok((await w.get()).p.bot.code === "none", "abgelehnte Zeichen zählen nicht als Lebenszeichen");
  w.fail.on = /./; const e = await w.beat({}); w.fail.on = null; ok(e.s === 503 && e.j.error === "db", "Lebenszeichen: Datenbank fällt aus, der Bot erfährt es", e);
  w.fail.on = /SELECT v, at FROM/; const x = await w.beat({}); w.fail.on = null; ok(x.s === 500 && x.j.error === "server", "Lebenszeichen: Fehler im Dienst, aber speichern geht: 500, das ist kein Ausfall der Datenbank", x);
  await many(2, async i => { const t0 = Date.now(), who = ["Bearer " + KEY, "Bot " + "t".repeat(60)][i], ask = alive({ env: { ...w.env, DISCORD_CLIENT_ID: "1", ACCOUNTS_DB: STUCK }, request: new Request("https://x/api/bot/alive", { method: "POST", headers: { authorization: who }, body: '{"v":"1"}' }) });
    const r = await Promise.race([ask, new Promise(r => setTimeout(r, 13e3, { status: "keine" }))]); ok(r.status === 503 && Date.now() - t0 < 11e3, `Lebenszeichen (${who.split(" ")[0]}): die Datenbank hängt, der Bot bekommt trotzdem eine Antwort`, [r.status, Date.now() - t0]); });
  ok((await alive({ env: {}, request: new Request("https://x/api/bot/alive", { method: "POST" }) })).status === 503, "Lebenszeichen: ohne Datenbank abgeschaltet");
  { // Discord hängt, statt abzulehnen: Der zuletzt bestätigte Token gilt weiter, sonst stünde ein laufender Bot als weg da
    let slow = 0; const dc = createServer((q, r) => { if (slow) setTimeout(() => r.end('{"id":"1","bot":true}'), slow); }); await new Promise(r => dc.listen(0, "127.0.0.1", r)); const tok = "t".repeat(60); w.raw.exec(`CREATE TABLE IF NOT EXISTS bot_token (id INTEGER PRIMARY KEY CHECK (id = 1), th TEXT NOT NULL, t INTEGER NOT NULL); INSERT OR REPLACE INTO bot_token VALUES (1, '${await sha256(tok)}', ${Date.now() - 2 * HOUR})`);
    const call = tok => alive({ env: { ...w.env, DISCORD_CLIENT_ID: "1", DISCORD_API_BASE: "http://127.0.0.1:" + dc.address().port }, request: new Request("https://x/api/bot/alive", { method: "POST", headers: { authorization: "Bot " + tok }, body: '{"v":"1"}' }) }), t0 = Date.now(), r = await call(tok);
    ok(r.status === 200 && Date.now() - t0 < 4000, `Lebenszeichen: Discord antwortet nicht, das Zeichen zählt trotzdem (${Date.now() - t0} ms)`, r.status);
    const t1 = Date.now(), no = await call("u".repeat(60)), ms = Date.now() - t1; slow = 4300; const yes = await call("v".repeat(60)); dc.closeAllConnections(); dc.close();
    ok(no.status === 504 && ms < 6500 && yes.status === 200, "ein neuer Token: antwortet Discord langsam, wartet der Hub darauf, antwortet es gar nicht, sagt er genau das und nicht, dass der Token falsch ist", [no.status, ms, yes.status]); w.raw.exec("DELETE FROM status_note WHERE k = 'bot'"); }
  const r = await w.beat({}); ok(r.s === 200 && JSON.stringify(r.j) === '{"ok":true}', "Lebenszeichen nur mit v: angenommen, Antwort {ok:true}", r);
  const s = await w.get(); ok(st(s.p.bot) === "ok/ok" && st(s.all.p.srv_gl) === "unknown/none" && st(s.all.p.srv_jp) === "unknown/none", "ohne servers: Bot da, Server unbekannt", s.j);
}
{ const w = world(), now = Date.now();
  await w.beat({ v: " 2026.12.23+ab<b>c ", sim: "4.63.322 <x>", start: "gestern", jobs: Object.fromEntries([["wissen\u202e\u0000 <b>neu</b>", now], ["morgen", now + 9e9], ["nie", null], ["Text", "x"], ["", 5], ["203.0.113.7:5555", now], ...Array.from({ length: 40 }, (_, i) => ["lauf " + i, now - i])]),
    servers: [{ id: "gl", up: true, ip: "203.0.113.7", port: 5555, host: "geheim.example" }, { id: "jp", up: "ja" }, { id: "na", up: true }, null, 7], ip: "203.0.113.7", extra: { port: 5555 } });
  const all = w.dump();
  ok(!/203\.0\.113|:5555|"port"|geheim|"na"|"extra"|[\u0000\u202e<>]/.test(all), "gespeichert wird nur Bekanntes: keine Adresse, kein Port, keine Steuerzeichen, kein fremder Server", all);
  const b = JSON.parse(w.raw.prepare(`SELECT v FROM status_note WHERE k = 'bot'`).get().v);
  ok(b.v === "2026.12.23+abbbc" || b.v === "2026.12.23+abbc", "Stand des Bots bereinigt", b.v);
  ok(Object.keys(b.jobs).length === 20 && Object.keys(b.jobs).every(n => n.length <= 40), "höchstens 20 Läufe, kurze Namen", b.jobs);
  ok(b.jobs.morgen <= Date.now() && b.jobs.nie === 0 && !("Text" in b.jobs), "Zeiten: Zukunft gilt als jetzt, null als noch nie, Text fällt weg", b.jobs);
  ok(!b.sim && !b.start && b.servers.gl === true && !("jp" in b.servers), "unlesbare Felder fehlen einfach", b);
}

// ---------- alle Zustände ----------
{ const w = world(); let s = await w.get();
  ok(s.s === 200 && s.j.state === "unknown" && st(s.p.bot) === "unknown/none" && st(s.all.p.srv_jp) === "unknown/none", "vor dem ersten Lebenszeichen: Bot und Server unbekannt, kein Ausfall", s.j);
  ok(["hub", "db", "chat", "sim", "err"].every(k => st(s.p[k]) === "ok/ok") && s.j.log.length === 0, "der Rest ist in Ordnung, keine Ausfälle", s.j);
  await w.beat(FULL); s = await w.get();
  ok(s.j.state === "ok" && s.all.j.parts.length === 8 && s.all.j.parts.every(p => p.state === "ok"), "alles läuft: acht Teile, alle ok", s.j);
  ok(s.j.parts.map(p => p.id).join() === "hub,db,chat,bot,sim,err" && s.all.j.parts.map(p => p.id).join() === "hub,db,chat,bot,srv_gl,srv_jp,sim,err" && s.all.j.parts.every(p => p.at > Date.now() - 5000 && p.since > Date.now() - 5000), "feste Reihenfolge, jeder Teil mit Zeitpunkt und Beginn", s.j);
  ok(s.p.db.pct === 22 && s.p.db.ms >= 0 && s.p.sim.v.core === V && s.p.sim.v.cc === V && s.p.sim.v.peak === V && s.p.sim.v.bot === V && s.p.err.n === 0, "Zahlen: Füllstand, Antwortzeit, Versionen, Fehler", s.j);
  ok(!/match guess|"start"|"jobs"|"size"/.test(s.t) && !s.j.more, "öffentlich: keine Einzelheiten des Bots", s.t);

  // 12-Minuten-Grenze
  await w.beat(FULL); w.later(12 * MIN - 3000); s = await w.get(); ok(st(s.p.bot) === "ok/ok" && st(s.all.p.srv_gl) === "ok/ok", "knapp unter 12 Minuten ohne Zeichen: Bot gilt noch als da", s.j);
  w.later(3000); s = await w.get(); const last = w.raw.prepare(`SELECT at FROM status_note WHERE k = 'bot'`).get().at;
  ok(st(s.p.bot) === "down/silent" && s.p.bot.at === last && s.p.bot.since === last && s.j.state === "down", "ab 12 Minuten: keine Verbindung, Beginn = letztes Zeichen", s.j);
  ok(st(s.all.p.srv_gl) === "unknown/no_bot" && st(s.all.p.srv_jp) === "unknown/no_bot", "ohne Bot weiß der Hub nichts über die Server", s.j);
  ok(s.j.log.length === 1 && s.j.log[0].part === "bot" && s.j.log[0].from === last && s.j.log[0].to === null, "der Ausfall steht in der Liste und läuft noch", s.j.log);
  await w.beat(FULL); s = await w.get();
  ok(s.j.state === "ok" && s.j.log[0].from === last && s.j.log[0].to > last + 11 * MIN, "nächstes Zeichen: Ausfall beendet, mit Dauer", s.j.log);

  // Server
  await w.beat({ ...FULL, servers: [{ id: "gl", up: true }, { id: "jp", up: false }] }); s = await w.get();
  ok(st(s.all.p.srv_jp) === "down/closed" && st(s.all.p.srv_gl) === "ok/ok" && s.all.j.state === "down", "der Server Japan nimmt keine Verbindungen an", s.j);
  // Das geht nur Emder etwas an: Besucher und der Alarm auf GitHub (öffentlich) erfahren höchstens, dass etwas fehlt, aber nie, was
  ok(!/srv|server|japan|closed/i.test(s.t) && s.j.state === "ok" && s.j.own.map(x => x.state).join() === "ok,down" && s.j.own[1].since === s.all.p.srv_jp.since && s.j.own[1].log.length === 1 && s.j.own[1].log[0].to === null, "Besucher: kein Server in der Antwort, der Zustand oben bleibt gut", s.t);
  w.later(13 * MIN); const t0 = w.log("srv_jp").at(-1).at; s = await w.get();
  ok(st(s.all.p.srv_jp) === "down/closed_old" && s.all.p.srv_jp.since === t0 && st(s.all.p.srv_gl) === "unknown/no_bot", "Bot weg: Japan bleibt auf dem letzten Stand (geht nicht), Global ist unbekannt", s.j);
  ok(w.log("srv_jp").length === 2, "dabei kein neuer Eintrag für den Server", w.log("srv_jp"));
  // Frisch gestartet hat der Bot die Server vielleicht noch nicht angesehen. Ein laufender Ausfall ist damit nicht vorbei, sonst gäbe es für ihn zwei Mails
  await w.beat({ ...FULL, servers: [] }); w.later(5 * MIN); await w.beat({ ...FULL, servers: [{ id: "gl", up: true }, { id: "jp" }] }); s = await w.get();
  ok(st(s.all.p.srv_jp) === "down/closed" && s.all.p.srv_jp.since === w.log("srv_jp").at(-1).at && w.log("srv_jp").length === 2 && st(s.all.p.srv_gl) === "ok/ok", "fehlt ein Server nur kurz im Zeichen, gilt sein letzter Stand weiter", [s.j, w.log("srv_jp")]);
  for (let i = 0; i < 2; i++) { w.later(5 * MIN); await w.beat({ ...FULL, servers: [{ id: "gl", up: true }] }); } s = await w.get();
  ok(st(s.all.p.srv_jp) === "unknown/none" && s.all.j.log.filter(l => l.part === "srv_jp").length === 1 && s.all.j.log.find(l => l.part === "srv_jp").to && w.log("srv_jp").map(x => x.state).join() === "ok,down,unknown", "meldet der Bot einen Server nicht mehr mit, ist er unbekannt, und sein Ausfall läuft nicht für immer weiter", [s.j, w.log("srv_jp")]);
  await w.beat(FULL); s = await w.get(); ok(st(s.all.p.srv_jp) === "ok/ok" && s.all.j.log.filter(l => l.part === "srv_jp").length === 1, "meldet er ihn wieder mit, gilt das ab dann", s.j.log);
}
{ // Datenbank: Füllstand
  const w = world(); await w.beat(FULL);
  w.fail.size = 351e6; let s = await w.get(); ok(st(s.p.db) === "ok/ok" && s.p.db.pct === 79, "79 Prozent belegt: in Ordnung", s.p.db);
  w.fail.size = 352e6; s = await w.get(); ok(st(s.p.db) === "warn/full" && s.p.db.pct === 80 && s.j.state === "warn", "ab 80 Prozent: Warnung", s.p.db);
  s = await w.get({ e: { ...w.env, DB_MAX_MB: "9500" } }); ok(st(s.p.db) === "ok/ok" && s.p.db.pct === 3, "Grenze kommt aus room.js (DB_MAX_MB)", s.p.db);
  w.fail.size = 0; s = await w.get(); ok(st(s.p.db) === "ok/ok" && s.p.db.pct === null, "Größe unbekannt: keine Prozentzahl, kein Fehlalarm", s.p.db);
}
{ // Tageslimit der Datenbank (chat-api/quota.js): nah dran, fürs Speichern erreicht, ganz erreicht
  const w = world(), day = Math.floor(Date.now() / 864e5), until = (day + 1) * 864e5; await w.beat(FULL); await accounts(w);
  const put = (d, tab, r, wr) => w.raw.prepare("INSERT OR REPLACE INTO status_use (day, tab, r, w) VALUES (?, ?, ?, ?)").run(day + d, tab, r, wr), emder = { h: { cookie: "hfh_s=admin-sitzung" } };
  put(-1, "users", 4950000, 20000); put(0, "st_scans", 3000000, 0); put(0, "client_people", 499999, 20000); let s = await w.get(); ok(st(s.p.db) === "ok/ok" && s.p.db.until === undefined && s.j.state === "ok", "69 Prozent vom Tageslimit gelesen, gestern 99: in Ordnung", s.p.db);
  put(0, "client_people", 500000, 20000); s = await w.get(); ok(st(s.p.db) === "warn/near" && s.p.db.until === until && s.j.state === "warn", "ab 70 Prozent: Hinweis mit der Zeit, zu der es neu beginnt", s.p.db);
  ok(!s.j.more && !/3500000|3000000|4950000|st_scans|"use"|70/.test(s.t.replace(/\d{13}/g, "")), "Besucher erfahren nicht, wie viel verbraucht ist und wovon", s.t);
  s = await w.get(emder); const u = s.j.more && s.j.more.use; ok(u && u.today.pct === 70 && u.today.r === 3500000 && u.today.w === 20000 && u.before.pct === 99 && u.top.map(x => x.tab).join() === "st_scans,client_people" && u.max.r === 5e6 && u.max.w === 1e5 && u.until === until, "Emder schon: heute, gestern, die größten Tabellen zuerst", u);
  w.fail.size = 352e6; s = await w.get(); ok(st(s.p.db) === "warn/near" && s.p.db.pct === 80, "zugleich fast voll: der Hinweis zum Tageslimit geht vor, die Prozentzahl bleibt", s.p.db); w.fail.size = 100e6;
  { // Fast voll ist sie seit gestern. Kommt das Tageslimit dazu, beginnt damit etwas Neues, und danach ist sie weiter fast voll
    const v = world(), T0 = Date.now(), an = (r, wr) => v.raw.prepare("INSERT OR REPLACE INTO status_use (day, tab, r, w) VALUES (?, 'users', ?, ?)").run(day, r, wr); await v.beat(FULL); v.fail.size = 352e6; await v.get(); v.raw.prepare("UPDATE status_log SET at = ? WHERE part = 'db'").run(T0 - 864e5);
    an(3500000, 0); const a = await v.get(), wieder = await v.get(); an(0, 0); const b = await v.get(), L = v.log("db").map(x => x.state + "/" + x.code).join();
    ok(st(a.p.db) === "warn/near" && wieder.p.db.since >= T0 && st(b.p.db) === "warn/full" && b.p.db.since >= wieder.p.db.since && L === "warn/full,warn/near,warn/full", "vom einen Hinweis zum anderen: Der Verlauf nennt beide, jeder mit seinem Beginn", [L, a.p.db, wieder.p.db.since - T0, b.p.db]); }
  s = await w.get({ ...emder, e: { ...w.env, DB_MAX_MB: "9500" } }); ok(st(s.p.db) === "ok/ok" && s.p.db.until === undefined && s.j.more.use.max === null && s.j.more.use.today.r === 3500000, "im bezahlten Tarif gibt es kein Tageslimit, gezählt wird trotzdem", s.p.db);
  put(0, "st_scans", 1000, 0); put(0, "client_people", 1000, 70000); s = await w.get(); ok(st(s.p.db) === "warn/near", "ebenso ab 70 Prozent geschrieben", s.p.db);
  put(0, "client_people", 1000, 100); s = await w.get(); ok(st(s.p.db) === "ok/ok" && w.log("db").map(x => x.state + "/" + x.code).join() === "ok/ok,warn/near,ok/ok,warn/near,ok/ok", "danach wieder in Ordnung, beides steht im Verlauf", w.log("db"));

  const errs = () => w.raw.prepare("SELECT COUNT(*) AS n FROM status_err").get().n, e0 = errs(); w.fail.full = "write"; s = await w.get(emder);
  ok(s.s === 200 && st(s.p.db) === "down/limit_w" && s.p.db.until === until && st(s.p.bot) === "ok/ok" && s.j.more && s.j.more.use.today.w === 100, "Limit fürs Speichern erreicht: Ausfall mit Uhrzeit, Lesen geht weiter", s.j);
  w.fail.full = "read"; const n0 = w.count.n; s = await w.get(emder); const n = w.count.n - n0;
  ok(s.s === 200 && st(s.p.db) === "down/limit" && s.p.db.until === until && st(s.p.chat) === "down/db" && ["bot", "err"].every(k => st(s.p[k]) === "unknown/no_db") && s.j.log === null, "Tageslimit erreicht: Ausfall mit Uhrzeit, der Rest ist unbekannt", s.j);
  ok(s.j.who === "unknown" && !s.j.more && n <= 2, "wer fragt, lässt sich dann nicht nachsehen, und der Dienst versucht es auch nicht", [n, s.j.who]); ok(errs() === e0, "am Tageslimit zählt nichts als Fehler der Dienste");
  w.fail.full = ""; s = await w.get(); ok(s.j.state === "ok", "am nächsten Tag ist alles wieder da", s.j);
  put(-15, "alt", 5, 5); const neu = await import("../../chat-api/status.js?neuer-tag"); await neu.saveBeat(w.env.ACCOUNTS_DB, neu.readBeat({ v: "1.0", ...FULL })); ok(w.raw.prepare("SELECT COUNT(*) AS n FROM status_use WHERE tab = 'alt'").get().n === 0 && w.raw.prepare("SELECT COUNT(*) AS n FROM status_use WHERE tab = 'users'").get().n === 1, "Zahlen, die älter als zwei Wochen sind, räumt der Dienst weg");
}
{ // Datenbank fällt aus
  const w = world(); await w.beat(FULL); const f = await fresh(); await w.get({ f });
  w.fail.on = /./; let s = await w.get();
  ok(s.s === 200 && st(s.p.db) === "down/no_answer" && s.j.state === "down", "Datenbank antwortet nicht: der Status antwortet trotzdem", s.j);
  ok(st(s.p.hub) === "ok/ok" && st(s.p.chat) === "down/db" && st(s.p.sim) === "unknown/old" && s.p.sim.v.cc === V && ["bot", "srv_gl", "srv_jp", "err"].every(k => st(s.all.p[k]) === "unknown/no_db") && s.j.own.every(x => x.state === "unknown"), "Hub-Seite und Versionen bleiben sichtbar, der Rest ist unbekannt, Web-Chat braucht die Datenbank", s.j);
  w.fail.on = /INSERT|UPDATE|DELETE|CREATE/i; s = await w.get();
  ok(st(s.p.db) === "down/readonly" && st(s.p.bot) === "ok/ok", "Lesen geht, Speichern nicht: Datenbank gilt als gestört", s.j);
  w.later(20 * MIN); s = await w.get(); ok(st(s.p.bot) === "unknown/no_db", "kann der Hub nichts speichern, sagt ein altes Lebenszeichen nichts über den Bot", s.j);
  w.fail.on = null; await w.beat(FULL); s = await w.get(); ok(s.j.state === "ok", "danach ist alles wieder da", s.j);
}
{ // Datenbank hängt: keine Antwort, kein Fehler. Einmal ganz, einmal nur beim Schreiben
  const w = world();
  const half = { prepare: w.db.prepare, batch: l => l.some(q => /^INSERT/.test(q.sql)) ? never : w.db.batch(l) };
  await w.beat(FULL);
  const run = async db => { const t0 = Date.now(), s = await w.get({ e: { ...w.env, ACCOUNTS_DB: db } }); return { s, ms: Date.now() - t0 }; }, [a, b] = await Promise.all([run(STUCK), run(half)]);
  ok(a.s.s === 200 && st(a.s.p.db) === "down/no_answer" && a.ms < 6000, `Datenbank hängt: Antwort nach ${(a.ms / 1000).toFixed(1)} s statt nie`, a.s.j);
  ok(b.s.s === 200 && st(b.s.p.db) === "down/no_answer" && st(b.s.p.bot) === "ok/ok" && b.ms < 6000, `sie hängt nur beim Schreiben: Antwort nach ${(b.ms / 1000).toFixed(1)} s, Gelesenes bleibt sichtbar`, b.s.j);
  { const t0 = Date.now(), neu = await import("../../chat-api/status.js?schreiben-haengt"), hang = { prepare: sql => { const q = w.db.prepare(sql); return /^\s*(INSERT|UPDATE|DELETE|CREATE)/i.test(sql) ? { ...q, sql, run: () => never } : q; }, batch: l => l.some(q => /^\s*(INSERT|UPDATE|DELETE|CREATE)/i.test(q.sql)) ? never : w.db.batch(l) };
    const x = await neu.check({ ...w.env, ACCOUNTS_DB: hang }, "https://x"), p = Object.fromEntries(x.parts.map(p => [p.id, p])); ok(st(p.db) === "down/no_answer" && st(p.bot) === "ok/ok" && Array.isArray(x.log) && Date.now() - t0 < 9000, "sie hängt nur beim Schreiben, und die Instanz ist ganz neu: Gelesenes bleibt trotzdem sichtbar", [x.parts, x.log]); }
  const none = await w.get({ e: { ...w.env, ACCOUNTS_DB: undefined } }); ok(none.s === 200 && st(none.p.db) === "down/no_answer" && st(none.p.chat) === "down/no_key", "ohne Datenbank-Bindung ebenso", none.j);
}
// ---------- Ausfall der Datenbank: eintragen kann ihn nur der Bot, denn er versucht es alle 5 Minuten und merkt sich jeden Fehlschlag ----------
const lost = (from, to, code, every = 5 * MIN) => { const l = [], now = Date.now(); for (let t = from; t > to; t -= every) l.push([now - t, code]); return l; };   // Versuche von vor `from` bis vor `to`
{ const w = world(), a = await import("../../functions/api/status.js?a"), see = () => { a.mem.out = null; return w.get({ f: a.onRequest }); }; await w.beat(FULL); await see(); w.later(HOUR); await w.beat(FULL);
  w.fail.on = /./; let s = await see(); ok(st(s.p.db) === "down/no_answer" && s.p.db.since === null && s.j.log === null, "Datenbank weg: seit wann, weiß hier niemand, und niemand behauptet es", s.p.db);
  w.later(4 * HOUR); await see(); w.fail.on = null; await w.beat(FULL); s = await see(); ok(w.log("db").length === 1 && s.j.state === "ok", "zwei Aussetzer mit vier Stunden Abstand: kein Ausfall von vier Stunden", w.log("db"));
}
{ // Der 23. Dezember: Tagesgrenze der Datenbank erreicht, der Bot lief die ganze Zeit
  const w = world(); await w.beat(FULL); await w.get(); w.later(6 * HOUR); await w.beat({ ...FULL, lost: lost(6 * HOUR - 5 * MIN, 0, 503) }); let s = await w.get(), l = w.log("db");
  ok(w.log("bot").length === 1 && l.map(x => x.state).join() === "ok,down,ok" && l[1].code === "no_answer" && Math.abs(l[2].at - l[1].at - (6 * HOUR - 5 * MIN)) < 2000 && s.j.state === "ok", "sechs Stunden konnte der Hub nichts speichern: ein Ausfall der Datenbank mit der ganzen Dauer, keiner des Bots", [w.log("bot"), l]);
  ok(s.j.log.length === 1 && s.j.log[0].part === "db" && s.j.log[0].to === l[2].at, "so steht er auch in der Liste", s.j.log);
  w.later(HOUR); await w.beat({ ...FULL, lost: lost(HOUR - 5 * MIN, 0, 0) }); ok(w.log("bot").length === 1 && w.log("db").length === 3, "eine Stunde keine Verbindung zum Hub: wessen Schuld das war, weiß niemand, also kein Eintrag", [w.log("bot"), w.log("db")]);
  w.later(HOUR); await w.beat({ ...FULL, lost: lost(HOUR - 5 * MIN, 0, 500) }); ok(w.log("bot").length === 1 && w.log("db").length === 3, "eine Stunde lang ein Fehler im Dienst selbst (500): auch kein Ausfall der Datenbank", [w.log("bot"), w.log("db")]);
  w.later(9 * MIN); await w.beat({ ...FULL, lost: lost(4 * MIN, 0, 503) }); ok(w.log("bot").length === 1 && w.log("db").length === 3, "ein einziger vergeblicher Versuch ist ein Aussetzer", w.log("db"));
  w.later(5 * HOUR); await w.beat({ ...FULL, lost: [...lost(5 * HOUR - 5 * MIN, 30 * MIN, 0), ...lost(30 * MIN, 0, 503)] }); l = w.log("db"); ok(w.log("bot").length === 1 && l.length === 5 && Math.abs(l[4].at - l[3].at - 30 * MIN) < 2000, "erst viereinhalb Stunden kein Netz, dann eine halbe Stunde keine Datenbank: nur die halbe Stunde zählt", l);
  w.later(3 * HOUR); await w.beat({ ...FULL, lost: lost(HOUR, 0, 503) }); l = w.log("bot"); ok(l.map(x => x.state).join() === "ok,down,ok" && Math.abs(l[2].at - l[1].at - 2 * HOUR) < 2000 && w.log("db").length === 7, "erst zwei Stunden still, dann eine Stunde vergeblich versucht: zwei Stunden Ausfall des Bots, eine der Datenbank", [l, w.log("db")]);
  w.later(HOUR); await w.beat({ ...FULL, lost: [[Date.now() - HOUR - 1000, 0], ...lost(HOUR - 5 * MIN, 0, 0)] }); ok(w.log("bot").length === 3, "das letzte Zeichen kam an, nur die Antwort ging verloren: der Bot lief trotzdem durch", w.log("bot"));
  const n = [w.log("bot").length, w.log("db").length].join(); for (const x of [null, 5, "x", {}, [], [5], [[]], [["gestern", 503], ["x", 503]], [[Date.now() + HOUR, 503]], [[-5, 503], [0, 503]], [[Date.now(), "<b>"], null, [{ a: 1 }, 503]]]) { const r = await w.beat({ ...FULL, lost: x }); if (r.s !== 200) ok(false, "lost: " + JSON.stringify(x), r); }
  ok([w.log("bot").length, w.log("db").length].join() === n && !/lost|<b>/.test(w.dump()), "Unsinn in lost ändert nichts und wird nicht gespeichert", w.dump());
  w.later(8 * 24 * HOUR); const big = lost(2000 * 5 * MIN, 0, 503), t0 = Date.now(), r = await w.beat({ ...FULL, lost: big }), ms = Date.now() - t0; l = w.log("db");
  ok(r.s === 200 && ms < 1000 && JSON.stringify({ ...FULL, lost: big }).length < 50000 && Math.abs(l.at(-1).at - l.at(-2).at - 1e4 * MIN) < 2000, `2000 vergebliche Versuche (eine Woche) passen in ein Zeichen: ein Ausfall (${ms} ms)`, [r, ms]);
}
{ // Wo genau ein Ausfall anfängt und endet. Versuche als [vor so vielen Minuten, Antwort], das letzte Zeichen kam vor 10 Stunden an
  const every = (from, to, code) => Array.from({ length: Math.floor((from - to) / 5) }, (_, i) => [from - i * 5, code]), pairs = (l, now) => l.map(x => Math.round((now - x.at) / MIN)).slice(1).reduce((a, t, i, all) => i % 2 ? a : [...a, t + " bis " + (all[i + 1] ?? "?")], []).join(", ");
  for (const [name, tries, bot, db] of [
    ["zweimal 503, dann zwei Stunden ohne Versuch: die Datenbank zählt bis zum letzten Versuch, danach schwieg der Bot", [...every(595, 200, 0), [200, 503], [195, 503], ...every(75, 0, 0)], "195 bis 75", "200 bis 195"],
    ["zwischen den 503 auch Fehler im Dienst und keine Verbindung: trotzdem ein Ausfall", [...every(595, 200, 0), [200, 503], [195, 500], [190, 503], [185, 0], [180, 503], [175, 0], ...every(170, 0, 0)], "", "200 bis 175"],
    ["503, eine Viertelstunde etwas anderes, wieder 503: je ein Aussetzer, kein Ausfall", [...every(595, 200, 0), [200, 503], [195, 0], [190, 0], [185, 0], [180, 503], ...every(175, 0, 0)], "", ""],
    ["zwei Ausfälle der Datenbank an einem Tag", [...every(595, 400, 503), ...every(400, 100, 0), ...every(100, 50, 503), ...every(50, 0, 0)], "", "595 bis 400, 100 bis 50"],
    ["der Bot fiel aus, während die Datenbank weg war", [...every(595, 400, 503), ...every(300, 0, 503)], "405 bis 300", "595 bis 405, 300 bis 0"]]) {
    const w = world(); await w.beat(FULL); w.later(HOUR); await w.beat(FULL); w.later(10 * HOUR); const now = Date.now(); await w.beat({ ...FULL, lost: tries.map(([m, c]) => [now - m * MIN, c]) });
    const b = w.log("bot").slice(2), got = [pairs(b, now), pairs(w.log("db").length && w.log("db")[0].state === "ok" ? w.log("db") : [{ at: 0 }, ...w.log("db")], now)]; ok(got[0] === bot && got[1] === db, name, got);
  }
  const w = world(); await w.beat(FULL); w.later(HOUR); await w.beat({ ...FULL, lost: undefined }); ok(w.log("bot").length === 1, "sagt der Bot nichts über seine Versuche, steht auch nichts im Verlauf: vielleicht war nur die Datenbank weg", w.log("bot"));
  w.later(30 * 24 * HOUR); const t = Date.now(); await w.beat({ ...FULL, lost: Array.from({ length: 1000 }, (_, i) => [t - (999 - i) * 13 * MIN - 1000, 0]) }); ok(w.log("bot").length <= 41 && w.log("bot").at(-1).state === "ok", "der Bot kommt immer nur kurz: der Verlauf bleibt klein", w.log("bot").length);
  { const { batch } = w.db, most = []; w.env.ACCOUNTS_DB = { ...w.db, batch: l => { most.push(l.length); return batch(l); } }; w.later(30 * 24 * HOUR); const t = Date.now(); const r = await w.beat({ ...FULL, lost: Array.from({ length: 1500 }, (_, i) => [t - (1500 - i) * 7 * MIN, i % 6 < 3 ? 503 : i % 12 < 9 ? 0 : 500]).filter((x, i) => i % 9 > 1) }); ok(r.s === 200 && Math.max(...most) <= 30, "auch nach vielen Lücken und Ausfällen höchstens 30 Anweisungen auf einmal: D1 erlaubt 50 je Aufruf, und die Prüfung des Tokens braucht auch welche", [r, most]); w.env.ACCOUNTS_DB = w.db; }
}
{ // Bis sich der Bot nach einem Ausfall der Datenbank wieder meldet, hat schon jemand nachgesehen und einen Wechsel eingetragen
  const w = world(); await w.beat(FULL); await w.get(); w.later(5 * HOUR); w.fail.size = 352e6; await w.get(); const now = Date.now(); w.later(2 * MIN); await w.beat({ ...FULL, lost: lost(5 * HOUR, 0, 503) }); const l = w.log("db"), s = await w.get();
  ok(l.map(x => x.state).join() === "ok,down,ok,warn" || l.map(x => x.state).join() === "ok,down,warn,ok", "der Ausfall der Datenbank steht trotzdem im Verlauf, an der richtigen Stelle", l);
  ok(s.j.log.some(x => x.part === "db" && x.state === "down" && x.to), "und in der Liste", s.j.log);
}
{ // Datenbank eben wieder da, der Bot hat sich noch nicht gemeldet: bis dahin fehlt sein Zeichen, aber es kommt kein Ausfall des Bots in den Verlauf
  const w = world(); await w.beat(FULL); await w.get(); w.later(5 * HOUR); let s = await w.get(); ok(st(s.p.bot) === "down/silent" && s.p.bot.since === s.p.bot.at && s.j.log.length === 1 && s.j.log[0].part === "bot" && s.j.log[0].to === null, "gleich nach einem Ausfall der Datenbank: kein Lebenszeichen, seit dem letzten", s.j);
  await w.beat({ ...FULL, lost: lost(5 * HOUR - 5 * MIN, 0, 503) }); s = await w.get(); ok(s.j.state === "ok" && s.j.log.length === 1 && s.j.log[0].part === "db" && w.log("bot").length === 1, "mit seinem nächsten Zeichen ist klar, dass es die Datenbank war", [s.j.log, w.log("bot")]);
}
{ // Alles auf einmal langsam: Lesen, Seiten, und das Speichern hängt. Seite und Alarm warten 15 Sekunden, dann hielten sie den Status-Dienst für tot
  const w = world(), slow = ms => new Promise(r => setTimeout(r, ms)), { fetch } = w.env.ASSETS; await w.beat(FULL); const neu = await import("../../chat-api/status.js?langsam"), write = q => /^\s*(INSERT|UPDATE|DELETE|CREATE)/i.test(q.sql), t0 = Date.now();
  const x = await neu.check({ ...w.env, ASSETS: { fetch: async r => { await slow(r.method === "HEAD" ? 0 : 6000); return fetch(r); } }, ACCOUNTS_DB: { prepare: w.db.prepare, batch: async l => { if (l.some(write)) return never; await slow(4000); return w.db.batch(l); } } }, "https://x"), ms = Date.now() - t0;
  ok(ms < 12500 && st(x.parts.find(p => p.id === "db")) === "down/no_answer" && st(x.parts.find(p => p.id === "bot")) === "ok/ok", `Lesen dauert vier Sekunden, Seiten sechs, Speichern hängt: Antwort nach ${(ms / 1000).toFixed(1)} s, und die Datenbank ist der Grund`, [ms, x.parts]);
}
{ // Web-Chat
  const w = world(); let s = await w.get({ e: { ...w.env, CHAT_OFF: "1" } }); ok(st(s.p.chat) === "warn/off", "Web-Chat abgeschaltet: Hinweis, kein Ausfall", s.p.chat);
  s = await w.get({ e: { ...w.env, ANTHROPIC_API_KEY: "" } }); ok(st(s.p.chat) === "down/no_key" && !/ANTHROPIC|"test"/.test(s.t), "Web-Chat ohne Schlüssel: geht nicht", s.p.chat);
}
{ // Ein einzelner Hänger ist kein Ausfall, und eine langsame Antwort auch nicht
  const w = world(), { fetch } = w.env.ASSETS, slow = ms => new Promise(r => setTimeout(r, ms)); await w.beat(FULL); let n = 0, k = 0;
  const [a, b, c] = await Promise.all([{ ASSETS: { fetch: r => new URL(r.url).pathname === "/peak/" && r.method === "HEAD" && !n++ ? never : fetch(r) } }, { ACCOUNTS_DB: { prepare: w.db.prepare, batch: l => k++ ? w.db.batch(l) : never } }, { ASSETS: { fetch: async r => { if (new URL(r.url).pathname === "/cc/") await slow(3000); return fetch(r); } } }].map(async e => w.get({ e: { ...w.env, ...e } })));
  ok(n === 2 && st(a.p.hub) === "ok/ok" && k > 1 && st(b.p.db) !== "down/no_answer" && st(c.p.hub) === "ok/ok" && w.log("hub").length === 1, "eine Anfrage hängt einmal, oder eine Seite braucht drei Sekunden: kein Ausfall", [n, a.p.hub, k, b.p.db, c.p.hub, w.log("hub")]);
}
{ const w = world(), { fetch } = w.env.ASSETS; let n = 0; const s = await w.get({ e: { ...w.env, ASSETS: { fetch: r => new URL(r.url).pathname === "/cc/" && r.method === "HEAD" && !n++ ? new Response("", { status: 503 }) : fetch(r) } } }); ok(n === 2 && st(s.p.hub) === "ok/ok", "eine Seite antwortet einmal mit 503: kein Ausfall", [n, s.p.hub]); }
{ // Hub-Seite
  const w = world({ files: { "/cc/": undefined } }); let s = await w.get(); ok(st(s.p.hub) === "down/page", "fehlt eine Hauptseite: Hub gestört", s.p.hub);
  w.site["/cc/"] = new Error("weg"); s = await w.get(); ok(s.s === 200 && st(s.p.hub) === "down/page", "auch wenn das Holen einen Fehler wirft", s.p.hub);
}

// ---------- Simulator-Version ----------
{ const w = world(); await w.beat(FULL); await w.get(); const n = w.hits.filter(h => h.startsWith("GET")).length;
  await w.get(); await w.get(); ok(n === 3 && w.hits.filter(h => h.startsWith("GET")).length === 3, "die großen Seiten liest der Hub nur, wenn sie sich geändert haben", w.hits);
  w.site["/peak/"] = ["HFH.VERSION = '4.63.293';", "p2"]; let s = await w.get();
  ok(st(s.p.sim) === "warn/differs" && s.p.sim.v.peak === "4.63.293" && s.p.sim.v.cc === V, "Peak-Seite zeigt eine andere Version: Hinweis", s.p.sim);
  w.site["/peak/"] = [`HFH.VERSION = '${V}';`, "p3"]; s = await w.get(); ok(st(s.p.sim) === "ok/ok", "wieder gleich: in Ordnung", s.p.sim);
  // neuer Kern: der Bot bekommt ihn in einem eigenen Schritt und hat dafür einen Tag Zeit
  const N = "4.63.323"; w.site["/cc/"] = [`HFH.VERSION = '${N}';`, "c9"]; w.site["/peak/"] = [`HFH.VERSION = '${N}';`, "p9"]; w.site["/sim/core/manifest.json"] = [`{"version": "${N}"}`, "m9"];
  s = await w.get(); ok(st(s.p.sim) === "ok/bot_soon" && s.p.sim.v.bot === V && s.p.sim.v.core === N, "neuer Simulator, Bot noch nicht umgestellt: in Ordnung, mit Vermerk", s.p.sim);
  w.later(23 * HOUR); await w.beat(FULL); s = await w.get(); ok(st(s.p.sim) === "ok/bot_soon", "nach 23 Stunden noch immer", s.p.sim);
  w.later(2 * HOUR); await w.beat(FULL); s = await w.get(); ok(st(s.p.sim) === "warn/differs", "nach einem Tag: Hinweis", s.p.sim);
  await w.beat({ ...FULL, sim: N }); s = await w.get(); ok(st(s.p.sim) === "ok/ok" && s.p.sim.v.bot === N, "Bot umgestellt: in Ordnung", s.p.sim);
  await w.beat({ v: "1" }); s = await w.get(); ok(st(s.p.sim) === "ok/ok", "meldet der Bot keine Version, zählen nur die Seiten", s.p.sim);
  await w.beat(FULL); await w.get(); w.later(25 * HOUR); await w.beat({ ...FULL, sim: V }); s = await w.get(); ok(st(s.p.sim) === "warn/differs", "der Bot hat seit über einem Tag die alte Version: Hinweis", s.p.sim);
  w.later(20 * MIN); s = await w.get(); ok(st(s.p.sim) === "unknown/old" && s.p.sim.v.bot === null && w.log("sim").at(-1).state === "warn", "dann schweigt er: behoben ist der Unterschied damit nicht, und so steht es auch nicht im Verlauf", [s.p.sim, w.log("sim")]);
  await w.beat({ ...FULL, sim: N }); w.later(20 * MIN); s = await w.get(); ok(st(s.p.sim) === "ok/ok" && s.p.sim.v.bot === null, "hatte er zuletzt die richtige Version, ist alles gleich, auch wenn er schweigt", s.p.sim);
  await w.beat({ v: "1" }); w.site["/peak/"] = ["<html>umgebaut", "p10"]; s = await w.get(); ok(st(s.p.sim) === "ok/ok" && s.p.sim.v.peak === null, "Version nicht zu finden: kein Fehlalarm", s.p.sim);
}
{ // Alle 20 Stunden kommt ein neuer Kern, und der Bot bleibt stehen: sein Tag zählt ab dem ersten, nicht ab dem letzten
  const w = world(), set = n => { const v = "4.64." + n; for (const [p, body] of [["/cc/", `HFH.VERSION = '${v}';`], ["/peak/", `HFH.VERSION = '${v}';`], ["/sim/core/manifest.json", `{"version": "${v}"}`]]) w.site[p] = [body, `n${n}-${p}-${worlds}`]; return v; }, seen = [];
  await w.beat(FULL); await w.get(); for (let i = 1; i < 4; i++) { set(i); await w.beat(FULL); seen.push(st((await w.get()).p.sim)); w.later(20 * HOUR); } await w.beat(FULL); seen.push(st((await w.get()).p.sim));
  await w.beat({ ...FULL, sim: "4.64.2" }); seen.push(st((await w.get()).p.sim)); await w.beat({ ...FULL, sim: "4.64.3" }); seen.push(st((await w.get()).p.sim)); w.later(30 * HOUR); set(4); await w.beat({ ...FULL, sim: "4.64.3" }); seen.push(st((await w.get()).p.sim));
  ok(seen.join() === "ok/bot_soon,ok/bot_soon,warn/differs,warn/differs,ok/bot_soon,ok/ok,ok/bot_soon", "der Bot bleibt stehen, während jeden Tag ein neuer Kern kommt: nach einem Tag ein Hinweis. Rückt er nach, beginnt sein Tag neu", seen);
}
{ // Peak-Seite hat eine andere Version, und beim nächsten Mal lässt sie sich nicht lesen
  const w = world(), { fetch } = w.env.ASSETS; await w.beat(FULL); await w.get(); w.site["/peak/"] = ["HFH.VERSION = '4.63.293';", "px1-" + worlds]; let s = await w.get(); const one = st(s.p.sim);
  w.site["/peak/"] = [`HFH.VERSION = '${V}';`, "px2-" + worlds]; w.env.ASSETS = { fetch: async r => r.method === "GET" && new URL(r.url).pathname === "/peak/" ? new Response("kaputt", { status: 500 }) : fetch(r) }; s = await w.get(); const two = st(s.p.sim); w.env.ASSETS = { fetch }; s = await w.get();
  ok(one === "warn/differs" && two === "unknown/old" && st(s.p.sim) === "ok/ok" && w.log("sim").map(x => x.state).join() === "ok,warn,ok", "lässt sich eine Seite nicht lesen, gilt ihr letzter Stand: der Unterschied ist erst behoben, wenn sie es zeigt", [one, two, st(s.p.sim), w.log("sim")]);
}
{ // eine neue Instanz bei Cloudflare weiß noch nichts, die Datenbank schon
  const w = world(), one = await import("../../chat-api/status.js?eins"), two = await import("../../chat-api/status.js?zwei"), reads = () => w.hits.filter(h => h.startsWith("GET")).length;
  await one.check(w.env, "https://x"); const n = reads(), s = await two.check(w.env, "https://x");
  ok(n === 3 && reads() === 3 && s.parts.find(p => p.id === "sim").v.peak === V, "eine neue Instanz nimmt die Versionen aus der Datenbank, statt die Seiten zu lesen", w.hits);
}
{ // Eine Seite antwortet beim Lesen einmal mit einem Fehler. Das darf nicht als „hat keine Version“ hängen bleiben, sonst wäre der Vergleich bis zum nächsten Live-Stellen aus
  for (const [path, k] of [["/sim/core/manifest.json", "core"], ["/peak/", "peak"]]) {
    const w = world(), { fetch } = w.env.ASSETS; let broken = true; await w.beat(FULL);
    w.env.ASSETS = { fetch: async r => broken && r.method === "GET" && new URL(r.url).pathname === path ? new Response("kaputt", { status: 500 }) : fetch(r) };
    const f = await import("../../functions/api/status.js?r" + k), see = () => { f.mem.out = null; return w.get({ f: f.onRequest }); }; let s = await see(); const first = s.p.sim.v[k]; broken = false; s = await see(); const t = await w.get();
    ok(first === null && s.p.sim.v[k] === V && t.p.sim.v[k] === V, `${path} lässt sich einmal nicht lesen: beim nächsten Mal steht die Version wieder da`, [first, s.p.sim, t.p.sim]);
  }
}
{ // die Seite kommt in vielen kleinen Stücken an
  const bits = new TextEncoder().encode("ä".repeat(500) + `HFH.VERSION = '${V}';` + "x".repeat(500)), w = world();
  const { fetch } = w.env.ASSETS; w.env.ASSETS = { fetch: async r => new URL(r.url).pathname !== "/cc/" || r.method === "HEAD" ? fetch(r)
    : new Response(new ReadableStream({ start(c) { for (let i = 0; i < bits.length; i += 7) c.enqueue(bits.slice(i, i + 7)); c.close(); } })) };
  ok((await w.get()).p.sim.v.cc === V, "Version steht über mehrere Stücke verteilt: trotzdem gefunden");
}
{ // die echten Dateien des Repos: hier fällt auf, wenn die Versionsnummer an einer Stelle anders geschrieben wird
  const read = f => readFileSync(new URL("../../" + f, import.meta.url), "utf8"), core = JSON.parse(read("sim/core/manifest.json")).version;
  const w = world({ files: { "/cc/": [read("cc/index.html"), "a"], "/peak/": [read("peak/index.html"), "b"], "/sim/core/manifest.json": [read("sim/core/manifest.json"), "c"] } }), s = await w.get();
  ok(s.p.sim.v.core === core && s.p.sim.v.cc === core && s.p.sim.v.peak === core && st(s.p.sim) === "ok/ok", `CC-Seite und Peak-Seite zeigen die Version des Kerns (${core})`, s.p.sim);
}

// ---------- genau ein Eintrag je Wechsel ----------
{ // Zwei Aufrufe zur selben Zeit, und der etwas spätere schreibt zuerst
  const w = world(), { check } = await import("../../chat-api/status.js?reihe"), t = Date.now(); await w.beat(FULL); await check(w.env, "https://x", t); w.site["/cc/"] = undefined;
  await check(w.env, "https://x", t + 60100); await check(w.env, "https://x", t + 60000); w.site["/cc/"] = [`HFH.VERSION = '${V}';`, "c2-" + worlds]; await check(w.env, "https://x", t + 120100); const s = await check(w.env, "https://x", t + 120000);
  ok(w.log("hub").map(x => x.state).join() === "ok,down,ok" && s.log.filter(x => x.part === "hub").length === 1, "der spätere schreibt zuerst: trotzdem ein Eintrag je Wechsel", w.log("hub"));
}
{ const w = world(); await w.beat(FULL); await many(30, () => w.get());
  ok(["hub", "db", "chat", "bot", "srv_gl", "srv_jp", "sim", "err"].every(k => w.log(k).length === 1), "30 Aufrufe zur selben Zeit in 30 Instanzen: ein Anfangseintrag je Teil", w.dump());
  w.later(40 * MIN); const rs = await many(30, () => w.get()); ok(w.log("bot").length === 1 && rs.every(s => st(s.p.bot) === "down/silent" && s.j.log.filter(l => l.part === "bot" && l.to === null).length === 1), "30 sehen den Ausfall des Bots zugleich: bei allen läuft er noch, gespeichert wird er erst mit seinem Ende", rs[0].j.log);
  await Promise.all([...Array(5)].flatMap(() => [w.beat(FULL), w.get(), w.get()])); const s = await w.get();
  ok(w.log("bot").map(x => x.state).join() === "ok,down,ok" && s.j.log.filter(l => l.part === "bot").length === 1 && s.j.log[0].to, "Bot meldet sich mehrfach, während andere nachsehen: ein Eintrag mit Anfang und Ende", w.log("bot"));
}
{ const w = world(); await w.beat(FULL); w.later(90 * MIN); await w.beat(FULL); const l = w.log("bot");
  ok(l.map(x => x.state).join() === "ok,down,ok" && l[2].at - l[1].at > 89 * MIN && l[2].at - l[1].at < 91 * MIN, "niemand hat nachgesehen: das nächste Zeichen trägt den Ausfall nach, mit richtiger Dauer", l);
  await w.beat(FULL); w.later(5 * MIN); await w.beat(FULL); ok(w.log("bot").length === 3, "normale Abstände: keine Einträge");
}
{ // begrenzte Größe, ein flatternder Teil verdrängt die anderen nicht
  const w = world(); await w.beat(FULL); w.later(HOUR); await w.beat(FULL);
  for (let i = 0; i < 130; i++) await w.beat({ ...FULL, servers: [{ id: "gl", up: true }, { id: "jp", up: i % 2 === 1 }] });
  const n = w.raw.prepare(`SELECT COUNT(*) AS n FROM status_log`).get().n, s = await w.get();
  ok(w.log("srv_jp").length <= 41 && n < 60 && w.log("bot").length === 3, "Verlauf bleibt klein (" + n + " Einträge), Einträge der anderen Teile bleiben", n);
  ok(s.all.j.log.filter(l => l.part === "srv_jp").length === 20 && s.j.log.some(l => l.part === "bot") && s.t.length < 9000, "die Liste nennt je Teil höchstens 20 Ausfälle, und jeder Teil kommt darin vor", [s.j.log.length, s.t.length]);
}

// ---------- own: was der Alarm ohne Anmeldung über die Server erfährt ----------
{ const srv = (id, state, since = null, code = state) => ({ id: "srv_" + id, state, code, since }), out = (parts, log = []) => forAll({ at: 9, state: "?", parts: [{ id: "hub", state: "ok" }, ...parts], log, more: { bot: 1 } }), o = (id, from, to) => ({ part: "srv_" + id, state: "down", code: "closed", from, to });
  let x = out([srv("gl", "down", 40, "closed"), srv("jp", "ok")], [o("gl", 40, null), o("jp", 15, 30), o("gl", 10, 20), { part: "bot", state: "down", from: 1, to: 2 }]);
  ok(JSON.stringify(x.own) === '[{"state":"down","since":40,"log":[{"from":40,"to":null},{"from":10,"to":20}]},{"state":"ok","since":null,"log":[{"from":15,"to":30}]}]' && x.log.length === 1 && x.parts.length === 1 && x.state === "ok" && !x.more, "je Server ein Eintrag in fester Reihenfolge, ohne Namen und ohne Grund", x);
  ok(out([srv("gl", "unknown", null, "none"), srv("jp", "unknown", null, "no_bot")]).own.map(x => x.state).join() === "none,unknown" && !out([]).own.length, "niemand meldet ihn: none, der Bot schweigt: unknown");
  x = out([srv("gl", "down", 40)], null); ok(x.log === null && x.own[0].since === 40 && !x.own[0].log.length, "Verlauf nicht lesbar: der Beginn steht trotzdem da", x);
}

// ---------- Vorschau eines Branches: sie kann dieselbe Datenbank haben, gehört aber nicht in den Verlauf des Hubs ----------
{ const w = world(), HUB = "https://fly-high-hub.pages.dev", TRY = "https://neuer-stand.fly-high-hub.pages.dev", jobs = [];
  await w.beat(FULL); await w.get({ at: HUB }); w.later(11 * MIN); const before = w.dump(), cc = w.site["/cc/"];
  w.site["/cc/"] = ["HFH.VERSION = '9.9.9';", "vorschau"]; const e = { ...w.env, ANTHROPIC_API_KEY: "" }, v = await import("../../functions/api/status.js?v"), see = () => { v.mem.out = null; return w.get({ f: v.onRequest, at: TRY, e }); };
  let s = await see(); ok(st(s.p.chat) === "down/no_key" && st(s.p.sim) === "warn/differs" && s.p.sim.v.cc === "9.9.9" && st(s.p.bot) === "ok/ok" && s.p.bot.since && s.j.log.length === 0 && s.j.first, "Vorschau: zeigt ihren eigenen Zustand und den Verlauf des Hubs", s.j);
  w.fail.on = /./; await see(); w.fail.on = null; s = await see();
  ok(st(s.p.db) === "ok/ok" && w.dump() === before, "sie schreibt nichts hinein, auch keinen Ausfall", w.dump());
  const hit = async at => { await schutz({ env: w.env, waitUntil: p => jobs.push(p), request: new Request(at + "/api/acct/me"), next: async () => new Response("", { status: 500 }) }); await Promise.all(jobs); return w.raw.prepare(`SELECT SUM(n) AS n FROM status_err`).get().n; };
  ok(await hit(TRY) === null && await hit(HUB) === 1 && await hit("https://hub.example") === 2, "ihre Fehler zählen nicht, die der Hauptadresse und einer eigenen Adresse schon");
  s = await w.get({ at: "https://hub.example" }); ok(w.log("sim").map(x => x.state).join() === "ok,warn", "dieselbe Beobachtung auf der Hauptadresse steht im Verlauf", w.log("sim")); w.site["/cc/"] = cc;
}

// ---------- Fehler der Dienste zählen ----------
{ const w = world(), jobs = []; await w.get(); await w.beat(FULL);
  let who = 0; const call = (path, res, e = w.env, ip = "2001:db8:0:" + (++who).toString(16) + "::1") => schutz({ env: e, waitUntil: p => jobs.push(p), request: new Request("https://x" + path, { headers: { "cf-connecting-ip": ip } }), next: async () => { if (res instanceof Error) throw res; return res; } });
  const same = Response.json({ error: "server" }, { status: 500 });
  ok(await call("/api/acct/me", same) === same, "die Antwort des Dienstes geht unverändert durch");
  await call("/api/client/tests?u=geheim", new Response("", { status: 502 })); await call("/api/client/cap/abc123def", new Response("", { status: 500 }));
  await call("/api/share/xk3f9q2", new Error("kaputt")); await call("/api/zufall/12345", new Response("", { status: 500 }));
  for (const status of [200, 304, 400, 404, 429, 503, 507]) await call("/api/com/list", new Response(null, { status }));
  await Promise.all(jobs); const rows = w.raw.prepare(`SELECT grp, n FROM status_err ORDER BY grp`).all().map(r => r.grp + ":" + r.n).join();
  ok(rows === "acct:1,client:1,client/tests:1,other:1,share:1", "gezählt je Gruppe: nur echte Fehler, keine Kennungen aus der Adresse", rows);
  let s = await w.get(); ok(s.p.err.n === 5 && st(s.p.err) === "ok/ok", "fünf Fehler: Zahl steht da, noch kein Hinweis", s.p.err);
  // Kaputte Anfragen lassen manche Dienste mit 500 antworten. Ein Einzelner soll damit keinen Hinweis und keine Mail auslösen können
  jobs.length = 0; await many(60, i => call("/api/com/list", new Response("", { status: 500 }), w.env, "2001:db8:ffff:1::" + i.toString(16))); await Promise.all(jobs); s = await w.get();
  ok(s.p.err.n === 10 && st(s.p.err) === "ok/ok", "60 Fehler von einem Anschluss: höchstens fünf am Tag zählen", s.p.err); w.raw.exec(`DELETE FROM status_err WHERE grp = 'com'`);
  jobs.length = 0; await many(60, () => call("/api/com/list", new Response("", { status: 500 }))); await Promise.all(jobs); s = await w.get();
  ok(s.p.err.n === 65 && st(s.p.err) === "warn/many", "viele Fehler zur selben Zeit: alle gezählt, Hinweis", s.p.err);
  jobs.length = 0; await many(400, () => call("/api/com/list", new Response("", { status: 500 }))); await Promise.all(jobs);
  const n = w.raw.prepare(`SELECT n FROM status_err WHERE grp = 'com'`).get().n; s = await w.get(); ok(n === 200 && s.p.err.min === true, "Obergrenze je Stunde und Gruppe: " + n + ", die Anzeige sagt „mindestens“", s.p.err);
  // ein neuer Dienst soll in Emders Übersicht mit Namen stehen und nicht unter „other“
  const names = readdirSync(new URL("../../functions/api", import.meta.url), { recursive: true }).map(f => String(f).replaceAll("\\", "/")).filter(f => f.endsWith(".js") && !f.startsWith("_")).map(f => f.replace(/(\/\[\[path\]\])?\.js$/, ""));
  const v = world(); await v.get(); for (const d of names) await call("/api/" + d + "/x", new Response("", { status: 500 }), v.env); await Promise.all(jobs);
  const lost = names.filter(d => !v.raw.prepare(`SELECT 1 FROM status_err WHERE grp = ?`).get(d)); ok(names.length > 20 && !lost.length, `jeder der ${names.length} Dienste wird unter seinem Namen gezählt` + (lost.length ? ". In GROUPS (chat-api/status.js) eintragen: " + lost.join(", ") : ""));
  w.raw.exec(`UPDATE status_err SET hour = hour - 23`); s = await w.get(); ok(s.p.err.n === 205, "vor 23 Stunden: zählt noch", s.p.err);
  w.raw.exec(`UPDATE status_err SET hour = hour - 1`); s = await w.get(); ok(s.p.err.n === 0 && st(s.p.err) === "ok/ok", "älter als 24 Stunden: zählt nicht mehr", s.p.err);
}
{ // Zählen darf nie stören
  const bad = Response.json({ error: "server" }, { status: 500 }), req = () => new Request("https://x/api/acct/me"), jobs = [];
  // Wer auf STUCK wartet, wartet für immer. Lief von oben noch etwas nebenher, kommt je nach Los ein zweiter Auftrag dazu, der Verbrauch der Datenbank (due in
  // chat-api/quota.js). Er wird hier nie fertig
  const done = await Promise.race([schutz({ request: req(), env: { ACCOUNTS_DB: STUCK }, waitUntil: p => jobs.push(p), next: async () => bad }), new Promise(r => setTimeout(r, 20e3))]);
  ok(done === bad && [1, 2].includes(jobs.length), "hängt die Datenbank, wartet niemand auf das Zählen", { done: !!done, jobs: jobs.length }); jobs.length = 1;
  ok(await schutz({ request: req(), next: async () => bad }) === bad, "ohne Einstellungen und ohne waitUntil geht die Antwort durch");
  ok(await schutz({ request: req(), env: { ACCOUNTS_DB: { prepare() { throw new Error("weg"); }, batch() { throw new Error("weg"); } } }, waitUntil: p => jobs.push(p), next: async () => bad }) === bad, "Datenbank wirft: Antwort geht durch");
  ok(await schutz({ request: req(), env: { ACCOUNTS_DB: {} }, waitUntil: () => { throw new Error("zu spät"); }, next: async () => bad }) === bad, "waitUntil wirft: Antwort geht durch");
  ok((await Promise.allSettled(jobs)).every(r => r.status === "fulfilled"), "das Zählen selbst wirft nie einen Fehler");
}

// ---------- Einzelheiten nur für Emder, Zwischenspeicher, Kosten ----------
{ const w = world(); await accounts(w);
  await w.beat(FULL); w.raw.exec(`INSERT INTO status_err VALUES (${Math.floor(Date.now() / HOUR)}, 'acct', 3)`); const f = await fresh();
  let s = await w.get({ f }); ok(!s.j.more && /public/.test(s.h.get("cache-control")) && /max-age=\d+/.test(s.h.get("cache-control")), "Besucher: keine Einzelheiten, kurz zwischenspeicherbar", s.h.get("cache-control"));
  for (const c of ["spieler-sitzung", "alte-sitzung", "erfunden"]) { s = await w.get({ f, h: { cookie: "hfh_s=" + c } }); ok(s.s === 200 && !s.j.more, `Sitzung „${c}“: keine Einzelheiten`, s.t); }
  s = await w.get({ f, h: { cookie: "hfh_s=admin-sitzung" } });
  ok(s.j.parts.length === 8 && s.j.more.names[s.j.parts[5].id] === "Server Japan" && !s.j.own, "Emder angemeldet: alle Teile, die Server mit Namen", s.j);
  ok(s.j.more && s.j.more.bot.v === "1.0" && s.j.more.bot.jobs["match guess"] > 0 && s.j.more.bot.start > 0 && s.j.more.db.size === 100e6 && s.j.more.err[0].grp === "acct" && s.j.more.err[0].n === 3, "Emder angemeldet: Bot-Stand, Läufe, Größe, Fehler je Gruppe", s.j.more);
  ok(/no-store/.test(s.h.get("cache-control")) && /private/.test(s.h.get("cache-control")), "seine Antwort wird nirgends zwischengespeichert", s.h.get("cache-control"));
  s = await w.get({ f }); ok(!s.j.more && !/match guess/.test(s.t), "der nächste Besucher bekommt wieder nur das Öffentliche", s.t);
  const t0 = Date.now(); s = await Promise.race([w.get({ f, h: { cookie: "hfh_s=admin-sitzung" }, e: { ...w.env, ACCOUNTS_DB: STUCK } }), new Promise(r => setTimeout(r, 6000, { t: "keine Antwort" }))]);
  ok(s.s === 200 && !s.j.more && Date.now() - t0 < 5000, "die Datenbank hängt genau beim Nachsehen, wer da fragt: Antwort ohne Einzelheiten statt nie", s.t);
  ok(s.j.who === "unknown" && /no-store/.test(s.h.get("cache-control")), "und sie sagt, dass sie nicht nachsehen konnte, wer da fragt", [s.j.who, s.h.get("cache-control")]);
  for (const [c, who] of [[undefined, undefined], ["hfh_s=spieler-sitzung", undefined], ["hfh_s=erfunden", undefined], ["hfh_s=admin-sitzung", undefined]]) { s = await w.get({ f, h: c ? { cookie: c } : {} }); ok(s.j.who === who, `${c || "ohne Anmeldung"}: nachgesehen, kein Vermerk`, s.j.who); }
  { const x = await import("../../functions/api/status.js?who"); w.fail.on = /./; s = await w.get({ f: x.onRequest, h: { cookie: "hfh_s=admin-sitzung" } }); const no = await w.get({ f: x.onRequest }); w.fail.on = null; ok(s.j.who === "unknown" && !no.j.who, "Datenbank weg: dasselbe, aber nur für jemanden mit Anmeldung", [s.j.who, no.j.who]); }
  { const x = await import("../../functions/api/status.js?nurlesen"); w.fail.on = /^\s*(INSERT|UPDATE|DELETE)/i; s = await w.get({ f: x.onRequest, h: { cookie: "hfh_s=admin-sitzung" } }); w.fail.on = null; ok(st(s.p.db) === "down/readonly" && s.j.more && s.j.parts.length === 8, "geht nur Speichern nicht: Emder sieht trotzdem alles", s.j); }
  const g = await fresh(); await w.get({ f: g }); w.count.n = 0; await many(20, () => w.get({ f: g })); ok(w.count.n === 0, "20 weitere Aufrufe kurz danach: keine Abfrage", w.count.n);
  const m = await import("../../functions/api/status.js?m"), see = () => w.get({ f: m.onRequest }); await see(); m.mem.out.at -= 25e3; const before = m.mem.out.at; w.count.n = 0;
  const rs = await many(30, see); ok(w.count.n <= 3 && rs.every(r => r.s === 200) && m.mem.out.at > before, "30 Aufrufe zugleich, Stand gerade abgelaufen: nur einer rechnet neu (" + w.count.n + " Abfragen)", w.count.n);
  m.mem.out.at -= 10 * MIN; const old = await many(5, see); ok(old.every(r => r.j.at > Date.now() - 5000), "ein alter Stand geht an niemanden mehr raus", old.map(r => r.j.at));
  { // Der erste braucht lange (Datenbank hängt), der zweite beginnt später und ist vorher fertig
    const x = await import("../../functions/api/status.js?spaet"), get = e => w.get({ f: x.onRequest, e }), a = get({ ...w.env, ACCOUNTS_DB: STUCK }); await new Promise(r => setTimeout(r, 50)); x.mem.busy = 0; const b = await get(), c = await a, d = await get();
    ok(st(b.p.db) === "ok/ok" && st(d.p.db) === "ok/ok" && d.j.at === b.j.at && st(c.p.db) === "ok/ok", "ein langsamer Aufruf überschreibt keinen neueren Stand", [b.p.db, c.p.db, d.p.db]); }
  w.count.n = 0; await w.get(); ok(w.count.n <= 4, "ein frischer Aufruf: höchstens 4 Abfragen (" + w.count.n + ")", w.count.n);
  ok((await w.get({ method: "POST" })).s === 405, "nur lesen");
  { const from = async o => (await w.get({ f, h: o ? { origin: o } : {} })).h.get("access-control-allow-origin"), two = "https://fly-high-hub.emder.workers.dev"; ok(await from(two) === two && await from("https://y.example") === null && await from() === null, "die zweite Adresse des Hubs darf die Antwort lesen, andere Seiten nicht"); }
}
console.log(fails ? `\n${fails} Fehler` : "\nalles ok"); process.exit(fails ? 1 : 0);
