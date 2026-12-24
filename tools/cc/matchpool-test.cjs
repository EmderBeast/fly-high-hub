// CC-Sim, zwei Rechnungen gleichzeitig (23.12.2026): Nach jeder Simulation zählt die Seite im Hintergrund „Was jede Fähigkeit bringt“ mit
// denselben Rechen-Workern wie Team Coach und Coach-Vergleich. Startet währenddessen eine zweite Rechnung, darf keine die Ergebnisse der
// anderen bekommen, und beide müssen fertig werden.
// Run: node tools/cc/matchpool-test.cjs [hub-root]   (braucht playwright). Ohne private Daten: das fertige Team „Global · Receive“.
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
(async () => {
  await new Promise(k => server.listen(0, '127.0.0.1', k)); const BASE = `http://127.0.0.1:${server.address().port}`;
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: 'de-DE', serviceWorkers: 'block' });
  const p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e.message || e)));
  await p.addInitScript(() => {
    try { const K = 'hfh-cc-sim-v1:'; localStorage.setItem(K + 'tutOff', 'true'); localStorage.setItem('hfh:lang', 'de'); localStorage.setItem(K + 'runs100', 'true'); localStorage.setItem(K + 'runs', '10'); } catch (e) {}
    // at least two workers also on a small machine, and a count of the orders a worker has not answered yet
    Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 4 }); window.__open = 0;
    const W = window.Worker; window.Worker = class extends W {
      constructor(...a) { super(...a); this.n = 0; this.addEventListener('message', e => { if (e.data && e.data.t === 'done') this.n--; }); }
      postMessage(m, ...a) { if (m && m.t === 'run') window.__open = Math.max(window.__open, ++this.n); super.postMessage(m, ...a); }
    };
  });
  await p.goto(BASE + '/cc/index.html#lineup', { waitUntil: 'load' });
  await p.waitForFunction(() => window.HFH && HFH.ccApi && HFH.ccApi().S && document.getElementById('sbCoach'), null, { timeout: 60000 }); await p.waitForTimeout(500);
  await p.evaluate(() => { const A = HFH.ccApi(); A.switchProfile('best'); A.switchTeam(4); }); await p.waitForTimeout(500);
  // the skill list of this team starts after its simulation, once it comes into view
  await p.evaluate(() => HFH.ccApi().runSim()); await p.waitForSelector('#skv', { state: 'attached', timeout: 60000 });
  await p.evaluate(() => document.querySelector('#skv').scrollIntoView()); await p.waitForSelector('#skvBar', { state: 'attached', timeout: 60000 });
  const lab = () => p.evaluate(() => { const l = document.querySelector('#skvLab'); return l ? (l.textContent.match(/[\d.]+/) || ['0'])[0] : ''; });
  await p.waitForFunction(() => { const l = document.querySelector('#skvLab'); return l && +((l.textContent.match(/[\d.]+/) || ['0'])[0].replace(/\D/g, '')) > 0; }, null, { timeout: 60000 });
  const mid = await lab();
  // the second one: the coach's Positional Advantages, 100 matches each
  await p.click('#sbCoach'); await p.waitForSelector('#copaGo'); await p.click('#copaGo'); const both = await p.evaluate(() => !!document.querySelector('#copaBar') && !!document.querySelector('#skvBar'));
  await p.waitForFunction(() => !document.querySelector('#copaBar') && /Ø Score mit allen PAs/.test((document.querySelector('.copa') || {}).innerText || ''), null, { timeout: 180000 });
  const txt = await p.evaluate(() => document.querySelector('.copa .small').innerText);
  // the same 100 matches on the page itself
  const real = await p.evaluate(() => { const A = HFH.ccApi(), T = JSON.stringify(A.simTeam()), cc = JSON.stringify(A.S.cc), D = A.D(); let s = 0; for (let i = 0; i < 100; i++) s += new HFH.Sim(D, JSON.parse(T), JSON.parse(cc), 1000 + i * 7919, {}).run().score; return s / 100; });
  const got = parseFloat((txt.match(/PAs: ([\d.,]+)/) || ['', '0'])[1].replace(/\./g, '').replace(',', '.')), want = real / 1e6;
  ok(both, `beide rechnen gleichzeitig (die Liste der Fähigkeiten stand bei ${mid} Matches)`);
  ok(Math.abs(got - want) < 0.06, `Coach-Vergleich: „${txt}“ – dieselben 100 Matches direkt gerechnet: ${want.toFixed(2).replace('.', ',')} Mio.`);
  ok(await p.evaluate(() => window.__open) === 1, `ein Worker bekommt erst wieder etwas, wenn er geantwortet hat (höchstens ${await p.evaluate(() => window.__open)} offen)`);
  // the list goes on behind the comparison; without any progress for 30 seconds it hangs
  let done = false, at = '', t0 = Date.now();
  while (!done && Date.now() - t0 < 30000) {
    await p.waitForTimeout(1000); const l = await lab(); if (l !== at) { at = l; t0 = Date.now(); }
    done = await p.evaluate(() => /Fähigkeiten getestet/.test((document.querySelector('#skv') || {}).textContent || ''));
  }
  ok(done, `die Liste der Fähigkeiten wird danach fertig${done ? '' : ` (steht bei ${await lab()} Matches)`}`);
  ok(!errs.length, 'keine Seitenfehler' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); server.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
