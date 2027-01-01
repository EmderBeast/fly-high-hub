/* Was Besucher sehen, während der Hub lädt (index.html, hub/shell.css, hub/shell.js), im echten Browser. node tools/hub/laden-test.cjs [Hub-Ordner]   (braucht playwright, rund 15 s)
   Anlass (24.12.2026): Mit langsamem Netz war das Handy beim ersten Besuch bis zu drei Sekunden leer, weil das Ladebild erst mit hub/shell.js kam. Und startete eine
   App nicht, ging es nach zwölf Sekunden einfach weg: Zu sehen war eine leere Seite oder die Fehlerseite des Browsers.
   - das Ladebild ist mit dem ersten Bild da, ohne Skript, in der richtigen Sprache und im gewählten Aussehen, und sein Text liegt im sichtbaren Bereich
   - dauert es länger, sagt es das, und nach zwanzig Sekunden gibt es einen Knopf; er lädt nur neu, was hängt
   - eine App ohne Antwort: „Keine Verbindung“, sie öffnet sich von selbst, sobald das Netz wieder da ist
   - eine App, die nicht startet: Das steht da, mit Knopf, Weg zur Startseite und „Stimmt nicht?“; kommt sie doch noch, verschwindet der Hinweis
   - gezeigt wird eine App erst mit dem gemeinsamen Aussehen; fehlt es, geht es nach anderthalb Sekunden trotzdem weiter
   - wer angemeldet ist, wartet erst auf sein Konto: Auch so lange steht das Ladebild da
   - ohne JavaScript verdeckt das Ladebild die Links nicht */
"use strict";
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, "..", ".."));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".woff2": "font/woff2" };
let bad = 0; const ok = (c, t, mehr = "") => { if (!c) bad++; console.log((c ? "ok  " : "FEHLER ") + t + (c || !mehr ? "" : `\n         ${mehr}`)); };
const HELL = JSON.stringify({ theme: "light" });

(async () => {
  const b = await chromium.launch(), zu = [];
  // Je Fall ein eigener Server: regel(Adresse, wie oft schon gefragt) → Zahl = so viele ms warten, "weg" = Leitung fällt aus, Text = stattdessen das
  async function fall({ regel = () => 0, w = 390, h = 844, ls = {}, uhr, js = true }) {
    const fragen = {}, server = http.createServer(async (q, r) => {
      let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; fragen[p] = (fragen[p] || 0) + 1;
      const x = regel(p, fragen[p]); if (x === "weg") return q.socket.destroy(); if (typeof x === "number" && x) await new Promise(f => setTimeout(f, x));
      if (typeof x === "string") { r.writeHead(200, { "content-type": TYPES[path.extname(p)] }); return r.end(x); }
      const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
      r.writeHead(200, { "content-type": TYPES[path.extname(f).toLowerCase()] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
    });
    await new Promise(f => server.listen(0, "127.0.0.1", f)); const BASE = `http://127.0.0.1:${server.address().port}`;
    const c = await b.newContext({ viewport: { width: w, height: h }, locale: "en-US", serviceWorkers: "block", javaScriptEnabled: js }), p = await c.newPage(); zu.push(async () => { await c.close(); server.closeAllConnections(); server.close(); });
    if (js) await p.addInitScript(o => { if (window === top) for (const k in o) if (localStorage.getItem(k) === null) localStorage.setItem(k, o[k]); }, ls);
    if (uhr) await p.clock.install();
    p.setDefaultTimeout(8000); p.fragen = fragen; p.auf = a => p.goto(BASE + "/" + a, { waitUntil: "commit" });
    // Was steht im Ladebild gerade da, und liegt es ganz im Bild (über der Leiste unten)?
    p.bild = () => p.evaluate(() => {
      const l = document.getElementById("load"), s = getComputedStyle(l), unten = document.getElementById("bottom"), U = unten && unten.offsetHeight ? unten.getBoundingClientRect().top : innerHeight;
      const da = e => { const c = getComputedStyle(e), r = e.getBoundingClientRect(); return c.visibility === "visible" && r.height > 4 && r.width > 4; }, T = [...l.querySelectorAll("p, b, button, a")].filter(e => (e.textContent.trim() || e.matches(".sk b")) && da(e));
      const drin = T.filter(e => !e.closest(".sk")).every(e => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.left >= 0 && r.right <= innerWidth && r.bottom <= U; });
      return { an: s.display !== "none", skelett: T.filter(e => e.closest(".sk")).length, text: T.filter(e => !e.closest(".sk")).map(e => e.textContent.trim()).join(" | "), drin, grund: s.backgroundColor, shell: !!window.HFHShell, aus: l.dataset.aus || "" }; });
    p.warte = async (f, ms = 6000) => { for (const t = Date.now(); Date.now() - t < ms;) { if (await Promise.resolve(f()).catch(() => false)) return true; await new Promise(r => setTimeout(r, 60)); } return false; };
    p.vor = s => p.evaluate(s => document.getAnimations().filter(a => a.animationName === "hubDa").forEach(a => { a.currentTime = s * 1000; }), s);   // die Verzögerungen stehen im CSS: vorspulen statt warten
    p.innen = f => p.evaluate(f => { try { return new Function("d", "return " + f)(document.querySelector("#main iframe.on").contentDocument); } catch (e) { return null; } }, f);
    p.offen = () => p.evaluate(() => !document.getElementById("load").classList.contains("on") && !!document.querySelector("#main iframe.on"));
    return p;
  }
  const spaet = ms => (p, n) => p === "/hub/shell.min.js" ? ms : 0, leer = "<!doctype html><title>x</title><p>leer</p>";

  const F = {
    async "erstes Bild"() {
      for (const [w, h, ls, wort, name] of [[390, 844, {}, "Loading …", "Handy"], [360, 560, { "hfh:lang": "de", "hfh:ui": HELL }, "Lädt …", "kleines Handy, deutsch, hell"], [1280, 720, {}, "Loading …", "PC"]]) {
        const p = await fall({ regel: spaet(3000), w, h, ls }); await p.auf("#wiki/home"); await p.waitForFunction(() => performance.getEntriesByName("first-contentful-paint").length);
        const s = await p.bild(); ok(!s.shell && s.an && s.skelett >= 6 && !s.text, `${name}: das Ladebild steht schon da, bevor hub/shell.js kommt, und meldet sich nicht sofort`, JSON.stringify(s));
        await p.vor(1); const t = await p.bild(); ok(!t.shell && t.text === wort && t.drin, `${name}: nach knapp einer Sekunde steht im Bild „${wort}“`, JSON.stringify(t));
        await p.vor(7); const u = await p.bild(); ok(u.text.split(" | ").length === 2 && u.drin, `${name}: nach sechs Sekunden sagt es, warum`, JSON.stringify(u));
        await p.vor(21); const v = await p.bild(); ok(/(Reload|Neu laden)$/.test(v.text) && v.drin, `${name}: nach zwanzig Sekunden gibt es einen Knopf`, JSON.stringify(v));
        const hell = +/\d+/.exec(s.grund)[0] > 200; ok(hell === !!ls["hfh:ui"], `${name}: gleich im gewählten Aussehen`, s.grund);
        ok(await p.warte(p.offen), `${name}: danach öffnet sich die Seite`);
      }
    },
    async "hub/shell.js hängt"() {
      const p = await fall({ regel: (q, n) => q === "/hub/shell.min.js" && n === 1 ? 60000 : 0 }); await p.auf("#wiki/home"); await p.waitForFunction(() => performance.getEntriesByName("first-contentful-paint").length);
      await p.vor(21); await p.click("#loadNeu"); ok(await p.warte(p.offen) && p.fragen["/hub/shell.min.js"] === 2, "der Knopf lädt den ganzen Hub neu, wenn die Hülle selbst fehlt", JSON.stringify(p.fragen["/hub/shell.min.js"]));
    },
    async "eine App hängt"() {
      const p = await fall({ regel: (q, n) => q === "/me/index.html" && n === 1 ? 60000 : 0 }); await p.auf("#me/save"); await p.waitForFunction(() => window.HFHShell && document.querySelector("#main iframe"));
      await p.vor(21); await p.click("#loadNeu"); ok(await p.warte(p.offen) && p.fragen["/me/index.html"] === 2 && p.fragen["/index.html"] === 1, "der Knopf lädt nur die App neu, die hängt, nicht den ganzen Hub", JSON.stringify([p.fragen["/me/index.html"], p.fragen["/index.html"]]));
      ok(/#me\/save$/.test(p.url()) && await p.warte(() => p.innen(`(d.querySelector(".snav [aria-current]") || {}).textContent`).then(t => /save|spar/i.test(t || ""))), "danach steht dort die gewünschte Seite", p.url());
    },
    async "keine Verbindung"() {
      let da = false; const p = await fall({ regel: q => /^\/me\/index/.test(q) && !da ? "weg" : 0 }); await p.auf("#me/pick");
      ok(await p.warte(async () => (await p.bild()).aus === "netz", 3000), "keine Antwort: Das steht sofort da, nicht erst nach zwölf Sekunden");
      const s = await p.bild(); ok(/No connection to the Hub/.test(s.text) && /Try again/.test(s.text) && /Main page/.test(s.text) && s.drin && !s.skelett, "mit Knopf und Weg zur Startseite", JSON.stringify(s));
      if (process.env.BILD) await p.screenshot({ path: process.env.BILD + "/netz.png" });
      const n = p.fragen["/me/index.html"]; await p.evaluate(() => { location.hash = "#wiki/players"; }); ok(await p.warte(p.offen) && !(await p.bild()).an, "andere Seiten gehen weiter auf"); await p.evaluate(() => { location.hash = "#me/pick"; });
      ok(await p.warte(async () => (await p.bild()).aus === "netz" && p.fragen["/me/index.html"] > n, 3000), "wer zurückkommt, bekommt gleich noch einen Versuch", String(p.fragen["/me/index.html"]));
      da = true; await p.evaluate(() => dispatchEvent(new Event("online"))); ok(await p.warte(p.offen) && /#me\/pick/.test(p.url()) && !(await p.bild()).an, "ist das Netz wieder da, öffnet sie sich von selbst", p.url());
    },
    async "startet nicht"() {
      let gut = false; const p = await fall({ regel: q => q === "/me/index.html" && !gut ? leer : 0, uhr: true, ls: { "hfh:lang": "de" } }); await p.auf("#me/save"); await p.warte(() => p.innen("d.readyState === 'complete' && d.body.textContent === 'leer'"));
      await p.clock.runFor(9000); const s0 = await p.bild(); ok(s0.an && !s0.aus, "nach neun Sekunden lädt es noch", JSON.stringify(s0)); await p.clock.runFor(5000);
      const s = await p.bild(); ok(s.aus === "start" && /Diese Seite startet nicht/.test(s.text) && /Neu laden/.test(s.text) && /Startseite/.test(s.text) && /Stimmt nicht\?/.test(s.text) && s.drin, "nach zwölf steht da, dass sie nicht startet, und was hilft", JSON.stringify(s));
      if (process.env.BILD) await p.screenshot({ path: process.env.BILD + "/start.png" });
      await p.evaluate(() => { const e = [...document.querySelectorAll("main iframe.on")][0].contentDocument; e.body.insertAdjacentHTML("beforeend", '<nav class="snav"><button>a</button><button>b</button><button>c</button></nav>'); }); await p.clock.runFor(2500);
      ok(!(await p.bild()).an, "kommt sie doch noch, verschwindet der Hinweis");
      gut = true; await p.evaluate(() => document.getElementById("reload").click()); await p.warte(async () => { await p.clock.runFor(300); return p.offen(); }); ok(await p.offen() && /^Worauf sparen/i.test((await p.innen("d.body.innerText") || "").trim()), "neu geladen ist sie wieder da", (await p.innen("d.body.innerText") || "").slice(0, 200));
    },
    async "gemeinsames Aussehen"() {
      for (const [was, regel, soll] of [["kommt es später, wartet das Ladebild darauf", (q, n) => q === "/hub/theme.css" && n > 1 ? 700 : 0, true], ["fehlt es, geht es trotzdem weiter", (q, n) => q === "/hub/theme.css" && n > 1 ? "weg" : 0, false]]) {
        const p = await fall({ regel }); await p.addInitScript(() => { if (window === top) addEventListener("DOMContentLoaded", () => new MutationObserver(() => { const l = document.getElementById("load"), f = document.querySelector("#main iframe.on"); if (!l.classList.contains("on") && f && window.__da === undefined) window.__da = !!f.contentDocument.getElementById("hub-theme").sheet; }).observe(document.getElementById("load"), { attributes: true })); });
        await p.auf("#me/save"); ok(await p.warte(p.offen) && (!soll || await p.evaluate(() => window.__da)), was, String(await p.evaluate(() => window.__da)));
      }
    },
    async "angemeldet"() {   // höchstens 2,5 Sekunden (ready in hub/account.js)
      const p = await fall({ regel: q => /^\/api\/acct/.test(q) ? 1800 : 0, ls: { "hfh:acct": '{"uid":"d1"}' } });
      await p.addInitScript(() => { if (window !== top) return; window.__probe = [0, 0]; setInterval(() => { const l = document.getElementById("load"); if (!l || !window.HFHShell) return; window.__probe[0]++; if (!l.classList.contains("on") && !document.querySelector("#main iframe.on") && !document.querySelector("#area").childElementCount) window.__probe[1]++; }, 40); });
      await p.auf("#wiki/home"); ok(await p.warte(p.offen), "angemeldet: die Seite öffnet sich"); const [n, leer] = await p.evaluate(() => window.__probe); ok(n > 25 && !leer, "angemeldet: solange der Hub auf das Konto wartet, steht das Ladebild da", JSON.stringify([n, leer]));
    },
    async "ohne JavaScript"() { const p = await fall({ js: false }); await p.auf(""); await p.waitForLoadState("load"); ok(await p.locator("noscript a, #main a").first().isVisible() && !await p.locator("#load").isVisible(), "ohne JavaScript verdeckt nichts die Links"); }
  };
  const NUR = process.env.NUR ? process.env.NUR.split(",") : null;
  await Promise.all(Object.keys(F).filter(k => !NUR || NUR.some(n => k.includes(n))).map(k => F[k]().catch(e => ok(false, k + ": " + String(e.message || e).split("\n")[0]))));
  await Promise.all(zu.map(f => f())); await b.close(); console.log(bad ? `\n${bad} Fehler` : "\nalles ok"); process.exit(bad ? 1 : 0);
})();
