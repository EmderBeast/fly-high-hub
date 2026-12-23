/* Seitenkopf und Kopfleiste des Hubs im echten Browser (23.12.2026). node tools/hub/seitenkopf-test.cjs [hub-root]   (braucht playwright, rund 30 s)
   Geprüft wird, was der gemeinsame Kopf verspricht:
   - jede Seite zeigt oben genau ihren Namen, CC und Peak gleich aufgebaut
   - „So geht's“ steht im Seitenkopf, die Kurzhilfe ist zu, öffnet auf Klick und schließt mit Esc
   - der Seitenname in der Kopfleiste ist bei 1280 px auf keiner dieser Seiten abgeschnitten, bei 1920 px haben die Knöpfe ihre Beschriftung
   - die Aufstellung beginnt weit oben (vor dem Umbau erst bei 600 von 720 Pixeln)
   - Übersichtsseiten haben genau eine Hauptkachel, nichts ist breiter als ein Handy */
"use strict";
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), assert = require("node:assert/strict");
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, "..", ".."));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html";
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": TYPES[path.extname(f).toLowerCase()] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
});
// [Adresse, Name im Seitenkopf (null: die Seite trägt ihren Namen selbst, z. B. ein Artikel)]
const SEITEN = [["cc/lineup", "CC simulator"], ["peak/lineup", "Peak simulator"], ["cc/tierlist", "CC tier list"], ["peak/meta", "Peak meta"], ["wiki/players", "Players"], ["wiki/tier-list", "Tier List"],
  ["wiki/diamond-calculator", "Diamond calculator"], ["wiki/player-5704", null], ["me/save", "What to save for?"], ["cc/potentials", "Potentials Club Contest"], ["peak/potentials", "Potentials Peak Challenge"], ["com/feed", "Community"]];
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? "ok  " : "FEHLER ") + t); };

(async () => {
  await new Promise(done => server.listen(0, "127.0.0.1", done)); const BASE = `http://127.0.0.1:${server.address().port}`;
  const b = await chromium.launch();
  const open = async (hash, vp, extra) => {
    const c = await b.newContext({ viewport: vp, locale: "en-US", serviceWorkers: "block", ...extra }); const p = await c.newPage(); p.errs = [];
    p.on("pageerror", e => p.errs.push(String(e.message || e)));
    await p.goto(`${BASE}/index.html#${hash}`); return p;
  };
  const go = (p, hash) => p.evaluate(h => { location.hash = h; }, hash);
  const app = (p, hash) => p.frames().find(f => f.url().includes(`/${/potentials/.test(hash) ? "pot" : hash.split("/")[0]}/`));
  // Wartet, bis der Seitenkopf den erwarteten Namen zeigt, und gibt ihn zurück
  const kopf = async (p, hash, name) => { let t = ""; for (let i = 0; i < 80; i++) { const f = app(p, hash);
    t = f ? await f.evaluate(() => { const vis = e => e && e.offsetParent !== null && e.getBoundingClientRect().height > 4; const h = [...document.querySelectorAll(".hub-pt > h1, .hero > h1:first-child")].find(vis); return h ? h.textContent.replace(/\s+/g, " ").trim() : ""; }).catch(() => "") : "";
    if (name === null ? f : t === name) break; await p.waitForTimeout(150); } return t; };
  const leiste = p => p.evaluate(() => { const cr = document.getElementById("crumbs"), top = document.getElementById("top");
    return { ab: [cr, ...cr.querySelectorAll(".cur")].some(e => e.scrollWidth > e.getBoundingClientRect().width + 1), ueber: top.scrollWidth > top.clientWidth + 1, chat: [...document.querySelectorAll("#top .chatbtn")].some(e => e.offsetWidth > 70) }; });

  const bis = async (p, f, gut, ms = 8000) => { let v; for (const t0 = Date.now(); ; ) { try { v = await f(); } catch (e) { v = undefined; } if (gut(v) || Date.now() - t0 > ms) return v; await p.waitForTimeout(150); } };

  const pc = async () => {
    const p = await open("cc/lineup", { width: 1280, height: 720 });
    for (const [h, name] of SEITEN) {
      await go(p, h); const t = await kopf(p, h, name);
      if (name !== null) ok(t === name, `${h}: Name im Seitenkopf „${t}“`);
      const l = await bis(p, () => leiste(p), v => v && !v.ab && !v.ueber); ok(l && !l.ab && !l.ueber, `${h}: Seitenname in der Kopfleiste ganz sichtbar (1280 px)`);
    }
    await go(p, "cc/lineup"); await kopf(p, "cc/lineup", "CC simulator"); const f = app(p, "cc/lineup");
    const y = await bis(p, () => f.evaluate(() => { const r = document.querySelector("#court").getBoundingClientRect(); return r.height > 100 ? r.top : NaN; }), Number.isFinite) + 84;   // + 84: Kopfleiste und Menü des Hubs
    ok(y < 400, `cc/lineup: Aufstellung beginnt bei ${Math.round(y)} von 720 Pixeln`);
    ok(!p.errs.length, "keine JavaScript-Fehler " + p.errs.slice(0, 2).join(" | ")); await p.context().close();
  };
  const hilfe = async () => {
    for (const h of ["cc/lineup", "peak/lineup"]) {
      const p = await open(h, { width: 1280, height: 720 }); await kopf(p, h, h[0] === "c" ? "CC simulator" : "Peak simulator");
      const f = app(p, h), k = f.locator(".hub-how"); await k.waitFor({ timeout: 15000 });
      const auf = () => k.getAttribute("aria-expanded"), da = () => f.locator(".hfh-guide").count();
      ok(await auf() === "false" && !(await da()), h + ": Kurzhilfe ist beim Öffnen zu");
      await k.click(); ok(await bis(p, auf, v => v === "true") === "true" && await da() === 1, h + ": „How it works“ öffnet die Kurzhilfe");
      await p.keyboard.press("Escape"); ok(await bis(p, auf, v => v === "false") === "false" && !(await da()), h + ": Esc schließt sie");
      await p.context().close();
    }
  };
  const uebersicht = async () => {
    const p = await open("cc-home", { width: 1920, height: 1080 }); await p.locator("#area .card.main").waitFor({ timeout: 20000 });
    const l = await bis(p, () => leiste(p), v => v && v.chat); ok(l && l.chat, "cc-home bei 1920 px: „Ask the bot“ mit Beschriftung");
    const form = () => p.evaluate(() => [...document.querySelectorAll("#area .cards")].map(e => e.className + ":" + (e.className.includes("rows") ? "x" : e.children.length)).join(" "));
    const cc = await form(); ok(await p.locator("#area .card.main").count() === 1, "cc-home: genau eine Hauptkachel");
    await go(p, "peak-home"); const pk = await bis(p, form, v => v !== undefined && v === cc); ok(await p.locator("#area .card.main").count() === 1, "peak-home: genau eine Hauptkachel");
    ok(cc === pk, `CC und Peak gleich aufgebaut (${cc})`); ok(!p.errs.length, "Übersichten ohne JavaScript-Fehler"); await p.context().close();
  };
  const handy = async () => {
    const p = await open("cc-home", { width: 390, height: 844 }, { isMobile: true, hasTouch: true }); await p.locator("#area .card.main").waitFor({ timeout: 20000 });
    for (const h of ["cc-home", "events", "cc/lineup", "peak/lineup", "wiki/player-5704", "me/save"]) {
      await go(p, h); if (h.includes("/")) await bis(p, () => app(p, h).evaluate(() => { const e = [...document.querySelectorAll(".hbar, .hero")].find(e => e.offsetParent !== null); return !!e && e.getBoundingClientRect().width > 0 && !!document.querySelector(".hub-how"); }), Boolean, 15000);
      const w = await p.evaluate(() => { const f = document.querySelector("main iframe.on"), d = f ? f.contentDocument : document, el = [...d.querySelectorAll(f ? ".hbar, .hero" : "#area")].find(e => e.offsetParent !== null || e.id === "area"); return el ? [el.scrollWidth, el.clientWidth] : [1, 0]; });
      ok(w[0] <= w[1] + 1, `${h}: am Handy nichts breiter als der Bildschirm (${w.join(" / ")})`);
    }
    ok(!p.errs.length, "Handy ohne JavaScript-Fehler " + p.errs.slice(0, 2).join(" | ")); await p.context().close();
  };
  // Schmales Handy: der Knopf „How it works“ steht rechts oben und darf nichts vom Namen verdecken (auch nicht das Schild „Club Contest“)
  const schmal = async () => {
    const p = await open("cc/potentials", { width: 360, height: 740 }, { isMobile: true, hasTouch: true });
    for (const [h, name] of [["cc/potentials", "Potentials Club Contest"], ["me/save", "What to save for?"], ["me/for-you", "For you"]]) {
      await go(p, h); await kopf(p, h, name); const f = app(p, h); await f.locator(".hero .hub-how:visible").first().waitFor({ timeout: 15000 });
      const drauf = await f.evaluate(() => { const k = [...document.querySelectorAll(".hero .hub-how")].find(e => e.offsetParent !== null).getBoundingClientRect(), h1 = [...document.querySelectorAll(".hero > h1:first-child")].find(e => e.offsetParent !== null), r = document.createRange(); r.selectNodeContents(h1);
        return [...r.getClientRects(), ...[...h1.children].map(e => e.getBoundingClientRect())].some(t => t.right > k.left + 1 && t.left < k.right - 1 && t.bottom > k.top + 1 && t.top < k.bottom - 1); });
      ok(!drauf, `${h} bei 360 px: der Hilfe-Knopf verdeckt nichts vom Namen`);
    }
    // Kopfleiste: Schalter CC | Peak, Pin und Seitenname passen, „Reload“ steht dafür im Menü
    for (const h of ["wiki/home", "cc/lineup", "me/save"]) { await go(p, h); const l = await bis(p, () => leiste(p), v => v && !v.ab && !v.ueber); ok(l && !l.ab && !l.ueber, `${h} bei 360 px: Kopfleiste passt`); }
    await p.locator("#menuBtn").click(); const neu = p.locator("#side .reloadSide"); await neu.waitFor({ timeout: 5000 }); await neu.click();
    ok(await bis(p, () => p.evaluate(() => !document.body.classList.contains("drawer")), Boolean), "„Reload“ im Menü schließt das Menü und lädt die Seite neu");
    await p.context().close();
  };
  try { await Promise.all([pc(), hilfe(), uebersicht(), handy(), schmal()]); } catch (e) { bad++; console.error(e); }
  await b.close(); server.close(); console.log(bad ? `\n${bad} Fehler` : "\nalles ok"); process.exit(bad ? 1 : 0);
})();
