// Test of hub/teamfit.js with a made-up match engine whose truth is known (22.12.2026). Run: node tools/hub/teamfit-test.cjs
// The engine below scores a team from its gear plus luck per seed, so the test knows what the search has to find:
// - the attacker (id 1) needs Strength and the 4-set "Power Rise", his best memory is 12; the setter (id 2) wants memory 21
// - gear of the blocker (id 3) changes nothing, so he must keep the general build and count as "not measurable"
// - inventory: the attacker's good pieces lie on the blocker; the search has to move them, and never hand out a piece twice
const assert = require('node:assert/strict');
const F = require('../../hub/teamfit.js');
const SETS = ['Status EnH.', 'Morale Surge', 'Power Vibe', 'Power Rise', 'Precise Serve', 'Precise Set', 'Setter Dump', 'Rapid Quick Attack', 'Sharp Sense', 'Awareness EnH.', 'Precise Block', 'Block Movement', 'Assist Receive', 'Supreme Receive', 'Forceful Guard'];
const SEC = ['Awareness', 'Reflex', 'Strength', 'Spirit', 'AtkTech', 'DefTech'], BASIC = ['Power', 'Quick', 'Set', 'Serve', 'Receive', 'Block', 'Save'];
const SUB = {flat: 24, pct: 2, Awareness: 1.6, Reflex: 1.6, Strength: 3.2, Spirit: 3.2, AtkTech: 1.2, DefTech: 1.2}, MAINVAL = {pct: 35, Awareness: 20, Strength: 40, Reflex: 20, Spirit: 40, AtkTech: 15, DefTech: 15, flat: 300};
const SET_MAIN = {'Status EnH.': 'Power', 'Morale Surge': 'Power', 'Power Vibe': 'Power', 'Power Rise': 'Power', 'Precise Serve': 'Set', 'Precise Set': 'Set', 'Rapid Quick Attack': 'Quick', 'Sharp Sense': 'Quick', 'Block Movement': 'Block', 'Forceful Guard': 'Block', 'Assist Receive': 'Receive', 'Supreme Receive': 'Receive', 'Precise Block': 'Block', 'Setter Dump': 'Set', 'Awareness EnH.': 'Quick'};
const HFH = {POT_SETS: SETS, POT_SEC: SEC, POT_BASIC: BASIC, POT_SLOTS: ['I', 'II', 'III', 'IV', 'V', 'VI'], POT_FLATSLOT: {I: true, III: true, V: true}, POT_FIXED: {III: 'Serve', V: 'Receive'},
  POT_MAIN: {I: ['Power', 'Quick', 'Set', 'Block', 'Receive'], II: ['Power', 'Quick', 'Set', 'Serve', 'Awareness', 'Strength'], IV: ['Block', 'Receive', 'Save', 'Reflex', 'Spirit'], VI: ['Power', 'Quick', 'Set', 'Block', 'Receive', 'Serve', 'Save', 'AtkTech', 'DefTech']},
  setStat: s => SET_MAIN[s] || 'Power',
  potMain: (st, lvl, flat) => (flat ? MAINVAL.flat : (MAINVAL[st] || MAINVAL.pct)) * (Math.max(0, Math.min(12, +lvl || 0)) + 3) / 15,
  potSubBase: k => { const m = String(k).match(/^(Serve|Block|Set|Quick|Power|Save|Receive)(Pct|Flat)$/); return m ? (m[2] === 'Pct' ? SUB.pct : SUB.flat) : (SUB[k] || 0); },
  baseStats: () => ({Power: 2000, Quick: 300, Set: 1500, Serve: 1800, Receive: 1700, Block: 1800, Save: 1500})};
HFH.potBuff = c => { if (!c) return {}; if (c.buff) return c.buff; const out = {}, add = (k, v) => { if (v) out[k] = (out[k] || 0) + v; };
  for (const slot of HFH.POT_SLOTS) { const st = slot === 'I' ? (c.I || HFH.setStat(c.set4 || c.set2)) : (HFH.POT_FIXED[slot] || c[slot]); if (!st) continue; const flat = !!HFH.POT_FLATSLOT[slot]; add(flat ? st + 'Flat' : SEC.includes(st) ? st : st + 'Pct', HFH.potMain(st, 12, flat)); }
  for (const [k, n] of Object.entries(c.rolls || {})) add(k, HFH.potSubBase(k) * n); return out; };
const setsOf = c => c.sets ? c.sets : Object.assign({}, c.set4 ? {[c.set4]: 4} : {}, c.set2 && c.set2 !== c.set4 ? {[c.set2]: 2} : {});
// luck per seed: the same for every variant of the team (that is what "paired" relies on), plus a little of its own
const rnd = s => { let x = Math.imul(s ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16; return (x >>> 0) / 4294967296; };
const hash = s => { let h = 7; for (let i = 0; i < s.length; i++) h = Math.imul(h, 31) + s.charCodeAt(i) | 0; return h; };
const MEMV = {11: 2, 12: 6, 13: 3, 21: 4, 22: 1, 31: 0, 32: 0};
function value(team) {
  let v = 100; const ps = [...Object.values(team.slots), team.libero].filter(Boolean);
  for (const p of ps) {
    const b = HFH.potBuff(p.pot), sets = p.pot ? setsOf(p.pot) : {};
    if (p.id === 1) { v += 0.25 * Math.min(110, b.Strength || 0) + 0.08 * Math.min(120, b.PowerPct || 0) + 0.1 * Math.min(40, b.AtkTech || 0); if ((sets['Power Rise'] || 0) >= 4) v += 6; if ((sets['Status EnH.'] || 0) >= 4) v += 2; }
    if (p.id === 2) v += 0.1 * Math.min(100, b.SetPct || 0);
    if (p.memory) v += (MEMV[p.memory.id] || 0) * (0.6 + 0.08 * (p.memory.lv || 5)) * (p.id === 3 ? 0 : 1);
  }
  return v;
}
HFH.Sim = class { constructor(D, team, cc, seed) { this.t = team; this.s = seed; }
  run() { const t = this.t, own = rnd(this.s ^ hash(JSON.stringify(t)));
    return {score: value(t) * (0.8 + 0.4 * rnd(this.s)) * (0.97 + 0.06 * own), per: [{id: 1, touches: 20, power: 80, acts: {spike: {n: 12}, serve: {n: 4}, receive: {n: 4}}}, {id: 2, touches: 12, power: 10, acts: {set: {n: 12}}}, {id: 3, touches: 6, power: 10, acts: {block: {n: 6}}}, {id: 4, touches: 0, power: 0, acts: {}}]}; } };
const guide = {1: {set4: 'Status EnH.', set2: 'Morale Surge', I: 'Power', II: 'Power', IV: 'Receive', VI: 'Power', lvl: 12, rolls: {PowerPct: 30, Strength: 6, AtkTech: 6, PowerFlat: 6}},
  2: {set4: 'Precise Set', set2: 'Precise Serve', I: 'Set', II: 'Set', IV: 'Spirit', VI: 'Set', lvl: 12, rolls: {SetPct: 30, Strength: 6, AtkTech: 6, SetFlat: 6}},
  3: {set4: 'Forceful Guard', set2: 'Precise Block', I: 'Block', II: 'Strength', IV: 'Spirit', VI: 'Block', lvl: 12, rolls: {Spirit: 30, DefTech: 6, BlockPct: 6, Reflex: 6}}};
const MEMS = {1: [11, 12, 13], 2: [21, 22], 3: [31, 32]};
const player = id => ({id, lv: 80, pot: null, memory: null});
const team = {slots: {1: player(1), 2: player(2), 3: player(3)}, libero: player(4), bench: []};
team.slots[1].memory = {id: 11, lv: 3}; team.slots[2].memory = {id: 22, lv: 5}; team.slots[3].memory = {id: 31, lv: 5};
// inventory: six strong attack pieces worn by the blocker, six weak ones on the attacker, six block pieces free
let uid = 0;
const piece = (slot, set, main, rolls, char) => ({uid: 'p' + (++uid), slot, set, lv: 12, main, rolls, char: char || null});
const six = (set4, set2, mains, rolls, char) => HFH.POT_SLOTS.map((s, i) => piece(s, i < 2 ? set2 : set4, mains[s] || null, rolls, char));
const pieces = [...six('Power Rise', 'Status EnH.', {II: 'Strength', IV: 'Receive', VI: 'Power'}, {Strength: 5, PowerPct: 1, AtkTech: 1}, 3),
  ...six('Assist Receive', 'Supreme Receive', {II: 'Serve', IV: 'Save', VI: 'Save'}, {SavePct: 5, ReceivePct: 1}, 1),
  ...six('Forceful Guard', 'Precise Block', {II: 'Strength', IV: 'Spirit', VI: 'Block'}, {Spirit: 5, BlockPct: 1}, null)];
const potOf = ps => { const slots = {}, sets = {}, buff = {}; for (const p of ps) { slots[p.slot] = p; sets[p.set] = (sets[p.set] || 0) + 1;
  const st = p.slot === 'I' ? HFH.setStat(p.set) : (HFH.POT_FIXED[p.slot] || p.main), flat = !!HFH.POT_FLATSLOT[p.slot], k = flat ? st + 'Flat' : SEC.includes(st) ? st : st + 'Pct';
  buff[k] = (buff[k] || 0) + HFH.potMain(st, p.lv, flat); for (const [r, n] of Object.entries(p.rolls)) buff[r] = (buff[r] || 0) + HFH.potSubBase(r) * n; }
  const four = Object.keys(sets).find(s => sets[s] >= 4) || null; return {set4: four, set2: Object.keys(sets).find(s => sets[s] >= 2 && s !== four) || null, sets, buff}; };
const worn = id => { const ps = pieces.filter(p => p.char === id); return ps.length ? potOf(ps) : null; };
team.slots[1].pot = worn(1); team.slots[3].pot = worn(3);
const env = {mode: 'cc', unit: '%', HFH, D: {}, worker: null, job: {cc: {}}, team, qw: null,
  guidePot: p => guide[p.id] || null, guideMem: p => (MEMS[p.id] || []).slice(0, 1), mems: p => MEMS[p.id] || [],
  inv: {pieces, potOf, mems: new Map([[11, {lv: 3, n: 1}], [12, {lv: 4, n: 1}], [21, {lv: 2, n: 1}], [22, {lv: 5, n: 1}], [31, {lv: 5, n: 1}]])}};
(async () => {
  // diff: paired mean and standard error
  const d = F.diff([3, 5, 4, 6], [1, 2, 3, 4]); assert.equal(d.d, 2); assert.ok(Math.abs(d.se - Math.sqrt((2 / 3) / 4)) < 1e-9);
  const R = await F.solve(env, {effort: 'quick', E: {K: 3}});
  const P = id => R.players.find(p => p.id === id);
  assert.deepEqual(R.players.map(p => p.id).sort(), [1, 2, 3], 'the libero never touches the ball and is left out');
  // the attacker: memory 12, 4-set Power Rise, Strength first; all confirmed
  assert.equal(P(1).ideal.memory.id, 12); assert.equal(P(1).ideal.memSame, false);
  assert.equal(P(1).ideal.pot.set4, 'Power Rise'); assert.equal(Object.entries(P(1).ideal.pot.rolls).sort((a, b) => b[1] - a[1])[0][0], 'Strength'); assert.equal(P(1).ideal.pot.II, 'Strength');
  assert.equal(P(1).worth[0].k, 'Strength');
  // the setter: memory 21 beats 22
  assert.equal(P(2).ideal.memory.id, 21);
  // the blocker: nothing measurable, general build and memory stay
  assert.ok(!(-P(3).potOff.d > 1.96 * P(3).potOff.se && -P(3).potOff.d > 0.3)); assert.equal(P(3).ideal.potSame, true); assert.equal(P(3).ideal.memSame, true);
  // no memory twice
  const ms = R.players.map(p => p.ideal.memory && p.ideal.memory.id).filter(Boolean); assert.equal(new Set(ms).size, ms.length);
  // the numbers: best for this team beats the current team and the general builds, clearly
  assert.ok(R.ideal.d > 2 * 1.96 * R.ideal.se && R.ideal.d > 5, 'ideal ' + JSON.stringify(R.ideal)); assert.ok(R.idealVsGuide.d > 1.96 * R.idealVsGuide.se);
  // inventory: the attacker gets the strong pieces from the blocker, memory 12 at his tier 4; no piece twice; never worse than now
  assert.equal(P(1).inv.changed, true); assert.ok(P(1).inv.pieces.every(p => p.char === 3) && P(1).inv.pieces.length === 6); assert.equal(P(1).inv.pot.set4, 'Power Rise');
  assert.deepEqual(P(1).inv.memory, {id: 12, lv: 4});
  const all = R.players.flatMap(p => p.inv.pieces.map(x => x.uid)); assert.equal(new Set(all).size, all.length, 'a piece was handed out twice');
  assert.ok(R.inv.d > 1.96 * R.inv.se && R.inv.d > 3, 'inventory ' + JSON.stringify(R.inv)); assert.ok(R.inv.d <= R.ideal.d + 1.96 * R.ideal.se);
  // the team that came in is untouched
  assert.equal(team.slots[1].memory.id, 11); assert.equal(R.teams.cur.slots[1].memory.id, 11);
  // a run that races the memories of one player only (the attacker, once the guide names his strong memory): the setter still
  // gets the better memory he owns (21 at tier 2 beats 22 at tier 5) because that one swap is played out; the blocker keeps his
  const R1 = await F.solve(Object.assign({}, env, {guideMem: p => p.id === 1 ? [12, 11] : (MEMS[p.id] || []).slice(0, 1)}), {effort: 'quick', E: {K: 1}}), P1 = id => R1.players.find(p => p.id === id);
  assert.equal(P1(1).memDone, true); assert.equal(P1(2).memDone, false);
  assert.deepEqual(P1(2).inv.memory, {id: 21, lv: 2}); assert.equal(P1(2).inv.memChanged, true);
  assert.deepEqual(P1(3).inv.memory, {id: 31, lv: 5}); assert.ok(!P1(3).inv.memChanged);
  // a team whose gear is already the best: nothing is "found"
  const best = F.patched(team, Object.fromEntries(R.players.map(p => [p.id, {pot: p.ideal.pot, memory: p.ideal.memory}])));
  const R2 = await F.solve(Object.assign({}, env, {team: best, inv: null, guidePot: p => F.memberOf(best, p.id).pot, guideMem: p => [F.memberOf(best, p.id).memory.id]}), {effort: 'quick', E: {K: 3}});
  assert.ok(Math.abs(R2.ideal.d) < Math.max(1, 3 * R2.ideal.se), 'already best: ' + JSON.stringify(R2.ideal)); assert.ok(R2.players.every(p => p.ideal.memSame));
  console.log('teamfit OK ·', R.matches + R1.matches + R2.matches, 'matches · ideal', R.ideal.d.toFixed(1) + ' %', '· inventory', R.inv.d.toFixed(1) + ' %');
})().catch(e => { console.error(e); process.exitCode = 1; });
