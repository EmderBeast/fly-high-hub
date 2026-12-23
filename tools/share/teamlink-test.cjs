/* Teams von anderen im echten Browser (23.12.2026). node tools/share/teamlink-test.cjs [hub-root]   (braucht playwright, rund 20 s)
   Geprüft werden die drei Wege, auf denen ein fremdes Team in den Hub kommt:
   - CC-Simulator: Kurzlink /t/<id> (cc/sharetake.js), hier mit einer nachgestellten Antwort von /api/share/<id>
   - Peak: Link /peak/?team=<code> und Text einfügen (peak/index.html, fromCC)
   - Wiki, Team Builder: Code HFHT1:… laden (wiki/lib/builder.js, decodeTeam)
   Jedes Mal: das Team liegt offen da, Karten und Werte stimmen, eigene Teams bleiben, und Texte kommen als schlichter Text an, auch mit
   Sonderzeichen darin. Das gilt auch für alles, was schon im Speicher des Browsers liegt. Unvollständige Teams stören die Seite nicht. */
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

(async () => {
  await new Promise(done => server.listen(0, "127.0.0.1", done)); const BASE = `http://127.0.0.1:${server.address().port}`;
  const b = await chromium.launch(), page = async () => {
    const c = await b.newContext({ locale: "en-US", serviceWorkers: "block", viewport: { width: 1366, height: 900 } }), p = await c.newPage(); p.errs = []; p.on("pageerror", e => p.errs.push(e.message));
    p.reply = null;   // was /api/share/<id> gerade antwortet
    await c.route("**/api/**", r => new URL(r.request().url()).pathname.startsWith("/api/share/") && p.reply ? r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(p.reply) }) : r.fulfill({ status: 404, contentType: "application/json", body: '{"error":"not_found"}' }));
    return p;
  };
  const clean = (p, w) => ok(!p.errs.length, w + ": keine Fehler auf der Seite" + (p.errs.length ? ": " + p.errs.slice(0, 3).join(" · ") : ""));

  const cc = async () => {
    const p = await page(), ready = () => p.waitForFunction(() => window.HFH && HFH.ccApi && HFH.ccApi() && HFH.ccApi().S && window.HFHCom, null, { timeout: 60e3 });
    const state = () => p.evaluate(() => { const { S } = HFH.ccApi(); return { cur: S.cur, name: S.teamName, team: S.team, tabs: S.teams.map(t => t.name), court: document.querySelector("#court").innerText }; });
    const follow = async answer => {
      p.reply = answer; await p.evaluate(() => localStorage.setItem("hfh:share:want", "abcdefg|" + Date.now()));
      await p.reload({ waitUntil: "load" }); await ready();
      await p.waitForFunction(() => !localStorage.getItem("hfh:share:want"), null, { timeout: 20e3 }); await p.waitForTimeout(900);
      return state();
    };
    await p.goto(BASE + "/cc/", { waitUntil: "load" }); await ready();
    const before = await state();
    let s = await follow({ id: "abcdefg", app: "cc", name: "Freunde Team", team: team(73) });
    ok(s.name === "Freunde Team" && s.tabs.length === before.tabs.length + 1 && s.tabs[s.cur] === "Freunde Team", "CC: Team liegt als neuer Tab offen: " + s.tabs.join(" | "));
    ok(IDS.every((id, i) => s.team.slots[i + 1].id === id) && s.team.slots[1].lv === 73, "CC: Karten und Level stimmen (Level " + s.team.slots[1].lv + ")");
    ok(before.tabs.every((n, i) => s.tabs[i] === n), "CC: die eigenen Tabs sind unverändert");
    const n = s.tabs.length;   // jetzt eine andere Karte auf Position 1: für eine schon bekannte gelten die Werte aus dem eigenen Kader
    s = await follow({ id: "abcdefg", app: "cc", name: 'A <b>"B"</b> & C', team: team(RAW, 5604) });
    ok(s.tabs.length === n + 1 && s.name === "A bB/b & C" && s.team.slots[1].lv === PLAIN && s.court.includes(PLAIN), "CC: Name und Werte sind schlichter Text: " + s.name + " · " + s.team.slots[1].lv);
    s = await follow(null); ok(s.tabs.length === n + 1, "CC: ein Link, den es nicht gibt, ändert nichts");
    s = await follow({ id: "abcdefg", app: "cc", name: "Leer", team: { a: 1 } }); ok(s.tabs.length === n + 1, "CC: ein Link ohne Karten ändert nichts");
    // Lücken und Karten, die es nicht gibt: der Rest des Teams ist da, auch nach dem Neuladen
    s = await follow({ id: "abcdefg", app: "cc", name: "Lücken", team: { slots: { 1: pl(5902), 2: pl(999999), 3: "x" }, bench: [pl(999999), pl(5601)], subs: [null], opening: 5, coach: { id: 1, pas: "x" } } });
    ok(s.name === "Lücken" && s.team.slots[1].id === 5902 && !s.team.slots[2] && !s.team.slots[3] && !s.team.bench[0] && s.team.bench[1].id === 5601, "CC: unvollständiges Team: unbekannte Karten fehlen, der Rest ist da");
    ok(await p.locator("#court [data-kind=bench]").count() === 6, "CC: die Bank hat trotzdem ihre sechs Plätze");
    // Text einfügen (Speichern → Export / Import): ein Text ohne bekannte Karten lässt das offene Team stehen
    const paste = async o => { await p.evaluate(() => HFH.ccApi().setNav("io")); await p.fill("#iojson", JSON.stringify(o)); await p.click("#ioimport"); await p.waitForTimeout(200); return state(); };
    s = await paste({ name: "Nichts", team: { slots: { 1: pl(999999) } } }); ok(s.name === "Lücken" && s.team.slots[1].id === 5902, "CC: Text ohne bekannte Karten: das offene Team bleibt");
    s = await paste({ name: "Text", team: { slots: { 1: pl(5203) } } }); ok(s.name === "Text" && s.team.slots[1].id === 5203, "CC: Text mit Team wird übernommen");
    // dasselbe, wie es schon im Speicher liegen könnte: Teams, Kader und einzelne Potential-Teile, einmal mit Sonderzeichen, einmal lückenhaft
    const store = f => p.evaluate(([f, v]) => { const k = "hfh-cc-sim-v1:profiles", o = JSON.parse(localStorage.getItem(k)); (0, eval)(f)(o.mine, v); localStorage.setItem(k, JSON.stringify(o)); }, [String(f), RAW]);
    await store((m, v) => { m.teams[m.cur].team.slots[1].lv = v; for (const r of Object.values(m.roster)) r.lv = v; m.pots = { list: [{ uid: "t1", slot: "II", set: "Status EnH.", lv: 12, main: "Power", rolls: { Strength: v } }] }; m.presets = { 5902: [{ name: v, at: 1, p: { id: 5902, lv: v, R: 4, skill: { S1: 3, S2: 3, S3: 3, S4: 5 } } }] }; });
    await p.reload({ waitUntil: "load" }); await ready(); s = await state();
    const own = await p.evaluate(() => { const m = HFH.ccApi().S.profiles.mine, x = m.presets[5902][0]; return { piece: m.pots.list[0].rolls.Strength, lv: x.p.lv, name: x.name }; });
    ok(s.team.slots[1].lv === PLAIN && own.piece === PLAIN && own.lv === PLAIN, "CC: Gespeichertes ebenso: " + s.team.slots[1].lv + " · Teil " + own.piece);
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
    ok(s.saved.n === "A bB/b (Link)" && s.saved.t.slots[1].lv === PLAIN && s.lv.some(x => x.includes(PLAIN)), "Peak: Name und Werte sind schlichter Text: " + s.saved.n + " · " + s.lv.find(x => x.includes("80i")));
    await p.evaluate(v => { const o = JSON.parse(localStorage.getItem("peak.mine")); o.t.slots[1].lv = v; localStorage.setItem("peak.mine", JSON.stringify(o)); }, RAW);
    await p.reload({ waitUntil: "load" }); await seen(); s = await state();
    ok(s.lv.some(x => x.includes(PLAIN)), "Peak: Gespeichertes ebenso"); clean(p, "Peak");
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
    ok(lv === PLAIN, "Wiki: Gespeichertes ebenso: " + lv); clean(p, "Wiki");
  };
  await Promise.all([cc(), peak(), wiki()]);
  await b.close(); server.close();
  console.log(bad ? bad + " Fehler" : "alles ok"); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
