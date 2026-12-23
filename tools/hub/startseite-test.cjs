/* Startseite im echten Browser (23.12.2026). node tools/hub/startseite-test.cjs [hub-root]   (braucht playwright, rund 25 s)
   Geprüft wird, was der Umbau verspricht:
   - am PC (1280 × 720) stehen „Was willst du tun?“ und alle neun Fragen ohne Scrollen da, dazu genau EIN gefüllter Hauptknopf
   - CC und Peak stehen gleich groß nebeneinander
   - die Seite ist kurz: Banner mit 30 Spielern zeigen nur ein paar Köpfe und „+ n weitere“, lange Event-Listen klappen auf Klick auf
   - nichts fehlt: Kategorien, Willkommensvideo, Client, App, Events, Banner, Neuigkeiten, Discord
   - Namen in „Jetzt“ und „Als Nächstes“ stehen ganz da (der Zusatz sagt, welche Karte es ist), Angepinntes ist eine Zeile
   - ein Auswahl-Banner (27 SP, eine davon frei wählbar) steht als Auswahl da und nicht als Rerun seiner ersten Karte; der Klick führt auf „Welche SP soll ich nehmen?“
   - nichts ist breiter als der Bildschirm (Handy, Tablet, PC), Text und Figur im Kopf liegen nicht übereinander, am Handy steht die App vor dem Client
   - fette Schrift: überall steht eine Schrift mit echten Fettschnitten vorn (auf Windows verschmierte sonst alles Fette) */
"use strict";
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, "..", ".."));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html";
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": TYPES[path.extname(f).toLowerCase()] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
});
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? "ok  " : "FEHLER ") + t); };

// Läuft im Rahmen des Wikis: alles, was geprüft wird, auf einmal gemessen
const messen = () => {
  const $ = s => document.querySelector("#tab-wiki " + s), $$ = s => [...document.querySelectorAll("#tab-wiki " + s)], vis = e => !!e && e.offsetParent !== null && e.getBoundingClientRect().height > 4;
  const W = document.documentElement.clientWidth, box = e => { const r = e.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top + scrollY), b: Math.round(r.bottom + scrollY), r: Math.round(r.right), w: Math.round(r.width), h: Math.round(r.height) }; };
  const tiles = $$(".wk-tile").filter(vis), by = re => tiles.find(t => re.test(t.getAttribute("href") || "")), first = s => { const e = $(s); return vis(e) ? box(e) : null; };
  const img = $(".wk-hero-img"), text = [...document.querySelectorAll("#tab-wiki .wk-hero-t h1, #tab-wiki .wk-hero-t p, #tab-wiki .wk-hero-n > *")].filter(vis).map(e => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); });
  return {
    auswahl: $$(".wk-on .wn-row").filter(e => /Supreme Select|Auswahlrekrutierung|supremo selecto|suprême sélectif|Recrutamento Supremo/.test(e.textContent)).map(e => ({ t: e.textContent.replace(/\s+/g, " ").trim(), b: e.querySelector("b").textContent, n: e.querySelectorAll("img").length, href: e.getAttribute("href"), tag: !!e.querySelector(".wn-tag"), oben: e.target === "_top", kurz: [...e.querySelectorAll("b, small")].some(x => x.scrollWidth > x.clientWidth + 1) }))[0] || null,
    namen: $$(".wk-week .wn-n b").length, kurz: $$(".wk-week .wn-n b, .wk-week .wn-n small").filter(e => vis(e) && e.scrollWidth > e.clientWidth + 1).map(e => e.textContent),
    h: document.documentElement.scrollHeight, W, ueber: document.documentElement.scrollWidth - W,
    raus: [...new Set($$(".wk-panel *, .wk-hero *").filter(e => { if (!vis(e) || getComputedStyle(e).position === "absolute") return false; const p = e.closest(".wk-panel, .wk-hero").getBoundingClientRect(), r = e.getBoundingClientRect(); return r.right > p.right + 1 || r.right > W + 1; }).map(e => e.className || e.tagName))].slice(0, 5),
    tiles: tiles.length, tief: Math.max(...tiles.map(t => t.getBoundingClientRect().bottom + scrollY)), main: $$(".h-btn.main").filter(vis).map(e => e.getAttribute("href")),
    cc: by(/cc\//) && box(by(/cc\//)), pk: by(/peak\//) && box(by(/peak\//)),
    kopf: vis(img) ? text.filter(r => r.width && r.right > img.getBoundingClientRect().left + 14 && r.left < img.getBoundingClientRect().right).length : 0,
    koepfe: Math.max(0, ...$$(".wk-ban .wk-bch").map(e => e.querySelectorAll("img").length)), mehr: $$(".wk-ban .wk-bch a[href='#banners']").length,
    teile: { "Club Contest": ".wk-homecc", Banner: ".wk-on", "Danach": ".wk-next", Willkommensvideo: ".ev-vid video", Downloads: ".wk-cl", "Events jetzt": ".hev", "Kommt bald": ".wk-up", Kategorien: ".wk-cats", "Spieler des Tages": ".wk-feat", "Neueste Spieler": ".wk-new", Neuigkeiten: ".wk-news", Discord: ".wk-dc" },
    fehlt: null, cats: $$(".wk-cat").length, app: first(".wk-cl a[href$='.apk']"), client: first(".wk-cl a[href$='.zip']")
  };
};
const fehlend = t => Object.entries(t).filter(([, s]) => { const e = document.querySelector("#tab-wiki " + s); return !e || !e.getBoundingClientRect().width; }).map(([n]) => n);

(async () => {
  await new Promise(done => server.listen(0, "127.0.0.1", done)); const BASE = `http://127.0.0.1:${server.address().port}`;
  const b = await chromium.launch();
  const open = async (w, h, handy, ls) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, isMobile: !!handy, hasTouch: !!handy, locale: "en-US", serviceWorkers: "block" });
    await c.clock.setFixedTime(new Date("2026-12-23T12:00:00Z"));   // fester Tag: an dem laufen ein Banner mit 27 Spielern und elf Events, sonst hinge der Test am Kalender
    const p = await c.newPage(); p.errs = []; p.on("pageerror", e => p.errs.push(String(e.message || e)));
    if (ls) await p.addInitScript(o => { for (const k in o) if (localStorage.getItem(k) === null) localStorage.setItem(k, o[k]); }, ls);
    await p.goto(BASE + "/index.html"); let f; for (let i = 0; i < 80 && !f; i++) { f = p.frames().find(x => x.url().includes("/wiki/")); await p.waitForTimeout(100); }
    await f.waitForSelector("#tab-wiki .wk-tile", { timeout: 20000 }); await f.waitForSelector("#tab-wiki .hev-r, #tab-wiki .hev a, #tab-wiki .hev button", { timeout: 20000 }).catch(() => 0); await f.evaluate(() => document.fonts.ready); await p.waitForTimeout(900);
    return { p, f, m: await f.evaluate(messen) };
  };

  const pc = async () => {
    const { p, f, m } = await open(1280, 720);
    ok(m.tiles === 9, `1280: neun Fragen da (${m.tiles})`);
    ok(m.tief + 90 <= 720, `1280: alle Fragen ohne Scrollen zu sehen, die letzte endet bei ${Math.round(m.tief + 90)} von 720 Pixeln`);   // + 90: Kopfleiste und Menü des Hubs
    ok(m.main.length === 1, `1280: genau ein gefüllter Hauptknopf (${m.main.join(", ") || "keiner"})`);
    ok(m.cc && m.pk && m.cc.w === m.pk.w && m.cc.y === m.pk.y && m.cc.h === m.pk.h, "1280: CC und Peak stehen gleich groß nebeneinander");
    ok(m.h <= 4600, `1280: Seite ist ${m.h} Pixel lang (vor dem Umbau 7.117)`);
    ok(m.koepfe <= 4 && m.mehr >= 1, `1280: höchstens vier Köpfe je Banner (${m.koepfe}), der Rest hinter „+ n weitere“`);
    ok(!(await f.evaluate(fehlend, m.teile)).length && m.cats === 8, "1280: nichts fehlt " + (await f.evaluate(fehlend, m.teile)).join(", "));
    ok(m.ueber <= 0 && !m.raus.length, "1280: nichts ragt aus seinem Kasten " + m.raus.join(", "));
    ok(!m.kopf, "1280: Text und Figur im Kopf liegen nicht übereinander");
    ok(m.namen > 5 && !m.kurz.length, `1280: alle ${m.namen} Namen bei den Bannern stehen ganz da ${m.kurz.join(", ")}`);
    const a = m.auswahl; ok(a && /27 SPs/.test(a.t) && !/HINATA|KENMA/i.test(a.t) && !a.tag && a.n >= 3 && a.n <= 5 && a.href === "/#me/pick" && a.oben && !a.kurz, `1280: das Auswahl-Banner steht als Auswahl da (${a ? `${a.t}, ${a.n} Köpfe → ${a.href}` : "fehlt"})`);
    const such = await p.evaluate(() => { const l = document.getElementById("searchLbl"); return { da: l.offsetParent !== null, w: l.clientWidth, voll: l.scrollWidth <= l.clientWidth + 1 }; });
    ok(!such.da || such.voll || such.w >= 60, `1280: das Suchfeld oben ist lesbar (${such.da ? such.w + " Pixel Text" : "nur Lupe"})`);
    // Lange Event-Liste: erst fünf je Server, auf Klick alle
    const zeilen = () => f.evaluate(() => { const l = document.querySelector("#tab-wiki [data-hevall]:not(.ph)").closest(".hev-c, .hev-col, div"); return [...l.querySelectorAll(".hev-r, .hev-i, [data-hev]")].filter(e => e.offsetParent !== null).length; });
    const alle = f.locator("#tab-wiki [data-hevall]:not(.ph)").first();   // .ph = Knopf nur am Handy
    { const v = await zeilen(); await alle.click(); await p.waitForTimeout(250); const n = await zeilen(); ok(n > v, `1280: „Alle anzeigen“ klappt die Events auf (${v} → ${n})`);
      await alle.click(); await p.waitForTimeout(250); ok(await zeilen() === v, "1280: und wieder zu"); }
    ok(!p.errs.length, "1280: keine JavaScript-Fehler " + p.errs.slice(0, 2).join(" | ")); await p.context().close();
  };
  // Breites Fenster nachträglich schmal gezogen: die dritte Spalte darf nicht zusammengequetscht stehen bleiben
  const schmaler = async () => { const { p, f } = await open(1920, 1080); await p.setViewportSize({ width: 1000, height: 800 }); await p.waitForTimeout(500); const m = await f.evaluate(messen), w = await f.evaluate(() => document.querySelector("#tab-wiki .wk-news").clientWidth);
    ok(w > 400 && m.ueber <= 0 && !m.raus.length, `1920 → 1000: Neuigkeiten bleiben lesbar (${w} Pixel breit) ${m.raus.join(", ")}`); await p.context().close(); };
  // Angepinntes steht zwischen Kopf und Fragen: eine Zeile, die Fragen bleiben auf dem ersten Bildschirm; beim Bearbeiten alles auf einmal
  const pins = async () => { const PINS = [["cc/lineup", "page", "CC simulator"], ["wiki/player-5703", "art", "KIYOOMI SAKUSA (Winter Break)"], ["me/save", "page", "What to save for?"], ["peak/meta", "page", "Peak meta"], ["wiki/player-5701", "art", "KORAI HOSHIUMI (Winter Sports)"], ["wiki/codes", "page", "Codes"]];
    const ls = { "hfh:pins": JSON.stringify(PINS.map(([h, k, t], i) => ({ id: (k === "page" ? "page:" : "art:") + h, h, k, t, d: i + 1 }))) };
    for (const [w, h, handy, max] of [[1280, 720, false, 64], [390, 844, true, 100]]) { const { p, f, m } = await open(w, h, handy, ls); await f.waitForSelector(".hub-pinned .hp-it", { timeout: 8000 }).catch(() => 0); const n = await f.evaluate(messen);
      const z = () => f.evaluate(() => { const e = document.querySelector(".hub-pinned"), g = e.querySelector(".hp-grid"); return { h: Math.round(e.getBoundingClientRect().height), n: e.querySelectorAll(".hp-it").length, scroll: g.scrollWidth > g.clientWidth + 1 }; }), a = await z();
      ok(a.n === 6 && a.h <= max, `${w}: sechs angepinnte Seiten brauchen eine Zeile (${a.h} Pixel)`);
      if (!handy) ok(n.tief + 90 <= 720, `${w}: auch damit sind alle neun Fragen ohne Scrollen zu sehen (${Math.round(n.tief + 90)} von 720)`);
      if (!handy) { const viele = await open(w, h, handy, { "hfh:pins": JSON.stringify(Array.from({ length: 11 }, (_, i) => ({ id: "art:p" + i, h: "wiki/player-5703", k: "art", t: PINS[i % 6][2], d: i + 1 }))) }), g = await viele.f.waitForSelector(".hub-pinned .hp-grid"), b = await g.boundingBox();
        await viele.p.mouse.move(b.x + 200, b.y + 20); await viele.p.mouse.wheel(0, 300); await viele.p.waitForTimeout(250);
        ok(await g.evaluate(e => e.scrollLeft > 0), `${w}: elf Pins, das Mausrad schiebt die Zeile weiter`); await viele.p.context().close(); }
      await f.click(".hub-pinned [data-pinedit]"); await p.waitForTimeout(200); const e = await z(); ok(e.n === 6 && !e.scroll && await f.locator(".hub-pinned [data-pinrm]").count() === 6, `${w}: beim Bearbeiten stehen alle sechs mit Pfeilen und ✕ da`);
      await f.click(".hub-pinned [data-pinedit]"); await p.waitForTimeout(200); ok((await z()).h === a.h, `${w}: danach wieder eine Zeile`); ok(n.ueber <= 0, `${w}: Angepinntes macht die Seite nicht breiter`); await p.context().close(); } };
  const klein = async () => { for (const [w, h] of [[390, 844], [360, 740]]) {
    const { p, m } = await open(w, h, true);
    ok(m.ueber <= 0 && !m.raus.length, `${w}: nichts ist breiter als das Handy ${m.raus.join(", ")}`); ok(m.tiles === 9 && m.main.length === 1, `${w}: neun Fragen, ein Hauptknopf`);
    ok(m.app && m.client && m.app.y < m.client.y, `${w}: die App steht vor dem Client`); ok(!m.kopf, `${w}: Text und Figur im Kopf liegen nicht übereinander`);
    ok(!p.errs.length, `${w}: keine JavaScript-Fehler ${p.errs.slice(0, 2).join(" | ")}`); await p.context().close(); } };
  const mittel = async () => { for (const [w, h, handy] of [[768, 1024, true], [1024, 768], [1920, 1080]]) {
    const { p, f, m } = await open(w, h, handy); ok(m.ueber <= 0 && !m.raus.length, `${w}: nichts ragt aus seinem Kasten ${m.raus.join(", ")}`); ok(!m.kopf, `${w}: Text und Figur im Kopf liegen nicht übereinander`);
    if (w === 1920) ok(!(await f.evaluate(fehlend, m.teile)).length, "1920: nichts fehlt"); await p.context().close(); } };
  const sprachen = async () => { for (const l of ["de", "es", "fr", "pt"]) {
    const { p, m } = await open(390, 844, true, { "hfh:lang": l === "de" ? "de" : "en", "hfhtools:lang": l }); ok(m.ueber <= 0 && !m.raus.length && !m.kopf && m.tiles === 9, `${l}: passt auf das Handy ${m.raus.join(", ")}`);
    ok(m.auswahl && /27 SP/.test(m.auswahl.t) && !m.auswahl.tag && !m.auswahl.kurz, `${l}: Auswahl-Banner „${m.auswahl ? m.auswahl.t : "fehlt"}“ steht ganz da`); await p.context().close(); } };
  // „Franklin Gothic Medium“ gibt es auf Windows nur in einer Stärke: steht sie vorn, verdickt der Browser alles Fette selbst
  const schrift = async () => { const p = await (await b.newContext({ viewport: { width: 1280, height: 720 }, locale: "en-US", serviceWorkers: "block" })).newPage();
    for (const [hash, app] of [["wiki/players", "wiki"], ["cc/lineup", "cc"], ["peak/lineup", "peak"], ["scan/scan", "scan"]]) {
      await p.goto(`${BASE}/index.html#${hash}`); let r = null;
      for (let i = 0; i < 60 && !r; i++) { const f = p.frames().find(x => x.url().includes(`/${app}/`)); try { r = f && await f.evaluate(() => { const s = getComputedStyle(document.documentElement); const v = ["--f-display", "--f-body", "--f"].map(n => s.getPropertyValue(n).trim()).filter(Boolean);
          return document.querySelector("link[href*='theme.css']") && s.getPropertyValue("--h-f-ui").trim() && document.body ? v.concat(getComputedStyle(document.body).fontFamily) : null; }); } catch (e) {} if (!r) await p.waitForTimeout(150); }
      ok(r && r.length && r.every(x => !/^["']?Franklin Gothic/i.test(x)), `${hash}: Schrift mit echten Fettschnitten steht vorn (${r ? r[0].slice(0, 40) : "nicht geladen"})`); }
    await p.context().close(); };

  await Promise.all([pc(), pins(), schmaler(), klein(), mittel(), sprachen(), schrift()]);
  await b.close(); server.close(); console.log(bad ? `\n${bad} Fehler` : "\nAlles ok"); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
