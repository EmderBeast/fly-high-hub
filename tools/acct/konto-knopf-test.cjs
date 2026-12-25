// Der Konto-Knopf (hub/login.js, 24.12.2026): Wer den Hub ohne Konto besucht, lädt hub/account.js nicht. Es kommt, sobald es jemand braucht, und danach geht
// alles wie vorher: Knopf, #account, Rückkehr von Discord, erste Anmeldung, Mitschnitt aus der Android-App. Klappt das Laden nicht, sagt der Knopf es.
// Aufruf: flock /tmp/browser.lock node tools/acct/konto-knopf-test.cjs [Hub-Ordner] [Ordner für Screenshots]
const fs = require("fs"), path = require("path"), { chromium } = require("playwright"), { serve, UID, UID2 } = require("./server.cjs");
const HUB = path.resolve(process.argv[2] || path.join(__dirname, "../..")), SHOTS = process.argv[3] || "", sleep = ms => new Promise(r => setTimeout(r, ms));
let bad = 0; const ok = (c, msg, more) => { console.log((c ? "ok   " : "FAIL ") + msg + (c || more === undefined ? "" : "\n       " + JSON.stringify(more))); if (!c) bad++; };
// So lange darf etwas dauern, das kommen soll. Auf GitHub laufen mehrere Browser zugleich, da braucht eine Seite auch mal 10 Sekunden statt einer halben
const until = async (f, ms = 20000) => { for (const end = Date.now() + ms; Date.now() < end; await sleep(40)) if (await f()) return true; return false; };

(async () => {
  const S = await serve(HUB), browser = await chromium.launch(), errors = [], t0 = Date.now(); let nr = 0;
  // Ein Besuch in einem eigenen Browser. user = angemeldet (oder mit diesem Konto), data und session = das liegt schon im Speicher, no = diese Dateien kommen nicht an, slow = so viel
  // später, later = erst mit d.login() angemeldet, app = in der Android-App. d.other(f) führt f in einem zweiten Tab desselben Browsers aus
  async function visit({ user = false, data = {}, session = {}, lang = "de", hash = "#wiki/events", size = [1280, 800], no = null, slow = 0, later = false, app = false, origin = S.origin } = {}) {
    const c = await browser.newContext({ viewport: { width: size[0], height: size[1] }, serviceWorkers: "block", deviceScaleFactor: SHOTS ? 2 : 1, ...(app ? { userAgent: "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36 FlyHighHubApp/2.7.0" } : {}) }), d = { c, got: [], sent: [], asked: 0, no }; c.setDefaultTimeout(30000);
    if (user) { const tok = ("k" + ++nr).padEnd(40, "x"); await S.session(tok, user === true ? UID : user); d.login = () => c.addCookies([{ name: "hfh_s", value: tok, url: S.origin }]); if (!later) await d.login(); }
    await c.route(u => u.origin !== origin, r => r.abort());
    await c.route(/\/hub\/(account|android-sync)\.js/, async r => { d.got.push(new URL(r.request().url()).pathname); if (slow) await sleep(slow); return d.no && d.no.test(r.request().url()) ? r.abort() : r.continue(); });
    await c.route("**/api/client/konto/mobile", r => { d.sent.push(r.request().postDataJSON()); return r.fulfill({ json: { ok: true, id: d.sent.length, t: 1 } }); });
    if (origin !== S.origin) await c.route(u => u.origin === origin, async r => {   // dieselben Dateien, aber keine Dienste
      const u = new URL(r.request().url()); if (u.pathname.startsWith("/api/")) return r.fulfill({ status: 404, contentType: "text/html", body: "<h1>404</h1>" });
      const x = await fetch(S.origin + u.pathname); await r.fulfill({ status: x.status, contentType: x.headers.get("content-type") || "", body: Buffer.from(await x.arrayBuffer()) }).catch(() => {});
    });
    c.on("request", r => { if (/\/api\/acct\/me/.test(r.url())) d.asked++; });
    await c.addInitScript(([a, b]) => { try { if (window === top && !sessionStorage.getItem("da")) { sessionStorage.setItem("da", "1"); for (const k in a) localStorage.setItem(k, a[k]); for (const k in b) sessionStorage.setItem(k, b[k]); } } catch (e) {} }, [{ "hfh:lang": lang, ...data }, session]);
    const p = d.p = await c.newPage(); p.on("pageerror", e => errors.push(e.stack || String(e))); await p.goto(origin + "/" + hash, { waitUntil: "domcontentloaded" });
    d.btn = () => p.$eval("#acctBtn", b => b.hidden ? "" : b.querySelector(".lg").textContent).catch(() => ""); d.text = () => p.$eval("#acct", e => e.classList.contains("on") ? e.textContent : "").catch(() => ""); d.says = (re, ms) => until(async () => re.test(await d.text()), ms);
    d.other = async (f, x) => { const q = await c.newPage(); await q.goto(origin + "/favicon-32.png"); await q.evaluate(f, x); await q.close(); };
    d.failed = () => until(() => p.evaluate(() => HFHAccount.on === false));   // das Laden hat nicht geklappt
    d.toast = () => p.$eval("#acctToast", e => e.classList.contains("on") ? e.textContent : "").catch(() => ""); d.shot = async n => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: path.join(SHOTS, n + ".png") }); } }; return d;
  }
  const LOGIN = { de: "Mit Discord anmelden", en: "Log in with Discord" }, both = ["/hub/account.js", "/hub/android-sync.js"], CAP = { hfhcap: 1, src: "app", t: 1, msgs: { "0901": "AA==" } };

  const TESTS = [
    async () => { // Besucher ohne Konto
      const d = await visit({}); await until(async () => await d.btn() === LOGIN.de); await d.p.waitForSelector("#panel-wiki.on"); await sleep(1500);
      ok(await d.btn() === LOGIN.de && !d.got.length && d.asked === 1, "Besuch ohne Konto: Der Knopf steht da, der Abgleich wird nicht geladen, gefragt wird einmal", [await d.btn(), d.got, d.asked]); await d.shot("knopf");
      await d.p.evaluate(() => localStorage.setItem("hfh:lang", "en")); ok(await until(async () => await d.btn() === LOGIN.en), "die Sprache wechselt mit", await d.btn()); await d.p.evaluate(() => localStorage.setItem("hfh:lang", "de"));
      await d.p.click("#acctBtn"); ok(await d.says(/Melde dich an/) && await until(async () => !!await d.p.$("#acct .dbtn")), "ein Klick öffnet das Fenster mit dem Weg zu Discord", (await d.text()).slice(0, 120)); await d.shot("fenster");
      ok(d.got.slice().sort().join() === both.join() && await d.p.$$eval("#acctBtn", L => L.length) === 1, "dafür lädt der Abgleich, einmal, und es bleibt bei einem Knopf", d.got);
      await d.p.click("#acct .pclose"); await d.p.click("#acctBtn"); ok(await d.says(/Melde dich an/) && d.got.length === 2, "zu und wieder auf: nichts lädt ein zweites Mal", d.got); await d.c.close();
    },
    async () => { // Adresse
      const d = await visit({ hash: "#account" }); ok(await d.says(/Melde dich an/), "#account öffnet das Fenster"); await d.p.click("#acct .pclose"); await d.p.evaluate(() => { location.hash = "#account"; }); ok(await d.says(/Melde dich an/), "auch später noch einmal"); await d.c.close();
      const e = await visit({ hash: "#account?login=busy", lang: "en" }); ok(await e.says(/Too many logins/), "zurück von Discord, es hat nicht geklappt: Das Fenster nennt den Grund", (await e.text()).slice(0, 120)); await e.c.close();
    },
    async () => { // Anmeldung
      const d = await visit({ user: true, data: { "hfh:notiz": '"von hier"' } }); ok(await until(async () => await d.btn() === "Test"), "gerade angemeldet: Der Knopf zeigt den Namen", await d.btn());
      ok(await until(() => S.raw.prepare(`SELECT v FROM items WHERE uid = ? AND k = 'hfh:notiz'`).get(UID)?.v === '"von hier"'), "und die Daten dieses Geräts sind im Konto"); ok(d.asked === 1, "gefragt wird nur einmal, wer angemeldet ist", d.asked);
      await until(async () => /"t":[1-9]/.test(await d.p.evaluate(() => localStorage.getItem("hfh:acct") || ""))); d.got.length = 0; d.asked = 0; await d.p.reload({ waitUntil: "domcontentloaded" });
      ok(await until(async () => await d.btn() === "Test") && d.got.length === 2 && d.asked === 1, "beim nächsten Besuch lädt der Abgleich sofort, ohne vorher zu fragen", [d.got, d.asked]);
      // Die Hülle wartet mit den Apps auf den ersten Abgleich, damit sie gleich die Daten aus dem Konto zeigen
      S.raw.prepare(`UPDATE items SET v = '"aus dem Konto"', rev = 99 WHERE uid = ? AND k = 'hfh:notiz'`).run(UID); S.raw.prepare(`UPDATE users SET rev = 99 WHERE id = ?`).run(UID); S.wait = { "/api/acct/sync": 500 };
      await d.c.addInitScript(() => { if (window !== top) return; new MutationObserver((_, o) => { if (document.querySelector("#main iframe")) { o.disconnect(); window.__then = localStorage.getItem("hfh:notiz"); } }).observe(document, { childList: true, subtree: true }); });
      await d.p.reload({ waitUntil: "domcontentloaded" }); await until(() => d.p.evaluate(() => window.__then !== undefined)); S.wait = {}; ok(await d.p.evaluate(() => window.__then) === '"aus dem Konto"', "die Apps öffnen erst, wenn die Daten aus dem Konto da sind", await d.p.evaluate(() => window.__then)); await d.c.close();
    },
    async () => { // Fenster offen, während sich das Gerät zum ersten Mal abgleicht
      const count = () => S.raw.prepare(`SELECT COUNT(*) n FROM backups WHERE uid = ? AND label LIKE 'Dieses Gerät%'`).get(UID2).n, before = count(), team = n => JSON.stringify({ list: [{ id: n, name: n, slots: {} }], cur: n });
      S.raw.prepare(`INSERT INTO items (uid, k, v, rev, t) VALUES (?, 'hfhtools:teams', ?, 99, 1) ON CONFLICT DO UPDATE SET v = excluded.v, rev = 99`).run(UID2, team("konto")); S.raw.prepare(`UPDATE users SET rev = 99 WHERE id = ?`).run(UID2); S.wait = { "/api/acct/sync": 500 };
      const d = await visit({ user: UID2, data: { "hfhtools:teams": team("hier") } }); await until(async () => !!await d.btn()); await d.p.click("#acctBtn"); const shown = async () => (await d.text()).split("Dieses Gerät vor dem ersten Login").length - 1;
      ok(await until(() => count() > before) && await until(async () => await shown() === count()), "beim ersten Mal schon offen: Das Fenster zeigt auch die Sicherung, die dabei entsteht", [before, count(), await shown()]); S.wait = {}; await d.c.close();
    },
    async () => { // Laden klappt nicht
      const d = await visit({ no: /hub\/account/ }); await until(async () => await d.btn() === LOGIN.de); await d.p.click("#acctBtn"); ok(await until(async () => /lädt gerade nicht/.test(await d.toast())) && await d.btn() === LOGIN.de && !await d.p.$("#acctBtn[aria-busy]"), "der Abgleich lädt nicht: Ein Hinweis sagt es, der Knopf bleibt", [await d.toast(), await d.btn()]); await d.shot("nicht-erreichbar");
      d.no = null; await d.p.click("#acctBtn"); ok(await d.says(/Melde dich an/) && await d.p.$$eval("#acctToast", L => L.length) === 1, "der nächste Klick versucht es neu", (await d.text()).slice(0, 80)); await d.c.close();
      const known = { "hfh:acct": JSON.stringify({ uid: UID, rev: 0, h: {}, t: 5 }) }, e = await visit({ user: true, data: known, no: /hub\/account/ }); ok(await until(async () => await e.btn() === "Dein Konto"), "Gerät mit Konto: Der Knopf heißt dann „Dein Konto“", await e.btn()); ok(await e.p.waitForSelector("#panel-wiki.on").then(() => true, () => false), "und die Seite öffnet trotzdem");
      e.no = null; await e.p.evaluate(() => dispatchEvent(new Event("online"))); ok(await until(async () => await e.btn() === "Test"), "ist das Netz wieder da, meldet es sich von selbst an", await e.btn()); await e.c.close();
      const f = await visit({ user: true, data: known, no: /hub\/account/ }); await until(async () => !!await f.btn()); f.no = null; await f.p.route("**/api/acct/me", async r => { await sleep(700); await r.continue(); }); await f.p.click("#acctBtn"); ok(await f.says(/Angemeldet als Test/) && await f.says(/Noch keine Sicherungen|KB\s*Zurückholen/), "angeklickt, bevor klar ist, wer angemeldet ist: Das Fenster zeigt danach auch die Sicherungen", (await f.text()).slice(0, 700)); await f.c.close();
    },
    async () => { // Der Dienst antwortet nicht, dann doch
      const c = await visit({ hash: "#wiki/events" }); await c.c.close(); S.down = true; const d = await visit({ user: true }); ok(await until(async () => await d.btn() === LOGIN.de) && !d.got.length, "der Dienst antwortet nicht: Der Knopf bleibt da", [await d.btn(), d.got]);
      S.down = false; await d.p.evaluate(() => dispatchEvent(new Event("online"))); ok(await until(async () => await d.btn() === "Test"), "geht er wieder, ist man von selbst angemeldet", await d.btn()); await d.c.close();
    },
    async () => { // Android-App: Der Simulator gibt einen Mitschnitt weiter
      const d = await visit({}); await until(async () => !!await d.btn()); ok(await d.p.evaluate(() => HFHAccount.android.profileKey({}) === null), "nicht angemeldet: kein Spielkonto im Hub"); await d.p.evaluate(c => HFHAccount.android.offer(c), CAP); ok(await d.says(/Dein Spielkonto aus der App/), "ein Mitschnitt aus der App lädt den Abgleich, und die Frage kommt", (await d.text()).slice(0, 120)); await d.c.close();
      const e = await visit({ session: { "hfh:acct:android:pending": JSON.stringify({ owner: "", data: { region: "gl", game_uid: "", cap: CAP } }) } }); ok(await e.says(/Dein Spielkonto aus der App/), "wartet noch einer von vorhin, kommt sie gleich beim Öffnen"); await e.c.close();
      for (const no of [/hub\/account/, /hub\/android/]) {   // eine der beiden Dateien kommt nicht an: Dann gilt es für beide, und es klappt später noch einmal
        const h = await visit({ app: true, no }); await h.failed(); await h.p.evaluate(c => HFHAccount.android.offer(c), CAP); await sleep(300); const early = [await h.btn(), await h.text()]; h.no = null; await h.p.evaluate(() => dispatchEvent(new Event("online")));
        ok(early.join() === LOGIN.de + "," && await h.says(/Dein Spielkonto aus der App/), `${no.source.slice(5)} kam nicht an, als die App ein Spielkonto übergab: Ist das Netz wieder da, kommt die Frage`, [early, (await h.text()).slice(0, 80)]); await h.c.close();
      }
      const f = await visit({ app: true }); ok(await until(() => f.got.length === 2) && await until(async () => await f.btn() === LOGIN.de) && f.asked === 1, "in der Android-App lädt der Abgleich sofort", [f.got, await f.btn(), f.asked]); await f.c.close();
      const g = await visit({ user: UID2, slow: 1500, data: { ["hfh:acct:android:" + UID2]: "on" } }); await until(() => g.got.length > 1); await g.p.evaluate(c => { HFHAccount.android.offer({ ...c, t: 1, game_uid: "11" }); HFHAccount.android.offer({ ...c, t: 2, game_uid: "22" }); }, CAP);
      ok(await until(() => g.sent.length > 1) && g.sent.map(z => z.game_uid + z.account).join() === `11${UID2},22${UID2}`, "zwei Spielkonten übergeben, während er noch lädt: Beide werden gesichert", g.sent.map(z => z.game_uid)); await g.c.close();
    },
    async () => { // In einem anderen Tab meldet sich jemand an
      const meta = uid => localStorage.setItem("hfh:acct", JSON.stringify({ uid, rev: 0, h: {}, t: Date.now() }));
      const d = await visit({ user: UID2, later: true }); await until(async () => await d.btn() === LOGIN.de); await d.login(); await d.other(meta, UID2); ok(await until(async () => await d.btn() === "Zweit"), "ein Tab, der schon offen war, meldet sich mit an", await d.btn()); await d.c.close();
      const e = await visit({ user: UID2, later: true, slow: 400, no: /hub/ }); await until(async () => await e.btn() === LOGIN.de); await e.p.hover("#acctBtn"); await e.login(); await e.other(meta, UID2); await e.failed(); e.no = null; await e.p.evaluate(() => dispatchEvent(new Event("online")));
      ok(await until(async () => await e.btn() === "Zweit"), "auch wenn gerade etwas lud, das nicht ankam", await e.btn()); await e.c.close();
      const f = await visit({ user: UID2, data: { "hfh:acct": JSON.stringify({ uid: UID2, rev: 0, h: {}, t: 5 }) }, slow: 300 }); await f.p.route("**/api/acct/me", async r => { await sleep(900); await r.continue(); }); await until(() => f.asked > 0); await f.other(meta, UID2);
      ok(await until(async () => await f.btn() === "Zweit") && f.asked === 1, "fragt er selbst noch, wer angemeldet ist, fragt er nicht ein zweites Mal", [await f.btn(), f.asked]); await f.c.close();
      for (const [who, want, text] of [[UID2, 1, "speichert ein anderer Tab desselben Kontos, wird er trotzdem gesichert"], [UID, 0, "gehört das Gerät jetzt einem anderen Konto, verfällt er"]]) {
        const h = await visit({ user: UID2, app: true, no: /hub/, data: { "hfh:acct": JSON.stringify({ uid: UID2, rev: 0, h: {}, t: 5 }), ["hfh:acct:android:" + UID2]: "on" } }); await h.failed(); await h.p.evaluate(c => HFHAccount.android.offer(c), CAP);
        await h.other(meta, who); await sleep(300); h.no = null; await until(async () => { await h.p.evaluate(() => dispatchEvent(new Event("online"))); return await h.btn() === "Zweit"; }); if (want) await until(() => h.sent.length); else await sleep(500);
        ok(h.sent.length === want, "ein Spielkonto aus der App wartet noch: " + text, [h.sent.length, await h.btn()]); await h.c.close();
      }
    },
    async () => { // Zweite Adresse: nur Dateien, keine Dienste
      const d = await visit({ origin: "https://fly-high-hub.example.workers.dev" }); ok(await until(async () => await d.btn() === LOGIN.de) && !d.got.length, "zweite Adresse ohne Dienste: Der Knopf steht da", [await d.btn(), d.got]);
      await d.p.click("#acctBtn"); ok(await d.says(/fly-high-hub\.pages\.dev/), "und das Fenster nennt die richtige Adresse", (await d.text()).slice(0, 200)); await d.c.close();
    }
  ];
  // Was die Datenbank oder den Dienst umstellt, läuft nacheinander
  await Promise.all([0, 1, 4, 6, 7, 8].map(i => TESTS[i]())); await TESTS[2](); await TESTS[3](); await TESTS[5]();

  ok(!errors.length, "keine Fehler auf der Seite", errors.slice(0, 5));
  await browser.close(); S.close(); console.log((bad ? `\n${bad} Fehler` : "\nalles ok") + ` (${((Date.now() - t0) / 1000).toFixed(0)} s)`); process.exit(bad ? 1 : 0);
})().catch(e => { console.log("FAIL " + (e.stack || e)); process.exit(1); });
