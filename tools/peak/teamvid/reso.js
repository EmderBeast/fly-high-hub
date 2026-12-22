// Resonance scale for a team video, one of the 7 players at a time (the others stay maxed), as defense and as attack,
// same opponents and seeds for every level. Two ways:
//   step:   only the resonance step (skills stay maxed, R0..R4 forced; R6 gives nothing, so the full build counts as R5)
//   ladder: what a player really gets, skill levels that just reach R1..R5 (S4 first): see LADDER
//   node teamvid/reso.js teamvid/out/reso.json          (step; LIVE=../../peak, WORKERS=4, about 25 min)
//   node teamvid/reso.js teamvid/out/ladder.json ladder
const {Worker, isMainThread, parentPort} = require('worker_threads');
const L = require(__dirname + '/lib.js'); const {HFH} = L;
const orig = HFH.resFromSkills; let force = null;
HFH.resFromSkills = (ch, sk) => force && ch && ch.id === force.id ? force.r : orig(ch, sk);
const LADDER = [[1,1,1,1], [1,1,1,3], [1,1,1,5], [2,2,1,5], [3,3,1,5]];   // total 4, 6, 8, 10, 12 = R1..R5
const run = j => { const t = L.team();
  if (j.lad != null) { const p = [...Object.values(t.slots), t.libero].find(x => x.id === j.id); const [a, b, c, d] = LADDER[j.lad]; p.skill = {S1: a, S2: b, S3: c, S4: d}; }
  force = j.r != null ? {id: j.id, r: j.r} : null; const v = L.evalT(t, j.side, j.per, j.seed, null, false); force = null; return v; };
if (!isMainThread) { parentPort.on('message', j => parentPort.postMessage({key: j.key, v: run(j)})); }
else {
  const fs = require('fs'), out = process.argv[2]; const t = L.team();
  const ids = [...Object.values(t.slots), t.libero].map(p => p.id);
  const V = [];
  for (const side of ['d', 'a']) { V.push({key: side + ':full', side, per: 300, seed: 21000});
    const lad = process.argv[3] === 'ladder';
    for (const id of ids) for (let r = 0; r < 5; r++) V.push(lad ? {key: `${side}:${id}:${r}`, id, lad: r, side, per: 300, seed: 21000} : {key: `${side}:${id}:${r}`, id, r, side, per: 300, seed: 21000}); }
  const res = {}; let i = 0, done = 0; const N = +process.env.WORKERS || 4;
  for (let w = 0; w < N; w++) { const wk = new Worker(__filename); const next = () => i >= V.length ? wk.terminate() : wk.postMessage(V[i++]);
    wk.on('message', m => { res[m.key] = m.v; fs.writeFileSync(out, JSON.stringify(res)); if (++done % 10 === 0 || done === V.length) process.stderr.write(done + '/' + V.length + '\n'); next(); }); next(); }
}
