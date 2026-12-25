/* Match-Ansicht (Club Contest und Peak): Ergebnis und Crit stehen nebeneinander (25.12.2026). node tools/hub/match-schild-test.cjs [hub-root]   (braucht playwright, rund 10 s)
   Seit Simulator 4.63.327 kommt ein Crit unabhängig von PERFECT, NORMAL und BAD. Vorher war jede kritische Berührung PERFECT, und das Schild für den Crit fiel neben
   PERFECT weg. Geprüft wird im echten Browser an einem ganzen Match auf „Sofort“, im Verlauf:
   - jede Berührung hat genau ein Ergebnis, und jede kritische hat das Schild
   - beides kommt unabhängig vor: PERFECT mit Crit und Crit ohne PERFECT (in Bestteams ist fast jede Berührung kritisch, PERFECT ohne Crit kommt dort kaum vor)
   - die Zeile unter dem Feld passt mit beiden Schildern auf ein Handy (390 px) */
"use strict";
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, "..", ".."));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": TYPES[path.extname(f).toLowerCase()] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
});
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? "ok  " : "FEHLER ") + t); };
(async () => {
  await new Promise(f => server.listen(0, "127.0.0.1", f)); const BASE = `http://127.0.0.1:${server.address().port}`, b = await chromium.launch(), errs = [];
  const match = async (name, adresse, merker, lang) => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, locale: lang === "de" ? "de-DE" : "en-US", serviceWorkers: "block" }), p = await c.newPage(); p.setDefaultTimeout(20000);
    p.on("pageerror", e => errs.push(`${name}: ${String(e.message || e).slice(0, 160)}`));
    await p.addInitScript(([l, m]) => { try { localStorage.setItem("hfh:lang", l); localStorage.setItem("hfhcc.lang", JSON.stringify(l)); localStorage.setItem("peak.lang", JSON.stringify(l)); localStorage.setItem(m, JSON.stringify({ speed: 99, auto: true, log: true, d3: false })); } catch (e) { /* ohne Speicher */ } }, [lang, merker]);
    await p.goto(BASE + adresse, { waitUntil: "load" });
    if (name === "Club Contest") await p.click('[data-prof="best"]');
    else { await p.waitForFunction(() => window.HFH && HFH.peakGearApi && document.querySelector("#view").childElementCount); await p.evaluate(() => { HFH.peakGearApi.S.tab = "match"; HFH.peakGearApi.render(); }); }
    await p.waitForSelector("#sbPlay", { state: "attached" }); await p.evaluate(() => document.querySelector("#sbPlay").click());
    await p.waitForSelector("#plSheet .end", { state: "attached", timeout: 90000 });
    const r = await p.evaluate(() => {
      const z = [...document.querySelectorAll("#plLog .lg")].filter(e => e.querySelector(".c-who:not(.opp)")).map(e => ({ crit: e.classList.contains("crit"), ult: e.classList.contains("ult"), t: [...e.querySelectorAll(".c-tag")].map(x => x.className.replace("c-tag", "").trim()) }));
      // dieselben Schilder in der Zeile unter dem Feld: passt sie noch in die Breite?
      const cap = document.querySelector("#plCap"), beide = [...document.querySelectorAll("#plLog .lg .lt")].filter(e => e.querySelector(".c-tag.perfect") && e.querySelector(".c-tag.crit")).sort((x, y) => y.textContent.length - x.textContent.length)[0];
      if (cap && beide) { cap.innerHTML = beide.innerHTML.replace(/(<em class="c-tag)/, '<b class="c-val">123.456.789</b>$1'); cap.hidden = false; }
      const k = cap && cap.getBoundingClientRect(); return { z, breit: cap ? [Math.round(cap.scrollWidth - cap.clientWidth), Math.round(Math.min(k.left, innerWidth - k.right))] : null, text: cap ? cap.textContent : "" };
    });
    const erg = r.z.map(x => x.t.filter(t => /^(perfect|normal|bad)$/.test(t))), hat = (x, t) => x.t.includes(t);
    ok(r.z.length > 12 && erg.every(x => x.length === 1), `${name}: ${r.z.length} eigene Berührungen im Verlauf, jede hat genau ein Ergebnis`);
    const crit = r.z.filter(x => x.crit); ok(crit.length > 0 && crit.every(x => hat(x, "crit")), `${name}: alle ${crit.length} kritischen Berührungen ohne Ult haben das Schild`);
    const n = [true, false].map(perfect => r.z.filter(x => hat(x, "perfect") === perfect && hat(x, "crit")).length); ok(n.every(x => x > 0), `${name}: PERFECT mit Crit ${n[0]}-mal, Crit ohne PERFECT ${n[1]}-mal`);
    ok(r.breit && r.breit[0] <= 0 && r.breit[1] >= 0, `${name}: die Zeile passt mit beiden Schildern auf 390 px („${r.text}“)`);
    await c.close();
  };
  await Promise.all([match("Club Contest", "/cc/index.html", "hfh-cc-play-v1:settings", "de"), match("Peak", "/peak/index.html", "hfh-peak-play-v1:settings", "en")]);
  ok(!errs.length, "keine Fehler auf den Seiten" + (errs.length ? ": " + errs.join(" | ") : ""));
  await b.close(); server.close(); console.log(bad ? `\n${bad} Fehler` : "\nalles ok"); process.exit(bad ? 1 : 0);
})().catch(e => { console.error("FEHLER " + String(e && e.message || e).slice(0, 500)); process.exit(1); });
