#!/usr/bin/env node
// „Welcher Coach-Bonus ist der beste?“, „Lohnt sich Coach-Level 15?“, „Bringt die Bond-Stufe etwas?“ (24.12.2026, aus echten Fragen an den Bot). Ein Coach bekommt auf Level 3, 6, 9, 12
// und 15 je einen zufälligen Bonus für eine Position (im Spiel „Positional Advantage“). Welcher davon etwas bringt, stand nirgends, nur welche fünf die Bestteams tragen.
//
// Gemessen an den Teams, die heute auf der Seite stehen, jede Fassung mit denselben Zufallszahlen (gepaart):
//   pa     nur dieser eine Bonus gegen gar keinen Bonus, jede Position mit jedem Mythic- und Epic-Bonus, höchste Werte. Rare und Legendary sind dieselben Boni in klein
//   two    die drei besten auf der Position des Hauptangreifers je zu zweit (nur CC)
//   five   die fünf Boni des Teams gegen keinen      lv1  Coach auf Level 1 statt 15, beide ohne Bonus      none  gar kein Coach statt Level 15 ohne Bonus
//   bond3, bond1  alle Bonds auf 3 Sternen oder auf 1 statt auf 5, sonst das volle Team
// CC: das Bestteam gegen jeden der vier Gegner, Wert = Score in %. Peak: die TOP stärksten Teams je Seite und Region gegen die acht stärksten der anderen Seite, Wert = Siegquote in Punkten.
//   node tools/reso/boni.cjs [Prozesse = 4]     -> tools/wissen/fest/boni.json (liest tools/wissen/coachboni.cjs), etwa 25 Minuten mit vier Prozessen
'use strict';
const fs = require('fs'), path = require('path'), { fork } = require('child_process'), L = require('./lib.cjs'), teamKey = require('../wissen/teamkey.cjs'), { best } = require('./ersatz.cjs'), { attackers } = require('../wissen/konter.cjs');
const OUT = path.join(L.ROOT, 'tools/wissen/fest/boni.json'), N = { cc: 200, peak: 160 }, TOP = 3, mean = a => a.reduce((s, v) => s + v, 0) / a.length, r1 = v => Math.round(v * 10) / 10 || 0;

function measure({ mode, reg, who, nr }) {
  const { HFH, team, play, M } = best(mode, reg, who, nr), cc = mode === 'cc', n = N[mode], pas = team.coach.pas, bare = { ...team, coach: { ...team.coach, pas: [] } };
  const run = t => play(L.clone(t), 0, n).map(x => x[0]), no = run(bare), full = run(team), scale = cc ? 100 / mean(full) : 1;
  // Unterschied zu `ref` in % des vollen Teams (CC) oder in Punkten (Peak), dahinter ± (95 %)
  const gain = (t, ref) => { const l = run(t).map((v, i) => (v - ref[i]) * scale), m = mean(l); return [m, 1.96 * Math.sqrt(mean(l.map(v => (v - m) ** 2)) / n)].map(r1); };
  const has = new Set([...Object.values(team.slots), team.libero, ...(team.bench || [])].filter(Boolean).map(p => HFH.DATA.charById[p.id].pos)), pa = {};
  for (const pos of HFH.PA_POS) if (has.has(pos)) for (const d of HFH.COACH_PA) if (d.t === 'r' || d.t === 'p') pa[pos + ':' + d.id] = gain({ ...bare, coach: { ...bare.coach, pas: [{ pos, t: d.id, v: d.max }] } }, no);
  // zwei zusammen auf der Position des Hauptangreifers: Einzeln starke Boni können dasselbe Problem lösen (Stamina), dann bringt der zweite nichts mehr
  const two = {}, P = Object.fromEntries(HFH.COACH_PA.map(d => [d.id, d])), spot = cc && HFH.DATA.charById[team.coach.target].pos, solo = cc ? Object.entries(pa).filter(([k]) => k.startsWith(spot + ':r')).sort((a, b) => b[1][0] - a[1][0]).slice(0, 3).map(([k]) => k.split(':')[1]) : [];
  solo.forEach((a, i) => solo.slice(i + 1).forEach(b => { two[`${spot}:${a}+${b}`] = gain({ ...bare, coach: { ...bare.coach, pas: [a, b].map(k => ({ pos: spot, t: k, v: P[k].max })) } }, no); }));
  const coach = c => ({ ...bare, coach: c && { ...bare.coach, ...c } }), bond = s => ({ ...team, bondStar: s, bondStars: {} });
  return { mode, reg, who, ver: HFH.VERSION, key: teamKey(team), coach: team.coach.id, main: cc ? team.coach.target : attackers(M.atk)((who === 'a' ? M.atk : M.def)[nr]), own: r1(cc ? mean(full) / 1e6 : mean(full)), five: gain(team, no), has: pas.map(x => x.pos + ':' + x.t),
    lv1: gain(coach({ level: 1, basic: HFH.COACH.basic(1, team.coach.lv) }), no), none: gain(coach(null), no), bond3: gain(bond(3), full), bond1: gain(bond(1), full), ...(cc && { two }), pa };
}

if (process.send) process.on('message', job => process.send(measure(job)));
else {
  const jobs = [];
  for (const reg of ['gl', 'jp']) {
    for (const who of L.OPPS) jobs.push({ mode: 'cc', reg, who });
    for (const who of ['a', 'd']) {   // zwei Teams mit derselben Aufstellung am Ende zählen wie auf der Seite nur einmal
      const { list, M } = best('peak', reg, who), seen = new Set(), T = who === 'a' ? M.atk : M.def;
      list.filter(i => { const c = T[i], k = [Object.values(c.end).map(Number).sort(), c.liOrig || c.li, c.subs || 0].join('|'); return !seen.has(k) && seen.add(k); }).slice(0, TOP).forEach(nr => jobs.push({ mode: 'peak', reg, who, nr }));
    }
  }
  const order = new Map(jobs.map((j, i) => [j, i])), rows = [], all = jobs.length, t0 = Date.now();
  for (let i = 0; i < Math.min(+process.argv[2] || 4, all); i++) {
    const p = fork(__filename); let job = jobs.shift(); p.send(job);
    p.on('message', r => {
      rows[order.get(job)] = r; console.log(`${rows.filter(Boolean).length}/${all}`, r.mode, r.reg, r.who, `voll ${r.own}`, `fünf ${r.five}`, Math.round((Date.now() - t0) / 1000) + ' s');
      if ((job = jobs.shift())) return p.send(job);
      p.kill(); if (rows.filter(Boolean).length < all) return;
      const ver = new Set(rows.map(x => x.ver)); if (ver.size !== 1) throw new Error('verschiedene Simulator-Fassungen: ' + [...ver].join(', '));
      const d = { date: new Date().toISOString().slice(0, 10), ver: [...ver][0], n: N, rows: rows.map(({ ver: _, ...x }) => x) };
      fs.writeFileSync(OUT, JSON.stringify(d) + '\n'); console.log(OUT, Math.round((Date.now() - t0) / 1000) + ' s');
    });
  }
}
