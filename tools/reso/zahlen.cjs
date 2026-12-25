#!/usr/bin/env node
// „Wie hart schlägt Korai?“, „Warum ist mein Score jedes Mal anders?“, „Was ist ein guter Score?“ (24.12.2026, aus echten Fragen an den Bot). Auf der Seite steht nur der Durchschnitt.
//
// Jedes der acht CC-Bestteams spielt N Matches. Je Team: Durchschnitt, die Streuung (niedrigster, 10 %, 90 % und höchster Score in % des Durchschnitts), dazu nach der Zahl der Ballwechsel und
// nach der Zahl der Angriffe des Hauptangreifers { Zahl: [% der Matches, Score in % des Durchschnitts] }. Je Spieler und Aktion (Angriff, Block, Annahme, Aufschlag …) ab SHARE % der Punkte:
// [Karte, Aktion, Anteil am Score, Anzahl je Match, Punkte je Aktion, stärkste eines Matches im Schnitt, stärkste von allen, davon kritisch in %]
//   node tools/reso/zahlen.cjs     -> tools/wissen/fest/zahlen.json (liest tools/wissen/score.cjs), ein bis zwei Minuten
'use strict';
const fs = require('fs'), path = require('path'), L = require('./lib.cjs'), teamKey = require('../wissen/teamkey.cjs'), { best } = require('./ersatz.cjs');
const OUT = path.join(L.ROOT, 'tools/wissen/fest/zahlen.json'), N = +process.argv[2] || 400, SHARE = 2;
const mean = a => a.reduce((s, v) => s + v, 0) / (a.length || 1), r1 = v => Math.round(v * 10) / 10 || 0, r2 = v => Math.round(v * 100) / 100 || 0, C = L.loadCC();

function measure(reg, who) {
  const { team } = best('cc', reg, who), runs = Array.from({ length: N }, (_, i) => L.play(C, team, reg, who, i)), score = runs.map(x => x.score), m = mean(score), sorted = [...score].sort((a, b) => a - b), at = p => Math.round(100 * sorted[Math.round(p * (N - 1))] / m);
  const by = f => { const o = {}; for (const x of runs) (o[f(x)] = o[f(x)] || []).push(x.score / m); return Object.fromEntries(Object.entries(o).map(([k, l]) => [k, [r1(100 * l.length / N), Math.round(100 * mean(l))]])); };
  const acts = new Map();
  for (const x of runs) for (const p of x.per) for (const [t, a] of Object.entries(p.acts)) {
    if (!a.n) continue; const k = p.id + ':' + t, o = acts.get(k) || acts.set(k, { id: p.id, t, n: 0, sum: 0, crit: 0, top: [] }).get(k);
    o.n += a.n; o.sum += a.sum; o.crit += p.byType[t + '*'] || 0; o.top.push(a.max);
  }
  const rows = [...acts.values()].map(o => [o.id, o.t, r1(100 * o.sum / N / m), r1(o.n / N), r2(o.sum / o.n / 1e6), r2(mean(o.top) / 1e6), r2(Math.max(...o.top) / 1e6), Math.round(100 * o.crit / o.sum)]).filter(x => x[2] >= SHARE).sort((a, b) => b[2] - a[2]);
  const star = rows.find(x => x[1] === 'spike')[0];
  return { reg, who, key: teamKey(team), own: r1(m / 1e6), spread: [0, 0.1, 0.9, 1].map(at), rallies: by(x => x.rallies), spikes: by(x => x.per.find(p => p.id === star).acts.spike.n), acts: rows };
}

const rows = ['gl', 'jp'].flatMap(reg => L.OPPS.map(who => { const r = measure(reg, who); console.log(reg, who, r.own, r.spread.join('/'), JSON.stringify(r.spikes)); return r; }));
fs.writeFileSync(OUT, JSON.stringify({ date: new Date().toISOString().slice(0, 10), ver: C.HFH.VERSION, n: N, rows }) + '\n'); console.log(OUT);
