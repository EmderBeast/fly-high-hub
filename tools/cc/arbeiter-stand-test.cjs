// CC-Sim, Rechnen im Hintergrund (24.12.2026): Die Rechen-Worker haben keinen Release-Plan. Was die Seite daraus weiß (welche Karten es in Global gibt),
// müssen sie mitbekommen, sonst rechnet dasselbe Team auf der Seite und im Hintergrund verschieden, sobald eine neue Karte in Global erscheint.
// Der Test stellt die Seite auf Tage vor und nach dem Global-Start von Kita (Fireworks Festival, 5304, 06.01.2027) und führt den Startbefehl beider Wege
// (Team Coach und „Beste Potentials & Memories“) ohne Seite aus, wie ein Worker.
// Run: node tools/cc/arbeiter-stand-test.cjs [hub-root]   (braucht playwright)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
const worker = srcs => { const c = { console }; c.self = c; c.window = c; c.globalThis = c; c.HFH = {}; vm.createContext(c); srcs.forEach(s => vm.runInContext(s, c)); return c.HFH; };
(async () => {
  await new Promise(k => server.listen(0, '127.0.0.1', k)); const BASE = `http://127.0.0.1:${server.address().port}`, b = await chromium.launch();
  const tag = async (day, want) => {
    const c = await b.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' }), p = await c.newPage();
    // der erste Weg gibt den Motor nur beim Start eines Workers her: ein Platzhalter hebt den Befehl auf und sagt, dass er bereit ist
    await p.addInitScript(() => {
      Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 4 }); window.__init = [];
      window.Worker = class { postMessage(m) { if (m.t === 'init') { window.__init.push(m.src); setTimeout(() => this.onmessage && this.onmessage({ data: { t: 'ready' } }), 0); } } terminate() {} addEventListener() {} };
      try { const K = 'hfh-cc-sim-v1:'; localStorage.setItem(K + 'tutOff', 'true'); localStorage.setItem(K + 'runs100', 'true'); localStorage.setItem(K + 'runs', '10'); } catch (e) {}
    });
    await p.goto(`${BASE}/cc/index.html?gldate=${day}#lineup`, { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => window.HFH && HFH.ccApi && HFH.ccApi().S && window.HFHTeamGear, null, { timeout: 60000 });
    await p.evaluate(() => { const A = HFH.ccApi(); A.switchProfile('best'); A.switchTeam(4); A.runSim(); }); await p.waitForSelector('#skv', { state: 'attached', timeout: 60000 });
    await p.evaluate(() => document.querySelector('#skv').scrollIntoView()); await p.waitForFunction(() => window.__init.length > 0, null, { timeout: 60000 });
    const x = await p.evaluate(async () => ({ page: [HFH.isGlobal(5304), HFH.isGlobal(5305), HFH.isGlobal(2301), HFH.GLOBAL_LAST], pool: [window.__init[0]], gear: (await HFHTeamGear.makeEnv()).worker().srcs }));
    ok(x.page[0] === want, `${day}: Kita (Fireworks Festival) ${want ? 'ist' : 'ist noch nicht'} in Global (Seite)`);
    for (const [k, was] of [['pool', 'Team Coach'], ['gear', 'Beste Potentials & Memories']]) { const H = worker(x[k]), got = [H.isGlobal(5304), H.isGlobal(5305), H.isGlobal(2301), H.GLOBAL_LAST]; ok(JSON.stringify(got) === JSON.stringify(x.page), `${day}: „${was}“ weiß im Hintergrund dasselbe wie die Seite (${got.join(', ')})`); }
    if (!want) {   // eine ältere Seite aus dem Zwischenspeicher kennt HFH.workerState noch nicht: Das neue Skript darf daran nicht scheitern
      const n = await p.evaluate(async () => { delete HFH.workerState; try { return (await HFHTeamGear.makeEnv()).worker().srcs.length; } catch (e) { return String(e); } });
      ok(n === 2, `„Beste Potentials & Memories“ rechnet auch in einer älteren Seite aus dem Zwischenspeicher (${n})`);
    }
    await c.close();
  };
  await tag('2026-12-24', false); await tag('2027-01-10', true);
  // dieselbe Prüfung für eine Karte ohne SP, die später nach Global kommt: Die Liste geht mit
  const H = worker([fs.readFileSync(path.join(ROOT, 'sim/core/src/data_index.js'), 'utf8')]); ok(JSON.stringify(H.glMissingAt(Date.parse('2027-06-02'), { gl: [{ s: '2027-06-01T06:00', c: [2301] }] })) === '{}', 'mit einem Global-Banner steht Nakashima nicht mehr auf der Liste der fehlenden Karten');
  await b.close(); server.close(); console.log(fail ? fail + ' Fehler' : 'alles in Ordnung'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
