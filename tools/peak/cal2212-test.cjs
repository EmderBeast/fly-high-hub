#!/usr/bin/env node
// Peak: Tabellen für Abwehr und Annahme aus 365 echten Matches (Regel cal2212, 22.12.2026).
// Quelle und Messung: Vorschlag "Peak: Tabellen für Abwehr und Annahme neu zählen" vom 22.12.2026.
// Prüft: Tabellen sind wohlgeformt, die Regel ist an, ausgeschaltet gelten wieder Tabellen und Werte vom 29.11.2026,
// und die Ballwechsel werden mit der Regel kürzer (weniger Angriffe und Blocks je Ballwechsel), wie im Spiel gemessen.
//   node tools/peak/cal2212-test.cjs [--root <Hub-Ordner>]
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const args = process.argv.slice(2), ri = args.indexOf('--root');
const ROOT = path.resolve(ri >= 0 ? args[ri + 1] : path.join(__dirname, '..', '..'));
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };

function loadPeak() {
  const c = {console}; c.window = c; c.self = c; c.globalThis = c; c.navigator = {}; vm.createContext(c);
  const dir = path.join(ROOT, 'peak'), page = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  const script = mark => { const i = page.indexOf(mark); if (i < 0) throw new Error('peak/index.html: ' + mark + ' nicht gefunden'); return page.slice(page.lastIndexOf('>', i) + 1, page.indexOf('</script>', i)); };
  vm.runInContext(script('window.HFH = window.HFH || {};'), c, {filename: 'peak-bundle.js'});
  vm.runInContext(script('/* HFH Peak Challenge – PvP match'), c, {filename: 'peak-pvp.js'});
  vm.runInContext(script('window.HFH_RAW = '), c, {filename: 'peak-data.js'});
  for (const f of ['peak-meta-time.js', 'peak-sub-fix.js', 'peak-meta-res.js', 'peak-meta-cal.js']) vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), c, {filename: f});
  return {HFH: c.HFH, D: c.HFH.loadData(c.HFH_RAW), M: c.PEAK_META, CHEER: c.HFH.cheerTeam(c.HFH.cheerMax())};
}
const K = loadPeak(), P = K.HFH.PVP;

// ---- Tabellen
for (const [name, T] of [['calTabs', P.calTabs], ['calTabsOld', P.calTabsOld]]) for (const tab of Object.keys(T)) {
  const rows = T[tab];
  ok(rows.every((r, i) => r[0] > 0 && (i === 0 || r[0] > rows[i - 1][0])), `${name}.${tab}: Stützstellen steigen`);
  ok(rows.every(r => r[1].length === 4 && r[1].every(v => v >= 0 && v <= 1) && Math.abs(r[1].reduce((s, v) => s + v, 0) - 1) < 0.006), `${name}.${tab}: je Zeile 4 Anteile, Summe 1`);
}
ok(['bad', 'normal', 'serve'].every(t => P.calTabs[t].length === 6) && P.calTabs.block.length === 6, 'neue Tabellen bad / normal / serve mit je 6 Stützstellen, block unverändert');
ok(['bad', 'normal', 'serve'].every(t => P.calTabsOld[t]) && !P.calTabsOld.block, 'alte Tabellen bad / normal / serve liegen für "aus" bereit');
{ const a = P.cal('bad', 0.31), b = P.cal('bad', 0.31, true), c = P.cal('block', 1), d = P.cal('block', 1, true);
  ok(Math.abs(a[0] - 0.444) < 1e-9 && Math.abs(b[0] - 0.25) < 0.01, `Boden nach BAD-Block bei Verhältnis 0,31: neu ${a[0]}, alt ${b[0].toFixed(3)}`);
  ok(c.every((v, i) => v === d[i]), 'die Block-Tabelle ist mit und ohne Regel dieselbe'); }

// ---- Regel und Werte
const D0 = P.defaults();
ok(D0.cal2212 === true && D0.calBlockBack === 0.146 && D0.calSaveFailDig === 0.366 && D0.calSaveFailServe === 0.688, 'Regel cal2212 ist an, die drei Werte sind die neuen');
const atk = K.M.atk.map(x => x.team), def = K.M.def.map(x => x.team), T = t => Object.assign({}, t, {cheer: K.CHEER});
{ const m = new K.HFH.PvP(K.D, T(atk[0]), T(def[0]), Object.assign({}, K.M.rules, {cal2212: false}), 7, {});
  ok(m.R.calBlockBack === 0.23 && m.R.calSaveFailDig === 0.42 && m.R.calSaveFailServe === 0.57, 'aus: die drei Werte vom 29.11.2026');
  const n = new K.HFH.PvP(K.D, T(atk[0]), T(def[0]), Object.assign({}, K.M.rules, {cal2212: false, calBlockBack: 0.3}), 7, {});
  ok(n.R.calBlockBack === 0.3 && n.R.calSaveFailDig === 0.42, 'aus: ein selbst gesetzter Wert bleibt stehen'); }

// ---- Wirkung: Ballwechsel werden kürzer (Spiel 1,75 Angriffe und 1,70 Blocks je Ballwechsel; bisher 2,30 und 2,14)
function measure(rules) {
  const o = {att: 0, blk: 0, rally: 0, blockPts: 0, pts: 0};
  for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) {
    const a = atk[(i * 5) % atk.length], d = def[(i * 3 + j * 7) % def.length];
    for (let s = 0; s < 6; s++) { const r = new K.HFH.PvP(K.D, T(a), T(d), Object.assign({}, K.M.rules, rules), 1000 + s, {}).run();
      for (const side of ['A', 'B']) { const st = r.stats[side]; o.att += st.attacks; o.blk += st.blocks; o.blockPts += st.blockPts; o.pts += st.aces + st.spikePts + st.blockPts + st.dumpPts + st.oppErrors; }
      o.rally += r.rallies; }
  }
  return {att: o.att / o.rally, blk: o.blk / o.rally, blockShare: o.blockPts / o.pts, rally: o.rally};
}
const on = measure({}), off = measure({cal2212: false});
const f = x => x.toFixed(2).replace('.', ',');
console.log(`     gemessen über ${on.rally} / ${off.rally} Ballwechsel der Meta-Teams: Angriffe je Ballwechsel ${f(off.att)} -> ${f(on.att)}, Blocks ${f(off.blk)} -> ${f(on.blk)}, Anteil Blockpunkte ${(off.blockShare * 100).toFixed(0)} % -> ${(on.blockShare * 100).toFixed(0)} %`);
ok(on.att < off.att * 0.9 && on.blk < off.blk * 0.9, 'an: mindestens 10 % weniger Angriffe und Blocks je Ballwechsel als mit den alten Tabellen');
ok(on.att > 1.4 && on.att < 2.1, `an: Angriffe je Ballwechsel in der Nähe des Spiels (1,75): ${f(on.att)}`);
ok(on.blockShare < off.blockShare, 'an: Blockpunkte machen einen kleineren Anteil aller Punkte aus');

if (bad) { console.log(bad + ' FEHLER'); process.exit(1); }
console.log('alles ok');
