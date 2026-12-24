#!/usr/bin/env node
/* „Worauf sparen?“ (me/sparen.js) rechnet wie der Diamanten-Rechner und der Pull-Planer. node tools/dia/gleich-test.cjs   (ohne Browser, unter 10 s)
   me/sparen.js läuft auch im Discord-Bot und im HFH Client, dort ohne den Rechenkern (wiki/lib/diacore.js), und hat dessen Regeln darum noch einmal in
   klein. Geprüft wird mit zufälligen Konten: dieselben Banner und Termine, dieselben Chancen, dieselben Kosten samt Tickets, die zurückkommen,
   dasselbe Guthaben an jedem Tag, und dass die schnelle Suche nach dem besten Plan dasselbe findet wie alle Kombinationen durchzuprobieren. */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm'), ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const load = (f, k, von) => { const w = {}; w.window = w; vm.runInNewContext(fs.readFileSync(path.join(von || ROOT, f), 'utf8'), w); return w[k]; };
// me/data.js frisch gebaut: Neue Banner und Events kommen auf main zuerst ohne sie, die Action baut sie danach neu
const NEU = path.join(os.tmpdir(), 'hfh-me-bau'); require('child_process').execFileSync(process.execPath, [path.join(ROOT, 'tools/me/build.cjs'), NEU]);
const C = require(path.join(ROOT, 'wiki/lib/diacore.js')), S = require(path.join(ROOT, 'me/sparen.js')), D = load('me/data.js', 'HFHME', NEU), REL = load('wiki/lib/release.js', 'HFH_REL');
const EV = load('wiki/lib/events.js', 'HFH_EVENTS'), PRED = load('wiki/lib/evpred.js', 'HFH_EVPRED');
let bad = 0; const ok = (c, t, x) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t + (c || x === undefined ? '' : '  ' + JSON.stringify(x).slice(0, 600))); };
let seed = 7; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }, zahl = (a, b) => a + Math.floor(rnd() * (b - a + 1)), aus = a => a[zahl(0, a.length - 1)];
const HEUTE = Date.parse(D.made + 'T12:00Z'), nm = id => (D.cards[id] || [id])[0];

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

// ---------------------------------------------------------------- 2. Chancen
{ const falsch = []; for (let p = 0; p < 140; p++) { const a = S.dist(p), b = C.need('sp', C.pityDist('sp', p), 1); if (a.p90 !== b.p90 || a.p50 !== b.half || a.cap !== b.sure || Math.abs(a.mean - b.avg) > 0.501) falsch.push([p, a, b]); }
  ok(!falsch.length, 'Züge bis zum SP: Durchschnitt, 90 % und Garantie wie im Kern, für jede Pity', falsch.slice(0, 2)); }

// ---------------------------------------------------------------- 3. Kosten: Tickets zuerst, die bei Zug 10 und 50 kommen zurück
{ const falsch = []; for (let i = 0; i < 4000; i++) { const n = zahl(0, 145), t = zahl(0, 70), dia = zahl(0, 30000), a = S.draw(n, t), b = C.pull('sp', n, t, null), m = S.most(dia, t), k = C.pull('sp', C.PULL_MAX, t, dia).made; if (a.tix !== b.fromTix || a.dia !== b.fromDia * 150 || a.left !== b.tix || m !== k) falsch.push([n, t, dia, a, b, m, k]); }
  ok(!falsch.length, '4.000 zufällige Banner: Tickets, Diamanten, übrige Tickets und mögliche Züge wie im Kern', falsch.slice(0, 2)); }

// ---------------------------------------------------------------- 4. Pläne mit mehreren Bannern, Einnahmen Tag für Tag
const list = EV.gl.concat(PRED.gl), start = C.gameDay(HEUTE, 'gl');
const konto = () => { const opt = {}; C.GROUPS.forEach(g => { if (rnd() < 0.3) opt[g] = false; }); opt.extra_daily = aus([0, 0, 90, 200]);
  return { start: start - aus([0, 0, 1, 8]), done: rnd() < 0.5, have: { dia: zahl(0, 45000), sp: zahl(0, 60) }, sources: C.sources(opt), plan: rnd() < 0.8 ? C.plan(list, start - 10, { pred: rnd() < 0.7 }) : null, pity: { sp: zahl(0, 139) } }; };
const weg = i => { const o = { start: i.start, dia: [], sp: [] }; C.walk(i, start + 260, (d, s) => { o.dia.push(s.dia); o.sp.push(s.sp); }); return o; };
{ const falsch = [], cands = S.upcoming(D, 'gl', new Date(HEUTE)); let n = 0;
  for (let x = 0; x < 400; x++) {
    const i = konto(), pick = new Set(cands.filter(() => rnd() < 0.3).map(c => c.id)), goal = aus(['mean', 'p90', 'cap']), o = { O: new Set(), res: { diamonds: i.have.dia, spTickets: i.have.sp, pity: i.pity.sp }, stock: weg(i), now: new Date(HEUTE), reg: 'gl' };
    const m = S.purse(D, o), sim = S.simulate(cands, pick, m, goal), want = {}; sim.steps.forEach(s => { want['b' + s.id] = s.pulls; });
    const R = C.pullPlan(i, cands.map(c => ({ k: 'b' + c.id, t: 'sp', s: C.gameDay(Date.parse(c.s.length > 10 ? c.s + 'Z' : c.s + 'T06:00Z'), 'gl'), e: c.last })), want), geht = R.total.missPulls === 0;
    if (geht !== sim.ok) { falsch.push(['bezahlbar?', geht, sim]); continue; } if (!geht) continue; n++;
    for (const s of sim.steps) { const r = R.byKey['b' + s.id]; if (r.fromTix !== s.tix || r.dia !== s.cost || Math.floor(r.diaLeft) !== s.after) falsch.push([nm(s.id), s, r.fromTix, r.dia, r.diaLeft]); }
  }
  ok(!falsch.length && n > 60, `400 zufällige Konten mit eigenen Einnahmen, Events und mehreren Bannern: ${n} bezahlbare Pläne, Tickets, Kosten und Rest auf den Diamanten genau wie im Pull-Planer`, falsch.slice(0, 2)); }

// ---------------------------------------------------------------- 5. Einnahmen eines aktiven Spielers (D.inc): für Bot und alle, die im Rechner nichts eingestellt haben
{ const falsch = []; for (const reg of ['gl', 'jp']) { const I = D.inc && D.inc[reg]; if (!I) { falsch.push(reg + ' fehlt'); continue; }
    let v = { dia: 0, sp: 0 }, i = 0; C.walk({ start: I.from, sources: C.SOURCES, plan: C.plan(EV[reg].concat(PRED[reg] || []), I.from, {}) }, I.from + I.dia.length - 1, (d, s) => { if (Math.abs(s.dia - v.dia - I.dia[i]) > 1e-9 || s.sp - v.sp !== I.sp[i]) falsch.push([reg, C.iso(d), I.dia[i], I.sp[i], s.dia - v.dia, s.sp - v.sp]); v = { dia: s.dia, sp: s.sp }; i++; });
    if (I.from > start - 28 || I.from + I.dia.length < start + 200) falsch.push([reg, 'reicht nicht', C.iso(I.from), I.dia.length]); }
  ok(!falsch.length, 'me/data.js: Einnahmen eines aktiven Spielers Tag für Tag wie im Diamanten-Rechner (sonst: node tools/me/build.cjs)', falsch.slice(0, 4));
  const o = { O: new Set(), res: { diamonds: 5000, spTickets: 10, pity: 0 }, now: new Date(HEUTE), reg: 'gl' }, d = start + 40;
  const std = S.purse(D, o).at(d), kern = C.stock({ start, done: true, have: { dia: 5000, sp: 10 }, sources: C.SOURCES, plan: C.plan(list, start, {}) }, d); ok(std.dia === kern.dia && std.tix === kern.sp, 'ohne eigene Angaben: Guthaben in 40 Tagen wie im Diamanten-Rechner', [std, kern.dia, kern.sp]);
  const login = S.purse(D, Object.assign({ at: HEUTE - 5 * 864e5 }, o)).at(d), k5 = C.stock({ start: start - 5, done: false, have: { dia: 5000, sp: 10 }, sources: C.SOURCES, plan: C.plan(list, start - 5, {}) }, d); ok(login.dia === k5.dia && login.tix === k5.sp, 'Login vor fünf Tagen: Die Einnahmen seitdem zählen mit', [login, k5.dia, k5.sp]);
  const f = (p, mitTix = true) => S.purse(D, Object.assign({ perDay: p, mitTix }, o)).at(d); ok(f(0).dia === 5000 && f(0).tix === 10 && f(300).dia === 5000 + 300 * 40 && f(300).tix > 10 && f(300).tix < f(600).tix && f(5000).tix === f(700).tix, 'eigene Zahl am Tag: so viele Diamanten, Tickets im selben Verhältnis und nie mehr als bei einem aktiven Spieler', [f(0), f(300), f(600), f(5000)]);
  ok(f(700, false).tix === 10 && f(700, false).dia === 5000 + 700 * 40, 'eine Zahl ohne mitTix enthält die Tickets schon (Clients bis 1.2.66): keine kommen dazu', f(700, false)); }

// ---------------------------------------------------------------- 6. Die Suche findet den besten bezahlbaren Plan
{ const gl = D.cc.gl.filter(x => x[1] !== 'L'), jp = D.cc.jp.filter(x => x[1] !== 'L'), team = r => [...new Set([...r[5], ...r[6], r[7]].filter(Boolean))], pk = t => [...new Set([...t.s, ...(t.e || []), ...(t.bench || []), t.li].filter(Boolean))], falsch = []; let voll = 0, leer = 0;
  for (let x = 0; x < 60; x++) {
    const now = new Date(HEUTE), up = S.upcoming(D, 'gl', now).slice(0, 9).map(c => c.id), neu = new Set(S.upcoming(D, 'gl', now).map(c => c.id)), alle = [...team(aus(gl)), ...team(aus(jp)), ...pk(aus(D.peak.def)), ...pk(aus(D.peak.atk))];
    const O = new Set(alle.filter(id => !neu.has(id) && rnd() < 0.97)); S.upcoming(D, 'gl', now).slice(9).forEach(c => O.add(c.id));   // nur neun offene Karten, sonst dauert das Durchprobieren zu lange
    const i = konto(), o = { reg: 'gl', O, sk: new Map(), res: { diamonds: i.have.dia, spTickets: i.have.sp, pity: i.pity.sp }, stock: weg(i), now }, R = S.plan(D, o), m = S.purse(D, o), cands = S.upcoming(D, 'gl', now).filter(c => !O.has(c.id)), W = S.strongest(D, 'gl', id => O.has(id));
    const wert = { cc: p => W.after('cc', p).v, peak: p => (W.after('def', p).v + W.after('atk', p).v) / 2 };
    for (const k of ['cc', 'peak']) {
      let best = wert[k](new Set()), frei = best; const grund = best, plaene = [];
      for (let b = 1; b < 1 << cands.length; b++) { const p = new Set(cands.filter((c, j) => b >> j & 1).map(c => c.id)), v = wert[k](p); frei = Math.max(frei, v); if (S.simulate(cands, p, m, 'p90').ok) { best = Math.max(best, v); plaene.push([p, v]); } }
      const P = R[k].plan, genug = v => k === 'cc' ? v >= grund + 1 - 1e-9 : v > grund + 0.5 + 1e-9, lohnt = genug(best); if (P.pick.length) voll++; else leer++;
      if (Math.abs(P.v - wert[k](new Set(P.pick))) > 1e-9) falsch.push([k, 'Wert', P.v]);
      if (!lohnt) { if (P.pick.length) falsch.push([k, 'nichts lohnt sich', P.pick]); if (P.short !== genug(frei)) falsch.push([k, 'reicht das Guthaben?', P.short, best, frei, grund]); continue; }
      if (!P.pick.length || P.v < best - 0.5 - 1e-9 || !P.steps.every(s => s.ok)) { falsch.push([k, 'nicht der beste', P.v, best]); continue; }
      const kleiner = plaene.find(([p, v]) => p.size < P.pick.length && v >= best - 0.5 && genug(v)); if (kleiner) falsch.push([k, 'eine Karte zu viel', P.pick, [...kleiner[0]], kleiner[1], best]);
      if (plaene.some(([p, v]) => p.size === P.pick.length && v > P.v + 0.1 + 1e-9)) falsch.push([k, 'gleich viele Karten, stärkeres Team', P.v, best]);
    }
  }
  ok(!falsch.length && voll > 20, `60 zufällige Konten, je alle 512 Kombinationen durchprobiert: Die Suche findet immer den besten bezahlbaren Plan, ohne überflüssige Karte (${voll} mit, ${leer} ohne Plan)`, falsch.slice(0, 3)); }

console.log(bad ? `\n${bad} Fehler` : '\nAlles ok'); process.exit(bad ? 1 : 0);
