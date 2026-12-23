// 14.12.2026 (the owner: never rate a player by only putting him into a best team, "du hast ja schon die besten Teams pro
// Charakter und nimmst das dann als Beispiel" – "also auch für die Tierlisten"): Peak tier list v3. Every character is rated by
// his OWN best team, per pool (Global, Japan) and side (attack, defense):
//   1. spot: him on every slot of his position in the two best teams of that side (like tier10.js), PER matches against the
//      top 5 of the other side; the best one is only the START of the search (kept as "spot" to show what the search added)
//   2. gsearch4.js with KEEP = him (he starts on the court, or plays as libero, and is never subbed out), start = that team,
//      opponents = the top 5 of the other side, light stages (SWEEPS 1, P1/P2/P3 12/48/120, groups player, bond, libero, specialty,
//      subs, places; test 14.12.: one group = 6 min on 4 cores) -> his own best team
//   3. value = win rate of his own team (attack: wins against the top 5 defenses; defense: holds against the top 5 attacks,
//      600 matches per opponent on new seeds, gsearch4's final) minus the same for the best meta team of that side (pp)
// -> out3/<pool>_<side>_<id>.json (resumable), then mktier3.js -> peak/peak-tier-data-v2.js
// usage: LIVE=<peak dir> node tier3peak.js <ids|sp|all> [pool g|jp|both] [side a|d|both]   env WORKERS, PER (24), SWEEPS (1)
const fs = require('fs'), path = require('path'), cp = require('child_process');
const clone = o => JSON.parse(JSON.stringify(o));
const {HFH, D, M} = require('./harness9.js')();
const OUT = path.join(__dirname, 'out3'); fs.mkdirSync(OUT, {recursive: true});
const log = s => { const l = `${new Date().toISOString().slice(11, 19)} ${s}`; console.log(l); fs.appendFileSync(path.join(OUT, 'run.log'), l + '\n'); };
const [arg = 'sp', poolArg = 'both', sideArg = 'both'] = process.argv.slice(2);
const POOLS = poolArg === 'both' ? ['jp', 'g'] : [poolArg], SIDES = sideArg === 'both' ? ['a', 'd'] : [sideArg];
const RAR = arg === 'all' ? ['SP', 'UR', 'SSR', 'SR'] : ['SP', 'UR', 'SSR'];
const IDS = /^\d/.test(arg) ? arg.split(',').map(Number) : D.characters.filter(c => RAR.includes(c.rarity)).sort((a, b) => RAR.indexOf(a.rarity) - RAR.indexOf(b.rarity)).map(c => c.id);
// NIGHT_END=h: stop before the next card from h o'clock until 23 h (heavy jobs only at night)
const day = () => { const h = new Date().getHours(), e = +(process.env.NIGHT_END || 0); return e && h >= e && h < 23; };
const PER = +(process.env.PER || 24);
const cell = {}; for (const r of M.res) cell[r[0] + ':' + r[1]] = r[2];
const base = n => n.replace(/\s*\(.*\)$/, '').toUpperCase();
// ranking like the page and tier10.js
const pick = pool => { const ok = c => !c.hist && (pool === 'jp' || c.global);
  const ai = M.atk.map((c, i) => i).filter(i => ok(M.atk[i])), dj = M.def.map((c, j) => j).filter(j => ok(M.def[j]));
  const A = ai.map(i => ({i, w: dj.reduce((s, j) => s + cell[i + ':' + j], 0) / dj.length})).sort((x, y) => y.w - x.w).map(x => x.i);
  const Dd = dj.map(j => ({j, w: 1 - ai.reduce((s, i) => s + cell[i + ':' + j], 0) / ai.length})).sort((x, y) => y.w - x.w).map(x => x.j);
  return {a: A, d: Dd}; };
const P = {g: pick('g'), jp: pick('jp')};
// potential guide per player: out*.json of the sim repo's tools/potguide, in pg/ or the folder in PG
const PG = process.env.PG || __dirname + '/pg';
const POTG = Object.assign({}, ...fs.readdirSync(PG).filter(f => /^out\d*\.json$/.test(f)).sort().map(f => JSON.parse(fs.readFileSync(path.join(PG, f), 'utf8'))));
const guidePot = id => { const g = POTG[id]; if (!g || !g.set4) return null; let rolls = {}; if (g.subs && g.subs.length >= 4) g.subs.slice().sort((a, b) => b.perRoll - a.perRoll).slice(0, 4).forEach((x, i) => { rolls[x.k] = i ? 6 : 30; }); return {set4: g.set4, set2: g.set2, I: g.I, II: g.II, IV: g.IV, VI: g.VI, lvl: 12, rolls}; };
const ownMemId = id => { const c = D.charById[id]; const m = D.memories.filter(m => m.pos === c.pos && m.name.toUpperCase().includes(c.name.toUpperCase())).sort((a, b) => b.id - a.id)[0]; return m ? m.id : null; };
const build = id => clone(M.builds && M.builds[id] || (mem => ({id, lv: 80, skill: Object.assign({}, HFH.skillMaxOf(D.charById[id])), memory: mem ? {id: mem, lv: 5} : null, pot: guidePot(id)}))(ownMemId(id)));
const slotsOf = t => { const out = []; for (const s of [1, 2, 3, 4, 5, 6]) if (t.slots[s]) out.push({kind: 'start', s, occ: t.slots[s].id}); if (t.libero) out.push({kind: 'li', occ: t.libero.id}); return out; };
const members = t => [...Object.values(t.slots).map(p => p.id), ...(t.bench || []).filter(Boolean).map(p => p.id), t.libero && t.libero.id].filter(Boolean);
// him on a court slot for the whole match (his sub out is dropped) or as libero
const put = (t0, sl, id) => { const t = clone(t0), p = build(id);
  if (sl.kind === 'start') { t.slots[sl.s] = p; t.subs = (t.subs || []).filter(x => +x.out !== sl.occ); }
  else t.libero = p;
  t.bench = (t.bench || []).filter(q => q && base(D.charById[q.id].name) !== base(D.charById[id].name));
  t.subs = (t.subs || []).filter(x => t.bench.some(q => q.id === +x.in));
  for (const k of ['attackRest', 'blockLead', 'finisher']) if (+t[k] === sl.occ) t[k] = id;
  if (Array.isArray(t.opening)) t.opening = t.opening.map(x => +x === sl.occ ? id : x);
  if (t.coach && +t.coach.target === sl.occ) t.coach.target = id;
  return t; };
// his own CC best teams (cc/index.html, HFH.TIER2)
const CCT = JSON.parse(fs.readFileSync(path.join(__dirname, '../../cc/index.html'), 'utf8').split('\n').find(l => l.startsWith('root.HFH.TIER2 = ')).slice('root.HFH.TIER2 = '.length).replace(/;\s*$/, ''));
const wc = t => Object.assign({}, t, {cheer: HFH.cheerTeam(HFH.cheerMax())});
const winOf = (side, team, opps, per, seed) => { let w = 0, n = 0; for (const o of opps) { const r = side === 'a' ? HFH.pvpSeries(D, wc(team), wc(o), per, M.rules, seed) : HFH.pvpSeries(D, wc(o), wc(team), per, M.rules, seed); w += r.wins; n += r.n; } return side === 'a' ? w / n : 1 - w / n; };
const gs = (side, pool, start, tag, keep) => {
  // meta teams can carry empty bench places (null); the search cannot read them
  start = Object.assign({}, start, {bench: (start.bench || []).filter(Boolean)});
  const f = path.join(OUT, tag + '_start.json'); fs.writeFileSync(f, JSON.stringify(start));
  const env = Object.assign({}, process.env, keep ? {KEEP: String(keep)} : {}, {SWEEPS: keep ? (process.env.SWEEPS || '1') : '0', P1: process.env.P1 || '12', P2: process.env.P2 || '48', P3: process.env.P3 || '120', K2: process.env.K2 || '20', K3: process.env.K3 || '3', KA: process.env.KA || '60', GRP: process.env.PGRP || 'player,bond,libero,spec,subs,place'});
  const res = path.join(__dirname, 'out', 't3_' + tag + '.json'); fs.rmSync(res, {force: true});
  const run = cp.spawnSync(process.execPath, [path.join(__dirname, 'gsearch4.js'), side, pool, f, 'top:5', 't3_' + tag], {env, stdio: ['ignore', 'ignore', 'inherit']});
  // a crashed search leaves a half-done team behind: never take it as the result
  if (run.status !== 0) return null;
  const r = path.join(__dirname, 'out', 't3_' + tag + '.json'); return fs.existsSync(r) ? JSON.parse(fs.readFileSync(r, 'utf8')) : null; };
// his partners: everybody in a bond with him, then his school
const partners = (id, pool) => { const c = D.charById[id], ok = x => x !== id && D.charById[x] && (pool === 'jp' || HFH.isGlobal(x)) && base(D.charById[x].name) !== base(c.name);
  const bond = []; for (const b of HFH.DATA.bonds) { if (!HFH.BONDS[b.id]) continue; const ch = b.chars.map(Number); if (ch.includes(id)) bond.push(...ch.filter(ok)); }
  const rank = {SP: 4, UR: 3, SSR: 2, SR: 1};
  const school = D.characters.filter(x => ok(x.id) && x.school === c.school && rank[x.rarity] >= 2).sort((a, b) => rank[b.rarity] - rank[a.rarity]).map(x => x.id);
  return [...new Set([...bond, ...school])].slice(0, +(process.env.PARTNERS || 14)); };
const synergy = (seed, side, pool, id, opp5) => { let cur = seed.team, v = seed.v, got = 0;
  for (const m of partners(id, pool)) { if (got >= 5) break; const c = D.charById[m];
    if (members(cur).some(x => base(D.charById[x].name) === base(c.name))) continue;
    let best = null; for (const sl of slotsOf(cur)) { if (sl.occ === id || (sl.kind === 'li' ? 'Li' : D.charById[sl.occ].pos) !== c.pos) continue;
      const q = put(cur, sl, m), w = winOf(side, q, opp5, PER, 1000); if (!best || w > best.w) best = {q, w}; }
    if (best && best.w >= v) { cur = best.q; v = best.w; got++; } }
  return got ? {ti: seed.ti, sl: seed.sl, team: cur, v, syn: got} : null; };
try { require('os').setPriority(0, require('os').constants.priority.PRIORITY_LOW); } catch (e) {}
(async () => {
  // the best meta team of each pool and side, measured the same way (gsearch4 without sweeps = its final on 600 matches)
  const bf = path.join(OUT, '_base.json'), BASE = fs.existsSync(bf) ? JSON.parse(fs.readFileSync(bf, 'utf8')) : {};
  for (const pool of POOLS) for (const side of SIDES) if (BASE[pool + side] == null && !process.env.SEEDONLY) { const i = P[pool][side][0], r = gs(side, pool, (side === 'a' ? M.atk : M.def)[i].team, `base_${pool}_${side}`, null); BASE[pool + side] = {i, win: r.win}; fs.writeFileSync(bf, JSON.stringify(BASE)); log(`base ${pool} ${side}: meta #${i + 1} ${(r.win * 100).toFixed(1)} %`); }
  for (const id of IDS) for (const pool of POOLS) for (const side of SIDES) {
    const c = D.charById[id], key = `${pool}_${side}_${id}`, of = path.join(OUT, key + '.json');
    if (day()) { log('daytime: stopping, the night task continues'); return; }
    if (!c || fs.existsSync(of) || (pool === 'g' && !HFH.isGlobal(id))) continue;
    const t0 = Date.now(), src = side === 'a' ? M.atk : M.def, opp5 = P[pool][side === 'a' ? 'd' : 'a'].slice(0, 5).map(i => (side === 'a' ? M.def : M.atk)[i].team);
    // spot seeds in the two best teams of that side (a position they lack: the best team that has it)
    const seeds = [];
    for (const ti of P[pool][side].slice(0, 6)) { const team = src[ti].team;
      for (const sl of slotsOf(team)) { const pos = sl.kind === 'li' ? 'Li' : D.charById[sl.occ].pos; if (pos !== c.pos) continue;
        if (sl.occ !== id && members(team).some(x => x !== sl.occ && base(D.charById[x].name) === base(c.name))) continue;
        seeds.push({ti, sl, team: sl.occ === id ? clone(team) : put(team, sl, id)}); }
      if (seeds.length && P[pool][side].indexOf(ti) >= 1) break; }
    if (!seeds.length) { fs.writeFileSync(of, JSON.stringify({id, pool, side, none: true})); continue; }
    for (const s of seeds) s.v = winOf(side, s.team, opp5, PER, 1000);
    seeds.sort((x, y) => y.v - x.v);
    // 22.12.2026: a spot start alone is often far below the meta team (his partners are missing), and the search then stays near it.
    // Better starts: (a) greedily bring in his bond partners and school mates from the best spot seeds, one at a time on a place of
    // their position, kept only when the team wins more; (b) teams of earlier results that already contain him (out3 is resumable).
    for (const s of seeds.slice(0, 2)) { const g = synergy(s, side, pool, id, opp5); if (g) seeds.push(g); }
    for (const f of fs.readdirSync(OUT)) { if (!f.startsWith(`${pool}_${side}_`) || !f.endsWith('.json') || f.includes('_start')) continue;
      const r = JSON.parse(fs.readFileSync(path.join(OUT, f), 'utf8'));
      if (r.team && r.id !== id && members(r.team).includes(id)) { const sl = slotsOf(r.team).find(x => x.occ === id); if (!sl) continue;
        const team = put(r.team, sl, id); seeds.push({ti: r.spotTeam, sl, team, v: winOf(side, team, opp5, PER, 1000), from: r.id}); } }
    // (c) the players of his own CC best team (tier list v3), each on a place of his position: they are built around him already
    { const cc = CCT[pool === 'jp' ? 'jp' : 'gl'].find(x => x.id === id), sd0 = seeds.find(x => !x.syn && !x.from);
      if (cc && sd0) { let cur = sd0.team; const taken = new Set([sd0.sl.kind === 'li' ? 'li' : sd0.sl.s]);
        for (const m of [...cc.team.s, cc.team.li, ...cc.team.e]) { const c2 = D.charById[m]; if (!c2 || m === id || members(cur).some(x => base(D.charById[x].name) === base(c2.name))) continue;
          const sl = slotsOf(cur).find(x => !taken.has(x.kind === 'li' ? 'li' : x.s) && x.occ !== id && (x.kind === 'li' ? 'Li' : D.charById[x.occ].pos) === c2.pos);
          if (!sl) continue; taken.add(sl.kind === 'li' ? 'li' : sl.s); cur = put(cur, sl, m); }
        seeds.push({ti: sd0.ti, sl: sd0.sl, team: cur, v: winOf(side, cur, opp5, PER, 1000), from: 'CC'});
        const g = synergy(seeds[seeds.length - 1], side, pool, id, opp5); if (g) seeds.push(Object.assign(g, {from: 'CC'})); } }
    seeds.sort((x, y) => y.v - x.v); const sd = seeds[0];
    if (process.env.SEEDONLY) { log(`${c.name} ${pool} ${side}: spot ${(Math.max(...seeds.filter(x => !x.syn && !x.from).map(x => x.v)) * 100).toFixed(1)} % -> start ${(sd.v * 100).toFixed(1)} % (${(sd.from ? 'team of ' + sd.from : 'spot') + (sd.syn ? ' + ' + sd.syn + ' partners' : '')})`); continue; }
    const r = gs(side, pool, sd.team, key, id);
    if (!r) { log(`${c.name} ${pool} ${side}: search failed`); continue; }
    const res = {id, name: c.name, pool, side, win: r.win, base: BASE[pool + side].win, d: r.win - BASE[pool + side].win, spot: Math.max(...seeds.filter(x => !x.syn && !x.from).map(x => x.v)), spotTeam: sd.ti, spotSlot: sd.sl, team: r.team, min: +((Date.now() - t0) / 60000).toFixed(1)};
    fs.writeFileSync(of, JSON.stringify(res));
    log(`${c.name} ${pool} ${side}: start ${(sd.v * 100).toFixed(1)} % -> own team ${(r.win * 100).toFixed(1)} % (best meta ${(BASE[pool + side].win * 100).toFixed(1)} %) ${res.min} min`);
  }
  log('all done');
})();
