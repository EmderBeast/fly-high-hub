#!/usr/bin/env node
// Tests für "Im Spiel getestet?" je Team (hub/teamtested.js, tools/teams/tested.cjs): node tools/teams/tested-test.cjs
// Prüft die Zuordnung Team -> Test-Schlüssel an erfundenen Teams (Wechselkette, Libero aus, Resonanz-Stufen, Bank), den Stand je
// Schlüssel an einer erfundenen Liste, die Bonds der echten CC-Bestteams gegen den Rechenkern und die Ausgabe in beiden Sprachen.
'use strict';
const path = require('path'), assert = require('assert');
const ROOT = path.join(__dirname, '..', '..'), TT = require(path.join(ROOT, 'hub', 'teamtested.js')), GEN = require('./tested.cjs');
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok  ' + name); };

// ---------------------------------------------------------------- erfundene Daten
const sk = () => ({S1: {name: 'One'}, S2: {name: 'Two'}, S3: {name: 'Three'}, S4: {name: 'Ult'}, R2: {}, R4: {}});
const chars = [[1, 'WS'], [2, 'MB'], [3, 'S'], [4, 'OP'], [5, 'WS'], [6, 'MB'], [7, 'L'], [8, 'WS'], [9, 'MB'], [10, 'S'], [11, 'OP']].map(([id, pos]) => ({id, name: 'CARD ' + id, pos, rarity: 'SSR', skills: sk()}));
const D = {characters: chars, charById: new Map(chars.map(c => [c.id, c])), memories: [{id: 210001, name: 'Mem A'}], memById: new Map([[210001, {id: 210001, name: 'Mem A'}]]),
  bonds: [{id: 1001, name: 'Start pair', chars: [1, 2]}, {id: 1002, name: 'Late pair', chars: [3, 8]}, {id: 1003, name: 'Never together', chars: [2, 9]}, {id: 1004, name: 'With libero', chars: [1, 7]}, {id: 1005, name: 'Bench only', chars: [1, 11]}]};
const P = (id, lv, mem) => ({id, lv: 80, skill: lv || {S1: 3, S2: 3, S3: 3, S4: 5}, memory: mem ? {id: mem, lv: 5} : null});
const team = () => ({slots: {1: P(1, null, 210001), 2: P(2), 3: P(3, {S1: 1, S2: 1, S3: 1, S4: 3}), 4: P(4, {S1: 1, S2: 1, S3: 1, S4: 1}), 5: P(5), 6: P(6)}, libero: P(7), liberoFor: 'MB',
  bench: [P(8), P(9), P(10), P(11), null], subs: [{afterRally: 1, out: 5, in: 8}, {afterRally: 2, out: 2, in: 9}, {afterRally: 3, out: 8, in: 10}, {afterRally: 1, out: 99, in: 11}]});
const item = (k, t, base) => ({k, t, c: 1, nm: 'x', ti: 'y', r: 'SSR', pts: 10, src: 'tab', g: '', j: '', base});
const list = () => TT.index({need: 3, servers: [{id: 'gl', pool: 'gl', base: 'gl'}, {id: 'jp', pool: 'jp', base: 'jp'}], items: [
  item('c1:S1', 's', {gl: 5}), item('c1:S2', 's', {gl: 1}), item('c1:S3', 's', {gl: 84}), item('c1:S4', 's', {gl: 9}), item('c1:R2', 'r', {jp: 4}), item('c1:R4', 'r'),
  item('c2:S1', 's', {gl: 6}), item('c2:S1:out', 'u', {gl: 3}), item('c2:S2:out', 'u', {gl: 1}), item('c2:S3:lib', 'l'), item('c5:S1:out', 'u'), item('c8:S1:out', 'u'), item('c11:S1:bench', 'n', {gl: 2}), item('c11:R4:bench', 'n'),
  item('b1001', 'b', {gl: 4}), item('b1001:out', 'u'), item('b1001:lib', 'l'), item('b1002', 'b'), item('m210001', 'm', {gl: 7}), Object.assign(item('c6:S1', 's'), {g: '2999-01-01'})]});
const chk = {v: '2026-12-20', sim: '4.63.310', d: {'c1:S4': {en: 'sim differs', de: 'Sim weicht ab'}},
  gl: {k: {'c1:S1': ['m', 5, '2026-12-01', 2, 2, 2, 2], 'c1:S2': ['s', 1, '2026-12-01', 1, 3, 0, 0], 'c1:S3': ['s', 0, '', 0, 2, 0, 0], 'c1:S4': ['d', 9, '2026-12-02', 1, 1, 1, 1], 'b1001': ['v', 4, '2026-12-03', 1, 1, 0, 1], 'm210001': ['v', 7, '', 1, 1, 0, 0]}},
  jp: {k: {'c1:R2': ['m', 4, '2026-11-24', 1, 1, 1, 1]}}};
const ctx = (o) => Object.assign({D, HFH: {}, list: list(), chk, counts: {gl: null, jp: null}, srv: 'gl', mode: 'cc', day: '2026-12-24'}, o);
const keys = rep => rep.rows.map(r => r.k), row = (rep, k) => rep.rows.find(r => r.k === k);

ok('Feld, Wechselkette, Bank', () => {
  const q = TT.squad(team(), D, {});
  assert.deepStrictEqual(q.court, [1, 2, 3, 4, 5, 6, 8, 9, 10]);                       // 11 kommt nie (Wechsel für eine Karte, die nicht steht)
  assert.deepStrictEqual(q.span.get(8), [1, 3]); assert.deepStrictEqual(q.span.get(10), [3, Infinity]); assert.deepStrictEqual(q.span.get(2), [0, 2]);
  assert.strictEqual(q.subs.length, 3); assert.deepStrictEqual(q.libFor, [2, 6, 9]); assert.strictEqual(q.libOn, true);
});
ok('Resonanz aus den Skill-Stufen', () => {
  const rep = TT.report(team(), ctx()), k = keys(rep);
  assert(k.includes('c1:R2') && k.includes('c1:R4'));                                   // 14 Stufen
  assert(k.includes('c3:R2') && !k.includes('c3:R4'));                                  // 6 Stufen: R2 ja, R4 nein
  assert(!k.includes('c4:R2') && k.includes('c4:S4'));                                  // 4 Stufen: keine Resonanz-Teile
});
ok('Wechsel-, Libero- und Bank-Zeilen nur, wo das Team sie braucht und die Liste sie kennt', () => {
  const rep = TT.report(team(), ctx()), k = keys(rep);
  assert(k.includes('c2:S1:out') && k.includes('c2:S2:out'));                           // 2 wird ausgewechselt
  assert(k.includes('c5:S1:out') && k.includes('c8:S1:out'));                           // 8 kommt und geht wieder
  assert(k.includes('c2:S3:lib'));                                                      // 2 ist MB, der Libero kommt für MB
  assert(k.includes('c11:S1:bench') && k.includes('c11:R4:bench') && !k.includes('c11:S1'));   // 11 sitzt nur auf der Bank
  assert.strictEqual(row(rep, 'c2:S1:out').sub.after, 2); assert.strictEqual(row(rep, 'c8:S1').enter.for, 5);
  assert(!k.includes('m210001:out') && k.filter(x => x === 'm210001').length === 1);    // Memory nur für den, der sie trägt und spielt
});
ok('Bonds in CC: zusammen auf dem Feld, später, nie', () => {
  const rep = TT.report(team(), ctx()), k = keys(rep);
  assert(k.includes('b1001') && k.includes('b1001:out') && k.includes('b1001:lib'));    // Startpaar, 2 geht nach Ballwechsel 2
  assert.strictEqual(row(rep, 'b1001:out').sim, 'bond_rests'); assert.strictEqual(row(rep, 'b1001:out').sub.out, 2);
  assert(k.includes('b1002') && row(rep, 'b1002').from === 1 && k.includes('b1002:out'));   // 8 kommt nach 1 zu 3 und geht nach 3
  assert(!k.includes('b1003'));                                                         // 2 geht, wenn 9 kommt
  assert(k.includes('b1004') && !k.includes('b1004:out'));                              // Libero zählt mit
  assert(!k.includes('b1005'));                                                         // Partner nur auf der Bank
});
ok('Bonds in Peak: Start-Sieben, bleibt nach dem Wechsel', () => {
  const rep = TT.report(team(), ctx({mode: 'peak'})), k = keys(rep);
  assert(k.includes('b1001') && row(rep, 'b1001:out').sim === 'bond_stays');
  assert(!k.includes('b1002') && !k.includes('b1003') && k.includes('b1004'));
});
ok('Libero aus: er sitzt auf der Bank, kein Bond, keine Libero-Zeilen', () => {
  const t = team(); t.liberoFor = 'off'; const k = keys(TT.report(t, ctx()));
  assert(!k.includes('c7:S1') && !k.includes('b1004') && !k.includes('c2:S3:lib'));
  const t2 = team(); t2.liberoFor = 'L'; assert(!keys(TT.report(t2, ctx())).includes('c7:S1'));   // niemand spielt die Position
});
ok('Stand je Schlüssel', () => {
  const rep = TT.report(team(), ctx()), st = k => row(rep, k).st;
  assert.strictEqual(st('c1:S1'), 'ok'); assert.strictEqual(row(rep, 'c1:S1').cmp, 'same'); assert.strictEqual(row(rep, 'c1:S1').n, 5);
  assert.strictEqual(st('c1:S2'), 'seen'); assert.deepStrictEqual(row(rep, 'c1:S2').eff, [1, 3]);
  // nur ausgelöst oder nur eine Marke gesetzt ist kein Beleg (Bond 1241): gezählte Matches ohne gesehene Wirkung bleiben offen
  assert.strictEqual(st('c1:S3'), 'open'); assert.strictEqual(row(rep, 'c1:S3').trig, 84);
  assert.strictEqual(st('c2:S1'), 'open'); assert.strictEqual(row(rep, 'c2:S1').trig, 6);   // der Prüfer führt ihn gar nicht
  assert.strictEqual(st('c1:S4'), 'diff'); assert.strictEqual(row(rep, 'c1:S4').diff.de, 'Sim weicht ab');
  assert.strictEqual(st('c1:R2'), 'open'); assert.deepStrictEqual(row(rep, 'c1:R2').other, {srv: 'jp', st: 'ok', n: 4});   // nur auf dem anderen Server belegt
  assert.strictEqual(st('c2:S1:out'), 'ok'); assert.strictEqual(st('c2:S2:out'), 'seen'); assert.strictEqual(st('c5:S1:out'), 'open');   // Wechsel-Tests: Zählung
  assert.strictEqual(st('c11:S1:bench'), 'seen'); assert.strictEqual(st('b1001'), 'ok'); assert.strictEqual(row(rep, 'b1001').cmp, 'part');
  assert.strictEqual(st('c3:S1'), 'none');                                              // kein Test auf der Liste: nichts belegt
  assert.strictEqual(st('b1002:out'), 'none'); assert.strictEqual(row(rep, 'c6:S1').unreleased, true);
  const jp = TT.report(team(), ctx({srv: 'jp'})); assert.strictEqual(row(jp, 'c1:R2').st, 'ok'); assert.strictEqual(row(jp, 'c1:S1').other.srv, 'gl');
  const s = rep.sum; assert.strictEqual(s.ok + s.diff + s.seen + s.open + s.none, s.all); assert.strictEqual(s.all, rep.rows.length);
});
ok('Live-Zählung vom Dienst zählt zu base dazu', () => {
  const rep = TT.report(team(), ctx({counts: {gl: {'c2:S2:out': 2, 'c5:S1:out': 1}, jp: null}}));
  assert.strictEqual(row(rep, 'c2:S2:out').st, 'ok'); assert.strictEqual(row(rep, 'c5:S1:out').st, 'seen');
  // "wieder offen": der Dienst zieht ab, was der Prüfer nie belegt hat; das ist dann nicht "teilweise", sondern offen
  const re = TT.report(team(), ctx({counts: {gl: {'c2:S1:out': -1}, jp: null}}));
  assert.strictEqual(row(re, 'c2:S1:out').st, 'open'); assert.strictEqual(row(re, 'c2:S1:out').trig, 3);
});
ok('Verlust aus dem "Warum dieses Team" der CC-Seite', () => {
  const why = {rows: [{id: 1, sk: [['S3', 'Three', -12.34, 'text'], ['R2', '', -0.2, '']], mid: 210001, mv: -3}, {id: 2, sk: [['S1', 'One', -5, '']]}]};
  const rep = TT.report(team(), ctx({why}));
  assert.strictEqual(row(rep, 'c1:S3').loss, 12.3); assert.strictEqual(row(rep, 'm210001').loss, 3); assert.strictEqual(row(rep, 'c2:S1:out').loss, 5); assert.strictEqual(row(rep, 'b1001').loss, undefined);
});
ok('Ausgabe in beiden Sprachen, ohne Lücken', () => {
  const why = {rows: [{id: 1, sk: [['S3', 'Three', -12.3, 'text']]}]};
  for (const lang of ['en', 'de']) { const rep = TT.report(team(), ctx({why})), h = TT.headline(rep, lang) + TT.body(rep, {lang, v: chk.v, sim: chk.sim});
    assert(!/undefined|NaN|\[object/.test(h), lang + ': ' + (h.match(/.{40}(undefined|NaN|\[object).{40}/) || [''])[0]);
    assert(h.includes(lang === 'de' ? 'Nach einem Wechsel' : 'After a substitution') && h.includes('CARD 1')); }
});

// ---------------------------------------------------------------- echte Seiten
const C = GEN.loadCC(), L = TT.index(require(path.join(ROOT, 'client/tests/list.json')));
ok('Bonds der acht CC-Bestteams wie im Rechenkern', () => {
  let teams = 0;
  for (const [name, t] of Object.entries(C.best)) {
    const mine = new Set(TT.rows(t, {D: C.D, HFH: C.HFH, list: L, mode: 'cc'}).filter(r => r.kind === 'bond').map(r => r.bond));
    const sim = new Set(); for (const seed of [1000, 2000]) for (const b of new C.HFH.Sim(C.D, JSON.parse(JSON.stringify(t)), {}, seed, {}).run().bonds || []) sim.add(b.id);
    for (const b of sim) assert(mine.has(b), `${name}: Bond ${b} fehlt`);
    for (const b of mine) assert(sim.has(b), `${name}: Bond ${b} zu viel`);
    teams++;
  }
  assert(teams >= 8, 'weniger als 8 CC-Bestteams gefunden');
});
ok('Datei für Videos und Bot: jede Zeile hat Schlüssel und Stand', () => GEN.build().then(d => {
  assert(d.teams.filter(t => t.mode === 'cc').length >= 8 && d.teams.some(t => t.mode === 'peak' && t.region === 'gl') && d.teams.some(t => t.mode === 'peak' && t.region === 'jp'));
  for (const t of d.teams) { assert(t.rows.length > 20, t.id);
    for (const r of t.rows) { assert(/^(c\d+:(S[1-4]|R[24])(:(out|lib|bench))?|b\d+(:(out|lib))?|m\d{6})$/.test(r.k), t.id + ' ' + r.k); assert(['ok', 'diff', 'seen', 'open', 'none'].includes(r.st), r.k);
      if (/^c.*:(out|lib|bench)$/.test(r.k)) assert(L.by.has(r.k), r.k + ' steht nicht auf der Liste'); } }
}).catch(e => { console.error(e); process.exit(1); }));
console.log(n + ' Tests ok');
