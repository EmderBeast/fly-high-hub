// Test für die Tageslimits (chat-api/limit.js) und alle Dienste, die damit zählen: Web-Chat, „What's wrong?“ (Client und Discord-Bot),
// Teilen, Mitschnitte, Community, Testliste, Vorschläge, Einladungen. Geprüft wird vor allem mit vielen Anfragen zur selben Zeit:
// durchkommen dürfen genau so viele wie erlaubt. Ohne Netz: D1 als node:sqlite, Anthropic als Ersatz für fetch.
// Aufruf: node tools/client/limit-test.mjs
import { gzipSync } from "node:zlib";
import { fakeD1, sha256 } from "./d1.mjs";
import { take, used, spend, anon, netOf } from "../../chat-api/limit.js";
import { onRequestPost as chat } from "../../functions/api/chat.js";
import { onRequest as help } from "../../functions/api/client/help.js";
import { onRequest as botHelp } from "../../functions/api/bot/help.js";
import { onRequest as share } from "../../functions/api/share/[[path]].js";
import { onRequest as cap } from "../../functions/api/cap/[[path]].js";
import { onRequest as com } from "../../functions/api/com/[[path]].js";
import { onRequest as simdata } from "../../functions/api/client/simdata.js";
import { onRequest as seen } from "../../functions/api/client/seen.js";
import { onRequest as feedback } from "../../functions/api/client/feedback.js";
import { onRequest as social } from "../../functions/api/client/social.js";
import { onRequest as acct } from "../../functions/api/acct/[[path]].js";
import { onRequest as tests } from "../../functions/api/client/tests.js";
import { onRequest as schutz } from "../../functions/api/_middleware.js";
import { rate } from "../../chat-api/people.js";

let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
const { db, raw, fail } = fakeD1(), KEY = "k".repeat(32), DID = "123456789012345678", TOK = "u".repeat(30), SES = "s".repeat(40);
raw.exec(`CREATE TABLE client_tokens (id INTEGER PRIMARY KEY, th TEXT, uid TEXT, seen INTEGER);
  CREATE TABLE bot_links (uid TEXT PRIMARY KEY, linked INTEGER NOT NULL DEFAULT 0, compare INTEGER NOT NULL DEFAULT 0, t INTEGER)`);
const env = { ACCOUNTS_DB: db, ANTHROPIC_API_KEY: "test", HFH_BOT_KEY: KEY, HELP_STABLE: "1.2.60", DISCORD_CLIENT_ID: "1", DISCORD_CLIENT_SECRET: "x",
  ASSETS: { fetch: async () => Response.json({ items: [], servers: [], need: 2 }) } };
await acct({ env, request: new Request("https://x/api/acct/me") });   // legt users, sessions, items an
raw.prepare(`INSERT INTO users (id, name, avatar) VALUES (?, 'Test', '')`).run("d" + DID);
raw.prepare(`INSERT INTO client_tokens (th, uid, seen) VALUES (?, ?, ${Date.now()})`).run(await sha256(TOK), "d" + DID);
raw.prepare(`INSERT INTO sessions (th, uid, created, expires) VALUES (?, ?, 0, ?)`).run(await sha256(SES), "d" + DID, Date.now() + 1e8);
raw.prepare(`INSERT INTO bot_links VALUES (?, 1, 0, 0)`).run("d" + DID);

// ---------- Anthropic-Ersatz: zählt jeden bezahlten Aufruf ----------
let paid = 0, answer = () => ({ status: 200 });
globalThis.fetch = async (url, o) => {
  if (!String(url).startsWith("https://api.anthropic.com/")) throw new Error("fremde Adresse im Test: " + url);
  const a = answer(JSON.parse(o.body)) || {};
  await new Promise((done, no) => { setTimeout(done, a.ms ?? Math.random() * 5); o.signal?.addEventListener("abort", () => no(o.signal.reason)); });
  if (a.status !== 200) return new Response("boom", { status: a.status });
  paid++;
  return Response.json(a.body || { stop_reason: "end_turn", content: [{ type: "text", text: "Antwort" }] });
};
const many = (n, f) => Promise.all(Array.from({ length: n }, (_, i) => f(i)));
const sum = (rs, f) => rs.filter(f).length, good = r => r.s === 200;
const call = async (f, url, { ip = "9.9.9.9", h = {}, body, e = env, method = "POST" } = {}) => {
  const u = new URL("https://x" + url);
  const r = await f({ env: e, params: { path: u.pathname.split("/").slice(3) }, request: new Request(u, { method, headers: { "cf-connecting-ip": ip, origin: "https://x", ...h }, body: body == null || body instanceof Uint8Array || typeof body === "string" ? body : JSON.stringify(body) }) }).catch(e => e);
  return r instanceof Error ? { s: 500, j: { error: String(r) } } : { s: r.status, j: await r.json() };   // Cloudflare macht aus einem Fehler eine 500
};
const fresh = () => { paid = 0; answer = () => ({ status: 200 }); raw.exec(`DELETE FROM rate_limits`); };
const ask = (ip, body = {}, e = env) => call(chat, "/api/chat", { ip, e, h: { origin: "" }, body: typeof body === "string" ? body : { question: "Was macht Bokuto?", ...body } });

// ---------- der Zähler selbst ----------
{ const rs = await many(50, () => take(db, "a", "k", 7));
  ok(rs.filter(Boolean).map(r => r.n).sort().join() === "1,2,3,4,5,6,7", "50-mal gleichzeitig, 7 erlaubt: jede Nummer von 1 bis 7 genau einmal");
  ok(rs.filter(Boolean).every(r => r.left === 7 - r.n) && await used(db, "a", "k") === 7 && await take(db, "a", "k", 7) === null, "Rest und Stand stimmen, danach voll");
  const got = rs.filter(Boolean); await many(3, i => got[i].back());
  const five = await take(db, "a", "k", 7); ok(five.n === 5, "abgezogen wird vom jetzigen Stand");
  await many(9, () => got[0].back());
  ok(await used(db, "a", "k") === 5, "jeder Versuch lässt sich nur einmal abziehen");
  await many(4, i => got[i + 3].back()); raw.exec(`UPDATE rate_limits SET n = 0 WHERE who = 'a'`); await five.back();
  ok(await used(db, "a", "k") === 0, "nie unter null");
  ok(await take(db, "b", "k", 0) === null && await used(db, "b", "k") === 0, "Grenze 0: nichts erlaubt");
  ok((await take(db, "b", "k", 1)).n === 1 && (await take(db, "a", "k2", 1)).n === 1, "Personen und Dienste zählen getrennt"); }
{ const real = Date.now, T = Math.floor(real() / 864e5) * 864e5 + 864e5 * 3;
  const rq = ip => new Request("https://x/", { headers: { "cf-connecting-ip": ip } });
  Date.now = () => T - 1;
  const ids = await many(8, () => anon(rq("8.8.8.8"), db, "t")), other = await anon(rq("8.8.4.4"), db, "t");
  ok(new Set(ids).size === 1 && other !== ids[0] && /^a:[0-9a-f]{24}$/.test(ids[0]), "ohne Konto: ein Anschluss hat den ganzen Tag dieselbe Kennung, ein anderer eine andere");
  ok(await anon(rq("8.8.8.8"), db, "anderer Dienst") !== ids[0], "jeder Dienst bekommt eine andere Kennung");
  ok(raw.prepare(`SELECT COUNT(*) AS n FROM rate_salt`).get().n === 1, "auch gleichzeitig entsteht nur ein Zufallswert");
  ok((await take(db, ids[0], "t", 1)).n === 1 && await take(db, ids[0], "t", 1) === null, "23:59 Uhr: Grenze erreicht");
  const salt = raw.prepare(`SELECT s FROM rate_salt`).get().s;
  Date.now = () => T;
  ok((await take(db, ids[0], "t", 1)).n === 1, "0:00 Uhr (UTC): neuer Tag, neu gezählt");
  const next = await anon(rq("8.8.8.8"), db, "t");
  ok(next !== ids[0], "am nächsten Tag hat derselbe Anschluss eine andere Kennung");
  ok(raw.prepare(`SELECT s FROM rate_salt`).all().every(r => r.s !== salt), "der alte Zufallswert ist weg, die alte Kennung lässt sich nicht mehr nachrechnen");
  // aufgeräumt wird bei jedem ersten Aufruf des Tages, auch wenn nur Leute mit Konto da sind, und nach einem Fehler gleich noch einmal
  const left = () => raw.prepare(`SELECT who FROM rate_limits WHERE who != 'neu'`).all().length + raw.prepare(`SELECT s FROM rate_salt`).all().length;
  await take(db, "kurz", "t", 1, 60e3);
  Date.now = () => T + 864e5;
  fail.on = /DELETE FROM rate_limits/; const kaputt = await take(db, "neu", "t", 1).then(() => 0, () => 1); fail.on = null;
  ok(kaputt === 1 && left() > 0, "Aufräumen schlägt fehl: noch alles da");
  await take(db, "neu", "t", 1);
  ok(left() === 0, "der nächste Aufruf räumt auf: Zähler von gestern und der alte Zufallswert sind weg, ohne eine Anfrage ohne Konto");
  Date.now = real; }
{ const neu = await import("../../chat-api/limit.js?neue-instanz");   // Cloudflare startet ständig neue Instanzen: ihr erster Aufruf räumt auch auf
  await take(db, "lauf", "t", 3); await take(db, "lauf", "t", 3); const salt = raw.prepare(`SELECT s FROM rate_salt`).all().length;
  ok((await neu.take(db, "lauf", "t", 3)).n === 3 && await neu.take(db, "lauf", "t", 3) === null && raw.prepare(`SELECT s FROM rate_salt`).all().length === salt, "eine frische Instanz räumt nur Abgelaufenes weg: laufende Zähler gehen weiter"); }
ok(netOf("203.0.113.7") === "203.0.113.7" && netOf("::ffff:203.0.113.7") === "203.0.113.7" && netOf(null) === "?", "IPv4 zählt einzeln");
ok(netOf("2001:db8:1:2:aaaa::1") === netOf("2001:0DB8:0001:0002::ffff") && netOf("2001:db8:1:2::") !== netOf("2001:db8:1:3::") && netOf("::1") === "0:0:0:0::/64", "IPv6: das ganze Netz eines Anschlusses zählt zusammen");
{ const r = await spend(db, "s", "x", 1, 1, async () => "a"), voll = await spend(db, "s", "x", 1, 5, async () => "b");
  ok(r.answer === "a" && r.left === 0 && voll.full === "mine", "spend: eigene Grenze");
  ok((await spend(db, "s2", "x", 1, 1, async () => "c")).full === "all" && await used(db, "s2", "x") === 0, "spend: Grenze für alle, die eigene Zahl bleibt");
  let asked = 0; const kaputt = { ...db, prepare: q => { const st = db.prepare(q); return { ...st, bind: (...a) => { if (a[0] === "all") throw new Error("D1_ERROR: Test"); return st.bind(...a); } }; } };
  const f = await spend(kaputt, "s3", "x", 1, 5, async () => { asked++; }).then(() => 0, () => 1);
  ok(f === 1 && asked === 0 && await used(db, "s3", "x") === 0, "spend: der Zähler für alle ist kaputt: nicht gefragt, die eigene Zahl bleibt"); }
{ const t = await take(db, "r", "x", 5), e = await t.run(async () => { throw new Error("kaputt"); }).catch(e => e.message);
  ok(e === "kaputt" && await used(db, "r", "x") === 0 && await (await take(db, "r", "x", 5)).run(async () => 7) === 7 && await used(db, "r", "x") === 1, "run: geht die Arbeit schief, zählt der Versuch nicht");
  fail.on = /UPDATE rate_limits SET n = n - /; const e2 = await (await take(db, "r", "x", 5)).run(async () => { throw new Error("kaputt"); }).catch(e => e.message); fail.on = null;
  ok(e2 === "kaputt", "run: der erste Fehler kommt an, auch wenn das Abziehen scheitert"); }

// ---------- Web-Chat ----------
fresh();
{ const rs = await many(60, i => ask("10.0.0." + i, {}, { ...env, CHAT_PER_DAY: "20" }));
  ok(sum(rs, good) === 20 && paid === 20, `Web-Chat: 60 Besucher gleichzeitig, 20 am Tag erlaubt: genau 20 Antworten (${sum(rs, good)}, bezahlt ${paid})`);
  ok(rs.filter(r => r.s !== 200).every(r => r.s === 429 && r.j.error === "day_full"), "der Rest bekommt day_full"); }
fresh();
{ const e = { ...env, CHAT_PER_VISITOR: "2" }, rs = await many(12, () => ask("20.0.0.1", {}, e));
  ok(sum(rs, good) === 2 && paid === 2, `ein Besucher 12-mal gleichzeitig, 2 am Tag erlaubt: genau 2 (${sum(rs, good)}, bezahlt ${paid})`);
  ok(rs.filter(good).map(r => r.j.left).sort().join() === "0,1", "Restzahl stimmt auch gleichzeitig: 1 und 0"); }
fresh();
{ const rs = await many(12, () => ask("20.0.0.2"));
  ok(sum(rs, good) === 3 && rs.filter(r => r.s !== 200).every(r => r.j.error === "slow_down"), `höchstens 3 in der Minute, auch gleichzeitig (${sum(rs, good)})`); }
fresh();
{ let i = 0; answer = () => (++i % 2 ? { status: 200 } : { status: 500, ms: 15 });   // die Fehler kommen nach den Antworten
  const rs = await many(10, n => ask("21.0.0." + n));
  ok(sum(rs, good) === 5 && sum(rs, r => r.s === 502 && r.j.error === "ai_error") === 5, "5 Antworten, 5 Fehler der KI");
  ok(await used(db, "all", "chat") === 5, "Fehler zählen nicht, die Antworten der anderen bleiben gezählt"); }
fresh();
{ const real = AbortSignal.timeout; AbortSignal.timeout = () => real.call(AbortSignal, 20); answer = () => ({ status: 200, ms: 500 });
  const r = await ask("22.0.0.1"); AbortSignal.timeout = real;
  ok(r.s === 502 && await used(db, "all", "chat") === 1, "zu lange gewartet: zählt trotzdem, denn berechnet wird die Antwort"); }
fresh();
{ let n = 0; answer = () => (n++ ? { status: 500 } : { status: 200, body: { stop_reason: "tool_use", content: [{ type: "tool_use", id: "t", name: "search_wiki", input: { query: "Bokuto" } }] } });
  const r = await ask("22.0.0.2");
  ok(r.s === 502 && n > 1 && await used(db, "all", "chat") === 1, "Fehler erst nach einer bezahlten Zwischenantwort: zählt"); }
fresh();
{ fail.on = /rate_limits/; const r = await ask("22.0.0.3"); fail.on = null;
  ok(r.s === 503 && r.j.error === "busy" && paid === 0, "Datenbank kaputt: die KI wird nicht gefragt"); }
{ const { ACCOUNTS_DB, ...ohne } = env, r = await ask("22.0.0.4", {}, ohne);
  ok(r.s === 503 && r.j.error === "not_configured" && paid === 0, "ohne Datenbank keine Antwort statt Kosten ohne Grenze"); }
ok((await ask("22.0.0.5", "null")).s === 400 && (await ask("22.0.0.5", "{")).s === 400 && (await ask("22.0.0.5", { question: "" })).s === 400, "kaputte Anfragen abgelehnt");
ok((await ask("22.0.0.5", { image: { data: "x".repeat(2_100_000) } })).s === 413 && paid === 0, "zu große Anfrage abgelehnt, bevor sie zählt");

// ---------- „What's wrong?“ im Client und im Bot ----------
const REP = { client: { version: "1.2.60" }, question: "My list does not start" }, bear = { authorization: "Bearer " + TOK, origin: "" };
const btn = (i, e) => call(help, "/api/client/help", { body: REP, h: bear, e }), anonBtn = (ip, e) => call(help, "/api/client/help", { body: REP, h: { origin: "" }, ip, e });
const viaBot = () => call(botHelp, "/api/bot/help", { body: { discord: DID, question: "why?" }, h: { authorization: "Bearer " + KEY } });
fresh(); await btn(); fresh();
{ const rs = await many(30, i => (i % 2 ? viaBot() : btn()));
  ok(sum(rs, good) === 10 && paid === 10, `KI-Hilfe: 30-mal gleichzeitig über Client und Bot, 10 am Tag je Konto: genau 10 (${sum(rs, good)}, bezahlt ${paid})`);
  ok(rs.filter(r => r.s !== 200).every(r => r.s === 429 && r.j.error === "limit" && r.j.max === 10 && Array.isArray(r.j.findings)), "der Rest bekommt die festen Regeln ohne KI");
  ok((await btn()).s === 429 && paid === 10, "auch danach voll, obwohl nur die letzten 10 Berichte gespeichert bleiben"); }
fresh();
{ const rs = await many(9, () => anonBtn("30.0.0.1"));
  ok(sum(rs, good) === 3 && rs.filter(r => r.s !== 200).every(r => r.j.hub === false), `ohne Konto 3 am Tag, auch gleichzeitig (${sum(rs, good)})`); }
fresh();
{ const rs = await many(20, i => anonBtn("31.0.0." + i, { ...env, HELP_PER_DAY: "5" }));
  ok(sum(rs, good) === 5 && paid === 5 && sum(rs, r => r.j.error === "day_full") === 15, `alle zusammen 5 am Tag: genau 5 (${sum(rs, good)}, bezahlt ${paid})`); }
fresh();
{ let i = 0; answer = () => (++i % 2 ? { status: 200 } : { status: 500, ms: 15 });
  const rs = await many(8, () => btn());
  ok(sum(rs, good) === 4 && await used(db, "d" + DID, "help") === 4, "Fehler der KI zählen nicht"); }
fresh(); raw.exec(`DELETE FROM client_help`);
{ let asked = 0; answer = () => (asked++, { status: 500 });
  const rs = []; for (let i = 0; i < 30; i++) rs.push(await anonBtn("32.0.0.1"));   // nacheinander, jeder Fehler wird abgezogen
  const rows = raw.prepare(`SELECT COUNT(*) AS n FROM client_help`).get().n;
  ok(asked === 9 && rows === 9 && sum(rs, r => r.s === 502) === 9 && sum(rs, r => r.s === 429 && r.j.error === "limit") === 21, `meldet die KI nur Fehler, ist nach dem Dreifachen der Grenze Schluss (gefragt ${asked}, gespeichert ${rows})`);
  answer = () => ({ status: 200 }); ok(good(await anonBtn("32.0.0.2")), "andere Anschlüsse merken davon nichts"); }
fresh();
{ answer = () => ({ status: 200, body: { stop_reason: "refusal", content: [] } });
  const r = await btn(); ok(r.s === 502 && await used(db, "all", "help") === 1, "abgelehnte Frage ist bezahlt und zählt"); }
for (const [name, go] of [["Client", btn], ["Discord-Bot", viaBot]]) {
  fresh(); const real = AbortSignal.timeout; AbortSignal.timeout = () => real.call(AbortSignal, 20); answer = () => ({ status: 200, ms: 500 });
  let r = await go(); AbortSignal.timeout = real; ok(r.s === 502 && await used(db, "all", "help") === 1, `KI-Hilfe über ${name}: zu lange gewartet: zählt trotzdem`);
  fresh(); fail.on = /INSERT INTO client_help\b/; r = await go(); fail.on = null;
  ok(good(r) && r.j.answer === "Antwort" && paid === 1 && await used(db, "d" + DID, "help") === 1, `KI-Hilfe über ${name}: klappt nur das Speichern nicht, kommt die bezahlte Antwort trotzdem an (${r.s})`);
}

// ---------- Dienste, die speichern ----------
fresh();
{ const rs = await many(60, () => call(share, "/api/share", { body: { name: "T", team: { slots: { a: 1 } } } }));
  ok(sum(rs, good) === 40 && raw.prepare(`SELECT COUNT(*) AS n FROM shares`).get().n === 40, `Teilen: 60-mal gleichzeitig, genau 40 Links (${sum(rs, good)})`); }
const gz = s => new Uint8Array(gzipSync(s)), CAP = gz('{"hfhmatch":1}\n'.repeat(20)), capUp = (body = CAP) => call(cap, "/api/cap/upload", { body, h: { "content-length": String(body.length) } });
const rows = t => raw.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get().n, counted = () => raw.prepare(`SELECT COALESCE(SUM(n), 0) AS n FROM rate_limits`).get().n;
{ const rs = await many(30, () => capUp());
  ok(sum(rs, good) === 15 && rows("caps") === 15 && rows("cap_parts") === 15, `Mitschnitte der App: 30-mal gleichzeitig, genau 15 (${sum(rs, good)})`); }
fresh();
{ fail.on = /INSERT INTO cap_parts/; let r = await capUp(); fail.on = null;
  ok(r.s === 500 && rows("caps") === 15, "Datei nicht ganz gespeichert: kein leerer Eintrag in der Liste");
  raw.exec(`INSERT INTO caps (t, size) VALUES (0, 299999990)`); r = await capUp();
  ok(r.s === 507 && r.j.error === "full" && counted() === 0, "Speicher voll: abgelehnt, zählt nicht"); raw.exec(`DELETE FROM caps`); }
fresh();
const SIM = gz(['{"hfhsim":1,"kind":"cc"}', '{"mid":771}'].join("\n")), simUp = mh => call(simdata, "/api/client/simdata", { body: SIM, h: { "content-type": "application/gzip", "x-hfh-kind": "cc", "x-hfh-match": mh } });
const MH = i => i.toString(16).padStart(64, "0");
{ const rs = await many(60, i => simUp(MH(i)));
  ok(sum(rs, good) === 40 && rows("client_simdata") === 40, `Matches für den Simulator: 60-mal gleichzeitig, genau 40 (${sum(rs, good)})`); }
fresh();
{ const rs = await many(6, () => simUp(MH(900)));
  ok(rs.every(good) && sum(rs, r => r.j.dup) === 5 && counted() === 1, "dasselbe Match 6-mal gleichzeitig: einmal gespeichert, einmal gezählt");
  fail.on = /INTO client_simdata_parts|DELETE FROM client_simdata/; const f = await many(2, () => simUp(MH(901))); fail.on = null;   // auch das Wegräumen scheitert
  ok(f.every(r => r.s === 500) && !(await simUp(MH(901))).j.dup, "nicht ganz gespeichert: der nächste Versuch klappt, das Match geht nicht verloren");
  const big = new Uint8Array(2_900_000); for (let i = 0; i < 29; i++) crypto.getRandomValues(big.subarray(i * 65536, (i + 1) * 65536));
  const zip = new Uint8Array(gzipSync(['{"hfhsim":1,"kind":"cc"}', JSON.stringify({ mid: 771, body: Buffer.from(big).toString("base64") })].join("\n"))), up = await call(simdata, "/api/client/simdata", { body: zip, h: { "content-type": "application/gzip", "x-hfh-kind": "cc", "x-hfh-match": MH(903) } });
  const parts = raw.prepare(`SELECT n, data FROM client_simdata_parts WHERE id = ? ORDER BY n`).all(up.j.id ?? 0);
  ok(up.s === 200 && parts.length === 2 && Buffer.concat(parts.map(p => p.data)).equals(Buffer.from(zip)), `großes Match (${(zip.length / 1e6).toFixed(1)} MB) in ${parts.length} Stücken, vollständig`);
  // beide Spieler schicken dasselbe Match in derselben Millisekunde, ihre Aufnahmen sind verschieden groß: gespeichert wird eine davon, unvermischt
  const real = Date.now, T = real(), two = [SIM, zip]; let whole = 0; Date.now = () => T;
  for (let i = 0; i < 4; i++) { await Promise.all((i % 2 ? two : [...two].reverse()).map(body => call(simdata, "/api/client/simdata", { body, h: { "content-type": "application/gzip", "x-hfh-kind": "cc", "x-hfh-match": MH(910 + i) } })));
    const e = raw.prepare(`SELECT id, size FROM client_simdata WHERE mh = ?`).get(MH(910 + i)), got = Buffer.concat(raw.prepare(`SELECT data FROM client_simdata_parts WHERE id = ? ORDER BY n`).all(e.id).map(p => p.data)); if (two.some(z => z.length === e.size && got.equals(Buffer.from(z)))) whole++; }
  Date.now = real; ok(whole === 4, `zwei verschieden große Aufnahmen desselben Matches in derselben Millisekunde: jedes Mal eine davon ganz (${whole} von 4)`);
  const lost = rows("client_simdata") - raw.prepare(`SELECT COUNT(DISTINCT id) AS n FROM client_simdata_parts`).get().n;
  ok(lost === 0, `kein Eintrag ohne Daten (${lost})`); }
fresh();
const OPP = { hfhseen: 1, kind: "opp", ls: "garena:3019", mode: "peak", season: 1, t: Math.floor(Date.now() / 1000), teams: [{ who: "abcde", slot: 0, tier: 1, lvl: 1, pw: 1, coach: [1, 1], cards: Array.from({ length: 6 }, (_, i) => [i, 1101, 1, 1, 1, 1, 0, 0]) }] };
{ const rs = await many(30, () => take(db, "a", "viele", 100, 864e5, 16)); ok(sum(rs, Boolean) === 6 && await used(db, "a", "viele") === 96, "16 auf einmal zählen: 30 gleichzeitig, sechsmal passt es in 100"); await rs.find(Boolean).back(); ok(await used(db, "a", "viele") === 80, "und 16 auf einmal zurück"); }
{ for (let i = 0; i < 290; i++) await take(db, await anon(new Request("https://x/", { headers: { "cf-connecting-ip": "9.9.9.9" } }), db, "seen"), "seen", 300);
  const rs = await many(30, () => call(seen, "/api/client/seen", { body: OPP }));
  ok(sum(rs, good) === 10, `Teams der Gegner: noch 10 frei, 30 gleichzeitig: genau 10 (${sum(rs, good)})`); }
fresh();
const HEADS = { court: [], name: "x" }, ses = { cookie: "hfh_s=" + SES };
{ const rs = await many(25, i => call(com, "/api/com/posts", { h: ses, body: { title: "Titel " + i, heads: HEADS, team: { slots: { a: 1 } } } }));
  ok(sum(rs, good) === 10, `Community: 25 Beiträge gleichzeitig, genau 10 (${sum(rs, good)})`); }
{ const rs = await many(30, i => call(feedback, "/api/client/feedback", { h: bear, body: { text: "Vorschlag Nummer " + i } }));
  ok(sum(rs, good) === 20 && (await call(feedback, "/api/client/feedback", { h: bear, body: { text: (await db.prepare(`SELECT text FROM client_feedback LIMIT 1`).first()).text } })).j.dup, `Vorschläge: 30 gleichzeitig, genau 20 (${sum(rs, good)}); derselbe Text noch einmal zählt nicht`);
  const an = await many(12, i => call(feedback, "/api/client/feedback", { h: { origin: "" }, body: { text: "ohne Konto " + i } }));
  ok(sum(an, good) === 5 && !raw.prepare(`SELECT src FROM client_feedback WHERE uid IS NULL`).all().some(r => r.src.includes("9.9.9.9")), `ohne Konto genau 5 (${sum(an, good)})`); }
{ await call(social, "/api/client/social", { h: bear, method: "GET" });
  raw.exec(`INSERT INTO users (id, name, avatar) VALUES ('d2', 'Freund', ''); INSERT INTO client_social (uid, code) VALUES ('d2', 'ABCD-EFGH'); INSERT INTO client_friends VALUES ('d${DID}', 'd2', 'ok', 0)`);
  const rs = await many(30, () => call(social, "/api/client/social", { h: bear, body: { op: "invite", code: "ABCD-EFGH" } }));
  ok(sum(rs, good) === 20, `Einladungen: 30 gleichzeitig, genau 20 (${sum(rs, good)})`); }
{ const rs = await many(20, () => rate(db, "d9", "war", 6, 36e5)); ok(sum(rs, Boolean) === 6, "Profile, Chat, Duelle, Club Wars (people.js): 20 gleichzeitig, genau 6");
  const real = Date.now, T = real(); Date.now = () => T + 36e5; const next = await rate(db, "d9", "war", 6, 36e5); Date.now = real; ok(next, "und in der nächsten Stunde geht es weiter"); }

// ---------- schlägt das Speichern fehl, zählt der Versuch nicht ----------
raw.prepare(`INSERT INTO client_tokens (th, uid, seen) VALUES (?, 'd2', ${Date.now()})`).run(await sha256("v".repeat(30)));
const bear2 = { authorization: "Bearer " + "v".repeat(30), origin: "" }, claim = (mh, h = bear) => call(tests, "/api/client/tests", { h, body: { op: "claim", mh, kind: "cc", srv: "gl" } });
fresh(); await many(4, i => simUp(MH(i + 1))); await claim(MH(1)); raw.exec(`DELETE FROM st_claims`);   // die Matches und die Tabellen sind da
const POST = raw.prepare(`SELECT id FROM com_posts LIMIT 1`).get().id, comCall = (p, body) => call(com, "/api/com/" + p, { h: ses, body });
for (const [name, table, go, n1 = 1, code = 500] of [
  ["Teilen", "shares", () => call(share, "/api/share", { body: { team: { slots: { a: 1 } } } })],
  ["Mitschnitt der App", "cap_parts", () => capUp()],
  ["Match für den Simulator", "client_simdata_parts", () => simUp(MH(904))],
  ["Team eines Gegners", "client_seen_teams", () => call(seen, "/api/client/seen", { body: OPP }), 2],   // zählt die Meldung und das Team darin
  ["Community-Beitrag", "com_posts", () => comCall("posts", { title: "Titel", heads: HEADS, team: { slots: { a: 1 } } })],
  ["Kommentar", "com_comments", () => comCall("posts/" + POST + "/comments", { body: "Kommentar" })],
  ["Team-Vorschlag", "com_sugs", () => comCall("posts/" + POST + "/sugs", { heads: HEADS, team: { slots: { a: 1 } } })],
  ["Meldung", "com_reports", () => comCall("report", { target: "p:" + POST, reason: "spam" })],
  ["Vorschlag im Client", "client_feedback", () => call(feedback, "/api/client/feedback", { h: bear, body: { text: "ein neuer Vorschlag" } })],
  ["Einladung", "client_invites", () => call(social, "/api/client/social", { h: bear, body: { op: "invite", code: "ABCD-EFGH" } })],
  ["Match für die Testliste melden", "st_claims", () => claim(MH(2)), 1, 429]   // nach 429 meldet der Client noch einmal, nach fünf 500 nicht mehr
]) {
  fresh(); fail.on = new RegExp(`INSERT.* INTO ${table}\\b`); const r = await go(), n = counted(); fail.on = null;
  const r2 = await go();
  ok(r.s === code && n === 0 && good(r2) && counted() === n1, `${name}: Speichern schlägt fehl, der Versuch zählt nicht (${r.s}, ${n}), danach geht es wieder (${r2.s})`);
}
{ const rs = await many(2, i => claim(MH(3), i ? bear : bear2)), own = raw.prepare(`SELECT uid FROM st_claims WHERE mh = ?`).get(MH(3)).uid;
  ok(sum(rs, good) === 1 && sum(rs, r => r.s === 409 && r.j.error === "taken") === 1 && good(rs[own === "d2" ? 0 : 1]), `beide Spieler melden dasselbe Match im selben Moment: einer bekommt es, der andere erfährt es (${rs.map(r => r.s).join(", ")})`);
  const again = await many(2, () => claim(MH(4))); ok(again.every(good) && sum(again, r => r.j.dup) === 1, "zweimal vom selben Konto: beide Male angenommen"); }

// ---------- vor allen Diensten: Fehler kommen als JSON an ----------
{ const log = console.log; let seen = ""; console.log = m => { seen += m; };
  const r = await schutz({ request: new Request("https://x/api/y?geheim=1"), next: async () => { throw new Error("kaputt"); } }); console.log = log;
  ok(r.status === 500 && (await r.json()).error === "server" && /GET \/api\/y: Error: kaputt/.test(seen) && !seen.includes("geheim"), "Fehler eines Dienstes: JSON statt HTML-Seite, im Protokoll ohne Angaben aus der Adresse");
  const same = new Response("x"); ok(await schutz({ request: new Request("https://x/api/y"), next: async () => same }) === same, "sonst kommt die Antwort unverändert durch"); }

// ---------- Konto löschen: Die Zähler gelten bis zum Ende des Tages weiter ----------
{ const z = () => raw.prepare(`SELECT k, slot, n FROM rate_limits WHERE who = ? AND k != 'delete' ORDER BY k, slot`).all("d" + DID).map(x => Object.values(x).join(" ")).join(), vor = z(), r = await call(acct, "/api/acct/delete", { h: ses, body: { confirm: "DELETE" } });
  ok(r.s === 200 && vor && z() === vor && raw.prepare(`SELECT MAX(ends) AS x FROM rate_limits WHERE who = ?`).get("d" + DID).x <= (Math.floor(Date.now() / 864e5) + 1) * 864e5, "Konto gelöscht: Seine Zähler gelten für heute weiter (" + vor + ")"); }
ok(raw.prepare(`SELECT COUNT(*) AS n FROM client_feedback WHERE text LIKE '%neuer Vorschlag%'`).get().n === 1 && !raw.prepare(`SELECT * FROM client_feedback`).all().some(r => JSON.stringify(r).includes(DID)), "Vorschläge bleiben, aber nichts darin führt noch zum Konto");

console.log(fails ? fails + " Fehler" : "alles ok");
process.exit(fails ? 1 : 0);
