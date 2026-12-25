/* Alle Schritte hintereinander: von den Spieldaten bis zum fertigen me/finder-modell.js.
   node tools/me/finder/neu.cjs <ordner> [teile=1]

   Nötig, wenn eine neue Karte im Simulator ist (vorlagen.cjs --check sagt es) oder sich die Merkmale im Kern ändern. .github/workflows/finder.yml macht das von selbst.
   Die Ausrüstung bekannter Angreifer steht in tools/me/finder/ausruestung.json, gemessen werden nur neue. teile=.01 ist ein kurzer Probelauf (das Modell taugt dann nichts).
   Mit vier Kernen rund anderthalb Stunden, dazu zwanzig Sekunden je neuem Angreifer. Am Ende läuft tools/me/finder-test.cjs.
   SPIEL=peak davor baut me/finder-peak-modell.js: dieselben Schritte ohne Ausrüstung (die steht in der Peak-Meta), gut eine halbe Stunde. */
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process'), L = require('./labor.cjs');
const dir = L.ordner(process.argv[2]), teile = +(process.argv.slice(3).find(a => a.startsWith('teile=')) || 'teile=1').slice(6), GEMESSEN = path.join(__dirname, 'ausruestung.json'), t0 = Date.now();
const lauf = (skript, ...a) => {
  console.log(`\n== ${Math.round((Date.now() - t0) / 60000)} min: ${skript} ${a.join(' ')}`);
  const r = spawnSync(process.execPath, ['--max-old-space-size=9000', path.join(__dirname, skript), ...a.map(String)], { stdio: 'inherit' }); if (r.status !== 0) { console.error(skript + ' ist gescheitert'); process.exit(1); }
};
const viele = k => Math.max(200, Math.round(k * teile));

// 1. Ausrüstung: nur Angreifer, die in einer Region noch nie gemessen wurden
if (!L.PEAK) ausruestung();
function ausruestung() {
  const hier = path.join(dir, 'ausruestung.json'); if (!fs.existsSync(hier)) fs.copyFileSync(GEMESSEN, hier);
  const da = JSON.parse(fs.readFileSync(hier)).haupt, neu = L.REGIONEN.map(reg => L.da(reg).filter(i => L.K.pos[i] < 3 && !da[`${reg}|${L.ids[i]}|0`]).map(i => L.ids[i]));
  L.REGIONEN.forEach((reg, k) => lauf('ausruestung.cjs', dir, reg, neu[k].join(',') || '-'));   // „-“: nur zählen, was die Karten in den bekannten Bestteams tragen
}
// 2. bis 4. Lernteams, Modell, noch eine Runde mit dem, was die Suche damit selbst vorschlägt
const runden = [['g0', 'zufall', 'gl', 50000], ['j0', 'zufall', 'jp', 50000], ['g1', 'bekannt', 'gl', 80000], ['j1', 'bekannt', 'jp', 80000]], mehr = [['g2', 'suche', 'gl', 40000], ['j2', 'suche', 'jp', 40000]], saat = Math.floor(Date.now() / 864e5);
const spiele = R => R.forEach(([name, art, reg, n], i) => lauf('teams.cjs', dir, art, reg, viele(n), saat * 10 + i + name.charCodeAt(1), name));
spiele(runden); lauf('lernen.cjs', dir, runden.map(r => r[0]).join()); spiele(mehr); lauf('lernen.cjs', dir, [...runden, ...mehr].map(r => r[0]).join());
lauf('packen.cjs', dir); if (!L.PEAK) fs.copyFileSync(path.join(dir, 'ausruestung.json'), GEMESSEN);
lauf(L.PEAK ? '../finder-peak-test.cjs' : '../finder-test.cjs');
