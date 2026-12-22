// Match Guess: win chances between the event's school teams (matchguessschool / monsterteam / matchguessmood / matchguessbuff)
const fs = require('fs'), vm = require('vm'), path = require('path');
// Peak-PvP engine. Since 22.12.2026 (one simulator for every place) this is the hub's Peak page itself: the three scripts of
// peak/index.html (engine bundle, PvP match, game data) and its meta files, read at every run, so Match Guess can never fall
// behind the simulator again. MG_SIM=<folder with files.json> loads another state instead. The copy of 28.11.2026 that
// computed the predictions up to 20.12.2026 is in the git history (tools/matchguess/sim/ before this change).
const c = {console}; c.window = c; c.globalThis = c; c.navigator = {}; vm.createContext(c);
if (process.env.MG_SIM) {
  const W = process.env.MG_SIM;
  for (const f of JSON.parse(fs.readFileSync(path.join(W, 'files.json'), 'utf8'))) vm.runInContext(fs.readFileSync(path.join(W, f), 'utf8'), c, {filename: f});
} else {
  const P = path.join(__dirname, '..', '..', 'peak'), page = fs.readFileSync(path.join(P, 'index.html'), 'utf8');
  const script = mark => { const i = page.indexOf(mark); if (i < 0) throw new Error('peak/index.html: script not found: ' + mark); return page.slice(page.lastIndexOf('>', i) + 1, page.indexOf('</script>', i)); };
  for (const [f, mark] of [['bundle', 'window.HFH = window.HFH || {};'], ['pvp', '/* HFH Peak Challenge – PvP match'], ['data', 'window.HFH_RAW = ']]) vm.runInContext(script(mark), c, {filename: 'peak/index.html#' + f});
  for (const f of ['peak-meta-time.js', 'peak-sub-fix.js', 'peak-meta-res.js', 'peak-meta-cal.js', 'peak-tier-data-v2.js']) vm.runInContext(fs.readFileSync(path.join(P, f), 'utf8'), c, {filename: f});
}
const H = c.HFH, D = H.loadData(c.HFH_RAW);
const X = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'matchguess-data.json'), 'utf8'));
const NAMES = {1: 'Karasuno', 2: 'Aoba Johsai', 3: 'Nekoma', 4: 'Date Kogyo', 5: 'Shiratorizawa', 6: 'Fukurodani', 7: 'Johzenji', 8: 'Inarizaki'};
// lineup specialty per school as in the Club Contest (Emder 10.12.: "specialties are the same as in CC"):
// Aoba Johsai Receive and Johzenji Power from CC videos, Nekoma Receive and Fukurodani Power from the Match Guess team info,
// Date Kogyo Block, Shiratorizawa Power, Inarizaki Quick as their most common tag, Karasuno Quick as in the hub's CC sim (assumption)
const SPEC = {1: 'quick', 2: 'power', 3: 'receive', 4: 'block', 5: 'power', 6: 'power', 7: 'power', 8: 'quick'};
// stat multiplier of each school variant = stage 1411xx-1418xx *Ratio (all seven equal), matches the real Match Guess
// attributes in the relay capture 10.12.2026 (141503 x1.850, 141405 x1.980, 141605 x1.879, 141303 x2.018)
const RATIO = {"1": [19021, 19023, 19019, 18498, 17995], "2": [21454, 21454, 20801, 19685, 19685], "3": [20805, 19699, 20174, 19131, 19131], "4": [21270, 20392, 19795, 19795, 19795], "5": [18497, 18497, 18497, 18116, 18116], "6": [18786, 18786, 18786, 18786, 18786], "7": [22423, 22423, 22423, 22423, 22423], "8": [19073, 17715, 17718, 17715, 17707]};
const RATIO_REF = 20000;
const OPT = Object.assign({mood: true, buff: true, lv: 80, target: 5}, JSON.parse(process.env.OPT || '{}'));

function rng(seed) { let a = seed | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const wpick = (R, arr, w) => { let s = arr.reduce((a, x) => a + w(x), 0), r = R() * s; for (const x of arr) { r -= w(x); if (r < 0) return x; } return arr[arr.length - 1]; };

const SK = () => (OPT.r1 === false ? undefined : {S1: 1, S2: 1, S3: 1, S4: 1});
function team(school, R) {
  const v = Math.floor(R() * 5), ids = X.teams[String(141000 + school * 100 + 1 + v)];
  const T = {ratio: RATIO[school][v], slots: {}, libero: {id: ids[6], lv: OPT.lv, skill: SK()}, bench: [], subs: [], specialty: 'auto'};
  for (let s = 1; s <= 6; s++) T.slots[s] = {id: ids[s - 1], lv: OPT.lv, skill: SK()};
  return T;
}
// mood per player: weights by rarity; Coefficient read as per mille (150-250 = 15-25 %)
function mood(rare, R) {
  const rows = X.mood.filter(m => m.Rare === Math.min(5, Math.max(1, rare)));   // card Rare 1..5 = N,R,SR,SSR,UR = mood table Rare
  const m = wpick(R, rows, r => r.Weight), [lo, hi] = m.Coefficient;
  const v = (lo + R() * (hi - lo)) / 10;
  return m.IncDec === 2 ? -v : v;
}
// buff: one per school from its pool (10 general + 5 own), tier 0xx / 1xx (half) / 2xx (x1.5) equally likely
function pickBuff(school, R) {
  const base = Object.keys(X.buff).map(Number).filter(i => i <= 50 && X.buff[i][0].includes(school));
  const id = base[Math.floor(R() * base.length)] + [0, 100, 200][Math.floor(R() * 3)];
  return {id, k: id % 100 || 100, v: X.buff[id][1]};
}
// main always-on parts of each buff; triggered parts as a rough average share (assumption)
function applyBuff(me, op, b) {
  const v = b.v, add = (sim, stat, val, on) => sim.aura({stat, val, mode: 'pct', on: on || (() => true), key: 'mg' + b.id, src: 'Match Guess'});
  const ms = me.mgSpecK || me.specialty, os = op.mgSpecK || op.specialty;
  const counters = H.COUNTERS[ms] === os, countered = H.COUNTERS[os] === ms;
  const A = (st, val) => (Array.isArray(st) ? st : [st]).forEach(s => add(me, s, val));
  const O = (st, val, on) => (Array.isArray(st) ? st : [st]).forEach(s => add(op, s, -val, on));
  switch (b.k) {
    case 1: if (counters) A('Basic', v[0]); O('Block', v[1], p => p.front); O(['Receive', 'Save'], v[2], p => p.back); break;
    case 2: if (counters) A('Basic', v[0]); O('Power', v[1]); O('Quick', v[2]); break;
    case 3: A(['Awareness', 'Reflex'], v[0]); A('Basic', v[1] * v[2] * 0.3); break;
    case 4: A(['Power', 'Quick'], v[0]); A(['Awareness', 'Strength'], v[1]); A(['Receive', 'Save'], -v[2]); A('Block', -v[3]); A(['Reflex', 'Spirit'], -v[4]); break;
    case 5: A(['Receive', 'Save'], v[0]); A('Block', v[1]); A(['Reflex', 'Spirit'], v[2]); A(['Power', 'Quick'], -v[3]); A(['Awareness', 'Strength'], -v[4]); break;
    case 6: if (countered) A('Basic', v[0]); O('Basic', v[1] * v[2] * 0.6); break;
    case 7: if (countered) A('Basic', v[0]); A('Basic', v[1] * v[2] * 0.6); break;
    case 8: case 9: A('Basic', v[0] * 0.4); break;
    case 10: A('Awareness', -v[0]); A(['Power', 'Quick'], v[1]); A('Strength', -v[2]); A('AtkTech', v[3]); break;
    case 11: A(['Power', 'Quick'], v[0]); break;
    case 12: A('Serve', v[0]); break;
    case 13: A('Block', v[0]); A('Quick', v[1]); break;
    case 14: A('Awareness', v[0]); A('Strength', v[1]); A('Basic', v[2] * v[3] * 0.5); break;
    case 15: A('Basic', v[0] * 0.5); A(['AtkTech', 'DefTech'], v[1] * 0.5); break;
    case 16: A('Strength', v[0]); A('AtkTech', v[1] * 0.5); break;
    case 17: A('Strength', v[0]); O('Receive', v[1] * 0.5); break;
    case 18: A('Strength', v[1] * 0.5); break;
    case 19: A('Strength', v[1] * 0.3); break;
    case 20: A('Serve', v[1] * 0.4); break;
    case 21: A('Receive', v[0]); A('Quick', v[1] * 0.4); break;
    case 22: A('Receive', v[0]); A('Receive', v[1] * 0.2); break;
    case 23: O('Receive', v[1] * 0.4, p => p.back); break;
    case 24: A(['Power', 'Quick'], v[1] * 0.4); break;
    case 25: break;
    case 26: A('Block', v[0] + v[1] * v[2] * 0.3); break;
    case 27: A('Block', v[0]); break;
    case 28: A('Block', v[0]); A('Receive', v[1] * 0.3); break;
    case 29: A('Block', v[0]); A('Power', v[1] * 0.3); break;
    case 30: A('Block', v[0] + v[1] * v[2] * 0.6); break;
    case 31: A('Awareness', v[0]); break;
    case 32: A('Power', v[0]); break;
    case 33: A('Awareness', v[0]); A('Strength', v[1]); break;
    case 34: A('Awareness', v[0]); break;
    case 35: A('Strength', v[0]); A('Awareness', v[1] * 0.4); break;
    case 36: A('Power', v[1] * 0.3); break;
    case 37: A(['Receive', 'Save', 'Block'], v[1] * 0.3); break;
    case 38: A('Set', v[1] * 0.3); break;
    case 39: A('Awareness', v[1] * 0.3); A('Strength', v[2] * 0.3); break;
    case 40: A('AtkTech', v[1] * 0.3); A('DefTech', v[2] * 0.3); break;
    case 41: A('Basic', v[1] * v[2] * 0.6); break;
    case 42: A('Basic', v[1] * 0.2); break;
    case 43: A('Receive', v[1]); A('Block', -v[2]); A('Power', v[3]); break;
    case 44: A('Receive', v[1] * v[3] * 0.6); A('Power', v[2] * v[3] * 0.6); break;
    case 45: A('Receive', v[0] * v[1] * 0.4); A('Block', v[2] * v[3] * 0.4); break;
    case 46: A('AtkTech', v[0]); A('DefTech', v[1] * 0.5); break;
    case 47: A('DefTech', v[0]); A('AtkTech', v[1] * 0.5); break;
    case 48: A('AtkTech', v[0]); A('DefTech', v[1]); break;
    case 49: A('DefTech', v[0]); A('AtkTech', v[1] * 0.5); break;
    case 50: A('AtkTech', v[0]); A(['Power', 'Quick'], v[1] * 0.5); break;
  }
}

function mgSpec(sim) {
  const cnt = {power: 0, quick: 0, block: 0, receive: 0};
  for (const p of sim.players.filter(p => p.starter)) for (const k of p.specialty) if (cnt[k] != null) cnt[k]++;
  let best = null; for (const k of ['power', 'quick', 'block', 'receive']) if (!best || cnt[k] > cnt[best]) best = k; return best;
}
function mgCounter(m) {
  const a = m.A.mgSpecK || m.A.specialty || mgSpec(m.A), b = m.B.mgSpecK || m.B.specialty || mgSpec(m.B);
  for (const [me, mine, theirs] of [[m.A, a, b], [m.B, b, a]]) if (H.COUNTERS[mine] === theirs && !me.counterPct) me.aura({stat: 'Basic', val: OPT.counterPct || 20, mode: 'pct', on: () => true, key: 'mgcounter', src: 'Counter'});
}
// FIX = JSON file with the real day from the relay capture: {a: {ids:[7], ratio, mood:[pct x7], buff}, b: {...}}
const FIX = process.env.FIX ? JSON.parse(fs.readFileSync(process.env.FIX, 'utf8')) : null;
function fixedTeam(f) {
  const T = {ratio: f.ratio, slots: {}, libero: {id: f.ids[6], lv: OPT.lv, skill: SK()}, bench: [], subs: [], specialty: 'auto'};
  for (let s = 1; s <= 6; s++) T.slots[s] = {id: f.ids[s - 1], lv: OPT.lv, skill: SK()};
  return T;
}
function match(s1, s2, seed) {
  const R = rng(seed * 104729 + 7);
  const T1 = FIX ? fixedTeam(FIX.a) : team(s1, R), T2 = FIX ? fixedTeam(FIX.b) : team(s2, R);
  const m = new H.PvP(D, T1, T2, {target: OPT.target, firstServe: 'rand'}, seed);
  if (OPT.ratio !== false) for (const [sim, TT] of [[m.A, T1], [m.B, T2]]) {
    const pct = (TT.ratio / RATIO_REF - 1) * 100;
    sim.aura({stat: 'Basic', val: pct, mode: 'pct', on: () => true, key: 'mgratio', src: 'Stage'});
  }
  if (OPT.schoolSpec !== false) { m.A.mgSpecK = SPEC[s1]; m.B.mgSpecK = SPEC[s2]; }
  // the "defense" side B has no subs in PvP; neither school uses subs here
  if (OPT.mood) for (const [sim, f] of [[m.A, FIX && FIX.a], [m.B, FIX && FIX.b]]) for (const p of sim.players) {
    const pct = f ? f.mood[f.ids.indexOf(p.id)] : mood(X.rare[p.id] || 3, R);
    sim.aura({stat: 'Basic', val: pct, mode: 'pct', on: q => q === p, key: 'mood', src: 'Mood'});
  }
  // Match Guess: the game shows each team's most numerous specialty tag (also below 4 tags) and the counter counts (Emder 10.12.)
  if (OPT.counter !== false) mgCounter(m);
  const fb = (id) => ({id, k: id % 100 || 100, v: X.buff[id][1]});
  if (OPT.buff) { applyBuff(m.A, m.B, FIX ? fb(FIX.a.buff) : pickBuff(s1, R)); applyBuff(m.B, m.A, FIX ? fb(FIX.b.buff) : pickBuff(s2, R)); }
  const r = m.run();
  return r;
}

const pairs = (process.env.PAIRS || '7-1,2-6,5-8,1-7,3-5').split(',').map(s => s.split('-').map(Number));
const N = +(process.env.N || 2000);
for (const [a, b] of pairs) {
  let wa = 0, sc = {};
  for (let i = 0; i < N; i++) { const r = match(a, b, 1 + i); if (r.win) wa++; const k = r.score.join(':'); sc[k] = (sc[k] || 0) + 1; }
  const top = Object.entries(sc).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([k, v]) => `${k} ${(100 * v / N).toFixed(0)}%`).join(', ');
  if (process.env.JSON_OUT) { console.log(JSON.stringify({a, b, n: N, pa: 100 * wa / N, scores: sc})); continue; }
  console.log(`${NAMES[a].padEnd(14)} ${(100 * wa / N).toFixed(1).padStart(5)}%  vs  ${NAMES[b].padEnd(14)} ${(100 - 100 * wa / N).toFixed(1).padStart(5)}%   | häufigste: ${top}`);
}
