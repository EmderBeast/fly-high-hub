// "Best potentials & memories for this team" in the real pages (22.12.2026). Run: node tools/hub/teamfit-page-test.cjs [hub-root]
// Needs playwright. Opens the CC simulator (Potential-Rechner) and the Peak page (tab Aufstellung) in headless Chromium, gives
// each a made-up team (a meta team whose potentials are rotated between the players) and a made-up inventory holding those
// pieces, and lets the box calculate with a tiny number of matches. It checks the plumbing, not the findings (those need
// thousands of matches; the search itself is tested with a known truth in teamfit-test.cjs): the box mounts, the page's own
// engine runs on workers, a result with all three bars appears, no piece is handed out twice, the team stays untouched,
// "apply" and "undo" work in Peak, nothing is wider than a phone screen, and the card pages link to both calculators.
const {chromium} = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('node:assert/strict');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml'};
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, {'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream'}); fs.createReadStream(f).pipe(r);
});
const TINY = {nA: 12, nB: 6, K: 1, race: [4, 8, 12], sens: 6, conf: 10, fin: 16};
(async () => {
  await new Promise(ok => server.listen(0, '127.0.0.1', ok)); const BASE = `http://127.0.0.1:${server.address().port}`;
  const b = await chromium.launch();
  const open = async (url, vp) => { const p = await b.newPage({serviceWorkers: 'block', viewport: vp}); p.errs = [];
    p.on('pageerror', e => p.errs.push(String(e.message || e))); await p.goto(BASE + url); return p; };
  const run = async (p, box, side) => {
    await box.locator('[data-tf="go"]').waitFor({timeout: 30000});
    await p.evaluate(t => { HFHTeamFit.EFFORT.cc.quick = t; HFHTeamFit.EFFORT.peak.quick = t; }, TINY);
    if (side) await box.locator(`[data-tf="side"][data-v="${side}"]`).click();
    await box.locator('[data-tf="effort"][data-v="quick"]').click();
    await box.locator('[data-tf="go"]').click();
    await box.locator('.tf-sum').waitFor({timeout: 240000});
    assert.equal(await box.locator('.tf-bars > *').count() >= 3, true, 'three bars: general, best, inventory');
    assert.ok(await box.locator('details.tf-card').count() >= 1);
    const w = await box.evaluate(el => [el.clientWidth, el.scrollWidth, document.documentElement.clientWidth, document.documentElement.scrollWidth]);
    assert.ok(w[1] <= w[0] + 1 && w[3] <= w[2] + 1, 'wider than the screen: ' + w);
  };
  const check = R => { assert.ok(R.matches > 100 && R.workers >= 1 && !R.errors, JSON.stringify([R.matches, R.workers, R.errors]));
    assert.ok(R.inv && Number.isFinite(R.inv.d) && Number.isFinite(R.ideal.d) && Number.isFinite(R.guide.d));
    const all = R.players.flatMap(P => P.inv.pieces.map(x => x.uid)); assert.equal(new Set(all).size, all.length, 'a piece was handed out twice');
    const ms = R.players.map(P => P.ideal.memory && P.ideal.memory.id).filter(Boolean); assert.equal(new Set(ms).size, ms.length, 'a memory twice'); };

  // ---- CC simulator, phone width
  let p = await open('/cc/', {width: 390, height: 844}); await p.waitForFunction(() => window.HFH && HFH.ccApi, null, {timeout: 60000});
  await p.evaluate(() => { const A = HFH.ccApi(), D = A.D(); A.switchProfile('best'); const t = JSON.parse(JSON.stringify(A.S.teams[4].team)); A.switchProfile('mine');
    const ps = A.teamMembers(t), n = ps.length, orig = ps.map(q => ({id: q.id, pot: q.pot, mem: q.memory})), pieces = [], own = new Map(); let u = 0;
    ps.forEach((q, i) => { const from = orig[(i + 2) % n]; if (!from.pot) return; const sl = from.pot.slots ? JSON.parse(JSON.stringify(from.pot.slots)) : A.potSlotsFromPreset(from.pot);
      sl.forEach((x, k) => { if (x) pieces.push(Object.assign({}, x, {uid: 'u' + (++u), rolls: x.subs || x.rolls || {}, slot: HFH.POT_SLOTS[k], char: q.id})); }); });
    ps.forEach(q => { const mine = pieces.filter(x => x.char === q.id); q.pot = mine.length ? A.aiPotOf(mine) : null; if (q.memory) own.set(+q.memory.id, 3); });
    A.S.teams[A.S.cur].team = A.S.team = t; HFH.ccApi = () => Object.assign({}, A, {rcPieces: () => pieces, aiOwnMems: () => own, memCopies: () => 1}); A.setNav('rcalc'); window.__before = JSON.stringify(A.S.team); });
  await run(p, p.locator('#teamGear'));
  check(await p.evaluate(() => HFHTeamGear.controller().state.res));
  assert.equal(await p.evaluate(() => JSON.stringify(HFH.ccApi().S.team) === window.__before), true, 'CC: the team was changed');
  assert.deepEqual(p.errs, []); await p.close(); console.log('CC box OK');

  // ---- Peak page, defense side, with apply and undo
  p = await open('/peak/', {width: 390, height: 844}); await p.waitForFunction(() => window.HFH && HFH.peakGearApi && HFH.peakGearApi.INVM.potOf, null, {timeout: 60000});   // peak-inv.js kommt nach der ersten Zeichnung
  await p.evaluate(() => { const A = HFH.peakGearApi, S = A.S, rk = A.ranking(), t = JSON.parse(JSON.stringify(A.withCheer(A.META.def[rk.def[0].j].team)));
    const ps = [...Object.values(t.slots), t.libero, ...(t.bench || [])].filter(Boolean), n = ps.length, orig = ps.map(q => ({id: q.id, pot: q.pot})), pots = [], mems = {}; let u = 0;
    ps.forEach((q, i) => { const pot = orig[(i + 2) % n].pot; if (!pot || !pot.set4 || !pot.rolls) return; const ks = Object.keys(pot.rolls).sort((a, c) => pot.rolls[c] - pot.rolls[a]).slice(0, 4);
      HFH.POT_SLOTS.forEach((slot, k) => { const rolls = {}; ks.forEach((x, j) => { rolls[x] = j ? 1 : 5; }); const pc = {uid: 't' + (++u), slot, set: k < 2 ? (pot.set2 || pot.set4) : pot.set4, lv: 12, rolls, char: q.id};
        if (HFH.POT_MAIN[slot] && slot !== 'I') pc.main = pot[slot] || HFH.POT_MAIN[slot][0]; pots.push(pc); }); });
    ps.forEach(q => { const mine = pots.filter(x => x.char === q.id); q.pot = mine.length ? A.INVM.potOf(mine) : null; if (q.memory) mems[q.memory.id] = 3; });
    A.store.set('inv', {own: ps.map(q => q.id), mems, roster: {}, pots}); S.prof = 'acc'; S.mine = t; S.mineName = 'Test'; S.tab = 'match'; A.render(); });
  const box = p.locator('#tfHost'); await run(p, box, 'd');
  check(await p.evaluate(() => HFH.peakGear.controller().state.res));
  const mine = () => p.evaluate(() => JSON.stringify(HFH.peakGearApi.S.mine)), before = await mine();
  await p.locator('#tfHost [data-tf="ap-ideal"]').click(); assert.notEqual(await mine(), before, 'Peak: apply did nothing');
  await p.locator('#tfHost [data-tf="undo"]').click(); assert.equal(await mine(), before, 'Peak: undo did not restore the team');
  assert.deepEqual(p.errs, []); await p.close(); console.log('Peak box OK');

  // ---- the card pages point to both calculators
  for (const [hash, href] of [['#perfect', '/#cc/potential-calculator'], ['#perfect-peak', '/#peak/lineup']]) {
    p = await open('/pot/' + hash, {width: 1100, height: 900}); await p.locator(`#modeNote a[href="${href}"]`).waitFor({timeout: 30000});
    await p.locator('#list .card').first().locator('button, summary, [data-id]').first().click().catch(() => {});
    assert.deepEqual(p.errs, []); await p.close();
  }
  console.log('Card page links OK');
  await b.close(); server.close();
})().catch(e => { console.error(e); process.exit(1); });
