/* Schnell weiterklicken, während eine Seite noch lädt (23.12.2026). node tools/hub/schnellklick-test.cjs [hub-root]   (braucht playwright, rund 15 s)
   Früher sprang der Hub dann auf die ZUERST gewählte Seite zurück: am Handy mit langsamem Netz ging so jeder zweite Klick verloren, und wer von CC auf
   Peak wechselte, sah unter Umständen weiter die CC-Zahlen. Geprüft wird je Seitenpaar mit verschiedenen Abständen: am Ende zeigen Adresse und Inhalt
   die zuletzt gewählte Seite. */
"use strict";
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, "..", ".."));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html";
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": TYPES[path.extname(f).toLowerCase()] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
});
// [zuerst, danach, Rahmen der App, sichtbar in der App: welcher Menüknopf ist gewählt]
const PAARE = [["cc/potentials", "peak/potentials", "/pot/", "perfect-peak"], ["cc/resonance", "peak/resonance", "/reso/", "peak"], ["cc/lineup", "cc/tierlist", "/cc/", null],
  ["peak/lineup", "peak/meta", "/peak/", null], ["me/for-you", "me/save", "/me/", "save"], ["wiki/players", "wiki/codes", "/wiki/", "codes"]];
(async () => {
  await new Promise(ok => server.listen(0, "127.0.0.1", ok)); const BASE = `http://127.0.0.1:${server.address().port}`;
  const b = await chromium.launch(); let bad = 0; const q = PAARE.flatMap(p => [0, 60, 150, 300, 500].map(ms => [...p, ms]));
  await Promise.all(Array.from({ length: 4 }, async () => { while (q.length) {
    const [a, z, fr, tab, ms] = q.shift(), c = await b.newContext({ viewport: { width: 1280, height: 720 }, serviceWorkers: "block" }), p = await c.newPage();
    const rahmen = () => p.frames().find(f => f.url().includes(fr));
    await p.goto(`${BASE}/index.html#${a}`, { waitUntil: "commit" });
    for (let i = 0; i < 400 && !rahmen(); i++) await p.waitForTimeout(20);
    await p.waitForTimeout(ms); await p.evaluate(z => { location.hash = z; }, z);
    // erst warten, bis der Ladekreis weg ist, dann noch kurz: ein Zurückspringen kam immer erst nach dem Laden
    await p.waitForFunction(() => { const f = document.querySelector("main iframe.on"), l = document.querySelector("#load.on"); return f && !l; }, null, { timeout: 20000 }).catch(() => {});
    await p.waitForTimeout(1500);
    const h = await p.evaluate(() => location.hash.slice(1)), t = tab && await rahmen().evaluate(() => { const e = document.querySelector('.snav [data-tab][aria-current], .snav [data-tab][aria-selected="true"]'); return e && e.dataset.tab; });
    const gut = h === z && (!tab || t === tab); if (!gut) bad++;
    console.log(`${gut ? "ok  " : "FEHLER "} ${a} → ${z} nach ${ms} ms: ${h}${tab ? ", Menü „" + t + "“" : ""}`); await c.close();
  } }));
  // Während „Neu laden“: Adresse zeigt sofort die neue Wahl, und wer sich noch einmal umentscheidet, landet bei der letzten
  const c = await b.newContext({ viewport: { width: 1280, height: 720 }, serviceWorkers: "block" }), p = await c.newPage();
  const fertig = () => p.waitForFunction(() => { const f = document.querySelector("main iframe.on"), l = document.querySelector("#load.on"); return f && !l && window.HFHShell && HFHShell.page(); }, null, { timeout: 20000 });
  await p.goto(`${BASE}/index.html#cc/lineup`); await fertig();
  const seite = () => p.evaluate(() => { const i = HFHShell.page(); return [location.hash.slice(1), i && i.id].join(" "); });
  const neu = hs => p.evaluate(hs => new Promise(ok => { const out = []; HFHShell.reloadFrames(); let n = 0; const go = () => { if (n === hs.length) return ok(out.join(" ")); location.hash = hs[n++]; setTimeout(() => { out.push(location.hash.slice(1)); go(); }, 40); }; go(); }), hs);
  for (const [hs, soll] of [[["cc/tierlist"], "cc/tierlist"], [["cc/lineup", "cc/tierlist", "cc/lineup"], "cc/lineup"]]) {
    const unterwegs = await neu(hs); await fertig(); await p.waitForTimeout(1200); const ist = await seite();
    const gut = unterwegs === hs.join(" ") && ist === soll + " " + soll; if (!gut) bad++;
    console.log(`${gut ? "ok  " : "FEHLER "} Neu laden, dabei ${hs.join(" → ")}: unterwegs ${unterwegs}, am Ende ${ist}`);
  }
  await c.close();
  // Videoseite sortiert (die Seite schreibt ?o=new selbst in die Adresse), danach im Wiki eine Karte geöffnet: die Adresse muss mitgehen
  const video = async () => {
    const c = await b.newContext({ viewport: { width: 1280, height: 720 }, serviceWorkers: "block" }), p = await c.newPage(), adr = () => p.evaluate(() => location.hash.slice(1));
    const bis = async h => { for (let i = 0; i < 100 && await adr() !== h; i++) await p.waitForTimeout(50); return adr(); };
    await p.goto(`${BASE}/index.html#wiki/videos`); let f; for (let i = 0; i < 400 && !(f = p.frames().find(f => f.url().includes("/wiki/"))); i++) await p.waitForTimeout(20);
    const wahl = f.locator('select:visible:has(option[value="new"])').first(); await wahl.waitFor({ timeout: 20000 }); await wahl.selectOption("new");
    const mit = await bis("wiki/videos?o=new"); await f.evaluate(() => { location.hash = "player-5704"; }); const karte = await bis("wiki/player-5704");
    const gut = mit === "wiki/videos?o=new" && karte === "wiki/player-5704"; if (!gut) bad++;
    console.log(`${gut ? "ok  " : "FEHLER "} Videos sortiert (${mit}), dann eine Karte geöffnet: ${karte}`); await c.close();
  };
  // Konto-Abgleich lädt eine App neu, kaum dass sie da ist: der Takt aus der alten Seite darf den Wunsch nicht verbrauchen
  // langsam: ein Bild der App braucht 2,5 s, und währenddessen lädt der Abgleich sie ein zweites Mal neu. Bis zum load-Ereignis steht die App auf
  // ihrer eigenen Startseite; übernimmt die Hülle das als Wahl, landet man nach dem zweiten Laden dort
  const abgleich = async (seite, id, tab, ms, langsam) => {
    const c = await b.newContext({ viewport: { width: 1280, height: 720 }, serviceWorkers: "block" }), p = await c.newPage();
    if (langsam) { await c.route("**/langsam.png*", async r => { await new Promise(f => setTimeout(f, 2500)); r.abort().catch(() => {}); });
      await p.addInitScript(() => { if (window !== window.top) document.addEventListener("DOMContentLoaded", () => { const i = document.createElement("img"); i.alt = ""; i.src = "/langsam.png?" + Math.random(); document.body.append(i); }); }); }
    await p.addInitScript(({ id, ms }) => { if (window !== window.top) return; const t = setInterval(() => { const f = document.querySelector("#panel-" + id); if (!f || !window.HFHShell) return; clearInterval(t);
      f.addEventListener("load", () => setTimeout(() => { HFHShell.reloadFrames(); window.__neu = 1; }, ms), { once: true }); }, 4); }, { id, ms });
    await p.goto(`${BASE}/index.html#${seite}`); await p.waitForFunction(() => window.__neu, null, { timeout: 20000 }).catch(() => {});
    if (langsam) { await p.waitForTimeout(1900); await p.evaluate(() => HFHShell.reloadFrames()); }
    await p.waitForFunction(() => !document.querySelector("#load.on"), null, { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(1200);
    const h = await p.evaluate(() => location.hash.slice(1)), t = await p.frames().find(f => f.url().includes(`/${id}/`)).evaluate(() => { const e = document.querySelector('.snav [data-tab][aria-current], .snav [data-tab][aria-selected="true"]'); return e && e.dataset.tab; });
    const gut = h === seite && t === tab; if (!gut) bad++; console.log(`${gut ? "ok  " : "FEHLER "} ${seite}, Konto-Abgleich ${ms} ms nach dem Laden${langsam ? ", langsames Netz und gleich noch einmal" : ""}: ${h}, Menü „${t}“`); await c.close();
  };
  await Promise.all([video(), ...[["peak/resonance", "reso", "peak"], ["me/save", "me", "save"]].map(async x => { for (const ms of [20, 110]) await abgleich(...x, ms); await abgleich(...x, 20, true); })]);
  await b.close(); server.close(); console.log(bad ? `\n${bad} Fehler` : "\nalles ok"); process.exit(bad ? 1 : 0);
})();
