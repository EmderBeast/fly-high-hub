#!/usr/bin/env node
// Alles messen, was ein ausführliches CC-Team-Video über ein Bestteam der Seite sagt (Emder 24.12.2026):
// wer zuspielt, wer angreift, wer annimmt; was jeder Skill/jede Resonanz dem Team bringt (auch den Mitspielern);
// Score je Resonanz-Stufe R1..R6; Top 3 Memorys auf Tier 1 und Tier 5; Potentials; was ohne [Inspired] fehlt.
//
//   node tools/video/cc-team/analyse.cjs <BEST_B_JP_R|...> <ausgabe.jsonl>
//
// Je Messung eine Zeile; vorhandene Zeilen werden beim Neustart übersprungen. Nur die Zahlen DIESES Spielers ändern sich,
// der Rest des Teams bleibt, alle Varianten spielen dieselben Seeds (gepaart). d = %-Punkte gegen das Team der Seite.
'use strict';
const fs = require('fs'), path = require('path');
const L = require('../../reso/lib.cjs'), {SK, clone} = L;
const [, , KEY, OUT] = process.argv;
if (!KEY || !OUT) { console.error('node tools/video/cc-team/analyse.cjs <BEST_B_..> <ausgabe.jsonl>'); process.exit(2); }
const C = L.loadCC(), H = C.HFH;
const html = require('../../cc-seite.cjs')(p => fs.readFileSync(path.join(L.ROOT, p), 'utf8'));
const m = html.match(new RegExp('^const ' + KEY + ' = (\\{.*\\});\\s*$', 'm'));
if (!m) throw new Error(KEY + ' nicht in cc/index.html');
const TEAM = Object.assign(JSON.parse(m[1]), {cheer: H.cheerTeam(H.cheerMax())});
const reg = /_JP_/.test(KEY) ? 'jp' : 'gl', opp = {R: 'receive', P: 'power', Q: 'quick', B: 'block'}[KEY.slice(-1)];
const N = {base: 600, screen: 80, fine: 400, step: 300};

const RESO = {}; { const w = {}; new Function('window', fs.readFileSync(path.join(L.ROOT, 'reso', 'data.js'), 'utf8'))(w); Object.assign(RESO, w.RESO || w.RESO_DATA || Object.values(w)[0]); }
const done = new Map();
if (fs.existsSync(OUT)) for (const l of fs.readFileSync(OUT, 'utf8').split('\n')) if (l.trim()) { const x = JSON.parse(l); done.set(x.k, x); }
const save = x => { done.set(x.k, x); fs.appendFileSync(OUT, JSON.stringify(x) + '\n'); };

function match(team, i, hook) {
  const S = new H.Sim(C.D, clone(team), Object.assign(H.defaultCC(), {oppSpecialty: opp, region: reg}), L.seedOf(i), {});
  if (hook) hook(S);
  return S.run();
}
const BASE = [];
const base = n => { for (let i = BASE.length; i < n; i++) BASE.push(match(TEAM, i).score); return BASE; };
const mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
// gepaarter Unterschied in % des Seiten-Teams, mit Standardfehler
function diff(team, n, hook) {
  const b = base(n), d = [];
  for (let i = 0; i < n; i++) d.push(match(team, i, hook).score - b[i]);
  const mb = mean(b.slice(0, n)), md = mean(d), sd = Math.sqrt(mean(d.map(x => (x - md) ** 2)) / n);
  return {d: Math.round(1000 * md / mb) / 10, se: Math.round(1000 * sd / mb) / 10, n};
}
const once = (k, fn) => { if (!done.has(k)) save(Object.assign({k}, fn())); return done.get(k); };
const withPlayer = (id, f) => { const t = clone(TEAM); for (const p of L.members(t)) if (p.id === id) f(p); return t; };

// 1. Grundwerte und Rollen: Zuspiele, Angriffe, Annahmen, [Inspired] je Spieler
once('roles', () => {
  const acts = {}, insp = {}, pts = {}; let rallies = 0;
  for (let i = 0; i < N.base; i++) {
    const r = match(TEAM, i, S => { const em = S.emit.bind(S); S.emit = (e, a) => {
      if (e === 'action' && a.actor) { const x = acts[a.actor.id] || (acts[a.actor.id] = {}); x[a.type] = (x[a.type] || 0) + 1 / N.base; if (a.actor.st.inspired) insp[a.actor.id] = (insp[a.actor.id] || 0) + 1 / N.base; }
      return em(e, a); }; });
    BASE[i] = r.score; rallies += r.rallies / N.base;
    for (const p of r.per || []) pts[p.id] = (pts[p.id] || 0) + (p.power || 0) / N.base;
  }
  return {score: Math.round(mean(BASE)), rallies, acts, insp, power: pts};
});
base(N.base);

const ids = L.members(TEAM).map(p => p.id);
// Bindungen: welche wirken, was fehlt ohne jede, und was die Bond-Sterne ausmachen
once('bonds', () => { let S0; match(TEAM, 0, S => { S0 = S; }); return {list: S0.activeBonds.map(b => ({id: b.id, name: b.name, late: b.late, kind: b.kind}))}; });
for (const b of done.get('bonds').list) once(`bond:${b.id}`, () => { const keep = H.BONDS[b.id]; H.BONDS[b.id] = null; try { return diff(TEAM, N.step); } finally { H.BONDS[b.id] = keep; } });
for (const n of [1, 3]) once(`bondstar:${n}`, () => diff(Object.assign(clone(TEAM), {bondStar: n, bondStars: null}), N.step));
// 2. ohne [Inspired]
if (ids.includes(5501)) once('noInspired', () => diff(TEAM, N.fine, S => { for (const q of S.players) Object.defineProperty(q.st, 'inspired', {get: () => false, set() {}, configurable: true}); }));

for (const id of ids) {
  const ch = C.D.charById[id], me = L.members(TEAM).find(p => p.id === id);
  // 3. jeden Skill und jede Resonanz-Wirkung einzeln abschalten
  for (const s of ['S1', 'S2', 'S3', 'S4', 'R2', 'R4']) if (ch.skills[s]) once(`off:${id}:${s}`, () => diff(withPlayer(id, p => { p.off = [s]; }), N.step));
  // 4. Resonanz-Stufen: Skill-Stufen dieses Spielers senken, Ult zuletzt senken
  const max = L.skMax(C, ch), cur = L.skBase(C, ch);
  // Reihenfolge wie die Resonanz-Seite (reso/data.js), damit Video und Seite dasselbe sagen; sonst Ult zuerst
  const page = RESO.cc && RESO.cc[reg] && RESO.cc[reg].find(x => x.id === id);
  const order = page ? page.ord.map(o => o[0]) : ['S4', 'S3', 'S2', 'S1'].filter(k => cur[k] != null);
  for (let sum = L.skSum(cur), top = L.skSum(max), step = 0; ; sum += 2) {
    if (page) { while (L.skSum(cur) < Math.min(sum, top)) { const k = order[step++]; cur[k]++; } }
    else { let g = 0; while (L.skSum(cur) < Math.min(sum, top) && g++ < 40) for (const k of order) { if (cur[k] < max[k] && L.skSum(cur) < Math.min(sum, top)) cur[k]++; } }
    const R = H.resFromSkills(ch, cur);
    if (L.skSum(cur) < top) once(`reso:${id}:${R}`, () => Object.assign({R, skill: Object.assign({}, cur)}, diff(withPlayer(id, p => { p.skill = Object.assign({}, cur); }), N.step)));
    else break;
  }
  // 5. Memorys auf Tier 5 und Tier 1: alle passenden grob, die besten 6 genau
  // wie auf der Seite (memGlobal): in Global nur Memorys von Karten, die es dort gibt; der Name ist "Wirkung: KARTE"
  const owner = x => { const n = (/: (.*)$/.exec(x.name) || [])[1]; return n && C.D.characters.find(c => c.name === n); };
  const fit = C.D.memories.filter(x => x.pos === ch.pos && (reg === 'jp' || !owner(x) || H.isGlobal(owner(x).id)));
  for (const tier of [5, 1]) once(`mem:${id}:${tier}`, () => {
    const set = (mid) => withPlayer(id, p => { p.memory = mid ? {id: mid, lv: tier} : null; });
    const rough = fit.map(x => [x.id, diff(set(x.id), N.screen).d]).sort((a, b) => b[1] - a[1]);
    const keep = rough.slice(0, 6).map(x => x[0]);
    if (me.memory && !keep.includes(me.memory.id)) keep.push(me.memory.id);
    const none = diff(set(null), N.fine);
    const top = keep.map(mid => Object.assign({id: mid, name: C.D.memById[mid].name}, diff(set(mid), N.fine))).sort((a, b) => b.d - a.d);
    return {tier, none, top, checked: fit.length, worn: me.memory ? me.memory.id : null};
  });
  // 6. Potentials: ganz ohne, und mit durchschnittlich guten statt perfekten Nebenwerten
  once(`pot:none:${id}`, () => diff(withPlayer(id, p => { p.pot = null; }), N.step));
  if (H.avgTeam) once(`pot:avg:${id}`, () => { const a = H.avgTeam(clone(TEAM)), q = L.members(a).find(p => p.id === id); return diff(withPlayer(id, p => { p.pot = q.pot; }), N.step); });
  console.log(KEY, ch.name, 'fertig');
}
console.log('fertig', KEY);
