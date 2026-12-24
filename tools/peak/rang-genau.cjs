// 24.12.2026: Wie genau sind die Zahlen der Peak-Seite? Daraus kommen die Grenzen in peak/peak-genau.js (RANK_PM, RANK_NEAR, TIER_PM).
//   node rang-genau.cjs rang gl|jp [Teams je Seite = 8]   die ersten Teams der Rangliste: ± ihres Werts (Schnitt über alle Gegner) und ± des Abstands zu Platz 1.
//        Alle Paarungen spielen dieselben Startwerte. Deshalb wird je Startwert über die Gegner gemittelt und dann gestreut: nur so stimmt das ±.
//   node rang-genau.cjs tier                              Werte der Tierliste: Karte gegen beste N/R-Karte auf demselben Platz, 5 Gegner × 40 Matches, gleiche Startwerte
// WORKERS=4 (Standard). Dauer: rang gl etwa 2 Minuten, jp 9 Minuten, tier unter 1 Minute.
const {Worker, isMainThread, parentPort} = require('worker_threads');
process.env.LIVE = process.env.LIVE || '../../peak';
const {HFH, D, M, CHEER} = require('./harness9.js')(true);
const wc = t => Object.assign({}, t, {cheer: CHEER}), clone = o => JSON.parse(JSON.stringify(o)), mean = l => l.reduce((a, b) => a + b, 0) / l.length;
const pm = l => { const m = mean(l); return 196 * Math.sqrt(l.reduce((s, x) => s + (x - m) ** 2, 0) / (l.length - 1) / l.length); };
const pool = p => { const f = c => !c.hist && (p === 'jp' || c.global), ix = l => l.map((c, i) => i).filter(i => f(l[i])); return {a: ix(M.atk), d: ix(M.def)}; };
const cell = {}; for (const r of M.res) cell[r[0] + ':' + r[1]] = r[2];
const rank = p => { const {a, d} = pool(p); return {a: a.map(i => [i, mean(d.map(j => cell[i + ':' + j]))]).sort((x, y) => y[1] - x[1]).map(x => x[0]), d: d.map(j => [j, 1 - mean(a.map(i => cell[i + ':' + j]))]).sort((x, y) => y[1] - x[1]).map(x => x[0])}; };
const win = (A, B, s) => new HFH.PvP(D, A, B, M.rules || {}, s, {}).run().win ? 1 : 0;
if (!isMainThread) parentPort.on('message', j => {
  const T = wc(j.team), S = Array(j.n).fill(0);
  if (j.flat) { const out = []; for (const o of j.opp) for (let s = 0; s < j.n; s++) out.push(j.side === 'a' ? win(T, wc(M.def[o].team), 1000 + s) : 1 - win(wc(M.atk[o].team), T, 1000 + s)); return parentPort.postMessage({k: j.k, S: out}); }
  for (const o of j.opp) for (let s = 0; s < j.n; s++) S[s] += (j.side === 'a' ? win(T, wc(M.def[o].team), 1000 + s) : 1 - win(wc(M.atk[o].team), T, 1000 + s)) / j.opp.length;
  parentPort.postMessage({k: j.k, S});
});
else {
  const run = jobs => new Promise((ok, no) => { const out = {}; let next = 0, open = jobs.length; for (let w = 0; w < Math.min(+(process.env.WORKERS || 4), jobs.length); w++) { const W = new Worker(__filename), go = () => next < jobs.length ? W.postMessage(jobs[next++]) : W.terminate();
    W.on('message', r => { out[r.k] = r.S; go(); if (!--open) ok(out); }); W.on('error', no); go(); } });
  const [cmd, p, x] = process.argv.slice(2), n1 = v => v.toFixed(1).replace('.', ',');
  (async () => {
    if (cmd === 'rang' && /^(gl|jp)$/.test(p || '')) {
      const R = rank(p), all = pool(p), N = +(x || 8), jobs = [];
      for (const side of ['a', 'd']) for (const i of R[side].slice(0, N)) jobs.push({k: side + i, side, team: (side === 'a' ? M.atk : M.def)[i].team, opp: side === 'a' ? all.d : all.a, n: M.seeds});
      const S = await run(jobs), one = [], two = [];
      for (const side of ['a', 'd']) { const l = R[side].slice(0, N), first = S[side + l[0]]; l.forEach((i, k) => { const s = S[side + i], e = pm(s), d = k ? pm(s.map((v, q) => first[q] - v)) : null; one.push(e); if (k) two.push(d);
        console.log((side === 'a' ? 'Angriff ' : 'Abwehr ') + String(i).padStart(2), (100 * mean(s)).toFixed(1).padStart(5) + ' % ±' + n1(e), k ? '| hinter Platz 1: ' + n1(100 * (mean(first) - mean(s))) + ' ±' + n1(d) : ''); }); }
      console.log('Wert eines Teams: ±' + n1(Math.min(...one)) + ' bis ±' + n1(Math.max(...one)) + ' | Abstand zu Platz 1: ±' + n1(Math.min(...two)) + ' bis ±' + n1(Math.max(...two)));
    } else if (cmd === 'tier') {
      // vier Karten auf ihrem Platz im jeweils besten Global-Team gegen eine N/R-Karte derselben Position, wie tier10.js
      const R = rank('gl'), jobs = [], ch = id => D.characters.find(c => c.id === +id), low = D.characters.filter(c => /^(N|R)$/.test(c.rarity)), full = c => ({id: c.id, lv: 80, skill: Object.assign({}, HFH.skillMaxOf(c))});
      for (const side of ['a', 'd']) { const i = R[side][0], team = (side === 'a' ? M.atk : M.def)[i].team, opp = (side === 'a' ? R.d : R.a).slice(0, 5); jobs.push({k: side, side, team, opp, n: 40, flat: true});
        for (const s of [1, 2, 3, 4, 5, 6]) { const cur = team.slots[s], c = low.find(c => c.pos === ch(cur.id).pos); if (!c) continue; const X = clone(team); X.slots[s] = full(c); for (const q of X.subs || []) if (+q.out === cur.id) q.out = c.id; for (const k of ['attackRest', 'blockLead', 'finisher']) if (+X[k] === cur.id) X[k] = c.id; jobs.push({k: side + s, side, team: X, opp, n: 40, flat: true, name: ch(cur.id).name + ' statt ' + c.name}); } }
      const S = await run(jobs), e = [];
      for (const j of jobs) if (j.name) { const d = S[j.side].map((v, q) => v - S[j.k][q]); e.push(pm(d)); console.log((j.side === 'a' ? 'Angriff ' : 'Abwehr ') + 'Platz ' + j.k.slice(1), n1(100 * mean(d)).padStart(6), '±' + n1(e[e.length - 1]), j.name); }
      console.log('Ein Wert der Tierliste (200 Matches): ±' + n1(Math.min(...e)) + ' bis ±' + n1(Math.max(...e)));
    } else { console.error('node rang-genau.cjs rang gl|jp [Teams] | tier'); process.exit(2); }
  })();
}
