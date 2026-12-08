// 05.12.2026: ranking of the meta from a res file (default out/metares10.json) next to the page's stored M.res (live9 = 4.63.251).
// Japan = every team against every team, Global = Global teams only against Global teams. usage: LIVE=live10 node rank10.js [res.json] [top]
const fs = require('fs');
const {M} = require('./harness9.js')();
const res = process.argv[2] ? JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).res : M.res, TOP = +(process.argv[3] || 8);
const oldS = fs.readFileSync(__dirname + '/live9/peak-meta-cal.js', 'utf8'), oi = oldS.indexOf('  M.res = ') + 10, old = JSON.parse(oldS.slice(oi, oldS.indexOf('];', oi) + 1));
const agg = (R, side, pool) => { const o = {}; for (const [a, d, w] of R) { if (a >= M.atk.length || d >= M.def.length) continue; const t = side === 'a' ? M.atk[a] : M.def[d], u = side === 'a' ? M.def[d] : M.atk[a];
  if (pool === 'g' && !(t.global && u.global)) continue; const k = side === 'a' ? a : d; o[k] = o[k] || [0, 0]; o[k][0] += w; o[k][1]++; } return o; };
for (const pool of ['jp', 'g']) for (const side of ['a', 'd']) {
  const n = agg(res, side, pool), o = agg(old, side, pool);
  const ks = Object.keys(n).sort((x, y) => side === 'a' ? n[y][0] / n[y][1] - n[x][0] / n[x][1] : n[x][0] / n[x][1] - n[y][0] / n[y][1]);
  const oRank = Object.keys(o).sort((x, y) => side === 'a' ? o[y][0] / o[y][1] - o[x][0] / o[x][1] : o[x][0] / o[x][1] - o[y][0] / o[y][1]);
  console.log(`== ${pool === 'g' ? 'Global' : 'Japan'} ${side === 'a' ? 'attack (win %)' : 'defense (attackers win %)'}`);
  for (const k of ks.slice(0, TOP)) { const t = side === 'a' ? M.atk[k] : M.def[k];
    console.log(`#${k}`.padEnd(4), (n[k][0] / n[k][1] * 100).toFixed(1).padStart(5), '| before', o[k] ? (o[k][0] / o[k][1] * 100).toFixed(1).padStart(5) + ' rank ' + (oRank.indexOf(k) + 1) : '  -  ', '|', t.names.join(', '), '| Li', t.liName); }
}
