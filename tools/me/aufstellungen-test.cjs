/* „Worauf sparen?“ rechnet mit den Aufstellungen aus dem Spiel, auch noch, nachdem Peak den Mitschnitt übernommen hat (23.12.2026).
   node tools/me/aufstellungen-test.cjs [hub-root]   (braucht playwright, rund 20 s)
   Der Sparplan las die Aufstellungen nur aus dem Mitschnitt für Peak. Den löscht Peak, sobald es ihn übernommen hat: Danach rechnete der Plan mit
   Meta-Teams und konnte Karten zum Tauschen vorschlagen, die im eigenen Team stehen. Beide Konten hier sind erfunden. */
"use strict";
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, "..", ".."));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".webp": "image/webp", ".png": "image/png" };
let api = {};   // was der Dienst antwortet: leer = nicht angemeldet
const server = http.createServer((q, r) => {
  const p = decodeURIComponent(q.url.split("?")[0]) + (q.url.split("?")[0].endsWith("/") ? "index.html" : "");
  if (p.startsWith("/api/")) { const a = api[p + (/\?id=\d+/.exec(q.url) || [""])[0]]; r.writeHead(a ? 200 : 404, { "content-type": "application/json" }); return r.end(JSON.stringify(a || {})); }
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": TYPES[path.extname(f).toLowerCase()] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
});
// Protobuf wie im Spiel: Zahl, Zahlenliste, Text oder Untereintrag
const varint = n => { const o = []; let v = BigInt(n); do { o.push(Number(v & 127n) | (v > 127n ? 128 : 0)); v >>= 7n; } while (v); return Buffer.from(o); };
const part = (n, b) => Buffer.concat([varint(n * 8 + 2), varint(b.length), b]), zahl = (n, v) => Buffer.concat([varint(n * 8), varint(v)]);
const liste = (n, l) => part(n, Buffer.concat(l.map(varint))), paket = (...l) => Buffer.concat([Buffer.from([0]), ...l]).toString("base64");
const EINS = [5704, 5703, 5302, 5501, 5401, 5502, 1207], ZWEI = [2701, 2704, 5302, 5501, 5402, 5303, 1207], ALLE = [...new Set([...EINS, ...ZWEI])], inst = id => 900000 + id, FUELL = [5302, 5501, 5303, 5402, 5502, 5401, 1207];
const team = (n, ids) => part(1, Buffer.concat([zahl(1, n), liste(3, ids.map(inst))])), heisst = (n, s) => part(3, Buffer.concat([zahl(1, n), part(2, Buffer.from(s))])), modus = (m, n) => part(4, Buffer.concat([zahl(1, m), zahl(2, n)]));
const konto = (uid, t, stufen, peak, cc, n = 1) => ({ hfhcap: 1, src: "test", t, meta: { id: uid, region: "gl", game_uid: uid, name: "Konto " + uid, instance: "", t }, msgs: {
  "0901": paket(...ALLE.map(id => part(1, part(1, Buffer.concat([zahl(1, inst(id)), zahl(3, id), zahl(4, 80), zahl(6, 5), liste(8, stufen.map((n, i) => id * 1000 + (i + 1) * 100 + n))]))))),
  "0B01": paket(...[...Array(n - 1).keys()].map(i => team(i + 1, FUELL)), team(n, peak), team(n + 1, cc), heisst(n, "A"), heisst(n + 1, "B"), modus(15, n), modus(9, n + 1)) } });
// A hat zehn Aufstellungen, Peak und CC sind die letzten beiden. B hat dieselben Karten, aber andere Stufen und die Teams andersherum. ALT ist ein früherer Stand von A.
const A = konto(1, 1766300000000, [3, 3, 3, 5], EINS, ZWEI, 9), B = konto(2, 1766480000000, [2, 2, 2, 2], ZWEI, EINS), ALT = konto(1, 1766100000000, [1, 1, 1, 1], ZWEI, EINS, 4);

(async () => {
  await new Promise(ok => server.listen(0, "127.0.0.1", ok)); const BASE = `http://127.0.0.1:${server.address().port}`;
  const b = await chromium.launch(), c = await b.newContext({ serviceWorkers: "block" }), p = await c.newPage(); let bad = 0;
  const ok = (gut, was, ist) => { if (!gut) bad++; console.log(`${gut ? "ok  " : "FEHLER "} ${was}${gut ? "" : ": " + JSON.stringify(ist)}`); };
  await c.addInitScript(() => {   // womit der Sparplan rechnet
    let v; Object.defineProperty(window, "HFHSave", { configurable: true, get: () => v, set(x) { const plan = x.plan; x.plan = (D, o) => { window.__o = { peak: o.peakF && o.peakF.court, cc: o.ccF && o.ccF.court, skill: o.sk.get(5704) }; return plan(D, o); }; v = x; } });
  });
  const lege = (k, v) => p.evaluate(([k, v]) => v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)), [k, v]);
  const sparen = async (warte = "/me/data.js") => { await p.goto(BASE + "/legal/"); const fertig = p.waitForResponse(r => r.url().includes(warte), { timeout: 5000 }).catch(() => {}); await p.goto(BASE + "/me/index.html#save"); await fertig; await p.waitForFunction(() => window.__o, null, { timeout: 10000 }).catch(() => {}); await p.waitForTimeout(150); return p.evaluate(() => window.__o); };
  const leer = () => p.evaluate(() => !window.__o && !!document.querySelector('#pg-save [data-go="#scan/account"]'));   // noch keine Karten: Die Seite bittet darum, statt mit denen des anderen Accounts zu rechnen
  const cc = async () => { await p.goto(BASE + "/cc/index.html"); await p.waitForFunction(() => window.HFHKontoTake && window.HFH && HFH.ccApi && HFH.ccApi().S && !localStorage.getItem("hfh:konto:cap"), null, { timeout: 30000 }); await p.waitForTimeout(300); };
  const wie = (o, peak, team, skill) => !!o && String(o.peak) === String(peak.slice(0, 6)) && String(o.cc) === String(team.slice(0, 6)) && o.skill === skill;

  await p.goto(BASE + "/legal/"); await lege("hfh:own", { chars: ALLE }); await lege("hfh:konto:cap:peak", A);
  let o = await sparen(); ok(wie(o, EINS, ZWEI, 14), "Konto gelesen, noch nirgends übernommen: beide Aufstellungen und die Skill-Stufen", o);

  await lege("hfh:konto:cap", A); await cc();   // der CC-Simulator übernimmt es, und der Spieler probiert dort etwas aus
  await p.evaluate(() => { const A = HFH.ccApi(), S = A.S; S.teams.forEach(t => { if (t.game) t.team.slots[1] = null; }); S.teams.splice(1, 1); A.save(); });   // baut um und löscht ein Team
  await p.goto(BASE + "/peak/index.html"); await p.waitForFunction(() => !localStorage.getItem("hfh:konto:cap:peak"), null, { timeout: 20000 }); await p.waitForTimeout(500);
  o = await sparen(); ok(wie(o, EINS, ZWEI, 14), "Peak hat den Mitschnitt übernommen und gelöscht: immer noch wie im Spiel", o);

  await cc(); await p.evaluate(x => HFHKontoTake.take(x, "datei").then(() => HFH.ccApi().save()), ALT);
  o = await sparen(); ok(wie(o, ZWEI, EINS, 4), "einen älteren Mitschnitt geladen: der zählt", o);

  await cc();   // Team teilen mit dem ganzen Konto: die übrigen Aufstellungen und ihre Namen gehen nicht mit
  o = await p.evaluate(() => { const A = HFH.ccApi(), x = HFHComTake.snapOf(A); return { karten: x.own.chars.length, tabs: x.teams.length, geteilt: "teams" in x.own, meins: !!A.S.profiles.mine.own.teams }; });
  ok(o.karten > 0 && o.tabs === 1 && !o.geteilt && o.meins, "Konto mit einem Beitrag geteilt: nur das geteilte Team geht mit", o);

  await p.evaluate(id => { const A = HFH.ccApi(); A.scanImport({ hfhscan: 1, players: [{ id, lv: 80, stars: 5, skills: { S1: 1, S2: 1, S3: 1, S4: 1 } }] }); A.save(); }, EINS[0]);
  o = await sparen(); ok(o && !o.peak && !o.cc, "danach eine Scan-Datei ohne Aufstellungen: die alten zählen nicht mehr", o);
  const pr = await p.evaluate(() => localStorage.getItem("hfh-cc-sim-v1:profiles"));
  await p.evaluate(() => { const v = JSON.parse(localStorage.getItem("hfh-cc-sim-v1:profiles")); v.mine.own.teams = { game: v.mine.own.game, list: [null, 5, {}, { court: 3, bench: [], uses: ["Peak"] }] }; localStorage.setItem("hfh-cc-sim-v1:profiles", JSON.stringify(v)); });
  o = await sparen(); ok(o && !o.peak && !o.cc && (await p.locator("#pg-save .box").count()) > 1, "kaputte Aufstellungen aus einem fremden Beitrag: die Seite steht trotzdem", o);
  await p.evaluate(v => localStorage.setItem("hfh-cc-sim-v1:profiles", v), pr);

  await cc(); await p.evaluate(() => { const A = HFH.ccApi(), l = A.S.accounts; l.list.push({ id: "b2", name: "Zwei" }); l.data.b2 = A.newAccountProfile(); A.saveAccounts(); A.switchAccount("b2"); });
  o = await sparen(); ok(await leer(), "ein anderer Account ist offen und noch leer: nichts vom ersten, weder Karten noch Aufstellungen", o);
  await cc(); await p.evaluate(x => HFHKontoTake.take(x, "datei").then(() => HFH.ccApi().save()), B);
  o = await sparen(); ok(wie(o, ZWEI, EINS, 8), "zweiter Account mit eigenem Mitschnitt: seine Aufstellungen und Stufen", o);
  await cc(); await p.evaluate(() => { const A = HFH.ccApi(), l = A.S.accounts, rest = l.list.find(a => a.id !== "b2").id; A.switchAccount(rest); l.list = l.list.filter(a => a.id !== "b2"); l.list.push({ id: "b2", name: "Neu" }); l.data.b2 = A.newAccountProfile(); A.saveAccounts(); A.switchAccount("b2"); });
  o = await sparen(); ok(await leer(), "gelöscht und ein neuer Account mit derselben Nummer: nichts vom gelöschten", o);
  const auf = await c.newPage(); await auf.goto(BASE + "/me/index.html#save"); await auf.waitForSelector('#pg-save [data-go="#scan/account"]');   // der Sparplan ist schon offen, während übernommen wird
  await cc(); await p.evaluate(x => HFHKontoTake.take(x, "datei").then(() => HFH.ccApi().save()), A); await auf.waitForFunction(() => window.__o, null, { timeout: 10000 }).catch(() => {}); await auf.waitForTimeout(400);
  o = await auf.evaluate(() => window.__o); ok(wie(o, EINS, ZWEI, 14), "offener Sparplan in einem zweiten Tab: zieht nach der Übernahme mit", o);

  await lege("hfh:konto:cap", B);   // „In Peak laden“: Peak hat seinen Teil schon übernommen, der CC-Simulator war noch nicht offen
  o = await sparen(); ok(wie(o, EINS, ZWEI, 14), "ein Mitschnitt vom anderen Account wartet noch auf den CC-Simulator: nichts mischen", o);

  api = { "/api/acct/me": { on: true, user: { name: "Test" } }, "/api/client/konten": { caps: [A.meta] }, "/api/client/konto?id=1": A };
  o = await sparen("/api/client/konto?id="); ok(wie(o, EINS, ZWEI, 14), "angemeldet: der Mitschnitt aus dem Hub-Konto geht wie bisher vor", o);
  await b.close(); server.close();
  console.log(bad ? bad + " Fehler" : "alles ok"); process.exit(bad ? 1 : 0);
})().catch(e => { console.error("FEHLER", e); process.exit(1); });
