/* Peak Challenge – Team Coach, the calculation (24.12.2026). No DOM in here: peak-coach.js hands in the runner of ../hub/teamfit.js (matches on several
 * workers, every match remembered) and gets the result back; tools/peak/coach-test.cjs plays it in Node.
 *
 * One set to 5 scatters by about 2.6 points, the difference of two teams by 3.7, so 48 matches cannot tell a gain of 0.3 points from luck. The coach used
 * to rank its suggestions with the same matches it had searched with and showed whatever was ahead. Now:
 *   0  your team, and who scores how much
 *   1  every change with q matches, the same seeds for all; the best 3K then with 3q
 *   2  the best K and the best of every kind with c new matches
 *   3  the combination: one after the other on top, kept while it gains more than its own scatter
 *   4  Gegenprobe: everything that would be shown plays f matches no step has seen, your team the same ones, and what is still open up to 3f. The numbers
 *      come from there. What gains less than GAIN_MIN is left out, what may still be luck goes into a list of its own, and the combination has to beat the
 *      best single change.
 *
 * run({runner, team, forEngine, candidates, clashes, effort, round, onPhase}) -> {base, combo, after, comboNo, list, near, tested, shares, n}
 *   candidates(team, shares) -> [{cat, mut(team), keys, needs, drops, …}];  every item comes back as {c, d, pm, sure, dw, pmw}: points per set and win rate
 *   against your team with the half width of its range, sure = 1 when the gain is bigger than that. round (0 to 5) moves every step to matches of its own.
 * compare(runner, a, b, n) -> the same numbers for two teams (before and after "Automatisch verbessern") */
(function (root) {
'use strict';
const HFH = root.HFH = root.HFH || {};
// q matches per change in the quick test, K how many get the closer check, c matches there, f in the cross check
const EFF = {low: {q: 24, K: 8, c: 120, f: 300}, mid: {q: 48, K: 14, c: 240, f: 600}, high: {q: 96, K: 20, c: 400, f: 1000}, xhigh: {q: 160, K: 30, c: 600, f: 1600}};
const GAIN_MIN = 0.1, COMBO_MIN = 0.05, COMBO_MAX = 6, OPEN_MAX = 6, NEAR_MAX = 8, KINDS = ['plan', 'chars', 'mem', 'pot', 'coach', 'upg'];
// where each step starts in the row of matches (the runner makes the seeds from the number): no step sees the matches of another one
const OFF = {q: 0, c: 100000, f: 200000, z: 300000, round: 400000};
// 95 % over both looks of the cross check (after f and after 3f matches, Pocock)
const Z = 2.18;
const clone = o => JSON.parse(JSON.stringify(o));
function half(s, q, n) { return n > 1 ? Z * Math.sqrt(Math.max(0, (q - s * s / n) / (n - 1)) / n) : Infinity; }
// the matches both have played: mean difference a - b, half its range, 1 / 0 / -1 = surely better / may be luck / surely worse; the same for the win rate
function pair(a, b) {
  const n = Math.min(a.length, b.length); let s = 0, q = 0, w = 0, u = 0;
  for (let i = 0; i < n; i++) { const x = a[i] - b[i], y = (a[i] > 0) - (b[i] > 0); s += x; q += x * x; w += y; u += y * y; }
  const d = n ? s / n : 0, pm = half(s, q, n);
  return {n, d, pm, dw: n ? w / n : 0, pmw: half(w, u, n), sure: !d || Math.abs(d) <= pm ? 0 : d > 0 ? 1 : -1};
}
// a team's own numbers: points per set, half the range, matches won (attack) or held (defense)
function single(v) { const n = v.length, s = v.reduce((a, b) => a + b, 0), wins = v.filter(x => x > 0).length; return {n, v: n ? s / n : 0, pm: half(s, v.reduce((a, b) => a + b * b, 0), n), wins, w: n ? wins / n : 0}; }

// matches a run plays, for the time shown before the start (field = number of opponents)
function estimate(effort, nCands, field) {
  const E = EFF[effort] || EFF.mid, up = x => Math.ceil(x / field) * field, K = Math.min(E.K, nCands), show = Math.min(K, 8);
  return up(E.q) * (1 + nCands) + 2 * up(E.q) * (1 + Math.min(3 * E.K, nCands)) + up(E.c) * (1 + K + Math.min(8, K)) + up(E.f) * (2 + show) + 2 * up(E.f) * (1 + Math.min(OPEN_MAX, show) / 2);
}

async function run(o) {
  const {runner, candidates, clashes} = o, E = EFF[o.effort] || EFF.mid, T0 = clone(o.team), eng = o.forEngine || (T => T), F = runner.env.job.opps.length;
  const move = (o.round || 0) * OFF.round, up = x => Math.ceil(x / F) * F, ev = (T, off, n, per) => runner.ev(eng(T), move + off, up(n), per);
  const say = (p, n, left) => { if (o.onPhase) o.onPhase(p, n, left); }, all = (l, f) => Promise.all(l.map(f)), byD = (a, b) => b.d - a.d;
  const checks = up(E.c) * (1 + E.K + 8), final = up(E.f) * 10 + 2 * up(E.f) * 4;
  // 0: your team
  say(0, 0, up(E.q));
  const b0 = await ev(T0, OFF.q, E.q, true), shares = {}; for (const id in b0.per || {}) shares[id] = b0.per[id].pw || 0;
  // 1: every change; two that give the same team are one, one that changes nothing is none
  const seen = new Set([JSON.stringify(eng(T0))]), items = [];
  for (const c of candidates(T0, shares)) {
    let U; try { U = clone(T0); c.mut(U); } catch (e) { continue; }
    const k = JSON.stringify(eng(U)); if (seen.has(k)) continue; seen.add(k); items.push({c, U});
  }
  say(1, items.length, up(E.q) * items.length + 2 * up(E.q) * (1 + Math.min(3 * E.K, items.length)) + checks + final);
  await all(items, async x => { x.d = pair((await ev(x.U, OFF.q, E.q)).v, b0.v).d; });
  items.sort(byD);
  const half1 = items.slice(0, 3 * E.K); for (const k of KINDS) for (const x of items.filter(x => x.c.cat === k).slice(0, 3)) if (!half1.includes(x)) half1.push(x);
  const b1 = await ev(T0, OFF.q, 3 * E.q);
  await all(half1, async x => { x.d = pair((await ev(x.U, OFF.q, 3 * E.q)).v, b1.v).d; });
  half1.sort(byD);
  // 2: the best with new matches
  const pick = half1.filter(x => x.d > 0).slice(0, E.K); for (const k of KINDS) { const x = half1.find(x => x.c.cat === k && x.d > 0); if (x && !pick.includes(x)) pick.push(x); }
  say(2, pick.length, up(E.c) * (1 + pick.length + 8) + final);
  const bc = await ev(T0, OFF.c, E.c);
  await all(pick, async x => { x.v = (await ev(x.U, OFF.c, E.c)).v; x.d = pair(x.v, bc.v).d; });
  pick.sort(byD);
  // 3: the combination (upgrades stay out: they need materials)
  say(3, 0, up(E.c) * 8 + final);
  let cur = T0, cv = bc.v; const combo = [];
  for (const x of pick.filter(x => x.c.cat !== 'upg' && x.d >= COMBO_MIN)) {
    if (combo.length >= COMBO_MAX) break;
    if (combo.some(y => clashes(y.c, x.c))) continue;
    const U = clone(cur); try { x.c.mut(U); } catch (e) { continue; }
    const v = combo.length ? (await ev(U, OFF.c, E.c)).v : x.v, g = pair(v, cv);
    if (g.d >= COMBO_MIN && g.d * Z > g.pm) { combo.push(x); cur = U; cv = v; }
  }
  // 4: the cross check, first f matches, what is still open then up to 3f
  const show = pick.filter(x => x.d >= GAIN_MIN), two = combo.length > 1 ? {U: cur} : null, checked = two ? [two, ...show] : show;
  say(4, show.length, up(E.f) * (1 + checked.length) + (checked.length ? 2 * up(E.f) * 4 : 0));
  let bf = await ev(T0, OFF.f, E.f);
  const look = (l, n) => all(l, async x => { x.f = (await ev(x.U, OFF.f, n)).v; Object.assign(x, pair(x.f, bf.v)); });
  await look(checked, E.f);
  const open = checked.filter(x => !x.sure && x.d >= GAIN_MIN).sort(byD).slice(0, OPEN_MAX);
  if (open.length) { say(4, show.length, 2 * up(E.f) * (1 + open.length)); bf = await ev(T0, OFF.f, 3 * E.f); await look(open, 3 * E.f); }
  show.sort(byD);
  const best = show.find(x => x.c.cat !== 'upg' && x.sure > 0), ok = !!two && two.sure > 0 && !(best && pair(two.f, best.f).d < 0);
  const res = {base: single(bf.v), after: ok ? Object.assign(single(two.f), {gain: {n: two.n, d: two.d, pm: two.pm, dw: two.dw, pmw: two.pmw, sure: two.sure}}) : null, combo: ok ? combo : [],
    list: show.filter(x => x.d >= GAIN_MIN && x.sure > 0), near: show.filter(x => x.d >= GAIN_MIN && !x.sure).slice(0, NEAR_MAX), tested: items.length, shares, n: bf.v.length};
  res.comboNo = !!two && !ok && !best;
  for (const x of items) { delete x.U; delete x.v; delete x.f; }
  return res;
}
async function compare(runner, a, b, n) { const [x, y] = await Promise.all([runner.ev(a, OFF.z, n), runner.ev(b, OFF.z, n)]); return {before: single(x.v), after: single(y.v), gain: pair(y.v, x.v)}; }

HFH.peakCoachRun = {run, compare, estimate, pair, single, EFF, GAIN_MIN, COMBO_MIN, OFF, Z};
if (typeof module !== 'undefined' && module.exports) module.exports = HFH.peakCoachRun;
})(typeof window !== 'undefined' ? window : globalThis);
