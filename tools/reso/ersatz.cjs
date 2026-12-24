#!/usr/bin/env node
// „Ich habe X nicht, wen nehme ich stattdessen?“: misst je Platz eines Bestteams den besten Ersatz (24.12.2026)
// Einsteiger und F2P-Spieler fragen das ständig. Für das CC steht der beste Ersatz überhaupt schon auf der Seite („Why this team?“, BEST_WHY),
// oft ist das aber wieder ein SP. Hier kommt der beste Ersatz dazu, den jeder bekommt (SSR oder tiefer), und für Peak beides.
//
// Jede Karte der Region wird auf den Platz gesetzt, der Rest des Teams bleibt. Alle spielen dieselben Zufallszahlen wie das Bestteam (gepaart).
// Drei Runden gegen das Rauschen: alle kurz, die besten länger, die letzten vier lange. Ausrüstung: die eigene aus dem Bestteam der Karte,
// dazu ein Versuch mit Memory und Potentials des fehlenden Spielers, wenn beide dieselbe Position haben. Skills und Level sind voll.
//   Verlust im CC = Score in % des Bestteams, im Peak = Siegquote in Punkten (Angriff und Abwehr gegen die acht stärksten Teams der anderen Seite, ohne Quick Win)
//
//   node tools/reso/ersatz.cjs cc   <gl|jp> <Gegner 0-3> <Ordner>      misst nur, wo die Seite noch keinen Ersatz bis SSR nennt
//   node tools/reso/ersatz.cjs peak <gl|jp> <a|d>        <Ordner>      eine Zeile je Platz, mit demselben Team schon gemessene werden übersprungen
//   node tools/reso/ersatz.cjs sammeln <Ordner>                        -> tools/wissen/fest/ersatz.json (liest tools/wissen/ersatz.cjs)
'use strict';
const fs = require('fs'), path = require('path'), L = require('./lib.cjs'), teamKey = require('../wissen/teamkey.cjs'), { OPPS, clone } = L;
const [, , mode, reg, who, dir] = process.argv, OUT = path.join(L.ROOT, 'tools/wissen/fest/ersatz.json');
const mean = a => a.reduce((s, v) => s + v, 0) / (a.length || 1), r1 = v => Math.round(v * 10) / 10, BUDGET = ['SSR', 'SR', 'R', 'N'];
const person = n => n.replace(/\s*\(.*\)\s*$/, '').trim(), membersOf = t => [...Object.values(t.slots), t.libero, ...(t.bench || [])].filter(Boolean);

// Karte `from` durch `cfg` ersetzen, auch in Wechseln, Eröffnung und Vorrang. Kartennummern haben vier Ziffern und kommen sonst nirgends vor
function put(team, from, cfg) {
  const t = clone(team), same = p => p && p.id === from;
  for (const s in t.slots) if (same(t.slots[s])) t.slots[s] = clone(cfg);
  if (same(t.libero)) t.libero = clone(cfg);
  t.bench = (t.bench || []).map(p => (same(p) ? clone(cfg) : p));
  const walk = v => (v === from ? cfg.id : Array.isArray(v) ? v.map(walk) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)])) : v);
  for (const k of Object.keys(t)) if (!['slots', 'libero', 'bench', 'coach', 'cheer'].includes(k)) t[k] = walk(t[k]);
  if (t.coach && +t.coach.target === from) t.coach.target = cfg.id;   // Ukai wirkt auf einen gewählten Spieler. Fehlt der, trifft es irgendeinen
  return t;
}

// Erschienene Karten einer Region laut Release-Plan der Seite
function released(all) {
  const w = {}; new Function('window', fs.readFileSync(path.join(L.ROOT, 'wiki/lib/release.js'), 'utf8'))(w);
  const plan = new Map(Object.values(w).find(x => x && x.chars).chars.map(c => [c.id, c])), today = new Date().toISOString().slice(0, 10);
  return all.filter(c => { const r = plan.get(c.id); return reg === 'jp' || !r || (r.gl && r.gl.slice(0, 10) <= today); });
}

// play(team, n0, n1) -> je Match [Wert, Vergleichswert], base(n) -> dieselben Matches des Bestteams. Der Vergleichswert ist im Peak der Punktabstand: Nach acht
// Matches sagt er mehr als die Siege. Alle Karten spielen rounds[0] Matches, die besten jeder Gruppe rounds[1], deren beste rounds[2]
function race(team, from, cands, play, base, groups, rounds) {
  let list = cands.map(cfg => ({ cfg, team: put(team, from, cfg), v: [] }));
  const val = (c, k) => mean(c.v.map(x => x[k])), upTo = n => { for (const c of list) if (c.v.length < n) c.v.push(...play(c.team, c.v.length, n)); }, best = (g, k, n) => list.filter(c => g(c.cfg.id)).sort((a, b) => val(b, k) - val(a, k)).slice(0, n);
  for (const [n, keep] of rounds) { upTo(n); if (keep) list = [...new Set(groups.flatMap(g => best(g, 1, keep)))]; }
  return groups.map(g => uniq(best(g, 0, 4).map(c => { const b = base(c.v.length), d = c.v.map((x, i) => x[0] - b[i][0]), m = mean(d); return { id: c.cfg.id, d: m, b: mean(b.map(x => x[0])), se: Math.sqrt(mean(d.map(x => (x - m) ** 2)) / d.length), own: c.cfg.own !== false }; })).slice(0, 2));
}
const uniq = l => l.filter((x, i) => l.findIndex(y => y.id === x.id) === i);
const lines = f => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)) : []);

// Das beste Team einer Seite (Peak) oder gegen einen Gegner (CC), wie es heute auf der Seite steht. ready = Plätze, für die schon die Seite einen Ersatz bis SSR nennt
// nr = nicht das beste, sondern dieses Team der Peak-Meta (Platz in M.atk oder M.def)
function best(mode, reg, who, nr) {
  if (mode === 'cc') {
    const C = L.loadCC(), html = require('../cc-seite.cjs')(p => fs.readFileSync(path.join(L.ROOT, p), 'utf8')), key = `BEST_B_${reg === 'jp' ? 'JP' : 'G'}_${who[0].toUpperCase()}`, HFH = C.HFH, chars = Object.values(C.D.characters);
    const team = Object.assign(JSON.parse(html.match(new RegExp(`^const ${key} = (\\{.*\\});\\s*$`, 'm'))[1]), { cheer: HFH.cheerTeam(HFH.cheerMax()) });
    const builds = new Map(); for (const p of C.PTEAM[reg].P) if (!builds.has(p.id)) builds.set(p.id, p);
    const i = html.indexOf('const BEST_WHY = ') + 17, rows = JSON.parse(html.slice(i, html.indexOf('\n', i)).replace(/;\s*$/, ''))[`b_${reg === 'jp' ? 'jp' : 'g'}_${who[0]}`].rows, rar = new Map(chars.map(c => [c.id, c.rarity]));
    const ready = new Set(rows.filter(r => r.c === 0 || BUDGET.includes(rar.get(r.ai)) || BUDGET.includes(rar.get(r.id))).map(r => r.id));
    const play = (t, a, b) => { const o = []; for (let i = a; i < b; i++) { const x = L.play(C, t, reg, who, i).score; o.push([x, x]); } return o; };
    return { HFH, chars, team, builds, ready, play, meta: {}, ids: rows.map(r => r.id) };
  }
  process.env.LIVE = process.env.LIVE || '../../peak'; const gl = reg === 'gl';
  const { HFH, D, M, CHEER } = require('../peak/harness9.js')(true), RULES = { ...M.rules, region: gl ? null : 'jp' }, cell = new Map(M.res.map(r => [r[0] + ':' + r[1], r[2]])), ids = l => l.map((x, i) => i).filter(i => !l[i].hist && (!gl || l[i].global)), A = ids(M.atk), B = ids(M.def);
  const va = i => mean(B.map(j => cell.get(i + ':' + j) || 0)), vd = j => 1 - mean(A.map(i => cell.get(i + ':' + j) || 0)), atk = who === 'a', wc = t => ({ ...t, cheer: CHEER });
  A.sort((x, y) => va(y) - va(x)); B.sort((x, y) => vd(y) - vd(x));
  const team = (atk ? M.atk[nr ?? A[0]] : M.def[nr ?? B[0]]).team, foes = (atk ? B.map(j => M.def[j]) : A.map(i => M.atk[i])).slice(0, 8).map(o => wc(o.team));
  const play = (t, a, b) => { const T = wc(t), o = []; for (let i = a; i < b; i++) { const f = foes[i % 8], s = 1000 + (i >> 3) * 7919, r = atk ? new HFH.PvP(D, T, f, RULES, s).run() : new HFH.PvP(D, f, T, RULES, s).run(), m = (r.score[0] - r.score[1]) * (atk ? 1 : -1); o.push([m > 0 ? 100 : 0, m]); } return o; };
  return { HFH, chars: Object.values(D.characters), team, builds: new Map(Object.entries(M.builds).map(([id, b]) => [+id, { id: +id, ...b }])), ready: new Set(), play, meta: { meta: M.date }, ids: membersOf(team).map(p => p.id), list: atk ? A : B, M };
}

if (require.main !== module) module.exports = { best };   // tools/reso/auto.cjs
else if (mode === 'cc' || mode === 'peak') {
  fs.mkdirSync(dir, { recursive: true });
  const cc = mode === 'cc', opp = cc ? OPPS[+who] : who, file = path.join(dir, `${mode}_${reg}_${opp}.jsonl`), { HFH, chars, team, builds, ready, play, meta } = best(mode, reg, opp), key = teamKey(team), done = new Set([...lines(file).filter(x => x.team === key).map(x => x.id), ...ready]);
  const byId = new Map(chars.map(c => [c.id, c])), all = released(chars), max = c => { const m = HFH.skillMaxOf(c), o = {}; for (const k of L.SK) if (c.skills[k]) o[k] = m[k]; return o; }, B = [], base = n => { if (B.length < n) B.push(...play(team, B.length, n)); return B; };
  for (const p of membersOf(team)) {
    if (done.has(p.id)) continue;
    const t0 = Date.now(), me = byId.get(p.id), taken = new Set(membersOf(team).filter(q => q.id !== p.id).map(q => person(byId.get(q.id).name))), libero = team.libero && team.libero.id === p.id;
    const pool = all.filter(c => c.id !== p.id && (c.pos === 'Li') === !!libero && !taken.has(person(c.name)) && (!cc || BUDGET.includes(c.rarity)));
    const gear = pool.flatMap(c => { const own = builds.get(c.id), k = { id: c.id, lv: 80, skill: max(c) }, l = own ? [{ ...clone(own), ...k }] : []; if (c.pos === me.pos || !own) l.push({ ...clone(p), ...k, own: false }); return l; });
    const low = id => BUDGET.includes(byId.get(id).rarity), rounds = cc ? [[8, 12], [48, 4], [300]] : [[8, 12], [64, 4], [320]], res = race(team, p.id, gear, play, base, cc ? [low] : [low, () => true], rounds);
    const show = l => l.map(x => [x.id, r1(cc ? 100 * x.d / x.b : x.d), r1(cc ? 100 * x.se / x.b : x.se), x.own ? 1 : 0]), full = mean(base(300).map(x => x[0]));
    const row = { id: p.id, team: key, ver: HFH.VERSION, ...meta, n: rounds[2][0], full: r1(cc ? full / 1e6 : full), cheap: show(res[0]), ...(cc ? {} : { any: show(res[1]) }), sec: 0 };
    row.sec = Math.round((Date.now() - t0) / 1000); fs.appendFileSync(file, JSON.stringify(row) + '\n'); console.log(path.basename(file), me.name, JSON.stringify(row.any || ''), JSON.stringify(row.cheap), row.sec + ' s');
  }
} else if (mode === 'sammeln' && fs.existsSync(reg)) {
  // key = das Team, mit dem gemessen wurde (tools/wissen/teamkey.cjs): Steht auf der Seite ein anderes, nimmt der Bau die alten Zahlen nicht mehr. idle = steht nie auf dem Feld (nur Bank)
  const d = { date: new Date().toISOString().slice(0, 10), ver: null, cc: { gl: {}, jp: {} }, peak: { gl: {}, jp: {} } }, ver = new Set();
  for (const m of ['cc', 'peak']) for (const r of ['gl', 'jp']) for (const o of m === 'cc' ? OPPS : ['a', 'd']) {
    const { team, ready, ids } = best(m, r, o), key = teamKey(team), l = lines(path.join(reg, `${m}_${r}_${o}.jsonl`)).filter(x => x.team === key), miss = ids.filter(id => !ready.has(id) && !l.some(x => x.id === id));
    if (miss.length) throw new Error(`${m} ${r} ${o}: ${miss.join(', ')} mit dem heutigen Bestteam (${key}) noch nicht gemessen`);
    l.forEach(x => ver.add(x.ver)); const court = new Set([...Object.values(team.slots).map(p => p.id), ...(team.subs || []).map(x => x.in), team.libero && team.liberoFor !== 'off' ? team.libero.id : 0]);
    d[m][r][o] = { key, ...(l.length ? { full: l[0].full, n: l[0].n } : {}), rows: l.map(x => ({ id: x.id, ...(court.has(x.id) ? {} : { idle: 1 }), ...(m === 'cc' ? {} : { any: x.any }), cheap: x.cheap })) };
  }
  if (ver.size !== 1) throw new Error('verschiedene Simulator-Fassungen: ' + [...ver].join(', '));
  d.ver = [...ver][0]; fs.writeFileSync(OUT, JSON.stringify(d) + '\n'); console.log(OUT, JSON.stringify(d).length + ' Zeichen');
} else { console.error('node tools/reso/ersatz.cjs <cc|peak|sammeln> … (siehe Kopf der Datei)'); process.exit(2); }
