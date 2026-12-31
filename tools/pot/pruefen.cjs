#!/usr/bin/env node
// Stimmen die Empfehlungen des Potential-Guides noch, wenn der Simulator neue Regeln hat? (25.12.2026)
//
// Der Guide ist mit einer festen Fassung gemessen (HFH.POT_GUIDE.ver, PEAK_POT.ver). Nach neuen Regeln muss man ihn nicht ganz neu messen: Dieses Werkzeug spielt
// je Karte den empfohlenen Aufbau gegen jede andere Wahl aus ihren Listen (4er-Set, 2er-Set, Platz I, II, IV, VI), in derselben Umgebung wie der Guide und mit
// denselben Startwerten, und nennt die Karten, bei denen eine andere Wahl jetzt messbar besser ist.
//   CC: eigenes Bestteam gegen alle vier Specialties, sonst die feste Test-Rolle (tools/pot/mem/ccmem-page.js). Werte in % des Team-Scores.
//   Peak: die besten Meta-Teams, die ihn spielen (tools/peak/pot/peakpot.js contexts()). Werte in Punkten pro Satz.
//
// So geht es (cc und peak einzeln, je vier Teile gleichzeitig; CC etwa 15 Minuten, Peak etwa 30):
//   1. node tools/pot/pruefen.cjs cc --teil <i>/4 --aus <i>.json      alle Karten, danach der Bericht: node tools/pot/pruefen.cjs --lies *.json
//   2. Ist etwas anderes besser, steht der neue Aufbau in einer Datei {"2701": {"s4": "Assist Receive"}} und wird mit neuen Startwerten bestätigt:
//      node tools/pot/pruefen.cjs cc --nur 2701 --aufbau neu.json --ab 50 --n 150 --aus fest.json      (Bericht: jetzt darf nichts mehr besser sein)
//      Mit --fest gilt --aufbau auch für Karten mit einem eigenen Aufbau unter R4 (--ohne r2|r0), sonst behalten die ihren.
//   3. node tools/pot/pruefen.cjs cc --neben [--aufbau neu.json] --teil <i>/4 --aus neben-<i>.json     Nebenwerte, 2+2+2 und was der Aufbau im Match tut
//   4. node tools/pot/pruefen.cjs cc --ohne r2 (und --ohne r0) …      dasselbe wie 1 für die Karte ohne R4 (r2) und ohne R2 und R4 (r0), nur im Club Contest
//   5. node tools/pot/rolle.cjs --neu <alle Dateien, bestätigte zuletzt> --write      trägt alles ein, danach entscheidet bei Gleichstand die Rolle
// Ergebnis je Karte und Platz: [Wahl, Abstand zum Empfohlenen, Messfehler].
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), {GROUPS, SETMAIN} = require('./rolle.cjs');
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args[i + 1]; };
const clone = o => JSON.parse(JSON.stringify(o)), mean = a => a.reduce((s, v) => s + v, 0) / a.length;
const seOf = d => { const m = mean(d); return Math.sqrt(d.reduce((s, v) => s + (v - m) ** 2, 0) / Math.max(1, d.length - 1) / d.length); };
const readWin = (f, key) => { const w = {}; new Function('window', fs.readFileSync(path.join(ROOT, f), 'utf8'))(w); return w[key]; };

// Würfe auf den Nebenwerten je Rolle, wie in der Messung des Guides (tools/potguide/eval.js im Simulator, tools/peak/pot/peakpot.js)
const off = (s, more) => Object.assign({Strength: 10, [s + 'Pct']: 8, [s + 'Flat']: 6, AtkTech: 6, Awareness: 6}, more), def = (s, more) => Object.assign({Spirit: 8, [s + 'Pct']: 8, [s + 'Flat']: 6, DefTech: 6, Reflex: 6}, more);
const ROLLS = {
  power: off('Power', {ReceivePct: 2, ServePct: 2, BlockPct: 2, SaveFlat: 2}), quick: off('Quick', {ReceivePct: 2, ServePct: 2, BlockPct: 2, SaveFlat: 2}),
  block: def('Block', {QuickPct: 4, ServePct: 2, ReceivePct: 2, SaveFlat: 2}), receive: def('Receive', {SetPct: 4, ServePct: 2, SavePct: 2, BlockFlat: 2}),
  set: off('Set', {Strength: 8, ServePct: 4, BlockPct: 2, ReceivePct: 2, SaveFlat: 2}), serve: off('Serve', {Strength: 8, SetPct: 4, BlockPct: 2, ReceivePct: 2, SaveFlat: 2})
};
ROLLS.dump = ROLLS.set;
const KEY = {s4: 'f4', two: 'f2', I: 'fI', II: 'fII', IV: 'fIV', VI: 'fVI'}, CORE = {power: 'Power', quick: 'Quick', block: 'Block', receive: 'Receive', set: 'Set', dump: 'Set', serve: 'Serve'};
const rep2 = (bonus, not) => (GROUPS[bonus] || []).find(s => s !== not);
// b: {s4, two, I, II, IV, VI} -> Potentials für den Simulator; Platz I folgt den Sets, wenn sie den Hauptwert nicht mehr haben (wie in der Messung)
function potOf(r, b) {
  const s2 = rep2(b.two, b.s4), m = [SETMAIN[b.s4], SETMAIN[s2]];
  return {set4: b.s4, set2: s2, I: m.includes(b.I) ? b.I : m.includes(CORE[r]) ? CORE[r] : m[0], II: b.II, IV: b.IV, VI: b.VI, lvl: 12, rolls: Object.assign({}, ROLLS[r])};
}
// alle anderen Wahlen einer Karte: [[Platz, Wahl, Aufbau]]
function others(b, g) {
  const out = [];
  for (const k in KEY) for (const [o] of g[KEY[k]] || []) if (o !== b[k]) { const x = Object.assign({}, b, {[k]: o}); if (rep2(x.two, x.s4)) out.push([k, o, x]); }
  return out;
}
const better = (mode, d, se) => d > (mode === 'cc' ? 0.3 : 0.05) && d > 2.5 * se;
const OFF = {r2: ['R4'], r0: ['R2', 'R4']}, WITHOUT = opt('--ohne', '');   // Resonanz unter R4 oder unter R2: diese Skills hat die Karte dann nicht
const AB = +opt('--ab', 0), seedsOf = n => Array.from({length: n}, (_, i) => 1000 + (AB + i) * 7919);

function loadCC() {
  const C = require('../reso/lib.cjs').loadCC(); C.HFH.DATA = C.D; C.HFH.PTEAM = C.PTEAM;
  const w = {HFH_RAW: null}; new Function('window', 'HFH', fs.readFileSync(path.join(__dirname, 'mem', 'ccmem-page.js'), 'utf8'))(w, C.HFH);
  w.MEMT.init(JSON.parse(fs.readFileSync(path.join(__dirname, 'mem', 'spectr.json'), 'utf8')).team);
  const P = readWin('pot/data.js', 'POTP'), meOf = (t, id) => (t.libero && t.libero.id === id && t.libero) || Object.values(t.slots).find(s => s && s.id === id) || (t.bench || []).find(s => s && s.id === id);
  return {ver: C.HFH.VERSION, cards: P.chars.filter(c => !WITHOUT || (WITHOUT === 'r2' ? c.R4 : c.R2)).map(c => ({id: c.id, n: c.n + (c.v ? ` (${c.v})` : ''), r: c.r, b: clone(c.b[WITHOUT] || c.b.r4), own: !!c.b[WITHOUT], g: c, few: (c.x || []).includes('few')})),
    // je Startwert der Mittelwert über die Gegner, in % des Teams mit dem empfohlenen Aufbau (pots[0])
    values(c, pots, n) {
      const info = w.MEMT.contexts(c.id, c.few, c.r, pots[0]), seeds = seedsOf(info.kind === 'role' ? 4 * n : n);
      const sc = pots.map(pot => info.ctx.map(x => seeds.map(seed => { const t = clone(x.team), me = meOf(t, c.id); me.pot = pot; if (WITHOUT) me.off = OFF[WITHOUT]; return new C.HFH.Sim(C.D, t, Object.assign({region: info.reg}, x.spec ? {oppSpecialty: x.spec} : {}), seed, {}).run().score; })));
      const base = sc[0].map(mean); return sc.map(v => seeds.map((_, i) => 100 * mean(v.map((ctx, k) => ctx[i] / base[k]))));
    },
    // was der Aufbau im Match tut (Feld w des Guides): Aktionen je Match, Anteil am Team-Score, Krits, Wirkung des 4er-Sets, kleinster und größter Wert eines Matches
    acts(c, pot, n) {
      const info = w.MEMT.contexts(c.id, c.few, c.r, pot), games = [];
      for (let i = 0; i < n; i++) {
        const x = info.ctx[i % info.ctx.length], t = clone(x.team); meOf(t, c.id).pot = pot;
        const sim = new C.HFH.Sim(C.D, t, Object.assign({region: info.reg}, x.spec ? {oppSpecialty: x.spec} : {}), 5000 + i * 104729, {}), g = {a: {}, k: {}, off: [0, 0], def: [0, 0]};
        const add = (k, v) => { g.k[k] = (g.k[k] || 0) + v; };
        sim.on('action', a => {
          if (a.actor.id !== c.id) return;
          const side = {serve: 1, set: 1, spike: 1, dump: 1}[a.type] ? g.off : g.def, st = k => { const b = a.actor.buffs.find(q => q.key === k); return b ? b.stacks || 1 : 0; };
          g.a[a.type] = (g.a[a.type] || 0) + 1; side[0]++; if (a.crit) side[1]++; add('acts', 1);
          const on = SET_ON[pot.set4]; if (on) on({a, sim, add, st, HFH: C.HFH});
        });
        sim.on('receiveEnd', e => { if (e.a && e.a.actor.id === c.id && e.quality === 'PERFECT') add('perfect', 1); });
        sim.on('heal', e => { if (e.p && e.p.id === c.id && e.src === 'Power Rise' && e.n > 0) add('heal', 1); });
        const r = sim.run(), me = r.per && r.per.find(q => q.id === c.id); g.sh = [me ? me.power : 0, r.score]; games.push(g);
      }
      return activity(games, pot.set4);
    }};
}
// Zählwerke je 4er-Set und was daraus angezeigt wird (a, b), wie in der Messung des Guides (whyown.js, 18.12.2026)
const SET_ON = {
  'Status EnH.': ({a, add, st}) => { add('stacks', st('se4')); if (a.actor.stamina < 70) add('low', 1); },
  'Power Vibe': ({a, add, HFH}) => { if (HFH.isPower(a)) { add('hits', 1); if (a.crit) add('crits', 1); } }, 'Power Rise': ({a, add, HFH}) => { if (HFH.isPower(a)) add('hits', 1); },
  'Morale Surge': ({sim, add}) => { if (sim.isAwakened()) add('awake', 1); },
  'Rapid Quick Attack': ({a, add, st, HFH}) => { if (HFH.isQuick(a)) { add('hits', 1); add('stacks', st('rq4')); } }, 'Sharp Sense': ({a, add, HFH}) => { if (HFH.isQuick(a)) { add('hits', 1); if (a.crit) add('crits', 1); } },
  'Awareness EnH.': ({add, st}) => add('stacks', st('ae4q')), 'Precise Block': ({a, add}) => { if (a.type === 'block') { add('hits', 1); if (a.opp && a.opp.sub === 'power') add('crits', 1); } },
  'Block Movement': ({a, sim, add, HFH}) => { if (a.type === 'block') { add('hits', 1); if (sim.frontRow().some(q => q !== a.actor && HFH.blockTypes(q))) add('crits', 1); } },
  'Forceful Guard': ({a, add}) => { if ((a.type === 'receive' || a.type === 'block') && a.crit) add('hits', 1); }, 'Supreme Receive': ({a, add}) => { if (a.type === 'receive') { add('hits', 1); if (a.opp && a.opp.sub === 'quick') add('crits', 1); } },
  'Precise Serve': ({a, add}) => { if (a.type === 'serve') add('hits', 1); }, 'Precise Set': ({a, add}) => { if (a.type === 'set') add('hits', 1); }, 'Setter Dump': ({a, add}) => { if (a.type === 'dump') add('hits', 1); }
};
const r1 = v => Math.round(v * 10) / 10, share = (a, b) => b ? Math.round(100 * a / b) : 0;
const setVal = (s4, k, n) => {
  const per = r1((k.hits || 0) / n), part = share(k.crits || 0, k.hits || 0);
  return {'Status EnH.': {a: r1((k.stacks || 0) / (k.acts || 1)), b: share(k.low || 0, k.acts || 0)}, 'Power Vibe': {a: part}, 'Power Rise': {a: per, b: r1((k.heal || 0) / n)}, 'Morale Surge': {a: share(k.awake || 0, k.acts || 0)},
    'Rapid Quick Attack': {a: r1((k.stacks || 0) / (k.hits || 1))}, 'Sharp Sense': {a: part}, 'Awareness EnH.': {a: r1((k.stacks || 0) / (k.acts || 1))}, 'Precise Block': {a: part}, 'Block Movement': {a: part},
    'Forceful Guard': {a: per}, 'Assist Receive': {a: r1((k.perfect || 0) / n)}, 'Supreme Receive': {a: part}, 'Precise Serve': {a: per}, 'Precise Set': {a: per}, 'Setter Dump': {a: per}}[s4] || {};
};
function activity(games, s4) {
  const n = games.length, sum = f => games.reduce((s, g) => s + (f(g) || 0), 0), range = f => { const v = games.map(f).filter(x => x != null && isFinite(x)); return v.length ? [Math.min(...v), Math.max(...v)] : null; };
  const k = {}; for (const g of games) for (const q in g.k) k[q] = (k[q] || 0) + g.k[q];
  const a = {}, acts = {}; for (const t of ['spike', 'serve', 'set', 'dump', 'receive', 'block', 'save']) { const m = r1(sum(g => g.a[t]) / n); if (m) acts[t] = range(g => g.a[t] || 0); if (m >= 0.1) a[t] = m; }
  const per = games.map(g => setVal(s4, g.k, 1));
  return {a, sh: r1(100 * sum(g => g.sh[0]) / (sum(g => g.sh[1]) || 1)), cO: share(sum(g => g.off[1]), sum(g => g.off[0])), cD: share(sum(g => g.def[1]), sum(g => g.def[0])), s: setVal(s4, k, n),
    m: {acts, share: range(g => g.sh[1] ? r1(100 * g.sh[0] / g.sh[1]) : null), a: range((g => per[games.indexOf(g)].a)), b: range(g => per[games.indexOf(g)].b)}};
}
function loadPeak() {
  const P = require('../peak/pot/peakpot.js'), K = readWin('peak/peak-pot-data.js', 'PEAK_POT');
  return {ver: P.HFH.VERSION, cards: Object.keys(K.chars).map(id => { const g = K.chars[id]; return {id: +id, n: P.D.charById[id].name, r: g.r, b: {s4: g.s4, two: g.b2, I: g.I, II: g.II, IV: g.IV, VI: g.VI}, g}; }),
    values(c, pots, n) { const ch = P.D.charById[c.id], {ctx} = P.contexts(ch); return pots.map(pot => P.play(ctx, ch, pot, seedsOf(n))); },
    // in welchen Teams er gespielt hat (Felder sd, own und st in PEAK_POT)
    where(c) { const {ctx, st} = P.contexts(P.D.charById[c.id]); return Object.assign({sd: ctx.map(x => x.side).join(''), own: ctx.every(x => x.own) ? 1 : 0}, st ? {st: 1} : {}); }};
}
// je Nebenwert sechs Treffer mehr, dazu das gespeicherte 2+2+2 und (Peak) der Aufbau ganz ohne Potentials
function extras(L, mode, c, n) {
  const pot = potOf(c.r, c.b), subs = c.g.subs || c.g.b.r4.subs, keys = subs.map(x => x[0]), three = c.g.t3 && c.g.t3[0], more = keys.map(k => Object.assign({}, pot, {rolls: Object.assign({}, pot.rolls, {[k]: (pot.rolls[k] || 0) + 6})}));
  const mains = three && [...new Set(three.map(x => SETMAIN[x]))], I3 = three && (mains.includes(pot.I) ? pot.I : mains[0]);
  const list = [pot, ...more, ...(three ? [Object.assign({}, pot, {I: I3, sets: Object.fromEntries(three.map(x => [x, 2]))})] : []), ...(mode === 'peak' ? [null] : [])];
  const v = L.values(c, list, n), diff = i => { const d = v[i].map((x, j) => x - v[0][j]); return [mean(d), seOf(d)]; }, per = mode === 'cc' ? 1 / 6 : 15 / 6, r = x => +x.toFixed(mode === 'cc' ? 4 : 3);
  const out = {b: c.b, m: v[0].length, subs: keys.map((k, i) => { const [d, se] = diff(i + 1); return [k, r(d * per), r(se * per)]; }).sort((p, q) => q[1] - p[1])};
  if (three) { const [d, se] = diff(keys.length + 1); out.t3 = [three, I3, r(d), r(se)]; }
  if (mode === 'peak') { const [d, se] = diff(list.length - 1); out.g = r(-d); out.gs = r(se); Object.assign(out, L.where(c)); } else out.w = L.acts(c, pot, 60);
  return out;
}
function measure(mode) {
  const n = +opt('--n', mode === 'cc' ? 50 : 20), [part, parts] = opt('--teil', '0/1').split('/').map(Number), only = opt('--nur', '') && opt('--nur').split(',').map(Number), out = path.resolve(opt('--aus', `pruefen-${mode}-${part}.json`));
  const kind = args.includes('--neben') ? 'neben' : 'plaetze', L = mode === 'cc' ? loadCC() : loadPeak(), res = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, 'utf8')) : {mode, kind, ver: L.ver, n, ab: AB, ...(WITHOUT ? {ohne: WITHOUT} : {}), cards: {}};
  const neu = opt('--aufbau', '') ? JSON.parse(fs.readFileSync(opt('--aufbau'), 'utf8')) : {};
  const list = L.cards.filter((c, i) => only ? only.includes(c.id) : i % parts === part).filter(c => !res.cards[c.id]);
  for (const c of list) {
    const t0 = Date.now(); let say; if (!c.own || args.includes('--fest')) Object.assign(c.b, neu[c.id]);   // hat die Karte ohne R4 einen eigenen Aufbau, bleibt der (mit --fest gilt auch hier --aufbau)
    if (kind === 'neben') { const x = res.cards[c.id] = Object.assign({n: c.n, r: c.r}, extras(L, mode, c, n)); say = x.subs.map(q => `${q[0]} ${q[1]}`).join(', '); }
    else {
      const alt = others(c.b, c.g), v = L.values(c, [c.b, ...alt.map(x => x[2])].map(b => potOf(c.r, b)), n), o = {};
      alt.forEach(([k, w], i) => { const d = v[i + 1].map((x, j) => x - v[0][j]); (o[k] = o[k] || []).push([w, +mean(d).toFixed(3), +seOf(d).toFixed(3)]); });
      res.cards[c.id] = {n: c.n, r: c.r, b: c.b, o}; say = hits(mode, res.cards[c.id]).join(', ') || 'stimmt';
    }
    fs.writeFileSync(out, JSON.stringify(res)); console.log(`${c.id} ${c.n} ${c.r}: ${say} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  }
}
const hits = (mode, c) => Object.entries(c.o).flatMap(([k, l]) => l.filter(x => better(mode, x[1], x[2])).map(x => `${k} ${c.b[k]} -> ${x[0]} +${x[1]} ± ${x[2]}`));
function report(files) {
  const all = files.map(f => JSON.parse(fs.readFileSync(f, 'utf8'))), mode = all[0].mode, cards = Object.assign({}, ...all.map(x => x.cards)); let bad = 0;
  for (const id in cards) { const c = cards[id], hit = hits(mode, c); if (hit.length) { bad++; console.log(`${id} ${c.n} (${c.r}): ${hit.join(', ')}`); } }
  console.log(`${mode}, Simulator ${all[0].ver}: bei ${bad} von ${Object.keys(cards).length} Karten ist eine andere Wahl messbar besser`);
}
module.exports = {potOf, others, better, ROLLS};
if (require.main === module) { if (args[0] === '--lies') report(args.slice(1)); else if (args[0] === 'cc' || args[0] === 'peak') measure(args[0]); else { console.log('cc oder peak angeben, siehe Kopf der Datei'); process.exit(2); } }
