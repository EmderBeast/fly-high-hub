#!/usr/bin/env node
/* Ein Match, ein Server (24.12.2026): Beide Teams spielen mit den Werten desselben Servers.      node tools/peak/region-test.cjs   (unter 1 s)
   Bis zum 23.12. entschied jede Seite für sich: Ein Global-Team mit Shirabu (Blazing Beach) spielte mit seinen Japan-Werten, das Team mit einer Karte, die es nur
   in Japan gibt, mit denen aus Japan, und beide trafen im selben Match aufeinander. Jetzt gilt HFH.PVP.region: Japan, wenn es über der Aufstellung gewählt ist
   oder eine der beiden Seiten eine Karte hat, die in Global noch fehlt, sonst Global. */
'use strict';
const {HFH, D, M, T, ok, ende} = require('./seite.cjs')(), clone = o => JSON.parse(JSON.stringify(o));
const cards = t => [...Object.values(t.slots), t.libero, ...(t.bench || [])].filter(Boolean).map(p => +p.id), gl = t => cards(t).every(HFH.isGlobal);
const A = M.atk.map((x, i) => [x, i]).filter(([x]) => !x.hist).map(([x, i]) => ({i, t: x.team})), B = M.def.map((x, i) => [x, i]).filter(([x]) => !x.hist).map(([x, i]) => ({i, t: x.team}));
const match = (a, b, region) => new HFH.PvP(D, T(clone(a)), T(clone(b)), Object.assign({}, M.rules, region ? {region} : {}), 1), srv = m => m.A.cc.region + '/' + m.B.cc.region;
const ga = A.find(x => gl(x.t)), gb = B.find(x => gl(x.t)), ja = A.find(x => !gl(x.t)), jb = B.find(x => !gl(x.t));

ok(srv(match(ga.t, gb.t)) === 'gl/gl', 'zwei Teams aus Global-Karten: beide mit Global-Werten');
ok(srv(match(ja.t, gb.t)) === 'jp/jp' && srv(match(ga.t, jb.t)) === 'jp/jp', 'eine Karte, die es nur in Japan gibt, egal auf welcher Seite: beide mit Japan-Werten');
ok(srv(match(ga.t, gb.t, 'jp')) === 'jp/jp', 'Japan über der Aufstellung gewählt: beide mit Japan-Werten, auch wenn alle Karten in Global sind');
// Der Client sagt den Server seines Kontos je Seite an (opts.ccA.region, sein tools/ccopt/peakeval.cjs): Bis zum 24.12. ging das verloren, und ein Japan-Konto, das nur Karten
// aus Global hat, rechnete mit Global-Werten
{ const cc = (a, b, rules) => srv(new HFH.PvP(D, T(clone(ga.t)), T(clone(gb.t)), Object.assign({}, M.rules, rules), 1, {ccA: {region: a}, ccB: {region: b}}));
  ok(cc('jp', 'jp') === 'jp/jp' && cc('jp') === 'jp/jp' && cc(undefined, 'jp') === 'jp/jp' && cc('auto', 'jp') === 'jp/jp', 'das Konto spielt in Japan (ccA oder ccB): beide mit Japan-Werten');
  ok(cc('gl', 'gl') === 'gl/gl' && cc('auto', 'auto') === 'gl/gl' && cc('auto', 'auto', {region: 'jp'}) === 'jp/jp', 'sonst entscheiden wie bisher die Regeln des Matches und die Karten'); }
ok(A.every(a => B.every(b => HFH.PVP.region(null, a.t, b.t) === (gl(a.t) && gl(b.t) ? 'gl' : 'jp'))), `dasselbe für alle ${A.length * B.length} Paarungen der Meta`);

// Kommt der Server auch bei den Karten an? Shirabu (Blazing Beach) zählt im S1 je Server anders (HFH.GL_VALUES)
{ const S1 = m => JSON.stringify(m.A.D.charById[5205].skills.S1.params), g = S1(match(ga.t, gb.t)), j = S1(match(ga.t, gb.t, 'jp'));
  ok(g === JSON.stringify(HFH.GL_VALUES.chars[5205].S1) && g !== j, `Shirabu (Blazing Beach) bekommt je Server seine eigenen Werte (S1: ${JSON.parse(g)[1]} und ${JSON.parse(j)[1]} Team Morale je Stufe)`); }

// Kageyama (Jazz) hat die Specialty Power nur in Japan: Mit ihm in der Startaufstellung zählt Power dort einen Tag mehr
{ const cnt = (t, region) => { const cc = Object.assign(HFH.defaultCC(), {oppSpecialty: 'none', region}); return HFH.lineupSpec(HFH.regionData(D, t, cc), t, cc).cnt; }, kag = [...A, ...B].filter(x => Object.values(x.t.slots).some(p => +p.id === 5902));
  ok(kag.length > 0 && kag.every(x => cnt(x.t, 'jp').power === (cnt(x.t, 'gl').power || 0) + 1), `Kageyama (Jazz) gibt den Power-Tag in Japan, in Global nicht (${kag.length} Teams)`);
  // und das Match nimmt genau diese Zählung: Specialty der Teams mit und ohne Japan über der Aufstellung
  const best = (t, region) => { const cc = Object.assign(HFH.defaultCC(), {oppSpecialty: 'none', region}); return HFH.lineupSpec(HFH.regionData(D, t, cc), t, cc).best || null; };
  ok(B.filter(x => !x.t.specialty || x.t.specialty === 'auto').every(x => ['gl', 'jp'].every(r => { const w = r === 'gl' && !gl(x.t) ? 'jp' : r, m = match(ga.t, x.t, r === 'jp' ? 'jp' : null); return (m.B.specialty || null) === best(x.t, w); })), 'die Abwehr spielt die Specialty, die ihre Tags auf diesem Server ergeben'); }
ende();
