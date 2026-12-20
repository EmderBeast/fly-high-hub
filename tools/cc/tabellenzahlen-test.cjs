// CC-Sim 4.63.310 + Peak (20.12.2026): Zahlen wie in der Spieltabelle, mit Mitschnitten geprüft. Acht Regeln, jede einzeln abschaltbar.
// Prüft beide Seiten im Browser: Regeln an, Memory 212704 stapelt, Hinata (Jazz) höchstens 20 % beim Spike, „Was ist neu“.
// Run: node tools/cc/tabellenzahlen-test.cjs [hub-root]   (braucht playwright)
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const KEYS = ['m2704Stack', 'm2704Tech', 'hoS3Nc', 'hjR2Table', 'hjS1Nc', 'njS1Max', 'saS1Nc', 'oiS2Nc'];
const look = () => { const D = HFH.DATA || HFH.loadData(window.HFH_RAW), P = id => ({id, lv: 80, R: 4, skill: {S1: 3, S2: 3, S3: 3, S4: 5}});
  const team = {slots: {1: P(5902), 2: P(5203), 3: P(5901), 4: P(5802), 5: P(5701), 6: P(5801)}, libero: P(5903), bench: [P(5601)], liberoFor: 'MB', setterSlot: 'auto', coach: {id: 1, lv: 3}};
  for (const p of Object.values(team.slots)) if (D.charById[p.id].pos === 'WS') p.memory = {id: 212704, lv: 5};
  const run = off => { const s = new HFH.Sim(D, JSON.parse(JSON.stringify(team)), off, 77, {}), w = s.players.find(p => p.memory && p.memory.id === 212704 || p.cfg && p.cfg.memory && p.cfg.memory.id === 212704) || s.byId[5701], h = s.byId[5901], n = s.byId[5903];
    w.stamina = 1; s.heal(w, 60, 't'); const st = Math.max(0, ...w.buffs.filter(b => b.stat === 'Power' && (b.timers || b.exp)).map(b => b.stacks || 1));
    for (let i = 0; i < 10; i++) s.emit('skill', {type: 'set', actor: h, extra: {}, bonus: []}); const before = s.stacks(h, 'hjR2t'); s.emit('preAction', {actor: h, type: 'spike', sub: 'quick', bonus: [], extra: {}});
    const at = h.buffs.filter(b => b.key.startsWith('hjR2') && b.stat === 'AtkTech').reduce((t, b) => t + b.val * (b.stacks || 1), 0);
    for (let i = 0; i < 6; i++) s.emit('action', {type: 'receive', actor: n, bonus: [], extra: {}}); return [st, before, at, s.stacks(n, 'njSF')].join(); };
  return [run({}), run({m2704Stack: false, hjR2Table: false, njS1Max: false})]; };
(async () => {
  await new Promise(k => server.listen(0, '127.0.0.1', k)); const BASE = `http://127.0.0.1:${server.address().port}`;
  const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 1360, height: 900 }, locale: 'en-US' });
  for (const [name, url] of [['CC', '/cc/index.html'], ['Peak', '/peak/index.html']]) {
    const page = await c.newPage(), errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('dialog', d => d.dismiss());
    await page.goto(BASE + url); await page.waitForTimeout(3000);
    const r = await page.evaluate(look);
    ok(r[0] === '10,8,20,3', `${name}: memory 10 stacks after 60 stamina, Hinata 8 stacks and 20 % at the spike, 3 [Steadfast]: ${r[0]}`);
    ok(r[1] === '1,4,20,6', `${name}: rules off = the old numbers: ${r[1]}`);
    if (name === 'CC') {
      ok(await page.evaluate(K => { const m = HFH.migrateCC({calib: 39, hoS3Nc: false}); return K.every(k => HFH.defaultCC()[k] === true) && m.oiS2Nc === true && m.hoS3Nc === false; }, KEYS), 'CC: all eight rules on, also for saved rules; one switched off stays off');
      const log = await page.evaluate(async () => { await HFH.lazy('CHANGELOG'); const e = HFH.changelog('de').find(x => x.v === '4.63.310'); return e.v + ' ' + e.items[0].slice(0, 40); });
      ok(/^4\.63\.310 Die Spieltabelle/.test(log), 'CC: "Was ist neu" has the entry: ' + log);
    }
    ok(!errs.length, `${name}: no script errors` + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
    await page.close();
  }
  await b.close(); server.close(); console.log(fails ? fails + ' failed' : 'all ok'); process.exitCode = fails ? 1 : 0;
})();
