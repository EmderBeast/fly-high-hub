#!/usr/bin/env node
// Seit 23.12.2026 abgelöst: der Sparplan nimmt die Stufen R1..R6 der Resonanz-Seite (reso/data.js, tools/reso, tools/me/build.cjs).
// Sammelt die Ergebnisse von tools/me/reso.cjs (CC) und tools/me/preso.cjs (Peak) aus deren Log-Zeilen in tools/me/reso.json
// (für me/data.js -> Sparplan "Resonance Swap"). Aufruf: node tools/me/reso-merge.cjs <Ordner mit log_*.txt und plog_*.txt>
// CC:   {cc: {gl|jp: {<Karte des Bestteams>: {m: {<Spieler>: Teamverlust in % mit Grund-Skills}}}}}
// Peak: {peak: {def|atk: {gl|jp: {<Start-IDs,|Libero>: {base: Sieg-/Haltequote %, m: {<Spieler>: Verlust in Prozentpunkten}}}}}}
'use strict';
const fs = require('fs'), path = require('path');
const dir = process.argv[2] || '.';
const ROOT = path.resolve(__dirname, '..', '..');
const L = require('./lib.cjs');
const out = { made: new Date().toISOString().slice(0, 10), how: 'skills all 1 (R1) vs max/meta build; CC: 4 bosses x 40 paired games, team without subs; Peak: vs top-5 opponents x 40 games', cc: { gl: {}, jp: {} }, peak: { def: { gl: {}, jp: {} }, atk: { gl: {}, jp: {} } } };
for (const f of fs.readdirSync(dir)) {
  if (!/^log_.*\.txt$/.test(f)) continue;
  const txt = fs.readFileSync(path.join(dir, f), 'utf8').split('\n');
  for (const l of txt) { const m = l.match(/^(gl|jp) (\d+) (\{.*\})$/); if (m) out.cc[m[1]][m[2]] = { m: JSON.parse(m[3]) }; }
}
// Peak: Index der Meta -> Signatur aus der veröffentlichten Peak-Seite
const pf = {}; for (const f of L.PEAK_FILES) { try { pf[f] = fs.readFileSync(path.join(ROOT, 'peak', f), 'utf8'); } catch (e) {} }
const P = L.peak(fs.readFileSync(path.join(ROOT, 'peak', 'index.html'), 'utf8'), pf), M = P.meta;
const sig = t => [1, 2, 3, 4, 5, 6].map(k => t.start && t.start[k] ? +t.start[k] : 0).join(',') + '|' + (t.li ? +t.li : 0);
for (const f of fs.readdirSync(dir)) {
  if (!/^plog_.*\.txt$/.test(f)) continue;
  for (const l of fs.readFileSync(path.join(dir, f), 'utf8').split('\n')) {
    const m = l.match(/^(defense|attack) (gl|jp) (\d+) \d+s (\{.*\})$/); if (!m) continue;
    const side = m[1] === 'defense' ? 'def' : 'atk', t = (side === 'def' ? M.def : M.atk)[+m[3]]; if (!t) continue;
    const j = JSON.parse(m[4]); out.peak[side][m[2]][sig(t)] = { base: j.base, m: j.m };
  }
}
fs.writeFileSync(path.join(__dirname, 'reso.json'), JSON.stringify(out));
console.log('reso.json: CC gl', Object.keys(out.cc.gl).length, 'jp', Object.keys(out.cc.jp).length, '| Peak def gl', Object.keys(out.peak.def.gl).length, 'jp', Object.keys(out.peak.def.jp).length, 'atk gl', Object.keys(out.peak.atk.gl).length, 'jp', Object.keys(out.peak.atk.jp).length);
