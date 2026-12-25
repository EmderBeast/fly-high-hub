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
async function call(url, cookie = "", method = "GET") {
  const jobs = [], ctx = { env, data: {}, request: new Request(ORIGIN + url, { method, headers: { cookie, origin: ORIGIN, "cf-connecting-ip": "1.2.3.4" } }), waitUntil: p => jobs.push(p) };
  const r = await gate({ ...ctx, next: () => acct(ctx) }); await Promise.all(jobs); return { s: r.status, to: r.headers.get("location") || "", set: r.headers.getSetCookie().join("\n"), text: await r.text() };
}
const back = (q = "code=abc&state=S", to = "") => call("/api/acct/callback?" + q, "hfh_os=" + encodeURIComponent("S|" + to)), errors = () => { try { return raw.prepare(`SELECT COALESCE(SUM(n), 0) AS n FROM status_err WHERE grp = 'acct'`).get().n; } catch { return 0; } };

// ---------- Klappt es, geht es dorthin zurück, wo jemand herkam ----------
{ const r = await back("code=abc&state=S", "#cc/lineup"); ok(r.s === 302 && r.to === ORIGIN + "/#cc/lineup" && /hfh_s=[^;]{20,}/.test(r.set), "angemeldet, zurück im CC-Simulator", r); }
// Jede Seite des Hubs, die zum Anmelden schickt, bekommt den Besucher auch wieder: sie selbst, keine andere. Die Verwaltungsseiten holen den Satz mit login('/client/help/') aus client/seite.js
const pages = []; (function find(dir) { for (const e of fs.readdirSync(path.join(HUB, dir), { withFileTypes: true })) { if (/^(\.|node_modules$|tools$|data$|img$|assets$)/.test(e.name)) continue; const p = dir + e.name; if (e.isDirectory()) find(p + "/"); else if (/\.(html|js)$/.test(e.name)) for (const m of fs.readFileSync(path.join(HUB, p), "utf8").matchAll(/acct\/login\?back=(%2F[\w%.-]+)|\blogin\('(\/[^']+)'\)/g)) pages.push([p, m[2] || decodeURIComponent(m[1])]); } })("");
const lost = []; for (const [file, to] of pages) { const r = await call("/api/acct/login?back=" + encodeURIComponent(to)), r2 = await back("code=abc&state=S", decodeURIComponent((/hfh_os=([^;]*)/.exec(r.set) || [])[1] || "").split("|")[1]); if (r2.to !== ORIGIN + to || "/" + file !== to + "index.html") lost.push(`${file}: ${to} → ${r2.to.slice(ORIGIN.length)}`); }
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
// ---------- Am Tageslimit der Datenbank (chat-api/quota.js) sagt der Hub, ab wann es wieder geht ----------
{ const day = 864e5, me = c => call("/api/acct/me", c), token = r => (/hfh_s=[^;]+/.exec(r.set) || [])[0], until = Math.ceil(Date.now() / day) * day, n = errors(); let one, two;
  for (const full of ["read", "write"]) {
    one = token(await back()); two = token(await back()); fail.full = full; const r = await back(), m = await me(one), out = await call("/api/acct/logout", full === "read" ? one : two, "POST"); fail.full = "";
    ok(r.s === 302 && r.to === ORIGIN + "/#account?login=limit" && !/hfh_s=/.test(r.set), `anmelden (${full}): zurück im Hub, mit dem Grund`, r);
    if (full === "read") { const j = JSON.parse(m.text); ok(m.s === 503 && j.limit === "db" && j.until === until, "angemeldet: Die Seite erfährt, ab wann es wieder geht", m); }
    else ok(m.s === 200 && JSON.parse(m.text).user, "nur das Schreiben ist zu: Man bleibt angemeldet", m);
    const rest = token(out) || "", weg = (full === "read" ? one : two).slice(6); ok(out.s === 200 && /^hfh_s=-[0-9a-f]{64}$/.test(rest) && !rest.includes(weg), `abmelden geht trotzdem (${full}): Der Browser gibt seine Anmeldung ab und behält nur, was er zum Beenden braucht`, out);
    // Mit dem nächsten Besuch endet sie auch in der Datenbank. Bis dahin zeigt sich der Hub abgemeldet
    fail.full = "write"; const zu = await me(rest); fail.full = ""; const da = JSON.parse((await me(full === "read" ? one : two)).text).user, auf = await me(rest), fort = JSON.parse((await me(full === "read" ? one : two)).text).user;
    ok(zu.s === 200 && !JSON.parse(zu.text).user && token(zu) === rest && da && auf.s === 200 && !JSON.parse(auf.text).user && /hfh_s=;/.test(auf.set) && !fort, `geht das Speichern wieder, endet die Sitzung mit dem nächsten Besuch (${full})`, [zu, !!da, auf, !!fort]);
  }
  one = token(await back()); two = token(await back());
  ok(errors() === n, "und die Statusseite zählt nichts davon als Fehler", errors() - n);
  raw.prepare(`UPDATE sessions SET expires = ?`).run(Date.now() + 100 * day); fail.full = "write"; const old = await me(one); fail.full = "";
  ok(old.s === 200 && JSON.parse(old.text).user, "auch wer heute zum ersten Mal da ist, bleibt angemeldet", old);
  const was = raw.prepare(`SELECT COUNT(*) AS n FROM sessions`).get().n, out = await call("/api/acct/logout", two, "POST"); ok(out.s === 200 && raw.prepare(`SELECT COUNT(*) AS n FROM sessions`).get().n === was - 1 && !JSON.parse((await me(two)).text).user, "sonst löscht Abmelden die Sitzung auch in der Datenbank", out);
  // Etwa jede 64. Anmeldung beginnt selbst mit "-", so wie der Rest, den der Browser am Tageslimit behält
  const zahl = () => raw.prepare(`SELECT COUNT(*) AS n FROM sessions`).get().n, strich = async () => { const f = crypto.getRandomValues; crypto.getRandomValues = a => { f.call(crypto, a); a[0] = 0xf8; return a; }; try { return token(await back()); } finally { delete crypto.getRandomValues; } };
  { const vor = zahl(), a = await strich(), b = await strich(), an = JSON.parse((await me(a)).text).user, weg = await call("/api/acct/logout", a, "POST"), mitte = zahl(); fail.full = "write"; const zu = await call("/api/acct/logout", b, "POST"); fail.full = ""; const rest = token(zu) || ""; await me(rest);
    ok(a.startsWith("hfh_s=-") && b.startsWith("hfh_s=-") && an && weg.s === 200 && mitte === vor + 1 && /^hfh_s=-[0-9a-f]{64}$/.test(rest) && zahl() === vor, "auch eine Anmeldung, die mit „-“ beginnt, endet beim Abmelden in der Datenbank, am Tageslimit mit dem nächsten Besuch", [a, b, !!an, vor, mitte, rest, zahl()]); }
}
// Zu jedem Grund gibt es einen Text, in beiden Sprachen
{ const js = fs.readFileSync(path.join(HUB, "hub/account.js"), "utf8"), src = fs.readFileSync(path.join(HUB, "functions/api/acct/[[path]].js"), "utf8"), codes = [...new Set([...src.matchAll(/(?:fail|toHub)\((?:url, )?"(\w+)"/g)].map(m => m[1]).concat([...src.matchAll(/login=(\w+)"/g)].map(m => m[1])))];
  const texts = [...js.matchAll(/^\s*err: \{(.*)\},?$/gm)].map(m => m[1]), none = codes.filter(c => c === "limit" ? (js.match(/\blimit: h => `[^`]{10,}`/g) || []).length !== 2 : !texts.every(t => new RegExp(`\\b${c}: "[^"]{10,}"`).test(t)));   // limit nennt die Uhrzeit
  ok(codes.length >= 7 && texts.length === 2 && !none.length, `ein Text für jeden Grund: ${codes.join(", ")}`, none); }

console.log(bad ? `\n${bad} Fehler` : "\nalles ok"); process.exit(bad ? 1 : 0);
