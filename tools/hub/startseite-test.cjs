/* Startseite „Marke zuerst“ im echten Browser (24.12.2026, vorher 23.12.). node tools/hub/startseite-test.cjs [hub-root]   (braucht playwright, rund 30 s; NUR=suche,pins davor lässt nur diese Teile laufen)
   Geprüft wird, was die Seite verspricht:
   - am PC (1280 × 720) stehen große Karte, „Jetzt im Spiel“ und alle acht Fragen ohne Scrollen da, am Handy der Hauptknopf; dazu genau EIN gefüllter Hauptknopf
   - drei Balken, der längste oben mit dem Ball, alle maßstabsgetreu; Club Contest und Peak getrennt, die Wahl bleibt nach dem Neuladen
   - „Dein Team“ ist dieselbe Zahl wie in „Für dich“ (HFHSave.overview), auch wenn die Karten erst danach eingetragen werden; ohne komplettes Team steht da, was fehlt
   - die Seite ist kurz, und trotzdem fehlt nichts: jede Reihe unter „Mehr im Hub“ geht auf und zu, bleibt beim Zurückkommen offen und bringt, was früher auf der Seite stand
   - ein Auswahl-Banner (27 SP, eine davon frei wählbar) steht als Auswahl da und nicht als Rerun seiner ersten Karte; der Klick führt auf „Welche SP soll ich nehmen?“
   - nichts ist breiter als der Bildschirm (Handy, Tablet, PC, fünf Sprachen), Namen stehen ganz da oder kürzen sich mit Absicht, Angepinntes ist eine Zeile, am Handy steht die App vor dem Client
   - eine Farbe je Aufgabe: keine Verläufe, das Zeichen ist überall dasselbe
   - ohne Kopfzeile des Wikis geht nichts verloren: „/“ öffnet die Suche des Hubs, deren letzte Zeile sucht im Wiki weiter, „Stimmt nicht?“ steht am Ende
   - fette Schrift: überall steht eine Schrift mit echten Fettschnitten vorn (auf Windows verschmierte sonst alles Fette) */
"use strict";
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, "..", ".."));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html";
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": TYPES[path.extname(f).toLowerCase()] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
});
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? "ok  " : "FEHLER ") + t); };
const JETZT = new Date("2026-12-23T12:00:00Z");   // fester Tag: an dem laufen ein Banner mit 27 Spielern und elf Events, sonst hinge der Test am Kalender
const lies = (...f) => { const w = {}; w.window = w; for (const x of f) vm.runInNewContext(fs.readFileSync(path.join(ROOT, x), "utf8"), w); return w; };
const D = lies("me/data.js").HFHME, Z = lies("wiki/lib/start-daten.js").HFH_START, SAVE = require(path.join(ROOT, "me/sparen.js"));

// Läuft im Rahmen des Wikis: alles, was geprüft wird, auf einmal gemessen
const messen = () => {
  const $ = s => document.querySelector("#tab-wiki " + s), $$ = s => [...document.querySelectorAll("#tab-wiki " + s)], vis = e => !!e && e.offsetParent !== null && e.getBoundingClientRect().height > 4;
  const W = document.documentElement.clientWidth, box = e => { const r = e.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top + scrollY), b: Math.round(r.bottom + scrollY), r: Math.round(r.right), w: Math.round(r.width), h: Math.round(r.height) }; };
  const text = e => e.textContent.replace(/\s+/g, " ").trim(), eng = e => vis(e) && e.scrollWidth > e.clientWidth + 1, first = s => { const e = $(s); return vis(e) ? box(e) : null; };
  return {
    h: document.documentElement.scrollHeight, W, ueber: document.documentElement.scrollWidth - W,
    raus: [...new Set($$(".sta *").filter(e => { if (!vis(e) || e.closest(".sta-hinten, svg, .hp-grid")) return false; const p = e.closest(".sta-gross, .sta-liste, .sta-fragen a, .sta").getBoundingClientRect(), r = e.getBoundingClientRect(); return r.right > p.right + 1 || r.right > W + 1; }).map(e => e.className || e.tagName))].slice(0, 5),
    karte: box($(".sta-gross")), fragen: $$(".sta-fragen a").filter(vis).length, tief: Math.max(...$$(".sta-fragen a").map(e => box(e).b)), jetzt: box($(".sta-jetzt")), main: $$(".h-btn.main").filter(vis).map(e => ({ h: e.getAttribute("href"), b: box(e).b, t: text(e) })),
    balken: $$(".sta-bk").map(e => ({ w: e.querySelector(".b").getBoundingClientRect().width - 14, v: parseFloat(e.querySelector("em").textContent.replace(",", ".")), t: text(e.querySelector(".t")), em: text(e.querySelector("em")), ball: !!e.querySelector(".ball"), ich: e.classList.contains("ich"), leer: e.classList.contains("leer"), kurz: eng(e.querySelector(".t")), hoch: e.querySelector(".t").getBoundingClientRect().height <= e.getBoundingClientRect().height, nah: (() => { const t = e.querySelector(".t").getBoundingClientRect(), z = e.querySelector("em").getBoundingClientRect(); return z.left - t.right; })(), r: Math.max(...[...e.children].map(x => x.getBoundingClientRect().right)) })),
    koepfe: $$(".sta-kader .sta-p img").filter(e => e.complete && e.naturalWidth).length, frei: $(".sta-kader > b").getBoundingClientRect().left - $(".sta-kader .sta-p:last-child").getBoundingClientRect().right, titel: text($(".sta-ti a")), kopf: text($(".sta-kopf")),
    auswahl: $$(".sta-jetzt .sta-z").filter(e => e.querySelector(".sta-p4")).map(e => ({ t: text(e), n: e.querySelectorAll("img").length, href: e.getAttribute("href"), oben: e.target === "_top" }))[0] || null,
    namen: $$(".sta-jetzt .sta-t b").length, kurz: $$(".sta-jetzt .sta-t > *, .sta-fragen a, .sta-ti, .sta h2").filter(eng).map(text),
    reihen: $$("[data-reihe]").map(e => e.dataset.reihe), hbar: vis(document.querySelector("header.hbar")), ende: vis(document.querySelector(".hub-end .hub-wrong")),
    verlauf: [...$$(".sta *"), ...$$(".sta")].flatMap(e => ["", "::before", "::after"].map(p => getComputedStyle(e, p)).filter(s => /gradient/.test(s.backgroundImage)).map(() => e.className || e.tagName)).slice(0, 4),
    glanz: (() => { const s = getComputedStyle($(".h-btn.main"), "::before"); return s.boxShadow + " " + s.filter; })(),
    app: first(".wk-cl a[href$='.apk']"), client: first(".wk-cl a[href$='.zip']"), cats: $$(".wk-cat").length
  };
};
// Was früher auf der Seite stand, und in welcher Reihe es jetzt steckt
const TEILE = { bald: { "Kommt bald": ".wk-up .wu-row", Reruns: ".wk-up .wn-tag.rr" }, events: { "Events jetzt": ".hev-row", "Alle Events": "a[href='#events']" }, app: { Client: ".wk-cl a[href$='.zip']", App: ".wk-cl a[href$='.apk']" },
  wiki: { Kategorien: ".wk-cats .wk-cat", "Spieler des Tages": ".wk-feat .skh", "Letzte Banner": ".wk-ban .wk-bch img", "Neueste Spieler": ".wk-new [data-go]", "Club Contest": "a.h-chip[href='#clubcontest']", Zufall: "[data-random]" }, videos: { Willkommensvideo: ".ev-vid video", "Alle Videos": "a[href='#videos']" },
  com: { Discord: ".wk-dc a[href*='discord']", Community: ".wk-dc a[href='/#com/feed']" }, neu: { Neuigkeiten: ".wk-news li" } };

(async () => {
  await new Promise(done => server.listen(0, "127.0.0.1", done)); const BASE = `http://127.0.0.1:${server.address().port}`;
  const b = await chromium.launch();
  const open = async (w, h, handy, ls) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, isMobile: !!handy, hasTouch: !!handy, locale: "en-US", serviceWorkers: "block" });
    await c.clock.setFixedTime(JETZT);
    const p = await c.newPage(); p.errs = []; p.on("pageerror", e => p.errs.push(String(e.message || e)));
    if (ls) await p.addInitScript(o => { for (const k in o) if (localStorage.getItem(k) === null) localStorage.setItem(k, o[k]); }, ls);
    await p.goto(BASE + "/index.html"); const f = await rahmen(p);
    return { p, f, m: await f.evaluate(messen) };
  };
  const rahmen = async p => { let f; for (let i = 0; i < 80 && !f; i++) { f = p.frames().find(x => x.url().includes("/wiki/")); await p.waitForTimeout(100); }
    await f.waitForSelector("#tab-wiki .sta-bk", { timeout: 20000 }); await f.waitForSelector(".hub-end", { state: "attached", timeout: 20000 }); await f.evaluate(() => document.fonts.ready); await p.waitForTimeout(700); return f; };
  const ms = (k, f, bis = 9000, x = null) => f.waitForFunction(k, x, { timeout: bis }).then(() => true, () => false);

  // Balken: der längste oben, dort der Ball, alle im selben Maßstab, und jede Schrift steht frei
  const balkenGut = (m) => { const B = m.balken.filter(x => !x.leer), max = B[0]; return m.balken.length === 3 && B.every((x, i) => !i || x.v <= B[i - 1].v) && m.balken.findIndex(x => x.ball) === 0 && m.balken.filter(x => x.ball).length === 1
    && B.every(x => Math.abs(x.w / max.w - Math.max(.04, x.v / max.v)) < .012) && m.balken.every(x => !x.kurz && x.nah > 1 && x.r <= m.karte.r && x.hoch) && m.frei > 4; };
  const pc = async () => {
    const { p, f, m } = await open(1280, 720);
    ok(m.fragen === 8 && m.tief + 90 <= 720, `1280: große Karte, „Jetzt im Spiel“ und alle acht Fragen ohne Scrollen zu sehen, die letzte endet bei ${m.tief + 90} von 720 Pixeln`);   // + 90: Kopfleiste und Menü des Hubs
    ok(m.main.length === 1 && m.main[0].h === "/#me/for-you", `1280: genau ein gefüllter Hauptknopf (${m.main.map(x => x.t).join(", ") || "keiner"})`);
    ok(m.jetzt.y === m.karte.y && m.jetzt.b === m.karte.b, `1280: „Jetzt im Spiel“ steht neben der Karte und ist gleich hoch (${m.karte.h} / ${m.jetzt.h})`);
    ok(m.h <= 1150, `1280: Seite ist ${m.h} Pixel lang (vorher 4.164)`);
    ok(balkenGut(m) && m.balken[2].leer && m.balken[2].em === "?", `1280: drei Balken im Maßstab: ${m.balken.map(x => x.t + " " + x.em).join(", ")}`);
    ok(m.titel === "Karasuno" && Math.round(Z.cc.q.v) === m.balken[0].v && m.koepfe === 7, `1280: Gegner der Woche mit seinem besten Team (${m.titel}, ${m.balken[0].em}, ${m.koepfe} Köpfe)`);
    ok(m.ueber <= 0 && !m.raus.length, "1280: nichts ragt aus seinem Kasten " + m.raus.join(", "));
    ok(m.namen >= 4 && !m.kurz.length, `1280: alle Namen stehen ganz da ${m.kurz.join(", ")}`);
    ok(!m.verlauf.length && !/rgb|bright/.test(m.glanz), `1280: keine Verläufe, kein Glanz auf dem Knopf ${m.verlauf.join(", ")} ${m.glanz}`);
    ok(!m.hbar && m.ende, "1280: keine zweite Kopfzeile, „Wrong?“ steht am Ende");
    const a = m.auswahl; ok(a && /27 SPs/.test(a.t) && !/Hinata|Kenma|Rerun/i.test(a.t) && a.n === 4 && a.href === "/#me/pick" && a.oben, `1280: das Auswahl-Banner steht als Auswahl da (${a ? `${a.t}, ${a.n} Köpfe → ${a.href}` : "fehlt"})`);
    const such = await p.evaluate(() => { const l = document.getElementById("searchLbl"); return { da: l.offsetParent !== null, w: l.clientWidth, voll: l.scrollWidth <= l.clientWidth + 1 }; });
    ok(!such.da || such.voll || such.w >= 60, `1280: das Suchfeld oben ist lesbar (${such.da ? such.w + " Pixel Text" : "nur Lupe"})`);
    // Schalter: Peak hat eigene Zahlen und noch einmal Angriff und Abwehr, die Karte springt dabei nicht, und die Wahl bleibt
    const klick = async s => { await f.click(s); await p.waitForTimeout(120); return f.evaluate(messen); }, atk = await klick('[data-stmo="peak"]'), def = await klick('[data-stpk="def"]');
    ok(balkenGut(atk) && balkenGut(def) && atk.balken[0].v === Math.round(Z.pk.atk.v) && def.balken[0].v === Math.round(Z.pk.def.v) && atk.titel === "Peak", `1280: Peak getrennt nach Angriff und Abwehr (${atk.balken[0].em} / ${def.balken[0].em})`);
    ok(atk.karte.h === m.karte.h && def.karte.h === m.karte.h, `1280: beim Umschalten bleibt die Karte gleich hoch (${m.karte.h} / ${atk.karte.h} / ${def.karte.h})`);
    ok(await f.evaluate(() => document.activeElement.dataset.stpk) === "def", "1280: der Schalter behält den Fokus");
    await p.reload(); const n = await (await rahmen(p)).evaluate(messen); ok(n.balken[0].v === def.balken[0].v && n.titel === "Peak", "1280: nach dem Neuladen steht die Wahl noch da");
    ok(!p.errs.length, "1280: keine JavaScript-Fehler " + p.errs.slice(0, 2).join(" | ")); await p.context().close();
  };
  // „Mehr im Hub“: alles, was früher auf der Seite stand, ist noch da
  const reihen = async () => { for (const [w, h, handy] of [[1280, 720], [390, 844, true]]) {
    const { p, f, m } = await open(w, h, handy), fehlt = [];
    ok(m.reihen.join() === Object.keys(TEILE).join() && await f.locator(".sta-auf > *").count() === 0, `${w}: sieben Reihen, zugeklappt ist noch nichts davon gebaut`);
    for (const k in TEILE) { await f.click(`[data-reihe="${k}"]`); await p.waitForTimeout(80); for (const t in TEILE[k]) if (!await f.locator(`#sta-${k} ${TEILE[k][t]}`).first().isVisible()) fehlt.push(t); }
    const n = await f.evaluate(messen); ok(!fehlt.length && n.cats === 8, `${w}: aufgeklappt fehlt nichts ${fehlt.join(", ")}`); ok(n.ueber <= 0 && !n.raus.length, `${w}: auch offen ragt nichts heraus ${n.raus.join(", ")}`);
    if (handy) { ok(n.app && n.client && n.app.y < n.client.y, `${w}: die App steht vor dem Client`);
      const kleben = await f.evaluate(async () => { const r = document.querySelector('[data-reihe="wiki"]').closest(".sta-r"); scrollTo(0, r.getBoundingClientRect().top + scrollY + 700); await new Promise(x => setTimeout(x, 80)); return Math.round(r.querySelector("h3").getBoundingClientRect().top); }); ok(kleben === 0, `${w}: beim Lesen bleibt der Name der offenen Reihe oben stehen`); }
    // Lange Event-Liste: erst fünf je Server (Handy drei), auf Klick alle
    const zeilen = () => f.evaluate(() => [...document.querySelector("#tab-wiki [data-hevall]").closest(".hev-col").querySelectorAll("[data-hev]")].filter(e => e.offsetParent !== null).length), alle = f.locator("#tab-wiki [data-hevall]").first();
    const v = await zeilen(); await alle.click(); const auf = await zeilen(); await alle.click(); ok(auf > v && await zeilen() === v, `${w}: „Alle zeigen“ klappt die Events auf und wieder zu (${v} → ${auf})`);
    // Das Fenster gehört zur angeklickten Zeile, auch wenn inzwischen eine andere Reihe aufging und das erste Event schon vorbei ist
    const titel = await f.evaluate(async () => { const z = [...document.querySelectorAll("#sta-events [data-hev]")].filter(e => e.offsetParent), D0 = Date.now, end = +z[0].querySelector("[data-ck]").dataset.ck; Date.now = () => end + 6e4;
      const x = document.querySelector('[data-reihe="com"]'); x.click(); x.click(); await new Promise(r => setTimeout(r, 120)); Date.now = D0; return z.length > 1 && z[1].isConnected ? z[1].querySelector(".wn-n b").textContent : ""; });
    await f.locator("#sta-events [data-hev]").nth(1).click(); ok(titel && (await f.locator(".ev-modal").textContent()).includes(titel), `${w}: ein Event öffnet genau sein Fenster (${titel})`); await f.keyboard?.press?.("Escape"); await p.keyboard.press("Escape");
    // Von einer anderen Seite zurück: offene Reihen sind noch offen, zugeklappte zu
    await f.click('[data-reihe="com"]'); await f.evaluate(() => { location.hash = "#codes"; }); await f.waitForSelector("#tab-codes .wk-codes", { timeout: 40000 }); await f.evaluate(() => { location.hash = "#wiki"; });
    const auf2 = await f.locator("#sta-wiki .wk-cat").first().waitFor({ timeout: 10000 }).then(() => true, () => false), com = await f.locator("#sta-com .wk-dc").count(); ok(auf2 && !com, `${w}: beim Zurückkommen steht alles noch wie vorher${auf2 ? "" : ", die offene Reihe ist zu"}${com ? ", die geschlossene ist offen" : ""}`);
    ok(!p.errs.length, `${w}: keine JavaScript-Fehler ${p.errs.slice(0, 2).join(" | ")}`); await p.context().close(); } };
  // „Dein Team“: dieselbe Rechnung wie „Für dich“, hier in Node nachgerechnet
  const deins = async () => {
    const da = new Map(D.rel.chars.map(x => [x[0], x[1]])), global = Object.keys(D.cards).map(Number).filter(i => !da.has(i) || da.get(i) && da.get(i) <= JETZT.toISOString()), nr = Object.keys(D.cards).map(Number).filter(i => /^[NR]$/.test(D.cards[i][1]));
    const r = D.cc.gl.filter(x => x[1] !== "L" && x[2] > 25 && x[2] < 70).sort((x, y) => y[2] - x[2])[0], mittel = [...new Set([...r[5], ...r[6], r[7], ...(r[10] || [])])].filter(Boolean);
    const plan = ids => SAVE.overview(D, "gl", new Set([...ids, ...nr]), JETZT), punkte = s => Math.round(s.best.per.q * Z.cc.q.m);
    for (const [name, ids] of [["ein mittleres Konto", mittel], ["alle Global-Karten", global]]) {
      const soll = plan(ids), { p, f } = await open(390, 844, true, { "hfh:own": JSON.stringify({ chars: ids }) }), fertig = await ms(() => !document.querySelector(".sta-warte"), f, 20000), m = await f.evaluate(messen), ich = m.balken.find(x => x.ich);
      ok(fertig && soll.cc.best && ich && !ich.leer && ich.v === punkte(soll.cc) && balkenGut(m), `${name}: „${ich && ich.t}“ steht mit ${ich && ich.em} da wie in „Für dich“ (${soll.cc.best && punkte(soll.cc)})`);
      ok(m.main[0].b <= 844 - 58 - 50, `${name}: am Handy steht der Hauptknopf auf dem ersten Bildschirm (${m.main[0].t}, endet bei ${m.main[0].b + 50} von 786)`);
      await f.click('[data-stmo="peak"]'); const k = await f.evaluate(messen), pk = k.balken.find(x => x.ich); ok(soll.atk.best ? pk.v === Math.round(soll.atk.best.sc) : pk.leer, `${name}: dasselbe in Peak (${pk.em})`);
      ok(!await f.locator(".sta > h1").evaluate(e => e.getBoundingClientRect().width > 2), `${name}: wer Karten hat, sieht den Begrüßungssatz nicht mehr`); ok(!p.errs.length, `${name}: keine JavaScript-Fehler ${p.errs.slice(0, 2).join(" | ")}`); await p.context().close();
    }
    // Karten kommen dazu, während die Seite offen ist (Meine Karten in einem anderen Rahmen): erst fehlt eine, dann ist das Team komplett
    const need = r[5].filter(i => !nr.includes(i)), ohne = need.slice(1), soll = plan(ohne), { p, f, m } = await open(390, 844, true); ok(m.balken[2].em === "?" && /Find/.test(m.main[0].t), "ohne Karten: Fragezeichen und „Find my best team“");
    const setze = ids => p.evaluate(x => { const s = document.createElement("iframe"); s.hidden = true; document.body.append(s); s.contentWindow.localStorage.setItem("hfh:own", x); s.remove(); }, JSON.stringify({ chars: ids }));
    await setze(ohne); await ms(() => /See/.test(document.querySelector(".sta-los").textContent) && !document.querySelector(".sta-warte"), f, 20000); const h = (await f.evaluate(messen)).balken.find(x => x.ich), n = soll.cc.close[0] ? soll.cc.close[0].miss.length : 0;
    ok(soll.cc.best ? h.v === punkte(soll.cc) : n ? new RegExp(`^${n} cards? missing$`).test(h.em) : h.em === "?", `Karten eingetragen, noch kein Team komplett: „${h.em}“`);
    // Auch ohne die Karte steht schon ein Team da: auf die neue Zahl warten, sonst misst der Test manchmal noch die alte oder das „…“ dazwischen
    const neu = punkte(plan(mittel).cc); await setze(mittel); await ms(v => { const e = document.querySelector("#tab-wiki .sta-bk.ich:not(.leer) em"); return !!e && parseFloat(e.textContent.replace(",", ".")) === v; }, f, 20000, neu);
    const z = (await f.evaluate(messen)).balken.find(x => x.ich); ok(z.v === neu, `die fehlende Karte kommt dazu: jetzt ${z.em}`); await p.context().close();
  };
  // Ohne die Kopfzeile des Wikis: „/“ führt in die Suche des Hubs, und die findet über ihre letzte Zeile auch Exercising-Fragen
  const suche = async () => { const { p, f } = await open(1280, 720); await f.click(".sta-gegen"); await p.keyboard.press("/"); await p.waitForTimeout(250); ok(await p.locator(".hfhs-in").isVisible() && await p.locator(".hfhs-in").inputValue() === "", "„/“ öffnet die Suche des Hubs");
    await p.keyboard.type("puddle"); await p.locator(".hfhs-wiki").click(); const da = await f.waitForSelector("#wsPanel .ws-it", { timeout: 15000 }).then(() => true, () => false);
    ok(da && await f.locator("#wikiSearch").inputValue() === "puddle" && await f.locator("header.hbar").isVisible(), "ihre letzte Zeile sucht mit demselben Wort im Wiki weiter"); await f.locator("#wsPanel .ws-it").first().click(); ok(await f.waitForSelector("#rows tr", { timeout: 15000 }).then(() => true, () => false), "und findet dort eine Exercising-Frage");
    await f.evaluate(() => { location.hash = "#wiki"; }); ok(await f.locator("header.hbar").waitFor({ state: "hidden", timeout: 10000 }).then(() => true, () => false), "zurück auf der Startseite ist die Zeile wieder weg");
    await p.goto(BASE + "/index.html#more"); await p.locator("#area.on").waitFor({ timeout: 20000 }); await p.keyboard.press("Control+k"); await p.keyboard.type("puddle"); await p.locator(".hfhs-wiki").click(); const g = await rahmen(p); ok(await g.waitForSelector("#wsPanel .ws-it", { timeout: 15000 }).then(() => true, () => false), "das geht auch von einer Übersicht aus, und das alte Wort steht nicht im Weg"); ok(!p.errs.length, "keine JavaScript-Fehler " + p.errs.join(" | ")); await p.context().close(); };
  // Angepinntes steht unter der großen Karte: eine Zeile; beim Bearbeiten alles auf einmal
  const pins = async () => { const PINS = [["cc/lineup", "page", "CC simulator"], ["wiki/player-5703", "art", "KIYOOMI SAKUSA (Winter Break)"], ["me/save", "page", "What to save for?"], ["peak/meta", "page", "Peak meta"], ["wiki/player-5701", "art", "KORAI HOSHIUMI (Winter Sports)"], ["wiki/codes", "page", "Codes"]];
    const ls = { "hfh:pins": JSON.stringify(PINS.map(([h, k, t], i) => ({ id: (k === "page" ? "page:" : "art:") + h, h, k, t, d: i + 1 }))) };
    for (const [w, h, handy, max] of [[1280, 720, false, 64], [390, 844, true, 100]]) { const { p, f } = await open(w, h, handy, ls); await f.waitForSelector(".hub-pinned .hp-it", { timeout: 8000 }).catch(() => 0); const n = await f.evaluate(messen);
      const z = () => f.evaluate(() => { const e = document.querySelector(".hub-pinned"), g = e.querySelector(".hp-grid"), r = e.getBoundingClientRect(); return { h: Math.round(r.height), y: Math.round(r.top + scrollY), n: e.querySelectorAll(".hp-it").length, scroll: g.scrollWidth > g.clientWidth + 1 }; }), a = await z();
      ok(a.n === 6 && a.h <= max && a.y > n.karte.b, `${w}: sechs angepinnte Seiten brauchen eine Zeile unter der Karte (${a.h} Pixel)`); ok(n.jetzt.y === n.karte.y || handy, `${w}: „Jetzt im Spiel“ bleibt neben der Karte`);
      if (!handy) { const viele = await open(w, h, handy, { "hfh:pins": JSON.stringify(Array.from({ length: 11 }, (_, i) => ({ id: "art:p" + i, h: "wiki/player-5703", k: "art", t: PINS[i % 6][2], d: i + 1 }))) }), g = await viele.f.waitForSelector(".hub-pinned .hp-grid"), b = await g.boundingBox();
        await viele.p.mouse.move(b.x + 200, b.y + 20); await viele.p.mouse.wheel(0, 300); await viele.p.waitForTimeout(250);
        ok(await g.evaluate(e => e.scrollLeft > 0), `${w}: elf Pins, das Mausrad schiebt die Zeile weiter`); await viele.p.context().close(); }
      await f.click(".hub-pinned [data-pinedit]"); await p.waitForTimeout(200); const e = await z(); ok(e.n === 6 && !e.scroll && await f.locator(".hub-pinned [data-pinrm]").count() === 6, `${w}: beim Bearbeiten stehen alle sechs mit Pfeilen und ✕ da`);
      await f.click(".hub-pinned [data-pinedit]"); await p.waitForTimeout(200); ok((await z()).h === a.h, `${w}: danach wieder eine Zeile`); ok(n.ueber <= 0, `${w}: Angepinntes macht die Seite nicht breiter`); await p.context().close(); } };
  const klein = async () => { for (const [w, h] of [[390, 844], [360, 740], [320, 640]]) {
    const { p, m } = await open(w, h, true);
    ok(m.ueber <= 0 && !m.raus.length && balkenGut(m), `${w}: nichts ist breiter als das Handy, die Balken passen ${m.raus.join(", ")}`); ok(m.fragen === 8 && m.main.length === 1 && !m.kurz.length, `${w}: acht Fragen, ein Hauptknopf, kein Text abgeschnitten ${m.kurz.join(", ")}`);
    if (w === 390) ok(m.h <= 2050 && m.main[0].b + 50 <= 844 - 58, `${w}: Seite ist ${m.h} Pixel lang (vorher 5.856), der Hauptknopf steht auf dem ersten Bildschirm`); ok(m.ende, `${w}: „Wrong?“ steht am Ende`);
    ok(!p.errs.length, `${w}: keine JavaScript-Fehler ${p.errs.slice(0, 2).join(" | ")}`); await p.context().close(); } };
  const mittel = async () => { for (const [w, h, handy] of [[768, 1024, true], [900, 800], [1024, 768], [1920, 1080], [2560, 1440]]) {
    const { p, f, m } = await open(w, h, handy); ok(m.ueber <= 0 && !m.raus.length && balkenGut(m) && !m.kurz.length, `${w}: nichts ragt aus seinem Kasten ${m.raus.join(", ")} ${m.kurz.join(", ")}`);
    if (w === 1920) { await p.setViewportSize({ width: 380, height: 800 }); await p.waitForTimeout(400); const n = await f.evaluate(messen); ok(n.ueber <= 0 && !n.raus.length && balkenGut(n), "1920 → 380: beim Schmalziehen rückt die Schrift neben ihre Balken"); } await p.context().close(); } };
  const sprachen = async () => { for (const l of ["de", "es", "fr", "pt"]) {
    const { p, f, m } = await open(320, 640, true, { "hfh:lang": l === "de" ? "de" : "en", "hfhtools:lang": l }); await f.click('[data-stmo="peak"]'); const k = await f.evaluate(messen); ok(m.ueber <= 0 && !m.raus.length && !m.kurz.length && m.fragen === 8 && balkenGut(m) && balkenGut(k) && k.ueber <= 0 && !k.raus.length, `${l}: passt auf das schmalste Handy (320), CC und Peak ${[...m.raus, ...m.kurz, ...k.raus].join(", ")}`);
    ok(m.auswahl && /27 SP/.test(m.auswahl.t), `${l}: Auswahl-Banner „${m.auswahl ? m.auswahl.t : "fehlt"}“`); ok(!/undefined|\[object/.test(await f.evaluate(() => document.querySelector("#tab-wiki").textContent)), `${l}: kein Text fehlt`); await p.context().close(); } };
  // Der nächste Schritt mit langen Namen (eine oder zwei Karten): Auf schmalen Handys steht dort eine kürzere Beschriftung, breit wieder die ganze. Dazu Karten, die es nur in Japan gibt: Sie zählen nicht mit
  const namen = async () => {
    const START = (() => { const x = { document: { addEventListener() {} }, addEventListener() {}, localStorage: { getItem: () => null, setItem() {} } }; x.window = x; vm.runInNewContext(fs.readFileSync(path.join(ROOT, "wiki/lib/start.js"), "utf8"), x); return x.HFHStart; })();
    const jedes = Object.keys(D.cards).map(Number), alle = [...SAVE.zaehlt(D, "gl", new Set(jedes), JETZT)], nr = alle.filter(i => /^[NR]$/.test(D.cards[i][1])), team = ids => START.team(D, Z, SAVE.overview(D, "gl", new Set([...ids, ...nr]), JETZT));
    let z = 7; const zufall = () => (z = z * 48271 % 2147483647) / 2147483647, eng = (e, b) => { const l = e[b].x / Math.max(e[b].v || 0, (Z.cc[b] || Z.pk[b]).v); return l > .75 && l < .85; }, laenge = (e, k) => Math.max(0, ...["q", "atk", "def"].filter(b => e[b].w.length === k && eng(e, b)).map(b => e[b].n.join(" + ").length));   // eng: der Balken ist lang genug, dass die Schrift in ihm steht, und kurz genug, dass es knapp wird
    const K = Array.from({ length: 40 }, (_, i) => alle.filter(() => zufall() < .2 + i % 8 * .09)).map(ids => ({ ids, e: team(ids) })), lang = K.slice().sort((a, b) => laenge(b.e, 1) - laenge(a.e, 1))[0];
    // Mit Ersatz bringt fast immer schon eine Karte allein etwas. Zwei zusammen stehen da, wenn einem besten Team genau zwei fehlen und auch das zweitbeste mit einer davon nicht mehr wird
    const paar = [...Object.values(Z.cc), ...Object.values(Z.pk)].flatMap(S => S.t.flatMap((a, i) => S.t.slice(i + 1).map(b => [a, b]))).map(w => alle.filter(id => !w.includes(id))).map(ids => ({ ids, n: Object.values(team(ids)).filter(e => e.w.length === 2).map(e => e.n.join(" + ")).sort((a, b) => b.length - a.length)[0] })).filter(x => x.n).sort((a, b) => b.n.length - a.n.length)[0];
    ok(paar, `zwei Karten, die erst zusammen etwas bringen: ${paar ? paar.n : "kein Konto gefunden"}`);
    for (const [name, ids, k] of [["eine Karte mit langem Namen", lang.ids, 1], ...(paar ? [["zwei Karten zusammen", paar.ids, 2]] : []), ["alle Karten, auch die nur aus Japan", jedes, 0]]) {
      const { p, f } = await open(390, 844, true, { "hfh:own": JSON.stringify({ chars: ids }) }), falsch = [], soll = team(ids); await ms(() => !document.querySelector(".sta-warte"), f, 20000); let kurz = 0;
      for (const w of [390, 360, 320, 1280]) { await p.setViewportSize({ width: w, height: 844 }); for (const x of ["q", "atk", "def"]) {
        await f.click(`[data-stmo="${x === "q" ? "cc" : "peak"}"]`); if (x !== "q") await f.click(`[data-stpk="${x}"]`); await p.waitForTimeout(90); const m = await f.evaluate(messen), ich = m.balken.find(b => b.ich);
        if (w < 400 ? m.balken.some(b => b.kurz || b.nah <= 1 || b.r > m.karte.r || !b.hoch) || m.raus.length : false) falsch.push(`${w} ${x} ${m.balken.map(b => b.t).join(" | ")}`); if (soll[x].v != null && ich.v !== Math.round(soll[x].v)) falsch.push(`${w} ${x} ${ich.em} statt ${soll[x].v}`);
        const n = await f.evaluate(() => [...document.querySelectorAll(".sta-bk .t")].map(t => t.dataset.n.split("|").indexOf(t.textContent))); if (w < 400) kurz += n.some(i => i > 0); else if (n.some(i => i)) falsch.push(`${w} ${x}: nicht die ganze Beschriftung`); } }
      ok(!falsch.length && (k !== 1 || laenge(soll, k) > 8 && kurz), `${name}: Schrift passt auf jedes Handy, ${kurz} Mal kürzer, am PC steht sie ganz da ${falsch.slice(0, 3).join("; ")}`); await p.context().close(); } };
  // Jeder Name einer Karte ab SSR in jeder Balkenlänge auf den schmalsten Handys: Kein Wort ist breiter als sein Platz (bis 24.12.2026 lief „Tsukishima Pr“ bei 320 Pixeln in die Zahl), keine Schrift höher als ihr
  // Balken. Die Balken bekommen die Namen der Reihe nach selbst, sonst bräuchte es ein Konto je Name
  const jeder = async () => { const N = Object.values(D.cards).filter(c => /^(SP|UR|SSR)$/.test(c[1])).map(c => c[0]), falsch = []; let n = 0;
    await Promise.all(["en", "de", "es", "fr", "pt"].map(async l => { const { p, f } = await open(320, 640, true, { "hfh:lang": l === "de" ? "de" : "en", "hfhtools:lang": l, "hfh:mode": "peak" });
      for (const w of [320, 360]) { await p.setViewportSize({ width: w, height: 640 }); await p.waitForTimeout(150);
        const r = await f.evaluate(N => { const z = document.querySelectorAll(".sta-bk")[1], t = z.querySelector(".t"), b = z.querySelector(".b"), em = z.querySelector("em"), W = document.querySelector(".sta-gross").getBoundingClientRect().right, aus = []; let n = 0;
          em.innerHTML = "888 <small>Mio</small>"; em.className = "";
          for (const [i, name] of N.entries()) for (const k of [1, 0, 2]) for (const l of k === 1 ? [46, 58, 66, 70, 74, 74.5, 77, 80, 84, 88, 93, 99] : [46, 58, 70, 74, 77, 88]) { z.classList.toggle("innen", l > 74); z.style.setProperty("--l", l); t.dataset.n = HFHStart.texte(k, [name, N[(i * 7 + 3) % N.length]]); HFHStart.passt(); n++;
            const T = t.getBoundingClientRect(), E = em.getBoundingClientRect(); if (t.scrollWidth > t.clientWidth + 1 || t.offsetHeight > b.offsetHeight || E.left - T.right < 1 || E.right > W || T.right > W) aus.push(`${innerWidth} ${l} % „${t.textContent}“`); }
          return { n, aus }; }, N); n += r.n; falsch.push(...r.aus.map(x => l + " " + x)); }
      await p.context().close(); }));
    ok(N.length > 90 && !falsch.length, `alle ${N.length} Namen („Mit …“, „Ohne …“, zwei zusammen) in bis zu zwölf Balkenlängen, zwei Breiten und fünf Sprachen (${n}): Jede Schrift passt${falsch.length ? ` – ${falsch.length} nicht: ${falsch.slice(0, 4).join("; ")}` : ""}`); };
  // Das Zeichen des Hubs: in der Kopfleiste, auf der großen Karte und als Datei dieselbe Zeichnung
  const zeichen = () => { const W = ["index.html", "wiki/lib/start.js", "tools/seiten/html.cjs"].map(f => (/ d="(M1\.4[^"]+)"/.exec(fs.readFileSync(path.join(ROOT, f), "utf8")) || [])[1]); ok(W[0] && W.every(x => x === W[0]), "das Zeichen ist überall dieselbe Zeichnung"); };
  // „Franklin Gothic Medium“ gibt es auf Windows nur in einer Stärke: steht sie vorn, verdickt der Browser alles Fette selbst
  const schrift = async () => { const p = await (await b.newContext({ viewport: { width: 1280, height: 720 }, locale: "en-US", serviceWorkers: "block" })).newPage();
    for (const [hash, app] of [["wiki/players", "wiki"], ["cc/lineup", "cc"], ["peak/lineup", "peak"], ["scan/scan", "scan"]]) {
      await p.goto(`${BASE}/index.html#${hash}`); let r = null;
      for (let i = 0; i < 60 && !r; i++) { const f = p.frames().find(x => x.url().includes(`/${app}/`)); try { r = f && await f.evaluate(() => { const s = getComputedStyle(document.documentElement); const v = ["--f-display", "--f-body", "--f"].map(n => s.getPropertyValue(n).trim()).filter(Boolean);
          return document.querySelector("link[href*='theme.css']") && s.getPropertyValue("--h-f-ui").trim() && document.body ? v.concat(getComputedStyle(document.body).fontFamily) : null; }); } catch (e) {} if (!r) await p.waitForTimeout(150); }
      ok(r && r.length && r.every(x => !/^["']?Franklin Gothic/i.test(x)), `${hash}: Schrift mit echten Fettschnitten steht vorn (${r ? r[0].slice(0, 40) : "nicht geladen"})`); }
    await p.context().close(); };

  zeichen(); const NUR = (process.env.NUR || "").split(",").filter(Boolean), los = o => Promise.all(Object.keys(o).filter(k => !NUR.length || NUR.includes(k)).map(k => o[k]()));
  await los({ pc, reihen, deins, suche }); await los({ pins, klein, mittel, sprachen, schrift }); await los({ namen, jeder });
  await b.close(); server.close(); console.log(bad ? `\n${bad} Fehler` : "\nAlles ok"); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
