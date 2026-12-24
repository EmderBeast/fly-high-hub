#!/usr/bin/env node
/* Team Coach für Peak: Stimmt, was er vorschlägt? (24.12.2026)   node tools/peak/coach-test.cjs   (ohne Browser, etwa 10 s)
   Statt des Simulators spielt ein künstliches Match mit bekanntem Gewinn je Änderung und der echten Streuung eines Satzes (2,6 Punkte, zwei Teams würfeln
   unabhängig). So lässt sich prüfen, was am echten Simulator nicht geht, weil dort niemand die Wahrheit kennt:
   - bringt keine Änderung etwas, schlägt er so gut wie nie eine vor (früher stand immer eine da, weil er mit denselben Matches suchte und wertete)
   - eine gute Änderung findet er, und die Zahl daneben ist der wahre Gewinn, nicht der glücklichste Messwert
   - eine schlechte steht nie als sicher da
   - die Kombination zählt nur, was zusammen wirkt; Material-Tipps und Änderungen, die sich ausschließen, kommen nicht zusammen hinein
   - kein Schritt sieht Matches eines anderen, auch nicht über mehrere Runden */
'use strict';
const path = require('path'), R = require(path.join(__dirname, '..', '..', 'peak', 'peak-coach-run.js'));
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + t); };
const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }, SD = 2.6;
// value(team) = der wahre Vorsprung je Satz; F = Zahl der Gegner
function runner(seed, value, F = 10) {
  const seen = [], mem = new Map();
  return {seen, played: () => [...mem.values()].reduce((s, v) => s + v.length, 0), env: {job: {opps: Array(F).fill(0)}}, async ev(T, off, n, per) {
    const k = JSON.stringify(T), key = k + '|' + off, h = hash(k) ^ Math.imul(seed, 2654435761); seen.push([off, n]); let v = mem.get(key) || []; const m = value(T);
    for (let i = v.length; i < n; i++) { const r = rng(h + Math.imul(off + i, 40503)); r(); v.push(m + SD * Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r())); }
    mem.set(key, v); return {v: v.slice(0, n), per: per ? {1: {pw: 3}, 2: {pw: 1}} : null}; }};
}
// Änderung Nr. i: setzt x[i]; g = wahrer Gewinn, cat = Art, no = schließt sich mit diesen Nummern aus
const cand = (g, i) => ({cat: g.cat || ['plan', 'chars', 'mem', 'pot', 'coach'][i % 5], i, no: g.no || [], mut: T => { T.x[i] = 1; }});
const lauf = (seed, G, o = {}) => { const val = T => T.x.reduce((s, on, i) => s + (on ? G[i].g : 0), 0), r = runner(seed, val, o.F), T0 = {x: G.map(() => 0)};
  return R.run(Object.assign({runner: r, team: T0, candidates: () => G.map(cand), clashes: (a, b) => a.no.includes(b.i) || b.no.includes(a.i), effort: 'low'}, o)).then(x => ({x, r})); };
const nichts = n => Array.from({length: n}, () => ({g: 0}));

(async () => {
  const N = 120; let any = 0, up = 0; // 40 Änderungen, keine bringt etwas
  for (let s = 0; s < N; s++) { const {x} = await lauf(1000 + s, nichts(40)); if (x.list.length) any++; if (x.after) up++; }
  ok(any <= N * 0.12 && up <= N * 0.05, `keine von 40 Änderungen bringt etwas: in ${any} von ${N} Läufen steht trotzdem ein sicherer Gewinn da, in ${up} eine Kombination`);

  let found = 0, first = 0, inside = 0, sum = 0, falsch = 0, comb = 0; const G = nichts(40); G[7] = {g: 0.9}; G[21] = {g: 0.7}; G[30] = {g: -0.8}; // zwei gute, eine schlechte
  for (let s = 0; s < 60; s++) { const {x} = await lauf(5000 + s, G, {effort: 'mid'}), a = x.list.find(y => y.c.i === 7); if (a) { found++; sum += a.d; if (Math.abs(a.d - 0.9) <= a.pm) inside++; } if (x.list[0] && [7, 21].includes(x.list[0].c.i)) first++;
    if (x.list.some(y => y.c.i === 30) || x.combo.some(y => y.c.i === 30)) falsch++; if (x.combo.some(y => y.c.i === 7) && x.combo.some(y => y.c.i === 21)) comb++; }
  ok(found >= 57 && first >= 57, `eine Änderung mit +0,9 Punkten je Satz findet er in ${found} von 60 Läufen, oben steht in ${first} eine der beiden guten`);
  ok(inside >= found * 0.9 && Math.abs(sum / found - 0.9) < 0.06, `die Zahl daneben stimmt: im Schnitt +${(sum / found).toFixed(2)} statt +0,90, in ${inside} von ${found} Läufen innerhalb ihrer ±-Spanne`);
  ok(!falsch, 'eine Änderung, die 0,8 Punkte kostet, steht nie unter den sicheren und nie in der Kombination');
  ok(comb >= 55, `beide guten zusammen in der Kombination: ${comb} von 60`);

  // Kombination: 3 und 4 schließen sich aus, 5 ist ein Material-Tipp
  let beide = 0, mat = 0, gut = 0; const K = nichts(12); K[3] = {g: 1.2, no: [4]}; K[4] = {g: 1.1}; K[5] = {g: 1.5, cat: 'upg'}; K[6] = {g: 1.0};
  for (let s = 0; s < 40; s++) { const {x} = await lauf(9000 + s, K), c = x.combo.map(y => y.c.i); if (c.includes(3) && c.includes(4)) beide++; if (c.includes(5)) mat++; if (x.after && Math.abs(x.after.gain.d - c.reduce((a, i) => a + K[i].g, 0)) <= x.after.gain.pm * 1.3) gut++; }
  ok(!beide && !mat, 'was sich ausschließt oder Material braucht, kommt nicht zusammen in die Kombination'); ok(gut >= 36, `der Gewinn der Kombination ist der ihrer Teile (${gut} von 40)`);
  // wer die beste Änderung allein schlägt, darf die Kombination nicht sein
  { let schlechter = 0; for (let s = 0; s < 40; s++) { const {x} = await lauf(12000 + s, K), b = x.list.find(y => y.c.cat !== 'upg'); if (x.after && b && x.after.gain.d < b.d - 1e-9) schlechter++; } ok(!schlechter, 'eine Kombination steht nur da, wenn sie die beste einzelne Änderung schlägt'); }

  // Matches: kein Schritt teilt sie mit einem anderen, Runden auch nicht
  { const spans = []; for (let round = 0; round < 6; round++) { const {r} = await lauf(77, G, {effort: 'xhigh', round}); const by = {}; for (const [off, n] of r.seen) by[off] = Math.max(by[off] || 0, n); for (const off in by) spans.push([+off, +off + by[off]]); }
    spans.sort((a, b) => a[0] - b[0]); ok(spans.length === 18 && spans.every((s, i) => !i || spans[i - 1][1] <= s[0]), `Suche, engere Wahl und Gegenprobe spielen verschiedene Matches, auch in 6 Runden (${spans.length} getrennte Abschnitte)`); }
  // die Zeitangabe vor dem Start
  { const q = []; for (const effort of ['low', 'mid', 'high']) for (let s = 0; s < 4; s++) { const {r} = await lauf(300 + s, G, {effort}); q.push(r.played() / R.estimate(effort, 40, 10)); } ok(q.every(x => x > 0.35 && x < 1.25), `geschätzte Zahl der Matches passt zur gespielten (${Math.min(...q).toFixed(2)} bis ${Math.max(...q).toFixed(2)}-mal so viele)`); }
  // Vergleich zweier Teams, und die Änderung, die nichts am Team ändert
  { const r = runner(5, T => T.x[0] ? 1 : 0), c = await R.compare(r, {x: [0]}, {x: [1]}, 1200), d = await R.compare(r, {x: [0]}, {x: [0]}, 200); ok(c.gain.sure === 1 && Math.abs(c.gain.d - 1) <= c.gain.pm && c.after.w > c.before.w && d.gain.d === 0 && d.gain.sure === 0, `Vergleich vorher und nachher: +${c.gain.d.toFixed(2)} ± ${c.gain.pm.toFixed(2)} Punkte`); }
  { const r = runner(6, () => 0), x = await R.run({runner: r, team: {x: [0]}, candidates: () => [{cat: 'plan', mut: () => {}}, {cat: 'mem', mut: () => { throw new Error('geht nicht'); }}], clashes: () => false, effort: 'low'}); ok(x.tested === 0 && !x.list.length && !x.after, 'eine Änderung ohne Wirkung und eine, die nicht geht, werden nicht gespielt'); }
  // Quick Win: gegen so ein Team wird kein Match gespielt. Es zählt als 5:0, aber nicht als gespieltes Match (früher stand da „aus 300 Matches“)
  { const F = require(path.join(__dirname, '..', '..', 'hub', 'teamfit.js')); let played = 0; const HFH = {PvP: function () { this.run = () => { played++; return {score: [3, 5], A: {per: []}, B: {per: []}}; }; }};
    const go = async (side, flags) => { played = 0; const r = new F.Runner({mode: 'peak', HFH, D: {}, worker: null, qw: () => flags, job: {side, opps: flags.map(() => '{}'), rules: {}, target: 5}}); const c = await r.ev({}, 0, 100, false); return {r, c, played}; };
    const a = await go('d', [true, true, false, true, true]), b = await go('d', [true, true, true, true, true]), c = await go('a', [false, false, true, false, false]), d = await go('a', [false, false, false, false, false]);
    ok(a.r.done === 100 && a.r.sure === 80 && a.played === 20 && a.c.v.filter(x => x === -5).length === 80, 'Abwehr, vier von fünf Angreifern mit Quick Win: 20 gespielte Matches, 80 sichere 0:5');
    ok(b.r.sure === 100 && !b.played && c.r.sure === 20 && c.played === 80 && c.c.v.filter(x => x === 5).length === 20 && d.r.sure === 0 && d.played === 100, 'alle mit Quick Win: kein Match; eigener Quick Win im Angriff: 5:0 ohne Match; ohne Quick Win zählt jedes'); }
  console.log(bad ? `\n${bad} FAIL` : '\nall ok'); process.exitCode = bad ? 1 : 0;
})();
