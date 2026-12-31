// Potentials und Memories: Bei Gleichstand entscheidet die Rolle (25.12.2026).
// Emder, 23.12.2026: „bei Spielern, bei denen es nur Rauschen ist, wird geschaut, was die für eine Rolle haben, und das wird dann genommen.“
// Anlass: Kenma (Term-End) ist Zuspieler, der Guide empfahl ihm das 2er-Set mit Power Attack, weil es im Test 0,01 % vor Set lag. Das ist Zufall, sieht aber
// aus wie ein Fehler.
//
// Die Regel, für jede Karte, CC und Peak getrennt:
//   - Passt die gemessene Nummer 1 zu dem, was die Karte im Match tut, bleibt sie stehen, auch wenn etwas anderes gleich gut ist (niemand soll umbauen).
//   - Passt sie nicht, und etwas Passendes ist gleich gut (CC unter 0,3 %, Peak im Messfehler, wie die Seite es auch anzeigt), wird das Passende empfohlen.
//   - Ist sie messbar besser, bleibt sie stehen, auch wenn sie nicht zur Rolle passt.
// Die gemessenen Zahlen ändern sich nicht. Das Empfohlene steht in seiner Liste vorne und behält seinen Abstand: f2 = [["Set", -0.01], ["Power", 0], …] heißt
// „empfohlen wird Set, Power lag im Test 0,01 % davor“. Hat die Rolle entschieden, steht der Platz im Feld rl (rl: ["two"]), und die Seiten sagen es dazu.
//
// Gespeicherte Empfehlungen: HFH.POT_GUIDE und HFH.POT_RES (cc/index.html, daraus pot/data.js), peak/peak-pot-data.js, pot/mem-data.js. Bot, Web-Chat, Team Coach
// und die Bilder der Build-Links lesen alle von dort.
//   node tools/pot/rolle.cjs            zeigt, was die Regel ändern würde (Exit 1, wenn etwas offen ist)
//   node tools/pot/rolle.cjs --neu <dateien>     trägt vorher neue Messungen ein (tools/pot/pruefen.cjs, spätere Dateien gewinnen)
//   node tools/pot/rolle.cjs --write    schreibt es (CC: teilt die Seite dafür kurz auf und wieder zu, braucht python3), danach tools/pot/build.cjs und
//                                       MODES=… tools/pot/mem/shots.cjs <ids> für die Bilder; Prüfung: tools/pot/rolle-test.cjs
// Nach einer neuen Messung läuft die Regel von selbst mit (tools/peak/pot/mkdata.js, tools/pot/mem/mkmem.cjs); für CC einmal --write.
'use strict';
const fs = require('fs'), path = require('path'), {execFileSync} = require('child_process');
const ROOT = path.join(__dirname, '..', '..');

// ---------------------------------------------------------------- was passt zu welcher Rolle
const GROUPS = {Power: ['Status EnH.', 'Morale Surge', 'Power Vibe', 'Power Rise'], Quick: ['Rapid Quick Attack', 'Sharp Sense'], Set: ['Precise Set', 'Precise Serve', 'Setter Dump'],
  Block: ['Precise Block', 'Block Movement'], Receive: ['Assist Receive', 'Supreme Receive'], Awareness: ['Awareness EnH.'], Reflex: ['Forceful Guard']};
// Hauptwert auf Platz I je Set (HFH.setStat)
const SETMAIN = {'Status EnH.': 'Power', 'Morale Surge': 'Power', 'Power Vibe': 'Power', 'Power Rise': 'Power', 'Rapid Quick Attack': 'Quick', 'Sharp Sense': 'Quick', 'Awareness EnH.': 'Quick',
  'Precise Set': 'Set', 'Precise Serve': 'Set', 'Setter Dump': 'Set', 'Precise Block': 'Block', 'Block Movement': 'Block', 'Forceful Guard': 'Block', 'Assist Receive': 'Receive', 'Supreme Receive': 'Receive'};
// der Grundwert, mit dem seine wichtigste Aktion rechnet (ein Setter Dump rechnet mit Set)
const CORE = {power: 'Power', quick: 'Quick', block: 'Block', receive: 'Receive', set: 'Set', dump: 'Set', serve: 'Serve'};
const DEFENDS = {block: 1, receive: 1};
const BASIC = {Power: 1, Quick: 1, Set: 1, Serve: 1, Block: 1, Receive: 1, Save: 1};
// 2 = macht genau das stärker, was er tut; 1 = hilft dabei; was fehlt, passt nicht
const FOUR = {
  power: {'Status EnH.': 2, 'Power Vibe': 2, 'Power Rise': 2, 'Morale Surge': 2}, quick: {'Rapid Quick Attack': 2, 'Sharp Sense': 2, 'Awareness EnH.': 2},
  block: {'Precise Block': 2, 'Block Movement': 2, 'Forceful Guard': 1}, receive: {'Assist Receive': 2, 'Supreme Receive': 2, 'Forceful Guard': 1},
  set: {'Precise Set': 2, 'Setter Dump': 1}, dump: {'Setter Dump': 2, 'Precise Set': 1}, serve: {'Precise Serve': 2}
};
const TWO = {power: {Power: 2, Awareness: 1}, quick: {Quick: 2, Awareness: 1}, block: {Block: 2, Reflex: 1}, receive: {Receive: 2, Reflex: 1}, set: {Set: 2, Awareness: 1}, dump: {Set: 2, Awareness: 1},
  serve: {Awareness: 2}};   // kein Set gibt Serve; die Krit-Chance hilft jedem Aufschlag
// kind: s4 | two | I | II | IV | VI. c: {r: Rolle, pos: Position, x: Merker der Prüfung (aw/rf = Krits sind erzwungen, der Wert bringt ihm nichts)}
function fit(kind, c, o) {
  const x = c.x || [], setter = c.pos === 'S';
  if ((o === 'Awareness' && x.includes('aw')) || (o === 'Reflex' && x.includes('rf'))) return 0;
  if (kind === 's4') return (FOUR[c.r] || {})[o] || (setter && o === 'Precise Set' ? 1 : 0);   // ein Zuspieler stellt auch, wenn seine Rolle Block oder Aufschlag ist
  if (kind === 'two') return (TWO[c.r] || {})[o] || (setter && o === 'Set' ? 1 : 0);
  if (kind === 'I') return c.r === 'serve' ? 1 : o === CORE[c.r] ? 2 : 0;   // Platz I kennt kein Serve
  // II trägt nur Angriffswerte, IV nur Abwehrwerte: auf dem Platz der anderen Seite gibt es für seine Rolle nichts zu wählen
  if ((kind === 'II' && DEFENDS[c.r]) || (kind === 'IV' && !DEFENDS[c.r])) return 1;
  if (o === CORE[c.r]) return 2;
  return !BASIC[o] || (setter && o === 'Set') ? 1 : 0;   // Strength, Awareness, Technique … wirken auf jede Aktion ihrer Seite
}
// gleich gut wie die beste Wahl: dieselben Grenzen wie auf der Seite (pot/app.js isTie)
const TIE = {cc: () => 0.3, peak: se => Math.max(0.05, 2 * (se || 0))};
const tie = (mode, d, se) => d > -TIE[mode](se);

// ---------------------------------------------------------------- Sets und Hauptwerte einer Karte
// b: {s4, two, I, II, IV, VI} (wird geändert), L: {s4: f4, two: f2, I: fI, …} gemessene Listen [Wahl, Abstand zur besten, Messfehler]
// Rückgabe: [[Platz, vorher, nachher, Abstand]], geänderte Listen stehen in L
const mainsOf = (s4, two) => [...new Set([SETMAIN[s4], SETMAIN[(GROUPS[two] || []).find(s => s !== s4) || s4]])];
const at = (list, o) => (list || []).find(x => x[0] === o);
const front = (list, o) => { const e = at(list, o); return e ? [e, ...list.filter(x => x !== e)] : list; };
function choose(mode, c, b, L) {
  const out = [], f = (k, o) => fit(k, c, o);
  const take = (k, o, d) => { out.push([k, b[k], o, d]); b[k] = o; L[k] = front(L[k], o); };
  const better = (k, extra) => (L[k] || []).filter(x => x[0] !== b[k] && f(k, x[0]) > 0).map(x => { const e = extra ? extra(x[0]) : [0, 0]; return [x[0], x[1] + e[0], Math.hypot(x[2] || 0, e[1])]; })
    .filter(x => tie(mode, x[1], x[2])).sort((p, q) => f(k, q[0]) - f(k, p[0]) || q[1] - p[1])[0];
  // was ein neues Set auf Platz I kostet: gibt keines der beiden Sets den bisherigen Hauptwert mehr her, kommt der Abstand des neuen dazu
  const slotI = (s4, two) => {
    const m = mainsOf(s4, two); if (m.includes(b.I)) return null;
    const known = m.map(o => at(L.I, o)).filter(Boolean);   // lieber ein gemessener Hauptwert als ein ungeprüfter
    return (known.length ? known : m.map(o => [o, 0, 0])).slice().sort((p, q) => f('I', q[0]) - f('I', p[0]) || q[1] - p[1])[0];
  };
  const cost = (s4, two) => { const i = slotI(s4, two); return i ? [i[1], i[2] || 0] : [0, 0]; };
  for (const k of ['s4', 'two']) {
    if (f(k, b[k]) > 0) continue;
    const n = better(k, o => k === 's4' ? cost(o, b.two) : cost(b.s4, o)); if (!n) continue;
    const i = k === 's4' ? slotI(n[0], b.two) : slotI(b.s4, n[0]);
    take(k, n[0], at(L[k], n[0])[1]); if (i) take('I', i[0], i[1]);
    const m = mainsOf(b.s4, b.two); L.I = m.length < 2 ? null : (L.I || []).filter(x => m.includes(x[0])); if (L.I && L.I.length < 2) L.I = null;   // nur was die neuen Sets hergeben
  }
  for (const k of ['I', 'II', 'IV', 'VI']) { if (f(k, b[k]) > 0 || (k === 'I' && !L.I)) continue; const n = better(k); if (n) take(k, n[0], n[1]); }
  return out;
}
// Plätze, auf denen etwas anderes sicher besser war als das Empfohlene (dieselbe Grenze wie „besser“ in pruefen.cjs). Hier darf nichts stehen: neu messen oder umstellen
// Jede Wahl zählt mit ihrem eigenen Messfehler. Bei der besten steht 0 (Abstand zu sich selbst), ihr Fehler steht beim Empfohlenen.
const behind = (mode, L) => KINDS.filter(k => L[k] && L[k].slice(1).some(x => { const own = L[k][0], d = x[1] - own[1], se = x[1] === 0 && !x[2] ? own[2] : x[2]; return d > (mode === 'cc' ? 0.3 : 0.05) && d > 2.5 * (se || 0); }));
// Plätze, auf denen die Rolle entschieden hat: Etwas, das nicht zu ihr passt, lag im Test vorn
const decided = (c, b, L) => KINDS.filter(k => { const own = at(L[k], b[k]), top = own && L[k].reduce((p, q) => q[1] > p[1] ? q : p, own); return top && top !== own && !fit(k, c, top[0]) && fit(k, c, b[k]) > 0; });
const mark = (g, rl) => { if (rl.length) g.rl = rl; else delete g.rl; };

// ---------------------------------------------------------------- Memories
// Passt der Effekt zu dem, was die Karte tut? Der Text wird in Teile zerlegt. Es zählen die Teile, die etwas erhöhen (nicht beim Gegner), und die Bedingungen,
// in denen der Träger selbst seine Aktion macht („When the equipper performs a Receive“).
const SPIKE = String.raw`|\bspik(?:e|es|ing|er's)\b`;
const ACTION = {power: new RegExp(String.raw`\bPower (?:Attack|ATK|stat|Spikes?)\b|(?<!Quick )` + SPIKE.slice(1), 'i'), quick: new RegExp(String.raw`\bQuick (?:Attack|ATK|Spikes?)\b|(?<!Power )` + SPIKE.slice(1), 'i'),
  block: /\bblock(?:s|ing|er's)?\b/i, receive: /\b(?:receives?|receiving|saves?)\b/i, set: /\bsets?\b/i, dump: /\b(?:sets?|setter dumps?)\b/i, serve: /\b(?:serves?|serving|service)\b/i};
const HELP = {off: /\b(?:Awareness|Strength|(?:Attack|ATK) Technique)\b/i, def: /\b(?:Reflex|Spirit|(?:Defense|DEF) Technique)\b/i};
const ANY = /\b(?:basic|base|offensive) stats\b|\bcorresponding\b|\byour (?:side|sides|team|players|on-court|front row|back row)\b|\ballied\b|\bteammates?\b|\bequipper's side\b|\bteam morale\b/i;   // wirkt auf alles oder auf das ganze Team
// 3 = stärkt zuerst genau seine Aktion, 2 = stärkt sie unter anderem, 1 = hilft dabei oder dem ganzen Team, 0 = bringt ihm für seine Rolle nichts
function memFit(c, text) {
  const t = String(text || '').replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim(), cut = x => x.split(/[.;](?!\d)|,(?! and )/).map(y => y.trim()), parts = cut(t), first = cut(t.split(/[.;](?!\d)/)[0]);
  const also = {Li: 'receive', S: 'set'}[c.pos], hit = x => ACTION[c.r].test(x);
  const up = parts.filter(x => /increas|\bgains?\b|\breceives? \d+ stack/i.test(x) && !/oppos|opponent/i.test(x) && !/stat bonus/i.test(x));
  const own = parts.filter(x => /\b(?:when|whenever|after|if)\b.*\bequipper(?! has)|\bwhen (?:serving|blocking|spiking|casting)\b/i.test(x) && !/ignores blocks|stat bonus/i.test(x)).map(x => x.replace(/\b(?:and|if) (?:the |an )?oppo.*$/i, ''));
  if ([...up, ...own].some(hit)) return up.some(x => first.includes(x) && hit(x)) ? 3 : 2;
  return up.some(x => HELP[DEFENDS[c.r] ? 'def' : 'off'].test(x) || ANY.test(x) || (also && ACTION[also].test(x))) ? 1 : 0;   // ein Libero nimmt immer an, ein Zuspieler stellt immer
}
// list: [Memory, Abstand zur besten, Messfehler], beste zuerst; eff(id) = Effekttext. Rückgabe [Liste, null | [vorher, nachher, Abstand]]
function chooseMem(mode, c, list, eff) {
  if (!list || list.length < 2 || !ACTION[c.r] || list[0][0] === c.own || memFit(c, eff(list[0][0])) > 0) return [list, null];
  const f = x => memFit(c, eff(x[0])), n = list.slice(1).filter(x => tie(mode, x[1], x[2]) && f(x) > 1).sort((p, q) => f(q) - f(p) || q[1] - p[1])[0];   // nur eine, die seine Aktion wirklich stärkt
  return n ? [front(list, n[0]), [list[0][0], n[0], n[1]]] : [list, null];
}

// ---------------------------------------------------------------- die gespeicherten Daten
const KEY = {s4: 'f4', two: 'f2', I: 'fI', II: 'fII', IV: 'fIV', VI: 'fVI'}, KINDS = Object.keys(KEY);
const listsOf = g => Object.fromEntries(KINDS.map(k => [k, g[KEY[k]] || null]));
const put = (g, L) => { for (const k of KINDS) if (KEY[k] in g || L[k]) g[KEY[k]] = L[k]; };
// ein Eintrag aus HFH.POT_GUIDE.chars; res: {r2, r0} = HFH.POT_RES.st[…][id] (Aufbau ohne R4 und ohne R2, d = wo er sich messbar unterscheidet)
function card(g, pos, res) {
  const c = {r: g.r, pos, x: g.x}, L = listsOf(g), out = choose('cc', c, g, L), rl = decided(c, g, L); mark(g, rl); if (!out.length) return out;
  put(g, L); follow(g, res, out.map(x => x[0]));
  return out;
}
// die Aufbauten für niedrige Resonanz übernehmen die geänderten Plätze, außer dort war etwas anderes messbar besser
function follow(g, res, slots) {
  for (const e of [res && res.r2, res && res.r0]) if (e) {
    for (const k of slots) { if (!e.d || e.d[k] == null) e[k] = g[k]; else if (e[k] === g[k]) { delete e.d[k]; if (!Object.keys(e.d).length) delete e.d; } }
    const m = mainsOf(e.s4, e.two); if (!m.includes(e.I)) e.I = m.includes(g.I) ? g.I : m[0];
  }
}
// ein Eintrag aus window.PEAK_POT.chars (b2 = Bonus des 2er-Sets, s2 = das Set selbst)
const peakBuild = g => ({s4: g.s4, two: g.b2, I: g.I, II: g.II, IV: g.IV, VI: g.VI});
function putPeak(g, b) { Object.assign(g, {s4: b.s4, b2: b.two, I: b.I, II: b.II, IV: b.IV, VI: b.VI}); if ((GROUPS[b.two] || []).indexOf(g.s2) < 0 || g.s2 === g.s4) g.s2 = GROUPS[b.two].find(s => s !== g.s4) || g.s4; }
// Die Messfehler gelten gegen das bisher Empfohlene. Stellt die Rolle um, kommt der Fehler des neuen Empfohlenen dazu
function rebase(was, now) {
  const err = x => x[0] === was[0][0] ? 0 : x[1] === 0 && !x[2] ? was[0][2] || 0 : x[2] || 0, own = err(now[0]), add = v => +Math.hypot(v, own).toFixed(3);
  return now.map((x, i) => x[1] === 0 ? [x[0], 0, 0] : [x[0], x[1], add(err(i ? x : now.find(y => y[1] === 0) || x))]);
}
function cardPeak(g, pos) {
  const c = {r: g.r, pos, x: g.x}, b = peakBuild(g), L = listsOf(g), was = Object.assign({}, L), out = choose('peak', c, b, L); mark(g, decided(c, b, L)); if (!out.length) return out;
  for (const [k] of out) if (was[k] && L[k] && L[k][0][0] !== was[k][0][0]) L[k] = rebase(was[k], L[k]);
  put(g, L); putPeak(g, b);
  return out;
}

// ---------------------------------------------------------------- neue Messungen eintragen (Ergebnisse von tools/pot/pruefen.cjs)
// Liste eines Platzes: das Empfohlene vorne, dann nach Wert; Abstände zur besten Wahl. Im Club Contest steht der Messfehler nur dabei, wo etwas vor dem Empfohlenen liegt (bei der besten Wahl erst ab 0,3 %, er steht beim Empfohlenen):
// Er zeigt, dass auch das kein sicherer Vorsprung ist (behind)
function listOf(mode, b, alt) {
  const all = [[b, 0, 0], ...alt], best = all.reduce((p, q) => q[1] > p[1] ? q : p), r = x => +x.toFixed(mode === 'cc' ? 2 : 3) || 0;
  return front(all.sort((p, q) => q[1] - p[1]).map(x => [x[0], r(x[1] - best[1]), ...(mode === 'cc' ? (x[0] === b ? (best[1] >= 0.3 ? [r(best[2] || 0)] : []) : x !== best && x[1] > 0 ? [r(x[2] || 0)] : []) : [x === best ? 0 : x[2] || best[2]])]), b);
}
function subsOf(g, subs, cc) {
  const idle = {aw: 'Awareness', rf: 'Reflex'}, none = (g.x || []).map(x => idle[x]);   // Krits sind erzwungen: der Nebenwert bringt ihm nichts
  return subs.map(([k, v, se]) => [k, none.includes(k) ? 0 : v, ...(cc ? [] : [se])]).sort((p, q) => q[1] - p[1]);
}
// c: Eintrag aus einer Datei; Rückgabe: geänderte Plätze [[Platz, vorher, nachher]]
function enter(mode, g, c) {
  const cc = mode === 'cc', b = cc ? g : peakBuild(g), out = KINDS.filter(k => b[k] !== c.b[k]).map(k => [k, b[k], c.b[k]]);
  for (const [k, , o] of out) b[k] = o; if (!cc) putPeak(g, b);
  if (c.o) for (const k of KINDS) g[KEY[k]] = k === 'I' && mainsOf(b.s4, b.two).length < 2 ? null : c.o[k] ? listOf(mode, b[k], c.o[k]) : g[KEY[k]] && front(g[KEY[k]], b[k]);
  if (c.subs) {
    g.subs = subsOf(g, c.subs, cc);
    if (c.t3) g.t3 = cc ? [c.t3[0], +c.t3[2].toFixed(2)] : c.t3;
    if (cc) g.w = c.w; else { Object.assign(g, {g: c.g, gs: c.gs, n: c.m, sd: c.sd, own: c.own}); if (c.st) g.st = 1; else delete g.st; }
  }
  return out;
}
// Aufbau ohne R4 (r2) oder ohne R2 und R4 (r0): eigener Eintrag nur, wo er dort messbar besser ist als der normale. e: bisheriger Eintrag oder undefined
// c ohne Plätze (nur --neben): der Eintrag bleibt und bekommt die neuen Nebenwerte, wenn sie mit genau diesem Aufbau gemessen sind. Sonst bleiben die
// bisherigen, und der Aufbau wird genannt
function enterRes(g, c, e) {
  const subs = c.subs && subsOf(g, c.subs, true); if (!c.o) { if (e && KINDS.some(k => e[k] !== c.b[k])) { console.warn(`Nebenwerte nicht übernommen (bitte neu messen): gemessen mit ${KINDS.map(k => c.b[k]).join(' + ')}, empfohlen ist ${KINDS.map(k => e[k]).join(' + ')}`); return e; } return e ? Object.assign(e, {subs}) : null; }
  const d = {}, b = Object.assign({}, c.b);
  for (const k of KINDS) if (b[k] !== g[k] && k !== 'I') { const n = at(c.o[k], g[k]); if (n && n[1] <= -0.3) d[k] = +(-n[1]).toFixed(2); else b[k] = g[k]; }
  const m = mainsOf(b.s4, b.two), i = at(c.o.I, g.I); if (!m.includes(b.I)) b.I = m.includes(g.I) ? g.I : m[0]; else if (b.I !== g.I && m.includes(g.I)) { if (i && i[1] <= -0.3) d.I = +(-i[1]).toFixed(2); else b.I = g.I; }
  return Object.keys(d).length ? Object.assign(b, {d, subs: subs || e && e.subs || g.subs}) : null;
}
// die Memory, die zu einer Karte gehört, trägt ihren Namen samt Fassung
function ownMems(M, chars) {
  const by = new Map(Object.entries(M.m).map(([id, m]) => [String(m[1] || '').toUpperCase(), +id])), out = new Map();
  for (const c of chars) { const id = by.get((c.n + (c.v ? ` (${c.v})` : '')).toUpperCase()); if (id) out.set(c.id, id); }
  return out;
}
// POT_MEM: beide Modi, Tier 5 und Tier 1. cardOf(mode, id) -> {r: Rolle, pos: Position, own: seine eigene Memory}
function mems(M, cardOf) {
  const out = [], eff = i => id => (M.m[id] || [])[i];
  for (const [k, mode] of [['c', 'cc'], ['p', 'peak']]) for (const id in M[k]) for (const [t, i] of [['t5', 4], ['t1', 5]]) {
    const [l, ch] = chooseMem(mode, cardOf(mode, +id), M[k][id][t], eff(i)); if (ch) { M[k][id][t] = l; out.push([mode, +id, t, ...ch]); }
  }
  return out;
}

const readWin = (f, key) => { const w = {}; new Function('window', fs.readFileSync(path.join(ROOT, f), 'utf8'))(w); return w[key]; };
// {…} nach einer Marke lesen und ersetzen (JSON steht in der Seite in einer Zeile)
function jsonAt(src, mark) {
  const a = src.indexOf(mark); if (a < 0) throw new Error('Marke fehlt: ' + mark);
  let i = a + mark.length, n = 0, s = false; const z = i;
  for (; i < src.length; i++) { const c = src[i]; if (s) { if (c === '\\') i++; else if (c === '"') s = false; } else if (c === '"') s = true; else if (c === '{') n++; else if (c === '}' && !--n) break; }
  return {from: z, to: i + 1, val: JSON.parse(src.slice(z, i + 1))};
}
// Dateien von pruefen.cjs zusammenlegen: {cc | peak | r2 | r0: {ver, cards: {id: {b, o, subs, …}}}}, spätere gewinnen
function gather(files) {
  const got = {}, same = (p, q) => KINDS.every(k => p[k] === q[k]);
  for (const f of files) {
    const x = JSON.parse(fs.readFileSync(f, 'utf8')), q = got[x.ohne || x.mode] = got[x.ohne || x.mode] || {cards: {}}; q.ver = x.ver;
    for (const id in x.cards) q.cards[id] = Object.assign({}, q.cards[id], x.cards[id], {[x.kind === 'neben' ? 'bs' : 'bo']: x.cards[id].b});
  }
  for (const k in got) for (const id in got[k].cards) { const c = got[k].cards[id]; c.b = c.bo || c.bs; if (c.bo && c.bs && !same(c.bo, c.bs)) throw new Error(`${k} ${id}: Plätze und Nebenwerte sind mit verschiedenen Aufbauten gemessen`); }
  return got;
}
const today = () => { const d = new Date(); return [d.getDate(), d.getMonth() + 1].map(x => String(x).padStart(2, '0')).join('.') + '.' + d.getFullYear(); };
// alles, was neue Messungen (files) und danach die Regel an den gespeicherten Daten ändern; mit write schreibt sie es
function run(write, files = []) {
  const page = path.join(ROOT, 'cc', 'index.html'), py = a => execFileSync('python3', ['-B', path.join(ROOT, 'tools', 'cc-schlank.py'), ...a], {cwd: ROOT, stdio: 'pipe'});
  const out = {neu: [], cc: [], peak: [], mem: []}, got = gather(files), full = require('../cc-seite.cjs')(f => { try { return fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch (e) { return null; } });
  const HEAD = {G: /HFH\.POT_GUIDE = \{date: '[^']+', ver: '[^']+'/, R: /HFH\.POT_RES = \{date: '[^']+', ver: '[^']+'/}, head = (n, ver) => `HFH.${n} = {date: '${today()}', ver: '${ver}'`;
  const G = jsonAt(full, /HFH\.POT_GUIDE = \{date: '[^']+', [\s\S]*?chars: /.exec(full)[0]), R = jsonAt(full, /HFH\.POT_RES = \{date: '[^']+', ver: '[^']+', st: /.exec(full)[0]), POT = readWin('pot/data.js', 'POTP');
  const pos = new Map(POT.chars.map(c => [c.id, c.pos])), before = [JSON.stringify(G.val), JSON.stringify(R.val)], res = JSON.parse(before[1]), low = id => ({r2: R.val.r2[id], r0: R.val.r0[id]}), all = (q, cards) => q && Object.keys(cards).every(id => q.cards[id] && q.cards[id].o);
  const pf = 'peak/peak-pot-data.js', PK = readWin(pf, 'PEAK_POT'), mf = 'pot/mem-data.js', M = readWin(mf, 'POT_MEM'), own = ownMems(M, POT.chars);
  if (got.cc) for (const id in got.cc.cards) { const ch = enter('cc', G.val[id], got.cc.cards[id]); if (ch.length) { follow(G.val[id], low(id), ch.map(x => x[0])); out.neu.push(['cc', +id, ch]); } }
  if (got.peak) for (const id in got.peak.cards) { const ch = enter('peak', PK.chars[id], got.peak.cards[id]); if (ch.length) out.neu.push(['peak', +id, ch]); }
  const lower = slots => { for (const st of ['r2', 'r0']) if (got[st]) for (const id in got[st].cards) if (!!got[st].cards[id].o === slots) {
    const was = R.val[st][id], e = enterRes(G.val[id], got[st].cards[id], was), txt = x => x ? KINDS.filter(k => x[k] !== G.val[id][k]).map(k => x[k]).join(' + ') || 'wie sonst' : 'wie sonst'; if (e) R.val[st][id] = e; else delete R.val[st][id];
    if (txt(was) !== txt(e)) out.neu.push([st, +id, [['Aufbau', txt(was), txt(e)]]]);
  } };
  lower(true);
  for (const id in G.val) { const ch = card(G.val[id], pos.get(+id), low(id)); if (ch.length) out.cc.push([+id, ch]); }
  lower(false);   // nur Nebenwerte: erst jetzt steht fest, welcher Aufbau empfohlen wird
  for (const id in PK.chars) { const ch = cardPeak(PK.chars[id], pos.get(+id)); if (ch.length) out.peak.push([+id, ch]); }
  out.mem = mems(M, (mode, id) => ({r: ((mode === 'peak' ? PK.chars : G.val)[id] || {}).r, pos: pos.get(id), own: own.get(id)}));
  if (write) {
    if (JSON.stringify(G.val) !== before[0] || JSON.stringify(R.val) !== before[1]) {
      py(['--voll']);
      let s = fs.readFileSync(page, 'utf8'); const put = (was, now) => { if (s.split(was).length !== 2) throw new Error('steht nicht genau einmal in cc/index.html: ' + String(was).slice(0, 60)); s = s.split(was).join(now); };
      put(before[0], JSON.stringify(G.val)); put(before[1], JSON.stringify(R.val));
      if (all(got.cc, G.val)) put(HEAD.G.exec(s)[0], head('POT_GUIDE', got.cc.ver)); if (all(got.r2, res.r2) && all(got.r0, res.r0)) put(HEAD.R.exec(s)[0], head('POT_RES', got.r2.ver));
      fs.writeFileSync(page, s); py([]);
    }
    const swap = (f, key, val, top = x => x) => { const p = path.join(ROOT, f), s = fs.readFileSync(p, 'utf8'), m = `window.${key} = `, a = s.indexOf(m) + m.length; fs.writeFileSync(p, top(s.slice(0, a)) + JSON.stringify(val) + ';\n'); };
    if (all(got.peak, PK.chars)) { const n = Object.values(PK.chars).map(g => g.n); Object.assign(PK, {date: today(), ver: got.peak.ver, seeds: {hi: Math.max(...n), lo: Math.min(...n)}}); }
    if (got.peak || out.peak.length) swap(pf, 'PEAK_POT', PK, t => t.replace(/match engine on [\d.]+\./, `match engine on ${PK.date}`.replace(/\.?$/, '.')));
    if (out.mem.length) swap(mf, 'POT_MEM', M);
  }
  return out;
}

module.exports = {fit, memFit, choose, chooseMem, decided, behind, listsOf, card, cardPeak, enter, enterRes, listOf, mems, ownMems, run, mainsOf, GROUPS, SETMAIN};
if (require.main === module) {
  const args = process.argv.slice(2), write = args.includes('--write'), files = args.includes('--neu') ? args.slice(args.indexOf('--neu') + 1).filter(x => !x.startsWith('--')) : [], o = run(write, files), POT = readWin('pot/data.js', 'POTP'), M = readWin('pot/mem-data.js', 'POT_MEM');
  const nm = new Map(POT.chars.map(c => [c.id, `${c.n}${c.v ? ' (' + c.v + ')' : ''} ${c.pos}`])), mem = id => { const m = M.m[id] || []; return `${m[1] || m[0]} ${m[2]}`; };
  for (const [k, id, ch] of o.neu) console.log('neu gemessen', k, id, nm.get(id), ch.map(([p, a, b]) => `${p}: ${a} -> ${b}`).join(', '));
  for (const k of ['cc', 'peak']) for (const [id, ch] of o[k]) console.log(k, id, nm.get(id), ch.map(([p, a, b, d]) => `${p}: ${a} -> ${b} (${d})`).join(', '));
  for (const [mode, id, t, a, b, d] of o.mem) console.log('memory', mode, t, id, nm.get(id), `${mem(a)} -> ${mem(b)} (${d})`);
  const n = o.cc.length + o.peak.length + o.mem.length;
  console.log(n ? `${o.cc.length} Karten im Club Contest, ${o.peak.length} in Peak, ${o.mem.length} Memory-Listen${write ? ' geschrieben' : ' offen: --write'}` : 'nichts offen');
  process.exit(n && !write ? 1 : 0);
}
