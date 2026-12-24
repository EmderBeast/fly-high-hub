#!/usr/bin/env node
// Zeigen CC-Seite und Peak-Seite die Version des Kerns, mit dem sie rechnen? (23.12.2026)
// Peak trägt die Liste "Was ist neu" nicht aus dem Kern. Ihre Nummer blieb deshalb auf 4.63.293 stehen, während der Kern darin schon
// 4.63.322 war. Geprüft wird an einer Kopie: sync.cjs --check meldet eine alte Nummer, --write trägt sie nach und ändert sonst nichts.
// Aufruf: node tools/sim/version-test.cjs
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), {spawnSync} = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..'), T = fs.mkdtempSync(path.join(os.tmpdir(), 'hfh-simver-'));
let fails = 0; const ok = (c, m, more) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (c || !more ? '' : '\n     ' + String(more).trim().split('\n').join('\n     '))); if (!c) fails++; };
const sync = (...a) => { const r = spawnSync(process.execPath, [path.join(__dirname, 'sync.cjs'), ...a, '--root', T], {encoding: 'utf8'}); return {code: r.status, out: r.stdout + r.stderr}; };
const RE = /HFH\.VERSION = '([^']+)'/, file = f => path.join(T, f), read = f => fs.readFileSync(file(f), 'utf8');

try {
  const core = JSON.parse(fs.readFileSync(path.join(ROOT, 'sim/core/manifest.json'), 'utf8')).version;
  for (const f of ['cc/index.html', 'peak/index.html']) ok((fs.readFileSync(path.join(ROOT, f), 'utf8').match(RE) || [])[1] === core, `${f} zeigt die Version des Kerns (${core})`);

  for (const d of ['sim/core', 'wiki/lib', 'cc/data']) fs.mkdirSync(file(d), {recursive: true});
  fs.cpSync(path.join(ROOT, 'peak/data'), file('peak/data'), {recursive: true}); fs.cpSync(path.join(ROOT, 'sim/core'), file('sim/core'), {recursive: true});
  for (const f of ['cc/index.html', 'peak/index.html', 'wiki/lib/engine.js', ...fs.readdirSync(path.join(ROOT, 'cc/data')).filter(f => f.startsWith('changelog.')).map(f => 'cc/data/' + f)]) fs.copyFileSync(path.join(ROOT, f), file(f));
  const old = "HFH.VERSION = '4.0.1'";
  fs.writeFileSync(file('peak/index.html'), read('peak/index.html').replace(RE, old));
  const was = {peak: read('peak/index.html'), cc: read('cc/index.html'), wiki: read('wiki/lib/engine.js')};

  let r = sync('--check'); ok(r.code === 1 && /Peak-Seite.*WEICHT AB: Version/.test(r.out), '--check meldet eine alte Nummer auf der Peak-Seite', r.out);
  r = sync('--write'); ok(r.code === 0 && /Peak-Seite.*geschrieben/.test(r.out), '--write trägt sie nach', r.out);
  ok(read('peak/index.html') === was.peak.replace(old, `HFH.VERSION = '${core}'`), 'auf der Peak-Seite ändert sich nur die Nummer');
  ok(read('cc/index.html') === was.cc && read('wiki/lib/engine.js') === was.wiki, 'die anderen Stellen bleiben, wie sie sind');
  r = sync('--check'); ok(r.code === 0, 'danach ist --check grün', r.out);
} finally { fs.rmSync(T, {recursive: true, force: true}); }
console.log(fails ? `\n${fails} Fehler` : '\nalles ok'); process.exit(fails ? 1 : 0);
