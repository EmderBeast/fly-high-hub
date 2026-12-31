/* „Stimmt nicht?“ auf jeder Hub-Seite (hub/wrong-knopf.js, Fenster in hub/wrong.js), im echten Browser und mit dem echten Dienst (23.12.2026).
   node tools/hub/stimmt-nicht-test.cjs [hub-root]   (braucht playwright, rund 60 s)

   Es geht NIE eine Meldung an die echte Seite: der Test startet einen eigenen Server auf 127.0.0.1. Dort antwortet functions/api/client/feedback.js
   selbst, mit einer Datenbank im Arbeitsspeicher. Alles, was nicht an 127.0.0.1 geht, wird gesperrt; ein Versuch an die echte Adresse ist ein Fehler.

   Geprüft wird, was der Knopf verspricht:
   - er steht auf jeder Seite, verdeckt nichts und wird nicht verdeckt (390×844 und 1280×720), nichts ist breiter als der Bildschirm
   - die Meldung kommt vollständig an: Seite, Grund, Text, Zitat, Version, Sprache, Bildschirm. Keine Cookies, also kein Konto
   - zu kurz, Tageslimit (429), Fehler, offline: der Text geht nie verloren, „Nochmal versuchen“ schickt ihn, Kopieren und Discord als Ausweg
   - Entwurf je Seite, auch nach dem Neuladen; markierter Text wird als Zitat vorgeschlagen
   - Tastatur: öffnen, Grund wählen, schreiben, abschicken, Esc; der Fokus kommt zum Knopf zurück
   - fünf Sprachen vollständig, in jeder Größe passt das Fenster auf den Bildschirm */
"use strict";
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), { pathToFileURL } = require("url");
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, "..", "..")), W = require(path.join(ROOT, "hub", "wrong.js"));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? "ok  " : "FEHLER ") + t); };
const LIMIT = 2000;

// ---------- Der echte Dienst mit einer Datenbank im Arbeitsspeicher (wie tools/client/feedback-test.mjs) ----------
async function dienst() {
  const { fakeD1 } = await import(pathToFileURL(path.join(ROOT, "tools/client/d1.mjs"))), { db, raw } = fakeD1({ slow: false });
  raw.exec("CREATE TABLE users (id TEXT PRIMARY KEY, name TEXT, avatar TEXT); CREATE TABLE client_tokens (id INTEGER PRIMARY KEY, th TEXT, uid TEXT, seen INTEGER); CREATE TABLE sessions (th TEXT PRIMARY KEY, uid TEXT, expires INTEGER)");
  const { onRequest } = await import(pathToFileURL(path.join(ROOT, "functions/api/client/feedback.js")));
  return { post: (body, ip, head = { "content-type": "application/json" }) => onRequest({ env: { ACCOUNTS_DB: db }, request: new Request("http://x/api/client/feedback", { method: "POST", headers: { "cf-connecting-ip": ip, ...head }, body }) }),
    liste: () => raw.prepare("SELECT kind, text, page, version, lang, uid, name FROM client_feedback ORDER BY id").all() };
}
// Jeder Ablauf hat seinen eigenen Zustand (Kopfzeile x-test) und seine eigene IP: { wie: "echt" | Zahl, warte: ms, posts: [{ body, head }] }
const lagen = {}; let D;
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split("?")[0]);
  if (p === "/api/client/feedback" && q.method === "POST") {
    const l = lagen[q.headers["x-test"]]; let b = ""; q.on("data", d => { b += d; });
    q.on("end", async () => { l.posts.push({ body: b, head: q.headers }); if (l.warte) await new Promise(f => setTimeout(f, l.warte));
      if (l.wie !== "echt") { r.writeHead(l.wie, { "content-type": "application/json" }); return r.end('{"error":"Test"}'); }
      const a = await D.post(b, l.ip); r.writeHead(a.status, { "content-type": "application/json" }); r.end(await a.text()); });
    return;
  }
  if (p.endsWith("/")) p += "index.html"; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": TYPES[path.extname(f).toLowerCase()] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
});

// ---------- Teil 1: Meldung zusammenbauen, ohne Browser ----------
async function kern() {
  const r = { reason: "number", addr: "wiki/player-5704", name: "KOSHI SUGAWARA (Winter Sports)", text: "Banner 12/23/2026 – 01/06/2027, not 2026-12-30. 12 %, not 10 %", quote: " KOSHI\n  SUGAWARA ", ver: "2026-11-26", lang: "en", screen: "390×844" };
  const a = W.payload(r); ok(a.kind === "bug" && a.page === "hub:wiki/player-5704" && a.version === "2026-11-26" && a.lang === "en", "Nutzlast: Art, Seite, Version, Sprache");
  ok(/^Zahl oder Ergebnis falsch\n/.test(a.text) && a.text.includes("„KOSHI SUGAWARA“") && a.text.includes("390×844"), "Text: Grund auf Deutsch (für die Liste), Zitat, Bildschirm");
  const lang = W.payload({ ...r, addr: "wiki/bond-" + "a".repeat(60), text: "x".repeat(5000), quote: "y ".repeat(900), name: "n".repeat(300), ver: "v".repeat(90) });
  ok(lang.page.length === 40 && lang.version.length === 30 && lang.text.length <= LIMIT && lang.text.includes("Bildschirm") && lang.text.includes("wiki/bond-" + "a".repeat(60)), `viel zu lang wird gekürzt, die ganze Adresse steht dann im Text (${lang.text.length} von ${LIMIT})`);
  ok(W.payload({ ...r, reason: "idea" }).kind === "idea" && W.payload({ ...r, reason: "" }).kind === "other", "Idee bleibt Idee, ohne Grund: Sonstiges");
  ok(!W.enough(" a b ") && W.enough("abcde"), "mindestens 5 Zeichen, Leerzeichen zählen nicht");
  const x = await (await D.post(JSON.stringify(a), "10.0.0.1")).json(), row = D.liste().pop();
  ok(x.ok && row.page === a.page && row.version === a.version && row.kind === "bug" && !row.uid && !row.name, "der echte Dienst nimmt sie an, ohne Konto und Name");
  ok(!/\[(number|email)\]/.test(row.text), "Datumsangaben kommen heil an: " + JSON.stringify(row.text.split("\n")[1]));
  // Das Fenster warnt genau dann, wenn der echte Dienst etwas schwärzt. Bausteine in allen Paaren: der eine Nachbar darf den anderen nicht verdecken
  const teile = ["https://discord.com/channels/123456789012345678/1", "https://youtu.be/12345678901", "12/16/2026", "2026-12-23", "2026-12-23 12:00", "12 34 56 78 90 12", "+49 170 1234567", "x.org/a/1234567890123", "me@example.org", "120 500 98 200", "12 %", "discord.gg/1234567890123", "(www.youtube.com/watch?v=1234567890123)",
    "02-2012-3456", "12/2026 - 01/2027", "25-20 27-25 15-13", "924000000", "UID", "téléphone", "Score", "Match 3-1 25-20 25-18", "seit 12/2026 25"];
  const zeilen = f => { const t = fs.readFileSync(path.join(ROOT, f), "utf8"), a = t.indexOf("// >>> Nummern schwärzen"), z = t.indexOf("// <<<", a); return a > 0 && z > a ? t.slice(a, z).split("\n").map(s => s.trim()).join("\n") : f; };
  ok(zeilen("functions/api/client/feedback.js") === zeilen("hub/wrong.js"), "Fenster und Dienst schwärzen mit denselben Zeilen");
  let nr = 0; const falsch = [];
  for (const a of teile) for (const z of teile) for (const mitte of [" ", "-", ", "]) {
    const text = a + mitte + z; await D.post(JSON.stringify({ text }), `10.3.${nr >> 8}.${nr++ & 255}`); const da = D.liste().pop().text;
    if ((W.blacked(text) || "") !== (da.includes("[email]") ? "mail" : /\[number\]|\dx{6}/.test(da) ? "number" : "")) falsch.push(text + " → " + da);
  }
  ok(!falsch.length && W.blacked(teile[5]) === "number" && !W.blacked(teile[0]) && !W.blacked(r.text), `was der Dienst schwärzt, weiß das Fenster vorher (${nr} Texte) ${falsch.slice(0, 3).join(" | ")}`);
  // Was lesbar bleibt (der Beleg), wovon nur die Millionen bleiben (neun Ziffern: Punkte oder Telefon, das sieht man nicht) und was ganz geschwärzt wird
  const lesbar = ["Match 3-1 25-20 25-18 22-25 25-23", "25-20 25-18 12-10", "5-3 5-4 5-2", "30-28 21-23 16-16", "seit 12/2026 25 Pulls", "seit 12/2026 120 Pulls", "12/2026 10 Uhr", "924.000.000 und 924,000,000", "924M", "Score: https://youtu.be/abc 12.345.678"],
    halb = { "Score 924000000": "Score 924xxxxxx", "Score: https://youtu.be/abc 924000000": "Score: https://youtu.be/abc 924xxxxxx", "Pontuação 924 000 000": "Pontuação 924xxxxxx", "Meine Punkte fehlen, schreib mir: 151234567": "Meine Punkte fehlen, schreib mir: 151xxxxxx", "sim, 912345678": "sim, 912xxxxxx", "ID: 123456789 score 50": "ID: 123xxxxxx score 50", "912 345 678": "912xxxxxx", "02/2034 567": "022xxxxxx" },
    schwarz = ["02-2012-3456", "02-2026-3456", "02/2026 345678", "12-34 56-78 90-12", "+49 170 1234567", "+49 170 123", "06 12 34 56 78", "1234567890"], anders = [];
  for (const [text, soll] of [...lesbar.map(x => [x, x]), ...Object.entries(halb), ...schwarz.map(x => [x, "[number]"])]) {
    await D.post(JSON.stringify({ text: text + " ." }), `10.4.0.${nr++ & 255}`); const da = D.liste().pop().text; if (da !== soll + " ." || (W.blacked(text) === "number") !== (soll !== text)) anders.push(text + " → " + da);
  }
  ok(!anders.length, `Spielstände, Monate und Punkte mit Trennzeichen bleiben lesbar, Nummern von Leuten nicht (${nr}) ${anders.join(" | ")}`);
  // Das Fenster rechnet am fertigen Text: Name der Seite, Text und Zitat stehen dort zusammen, färben aber nicht aufeinander ab
  const an = []; for (const [mehr, soll] of [[{ text: "Score 924.000.000", quote: "" }, false], [{ text: "Meine Punkte", quote: "924000000" }, true], [{ text: "Score 924000000", quote: "" }, true], [{ text: "falsch", quote: "25-20 27-25" }, false], [{ name: "Konto 123 456 789 0", text: "Score stimmt nicht", quote: "" }, false]]) {
    const m = { ...r, ...mehr }; await D.post(JSON.stringify(W.payload(m)), `10.5.0.${nr++ & 255}`); const da = D.liste().pop().text.split("\nSeite: ")[0]; if ((W.warns(m) === "number") !== soll || /\[number\]|\dx{6}/.test(da) !== soll) an.push(JSON.stringify(mehr) + " → " + da); }
  ok(!an.length, "Warnung im Fenster = was der Dienst an Text und Zitat schwärzt " + an.join(" | "));
  // Markierte Tabellenzeilen: die Zellen kommen mit Tabulator, die Zeilen mit Umbruch. Ohne Trenner sähe „12 345 678 90“ wie eine Telefonnummer aus
  const tab = W.payload({ ...r, quote: "KENMA\t120500\t98200\t4300\nOIKAWA\t118000\t97000\n12\n345\n678\n90" }); await D.post(JSON.stringify(tab), "10.0.0.3");
  ok(!/\[number\]/.test(D.liste().pop().text) && tab.text.includes("120500 | 98200 | 4300") && tab.text.includes("12 | 345 | 678 | 90"), "markierte Tabellenzeile kommt mit allen Zahlen an: " + (/„(.*)“/.exec(tab.text) || [])[1]);
  const form = o => Object.entries(o).map(([k, v]) => k + ":" + (Array.isArray(v) ? v.length + (v.every(Boolean) ? "" : "leer") : typeof v === "function" ? "f" : v ? "t" : "leer")).join();
  ok(["de", "es", "fr", "pt"].every(l => form(W.TX[l]) === form(W.TX.en)) && !/leer/.test(form(W.TX.en)), "alle Texte in fünf Sprachen vollständig");
}

// ---------- Teil 2: im Browser ----------
const PC = { width: 1280, height: 720 }, HANDY = { width: 390, height: 844 };
const SEITEN = ["wiki/home", "wiki/players", "wiki/player-5704", "wiki/events", "cc/lineup", "cc/tierlist", "peak/meta", "peak/lineup", "cc/potentials", "cc/resonance", "me/save", "scan/team", "com/feed", "cc-home", "peak-home", "pulls", "more"];
let BASE = "", n = 0; const fremd = [];
async function start(b, name, vp, hash, extra = {}) {
  const l = lagen[name] = { wie: "echt", posts: [], ip: "10.1.0." + ++n }, handy = vp.width < 600;
  const c = await b.newContext({ viewport: vp, locale: "en-US", serviceWorkers: "block", isMobile: handy, hasTouch: handy, extraHTTPHeaders: { "x-test": name }, ...extra });
  await c.addCookies([{ name: "hfh_s", value: "geheim".repeat(6), url: BASE }]);   // angemeldet: das Cookie darf trotzdem nicht mitgehen
  await c.route(u => u.hostname !== "127.0.0.1" && /^https?:/.test(u.protocol), r => { if (/fly-high-hub|\/api\//.test(r.request().url()) && r.request().method() !== "GET") fremd.push(r.request().url()); return r.abort(); });
  const p = await c.newPage(); p.errs = []; p.on("pageerror", e => p.errs.push(String(e.message || e)));
  await p.goto(`${BASE}/index.html#${hash}`); return { p, c, l };
}
const bis = async (p, f, gut = Boolean, ms = 15000) => { let v; for (const t0 = Date.now(); ; ) { try { v = await f(); } catch (e) { v = undefined; } if (gut(v) || Date.now() - t0 > ms) return v; await p.waitForTimeout(120); } };
const zeige = async (p, hash) => { await p.evaluate(h => { location.hash = h; }, hash);
  await bis(p, () => p.evaluate(() => { const f = document.querySelector("main iframe.on"); return !document.querySelector("#load.on") && (f ? !!f.contentDocument.querySelector(".mainc > .hub-end") : !!document.querySelector("#area.on > .hub-end")); }));
  await bis(p, () => p.evaluate(h => { const w = window.HFHShell.where(); return w.addr === h && w.name; }, hash)); };
// Sichtbarer Knopf der Seite, oben (PC) oder am Ende (Handy). ort: "kopf" | "ende"
const SEL = { kopf: ".hub-tools > .hub-wrong, #area > .hub-wrong", ende: ".hub-end > .hub-wrong" };
const rahmen = async p => { const h = await p.$("main iframe.on"); return h ? h.contentFrame() : p.mainFrame(); };
const knopf = async (p, ort) => { for (const h of await (await rahmen(p)).$$(SEL[ort])) if (await h.isVisible()) return h; return null; };
// Liegt etwas auf dem Knopf, oder er auf etwas? Geprüft in der App und noch einmal in der Hülle darüber (Leiste unten, Chat, Hinweise)
const lage = (p, ort) => p.evaluate(([sel, ende]) => {
  const f = document.querySelector("main iframe.on"), d = f ? f.contentDocument : document, s = f ? d.scrollingElement : document.getElementById("area");
  s.scrollTop = ende ? 1e7 : 0; const k = [...d.querySelectorAll(sel)].find(e => e.getClientRects().length); if (!k) return { fehlt: true };
  const r = k.getBoundingClientRect(), o = f ? f.getBoundingClientRect() : { left: 0, top: 0 }, pts = [[r.left + 5, r.top + r.height / 2], [r.left + r.width / 2, r.top + r.height / 2], [r.right - 5, r.top + r.height / 2]];
  const verdeckt = pts.some(([x, y]) => { const e = d.elementFromPoint(x, y), a = document.elementFromPoint(o.left + x, o.top + y); return !(e && k.contains(e)) || !(f ? a === f : a && k.contains(a)); });
  const auf = [...d.querySelectorAll("a, button, input, select, textarea, summary, h1")].filter(e => e !== k && !e.contains(k) && e.checkVisibility() && e.offsetWidth > 1).filter(e => {
    let q = [e.getBoundingClientRect()]; if (e.tagName === "H1") { const g = d.createRange(); g.selectNodeContents(e); q = [...g.getClientRects()]; }
    return q.some(t => t.right > r.left + 1 && t.left < r.right - 1 && t.bottom > r.top + 1 && t.top < r.bottom - 1); }).map(e => e.tagName + "." + e.className);
  return { verdeckt, auf, h: Math.round(r.height), breit: s.scrollWidth - s.clientWidth, sicht: o.top + r.bottom <= innerHeight + 1 && o.top + r.top >= 0 };
}, [SEL[ort], ort === "ende"]);

const seiten = async (b, vp, liste) => {
  const handy = vp.width < 600, was = `${vp.width}×${vp.height}`, { p, c } = await start(b, "seiten" + was + liste[0], vp, liste[0]);
  for (const h of liste) {
    await zeige(p, h); const ort = handy || h === "wiki/home" ? "ende" : "kopf";
    const l = await bis(p, () => lage(p, ort), v => v && !v.fehlt && !v.verdeckt && v.sicht), gut = l && !l.fehlt && !l.verdeckt && !l.auf.length && l.sicht && l.breit <= 0 && l.h >= (handy ? 40 : 30);
    ok(gut, `${h} (${was}): Knopf ${ort === "kopf" ? "im Seitenkopf" : "am Ende der Seite"}, frei und nichts verdeckt${gut ? "" : " " + JSON.stringify(l)}`);
    if (handy) ok(!(await knopf(p, "kopf")), `${h} (${was}): oben kein zweiter Knopf`);
  }
  ok(!p.errs.length, `Seiten ${was} ohne JavaScript-Fehler ${p.errs.slice(0, 2).join(" | ")}`); await c.close();
};

const D_ = { box: p => p.locator("#wrong"), senden: p => p.locator("#wrong .h-btn.main"), feld: p => p.locator("#wrong textarea") };
const grund = (p, name) => p.getByRole("radio", { name, exact: true }).check();
const offen = p => p.evaluate(() => { const d = document.getElementById("wrong"); return !!d && d.open; });
const entwuerfe = p => p.evaluate(() => Object.keys(sessionStorage).filter(k => k.startsWith("hfh-wrong:")).length);
const rahmenAn = p => p.evaluate(() => getComputedStyle(document.querySelector("#wrong .wy label")).outlineStyle !== "none");
const auf = async (p, ort) => { const k = await bis(p, () => knopf(p, ort)); await k.scrollIntoViewIfNeeded(); await k.click(); await D_.box(p).waitFor({ state: "visible" }); return k; };

// Das Fenster lädt erst beim Antippen: ohne Netz sagt der Knopf das drei Sekunden lang, danach geht es wieder. Die Seite schreibt selbst mit, was wann am Knopf steht
const ohneNetz = async b => {
  const { p, c } = await start(b, "ohneNetz", PC, "me/pick"); await zeige(p, "me/pick"); let zu = true; await p.route("**/hub/wrong.js", r => zu ? r.abort() : r.continue()); const k = await bis(p, () => knopf(p, "kopf"));
  await k.evaluate(e => { window.stand = []; const s = e.lastElementChild, da = () => { const t = s.textContent, l = stand[stand.length - 1]; if (!l || l[0] !== t) stand.push([t, performance.now()]); }; da(); new MutationObserver(da).observe(s, { childList: true, characterData: true, subtree: true }); });
  await k.click(); const v = await bis(p, () => k.evaluate(() => stand), x => x && x.length > 2) || [], W0 = W.TX.en;
  ok(v.map(x => x[0]).join() === [W0.btn, "No connection", W0.btn].join() && v[2][1] - v[1][1] > 2500, `ohne Verbindung steht es am Knopf und bleibt dort ${Math.round((v.length > 2 ? v[2][1] - v[1][1] : 0) / 100) / 10} s stehen: ${v.map(x => x[0]).join(" → ")}`);
  zu = false; await k.click(); await D_.box(p).waitFor({ state: "visible" }); ok(true, "der nächste Tipp öffnet das Fenster"); await c.close();
};

// Ganzer Weg mit der Maus: zu kurz, senden, danke, Zitat
const maus = async b => {
  const { p, c, l } = await start(b, "maus", PC, "cc/lineup"); await zeige(p, "cc/lineup"); const geladen = () => p.evaluate(() => !!window.HFHWrongFenster), vorher = await geladen(); await auf(p, "kopf");
  ok(!vorher && await geladen(), "das Fenster (hub/wrong.js) lädt erst, wenn jemand den Knopf antippt");
  ok(await p.evaluate(w => Object.keys(w).every(k => { const x = HFHWrong.TX[k]; return x && x.btn === w[k] && ["tip", "end", "side", "off"].every(q => x[q]); }), Object.fromEntries(Object.keys(W.TX).map(k => [k, W.TX[k].btn]))), "Knopf und Fenster heißen gleich, alle Texte am Knopf in fünf Sprachen");
  const t = W.TX.en, ver = await p.evaluate(() => document.querySelector("main iframe.on").contentDocument.querySelector(".snav-ver").textContent.trim().replace(/^Version /, ""));
  ok(/Page: CC simulator/.test(await p.locator("#wrong .wp").innerText()), "das Fenster nennt die Seite");
  ok(await p.locator("#wrong .h-btn.main:visible").count() === 1 && await p.locator("#wrong .wy label").count() === 4, "vier Gründe, genau ein Hauptknopf");
  ok(await p.evaluate(() => document.getElementById("wrong").contains(document.activeElement)), "der Fokus ist im Fenster");
  ok(!(await rahmenAn(p)), "mit der Maus geöffnet: keine Kachel sieht schon gewählt aus");
  await grund(p, t.why[2]); ok(await p.locator("#wrong .wa").innerText() === t.ask[1], "die Frage passt sich dem Grund an");
  await grund(p, t.why[0]); await D_.feld(p).fill("no"); await D_.senden(p).click();
  ok(!l.posts.length && await p.locator("#wrong .wh.bad").innerText() === t.min && await p.evaluate(() => document.activeElement.id === "wrongX"), "zu kurz: nichts gesendet, Hinweis am Feld, Fokus im Feld");
  await p.locator("#wrong summary").click(); const mit = await p.locator("#wrong .wd").innerText();
  ok(["cc/lineup", "English", ver, "1280×720", t.none].every(x => mit.includes(x)), "aufgeklappt steht alles da, was mitgeht: " + mit.replace(/\s+/g, " "));
  await D_.feld(p).fill("The skill gives 12 %, not 10 % since 12/16/2026. https://youtu.be/dQw4w9WgXcQ"); l.warte = 2500; await D_.senden(p).click();
  ok(await D_.senden(p).getAttribute("aria-busy") === "true", "beim Senden dreht sich der Knopf"); await D_.senden(p).click({ force: true }).catch(() => {});
  await p.locator("#wrong .wok").waitFor(); const j = JSON.parse(l.posts[0].body);
  ok(l.posts.length === 1, "zweimal klicken sendet nur einmal");
  ok(j.kind === "bug" && j.page === "hub:cc/lineup" && j.version === ver && j.lang === "en" && /Zahl oder Ergebnis falsch\nThe skill gives 12 %/.test(j.text) && /1280×720/.test(j.text), "Nutzlast: " + JSON.stringify(j));
  ok(!l.posts[0].head.cookie && !l.posts[0].head.authorization, "ohne Cookie, also ohne Konto");
  ok((await p.locator("#wrong .wok").innerText()).includes(t.ok[0]) && await entwuerfe(p) === 0, "danke, mit dem Satz was damit passiert; der Entwurf ist weg");
  await D_.senden(p).click(); ok(!(await offen(p)), "„Done“ schließt");
  // Markierter Text wird ein Zitat, auch wenn der Klick die Markierung aufhebt
  l.warte = 0; await zeige(p, "wiki/player-5704");
  const satz = await p.evaluate(() => { const d = document.querySelector("main iframe.on").contentDocument, e = [...d.querySelectorAll("p")].find(x => x.offsetParent && /KOSHI/.test(x.textContent)), r = d.createRange(); r.selectNodeContents(e); const s = d.getSelection(); s.removeAllRanges(); s.addRange(r); return e.textContent.replace(/\s+/g, " ").trim(); });
  await auf(p, "kopf"); ok((await p.locator("#wrong q").innerText()) === satz, "markierter Text steht als Zitat da: " + satz.slice(0, 40) + "…");
  await D_.feld(p).fill("He is not a Setter in the game"); await D_.senden(p).click(); await p.locator("#wrong .wok").waitFor(); const z = JSON.parse(l.posts[1].body);
  ok(z.text.includes(`„${satz}“`) && z.kind === "other" && z.page === "hub:wiki/player-5704" && z.version === "2026-11-26".replace(/.*/, z.version) && /^\d{4}-\d\d-\d\d$/.test(z.version), "Zitat, Seite und Datenstand gehen mit (" + z.version + ")");
  await p.keyboard.press("Escape"); await auf(p, "kopf"); if (await p.locator("#wrong q").count()) await p.locator("#wrong [data-do=unquote]").click(); await D_.feld(p).fill("without a quote now"); await D_.senden(p).click(); await p.locator("#wrong .wok").waitFor();
  ok(!/Markiert/.test(JSON.parse(l.posts[2].body).text), "Zitat entfernt: geht nicht mit"); ok(!p.errs.length, "Ablauf mit der Maus ohne JavaScript-Fehler " + p.errs.slice(0, 2).join(" | ")); await c.close();
};

// Alles, was schiefgehen kann: der Text darf nie verloren gehen
const fehler = async b => {
  const { p, c, l } = await start(b, "fehler", PC, "peak/meta", { permissions: ["clipboard-read", "clipboard-write"] }), t = W.TX.en, text = "Team 3 holds 71 % here, I get 58 %."; await zeige(p, "peak/meta");
  await auf(p, "kopf"); await grund(p, t.why[0]); await D_.feld(p).fill(text); l.wie = 500; await D_.senden(p).click(); await p.locator("#wrong .wm:visible").waitFor();
  const lage = async () => ({ msg: await p.locator("#wrong .wm").innerText(), text: await D_.feld(p).inputValue(), haupt: await D_.senden(p).innerText(), eins: await p.locator("#wrong .h-btn.main:visible").count() });
  let x = await lage(); ok(x.msg.includes(t.fail[1]) && x.text === text && x.haupt === t.again && x.eins === 1, "Fehler: Hinweis, Text noch da, „Try again“");
  ok(await p.locator("#wrong .wn a").getAttribute("href") === "https://discord.gg/bn7TNdfJxw", "der Discord-Link ist der vom Hub");
  await p.locator("#wrong [data-do=copy]").click(); const kopie = await p.evaluate(() => navigator.clipboard.readText()); ok(kopie.includes(text) && kopie.includes("/#peak/meta") && kopie.includes(t.why[0]), "Kopieren: Text mit Grund und Link auf die Seite");
  await c.setOffline(true); await D_.senden(p).click(); x = await bis(p, lage, v => v && v.msg.includes(t.off[1])); ok(x.msg.includes(t.off[1]) && x.text === text, "offline: eigener Hinweis, Text noch da");
  await c.setOffline(false); l.wie = "echt"; await D_.senden(p).click(); await p.locator("#wrong .wok").waitFor(); ok(JSON.parse(l.posts.pop().body).text.includes(text), "„Try again“ schickt denselben Text"); await p.keyboard.press("Escape");
  // Tageslimit: der echte Dienst nimmt 5 am Tag, die sechste Meldung lehnt er mit 429 ab
  for (let i = 0; i < 4; i++) await D.post(JSON.stringify({ text: "Meldung Nummer " + i }), l.ip);
  await auf(p, "kopf"); await D_.feld(p).fill(text + " Again."); await D_.senden(p).click(); await p.locator("#wrong .wm:visible").waitFor(); x = await lage();
  ok(x.msg.includes(t.limit[0]) && x.text === text + " Again." && x.haupt === t.copy && x.eins === 1, "Tageslimit (429 vom echten Dienst): Hinweis, Text noch da, Hauptknopf kopiert");
  await D_.senden(p).click(); ok(await bis(p, () => D_.senden(p).innerText(), v => v === t.copied) === t.copied && (await p.evaluate(() => navigator.clipboard.readText())).includes(text + " Again."), "Kopieren sagt, dass es geklappt hat");
  // Entwurf bleibt je Seite stehen, auch nach dem Neuladen
  await p.keyboard.press("Escape"); ok(!(await offen(p)), "Esc schließt"); await zeige(p, "wiki/players"); await auf(p, "kopf"); ok(await D_.feld(p).inputValue() === "", "andere Seite: leeres Feld"); await p.keyboard.press("Escape");
  await zeige(p, "peak/meta"); await p.reload(); await zeige(p, "peak/meta"); await auf(p, "kopf"); ok(await D_.feld(p).inputValue() === text + " Again.", "zurück und neu geladen: der Entwurf ist noch da");
  // Schließen, während es noch sendet, und es klappt nicht: das Fenster kommt wieder
  l.wie = 503; l.warte = 2000; await D_.senden(p).click(); await p.keyboard.press("Escape"); ok(!(await offen(p)) && await bis(p, () => offen(p)) && (await lage()).msg.includes(t.fail[0]), "beim Senden geschlossen und fehlgeschlagen: das Fenster meldet sich wieder");
  ok(await p.evaluate(() => { const f = document.querySelector("#wrong textarea"); const hint = v => { f.value = v; f.dispatchEvent(new Event("input", { bubbles: true })); const h = document.querySelector("#wrong .wh.warn"); return h ? h.textContent : ""; }; return hint("My ID is 12 34 56 78 90 12") + "|" + hint("https://discord.com/channels/123456789012345678/1 since 12/16/2026"); }) === t.cut + "|", "lange Nummer: Hinweis, dass der Dienst sie schwärzt. Discord-Link und Datum: kein Hinweis");
  // Eine lange Nummer im Zitat schwärzt der Dienst auch: davor warnt derselbe Satz
  await p.keyboard.press("Escape"); await zeige(p, "wiki/players");
  await p.evaluate(() => { const d = document.querySelector("main iframe.on").contentDocument, e = d.createElement("p"); e.textContent = "Server 12 34 56 78 90 12"; d.querySelector(".mainc").prepend(e); const r = d.createRange(); r.selectNodeContents(e); const s = d.getSelection(); s.removeAllRanges(); s.addRange(r); });
  await auf(p, "kopf"); ok(await p.locator("#wrong q").innerText() === "Server 12 34 56 78 90 12" && await p.locator("#wrong .wh").innerText() === t.cut, "lange Nummer im Zitat: derselbe Hinweis");
  await p.locator("#wrong [data-do=unquote]").click(); ok(await p.locator("#wrong .wh.warn").count() === 0, "Zitat entfernt: der Hinweis ist weg");
  ok(!p.errs.length, "Fehlerfälle ohne JavaScript-Fehler " + p.errs.slice(0, 2).join(" | ")); await c.close();
};

// Zweite Adresse (workers.dev): die Meldung geht an die Hauptadresse. Es antwortet der echte Dienst, und der lässt nur die feste zweite Adresse
// seine Antwort lesen. Eine Vorschau (anderer Name) darf das nicht: dann nicht so tun, als sei die Meldung sicher da
const zweite = async (b, host, ip) => {
  const c = await b.newContext({ viewport: PC, locale: "en-US", serviceWorkers: "block", permissions: ["clipboard-read", "clipboard-write"] }), t = W.TX.en, posts = [];
  await c.route(u => /^https?:/.test(u.protocol), async r => { const q = r.request(), u = new URL(q.url());
    if (u.hostname === "fly-high-hub.pages.dev" && u.pathname === "/api/client/feedback") {
      const h = q.headers(), a = await D.post(q.postData(), ip, { origin: h.origin || "", "content-type": h["content-type"] || "" }); posts.push({ body: q.postData(), typ: h["content-type"] || "" });
      // Playwright erlaubt fremden Seiten sonst von sich aus alles: ohne Erlaubnis vom Dienst steht hier eine, die nicht passt
      return r.fulfill({ status: a.status, body: await a.text(), headers: { "access-control-allow-origin": a.headers.get("access-control-allow-origin") || "https://niemand.invalid" } });
    }
    if (u.hostname !== host) return r.abort();
    const f = path.join(ROOT, decodeURIComponent(u.pathname).replace(/\/$/, "/index.html")); return fs.existsSync(f) && fs.statSync(f).isFile() ? r.fulfill({ path: f, contentType: TYPES[path.extname(f).toLowerCase()] }) : r.fulfill({ status: 404, body: "" }); });
  const p = await c.newPage(); await p.goto(`https://${host}/index.html#cc/tierlist`); await zeige(p, "cc/tierlist");
  const melde = async text => { await auf(p, "kopf"); await D_.feld(p).fill(text); await D_.senden(p).click(); await p.locator("#wrong .wok, #wrong .wm:visible").first().waitFor(); return p.locator("#wrong").evaluate(e => e.textContent); };
  return { p, c, t, posts, melde };
};
const zweiteAdresse = async b => {
  const { p, c, t, posts, melde } = await zweite(b, "fly-high-hub.emder.workers.dev", "10.4.0.1"), x = await melde("Kenma is too low here");
  ok(posts.length === 1 && JSON.parse(posts[0].body).page === "hub:cc/tierlist" && /^text\/plain/.test(posts[0].typ), "zweite Adresse: die Meldung geht einmal an die Hauptadresse, als einfache Anfrage (" + posts[0].typ + ")");
  ok(x.includes(t.thx) && !x.includes(t.maybe[1]) && await entwuerfe(p) === 0 && D.liste().some(z => z.text.includes("Kenma is too low here")), "zweite Adresse: sie liest die Antwort und dankt, der Entwurf ist weg");
  await D_.senden(p).click(); for (let i = 0; i < 4; i++) await D.post(JSON.stringify({ text: "Meldung Nummer " + i }), "10.4.0.1");
  ok((await melde("One more for today")).includes(t.limit[0]), "zweite Adresse: auch das Tageslimit kommt an"); await c.close();
};
const vorschau = async b => {
  const { p, c, t, posts, melde } = await zweite(b, "hub.workers.dev", "10.4.0.2"), text = "Oikawa is too low here", x = await melde(text);
  ok(posts.length === 2 && posts[0].body === posts[1].body && D.liste().filter(z => z.text.includes(text)).length === 1, "Vorschau-Adresse: zweimal geschickt, steht nur einmal in der Liste");
  ok(x.includes(t.maybe[0]) && x.includes(t.maybe[1]) && !x.includes(t.thx) && await entwuerfe(p) === 1, "Vorschau-Adresse: sagt ehrlich, dass sie die Antwort nicht sieht, der Text bleibt als Entwurf");
  await p.locator("#wrong [data-do=copy]").click(); ok((await p.evaluate(() => navigator.clipboard.readText())).includes(text), "Vorschau-Adresse: Text kopieren geht");
  await D_.senden(p).click(); ok(!(await offen(p)), "Vorschau-Adresse: „Done“ schließt"); await auf(p, "kopf"); ok(await D_.feld(p).inputValue() === text, "Vorschau-Adresse: der Text steht noch da"); await c.close();
};

const tastatur = async b => {
  const { p, c, l } = await start(b, "tastatur", PC, "me/save"); await zeige(p, "me/save"); const k = await bis(p, () => knopf(p, "kopf")); await k.focus(); await p.keyboard.press("Enter"); await D_.box(p).waitFor({ state: "visible" });
  const wo = () => p.evaluate(() => { const a = document.activeElement; return a.name === "why" ? a.value + (a.checked ? "!" : "") : a.id || a.className || a.tagName; });
  ok(/^number/.test(await wo()) && await rahmenAn(p), "Enter auf dem Knopf öffnet, der Fokus steht sichtbar auf dem ersten Grund"); await p.keyboard.press("ArrowDown"); await p.keyboard.press("ArrowDown"); ok(await wo() === "broken!", "Pfeiltasten wählen den Grund");
  await p.keyboard.press("Tab"); ok(await wo() === "wrongX", "Tab geht ins Textfeld"); await p.keyboard.type("I press Global and nothing happens");
  const seen = []; for (let i = 0; i < 8; i++) { await p.keyboard.press("Tab"); seen.push(await p.evaluate(() => { const d = document.getElementById("wrong"); return d.contains(document.activeElement) || document.activeElement === document.body; })); } ok(seen.every(Boolean), "Tab bleibt im Fenster, die Seite dahinter ist gesperrt");
  await D_.feld(p).focus(); await p.keyboard.press("Control+Enter"); await p.locator("#wrong .wok").waitFor(); const j = JSON.parse(l.posts[0].body); ok(/^Funktioniert nicht\nI press Global/.test(j.text) && j.kind === "bug" && j.page === "hub:me/save", "Strg+Enter schickt ab");
  ok((await p.locator("#wrong .wok").innerText()).includes(W.TX.en.ok[1]), "der Dank passt zum Grund"); await p.keyboard.press("Escape");
  ok(!(await offen(p)) && await bis(p, () => p.evaluate(() => { const f = document.querySelector("main iframe.on"); return document.activeElement === f && f.contentDocument.activeElement.className === "hub-wrong"; })), "Esc schließt, der Fokus ist wieder auf dem Knopf");
  // Sehr alte Browser kennen <dialog> nicht: das Fenster geht trotzdem auf, sendet und schließt
  await p.evaluate(() => { delete HTMLDialogElement.prototype.showModal; delete HTMLDialogElement.prototype.close; }); await auf(p, "kopf"); await D_.feld(p).fill("Old browser works too"); await D_.senden(p).click(); await p.locator("#wrong .wok").waitFor(); await p.keyboard.press("Escape");
  ok(l.posts.length === 2 && !(await offen(p)), "ohne <dialog> im Browser: geht auf, sendet, Esc schließt"); await c.close();
};

const handy = async b => {
  const { p, c, l } = await start(b, "handy", HANDY, "cc/lineup");
  // Eine Bildschirmtastatur gibt es hier nicht: visualViewport wird nachgebaut, damit sich „Tastatur offen“ melden lässt
  await p.addInitScript(() => { const v = Object.assign(new EventTarget(), { width: innerWidth, height: innerHeight, offsetTop: 0, offsetLeft: 0, pageTop: 0, pageLeft: 0, scale: 1 }); Object.defineProperty(window, "visualViewport", { value: v }); });
  await p.reload(); await zeige(p, "cc/lineup");
  const passt = () => p.evaluate(() => { const d = document.getElementById("wrong"), r = d.getBoundingClientRect(), m = d.querySelector(".h-btn.main").getBoundingClientRect(), w = d.querySelector(".wb");
    return { drin: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight + 1, unten: Math.abs(r.bottom - innerHeight) < 2, haupt: m.top > 0 && m.bottom <= innerHeight, quer: w.scrollWidth - w.clientWidth, schrift: parseFloat(getComputedStyle(d.querySelector("textarea")).fontSize), klein: [...d.querySelectorAll("button, a, summary, .wy label")].filter(e => e.getClientRects().length && e.getBoundingClientRect().height < 40).map(e => e.className || e.tagName) }; });
  await p.locator("#menuBtn").tap(); await p.locator("#side .wrongOpen").scrollIntoViewIfNeeded(); await p.locator("#side .wrongOpen").tap(); await D_.box(p).waitFor({ state: "visible" });
  ok(!(await p.evaluate(() => document.body.classList.contains("drawer"))), "Handy: der Eintrag im Menü ☰ öffnet das Fenster und schließt das Menü"); let g = await bis(p, passt, v => v && v.drin && v.unten && v.haupt, 5000);   // das Fenster fährt kurz herein
  ok(g.drin && g.unten && g.haupt && g.quer <= 0, "Handy: Blatt von unten, passt auf den Bildschirm, Hauptknopf sichtbar " + JSON.stringify(g)); ok(g.schrift >= 16 && !g.klein.length, "Handy: Schrift im Feld mindestens 16 px, alles Klickbare mindestens 40 px hoch " + g.klein.join());
  await grund(p, W.TX.en.why[3]); await D_.feld(p).fill("Show the best libero here");
  await p.evaluate(() => { visualViewport.height = innerHeight - 330; visualViewport.dispatchEvent(new Event("resize")); });
  g = await bis(p, () => p.evaluate(() => { const d = document.getElementById("wrong"), u = e => d.querySelector(e).getBoundingClientRect(), y = innerHeight - 330; return { oben: d.getBoundingClientRect().top >= 0, feld: u("textarea").top > u("header").bottom && u("textarea").bottom <= u("footer").top + 1, haupt: u(".h-btn.main").bottom <= y }; }), v => v && v.oben && v.feld && v.haupt, 4000);
  ok(g.oben && g.feld && g.haupt, "Handy mit offener Tastatur: Textfeld und Hauptknopf bleiben darüber sichtbar " + JSON.stringify(g)); await p.evaluate(() => { visualViewport.height = innerHeight; visualViewport.dispatchEvent(new Event("resize")); });
  await D_.senden(p).tap(); await p.locator("#wrong .wok").waitFor(); const j = JSON.parse(l.posts[0].body); ok(j.kind === "idea" && j.page === "hub:cc/lineup" && /390×\d+/.test(j.text), "Handy: Idee kommt an"); await D_.senden(p).tap();
  await auf(p, "ende"); ok(await offen(p), "Handy: die Zeile am Ende der Seite öffnet das Fenster"); await p.touchscreen.tap(195, 40); ok(await bis(p, async () => !(await offen(p))), "Tipp daneben schließt"); ok(!p.errs.length, "Handy ohne JavaScript-Fehler " + p.errs.slice(0, 2).join(" | ")); await c.close();
};

// Jede Sprache in der engsten und der weitesten Ansicht; der längste Zustand (Fehler) muss auch passen
const sprachen = async (b, vp, sprache) => {
  const was = `${vp.width}×${vp.height}`, name = "sprache" + sprache + was, { p, c, l } = await start(b, name, vp, "wiki/home"); await p.evaluate(s => { localStorage.setItem("hfh:lang", s === "de" ? "de" : "en"); localStorage.setItem("hfhtools:lang", s); if (s !== "de" && s !== "en") localStorage.setItem("hfh:lang", s); }, sprache); await p.reload(); await zeige(p, "wiki/players");
  const t = W.TX[sprache], k = await bis(p, () => knopf(p, vp.width < 600 ? "ende" : "kopf")); await bis(p, () => k.innerText(), v => v === t.btn); await auf(p, vp.width < 600 ? "ende" : "kopf"); l.wie = 500; await D_.feld(p).fill("abcdef"); await D_.senden(p).click(); await p.locator("#wrong .wm:visible").waitFor();
  const x = await bis(p, () => p.evaluate(() => { const d = document.getElementById("wrong"), r = d.getBoundingClientRect(); return { t: d.innerText, drin: r.top >= 0 && r.bottom <= innerHeight + 1 && r.left >= 0 && r.right <= innerWidth, quer: [...d.querySelectorAll("*")].filter(e => e.getClientRects().length && e.scrollWidth > e.clientWidth + 1 && e.clientWidth && getComputedStyle(e).display !== "inline").map(e => e.className || e.tagName) }; }), v => v && v.drin && !v.quer.length, 5000);   // das Fenster fährt kurz herein
  ok([t.what, t.ask[0], t.hint, t.fail[1], t.again, t.dc, ...t.why].every(s => x.t.includes(s)) && x.drin && !x.quer.length, `${sprache} bei ${was}: Texte da, Fenster passt ${x.quer.join()}`); await c.close();
};

(async () => {
  D = await dienst(); await kern();
  await new Promise(f => server.listen(0, "127.0.0.1", f)); BASE = `http://127.0.0.1:${server.address().port}`; const b = await chromium.launch();
  try {
    const halb = Math.ceil(SEITEN.length / 2);
    await Promise.all([seiten(b, PC, SEITEN.slice(0, halb)), seiten(b, HANDY, SEITEN.slice(0, halb)), maus(b), ohneNetz(b), fehler(b).then(() => vorschau(b)), zweiteAdresse(b)]);   // nacheinander: beide kopieren, und der Browser hat nur eine Zwischenablage
    await Promise.all([seiten(b, PC, SEITEN.slice(halb)), seiten(b, HANDY, SEITEN.slice(halb)), tastatur(b), handy(b)]);
    await Promise.all([sprachen(b, HANDY, "de"), sprachen(b, HANDY, "fr"), sprachen(b, { width: 360, height: 640 }, "es"), sprachen(b, { width: 1920, height: 1080 }, "pt"), sprachen(b, { width: 2560, height: 1440 }, "de")]);
  } catch (e) { bad++; console.error(e); }
  ok(!fremd.length, "keine Meldung an eine fremde oder die echte Adresse " + fremd.slice(0, 3).join(" ")); await b.close(); server.close(); console.log(bad ? `\n${bad} Fehler` : "\nalles ok"); process.exit(bad ? 1 : 0);
})();
