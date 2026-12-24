#!/usr/bin/env node
/* Der gespeicherte Stand der Rechner (wiki/lib/stand.js): zwei Fenster und der Abgleich mit dem Konto ändern dasselbe.
   node tools/dia/stand-test.cjs   (ohne Browser, unter 1 s) */
'use strict';
const assert = require('assert'), path = require('path'); let n = 0;
const mem = {}; let voll = false, writes = 0;
global.localStorage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { if (voll) throw new Error('QuotaExceededError'); writes++; mem[k] = String(v); } };
require(path.join(__dirname, '..', '..', 'wiki', 'lib', 'stand.js'));
const K = 'x', on = () => JSON.parse(mem[K]), put = o => { mem[K] = JSON.stringify(o); }, ok = (t, f) => { delete mem[K]; voll = false; writes = 0; f(); n++; console.log('ok     ' + t); };
const window2 = start => { const st = global.HFHStand(K, [['dia', 'day']]), S = st.open(start || { dia: 0, day: 1, goal: 5, list: [1] }); return { st, S }; };

ok('Ansehen schreibt nichts, auch wenn sich dabei von selbst etwas ändert', () => {
  put({ dia: 100, day: 1, goal: 5, list: [1] }); const a = window2(); writes = 0; a.st.auto(a.S, () => { a.S.dia = 160; a.S.day = 2; }); assert.strictEqual(a.st.save(a.S), false); assert.strictEqual(writes, 0); assert.strictEqual(on().dia, 100);
  a.S.goal = 9; a.st.save(a.S); assert.deepStrictEqual(on(), { dia: 160, day: 2, goal: 9, list: [1] }); assert.strictEqual(writes, 1); a.st.save(a.S); assert.strictEqual(writes, 1, 'nichts Neues, kein Schreiben');
});
ok('zwei Fenster ändern Verschiedenes: beides bleibt', () => {
  put({ dia: 100, day: 1, goal: 5, list: [1] }); const a = window2(), b = window2(); a.S.goal = 7; a.st.save(a.S); b.S.list.push(2); assert.strictEqual(b.st.save(b.S), true); assert.deepStrictEqual(on(), { dia: 100, day: 1, goal: 7, list: [1, 2] }); assert.strictEqual(b.S.goal, 7);
  assert.strictEqual(a.st.take(a.S), true); assert.deepStrictEqual(a.S.list, [1, 2]); assert.strictEqual(a.st.take(a.S), false, 'nur einmal neu');
});
ok('von selbst Hochgerechnetes weicht einer Eingabe aus dem anderen Fenster', () => {
  put({ dia: 100, day: 1, goal: 5, list: [1] }); const a = window2(), b = window2(); a.st.auto(a.S, () => { a.S.dia = 160; a.S.day = 2; }); b.S.dia = 3000; b.st.save(b.S);
  assert.strictEqual(a.st.take(a.S), true); assert.deepStrictEqual([a.S.dia, a.S.day], [3000, 1]);
});
ok('Felder, die nur zusammen stimmen, werden nie gemischt', () => {
  put({ dia: 100, day: 1, goal: 5, list: [1] }); const a = window2(), b = window2(); b.S.day = 4; b.st.save(b.S); a.S.dia = 50; a.st.save(a.S); assert.deepStrictEqual([on().dia, on().day], [50, 1]);
});
ok('Speicher voll: eigene Eingaben gelten weiter, Neues von woanders kommt trotzdem an', () => {
  put({ dia: 100, day: 1, goal: 5, list: [1] }); const a = window2(); voll = true; a.S.goal = 9; a.st.save(a.S); voll = false; put({ dia: 700, day: 3, goal: 6, list: [1] }); assert.strictEqual(a.st.take(a.S), true); assert.deepStrictEqual([a.S.dia, a.S.day, a.S.goal], [700, 3, 9]);
  a.st.save(a.S); assert.deepStrictEqual([on().dia, on().goal], [700, 9], 'und wird nachgeholt, sobald wieder Platz ist');
});
ok('neuer Browser und kaputter Speicher: der Anfangsstand gilt, das andere Fenster geht vor', () => {
  const a = window2(), b = window2(); assert.strictEqual(a.S.goal, 5); assert.ok(!(K in mem)); b.S.goal = 6; b.st.save(b.S); assert.strictEqual(a.st.take(a.S), true); assert.strictEqual(a.S.goal, 6);
  mem[K] = '{kaputt'; const c = window2(); assert.strictEqual(c.S.goal, 5); assert.strictEqual(c.st.take(c.S), false); c.S.goal = 2; c.st.save(c.S); assert.strictEqual(on().goal, 2); mem[K] = '[1]'; assert.strictEqual(window2().S.goal, 5);
});
ok('ein Feld, das es nicht mehr gibt, verschwindet auch hier', () => {
  put({ dia: 1, day: 1, note: 'x' }); const a = window2(), b = window2(); delete b.S.note; b.st.save(b.S); assert.strictEqual(a.st.take(a.S), true); assert.ok(!('note' in a.S));
});
ok('was woanders gleich geblieben ist, bleibt hier dasselbe Objekt: Eine Zeile, die gerade offen ist, verliert keine Änderung', () => {
  const s = (o) => ({ dia: 100, day: 1, goal: 5, list: [{ n: 'a', on: true }], ...o }); put(s()); const a = window2(), b = window2(), zeile = a.S.list[0]; b.S.list[0].on = false; b.st.save(b.S); b.S.list[0].on = true; b.S.goal = 6; b.st.save(b.S);
  assert.strictEqual(a.st.take(a.S), true); assert.strictEqual(a.S.goal, 6); assert.strictEqual(a.S.list[0], zeile); zeile.on = false; a.st.save(a.S); assert.strictEqual(on().list[0].on, false);
  put(s({ list: [{ n: 'a', on: false }] })); const c = window2(), z = c.S.list[0]; c.st.auto(c.S, () => { z.on = true; }); put(s()); assert.strictEqual(c.st.take(c.S), false, 'hier steht schon dasselbe'); assert.strictEqual(c.S.list[0], z); z.on = false; c.st.save(c.S); assert.strictEqual(on().list[0].on, false);
});
ok('Login vom anderen Server, beide Fenster stellen von selbst um, dann schaltet jemand in einem zurück: Das gilt auch im anderen', () => {
  put({ dia: 100, day: 1, reg: 'gl' }); const a = window2(), b = window2(), login = x => x.st.auto(x.S, () => Object.assign(x.S, { dia: 900, t: 7, reg: 'jp' })); login(a); login(b);
  a.S.reg = 'gl'; a.st.save(a.S); assert.strictEqual(b.st.take(b.S), true); assert.deepStrictEqual(b.S, { dia: 900, day: 1, reg: 'gl', t: 7 }); writes = 0; b.st.save(b.S); assert.strictEqual(writes, 0);
});
ok('hat das andere Fenster den Login noch nicht gesehen, ist er hier wieder neu; was hier jemand geändert hat, bleibt', () => {
  put({ dia: 100, day: 1, reg: 'gl', goal: 5 }); const a = window2(), b = window2(); b.st.auto(b.S, () => Object.assign(b.S, { dia: 900, t: 7, reg: 'jp' })); b.S.list = [3]; a.S.goal = 9; a.st.save(a.S);
  assert.strictEqual(b.st.take(b.S), true); assert.deepStrictEqual(b.S, { dia: 100, day: 1, reg: 'gl', goal: 9, list: [3] }); b.st.save(b.S); assert.deepStrictEqual(on().list, [3]);
});
ok('mit alles sichert save auch, was sich von selbst ergab', () => {
  put({ dia: 100, day: 1 }); const a = window2(); writes = 0; a.st.auto(a.S, () => { a.S.pity = 55; }); a.st.save(a.S); assert.strictEqual(writes, 0); a.st.save(a.S, true); assert.deepStrictEqual(on(), { dia: 100, day: 1, pity: 55 });
});
console.log(`\nStand der Rechner: ${n} Prüfungen grün`);
