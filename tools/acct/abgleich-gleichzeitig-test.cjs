// Zwei Fenster desselben Browsers nebeneinander, in beiden der echte Team Builder (24.12.2026). Jeder zeigt nur, was er beim Öffnen gelesen und selbst gebaut
// hat, und beide speichern in derselben Millisekunde. Das nachgebaute Gerät in abgleich-geraete-test.mjs schreibt alles, was in einem Zug passiert, auf
// einmal. Hier liegt zwischen dem Speichern der App und dem Zusammenführen echte Rechenzeit, und die Meldungen kommen so spät, wie sie eben kommen.
// Aufruf: flock /tmp/browser.lock node tools/acct/abgleich-gleichzeitig-test.cjs [Hub-Ordner]
const path = require("path"), { chromium } = require("playwright"), { serve } = require("./server.cjs");
const HUB = path.resolve(process.argv[2] || path.join(__dirname, "../..")), sleep = ms => new Promise(r => setTimeout(r, ms)), J = JSON.stringify, TB = "hfhtools:teams";
let bad = 0; const ok = (c, msg, more) => { console.log((c ? "ok   " : "FAIL ") + msg + (c || more === undefined ? "" : "\n       " + J(more).slice(0, 900))); if (!c) bad++; };

(async () => {
  const S = await serve(HUB), browser = await chromium.launch(), errors = [], t0 = Date.now(), tok = "x".repeat(40); await S.session(tok);
  const c = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: "de-DE", serviceWorkers: "block" }); c.setDefaultTimeout(20000); await c.addCookies([{ name: "hfh_s", value: tok, url: S.origin }]);
  await c.route(u => u.origin !== S.origin, r => r.abort());
  await c.addInitScript(() => { try { if (!localStorage.getItem("hfh:lang")) localStorage.setItem("hfh:lang", "de"); } catch (e) {} });
  const da = p => p.waitForFunction(() => { const d = (document.getElementById("panel-wiki") || {}).contentDocument; return !!d && !!d.querySelector("[data-tnew]"); });
  const fenster = async () => {
    const p = await c.newPage(); p.on("pageerror", e => errors.push(e.stack || String(e))); await p.goto(S.origin + "/#wiki/team-builder"); await p.waitForFunction(() => window.HFHAccount && HFHAccount.user); await da(p);
    // ein Team bauen wie ein Mensch: neues Team, umbenennen, Name, Enter
    await p.evaluate(() => { window.bau = name => { const d = document.getElementById("panel-wiki").contentDocument, w = d.defaultView; d.querySelector("[data-tnew]").click(); d.querySelector("[data-tren]").click(); const i = d.querySelector(".tb-top input"); i.value = name; i.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Enter", bubbles: true })); if (i.isConnected) i.dispatchEvent(new w.FocusEvent("blur")); }; });
    return p;
  };
  const alle = [], soll = L => { alle.push(...L); return L; }, liste = p => p.evaluate(k => (JSON.parse(localStorage.getItem(k) || "null") || { list: [] }).list.map(t => t.name), TB);
  // Wie lange die Fenster brauchen, bis beide alles wissen, hängt vom Computer ab. Auf einem ausgelasteten sind es Sekunden
  const bis = async f => { for (let i = 0; i < 80 && !await f(); i++) await sleep(100); };
  const genau = async (p, text) => { let L, falsch; await bis(async () => { L = await liste(p); falsch = alle.filter(n => L.filter(x => x === n).length !== 1); return !falsch.length; }); ok(!falsch.length, text, { falsch, L }); };

  const a = await fenster(); await a.evaluate(() => bau("Eins")); await sleep(300); const b = await fenster(); await sleep(500); await b.evaluate(() => bau("Zwei")); await a.evaluate(() => bau("Drei")); soll(["Eins", "Zwei", "Drei"]);
  await genau(a, "im zweiten Fenster ein Team, dann im ersten, das davon nichts zeigt: Alle sind genau einmal da");
  for (let i = 0; i < 6; i++) {
    const T = Date.now() + 100, los = ([T, n]) => { setTimeout(() => { while (Date.now() < T); bau(n); }, Math.max(0, T - Date.now() - 30)); };
    await Promise.all([a.evaluate(los, [T, "A" + i]), b.evaluate(los, [T, "B" + i])]); soll(["A" + i, "B" + i]); await sleep(T - Date.now() + 450);
  }
  await genau(a, "sechsmal in beiden Fenstern in derselben Millisekunde ein Team: Alle sind genau einmal da");
  for (let r = 0; r < 3; r++) {
    const fertig = b.evaluate(r => new Promise(go => { let i = 0; const t = setInterval(() => { bau("R" + r + "." + i); if (++i === 10) { clearInterval(t); go(); } }, 20); }), r); soll([...Array(10).keys()].map(i => "R" + r + "." + i));
    // Bis die App neu da ist, vergeht auf einem ausgelasteten Computer mehr als ein Augenblick: Die alte Seite bekommt ein Zeichen, gebaut wird erst in einer ohne es, und zwar im selben Zug
    await sleep(60); await a.evaluate(() => { document.getElementById("panel-wiki").contentDocument.alt = true; HFHShell.reloadFrames(); });
    await a.waitForFunction(n => { const d = document.getElementById("panel-wiki").contentDocument; if (!d || d.alt || !d.querySelector("[data-tnew]")) return false; bau(n); return true; }, "Danach" + r);
    soll(["Danach" + r]); await fertig; await sleep(300);
  }
  await genau(a, "dreimal lädt die App im einen Fenster neu, während im anderen zehnmal gespeichert wird, dann baut man auch in ihr: Alles ist genau einmal da");

  let hier, dort, da2; await bis(async () => { await a.evaluate(() => HFHAccount.sync()); await sleep(300); const k = S.raw.prepare("SELECT v FROM items WHERE k = ?").get(TB); hier = await liste(a); da2 = await liste(b); dort = k ? JSON.parse(k.v).list.map(t => t.name) : []; return J(hier) === J(dort) && J(hier) === J(da2); });
  ok(J(hier) === J(dort) && J(hier) === J(da2), "in beiden Fenstern und im Konto steht dasselbe", { hier, dort });
  const n = S.raw.prepare("SELECT count(*) AS n FROM backups").get().n; ok(!n, "keine Sicherung: Es war nirgends ein Widerspruch", n);
  ok(!errors.length, "keine Fehler auf der Seite", errors.slice(0, 5));
  await browser.close(); S.close(); console.log(bad ? `\n${bad} FAIL` : `\nalles ok (${((Date.now() - t0) / 1000).toFixed(0)} s)`); process.exit(bad ? 1 : 0);
})().catch(e => { console.log("FAIL " + (e.stack || e)); process.exit(1); });
