// Zwei Branches ändern die geteilte CC-Seite: python3 tools/cc-schlank.py --merge bringt beide zusammen. Aufruf:
//   node tools/hub/cc-merge-test.cjs [Hub-Ordner]      (braucht git und python3, ohne npm-Pakete, ohne Browser, rund 10 Sekunden)
// Alles in einem Wegwerf-Repo: a und b ändern verschiedene Funktionen, CSS, Texte und „Was ist neu“, c dieselbe Zeile wie a
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), {spawnSync} = require('child_process');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), T = fs.mkdtempSync(path.join(os.tmpdir(), 'cc-merge-'));
let bad = 0;
const ok = (name, list) => { const l = [].concat(list || []).filter(Boolean); console.log((l.length ? 'FEHLER ' : 'ok     ') + name); l.slice(0, 12).forEach(x => console.log('         ' + x)); if (l.length) bad++; };
const at = f => path.join(T, f), read = f => fs.readFileSync(at(f), 'utf8'), write = (f, t) => fs.writeFileSync(at(f), t);
const git = (...a) => { const r = spawnSync('git', ['-C', T, '-c', 'user.name=Test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', '-c', 'core.autocrlf=false', ...a], {encoding: 'utf8', maxBuffer: 1 << 28}); if (r.status) throw new Error(`git ${a[0]}: ${r.stderr || r.stdout}`); return r.stdout; };
const python = (...a) => { for (const exe of ['python3', 'python']) { const r = spawnSync(exe, a, {cwd: T, encoding: 'utf8', maxBuffer: 1 << 26, env: {...process.env, PYTHONIOENCODING: 'utf-8'}}); if (!r.error && r.status !== 9009) return r; } return null; };   // 9009: Windows ohne Python
const swap = (t, a, b) => { if (t.split(a).length !== 2) throw new Error(`Stelle für die Probe fehlt: ${a}`); return t.replace(a, () => b); };
// eine Datei aus cc/data/ ändern und umbenennen, so wie sie nach einem Lauf von tools/cc-schlank.py heißen würde
function teil(name, hash, f) {
  const old = fs.readdirSync(at('cc/data')).find(x => x.startsWith(name + '.')), neu = old.replace(/\.[0-9a-f]{10}\./, `.${hash.repeat(10)}.`);
  write('cc/data/' + neu, f(read('cc/data/' + old))); fs.rmSync(at('cc/data/' + old)); write('cc/index.html', swap(read('cc/index.html'), old, neu)); return '/cc/data/' + neu;
}
const seite = f => write('cc/index.html', f(read('cc/index.html')));
const text = (hash, vor, de, en, fr, es) => { seite(t => swap(t, `\n  '${vor}': [`, `\n  '${de}': ['${en}'],\n  '${vor}': [`)); return [['fr', fr], ['es', es]].map(([c, x]) => teil('i18n_' + c, hash, t => swap(t, `\n"${vor}": `, `\n"${de}": "${x}",\n"${vor}": `))); };
const commit = m => { git('add', '-A'); git('commit', '-q', '-m', m); };

(function () {
  if (!python('-c', '')) { ok('Zusammenführen' + (process.env.CI ? '' : ' (Python fehlt, nicht geprüft)'), process.env.CI && 'Python fehlt'); return; }
  const page = fs.readFileSync(path.join(ROOT, 'cc/index.html'), 'utf8'), js = [...page.matchAll(/<script src="([\w./-]+)/g)].map(m => path.posix.join(m[1][0] === '/' ? '.' : 'cc', m[1]));
  for (const f of ['cc/index.html', ...js.filter(f => fs.existsSync(path.join(ROOT, f))), ...fs.readdirSync(path.join(ROOT, 'cc/data')).map(x => 'cc/data/' + x),
    ...fs.readdirSync(path.join(ROOT, 'tools')).filter(x => /\.py$/.test(x)).map(x => 'tools/' + x)]) {
    fs.mkdirSync(path.dirname(at(f)), {recursive: true}); fs.writeFileSync(at(f), /\.(js|css|html|py)$/.test(f) ? fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n') : fs.readFileSync(path.join(ROOT, f))); }
  git('init', '-q'); git('config', 'user.name', 'Test'); git('config', 'user.email', 'test@example.com');   // tools/cc_merge.py ruft git selbst auf, auf GitHub gibt es keinen Namen
  commit('Vorgänger'); git('branch', 'b'); git('branch', 'c'); git('checkout', '-q', '-b', 'a');
  // zwei Texte weit auseinander, vor die a und b ihre neuen setzen
  const texte = [...page.matchAll(/\n  '([\wäöüÄÖÜß ]{8,40})': \['[^'\\\n]+'\],(?=\r?\n)/g)].map(m => m[1]).filter(k => page.split(`\n  '${k}': [`).length === 2 && ['fr', 'es'].every(c => read('cc/data/' + fs.readdirSync(at('cc/data')).find(x => x.startsWith(`i18n_${c}.`))).split(`\n"${k}": `).length === 2));

  teil('ui', 'a', t => swap(t, 'function newsHtml() {\n', "function newsHtml() {\n  const probeA = 'aus a';\n"));
  teil('style', 'a', t => swap(t, '/*~X_CSS.1~*/', '/*~X_CSS.1~*/\n.pm-probe-a { color: red }\n')); text('a', texte[0], 'Probe eins', 'Probe one', 'Essai un', 'Prueba uno');
  commit('a');
  git('checkout', '-q', 'b');
  teil('ui', 'b', t => swap(t, 'function rulesHtml() {\n', "function rulesHtml() {\n  const probeB = 'aus b';\n")); text('b', texte[texte.length - 1], 'Probe zwei', 'Probe two', 'Essai deux', 'Prueba dos');
  seite(t => swap(t, 'function renderNav() {\n', "function renderNav() {\n  const probeKern = 'aus b';\n")); teil('changelog', 'b', t => swap(t, 'HFH.CHANGELOG = [\n', "HFH.CHANGELOG = [\n  // aus b\n"));
  commit('b');
  git('checkout', '-q', 'c'); teil('ui', 'c', t => swap(t, 'function newsHtml() {\n', "function newsHtml() {\n  const probeA = 'aus c';\n")); commit('c');

  git('checkout', '-q', 'a');
  const r = python(at('tools/cc-schlank.py'), '--merge', 'b'), out = r.stdout + r.stderr, da = fs.readdirSync(at('cc/data'));
  ok('zwei Branches mit verschiedenen Änderungen gehen ohne Konflikt zusammen', (r.status || git('ls-files', '-u')) && out.trim().split('\n').slice(-4));
  const voll = require(path.join(ROOT, 'tools/cc-seite.cjs'))(read), sprache = c => read('cc/data/' + da.find(x => x.startsWith(`i18n_${c}.`)));
  ok('alles aus beiden ist da', [["const probeA = 'aus a'", voll], ['.pm-probe-a {', voll], ["'Probe eins': ['Probe one']", voll], ["const probeB = 'aus b'", voll], ["const probeKern = 'aus b'", voll], ["'Probe zwei': ['Probe two']", voll],
    ['"Essai un"', sprache('fr')], ['"Essai deux"', sprache('fr')], ['"Prueba uno"', sprache('es')], ['"Prueba dos"', sprache('es')], ['// aus b', read('cc/data/' + da.find(x => x.startsWith('changelog.')))]]
    .filter(([x, t]) => !t.includes(x)).map(([x]) => x + ' fehlt'));
  ok('jeder Teil liegt nur einmal in cc/data/', da.filter((x, i) => da.findIndex(y => y.split('.')[0] === x.split('.')[0]) !== i));
  commit('a und b');

  const s = python(at('tools/cc-schlank.py'), '--merge', 'c');
  ok('dieselbe Zeile in beiden: Konfliktmarken in der ganzen Seite, nichts geht verloren', [s.status !== 1 && `Ende-Code ${s.status}: ${(s.stdout + s.stderr).trim().split('\n').slice(-3).join(' / ')}`,
    !/<<<<<<< HEAD\n[^]{0,200}const probeA = 'aus a';\n[^]{0,200}=======\n[^]{0,200}const probeA = 'aus c';\n[^]{0,200}>>>>>>> c\n/.test(read('cc/index.html')) && 'Marken fehlen', !/<<<<<<</.test(s.stdout) && 'Hinweis fehlt']);
})();
fs.rmSync(T, {recursive: true, force: true});
if (bad) { console.error(`\n${bad} Prüfung(en) rot.`); process.exit(1); }
console.log('\nZusammenführen geht.');
