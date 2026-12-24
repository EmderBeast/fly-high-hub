// „?“ der fertigen Teams (24.12.2026): „Coach im Vergleich“ und „Wichtigste Substats“ gehören zum Stand jedes Teams. Die Seite blendet Zahlen eines älteren
// Teams still aus, deshalb fiel es bei neuen Teams schon dreimal nicht auf (zuletzt fehlten die Substats bei den vier Global-Teams vom 24.12.).
// Fehlt etwas: node tools/cc/warum-daten.cjs --nur b_g_r (Reiter), nur Substats mit --ohne-coach. Run: node tools/cc/warum-test.cjs
const { spawnSync } = require('child_process'), path = require('path'), fs = require('fs'), os = require('os'), TOOL = path.join(__dirname, 'warum-daten.cjs');
const out = spawnSync(process.execPath, [TOOL, '--pruefen'], { encoding: 'utf8' }).stdout.split('\n').filter(l => /^b_(jp|g)_/.test(l)); let fail = 0;
if (out.length !== 8) { console.log(`FAIL ${out.length} statt 8 Reiter gelesen`); fail++; }
for (const l of out) for (const n of ['Coach im Vergleich', 'Wichtigste Substats']) { const m = l.match(new RegExp(n + ': ([^·]+)')), st = m ? m[1].trim() : 'nicht gelesen'; if (st !== 'ok') { console.log(`FAIL ${l.split(' ')[0]}: ${n} ${st}`); fail++; } }
if (!fail) console.log('ok   Coach-Vergleich und wichtigste Substats gehören bei allen acht Teams zum heutigen Stand');
// ein Zwischenstand nur mit Substats darf „Coach im Vergleich“ nicht überschreiben, auch wenn --ohne-coach beim Eintragen fehlt; die anderen Reiter bleiben, wie sie sind
{ const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'warum-')), page = path.join(dir, 'index.html'), stand = path.join(dir, 'stand.json'), src = path.join(__dirname, '..', '..', 'cc', 'index.html'), h0 = fs.readFileSync(src, 'utf8'); fs.copyFileSync(src, page);
  const cmp = h => JSON.parse(h.match(/root\.HFH\.COACH_CMP = (\{.*\}); \}\)/)[1]), why = h => JSON.parse(h.match(/const BEST_WHY = (\{.*\});/)[1]), v = +h0.match(/b_g_r: \{name: "[^"]*", v: (\d+)/)[1], own = cmp(h0).tabs.b_g_r.own;
  const st = coach => ({sig: `x ${v}`, ver: h0.match(/HFH\.VERSION = '([^']+)'/)[1], n: 25, keys: ['b_g_r'], coach, meta: {b_g_r: {v, opp: 'receive', own}}, sums: {[`b_g_r|perfect|${own}`]: 25e8, 'b_g_r|sub|Strength|30': 20e8, ...(coach ? {'b_g_r|perfect|2': 24e8} : {})}});
  const run = (s, ...a) => { fs.writeFileSync(stand, JSON.stringify(s)); return spawnSync(process.execPath, [TOOL, '--eintragen', '--seite', page, '--stand', stand, ...a], { encoding: 'utf8' }); }, ok = (c, t) => { if (!c) fail++; console.log((c ? 'ok   ' : 'FAIL ') + t); };
  let r = run(st(false)), h = fs.readFileSync(page, 'utf8'); const rest = o => JSON.stringify(Object.entries(o).filter(([k]) => k !== 'b_g_r'));
  ok(r.status === 0 && JSON.stringify(cmp(h)) === JSON.stringify(cmp(h0)) && JSON.stringify(why(h).b_g_r.subv) === '[["Strength",30,-20]]' && rest(why(h)) === rest(why(h0)), 'nur Substats gerechnet: Coach-Vergleich und die anderen Reiter bleiben, auch ohne --ohne-coach beim Eintragen');
  r = run(st(true)); h = fs.readFileSync(page, 'utf8'); const c = cmp(h).tabs; ok(r.status === 0 && c.b_g_r.modes.perfect[2] === 96000000 && c.b_g_r.n === 25 && Object.keys(c).length === 8 && c.b_jp_r.n > 25, 'mit Coach gerechnet: nur dieser Reiter ist neu, die anderen behalten Zahlen und Zahl der Matches');
  const alt = st(true); delete alt.keys; r = run(alt); ok(r.status !== 0 && /neu rechnen/.test(r.stderr), 'ein Zwischenstand der älteren Fassung wird abgelehnt'); fs.rmSync(dir, { recursive: true }); }
console.log(fail ? `${fail} Fehler` : 'all ok'); process.exit(fail ? 1 : 0);
