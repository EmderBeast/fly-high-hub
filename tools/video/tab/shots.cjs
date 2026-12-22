// Screenshots je Hub-Tab für die Tab-Erklärvideos (16.12.2026): node tools/video/tab/shots.cjs [tab,tab,…]
// Lokaler Stand des Repos (eigener kleiner Server wie tools/smoke), 1280x720, Englisch, Einsteiger-Ansicht.
// Ergebnis: wiki/img/vidx/tab-<app>_<seite>.webp (+ -2.webp = weiter unten gescrollt, falls die Seite länger ist).
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const ROOT = path.resolve(__dirname, "../../.."), OUT = path.join(ROOT, "wiki/img/vidx");
// Klick für das dritte Bild (Playwright-Selektor im Rahmen der App)
const ACT = { "cc/lineup": "text=Best teams >> nth=0" }, CLOSE = { "wiki/diamond-calculator": ".dtut [data-tx]" }, SCR = { "cc/lineup": 420 };
// drittes Bild ohne Klick: Überschrift mit diesem Text ungefähr in die Bildmitte scrollen
const HEAD = { "wiki/sim-accuracy": "Not counted" };
const TABS = require("./tabs.cjs"), only = process.argv[2] ? process.argv[2].split(",") : null;
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".woff2": "font/woff2", ".wasm": "application/wasm", ".webmanifest": "application/manifest+json" };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html";
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": TYPES[path.extname(f).toLowerCase()] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
});
const webp = (png, out) => { execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", png, "-c:v", "libwebp", "-quality", "82", out]); fs.unlinkSync(png); };
(async () => {
  await new Promise(ok => server.listen(0, "127.0.0.1", ok)); const BASE = `http://127.0.0.1:${server.address().port}`;
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 1280, height: 720 }, locale: "en-US", serviceWorkers: "block" });
  await c.addInitScript(() => { try { localStorage.setItem("hfh:lang", "en"); localStorage.setItem("hfh:tour", "1"); } catch (e) {} });
  for (const t of TABS.filter(t => !only || only.includes(t.id))) {
    const p = await c.newPage(), n = "tab-" + t.id.replace("/", "_");
    try {
      await p.goto(`${BASE}/index.html#${t.id}`, { waitUntil: "load", timeout: 60000 }); await p.waitForTimeout(+(process.env.WAIT || 6000));
      await p.screenshot({ path: `${OUT}/${n}.png` }); webp(`${OUT}/${n}.png`, `${OUT}/${n}.webp`);
      if (CLOSE[t.id]) { try { await p.frameLocator("main iframe.on").locator(CLOSE[t.id]).first().click({ timeout: 4000 }); await p.waitForTimeout(1500);
        await p.screenshot({ path: `${OUT}/${n}-1b.png` }); webp(`${OUT}/${n}-1b.png`, `${OUT}/${n}-1b.webp`); } catch (e) { console.log("  CLOSE", t.id, e.message.split("\n")[0]); } }
      // zweites Bild weiter unten (in der App im Rahmen scrollen)
      const moved = await p.evaluate(() => { const f = document.querySelector("main iframe.on"), w = f && f.contentWindow; if (!w) return 0;
        const el = w.document.scrollingElement || w.document.documentElement, y0 = el.scrollTop; w.scrollBy(0, 560);
        let m = el.scrollTop - y0; if (m < 50) { const s = [...w.document.querySelectorAll("*")].find(x => x.scrollHeight > x.clientHeight + 300 && x.clientHeight > 300 && /auto|scroll/.test(w.getComputedStyle(x).overflowY)); if (s) { s.scrollTop += 560; m = 560; } } return m; });
      if (moved > 200) { await p.waitForTimeout(1200); await p.screenshot({ path: `${OUT}/${n}-2.png` }); webp(`${OUT}/${n}-2.png`, `${OUT}/${n}-2.webp`); }
      // drittes Bild nach einem Klick (ACT), z. B. Beste Teams im CC-Simulator oder eine Spielerseite
      const a = ACT[t.id]; let third = false;
      if (a) { try { const f = p.frameLocator("main iframe.on"); await f.locator(a).first().scrollIntoViewIfNeeded({ timeout: 5000 }); await f.locator(a).first().click({ timeout: 5000 }); await p.waitForTimeout(3500);
        await p.evaluate(() => { const f = document.querySelector("main iframe.on"); f && f.contentWindow.scrollTo(0, 0); }); await p.waitForTimeout(800); if (SCR[t.id]) { await p.evaluate((y) => { const f = document.querySelector("main iframe.on"); f && f.contentWindow.scrollBy(0, y); }, SCR[t.id]); await p.waitForTimeout(1200); }
        await p.screenshot({ path: `${OUT}/${n}-3.png` }); webp(`${OUT}/${n}-3.png`, `${OUT}/${n}-3.webp`); third = true; } catch (e) { console.log("  ACT", t.id, e.message.split("\n")[0]); } }
      if (HEAD[t.id]) { try { const f = p.frameLocator("main iframe.on");
        await f.locator(`h2:has-text("${HEAD[t.id]}")`).first().evaluate((h) => h.ownerDocument.defaultView.scrollBy(0, h.getBoundingClientRect().top - 340));
        await p.waitForTimeout(1200); await p.screenshot({ path: `${OUT}/${n}-3.png` }); webp(`${OUT}/${n}-3.png`, `${OUT}/${n}-3.webp`); third = true; } catch (e) { console.log("  HEAD", t.id, e.message.split("\n")[0]); } }
      console.log("ok", t.id, moved > 200 ? "+2" : "", third ? "+3" : "");
    } catch (e) { console.log("FAIL", t.id, e.message.split("\n")[0]); }
    await p.close();
  }
  await b.close(); server.close();
})();
