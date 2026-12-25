/* Verwaltungs- und Prüfseiten im echten Browser: client/help, feedback, mod, review, caps und stats (23.12.2026).
   node tools/client/verwaltung-test.cjs [hub-root]   (braucht playwright, rund 15 s)
   Was dort steht, haben andere geschrieben, mit jeder Fassung des Clients. Darum für jede Seite:
   - Texte mit HTML darin stehen als lesbarer Text da, nichts davon läuft, auch nicht in Attributen
   - ein Eintrag mit falschen Arten (Objekt statt Text, Liste, null) stört die anderen Einträge nicht
   - antwortet der Dienst nicht oder mit etwas anderem, steht ein Satz da und nicht für immer „Lade …“ */
"use strict";
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, "..", ".."));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".ico": "image/x-icon" };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(f).toLowerCase()] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? "ok  " : "FEHLER ") + t); };

const HTML = '<img src=x onerror="window.__x=1">"\' onfocus="window.__x=1" autofocus="', ODD = { toString: 1, valueOf: 2 }, T = Date.parse("2026-12-20T10:00:00Z");
// jedes Feld eines guten Eintrags durch v ersetzen (Zahlen, Texte und Listen genauso)
const all = (o, v) => Object.fromEntries(Object.keys(o).map(k => [k, v])), deep = (o, v) => (Array.isArray(o) ? o.map(x => deep(x, v)) : o && typeof o === "object" ? Object.fromEntries(Object.entries(o).map(([k, x]) => [k, deep(x, v)])) : v);
const odd = o => [deep(o, HTML), all(o, HTML), deep(o, ODD), all(o, ODD), all(o, null), all(o, [ODD]), all(o, 7), {}, null, "x"];

const help = { id: 12, at: T, ok: 1, via: "client", version: "1.2.3", lang: "de", hub: 1, question: "Gute Frage", answer: "Gute Antwort", findings: [{ title: "Guter Fund" }], summary: { channel: "stable", page: "home", mylist: { status: "ok", ready_reason: "leer" } } };
const idea = { id: 31, at: T, kind: "idea", status: "new", name: "Gute Person", page: "home", version: "1.2.3", text: "Guter Vorschlag", note: "Gute Notiz" };
const pic = { id: "abc", name: "Gutes Bild", kind: "banner", size: 20480, at: T, why: "Gute Begründung" }, rep = { target: "p:abc", room: "main", n: 2, last: T, hidden: 0, gone: 0, name: "Gute Meldung", text: "Guter Text", pics: ["abc"], reasons: { spam: 2 }, notes: ["Gute Notiz"], user: 5, ban: 0 };
const user = { n: 5, name: "Guter Nutzer", avatar: null, created: T, client: T, ban: 0, hidden: 0 }, war = { club: "77", cname: "Guter Club", name: "Gutes Mitglied", game_uid: "4711", weeks: [1000, 2000], out: 0 };
const proof = { id: 101, k: "c1601:S2", nm: "Gute Karte", ti: "Skill", srv: "gl", t: T, why: "used, no power sent with it", lines: ["touch 3: effect on the team (buff 1)"] };
const cap = { id: 9, t: T, note: "Guter Mitschnitt", app: "1.0", matches: 3, size: 123456 }, day = (k, n = 5) => ({ day: "2026-12-20", k, n });
const PAGES = {
  "/client/help/": { api: { "/api/client/help": l => ({ today: 4, items: l }) }, good: help, want: ["Gute Frage", "Gute Antwort", "Guter Fund", "Heute 4 KI-Antworten"] },
  "/client/feedback/": { api: { "/api/client/feedback": l => ({ items: l, counts: { new: 3, read: HTML, done: ODD } }) }, good: idea, want: ["Gute Person", "Guter Vorschlag", "Gute Notiz", "Neu (3)"] },
  "/client/review/": { api: { "/api/client/review": l => ({ items: l, n: 4, waiting: 2 }) }, good: proof, want: ["Gute Karte", "keine Stärke mitgeschickt", "4 unklar"] },
  "/caps/": { api: { "/api/cap/list": l => l }, good: cap, want: ["Guter Mitschnitt", "123 KB"] },
  "/client/mod/ (Bilder und Meldungen)": { api: { "/api/client/people?mod": l => ({ wait: [pic, ...odd(pic)], reports: l }), "/api/client/people?users": () => ({ users: [], total: 1 }), "/api/client/wars": () => ({ month: "2026-12", rows: [] }) }, good: rep, want: ["Gutes Bild", "Gute Begründung", "Gute Meldung", "Guter Text", "Spam ×2"] },
  "/client/mod/ (Nutzer)": { api: { "/api/client/people?mod": () => ({ wait: [], reports: [] }), "/api/client/people?users": l => ({ users: l, total: 12, week: HTML, client: ODD }), "/api/client/wars": () => ({ month: "2026-12", rows: [] }) }, good: user, want: ["Guter Nutzer", "12\nHub-Konten"] },
  "/client/mod/ (Club Wars)": { api: { "/api/client/people?mod": () => ({ wait: [], reports: [] }), "/api/client/people?users": () => ({ users: [], total: 1 }), "/api/client/wars": l => ({ month: "2026-12", rows: l }) }, good: war, want: ["Guter Club", "Gutes Mitglied", "1.000 · 2.000"] },
  "/stats/": { api: { "/api/stats/sum": l => ({ from: "2026-12-18", to: "2026-12-26", rows: [...["visit", "deep:2", "land:gute/startseite", "land:" + HTML, "land:__proto__", "stay:" + HTML, "ev:win_cc", "ev:win_constructor", "ev:win_" + HTML, "ev:help_yes", "evp:help_yes|gute/hilfe", "evp:help_no|constructor", "evp:help_no|" + HTML].map((k, i) => ({ day: "2026-12-26", k, n: 20 - i })), day("err:wiki/x|chrome-140|TypeError|hub/gut.js:1:2|gute Meldung"), day("err:" + HTML), day("err:a|" + HTML + "|File404|x|" + HTML), day("visit"), day("pv", 8), day("uv"), day("src:gute.seite"), day("ctry:DE"), day("ctry:T1"), day("src:" + HTML), day("ev:constructor"), day("ev:" + HTML), day("lang:__proto__"), day("__proto__"), ...l] }) }, good: day("pg:gute/unterseite"), want: ["gute.seite", "gute/unterseite", "Deutschland", "T1", "gute/startseite", "TypeError: gute Meldung", "Datei fehlt (404)", "CC-Simulator, eigenes Team", "gute/hilfe: "], odd: [{ day: ODD, k: ODD, n: ODD }, { day: "2026-12-20", k: "pg:x", n: HTML }, { day: "2026-12-20", k: ["pg:"], n: 1 }, null, "x"] },
};

(async () => {
  await new Promise(done => server.listen(0, "127.0.0.1", done)); const BASE = `http://127.0.0.1:${server.address().port}`, b = await chromium.launch();
  const open = async (page, answer, before) => {
    const c = await b.newContext({ locale: "de-DE", serviceWorkers: "block", viewport: { width: 1280, height: 900 } }), p = await c.newPage(); p.errs = []; p.on("pageerror", e => p.errs.push(e.message)); if (before) await before(p);
    await c.route("**/api/**", async r => { const u = r.request().url(), k = Object.keys(PAGES[page].api).find(k => u.includes(k)); if (r.request().method() === "GET" && (!k || u.includes("?img="))) return r.fulfill({ status: 404, body: "" }); return answer(r, k); });
    await p.goto(BASE + page.split(" ")[0], { waitUntil: "load" }); await p.waitForTimeout(250);
    p.look = () => p.evaluate(() => ({ text: document.querySelector("main").innerText, ran: window.__x || 0, img: document.querySelectorAll('img[src="x"]').length, attr: document.querySelectorAll("main [onfocus], main [autofocus]").length, msg: (document.querySelector("#out:not([hidden])") || {}).innerText || "" }));
    return p;
  };
  const json = v => ({ status: 200, contentType: "application/json", body: JSON.stringify(v) });
  for (const [name, P] of Object.entries(PAGES)) {
    const page = P.api, list = [P.good, ...(P.odd || odd(P.good)), P.good];
    let p = await open(name, (r, k) => r.fulfill(json(page[k](list)))), s = await p.look();
    ok(P.want.every(t => s.text.includes(t)) && !p.errs.length, `${name}: gute Einträge stehen da, auch neben unlesbaren (${P.want.filter(t => !s.text.includes(t)).map(t => "fehlt: " + t).concat(p.errs).join(" | ").slice(0, 180)})`);
    ok(!s.ran && !s.img && !s.attr && s.text.includes("<img src=x onerror="), `${name}: Texte mit HTML sind lesbarer Text, nichts davon läuft (gelaufen ${s.ran}, Bilder ${s.img}, Attribute ${s.attr})`);
    ok(!/\[object|NaN|undefined|Invalid Date/.test(s.text.replace(/Match-Pakete.*/, "")), `${name}: nirgends „[object Object]“, „NaN“ oder „undefined“ (${(s.text.match(/.{0,30}(\[object|NaN|undefined|Invalid Date).{0,20}/) || [""])[0]})`);
    await p.context().close();
    for (const [what, f, expect] of [["der Dienst meldet einen Fehler", r => r.fulfill({ status: 500, contentType: "application/json", body: '{"error":"x"}' }), /Fehler 500/], ["keine Verbindung", r => r.abort(), /Keine Verbindung/], ["die Antwort ist kein JSON", r => r.fulfill({ status: 200, contentType: "text/html", body: "<h1>Wartung</h1>" }), /ließ sich nicht lesen/], ["die Antwort ist null", r => r.fulfill(json(null)), /ließ sich nicht lesen/], ["nicht angemeldet", r => r.fulfill({ status: 403, contentType: "application/json", body: "{}" }), /Nur für Emder/]]) {
      if (/\((Nutzer|Club)/.test(name)) continue;   // dieselbe Seite wie oben
      p = await open(name, f); s = await p.look(); ok(expect.test(s.msg) && !p.errs.length, `${name}: ${what}: „${s.msg.slice(0, 70)}“${p.errs.length ? " " + p.errs[0].slice(0, 100) : ""}`); await p.context().close();
    }
  }
  // der Dienst antwortet nie: nach 20 Sekunden (hier vorgespult) steht es da
  let p = await open("/client/help/", () => {}, p => p.clock.install()); await p.clock.fastForward(21e3); await p.waitForTimeout(200); let s = await p.look(); ok(/Keine Verbindung/.test(s.msg), `der Dienst antwortet nie: nach 20 Sekunden steht „${s.msg.slice(0, 60)}“`); await p.context().close();
  // Knöpfe: die Nummer kommt beim Dienst an, ein Fehler wird gesagt
  let sent = [], dialogs = []; const click = async (name, sel, reply) => { sent = []; dialogs = []; const P = PAGES[name], p = await open(name, (r, k) => r.request().method() === "POST" ? (sent.push(r.request().postDataJSON()), r.fulfill(reply)) : r.fulfill(json(P.api[k]([P.good])))); p.on("dialog", d => { dialogs.push(d.message()); d.accept("Neue Notiz"); }); await p.click(sel); await p.waitForTimeout(250); const s = await p.look(); await p.context().close(); return s; };
  await click("/client/feedback/", "[data-note]", json({ ok: 1 })); ok(JSON.stringify(sent) === '[{"op":"status","id":31,"status":"read","note":"Neue Notiz"}]', "Vorschläge: Notiz mit Nummer gesendet " + JSON.stringify(sent));
  await click("/client/feedback/", "[data-del]", { status: 500, body: "" }); ok(dialogs.length === 2 && /Fehler 500/.test(dialogs[1]), "Vorschläge: Löschen geht nicht: " + dialogs.join(" · "));
  await click("/caps/", "[data-del]", { status: 500, body: "" }); ok(sent[0] && sent[0].id === 9 && /Fehler 500/.test(dialogs[1] || ""), "Mitschnitte: Löschen geht nicht: " + dialogs.join(" · "));
  s = await click("/client/mod/ (Nutzer)", "[data-ban]", { status: 500, body: "" }); ok(sent[0] && sent[0].op === "ban" && sent[0].n === 5 && /Nicht gespeichert/.test(s.msg), "Prüfen: Sperren geht nicht: " + s.msg);
  await click("/client/review/", "[data-a=y]", json({ ok: 1 })); ok(JSON.stringify(sent) === '[{"st":"y","rows":[{"id":101,"k":"c1601:S2"}]}]', "Belege: Freigeben mit Nummer gesendet " + JSON.stringify(sent));
  p = await open("/client/help/", (r, k) => /id=12/.test(r.request().url()) ? r.fulfill(json({ report: { a: HTML } })) : r.fulfill(json({ today: 1, items: [help] }))); await p.click("summary"); await p.waitForTimeout(200); s = await p.look(); ok(s.text.includes("<img src=x onerror=") && !s.ran, "Hilfe: der ganze Bericht steht als Text da"); await p.context().close();
  await b.close(); server.close(); console.log(bad ? `${bad} Prüfungen rot` : "alles grün"); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
