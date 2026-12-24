// Das Konto-Fenster im echten Browser (24.12.2026): Die Frage „Welcher Stand soll gelten?“ bleibt stehen, bis sie beantwortet ist, und wenn der Dienst
// nicht antwortet, sagt das Fenster das, statt den Knopf zu verstecken. Am Tageslimit der Datenbank nennt es die Uhrzeit, ab der es wieder geht. Eine große Sicherung kommt mit einem Klick zurück, und hat sich in einem anderen
// Tab jemand anders angemeldet, trifft kein Knopf das falsche Konto.
// Aufruf: flock /tmp/browser.lock node tools/acct/konto-fenster-test.cjs [Hub-Ordner] [Ordner für Screenshots]
const fs = require("fs"), path = require("path"), { chromium } = require("playwright"), { serve, UID, UID2 } = require("./server.cjs");
const HUB = path.resolve(process.argv[2] || path.join(__dirname, "../..")), SHOTS = process.argv[3] || "", NOTE = "hfh:notiz";
const sleep = ms => new Promise(r => setTimeout(r, ms));
const EMPTY = `DELETE FROM items; DELETE FROM backups; UPDATE users SET rev = 0, sync = NULL`;   // ein Konto wie am ersten Tag
let bad = 0; const ok = (c, msg, more) => { console.log((c ? "ok   " : "FAIL ") + msg + (c || more === undefined ? "" : "\n       " + JSON.stringify(more))); if (!c) bad++; };

(async () => {
  const S = await serve(HUB), browser = await chromium.launch(), errors = [], t0 = Date.now(); let nr = 0;
  const account = k => { const r = S.raw.prepare(`SELECT v FROM items WHERE uid = ? AND k = ?`).get(UID, k); return r ? r.v : undefined; }, backups = () => S.raw.prepare(`SELECT label FROM backups ORDER BY id`).all().map(b => b.label);
  // So lange darf etwas dauern, das kommen soll. Auf GitHub laufen mehrere Browser zugleich, da braucht eine Seite auch mal 10 Sekunden statt einer halben
  const until = async (f, ms = 20000) => { for (const end = Date.now() + ms; Date.now() < end; await sleep(50)) if (await f()) return true; return false; };
  // Eine Seite in einem eigenen Browser. user: angemeldet, data: das liegt schon im Speicher
  async function open({ user = false, data = {}, lang = "de", hash = "#wiki/events", size = [1280, 800] } = {}) {
    const c = await browser.newContext({ viewport: { width: size[0], height: size[1] }, locale: "de-DE", timezoneId: "Europe/Berlin", serviceWorkers: "block", deviceScaleFactor: SHOTS ? 2 : 1 }); c.setDefaultTimeout(30000);
    const login = async uid => { const tok = ("g" + ++nr).padEnd(40, "x"); await S.session(tok, uid); await c.addCookies([{ name: "hfh_s", value: tok, url: S.origin }]); }; if (user) await login(UID);
    await c.route(u => u.origin !== S.origin, r => r.abort());
    await c.addInitScript(d => { try { if (!localStorage.getItem("hfh:lang")) for (const k in d) localStorage.setItem(k, d[k]); } catch (e) {} }, { "hfh:lang": lang, ...data });
    const p = await c.newPage(); p.on("pageerror", e => errors.push(e.stack || String(e))); await p.goto(S.origin + "/" + hash); await p.waitForFunction(() => window.HFHAccount);
    const text = () => p.$eval("#acct", e => e.classList.contains("on") ? e.textContent : "").catch(() => "");
    return { p, c, text, login, btn: () => p.$eval("#acctBtn", b => b.hidden ? "" : b.textContent.trim()).catch(() => ""), says: re => until(async () => re.test(await text())), shot: async n => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: path.join(SHOTS, n + ".png") }); } } };
  }
  const CUT = /gerade nicht erreichbar/, NOT_YET = /noch nicht eingeschaltet/;

  // ---------- Die Frage beim ersten Login ----------
  for (const pick of ["acc", "dev"]) {
    S.raw.exec(`DELETE FROM items; DELETE FROM backups`); S.raw.prepare(`UPDATE users SET rev = 1`).run(); S.raw.prepare(`INSERT INTO items (uid, k, v, rev, t) VALUES (?, ?, '"vom Konto"', 1, 1)`).run(UID, NOTE);
    S.wait = { "/api/acct/sync": 1000, "/api/acct/backups": 1700 };   // die Liste der Sicherungen kommt erst, wenn die Frage schon dasteht
    const d = await open({ user: true, data: { [NOTE]: '"vom Gerät"' } }); await d.p.evaluate(async () => { while (!HFHAccount.user) await new Promise(r => setTimeout(r, 5)); document.querySelector("#acctBtn").click(); });
    const asked = await d.says(/Welcher Stand soll gelten/); await d.p.evaluate(() => HFHAccount.open()); await sleep(1100);
    ok(asked && /Welcher Stand soll gelten/.test(await d.text()), `Fenster gleich nach dem Anmelden geöffnet: Die Frage kommt und bleibt stehen (${pick})`, (await d.text()).slice(0, 120)); S.wait = {};
    await d.p.click(`#acct [data-c="${pick}"]`).catch(() => {});
    const want = pick === "acc" ? '"vom Konto"' : '"vom Gerät"', here = () => d.p.evaluate(k => localStorage.getItem(k), NOTE);
    ok(await until(async () => await here() === want && account(NOTE) === want && /"t":[1-9]/.test(await d.p.evaluate(() => localStorage.getItem("hfh:acct") || ""))), "beantwortet: der Abgleich läuft weiter, die Wahl gilt", [await here(), account(NOTE)]);
    ok(backups().length === (pick === "acc" ? 1 : 2), "und der andere Stand liegt bei den Sicherungen", backups());
    await d.p.click("#acctBtn"); ok(await d.says(/Angemeldet als Test/) && !/Welcher Stand/.test(await d.text()), "das Fenster zeigt danach wieder das Konto", (await d.text()).slice(0, 120));
    await d.p.evaluate(() => localStorage.setItem("hfh:pins", "[]")); await d.p.evaluate(() => HFHAccount.sync()); ok(account("hfh:pins") === "[]", "und jede weitere Änderung kommt an"); await d.c.close();
  }

  // ---------- Der Dienst antwortet nicht ----------
  { const d = await open({ user: true }); await until(async () => /"t":[1-9]/.test(await d.p.evaluate(() => localStorage.getItem("hfh:acct") || "")));
    S.down = true; await d.p.reload(); await d.p.waitForFunction(() => window.HFHAccount && HFHAccount.on === false); const label = await d.btn();
    ok(!!label && !/anmelden/i.test(label), `Gerät mit Konto, Dienst antwortet nicht: Der Konto-Knopf bleibt da (${label || "weg"})`);
    await d.p.evaluate(() => { localStorage.setItem("hfh:pins", '[{"id":"unterwegs"}]'); HFHAccount.android.again = () => { window.__again = (window.__again || 0) + 1; }; HFHAccount.open(); }); const t = await d.text();
    ok(CUT.test(t) && /bleibt in diesem Browser/.test(t) && !NOT_YET.test(t) && await d.p.$$eval('#acct a[href="/status/"]', L => L.length) === 1 && !await d.p.$("#acct .dbtn"), "das Fenster sagt, was los ist, und führt zur Statusseite", t.slice(0, 400)); await d.shot("konto-nicht-erreichbar");
    await d.p.click('#acct [data-a="retry"]').catch(() => {}); ok(await until(async () => CUT.test(await d.text()) && !await d.p.$('#acct [data-a="retry"][disabled]')), "„Noch einmal versuchen“ ohne Erfolg: es bleibt dabei");
    S.down = false; await d.p.click('#acct [data-a="retry"]').catch(() => {});
    ok(await d.says(/Angemeldet als Test/) && !CUT.test(await d.text()) && await d.btn() !== label, "der Dienst ist wieder da: ein Klick, und man ist angemeldet", [await d.btn(), (await d.text()).slice(0, 100)]);
    ok(await until(() => /unterwegs/.test(account("hfh:pins") || "")), "was in der Zwischenzeit geändert wurde, ist im Konto", account("hfh:pins")); ok(await until(async () => await d.p.evaluate(() => window.__again) === 1), "die Android-App erfährt davon, genau einmal", await d.p.evaluate(() => window.__again)); await d.c.close(); }
  for (const lang of ["de", "en"]) {
    S.down = true; const d = await open({ lang }); await d.p.waitForFunction(() => window.HFHAccount && HFHAccount.on === false); ok(/Mit Discord anmelden|Log in with Discord/.test(await d.btn()), `Besucher ohne Konto (${lang}): Der Knopf zum Anmelden bleibt da`, await d.btn());
    await d.p.click("#acctBtn", { timeout: 1500 }).catch(() => {}); await d.says(/Anmeldung geht gerade nicht|Logging in is not/); const t = await d.text(); ok((lang === "de" ? /Anmeldung geht gerade nicht/ : /Logging in is not possible right now/).test(t) && !/eingeschaltet|switched on/.test(t) && !await d.p.$("#acct .dbtn"), "das Fenster sagt es, statt nach Discord zu schicken", t.slice(0, 300)); await d.shot("anmelden-nicht-moeglich-" + lang);
    S.down = false; await d.p.evaluate(() => dispatchEvent(new Event("online"))); ok(!!await d.p.waitForSelector("#acct .dbtn", { timeout: 20000 }).catch(() => null), "geht es wieder, steht der Knopf zu Discord von selbst da"); await d.c.close();
  }
  { S.down = false; const d = await open({ hash: "#account?login=db" }); ok(await d.says(/Die Anmeldung geht gerade nicht/) && !!await d.p.$("#acct .dbtn"), "Anmelden hat nicht geklappt: Das Fenster nennt den Grund und bietet es noch einmal an", (await d.text()).slice(0, 200)); await d.c.close(); }
  // Offline geöffnet (installierte App): keine Statusseite, die ginge ja auch nicht
  { const d = await open({ user: true, size: [390, 800] }); await until(async () => /"t":[1-9]/.test(await d.p.evaluate(() => localStorage.getItem("hfh:acct") || ""))); await d.p.route("**/api/**", r => r.abort());
    await d.p.addInitScript(() => Object.defineProperty(navigator, "onLine", { get: () => false })); await d.p.reload(); await d.p.waitForFunction(() => window.HFHAccount && HFHAccount.on === false); await d.p.evaluate(() => HFHAccount.open()); await d.says(/offline/);
    const t = await d.text(); ok(/Du bist gerade offline/.test(t) && !await d.p.$('#acct a[href="/status/"]'), "offline: Das Fenster sagt, dass die Verbindung fehlt", t.slice(0, 200)); await d.shot("offline-handy"); await d.c.close(); }
  // Abmelden ohne Dienst: An einem fremden Rechner bliebe das Konto offen, also darf das Fenster nicht so tun, als wäre es geschehen
  { const d = await open({ user: true }), out = () => d.p.click('#acct [data-a="logout"]'); await until(async () => /"t":[1-9]/.test(await d.p.evaluate(() => localStorage.getItem("hfh:acct") || ""))); await d.p.click("#acctBtn"); await d.says(/Angemeldet als Test/); S.down = true; await out();
    ok(await d.says(/Abmelden hat nicht geklappt, du bist noch angemeldet/) && /Angemeldet als Test/.test(await d.text()), "Abmelden kommt nicht an: Das Fenster sagt es, man bleibt angemeldet", (await d.text()).slice(0, 200)); await d.shot("abmelden");
    S.down = false; await out(); ok(await d.says(/Melde dich an/) && await d.p.evaluate(async () => (await (await fetch("/api/acct/me")).json()).user === null), "der nächste Versuch klappt", (await d.text()).slice(0, 80)); await d.c.close(); }

  // ---------- Das Tageslimit der Datenbank ist erreicht: bis Mitternacht UTC, in Berlin ist das 1 oder 2 Uhr ----------
  { S.raw.exec(EMPTY); const LIMIT = /hat der Hub sein Tageslimit erreicht\. Ab 0?[12]:00 Uhr geht es wieder\./, KEEP = /Was du hier änderst, bleibt in diesem Browser/, d = await open({ user: true }), panel = async () => { await d.p.evaluate(() => { HFHAccount.close(); HFHAccount.open(); }); return d.text(); };
    await until(async () => /"t":[1-9]/.test(await d.p.evaluate(() => localStorage.getItem("hfh:acct") || ""))); S.full = "read"; await d.p.reload(); await d.p.waitForFunction(() => window.HFHAccount && HFHAccount.on === false);
    await panel(); const closed = await d.says(LIMIT), t = await d.text(); ok(closed && KEEP.test(t) && !CUT.test(t) && LIMIT.test(await d.p.evaluate(() => HFHAccount.card())), "Gerät mit Konto am Tageslimit: Das Fenster und die Übersicht „Ich“ sagen, ab wann es wieder geht", t.slice(0, 300)); await d.shot("limit");
    S.full = ""; await d.p.click('#acct [data-a="retry"]').catch(() => {}); ok(await d.says(/Angemeldet als Test/) && !LIMIT.test(await d.text()), "ein neuer Tag: ein Klick, und man ist angemeldet", (await d.text()).slice(0, 120));
    // Nur das Schreiben ist zu: Man bleibt angemeldet und kann alles ansehen. Dass nichts mehr hochgeht, muss man trotzdem erfahren
    S.full = "write"; await d.p.evaluate(() => localStorage.setItem("hfh:pins", '[{"id":"spät"}]')); await d.p.evaluate(() => HFHAccount.sync()); await panel();
    ok(await d.says(LIMIT) && KEEP.test(await d.text()) && /Angemeldet als Test/.test(await d.text()) && await d.says(/Noch keine Sicherungen/), "etwas ändern, wenn nichts mehr gespeichert wird: Das Fenster sagt, dass es noch hier liegt und ab wann es hochgeht", (await d.text()).slice(0, 400)); await d.shot("limit-angemeldet");
    await d.p.click('#acct [data-a="sync"]'); ok(await until(async () => LIMIT.test(await d.p.$eval("#acct .st", e => e.textContent).catch(() => ""))) && !/fehlgeschlagen/.test(await d.text()), "„Jetzt abgleichen“ nennt denselben Grund", (await d.text()).slice(0, 300));
    S.full = ""; await d.p.evaluate(() => HFHAccount.sync()); ok(/spät/.test(account("hfh:pins") || "") && !LIMIT.test(await d.text()), "danach ist die Änderung im Konto und der Hinweis weg", [account("hfh:pins"), (await d.text()).slice(0, 200)]);
    // Die Liste der Sicherungen kommt nicht: Dann darf da nicht stehen, dass es keine gibt
    await d.p.route("**/api/acct/backups?**", r => r.fulfill({ status: 500, contentType: "application/json", body: '{"error":"server"}' })); await panel();
    ok(await d.says(/Sicherungen lassen sich gerade nicht laden/) && !/Noch keine Sicherungen/.test(await d.text()), "Sicherungen nicht erreichbar: Das Fenster sagt es und behauptet nicht, es gäbe keine", (await d.text()).slice(0, 500)); await d.p.unroute("**/api/acct/backups?**");
    S.full = "read"; await panel(); await d.p.click('#acct [data-a="logout"]'); ok(await d.says(/Melde dich an/) && !(await d.c.cookies()).some(c => c.name === "hfh_s" && !/^-[0-9a-f]{64}$/.test(c.value)), "abmelden geht auch am Tageslimit", (await d.text()).slice(0, 120)); S.full = ""; await d.c.close();
    // Beim ersten Anmelden auf einem Gerät
    const e = await open({ data: { [NOTE]: '"neu"' } }); await e.login(UID); S.full = "read"; await e.p.reload(); await e.p.waitForFunction(() => window.HFHAccount); S.full = "write"; await e.p.evaluate(() => dispatchEvent(new Event("online")));
    ok(await until(async () => LIMIT.test(await e.p.$eval("#acctToast.on", x => x.textContent).catch(() => ""))), "erste Anmeldung auf einem Gerät: Der Hinweis unten nennt den Grund", await e.p.$eval("#acctToast", x => x.textContent).catch(() => "")); S.full = ""; await e.c.close();
    for (const [lang, re] of [["de", LIMIT], ["en", /The Hub has reached its daily limit\. It works again from 0?[12]:00/]]) { const g = await open({ lang, hash: "#account?login=limit" }); ok(await g.says(re) && !!await g.p.$("#acct .dbtn"), `Anmelden am Tageslimit (${lang}): Das Fenster nennt die Uhrzeit`, (await g.text()).slice(0, 200)); await g.c.close(); } }

  // ---------- Sicherungen und zwei Konten im selben Browser ----------
  { S.raw.exec(EMPTY); const synced = d => until(async () => /"t":[1-9]/.test(await d.p.evaluate(() => localStorage.getItem("hfh:acct") || "")));
    const big = Object.fromEntries([1, 2, 3].map(i => ["hfh:gross" + i, JSON.stringify(String(i).repeat(900000))])), d = await open({ user: true, data: { ...big, [NOTE]: '"früher"' } }); await synced(d);
    const id = await d.p.evaluate(async data => (await (await fetch("/api/acct/backups", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ label: "Groß", data }) })).json()).id, { ...big, [NOTE]: '"früher"' }), rows = S.raw.prepare(`SELECT COUNT(*) AS n FROM backups`).get().n;
    await d.p.evaluate(k => { for (const i of [1, 2, 3]) localStorage.removeItem("hfh:gross" + i); localStorage.setItem(k, '"jetzt"'); }, NOTE); await d.p.evaluate(() => HFHAccount.sync()); await d.p.click("#acctBtn"); await d.says(/Groß/); const list = await d.p.$$eval("#acct .bk li", L => L.map(e => e.textContent)); await d.shot("sicherungen");
    ok(rows > 1 && list.length === 1 && /2[.,]?6\d\d KB/.test(list[0]), "eine Sicherung über 2 MB steht einmal in der Liste, mit ihrer ganzen Größe", [rows, list]);
    await d.p.click(`#acct [data-a="restore"][data-id="${id}"]`); await d.p.click('#acct [data-a="restore2"]'); ok(await d.says(/Sicherung zurückgeholt/), "zurückgeholt mit einem Klick", (await d.text()).slice(0, 200));
    const now = await d.p.evaluate(k => [1, 2, 3].map(i => (localStorage.getItem("hfh:gross" + i) || "").length).concat(localStorage.getItem(k)), NOTE); ok(JSON.stringify(now) === '[900002,900002,900002,"\\"früher\\""]' && account(NOTE) === '"früher"' && (account("hfh:gross3") || "").length === 900002, "alles davon ist wieder da, hier und im Konto", now); ok(backups().length > 2 && /Vor dem Zurückholen/.test(backups().at(-1)), "der Stand davor liegt bei den Sicherungen", backups());

    // Im anderen Tab meldet sich jemand anders an, dieses Fenster zeigt noch das erste Konto
    const there = () => S.raw.prepare(`SELECT id FROM users ORDER BY id`).all().map(u => u.id).join(), all = there(), count = uid => S.raw.prepare(`SELECT COUNT(*) AS n FROM backups WHERE uid = ?`).get(uid).n, before = count(UID); S.raw.prepare(`INSERT INTO backups (uid, t, label, size, data) VALUES (?, 5, 'von Zweit', 20, '{"hfh:notiz":"\\"von Zweit\\""}')`).run(UID2);
    const alone = () => d.p.evaluate(() => { HFHAccount.__real ||= fetch; window.fetch = (u, o) => /\/(me|sync)/.test(String(u)) ? new Promise(() => {}) : HFHAccount.__real.call(window, u, o); }), back = () => d.p.evaluate(() => { window.fetch = HFHAccount.__real; });   // der Abgleich bemerkt es noch nicht
    await alone(); await d.login(UID2); await d.p.click('#acct [data-a="del"]'); await d.p.click('#acct [data-a="del2"]'); await sleep(600); ok(there() === all && !/Konto gelöscht/.test(await d.text()), "Löschen im alten Fenster trifft nicht das Konto, das inzwischen angemeldet ist", [there(), (await d.text()).slice(0, 150)]);
    await back(); await d.p.evaluate(() => dispatchEvent(new Event("online"))); ok(await until(async () => (await d.btn()) === "Zweit" || (await d.p.$("#acct [data-c]")) !== null), "danach zeigt das Fenster das Konto, das wirklich angemeldet ist", [await d.btn(), (await d.text()).slice(0, 150)]);
    if (await d.p.$('#acct [data-c="acc"]')) await d.p.click('#acct [data-c="acc"]'); await until(async () => /d2234/.test(await d.p.evaluate(() => localStorage.getItem("hfh:acct") || ""))); await d.p.evaluate(() => HFHAccount.open()); ok(await d.says(/Angemeldet als Zweit/) && await d.says(/von Zweit/) && !/Groß/.test(await d.text()), "mit seinen eigenen Sicherungen", (await d.text()).slice(0, 300));
    ok(count(UID) === before && !S.raw.prepare(`SELECT 1 FROM items WHERE uid = ? AND k LIKE 'hfh:gross%'`).get(UID2), "vom ersten Konto ist nichts hinübergekommen");
    // Eine Datei laden, während der Dienst nicht antwortet: Es passiert nichts, und das Fenster sagt es
    S.down = true; const was = await d.p.evaluate(k => localStorage.getItem(k), NOTE); await d.p.setInputFiles('#acct input[type="file"]', { name: "x.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify({ format: "fly-high-hub-account", data: { [NOTE]: '"aus der Datei"' } })) });
    ok(await d.says(/Abgleich fehlgeschlagen/) && await d.p.evaluate(k => localStorage.getItem(k), NOTE) === was, "Datei laden ohne Verbindung zum Dienst: nichts wird überschrieben, und das Fenster sagt es", (await d.text()).slice(0, 150)); S.down = false; await d.c.close(); }

  ok(!errors.length, "keine Fehler auf der Seite", errors.slice(0, 5));
  await browser.close(); S.close(); console.log(bad ? `\n${bad} Fehler (${((Date.now() - t0) / 1000).toFixed(0)} s)` : `\nalles ok (${((Date.now() - t0) / 1000).toFixed(0)} s)`); process.exit(bad ? 1 : 0);
})().catch(e => { console.log("FAIL " + (e.stack || e)); process.exit(1); });
