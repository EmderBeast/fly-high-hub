/* Fehler im Hub melden (hub/fehler.js) und wie weit ein Besuch kommt (hub/stats.js), 24.12.2026. node tools/hub/fehler-test.cjs   (braucht playwright, rund 25 s)
   - Jede App hat als erstes Skript dieselbe Zeile, die Fehler sammelt (ZEILE unten). hub/fehler.js lädt erst, wenn es einen gibt
   - Ein Fehler in einer App kommt mit Datei, Zeile, Seite und Browser an, auch aus den Teilen des CC-Simulators. Nichts von dem, was jemand eingegeben hat, verlässt das Gerät:
     Vom Text des Browsers bleibt nur einer der festen Sätze
   - Eine fehlende Datei und eine App, die eine Minute nach dem Laden nicht da ist, werden gemeldet, ein schwaches oder langsames Netz nicht, fremde Skripte und Erweiterungen auch nicht
   - höchstens drei Meldungen je Laden und fünf je Besuch, dieselbe nur einmal; wer nicht gezählt werden will, meldet nichts
   - Der Dienst kennt dieselben Sätze, säubert den Rest noch einmal und nimmt höchstens 100 verschiedene Fehler am Tag */
"use strict";
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.resolve(__dirname, "..", ".."), lies = f => fs.readFileSync(path.join(ROOT, f), "utf8");
let bad = 0; const ok = (c, t, x) => { if (!c) bad++; console.log((c ? "ok     " : "FEHLER ") + t + (c || x === undefined ? "" : "  " + JSON.stringify(x).slice(0, 700))); };
const ZEILE = '<script>(function(w){var o=w,f;try{if(w.parent.hfhF)o=w.parent}catch(e){}f=o.hfhF=o.hfhF||[];function g(e){if(!/^(IMG|VIDEO|SOURCE)$/.test(e.target&&e.target.nodeName))f.push([e,w])}w.addEventListener("error",g,true);w.addEventListener("unhandledrejection",g)})(window)</script>';
const APPS = [...lies("index.html").match(/const TABS = \{([^}]+)\}/)[1].matchAll(/"([a-z]+)\/"/g)].map(m => m[1]);

function dateien() {
  const ohne = ["", ...APPS.map(a => a + "/")].map(d => d + "index.html").filter(f => { const s = lies(f), i = s.indexOf(ZEILE); return i < 0 || i !== s.search(/<script/i); });
  ok(APPS.length === 8 && !ohne.length, `der Hub und alle ${APPS.length} Apps sammeln Fehler vom ersten Skript an`, ohne);
  // Beide Dateien müssen gerade dort laufen, wo der Rest nicht mehr läuft
  const neu = ["hub/stats.js", "hub/fehler.js"].filter(f => /\?\.[\w([]|\?\?|\|\|=|&&=|catch \{|\.replaceAll\(|\.at\(|\.flat\(|\(\?<[=!]/.test(lies(f).replace(/\/\/.*|\/\*[^]*?\*\//g, ""))); ok(!neu.length, "Zählung und Meldung laufen auch in alten Browsern", neu);
}

// Echte Fehler aus diesem Programm, mit „Sarah“ und „Moritz“ als Eingabe, durch hub/fehler.js geschickt: Was davon verschickt würde, ist die Art, die Stelle und höchstens ein fester Satz
function texte() {
  const liste = f => { const m = /const SATZ = (\[[^\]]+\]);/.exec(lies(f)); return m ? JSON.parse(m[1]) : []; }, SATZ = liste("hub/fehler.js"); ok(SATZ.length > 25 && SATZ.join("|") === liste("functions/api/stats/[[path]].js").join("|"), `die ${SATZ.length} festen Sätze sind in der Seite und im Dienst dieselben`);
  const S = "Sarah", wirf = { "Cannot read properties of undefined": () => { let t; t[S]; }, "Cannot set properties of null": () => { const t = null; t.Sarah = S; }, "is not a function": () => [1].map(S), "is not defined": () => vm.runInThisContext("SarahGibtEsNicht"), "is not iterable": () => new Map(5), "undefined or null to object": () => Object.keys(null),
    "Maximum call stack": () => { const f = () => f(); f(); }, "array length": () => new Array(-1), "Invalid time value": () => new Date(S).toISOString(), "egular expression": () => new RegExp("Sarah("), "constant variable": () => vm.runInThisContext("(() => { const Sarah = 1; Sarah = 2; })()"), "before initialization": () => vm.runInThisContext("(() => { Sarah; let Sarah; })()") };
  const jsons = ["Sarah\nMax und Moritz", '{"Sarah": Moritz}', '{"Team": "Sarah', "", "Sarah JSON"].map(x => () => JSON.parse(x)), ohne = [() => new Map([S]), () => "a" in S, () => new Promise(S), () => decodeURIComponent("%Sarah"), () => new Intl.NumberFormat("sarah_moritz"), () => { throw new Error("Team Sarah gibt es nicht"); }, () => { throw new RangeError("Sarah ist zu groß"); }, () => Object.defineProperty(S, "x", {}), () => { "use strict"; S.x = 1; }];
  const aus = [], schick = (e, art) => { const w = { hfhF: [], navigator: { userAgent: "Chrome/143 Mobile" }, location: { origin: "https://h", href: "https://h/me/", hash: "#me", pathname: "/" }, URL, fetch: () => new Promise(() => {}) }; w.window = w; w.HFHStat = { off: () => false, seite: () => "me", send: x => aus.push(x) };
    vm.runInNewContext(lies("hub/fehler.js"), w); const vor = aus.length; w.hfhF.push([art === "Versprechen" ? { type: "unhandledrejection", reason: e } : { type: "error", error: e, message: "Uncaught " + e, filename: "https://h/me/app.js", lineno: 7, colno: 3 }, w]); return aus[vor]; };
  const fang = f => { try { f(); } catch (e) { return e; } return null; }, falsch = []; for (const [satz, f] of Object.entries(wirf)) { const e = fang(f), r = e && schick(e); if (!r || r.t !== satz || r.k !== e.name || r.f !== "me/app.js:7:3") falsch.push([satz, String(e), r]); }
  for (const f of jsons) { const r = schick(fang(f)); if (!r || r.t !== "JSON" || r.k !== "SyntaxError") falsch.push([String(fang(f)), r]); } for (const f of ohne) { const e = fang(f), r = e && schick(e); if (!r || !(r.t === "" || SATZ.includes(r.t))) falsch.push([String(e), r]); }
  // Schwaches Netz in Chrome, Firefox und Safari ist kein Fehler. Ein echter Fehler, in dessen Text zufällig „cancel“ oder „fetch“ steht, schon
  const still = ["Failed to fetch", "Failed to fetch dynamically imported module: https://h/x.js", "network error", "NetworkError when attempting to fetch resource.", "Load failed", "The network connection was lost.", "The Internet connection appears to be offline.", "The request timed out.", "cancelled", "Could not connect to the server."].filter(t => ["Versprechen", ""].some(art => schick(new TypeError(t), art))),
    laut = [["Cannot read properties of undefined (reading 'cancel')", "Cannot read properties of undefined"], ["x.fetchAll is not a function", "is not a function"], ["undefined is not an object (evaluating 'navigator.connection.saveData')", "is not an object"]].filter(([t, soll]) => (schick(new TypeError(t)) || {}).t !== soll); ok(!still.length && !laut.length, "schwaches Netz in drei Browsern ist kein Fehler, „reading 'cancel'“ schon", [still, laut]);
  // Im Versprechen: die oberste Zeile mit einer Datei. Teile des CC-Simulators nennen sich ohne Adresse, Firefox und Safari schreiben den Stapel anders
  const stapel = (s, name = "TypeError") => { const e = new Error("Sarah"); e.name = name; e.stack = s; const r = schick(e, "Versprechen"); return r ? r.f : ""; };
  const wo = [["TypeError: Sarah\n    at async f (data/ui.518b.js:1:29)\n    at https://h/me/index.html:9:9", "me/data/ui.518b.js:1:29"], ["TypeError: Sarah:1:2x\n    at <anonymous>:1:2\n    at eval (eval at x (https://h/me/:4:4), <anonymous>:1:1)\n    at g (https://h/me/app.js?v=9:12:3)", "me/app.js:12:3"], ["f@https://h/me/app.js?v=9:5:6\n", "me/app.js:5:6"], ["f@https://h/me/ line 9 > eval:1:29\n@https://h/me/:3:4", "me/index.html:3:4"],
    ["f@[native code]\nasync*g@https://h/hub/shell.js:8:1", "hub/shell.js:8:1"], ["TypeError: x\n    at inj (chrome-extension://abc/inject.js:1:2)\n    at https://h/me/app.js:1:1", ""], ["TypeError: Sarah\n    at Moritz", ""]].filter(([s, soll]) => stapel(s) !== soll).map(([s, soll]) => [soll, stapel(s)]);
  for (const x of [{ name: "Team Sarah", players: [] }, "Sarah", { name: "SarahError", message: "Sarah" }, null, undefined, 5]) if (schick(x, "Versprechen")) falsch.push(["kein Fehler, trotzdem gemeldet", x]);
  ok(!falsch.length && aus.length > 25 && !/Sarah|Moritz|Max und|Team/i.test(JSON.stringify(aus)), `${aus.length} echte Fehler: Art, Stelle und höchstens ein fester Satz, nichts Eingegebenes`, falsch.concat(aus.filter(x => /Sarah|Moritz|Max und|Team/i.test(JSON.stringify(x)))).slice(0, 3)); ok(!wo.length, "Stelle aus dem Stapel: Teile des CC-Simulators, Firefox, Safari, eval; Erweiterungen zählen nicht", wo);
}

async function dienst() {
  const { fakeD1 } = await import("../client/d1.mjs"), { onRequest } = await import("../../functions/api/stats/[[path]].js"), { db, raw } = fakeD1({ slow: false });
  let ip = 0; const send = (b, h) => onRequest({ env: { ACCOUNTS_DB: db }, params: { path: ["hit"] }, request: new Request("https://x/api/stats/hit", { method: "POST", body: JSON.stringify(b), headers: { "content-type": "text/plain", origin: "https://fly-high-hub.pages.dev", "user-agent": "Mozilla/5.0", "cf-connecting-ip": `10.0.${ip >> 8}.${ip++ & 255}`, ...h } }) });
  const rows = () => Object.fromEntries(raw.prepare(`SELECT k, n FROM stat_days WHERE k != '#n'`).all().map(r => [r.k, r.n]));
  await send({ p: "me/for-you", c: 2, b: "wiki/player-5701" }); await send({ p: "me/save", c: 3 }); await send({ p: "me", c: 4 }); await send({ p: "reso/cc", c: "5" });
  let r = rows(); ok(r["deep:2"] === 1 && r["stay:wiki/player-5701"] === 1 && r["deep:3"] === 1 && Object.keys(r).filter(k => /^(deep|stay)/.test(k)).length === 3 && r["pg:me"] === 1 && r["pg:reso/cc"] === 1 && r.pv === 4, "zweite, dritte und fünfte Seite zählen, sonst nichts", r);
  const x = { x: 1, p: "cc/lineup?team=Sarah", k: "TypeError", f: "cc/index.html:16203:12", t: "Cannot read properties of undefined", b: "chrome-m" };
  await send(x); await send(x); await send({ ...x, p: "app/spielen", b: "app-2.7.1" }); await send({ ...x, k: "<b>", f: "a|b<script>", t: "Sarah 'x' 4711 | <img src=x>" }); await send({ x: 1, p: "wiki/home", k: "" }); await send(x, { "user-agent": "curl/8" }); await send(x, { origin: "https://irgendwo.example" });
  r = rows(); const e = Object.keys(r).filter(k => k.startsWith("err:"));
  ok(r["err:cc/lineup|chrome-m|TypeError|cc/index.html:16203:12|Cannot read properties of undefined"] === 2 && r["err:app/spielen|app-2.7.1|TypeError|cc/index.html:16203:12|Cannot read properties of undefined"] === 1 && e.length === 3, "Fehler zählen je Seite, Browser und Stelle; Skripte und fremde Seiten nicht", e);
  ok(e.every(k => k.split("|").length === 5) && !/Sarah|[<>"'&]/.test(e.join()), "der Dienst säubert noch einmal selbst und nimmt nur die festen Sätze", e);
  for (let i = 0; i < 130; i++) await send({ ...x, f: `me/app.js:${i}:1` }); await send(x); await send({ p: "wiki/home" });
  r = rows(); ok(Object.keys(r).filter(k => k.startsWith("err:")).length === 100 && r["err:cc/lineup|chrome-m|TypeError|cc/index.html:16203:12|" + x.t] === 3 && r["pg:wiki/home"] === 1, "nach 100 verschiedenen Fehlern am Tag zählen nur bekannte weiter, Besuche immer", Object.keys(r).length);
}

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
async function browser() {
  const server = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split("?")[0]); if (u.startsWith("/api/")) { r.writeHead(204); return r.end(); } if (u.endsWith("/")) u += "index.html"; const f = path.join(ROOT, u);
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
  await new Promise(d => server.listen(0, "127.0.0.1", d)); const BASE = `http://127.0.0.1:${server.address().port}/index.html`, b = await chromium.launch();
  const UA = "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36";
  const open = async (hash, wege, ls) => { const c = await b.newContext({ viewport: { width: 390, height: 844 }, userAgent: UA, serviceWorkers: "block", locale: "en-US" }), p = await c.newPage(), m = [], geladen = []; p.on("request", q => { geladen.push(new URL(q.url()).pathname); });
    // sendBeacon-Körper gibt playwright nicht immer her: über fetch schicken lassen
    await p.addInitScript(o => { delete Navigator.prototype.sendBeacon; for (const k in o) if (localStorage.getItem(k) === null) localStorage.setItem(k, o[k]); }, { "st:test": "1", ...ls });
    await p.route("**/api/stats/hit", r => { m.push(JSON.parse(r.request().postData())); return r.fulfill({ status: 204 }); });
    for (const [was, tu] of wege || []) await p.route(was, tu); await p.goto(BASE + hash); return { p, m, geladen, zu: () => c.close() }; };
  const an = (text) => r => r.fetch().then(async x => r.fulfill({ response: x, body: await x.text() + "\n" + text })), warte = p => p.waitForFunction(() => { const l = document.getElementById("load"); return window.HFHStat && HFHStat.seite() && (!l.classList.contains("on") || l.dataset.aus); }, null, { timeout: 30000 }), kurz = (p, n = 900) => p.waitForTimeout(n);
  const F = m => m.filter(x => x.x);

  const eingaben = async () => {
    const { p, m, geladen, zu } = await open("#me/for-you", [["**/me/app.js*", an(`setTimeout(() => { const team = {}; team["Team Sarah"].name = "Sarah"; }, 40); setTimeout(() => { throw new Error("Team von Sarah 4711 gibt es nicht"); }, 80);
      setTimeout(() => Promise.reject(new RangeError("Invalid count “Sarah” at https://x.example/?k=9 99")), 120); addEventListener("unhandledrejection", () => setTimeout(() => { nichtDa(); }, 40), { once: true });`)]]);   // der vierte erst nach dem dritten, sonst tauschen sie auf einem vollen Rechner die Plätze
    const bis = async n => { for (let i = 0; i < 100 && F(m).length < n; i++) await p.waitForTimeout(100); await kurz(p, 600); };
    await warte(p); await bis(3); const f = F(m), z = lies("me/app.js").split("\n").length + 1;
    ok(f.length === 3, "drei Meldungen, die vierte bleibt weg", f); const [a, e, r] = f;
    ok(a && a.k === "TypeError" && new RegExp(`^me/app\\.js:${z}:\\d+$`).test(a.f) && a.t === "Cannot set properties of undefined" && a.p === "me/for-you" && a.b === "chrome-m", "Fehler in einer App: Datei, Zeile, Seite, Browser und der feste Text", a);
    ok(e && e.k === "Error" && e.t === "" && e.f, "eigene Texte bleiben auf dem Gerät", e); ok(r && r.k === "RangeError" && r.t === "" && /^me\/app\.js:/.test(r.f), "vergessenes Versprechen: Stelle aus dem Stapel", r);
    ok(!/Sarah|4711|example|99/.test(JSON.stringify(m)), "keine Eingabe, Zahl oder Adresse geht mit");
    await p.reload(); await warte(p); await bis(4); const g = F(m); ok(g.length === 4 && g[3].k === "ReferenceError" && g[3].t === "is not defined", "nach dem Neuladen kommt nur, was noch nicht gemeldet ist", g.slice(3)); ok(geladen.filter(x => x === "/hub/fehler.js").length === 2, "hub/fehler.js kam je Laden einmal"); await zu(); };
  const stumm = async () => {
    const { p, m, geladen, zu } = await open("#me/for-you"); await warte(p); await kurz(p); ok(!F(m).length && !geladen.includes("/hub/fehler.js"), "ohne Fehler lädt nichts zusätzlich und nichts wird gemeldet", F(m));
    await p.evaluate(() => { const los = (o) => dispatchEvent(new ErrorEvent("error", o)); los({ message: "Script error." }); los({ message: "ResizeObserver loop completed with undelivered notifications.", filename: location.href, lineno: 1 });
      los({ message: "Uncaught TypeError: x is not a function", filename: "chrome-extension://abcdef/inject.js", lineno: 3, colno: 4, error: new TypeError("x is not a function") }); Promise.reject(new TypeError("Failed to fetch")); Promise.reject(new DOMException("weg", "AbortError")); Promise.reject("nur Text");
      const i = new Image(); i.src = "/gibt-es-nicht.png"; document.body.append(i); });
    await kurz(p); ok(!F(m).length, "Erweiterungen, fremde Skripte, schwaches Netz, Abbrüche und fehlende Bilder sind kein Fehler", F(m)); await zu(); };
  const aus = async () => { const { p, m, geladen, zu } = await open("#me/for-you", [["**/me/app.js*", an("setTimeout(() => { nichtDa(); }, 40);")]], { "st:off": "1" }); await warte(p); await kurz(p); ok(!m.length && !geladen.includes("/hub/fehler.js"), "wer nicht gezählt werden will, meldet auch keine Fehler", m); await zu(); };
  // Eine App ohne Knöpfe: So sieht der CC-Simulator aus, wenn sein Skript nicht läuft (die Knöpfe baut es selbst)
  const leer = fremd => [["**/cc/", r => r.fulfill({ contentType: "text/html", body: `<!doctype html><html><head>${ZEILE}</head><body><nav class="snav"></nav><script src="/cc/data/fehlt.js"></script></body></html>` })], ["**/cc/data/fehlt.js", r => fremd ? r.abort() : r.fulfill({ status: 404, body: "" })]];
  // Die Hülle wartet eine Minute, hier zwei Sekunden
  const flott = ["**/hub/shell.min.js*", r => r.fetch().then(async x => { const t = await x.text(); ok(t.includes("}, 48e3);"), "die Hülle meldet erst nach einer Minute"); return r.fulfill({ response: x, body: t.replace("}, 48e3);", "}, 2e3);") }); })];
  const weg = async () => { const { p, m, zu } = await open("#cc/lineup", [flott, ...leer(false)]); await warte(p); await kurz(p); ok(F(m).length === 1, "nach zwölf Sekunden ist es noch keine Meldung", F(m)); await kurz(p, 2000); const f = F(m);
    ok(f.length === 2 && f[0].k === "File404" && f[0].f === "cc/data/fehlt.js" && f[1].k === "Start" && f[1].f === "cc/index.html" && f[1].p === "cc/lineup", "eine Datei fehlt, die App kommt nicht hoch: beides kommt an", f); await zu(); };
  const netz = async () => { const { p, m, zu } = await open("#cc/lineup", [flott, ...leer(true)]); await warte(p); await kurz(p, 2900); ok(!F(m).length, "schwaches Netz: keine Meldung, auch wenn die App deshalb nicht hochkommt", F(m)); await zu(); };
  // Die Seite der App selbst kommt nicht an: Im Rahmen steht die Fehlerseite des Browsers
  const ganz = async () => { const { p, m, zu } = await open("#cc/lineup", [flott, ["**/cc/", r => r.abort()]]); await warte(p); await kurz(p, 2900); ok(!F(m).length, "die App selbst kam nicht an: auch das ist das Netz", F(m)); await zu(); };
  // Ein vergessener Fehler in einem Teil des CC-Simulators, den die Seite über eval lädt
  const teil = async () => { const { p, m, zu } = await open("#cc/lineup", [["**/cc/data/ui.*.js", an(";setTimeout(async () => { const team = {}; team.Sarah.name = 1; }, 60);")]]); for (let i = 0; i < 200 && !F(m).length; i++) await p.waitForTimeout(100); const f = F(m);
    ok(f.length === 1 && f[0].k === "TypeError" && /^cc\/data\/ui\.\w+\.js:\d+:\d+$/.test(f[0].f) && f[0].t === "Cannot set properties of undefined" && f[0].p === "cc/lineup", "Fehler in einem Teil des CC-Simulators: die Stelle in diesem Teil", f); await zu(); };
  const tief = async () => { const { p, m, zu } = await open("#me/for-you"), S = () => m.filter(x => !x.x && !x.e); const da = h => p.waitForFunction(h => window.HFHStat && HFHStat.seite() === h, h, { timeout: 30000 }).then(() => kurz(p, 150)), geh = async h => { await p.evaluate(h => { location.hash = h; }, h); await da(h.slice(1)); };
    await da("me/for-you"); await geh("#me/save"); await p.reload(); await da("me/save"); await geh("#more"); await geh("#me/for-you"); await geh("#me"); await geh("#me/save"); const s = S(), z = s.map(x => [x.p, x.v || 0, x.c || 0, x.b || ""].join(" ").trim());
    ok(s.length === 7 && s[0].v === 1 && !s[0].c && s[1].c === 2 && s[1].b === "me/for-you" && !s[2].c && !s[2].v && s[3].c === 3 && !s[4].c && s[5].p === "me" && s[5].c === 5 && !s[6].c, "ein Besuch meldet seine zweite, dritte und fünfte Seite, Neuladen zählt nicht dazu", z); await zu(); };
  await Promise.all([eingaben(), stumm(), aus(), weg(), netz(), ganz(), teil(), tief()]); await b.close(); server.close();
}
dateien(); texte(); dienst().then(browser).then(() => { console.log(bad ? `\n${bad} Fehler` : "\nAlles ok"); process.exit(bad ? 1 : 0); }, e => { console.error(e); process.exit(1); });
