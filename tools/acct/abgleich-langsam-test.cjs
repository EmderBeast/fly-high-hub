// Zwei Fenster desselben Browsers auf einem langsamen oder ausgelasteten Computer, in beiden der echte Team Builder (31.12.2026). Dort ging ein eben gebautes
// Team verloren, in beiden Fenstern und im Konto, ohne Sicherung: mit gebremstem Prozessor in 1 von 12 Läufen von abgleich-gleichzeitig-test.cjs, einmal auch bei
// GitHub. Was dabei zusammenkam, stellt Teil 1 hier gezielt her, damit er ohne die Lösung jedes Mal rot wird:
//   1. Beide Fenster speichern fast im selben Augenblick. Jedes schreibt erst, woraus sein Stand entstanden ist ("hfh:acct:way"), dann den Stand.
//   2. Das erste stockt dazwischen (stockt). Das zweite schreibt in der Lücke beides, das erste danach seinen Stand: Das Team des zweiten ist überschrieben.
//   3. Die Meldungen des Browsers darüber kommen erst nach Sekunden an (spaet). So lange holt es niemand zurück.
//   4. Das zweite speichert über eine Sekunde später wieder. Ihm fehlt sein Team im Speicher, und es muss wissen: gelöscht oder nie gekannt?
// Früher stand die Herkunft nur in einem Eintrag, den beide ganz schreiben, und die des ersten war dort überschrieben. Dann galt "länger als eine Sekunde her,
// also hat er es gekannt und gelöscht". Jetzt führt jedes Fenster dazu ein eigenes Blatt ("hfh:acct:way:<Fenster>", leaf in hub/account.js).
// Teil 2 bremst den Prozessor wirklich (Faktor 4, wie beim Fund) und speichert in beiden Fenstern zugleich und in kurzem Abstand wieder.
// Aufruf: flock /tmp/browser.lock node tools/acct/abgleich-langsam-test.cjs [Hub-Ordner]
const path = require("path"), { chromium } = require("playwright"), { serve } = require("./server.cjs");
const HUB = path.resolve(process.argv[2] || path.join(__dirname, "../..")), sleep = ms => new Promise(r => setTimeout(r, ms)), J = JSON.stringify, TB = "hfhtools:teams";
let bad = 0; const ok = (c, msg, more) => { console.log((c ? "ok   " : "FAIL ") + msg + (c || more === undefined ? "" : "\n       " + J(more).slice(0, 900))); if (!c) bad++; };

(async () => {
  const S = await serve(HUB), browser = await chromium.launch(), errors = [], t0 = Date.now(), tok = "x".repeat(40); await S.session(tok);
  const c = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: "de-DE", serviceWorkers: "block" }); c.setDefaultTimeout(30000); await c.addCookies([{ name: "hfh_s", value: tok, url: S.origin }]);
  await c.route(u => u.origin !== S.origin, r => r.abort());
  await c.addInitScript(() => {
    try { if (!localStorage.getItem("hfh:lang")) localStorage.setItem("hfh:lang", "de"); } catch (e) {}
    if (window !== top) return; const lahm = window.lahm = { spaet: 0, stockt: 0, gestockt: 0, verspaetet: 0 };
    // spaet: Was der Browser über das Speichern der anderen meldet, hört der Hub erst so viele ms später. Er hört es in einem leeren Rahmen (ear in hub/login.js)
    const d = Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype, "contentWindow");
    Object.defineProperty(HTMLIFrameElement.prototype, "contentWindow", { configurable: true, get() {
      const w = d.get.call(this); try { if (w && !w.lahmOhr) { w.lahmOhr = true; const add = w.addEventListener; w.addEventListener = (t, f, o) => add.call(w, t, t !== "storage" ? f : e => { if (!lahm.spaet) return f(e); lahm.verspaetet++; setTimeout(() => f(e), lahm.spaet); }, o); } } catch (e) {} return w;
    } });
    // stockt: Nach dem Eintrag zur Herkunft rechnet dieses Fenster so viele ms, bevor es sein Blatt und den Stand selbst schreibt
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k) { set.apply(this, arguments); if (k === "hfh:acct:way" && lahm.stockt) { lahm.gestockt++; const t = performance.now() + lahm.stockt; while (performance.now() < t); } };
  });
  const da = p => p.waitForFunction(() => { const d = (document.getElementById("panel-wiki") || {}).contentDocument; return !!d && !!d.querySelector("[data-tnew]"); });
  const fenster = async () => {
    const p = await c.newPage(); p.on("pageerror", e => errors.push(e.stack || String(e))); await p.goto(S.origin + "/#wiki/team-builder"); await p.waitForFunction(() => window.HFHAccount && HFHAccount.user); await da(p);
    // ein Team bauen wie ein Mensch: neues Team, umbenennen, Name, Enter. um(T, name) = genau zur Uhrzeit T
    await p.evaluate(() => {
      window.bau = name => { const d = document.getElementById("panel-wiki").contentDocument, w = d.defaultView; d.querySelector("[data-tnew]").click(); d.querySelector("[data-tren]").click(); const i = d.querySelector(".tb-top input"); i.value = name; i.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Enter", bubbles: true })); if (i.isConnected) i.dispatchEvent(new w.FocusEvent("blur")); };
      window.um = (T, name) => new Promise(go => setTimeout(() => { while (Date.now() < T); bau(name); go(); }, Math.max(0, T - Date.now() - 30)));
    });
    return { p, cdp: await c.newCDPSession(p) };
  };
  const alle = [], soll = L => { alle.push(...L); return L; }, liste = p => p.evaluate(k => (JSON.parse(localStorage.getItem(k) || "null") || { list: [] }).list.map(t => t.name), TB);
  // Gewartet wird auf den Zustand, bis zu 30 Sekunden: Bis beide Fenster alles wissen, vergehen hier mit Absicht mehrere
  const bis = async f => { for (let i = 0; i < 300 && !await f(); i++) await sleep(100); };
  const genau = async (text, P = [a.p, b.p]) => { let aus; await bis(async () => { aus = []; for (const p of P) { const L = await liste(p), falsch = alle.filter(n => L.filter(x => x === n).length !== 1); if (falsch.length) aus.push({ fenster: p === a.p ? 1 : 2, falsch, L }); } return !aus.length; }); ok(!aus.length, text, aus); };
  const gleich = async text => { let hier, dort, da2; await bis(async () => { await a.p.evaluate(() => HFHAccount.sync()); await sleep(300); const k = S.raw.prepare("SELECT v FROM items WHERE k = ?").get(TB); hier = await liste(a.p); da2 = await liste(b.p); dort = k ? JSON.parse(k.v).list.map(t => t.name) : []; return J(hier) === J(dort) && J(hier) === J(da2); }); ok(J(hier) === J(dort) && J(hier) === J(da2) && alle.every(n => dort.includes(n)), text, { hier, da2, dort }); };

  const a = await fenster(); await a.p.evaluate(() => bau("Eins")); const b = await fenster(); await b.p.evaluate(() => bau("Zwei")); soll(["Eins", "Zwei"]); await genau("zwei Fenster, in jedem ein Team: Beide sind in beiden da");

  // Teil 1. Die Abstände gehören zum Ablauf: 40 bis 100 ms nach dem ersten speichert das zweite (in dessen Lücke), 1,3 Sekunden später wieder
  await a.p.evaluate(() => { lahm.spaet = 3000; lahm.stockt = 60; }); await b.p.evaluate(() => { lahm.spaet = 3000; });
  for (let i = 0; i < 4; i++) {
    const T = Date.now() + 150, ab = [40, 100, 60, 80][i];
    await Promise.all([a.p.evaluate(([T, n]) => um(T, n), [T, "A" + i]), b.p.evaluate(([T, n]) => um(T, n), [T + ab, "B" + i])]); soll(["A" + i, "B" + i]);
    await b.p.evaluate(([T, n]) => um(T, n), [T + ab + 1300, "C" + i]); soll(["C" + i]); await sleep(200);
  }
  const griff = [await a.p.evaluate(() => lahm), await b.p.evaluate(() => lahm)];
  ok(griff[0].gestockt >= 8 && griff[0].verspaetet && griff[1].verspaetet, "die Bremse hat gegriffen: Das erste Fenster stockte nach jedem Eintrag zur Herkunft, beide hörten voneinander erst nach 3 Sekunden", griff);
  await genau("viermal speichern beide fast zugleich, das erste stockt dabei, das zweite speichert 1,3 Sekunden später wieder, und keins hört so lange vom anderen: Jedes Team ist in beiden Fenstern genau einmal da");
  await a.p.evaluate(() => { lahm.spaet = lahm.stockt = 0; }); await b.p.evaluate(() => { lahm.spaet = 0; });
  // dasselbe, nur hat das zweite Fenster das Team gekannt und löscht es mit Absicht: Dann bleibt es weg
  await b.p.evaluate(() => { document.getElementById("panel-wiki").contentDocument.alt = true; HFHShell.reloadFrames(); });   // die App neu laden: Sie zeigt sonst nur, was sie selbst gebaut hat
  await b.p.waitForFunction(() => { const d = (document.getElementById("panel-wiki") || {}).contentDocument, s = d && !d.alt && d.querySelector("[data-tsel]"); return !!s && [...s.options].some(o => o.textContent === "A3"); });
  const weg = await b.p.evaluate(() => { const d = document.getElementById("panel-wiki").contentDocument, w = d.defaultView, s = d.querySelector("[data-tsel]"), o = s && [...s.options].find(o => o.textContent === "A3"); if (!o) return "steht nicht zur Wahl"; s.value = o.value; s.dispatchEvent(new w.Event("change", { bubbles: true })); if (d.querySelector("[data-tsel]").selectedOptions[0].textContent !== "A3") return "nicht gewählt"; d.querySelector("[data-tdel]").click(); return JSON.parse(localStorage.getItem("hfhtools:teams")).list.some(t => t.name === "A3") ? "noch da" : ""; });
  ok(!weg, "im zweiten Fenster ein Team des ersten gelöscht", weg); alle.splice(alle.indexOf("A3"), 1);
  await a.p.evaluate(() => bau("Danach")); soll(["Danach"]);
  await genau("das zweite Fenster löscht ein Team des ersten, das es kannte, dann baut das erste weiter, das es noch zeigt: Es bleibt weg");
  { const L = await liste(a.p), M = await liste(b.p); ok(!L.includes("A3") && !M.includes("A3"), "das gelöschte Team ist in keinem Fenster wieder da", { L, M }); }
  await gleich("Teil 1: In beiden Fenstern und im Konto steht dasselbe");

  // Teil 2. Der Prozessor beider Fenster ist wirklich gebremst. So wurde der Fehler gefunden, damals in 1 von 12 Läufen
  for (const f of [a, b]) await f.cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  for (let i = 0; i < 6; i++) {
    const T = Date.now() + 300;
    await Promise.all([a.p.evaluate(([T, n]) => um(T, n), [T, "D" + i]), b.p.evaluate(([T, n]) => um(T, n), [T, "E" + i])]); soll(["D" + i, "E" + i]);
    await [a, b][i % 2].p.evaluate(([T, n]) => um(T, n), [T + 1300, "F" + i]); soll(["F" + i]);
  }
  for (const f of [a, b]) await f.cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  await genau("Prozessor auf ein Viertel gebremst: sechsmal speichern beide in derselben Millisekunde und eins gut eine Sekunde später wieder: Jedes Team ist in beiden Fenstern genau einmal da");
  await gleich("Teil 2: In beiden Fenstern und im Konto steht dasselbe");
  const n = S.raw.prepare("SELECT count(*) AS n FROM backups").get().n; ok(!n, "keine Sicherung: Es war nirgends ein Widerspruch", n);
  ok(!errors.length, "keine Fehler auf der Seite", errors.slice(0, 5));
  await browser.close(); S.close(); console.log(bad ? `\n${bad} FAIL` : `\nalles ok (${((Date.now() - t0) / 1000).toFixed(0)} s)`); process.exit(bad ? 1 : 0);
})().catch(e => { console.log("FAIL " + (e.stack || e)); process.exit(1); });
