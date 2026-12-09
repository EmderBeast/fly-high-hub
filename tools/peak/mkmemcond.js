// memcond.json (+ memcond_none.json) -> peak/memcond-data.js (window.PEAK_MEMCOND), see memcond.js
const fs = require('fs'), R = require('./memcond.json'), N = fs.existsSync(__dirname + '/memcond_none.json') ? require('./memcond_none.json') : null;
const r2 = v => Math.round(v * 100) / 100;
const pairs = res => { const g = {}; for (const m of res.meta) { const k = [m.side, m.rank, m.id, m.test].join('|'); const x = g[k] = g[k] || {id: m.id, test: m.test, own: m.own, side: m.side, rank: m.rank}; x[(m.mem === m.test ? 'M' : 'O') + m.off] = m.v; } return Object.values(g).filter(v => isFinite(v.M0 - v.O0) && isFinite(v.M1 - v.O1)); };
const stat = a => { const n = a.length, mu = a.reduce((s, x) => s + x, 0) / n, sd = Math.sqrt(a.reduce((s, x) => s + (x - mu) ** 2, 0) / Math.max(1, n - 1)); return [r2(mu * 100), r2(sd / Math.sqrt(n) * 100)]; };
const agg = (list, key) => { const out = {}; for (const v of list) { const k = v.id + '|' + v.test; (out[k] = out[k] || []).push(v); }
  const res = {}; for (const [k, a] of Object.entries(out)) { if (a.every(v => v.M0 === v.O0 && v.M1 === v.O1)) continue; // the memory never matters there (he does not play)
    const [id, mem] = k.split('|').map(Number);
    (res[id] = res[id] || []).push({mem, [key]: a[0].own === 1 ? null : a[0].own, with: stat(a.map(v => v.M0 - v.O0)), without: stat(a.map(v => v.M1 - v.O1)), teams: a.length,
      byTeam: a.map(v => [v.side + v.rank, r2((v.M0 - v.O0) * 100), r2((v.M1 - v.O1) * 100)])}); }
  return res; };
const out = {ver: R.ver, date: '08.12.2026', per: R.per * R.opps, pool: 'Global',
  how: 'Global-Meta der Peak-Seite: Top 6 Angriffsteams und Top 6 Verteidigungen, jeder Spieler der passenden Position. Memory gegen die eigene Memory des Spielers, je 200 Matches (Top 5 der Gegenseite, gleiche Seeds); einmal das Team wie es ist (mit Debuffern), einmal mit allen Debuffs des Teams abgeschaltet (ohne Debuffer). Werte: Unterschied der Siegquote in Prozentpunkten, Mittel über die Teams, ± Standardfehler.',
  chars: agg(pairs(R), 'own')};
if (N) out.none = agg(pairs(N), 'vs');
fs.writeFileSync(process.argv[2] || __dirname + '/memcond-data.js', '/* Peak Challenge – memories that need a debuffed opponent, with and without debuffers in the team (tools/peak/memcond.js, 08.12.2026). */\nwindow.PEAK_MEMCOND = ' + JSON.stringify(out) + ';\n');
console.log(JSON.stringify(out.chars[5701]), JSON.stringify(out.none && out.none[5701]));
