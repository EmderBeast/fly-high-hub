// tools/cc/bald-messen.cjs muss die Zeitachse „Bald in Global“ in der geteilten Seite finden, nachmessen und wieder eintragen können. (24.12.2026)
// Am selben Tag zog die Tabelle nach cc/data/ um: Das Werkzeug suchte sie noch in cc/index.html und brach sofort ab. Geprüft wird an einer Kopie, wenige Matches genügen dafür.
// Run: node tools/cc/bald-messen-test.cjs
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bald-')), seite = path.join(dir, 'index.html'); let fail = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; }, lauf = (...a) => spawnSync(process.execPath, [path.join(__dirname, 'bald-messen.cjs'), ...a], { encoding: 'utf8' });
const soon = () => { const m = require('../cc-seite.cjs')(p => fs.readFileSync(p === 'cc/index.html' ? seite : path.join(ROOT, p), 'utf8')).match(/^HFH\.SOON = (\{.*\});?\s*$/m); return m && JSON.parse(m[1]); };
try {
  fs.copyFileSync(path.join(ROOT, 'cc/index.html'), seite); const vor = soon(), echt = lauf('--n', '25', '--pruefen'), r = lauf('--n', '25', '--seite', seite), S = soon();
  ok(vor && /^Kern .* Teams/m.test(echt.stdout), `liest die geteilte Seite (${(echt.stdout.split('\n')[0] || echt.stderr.split('\n').find(z => /Error/.test(z)) || 'keine Ausgabe').trim()})`);
  ok(r.status === 0 && S && S.m === 25 && S.ver === fs.readFileSync(seite, 'utf8').match(/HFH\.VERSION = '([^']+)'/)[1], `trägt die neuen Werte ein (${S ? `${S.m} Matches, ${S.ver}` : 'Tabelle weg'})`);
  const anders = S ? Object.keys(vor.tl).filter(o => vor.tl[o].length !== S.tl[o].length || vor.tl[o].some((g, i) => ['a', 'b', 's', 'e', 'li', 'x'].some(k => JSON.stringify(g[k]) !== JSON.stringify(S.tl[o][i][k])))) : ['alle'];
  ok(!anders.length, `Teams und Zeiträume bleiben, wie sie sind${anders.length ? ': anders bei ' + anders.join(', ') : ''}`);
} finally { fs.rmSync(dir, { recursive: true, force: true }); }
console.log(fail ? `${fail} Fehler` : 'alles in Ordnung'); process.exit(fail ? 1 : 0);
