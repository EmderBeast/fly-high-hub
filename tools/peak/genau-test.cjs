#!/usr/bin/env node
/* „Ehrliche Zahlen“ in Peak (peak/peak-genau.js): Stimmen die Grenzen, und sind die Sätze in allen fünf Sprachen vollständig? (24.12.2026)
   node tools/peak/genau-test.cjs   (unter 1 s) */
'use strict';
const path = require('path'), fs = require('fs'), ROOT = path.join(__dirname, '..', '..'); globalThis.HFH = {LANG: 'de'}; globalThis.HFHGenau = require(path.join(ROOT, 'hub/genau.js'));
const P = require(path.join(ROOT, 'peak/peak-genau.js')); let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + t); };
const inLang = (l, f) => { HFH.LANG = l; try { return f(); } finally { HFH.LANG = 'de'; } };

// Sätze: fünf Sprachen, überall dieselben Platzhalter, und die Seite gibt jeden davon mit
{ const holes = s => [...s.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort().join(), odd = Object.entries(P.TX).filter(([, l]) => l.length !== 5 || l.some(s => !s.trim() || holes(s) !== holes(l[0]))).map(([k]) => k);
  ok(!odd.length, `${Object.keys(P.TX).length} Sätze in fünf Sprachen mit denselben Platzhaltern${odd.length ? ': nicht ' + odd.join(', ') : ''}`);
  const en = Object.entries(P.TX).filter(([, l]) => [2, 3, 4].some(i => l[i] === l[1])).map(([k]) => k); ok(!en.length, `kein Satz steht auf Französisch, Spanisch oder Portugiesisch noch auf Englisch${en.length ? ': ' + en.join(', ') : ''}`);
  // jeder Aufruf t('satz', {…}) auf der Seite nennt alle Platzhalter des Satzes
  const src = ['peak/index.html', 'peak/peak-genau.js', ...fs.readdirSync(path.join(ROOT, 'peak')).filter(f => /^peak-(meta|tier|gear|coach|choice)[\w-]*\.js$/.test(f) && f !== 'peak-meta-cal.js').map(f => 'peak/' + f)].map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n');
  const used = Object.keys(P.TX).filter(k => new RegExp(`['"]${k}['"]`).test(src)), miss = []; let calls = 0;
  for (const m of src.matchAll(/\b(?:PG|peakGenau)\.t\(([^{)]*)(?:\{([^}]*)\})?/g)) for (const [, k] of m[1].matchAll(/(?<!=== )'(\w+)'/g)) { calls++; const l = P.TX[k]; if (!l) { miss.push(k + ' gibt es nicht'); continue; } for (const h of holes(l[0]).split(',').filter(Boolean)) if (!new RegExp(`\\b${h}\\b`).test(m[2] || '')) miss.push(`${k} ohne {${h}}`); }
  ok(calls > 5 && !miss.length, `jeder der ${calls} Aufrufe auf der Seite gibt alle Platzhalter mit` + (miss.length ? ': ' + miss.join('; ') : '')); const dead = Object.keys(P.TX).filter(k => !used.includes(k)); ok(!dead.length, 'kein Satz ohne Aufruf' + (dead.length ? ': ' + dead.join(', ') : '')); }

// Eine Paarung aus 96 Matches: „sicher“ heißt, dass der Zufall allein das höchstens in 5 von 100 Fällen ergibt (genau gerechnet, Binomialverteilung)
const pmf = (n, p) => { const l = [Math.pow(1 - p, n)]; for (let k = 1; k <= n; k++) l.push(l[k - 1] * (n - k + 1) / k * p / (1 - p)); return l; }, prob = (n, p, f) => pmf(n, p).reduce((s, q, k) => s + (f(k) ? q : 0), 0);
{ const err = [96, 200, 960].map(n => prob(n, 0.5, k => P.clear(k / n, n) !== 0)); ok(err.every(x => x > 0.02 && x <= 0.06), `gleich starke Teams gelten nur in ${err.map(x => (100 * x).toFixed(1).replace('.', ',') + ' %').join(', ')} der Fälle als „sicher“ besser oder schlechter (96, 200, 960 Matches)`);
  const wrong = [96, 200].map(n => prob(n, 0.55, k => P.clear(k / n, n) < 0)); ok(wrong.every(x => x < 0.005), 'und wer in Wahrheit 55 % gewinnt, steht so gut wie nie als „sicher schlechter“ da');
  ok(prob(96, 0.7, k => P.clear(k / 96, 96) === 1) > 0.97, 'wer 70 % gewinnt, wird mit 96 Matches fast immer erkannt'); }
{ const x = +P.pair(96), out = [0.05, 0.2, 0.35, 0.5, 0.65, 0.8, 0.95].map(p => prob(96, p, k => Math.abs(100 * k / 96 - 100 * p) > x + 0.5)); ok(x === 10 && out.every(q => q < 0.05), `„höchstens ±${x} Punkte“ bei 96 Matches stimmt für jede Siegquote (daneben in höchstens ${(100 * Math.max(...out)).toFixed(1).replace('.', ',')} %)`); }

// Rangliste: das Schild „≈ Platz 1“
{ const has = (a, b) => /class="hz eq"/.test(P.near(a, b)); ok(has(0.62, 0.58) && has(0.62, 0.571) && !has(0.62, 0.57) && !has(0.62, 0.4), `„≈ Platz 1“ steht bis unter ${P.RANK_NEAR} Punkte Abstand, danach nicht mehr`);
  ok(P.RANK_NEAR >= P.RANK_PM && P.TIER_PM > P.RANK_PM, 'die Grenzen passen zueinander: Abstand zweier Teams mindestens so weit wie der Wert selbst, die Tierliste ist gröber'); }

// Zahlen in der Schreibweise der Sprache, nichts bleibt stehen
{ const all = P.LANGS.map(l => inLang(l, () => [P.rank(46, 96), P.near(0.6, 0.59), P.spiker('Korai', 0.62, 0.41), P.spiker('Korai', 0.62, 0.6), P.spiker('Korai', 0.62, null), P.tier('tier'), P.tier('tierLow'), P.tier('tierWhy'), P.pct(0.625)].join('\n')));
  ok(all.every(s => !/\{\w+\}|undefined|NaN|Infinity/.test(s)) && new Set(all).size === 5, 'die fertigen Zeilen sind in jeder Sprache vollständig'); ok(all[0].includes('63 %') && all[1].includes('63%') && all[0].includes('4.416') && all[1].includes('4,416'), 'Zahlen stehen so da, wie man sie in der Sprache schreibt (4.416 und 4,416, 63 % und 63%)'); }
{ const a = P.spiker('Korai', 0.62, 0.41), b = P.spiker('Korai', 0.62, 0.6), c = P.spiker('Korai', 0.62, null); ok(/41 %/.test(a) && !/Zufall/.test(a) && /Zufall/.test(b) && !/Auto/.test(c), '„Choose Spiker“: großer Abstand zu Auto ohne Zusatz, kleiner mit „kann Zufall sein“, ungemessen ohne Zahl'); }
ok(P.LANGS.every(l => /^ <button [^<>]*>[^<>]*<\/button>$/.test(inLang(l, () => P.near(0.6, 0.59)))), 'die Erklärung zum Antippen steht in jeder Sprache sauber im Attribut');
console.log(bad ? `\n${bad} FAIL` : '\nall ok'); process.exitCode = bad ? 1 : 0;
