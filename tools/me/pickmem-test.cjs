#!/usr/bin/env node
/* "Welche Memory soll ich nehmen?" – Rechenkern me/pickmem.js (01.01.2027). node tools/me/pickmem-test.cjs   (ohne Browser, unter 1 s) */
'use strict';
const path = require('path'), ROOT = path.join(__dirname, '..', '..');
const K = require(path.join(ROOT, 'me/pickmem.js'));
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t); };

// Banner: laufend, kommend, vorbei (erfundene Daten, damit der Test nicht vom Kalender abhängt)
const M = { gl: [{ s: '2030-01-01T06:00', e: '2030-01-15T05:59', m: [1, 2], sel: 1 }, { s: '2030-02-01T06:00', e: '2030-02-15T05:59', m: [3], sel: 1 }, { s: '2030-01-01T06:00', e: '2030-03-01T05:59', m: [9] }] };
const b = t => K.banner(M, new Date(t + 'Z'));
ok(b('2030-01-05T00:00').live && b('2030-01-05T00:00').ids.join() === '1,2', 'laufendes Auswahl-Banner, ohne die Einzel-Banner');
ok(!b('2030-01-20T00:00').live && b('2030-01-20T00:00').ids.join() === '3', 'dazwischen: das nächste');
ok(!b('2030-05-01T00:00').start && b('2030-05-01T00:00').ids.join() === '3', 'alle vorbei: der Pool des letzten, ohne Datum');

// Karte 10: ohne Memory 20 % unter der besten. Memory 1 ist die beste, Memory 2 liegt 10 darunter, Memory 3 bringt fast nichts
const o = { t5: [[1, 0, 0], [2, -10, 0.2], [3, -19.7, 0.1]], t1: [[1, 0, 0], [2, -5, 0.2]], n5: [-20, 0.3], n1: [-12, 0.3] };
const g = (mid, hab) => K.auf(o, mid, hab, 'cc');
ok(g(1, {}).eins === 12 && g(1, {}).voll === 20, 'neu: eine Kopie zählt bei Tier 1, voll bei Tier 5');
ok(g(1, { 2: 5 }).voll === 10 && g(1, { 2: 5 }).eins === 2, 'nur der Gewinn über das, was man schon hat');
ok(g(1, { 1: 5 }).voll === 0 && g(2, { 1: 5 }).voll === 0, 'schon voll oder schon Besseres: nichts');
ok(g(1, { 1: 1 }).voll === 8 && Math.abs(g(1, { 1: 1 }).eins - 2) < 1e-9, 'mit Tier 1: eine Kopie hebt um eine Stufe, voll ist der Rest bis Tier 5');
ok(g(3, {}).voll === 0 && g(99, {}).voll === 0, 'unter der Schwelle oder nicht gemessen: 0, keine erfundene Zahl');

const P = { c: { 10: o, 11: { t5: [[2, 0, 0]], t1: [[2, 0, 0]], n5: [-4, 0.1], n1: [-3, 0.1] } }, p: {} };
const R = K.rate(P, { pool: [2, 1, 3], karten: [10, 11], hab: {} });
ok(R.cc.liste[0].mid === 1 && R.cc.liste[0].auf === 10 && R.cc.liste[1].mid === 2 && R.cc.liste[1].auf === 10, 'sortiert, je Memory die Karte, auf der sie am meisten bringt');
ok(R.cc.liste[1].mehr[0].id === 11, 'die nächste Karte steht dahinter');
ok(!R.pk.liste[0].s && !R.pk.eins, 'Peak ohne Messwerte: nichts');

const D = { cards: { 1: ['A', 'SP', 'WS'], 2: ['B', 'SP', 'MB'], 3: ['C', 'SSR', 'MB'], 4: ['D', 'SSR', 'WS'] }, cc: { gl: [[1], [2], [3], [4]] } };
ok(K.karten(D, new Set(), true).join() === '1,2', 'ohne Konto: alle SP und UR');
ok(K.karten(D, new Set([1]), false).join() === '1,3', 'mit Konto: eigene, auf Positionen ohne SP die SSR');

// Echte Daten: jede Memory des Banners hat einen Namen, und die allgemeine Antwort ist nicht leer
global.window = {}; require(path.join(ROOT, 'pot/mem-data.js')); require(path.join(ROOT, 'me/data.js'));
const E = require(path.join(ROOT, 'wiki/lib/membanner.js')), pool = E.gl.filter(x => x.sel).pop().m, X = window.POT_MEM;
ok(pool.every(m => X.m[m]), `jede der ${pool.length} Memorys des letzten Auswahl-Banners ist gemessen`);
const echt = K.rate(X, { pool, karten: K.karten(window.HFHME, new Set(), true), hab: {} });
ok(echt.cc.liste[0].s > K.MIN.cc, 'echte Daten: die beste Memory im Club Contest bringt etwas');
process.exit(bad ? 1 : 0);
