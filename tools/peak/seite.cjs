// Die Peak-Seite ohne Browser: Rechenkern, Match (HFH.PvP), Daten und Meta-Tabelle aus peak/index.html und peak/peak-*.js, für die Tests in diesem Ordner.
//   const {HFH, D, M, T, ok, ende} = require('./seite.cjs')();      Hub-Ordner: --root <Ordner>, sonst dieser
// li: true = wie im Browser: peak-meta-li.js läuft vor den Daten und setzt bei Teams, deren Libero egal ist, Toobetsu ein (c.liOrig = der alte Libero)
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
module.exports = (more = [], {li = false} = {}) => {
  const at = process.argv.indexOf('--root'), ROOT = path.resolve(at < 0 ? path.join(__dirname, '..', '..') : process.argv[at + 1]), dir = path.join(ROOT, 'peak'), page = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  const c = {console}; c.window = c; c.self = c; c.globalThis = c; c.navigator = {}; vm.createContext(c);
  const script = mark => { const i = page.indexOf(mark); if (i < 0) throw new Error('peak/index.html: ' + mark + ' nicht gefunden'); return page.slice(page.lastIndexOf('>', i) + 1, page.indexOf('</script>', i)); };
  const load = f => vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), c, {filename: f});
  if (li) load('peak-meta-li.js');
  for (const [m, f] of [['window.HFH = window.HFH || {};', 'peak-bundle.js'], ['/* HFH Peak Challenge – PvP match', 'peak-pvp.js'], ['window.HFH_RAW = ', 'peak-data.js']]) vm.runInContext(script(m), c, {filename: f});
  for (const f of ['peak-meta-time.js', 'peak-sub-fix.js', 'peak-meta-res.js', 'peak-meta-cal.js', 'peak-pvpg.js', ...more]) load(f);
  const HFH = c.HFH, D = HFH.loadData(c.HFH_RAW), M = c.PEAK_META, CHEER = HFH.cheerTeam(HFH.cheerMax());
  let fails = 0;
  return {ROOT, page, c, HFH, D, M, T: x => Object.assign({}, x.team || x, {cheer: CHEER}),
    ok: (b, s) => { console.log((b ? 'ok   ' : 'FAIL ') + s); if (!b) fails++; }, ende: () => { console.log(fails ? `\n${fails} FAIL` : '\nall ok'); process.exitCode = fails ? 1 : 0; }};
};
