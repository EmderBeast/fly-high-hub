/* „Worauf sparen?“ kennt die Aufstellungen aus dem Spiel auch noch, nachdem Peak den Mitschnitt übernommen hat (23.12.2026).
   node tools/me/aufstellungen-test.cjs [hub-root]   (braucht playwright, rund 10 s)
   Peak nimmt den Mitschnitt aus „hfh:konto:cap:peak“ und löscht ihn dort, weil er groß ist. Der Sparplan las die Aufstellungen aber nur dort: Danach
   rechnete er mit Meta-Teams und konnte Karten zum Tauschen vorschlagen, die im eigenen Team stehen. Das Konto hier ist erfunden. */
"use strict";
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, "..", ".."));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".webp": "image/webp", ".png": "image/png" };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html";
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": TYPES[path.extname(f).toLowerCase()] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
});
// Protobuf wie im Spiel: Zahl, Zahlenliste, Text oder Untereintrag
const varint = n => { const o = []; let v = BigInt(n); do { o.push(Number(v & 127n) | (v > 127n ? 128 : 0)); v >>= 7n; } while (v); return Buffer.from(o); };
const part = (n, b) => Buffer.concat([varint(n * 8 + 2), varint(b.length), b]), zahl = (n, v) => Buffer.concat([varint(n * 8), varint(v)]);
const liste = (n, l) => part(n, Buffer.concat(l.map(varint))), paket = (...l) => Buffer.concat([Buffer.from([0]), ...l]).toString("base64");
const PEAK = [5704, 5703, 5302, 5501, 5401, 5502, 1207], CC = [2701, 2704, 5302, 5501, 5402, 5303, 1207], inst = id => 900000 + id;
const karten = [...new Set([...PEAK, ...CC])].map(id => part(1, part(1, Buffer.concat([zahl(1, inst(id)), zahl(3, id), zahl(4, 80), zahl(6, 5), liste(8, [1, 2, 3, 4].map(s => id * 1000 + s * 100 + 5))]))));
const team = (n, ids) => part(1, Buffer.concat([zahl(1, n), liste(3, ids.map(inst))])), heisst = (n, s) => part(3, Buffer.concat([zahl(1, n), part(2, Buffer.from(s))])), modus = (m, n) => part(4, Buffer.concat([zahl(1, m), zahl(2, n)]));
const cap = { hfhcap: 1, src: "app", t: 1766480000000, msgs: { "0901": paket(...karten), "0B01": paket(team(1, PEAK), team(2, CC), heisst(1, "A"), heisst(2, "B"), modus(15, 1), modus(9, 2)) } };

(async () => {
  await new Promise(ok => server.listen(0, "127.0.0.1", ok)); const BASE = `http://127.0.0.1:${server.address().port}`;
  const b = await chromium.launch(), c = await b.newContext({ serviceWorkers: "block" }), p = await c.newPage(); let bad = 0;
  const ok = (gut, was, ist) => { if (!gut) bad++; console.log(`${gut ? "ok  " : "FEHLER "} ${was}${gut ? "" : ": " + JSON.stringify(ist)}`); };
  await c.addInitScript(() => {   // womit der Sparplan rechnet
    let v; Object.defineProperty(window, "HFHSave", { configurable: true, get: () => v, set(x) { const plan = x.plan; x.plan = (D, o) => { window.__o = { peak: o.peakF && o.peakF.court, cc: o.ccF && o.ccF.court, skill: o.sk.get(5704) }; return plan(D, o); }; v = x; } });
  });
  await p.goto(BASE + "/legal/"); await p.evaluate(([cap, own]) => { localStorage.setItem("hfh:konto:cap:peak", JSON.stringify(cap)); localStorage.setItem("hfh:own", JSON.stringify({ chars: own })); }, [cap, [...new Set([...PEAK, ...CC])]]);
  const sparen = async () => { await p.goto(BASE + "/me/index.html#save"); await p.waitForFunction(() => window.__o, null, { timeout: 10000 }).catch(() => {}); return p.evaluate(() => window.__o); };
  const soll = o => o && String(o.peak) === String(PEAK.slice(0, 6)) && String(o.cc) === String(CC.slice(0, 6)) && o.skill === 20;
  let o = await sparen(); ok(soll(o), "vor Peak: beide Aufstellungen und die Skill-Stufen sind da", o);
  await p.goto(BASE + "/peak/index.html"); await p.waitForFunction(() => !localStorage.getItem("hfh:konto:cap:peak"), null, { timeout: 20000 });
  await p.waitForFunction(() => /5704/.test(localStorage.getItem("hfh-peak-v1:inv") || JSON.stringify(Object.values(localStorage))), null, { timeout: 10000 }).catch(() => {});
  await p.waitForTimeout(700);
  o = await sparen(); ok(soll(o), "nachdem Peak das Konto übernommen hat: immer noch", o);
  await b.close(); server.close();
  console.log(bad ? bad + " Fehler" : "alles ok"); process.exit(bad ? 1 : 0);
})().catch(e => { console.error("FEHLER", e); process.exit(1); });
