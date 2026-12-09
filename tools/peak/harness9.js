// 29.11.2026 (from harness5.js): the Peak page in LIVE (default live9, engine 4.63.250) in a sandbox: the bundle (engine, kits, data index,
// cheers without account data), the PvP script, HFH_RAW + PEAK_META, then peak-meta-time.js, peak-sub-fix.js, peak-meta-res.js,
// peak-meta-cal.js like the page. CHEER as on the page: every cheer at 6 stars for both teams. -> {c, HFH, D, M, CHEER}
const fs = require('fs'), vm = require('vm'), W = __dirname + '/' + (process.env.LIVE || 'live9');
module.exports = () => {
  const c = {console}; c.window = c; c.globalThis = c; c.navigator = {}; vm.createContext(c);
  const page = fs.readFileSync(W + '/index.html', 'utf8');
  const script = mark => { const i = page.indexOf(mark); if (i < 0) throw new Error('no ' + mark); const a = page.lastIndexOf('>', i) + 1, b = page.indexOf('</script>', i); return page.slice(a, b); };
  vm.runInContext(script('window.HFH = window.HFH || {};'), c, {filename: 'bundle.js'});
  vm.runInContext(script('/* HFH Peak Challenge – PvP match'), c, {filename: 'pvp.js'});
  vm.runInContext(script('window.HFH_RAW = '), c, {filename: 'data.js'});
  for (const f of ['peak-meta-time.js', 'peak-sub-fix.js', 'peak-meta-res.js', 'peak-meta-cal.js']) vm.runInContext(fs.readFileSync(W + '/' + f, 'utf8'), c, {filename: f});
  const D = c.HFH.loadData(c.HFH_RAW), CHEER = c.HFH.cheerTeam(c.HFH.cheerMax());
  return {c, HFH: c.HFH, D, M: c.PEAK_META, CHEER};
};
