/* Ist jede Schrift gut zu lesen, dunkel wie hell? Gemessen an den echten Pixeln, im echten Browser (24.12.2026).
   node tools/design/lesbar-test.cjs [hub-root]   (braucht playwright, rund 50 s)   NUR=#wiki/events misst nur diese Seite, ALLES=1 zeigt auch die knappen Stellen

   Jede Seite wird zweimal fotografiert, einmal mit und einmal ohne Schrift. Der Unterschied sind die Buchstaben, der Rest ist ihr Untergrund.
   Das findet auch, was man den Regeln nicht ansieht: Durchsichtiges, Verläufe, Fotos dahinter und das helle Aussehen, das der Browser aus dem dunklen umrechnet.
   Vorher waren im Hellen 2.083 Texte zu blass (weiße Namen auf weißem Grund, rosa Event-Kacheln), im Dunklen 865 (graue Karten im Inventar).
   Im Hellen kommt dazu: Kein Bild steht verkehrt herum da. Der Browser kehrt die ganze Seite um, Bilder müssen genau einmal zurück (hub/theme.css, --h-echt).

   Richtwert ist 4,5 zu 1 für normale und 3 zu 1 für große Schrift (WCAG AA). Gemessen kommt bei dünner Schrift etwas weniger heraus, weil der Browser
   Kanten glättet: Darum schlägt die Prüfung erst bei 3,7 und 2,6 an. Ausgenommen: Gesperrtes, die Positions-Münzen, Namen auf Memorys mit schwarzem Umriss
   und kurze Hinweise unten (.toast), die zwischen beiden Fotos verschwinden können */
"use strict";
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, "..", ".."));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".webmanifest": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const SEITEN = ["wiki/home", "wiki/player-5501", "wiki/events", "wiki/team-builder", "wiki/tier-list", "wiki/sim-accuracy", "cc/inventory", "cc/meta", "peak/inventory", "peak/meta", "me/for-you", "me/compare/5501-5902", "scan/account",
  // Hinter dem > steht, was vorher angetippt wird: Fenster, Auswahl, Match. Beim Match zählen nur die Bilder: Das Feld wird dort mit Absicht dunkel, solange man zielt
  "cc/meta > .bslot.p1", "cc/meta > #sbPick", "cc/meta > #sbBond", "peak/lineup > #sbPick", "peak/lineup > #sbPlay", "wiki/events > [data-evview=list]",
  "cc/inventory > #ivTab-pot > #ivAdd", "cc/inventory > #ivTab-pot > #ivFbtn", "cc/inventory > #ivTab-pot > #ivFbtn > [data-ivfv=sets]", "peak/inventory > #ivTab-pot > #ivFbtn",
  // Die Sprechblase der Hilfe-Figur kommt und geht per Zeituhr: Überall sonst bleibt sie aus, hier steht sie fest da
  "wiki/home > @blase"];
const NUR = (process.env.NUR || "").replace(/^#/, ""), KLEIN = 3.7, GROSS = 2.6;
let bad = 0; const ok = (c, t, mehr = "") => { if (!c) bad++; console.log((c ? "ok  " : "FEHLER ") + t + (c || !mehr ? "" : "\n       " + mehr)); };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": TYPES[path.extname(f).toLowerCase()] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
});

// Im Rahmen: alle sichtbaren Texte mit ihrem Platz
const TEXTE = () => {
  const aus = [], name = e => { const c = typeof e.className === "string" ? e.className : ""; return e.tagName.toLowerCase() + (e.id ? "#" + e.id : "") + c.trim().split(/\s+/).filter(Boolean).slice(0, 2).map(x => "." + x).join(""); };
  for (const e of document.querySelectorAll("body *")) {
    if (/^(SCRIPT|STYLE|IFRAME|NOSCRIPT)$/.test(e.tagName) || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    if (e.disabled || e.closest("[disabled], [aria-disabled=true], .posi, .mc-name, .toast")) continue;
    const stuecke = [...e.childNodes].filter(n => n.nodeType === 3 && /[\p{L}\p{N}]/u.test(n.data)), feld = /^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName) && !/^(checkbox|radio|range|color|file|hidden)$/.test(e.type) && (e.value || e.placeholder);
    if (!stuecke.length && !feld) continue; const s = getComputedStyle(e), px = parseFloat(s.fontSize), r = e.getBoundingClientRect(); if (px < 6) continue;
    const plaetze = feld ? [{ x: r.x + 3, y: r.y + 3, width: r.width - 6, height: r.height - 6 }] : stuecke.flatMap(n => { const g = document.createRange(); g.selectNodeContents(n); return [...g.getClientRects()].slice(0, 1); });
    // nur, was ganz im Bild liegt, in keinem Fenster gerade weggescrollt ist und wo nichts anderes darüberliegt (Leisten, Fenster)
    const rand = { x: 0, y: 0, r: innerWidth, b: innerHeight }; for (let x = e.parentElement; x && x !== document.body; x = x.parentElement) if (getComputedStyle(x).overflow !== "visible") { const k = x.getBoundingClientRect(); rand.x = Math.max(rand.x, k.x); rand.y = Math.max(rand.y, k.y); rand.r = Math.min(rand.r, k.right); rand.b = Math.min(rand.b, k.bottom); }
    for (const q of plaetze) { if (q.x + q.width / 2 < rand.x || q.x + q.width / 2 > rand.r || q.y < rand.y - 1 || q.y + q.height > rand.b + 1) continue; if (q.width < 3 || q.height < 5 || q.y < 0 || q.x < 0 || q.right > innerWidth || q.y + q.height > innerHeight) continue;
      const frei = [[.1, .2], [.5, .5], [.9, .8]].every(([a, b]) => { const o = document.elementFromPoint(q.x + q.width * a, q.y + q.height * b); return o && (o === e || e.contains(o) || o.contains(e)); }); if (!frei) continue;
      aus.push({ x: q.x, y: q.y, w: q.width, h: q.height, wer: (e.parentElement ? name(e.parentElement) + " > " : "") + name(e), t: (feld ? e.value || e.placeholder : e.textContent).trim().replace(/\s+/g, " ").slice(0, 40), gross: px >= 24 || (px >= 18.6 && +s.fontWeight >= 700) }); break; }
  }
  return aus;
};
// Im hellen Aussehen: Bilder, über denen die Umkehrung ungerade oft liegt (ein <dialog> liegt über der Seite, für ihn zählt nur seine eigene). Flächen mit Foto dahinter dürfen hell werden, ebenso der weiße Blitz neben der Stärke
const VERKEHRT = () => {
  const zahl = new Map(), lage = e => { if (!e || e.nodeType !== 1) return 0; if (!zahl.has(e)) zahl.set(e, (/invert\(1\)/.test(getComputedStyle(e).filter) ? 1 : 0) + (e.matches("dialog:modal") ? 0 : lage(e.parentElement))); return zahl.get(e); }, aus = new Map();
  const bild = /url\("?(?!data:image\/svg)(?![^")]*\.svg)[^")]+"?\)/, name = e => { const c = typeof e.className === "string" ? e.className : (e.className && e.className.baseVal) || ""; return e.tagName.toLowerCase() + (e.id ? "#" + e.id : "") + c.trim().split(/\s+/).filter(Boolean).slice(0, 2).map(x => "." + x).join(""); };
  for (const e of document.querySelectorAll("body *")) {
    if (!e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || e.matches("#side, .bank2, .tr-bolt")) continue; const r = e.getBoundingClientRect(); if (r.width < 8 || r.height < 8) continue;
    const teile = ["", "::before", "::after"].map(p => [p, getComputedStyle(e, p || null)]).filter(([p, s]) => (!p || !/^(none|normal)$/.test(s.content)) && (bild.test(s.backgroundImage) || bild.test(s.borderImageSource) || (p && bild.test(s.content)) || (!p && ((e.tagName === "IMG" && e.currentSrc && !/\.svg|image\/svg/.test(e.currentSrc)) || /^(CANVAS|VIDEO|image)$/.test(e.tagName)))));
    for (const [p, s] of teile) if ((lage(e) + (p && /invert\(1\)/.test(s.filter) ? 1 : 0)) % 2) { const k = (e.parentElement ? name(e.parentElement) + " > " : "") + name(e) + p; aus.set(k, (aus.get(k) || 0) + 1); }
  }
  return [...aus].map(([k, n]) => k + (n > 1 ? " (" + n + "-mal)" : ""));
};
const OHNE = "*, *::before, *::after, ::placeholder { color:transparent !important; -webkit-text-fill-color:transparent !important; text-shadow:none !important; caret-color:transparent !important; transition:none !important } svg text { fill:transparent !important }";
// In einer leeren Seite: beide Bilder vergleichen. Die Buchstaben sind da, wo sie sich am stärksten unterscheiden
const MESSEN = async ({ mit, ohne, texte }) => {
  const bild = async b64 => { const i = await createImageBitmap(await (await fetch("data:image/png;base64," + b64)).blob()), c = new OffscreenCanvas(i.width, i.height), x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(i, 0, 0); return x; };
  const A = await bild(mit), B = await bild(ohne), kurve = Float64Array.from({ length: 256 }, (_, i) => { i /= 255; return i <= .03928 ? i / 12.92 : ((i + .055) / 1.055) ** 2.4; }), lum = (d, i) => .2126 * kurve[d[i]] + .7152 * kurve[d[i + 1]] + .0722 * kurve[d[i + 2]], hex = (d, i) => "#" + [0, 1, 2].map(k => d[i + k].toString(16).padStart(2, "0")).join("");
  return texte.map(t => {
    const x = Math.floor(t.x), y = Math.floor(t.y), w = Math.min(A.canvas.width - x, Math.ceil(t.w) + 1), h = Math.min(A.canvas.height - y, Math.ceil(t.h) + 1), a = A.getImageData(x, y, w, h).data, b = B.getImageData(x, y, w, h).data;
    let max = 0; const ab = new Int32Array(w * h); for (let i = 0; i < ab.length; i++) { const j = i * 4; ab[i] = Math.abs(a[j] - b[j]) + Math.abs(a[j + 1] - b[j + 1]) + Math.abs(a[j + 2] - b[j + 2]); if (ab[i] > max) max = ab[i]; }
    if (max < 6) return { ...t, k: 1, f: "", g: "" };
    const werte = []; for (let i = 0; i < ab.length; i++) if (ab[i] >= .85 * max) { const p = lum(a, i * 4), q = lum(b, i * 4); werte.push([(Math.max(p, q) + .05) / (Math.min(p, q) + .05), i * 4]); }
    werte.sort((p, q) => p[0] - q[0]); const [k, i] = werte[werte.length >> 1]; return { ...t, k, f: hex(a, i), g: hex(b, i) };
  });
};

(async () => {
  await new Promise(f => server.listen(0, "127.0.0.1", f)); const BASE = `http://127.0.0.1:${server.address().port}`, b = await chromium.launch(), erg = new Map();
  const messer = await (await b.newContext()).newPage(); let kette = Promise.resolve(); const messen = o => (kette = kette.then(() => messer.evaluate(MESSEN, o)));
  const auftraege = ["hall", "light"].flatMap(thema => (NUR ? [NUR] : SEITEN).flatMap(s => [[thema, s, 1280]].concat(NUR || /home|events|inventory$|for-you/.test(s) ? [[thema, s, 390]] : [])));
  const reihe = auftraege.slice();
  await Promise.all([0, 1, 2].map(async () => {
    while (reihe.length) {
      const [thema, s, w] = reihe.shift(), [adresse, ...tipps] = s.split(" > "), c = await b.newContext({ viewport: { width: w, height: 1700 }, isMobile: w < 900, hasTouch: w < 900, serviceWorkers: "block", reducedMotion: "reduce" });
      await c.addInitScript(t => { try { localStorage.setItem("hfh:ui", JSON.stringify({ theme: t, mode: "pro" })); localStorage.setItem("hfh-cc-sim-v1:tutOff", "true"); localStorage.setItem("hfh3in1:helperSeen", "1"); } catch (e) { /* leerer Rahmen */ } }, thema);
      await c.route(u => u.hostname !== "127.0.0.1" && /^https?:/.test(u.protocol), r => r.abort());
      const p = await c.newPage();
      // Erst messen, wenn nichts mehr lädt: Fenster wie die Karten-Auswahl holen ihre Daten beim ersten Öffnen (25.12.2026: auf GitHub wurde das halbfertige Fenster gemessen)
      const offen = new Set(); let still = Date.now(); p.on("request", r => { offen.add(r); still = Date.now(); }); for (const e of ["requestfinished", "requestfailed"]) p.on(e, r => { offen.delete(r); still = Date.now(); });
      const ruhe = async () => { const t = Date.now(); while ((offen.size || Date.now() - still < 400) && Date.now() - t < 15000) await p.waitForTimeout(100); };
      await p.goto(BASE + "/#" + adresse); await p.waitForFunction(() => !document.getElementById("load").classList.contains("on"), null, { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(900); await ruhe();
      const texte = [], rahmen = [], verkehrt = []; let getippt = !tipps.length;
      if (tipps[0] === "@blase") {
        await p.evaluate(() => { if (!window.HFHHelper) { const f = document.createElement("script"); f.src = "hub/helper.js"; document.head.appendChild(f); } });
        getippt = await p.waitForSelector("#hlphint", { state: "attached", timeout: 10000 }).then(() => true, () => false); await ruhe();
        if (getippt) await p.evaluate(() => { const h = document.getElementById("hlphint"); h.textContent = "Need a hand?"; h.hidden = false; });
        tipps.length = 0;
      }
      for (const f of p.frames()) {
        let ox = 0, oy = 0; if (f !== p.mainFrame()) { const el = await f.frameElement().catch(() => null), q = el && await el.isVisible() && await el.boundingBox(); if (!q || q.width < 50 || q.height < 50) continue; ox = q.x; oy = q.y; }
        if (f !== p.mainFrame()) for (const q of tipps) { getippt = await f.evaluate(q => { const x = document.querySelector(q); if (x) x.click(); return !!x; }, q); await p.waitForTimeout(q === tipps[tipps.length - 1] ? 900 : 500); await ruhe(); }
        if (thema === "light") verkehrt.push(...await f.evaluate(VERKEHRT).catch(e => ["nicht gemessen: " + e.message.split("\n")[0]]));
        const t = await f.evaluate(TEXTE).catch(() => null); if (t) { rahmen.push(f); texte.push(...t.map(x => ({ ...x, x: x.x + ox, y: x.y + oy }))); }
      }
      const mit = (await p.screenshot({ animations: "disabled" })).toString("base64"); for (const f of rahmen) await f.addStyleTag({ content: OHNE }).catch(() => {}); await p.waitForTimeout(60);
      const ohne = (await p.screenshot({ animations: "disabled" })).toString("base64"); erg.set([thema, s, w].join(), { alle: await messen({ mit, ohne, texte }), verkehrt, getippt }); await c.close();
    }
  }));
  for (const [thema, s, w] of auftraege) {
    const { alle, verkehrt, getippt } = erg.get([thema, s, w].join()), blass = /#sbPlay/.test(s) ? [] : alle.filter(t => t.k < (t.gross ? GROSS : KLEIN)).sort((x, y) => x.k - y.k), zeile = t => `${t.k.toFixed(2)} „${t.t}“ ${t.f} auf ${t.g} (${t.wer})`;
    ok(alle.length > 12 && !blass.length, `${thema === "light" ? "hell  " : "dunkel"} ${w} #${s}: ${alle.length} Texte lesbar`, alle.length > 12 ? `${blass.length} zu blass: ` + blass.slice(0, 6).map(zeile).join("\n       ") : "die Seite zeigt fast keinen Text, die Messung sagt so nichts");
    if (/@blase/.test(s)) ok(alle.some(t => /hlphint/.test(t.wer)), `${thema === "light" ? "hell  " : "dunkel"} ${w} #${s}: die Sprechblase ist mitgemessen`);
    if (!getippt) ok(false, `#${s}: der Knopf ist nicht da`); if (thema === "light" && verkehrt.length) ok(false, `hell   ${w} #${s}: Bilder richtig herum`, `${verkehrt.length} verkehrt: ` + verkehrt.slice(0, 6).join("\n       "));
    if (process.env.ALLES) for (const t of alle.filter(t => t.k < (t.gross ? 3 : 4.5)).sort((x, y) => x.k - y.k).slice(0, 12)) console.log("       knapp " + zeile(t));
  }
  await b.close(); server.close(); console.log(bad ? `\n${bad} Fehler` : "\nAlle Texte gut lesbar, alle Bilder richtig herum"); process.exit(bad ? 1 : 0);
})().catch(e => { console.log("FEHLER Abbruch: " + e.stack); process.exit(1); });
