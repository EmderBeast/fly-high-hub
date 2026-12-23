#!/usr/bin/env node
/* "Worauf sparen?": Karten, die es in Global noch nicht gibt (23.12.2026). node tools/me/jp-skala-test.cjs   (ohne Browser, unter 5 s)
   Anlass: Solche Karten werden mit den Bestteams aus Japan gemessen. Zwei Fehler steckten darin:
   - Der Gewinn zählte vom besten JP-Team aus, das man heute stellen kann. Hat man keins, war das 0: Kita (Fancy Fair) + Ojiro (Winter
     Sports) brachten "+60 %", obwohl das Konto schon ein Team mit 82 % hatte.
   - 100 % ist in der JP-Liste das stärkste Team in Japan, und das macht etwa 1,65-mal so viele Punkte wie das stärkste in Global.
   Geprüft wird:
   - der Umrechnungswert in me/data.js gehört zu den Punkten der Bestteams im CC-Simulator
   - kleinstes Beispiel: eigenes Team 80 %, JP-Team mit der neuen Karte 60 %
   - mit Bestteams als Konto verspricht kein Plan mehr, als das beste Team mit diesen Karten schafft
   - eine Datendatei ohne den Umrechnungswert rät eher zu wenig als zu viel */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t); };
const w = {}; w.window = w; vm.runInNewContext(rd('me/data.js'), w);
const D = w.HFHME, S = require(path.join(ROOT, 'me', 'sparen.js')), NOW = new Date('2026-12-23T12:00:00Z');
const f1 = v => v.toFixed(1);

// ---------------------------------------------------------------- 1. Umrechnung
const L = require('./lib.cjs'), avg = L.cc(rd('cc/index.html')).bestAvg.tabs, top = D.cc.jpTop || {};
ok(['r', 'p', 'q', 'b'].every(o => Math.abs(top[o] - avg['b_jp_' + o].avg / avg['b_g_' + o].avg) < 0.001), `Punkte JP : Global je Gegner ${JSON.stringify(top)}`);

// ---------------------------------------------------------------- 2. Kleinstes Beispiel: 1 = Karte, die es in Global noch nicht gibt
const OWN = [11, 12, 13, 14, 15, 16], P4 = v => ({ r: v, p: v, q: v, b: v });
const klein = jpTop => ({ cards: Object.fromEntries([1, ...OWN].map(id => [id, ['K' + id, 'SP', 'WS', '', '']])), peak: { atk: [], def: [] }, swap: null,
  cc: { gl: [[11, 'S', 80, 0, 'power', OWN, OWN, null, 11, P4(80)]], jp: [[1, 'S', 60, 0, 'power', [1, 12, 13, 14, 15, 16], [], null, 1, P4(60)]], ...(jpTop ? { jpTop } : {}) },
  rel: { gl: [['2026-12-24T07:00', '2027-01-07T06:59', 'SP', {}, [1]]], jp: [], est: [], chars: [] } });
const konto = O => ({ reg: 'gl', O: new Set(O), res: { diamonds: 90000, spTickets: 0, pity: 0 }, perDay: 0, now: NOW });
const rechne = jpTop => { const r = S.plan(klein(jpTop), konto(OWN)); return { r, gain: r.cands[0].cc, pick: r.cc.plan ? r.cc.plan.pick : null, v: r.cc.plan ? r.cc.plan.v : null }; };
{
  const a = rechne(P4(1.5)), b = rechne(P4(1.2)), c = rechne(null);
  ok(f1(a.gain) === '10.0' && a.pick.length === 1 && f1(a.v) === '90.0', `60 % in Japan sind hier 90 %: Gewinn ${f1(a.gain)}, danach ${f1(a.v)} %`);
  ok(b.gain === 0 && !b.pick.length, `60 % in Japan sind hier 72 %: kein Gewinn (${f1(b.gain)}), nichts ziehen`);
  ok(c.gain === 0 && !c.pick.length, 'ohne Umrechnungswert: kein Gewinn, statt "+60 %"');
  for (const l of ['de', 'en']) { const t = S.text(klein(P4(1.5)), a.r, l); ok(/90[.,]0/.test(t) && /80[.,]0/.test(t) && !/undefined|NaN/.test(t), `Kurztext ${l} nennt vorher und nachher`); }
}

// ---------------------------------------------------------------- 3. Bestteams als Konto, dazu die Karten, die zu einem JP-Team noch fehlen: Kein Plan verspricht mehr, als geht
{
  const mean = a => a.reduce((x, y) => x + y, 0) / a.length, inGl = x => mean(['r', 'p', 'q', 'b'].map(o => x[9][o] * top[o]));
  const best = has => Math.max(0, ...D.cc.gl.filter(x => x[1] !== 'L' && x[5].every(id => !id || has(id))).map(x => x[2]), ...D.cc.jp.filter(x => x[1] !== 'L' && x[5].every(id => !id || has(id))).map(inGl));
  const neu = new Set(S.upcoming(D, 'gl', NOW).map(c => c.id)), viel = [], wenig = []; let n = 0, mitJp = 0;
  const cards = x => [...x[5], ...x[6], x[7]].filter(Boolean);
  // jede Rechnung dauert etwa 0,1 s: darum jedes 9. Bestteam mit jedem 9. JP-Team, das eine kommende Karte braucht
  const G = D.cc.gl.filter(x => x[1] !== 'L').filter((x, i) => i % 9 === 0), JN = D.cc.jp.filter(x => x[1] !== 'L' && x[5].some(id => neu.has(id)));
  for (const [i, T] of G.entries()) for (const J of [null, ...JN.filter((x, k) => k % 9 === i % 9)]) {
    const O = new Set([...cards(T), ...(J ? cards(J).filter(id => !neu.has(id)) : [])]);
    const r = S.plan(D, konto(O)), pl = r.cc.plan; n++;
    if (!pl) continue;
    const kann = best(id => O.has(id) || pl.pick.includes(id)), ist = best(id => O.has(id));
    if (pl.v > kann + 0.11) viel.push(`${T[0]}+${J && J[0]}: ${f1(pl.v)} statt ${f1(kann)}`);
    if (pl.pick.length && pl.v - r.cc.baseV > kann - Math.max(ist, r.cc.baseV) + 0.11) wenig.push(`${T[0]}+${J && J[0]}`);
    if (pl.pick.some(id => r.cands.some(c => c.id === id && c.ccJp))) mitJp++;
  }
  ok(!viel.length, `${n} Konten, ${mitJp} Pläne mit Karten, die es hier noch nicht gibt: keiner verspricht zu viel${viel.length ? ' (' + viel.length + ': ' + viel.slice(0, 3).join('; ') + ')' : ''}`);
  ok(!wenig.length, `der genannte Gewinn zählt immer vom besten Team von heute${wenig.length ? ' (' + wenig.length + ': ' + wenig.slice(0, 3).join('; ') + ')' : ''}`);
}
console.log(bad ? `\n${bad} Fehler` : '\nAlles ok'); process.exit(bad ? 1 : 0);
