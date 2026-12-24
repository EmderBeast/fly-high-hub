// 23.12.2026: every pairing of the Peak meta again, in blocks of 48 matches, so a run can stop at any time and go on later
// (metares11.js kept everything in memory and lost it when the machine restarted). One line per block:
// {a, d, b, w, f, g} = attack team, defense team, block, wins, points for, points against. Block b plays the seeds
// 1000 + 48 b … 1000 + 48 b + 47, so blocks 0 and 1 are exactly the 96 matches of metares11.js.
// 24.12.2026: attack teams that always choose the same spiker (team.attackRest) are played a second time on Auto, lines with x: "auto" (M.resAuto, the page
// shows both numbers). The first line names the engine (version, CALIB, checksums of the PvP script and of all teams): a file of another state is refused.
//   WORKERS=4 node metares12.js run <file.jsonl> [blocks = 2] [first = 0]
//   node metares12.js write <file.jsonl> [DD.MM.YYYY]     put the results into peak/peak-meta-cal.js
const {Worker, isMainThread, parentPort} = require('worker_threads');
const fs = require('fs'), path = require('path'), crypto = require('crypto');
process.env.LIVE = process.env.LIVE || '../../peak';
const SIZE = 48, PEAK = path.join(__dirname, process.env.LIVE);
const load = () => require('./harness9.js')(true);
if (!isMainThread) {
  const {HFH, D, M, CHEER} = load(), wc = (t, auto) => Object.assign({}, t, {cheer: CHEER}, auto ? {attackRest: null} : {});
  parentPort.on('message', ({a, d, b, x}) => {
    const r = HFH.pvpSeries(D, wc(M.atk[a].team, x), wc(M.def[d].team), SIZE, M.rules, 1000 + b * SIZE);
    parentPort.postMessage(Object.assign({a, d, b, w: r.wins, f: r.ptsFor, g: r.ptsAgainst}, x ? {x} : {}));
  });
} else {
  const [cmd, file, x1, x2] = process.argv.slice(2);
  if (!/^(run|write)$/.test(cmd || '') || !file) { console.error('usage: node metares12.js run|write <file.jsonl> …'); process.exit(2); }
  const page = fs.readFileSync(PEAK + '/index.html', 'utf8'), core = JSON.parse(fs.readFileSync(path.join(__dirname, '../../sim/core/manifest.json'), 'utf8'));
  const i0 = page.indexOf('/* HFH Peak Challenge – PvP match'), pvp = page.slice(i0, page.indexOf('</script>', i0)), sha = t => crypto.createHash('sha256').update(t).digest('hex').slice(0, 12);
  const {M} = load(), na = M.atk.length, nd = M.def.length;
  const me = {engine: core.version, calib: core.calib, pvp: sha(pvp), teams: sha(JSON.stringify([M.atk, M.def].map(l => l.map(c => c.team)))), size: SIZE};
  const rows = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).flatMap(l => { try { return [JSON.parse(l)]; } catch (e) { return []; } }) : [];
  if (rows.length && JSON.stringify(rows[0]) !== JSON.stringify(me)) { console.error('other engine or teams in ' + file + ': ' + JSON.stringify(rows[0]) + ', the page has ' + JSON.stringify(me)); process.exit(1); }
  const key = r => r.a + '|' + r.d + (r.x ? '|' + r.x : ''), autos = [];
  for (let a = 0; a < na; a++) if (!M.atk[a].hist && M.atk[a].team && M.atk[a].team.attackRest) for (let d = 0; d < nd; d++) if (!M.def[d].hist) autos.push({a, d, x: 'auto'});
  if (cmd === 'run') {
    const blocks = +(x1 || 2), first = +(x2 || 0), have = new Set(rows.slice(1).map(r => key(r) + '|' + r.b)), jobs = [];
    for (let b = first; b < first + blocks; b++) { const add = j => { if (!have.has(key(j) + '|' + b)) jobs.push(Object.assign({b}, j)); };
      for (let a = 0; a < na; a++) for (let d = 0; d < nd; d++) add({a, d}); autos.forEach(add); }
    // teams of today first: a stopped run then already has what the page shows
    jobs.sort((p, q) => p.b - q.b || !!(M.atk[p.a].hist || M.def[p.d].hist) - !!(M.atk[q.a].hist || M.def[q.d].hist));
    if (!rows.length) fs.writeFileSync(file, JSON.stringify(me) + '\n');
    console.log('engine', me.engine, 'CALIB', me.calib, '| teams', na, 'x', nd, '| blocks to play', jobs.length);
    let next = 0, done = 0; const t0 = Date.now(), out = fs.createWriteStream(file, {flags: 'a'});
    for (let k = 0; k < +(process.env.WORKERS || 4) && k < jobs.length; k++) {
      const w = new Worker(__filename), go = () => next < jobs.length ? w.postMessage(jobs[next++]) : w.terminate();
      w.on('message', r => { out.write(JSON.stringify(r) + '\n'); if (++done % 500 === 0 || done === jobs.length) console.log(done, '/', jobs.length, ((Date.now() - t0) / 60000).toFixed(1), 'min'); go(); });
      w.on('error', e => { throw e; }); go();
    }
  } else {
    const sum = {}; for (const r of rows.slice(1)) { const o = sum[key(r)] = sum[key(r)] || {b: new Set(), w: 0, f: 0, g: 0}; if (o.b.has(r.b)) continue; o.b.add(r.b); o.w += r.w; o.f += r.f; o.g += r.g; }
    const counts = new Set(), res = [], get = k => { const o = sum[k]; if (!o) throw new Error('pairing missing: ' + k); const n = o.b.size * SIZE; counts.add(n); return [+(o.w / n).toFixed(4), +(o.f / n).toFixed(3), +(o.g / n).toFixed(3)]; };
    for (let a = 0; a < na; a++) for (let d = 0; d < nd; d++) res.push([a, d, ...get(a + '|' + d)]);
    const resAuto = autos.map(j => [j.a, j.d, get(key(j))[0]]);
    if (counts.size !== 1) throw new Error('pairings with different numbers of matches: ' + [...counts].join(', '));
    const n = [...counts][0], date = x1 || new Date().toLocaleDateString('de-DE', {day: '2-digit', month: '2-digit', year: 'numeric'}), iso = date.split('.').reverse().join('-');
    let s = fs.readFileSync(PEAK + '/peak-meta-cal.js', 'utf8');
    const put = (name, v) => { const i = s.indexOf(`  M.${name} = [`), line = `  M.${name} = ${JSON.stringify(v)};\n`; if (i >= 0) { const e = s.indexOf('];\n', i); s = s.slice(0, i) + line + s.slice(e + 3); return true; } return line; };
    if (put('res', res) !== true) throw new Error('M.res not found');
    const more = put('resAuto', resAuto); if (more !== true) { const i = s.indexOf('];\n', s.indexOf('  M.res = [')) + 3; s = s.slice(0, i) + more + s.slice(i); }
    const tail = /  M\.seeds = \d+; M\.date = "[0-9-]+"; M\.resEngine = "[0-9.]+"; M\.cal = true;/; if (!tail.test(s)) throw new Error('last line of M not found');
    s = s.replace(tail, `  M.seeds = ${n}; M.date = "${iso}"; M.resEngine = "${me.engine}"; M.cal = true;`);
    fs.writeFileSync(PEAK + '/peak-meta-cal.js', s); console.log('peak-meta-cal.js:', res.length, 'pairings and', resAuto.length, 'on Auto,', n, 'matches each, engine', me.engine);
  }
}
