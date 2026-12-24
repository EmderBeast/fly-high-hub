// Zahlen für die große Karte auf der Startseite (24.12.2026): kleiner Auszug, damit die Startseite weder me/data.js noch den Simulator laden muss.
// Gebaut in tools/me/build.cjs, gezeichnet von wiki/lib/start.js, geprüft in tools/me/start-daten-test.cjs. Alles Global.
//
// HFH_START = { sig: Kennung von me/data.js (neue Zahlen: die Startseite rechnet das eigene Team neu), opp: "qprb…" = Specialty der acht Schulen in der Reihenfolge von
//     CC_ORDER, given: [Spieler, die beim Vornamen heißen],
//   cc: {r|p|q|b: {v, m, t, o, ok}},      v = Punkte des besten Teams in Millionen (Level 80, perfekte Potentials), m = Millionen je 1 % in me/sparen.js
//   pk: {atk|def: {v, t, o, ok}} }        v = Siegquote des besten Teams in %
//   t = sechs Starter und Libero, o = [Karte, Kurzname, Wert des besten bekannten Teams ohne sie], ok = [im Spiel bestätigt, alle Wirkungen]; o und ok dürfen fehlen
'use strict';
const crypto = require('crypto');
const OPP = { r: 'Receive', p: 'Power', q: 'Quick', b: 'Block' }, r1 = v => Math.round(v * 10) / 10, r3 = v => Math.round(v * 1e3) / 1e3;

// D = Inhalt von me/data.js, C = CC-Seite (tools/me/lib.cjs cc), avg = Punkte, die in der Tierliste 100 % sind (listAvg), ohne = tools/wissen/fest/ohne.json,
// stand = Test-Stand der Bestteams (tools/wissen/teststand.cjs), week = CC_WEEK der CC-Seite
function start({ D, C, avg, ohne, stand, week }) {
  const kurz = id => (D.cards[id] || [''])[0], ok = s => s ? { ok: [s.sum.ok + s.sum.diff, s.sum.all] } : {};
  const cc = {};
  for (const b in OPP) {
    const T = C.bestAvg.tabs['b_g_' + b], B = D.cc.best['b_g_' + b], v = T.perfect / 1e6;
    // „Ohne …“ nur, solange die Karte im besten Team steht: Nach einem neuen Bestteam ohne sie wäre die Zeile sinnlos
    const alle = [...B.s, B.li, ...B.bench], x = alle.includes(ohne.without) ? ohne.teams.filter(t => t.vs === OPP[b]).sort((p, q) => q.score - p.score)[0] : null;
    // 100 % sind in me/sparen.js das beste Team von heute (D.cc.teams), ohne diese Daten das der Tierliste, und die zählt nach einem neuen Bestteam noch vom Team davor
    const hundert = (D.cc.teams || []).length ? v : v * avg['b_g_' + b] / T.avg;
    cc[b] = { v: r1(v), m: r3(hundert / 100), t: [...B.s, B.li], ...(x ? { o: [ohne.without, kurz(ohne.without), r1(x.score)] } : {}), ...ok(stand.cc('g', b)) };
  }
  // Peak: Welche Karte fehlt am meisten? Je Karte des besten Teams das stärkste gemessene Team ohne sie; gezeigt wird die, ohne die am wenigsten bleibt
  const pk = {}, peak = stand.peak();
  for (const k of ['atk', 'def']) {
    const L = D.peak[k].filter(t => t.g === 1).sort((p, q) => q.sc - p.sc), B = L[0], in_ = t => [...t.s, ...t.e, t.li, ...t.bench];
    const rest = [...new Set([...B.s, ...B.e, B.li])].filter(Boolean).map(id => [id, L.find(t => !in_(t).includes(id))]).filter(x => x[1]).sort((p, q) => p[1].sc - q[1].sc)[0];
    pk[k] = { v: B.sc, t: [...B.s, B.li], ...(rest ? { o: [rest[0], kurz(rest[0]), rest[1].sc] } : {}), ...ok((peak.find(x => x.reg === 'gl' && x.side === k && x.t.meta === B.i) || {}).t) };
  }
  const { made, ...rest } = D;   // ohne den Tag des Baus: Die Kennung soll nur wechseln, wenn sich etwas geändert hat
  return { sig: crypto.createHash('sha1').update(JSON.stringify(rest)).digest('hex').slice(0, 8), opp: week.map(x => x[1][0]).join(''), given: C.given, cc, pk };
}
const datei = o => '// erzeugt von tools/me/build.cjs (tools/me/start.cjs) – nicht von Hand ändern\nwindow.HFH_START = ' + JSON.stringify(o) + ';\n';
module.exports = { start, datei, OPP };
