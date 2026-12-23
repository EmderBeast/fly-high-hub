// Prüft tools/app/today.cjs und die gebaute Datei app/today.json, aus der die Android-App ihre Banner, endenden Events und Geschenkcodes nimmt.
//   node tools/app/today-test.cjs
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const T = require('./today.cjs');
const n = (de, en) => ({ de, en, ja: 'x' });
const rel = { made: '2026-11-26', chars: [{ id: 1, n: n('MORISUKE YAKU (Feuerwerksfestival)', 'MORISUKE YAKU (Fireworks Festival)') }, { id: 2, n: n('KENMA KOZUME', 'KENMA KOZUME') },
  { id: 3, n: n('TAKANOBU AONE (Nach der Schule)', 'TAKANOBU AONE (After-School)') }, { id: 4, n: { ja: '西谷夕（放課後）' } }],
  gl: [{ id: 9, t: 13, name: n('Nacht', 'Night'), s: '2026-12-23T06:00', e: '2027-01-06T05:59', c: [1] }, { id: 8, t: 9, name: { en: 'Only English' }, s: '2026-12-01', e: '2026-12-15', c: [2] },
    { id: 7, t: 16, name: n('Auswahl', 'Select'), s: '2026-12-23T06:00', e: '2027-01-20T05:59', c: [1, 2, 1, 2] }, { id: 6, t: 13, name: n('Alt', 'Old'), s: '2026-01-01T06:00', e: '2026-01-15T05:59', c: [1] },
    { id: 5, t: 13, name: { ja: 'nur Japan' }, s: '2026-12-23T06:00', e: '2027-01-06T05:59', c: [1] }, { id: 4, t: 13, name: n('Rückwärts', 'Backwards'), s: '2027-01-06T06:00', e: '2026-12-23T05:59', c: [] },
    { id: 3, t: 13, name: n('Urlaub', 'Vacation'), s: '2027-02-01T06:00', e: '2027-02-15T05:59', c: [4] }, { id: 2, t: 9, name: n('Unbekannt', 'Unknown'), s: '2027-02-01T06:00', e: '2027-02-16T05:59', c: [1, 99] },
    { id: 1, t: 16, name: n('Vier', 'Four'), s: '2027-02-01T06:00', e: '2027-02-17T05:59', c: [1, 2, 3, 99] }] };
const cards = [{ id: 1, n: { en: 'MORISUKE YAKU (Wiki)' } }, { id: 4, n: { en: 'YU NISHINOYA (After-School)', de: 'YU NISHINOYA (Nach der Schule)' } }];
const ev = { made: '2026-11-29', gl: [{ k: 'common', n: n('Tages-Dreh', 'Daily Spin'), s: '2024-11-07T10:00', e: '2099-05-27T23:59' }, { k: 'common', n: n('Geschenke tauschen', 'Exchange Gifts'), s: '2026-12-23T06:00', e: '2027-01-06T05:59' },
  { k: 'luck', n: n('MORISUKE YAKU (Feuerwerksfestival)', 'MORISUKE YAKU (Fireworks Festival)'), s: '2026-12-23T06:00', e: '2026-12-28T05:59' }, { k: 'pre', n: n('Paket', 'Pack'), s: '2026-12-20T06:00', e: '2026-12-30T05:59' },
  { k: 'expire', n: null, s: '2027-01-20T05:59', e: '2027-01-20T05:59' }, { k: 'mem', n: n('Schub', 'Boost'), s: '2026-12-23T06:00', e: '2026-12-23T06:00' }] };
const codes = { date: '2026-12-16', new: [['ABC123', 'mem', 5, '2026-12-15'], ['NOREWARD', null, 0, '']], old: [['ZZZ', 'sp', 2, '2026-01-01']] };
const d = T.build({ rel, ev, codes, cards });
assert.deepStrictEqual(d.banners, [
  { id: 8, t: 9, n: { de: 'Only English', en: 'Only English' }, who: { de: 'Kenma Kozume', en: 'Kenma Kozume' }, s: '2026-12-01_06:00:00', e: '2026-12-15_06:00:00' },
  { id: 9, t: 13, n: { de: 'Nacht', en: 'Night' }, who: { de: 'Morisuke Yaku (Feuerwerksfestival)', en: 'Morisuke Yaku (Fireworks Festival)' }, s: '2026-12-23_06:00:00', e: '2027-01-06_05:59:59', ticket: 318, copy: 200 },
  { id: 7, t: 16, n: { de: 'Auswahl', en: 'Select' }, s: '2026-12-23_06:00:00', e: '2027-01-20_05:59:59', ticket: 318, copy: 200 },
  { id: 3, t: 13, n: { de: 'Urlaub', en: 'Vacation' }, who: { de: 'Yu Nishinoya (Nach der Schule)', en: 'Yu Nishinoya (After-School)' }, s: '2027-02-01_06:00:00', e: '2027-02-15_05:59:59', ticket: 318, copy: 200 },
  { id: 2, t: 9, n: { de: 'Unbekannt', en: 'Unknown' }, s: '2027-02-01_06:00:00', e: '2027-02-16_05:59:59' },
  { id: 1, t: 16, n: { de: 'Vier', en: 'Four' }, s: '2027-02-01_06:00:00', e: '2027-02-17_05:59:59', ticket: 318, copy: 200 }],
'Banner: vergangene, japanische und verdrehte fehlen, UR ohne Kopie-Ziel, ein Auswahl-Banner ohne Kartennamen, eine Karte ohne Namen im Plan heißt wie auf ihrer Seite, lieber keine Namen als nur ein Teil');
assert.deepStrictEqual(d.events.map((e) => [e.k, e.n.de, e.e]), [['luck', 'Lucky Gacha: Morisuke Yaku (Feuerwerksfestival)', '2026-12-28_05:59:59'], ['common', 'Geschenke tauschen', '2027-01-06_05:59:59']], 'Events: ohne Dauerläufer, Pakete und Termine ohne Dauer');
assert.deepStrictEqual(d.codes, [['ABC123', 'mem', 5, '2026-12-15']], 'Codes: nur die aktuellen mit bekannter Belohnung');
assert.strictEqual(d.made, '2026-12-16');
assert.deepStrictEqual(JSON.parse(T.text(d)), d);

// mit den echten Quellen: jeder Eintrag hat Namen in beiden Sprachen und Zeiten im Format der Spieltabellen, SP-Banner ihr Ziel
const real = T.build(T.sources()), time = /^\d{4}-\d\d-\d\d_\d\d:\d\d:\d\d$/, name = (x) => x && typeof x.de === 'string' && x.de && typeof x.en === 'string' && x.en;
for (const x of [...real.banners, ...real.events]) assert(name(x.n) && time.test(x.s) && time.test(x.e) && x.s < x.e, JSON.stringify(x));
const src = T.sources(), who = T.names(src), sp = src.rel.gl.filter((b) => b.t === 13);
assert.deepStrictEqual(sp.flatMap((b) => b.c).filter((id) => !who[id]), [], 'jede Karte, die in Global je ein SP-Banner hatte, hat einen Namen');
assert(real.banners.length > 3 && real.banners.every((b) => Number.isInteger(b.id) && (![13, 16].includes(b.t) || (b.copy === 200 && b.ticket === 318))));
assert.strictEqual(new Set(real.banners.map((b) => b.id)).size, real.banners.length);
assert(real.codes.every((c) => /^[A-Za-z0-9]{4,20}$/.test(c[0])));
// die Datei im Repo: gleiches Format und klein (die App liest höchstens 100 KB). Neu gebaut wird sie nach dem Merge, darum hier kein Vergleich mit den Quellen
const kept = fs.readFileSync(path.resolve(__dirname, '../../app/today.json'), 'utf8'), k = JSON.parse(kept);
assert(k.v === 1 && Array.isArray(k.banners) && Array.isArray(k.events) && Array.isArray(k.codes) && kept.length < 60000);
assert(/node tools\/app\/today\.cjs/.test(fs.readFileSync(path.resolve(__dirname, '../../.github/workflows/discord.yml'), 'utf8')), 'der Workflow baut die Datei neu');
console.log('ok app/today.json');
