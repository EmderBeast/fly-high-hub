// How far do the slow engines get in a Peak set to 5? node probe.js team.json [d|a] [matches per opponent]
// Per match: rallies, Sakusa's [Self-Discipline] stacks, Suna's [Slacking Off] stacks, who was on court, who scored.
process.env.LIVE = process.env.LIVE || '../../peak';
const L = require(__dirname + '/lib.js'); const {HFH, D, M} = L; const fs = require('fs');
const t = (j => j.team || j)(JSON.parse(fs.readFileSync(process.argv[2]))), side = process.argv[3] || 'd', N = +process.argv[4] || 40;
const opps = L.topOf(side, 8); const S = {n: 0, win: 0, rallies: 0, sd: [], so: [], sdAt: {}, pts: {}, touch: {}, crit: {}, court: {}};
for (const o of opps) for (let i = 0; i < N; i++) {
  const pv = side === 'd' ? new HFH.PvP(D, L.wc(o), L.wc(t), M.rules, 5000 + i) : new HFH.PvP(D, L.wc(t), L.wc(o), M.rules, 5000 + i);
  const me = side === 'd' ? pv.B : pv.A; const sak = me.byId[5604], sun = me.byId[5305];
  let maxSd = 0, minSo = 99; const perRally = [];
  me.on('action', (a) => { if (!a.actor || a.actor.sim !== undefined && a.actor.sim !== me) return; const id = a.actor.id; if (!me.players.includes(a.actor)) return; S.touch[id] = (S.touch[id] || 0) + 1; if (a.crit) S.crit[id] = (S.crit[id] || 0) + 1; });
  me.on('turnEnd', () => { if (sak) { const s = me.stacks(sak, 'sakSD'); maxSd = Math.max(maxSd, s); perRally.push(s); } if (sun) minSo = Math.min(minSo, me.stacks(sun, 'suSO')); for (const q of me.court()) S.court[q.id] = (S.court[q.id] || 0) + 1; S.rallies++; });
  const r = pv.run(); S.n++; if (side === 'd' ? !r.win : r.win) S.win++;
  S.sd.push(maxSd); S.so.push(minSo); perRally.forEach((s, k) => { (S.sdAt[k] = S.sdAt[k] || []).push(s); });
}
const avg = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1), pct = (a, f) => (100 * a.filter(f).length / a.length).toFixed(0) + ' %';
const nm = (id) => D.charById[id].name.replace(/^(\S+) (\S+).*/, '$2');
console.log(`matches ${S.n}, win ${(100 * S.win / S.n).toFixed(1)} %, rallies per match ${(S.rallies / S.n).toFixed(1)}`);
console.log(`Sakusa Self-Discipline: avg max ${avg(S.sd).toFixed(1)}, over 10 in ${pct(S.sd, (x) => x > 10)}, over 20 in ${pct(S.sd, (x) => x > 20)}`);
console.log('  by rally end: ' + Object.keys(S.sdAt).slice(0, 12).map((k) => `${+k + 1}:${avg(S.sdAt[k]).toFixed(1)} (n ${S.sdAt[k].length})`).join('  '));
console.log(`Suna Slacking Off: avg min ${avg(S.so).toFixed(1)}, below 7 in ${pct(S.so, (x) => x < 7)}, below 5 in ${pct(S.so, (x) => x < 5)}, below 3 in ${pct(S.so, (x) => x < 3)}`);
console.log('on court (share of rallies): ' + Object.entries(S.court).map(([id, n]) => `${nm(+id)} ${(100 * n / S.rallies).toFixed(0)} %`).join(', '));
console.log('touches per match / crit share: ' + Object.entries(S.touch).map(([id, n]) => `${nm(+id)} ${(n / S.n).toFixed(1)} / ${(100 * (S.crit[id] || 0) / n).toFixed(0)} %`).join(', '));
