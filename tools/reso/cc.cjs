#!/usr/bin/env node
// Resonanz im CC je Karte (22.12.2026, Emder: "viele wollen wissen, ob R2 reicht oder man R4 braucht, und wie gut die Karte
// dann im Verhältnis zu anderen ist").
//
// Je Karte der Tierliste (HFH.TIER2, ab SR) und je Gegner-Specialty ihr EIGENES Bestteam (HFH.PTEAM). Nur die Skill-Stufen
// dieser einen Karte werden gesenkt, alle Mitspieler bleiben wie im Bestteam. Die Resonanz-Stufe folgt wie im Spiel aus der
// Summe der Skill-Stufen (R1 = 4, R2 = 6, R3 = 8, R4 = 10, R5 = 12, R6 = 14 = alles max).
//  1. Grund (alle Skills 1 = R1) gegen max: Ist der Unterschied kleiner als FLAT %, ist Resonanz bei dieser Karte im CC egal.
//  2. Sonst beste Reihenfolge: von 1/1/1/1 aus jede Stufe einzeln, immer der Skill, der dem Team am meisten bringt (NG Spiele
//     je Gegner, gleiche Seeds für alle Kandidaten).
//  3. Die sechs Stufen auf diesem Weg mit NF Spielen je Gegner messen, dazu was die Karte selbst und die Mitspieler beitragen.
//
//   node tools/reso/cc.cjs <gl|jp> <teil> <teile> <ausgabe-ordner> [NG=24] [NF=100] [FLAT=1]   (ONLY=id,id: nur diese Karten)
// Schreibt je Karte eine Zeile nach <ordner>/cc_<reg>_<teil>.jsonl (fertige Karten werden beim Neustart übersprungen).
'use strict';
const fs = require('fs'), path = require('path');
const L = require('./lib.cjs'), {SK, OPPS} = L;
const [, , reg, part, parts, outDir, NGa, NFa, FLATa] = process.argv;
if (!reg || !outDir) { console.error('node tools/reso/cc.cjs <gl|jp> <teil> <teile> <ausgabe-ordner> [NG] [NF] [FLAT]'); process.exit(2); }
const NG = +NGa || 24, NF = +NFa || 100, N0 = Math.min(NF, 60), FLAT = FLATa == null ? 1 : +FLATa;
const C = L.loadCC(), rows = C.TIER2[reg].filter((x, i) => i % +parts === +part);
const ONLY = process.env.ONLY ? process.env.ONLY.split(',').map(Number) : null;   // ONLY=5506,1301: nur diese Karten
fs.mkdirSync(outDir, {recursive: true});
const file = path.join(outDir, `cc_${reg}_${part}.jsonl`), done = new Set();
if (fs.existsSync(file)) for (const l of fs.readFileSync(file, 'utf8').split('\n')) if (l.trim()) try { done.add(JSON.parse(l).id); } catch (e) {}
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;

for (const row of rows) {
  if (done.has(row.id) || (ONLY && !ONLY.includes(row.id))) continue;
  const ch = C.D.charById[row.id], t0 = Date.now();
  try {
    const sps = OPPS.filter(sp => row.per[sp] && C.PTEAM[reg].T[row.id] && C.PTEAM[reg].T[row.id][sp]);
    if (!ch || !sps.length) { fs.appendFileSync(file, JSON.stringify({id: row.id, err: 'kein Team'}) + '\n'); continue; }
    const teams = {}; for (const sp of sps) teams[sp] = L.ptTeam(C, reg, row.id, sp);
    const MAX = L.skMax(C, ch), BASE = L.skBase(C, ch), cache = new Map();
    // ein Match je (Skill-Stand, Gegner, Seed) nur einmal spielen; je Match Score und der Beitrag der Karte merken
    const run = (skill, n) => {
      const key = L.skKey(skill); let e = cache.get(key); if (!e) { e = {}; for (const sp of sps) e[sp] = []; cache.set(key, e); }
      for (const sp of sps) { const T = L.withSkill(teams[sp], row.id, skill);
        for (let i = e[sp].length; i < n; i++) { const r = L.play(C, T, reg, sp, i), me = (r.per || []).find(p => p.id === row.id) || {};
          let mates = 0; const mp = {}; for (const p of r.per || []) if (p.id !== row.id) { mates += p.power || 0; mp[p.id] = p.power || 0; }
          e[sp].push({s: r.score, o: me.power || 0, t: me.touches || 0, c: me.crits || 0, u: me.ults || 0, k: me.skills || 0, ct: me.court || 0, bt: me.byType || {}, m: mates, mp, pu: r.points ? r.points.us : 0, ra: r.rallies}); } }
      return e;
    };
    const mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
    // Wert eines Standes: Mittel über die Gegner von (Score / Score mit max Skills), in % ; n = Spiele je Gegner
    const val = (skill, n) => { const e = run(skill, n), m = run(MAX, n); return 100 * mean(sps.map(sp => mean(e[sp].slice(0, n).map(x => x.s)) / mean(m[sp].slice(0, n).map(x => x.s)))); };
    // Unsicherheit (Standardfehler in %-Punkten) des gepaarten Unterschieds zu max
    const se = (skill, n) => { const e = run(skill, n), m = run(MAX, n); let v = 0; for (const sp of sps) { const mm = mean(m[sp].slice(0, n).map(x => x.s)), d = e[sp].slice(0, n).map((x, i) => 100 * (x.s - m[sp][i].s) / mm), md = mean(d); v += d.reduce((a, y) => a + (y - md) ** 2, 0) / (n - 1) / n; } return Math.sqrt(v) / sps.length; };
    const base0 = val(BASE, N0), se0 = se(BASE, N0), flat = Math.abs(100 - base0) < FLAT;   // auch "mit weniger Skills besser" ist nicht egal (Konoha ScF JP: R1 bis R3 +2,6 %)
    // beste Reihenfolge (nur wenn Resonanz überhaupt etwas ändert), sonst feste Reihenfolge Ult zuerst
    const order = []; let cur = Object.assign({}, BASE), evals = 2;
    const cand = s => SK.filter(k => s[k] != null && s[k] < MAX[k]);
    while (cand(cur).length) {
      const cs = cand(cur); let pick = cs.includes('S4') ? 'S4' : cs[0], why = null;
      if (!flat && cs.length > 1) { const sc = cs.map(k => { const s = Object.assign({}, cur, {[k]: cur[k] + 1}); evals++; return [k, val(s, NG)]; }).sort((a, b) => b[1] - a[1]); pick = sc[0][0]; why = sc.map(x => [x[0], r1(x[1])]); }
      cur = Object.assign({}, cur, {[pick]: cur[pick] + 1}); order.push(why ? [pick, why] : [pick]);
    }
    // die Stufen: Summe 4, 6, 8, ... entlang der Reihenfolge
    const lv = []; cur = Object.assign({}, BASE); let i = 0; const sumMax = L.skSum(MAX);
    const stat = (skill, n) => { const e = run(skill, n), all = [].concat(...sps.map(sp => e[sp].slice(0, n))), bt = {};
      for (const x of all) for (const k in x.bt) bt[k] = (bt[k] || 0) + x.bt[k] / all.length;
      const mp = {}; for (const x of all) for (const k in x.mp) mp[k] = (mp[k] || 0) + x.mp[k] / all.length;
      const top = Object.entries(mp).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => [+k, Math.round(v)]);
      return {score: Math.round(mean(all.map(x => x.s))), own: Math.round(mean(all.map(x => x.o))), mates: Math.round(mean(all.map(x => x.m))), touch: r2(mean(all.map(x => x.t))), crit: r2(mean(all.map(x => x.c))), ult: r2(mean(all.map(x => x.u))), skills: r2(mean(all.map(x => x.k))), court: r2(mean(all.map(x => x.ct))), pts: r2(mean(all.map(x => x.pu))), rallies: r2(mean(all.map(x => x.ra))),
        bt: Object.fromEntries(Object.entries(bt).map(([k, v]) => [k, Math.round(v)])), top}; };
    for (let sum = L.skSum(BASE); ; sum += 2) {
      while (L.skSum(cur) < Math.min(sum, sumMax)) { const k = order[i++][0]; cur = Object.assign({}, cur, {[k]: cur[k] + 1}); }
      const n = flat ? N0 : NF; evals++;
      lv.push({R: C.HFH.resFromSkills(ch, cur), sum: L.skSum(cur), skill: Object.assign({}, cur), v: r2(val(cur, n)), se: r2(se(cur, n)), per: Object.fromEntries(sps.map(sp => { const e = run(cur, n), m = run(MAX, n); return [sp, r2(100 * mean(e[sp].slice(0, n).map(x => x.s)) / mean(m[sp].slice(0, n).map(x => x.s)))]; })), st: stat(cur, n)});
      if (L.skSum(cur) >= sumMax) break;
    }
    const rec = {id: row.id, reg, name: ch.name, rarity: ch.rarity, pos: ch.pos, tier: row.t, v: row.v, role: row.role, sps, flat, base0: r2(base0), se0: r2(se0), n: flat ? N0 : NF, ng: NG, order: order.map(o => o[0]), cand: order.map(o => o[1] || null), lv, evals, sec: Math.round((Date.now() - t0) / 1000), ver: C.HFH.VERSION};
    fs.appendFileSync(file, JSON.stringify(rec) + '\n');
    console.log(`${reg} ${row.id} ${ch.name} ${row.t}: ` + lv.map(x => `R${x.R} ${x.v}`).join(' | ') + ` · ${order.map(o => o[0]).join('')} · ${rec.sec}s${flat ? ' (egal)' : ''}`);
  } catch (e) { console.error('ERR', row.id, e.stack || e.message); fs.appendFileSync(file, JSON.stringify({id: row.id, err: String(e.message).slice(0, 200)}) + '\n'); }
}
console.log('fertig', reg, part);
