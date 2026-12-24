/* Teams von anderen im echten Browser (23.12.2026). node tools/share/teamlink-test.cjs [hub-root]   (braucht playwright, rund 20 s)
   Geprüft werden die drei Wege, auf denen ein fremdes Team in den Hub kommt:
   - CC-Simulator: Kurzlink /t/<id> (cc/sharetake.js), hier mit einer nachgestellten Antwort von /api/share/<id>
   - Peak: Link /peak/?team=<code> und Text einfügen (peak/index.html, fromCC)
   - Wiki, Team Builder: Code HFHT1:… laden (wiki/lib/builder.js, decodeTeam)
   Jedes Mal: das Team liegt offen da, Karten und Werte stimmen, eigene Teams bleiben, und Texte kommen als schlichter Text an, auch mit
   Sonderzeichen darin. Das gilt auch für alles, was schon im Speicher des Browsers liegt. Unvollständige Teams und seltsame Werte stören die
   Seite nicht. Lässt sich ein Team gar nicht zeichnen, bleibt alles, wie es war. */
"use strict";
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), zlib = require("zlib");
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, "..", ".."));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html";
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": TYPES[path.extname(f).toLowerCase()] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
});
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? "ok  " : "FEHLER ") + t); };
const RAW = '80<i title="x">!</i>', PLAIN = "80i title=x!/i";   // ein Wert mit Sonderzeichen und wie er ankommen soll
const IDS = [5902, 5203, 5901, 5802, 5701, 5801], pl = (id, lv = 80) => ({ id, lv, skill: { S1: 3, S2: 3, S3: 3, S4: 5 } });
const team = (lv, first = IDS[0]) => ({ slots: Object.fromEntries([first, ...IDS.slice(1)].map((id, i) => [i + 1, pl(id, i ? 80 : lv)])), libero: pl(5903), bench: [pl(5601)], liberoFor: "MB" });
// Werte, die in JavaScript jedes Objekt schon kennt: so nachgeschlagen, fände man „Karten“, die keine sind
const ODD = { ...pl(5203), lv: { toString: 1, valueOf: 2 } }, NOCARD = { id: "constructor" }, NOCARD2 = { id: "toString", lv: 80 };
// Stellt nach, dass sich ein Team nicht zeichnen lässt: die Karte 5604 scheitert beim nächsten Zeichnen einmal (slotHtml, so heißt es auf allen drei Seiten)
const trip = p => p.evaluate(() => { const c = (HFH.ccApi ? HFH.ccApi().ch : id => HFH.DATA.charById[id])(5604), v = c.specialty; let on = true; Object.defineProperty(c, "specialty", { configurable: true, get() { if (on && /slotHtml/.test(new Error().stack)) { on = false; throw new Error("nicht zu zeichnen"); } return v; } }); });

(async () => {
  await new Promise(done => server.listen(0, "127.0.0.1", done)); const BASE = `http://127.0.0.1:${server.address().port}`;
  const b = await chromium.launch(), page = async () => {
    const c = await b.newContext({ locale: "en-US", serviceWorkers: "block", viewport: { width: 1366, height: 900 } }), p = await c.newPage(); p.errs = []; p.on("pageerror", e => p.errs.push(e.message));
    p.reply = null; p.net = [];   // was /api/share/<id> gerade antwortet, und wie die nächsten Anfragen laufen: "aus" = keine Verbindung, "halb" = abgebrochen, eine Zahl = so viele Millisekunden später
    await c.route("**/api/**", async r => { const share = new URL(r.request().url()).pathname.startsWith("/api/share/"), net = share && p.net.shift();
      if (net === "aus") return r.abort(); if (net === "halb") return r.fulfill({ status: 200, contentType: "application/json", body: '{"id":"abc' }); if (net) await new Promise(done => setTimeout(done, net));
      return (share && p.reply ? r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(p.reply) }) : r.fulfill({ status: 404, contentType: "application/json", body: '{"error":"not_found"}' })).catch(() => {}); });
    return p;
  };
  const clean = (p, w) => ok(!p.errs.length, w + ": keine Fehler auf der Seite" + (p.errs.length ? ": " + p.errs.slice(0, 3).join(" · ") : ""));

  const cc = async () => {
    const p = await page();
    // Die Seite meldet selbst, wann ein geteiltes Team da ist oder nicht zu öffnen war: darauf warten, denn eine feste Zeit ist auf einem langsamen Rechner zu kurz
    await p.addInitScript(() => { window.said = []; new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(n => n.className === "toast" && said.push(n.textContent)))).observe(document, { childList: true, subtree: true }); });
    const took = () => p.waitForFunction(() => said.some(t => /^Shared team (opened|not found)/.test(t)), null, { timeout: 30e3 });
    const ready = () => p.waitForFunction(() => window.HFH && HFH.ccApi && HFH.ccApi() && HFH.ccApi().S && window.HFHCom, null, { timeout: 60e3 });
    const state = () => p.evaluate(() => { const { S } = HFH.ccApi(); return { cur: S.cur, name: S.teamName, team: S.team, tabs: S.teams.map(t => t.name), court: document.querySelector("#court").innerText }; });
    // wie der Kurzlink: der Wunsch liegt schon da, wenn der Simulator aufgeht. Auf einer leeren Seite abgelegt, sonst holt ihn noch der Simulator, der gerade offen ist
    const want = () => p.evaluate(() => sessionStorage.setItem("hfh:share:want", "abcdefg|" + Date.now())), left = () => p.evaluate(() => sessionStorage.getItem("hfh:share:want"));
    const open = async () => { await p.goto(BASE + "/cc/", { waitUntil: "load" }); await ready(); };
    const follow = async answer => { p.reply = answer; await p.goto(BASE + "/leer"); await want(); await open(); await took(); return state(); };
    await p.goto(BASE + "/cc/", { waitUntil: "load" }); await ready();
    const before = await state();
    let s = await follow({ id: "abcdefg", app: "cc", name: "Freunde Team", team: team(73) });
    ok(s.name === "Freunde Team" && s.tabs.length === before.tabs.length + 1 && s.tabs[s.cur] === "Freunde Team", "CC: Team liegt als neuer Tab offen: " + s.tabs.join(" | "));
    ok(IDS.every((id, i) => s.team.slots[i + 1].id === id) && s.team.slots[1].lv === 73, "CC: Karten und Level stimmen (Level " + s.team.slots[1].lv + ")");
    ok(before.tabs.every((n, i) => s.tabs[i] === n), "CC: die eigenen Tabs sind unverändert");
    const n = s.tabs.length;   // jetzt eine andere Karte auf Position 1: für eine schon bekannte gelten die Werte aus dem eigenen Kader
    s = await follow({ id: "abcdefg", app: "cc", name: 'A <b>"B"</b> & C', team: team(RAW, 5604) });
    ok(s.tabs.length === n + 1 && s.name === "A bB/b & C" && s.team.slots[1].lv === 80 && !s.court.includes("title="), "CC: der Name ist schlichter Text, ein Level ohne Zahl wird 80: " + s.name + " · " + s.team.slots[1].lv);
    s = await follow(null); ok(s.tabs.length === n + 1, "CC: ein Link, den es nicht gibt, ändert nichts");
    s = await follow({ id: "abcdefg", app: "cc", name: "Leer", team: { a: 1 } }); ok(s.tabs.length === n + 1, "CC: ein Link ohne Karten ändert nichts");
    // Lücken und Karten, die es nicht gibt: der Rest des Teams ist da, auch nach dem Neuladen
    s = await follow({ id: "abcdefg", app: "cc", name: "Lücken", team: { slots: { 1: pl(5902), 2: pl(999999), 3: "x" }, bench: [pl(999999), pl(5601)], subs: [null], opening: 5, coach: { id: 1, pas: "x" } } });
    ok(s.name === "Lücken" && s.team.slots[1].id === 5902 && !s.team.slots[2] && !s.team.slots[3] && !s.team.bench[0] && s.team.bench[1].id === 5601, "CC: unvollständiges Team: unbekannte Karten fehlen, der Rest ist da");
    ok(await p.locator("#court [data-kind=bench]").count() === 6, "CC: die Bank hat trotzdem ihre sechs Plätze");
    s = await follow({ id: "abcdefg", app: "cc", name: "Seltsam", team: { slots: { 1: pl(5902), 2: ODD, 3: NOCARD, 4: NOCARD2 }, bench: [NOCARD, pl(5601)], liberoFor: "toString", coach: { id: "constructor" } } });
    ok(s.name === "Seltsam" && s.team.slots[1].id === 5902 && s.team.slots[2].id === 5203 && !s.team.slots[3] && !s.team.slots[4] && !s.team.bench[0], "CC: seltsame Werte: der Rest des Teams ist da");
    await p.reload({ waitUntil: "load" }); await ready(); s = await state(); ok(s.name === "Seltsam" && s.court.length > 100, "CC: auch beim nächsten Besuch");
    s = await follow({ id: "abcdefg", app: "cc", name: "Nur Bank", team: { slots: {}, libero: pl(5903), bench: [pl(5601)] } }); ok(s.name === "Nur Bank" && s.team.libero.id === 5903 && s.team.bench[0].id === 5601, "CC: ein Team nur mit Libero und Bank geht auf");
    // Die Seite lädt neu, während das Team noch unterwegs ist (Sprache gewechselt, Konto abgeglichen): die neue Seite holt es, genau einmal
    { const k = s.tabs.length, twice = x => x.tabs.filter(t => t === "Unterwegs").length; p.reply = { id: "abcdefg", app: "cc", name: "Unterwegs", team: team(73) }; p.net = [1500];
      await p.goto(BASE + "/leer"); await want(); await open(); await p.waitForFunction(() => !sessionStorage.getItem("hfh:share:want"), null, { timeout: 15e3 });
      await p.reload({ waitUntil: "load" }); await ready(); await took().catch(() => {}); s = await state();
      ok(s.name === "Unterwegs" && s.tabs.length === k + 1 && twice(s) === 1 && !await left(), "CC: lädt die Seite neu, bevor das Team da ist, kommt es trotzdem an: " + s.tabs.slice(k).join(" | "));
      await p.reload({ waitUntil: "load" }); await ready(); await p.waitForTimeout(700); s = await state(); ok(twice(s) === 1, "CC: und beim nächsten Laden nicht noch einmal");
      // keine Verbindung: die Seite sagt es, und beim nächsten Laden ist das Team da
      p.reply.name = "Später"; p.net = ["aus"]; await p.goto(BASE + "/leer"); await want(); await open(); await p.waitForFunction(() => said.some(t => /^The shared team can’t be loaded/.test(t)), null, { timeout: 15e3 }).catch(() => {});
      const told = await p.evaluate(() => said.join(" | ")); await p.reload({ waitUntil: "load" }); await ready(); await took().catch(() => {}); s = await state();
      ok(/can’t be loaded/.test(told) && s.name === "Später" && !await left(), "CC: ohne Verbindung sagt die Seite es und holt das Team beim nächsten Laden: " + told);
      // ohne Verbindung fragt die Seite einmal, nicht endlos, und ein zweiter offener Simulator gar nicht. Eine halbe Antwort zählt wie keine
      const q = await p.context().newPage(); await q.goto(BASE + "/cc/", { waitUntil: "load" }); await p.goto(BASE + "/leer"); p.net = Array(40).fill("aus"); await want(); await open(); await p.waitForTimeout(2500);
      const tries = 40 - p.net.length; ok(tries === 1 && await left(), "CC: zwei offene Tabs ohne Verbindung: nur der mit dem Link fragt, und nur einmal (" + tries + " Anfragen)"); await q.close();
      p.net = ["halb"]; p.reply.name = "Halb"; await p.goto(BASE + "/leer"); await want(); await open(); await p.waitForTimeout(1200); p.net = []; const kept = await left(); await p.reload({ waitUntil: "load" }); await ready(); await took().catch(() => {}); s = await state();
      ok(kept && s.name === "Halb", "CC: bricht die Antwort mittendrin ab, kommt das Team beim nächsten Laden");
      s = await follow({ id: "abcdefg", app: "cc", name: "Nur Bank", team: { slots: {}, libero: pl(5903), bench: [pl(5601)] } }); }
    const m = s.tabs.length, stored = () => p.evaluate(() => localStorage.getItem("hfh-cc-sim-v1:profiles")), kept = await stored(); await trip(p);
    p.reply = { id: "abcdefg", app: "cc", name: "Kaputt", team: team(73, 5604) };
    await p.evaluate(() => { said.length = 0; sessionStorage.setItem("hfh:share:want", "abcdefg|" + Date.now()); dispatchEvent(new StorageEvent("storage", { key: "hfh:share:want", newValue: "x", storageArea: sessionStorage })); }); await took(); s = await state();
    ok(s.tabs.length === m && s.name === "Nur Bank" && s.court.length > 100 && await stored() === kept, "CC: lässt sich ein geteiltes Team nicht zeichnen, bleibt alles, wie es war");
    // Text einfügen (Speichern → Export / Import): ein Text ohne bekannte Karten lässt das offene Team stehen
    const paste = async o => { await p.evaluate(() => HFH.ccApi().setNav("io")); await p.fill("#iojson", JSON.stringify(o)); await p.click("#ioimport"); await p.waitForTimeout(200); return state(); };
    s = await paste({ name: "Nichts", team: { slots: { 1: pl(999999) } } }); ok(s.name === "Nur Bank" && s.team.libero.id === 5903, "CC: Text ohne bekannte Karten: das offene Team bleibt");
    await trip(p); s = await paste({ name: "Kaputt", team: team(73, 5604) }); ok(s.name === "Nur Bank" && s.team.libero.id === 5903 && await stored() === kept, "CC: dasselbe, wenn sich der Text nicht zeichnen lässt");
    s = await paste({ name: "Text Bank", team: { slots: {}, bench: [pl(5601)] } }); ok(s.name === "Text Bank" && s.team.bench[0].id === 5601, "CC: Text nur mit Bank wird übernommen");
    s = await paste({ name: "Text", team: { slots: { 1: pl(5203) } } }); ok(s.name === "Text" && s.team.slots[1].id === 5203 && (await p.innerText("#court .tt.on")).includes("Text"), "CC: Text mit Team wird übernommen, der Reiter zeigt gleich den neuen Namen");
    // dasselbe, wie es schon im Speicher liegen könnte: Teams, Kader und einzelne Potential-Teile, einmal mit Sonderzeichen, einmal lückenhaft
    const store = f => p.evaluate(([f, v]) => { const k = "hfh-cc-sim-v1:profiles", o = JSON.parse(localStorage.getItem(k)); (0, eval)(f)(o.mine, v); localStorage.setItem(k, JSON.stringify(o)); }, [String(f), RAW]);
    await store((m, v) => { m.teams[m.cur].team.slots[1].lv = v; for (const r of Object.values(m.roster)) r.lv = v; m.pots = { list: [{ uid: "t1", slot: "II", set: "Status EnH.", lv: 12, main: "Power", rolls: { Strength: v } }] }; m.presets = { 5902: [{ name: v, at: 1, p: { id: 5902, lv: v, R: 4, skill: { S1: 3, S2: 3, S3: 3, S4: 5 } } }] }; });
    await p.reload({ waitUntil: "load" }); await ready(); s = await state();
    const own = await p.evaluate(() => { const m = HFH.ccApi().S.profiles.mine, x = m.presets[5902][0]; return { piece: m.pots.list[0].rolls.Strength, lv: x.p.lv, name: x.name }; });
    ok(s.team.slots[1].lv === 80 && own.piece === PLAIN && own.lv === PLAIN, "CC: Gespeichertes ebenso: " + s.team.slots[1].lv + " · Teil " + own.piece);
    ok(own.name === RAW, "CC: selbst getippte Namen bleiben, wie sie sind: " + own.name);
    await store(m => { m.teams[m.cur].team = { slots: { 1: { id: 999999 } }, bench: {}, subs: [null], coach: { id: 1, pas: "x" } }; });
    await p.reload({ waitUntil: "load" }); await ready(); s = await state();
    ok(/\S/.test(s.court) && !s.team.slots[1], "CC: auch ein lückenhaftes Team aus dem Speicher lässt sich zeichnen"); clean(p, "CC");
  };
  const peak = async () => {
    const p = await page(), link = (name, t) => BASE + "/peak/?team=z" + zlib.deflateRawSync(Buffer.from(JSON.stringify({ name, side: "mine", team: t }))).toString("base64url");
    const state = () => p.evaluate(() => ({ nav: (document.querySelector("nav [aria-current=page]") || {}).innerText, lv: [...document.querySelectorAll("#view .pl .lv")].map(e => e.innerText), saved: JSON.parse(localStorage.getItem("peak.mine")) }));
    const seen = () => p.waitForFunction(() => document.querySelectorAll("#view .pl .lv").length >= 6, null, { timeout: 8e3 }).catch(() => {});
    await p.goto(link("Freunde Team", team(73)), { waitUntil: "load" }); await seen(); let s = await state();
    ok(s.nav === "Lineup" && s.saved.n === "Freunde Team (Link)", "Peak: der Link öffnet die Aufstellung (" + s.nav + ", " + s.saved.n + ")");
    ok(IDS.every((id, i) => s.saved.t.slots[i + 1].id === id) && s.lv.some(x => x.startsWith("Lv 73")), "Peak: Karten und Level stimmen: " + s.lv.join(", "));
    await p.goto(link('A <b>"B"</b>', team(RAW)), { waitUntil: "load" }); await seen(); s = await state();
    ok(s.saved.n === "A bB/b (Link)" && s.saved.t.slots[1].lv === 80 && s.lv.length >= 6 && s.lv.every(x => /^Lv \d+ /.test(x)), "Peak: der Name ist schlichter Text, ein Level ohne Zahl wird 80: " + s.saved.n + " · " + s.lv.join(", "));
    await p.evaluate(v => { const o = JSON.parse(localStorage.getItem("peak.mine")); o.t.slots[1].lv = v; o.n = v; localStorage.setItem("peak.mine", JSON.stringify(o)); }, RAW);
    await p.reload({ waitUntil: "load" }); await seen(); s = await state();
    ok(s.lv.length >= 6 && s.lv.every(x => /^Lv \d+ /.test(x)) && !(await p.evaluate(() => document.querySelector("#view").innerHTML.includes('title="x"'))), "Peak: Gespeichertes ebenso: " + s.lv.join(", "));
    const T = team(80); T.slots[2] = ODD; T.slots[3] = NOCARD; T.bench = [NOCARD2, pl(5601)]; T.liberoFor = "constructor"; const four = () => p.waitForFunction(() => document.querySelectorAll("#view .pl .lv").length >= 4, null, { timeout: 8e3 }).catch(() => {});
    await p.goto(link("Seltsam", T), { waitUntil: "load" }); await four(); s = await state(); ok(s.saved.n === "Seltsam (Link)" && s.lv.length >= 4, "Peak: seltsame Werte: der Rest des Teams ist da (" + s.lv.length + " Karten)");
    await p.goto(BASE + "/peak/", { waitUntil: "load" }); await four(); s = await state(); ok(s.saved.n === "Seltsam (Link)" && s.lv.length >= 4, "Peak: auch beim nächsten Besuch");
    // Text einfügen: lässt sich das Team nicht zeichnen, bleibt alles, wie es war, und das Fenster sagt es
    const paste = async t => { await p.click("#ioBtn"); await p.fill("#ioText", JSON.stringify({ name: "Text", team: t })); await p.click("#ioLoad"); await p.waitForTimeout(200); return p.evaluate(() => (document.querySelector("#ioMsg") || {}).innerText || ""); };
    await trip(p); let msg = await paste(team(73, 5604)); s = await state(); ok(/nicht zu zeichnen/.test(msg) && s.saved.n === "Seltsam (Link)" && s.lv.length >= 4, "Peak: lässt sich ein Text nicht zeichnen, bleibt alles, wie es war: " + msg);
    await p.click("#ioX"); msg = await paste(team(73)); s = await state(); ok(!msg && /^Text \(/.test(s.saved.n) && s.lv.some(x => x.startsWith("Lv 73")), "Peak: Text mit Team wird übernommen: " + s.saved.n); clean(p, "Peak");
  };
  const wiki = async () => {
    const p = await page(); await p.goto(BASE + "/wiki/#team-builder", { waitUntil: "load" }); await p.waitForSelector("[data-codein]", { timeout: 30e3 });
    const load = async (n, lv) => {
      const code = "HFHT1:" + Buffer.from(JSON.stringify({ n, s: Object.fromEntries(IDS.map((id, i) => [i + 1, [id, i ? 80 : lv, 0, [3, 3, 3, 5], 0, 0]])), l: 0, b: {}, c: 0 })).toString("base64");
      await p.fill("[data-codein]", code); await p.click("[data-load]"); await p.waitForTimeout(500);
      return p.evaluate(() => { const k = Object.keys(localStorage).find(k => /teams$/.test(k) && /"slots"/.test(localStorage.getItem(k))), o = JSON.parse(localStorage.getItem(k)); return o.list[o.cur]; });
    };
    let t = await load("Freunde Team", 73);
    ok(t.name === "Freunde Team" && IDS.every((id, i) => t.slots[i + 1].id === id) && t.slots[1].lv === 73, "Wiki: Code geladen, Karten und Level stimmen (Level " + t.slots[1].lv + ")");
    t = await load('A <b>"B"</b>', RAW); ok(t.name === "A bB/b" && t.slots[1].lv === PLAIN, "Wiki: Name und Werte sind schlichter Text: " + t.name + " · " + t.slots[1].lv);
    await p.evaluate(v => { for (const k of Object.keys(localStorage)) if (/teams$/.test(k) && /"slots"/.test(localStorage.getItem(k))) { const o = JSON.parse(localStorage.getItem(k)); o.list[o.cur].slots[1].lv = v; localStorage.setItem(k, JSON.stringify(o)); } document.body.classList.add("adv"); }, RAW);
    await p.reload({ waitUntil: "load" }); await p.waitForSelector("[data-codein]", { timeout: 30e3 }); await p.evaluate(() => document.querySelector(".cc.full[data-slot='1']") && document.body.classList.add("adv"));
    const lv = await p.evaluate(() => { const e = document.querySelector("[data-tsel]"); e.dispatchEvent(new Event("change", { bubbles: true })); const c = document.querySelector('[data-cfg="1"]'); if (!c) return "kein Knopf"; c.click(); const i = document.querySelector('[data-k="lv"]'); return i ? i.getAttribute("value") : "kein Feld"; });
    ok(lv === PLAIN, "Wiki: Gespeichertes ebenso: " + lv); await p.keyboard.press("Escape");
    // seltsame Werte, im Code und im Speicher: diese Karten fehlen, der Rest ist da
    const say = () => p.evaluate(() => [document.querySelector("[data-msg]").innerText, document.querySelectorAll(".cc.full").length]), code = o => "HFHT1:" + Buffer.from(JSON.stringify(o)).toString("base64");
    const enter = async o => { await p.evaluate(c => { document.querySelector("[data-codein]").value = c; document.querySelector("[data-load]").click(); }, code(o)); await p.waitForTimeout(300); return say(); };
    let r = await enter({ n: "Seltsam", s: { 1: ["constructor", 80, 0, 0, 0, 0], 2: [5203, { toString: 1, valueOf: 2 }, 0, 0, 0, 0], 3: [5901, 80, 0, 0, ["toString", 5, 80], 0] }, l: 0, b: {}, c: 0 }); ok(r[1] === 2, "Wiki: seltsame Werte: der Rest des Teams ist da (" + r.join(", ") + ")");
    await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (/teams$/.test(k) && /"slots"/.test(localStorage.getItem(k))) { const o = JSON.parse(localStorage.getItem(k)); o.list[o.cur].slots[1] = { id: "constructor", lv: 80 }; o.list[o.cur].slots[4] = { id: 999999 }; localStorage.setItem(k, JSON.stringify(o)); } });
    await p.reload({ waitUntil: "load" }); await p.waitForSelector("[data-codein]", { timeout: 30e3, state: "attached" }); r = await say(); ok(r[1] === 2, "Wiki: Karten im Speicher, die es nicht gibt, fallen heraus (" + r[1] + " Karten)");
    const all = () => p.evaluate(() => { const k = Object.keys(localStorage).find(k => /teams$/.test(k) && /"slots"/.test(localStorage.getItem(k))); return localStorage.getItem(k); }), kept = await all(); await trip(p);
    r = await enter({ n: "Kaputt", s: { 1: [5604, 80, 0, 0, 0, 0] }, l: 0, b: {}, c: 0 }); ok(r[1] === 2 && await all() === kept, "Wiki: lässt sich ein Team nicht zeichnen, bleibt alles, wie es war: " + r.join(", ")); clean(p, "Wiki");
  };
  await Promise.all([cc(), peak(), wiki()]);
  await b.close(); server.close();
  console.log(bad ? bad + " Fehler" : "alles ok"); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
