// Test für den Alarm (tools/status/check.mjs) und seinen Zeitplan (.github/workflows/status.yml). Ohne Netz: ein kleiner nachgestellter Hub und ein
// nachgestelltes GitHub auf diesem Rechner. Zum Schluss die ganze Kette mit dem echten Status-Dienst: Bot schweigt, Issue, Bot kommt wieder, Issue zu.
// Aufruf: node tools/status/check-test.mjs [--protokoll]   (--protokoll zeigt die Kette Schritt für Schritt mit allen Texten)
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { fakeD1 } from "../client/d1.mjs";
import { run, duration, downloadLink, PAGES, TEXT } from "./check.mjs";
import { fileURLToPath } from "node:url";
import { forAll } from "../../chat-api/status.js";

const ROOT = new URL("../../", import.meta.url), file = p => readFileSync(new URL(p, ROOT), "utf8"), SHOW = process.argv.includes("--protokoll");
let fails = 0; const ok = (c, m, more) => { console.log((c ? "ok   " : "FAIL ") + m + (c || more === undefined ? "" : "\n     " + JSON.stringify(more).slice(0, 1200))); if (!c) fails++; };
const MIN = 60e3, HOUR = 36e5, V = "4.63.322", SECRET = "/geheimer-pfad/HFH-Client-latest.zip", OWN = n => `Etwas, das nur Emder sieht (Nr. ${n}), antwortet nicht`;
const listen = h => new Promise(done => { const s = createServer(h).listen(0, "127.0.0.1", () => done({ url: "http://127.0.0.1:" + s.address().port, close: () => { s.closeAllConnections(); s.close(); } })); });

// ---------- nachgestellter Hub: alles antwortet, einzelne Teile lassen sich stören ----------
/** hub.fail[Pfad] = Status, "stumm", "weg" oder {n: so oft, was: …}; hub.parts[id] = Änderung am Zustand */
async function makeHub() {
  const hub = { fail: {}, parts: {}, log: [], hits: [], status: null };
  const pages = Object.fromEntries(Object.values(PAGES).map(([p, t]) => [p, ["text/html; charset=utf-8", `<!doctype html><title>${t} – Test</title>${"x".repeat(200000)}`]]));
  const state = () => { const now = Date.now(), own = { db: { ms: 20, pct: 34 }, err: { n: 2, min: false }, sim: { v: { core: V, cc: V, peak: V, bot: V } } };
    const parts = ["hub", "db", "chat", "bot", "srv_gl", "srv_jp", "sim", "err"].map(id => ({ id, state: "ok", code: "ok", at: now, since: now - 9 * HOUR, ...own[id], ...hub.parts[id] })); return forAll({ at: now, state: "ok", parts, log: hub.log, first: 1 }); };   // die Server (srv_…) kommen nur als own heraus, wie beim echten Dienst
  const s = await listen(async (q, r) => {
    const p = q.url.split("?")[0]; hub.hits.push(q.method + " " + p);
    let f = hub.fail[p] ?? hub.fail["*"]; if (f && f.n !== undefined) f = f.n-- > 0 ? f.was : 0;
    if (f === "stumm") return; if (f === "weg") return q.socket.destroy(); const h = /^head(\d+)$/.exec(f); if (h) f = q.method === "HEAD" ? +h[1] : 0;
    if (f === "groß") {   // so groß wie die echte CC-Seite und langsamer Rest: gezählt wird, was wirklich über die Leitung ging
      r.writeHead(200, { "content-type": "text/html" }); r.write(pages[p][1]); let n = 0; const t = setInterval(() => { n += 65536; hub.sent = n; if (n > 5e6) { clearInterval(t); r.end(); } else r.write("x".repeat(65536)); }, 1); return void r.on("close", () => clearInterval(t));
    }
    if (typeof f === "string") { r.writeHead(200, { "content-type": "text/html" }); return r.end(f); }
    if (f) { r.writeHead(f); return r.end("no"); }
    const send = (type, body, size) => { r.writeHead(200, { "content-type": type, ...(size ? { "content-length": size } : {}) }); r.end(q.method === "HEAD" ? undefined : body); };
    if (pages[p]) return send(...pages[p]);
    if (p === "/discord/tabs.json") return send("application/json", JSON.stringify({ made: "x", tabs: { a: { en: "ohne Video" }, b: { vid: "tab-b-2026-12-16" } } }));
    if (p === "/wiki/vid/tab-b-2026-12-16-f.mp4") return send("video/mp4", "", 11212242);
    if (p === "/client/download/") return send("text/html", `<p>Text</p><a class="dl" id="dl" href="${hub.file || s.url + SECRET}">Download</a>`);
    if (p === SECRET) return send("application/zip", "PK", q.method === "HEAD" ? 161e6 : 2);
    if (p === "/api/acct/me") return send("application/json", '{"on":true,"user":null}');
    if (p === "/api/status") { if (hub.status) { const x = await hub.status(); return send("application/json", await x.text()); } return send("application/json", JSON.stringify(state())); }
    r.writeHead(404); r.end();
  });
  hub.url = s.url; hub.close = s.close; return hub;
}

// ---------- nachgestelltes GitHub: Issues, Kommentare, Zuweisung, Seiten zu 100, eigene Fehler ----------
async function makeGitHub() {
  const gh = { issues: [], comments: [], mails: [], hits: [], fail: null, lost: 0, drop: false, bot: "github-actions[bot]", ships: null, looks: 0 };
  // Was auf den Hauptzweig kam, Neuestes zuerst: [Ergebnis bei Cloudflare, hochgeladen vor so vielen Minuten, {end: Ergebnis vor so vielen Minuten, was: Ergebnis davor am selben Commit, app: anderer
  // Dienst, msg: Nachricht des Commits, sha: auf diesen Commit zurückgesetzt}]. Ergebnis: ein Wort von GitHub, "läuft" oder "" = noch nichts. Der älteste Commit heißt 1111…, der nächste 2222…
  // Wie in echt (nachgesehen am 25.12.2026): Jede Veröffentlichung hinterlässt ein „läuft“, das so stehen bleibt, und das Ergebnis als zweiten Eintrag. Ohne filter=all kommt nur der neueste
  const iso = m => new Date(Date.now() - m * MIN).toISOString(), LIST = [["success", 60], ["success", 90]];
  const pushes = () => ((typeof gh.ships === "function" ? gh.ships(gh.looks) : gh.ships) || LIST).map(([word, t, o = {}], i, l) => ({ sha: String(o.sha || l.length - i).repeat(40), at: iso(t), message: o.msg || "Neues", runs: [[o.was, t - 0.5], [word, o.end ?? Math.max(0, t - 0.5)]].filter(x => x[0]).flatMap(([c, at], n) => {
    const run = conclusion => ({ name: "Cloudflare Pages", app: { slug: o.app || "cloudflare-workers-and-pages" }, external_id: `${l.length - i}-${n}`, started_at: iso(at), completed_at: conclusion && iso(at), status: conclusion ? "completed" : "in_progress", conclusion }); return [run(null), ...(c === "läuft" ? [] : [run(c)])]; }) }));
  const runs = sha => pushes().filter(c => c.sha === sha).reverse().flatMap(c => c.runs).map((x, i) => ({ id: i + 1, ...x })).reverse();   // neueste zuerst, wie GitHub
  gh.add = x => { const i = { number: gh.issues.length + 1, state: "open", body: "", assignees: [], user: { login: gh.bot }, updated: gh.hits.length, ...x }; gh.issues.push(i); return i; };
  const s = await listen((q, r) => {
    let b = ""; q.on("data", d => b += d).on("end", () => {
      const u = new URL(q.url, "http://x"), m = q.method, p = u.pathname.replace("/repos/EmderBeast/test", ""), out = (st, j) => { r.writeHead(st, { "content-type": "application/json" }); r.end(JSON.stringify(j)); }, j = b ? JSON.parse(b) : null;
      gh.hits.push(m + " " + p);
      if (q.headers.authorization !== "Bearer tok") return out(401, { message: "Bad credentials" });
      const f = gh.fail && gh.fail(m, p); if (f) return f === "weg" ? q.socket.destroy() : f === "leer" ? out(200, {}) : out(f, { message: "nein" });
      if (m === "GET" && p === "/activity") { gh.looks++; return out(200, u.searchParams.get("ref") === "refs/heads/main" ? pushes().map(c => ({ after: c.sha, timestamp: c.at, activity_type: "pr_merge" })) : []); }
      if (m === "GET" && /^\/commits\/\d+\/check-runs$/.test(p)) return out(200, { check_runs: runs(p.split("/")[2]).filter(x => x.name === u.searchParams.get("check_name")).slice(0, u.searchParams.get("filter") === "all" ? 30 : 1) });
      if (m === "GET" && p.startsWith("/git/commits/")) return out(200, { message: pushes().find(c => p.endsWith(c.sha)).message });
      if (m === "GET" && p === "/issues") {
        const st = u.searchParams.get("state") || "open", per = +u.searchParams.get("per_page") || 30, page = +u.searchParams.get("page") || 1;
        const by = u.searchParams.get("creator"), list = gh.issues.filter(i => (st === "all" || i.state === st) && (!by || i.user.login === by)).sort((a, c) => u.searchParams.get("sort") === "updated" ? c.updated - a.updated : c.number - a.number); return out(200, list.slice((page - 1) * per, page * per));
      }
      if (m === "POST" && p === "/issues") { const i = gh.add({ title: j.title, body: j.body, assignees: gh.drop ? [] : (j.assignees || []).map(login => ({ login })) }); gh.mails.push("neu: " + i.title); return gh.lost-- > 0 ? out(502, { message: "Bad gateway" }) : out(201, i); }
      const one = gh.issues.find(i => i.number === +(/^\/issues\/(\d+)/.exec(p) || [])[1]); if (!one) return out(404, {});
      if (m === "PATCH") { if (j.state === "closed" && one.state === "open") gh.mails.push("zu: " + one.title); Object.assign(one, j, { updated: gh.hits.length }); return out(200, one); }
      if (m === "POST" && p.endsWith("/comments")) { gh.comments.push({ n: one.number, body: j.body }); gh.mails.push("Kommentar: " + one.title); return out(201, {}); }
      out(404, {});
    });
  });
  gh.url = s.url; gh.close = s.close; gh.open = () => gh.issues.filter(i => i.state === "open"); return gh;
}

const hub = await makeHub(), gh = await makeGitHub(); let all = "";   // all = alles, was je im Protokoll stand
const env = more => ({ HUB: hub.url, GITHUB_API_URL: gh.url, GITHUB_REPOSITORY: "EmderBeast/test", GITHUB_TOKEN: "tok", STATUS_WAIT: "5000", ...more });
const SHORT = { STATUS_WAIT: "700" };   // nur dort, wo wirklich keine Antwort kommt: ein langsamer Rechner soll keinen Ausfall vortäuschen
// Die Pausen dauern hier nicht wirklich 30 Sekunden: `rest` stellt nur die Uhr des Alarms vor
const go = async (more = {}, o = {}) => { const lines = []; let on = 0; const code = await run(env(more), { log: t => { lines.push(t); all += t + "\n"; }, now: () => Date.now() + on, rest: async ms => { on += ms; }, ...o }); return { code, t: lines.join("\n"), took: on }; };
const reset = () => { hub.fail = {}; hub.parts = {}; hub.log = []; hub.file = ""; hub.hits = []; gh.issues = []; gh.comments = []; gh.mails = []; gh.hits = []; gh.fail = null; gh.lost = 0; gh.drop = false; gh.ships = null; gh.looks = 0; };
const titles = () => gh.issues.map(i => i.title.replace("Status: ", "") + (i.state === "open" ? "" : " (zu)"));

// ---------- alles in Ordnung ----------
{ const r = await go(); ok(r.code === 0 && !gh.issues.length && gh.hits.every(h => h.startsWith("GET")) && /Alles, was sich prüfen ließ, ist in Ordnung/.test(r.t), "alles läuft: kein Issue, auf GitHub wird nur gelesen", [r, gh.hits]);
  ok(hub.hits.length === 10 && new Set(hub.hits).size === 10, "ein Blick genügt: zehn Anfragen", hub.hits);
  ok(["GET /", "GET /cc/", "GET /peak/", "GET /wiki/", "GET /discord/tabs.json", "HEAD /wiki/vid/tab-b-2026-12-16-f.mp4", "GET /api/acct/me", "GET /api/status", "GET /client/download/", "HEAD " + SECRET].every(h => hub.hits.includes(h)), "geprüft: Startseite, CC, Peak, Wiki, Datendatei, Video-Kopf, Anmeldung, Status-Dienst, Download nur als HEAD", hub.hits); }

// ---------- ein Ausfall von Anfang bis Ende ----------
{ reset(); const since = Date.now() - 37 * MIN; hub.parts.bot = { state: "down", code: "silent", at: since, since };
  let r = await go(); const i = gh.issues[0] || {};
  ok(r.code === 0 && gh.issues.length === 1 && i.title === "Status: Discord-Bot antwortet nicht" && i.state === "open", "Bot weg: genau ein Issue", [r, titles()]);
  ok((i.assignees[0] || {}).login === "EmderBeast" && i.body.includes("\n@EmderBeast\n") && gh.mails.length === 1, "zugewiesen an EmderBeast, eine Mail", [i, gh.mails]);
  ok(/Grund: kein Lebenszeichen seit mindestens 12 Minuten\./.test(i.body) && i.body.includes("- Seit: " + new Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Berlin", day: "2-digit", month: "2-digit", year: "numeric" }).format(since)) && i.body.includes("/status/") && i.body.includes(`<!-- hub-status:bot seit=${since} -->`), "Text: Grund, Beginn, Link zur Statusseite", i.body);
  ok(hub.hits.filter(h => h === "GET /api/status").length === 13, "erst nach 13 Blicken gemeldet, also nach gut sechs Minuten");
  hub.hits = []; for (let n = 0; n < 4; n++) await go(); ok(gh.issues.length === 1 && gh.mails.length === 1 && !gh.comments.length && hub.hits.filter(h => h === "GET /api/status").length === 4, "vier weitere Läufe: kein zweites Issue, keine Mail, je nur ein Blick", [titles(), gh.mails]);
  hub.parts = {}; hub.log = [{ part: "bot", state: "down", code: "silent", from: since, to: since + 35 * MIN }]; r = await go();
  ok(i.state === "closed" && i.state_reason === "completed" && gh.comments.length === 1 && /^Der Discord-Bot antwortet wieder\. Dauer: etwa 35 Minuten \(.* bis (\d\d\.\d\d\.\d{4}, )?\d\d:\d\d Uhr\)\.$/.test(gh.comments[0].body), "Bot wieder da: Kommentar mit der Dauer aus dem Verlauf des Hubs, Issue geschlossen", [i.state, gh.comments]);
  ok(/Beendet: .*Dauer: etwa 35 Minuten\./.test(i.body) && / ende=\d+ -->/.test(i.body) && /Issue #1 geschlossen/.test(r.t), "die Dauer steht auch im Issue", i.body);
  await go(); await go(); ok(gh.comments.length === 1 && gh.issues.length === 1 && gh.mails.length === 3, "danach Ruhe", gh.mails);
  hub.parts.bot = { state: "down", code: "silent", since: Date.now() - 20 * MIN }; await go(); ok(titles().join() === "Discord-Bot antwortet nicht (zu),Discord-Bot antwortet nicht", "ein neuer Ausfall bekommt ein neues Issue", titles()); }

// ---------- kein Fehlalarm ----------
for (const [name, f] of [["einmal 503", { n: 1, was: 503 }], ["zweimal 503", { n: 2, was: 503 }], ["einmal keine Verbindung", { n: 1, was: "weg" }], ["einmal keine Antwort", { n: 1, was: "stumm" }]]) {
  reset(); hub.fail["/cc/"] = f; const r = await go(f.was === "stumm" ? SHORT : {}); ok(!gh.issues.length && r.code === 0, "Aussetzer, " + name + ": keine Meldung", [r.t, titles()]);
}
{ reset(); hub.parts.srv_jp = { state: "down", code: "closed", since: Date.now() - 3 * MIN }; await go(); ok(!gh.issues.length, "Server seit drei Minuten weg: noch kein Alarm"); hub.parts.srv_jp.since = Date.now() - 7 * MIN; await go(); ok(titles().join() === OWN(2), "seit sieben Minuten: Alarm", titles());
  // Nacheinander neu gestartet: jeder zählt für sich, sonst wäre es zusammen ein Alarm
  const t = Date.now(); hub.parts = { srv_gl: { state: "down", code: "closed", since: t - 4 * MIN } }; hub.log = [{ part: "srv_jp", state: "down", code: "closed", from: t - 7 * MIN, to: t - 4 * MIN }, { part: "srv_gl", state: "down", code: "closed", from: t - 4 * MIN, to: null }]; await go();
  ok(titles().join() === OWN(2) + " (zu)" && /^Was nur Emder sieht \(Nr\. 2\), antwortet wieder\. Dauer: etwa 3 Minuten /.test(gh.comments[0].body), "der eine wieder da, der andere erst seit vier Minuten weg: das erste Issue geht zu, noch kein zweites", [titles(), gh.comments]);
  hub.parts.srv_jp = { state: "down", code: "closed", since: t - 2 * HOUR }; hub.log = []; await go(); hub.parts.srv_gl.since = t - 7 * MIN; await go(); ok(gh.open().length === 2 && gh.open().some(i => i.title.includes("Nr. 1")), "ist einer schon lange weg, meldet sich der zweite trotzdem", titles());
  const pub = all + JSON.stringify([gh.issues, gh.comments]).replace(/@[0-9a-f]{40}/g, ""); ok(gh.issues.every(i => /Statusseite, wenn du angemeldet bist/.test(i.body)) && !/server|japan|global|srv/i.test(pub), "weder Issue noch Protokoll sagen, was ausgefallen ist", pub); }
{ reset(); hub.parts = { chat: { state: "warn", code: "off" }, db: { state: "warn", code: "slow", ms: 2500, pct: 34 }, bot: { state: "unknown", code: "none", since: null }, srv_gl: { state: "unknown", code: "none", since: null }, sim: { state: "ok", code: "bot_soon" }, err: { n: 12 } }; const r = await go(); ok(!gh.issues.length, "abgeschalteter Chat, langsame Datenbank, Bot noch nie gemeldet, Bot-Version folgt noch: kein Alarm", [r.t, titles()]); }
{ reset(); hub.fail["/wiki/"] = { n: 3, was: 500 }; await go(); hub.fail = { "/wiki/": { n: 1, was: 0 } }; let k = 0; hub.fail["/wiki/"] = { get n() { return 1; }, set n(x) {}, get was() { return k++ % 2 ? 500 : 0; } }; await go(); ok(gh.open().length === 1 && !gh.comments.length, "Ende erst, wenn es zweimal hintereinander antwortet", [titles(), k]); }

// ---------- eine Ursache, eine Meldung ----------
{ reset(); hub.fail["*"] = 503; await go(); ok(titles().join() === "Hub antwortet nicht" && /Startseite: Antwort 503, CC-Seite: Antwort 503/.test(gh.issues[0].body), "der ganze Hub weg: ein Issue statt vieler", titles()); hub.fail = {}; await go(); ok(!gh.open().length && gh.comments.length === 1 && /^Der Hub antwortet wieder\. Dauer: etwa 1 Minute /.test(gh.comments[0].body), "und wieder zu", gh.comments); }
{ reset(); hub.parts.bot = { state: "down", code: "silent", since: Date.now() - HOUR }; await go(); hub.fail["*"] = "weg"; hub.parts = {}; await go(); ok(titles().join() === "Discord-Bot antwortet nicht,Hub antwortet nicht" && gh.open().length === 2, "Hub weg: über den Bot ist nichts bekannt, sein Issue bleibt, wie es ist", titles()); }
{ reset(); hub.fail["/api/acct/me"] = '{"on":false,"user":null,"off":true}'; await go(); ok(!gh.issues.length, "Anmeldung mit Absicht abgeschaltet: kein Alarm", titles()); hub.fail["/api/acct/me"] = '{"on":false,"user":null}'; await go(); ok(titles().join() === "Anmeldung antwortet nicht", "ohne Absicht (eine Einstellung fehlt): Alarm", titles()); }
{ // Erst ausgefallen und gemeldet, dann mit Absicht abgeschaltet: das Issue geht zu, sagt aber nicht, dass es wieder läuft
  reset(); const t = Date.now(); hub.fail["/api/acct/me"] = 500; hub.parts = { chat: { state: "down", code: "no_key", since: t - HOUR }, srv_jp: { state: "down", code: "closed", since: t - HOUR } }; await go(); const n = gh.open().length;
  hub.fail["/api/acct/me"] = '{"on":false,"user":null,"off":true}'; hub.parts = { chat: { state: "warn", code: "off" }, srv_jp: { state: "unknown", code: "none", since: null } }; hub.log = [{ part: "srv_jp", state: "down", code: "closed", from: t - HOUR, to: t - 20 * MIN }]; await go();
  ok(n === 3 && !gh.open().length && gh.comments.length === 3 && gh.comments.every(c => /^Das ist jetzt abgeschaltet und wird nicht mehr geprüft\. Dauer: /.test(c.body)) && gh.comments.some(c => /etwa 40 Minuten/.test(c.body)), "danach abgeschaltet, oder der Bot meldet den Server nicht mehr mit: die Issues gehen zu und sagen genau das", [n, titles(), gh.comments]); }
{ reset(); hub.fail["/api/status"] = 502; hub.fail["/api/acct/me"] = 502; await go(); ok(titles().join() === "Dienste des Hubs antworten nicht", "Dienste weg: ein Issue, die Anmeldung ist nur die Folge", titles()); }
{ reset(); hub.fail["/api/status"] = "<h1>Fehler</h1>"; await go(); ok(titles().join() === "Dienste des Hubs antworten nicht" && /unerwarteter Inhalt/.test(gh.issues[0].body), "Status-Dienst schickt etwas anderes als Daten: Ausfall", titles()); }
{ reset(); const t = Date.now() - 9 * MIN; hub.parts = { db: { state: "down", code: "no_answer", since: t, ms: null, pct: null }, chat: { state: "down", code: "db" }, bot: { state: "unknown", code: "no_db" }, srv_gl: { state: "unknown", code: "no_db" }, srv_jp: { state: "unknown", code: "no_db" }, err: { state: "unknown", code: "no_db", n: null } }; hub.fail["/api/acct/me"] = 500;
  await go(); ok(titles().join() === "Datenbank antwortet nicht", "Datenbank weg: ein Issue, Chat und Anmeldung sind die Folge", titles()); }
{ reset(); hub.fail = { "/cc/": 500, "/peak/": 500, "/wiki/": 500 }; await go(); ok(titles().join() === "Hub antwortet nicht" && /Grund: CC-Seite: Antwort 500, Peak-Seite: Antwort 500, Wiki: Antwort 500\./.test(gh.issues[0].body), "drei Seiten weg: ein Issue für den Hub", titles()); }
{ reset(); hub.fail["/cc/"] = "groß"; hub.sent = 0; const r = await go(); ok(!gh.issues.length && hub.sent < 3e6, `von einer großen Seite liest die Prüfung nur den Anfang`, [hub.sent, r.t]); }
{ reset(); hub.fail = { "/cc/": 500, "/peak/": 500 }; await go(); ok(titles().join() === "CC-Seite antwortet nicht,Peak-Seite antwortet nicht", "zwei Seiten weg: je ein Issue", titles()); hub.fail = { "/cc/": "<title>Fly High Hub</title>" }; await go(); ok(gh.open().length === 1 && gh.open()[0].title.includes("CC-Seite"), "falsche Seite unter der Adresse (Startseite statt CC) gilt als Ausfall", titles()); }

// ---------- jeder Teil hat seine Meldung ----------
for (const [title, f, p, why] of [
  ["Datendateien laden nicht", { "/discord/tabs.json": "{kaputt" }, {}, "unerwarteter Inhalt"], ["Videos laden nicht", { "/wiki/vid/tab-b-2026-12-16-f.mp4": 404 }, {}, "Antwort 404"], ["Videos laden nicht", { "/wiki/vid/tab-b-2026-12-16-f.mp4": "<title>Fly High Hub</title>" }, {}, "unerwarteter Inhalt"], ["Anmeldung antwortet nicht", { "/api/acct/me": 500 }, {}, "Antwort 500"],
  ["Download des Clients antwortet nicht", { [SECRET]: 404 }, {}, "Datei: Antwort 404"], ["Download des Clients antwortet nicht", { "/client/download/": "<p>leer</p>" }, {}, "Download-Seite: kein Link gefunden"],
  ["Web-Chat antwortet nicht", {}, { chat: { state: "down", code: "no_key" } }, "nimmt keine Fragen an"], ["Datenbank antwortet nicht", {}, { db: { state: "down", code: "readonly" } }, "Lesen geht, Speichern nicht"], ["Datenbank ist fast voll", {}, { db: { state: "warn", code: "full", pct: 83 } }, "zu 83 Prozent belegt"],
  ["Simulator-Version ist nicht überall gleich", {}, { sim: { state: "warn", code: "differs" } }, "nicht dieselbe Version"], ["Dienste melden viele Fehler", {}, { err: { state: "warn", code: "many", n: 31 } }, "31 in den letzten 24 Stunden"], ["Wiki antwortet nicht", { "/wiki/": "stumm" }, {}, "keine Antwort nach"]]) {
  reset(); hub.fail = f; hub.parts = p; await go(f["/wiki/"] === "stumm" ? SHORT : {}); const one = titles().join() === title && gh.issues[0].body.includes(why); hub.fail = {}; hub.parts = {}; await go(); ok(one && !gh.open().length && gh.comments.length === 1, `${title}: gemeldet und beendet (${why})`, [titles(), gh.issues.map(i => i.body)]);
}
for (const c of [405, 403]) { reset(); hub.fail[SECRET] = "head" + c; await go(); ok(!gh.issues.length && hub.hits.includes("GET " + SECRET), `Download-Server lehnt HEAD mit ${c} ab: ein Byte per GET genügt`, [titles(), hub.hits]); }
{ reset(); hub.parts.err = { state: "warn", code: "many", n: 21 }; await go(); hub.parts.err = { n: 18 }; await go(); ok(gh.open().length === 1, "Fehlerzahl knapp unter der Grenze: Issue bleibt offen"); hub.parts.db = { state: "warn", code: "full", pct: 80 }; await go(); hub.parts.db = { pct: 79 }; await go(); ok(gh.open().length === 2, "Füllstand knapp unter der Grenze: bleibt offen", titles()); hub.parts = {}; await go(); ok(!gh.open().length, "mit Abstand darunter: geschlossen", titles()); }
{ reset(); hub.parts = { bot: { state: "down", code: "silent", since: NaN, at: 1e300 }, db: { state: "warn", code: "full", pct: "viel" }, sim: null, neu: { id: "x", state: "down" }, err: { id: "err", state: "down", code: "ganz_neu", n: "<b>" }, chat: { state: "down", code: "no_key", since: -5e17 }, srv_jp: { state: "down", code: "closed", since: Date.now() + 2000 } }; const r = await go();
  ok(r.code === 0 && titles().includes("Discord-Bot antwortet nicht") && titles().includes("Web-Chat antwortet nicht") && !/<b>|NaN|Invalid/.test(gh.issues.map(i => i.body).join()), "Unsinn in der Antwort hält den Alarm nicht auf und kommt nicht ins Issue", [r, gh.issues.map(i => i.body)]); }

// ---------- Tageslimit der Datenbank (chat-api/quota.js): erst die Vorwarnung, dann der Ausfall mit Uhrzeit ----------
const NODB = { state: "unknown", code: "no_db", since: null }, atLimit = (code, until) => ({ db: { state: "down", code, since: null, ms: null, pct: null, until }, ...(code === "limit" ? { chat: { state: "down", code: "db", since: null }, bot: NODB, srv_gl: NODB, srv_jp: NODB, err: { ...NODB, n: null } } : {}) });
const clock = t => new Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Berlin", hour: "2-digit", minute: "2-digit" }).format(t);
{ reset(); const t = Date.now(), until = t + 5 * HOUR, near = { db: { state: "warn", code: "near", since: t - HOUR, until } }; hub.parts = near; const r = await go();
  ok(r.code === 0 && titles().join() === "Datenbank ist fast am Tageslimit" && gh.issues[0].body.includes(`Grund: mindestens 70 Prozent sind verbraucht. Ist es erreicht, gehen Anmelden, Speichern und Community bis ${clock(until)} Uhr nicht.`), "nah am Tageslimit: ein Issue, bevor etwas ausfällt", [titles(), gh.issues.map(i => i.body)]);
  hub.parts = atLimit("limit", until); hub.log = null; hub.fail["/api/acct/me"] = 503; await go(); await go();
  ok(titles().join() === "Datenbank ist fast am Tageslimit,Datenbank antwortet nicht" && gh.issues[1].body.includes(`Grund: Das Tageslimit ist erreicht, Anmelden, Speichern und Community gehen erst ab ${clock(until)} Uhr wieder.`), "erreicht: ein zweites Issue sagt, ab wann es wieder geht, das erste bleibt offen", [titles(), gh.issues.map(i => i.body)]);
  hub.parts = {}; hub.fail = {}; hub.log = [{ part: "db", state: "warn", code: "near", from: t - HOUR, to: t - 20 * MIN }]; await go();
  ok(!gh.open().length && /^Das Tageslimit der Datenbank hat neu begonnen\. Dauer: etwa 40 Minuten /.test(gh.comments.find(c => c.n === 1).body) && /^Die Datenbank antwortet wieder\./.test(gh.comments.find(c => c.n === 2).body), "am nächsten Tag: beide gehen zu", [titles(), gh.comments]);
  hub.parts = { db: { ...near.db, since: Date.now() } }; await go(); ok(gh.open().length === 1 && gh.issues.length === 3, "am Tag darauf wieder nah dran: ein neues Issue", titles()); }
{ reset(); const until = Date.now() + 5 * HOUR; hub.parts = atLimit("limit_w", until); await go(); ok(titles().join() === "Datenbank antwortet nicht" && gh.issues[0].body.includes(`Grund: Das Tageslimit fürs Speichern ist erreicht, Speichern geht erst ab ${clock(until)} Uhr wieder.`), "nur das Speichern ist am Limit: das steht so im Issue", gh.issues.map(i => i.body)); }
for (const until of [undefined, "<b>", 1e300, Date.now() - MIN, Date.now() + 900 * HOUR]) { reset(); hub.parts = atLimit("limit", until); await go(); const one = (gh.issues[0] || {}).body || ""; reset(); hub.parts = { db: { state: "warn", code: "near", until } }; await go(); const two = (gh.issues[0] || {}).body || "";
  if (!/Community gehen heute nicht mehr\./.test(one) || !/Community bis zum nächsten Tag nicht\./.test(two) || /<b>|NaN|Invalid/.test(one + two)) ok(false, "Unsinn als Uhrzeit: " + until, [one, two]); }
ok(true, "Unsinn als Uhrzeit kommt nicht ins Issue");
{ reset(); const t = Date.now(); hub.parts.db = { state: "warn", code: "near", pct: 83, since: t - 4 * HOUR, until: t + HOUR }; await go(); ok(titles().sort().join() === "Datenbank ist fast am Tageslimit,Datenbank ist fast voll", "nah am Tageslimit und fast voll zugleich: beides wird gemeldet", titles());
  hub.parts.db = { state: "warn", code: "full", pct: 83, since: t - 4 * HOUR }; hub.log = [{ part: "db", state: "warn", code: "full", from: t - 9 * HOUR, to: t - 3 * HOUR }]; await go(); ok(gh.open().length === 1 && gh.open()[0].title.endsWith("fast voll") && /Tageslimit .* Dauer: etwa 4 Stunden /.test(gh.comments[0].body), "ist nur das eine vorbei, geht nur das eine zu, mit seiner eigenen Dauer", [titles(), gh.comments]); }

// ---------- Veröffentlichungen: Scheitert eine bei Cloudflare, antwortet der Hub weiter, nur mit dem alten Stand ----------
{ const SHIP = "Letzte Änderung ist nicht online", ZU = SHIP + " (zu)", LIVE = ["success", 90], since = i => Math.round((Date.now() - +/seit=(\d+)/.exec((gh.issues.at(i) || {}).body)[1]) / MIN), took = i => (/Dauer: etwa (.+?) \(/.exec((gh.comments[i] || {}).body) || [])[1], ship = () => titles().filter(t => t.startsWith(SHIP)).join();
  const day = t => new Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Berlin", day: "2-digit", month: "2-digit", year: "numeric" }).format(t), then = async (...l) => { let r; for (gh.ships of l) r = await go(); return r; }, start = (...l) => { reset(); return then(...l); };
  let r = await start(null); ok(!gh.issues.length && gh.hits.filter(h => /activity|commits/.test(h)).length === 4, "die letzte Veröffentlichung gelang: zwei Anfragen vorweg, zwei beim Blick, kein Issue", [r, gh.hits]);
  const old = Date.now() - 90 * MIN; r = await start([["failure", 3], LIVE]); const b = (gh.issues[0] || {}).body || "";
  ok(r.code === 0 && titles().join() === SHIP && since(0) === 3 && gh.mails.length === 1 && b.includes(`Grund: Cloudflare hat die Veröffentlichung abgebrochen (Commit 22222222, von dort führt ein Link zum Protokoll). Besucher sehen noch den Stand vom ${day(old)}, ${clock(old)} Uhr. Die nächste Änderung, die durchgeht, bringt alles mit. Sofort geht es von Hand: in Cloudflare „Retry deployment“.`), "sie scheitert: ein Issue sagt, was Besucher sehen und was hilft", [r, titles(), b]);
  await then([["failure", 1], ["failure", 3], LIVE], [["failure", 1], ["failure", 3], LIVE]); ok(gh.issues.length === 1 && gh.mails.length === 1, "die nächste scheitert auch: es bleibt bei dem einen Issue", titles());
  await start([["failure", 49], LIVE], [["success", 5], ["success", 20, { end: 19 }], ["failure", 41], ["failure", 49], ["success", 136], ["failure", 200], ["success", 300]]);
  ok(ship() === ZU && /^Die letzte Änderung ist jetzt online\. /.test(gh.comments[0].body) && took(0) === "30 Minuten", "die übernächste geht durch: Issue zu, die Dauer reicht bis zu ihr", [titles(), gh.comments]);
  await start([["failure", 1], ["failure", 8], ["failure", 30], LIVE]); ok(titles().join() === SHIP && /hat die letzten 3 Veröffentlichungen abgebrochen \(zuletzt Commit 44444444, von dort/.test(gh.issues[0].body) && since(0) === 30, "drei auf einmal: ein Issue, Beginn ist die erste", gh.issues.map(i => i.body));
  for (const api of [0, 503]) { await start([["failure", 70], LIVE]); hub.fail["/api/status"] = api; await then([["failure", 2], ["success", 20], ["success", 26, { end: 25 }], ["failure", 41], ["failure", 48], ["failure", 70], ["success", 136]]);
    ok(ship() === ZU + "," + SHIP && took(0) === "45 Minuten" && since(-1) === 2, `dazwischen ging es, dann scheitert wieder eine: das alte Issue endet mit seiner Dauer, die neue bekommt ein eigenes${api ? ", auch wenn der Status-Dienst gerade nicht antwortet" : ""}`, [titles(), gh.comments]); }
  // „Retry deployment“ gehört zum selben Commit. Vorbei ist es erst, wenn wirklich etwas online ist
  const BAD = [["failure", 50], LIVE], RETRY = [["läuft", 50, { was: "failure", end: 1 }], LIVE];
  await start(BAD, RETRY, [["cancelled", 50, { was: "failure", end: 1 }], LIVE]); ok(ship() === SHIP && !gh.comments.length, "gemeldet, und jemand wiederholt und bricht ab: Das Issue bleibt offen", titles());
  await start(BAD, RETRY, [["success", 50, { was: "failure", end: 40 }], LIVE]); ok(ship() === ZU && took(0) === "10 Minuten", "die Wiederholung gelang: Issue zu, mit der Dauer bis dahin", [titles(), gh.comments]);
  await start(BAD, [["success", 40.5, { was: "success", end: 5 }], ["failure", 50], LIVE]); ok(ship() === ZU && took(0) === "10 Minuten", "die nächste gelang, und jemand wiederholt sie später: Es zählt das erste Mal", [titles(), gh.comments]);
  await start(BAD, [["failure", 50, { was: "failure", end: 1 }], LIVE]); ok(ship() === SHIP && gh.mails.length === 1, "die Wiederholung scheiterte auch: Es ist derselbe Ausfall", titles());
  await start(BAD, [["failure", 5], ["success", 50, { was: "failure", end: 40 }], LIVE]); ok(ship() === ZU + "," + SHIP && took(0) === "10 Minuten" && since(-1) === 5, "die Wiederholung gelang, danach scheitert die nächste: ein neuer Ausfall", [titles(), gh.comments]);
  // Veröffentlichungen überschneiden sich: Die davor wird oft erst fertig, wenn die nächste schon hochgeladen ist
  const LATE = ["success", 26, { end: 24 }]; await start([["läuft", 25], LATE], [["cancelled", 25, { end: 1 }], LATE]); ok(ship() === SHIP && since(0) === 25, "eine hängt und wird abgebrochen: Die davor, die erst danach fertig war, beendet den Ausfall nicht", [titles(), gh.comments]);
  await then([["failure", 25, { end: 1 }], LATE]); ok(ship() === SHIP && gh.mails.length === 1, "oder sie scheitert zum Schluss: Es bleibt derselbe Ausfall", titles());
  await start([["failure", 25], LATE], [["success", 25, { was: "failure", end: 10 }], LATE]); ok(ship() === ZU && took(0) === "15 Minuten", "auch wenn eine Wiederholung gelingt, zählt für das Ende nur sie, nicht die davor", [titles(), gh.comments]);
  await start([["failure", 70], LIVE], [["failure", 25], ["success", 30, { end: 20 }], ["failure", 70], LIVE]); ok(ship() === SHIP && gh.mails.length === 1, "eine gelingt, während die nächste schon scheitert: Die letzte Änderung fehlt weiter, also derselbe Ausfall", [titles(), gh.comments]);
  await then([["success", 5, { end: 4 }], ["failure", 25], ["success", 30, { end: 20 }], ["failure", 70], LIVE]); ok(ship() === ZU && took(0) === "1 Stunde 6 Minuten", "und vorbei ist er mit der nächsten, die gelingt", [titles(), gh.comments]);
  const OLD = end => ["success", 50, { was: "failure", end }]; await start(BAD, [["failure", 40], OLD(1), LIVE]); ok(ship() === SHIP && gh.mails.length === 1, "die nächste scheiterte auch, und jemand wiederholt nur die ältere: Es bleibt derselbe Ausfall", [titles(), gh.comments]);
  await then([["success", 5, { end: 4 }], ["failure", 40], OLD(10), LIVE]); ok(ship() === ZU && took(0) === "46 Minuten", "auch der endet erst, wenn die letzte Änderung online ist", [titles(), gh.comments]);
  // Läuft gerade eine, wartet der Alarm auf ihr Ergebnis
  const NOW = word => n => (n < 3 ? [["läuft", 1], ["failure", 5], LIVE] : [[word, 2], ["failure", 5], LIVE]);
  r = await start(NOW("failure")); ok(titles().join() === SHIP && since(0) === 5 && r.took === 2 * MIN && /^Gerade wird eine Änderung veröffentlicht\. Neuer Blick in 30 Sekunden\./m.test(r.t), "gescheitert, die nächste läuft schon und scheitert auch: noch im selben Lauf ein Issue", [r, titles()]);
  r = await start(NOW("success")); ok(!gh.issues.length && r.took === MIN && r.t.endsWith("ist in Ordnung."), "gescheitert, die nächste läuft schon und geht durch: kein Alarm", [r, titles()]);
  r = await start(n => (n < 3 ? [["failure", 5], LIVE] : n < 4 ? [["", 0], ["failure", 5], LIVE] : [["success", 1], ["failure", 5], LIVE])); ok(!gh.issues.length && /Fehlte nur zeitweise, darum unverändert: Letzte Änderung\./.test(r.t), "gescheitert, und während der Alarm hinsieht, geht die nächste durch: kein Alarm", [r, titles()]);
  reset(); hub.fail["/cc/"] = 503; r = await then([["läuft", 1], LIVE]); ok(titles().join() === "CC-Seite antwortet nicht" && r.took === 4 * MIN && /Unklar, darum unverändert: Letzte Änderung\./.test(r.t), "sie wird nicht fertig: Nach drei Minuten geht es weiter, und alles andere wird geprüft wie sonst", [r, titles()]);
  const OPEN = "Unklar, darum unverändert: Letzte Änderung.", FAILED = "hat die Veröffentlichung abgebrochen (Commit 22222222,";
  for (const [name, l, want, note = "ist in Ordnung."] of [["die neueste ist fünf Minuten alt und ohne Ergebnis", [["", 5], LIVE], "", OPEN], ["übersprungen und von Hand abgebrochen", [["skipped", 25], ["cancelled", 45], LIVE]], ["mit Absicht nicht veröffentlicht", [["", 40, { msg: "[CF-Pages-Skip] Nur eine Notiz" }], ["", 45, { msg: "[skip ci] Noch eine" }], LIVE]],
    ["von Hand wiederholt, und es gelang", [["success", 9, { was: "failure", end: 5 }], LIVE]], ["ein alter Commit wird gerade wiederholt", [["läuft", 50, { was: "failure", end: 1 }], LIVE], "", OPEN], ["noch einmal wiederholt, obwohl es online war, und das scheitert", [["failure", 9, { was: "success", end: 5 }], LIVE]], ["nur Abgebrochenes, mehr ist nicht zu sehen", [["cancelled", 5]], "", OPEN],
    ["die neueste läuft, die davor scheiterte, und davor bekam eine nie ein Ergebnis", [["läuft", 1], ["failure", 5], ["", 25], LIVE], "", OPEN], ["die neueste ist online, und jemand wiederholt gerade die alte", [["success", 5], ["läuft", 50, { was: "failure", end: 1 }], LIVE]], ["zurückgesetzt auf einen alten Commit, und das ist online", [["success", 5, { sha: 1 }], ["success", 60], LIVE]],
    ["zurückgesetzt auf einen alten Commit, und das scheitert", [["failure", 5, { sha: 1 }], ["success", 60], LIVE], "hat die Veröffentlichung abgebrochen (Commit 11111111,"], ["wenige Minuten später zurückgesetzt, und das scheitert", [["failure", 5, { sha: 1 }], ["success", 7], ["success", 9]], "hat die Veröffentlichung abgebrochen (Commit 11111111,"], ["die neueste scheiterte, und jemand wiederholt gerade die alte", [["failure", 5], ["läuft", 50, { was: "failure", end: 1 }], LIVE], "hat die Veröffentlichung abgebrochen (Commit 33333333,"], ["gescheitert, und die Wiederholung bricht jemand ab", [["cancelled", 50, { was: "failure", end: 1 }], LIVE], FAILED], ["mit Absicht nicht veröffentlicht, aber die davor scheiterte", [["", 40, { msg: "[CI Skip] x" }], ["failure", 45], LIVE], FAILED],
    ["nach 25 Minuten kein Ergebnis", [["", 25, { msg: "Test für [CF-Pages-Skip]" }], LIVE], "ist mit der Veröffentlichung nach 20 Minuten noch nicht fertig (Commit 22222222). Besucher sehen noch den Stand vom"], ["hängt seit 25 Minuten, dahinter wartet die nächste", [["", 2], ["läuft", 25], LIVE], "noch nicht fertig (Commit 22222222)"],
    ["ein Ergebnis von jemand anderem zählt nicht", [["success", 25, { app: "wer-anders" }], LIVE], "noch nicht fertig (Commit 22222222)"], ["keine der letzten gelang", [["timed_out", 5], ["failure", 9]], "Besucher sehen noch einen älteren Stand."]])
  { r = await start(l); ok(r.code === 0 && (want ? titles().join() === SHIP && gh.issues[0].body.includes(want) : !gh.issues.length && r.t.endsWith(note)), name + (want ? ": Issue" : ": kein Alarm"), [r, titles(), gh.issues.map(i => i.body)]); }
  for (const [name, no] of [["die Liste", /^\/activity$/], ["das Ergebnis des neuesten", /\/2+\/check-runs$/], ["die Nachricht des neuesten", /^\/git\/commits\/2+$/]]) for (const code of [403, 502]) { reset(); let n = 0; gh.fail = (m, p) => no.test(p) && (code === 403 || n++ < 2) ? code : 0; if (code === 403) hub.parts.bot = { state: "down", code: "silent", since: Date.now() - HOUR }; r = await then([["", 25], LIVE]);
    ok(r.code === (code === 403 ? 1 : 0) && titles().join() === (code === 403 ? "Discord-Bot antwortet nicht" : SHIP) && (code === 502 || /Unklar, darum unverändert: Letzte Änderung\.[^]*Ob die letzte Änderung online ist, ließ sich nicht nachsehen: GitHub GET \/\S+: Antwort 403\.$/.test(r.t)), `GitHub sagt ${name} nicht (${code}): ${code === 403 ? "unklar, der Rest wird trotzdem geprüft, und der Lauf wird rot" : "noch einmal fragen, dann geht es"}`, [r, titles()]); }
  for (const [name, code, of, red] of [["ist nicht zu erreichen", 503, 99, 0], ["verbietet es nur beim ersten Mal", 403, 1, 0], ["antwortet anders als gewohnt", "leer", 99, 1]]) { reset(); let n = 0; gh.fail = (m, p) => p === "/activity" && n++ < of ? code : 0; r = await then([LIVE]);
    ok(r.code === red && !gh.issues.length && (red ? /ließ sich nicht nachsehen: TypeError in check\.mjs:\d+\.$/ : /^(?!.*nachsehen)/s).test(r.t), `GitHub ${name}: ${red ? "Der Lauf wird rot" : "Der Lauf bleibt grün"}`, r); }
  reset(); hub.fail["*"] = 503; await then([["läuft", 1], ["failure", 5], LIVE]); ok(titles().join() === "Hub antwortet nicht", "ist der ganze Hub weg, zählt erst einmal nur das", titles()); }

// ---------- Issues: eigene, fremde, von Hand geschlossene ----------
{ reset(); const since = Date.now() - HOUR, mark = `<!-- hub-status:bot seit=${since} -->`; gh.add({ title: "Status: Discord-Bot antwortet nicht", body: mark, user: { login: "jemand" } }); gh.add({ title: "x", body: mark, pull_request: {} }); hub.parts.bot = { state: "down", code: "silent", since };
  await go(); ok(gh.issues.length === 3 && gh.issues[2].user.login === gh.bot, "ein nachgemachtes Issue von jemand anderem zählt nicht", titles()); hub.parts = {}; await go(); ok(gh.issues[0].state === "open" && gh.issues[2].state === "closed", "und wird auch nicht geschlossen", titles()); }
{ reset(); hub.parts.bot = { state: "down", code: "silent", since: Date.now() - HOUR }; await go(); for (let n = 0; n < 130; n++) gh.add({ title: "PR " + n, pull_request: {}, user: { login: "x" } }); await go(); ok(gh.issues.filter(i => !i.pull_request).length === 1, "auch hinter 130 anderen Einträgen wiedergefunden", titles().slice(0, 3)); }
{ reset(); hub.parts.bot = { state: "down", code: "silent", since: Date.now() - HOUR }; await go(); gh.issues[0].state = "closed"; gh.issues[0].updated = 1e9; await go(); await go(); ok(gh.issues.length === 1 && !gh.comments.length, "von Hand geschlossen: für diesen Ausfall kein neues", titles());
  for (let n = 0; n < 250; n++) gh.add({ title: "PR " + n, state: "closed", pull_request: {}, user: { login: "x" }, updated: 2e9 + n }); await go(); ok(gh.issues.filter(i => !i.pull_request).length === 1, "auch nicht, wenn seitdem 250 Pull Requests zugingen", titles().slice(0, 3)); gh.issues.length = 1;
  hub.parts = {}; const n = gh.mails.length; await go(); ok(/ ende=/.test(gh.issues[0].body) && gh.mails.length === n && !gh.comments.length, "Ende still vermerkt, ohne Mail"); hub.parts.bot = { state: "down", code: "silent", since: Date.now() - 13 * MIN }; await go(); ok(gh.issues.length === 2 && gh.open().length === 1, "der nächste Ausfall wird wieder gemeldet", titles()); }
{ reset(); const t = Date.now() - HOUR; hub.fail = { "/wiki/": 500, "/peak/": 500, "/wiki/vid/tab-b-2026-12-16-f.mp4": 500, "/api/acct/me": 500, [SECRET]: 500 }; hub.parts = { chat: { state: "down", code: "no_key", since: t }, bot: { state: "down", code: "silent", since: t } }; const r = await go(); ok(gh.issues.length === 5 && /Weitere Ausfälle meldet der nächste Lauf/.test(r.t), "höchstens fünf neue Issues je Lauf", titles()); await go(); ok(gh.issues.length === 7 && new Set(titles()).size === 7, "der nächste Lauf meldet den Rest, nichts doppelt", titles()); }

// ---------- zweiter Ausfall, bevor jemand das Ende des ersten gesehen hat ----------
for (const hand of [false, true]) {
  reset(); const t = Date.now(), was = [t - 4 * HOUR, t - 3 * HOUR], now2 = t - HOUR; hub.parts.bot = { state: "down", code: "silent", at: was[0], since: was[0] }; await go(); if (hand) gh.issues[0].state = "closed"; const m = gh.mails.length;
  hub.parts.bot = { state: "down", code: "silent", at: now2, since: now2 }; hub.log = [{ part: "bot", state: "down", code: "silent", from: now2, to: null }, { part: "db", state: "warn", code: "full", from: was[0], to: t - 2 * HOUR }, { part: "bot", state: "down", code: "silent", from: was[0], to: was[1] }];
  hub.hits = []; const r = await go(), [a, b] = gh.issues, n = hand ? "von Hand geschlossen" : "Issue noch offen", looks = hub.hits.filter(h => h === "GET /api/status").length;
  ok(r.code === 0 && gh.issues.length === 2 && a.state === "closed" && a.body.includes(` ende=${was[1]} -->`) && b.state === "open" && b.body.includes(`seit=${now2} -->`) && looks === 13, `Bot war dazwischen wieder da (${n}): der alte Ausfall endet, der neue bekommt ein eigenes Issue`, [titles(), looks, gh.issues.map(i => i.body.slice(-120))]);
  ok(hand ? gh.mails.length === m + 1 && !gh.comments.length : gh.comments.length === 1 && /Dauer: etwa 1 Stunde \(/.test(gh.comments[0].body), hand ? "die einzige Mail ist die zum neuen" : "mit der richtigen Dauer", [gh.mails, gh.comments]);
  await go(); await go(); ok(gh.issues.length === 2 && gh.open().length === 1, "danach bleibt es dabei", titles());
  hub.parts = {}; hub.log = [{ part: "bot", state: "down", code: "silent", from: now2, to: t - 30 * MIN }, { part: "bot", state: "down", code: "silent", from: was[0], to: was[1] }]; await go(); ok(!gh.open().length && b.body.includes(` ende=${t - 30 * MIN} -->`), "und das zweite schließt sich mit seinem eigenen Ende", titles());
}
{ // Bot: ein späteres letztes Zeichen beweist, dass er dazwischen da war, auch wenn im Verlauf nichts steht (er sagt nichts über seine Versuche)
  reset(); const t = Date.now(); hub.parts.bot = { state: "down", code: "silent", at: t - 4 * HOUR, since: t - 4 * HOUR }; await go(); hub.parts.bot = { state: "down", code: "silent", at: t - HOUR, since: t - HOUR }; hub.log = [{ part: "bot", state: "down", code: "silent", from: t - HOUR, to: null }]; await go(); await go();
  ok(titles().join() === "Discord-Bot antwortet nicht (zu),Discord-Bot antwortet nicht" && gh.comments.length === 1 && /Dauer: etwa 3 Stunden \(/.test(gh.comments[0].body), "Bot war dazwischen da, im Verlauf steht davon nichts: trotzdem ein neues Issue", [titles(), gh.comments]); }
{ // Mitten im Hinsehen antwortet der Dienst einmal nicht. Dieser Blick zählt nicht mit, die Meldung kommt trotzdem
  for (const [n, f] of [["einmal", { n: 1, was: 502 }], ["dreimal", { n: 3, was: "weg" }]]) { reset(); const since = Date.now() - HOUR; let k = 0; hub.parts = { get bot() { if (++k === 5) hub.fail["/api/status"] = f; return { state: "down", code: "silent", at: since, since }; } }; const r = await go();
    ok(r.code === 0 && titles().join() === "Discord-Bot antwortet nicht" && r.took >= 6 * MIN && r.took < 7 * MIN, `Bot weg, und der Status-Dienst antwortet zwischendurch ${n} nicht: trotzdem gemeldet, und nur der Bot`, [titles(), r]); }
  reset(); let k = 0; hub.fail["/wiki/"] = 500; hub.fail["/peak/"] = { get n() { return 1; }, set n(x) {}, get was() { return k++ < 1 ? 500 : 0; } }; const r = await go(); ok(titles().join() === "Wiki antwortet nicht" && /Fehlte nur zeitweise, darum unverändert: Peak-Seite\./.test(r.t), "was nur einmal fehlte, meldet niemand, aber es steht im Protokoll", [titles(), r.t]);
}
{ // Der Status-Dienst antwortet kaum noch: nach zehn Minuten ist Schluss, der nächste Lauf sieht weiter
  reset(); let k = 0; hub.parts.bot = { state: "down", code: "silent", since: Date.now() - HOUR }; hub.fail["/api/status"] = { get n() { return 1; }, set n(x) {}, get was() { return k++ ? (k % 2 ? 0 : 502) : 0; } }; const r = await go(); ok(r.code === 0 && r.took <= 10.5 * MIN, "nach zehn Minuten ist Schluss", [titles(), r]); }
{ // Issue offen, und beim ersten Blick antwortet der Dienst nicht: danach zählt, was die nächsten sagen
  reset(); const since = Date.now() - HOUR; hub.parts.bot = { state: "down", code: "silent", at: since, since }; hub.parts.srv_jp = { state: "down", code: "closed", since }; await go(); hub.parts = {}; hub.log = [{ part: "bot", state: "down", code: "silent", from: since, to: since + 20 * MIN }]; let k = 0; hub.fail["/api/status"] = { get n() { return 1; }, set n(x) {}, get was() { return k++ === 1 ? 502 : 0; } }; const r = await go();
  ok(!gh.open().length && gh.comments.length === 2 && /Dauer: etwa 20 Minuten \(/.test(gh.comments.map(c => c.body).join()), "wieder da, ein Blick dazwischen ohne Auskunft: beide Issues zu, mit der Dauer aus dem Verlauf", [titles(), gh.comments, r]); }
{ // Gleich nach einem Ausfall der Datenbank fehlt das Zeichen des Bots, bis er es wieder versucht: höchstens 5 Minuten
  reset(); let n = 0; const t = Date.now(); hub.parts = { get bot() { return n++ < 10 ? { state: "down", code: "silent", at: t - 5 * HOUR, since: t - 5 * HOUR } : {}; } }; hub.fail["/wiki/"] = 500; const r = await go();
  ok(r.code === 0 && titles().join() === "Wiki antwortet nicht" && n === 11, "Datenbank wieder da, der Bot meldet sich nach fünf Minuten: kein Alarm für ihn, alles andere wird trotzdem gemeldet", [titles(), n]); }
{ reset(); const t = Date.now(); hub.parts.bot = { state: "down", code: "silent", since: t - 4 * HOUR }; await go(); hub.parts = {}; hub.log = [{ part: "bot", state: "down", code: "silent", from: t - 2 * HOUR, to: t - HOUR }, { part: "bot", state: "down", code: "silent", from: t - 4 * HOUR, to: t - 3 * HOUR }]; await go();
  ok(!gh.open().length && /Dauer: etwa 1 Stunde \(/.test(gh.comments[0].body), "zwei Ausfälle vorbei, bevor jemand nachsah: die Dauer ist die des gemeldeten", gh.comments); }
{ // Datenbank: ist sie ganz weg, gibt es keinen Verlauf, dann bleibt es bei dem einen Issue. Geht noch Lesen, steht dort, dass sie dazwischen wieder da war
  reset(); const t = Date.now(), db = (code, log) => { hub.parts.db = { state: "down", code, at: Date.now(), since: null, ms: null, pct: null }; hub.log = log; }; db("no_answer", null); await go(); gh.issues[0].body = gh.issues[0].body.replace(/seit=\d+/, "seit=" + (t - 5 * HOUR));
  await go(); ok(gh.issues.length === 1 && !gh.comments.length, "Datenbank noch immer weg: ein Issue", titles());
  db("readonly", [{ part: "db", state: "down", code: "no_answer", from: t - 5 * HOUR - MIN, to: t - 2 * HOUR }]); await go(); ok(gh.issues.length === 2 && gh.open().length === 1 && gh.issues[0].body.includes(` ende=${t - 2 * HOUR} -->`), "sie ging dazwischen wieder: neues Issue, das alte endet mit der richtigen Zeit", titles());
}
{ // Ende im Verlauf: nur Einträge, die zum Issue passen. Vor dem Ausfall war die Datenbank gelb (fast voll), dieser Hinweis endete, als sie ausfiel
  reset(); const t = Date.now(); hub.parts.db = { state: "down", code: "no_answer", at: t, since: null }; hub.log = null; await go(); const from = t - 5 * HOUR; gh.issues[0].body = gh.issues[0].body.replace(/seit=\d+/, "seit=" + from);
  hub.parts = {}; hub.log = [{ part: "db", state: "down", code: "no_answer", from: from + 3 * MIN, to: t - HOUR }, { part: "db", state: "warn", code: "full", from: t - 90 * HOUR, to: from + 3 * MIN }]; await go(); ok(!gh.open().length && /Dauer: etwa 4 Stunden \(/.test(gh.comments[0].body), "die Dauer ist die des Ausfalls, nicht die bis zum Ende des Hinweises davor", gh.comments); }
{ // Fehlerzahl: schwankt sie um die Grenze, ist das ein Ausfall. Beendet ist er mit dem letzten Ende
  reset(); const t = Date.now(); hub.parts.err = { state: "warn", code: "many", n: 31, since: t - 13 * HOUR }; await go(); hub.parts = {}; hub.log = [{ part: "err", state: "warn", code: "many", from: t - 11 * HOUR, to: t - HOUR }, { part: "err", state: "warn", code: "many", from: t - 13 * HOUR, to: t - 12 * HOUR }]; await go();
  ok(!gh.open().length && /Dauer: etwa 12 Stunden \(/.test(gh.comments[0].body), "viele Fehler mit einer Stunde Pause: die Dauer geht bis zum letzten Ende", gh.comments); }
{ reset(); const t = Date.now(); hub.parts = { db: { state: "warn", code: "full", pct: 81, since: t - 4 * HOUR }, err: { state: "warn", code: "many", n: 25, since: t - 4 * HOUR } }; await go(); hub.parts = { db: { state: "warn", code: "full", pct: 81, since: t - HOUR }, err: { state: "warn", code: "many", n: 25, since: t - HOUR } };
  hub.log = [["db", "full"], ["err", "many"]].flatMap(([part, code]) => [{ part, state: "warn", code, from: t - HOUR, to: null }, { part, state: "warn", code, from: t - 4 * HOUR, to: t - 3 * HOUR }]); await go(); ok(gh.issues.length === 2 && gh.open().length === 2, "Hinweise schwanken um ihre Grenze: kein zweites Issue", titles()); }
{ reset(); const t = Date.now(), H = HOUR, full = since => ({ db: { state: "warn", code: "full", pct: 81, since }, err: { state: "warn", code: "many", n: 25, since } }); hub.parts = full(t - 80 * H); await go(); for (const i of gh.issues) i.state = "closed"; hub.parts = full(t - H); hub.log = [["db", "full"], ["err", "many"]].flatMap(([part, code]) => [{ part, state: "warn", code, from: t - H, to: null }, { part, state: "warn", code, from: t - 80 * H, to: t - 40 * H }]); await go(); await go();
  ok(gh.issues.length === 4 && gh.open().length === 2 && gh.issues.slice(0, 2).every(i => i.body.includes(` ende=${t - 40 * H} -->`)), "von Hand geschlossen, dann über einen Tag lang gut, jetzt wieder: ein neues Issue", [titles(), gh.issues.map(i => i.body.slice(-90))]); }

// ---------- GitHub macht Ärger ----------
{ reset(); hub.parts.bot = { state: "down", code: "silent", since: Date.now() - HOUR }; gh.lost = 1; const r = await go(); ok(r.code === 0 && gh.issues.length === 1, "Antwort beim Anlegen verloren: trotzdem nur ein Issue", [r, titles()]); }
{ reset(); hub.parts.bot = { state: "down", code: "silent", since: Date.now() - HOUR }; let n = 0; gh.fail = m => m === "POST" && n++ < 2 ? 500 : 0; const r = await go(); ok(r.code === 0 && gh.issues.length === 1, "Anlegen klappt erst beim dritten Mal: ein Issue", [r, titles()]); }
{ reset(); hub.parts.bot = { state: "down", code: "silent", since: Date.now() - HOUR }; gh.fail = m => m === "GET" ? 503 : 0; let r = await go(); ok(r.code === 1 && !gh.issues.length && /GitHub GET \/issues: Antwort 503/.test(r.t), "Liste nicht lesbar: nichts anlegen, Lauf wird rot", r); gh.fail = m => m === "POST" ? 403 : 0; r = await go(); ok(r.code === 1 && /GitHub POST \/issues: Antwort 403/.test(r.t), "Anlegen verboten: Lauf wird rot", r);
  gh.fail = () => "weg"; r = await go(); ok(r.code === 1 && /keine Verbindung/.test(r.t), "GitHub nicht erreichbar: Lauf wird rot", r); r = await go({ GITHUB_TOKEN: "falsch" }); gh.fail = null; r = await go({ GITHUB_TOKEN: "falsch" }); ok(r.code === 1 && /Antwort 401/.test(r.t), "falsches Token: Lauf wird rot", r); r = await go({ GITHUB_TOKEN: "" }); ok(r.code === 1, "ohne Token: Lauf wird rot", r); }
{ reset(); hub.parts.bot = { state: "down", code: "silent", since: Date.now() - HOUR + MIN / 2 }; await go(); hub.parts = {}; gh.fail = (m, p) => p.endsWith("/comments") ? 500 : 0; const r = await go(); ok(r.code === 0 && !gh.open().length && /Dauer: etwa 1 Stunde\./.test(gh.issues[0].body), "Kommentar geht verloren: das Issue ist zu, die Dauer steht im Text", [r, gh.issues[0].body]); gh.fail = null; await go(); ok(!gh.comments.length && gh.mails.length === 2, "und es kommt kein verspäteter zweiter", gh.mails); }
{ reset(); gh.drop = true; hub.parts.bot = { state: "down", code: "silent", since: Date.now() - HOUR }; const r = await go(); ok(r.code === 0 && /ohne Zuweisung, nur mit Nennung/.test(r.t) && gh.issues[0].body.includes("@EmderBeast"), "Zuweisung klappt nicht: die Nennung im Text bleibt", r); }

// ---------- Probealarm und Ansehen ----------
{ reset(); let r = await go({ PROBE: "true" }); ok(r.code === 0 && titles().join() === "Probealarm (zu)" && gh.issues[0].assignees[0].login === "EmderBeast" && gh.comments.length === 1 && gh.comments[0].body === "Probe beendet." && /Es ist nichts ausgefallen/.test(gh.issues[0].body) && /angelegt, wiedergefunden und geschlossen, zugewiesen an EmderBeast/.test(r.t), "Probealarm: Issue an, zugewiesen, wiedergefunden, Issue zu", [r, gh.issues]);
  gh.drop = true; r = await go({ PROBE: "true" }); ok(r.code === 1 && /NICHT geklappt/.test(r.t), "Probe: fehlende Zuweisung macht den Lauf rot", r); gh.drop = false; gh.bot = "wer-anders"; r = await go({ PROBE: "true" }); gh.bot = "github-actions[bot]"; ok(r.code === 1 && /NICHT wiedergefunden/.test(r.t) && !gh.open().length, "Probe: falscher Absender macht den Lauf rot", r);
  r = await go({ PROBE: "false" }); ok(gh.issues.length === 3, "ohne Haken keine Probe"); gh.add({ title: "Status: Probealarm", body: `<!-- hub-status:probe seit=${Date.now()} -->` }); await go(); ok(!gh.open().length, "eine liegen gebliebene Probe räumt der nächste Lauf auf", titles()); }
{ reset(); hub.parts.bot = { state: "down", code: "silent", since: Date.now() - HOUR }; const r = await go({ GITHUB_TOKEN: "" }, { only: true }); ok(r.code === 0 && !gh.hits.length && /Discord-Bot antwortet nicht/.test(r.t) && !/Letzte Änderung/.test(r.t), "--nur-sehen: zeigt es, GitHub bleibt unberührt", [r, gh.hits]); await go({}, { only: true }); ok(!gh.hits.length, "auch mit Token"); }

// ---------- nichts Verräterisches im öffentlichen Protokoll ----------
{ reset(); const dead = await listen(() => {}); dead.close(); hub.file = dead.url + SECRET; let r = await go(); ok(titles().join() === "Download des Clients antwortet nicht" && /Datei: keine Verbindung/.test(gh.issues[0].body), "Download-Server weg: Alarm", [r, titles()]);
  hub.file = "https://127.0.0.1:1" + SECRET; await go(); const pub = all + JSON.stringify(gh.issues) + JSON.stringify(gh.comments), port = new URL(dead.url).port; ok(!pub.includes("geheimer-pfad") && !pub.includes(":" + port) && !pub.includes("latest.zip") && !/ECONN|fetch failed/.test(pub), "Adresse des Downloads steht weder im Protokoll noch im Issue"); }

// ---------- als Programm, so wie GitHub es startet ----------
{ reset(); hub.parts.bot = { state: "down", code: "silent", since: Date.now() - HOUR }; const sum = `${tmpdir()}/hfh-status-${process.pid}.md`;   // die Übersicht des Laufs: hier eine eigene Datei, nie die des Test-Laufs
  const start = (more, args = []) => new Promise(done => { let t = ""; const p = spawn(process.execPath, [fileURLToPath(new URL("check.mjs", import.meta.url)), ...args], { env: { ...process.env, GITHUB_STEP_SUMMARY: sum, STATUS_PAUSE: "30", ...env(more) } }); p.stdout.on("data", d => t += d); p.stderr.on("data", d => t += d); p.on("close", code => done({ code, t })); });
  let r = await start({ PROBE: "" }); ok(r.code === 0 && titles().join() === "Discord-Bot antwortet nicht" && /Issue #1 angelegt/.test(r.t), "als Programm: Ausfall gemeldet, Ende-Code 0", r); ok(/^- Ausgefallen: Discord-Bot.*\n(- .*\n)*- Issue #1 angelegt/.test(readFileSync(sum, "utf8")), "die Übersicht des Laufs auf GitHub nennt dasselbe"); r = await start({ GITHUB_TOKEN: "falsch" }); ok(r.code === 1, "als Programm: GitHub lehnt ab, Ende-Code 1", r); r = await start({}, ["--nur-sehen"]); ok(r.code === 0 && gh.issues.length === 1, "als Programm: --nur-sehen", r); rmSync(sum, { force: true }); }

// ---------- passt es noch zu den echten Dateien? ----------
{ const miss = Object.values(PAGES).filter(([p, t]) => !new RegExp("<title>[^<]*" + t).test(file(p.slice(1) + "index.html").slice(0, 65536))); ok(!miss.length, "die Titel der vier Hauptseiten stehen so in den Dateien", miss);
  const j = JSON.parse(file("discord/tabs.json")), v = Object.values(j.tabs).find(t => /^[\w.-]+$/.test(t.vid || "")); ok(!!v, "die Datendatei nennt Erklärvideos"); ok(file("hub/shell.js").includes("-f.mp4"), "Name der Videodatei wie in der Hülle (…-f.mp4)");
  const link = downloadLink(file("client/download/index.html")); ok(/^https:\/\//.test(link) && /\.zip$/.test(link), "die Download-Seite nennt ihren Link so, wie die Prüfung ihn sucht");
  ok(duration(10) === "1 Minute" && duration(35 * MIN) === "35 Minuten" && duration(HOUR) === "1 Stunde" && duration(200 * MIN) === "3 Stunden 20 Minuten" && duration(72 * HOUR) === "3 Tage", "Dauer in Worten"); ok(Object.values(TEXT).every(t => t.length === 2 && !/\s[–—-]\s/.test(t.join(" "))), "jede Meldung hat Anfang und Ende"); }
{ const y = file(".github/workflows/status.yml"), run = [...y.matchAll(/^\s*(?:- )?run:(.*(?:\n {10,}.*)*)/gm)].map(m => m[1]).join("\n");
  ok(/cron: "([\d,]+) \* \* \* \*"/.test(y) && RegExp.$1.split(",").length === 3 && RegExp.$1.split(",").every(m => +m % 10 !== 0 && +m > 5), "Zeitplan: dreimal je Stunde, nicht zur vollen Stunde", RegExp.$1);
  const after = (/workflows: \["([^"]+)"\]/.exec(y) || [])[1]; ok(/workflow_run:/.test(y) && /types: \[completed\]/.test(y) && file(".github/workflows/smoke.yml").startsWith("name: " + after + "\n") && !/github\.event\./.test(y), "läuft auch nach jedem Test-Lauf: der Name stimmt, und nichts daraus wird übernommen", after);
  ok(/^permissions:\n  contents: read\n  checks: read[^\n]*\n  issues: write\n(?! )/m.test(y) && !/write-all|secrets\./.test(y), "Rechte: Dateien und Ergebnisse lesen, Issues schreiben, sonst nichts"); ok([...y.matchAll(/uses: (\S+)/g)].every(m => /@[0-9a-f]{40}$/.test(m[1])), "fremde Aktionen auf festen Commits");
  const src = file("tools/status/check.mjs"), n = k => +new RegExp(`\\b${k} = (\\d+)`).exec(src)[1]; ok(+/timeout-minutes: (\d+)/.exec(y)[1] >= (n("LIMIT") + n("SHIP_WAIT")) / 2 + 5, "der Lauf hat mehr Zeit, als der Alarm höchstens hinsieht, sonst ginge eine Meldung verloren");
  ok(run.includes("node tools/status/check.mjs") && !run.includes("${{"), "Eingaben kommen als Variable an, nie in den Befehl", run); ok(/concurrency: \{ group: status, cancel-in-progress: false \}/.test(y) && /github\.repository == 'EmderBeast\/fly-high-hub'/.test(y) && /workflow_dispatch:/.test(y) && /probe:/.test(y), "ein Lauf zur Zeit, nicht in Kopien des Repos, Probe von Hand"); }

// ---------- die ganze Kette mit dem echten Status-Dienst ----------
{ reset(); const say = SHOW ? t => console.log("     " + t) : () => {}, clock = () => new Date().toLocaleTimeString("de-DE", { timeZone: "Europe/Berlin" }), d1 = fakeD1(), KEY = "k".repeat(32); d1.fail.size = 150e6;
  const page = { "/": "<html>", "/cc/": `HFH.VERSION = '${V}';`, "/peak/": `HFH.VERSION = '${V}';`, "/sim/core/manifest.json": `{"version": "${V}"}` }, e = { ACCOUNTS_DB: d1.db, HFH_BOT_KEY: KEY, ANTHROPIC_API_KEY: "test", ASSETS: { fetch: async q => { const p = new URL(q.url).pathname; return new Response(q.method === "HEAD" ? null : page[p], { status: page[p] ? 200 : 404, headers: { etag: `"k-${p}"` } }); } } };
  const { onRequest: alive } = await import("../../functions/api/bot/alive.js"), { onRequest: status, mem } = await import("../../functions/api/status.js");
  hub.status = () => { mem.out = null; return status({ env: e, request: new Request("https://x/api/status") }); };   // ohne die 20 Sekunden Zwischenspeicher
  const beat = async jp => { const r = await alive({ env: e, request: new Request("https://x/api/bot/alive", { method: "POST", headers: { authorization: "Bearer " + KEY }, body: JSON.stringify({ v: "test-1", sim: V, servers: [{ id: "gl", up: true }, { id: "jp", up: jp }], lost: [] }) }) }); say(`${clock()}  Bot meldet sich (Global da, Japan ${jp ? "da" : "weg"}): Antwort ${r.status}`); return r.status; };
  const pass = m => { d1.raw.exec(`UPDATE status_note SET at = at - ${m * MIN}; UPDATE status_log SET at = at - ${m * MIN}`); for (const i of gh.issues) i.body = i.body.replace(/(seit|ende)=(\d+)/g, (a, k, t) => `${k}=${t - m * MIN}`); say(`          … ${m} Minuten später (alle gespeicherten Zeiten ${m} Minuten älter gestellt)`); };
  const see = async () => { const n = gh.issues.length, c = gh.comments.length, o = gh.issues.map(i => i.state).join(), r = await go(); for (const l of r.t.split("\n")) say(`${clock()}  Prüfskript: ${l}`); for (const i of gh.issues.slice(n)) say(`          GitHub: neues Issue #${i.number} „${i.title}“, zugewiesen an ${i.assignees.map(a => a.login)}\n` + i.body.split("\n").map(l => "                  | " + l).join("\n")); for (const x of gh.comments.slice(c)) say(`          GitHub: Kommentar zu #${x.n}: ${x.body}`); gh.issues.forEach((i, k) => { if (k < n && o.split(",")[k] !== i.state) say(`          GitHub: Issue #${i.number} ist jetzt ${i.state === "open" ? "offen" : "geschlossen"}`); }); return r; };

  let steps = []; await beat(true); await see(); steps.push(titles().join());                                          // alles da
  pass(5); await beat(true); pass(11); await see(); steps.push(titles().join());                                       // 11 Minuten still: noch nichts
  pass(3); await see(); steps.push(titles().join()); pass(20); await see(); steps.push(titles().join());               // 14 Minuten: Issue, danach Ruhe
  pass(3); await beat(false); await see(); steps.push(titles().join());                                                // Bot wieder da, Server Japan weg, aber erst seit eben
  pass(5); await beat(false); pass(2); await see(); steps.push(titles().join()); pass(3); await beat(true); pass(1); await see(); steps.push(titles().join());
  const want = ["", "", "Discord-Bot antwortet nicht", "Discord-Bot antwortet nicht", "Discord-Bot antwortet nicht (zu)", `Discord-Bot antwortet nicht (zu),${OWN(2)}`, `Discord-Bot antwortet nicht (zu),${OWN(2)} (zu)`];
  ok(JSON.stringify(steps) === JSON.stringify(want), "ganze Kette mit dem echten Dienst: elf Minuten still nichts, vierzehn Minuten ein Issue, Rückkehr schließt es, dann dasselbe für den Server", steps);
  ok(gh.comments.length === 2 && /Der Discord-Bot antwortet wieder\. Dauer: etwa 37 Minuten/.test(gh.comments[0].body) && /Was nur Emder sieht \(Nr\. 2\), antwortet wieder\. Dauer: etwa 10 Minuten/.test(gh.comments[1].body), "Dauer wie im Verlauf des Hubs", gh.comments);
  ok(gh.mails.length === 6, "je Ausfall drei Nachrichten: Beginn, Ende, Kommentar", gh.mails); hub.status = null; }

hub.close(); gh.close(); console.log(fails ? `\n${fails} Fehler` : "\nAlarm: alles ok"); process.exit(fails ? 1 : 0);
