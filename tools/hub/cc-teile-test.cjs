// Die CC-Seite lädt Sprachen, Seiten und Fenster einzeln (tools/cc-schlank.py, Dateien in cc/data/). Aufruf:
//   node tools/hub/cc-teile-test.cjs [Hub-Ordner]      (braucht python3, ohne npm-Pakete, ohne Browser, rund 20 Sekunden)
// 1. Seite und Teile passen zusammen: tools/cc-schlank.py noch einmal laufen lassen ändert nichts. Bricht es mittendrin ab, geht die alte Seite weiter
// 2. jede Datei, die die Seite nachlädt, gibt es, und in cc/data/ liegt nichts, was niemand lädt
// 3. alle Skripte der Seite und alle nachgeladenen Dateien sind gültiges JavaScript
// 4. Sprachen: jeder Text hat Französisch und Spanisch (in der Seite oder in der Sprachdatei), keiner ist übrig
// 5. tools/cc-seite.cjs setzt die Seite für die anderen Werkzeuge wieder ganz zusammen
// 6. die Seite bleibt klein (GRENZE, und die Texte großer Fenster stehen nicht darin), und eine Content-Security-Policy erlaubt, was HFH.uiLoad braucht
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm'), zlib = require('zlib'), {spawnSync} = require('child_process');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
let bad = 0;
const ok = (name, list) => { const l = [].concat(list || []).filter(Boolean); console.log((l.length ? 'FEHLER ' : 'ok     ') + name); l.slice(0, 12).forEach(x => console.log('         ' + x)); if (l.length > 12) console.log(`         … und ${l.length - 12} weitere`); if (l.length) bad++; };
const lf = b => b.toString('utf8').replace(/\r\n/g, '\n'), read = f => lf(fs.readFileSync(path.join(ROOT, f)));   // unter Windows macht Git aus \n auch \r\n
const page = read('cc/index.html'), data = fs.readdirSync(path.join(ROOT, 'cc/data')).sort();
const GRENZE = 650; // KB brotli für cc/index.html; bis 22.12.2026 waren es 1.159, seit dem Teilen rund 560

// ---------------------------------------------------------------- 1. noch einmal laufen lassen
{
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cc-teile-')), list = d => { try { return fs.readdirSync(path.join(tmp, d)); } catch (e) { return []; } };
  try {
    const js = [...page.matchAll(/<script src="([\w./-]+)/g)].map(m => path.join(m[1][0] === '/' ? '.' : 'cc', m[1])).filter(f => fs.existsSync(path.join(ROOT, f)));
    for (const f of ['cc/index.html', ...js, ...data.map(x => 'cc/data/' + x), ...fs.readdirSync(path.join(ROOT, 'tools')).filter(x => /\.py$/.test(x)).map(x => 'tools/' + x)]) {
      fs.mkdirSync(path.dirname(path.join(tmp, f)), {recursive: true}); fs.copyFileSync(path.join(ROOT, f), path.join(tmp, f)); }
    let r, fehlt, exe;
    const lauf = () => spawnSync(exe, [path.join(tmp, 'tools/cc-schlank.py')], {encoding: 'utf8', maxBuffer: 1 << 26, env: {...process.env, PYTHONIOENCODING: 'utf-8'}});
    for (exe of ['python3', 'python']) {
      r = lauf(); fehlt = r.error || r.status === 9009; if (!fehlt) break;   // 9009: der Platzhalter von Windows, wenn Python fehlt
    }
    const out = (r.stdout || '') + (r.stderr || '');
    const diff = fehlt ? (process.env.CI ? ['Python fehlt'] : []) : r.status !== 0 ? [`python3 tools/cc-schlank.py endet mit ${r.status}: ${out.trim().split('\n').slice(-3).join(' / ')}`]
      : ['cc/index.html', ...new Set([...data, ...list('cc/data')].map(x => 'cc/data/' + x)), ...list('cc/img/x').map(x => 'cc/img/x/' + x)]
        .filter(f => { const a = path.join(ROOT, f), b = path.join(tmp, f); return !fs.existsSync(a) || !fs.existsSync(b) || lf(fs.readFileSync(a)) !== lf(fs.readFileSync(b)); }).map(f => f + ' wäre danach anders');
    ok('Seite und Teile passen zusammen' + (fehlt ? ' (Python fehlt, nicht geprüft)' : diff.length ? ' (python3 tools/cc-schlank.py laufen lassen und alles einchecken)' : ''), diff);
    // was nicht geteilt werden konnte, macht die Seite nur größer, nicht kaputt: ein Hinweis, die Grenze unten entscheidet
    for (const x of out.split('\n').filter(x => /nicht gefunden|nicht lesbar|eingebettet/.test(x))) console.log('Hinweis  ' + x);
    if (!fehlt && !diff.length) {   // eine Änderung in ui.js, dann scheitert der Schritt danach (CSS)
      const ui = path.join(tmp, 'cc/data', data.find(x => /^ui\./.test(x))); fs.writeFileSync(ui, fs.readFileSync(ui, 'utf8').replace(/\nfunction newsHtml\(\) \{\r?\n/, m => m + '  // Probe\n'));
      fs.appendFileSync(path.join(tmp, 'tools/cc_css.py'), "\n\ndef teile(*a):\n    raise SystemExit('Probe')\n"); const s = lauf(), neu = list('cc/data');
      ok('bricht das Teilen mittendrin ab, sind die Dateien der alten Seite noch da', [!/Probe/.test(s.stderr) && 'die Probe ist nicht abgebrochen', neu.length <= data.length && 'die Probe hat nichts geändert', ...data.filter(f => !neu.includes(f)).map(f => f + ' ist weg')]);
    }
  } finally { fs.rmSync(tmp, {recursive: true, force: true}); }
}

// ---------------------------------------------------------------- 2. Dateien
const table = (re, what) => { const m = re.exec(page); if (!m) ok(what + ' in der Seite gefunden', 'fehlt'); return Object.fromEntries([...((m || [, ''])[1]).matchAll(/(\w+): '([^']+)'/g)].map(x => [x[1], x[2]])); };
const lazy = table(/HFH\.lazy = \(function \(\) \{ const files = \{([^}]*)\}/, 'Lader HFH.lazy'), langs = table(/window\.HFH_LANGFILES = \{([^}]*)\}/, 'Sprachen HFH_LANGFILES');
const used = [...Object.values(lazy), ...Object.values(langs)].map(x => x.replace(/\?.*$/, ''));
ok(`alle ${used.length} nachladbaren Dateien sind da`, used.filter(f => !fs.existsSync(path.join(ROOT, 'cc', f))));
ok('in cc/data/ liegt nur, was die Seite lädt', data.filter(f => !used.includes('data/' + f)));

// ---------------------------------------------------------------- 3. gültiges JavaScript
{
  const err = []; let n = 0;
  const check = (name, src) => { n++; try { new vm.Script(src, {filename: name}); } catch (e) { err.push(`${name}: ${e.message} (${String(e.stack).split('\n')[0]})`); } };
  for (const m of page.matchAll(/<script>([\s\S]*?)<\/script>/g)) check('cc/index.html Zeile ' + page.slice(0, m.index).split('\n').length, m[1]);
  used.filter(f => /\.js$/.test(f)).forEach(f => check('cc/' + f, read('cc/' + f)));
  ok(`${n} Skripte sind gültiges JavaScript`, err);
}

// ---------------------------------------------------------------- 5. die ganze Seite für die Werkzeuge (vor 4, weil 4 sie benutzt)
let voll = page;
{
  const err = [];
  try {
    voll = require(path.join(ROOT, 'tools/cc-seite.cjs'))(read);
    if (/~X_[A-Z]+\.\d+[~\n]/.test(voll)) err.push('es stehen noch Marken darin');
    // was tools/wissen, tools/me, tools/discord, tools/reso, tools/mem-wissen.cjs und tools/video aus der Seite lesen
    for (const x of ['BEST_WHY = {', 'const BEST_B_G_R = ', 'const BEST_B_JP_R = ', 'HFH.TIER2 = {', 'HFH.PTEAM = {', 'HFH.TIER = {', 'HFH.BEST_NOTES = {', 'HFH.MEM_CMP = {', 'HFH.OPT_CMP = {', 'HFH.POT_RES = {', 'HFH.POT_TIPS = {', 'HFH.SOON = {'])
      if (!voll.includes(x)) err.push(`„${x}“ fehlt`);
    for (const m of voll.matchAll(/<script>([\s\S]*?)<\/script>/g)) new vm.Script(m[1], {filename: 'ganze Seite'});
  } catch (e) { err.push(e.message); }
  ok('tools/cc-seite.cjs setzt die Seite wieder ganz zusammen', err);
}

// ---------------------------------------------------------------- 4. Sprachen
{
  const err = [], cut = (a, z) => { const i = voll.indexOf(a), k = voll.indexOf(z, i); return i < 0 || k < 0 ? '' : voll.slice(i, k); };
  const sec = cut('\n// ---- i18n.js\n', '\n// ---- tier_data.js\n').replace('HFH.i18nInit = function', 'HFH.__T = {D, SLOT, ACT, WORD, R, P, fillLang}; HFH.i18nInit = function');
  const box = {console, localStorage: {getItem: () => null, setItem() {}}, document: {documentElement: {}}}; box.window = box; box.HFH = {}; vm.createContext(box);
  try { vm.runInContext(sec, box); } catch (e) { err.push('i18n.js läuft nicht: ' + e.message); }
  const T = box.HFH.__T, n = {};
  if (T) for (const [c, col] of [['fr', 1], ['es', 2]]) {
    vm.runInContext(read('cc/' + langs[c]), box); const X = box.HFH_I18N[c], F = {R: X.R(), P: X.P()};
    n[c] = 0;
    for (const t of ['D', 'SLOT', 'ACT', 'WORD']) {
      for (const k in X[t]) if (!T[t][k]) err.push(`${c} ${t}: „${k.slice(0, 70)}“ steht nur noch in der Sprachdatei`);
      for (const k in T[t]) if (T[t][k][col] == null && X[t][k] == null) { if (T[t][k].length > 1) err.push(`${c} ${t}: „${k.slice(0, 70)}“ hat keine Übersetzung`); } else n[c]++;
    }
    for (const t of ['R', 'P']) { const src = new Set(T[t].map(r => r[0].source)); for (const k in F[t]) if (!src.has(k)) err.push(`${c} ${t}: Muster „${k.slice(0, 70)}“ steht nur noch in der Sprachdatei`); else n[c]++; }
    if (!T.fillLang(c)) err.push(`${c}: fillLang nimmt die Datei nicht an`);
    for (const t of ['D', 'SLOT', 'ACT', 'WORD']) for (const k in X[t]) if (T[t][k] && T[t][k][col] !== X[t][k]) err.push(`${c} ${t}: „${k.slice(0, 70)}“ kommt nicht in der Tabelle an`);
  }
  ok(`Sprachen vollständig (${Object.entries(n).map(([c, x]) => `${c} ${x} Texte`).join(', ')})`, err);
}
// ---------------------------------------------------------------- 6. Größe und Content-Security-Policy
{
  const kb = zlib.brotliCompressSync(Buffer.from(page), {params: {[zlib.constants.BROTLI_PARAM_QUALITY]: 5}}).length / 1024;
  ok(`cc/index.html: ${kb.toFixed(0)} KB (brotli), Grenze ${GRENZE}`, kb > GRENZE && 'zu groß: was die Aufstellung nicht braucht, soll in eigene Dateien (python3 tools/cc-schlank.py, siehe die Hinweise oben)');
  // Es reicht ein gleicher Name: Eine Variable „at“ im Kontowechsel hieß wie die Textfunktion vom Team Coach, und seine 54 KB Texte standen wieder in der Seite (24.12.2026)
  ok('die Texte von Team Coach und Teamsuche laden erst, wenn jemand sie öffnet', ['AI_T', 'QT_T'].map(x => (page.includes(`const ${x} = `) ? `${x} steht in cc/index.html: Was dort läuft, nennt einen Namen, der daran hängt` : !voll.includes(`const ${x} = `) && `${x} gibt es nicht mehr, diese Prüfung anpassen`)));
  const err = []; let weg = '';                                // _headers: Pfad ohne Einzug, darunter die Zeilen dafür
  for (const l of read('_headers').split('\n')) {
    if (/^\S/.test(l)) weg = l.trim();
    const csp = /^\s+Content-Security-Policy:\s*(.*)/i.exec(l);
    if (csp && /^\/(\*|cc\b)/.test(weg) && /(default|script)-src/.test(csp[1]) && !csp[1].includes("'unsafe-eval'")) err.push(`${weg}: ohne 'unsafe-eval' öffnet die CC-Seite keine Fenster und Unterseiten mehr (HFH.uiLoad, tools/cc_kapitel.py)`);
  }
  ok('_headers passt zur CC-Seite', err);
}
if (bad) { console.error(`\n${bad} Prüfung(en) rot.`); process.exit(1); }
console.log('\nCC-Teile in Ordnung.');
