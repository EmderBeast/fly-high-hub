// Zwei Tabs desselben Browsers, in beiden der echte CC-Simulator (24.12.2026). Im vorderen legt man Spielkonten an und wechselt sie: Dabei schreibt der
// Simulator fünfmal kurz hintereinander. Der hintere Tab liest im Speicher schon den letzten Stand, während er noch die erste Meldung bekommt. Er darf
// daraus nichts Halbes machen: Danach steht jedes Team genau einmal da, und zwar in seinem Spielkonto.
// Dieselben Abläufe mit nachgebauter Uhr stehen in abgleich-geraete-test.mjs („Zwei Tabs, einer wechselt das Spielkonto“).
// Aufruf: flock /tmp/browser.lock node tools/acct/abgleich-tabs-test.cjs [Hub-Ordner]
const path = require("path"), { chromium } = require("playwright"), { serve } = require("./server.cjs");
const HUB = path.resolve(process.argv[2] || path.join(__dirname, "../..")), sleep = ms => new Promise(r => setTimeout(r, ms)), J = JSON.stringify;
let bad = 0; const ok = (c, msg, more) => { console.log((c ? "ok   " : "FAIL ") + msg + (c || more === undefined ? "" : "\n       " + J(more))); if (!c) bad++; };

// läuft im Rahmen des Simulators, mit seinen eigenen Funktionen
const IM_SIM = {
  team: name => { const A = HFH.ccApi(), S = A.S; S.teams.push({ name, team: A.emptyTeam() }); A.save(); A.renderAll(); },
  konto: neu => { const A = HFH.ccApi(), S = A.S; let id = S.accounts.list.map(a => a.id).find(x => x !== S.accounts.cur);
    if (neu) { const n = S.accounts.list.length + 1; id = "a" + n; A.save(); S.accounts.list.push({ id, name: "Account " + n }); S.accounts.data[id] = A.newAccountProfile(); A.saveAccounts(); }
    return A.switchAccount(id); },
  stand: () => { const S = HFH.ccApi().S, L = p => (p.teams || []).map(t => t.name); return S.accounts.list.map(a => [a.id, a.id === S.accounts.cur ? L(S.profiles.mine) : L(S.accounts.data[a.id])]).sort(); }
};
// aus dem Speicher des Browsers, wie ihn jeder Tab nach dem Neuladen sieht
const GESPEICHERT = () => { const p = JSON.parse(localStorage.getItem("hfh-cc-sim-v1:profiles")), a = JSON.parse(localStorage.getItem("hfh-cc-sim-v1:accounts")), L = x => (x && x.teams || []).map(t => t.name); return a ? a.list.map(z => [z.id, z.id === a.cur ? L(p.mine) : L(a.data[z.id])]).sort() : []; };

(async () => {
  const S = await serve(HUB), browser = await chromium.launch(), errors = [], t0 = Date.now(), tok = "x".repeat(40); await S.session(tok);
  const c = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: "de-DE", serviceWorkers: "block" }); c.setDefaultTimeout(20000); await c.addCookies([{ name: "hfh_s", value: tok, url: S.origin }]);
  await c.route(u => u.origin !== S.origin, r => r.abort());
  await c.addInitScript(() => {
    try { if (localStorage.getItem("hfh:lang") === null) { localStorage.setItem("hfh:lang", "de"); localStorage.setItem("hfh-cc-sim-v1:tutOff", "true"); } } catch (e) {}
    if (window !== top) return; let v = "visible"; Object.defineProperty(document, "visibilityState", { get: () => v, configurable: true }); window.__see = x => { v = x; document.dispatchEvent(new Event("visibilitychange")); };
    // Der ungünstigste Augenblick: Die Profile sind gemeldet, die Konten noch nicht, im Speicher steht aber schon beides
    const K = "hfh-cc-sim-v1:accounts"; let konten; addEventListener("DOMContentLoaded", () => { konten = localStorage.getItem(K); });
    addEventListener("storage", e => { if (e.key === K) konten = e.newValue; else if (window.__dann && e.key === "hfh-cc-sim-v1:profiles" && localStorage.getItem(K) !== konten) { const f = window.__dann; window.__dann = null; window.__traf = (window.__traf || 0) + 1; f(); } });
  });
  const tab = async () => {
    const p = await c.newPage(); p.on("pageerror", e => errors.push(e.stack || String(e))); await p.goto(S.origin + "/#cc/lineup"); await p.waitForFunction(() => window.HFHAccount && HFHAccount.user);
    const sim = async () => { for (let i = 0; i < 300; i++) { const f = await (await p.waitForSelector("#panel-cc", { state: "attached" })).contentFrame(); if (f && await f.evaluate(() => !!(window.HFH && HFH.ccApi && HFH.ccApi().S && document.querySelector(".profbar"))).catch(() => false)) return f; await sleep(50); } throw new Error("Der Simulator lädt nicht"); };
    await sim(); return { p, tu: async (was, x) => (await sim()).evaluate(IM_SIM[was], x), sieh: v => p.evaluate(x => __see(x), v), ruhe: () => p.evaluate(() => HFHAccount.sync()) };
  };
  const hinten = await tab(); await hinten.tu("team", "Alt 1"); await hinten.tu("team", "Alt 2"); await hinten.ruhe(); await hinten.sieh("hidden");   // die kennt der hintere: Fehlen sie irgendwo, hält er sie für gelöscht
  const vorn = await tab(); await vorn.ruhe(); await sleep(300); let nr = 0;

  const DANN = { "": null, ", und der hintere gleicht dabei ab": () => { HFHAccount.sync(); }, ", und der Mensch wechselt dabei zum hinteren": () => { __see("visible"); } };
  for (const [was, dann] of Object.entries(DANN)) {
    let falsch = null;
    for (const neu of nr ? [false, false] : [true, false, true]) {
      await vorn.tu("team", "T" + ++nr); await sleep(150); await vorn.tu("team", "T" + ++nr); await sleep(150);
      // der hintere ist gerade beschäftigt: So kommen alle Meldungen auf einmal bei ihm an
      await hinten.p.evaluate(`window.__dann = ${dann || "null"}; setTimeout(() => { const t = performance.now(); while (performance.now() - t < 300); }, 30); 0`); await sleep(60);
      if (!await vorn.tu("konto", neu)) falsch = "Wechsel ging nicht"; const soll = await vorn.tu("stand"); await sleep(1500);
      const ist = [await vorn.p.evaluate(GESPEICHERT), await hinten.p.evaluate(GESPEICHERT)]; if (!falsch && ist.some(x => J(x) !== J(soll))) falsch = { soll, ist: ist.find(x => J(x) !== J(soll)) };
      if (dann) { await hinten.sieh("hidden"); await sleep(100); }
    }
    if (dann && !await hinten.p.evaluate(() => { const n = window.__traf; window.__traf = 0; return n; })) console.log("     (der ungünstige Augenblick kam diesmal nicht vor)");
    ok(!falsch, "Spielkonten anlegen und wechseln, in einem zweiten Tab ist der Simulator auch offen" + was + ": Jedes Team steht genau einmal da, in seinem Spielkonto", falsch || undefined);
  }
  await vorn.ruhe(); await hinten.sieh("visible"); await sleep(800); const soll = await vorn.tu("stand"), ist = await hinten.tu("stand");
  ok(J(soll) === J(ist), "Kommt der hintere Tab wieder nach vorn, zeigt sein Simulator dasselbe", { soll, ist });
  const n = S.raw.prepare(`SELECT count(*) AS n FROM backups`).get().n; ok(!n, "Keine Sicherung und keine Rückfrage: Es war nirgends ein Widerspruch", n);
  ok(!errors.length, "keine Fehler auf der Seite", errors.slice(0, 5));
  await browser.close(); S.close(); console.log(bad ? `\n${bad} FAIL` : `\nalles ok (${((Date.now() - t0) / 1000).toFixed(0)} s)`); process.exit(bad ? 1 : 0);
})().catch(e => { console.log("FAIL " + (e.stack || e)); process.exit(1); });
