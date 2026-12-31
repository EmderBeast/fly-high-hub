// 20.12.2026 (Emder: "beste Memory mit Erklärung warum … und andere Memories, die ebenfalls gut sind, falls man sie schon hat"):
// CC memory test for every card. Runs cc/index.html in headless Chromium (Playwright), loads ccmem-page.js and lets 4 pages work
// in parallel. Setup per card = the one of the CC potential guide (pot/data.js: own best team, cards flagged "few" in the fixed
// test role). Every memory of the card's position (not R; Global cards only Global memories) at Tier 5 and Tier 1, plus no memory.
// Two rounds: all variants with N1 seeds per context, then the best ones (and the card's current memory) again with N2 seeds.
// Value = mean over the contexts of score / score with the memory of the stored team; differences are paired per seed.
// usage: node tools/pot/mem/ccmem.cjs [out.json] [N1] [N2] [pages]   (ONLY=5303,5701 for single cards; resumes an existing out.json)
const fs = require('fs'), path = require('path'), http = require('http');
const {chromium} = require('playwright');
const ROOT = path.join(__dirname, '..', '..', '..');
const OUT = process.argv[2] || path.join(__dirname, 'cc-mem.json'), N1 = +(process.argv[3] || 12), N2 = +(process.argv[4] || 50), PAGES = +(process.argv[5] || 4);
const ONLY = process.env.ONLY ? process.env.ONLY.split(',').map(Number) : null;
const TOP = 6;   // round 2: best TOP of each tier
const POTP = JSON.parse(fs.readFileSync(path.join(ROOT, 'pot', 'data.js'), 'utf8').replace(/^[\s\S]*?window\.POTP = /, '').replace(/;\s*$/, ''));
const SPECTR = JSON.parse(fs.readFileSync(path.join(__dirname, 'spectr.json'), 'utf8')).team;
const GROUPS2 = Object.assign({}, POTP.groups);
const rep2 = (bonus, not) => (GROUPS2[bonus] || []).find(s => s !== not);
const ROLLS = {power: {Strength: 10, PowerPct: 8, PowerFlat: 6, AtkTech: 6, Awareness: 6}, quick: {Strength: 10, QuickPct: 8, QuickFlat: 6, AtkTech: 6, Awareness: 6},
  block: {Spirit: 8, BlockPct: 8, BlockFlat: 6, DefTech: 6, Reflex: 6}, receive: {Spirit: 8, ReceivePct: 8, ReceiveFlat: 6, DefTech: 6, Reflex: 6},
  set: {Strength: 8, SetPct: 8, SetFlat: 6, AtkTech: 6, Awareness: 6}, dump: {Strength: 8, SetPct: 8, SetFlat: 6, AtkTech: 6, Awareness: 6}, serve: {Strength: 8, ServePct: 8, ServeFlat: 6, AtkTech: 6, Awareness: 6}};
// the guide's R4 build of the card as simulator potentials (for the fixed test role)
function potOf(c) {
  const b = c.b.r4; if (!b) return null;
  const rolls = Object.assign({}, ROLLS[c.r] || ROLLS.power); const top = (b.subs || []).slice().sort((x, y) => y[1] - x[1])[0]; if (top && top[1] > 0) rolls[top[0]] = (rolls[top[0]] || 0) + 6;
  return {set4: b.s4, set2: rep2(b.two, b.s4) || b.two, I: b.I, II: b.II, IV: b.IV, VI: b.VI, lvl: 12, rolls};
}
const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp'};
const serve = () => new Promise(k => { const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, {'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream'}); fs.createReadStream(f).pipe(r); });
  s.listen(0, '127.0.0.1', () => k('http://127.0.0.1:' + s.address().port)); });
// paired statistics: value of every variant relative to the reference vector (per context mean ratio), and SE of the difference to the best
function stats(sc, base) {
  // sc[v][ctx][seed]; base[ctx] = mean score of the reference variant in that context
  const nC = base.length, nS = sc[0][0].length;
  const rel = sc.map(v => { const per = []; for (let s = 0; s < nS; s++) { let t = 0; for (let c = 0; c < nC; c++) t += v[c][s] / base[c]; per.push(100 * t / nC); } return per; });
  const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
  const m = rel.map(mean);
  return {m, rel, se: (i, j) => { const d = rel[i].map((x, s) => x - rel[j][s]), md = mean(d); return Math.sqrt(d.reduce((a, x) => a + (x - md) ** 2, 0) / Math.max(1, d.length - 1) / d.length); }};
}
const key = v => v ? v.id + ':' + v.lv : 'none';
(async () => {
  const base = await serve(), b = await chromium.launch();
  const out = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
  const cards = POTP.chars.filter(c => ONLY ? ONLY.includes(c.id) : !out[c.id]);
  let next = 0, done = 0; const t0 = Date.now();
  async function worker(w) {
    const page = await b.newPage(); page.on('pageerror', e => console.error('pageerror', w, e.message)); page.on('dialog', d => d.dismiss());
    await page.goto(base + '/cc/index.html'); await page.waitForFunction(() => window.HFH && HFH.Sim && HFH.ccApi, null, {timeout: 60000});
    await page.evaluate(() => HFH.part && HFH.part('X_TIER') ? HFH.lazy('X_TIER') : 0); await page.waitForFunction(() => HFH.PTEAM); // lädt die Seite sonst erst mit den Tierlisten
    await page.addScriptTag({path: path.join(__dirname, 'ccmem-page.js')});
    const info0 = await page.evaluate(s => MEMT.init(s), SPECTR); if (w === 0) console.log('CC', JSON.stringify(info0));
    while (next < cards.length) {
      const c = cards[next++], t1 = Date.now();
      try {
        const few = (c.x || []).includes('few');
        const r = await page.evaluate(async ({id, few, role, pot, N1, N2, TOP}) => {
          const info = MEMT.contexts(id, few, role, pot), cur = MEMT.cur(info, id), pool = MEMT.pool(id, info.reg);
          const vars = [null]; for (const m of pool) for (const lv of [5, 1]) vars.push({id: m, lv});
          if (cur && !vars.some(v => v && v.id === cur.id && v.lv === cur.lv)) vars.push(cur);
          return {kind: info.kind, reg: info.reg, specs: info.ctx.map(x => x.spec), cur, vars, worn: MEMT.wornBy(info, id), s1: MEMT.play(id, info, vars, N1)};
        }, {id: c.id, few, role: c.r, pot: potOf(c), N1, N2, TOP});
        // reference = the memory of the stored team (or none)
        const ref = r.vars.findIndex(v => key(v) === key(r.cur)), refI = ref < 0 ? 0 : ref;
        const baseM = r.s1[refI].map(ctx => ctx.reduce((x, y) => x + y, 0) / ctx.length);
        const st1 = stats(r.s1, baseM);
        // round 2: best TOP per tier + none + current + the T1/T5 partner of every chosen memory
        const pick = new Set(['none', key(r.cur)]);
        for (const lv of [5, 1]) r.vars.map((v, i) => ({v, i})).filter(x => x.v && x.v.lv === lv).sort((p, q) => st1.m[q.i] - st1.m[p.i]).slice(0, TOP).forEach(x => { pick.add(x.v.id + ':5'); pick.add(x.v.id + ':1'); });
        const vars2 = r.vars.filter(v => pick.has(key(v)));
        const s2 = await page.evaluate(async ({id, few, role, pot, vars, N2}) => { const info = MEMT.contexts(id, few, role, pot); return MEMT.play(id, info, vars, N2); }, {id: c.id, few, role: c.r, pot: potOf(c), vars: vars2, N2}), eng = await page.evaluate(() => HFH.VERSION);
        const ref2 = Math.max(0, vars2.findIndex(v => key(v) === key(r.cur)));
        const baseM2 = s2[ref2].map(ctx => ctx.reduce((x, y) => x + y, 0) / ctx.length);
        const st2 = stats(s2, baseM2);
        const r1 = v => Math.round(v * 100) / 100;
        const best = lv => vars2.map((v, i) => ({v, i})).filter(x => x.v && x.v.lv === lv).sort((p, q) => st2.m[q.i] - st2.m[p.i]);
        const tier = lv => { const L = best(lv); if (!L.length) return []; const top = L[0].i; return L.map(x => [x.v.id, r1(st2.m[x.i] - st2.m[top]), r1(x.i === top ? 0 : st2.se(x.i, top))]); };
        const noneI = vars2.findIndex(v => !v), b5 = best(5)[0], b1 = best(1)[0];
        out[c.id] = {id: c.id, n: c.n, v: c.v, kind: r.kind, eng, reg: r.reg, specs: r.specs, cur: r.cur, N: [N1, N2], t5: tier(5), t1: tier(1),
          none5: b5 ? [r1(st2.m[noneI] - st2.m[b5.i]), r1(st2.se(noneI, b5.i))] : null, none1: b1 ? [r1(st2.m[noneI] - st2.m[b1.i]), r1(st2.se(noneI, b1.i))] : null,
          worn: r.worn, r1: r.vars.filter(Boolean).map((v, i) => [v.id, v.lv, r1(st1.m[i + 1] - Math.max(...st1.m))])};
      } catch (e) { out[c.id] = {id: c.id, n: c.n, error: String(e.message || e).slice(0, 300)}; }
      fs.writeFileSync(OUT, JSON.stringify(out)); done++;
      const o = out[c.id];
      console.log(`${done}/${cards.length} ${c.id} ${c.n} ${o.kind || o.error} T5 ${o.t5 ? o.t5.slice(0, 3).map(x => x[0] + ' ' + x[1]).join(', ') : ''} | none ${o.none5 ? o.none5[0] : ''} (${((Date.now() - t1) / 1000).toFixed(0)} s, total ${((Date.now() - t0) / 60000).toFixed(1)} min)`);
    }
    await page.close();
  }
  await Promise.all(Array.from({length: PAGES}, (_, w) => worker(w)));
  await b.close(); console.log('done', done); process.exit(0);
})();
