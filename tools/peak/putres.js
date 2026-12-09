// 08.12.2026: put out/metares11.json into LIVE/peak-meta-cal.js (M.res, date, note in the header)
const fs = require('fs'), W = __dirname + '/' + (process.env.LIVE || 'live');
const j = JSON.parse(fs.readFileSync(__dirname + '/out/metares11.json', 'utf8'));
let s = fs.readFileSync(W + '/peak-meta-cal.js', 'utf8');
const i = s.indexOf('  M.res = ['), e = s.indexOf('];\n', i); if (i < 0 || e < 0) throw new Error('res');
const old = JSON.parse(s.slice(i + 10, e + 1)); if (old.length !== j.res.length) throw new Error('pairs ' + old.length + ' vs ' + j.res.length);
s = s.slice(0, i) + '  M.res = ' + JSON.stringify(j.res) + s.slice(e + 1);
const t = /  M\.seeds = (\d+); M\.date = "[0-9-]+"; M\.resEngine = "[0-9.]+"; M\.cal = true;/; if (!t.test(s)) throw new Error('tail');
s = s.replace(t, `  M.seeds = ${j.n}; M.date = "2026-12-08"; M.resEngine = "${j.engine}"; M.cal = true;`);
s = s.replace(/^(\/\*[^\n]*\n)/, `$1 * 08.12.2026: every pairing again after the specialty fix of the PvP (the defense keeps its own specialty, the attacker may counter it).\n`);
fs.writeFileSync(W + '/peak-meta-cal.js', s); console.log('ok', j.res.length);
