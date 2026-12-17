// Round B: memories closer (per player the 5 best of round A plus the current one, tier 1 and tier 5, 150 matches per opponent, own seeds)
// node genB.js [base.json] [side]  -> out/vB_<side>.json
process.env.LIVE = process.env.LIVE || '../../peak';
const L = require(__dirname + '/lib.js'); const {clone} = L; const fs = require('fs');
const baseF = process.argv[2] || __dirname + '/out/def.json', side = process.argv[3] || 'd';
const base0 = (j => j.team || j)(JSON.parse(fs.readFileSync(baseF, 'utf8'))), o = require(__dirname + `/out/oA_${side}.json`);
const IDS = [5604, 5602, 5305, 5603, 5304, 5601, 5605], OWN = {5604: 215604, 5602: 235602, 5305: 225305, 5603: 255603, 5304: 215304, 5601: 225601, 5605: 245605};
const V = [{key: 'B:base', team: clone(base0), side, per: 300, seed: 9000}];
for (const id of IDS) { const sc = {};
  for (const [k, v] of Object.entries(o)) { const p = k.split(':'); if (p[0] === 'm' && +p[1] === id && p[2] !== 'none') sc[p[2]] = Math.max(sc[p[2]] || 0, v); }
  const top = Object.entries(sc).sort((a, b) => b[1] - a[1]).slice(0, 5).map((x) => +x[0]);
  for (const m of [...new Set([L.get(base0, id).memory.id, OWN[id], ...top])]) for (const lv of [1, 5]) { const t = clone(base0); L.get(t, id).memory = {id: m, lv}; V.push({key: `B:${id}:${m}:${lv}`, team: t, side, per: 150, seed: 9000}); }
  const t = clone(base0); L.get(t, id).memory = null; V.push({key: `B:${id}:none:0`, team: t, side, per: 150, seed: 9000}); }
fs.writeFileSync(__dirname + `/out/vB_${side}.json`, JSON.stringify(V)); console.log(V.length, V.reduce((s, v) => s + v.per * 8, 0));
