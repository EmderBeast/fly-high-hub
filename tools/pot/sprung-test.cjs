/* Der Link auf eine Karte der Potentials- und der Resonanz-Seite zeigt diese Karte, auch wenn die Schrift spät kommt (24.12.2026). node tools/pot/sprung-test.cjs [hub-root]   (braucht playwright, rund 15 s)
   Anlass: Am Handy sprang #cc/potentials/<id> zur Karte, danach lud die Schrift, der Text der Karten darüber brach neu um, und die Karte rutschte bis 870 px aus dem Bild.
   - die Karte steht oben im Bild, vor und nach dem Laden der Schrift (CC, Peak und Resonanz, Handy und PC)
   - wer in der Zwischenzeit selbst scrollt, wird nicht zurückgeholt */
"use strict";
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, "..", ".."));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html";
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": TYPES[path.extname(f).toLowerCase()] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
});
const HANDY = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, PC = { viewport: { width: 1280, height: 720 } };
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? "ok  " : "FEHLER ") + t); };

(async () => {
  await new Promise(done => server.listen(0, "127.0.0.1", done)); const BASE = `http://127.0.0.1:${server.address().port}`, b = await chromium.launch();
  // Schrift erst auf Zuruf ausliefern
  const open = async (hash, vp) => {
    const c = await b.newContext({ ...vp, locale: "en-US", serviceWorkers: "block" }), p = await c.newPage(); let los; const frei = new Promise(z => { los = z; });
    await p.route(/\.woff2/, async r => { await frei; await r.continue().catch(() => {}); });
    await p.goto(`${BASE}/index.html#${hash}`, { waitUntil: "commit" }); const id = hash.split("/").pop(), sel = `.card[data-id="${id}"]`;
    const f = await (async () => { for (let i = 0; i < 100; i++) { for (const x of p.frames()) if (await x.$(sel).catch(() => null)) return x; await p.waitForTimeout(100); } throw new Error(`${hash}: Karte nicht gefunden`); })();
    return { p, f, los, top: () => f.evaluate(s => Math.round(document.querySelector(s).getBoundingClientRect().top), sel), schrift: async () => { los(); await f.evaluate(() => document.fonts.ready); await f.waitForFunction(() => [...document.fonts].some(x => x.status === "loaded"), null, { timeout: 10000 }); await p.waitForTimeout(400); } };
  };
  for (const [hash, vp, wo] of [["cc/potentials/2204", HANDY, "Handy"], ["peak/potentials/2204", HANDY, "Handy"], ["cc/resonance/2204", HANDY, "Handy"], ["cc/potentials/2204", PC, "PC"]]) {
    const x = await open(hash, vp); await x.p.waitForTimeout(500); const vor = await x.top(); await x.schrift(); const nach = await x.top();
    ok(Math.abs(vor) <= 4 && Math.abs(nach) <= 4, `${wo} #${hash}: Karte oben im Bild, ${vor} px vor und ${nach} px nach dem Laden der Schrift`); await x.p.context().close();
  }
  const x = await open("cc/potentials/2204", PC); await x.p.waitForTimeout(500); await x.p.mouse.move(640, 400); await x.p.mouse.wheel(0, 1500); await x.p.waitForTimeout(400);
  const weg = await x.top(); await x.schrift(); const da = await x.top();
  ok(weg < -1000 && da < -500, `wer selbst weiterscrollt, bleibt dort (${weg} px, nach der Schrift ${da} px)`);
  await b.close(); server.close(); console.log(bad ? `\n${bad} Prüfung(en) rot` : "\nalles ok"); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
