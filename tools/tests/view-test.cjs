// Ansicht je Test (client/tests/view.js): jeder Eintrag der Testliste und jedes der zehn Matches muss sich zeigen lassen, mit der
// Testkarte in der Aufstellung, den nötigen Helfern (auch bei Bank-Tests) und ohne Seitwärtsrollen auf dem Handy.
"use strict";
const http = require("http"), fs = require("fs"), path = require("path"), { chromium } = require("playwright");
const ROOT = path.resolve(__dirname, "..", "..");
const TYPE = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".webp": "image/webp", ".png": "image/png" };

const server = http.createServer((q, r) => {
  let p = q.url.split("?")[0];
  if (p.startsWith("/api/")) { r.writeHead(200, { "content-type": "application/json" }); return r.end('{"n":{}}'); }
  const f = path.join(ROOT, p.endsWith("/") ? p + "index.html" : p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": TYPE[path.extname(f)] || "application/octet-stream" }); r.end(fs.readFileSync(f));
});

server.listen(0, async () => {
  const browser = await chromium.launch(), fails = [];
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.on("pageerror", (e) => fails.push(e.message));
    await page.goto(`http://localhost:${server.address().port}/client/tests/`);
    await page.waitForSelector("button.tname[data-test]"); await page.waitForSelector("button.tname[data-match]");
    const items = require("../../client/tests/list.json").items;
    const bad = await page.evaluate(async (items) => {
      const out = [], dlg = () => document.querySelector("#testview");
      for (const it of items) {
        await HFHTestView.test(it, { have: 0, need: 3, where: "", imp: "", cc: "" });
        const t = dlg().textContent;
        if (/cannot be shown|Could not load|Card \d|undefined|NaN|\{\d\}/.test(t) || !dlg().querySelector(".tv-court")) out.push(it.k);
        if (it.c && !dlg().querySelector(".tv-p:not(.any)")) out.push(it.k + " without its card");
      }
      dlg().close(); return out;
    }, items);
    if (bad.length) fails.push("cannot be shown: " + bad.slice(0, 10).join(", "));
    await page.evaluate((it) => HFHTestView.test(it, { have: 0, need: 3, where: "", imp: "", cc: "" }), items.find((x) => x.k === "c5501:S3:bench"));
    if (!/Takahiro Hanamaki/.test(await page.textContent("#testview .tv-court"))) fails.push("bench test without its helper on the court");
    if (await page.evaluate(() => { const d = document.querySelector("#testview"); return d.scrollWidth > d.clientWidth; })) fails.push("scrolls sideways on a phone");
    await page.keyboard.press("Escape"); await page.click('button.tname[data-match="0"]');
    await page.waitForSelector("#testview[open] .tv-court");
    await page.click("#testview .tv-x"); await page.click("button.tname[data-test] >> nth=0");
    await page.waitForSelector("#testview[open] .tv-court");
  } catch (e) { fails.push(String(e)); }
  await browser.close(); server.close();
  console.log(fails.length ? "FAIL " + fails.join("\nFAIL ") : "alles ok");
  process.exitCode = fails.length ? 1 : 0;
});
