// CC-Sim 4.63.307 + Peak (17.12.2026): Komori (Winter Break) S2/S3 nehmen 1 Stapel von EINEM zufälligen Debuff (Regel
// koRandomType), Sakusa (Winter Break) zählt einen Stapel [Tranquil] einmal (Regel sakSdOnce). Prüft beide Seiten im Browser:
// Fassung, Regeln in der Liste, „Was ist neu“, und dass Sakusas [Self-Discipline] mit den Regeln langsamer kommt als ohne.
// Run: node tools/cc/komori-debuff-test.cjs [hub-root]   (braucht playwright)
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
// in the page: the lineup of the video (all on resonance 1), 30 matches with and without the rules
const pace = () => {
  const D = HFH.DATA || HFH.loadData(window.HFH_RAW), P = id => ({id, lv: 80, R: 1, skill: {S1: 1, S2: 1, S3: 1, S4: 2}});
  const team = {slots: {1: P(5604), 2: P(5702), 3: P(5305), 4: P(5701), 5: P(5304), 6: P(5601)}, libero: P(5605), bench: [], liberoFor: 'MB', setterSlot: 'auto', coach: {id: 6, lv: 3}};
  const run = cc => { const t = [], e = []; let m2 = 0;
    for (let i = 0; i < 30; i++) { const sim = new HFH.Sim(D, JSON.parse(JSON.stringify(team)), Object.assign({oppSpecialty: 'always'}, cc), 1000 + i * 7919, {}), sak = sim.byId[5604]; let a = null;
      sim.on('action', () => { if (a == null && sim.stacks(sak, 'sakSD') > 10) a = sim.time; }); sim.on('debuffLost', x => { if (x.m !== x.n) m2++; });
      sim.run(); t.push(a == null ? 999 : a); e.push(sim.stacks(sak, 'sakSD')); }
    t.sort((x, y) => x - y); return {t10: t[15], end: e.reduce((x, y) => x + y, 0) / 30, m2}; };
  return {fn: typeof HFH.Sim.prototype.removeRandomDebuff, now: run({}), old: run({koRandomType: false, sakSdOnce: false})};
};
(async () => {
  await new Promise(k => server.listen(0, '127.0.0.1', k)); const BASE = `http://127.0.0.1:${server.address().port}`;
  const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 1360, height: 900 }, locale: 'en-US' });
  for (const [name, url] of [['CC', '/cc/index.html'], ['Peak', '/peak/index.html']]) {
    const page = await c.newPage(), errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('dialog', d => d.dismiss());
    await page.goto(BASE + url); await page.waitForTimeout(3000);
    const r = await page.evaluate(pace);
    ok(r.fn === 'function', `${name}: the engine has removeRandomDebuff`);
    ok(r.now.t10 > r.old.t10 * 1.4 && r.now.end < r.old.end, `${name}: [Self-Discipline] over 10 after ${r.now.t10.toFixed(0)} s (rules off: ${r.old.t10.toFixed(0)} s), at the end ${r.now.end.toFixed(1)} (off: ${r.old.end.toFixed(1)})`);
    ok(r.now.m2 > 0, `${name}: a [Tranquil] stack is counted once (${r.now.m2} events)`);
    if (name === 'CC') {
      ok(await page.evaluate(() => HFH.VERSION.localeCompare('4.63.307', undefined, {numeric: true}) >= 0 && HFH.CALIB >= 38), 'CC: version 4.63.307 or newer, CALIB 38 or newer');
      ok(await page.evaluate(() => { const d = HFH.defaultCC(); return d.koRandomType === true && d.sakSdOnce === true && HFH.migrateCC({calib: 37}).koRandomType === true; }), 'CC: both rules are on, also for saved rules');
      const log = await page.evaluate(async () => { await HFH.lazy('CHANGELOG'); const e = HFH.changelog('de').find(x => x.v === '4.63.307'); return e.v + ' ' + e.items[0].slice(0, 60); });
      ok(/^4\.63\.307 Motoya Komori/.test(log), 'CC: "Was ist neu" has the entry: ' + log);
    }
    ok(!errs.length, `${name}: no script errors` + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
    await page.close();
  }
  await b.close(); server.close(); console.log(fails ? fails + ' failed' : 'all ok'); process.exitCode = fails ? 1 : 0;
})();
