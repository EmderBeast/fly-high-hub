#!/usr/bin/env node
/* „Worauf sparen?“ (me/sparen.js) rechnet wie der Diamanten-Rechner und der Pull-Planer. node tools/dia/gleich-test.cjs   (ohne Browser, unter 10 s)
   me/sparen.js läuft auch im Discord-Bot und im HFH Client, dort ohne den Rechenkern (wiki/lib/diacore.js), und hat dessen Regeln darum noch einmal in
   klein. Geprüft wird mit zufälligen Konten: dieselben Banner und Termine, dieselben Chancen, dieselben Kosten samt Tickets, die zurückkommen,
   dasselbe Guthaben an jedem Tag, und dass die schnelle Suche nach dem besten Plan dasselbe findet wie alle Kombinationen durchzuprobieren
   (der beste ist der, mit dem die Teams im Schnitt über die Zeit am stärksten sind). */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm'), ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const load = (f, k, von) => { const w = {}; w.window = w; vm.runInNewContext(fs.readFileSync(path.join(von || ROOT, f), 'utf8'), w); return w[k]; };
// me/data.js frisch gebaut: Neue Banner und Events kommen auf main zuerst ohne sie, die Action baut sie danach neu
const NEU = path.join(os.tmpdir(), 'hfh-me-bau'); require('child_process').execFileSync(process.execPath, [path.join(ROOT, 'tools/me/build.cjs'), NEU]);
const C = require(path.join(ROOT, 'wiki/lib/diacore.js')), S = require(path.join(ROOT, 'me/sparen.js')), D = load('me/data.js', 'HFHME', NEU), REL = load('wiki/lib/release.js', 'HFH_REL');
const EV = load('wiki/lib/events.js', 'HFH_EVENTS'), PRED = load('wiki/lib/evpred.js', 'HFH_EVPRED');
let bad = 0; const ok = (c, t, x) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t + (c || x === undefined ? '' : '  ' + JSON.stringify(x).slice(0, 600))); };
let seed = 7; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }, zahl = (a, b) => a + Math.floor(rnd() * (b - a + 1)), aus = a => a[zahl(0, a.length - 1)];
const HEUTE = Date.parse(D.made + 'T12:00Z'), nm = id => (D.cards[id] || [id])[0], REGS = [['gl', 'Global'], ['jp', 'Japan']];

// ---------------------------------------------------------------- 1. Welche Karten kommen wann?
for (const reg of ['gl', 'jp']) {
  const falsch = []; let n = 0;
  for (const plus of [0, 9, 31, 75]) {
    const now = new Date(HEUTE + plus * 864e5), kern = [], da = new Set();
    for (const b of C.banners(REL, null, C.gameDay(+now, reg), { reg })) if (b.t === 'sp' && !b.sel && !da.has(b.c)) { da.add(b.c); kern.push(`${b.c} ${C.iso(b.s)} bis ${C.iso(b.e)}${b.est ? ' geschätzt' : ''}`); }
    const ist = S.upcoming(D, reg, now).map(c => `${c.id} ${C.iso(C.gameDay(Date.parse(c.s.length > 10 ? c.s + 'Z' : c.s + 'T06:00Z'), reg))} bis ${C.iso(c.last)}${c.est ? ' geschätzt' : ''}`); n += kern.length;
    for (const x of kern) if (!ist.includes(x)) falsch.push(`+${plus} Tage: es fehlt ${nm(+x.split(' ')[0])} ${x}`); for (const x of ist) if (!kern.includes(x)) falsch.push(`+${plus} Tage: zu viel ${nm(+x.split(' ')[0])} ${x}`);
  }
  ok(!falsch.length && n > 0, `${reg === 'jp' ? 'Japan' : 'Global'}: dieselben kommenden SP-Karten und Tage wie im Pull-Planer (${n} an vier Stichtagen)`, falsch.slice(0, 6));
}

// Ab wann ein neuer Spieltag zählt, zu jeder halben Stunde. Bis 24.12.2026 begann er in Japan hier eine Stunde früher als im Kern, und kein Stichtag oben lag in dieser Stunde
{
  const falsch = []; for (const reg of ['gl', 'jp']) for (let i = 0; i < 48; i++) { const t = new Date(HEUTE + i * 18e5).toISOString().slice(0, 16); if (S.day(t, reg) !== C.gameDay(Date.parse(t + 'Z'), reg)) falsch.push(`${reg} ${t}`); }
  ok(!falsch.length, 'Der Spieltag wechselt zur selben Zeit wie im Rechenkern', falsch);
}

// ---------------------------------------------------------------- 2. Chancen
for (const [reg, land] of REGS) { const falsch = [], K = C.of(reg); for (let p = 0; p < 140; p++) { const a = S.dist(p, reg), b = K.need('sp', K.pityDist('sp', p), 1);
    let q = 1; for (const n of [1, 60, 90, 120, 139]) { q = 1; for (let x = p + 1; x <= Math.min(140, p + n); x++) q *= 1 - K.chance('sp', x); if (Math.abs(S.chance(p, n, reg) - (1 - q)) > 1e-12) falsch.push([p, n, S.chance(p, n, reg), 1 - q]); }
    if (a.p90 !== b.p90 || a.p50 !== b.half || a.cap !== b.sure || Math.abs(a.mean - b.avg) > 0.501) falsch.push([p, a, b]); }
  ok(!falsch.length, `${land}: Chance je Zug, Züge bis zum SP im Durchschnitt, zu 90 % und sicher wie im Kern, für jede Pity`, falsch.slice(0, 2)); }
ok([S.dist(33), S.chance(33, 70), S.draw(80, 9), S.most(9000, 9)].map(x => JSON.stringify(x)).join() === [S.dist(33, 'gl'), S.chance(33, 70, 'gl'), S.draw(80, 9, 'gl'), S.most(9000, 9, 'gl')].map(x => JSON.stringify(x)).join() && S.dist(33).p90 !== S.dist(33, 'jp').p90, 'ohne Angabe des Servers gilt Global (Clients und Bot, die Japan noch nicht kennen)');

// ---------------------------------------------------------------- 3. Kosten: Tickets zuerst, die bei Zug 10 und 50 kommen zurück
for (const [reg, land] of REGS) { const falsch = [], K = C.of(reg); for (let i = 0; i < 4000; i++) { const n = zahl(0, 145), t = zahl(0, 70), dia = zahl(0, 30000), a = S.draw(n, t, reg), b = K.pull('sp', n, t, null), m = S.most(dia, t, reg), k = K.pull('sp', K.PULL_MAX, t, dia).made; if (a.tix !== b.fromTix || a.dia !== b.fromDia * K.COST.sp || a.left !== b.tix || m !== k) falsch.push([n, t, dia, a, b, m, k]); }
  ok(!falsch.length, `${land}: 4.000 zufällige Banner, Tickets, Diamanten, übrige Tickets und mögliche Züge wie im Kern`, falsch.slice(0, 2)); }

// ---------------------------------------------------------------- 4. Pläne mit mehreren Bannern, Einnahmen Tag für Tag
const LIST = { gl: EV.gl.concat(PRED.gl), jp: EV.jp.concat(PRED.jp || []) }, list = LIST.gl, start = C.gameDay(HEUTE, 'gl');
const konto = (K = C, start = K.gameDay(HEUTE)) => { const opt = {}; K.GROUPS.forEach(g => { if (rnd() < 0.3) opt[g] = false; }); opt.extra_daily = aus([0, 0, 90, 200]);
  return { start: start - aus([0, 0, 1, 8]), done: rnd() < 0.5, have: { dia: zahl(0, 45000), sp: zahl(0, 60) }, sources: K.sources(opt), plan: rnd() < 0.8 ? K.plan(LIST[K.server], start - 10, { pred: rnd() < 0.7 }) : null, pity: { sp: zahl(0, 139) } }; };
const weg = i => { const o = { start: i.start, dia: [], sp: [] }; C.walk(i, start + 260, (d, s) => { o.dia.push(s.dia); o.sp.push(s.sp); }); return o; };
for (const [reg, land] of REGS) { const falsch = [], K = C.of(reg), cands = S.upcoming(D, reg, new Date(HEUTE)); let n = 0;
  for (let x = 0; x < 400; x++) {
    const i = konto(K), pick = new Set(cands.filter(() => rnd() < 0.3).map(c => c.id)), goal = aus(['mean', 'p90', 'cap']), o = { O: new Set(), res: { diamonds: i.have.dia, spTickets: i.have.sp, pity: i.pity.sp }, stock: weg(i), now: new Date(HEUTE), reg };
    const m = S.purse(D, o), sim = S.simulate(cands, pick, m, goal), want = {}; sim.steps.forEach(s => { want['b' + s.id] = s.pulls; });
    const R = K.pullPlan(i, cands.map(c => ({ k: 'b' + c.id, t: 'sp', s: K.gameDay(Date.parse(c.s.length > 10 ? c.s + 'Z' : c.s + 'T06:00Z')), e: c.last })), want), geht = R.total.missPulls === 0;
    if (geht !== sim.ok) { falsch.push(['bezahlbar?', geht, sim]); continue; } if (!geht) continue; n++;
    for (const s of sim.steps) { const r = R.byKey['b' + s.id]; if (r.fromTix !== s.tix || r.dia !== s.cost || Math.floor(r.diaLeft) !== s.after) falsch.push([nm(s.id), s, r.fromTix, r.dia, r.diaLeft]); }
  }
  ok(!falsch.length && n > 60, `${land}: 400 zufällige Konten mit eigenen Einnahmen, Events und mehreren Bannern: ${n} bezahlbare Pläne, Tickets, Kosten und Rest auf den Diamanten genau wie im Pull-Planer`, falsch.slice(0, 2)); }

// ---------------------------------------------------------------- 5. Einnahmen eines aktiven Spielers (D.inc): für Bot und alle, die im Rechner nichts eingestellt haben
{ const falsch = []; for (const reg of ['gl', 'jp']) { const I = D.inc && D.inc[reg], K = C.of(reg); if (!I) { falsch.push(reg + ' fehlt'); continue; }
    let v = { dia: 0, sp: 0 }, i = 0; K.walk({ start: I.from, sources: K.sources({ careful: true }), plan: K.plan(LIST[reg], I.from, { careful: true }) }, I.from + I.dia.length - 1, (d, s) => { if (Math.abs(s.dia - v.dia - I.dia[i]) > 1e-9 || s.sp - v.sp !== I.sp[i]) falsch.push([reg, C.iso(d), I.dia[i], I.sp[i], s.dia - v.dia, s.sp - v.sp]); v = { dia: s.dia, sp: s.sp }; i++; });
    if (I.from > start - 28 || I.from + I.dia.length < start + 200) falsch.push([reg, 'reicht nicht', C.iso(I.from), I.dia.length]); }
  ok(!falsch.length, 'me/data.js: Einnahmen eines aktiven Spielers Tag für Tag wie im Diamanten-Rechner (sonst: node tools/me/build.cjs)', falsch.slice(0, 4));
  // Japan: Zahlen der alten Clients (perDay ohne mitTix) enthalten Tickets zu 150 Diamanten, dazu gehört der Preis von Global. Alle anderen rechnen mit Japans
  const j = (x, reg = 'jp') => { const m = S.purse(D, Object.assign({ O: new Set(), res: { diamonds: 9000, spTickets: 0, pity: 0 }, now: new Date(HEUTE), reg }, x)); return [m.srv, m.pull, S.most(m.dia, m.tix, m.srv)].join(); }, dia = [9000, 9500];
  ok(j({}) === 'jp,300,32' && j({ stock: { start, dia } }) === 'jp,300,32' && j({ perDay: 800, mitTix: true }) === 'jp,300,32' && j({ perDay: 800, stock: { start, dia } }) === 'jp,300,32' && j({ perDay: 800 }) === 'gl,150,67' && j({}, 'gl') === 'gl,150,67', 'Japan: 300 Diamanten je Zug, außer jemand schickt noch die alte Zahl am Tag', [j({}), j({ stock: { start, dia } }), j({ perDay: 800, mitTix: true }), j({ perDay: 800 }), j({}, 'gl')]);
  const o = { O: new Set(), res: { diamonds: 5000, spTickets: 10, pity: 0 }, now: new Date(HEUTE), reg: 'gl' }, d = start + 40;
  const std = S.purse(D, o).at(d), kern = C.stock({ start, done: true, have: { dia: 5000, sp: 10 }, sources: C.sources({ careful: true }), plan: C.plan(list, start, { careful: true }) }, d); ok(std.dia === kern.dia && std.tix === kern.sp, 'ohne eigene Angaben: Guthaben in 40 Tagen wie im Diamanten-Rechner', [std, kern.dia, kern.sp]);
  const login = S.purse(D, Object.assign({ at: HEUTE - 5 * 864e5 }, o)).at(d), k5 = C.stock({ start: start - 5, done: false, have: { dia: 5000, sp: 10 }, sources: C.sources({ careful: true }), plan: C.plan(list, start - 5, { careful: true }) }, d); ok(login.dia === k5.dia && login.tix === k5.sp, 'Login vor fünf Tagen: Die Einnahmen seitdem zählen mit', [login, k5.dia, k5.sp]);
  const f = (p, mitTix = true) => S.purse(D, Object.assign({ perDay: p, mitTix }, o)).at(d); ok(f(0).dia === 5000 && f(0).tix === 10 && f(100).dia === 5000 + 100 * 40 && f(100).tix > 10 && f(100).tix < f(200).tix && f(5000).tix === f(700).tix, 'eigene Zahl am Tag: so viele Diamanten, Tickets im selben Verhältnis und nie mehr als bei einem aktiven Spieler', [f(0), f(300), f(600), f(5000)]);
  ok(f(700, false).tix === 10 && f(700, false).dia === 5000 + 700 * 40, 'eine Zahl ohne mitTix enthält die Tickets schon (Clients bis 1.2.66): keine kommen dazu', f(700, false)); }

// ---------------------------------------------------------------- 6. Die Suche findet den besten bezahlbaren Plan
{ const gl = D.cc.gl.filter(x => x[1] !== 'L'), jp = D.cc.jp.filter(x => x[1] !== 'L'), team = r => [...new Set([...r[5], ...r[6], r[7]].filter(Boolean))], pk = t => [...new Set([...t.s, ...(t.e || []), ...(t.bench || []), t.li].filter(Boolean))], falsch = [], anders = [];
  const now = new Date(HEUTE), up = S.upcoming(D, 'gl', now), neu = new Set(up.map(c => c.id)), hier0 = S.zaehlt(D, 'gl', new Set(Object.keys(D.cards).map(Number)), now);
  // Karten, ohne die man genauso stark ist: Fehlen nur sie, lohnt sich kein Banner. Seit für jeden Platz ein Ersatz gemessen ist, kommt das sonst nicht mehr vor
  const egal = up.filter(c => { const ohne = S.strongest(D, 'gl', id => id !== c.id && hier0.has(id)).heute, mit = S.strongest(D, 'gl', id => id === c.id || hier0.has(id)).heute; return ['cc', 'def', 'atk'].every(k => mit[k].v < ohne[k].v + 1e-9); }).map(c => c.id);
  let voll = 0, leer = 0, knapp = 0, werte = 0;
  for (let x = 0; x < 80; x++) {
    const satt = x % 10 === 9, arm = x % 10 === 8;   // satt: es fehlen nur solche Karten. arm: kein Guthaben und keine Einnahmen
    // Die eine Hälfte hat fast alles aus vier Teams, die andere ist ein Konto von winzig bis groß: R und N fast alle, von den anderen nur einen Teil
    const teil = aus([0.02, 0.05, 0.15, 0.35, 0.6]), alle = satt ? Object.keys(D.cards).map(Number) : x % 2 ? Object.keys(D.cards).map(Number).filter(id => rnd() < (/^(R|N)$/.test(D.cards[id][1]) ? 0.8 : teil)) : [...team(aus(gl)), ...team(aus(jp)), ...pk(aus(D.peak.def)), ...pk(aus(D.peak.atk))].filter(() => rnd() < 0.97);
    const O = new Set(alle.filter(id => !neu.has(id))), offen = new Set(satt ? egal.slice(0, 9) : up.map(c => c.id).sort(() => x % 2 ? rnd() - 0.5 : 0).slice(0, 9)); up.forEach(c => { if (!offen.has(c.id)) O.add(c.id); });   // nur neun offene Karten, sonst dauert das Durchprobieren zu lange
    const i = konto(); if (arm) Object.assign(i, { have: { dia: 0, sp: 0 }, sources: [], plan: null });
    const o = { reg: 'gl', O, sk: new Map(), res: { diamonds: i.have.dia, spTickets: i.have.sp, pity: i.pity.sp }, stock: weg(i), now }, R = S.plan(D, o), m = S.purse(D, o), cands = up.filter(c => !O.has(c.id)), hier = S.zaehlt(D, 'gl', O, now), W = S.strongest(D, 'gl', id => hier.has(id));   // was es in Global noch nicht gibt, zählt nicht mit
    if (R.both.pick.length ? !S.simulate(cands, new Set(R.both.pick), m, 'p90').ok : R.cc.plan.pick.length || R.peak.plan.pick.length) falsch.push(['gemeinsamer Plan', R.both.pick, R.cc.plan.pick, R.peak.plan.pick]);
    const wert = { cc: p => W.zahl('cc', p), peak: p => (W.zahl('def', p) + W.zahl('atk', p)) / 2 }, bits = { cc: W.schnell('cc', cands), peak: ['def', 'atk'].flatMap(k => W.schnell(k, cands).map(f => Object.assign(f, { w: f.w / 2 }))) }, Z = Math.max(m.today, ...cands.map(c => c.last)) + 180;
    for (const k of ['cc', 'peak']) {
      // Gewinn (24.12.2026): um wie viel die Teams stärker sind als heute, jeden Tag bis ein halbes Jahr nach dem letzten Banner. Jedes Banner muss von seinem letzten Tag an im Schnitt etwas
      // bringen: in CC 1 %, in Peak mehr als 0,5 im Mittel aus Abwehr und Angriff. Was danach übrig bleibt (rest), soll so groß wie möglich sein
      const W1 = new Map(), je = ids => { const s = ids.slice().sort().join(); if (!W1.has(s)) W1.set(s, wert[k](ids)); return W1.get(s); }, grund = je([]), plaene = []; let frei = 0;
      const mind = k === 'cc' ? 1 - 1e-9 : 0.5 + 1e-9, rest = p => { let s = 0, v = grund, t = m.today; const da = []; for (const c of cands.filter(c => p.has(c.id)).sort((a, b) => a.last - b.last || a.first - b.first || a.est - b.est || a.id - b.id)) { s += (v - grund - da.length * mind) * (c.last - t); t = c.last; da.push(c.id); v = je(da); }
        return (s + (v - grund - da.length * mind) * (Z - t)) / (Z - m.today); };
      for (let b = 1; b < 1 << cands.length; b++) { const ids = cands.filter((c, j) => b >> j & 1).map(c => c.id), p = new Set(ids), v = je(ids), q = bits[k].reduce((a, f) => a + f.w * f.v(b, 0), 0), r = rest(p); werte++; if (Math.abs(v - q) > 1e-9) anders.push([k, ids, v, q]); frei = Math.max(frei, r); if (r > 0 && S.simulate(cands, p, m, 'p90').ok) plaene.push({ p, n: p.size, r }); }
      const P = R[k].plan, best = plaene.reduce((a, x) => Math.max(a, x.r), 0); if (P.pick.length) voll++; else if (P.short) knapp++; else leer++;
      if (Math.abs(P.v - je(P.pick)) > 1e-9) falsch.push([k, 'Wert', P.v]);
      // Steht in der Liste eine Karte mit Gewinn, sagt der Plan nicht „nichts dabei“, und ist sie bezahlbar, auch nicht „Guthaben reicht nicht“
      const lohnt = R.cands.filter(c => k === 'cc' ? c.cc >= 1 : c.pDef + c.pAtk > 1 + 1e-6); if (!P.pick.length && lohnt.length && (!P.short || lohnt.some(c => S.simulate(cands, new Set([c.id]), m, 'p90').ok))) falsch.push([k, 'leer trotz', lohnt.map(c => c.id), P.short]);
      if (!best) { if (P.pick.length) falsch.push([k, 'nichts lohnt sich', P.pick]); if (P.short !== frei > 0) falsch.push([k, 'reicht das Guthaben?', P.short, frei]); continue; }
      const fast = plaene.filter(x => x.r >= best - 0.1 - 1e-9), ist = fast.find(x => x.n === P.pick.length && P.pick.every(id => x.p.has(id)));
      if (!ist || !P.steps.every(s => s.ok)) { falsch.push([k, 'nicht der beste', P.pick, rest(new Set(P.pick)), best]); continue; }
      if (P.steps.some((s, j) => Math.abs(s.v - je(P.steps.slice(0, j + 1).map(x => x.id))) > 1e-9)) falsch.push([k, 'Wert nach einem Banner', P.steps.map(s => s.v)]);
      const kleiner = fast.find(x => x.n < ist.n); if (kleiner) falsch.push([k, 'eine Karte zu viel', P.pick, [...kleiner.p], kleiner.r, best]);
    }
  }
  ok(!falsch.length && voll > 40 && leer && knapp, `80 zufällige Konten von winzig bis groß, je alle 512 Kombinationen durchprobiert: Die Suche findet immer den besten bezahlbaren Plan, ohne überflüssige Karte (${voll} mit Plan, bei ${knapp} reicht das Guthaben nicht, bei ${leer} lohnt sich nichts)`, falsch.slice(0, 3));
  ok(!anders.length && werte > 2e4, `dabei rechnet sie genauso wie „Für dich“ und „Banner-Wert“ (${werte} Auswahlen verglichen)`, anders.slice(0, 3)); }

console.log(bad ? `\n${bad} Fehler` : '\nAlles ok'); process.exit(bad ? 1 : 0);
