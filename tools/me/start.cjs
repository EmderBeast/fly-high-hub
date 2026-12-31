// Zahlen für die große Karte auf der Startseite (24.12.2026): kleiner Auszug, damit die Startseite weder me/data.js noch den Simulator laden muss.
// Gebaut in tools/me/build.cjs, gezeichnet von wiki/lib/start.js, geprüft in tools/me/start-daten-test.cjs. Alles Global.
//
// HFH_START = { sig: Kennung von me/data.js (neue Zahlen: die Startseite rechnet das eigene Team neu), opp: "qprb…" = Specialty der acht Schulen in der Reihenfolge von
//     CC_ORDER, given: [Spieler, die beim Vornamen heißen],
//   cc: {r|p|q|b: {v, m, t, o, ok}},      v = Punkte des besten Teams in Millionen (Level 80, perfekte Potentials), m = Millionen je 1 % in me/sparen.js
//   pk: {atk|def: {v, t, o, ok}} }        v = Siegquote des besten Teams in %
//   t = sechs Starter und Libero, o = [Karte, Kurzname, was ohne sie noch geht], ok = [im Spiel bestätigt, alle Wirkungen]; o und ok dürfen fehlen
//   alt: {cc|pk: „4.63.307–325“}          nur solange Zahlen dahinter älter sind als die letzten neuen Regeln im Simulator (hub/genau.js, RULES): von welcher bis zu welcher Fassung sie gemessen sind
'use strict';
const crypto = require('crypto'), SAVE = require('../../me/sparen.js'), GENAU = require('../../hub/genau.js');
const OPP = { r: 'Receive', p: 'Power', q: 'Quick', b: 'Block' }, r1 = v => Math.round(v * 10) / 10, r3 = v => Math.round(v * 1e3) / 1e3;

// D = Inhalt von me/data.js, C = CC-Seite (tools/me/lib.cjs cc), avg = Punkte, die in der Tierliste 100 % sind (listAvg), stand = Test-Stand der Bestteams (tools/wissen/teststand.cjs),
// week = CC_WEEK der CC-Seite, pkVer = Fassung, mit der die Peak-Meta gemessen ist
function start({ D, C, avg, stand, week, pkVer }) {
  const kurz = id => (D.cards[id] || [''])[0], ok = s => s ? { ok: [s.sum.ok + s.sum.diff, s.sum.all] } : {};
  // „Ohne …“: Welche Karte fehlt am meisten? Für jede aus dem besten Team das Stärkste, was mit allen anderen Karten von Global noch geht, gerechnet wie „Dein Team“ (me/sparen.js): dasselbe
  // Team mit dem besten Ersatz oder ein anderes. Gezeigt wird die, ohne die am wenigsten bleibt. Eine feste Zahl aus einer alten Messung passt nicht mehr, sobald ein neues Bestteam kommt oder
  // der Simulator neue Regeln hat. Bis 24.12.2026 zählten in Peak nur fertige Teams, und denen fehlten außer ihr meist noch vier andere: „ohne Hirugami 48 %“, gespielt waren es 90
  const jetzt = new Date().toISOString(), fremd = new Set(D.rel.chars.filter(c => !c[1] || c[1] > jetzt).map(c => c[0])), geht = new Map();
  const heute = id => { if (!geht.has(id)) geht.set(id, SAVE.strongest(D, 'gl', x => x !== id && !fremd.has(x)).heute); return geht.get(id); };
  const fehlt = (ids, voll, wert) => { const x = [...new Set(ids)].filter(Boolean).map(id => [id, r1(wert(heute(id)))]).filter(x => x[1] > 0 && x[1] < voll).sort((p, q) => p[1] - q[1])[0]; return x ? { o: [x[0], kurz(x[0]), x[1]] } : {}; };
  const cc = {};
  for (const b in OPP) {
    const T = C.bestAvg.tabs['b_g_' + b], B = D.cc.best['b_g_' + b], v = T.perfect / 1e6;
    // 100 % sind in me/sparen.js das beste Team von heute (D.cc.teams), ohne diese Daten das der Tierliste, und die zählt nach einem neuen Bestteam noch vom Team davor
    const m = ((D.cc.teams || []).length ? v : v * avg['b_g_' + b] / T.avg) / 100;
    cc[b] = { v: r1(v), m: r3(m), t: [...B.s, B.li], ...fehlt([...B.s, B.li, ...B.bench], r1(v), h => h.cc.r ? h.cc.r.per[b] * m : 0), ...ok(stand.cc('g', b)) };
  }
  const pk = {}, peak = stand.peak();
  for (const k of ['atk', 'def']) {
    const B = D.peak[k].filter(t => t.g === 1).sort((p, q) => q.sc - p.sc)[0];
    pk[k] = { v: B.sc, t: [...B.s, B.li], ...fehlt([...B.s, ...B.e, B.li], B.sc, h => h[k].v), ...ok((peak.find(x => x.reg === 'gl' && x.side === k && x.t.meta === B.i) || {}).t) };
  }
  // Das beste Team, „Ohne …“ und „Dein Team“ kommen aus mehreren Messungen: Punkte der Bestteams, Ersatz für Fehlende (tools/me/teams.json) und die Tierliste, in Peak Meta und Ersatz. Unter der
  // Karte ist nur Platz für eine kurze Zeile, darum steht dort von wann bis wann statt jeder einzelnen Fassung
  const bis = l => { const a = l[0], b = l[l.length - 1]; return !a || a === b ? a : `${a}–${a.replace(/\d+$/, '') === b.replace(/\d+$/, '') ? b.split('.').pop() : b}`; };
  const alt = Object.fromEntries(Object.entries({ cc: [C.bestAvg.ver, D.cc.ver, (D.cc.team || {}).ver], pk: [pkVer, (D.peak.ersatz || {}).ver] }).map(([k, v]) => [k, bis(GENAU.olds(v, k === 'pk' ? 'peak' : 'cc'))]).filter(([, v]) => v));
  const { made, ...rest } = D;   // ohne den Tag des Baus: Die Kennung soll nur wechseln, wenn sich etwas geändert hat
  return { sig: crypto.createHash('sha1').update(JSON.stringify(rest)).digest('hex').slice(0, 8), opp: week.map(x => x[1][0]).join(''), given: C.given, cc, pk, ...(Object.keys(alt).length ? { alt } : {}) };
}
const datei = o => '// erzeugt von tools/me/build.cjs (tools/me/start.cjs) – nicht von Hand ändern\nwindow.HFH_START = ' + JSON.stringify(o) + ';\n';
module.exports = { start, datei, OPP };
