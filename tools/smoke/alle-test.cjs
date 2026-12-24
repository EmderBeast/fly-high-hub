// Aufteilung der Prüfungen auf mehrere Rechner (tools/smoke/alle.cjs --teil, .github/workflows/smoke.yml): zusammen läuft jede Prüfung genau einmal (24.12.2026).
// Fehlte in der Action ein Teil, blieben Tests liegen und trotzdem wäre alles grün.   node tools/smoke/alle-test.cjs
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..'), liste = (...a) => execFileSync(process.execPath, ['tools/smoke/alle.cjs', '--liste', '--ohne-seiten', ...a], { cwd: ROOT, encoding: 'utf8' }).trim().split('\n').sort();
let bad = 0; const ok = (x, t) => { if (!x) bad++; console.log((x ? 'ok   ' : 'FAIL ') + t); };
const yml = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'smoke.yml'), 'utf8'), teile = (/^ +part: \[([^\]]+)\]/m.exec(yml) || [, ''])[1].split(',').map(x => x.trim()).filter(Boolean);
const alle = liste(), je = teile.map(t => liste('--teil', t));
ok(teile.length > 1 && /alle\.cjs --ohne-seiten --teil \$\{\{ matrix\.part \}\}/.test(yml), `die Action startet ${teile.length} Teile: ${teile.join(', ')}`);
ok(je.flat().sort().join() === alle.join() && alle.length > 100, `zusammen genau alle ${alle.length} Prüfungen, keine doppelt: ${je.map(x => x.length).join(' + ')}`);
ok(/^ {2}checks:\n {4}needs: half\n {4}if: \$\{\{ always\(\) \}\}/m.test(yml) && /test "\$\{\{ needs\.half\.result \}\}" = success/.test(yml), '„checks“ ist nur grün, wenn beide Teile grün sind, auch nach einem Abbruch');
process.exitCode = bad ? 1 : 0;
