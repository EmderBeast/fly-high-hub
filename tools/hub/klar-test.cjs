/* Fehlertexte, die man versteht (hub/klar.js). node tools/hub/klar-test.cjs [Hub-Ordner]   (braucht playwright, rund 8 s)
   - echte Fehler aus dem Browser (kein Netz, voller Speicher, kaputte Datei, kaputtes Bild) und die eigenen Kurzmeldungen werden ein Satz, der sagt, was hilft
   - eigene ganze Sätze bleiben stehen; nur was niemand erwartet hat, geht an die Fehlersammlung
   - im Scanner steht der Satz dort, wo man gerade ist (auch auf „Meine Karten“)
   - „Diese Datei lässt sich nicht lesen“ nur, wenn jemand selbst eine Datei gewählt hat; eine Fehlerseite statt der Daten ist der Hub, ein fehlendes Bild des Hubs das Netz
   - keine Stelle in Scanner, CC und Peak zeigt mehr den rohen Text eines Fehlers */
"use strict";
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, "..", "..")), rd = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".png": "image/png", ".webp": "image/webp" };
let bad = 0; const ok = (c, t, mehr = "") => { if (!c) bad++; console.log((c ? "ok  " : "FEHLER ") + t + (c || !mehr ? "" : `\n         ${mehr}`)); };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
});
(async () => {
  // 1. Keine rohen Fehlertexte: toast(…), say(…), add(…), note/msg/err = … mit .message
  const ZEIGT = /(toastP?\(|say\(|add\(|textContent\s*=|innerHTML|insertAdjacentHTML\(|\bnote\s*=|\bIV\.msg\s*=|\bAC\.err\s*=)[^\n;]{0,160}?\b(e|err|error|ex)\b( && \w+)?\.message(?! ===)/g;
  const CC = require("../cc-seite.cjs")(rd), PK = require("../peak-seite.cjs")(path.join(ROOT, "peak")), funde = [];
  const quellen = Object.assign({ "cc/": String(CC && CC.html || CC), "peak/": String(PK && PK.html || PK) }, Object.fromEntries(["scan", "cc", "peak"].flatMap(d => fs.readdirSync(path.join(ROOT, d)).filter(f => /\.js$/.test(f) && f !== "peak-pot-data.js").map(f => [d + "/" + f, rd(d + "/" + f)]))));
  for (const k in quellen) for (const m of quellen[k].matchAll(ZEIGT)) funde.push(k + ": " + m[0].slice(0, 90));
  ok(!funde.length && quellen["cc/"].length > 4e6, "Scanner, CC und Peak zeigen keinen rohen Fehlertext", funde.join("\n         ") || String(quellen["cc/"].length));

  await new Promise(f => server.listen(0, "127.0.0.1", f)); const BASE = `http://127.0.0.1:${server.address().port}`, b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
  await c.route(u => u.origin !== BASE, r => r.abort()); const p = await c.newPage(); p.setDefaultTimeout(8000); await p.goto(BASE + "/scan/#team"); await p.waitForFunction(() => window.HFHKlar && window.HFHScan !== undefined || window.HFHKlar);
  // 2. Echte Fehler des Browsers und eigene Meldungen
  const T = await p.evaluate(async () => {
    const fang = async f => { try { await f(); return "kein Fehler"; } catch (e) { return HFHKlar(e); } }, out = {}; hfhF.length = 0; window.__warn = console.warn; console.warn = () => {};
    out.netz = await fang(() => fetch("https://example.invalid/x")); out.datei = await fang(() => HFHKlar.lies("<!doctype html>")); out.antwort = await fang(() => fetch("/scan/index.html").then(r => r.json())); out.vorlage = await fang(() => new Promise((g, n) => { const i = new Image(); i.onerror = () => n(new Error("Bild data/refs-game.webp")); i.src = "/scan/data/gibtsnicht.webp"; }));
    out.voll = await fang(() => { try { for (let i = 0; ; i++) localStorage.setItem("voll" + i, "x".repeat(2e6)); } finally { for (let i = 0; i < 9; i++) localStorage.removeItem("voll" + i); } });
    out.skript = await fang(() => new Promise((g, n) => { const s = document.createElement("script"); s.src = "/gibtsnicht.js"; s.onerror = n; document.head.append(s); }));
    for (const [k, m] of [["bild", "Bild blob:http://x/1"], ["teil", "scan/konto.js"], ["teil2", "scan/konto.js fehlt"], ["teil3", "load tierlisten"], ["karte", "capmap.json fehlt"], ["login", "401"], ["login2", "Could not load the capture (403)"], ["hub", "Could not load the capture (502)"], ["halb", "Im Mitschnitt fehlt das Spieler-Paket (0x0901). Spiel ganz schließen"], ["halb2", "Kein Protobuf (Typ 3)"],
      ["fremd", "Kein Mitschnitt der HFH-App"], ["satz", "Could not switch the account"], ["satzde", "Keine Scan-Datei des HFH-Bots"]]) out[k] = await fang(() => { throw new Error(m); });
    const vorher = hfhF.filter(x => x[0].type !== "error").length; out.sonst = await fang(() => { null.x; }); out.sonst2 = await fang(() => { throw new RangeError("Invalid array length"); });
    out.gemeldet = [vorher, hfhF.filter(x => x[0].reason).map(x => x[0].reason.name).join()].join(" "); localStorage.setItem("hfh:lang", "de"); out.deutsch = await fang(() => fetch("https://example.invalid/x")); localStorage.setItem("hfh:lang", "en"); console.warn = window.__warn; return out;
  });
  const soll = { netz: /^No connection to the Hub/, skript: /^No connection/, teil: /^No connection/, teil2: /^No connection/, teil3: /^No connection/, vorlage: /^No connection/, karte: /^No connection/, datei: /^This file cannot be read/, antwort: /not answering right now/, fremd: /^This file cannot be read/, voll: /no space left/, bild: /^This picture cannot be opened/, login: /signed out/, login2: /signed out/, hub: /not answering right now/,
    halb: /^The capture is not complete/, halb2: /^The capture is not complete/, satz: /^Could not switch the account$/, satzde: /^Keine Scan-Datei des HFH-Bots$/, sonst: /^That did not work\. Reload/, sonst2: /^That did not work\. Reload/, gemeldet: /^0 TypeError,RangeError$/, deutsch: /^Keine Verbindung zum Hub/ };
  for (const k in soll) ok(soll[k].test(T[k] || ""), `${k}: ${T[k]}`, "erwartet " + soll[k]);
  // 3. Im Scanner steht der Satz dort, wo man ist
  const kaputt = { name: "x.png", mimeType: "image/png", buffer: Buffer.from("kein Bild") }, sichtbar = s => p.waitForFunction(s => { const e = document.querySelector(s); return e && !e.hidden && e.getClientRects().length && e.textContent; }, s).then(h => h.jsonValue(), () => "");
  await p.evaluate(() => { document.querySelector("#file").dataset.purpose = "team"; }); await p.setInputFiles("#file", kaputt); ok(/cannot be opened/.test(await sichtbar("#msg")), "kaputtes Bild im Team-Scanner");
  await p.click('.snav [data-tab="account"]', { force: true }).catch(() => p.evaluate(() => { location.hash = "account"; })); await p.waitForFunction(() => !document.querySelector("#pg-account").hidden);
  await p.evaluate(() => { document.querySelector("#file").dataset.purpose = "acc"; }); await p.setInputFiles("#file", kaputt); ok(/cannot be opened/.test(await sichtbar("#accMsg")), "kaputtes Bild auf „Meine Karten“: der Hinweis steht auf dieser Seite, nicht auf der verdeckten");
  await p.evaluate(() => { location.hash = "pots"; }); await p.waitForFunction(() => !document.querySelector("#pg-pots").hidden); await p.setInputFiles("#potsFile", { name: "x.json", mimeType: "application/json", buffer: Buffer.from("<html>") });
  ok(/^This file cannot be read/.test(await sichtbar("#potsBox .msg.bad")), "falsche Datei bei den Potentials");
  await p.setInputFiles("#potsFile", { name: "y.json", mimeType: "application/json", buffer: Buffer.from('{"a":1}') }); await p.waitForFunction(() => document.querySelectorAll("#potsBox .msg.bad").length > 1).catch(() => {});
  ok(/^This file cannot be read/.test(await p.evaluate(() => document.querySelector("#potsBox .msg.bad").textContent)), "lesbares JSON, aber kein Mitschnitt: derselbe Satz");
  // 4. Inventar in Peak: Dort hieß eine andere Variable „root“, und die Meldung blieb ganz aus
  const k = await c.newPage(), f = []; k.on("pageerror", e => f.push(e.message)); k.setDefaultTimeout(15000); await k.setViewportSize({ width: 1280, height: 800 }); await k.goto(BASE + "/peak/"); await k.click('.snav [data-nav="inv"]'); await k.waitForSelector("#ivScanF", { state: "attached" }); await k.setInputFiles("#ivScanF", { name: "x.json", mimeType: "application/json", buffer: Buffer.from("kein JSON") });
  const da = await k.waitForFunction(() => /This file cannot be read/.test(document.body.innerText)).then(() => true, () => false); ok(da && !f.length, "falsche Datei im Peak-Inventar", f.join(" | "));
  await b.close(); server.close(); console.log(bad ? `\n${bad} Fehler` : "\nalles ok"); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
