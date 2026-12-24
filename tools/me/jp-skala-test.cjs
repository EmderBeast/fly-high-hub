#!/usr/bin/env node
/* "Worauf sparen?": Karten, die es in Global noch nicht gibt (23.12.2026). node tools/me/jp-skala-test.cjs   (ohne Browser, unter 5 s)
   Anlass: Solche Karten werden mit den Bestteams aus Japan gemessen. Zwei Fehler steckten darin:
   - Der Gewinn zählte vom besten JP-Team aus, das man heute stellen kann. Hat man keins, war das 0: Kita (Fancy Fair) + Ojiro (Winter
     Sports) brachten "+60 %", obwohl das Konto schon ein Team mit 82 % hatte.
   - 100 % ist in der JP-Liste das stärkste Team in Japan, und das macht etwa 1,65-mal so viele Punkte wie das stärkste in Global.
   Geprüft wird:
   - der Umrechnungswert in me/data.js gehört zu den Punkten der Bestteams, mit denen die beiden Tierlisten gerechnet sind (nicht zu neueren),
     und die Seiten erfahren, wenn es neuere gibt
   - kleinstes Beispiel: eigenes Team 80 %, JP-Team mit der neuen Karte 60 %
   - mit Bestteams als Konto verspricht kein Plan mehr, als das beste Team mit diesen Karten schafft
   - eine Datendatei ohne den Umrechnungswert rät eher zu wenig als zu viel
   - der Kurztext (Bot, Client) nennt überall denselben Stand von heute, auch wenn das beste Team nur in der JP-Liste steht, und Abwehr und
     Angriff einzeln: Ein Mittel mit 0 % für ein Team, das es noch gar nicht gibt, ist keine Siegquote
   - „Für dich“ und „Banner-Wert“ nennen für jede Karte denselben Gewinn wie der Plan, auch wenn sie ein Team aus der JP-Liste vollständig macht
   - und die Karte, die laut „Für dich“ am meisten bringt, steht auch bei „Worauf sparen?“: im Plan oder unter „falls sie wiederkommen“
   - der Kurztext passt in eine Discord-Nachricht
   - Resonanztausch: Karten, die nur in der JP-Liste stehen, haben dort auch ihre Messung
   - gibt es stärkere Bestteams als die der Tierliste (D.cc.neu, 24.12.2026), sind die 100 %: Alle Werte zählen daran, und wem nur eine Karte aus den neuen
     Teams fehlt, dem nennt die Seite genau die. Vorher hieß es „100,4 % des stärksten Teams“, und Yaku FF kam nirgends vor */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t); };
const w = {}; w.window = w; vm.runInNewContext(rd('me/data.js'), w);
const D = w.HFHME, S = require(path.join(ROOT, 'me', 'sparen.js')), TAG = new Date('2026-12-23T12:00:00Z');
// Stichtag für die echten Daten: zwei Wochen vor dem letzten geplanten SP-Banner. An einem festen Tag gäbe es nach ein paar Wochen nichts mehr zu rechnen (build.cjs lässt alte Banner weg)
const NOW = new Date(Math.max(...D.rel.gl.filter(b => b[2] === 'SP').map(b => Date.parse(b[0] + 'Z'))) - 14 * 864e5);
const f1 = v => v.toFixed(1);

// ---------------------------------------------------------------- 1. Umrechnung
const L = require('./lib.cjs'), C = L.cc(rd('cc/index.html')), avg = L.listAvg(C), top = D.cc.jpTop || {}, neu = Object.keys(C.tl3.base).filter(g => L.listNew(C, g));
ok(['r', 'p', 'q', 'b'].every(o => Math.abs(top[o] - avg['b_jp_' + o] / avg['b_g_' + o]) < 0.001), `Punkte JP : Global je Gegner ${JSON.stringify(top)}, mit den Bestteams der Tierliste`);
ok(neu.every(g => D.cc.neu && D.cc.neu[g] && D.cc.neu[g].to > 0) && Object.keys(D.cc.neu || {}).every(g => neu.includes(g)), neu.length ? `neuere Bestteams seit der Tierliste: ${JSON.stringify(D.cc.neu)}` : 'Tierliste und Bestteams gehören zusammen');
// ein neues Global-Bestteam darf die JP-Karten nicht abwerten: Die Global-Liste zählt weiter in Prozent des Teams davor
{ const B = C.tl3.base.gl, mach = (neuV, avgV) => { const X = JSON.parse(JSON.stringify(C)); X.tl3.neu.gl = { date: '1.1.2027', from: 5, to: 9, v: {}, avg: {} };
    for (const k in B) { X.bestAvg.tabs[k].v = B[k] + 2; X.bestAvg.tabs[k].avg = avg[k] * 1.5; X.tl3.neu.gl.v[k] = B[k] + neuV; X.tl3.neu.gl.avg[k] = [B[k] + avgV, avg[k]]; } return X; };
  const wirft = X => { try { L.listAvg(X); return false; } catch (e) { return /TL3_NEW\.gl/.test(e.message); } }, ohne = mach(2, 0); delete ohne.tl3.neu.gl;
  ok(JSON.stringify(L.listAvg(mach(2, 0))) === JSON.stringify(avg), 'ein neues Bestteam ändert die Umrechnung nicht, solange die Tierliste noch mit dem alten rechnet');
  ok(wirft(ohne) && wirft(mach(1, 0)) && wirft(mach(2, -1)), 'fehlt TL3_NEW oder gehört es zu anderen Fassungen, bricht der Bau ab, statt still falsch zu rechnen'); }

// ---------------------------------------------------------------- 2. Kleinstes Beispiel: 1 = Karte, die es in Global noch nicht gibt
const OWN = [11, 12, 13, 14, 15, 16], P4 = v => ({ r: v, p: v, q: v, b: v });
const klein = jpTop => ({ cards: Object.fromEntries([1, ...OWN].map(id => [id, ['K' + id, 'SP', 'WS', '', '']])), peak: { atk: [], def: [] }, swap: null,
  cc: { gl: [[11, 'S', 80, 0, 'power', OWN, OWN, null, 11, P4(80)]], jp: [[1, 'S', 60, 0, 'power', [1, 12, 13, 14, 15, 16], [], null, 1, P4(60)]], ...(jpTop ? { jpTop } : {}) },
  rel: { gl: [['2026-12-24T07:00', '2027-01-07T06:59', 'SP', {}, [1]]], jp: [], est: [], chars: [] } });
const konto = (O, now = TAG) => ({ reg: 'gl', O: new Set(O), res: { diamonds: 90000, spTickets: 0, pity: 0 }, perDay: 0, now });
const rechne = jpTop => { const r = S.plan(klein(jpTop), konto(OWN)); return { r, gain: r.cands[0].cc, pick: r.cc.plan ? r.cc.plan.pick : null, v: r.cc.plan ? r.cc.plan.v : null }; };
{
  const a = rechne(P4(1.5)), b = rechne(P4(1.2)), c = rechne(null);
  ok(f1(a.gain) === '10.0' && a.pick.length === 1 && f1(a.v) === '90.0', `60 % in Japan sind hier 90 %: Gewinn ${f1(a.gain)}, danach ${f1(a.v)} %`);
  ok(b.gain === 0 && !b.pick.length, `60 % in Japan sind hier 72 %: kein Gewinn (${f1(b.gain)}), nichts ziehen`);
  ok(c.gain === 0 && !c.pick.length, 'ohne Umrechnungswert: kein Gewinn, statt "+60 %"');
  for (const l of ['de', 'en']) { const t = S.text(klein(P4(1.5)), a.r, l); ok(/90[.,]0/.test(t) && /80[.,]0/.test(t) && !/undefined|NaN/.test(t), `Kurztext ${l} nennt vorher und nachher`); }
}

// ---------------------------------------------------------------- 3. Das beste Team von heute steht nur in der JP-Liste
// 11 bis 16 = eigenes Global-Team, 21 bis 26 = eigenes JP-Team, 1 = kommende Karte, 2 = Karte ohne Termin
{
  const A = [11, 12, 13, 14, 15, 16], B = [21, 22, 23, 24, 25, 26], mit = id => [id, ...B.slice(1)], cc = (T, v, rein) => [T[0], 'S', v, 0, 'power', T, rein || [], null, T[0], P4(v)], pk = (g, T, sc) => ({ g, s: T, sc });
  const daten = o => ({ cards: Object.fromEntries([1, 2, ...A, ...B].map(id => [id, ['K' + id, 'SP', 'WS', '', '']])), swap: null, cc: { gl: o.gl || [], jp: o.jp || [], jpTop: P4(1.5) }, peak: { def: o.def || [], atk: o.atk || [] },
    rel: { gl: [['2026-12-24T07:00', '2027-01-07T06:59', 'SP', {}, [1]]], jp: [], est: [], chars: [] } });
  const lauf = (o, O, mehr) => { const D1 = daten(o), r = S.plan(D1, Object.assign(konto(O), mehr)); return { r, de: S.text(D1, r, 'de').replace(/,(\d)/g, '.$1'), en: S.text(D1, r, 'en') }; };
  const hat = (x, ...z) => z.every(v => x.de.includes(v + ' %') && x.en.includes(v + '%')), ohne = (x, ...z) => z.every(v => !x.de.includes(v + ' %') && !x.en.includes(v + '%'));

  let x = lauf({ gl: [cc(A, 80)], jp: [cc(B, 60), cc(mit(1), 66)] }, [...A, ...B]);                       // 80 hier, 60 × 1,5 = 90, mit der Karte 66 × 1,5 = 99
  ok(f1(x.r.cc.now.v) === '90.0' && f1(x.r.cc.plan.v) === '99.0' && f1(x.r.cc.plan.d) === '9.0' && hat(x, '90.0', '99.0') && ohne(x, '80.0', '89.0'), 'CC: vom JP-Team mit 90 % auf 99 %, nicht "89 statt 80"');
  x = lauf({ def: [pk(1, A, 36), pk(0, B, 45.6), pk(0, mit(1), 59.7)] }, [...A, ...B]);
  ok(hat(x, '45.6', '59.7') && ohne(x, '36.0', '50.1'), 'Peak: die Abwehr geht von 45,6 auf 59,7 %, nicht von 36 auf 50,1 %');
  x = lauf({ jp: [cc(B, 60), cc(mit(1), 66)], def: [pk(0, B, 71.9), pk(0, mit(1), 77.3)], atk: [pk(0, B, 55)] }, B);
  ok(hat(x, '90.0', '99.0', '71.9', '77.3') && !/noch keins der gemessenen Teams|noch keins der gemessenen Peak/.test(x.de) && !/any of the measured/.test(x.en) && /gemessen mit Teams aus Japan/.test(x.de), 'nur ein JP-Team vollständig: Der Kopf sagt nicht mehr, es gebe keins');
  x = lauf({ def: [pk(1, A, 77.3)], atk: [pk(1, [1, ...A.slice(1)], 60)] }, A);
  ok(hat(x, '77.3', '60.0') && ohne(x, '68.7', '38.7') && /erstes Angriffsteam/.test(x.de) && /first attack team/.test(x.en), 'erstes Angriffsteam: kein Mittel aus 77,3 % und 0 %');
  x = lauf({ def: [pk(0, B, 71.9), pk(1, mit(2), 74)] }, B, { wish: [2] });
  ok(x.r.wish.length === 1 && hat(x, '74.0', '71.9') && ohne(x, '145.9'), 'Wunschkarte ohne Termin: 74 statt 71,9 %, nicht 145,9 %');

  // ein JP-Team braucht auch den, der eingewechselt wird: 2 fehlt, 1 kommt
  x = lauf({ gl: [cc(A, 80)], jp: [cc(B, 90, [2, ...B.slice(1)])] }, [...A, ...B]);
  const mitWechsel = lauf({ gl: [cc(A, 80)], jp: [cc(B, 90, [1, ...B.slice(1)])] }, [...A, ...B]);
  ok(f1(x.r.cc.now.v) === '80.0' && f1(mitWechsel.r.cc.now.v) === '80.0' && mitWechsel.r.cc.plan.pick.join() === '1' && f1(mitWechsel.r.cc.plan.v) === '135.0', 'JP-Team zählt erst, wenn auch der Einwechselspieler da ist');

  // Peak: gemessen mit 2 auf der Bank. Gibt es die Karte in Global noch nicht, zählt das Team nicht als vollständig
  const bank = daten({ atk: [pk(1, A, 60), Object.assign(pk(0, B, 82), { e: [], bench: [2] })] }), heuteAtk = O => f1(S.plan(bank, konto(O)).peak.now.atk.v);
  ok(heuteAtk([...A, ...B]) === '60.0' && heuteAtk([...A, ...B, 2]) === '82.0', 'Peak: ein JP-Team zählt erst, wenn auch die Karte auf der Bank da ist, die es hier noch nicht gibt');
  // Noch kein Team: am nächsten dran ist das Team aus Japan, dem eine Karte fehlt, nicht das aus Global, dem drei fehlen
  x = lauf({ gl: [cc(A, 80)], jp: [cc(B, 60)], atk: [pk(1, A, 60), pk(0, B, 70)] }, [...A.slice(3), ...B.slice(1)]);
  const nah = S.overview(daten({ gl: [cc(A, 80)], jp: [cc(B, 60)], atk: [pk(1, A, 60), pk(0, B, 70)] }), 'gl', new Set([...A.slice(3), ...B.slice(1)]), TAG);
  ok(x.r.cc.close[0].r.id === 21 && x.r.cc.close[0].miss.join() === '21' && nah.atk.close[0].miss.join() === '21' && nah.cc.gains[0].id === 21 && /Team rund um K21 \(90\.0 %, dir fehlt K21, gemessen mit Teams aus Japan\)/.test(x.de), 'noch kein Team: Am nächsten dran ist das Team, dem nur eine Karte fehlt, egal aus welcher Liste');

  // Das Banner ist vorbei: 2 gibt es in Global, aber nur die JP-Liste kennt sie. 1 steht erst in den Spieldateien, noch ohne Tag
  const vorbei = daten({ gl: [cc(A, 80)], jp: [cc(mit(2), 66), cc(mit(1), 70)] }), fast = [...A, ...B.slice(1)]; Object.assign(vorbei.rel, { gl: [], chars: [[2, '2026-12-09', '2026-06-12', 1], [1, '', '2026-09-18', 1]] });
  const vw = S.plan(vorbei, konto(fast)).wish, vu = S.overview(vorbei, 'gl', new Set(fast), TAG).cc.gains, zeig = (a, k) => a.map(x => 'K' + x.id + ' +' + f1(x[k])).join(', ') || 'nichts';
  ok(zeig(vw, 'cc') === 'K2 +19.0' && zeig(vu, 'd') === 'K2 +19.0', `Banner vorbei: „falls sie wiederkommen“ ${zeig(vw, 'cc')}, „Für dich“ ${zeig(vu, 'd')}`);

  // Warum "zieh jetzt nichts"? Entweder das Guthaben reicht nicht, oder nichts hilft
  const arm = /reicht dein Guthaben noch nicht/, nichts = /Keine kommende Karte macht dein Team/, geld = dia => ({ res: { diamonds: dia, spTickets: 0, pity: 0 } });
  x = lauf({ def: [pk(1, A, 50), pk(1, [1, ...A.slice(1)], 51)], atk: [pk(1, A, 50)], gl: [cc(A, 80)] }, A, geld(9e6));
  ok(!x.r.peak.plan.pick.length && nichts.test(x.de) && !arm.test(x.de), '9 Millionen Diamanten und nur +1 % in der Abwehr: Es liegt nicht am Guthaben');
  x = lauf({ gl: [cc(A, 80), cc([1, ...A.slice(1)], 95)] }, A, geld(100));
  ok(!x.r.cc.plan.pick.length && x.r.cc.plan.short && arm.test(x.de.split('Peak:')[0]), '100 Diamanten und eine Karte, die 15 % bringt: Es liegt am Guthaben');
  // eine Karte, die beide Listen kennen, macht ein JP-Team vollständig: Sie allein ist der Plan, ohne eine zweite, die nichts beiträgt
  const zwei = daten({ gl: [cc(A, 80), cc([2, ...A.slice(1)], 81)], jp: [cc(mit(2), 66), cc([1, 2, ...B.slice(2)], 40)] });
  zwei.rel.gl.push(['2027-01-07T07:00', '2027-01-21T06:59', 'SP', {}, [2]]);
  const z = S.plan(zwei, konto([...A, ...B.slice(1)]));
  ok(z.cc.plan.pick.join() === '2' && f1(z.cc.plan.v) === '99.0' && f1(z.cands.find(c => c.id === 2).cc) === '19.0', `Karte aus beiden Listen: Plan ${z.cc.plan.pick.map(id => 'K' + id).join(' + ') || 'leer'}, allein +${f1(z.cands.find(c => c.id === 2).cc)}`);
}

// Die neuen Bestteams, hier noch einmal für sich gerechnet: je Boss springt für jede fehlende Karte (die teuerste zuerst) der erste gemessene ein, den das Konto
// hat und dessen Spieler nicht schon im Team steht. Die Verluste malgenommen, dann das Mittel. Ohne Hauptangreifer oder mit einem Platz ohne Ersatz: null
const NT = (D.cc.neu || {}).gl && D.cc.neu.gl.m ? D.cc.neu.gl : null, spieler = id => id ? D.cards[id][0].split(' ')[0] : '-';
const neueT = has => {
  if (!NT || !has(NT.main)) return null; const je = {};
  for (const [o, t] of Object.entries(NT.tabs)) {
    const da = new Set([...t.s, ...t.e, t.li, ...t.bank].filter(has).map(spieler)), wer = {}; let v = 100;
    for (const [id, L] of Object.entries(t.ohne).filter(([id]) => !has(+id)).sort((a, b) => b[1][0][1] - a[1][0][1])) {
      const x = L.find(([w]) => !w || has(w) && !da.has(spieler(w))); if (!x) return null; da.add(spieler(x[0])); wer[id] = x; v *= 1 - x[1] / 100;
    }
    je[o] = { v, wer };
  }
  return { v: Object.values(je).reduce((a, x) => a + x.v, 0) / 4, je };
};

// ---------------------------------------------------------------- 4. Bestteams als Konto, dazu die Karten, die zu einem JP-Team noch fehlen: Kein Plan verspricht mehr, als geht
{
  const mean = a => a.reduce((x, y) => x + y, 0) / a.length, N = NT, je = (x, f) => mean(['r', 'p', 'q', 'b'].map(o => x[9][o] * f(o) / (N ? N.m[o] / 100 : 1)));
  const inGl = x => je(x, o => top[o]), hierGl = x => N ? je(x, () => 1) : x[2];
  const hier = new Set([...D.cc.gl.filter(x => x[1] !== 'L').flatMap(x => [...x[5], ...x[6], x[7]]), ...[...D.peak.def, ...D.peak.atk].filter(t => t.g === 1).flatMap(t => [...t.s, ...(t.e || []), ...(t.bench || []), t.li])]);   // Karten, die in den Global-Listen stehen
  // Unter der Hälfte der Punkte zählt das neue Team nur, wenn auch ein ganzes Team aus den Listen geht
  const best = has => { const L = [...D.cc.gl.filter(x => x[1] !== 'L' && x[5].every(id => !id || has(id))).map(hierGl), ...D.cc.jp.filter(x => x[1] !== 'L' && [...x[5], ...x[6], hier.has(x[7]) ? 0 : x[7]].every(id => !id || has(id))).map(inGl)], n = neueT(has); return Math.max(0, n && (n.v >= 50 || L.length) ? n.v : 0, ...L); };
  const neu = new Set(S.upcoming(D, 'gl', NOW).map(c => c.id)), viel = [], heute = [], satz = [], unnuetz = [], laenge = []; let n = 0, mitJp = 0, ganz = 0;
  const cards = x => [...x[5], ...x[6], x[7]].filter(Boolean);
  // jede Rechnung dauert etwa 0,1 s: darum jedes 9. Bestteam mit jedem 9. JP-Team, das eine kommende Karte braucht
  const G = D.cc.gl.filter(x => x[1] !== 'L').filter((x, i) => i % 9 === 0), JN = D.cc.jp.filter(x => x[1] !== 'L' && x[5].some(id => neu.has(id)));
  for (const [i, T] of G.entries()) for (const J of [null, ...JN.filter((x, k) => k % 9 === i % 9)]) {
    const O = new Set([...cards(T), ...(J ? cards(J).filter(id => !neu.has(id)) : [])]), wer = `${T[0]}+${J && J[0]}`;
    // mit Skill-Stufen, damit auch der Resonanztausch im Text steht
    const sk = new Map([...O].map((id, k) => [id, 4 + (k * 5 + n) % 11])), r = S.plan(D, Object.assign(konto(O, NOW), { sk })), pl = r.cc.plan; n++;
    const kann = best(id => O.has(id) || pl && pl.pick.includes(id)), ist = best(id => O.has(id));
    if (Math.abs(r.cc.now.v - ist) > 0.11 || pl && Math.abs(pl.v - pl.d - ist) > 0.11) heute.push(`${wer}: ${f1(r.cc.now.v)} statt ${f1(ist)}`);
    if (pl && pl.v > kann + 0.11) viel.push(`${wer}: ${f1(pl.v)} statt ${f1(kann)}`);
    if (pl && pl.pick.some(id => r.cands.some(c => c.id === id && c.ccJp))) mitJp++;
    if (pl) pl.pick.forEach(weg => { if (best(id => O.has(id) || id !== weg && pl.pick.includes(id)) > kann - 0.4) unnuetz.push(`${wer}: ${D.cards[weg][0]}`); });
    // jede Zahl hinter "instead of" ist der Stand von heute, keine Siegquote liegt über 100 %
    for (const l of ['de', 'en']) { const k = S.text(D, r, l), g = S.text(D, r, l, 1e9); ganz = Math.max(ganz, g.length); if (k.length > 1900 || !/\nCC: /.test(k) || !/\nPeak: /.test(k) || k.split('  Plan: ').length !== 3) laenge.push(`${wer} ${l}: ${k.length}`); }
    const t = S.text(D, r, 'en'), von = re => [...t.matchAll(re)].map(m => +m[1]), nah = (a, v) => a.every(z => Math.abs(z - v) < 0.051);
    if (!nah(von(/In CC your best team then reaches [\d.]+% instead of ([\d.]+)%/g), r.cc.now.v) || !nah(von(/holds? [\d.]+% instead of ([\d.]+)%/g), r.peak.now.def.v) || !nah(von(/wins [\d.]+% instead of ([\d.]+)%/g), r.peak.now.atk.v)
      || von(/(?:holds|wins) ([\d.]+)%/g).some(z => z > 100) || /undefined|NaN/.test(t)) satz.push(wer);
  }
  // „Für dich“ und „Banner-Wert“: Bestteams aus Japan, denen genau eine Karte fehlt, die es hier gibt, dazu ein Team aus Global
  const anders = [], plan = [], stumm = []; let faelle = 0, ausJp = 0; const holbar = [...hier].filter(id => id && D.cards[id]);
  for (const [i, J] of D.cc.jp.filter(x => x[1] !== 'L').entries()) { if (i % 3) continue;
    const weg = J[5].filter(id => hier.has(id))[i % 5], T = G[i % G.length]; if (!weg) continue;
    const O = new Set([...cards(T), ...cards(J)]); O.delete(weg); const u = S.overview(D, 'gl', O, NOW).cc, r = S.plan(D, konto(O, NOW)), ist = best(id => O.has(id)), wer = `${J[0]} ohne ${weg}`; faelle++;
    if (Math.abs(u.base - ist) > 0.11 || Math.abs(u.base - r.cc.now.v) > 0.001) anders.push(`${wer}: heute ${f1(u.base)} statt ${f1(ist)}`);
    const g = new Map(u.gains.map(x => [x.id, x])); if (u.gains.some(x => x.r.jp)) ausJp++;
    for (const id of holbar) { if (O.has(id)) continue; const d = best(x => x === id || O.has(x)) - ist, x = g.get(id); if (x ? Math.abs(x.d - d) > 0.21 : d > 1.11) anders.push(`${wer}: ${D.cards[id][0]} ${x ? f1(x.d) : 'nichts'} statt ${f1(d)}`); }
    for (const c of r.cands) { const x = g.get(c.id); if (x ? Math.abs(x.d - c.cc) > 0.001 : c.cc >= 1 && !(c.est && c.ccJp)) plan.push(`${wer}: ${D.cards[c.id][0]} ${x ? f1(x.d) : 'nichts'}, im Plan ${f1(c.cc)}`); }
    const erste = u.gains.find(x => D.cards[x.id][1] === 'SP'); if (erste && ![...r.cands, ...r.wish].some(c => c.id === erste.id)) stumm.push(`${wer}: ${D.cards[erste.id][0]} +${f1(erste.d)}`);
  }
  const liste = a => a.length ? ` (${a.length}: ${a.slice(0, 3).join('; ')})` : '';
  ok(!anders.length && faelle > 20 && ausJp > faelle / 3, `„Für dich“ und „Banner-Wert“: ${faelle} Konten, bei ${ausJp} macht eine Karte ein Team aus Japan vollständig, jeder Gewinn stimmt${liste(anders)}`);
  ok(!stumm.length, `die SP-Karte, die am meisten bringt, kennt auch „Worauf sparen?“${liste(stumm)}`);
  // Resonanztausch: jede Karte, die nur die JP-Liste misst, in ihrem eigenen Bestteam
  const pool = new Set(D.swap.SP), nurJp = D.cc.jp.filter(x => pool.has(x[0]) && D.steps.cc.jp[x[0]] && !D.steps.cc.gl[x[0]] && x[5].includes(x[0])), leer = [];
  for (const x of nurJp) { const O = cards(x), frei = D.swap.SP.filter(id => !O.includes(id)).slice(0, 3), r = S.plan(D, Object.assign(konto([...O, ...frei], NOW), { sk: new Map([[x[0], 4], ...frei.map(id => [id, 14])]) })), a = D.steps.cc.jp[x[0]];
    if (Math.max(...a) - a[0] >= 0.1 && !(r.swap.cc || []).some(t => t.to === x[0] && t.d > 0)) leer.push(D.cards[x[0]][0]); }
  ok(nurJp.length > 0 && !leer.length, `Resonanztausch: ${nurJp.length} Karten, die nur die JP-Liste kennt, mit Messwert${liste(leer)}`);
  ok(!plan.length, `und sie nennen für jede Karte denselben Gewinn wie „Worauf sparen?“${liste(plan)}`);
  ok(!viel.length && mitJp > 0, `${n} Konten, ${mitJp} Pläne mit Karten, die es hier noch nicht gibt: keiner verspricht zu viel${liste(viel)}`);
  ok(!unnuetz.length, `kein Banner im Plan, der nichts beiträgt${liste(unnuetz)}`);
  ok(!heute.length, `der Gewinn zählt immer vom besten Team von heute, egal aus welcher Liste${liste(heute)}`);
  ok(!laenge.length && ganz > 2000, `jeder Text passt in eine Discord-Nachricht (höchstens 1.900 Zeichen, ungekürzt bis ${ganz}) und nennt Stand und Plan für CC und Peak${liste(laenge)}`);
  ok(!satz.length, `in jedem Text steht überall derselbe Stand von heute${liste(satz)}`);
}

// ---------------------------------------------------------------- 5. Neue Bestteams, die die Tierliste noch nicht kennt
if ((D.cc.neu || {}).gl && D.cc.neu.gl.m) {
  const N = D.cc.neu.gl, T = C.bestAvg.tabs, name = id => D.cards[id][0], da = new Map(D.rel.chars.map(x => [x[0], x[1]])), alle = Object.keys(D.cards).map(Number).filter(id => !da.has(id) || da.get(id) && da.get(id) <= NOW.toISOString()), stand = (O, now = NOW) => { const u = S.overview(D, 'gl', new Set(O), now).cc, r = S.plan(D, konto(O, now)); return { u, r, v: u.base, g: new Map(u.gains.map(x => [x.id, x.d])) }; };
  ok(['r', 'p', 'q', 'b'].every(o => Math.abs(N.m[o] - 100 * T['b_g_' + o].avg / avg['b_g_' + o]) < 0.06) && Object.values(N.m).every(v => v >= 100 + N.from - 1 && v <= 100 + N.to + 1), `Vorsprung der neuen Teams je Boss: ${JSON.stringify(N.m)} (auf der CC-Seite steht ${N.from} bis ${N.to} %)`);
  const O4 = ['r', 'p', 'q', 'b'], mittel = f => O4.reduce((a, o) => a + f(N.tabs[o]) / 4, 0), verlust = id => mittel(t => (t.ohne[id] || [[0, 0]])[0][1]), karten = [...new Set(O4.flatMap(o => Object.keys(N.tabs[o].ohne).map(Number)))].sort((a, b) => verlust(b) - verlust(a)), figur = id => C.chars.find(c => c.id === id).name.replace(/\s*\(.*\)\s*$/, '').trim();
  ok(O4.every(o => { const t = N.tabs[o], B = D.cc.best[t.k]; return t.k === 'b_g_' + o && t.s.join() === B.s.join() && t.li === B.li && [...new Set(B.s.concat(B.li, B.bench))].sort().join() === Object.keys(t.ohne).map(Number).sort().join() && t.ohne[N.main][0][1] > 30; }) && karten[0] === N.main,
    `die vier neuen Teams stehen so da wie auf der CC-Seite, je Karte mit Verlust und Ersatz. Im Mittel: ${karten.map(id => name(id) + ' ' + f1(verlust(id))).join(', ')}`);
  // Je Platz eine Liste, der beste zuerst, keiner ist schon im Team, und ein R-Spieler (oder ein leerer Platz auf der Bank) ist immer dabei: Auch ohne weitere SP steht eine Zahl da
  const krumm = O4.flatMap(o => { const t = N.tabs[o], im = [...new Set([...t.s, ...t.e, t.li, ...t.bank])]; return Object.entries(t.ohne).filter(([id, L]) => +id !== N.main && !(L.length > 3 && L.every(([w, v], i) => v >= 0 && (!i || v >= L[i - 1][1]) && (!w || D.cards[w] && im.every(x => x === +id || figur(x) !== figur(w)))) && L.some(([w]) => !w || D.cards[w][1] === 'R'))).map(([id]) => o + ' ' + name(id)); });
  ok(!krumm.length, `für jeden der ${O4.reduce((a, o) => a + Object.keys(N.tabs[o].ohne).length - 1, 0)} Plätze mindestens vier gemessene Ersatzspieler, darunter immer einer, den jeder hat${krumm.length ? ' – ' + krumm.join(', ') : ''}`);
  const voll = stand(alle); ok(Math.abs(voll.v - 100) < 0.01 && voll.u.best.neu && !voll.u.gains.length, `alle ${alle.length} Karten, die es in Global gibt: ${f1(voll.v)} % des stärksten Teams, keine Karte bringt noch etwas`);
  const mies = []; for (const id of karten.slice(1)) { const x = stand(alle.filter(y => y !== id)), soll = 100 - verlust(id);   // das beste Team der Tierliste kann ohne die Karte schon besser sein
    if (x.u.best.neu ? Math.abs(x.v - soll) > 0.06 : x.v < soll) mies.push(`${name(id)}: ${f1(x.v)} % statt ${f1(soll)}`); const g = 100 - x.v; if (g >= 1 && Math.abs((x.g.get(id) || 0) - g) > 0.06) mies.push(`${name(id)}: ${f1(x.v)} %, Gewinn ${x.g.get(id)}`); }
  ok(!mies.length, `fehlt eine einzelne Karte, nennt „Für dich“ sie mit ihrem Wert${mies.length ? ' – ' + mies.join('; ') : ''}`);
  // ohne den Hauptangreifer zählen die Teams der Tierliste, gemessen an den neuen: das beste davon macht 100 / 115 = 87 %
  const alt = stand(alle.filter(id => id !== N.main)), vor = Math.max(...D.cc.gl.filter(x => !x[5].includes(N.main)).map(x => x[2])); ok(alt.v < vor && alt.v > 100 * vor / (N.to + 105) && !alt.u.best.neu && Math.abs(alt.g.get(N.main) - (100 - alt.v)) < 0.06, `ohne ${name(N.main)} nur die Teams der Tierliste: ${f1(alt.v)} % statt ${f1(vor)} %, mit ihm wieder 100 %`);
  // Es fehlen zufällig zwei bis neun Karten: je Boss die Verluste malgenommen, eine Karte mehr macht nie schlechter, und im gezeigten Team steht kein Spieler doppelt
  let w = 7; const zuf = n => (w = (w * 48271) % 2147483647) % n, falsch = [], ersatz = new Set(); let bis = 0, gezeigt = 0;
  for (let i = 0; i < 80; i++) {   // jedes zweite Konto kennt dazu nur einen Teil der übrigen SP und SSR: Dort springt oft erst der zweite oder dritte ein
    const weg = new Set(); while (weg.size < 2 + i % 8) weg.add(i % 3 ? karten[1 + zuf(karten.length - 1)] : alle[zuf(alle.length)]); if (i % 2) alle.forEach(id => { if (!karten.includes(id) && /^(SP|UR|SSR)$/.test(D.cards[id][1]) && zuf(10) < 7) weg.add(id); }); weg.delete(N.main);
    const O = new Set(alle.filter(id => !weg.has(id))), soll = neueT(id => O.has(id)), u = S.overview(D, 'gl', O, NOW).cc, r = u.best, wer = [...weg].filter(id => karten.includes(id)).map(name).join(', ') + ` (Konto ${i})`; if (!r || !r.neu) { if (soll && soll.v >= 50 && !(r && r.v >= soll.v - 0.01)) falsch.push(`${wer}: neues Team mit ${f1(soll.v)} % fehlt`); continue; } gezeigt++;
    if (!soll || Math.abs(r.v - soll.v) > 0.01) falsch.push(`${wer}: ${f1(r.v)} statt ${soll ? f1(soll.v) : 'keins'}`); if (!soll) continue;
    const kostet = id => O4.reduce((a, o) => a + ((soll.je[o].wer[id] || [0, 0])[1]) / 4, 0), fehlt = karten.filter(id => kostet(id) >= 1).sort((a, b) => kostet(b) - kostet(a)); bis = Math.max(bis, fehlt.length);
    if (r.fehlt.map(id => f1(kostet(id))).join() !== fehlt.map(id => f1(kostet(id))).join() || r.fehlt.some(id => O.has(id))) falsch.push(`${wer}: als fehlend genannt ${r.fehlt.map(name)} statt ${fehlt.map(name)}`);
    for (const o of O4) { const t = S.gegen(r, o), da = [...new Set(t.s.concat(t.e, t.li, t.bank))]; Object.values(t.statt).filter(Boolean).forEach(id => ersatz.add(id));
      if (da.some(id => !O.has(id)) || new Set(da.map(figur)).size < da.length) falsch.push(`${wer}, ${o}: jemand fehlt oder steht doppelt (${da.map(name)})`); if (t.best[0] !== o || Object.keys(t.statt).length !== Object.keys(soll.je[o].wer).length || Object.entries(t.statt).some(([a, b]) => b !== soll.je[o].wer[a][0])) falsch.push(`${wer}, ${o}: Ersatz ${JSON.stringify(t.statt)}`); }
    if ([u.near, u.close].some(L => L.filter(x => x.neu).length > 1)) falsch.push(`${wer}: das neue Team steht mehrmals in einer Liste`);
    const plus = [...weg][0], v2 = S.overview(D, 'gl', new Set([...O, plus]), NOW).cc.base; if (v2 < u.base - 0.001) falsch.push(`${wer}: mit ${name(plus)} schlechter`);
  }
  ok(!falsch.length && gezeigt > 25 && bis > 3 && ersatz.size > 15, `${gezeigt} Konten mit bis zu ${bis} fehlenden Karten: Wert, Ersatz (${ersatz.size} verschiedene) und Hinweis stimmen, das Team besteht nur aus eigenen Karten${falsch.length ? ' – ' + falsch.slice(0, 4).join('; ') : ''}`);
  // Mit dem Hauptangreifer allein und sonst einfachen Karten ist es nicht mehr dieses Team (gespielt sind es 6 % der Punkte): keine Zahl, sondern was als Nächstes fehlt
  { const O = alle.filter(id => id === N.main || /^(SR|R)$/.test(D.cards[id][1])), n = neueT(id => O.includes(id)), u = stand(O).u; ok(n && n.v < 50 && !u.best && u.base === 0 && u.close.length > 0 && u.close.filter(x => x.neu).length < 2, `nur ${name(N.main)} und SR/R: rechnerisch ${n && f1(n.v)} %, darum steht das neue Team nicht als deins da, sondern was dir dafür fehlt`); }
  { const O = new Set(alle.filter(id => ![5205, 5102].includes(id))), r = S.plan(D, konto([...O], NOW)), de = S.text(D, r, 'de'), en = S.text(D, r, 'en'); ok(/rund um Korai WS, noch ohne Shirabu BB und Sugawara AS\)/.test(de) && /around Korai WS, still without Shirabu BB and Sugawara AS\)/.test(en), 'der Text für den Bot sagt, was vom neuen Bestteam noch fehlt'); }
  ok(S.plan(Object.assign({}, D, { cc: Object.assign({}, D.cc, { neu: undefined }) }), konto(alle, NOW)).cc.now.v > 99, 'eine Datendatei ohne die neuen Teams rechnet wie vorher');
}
console.log(bad ? `\n${bad} Fehler` : '\nAlles ok'); process.exit(bad ? 1 : 0);
