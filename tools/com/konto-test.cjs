// Beiträge aus der Community mit ganzem Konto öffnen (com/lib.js, cc/comtake.js, peak/comtake.js), im echten Browser:
// Ein Beitrag enthält das Konto eines anderen als gepackte Datei. Egal was darin steht: Es öffnet sich sauber, oder es kommt eine Meldung.
// Der eigene Stand bleibt in jedem Fall, auch bei vollem Speicher und nach dem Neuladen, und Texte anderer bleiben lesbarer Text.
//   node tools/com/konto-test.cjs [Ordner der Seite] [cc|peak|hub]
"use strict";
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), zlib = require("zlib");
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, "..", "..")), ONLY = process.argv[3] || "";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(f).toLowerCase()] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? "ok  " : "FEHLER ") + t); };

const HTML = '<img src=x onerror="window.__x=1">', IDS = [5902, 5203, 5901, 5802, 5701, 5801];
const piece = n => ({ uid: "f" + n, set: "Status EnH.", lv: 12, main: "Power", subs: { Strength: 3, PowerPct: 2 } });
const pl = (id, lv = 80) => ({ id, lv, R: 4, skill: { S1: 3, S2: 3, S3: 3, S4: 5 }, memory: { id: 215201, lv: 5 }, pot: { set4: "Status EnH.", set2: "Morale Surge", buff: { PowerPct: 10 }, slots: [piece(id), null, null, null, null, null] }, own: true });
const team = () => ({ slots: Object.fromEntries(IDS.map((id, i) => [i + 1, pl(id)])), libero: pl(5903), bench: [pl(5601), null, null, null, null, null], liberoFor: "MB", subs: [{ out: 5902, in: 5601, afterRally: 2 }], coach: { uid: "c1", id: 1, lv: 3, level: 15, pas: [], target: "random" } });
const konto = extra => Object.assign({ teams: [], cur: 0, roster: Object.fromEntries([...IDS, 5903, 5601, 5602, 5604].map(id => [id, pl(id, 70)])), cheer: { lv: {}, on: [] }, coll: { def: 5, lv: {} }, coachCfg: {}, bstar: {}, coaches: [{ uid: "c1", id: 1, lv: 3, level: 15, pas: [], basic: 5, rating: 1 }],
  presets: { 5902: [{ n: "P1", p: { set4: "Status EnH.", set2: "Morale Surge", buff: { PowerPct: 10 } } }] }, own: { chars: IDS.slice(), mems: { 215201: 1 }, pots: [Object.assign({ slot: "I", rolls: { Strength: 3 }, char: 5902 }, piece(1))], game: 1 } }, extra);
const gz = v => zlib.gzipSync(Buffer.from(typeof v === "string" ? v : JSON.stringify(v)));
// ausgepackt 60 MB: so weit liest die Seite nicht
const BIG = gz(`{"roster":{"5902":{"id":5902}},"peak":1,"inv":{"own":[5902]},"x":[${Array(6000).fill("[" + "0,".repeat(4999) + "0]").join(",")}]}`);

(async () => {
  await new Promise(done => server.listen(0, "127.0.0.1", done));
  const B = `http://127.0.0.1:${server.address().port}`, b = await chromium.launch();
  const context = async box => {   // box.post = was der Dienst antwortet: { mode, title, name, team, snap: Buffer oder undefined, sug }
    const c = await b.newContext({ locale: "en-US", serviceWorkers: "block", viewport: { width: 1366, height: 900 } });
    await c.addInitScript(() => { window.__toast = []; addEventListener("DOMContentLoaded", () => new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(n => { if (n.classList && n.classList.contains("toast")) { window.__toast.push(n.textContent); try { sessionStorage.setItem("toast", window.__toast.join(" | ")); } catch (e) {} } }))).observe(document.body, { childList: true })); });
    await c.route("**/api/**", r => {
      box.asked = (box.asked || 0) + 1; if (box.hold) return; if (box.cut) return r.abort();   // antwortet nie, keine Verbindung
      const { post } = box, u = r.request().url(), J = (x, s = 200) => r.fulfill({ status: s, contentType: "application/json", body: JSON.stringify(x) });
      if (/\/api\/com\/posts\/\w+\/snap$/.test(u)) return post.snap ? r.fulfill({ status: 200, contentType: "application/gzip", body: post.snap }) : J({ error: "not_found" }, 404);
      if (/\/api\/com\/posts\/\w+$/.test(u)) return J({ post: { id: "abcdefgh", mode: post.mode, ver: "gl", kind: "help", title: post.title || "Hilfe", name: post.name || "Fremd", heads: { name: post.tab || "Team fremd" }, snap: post.snap !== undefined, team: post.team, mine: !!post.mine }, comments: [], sugs: [], me: null });
      if (/\/api\/com\/sugs\/\d+$/.test(u)) return J({ sug: Object.assign({ id: 7, name: "Helfer" }, post.sug) });
      return J({ error: "not_found" }, 404);
    });
    return c;
  };
  const errors = p => { const e = []; p.on("pageerror", x => e.push(x.message)); return e; };
  const want = (p, mode, sug = 0) => p.evaluate(([m, s]) => { window.__old = true; window.__toast.length = 0; sessionStorage.removeItem("toast"); sessionStorage.setItem("hfh:com:want", JSON.stringify({ mode: m, post: "abcdefgh", sug: s, t: Date.now() })); dispatchEvent(new StorageEvent("storage", { key: "hfh:com:want", newValue: "x", storageArea: sessionStorage })); }, [mode, sug]);
  // den Speicher füllen, bis nur noch so viele Zeichen Platz sind
  const fill = (p, left) => p.evaluate(left => { localStorage.removeItem("voll"); let lo = 0, hi = 6e6; const fits = n => { try { localStorage.setItem("voll", "x".repeat(n)); return true; } catch (e) { return false; } }; while (hi - lo > 50) { const m = (lo + hi) >> 1; if (fits(m)) lo = m; else hi = m; } fits(Math.max(0, lo - left)); }, left);

  // was die Seite zeigt und was im Speicher steht; einen Beitrag öffnen und wieder schließen. at() = die Seite oder ihr Rahmen im Hub
  const ccTools = (at, box, err) => {
    const state = () => at().evaluate(() => { const S = HFH.ccApi().S, ls = k => JSON.parse(localStorage.getItem("hfh-cc-sim-v1:" + k) || "null"), a = ls("accounts"), q = ls("profiles");
      return { cur: S.accounts.cur, names: S.accounts.list.map(x => x.name).join(), mine: JSON.stringify(S.profiles.mine.roster), savedCur: a && a.cur, savedMine: q && JSON.stringify(q.mine.roster), waiting: a && a.data.a1 ? JSON.stringify(a.data.a1.roster) : "",
        toast: window.__toast.join(" | "), bar: (document.querySelector(".com-bar .cb-t") || {}).innerText || "", full: !!(S.accounts.list.find(x => x.id === S.accounts.cur).com || {}).full, tab: S.teamName, field: !!document.querySelector("#court .bfield"), ids: Object.values(S.team.slots).map(x => x && x.id).join(), ran: window.__x || 0 }; });
    const take = async (x, sug) => { box.post = Object.assign({ mode: "cc", team: team() }, x); err.length = 0; await want(at(), "cc", sug); await at().waitForFunction(() => window.__toast.some(t => /opened|could not open/i.test(t)), null, { timeout: 30000 }); await at().waitForTimeout(60); return state(); };
    const close = async () => { await at().click('.com-bar [data-cb="x"]'); await at().waitForTimeout(60); return state(); };
    return { state, take, close };
  };

  // ---------- CC-Simulator ----------
  const cc = async () => {
    const box = {}, c = await context(box), p = await c.newPage(), err = errors(p);
    const ready = () => p.waitForFunction(() => window.HFH && HFH.ccApi && HFH.ccApi() && HFH.ccApi().S && window.HFHCom && window.HFHComTake && document.readyState === "complete", null, { timeout: 30000 });
    const load = async () => { await p.goto(B + "/cc/", { waitUntil: "load" }); await ready(); };
    await load();
    // ein eigener Account mit Karten, Name „Mein“
    await p.evaluate(() => { localStorage.setItem("hfh-cc-sim-v1:tutOff", "true"); const A = HFH.ccApi(), S = A.S; S.accounts.list[0].name = "Mein"; A.D().characters.slice(0, 40).forEach(x => { const q = A.newPlayer(x.id); delete q.fresh; q.lv = 77; S.roster[x.id] = q; }); A.save(); A.saveAccounts(); });
    const { state, take, close } = ccTools(() => p, box, err);
    const home = await state();
    const same = s => s.cur === "a1" && s.names === "Mein" && s.mine === home.mine && s.savedMine === home.mine && s.savedCur === "a1" && s.field;
    const tour = () => p.evaluate(async () => { const A = HFH.ccApi(), out = []; for (const t of ["inv", "coach", "io", "rules", "pots", "lineup"]) { try { A.setNav(t); } catch (e) { out.push(t + ": " + e.message); } await new Promise(r => setTimeout(r, 5)); } try { A.renderAll(); } catch (e) { out.push(e.message); } return out; });

    let s = await take({ title: "Hilfe " + HTML, name: "Fremd " + HTML, tab: "Tab " + HTML, snap: gz(konto({ presets: { 5902: [{ n: HTML, p: { set4: HTML, buff: { [HTML]: 1 } } }] }, own: { chars: [HTML], mems: { [HTML]: HTML }, pots: [{ uid: HTML, slot: HTML, set: HTML, lv: HTML, main: HTML, rolls: { [HTML]: HTML } }] }, coaches: [{ uid: HTML, id: 1, lv: HTML, level: HTML, pas: [{ pos: HTML, t: HTML, v: [HTML] }] }], fav: HTML })) });
    let bad1 = await tour(); s = await state();
    ok(s.cur === "cabcdefgh" && s.full && !err.length && !bad1.length, `CC: ein Konto mit HTML in allen Texten öffnet sich, jede Seite geht (${[...err, ...bad1].join(" | ").slice(0, 160)})`);
    ok(!s.ran && s.bar.includes("Hilfe " + HTML) && s.bar.includes("Fremd " + HTML) && s.tab === ("Tab " + HTML).slice(0, 24), `CC: Titel, Name und Reiter stehen lesbar da, nichts davon läuft (${s.bar.slice(0, 90)})`);
    ok(await p.evaluate(() => !document.querySelector('img[src="x"]')), "CC: aus fremdem Text entsteht kein Bild");
    s = await close(); ok(same(s), "CC: nach dem Schließen ist der eigene Account wieder da");

    // ungewöhnliche Formen: jede Seite muss sich zeichnen lassen
    const ODD = { "Kader als Liste mit Lücken": { roster: [null, "x", pl(5902)] }, "unbekannte Karten": { roster: Object.fromEntries(Array.from({ length: 3000 }, (_, i) => [900000 + i, pl(900000 + i)])) }, "Kader mit falschen Arten": { roster: { 5902: "x", 5203: 7, 5901: null, 5802: [], 5701: { toString: 1, valueOf: 2 } } },
      "riesige Zahlen": { roster: { 5902: Object.assign(pl(5902, 1e308), { skill: { S1: 1e99, S2: -5, S3: "x", S4: null } }) }, coll: { def: 1e99, lv: { 1: 1e99 } }, cur: 1e99 }, "falsche Arten überall": { cheer: "x", coll: [], coachCfg: [null], bstar: 7, coaches: [null, "x", {}], presets: { 5902: [null, "x", { p: 7 }] }, own: "x", pots: { length: 3 }, fav: null },
      "tief verschachtelt": { own: JSON.parse('{"a":'.repeat(400) + "1" + "}".repeat(400)) }, "sehr viele Teile": { own: { chars: Array(9000).fill(5902), mems: {}, pots: Array.from({ length: 9000 }, (_, i) => ({ uid: "p" + i, slot: "I", set: "Status EnH.", lv: 12, main: "Power", rolls: { Strength: 3 } })) } } };
    for (const [name, x] of Object.entries(ODD)) {
      s = await take({ snap: gz(konto(x)) }); bad1 = s.cur === "a1" ? [] : await tour(); const mid = [...err, ...bad1], open = s.cur === "cabcdefgh";
      if (open) s = await close(); ok(open && !mid.length && same(s), `CC: ${name}: geöffnet, gezeichnet, geschlossen, eigener Account unverändert (${mid.join(" | ").slice(0, 160)})`);
    }
    s = await take({ snap: gz(JSON.stringify(konto()).replace('"cur"', '"__proto__":{"polluted":1},"constructor":{"prototype":{"polluted":1}},"cur"')) });
    ok(await p.evaluate(() => ({}).polluted === undefined) && s.cur === "cabcdefgh" && !err.length, "CC: __proto__ und constructor in der Datei ändern nichts an der Seite"); await close();

    // die Datei lässt sich nicht lesen: nur das Team, und das steht dabei
    const good = gz(konto());
    for (const [name, snap] of Object.entries({ "abgeschnittene Datei": good.subarray(0, good.length >> 1), "keine gepackte Datei": Buffer.from("\x1f\x8bnein"), "gepackt, aber kein JSON": gz("nein"), "Liste statt Konto": gz([1, 2]), "Datei fehlt": null, "60 MB ausgepackt": BIG })) {
      const t0 = Date.now(); s = await take({ snap }); const ms = Date.now() - t0;
      ok(s.cur === "cabcdefgh" && !s.full && s.ids === IDS.join() && /only see the team/i.test(s.toast) && !err.length && ms < 6000, `CC: ${name}: Das Team öffnet sich, die Meldung sagt, dass das Inventar fehlt (${ms} ms, ${[s.toast, ...err].join(" | ").slice(0, 150)})`);
      await load(); s = await state(); ok(s.cur === "cabcdefgh" && s.ids === IDS.join() && s.waiting === home.mine, `CC: ${name}: auch nach dem Neuladen steht das fremde Team im fremden Account und der eigene wartet daneben`);
      s = await close(); if (!same(s)) { ok(false, `CC: ${name}: eigener Account nach dem Schließen`); }
    }
    for (const [name, t] of Object.entries({ "kein Team": null, "Team ohne bekannte Karte": { slots: { 1: { id: 999999 }, 2: "x" } }, "Text statt Team": "x" })) {
      s = await take({ team: t }); ok(same(s) && /could not open/i.test(s.toast) && !err.length, `CC: ${name}: Meldung, alles bleibt, wie es war (${[s.toast, ...err].join(" | ").slice(0, 150)})`);
      if (!same(s)) { await p.evaluate(() => { const b = document.querySelector('.com-bar [data-cb="x"]'); if (b) b.click(); }); }
    }
    s = await take({ sug: { name: "Helfer " + HTML, team: team() }, snap: good, title: "T " + HTML }, 7);
    ok(s.cur === "cabcdefghs7" && s.bar.includes("Helfer " + HTML) && s.bar.includes("T " + HTML) && !s.ran, "CC: ein Vorschlag öffnet sich, Name und Titel lesbar"); s = await close(); ok(same(s), "CC: Vorschlag geschlossen, eigener Account unverändert");

    // Speicher: erst ist gar kein Platz für den Beitrag, dann reicht er gerade so
    const size = JSON.stringify(konto()).length + 6000;
    await fill(p, 2000); s = await take({ snap: good }); const s1 = s; await load(); s = await state();
    ok(/could not open/i.test(s1.toast) && /space/i.test(s1.toast) && same(s), `CC: voller Speicher: Meldung, und der eigene Account ist nach dem Neuladen noch da (${s1.toast.slice(0, 120)}; offen ${s.cur}, gespeichert ${s.savedCur}, Karten gleich: ${s.mine === home.mine})`);
    await p.evaluate(() => localStorage.removeItem("voll")); if (!same(await state())) { await p.evaluate(m => { const A = HFH.ccApi(); localStorage.clear(); A.S.accounts = { cur: "a1", list: [{ id: "a1", name: "Mein" }], data: {} }; A.S.profiles.mine.roster = JSON.parse(m); A.S.prof = "mine"; A.loadProfile(); A.save(); A.saveAccounts(); A.renderAll(); }, home.mine); }
    for (const extra of [2500, 9000, 30000]) {
      await fill(p, size + extra); s = await take({ snap: good }); const opened = s.cur === "cabcdefgh", t = s.toast; await load(); s = await state();
      ok(opened ? s.cur === "cabcdefgh" && s.ids === IDS.join() && s.waiting === home.mine : same(s) && /space/i.test(t), `CC: knapper Speicher (${size + extra} Zeichen frei): nach dem Neuladen gehören Name und Karten zusammen (${opened ? "geöffnet" : "Meldung"}; offen ${s.cur}, eigene Karten ${s.waiting === home.mine || s.mine === home.mine})`);
      if (s.cur !== "a1") { s = await close(); ok(same(s), "CC: knapper Speicher: nach dem Schließen ist der eigene Account da"); await load(); s = await state(); ok(same(s), "CC: knapper Speicher: auch nach dem Neuladen"); }
      await p.evaluate(() => localStorage.removeItem("voll"));
    }
    // im offenen Beitrag so viel geändert, dass er nicht mehr in den Speicher passt: Schließen geht trotzdem, sonst säße man darin fest
    s = await take({ snap: good }); await fill(p, 100); await p.evaluate(() => { const A = HFH.ccApi(); A.S.profiles.mine.presets = { 5902: Array.from({ length: 40 }, (_, i) => ({ n: "Vorlage " + i, p: { set4: "Status EnH." } })) }; A.save(); });
    s = await close(); ok(same(s), `CC: der offene Beitrag passt nicht mehr in den Speicher: Schließen geht trotzdem (offen ${s.cur}, gespeichert ${s.savedCur}, eigene Karten ${s.mine === home.mine})`);
    await load(); s = await state(); ok(same(s), "CC: und nach dem Neuladen ist der eigene Account da"); await p.evaluate(() => localStorage.removeItem("voll"));
    // ein Fehler mittendrin (hier absichtlich beim Zeichnen): zurück zum eigenen Account, mit Meldung
    await p.evaluate(() => { const f = HFH.ccApi, court = document.getElementById("court"); window.__f = f; const o = Object.getOwnPropertyDescriptor(Element.prototype, "innerHTML"); Object.defineProperty(court, "innerHTML", { configurable: true, get() { return o.get.call(this); }, set(v) { if (/Team fremd/.test(v)) throw new Error("absichtlich"); o.set.call(this, v); } }); });
    s = await take({ snap: good }); ok(same(s) && /could not open/i.test(s.toast), `CC: Fehler beim Zeichnen: zurück zum eigenen Account, mit Meldung (${s.toast.slice(0, 120)}; offen ${s.cur})`);
    await load(); s = await state(); ok(same(s), "CC: Fehler beim Zeichnen: nach dem Neuladen ist alles wie vorher");
    // die Ansicht „Bald in Global“ speichert nichts: Sie endet, bevor etwas übernommen wird
    await p.evaluate(() => { const b = document.querySelector(".pf-soon"); if (b) b.click(); }); await p.waitForFunction(() => HFH.soonCur && HFH.soonCur(), null, { timeout: 20000 }).catch(() => {});
    s = await take({ snap: good }); await load(); await p.waitForTimeout(700); s = await state();
    ok(s.cur === "cabcdefgh" && s.ids === IDS.join() && s.waiting === home.mine && s.savedMine !== home.mine, `CC: aus „Bald in Global“ heraus geöffnet: nach dem Neuladen gehören Name und Karten zusammen (offen ${s.cur}, ${s.tab})`);
    await p.evaluate(() => { const b = document.querySelector('.com-bar [data-cb="x"]'); if (b) b.click(); }); ok(same(await state()), "CC: danach geschlossen, eigener Account unverändert");
    // Vorschlag in den eigenen Account kopieren, der sich danach nicht öffnen lässt: Dort bleibt kein Team liegen, sonst kämen mit jedem Klick mehr dazu
    const ownTeams = () => p.evaluate(() => { const S = HFH.ccApi().S, a = JSON.parse(localStorage.getItem("hfh-cc-sim-v1:accounts")); return [S.accounts.data.a1, a.data.a1].map(x => x ? x.teams.length + "/" + x.cur : "-").join(); });
    s = await take({ mine: true, sug: { name: "Helfer", team: team() }, snap: good }, 7); const before = await ownTeams();
    await p.evaluate(() => { const court = document.getElementById("court"), o = Object.getOwnPropertyDescriptor(Element.prototype, "innerHTML"); Object.defineProperty(court, "innerHTML", { configurable: true, get() { return o.get.call(this); }, set(v) { if (/Team 1[^]*💡 Helfer/.test(v)) throw new Error("absichtlich"); o.set.call(this, v); } }); window.__toast.length = 0; });
    for (let i = 0; i < 2; i++) { await p.click('.com-bar [data-cb="copy"]'); await p.waitForTimeout(60); } s = await state();
    ok(s.cur === "cabcdefghs7" && /not switched/i.test(s.toast) && await ownTeams() === before, `CC: Vorschlag kopieren geht nicht: Meldung, im eigenen Account liegt kein Team mehr als vorher (${before} → ${await ownTeams()}; ${s.toast.slice(0, 80)})`);
    await p.evaluate(() => { delete document.getElementById("court").innerHTML; }); s = await close(); ok(same(s), "CC: danach geschlossen, eigener Account unverändert");
    // voller Speicher: „+ Neuer Account“ geht nicht, und es bleibt auch kein leerer liegen, der nie aufgeht
    await fill(p, 0); await p.evaluate(() => { window.__toast.length = 0; }); for (let i = 0; i < 2; i++) { if (!await p.isVisible("#accNew")) await p.click("#accBtn"); await p.click("#accNew"); await p.waitForTimeout(60); } s = await state();
    ok(same(s) && /not switched/i.test(s.toast), `CC: voller Speicher, neuer Account: Meldung, es bleibt bei dem einen (${s.names}; ${s.toast.slice(0, 80)})`); await p.evaluate(() => localStorage.removeItem("voll"));
    // Level über 80 im Team oder im Kader gelten als Level 80, mehr gibt es im Spiel nicht
    for (const lv of [1e308, "1e9"]) {
      const t = team(); t.slots[1].lv = lv; box.post = { mode: "cc", team: t, snap: gz(konto({ roster: { 5602: pl(5602, lv) } })) }; await want(p, "cc"); await new Promise(r => setTimeout(r, 1500));
      const r = await Promise.race([p.evaluate(() => { const S = HFH.ccApi().S; HFH.ccApi().setNav("inv"); HFH.ccApi().setNav("lineup"); return [S.accounts.cur, S.team.slots[1].lv, S.roster[5602].lv].join(" "); }).catch(e => e.message), new Promise(r => setTimeout(r, 9000, "die Seite antwortet nicht"))]);
      ok(r === "cabcdefgh 80 80", `CC: Level ${lv}: geöffnet, höher als Level 80 geht es nicht (${r})`); if (/antwortet nicht/.test(r)) break; await close();
    }
    await Promise.race([c.close(), new Promise(r => setTimeout(r, 3000))]);
    // Der einzige eigene Account ist gelöscht, nur der Beitrag ist da: Noch einmal geöffnet kommt er frisch, auch nach dem Neuladen
    const c2 = await context(box), p2 = await c2.newPage(), t2 = ccTools(() => p2, box, errors(p2)), l2 = async () => { await p2.goto(B + "/cc/", { waitUntil: "load" }); await p2.waitForFunction(() => window.HFH && HFH.ccApi && HFH.ccApi() && HFH.ccApi().S && window.HFHComTake && document.readyState === "complete", null, { timeout: 30000 }); };
    await l2(); await p2.evaluate(() => localStorage.setItem("hfh-cc-sim-v1:tutOff", "true")); await t2.take({ snap: good });
    for (const q of ["#accBtn", '[data-accask="a1"]', '[data-accdel="a1"]']) await p2.click(q); await p2.evaluate(() => { const A = HFH.ccApi(); A.S.teamName = "umgebaut"; A.S.team.slots[1].lv = 33; A.save(); });
    const t1 = await t2.state(); s = await t2.take({ snap: good }); await l2(); const s4 = await t2.state();
    ok(t1.names === "🤝 Fremd" && t1.tab === "umgebaut" && /"lv":33/.test(t1.mine) && s.cur === "cabcdefgh" && s.tab === "Team fremd" && s4.tab === "Team fremd" && /"lv":80/.test(s4.mine) && !/"lv":33/.test(s4.mine), `CC: ohne eigenen Account denselben Beitrag noch einmal geöffnet: Er kommt frisch (${t1.names}; ${s.tab}, nach dem Neuladen ${s4.tab})`);
    await c2.close();
  };

  // ---------- Peak ----------
  // Peak öffnet einen Beitrag in einem eigenen Speicherbereich („peakh.“) und lädt dafür neu. Das eigene Team („peak.“) darf sich nie ändern.
  const peak = async () => {
    const box = {}, c = await context(box), err = [], page = async () => { const x = await c.newPage(); x.on("pageerror", e => err.push(e.message)); return x; }, pteam = lv => Object.assign(team(), { bench: [pl(5601)], slots: Object.fromEntries(IDS.map((id, i) => [i + 1, pl(id, lv || 80)])) });
    const inv = extra => Object.assign({ own: [...IDS, 5903, 5601], mems: { 215201: 5 }, roster: { 5902: { lv: 70, skill: { S1: 2, S2: 2, S3: 1, S4: 2 }, memory: { id: 215201, lv: 3 }, stars: 5 } }, pots: [{ uid: "p1", slot: "I", set: "Status EnH.", lv: 12, main: "Power", rolls: { Strength: 3 }, char: 5902, lock: true }], scan: null }, extra);
    const file = (i, o) => gz({ peak: 1, inv: inv(i), opp: Object.assign({ t: pteam(), n: "Gegner fremd" }, o) }), post0 = { mode: "peak", team: { t: pteam(), n: "Team fremd", pool: "japan" } };
    let p = await page();
    const quick = f => Promise.race([p.evaluate(f).catch(() => null), new Promise(r => setTimeout(r, 9000, "hängt"))]);   // höchstens neun Sekunden je Schritt
    const until = async f => { const t0 = Date.now(); let r = null; while (Date.now() - t0 < 25000 && !r) { await new Promise(d => setTimeout(d, 100)); r = await quick(f); } return r; };
    const mine = () => window.PEAK_PFX === "peak." && document.readyState === "complete" && !!document.querySelector("#court .com-b");   // steht der Knopf „Teilen & Hilfe“ da, hat peak/comtake.js angefangen
    const load = async () => { await p.goto(B + "/peak/", { waitUntil: "load" }); await until(() => document.readyState === "complete" && !!document.querySelector("#court .com-b, .com-bar")); };
    const state = async () => { const s = await quick(() => { const own = {}, rest = [], ls = k => JSON.parse(localStorage.getItem(k) || "null"); for (const k of Object.keys(localStorage)) { if (k.startsWith("peak.")) own[k] = localStorage.getItem(k); if (k.startsWith("peakh")) rest.push(k); }
      return { own: JSON.stringify(own, Object.keys(own).sort()), rest: rest.length, foreign: window.PEAK_PFX === "peakh.", on: ls("peakh:on") || {}, mine: ls(window.PEAK_PFX + "mine") || {}, bar: (document.querySelector(".com-bar .cb-t") || {}).innerText || "", lv: [...document.querySelectorAll("#view .pl .lv")].map(e => e.innerText).join(), cards: document.querySelectorAll("#view .pl .lv").length, toast: sessionStorage.getItem("toast") || "", ran: window.__x || 0, img: !!document.querySelector('img[src="x"]') }; }); return s === "hängt" || !s ? { hang: true, toast: "", lv: "", bar: "", on: {}, mine: {}, cards: 0 } : s; };
    const take = async (x, sug) => { box.post = Object.assign({}, post0, x); err.length = 0; await want(p, "peak", sug); await until(() => window.PEAK_PFX === "peakh." && document.readyState === "complete" && !!document.querySelector(".com-bar") && !window.__old || !!sessionStorage.getItem("toast")); return state(); };
    const close = async () => { const r = await quick(() => { const x = document.querySelector('.com-bar [data-cb="x"]'); if (x) x.click(); return !!x; }); if (r === true || r === null) await until(mine); return state(); };   // null: Die Seite lud schon neu, bevor sie antworten konnte
    // jede Seite und jedes Fenster unter dem Spielfeld einmal öffnen
    const tour = async () => { const r = await quick(async () => { const out = [], sl = ms => new Promise(r => setTimeout(r, ms)), go = async (q, ok) => { const b = document.querySelector(q); if (!b) return out.push("fehlt: " + q); try { b.click(); } catch (e) { out.push(q + ": " + e.message); } await sl(20); if (ok && !document.querySelector(ok)) out.push(q + " bleibt leer"); };
      for (const t of ["inv", "better", "coach", "match"]) await go('[data-nav="' + t + '"]', "#view > *");
      for (const q of ["#sbCoach", "#sbBond", "#sbSubs", "#sbRate", "#sbCheer", "#sbSet"]) if (document.querySelector(q)) { await go(q); document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await sl(10); }
      return out; }); return r === "hängt" || !r ? ["die Seite antwortet nicht"] : r; };
    await p.goto(B + "/peak/peak-bnav.js"); await p.evaluate(([mine, opp, i]) => { localStorage.setItem("peak.mine", JSON.stringify({ t: mine, n: "Mein Team" })); localStorage.setItem("peak.opp", JSON.stringify({ t: opp, n: "Mein Gegner" })); localStorage.setItem("peak.inv", JSON.stringify(i)); localStorage.setItem("peak.tab", '"match"'); }, [pteam(77), pteam(66), inv({ own: IDS })]);
    await load(); await load(); const home = await state(), same = s => !s.hang && !s.foreign && !s.rest && s.own === home.own && s.cards >= 6 && s.lv.includes("Lv 77");
    ok(same(home), "Peak: Ausgangslage: das eigene Team steht auf dem Feld (" + home.lv + ")");
    // bleibt die Seite stehen, hilft nur eine neue; der fremde Bereich wird dann von Hand geräumt, damit der Test weitergeht
    const back = async s => { if (!s.hang) { s = await close(); if (!s.foreign && !s.rest) return s; } p.close().catch(() => {}); p = await page(); await p.goto(B + "/peak/peak-bnav.js"); await p.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith("peakh")).forEach(k => localStorage.removeItem(k))); await load(); return Object.assign(await state(), { forced: true }); };

    let s = await take({ title: "Hilfe " + HTML, name: "Fremd " + HTML, team: { t: Object.assign(pteam(), { liberoFor: HTML, specialty: HTML, attackPolicy: HTML }), n: "Tab " + HTML, pool: "japan" }, snap: file({ mems: { [HTML]: HTML }, roster: { 5902: { lv: HTML, skill: { S1: HTML }, memory: { id: HTML } }, [HTML]: { lv: 1 } }, pots: [{ uid: HTML, slot: "I", set: "Status EnH.", lv: HTML, main: HTML, rolls: { [HTML]: HTML } }], scan: HTML }, { n: "Gegner " + HTML }) });
    let bad1 = await tour(); s = await state();
    ok(s.foreign && s.on.full && !err.length && !bad1.length, `Peak: ein Konto mit HTML in allen Texten öffnet sich, jede Seite geht (${[...err, ...bad1].join(" | ").slice(0, 160)})`);
    ok(!s.ran && !s.img && s.bar.includes("Hilfe " + HTML) && s.bar.includes("Fremd " + HTML) && /^Tab /.test(s.mine.n || ""), `Peak: Titel und Name stehen lesbar da, nichts davon läuft (${s.bar.slice(0, 90)})`);
    s = await back(s); ok(same(s) && !s.forced, "Peak: nach dem Schließen ist das eigene Team wieder da");

    // Gerade ging ein Fenster zu, und das Neuladen dauert einen Moment: Der Schritt zurück im Verlauf (hub/wache.js) darf es nicht abbrechen
    const slow = r => new Promise(d => setTimeout(d, 700)).then(() => r.continue()); s = await take({}); await c.route(B + "/peak/", slow);
    await quick(async () => { document.querySelector("#sbCoach").click(); await new Promise(d => setTimeout(d, 400)); window.__steps = history.length; document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); });
    s = await back(s); await c.unroute(B + "/peak/", slow); ok(same(s) && !s.forced, "Peak: direkt nach einem Fenster geschlossen: Das eigene Team ist wieder da");

    const big = v => { const t = pteam(); t.slots[1].lv = v; return { team: { t, n: "Riese", pool: "japan" } }; }, odd = (x, pool = "japan") => ({ team: { t: Object.assign(pteam(), x), n: "Team fremd", pool } });
    for (const [name, x] of Object.entries({ "Bank ist keine Liste": odd({ bench: { 1: "x" } }), "Bank mit Lücken": odd({ bench: [null, "x", pl(5601), { id: 999999 }] }), "Wechsel sind Text": odd({ subs: "x" }), "Wechsel mit Lücken": odd({ subs: [null, 7, { out: null }] }), "Coach und Listen falsch": odd({ coach: { id: 1, pas: { 1: 2 } }, priority: "x", opening: { 1: 2 }, serveSub: [], collLvs: null }),
      "eine unbekannte Karte": odd({ slots: Object.assign(pteam().slots, { 2: { id: 999999 } }) }), "Server ist ein Objekt": odd({}, { toString: 1, valueOf: 2 }), "Level 1e308": big(1e308), "Level als Text 1e9": big("1e9"), "Level als Liste": big([1e9]),
      "Gegner mit falschen Arten": { snap: file({}, { t: Object.assign(pteam(), { bench: true, subs: {} }), n: { a: 1 } }) }, "Gegner ist Text": { snap: file({}, { t: "x", n: 7 }) }, "Inventar mit falschen Arten": { snap: file({ own: [5902, 5902, "5902", null, {}, 999999], mems: [null], roster: { 5902: "x", 5203: 7, 5901: [] }, pots: [null, "x", { slot: "I", set: "Status EnH.", rolls: null, lv: 1e308 }] }) },
      "tief verschachtelt": { snap: file({ scan: JSON.parse('{"a":'.repeat(400) + "1" + "}".repeat(400)) }) }, "sehr viele Teile": { snap: file({ pots: Array.from({ length: 9000 }, (_, i) => ({ uid: "p" + i, slot: "I", set: "Status EnH.", lv: 12, main: "Power", rolls: { Strength: 3 } })) }) } })) {
      s = await take(x); bad1 = s.hang ? ["die Seite antwortet nicht"] : s.foreign ? await tour() : []; const mid = [...err, ...bad1], open = s.foreign, n = s.cards;
      s = await back(s); ok(open && n >= 5 && !mid.length && same(s) && !s.forced, `Peak: ${name}: geöffnet, gezeichnet (${n} Karten), geschlossen, eigenes Team unverändert (${[...new Set(mid)].join(" | ").slice(0, 160)})`);
    }
    s = await take({ snap: gz(JSON.stringify({ peak: 1, inv: inv(), opp: null }).replace('"own"', '"__proto__":{"polluted":1},"constructor":{"prototype":{"polluted":1}},"own"')) });
    ok(await quick(() => ({}).polluted === undefined) === true && s.foreign && !err.length, "Peak: __proto__ und constructor in der Datei ändern nichts an der Seite"); await back(s);

    // die Datei lässt sich nicht lesen: nur das Team, und das steht dabei
    const good = file();
    for (const [name, snap] of Object.entries({ "abgeschnittene Datei": good.subarray(0, good.length >> 1), "keine gepackte Datei": Buffer.from("\x1f\x8bnein"), "gepackt, aber kein JSON": gz("nein"), "Liste statt Konto": gz([1, 2]), "Inventar ist Text": gz({ peak: 1, inv: "x" }), "Datei fehlt": null, "60 MB ausgepackt": BIG })) {
      s = await take({ snap }); ok(s.foreign && !s.on.full && s.cards >= 6 && /only see the team/i.test(s.toast) && !err.length, `Peak: ${name}: Das Team öffnet sich, die Meldung sagt, dass das Inventar fehlt (${[s.toast, ...err].join(" | ").slice(0, 150)})`);
      s = await back(s); if (!same(s) || s.forced) ok(false, `Peak: ${name}: eigenes Team nach dem Schließen`);
    }
    s = await take({ snap: gz({ peak: 1, inv: null, opp: null }) }); ok(s.foreign && !s.on.full && s.cards >= 6 && !/could not be read/i.test(s.toast) && !err.length, `Peak: Der Fragende hat gar kein Inventar: Das Team öffnet sich ohne Meldung (${[s.toast, ...err].join(" | ").slice(0, 150)})`);
    // eine Datei des ersten Blicks kommt nicht an: Der offene Beitrag bleibt, auch was daran geändert ist. Schuld ist das Netz, nicht der Beitrag
    for (const file of ["data/raw.*.js", "data/meta.*.js"]) {
      await quick(() => { const m = JSON.parse(localStorage.getItem("peakh.mine")); m.n = "umgebaut"; localStorage.setItem("peakh.mine", JSON.stringify(m)); sessionStorage.removeItem("peak:neu"); }); await c.route("**/peak/" + file, r => r.abort());
      await p.goto(B + "/peak/", { waitUntil: "load" }); await until(() => !!document.querySelector('#view .pk-laden[role="alert"]')); await p.waitForTimeout(700); const m1 = await quick(() => [(JSON.parse(localStorage.getItem("peakh.mine")) || {}).n, (document.querySelector("#view .pk-laden") || {}).innerText].join(": ").replace(/\s+/g, " "));
      await c.unroute("**/peak/" + file); await load(); s = await state(); ok(/^umgebaut: .*Try again/.test(m1 || "") && s.foreign && s.mine.n === "umgebaut" && s.cards >= 6, `Peak: ${file} kommt nicht an: Meldung mit Knopf, der umgebaute Beitrag ist danach noch da (${String(m1).slice(0, 120)}; ${s.mine.n})`); if (!s.foreign) s = await take({ snap: gz({ peak: 1, inv: null, opp: null }) });
    }
    s = await back(s);
    // ebenso die Datei des Inventars, wenn eines dabei ist: Sie scheitert zweimal und ist dann wieder da
    s = await take({ snap: good }); let miss = 2; const inv2 = r => miss-- > 0 ? r.abort() : r.continue(); await c.route("**/peak/peak-inv.js*", inv2); await quick(() => sessionStorage.setItem("peak:neu", Date.now()));
    await p.goto(B + "/peak/", { waitUntil: "load" }); await until(() => !!document.querySelector('#view .pk-laden[role="alert"]')); await p.waitForTimeout(2500); const m2 = await quick(() => (document.querySelector("#view .pk-laden") || {}).innerText || "");
    await c.unroute("**/peak/peak-inv.js*", inv2); await load(); s = await state(); ok(miss < 1 && /Try again/.test(m2 || "") && s.foreign && s.on.full && s.cards >= 6, `Peak: die Datei des Inventars kommt nicht an: Meldung mit Knopf, der Beitrag ist danach noch da (${String(m2).replace(/\s+/g, " ").slice(0, 100)}; ${s.foreign})`);
    s = await back(s); err.length = 0; ok(same(s), "Peak: danach geschlossen, eigenes Team unverändert");
    for (const [name, t] of Object.entries({ "kein Team": null, "Team ohne bekannte Karte": { t: { slots: Object.fromEntries([1, 2, 3, 4, 5, 6].map(i => [i, { id: 999990 + i }])) }, n: "x" }, "Text statt Team": "x", "Aufstellung ist Text": { t: "x" } })) {
      s = await take({ team: t }); ok(same(s) && /could not open/i.test(s.toast) && /no team/i.test(s.toast) && !err.length, `Peak: ${name}: Meldung, alles bleibt, wie es war (${[s.toast, ...err].join(" | ").slice(0, 150)})`); if (!same(s)) await back(s);
    }
    s = await take({ sug: { name: "Helfer " + HTML, team: { t: pteam(), n: "x" } }, snap: good, title: "T " + HTML }, 7);
    ok(s.foreign && s.on.sug === 7 && s.bar.includes("Helfer " + HTML) && s.bar.includes("T " + HTML) && !s.ran, "Peak: ein Vorschlag öffnet sich, Name und Titel lesbar");

    // voller Speicher: Der Vorschlag von eben ist noch offen und bleibt es, von dem neuen Beitrag bleibt nichts zurück
    const large = file({ pots: Array.from({ length: 4000 }, (_, i) => ({ uid: "g" + i, slot: "I", set: "Status EnH.", lv: 12, main: "Power", rolls: { Strength: 3 } })) });
    await fill(p, 300); let s2 = await take({ snap: large }); ok(/could not open/i.test(s2.toast) && /space/i.test(s2.toast) && s2.foreign && s2.on.sug === 7 && s2.own === home.own, `Peak: voller Speicher: Meldung, der offene Vorschlag bleibt (${s2.toast.slice(0, 110)})`);
    await load(); s2 = await state(); ok(s2.foreign && s2.on.sug === 7 && s2.cards >= 6 && s2.bar.includes("Helfer"), "Peak: voller Speicher: auch nach dem Neuladen"); s = await back(s2); ok(same(s) && !s.forced, "Peak: voller Speicher: nach dem Schließen ist das eigene Team da");
    await fill(p, 300); s = await take({ snap: good }); ok(same(s) && /space/i.test(s.toast), `Peak: voller Speicher beim ersten Öffnen: Meldung, alles bleibt, wie es war (${s.toast.slice(0, 110)})`); if (!same(s)) await back(s);
    await quick(() => localStorage.removeItem("voll"));
    s = await take({ mine: true, sug: { name: "Helfer", team: { t: pteam(71), n: "x" } } }, 7); await fill(p, 0); await quick(() => { const o = localStorage.getItem("peak.mine"); localStorage.setItem("peak.mine", o.slice(0, 40)); localStorage.setItem("voll2", "x".repeat(o.length - 60)); localStorage.setItem("test:mine", ""); }); await quick(() => { sessionStorage.removeItem("toast"); for (let i = 0; i < 2; i++) document.querySelector('.com-bar [data-cb="copy"]').click(); });
    await new Promise(d => setTimeout(d, 900)); s = await state(); ok(s.foreign && /not copied/i.test(s.toast) && /space/i.test(s.toast), `Peak: ein Vorschlag, der nicht mehr in den Speicher passt, bleibt offen, mit Meldung (${s.toast.slice(0, 90)})`);
    await quick(m => { for (const k of ["voll", "voll2", "test:mine"]) localStorage.removeItem(k); }); await quick(`localStorage.setItem("peak.mine", ${JSON.stringify(JSON.parse(home.own)["peak.mine"])})`); s = await back(s); ok(same(s), "Peak: danach geschlossen, eigenes Team unverändert");
    // ein Fehler beim Start (hier absichtlich beim Zeichnen): zurück zum eigenen Team, mit Meldung
    await c.addInitScript(() => { const o = Object.getOwnPropertyDescriptor(Element.prototype, "innerHTML"); Object.defineProperty(Element.prototype, "innerHTML", { configurable: true, get() { return o.get.call(this); }, set(v) { if (this.id === "view" && window.PEAK_PFX === "peakh.") throw new Error("absichtlich"); o.set.call(this, v); } }); });
    box.post = Object.assign({}, post0, { snap: good }); await load(); await want(p, "peak", 0); await until(() => window.PEAK_PFX === "peak." && /open/i.test(sessionStorage.getItem("toast") || "")); s = await state();
    ok(same(s) && /could not open/i.test(s.toast), `Peak: Fehler beim Zeichnen mit dem fremden Team: zurück zum eigenen, mit Meldung (${s.toast.slice(0, 120)}; fremd ${s.foreign})`);
    // … auch wenn dabei Dateien fehlen, ohne die die Seite trotzdem startet
    const extra = /\/(fonts\/fonts\.css|hub\/portrait\.css|peak\/peak-pot-data\.js)/; await c.route(extra, r => r.abort());
    await load(); await quick(() => sessionStorage.removeItem("toast")); await want(p, "peak", 0); await until(() => window.PEAK_PFX === "peak." && /open/i.test(sessionStorage.getItem("toast") || "")); s = await state();
    ok(same(s) && /could not open/i.test(s.toast), `Peak: Fehler beim Zeichnen, und Schrift und Potential-Liste fehlen: zurück zum eigenen, mit Meldung (${s.toast.slice(0, 120)}; fremd ${s.foreign})`); await c.unroute(extra);
    // … und noch davor, bevor die Seite überhaupt etwas zeichnen will
    await c.addInitScript(() => { const o = EventTarget.prototype.addEventListener; EventTarget.prototype.addEventListener = function (...a) { if (this.id === "navBtn" && window.PEAK_PFX === "peakh.") throw new Error("absichtlich"); return o.apply(this, a); }; });
    await load(); await quick(() => sessionStorage.removeItem("toast")); await want(p, "peak", 0); await until(() => window.PEAK_PFX === "peak." && /open/i.test(sessionStorage.getItem("toast") || "")); s = await state();
    ok(same(s) && /could not open/i.test(s.toast), `Peak: Fehler noch vor dem Zeichnen: zurück zum eigenen, mit Meldung (${s.toast.slice(0, 120)}; fremd ${s.foreign})`);
    await c.close();
  };

  // ---------- CC-Simulator im Hub ----------
  // Dort steckt er in einem Rahmen, und wer angemeldet ist, bei dem hört der Hub jedes Speichern mit (follow in hub/login.js): Passt einer der beiden Einträge
  // mit den Accounts nicht hinein, nimmt der Hub beide zurück, auch wenn ein späterer Versuch im selben Zug geklappt hat.
  const hub = async () => {
    const box = {}, c = await context(box), p = await c.newPage(), err = errors(p); let f = null;
    const load = async () => {
      await p.goto("about:blank"); await p.goto(B + "/#cc/lineup", { waitUntil: "load" }); await p.waitForFunction(() => window.HFHAccount && HFHAccount.follow && document.querySelector("#panel-cc"), null, { timeout: 30000 });
      for (const x of p.frames()) if (/\/cc\//.test(x.url())) await x.evaluate(() => { window.__alt = true; }).catch(() => {});
      await p.evaluate(() => HFHAccount.follow()); f = null;   // lädt den Rahmen neu
      for (const t0 = Date.now(); !f && Date.now() - t0 < 40000; await p.waitForTimeout(100)) for (const x of p.frames()) if (/\/cc\//.test(x.url()) && await x.evaluate(() => !window.__alt && !!(window.HFH && HFH.ccApi && HFH.ccApi() && HFH.ccApi().S && window.HFHCom && window.HFHComTake) && document.readyState === "complete").catch(() => false)) f = x;
      if (!f) throw new Error("der Simulator im Hub startet nicht");
    };
    const { state, take, close } = ccTools(() => f, box, err), good = gz(konto()), size = JSON.stringify(konto()).length + 6000;
    await load();
    // zwei eigene Accounts: „Mein“ mit vielen Karten, „Klein“ mit einer
    await f.evaluate(() => { localStorage.setItem("hfh-cc-sim-v1:tutOff", "true"); const A = HFH.ccApi(), S = A.S, own = (id, lv) => { const q = A.newPlayer(id); delete q.fresh; q.lv = lv; return q; }; S.accounts.list[0].name = "Mein"; A.D().characters.slice(0, 40).forEach(x => { S.roster[x.id] = own(x.id, 77); });
      const pr = A.newAccountProfile(); pr.roster = { 5902: own(5902, 33) }; S.accounts.list.push({ id: "a2", name: "Klein" }); S.accounts.data.a2 = pr; A.save(); A.saveAccounts(); });
    const home = await state(), same = s => s.cur === "a1" && s.names === "Mein,Klein" && s.mine === home.mine && s.savedMine === home.mine && s.savedCur === "a1" && s.field; ok(same(home), "CC im Hub: Ausgangslage");
    // Beitrag öffnen, wenn der Speicher voll oder fast voll ist
    let s;
    for (const left of [300, size >> 1, size - 2500, size + 2500, size + 30000]) {
      await fill(f, left); s = await take({ snap: good }); const t = s.toast, opened = s.cur === "cabcdefgh", now = s; if (opened) await f.evaluate(() => { const A = HFH.ccApi(); A.S.roster[5902].lv = 61; A.save(); });
      await load(); s = await state(); const fits = opened ? s.cur === "cabcdefgh" && s.ids === IDS.join() && s.waiting === home.mine : same(now) && same(s) && /space/i.test(t);
      ok(fits && (left > 300 || !opened) && !err.length, `CC im Hub: ${left} Zeichen frei: Name und Karten gehören zusammen, auch nach dem Neuladen (${opened ? "geöffnet" : "Meldung"}; offen ${s.cur}, eigene Karten da: ${s.waiting === home.mine || s.mine === home.mine}) ${err.join(" | ").slice(0, 120)}`);
      if (opened) { s = await close(); ok(same(s), `CC im Hub: ${left} Zeichen frei: geschlossen, eigener Account wieder da`); } await f.evaluate(() => localStorage.removeItem("voll"));
      if (!same(await state())) { await f.evaluate(m => { const A = HFH.ccApi(), S = A.S, [k] = Object.entries(S.accounts.data).find(([, x]) => x && x.roster && Object.keys(x.roster).length === 1) || []; const pr = k ? S.accounts.data[k] : A.newAccountProfile(); S.accounts = { cur: "a1", list: [{ id: "a1", name: "Mein" }, { id: "a2", name: "Klein" }], data: { a2: pr } }; S.profiles.mine.roster = JSON.parse(m); S.prof = "mine"; A.loadProfile(); A.save(); A.saveAccounts(); A.renderAll(); }, home.mine); await load(); }
    }
    // zwischen den eigenen Accounts wechseln, wenn kaum noch Platz ist: hin (der große wird weggelegt) und zurück
    await fill(f, 0); const go = id => f.evaluate(id => { window.__toast.length = 0; HFH.ccApi().switchAccount(id); }, id);
    await go("a2"); const there = await state(); await load(); s = await state();
    ok(there.cur === s.cur && s.savedCur === s.cur && (s.cur === "a2" ? /"lv":33/.test(s.mine) && s.waiting === home.mine : same(s) && /not switched/i.test(there.toast)), `CC im Hub: Account gewechselt, voller Speicher: Name und Karten gehören zusammen (offen ${s.cur}, eigene Karten da: ${s.waiting === home.mine || s.mine === home.mine}; ${there.toast.slice(0, 80)})`);
    await go("a1"); s = await state(); await load(); const again = await state(); ok(same(s) && same(again), `CC im Hub: und zurück gewechselt (offen ${s.cur}, nach dem Neuladen ${again.cur}; ${s.toast.slice(0, 80)})`);
    await f.evaluate(() => localStorage.removeItem("voll"));
    // Die Seite lädt neu, bevor der Beitrag da ist, oder es gibt gerade keine Verbindung: Er kommt nach dem Neuladen. Gibt es ihn nicht, kommt er nicht wieder
    const wish = () => f.evaluate(() => sessionStorage.getItem("hfh:com:want")), opened = () => f.waitForFunction(() => HFH.ccApi().S.accounts.cur === "cabcdefgh" && !sessionStorage.getItem("hfh:com:want"), null, { timeout: 20000 }).then(() => true, () => false);   // offen, nicht die Meldung: Die sieht man nur, wenn nicht schon der Rahmen vor follow() fertig war
    box.post = { mode: "cc", team: team(), snap: good }; box.asked = 0; box.hold = true; await want(f, "cc"); for (let i = 0; i < 100 && !box.asked; i++) await p.waitForTimeout(50);
    box.hold = false; await load(); let came = await opened(); s = await state(); ok(came && s.cur === "cabcdefgh" && !await wish(), `CC im Hub: neu geladen, bevor der Beitrag da war: Er öffnet sich danach (offen ${s.cur})`); if (s.cur !== "a1") s = await close(); ok(same(s), "CC im Hub: danach geschlossen, eigener Account unverändert");
    box.cut = true; s = await take({ snap: good }); box.cut = false; ok(same(s) && /reload/i.test(s.toast), `CC im Hub: keine Verbindung: Meldung (${s.toast.slice(0, 140)})`);
    await load(); came = await opened(); s = await state(); ok(came && s.cur === "cabcdefgh", `CC im Hub: nach dem Neuladen mit Verbindung öffnet er sich (offen ${s.cur})`); if (s.cur !== "a1") await close();
    s = await take({ team: null }); ok(same(s) && !/reload/i.test(s.toast) && !await wish(), `CC im Hub: ein Beitrag ohne Team kommt nicht wieder (${s.toast.slice(0, 100)})`);
    await c.close();
  };

  await Promise.all([["cc", cc], ["peak", peak], ["hub", hub]].filter(([n]) => !ONLY || ONLY === n).map(([, f]) => f()));   // nebeneinander, sonst dauert es doppelt so lange
  await b.close(); server.close();
  console.log(bad ? `${bad} Prüfungen rot` : "alles grün"); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
