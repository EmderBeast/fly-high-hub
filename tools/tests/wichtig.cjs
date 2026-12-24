#!/usr/bin/env node
// Welche offenen Tests sind für die besten Teams am wichtigsten? (24.12.2026, Emders Auftrag)
// Für jedes Bestteam (CC: die acht festen der CC-Seite + wichtig-teams.json; Peak: je Region bestes Angriffs- und
// Abwehrteam) wird jeder noch nicht bestätigte Effekt aus list.json einzeln abgeschaltet und dieselben Matches noch einmal
// gespielt. Der Verlust (CC: Score in %, Peak: Siegquote in Punkten) ist die Wichtigkeit des Tests: So viel hängt an etwas,
// das noch kein echtes Match gezeigt hat.
//   Skill / Resonanz: cfg.off der Karte. "from the bench": wie Skill, nur Karten, die auf der Bank bleiben. Memory: nur der
//   Effekt, die Grundwerte bleiben. Bond: der Bond ohne Wirkung. ":out" / ":lib" (bleibt der Effekt nach dem Wechsel?):
//   die Gegenannahme zum Simulator: bei Karten verschwindet das Gegebene beim Verlassen des Feldes, bei Bonds bleibt es.
// Aufruf: node tools/tests/wichtig.cjs [CC-Matches=200] [Peak-Matches je Gegner=100] [Prozesse=4]
// Schreibt tools/tests/wichtig.json, danach node tools/tests/build.cjs.
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..');
const L = require('../reso/lib.cjs');
const clone = L.clone;
const NEED = 3, SPS = {r: 'receive', p: 'power', q: 'quick', b: 'block'};
const mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);

// ------------------------------------------------------------------ Teams
function ccTeams() {
  const h = fs.readFileSync(path.join(ROOT, 'cc/index.html'), 'utf8'), out = [];
  for (const reg of ['g', 'jp']) for (const s of 'rpqb') {
    const k = `const BEST_B_${reg.toUpperCase()}_${s.toUpperCase()} = `, i = h.indexOf(k);
    if (i < 0) throw new Error('cc/index.html: ' + k + 'fehlt');
    const team = JSON.parse(h.slice(i + k.length, h.indexOf('\n', i)).replace(/;\s*$/, ''));
    out.push({id: `cc:${reg === 'g' ? 'gl' : 'jp'}:${SPS[s]}`, mode: 'cc', reg: reg === 'g' ? 'gl' : 'jp', sp: SPS[s], team});
  }
  const extra = path.join(__dirname, 'wichtig-teams.json');
  if (fs.existsSync(extra)) for (const t of JSON.parse(fs.readFileSync(extra, 'utf8'))) out.push(Object.assign({mode: 'cc'}, t));
  return out;
}
let PEAK = null;
function loadPeak() {
  if (PEAK) return PEAK;
  process.env.LIVE = '../../peak';
  PEAK = require('../peak/harness9.js')();
  return PEAK;
}
function peakTeams() {
  const {M} = loadPeak(), cell = {}; for (const r of M.res) cell[r[0] + ':' + r[1]] = r[2];
  const atk = M.atk.map((x, i) => ({x, i})).filter(q => !q.x.hist), def = M.def.map((x, j) => ({x, i: j})).filter(q => !q.x.hist);
  const a = atk.map(q => Object.assign({v: mean(def.map(d => cell[q.i + ':' + d.i] || 0))}, q)).sort((p, q) => q.v - p.v);
  const d = def.map(q => Object.assign({v: 1 - mean(atk.map(x => cell[x.i + ':' + q.i] || 0))}, q)).sort((p, q) => q.v - p.v);
  const out = [];
  for (const [side, list, opp] of [['a', a, d], ['d', d, a]]) for (const reg of ['gl', 'jp']) {
    const best = list.find(q => reg === 'jp' || q.x.global); if (!best) continue;
    if (out.some(t => t.side === side && t.i === best.i)) continue;
    const opps = opp.filter(q => reg === 'jp' || q.x.global).slice(0, 8).map(q => q.i);
    out.push({id: `peak:${reg}:${side}`, mode: 'peak', reg, side, i: best.i, opps, team: (side === 'a' ? M.atk : M.def)[best.i].team});
  }
  return out;
}

// ------------------------------------------------------------------ welche Effekte stehen in diesem Team?
const members = t => [...Object.values(t.slots), t.libero, ...(t.bench || [])].filter(Boolean);
function effects(D, HFH, team, open) {
  const m = members(team), by = new Map(m.map(p => [p.id, p]));
  const starters = new Set([...Object.values(team.slots), team.libero].filter(Boolean).map(p => p.id));
  const ins = new Set((team.subs || []).map(s => s.in)), outs = new Set((team.subs || []).map(s => s.out));
  const plays = id => starters.has(id) || ins.has(id);
  const lib = team.libero ? team.libero.id : null, role = id => (D.charById[id] || {}).pos, out = [];
  // Libero-Wechsel: er nimmt den Platz eines Startspielers seiner Zielposition ein
  const behindLib = id => !!lib && team.liberoFor !== 'off' && starters.has(id) && id !== lib && role(id) === (team.liberoFor || 'MB');
  for (const it of open) {
    const k = it.k;
    if (it.t === 'b' || k[0] === 'b') {
      const [b, suf] = k.slice(1).split(':'), bond = (D.bonds || []).find(x => x.id === +b); if (!bond) continue;
      if (!bond.chars.every(id => by.has(id) && plays(id))) continue;
      if (suf === 'out' && !bond.chars.some(id => outs.has(id))) continue;
      if (suf === 'lib' && !bond.chars.some(behindLib)) continue;
      out.push({k, kind: suf ? 'bond-' + suf : 'bond', bond: +b, chars: bond.chars});
    } else if (it.t === 'm') {
      const mid = +k.slice(1); if (m.some(p => p.memory && p.memory.id === mid && plays(p.id))) out.push({k, kind: 'mem', mem: mid});
    } else {
      const [id, slot, suf] = k.slice(1).split(':'), p = by.get(+id); if (!p) continue;
      if (slot === 'R2' || slot === 'R4') { if (HFH.resFromSkills(D.charById[p.id], p.skill) < +slot[1]) continue; }
      if (suf === 'bench') { if (plays(p.id)) continue; }
      else if (suf === 'out') { if (!outs.has(p.id)) continue; }
      else if (suf === 'lib') { if (!behindLib(p.id)) continue; }
      else if (!plays(p.id)) continue;
      out.push({k, kind: suf === 'out' || suf === 'lib' ? 'left' : 'off', card: p.id, slot, lib: suf === 'lib'});
    }
  }
  return out;
}

// ------------------------------------------------------------------ Effekt abschalten
// Ruft fn() mit dem abgeschalteten Effekt auf; liefert das Team und (für ":out"/":lib") einen Eingriff je Match.
function without(env, team, e) {
  const {D, HFH} = env, t = clone(team), undo = [];
  let pre = null, after = null;
  if (e.kind === 'off') for (const p of members(t)) { if (p.id === e.card) p.off = [...(p.off || []), e.slot]; }
  if (e.kind === 'mem') {
    const fn = HFH.MEMS[e.mem], m = D.memById[e.mem], desc = m && m.desc;
    HFH.MEMS[e.mem] = () => {}; undo.push(() => { if (fn) HFH.MEMS[e.mem] = fn; else delete HFH.MEMS[e.mem]; });
    if (m && !fn) { delete HFH.MEMS[e.mem]; m.desc = ''; undo.push(() => { m.desc = desc; }); }
  }
  if (e.kind === 'bond') { const fn = HFH.BONDS[e.bond]; delete HFH.BONDS[e.bond]; undo.push(() => { if (fn) HFH.BONDS[e.bond] = fn; }); }
  // Gegenannahme: beim Verlassen des Feldes nimmt das Spiel mit, was diese Karte (dieser Skill) anderen gegeben hat
  if (e.kind === 'left') after = sim => sim.on('subOut', ev => {
    if (!ev.p || ev.p.id !== e.card || !!ev.libero !== e.lib) return;
    for (const q of sim.players) if (q !== ev.p && q.side === ev.p.side) q.buffs = q.buffs.filter(b => !(b.from && b.from.p === ev.p && (!b.src || b.src === e.slot)));
  });
  // Gegenannahme bei Bonds: dieser eine Bond bleibt, auch wenn ein Mitglied das Feld verlässt (applyBonds trägt den Bond
  // in activeBonds ein, bevor es cc.bondsEndOnExit liest)
  if (e.kind === 'bond-out' || e.kind === 'bond-lib') pre = sim => {
    const cc = Object.assign({}, sim.cc), on = cc.bondsEndOnExit !== false;
    Object.defineProperty(cc, 'bondsEndOnExit', {enumerable: true, get: () => on && !(sim.activeBonds && sim.activeBonds.length && sim.activeBonds[sim.activeBonds.length - 1].id === e.bond)});
    sim.cc = cc;
  };
  return {team: t, hook: {pre, after}, done: () => undo.forEach(f => f())};
}
// Eingriff je Match: "pre" vor den Bonds, "after" nach dem Aufstellen (HFH.applyCoach läuft in jedem Match einmal nach Bonds
// und Kits)
function hooked(HFH, hook, fn) {
  if (!hook || (!hook.pre && !hook.after)) return fn();
  const b = HFH.applyBonds, c = HFH.applyCoach;
  if (hook.pre) HFH.applyBonds = sim => { hook.pre(sim); return b(sim); };
  if (hook.after) HFH.applyCoach = sim => { if (c) c(sim); hook.after(sim); };
  try { return fn(); } finally { HFH.applyBonds = b; HFH.applyCoach = c; }
}

// ------------------------------------------------------------------ spielen
function playCC(C, T, team, hook, n) {
  return hooked(C.HFH, hook, () => { const s = []; for (let i = 0; i < n; i++) s.push(L.play(C, team, T.reg, T.sp, i).score); return s; });
}
function playPeak(T, team, hook, n) {
  const {HFH, D, M, CHEER} = loadPeak(), wc = t => Object.assign({}, t, {cheer: CHEER}), out = [];
  const rate = t => { let s = 0; for (const p of [...Object.values(t.slots), t.libero].filter(Boolean)) s += HFH.rating(p, {collLv: 5}).total; return s + HFH.bondRating(t).total + HFH.cheerRating(CHEER, t) + (HFH.coachRating(t.coach) || 0) + HFH.schoolRating(t).total; };
  const A = wc(team), ra = rate(A);
  hooked(HFH, hook, () => {
    for (const j of T.opps) {
      const O = wc((T.side === 'a' ? M.def : M.atk)[j].team), ro = rate(O), quick = T.side === 'a' ? ra >= ro * 1.15 : ro >= ra * 1.15;
      for (let i = 0; i < n; i++) {
        if (quick) { out.push(T.side === 'a' ? 100 : 0); continue; }
        const r = (T.side === 'a' ? new HFH.PvP(D, A, O, M.rules, 1000 + i * 7919) : new HFH.PvP(D, O, A, M.rules, 1000 + i * 7919)).run(), d = r.score[0] - r.score[1];
        out.push((T.side === 'a' ? d > 0 : d < 0) ? 100 : 0);
      }
    }
  });
  return out;
}

// ------------------------------------------------------------------ Lauf
function openItems() {
  const list = JSON.parse(fs.readFileSync(path.join(ROOT, 'client/tests/list.json'), 'utf8'));
  return list.items.filter(it => ((it.base || {}).gl || 0) + ((it.base || {}).jp || 0) < NEED);
}
function work(part, parts, ncc, npk) {
  const C = L.loadCC(), open = openItems(), jobs = [];
  const cc = {D: C.D, HFH: C.HFH}, teams = [...ccTeams(), ...peakTeams()];
  const P = loadPeak(), pk = {D: P.D, HFH: P.HFH};
  for (const T of teams) for (const e of effects(T.mode === 'cc' ? cc.D : pk.D, T.mode === 'cc' ? cc.HFH : pk.HFH, T.team, open)) jobs.push({T, e});
  const base = new Map(), res = [];
  jobs.forEach(({T, e}, j) => {
    if (j % parts !== part) return;
    const env = T.mode === 'cc' ? cc : pk, n = T.mode === 'cc' ? ncc : npk;
    const run = (team, hook) => (T.mode === 'cc' ? playCC(C, T, team, hook, n) : playPeak(T, team, hook, n));
    try {
      if (!base.has(T.id)) base.set(T.id, run(clone(T.team), null));
      const b = base.get(T.id), w = without(env, T.team, e);
      let a; try { a = run(w.team, w.hook); } finally { w.done(); }
      const d = b.map((v, i) => v - a[i]), md = mean(d), se = Math.sqrt(d.reduce((s, v) => s + (v - md) ** 2, 0) / (d.length - 1) / d.length);
      const scale = T.mode === 'cc' ? 100 / mean(b) : 1;
      res.push({k: e.k, team: T.id, mode: T.mode, v: md * scale, se: se * scale, same: d.every(x => x === 0)});
    } catch (err) { console.error('ERR', T.id, e.k, err.stack || err.message); }
  });
  return res;
}

if (process.argv[2] === '--part') {
  const [part, parts, ncc, npk] = process.argv.slice(3).map(Number);
  process.stdout.write(JSON.stringify(work(part, parts, ncc, npk)));
} else {
  const ncc = +process.argv[2] || 200, npk = +process.argv[3] || 100, procs = +process.argv[4] || 4;
  const t0 = Date.now();
  Promise.all([...Array(procs).keys()].map(p => new Promise((ok, no) => cp.execFile(process.execPath, [__filename, '--part', p, procs, ncc, npk],
    {maxBuffer: 1 << 26}, (err, out, errOut) => { if (errOut) process.stderr.write(errOut.slice(0, 4000)); err ? no(err) : ok(JSON.parse(out)); })))).then(all => {
    const res = [].concat(...all), items = {}, r2 = v => Math.round(v * 100) / 100;
    for (const r of res) {
      // für ":out"/":lib" zählt der Unterschied in beide Richtungen: Die Annahme kann zu gut oder zu schlecht sein
      const v = /:(out|lib)$/.test(r.k) ? Math.abs(r.v) : r.v;
      if (v <= 2 * r.se) continue;                       // Rauschen
      const it = items[r.k] || (items[r.k] = {});
      if (r.mode === 'cc') { if (!(it.cc >= r2(v))) { it.cc = r2(v); it.ccTeam = r.team; } }
      else if (!(it.peak >= r2(v))) { it.peak = r2(v); it.peakTeam = r.team; }
    }
    const HFH = L.loadCC().HFH;
    const out = {v: new Date().toISOString().slice(0, 10), sim: HFH.VERSION, matches: {cc: ncc, peakPerOpponent: npk}, measured: res.length, items};
    fs.writeFileSync(path.join(__dirname, 'wichtig.json'), JSON.stringify(out, null, 1) + '\n');
    console.log(`${res.length} Effekte gemessen, ${Object.keys(items).length} Tests mit Wirkung, ${Math.round((Date.now() - t0) / 1000)} s`);
  });
}
