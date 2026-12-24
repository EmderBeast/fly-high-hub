/* Der Web-Chat im echten Browser (24.12.2026): Geht eine Frage nicht durch, sagt das Fenster in der eigenen Sprache, warum, und die Frage steht wieder im Feld.
     node tools/chat/fenster-test.cjs [Hub-Ordner] [Ordner für Screenshots]     (braucht playwright, rund 5 s)
   Die Antworten des Dienstes sind nachgestellt. Der Dienst selbst: tools/client/limit-test.mjs, quota-test.mjs */
"use strict";
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, "..", "..")), SHOTS = process.argv[3] || "";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
let bad = 0; const ok = (c, t, more) => { if (!c) bad++; console.log((c ? "ok   " : "FAIL ") + t + (c || more === undefined ? "" : "\n       " + JSON.stringify(more))); };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": TYPES[path.extname(f).toLowerCase()] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
});
const UNTIL = Date.UTC(2026, 11, 25);   // 1 Uhr in Berlin
const LIMIT = { de: "Der Hub hat sein Tageslimit erreicht. Der Chat geht ab 1:00 Uhr wieder.", en: "The Hub has reached its daily limit. The chat works again from 1:00 AM.", es: "El Hub ha llegado a su límite diario. El chat vuelve a partir de la 1:00.",
  fr: "Le Hub a atteint sa limite du jour. Le chat remarchera à partir de 1:00.", pt: "O Hub chegou ao limite do dia. O chat volta a partir das 1:00." };

(async () => {
  await new Promise(r => server.listen(0, r)); const origin = "http://localhost:" + server.address().port, browser = await chromium.launch(), errors = [];
  await Promise.all(Object.keys(LIMIT).map(async lang => {
    const c = await browser.newContext({ viewport: { width: lang === "en" ? 390 : 1280, height: 800 }, timezoneId: "Europe/Berlin", serviceWorkers: "block", deviceScaleFactor: SHOTS ? 2 : 1 }), p = await c.newPage(); p.setDefaultTimeout(10000);
    p.on("pageerror", e => errors.push(lang + ": " + (e.stack || e))); let is = null; await c.route(u => u.origin !== origin, r => r.abort()); await c.route("**/api/**", r => r.fulfill({ status: 404, json: {} }));
    await c.route("**/api/chat", r => is === null ? r.abort() : r.fulfill({ status: is[0], json: is[1] })); await c.addInitScript(l => { localStorage.setItem("hfh:lang", l === "de" ? "de" : "en"); localStorage.setItem("hfhtools:lang", l); }, lang);
    await p.goto(origin + "/#wiki/events"); await p.click(".chatbtn >> visible=true"); await p.waitForSelector("#hfhchat.open");
    const ask = async answer => { is = answer; await p.fill("#hfhchat textarea", "Was macht Bokuto?"); await p.click("#hfhchat .send"); await p.waitForFunction(() => !document.querySelector("#hfhchat .log").hasAttribute("aria-busy")); return p.evaluate(() => [[...document.querySelectorAll("#hfhchat .err")].pop()?.textContent || "", document.querySelector("#hfhchat textarea").value]); };
    let [t, q] = await ask([503, { error: "busy", limit: "db", until: UNTIL }]); if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: path.join(SHOTS, `chat-limit-${lang}.png`) }); }
    ok(t.replace(/\s/g, " ") === LIMIT[lang] && q === "Was macht Bokuto?", `${lang}: Tageslimit der Datenbank, mit Uhrzeit, und die Frage steht wieder da`, [t, q]);
    const other = (await ask([503, { error: "busy" }]))[0], day = (await ask([429, { error: "day_full" }]))[0], net = (await ask(null))[0]; ok(new Set([t, other, day, net]).size === 4 && ![other, day, net].includes(""), `${lang}: andere Gründe heißen anders`, [other, day, net]);
    [t, q] = await ask([200, { answer: "Er greift an.", left: 4 }]); ok(!t && !q && /Er greift an\./.test(await p.textContent("#hfhchat .log")), `${lang}: Klappt es, steht die Antwort da und keine Meldung mehr`, [t, q]); await c.close();
  }));
  ok(!errors.length, "keine Fehler auf der Seite", errors.slice(0, 3)); await browser.close(); server.close(); console.log(bad ? `\n${bad} Fehler` : "\nWeb-Chat: alles ok"); process.exit(bad ? 1 : 0);
})().catch(e => { console.log("FAIL " + (e.stack || e)); process.exit(1); });
