// 08.12.2026 (the owner: "bei Tanaka, wie gut sie ist mit Debuffer und ohne Debuffer im Team"):
// memories whose extra needs a debuffed opponent, measured in the Global meta teams of the Peak page.
// For every Global top-6 attack team and top-6 defense, every player of the memory's position: the memory against the
// player's own memory, (1) with the team as it is ("mit Debuffern") and (2) with every debuff of that team switched off
// (its sim's oppDebuff does nothing, "ohne Debuffer"). Opponents: top 5 of the other side, PER matches each, seeds 1000+.
// Value: win rate of the team (attack: wins, defense: holds). -> memcond.json
const {Worker, isMainThread, parentPort} = require('worker_threads');
const clone = o => JSON.parse(JSON.stringify(o));
const MEMS = process.env.MEMS ? process.env.MEMS.split(',').map(Number) : [215004, 221111, 222710, 225302, 226101];
const ONLY = process.env.ONLY ? +process.env.ONLY : 0, NOMEM = !!process.env.NOMEM, OUT = process.env.OUT || 'memcond.json';
if (!isMainThread) {
  const {HFH, D, M, CHEER} = require('./harness9.js')();
  const od = HFH.Sim.prototype.oppDebuff;
  HFH.Sim.prototype.oppDebuff = function (...a) { if (this.team && this.team._noDebuff) return; return od.apply(this, a); };
  parentPort.on('message', j => {
    const wc = t => Object.assign({}, t, {cheer: CHEER}); const T = wc(j.team);
    const o = (j.side === 'a' ? j.opps.map(k => M.def[k].team) : j.opps.map(k => M.atk[k].team)).map(wc);
    let w = 0, n = 0;
    for (const t of o) { const r = j.side === 'a' ? HFH.pvpSeries(D, T, t, j.per, M.rules, 1000) : HFH.pvpSeries(D, t, T, j.per, M.rules, 1000); w += r.wins; n += r.n; }
    parentPort.postMessage({k: j.k, v: j.side === 'a' ? w / n : 1 - w / n, n});
  });
} else {
  const PER = +(process.argv[2] || 40), NW = +(process.env.WORKERS || 4);
  const {HFH, D, M} = require('./harness9.js')();
  const cell = {}; for (const r of M.res) cell[r[0] + ':' + r[1]] = r[2];
  const ok = c => !c.hist && c.global;
  const ai = M.atk.map((c, i) => i).filter(i => ok(M.atk[i])), dj = M.def.map((c, j) => j).filter(j => ok(M.def[j]));
  const A = ai.map(i => ({i, w: dj.reduce((s, j) => s + cell[i + ':' + j], 0) / dj.length})).sort((x, y) => y.w - x.w).map(x => x.i);
  const Dd = dj.map(j => ({j, w: 1 - ai.reduce((s, i) => s + cell[i + ':' + j], 0) / ai.length})).sort((x, y) => y.w - x.w).map(x => x.j);
  const ownMemId = id => { const c = D.charById[id], n = c.name.toUpperCase(), l = D.memories.filter(m => m.pos === c.pos && m.name.toUpperCase().includes(n)).sort((a, b) => b.id - a.id), m = l.find(m => m.name.toUpperCase().endsWith(': ' + n)) || l[0]; return m ? m.id : null; };   // 24.12.2026: the one named after exactly this card first; the newest with his name can belong to a version Global does not have
  const players = t => { const ins = new Set((t.subs || []).map(s => +s.in)); return [...Object.values(t.slots), ...(t.bench || []).filter(p => p && ins.has(p.id))].filter(Boolean); };
  const setMem = (t, id, m, off) => { const u = clone(t); for (const p of [...Object.values(u.slots), ...(u.bench || [])]) if (p && p.id === id) p.memory = m === 1 ? null : {id: m, lv: 5}; if (off) u._noDebuff = true; return u; };
  const jobs = [], meta = [];
  for (const [side, list, opps] of [['a', A.slice(0, 6), Dd.slice(0, 5)], ['d', Dd.slice(0, 6), A.slice(0, 5)]]) list.forEach((ti, rank) => {
    const c = (side === 'a' ? M.atk : M.def)[ti];
    for (const p of players(c.team)) { if (ONLY && p.id !== ONLY) continue; const pos = D.charById[p.id].pos, own = NOMEM ? 1 : ownMemId(p.id);
      for (const m of MEMS) { if (D.memById[m].pos !== pos || m === own) continue;
        for (const [mem, off] of [[m, 0], [own, 0], [m, 1], [own, 1]]) { if (!mem) continue;
          meta.push({side, rank: rank + 1, ti, id: p.id, cur: p.memory && p.memory.id, mem, test: m, own, off});
          jobs.push({k: jobs.length, side, team: setMem(c.team, p.id, mem, off), opps, per: PER}); } } }
  });
  console.log('engine', HFH.VERSION, 'jobs', jobs.length, 'matches', jobs.length * 5 * PER); if (process.env.DRY) process.exit(0);
  const val = []; let next = 0, done = 0; const t0 = Date.now();
  const ws = Array.from({length: NW}, () => new Worker(__filename));
  const finish = () => { meta.forEach((m, k) => { m.v = val[k]; });
    require('fs').writeFileSync(__dirname + '/' + OUT, JSON.stringify({ver: HFH.VERSION, per: PER, opps: 5, meta}));
    console.log('done', ((Date.now() - t0) / 60000).toFixed(1), 'min'); process.exit(0); };
  ws.forEach(w => { const feed = () => { if (next < jobs.length) w.postMessage(jobs[next++]); }; w.on('message', r => { val[r.k] = r.v; done++; if (done % 50 === 0) console.log(done, ((Date.now() - t0) / 60000).toFixed(1) + ' min'); if (done === jobs.length) finish(); else feed(); }); feed(); });
}
