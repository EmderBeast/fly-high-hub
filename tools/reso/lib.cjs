// Gemeinsames für die Resonanz-Rechnung (22.12.2026): CC-Seite in Node laden, eigenes Bestteam je Karte holen, Matches spielen.
// Der Motor kommt aus cc/index.html (= sim/core, siehe tools/sim/LIESMICH.md), die Teams aus HFH.PTEAM (eigenes Bestteam je
// Karte und Gegner-Specialty) und HFH.TIER2 (Rang = Score des eigenen Bestteams in % des besten Teams).
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(process.env.HUB || path.join(__dirname, '..', '..'));
const clone = o => JSON.parse(JSON.stringify(o));
const SK = ['S1', 'S2', 'S3', 'S4'], OPPS = ['receive', 'power', 'quick', 'block'];
function ctx() { const c = {console}; c.window = c; c.self = c; c.globalThis = c; c.navigator = {}; return vm.createContext(c); }
function loadCC() {
  const h = require('../cc-seite.cjs')(p => fs.readFileSync(path.join(ROOT, p), 'utf8')), a = h.indexOf('// ---- engine.js'), z = h.indexOf('// ---- art.js');
  const m = h.match(/<script type="application\/json" id="hfh-data">([\s\S]*?)<\/script>/);
  if (a < 0 || z < 0 || !m) throw new Error('cc/index.html: Motor oder Daten nicht gefunden');
  const c = ctx(); c.HFH = {}; vm.runInContext(h.slice(a, z), c, {filename: 'cc-core.js'});
  const grab = name => { const k = 'root.HFH.' + name + ' = ', i = h.indexOf(k); if (i < 0) return null; return JSON.parse(h.slice(i + k.length, h.indexOf('\n', i)).replace(/;\s*$/, '')); };
  return {HFH: c.HFH, D: c.HFH.loadData(JSON.parse(m[1].replace(/<\\\//g, '</'))), TIER2: grab('TIER2'), PTEAM: grab('PTEAM')};
}
// wie ptTeam() der CC-Seite: Spieler, Coach und Cheers aus den Listen des Pakets einsetzen
function ptTeam(C, reg, id, sp) {
  const R = C.PTEAM[reg], x = R && R.T[id] && R.T[id][sp]; if (!x) return null;
  const t = clone(x[3]), P = i => i == null ? null : clone(R.P[i]);
  for (const s in t.slots) t.slots[s] = P(t.slots[s]);
  t.libero = P(t.libero); t.bench = t.bench.map(P); t.coach = clone(R.C[t.coach]); t.cheer = clone(R.H[t.cheer]);
  return t;
}
const members = t => [...Object.values(t.slots), t.libero, ...t.bench].filter(Boolean);
const withSkill = (t, id, skill) => { const x = clone(t); for (const p of members(x)) if (p.id === id) p.skill = Object.assign({}, skill); return x; };
const seedOf = i => 1000 + i * 7919;
function play(C, team, reg, sp, i) { return new C.HFH.Sim(C.D, clone(team), Object.assign(C.HFH.defaultCC(), {oppSpecialty: sp, region: reg}), seedOf(i), {}).run(); }
// Skill-Stufen: höchste je Skill der Karte, Summe, Resonanz-Stufe (wie HFH.resFromSkills)
const skMax = (C, ch) => { const m = C.HFH.skillMaxOf(ch), o = {}; for (const k of SK) if (ch.skills[k]) o[k] = m[k]; return o; };
const skBase = (C, ch) => { const o = {}; for (const k of SK) if (ch.skills[k]) o[k] = 1; return o; };
const skKey = s => SK.map(k => s[k] == null ? '-' : s[k]).join('');
const skSum = s => SK.reduce((a, k) => a + (s[k] || 0), 0);
module.exports = {ROOT, clone, SK, OPPS, loadCC, ptTeam, members, withSkill, seedOf, play, skMax, skBase, skKey, skSum};
