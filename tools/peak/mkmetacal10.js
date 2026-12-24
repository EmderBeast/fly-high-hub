// 05.12.2026 (from mkmetacal9.js): peak-meta-cal.js for the page in live10 (engine 4.63.276: team morale as in the game, awakening
// always 8 touches, setter choice / Oikawa / serve net crossing after the Garena captures). M.res from out/metares10.json (every
// pairing of the meta again) plus new teams found by gsearch3.js: a:<tag> = attack team (against every defense), d:<tag> = defense
// team (every attack against it, new attacks included). 96 matches per pairing, seeds 1000+ like metares10.js.
// usage: LIVE=live10 node mkmetacal10.js a:tag d:tag ...   -> live10/peak-meta-cal.js
const fs = require('fs');
const {HFH, D, M, CHEER} = require('./harness9.js')();
const W = __dirname + '/' + (process.env.LIVE || 'live10');
const wc = t => Object.assign({}, t, {cheer: CHEER}), clone = o => JSON.parse(JSON.stringify(o));
const j = JSON.parse(fs.readFileSync('out/metares10.json', 'utf8')), N = j.n;
if (j.engine !== HFH.VERSION) throw new Error('metares10.json is from engine ' + j.engine + ', the page has ' + HFH.VERSION);
const short = {};
for (const c of D.characters) { try { const s = new HFH.Sim(D, Object.assign(clone(M.atk[0].team), {slots: Object.assign(clone(M.atk[0].team.slots), {1: Object.assign(clone(M.atk[0].team.slots[1]), {id: c.id})})}), {}, 1, {}); const p = s.players.find(q => q.id === c.id); if (p) short[c.id] = p.short; } catch (e) {} }
const nm = id => short[id] || D.charById[id].name;
const na = M.atk.length, nd = M.def.length, res = j.res.slice();
if (res.length !== na * nd) throw new Error('metares10.json has ' + res.length + ' pairings, the meta ' + na * nd);
const entry = (tag, t, side) => {
  const start = {}, end = {}; for (let s = 1; s <= 6; s++) { const id = t.slots[s].id, x = (t.subs || []).find(q => +q.out === id); start[s] = id; end[s] = x ? +x.in : id; }
  const e = {src: tag + '.json', global: Object.values(t.slots).map(p => p.id).concat((t.subs || []).map(x => +x.in), t.libero ? [t.libero.id] : []).every(HFH.isGlobal) && !(HFH.GL_MISSING_COACH || {})[t.coach && t.coach.id], cal: true};
  if (side === 'a') e.subs = (t.subs || []).length;
  return Object.assign(e, {start, end, li: t.libero ? t.libero.id : null, liberoFor: t.liberoFor, coach: t.coach && t.coach.id,
    names: Object.values(end).map(nm), liName: t.libero ? nm(t.libero.id) : '', startNames: Object.values(start).map(nm), team: t});
};
const addA = [], addD = [];
for (const arg of process.argv.slice(2)) {
  const [side, tag] = arg.split(':'); if (!/^[ad]$/.test(side) || !tag) throw new Error('argument ' + arg + ': a:<tag> or d:<tag>');
  const t = JSON.parse(fs.readFileSync(`out/${tag}.json`, 'utf8')).team;
  if (side === 'd') { t.subs = []; t.opening = []; }
  (side === 'a' ? addA : addD).push(entry(tag, t, side));
}
const atk = M.atk.concat(addA), def = M.def.concat(addD), have = new Set(res.map(r => r[0] + '|' + r[1]));
const sums = {};
for (let a = 0; a < atk.length; a++) for (let d = 0; d < def.length; d++) {
  if (have.has(a + '|' + d)) continue;
  const r = HFH.pvpSeries(D, wc(atk[a].team), wc(def[d].team), N, M.rules, 1000);
  res.push([a, d, +r.winRate.toFixed(4), +(r.ptsFor / r.n).toFixed(3), +(r.ptsAgainst / r.n).toFixed(3)]);
}
res.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
for (const [a, d, w] of res) { sums['a' + a] = (sums['a' + a] || 0) + w; sums['d' + d] = (sums['d' + d] || 0) + w; }
addA.forEach((e, i) => console.log(`atk #${na + i} ${e.src}: ${(sums['a' + (na + i)] / def.length * 100).toFixed(1)} % against all ${def.length} defenses | ${e.names.join(', ')} | Li ${e.liName}`));
addD.forEach((e, i) => console.log(`def #${nd + i} ${e.src}: attackers win ${(sums['d' + (nd + i)] / atk.length * 100).toFixed(1)} % | ${e.names.join(', ')} | Li ${e.liName}`));
let s = fs.readFileSync(W + '/peak-meta-cal.js', 'utf8');
const i = s.indexOf('  M.res = ['), e2 = s.indexOf('];\n', i); if (i < 0 || e2 < 0) throw new Error('res not found');
s = s.slice(0, i) + '  M.res = ' + JSON.stringify(res) + s.slice(e2 + 1);
const strip = e => e;   // entries go in as they are (team included), like mkmetacal9.js
if (addA.length) { const a = s.indexOf('  M.def.push('); if (a < 0) throw new Error('def.push'); s = s.slice(0, a) + '  M.atk.push(...' + JSON.stringify(addA.map(strip)) + ');   // 05.12.2026: attack teams searched again with engine 4.63.276\n' + s.slice(a); }
if (addD.length) { const r0 = s.indexOf('  M.res = ['); s = s.slice(0, r0) + '  M.def.push(...' + JSON.stringify(addD.map(strip)) + ');   // 05.12.2026: defense teams searched again with engine 4.63.276\n' + s.slice(r0); }
const tailRe = /  M.seeds = \d+; M.date = "[0-9-]+"; M.resEngine = "[0-9.]+"; M.cal = true;/; if (!tailRe.test(s)) throw new Error('tail');
s = s.replace(tailRe, `  M.seeds = ${N}; M.date = "2026-12-05"; M.resEngine = "${j.engine}"; M.cal = true;`);
const hd = /Recomputed 29\.11\.2026 with engine 4\.63\.251\n \* \(memories of the new JP characters after the tables, defense bonds stay through its auto-subs; before: 4\.63\.245 \/ 4\.63\.247\)/;
if (!hd.test(s)) throw new Error('header');
s = s.replace(hd, `Recomputed 05.12.2026 with engine ${j.engine}\n * (team morale as in the game: +6 per touch, +10 per point won, +30 per point lost; before: 4.63.251 / 4.63.250 / 4.63.247)`);
fs.writeFileSync(W + '/peak-meta-cal.js', s); console.log('wrote', W + '/peak-meta-cal.js', s.length, 'atk', atk.length, 'def', def.length, 'res', res.length);
