// Bei Gleichstand entscheidet die Rolle (tools/pot/rolle.cjs, Emder 23.12.2026), und alle Stellen empfehlen dasselbe.
//  1. die Regel an erfundenen Karten: Gleichstand, messbar besser, passt schon, erzwungene Krits, Messfehler in Peak, Memories
//  2. die gespeicherten Daten (CC, Peak, niedrige Resonanz, Memories): nichts ist offen, das Empfohlene steht in jeder Liste vorn, der Merker rl stimmt
//  3. Kenma (Term-End), der Anlass: Er stellt zu, also Set und nicht Power Attack
//  4. Seite „Potentials“, „Warum?“-Texte, Bot-Wissen und Build-Bilder nennen dieselben Sets wie der Guide
// Run: node tools/pot/rolle-test.cjs   (ohne Browser, wenige Sekunden)
'use strict';
const fs = require('fs'), path = require('path'), R = require('./rolle.cjs');
const ROOT = path.join(__dirname, '..', '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), win = (f, key) => { const w = {}; new Function('window', read(f))(w); return w[key]; };
let bad = 0; const ok = (c, t, more) => { console.log((c ? 'ok   ' : 'FAIL ') + t + (c || more == null ? '' : `: ${String(more).slice(0, 400)}`)); if (!c) bad++; };

// ---------- 1. die Regel ----------
const lists = more => Object.assign({f4: [['Precise Set', 0]], f2: [['Set', 0], ['Awareness', -1]], fI: null, fII: [['Set', 0], ['Strength', -2]], fIV: [['Spirit', 0], ['Reflex', -0.1]], fVI: [['Set', 0], ['AtkTech', -3]]}, more);
const setter = more => Object.assign({r: 'set', s4: 'Precise Set', two: 'Set', I: 'Set', II: 'Set', IV: 'Spirit', VI: 'Set', subs: []}, lists(more));
let g = Object.assign(setter({f2: [['Power', 0], ['Set', -0.01], ['Awareness', -0.4]]}), {two: 'Power', fI: [['Set', 0], ['Power', -0.5]]}); R.card(g, 'S', {});
ok(g.two === 'Set' && JSON.stringify(g.f2) === '[["Set",-0.01],["Power",0],["Awareness",-0.4]]' && String(g.rl) === 'two', 'Zuspieler, Power 0,01 % vor Set: empfohlen wird Set, die Messwerte bleiben, der Platz ist vermerkt', JSON.stringify(g));
ok(g.I === 'Set' && g.fI === null, 'Platz I folgt den neuen Sets: Beide geben Set, also gibt es dort nichts mehr zu wählen', JSON.stringify([g.I, g.fI]));
g = Object.assign(setter({f2: [['Power', 0], ['Set', -0.5]]}), {two: 'Power', fI: [['Set', 0], ['Power', -0.5]]}); R.card(g, 'S', {});
ok(g.two === 'Power' && !g.rl, 'Power 0,5 % besser als Set: messbar besser bleibt, auch wenn es nicht zur Rolle passt', JSON.stringify(g));
g = setter({f2: [['Set', -0.02], ['Awareness', 0]]}); R.card(g, 'S', {});
ok(g.two === 'Set' && !g.rl, 'das Empfohlene passt schon: Niemand muss für 0,02 % umbauen', JSON.stringify(g));
g = Object.assign(setter({f2: [['Awareness', 0], ['Set', -0.1]]}), {two: 'Awareness', x: ['aw']}); R.card(g, 'S', {});
ok(g.two === 'Set', 'erzwungene Krits: Awareness bringt ihm nichts, bei Gleichstand kommt Set', JSON.stringify(g));
const far1 = (d, se) => { const x = setter({f2: R.listOf('cc', 'Set', [['Awareness', d, se], ['Power', -1, 0.2]])}); return [R.behind('cc', R.listsOf(x)).join(), JSON.stringify(x.f2[0])].join(' '); };
ok(far1(1.4, 0.6) === ' ["Set",-1.4,0.6]' && far1(1.4, 0.3) === 'two ["Set",-1.4,0.3]' && far1(0.2, 0.01) === ' ["Set",-0.2]', 'das Empfohlene darf nur zurückliegen, solange der Vorsprung nicht sicher ist (1,4 bei ±0,6 ja, bei ±0,3 nein)', [far1(1.4, 0.6), far1(1.4, 0.3), far1(0.2, 0.01)].join(' | '));
const hidden = [['cc', [['Reflex', 1.4, 0.6], ['Spirit', 1, 0.1]]], ['peak', [['Reflex', 0.2, 0.1], ['Spirit', 0.18, 0.02]]]].map(([m, l]) => R.behind(m, {IV: R.listOf(m, 'Block', l)}).join());
ok(hidden.join() === 'IV,IV', 'auch die zweitbeste Wahl zählt mit ihrem eigenen Messfehler', hidden.join(' | '));
const close = R.behind('cc', {IV: R.listOf('cc', 'Block', [['Reflex', 0.8, 0.6], ['Spirit', 0.299, 0.6]])}), turned = Object.assign(setter(), {b2: 'Power', s2: 'Power Rise', f2: [['Power', 0, 0], ['Quick', -0.01, 0.02], ['Set', -0.18, 0.1]]});
R.cardPeak(turned, 'S');
ok(!close.length, 'knapp unter 0,3 % mit großem Messfehler ist kein sicherer Vorsprung', close.join());
ok(turned.b2 === 'Set' && JSON.stringify(turned.f2) === '[["Set",-0.18,0.1],["Power",0,0],["Quick",-0.01,0.102]]' && !R.behind('peak', R.listsOf(turned)).length, 'stellt die Rolle um, gelten die Messfehler danach gegen die neue Wahl', JSON.stringify(turned.f2));
const build = {s4: 'Precise Set', two: 'Set', I: 'Set', II: 'Strength', IV: 'Spirit', VI: 'Set'}, sub = b => R.enterRes(setter(), {b, subs: [['SetPct', 0.1, 0.01], ['Strength', 0.3, 0.01]]}, {...build, d: {IV: 0.5}, subs: [['SetPct', 9]]});
const low = sub(build), entry = II => ({...build, II, d: {IV: 0.5}, subs: [['SetPct', 9]]}), one = [['SetPct', 0.1, 0.01]], quiet = f => { const w = console.warn; let n = 0; console.warn = () => n++; try { return [f(), n]; } finally { console.warn = w; } };
const fresh = R.enterRes(setter(), {b: {...build, II: 'Set'}, subs: one}, entry('Set')), [stale, told] = quiet(() => R.enterRes(setter(), {b: build, subs: one}, entry('Set')));
ok(JSON.stringify(low) === JSON.stringify({...build, d: {IV: 0.5}, subs: [['Strength', 0.3], ['SetPct', 0.1]]}), 'niedrige Resonanz: neue Nebenwerte kommen an, der Aufbau bleibt', JSON.stringify(low));
ok(fresh.subs[0][1] === 0.1 && stale.subs[0][1] === 9 && told === 1, 'niedrige Resonanz: Nur Nebenwerte vom empfohlenen Aufbau zählen, sonst bleiben die bisherigen, mit Hinweis', JSON.stringify([fresh.subs, stale.subs, told]));
const pk = se => { const x = {r: 'dump', s4: 'Setter Dump', s2: 'Status EnH.', b2: 'Power', I: 'Set', II: 'Set', IV: 'Spirit', VI: 'Set', f4: [['Setter Dump', 0, 0]], f2: [['Power', 0, 0], ['Set', -0.08, se]], fI: [['Set', 0, 0], ['Power', -0.1, 0.02]], fII: null, fIV: null, fVI: null}; R.cardPeak(x, 'S'); return x; };
ok(pk(0.05).b2 === 'Set' && pk(0.05).s2 === 'Precise Set' && pk(0.02).b2 === 'Power', 'Peak: Im Messfehler (0,08 bei ±0,05) entscheidet die Rolle, außerhalb (0,08 bei ±0,02) die Messung', JSON.stringify([pk(0.05), pk(0.02)]));
const eff = {1: "Increases equipper's Power Attack stat by 20%", 2: "Increases equipper's Set stat by 20%", 3: "When the equipper performs a Block, reduces the opponent's Receive stat"}, m = (l, c) => R.chooseMem('cc', Object.assign({r: 'set', pos: 'S'}, c), l, id => eff[id]);
ok(m([[1, 0, 0], [2, -0.1, 0.1]])[0][0][0] === 2 && m([[1, 0, 0], [2, -0.6, 0.1]])[0][0][0] === 1, 'Memories: gleich gut nimmt die, die sein Set stärkt, messbar besser bleibt');
ok(m([[1, 0, 0], [2, -0.1, 0.1]], {own: 1})[1] === null, 'seine eigene Memory bleibt vorn, wenn sie die beste ist');

// ---------- 2. die gespeicherten Daten ----------
const open = R.run(false), P = win('pot/data.js', 'POTP'), PK = win('peak/peak-pot-data.js', 'PEAK_POT'), M = win('pot/mem-data.js', 'POT_MEM'), byId = new Map(P.chars.map(c => [c.id, c]));
ok(!open.cc.length && !open.peak.length && !open.mem.length, 'die Regel ist überall angewendet', `offen sind ${open.cc.length} Karten im Club Contest, ${open.peak.length} in Peak und ${open.mem.length} Memory-Listen: node tools/pot/rolle.cjs --write`);
const KEY = {s4: 'f4', two: 'f2', I: 'fI', II: 'fII', IV: 'fIV', VI: 'fVI'}, wrong = [];
const check = (mode, id, b, x, pos) => { for (const k in KEY) { const l = x[KEY[k]]; if (!l) { if ((x.rl || []).includes(k)) wrong.push(`${mode} ${id} ${k} vermerkt ohne Liste`); continue; }
  if (l[0][0] !== b[k]) wrong.push(`${mode} ${id} ${k}: empfohlen ${b[k]}, vorn steht ${l[0][0]}`);
  const top = l.reduce((p, q) => q[1] > p[1] ? q : p), c = {r: x.r, pos, x: x.x}, by = top !== l[0] && !R.fit(k, c, top[0]) && R.fit(k, c, l[0][0]) > 0; if (by !== (x.rl || []).includes(k)) wrong.push(`${mode} ${id} ${k}: Merker rl ${by ? 'fehlt' : 'zu viel'}`); } };
for (const c of P.chars) check('cc', c.id, c.b.r4, c, c.pos);
for (const id in PK.chars) { const x = PK.chars[id]; check('peak', id, Object.assign({}, x, {two: x.b2}), x, (byId.get(+id) || {}).pos); }
const far = P.chars.flatMap(c => R.behind('cc', R.listsOf(c)).map(k => `cc ${c.id} ${k}`)).concat(Object.keys(PK.chars).flatMap(id => R.behind('peak', R.listsOf(PK.chars[id])).map(k => `peak ${id} ${k}`)));
ok(!far.length, 'nirgends lag etwas anderes sicher vor dem Empfohlenen', far.join(', ') + ': mit neuen Startwerten nachmessen (tools/pot/pruefen.cjs --nur … --ab …)');
ok(!wrong.length, 'das Empfohlene steht in jeder Liste vorn, und rl nennt genau die Plätze, auf denen die Rolle entschieden hat', wrong.join(' | '));
const sets = (s4, two) => R.mainsOf(s4, two), noI = P.chars.flatMap(c => Object.entries(c.b).filter(([, b]) => b && !sets(b.s4, b.two).includes(b.I)).map(([k]) => `${c.id} ${k}`)).concat(Object.keys(PK.chars).filter(id => !sets(PK.chars[id].s4, PK.chars[id].b2).includes(PK.chars[id].I)));
ok(!noI.length, 'Platz I trägt überall einen Hauptwert, den die Sets hergeben', noI.join(', '));

// ---------- 3. Kenma (Term-End) ----------
const k = byId.get(5801), kp = PK.chars[5801];
ok(k && k.pos === 'S' && k.b.r4.two === 'Set' && kp.b2 !== 'Power', `Kenma (Term-End) stellt zu: 2er-Set ${k.b.r4.two} im Club Contest, ${kp.b2} in Peak, nicht Power`);

// ---------- 4. überall dasselbe ----------
const page = require('../cc-seite.cjs')(), json = mark => { const a = page.indexOf(mark) + mark.length; let i = a, n = 0, s = false; for (; i < page.length; i++) { const c = page[i]; if (s) { if (c === '\\') i++; else if (c === '"') s = false; } else if (c === '"') s = true; else if (c === '{') n++; else if (c === '}' && !--n) break; } return JSON.parse(page.slice(a, i + 1)); };
const G = json(/HFH\.POT_GUIDE = \{date: '[^']+', [\s\S]*?chars: /.exec(page)[0]), W = (() => { const h = {}; new Function('HFH', read(P.why))(h); return h.POT_WHY; })(), stand = /HFH\.POT_GUIDE = \{date: '([^']+)', ver: '([^']+)'/.exec(page), not = P.chars.filter(c => !G[c.id] || ['s4', 'two', 'I', 'II', 'IV', 'VI'].some(x => G[c.id][x] !== c.b.r4[x]));
ok(!not.length && P.ver === stand[2] && P.date === stand[1], 'Seite „Potentials“ (pot/data.js) und CC-Simulator (HFH.POT_GUIDE) empfehlen dasselbe, mit demselben Stand', `${not.map(c => c.id).join(', ')} ${P.date} ${P.ver} / ${stand[1]} ${stand[2]}: node tools/pot/build.cjs`);
const say = Object.keys(G).filter(id => !((W.chars || {})[id] || []).some(p => p.slice(1).some(t => t.includes(G[id].s4))));
// die Texte rechnen immer mit dem Simulator des Hubs, der darf neuer sein als die Messung des Guides
const num = v => v.split('.').reduce((a, x) => a * 1000 + +x, 0), day = d => +d.split('.').reverse().join('');
ok((num(W.ver) > num(stand[2]) || (W.ver === stand[2] && day(W.date) >= day(stand[1]))) && !say.length, 'die „Warum?“-Texte sind nicht älter als der Guide und nennen das empfohlene 4er-Set', `${W.date} ${W.ver}, ohne Set: ${say.join(', ')}: node tools/pot/warum.cjs --from <Simulator>`);
const {cards} = require('./mem/og.cjs'), pics = cards(), two = b => (P.groups[b] || []), off = [];
for (const c of P.chars) if (pics.cc[c.id] && !(pics.cc[c.id].d.includes(`4× ${c.b.r4.s4} + 2× `) && two(c.b.r4.two).some(s => pics.cc[c.id].d.includes(s)))) off.push('cc ' + c.id);
for (const id in PK.chars) if (pics.peak[id] && !(pics.peak[id].d.includes(`4× ${PK.chars[id].s4} + 2× `) && two(PK.chars[id].b2).some(s => pics.peak[id].d.includes(s)))) off.push('peak ' + id);
ok(!off.length, 'die Vorschau der Build-Links nennt dieselben Sets', off.join(', '));
console.log(bad ? `\n${bad} FAILED` : '\nalles ok'); process.exit(bad ? 1 : 0);
