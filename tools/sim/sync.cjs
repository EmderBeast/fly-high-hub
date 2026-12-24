#!/usr/bin/env node
// Ein Simulator für alle Stellen (22.12.2026, Emder: "ja mach das").
//
// Der Rechenkern (Motor, Karten-Kits, Memories, Bonds, Cheers, Spieldaten) hat EINE Quelle: sim/core/ in diesem Repo.
// Das ist ein unveränderter Abzug aus dem Simulator-Repo (hfh-cc-simulator: src/ und data/hfh_data.json). Jede Stelle
// des Hubs, die den Kern eingebettet trägt, wird von hier aus gefüllt und geprüft. Niemand ändert den Kern mehr von
// Hand in cc/index.html, peak/index.html oder wiki/lib/engine.js.
//
//   node tools/sim/sync.cjs --from <Simulator-Repo>   Kern neu holen (sim/core/) und in alle Stellen eintragen
//   node tools/sim/sync.cjs --write                   Kern aus sim/core/ in alle Stellen eintragen
//   node tools/sim/sync.cjs --check                   nichts schreiben; Exit 1, sobald eine Stelle vom Kern abweicht
//   node tools/sim/sync.cjs --status                  wie --check, aber immer Exit 0 (Übersicht)
//   ... --root <Ordner>                               anderes Hub-Verzeichnis (für Tests)
//
// Der Prüfer läuft bei jedem PR (.github/workflows/smoke.yml). Bot und HFH Client holen denselben Kern über
// sim/core/manifest.json (Version, Prüfsummen, Reihenfolge der Dateien). Ablauf einer Korrektur: tools/sim/LIESMICH.md.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const {execFileSync} = require('child_process');

// Dateien des Kerns in Lade-Reihenfolge. changelog.js gehört nicht dazu (jede Stelle hat ihre eigene Liste),
// nur die Versionsnummer darin wird verglichen.
const CORE = ['engine.js', 'kits_base.js', 'support.js', 'data_index.js', 'kits_core.js', 'kits_core2.js', 'kits_jp1.js',
  'kits_jp2.js', 'kits_jp3.js', 'kits_global.js', 'kits_rest.js', 'kits_ssr_a.js', 'kits_ssr_b.js', 'kits_sr_a.js',
  'kits_sr_b.js', 'kits_r_a.js', 'kits_rn_b.js', 'mems.js', 'bonds.js', 'cheers.js'];
// Kern-nahe Dateien, die nur manche Stellen tragen ("Warum?"-Aufschlüsselung)
const EXTRA = ['why.js'];
// Die Liste "Was ist neu" mit der Versionsnummer. Gehört nicht zum Rechenkern, reist aber mit ihm: nur die CC-Seite zeigt sie.
const NEWS = 'changelog.js';

// Die Stellen. mark: 'slash' = "// ---- datei.js", 'star' = "/* datei.js */" vor jedem Abschnitt.
// local: Dateien, die an dieser Stelle absichtlich NICHT aus dem Kern kommen, mit Grund (wird bei jeder Prüfung gezeigt).
// pin: die ganze Stelle bleibt vorerst auf ihrem alten Stand (Grund); sie wird gemeldet, aber nicht geschrieben.
// drop: Abschnitte, die an dieser Stelle nicht stehen sollen (werden beim Schreiben entfernt).
const TARGETS = [
  {key: 'cc', name: 'CC-Seite', file: 'cc/index.html', mark: 'slash', files: [...CORE, ...EXTRA],
    data: {kind: 'json-script', id: 'hfh-data'}, version: true, news: {dir: 'cc/data', key: 'CHANGELOG'}},
  {key: 'peak', name: 'Peak-Seite', file: 'peak/index.html', mark: 'star', files: CORE,
    local: {
      'data_index.js': 'Peak hält den Global-Stand fest (HFH.GLOBAL_LAST); der Kern rückt ihn nach dem Release-Plan vor. Angleichen = eigene Entscheidung, ändert den Global-Pool in Peak.',
      'cheers.js': 'Peak rechnet ohne Konto-Cheers (alle Cheers nicht im Besitz, beide Teams mit cheerMax).'
    },
    data: {kind: 'hfh-raw'}, version: true, line: true},         // Peak zeigt „Was ist neu“ nicht: vom Abschnitt changelog.js bleibt nur die Versionszeile
  {key: 'wiki', name: 'Wiki (Team Builder)', file: 'wiki/lib/engine.js', mark: 'slash', files: CORE,
    drop: ['changelog.js']}                                      // das Wiki braucht nur die Team-Wertung, nicht die Liste "Was ist neu"
  // Match Guess (tools/matchguess/mg.cjs) hat seit 22.12.2026 keine eigene Kopie mehr: es liest bei jedem Lauf die Peak-Seite.
];

const args = process.argv.slice(2);
const opt = n => { const i = args.indexOf(n); return i < 0 ? null : (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true); };
const ROOT = path.resolve(opt('--root') || path.join(__dirname, '..', '..'));
const CDIR = path.join(ROOT, 'sim', 'core');
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const lf = s => s.replace(/\r\n/g, '\n');
const esc = s => s.replace(/<\/script/gi, '<\\/script');          // wie live/build.js: "</script" darf im Seitentext nicht stehen
const unesc = s => s.replace(/<\\\/script/gi, '</script');
const read = f => lf(fs.readFileSync(path.join(ROOT, f), 'utf8'));           // Windows holt die Dateien mit \r\n ab, der Kern-Abzug und die Prüfsummen kennen nur \n

// ---------------------------------------------------------------- Kern lesen / holen
function loadCore() {
  const mf = path.join(CDIR, 'manifest.json');
  if (!fs.existsSync(mf)) throw new Error('sim/core/manifest.json fehlt: erst --from <Simulator-Repo> laufen lassen');
  const m = JSON.parse(fs.readFileSync(mf, 'utf8')), src = {};
  for (const f of m.order) {
    src[f] = lf(fs.readFileSync(path.join(CDIR, 'src', f), 'utf8'));
    if (sha(src[f]) !== m.files[f].sha256) throw new Error(`sim/core/src/${f} passt nicht zu manifest.json (von Hand geändert?). Kern nur über --from ändern.`);
  }
  const data = lf(fs.readFileSync(path.join(CDIR, 'data', 'hfh_data.json'), 'utf8'));
  if (sha(data) !== m.data.sha256) throw new Error('sim/core/data/hfh_data.json passt nicht zu manifest.json');
  return {m, src, data};
}

function fetchCore(repo) {
  repo = path.resolve(repo);
  const get = f => lf(fs.readFileSync(path.join(repo, f), 'utf8'));
  const order = [...CORE, ...EXTRA, NEWS], files = {};
  fs.mkdirSync(path.join(CDIR, 'src'), {recursive: true}); fs.mkdirSync(path.join(CDIR, 'data'), {recursive: true});
  for (const f of order) { const t = get('src/' + f); fs.writeFileSync(path.join(CDIR, 'src', f), t); files[f] = {sha256: sha(t), bytes: Buffer.byteLength(t)}; }
  const data = get('data/hfh_data.json'); JSON.parse(data);
  fs.writeFileSync(path.join(CDIR, 'data', 'hfh_data.json'), data);
  const cl = get('src/changelog.js'), version = (cl.match(/HFH\.VERSION = '([^']+)'/) || [])[1];
  const calib = +(get('src/engine.js').match(/^HFH\.CALIB = (\d+);/m) || [])[1];
  if (!version || !calib) throw new Error('HFH.VERSION oder HFH.CALIB im Simulator-Repo nicht gefunden');
  let commit = '', dirty = false;
  try {
    commit = execFileSync('git', ['-C', repo, 'rev-parse', 'HEAD'], {encoding: 'utf8'}).trim();
    dirty = !!execFileSync('git', ['-C', repo, 'status', '--porcelain', '--', 'src', 'data'], {encoding: 'utf8'}).trim();
  } catch (e) {}
  const m = {
    about: 'Der eine Rechenkern des HFH-Simulators. Abzug aus dem Simulator-Repo, nicht von Hand ändern: node tools/sim/sync.cjs --from <Simulator-Repo>',
    version, calib, source: {repo: 'hfh-cc-simulator', commit, dirty},
    order, core: CORE, extra: EXTRA, news: NEWS, files, data: {file: 'data/hfh_data.json', sha256: sha(data), bytes: Buffer.byteLength(data)}
  };
  fs.writeFileSync(path.join(CDIR, 'manifest.json'), JSON.stringify(m, null, 1) + '\n');
  console.log(`Kern geholt: Simulator ${version} (CALIB ${calib}), Commit ${commit.slice(0, 7) || '?'}${dirty ? ' + nicht eingecheckte Änderungen' : ''}, ${order.length} Dateien`);
  if (dirty) console.log('ACHTUNG: src/ oder data/ im Simulator-Repo sind nicht eingecheckt. Erst dort committen, dann noch einmal holen.');
}

// ---------------------------------------------------------------- Abschnitte einer Stelle
// -> [{name, at (Beginn der Marke), from (Beginn des Inhalts), to (Ende des Inhalts)}] in Dateireihenfolge
function sections(text, mark) {
  const re = mark === 'slash' ? /\/\/ ---- ([^\n]+)\n/g : /\/\* ([a-z0-9_]+\.js) \*\/\n/g, m = [];
  let x; while ((x = re.exec(text))) m.push({name: x[1].replace(/\r$/, ''), at: x.index, from: x.index + x[0].length});
  for (let i = 0; i < m.length; i++) {
    let to = i + 1 < m.length ? m[i + 1].at : text.length;
    const end = text.indexOf('</script>', m[i].from);          // der letzte Abschnitt eines <script> endet dort
    if (end >= 0 && end < to) to = end;
    m[i].to = to;
  }
  return m;
}
const body = t => esc(t) + '\n';                                 // so stehen die Abschnitte in jeder Stelle (Quelltext + Leerzeile)
const same = (a, b) => unesc(lf(a)).replace(/\s+$/, '') === b.replace(/\s+$/, '');

function dataState(t, text, core) {
  // -> {ok, write(text) -> neuer Text} für den Datenblock der Stelle (null = diese Stelle hat keinen)
  if (!t.data) return null;
  const want = JSON.parse(core.data);
  if (t.data.kind === 'json-script') {
    const open = `<script type="application/json" id="${t.data.id}">`, a = text.indexOf(open), b = text.indexOf('</script>', a);
    if (a < 0 || b < 0) throw new Error(`${t.file}: Datenblock #${t.data.id} nicht gefunden`);
    const cur = JSON.parse(text.slice(a + open.length, b).replace(/<\\\//g, '</'));
    return {ok: JSON.stringify(cur) === JSON.stringify(want), write: s => s.slice(0, a + open.length) + core.data.replace(/\s+$/, '').replace(/<\//g, '<\\/') + s.slice(b)};
  }
  if (t.data.kind === 'hfh-raw') {
    // nur das JSON hinter "window.HFH_RAW = ", mit den Schlüsseln, die die Stelle schon hatte (wie tools/peakpatch.js). Seit 23.12.2026 liegt es
    // in peak/data/raw.<Prüfsumme>.js (tools/peak-schlank.py); in einem Stand von vorher steht es noch in der Seite.
    const P = require('../peak-seite.cjs'), dir = path.dirname(t.file), ext = P.datei(text, 'raw'), src = ext ? P.klar(read(path.join(dir, ext))) : text;
    const k = 'window.HFH_RAW = ', i = src.indexOf(k), j = ext ? src.length : src.indexOf('window.PEAK_META = ', i);
    if (i < 0 || j < 0) throw new Error(`${t.file}: window.HFH_RAW / window.PEAK_META nicht gefunden`);
    const old = src.slice(i + k.length, j), tail = old.match(/;?\s*$/)[0], cur = JSON.parse(old.slice(0, old.length - tail.length).replace(/<\\\//g, '</'));
    const neu = {}; for (const key of Object.keys(cur)) { if (!(key in want)) throw new Error(`${t.file}: Daten-Schlüssel ${key} fehlt im Kern`); neu[key] = want[key]; }
    const json = JSON.stringify(neu).replace(/<\//g, '<\\/') + tail;
    return {ok: JSON.stringify(cur) === JSON.stringify(neu), write: s => {
      if (!ext) return s.slice(0, i + k.length) + json + s.slice(j);
      return s.split(ext).join('data/' + P.schreibRaw(path.join(ROOT, dir), k + json));
    }};
  }
  throw new Error('unbekannte Datenart ' + t.data.kind);
}

// ---------------------------------------------------------------- "Was ist neu" der CC-Seite
// Wie tools/cc-schlank.py: In der Seite steht der Abschnitt changelog.js ohne die Liste (nur HFH.VERSION und HFH.changelog),
// die Liste HFH.CHANGELOG liegt in <dir>/changelog.<hash>.js und lädt erst mit der Seite "Was ist neu" (HFH.lazy).
const NEWS_NOTE = "// cc-schlank: the list itself (HFH.CHANGELOG = [...]) lives in data/changelog.*.js and loads with the page \"What's new\"\n" +
  "// or when the window \"New since your last visit\" has something to show (HFH.lazy('CHANGELOG')); HFH.VERSION stays here.\n";
const NEWS_HEAD = '/* CC-Sim: „Was ist neu“ (HFH.CHANGELOG), von tools/cc-schlank.py aus cc/index.html ausgelagert. Nicht von Hand ändern. */\n';
function newsState(t, text, secs, core) {
  // -> {ok, why, write(text) -> neuer Text} (null = diese Stelle zeigt die Liste nicht oder der Kern-Abzug ist älter und trägt sie nicht)
  const src = core.src[NEWS];
  if (!t.news || !src) return null;
  const A = '\nHFH.CHANGELOG = [\n', FN = 'HFH.changelog = lang => HFH.CHANGELOG.map(', Z = '\n];\n' + FN, a = src.indexOf(A), z = src.indexOf(Z, a);
  if (a < 0 || z < 0) throw new Error('sim/core/src/changelog.js: HFH.CHANGELOG nicht gefunden (Aufbau geändert? newsState in tools/sim/sync.cjs anpassen)');
  const list = src.slice(a + 1, z + 4), page = src.slice(0, a + 1) + NEWS_NOTE + src.slice(z + 4).replace(FN, 'HFH.changelog = lang => (HFH.CHANGELOG || []).map(');
  const sec = secs.find(x => x.name === NEWS);
  if (!sec) throw new Error(`${t.file}: Abschnitt ${NEWS} fehlt`);
  const dir = path.join(ROOT, t.news.dir), rel = path.basename(t.news.dir) + '/';
  const re = new RegExp(t.news.key + ": '" + rel.replace('/', '\\/') + "(changelog\\.[a-z0-9]+\\.js)'"), cur = (text.match(re) || [])[1];
  const curFile = cur && fs.existsSync(path.join(dir, cur)) ? fs.readFileSync(path.join(dir, cur), 'utf8') : null;
  const secOk = same(text.slice(sec.from, sec.to), page), fileOk = curFile != null && unesc(lf(curFile)) === NEWS_HEAD + list;
  return {ok: secOk && fileOk, why: !secOk ? 'Was ist neu (Abschnitt in der Seite)' : 'Was ist neu (Liste in ' + t.news.dir + ')',
    write: s => {
      if (!cur) throw new Error(`${t.file}: Eintrag ${t.news.key} im Lader HFH.lazy nicht gefunden`);
      const name = 'changelog.' + crypto.createHash('sha1').update(list).digest('hex').slice(0, 10) + '.js';
      for (const f of fs.readdirSync(dir)) if (/^changelog\.[a-z0-9]+\.js$/.test(f) && f !== name) fs.unlinkSync(path.join(dir, f));
      fs.writeFileSync(path.join(dir, name), NEWS_HEAD + list);
      const x = sections(s, t.mark).find(y => y.name === NEWS);
      s = s.slice(0, x.from) + body(page) + s.slice(x.to);
      return s.replace(re, t.news.key + ": '" + rel + name + "'");
    }};
}

// Peak braucht aus changelog.js nur die Versionsnummer (23.12.2026: vorher lag dort die ganze Liste, 0,45 MB, und die Nummer blieb auf 4.63.293 stehen)
function lineState(t, text, secs, core) {
  if (!t.line) return null;
  const sec = secs.find(x => x.name === NEWS), want = `(typeof window !== 'undefined' ? window : globalThis).HFH.VERSION = '${core.m.version}';\n`;
  if (!sec) throw new Error(`${t.file}: Abschnitt ${NEWS} fehlt`);
  return {ok: text.slice(sec.from, sec.to).trim() === want.trim(), why: 'Version', write: s => { const x = sections(s, t.mark).find(y => y.name === NEWS); return s.slice(0, x.from) + want + '\n' + s.slice(x.to); }};
}

// ---------------------------------------------------------------- prüfen / schreiben
function run(mode) {
  const core = loadCore(), write = mode === 'write';
  let bad = 0, newVersion = false; const split = new Set();
  console.log(`Kern: Simulator ${core.m.version} (CALIB ${core.m.calib}), Commit ${(core.m.source.commit || '?').slice(0, 7)}${core.m.source.dirty ? ' (nicht eingecheckt!)' : ''}`);
  for (const t of TARGETS) {
    let text = read(t.file);
    const secs = sections(text, t.mark), local = t.local || {}, diff = [], miss = [];
    for (const f of t.files) {
      const s = secs.find(x => x.name === f);
      if (!s) { miss.push(f); continue; }
      if (!same(text.slice(s.from, s.to), core.src[f])) diff.push(f);
    }
    const mine = diff.filter(f => !local[f]), ds = t.pin ? null : dataState(t, text, core);
    const drop = t.pin ? [] : secs.filter(x => (t.drop || []).includes(x.name)).map(x => x.name);
    const ns = t.pin ? null : newsState(t, text, secs, core) || lineState(t, text, secs, core);
    if (t.pin) {
      console.log(`- ${t.name} (${t.file}): ANGEHALTEN auf altem Stand, ${diff.length} von ${t.files.length} Dateien weichen ab. ${t.pin}`);
      continue;
    }
    if (miss.length) { bad++; console.log(`- ${t.name} (${t.file}): FEHLER, Abschnitte fehlen: ${miss.join(', ')}`); continue; }
    let ver = true;
    if (t.version) { const v = (text.match(/HFH\.VERSION = '([^']+)'/) || [])[1]; ver = v === core.m.version; if (!ver && !(write && ns)) console.log(`  ${t.file}: HFH.VERSION ist ${v}, der Kern ist ${core.m.version} (mit --write nachziehen)`); }
    if (write && (mine.length || drop.length || (ds && !ds.ok) || (ns && !ns.ok))) {
      // von hinten nach vorn ersetzen, damit die Positionen stimmen
      for (const s of secs.filter(x => mine.includes(x.name) || drop.includes(x.name)).sort((a, b) => b.from - a.from))
        text = drop.includes(s.name) ? text.slice(0, s.at) + text.slice(s.to) : text.slice(0, s.from) + body(core.src[s.name]) + text.slice(s.to);
      if (ds && !ds.ok) text = dataState(t, text, core).write(text);
      if (ns && !ns.ok) { text = ns.write(text); newVersion = true; }
      fs.writeFileSync(path.join(ROOT, t.file), text); split.add(t.file.split('/')[0]);
      console.log(`- ${t.name} (${t.file}): geschrieben (${mine.join(', ') || 'keine Datei'}${ds && !ds.ok ? ', Spieldaten' : ''}${ns && !ns.ok ? ', ' + (t.line ? 'Version' : 'Was ist neu') : ''}${drop.length ? ', entfernt: ' + drop.join(', ') : ''})`);
    } else if (mine.length || drop.length || (ds && !ds.ok) || (ns && !ns.ok) || !ver) {
      bad++;
      console.log(`- ${t.name} (${t.file}): WEICHT AB: ${[...mine, ...drop.map(f => f + ' (gehört hier nicht hin)'), ...(ds && !ds.ok ? ['Spieldaten'] : []), ...(ns && !ns.ok ? [ns.why] : []), ...(ver ? [] : ['Version'])].join(', ')}`);
    } else console.log(`- ${t.name} (${t.file}): gleich dem Kern (${t.files.length - Object.keys(local).length} Dateien${ds ? ' + Spieldaten' : ''})`);
    for (const f of Object.keys(local)) console.log(`    eigene Fassung ${f}${diff.includes(f) ? '' : ' (zurzeit gleich dem Kern, Ausnahme kann weg)'}: ${local[f]}`);
  }
  for (const app of ['cc', 'peak']) if (split.has(app)) {
    // Was eine Seite erst bei Bedarf lädt, hängt auch an den Namen im Kern (tools/cc_css.py): neu teilen, sonst ist tools/hub/cc-teile-test.cjs oder leicht-peak-test.cjs rot
    const PY = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3'), tool = app + '-schlank.py';   // Windows: python3 ist nur der Store-Platzhalter
    try { execFileSync(PY, [path.join(ROOT, 'tools', tool)], {cwd: ROOT, stdio: 'ignore'}); console.log('  neu geteilt: python3 tools/' + tool); }
    catch (e) { console.log(`  ACHTUNG: python3 tools/${tool} schlug fehl, bitte von Hand laufen lassen (${String(e.message).split('\n')[0]})`); }
  }
  if (write && newVersion) {
    // Die Versionsnummer steht auch in abgeleiteten Dateien (Fußzeile der Discord-Beiträge, Wissen von Bot und Web-Chat);
    // tools/wissen/test.mjs prüft das bei jedem PR. Der Workflow "Discord content" baut sie auf main ohnehin neu.
    for (const f of ['tools/discord/build.cjs', 'tools/wissen/build.cjs']) if (fs.existsSync(path.join(ROOT, f))) {
      try { execFileSync(process.execPath, [path.join(ROOT, f)], {cwd: ROOT, stdio: 'ignore'}); console.log(`  neu gebaut: node ${f}`); }
      catch (e) { console.log(`  ACHTUNG: node ${f} schlug fehl, bitte von Hand laufen lassen (${String(e.message).split('\n')[0]})`); }
    }
  }
  // wiki/lib/werte.js ist ein kleiner Auszug aus wiki/lib/engine.js und geht mit dem Kern mit
  if (write && fs.existsSync(path.join(ROOT, 'tools/wiki/leicht.cjs'))) {
    try { console.log('  ' + execFileSync(process.execPath, [path.join(ROOT, 'tools/wiki/leicht.cjs')], {cwd: ROOT, encoding: 'utf8'}).trim().replace(/\n/g, '\n  ')); }
    catch (e) { console.log(`  ACHTUNG: node tools/wiki/leicht.cjs schlug fehl, bitte von Hand laufen lassen (${String(e.message).split('\n')[0]})`); }
  }
  if (mode === 'check' && bad) {
    console.log(`\n${bad} Stelle(n) weichen vom Kern ab. Nicht von Hand angleichen: Kern im Simulator-Repo ändern, dann\n  node tools/sim/sync.cjs --from <Simulator-Repo>\nWurde nur eine Stelle von Hand geändert: Änderung ins Simulator-Repo bringen oder mit --write zurücksetzen.`);
    process.exit(1);
  }
  if (!bad) console.log('\nAlle nicht angehaltenen Stellen rechnen mit demselben Kern.');
}

module.exports = {CORE, EXTRA, TARGETS};
if (require.main === module) try {
  const from = opt('--from');
  if (from) { if (from === true) throw new Error('--from braucht den Pfad zum Simulator-Repo'); fetchCore(from); run('write'); run('check'); }
  else if (opt('--write')) { run('write'); run('check'); }
  else if (opt('--check')) run('check');
  else if (opt('--status')) run('status');
  else { console.log('Aufruf: node tools/sim/sync.cjs --from <Simulator-Repo> | --write | --check | --status   (siehe tools/sim/LIESMICH.md)'); process.exit(2); }
} catch (e) { console.error('sync: ' + e.message); process.exit(1); }
