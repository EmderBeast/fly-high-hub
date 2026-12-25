/* „Nur meine Karten“ (hub/meine.js) in den Tierlisten, bei „Bestes Team je Spieler“, Potentials und Resonanz. node tools/hub/meine-test.cjs [hub-root]   (braucht playwright, rund 25 s) */
"use strict";
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, "..", "..")), TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? "ok  " : "FEHLER ") + t); };
const srv = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(s); });
const CARDS = (() => { const w = {}; new Function("window", fs.readFileSync(path.join(ROOT, "me/data.js"), "utf8"))(w); return w.HFHME.cards; })();   // [Name, Seltenheit, …]
// N und R zählen wie auf „Für dich“ mit, solange sie niemand abwählt
const EIGENE = [5601, 5503, 5205, 5303, 5601, 1105];
// jede Liste: Adresse, eine Karte darin, ihre Nummer, im CC-Simulator die Unterseite
const LISTEN = { "CC-Tierliste": ["/cc/index.html", "#side .tl-row [data-tl2c]", "tl2c", "tier"], "Bestes Team je Spieler": ["/cc/index.html", "#side [data-ptc]", "ptc", "pteam"], "Peak-Tierliste": ["/peak/index.html", ".tl-row [data-tlc]", "tlc"],
  "Potentials": ["/pot/index.html", "#list [data-id]", "id"], "Resonanz": ["/reso/index.html", "#list [data-id]", "id"] };
(async () => {
  await new Promise(r => srv.listen(0, "127.0.0.1", r)); const B = `http://127.0.0.1:${srv.address().port}`, b = await chromium.launch(), fehler = [];
  const neu = async (chars, w = 390) => { const c = await b.newContext({ viewport: { width: w, height: 844 }, locale: "de-DE", serviceWorkers: "block" }); await c.route(u => !u.href.startsWith(B) && /^http/.test(u.protocol), r => r.abort());
    await c.addInitScript(o => { try { if (!localStorage.getItem("hfh:lang")) { localStorage.setItem("hfh:lang", "de"); localStorage.setItem("peak.tab", '"tier"'); localStorage.setItem("hfh:own", JSON.stringify({ v: 1, t: 1, chars: o })); } } catch (e) {} }, chars); return c; };
  const da = async (p, [, karte, , tab]) => { if (tab) { await p.waitForFunction(() => window.HFH && HFH.ccApi && HFH.ccApi().S, null, { timeout: 60000 }); await p.evaluate(t => HFH.ccApi().setNav(t), tab); } await p.waitForSelector(karte, { state: "attached", timeout: 60000 }); };
  const auf = async (c, L) => { const [url] = L, p = await c.newPage(); p.on("pageerror", e => fehler.push(url + ": " + e.message)); await p.goto(B + url); await da(p, L); await p.waitForSelector('[data-meine="1"]', { timeout: 20000 }); return p; };
  const ids = (p, [, karte, k]) => p.evaluate(([s, k]) => [...new Set([...document.querySelectorAll(s)].map(x => +x.dataset[k]))], [karte, k]), an = p => p.getAttribute('[data-meine="1"]', "aria-pressed");

  const c = await neu(EIGENE);
  for (const [name, L] of Object.entries(LISTEN)) {
    const p = await auf(c, L), alle = await ids(p, L), meine = alle.filter(i => EIGENE.includes(i) || /^[NR]$/.test(CARDS[i][1])), knopf = await p.innerText('[data-meine="1"]');
    await p.click('[data-meine="1"]'); const jetzt = await ids(p, L);
    ok(alle.length > 40 && meine.length > 1 && jetzt.length === meine.length && jetzt.every(i => meine.includes(i)) && knopf === `Nur meine (${meine.length})` && await an(p) === "true", `${name}: ${alle.length} Karten, „${knopf}“ zeigt ${jetzt.length}`);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.activeElement.dataset.meine === "1"), `${name}: passt aufs Handy, der Knopf behält den Fokus`);
    await p.reload(); await da(p, L); await p.waitForSelector('[data-meine="1"][aria-pressed="true"]', { timeout: 60000 }); ok((await ids(p, L)).length === meine.length, `${name}: die Wahl gilt nach dem Neuladen noch`);
    await p.click('[data-meine="0"]'); ok((await ids(p, L)).length === alle.length, `${name}: „Alle Karten“ zeigt wieder alle`); await p.close();
  }
  { const p = await auf(c, LISTEN.Potentials); await p.click('[data-meine="1"]'); const q = await auf(c, LISTEN.Resonanz); ok(await an(q) === "true", "eine Wahl für alle Listen");
    await p.evaluate(() => localStorage.setItem("hfh:own", JSON.stringify({ v: 1, t: Date.now(), chars: [5601] }))); await q.waitForFunction(() => document.querySelectorAll("#list [data-id]").length === 1, null, { timeout: 5000 }).catch(() => {}); ok((await ids(q, LISTEN.Resonanz)).join() === "5601", "in einem anderen Fenster eingetragen: Die Liste zieht nach");
    const fremd = 5103; await q.goto("about:blank"); await q.goto(B + "/reso/index.html?c=" + fremd); await q.waitForSelector(`#list [data-id="${fremd}"]`, { timeout: 20000 }).catch(() => {}); ok((await ids(q, LISTEN.Resonanz)).includes(fremd), "ein Link auf eine Karte, die man nicht hat, zeigt sie trotzdem"); }

  // dasselbe Fenster: Im CC-Simulator kommt eine Karte dazu, ohne Neuladen
  { const p = await auf(await neu(EIGENE, 1280), LISTEN["CC-Tierliste"]); await p.click('[data-meine="1"]'); const vor = await ids(p, LISTEN["CC-Tierliste"]); await p.evaluate(() => { HFHBesitz.setze([5501], true); HFH.ccApi().setNav("lineup"); HFH.ccApi().setNav("tier"); });
    const nach = await ids(p, LISTEN["CC-Tierliste"]); ok(!vor.includes(5501) && nach.includes(5501) && nach.length === vor.length + 1 && await p.innerText('[data-meine="1"]') === `Nur meine (${nach.length})`, "im selben Fenster eingetragen: Die Liste kennt die Karte beim nächsten Öffnen"); await p.close(); }

  const l = await neu([]); for (const name of ["CC-Tierliste", "Potentials"]) { const p = await auf(l, LISTEN[name]), n = (await ids(p, LISTEN[name])).length; await p.click('[data-meine="1"]');
    ok((await ids(p, LISTEN[name])).length === n && await an(p) === "false" && await p.getAttribute('a[href="/#scan/account"]', "target") === "_top", `${name} ohne eigene Karten: Die Liste bleibt, daneben steht, wo man sie einträgt`); await p.close(); }
  ok(!fehler.length, "keine JavaScript-Fehler " + fehler.slice(0, 3).join(" | "));
  await b.close(); srv.close(); console.log(bad ? `${bad} Fehler` : "Alles ok"); process.exit(bad ? 1 : 0);
})();
