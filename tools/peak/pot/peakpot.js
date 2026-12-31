// 18.12.2026 (Emder: "Potential Guide ist nicht in CC und Peak unterteilt, das kann sich ganz stark unterscheiden"): the Peak potential
// guide again with the current Peak engine (window.PEAK_POT -> peak/peak-pot-data.js, shown by peak/peak-pot.js and pot/app.js).
// Old guide (12.11.2026, 4.63.125): every Global card on its position's spot in ONE best Global meta team.
// New (Emder's rule "a card only in its own best team"): Peak has no own best team per card yet, so a card plays in the best meta
// teams of its region that already use it (the best attack team with it vs the top 5 defenses, the best defense team with it vs
// the top 5 attacks). Only a card that no meta team uses goes on its position's spot in the best meta team (as before, marked "sd").
// Value = point difference per set from his team's view (Peak set to 5, Quick Win at rating x1.15 counts 5:0), paired seeds.
// Search like the CC guide (tools/potguide/eval.js in the simulator): 4-set, 2-set bonus, slot I, II, IV, VI, 4-set again, then
// 6 more rolls per substat. f4..fVI: [option, distance to the best, its standard error] like the old file.
// usage: ROLES=roles.json node peakpot.js <shard> <shards> <seeds per opponent> [out.json]   (ONLY=id,id); then mkdata.js
const fs = require('fs'), path = require('path');
process.env.LIVE = process.env.LIVE || '../../peak';
const {HFH, D, M, CHEER} = require('../harness9.js')();
const [shard, shards, NS, outPath] = [+(process.argv[2] || 0), +(process.argv[3] || 1), +(process.argv[4] || 10), process.argv[5] || path.join(__dirname, 'pk' + (+(process.argv[2] || 0)) + '.json')];
const ONLY = process.env.ONLY ? process.env.ONLY.split(',').map(Number) : null;
const ROLES = JSON.parse(fs.readFileSync(process.env.ROLES || path.join(__dirname, 'roles.json'), 'utf8'));
const clone = o => JSON.parse(JSON.stringify(o));
const wc = t => Object.assign({}, t, {cheer: CHEER});
const isGl = id => HFH.isGlobal ? !!HFH.isGlobal(id) : true;
const baseName = n => String(n).replace(/\s*\(.*\)\s*$/, '').trim();
// ranking of the pool like the page (topOf in teamvid/lib.js): attack teams by mean win rate against all defenses and vice versa
const cell = {}; for (const r of M.res) cell[r[0] + ':' + r[1]] = r[2];
const ok = (x, gl) => !x.hist && (gl ? x.global : true);   // Global cards play in Global teams, JP cards in every team (JP has all cards)
function ranked(side, gl) {
  const ai = M.atk.map((x, i) => i).filter(i => ok(M.atk[i], gl)), dj = M.def.map((x, j) => j).filter(j => ok(M.def[j], gl));
  const allA = M.atk.map((x, i) => i).filter(i => !M.atk[i].hist), allD = M.def.map((x, j) => j).filter(j => !M.def[j].hist);
  return side === 'a' ? ai.map(i => ({x: M.atk[i], v: allD.reduce((s, j) => s + (cell[i + ':' + j] || 0), 0) / allD.length})).sort((p, q) => q.v - p.v)
    : dj.map(j => ({x: M.def[j], v: 1 - allA.reduce((s, i) => s + (cell[i + ':' + j] || 0), 0) / allA.length})).sort((p, q) => q.v - p.v);
}
const inTeam = (t, id) => [...Object.values(t.slots), t.libero, ...(t.bench || [])].some(p => p && p.id === id);
// a card counts as playing in a team only when he is on court for most of the match: a starter who is subbed out after rally 1-2
// (the Peak "starter trick", e.g. Kageyama Jazz in the Global attack team) or a bench card nobody subs in hardly plays -> his
// potentials barely change anything there, so such a team does not count for him.
const active = (t, id) => (t.libero && t.libero.id === id) || (Object.values(t.slots).some(p => p && p.id === id) && !(t.subs || []).some(s => s.out === id && +s.afterRally <= 2))
  || ((t.bench || []).some(p => p && p.id === id) && (t.subs || []).some(s => s.in === id));
const meOf = (t, id) => (t.libero && t.libero.id === id && t.libero) || Object.values(t.slots).find(p => p && p.id === id) || (t.bench || []).find(p => p && p.id === id);
// a card no meta team uses: on the spot of the first court player with his position in the best team (no second version of him)
function placeIn(team, c) {
  const t = clone(team), bn = baseName(c.name);
  if (c.pos === 'Li') { t.libero = clone(M.builds[c.id] || {id: c.id, lv: 80}); return t; }
  const k = Object.keys(t.slots).find(s => D.charById[t.slots[s].id].pos === c.pos) || Object.keys(t.slots)[0];
  const old = t.slots[k].id; t.slots[k] = clone(M.builds[c.id] || {id: c.id, lv: 80, skill: {S1: 3, S2: 3, S3: 3, S4: 5}});
  t.subs = (t.subs || []).filter(s => s.out !== old && s.in !== old && s.out !== c.id && s.in !== c.id);
  t.bench = (t.bench || []).filter(p => p && p.id !== c.id);
  for (const s of Object.keys(t.slots)) if (s !== k && baseName(D.charById[t.slots[s].id].name) === bn) return null;
  return t;
}
function contexts(c) {
  const gl = isGl(c.id), A = ranked('a', gl), Dd = ranked('d', gl);
  const oppD = ranked('d', gl).slice(0, 5).map(q => q.x.team), oppA = ranked('a', gl).slice(0, 5).map(q => q.x.team);
  const a = A.find(q => active(q.x.team, c.id)), d = Dd.find(q => active(q.x.team, c.id));
  const ctx = [];
  if (a) ctx.push({side: 'a', team: clone(a.x.team), opp: oppD.filter(o => o !== a.x.team), own: true});
  if (d) ctx.push({side: 'd', team: clone(d.x.team), opp: oppA.filter(o => o !== d.x.team), own: true});
  if (!ctx.length) {
    const ta = placeIn(A[0].x.team, c) || placeIn(A[1].x.team, c), td = placeIn(Dd[0].x.team, c) || placeIn(Dd[1].x.team, c);
    if (ta) ctx.push({side: 'a', team: ta, opp: oppD, own: false});
    if (td) ctx.push({side: 'd', team: td, opp: oppA, own: false});
  }
  // st: a meta team has him only as a starter trick or unused on the bench
  return {gl, ctx, st: !a && !d && [...A, ...Dd].some(q => inTeam(q.x.team, c.id))};
}
const rate = T => { let s = 0; for (const p of [...Object.values(T.slots), T.libero].filter(Boolean)) s += HFH.rating(p, {collLv: 5}).total; return s + HFH.bondRating(T).total + HFH.cheerRating(CHEER, T) + (HFH.coachRating(T.coach) || 0) + HFH.schoolRating(T).total; };
// seeds per opponent: NS, twice as many for SP, UR and SSR (like the old guide: 200 / 100 matches per build)
let SEEDS = [];
const seedsFor = c => Array.from({length: ['SP', 'UR', 'SSR'].includes(c.rarity) ? 2 * NS : NS}, (_, i) => 1000 + i * 7919);
// per-match point differences (his team's view) for one build, in a fixed order: context, opponent, seed
function play(ctx, c, pot, seeds = SEEDS) {
  const out = [];
  for (const x of ctx) {
    const t = clone(x.team); meOf(t, c.id).pot = pot; const T = wc(t), rt = rate(t);
    for (const o of x.opp) {
      const O = wc(o), ro = rate(o);
      const qa = x.side === 'a' ? rt >= ro * 1.15 : ro >= rt * 1.15;   // Quick Win of the attacker
      for (const seed of seeds) {
        if (qa) { out.push(x.side === 'a' ? 5 : -5); continue; }
        const r = x.side === 'a' ? new HFH.PvP(D, T, O, M.rules, seed).run() : new HFH.PvP(D, O, T, M.rules, seed).run();
        const d = r.score[0] - r.score[1]; out.push(x.side === 'a' ? d : -d);
      }
    }
  }
  return out;
}
const mean = a => a.reduce((s, v) => s + v, 0) / a.length;
const seOf = (a, b) => { const d = a.map((v, i) => v - b[i]), m = mean(d); return Math.sqrt(d.reduce((s, v) => s + (v - m) ** 2, 0) / (d.length - 1) / d.length); };
const r3 = v => Math.round(v * 1000) / 1000;
const GROUP = {Power: ['Status EnH.', 'Morale Surge', 'Power Vibe', 'Power Rise'], Quick: ['Rapid Quick Attack', 'Sharp Sense'], Set: ['Precise Set', 'Precise Serve', 'Setter Dump'], Block: ['Precise Block', 'Block Movement'], Receive: ['Assist Receive', 'Supreme Receive']};
const GROUPS2 = Object.assign({}, GROUP, {Awareness: ['Awareness EnH.'], Reflex: ['Forceful Guard']});
const BONUS2 = s => Object.keys(GROUPS2).find(g => GROUPS2[g].includes(s));
const rep2 = (bonus, not) => (GROUPS2[bonus] || []).find(s => s !== not);
// candidates per role: the same lists as the CC guide (eval.js R), Peak adds Receive/Block on IV for attackers
const R = {
  power: {k: 'Power', four: GROUP.Power, two: ['Power', 'Awareness', 'Reflex'], II: ['Strength', 'Awareness', 'Power'], IV: ['Spirit', 'Reflex', 'Receive', 'Block'], VI: ['AtkTech', 'Power'], subs: ['Strength', 'PowerPct', 'PowerFlat', 'AtkTech', 'Awareness', 'Spirit', 'Reflex'], rolls: {Strength: 10, PowerPct: 8, PowerFlat: 6, AtkTech: 6, Awareness: 6, ReceivePct: 2, ServePct: 2, BlockPct: 2, SaveFlat: 2}},
  quick: {k: 'Quick', four: ['Rapid Quick Attack', 'Sharp Sense', 'Awareness EnH.'], two: ['Quick', 'Awareness', 'Reflex'], II: ['Strength', 'Awareness', 'Quick'], IV: ['Spirit', 'Reflex', 'Receive', 'Block'], VI: ['AtkTech', 'Quick'], subs: ['Strength', 'QuickPct', 'QuickFlat', 'AtkTech', 'Awareness', 'Spirit', 'Reflex'], rolls: {Strength: 10, QuickPct: 8, QuickFlat: 6, AtkTech: 6, Awareness: 6, ReceivePct: 2, ServePct: 2, BlockPct: 2, SaveFlat: 2}},
  block: {k: 'Block', four: ['Block Movement', 'Precise Block', 'Forceful Guard'], two: ['Block', 'Reflex', 'Quick'], II: ['Strength', 'Awareness', 'Quick', 'Serve'], IV: ['Block', 'Spirit', 'Reflex'], VI: ['Block', 'DefTech'], subs: ['Spirit', 'BlockPct', 'BlockFlat', 'DefTech', 'Reflex'], rolls: {Spirit: 8, BlockPct: 8, BlockFlat: 6, DefTech: 6, Reflex: 6, QuickPct: 4, ServePct: 2, ReceivePct: 2, SaveFlat: 2}},
  receive: {k: 'Receive', four: ['Assist Receive', 'Supreme Receive', 'Forceful Guard'], two: ['Receive', 'Reflex'], II: ['Strength', 'Awareness', 'Set', 'Serve'], IV: ['Receive', 'Spirit', 'Reflex'], VI: ['Receive', 'DefTech'], subs: ['Spirit', 'ReceivePct', 'ReceiveFlat', 'DefTech', 'Reflex'], rolls: {Spirit: 8, ReceivePct: 8, ReceiveFlat: 6, DefTech: 6, Reflex: 6, SetPct: 4, ServePct: 2, SavePct: 2, BlockFlat: 2}},
  set: {k: 'Set', four: ['Precise Set', 'Precise Serve', 'Setter Dump'], two: ['Set', 'Awareness', 'Power'], II: ['Set', 'Strength', 'Awareness', 'Serve'], IV: ['Spirit', 'Reflex', 'Block', 'Receive'], VI: ['Set', 'AtkTech'], subs: ['Strength', 'SetPct', 'SetFlat', 'AtkTech', 'Awareness'], rolls: {Strength: 8, SetPct: 8, SetFlat: 6, AtkTech: 6, Awareness: 6, ServePct: 4, BlockPct: 2, ReceivePct: 2, SaveFlat: 2}},
  serve: {k: 'Serve', four: ['Precise Serve', 'Awareness EnH.', 'Precise Set'], two: ['Awareness', 'Set', 'Power'], II: ['Serve', 'Strength', 'Awareness'], IV: ['Spirit', 'Reflex', 'Receive', 'Block'], VI: ['Serve', 'AtkTech'], subs: ['Strength', 'ServePct', 'ServeFlat', 'AtkTech', 'Awareness'], rolls: {Strength: 8, ServePct: 8, ServeFlat: 6, AtkTech: 6, Awareness: 6, SetPct: 4, BlockPct: 2, ReceivePct: 2, SaveFlat: 2}}
};
R.dump = Object.assign({}, R.set, {four: ['Setter Dump', 'Precise Set', 'Precise Serve']});
const START = {power: ['Status EnH.', 'Power', 'Strength', 'Spirit', 'AtkTech'], quick: ['Sharp Sense', 'Quick', 'Strength', 'Spirit', 'AtkTech'], block: ['Block Movement', 'Block', 'Strength', 'Block', 'Block'],
  receive: ['Assist Receive', 'Receive', 'Strength', 'Receive', 'Receive'], set: ['Precise Set', 'Set', 'Set', 'Spirit', 'Set'], dump: ['Setter Dump', 'Set', 'Set', 'Spirit', 'Set'], serve: ['Precise Serve', 'Awareness', 'Serve', 'Spirit', 'Serve']};
function search(c) {
  const role = ROLES[c.id] || (c.pos === 'Li' ? 'receive' : c.pos === 'MB' ? 'block' : c.pos === 'S' ? 'set' : 'power'), r = R[role];
  const {gl, ctx, st: trick} = contexts(c); if (!ctx.length) throw new Error('no team');
  SEEDS = seedsFor(c);
  const cache = new Map(), log = [];
  const cfgOf = x => ({set4: x.s4, set2: x.s2, I: x.I, II: x.II, IV: x.IV, VI: x.VI, lvl: 12, rolls: Object.assign({}, r.rolls, x.extra || {})});
  const val = x => { const k = JSON.stringify(cfgOf(x)); if (!cache.has(k)) cache.set(k, play(ctx, c, cfgOf(x))); return cache.get(k); };
  const st = START[role], slotIOpts = (s4, s2) => { const a = HFH.setStat(s4), b = HFH.setStat(s2); return a === b ? [a] : [a, b]; };
  let cur = {s4: st[0], s2: rep2(st[1], st[0]), I: null, II: st[2], IV: st[3], VI: st[4]};
  const fixI = x => { const o = slotIOpts(x.s4, x.s2); if (!o.includes(x.I)) x.I = o.includes(r.k) ? r.k : o[0]; return x; };
  const apply4 = (x, s) => { x.s4 = s; let s2 = rep2(BONUS2(x.s2), s); if (!s2) for (const b of r.two) { s2 = rep2(b, s); if (s2) break; } x.s2 = s2; return x; };
  fixI(cur);
  const step = (name, opts, apply) => {
    const res = opts.map(o => { const x = fixI(apply(Object.assign({}, cur), o)); const a = val(x); return {o, a, v: mean(a), x}; }).sort((p, q) => q.v - p.v);
    log.push({step: name, res: res.map(q => [q.o, r3(q.v - res[0].v), r3(q === res[0] ? 0 : seOf(q.a, res[0].a))])});
    cur = res[0].x; return res;
  };
  step('set4', r.four, apply4);
  step('set2', r.two.filter(b => rep2(b, cur.s4)), (x, b) => { x.s2 = rep2(b, x.s4); return x; });
  const optsI = slotIOpts(cur.s4, cur.s2); if (optsI.length > 1) step('I', optsI, (x, s) => { x.I = s; return x; });
  step('II', r.II, (x, s) => { x.II = s; return x; });
  step('IV', r.IV, (x, s) => { x.IV = s; return x; });
  step('VI', r.VI, (x, s) => { x.VI = s; return x; });
  step('set4b', r.four, apply4);
  const best = val(cur);
  // without potentials (gain of the whole build)
  const none = play(ctx, c, null);
  const subs = r.subs.map(k => { const a = val(Object.assign({}, cur, {extra: {[k]: (r.rolls[k] || 0) + 6}})); return [k, r3((mean(a) - mean(best)) / 6 * 15), r3(seOf(a, best) / 6 * 15)]; }).sort((p, q) => q[1] - p[1]);
  // 2+2+2 (Emder 18.12.: "3 Sets, immer 2 mal, z. B. +45 % Power statt +30 %"): three different sets, no 4-set effect. One set
  // per kind of 2-set bonus mix (sets of the same group give the same bonus, the engine adds bonuses of different sets), slot I
  // keeps its stat when one of the three sets has it, the other slots and the substats stay as in the best build.
  const pool = r.two.map(b => GROUPS2[b] || []), combos = [];
  const pick = (gi, left, used) => { if (!left) { combos.push(used.slice()); return; } if (gi >= pool.length) return;
    for (let k = Math.min(left, pool[gi].length); k >= 0; k--) { used.push(...pool[gi].slice(0, k)); pick(gi + 1, left - k, used); used.splice(used.length - k, k); } };
  pick(0, 3, []);
  const t222 = combos.map(sets => {
    const stats = [...new Set(sets.map(s => HFH.setStat(s)))], I = stats.includes(cur.I) ? cur.I : stats.includes(r.k) ? r.k : stats[0];
    const cfg = {sets: Object.fromEntries(sets.map(s => [s, 2])), I, II: cur.II, IV: cur.IV, VI: cur.VI, lvl: 12, rolls: Object.assign({}, r.rolls)};
    const a = play(ctx, c, cfg); return [sets, I, r3(mean(a) - mean(best)), r3(seOf(a, best))];
  }).sort((p, q) => q[2] - p[2]);
  const last = n => { const s = [...log].reverse().find(x => x.step === n); return s ? s.res : null; };
  return {id: c.id, name: c.name, r: role, gl, n: best.length, sd: ctx.map(x => x.side).join(''), own: ctx.every(x => x.own), g: r3(mean(best) - mean(none)), gs: r3(seOf(best, none)),
    s4: cur.s4, s2: cur.s2, b2: BONUS2(cur.s2), I: cur.I, II: cur.II, IV: cur.IV, VI: cur.VI,
    st: trick || undefined, t222,
    f4: last('set4b') || last('set4'), f2: last('set2'), fI: last('I'), fII: last('II'), fIV: last('IV'), fVI: last('VI'), subs, cfgs: cache.size};
}
module.exports = {contexts, search, play, D, M, HFH};
if (require.main === module) {
  const chars = D.characters.filter((c, i) => (ONLY ? ONLY.includes(c.id) : i % shards === shard) && (ROLES[c.id] || ONLY));
  const out = fs.existsSync(outPath) ? JSON.parse(fs.readFileSync(outPath, 'utf8')) : {};
  for (const c of chars) {
    if (out[c.id] && !ONLY) continue;
    const t1 = Date.now();
    try { out[c.id] = search(c); } catch (e) { out[c.id] = {id: c.id, name: c.name, error: e.message}; }
    fs.writeFileSync(outPath, JSON.stringify(out));
    const o = out[c.id];
    console.log(`${c.id} ${c.name} ${o.r || ''} [${o.gl ? 'gl' : 'jp'} ${o.sd || ''}${o.own ? ' own' : ' spot'}] ${o.s4 || o.error} + ${o.b2 || ''} I ${o.I || ''} II ${o.II || ''} IV ${o.IV || ''} VI ${o.VI || ''} g ${o.g} (${o.cfgs} cfgs, ${((Date.now() - t1) / 1000).toFixed(0)} s)`);
  }
  console.log('done');
}
