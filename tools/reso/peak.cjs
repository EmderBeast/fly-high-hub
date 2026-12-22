#!/usr/bin/env node
// Resonanz in der Peak Challenge je Karte (22.12.2026), Gegenstück zu cc.cjs.
//
// Peak hat (noch) kein eigenes Bestteam je Karte. Wie beim Peak-Potential-Guide (tools/peak/pot/peakpot.js) spielt eine Karte
// deshalb nur in den Meta-Teams ihrer Region, die sie wirklich einsetzen: das beste Angriffsteam mit ihr gegen die fünf besten
// Abwehrteams und das beste Abwehrteam mit ihr gegen die fünf besten Angriffsteams. "Wirklich einsetzen" = Libero, Starter, der
// nicht nach Ballwechsel 1-2 ausgewechselt wird, oder eingewechselter Bankspieler. Karten ohne so ein Team bekommen KEINEN Wert
// (nie in ein fremdes Team gesetzt); sie folgen, sobald die neue Peak-Tierliste je Karte ein eigenes Team hat.
// Nur die Skill-Stufen dieser Karte sinken, feste Leiter wie die Resonanz-Skala der Team-Videos (tools/peak/teamvid/reso.js,
// Modus "ladder"): R1 1/1/1/1, R2 1/1/1/3, R3 1/1/1/5, R4 2/2/1/5, R5 3/3/1/5, R6 3/3/3/5. Gegner = die acht stärksten Teams der
// anderen Seite, Wert = Siegquote in % und Punktdifferenz je Satz, gleiche Seeds für alle Stufen (Standard 300 je Gegner =
// 2.400 Matches je Seite und Stufe).
// Quick Win (Rating mindestens 1,15-mal so hoch) zählt als 5:0 für den Angreifer, wie auf der Seite.
//
//   node tools/reso/peak.cjs <teil> <teile> <ausgabe-ordner> [Seeds je Gegner = 300]     (ONLY=id,id)
'use strict';
const fs = require('fs'), path = require('path');
process.env.LIVE = process.env.LIVE || '../../peak';
const {HFH, D, M, CHEER} = require('../peak/harness9.js')();
const [, , part, parts, outDir, NSa] = process.argv;
if (!outDir) { console.error('node tools/reso/peak.cjs <teil> <teile> <ausgabe-ordner> [Seeds je Gegner]'); process.exit(2); }
const NS = +NSa || 300, NOPP = 8, LADDER = ['S4', 'S4', 'S4', 'S4', 'S1', 'S2', 'S1', 'S2', 'S3', 'S3'], ONLY = process.env.ONLY ? process.env.ONLY.split(',').map(Number) : null;
const SK = ['S1', 'S2', 'S3', 'S4'], clone = o => JSON.parse(JSON.stringify(o)), wc = t => Object.assign({}, t, {cheer: CHEER});
const isGl = id => HFH.isGlobal ? !!HFH.isGlobal(id) : true;
const cell = {}; for (const r of M.res) cell[r[0] + ':' + r[1]] = r[2];
const ok = (x, gl) => !x.hist && (gl ? x.global : true);
function ranked(side, gl) {
  const ai = M.atk.map((x, i) => i).filter(i => ok(M.atk[i], gl)), dj = M.def.map((x, j) => j).filter(j => ok(M.def[j], gl));
  const allA = M.atk.map((x, i) => i).filter(i => !M.atk[i].hist), allD = M.def.map((x, j) => j).filter(j => !M.def[j].hist);
  return side === 'a' ? ai.map(i => ({x: M.atk[i], i, v: allD.reduce((s, j) => s + (cell[i + ':' + j] || 0), 0) / allD.length})).sort((p, q) => q.v - p.v)
    : dj.map(j => ({x: M.def[j], i: j, v: 1 - allA.reduce((s, i) => s + (cell[i + ':' + j] || 0), 0) / allA.length})).sort((p, q) => q.v - p.v);
}
const active = (t, id) => (t.libero && t.libero.id === id) || (Object.values(t.slots).some(p => p && p.id === id) && !(t.subs || []).some(s => s.out === id && +s.afterRally <= 2))
  || ((t.bench || []).some(p => p && p.id === id) && (t.subs || []).some(s => s.in === id));
const membersOf = t => [...Object.values(t.slots), t.libero, ...(t.bench || [])].filter(Boolean);
const rate = T => { let s = 0; for (const p of [...Object.values(T.slots), T.libero].filter(Boolean)) s += HFH.rating(p, {collLv: 5}).total; return s + HFH.bondRating(T).total + HFH.cheerRating(CHEER, T) + (HFH.coachRating(T.coach) || 0) + HFH.schoolRating(T).total; };
const mean = a => a.reduce((s, v) => s + v, 0) / (a.length || 1), r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
function contexts(c) {
  const gl = isGl(c.id), A = ranked('a', gl), Dd = ranked('d', gl), oppD = Dd.slice(0, NOPP).map(q => q.x), oppA = A.slice(0, NOPP).map(q => q.x);
  const a = A.find(q => active(q.x.team, c.id)), d = Dd.find(q => active(q.x.team, c.id)), ctx = [];
  if (a) ctx.push({side: 'a', team: clone(a.x.team), opp: oppD.filter(o => !a || o.team !== a.x.team).map(o => o.team), rank: A.indexOf(a) + 1, of: A.length, meta: r1(100 * a.v), names: a.x.names});
  if (d) ctx.push({side: 'd', team: clone(d.x.team), opp: oppA.filter(o => o !== d.x).map(o => o.team), rank: Dd.indexOf(d) + 1, of: Dd.length, meta: r1(100 * d.v), names: d.x.names});
  return {gl, ctx};
}
fs.mkdirSync(outDir, {recursive: true});
const file = path.join(outDir, `peak_${part}.jsonl`), done = new Set();
if (fs.existsSync(file)) for (const l of fs.readFileSync(file, 'utf8').split('\n')) if (l.trim()) try { done.add(JSON.parse(l).id); } catch (e) {}
const cards = D.characters.filter(c => ['SP', 'UR', 'SSR', 'SR'].includes(c.rarity)).filter(c => !ONLY || ONLY.includes(c.id)).filter((c, i) => ONLY || i % +(parts || 1) === +(part || 0));
for (const c of cards) {
  if (done.has(c.id)) continue;
  const t0 = Date.now();
  try {
    const {gl, ctx} = contexts(c);
    if (!ctx.length) { fs.appendFileSync(file, JSON.stringify({id: c.id, none: 1, gl}) + '\n'); continue; }
    const mx = HFH.skillMaxOf(c), MAX = {}, BASE = {}; for (const k of SK) if (c.skills[k]) { MAX[k] = mx[k]; BASE[k] = 1; }
    const sum = s => SK.reduce((a, k) => a + (s[k] || 0), 0);
    const ord = []; { const cur = Object.assign({}, BASE); for (const k of LADDER) if (cur[k] != null && cur[k] < MAX[k]) { ord.push(k); cur[k]++; } }
    // je Seite und Stand: Liste [Punktdifferenz aus Sicht seines Teams, Sieg 0/1] in fester Reihenfolge Gegner, Seed
    const play = (x, skill) => { const t = clone(x.team); for (const p of membersOf(t)) if (p.id === c.id) p.skill = Object.assign({}, skill); const T = wc(t), rt = rate(t), out = [];
      for (const o of x.opp) { const O = wc(o), ro = rate(o), qa = x.side === 'a' ? rt >= ro * 1.15 : ro >= rt * 1.15;
        for (let i = 0; i < NS; i++) { if (qa) { out.push(x.side === 'a' ? [5, 1] : [-5, 0]); continue; }
          const r = x.side === 'a' ? new HFH.PvP(D, T, O, M.rules, 1000 + i * 7919).run() : new HFH.PvP(D, O, T, M.rules, 1000 + i * 7919).run(), d = r.score[0] - r.score[1];
          out.push(x.side === 'a' ? [d, d > 0 ? 1 : 0] : [-d, d < 0 ? 1 : 0]); } }
      return out; };
    const sides = {};
    for (const x of ctx) {
      const top = play(x, MAX), lv = []; let cur = Object.assign({}, BASE), i = 0;
      for (let s = sum(BASE); ; s += 2) {
        while (sum(cur) < Math.min(s, sum(MAX))) { cur[ord[i]]++; i++; }
        const isMax = sum(cur) >= sum(MAX), a = isMax ? top : play(x, cur), dw = a.map((v, j) => 100 * (v[1] - top[j][1])), dp = a.map((v, j) => v[0] - top[j][0]);
        const se = d => { const m = mean(d); return Math.sqrt(d.reduce((q, v) => q + (v - m) ** 2, 0) / (d.length - 1) / d.length); };
        lv.push({R: HFH.resFromSkills(c, cur), sum: sum(cur), skill: Object.assign({}, cur), win: r1(100 * mean(a.map(v => v[1]))), pd: r2(mean(a.map(v => v[0]))), dw: r1(mean(dw)), dwSe: r1(se(dw)), dp: r2(mean(dp)), dpSe: r2(se(dp))});
        if (isMax) break;
      }
      sides[x.side] = {rank: x.rank, of: x.of, meta: x.meta, names: x.names, n: top.length, start: Object.values(x.team.slots).map(p => p.id), li: x.team.libero ? x.team.libero.id : null, bench: (x.team.bench || []).map(p => p.id), lv};
    }
    const rec = {id: c.id, name: c.name, rarity: c.rarity, pos: c.pos, gl, order: ord, sides, sec: Math.round((Date.now() - t0) / 1000), ver: HFH.VERSION};
    fs.appendFileSync(file, JSON.stringify(rec) + '\n');
    console.log(`${c.id} ${c.name}: ` + Object.entries(sides).map(([s, v]) => s + ' ' + v.lv.map(x => `R${x.R} ${x.win}`).join(' | ')).join(' · ') + ` · ${rec.sec}s`);
  } catch (e) { console.error('ERR', c.id, e.stack || e.message); fs.appendFileSync(file, JSON.stringify({id: c.id, err: String(e.message).slice(0, 200)}) + '\n'); }
}
console.log('fertig', part);
