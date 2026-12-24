/* Fenster „In meinen Kalender“ (hub/calendar.js) im echten Browser (23.12.2026).
   node tools/kalender/fenster-test.cjs [hub-root]   (braucht playwright, rund 40 s)

   - Knopf auf Banner und Events (Global und Japan), Kachel auf der Übersicht, Suche, #calendar, #calendar/jp und die Kurzadresse /calendar/
   - je Gerät und Kalender der richtige Weg: Google und Outlook nur am PC (die Handy-Apps nehmen keine Abos an), Apple nur auf Apple-Geräten,
     sonst ein Link zum Weitergeben; immer genau ein Hauptknopf
   - Kopieren und Teilen, Tastatur, Esc, Fokus zurück, sehr alte Browser
   - fünf Sprachen, 390×844 bis 2560×1440: nichts läuft aus dem Bild, am Handy alles mindestens 40 px hoch
   Es wird nichts bei Google, Outlook oder Apple geöffnet: geprüft wird nur die Adresse am Knopf, alles außer 127.0.0.1 ist gesperrt. */
"use strict";
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, "..", "..")), K = require(path.join(ROOT, "hub", "calendar.js")), { REG } = require("./build.cjs");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".ics": "text/calendar; charset=utf-8", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? "ok  " : "FEHLER ") + t); };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": TYPES[path.extname(f).toLowerCase()] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
});
const UA = {
  pc: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36",
  android: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36",
  iphone: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
  mac: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15"
};
UA.ipad = UA.mac; UA.ipadAlt = "Mozilla/5.0 (iPad; CPU OS 12_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/12.1.2 Mobile/15E148 Safari/604.1";
const FINGER = { ipad: 5, ipadAlt: 5, iphone: 5, android: 5 };   // das iPad meldet sich als Mac, nur die Fingerzahl verrät es
const ICS = { gl: "https://fly-high-hub.pages.dev/calendar/global.ics", jp: "https://fly-high-hub.pages.dev/calendar/jp.ics" }, KURZ = { gl: "https://fly-high-hub.pages.dev/calendar/", jp: "https://fly-high-hub.pages.dev/calendar/#jp" };

// ---------- Teil 1: Adressen und Wege, ohne Browser ----------
function kern() {
  for (const reg of ["gl", "jp"]) {
    const l = K.links(reg), cid = new URL(l.g).searchParams.get("cid"), o = new URL(l.o);
    ok(l.x === ICS[reg] && fs.existsSync(path.join(ROOT, "calendar", REG[reg].file)) && l.x.endsWith("/" + REG[reg].file), `${reg}: die Adresse zeigt auf die Datei, die build.cjs schreibt`);
    ok(l.g.startsWith("https://calendar.google.com/calendar/r?cid=") && cid === ICS[reg].replace("https:", "webcal:") && l.a === cid, `${reg}: Google und Apple bekommen dieselbe webcal-Adresse`);
    ok(o.origin + o.pathname === "https://outlook.live.com/calendar/0/addfromweb" && o.searchParams.get("url") === ICS[reg] && o.searchParams.get("name") === "Fly High Hub " + REG[reg].name, `${reg}: Outlook mit Adresse und Name`);
    ok(l.hub === KURZ[reg], `${reg}: kurzer Link zum Weitergeben`);
  }
  ok(fs.existsSync(path.join(ROOT, "calendar", "index.html")), "die Kurzadresse /calendar/ gibt es");
  const t = K.TX.en, weg = (ua, cal, share) => { const s = K.step(t, "gl", cal, { ...K.device(UA[ua], FINGER[ua] || 0), share }); return s.href ? "öffnet" : s.share ? "teilt" : s.copy === ICS.gl ? "Adresse" : s.copy === KURZ.gl ? "Link" : "?"; };
  const soll = { pc: "öffnet Link öffnet Adresse", mac: "öffnet öffnet öffnet Adresse", android: "Link Link Link Adresse", iphone: "Link öffnet Link Adresse", ipad: "Link öffnet Link Adresse", ipadAlt: "Link öffnet Link Adresse" };
  for (const [ua, s] of Object.entries(soll)) { const ist = ["g", "a", "o", "x"].map(c => weg(ua, c)).join(" "); ok(ist === s, `${ua}: Google, Apple, Outlook, andere App = ${ist}`); }
  ok(weg("android", "g", true) === "teilt" && weg("iphone", "a", true) === "öffnet" && weg("android", "x", true) === "Adresse", "kann das Handy teilen, geht der Link ins Teilen-Menü");
  const form = o => Object.entries(o).map(([k, v]) => k + ":" + (typeof v === "function" ? [].concat(v("X")).map(x => x && typeof x === "string" ? 1 : "leer").length : typeof v === "object" ? form(v) : v ? "t" : "leer")).join();
  ok(["de", "es", "fr", "pt"].every(l => form(K.TX[l]) === form(K.TX.en)) && !/leer/.test(form(K.TX.en)), "alle Texte in fünf Sprachen vollständig");
}

// ---------- Teil 2: im Browser ----------
const PC = { width: 1280, height: 720 }, HANDY = { width: 390, height: 844 }; let BASE = "";
async function start(b, ua, vp, adresse, lang = "en", vorher = () => {}) {
  const handy = vp.width < 600, c = await b.newContext({ viewport: vp, locale: "en-US", serviceWorkers: "block", isMobile: handy, hasTouch: handy, userAgent: UA[ua], permissions: ["clipboard-read", "clipboard-write"] });
  await c.route(u => u.hostname !== "127.0.0.1" && /^https?:/.test(u.protocol), r => r.abort());
  await c.addInitScript(l => { try { localStorage.setItem("hfh:lang", l); localStorage.setItem("hfhtools:lang", l); } catch (e) {} }, lang); await c.addInitScript(vorher);
  const p = await c.newPage(); p.errs = []; p.on("pageerror", e => p.errs.push(String(e.message || e)));
  await p.goto(BASE + adresse); return { p, c };
}
const bis = async (p, f, gut = Boolean, ms = 15000) => { let v; for (const t0 = Date.now(); ; ) { try { v = await f(); } catch (e) { v = undefined; } if (gut(v) || Date.now() - t0 > ms) return v; await p.waitForTimeout(120); } };
const box = p => p.locator("#cal"), haupt = p => p.locator("#cal .h-btn.main"), offen = p => p.evaluate(() => { const d = document.getElementById("cal"); return !!d && d.open; });
const app = p => p.frameLocator("main iframe.on"), knopf = p => app(p).locator("[data-cal]:visible"), wahl = p => p.evaluate(() => [...document.querySelectorAll("#cal input:checked")].map(i => i.value).join());
const nimm = (p, name) => p.locator("#cal").getByRole("radio", { name, exact: true }).check();
const zu = async p => { await p.keyboard.press("Escape"); return bis(p, async () => !(await offen(p))); };
const wo = p => p.evaluate(() => (location.hash + location.pathname).slice(1));
const passt = p => p.evaluate(() => {
  const d = document.getElementById("cal"), r = d.getBoundingClientRect(), m = d.querySelector(".h-btn.main").getBoundingClientRect(), all = [...d.querySelectorAll("*")].filter(e => e.checkVisibility() && e.getClientRects().length);
  return { drin: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight + 1, haupt: m.top > 0 && m.bottom <= innerHeight && m.left >= 0 && m.right <= innerWidth, eins: d.querySelectorAll(".h-btn.main").length,
    quer: [d, d.querySelector(".wb"), document.documentElement].some(e => e.scrollWidth > e.clientWidth), raus: all.filter(e => e.tagName !== "INPUT" && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline").map(e => e.tagName + "." + e.className),
    klein: all.filter(e => /^(BUTTON|A|LABEL|SUMMARY)$/.test(e.tagName) && e.getBoundingClientRect().height < 39.5).map(e => e.tagName + "." + e.className), winzig: all.filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12).map(e => e.tagName + "." + e.className) };
});

const maus = async b => {
  const { p, c } = await start(b, "pc", PC, "/index.html#wiki/banners"), t = K.TX.en;
  await knopf(p).waitFor(); ok(await knopf(p).count() === 1 && (await knopf(p).innerText()).includes(t.btn), "Seite Banner: ein Knopf „" + t.btn + "“"); await knopf(p).click(); await box(p).waitFor({ state: "visible" });
  ok(await wahl(p) === "gl,g" && (await box(p).innerText()).includes(t.lead), "das Fenster geht auf, Global und Google sind gewählt, der Satz sagt: aktualisiert sich von selbst");
  ok(await haupt(p).getAttribute("href") === K.links("gl").g && await haupt(p).getAttribute("target") === "_blank" && await haupt(p).getAttribute("rel") === "noopener", "PC: „Open Google Calendar“ öffnet Google in einem neuen Tab");
  ok(await p.evaluate(() => getComputedStyle(document.querySelector("#cal .wy label")).outlineStyle === "none"), "mit der Maus geöffnet: kein Tastatur-Rahmen um die erste Kachel");
  await nimm(p, "Japan"); ok(await haupt(p).getAttribute("href") === K.links("jp").g, "Japan gewählt: anderer Kalender"); await nimm(p, "Outlook"); ok(await haupt(p).getAttribute("href") === K.links("jp").o, "Outlook gewählt");
  await nimm(p, "Apple"); ok(await p.locator("#cal .ws").innerText().then(x => x.includes(t.apple) && x.includes(KURZ.jp)) && await haupt(p).innerText() === t.link, "Apple am Windows-PC: Link fürs iPhone statt eines Knopfs, der nichts tut");
  await nimm(p, t.other); await haupt(p).click(); ok(await bis(p, () => haupt(p).innerText(), v => v === t.copied) === t.copied && await p.evaluate(() => navigator.clipboard.readText()) === ICS.jp, "andere App: die Adresse der Datei wird kopiert");
  ok(await bis(p, () => haupt(p).innerText(), v => v === t.addr) === t.addr, "danach heißt der Knopf wieder „Copy address“");
  await p.evaluate(() => { Object.defineProperty(navigator, "clipboard", { value: undefined }); }); await nimm(p, "Global"); await haupt(p).click(); ok(await bis(p, () => haupt(p).innerText(), v => v === t.copied) === t.copied, "Kopieren klappt auch ohne navigator.clipboard");
  ok(await zu(p), "Esc schließt"); await app(p).locator("[data-breg=jp]").click(); await knopf(p).click(); await box(p).waitFor({ state: "visible" }); ok(await wahl(p) === "jp,x", "Banner in Japan: Japan ist vorgewählt, der Kalender von vorhin auch");
  await p.mouse.click(20, 300); ok(await bis(p, async () => !(await offen(p))), "Klick daneben schließt");
  await app(p).locator("[data-by]").selectOption({ index: 2 }); ok(await knopf(p).count() === 1, "älteres Jahr gewählt: der Knopf bleibt");
  // Seite Events, beide Ansichten
  await p.evaluate(() => { location.hash = "wiki/events"; }); await app(p).locator("#tab-events [data-cal]").waitFor(); await app(p).locator("[data-evreg=jp]").click(); await app(p).locator("[data-evview=list]").click(); ok(await knopf(p).count() === 1, "Seite Events, Liste: ein Knopf");
  await knopf(p).click(); await box(p).waitFor({ state: "visible" }); ok((await wahl(p)).startsWith("jp"), "Events in Japan: Japan ist vorgewählt"); await p.locator("#cal .wx").click(); ok(!(await offen(p)), "✕ schließt");
  // Übersicht und Suche
  await p.evaluate(() => { location.hash = "events"; }); const karte = p.locator("#area.on a[data-cal]"); await karte.waitFor(); ok(await karte.count() === 1 && (await karte.innerText()).includes(t.btn), "Übersicht „Events“: eine Kachel"); await karte.click(); await box(p).waitFor({ state: "visible" });
  ok(await wo(p) === "events/index.html" && (await wahl(p)).startsWith("gl"), "die Kachel öffnet das Fenster, die Übersicht bleibt dahinter"); await zu(p);
  await p.evaluate(() => window.HFHSearch.open("calendar")); const treffer = p.locator(".hfhs-list [role=option]", { hasText: t.btn }).first(); await treffer.waitFor(); await treffer.click(); await box(p).waitFor({ state: "visible" }); ok(true, "die Suche findet „calendar“ und öffnet das Fenster"); await zu(p);
  ok(!p.errs.length, "Ablauf mit der Maus ohne JavaScript-Fehler " + p.errs.slice(0, 2).join(" | ")); await c.close();
};

// Eigenes Menü (⚙️): die Kachel steht genau einmal da, egal welche Seiten jemand hierher geschoben oder ausgeblendet hat
const eigenes = async b => {
  const alle = ["wiki/videos", "me/jp-preview"], faelle = { "nur die zwei großen Seiten": { view: "custom", hide: alle }, "Seiten aus einem anderen Bereich dazu": { move: { "wiki/exercising-questions": "events", "cc/tierlist": "events" } },
    "eigene Reihenfolge": { order: { pages: { events: ["me/jp-preview", "wiki/codes", "wiki/events", "wiki/videos"] } } } };
  for (const [name, ui] of Object.entries(faelle)) {
    const { p, c } = await start(b, "pc", PC, "/index.html#events", "en", `localStorage.setItem("hfh:ui", ${JSON.stringify(JSON.stringify(ui))})`); await p.locator("#area.on h1").waitFor(); await p.waitForTimeout(300);
    ok(await p.locator("#area.on a[data-cal]").count() === 1 && !p.errs.length, `Übersicht „Events“, ${name}: genau eine Kachel (${await p.locator("#area.on a[data-cal]").count()}) ${p.errs.join(" ")}`); await c.close();
  }
};

const adressen = async b => {
  for (const [adresse, soll] of [["/index.html#calendar", "gl"], ["/index.html#calendar/jp", "jp"], ["/index.html#kalender/japan", "jp"], ["/calendar/", "gl"], ["/calendar/#jp", "jp"]]) {
    const { p, c } = await start(b, "pc", PC, adresse); await box(p).waitFor({ state: "visible" }); await knopf(p).waitFor();   // die Seite dahinter ist da
    ok((await wahl(p)).startsWith(soll) && /^wiki\/events\//.test(await bis(p, () => wo(p), v => /^wiki/.test(v))), `${adresse}: Fenster mit ${soll}, dahinter die Seite Events`);
    ok(await p.evaluate(() => document.getElementById("cal").contains(document.activeElement)), `${adresse}: der Fokus bleibt im Fenster, auch wenn die Seite dahinter fertig lädt`);
    if (soll === "jp" && adresse.startsWith("/index")) { await zu(p); await p.evaluate(() => { location.hash = "calendar"; }); await box(p).waitFor({ state: "visible" }); ok((await wahl(p)).startsWith("gl"), "die Adresse geht auch, wenn der Hub schon offen ist"); }
    ok(!p.errs.length, `${adresse} ohne JavaScript-Fehler ` + p.errs.slice(0, 2).join(" | ")); await c.close();
  }
  // Wiki allein geöffnet: der Link führt zum Hub
  const { p, c } = await start(b, "pc", PC, "/wiki/index.html#banners"), k = p.locator("[data-cal]:visible"); await k.waitFor(); await k.click(); await p.waitForURL(u => !u.pathname.startsWith("/wiki")); await box(p).waitFor({ state: "visible" }); ok(true, "Wiki ohne Hülle: der Knopf führt in den Hub und öffnet dort das Fenster"); await c.close();
};

const tastatur = async b => {
  const { p, c } = await start(b, "mac", PC, "/index.html#wiki/banners"), t = K.TX.en, da = () => p.evaluate(() => { const a = document.activeElement; return a.type === "radio" ? a.value : a.tagName === "SUMMARY" ? "mehr" : a.classList.contains("main") ? "haupt" : a.classList.contains("wx") ? "zu" : a.tagName; });
  await knopf(p).waitFor(); await knopf(p).focus(); await p.keyboard.press("Enter"); await box(p).waitFor({ state: "visible" });
  ok(await da() === "gl" && await p.evaluate(() => getComputedStyle(document.querySelector("#cal .wy label")).outlineStyle === "solid"), "Enter öffnet, der Rahmen zeigt, wo man ist"); ok(await wahl(p) === "gl,a" && await haupt(p).getAttribute("href") === K.links("gl").a && !(await haupt(p).getAttribute("target")), "Mac: Apple ist vorgewählt, webcal öffnet die Kalender-App");
  const weg = []; await p.keyboard.press("ArrowRight"); weg.push(await da()); await p.keyboard.press("Tab"); weg.push(await da()); await p.keyboard.press("ArrowDown"); weg.push(await da()); for (let i = 0; i < 2; i++) { await p.keyboard.press("Tab"); weg.push(await da()); }
  ok(weg.join() === "jp,a,o,mehr,haupt" && await wahl(p) === "jp,o" && await haupt(p).innerText() === t.open("Outlook"), "Pfeile wählen, Tab geht weiter bis zum Hauptknopf: " + weg.join(" → "));
  await p.keyboard.press("Shift+Tab"); await p.keyboard.press("Enter"); ok((await box(p).innerText()).includes(t.tips("X")[0]), "„Good to know“ klappt mit Enter auf"); await zu(p);
  ok(await bis(p, () => p.evaluate(() => { const f = document.querySelector("main iframe.on"); return document.activeElement === f && f.contentDocument.activeElement.hasAttribute("data-cal"); })), "nach Esc ist der Fokus wieder auf dem Knopf");
  await p.evaluate(() => { delete HTMLDialogElement.prototype.showModal; delete HTMLDialogElement.prototype.close; }); await knopf(p).click(); await box(p).waitFor({ state: "visible" }); await nimm(p, "Google"); ok(await haupt(p).getAttribute("href") === K.links("gl").g && await zu(p), "ohne <dialog> im Browser: geht auf, wählt, Esc schließt");
  ok(!p.errs.length, "Tastatur ohne JavaScript-Fehler " + p.errs.slice(0, 2).join(" | ")); await c.close();
};

const handy = async b => {
  const t = K.TX.en, teilen = () => { window.__geteilt = []; window.__kopiert = []; if (navigator.clipboard) navigator.clipboard.writeText = async x => { window.__kopiert.push(x); };   // die Zwischenablage teilen sich alle Fenster des Tests
    navigator.share = async d => { window.__geteilt.push(d.url); if (window.__nein) throw Object.assign(new Error("x"), { name: "AbortError" }); }; };
  let { p, c } = await start(b, "android", HANDY, "/index.html#wiki/events", "en", teilen); await knopf(p).waitFor(); ok(await bis(p, async () => (await knopf(p).boundingBox()).height) >= 39.5, "Handy: der Knopf auf der Seite ist mindestens 40 px hoch");   // die Seite zeichnet sich beim Laden noch einmal: dann ist der Knopf kurz weg und hat keine Maße
  await knopf(p).tap(); await box(p).waitFor({ state: "visible" });
  ok((await box(p).innerText()).includes(t.pc("Google Calendar")) && await haupt(p).innerText() === t.send, "Android mit Google: sagt, dass es einmal den PC braucht, und bietet „Send link“"); await haupt(p).tap();
  ok(await bis(p, () => p.evaluate(() => window.__geteilt.join())) === KURZ.gl, "der Link geht ins Teilen-Menü"); await p.evaluate(() => { window.__nein = 1; }); await haupt(p).tap(); await bis(p, () => p.evaluate(() => window.__geteilt.length === 2)); await p.waitForTimeout(200);
  ok(await p.evaluate(() => window.__geteilt.length === 2 && !window.__kopiert.length) && await haupt(p).innerText() === t.send, "Teilen abgebrochen: es passiert nichts weiter");
  await p.evaluate(() => { navigator.share = async () => { throw new Error("kaputt"); }; }); await haupt(p).tap(); ok(await bis(p, () => p.evaluate(() => window.__kopiert.join())) === KURZ.gl, "Teilen kaputt: der Link wird kopiert");
  // Beim Umschalten dürfen die Kacheln nicht unter dem Finger wegrutschen
  const y = () => p.evaluate(() => Math.round(document.querySelector("#cal .wy label").getBoundingClientRect().top)), y0 = await bis(p, y), ys = []; for (const n of ["Apple", t.other, "Google"]) { await nimm(p, n); ys.push(await y()); } ok(ys.every(v => v <= y0 + 1), `Kalender umschalten: die Kacheln rutschen nicht nach unten (${[y0, ...ys].join(", ")})`);
  await p.locator("#cal .wx").tap(); ok(await bis(p, async () => !(await offen(p))), "Handy: ✕ schließt"); ok(!p.errs.length, "Handy ohne JavaScript-Fehler " + p.errs.slice(0, 2).join(" | ")); await c.close();
  ({ p, c } = await start(b, "iphone", HANDY, "/index.html#calendar/jp", "en", teilen)); await box(p).waitFor({ state: "visible" }); ok(await wahl(p) === "jp,a" && await haupt(p).getAttribute("href") === K.links("jp").a && await haupt(p).innerText() === t.open("Apple Calendar"), "iPhone: ein Tipp öffnet die Kalender-App"); await c.close();
};

// Jede Sprache in der engsten und der weitesten Ansicht, alle Kalender, auch aufgeklappt
const sprachen = async (b, vp, lang, ua) => {
  const { p, c } = await start(b, ua, vp, "/index.html#wiki/banners", lang), t = K.TX[lang], was = `${lang} bei ${vp.width}×${vp.height}`; await knopf(p).waitFor(); await bis(p, () => knopf(p).innerText(), v => v && v.includes(t.btn));
  const s = await p.evaluate(() => { const f = document.querySelector("main iframe.on"), d = f.contentDocument, k = [...d.querySelectorAll("[data-cal]")].find(e => e.offsetParent), r = k.getBoundingClientRect(); return { quer: d.scrollingElement.scrollWidth - d.scrollingElement.clientWidth, drin: r.left >= 0 && r.right <= f.clientWidth, text: k.innerText, zeilen: Math.round(r.height) }; });
  ok(s.text.includes(t.btn) && s.quer <= 0 && s.drin && s.zeilen < 46, `${was}: der Knopf „${t.btn}“ steht in einer Zeile neben oder unter der Überschrift ${JSON.stringify(s)}`);
  await knopf(p).click(); await box(p).waitFor({ state: "visible" }); const mies = [], texte = [];
  for (const n of ["Google", "Apple", "Outlook", t.other]) { await nimm(p, n); const g = await bis(p, () => passt(p), v => v && v.drin && v.haupt, 4000); texte.push(await box(p).innerText()); if (!g.drin || !g.haupt || g.eins !== 1 || g.quer || g.raus.length || g.winzig.length || vp.width < 600 && g.klein.length) mies.push(n + JSON.stringify(g)); }
  await nimm(p, "Google"); await p.locator("#cal summary").click(); await p.waitForTimeout(150); const g = await passt(p), alles = await box(p).innerText(); if (!g.drin || !g.haupt || g.quer || g.raus.length || g.winzig.length) mies.push("aufgeklappt" + JSON.stringify(g));
  ok(!mies.length && [t.lead, t.reg, t.which, t.paste, t.addr].every(x => texte[3].includes(x)) && t.tips("Fly High Hub Global").every(x => alles.includes(x)), `${was}: Texte da, alles passt ${mies.join(" ")}`); await c.close();
};

(async () => {
  kern(); await new Promise(f => server.listen(0, "127.0.0.1", f)); BASE = `http://127.0.0.1:${server.address().port}`; const b = await chromium.launch();
  try {
    await Promise.all([maus(b), adressen(b), eigenes(b), tastatur(b), handy(b)]);
    await Promise.all([sprachen(b, HANDY, "de", "android"), sprachen(b, { width: 360, height: 640 }, "fr", "android"), sprachen(b, HANDY, "pt", "iphone")]);
    await Promise.all([sprachen(b, HANDY, "es", "android"), sprachen(b, { width: 1920, height: 1080 }, "en", "pc"), sprachen(b, { width: 2560, height: 1440 }, "de", "mac")]);
  } catch (e) { bad++; console.error(e); }
  await b.close(); server.close(); console.log(bad ? `\n${bad} Fehler` : "\nalles ok"); process.exit(bad ? 1 : 0);
})();
