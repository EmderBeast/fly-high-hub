#!/usr/bin/env node
// „Auto oder von Hand?“ (24.12.2026): Was verliert ein Bestteam, wenn das Spiel entscheidet, was auf der Seite im Plan steht? Einsteiger fragen „manual or auto“,
// „does auto play well“ oder „when should I sub“. Jede Fassung spielt dieselben Zufallszahlen wie der volle Plan (gepaart).
//   spiker  Auto wählt den Angreifer          block  Auto wählt, wer den Block anführt          first  der erste Punkt wird nicht absichtlich abgegeben
//   choices alles davon zusammen, die geplanten Wechsel bleiben                                 subs   keine geplanten Wechsel, nur Auto Switch
// Peak: die fünf stärksten Teams je Seite und Region gegen die acht stärksten der anderen Seite. Angriff: subs, dazu pts = wer im vollen Plan die Punkte macht (Karte, Anteil
// in %, die zwei besten). Abwehr: auto = Auto Switch an statt aus. Was die feste Wahl des Angreifers dort bringt, steht schon auf der Seite (M.resAuto).
//   node tools/reso/auto.cjs [Prozesse = 4]     -> tools/wissen/fest/auto.json (liest tools/wissen/aufbau.cjs), etwa vier Minuten
'use strict';
const fs = require('fs'), path = require('path'), { fork } = require('child_process'), L = require('./lib.cjs'), teamKey = require('../wissen/teamkey.cjs'), { best } = require('./ersatz.cjs');
const OUT = path.join(L.ROOT, 'tools/wissen/fest/auto.json'), N = 400, TOP = 5, mean = a => a.reduce((s, v) => s + v, 0) / a.length, r1 = v => Math.round(v * 10) / 10 || 0;

// Fassungen eines Teams: nur die Entscheidungen, die sein Plan wirklich trifft
const SPIKER = { attackPolicy: 'smart', priority: [], opening: [], attackRest: null }, BLOCK = { blockLead: null }, FIRST = { concedeFirst: false }, SUBS = { subs: [], autoSwitch: true };
const ways = (mode, who, t) => (mode === 'peak' ? (who === 'a' ? { subs: SUBS } : { auto: { autoSwitch: true } })
  : { spiker: SPIKER, ...(t.blockLead ? { block: BLOCK } : {}), ...(t.concedeFirst ? { first: FIRST } : {}), choices: { ...SPIKER, ...BLOCK, ...FIRST, finisher: null, finishPoint: null }, subs: SUBS });

// Verlust in % des Scores (CC) oder in Punkten Siegquote (Peak), dahinter ± (95 %)
function measure({ mode, reg, who, nr }) {
  const { HFH, team, play } = best(mode, reg, who, nr), cc = mode === 'cc', d = {}, pts = new Map(), PvP = HFH.PvP;
  if (who === 'a') HFH.PvP = class extends PvP { constructor(...x) { super(...x); this.A.on('score', e => { const id = e.scorer ? e.scorer.id : 0; pts.set(id, (pts.get(id) || 0) + 1); }); } };
  const own = play(team, 0, N).map(x => x[0]), full = mean(own), all = [...pts.values()].reduce((a, b) => a + b, 0); HFH.PvP = PvP;
  for (const [k, v] of Object.entries(ways(mode, who, team))) {
    const l = play({ ...L.clone(team), ...v }, 0, N).map((x, i) => x[0] - own[i]), m = mean(l), pm = 1.96 * Math.sqrt(mean(l.map(x => (x - m) ** 2)) / N);
    d[k] = [m, pm].map(x => r1(cc ? 100 * x / full : x));
  }
  return { mode, reg, who, ver: HFH.VERSION, key: teamKey(team), own: r1(cc ? full / 1e6 : full), d, ...(all ? { pts: [...pts].sort((x, y) => y[1] - x[1]).slice(0, 2).map(([id, v]) => [id, Math.round(100 * v / all)]) } : {}) };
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
      rows[order.get(job)] = r; console.log(`${rows.filter(Boolean).length}/${all}`, JSON.stringify(r));
      if ((job = jobs.shift())) return p.send(job);
      p.kill(); if (rows.filter(Boolean).length < all) return;
      const ver = new Set(rows.map(x => x.ver)); if (ver.size !== 1) throw new Error('verschiedene Simulator-Fassungen: ' + [...ver].join(', '));
      const d = { date: new Date().toISOString().slice(0, 10), ver: [...ver][0], n: N, rows: rows.map(({ ver: _, ...x }) => x) };
      fs.writeFileSync(OUT, JSON.stringify(d) + '\n'); console.log(OUT, Math.round((Date.now() - t0) / 1000) + ' s');
    });
  }
}
