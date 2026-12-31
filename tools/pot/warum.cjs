#!/usr/bin/env node
// Die „Warum?“-Texte des Potential-Guides neu bauen (HFH.POT_WHY, fünf Sprachen, cc/data/potguide_why.<Prüfsumme>.js). 25.12.2026
//
// Die Texte rechnet das Simulator-Repo (tools/potguide/math.js, whystamina.js und whymath.js): eigene Werte jeder Karte mit ihrem Guide-Aufbau, dazu die
// Abstände aus dem Test. Der Guide selbst (HFH.POT_GUIDE) wird im Hub gepflegt. Dieses Werkzeug gibt ihn dorthin und trägt die neuen Texte in die Seite ein.
// Nötig nach jeder Änderung an HFH.POT_GUIDE (tools/pot/rolle.cjs --write) und nach neuen Regeln im Simulator, die Werte ändern.
//
//   node tools/pot/warum.cjs --from <Ordner des Simulator-Repos> [--probe <datei.js>]     (--probe: nur in diese Datei schreiben, die Seite bleibt)
// Dauert etwa zwei Minuten. Danach node tools/pot/build.cjs (pot/data.js nennt den neuen Dateinamen). Das Simulator-Repo muss auf demselben Stand sein wie
// sim/core im Hub, sonst passen die Zahlen nicht zur Seite; das prüft das Werkzeug.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), {execFile, execFileSync} = require('child_process');
const ROOT = path.join(__dirname, '..', '..'), arg = n => { const i = process.argv.indexOf(n); return i < 0 ? '' : process.argv[i + 1]; };
const from = arg('--from') && path.resolve(arg('--from')), probe = arg('--probe') && path.resolve(arg('--probe'));
if (!from || !fs.existsSync(path.join(from, 'tools', 'potguide', 'whymath.js'))) { console.error('Ordner des Simulator-Repos fehlt: --from <Ordner>'); process.exit(2); }
const run = (file, args, env) => new Promise((ok, no) => execFile('node', [path.join(from, 'tools', 'potguide', file), ...args], {env: Object.assign({}, process.env, env), maxBuffer: 1 << 26}, (e, out) => e ? no(e) : ok(out.trim().split('\n').pop())));

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'warum-')), file = n => path.join(dir, n), page = require('../cc-seite.cjs')();
  const a = page.indexOf('// ---- potguide.js'), z = page.indexOf('\n// ---- ', a + 5); if (a < 0 || z < 0) throw new Error('potguide.js nicht in der Seite gefunden');
  fs.writeFileSync(file('guide.js'), page.slice(a, z) + '\n');
  const here = JSON.parse(fs.readFileSync(path.join(ROOT, 'sim', 'core', 'manifest.json'), 'utf8')).version, there = /HFH\.VERSION\s*=\s*'([\d.]+)'/.exec(fs.readFileSync(path.join(from, 'src', 'changelog.js'), 'utf8'));
  if (there && here && there[1] !== here) throw new Error(`Simulator-Repo hat ${there[1]}, der Hub ${here}`);
  const env = {POTGUIDE: file('guide.js'), MATH: file('math.json'), STAMINA: file('stamina.json'), OUT: probe || file('why.js')};
  console.log((await Promise.all([run('math.js', ['40'], env), run('whystamina.js', ['60'], env)])).join('\n'));
  console.log(await run('whymath.js', [], env));
  if (probe) return console.log('geschrieben:', probe);

  const text = fs.readFileSync(env.OUT, 'utf8'), head = text.slice(0, text.indexOf('*/') + 2), line = text.slice(text.indexOf('HFH.POT_WHY = '));
  if (!line.endsWith('};\n') || line.trim().includes('\n')) throw new Error('HFH.POT_WHY steht nicht in einer Zeile');
  const slim = x => execFileSync('python3', ['-B', path.join(ROOT, 'tools', 'cc-schlank.py'), ...x], {cwd: ROOT, stdio: ['ignore', 'pipe', 'inherit']}).toString(), cc = path.join(ROOT, 'cc', 'index.html');
  slim(['--voll']);
  const s = fs.readFileSync(cc, 'utf8'), i = s.indexOf('// ---- potguide_why.js\n'), j = s.indexOf('*/', i) + 2; if (i < 0 || j < 2) throw new Error('potguide_why.js nicht in der Seite gefunden');
  const rest = s.slice(j).replace(/^\nHFH\.POT_WHY = \{[^\n]*\};(?=\n)/, '');   // stand der Text noch in der Seite, kommt er weg
  fs.writeFileSync(cc, `${s.slice(0, i)}// ---- potguide_why.js\n${head}\n${line.trimEnd()}${rest}`);
  console.log(slim([]).split('\n').filter(x => /POT_WHY|potguide_why/.test(x)).join('\n'));
  fs.rmSync(dir, {recursive: true});
})().catch(e => { console.error(e.message || e); process.exit(1); });
