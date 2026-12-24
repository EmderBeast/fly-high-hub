#!/usr/bin/env node
/* "Welche SP soll ich nehmen?" – Rechenkern me/pick.js (23.12.2026). node tools/me/pick-test.cjs   (ohne Browser, unter 1 s)
   Geprüft wird:
   - Kopien, Skill-Summe und Resonanz-Stufe passen zusammen (R4 = 7 Kopien, alles voll = 11)
   - das laufende, das nächste und kein Auswahl-Banner; die Kartenliste kommt aus der Zeile im Release-Plan und steht in dessen Reihenfolge
   - die Messung (tools/me/wahl.json) ist vollständig in me/data.js, nicht gemessene Karten bekommen keinen erfundenen Wert
   - eine Kopie auf einer vorhandenen Karte: Nur ein voller Schritt zählt ganz, ein halber zur Hälfte; volle Karten bringen nichts
   - Karten, die an einer zweiten hängen: Hirugami (Winter Sports) neben Korai Hoshiumi (Winter Sports) ab R4, die beiden Zuspieler Kenma und Oikawa
   - sieben Beispiel-Konten (neu ohne SP, 1 SP, 3 SP, 6 SP mit Korai R1, Korai R3, Korai R4, 16 SP) bekommen eine nachvollziehbare Antwort
   - der Teilen-Link hat eine eigene Vorschau */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), P = require(path.join(ROOT, 'me', 'pick.js'));
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t); };
const w = {}; w.window = w; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'me/data.js'), 'utf8'), w); const D = w.HFHME, nm = id => (D.cards[id] || [id])[0];
const KORAI = 5701, HIRUGAMI = 5702, KENMA = 5801, OIKAWA = 5501, KUROO = 5302, TAG = '2026-12-23T14:00:00Z', near = (a, b, e = 0.05) => Math.abs(a - b) <= e;

// ---------------------------------------------------------------- 1. Kopien, Skill-Summe, Stufe
ok([[1, 1], [2, 1], [3, 2], [4, 2], [5, 3], [7, 4], [9, 5], [11, 6]].every(([k, r]) => P.stufe(P.summe(k)) === r && P.kopien(P.summe(k)) === k) && P.summe(11) === P.VOLL, 'R1 = 1 Kopie, R2 = 3, R3 = 5, R4 = 7, R5 = 9, alles voll = 11');

// ---------------------------------------------------------------- 2. Banner
{
  const b = P.banner(D, TAG), order = D.rel.order;
  ok(b.live && b.ids.length === 27 && b.name.en === 'Supreme Select Recruit' && b.ende === '2027-01-20T05:59', `23.12.2026: läuft, ${b.ids.length} Karten, bis ${b.ende}`);
  ok(b.ids.every((id, i) => D.cards[id][1] === 'SP' && (!i || order.indexOf(b.ids[i - 1]) < order.indexOf(id))), 'alles SP, in der Reihenfolge des Release-Plans');
  const vor = P.banner(D, '2026-12-22T12:00:00Z'); ok(!vor.live && vor.name && vor.start > '2026-12-22', 'einen Tag vorher: das nächste Banner steht schon da');
  const weg = P.banner(D, '2027-02-01T12:00:00Z'); ok(!weg.live && !weg.name && weg.ids.length >= 27 && weg.ids.every(id => D.cards[id][1] === 'SP'), `danach: kein Banner, alle ${weg.ids.length} Global-SP`);
  const neu = Object.assign({}, D, { rel: Object.assign({}, D.rel, { gl: [...D.rel.gl, ['2027-05-01T06:00', '2027-05-15T05:59', 'SP-Auswahl', { de: 'Neu', en: 'New' }, [5801, 5001, 5302]]] }) }), n = P.banner(neu, '2027-05-03T00:00:00Z');
  ok(n.live && n.name.en === 'New' && n.ids.join() === '5001,5302,5801', 'ein späteres Auswahl-Banner mit anderen Karten geht ohne Änderung');
}
const POOL = P.banner(D, TAG).ids;

// ---------------------------------------------------------------- 3. Messung
{
  const W = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/me/wahl.json'), 'utf8')); ok(JSON.stringify(W) === JSON.stringify(D.pick), 'me/data.js enthält tools/me/wahl.json (sonst: node tools/me/build.cjs)');
  const schlecht = []; for (const m of ['cc', 'pk']) { const M = W[m]; if (M.k[0] !== 0 || M.k.some((k, i) => i && k <= M.k[i - 1])) schlecht.push(m + ': Kopien steigen nicht'); for (const id in M.neu) if (M.neu[id].length !== M.k.length || M.neu[id].some(v => !(v >= 0)) || !POOL.includes(+id)) schlecht.push(`${m} ${nm(id)}`); }
  ok(POOL.every(id => W.ids.includes(id)), 'alle Karten des laufenden Banners sind gemessen'); const alle = P.alleSP(D), fremd = alle.filter(id => !W.ids.includes(id)), R = P.rate(D, { ids: alle, O: new Set() });
  ok(['cc', 'pk'].every(m => R[m].every(r => !!r.ungemessen === fremd.includes(r.id) && (!r.ungemessen || r.s === 0))), `nicht gemessene Karten heißen auch so (${fremd.map(nm).join(', ')})`);
  ok(!schlecht.length, `jede Karte hat einen Wert je Kontogröße, keiner unter 0${schlecht.length ? ': ' + schlecht.join(', ') : ''}`);
  if (W.ver !== D.steps.ver) console.log(`       Hinweis: gemessen mit Simulator ${W.ver}, die Resonanz-Stufen mit ${D.steps.ver}. Neu messen: tools/me/wahl-messen.cjs`);   // kein Fehler: Die Seite nennt Stand und Tag
}

// ---------------------------------------------------------------- 4. Rechenregeln
const rate = sk => { const m = new Map(Object.entries(sk).map(([a, b]) => [+a, b])); return P.rate(D, { ids: POOL, O: new Set(m.keys()), sk: m }); }, von = (R, m, id) => R[m].find(r => r.id === id);
{
  const alle = Object.fromEntries(POOL.map(id => [id, 4])), R = t => von(rate(Object.assign({}, alle, { [KORAI]: t })), 'cc', KORAI), p = D.steps.cc.gl[KORAI], ersatz = D.pick.cc.alt[KORAI], sprung = (p[3] / Math.max(p[2], ersatz) - 1) * 100;
  ok(R(9).auf === 4 && !R(9).halb && near(R(9).voll, sprung), `Korai mit 6 Kopien: Die Kopie macht R4 voll, der ganze Sprung zählt (+${R(9).voll.toFixed(0)} % im vollen Team)`);
  ok(R(8).halb && near(R(8).voll, sprung / 2), 'Korai mit 5 Kopien: erst der halbe Schritt, zählt halb'); ok(R(4).voll === 0, 'Korai mit 1 Kopie: Die zweite bringt nichts, der Ersatz ist noch besser');
  ok(R(14).fertig && R(14).s === 0, 'voll ausgebaut: eine Kopie mehr bringt nichts'); ok(R(9).heute < R(9).voll && R(9).s > R(9).heute, 'in einem kleineren Konto kommt weniger davon an als im vollen Team');
  // Alles voll bis auf Korai: R4 → R5 ist gemessen (+8 %) und darf nicht als 0 erscheinen (gefunden bei der Gegenprüfung, 23.12.2026)
  const fast = t => { const L = P.rate(D, { ids: POOL, O: new Set(POOL), sk: new Map(POOL.map(id => [id, id === KORAI ? t : 14])) }).cc; return L[0]; }, k11 = fast(11);
  ok(k11.id === KORAI && k11.s >= P.MIN && k11.heute >= P.MIN && near(k11.heute, k11.voll, 1), `Konto fast voll, Korai mit 8 Kopien: Die nächste bringt noch +${k11.heute.toFixed(0)} % und steht vorn`);
  // Hängt nur noch eine Karte mit Partner übrig, steht sie vorn, aber mit dem Hinweis auf den Partner
  const rest = P.rate(D, { ids: POOL, O: new Set(POOL.filter(id => id !== HIRUGAMI)), sk: new Map(POOL.filter(id => id !== HIRUGAMI).map(id => [id, id === KORAI ? 4 : 14])) }).cc[0];
  ok(rest.id === HIRUGAMI && rest.braucht && rest.heute < rest.voll, `nur Hirugami bringt noch etwas: steht vorn (heute +${rest.heute.toFixed(0)} %) und sagt, dass Korai R4 fehlt`);
  const nix = P.rate(D, { ids: POOL, O: new Set(POOL), sk: new Map(POOL.map(id => [id, 14])) }); ok(nix.cc.every(r => r.s === 0) && nix.pk.every(r => r.s === 0), 'alle Karten voll: keine Empfehlung mit erfundenem Gewinn');
  ok(rate({}).cc.length === POOL.length && P.rate(D, { ids: [KENMA, KUROO], O: new Set(), sk: new Map() }).pk.length === 2, 'jede Karte des Pools bekommt einen Wert, ein kleiner Pool geht auch');
  const H = t => von(rate(Object.assign({ 5001: 4, 5101: 4 }, t ? { [KORAI]: t } : {})), 'cc', HIRUGAMI), ohne = H(0), r3 = H(9), r4 = H(10);
  ok(ohne.braucht && ohne.braucht.join() === KORAI + ',4' && r3.braucht && ohne.heute < 5 && r3.heute < 5, `Hirugami ohne Korai auf R4: heute fast nichts (+${ohne.heute.toFixed(0)} %, Korai R3: +${r3.heute.toFixed(0)} %), und die Seite weiß, was fehlt`);
  const viel = Object.fromEntries(POOL.filter(id => id !== KORAI && id !== HIRUGAMI && id !== KENMA).map(id => [id, 8])), G = rate(viel), hi = von(G, 'cc', HIRUGAMI); ok(G.cc[0].id !== HIRUGAMI && hi.s > G.cc[0].s && !P.fastGleich('cc', G.cc[0], hi), `großes Konto ohne Korai: vorn steht eine Karte, die sofort wirkt (${nm(G.cc[0].id)}), nicht Hirugami`);
  ok(!r4.braucht && r4.heute > 30, `Hirugami neben Korai R4: schon im kleinen Konto viel (+${r4.heute.toFixed(0)} %)`);
  const Z = (a, b) => von(rate(b ? { [b]: 4 } : {}), 'cc', a).s; ok(Z(KENMA, OIKAWA) < Z(KENMA) && Z(OIKAWA, KENMA) < Z(OIKAWA), 'zwei Zuspieler: Hat man einen, bringt der andere weniger');
  const x = [0, 1, 2], y = [10, 0, 20]; ok(near(P.weg(x, y, 0), 7.5) && near(P.weg(x, y, 1), 10) && P.weg(x, y, 2) === 20 && P.weg(x, y, 5) === 20, 'Mittel von heute bis zum vollen Team stimmt'); ok(near(P.weg(x, y, 0, 1), 5) && near(P.weg(x, y, 0.5, 1.5), 3.75) && P.spaeter(9) > P.lage(9) && near(Math.exp(P.spaeter(9)), 38), 'später = rund dreimal so viele Kopien, nicht das volle Team');
  const L6 = rate({ 5701: 4, 5801: 4, 5302: 5, 5101: 4, 5001: 6, 5602: 4 }).pk; ok(L6[0].heute >= 5, `6 SP, Peak: vorn steht eine Karte, die schon heute etwas bringt (${nm(L6[0].id)} +${L6[0].heute.toFixed(0)}), nicht eine, die erst im vollen Team wirkt`);
}

// ---------------------------------------------------------------- 5. Beispiel-Konten: Konto, was im Club Contest, in Peak und für beides vorn stehen darf
const satz = R => ['cc', 'pk'].map(m => (m === 'cc' ? 'CC: ' : 'Peak: ') + R[m].slice(0, 3).map(r => `${nm(r.id)} ${r.neu ? '' : `R${r.von}→R${r.auf} `}${r.heute.toFixed(0)}/${r.voll.toFixed(0)}`).join(', ')).join(' | ') + ` | beides: ${nm(R.beide[0].id)}`;
const SECHS = { 5701: 4, 5801: 4, 5302: 5, 5101: 4, 5001: 6, 5602: 4 }, MITTEL = { 5001: 6, 5003: 4, 5101: 5, 5102: 4, 5201: 4, 5202: 4, 5203: 5, 5301: 4, 5302: 6, 5401: 4, 5402: 4, 5501: 4, 5502: 4, 5601: 4, 5602: 5, 5701: 6 };
for (const [n, konto, cc, pk, beide] of [
  ['neu, ohne SP', {}, [KENMA, OIKAWA], [KENMA, KUROO], [KENMA]],
  ['1 SP (Oikawa School Festival)', { 5501: 4 }, [KENMA], [KENMA, KUROO], [KENMA]],
  ['3 SP, kein starker Zuspieler', { 5001: 4, 5101: 4, 5302: 4 }, [KENMA, OIKAWA], [KENMA], [KENMA]],
  ['6 SP, Korai R1', SECHS, [OIKAWA], null, [OIKAWA, HIRUGAMI]],
  ['Korai R3 mit 6 Kopien', Object.assign({}, SECHS, { [KORAI]: 9 }), [KORAI], null, [KORAI]],
  ['Korai R4 mit 7 Kopien', Object.assign({}, SECHS, { [KORAI]: 10 }), [HIRUGAMI], null, [HIRUGAMI]],
  ['16 SP, Korai R2', MITTEL, [KENMA], [KENMA], [KENMA]]
]) {
  const R = rate(konto), c = R.cc[0], p = R.pk[0], falsch = [cc.includes(c.id) ? '' : 'CC', !pk || pk.includes(p.id) ? '' : 'Peak', beide.includes(R.beide[0].id) ? '' : 'beides', c.braucht || p.braucht ? 'braucht eine andere Karte' : '', [...R.cc.slice(0, 3), ...R.pk.slice(0, 3)].some(r => r.s && r.heute < P.MIN && r.voll < P.MIN) ? 'Platz ohne Wirkung' : ''].filter(Boolean);
  ok(!falsch.length, `${n} → ${satz(R)}${falsch.length ? ' – FALSCH: ' + falsch.join(', ') : ''}`);
}
// ---------------------------------------------------------------- 6. Teilen
// „Link kopieren“ und der Bot schreiben /p/me/pick. Ohne Eintrag in discord/tabs.json zeigt Discord dafür nur die Startseite
const tab = JSON.parse(fs.readFileSync(path.join(ROOT, 'discord/tabs.json'), 'utf8')).tabs['me/pick'];
ok(tab && tab.en && tab.de && tab.den && tab.dde && tab.img && fs.existsSync(path.join(ROOT, tab.img.split('?')[0])), `Teilen-Link /p/me/pick: Name, Text und Bild sind da (${tab ? tab.img : 'fehlt'})`);

console.log(bad ? `\n${bad} Fehler` : '\nAlles ok'); process.exit(bad ? 1 : 0);
