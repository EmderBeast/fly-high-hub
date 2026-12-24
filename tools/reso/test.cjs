#!/usr/bin/env node
// Prüft reso/data.js und reso/text.js (Seite "Resonance: reicht R2?"), 22.12.2026:   node tools/reso/test.cjs [hub-root]
// Jede Karte der CC-Tierliste hat sechs Stufen mit steigender Skill-Summe, die letzte ist 100 %, Urteil und Klassen folgen den
// Regeln in RESO.rule, die Ränge je Stufe sind lückenlos, und zu jeder Karte gibt es die Skilltexte.
'use strict';
const fs = require('fs'), path = require('path'), assert = require('assert');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const w = {}; new Function('window', fs.readFileSync(path.join(ROOT, 'reso', 'data.js'), 'utf8') + fs.readFileSync(path.join(ROOT, 'reso', 'text.js'), 'utf8'))(w);
const R = w.RESO, TX = w.RESO_TXT, h = require('../cc-seite.cjs')(p => fs.readFileSync(path.join(ROOT, p), 'utf8'));
const grab = name => { const k = 'root.HFH.' + name + ' = ', i = h.indexOf(k); return JSON.parse(h.slice(i + k.length, h.indexOf('\n', i)).replace(/;\s*$/, '')); };
const TIER = grab('TIER2'), sum = sk => sk.split('').reduce((a, c) => a + (+c || 0), 0);
let n = 0;
for (const reg of ['gl', 'jp']) {
  const L = R.cc[reg], ids = new Set(L.map(x => x.id));
  assert.strictEqual(L.length, TIER[reg].length, `${reg}: ${L.length} Karten, Tierliste hat ${TIER[reg].length}`);
  for (const t of TIER[reg]) assert.ok(ids.has(t.id), `${reg}: Karte ${t.id} der Tierliste fehlt`);
  for (const x of L) {
    const tag = `${reg} ${x.id}`, c = R.chars[x.id];
    assert.ok(c && c.n && c.rar, tag + ': Kartendaten fehlen');
    assert.ok(x.lv.length >= 2 && x.lv.length <= 6, tag + ': Stufen');
    x.lv.forEach((l, i) => { assert.strictEqual(l.R, i + 1, tag + ': Stufe R' + (i + 1)); assert.strictEqual(sum(l.sk), 4 + 2 * i, tag + ': Skill-Summe'); assert.ok(l.p > 0 && l.p < 130 && l.v > 0, tag + ': Wert'); assert.ok(l.rk >= 1 && l.rk <= l.of, tag + ': Rang');
      if (i) { assert.ok(Math.abs(l.g - (l.p - x.lv[i - 1].p)) < 0.11, tag + ': Gewinn'); assert.ok(l.c === 0 || l.c === 1 || l.c === 2, tag + ': Klasse'); if (!x.flat && l.g >= R.rule.cc.must) assert.strictEqual(l.c, 2, tag + ': Must'); if (l.g < R.rule.cc.worth) assert.strictEqual(l.c, 0, tag + ': Can wait'); } });
    assert.strictEqual(x.lv[x.lv.length - 1].p, 100, tag + ': max = 100 %');
    if (!x.flat) { const en = x.lv.find(l => l.p >= R.rule.cc.enough); assert.strictEqual(x.en, en.R, tag + ': Urteil'); } else assert.ok(100 - x.lv[0].p < 1.5, tag + ': egal, aber R1 weit unter max');
    assert.ok(TX.gl[x.id] && TX.gl[x.id].S4, tag + ': Skilltexte fehlen'); n++;
  }
  for (const grp of [L.filter(x => x.t !== 'L'), L.filter(x => x.t === 'L')]) for (let i = 0; i < 6; i++) { const rk = grp.filter(x => x.lv[i]).map(x => x.lv[i].rk).sort((a, b) => a - b); rk.forEach((r, k) => assert.strictEqual(r, k + 1, `${reg}: Rang-Lücke auf Stufe ${i + 1}`)); }
}
for (const x of R.peak) { const tag = 'peak ' + x.id; assert.ok(R.chars[x.id], tag); assert.ok(x.sides.a || x.sides.d, tag + ': keine Seite');
  for (const q of Object.values(x.sides)) { assert.strictEqual(q.lv.length, x.lv.length, tag); assert.ok(q.n >= 1000, tag + ': zu wenige Matches'); assert.ok(q.start.includes(x.id) || q.li === x.id || q.bench.includes(x.id), tag + ': nicht im Team'); }
  x.lv.forEach((l, i) => { if (i) { assert.strictEqual(l.c, l.g >= R.rule.peak.must ? 2 : l.g >= R.rule.peak.worth ? 1 : 0, tag + ': Klasse'); } }); n++; }
assert.ok(!/undefined|NaN|\[object Object\]/.test(JSON.stringify(R)), 'kaputter Wert in reso/data.js');
// „Was zuerst verbessern?“ (verbessern.cjs -> tools/wissen/fest/verbessern.json): vollständig, voll ausgebaut am besten, mehr Ausbau nie deutlich schlechter
const V = JSON.parse(fs.readFileSync(path.join(__dirname, '../wissen/fest/verbessern.json'), 'utf8'));
assert.deepStrictEqual([V.cc.map(t => t.reg + t.main), V.peak.map(t => t.reg + t.side)], [['gl2605', 'gl5701', 'jp5505'], ['gla', 'gld', 'jpa', 'jpd']], 'verbessern.json: Teams');
for (const [t, slack] of [...V.cc.map(t => [t, 2]), ...V.peak.map(t => [t, 5])]) { const tag = 'verbessern ' + t.reg + (t.side || t.main);
  assert.ok(t.n >= 240 && Object.values(t.v).every(x => x >= 0 && x <= 105), tag + ': Werte'); if (!t.side) assert.ok(t.v.full === 100 && t.solo[0][0] === t.main, tag + ': Hauptangreifer');
  for (const way of [['skill1', 'r2', 'r3', 'r4', 'r5', 'full'], ['lv20', 'lv40', 'lv60', 'lv70', 'full'], ['noPot', 'mainPot', 'full'], ['noMem', 'mem1', 'full'], ['base', 'baseSkill', 'full'], ['base', 'mainOnly', 'full']]) way.forEach((k, i) => { if (i) assert.ok(t.v[k] > t.v[way[i - 1]] - slack, `${tag}: ${way[i - 1]} ${t.v[way[i - 1]]} gegen ${k} ${t.v[k]}`); }); }
console.log(`Resonanz-Daten ok: CC Global ${R.cc.gl.length}, JP ${R.cc.jp.length}, Peak ${R.peak.length} Karten (Simulator ${R.ver})`);
