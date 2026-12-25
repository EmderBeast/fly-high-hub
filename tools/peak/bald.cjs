// „Bald in Global“ der Peak-Seite, Liste „Die Nächsten“: Was bringt jede SP-Karte, die Global noch nicht hat, den besten Global-Teams von heute?
// Schreibt window.PEAK_UP, PEAK_UP_OWN und PEAK_UP_INFO in peak/peak-up-v3.js (gelesen von der Seite und von tools/wissen/extra.cjs, also Chat und Bot).
// Nach jeder neuen Meta (metares12.js) und nach jedem neuen Global-Stand (HFH.GLOBAL_LAST) noch einmal laufen lassen, rund 15 Minuten.
//   node tools/peak/bald.cjs run <datei.jsonl>      rechnen; nach einem Abbruch macht derselbe Befehl weiter (WORKERS=4, NUR=5304,5505)
//   node tools/peak/bald.cjs write <datei.jsonl>    Ergebnis zeigen und eintragen, danach tools/wissen/build.cjs
// So wird gemessen (24.12.2026, vorher war die Liste vom 12.11.2026 und nannte Karten „großer Einfluss“, die heute nichts bringen):
//  - Teams: die drei besten Global-Angriffe und -Verteidigungen der Rangliste, Gegner: die fünf besten der anderen Seite.
//  - Jede Karte kommt auf jeden Platz ihrer Position (Start, Einwechslung, Libero), im Angriff auch als fester „Choose Spiker“. Voll ausgebaut wie auf der
//    Seite (M.builds), sonst mit eigener Memory und dem Aufbau aus peak-pot-data.js.
//  - Drei Runden, jede mit eigenen Startwerten: alle Plätze (240 Matches), die besten drei je Team (500), der beste (1.000). Nur die letzte zählt, damit ein
//    Platz nicht deshalb gewinnt, weil er bei der Auswahl Glück hatte. Team und Tausch spielen dieselben Startwerte.
//  - Beide Seiten rechnen mit den Tabellen von Global ('glf'): die kommenden Karten mit ihren Global-Werten, wo Global sie schon hat, sonst mit denen aus Japan.
//  - Eigenes Team (window.PEAK_UP_OWN): Eine Karte nur in ein fertiges Team zu tauschen, unterschätzt sie, wenn sie Partner braucht (Bokuto, Konoha und Komi
//    vom School Festival). Deshalb spielen auch alle schon gerechneten Teams mit kommenden Karten (Meta-Tabelle, samt Zeitachse) gegen dieselben fünf Gegner.
//    Das beste je Karte und Seite wird in Runde 2 gewählt und zeigt den Wert aus Runde 3. Daneben steht das beste Team ohne ihn, das zur selben Zeit geht
//    (eins von heute oder eins mit den Karten, die bis dahin da sind), mit denselben Startwerten: Der Unterschied ist, was die Karte bringt.
'use strict';
const {Worker, isMainThread, parentPort} = require('worker_threads');
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const OPP = 5, TOP = 3, ROUNDS = [{n: 48, s: 1000}, {n: 100, s: 300001}, {n: 200, s: 900001}], KEEP = 3;
const load = () => { const c = require('./seite.cjs')([], {li: true}); c.HFH.PVP.region = () => 'glf'; return c; };
if (!isMainThread) {
  const {HFH, D, M, T} = load();
  parentPort.on('message', ({k, a, d, n, s}) => { const e = []; for (let i = 0; i < n; i++) { const r = new HFH.PvP(D, T(a), T(d), M.rules, s + i).run(); e.push([r.win ? 1 : 0, r.score[0] - r.score[1]]); } parentPort.postMessage({k, e}); });
} else (async () => {
  const [cmd, file] = process.argv.slice(2); if (!/^(run|write)$/.test(cmd || '') || !file) { console.error('node tools/peak/bald.cjs run|write <datei.jsonl>'); process.exit(2); }
  const {ROOT, HFH, D, M} = load(), PAGE = path.join(ROOT, 'peak/peak-up-v3.js'), core = JSON.parse(fs.readFileSync(path.join(ROOT, 'sim/core/manifest.json'), 'utf8'));
  const pc = {}; pc.window = pc; vm.createContext(pc); vm.runInContext(fs.readFileSync(path.join(ROOT, 'peak/peak-pot-data.js'), 'utf8'), pc);
  const clone = o => JSON.parse(JSON.stringify(o)), nm = id => HFH.shortName(D.charById[id].name), base = id => D.charById[id].name.replace(/\s*\(.*\)$/, '').toUpperCase(), pos = id => D.charById[id].pos;
  const sha = o => crypto.createHash('sha256').update(JSON.stringify(o)).digest('hex').slice(0, 16), only = (process.env.NUR || '').split(',').filter(Boolean).map(Number);
  const cards = HFH.SP_ORDER.filter(id => !HFH.isGlobal(id) && D.charById[id]), mine = cards.filter(id => !only.length || only.includes(id));

  // Rangliste wie auf der Seite (ranking('global') in peak-up-v3.js), Schlüssel der Teams wie dort (sig)
  const sig = (side, c) => side + '|' + Object.values(c.end).map(Number).sort((a, b) => a - b).join(',') + '|' + (c.liOrig || c.li) + '|' + (c.subs || 0) + '|' + c.coach;
  const cell = {}; for (const r of M.res) cell[r[0] + ':' + r[1]] = r[2];
  const inG = s => M[s].map((c, i) => i).filter(i => !M[s][i].hist && M[s][i].global), ai = inG('atk'), di = inG('def'), mean = l => l.reduce((a, b) => a + b, 0) / l.length;
  const rank = (s, l) => { const seen = new Set(); return l.sort((a, b) => b.w - a.w).map(x => M[s][x.i]).filter(c => { const k = Object.values(c.end).slice().sort().join() + '|' + (c.liOrig || c.li) + '|' + (c.subs || 0); return !seen.has(k) && seen.add(k); }); };
  const RK = {atk: rank('atk', ai.map(i => ({i, w: mean(di.map(j => cell[i + ':' + j]))}))), def: rank('def', di.map(i => ({i, w: 1 - mean(ai.map(j => cell[j + ':' + i]))})))};
  const teams = ['atk', 'def'].flatMap(side => RK[side].slice(0, TOP).map((c, i) => ({side, n: i + 1, c, sig: sig(side, c), opp: RK[side === 'atk' ? 'def' : 'atk'].slice(0, OPP).map(o => o.team)})));

  // die Karte voll ausgebaut und jeder Tausch, den die Aufstellung erlaubt
  const pot = id => { const p = pc.PEAK_POT.chars[id]; if (!p) return null; const rolls = {}; (p.subs || []).slice(0, 4).forEach((x, i) => { rolls[x[0]] = i ? 6 : 30; }); return {set4: p.s4, set2: p.s2, I: p.I, II: p.II, IV: p.IV, VI: p.VI, lvl: 12, rolls}; };
  const memory = id => { const m = D.memories.filter(x => x.pos === pos(id) && x.name.toUpperCase().includes(D.charById[id].name.toUpperCase())).sort((a, b) => b.id - a.id)[0]; return m ? {id: m.id, lv: 5} : null; };
  const build = id => clone(M.builds && M.builds[id] || {id, lv: 80, skill: Object.assign({}, HFH.skillMaxOf(D.charById[id])), memory: memory(id), pot: pot(id)});
  const places = t => [...[1, 2, 3, 4, 5, 6].filter(s => t.slots[s]).map(s => ({k: 'start', s, o: +t.slots[s].id})), ...(t.subs || []).filter(x => x.in).map(x => ({k: 'in', o: +x.in})), ...(t.libero ? [{k: 'li', o: +t.libero.id}] : [])];
  const swap = (t0, p, id, spiker) => {
    const t = clone(t0), z = x => +x === p.o ? id : x, him = build(id), plays = new Set((t.subs || []).map(x => +x.in));
    if (p.k === 'start') { t.slots[p.s] = him; for (const x of t.subs || []) x.out = z(x.out); }
    else if (p.k === 'in') { t.bench = (t.bench || []).map(q => q && +q.id === p.o ? him : q); for (const x of t.subs || []) { x.in = z(x.in); x.out = z(x.out); } }
    else t.libero = him;
    // dieselbe Figur noch einmal: auf dem Feld verboten; wer nur auf der Bank sitzt und nie reinkommt, macht Platz
    t.bench = (t.bench || []).filter(q => !q || +q.id === id || plays.has(+q.id) || base(q.id) !== base(id));
    const rest = [...Object.values(t.slots), t.libero, ...t.bench].filter(q => q && +q.id !== id); if (rest.some(q => base(q.id) === base(id))) return null;
    for (const k of ['attackRest', 'blockLead', 'finisher']) if (t[k] != null) t[k] = z(t[k]);
    if (Array.isArray(t.opening)) t.opening = t.opening.map(z);
    if (Array.isArray(t.priority)) t.priority = t.priority.map(z);
    if (t.coach && t.coach.target && t.coach.target !== 'random') t.coach.target = z(t.coach.target);
    if (spiker) t.attackRest = id;
    return t;
  };

  const me = {engine: core.version, teams: sha(teams.map(x => [x.sig, x.c.team, x.opp])), cards, rounds: ROUNDS}, rows = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).flatMap(l => { try { return [JSON.parse(l)]; } catch (e) { return []; } }) : [];
  if (rows.length && JSON.stringify(rows[0]) !== JSON.stringify(me)) { console.error('Die Datei gehört zu einem anderen Stand: ' + JSON.stringify(rows[0]).slice(0, 200)); process.exit(1); }
  if (!rows.length) fs.writeFileSync(file, JSON.stringify(me) + '\n');
  const have = new Map(rows.slice(1).map(r => [r.k, r.e])), out = fs.createWriteStream(file, {flags: 'a'}), pool = [];
  const play = async (what, jobs) => {   // jobs: {k, a, d, n, s}
    const todo = [...new Map(jobs.filter(j => !have.has(j.k)).map(j => [j.k, j])).values()]; if (!todo.length) return;
    if (cmd === 'write') throw new Error(`${what}: ${todo.length} Messungen fehlen, erst run`);
    const t0 = Date.now(); let next = 0, done = 0; if (!pool.length) for (let i = 0; i < +(process.env.WORKERS || 4); i++) pool.push(new Worker(__filename, {argv: process.argv.slice(2)}));
    await Promise.all(pool.map(w => new Promise((res, rej) => { const go = () => next < todo.length ? w.postMessage(todo[next++]) : res();
      w.removeAllListeners(); w.on('error', rej); w.on('message', r => { have.set(r.k, r.e); out.write(JSON.stringify(r) + '\n'); if (++done % 100 === 0 || done === todo.length) console.log(`${what}: ${done} / ${todo.length}, ${((Date.now() - t0) / 60000).toFixed(1)} min`); go(); }); go(); })));
  };
  // ein Team gegen seine fünf Gegner in Runde r; own: Sieg und Punkte-Abstand je Match aus Sicht des Teams
  const jobs = (x, t, r) => x.opp.map(o => { const {n, s} = ROUNDS[r], a = x.side === 'atk' ? t : o, d = x.side === 'atk' ? o : t; return {k: sha([a, d, n, s]), a, d, n, s}; });
  const own = (x, t, r) => jobs(x, t, r).flatMap(j => have.get(j.k)).map(q => x.side === 'atk' ? q : [1 - q[0], -q[1]]);
  const diff = (x, t, r, k) => { const a = own(x, t, r), b = own(x, x.c.team, r), l = a.map((q, i) => q[k] - b[i][k]), m = mean(l); return {m, se: Math.sqrt(l.reduce((s, v) => s + (v - m) ** 2, 0) / (l.length - 1) / l.length), w: mean(b.map(q => q[0]))}; };

  let V = [];
  for (const x of teams) for (const id of mine) for (const p of places(x.c.team)) if (pos(p.o) === pos(id)) for (const spiker of x.side === 'atk' && !['S', 'Li'].includes(pos(id)) ? [false, true] : [false]) { const t = swap(x.c.team, p, id, spiker); if (t) V.push({x, id, p, spiker: t.attackRest === id, t}); }
  { const seen = new Set(); V = V.filter(v => { const k = v.x.sig + v.id + sha(v.t); return !seen.has(k) && seen.add(k); }); }
  console.log(`Simulator ${core.version}, Global bis ${nm(HFH.GLOBAL_LAST)}, ${mine.length} kommende Karten, ${teams.length} Teams, ${V.length} Tausche`);
  for (let r = 0; r < ROUNDS.length; r++) {
    await play(`Runde ${r + 1}`, [...teams.flatMap(x => jobs(x, x.c.team, r)), ...V.flatMap(v => jobs(v.x, v.t, r))]);
    for (const v of V) v.d = diff(v.x, v.t, r, 1);
    if (r < ROUNDS.length - 1) V = teams.flatMap(x => mine.flatMap(id => V.filter(v => v.x === x && v.id === id).sort((a, b) => b.d.m - a.d.m).slice(0, r ? 1 : KEEP)));
  }
  // schon gerechnete Teams mit kommenden Karten: ab wann sie gehen (die letzte Karte, die noch fehlt) und was sie gegen dieselben Gegner schaffen
  const at = {}; HFH.SP_ORDER.forEach((id, i) => { at[id] = i; }); const now = at[HFH.GLOBAL_LAST];
  const members = c => [...new Set([...Object.values(c.start || {}), ...Object.values(c.end || {}), c.liOrig || c.li, ...(c.team.subs || []).map(x => x.in)].map(Number).filter(Boolean))];
  const Own = ['atk', 'def'].flatMap(side => M[side].filter(c => c.team && c.team.slots).map(c => ({side, c, sig: sig(side, c), ids: members(c), opp: teams.find(x => x.side === side).opp})))
    .map(x => Object.assign(x, {need: x.ids.filter(id => at[id] > now).sort((a, b) => at[b] - at[a])[0]})).filter(x => x.need && x.ids.some(id => mine.includes(id)));
  await play(`Eigene Teams (${Own.length})`, [1, 2].flatMap(r => Own.flatMap(x => jobs(x, x.c.team, r))));
  const rate = (x, r) => mean(own(x, x.c.team, r).map(q => q[0]));
  for (const x of Own) { x.pick = rate(x, 1); x.w = rate(x, 2); }
  for (const w of pool) w.terminate();
  out.end();
  const r3 = v => Math.round(v * 1000) / 1000, up = Object.fromEntries(mine.map(id => [id, {}])), last = ROUNDS[ROUNDS.length - 1];
  for (const v of V) { const w = diff(v.x, v.t, ROUNDS.length - 1, 0); up[v.id][v.x.sig] = Object.assign({w: r3(w.w), out: v.p.o, dw: r3(w.m), dd: r3(v.d.m), se: r3(v.d.se), sw: r3(w.se)}, v.spiker ? {sp: 1} : {}); }
  for (const id of mine) console.log(`${nm(id).padEnd(14)} ${V.filter(v => v.id === id).sort((a, b) => b.d.m - a.d.m).map(v => { const u = up[id][v.x.sig]; return `${v.x.side === 'atk' ? 'Angriff' : 'Abwehr'} #${v.x.n} statt ${nm(u.out)}${u.sp ? ' (Choose Spiker)' : ''}: ${u.dd >= 0 ? '+' : ''}${u.dd.toFixed(2)} ± ${(1.96 * u.se).toFixed(2)} Punkte, ${(100 * u.w).toFixed(0)} -> ${(100 * (u.w + u.dw)).toFixed(0)} % ± ${(196 * u.sw).toFixed(1)}`; }).join(' | ') || 'kein Platz seiner Position'}`);
  const heute = {atk: teams.filter(x => x.side === 'atk'), def: teams.filter(x => x.side === 'def')}, best = {}; for (const side of ['atk', 'def']) { const x = heute[side].slice().sort((a, b) => rate(b, 1) - rate(a, 1))[0]; best[side] = {sig: x.sig, w: r3(rate(x, 2))}; }
  // das beste Team ohne diese Karte, sobald alle bis Platz k der Reihenfolge da sind
  const without = (side, id, k) => [...heute[side].map(x => ({pick: rate(x, 1), w: rate(x, 2)})), ...Own.filter(o => o.side === side && !o.ids.includes(id) && at[o.need] <= k)].sort((a, b) => b.pick - a.pick)[0].w;
  const ownBest = {}; for (const id of mine) for (const side of ['atk', 'def']) { const x = Own.filter(o => o.side === side && o.ids.includes(id)).sort((a, b) => b.pick - a.pick)[0]; if (x) (ownBest[id] = ownBest[id] || {})[side] = {sig: x.sig, w: r3(x.w), need: x.need, no: r3(without(side, id, at[x.need]))}; }
  console.log(`\nBestes Global-Team heute: Angriff ${(100 * best.atk.w).toFixed(0)} %, Abwehr ${(100 * best.def.w).toFixed(0)} %`);
  for (const id of mine) if (ownBest[id]) console.log(`${nm(id).padEnd(14)} ${['atk', 'def'].filter(s => ownBest[id][s]).map(s => `${s === 'atk' ? 'Angriff' : 'Abwehr'} im eigenen Team ${(100 * ownBest[id][s].w).toFixed(0)} %, ohne ihn ${(100 * ownBest[id][s].no).toFixed(0)} % (ab ${nm(ownBest[id][s].need)})`).join(' | ')}`);
  if (cmd === 'write') {
    if (mine.length !== cards.length) throw new Error('NUR ist gesetzt: nicht eintragen');
    const info = {ver: core.version, date: M.date > new Date().toISOString().slice(0, 10) ? M.date : new Date().toISOString().slice(0, 10), last: HFH.GLOBAL_LAST, n: last.n * OPP, top: TOP, opp: OPP, teams: teams.map(x => x.sig)};
    const L = fs.readFileSync(PAGE, 'utf8').split('\n').filter(l => !/^window\.PEAK_UP_(INFO|OWN) = /.test(l)), i = L.findIndex(l => l.startsWith('window.PEAK_UP = ')); if (i < 0) throw new Error('window.PEAK_UP nicht gefunden');
    L.splice(i, 1, 'window.PEAK_UP = ' + JSON.stringify(up) + ';', 'window.PEAK_UP_OWN = ' + JSON.stringify(ownBest) + ';', 'window.PEAK_UP_INFO = ' + JSON.stringify(Object.assign(info, {best})) + ';'); fs.writeFileSync(PAGE, L.join('\n')); console.log('eingetragen: ' + PAGE);
  }
})().catch(e => { console.error(e); process.exit(1); });
