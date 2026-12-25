#!/usr/bin/env node
// Spielt die Match-Ansicht (peak/peak-pvpg.js, runG) nach denselben Regeln wie die Rechnung der Seite (HFH.PvP.run)? (23.12.2026)
//
// Coach, Meta, Tierliste und „100 Matches“ rechnen mit HFH.PvP.run, das Match zum Zuschauen und Mitspielen mit runG aus
// peak-pvpg.js. Dieser Test spielt dieselben Paarungen mit denselben Seeds auf beiden Wegen; in runG bekommt jede Frage die
// Vorgabe als Antwort (wie „Auto“ in der Ansicht). Punkte, Ballwechsel, Statistik und Power jedes Spielers müssen gleich sein.
// Rot = jemand hat eine Regel nur in run() geändert (so geschehen zwischen 21.11. und 23.12.2026).
//
//   node tools/peak/pvpg-test.cjs [--root <Hub-Ordner>] [--n <Seeds je Paarung, sonst 4>]
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const args = process.argv.slice(2), opt = n => { const i = args.indexOf(n); return i < 0 ? null : args[i + 1]; };
const ROOT = path.resolve(opt('--root') || path.join(__dirname, '..', '..')), N = +opt('--n') || 4;
const dir = path.join(ROOT, 'peak'), page = require('../peak-seite.cjs')(dir);
const c = {console}; c.window = c; c.self = c; c.globalThis = c; c.navigator = {}; vm.createContext(c);
const script = mark => { const i = page.indexOf(mark); if (i < 0) throw new Error('peak/index.html: ' + mark + ' nicht gefunden'); return page.slice(page.lastIndexOf('>', i) + 1, page.indexOf('</script>', i)); };
vm.runInContext(script('window.HFH = window.HFH || {};'), c, {filename: 'peak-bundle.js'});
vm.runInContext(script('/* HFH Peak Challenge – PvP match'), c, {filename: 'peak-pvp.js'});
vm.runInContext(script('window.HFH_RAW = '), c, {filename: 'peak-data.js'});
for (const f of ['peak-meta-time.js', 'peak-sub-fix.js', 'peak-meta-res.js', 'peak-meta-cal.js', 'peak-pvpg.js']) vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), c, {filename: f});
const HFH = c.HFH, D = HFH.loadData(c.HFH_RAW), M = c.PEAK_META, CHEER = HFH.cheerTeam(HFH.cheerMax());
let fails = 0; const ok = (b, s) => { console.log((b ? 'ok   ' : 'FAIL ') + s); if (!b) fails++; };
const every = (l, n) => l.filter((_, i) => i % n === 0), T = x => Object.assign({}, x.team, {cheer: CHEER});
const look = r => JSON.stringify([r.score, r.rallies, r.stats, r.A.subs, r.A.per.map(p => [p.id, Math.round(p.power), p.touches]), r.B.per.map(p => [p.id, Math.round(p.power), p.touches])]);
const drive = m => { const g = m.runG(); let q = g.next(), n = 0; while (!q.done) { n++; q = g.next(q.value.def); } return {r: q.value, n}; };

for (const [what, rules, cc] of [['Regeln der Seite', {}], ['Regel cal2212 aus', {cal2212: false}], ['ohne gemessene Tabellen (cal aus)', {cal: false}], ['zwei Punkte Vorsprung', {winBy: 2}],
  ['Kernregel perfectReal aus', {}, {perfectReal: false}]]) {
  const R = Object.assign({}, M.rules, rules); let n = 0, same = 0, asked = 0, first = '';
  for (const a of every(M.atk, what === 'Regeln der Seite' ? 6 : 19)) for (const b of every(M.def, what === 'Regeln der Seite' ? 9 : 15)) for (let s = 0; s < N; s++) {
    const o = cc ? {ccA: cc, ccB: cc} : undefined, r1 = new HFH.PvP(D, T(a), T(b), R, 1000 + s, o).run(), w = drive(new HFH.PvP(D, T(a), T(b), R, 1000 + s, o));
    n++; asked += w.n; if (look(r1) === look(w.r.pvp)) same++; else first = first || `${M.atk.indexOf(a)}/${M.def.indexOf(b)} Seed ${1000 + s}: run ${r1.score.join(':')} in ${r1.rallies}, runG ${w.r.pvp.score.join(':')} in ${w.r.pvp.rallies}`;
  }
  ok(same === n, `${what}: ${same} von ${n} Matches gleich (${(asked / n).toFixed(1)} Fragen je Match)${first ? '  zuerst anders: ' + first : ''}`);
}
// the result of the match view carries your side's numbers and the PvP result
{ const w = drive(new HFH.PvP(D, T(M.atk[0]), T(M.def[0]), M.rules, 5)).r; ok(w.per && w.per.length && w.pvp && w.pvp.score.some(x => x === 5), 'Ergebnis der Match-Ansicht: Zahlen der eigenen Seite und Satz bis 5'); }
if (fails) { console.log(`\n${fails} FAIL: peak/peak-pvpg.js spielt nicht mehr wie HFH.PvP.run (peak/index.html). Regel dort nachtragen.`); process.exitCode = 1; } else console.log('\nall ok');
