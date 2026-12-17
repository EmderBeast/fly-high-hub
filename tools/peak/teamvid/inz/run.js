// node run.js variants.json out.json   (WORKERS env; resumes: keys already in out.json are skipped)
const {Worker, isMainThread, parentPort} = require('worker_threads');
process.env.LIVE = process.env.LIVE || '../../peak';
if (!isMainThread) { const L = require(__dirname + '/lib.js');
  parentPort.on('message', (j) => { const t0 = Date.now(); let v; try { v = L.evalT(j.team, j.side, j.per, j.seed || 5000, j.cc, j.po); } catch (e) { v = null; console.error(j.key, e.message); } parentPort.postMessage({key: j.key, win: v, ms: Date.now() - t0}); }); return; }
const fs = require('fs'); const V0 = JSON.parse(fs.readFileSync(process.argv[2])); let out = {}; try { out = JSON.parse(fs.readFileSync(process.argv[3])); } catch (e) {}
const V = V0.filter((v) => !(v.key in out)); let i = 0, done = 0; const N = +process.env.WORKERS || 4; const t0 = Date.now();
if (!V.length) { console.error('nothing to do'); process.exit(0); }
for (let w = 0; w < N; w++) { const wk = new Worker(__filename); const next = () => { if (i >= V.length) { wk.terminate(); return; } wk.postMessage(V[i++]); };
  wk.on('message', (m) => { out[m.key] = m.win; done++; if (done % 8 == 0 || done == V.length) { fs.writeFileSync(process.argv[3], JSON.stringify(out, null, 0)); process.stderr.write(done + '/' + V.length + ' ' + Math.round((Date.now() - t0) / 1000) + 's\n'); } next(); }); next(); }
