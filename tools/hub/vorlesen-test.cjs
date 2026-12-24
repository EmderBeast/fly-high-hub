/* Kommt ein Screenreader durch den Hub? (24.12.2026) node tools/hub/vorlesen-test.cjs [hub-root]   (braucht playwright, rund 40 s)
   Geprüft wird auf Handy (Englisch) und PC (Deutsch):
   - die Hülle nennt auf jeder Seite genau eine Hauptüberschrift, und zwar den Namen der Seite; auch ohne JavaScript steht eine da (Suchmaschinen)
   - jede Seite im Rahmen hat genau eine Hauptüberschrift
   - jedes Feld, jeder Knopf und jeder Link hat einen Namen, auch im Chat und im Anmeldeknopf. Ein Platzhalter zählt nicht: er ist weg, sobald etwas im Feld steht
   - steht auf einem Knopf der Hülle ein Wort, kommt es auch in seinem Namen vor (sonst findet ihn die Sprachsteuerung nicht)
   - die Namen der Hülle sind in der gewählten Sprache
   - beim Wechsel zu einem Artikel nennen Titel, Überschrift und Pfad nie eine andere Seite, auch bei langsamem Netz */
"use strict";
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, "..", ".."));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
let bremse = 0;   // Millisekunden, die jede Datei des Wikis braucht
const server = http.createServer(async (q, r) => {
  if (bremse && /^\/wiki\/lib\//.test(q.url)) await new Promise(x => setTimeout(x, bremse));
  let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html";
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": TYPES[path.extname(f).toLowerCase()] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
});
// [Adresse, etwas, das erst auf der fertigen Seite steht (im Rahmen; null: Übersicht der Hülle)]
const SEITEN = [["wiki/home", ".sta-gross"], ["cc-home", null], ["more", null], ["wiki/team-builder", ".court2"], ["wiki/players", ".pcard3"], ["wiki/player-5104", "[data-wslv]"], ["wiki/memories", ".mcard, .pcard3, .wk-mem, .fsearch"], ["wiki/banners", "[data-by]"],
  ["wiki/events", "[data-evk]"], ["wiki/tier-list", "#tab-tierlist h3"], ["wiki/diamond-calculator", "#srcBody tr"], ["wiki/gacha-calculator", "#gInfo tr"], ["wiki/exercising-questions", "#rows tr"], ["wiki/exercising-cards", "#kSim tr"],
  ["cc/lineup", "#court"], ["peak/lineup", ".bslot"], ["scan/team", "#file"], ["scan/account", "h1"], ["pot/perfect", "h1"], ["reso/cc", "h1"], ["me/for-you", "h1"], ["me/save", "h1"], ["com/feed", "h1"]];
let rot = 0; const ok = (gut, was, mehr) => { if (!gut) rot++; console.log((gut ? "ok     " : "FEHLER ") + was + (gut || !mehr ? "" : ": " + mehr)); };

// Läuft im Browser: Hauptüberschriften und Bedienelemente ohne Namen (nur, was gerade da ist, also ohne Ausgeblendetes)
const lies = () => {
  const weg = e => !!e.closest("[inert],[aria-hidden=true]") || !e.getClientRects().length || getComputedStyle(e).visibility === "hidden";
  const text = e => [...e.childNodes].map(n => n.nodeType === 3 ? n.data : n.nodeType !== 1 || n.getAttribute("aria-hidden") === "true" || n.hidden || getComputedStyle(n).display === "none" ? "" : /^(SELECT|TEXTAREA|SCRIPT|STYLE)$/.test(n.tagName) ? "" : n.getAttribute("aria-label") || n.alt || text(n)).join(" ");
  const eins = s => String(s || "").replace(/[^\p{L}\p{N}]+/gu, " ").trim().toLowerCase();
  const name = e => { const by = e.getAttribute("aria-labelledby"); if (by) return by.split(/\s+/).map(i => (document.getElementById(i) || {}).textContent || "").join(" ");
    return e.getAttribute("aria-label") || (e.labels && e.labels.length ? [...e.labels].map(text).join(" ") : "") || (/^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName) ? "" : text(e).trim()) || e.title || ""; };
  const ohne = [], anders = [];
  for (const e of document.querySelectorAll("a[href],button,input:not([type=hidden]),select,textarea,[role=button],[role=switch],[role=dialog]")) {
    if (weg(e)) continue; const n = name(e).trim(), kurz = e.outerHTML.slice(0, 110).replace(/\s+/g, " ");
    if (!n) ohne.push(kurz); else if (e.hasAttribute("aria-label") && !/^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName) && e.getAttribute("role") !== "dialog" && !eins(n).includes(eins(text(e)))) anders.push(`„${text(e).trim()}“ heißt „${n}“`);
  }
  return { h1: [...document.querySelectorAll("h1")].filter(e => !weg(e)).map(e => text(e).replace(/\s+/g, " ").replace(/📌/g, "").trim()), ohne, anders, titel: document.title };
};

(async () => {
  await new Promise(done => server.listen(0, "127.0.0.1", done)); const BASE = `http://127.0.0.1:${server.address().port}`;
  const b = await chromium.launch();
  const auf = async (vp, lang, extra) => { const c = await b.newContext({ viewport: vp, serviceWorkers: "block", ...extra }); await c.addInitScript(l => { try { localStorage.setItem("hfh:lang", l); localStorage.setItem("hfhtools:lang", l); } catch (e) {} }, lang);
    const p = await c.newPage(); p.errs = []; p.on("pageerror", e => p.errs.push(String(e.message || e))); return p; };

  { const p = await auf({ width: 390, height: 844 }, "en", { javaScriptEnabled: false }); await p.goto(BASE + "/");
    const h = await p.locator("h1").allTextContents(); ok(h.length === 1 && /Haikyu/.test(h[0]) && /Fly High/.test(h[0]), "ohne JavaScript steht eine Hauptüberschrift da", JSON.stringify(h));
    const deutsch = await p.evaluate(() => 0).catch(() => 0) || (await p.locator("nav, aside, button").evaluateAll(l => l.map(e => (e.getAttribute("aria-label") || "") + " " + e.textContent)).catch(() => [])).join(" ");
    ok(!/Suchen|Neu laden|Bereiche|Menü/.test(deutsch), "die festen Texte der Hülle sind Englisch wie die Seite", deutsch.match(/Suchen|Neu laden|Bereiche|Menü/g) + ""); await p.context().close(); }

  for (const [vp, lang, extra] of [[{ width: 390, height: 844 }, "en", { isMobile: true, hasTouch: true }], [{ width: 1400, height: 900 }, "de", {}]]) {
    const wo = `${vp.width} px, ${lang}`, p = await auf(vp, lang, extra), rahmen = { ohne: new Set(), h1: [] }, huelle = { ohne: new Set(), anders: new Set(), h1: [] };
    for (const [h, sel] of SEITEN) {
      if (p.url() === "about:blank") await p.goto(`${BASE}/#${h}`); else await p.evaluate(x => { location.hash = x; }, h);
      const app = h === "cc/potential-guide" ? "pot" : h.split("/")[0], f = () => p.frames().find(x => x.url().startsWith(`${BASE}/${app}/`));
      if (sel) for (let i = 0; i < 200; i++) { if (f() && await f().locator(sel).locator('visible=true').count().catch(() => 0) || (sel === "#file" && f())) break; await p.waitForTimeout(100); }
      // Titel, Pfad und Überschrift zieht die Hülle nach: warten, bis alle dieselbe Seite nennen
      const ziel = () => p.evaluate(x => { const h = document.getElementById("pgH1") || {}; return { curArea: !!document.querySelector("#area.on"), t: document.title.replace(/ [–-] Fly High Hub.*$/, ""), h: h.hidden ? null : h.textContent }; }, h).catch(() => ({}));
      for (let i = 0; i < 40; i++) { const z = await ziel(); if (sel ? z.h && (h === "wiki/home" ? /Fly High Hub/.test(z.h) : z.h === z.t && z.t) : z.curArea) break; await p.waitForTimeout(100); } await p.waitForTimeout(300);
      const s = await p.evaluate(lies); s.ohne.forEach(x => huelle.ohne.add(x)); s.anders.forEach(x => huelle.anders.add(x));
      const titel = s.titel.replace(/ [–-] Fly High Hub.*$/, ""), passt = s.h1.length === 1 && (h === "wiki/home" ? /Fly High Hub/.test(s.h1[0]) : s.h1[0].includes(titel));
      if (!passt) huelle.h1.push(`${h}: ${JSON.stringify(s.h1)} statt „${titel}“`);
      if (!sel) continue; const r = await f().evaluate(lies);
      if (r.h1.length !== 1) rahmen.h1.push(`${h}: ${JSON.stringify(r.h1)}`); r.ohne.forEach(x => rahmen.ohne.add(`${h}: ${x}`));
    }
    ok(!huelle.h1.length, `Hülle (${wo}): genau eine Hauptüberschrift je Seite, der Name der Seite`, huelle.h1.slice(0, 5).join(" | "));
    ok(!huelle.ohne.size, `Hülle (${wo}): alles hat einen Namen`, [...huelle.ohne].join(" | ")); ok(!huelle.anders.size, `Hülle (${wo}): der Name enthält, was auf dem Knopf steht`, [...huelle.anders].join(" | "));
    ok(!rahmen.h1.length, `Seiten (${wo}): genau eine Hauptüberschrift`, rahmen.h1.join(" | ")); ok(!rahmen.ohne.size, `Seiten (${wo}): alles hat einen Namen (${rahmen.ohne.size} ohne)`, [...rahmen.ohne].slice(0, 25).join(" | "));
    const marken = await p.evaluate(() => ["bar", "bottom", "side"].map(i => document.getElementById(i).getAttribute("aria-label"))); ok(marken.every(x => (lang === "de" ? /^(Bereiche|Menü)$/ : /^(Sections|Menu)$/).test(x)), `Hülle (${wo}): Menüs heißen in der gewählten Sprache`, marken.join(", "));
    const pfad = await p.evaluate(() => { const e = document.getElementById("crumbs"); return e.getAttribute("role") || e.tagName; }); ok(/navigation|NAV/.test(pfad), `Hülle (${wo}): der Pfad oben ist als Navigation ausgezeichnet`, pfad);
    // Chat offen: Textfeld und Bild-Auswahl. Anmeldeknopf: er steht von Anfang an im Dokument, ist aber erst mit dem Konto-Dienst zu sehen
    await p.locator("#top .chatbtn").click(); await p.locator("#hfhchat.open").waitFor(); const chat = await p.evaluate(() => [...document.querySelectorAll("#hfhchat textarea, #hfhchat input, #acctBtn")].filter(e => !(e.getAttribute("aria-label") || "").trim() && !e.textContent.trim()).map(e => e.outerHTML.slice(0, 90)));
    ok(!chat.length, `Chat und Anmeldeknopf (${wo}) haben Namen`, chat.join(" | ")); ok(!p.errs.length, `keine Skriptfehler (${wo})`, p.errs.join(" | ")); await p.context().close();
  }
  // Artikel direkt bei langsamem Netz öffnen, dann zum nächsten: gesammelt wird alles, was unterwegs als Titel, Überschrift oder Pfad dasteht
  { const p = await auf({ width: 1280, height: 800 }, "en"); await p.addInitScript(() => { if (window !== top) return; window.__namen = []; setInterval(() => { const h = document.getElementById("pgH1"), c = document.querySelector("#crumbs .cur");
      for (const x of [document.title.replace(/ – Fly High Hub.*/, ""), h && h.textContent, c && c.textContent]) if (x && !__namen.includes(x)) __namen.push(x); }, 5); });
    const steht = n => p.waitForFunction(n => document.title.startsWith(n) && document.getElementById("pgH1").textContent === n && document.querySelector("#crumbs .cur").textContent === n, n, { timeout: 30000 }).then(() => true, () => false), namen = () => p.evaluate(() => { const x = __namen; __namen = []; return x; });
    const erlaubt = (l, ...n) => l.filter(x => !n.includes(x) && !/^(Players|…|Fly High Hub.*)$/.test(x)), A = "KENJI FUTAKUCHI (After-School)", B = "AKIRA KUNIMI (Sports Festival)";
    bremse = 400; await p.goto(BASE + "/#wiki/player-5104"); const eins = await steht(A), falsch1 = erlaubt(await namen(), A); bremse = 0;
    await p.evaluate(() => { location.hash = "#wiki/player-5401"; }); const zwei = await steht(B), falsch2 = erlaubt(await namen(), A, B);
    await p.evaluate(() => { location.hash = "#wiki/players"; }); await steht("Players"); await namen(); await p.goBack(); const drei = await steht(B), falsch3 = erlaubt(await namen(), B);
    ok(eins && zwei && drei && ![...falsch1, ...falsch2, ...falsch3].length, "Artikel: Titel, Überschrift und Pfad nennen nie eine andere Seite", [eins, zwei, drei, ...falsch1, ...falsch2, ...falsch3].join(" | ")); await p.context().close(); }
  await b.close(); server.close(); console.log(rot ? `${rot} Prüfung(en) rot` : "alles ok"); process.exit(rot ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
