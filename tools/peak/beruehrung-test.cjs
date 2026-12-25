#!/usr/bin/env node
// Peak: Jede Annahme endet als Berührung mit einem Ergebnis (Kernregel perfectReal, Simulator 4.63.327; 25.12.2026).
// - Eine verlorene Annahme ist BAD und zählt für die Skills (Mitschnitte: Kenma (Term-End) S4 16 von 16, Kenma (Sakura) S1 69 von 69).
// - Die Annahme eines freien Balls zählt für Skills, die auf ein Ergebnis der eigenen Annahme warten (Lev (SSR) S1 17 von 17), aber nicht für
//   die, deren Tabellenzeile eine Annahme von Angriff oder Aufschlag verlangt (Kernregel freeNoCatch: Hinata (Sakura) S3 nach einer kritischen
//   Annahme 0 von 67, Nishinoya (After-School) R4 0 von 6). Mit der Regel aus zählt er auch für sie.
// - Hinata (Sakura) S3 zählt eine kritische Annahme auch dann, wenn sie verloren geht (Mitschnitte: 45 von 98, nach einer PERFECT 102 von 284).
//   node tools/peak/beruehrung-test.cjs [--root <Hub-Ordner>]
'use strict';
const {HFH, D, M, T, ok, ende} = require('./seite.cjs')();
const card = id => ({id, lv: 80, skill: {S1: 3, S2: 3, S3: 3, S4: 5}, memory: null, pot: null});
const team = (st, li) => T({slots: Object.fromEntries(st.map((id, i) => [i + 1, card(id)])), libero: card(li), liberoFor: 'MB', bench: [], subs: [], setterSlot: 'auto', collLv: 5, collLvs: {}});
const A = team([5801, 5203, 1311, 5701, 5601, 5001], 5101), B = T(M.def[0]), P = HFH.PvP.prototype;
const spiele = von => {
  const n = {alle: 0, falsch: 0, fail: 0, failBad: 0, frei: 0, freiKennung: 0, lev: 0, levJa: 0, normal: 0, normalJa: 0, noya: 0, noyaJa: 0, crit: 0, critJa: 0, hart: 0, hartJa: 0};
  for (let i = 1; i <= 24; i++) {
    const m = new HFH.PvP(D, A, B, M.rules, von + i);
    for (const side of [m.A, m.B]) { side.on('receiveEnd', e => { side.seen.push(e); }); side.on('touchEnd', a => { if (a.type === 'receive') side.ends.push(a); }); side.seen = []; side.ends = []; }
    const wrap = name => { m[name] = function (side, ...x) {
      const [lev, noya, hinata] = [1311, 5101, 5001].map(id => side.byId[id]);
      side.seen = []; side.ends = []; if (side === m.A) { lev.st.lvTB = hinata.st.hsAw = false; side.noNextSpikeCd = 0; }
      const r = P[name].call(this, side, ...x); if (!r.a) return r;
      const e = side.seen[0], z = side.ends[0]; n.alle++; if (side.seen.length !== 1 || side.ends.length !== 1 || e.a !== r.a || z !== r.a || e.quality !== z.quality) n.falsch++;
      if (name === 'receive' && r.res === 'fail') { n.fail++; if (z && z.quality === 'BAD') n.failBad++; }
      if (name === 'receive' && side === m.A && r.a.crit) { n.hart++; if (hinata.st.hsAw) n.hartJa++; }
      if (name === 'freeRecv') {
        n.frei++; if (e && e.free === true) n.freiKennung++;
        if (side === m.A && lev.onCourt) { if (z.quality === 'PERFECT') { n.lev++; if (lev.st.lvTB) n.levJa++; } else { n.normal++; if (lev.st.lvTB) n.normalJa++; } }
        if (side === m.A && r.a.actor === noya) { n.noya++; if (side.noNextSpikeCd) n.noyaJa++; }
        if (side === m.A && r.a.crit) { n.crit++; if (hinata.st.hsAw) n.critJa++; }
      }
      return r; }; };
    wrap('receive'); wrap('freeRecv'); m.run();
  }
  return n;
};
const n = spiele(4000);
ok(n.alle > 200 && n.falsch === 0, `${n.alle} Annahmen: jede endet einmal, mit einem Ergebnis`);
ok(n.fail > 20 && n.failBad === n.fail, `${n.failBad} von ${n.fail} verlorenen Annahmen enden BAD`);
ok(n.lev > 3 && n.levJa === n.lev && n.normal > 3 && n.normalJa === 0, `Lev (SSR) S1: ${n.levJa} von ${n.lev} PERFECT-Annahmen freier Bälle zählen, ${n.normalJa} von ${n.normal} NORMAL`);
ok(n.frei > 20 && n.freiKennung === n.frei, `Regel freeNoCatch: ${n.freiKennung} von ${n.frei} freien Bällen sind keine Annahme von Angriff oder Aufschlag`);
ok(n.noya > 3 && n.noyaJa === 0, `  Nishinoya (After-School) R4: ${n.noyaJa} seiner ${n.noya} freien Bälle zählen`);
ok(n.crit > 3 && n.critJa === 0 && n.hart > 20 && n.hartJa === n.hart, `  Hinata (Sakura) S3: ${n.critJa} von ${n.crit} kritischen freien Bällen zählen, aber ${n.hartJa} von ${n.hart} kritischen Annahmen von Angriff und Aufschlag`);
// Eine garantierte PERFECT-Annahme (Yamamoto (Sakura) S2, Nakashima S2) geht nie verloren und verbraucht keine Rettung eines Mitspielers.
// Beleg: Der Buff macht in der Spieltabelle aus jedem Ergebnis 5, und in den Mitschnitten endeten 45 von 45 so (von allen Annahmen gingen 1.615 von 9.399 verloren)
const g = {sicher: 0, perfekt: 0, rettung: 0, andere: 0, verloren: 0}, S = team([5801, 5005, 1311, 5701, 5601, 2301], 5101);
for (let i = 1; i <= 24; i++) {
  const m = new HFH.PvP(D, B, S, M.rules, 7000 + i), side = m.B; let gerufen = 0; side.on('receiveBad', () => { gerufen++; });
  m.receive = function (s, ...x) { gerufen = 0; const r = P.receive.call(this, s, ...x); if (s !== side) return r;
    if (r.a.sicher) { g.sicher++; if (r.res === 'perfect' && r.a.quality === 'PERFECT') g.perfekt++; g.rettung += gerufen; } else { g.andere++; if (r.res === 'fail') g.verloren++; } return r; };
  side.on('action', a => { if (a.type === 'receive' && a.perfect) a.sicher = true; }); m.run();
}
ok(g.sicher > 20 && g.perfekt === g.sicher && g.rettung === 0 && g.verloren > 20, `Garantiert PERFECT: ${g.perfekt} von ${g.sicher} Annahmen enden so, ${g.rettung} verbrauchen eine Rettung (sonst gehen ${g.verloren} von ${g.andere} verloren)`);
HFH.PEAK_RULES_OFF.push('freeNoCatch');
const o = spiele(4000);
ok(o.frei > 20 && o.freiKennung === 0 && o.noya > 3 && o.noyaJa === o.noya && o.crit > 3 && o.critJa === o.crit, `Regel aus: Der freie Ball zählt auch für Nishinoya (${o.noyaJa} von ${o.noya}) und Hinata (${o.critJa} von ${o.crit})`);
ende();
