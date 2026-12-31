#!/usr/bin/env node
// Was kostet es, wenn nicht alles auf dem Maximum ist? (25.12.2026, Emder zu einem Video, in dem Potentials auf +6 und SSR-Memories reichen sollen:
// „bezieht er auch die Ratings überhaupt mit in Betracht?“, „nicht nur in dem Video, sondern bei allem“)
//
// Dieselben Teams, dieselben Startwerte, nur eine Sache ist bei allen 13 Spielern niedriger: Potentials auf +9 oder +6 statt +12, Memories auf Stufe 1 statt 5,
// SSR-Memories statt SP und UR (je Spieler die beste SSR-Memory seiner Position), Resonanz 4 oder 2 statt 6. Verglichen werden das Team-Rating und was im Match herauskommt:
//   CC:   die acht Bestteams der CC-Seite gegen ihren Gegner, Score in % des vollen Teams
//   Peak: die drei besten Angriffs- und die drei besten Abwehrteams von Global und von Japan gegen die fünf besten der anderen Seite, Siegquote in Punkten
//
//   node tools/pot/rating.cjs [--n 60] [--jobs 4]      misst beides (rund 8 Minuten mit vier Kernen) und schreibt pot/rating-data.js
//   … --nur cc|peak --aus datei.json                   misst nur einen Teil und schreibt nur die Datei; --lies a.json b.json trägt sie ein
// Angezeigt von pot/rating.js auf den Seiten Potentials und Resonance.
'use strict';
const fs = require('fs'), path = require('path'), {Worker, isMainThread, parentPort, workerData} = require('worker_threads');
const ROOT = path.join(__dirname, '..', '..'), args = isMainThread ? process.argv.slice(2) : workerData.args, opt = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args[i + 1]; };
const clone = o => JSON.parse(JSON.stringify(o)), mean = a => a.reduce((s, v) => s + v, 0) / a.length, r1 = v => Math.round(v * 10) / 10, seed = i => 1000 + i * 7919;
const members = T => [...Object.values(T.slots), T.libero, ...(T.bench || [])].filter(Boolean), rar = m => m.baseRarity || m.rarity;
const WHAT = ['p9', 'p6', 'm1', 'ssr', 'r4', 'r2'], N = +opt('--n', 60), PICK = 10;

// Potentials aller Teile auf Stufe lvl: Hauptwerte × (lvl + 3) / 15, dazu die Nebenwert-Würfe, die es bis dahin gibt (vier zum Start, je einer auf +3, +6, +9 und +12)
function lower(HFH, pot, lvl) {
  const full = HFH.potBuff(pot), rolls = {}, buff = {}, f = (4 + Math.floor(lvl / 3)) / 8;
  if (pot.slots) for (const s of pot.slots) for (const [k, n] of Object.entries((s && s.subs) || {})) rolls[k] = (rolls[k] || 0) + n; else Object.assign(rolls, pot.rolls || guess(HFH, full));
  for (const k in full) { const sub = (rolls[k] || 0) * HFH.potSubBase(k); buff[k] = (full[k] - sub) * (lvl + 3) / 15 + sub * f; }
  const out = Object.assign({}, pot, {buff}); delete out.slots; delete out.rolls; return out;
}
// nur die Summen bekannt (Liste „Stat Buff“ aus dem Spiel): je Wert den größten Hauptwert abziehen, der hineinpasst, der Rest sind Würfe
function guess(HFH, full) {
  const M = HFH.POT_MAINVAL, out = {};
  for (const k in full) { const main = /Flat$/.test(k) ? M.flat : /Pct$/.test(k) ? M.pct : M[k], rest = full[k] >= main - 0.01 ? full[k] - main : full[k]; out[k] = Math.round(rest / HFH.potSubBase(k)); }
  return out;
}
const levels = (T, S1, S4) => { for (const p of members(T)) p.skill = {S1, S2: S1, S3: S1, S4}; return T; };   // Resonanz folgt aus der Summe der Skill-Stufen: 2+2+2+4 = R4, 1+1+1+3 = R2
const pots = (HFH, T, lvl) => { for (const p of members(T)) if (p.pot) p.pot = lower(HFH, p.pot, lvl); return T; };
function variant(HFH, T0, what, ssr) {
  const T = clone(T0);
  if (what === 'p9' || what === 'p6') return pots(HFH, T, +what[1]);
  if (what === 'm1') { for (const p of members(T)) if (p.memory) p.memory.lv = 1; return T; }
  if (what === 'ssr') { for (const p of members(T)) if (ssr[p.id]) p.memory = {id: ssr[p.id], lv: 5}; return T; }
  return what === 'r4' ? levels(T, 2, 4) : what === 'r2' ? levels(T, 1, 3) : T;
}
// je Spieler mit SP- oder UR-Memory die beste SSR-Memory seiner Position; value(Team) ist der Mittelwert weniger Matches
function bestSsr(D, T, value) {
  const mem = id => D.memById instanceof Map ? D.memById.get(id) : D.memById[id], all = D.memById instanceof Map ? [...D.memById.values()] : Object.values(D.memById), out = {};
  for (const p of members(T)) {
    if (!p.memory || !['SP', 'UR'].includes(rar(mem(p.memory.id)))) continue;
    const list = all.filter(m => rar(m) === 'SSR' && m.pos === D.charById[p.id].pos).map(m => { const X = clone(T); members(X).find(q => q.id === p.id).memory = {id: m.id, lv: 5}; return [m.id, value(X)]; });
    if (list.length) out[p.id] = list.sort((a, b) => b[1] - a[1])[0][0];
  }
  return out;
}
const lineupRating = (HFH, T) => [...Object.values(T.slots), T.libero].filter(Boolean).reduce((s, p) => s + HFH.rating(p, {collLv: 5}).total, 0) + HFH.bondRating(T).total + (HFH.coachRating(T.coach) || 0) + HFH.schoolRating(T).total;

function loadCC() {
  const C = require('../reso/lib.cjs').loadCC(), {HFH, D} = C, page = require('../cc-seite.cjs')(), S = {R: 'receive', P: 'power', Q: 'quick', B: 'block'}, jobs = [];
  HFH.DATA = D;
  for (const m of page.matchAll(/^const BEST_B_(G|JP)_([RPQB]) = (\{.*\});\s*$/gm)) { const x = JSON.parse(m[3]); jobs.push({name: `${m[1] === 'G' ? 'gl' : 'jp'} ${S[m[2]]}`, reg: m[1] === 'G' ? 'gl' : 'jp', sp: S[m[2]], T: x.slots ? x : x.team}); }
  const score = (j, T, n, from = 0) => mean(Array.from({length: n}, (_, i) => new HFH.Sim(D, clone(T), Object.assign(HFH.defaultCC(), {oppSpecialty: j.sp, region: j.reg}), seed(from + i), {}).run().score));
  return {ver: HFH.VERSION, jobs: jobs.map(j => j.name), run(name) {
    const j = jobs.find(x => x.name === name), ssr = bestSsr(D, j.T, T => score(j, T, PICK, 5000)), full = [lineupRating(HFH, j.T), score(j, j.T, N)], out = {name, rating: full[0], score: Math.round(full[1])};
    for (const w of WHAT) { const T = variant(HFH, j.T, w, ssr); out[w] = [100 * (lineupRating(HFH, T) / full[0] - 1), 100 * (score(j, T, N) / full[1] - 1)]; }
    return out;
  }};
}
function loadPeak() {
  process.env.LIVE = '../../peak'; const {HFH, D, M, CHEER} = require('../peak/harness9.js')(true); HFH.DATA = D;
  const w = {atk: Array(M.atk.length).fill(0), def: Array(M.def.length).fill(0)}; for (const [a, d, x] of M.res) { w.atk[a] += x; w.def[d] += 1 - x; }
  const top = (side, k, gl) => M[side].map((t, i) => [t, w[side][i]]).filter(([t]) => !t.hist && t.team && t.team.slots && !!t.global === gl).sort((x, y) => y[1] - x[1]).slice(0, k).map(x => x[0].team);
  const wc = T => Object.assign({}, T, {cheer: CHEER}), rate = T => lineupRating(HFH, T) + HFH.cheerRating(CHEER, T), jobs = [];
  for (const gl of [true, false]) for (const side of ['atk', 'def']) top(side, 3, gl).forEach((T, i) => jobs.push({name: `${gl ? 'gl' : 'jp'} ${side} ${i + 1}`, side, T, opp: top(side === 'atk' ? 'def' : 'atk', 5, gl)}));
  // Siegquote und Punktabstand aus Sicht des Teams; quick: Gegner, gegen die der Angreifer schon mit 115 % Rating ohne Match gewänne
  const play = (j, T, n, from = 0) => { let win = 0, pts = 0, k = 0, quick = 0; const rt = rate(T);
    for (const O of j.opp) { const ro = rate(O); if (j.side === 'atk' ? rt >= 1.15 * ro : ro >= 1.15 * rt) quick++;
      for (let i = 0; i < n; i++) { const r = j.side === 'atk' ? new HFH.PvP(D, wc(clone(T)), wc(clone(O)), M.rules, seed(from + i)).run() : new HFH.PvP(D, wc(clone(O)), wc(clone(T)), M.rules, seed(from + i)).run(), d = (r.score[0] - r.score[1]) * (j.side === 'atk' ? 1 : -1); win += d > 0; pts += d; k++; } }
    return {win: 100 * win / k, pts: pts / k, quick, rt}; };
  return {ver: HFH.VERSION, jobs: jobs.map(j => j.name), run(name) {
    const j = jobs.find(x => x.name === name), ssr = bestSsr(D, j.T, T => play(j, T, PICK, 5000).pts), full = play(j, j.T, N), out = {name, rating: full.rt, win: full.win};
    for (const what of WHAT) { const x = play(j, variant(HFH, j.T, what, ssr), N); out[what] = [100 * (x.rt / full.rt - 1), x.win - full.win, x.quick]; }
    return out;
  }};
}
const LOAD = {cc: loadCC, peak: loadPeak};

// Zeile je Sache: [Rating in %, Ergebnis im Mittel, kleinster Verlust, größter Verlust]; Peak getrennt nach Angriff und Abwehr
function rows(list) {
  const out = {}; for (const w of WHAT) { const v = list.map(t => t[w][1]).sort((a, b) => b - a); out[w] = [r1(mean(list.map(t => t[w][0]))), r1(mean(v)), r1(v[0]), r1(v[v.length - 1])]; } return out;
}
function write(res) {
  const cc = res.cc, pk = res.peak, side = s => pk.teams.filter(t => t.name.includes(s)), data = {date: new Date().toISOString().slice(0, 10), ver: cc.ver, cc: {teams: cc.teams.length, n: cc.n, rows: rows(cc.teams)},
    peak: {teams: pk.teams.length, n: pk.n * 5, atk: {win: r1(mean(side('atk').map(t => t.win))), rows: rows(side('atk'))}, def: {win: r1(mean(side('def').map(t => t.win))), rows: rows(side('def'))}}};
  if (cc.ver !== pk.ver) throw new Error(`CC mit ${cc.ver}, Peak mit ${pk.ver} gemessen`);
  fs.writeFileSync(path.join(ROOT, 'pot', 'rating-data.js'), `// Was niedrigere Stufen kosten: gemessen von tools/pot/rating.cjs, nicht von Hand ändern. Zeilen: [Team-Rating in %, Score in % bzw. Siegquote in Punkten im Mittel, kleinster, größter Verlust]\nwindow.HFH_RATING = ${JSON.stringify(data)};\n`);
  console.log('pot/rating-data.js geschrieben'); return data;
}
function show(m, r) { for (const t of r.teams) console.log(`${m} ${t.name}: Rating ${Math.round(t.rating)}, ${m === 'cc' ? 'Score ' + t.score : 'Siegquote ' + r1(t.win)} | ` + WHAT.map(w => `${w} ${r1(t[w][0])} ${r1(t[w][1])}${t[w][2] ? ` (${t[w][2]}× Quick Win)` : ''}`).join(' | ')); }
function measure(mode) { return new Promise((done, fail) => {
  const list = LOAD[mode]().jobs, ver = LOAD[mode]().ver, teams = []; let next = 0, open = Math.min(+opt('--jobs', 4), list.length);
  for (let k = open; k; k--) { const w = new Worker(__filename, {workerData: {args, mode}}); w.on('error', fail);
    const give = () => { if (next < list.length) w.postMessage(list[next++]); else { w.terminate(); if (!--open) done({ver, n: N, teams: teams.sort((a, b) => list.indexOf(a.name) - list.indexOf(b.name))}); } };
    w.on('message', t => { teams.push(t); give(); }); give(); }
}); }

if (!isMainThread) { const L = LOAD[workerData.mode](); parentPort.on('message', name => parentPort.postMessage(L.run(name))); }
else if (require.main === module) (async () => {
  if (args[0] === '--lies') { const res = {}; for (const f of args.slice(1)) Object.assign(res, JSON.parse(fs.readFileSync(f, 'utf8'))); for (const m in res) show(m, res[m]); write(res); return; }
  const res = {}; for (const m of opt('--nur') ? [opt('--nur')] : ['cc', 'peak']) { res[m] = await measure(m); show(m, res[m]); }
  if (opt('--aus')) fs.writeFileSync(opt('--aus'), JSON.stringify(res)); else write(res);
})();
module.exports = {lower, guess, variant, rows};
