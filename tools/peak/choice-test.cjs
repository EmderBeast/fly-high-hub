#!/usr/bin/env node
/* „Choose Spiker“ und „Block führt an“ in den Match-Einstellungen (peak/peak-choice.js, 24.12.2026): Wer steht zur Wahl, was wird gespeichert, und spielt das
   Match danach?      node tools/peak/choice-test.cjs   (etwa 4 s) */
'use strict';
const path = require('path'), {ROOT, HFH, D, M, T, ok, ende} = require('./seite.cjs')(), clone = o => JSON.parse(JSON.stringify(o));
const make = require(path.join(ROOT, 'peak/peak-choice.js')); let LANG = 'de'; const ch = id => D.charById[id], short = id => ch(id).name.split(' ')[0];
const C = make({ch, short, esc: s => String(s).replace(/[&<>"]/g, m => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[m])), ROLE_COL: {S: '#1', WS: '#2', MB: '#3', OP: '#4', L: '#5', Li: '#5'}, lang: () => LANG});
const A = M.atk.filter(a => !a.hist && +a.team.attackRest).map(a => a.team), t0 = clone(A[A.length - 1]), start = Object.values(t0.slots).map(p => +p.id), later = (t0.subs || []).filter(s => s.in && s.out).map(s => +s.in);

// wer zur Wahl steht
ok(M.atk.filter(a => !a.hist).every(a => { const on = new Set([...Object.values(a.team.slots).map(p => +p.id), ...(a.team.subs || []).map(s => +s.in)]), s = C.spikers(a.team), l = C.leaders(a.team); return s.length && s.every(id => on.has(id) && !['S', 'L', 'Li'].includes(ch(id).pos)) && l.every(id => on.has(id) && !['L', 'Li'].includes(ch(id).pos)) && l.length >= s.length; }),
  'zur Wahl stehen nur Spieler, die im Match auf dem Feld sind: beim Angriff ohne Zuspieler, beide ohne Libero');
ok(later.length > 0 && later.filter(id => !['S', 'L', 'Li'].includes(ch(id).pos)).every(id => C.spikers(t0).includes(id)), 'auch wer erst eingewechselt wird, ist wählbar');

// was gespeichert wird
{ const t = clone(t0), id = C.spikers(t)[1]; t.opening = [{n: 1, id: start[0]}]; t.finisher = start[0]; C.setSpiker(t, id); ok(C.spiker(t) === id && t.attackRest === id && !t.opening.length && t.finisher === null, 'eine Wahl ersetzt auch einzeln geplante Angriffe aus alten Teams, die sonst vorgingen');
  C.setSpiker(t, null); t.blockLead = null; ok(C.spiker(t) === null && t.attackRest === null && C.count(t) === 0 && C.line(t) === '', 'zurück auf Auto: nichts gespeichert, keine Zeile unter dem Feld, keine Zahl am Zahnrad');
  t.blockLead = C.leaders(t)[0]; C.setSpiker(t, id); ok(C.count(t) === 2 && C.line(t).includes(short(id)) && C.line(t).includes(short(t.blockLead)), 'beides gesetzt: die Zeile unter dem Feld nennt beide Spieler');
  for (const k in t.slots) if (+t.slots[k].id === id) t.slots[k] = {id: 101}; t.subs = (t.subs || []).filter(s => +s.in !== id); ok(C.spiker(t) === null && C.count(t) === 1, 'ist der gewählte Spieler nicht mehr im Team, gilt wieder Auto'); }

// das Fenster in jeder Sprache
ok(['de', 'en', 'fr', 'es', 'pt'].every(l => { LANG = l; const h = C.html(t0), on = [...h.matchAll(/data-choice="(\w+)" data-id="(\d*)" aria-pressed="true"/g)].map(m => m[1] + m[2]).sort(); return !/\{0\}|undefined/.test(h + C.line(t0)) && on.join() === ['lead' + (C.leader(t0) || ''), 'spiker' + C.spiker(t0)].sort().join(); }), 'in jeder Sprache ist genau die gesetzte Wahl markiert'); LANG = 'de';
ok(Object.values(make.TX).every(l => l.length === 5 && l.every(s => s.trim()) && new Set(l).size > 3), 'alle Texte in fünf Sprachen');

// und im Match: Der gewählte Spieler schlägt viel öfter als auf Auto, eine gespeicherte Abwehr hält sich nicht daran
{ const share = (t, id, side) => { let me = 0, all = 0; for (const j of [0, 40]) for (let s = 0; s < 25; s++) { const X = T(t), r = side === 'A' ? new HFH.PvP(D, X, T(M.def[j]), M.rules, 1000 + s).run().A : new HFH.PvP(D, T(M.atk[75]), X, M.rules, 1000 + s).run().B; for (const p of r.per) { const n = p.acts && p.acts.spike ? p.acts.spike.n : 0; all += n; if (p.id === id) me += n; } } return me / all; };
  const t = clone(t0), id = C.spiker(t), on = share(t, id, 'A'); C.setSpiker(t, null); const off = share(t, id, 'A'); ok(on > off + 0.1, `${ch(id).name} schlägt mit fester Wahl ${Math.round(100 * on)} % der Bälle, auf Auto ${Math.round(100 * off)} %`);
  const d = clone(t0); d.subs = []; const x = share(d, id, 'B'); C.setSpiker(d, null); ok(x === share(d, id, 'B'), 'als gespeicherte Abwehr spielt dasselbe Team immer auf Auto'); }
ende();
