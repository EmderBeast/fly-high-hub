// 20.11.2026: the Peak tier list (HFH.PEAK_TIER, peak-tier-data.js) again with the engine of the CC simulator 4.63.231.
// Same method as the Peak chat's peaktier/tier.js of 12.11.2026 (from the data file's header and fields):
//  - per pool (Global, Japan) the two best attack teams and the two best defenses of the meta (meta_res_new_<N>.json, ranked
//    like the page: attack = win rate against the pool's defenses, defense = share of the pool's attacks it holds),
//  - every character on every slot of his position in those teams (starter, sub coming in, libero), full build (PEAK_META.builds),
//    against the top 5 of the other side, PER matches per opponent (seeds 1000+),
//  - value = percentage points above the best N or R card on that slot; a = best over the attack teams, d = best over defenses.
// usage: node tier.js [N_meta] [PER]   -> tier_new.json
const {Worker, isMainThread, parentPort, workerData} = require('worker_threads');
const clone = o => JSON.parse(JSON.stringify(o));
if (!isMainThread) {
  const {HFH, D, M, CHEER} = require('./harness9.js')();
  parentPort.on('message', j => {
    const wc = t => Object.assign({}, t, {cheer: CHEER}); j.team = wc(j.team);
    const o = (j.side === 'a' ? j.opps.map(k => M.def[k].team) : j.opps.map(k => M.atk[k].team)).map(wc);
    let w = 0, n = 0;
    for (const t of o) { const r = j.side === 'a' ? HFH.pvpSeries(D, j.team, t, j.per, M.rules, 1000) : HFH.pvpSeries(D, t, j.team, j.per, M.rules, 1000); w += r.wins; n += r.n; }
    parentPort.postMessage({k: j.k, v: j.side === 'a' ? w / n : 1 - w / n});
  });
} else {
  const PER = +(process.argv[2] || 40), NW = +(process.env.WORKERS || 14);
  const {HFH, D, M} = require('./harness9.js')(), RES = M.res;
  const cell = {}; for (const r of RES) cell[r[0] + ':' + r[1]] = r[2];
  const base = n => n.replace(/\s*\(.*\)$/, '');
  const pick = pool => { const ok = c => !c.hist && (pool === 'jp' || c.global);
    const ai = M.atk.map((c, i) => i).filter(i => ok(M.atk[i])), dj = M.def.map((c, j) => j).filter(j => ok(M.def[j]));
    const A = ai.map(i => ({i, w: dj.reduce((s, j) => s + cell[i + ':' + j], 0) / dj.length})).sort((x, y) => y.w - x.w).map(x => x.i);
    const Dd = dj.map(j => ({j, w: 1 - ai.reduce((s, i) => s + cell[i + ':' + j], 0) / ai.length})).sort((x, y) => y.w - x.w).map(x => x.j);
    // 23.11.2026: a position none of the two best teams uses (no OP in the new Japan teams) is measured in the best team that has it
    const posOf = t => new Set([...Object.values(t.slots).map(p => D.charById[p.id].pos), ...(t.subs || []).filter(x => x.in).map(x => D.charById[+x.in].pos)]);
    const fill = (list, arr) => { const top = list.slice(0, 2), have = new Set(); for (const i of top) for (const p of posOf(arr[i].team)) have.add(p);
      for (const p of ['S', 'WS', 'MB', 'OP']) if (!have.has(p)) { const i = list.find(k => posOf(arr[k].team).has(p)); if (i != null) { top.push(i); for (const q of posOf(arr[i].team)) have.add(q); } } return top; };
    return {atk: fill(A, M.atk), def: fill(Dd, M.def), atk5: A.slice(0, 5), def5: Dd.slice(0, 5)}; };
  const P = {g: pick('g'), jp: pick('jp')};
  console.log('engine', HFH.VERSION, 'teams', JSON.stringify(P));
  // the meta's build where it has one, else the full build of the CC team search (Lv 80, max skills, own memory, Potential Guide)
  const POTG = Object.assign({}, ...require('fs').readdirSync(__dirname + '/pg').filter(f => /^out\d*\.json$/.test(f)).sort().map(f => JSON.parse(require('fs').readFileSync(__dirname + '/pg/' + f, 'utf8'))));
  const guidePot = id => { const g = POTG[id]; if (!g || !g.set4) return null; let rolls = {}; if (g.subs && g.subs.length >= 4) g.subs.slice().sort((a, b) => b.perRoll - a.perRoll).slice(0, 4).forEach((x, i) => { rolls[x.k] = i ? 6 : 30; }); return {set4: g.set4, set2: g.set2, I: g.I, II: g.II, IV: g.IV, VI: g.VI, lvl: 12, rolls}; };
  const ownMemId = id => { const c = D.charById[id], n = c.name.toUpperCase(), l = D.memories.filter(m => m.pos === c.pos && m.name.toUpperCase().includes(n)).sort((a, b) => b.id - a.id), m = l.find(m => m.name.toUpperCase().endsWith(': ' + n)) || l[0]; return m ? m.id : null; };   // 24.12.2026: the one named after exactly this card first; the newest with his name can belong to a version Global does not have
  const player = id => { const mem = ownMemId(id); return {id, lv: 80, skill: Object.assign({}, HFH.skillMaxOf(D.charById[id])), memory: mem ? {id: mem, lv: 5} : null, pot: guidePot(id)}; };
  const build = id => clone(M.builds && M.builds[id] || player(id));
  // the slots of a team: start s (and its occupant), the subs coming in, the libero
  const slotsOf = t => { const out = []; for (const s of [1, 2, 3, 4, 5, 6]) if (t.slots[s]) out.push({kind: 'start', s, occ: t.slots[s].id});
    for (const x of t.subs || []) if (x.in) out.push({kind: 'in', occ: +x.in}); if (t.libero) out.push({kind: 'li', occ: t.libero.id}); return out; };
  const members = t => [...Object.values(t.slots).map(p => p.id), ...(t.bench || []).filter(Boolean).map(p => p.id), t.libero && t.libero.id].filter(Boolean);
  const put = (t0, sl, id) => { const t = clone(t0), p = build(id);
    if (sl.kind === 'start') { t.slots[sl.s] = p; for (const x of t.subs || []) if (+x.out === sl.occ) x.out = id; }
    else if (sl.kind === 'in') { t.bench = (t.bench || []).map(q => q && q.id === sl.occ ? p : q); for (const x of t.subs || []) { if (+x.in === sl.occ) x.in = id; if (+x.out === sl.occ) x.out = id; } }
    else t.libero = p;
    for (const k of ['attackRest', 'blockLead', 'finisher']) if (+t[k] === sl.occ) t[k] = id;
    if (Array.isArray(t.opening)) t.opening = t.opening.map(x => +x === sl.occ ? id : x);
    return t; };
  const jobs = [], meta = [];
  for (const pool of ['g', 'jp']) for (const side of ['a', 'd']) (side === 'a' ? P[pool].atk : P[pool].def).forEach((ti, rank) => {
    const team = (side === 'a' ? M.atk : M.def)[ti].team, opps = side === 'a' ? P[pool].def5 : P[pool].atk5;
    for (const sl of slotsOf(team)) {
      const pos = sl.kind === 'li' ? 'Li' : D.charById[sl.occ].pos;
      const others = members(team).filter(x => x !== sl.occ).map(x => base(D.charById[x].name));
      for (const c of D.characters) {
        if (c.pos !== pos || (pool === 'g' && !HFH.isGlobal(c.id))) continue;
        if (c.id !== sl.occ && others.includes(base(c.name))) continue;
        const k = jobs.length; meta.push({id: c.id, pool, side, rank: rank + 1, sl: sl.kind === 'start' ? {kind: 'start', s: sl.s} : {kind: sl.kind}, occ: sl.occ, slot: pool + side + ti + ':' + sl.kind + (sl.s || '') + sl.occ});
        jobs.push({k, side, team: c.id === sl.occ ? team : put(team, sl, c.id), opps, per: PER});
      }
    }
  });
  console.log('jobs', jobs.length, 'matches', jobs.length * 5 * PER); if (process.env.DRY) process.exit(0);
  const val = new Array(jobs.length); let next = 0, done = 0; const t0 = Date.now();
  const ws = Array.from({length: NW}, () => new Worker(__filename));
  const finish = () => {
    meta.forEach((m, k) => { m.v = val[k]; });
    // best N or R card per slot
    const nr = {}; for (const m of meta) { const r = D.charById[m.id].rarity; if (r !== 'N' && r !== 'R') continue; if (!nr[m.slot] || m.v > nr[m.slot].v) nr[m.slot] = m; }
    const list = [];
    for (const c of D.characters) {
      const e = {id: c.id, g: HFH.isGlobal(c.id) ? 1 : 0};
      for (const side of ['a', 'd']) { let best = null;
        for (const m of meta) if (m.id === c.id && m.side === side && nr[m.slot]) { const v = Math.round((m.v - nr[m.slot].v) * 1000) / 10; if (!best || v > best.v) best = {v, pool: m.pool, rank: m.rank, sl: m.sl, occ: m.occ, nr: nr[m.slot].id}; }
        if (best) e[side] = best; }
      if (e.a || e.d) list.push(e);
    }
    list.sort((x, y) => Math.max(y.a ? y.a.v : -99, y.d ? y.d.v : -99) - Math.max(x.a ? x.a.v : -99, x.d ? x.d.v : -99));
    require('fs').writeFileSync(__dirname + '/tier_new.json', JSON.stringify({ver: HFH.VERSION, per: PER, teams: P, list}));
    console.log('done', ((Date.now() - t0) / 60000).toFixed(1), 'min,', list.length, 'characters'); process.exit(0);
  };
  ws.forEach(w => { const feed = () => { if (next < jobs.length) w.postMessage(jobs[next++]); }; w.on('message', r => { val[r.k] = r.v; done++; if (done % 1000 === 0) console.log(done, ((Date.now() - t0) / 60000).toFixed(1) + ' min'); if (done === jobs.length) finish(); else feed(); }); feed(); });
}
