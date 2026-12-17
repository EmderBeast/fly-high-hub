// node show.js out/oA_d.json : round A by group, best first (win rate in %, difference to the base in points)
process.env.LIVE = process.env.LIVE || '../../peak';
const o = require(require('path').resolve(process.argv[2])); const {D} = require(__dirname + '/lib.js');
const nm = (id) => (D.charById[id] ? D.charById[id].name.replace(/^(\S+) (\S+)/, '$2') : id), mn = (id) => (D.memById[id] ? D.memById[id].name.replace(/^.*?: /, '') : id);
const val = (v) => (typeof v === 'object' && v ? v.v : v); const base = val(o.base), b150 = val(o.base150) || base;
console.log('base', (base * 100).toFixed(1), 'base150', (b150 * 100).toFixed(1), o.base && o.base.po ? 'per opponent ' + o.base.po.map((x) => (x * 100).toFixed(0)).join(' ') : '');
const G = {}; for (const [k, v] of Object.entries(o)) { const p = k.split(':'); const g = ['m', 'r', 'p', 'ps', 'pm', 'pr', 'bud'].includes(p[0]) ? p[0] + ':' + p[1] : p[0]; (G[g] = G[g] || []).push([k, val(v), v && v.po]); }
for (const [g, arr] of Object.entries(G)) { if (g === 'base' || g === 'base150') continue; arr.sort((a, b) => b[1] - a[1]); const id = +g.split(':')[1]; const lim = /^(m|ps|pm|pr):/.test(g) ? 7 : /^bud/.test(g) ? 6 : 40;
  console.log('== ' + g + (id ? ' ' + nm(id) : ''));
  for (const [k, v, po] of arr.slice(0, lim)) { const p = k.split(':'); let lab = p.slice(1).join(':');
    if (p[0] === 'm') lab = p[2] === 'none' ? 'none' : mn(+p[2]) + ' T' + p[3]; if (p[0] === 'bud') lab = nm(+p[2]); if (p[0] === 'li') lab = nm(+p[1]) + ' ' + p[2]; if (p[0] === 'coach') lab = D.coaches.find((c) => c.id === +p[1]).name; if (/^(r|p)$/.test(p[0])) lab = p[2]; if (/^(ps|pm|pr)$/.test(p[0])) lab = p.slice(2).join(' ');
    console.log('  ' + (v * 100).toFixed(1).padStart(5) + ' ' + ((v - b150) * 100 >= 0 ? '+' : '') + ((v - b150) * 100).toFixed(1).padStart(5) + '  ' + lab + (po ? '   [' + po.map((x) => (x * 100).toFixed(0)).join(' ') + ']' : '')); } }
