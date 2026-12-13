#!/usr/bin/env node
/* Playwright check for search/test.html: types queries, asserts results + no console errors, saves /tmp/search-*.png.
   Usage: node tools/search/check.cjs */
"use strict";
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const ROOT = path.resolve(__dirname, "..", "..");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".svg": "image/svg+xml", ".ico": "image/x-icon" };

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p.endsWith("/")) p += "index.html";
  const f = path.join(ROOT, path.normalize(p));
  if (!f.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (err, buf) => {
    if (err) { res.writeHead(404); return res.end("not found"); }
    res.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); res.end(buf);
  });
});

(async () => {
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = "http://127.0.0.1:" + server.address().port;
  const browser = await chromium.launch();
  const fails = [];
  const views = [["desktop", { width: 1280, height: 800 }], ["phone", { width: 390, height: 800 }]];
  for (const [name, viewport] of views) {
    for (const lang of ["de", "en"]) {
      const ctx = await browser.newContext({ viewport, isMobile: name === "phone", hasTouch: name === "phone", deviceScaleFactor: name === "phone" ? 2 : 1 });
      const page = await ctx.newPage();
      const errors = [];
      page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
      page.on("pageerror", (e) => errors.push(String(e)));
      page.on("requestfailed", (r) => errors.push("request failed " + r.url()));
      page.on("response", (r) => { if (r.status() >= 400) errors.push(r.status() + " " + r.url()); });
      await page.goto(base + "/search/test.html?lang=" + lang);
      await page.waitForSelector(".hfhs-in", { state: "visible" });
      const tag = name + "-" + lang;
      if (lang === "de") await page.screenshot({ path: `/tmp/search-${tag}-empty.png` });
      const empty = await page.locator(".hfhs-opt").count();
      if (empty !== 3) fails.push(`${tag}: empty state shows ${empty} pages, expected 3`);
      for (const q of ["hinata", "kageyama", "event", "kagyama", "hinatta", "monsterschnell", "battle pass"]) {
        await page.fill(".hfhs-in", q);
        await page.waitForTimeout(150);
        await page.waitForFunction(() => document.querySelectorAll(".hfhs-opt").length > 0, null, { timeout: 5000 }).catch(() => {});
        const n = await page.locator(".hfhs-opt").count();
        const first = n ? (await page.locator(".hfhs-opt .hfhs-t").first().textContent()) : "";
        const groups = await page.locator(".hfhs-gh").allTextContents();
        console.log(`${tag} "${q}": ${n} results, first="${first}", groups=${groups.join(" | ")}`);
        if (!n) fails.push(`${tag}: no results for "${q}"`);
        if (["hinata", "kageyama", "event"].includes(q)) await page.screenshot({ path: `/tmp/search-${tag}-${q}.png` });
      }
      // keyboard: ArrowDown + Enter picks; palette closes; onPick receives h
      await page.fill(".hfhs-in", "hinata");
      await page.waitForTimeout(100);
      await page.keyboard.press("ArrowDown");
      const ad = await page.getAttribute(".hfhs-in", "aria-activedescendant");
      if (!ad) fails.push(`${tag}: no aria-activedescendant`);
      await page.keyboard.press("Enter");
      const picked = await page.textContent("#picked");
      const hidden = await page.evaluate(() => document.querySelector(".hfhs").hidden);
      console.log(`${tag} picked: ${picked} closed=${hidden}`);
      if (!/^wiki\/(player|bond|memory)-/.test(picked) || !hidden) fails.push(`${tag}: pick failed (${picked}, closed=${hidden})`);
      // Ctrl+K reopens, Esc closes
      await page.keyboard.press("Control+k");
      const open2 = await page.evaluate(() => !document.querySelector(".hfhs").hidden);
      await page.keyboard.press("Escape"); await page.keyboard.press("Escape");
      const closed2 = await page.evaluate(() => document.querySelector(".hfhs").hidden);
      if (!open2 || !closed2) fails.push(`${tag}: Ctrl+K/Esc failed (${open2}, ${closed2})`);
      // tap on a result (phone)
      if (name === "phone") {
        await page.evaluate(() => window.HFHSearch.open("oikawa"));
        await page.waitForTimeout(100);
        await page.locator(".hfhs-opt").first().tap();
        console.log(`${tag} tap picked: ${await page.textContent("#picked")}`);
      }
      if (errors.length) fails.push(`${tag}: console errors: ${errors.join(" ; ")}`);
      await ctx.close();
    }
  }
  await browser.close(); server.close();
  if (fails.length) { console.error("FAIL\n" + fails.join("\n")); process.exit(1); }
  console.log("OK – screenshots in /tmp/search-*.png");
})().catch((e) => { console.error(e); server.close(); process.exit(1); });
