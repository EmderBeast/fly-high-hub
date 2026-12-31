// Ist gerade ein Beitrag aus der Community offen, gehört das Konto darin einem anderen, und nach dem Schließen ist es weg (25.12.2026). Was jemand in der Zeit
// für sich holt, darf darum nicht darin landen:
//  - CC: ein Konto aus dem Spiel, ein Scan als Text und ein geteilter Link kommen in den eigenen Account. Läuft im Beitrag noch eine Suche, wartet der Link.
//    Lässt sich der eigene Account nicht öffnen, sagt es eine Meldung, und im Beitrag ändert sich nichts. Gibt es keinen mehr, wird der Beitrag einer
//  - Peak: ein Team-Link und ein Konto aus dem Spiel warten, bis der Beitrag zu ist
// Teams aus dem Scanner und aus „Für dich“, und welche Karten die anderen Seiten zählen: tools/cc/eine-liste-test.cjs. Beiträge öffnen und schließen: konto-test.cjs
//   node tools/com/eigenes-test.cjs [Ordner der Seite] [cc|peak]
"use strict";
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), zlib = require("zlib");
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, "..", "..")), ONLY = process.argv[3] || "";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? "ok  " : "FEHLER ") + t); };

// Mitschnitt mit erfundenen Karten: 0x0901 = Karten mit Level (kleiner Protobuf-Schreiber wie in tools/cc/konten-test.cjs)
const vint = v => { v = BigInt(v); const o = []; do { let b = Number(v & 127n); v >>= 7n; if (v) b |= 128; o.push(b); } while (v); return Buffer.from(o); };
const fv = (n, v) => Buffer.concat([vint(n << 3), vint(v)]), fb = (n, buf) => Buffer.concat([vint((n << 3) | 2), vint(buf.length), buf]);
const cap = (ids, lv) => ({ hfhcap: 1, src: "client", t: Date.now(), meta: { id: 5, region: "gl", game_uid: "4711" }, msgs: { "0901": Buffer.concat(ids.map(id => fb(1, fb(1, Buffer.concat([fv(1, 1500000000000000000n + BigInt(id)), fv(3, id), fv(4, lv), fv(6, 5)]))))).toString("base64") } });
const IDS = [5902, 5203, 5901, 5802, 5701, 5801], OWN = [5601, 5602, 5604, 5903], pl = (id, lv = 80) => ({ id, lv, skill: { S1: 3, S2: 3, S3: 3, S4: 5 } });
const team = ids => ({ slots: Object.fromEntries(ids.map((id, i) => [i + 1, pl(id)])), libero: pl(5903), bench: [null, null, null, null, null, null], liberoFor: "MB", subs: [], coach: null }), other = [...IDS].reverse();
const SNAP = zlib.gzipSync(JSON.stringify({ teams: [], cur: 0, roster: Object.fromEntries([...IDS, 5903].map(id => [id, pl(id, 70)])), own: { chars: IDS, mems: {}, game: 1 } }));   // das Konto des anderen

(async () => {
  await new Promise(done => server.listen(0, "127.0.0.1", done)); const B = `http://127.0.0.1:${server.address().port}`, b = await chromium.launch(), err = [];
  const context = async mode => {
    const c = await b.newContext({ locale: "en-US", serviceWorkers: "block", viewport: { width: 1366, height: 900 } });
    await c.addInitScript(() => { try { localStorage.setItem("hfh-cc-sim-v1:tutOff", "true"); localStorage.setItem("peak.tab", '"match"'); } catch (e) {} });
    await c.addInitScript(() => { const echt = Date.now; window.uhr = () => { const vor = +sessionStorage.getItem("uhr") || 0; Date.now = () => echt.call(Date) + vor; }; try { uhr(); } catch (e) {} });   // uhr: um so viel geht sie vor
    await c.route("**/api/**", r => { const u = r.request().url(), J = (x, s = 200) => r.fulfill({ status: s, contentType: "application/json", body: JSON.stringify(x) });
      if (/\/posts\/abcdefgh\/snap$/.test(u)) return r.fulfill({ status: 200, contentType: "application/gzip", body: SNAP });
      const m = /\/posts\/(abcdefgh|mnopqrst)$/.exec(u), T = n => mode === "cc" ? team(IDS) : { t: team(IDS), n, pool: "global" };   // der zweite ist dein eigener, mit einem Vorschlag
      if (m) return J({ post: { id: m[1], mode, ver: "gl", kind: "help", title: "Hilfe", name: "Fremd", heads: { name: "Team fremd" }, snap: mode === "cc", team: T("Team fremd"), mine: m[1] !== "abcdefgh" }, comments: [], sugs: [], me: null });
      if (/\/sugs\/7$/.test(u)) return J({ sug: { id: 7, post: "mnopqrst", name: "Helfer", team: T("Vorschlag") } });
      const g = /\/api\/share\/abcdef([234])$/.exec(u); if (g && g[1] === "4" && !c.weg++) return J({ error: "db" }, 503); return g ? J({ app: "cc", name: ["Geteilt", "Zweites", "Drittes"][g[1] - 2], team: team(other) }) : J({ error: "not_found" }, 404); });
    c.weg = 0; c.on("page", p => p.on("pageerror", e => err.push(e.message))); return c;
  };
  // ablegen wie die anderen Seiten des Hubs. Wünsche und Teams gelten nur für diesen Tab
  const put = (p, all) => p.evaluate(all => { for (const [k, v] of Object.entries(all)) { const st = /^hfh:(com:want|share:want|scan:handoff)$/.test(k) ? sessionStorage : localStorage; st.setItem(k, typeof v === "string" ? v : JSON.stringify(v)); dispatchEvent(new StorageEvent("storage", { key: k, newValue: "x", storageArea: st })); } }, all);
  const want = (p, mode, sug = 0) => put(p, { "hfh:com:want": { mode, post: sug ? "mnopqrst" : "abcdefgh", sug, t: Date.now() } });

  // ---------- CC-Simulator ----------
  const cc = async () => {
    const c = await context("cc"), p = await c.newPage();
    await p.goto(B + "/cc/", { waitUntil: "load" }); await p.waitForFunction(() => window.HFH && HFH.ccApi && HFH.ccApi() && HFH.ccApi().S && window.HFHComTake && window.HFHKontoTake && document.readyState === "complete", null, { timeout: 30000 }); await p.waitForTimeout(700);
    const state = () => p.evaluate(() => { const S = HFH.ccApi().S, com = S.accounts.list.find(x => x.com) || {}, f = com.id === S.accounts.cur ? S.profiles.mine : S.accounts.data[com.id] || {}, own = S.accounts.cur === "a1" ? S.profiles.mine : S.accounts.data.a1 || { teams: [] };
      return { cur: S.accounts.cur, prof: S.prof, tabs: own.teams.map(t => t.name).join(), chars: ((own.own || {}).chars || []).join(), roster: Object.keys(own.roster || {}).join(), open: S.teamName, lv: Object.values(S.team.slots).map(q => q && q.lv).join(), lab: S.profiles.lab.teams.map(t => t.name).join(), fTabs: (f.teams || []).map(t => t.name).join(), f: JSON.stringify([f.own, Object.keys(f.roster || {})]), run: S.runTok || 0, lv5203: ((own.roster || {})[5203] || {}).lv || 0, com: !!com.id }; });
    let was = {}; const kept = s => s.fTabs === was.fTabs && s.f === was.f;   // im Beitrag ist nichts dazugekommen
    const post = async () => { await want(p, "cc"); await p.waitForFunction(() => HFH.ccApi().S.accounts.cur === "cabcdefgh", null, { timeout: 20000 }); await p.waitForTimeout(100); was = await state(); };
    // warten, bis die Übergabe abgeholt ist (Merker weg), dann nachsehen
    const give = async (all, key) => { await put(p, all); await p.waitForFunction(k => !localStorage.getItem(k) && !sessionStorage.getItem(k), key, { timeout: 20000 }); await p.waitForTimeout(500); return state(); };
    let s, x;

    await post(); ok(was.f.includes("5902") && !was.roster, `CC: der Beitrag bringt das Konto eines anderen mit, der eigene Account ist leer (${was.f.slice(0, 60)})`);
    // Konto aus dem Spiel (HFH Client, Datei aus einer anderen Seite)
    s = await give({ "hfh:konto:cap": cap(OWN, 60) }, "hfh:konto:cap");
    ok(s.cur === "a1" && OWN.every(id => s.roster.split(",").includes(String(id))) && kept(s), `CC: Konto aus dem Spiel: kommt in den eigenen Account, der Beitrag bleibt, wie er war (offen ${s.cur}, eigene Karten ${s.roster})`);
    // Scan des HFH-Bots als Text
    // Die Seite „Export / Import“ kommt mit einem Teil des Simulators, der erst bei Bedarf lädt: auf das Feld warten (31.12.2026, auf einem ausgelasteten Rechner war es noch nicht da)
    const scan = async lv => { await p.evaluate(() => HFH.ccApi().setNav("io")); await p.waitForFunction(() => !!document.getElementById("iojson") && !!document.getElementById("ioimport"), null, { timeout: 30000 }); await p.evaluate(lv => { document.getElementById("iojson").value = JSON.stringify({ hfhscan: 1, players: [{ id: 5203, lv, skill: { S1: 1, S2: 1, S3: 0, S4: 1 } }] }); document.getElementById("ioimport").click(); }, lv); await p.waitForTimeout(400); };
    await post(); await scan(44); s = await state();
    ok(s.cur === "a1" && s.lv5203 === 44 && kept(s), `CC: Scan-Text unter „Export / Import“: kommt in den eigenen Account (offen ${s.cur}, eigene Karten ${s.roster})`);
    // geteilter Link, während im Beitrag eine Suche läuft: Er wartet, bis sie fertig ist, und kommt genau einmal, auch wenn man kurz weiter- und zurückblättert
    const link = (n, alt = 0) => put(p, { "hfh:share:want": `abcdef${n}|${Date.now() - alt}` }), oft = n => s.tabs.split(",").filter(t => t === n).length, wunsch = () => p.evaluate(() => sessionStorage.getItem("hfh:share:want"));
    const sucht = ms => p.evaluate(ms => { const f = HFH.ccApi, bis = performance.now() + ms, zu = () => performance.now() < bis; HFH.ccApi = () => { const A = f(), sw = A.switchAccount; return Object.assign(A, { locked: zu, switchLock: zu, switchAccount: (...a) => !zu() && sw(...a) }); }; }, ms);
    const offen = async n => { await p.waitForFunction(n => { const A = window.HFH && HFH.ccApi && HFH.ccApi(); return A && A.S && A.S.accounts.cur === "a1" && A.S.teamName === n; }, n, { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(500); s = await state(); };
    const weg = f => p.evaluate(f => { const go = e => dispatchEvent(new PageTransitionEvent(e, { persisted: true })); go("pagehide"); const w = sessionStorage.getItem("hfh:share:want"); if (f) sessionStorage.removeItem("hfh:share:want"); go("pageshow"); return w; }, f);
    await post(); await sucht(2500); await link(2); await p.waitForTimeout(1200); x = (await state()).cur; await weg(); await offen("Geteilt");
    ok(x === "cabcdefgh" && s.cur === "a1" && s.open === "Geteilt" && oft("Geteilt") === 1 && !await wunsch() && kept(s), `CC: geteiltes Team: wartet auf die Suche im Beitrag, dann ein Reiter im eigenen Account (vorher offen ${x}, danach ${s.cur}, eigene Reiter ${s.tabs}, im Beitrag ${s.fTabs})`);
    await post(); await sucht(1500); await link(3); await p.waitForTimeout(700); x = await weg(true); await p.waitForTimeout(2500); s = await state();
    ok(/^abcdef3\|\d+$/.test(x) && s.cur === "cabcdefgh" && !oft("Zweites") && kept(s), `CC: hat ihn dazwischen eine andere Seite geholt, kommt er hier nicht noch einmal (eigene Reiter ${s.tabs})`);
    // Zwei Links in der Zeit: Beide kommen. Ebenso, wenn die Seite beim Warten neu lädt, dann auch der, für den vorher keine Verbindung da war
    await post(); await sucht(2000); await link(2); await p.waitForTimeout(700); await link(3); await offen("Zweites");
    ok(oft("Geteilt") === 2 && oft("Zweites") === 1 && !await wunsch() && kept(s), `CC: zwei geteilte Teams nacheinander: beide kommen (eigene Reiter ${s.tabs})`);
    await post(); await sucht(6e4); await link(4, 9e4); await p.waitForTimeout(700); x = await wunsch(); await link(2); await p.waitForTimeout(700); await link(3); await p.waitForTimeout(300); await p.reload({ waitUntil: "load" }); await offen("Zweites");
    ok(/^abcdef4\|\d+$/.test(x) && Date.now() - x.slice(8) > 9e4 && oft("Drittes") === 1 && oft("Geteilt") === 3 && oft("Zweites") === 2 && !await wunsch() && kept(s), `CC: ebenso, wenn die Seite neu lädt, während sie warten (eigene Reiter ${s.tabs})`);
    // Ein Link gilt fünf Minuten ab dem Klick. Die Suche dauert hier sechs: Wer auf sie gewartet hat, kommt trotzdem, wer da schon nicht zu bekommen war, nicht mehr
    c.weg = 0; await post(); await sucht(6e4); await link(4); await p.waitForTimeout(700); await link(2); await p.waitForTimeout(700); await p.evaluate(() => { sessionStorage.setItem("uhr", 36e4); uhr(); }); await p.waitForTimeout(1300); await p.reload({ waitUntil: "load" }); await offen("Geteilt");
    ok(oft("Drittes") === 1 && oft("Geteilt") === 4 && !await wunsch() && kept(s), `CC: sechs Minuten gewartet, dann lädt die Seite neu: der Link gilt noch (eigene Reiter ${s.tabs})`); await p.evaluate(() => { sessionStorage.removeItem("uhr"); uhr(); });
    await post(); await p.evaluate(() => HFH.ccApi().switchProfile("lab")); await give({ "hfh:share:want": "abcdef2|" + Date.now() }, "hfh:share:want"); await p.waitForTimeout(300); s = await state();
    ok(s.cur === "cabcdefgh" && s.prof === "lab" && /Geteilt/.test(s.lab) && kept(s), `CC: geteiltes Team im Testlabor: bleibt dort, der Beitrag auch offen (${s.lab})`);
    // Schließen räumt nur den Beitrag weg
    await p.evaluate(() => { HFH.ccApi().switchProfile("mine"); HFH.ccApi().setNav("lineup"); }); await p.click('.com-bar [data-cb="x"]'); await p.waitForTimeout(150); s = await state();
    ok(s.cur === "a1" && /Geteilt/.test(s.tabs) && s.lv5203 === 44 && !s.fTabs, `CC: nach dem Schließen des Beitrags ist beides noch da (eigene Reiter ${s.tabs}, Level ${s.lv5203})`);
    // lässt sich der eigene Account nicht öffnen, kommt eine Meldung, und in den Beitrag kommt nichts
    await p.evaluate(() => { const A = HFH.ccApi(), { S } = A; S.teamName = S.teams[S.cur].name = "Nur hier"; A.save(); }); await post();
    await p.evaluate(() => { document.querySelectorAll(".toast").forEach(t => t.remove()); const c = document.getElementById("court"), o = Object.getOwnPropertyDescriptor(Element.prototype, "innerHTML"); Object.defineProperty(c, "innerHTML", { configurable: true, get() { return o.get.call(this); }, set(v) { if (/Nur hier/.test(v)) throw new Error("geht nicht auf"); o.set.call(this, v); } }); });
    s = await give({ "hfh:konto:cap": cap([5604], 60) }, "hfh:konto:cap"); x = await p.evaluate(() => [...document.querySelectorAll(".toast")].map(t => t.innerText).join(" | "));
    ok(s.cur === "cabcdefgh" && kept(s) && /Could not switch the account/.test(x), `CC: Der eigene Account geht nicht auf: im Beitrag ändert sich nichts, und es kommt eine Meldung (${x.replace(/\s+/g, " ").slice(0, 160)})`);
    await p.evaluate(() => document.querySelectorAll(".toast").forEach(t => t.remove())); await link(2); x = await p.waitForFunction(() => ([...document.querySelectorAll(".toast")].find(t => /shared team/.test(t.innerText)) || {}).innerText, null, { timeout: 20000 }).then(h => h.jsonValue(), () => ""); s = await state();
    ok(s.cur === "cabcdefgh" && kept(s) && /can’t be loaded right now/.test(x) && /^abcdef2/.test(await wunsch()), `CC: ebenso beim geteilten Team, und der Link gilt weiter (im Beitrag ${s.fTabs}, Meldung „${x.replace(/\s+/g, " ")}“)`);
    await p.evaluate(() => { delete document.getElementById("court").innerHTML; });
    // den einzigen eigenen Account im Menü gelöscht, während ein Beitrag offen ist: Jetzt wird der Beitrag einer, wie beim Schließen (leave in cc/comtake.js), und bleibt
    await post(); await p.evaluate(() => HFH.ccApi().dropAccount("a1")); await scan(47); x = await p.evaluate(() => { const S = HFH.ccApi().S; return [S.accounts.cur, S.accounts.list.some(a => a.com), S.profiles.mine.roster[5203].lv].join(); });
    await link(2); await p.waitForFunction(() => HFH.ccApi().S.teamName === "Geteilt", null, { timeout: 20000 }).catch(() => {}); x += "," + await p.evaluate(() => HFH.ccApi().S.teamName + "," + !!document.querySelector('.com-bar [data-cb="x"]'));
    ok(x === "cabcdefgh,false,47,Geteilt,false", `CC: kein eigener Account mehr: Scan-Text und geteiltes Team kommen in den offenen, und der ist ab jetzt der eigene (${x})`);
    await c.close();
  };

  // ---------- Peak ----------
  const peak = async () => {
    const c = await context("peak"), p = await c.newPage(), until = (f, a) => p.waitForFunction(f, a, { timeout: 30000 }), ready = pfx => until(x => window.PEAK_PFX === x && document.readyState === "complete" && !!document.querySelector(x === "peak." ? "#court .com-b" : ".com-bar"), pfx);
    const inv = k => p.evaluate(k => ((JSON.parse(localStorage.getItem(k) || "null") || {}).own || []).join(), k), post = async () => { await want(p, "peak"); await ready("peakh."); }, name = k => p.evaluate(k => (JSON.parse(localStorage.getItem(k) || "null") || {}).n, k);
    const close = async () => { await p.evaluate(() => document.querySelector('.com-bar [data-cb="x"]').click()); await ready("peak."); };
    await p.goto(B + "/peak/peak-bnav.js"); await put(p, { "peak.mine": { t: team(IDS), n: "Mein Team" } }); await p.goto(B + "/peak/", { waitUntil: "load" }); await ready("peak."); await post();
    await put(p, { "hfh:konto:cap:peak": cap(OWN, 60) }); await p.reload({ waitUntil: "load" }); await ready("peakh."); await p.waitForTimeout(2500);
    const wait = await p.evaluate(() => !!localStorage.getItem("hfh:konto:cap:peak")), foreign = await inv("peakh.inv"); await close(); await until(() => !localStorage.getItem("hfh:konto:cap:peak")); await p.waitForTimeout(1000); const own = await inv("peak.inv");
    ok(wait && !foreign && OWN.every(id => own.split(",").includes(String(id))), `Peak: Konto aus dem Spiel: wartet, solange der Beitrag offen ist, und kommt danach ins eigene Inventar (im Beitrag „${foreign}“, eigenes „${own}“)`);
    await post(); const code = "z" + zlib.deflateRawSync(Buffer.from(JSON.stringify({ name: "Geteilt", team: team(other) }))).toString("base64url"), was = await name("peakh.mine");
    await p.goto(B + "/peak/?team=" + code, { waitUntil: "load" }); const said = await until(() => (document.querySelector(".toast") || {}).innerText).then(h => h.jsonValue()); await ready("peakh.");
    ok(await name("peakh.mine") === was && await name("peak.mine") === "Mein Team" && /Close the post first/.test(said), `Peak: Team-Link: wartet, solange der Beitrag offen ist (im Beitrag „${await name("peakh.mine")}“, Meldung „${said.replace(/\s+/g, " ")}“)`);
    await close(); await until(() => /^Geteilt/.test((JSON.parse(localStorage.getItem("peak.mine") || "null") || {}).n || "")).catch(() => {}); const l = await name("peak.mine");
    ok(/^Geteilt/.test(l) && !/team=/.test(p.url()), `Peak: danach öffnet er sich im eigenen Bereich (eigenes Team „${l}“)`);
    // Ein Vorschlag, den man übernimmt, ist neuer als der Link, der noch wartet
    await want(p, "peak", 7); await ready("peakh."); await p.goto(B + "/peak/?team=" + code, { waitUntil: "load" }); await ready("peakh."); await until(() => document.querySelector(".toast"));
    await p.evaluate(() => { const b = document.querySelector('.com-bar [data-cb="copy"]'); b.click(); b.click(); }); await ready("peak."); await p.waitForTimeout(1000); const v = await name("peak.mine");
    ok(/Helfer/.test(v) && !/team=/.test(p.url()), `Peak: ein übernommener Vorschlag bleibt, der wartende Link kommt nicht mehr darüber (eigenes Team „${v}“)`);
    const code2 = "z" + zlib.deflateRawSync(Buffer.from(JSON.stringify({ name: "Gegner", side: "opp", team: team(other) }))).toString("base64url");
    await want(p, "peak", 7); await ready("peakh."); await p.goto(B + "/peak/?team=" + code2, { waitUntil: "load" }); await ready("peakh."); await until(() => document.querySelector(".toast"));
    await p.evaluate(() => { const b = document.querySelector('.com-bar [data-cb="copy"]'); b.click(); b.click(); }); await ready("peak."); await until(() => /^Gegner/.test((JSON.parse(localStorage.getItem("peak.opp") || "null") || {}).n || "")).catch(() => {});
    ok(/Helfer/.test(await name("peak.mine")) && /^Gegner/.test(await name("peak.opp")), `Peak: bringt der wartende Link einen Gegner mit, kommen beide (eigenes Team „${await name("peak.mine")}“, Gegner „${await name("peak.opp")}“)`);
    await c.close();
  };
  await Promise.all([ONLY !== "peak" && cc(), ONLY !== "cc" && peak()]);
  ok(!err.length, "keine Seitenfehler " + [...new Set(err)].slice(0, 3).join(" | ").slice(0, 200));
  await b.close(); server.close(); console.log(bad ? bad + " FEHLER" : "alles ok"); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
