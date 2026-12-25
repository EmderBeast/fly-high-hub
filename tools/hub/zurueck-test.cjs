/* „Zurück“ mit der echten Taste des Browsers, zweiter Teil (24.12.2026): Match in CC und Peak, Links im Wiki, Seitenwechsel in CC und Peak.
   node tools/hub/zurueck-test.cjs [hub-root]   (braucht playwright, rund 30 s; nur einzelne Teile: NUR=cc,links)

   page.goBack() von Playwright geht immer genau einen Eintrag zurück. Die Taste von Chrome überspringt dagegen Einträge, die eine Seite ohne Berührung angelegt hat,
   und führt dann auf einmal aus dem Hub hinaus. Darum drückt hier eine kleine Erweiterung die echte Taste (chrome.tabs.goBack tut dasselbe wie der Knopf).

   - ein laufendes Match fragt nach, in CC und in Peak, auch das zweite nach einem Ausflug auf eine andere Seite (hub/wache.js). Danach geht es ohne leeren Schritt weiter,
     auch wenn man mit offenem Match mehrmals weg war
   - läuft der letzte Ballwechsel noch, kommt erst das Ergebnis und dann der Weg hinaus
   - ein Fenster in CC und in Peak schließt sich, die Seite bleibt
   - ein Link im Wiki führt auch nach dem Neuladen und nach einem früheren „Zurück“ wieder zur Seite davor (HFHShell.geh)
   - wechseln CC oder Peak selbst die Seite („← Aufstellung“, Schnellwahl), ziehen Adresse und Titel mit, und „Zurück“ führt wieder her */
"use strict";
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), os = require("os"), path = require("path");
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, "..", "..")), warte = ms => new Promise(f => setTimeout(f, ms));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".webmanifest": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".wasm": "application/wasm" };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": TYPES[path.extname(f).toLowerCase()] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
});
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "zurueck-")), ext = path.join(tmp, "taste"); fs.mkdirSync(ext);
fs.writeFileSync(path.join(ext, "manifest.json"), JSON.stringify({ manifest_version: 3, name: "Zurueck", version: "1", permissions: ["tabs"], background: { service_worker: "bg.js" } }));
fs.writeFileSync(path.join(ext, "bg.js"), "self.zurueck = async () => { const [t] = await chrome.tabs.query({ active: true, lastFocusedWindow: true }); await chrome.tabs.goBack(t.id).catch(() => 0); };");

let bad = 0, n = 0; const ok = (c, t, mehr) => { if (!c) bad++; console.log((c ? "ok  " : "FEHLER ") + t + (c || !mehr ? "" : "\n       " + mehr)); };
(async () => {
  await new Promise(f => server.listen(0, "127.0.0.1", f)); const BASE = `http://127.0.0.1:${server.address().port}`;
  const auf = async adr => {
    const c = await chromium.launchPersistentContext(path.join(tmp, "p" + ++n), { channel: "chromium", headless: true, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, args: ["--disable-extensions-except=" + ext, "--load-extension=" + ext] });
    const taste = c.serviceWorkers()[0] || await c.waitForEvent("serviceworker"), p = c.pages()[0]; p.fehler = []; p.on("pageerror", e => p.fehler.push(e.message.slice(0, 200)));
    await c.addInitScript(() => { try { localStorage.setItem("hfhcc:tutauto", "0"); } catch (e) {} });   // die Einführung in CC geht hier nicht von selbst auf
    await c.route(u => u.hostname !== "127.0.0.1" && /^https?:/.test(u.protocol), r => r.abort());
    p.ende = () => c.close(); p.app = id => p.frames().find(f => f.url().includes(`/${id}/`));
    // wo: Adresse des Hubs, was im Match offen ist. Steht der Browser nicht mehr im Hub, seine Adresse
    p.wo = async () => !p.url().startsWith(BASE) ? p.url() : p.evaluate(() => { let m = ""; try { const d = document.querySelector("#main iframe.on").contentDocument, s = d.getElementById("play") && d.getElementById("plSheet"); m = !s ? "" : s.hidden ? " Match" : s.querySelector(".end") ? " Ergebnis" : " fragt"; } catch (e) {} return location.hash.slice(1) + m; });
    p.bis = async soll => { let w = ""; for (let i = 0; i < 80; i++) { w = await p.wo().catch(() => ""); if (w === soll) break; await warte(100); } return w; };
    p.zurueck = async soll => { await warte(300); await taste.evaluate(() => zurueck()); const w = await p.bis(soll); await warte(300); return w === soll ? await p.wo() : w; };   // noch einmal gelesen: bleibt es dort?
    p.geh = async h => { await p.touchscreen.tap(225, 24); await p.evaluate(h => { location.hash = h; }, h); await p.bis(h); await p.waitForFunction(() => document.querySelector("#area.on") || !document.getElementById("load").classList.contains("on")); await warte(400); };
    await p.goto(BASE + "/#" + adr); await p.waitForFunction(() => document.querySelector("#main iframe.on, #area.on") && !document.getElementById("load").classList.contains("on")); await warte(600); return p;
  };
  const weg = async (p, soll) => { const r = []; for (const s of soll) r.push(await p.zurueck(s)); return r; }, wieGewollt = (r, soll) => [r.join() === soll.join(), r.join("  >  ") + "   statt   " + soll.join("  >  ")];

  // ---------- Match: das erste mit dem Knopf verlassen, woanders hin, wieder her, das zweite fragt genauso nach ----------
  const match = async id => {
    const p = await auf("wiki/players"), name = id === "cc" ? "CC" : "Peak", ort = id === "cc" ? "cc/meta" : "peak/lineup"; await p.geh(ort); const f = p.app(id);
    const spiel = async () => { const k = f.locator("#sbPlay"); await k.waitFor({ timeout: 15000 }); await k.tap(); return p.bis(ort + " Match"); }, raus = async () => { await f.locator("#cfEx").tap(); return p.bis(ort); };
    await spiel(); let soll = [ort + " fragt", ort + " Match", ort + " fragt"], [gut, mehr] = wieGewollt(await weg(p, soll), soll); ok(gut, `${name}: „Zurück“ im Match fragt nach, das nächste spielt weiter, das dritte fragt wieder`, mehr);
    await raus(); await warte(300); await p.geh("wiki/codes"); await p.geh(ort); await spiel();
    soll = [ort + " fragt"]; [gut, mehr] = wieGewollt(await weg(p, soll), soll); ok(gut, `${name}: auch das zweite Match fragt nach, nachdem man zwischendurch woanders war`, mehr);
    await raus(); soll = ["wiki/codes", ort, "wiki/players"]; [gut, mehr] = wieGewollt(await weg(p, soll), soll); ok(gut, `${name}: nach dem Match führt jedes „Zurück“ genau eine Seite zurück`, mehr);
    // Mehrmals mit offenem Match weg und mit „Zurück“ wieder da: Jedes Mal bleibt ein Eintrag des Fensters liegen. Ist das Match zu, überspringt ein „Zurück“ alle
    await p.geh(ort); await spiel(); const r = await weg(p, [ort + " fragt"]); for (const h of ["cc-home", "wiki/codes"]) { await p.geh(h); r.push(...await weg(p, [ort + " fragt"])); }
    await raus(); r.push(...await weg(p, ["wiki/players"])); [gut, mehr] = wieGewollt(r, [ort + " fragt", ort + " fragt", ort + " fragt", "wiki/players"]); ok(gut, `${name}: mit offenem Match zweimal weg und wieder da, nach dem Verlassen führt ein „Zurück“ zur Seite davor`, mehr);
    // Jetzt mit „Zurück“ weg gewesen und wieder da: Der Eintrag des Browsers kennt den Rahmen nicht mehr, „Zurück“ muss im Match trotzdem ankommen (replaceState in hub/wache.js).
    // Der letzte Ballwechsel läuft noch auf dem Feld, gerechnet ist das Match schon zu Ende: hier nach sechs Entscheidungen statt nach einem ganzen Match
    await p.geh(ort); await f.evaluate(id => { const K = id === "cc" ? HFH.Sim : HFH.PvP, alt = K.prototype.runG; K.prototype.runG = function* () { const g = alt.call(this); let r = g.next(); for (let i = 0; i < 6 && !r.done; i++) r = g.next(r.value.def); return id === "cc" ? this.result() : Object.assign(this.A.result(), { pvp: this.result() }); }; }, id);
    await spiel(); await f.locator("#plSet").tap(); await p.bis(ort + " fragt"); soll = [ort + " Match", ort + " Ergebnis", ort, "wiki/players"]; [gut, mehr] = wieGewollt(await weg(p, soll), soll);
    ok(gut, `${name}: „Zurück“ im letzten Ballwechsel schließt erst das offene Blatt, zeigt dann das Ergebnis und verlässt erst danach das Match`, mehr);
    ok(!p.fehler.length, `${name}: keine Skriptfehler`, p.fehler.join(" | ")); await p.ende();
  };
  const fenster = async () => {   // ein Fenster in CC und eins in Peak
    const p = await auf("wiki/players"), r = []; await p.geh("cc/meta"); const cc = p.app("cc"), zahl = f => f.evaluate(() => [...document.querySelectorAll('dialog[open], [role="dialog"], #pmodal > *')].filter(e => e.getClientRects().length).length);
    await cc.locator("#sbPlay").waitFor(); await cc.evaluate(() => { const b = document.createElement("button"); b.id = "probe"; b.textContent = "Fenster"; b.style.cssText = "position:fixed;top:0;left:0;z-index:9999;width:60px;height:44px"; b.onclick = () => { const d = document.createElement("dialog"); d.textContent = "Fenster"; document.body.append(d); d.showModal(); }; document.body.append(b); });
    await cc.locator("#probe").tap(); await warte(400); r.push(await zahl(cc)); r.push(await p.zurueck("cc/meta"), await zahl(cc));
    await p.geh("peak/lineup"); const pk = p.app("peak"); await pk.locator("#sbPlay").waitFor(); await pk.evaluate(() => { document.getElementById("pmodal").innerHTML = "<div>Fenster</div>"; }); await warte(400); r.push(await zahl(pk)); r.push(await p.zurueck("peak/lineup"), await zahl(pk), await p.zurueck("cc/meta"), await p.zurueck("wiki/players"));
    // Langsames Handy: Das Fenster geht mit seinem Knopf zu, und die Seite rechnet danach 2,5 s. Erst dann hört sie vom Eintrag, der wegfiel. Sie bleibt trotzdem, wo sie ist
    await p.geh("cc/meta"); await cc.evaluate(() => { const b = history.back; history.back = function () { history.back = b; b.call(history); const t = Date.now(); while (Date.now() - t < 2500); }; }); await cc.locator("#probe").tap(); await warte(400);
    await cc.evaluate(() => { const d = document.querySelector("dialog[open]"), k = document.createElement("button"); k.id = "zu"; k.textContent = "zu"; k.onclick = () => { d.close(); d.remove(); }; d.append(k); }); await cc.locator("#zu").tap(); await warte(3500); const wo = await p.wo(); ok(wo === "cc/meta", "langsames Handy: Fenster mit seinem Knopf geschlossen, die Seite bleibt", wo);
    ok(r.join() === "1,cc/meta,0,1,peak/lineup,0,cc/meta,wiki/players", "Fenster in CC und Peak: „Zurück“ schließt es, die Seite bleibt, danach geht es Seite für Seite zurück", r.join(" | ")); await p.ende();
  };

  // ---------- Links im Wiki ----------
  const links = async () => {
    const p = await auf("wiki/players"), w = () => p.app("wiki"); await w().locator("#tab-players [data-char]").nth(3).tap(); await p.waitForFunction(() => /^#wiki\/player-/.test(location.hash)); await warte(600); await p.reload(); await p.waitForFunction(() => document.querySelector("#main iframe.on") && !document.getElementById("load").classList.contains("on")); await warte(900);
    const da = await p.wo(), z = await p.zurueck("wiki/players"), r = await p.evaluate(() => document.querySelector("#main iframe.on").contentWindow.location.hash);
    ok(/^wiki\/player-\d+$/.test(da) && z === "wiki/players" && r === "#players", "Karte im Wiki geöffnet, neu geladen: ein „Zurück“ führt zur Liste", [da, z, r].join(" | ")); await p.ende();
    // Von der Karte über „Spieler“ zur Liste, neu geladen, andere Karte auf: der Schritt vor dem Neuladen zählt weiter mit
    const o = await auf("wiki/player-5501"), ow = () => o.app("wiki"); await ow().locator('a[href="#players"]:visible').first().tap(); await o.bis("wiki/players"); await warte(600); await o.reload(); await o.waitForFunction(() => document.querySelector("#main iframe.on") && !document.getElementById("load").classList.contains("on")); await warte(900);
    const karte = ow().locator("#tab-players [data-char]").nth(5), hin = "wiki/player-" + await karte.getAttribute("data-char"); await karte.tap(); const auf5 = await o.bis(hin), w2 = ["wiki/players", "wiki/player-5501"], [gut2, mehr2] = wieGewollt(await weg(o, w2), w2);
    ok(auf5 === hin && gut2, "Karte, Liste, neu geladen, andere Karte: „Zurück“ geht beide Schritte einzeln", auf5 + " | " + mehr2); await o.ende();
    // Gemeldet von der Android-App: Bereich, Wiki, zurück, anderer Bereich, Wiki, dort ein Link. „Events“ blieb stehen, das nächste „Zurück“ übersprang die Startseite
    const q = await auf("cc-home"); await q.geh("wiki/home"); await q.zurueck("cc-home"); await q.geh("peak-home"); await q.geh("wiki/home"); const l = q.app("wiki").locator('a[href="#events"]:visible').first(); await l.scrollIntoViewIfNeeded(); await l.tap(); const an = await q.bis("wiki/events");
    const soll = ["wiki/home", "peak-home", "cc-home"], [gut, mehr] = wieGewollt(await weg(q, soll), soll); ok(an === "wiki/events" && gut, "Link im Wiki nach einem früheren „Zurück“: jede Seite kommt genau einmal", an + " | " + mehr); ok(!p.fehler.length && !q.fehler.length, "Wiki: keine Skriptfehler", p.fehler.concat(q.fehler).join(" | ")); await q.ende();
  };

  // ---------- CC und Peak wechseln selbst die Seite ----------
  const selbst = async () => {
    const p = await auf("wiki/players"), titel = () => p.title(), r = []; await p.geh("cc/inventory"); const t0 = await titel(); await p.app("cc").locator("#sBack").tap(); r.push(await p.bis("cc/lineup"), await titel() !== t0, await p.zurueck("cc/inventory"), await titel() === t0, await p.zurueck("wiki/players"));
    ok(r.join() === "cc/lineup,true,cc/inventory,true,wiki/players", "CC: „← Aufstellung“ nimmt Adresse und Titel mit, „Zurück“ führt wieder her", r.join(" | "));
    const s = []; await p.geh("peak/meta"); const t1 = await titel(); await p.app("peak").locator('.pk-bnav button[data-k="3"]').tap(); s.push(await p.bis("peak/improve"), await titel() !== t1, await p.zurueck("peak/meta"), await titel() === t1, await p.zurueck("wiki/players"));
    ok(s.join() === "peak/improve,true,peak/meta,true,wiki/players", "Peak: die Schnellwahl unten nimmt Adresse und Titel mit, „Zurück“ führt wieder her", s.join(" | ")); ok(!p.fehler.length, "Seitenwechsel: keine Skriptfehler", p.fehler.join(" | ")); await p.ende();
  };

  const T = { cc: () => match("cc"), peak: () => match("peak"), fenster, links, selbst }, NUR = (process.env.NUR || Object.keys(T).join()).split(","), rest = NUR.slice();
  await Promise.all([0, 1, 2].map(async () => { while (rest.length) { const k = rest.shift(); try { await T[k](); } catch (e) { ok(false, `Teil ${k} bricht ab`, e.message.slice(0, 400)); } } }));
  server.close(); fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); console.log(bad ? `\n${bad} Fehler` : "\nalles gut"); process.exit(bad ? 1 : 0);
})();
