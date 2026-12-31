// Eine kleine Welt für die Tests „Konto löschen“ (loeschen-test.mjs) und „alle Daten herunterladen“ (export-test.mjs), 23.12.2026.
// Anna, Bodo, Zoe und Emder benutzen über die echten Dienste alles, was der Hub kann, auch miteinander. Der eigene Name steht in jedem
// Text, den jemand schreibt: so fällt auf, wenn irgendwo etwas liegen bleibt.
//   const W = await welt();             Dienste direkt aufgerufen, D1 als node:sqlite (tools/client/d1.mjs), KI als Ersatz für fetch
//   const W = await welt({ base });     dieselbe Geschichte gegen die echte Cloudflare-Laufzeit, siehe loeschen-echt.mjs
// Neue Tabelle mit Daten von Leuten? Die Tests melden sie. Dann hier benutzen und in chat-api/konto.js eintragen.
import { ADMIN_H } from "../../chat-api/token.js";
import { gzipSync, gunzipSync } from "node:zlib";
import { readFileSync, readdirSync } from "node:fs";
import { fakeD1, sha256 } from "../client/d1.mjs";
import { onRequest as schutz } from "../../functions/api/_middleware.js";

const ROOT = new URL("../../", import.meta.url), DAY = 864e5;
export const BOT_KEY = "k".repeat(32), EMDER = "999999999999999999";
export const src = f => readFileSync(new URL(f, ROOT), "utf8");
export const js = dir => readdirSync(new URL(dir, ROOT), { recursive: true }).map(f => dir + "/" + String(f).replaceAll("\\", "/")).filter(f => f.endsWith(".js"));
/** Alle Tabellen, die irgendwo im Quelltext angelegt werden. */
export const tablesInCode = () => [...new Set([...js("functions"), ...js("chat-api")].flatMap(f => [...src(f).matchAll(/CREATE TABLE (?:IF NOT EXISTS )?(\w+)\s*\(/g)].map(m => m[1])))].sort();

// Testliste (client/tests/list.json) in klein: ein Match genügt, damit ein Test als bestätigt gilt
const LIST = { need: 1, half: 0.5, tiers: [], servers: [{ id: "gl", name: "Global", pool: "all", base: null }],
  items: ["s:1", "s:2"].map((k, i) => ({ k, t: "s", nm: "Karte " + i, ti: "Skill", pts: 10, g: "", j: "" })) };
const be32 = n => [n >>> 24, n >>> 16 & 255, n >>> 8 & 255, n & 255], chunk = (t, d) => [...be32(d.length), ...Buffer.from(t), ...d, 0, 0, 0, 0];
const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10, ...chunk("IHDR", [...be32(64), ...be32(64), 8, 6, 0, 0, 0]), ...chunk("IDAT", [1, 2, 3]), ...chunk("IEND", [])]);

export async function welt({ base = "" } = {}) {
  const W = { base: base || "https://x", late: [], broken: [] };
  if (!base) {
    const d1 = fakeD1({ slow: false }); Object.assign(W, d1);
    W.env = { ACCOUNTS_DB: d1.db, ANTHROPIC_API_KEY: "test", HFH_BOT_KEY: BOT_KEY, HELP_STABLE: "1.2.60", DISCORD_CLIENT_ID: "1", DISCORD_CLIENT_SECRET: "x", TESTS_VERIFY: "0",
      CLIENT_ADMINS: "d" + EMDER, CAP_ADMINS: "d" + EMDER, ASSETS: { fetch: async () => Response.json(LIST) } };
    globalThis.fetch = async url => {
      if (!String(url).startsWith("https://api.anthropic.com/")) throw new Error("fremde Adresse im Test: " + url);
      return Response.json({ stop_reason: "end_turn", content: [{ type: "text", text: '{"verdict":"ok","why":"test"}' }] });
    };
  }
  const raw = W.raw;
  /** SQL an den Diensten vorbei: hier direkt, in der echten Laufzeit über den Zugang, den loeschen-echt.mjs in die Kopie legt. */
  W.sql = base ? async (q, ...args) => { const r = await fetch(base + "/api/zz-sql", { method: "POST", body: JSON.stringify([[q, ...args]]) }); if (!r.ok) throw new Error(q + " → " + await r.text());
    return (await r.json())[0].map(z => Object.fromEntries(Object.entries(z).map(([c, v]) => [c, Array.isArray(v) ? Uint8Array.from(v) : v]))); } : async (q, ...args) => raw.prepare(q).all(...args);

  // ---------- Anfragen, wie Pages sie verteilt: genaue Datei zuerst, sonst das nächste [[path]].js, davor _middleware.js ----------
  const S = {};
  if (!base) for (const f of js("functions/api")) if (!f.includes("_middleware")) { const m = await import(new URL(f, ROOT)); S["/" + f.slice(10, -3)] = m.onRequest || m.onRequestPost; }
  const route = p => { if (S[p]) return [S[p], []]; for (let d = p; d; d = d.slice(0, d.lastIndexOf("/"))) if (S[d + "/[[path]]"]) return [S[d + "/[[path]]"], p.slice(d.length + 1).split("/").filter(Boolean)]; };
  /** Anfrage an einen Dienst. as = "web" (Cookie), "client" (Token), "bot" (Schlüssel) oder "" (niemand). → {s, t, j, b, h} */
  W.call = async (path, { who, as = "web", body, method, h = {} } = {}) => {
    const url = new URL(W.base + path), auth = as === "bot" ? { authorization: "Bearer " + BOT_KEY } : as === "client" ? { authorization: "Bearer " + who.tok }
      : as === "web" ? { origin: W.base, ...(who ? { cookie: "hfh_s=" + who.ses } : {}) } : {};
    const init = { method: method || (body == null ? "GET" : "POST"), redirect: "manual", headers: { "cf-connecting-ip": "9.9.9.9", "user-agent": "Mozilla/5.0", ...auth, ...h },
      body: body == null || typeof body === "string" || body instanceof Uint8Array ? body : JSON.stringify(body) };
    let r;
    if (base) r = await fetch(url, init);
    else { const request = new Request(url, init), [f, seg] = route(url.pathname); r = await schutz({ request, next: () => f({ env: W.env, params: { path: seg }, request, waitUntil: p => W.late.push(p) }) }); }
    const b = Buffer.from(await r.arrayBuffer()), t = b.toString(); let j = null; try { j = JSON.parse(t); } catch (e) { /* kein JSON */ }
    return { s: r.status, t, j, b, h: r.headers };
  };
  /** Wie call, merkt sich aber Fehlschläge: am Ende muss W.broken leer sein. */
  W.must = async (path, o) => { const r = await W.call(path, o); if (r.s >= 400) W.broken.push(`${path} ${JSON.stringify(o && o.body || "").slice(0, 70)} → ${r.s} ${r.t.slice(0, 80)}`); return r; };

  // ---------- Leute ----------
  await W.call("/api/acct/me");   // legt users und sessions an
  W.person = async (did, name, game) => {
    const p = { did, uid: "d" + did, name, game, ses: "s".repeat(20) + did };
    await W.sql(`INSERT INTO users (id, name, avatar, created, seen) VALUES (?, ?, ?, ?, ?)`, p.uid, name, did + "/" + "ab".repeat(16), Date.now() - 30 * DAY, Date.now());
    await W.sql("CREATE TABLE IF NOT EXISTS access_rules(uid TEXT PRIMARY KEY, config TEXT NOT NULL, rev INTEGER NOT NULL)");
    await W.sql("CREATE TABLE IF NOT EXISTS sim_access_role(uid TEXT PRIMARY KEY,until_ms INTEGER NOT NULL)");
    await W.sql("INSERT INTO access_rules(uid,config,rev) VALUES (?, ?, 1)",p.uid,'{"flags":{}}');
    await W.sql("INSERT INTO sim_access_role(uid,until_ms) VALUES (?, ?)",p.uid,Date.now()+1000);
    await W.sql(`INSERT INTO sessions (th, uid, created, expires) VALUES (?, ?, ?, ?)`, await sha256(p.ses), p.uid, Date.now(), Date.now() + 180 * DAY);
    const link = async () => { const l = (await W.must("/api/client/link/start", { as: "", body: { v: 2 } })).j; await W.must("/api/client/link/approve", { who: p, body: { code: l.code, k: new URL(l.url).searchParams.get("k") } }); return l; };
    const l = await link(); p.tok = (await W.must("/api/client/link/poll", { as: "", body: { code: l.code, secret: l.secret, label: "PC von " + name } })).j.token;
    p.open = (await link()).code;   // ein zweites Gerät, freigegeben, aber nie abgeholt
    p.code = (await W.must("/api/client/social", { who: p, as: "client" })).j.me.code;
    p.marks = [did, name, game, p.code, p.open, await sha256(p.ses), await sha256(p.tok)];
    return p;
  };
  const cl = (x, f, body, o) => W.must("/api/client/" + f, { who: x, as: "client", body, ...o }), web = (x, f, body, o) => W.must("/api/" + f, { who: x, body, ...o });
  const bot = (f, body) => W.must("/api/bot" + f, { as: "bot", body }), PUT = { method: "PUT" }, soon = () => Math.floor(Date.now() / 1000) + 3600;
  W.cl = cl; W.web = web; W.bot = bot;
  W.friends = async (a, b) => { await cl(a, "social", { op: "add", code: b.code }); await cl(b, "social", { op: "accept", code: a.code }); };

  /** x benutzt alles, y ist mit x befreundet. n = Nummer der Person (für Werte, die sich unterscheiden sollen). */
  W.alles = async (x, y, n) => {
    const T = s => s + " " + x.name, g = { region: "gl", game_uid: x.game };
    await web(x, "acct/sync", { items: [{ k: "hfh-cc-sim-v1:profiles", v: T("Karten") }, { k: "hfh:own", v: `{"chars":[${n}]}` }, { k: "hfh:alt", v: null }] });
    await web(x, "acct/backups", { label: T("Sicherung"), data: { a: T("alter Stand") } });
    await cl(x, "profile", { ...g, name: x.name, cos: { name_color: "#112233" } }, PUT);
    await cl(x, "konto", { ...g, instance: T("LD"), name: x.name, cap: { hfhcap: 1, t: 1, msgs: { "0901": "AAEC" } } }, PUT);
    await cl(x, "coach", { v: 1, ...g, teams: [{ n: 1, name: T("Team"), mode: "cc", before: { score: 1 }, after: { score: 2 }, changes: [] }] }, PUT);
    await cl(x, "board", { kind: "cc", ...g, value: 1000 + n }, PUT); await cl(x, "board", { kind: "club", ...g, club: "777", join: true }, PUT);
    await cl(x, "board?review=1", { kind: "review", ...g, value: 1000 + n, t: Date.now(), subs: [], replay: [[1, true, 5, 1101, [], [], false, []]] }, PUT);
    await W.sql(`INSERT INTO client_badges (uid, data) VALUES (?, ?)`, x.uid, `{"list":[{"k":"war","name":"Club Wars ${n}"}]}`);
    await cl(x, "people", { op: "save", bio: T("Bio"), vis: "friends", show: {} }); await cl(x, "people?up=pic", PNG);
    await cl(x, "social", { op: "presence", state: "match", detail: T("spielt") }); await cl(x, "social", { op: "invite", code: y.code, note: T("komm") });
    for (const room of ["main", "help", "friends", y.code]) await cl(x, "chat", { op: "send", room, body: T(room === y.code ? "privat" : "Nachricht") });
    await cl(x, "help", { client: { version: "1.2.60" }, question: T("warum") });
    const fb = (await cl(x, "feedback", { text: "Bitte mehr davon " + n, kind: "idea", report: T("Bericht") })).j; await web(W.emder, "client/feedback", { op: "status", id: fb.id, status: "read", note: T("Danke") });
    await cl(x, "remind", { v: 1, ...g, list: [{ k: "peak:1", at: soon(), title: "Peak", text: T("offen") }] }, PUT);
    const cg = { region: "gl", game_uid: x.game, club: "771" }, sec = Math.floor(Date.now() / 1000);
    await cl(x, "scenes", { op: "add", ...cg, kind: "club", topic: "receive", title: T("Szene"), body: T("Lage"), options: ["a", "b"], solution: 0, why: T("Grund") });
    await cl(x, "scenes", { op: "topic", ...cg, topic: "receive" });
    await cl(x, "accuracy", { region: "gl", sim: "1", made: sec - 100, played: sec - 10, p10: 1, mean: 2, p90: 3, score: 2, mh: "ab".repeat(8) + n });
    await bot("/link", { discord: x.did, on: true, compare: true }); await bot("/rank", { discord: x.did, on: true });
    await cl(x, "tests", { op: "status", capture: 1, simdata: 1, rewards: 1, srv: "gl", ver: "1.2.60" });
    // ein Match hochladen, melden, prüfen lassen: das gibt Punkte
    const mh = (Date.now() + n).toString(16).padStart(64, "0"), sim = (await W.must("/api/client/simdata", { as: "", body: new Uint8Array(gzipSync('{"hfhsim":1,"kind":"cc"}\n{"mid":771}')), h: { "content-type": "application/gzip", "x-hfh-kind": "cc", "x-hfh-match": mh } })).j;
    await cl(x, "tests", { op: "claim", mh, kind: "cc", srv: "gl" });
    await bot("/tests", { op: "result", id: sim.id, scan: { ok: true, keys: [W.keys[n - 1]], own: [W.keys[n - 1]] } }); await bot("/tests", { op: "grant", discord: x.did, pts: 5, note: T("für") });
    x.post = (await web(x, "com/posts", { kind: "help", title: T("Titel"), body: T("Beitrag"), heads: { court: [], name: T("Team") }, team: { a: x.name }, snap: gzipSync(T("Konto")).toString("base64") })).j.id;
    x.vid = (await web(x, "com/comments", { target: "v:cc-video", body: T("zum Video") })).j.comment.id; await web(x, "com/inbox/seen", {});
  };
  /** Was erst geht, wenn beide etwas haben: antworten, lesen, im selben Club sein. */
  W.zusammen = async (x, y) => {
    const T = s => s + " " + x.name;
    x.com = (await web(x, `com/posts/${y.post}/comments`, { body: T("Kommentar") })).j.comment.id;
    x.sug = (await web(x, `com/posts/${y.post}/sugs`, { body: T("Vorschlag"), heads: { court: [] }, team: { a: x.name } })).j.id;
    await web(x, `com/posts/${x.post}/comments`, { body: T("eigener Kommentar") });
    await cl(x, "chat", { op: "seen", room: y.code, id: (await cl(x, "chat?room=" + y.code)).j.last });
    const cq = { region: "gl", game_uid: x.game, club: "771" };
    const scene = (await cl(x, `scenes?region=gl&game_uid=${x.game}&club=771`)).j.scenes.find(v => v.title.includes(y.name));
    await cl(x, "scenes", { op: "answer", ...cq, id: scene.id, pick: 1 }); await cl(x, "scenes", { op: "flag", ...cq, id: scene.id });
    await cl(x, "wars", { op: "join", region: "gl", game_uid: x.game, club: "771", name: "Die Krähen" });   // wer zuerst kommt, gibt den Namen
  };
  /** x meldet alles von y. */
  W.melden = async (x, y) => {
    const note = "Meldung " + x.name;
    await cl(x, "people", { op: "report", code: y.code, note }); await cl(x, "chat", { op: "report", id: (await cl(x, "chat?room=main")).j.msgs.find(m => m.name === y.name).id, note });
    for (const target of ["p:" + y.post, "c:" + y.com, "s:" + y.sug, "c:" + y.vid]) await web(x, "com/report", { target, note });
  };
  W.duell = async (a, b) => {
    const d = (await cl(a, "duel", { op: "invite", code: b.code })).j.duels[0].id; await cl(b, "duel", { op: "accept", id: d });
    for (const [i, x] of [a, b].entries()) await cl(x, "duel", { op: "score", id: d, host: 25, guest: 11 + i, sets: [1, 0], win: true });
    return d;
  };

  /** Die ganze Geschichte. Danach stehen W.A (Anna), W.B (Bodo), W.Z (Zoe) und W.emder da und jede Tabelle hat Zeilen. */
  W.leben = async () => {
    const L = base ? await (await fetch(base + "/client/tests/list.json")).json() : LIST, today = new Date().toISOString().slice(0, 10);
    W.keys = L.items.filter(i => ((i.base || {}).gl || 0) === L.need - 1 && i.g !== null && i.g <= today && "srbm".includes(i.t)).map(i => i.k);   // ein Match mehr und der Test ist bestätigt
    W.emder = await W.person(EMDER, "Emder", "9999999999");
    const A = W.A = await W.person("111111111111111111", "Anna Weg", "1231231231"), B = W.B = await W.person("222222222222222222", "Bodo Da", "4564564564"), Z = W.Z = await W.person("333333333333333333", "Zoe Fremd", "7897897897");
    for (const f of ["wars", "duel", "chat", "people"]) await cl(Z, f);   // Tabellen anlegen
    await W.friends(A, B); await W.friends(B, Z);
    await W.alles(A, B, 1); await W.alles(B, A, 2);
    await W.zusammen(A, B); await W.zusammen(B, A);
    // Zoe: ein eigener Beitrag, eine Antwort bei Bodo und eine bei Anna, dazu Bodos Meldung über die Antwort bei Anna
    Z.post = (await web(Z, "com/posts", { kind: "team", title: "Titel Zoe Fremd", body: "Beitrag Zoe Fremd", heads: { court: [] }, team: { a: 1 } })).j.id;
    await web(Z, `com/posts/${B.post}/comments`, { body: "Kommentar Zoe Fremd" });
    Z.com = (await web(Z, `com/posts/${A.post}/comments`, { body: "Kommentar Zoe Fremd" })).j.comment.id; Z.sug = (await web(Z, `com/posts/${A.post}/sugs`, { body: "Vorschlag Zoe Fremd", heads: { court: [] }, team: { a: 1 } })).j.id;
    for (const target of ["c:" + Z.com, "s:" + Z.sug]) await web(B, "com/report", { target, note: "Meldung Bodo Da" });
    await W.melden(A, B); await W.melden(B, A);
    await W.duell(A, B); await W.duell(B, Z); await cl(B, "duel", { op: "invite", code: A.code });
    for (const [x, y] of [[B, Z], [Z, B]]) await cl(x, "chat", { op: "send", room: y.code, body: "privat " + x.name });
    await cl(Z, "chat", { op: "seen", room: B.code, id: 1 });
    await cl(A, "people", { op: "block", code: Z.code }); await cl(Z, "people", { op: "block", code: A.code }); await cl(Z, "social", { op: "add", code: W.emder.code });
    const C = await W.person("444444444444444444", "Cleo Neu", "1112223334"); W.C = C; await cl(C, "social", { op: "add", code: A.code });   // eine offene Anfrage an Anna
    // ein Spielkonto, das erst Anna gehörte und jetzt Bodo: seine Werte stehen in der Bestenliste
    W.moved = "5555555555"; const m = { region: "jp", game_uid: W.moved };
    await cl(A, "profile", { ...m, name: "Zweitkonto", cos: {} }, PUT); await cl(A, "board", { kind: "cc", ...m, value: 50 }, PUT); await cl(A, "board", { kind: "peak", ...m, value: 5 }, PUT);
    await cl(A, "profile?region=jp&game_uid=" + W.moved, null, { method: "DELETE" });
    await cl(B, "profile", { ...m, name: "Bodos Zweites", cos: {} }, PUT); await cl(B, "board", { kind: "peak", ...m, value: 77 }, PUT);
    await W.sql(`INSERT INTO client_board_week (kind, region, week, game_uid, uid, value, at) VALUES ('cc', 'jp', '2026-11-02', ?, ?, 40, 1)`, W.moved, A.uid);   // eine Woche, in der es noch Annas war
    // ein Club, in dem Anna allein ist
    await cl(A, "profile", { region: "jp", game_uid: "1231231232", name: A.name, cos: {} }, PUT); await cl(A, "wars", { op: "join", region: "jp", game_uid: "1231231232", club: "772", name: "Nur ich" }); A.marks.push("1231231232", "Nur ich");
    // der Prüfer wird strenger: Anna und Bodo verlieren Punkte, die Meldung des Bots nennt beide
    await bot("/tests", { op: "checks", data: { v: "1", gl: { k: { [W.keys[0]]: [1, 0], [W.keys[1]]: [1, 0] } }, jp: { k: {} } } });
    // ohne Konto benutzt
    await W.must("/api/client/help", { as: "", body: { client: {}, question: "ohne Konto" } }); await W.must("/api/client/feedback", { as: "", body: { text: "ohne Konto geschrieben" } });
    // Dienste, die nichts zu einem Konto speichern, legen hier nur ihre Tabellen an
    await bot("/wars"); await W.must("/api/client/youtube", { as: "bot", method: "PUT", body: { videos: [], live: [] } }); await W.must("/api/client/seen?mg=1"); await W.must("/api/stats/hit", { body: `{"p":"wiki/home"}`, h: base ? {} : { origin: "https://fly-high-hub.pages.dev" } });
    await W.must("/api/share", { body: { name: "Team", team: { slots: {} } } }); await W.must("/api/cap/list", { who: W.emder });
    ADMIN_H.push(await sha256(W.emder.uid)); await W[base ? "call" : "must"]("/api/priv", { who: W.emder }); ADMIN_H.pop();
    await W.call("/api/bot/user?discord=1", { as: "", h: { authorization: "Bot " + "x".repeat(40) } });
    await W.must("/api/csp", { as: "", body: { "csp-report": { "effective-directive": "img-src", "document-uri": W.base + "/cc/?von=" + encodeURIComponent(A.name), "blocked-uri": "https://example.com/" + A.did } } });   // davon bleiben nur Seite und Rechnername
    if (S["/api/status"]) await W.call("/api/status", { as: "" });   // die Statusseite, sobald es sie gibt (sie kommt mit einem eigenen Paket)
    // Zähler von vor dem 23.12.2026, die in der echten Datenbank noch liegen können
    await W.sql(`CREATE TABLE IF NOT EXISTS client_rate (uid TEXT, k TEXT, slot INTEGER, n INTEGER)`); await W.sql(`CREATE TABLE IF NOT EXISTS com_rate (day INTEGER, uid TEXT, k TEXT, n INTEGER)`);
    for (const x of [A, B]) { await W.sql(`INSERT INTO client_rate VALUES (?, 'chat', 1, 1)`, x.uid); await W.sql(`INSERT INTO com_rate VALUES (1, ?, 'post', 1)`, x.uid); }
  };

  /** „Daten herunterladen“ wie im Browser (hub/account.js, saveAll): Stück für Stück holen und zusammensetzen. m merkt sich die größte Antwort
   *  und die meisten Abfragen je Aufruf. */
  W.datei = async who => {
    const m = { calls: 0, max: 0, queries: 0, ms: 0 }, hol = async q => { if (W.count) W.count.n = 0; const t = Date.now(), r = await W.call("/api/acct/export" + q, { who }); m.calls++; m.ms = Math.max(m.ms, Date.now() - t); m.max = Math.max(m.max, r.b.length); m.queries = Math.max(m.queries, W.count?.n || 0);
      if (r.s !== 200) throw new Error(q + " → " + r.s + " " + r.t.slice(0, 80)); return r; };
    const { pages, ...out } = (await hol("?list=1")).j;
    for (const [t, a, b, anzahl] of pages) {
      const { rows } = (await hol(`?t=${t}&a=${a}&b=${b}`)).j; if (rows.length !== anzahl) throw new Error(`${t}: ${rows.length} statt ${anzahl} Zeilen`);
      if (t === "data") for (const r of rows) out.data[r.k] = r.v; else out.tables[t].push(...rows);
    }
    for (const f of out.files) { let x = ""; for (let i = 0; i < f.parts; i++) x += (await hol(`?f=${encodeURIComponent(f.name)}&n=${i}`)).t; f.data = f.type === "application/json" ? JSON.parse(x) : Buffer.from(x, "hex"); }
    return { out, m, pages };
  };
  // ---------- nachsehen ----------
  const NAMES = `SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND substr(name, 1, 4) != '_cf_' ORDER BY name`;
  /** Alle Zeilen aller Tabellen, dazu die Spalten. */
  W.alleZeilen = async () => { const out = {}; for (const { name } of await W.sql(NAMES)) out[name] = await W.sql(`SELECT * FROM ${name}`); return out; };
  if (raw) {   // dasselbe ohne await, für die Tests
    W.rows = () => Object.fromEntries(raw.prepare(NAMES).all().map(t => [t.name, raw.prepare(`SELECT * FROM ${t.name}`).all()]));
    W.cols = () => Object.fromEntries(raw.prepare(NAMES).all().map(t => [t.name, raw.prepare(`SELECT name FROM pragma_table_info(?)`).all(t.name).map(c => c.name)]));
    W.n = (t, w = "1 = 1", ...a) => raw.prepare(`SELECT COUNT(*) AS n FROM ${t} WHERE ${w}`).get(...a).n;
    W.one = (q, ...a) => raw.prepare(q).get(...a);
  }
  return W;
}
/** Tabellen aus „Daten herunterladen“ ohne den Zähler für das Herunterladen selbst: der steigt mit jedem Aufruf. */
export const ruhig = T => ({ ...T, rate_limits: T.rate_limits.filter(r => !/^export/.test(r.k)) });
/** Eine Zeile als Text, Gepacktes entpackt: darin wird gesucht. */
export const plain = r => JSON.stringify(r, (k, v) => !(v instanceof Uint8Array) ? v : v[0] === 0x1f && v[1] === 0x8b ? gunzipSync(v).toString("latin1") : Buffer.from(v).toString("latin1"));
/** Wo steht noch etwas von dieser Person? → ["tabelle.spalte", …] */
export const spuren = (rows, marks) => [...new Set(Object.entries(rows).flatMap(([t, list]) => list.flatMap(r => Object.entries(r).filter(([, v]) => marks.some(m => plain([v]).includes(m))).map(([c]) => t + "." + c))))];
