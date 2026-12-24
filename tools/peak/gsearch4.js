// 08.12.2026 gsearch4.js (from gsearch3.js), for the Peak meta search:
//  - the page's current state (LIVE=<dir with the Peak index.html and meta files>, harness9.js), Peak rules from PEAK_META.rules
//    (one set to 5, the attack up to 4 subs, the defense without a sub plan, only libero, Server Pre-Setting and Auto Switch),
//  - Quick Win like the game: Team Rating >= 1.15 x the opponent's counts as a won match (5:0) before any rally,
//  - Lineup Specialty is searched: group 'spec' tries auto / receive / power / quick / block (each side counters the other's,
//    so the best one depends on the opponents); the defense also tries Auto Switch on/off,
//  - opponents 'top:N' = the N strongest teams of the other side in the pool (ranked from PEAK_META.res like the page),
//  - no D:/ paths: full builds (Lv 80, max skills, own memory Lv 5, Potential Guide from ./pg/out*.json) where the meta has none.
// 29.11.2026 gsearch3.js: gsearch2.js on the page in live9 (harness9.js, engine 4.63.250) with the page's cheers (all at 6 stars) for
// both teams, and KEEP=id,id: these players must start on the court (or as libero) and are never subbed out.
// 21.11.2026 gsearch2.js: gsearch.js plus (1) group 'bond': all missing members of a bond come in at once, (2) group 'pair': two player
// swaps at once, built from the best single swaps (also swaps that alone break the specialty), (3) stage 1 as a race: all candidates
// P1/2 matches per opponent, the best KA again with P1*1.5 more (so the contenders get twice the matches of gsearch.js for less time).
// 20.11.2026: team search straight on the Peak Challenge win rate (before: the meta teams came from the CC team search).
// Coordinate descent from a start team: swap players (court, incoming subs, start-only players, bench), places, libero and
// his role, memories, coach, block leader, opening, substitutions. Every candidate plays against a fixed set of opponents.
// Three stages against the noise: all candidates P1 matches per opponent (ranked by point margin), the best K2 again with P2
// on other seeds, the best K3 with P3 on other seeds; a move is taken when it wins >= MIN points of win rate at stage 3.
// usage: node gsearch.js <a|d> <pool g|jp> <startIndex in PEAK_META> <opps: i,i,i> [tag]   (env WORKERS, SWEEPS, P1, P2, P3)
const {Worker, isMainThread, parentPort} = require('worker_threads');
const fs = require('fs');
const clone = o => JSON.parse(JSON.stringify(o));
if (!isMainThread) {
  const {HFH, D, M, CHEER} = require('./harness9.js')();
  const wc = t => Object.assign({}, t, {cheer: CHEER});
  const rate = T => { try { let c = 0; for (const p of [...Object.values(T.slots), T.libero].filter(Boolean)) c += HFH.rating(p, {collLv: 5}).total;
    return c + HFH.bondRating(T).total + HFH.cheerRating(CHEER, T) + (HFH.coachRating(T.coach) || 0) + HFH.schoolRating(T).total; } catch (e) { return 0; } };
  const QW = (M.rules && M.rules.quickWinRatio) || (HFH.PVP && HFH.PVP.quickWinRatio) || 1.15, NOQW = !!process.env.NOQW;
  let OPPS = [];
  parentPort.on('message', j => {
    if (j.opps) { OPPS = j.opps; return; }
    // 16.12.2026 (race): seed indices a..b-1 (seed 1000 + i against every opponent); per index the win rate and the point
    // margin over the opponents, for the seed cache and paired differences
    if (j.rng) { const w = [], m = [], rt = NOQW ? 0 : rate(j.team), ro = OPPS.map(o => NOQW ? 0 : rate(o)), T = wc(j.team), O = OPPS.map(wc);
      for (let i = j.rng[0]; i < j.rng[1]; i++) { let sw = 0, sm = 0;
        OPPS.forEach((o, x) => { const A = j.side === 'a' ? rt : ro[x], B = j.side === 'a' ? ro[x] : rt;
          if (A && B && A >= B * QW) { if (j.side === 'a') { sw++; sm += 5; } else sm -= 5; return; }
          const r = j.side === 'a' ? new HFH.PvP(D, T, O[x], M.rules, 1000 + i).run() : new HFH.PvP(D, O[x], T, M.rules, 1000 + i).run();
          const win = j.side === 'a' ? r.win : !r.win, mg = (r.score[0] - r.score[1]) * (j.side === 'a' ? 1 : -1); if (win) sw++; sm += mg; });
        w.push(sw / OPPS.length); m.push(sm / OPPS.length); }
      parentPort.postMessage({k: j.k, w, m}); return; }
    let w = 0, n = 0, mg = 0;
    const rt = NOQW ? 0 : rate(j.team);
    for (const o of OPPS) {
      const ro = NOQW ? 0 : rate(o), A = j.side === 'a' ? rt : ro, B = j.side === 'a' ? ro : rt;
      if (A && B && A >= B * QW) { const f = j.side === 'a' ? 1 : -1; w += j.side === 'a' ? j.per : 0; n += j.per; mg += f * 5 * j.per; continue; }
      const r = j.side === 'a' ? HFH.pvpSeries(D, wc(j.team), wc(o), j.per, M.rules, j.seed) : HFH.pvpSeries(D, wc(o), wc(j.team), j.per, M.rules, j.seed);
      w += r.wins; n += r.n; mg += r.ptsFor - r.ptsAgainst;
    }
    parentPort.postMessage({k: j.k, win: j.side === 'a' ? w / n : 1 - w / n, mg: (j.side === 'a' ? mg : -mg) / n});
  });
} else {
  let [side, pool, startArg, oppArg, tagArg] = process.argv.slice(2);
  const NW = +(process.env.WORKERS || 14), SWEEPS = +(process.env.SWEEPS || 3);
  const P1 = +(process.env.P1 || 24), P2 = +(process.env.P2 || 100), P3 = +(process.env.P3 || 300), K2 = +(process.env.K2 || 40), K3 = +(process.env.K3 || 5), MIN = +(process.env.MIN || 0.025);
  const {HFH, D, M} = require('./harness9.js')();
  const tag = tagArg || `${side}_${pool}_${startArg}`;
  const OUT = __dirname + '/out'; fs.mkdirSync(OUT, {recursive: true});
  const logf = OUT + '/' + tag + '.log';
  const log = s => { console.log(s); fs.appendFileSync(logf, s + '\n'); };
  const base = id => String(D.charById[id].name).replace(/\s*\(.*\)\s*$/, '').trim().toUpperCase();
  const nm = id => id ? HFH.shortName ? (D.charById[id] ? D.charById[id].name.replace(/^(\S+)\s+(\S+)/, '$2').replace('(', '').replace(')', '') : id) : id : '-';
  const inPool = id => pool !== 'g' || HFH.isGlobal(id);
  const POTG = Object.assign({}, ...fs.readdirSync(__dirname + '/pg').filter(f => /^out\d*\.json$/.test(f)).sort().map(f => JSON.parse(fs.readFileSync(__dirname + '/pg/' + f, 'utf8'))));
  const guidePot = id => { const g = POTG[id]; if (!g || !g.set4) return null; const rolls = {}; if (g.subs && g.subs.length >= 4) g.subs.slice().sort((a, b) => b.perRoll - a.perRoll).slice(0, 4).forEach((x, i) => { rolls[x.k] = i ? 6 : 30; }); return {set4: g.set4, set2: g.set2, I: g.I, II: g.II, IV: g.IV, VI: g.VI, lvl: 12, rolls}; };
  const ownMemId = id => { const c = D.charById[id], n = c.name.toUpperCase(), l = D.memories.filter(m => m.pos === c.pos && m.name.toUpperCase().includes(n)).sort((a, b) => b.id - a.id), m = l.find(m => m.name.toUpperCase().endsWith(': ' + n)) || l[0]; return m ? m.id : null; };   // 24.12.2026: the one named after exactly this card first; the newest with his name can belong to a version Global does not have
  const build = id => { if (M.builds && M.builds[id]) return clone(M.builds[id]); const mem = ownMemId(id); return {id, lv: 80, skill: Object.assign({}, HFH.skillMaxOf(D.charById[id])), memory: mem ? {id: mem, lv: 5} : null, pot: guidePot(id)}; };
  const memOwner = (() => { const by = {}; for (const c of D.characters) by[c.name.toUpperCase()] = c.id; return m => by[String(m.name).split(':').slice(1).join(':').trim().toUpperCase()] || null; })();
  const MEMS = {}; for (const m of D.memories) { const o = memOwner(m); if (o && !inPool(o)) continue; (MEMS[m.pos] = MEMS[m.pos] || []).push(m.id); }
  const NONLI = D.characters.filter(c => c.pos !== 'Li' && inPool(c.id)).map(c => c.id);
  const LIS = D.characters.filter(c => c.pos === 'Li' && inPool(c.id)).map(c => c.id);
  const src = side === 'a' ? M.atk : M.def;
  // the start team: an index of PEAK_META or a json file with a team
  let cur = /\.json$/.test(startArg) ? (j => j.team || j)(JSON.parse(fs.readFileSync(startArg, 'utf8'))) : clone(src[+startArg].team);
  if (cur.team) cur = cur.team;
  // 'top:N': the N strongest of the other side in this pool, ranked from PEAK_META.res like the page (no 'hist' teams)
  const topOf = n => { const ok = x => !x.hist && (pool !== 'g' || x.global); const cell = {}; for (const r of M.res) cell[r[0] + ':' + r[1]] = r[2];
    const ai = M.atk.map((x, i) => i).filter(i => ok(M.atk[i])), dj = M.def.map((x, j) => j).filter(j => ok(M.def[j]));
    return side === 'a' ? dj.map(j => ({i: j, v: 1 - ai.reduce((s, i) => s + (cell[i + ':' + j] || 0), 0) / ai.length})).sort((x, y) => y.v - x.v).slice(0, n).map(x => x.i)
      : ai.map(i => ({i, v: dj.reduce((s, j) => s + (cell[i + ':' + j] || 0), 0) / dj.length})).sort((x, y) => y.v - x.v).slice(0, n).map(x => x.i); };
  if (/^top:\d+$/.test(oppArg)) oppArg = topOf(+oppArg.slice(4)).join(',');
  const oppTeams = /\.json$/.test(oppArg) ? JSON.parse(fs.readFileSync(oppArg, 'utf8')).map(t => t.team || t) : oppArg.split(',').map(i => (side === 'a' ? M.def : M.atk)[+i].team);
  if (side === 'd') { cur.subs = []; cur.opening = []; }
  cur.bench = (cur.bench || []).filter(Boolean);
  const SPEC = process.env.SPEC || '';
  const tags = id => (D.charById[id].specialty || []).map(x => String(x).toLowerCase());
  const specCnt = (t, k) => [...Object.values(t.slots), ...(k === 'receive' && t.libero ? [t.libero] : [])].filter(p => tags(p.id).includes(k)).length;
  const specOk = t => !SPEC || specCnt(t, SPEC) >= (SPEC === 'receive' ? 5 : 4);
  if (SPEC) cur.specialty = SPEC;

  const members = t => [...Object.values(t.slots).map(p => p.id), ...t.bench.map(p => p.id), ...(t.libero ? [t.libero.id] : [])];
  const valid = t => specOk(t) && valid0(t);
  const KEEP = (process.env.KEEP || '').split(',').filter(Boolean).map(Number);
  // a kept libero must really come on: the role he replaces stands on the court at the start or after the subs (29.11.2026: with
  // 'libero for OP' and no OP on the court Komori never played)
  // stricter (29.11.2026, second Komori search: libero for OP, the only OP went out after rally 1, Komori 0 touches): the role stands on
  // the court after all subs
  const endIds = t => Object.values(t.slots).map(p => { let id = p.id; for (let k = 0; k < 5; k++) { const x = (t.subs || []).find(q => +q.out === id); if (!x) break; id = +x.in; } return id; });
  const liPlays = t => t.liberoFor && t.liberoFor !== 'off' && endIds(t).some(id => D.charById[id].pos === t.liberoFor);
  // and he must touch the ball: two test matches against the first opponent (libero for S never came on in the simulator)
  const touchMemo = new Map();
  const touches = (t, id) => { const k = JSON.stringify([t.slots, t.libero && t.libero.id, t.liberoFor, t.subs]); if (touchMemo.has(k)) return touchMemo.get(k);
    const r = HFH.pvpSeries(D, t, oppTeams[0], 2, M.rules, 77); const v = !!(r.perA[id] && r.perA[id].touches > 0); touchMemo.set(k, v); return v; };
  const keepOk = t => KEEP.every(id => (Object.values(t.slots).some(p => p.id === id) || (t.libero && t.libero.id === id && liPlays(t) && touches(t, id))) && !(t.subs || []).some(x => +x.out === id));
  const valid0 = t => { if (!keepOk(t)) return false; const ids = members(t), n = ids.map(base); if (new Set(n).size !== n.length) return false;
    // 14.12.2026: a sub may also take out a player who came in earlier (chain, e.g. Kunimi > Tanaka @1 > Oikawa @2); the engine plays that
    for (const x of t.subs || []) { if (!t.bench.some(p => p.id === +x.in)) return false;
      if (!Object.values(t.slots).some(p => p.id === +x.out) && !(t.subs || []).some(y => +y.in === +x.out && +y.afterRally < +x.afterRally)) return false; }
    { const ins = (t.subs || []).map(x => +x.in), outs = (t.subs || []).map(x => +x.out); if (new Set(ins).size !== ins.length || new Set(outs).size !== outs.length) return false; }
    return (t.subs || []).length <= 4 && t.bench.length <= 6 && Object.values(t.slots).every(p => D.charById[p.id].pos !== 'Li') && t.bench.every(p => D.charById[p.id].pos !== 'Li'); };
  // every id of the team's settings follows a player swap
  const rename = (t, a, b) => { for (const k of ['attackRest', 'blockLead', 'finisher']) if (+t[k] === a) t[k] = b;
    if (Array.isArray(t.opening)) t.opening = t.opening.map(x => +x === a ? b : x); if (t.coach && +t.coach.target === a) t.coach.target = b;
    for (const x of t.subs || []) { if (+x.in === a) x.in = b; if (+x.out === a) x.out = b; } };
  const show = t => `spec ${t.specialty || 'auto'}${side === 'd' ? ' auto switch ' + (t.autoSwitch ? 'on' : 'off') : ''} || court ${[1, 2, 3, 4, 5, 6].map(s => { const p = t.slots[s], x = (t.subs || []).find(q => +q.out === p.id); if (!x) return nm(p.id); let txt = `${nm(p.id)}>${nm(+x.in)}@${x.afterRally}`, cur = +x.in; for (let k = 0; k < 4; k++) { const y = (t.subs || []).find(q => +q.out === cur); if (!y) break; txt += `>${nm(+y.in)}@${y.afterRally}`; cur = +y.in; } return txt; }).join(' | ')} || Li ${nm(t.libero && t.libero.id)} for ${t.liberoFor} || bench ${t.bench.filter(p => !(t.subs || []).some(x => +x.in === p.id)).map(p => nm(p.id)).join(', ') || '-'} || coach ${t.coach.id}>${nm(+t.coach.target) || t.coach.target} lead ${nm(t.blockLead)} open ${(t.opening || []).map(nm).join(',') || '-'} set ${t.setterSlot}`;

  // ---- moves: each returns [{key, team}] ----
  const subIn = t => new Set((t.subs || []).map(x => +x.in));
  const moves = {
    // a new player on a court place (start place, or the sub coming in), from outside the team
    player(t) { const out = [], mem = members(t);
      const spots = [...Object.values(t.slots).map(p => p.id), ...t.bench.filter(p => subIn(t).has(p.id)).map(p => p.id)];
      for (const occ of spots) for (const id of NONLI) { if (mem.includes(id)) continue; const q = clone(t), p = build(id);
        for (const s in q.slots) if (q.slots[s].id === occ) q.slots[s] = p; q.bench = q.bench.map(b => b.id === occ ? p : b); rename(q, occ, id);
        out.push({key: `player ${nm(occ)} -> ${nm(id)}`, team: q, occ, id}); }
      return out; },
    // every bond with two or more members missing: all of them come in at once (one missing: the groups player and libero try that)
    bond(t) { const out = [], court = Object.values(t.slots).map(p => p.id), li = t.libero && t.libero.id, pos = id => D.charById[id].pos;
      for (const b of HFH.DATA.bonds) { if (!HFH.BONDS[b.id]) continue; const ch = b.chars.map(Number); if (!ch.every(id => D.charById[id] && inPool(id))) continue;
        const miss = ch.filter(id => !court.includes(id) && id !== li); if (miss.length < 2) continue;
        // places per new member: the libero place; else the place of his other version; else places of the same position; else any place
        let combos = [[]];
        for (const id of miss) { let opts; const free = Object.keys(t.slots).filter(s => !ch.includes(t.slots[s].id));
          if (pos(id) === 'Li') opts = ['L'];
          else { opts = Object.keys(t.slots).filter(s => base(t.slots[s].id) === base(id)); if (!opts.length) opts = free.filter(s => pos(t.slots[s].id) === pos(id)); if (!opts.length) opts = free; }
          combos = combos.flatMap(c => opts.filter(o => !c.includes(o)).map(o => [...c, o])); }
        for (const c of combos.slice(0, 12)) { const q = clone(t);
          miss.forEach((id, i) => { const dup = q.bench.filter(p => base(p.id) === base(id)).map(p => p.id);
            q.bench = q.bench.filter(p => !dup.includes(p.id)); q.subs = (q.subs || []).filter(x => !dup.includes(+x.in));
            if (c[i] === 'L') q.libero = build(id); else { const occ = q.slots[c[i]].id; q.slots[c[i]] = build(id); rename(q, occ, id); } });
          out.push({key: `bond ${b.name}: ${miss.map((id, i) => nm(id) + ' on ' + c[i]).join(', ')}`, team: q}); } }
      return out; },
    // a bench player (not coming in) changes with a court player or a sub; or a new pure bench player
    bench(t) { const out = [], mem = members(t), ins = subIn(t), pure = t.bench.filter(p => !ins.has(p.id));
      for (const b of pure) for (const s in t.slots) { const occ = t.slots[s].id, x = (t.subs || []).find(q => +q.out === occ);
        const q = clone(t), bi = q.bench.findIndex(p => p.id === b.id); const tmp = q.slots[s]; q.slots[s] = q.bench[bi]; q.bench[bi] = tmp;
        // names follow the place: the bench player takes over the role of the court player
        for (const y of q.subs || []) if (+y.out === occ) y.out = b.id; for (const k of ['attackRest', 'blockLead', 'finisher']) if (+q[k] === occ) q[k] = b.id;
        if (Array.isArray(q.opening)) q.opening = q.opening.map(z => +z === occ ? b.id : z); if (+q.coach.target === occ) q.coach.target = b.id;
        out.push({key: `bench ${nm(b.id)} <-> court ${nm(occ)}`, team: q}); }
      for (let i = 0; i < 6; i++) { const b = t.bench.filter(p => !ins.has(p.id))[i]; if (!b && t.bench.length >= 6) break;
        for (const id of NONLI) { if (mem.includes(id)) continue; const q = clone(t); if (b) q.bench = q.bench.map(p => p.id === b.id ? build(id) : p); else q.bench.push(build(id));
          out.push({key: `bench ${b ? nm(b.id) : '(free)'} -> ${nm(id)}`, team: q}); } if (!b) break; }
      for (const b of pure) { const q = clone(t); q.bench = q.bench.filter(p => p.id !== b.id); out.push({key: `bench without ${nm(b.id)}`, team: q}); }
      return out; },
    // 17.12.2026 (team video Inarizaki): potentials are searched too (GRP 'pot'). Per court player and libero: another 4-piece set,
    // another 2-piece set, another main stat on I / II / IV / VI, the 30 rolls on another sub stat, one 6-roll sub stat swapped.
    pot(t) { const out = [], ins = subIn(t), SETS = HFH.POT_SETS, MAIN = {I: ['Power', 'Quick', 'Set', 'Block', 'Receive'], II: ['Power', 'Quick', 'Set', 'Serve', 'Awareness', 'Strength'], IV: ['Block', 'Receive', 'Save', 'Reflex', 'Spirit'], VI: ['Power', 'Quick', 'Set', 'Block', 'Receive', 'Serve', 'Save', 'AtkTech', 'DefTech']};
      const SUBS = ['Strength', 'Spirit', 'AtkTech', 'DefTech', 'Awareness', 'Reflex', ...['Power', 'Quick', 'Set', 'Block', 'Receive', 'Serve'].flatMap(x => [x + 'Pct', x + 'Flat'])];
      const ps = [...Object.values(t.slots), ...t.bench.filter(p => ins.has(p.id)), ...(t.libero ? [t.libero] : [])].filter(p => p.pot && p.pot.set4);
      const put = (id, f, key) => { const q = clone(t); for (const x of [...Object.values(q.slots), ...q.bench, q.libero]) if (x && x.id === id) f(x.pot); out.push({key: `pot ${nm(id)}: ${key}`, team: q}); };
      for (const p of ps) { const c = p.pot, rolls = c.rolls || {}, big = Object.keys(rolls).sort((a, b) => rolls[b] - rolls[a])[0];
        for (const s of SETS) if (s !== c.set4) put(p.id, x => { if (s === x.set2) x.set2 = x.set4; x.set4 = s; }, `4-piece ${s}`);
        for (const s of SETS) if (s !== c.set2 && s !== c.set4) put(p.id, x => { x.set2 = s; }, `2-piece ${s}`);
        for (const sl in MAIN) for (const o of MAIN[sl]) if (c[sl] !== o) put(p.id, x => { x[sl] = o; }, `main ${sl} ${o}`);
        if (big) { for (const k of SUBS.slice(0, 6)) if (k !== big) put(p.id, x => { const r = Object.assign({}, x.rolls), v = r[big]; if (r[k]) { r[big] = r[k]; r[k] = v; } else { delete r[big]; r[k] = v; } x.rolls = r; }, `30 rolls on ${k}`);
          for (const k0 of Object.keys(rolls)) if (k0 !== big) for (const k of SUBS) if (!rolls[k]) put(p.id, x => { const r = Object.assign({}, x.rolls); r[k] = r[k0]; delete r[k0]; x.rolls = r; }, `sub ${k0} -> ${k}`); } }
      return out; },
    // 17.12.2026: the coach's five Positional Advantages (GRP 'coachpa'): every slot with every Mythic PA for every position
    coachpa(t) { const out = [], pas = (t.coach && t.coach.pas) || []; if (pas.length < 5) return out;
      const R = HFH.COACH_PA.filter(d => d.t === 'r');
      for (let i = 0; i < pas.length; i++) for (const d of R) for (const pos of HFH.PA_POS) { if (pas.some((x, j) => j !== i && x.t === d.id && x.pos === pos) || (pas[i].t === d.id && pas[i].pos === pos)) continue;
        const q = clone(t); q.coach.pas[i] = {pos, t: d.id, v: d.max.slice()}; out.push({key: `coach PA ${i + 1}: ${pos} ${d.id}`, team: q}); }
      return out; },
    place(t) { const out = [];
      // PLACEALL=1: every order of the six starters (720), for a team whose players are fixed
      if (process.env.PLACEALL) { const ids = [1, 2, 3, 4, 5, 6], perm = (a, n = a.length) => n <= 1 ? [a.slice()] : Array.from({length: n}, (_, i) => { const r = perm(a, n - 1); if (n % 2) [a[0], a[n - 1]] = [a[n - 1], a[0]]; else [a[i], a[n - 1]] = [a[n - 1], a[i]]; return r; }).flat();
        for (const o of perm(ids)) { if (o.every((x, i) => x === i + 1)) continue; const q = clone(t); o.forEach((from, i) => { q.slots[i + 1] = clone(t.slots[from]); }); out.push({key: `order ${o.join('')}`, team: q}); } return out; }
      for (let a = 1; a <= 6; a++) for (let b = a + 1; b <= 6; b++) { const q = clone(t); const x = q.slots[a]; q.slots[a] = q.slots[b]; q.slots[b] = x; out.push({key: `places ${a} <-> ${b}`, team: q}); }
      // rotate the whole lineup
      for (let r = 1; r <= 5; r++) { const q = clone(t); for (let s = 1; s <= 6; s++) q.slots[s] = clone(t.slots[(s - 1 + r) % 6 + 1]); out.push({key: `rotate by ${r}`, team: q}); }
      return out; },
    libero(t) { const out = [], mem = members(t);
      for (const id of LIS) { if (t.libero && id === t.libero.id) continue; if (mem.filter(x => !t.libero || x !== t.libero.id).map(base).includes(base(id))) continue; const q = clone(t); q.libero = build(id); out.push({key: `libero ${nm(id)}`, team: q}); }
      for (const r of ['MB', 'WS', 'OP', 'S']) if (r !== t.liberoFor) { const q = clone(t); q.liberoFor = r; out.push({key: `libero for ${r}`, team: q}); }
      return out; },
    memory(t) { const out = [], ins = subIn(t);
      const ps = [...Object.values(t.slots), ...t.bench.filter(p => ins.has(p.id)), ...(t.libero ? [t.libero] : [])];
      for (const p of ps) for (const mid of MEMS[D.charById[p.id].pos] || []) { if (p.memory && p.memory.id === mid) continue; const q = clone(t);
        for (const x of [...Object.values(q.slots), ...q.bench, q.libero]) if (x && x.id === p.id) x.memory = {id: mid, lv: 5};
        out.push({key: `memory ${nm(p.id)}: ${D.memById[mid].name}`, team: q}); }
      return out; },
    settings(t) { const out = [], ins = subIn(t), endIds = [...Object.values(t.slots).map(p => p.id).filter(id => !(t.subs || []).some(x => +x.out === id)), ...ins];
      for (const {id: c} of D.coaches) if (c !== t.coach.id && (pool !== 'g' || !(HFH.GL_MISSING_COACH || {})[c])) {   // 24.12.2026: with 'g' only the coaches Global has; Takeda (8) was missing for Japan
        const q = clone(t); q.coach.id = c; out.push({key: `coach ${c}`, team: q}); }
      for (const id of [...endIds, 'random']) if (String(t.coach.target) !== String(id)) { const q = clone(t); q.coach.target = id; out.push({key: `coach target ${nm(+id) || id}`, team: q}); }
      for (const id of [...endIds, null]) if ((t.blockLead || null) !== id) { const q = clone(t); q.blockLead = id; out.push({key: `block leader ${nm(id)}`, team: q}); }
      // 23.12.2026: no step for the setter's place any more. The game always picks the setter itself (rule of 05.11.2026), so a team with a fixed
      // place cannot be built: ten meta teams found that way were up to 20 points too good or too bad
      if (t.setterSlot && t.setterSlot !== 'auto') { const q = clone(t); q.setterSlot = 'auto'; out.push({key: 'setter as in the game', team: q}); }
      for (const pol of ['smart', 'best']) if (t.attackPolicy !== pol) { const q = clone(t); q.attackPolicy = pol; out.push({key: `attack policy ${pol}`, team: q}); }
      if (side === 'a') { for (const id of [...endIds, null]) { const q = clone(t); q.opening = id ? [id, id, id, id] : []; if (JSON.stringify(q.opening) !== JSON.stringify(t.opening || [])) out.push({key: `opening ${nm(id)}`, team: q}); } }
      return out; },
    // 08.12.2026: Lineup Specialty (the engine counts the tags; 'auto' takes the biggest count) and, for the defense, Auto Switch
    spec(t) { const out = [];
      for (const k of ['auto', 'receive', 'power', 'quick', 'block']) if ((t.specialty || 'auto') !== k && (k === 'auto' || specCnt(t, k) >= (k === 'receive' ? 5 : 4))) { const q = clone(t); q.specialty = k; out.push({key: `specialty ${k}`, team: q}); }
      if (side === 'd') { const q = clone(t); q.autoSwitch = !t.autoSwitch; out.push({key: `auto switch ${q.autoSwitch ? 'on' : 'off'}`, team: q}); }
      return out; },
    // attack only: a sub goes away (either player stays), comes at another rally, or a new sub is added
    subs(t) { const out = []; if (side !== 'a') return out; const mem = members(t);
      for (const x of t.subs) { const o = +x.out, i = +x.in;
        { const q = clone(t); q.subs = q.subs.filter(y => +y.in !== i); const s = Object.keys(q.slots).find(k => q.slots[k].id === o), bi = q.bench.findIndex(p => p.id === i);
          const tmp = q.slots[s]; q.slots[s] = q.bench[bi]; q.bench[bi] = tmp; out.push({key: `no sub: ${nm(i)} starts (${nm(o)} on the bench)`, team: q}); }
        { const q = clone(t); q.subs = q.subs.filter(y => +y.in !== i); out.push({key: `no sub: ${nm(o)} stays (${nm(i)} on the bench)`, team: q}); }
        for (const r of [1, 2, 3]) if (r !== x.afterRally) { const q = clone(t); q.subs.find(y => +y.in === i).afterRally = r; out.push({key: `sub ${nm(o)}>${nm(i)} after rally ${r}`, team: q}); } }
      if (t.subs.length < 4) for (const s in t.slots) { const occ = t.slots[s].id; if (t.subs.some(x => +x.out === occ)) continue;
        // a new starter who goes out after rally 1 for the present player
        for (const id of NONLI) { if (mem.includes(id)) continue; if (t.bench.length >= 6 && !t.bench.some(p => !subIn(t).has(p.id))) continue; const q = clone(t);
          if (q.bench.length >= 6) { const d = q.bench.findIndex(p => !subIn(q).has(p.id)); q.bench.splice(d, 1); }
          q.bench.push(q.slots[s]); q.slots[s] = build(id); q.subs.push({afterRally: 1, out: id, in: occ}); out.push({key: `new sub on ${s}: ${nm(id)} starts, ${nm(occ)} after rally 1`, team: q}); }
        // a pure bench player comes in for him
        for (const b of t.bench.filter(p => !subIn(t).has(p.id))) for (const r of [1, 2]) { const q = clone(t); q.subs.push({afterRally: r, out: occ, in: b.id}); out.push({key: `new sub on ${s}: ${nm(b.id)} for ${nm(occ)} after rally ${r}`, team: q}); } }
      // 14.12.2026 (Emder): chain, a player who came in goes out again for a pure bench player one or two rallies later
      if (t.subs.length < 4) for (const x of t.subs) { const i = +x.in; if (t.subs.some(y => +y.out === i)) continue;
        for (const b of t.bench.filter(p => !subIn(t).has(p.id))) for (const r of [x.afterRally + 1, x.afterRally + 2]) { const q = clone(t); q.subs.push({afterRally: r, out: i, in: b.id});
          out.push({key: `chain: ${nm(b.id)} for ${nm(i)} after rally ${r}`, team: q}); } }
      // 14.12.2026 (Emder): a player who comes in only helps with his first-spike bonuses (Tanaka S1/S4 and the like) when he gets the
      // ball. So every sub move is also tried with the incoming player as forced attacker (opening): he takes the spikes while he is on court.
      const twins = [];
      for (const c of out) { const before = new Set((t.subs || []).map(y => y.in + '>' + y.out + '@' + y.afterRally));
        for (const y of c.team.subs || []) { if (before.has(y.in + '>' + y.out + '@' + y.afterRally)) continue; const id = +y.in;
          if ((c.team.opening || []).every(z => +z === id) && (c.team.opening || []).length) continue;
          const q = clone(c.team); q.opening = [id, id, id, id, id]; twins.push({key: c.key + ` + ${nm(id)} as forced attacker`, team: q}); } }
      return out.concat(twins); }
  };

  // ---- worker pool ----
  const ws = Array.from({length: NW}, () => new Worker(__filename));
  for (const w of ws) w.postMessage({opps: oppTeams});
  let jobId = 0; const waiting = new Map(), queue = [], idle = ws.slice();
  const pump = () => { while (idle.length && queue.length) { const w = idle.pop(), j = queue.shift(); w.cur = j.k; w.postMessage(j); } };
  ws.forEach(w => w.on('message', r => { const f = waiting.get(r.k); waiting.delete(r.k); idle.push(w); pump(); f(r); }));
  ws.forEach(w => w.on('error', e => { log('worker error ' + (e && e.stack || e)); const f = waiting.get(w.cur); if (f) { waiting.delete(w.cur); f({win: -1, mg: -99}); } }));
  // the matches of a team are split over the workers per chunk of seeds
  const evalTeam = (team, per, seed) => { const CH = Math.max(1, Math.ceil(per / Math.min(per, 4))), parts = [];
    for (let o = 0; o < per; o += CH) { const n = Math.min(CH, per - o), k = ++jobId; parts.push(new Promise(res => { waiting.set(k, r => res({r, n})); queue.push({k, side, team, per: n, seed: seed + o}); })); }
    pump(); return Promise.all(parts).then(a => { let w = 0, m = 0, n = 0; for (const x of a) { w += x.r.win * x.n; m += x.r.mg * x.n; n += x.n; } return {win: w / n, mg: m / n}; }); };

  (async () => {
    const t0 = Date.now(), mins = () => ((Date.now() - t0) / 60000).toFixed(1) + ' min';
    log(`\n=== ${new Date().toISOString()} ${tag}: side ${side}, pool ${pool}, engine ${HFH.VERSION}, ${oppTeams.length} opponents, P ${P1}/${P2}/${P3}`);
    log('opponents: ' + oppArg); log('start: ' + show(cur) + ' || specialty ' + (cur.specialty || 'auto'));
    if (!valid(cur)) log('WARNING: start team not valid');
    let curV = await evalTeam(cur, P3, 9000); log(`start value: ${(curV.win * 100).toFixed(1)} % (margin ${curV.mg.toFixed(2)})`);
    const save = () => fs.writeFileSync(`${OUT}/${tag}.json`, JSON.stringify({tag, side, pool, win: curV.win, team: cur}));
    // stage 1 as a race on the point margin (same seeds for all, so no base team needed): PA matches per opponent for all, PB more for the best KA
    const PA = Math.max(4, Math.round(P1 / 2)), PB = P1 * 2 - PA, KA = +(process.env.KA || 120);
    const race = async c => { const rA = await Promise.all(c.map(x => evalTeam(x.team, PA, 1000))); c.forEach((x, i) => { x.s1 = x.sA = rA[i].mg; });
      const keep = c.slice().sort((x, y) => y.sA - x.sA).slice(0, Math.max(KA, K2)); if (keep.length === c.length && c.length <= K2) return keep;
      const rB = await Promise.all(keep.map(x => evalTeam(x.team, PB, 1000 + PA))); keep.forEach((x, i) => { x.s1 = (x.sA * PA + rB[i].mg * PB) / (PA + PB); });
      return keep.sort((x, y) => y.s1 - x.s1); };
    // two player swaps at once, from the best single swaps of the race (a single swap may break the specialty, the pair must keep it)
    const pairs = async () => { const sg = moves.player(cur).filter(x => valid0(x.team) && Object.values(cur.slots).some(p => p.id === x.occ));
      const best = (NEWST ? (await select(sg, Math.min(NSEL, FIRST * 4))).order : await race(sg)).slice(0, +(process.env.KP || 30)), out = [];
      for (let i = 0; i < best.length; i++) for (let j = i + 1; j < best.length; j++) { const a = best[i], b = best[j]; if (a.occ === b.occ || a.id === b.id || base(a.id) === base(b.id)) continue;
        const q = clone(a.team), p = build(b.id); for (const s in q.slots) if (q.slots[s].id === b.occ) q.slots[s] = p; rename(q, b.occ, b.id);
        out.push({key: `pair ${nm(a.occ)} -> ${nm(a.id)} + ${nm(b.occ)} -> ${nm(b.id)}`, team: q}); }
      return out; };
    const stage = async c => {
      const top = (await race(c)).slice(0, K2);
      const b2 = await evalTeam(cur, P2 * 2, 3000), r2 = await Promise.all(top.map(x => evalTeam(x.team, P2, 3000)));
      top.forEach((x, i) => { x.s2 = r2[i].mg - b2.mg; });
      const fin = top.slice().sort((x, y) => y.s2 - x.s2).slice(0, K3);
      const b3 = await evalTeam(cur, P3, 6000), r3 = await Promise.all(fin.map(x => evalTeam(x.team, P3, 6000)));
      fin.forEach((x, i) => { x.w3 = r3[i].win - b3.win; x.m3 = r3[i].mg - b3.mg; x.v3 = r3[i]; });
      return fin.sort((x, y) => y.w3 - x.w3); };
    // 16.12.2026 (Emder: "kannst du die Suche für die Teams verbessern?"): stage as a race with a seed cache, like the CC search
    // (hfh-sim-repo tools/teamsearch/race.js). Measured (best JP attack team, top 5 defenses, 2000 seeds x 5 opponents): the win
    // rate of one team over 120 matches per opponent scatters by +-2.5 points and the paired difference of two near teams by
    // 2.2-2.8 points, so the old rule (the best of K3 finalists is taken from +2.5 points at P3 matches) took a random move in
    // about 4 of 10 steps with nothing to find (light settings of tier3peak.js), and still in about 1 of 8 at P3 = 300.
    //  1. selection on the point margin: all moves FIRST seeds, doubled up to NSEL; a move is dropped when its paired margin
    //     difference to the current team plus ZE standard errors is below 0, and at most the best third goes on
    //  2. acceptance on fresh seeds (not seen by the selection), doubled up to FMAX: taken only when the win rate is better
    //     by more than MINW and by Z standard errors, and the margin is better; dropped as soon as it can no longer be
    // Every seed of every team is cached (the current team is played once per change). OLDSTAGE=1 = the stage of 08.12.
    const NEWST = !process.env.OLDSTAGE, FIRST = +(process.env.FIRST || 4), NSEL = +(process.env.NSEL || Math.max(64, P2)), FMIN = +(process.env.FMIN || 64), FMAX = +(process.env.FMAX || 8 * P3);
    const MINW = +(process.env.MINW || 0.01), Z = +(process.env.Z || 1.64), ZE = +(process.env.ZE || 3), RATE = +(process.env.RATE || 3), K0 = 4;
    const cache = new Map(); let played = 0;
    const ent = t => { const k = JSON.stringify(t); let e = cache.get(k); if (!e) { e = {w: [], m: []}; cache.set(k, e); } return e; };
    const ensure = async (teams, n) => { const need = [], seen = new Set();
      for (const t of teams) { const e = ent(t); if (seen.has(e) || e.w.length >= n) continue; seen.add(e); need.push([t, e]); }
      if (!need.length) return;
      const total = need.reduce((s, x) => s + n - x[1].w.length, 0), ch = Math.max(1, Math.min(16, Math.ceil(total / (NW * 3)))), parts = [];
      for (const [t, e] of need) for (let a = e.w.length; a < n; a += ch) { const b = Math.min(n, a + ch), k = ++jobId; parts.push(new Promise(res => { waiting.set(k, r => res([e, a, r])); queue.push({k, side, team: t, rng: [a, b]}); })); }
      pump(); const res = await Promise.all(parts); res.sort((x, y) => x[1] - y[1]);
      for (const [e, a, r] of res) { if (!r.w) { e.bad = true; continue; } if (a === e.w.length) { e.w.push(...r.w); e.m.push(...r.m); } }
      played += total * oppTeams.length; };
    const pd = (eb, e, f, a, b) => { const n = b - a; let s = 0, q = 0; for (let i = a; i < b; i++) { const d = e[f][i] - eb[f][i]; s += d; q += d * d; } const d = s / n, v = n > 1 ? Math.max(0, (q - n * d * d) / (n - 1)) : 0; return {d, v, se: Math.sqrt(v / n)}; };
    // selection: returns the moves in order (the best first; a move dropped earlier stands behind the ones dropped later)
    const select = async (c, nsel) => { const eb = ent(cur), seen = new Set([JSON.stringify(cur)]); let S = c.filter(x => { const k = JSON.stringify(x.team); if (seen.has(k)) return false; seen.add(k); return true; }), n = FIRST, out = []; const C0 = S.length, CAP0 = +(process.env.CAP0 || FIRST);
      const rounds = [];
      for (;;) { await ensure([cur, ...S.map(x => x.team)], n);
        S = S.filter(x => !ent(x.team).bad); if (!S.length) break;
        for (const x of S) { const t = pd(eb, ent(x.team), 'm', 0, n); x.dm = t.d; x.vm = t.v; x.n = n; }
        S.sort((x, y) => y.dm - x.dm); rounds.push(S.length + '@' + n);
        const vp = S.reduce((a, x) => a + x.vm, 0) / S.length, alive = x => x.dm + ZE * Math.sqrt((x.vm * (n - 1) + vp * K0) / (n - 1 + K0) / n) >= 0;
        const keep = S.filter(alive); out = S.filter(x => !alive(x)).concat(out); S = keep;
        if (S.length <= 1 || n >= nsel) break;
        // at most a third of all moves goes on per doubling from the first look on (CAP0 = FIRST), like the old stage 1 (which kept 60 of all moves after 6 seeds)
        if (n >= CAP0) { const k = Math.max(1, Math.ceil(C0 / Math.pow(RATE, Math.round(Math.log2(n / CAP0)) + 1))); out = S.slice(k).concat(out); S = S.slice(0, k); }
        n = Math.min(nsel, n * 2); }
      return {alive: S, order: S.concat(out), rounds: rounds.join(' ')}; };
    const stageNew = async c => { const sel = await select(c, NSEL), best = sel.alive[0], eb = ent(cur);
      if (!best || !(best.dm > 0)) return {fin: [], note: `${sel.rounds}; nothing can beat the current team` + (sel.order[0] ? ` (best: ${sel.order[0].key}, margin ${sel.order[0].dm >= 0 ? '+' : ''}${sel.order[0].dm.toFixed(2)} at ${sel.order[0].n})` : '')};
      const e = ent(best.team), n0 = best.n;
      for (let f = Math.max(n0, FMIN); ; f = Math.min(FMAX, f * 2)) { const m = n0 + f; await ensure([cur, best.team], m);
        const w = pd(eb, e, 'w', n0, m), g = pd(eb, e, 'm', n0, m); best.w3 = w.d; best.m3 = g.d; best.se = w.se; best.f = f;
        const mean = a => a.reduce((s, x) => s + x, 0) / a.length; best.v3 = {win: mean(e.w.slice(0, m)), mg: mean(e.m.slice(0, m))};
        if (w.d >= MINW && w.d > Z * w.se && g.d > 0) { best.ok = true; break; }
        if (w.d + Z * w.se < MINW || g.d + Z * g.se < 0 || f >= FMAX) break; }
      return {fin: [best], note: `${sel.rounds} | fresh ${best.f}: ${(best.w3 * 100).toFixed(1)} pts ±${(best.se * 100).toFixed(1)}`}; };
    while (SPEC && !specOk(cur)) {
      const n = specCnt(cur, SPEC), c = [...moves.player(cur), ...moves.bench(cur), ...moves.libero(cur)].filter(x => valid0(x.team) && specCnt(x.team, SPEC) > n);
      if (!c.length) { log('no way to specialty ' + SPEC); process.exit(1); }
      const fin = await stage(c), best = fin[0];
      cur = best.team; curV = best.v3; log(`to ${SPEC} (${n} -> ${specCnt(cur, SPEC)}): ${best.key} ${(best.w3 * 100).toFixed(1)} pts, now ~${(curV.win * 100).toFixed(1)} %  ${mins()}
  ${show(cur)}`); save();
    }
    for (let sweep = 1; sweep <= SWEEPS; sweep++) {
      let any = false;
      for (const g of (process.env.GRP || 'player,bond,pair,bench,place,libero,memory,settings,spec,subs').split(',')) {
        // repeat a group while it still finds something (at most 4 times)
        for (let rep = 0; rep < 4; rep++) {
          const c = (g === 'pair' ? await pairs() : moves[g](cur)).filter(x => valid(x.team)); if (!c.length) break;
          const st = NEWST ? await stageNew(c) : {fin: await stage(c)}, fin = st.fin;
          log(`sweep ${sweep} ${g}${rep ? ' #' + (rep + 1) : ''}: ${c.length} candidates, ${mins()}; ${st.note ? st.note + '; ' : ''}best: ` + fin.slice(0, 3).map(x => `${x.key} ${(x.w3 * 100).toFixed(1)} pts (margin ${x.m3 >= 0 ? '+' : ''}${x.m3.toFixed(2)})`).join(' ; '));
          const best = fin[0];
          if (best && (NEWST ? best.ok : best.w3 >= MIN && best.m3 > 0)) { cur = best.team; curV = best.v3; any = true; log(`  -> taken: ${best.key}  now ~${(best.v3.win * 100).toFixed(1)} %\n  ${show(cur)}`); save(); }
          else break;
        }
      }
      if (!any) { log(`sweep ${sweep}: nothing better, done`); break; }
    }
    // 21.11.2026 (Emder): only bench players with a use stay. A pure bench player goes when not one match changes without him (same seeds).
    { const ins = subIn(cur), b0 = await evalTeam(cur, P1 * 2, 1000);
      for (const b of cur.bench.filter(p => !ins.has(p.id))) { const q = clone(cur); q.bench = q.bench.filter(p => p.id !== b.id); const r = await evalTeam(q, P1 * 2, 1000);
        if (r.win === b0.win && r.mg === b0.mg) { cur = q; log('bench: ' + nm(b.id) + ' does nothing, removed'); } } }
    if (NEWST) log(`race cache: ${cache.size} teams, ${played} matches played`);
    const fv = await evalTeam(cur, +(process.env.PFIN || 600), 20000);
    log(`final (600 matches per opponent, new seeds): ${(fv.win * 100).toFixed(1)} %  ${mins()}\n${show(cur)}`);
    curV = fv; save(); process.exit(0);
  })();
}
