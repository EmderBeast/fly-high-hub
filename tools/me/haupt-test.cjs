#!/usr/bin/env node
/* Hauptangreifer der Bestteams in „Für dich“ und „Worauf sparen?“ (01.01.2027)
   node tools/me/haupt-test.cjs   (ohne Browser, rund 10 s)
   Die neuen Japan-Teams gegen Receive und Power haben keinen festen Angreifer, das Spiel wählt. Gegen Power stand deshalb „null“ da, gegen Receive Daichi Sawamura, der dort nur
   eröffnet und keine Punkte macht. Geprüft wird für alle acht: Es steht jemand da, und er macht im Simulator die meisten Punkte.
   Dazu: Fehlt dort der Eröffner, eröffnet sein Ersatz, auf der Seite (me/sparen.js) genauso wie in der Messung (tausch in grundteams.cjs). */
'use strict';
const R = require('../reso/lib.cjs'), fs = require('fs'), path = require('path'), vm = require('vm'), C = R.loadCC(), { HFH, D } = C, G = require('./grundteams.cjs');
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t); }, name = id => id ? (D.charById[id] || {}).name || String(id) : String(id);
const TM = JSON.parse(fs.readFileSync(G.ZIEL, 'utf8')).cc, x = {}; x.window = x; vm.runInNewContext(fs.readFileSync(path.join(R.ROOT, 'me/data.js'), 'utf8'), x);
const heute = G.alleTeams().filter(g => g.art === 'heute'); ok(heute.length === 8, `acht Bestteams (${heute.length})`);
for (const g of heute) {
  const P = {}; for (let i = 0; i < 30; i++) for (const p of new HFH.Sim(D, R.clone(g.t), Object.assign(HFH.defaultCC(), { oppSpecialty: g.o, region: g.reg }), 700001 + i * 7919, {}).run().per) P[p.id] = (P[p.id] || 0) + p.power;
  const l = Object.entries(P).sort((a, b) => b[1] - a[1]), summe = l.reduce((a, y) => a + y[1], 0), vorn = +l[0][0], t = TM.find(y => y.k === g.k) || {}, d = (x.HFHME.cc.teams || []).find(y => y.q === g.q) || {};
  ok(g.main === vorn && t.m === vorn && d.m === vorn, `${g.k}: ${name(vorn)} macht ${Math.round(100 * l[0][1] / summe)} % der Punkte (Rechnung ${name(g.main)}, teams.json ${name(t.m)}, me/data.js ${name(d.m)})`);
}
{ const S = require('../../me/sparen.js'), M = x.HFHME, g = heute.find(y => y.k === 'jp_receive'), auf = g.t.opening[0], ersatz = TM.find(y => y.k === g.k).al[auf][0], alle = Object.keys(M.cards).map(Number).filter(id => id !== auf);
  const t = G.tausch(g, auf, ersatz), P = S.overview(M, 'jp', new Set(alle), new Date()), r = ((P.cc || {}).best || {}).boss && P.cc.best.boss.r;
  ok(t.opening.join() === String(ersatz) && g.main !== auf, `jp_receive ohne ${name(auf)}: In der Messung eröffnet der Ersatz ${name(ersatz)}`);
  ok(!!r && r.main === g.main && r.tak.op.join() === t.opening.join() && r.tak.ct === t.coach.target, `jp_receive ohne ${name(auf)}: auf der Seite genauso (${r ? r.tak.op.map(name).join() : 'kein Team'}, Hauptangreifer ${r ? name(r.main) : '-'})`); }
console.log(bad ? `\n${bad} Fehler` : '\nAlles in Ordnung'); process.exit(bad ? 1 : 0);
