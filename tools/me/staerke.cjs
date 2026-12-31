// „Wie gut ist diese Karte?“ auf den Spielerseiten des Wikis (24.12.2026): macht aus den großen Dateien (me/data.js + reso/data.js, zusammen
// 47 KB gepackt) einen kleinen Auszug für wiki/lib/staerke.js. Gebaut wird er in tools/me/build.cjs, dieselben Regeln prüft tools/me/staerke-test.cjs.
//
// Gerechnet wird mit demselben Kern wie bei „Zwei Karten vergleichen“ (me/vergleich-kern.js): Beide Seiten sagen über eine Karte immer dasselbe.
// Club Contest und Peak stehen getrennt, Global und Japan auch. Jede Karte zählt mit ihrem eigenen Bestteam.
//
// HFH_STAERKE = { cc: Datum, ver: Kern, pk: Datum, neu: {gl: [Datum, von, bis]},           neu = es gibt inzwischen stärkere Bestteams, die Liste rechnet noch mit denen davor
//   teams: {gl: [Abwehr, Angriff], jp: …},                                                    so viele Peak-Teams sind gemessen
//   c: {gl: {id: [Stufe, Wert, Aufgabe, eigene Punkte %, Beitrag, stärker als, von, braucht R, [Wert je R], [Aufstellung], Libero, [kommt später]]}, jp: …},
//   p: {gl: {id: [Abwehr %, Angriff %, Teams Abwehr, Teams Angriff, braucht R, [Punkte weniger je R], nur kurz]}, jp: …},   % und Punkte: Siegquote, null = dort in keinem Team
//   top: {of: {gl: 4, jp: 4}, gl: {id: n}, jp: …},                                            in so vielen der aktuellen Bestteams spielt er, auch wer noch keinen Wert in der Liste hat
//   soon: {id: [Datum, geschätzt]},                                                         noch nicht in Global
//   alt: {cc|pk: „4.63.307 / 4.63.322“} }                                                   nur solange Werte älter sind als die letzten neuen Regeln im Simulator (hub/genau.js, RULES): womit sie gemessen sind
// braucht R: 0 = Resonanz fast egal, null = nicht gemessen. Gleiche Werte am Ende einer R-Reihe fallen weg, es gilt dann der letzte
'use strict';
const K = require('../../me/vergleich-kern.js'), GENAU = require('../../hub/genau.js');
const JOB = ['main', 'set', 'lib', 'help'];
const r1 = v => Math.round(v * 10) / 10;
const kurz = a => { a = a.map(r1); while (a.length > 1 && a[a.length - 1] === a[a.length - 2]) a.pop(); return a; };

function staerke(D, RESO, now) {
  const out = { cc: D.cc.date, ver: D.cc.sim || D.cc.ver, pk: D.peak.date, neu: Object.fromEntries(Object.entries(D.cc.neu || {}).map(([g, n]) => [g, [n.date, n.from, n.to]])), teams: {}, c: {}, p: {}, top: { of: {} }, soon: {} };
  // Die Balken R1 bis R6 kommen aus der eigenen Messung der Resonanz (reso/data.js)
  const alt = Object.entries({ cc: [D.cc.ver, RESO.ver], pk: [D.peak.ver, RESO.ver] }).map(([k, v]) => [k, GENAU.olds(v, k === 'pk' ? 'peak' : 'cc').join(' / ')]).filter(x => x[1]); if (alt.length) out.alt = Object.fromEntries(alt);
  const ids = Object.keys(D.cards).map(Number);
  for (const reg of ['gl', 'jp']) {
    const data = { D, R: RESO, reg, now }, c = out.c[reg] = {}, p = out.p[reg] = {}, top = out.top[reg] = {}, pos = id => D.cards[id][2];
    for (const id of ids) {
      const s = K.strongest(id, data); out.top.of[reg] = s.of; if (s.n) top[id] = s.n;
      const f = K.cc(id, data);
      if (f) {
        // „stärker als n von m“ zählt nur, was über der Messgenauigkeit liegt
        const rest = D.cc[reg].filter(x => x[0] !== id && pos(x[0]) === pos(id)), n = rest.filter(x => f.v > x[2] && K.apart(f.v, x[2]) >= K.EPS.cc).length;
        const spaeter = [...new Set(f.e.concat(f.bench))].filter(x => x && !f.s.includes(x) && x !== f.li);
        c[id] = [f.tier, f.v, JOB.indexOf(f.job), f.share == null ? null : Math.round(f.share), f.add, n, rest.length, f.need ? f.need.flat ? 0 : f.need.R : null, f.steps ? kurz(f.steps.map(s => s.v)) : null, f.s, f.li || 0, spaeter];
      }
      const q = K.peak(id, data);
      if (q.def.n || q.atk.n) p[id] = [q.def.sc, q.atk.sc, q.def.n, q.atk.n, q.need ? q.need.flat ? 0 : q.need.R : null, q.steps ? kurz(q.steps.map(s => -s.dw)) : null, K.SIDES.every(k => q[k].sc == null || q[k].early) ? 1 : 0];
      out.teams[reg] = [q.def.of, q.atk.of];
    }
  }
  for (const id of ids) { const r = K.release(id, { D, reg: 'gl', now }); if (!r.out) out.soon[id] = [r.date.slice(0, 10), r.how === 'est' ? 1 : 0]; }
  return out;
}
const datei = o => '// erzeugt von tools/me/build.cjs (tools/me/staerke.cjs) – nicht von Hand ändern\nwindow.HFH_STAERKE = ' + JSON.stringify(o) + ';\n';
module.exports = { staerke, datei, JOB };
