/* Leiste unten am Handy und die Übersicht „Ich“ (hub/shell.js, hub/shell.css), im echten Browser (24.12.2026, Emder: „Neue Leiste in beiden“).
   node tools/hub/leiste-test.cjs [hub-root]   (braucht playwright, rund 45 s)

   - fünf Punkte: Start, CC, „Mein Team“, Peak, Ich. Der runde Knopf steht genau in der Mitte, ragt 18 px heraus und lässt sich dort antippen
   - jeder Punkt führt auf seine Seite und leuchtet dort, auch auf den Seiten darunter; steht die Seite nicht in der Leiste, leuchtet „Start“
   - noch einmal auf denselben Punkt getippt: nach oben. Wer CC oder Peak ausblendet, bekommt dort den nächsten Bereich, die Mitte bleibt
   - „Ich“: bestes Team, Karten, Sparplan, Konto (an- und abgemeldet), Anpassen und Sprache; der Team Builder steht im Menü ☰
   - in der Android-App ab 2.7 (Kennung „Leiste/1“) kommt die Leiste von der App: der Hub zeichnet seine nie, auch nicht im ersten Bild
   - was in CC und Peak unten festklebt, liegt nicht unter dem runden Knopf, im Match ragt er gar nicht heraus
   - am PC gibt es keine Leiste unten. Schrift in hell und dunkel gut lesbar, Peaks Schnellwahl liegt oben statt als zweite Leiste darüber */
"use strict";
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, "..", ".."));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".webmanifest": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
let bad = 0; const ok = (c, t, mehr = "") => { if (!c) bad++; console.log((c ? "ok  " : "FEHLER ") + t + (c || !mehr ? "" : "\n       " + mehr)); };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": TYPES[path.extname(f).toLowerCase()] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
});
const warte = ms => new Promise(f => setTimeout(f, ms));
const hell = c => { const v = c.map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
const kontrast = (a, b) => { const [x, y] = [hell(a), hell(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };

(async () => {
  await new Promise(f => server.listen(0, "127.0.0.1", f)); const BASE = `http://127.0.0.1:${server.address().port}`, b = await chromium.launch();
  const auf = async (adr, { w = 390, h = 844, ls = {}, ua, api } = {}) => {
    const handy = w < 900, c = await b.newContext(Object.assign({ viewport: { width: w, height: h }, isMobile: handy, hasTouch: handy, serviceWorkers: "block" }, ua ? { userAgent: ua } : {}));
    await c.addInitScript(ls => { for (const k in ls) if (localStorage.getItem(k) === null) localStorage.setItem(k, ls[k]); }, ls);
    await c.route(u => u.hostname !== "127.0.0.1" && /^https?:/.test(u.protocol), r => r.abort());
    if (api) await c.route(u => u.pathname.startsWith("/api/"), r => { const k = Object.keys(api).find(k => new URL(r.request().url()).pathname.endsWith(k)); return k ? r.fulfill({ json: api[k] }) : r.fulfill({ status: 404, body: "" }); });
    const p = await c.newPage(); p.fehler = []; p.on("pageerror", e => p.fehler.push(e.message)); p.zu = () => c.close();
    p.fertig = async h => { await p.waitForFunction(x => location.hash === "#" + x && !document.getElementById("load").classList.contains("on"), h, { timeout: 15000 }).catch(() => {}); await warte(300); return p.evaluate(() => location.hash.slice(1)); };
    p.leiste = () => p.evaluate(() => [...document.querySelectorAll("#bottom > *")].map(e => { const r = e.getBoundingClientRect(); return { h: (e.getAttribute("href") || "").slice(1), cur: e.classList.contains("cur"), ac: e.getAttribute("aria-current") || "", t: e.textContent.trim(), x: r.x + r.width / 2, w: r.width, voll: e.scrollWidth <= e.clientWidth + 1 }; }));
    p.an = async () => (await p.leiste()).filter(x => x.cur).map(x => x.h + (x.ac ? "" : " (nur hell)")).join();
    await p.goto(BASE + "/#" + adr); await p.fertig(adr); return p;
  };
  const FUENF = "wiki/home cc-home me/for-you peak-home me";

  const form = async w => {
    const p = await auf("wiki/home", { w }), L = await p.leiste(), k = await p.evaluate(() => { const i = document.querySelector("#bottom .mid i"), r = i.getBoundingClientRect(), n = document.getElementById("bottom").getBoundingClientRect(), t = document.elementFromPoint(r.x + r.width / 2, r.y + 4); return { mitte: r.x + r.width / 2, breit: r.width, hoch: n.top - r.top, tipp: !!t && !!t.closest("#bottom .mid"), rest: innerHeight - n.bottom }; });
    ok(L.map(x => x.h).join(" ") === FUENF && L.every(x => x.voll && x.w >= 60), `${w} px: fünf Punkte, jede Beschriftung passt`, JSON.stringify(L));
    ok(Math.abs(k.mitte - w / 2) < 1 && k.breit >= 48 && Math.abs(k.hoch - 18) <= 2 && k.tipp && !k.rest, `${w} px: der runde Knopf steht in der Mitte, ragt ${Math.round(k.hoch)} px heraus und nimmt dort den Tipp an`, JSON.stringify(k)); await p.zu();
  };
  const wege = async () => {
    const p = await auf("wiki/home", { ls: { "hfh:lang": "de" } }), r = []; ok((await p.leiste()).map(x => x.t).join() === "🏠Start,🏐CC,✨Mein Team,🏔️Peak,👤Ich", "deutsche Namen", (await p.leiste()).map(x => x.t).join());
    for (const h of ["cc-home", "me/for-you", "peak-home", "me", "wiki/home"]) { await p.locator(`#bottom a[href="#${h}"]`).tap(); r.push(await p.fertig(h) + "=" + await p.an()); }
    ok(r.every(x => x.split("=")[0] === x.split("=")[1]), "jeder Punkt führt auf seine Seite und leuchtet dort", r.join(" | "));
    const erwartet = { "cc/lineup": "cc-home", "cc/tierlist": "cc-home", "cc/potentials": "cc-home", "peak/meta": "peak-home", "peak/tierlist": "peak-home", "me/save": "me", "me/compare": "me", "scan/account": "me", "wiki/players": "wiki/home (nur hell)", "pulls": "wiki/home (nur hell)" }, ist = {};
    for (const h in erwartet) { await p.evaluate(x => { location.hash = x; }, h); await p.waitForFunction(x => location.hash.startsWith("#" + x), h); await warte(500); ist[h] = await p.an(); }
    ok(Object.keys(erwartet).every(h => ist[h] === erwartet[h]), "auch auf den Seiten darunter leuchtet der richtige Punkt", JSON.stringify(ist)); ok(!p.fehler.length, "keine Skriptfehler", p.fehler.join(" | ")); await p.zu();
  };
  const nochmal = async () => {   // zweiter Tipp: nach oben, ohne Schritt im Verlauf
    const p = await auf("me"), hoehe = () => p.evaluate(() => { const a = document.getElementById("area"); return a.classList.contains("on") ? a.scrollTop : document.querySelector("#main iframe.on").contentWindow.scrollY; }), n = await p.evaluate(() => history.length);
    const bis = async f => { let y; for (let i = 0; i < 100 && !f(y = await hoehe()); i++) await warte(100); return y; }, oben = y => y === 0;   // auf einem vollen Rechner dauern Laden und Scrollen länger
    await p.evaluate(() => { document.getElementById("area").scrollTop = 400; }); const y = await hoehe(); await p.locator('#bottom a[href="#me"]').tap(); const y1 = await bis(oben);
    await p.locator('#bottom a[href="#wiki/home"]').tap(); await p.fertig("wiki/home"); await p.waitForFunction(() => { const w = document.querySelector("#main iframe.on").contentWindow; w.scrollTo(0, 700); return w.scrollY === 700; }); const z = await hoehe(); await p.locator('#bottom a[href="#wiki/home"]').tap(); const z1 = await bis(oben);
    ok(y > 100 && y1 === 0 && z === 700 && z1 === 0 && await p.evaluate(() => history.length) === n + 1, "noch einmal auf denselben Punkt getippt: nach oben, kein eigener Schritt", [y, y1, z, z1].join(" ")); await p.zu();
  };
  const ausgeblendet = async () => {   // eigene Ansicht ohne alle CC-Seiten: der nächste Bereich rückt nach
    const p = await auf("wiki/home"), cc = await p.evaluate(() => [...document.querySelectorAll('#side .area[data-a="cc-home"] li a')].map(a => a.getAttribute("href").slice(1))); await p.zu();
    const alle = [...cc, "cc/lineup", "cc/meta", "cc/ai-coach", "cc/inventory", "cc/best-team", "pot/perfect", "reso/cc", "scan/team", "wiki/cc-videos", "wiki/club-contest", "cc/potential-calculator", "cc/tierlist"];
    const q = await auf("wiki/home", { ls: { "hfh:ui": JSON.stringify({ view: "custom", customSet: true, hide: alle }), "hfh:pro": "0" } }), L = await q.leiste();
    ok(L.map(x => x.h).join(" ") === "wiki/home cards me/for-you peak-home me" && Math.abs(L[2].x - 195) < 1, `CC ausgeblendet: „${L[1].t}“ rückt nach, die Mitte bleibt`, L.map(x => x.h).join(" ")); await q.zu();
  };
  const ich = async () => {
    const p = await auf("me", { ls: { "hfh:lang": "de" } }), da = await p.evaluate(() => ({ h: [...document.querySelectorAll("#area a.card")].map(a => a.getAttribute("href").slice(1)), haupt: document.querySelectorAll("#area .h-btn.main").length, konto: document.querySelectorAll("#area [data-acct]").length, breit: document.getElementById("area").scrollWidth <= innerWidth }));
    ok(da.h.join(" ") === "me/for-you scan/account me/save me/pick scan/pots me/club me/leaderboard" && da.haupt === 1 && !da.konto && da.breit, "„Ich“: eine Hauptaktion, darunter Karten, Sparplan, SP-Auswahl und der Rest; ohne Konto-Dienst kein leerer Kasten", JSON.stringify(da));
    await p.locator("#area button.prefOpen").tap(); await warte(400); ok(await p.evaluate(() => document.getElementById("prefs").classList.contains("on")), "„Anpassen“ öffnet die Einstellungen"); await p.goBack(); await warte(400); ok(await p.evaluate(() => !document.getElementById("prefs").classList.contains("on") && location.hash === "#me"), "Zurück schließt sie, „Ich“ bleibt");
    await p.locator("#area .langSel").selectOption("en"); await warte(600); ok((await p.evaluate(() => document.querySelector("#area h1").textContent)).includes("Me") && (await p.leiste())[2].t === "✨My team", "Sprache umstellen: Übersicht und Leiste sind gleich englisch");
    await p.locator("#menuBtn").tap(); await warte(400); ok(await p.evaluate(() => [...document.querySelectorAll('#side > a[href="#wiki/team-builder"]')].some(e => e.getClientRects().length)), "der Team Builder steht im Menü ☰ gleich oben, nicht erst unter „Mehr“"); ok(!p.fehler.length, "„Ich“: keine Skriptfehler", p.fehler.join(" | ")); await p.zu();
    const alt = await auf("me/for-you"); ok(await alt.evaluate(() => { const f = document.querySelector("#main iframe.on"); return f.id === "panel-me" && f.contentWindow.location.hash === "#for-you"; }), "#me/for-you öffnet weiter „Für dich“, nicht die Übersicht"); await alt.zu();
  };
  const konto = async () => {
    const weg = await auf("me", { api: { "/acct/me": { on: true } }, ls: { "hfh:lang": "de" } }), t = await weg.evaluate(() => (document.querySelector("#area [data-acct]") || {}).textContent || ""); await weg.locator("#area [data-acct]").tap(); await warte(400);
    ok(/Mit Discord anmelden/.test(t) && /Freiwillig/.test(t) && await weg.evaluate(() => !!document.querySelector('[aria-labelledby="acctT"]')), "abgemeldet: „Ich“ bietet die Anmeldung an und sagt, dass sie freiwillig ist", t); await weg.zu();
    const da = await auf("me", { api: { "/acct/me": { on: true, user: { id: "1", name: "Kapitän <b>" } }, "/acct/sync": { rev: 1, since: 0, ok: true, items: [] }, "/acct/backups": { backups: [] } }, ls: { "hfh:lang": "de" } }); await da.waitForFunction(() => /abgeglichen: \d/.test((document.querySelector("#area [data-acct]") || {}).textContent), null, { timeout: 5000 }).catch(() => {});
    const u = await da.evaluate(() => (document.querySelector("#area [data-acct]") || {}).textContent || "");
    ok(u.includes("Kapitän <b>") && /Zuletzt abgeglichen: \d/.test(u), "angemeldet: Name und letzter Abgleich, der Name kommt als Text", u);
    // Der Abgleich läuft alle 90 Sekunden: nur die Karte bekommt die neue Zeit, die Sprachliste daneben bleibt offen und behält den Fokus
    const n = await da.evaluate(async () => { const s = document.querySelector("#area .langSel"), alt = document.querySelector("#area [data-acct]").textContent, c = HFHAccount.card; s.focus(); HFHAccount.card = () => c().replace(/abgeglichen: [^<]*/, "abgeglichen: gleich"); dispatchEvent(new Event("hfh:acct")); dispatchEvent(new Event("hfh:acct"));
      const k = document.querySelector("#area [data-acct]").textContent; return { da: document.activeElement === s && s.isConnected, neu: k !== alt && k.includes("gleich"), text: k }; });
    ok(n.da && n.neu, "beim Abgleichen ändert sich nur die Karte, die Sprachliste daneben bleibt stehen", JSON.stringify(n)); await da.zu();
  };
  const ohneSeite = async () => {   // zuletzt „Für dich“ offen, gestartet ohne Adresse: #me hieße „Ich“, und der Tipp darauf täte nichts
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: "block" }), p = await c.newPage(); await c.addInitScript(() => localStorage.setItem("hfh3in1:tab", "me"));
    await c.route(u => u.pathname === "/me/", async r => { await warte(1500); await r.continue(); }); await p.goto(BASE + "/?app=1"); await p.waitForFunction(() => document.querySelector("#bottom .mid")); await warte(500);
    const a = await p.evaluate(() => location.hash); await p.locator('#bottom a[href="#me"]').tap(); await warte(500); const z = await p.evaluate(() => location.hash + (document.querySelector("#area.on") ? " Übersicht" : ""));
    ok(a === "#me/for-you" && z === "#me Übersicht", "gestartet, während „Für dich“ noch lädt: die Adresse ist schon genau, „Ich“ öffnet sich", a + " | " + z); await c.close();
  };
  const unten = async () => {   // was in den Apps unten festklebt, liegt nicht unter dem runden Knopf
    const p = await auf("cc/lineup"), f = p.frames().find(f => /\/cc\//.test(f.url())); await f.locator("#sbPick").tap({ timeout: 20000 }); await f.waitForSelector("#psel .pscard"); await warte(700);
    const r = await f.evaluate(() => { const y = innerHeight - 22; return { frei: [...document.querySelectorAll("#psel .pscard")].every(e => e.getBoundingClientRect().bottom <= y), toast: (() => { const t = document.createElement("div"); t.className = "toast"; t.textContent = "x"; document.body.append(t); const b = t.getBoundingClientRect().bottom; t.remove(); return b <= y; })() }; });
    ok(r.frei && r.toast, "CC: Spielerauswahl und Hinweise bleiben über dem runden Knopf", JSON.stringify(r));
    await p.setViewportSize({ width: 896, height: 414 }); await warte(300);   // breites Handy quer: beim Potential-Bestand klebte die Leiste sonst ganz unten
    const iv = await f.evaluate(() => { const a = document.querySelector(".app"), e = document.createElement("div"), v = [a.dataset.tab, a.dataset.ivt]; a.dataset.tab = "inv"; a.dataset.ivt = "pot"; e.className = "iv-bar"; a.append(e); const b = getComputedStyle(e).bottom; e.remove(); a.dataset.tab = v[0]; if (v[1]) a.dataset.ivt = v[1]; else delete a.dataset.ivt; return b; });
    ok(parseFloat(iv) >= 22, "CC: auch beim Potential-Bestand am quer gehaltenen Handy", iv); await p.zu();
  };
  const match = async () => {   // im Match liegt unten die Spielerleiste: der runde Knopf ragt nicht hinein, quer weichen die Leisten ganz
    const p = await auf("peak/lineup", { ls: { "hfhpk:tutauto": "0" } }), f = p.frames().find(f => /\/peak\//.test(f.url())), lage = () => p.evaluate(() => { const k = document.querySelector("#bottom .mid i").getBoundingClientRect(), m = document.querySelector("#main iframe.on").getBoundingClientRect(); return { ragt: Math.round(m.bottom - k.top), hoch: Math.round(m.height), unten: Math.round(innerHeight - m.bottom) }; });
    const a = await lage(); await f.locator("#sbPlay").tap({ timeout: 20000 }); await f.waitForSelector("#play .g-strip"); await warte(300); const m = await lage(); await p.setViewportSize({ width: 844, height: 390 }); await warte(400); const q = await lage(); await p.setViewportSize({ width: 390, height: 844 });
    await f.evaluate(() => HFH.PKPLAY.close()); await warte(300); const z = await lage(); ok(a.ragt >= 16 && m.ragt <= 0 && q.hoch === 390 && !q.unten && z.ragt === a.ragt, "Peak-Match: der runde Knopf ragt nicht hinein, quer gehört dem Feld der ganze Bildschirm, danach alles wie vorher", JSON.stringify([a, m, q, z]));
    // mitten im Match neu geladen (Hinweis „Neue Daten von einem anderen Gerät“): das Match ist weg, die Leisten sind wieder da
    await f.locator("#sbPlay").tap(); await f.waitForSelector("#play .g-strip"); await p.setViewportSize({ width: 844, height: 390 }); await p.evaluate(() => HFHShell.reloadFrames()); await warte(300); await p.waitForFunction(() => !document.getElementById("load").classList.contains("on"), null, { timeout: 20000 });
    const n = await p.evaluate(() => ({ merker: "spielt" in document.querySelector("#main iframe.on").dataset, unten: document.getElementById("bottom").getClientRects().length, oben: document.getElementById("top").getClientRects().length })); ok(!n.merker && n.unten && n.oben, "mitten im Match neu geladen: die Leisten sind wieder da", JSON.stringify(n)); await p.zu();
  };
  const app = async () => {   // Kennung der App ab 2.7: keine Leiste, schon im ersten Bild, der Platz gehört der Seite
    const UA = "Mozilla/5.0 (Linux; Android 14; SM-S911B) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/141.0.0.0 Mobile Safari/537.36 FlyHighHubApp/2.";
    const neu = await auf("wiki/home", { ua: UA + "7.0 Leiste/1" }), alt = await auf("wiki/home", { ua: UA + "6.1" }), sag = p => p.evaluate(() => { const m = document.querySelector("main#main").getBoundingClientRect(); return [getComputedStyle(document.getElementById("bottom")).display, Math.round(innerHeight - m.bottom), document.documentElement.getAttribute("data-leiste") || "-"].join(); });
    ok(await sag(neu) === "none,0,app" && await sag(alt) === "flex,58,-", "App ab 2.7: der Hub zeigt keine eigene Leiste, davor schon", [await sag(neu), await sag(alt)].join(" | "));
    const kopf = fs.readFileSync(path.join(ROOT, "index.html"), "utf8"); ok(kopf.indexOf("data-leiste") > 0 && kopf.indexOf("data-leiste") < kopf.indexOf("<body"), "das Merkmal steht vor dem ersten Bild fest"); await neu.zu(); await alt.zu();
  };
  const pc = async () => { const p = await auf("me", { w: 1280, h: 720 }); ok(await p.evaluate(() => getComputedStyle(document.getElementById("bottom")).display === "none" && !!document.querySelector("#area.on .card.main") && !document.querySelector('#bar [data-a="me"]')), "PC: keine Leiste unten, #me geht trotzdem, das Menü oben bleibt, wie es ist"); await p.zu(); };
  const farben = async t => {
    const p = await auf("wiki/home", { ls: { "hfh:ui": JSON.stringify({ theme: t }) } }), f = await p.evaluate(() => { const n = (e, k) => getComputedStyle(e)[k].match(/[\d.]+/g).slice(0, 3).map(Number), bar = n(document.getElementById("bottom"), "backgroundColor"); return [...document.querySelectorAll("#bottom a")].map(a => [a.textContent, n(a, "color"), bar]); });
    const k = f.map(([t, a, b]) => t + " " + kontrast(a, b).toFixed(1)); ok(f.every(([, a, b]) => kontrast(a, b) >= 4.5), `${t}: alle fünf Beschriftungen gut lesbar (${k.join(", ")})`); await p.zu();
  };
  const peak = async () => {
    const p = await auf("peak/meta"), f = p.frames().find(f => /\/peak\//.test(f.url())); await f.waitForSelector(".pk-bnav button"); const r = await f.evaluate(() => { const n = document.querySelector(".pk-bnav"), q = n.getBoundingClientRect(), h = document.querySelector(".hbar, h1").getBoundingClientRect(); return { oben: q.top, hoch: q.height, frei: h.top >= q.bottom - 1, voll: [...n.children].every(e => e.scrollWidth <= e.clientWidth + 1), sprung: parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) >= q.height }; });
    ok(!r.oben && r.hoch < 50 && r.frei && r.voll && r.sprung, "Peak: die Schnellwahl liegt oben und verdeckt nichts", JSON.stringify(r)); await f.locator(".pk-bnav button").nth(1).tap(); await warte(500); ok(await p.evaluate(() => location.hash) === "#peak/lineup", "sie wechselt weiter die Seite", await p.evaluate(() => location.hash)); await p.zu();
  };

  const L = [match, unten, () => form(360), () => form(390), () => form(820), wege, nochmal, ausgeblendet, ich, konto, ohneSeite, app, pc, () => farben("hall"), () => farben("light"), peak], NUR = process.env.NUR; let i = 0;
  await Promise.all([0, 1, 2, 3].map(async () => { while (i < L.length) { const k = i++; if (NUR && !NUR.split(",").includes(String(k))) continue; try { await L[k](); } catch (e) { ok(false, `Teil ${k} bricht ab`, e.message.slice(0, 400)); } } }));
  await b.close(); server.close(); console.log(bad ? `\n${bad} Fehler` : "\nalles gut"); process.exit(bad ? 1 : 0);
})();
