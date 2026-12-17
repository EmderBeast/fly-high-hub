// CC-Sim 4.63.308 + Peak (17.12.2026): Aone (Blazing Beach) S3 gibt allen Gegnern zu Beginn JEDES Ballwechsels 1 Stapel
// [Lock Down] (Spieltabelle 52033211, Regel aoS3Round), R2 bei Gegnerpunkt an alle Gegner. Echte Matches (63 mit Aone auf dem
// Feld): 1,77 [Resilient Block] je Ballwechsel ohne Gegnerpunkt. Prüft beide Seiten im Browser: Fassung, Regel, „Was ist neu“,
// und dass Aone mit der Regel mehr [Resilient Block] je Ballwechsel sammelt als ohne.
// 4.63.309 (18.12.2026): Regel aoS3Exch, nur CC: ein CC-Ballwechsel hat im Spiel ~5 Ball-Runden, Aone hat nach dem ersten ~18
// [Resilient Block]. Peak bleibt ohne (jeder Punkt ist dort ein eigener Ballwechsel).
// Run: node tools/cc/aone-bb-test.cjs [hub-root]   (braucht playwright)
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
// in the page: a Jazz team with Aone (Blazing Beach) on the court, 30 matches with and without the rule
const pace = () => {
  const D = HFH.DATA || HFH.loadData(window.HFH_RAW), P = id => ({id, lv: 80, R: 4, skill: {S1: 3, S2: 3, S3: 3, S4: 5}});
  const team = {slots: {1: P(5902), 2: P(5203), 3: P(5901), 4: P(5802), 5: P(5701), 6: P(5801)}, libero: P(5903), bench: [P(5601)], liberoFor: 'MB', setterSlot: 'auto', coach: {id: 1, lv: 3}};
  const run = cc => { let rb = 0, ral = 0, rb1 = 0;
    for (let i = 0; i < 30; i++) { const sim = new HFH.Sim(D, JSON.parse(JSON.stringify(team)), cc, 9100 + i, {}), ao = sim.byId[5203]; let got = false;
      sim.on('turnEnd', () => { if (!got) { got = true; rb1 += sim.stacks(ao, 'aoRB'); } });
      const r = sim.run(); ral += r.rallies || sim.rally || 0; rb += sim.stacks(ao, 'aoRB'); }
    return {per: rb / Math.max(1, ral), rb1: rb1 / 30}; };
  const on = run({}), off = run({aoS3Round: false, aoS3Exch: false}), round = run({aoS3Exch: false});
  return {on: round.per, off: off.per, rb1: on.rb1, rb1Round: round.rb1};
};
(async () => {
  await new Promise(k => server.listen(0, '127.0.0.1', k)); const BASE = `http://127.0.0.1:${server.address().port}`;
  const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 1360, height: 900 }, locale: 'en-US' });
  for (const [name, url] of [['CC', '/cc/index.html'], ['Peak', '/peak/index.html']]) {
    const page = await c.newPage(), errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('dialog', d => d.dismiss());
    await page.goto(BASE + url); await page.waitForTimeout(3000);
    const r = await page.evaluate(pace);
    ok(r.on > 1.3 && r.off < 1.1, `${name}: [Resilient Block] per rally ${r.on.toFixed(2)} with the rule (off: ${r.off.toFixed(2)}; game 1.77)`);
    if (name === 'CC') ok(r.rb1 > 13, `CC: ${r.rb1.toFixed(1)} [Resilient Block] after the first rally (rule aoS3Exch; game about 18; without: ${r.rb1Round.toFixed(1)})`);
    else ok(r.rb1 < 4, `Peak: rule aoS3Exch stays off (${r.rb1.toFixed(1)} after the first rally)`);
    if (name === 'CC') {
      ok(await page.evaluate(() => HFH.VERSION.localeCompare('4.63.308', undefined, {numeric: true}) >= 0 && HFH.CALIB >= 39), 'CC: version 4.63.308 or newer, CALIB 39 or newer');
      ok(await page.evaluate(() => HFH.defaultCC().aoS3Exch === true && HFH.migrateCC({calib: 39}).aoS3Exch === true), 'CC: rule aoS3Exch is on, also for saved rules');
      ok(await page.evaluate(() => HFH.defaultCC().aoS3Round === true && HFH.migrateCC({calib: 38}).aoS3Round === true), 'CC: rule aoS3Round is on, also for saved rules');
      const log = await page.evaluate(async () => { await HFH.lazy('CHANGELOG'); const e = HFH.changelog('de').find(x => x.v === '4.63.308'); return e.v + ' ' + e.items[0].slice(0, 60); });
      ok(/^4\.63\.308 Takanobu Aone/.test(log), 'CC: "Was ist neu" has the entry: ' + log);
    }
    ok(!errs.length, `${name}: no script errors` + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
    await page.close();
  }
  await b.close(); server.close(); console.log(fails ? fails + ' failed' : 'all ok'); process.exitCode = fails ? 1 : 0;
})();
