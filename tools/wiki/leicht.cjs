#!/usr/bin/env node
// Leichte Fassungen für den Start des Wikis (23.12.2026), abgeleitet, nie von Hand ändern:
//
//   wiki/lib/werte.js   die kleinen Rechnungen (Werte je Level, Memories, Coaches, Potential-Listen), Wort für Wort aus
//                       wiki/lib/engine.js geholt. Den Motor selbst (174 KB) lädt das Wiki erst für die Team-Wertung.
//
//   node tools/wiki/leicht.cjs           neu bauen (nach einem neuen Kern: wiki/lib/engine.js)
//   node tools/wiki/leicht.cjs --check   nichts schreiben; Exit 1, wenn eine Datei nicht zu ihrer Quelle passt
//
// Der Prüfer läuft in tools/hub/leicht-wiki-test.cjs mit, gebaut wird auch in .github/workflows/discord.yml.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const LIB = path.join(__dirname, '..', '..', 'wiki', 'lib'), lies = (f) => fs.readFileSync(path.join(LIB, f), 'utf8');
const laden = (...dateien) => { const c = { console, URL, URLSearchParams }; c.window = c; vm.createContext(c); for (const f of dateien) vm.runInContext(lies(f), c, { filename: f }); return c; };

// ---------------------------------------------------------------- werte.js
// Gebraucht wird, was builder.js und wiki.js als H.name aufrufen, dazu alles, worauf diese Teile selbst zeigen (HFH.name).
// Nur mit dem Motor: rating (Team-Wertung). DATA setzt loadData.
const NUR_MOTOR = new Set(['rating', 'DATA']);
function werte() {
  const { HFH } = laden('engine.js'), namen = new Set(), offen = [];
  for (const f of ['builder.js', 'wiki.js']) for (const m of lies(f).matchAll(/(?<![\w$.])H\.([A-Za-z_]\w*)/g)) offen.push(m[1]);
  // Werte als Quelltext: Funktionen wörtlich, alles andere als JSON
  const text = (v) => typeof v === 'function' ? v.toString() : Array.isArray(v) ? '[' + v.map(text).join(',') + ']'
    : v && typeof v === 'object' ? '{' + Object.entries(v).map(([k, x]) => (/^([A-Za-z_]\w*|\d+)$/.test(k) ? k : JSON.stringify(k)) + ':' + text(x)).join(',') + '}' : JSON.stringify(v);
  const teile = [];
  while (offen.length) {
    const n = offen.shift(); if (namen.has(n) || NUR_MOTOR.has(n)) continue; namen.add(n);
    if (!(n in HFH)) throw new Error('H.' + n + ' gibt es in wiki/lib/engine.js nicht');
    const t = text(HFH[n]); teile.push([n, t]);
    for (const m of t.matchAll(/\bHFH\.([A-Za-z_]\w*)/g)) offen.push(m[1]);
  }
  const aus = '/* Erzeugt von tools/wiki/leicht.cjs aus lib/engine.js, nicht von Hand ändern: die kleinen Rechnungen des Wikis.\n'
    + '   Der Motor selbst lädt erst, wenn die Team-Wertung gebraucht wird (motor() in lib/builder.js). */\n'
    + '(function (root) {\n"use strict";\nconst HFH = root.HFH = root.HFH || {}, STATS = ' + JSON.stringify(HFH.C.STATS) + ';\n'
    + teile.sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([n, t]) => `HFH.${n} = ${t};\n`).join('') + '})(window);\n';
  if (aus.length > 40000) throw new Error(`werte.js wird ${aus.length} Zeichen groß: ein H.name in builder.js/wiki.js zieht den halben Motor nach. Solche Stellen über motor() laden und in NUR_MOTOR eintragen.`);
  return aus;
}

const DATEIEN = { 'werte.js': werte };
const pruefen = process.argv.includes('--check'); let schlecht = 0;
for (const [f, bau] of Object.entries(DATEIEN)) {
  const neu = bau(), alt = fs.existsSync(path.join(LIB, f)) ? lies(f) : '';
  if (neu === alt) { console.log(`wiki/lib/${f}: passt (${(neu.length / 1024).toFixed(1)} KB)`); continue; }
  if (pruefen) { schlecht++; console.log(`wiki/lib/${f}: passt nicht mehr zur Quelle. Bitte „node tools/wiki/leicht.cjs“ laufen lassen und mit einchecken.`); continue; }
  fs.writeFileSync(path.join(LIB, f), neu); console.log(`wiki/lib/${f}: neu gebaut (${(neu.length / 1024).toFixed(1)} KB)`);
}
process.exit(schlecht ? 1 : 0);
