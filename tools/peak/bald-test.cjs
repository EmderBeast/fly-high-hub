// „Bald in Global“ der Peak-Seite: Passen die gemessenen Werte (tools/peak/bald.cjs) zur Seite, und zeigt sie genau diese? Ohne Browser.
//   node tools/peak/bald-test.cjs [--root <Hub-Ordner>]
'use strict';
const seite = require('./seite.cjs')([], {li: true}), {c, HFH, D, M, ok, ende} = seite, fs = require('fs'), path = require('path');
c.document = {getElementById: () => null, documentElement: {lang: 'de'}, readyState: 'complete', body: {}, addEventListener() {}}; c.localStorage = {getItem: () => null, setItem() {}}; c.requestAnimationFrame = () => 0;
require('vm').runInContext(fs.readFileSync(path.join(seite.ROOT, 'peak/peak-up-v3.js'), 'utf8'), c, {filename: 'peak-up-v3.js'});
const UP = c.PEAK_UP, OWN = c.PEAK_UP_OWN, I = c.PEAK_UP_INFO, O = HFH.SP_ORDER, nm = id => HFH.shortName(D.charById[id].name);
const coming = O.filter(id => !HFH.isGlobal(id) && D.charById[id]), sig = (side, x) => side + '|' + Object.values(x.end).map(Number).sort((a, b) => a - b).join(',') + '|' + (x.liOrig || x.li) + '|' + (x.subs || 0) + '|' + x.coach;
const known = new Set(['atk', 'def'].flatMap(s => M[s].map(x => sig(s, x))));

ok(I && /^\d+\.\d+\.\d+$/.test(I.ver) && /^\d{4}-\d\d-\d\d$/.test(I.date) && I.n >= 1000 && I.best.atk.w > 0 && I.best.def.w > 0, `Stand dabei: ${I && I.date}, Simulator ${I && I.ver}, ${I && I.n} Matches je Wert`);
const miss = coming.filter(id => !UP[id]); ok(!miss.length, `alle ${coming.length} kommenden Karten sind gemessen${miss.length ? ', es fehlen ' + miss.map(nm).join(', ') + ' (node tools/peak/bald.cjs)' : ''}`);
const lost = [I.best.atk.sig, I.best.def.sig, ...Object.values(UP).flatMap(Object.keys), ...Object.values(OWN).flatMap(o => Object.values(o).map(x => x.sig))].filter(s => !known.has(s));
ok(!lost.length, `alle gemessenen Teams stehen noch in der Meta-Tabelle${lost.length ? `, ${new Set(lost).size} nicht mehr (node tools/peak/bald.cjs)` : ''}`);
const all = Object.values(UP).flatMap(Object.values), off = all.filter(u => !(u.w >= 0 && u.w <= 1 && u.w + u.dw >= -0.001 && u.w + u.dw <= 1.001 && u.se >= 0 && u.se < 0.3 && u.sw < 0.05 && D.charById[u.out]));
ok(all.length > 20 && !off.length, `${all.length} Tausche, alle mit gültigen Werten und Fehlerbereich`);
const early = Object.entries(OWN).filter(([id, o]) => Object.values(o).some(x => O.indexOf(x.need) < O.indexOf(+id) || !(x.no > 0 && x.no < 1)));
ok(!early.length, 'kein eigenes Team geht früher, als seine Karte erscheint');

for (const l of ['de', 'en']) {
  const h = HFH.peakUp.html(l), cards = h.split('<div class="pk-up-c">').slice(1).map(x => x.split('<div class="panel">')[0]), plain = cards.map(x => x.replace(/<svg.*?<\/svg>/gs, '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' '));
  ok(cards.length === coming.length && coming.every((id, i) => plain[i].includes(D.charById[id].name)), `${l}: jede kommende Karte einmal, in der Reihenfolge des Erscheinens`);
  ok(!/undefined|NaN|null|\[object/.test(plain.join(' ')), `${l}: keine leeren Werte in den Sätzen`);
  // jeder Wert auf der Seite ist der gemessene. Ein eigenes Team steht nur da, wenn es das beste ohne die Karte um mindestens vier Punkte schlägt, sonst sagt ein Satz, dass es das nicht tut
  const p = v => Math.round(v * 100) + (l === 'en' ? '%' : ' %'), no = l === 'en' ? 'no calculated team with him is better' : 'Kein schon gerechnetes Team mit ihm ist besser als die besten ohne ihn', none = l === 'en' ? 'not calculated yet' : 'noch nicht gerechnet';
  const wrong = coming.filter((id, i) => { const t = plain[i], o = OWN[id], up = ['atk', 'def'].filter(s => o && o[s] && o[s].w - o[s].no >= 0.04);
    return !(up.length ? up.every(s => t.includes(p(o[s].w)) && t.includes(p(o[s].no)) && (o[s].need === id || t.includes(nm(o[s].need)))) && !t.includes(no) : t.includes(o ? no : none)); });
  ok(!wrong.length, `${l}: eigenes Team mit den gemessenen Werten${wrong.length ? ', nicht bei ' + wrong.map(nm).join(', ') : ''}`);
  const bad = coming.filter((id, i) => { const t = plain[i], g = Object.values(UP[id]).sort((a, b) => b.dd - a.dd), good = g.filter(u => u.dd > 1.96 * u.se && u.dw > 1.96 * u.sw && (u.dw >= 0.03 || u.dd >= 0.5)).slice(0, 2), show = good.length ? good : g.slice(0, 1);
    return !show.every(u => t.includes(nm(u.out)) && t.includes(p(u.w)) && t.includes(p(u.w + u.dw))) || (!g.length && !/kein Platz|no place/.test(t)) || (g.length && (good.length > 0) === /hilft keinem|helps none/.test(t)); });
  ok(!bad.length, `${l}: Tausch mit den gemessenen Werten, „hilft“ nur, wenn es mehr als Zufall ist${bad.length ? ', nicht bei ' + bad.map(nm).join(', ') : ''}`);
}
// „von heute“ stimmt nur, solange die gemessenen Teams noch die drei besten sind. Sonst nennt die Seite den Tag, und ein Tausch zählt nicht mehr als besser als das beste Team
const wann = () => { const h = HFH.peakUp.html('de'), e = HFH.peakUp.html('en'); return {heute: /drei besten (Global-)?Teams von heute/.test(h) && /today's three best/.test(e), tag: /drei besten Global-Teams von diesem Tag/.test(h) && /three best Global teams of that day/.test(e) && !/von heute/.test(h) && !/today's/.test(e)}; };
{ const w = wann(); ok(w.heute && !w.tag, 'die Tausche sind in den drei besten Global-Teams von heute gemessen' + (w.heute ? '' : ' (nicht mehr: node tools/peak/bald.cjs)'));
  const T = I.teams; I.teams = T.slice(1); const x = wann(); ok(x.tag && !x.heute, 'sind es andere Teams als heute, nennt die Seite den Tag der Messung'); I.teams = T; }
ende();
