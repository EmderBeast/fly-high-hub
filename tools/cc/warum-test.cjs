// „?“ der fertigen Teams (24.12.2026): „Coach im Vergleich“ und „Wichtigste Substats“ gehören zum Stand jedes Teams. Die Seite blendet Zahlen eines älteren
// Teams still aus, deshalb fiel es bei neuen Teams schon dreimal nicht auf (zuletzt fehlten die Substats bei den vier Global-Teams vom 24.12.).
// Fehlt etwas: node tools/cc/warum-daten.cjs --nur b_g_r (Reiter), nur Substats mit --ohne-coach. Run: node tools/cc/warum-test.cjs
const { spawnSync } = require('child_process'), path = require('path');
const out = spawnSync(process.execPath, [path.join(__dirname, 'warum-daten.cjs'), '--pruefen'], { encoding: 'utf8' }).stdout.split('\n').filter(l => /^b_(jp|g)_/.test(l)); let fail = 0;
if (out.length !== 8) { console.log(`FAIL ${out.length} statt 8 Reiter gelesen`); fail++; }
for (const l of out) for (const n of ['Coach im Vergleich', 'Wichtigste Substats']) { const m = l.match(new RegExp(n + ': ([^·]+)')), st = m ? m[1].trim() : 'nicht gelesen'; if (st !== 'ok') { console.log(`FAIL ${l.split(' ')[0]}: ${n} ${st}`); fail++; } }
console.log(fail ? `${fail} Fehler` : 'ok   Coach-Vergleich und wichtigste Substats gehören bei allen acht Teams zum heutigen Stand'); process.exit(fail ? 1 : 0);
