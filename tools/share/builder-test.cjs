/* Team Builder und Tier List im Wiki: ein offenes Feld übersteht das Neuzeichnen (23.12.2026). node tools/share/builder-test.cjs [hub-root]
   Die Seite zeichnet sich neu, wenn die Spieltexte fertig geladen sind (HFHB.gtr) oder die Sprache wechselt (HFHB.relang). Steht der Cursor dann
   noch in einem Feld, muss das Getippte übernommen sein, und die Seite darf keinen Fehler melden („The node to be removed is no longer a child …“). */
"use strict";
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, "..", ".."));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(f).toLowerCase()] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? "ok  " : "FEHLER ") + t); };
const TEAM = { cur: 0, list: [{ name: "Team 1", slots: Object.fromEntries([5902, 5203, 5901, 5802, 5701, 5801].map((id, i) => [String(i + 1), { id, lv: 80 }])), libero: { id: 5903, lv: 80 }, bench: {}, coach: null }] };

(async () => {
  await new Promise(done => server.listen(0, "127.0.0.1", done)); const BASE = `http://127.0.0.1:${server.address().port}`, b = await chromium.launch();
  const c = await b.newContext({ locale: "en-US", serviceWorkers: "block", viewport: { width: 1400, height: 1000 } });
  await c.route("**/api/**", r => r.fulfill({ status: 404, contentType: "application/json", body: '{"error":"not_found"}' }));
  const page = async (hash, sel) => {
    const p = await c.newPage(); p.errs = []; p.on("pageerror", e => p.errs.push(e.message));
    await p.goto(BASE + "/wiki/lib/builder.js"); await p.evaluate(t => { localStorage.clear(); localStorage.setItem("hfhtools:adv", "true"); localStorage.setItem("hfhtools:teams", JSON.stringify(t)); }, TEAM);
    await p.goto(BASE + "/wiki/#" + hash, { waitUntil: "load" }); await p.waitForSelector(sel, { timeout: 30e3 }); await p.waitForTimeout(200); return p;
  };
  const type = async (p, sel, text) => { await p.locator(sel).first().focus(); await p.keyboard.press("Control+A"); await p.keyboard.type(text); };
  const draw = (p, f) => p.evaluate(f).catch(e => p.errs.push(e.message.split("\n")[0]));
  const saved = (p, k) => p.evaluate(k => JSON.parse(localStorage.getItem("hfhtools:" + k)), k), redraw = { "Spieltexte fertig geladen": () => HFHB.gtr(), "Sprache gewechselt": () => HFHB.relang() };
  const done = async (p, good, text) => { await p.waitForTimeout(120); ok(good && !p.errs.length, text + (p.errs.length ? " -> " + [...new Set(p.errs)].join(" | ").slice(0, 200) : "")); await p.close(); };

  for (const [state, modes] of [
    [{reason:"login"}, []], [{points:49}, []], [{points:50, open:true}, ["cc","peak"]],
    [{goal:80, points:50}, []], [{features:{"hub.cc":true,"hub.pot":true}}, ["cc"]],
    [{open:true, features:{"hub.pot":false}}, []], [null, []]
  ]) {
    const p = await page("team-builder", "#tab-teambuilder [data-slot]");
    await p.route("**/api/client/access", r => state ? r.fulfill({json:{active:true,goal:50,open:false,...state}}) : r.abort());
    await p.locator("#tab-teambuilder [data-cfg]").first().click();
    const box = p.locator(".hbm [data-recommendations]");
    await box.locator("a, button").first().waitFor();
    const hrefs = await box.locator("a").evaluateAll(a => a.map(x => x.getAttribute("href")));
    const locked = !modes.length && await box.locator("button:disabled").count() === 1;
    await done(p, hrefs.length === modes.length && modes.every((m,i)=>hrefs[i].startsWith("/#"+m+"/potentials/")) &&
      (!!modes.length || locked) && (!state?.goal || (await box.innerText()).includes(String(state.goal))) &&
      await p.locator(".hbm [data-pk=set4]").isEnabled(), "Potential-Empfehlungen "+JSON.stringify(state));
  }
  for (const [when, f] of Object.entries(redraw)) {
    let p = await page("team-builder", "#tab-teambuilder [data-slot]"); await p.click("[data-tren]"); await p.keyboard.type("Neuer Name"); await draw(p, f);
    await done(p, (await saved(p, "teams")).list[0].name === "Neuer Name" && (await p.locator("#tab-teambuilder [data-tsel]").innerText()).includes("Neuer Name") && await p.locator("#tab-teambuilder [data-slot]").count() >= 7, `Umbenennen offen, ${when}: der neue Name ist übernommen`);
    p = await page("team-builder", "#tab-teambuilder [data-slot]"); await type(p, 'input[data-acc="collLv"]', "4"); await draw(p, f);
    await done(p, (await saved(p, "acc")).collLv === 4 && await p.inputValue('input[data-acc="collLv"]') === "4", `Account-Zahl offen, ${when}: die Zahl ist übernommen`);
    p = await page("team-builder", "#tab-teambuilder [data-slot]"); await p.locator("#tab-teambuilder [data-cfg]").first().click(); await type(p, '.hbm [data-k="lv"]', "55"); await draw(p, f);
    await done(p, JSON.stringify(await saved(p, "teams")).includes('"lv":55') && await p.inputValue('.hbm [data-k="lv"]') === "55", `Einstellungen offen, ${when}: das Level ist übernommen und steht im Fenster`);
    p = await page("tierlist", "#tab-tierlist [data-tedit]"); await p.locator("[data-tedit]").first().click(); await type(p, "[data-tname]", "Beste"); await draw(p, f);
    await done(p, (await saved(p, "tier")).rows[0].name === "Beste" && (await p.locator(".tl-lab").first().innerText()) === "Beste", `Tier List umbenennen, ${when}: der Name ist übernommen`);
  }
  // was vorher schon ging: Enter, Klick daneben und die Suche, die beim Tippen den Cursor behält
  let p = await page("team-builder", "#tab-teambuilder [data-slot]"); await p.click("[data-tren]"); await p.keyboard.type("Mit Enter"); await p.keyboard.press("Enter"); await done(p, (await saved(p, "teams")).list[0].name === "Mit Enter", "Umbenennen mit Enter");
  p = await page("team-builder", "#tab-teambuilder [data-slot]"); await p.click("[data-tren]"); await p.keyboard.type("Daneben"); await p.click("#tab-teambuilder [data-tnew]"); await done(p, (await saved(p, "teams")).list[0].name === "Daneben", "Umbenennen mit Klick daneben");
  p = await page("team-builder", "#tab-teambuilder [data-slot]"); await p.click(".bank2 input[data-f]"); await p.keyboard.type("hinata", { delay: 20 }); await done(p, await p.inputValue(".bank2 input[data-f]") === "hinata" && await p.evaluate(() => document.activeElement.matches(".bank2 input[data-f]")), "Suche: Beim Tippen bleibt der Cursor im Feld");
  await b.close(); server.close(); console.log(bad ? `${bad} Prüfungen rot` : "alles grün"); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
