// Alle Prüfungen des Hubs mit einem Befehl, mehrere gleichzeitig (23.12.2026).
//   node tools/smoke/alle.cjs                 alles, zum Schluss der Seitentest (smoke.cjs)
//   node tools/smoke/alle.cjs --ohne-seiten   alles außer smoke.cjs (so läuft es in .github/workflows/smoke.yml, dort hat smoke.cjs einen eigenen Rechner)
//   node tools/smoke/alle.cjs --teil 1/2      jede zweite Prüfung: die Action teilt sie auf drei Rechner auf (seit 02.01.2027 mit 1/3, 2/3 und 3/3)
//   node tools/smoke/alle.cjs --schnell       nur Prüfungen ohne Browser, die zu den geänderten Dateien passen (so ruft es der Test-Hook vor jedem Commit)
//   node tools/smoke/alle.cjs reso wissen     nur Prüfungen mit diesen Wörtern im Pfad
//   node tools/smoke/alle.cjs --liste         zeigt nur, was laufen würde
// Neue Tests heißen tools/…/<name>-test.cjs oder .mjs (oder test.cjs/test.mjs) und laufen von selbst mit, hier und in der GitHub Action.
// Ohne playwright werden Browser-Tests übersprungen und genannt; mit CI=true zählt das als Fehler. Ende-Code 0 = alles grün, 1 = etwas ist rot.
'use strict';
const { spawn, execFileSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..'), ARGS = process.argv.slice(2), has = a => ARGS.includes(a);
const TEIL = (/^([1-9])\/([1-9])$/.exec(ARGS[ARGS.indexOf('--teil') + 1] || '') || []).slice(1).map(Number);   // [1, 2] = der erste von zwei
if (has('--teil') && !(TEIL[0] <= TEIL[1])) { console.log('--teil braucht zum Beispiel 1/2'); process.exit(1); }
const WORDS = ARGS.filter((a, i) => !a.startsWith('--') && ARGS[i - 1] !== '--teil'), FAST = has('--schnell');
const JOBS = Math.max(1, +(process.env.JOBS || Math.min(4, os.cpus().length)));

// Prüfungen, die nicht …-test heißen, mit ihren Angaben
// Der Test-Hook (--schnell) prüft nur die Dateien: ein Commit mit dem Namen in der Nachricht darf nicht seine eigene Korrektur blockieren
// leicht.cjs --check (eine Sekunde): Wer hub/shell.js, wiki/lib/wiki.js oder wiki/lib/builder.js ändert und die Fassung ohne Kommentare nicht neu baut, erfährt es schon vor dem Commit
const EXTRA = [['tools/smoke/name-check.cjs', '.', ...(FAST ? ['--files'] : [])], ['tools/sim/sync.cjs', '--check'], ['tools/wiki/leicht.cjs', '--check']];
// dauern am längsten (Stand 24.12.2026, längste vorn), fangen darum zuerst an und verteilen sich mit --teil gleichmäßig
const LONG = ['cc/bald', 'hub/cc-laden', 'cc/startteam-test', 'cc/eine-liste', 'hub/leicht-peak', 'me/vergleich', 'hub/handy-test', 'hub/leicht-wiki', 'cc/uebergabe', 'dia/seite', 'hub/vorlesen', 'cc/coach', 'matchguess/mg-auto', 'cc/fremdes', 'hub/handy-safari', 'hub/zurueck',
  'peak/oppcd', 'hub/schnellklick', 'cc/rueckgaengig', 'hub/stimmt-nicht', 'hub/offline', 'peak/pvpg', 'kalender/fenster', 'com/e2e', 'com/konto', 'kalender/rechner-banner', 'hub/teamfit-page', 'cc/konten'];
const PAGES = ['tools/smoke/smoke.cjs', '.'];                       // der Seitentest öffnet selbst vier Fenster, darum läuft er zum Schluss allein
// Sekunden, sonst 240. bald, cc-laden, leicht-peak, handy und abgleich-geraete: hier 160, 170, 100, 115 und 60, auf einem langsamen Rechner der Action
// zwei- bis dreimal so lang. helper-test: auf GitHub schon auf main 211 Sekunden (31.12.2026), lief darum je nach Rechner in die 240.
// finder-test ebenso: auf GitHub am selben Tag (01.01.2027) 112 bis über 240 Sekunden, hier 73
const LIMIT = { 'tools/smoke/smoke.cjs': 900, 'tools/hub/cc-laden-test.cjs': 420, 'tools/hub/handy-test.cjs': 420, 'tools/hub/handy-safari-test.cjs': 420, 'tools/cc/bald-test.cjs': 600, 'tools/hub/leicht-peak-test.cjs': 480,
  'tools/acct/abgleich-geraete-test.mjs': 420, 'tools/acct/abgleich-zweifenster-test.mjs': 420, 'tools/com/konto-test.cjs': 600, 'tools/cc/startteam-test.cjs': 480, 'tools/cc/eine-liste-test.cjs': 480, 'tools/hub/helper-test.cjs': 420, 'tools/me/finder-test.cjs': 420 };   // die drei letzten suchen mit dem echten Simulator: hier rund 90 Sekunden
// Mit --schnell nur bei Änderungen in diesen Ordnern: beide spielen Tausende Peak-Matches und brauchen 15 bis 45 Sekunden
const ONLY_IF = { 'tools/peak/cal2212-test.cjs': /^(sim|peak|tools\/(sim|peak))\//, 'tools/peak/friendband-test.cjs': /^(sim|peak|tools\/(sim|peak))\//, 'tools/peak/oppcd-test.cjs': /^(sim|peak|tools\/(sim|peak))\//, 'tools/cc/teambild-plan-test.cjs': /^(cc\/teamshot\.js|tools\/cc\/teambild)/ };

function find(dir, out = []) {
  for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    if (e.isDirectory()) { if (e.name !== 'node_modules') find(`${dir}/${e.name}`, out); }
    else if (/(^|-)test\.(cjs|mjs)$/.test(e.name)) out.push([`${dir}/${e.name}`]);
  }
  return out;
}
const browser = f => /['"]playwright['"]/.test(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const havePlaywright = () => { try { require.resolve('playwright', { paths: [ROOT, __dirname, ...(process.env.NODE_PATH || '').split(path.delimiter).filter(Boolean)] }); return true; } catch { return false; } };
function changed() {
  const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 }).split('\0').filter(Boolean);
  return [...new Set([...git('diff', '--name-only', '-z', 'HEAD'), ...git('ls-files', '-z', '--others', '--exclude-standard')])];
}

function choose() {
  let list = [...EXTRA, ...find('tools').sort()], skipped = [];
  if (WORDS.length) list = [...list, PAGES].filter(([f]) => WORDS.some(w => f.includes(w)));
  else if (FAST) {
    const files = changed();
    list = list.filter(([f]) => !browser(f) && (!ONLY_IF[f] || files.some(x => ONLY_IF[f].test(x))));
  } else if (!has('--ohne-seiten')) list.push(PAGES);
  const rank = ([f]) => { const i = LONG.findIndex(w => f.includes(w)); return i < 0 ? LONG.length : i; };
  list.sort((a, b) => rank(a) - rank(b));
  if (TEIL.length) list = list.filter((x, i) => i % TEIL[1] === TEIL[0] - 1);
  if (list.some(([f]) => browser(f)) && !havePlaywright()) {
    skipped = list.filter(([f]) => browser(f)).map(([f]) => f);
    list = list.filter(([f]) => !browser(f));
  }
  return { list, skipped };
}

const run = ([f, ...args]) => new Promise(done => {
  const t0 = Date.now(), chunks = [], limit = LIMIT[f] || 240;
  const p = spawn(process.execPath, ['--no-warnings', f, ...args], { cwd: ROOT, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  const timer = setTimeout(() => { chunks.push(`\nnach ${limit} Sekunden abgebrochen`); p.kill('SIGKILL'); }, limit * 1000);
  p.stdout.on('data', d => chunks.push(d)); p.stderr.on('data', d => chunks.push(d));
  p.on('error', e => chunks.push(String(e)));
  p.on('close', code => { clearTimeout(timer); done({ f, ok: code === 0, sec: (Date.now() - t0) / 1000, out: chunks.join('') }); });
});

(async () => {
  const { list, skipped } = choose(), t0 = Date.now(), red = [];
  if (has('--liste')) { for (const [f] of list) console.log(f); for (const f of skipped) console.log(f + '  (übersprungen: playwright fehlt)'); return; }
  if (!list.length && !skipped.length) { console.log('Keine Prüfung passt zu: ' + WORDS.join(' ')); process.exitCode = 1; return; }
  const show = r => {
    console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.f.padEnd(38)} ${r.sec.toFixed(1)} s`);
    if (r.ok) {   // grün, aber erst im zweiten Anlauf: das soll jemand sehen, es kann ein seltener echter Fehler sein
      for (const l of r.out.split('\n').filter(x => x.includes('erst beim zweiten Mal'))) console.log((process.env.GITHUB_ACTIONS ? '::warning::' + r.f + ': ' : '       ') + l.trim().slice(0, 500));
      return;
    }
    red.push(r.f);
    const lines = r.out.split('\n'), bad = lines.filter((l, i) => /FAIL|BAD|FEHLER|\bROT\b|Error|error/.test(l) || /^\s*FEHLER/.test(lines[i - 1] || '')).slice(0, 16), tail = lines.filter(l => l.trim()).slice(-12);
    console.log([...new Set([...bad, ...tail])].map(l => '       ' + l.slice(0, 300)).join('\n'));
  };
  const queue = list.filter(x => x !== PAGES);
  // The regional comparison simulates 48 accounts. Run it alone on shared CI runners.
  if (process.env.CI === 'true') {
    const index = queue.findIndex(([file]) => file === 'tools/me/jp-skala-test.cjs');
    if (index >= 0) show(await run(queue.splice(index, 1)[0]));
  }
  await Promise.all(Array.from({ length: Math.min(JOBS, queue.length) }, async () => { while (queue.length) show(await run(queue.shift())); }));
  if (list.includes(PAGES)) show(await run(PAGES));
  if (skipped.length) console.log(`übersprungen (playwright fehlt): ${skipped.length} Browser-Tests, sie laufen in der GitHub Action: ${skipped.join(', ')}`);
  const sec = ((Date.now() - t0) / 1000).toFixed(0), badSkip = skipped.length && process.env.CI === 'true';
  console.log(red.length ? `\nROT: ${red.length} von ${list.length} Prüfungen: ${red.join(', ')}` : `\nalles grün: ${list.length} Prüfungen in ${sec} s`);
  process.exitCode = red.length || badSkip ? 1 : 0;
})();
