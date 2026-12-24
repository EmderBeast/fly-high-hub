#!/usr/bin/env node
// Was soll man zuerst verbessern: Skills, Potentials, Memorys oder Level, und bei wem? (24.12.2026)
// Einsteiger fragen das oft („What should I upgrade first?“), Bot und Web-Chat hatten dazu nur die Zahlen fürs Rating.
//
// Gemessen wird am fertigen Team: Eine Sache fehlt allen Karten, der Rest bleibt voll ausgebaut. Dazu, was der Hauptangreifer allein bringt.
//   CC:   eigenes Bestteam des Hauptangreifers gegen jeden der vier Gegner (HFH.PTEAM), Wert = Score in % des vollen Teams, Mittel der vier
//   Peak: das stärkste Angriffs- und das stärkste Abwehrteam der Region gegen die acht stärksten Teams der anderen Seite, Wert = Siegquote.
//         Ohne Quick Win, damit nur das Match zählt
// „Basis“ = Level 60, alle Skills auf 1, keine Memory, keine Potentials. Welche Skills bei R2 bis R5 oben sind, ist wie im Spiel Zufall (je Match neu).
//
//   node tools/reso/verbessern.cjs cc   <gl|jp> <Hauptangreifer> <Gegner 0-3> <Ordner> [Matches = 150]         [nur]
//   node tools/reso/verbessern.cjs peak <gl|jp> <a|d>            <Teil 0-1>   <Ordner> [Matches je Gegner = 60] [nur]
//        nur = einzelne Wege, mit Komma (lv20,lv40): misst nur sie und trägt sie in die vorhandene Datei ein
//   node tools/reso/verbessern.cjs sammeln <Ordner>              -> tools/wissen/fest/verbessern.json (liest tools/wissen/grundfragen.cjs)
'use strict';
const fs = require('fs'), path = require('path'), L = require('./lib.cjs'), { SK, OPPS, clone } = L;
const [, , mode, reg, who, part, dir, n0, nur] = process.argv, OUT = path.join(L.ROOT, 'tools/wissen/fest/verbessern.json');
const mean = a => a.reduce((s, v) => s + v, 0) / (a.length || 1), r1 = v => Math.round(v * 10) / 10;

// Was den Karten fehlt. f(p, zufall, haupt) ändert eine Karte, haupt = die Karte ist der Hauptangreifer
const skills = (p, sum, rnd) => { const max = { ...p.skill }, k = Object.keys(max); for (const s of k) p.skill[s] = 1;
  for (let n = k.length; n < sum; n++) { const open = k.filter(s => p.skill[s] < max[s]); if (!open.length) break; p.skill[open[Math.floor(rnd() * open.length)]]++; } };
const basis = p => { p.lv = 60; skills(p, 0); delete p.memory; delete p.pot; };
const only = keep => p => { const f = clone(p); basis(p); for (const k of keep) if (f[k] !== undefined) p[k] = f[k]; };
const WAYS = {
  full: () => {},
  skill1: p => skills(p, 0), r2: (p, rnd) => skills(p, 6, rnd), r3: (p, rnd) => skills(p, 8, rnd), r4: (p, rnd) => skills(p, 10, rnd), r5: (p, rnd) => skills(p, 12, rnd),
  noPot: p => { delete p.pot; }, mainPot: (p, rnd, haupt, H) => { if (p.pot) p.pot = mainStats(p.pot, H); },
  noMem: p => { delete p.memory; }, mem1: p => { if (p.memory) p.memory.lv = 1; },
  lv60: p => { p.lv = 60; }, lv70: p => { p.lv = 70; },
  base: basis, baseSkill: only(['skill']), basePot: only(['pot']), baseMem: only(['memory']), baseLv: only(['lv']),
  mainOnly: (p, rnd, haupt) => { if (!haupt) basis(p); }, allButMain: (p, rnd, haupt) => { if (haupt) basis(p); },
  // Neue Wege immer hinten anfügen: Im Peak teilt sich die Liste nach ihrer Reihenfolge auf die zwei Teile auf
  lv20: p => { p.lv = 20; }, lv40: p => { p.lv = 40; }, memLv40: p => { if (p.memory) p.memory.level = 40; }, memLv60: p => { if (p.memory) p.memory.level = 60; },
};
const wanted = nur ? nur.split(',') : null, ways = Object.entries(WAYS).filter(([k], i) => k === 'full' || (wanted ? wanted.includes(k) : mode !== 'peak' || i % 2 === +part));
if (wanted && wanted.some(k => !WAYS[k])) throw new Error('unbekannter Weg: ' + wanted.filter(k => !WAYS[k]).join(', '));
// Potentials nur mit ihren Hauptwerten auf +12, ohne einen einzigen Nebenwert. CC-Teams tragen sechs Stücke, Peak-Teams die Kurzform
function mainStats(pot, H) {
  if (!pot.slots) return { ...pot, rolls: {}, subs: undefined };
  const buff = {}; pot.slots.forEach((pc, i) => { if (!pc || !pc.set) return; const s = H.POT_SLOTS[i], st = s === 'I' ? H.setStat(pc.set) : H.POT_FIXED[s] || pc.main || H.POT_MAIN[s][0], flat = !!H.POT_FLATSLOT[s];
    const k = flat ? st + 'Flat' : H.POT_SEC.includes(st) ? st : st + 'Pct'; buff[k] = (buff[k] || 0) + H.potMain(st, pc.lv, flat); });
  return { ...pot, buff, slots: pot.slots.map(pc => pc && { ...pc, subs: {} }) };
}
const dice = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const membersOf = t => [...Object.values(t.slots), t.libero, ...(t.bench || [])].filter(Boolean);
const change = (team, f, i, main, H) => { const t = clone(team); for (const p of membersOf(t)) f(p, dice(i * 100003 + p.id), p.id === main, H); return t; };
const save = (name, d) => { const f = path.join(dir, name + '.json'); fs.mkdirSync(dir, { recursive: true });
  if (wanted) { const old = JSON.parse(fs.readFileSync(f, 'utf8')); if (old.ver !== d.ver || old.n !== d.n || old.out.full !== d.out.full) throw new Error(name + ': andere Fassung oder andere Matches als in der vorhandenen Datei, alles neu messen'); d = { ...old, out: { ...old.out, ...d.out } }; }
  fs.writeFileSync(f, JSON.stringify(d)); console.log(name, d.sec + ' s'); };

if (mode === 'cc') {
  const C = L.loadCC(), sp = OPPS[+part], N = +n0 || 150, main = +who, team = L.ptTeam(C, reg, main, sp), t0 = Date.now(), out = {}, solo = {};
  const run = (f, n) => mean(Array.from({ length: n }, (x, i) => L.play(C, change(team, f, i, main, C.HFH), reg, sp, i).score));
  for (const [k, f] of ways) out[k] = run(f, N);
  // Wer nach dem Hauptangreifer? Nur eine Karte auf Basis, alle anderen voll
  if (!wanted) { const n = Math.round(N / 2), voll = run(WAYS.full, n); for (const p of membersOf(team)) solo[p.id] = run(q => { if (q.id === p.id) basis(q); }, n) / voll; }
  save(`cc_${reg}_${main}_${sp}`, { mode, reg, main, sp, ver: C.HFH.VERSION, n: N, out, solo, sec: Math.round((Date.now() - t0) / 1000) });
} else if (mode === 'peak') {
  process.env.LIVE = process.env.LIVE || '../../peak';
  const { HFH, D, M, CHEER } = require('../peak/harness9.js')(true), RULES = { ...M.rules, region: reg === 'jp' ? 'jp' : null }, N = +n0 || 60, t0 = Date.now(), gl = reg === 'gl', cell = new Map(M.res.map(r => [r[0] + ':' + r[1], r[2]]));
  const ids = l => l.map((x, i) => i).filter(i => !l[i].hist && (!gl || l[i].global)), A = ids(M.atk), B = ids(M.def), va = i => mean(B.map(j => cell.get(i + ':' + j) || 0)), vd = j => 1 - mean(A.map(i => cell.get(i + ':' + j) || 0));
  A.sort((x, y) => va(y) - va(x)); B.sort((x, y) => vd(y) - vd(x));
  const atk = who === 'a', x = atk ? M.atk[A[0]] : M.def[B[0]], opp = (atk ? B.map(j => M.def[j]) : A.map(i => M.atk[i])).slice(0, 8).map(o => ({ ...o.team, cheer: CHEER })), out = {};
  // Hauptangreifer = wer in den vollen Matches die meisten Punkte macht
  const per = {}; for (const o of opp) for (let i = 0; i < 6; i++) { const T = { ...clone(x.team), cheer: CHEER }, r = atk ? HFH.pvpSeries(D, T, o, 1, RULES, 1000 + i * 7919) : HFH.pvpSeries(D, o, T, 1, RULES, 1000 + i * 7919); for (const [id, p] of Object.entries((atk ? r.perA : r.perB) || {})) per[id] = (per[id] || 0) + (p.power || 0); }
  const main = +Object.keys(per).sort((p, q) => per[q] - per[p])[0];
  for (const [k, f] of ways) { let w = 0; for (const o of opp) for (let i = 0; i < N; i++) { const T = { ...change(x.team, f, i, main, HFH), cheer: CHEER }, r = atk ? new HFH.PvP(D, T, o, RULES, 1000 + i * 7919).run() : new HFH.PvP(D, o, T, RULES, 1000 + i * 7919).run(); w += (r.score[0] > r.score[1]) === atk ? 1 : 0; } out[k] = w / (N * opp.length); }
  save(`peak_${reg}_${who}_${part}`, { mode, reg, side: who, main, names: x.names, ver: HFH.VERSION, n: N * opp.length, out, sec: Math.round((Date.now() - t0) / 1000) });
} else if (reg && fs.existsSync(reg)) {   // sammeln <Ordner>
  const all = fs.readdirSync(reg).filter(f => /^(cc|peak)_.*\.json$/.test(f)).map(f => JSON.parse(fs.readFileSync(path.join(reg, f), 'utf8'))), ver = [...new Set(all.map(x => x.ver))];
  if (ver.length !== 1) throw new Error('verschiedene Simulator-Fassungen: ' + ver.join(', '));
  const d = { ver: ver[0], date: new Date().toISOString().slice(0, 10), cc: [], peak: [] };
  for (const key of [...new Set(all.filter(x => x.mode === 'cc').map(x => x.reg + ' ' + x.main))].sort()) { const l = all.filter(x => x.mode === 'cc' && x.reg + ' ' + x.main === key); if (l.length !== 4) throw new Error(key + ': vier Gegner erwartet, da sind ' + l.length);
    const v = {}, solo = {}; for (const k of Object.keys(l[0].out)) v[k] = r1(100 * mean(l.map(x => x.out[k] / x.out.full)));
    for (const x of l) for (const [id, s] of Object.entries(x.solo)) (solo[id] = solo[id] || []).push(s);
    const lose = Object.entries(solo).map(([id, s]) => [+id, r1(100 - 100 * mean(s)), s.length]).sort((a, b) => b[1] - a[1]);
    if (lose[0][0] !== l[0].main) throw new Error(`${key}: ohne Ausbau fehlt dem Team am meisten bei Karte ${lose[0][0]}, die angegebene ist hier nicht der Hauptangreifer`);
    d.cc.push({ reg: l[0].reg, main: l[0].main, n: l[0].n * 4, v, solo: lose }); }
  for (const key of [...new Set(all.filter(x => x.mode === 'peak').map(x => x.reg + ' ' + x.side))].sort()) { const l = all.filter(x => x.mode === 'peak' && x.reg + ' ' + x.side === key); if (l.length !== 2) throw new Error(key + ': zwei Teile erwartet, da sind ' + l.length);
    const v = {}; for (const x of l) for (const [k, w] of Object.entries(x.out)) v[k] = r1(100 * w); d.peak.push({ reg: l[0].reg, side: l[0].side, main: l[0].main, n: l[0].n, v }); }
  fs.writeFileSync(OUT, JSON.stringify(d, null, 1) + '\n'); console.log(OUT, d.cc.length, 'CC-Teams,', d.peak.length, 'Peak-Teams');
} else { console.error('node tools/reso/verbessern.cjs <cc|peak|sammeln> … (siehe Kopf der Datei)'); process.exit(2); }
