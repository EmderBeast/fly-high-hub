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
   - In Global zählt nur, was es dort schon gibt (24.12.2026): Mit allen Karten, auch denen nur aus Japan, standen „Für dich“ und die Startseite bei 707 statt 393 Mio
   - Teams mit Ersatz (24.12.2026, tools/me/teams.json): 100 % ist das Bestteam von heute, nicht das der Tierliste. Vorher standen mit allen Karten 100,4 % da, mit drei
     Vierteln der SP- und UR-Karten 75 %, mit der Hälfte 0 %, und Yaku (Fireworks Festival) kam nirgends vor, obwohl sie in allen vier Bestteams spielt. Peak genauso, dort zählt ein
     Verlust am Punktabstand, und in Global steht in keinem Team jemand, den es dort nicht gibt (Nakashima)
   - Neue Regeln im Simulator (24.12.2026) ändern die Punkte aller Teams, aber keinen Prozentwert. Ein neues Bestteam schiebt die gemessenen Teams genau um seinen Vorsprung nach unten, auch wenn
     beides zugleich kommt. Eine Probe mit den Punkten der nächsten Fassung hatte das beste Team mit 109 bis 113 % gezeigt */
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
const L = require('./lib.cjs'), C = L.cc(require('../cc-seite.cjs')(rd)), avg = L.listAvg(C), top = D.cc.jpTop || {}, neu = Object.keys(C.tl3.base).filter(g => L.listNew(C, g));
ok(['r', 'p', 'q', 'b'].every(o => Math.abs(top[o] - avg['b_jp_' + o] / avg['b_g_' + o]) < 0.001), `Punkte JP : Global je Gegner ${JSON.stringify(top)}, mit den Bestteams der Tierliste`);
ok(neu.every(g => D.cc.neu && D.cc.neu[g] && D.cc.neu[g].to > 0) && Object.keys(D.cc.neu || {}).every(g => neu.includes(g)), neu.length ? `neuere Bestteams seit der Tierliste: ${JSON.stringify(D.cc.neu)}` : 'Tierliste und Bestteams gehören zusammen');
const kopie = (f, von = C) => { const X = JSON.parse(JSON.stringify(von)); f(X); return X; }, gleich = (a, b) => Object.keys(b).every(k => Math.abs(a[k] / b[k] - 1) < 1e-5);
// ein neues Global-Bestteam darf die JP-Karten nicht abwerten: Die Global-Liste zählt weiter in Prozent des Teams davor
{ const B = C.tl3.base.gl, mach = (neuV, avgV, ver = C.bestAvg.ver) => kopie(X => { X.tl3.neu.gl = { ver, date: '1.1.2027', from: 5, to: 9, v: {}, avg: {} };
    for (const k in B) { X.bestAvg.tabs[k].v = B[k] + 2; X.bestAvg.tabs[k].avg = avg[k] * 1.5; X.tl3.neu.gl.v[k] = B[k] + neuV; X.tl3.neu.gl.avg[k] = [B[k] + avgV, avg[k]]; } });
  const wirft = (X, davor = {}) => { try { L.listAvg(X, davor); return false; } catch (e) { return /TL3_NEW\.gl/.test(e.message); } }, ohne = mach(2, 0); delete ohne.tl3.neu.gl;
  ok(gleich(L.listAvg(mach(2, 0), {}), avg), 'ein neues Bestteam ändert die Umrechnung nicht, solange die Tierliste noch mit dem alten rechnet');
  ok(wirft(ohne) && wirft(mach(1, 0)) && wirft(mach(2, -1)), 'fehlt TL3_NEW oder gehört es zu anderen Fassungen, bricht der Bau ab, statt still falsch zu rechnen');
  ok(wirft(mach(2, 0, '')) && wirft(mach(2, 0, '1.0.0')) && !wirft(mach(2, 0, '1.0.0'), L.davorHeute(mach(2, 0), {})), 'genauso, wenn die Teams davor mit anderen Regeln gemessen sind als die neuen und der Anteil nicht gemerkt ist'); }
// Neue Regeln im Simulator (24.12.2026, 4.63.327 nahm den Global-Teams rund ein Zehntel): Dieselben Teams machen andere Punkte, kein Prozentwert darf sich dadurch bewegen
{ const TM = JSON.parse(rd('tools/me/teams.json')), T = C.bestAvg.tabs, KS = Object.keys(T), BASIS = Object.assign({}, ...Object.values(C.tl3.base)), aelter = KS.filter(k => BASIS[k] && BASIS[k] !== T[k].v), je = f => Object.fromEntries(KS.map((k, i) => [k, f(k, i)]));
  const regeln = (f, ver = '9.9.9', von = C) => kopie(X => { X.bestAvg.ver = ver; KS.forEach((k, i) => { X.bestAvg.tabs[k].avg *= f(k, i); }); }, von), anteil = (X, davor = TM.davor) => { const a = L.listAvg(X, davor); return je(k => a[k] / X.bestAvg.tabs[k].avg); }, tief = regeln((k, i) => 0.88 + 0.02 * i), R0 = L.rutsch(C, TM), R1 = L.rutsch(tief, TM), bekannt = KS.filter(k => !R0.offen.includes(k));
  const falsch = TM.cc.filter(t => T[t.q] && (TM.stand || {})[t.q] === T[t.q].v).filter(t => { const b = C.best[t.q]; return JSON.stringify([b.s, b.li, b.bench, b.subs.map(u => [u.r, u.out, u.in])]) !== JSON.stringify([t.s, t.li, t.b, t.u]); });
  ok(KS.every(k => TM.stand[k] > 0 && TM.avg[k] > 0) && !falsch.length, `die Grundteams wissen, neben welchem Bestteam sie gemessen sind${R0.neu.length ? ` (${R0.neu.join(', ')} ist inzwischen neuer)` : ''}${falsch.length ? ' FALSCH: ' + falsch.map(t => t.k) : ''}`);
  ok(aelter.every(k => ((TM.davor || {})[k] || []).some(d => d[0] === BASIS[k] && d[1] === T[k].v && d[2] > 0 && d[2] <= 1)), `gemerkt ist, wie viel die Teams davor neben den neuen schaffen (${aelter.join(', ') || 'keins ist neuer als die Tierliste'}; sonst: node tools/me/grundteams.cjs davor)`);
  ok(gleich(anteil(tief), anteil(C)) && bekannt.every(k => R1.teil[k] === R0.teil[k]) && KS.every((k, i) => !R0.regel[k] || Math.abs(R1.regel[k] / R0.regel[k] - 0.88 - 0.02 * i) < 1e-9), 'neue Regeln, dieselben Teams: 100 % bleiben 100 %, auch die Tierliste zählt wie vorher');
  // Sind die Teams davor mit den neuen Regeln nachgemessen, zählen ihre Punkte selbst, und so werden sie auch gemerkt
  const frisch = regeln(() => 0.9); for (const N of Object.values(frisch.tl3.neu)) { N.ver = '9.9.9'; for (const k in N.avg) N.avg[k][1] = 0.8 * avg[k]; }
  ok(gleich(anteil(frisch), je(k => anteil(C)[k] * (aelter.includes(k) ? 0.8 / 0.9 : 1))) && gleich(anteil(tief, L.davorHeute(frisch, TM)), anteil(frisch)), 'nachgemessene Teams davor zählen mit ihren eigenen Punkten');
  // Ein neues Bestteam (hier dieselben Spieler, nur die Taktik ist anders: Es zählt die Fassung des Reiters) und neue Regeln zugleich
  const neues = (besser, regel, ver = '9.9.9') => { const X = regeln(() => besser * regel), N = { ver, v: je(k => T[k].v + 1), avg: je(k => [BASIS[k], regel * avg[k]]) }; for (const k of KS) X.bestAvg.tabs[k].v++; X.tl3.neu = { gl: N, jp: N }; return X; };
  const mal = f => Object.fromEntries(bekannt.map(k => [k, R0.teil[k] * f])), X = neues(1.25, 0.9), a = L.rutsch(X, TM), b = L.rutsch(neues(0.8, 1), TM), c = L.rutsch(neues(1.25, 0.9, ''), TM), M1 = Object.assign({}, TM, { davor: L.davorHeute(X, TM) }), d = L.rutsch(neues(1.25, 0.7, '1.0.0'), M1);
  ok(gleich(a.teil, mal(0.8)) && a.offen.join() === R0.offen.join() && a.neu.length === KS.length, 'ein neues Bestteam, das 25 % stärker ist, macht aus 100 % 80, auch wenn neue Regeln zugleich allen ein Zehntel nehmen');
  ok(gleich(d.teil, mal(0.8)), 'gemerkt gilt das auch noch, wenn danach wieder neue Regeln kommen');
  // Danach rechnet die Tierliste mit diesem Team, und es kommt noch eins, 10 % stärker: Von den Grundteams bis dahin sind es zwei Schritte
  const Y = kopie(Y => { const t = Y.bestAvg.tabs; for (const B of Object.values(Y.tl3.base)) for (const k in B) B[k] = t[k].v; Y.tl3.neu.gl.avg = je(k => [t[k].v, t[k].avg]); for (const k of KS) { t[k].v++; t[k].avg *= 1.1; Y.tl3.neu.gl.v[k]++; } Y.tl3.neu.jp = Y.tl3.neu.gl; }, X), M2 = Object.assign({}, M1, { davor: L.davorHeute(Y, M1) });
  ok(gleich(L.rutsch(Y, M1).teil, mal(0.8 / 1.1)) && gleich(L.rutsch(regeln(() => 0.9, '9.9.10', Y), M2).teil, mal(0.8 / 1.1)), 'zwei neue Bestteams nacheinander, dazwischen eine neue Tierliste: Beide Schritte zählen');
  ok(KS.every(k => b.teil[k] <= 1) && c.offen.length === KS.length, 'nie mehr als 100 %, und hat niemand beide Teams mit denselben Regeln gemessen, sagt der Bau es'); }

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
  // Eine Karte macht beide ersten Peak-Teams voll: zwei saubere Satzteile („which holds 38 %, and your first attack team, which wins 52.4 %“)
  x = lauf({ def: [pk(1, mit(1), 38)], atk: [pk(1, mit(1), 52.4)] }, B);
  ok(/erstes Abwehrteam vollständig, es hält 38.0 %, und dein erstes Angriffsteam auch, es gewinnt 52.4 %/.test(x.de) && /completes your first defense team, which holds 38.0%, and your first attack team, which wins 52.4%/.test(x.en), 'beide ersten Peak-Teams mit einer Karte: ein Satz', x.en);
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

// ---------------------------------------------------------------- 4. Bestteams als Konto, dazu die Karten, die zu einem JP-Team noch fehlen: Kein Plan verspricht mehr, als geht. Hier zählen
// nur die Listen (wie mit einer alten Datendatei), die Teams mit Ersatz kommen danach
{
  const alleDaten = D, { teams, ers, skala, ...ccListen } = alleDaten.cc, { ersatz, ...pkListen } = alleDaten.peak; { const D = Object.assign({}, alleDaten, { cc: ccListen, peak: pkListen });
  const mean = a => a.reduce((x, y) => x + y, 0) / a.length, inGl = x => mean(['r', 'p', 'q', 'b'].map(o => x[9][o] * top[o]));
  const hier = new Set([...D.cc.gl.filter(x => x[1] !== 'L').flatMap(x => [...x[5], ...x[6], x[7]]), ...[...D.peak.def, ...D.peak.atk].filter(t => t.g === 1).flatMap(t => [...t.s, ...(t.e || []), ...(t.bench || []), t.li])]);   // Karten, die in den Global-Listen stehen
  const best = has => Math.max(0, ...D.cc.gl.filter(x => x[1] !== 'L' && x[5].every(id => !id || has(id))).map(x => Math.min(100, x[2])), ...D.cc.jp.filter(x => x[1] !== 'L' && [...x[5], ...x[6], hier.has(x[7]) ? 0 : x[7]].every(id => !id || has(id))).map(inGl));
  const neu = new Set(S.upcoming(D, 'gl', NOW).map(c => c.id)), viel = [], heute = [], satz = [], unnuetz = [], laenge = []; let n = 0, mitJp = 0, ganz = 0;
  const cards = x => [...x[5], ...x[6], x[7]].filter(Boolean);
  // Was es in Global noch nicht gibt, zählt dort nicht mit (Teil 6). Hier geht es um die Umrechnung, darum gilt alles, was das Konto hat, als erschienen
  const alsDa = O => Object.assign({}, D, { rel: Object.assign({}, D.rel, { chars: D.rel.chars.map(x => (O.has(x[0]) ? [x[0], '2026-01-01', x[2], x[3]] : x)) }) });
  // jede Rechnung dauert etwa 0,1 s: darum jedes 9. Bestteam mit jedem 9. JP-Team, das eine kommende Karte braucht
  const G = D.cc.gl.filter(x => x[1] !== 'L').filter((x, i) => i % 9 === 0), JN = D.cc.jp.filter(x => x[1] !== 'L' && x[5].some(id => neu.has(id)));
  for (const [i, T] of G.entries()) for (const J of [null, ...JN.filter((x, k) => k % 9 === i % 9)]) {
    const O = new Set([...cards(T), ...(J ? cards(J).filter(id => !neu.has(id)) : [])]), wer = `${T[0]}+${J && J[0]}`, E = alsDa(O);
    // mit Skill-Stufen, damit auch der Resonanztausch im Text steht
    const sk = new Map([...O].map((id, k) => [id, 4 + (k * 5 + n) % 11])), r = S.plan(E, Object.assign(konto(O, NOW), { sk })), pl = r.cc.plan; n++;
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
  // Vorschlagen darf Global nur Karten, die es hier gibt oder deren Banner feststeht. Nakashima steht auch in Global in alten Teams der Peak-Meta, hatte hier aber nie ein Banner
  const tag = new Map(D.rel.chars.map(x => [x[0], x[1]])), t0 = NOW.toISOString().slice(0, 16), kommt = new Set(D.rel.gl.filter(b => b[1] >= t0).flatMap(b => b[4])), darf = id => !tag.has(id) || !!tag.get(id) && tag.get(id) <= t0 || kommt.has(id);
  const anders = [], plan = [], stumm = []; let faelle = 0, ausJp = 0; const holbar = [...hier].filter(id => id && D.cards[id] && darf(id));
  for (const [i, J] of D.cc.jp.filter(x => x[1] !== 'L').entries()) { if (i % 3) continue;
    const weg = J[5].filter(id => hier.has(id))[i % 5], T = G[i % G.length]; if (!weg) continue;
    const O = new Set([...cards(T), ...cards(J)]); O.delete(weg); const E = alsDa(O), u = S.overview(E, 'gl', O, NOW).cc, r = S.plan(E, konto(O, NOW)), ist = best(id => O.has(id)), wer = `${J[0]} ohne ${weg}`; faelle++;
    if (Math.abs(u.base - ist) > 0.11 || Math.abs(u.base - r.cc.now.v) > 0.001) anders.push(`${wer}: heute ${f1(u.base)} statt ${f1(ist)}`);
    const g = new Map(u.gains.map(x => [x.id, x])); if (u.gains.some(x => x.r.jp)) ausJp++; for (const x of u.gains) if (!darf(x.id)) anders.push(`${wer}: rät zu ${D.cards[x.id][0]}, den es hier nicht gibt`);
    for (const id of holbar) { if (O.has(id)) continue; const d = best(x => x === id || O.has(x)) - ist, x = g.get(id); if (x ? Math.abs(x.d - d) > 0.21 : d > 1.11) anders.push(`${wer}: ${D.cards[id][0]} ${x ? f1(x.d) : 'nichts'} statt ${f1(d)}`); }
    for (const c of r.cands) { const x = g.get(c.id); if (x ? Math.abs(x.d - c.cc) > 0.001 : c.cc >= 1 && !(c.est && c.ccJp)) plan.push(`${wer}: ${D.cards[c.id][0]} ${x ? f1(x.d) : 'nichts'}, im Plan ${f1(c.cc)}`); }
    const erste = u.gains.find(x => D.cards[x.id][1] === 'SP'); if (erste && ![...r.cands, ...r.wish].some(c => c.id === erste.id)) stumm.push(`${wer}: ${D.cards[erste.id][0]} +${f1(erste.d)}`);
  }
  const liste = a => a.length ? ` (${a.length}: ${a.slice(0, 3).join('; ')})` : '';
  ok(!anders.length && faelle > 20 && ausJp > faelle / 3, `„Für dich“ und „Banner-Wert“: ${faelle} Konten, bei ${ausJp} macht eine Karte ein Team aus Japan vollständig, jeder Gewinn stimmt${liste(anders)}`);
  ok(!stumm.length, `die SP-Karte, die am meisten bringt, kennt auch „Worauf sparen?“${liste(stumm)}`);
  // Resonanztausch: jede Karte, die nur die JP-Liste misst, in ihrem eigenen Bestteam
  const pool = new Set(D.swap.SP), nurJp = D.cc.jp.filter(x => pool.has(x[0]) && D.steps.cc.jp[x[0]] && !D.steps.cc.gl[x[0]] && x[5].includes(x[0])), leer = [];
  for (const x of nurJp) { const O = cards(x), frei = D.swap.SP.filter(id => !O.includes(id)).slice(0, 3), r = S.plan(alsDa(new Set([...O, ...frei])), Object.assign(konto([...O, ...frei], NOW), { sk: new Map([[x[0], 4], ...frei.map(id => [id, 14])]) })), a = D.steps.cc.jp[x[0]];
    if (Math.max(...a) - a[0] >= 0.1 && !(r.swap.cc || []).some(t => t.to === x[0] && t.d > 0)) leer.push(D.cards[x[0]][0]); }
  ok(nurJp.length > 0 && !leer.length, `Resonanztausch: ${nurJp.length} Karten, die nur die JP-Liste kennt, mit Messwert${liste(leer)}`);
  ok(!plan.length, `und sie nennen für jede Karte denselben Gewinn wie „Worauf sparen?“${liste(plan)}`);
  ok(!viel.length && mitJp > 0, `${n} Konten, ${mitJp} Pläne mit Karten, die es hier noch nicht gibt: keiner verspricht zu viel${liste(viel)}`);
  ok(!unnuetz.length, `kein Banner im Plan, der nichts beiträgt${liste(unnuetz)}`);
  ok(!heute.length, `der Gewinn zählt immer vom besten Team von heute, egal aus welcher Liste${liste(heute)}`);
  ok(!laenge.length && ganz > 2000, `jeder Text passt in eine Discord-Nachricht (höchstens 1.900 Zeichen, ungekürzt bis ${ganz}) und nennt Stand und Plan für CC und Peak${liste(laenge)}`);
  ok(!satz.length, `in jedem Text steht überall derselbe Stand von heute${liste(satz)}`);
} }

// ---------------------------------------------------------------- 5. Teams mit Ersatz
if ((D.cc.teams || []).length) {
  const GT = D.cc.teams, PE = D.peak.ersatz || {}, PT = PE.teams || [], ALLE = GT.concat(PT), OP = ['r', 'p', 'q', 'b'], heute = C.bestAvg.tabs, name = id => id ? D.cards[id][0] : 'leer', figur = new Map(C.chars.map(c => [c.id, c.name.replace(/\s*\(.*\)\s*$/, '').trim()])), liste = a => a.length ? ` (${a.length}: ${a.slice(0, 3).join('; ')})` : '';
  const alle = t => [...new Set([...t.s, ...t.b, t.li, ...(t.u || []).map(u => u[2])].filter(Boolean))], ers = (t, id) => { const a = t.al[id] || [], l = []; for (let i = 0; i < a.length; i += 2) l.push([a[i], a[i + 1]]); return l; }, feld = (t, id) => t.a && (t.s.includes(id) || id === t.li), basis = id => /^(R|N)$/.test(D.cards[id][1]);
  for (const [reg, g] of [['gl', 'g'], ['jp', 'jp']]) {
    const l = OP.filter(o => { const t = GT.find(t => t.q === `b_${g}_${o}`), B = D.cc.best[`b_${g}_${o}`]; return t && t.o === o && t[reg === 'jp' ? 'j' : 'v'] === 100 && t.s.join() === B.s.join() && t.li === B.li && (t.u || []).map(u => u[2]).sort().join() === (B.subs || []).map(u => u.in).sort().join(); });
    ok(l.length === 4, `${reg === 'jp' ? 'Japan' : 'Global'}: die vier Bestteams stehen so da wie auf der CC-Seite und sind 100 %${l.length < 4 ? ' – nur ' + l.join(', ') : ''}`);
    ok(OP.every(o => Math.abs(D.cc.skala[reg][o] - avg[`b_${g}_${o}`] / heute[`b_${g}_${o}`].avg) < 1e-3), `${reg === 'jp' ? 'Japan' : 'Global'}: Die Tierliste zählt am Bestteam von heute (${JSON.stringify(D.cc.skala[reg])})`);
  }
  // Die Seite erkennt am ersten Wort des Kurznamens, ob zwei Karten dieselbe Person sind
  const wort = new Map(), krumm = []; for (const id of Object.keys(D.cards).map(Number)) { if (!figur.has(id)) continue; const w = name(id).split(' ')[0]; if (wort.has(w) && wort.get(w) !== figur.get(id)) krumm.push(`${w}: ${wort.get(w)} und ${figur.get(id)}`); wort.set(w, figur.get(id)); }
  { const f = new Map(); wort.forEach((p, w) => { if (f.has(p)) krumm.push(`${p}: ${f.get(p)} und ${w}`); f.set(p, w); }); } ok(!krumm.length, `jede Person hat genau einen Rufnamen (${wort.size})${liste(krumm)}`);
  // Je Platz eine Liste, der beste zuerst, niemand steht schon im Team, und am Ende einer, den jeder hat, oder der leere Platz auf der Bank
  const schief = ALLE.flatMap(t => { const im = alle(t), nr = ALLE.indexOf(t); return im.flatMap(id => { const l = ers(t, id), f = !l.length ? 'kein Ersatz' : l.some((x, i) => i && x[1] > l[i - 1][1]) ? 'nicht sortiert' : l.some(([w]) => w && im.some(y => y !== id && figur.get(y) === figur.get(w))) ? 'schon im Team' : !l.some(([w]) => !w || basis(w)) ? 'keiner, den jeder hat' : ''; return f ? [`Team ${nr} ${name(id)}: ${f}`] : []; }); });
  ok(!schief.length, `${GT.length} Teams in CC und ${PT.length} in Peak, ${ALLE.reduce((a, t) => a + alle(t).length, 0)} Plätze: überall gemessener Ersatz, der beste zuerst, darunter einer, den jeder hat${liste(schief)}`);

  // Was mehrere Fehlende zusammen kosten (z), steht bei jedem Peak-Team dabei, und jedes Paar gehört zum Team. Das Lernen selbst an 240 erfundenen Konten, deren Werte bekannt sind
  const fremdePaare = ALLE.flatMap(t => Object.keys(t.z || {}).filter(k => k !== 'n' && !(k.split(',').length === 2 && k.split(',').every(id => alle(t).includes(+id)))).map(k => `Team ${ALLE.indexOf(t)}: ${k}`)), paare = PT.reduce((a, t) => a + Object.keys(t.z || {}).length, 0);
  ok(PT.length > 0 && PT.every(t => t.z) && !fremdePaare.length, `Peak: bei jedem Team steht, welche Fehlenden zusammen mehr oder weniger kosten (${paare} Werte)${liste(fremdePaare)}`);
  { let z = 5; const zuf = () => (z = z * 48271 % 2147483647) / 2147483647, ids = Array.from({ length: 11 }, (_, i) => 5001 + i), K = []; while (K.length < 240) { const weg = ids.filter(() => zuf() < 0.4), hat = (a, b) => weg.includes(a) && weg.includes(b); if (weg.length > 1) K.push([weg, -0.2 * (weg.length - 1) - (hat(5002, 5007) ? 1 : 0) + (hat(5003, 5004) ? 0.8 : 0) + (zuf() + zuf() + zuf() - 1.5) * 0.8]); }
    const { n, '5002,5007': a, '5003,5004': b, ...rest } = require(path.join(ROOT, 'tools/me/grundteams.cjs')).lerne(K), sonst = Math.max(0, ...Object.values(rest).map(Math.abs)); ok(Math.abs(n + 20) < 6 && a < -50 && a > -110 && b > 40 && b < 90 && sonst < 25, `das Lernen findet in 240 erfundenen Konten die drei Werte wieder, die drinstecken, die Paare absichtlich vorsichtig (${n} statt -20, ${a} statt -100, ${b} statt 80, sonst höchstens ${f1(sonst)})`); }

  // Noch einmal gerechnet, ohne die Abkürzungen aus me/sparen.js: je Boss jedes Team mit jeder Verteilung des Ersatzes, die Verluste malgenommen (bei n Fehlenden hoch ers[n-1],
  // wo Paare gemessen sind, mit ihnen: jede Teilmenge der Fehlenden einzeln zusammengezählt, die teuerste zählt, und dafür jede Verteilung, die noch besser sein kann als die beste bisher)
  // Per-boss scores may come from different lineups. Only count the weeks played by these exact starters and substitutes.
  const hoch = D.cc.ers || [1], sk = D.cc.skala.gl, listen = [...D.cc.gl.map(x => [x, 1]), ...D.cc.jp.map(x => [x, 0])].filter(x => x[0][1] !== 'L').map(([x, hier]) => ({ ids: [...new Set([...x[5], ...x[6], x[7], ...(x[10] || [])].filter(Boolean))], hier, v: o => !Array.from(x[11] || String(x[4] || '').slice(0, 1)).includes(o) ? 0 : hier ? Math.min(100, (x[9][o] || 0) * sk[o]) : (x[9][o] || 0) * sk[o] * top[o] }));
  const inHier = new Set(listen.filter(l => l.hier).flatMap(l => l.ids).concat(D.peak.def.concat(D.peak.atk).filter(t => t.g === 1).flatMap(t => [...t.s, ...(t.e || []), ...(t.bench || []), t.li])));
  // Teams mit kommenden Karten (n = wie viel jede davon ausmacht) sind hochgerechnet (v), gemessen ist weniger (r). Der Aufschlag gehört anteilig den neuen Karten, die man hat. Ohne eine
  // einzige neue zählt das Team nicht
  const wertVon = (t, weg) => { if (!t.n) return t.v; const g = f => Object.entries(t.n).reduce((a, [id, x]) => a + (f(+id) ? x : 0), 0), teil = g(id => weg.includes(id)) / g(() => true), v = Math.pow(t.v, 1 - teil) * Math.pow(t.r || t.v, teil); return teil === 1 ? 0 : v; };
  // Das Einsteiger-Team je Boss-Typ (a) nimmt auf dem Feld und als Libero jeden, der nicht schon darin steht: vier Fünftel vom letzten gemessenen
  const JEDEN = new Map(), jeden = (t, id) => { if (!feld(t, id)) return ers(t, id); const k = t.al[id]; if (!JEDEN.has(k)) { const l = ers(t, id), im = new Set(alle(t).map(x => figur.get(x))), d = 100 * (0.8 * (1 + Math.min(...l.map(x => Math.min(0, x[1]))) / 100) - 1); JEDEN.set(k, l.concat(Object.keys(D.cards).map(Number).filter(c => !l.some(x => x[0] === c) && !im.has(figur.get(c)) && (D.cards[c][2] === 'Li') === (id === t.li)).map(c => [c, d]))); } return JEDEN.get(k); };
  const zusammen = (t, weg, f) => { const k = f.map(x => -Math.log(Math.max(1e-9, x))), S = new Float64Array(1 << weg.length); let best = 0;
    for (let m = 1; m < S.length; m++) { const i = 31 - Math.clz32(m), r = m & ~(1 << i); let s = S[r] + k[i]; if (r) s -= (t.z.n || 0) / 100; for (let j = 0; j < i; j++) if (r >> j & 1) s -= (t.z[Math.min(weg[i], weg[j]) + ',' + Math.max(weg[i], weg[j])] || 0) / 100; S[m] = s; best = Math.max(best, s); } return best; };
  const ersatz = (T, best, has, hoch, mal) => {
    for (const t of T) { if (!(t.v > best)) continue; const weg = alle(t).filter(id => !has(id)), h = hoch[Math.min(Math.max(1, weg.length), hoch.length) - 1], ganz = wertVon(t, weg); let top1 = 0, wer1 = [];
      // wer in Frage kommt, der beste zuerst. Von niemandem gibt es mehr als fünf Fassungen, bei n freien Plätzen reichen darum die 5n besten
      const kann = weg.map(id => jeden(t, id).filter(x => !x[0] || has(x[0])).sort((a, b) => b[1] - a[1]).slice(0, 5 * weg.length)), rest = kann.map((l, i) => kann.slice(i).reduce((a, x) => a * (x.length ? 1 + Math.min(0, x[0][1]) / 100 : 0), 1)).concat(1);
      const geh = (i, f, da, l) => { if (i === weg.length) { if (f > top1) { top1 = f; wer1 = l; } return; } if (f * rest[i] <= top1) return; for (const [w, d] of kann[i]) if (!w || !da.includes(figur.get(w))) { const x = 1 + Math.min(0, d) / 100; geh(i + 1, f * x, w ? [...da, figur.get(w)] : da, [...l, x]); } };
      geh(0, 1, [], []); let k = t.z && weg.length && top1 ? zusammen(t, weg, wer1) : Infinity; const o = kann.map(x => x.length ? 1 + Math.min(0, x[0][1]) / 100 : 0);
      const alle1 = (i, da, l) => { const x = zusammen(t, weg, [...l, ...o.slice(i)]); if (x > k - 1e-9) return; if (i === weg.length) { k = x; return; } for (const [w, d] of kann[i]) if (!w || !da.includes(figur.get(w))) alle1(i + 1, w ? [...da, figur.get(w)] : da, [...l, 1 + Math.min(0, d) / 100]); }; if (k < Infinity) alle1(0, [], []);
      best = Math.max(best, mal(ganz, !weg.length ? 1 : t.z ? Math.exp(-k) : Math.pow(top1, h))); }
    return best; };
  const boss = (o, has) => { let best = 0; for (const l of listen) if (l.v(o) > best && l.ids.every(has)) best = l.v(o); return ersatz(GT.filter(t => t.o === o), best, has, hoch, (v, f) => v * f); }, soll = O => OP.reduce((a, o) => a + boss(o, id => O.has(id)) / 4, 0);
  // Peak: Abwehr (def) und Angriff (atk) statt vier Boss-Typen. In Global zählen auch die Teams aus Japan, gegen die Teams von Global gemessen (gs), mit Ersatz erst ab einer neuen Karte (n)
  // Ein Match geht bis 5: alle Verläufe durchgespielt, bei Chance p auf jeden Punkt. p zu einer Siegquote oder einem Punktabstand durch Halbieren
  const bis5 = p => { let v = 0, d = 0; const punkt = (a, b, w) => { if (a === 5 || b === 5) { v += a === 5 ? 100 * w : 0; d += w * (a - b); return; } punkt(a + 1, b, w * p); punkt(a, b + 1, w * (1 - p)); }; punkt(0, 0, 1); return [v, d]; }, suche = (nr, ziel) => { let a = 0, b = 1; for (let i = 0; i < 40; i++) { const p = (a + b) / 2; if (bis5(p)[nr] < ziel) a = p; else b = p; } return bis5((a + b) / 2)[1 - nr]; }, abstand = new Map();
  const mitQuote = (v, f) => { if (f === 1) return v; if (!abstand.has(v)) abstand.set(v, suche(0, v)); return f ? suche(1, abstand.get(v) + Math.log(f)) : 0; }, pkSoll = (k, reg, O) => { const has = id => O.has(id); let best = 0;
    for (const t of D.peak[k]) { if (reg === 'jp' && t.g) continue; const v = t.g || reg === 'jp' || t.gs == null ? t.sc : t.gs; if (v > best && [...new Set([...t.s, ...t.e, ...t.bench, t.li].filter(Boolean))].every(has)) best = v; }
    return ersatz(PT.filter(t => t.o === k).map(t => Object.assign({}, t, { v: t[reg === 'jp' ? 'j' : 'v'] || 0, n: reg === 'jp' ? null : t.n })), best, has, [1], mitQuote); };
  const tag = new Map(D.rel.chars.map(x => [x[0], x[1]])), hier = Object.keys(D.cards).map(Number).filter(id => !tag.has(id) || tag.get(id) && tag.get(id) <= NOW.toISOString()), dazu = hier.filter(id => !basis(id));
  for (const reg of ['gl', 'jp']) {
    const da = reg === 'jp' ? Object.keys(D.cards).map(Number) : hier, u = O => S.overview(D, reg, O, NOW), alles = u(new Set(da)), ganz = alles.cc.base, N = da.filter(basis), ohne = [];
    // Ganz neue Konten: nur N- und R-Karten, und davon jede fünfte (ohne die Regel für das Einsteiger-Team hatte die Hälfte solcher Konten gegen manchen Boss gar kein Team)
    let z = 11; const zuf = n => (z = (z * 48271) % 2147483647) % n; for (let i = 0; i < 20; i++) { const O = new Set(i ? N.filter(() => zuf(5) < 4) : N), x = u(O), b = x.cc.best; if (!b || Object.keys(b.boss).length < 4 || !(b.v > 0.2)) ohne.push(`${O.size} Karten: ${b ? Object.keys(b.boss).join('') + ' ' + f1(b.v) : 'nichts'}`); if (!x.def.best || !x.atk.best) ohne.push(`${O.size} Karten: Peak ${x.def.best ? 'Angriff' : 'Abwehr'}`); }
    ok(Math.abs(ganz - 100) < 0.05, `${reg}, alle Karten im Konto: ${f1(ganz)} % vom stärksten Team`); ok(N.length > 30 && !ohne.length, `${reg}, nur N- und R-Karten (${N.length}, auch wenn jede fünfte fehlt): gegen jeden Boss und in Peak ein Team${liste(ohne)}`);
    ok(['def', 'atk'].every(k => alles[k].base > 60 && Math.abs(alles[k].base - pkSoll(k, reg, new Set(da))) < 0.05), `${reg}, alle Karten im Konto: Abwehr ${f1(alles.def.base)} %, Angriff ${f1(alles.atk.base)} %`);
    if (reg === 'gl') { const neu = new Set(PT.flatMap(t => Object.keys(t.n || {}).map(Number))), x = u(new Set(da.filter(id => !neu.has(id)))), best = k => Math.max(...D.peak[k].filter(t => t.g && !t.h).map(t => t.sc));
      ok(['def', 'atk'].every(k => Math.abs(x[k].base - best(k)) < 0.05 && alles[k].base >= best(k) - 0.05 && PT.some(t => t.o === k && !t.n && Math.abs(t.v - best(k)) < 0.05)), `gl, alle Karten, die Global-Teams der Meta kennen: genau die besten Teams der Peak-Seite (${f1(x.def.base)} und ${f1(x.atk.base)} %). Teams aus Japan zählen erst mit einer ihrer neuen Karten (${[...neu].map(name).join(', ')})`); }
  }
  // Teams aus Japan zählen in Global mit, sobald ihre SP-Karten dort erscheinen. Karten ohne SP, für die es in Global weder Tag noch Banner gibt (Nakashima), stehen dort in keinem Team
  const nie = id => tag.has(id) && !tag.get(id) && D.cards[id][1] !== 'SP', weitWeg = PT.filter(t => t.v > 0 && alle(t).some(nie));
  ok(PT.length > 0 && !weitWeg.length && ['def', 'atk'].every(k => ['v', 'j'].every(v => PT.some(t => t.o === k && t[v] > 0))), `Peak: Abwehr und Angriff in Global und Japan, und in keinem Global-Team jemand, den es dort nicht geben wird${liste(weitWeg.map(t => alle(t).filter(nie).map(name).join()))}`);
  // Jedes Team aus Japan steht zweimal da: für Japan so, wie es gemessen ist, für Global mit dem, was dieselbe Karte gegen die Teams von dort mehr oder weniger kostet (d in teams.json). Wo
  // Nakashima spielte, steht in Global sein bester Ersatz, und das Team ist um genau diesen Verlust weniger wert. Vorher zählte der gegen Japans Teams: 56 % statt 43. Ein Team ohne eine
  // einzige Karte, die für Global neu ist, steht dort gar nicht
  const inGlobal = new Set([...D.peak.def, ...D.peak.atk].filter(t => t.g).flatMap(t => [...t.s, ...t.e, ...t.bench, t.li]));
  const krumme = JSON.parse(rd('tools/me/teams.json')).peak.filter(t => /_jp_/.test(t.k)).flatMap(t => {
    const weg = alle(t).find(nie), wie = x => x.o === t.o && [...x.s, x.li, ...x.b].every((id, i) => id === [...t.s, t.li, ...t.b][i] || [...t.s, t.li, ...t.b][i] === weg), J = PT.filter(x => wie(x) && x.j && !x.v), G = PT.filter(x => wie(x) && x.v && !x.j), mal = id => Math.exp(((t.d || {})[id] || 0) / 100), neu = alle(t).some(id => tag.has(id) && !inGlobal.has(id) && !nie(id));
    if (!t.d || J.length !== 1 || G.length !== +neu) return [`${t.k}: ${J.length} für Japan, ${G.length} für Global`]; if (JSON.stringify(J[0].al) !== JSON.stringify(t.al)) return [`${t.k}: für Japan anders als gemessen`]; if (!neu) return [];
    if (weg) { const v = mitQuote(t.v, Math.min(1, (1 + ers(t, weg).find(x => x[0] && hier.includes(x[0]))[1] / 100) * mal(weg))); return Math.abs(v - G[0].v) < 0.2 ? [] : [`${t.k} ohne ${name(weg)}: ${G[0].v} statt ${f1(v)}`]; }
    return alle(t).filter(id => ers(t, id).some(([, x], i) => Math.abs((100 + x) * mal(id) - 100 - ers(G[0], id)[i][1]) > 0.051)).map(id => `${t.k}, ${name(id)}`); });
  ok(!krumme.length, `Peak: Teams aus Japan zählen in Global mit den Verlusten gegen die Teams von dort${liste(krumme)}`);
  let w = 7; const zuf = n => (w = (w * 48271) % 2147483647) % n, falsch = [], runter = [], doppelt = [], fremd = [], uneins = [], texte = [], werte = [], leer = [], zuZweit = [], zeichen = []; let paarZahl = 0, specs = 0;
  const steht = (t, O, wo) => { const wer = [...t.s, ...t.e.filter(id => !t.s.includes(id)), ...(t.bank || t.bench).filter(id => !t.s.includes(id) && !t.e.includes(id)), t.li].filter(Boolean); if (new Set(wer.map(id => figur.get(id))).size !== wer.length) doppelt.push(`${wo}: ${wer.map(name).join(', ')}`); if (wer.some(id => !O.has(id))) fremd.push(`${wo}: ${wer.filter(id => !O.has(id)).map(name).join(', ')}`); };
  const voll = S.overview(D, 'gl', new Set(hier), NOW).cc; ok(!voll.gains.some(g => tag.has(g.id) && tag.get(g.id) <= NOW.toISOString()), `wer alle ${hier.length} Karten hat, die es in Global gibt, dem bringt keine davon noch etwas`);
  for (let i = 0; i < 48; i++) {   // Konten mit 95, 85, … 5 % der Karten ab SR
    const teil = 95 - 10 * (i % 10), O = new Set(hier.filter(id => basis(id) || zuf(100) < teil)), u = S.overview(D, 'gl', O, NOW), ist = u.cc.base, s0 = soll(O); if (i % 10 === 4 || i % 10 === 9) werte.push(f1(ist));
    if (Math.abs(ist - s0) > 0.05) falsch.push(`${teil} %: ${f1(ist)} statt ${f1(s0)}`);
    if (!u.cc.best || Object.keys(u.cc.best.boss).length < 4) leer.push(`${teil} %`);
    Object.values((u.cc.best || { boss: {} }).boss).forEach(t => steht(t, O, `${teil} %`));
    for (const [reg, x] of [['gl', u], ...(i % 4 ? [] : [['jp', S.overview(D, 'jp', O, NOW)]])]) for (const k of ['def', 'atk']) { const wo = `Peak ${reg} ${k}, ${teil} %`, s1 = pkSoll(k, reg, O); if (Math.abs(x[k].base - s1) > 0.05) falsch.push(`${wo}: ${f1(x[k].base)} statt ${f1(s1)}`); if (x[k].best) steht(x[k].best, O, wo); else leer.push(wo); }
    const neu = dazu.filter(id => !O.has(id)); if (neu.length) { const id = neu[zuf(neu.length)], m = S.overview(D, 'gl', new Set([...O, id]), NOW); for (const k of ['cc', 'def', 'atk']) { const war = u[k].base, mehr = m[k].base, g = u[k].gains.find(x => x.id === id); if (mehr < war - 1e-6) runter.push(`${name(id)}, ${k}: ${f1(war)} auf ${f1(mehr)}`); if (Math.abs((g ? g.d : 0) - (mehr - war)) > (g ? 0.01 : 1)) uneins.push(`${name(id)}, ${k}: Gewinn ${g ? f1(g.d) : 'keiner'}, wirklich ${f1(mehr - war)}`); } }
    // Eine Specialty steht nur da, wenn sie im Spiel auch zählt: vier Starter mit dem Zeichen, bei Receive fünf, dort mit dem Libero
    for (const k of ['def', 'atk']) { const t = u[k].best, z = t && String(t.spec || '')[0]; if (!z) continue; specs++; const n = t.s.concat(z === 'r' ? t.li : []).filter(id => id && D.cards[id][4].includes(z)).length; if (n < (z === 'r' ? 5 : 4)) zeichen.push(`${teil} %, ${k}: ${t.spec} mit ${n}`); }
    // „Zwei Karten zusammen“ in Peak: der Wert stimmt, und keine der beiden bringt allein fast dasselbe
    for (const k of ['def', 'atk']) for (const r of u[k].near) { const mit = pkSoll(k, 'gl', new Set([...O, ...r.miss])); paarZahl++; if (Math.abs(r.sc - mit) > 0.05 || r.miss.some(id => mit - pkSoll(k, 'gl', new Set([...O, id])) < S.MIN_GAIN - 0.05)) zuZweit.push(`${r.miss.map(name).join(' + ')}, ${k}: ${f1(r.sc)} statt ${f1(mit)}`); }
    if (i % 4 === 0) { const r = S.plan(D, konto(O, NOW)), G = new Map(u.cc.gains.map(x => [x.id, x.d])); if (Math.abs(r.cc.now.v - ist) + Math.abs(r.peak.now.def.v - u.def.base) + Math.abs(r.peak.now.atk.v - u.atk.base) > 1e-6) uneins.push(`Plan: heute ${f1(r.cc.now.v)} statt ${f1(ist)}, oder Peak`); r.cands.forEach(c => { if (G.has(c.id) ? Math.abs(c.cc - G.get(c.id)) > 1e-6 : c.cc > 1 && !c.est) uneins.push(`${name(c.id)}: im Plan ${f1(c.cc)}, „Für dich“ ${f1(G.get(c.id) || 0)}`); });
      for (const l of ['de', 'en']) { const t = S.text(D, r, l); if (t.length > 1900 || /undefined|NaN|null/.test(t)) texte.push(`${teil} % ${l}: ${t.length}`); } } }
  // Ein Konto nur mit den Karten, die jeder hat, gewinnt in Peak fast nie. Dann steht da „unter 1 %“ und nicht „0,0 %“
  { const r = S.plan(D, konto(new Set(hier.filter(basis)), NOW)), w = [r.peak.now.def.v, r.peak.now.atk.v], de = S.text(D, r, 'de'), en = S.text(D, r, 'en'), nie = /(^|[^\d.,])0[.,]0 ?%/m;
    ok(w.some(v => v > 0 && v < 0.95) && /unter 1 %/.test(de) && /under 1%/.test(en) && !nie.test(de) && !nie.test(en), `kleinstes Konto: Peak heute ${w.map(v => v.toFixed(2)).join(' und ')} %, im Text steht „unter 1 %“${nie.test(de) ? ', aber auch 0,0 %: ' + (de.split('\n').find(z => nie.test(z)) || '') : ''}`); }
  { const leereSaetze = []; let klein = 0; for (let i = 0; i < 10; i++) { const O = new Set(hier.filter(id => basis(id) || zuf(100) < 5)), r = S.plan(D, konto(O, NOW)); if ([r.peak.now.def.v, r.peak.now.atk.v].some(v => v > 0 && v < 0.95)) klein++;
      for (const l of ['de', 'en']) { const z = S.text(D, r, l, 1e9).split('\n').find(z => /unter 1 % statt unter 1 %|under 1% instead of under 1%|unter 1 % der Matches, heute sind es unter|under 1% of the matches. Today it is under|•.*: *$/.test(z)); if (z) leereSaetze.push(z.trim().slice(0, 160)); } }
    ok(klein > 2 && !leereSaetze.length, `10 sehr kleine Konten, ${klein} davon unter 1 %: Kein Satz sagt „unter 1 % statt unter 1 %“${liste(leereSaetze)}`); }
  ok(!falsch.length, `48 Konten nachgerechnet: überall derselbe Wert (halbes Konto und 5 % der Karten: ${werte.join(', ')} %)${liste(falsch)}`); ok(!runter.length, `eine Karte mehr macht nie schlechter${liste(runter)}`); ok(!leer.length, `gegen jeden Boss und in Peak geht ein Team, auch mit 5 % der Karten${liste(leer)}`); ok(!uneins.length, `„Für dich“, „Banner-Wert“ und „Worauf sparen?“ nennen denselben Gewinn${liste(uneins)}`);
  ok(specs > 5 && !zeichen.length, `Peak: ${specs} Teams mit Specialty, jede davon ist mit den Startern auch aktiv${liste(zeichen)}`);
  ok(paarZahl > 10 && !zuZweit.length, `Peak: ${paarZahl} Mal „zwei Karten zusammen“, jedes Mal mit dem richtigen Wert und mehr als jede allein${liste(zuZweit)}`);
  ok(!doppelt.length && !fremd.length, `in keinem gezeigten Team steht jemand doppelt oder eine Karte, die fehlt${liste(doppelt.concat(fremd))}`); ok(!texte.length, `der Kurztext passt auch hier in eine Discord-Nachricht${liste(texte)}`);
  // Der Ersatz mit der kleinsten Summe ist nicht immer der beste: Kosten zwei Fehlende zusammen doppelt, lohnt es sich, den Guten auf einen von diesen beiden Plätzen zu stellen. Bis 24.12.2026 hielt
  // eine Abwehr in Japan so 4 statt 8 %, und eine Karte mehr konnte das Team schlechter machen
  { const alleIds = Object.keys(D.cards).map(Number), schief = []; let v = 19, geprueft = 0; const zuf = n => (v = (v * 48271) % 2147483647) % n;
    for (let i = 0; i < 60; i++) { const teil = 5 + 5 * (i % 9), O = new Set(alleIds.filter(id => zuf(100) < (basis(id) ? 90 : teil))), T = S.strongest(D, 'jp', id => O.has(id)); for (const k of ['def', 'atk']) { const ist = T.zahl(k, []), s1 = pkSoll(k, 'jp', O); geprueft++; if (Math.abs(ist - s1) > 0.05) schief.push(`${k}, ${teil} %: ${f1(ist)} statt ${f1(s1)}`); } }
    ok(!schief.length, `Peak, ${geprueft} Werte kleiner Konten in Japan: Der Ersatz steht immer so, wie er am meisten bringt${liste(schief)}`);
    // Ein Konto mit 14 Karten und ohne N und R: Jede Verteilung durchzugehen dauerte hier 36 Sekunden, so lange stand die Seite still. Jetzt ist es gut eine halbe
    const O = new Set(alleIds.filter(id => ['Nishinoya', 'Fukunaga', 'Teshiro', 'Lev Pr', 'Kamasaki', 'Sasaya', 'Sasaya Pr', 'Yamagata', 'Komi', 'Ushijima BB', 'Shirabu BB', 'Tsukishima FF', 'Oikawa ScF', 'Yamaguchi Hw'].includes(name(id)))), t0 = Date.now(); S.overview(D, 'jp', O, NOW); const ms = Date.now() - t0;
    ok(O.size === 14 && ms < 6000, `„Für dich“ mit 14 Karten in Japan rechnet ${f1(ms / 1000)} Sekunden`); }
  // Der Anlass: Wem nur Yaku (Fireworks Festival) fehlt, dem nennt die Seite sie, mit dem Verlust aus der Messung
  const im = [...new Set(GT.filter(t => t.v === 100).flatMap(alle))], stumm = []; for (const id of im) { const u = S.overview(D, 'gl', new Set(hier.filter(x => x !== id)), NOW).cc, d = 100 - u.base, g = u.gains.find(x => x.id === id); if (d >= 1 ? !g || Math.abs(g.d - d) > 0.05 : g && g.d >= 1.05) stumm.push(`${name(id)}: ${g ? f1(g.d) : 'nichts'} statt ${f1(d)}`); }
  ok(!stumm.length, `fehlt von den ${im.length} Karten der vier Bestteams eine einzige, nennt die Seite sie mit ihrem Wert${liste(stumm)}`);
}

// ---------------------------------------------------------------- 6. Karten, die es nur in Japan gibt
// In Global zählen sie nicht mit, auch nicht auf dem Weg über ein Team aus Japan, und der Rat nennt nie eine Karte, die schon eingetragen ist. In Japan zählt alles. An beiden Tagen, damit auch ein
// Konto dabei ist, dessen Karte schon einen Global-Termin hat
{ const alle = Object.keys(D.cards).map(Number), tag = new Map(D.rel.chars.map(x => [x[0], x[1]])), liste = a => a.length ? ` (${a.length}: ${a.slice(0, 3).join('; ')})` : '', anders = [], doppelt = [], japan = [], zahl = [];
  let z = 3, mitTermin = 0, nurJp = 0, paare = 0; const zuf = n => (z = (z * 48271) % 2147483647) % n, wert = P => ['cc', 'def', 'atk'].map(k => { const b = P[k].best; return b ? (b.v == null ? b.sc : b.v).toFixed(6) : '-'; }).join(' ');
  for (let i = 0; i < 40; i++) { const jetzt = i % 2 ? NOW : TAG, da = id => !tag.has(id) || !!tag.get(id) && tag.get(id) <= jetzt.toISOString(), O = new Set(i < 2 ? alle : alle.filter(() => zuf(100) < 20 + i % 8 * 10)), hier = new Set([...O].filter(da)), kommt = new Set(D.rel.gl.filter(b => b[1] >= jetzt.toISOString().slice(0, 16)).flatMap(b => b[4]));
    const P = S.overview(D, 'gl', O, jetzt), H = S.overview(D, 'gl', hier, jetzt), wer = `Konto ${i} (${O.size})`; nurJp += O.size - hier.size; mitTermin += [...O].filter(id => !da(id) && kommt.has(id)).length;
    if (wert(P) !== wert(H)) anders.push(`${wer}: ${wert(P)} statt ${wert(H)}`); if (i < 2) zahl.push(f1(P.cc.base));
    const rat = ['cc', 'def', 'atk'].flatMap(k => [...P[k].gains.map(g => [g.id]), ...P[k].near.map(r => r.miss), ...P[k].close.map(r => r.miss), ...Object.values(P[k].closeBy || {}).map(r => r.miss)]).flat().filter(id => O.has(id)); if (rat.length) doppelt.push(`${wer}: ${[...new Set(rat)].map(id => D.cards[id][0]).join(', ')}`);
    if (i % 5 === 0) { const r = S.plan(D, Object.assign(konto(O, jetzt), { wish: [...O].filter(id => !da(id)) })), h = S.plan(D, konto(hier, jetzt)), bald = new Set(S.upcoming(D, 'gl', jetzt).map(c => c.id)), dazu = r.cands.filter(c => c.pair).map(c => c.pair.y); paare += dazu.length;
      const fern = dazu.filter(id => !da(id) && !bald.has(id)); if (fern.length) doppelt.push(`${wer}: „mit … dazu“ nennt ${fern.map(id => D.cards[id][0]).join(', ')}, den es hier nicht gibt`); if (Math.abs(r.cc.now.v - h.cc.now.v) > 1e-6 || Math.abs(r.cc.now.v - P.cc.base) > 1e-6) anders.push(`${wer}: im Plan ${f1(r.cc.now.v)}`); const k = [...r.cands.map(c => c.id), ...r.wish.map(c => c.id), ...dazu].filter(id => O.has(id)); if (k.length) doppelt.push(`${wer}: im Plan ${k.map(id => D.cards[id][0]).join(', ')}`); }
    if (i % 5 === 1 && S.zaehlt(D, 'jp', O, jetzt).size !== O.size) japan.push(wer); }
  // Die Peak-Aufstellung aus dem Spiel zählt dagegen ganz: Der Text sagt, wie viele darin zur Konter-Specialty passen, und rät sonst zu einem Banner, das man nicht braucht
  { const O = new Set(alle), nur = alle.filter(id => tag.has(id) && !(tag.get(id) && tag.get(id) <= NOW.toISOString())), hier = alle.filter(id => !nur.includes(id) && /SP|UR/.test(D.cards[id][1])), E = Object.assign({}, D, { rel: Object.assign({}, D.rel, { chars: [] }) }), kurz = [];
    for (let i = 0; i < 4; i++) { const f = { court: [...nur.slice(i * 3, i * 3 + 3), ...hier.slice(i * 9, i * 9 + 3)], libero: null, bench: [], uses: ['Peak'] }, zahl = X => S.plan(X, Object.assign(konto(O, NOW), { peakF: f })).cover.rows.map(r => r.k + r.n + r.ok).sort().join(' '), ist = zahl(D), soll = zahl(E); if (ist !== soll) kurz.push(`${ist} statt ${soll}`); }
    ok(nur.length > 9 && !kurz.length, `die Peak-Aufstellung aus dem Spiel zählt ganz, auch mit Karten nur aus Japan${liste(kurz)}`); }
  ok(!anders.length && nurJp > 100, `Global: 40 Konten mit ${nurJp} Karten nur aus Japan, das eigene Team ist dasselbe wie ohne sie (alle Karten: ${zahl.join(' und ')} %)${liste(anders)}`);
  ok(!doppelt.length && mitTermin > 10 && paare > 10, `der Rat nennt nie eine Karte, die schon eingetragen ist, auch keine mit Termin in Global (${mitTermin}) und nicht bei „mit … dazu“ (${paare} Paare)${liste(doppelt)}`); ok(!japan.length, `in Japan zählen alle mit${liste(japan)}`); }
console.log(bad ? `\n${bad} Fehler` : '\nAlles ok'); process.exit(bad ? 1 : 0);
