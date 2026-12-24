/* Fly High Hub – best potentials and memories for one team (22.12.2026, wish of Emder: "everyone builds his team and lets the
 * page work out the best potentials and memories for exactly that team, from the inventory and in general, for Peak and CC").
 *
 * Shared core for the CC simulator (cc/teamgear.js) and the Peak page (peak/peak-gear.js). No DOM in here: the pages hand in an
 * `env` (engine, team, opponents, guides, inventory) and get a result object back. Why a new core instead of the first try of
 * the same day (6 matches per variant): one CC match scatters by about 12 % and one Peak set by about 2.6 points, so a handful
 * of matches picks a random winner. Here every comparison is paired (the same seeds for both sides), grows only while it is
 * still open, and a winner has to win again on matches the search has never seen before it replaces the general build.
 *
 * Steps (every number is "your team's result", CC: score in % of the current team, Peak: points per set):
 *  A  current team and the team with the general builds (per-card guide, the memory the guide names) on the same matches,
 *     with every player's ball contacts.
 *  B  per player who plays: the general build without his potentials, and without his memory. That is how much gear matters
 *     for him in this team; the search spends its matches on the players where it does.
 *  C  memories: every memory of his position at Tier 5 as a race against the general one, the winner confirmed on new matches.
 *     A memory is worn once per team.
 *  D  potentials: what the first rolls of every stat he uses are worth in this team (from a build without stats), from that
 *     main stats, substats and 2-set; then every 4-set as a race, the winner confirmed against the general build.
 *  E  inventory: starts from what everybody wears. The same value per stat proposes which of your pieces go to whom (most
 *     important player first); every swap is played against the state before it and only kept when it wins (a swap that
 *     takes pieces off a team-mate and loses is tried once more with free pieces only). Your own memories race at their
 *     tiers; players without a race of their own try the general memory if you own it.
 *     A build out of your pieces that won its swap also challenges that player's "best for this team" build.
 *  F  current, general, best for this team and inventory play the same new matches. Only this last number is shown as the gain.
 *
 * env = {
 *   mode: 'cc' | 'peak', unit: '%' | 'pts',
 *   HFH, D,                       engine and loaded data of the page (main-thread fallback and helpers)
 *   worker: () => ({srcs: [js...], dataJson | null}) | null    what a worker has to load (null: play on the page)
 *   job: {...}                    cc: {cc}; peak: {side: 'a'|'d', opps: [json...], rules, target}
 *   team,                         the engine's team (already a copy)
 *   qw: team => [bool per opponent] | null   Peak quick win flags of a variant
 *   guidePot: p => preset | null, guideMem: p => [memory ids, best first], extraPots: p => [more builds that join the race],
 *   mems: p => [memory ids of his position that may be worn],
 *   inv: null | {pieces: [...], potOf: pieces => pot, mems: Map(id -> {lv, n})}
 * }
 */
(function (root) {
'use strict';

// ---------------------------------------------------------------------------------------------- small helpers
const clone = o => JSON.parse(JSON.stringify(o));
const mean = a => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return a.length ? s / a.length : 0; };
// paired difference a - b over the first n matches: mean and its standard error
function diff(a, b, n) {
  n = Math.min(n || Infinity, a.length, b.length); if (!n) return {d: 0, se: Infinity, n: 0};
  let s = 0, q = 0; for (let i = 0; i < n; i++) { const x = a[i] - b[i]; s += x; q += x * x; }
  const m = s / n, v = n > 1 ? Math.max(0, (q - n * m * m) / (n - 1)) : 0;
  return {d: m, se: Math.sqrt(v / n), n};
}
const members = T => [...Object.values(T.slots || {}), T.libero, ...(T.bench || [])].filter(Boolean);
const memberOf = (T, id) => members(T).find(p => +p.id === +id) || null;
// a copy of the team with other gear for some players: patch = {id: {pot?, memory?}} (undefined keeps, null removes)
function patched(T, patch) {
  const X = clone(T);
  for (const [id, g] of Object.entries(patch || {})) { const p = memberOf(X, id); if (!p) continue;
    if (g.pot !== undefined) p.pot = g.pot ? clone(g.pot) : null;
    if (g.memory !== undefined) p.memory = g.memory ? {id: +g.memory.id, lv: +g.memory.lv || 5} : null; }
  return X;
}

// how many matches each step plays. race: matches per round (the field shrinks to a third each round); K: players that get
// the full search for potentials / memories (the ones where gear matters most), the others keep the general build.
const EFFORT = {
  cc: {
    quick: {nA: 200, nB: 100, K: 2, race: [40, 120, 360], sens: 100, conf: 300, fin: 600},
    normal: {nA: 300, nB: 150, K: 4, race: [50, 150, 450], sens: 150, conf: 400, fin: 1000},
    deep: {nA: 400, nB: 200, K: 12, race: [60, 180, 540], sens: 200, conf: 600, fin: 2000}
  },
  peak: {
    quick: {nA: 300, nB: 150, K: 1, race: [40, 120, 360], sens: 200, conf: 400, fin: 800},
    normal: {nA: 400, nB: 250, K: 2, race: [50, 150, 450], sens: 300, conf: 600, fin: 1500},
    deep: {nA: 600, nB: 400, K: 12, race: [80, 240, 720], sens: 500, conf: 1000, fin: 3000}
  }
};
// smallest gain that counts as "better" (besides the statistics): CC 0.3 % of the score, Peak 0.05 points per set
const MIN_EFF = {cc: 0.3, peak: 0.05};
// seed ranges that never overlap: search, confirmation, final comparison
const OFF = {search: 0, conf: 200000, fin: 400000};
// substat rolls added to a build without stats to read a stat's worth (CC reacts strongly, Peak needs a bigger push)
const AMP = {cc: 10, peak: 30};

// ---------------------------------------------------------------------------------------------- matches
// The two match loops run in a worker or on the page; they are kept as source so a worker can take them.
const RUN_CC = function (HFH, D, job, teamStr, j0, j1, wantPer, qw) {
  var v = [], per = wantPer ? {} : null, err = 0;
  for (var j = j0; j < j1; j++) {
    var s = 0;
    try {
      var r = new HFH.Sim(D, JSON.parse(teamStr), job.cc, 1000 + j * 7919, {}).run(); s = r.score;
      if (per) r.per.forEach(function (x) { var o = per[x.id] = per[x.id] || {t: 0, pw: 0, a: {}}; o.t += x.touches || 0; o.pw += x.power || 0;
        for (var k in (x.acts || {})) o.a[k] = (o.a[k] || 0) + (x.acts[k].n || 0); });
    } catch (e) { err++; }
    v.push(s);
  }
  return {v: v, per: per, err: err};
};
const RUN_PEAK = function (HFH, D, job, teamStr, j0, j1, wantPer, qw) {
  var v = [], per = wantPer ? {} : null, err = 0, T = JSON.parse(teamStr), K = job.opps.length, A = job.side === 'a';
  if (!job._o) job._o = job.opps.map(function (s) { return JSON.parse(s); });
  for (var j = j0; j < j1; j++) {
    var k = j % K, seed = 1000 + Math.floor(j / K) * 7919 + k * 997, d = 0;
    if (qw && qw[k]) { v.push(A ? job.target : -job.target); continue; }
    try {
      var r = A ? new HFH.PvP(D, T, job._o[k], job.rules, seed).run() : new HFH.PvP(D, job._o[k], T, job.rules, seed).run();
      d = A ? r.score[0] - r.score[1] : r.score[1] - r.score[0];
      if (per) (A ? r.A : r.B).per.forEach(function (x) { var o = per[x.id] = per[x.id] || {t: 0, pw: 0, a: {}}; o.t += x.touches || 0; o.pw += x.power || 0;
        for (var q in (x.acts || {})) o.a[q] = (o.a[q] || 0) + (x.acts[q].n || 0); });
    } catch (e) { err++; }
    v.push(d);
  }
  return {v: v, per: per, err: err};
};
const WORKER_BOOT = `self.window = self; self.HFH = self.HFH || {}; var D = null, RUN = null, JOB = null;
onmessage = function (e) { var m = e.data;
  if (m.t === 'init') { try { for (var i = 0; i < m.srcs.length; i++) (0, eval)(m.srcs[i]); D = HFH.loadData(m.dataJson ? JSON.parse(m.dataJson) : self.HFH_RAW);
      RUN = (0, eval)('(' + m.run + ')'); JOB = m.job; postMessage({t: 'ready'}); } catch (err) { postMessage({t: 'err', e: String(err && err.message || err)}); } return; }
  if (m.t === 'run') { try { var r = RUN(HFH, D, JOB, m.team, m.j0, m.j1, m.per, m.qw); postMessage({t: 'done', k: m.k, v: r.v, per: r.per, err: r.err}); }
    catch (err) { postMessage({t: 'fail', k: m.k, e: String(err && err.message || err)}); } } };`;

// Plays chunks of matches on a pool of workers (or on the page in slices) and remembers every match of every team.
class Runner {
  constructor(env, opt) {
    this.env = env; this.opt = opt || {}; this.run = env.mode === 'peak' ? RUN_PEAK : RUN_CC;
    this.cache = new Map(); this.ws = []; this.idle = []; this.queue = []; this.pend = new Map(); this.k = 0;
    this.done = 0; this.sure = 0; this.err = 0; this.stopped = false; this.chunk = env.mode === 'peak' ? 20 : 25;
  }
  async init() {
    const env = this.env, W = env.worker && typeof Worker !== 'undefined' && typeof Blob !== 'undefined' ? env.worker() : null;
    const hc = (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 2;
    const n = this.opt.workers != null ? this.opt.workers : this.opt.full ? Math.min(8, Math.max(1, hc - 1)) : Math.min(4, Math.max(1, Math.floor(hc / 2)));
    if (!W || n < 1) return 0;
    try {
      const url = URL.createObjectURL(new Blob([WORKER_BOOT], {type: 'text/javascript'}));
      const ok = await Promise.all(Array.from({length: n}, () => new Promise(res => {
        let w; try { w = new Worker(url); } catch (e) { return res(null); }
        const t = setTimeout(() => res(null), 60000);
        w.onmessage = e => { const m = e.data || {};
          if (m.t === 'ready') { clearTimeout(t); res(w); }
          else if (m.t === 'err') { clearTimeout(t); try { w.terminate(); } catch (x) { /* gone */ } res(null); }
          else this.back(w, m); };
        w.onerror = ev => { if (ev && ev.preventDefault) ev.preventDefault(); clearTimeout(t); res(null); };
        w.postMessage({t: 'init', srcs: W.srcs, dataJson: W.dataJson || null, run: String(this.run), job: env.job});
      })));
      this.ws = ok.filter(Boolean); this.idle = this.ws.slice();
    } catch (e) { this.ws = []; this.idle = []; }
    return this.ws.length;
  }
  back(w, m) {
    const p = this.pend.get(m.k); if (!p) return; this.pend.delete(m.k); this.idle.push(w);
    if (m.t === 'done') p.res(m); else p.rej(new Error(m.e || 'match'));
    this.feed();
  }
  feed() {
    while (this.idle.length && this.queue.length) {
      const w = this.idle.pop(), job = this.queue.shift(); const k = ++this.k;
      this.pend.set(k, job); w.postMessage({t: 'run', k, team: job.team, j0: job.j0, j1: job.j1, per: job.per, qw: job.qw});
    }
  }
  chunkRun(team, j0, j1, per, qw) {
    if (this.stopped) return Promise.reject(new Error('stop'));
    if (this.ws.length) return new Promise((res, rej) => { this.queue.push({team, j0, j1, per, qw, res, rej}); this.feed(); });
    // on the page: one chunk, then let the page breathe
    return new Promise((res, rej) => setTimeout(() => { if (this.stopped) return rej(new Error('stop'));
      try { res(this.run(this.env.HFH, this.env.D, this.env.job, team, j0, j1, per, qw)); } catch (e) { rej(e); } }, 0));
  }
  // values of matches j0 .. j0+n-1 of a team (cached per team and range start; a longer run only plays the missing tail)
  async ev(T, off, n, wantPer) {
    const str = JSON.stringify(T), key = off + '|' + str;
    let c = this.cache.get(key); if (!c) this.cache.set(key, c = {v: [], per: null, busy: Promise.resolve()});
    const go = c.busy.then(async () => {
      if (c.v.length >= n && (!wantPer || c.per)) return;
      const from = wantPer && !c.per ? 0 : c.v.length, qw = this.env.qw ? this.env.qw(T) : null, parts = [];
      // values of a Quick Win are certain, no match is played for them: counted apart, so that nobody says "from 300 matches" (24.12.2026)
      const sure = (j0, j1) => { let k = 0; if (qw && qw.some(Boolean)) for (let j = j0; j < j1; j++) if (qw[j % qw.length]) k++; return k; };
      for (let a = from; a < n; a += this.chunk) parts.push(this.chunkRun(str, off + a, off + Math.min(n, a + this.chunk), !!wantPer, qw)
        .then(r => { this.done += r.v.length; this.sure += sure(off + a, off + Math.min(n, a + this.chunk)); this.err += r.err || 0; if (this.opt.onTick) this.opt.onTick(this.done); return r; }));
      const rs = await Promise.all(parts);
      const v = from ? c.v.slice() : [], per = wantPer ? {} : c.per;
      for (const r of rs) { for (const x of r.v) v.push(x);
        if (wantPer && r.per) for (const [id, o] of Object.entries(r.per)) { const t = per[id] = per[id] || {t: 0, pw: 0, a: {}}; t.t += o.t; t.pw += o.pw; for (const [a, k] of Object.entries(o.a)) t.a[a] = (t.a[a] || 0) + k; } }
      c.v = v; if (wantPer) { c.per = per; c.perN = n; }
    });
    c.busy = go.catch(() => {});
    await go;
    return c;
  }
  stop() { this.stopped = true; for (const w of this.ws) { try { w.terminate(); } catch (e) { /* gone */ } } this.ws = []; this.idle = [];
    for (const j of this.queue) j.rej(new Error('stop')); this.queue = []; for (const p of this.pend.values()) p.rej(new Error('stop')); this.pend.clear(); }
}

// ---------------------------------------------------------------------------------------------- potentials as numbers
function potModel(HFH) {
  const SEC = HFH.POT_SEC, BASIC = HFH.POT_BASIC, subBase = k => HFH.potSubBase(k);
  const SET2 = HFH.POT_SET2 || {'Precise Serve': ['Set', 15], 'Precise Set': ['Set', 15], 'Power Vibe': ['Power', 15], 'Power Rise': ['Power', 15], 'Rapid Quick Attack': ['Quick', 15],
    'Sharp Sense': ['Quick', 15], 'Precise Block': ['Block', 15], 'Block Movement': ['Block', 15], 'Assist Receive': ['Receive', 15], 'Supreme Receive': ['Receive', 15], 'Morale Surge': ['Power', 15],
    'Awareness EnH.': ['Awareness', 7.5], 'Setter Dump': ['Set', 15], 'Forceful Guard': ['Reflex', 7.5], 'Status EnH.': ['Power', 15]};
  const isSec = k => SEC.includes(k);
  // key of a main stat on a slot, like the game's list of totals
  const mainKey = (slot, st) => HFH.POT_FLATSLOT[slot] ? st + 'Flat' : isSec(st) ? st : st + 'Pct';
  const mainAmt = (slot, st, lv) => HFH.potMain(st, lv == null ? 12 : lv, !!HFH.POT_FLATSLOT[slot]);
  return {SEC, BASIC, SET2, subBase, isSec, mainKey, mainAmt};
}
// worth of one unit of every buff key for a player, from the worth of one roll of the tested keys (wr: {key: per roll})
function unitWorth(M, wr, base) {
  const u = {};
  for (const s of M.BASIC) { const w = wr[s + 'Pct'] || 0; u[s + 'Pct'] = w / 2; u[s + 'Flat'] = base && base[s] > 0 ? (w / 2) * 100 / base[s] : 0; }
  for (const k of M.SEC) u[k] = (wr[k] || 0) / M.subBase(k);
  return u;
}
// the build the weights ask for, for a given 4-set: 2-set, main stats, substats (30 / 6 / 6 / 6 rolls like the guide's "perfect")
function composeBuild(HFH, M, u, s4, g) {
  const sets = HFH.POT_SETS, two = s => { const t = M.SET2[s]; return t ? t[1] * (M.isSec(t[0]) ? u[t[0]] || 0 : u[t[0] + 'Pct'] || 0) : 0; };
  let s2 = null, b2 = 0; for (const s of sets) if (s !== s4 && two(s) > b2) { b2 = two(s); s2 = s; }
  if (!s2) s2 = g && g.set2 && g.set2 !== s4 ? g.set2 : (g && g.set2) || sets.find(s => s !== s4 && HFH.setStat(s) === HFH.setStat(s4)) || s4;
  const flatI = st => 300 * (u[st + 'Flat'] || 0), a = HFH.setStat(s4), b = HFH.setStat(s2), I = flatI(b) > flatI(a) ? b : a;
  const out = {set4: s4, set2: s2, I, lvl: 12};
  for (const slot of ['II', 'IV', 'VI']) {
    let best = null, bv = 0; for (const st of HFH.POT_MAIN[slot]) { const v = M.mainAmt(slot, st, 12) * (u[M.mainKey(slot, st)] || 0); if (v > bv) { bv = v; best = st; } }
    out[slot] = best || (g && g[slot]) || HFH.POT_MAIN[slot][0];
  }
  const keys = [...M.BASIC.flatMap(s => [s + 'Pct', s + 'Flat']), ...M.SEC].map(k => [k, M.subBase(k) * (u[k] || 0)]).filter(x => x[1] > 0).sort((x, y) => y[1] - x[1]).map(x => x[0]);
  for (const k of Object.keys((g && g.rolls) || {}).sort((x, y) => g.rolls[y] - g.rolls[x])) if (!keys.includes(k)) keys.push(k);
  out.rolls = {}; keys.slice(0, 4).forEach((k, i) => { out.rolls[k] = i ? 6 : 30; });
  return out;
}
const sameBuild = (a, b) => !!a && !!b && ['set4', 'set2', 'I', 'II', 'IV', 'VI'].every(k => (a[k] || null) === (b[k] || null)) && JSON.stringify(Object.entries(a.rolls || {}).sort()) === JSON.stringify(Object.entries(b.rolls || {}).sort());
// which basic stat a ball contact uses
const ACT_STAT = {serve: 'Serve', receive: 'Receive', set: 'Set', block: 'Block', save: 'Save', dig: 'Save'};

// ---------------------------------------------------------------------------------------------- inventory
// the best six pieces for one player out of a pool. val(piece): worth of its main stat and rolls; two(set): worth of a 2-set;
// e4: {set: worth of its 4-set effect}. Tries every 4-set that has pieces on four slots, with every pair of free slots, and
// the plain "best piece per slot".
function bestPieces(HFH, pool, val, two, e4) {
  const SL = HFH.POT_SLOTS, by = {}; for (const s of SL) by[s] = pool.filter(p => p.slot === s).map(p => ({p, v: val(p)})).sort((a, b) => b.v - a.v);
  const total = ps => { const cnt = {}; let v = 0; for (const x of ps) if (x) { v += x.v; cnt[x.p.set] = (cnt[x.p.set] || 0) + 1; }
    for (const [s, n] of Object.entries(cnt)) { if (n >= 2) v += two(s); if (n >= 4) v += e4[s] || 0; } return v; };
  let best = null; const tryIt = ps => { if (!ps.some(Boolean)) return; const v = total(ps); if (!best || v > best.v) best = {v, ps}; };
  tryIt(SL.map(s => by[s][0] || null));
  for (const s4 of Object.keys(e4)) {
    const on = SL.map(s => by[s].find(x => x.p.set === s4) || null); if (on.filter(Boolean).length < 4) continue;
    for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) {
      const ps = SL.map((s, i) => i === a || i === b ? by[s][0] || null : on[i]); if (ps.filter((x, i) => i !== a && i !== b && x).length < 4) continue;
      tryIt(ps);
      // the two free slots as a 2-set of one other set
      const sets2 = new Set([...by[SL[a]], ...by[SL[b]]].map(x => x.p.set)); sets2.delete(s4);
      for (const s2 of sets2) { const pa = by[SL[a]].find(x => x.p.set === s2), pb = by[SL[b]].find(x => x.p.set === s2); if (pa && pb) tryIt(SL.map((s, i) => i === a ? pa : i === b ? pb : on[i])); }
    }
  }
  return best ? {v: best.v, pieces: best.ps.filter(Boolean).map(x => x.p)} : null;
}

// ---------------------------------------------------------------------------------------------- the calculation
async function solve(env, opt) {
  opt = opt || {};
  const HFH = env.HFH, M = potModel(HFH), mode = env.mode, E = Object.assign({}, EFFORT[mode][opt.effort || 'normal'], opt.E || {}), minEff0 = MIN_EFF[mode];
  const say = (stage, extra) => { if (opt.onStage) opt.onStage(stage, extra); };
  const R = new Runner(env, {full: !!opt.full, workers: opt.workers, onTick: n => { if (opt.onProgress) opt.onProgress(n); }});
  if (opt.handle) opt.handle.stop = () => R.stop();
  say('load'); const nW = await R.init();
  try {
    const cur = clone(env.team);
    // ---- A: who plays, the general builds
    say('base');
    const cA = await R.ev(cur, OFF.search, E.nA, true);
    const scale = mode === 'cc' ? 100 / Math.max(1e-9, mean(cA.v)) : 1;      // CC: everything in % of the current team
    const minEff = minEff0 / scale, per = cA.per || {}, totPw = Object.values(per).reduce((s, o) => s + o.pw, 0) || 1;
    const minTouch = mode === 'cc' ? 0.5 : 0.25;
    const players = members(cur).filter(p => per[p.id] && per[p.id].t / cA.perN >= minTouch).map(p => ({id: +p.id, cur: {pot: p.pot || null, memory: p.memory || null},
      touches: per[p.id].t / cA.perN, share: per[p.id].pw / totPw, acts: Object.fromEntries(Object.entries(per[p.id].a).map(([k, n]) => [k, n / cA.perN]))}));
    if (!players.length) throw new Error('nobody');
    // general gear: the guide's build; the guide's memory, each memory once (who touches the ball most picks first)
    const takenG = new Set(), gPatch = {};
    for (const P of players.slice().sort((a, b) => b.share - a.share)) {
      const me = memberOf(cur, P.id), gp = env.guidePot ? env.guidePot(me) : null;
      const ids = (env.guideMem ? env.guideMem(me) : []).filter(id => !takenG.has(id)), gm = ids.length ? {id: ids[0], lv: 5} : (P.cur.memory && !takenG.has(+P.cur.memory.id) ? P.cur.memory : null);
      if (gm) takenG.add(+gm.id);
      P.guide = {pot: gp || P.cur.pot, memory: gm, hasPot: !!gp, hasMem: !!ids.length}; gPatch[P.id] = {pot: P.guide.pot, memory: P.guide.memory};
    }
    const G = patched(cur, gPatch);
    await R.ev(G, OFF.search, E.nA);
    // ---- B: how much his potentials and his memory are worth in this team
    say('weight');
    const nB = E.nB;
    await Promise.all(players.map(async P => {
      const [g, a, b] = await Promise.all([R.ev(G, OFF.search, nB), R.ev(patched(G, {[P.id]: {pot: null}}), OFF.search, nB), R.ev(patched(G, {[P.id]: {memory: null}}), OFF.search, nB)]);
      P.potOff = diff(a.v, g.v, nB); P.memOff = diff(b.v, g.v, nB);
    }));
    const clear = (x, k) => -x.d > Math.max(minEff, (k || 1.5) * x.se);
    // players for the full search: where it clearly matters, and always the ones who score most
    const order = (key) => players.slice().sort((a, b) => (-b[key].d + b.share * minEff) - (-a[key].d + a.share * minEff));
    const pick = key => { const L = order(key), top = players.slice().sort((a, b) => b.share - a.share).slice(0, Math.min(2, E.K)).map(p => p.id);
      return L.filter((p, i) => clear(p[key]) || top.includes(p.id)).slice(0, E.K); };
    const potList = pick('potOff'), memList = pick('memOff');

    // a race: incumbent team against candidate teams, the same matches, the field shrinks while the matches grow
    async function race(inc, cands) {
      let alive = cands.slice();
      for (let r = 0; r < E.race.length && alive.length; r++) {
        const n = E.race[r], b = await R.ev(inc, OFF.search, n);
        await Promise.all(alive.map(async c => { const x = await R.ev(c.team, OFF.search, n); Object.assign(c, diff(x.v, b.v, n)); c.vals = x.v; }));
        alive.sort((x, y) => y.d - x.d);
        if (r === E.race.length - 1) break;
        alive = alive.filter(c => c.d + 2.5 * c.se > 0).slice(0, Math.max(2, Math.ceil(alive.length / 3)));
      }
      return cands.slice().sort((x, y) => (y.n - x.n) || (y.d - x.d));
    }
    // the winner of a race against the incumbent on matches the race has not seen
    async function confirm(inc, cand) {
      const [a, b] = await Promise.all([R.ev(cand, OFF.conf, E.conf), R.ev(inc, OFF.conf, E.conf)]);
      const x = diff(a.v, b.v, E.conf); x.ok = x.d > minEff && x.d > 1.64 * x.se; return x;
    }

    // ---- C: memories
    let X = G; const taken = new Set(players.map(p => p.guide.memory && +p.guide.memory.id).filter(Boolean));
    for (const P of players) P.ideal = {pot: P.guide.pot, memory: P.guide.memory, potSame: true, memSame: true};
    for (const P of memList) {
      say('mem', P.id);
      const me = memberOf(cur, P.id), own = P.guide.memory ? +P.guide.memory.id : null;
      const ids = (env.mems ? env.mems(me) : []).filter(id => id !== own && !taken.has(id));
      const cands = ids.map(id => ({id, team: patched(X, {[P.id]: {memory: {id, lv: 5}}})}));
      if (own) cands.push({id: null, team: patched(X, {[P.id]: {memory: null}})});
      const res = await race(X, cands), win = res.find(c => c.id);
      P.memRace = res.map(c => ({id: c.id, d: c.d, se: c.se, n: c.n}));
      if (win && win.d > 0) {
        const c = await confirm(X, win.team); P.memConf = Object.assign({id: win.id}, c);
        if (c.ok) { if (own) taken.delete(own); taken.add(win.id); P.ideal.memory = {id: win.id, lv: 5}; P.ideal.memSame = false; X = win.team; }
      }
      P.memDone = true;
    }
    // ---- D: potentials
    for (const P of potList) {
      say('pot', P.id);
      const me = memberOf(cur, P.id), g = P.guide.pot && P.guide.pot.set4 ? P.guide.pot : null, lv = +me.lv || 80;
      const base = HFH.baseStats(P.id, lv) || {};
      const keys = [...M.SEC]; const spikeStat = (base.Quick || 0) > (base.Power || 0) ? 'Quick' : 'Power';
      for (const [a, n] of Object.entries(P.acts)) { const st = a === 'spike' ? spikeStat : ACT_STAT[a]; if (st && n > 0.02 && !keys.includes(st + 'Pct')) keys.push(st + 'Pct'); }
      const zero = {set4: g ? g.set4 : null, set2: g ? g.set2 : null, buff: {ServeFlat: 300, ReceiveFlat: 300}}, Z = patched(X, {[P.id]: {pot: zero}}), A = AMP[mode];
      const wr = {}, wse = {};
      await Promise.all(keys.map(async k => {
        const zk = clone(zero); zk.buff[k] = (zk.buff[k] || 0) + A * M.subBase(k);
        const [a, b] = await Promise.all([R.ev(patched(X, {[P.id]: {pot: zk}}), OFF.search, E.sens), R.ev(Z, OFF.search, E.sens)]);
        const x = diff(a.v, b.v, E.sens); wr[k] = x.d / A; wse[k] = x.se / A;
      }));
      P.worth = keys.map(k => ({k, d: wr[k] * A, se: wse[k] * A})).sort((a, b) => b.d - a.d);
      const wc = {}; for (const k of keys) wc[k] = wr[k] > wse[k] && wr[k] * A > minEff / 4 ? wr[k] : 0;     // what stands out of the noise
      const u = unitWorth(M, wc, base); P.unit = u; P.rollA = A;
      // every 4-set with the stats the weights ask for; plus the general build with every other 4-set, and his current build
      const cands = [], seen = new Set([JSON.stringify(P.guide.pot)]), add = (pot, tag) => { const s = JSON.stringify(pot); if (!pot || seen.has(s)) return; seen.add(s); cands.push({pot, tag, team: patched(X, {[P.id]: {pot}})}); };
      const any = Object.values(wc).some(v => v > 0);
      const gp = g && !g.sets && !g.buff ? g : null;                               // a build given as totals cannot change its set
      for (const s4 of HFH.POT_SETS) { if (any) add(composeBuild(HFH, M, u, s4, g), 'fit'); if (gp && s4 !== gp.set4) add(Object.assign({}, gp, {set4: s4, set2: gp.set2 === s4 ? gp.set4 : gp.set2}), 'guide'); }
      for (const x of (env.extraPots ? env.extraPots(me) : [])) add(x, 'alt');
      if (P.cur.pot) add(P.cur.pot, 'cur');
      const res = await race(X, cands), win = res[0];
      P.potRace = res.slice(0, 8).map(c => ({pot: c.pot, tag: c.tag, d: c.d, se: c.se, n: c.n}));
      if (win && win.d > 0) {
        const c = await confirm(X, win.team); P.potConf = Object.assign({pot: win.pot}, c);
        if (c.ok) { P.ideal.pot = win.pot; P.ideal.potSame = false; X = win.team; }
      }
      // what the 4-set effect itself is worth (for the inventory: is a broken set worth better pieces?)
      const fin = P.ideal.pot;
      if (env.inv && fin && fin.set4) {
        const s2 = fin.set2 && fin.set2 !== fin.set4 ? fin.set2 : null, no4 = {buff: HFH.potBuff(fin), sets: Object.assign({[fin.set4]: 3}, s2 ? {[s2]: 2} : {})};
        const [a, b] = await Promise.all([R.ev(patched(X, {[P.id]: {pot: no4}}), OFF.search, E.sens), R.ev(X, OFF.search, E.sens)]);
        P.e4 = diff(b.v, a.v, E.sens);
      }
      P.potDone = true;
    }
    let I = X;

    // ---- E: inventory
    // Start from what everybody wears now. Player by player (most important first) the value per stat picks his best six
    // pieces out of everything nobody before him has locked; whoever loses a piece to him fills the gap with the best piece
    // nobody wears. The swap is played against the state before it and only kept when it wins, so the result is never a
    // reshuffle that only looks better on paper.
    let V = null;
    if (env.inv && (env.inv.pieces.length || env.inv.mems.size)) {
      say('inv');
      const inv = env.inv, SL = HFH.POT_SLOTS, hold = new Map(), fixed = new Set();
      for (const P of players) hold.set(P.id, inv.pieces.filter(x => +x.char === P.id));
      const model = P => {
        const me = memberOf(cur, P.id), base = HFH.baseStats(P.id, +me.lv || 80) || {}, g = P.ideal.pot && P.ideal.pot.set4 ? P.ideal.pot : null;
        // players without their own search: the general build says which stats count, his weight in the team says how much
        let u = P.unit;
        if (!u || !Object.values(u).some(v => v > 0)) {
          const wr = {}, sc = Math.max(-P.potOff.d, minEff / 10) / 60;
          if (g) { Object.keys(g.rolls || {}).sort((a, b) => g.rolls[b] - g.rolls[a]).forEach((k, i) => { const kk = /Flat$/.test(k) ? k.replace(/Flat$/, 'Pct') : k; wr[kk] = Math.max(wr[kk] || 0, sc * (i ? 0.4 : 1)); });
            for (const slot of ['I', 'II', 'IV', 'VI']) { const st = slot === 'I' ? (g.I || HFH.setStat(g.set4)) : g[slot]; if (!st) continue; const kk = M.isSec(st) ? st : st + 'Pct'; wr[kk] = Math.max(wr[kk] || 0, sc * 0.5); } }
          u = unitWorth(M, wr, base);
        }
        const val = p => { const lvp = Math.max(0, Math.min(12, +p.lv || 0)), st = p.slot === 'I' ? HFH.setStat(p.set) : (HFH.POT_FIXED[p.slot] || p.main);
          let v = st ? M.mainAmt(p.slot, st, lvp) * (u[M.mainKey(p.slot, st)] || 0) : 0;
          for (const [k, n] of Object.entries(p.rolls || p.subs || {})) v += M.subBase(k) * (+n || 0) * (u[k] || 0);
          return v + lvp * 1e-9 + (+p.char === P.id ? 1e-9 : 0); };
        const two = s => { const t = M.SET2[s]; return t ? t[1] * (M.isSec(t[0]) ? u[t[0]] || 0 : u[t[0] + 'Pct'] || 0) : 0; };
        const e4 = {}, E4 = P.e4 ? Math.max(0, P.e4.d) : Math.max(-P.potOff.d, 0) * 0.25;
        if (g) e4[g.set4] = E4;
        if (P.potRace) { const top = P.potRace.find(c => sameBuild(c.pot, P.ideal.pot)) || {d: 0}; for (const c of P.potRace.slice(0, 4)) if (c.pot.set4 && !(c.pot.set4 in e4)) e4[c.pot.set4] = Math.max(0, E4 + c.d - top.d); }
        return {val, two, e4};
      };
      let Vt = cur;
      for (const P of order('potOff')) {
        const mdl = model(P), locked = new Set([...fixed].flatMap(id => hold.get(id).map(x => x.uid))), now = hold.get(P.id);
        const others = new Set(players.filter(Q => Q.id !== P.id).flatMap(Q => hold.get(Q.id).map(x => x.uid)));
        // first with every piece nobody before him has locked; if taking pieces off a team-mate loses, once more with only
        // the pieces no playing team-mate wears
        let last = null;
        for (const pool of [inv.pieces.filter(x => !locked.has(x.uid)), inv.pieces.filter(x => !others.has(x.uid))]) {
          const b = bestPieces(HFH, pool, mdl.val, mdl.two, mdl.e4), key = b ? b.pieces.map(x => x.uid).sort().join() : '';
          if (!b || !b.pieces.length || key === last || (b.pieces.length === now.length && b.pieces.every(x => now.some(y => y.uid === x.uid)))) continue;
          last = key;
          const trial = new Map(hold), got = new Set(b.pieces.map(x => x.uid)); trial.set(P.id, b.pieces);
          const victims = players.filter(Q => Q.id !== P.id && !fixed.has(Q.id) && hold.get(Q.id).some(x => got.has(x.uid)));
          for (const Q of victims) {
            const keep = hold.get(Q.id).filter(x => !got.has(x.uid)), mq = model(Q), held = new Set([...trial.values()].flat().map(x => x.uid));
            for (const s of SL) if (!keep.some(x => x.slot === s)) { const f = inv.pieces.filter(x => x.slot === s && !held.has(x.uid)).sort((x, y) => mq.val(y) - mq.val(x))[0]; if (f) { keep.push(f); held.add(f.uid); } }
            trial.set(Q.id, keep);
          }
          const patch = {}; for (const Q of [P, ...victims]) patch[Q.id] = {pot: trial.get(Q.id).length ? inv.potOf(trial.get(Q.id)) : null};
          const Tt = patched(Vt, patch), [a, c] = await Promise.all([R.ev(Tt, OFF.search, E.conf), R.ev(Vt, OFF.search, E.conf)]), x = diff(a.v, c.v, E.conf);
          (P.invTry = P.invTry || []).push(Object.assign({pieces: b.pieces.map(q => q.uid), victims: victims.map(Q => Q.id)}, x));
          if (x.d > 0 && x.d > x.se) { for (const [k, v] of trial) hold.set(k, v); Vt = Tt; P.invGain = x; for (const Q of [P, ...victims]) Q.invChanged = true; break; }
        }
        fixed.add(P.id);
      }
      for (const P of players) P.inv = {pieces: hold.get(P.id), pot: P.invChanged ? memberOf(Vt, P.id).pot : null, changed: !!P.invChanged};
      // memories you own (and the ones the team wears), at your tiers: the searched players race, the others keep theirs
      const tier = new Map([...inv.mems].map(([id, o]) => [+id, +o.lv || 1])), left = new Map([...inv.mems].map(([id, o]) => [+id, +o.n || 1]));
      for (const P of players) if (P.cur.memory && P.cur.memory.id && !tier.has(+P.cur.memory.id)) { tier.set(+P.cur.memory.id, +P.cur.memory.lv || 5); left.set(+P.cur.memory.id, 1); }
      const useM = id => left.set(id, (left.get(id) || 0) - 1), free = id => (left.get(id) || 0) > 0, mk = id => id ? {id, lv: tier.get(id)} : null;
      const inMem = new Set(memList.map(p => p.id));
      for (const P of players) if (!inMem.has(P.id)) { const c = P.cur.memory && free(+P.cur.memory.id) ? +P.cur.memory.id : null; P.inv.memory = mk(c); if (c) useM(c); }
      // a searched player's current memory stays reserved for him until his race is over
      const mine = new Map(memList.map(P => [P.id, P.cur.memory && free(+P.cur.memory.id) ? +P.cur.memory.id : null])); for (const id of mine.values()) if (id) useM(id);
      for (const P of memList) {
        say('invmem', P.id);
        const me = memberOf(cur, P.id), c = mine.get(P.id), inc = patched(Vt, {[P.id]: {memory: mk(c)}});
        const ids = (env.mems ? env.mems(me) : []).filter(id => id !== c && free(id)).slice(0, 12);
        const res = await race(inc, ids.map(id => ({id, team: patched(Vt, {[P.id]: {memory: mk(id)}})})));
        let id = c; const win = res[0];
        P.invMemRace = res.slice(0, 5).map(x => ({id: x.id, d: x.d, se: x.se, n: x.n}));
        if (win && win.d > 0) { const k = await confirm(inc, win.team); if (k.ok || !c) { id = win.id; useM(id); if (c) left.set(c, (left.get(c) || 0) + 1); P.inv.memChanged = true; P.invMemGain = k; } }
        P.inv.memory = mk(id); Vt = patched(Vt, {[P.id]: {memory: P.inv.memory}});
      }
      // the others (no race of their own): a player without a memory takes the general one if you own it; the three who
      // touch the ball most also try it against the memory they wear, played out like every other swap
      let tried = 0;
      for (const P of players.filter(Q => !inMem.has(Q.id)).sort((a, b) => b.share - a.share)) {
        const me = memberOf(cur, P.id), c = P.inv.memory ? +P.inv.memory.id : null;
        const cand = [P.ideal.memory && +P.ideal.memory.id, ...(env.guideMem ? env.guideMem(me) : [])].filter(id => id && id !== c && free(id))[0];
        if (!cand || (c && tried >= 3)) continue;
        const Tt = patched(Vt, {[P.id]: {memory: mk(cand)}});
        if (c) { tried++; say('invmem', P.id); const k = await confirm(Vt, Tt); if (!(k.d > 0 && k.d > k.se)) continue; P.invMemGain = k; left.set(c, (left.get(c) || 0) + 1); }
        useM(cand); P.inv.memory = mk(cand); P.inv.memChanged = true; Vt = Tt;
      }
      V = Vt;
      // "any piece possible" includes what your own pieces just proved: a build that won its swap also challenges the best
      // build of that player, on new matches like every other winner
      for (const P of players) {
        const pot = P.invGain && P.inv.pot; if (!pot || sameBuild(pot, P.ideal.pot)) continue;
        const Tt = patched(I, {[P.id]: {pot}}), c = await confirm(I, Tt);
        if (c.ok) { P.ideal = Object.assign({}, P.ideal, {pot, potSame: false, fromInv: true}); P.potConf = Object.assign({pot}, c); I = Tt; }
      }
      // the same for a memory of yours that won: at Tier 5 it challenges the best memory of that player
      for (const P of players) {
        const id = P.inv.memChanged && P.inv.memory ? +P.inv.memory.id : null, old = P.ideal.memory ? +P.ideal.memory.id : null;
        if (!id || id === old || taken.has(id)) continue;
        const Tt = patched(I, {[P.id]: {memory: {id, lv: 5}}}), c = await confirm(I, Tt);
        if (c.ok) { if (old) taken.delete(old); taken.add(id); P.ideal = Object.assign({}, P.ideal, {memory: {id, lv: 5}, memSame: false, memFromInv: true}); P.memConf = Object.assign({id}, c); I = Tt; }
      }
    }

    // ---- F: the four teams on new matches
    say('final');
    const nF = E.fin, fin = await Promise.all([cur, G, I, V].map(t => t ? R.ev(t, OFF.fin, nF) : null));
    const vs = (a, b) => { const x = diff(fin[a].v, fin[b].v, nF); return {d: x.d * scale, se: x.se * scale, n: nF}; };
    const sc = x => x ? Object.assign({}, x, {d: x.d * scale, se: x.se * scale}) : x;
    const out = {
      mode, unit: env.unit, effort: opt.effort || 'normal', matches: R.done, workers: nW, errors: R.err, minEff: minEff0,
      cur: {v: mean(fin[0].v), n: nF},
      guide: vs(1, 0), ideal: vs(2, 0), idealVsGuide: vs(2, 1), inv: V ? vs(3, 0) : null, invVsIdeal: V ? vs(3, 2) : null,
      teams: {cur, guide: G, ideal: I, inv: V},
      players: players.map(P => ({
        id: P.id, touches: P.touches, share: P.share, acts: P.acts, cur: P.cur, guide: P.guide,
        potOff: sc(P.potOff), memOff: sc(P.memOff), potDone: !!P.potDone, memDone: !!P.memDone,
        ideal: P.ideal, potConf: sc(P.potConf), memConf: sc(P.memConf),
        worth: (P.worth || []).map(sc), rollA: P.rollA || null, e4: sc(P.e4),
        potRace: (P.potRace || []).map(sc), memRace: (P.memRace || []).map(sc), invMemRace: (P.invMemRace || []).map(sc),
        inv: P.inv || null, invGain: sc(P.invGain), invTry: (P.invTry || []).map(sc), invMemGain: sc(P.invMemGain)
      })).sort((a, b) => (-b.potOff.d - b.memOff.d) - (-a.potOff.d - a.memOff.d))
    };
    return out;
  } finally { R.stop(); }
}
// rough number of matches a run plays (for the time shown before the start)
function estimate(mode, effort, nPlayers, hasInv) {
  const E = EFFORT[mode][effort || 'normal'], k = Math.min(E.K, nPlayers), raceN = c => c * E.race[0] + Math.ceil(c / 3) * (E.race[1] - E.race[0]) + 2 * (E.race[2] - E.race[1]);
  return 2 * E.nA + 2 * nPlayers * E.nB + k * (raceN(14) + 2 * E.conf) + k * (11 * E.sens + raceN(24) + 2 * E.conf + (hasInv ? E.sens : 0)) + (hasInv ? k * raceN(6) + 10 * E.conf : 0) + (hasInv ? 4 : 3) * E.fin;
}

const API = {solve, estimate, EFFORT, MIN_EFF, diff, mean, patched, members, memberOf, composeBuild, unitWorth, potModel, bestPieces, sameBuild, Runner};
if (typeof module !== 'undefined' && module.exports) module.exports = API;
root.HFHTeamFit = API;
})(typeof window !== 'undefined' ? window : globalThis);
