#!/usr/bin/env node
/* „Kurz erklärt“ in der Suche (25.12.2026). node tools/search/antworten-test.cjs   (braucht playwright, rund 10 s)
   - jede Zahl in search/antworten.json steht auch im belegten Fund (tools/wissen/fest/funde.json), auf Deutsch und Englisch dieselben
   - jeder Link führt auf eine Seite, die es gibt
   - typische Fragen finden die richtige Antwort, Namen von Spielern keine, und Enter öffnet weiter den ersten Treffer */
"use strict";
const fs = require("fs"), path = require("path"), http = require("http");
const ROOT = path.resolve(__dirname, "..", ".."), rd = (f) => fs.readFileSync(path.join(ROOT, f), "utf8"), A = JSON.parse(rd("search/antworten.json")), F = new Map(JSON.parse(rd("tools/wissen/fest/funde.json")).funde.map((f) => [f.id, f]));
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? "ok     " : "FEHLER ") + t); };
const eng = (s) => s.replace(/(\d),(\d{3})\b/g, "$1$2"), zahlen = (s) => (s.match(/\d+(?:\.\d+)?/g) || []).map(Number), deutsch = (s) => s.replace(/(\d)\.(\d{3})\b/g, "$1$2").replace(/(\d),(\d)/g, "$1.$2");
// Abgeleitete Zahlen und solche aus Namen: Hier steht, woher sie kommen
const DAZU = { "copies-per-resonance": [1, 3], "level-caps": [3, 4, 5, 6], "potentials-222": [4, 2], "bond-level-stars": [1], "cc-rallies": [11] };
const fehlt = [], ungleich = [];
for (const a of A) {
  const f = F.get(a.id); if (!f) { fehlt.push(a.id + ": kein Fund"); continue; }
  const da = new Set([...zahlen(eng([f.title, f.answer, f.proof, ...(f.more || [])].join(" "))), ...(DAZU[a.id] || [])]);
  const en = zahlen(eng(a.en.join(" "))), de = zahlen(deutsch(a.de.join(" "))), s = (l) => [...l].sort((x, y) => x - y).join();
  for (const z of new Set([...en, ...de])) if (!da.has(z)) fehlt.push(`${a.id}: ${z}`); if (s(en) !== s(de)) ungleich.push(`${a.id}: ${s(de)} / ${s(en)}`);
}
ok(A.length >= 25 && !fehlt.length, `${A.length} Antworten, jede Zahl ist belegt ${fehlt.join(" | ")}`); ok(!ungleich.length, "Deutsch und Englisch nennen dieselben Zahlen " + ungleich.join(" | "));
const shell = rd("hub/shell.js"), tot = A.filter((a) => a.h && !shell.includes(`"${a.h}"`)).map((a) => a.h); ok(!tot.length, "alle Links führen auf eine Seite des Hubs " + tot.join(", "));

(async () => {
  let pw; try { pw = require("playwright"); } catch (e) { console.log("Browser-Teil übersprungen (playwright fehlt)"); process.exit(bad ? 1 : 0); }
  const T = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".woff2": "font/woff2", ".svg": "image/svg+xml" };
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
  await new Promise((d) => srv.listen(0, "127.0.0.1", d)); const b = await pw.chromium.launch(), base = "http://127.0.0.1:" + srv.address().port;
  const FRAGEN = { de: [["pity", "Pity"], ["Was ist Pity?", "Pity"], ["wie viele kopien für R4", "Resonanz"], ["resonanz", "Resonanz"], ["was schlägt power", "Specialty"], ["konter", "Specialty"], ["libero", "Libero"], ["auswechseln", "Auswechseln"], ["skill 3 gesperrt", "Player Training"], ["kaffeemilch", "Milch"], ["battle pass", "Volleyball Pass"], ["2+2+2", "Potential-Sets"], ["quick win", "Quick Win"], ["awakening", "Team-Moral"], ["karte zurücksetzen", "Kann ich eine Karte"], ["triple clash", "Triple Clash"], ["specialty trial", "Specialty Trial"], ["wie oft exercising", "Exercising"], ["hinata", ""], ["oikawa", ""], ["bokuto", ""], ["ushijima", ""], ["karasuno", ""], ["kita", ""], ["sakusa", ""], ["club", "Club"], ["club contest", "Wie lange dauert"]],
    en: [["pity", "Pity"], ["what is pity", "Pity"], ["how many copies for r4", "Resonance"], ["how many dupes", "Resonance"], ["counter", "Specialty"], ["substitution", "Substitutions"], ["which ticket", "Which ticket"], ["max level", "Highest level"], ["reset", "Can I reset"], ["match guess", "Match Guess"], ["hinata", ""], ["kenma", ""], ["tendo", ""]] };
  try {
    for (const lang of ["de", "en"]) {
      const c = await b.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: "block" }), p = await c.newPage(), err = []; p.on("pageerror", (e) => err.push(e.message));
      await p.goto(base + "/search/test.html?lang=" + lang); await p.waitForSelector(".hfhs-in"); await p.fill(".hfhs-in", "pity"); await p.waitForSelector(".hfhs-antw"); const mies = [];
      for (const [q, soll] of FRAGEN[lang]) { await p.fill(".hfhs-in", q); const ist = await p.evaluate(() => (document.querySelector(".hfhs-antw b") || {}).textContent || ""); if (soll ? !ist.startsWith(soll) : ist) mies.push(`„${q}“ → „${ist}“ statt „${soll}“`); }
      // Schneller getippt, als die Daten da sind: Die Auswahl steht danach trotzdem auf dem ersten Treffer
      const s = await c.newPage(); await s.route(/index\.json/, async (r) => { await new Promise((f) => setTimeout(f, 700)); r.continue(); }); await s.goto(base + "/search/test.html?lang=" + lang); await s.waitForSelector(".hfhs-in"); await s.evaluate(() => HFHSearch.onMore(() => {})); await s.fill(".hfhs-in", "match guess"); await s.waitForSelector(".hfhs-antw");
      ok(await s.evaluate(() => { const o = document.querySelector('[aria-selected="true"]'); return !!o && !o.classList.contains("hfhs-antw") && !o.classList.contains("hfhs-wiki"); }), `${lang}: schnell getippt, die Auswahl steht auf dem ersten Treffer`); await s.close();
      ok(!mies.length, `${lang}: ${FRAGEN[lang].length} Fragen und Namen ${mies.join(" | ")}`);
      // Kein Name eines Spielers und keiner Fassung (Lev, Beach, …) löst eine Antwort aus. „Training“ ist beides, dort steht das Exercising
      const NAMEN = [...new Set(JSON.parse(rd("search/index.json")).filter((e) => e.k === "player").flatMap((e) => (e.de + " " + (e.en || "")).toLowerCase().split(/[^a-zäöüß]+/)).filter((w) => w.length > 2 && w !== "training"))], laut = await p.evaluate((L) => L.filter((w) => { const i = document.querySelector(".hfhs-in"); i.value = w; i.dispatchEvent(new Event("input")); return !!document.querySelector(".hfhs-antw"); }), NAMEN);
      ok(NAMEN.length > 100 && !laut.length, `${lang}: ${NAMEN.length} Namen ohne Antwort ${laut.join(", ")}`);
      await p.fill(".hfhs-in", "match guess"); const z = await p.evaluate(() => { const o = document.querySelector('[aria-selected="true"]'); return { antwort: !!o && o.classList.contains("hfhs-antw"), da: !!document.querySelector(".hfhs-antw") }; }); ok(z.da && !z.antwort, `${lang}: Enter öffnet den ersten Treffer, nicht die Antwort`); ok(!err.length, `${lang}: keine JavaScript-Fehler ${err.join(" | ")}`); await c.close();
    }
  } finally { await b.close(); srv.close(); }
  console.log(bad ? `\n${bad} Fehler` : "\nAlles ok"); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
