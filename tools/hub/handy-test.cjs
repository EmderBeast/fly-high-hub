// hub/handy.js, hierher verlegt, weil die Startseite die Datei beim ersten Besuch lädt (Grenze in leicht-wiki-test.cjs):
//   Fly High Hub – am Handy bedienen wie gewohnt (24.12.2026). Emders Video „Jakob's Law“: Leute verbringen ihre Zeit in anderen Apps und erwarten,
//   dass sich deine genauso bedient.
//   1. „Zurück“ (Taste oder Wischen vom Rand) schließt zuerst das offene Fenster: Menü, Suche, Anpassen, Konto, Kalender, „Stimmt nicht?“, Chat, Video
//   und die Fenster in den Apps. Vorher wechselte dahinter die Seite, und das Fenster blieb stehen.
//   2. Runterziehen ganz oben lädt die offene Seite neu. Die Hülle scrollt nicht selbst, darum tat der Browser das hier nie. Nur auf Seiten zum Lesen:
//   in Simulatoren, Rechnern und Scanner gäbe es nichts Neues zu laden, aber ein Ergebnis zu verlieren.
//   Am PC tut diese Datei nichts. Eingebunden in index.html nach shell.js, die Hülle meldet jede geladene App mit HFHHandy.app(). Dass eine Seite selbst nur
//   einen Eintrag im Verlauf anlegt und welche Nummer er trägt, regelt shell.js (press, schau, schritt).
/* Bedienung am Handy wie gewohnt (hub/handy.js, press() in hub/shell.js), im echten Browser (24.12.2026).
   node tools/hub/handy-test.cjs [hub-root]   (braucht playwright, rund 40 s)

   - „Zurück“ ist genau ein Schritt: durch Wiki, Übersichten, CC, Peak und die kleinen Apps hin und auf demselben Weg zurück (vorher tat jedes zweite nichts),
     auch wenn eine alte Adresse weiterleitet
   - „Zurück“ schließt zuerst das offene Fenster und lässt die Seite stehen, das nächste geht zur Seite davor. Mit ✕ geschlossen bleibt kein leerer Schritt übrig
   - „Vor“ führt wieder hin, ein Fenster in einer App bleibt offen, wenn man über die Leiste weitergeht, Neuladen legt keinen Schritt an, am Tablet bleibt
     der Chat neben der Seite stehen
   - von der Spielerseite zurück steht die Liste an derselben Stelle, auch in der Videoliste mit Filter
   - Runterziehen lädt neu: nur ganz oben, nur weit genug, nur auf Seiten zum Lesen, nie quer, nie in einem Fenster, nie an der Kopfleiste, nie vergrößert und
     nie, solange ein halb geschriebener Text dasteht. Am PC gibt es nichts davon
   Nur einzelne Teile: NUR=3,17 node tools/hub/handy-test.cjs, so wie Safari und Firefox: tools/hub/handy-safari-test.cjs */
"use strict";
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, "..", ".."));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".webmanifest": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".wasm": "application/wasm", ".ico": "image/x-icon" };
// Jeder Teil sammelt seine Zeilen für sich. Auf einem vollen Rechner kommt ein Schritt auch mal später als die Wartezeiten hier: bis zu drei Teile mit Fehler
// laufen zum Schluss noch einmal allein. Geht einer dann, steht „erst beim zweiten Mal“ da (alle.cjs zeigt das als Warnung), sonst ist der Test rot.
// Sind es mehr, liegt es nicht am Rechner: dann stehen die Fehler sofort da
const HEFT = new (require("async_hooks").AsyncLocalStorage)(), ok = (c, t, mehr = "") => { HEFT.getStore().push([!!c, t, mehr]); };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": TYPES[path.extname(f).toLowerCase()] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
});
const warte = ms => new Promise(f => setTimeout(f, ms));

(async () => {
  await new Promise(f => server.listen(0, "127.0.0.1", f)); const BASE = `http://127.0.0.1:${server.address().port}`, b = await chromium.launch();
  // wie: "stumm" = window.navigation sagt nicht, dass die Taste des Browsers es war (Safari, Firefox), "ohne" = es gibt window.navigation nicht (ältere Browser)
  const auf = async (adr = "", handy = true, api = null, wie = process.env.WIE) => {   // handy: true, false = PC, sonst die Größe eines Tablets
    const c = await b.newContext(handy ? { viewport: handy === true ? { width: 390, height: 844 } : handy, isMobile: true, hasTouch: true, serviceWorkers: "block" } : { viewport: { width: 1280, height: 720 }, serviceWorkers: "block" });
    await c.route(u => u.hostname !== "127.0.0.1" && /^https?:/.test(u.protocol), r => r.abort());
    if (wie) await c.addInitScript(wie => { if (wie === "ohne") delete window.navigation; else Object.defineProperty(NavigateEvent.prototype, "userInitiated", { get: () => false }); }, wie);
    if (api) await c.route(u => u.pathname.startsWith("/api/"), r => { const p = new URL(r.request().url()).pathname, k = Object.keys(api).find(k => p.endsWith(k)); return k ? r.fulfill({ json: api[k] }) : r.fulfill({ status: 404, body: "" }); });
    const p = await c.newPage(); p.fehler = []; p.on("pageerror", e => p.fehler.push(e.message)); p.zu = () => c.close(); p.cdp = await c.newCDPSession(p);
    p.wo = () => p.evaluate(() => (document.querySelector("#area.on") ? "Übersicht " : "") + location.hash.replace(/^#/, ""));
    // steht: Adresse da, App im Rahmen zeigt dieselbe Seite, nichts lädt mehr
    p.steht = async (h, ms = 15000) => { const t = Date.now(); let n = ""; while (Date.now() - t < ms) { n = await p.wo(); if (n.replace("Übersicht ", "") === h && !(await p.evaluate(() => document.getElementById("load").classList.contains("on")))) { await warte(250); return true; } await warte(60); } return false; };
    p.geh = async h => { await p.evaluate(x => { const a = document.createElement("a"); a.href = "#" + x; document.body.append(a); a.click(); a.remove(); }, h); return p.steht(h); };
    p.zurueck = async () => { await p.goBack({ waitUntil: "commit", timeout: 4000 }).catch(() => {}); await warte(450); };
    // Ein echter Tipp, der nichts öffnet: ohne ihn legt die Wache keinen Schritt an. Die Kopfleiste hat dafür keinen sicheren Platz (📌 und 🎬 kommen nachträglich, ihre
    // Tippfläche reicht bis an den Rand), darum ein eigener leerer Fleck
    p.tipp = async () => { await p.evaluate(() => { if (document.getElementById("fleck")) return; const e = document.createElement("i"); e.id = "fleck"; e.style.cssText = "position:fixed;left:calc(50% - 6px);top:0;width:12px;height:12px;z-index:9999"; document.body.append(e); }); await p.touchscreen.tap(p.viewportSize().width / 2, 6); };
    p.vor = async () => { await p.goForward({ waitUntil: "commit", timeout: 4000 }).catch(() => {}); await warte(450); };
    p.app = id => p.frames().find(f => f.url().includes(`/${id}/`));
    p.da = async h => { for (let i = 0; i < 50 && (await p.wo()) !== h; i++) await warte(100); return p.wo(); };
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
    "Anpassen": async p => { await p.locator("#menuBtn").tap(); await warte(300); await p.locator("#side button", { hasText: /Customize|Anpassen/ }).first().tap(); },
    "Stimmt nicht?": async p => { await p.locator("#menuBtn").tap(); await warte(300); await p.locator("#side .wrongOpen").tap(); }, "Kalender": async p => { await p.tipp(); await p.evaluate(() => HFHCal.open("gl")); }, "Konto": async p => { await p.tipp(); await p.evaluate(() => HFHAccount.open()); } };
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
    const p = await auf("wiki/home"); await p.evaluate(() => { location.hash = "me/compare"; }); while (!p.app("me")) await warte(100); const m = p.app("me"); await m.locator(".vs [data-vs], .vs button").first().waitFor({ timeout: 10000 });
    await m.locator('[data-pick="a"]').first().tap(); await warte(500);
    const da = await m.evaluate(() => document.querySelectorAll("dialog[open]").length); await p.zurueck(); const weg1 = await m.evaluate(() => document.querySelectorAll("dialog[open]").length), wo = await p.wo();
    ok(da === 1 && weg1 === 0 && wo.startsWith("me/compare"), "Auswahl-Fenster in der App: Zurück schließt es, die Seite bleibt", [da, weg1, wo].join(" ")); await p.zurueck();
    ok(await p.steht("wiki/home", 3000), "danach zurück zur Seite davor", await p.wo()); await p.zu();
  };

  // ---------- Vor und zurück, wenn es aus einem Fenster heraus weiterging ----------
  const wege = async (p, schritte) => { const r = []; for (const x of schritte) { await p[x](); await warte(250); r.push((await p.wo()) + (await fenster(p) ? " mit " + await fenster(p) : "")); } return r.join(" > "); };
  const vor = async () => {
    const p = await auf("wiki/players"); await p.geh("wiki/memories"); await p.locator("#menuBtn").tap(); await warte(400); await p.locator('#side a[href="#wiki/home"]').first().tap(); await p.steht("wiki/home");
    let w = await wege(p, ["zurueck", "vor", "zurueck", "zurueck", "vor", "vor"]);
    ok(w === "wiki/memories > wiki/home > wiki/memories > wiki/players > wiki/memories > wiki/home", "Link aus dem Menü: Zurück und Vor gehen immer genau eine Seite", w); await p.zu();
    const q = await auf("wiki/players"); await q.geh("wiki/memories"); await q.locator(".chatbtn").tap(); await warte(400);   // der Chat wechselt die Seite selbst, ohne normalen Link
    await q.evaluate(() => { const a = document.createElement("a"); a.href = "https://fly-high-hub.pages.dev/#wiki/coaches"; a.textContent = "x"; document.querySelector("#hfhchat .log").append(a); a.click(); }); await q.steht("wiki/coaches");
    w = await wege(q, ["zurueck", "vor", "zurueck", "zurueck"]); ok(w === "wiki/memories > wiki/coaches > wiki/memories > wiki/players", "Link in einer Antwort des Chats: Zurück und Vor gehen genau eine Seite", w); ok(!q.fehler.length && !p.fehler.length, "vor und zurück: keine Skriptfehler", p.fehler.concat(q.fehler).join(" | ")); await q.zu();
  };
  const auswahl = async p => { const m = p.app("me"); await m.locator(".vs [data-pick]").first().waitFor({ timeout: 10000 }); await m.locator(".vs [data-pick]").first().tap(); await warte(400); return m; };
  const probe = async p => { await p.tipp(); return p.app("wiki").evaluate(() => { const d = document.createElement("dialog"); d.id = "probe"; d.innerHTML = '<button type="button" class="x">✕</button>'; d.firstChild.onclick = () => d.close(); document.body.append(d); d.showModal(); }); };
  const probeOffen = p => p.app("wiki").evaluate(() => document.getElementById("probe").open);
  const weiterMitFenster = async () => {   // Fenster in einer App offen gelassen, über die Leiste weiter: beim Zurückkommen steht es noch da, und Schließen springt nirgendwohin
    const p = await auf("wiki/players"); await p.geh("wiki/memories"); await probe(p); await warte(400); await p.geh("me/pick"); await p.geh("wiki/coaches"); await warte(400); const da = await probeOffen(p);
    await p.app("wiki").locator("#probe .x").tap(); await warte(1500); const a = await p.wo(), z = await probeOffen(p), w = await wege(p, ["zurueck", "zurueck", "zurueck"]);
    ok(da && !z && a === "wiki/coaches" && w === "me/pick > wiki/memories > wiki/players", "Fenster in der App offen gelassen, weiter, wieder her, geschlossen: der Hub springt nicht", [da, z, a, w].join(" | ")); await p.zu();
    const q = await auf("wiki/players"); await q.geh("wiki/memories"); await probe(q); await warte(400); await q.geh("me/pick"); const r = [];
    for (let k = 0; k < 3; k++) { await q.zurueck(); await warte(300); r.push(await q.wo() + (await probeOffen(q) ? " offen" : " zu")); }
    ok(r.join(" > ") === "wiki/memories offen > wiki/memories zu > wiki/players zu", "Zurück zur Seite mit dem offenen Fenster: das nächste Zurück schließt es", r.join(" > ")); await q.zu();
  };
  const karteWaehlen = async () => {   // im Fenster eine Karte gewählt: neue Adresse, aber kein neuer Schritt
    const p = await auf("wiki/players"); await p.evaluate(() => { location.hash = "me/compare"; }); while (!/compare\/\d/.test(await p.wo())) await warte(100); const m = await auswahl(p), alt = await p.wo(); await m.locator('dialog [data-id]:not([aria-current])').nth(3).tap(); await warte(700); const neu = await p.wo(), karte = await m.locator(".vs [data-pick]").first().getAttribute("aria-label");
    await auswahl(p); await m.locator("dialog [data-close]").tap(); await warte(500); const noch = await m.locator(".vs [data-pick]").first().getAttribute("aria-label");
    ok(neu !== alt && /me\/compare\/\d+-\d+/.test(neu) && await p.wo() === neu && karte === noch, "Karte im Fenster gewählt: die Adresse zeigt sie, auch nach dem nächsten Fenster", [alt, neu, await p.wo()].join(" | "));
    await p.zurueck(); ok(await p.steht("wiki/players", 3000), "und ein Zurück verlässt die Seite", await p.wo()); await p.zu();
  };
  const ausDerApp = async () => {   // Fenster der Hülle, geöffnet aus einer App heraus
    const p = await auf("wiki/players"); await p.geh("wiki/banners"); const w = p.app("wiki"), k = w.locator("[data-cal]:visible").first(); await k.scrollIntoViewIfNeeded(); await k.tap(); await warte(500); const da = await fenster(p); await p.zurueck(); const zu = await fenster(p), wo = await p.wo();
    ok(da === "cal" && !zu && wo === "wiki/banners", "„In meinen Kalender“ auf der Bannerseite: Zurück schließt das Fenster", [da, zu, wo].join(" | ")); await p.zurueck(); ok(await p.steht("wiki/players", 3000), "danach zurück zur Seite davor", await p.wo()); await p.zu();
  };
  const neuGeladen = async () => {
    const p = await auf("wiki/players"); await p.geh("wiki/memories"); await p.locator("#menuBtn").tap(); await warte(400); await p.reload(); await p.steht("wiki/memories"); await warte(500); await p.locator("#searchBtn").tap(); await warte(400);
    const da = await fenster(p), w = await wege(p, ["zurueck", "zurueck"]); ok(/hfhs/.test(da) && w === "wiki/memories > wiki/players", "bei offenem Menü neu geladen: Zurück schließt das nächste Fenster und geht dann eine Seite zurück", da + " | " + w); await p.zu();
  };
  const tablet = async () => {   // ab 600 px steht der Chat neben der Seite und bleibt offen
    const p = await auf("wiki/players", { width: 820, height: 1100 }); await p.geh("wiki/memories"); await p.locator(".chatbtn").tap(); await warte(400); await p.geh("wiki/coaches"); await warte(300); const da = await fenster(p);
    let w = await wege(p, ["zurueck", "zurueck", "zurueck"]); ok(da === "hfhchat" && w === "wiki/coaches > wiki/memories > wiki/players", "Tablet: der Chat bleibt beim Weiterblättern offen, das erste Zurück schließt ihn, danach ist jedes eine Seite", da + " | " + w);
    await p.geh("wiki/memories"); await p.locator(".chatbtn").tap(); await warte(300); await p.locator("#menuBtn").tap(); await warte(300); await p.locator("#side button", { hasText: /Customize|Anpassen/ }).first().tap(); await warte(400); const zwei = await fenster(p);
    w = await wege(p, ["zurueck", "zurueck", "zurueck"]); ok(zwei.split(",").length === 2 && w === "wiki/memories mit hfhchat > wiki/memories > wiki/players", "Tablet: „Anpassen“ über dem Chat, Zurück schließt erst das obere Fenster, dann den Chat", zwei + " | " + w); ok(!p.fehler.length, "Tablet: keine Skriptfehler", p.fehler.join(" | ")); await p.zu();
  };
  const ausDemPopup = async () => {   // Link in einem Fenster des Wikis: die neue Seite liegt nur im Rahmen als eigener Schritt
    const p = await auf("wiki/players"); await p.geh("wiki/memories"); await probe(p); await warte(400); const w = p.app("wiki"), n = await p.evaluate(() => history.length);
    await w.evaluate(() => { document.getElementById("probe").close(); location.hash = "coaches"; }); await p.steht("wiki/coaches"); await warte(400); const da = await p.evaluate(() => history.length) - n;
    const r = await wege(p, ["zurueck", "vor", "zurueck", "vor", "zurueck", "zurueck"]); ok(da === 1 && r === "wiki/memories > wiki/coaches > wiki/memories > wiki/coaches > wiki/memories > wiki/players", "Link in einem Fenster des Wikis: Zurück und Vor gehen genau eine Seite", da + " | " + r); await p.zu();
  };
  const ohneTipp = async () => {   // geht ein Fenster von selbst auf, bleibt der Verlauf, wie er ist (Chrome überspränge die Seite sonst); ein Zurück schließt es trotzdem
    const p = await auf("wiki/players"); await p.geh("wiki/memories"); const n = await p.evaluate(() => history.length); await p.evaluate(() => HFHCal.open("gl")); await warte(500); const n1 = await p.evaluate(() => history.length), da = await fenster(p); await p.zurueck();
    ok(da === "cal" && n1 === n && await p.steht("wiki/players", 3000) && !(await fenster(p)), "Fenster geht ohne Tipp auf: kein eigener Schritt, Zurück schließt es und geht zur Seite davor", [da, n, n1, await p.wo(), await fenster(p)].join(" | "));
    // der Browser geht nicht zurück (kein Eintrag davor): ein Versuch, danach ist Ruhe
    await p.locator("#menuBtn").tap(); await warte(400); const mitSchild = await p.evaluate(() => { window.gos = 0; History.prototype.go = () => { gos++; }; return !!history.state.fenster; }); await p.touchscreen.tap(380, 500); await warte(5000);
    const nach = await p.evaluate(() => [gos, !!history.state.fenster].join()); ok(mitSchild && nach === "1,false" && !(await fenster(p)), "der Browser geht nicht zurück: ein Versuch, dann ist Ruhe", [mitSchild, nach].join(" | ")); await p.zu();
  };
  const haengt = async () => {   // die allererste Anfrage einer App bleibt hängen: ↻ fragt neu
    const p = await auf("wiki/players"); let n = 0; await p.route(u => u.pathname === "/me/", r => { if (n++) r.continue(); }); await p.evaluate(() => { location.hash = "me/pick"; }); await warte(800); const vor = n; await p.evaluate(() => document.getElementById("reload").click());
    ok(vor === 1 && await p.steht("me/pick") && n === 2, "App hängt beim ersten Laden: „Neu laden“ fragt noch einmal", [vor, n, await p.wo()].join(" ")); await p.zu();
    const q = await auf("wiki/players"), adr = []; await q.route(u => u.pathname === "/peak/", r => { adr.push(new URL(r.request().url()).search); if (adr.length > 1) r.continue(); }); await q.goto(BASE + "/?team=jprobe#peak/lineup", { waitUntil: "commit" });
    for (let i = 0; i < 60 && !adr.length; i++) await warte(100); await warte(300); await q.evaluate(() => document.getElementById("reload").click()); for (let i = 0; i < 30 && adr.length < 2; i++) await warte(100); ok(adr.join() === "?team=jprobe,?team=jprobe", "auch ein geteiltes Peak-Team geht dabei nicht verloren", adr.join()); await q.zu();
  };
  const langsam = async () => {   // volles, langsames Handy: jeder Schritt im Verlauf kommt erst nach 600 ms an
    const p = await auf("wiki/players"), w = p.app("wiki"); await p.geh("wiki/memories"); await p.evaluate(() => { const go = History.prototype.go; window.gos = 0; window.stumm = false; History.prototype.go = function (n) { gos++; if (!stumm) setTimeout(() => go.call(this, n), 600); }; });
    const menue = async () => { await p.locator("#menuBtn").tap(); await warte(400); await p.touchscreen.tap(380, 500); await warte(200); };
    await menue(); await p.locator(".chatbtn").tap(); await warte(1200); const da = await fenster(p);
    const r = await wege(p, ["zurueck"]); ok(da === "hfhchat" && r === "wiki/memories", "langsam: Menü zu und gleich den Chat auf, er bleibt offen, und Zurück schließt nur ihn", da + " | " + r);
    // Die Zurück-Taste kommt unserem Schritt zuvor: einmal landet sie dort, wo wir auch hinwollten, einmal fasst der Browser beide zusammen
    const c = await p.context().newCDPSession(p), taste = async n => { const h = await c.send("Page.getNavigationHistory"); await c.send("Page.navigateToHistoryEntry", { entryId: h.entries[h.currentIndex - n].id }); await warte(900); };
    for (const [n, ziel] of [[1, "wiki/memories"], [2, "wiki/players"]]) {
      await p.evaluate(() => { stumm = true; }); await menue(); await p.locator(".chatbtn").tap(); await warte(150); await taste(n); const f = await fenster(p), wo = await p.wo(), k = await p.evaluate(() => (history.state.fenster || {}).k || 0);
      ok(!f && wo === ziel && !k, `langsam: Menü zu, Chat auf und sofort Zurück (${n}), der Chat schließt sich und es bleibt kein Schritt liegen`, [f, wo, k].join(" | ")); await p.evaluate(() => { stumm = false; });
    }
    await p.geh("wiki/memories"); await p.evaluate(() => { gos = 0; }); await menue(); await w.evaluate(() => dispatchEvent(new HashChangeEvent("hashchange"))); await warte(1500); const n = await p.evaluate(() => gos), wo = await p.wo();
    ok(n === 1 && wo === "wiki/memories", "langsam: das Wiki lädt inzwischen nach, trotzdem geht es nur einen Schritt zurück", n + " " + wo);
    // Menü zu, gleich wieder auf und dort ein Link: der Schritt des ersten Menüs räumt sich noch weg
    await menue(); await p.locator("#menuBtn").tap(); await warte(150); await p.locator('#side a[href="#wiki/players"]:visible').first().tap({ timeout: 4000 }); await warte(1500); const ba = await p.wo(), za = await wege(p, ["zurueck"]);
    ok(ba === "wiki/players" && za === "wiki/memories", "langsam: Menü zu, gleich wieder auf und dort weiter, ein Zurück führt zur Seite davor", ba + " | " + za);
    // Fenster zu und im selben Augenblick weiter in der App: der Schritt des Fensters ging nach hinten und nahm den Tipp zurück (31.12.2026). So war es auf
    // einem vollen Gerät, wenn die Hülle die neue Adresse erst nach der Wache nachzog, hier mit Absicht gebremst
    { const r = await auf("wiki/players"); await r.geh("wiki/memories"); await r.locator("#menuBtn").tap(); await warte(400);
      await r.evaluate(() => { const rs = history.replaceState; history.replaceState = function (s, t, u) { if (String(u).includes("coaches")) setTimeout(() => rs.call(history, s, t, u), 400); else rs.call(history, s, t, u); };
        document.getElementById("shade").click(); document.querySelector("#main iframe.on").contentWindow.location.hash = "coaches"; });
      await warte(1500); const wo = await r.wo() + " " + await r.rahmen(); ok(wo === "wiki/coaches wiki#coaches", "Menü zu und sofort weiter in der App: der Tipp geht nicht verloren", wo); await r.zu(); }
    const q = await auf("wiki/players"); await q.geh("wiki/memories"); await q.evaluate(() => { const go = History.prototype.go; History.prototype.go = function (n) { setTimeout(() => go.call(this, n), 600); }; });
    await q.locator("#menuBtn").tap(); await warte(400); await q.touchscreen.tap(380, 500); await warte(200); await q.locator("#menuBtn").tap(); await warte(150);
    await q.evaluate(() => { const a = document.createElement("a"); a.href = "/status/"; a.id = "fort"; a.textContent = "Status"; document.getElementById("side").prepend(a); }); await q.locator("#fort").tap(); await q.waitForURL("**/status/", { timeout: 8000 }).catch(() => {}); const st = new URL(q.url()).pathname;
    await q.goBack({ waitUntil: "load" }); await q.steht("wiki/memories"); const m = await q.wo() + " " + await fenster(q); ok(st === "/status/" && m === "wiki/memories ", "langsam: Menü zu, gleich wieder auf und dort zu einer eigenen Seite, Zurück führt genau hierher", st + " | " + m); await q.zu();
    // Im Fenster gewählt (neue Adresse, der Schritt des Fensters soll weg), aber schon tippt jemand auf einen Link: beides bleibt, der Link öffnet sich. Kommt der Schritt nie an, wartet er höchstens drei Sekunden
    for (const nie of [false, true]) {
      await p.evaluate(() => { location.hash = "me/compare"; }); while (!/compare\/\d/.test(await p.wo())) await warte(100); await p.evaluate(nie => { gos = 0; stumm = nie; }, nie);
      await (await auswahl(p)).locator("dialog [data-id]:not([aria-current])").nth(3).tap(); for (let i = 0; i < 30 && !await p.evaluate(() => gos); i++) await warte(50); const vorher = await p.evaluate(() => gos), paar = await p.wo(); let hin = "wiki/players";
      if (nie) { await p.locator("#menuBtn").tap(); const l = p.locator('#side a[href^="#wiki/"]:visible').first(); hin = (await l.getAttribute("href")).slice(1); await l.tap({ timeout: 4000 }); } else await p.evaluate(h => { location.hash = h; }, hin);
      await p.da(hin); await warte(400); const wo = await p.wo(), r = nie ? "wiki#players" : await p.rahmen(), k = await p.evaluate(() => !!history.state.fenster); await p.evaluate(() => { stumm = false; }); const z = await wege(p, ["zurueck"]);
      ok(vorher === 1 && wo === hin && !k && r === "wiki#players" && /compare\/\d/.test(paar) && z === paar, "langsam: Karte gewählt und gleich auf einen Link getippt, der Link öffnet sich" + (nie ? ", auch im Menü und wenn der Schritt nie ankommt" : ""), [vorher, wo, r, k, paar, z].join(" | "));
    }
    await p.zu();
  };
  const vorMitLuecke = async () => {   // Tablet: aus Chat und Menü heraus weiter, zurück, wieder vor, und noch während der Hub den alten Schritt überspringt, geht die Suche auf
    const p = await auf("wiki/players", { width: 820, height: 1180 }); await p.geh("wiki/memories"); await p.locator(".chatbtn").tap(); await warte(400); await p.locator("#menuBtn").tap(); await warte(400);
    await p.locator('#side a[href="#wiki/home"]').first().tap(); await p.steht("wiki/home"); await p.evaluate(() => { const x = document.querySelector("#hfhchat .x, #hfhchat [data-close], #hfhchat .pclose"); if (x) x.click(); }); await warte(500);
    for (let i = 0; i < 3 && (await p.wo() !== "wiki/memories" || await p.evaluate(() => (history.state.fenster || {}).k)); i++) { await p.zurueck(); await warte(300); } const start = await p.wo() + " " + await p.evaluate(() => history.state.hub);
    await p.evaluate(() => { const go = History.prototype.go; History.prototype.go = function (n) { setTimeout(() => go.call(this, n), 700); }; }); await p.goForward({ waitUntil: "commit" }).catch(() => {}); await warte(300); await p.locator("#searchBtn").tap(); await warte(1300);
    const da = await fenster(p), wo = await p.wo(), k = await p.evaluate(() => (history.state.fenster || {}).k || 0), r = await wege(p, ["zurueck"]);
    ok(da && wo === "wiki/home" && k === 1 && r === "wiki/home", "Tablet, langsam: Vor über einen alten Schritt, inzwischen Suche auf, Zurück schließt nur die Suche", [start, da, wo, k, r].join(" | ")); await p.zu();
  };
  const zweiFenster = async () => {   // eins ging von selbst auf, das zweite hat jemand angetippt: Zurück schließt sie einzeln
    const p = await auf("wiki/players"), w = p.app("wiki"); await p.geh("wiki/memories"); await w.evaluate(() => { const d = document.createElement("dialog"); d.id = "probe"; d.textContent = "Fenster"; document.body.append(d); d.showModal(); }); await warte(300);
    await p.locator("#menuBtn").tap(); await warte(500); const zwei = await probeOffen(p) && await fenster(p); await p.zurueck(); const eins = await probeOffen(p) && !(await fenster(p)); await p.zurueck(); const keins = !(await probeOffen(p)) && await p.wo() === "wiki/memories"; await p.zurueck();
    ok(zwei === "Menü" && eins && keins && await p.steht("wiki/players", 3000), "zwei Fenster offen: jedes Zurück schließt eins, dann kommt die Seite davor", [zwei, eins, keins, await p.wo()].join(" | ")); await p.zu();
  };
  const nurKlick = async () => {   // die Sprachausgabe (TalkBack) löst nur „click“ aus
    const p = await auf("wiki/players"); await p.geh("wiki/memories"); await p.evaluate(() => { for (const t of ["pointerup", "pointerdown", "keydown"]) addEventListener(t, e => e.stopImmediatePropagation(), true); });
    await p.locator("#menuBtn").tap(); await warte(500); const da = await fenster(p), r = await wege(p, ["zurueck", "zurueck"]); ok(da === "Menü" && r === "wiki/memories > wiki/players", "mit der Sprachausgabe geöffnet: Zurück schließt nur das Menü", da + " | " + r); await p.zu();
  };
  const peakKreuz = async () => {   // das ✕ in Peak geht selbst zurück: die Berührung davor zählt weiter
    const p = await auf("wiki/players"); await p.geh("peak/lineup"); const k = p.app("peak"); await k.waitForFunction(() => document.getElementById("pmodal") && document.querySelector("#view *"), null, { timeout: 10000 }); await warte(300);
    const inhalt = h => k.evaluate(h => { document.getElementById("pmodal").innerHTML = h; }, h); await p.tipp(); await inhalt("<div>Fenster</div>"); await warte(300); const auf1 = await k.evaluate(() => !!(history.state || {}).hfhWin); await inhalt(""); await warte(500);
    await p.evaluate(() => HFHCal.open("gl")); await warte(500); const s = await p.evaluate(() => (history.state.fenster || {}).k || 0), r = await wege(p, ["zurueck", "zurueck"]);
    ok(auf1 && s === 1 && r === "peak/lineup > wiki/players", "Fenster in Peak mit ✕ zu, danach öffnet sich der Kalender: Zurück schließt nur ihn", [auf1, s, r].join(" | ")); await p.zu();
  };
  const rahmenZurueck = async () => {   // Zurück, das nur im Rahmen liegt, danach geht ein Fenster von selbst auf: kein eigener Schritt (niemand hat getippt)
    const p = await auf("wiki/players"), w = p.app("wiki"); await w.locator("#tab-players [data-char]").first().tap(); await w.waitForFunction(() => /^#player-/.test(location.hash)); await warte(1200); await p.zurueck(); await p.steht("wiki/players"); const n = await p.evaluate(() => history.length);
    await w.evaluate(() => { const d = document.createElement("dialog"); d.textContent = "Fenster"; document.body.append(d); d.showModal(); }); await warte(400); const r = await p.evaluate(() => [history.length, !!(history.state || {}).fenster].join());
    ok(r === n + ",false", "nach „Zurück“ in der App geht ein Fenster von selbst auf: kein eigener Schritt", n + " | " + r); await p.zu();
    // Umgekehrt: ein Link führt in eine App, die erst laden muss, und ihr Fenster geht erst nach Sekunden von selbst auf: es zählt noch zum Tipp
    const q = await auf("me/pick"); await q.route(u => u.pathname === "/wiki/", async r => { await warte(1500); await r.continue(); }); await q.tipp(); await q.evaluate(() => { location.hash = "wiki/diamond-calculator"; });
    for (let i = 0; i < 80 && !(q.app("wiki") && await q.app("wiki").evaluate(() => [...document.querySelectorAll('[role="dialog"]')].some(e => e.getClientRects().length)).catch(() => 0)); i++) await warte(100);
    await warte(500); const s = await q.evaluate(() => (history.state.fenster || {}).k), r2 = await wege(q, ["zurueck"]), weg = await q.app("wiki").evaluate(() => ![...document.querySelectorAll('[role="dialog"]')].some(e => e.getClientRects().length)), r3 = await wege(q, ["zurueck"]);
    ok(s === 1 && r2 === "wiki/diamond-calculator" && weg && r3 === "me/pick", "langsam geladen, die Einführung im Rechner geht von selbst auf: Zurück schließt nur sie", [s, r2, weg, r3].join(" | ")); await q.zu();
    // Zum Rechner, noch beim Laden weiter und zurück: jetzt geht die Einführung ohne neuen Tipp auf, und „Vor“ muss noch gehen
    const t = await auf("me/pick"); let frei; const erst = new Promise(f => { frei = f; }); await t.route(u => u.pathname === "/wiki/", async r => { await erst; await r.continue(); }); await t.tipp(); await t.evaluate(() => { location.hash = "wiki/diamond-calculator"; }); await warte(300); await t.tipp(); await t.evaluate(() => { location.hash = "me/compare"; }); await warte(300);
    await t.goBack({ waitUntil: "commit" }).catch(() => {}); await warte(300); frei(); for (let i = 0; i < 80 && !(t.app("wiki") && await t.app("wiki").evaluate(() => [...document.querySelectorAll('[role="dialog"]')].some(e => e.getClientRects().length)).catch(() => 0)); i++) await warte(100);
    await warte(400); const s2 = await t.evaluate(() => !!(history.state || {}).fenster), v = await wege(t, ["vor"]); ok(!s2 && v.startsWith("me/compare"), "nach „Zurück“ geht die Einführung von selbst auf: kein eigener Schritt, „Vor“ geht noch", s2 + " | " + v); await t.zu();
  };

  // ---------- Dieselbe Stelle ----------
  const stelle = async () => {
    const p = await auf("wiki/players"), w = p.app("wiki"); await w.locator(".pcard3").first().waitFor(); await w.evaluate(() => scrollTo(0, 1600)); await warte(300);
    const y0 = await w.evaluate(() => scrollY), id = await w.evaluate(() => { const a = [...document.querySelectorAll("#tab-players [data-char]")].find(e => { const r = e.getBoundingClientRect(); return r.top > 150 && r.bottom < 700 && r.height; }); a.click(); return a.dataset.char; });
    await warte(900); const oben = await w.evaluate(() => scrollY), wo = await p.wo(); await p.zurueck(); await warte(500); const y1 = await w.evaluate(() => scrollY);
    ok(y0 > 1000 && oben === 0 && /player-\d+/.test(wo) && Math.abs(y1 - y0) < 40 && await p.wo() === "wiki/players", "Spielerliste, Spieler, zurück: dieselbe Stelle in der Liste", [id, y0, oben, wo, y1].join(" "));
    await p.geh("wiki/memories"); await warte(500); const neu = await w.evaluate(() => scrollY); await p.zurueck(); await warte(700); const y2 = await w.evaluate(() => scrollY);
    ok(neu === 0 && Math.abs(y2 - y0) < 40, "auch wenn man über das Menü des Hubs weiterging", [neu, y2].join(" "));
    // ein langsames Handy: bis die Liste wieder dran ist, vergeht mehr als eine halbe Sekunde
    await p.geh("wiki/memories"); await w.evaluate(() => addEventListener("popstate", () => { for (const t = Date.now(); Date.now() - t < 900;); }, true)); await p.evaluate(() => addEventListener("popstate", () => { for (const t = Date.now(); Date.now() - t < 900;); }));
    await p.zurueck(); let y3 = 0; for (let i = 0; i < 40 && Math.abs(y3 - y0) >= 40; i++) { await warte(200); y3 = await w.evaluate(() => scrollY); } ok(Math.abs(y3 - y0) < 40, "auch auf einem langsamen Handy", String(y3));
    await p.geh("wiki/memories"); await p.geh("wiki/players"); await warte(500); ok(await w.evaluate(() => scrollY) === 0, "neu geöffnet beginnt die Liste oben", String(await w.evaluate(() => scrollY))); await p.zu();
  };

  const videos = async () => {
    const p = await auf("wiki/players"); await p.geh("wiki/peak-videos"); const w = p.app("wiki"); await w.locator('[data-vf="o"]').first().waitFor(); await w.evaluate(() => { const s = document.querySelector('[data-vf="o"]'); s.value = [...s.options].map(o => o.value).filter(Boolean).pop(); s.dispatchEvent(new Event("change", { bubbles: true })); }); await warte(500);
    const adr = await p.wo(); await w.evaluate(() => scrollTo(0, 1200)); await warte(300); const y0 = await w.evaluate(() => scrollY); await p.geh("wiki/memories"); await p.zurueck(); await warte(700); const y1 = await w.evaluate(() => scrollY);
    ok(/\?o=/.test(adr) && y0 > 500 && Math.abs(y1 - y0) < 40 && await p.wo() === adr, "Videoliste mit Filter, weiter und zurück: derselbe Filter an derselben Stelle", [adr, y0, y1, await p.wo()].join(" | ")); await p.zurueck(); ok(await p.steht("wiki/players", 3000), "danach zurück zur Seite davor", await p.wo()); await p.zu();
  };

  // ---------- Runterziehen ----------
  const zieh = async (p, x0, y0, x1, y1) => { const t = (type, x, y) => p.cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] }); await t("touchStart", x0, y0); for (let i = 1; i <= 12; i++) { await t("touchMove", x0 + (x1 - x0) * i / 12, y0 + (y1 - y0) * i / 12); await warte(12); } await t("touchEnd"); };
  const laedt = p => {
    const zeit = async id => { try { return await p.app(id).evaluate(() => performance.timeOrigin); } catch (e) { return "lädt"; } };
    return async (id, tun) => { const a = await zeit(id); await tun(); await warte(700); for (let i = 0; i < 80 && await zeit(id) === "lädt"; i++) await warte(100); const z = await zeit(id) !== a; if (z) await p.steht((await p.wo()).replace("Übersicht ", "")); return z; };
  };
  const runter = async () => {
    const p = await auf("wiki/players"), neu = laedt(p);
    ok(!await neu("wiki", () => zieh(p, 200, 200, 200, 300)), "kurz ziehen: nichts"); ok(!await neu("wiki", () => zieh(p, 60, 200, 330, 260)), "quer wischen: nichts");
    ok(await neu("wiki", () => zieh(p, 200, 200, 205, 480)) && await p.wo() === "wiki/players", "oben weit nach unten ziehen: die Seite lädt neu und bleibt dieselbe", await p.wo());
    ok(await p.waitForFunction(() => { const r = document.getElementById("ziehen"); return r && !r.classList.contains("dreht") && r.getBoundingClientRect().bottom <= document.getElementById("top").getBoundingClientRect().bottom; }, null, { timeout: 15000 }).catch(() => 0), "danach ist das Zeichen wieder weg");
    await p.app("wiki").evaluate(() => scrollTo(0, 900)); await warte(200); ok(!await neu("wiki", () => zieh(p, 200, 200, 200, 480)), "mitten auf der Seite: normales Scrollen");
    await p.geh("wiki/memories"); await p.locator("#searchBtn").tap(); await warte(400); ok(!await neu("wiki", () => zieh(p, 200, 300, 200, 600)), "mit offener Suche: nichts"); await p.zurueck();
    await p.geh("wiki/diamond-calculator"); await warte(500); ok(!await neu("wiki", () => zieh(p, 200, 200, 200, 480)), "im Rechner: nichts, Eingaben bleiben");
    await p.geh("cc/lineup"); await warte(800); ok(!await neu("cc", () => zieh(p, 200, 300, 200, 640)), "im Simulator: nichts, das Ergebnis bleibt"); ok(!p.fehler.length, "keine Skriptfehler", p.fehler.join(" | ")); await p.zu();
  };
  const runter2 = async () => {
    const p = await auf("wiki/players"), neu = laedt(p); await p.geh("wiki/memories"); const n = await p.evaluate(() => history.length), z = await neu("wiki", () => zieh(p, 200, 200, 205, 480)), n1 = await p.evaluate(() => history.length); await p.zurueck();
    ok(z && n1 === n && await p.steht("wiki/players", 3000), "Neuladen ist kein Schritt: ein Zurück geht zur Seite davor", [z, n, n1, await p.wo()].join(" | ")); await p.geh("wiki/memories");
    ok(!await neu("wiki", () => zieh(p, 200, 20, 205, 420)), "an der Kopfleiste ziehen: nichts");
    await p.cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: 2 }); await warte(200); ok(!await neu("wiki", () => zieh(p, 200, 200, 205, 480)), "mit zwei Fingern vergrößert: Ziehen verschiebt den Ausschnitt"); await p.cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: 1 }); await warte(200);
    await p.geh("wiki/players"); const w = p.app("wiki"); await w.evaluate(() => { const i = [...document.querySelectorAll("input")].find(e => e.getClientRects().length && /^(search|text)$/.test(e.type)); i.value = "Bokuto"; i.dispatchEvent(new Event("input", { bubbles: true })); }); await warte(300);
    ok(!await neu("wiki", () => zieh(p, 200, 230, 205, 520)), "im Suchfeld steht etwas: nichts"); ok(!p.fehler.length, "keine Skriptfehler", p.fehler.join(" | ")); await p.zu();
  };
  const beitrag = async () => {   // Community mit nachgestelltem Server: angemeldet, ein Beitrag offen
    const P = { id: "abcdefgh", title: "Test", body: "", name: "Test", avatar: "", mode: "cc", kind: "help", heads: null, created: Date.now(), sugs: 0, comments: 0 }, me = { name: "Test" };
    const p = await auf("com/feed", true, { "/com/posts/abcdefgh": { post: P, me, sugs: [], comments: [] }, "/com/posts": { posts: [P], me }, "/com/inbox": { n: 0, items: [] }, "/acct/me": { user: { name: "Test" } } }), neu = laedt(p), c = p.app("com");
    ok(await neu("com", () => zieh(p, 200, 200, 205, 480)), "Community: auf der Liste lädt Runterziehen neu"); await c.locator('[data-open="abcdefgh"]').first().tap(); await c.locator("textarea").first().waitFor({ timeout: 8000 }); await c.evaluate(() => scrollTo(0, 0));
    ok(!await neu("com", () => zieh(p, 200, 150, 205, 480)), "im offenen Beitrag: nichts, er bleibt offen"); await c.locator("textarea").first().fill("halb fertig"); await c.evaluate(() => scrollTo(0, 0)); await warte(200);
    ok(!await neu("com", () => zieh(p, 200, 150, 205, 480)) && await c.locator("textarea").first().inputValue() === "halb fertig", "halb geschriebener Kommentar: er bleibt stehen"); await p.zu();
    // unter einem Video im Wiki: das Senden ist gescheitert, der Text steht wieder im Feld
    const q = await auf("wiki/videos", true, { "/com/comments": { comments: [] }, "/acct/me": { user: { name: "Test" } } }), w = q.app("wiki"), feld = w.locator(".hc-f textarea").first(); await q.route("**/api/com/comments", r => r.request().method() === "POST" ? r.fulfill({ status: 500, json: { error: "x" } }) : r.fallback());
    await feld.waitFor({ state: "attached", timeout: 15000 }); await feld.scrollIntoViewIfNeeded(); await feld.fill("nicht gesendet"); await w.locator(".hc-f .hc-btn").first().tap(); await warte(600); await w.evaluate(() => scrollTo(0, 0)); await warte(300);
    ok(!await laedt(q)("wiki", () => zieh(q, 200, 230, 205, 520)) && await feld.inputValue() === "nicht gesendet", "Kommentar nicht gesendet: er bleibt beim Runterziehen stehen"); await q.zu();
  };
  const pc = async () => { const p = await auf("wiki/players", false); await p.geh("wiki/memories"); const n = await p.evaluate(() => history.length); await p.evaluate(() => HFHWrong.open()); await p.mouse.click(5, 300); await warte(400); ok(await p.evaluate(() => !window.HFHHandy) && await p.evaluate(() => history.length) === n, "am PC bleibt alles, wie es war"); await p.zu(); };

  // Fenster zu und im selben Augenblick eine andere Seite gewählt: unser eigener Schritt ist noch unterwegs und führte danach auf die alte Seite zurück
  const wettlauf = async adr => {
    const p = await auf(adr); await p.evaluate(() => { const go = History.prototype.go; History.prototype.go = function (n) { __spaet ? setTimeout(() => go.call(this, n), __spaet) : go.call(this, n); const los = __neu, d = __in; __neu = null; if (los) d < 0 ? los() : setTimeout(los, d); }; window.__spaet = 0; window.__neu = null; });
    p.neu = (code, d = -1, spaet = 0) => p.evaluate(([code, d, spaet]) => { __in = d; __spaet = spaet; __neu = new Function(code); }, [code, d, spaet]);   // läuft d ms nach dem Schritt (-1 = sofort), spaet: so lange braucht der Schritt selbst
    const da = p.da; p.da = async h => await da(h) + await p.evaluate(() => __neu ? " (kein eigener Schritt)" : ""); return p;
  };
  const rennen = async () => {
    const p = await wettlauf("me/compare/5501-5902"), f = p.app("me"), r = [];
    for (const d of [-1, 0, 1]) {
      await f.waitForSelector('#pg-compare[data-ready="1"][data-pair="5501-5902"]'); await f.locator("[data-pick=b]").tap(); await f.waitForSelector("dialog.vs-dlg[open]"); await p.waitForFunction(() => (history.state || {}).fenster);
      await p.neu('location.hash = "me/compare/5304-5701"', d); await f.locator(".vs-dlg [data-close]").first().tap(); await warte(900); r.push(await p.da("me/compare/5304-5701"));
      await p.tipp(); await p.evaluate(() => { location.hash = "me/compare/5501-5902"; });
    }
    ok(r.every(x => x === "me/compare/5304-5701"), "Fenster zu und sofort weiter: die neue Seite bleibt, auch wenn das Aufräumen noch läuft", r.join(" | ")); await p.zu();
  };
  const APP = 'document.querySelector("#main iframe.on").contentWindow', RENNEN = [["wiki/players", 'location.hash = "wiki/banners"; location.hash = "wiki/memories"', "wiki/memories", "zwei Seiten kurz hintereinander, die zweite gilt"],
    ["wiki/players", 'setTimeout(() => { location.hash = "cc/lineup"; }, 300)', "cc/lineup", "der Schritt kommt erst nach zwei Sekunden an", "wiki/players", 2000], ["wiki/players", APP + '.location.hash = "player-5701"', "wiki/player-5701", "Karte in der Liste angetippt"],
    ["peak/lineup", APP + ".document.querySelector('.pk-bnav button[data-k=\"3\"]').click()", "peak/improve", "Reiter in Peak angetippt"], ["peak/meta", APP + ".document.querySelector('[data-mine]').click()", "peak/lineup", "Peak wechselt selbst die Seite"]];
  const sofort = async ([wo, code, hin, was, danach = wo, spaet = 0]) => {
    const p = await wettlauf(), karte = /player-/.test(hin), hoehe = () => p.app("wiki").evaluate(() => Math.round(scrollY));
    if (karte) { await p.geh(wo); await p.geh(hin); await p.app("wiki").waitForFunction(() => { scrollTo(0, 900); return scrollY === 900; }); await p.zurueck(); }   // die Seite war schon offen: trotzdem beginnt sie oben
    else await p.geh(wo); if (wo === "peak/meta") await p.app("peak").waitForSelector("[data-mine]", { state: "attached" });
    await p.tipp(); await p.neu(code, -1, spaet); await p.locator("#menuBtn").tap(); await p.waitForFunction(() => (history.state || {}).fenster); await p.touchscreen.tap(380, 500); const da = await p.da(hin); await warte(spaet ? 2300 : 500);
    const bleibt = await p.da(hin), y = karte ? await hoehe() : 0; await p.evaluate(() => { __spaet = 0; }); await p.zurueck(); const r = await p.da(danach);
    ok(da === hin && bleibt === hin && y < 60 && r === danach && !p.fehler.length, "Menü zu und sofort weiter: " + was + ", dann führt Zurück zur Seite davor", [da, bleibt, y, r, ...p.fehler].join(" | ")); await p.zu();
  };

  const L = [...Object.entries(WEGE).map(w => () => weg(w)), erstesWiki, umleitung, ...Object.entries(FENSTER).map(f => () => einFenster(f)), vonSelbst, ausDemMenue, imRahmen, stelle, runter, pc, vor, weiterMitFenster, karteWaehlen, ausDerApp, neuGeladen, tablet, videos, runter2, beitrag, ausDemPopup, ohneTipp, haengt, langsam, zweiFenster, nurKlick, peakKreuz, rahmenZurueck, vorMitLuecke, rennen, ...RENNEN.map(w => () => sofort(w))];
  const NUR = process.env.NUR, noch = []; let i = 0, bad = 0;
  const teil = async k => { const z = []; await HEFT.run(z, async () => { try { await L[k](); } catch (e) { ok(false, `Teil ${k} bricht ab`, e.message.slice(0, 300)); } }); return z; };
  const rot = z => z.filter(([c]) => !c), zeige = z => { bad += rot(z).length; for (const [c, t, mehr] of z) console.log((c ? "ok  " : "FEHLER ") + t + (c || !mehr ? "" : "\n       " + mehr)); };
  await Promise.all([0, 1, 2, 3].map(async () => { while (i < L.length) { const k = i++; if (NUR && !NUR.split(",").includes(String(k))) continue; const z = await teil(k); if (rot(z).length) noch.push([k, z]); else zeige(z); } }));
  for (const [k, z] of noch) {
    if (noch.length > 3) { zeige(z); continue; }
    await Promise.all(b.contexts().map(c => c.close())); const n = await teil(k); zeige(n);
    if (!rot(n).length) console.log(`     Teil ${k} erst beim zweiten Mal, allein. Vorher: ` + rot(z).map(([, t, mehr]) => t + (mehr ? ` [${mehr}]` : "")).join("; "));
  }
  await b.close(); server.close(); console.log(bad ? `\n${bad} Fehler` : "\nalles gut"); process.exit(bad ? 1 : 0);
})();
