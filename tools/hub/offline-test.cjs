/* Der Hub ohne Internet (sw.js), im echten Browser. node tools/hub/offline-test.cjs [Hub-Ordner]   (braucht playwright, rund 15 s)
   - alles, was index.html beim Start lädt, speichert der Service Worker schon beim ersten Besuch: der Hub geht danach ohne Netz auf
   - eine Seite, die noch nie offen war, erklärt sich in der Sprache des Hubs, bietet „Nochmal versuchen“ und den Weg zur Startseite
   - kommt das Netz wieder, lädt sie von selbst; im Rahmen der Hülle bleibt die Leiste bedienbar */
"use strict";
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, "..", ".."));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".woff2": "font/woff2" };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html";
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": TYPES[path.extname(f).toLowerCase()] || "application/octet-stream", "content-length": fs.statSync(f).size }); fs.createReadStream(f).pipe(r);
});
let bad = 0; const ok = (c, t, mehr = "") => { if (!c) bad++; console.log((c ? "ok  " : "FEHLER ") + t + (c || !mehr ? "" : `\n         ${mehr}`)); };

(async () => {
  await new Promise(done => server.listen(0, "127.0.0.1", done)); const BASE = `http://127.0.0.1:${server.address().port}`, b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, locale: "en-US" }), p = await c.newPage(), KARTE = "/players/shoyo-hinata-sakura/";
  const sicht = () => p.evaluate(() => ({ h1: (document.querySelector("h1") || {}).textContent || "", text: document.body.innerText, leiste: !!document.querySelector("nav a, nav button"), lang: document.documentElement.lang }));
  await p.goto(BASE + "/"); await p.evaluate(() => navigator.serviceWorker.ready.then(() => 1));
  // 1. nach dem ersten Besuch: alles, was index.html lädt, liegt schon im Speicher
  const fehlt = await p.evaluate(async () => {
    const x = new DOMParser().parseFromString(await (await fetch("/")).text(), "text/html"), l = [...x.querySelectorAll("script[src], link[rel=stylesheet], link[rel=preload], link[rel=manifest], link[rel=icon]")].map(e => new URL(e.getAttribute("src") || e.getAttribute("href"), location.origin)).filter(u => u.origin === location.origin);
    const k = (await caches.keys()).find(n => n.startsWith("hub-shell-")), s = await caches.open(k), out = []; for (const u of l) if (!await s.match(u.pathname + u.search, { ignoreSearch: true })) out.push(u.pathname); return out;
  });
  ok(!fehlt.length, "alles, was die Startseite lädt, ist nach dem ersten Besuch gespeichert", fehlt.join(" "));
  await c.setOffline(true);
  await p.goto(BASE + "/").catch(() => {}); await p.waitForTimeout(800); let s = await sicht();
  ok(s.leiste && s.h1 && !/not saved|nicht gespeichert/.test(s.text), "der Hub geht ohne Netz auf", JSON.stringify(s).slice(0, 200));
  // 2. noch nie geöffnete Seite
  await p.goto(BASE + KARTE).catch(() => {}); s = await sicht();
  ok(s.lang === "en" && /offline/i.test(s.h1) && /not saved/.test(s.text) && !/gespeichert/.test(s.text), "unbekannte Seite auf Englisch", JSON.stringify(s).slice(0, 240));
  const weg = await p.evaluate(() => [...document.querySelectorAll("a")].map(a => [a.getAttribute("href"), a.target]));
  ok(weg.some(([h, t]) => h === "/" && t === "_top"), "sie führt zur Startseite, auch aus einem Rahmen", JSON.stringify(weg));
  for (const [l, tl, wort] of [["de", "de", /nicht gespeichert/], ["en", "es", /guardada/], ["en", "fr", /enregistrée/], ["en", "pt", /salva/]]) {
    await p.evaluate(([l, tl]) => { localStorage.setItem("hfh:lang", l); localStorage.setItem("hfhtools:lang", tl); }, [l, tl]); await p.reload().catch(() => {}); s = await sicht();
    ok(s.lang === tl && wort.test(s.text) && !/not saved/.test(s.text), `… und auf ${tl}`, JSON.stringify(s).slice(0, 240));
  }
  // 3. Netz wieder da
  await p.evaluate(() => { localStorage.setItem("hfh:lang", "en"); localStorage.setItem("hfhtools:lang", "en"); });
  await c.setOffline(false); await p.waitForFunction(() => /Hinata/.test(document.title), null, { timeout: 8000 }).catch(() => {});
  ok(/Hinata/.test(await p.title()), "ist das Netz wieder da, lädt die Seite von selbst", await p.title());
  // 4. im Rahmen der Hülle: kein Lade-Skelett davor, beim nächsten Antippen ein neuer Versuch, mit Netz geht die gewünschte Seite auf
  await c.setOffline(true); await p.goto(BASE + "/#peak/meta").catch(() => {});
  const skelett = () => p.evaluate(() => { const e = document.getElementById("load"); return !!e && e.classList.contains("on"); });
  const rahmen = async () => (await Promise.all(p.frames().slice(1).map(f => f.evaluate(() => document.body.innerText).catch(() => "")))).join("\n");
  const warte = async (f, ms = 4000) => { for (const t = Date.now(); Date.now() - t < ms;) { if (await f()) return true; await p.waitForTimeout(100); } return false; };
  const erklaert = async () => /not saved/.test(await rahmen()) && !await skelett();
  ok(await warte(erklaert) && (await sicht()).leiste, "eine App, die noch nie offen war: die Leiste bleibt, der Rahmen erklärt es, kein Skelett davor");
  await p.evaluate(() => { location.hash = "#wiki/home"; }); await p.waitForTimeout(400); await p.evaluate(() => { location.hash = "#peak/coach"; });
  ok(await warte(erklaert), "wieder angetippt: neuer Versuch, danach wieder die Erklärung");
  await c.setOffline(false);
  ok(await warte(async () => !await skelett() && !/not saved/.test(await rahmen()) && /Peak/i.test(await rahmen()), 15000) && /#peak\/coach/.test(p.url()), "Netz wieder da: die App lädt von selbst und zeigt die gewünschte Seite", p.url());
  await b.close(); server.close(); console.log(bad ? `\n${bad} Prüfung(en) rot` : "\nalles ok"); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
