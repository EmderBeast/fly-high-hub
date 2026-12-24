#!/usr/bin/env node
/* Zahlen der großen Karte auf der Startseite (wiki/lib/start-daten.js, gebaut von tools/me/start.cjs; 24.12.2026)
   node tools/me/start-daten-test.cjs   (ohne Browser, unter 5 s)
   Geprüft wird, frisch gebaut in einen leeren Ordner:
   - bestes Team und Wert sind die der CC-Seite und der Peak-Meta, nur mit Karten, die es in Global gibt, und kein Spieler steht doppelt drin
   - „Ohne …“: die Karte gehört zum besten Team, und ohne sie sind es weniger Punkte
   - der Test-Stand ist der aus teams/tested.json
   - „Dein Team“ (team() in wiki/lib/start.js): wer alle Karten des besten Teams hat, sieht genau dessen Wert und keinen nächsten Schritt; fehlt eine davon, ist sie der
     nächste Schritt und führt genau dorthin; fehlen mehr, bleibt es bei der Rechnung von „Für dich“, und die gibt nie mehr als das beste Team
   - die Reihenfolge der Schulen und ihre Specialty sind die der CC-Seite
   - Startseite und me/data.js im Repo gehören zusammen (Kennung), und die Datei bleibt klein */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), rd = (p, w = ROOT) => fs.readFileSync(path.join(w, p), 'utf8');
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t); };
const lies = (p, w) => { const x = {}; x.window = x; vm.runInNewContext(rd(p, w), x); return x; };

const ziel = fs.mkdtempSync(path.join(os.tmpdir(), 'start-daten-'));
require('child_process').execFileSync(process.execPath, [path.join(ROOT, 'tools/me/build.cjs'), ziel], { stdio: 'pipe' });
const D = lies('me/data.js', ziel).HFHME, Z = lies('wiki/lib/start-daten.js', ziel).HFH_START; fs.rmSync(ziel, { recursive: true });
const L = require('./lib.cjs'), C = L.cc(require('../cc-seite.cjs')(rd)), SAVE = require(path.join(ROOT, 'me/sparen.js')), T = JSON.parse(rd('teams/tested.json'));
const heute = new Date(), da = new Map(D.rel.chars.map(x => [x[0], x[1]])), global = id => !da.has(id) || !!da.get(id) && da.get(id) <= heute.toISOString();
const figur = id => (D.cards[id] || [String(id)])[0].split(' ')[0], name = id => (D.cards[id] || [id])[0], nr = Object.keys(D.cards).map(Number).filter(id => /^[NR]$/.test(D.cards[id][1]));
// wiki/lib/start.js ohne Browser: gebraucht wird nur HFHStart.team
const START = (() => { const x = { document: { addEventListener() {} }, addEventListener() {}, localStorage: { getItem: () => null, setItem() {} } }; x.window = x; vm.runInNewContext(rd('wiki/lib/start.js'), x); return x.HFHStart; })();
const meins = ids => { const O = new Set([...ids, ...nr].filter(Boolean)), P = SAVE.overview(D, 'gl', O, heute); return { P, e: START.team(D, Z, P, O) }; };
const WER = { r: 'Receive', p: 'Power', q: 'Quick', b: 'Block', atk: 'Angriff', def: 'Abwehr' };
const team = (k, x) => { ok(x.t.length === 7 && x.t.every(global) && new Set(x.t.map(figur)).size === 7, `${WER[k]}: sieben verschiedene Spieler, alle in Global (${x.t.map(name).join(', ')})`);
  ok(x.ok && x.ok[0] > 0 && x.ok[0] <= x.ok[1], `${WER[k]}: Test-Stand ${x.ok && x.ok.join(' von ')}`); };

// ---------------------------------------------------------------- Club Contest
for (const b of ['r', 'p', 'q', 'b']) {
  const x = Z.cc[b], best = C.bestAvg.tabs['b_g_' + b], B = D.cc.best['b_g_' + b]; team(b, x);
  ok(Math.abs(x.v - best.perfect / 1e6) <= .05 && x.t.join() === [...B.s, B.li].join(), `${WER[b]}: ${x.v} Mio und Aufstellung wie auf der CC-Seite`);
  if (x.o) ok([...B.s, B.li, ...B.bench].includes(x.o[0]) && x.o[2] > 0 && x.o[2] < x.v && x.o[1] === name(x.o[0]), `${WER[b]}: ohne ${x.o[1]} sind es ${x.o[2]} Mio`);
  // 100 % der Tierliste sind höchstens das beste Team. Wer es hat, sieht seinen Wert, auch wenn die Tierliste es noch nicht kennt
  ok(x.m * 100 <= x.v * 1.01 && x.m * 100 >= x.v * .7, `${WER[b]}: 100 % der Tierliste sind ${(x.m * 100).toFixed(0)} Mio, das beste Team schafft ${x.v}`);
  const alle = [...new Set([...B.s, B.li, ...B.bench])].filter(Boolean), hab = meins(alle).e[b];
  ok(hab.v === x.v && !hab.w.length && hab.x === null, `${WER[b]}: mit allen Karten des besten Teams steht bei „Dein Team“ ${hab.v} Mio, ohne nächsten Schritt`);
  const soll = alle.filter(id => !nr.includes(id)), falsch = soll.filter(id => { const e = meins(alle.filter(y => y !== id)).e[b]; return e.w.join() !== String(id) || e.x !== x.v || e.n[0] !== name(id) || e.v != null && e.v > x.v; });
  ok(!falsch.length, `${WER[b]}: fehlt eine der ${soll.length} Karten, ist sie der nächste Schritt und bringt ${x.v} Mio${falsch.length ? ' (falsch bei ' + falsch.map(name) + ')' : ''}`);
  const { P, e } = meins(Object.keys(D.cards).map(Number).filter(id => global(id) && !soll.slice(-4).includes(id))), l = P.cc.best, w = l && l.per[b] * x.m, y = e[b];   // alle Global-Karten ohne vier von der Bank
  ok((l ? Math.abs(y.v - w) < 1e-9 && w < x.v : y.v === null) && y.w.length < 4 && !(y.x > x.v), `${WER[b]}: fehlen vier davon, gilt die Rechnung von „Für dich“ (${l ? w.toFixed(0) + ' Mio' : 'kein Team komplett'}, nächster Schritt ${y.n.join(' + ') || 'keiner'}${y.x ? ' auf ' + y.x.toFixed(0) : ''})`);
}
// ---------------------------------------------------------------- Peak
for (const k of ['atk', 'def']) {
  const x = Z.pk[k], G = D.peak[k].filter(t => t.g === 1), B = G.reduce((a, t) => (t.sc > a.sc ? t : a)); team(k, x);
  ok(x.v === B.sc && x.t.join() === [...B.s, B.li].join() && x.v > 50 && x.v <= 100, `${WER[k]}: ${x.v} % ist das beste Global-Team der Peak-Meta`);
  if (x.o) ok([...B.s, ...B.e, B.li].includes(x.o[0]) && x.o[2] < x.v && x.o[1] === name(x.o[0]), `${WER[k]}: ohne ${x.o[1]} sind es ${x.o[2]} %`);
  const P = SAVE.overview(D, 'gl', new Set([...B.s, ...B.e, B.li, ...B.bench, ...nr].filter(Boolean)), heute); ok(P[k].best && P[k].best.sc === x.v, `${WER[k]}: wer diese Karten hat, sieht bei „Dein Team“ dieselben ${P[k].best && P[k].best.sc} %`);
}
// ---------------------------------------------------------------- Drumherum
const tested = JSON.stringify(T); for (const b of ['r', 'p', 'q', 'b']) ok(tested.includes(`b_g_${b}`), `Test-Stand kennt b_g_${b}`);
const week = JSON.parse(/const CC_WEEK = (\[\[[\s\S]*?\]\]);/.exec(rd('cc/index.html'))[1].replace(/'/g, '"')), order = JSON.parse(/CC_ORDER = (\[[^\]]+\])/.exec(rd('wiki/lib/wiki.js'))[1]);
ok(Z.opp.length === 8 && order.every((s, i) => week[i][0] === s && week[i][1][0] === Z.opp[i]), `acht Schulen in derselben Reihenfolge wie auf der CC-Seite (${Z.opp})`);
ok(Array.isArray(Z.given) && Z.given.includes('KORAI') && Z.given.join() === C.given.join(), `beim Vornamen heißen dieselben Spieler wie im CC-Simulator (${Z.given.join(', ')})`);
const { made, ...rest } = lies('me/data.js').HFHME, hier = lies('wiki/lib/start-daten.js').HFH_START;
ok(hier.sig === crypto.createHash('sha1').update(JSON.stringify(rest)).digest('hex').slice(0, 8), 'wiki/lib/start-daten.js und me/data.js gehören zusammen (sonst: node tools/me/build.cjs)');
ok(rd('wiki/lib/start-daten.js').length < 2500, `die Datei bleibt klein (${rd('wiki/lib/start-daten.js').length} Zeichen)`);
console.log(bad ? `\n${bad} Fehler` : '\nAlles ok'); process.exit(bad ? 1 : 0);
