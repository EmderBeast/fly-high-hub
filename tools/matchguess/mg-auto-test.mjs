// Match Guess ohne PC und Spiel: der Lauf auf dem PC (pc/mg_auto_test.py) und die Tagesdaten in der GitHub Action (auto.py).
//   node tools/matchguess/mg-auto-test.mjs
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const py = (file, cwd) => {
  for (const exe of ['python3', 'python']) {
    const r = spawnSync(exe, ['-B', file], { cwd, encoding: 'utf8', env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
    if (!r.error && r.status !== 9009) return r;   // 9009: der Platzhalter von Windows, wenn Python fehlt
  }
  return null;
};
let bad = 0;
const ok = (c, was, mehr = '') => { bad += !c; console.log((c ? 'ok   ' : 'FAIL ') + was + (c ? '' : '\n' + mehr)); };

const pc = py(path.join(HERE, 'pc', 'mg_auto_test.py'), HERE);
if (!pc) {
  console.log('Python fehlt, übersprungen');
  process.exit(process.env.CI ? 1 : 0);
}
ok(pc.status === 0, 'Lauf auf dem PC (mg_auto_test.py)', (pc.stdout + pc.stderr).split('\n').filter(l => !/^(ok |\d{4}-)/.test(l)).join('\n'));

const tmp = mkdtempSync(path.join(tmpdir(), 'mg-auto-'));
try {
  // ohne die echten Mitschnitte: Ein neuer Tag wird erst nach dem Hochladen gerechnet, von der Action "Match Guess auto"
  cpSync(HERE, tmp, { recursive: true, filter: f => !/^(capture|pc)$|__pycache__/.test(path.relative(HERE, f)) });
  mkdirSync(path.join(tmp, 'capture'));
  const days = path.join(tmp, 'data', 'auto-days.json'), before = readFileSync(days, 'utf8');
  writeFileSync(path.join(tmp, 'capture', 'term0.json'), JSON.stringify({ term: 0, captured: '2026-12-23T06:43:23Z', records: [] }));
  const r = py(path.join(tmp, 'auto.py'), tmp);
  ok(r.status === 0, 'Tagesdaten: ein leerer Stand zwischen zwei Runden bricht die Rechnung nicht ab', r.stderr);
  ok(JSON.stringify(JSON.parse(readFileSync(days, 'utf8'))) === JSON.stringify(JSON.parse(before)), 'und ändert keinen Tag');
  ok(!('0' in JSON.parse(readFileSync(path.join(tmp, 'data', 'terms.json'), 'utf8'))), 'und legt keine Runde 0 an');
} finally { rmSync(tmp, { recursive: true, force: true }); }
console.log(bad ? `\n${bad} FEHLER` : '\nalles ok');
process.exit(bad ? 1 : 0);
