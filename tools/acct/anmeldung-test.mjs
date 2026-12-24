// Anmelden mit Discord: Wohin es danach geht, und was jemand sieht, wenn es nicht klappt (24.12.2026)
// functions/api/acct läuft echt, hinter dem echten Vorbau aller Dienste. Discord und die Datenbank sind nachgebaut.   node tools/acct/anmeldung-test.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { onRequest as acct } from "../../functions/api/acct/[[path]].js";
import { onRequest as gate } from "../../functions/api/_middleware.js";
import { fakeD1 } from "../client/d1.mjs";

const HUB = fileURLToPath(new URL("../..", import.meta.url)), ORIGIN = "https://fly-high-hub.pages.dev";
let bad = 0; const ok = (c, t, more) => { console.log((c ? "ok   " : "FAIL ") + t + (c || more === undefined ? "" : "\n       " + JSON.stringify(more))); if (!c) bad++; };
const { db, raw, fail } = fakeD1({ slow: false }), env = { ACCOUNTS_DB: db, DISCORD_CLIENT_ID: "42", DISCORD_CLIENT_SECRET: "x" };
let discord = {}; globalThis.fetch = async url => { const p = new URL(url).pathname, r = discord[p] || { access_token: "t", id: "123456789012345678", username: "test" }; return typeof r === "string" ? new Response(r) : Response.json(r); };
// Aufruf wie im Betrieb: durch _middleware.js, das auch die Fehler für /status/ zählt
async function call(url, cookie = "") {
  const jobs = [], ctx = { env, data: {}, request: new Request(ORIGIN + url, { headers: { cookie, "cf-connecting-ip": "1.2.3.4" } }), waitUntil: p => jobs.push(p) };
  const r = await gate({ ...ctx, next: () => acct(ctx) }); await Promise.all(jobs); return { s: r.status, to: r.headers.get("location") || "", set: r.headers.getSetCookie().join("\n"), text: await r.text() };
}
const back = (q = "code=abc&state=S", to = "") => call("/api/acct/callback?" + q, "hfh_os=" + encodeURIComponent("S|" + to)), errors = () => { try { return raw.prepare(`SELECT COALESCE(SUM(n), 0) AS n FROM status_err WHERE grp = 'acct'`).get().n; } catch { return 0; } };

// ---------- Klappt es, geht es dorthin zurück, wo jemand herkam ----------
{ const r = await back("code=abc&state=S", "#cc/lineup"); ok(r.s === 302 && r.to === ORIGIN + "/#cc/lineup" && /hfh_s=[^;]{20,}/.test(r.set), "angemeldet, zurück im CC-Simulator", r); }
// Jede Seite des Hubs, die zum Anmelden schickt, bekommt den Besucher auch wieder
const pages = []; (function find(dir) { for (const e of fs.readdirSync(path.join(HUB, dir), { withFileTypes: true })) { if (/^(\.|node_modules$|tools$|data$|img$|assets$)/.test(e.name)) continue; const p = dir + e.name; if (e.isDirectory()) find(p + "/"); else if (/\.(html|js)$/.test(e.name)) for (const m of fs.readFileSync(path.join(HUB, p), "utf8").matchAll(/acct\/login\?back=(%2F[\w%.-]+)/g)) pages.push([p, decodeURIComponent(m[1])]); } })("");
const lost = []; for (const [file, to] of pages) { const r = await call("/api/acct/login?back=" + encodeURIComponent(to)), r2 = await back("code=abc&state=S", decodeURIComponent((/hfh_os=([^;]*)/.exec(r.set) || [])[1] || "").split("|")[1]); if (r2.to !== ORIGIN + to) lost.push(`${file}: ${to} → ${r2.to.slice(ORIGIN.length)}`); }
ok(pages.length > 4 && !lost.length, `${pages.length} Verweise von eigenen Seiten zum Anmelden: danach ist man wieder dort`, lost);
{ const evil = []; for (const to of ["//evil.example/", "/\\evil.example/", "https://evil.example/", "/client/../..//evil.example/", "/client/mod/@evil", "/stats/x", "javascript:alert(1)", "#a\r\nset-cookie: x=1"]) { const r = await back("code=abc&state=S", to); if (r.to !== ORIGIN + "/#account") evil.push([to, r.to]); } ok(!evil.length, "nie auf eine fremde Seite", evil); }

// ---------- Klappt es nicht, steht der Besucher wieder im Hub und liest, was los ist ----------
for (const [name, set] of [
  ["die Datenbank nimmt nichts an", () => { fail.on = /INSERT INTO (users|sessions)/; }],
  ["Discord schickt etwas Unlesbares", () => { discord["/api/oauth2/token"] = "<html>"; }],
  ["die Datenbank antwortet gar nicht", () => { fail.on = /./; }]
]) {
  const n = errors(); set(); const r = await back(); fail.on = null; discord = {};
  ok(r.s === 302 && r.to === ORIGIN + "/#account?login=db" && /hfh_os=;/.test(r.set) && !/hfh_s=/.test(r.set), `${name}: zurück im Hub, mit Hinweis`, r);
  if (!/gar nicht/.test(name)) ok(errors() === n + 1, "und die Statusseite zählt es als Fehler", errors() - n);
}
{ fail.on = /./; const r = await call("/api/acct/me", "hfh_s=" + "s".repeat(40)); fail.on = null; ok(r.s === 500 && JSON.parse(r.text).error === "server", "Aufrufe der Seite selbst bekommen weiter eine Antwort, die sie lesen kann", r); }
// Zu jedem Grund gibt es einen Text, in beiden Sprachen
{ const js = fs.readFileSync(path.join(HUB, "hub/account.js"), "utf8"), src = fs.readFileSync(path.join(HUB, "functions/api/acct/[[path]].js"), "utf8"), codes = [...new Set([...src.matchAll(/(?:fail|toHub)\((?:url, )?"(\w+)"/g)].map(m => m[1]).concat([...src.matchAll(/login=(\w+)"/g)].map(m => m[1])))];
  const texts = [...js.matchAll(/^\s*err: \{(.*)\},?$/gm)].map(m => m[1]); ok(codes.length >= 6 && texts.length === 2 && codes.every(c => texts.every(t => new RegExp(`\\b${c}: "[^"]{10,}"`).test(t))), `ein Text für jeden Grund: ${codes.join(", ")}`, codes.filter(c => !texts.every(t => new RegExp(`\\b${c}: "`).test(t)))); }

console.log(bad ? `\n${bad} Fehler` : "\nalles ok"); process.exit(bad ? 1 : 0);
