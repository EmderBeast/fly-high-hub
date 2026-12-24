/* Bedienung am Handy wie gewohnt (hub/handy.js, press() in hub/shell.js), im echten Browser (24.12.2026).
   node tools/hub/handy-test.cjs [hub-root]   (braucht playwright, rund 40 s)

   - „Zurück“ ist genau ein Schritt: durch Wiki, Übersichten, CC, Peak und die kleinen Apps hin und auf demselben Weg zurück (vorher tat jedes zweite nichts),
     auch wenn eine alte Adresse weiterleitet
   - „Zurück“ schließt zuerst das offene Fenster und lässt die Seite stehen, das nächste geht zur Seite davor. Mit ✕ geschlossen bleibt kein leerer Schritt übrig
   - von der Spielerseite zurück steht die Liste an derselben Stelle
   - Runterziehen lädt neu: nur ganz oben, nur weit genug, nur auf Seiten zum Lesen, nie quer, nie in einem Fenster. Am PC gibt es nichts davon */
"use strict";
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, "..", ".."));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".webmanifest": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".wasm": "application/wasm", ".ico": "image/x-icon" };
let bad = 0; const ok = (c, t, mehr = "") => { if (!c) bad++; console.log((c ? "ok  " : "FEHLER ") + t + (c || !mehr ? "" : "\n       " + mehr)); };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": TYPES[path.extname(f).toLowerCase()] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
});
const warte = ms => new Promise(f => setTimeout(f, ms));

(async () => {
  await new Promise(f => server.listen(0, "127.0.0.1", f)); const BASE = `http://127.0.0.1:${server.address().port}`, b = await chromium.launch();
  const auf = async (adr = "", handy = true) => {
    const c = await b.newContext(handy ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: "block" } : { viewport: { width: 1280, height: 720 }, serviceWorkers: "block" });
    await c.route(u => u.hostname !== "127.0.0.1" && /^https?:/.test(u.protocol), r => r.abort());
    const p = await c.newPage(); p.fehler = []; p.on("pageerror", e => p.fehler.push(e.message)); p.zu = () => c.close(); p.cdp = await c.newCDPSession(p);
    p.wo = () => p.evaluate(() => (document.querySelector("#area.on") ? "Übersicht " : "") + location.hash.replace(/^#/, ""));
    // steht: Adresse da, App im Rahmen zeigt dieselbe Seite, nichts lädt mehr
    p.steht = async (h, ms = 15000) => { const t = Date.now(); let n = ""; while (Date.now() - t < ms) { n = await p.wo(); if (n.replace("Übersicht ", "") === h && !(await p.evaluate(() => document.getElementById("load").classList.contains("on")))) { await warte(250); return true; } await warte(60); } return false; };
    p.geh = async h => { await p.evaluate(x => { const a = document.createElement("a"); a.href = "#" + x; document.body.append(a); a.click(); a.remove(); }, h); return p.steht(h); };
    p.zurueck = async () => { await p.goBack({ waitUntil: "commit", timeout: 4000 }).catch(() => {}); await warte(450); };
    p.app = id => p.frames().find(f => f.url().includes(`/${id}/`));
    p.rahmen = () => p.evaluate(() => { const f = document.querySelector("#main iframe.on"); return f ? f.id.slice(6) + f.contentWindow.location.hash : "-"; });
    await p.goto(BASE + "/" + (adr ? "#" + adr : "")); await p.steht(adr || "wiki/home"); return p;
  };
  const fenster = p => p.evaluate(() => [...document.querySelectorAll('dialog[open], [role="dialog"]')].filter(e => e.getClientRects().length).map(e => e.id || e.className).concat(document.body.classList.contains("drawer") ? ["Menü"] : []).join());

  // ---------- Ein Zurück ist ein Schritt ----------
  const WEGE = { "Wiki": ["wiki/players", "wiki/player-5501", "wiki/player-5701", "wiki/memories", "wiki/banners"], "Bereiche, CC und Peak": ["cc-home", "cc/lineup", "peak-home", "peak/meta", "wiki/players"],
    "kleine Apps": ["me/pick", "cc/potentials", "peak/potentials", "cc/resonance", "peak/resonance", "scan/team", "scan/account"] };
  const weg = async ([name, W]) => {
    const p = await auf(), hin = ["wiki/home"], n0 = await p.evaluate(() => history.length), r = [await p.rahmen()];
    for (const h of W) { if (!await p.geh(h)) return ok(false, `Weg „${name}“: ${h} öffnet`, await p.wo()); hin.push(h); r.push(await p.rahmen()); }
    const n = await p.evaluate(() => history.length) - n0, back = [], rb = [];
    for (let i = 0; i < W.length; i++) { await p.zurueck(); await p.steht(hin[hin.length - 2 - i], 3000); back.push((await p.wo()).replace("Übersicht ", "")); rb.push(await p.rahmen()); }
    ok(n === W.length, `Weg „${name}“: ${W.length} Seiten sind ${n} Einträge im Verlauf`);
    ok(back.join() === hin.slice(0, -1).reverse().join() && rb.join() === r.slice(0, -1).reverse().join() && !p.fehler.length, `Weg „${name}“: ${W.length}-mal Zurück geht jede Seite einmal zurück`, [back.join(" "), "Rahmen: " + rb.join(" "), "statt " + r.slice(0, -1).reverse().join(" "), ...p.fehler].join("\n       "));
    await p.zu();
  };
  // Aus einer anderen App heraus zum ersten Mal ins Wiki: keine Startseite dazwischen, auf der man nie war
  const erstesWiki = async () => { const p = await auf("me/pick"); await p.geh("wiki/players"); await p.zurueck(); ok(await p.steht("me/pick", 3000), "aus einer App ins Wiki und zurück: keine fremde Startseite dazwischen", await p.wo()); await p.zu(); };

  // Eine alte Adresse leitet weiter: sie bleibt nicht im Verlauf, sonst führt „Zurück“ immer wieder nach vorn
  const umleitung = async () => { const p = await auf("wiki/players"); await p.evaluate(() => { location.hash = "wiki/release-plan"; }); const da = await p.steht("wiki/banners"); await p.zurueck();
    ok(da && await p.steht("wiki/players", 3000), "alte Adresse leitet weiter, ein Zurück führt trotzdem zur Seite davor", await p.wo()); await p.zu(); };

  // ---------- Zurück schließt zuerst das Fenster ----------
  const FENSTER = { "Menü": p => p.locator("#menuBtn").tap(), "Suche": p => p.locator("#searchBtn").tap(), "Chat": p => p.locator(".chatbtn").tap(),
    "Anpassen": async p => { await p.locator("#menuBtn").tap(); await warte(300); await p.evaluate(() => [...document.querySelectorAll("#side button")].find(b => /Customize|Anpassen/.test(b.textContent)).click()); },
    "Stimmt nicht?": p => p.evaluate(() => { const x = document.createElement("button"); x.setAttribute("data-wrong", ""); document.body.append(x); x.click(); x.remove(); }), "Kalender": p => p.evaluate(() => { HFHCal.open("gl"); document.body.click(); }) };
  const einFenster = async ([name, oeffne]) => {
    const p = await auf("wiki/players"); await p.geh("wiki/memories"); const n0 = await p.evaluate(() => history.length);
    await oeffne(p); await warte(500); const da = await fenster(p);
    await p.zurueck(); const weg1 = await fenster(p), wo1 = await p.wo(), r1 = await p.rahmen();
    ok(da && !weg1 && wo1 === "wiki/memories" && r1 === "wiki#memories", `${name}: Zurück schließt das Fenster, die Seite bleibt`, [da, weg1, wo1, r1].join(" | "));
    await p.zurueck(); ok(await p.steht("wiki/players", 3000) && !(await fenster(p)), `${name}: das nächste Zurück geht zur Seite davor`, await p.wo());
    // selbst geschlossen: kein leerer Schritt
    await p.geh("wiki/coaches"); await oeffne(p); await warte(500);
    await p.evaluate(() => { const w = [...document.querySelectorAll('dialog[open], [role="dialog"]')].filter(e => e.getClientRects().length).pop(); if (!w) return document.getElementById("shade").click();
      const x = w.querySelector(".x, .pclose, .hx") || w.closest(".hfhs") && document.querySelector(".hfhs-back") || [...w.querySelectorAll("button")].find(b => /^[✕×]$/.test(b.textContent.trim())); if (x) x.click(); else w.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); });
    await warte(600); const zu = !(await fenster(p)); await p.zurueck();
    ok(zu && await p.steht("wiki/players", 3000), `${name}: selbst geschlossen, dann reicht ein Zurück`, zu + " " + await p.wo()); ok(!p.fehler.length, `${name}: keine Skriptfehler`, p.fehler.join(" | ")); await p.zu();
  };
  const vonSelbst = async () => { const p = await auf("wiki/players"); await p.geh("wiki/memories"); await p.locator("#searchBtn").tap(); await warte(400); await p.evaluate(() => HFHSearch.close()); await warte(300);
    await p.zurueck(); ok(await p.steht("wiki/players", 3000), "schließt sich ein Fenster ohne Tippen, reicht auch dann ein Zurück", await p.wo()); await p.zu(); };
  const ausDemMenue = async () => {   // Link im Menü: neue Seite, ein Zurück führt wieder her
    const p = await auf("wiki/players"); await p.geh("wiki/memories"); await p.locator("#menuBtn").tap(); await warte(500);
    await p.locator('#side a[href="#wiki/home"]').first().tap(); await p.steht("wiki/home"); await p.zurueck(); const a = await p.wo(), f = await fenster(p); await warte(300); await p.zurueck(); const z = await p.wo();
    ok(a === "wiki/memories" && !f && z === "wiki/players", "Link aus dem Menü: danach ist jedes Zurück eine Seite", [a, f, z].join(" | ")); await p.zu();
  };
  const imRahmen = async () => {   // Fenster in einer App: Kartenauswahl im Vergleich
    const p = await auf("wiki/home"); await p.geh("me/compare"); const m = p.app("me"); await m.locator(".vs [data-vs], .vs button").first().waitFor({ timeout: 10000 });
    await m.evaluate(() => { const b = [...document.querySelectorAll(".vs button")].find(x => /Pick|Wähl|Change|Tausch|Card|Karte/i.test(x.textContent + x.getAttribute("aria-label"))); b.click(); }); await warte(500);
    const da = await m.evaluate(() => document.querySelectorAll("dialog[open]").length); await p.zurueck(); const weg1 = await m.evaluate(() => document.querySelectorAll("dialog[open]").length), wo = await p.wo();
    ok(da === 1 && weg1 === 0 && wo.startsWith("me/compare"), "Auswahl-Fenster in der App: Zurück schließt es, die Seite bleibt", [da, weg1, wo].join(" ")); await p.zurueck();
    ok(await p.steht("wiki/home", 3000), "danach zurück zur Seite davor", await p.wo()); await p.zu();
  };

  // ---------- Dieselbe Stelle ----------
  const stelle = async () => {
    const p = await auf("wiki/players"), w = p.app("wiki"); await w.locator(".pcard3").first().waitFor(); await w.evaluate(() => scrollTo(0, 1600)); await warte(300);
    const y0 = await w.evaluate(() => scrollY), id = await w.evaluate(() => { const a = [...document.querySelectorAll("#tab-players [data-char]")].find(e => { const r = e.getBoundingClientRect(); return r.top > 150 && r.bottom < 700 && r.height; }); a.click(); return a.dataset.char; });
    await warte(900); const oben = await w.evaluate(() => scrollY), wo = await p.wo(); await p.zurueck(); await warte(500); const y1 = await w.evaluate(() => scrollY);
    ok(y0 > 1000 && oben === 0 && /player-\d+/.test(wo) && Math.abs(y1 - y0) < 40 && await p.wo() === "wiki/players", "Spielerliste, Spieler, zurück: dieselbe Stelle in der Liste", [id, y0, oben, wo, y1].join(" "));
    await p.geh("wiki/memories"); await warte(500); const neu = await w.evaluate(() => scrollY); await p.zurueck(); await warte(700); const y2 = await w.evaluate(() => scrollY);
    ok(neu === 0 && Math.abs(y2 - y0) < 40, "auch wenn man über das Menü des Hubs weiterging", [neu, y2].join(" "));
    await p.geh("wiki/memories"); await p.geh("wiki/players"); await warte(500); ok(await w.evaluate(() => scrollY) === 0, "neu geöffnet beginnt die Liste oben", String(await w.evaluate(() => scrollY))); await p.zu();
  };

  // ---------- Runterziehen ----------
  const zieh = async (p, x0, y0, x1, y1) => { const t = (type, x, y) => p.cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] }); await t("touchStart", x0, y0); for (let i = 1; i <= 12; i++) { await t("touchMove", x0 + (x1 - x0) * i / 12, y0 + (y1 - y0) * i / 12); await warte(12); } await t("touchEnd"); };
  const runter = async () => {
    const p = await auf("wiki/players"), zeit = async id => { try { return await p.app(id).evaluate(() => performance.timeOrigin); } catch (e) { return "lädt"; } };
    const neu = async (id, tun) => { const a = await zeit(id); await tun(); await warte(700); for (let i = 0; i < 80 && await zeit(id) === "lädt"; i++) await warte(100); const z = await zeit(id) !== a; if (z) await p.steht((await p.wo()).replace("Übersicht ", "")); return z; };
    ok(!await neu("wiki", () => zieh(p, 200, 200, 200, 300)), "kurz ziehen: nichts"); ok(!await neu("wiki", () => zieh(p, 60, 200, 330, 260)), "quer wischen: nichts");
    ok(await neu("wiki", () => zieh(p, 200, 200, 205, 480)) && await p.wo() === "wiki/players", "oben weit nach unten ziehen: die Seite lädt neu und bleibt dieselbe", await p.wo());
    await warte(900); ok(await p.evaluate(() => { const r = document.getElementById("ziehen"); return r && !r.classList.contains("dreht") && r.getBoundingClientRect().bottom <= document.getElementById("top").getBoundingClientRect().bottom; }), "danach ist das Zeichen wieder weg");
    await p.app("wiki").evaluate(() => scrollTo(0, 900)); await warte(200); ok(!await neu("wiki", () => zieh(p, 200, 200, 200, 480)), "mitten auf der Seite: normales Scrollen");
    await p.geh("wiki/memories"); await p.locator("#searchBtn").tap(); await warte(400); ok(!await neu("wiki", () => zieh(p, 200, 300, 200, 600)), "mit offener Suche: nichts"); await p.zurueck();
    await p.geh("wiki/diamond-calculator"); await warte(500); ok(!await neu("wiki", () => zieh(p, 200, 200, 200, 480)), "im Rechner: nichts, Eingaben bleiben");
    await p.geh("cc/lineup"); await warte(800); ok(!await neu("cc", () => zieh(p, 200, 300, 200, 640)), "im Simulator: nichts, das Ergebnis bleibt"); ok(!p.fehler.length, "keine Skriptfehler", p.fehler.join(" | ")); await p.zu();
  };
  const pc = async () => { const p = await auf("wiki/players", false); await p.geh("wiki/memories"); const n = await p.evaluate(() => history.length); await p.evaluate(() => HFHWrong.open()); await p.mouse.click(5, 300); await warte(400); ok(await p.evaluate(() => !window.HFHHandy) && await p.evaluate(() => history.length) === n, "am PC bleibt alles, wie es war"); await p.zu(); };

  const L = [...Object.entries(WEGE).map(w => () => weg(w)), erstesWiki, umleitung, ...Object.entries(FENSTER).map(f => () => einFenster(f)), vonSelbst, ausDemMenue, imRahmen, stelle, runter, pc];
  const NUR = process.env.NUR; let i = 0;
  await Promise.all([0, 1, 2, 3].map(async () => { while (i < L.length) { const k = i++; if (NUR && !NUR.split(",").includes(String(k))) continue; try { await L[k](); } catch (e) { ok(false, `Teil ${k} bricht ab`, e.message.slice(0, 300)); } } }));
  await b.close(); server.close(); console.log(bad ? `\n${bad} Fehler` : "\nalles gut"); process.exit(bad ? 1 : 0);
})();
