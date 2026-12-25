// Der Abgleich im echten Browser: PC und Handy mit demselben Konto, dazu ein zweiter Tab am PC. Echte Seite, echte Apps (Team Builder, CC-Simulator),
// echter Konto-Dienst; nur die Datenbank ist nachgebaut. Viele Abläufe mit nachgebauter Uhr stehen in abgleich-geraete-test.mjs.
// Aufruf: flock /tmp/browser.lock node tools/acct/abgleich-fenster-test.cjs [Hub-Ordner] [Ordner für Screenshots]
const fs = require("fs"), path = require("path"), { chromium } = require("playwright"), { serve, UID } = require("./server.cjs");
const HUB = path.resolve(process.argv[2] || path.join(__dirname, "../..")), SHOTS = process.argv[3] || "", TEAMS = "hfhtools:teams";
const sleep = ms => new Promise(r => setTimeout(r, ms));
let bad = 0; const ok = (c, msg, more) => { console.log((c ? "ok   " : "FAIL ") + msg + (c || more === undefined ? "" : "\n       " + JSON.stringify(more))); if (!c) bad++; };

(async () => {
  const S = await serve(HUB), browser = await chromium.launch(), errors = [], t0 = Date.now();
  const konto = () => { const r = S.raw.prepare(`SELECT v FROM items WHERE uid = ? AND k = ?`).get(UID, TEAMS); return r && r.v ? JSON.parse(r.v).list : []; };
  const inAccount = async (...names) => { for (let i = 0; i < 80; i++) { const n = konto().map(t => t.name); if (names.every(x => n.includes(x))) return true; await sleep(100); } return false; };
  const backups = () => S.raw.prepare(`SELECT label FROM backups WHERE uid = ? ORDER BY id`).all(UID).map(b => b.label);

  // Ein Browser mit angemeldetem Konto. Weglegen und Wiederkommen wird der Seite gesagt, wie es das Betriebssystem tut
  async function device(name, viewport) {
    const tok = name.padEnd(40, "x"); await S.session(tok);
    const c = await browser.newContext({ viewport, locale: "de-DE", serviceWorkers: "block" }); c.setDefaultTimeout(12000); await c.addCookies([{ name: "hfh_s", value: tok, url: S.origin }]);
    await c.route(u => u.origin !== S.origin, r => r.abort());
    await c.addInitScript(() => { let v = "visible"; Object.defineProperty(document, "visibilityState", { get: () => v, configurable: true }); window.__see = x => { v = x; document.dispatchEvent(new Event("visibilitychange")); };
      try { if (localStorage.getItem("hfh:lang") === null) localStorage.setItem("hfh:lang", "de"); } catch (e) {} });
    return { name, c, tab: async hash => {
      const p = await c.newPage(); p.on("pageerror", e => errors.push(name + ": " + (e.stack || e)));
      await p.goto(S.origin + "/" + hash); await p.waitForFunction(() => window.HFHAccount && HFHAccount.user && /"t":[1-9]/.test(localStorage.getItem("hfh:acct"))); return page(name, p);
    } };
  }
  const page = (name, p) => {
    const app = async sel => { const f = await (await p.waitForSelector("#panel-wiki")).contentFrame(); await f.waitForSelector(sel || "[data-tsel]"); return f; };
    const self = {
      p, app, away: () => p.evaluate(() => __see("hidden")), back: () => p.evaluate(() => __see("visible")), sync: () => p.evaluate(() => HFHAccount.sync()),
      shown: async () => (await app()).$$eval("[data-tsel] option", L => L.map(o => o.textContent)), stored: () => p.evaluate(k => (JSON.parse(localStorage.getItem(k) || "null") || { list: [] }).list, TEAMS),
      toast: () => p.$eval("#acctToast", e => e.classList.contains("on") ? e.querySelector("span").textContent : ""),
      // Welches Team offen ist. Ein Klick, während die App gerade neu lädt (eben kam etwas aus dem Konto), kommt nirgends an, und Playwright merkt es nicht. Offen ist dann ein
      // anderes Team, und das bekäme den neuen Namen. Darum geht es erst weiter, wenn das richtige offen ist
      open: async () => { for (let i = 0; ; i++) try { return await (await app()).$eval("[data-tsel]", e => e.selectedOptions[0].textContent); } catch (e) { if (i > 2) throw e; } },
      until: async (act, right) => { for (let i = 0; ; i++) { await act(await app()); const n = await self.open(); if (right(n)) return; if (i > 2) throw new Error("falsches Team offen: " + n); } },
      add: async team => { await self.until(f => f.click("[data-tnew]"), n => /^Team (?!1$)\d+$/.test(n)); await self.rename(team); },
      // Lädt die App genau dazwischen neu (eben kam etwas aus dem Konto), ist das Eingabefeld weg. Dann tippt man noch einmal darauf. War der Rechner nur zu langsam, steht es noch
      // offen, und die Auswahl fehlt so lange. Dann geht es dort weiter
      rename: async team => { for (let i = 0; ; i++) try { const f = await app("[data-tsel], .tb-top input"), o = { timeout: i < 3 ? 3000 : 12000 }; if (await f.$("[data-tsel]")) await f.click("[data-tren]", o); await f.fill(".tb-top input", team, o); await f.press(".tb-top input", "Enter", o); return void await f.waitForSelector("[data-tsel]"); } catch (e) { if (i > 2) throw e; } },
      select: team => self.until(f => f.selectOption("[data-tsel]", { label: team }), n => n === team),
      pick: async n => { const f = await app(); await f.locator("[data-pick]").nth(n).click(); },   // nächster freier Platz
      sees: async (...names) => { for (let i = 0; i < 60; i++) { const L = await self.shown().catch(() => []); if (names.every(x => L.includes(x))) return true; await sleep(100); } return false; },
      shot: async n => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: path.join(SHOTS, `${n}-${name}.png`) }); } }
    };
    return self;
  };

  const PC = await device("PC", { width: 1280, height: 800 }), Handy = await device("Handy", { width: 390, height: 800 });
  const pc = await PC.tab("#wiki/team-builder"); await pc.app(); const handy = await Handy.tab("#wiki/team-builder"); await handy.app();

  // Nur öffnen: Die Apps legen dabei selbst einiges ab. Davon merkt niemand etwas.
  for (const d of [pc, handy]) { await d.p.evaluate(() => { location.hash = "#cc/lineup"; }); await (await (await d.p.waitForSelector("#panel-cc")).contentFrame()).waitForFunction(() => document.readyState === "complete" && localStorage.getItem("hfh-cc-sim-v1:profiles")); }
  await sleep(700); for (const d of [pc, handy, pc]) await d.sync();
  ok(!backups().length && !/Auf zwei Geräten/.test(await pc.toast() + await handy.toast()), "CC-Simulator und Team Builder auf beiden Geräten nur öffnen: kein Hinweis, keine Sicherung", [backups(), await pc.toast(), await handy.toast()]);
  for (const d of [pc, handy]) { await d.p.evaluate(() => { location.hash = "#wiki/team-builder"; }); await d.app(); }

  // 1. Am Handy speichern und es gleich weglegen, am PC weiter, abends wieder das Handy
  await pc.away(); await handy.add("Vom Handy"); await handy.away();
  ok(await inAccount("Vom Handy"), "Handy: Team gespeichert und gleich weggelegt, es ist im Konto", konto().map(t => t.name));
  await pc.back(); ok(await pc.sees("Vom Handy"), "PC wieder da: das Team vom Handy ist zu sehen", await pc.shown());
  await pc.add("Vom PC"); await inAccount("Vom PC"); await pc.away(); await handy.back();
  ok(await handy.sees("Vom Handy", "Vom PC") && await inAccount("Vom Handy", "Vom PC"), "Handy wieder da: beide Teams sind auf dem Handy und im Konto", [await handy.shown(), konto().map(t => t.name)]);

  // 2. Der PC bleibt offen und erfährt nichts, am Handy kommt ein Team dazu, dann speichert der PC
  await pc.back(); await pc.sync(); await handy.add("Handy zwei"); await inAccount("Handy zwei"); await pc.add("PC zwei");
  ok(await inAccount("Handy zwei", "PC zwei"), "PC durchgehend offen, beide speichern nacheinander: beide Teams sind im Konto", konto().map(t => t.name));
  await pc.add("PC drei"); ok(await inAccount("Handy zwei", "PC zwei", "PC drei"), "PC speichert ohne neu zu laden weiter: es bleibt dabei", konto().map(t => t.name));
  await handy.sync(); const news = await handy.toast(); await handy.p.click("#acctToast .ibtn:not(.x)"); ok(/^Neue Daten von einem anderen Gerät/.test(news) && await handy.sees("PC zwei", "PC drei"), "Handy war auch offen: Hinweis auf neue Daten, „Neu laden“ zeigt sie", [news, await handy.shown()]);

  // 3. Zwei Tabs im selben Browser, jeder mit seinem Team Builder
  const tab = await PC.tab("#wiki/team-builder"); await tab.app(); await tab.add("Zweiter Tab"); await pc.add("Erster Tab"); await tab.add("Zweiter Tab, noch eins");
  const three = ["Zweiter Tab", "Erster Tab", "Zweiter Tab, noch eins"];
  ok(await inAccount(...three), "Zwei Tabs im selben Browser: alle Teams sind im Konto", konto().map(t => t.name));
  const all = ["Vom Handy", "Vom PC", "Handy zwei", "PC zwei", "PC drei", ...three]; await handy.away(); await handy.back();
  ok(await handy.sees(...all) && konto().length === (await handy.stored()).length, "Handy zeigt am Ende alle Teams", await handy.shown());
  ok(!backups().length && !/Auf zwei Geräten/.test(await pc.toast() + await handy.toast() + await tab.toast()), "Bis hier kein Hinweis und keine Sicherung: nichts davon war ein Widerspruch", backups()); await tab.p.close();
  // Langsames Netz: Im neuen Tab ist der Team Builder schon offen, hub/account.js kommt erst danach an. Er zeigt noch den Stand von vorhin
  { let go; const wait = new Promise(r => { go = r; }), p = await PC.c.newPage(), late = page("PC", p); p.on("pageerror", e => errors.push("PC spät: " + (e.stack || e))); await p.route("**/hub/account.js", async r => { await wait; await r.continue(); });
    await p.goto(S.origin + "/#wiki/team-builder", { waitUntil: "domcontentloaded" }); await late.app(); await pc.add("Vorher"); await inAccount("Vorher"); go(); await p.waitForFunction(() => window.HFHAccount.user); await late.sync(); await pc.add("Nachher"); await inAccount("Nachher"); await late.add("Später Tab"); await inAccount("Später Tab"); await sleep(300);
    ok(await inAccount("Vorher", "Nachher", "Später Tab"), "der Abgleich kommt erst an, als die App schon offen ist: Was ein anderer Tab davor und danach gespeichert hat, bleibt", konto().map(t => t.name)); await p.close(); }

  // Angemeldet wird in einem anderen Tab. Im alten kennt der Team Builder die Teams aus dem Konto noch nicht
  for (const [name, before] of [["Neu", false], ["Bekannt", true]]) {
    const D = await device(name, { width: 1000, height: 700 }), cookies = await D.c.cookies(); if (before) await (await D.tab("#wiki/events")).p.close();
    await D.c.clearCookies(); const p = await D.c.newPage(), old = page(name, p); p.on("pageerror", e => errors.push(name + ": " + (e.stack || e))); await p.goto(S.origin + "/#wiki/team-builder"); await old.app();
    await pc.add("Inzwischen, " + name); await inAccount("Inzwischen, " + name); await D.c.addCookies(cookies); const tab = await D.tab("#wiki/events"), L = konto().map(t => t.name);
    await old.add("Alter Tab, " + name); await inAccount("Alter Tab, " + name); await sleep(300); await tab.sync();
    ok(await inAccount("Alter Tab, " + name, ...L), `In einem anderen Tab angemeldet (${before ? "das Gerät war es früher schon" : "zum ersten Mal"}): Speichert der alte weiter, bleibt alles aus dem Konto`, konto().map(t => t.name)); await D.c.close();
  }

  // 4. Dasselbe Team auf beiden Geräten geändert, beide ohne Netz: das spätere gilt, das andere liegt bei den Sicherungen
  const count = L => { const t = L.find(x => x.name === "Vom Handy"); return t ? Object.keys(t.slots).length + !!t.libero : -1; };   // Spieler im Team
  await pc.p.reload(); await pc.select("Vom Handy"); await pc.pick(0); for (let i = 0; i < 60 && count(konto()) !== 1; i++) await sleep(100);
  await handy.p.reload(); await handy.select("Vom Handy"); await PC.c.setOffline(true); await Handy.c.setOffline(true);
  await handy.pick(3); await sleep(1200); await pc.pick(1); await pc.pick(2);
  await sleep(300); await Handy.c.setOffline(false); await handy.sync(); await PC.c.setOffline(false); await pc.sync();
  for (let i = 0; i < 40 && !/Auf zwei/.test(await pc.toast()); i++) await sleep(100);
  ok(/^Auf zwei Geräten geändert: Team Builder\. Es gilt die neuere Fassung, die andere liegt unter „Sicherungen“\.$/.test(await pc.toast()), "Hinweis am PC sagt, was los ist und wo die andere Fassung liegt", await pc.toast()); await pc.shot("hinweis");
  ok(count(konto()) === 3 && backups().length === 1 && /^⇄ Andere Fassung: Team Builder/.test(backups()[0] || ""), "Es gilt die spätere Fassung, die andere liegt im Konto", [count(konto()), backups()]);
  await pc.p.click("#acctToast .ibtn:not(.x)"); await pc.p.waitForSelector("#acct .bk li"); ok(/^⇄ Andere Fassung: Team Builder/.test(await pc.p.textContent("#acct .bk li span")), "„Ansehen“ öffnet das Konto mit der Sicherung"); await pc.shot("sicherungen");
  await pc.p.click('#acct .bk [data-a="restore"]'); await pc.p.click('#acct .bk [data-a="restore2"]'); await pc.p.waitForFunction(() => /zurückgeholt/.test(document.querySelector("#acct").textContent));
  ok(count(konto()) === 2 && all.every(n => konto().some(t => t.name === n)), "Zurückholen bringt die andere Fassung, alle übrigen Teams bleiben", [count(konto()), konto().map(t => t.name)]); await pc.p.click("#acct .pclose");
  await handy.sync(); ok(count(await handy.stored()) === 2, "und das Handy bekommt sie auch", count(await handy.stored()));

  // 5. Die Seite direkt nach dem Speichern verlassen
  await pc.app(); await pc.add("Kurz vor Schluss"); await pc.p.goto("about:blank"); ok(await inAccount("Kurz vor Schluss"), "Seite gleich nach dem Speichern verlassen: das Team ist im Konto", konto().map(t => t.name));

  ok(!errors.length, "keine Fehler auf der Seite", errors.slice(0, 5));
  await browser.close(); S.close(); console.log(bad ? `\n${bad} FAIL` : `\nalles ok (${((Date.now() - t0) / 1000).toFixed(0)} s)`); process.exit(bad ? 1 : 0);
})().catch(e => { console.log("FAIL " + (e.stack || e)); process.exit(1); });
