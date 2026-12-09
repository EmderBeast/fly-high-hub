// 05.12.2026: copy of metares9.js for live10 (engine 4.63.276, team morale as in the game); run with LIVE=live10
// 29.11.2026 (from metares5.js): every meta pairing again with the page in live9 (engine 4.63.250: memories of the new JP characters after the tables, defense bonds stay through its auto-subs).
// (engine 4.63.245: corrections of 4.63.244, JP balance update of 26.11., values per game version) and the page's cheers
// (every cheer at 6 stars for both teams, no account data). N matches per pair (default M.seeds = 96), seeds 1000+.
// -> out/metares11.json {n, engine, res: [[a, d, win, for, against]]}
const {Worker, isMainThread, parentPort} = require('worker_threads');
const fs = require('fs');
if (!isMainThread) { const {HFH, D, M, CHEER} = require('./harness9.js')();
  const wc = t => Object.assign({}, t, {cheer: CHEER});
  parentPort.on('message', ({a, d, n}) => { const r = HFH.pvpSeries(D, wc(M.atk[a].team), wc(M.def[d].team), n, M.rules, 1000); parentPort.postMessage([a, d, +r.winRate.toFixed(4), +(r.ptsFor / r.n).toFixed(3), +(r.ptsAgainst / r.n).toFixed(3)]); });
} else { const {M, HFH} = require('./harness9.js')(), N = +(process.argv[2] || M.seeds), NW = +(process.env.WORKERS || 14);
  const jobs = M.res.map(r => ({a: r[0], d: r[1], n: N})), res = []; let next = 0; const t0 = Date.now();
  console.log('engine', HFH.VERSION, 'pairs', jobs.length, 'n', N);
  for (let w = 0; w < NW; w++) { const wk = new Worker(__filename); const go = () => { if (next < jobs.length) wk.postMessage(jobs[next++]); else wk.terminate(); };
    wk.on('message', r => { res.push(r); if (res.length % 500 === 0) console.log(res.length, '/', jobs.length, ((Date.now() - t0) / 60000).toFixed(1), 'min');
      if (res.length === jobs.length) { res.sort((x, y) => x[0] - y[0] || x[1] - y[1]); fs.writeFileSync('out/metares11.json', JSON.stringify({n: N, engine: HFH.VERSION, res})); console.log('done', ((Date.now() - t0) / 60000).toFixed(1), 'min'); } go(); }); go(); } }
