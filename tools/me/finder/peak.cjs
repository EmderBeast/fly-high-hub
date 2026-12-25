/* Werkstatt der Teamsuche für Peak: dieselben Schritte wie für den Club Contest, mit SPIEL=peak davor (LIESMICH.md, „Peak“). Hier steht nur, was anders ist:
   der Rechenkern (PvP aus peak/index.html), die bekannten Teams (PEAK_META), Ausrüstung je Karte und die Gegner. */
'use strict';
const fs = require('fs'), path = require('path'), L = require('./labor.cjs'), { F, K, O, n, ids, cards } = L;

let sim = null;
function motor() {
  if (!sim) { process.env.LIVE = path.relative(path.join(L.ROOT, 'tools/peak'), path.join(L.ROOT, 'peak')); const h = require('../../peak/harness9.js')(true); sim = { HFH: h.HFH, D: h.D, regeln: h.M.rules, meta: h.M, cheer: h.CHEER }; heute(h); }
  return sim;
}
// Welche Meta-Teams in Global gehen, nach derselben Regel wie auf der Peak-Seite (peak/index.html, c.global): alle auf dem Feld und der Coach sind da. Wer nur auf der Bank
// steht und in Global fehlt, bleibt dort weg. Eine einzige Japan-Karte schaltete sonst das ganze Match auf Japans Werte (HFH.PVP.region)
function heute({ HFH, M }) {
  const da = id => !id || HFH.isGlobal(+id);
  for (const t of [...M.atk, ...M.def]) { const T = t.team; t.global = !HFH.GL_MISSING_COACH[(T.coach || {}).id] && [...Object.values(T.slots).map(p => p.id), T.libero.id, ...(T.subs || []).map(s => s.in)].every(da); t.gl = Object.assign({}, T, { bench: (T.bench || []).filter(p => da(p.id)) }); }
}
const von = (t, reg) => reg === 'gl' ? t.gl : t.team;
// Wen der Coach stärkt: Das ist im Modell der Hauptangreifer. Steht er nicht am Ende auf dem Feld, zählt die seltenste Karte, die angreift
function haupt(t) {
  const e = Object.values(t.slots).map(p => p.id); for (const s of t.subs || []) { const k = e.indexOf(s.out); if (k >= 0) e[k] = s.in; }
  const greift = id => K.pos[L.nr(id)] < 3, z = [t.attackRest, (t.coach || {}).target].find(id => e.includes(id) && greift(id)); if (z) return z;
  const wert = id => ['R', 'SR', 'SSR', 'UR', 'SP'].indexOf(cards[id][1]); return e.filter(greift).sort((a, b) => wert(b) - wert(a))[0];
}
// Die Teams der Peak-Meta als Team x, b = 0 Angriff, 1 Abwehr
function bekannte(reg) {
  const M = motor().meta, out = [], schon = new Set(); let weg = 0;
  [M.atk, M.def].forEach((T, b) => T.forEach((t, i) => {
    if (reg === 'gl' && !t.global) return; const x = L.alsX(Object.assign({}, von(t, reg), { attackRest: haupt(t.team), finisher: null, concedeFirst: false }), ''); if (!x) { weg++; return; }
    x.b = b; x.f = !b && !t.team.attackRest ? 1 : 0; const k = F.schluessel(x); if (!schon.has(k)) { schon.add(k); out.push({ x, id: i }); }
  }));
  return Object.assign(out, { weg });
}
// Gegner für Teams der Seite b: alle bekannten Teams der anderen Seite, einmal mit einer Kopie je SP und UR, einmal voll ausgebaut. Als Text, denn jedes Match braucht eine frische Kopie
const TYPISCH = { SP: 4, UR: 4, SSR: 8, SR: 14, R: 14 };
const stufen = (id, max, summe) => { const v = { S1: 1, S2: 1, S3: 1, S4: 1 }; let r = summe - 4; for (const k of ['S4', 'S1', 'S2', 'S3']) { const d = Math.max(0, Math.min(r, (max[k] || 1) - 1)); v[k] += d; r -= d; } return Object.fromEntries(Object.keys(max).map(k => [k, Math.min(max[k], v[k])])); };
function gegner(B, M, reg, b) {
  const { meta, HFH, D, cheer } = motor(), T = (b ? meta.atk : meta.def).filter(t => reg === 'jp' || t.global), knapp = p => p && Object.assign({}, p, { skill: stufen(p.id, HFH.skillMaxOf(D.charById[p.id]), TYPISCH[cards[p.id] && cards[p.id][1]] || 14) });
  const klein = t => Object.assign({}, t, { slots: Object.fromEntries(Object.entries(t.slots).map(([k, p]) => [k, knapp(p)])), libero: knapp(t.libero), bench: (t.bench || []).map(knapp) });
  return [klein, t => t].map(f => T.map(t => JSON.stringify(Object.assign(f(von(t, reg)), { cheer }))));
}

// Dieselben Gegner vom schwächsten zum stärksten, als Platz in gegner().flat()
function rang(reg, b) {
  const { meta } = motor(), T = (b ? meta.atk : meta.def).map((t, i) => [t, i]).filter(([t]) => reg === 'jp' || t.global), v = T.map(([, i]) => { const r = meta.res.filter(r => r[1 - b] === i); return r.reduce((a, r) => a + (b ? r[2] : 1 - r[2]), 0) / (r.length || 1); });
  return [...v, ...v.map(w => w + .5)].map((w, i) => [w, i]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
}

// Ausrüstung je Karte: die der gemessenen Peak-Teams (PEAK_META.builds), sonst Potential-Guide (PEAK_POT) und eigene Memory
const COACH = [4, 1, 3];   // die Coaches der gemessenen Peak-Teams
function arbeitspaket(dir) {
  const { meta, HFH, D, cheer } = motor(), g = {}; new Function('window', fs.readFileSync(path.join(L.ROOT, 'peak/peak-pot-data.js'), 'utf8'))(g);
  const pots = [], wo = new Map(), pot = p => { const k = JSON.stringify(p); if (!wo.has(k)) { wo.set(k, pots.length); pots.push(p); } return wo.get(k); };
  const eigene = id => { const c = D.charById[id], N = c.name.toUpperCase(), M = D.memories.filter(m => m.pos === c.pos && m.name.toUpperCase().includes(N)).sort((a, b) => b.id - a.id); return (M.find(m => m.name.toUpperCase().endsWith(': ' + N)) || M[0] || {}).id || 0; };
  const guide = id => { const p = g.PEAK_POT.chars[id]; if (!p) return { set4: 'Status EnH.', set2: 'Morale Surge', I: 'Power', II: 'Strength', IV: 'Receive', VI: 'Power', lvl: 12, rolls: { Strength: 30, AtkTech: 6, PowerPct: 6, PowerFlat: 6 } }; const rolls = {}; p.subs.slice(0, 4).forEach((q, i) => { rolls[q[0]] = i ? 6 : 30; }); return { set4: p.s4, set2: p.s2, I: p.I, II: p.II, IV: p.IV, VI: p.VI, lvl: 12, rolls }; };
  // Die Ausrüstung aus dem stärksten gemessenen Team, in dem die Karte bleibt
  const best = {}, wert = (b, i) => { const r = meta.res.filter(r => r[b] === i); return r.reduce((a, r) => a + (b ? 1 - r[2] : r[2]), 0) / (r.length || 1); };
  [meta.atk, meta.def].forEach((T, b) => T.forEach((t, i) => { const v = wert(b, i), raus = new Set((t.team.subs || []).map(q => q.out)); for (const p of [...Object.values(t.team.slots), t.team.libero, ...(t.team.bench || [])]) if (p && p.memory && !raus.has(p.id) && !((best[p.id] || {}).v >= v)) best[p.id] = { v, p }; }));
  const zeug = reg => ids.map(id => { const b = best[id] ? best[id].p : meta.builds[id], m = b && b.memory && L.memDa(reg, b.memory.id) ? b.memory.id : eigene(id); return [pot(b && b.pot || guide(id)), m]; }), aus = {}, haupt = {}, W = {}, f = path.join(dir, 'modell.f32');
  const w = fs.existsSync(f) ? new Float32Array(new Uint8Array(fs.readFileSync(f)).buffer) : new Float32Array(O.size);
  for (const reg of L.REGIONEN) { const z = zeug(reg); aus[reg] = z.map(q => ({ B: q })); haupt[reg] = {}; W[reg] = w; ids.forEach((id, i) => { if (K.pos[i] < 3) haupt[reg][id] = [0, 1, 2, 3].map(() => COACH.map(c => [z[i][0], z[i][1], c])); }); }
  return { M: { peak: 1, ids, bank: L.bank().map(i => ids[i]), pots, aus, haupt, pas: PAS, cheer }, W };
}
// Coach-Angebote, die in allen gemessenen Peak-Teams stehen
const PAS = { quick: [['', 'r9', [11, 5, 2]], ['', 'r10', [11, 13]], ['S', 'r3', [11, 11]], ['MB', 'r4', [11]], ['MB', 'r7', [11, 11]]], sonst: [['', 'r9', [11, 5, 2]], ['', 'r10', [11, 13]], ['S', 'r3', [11, 11]], ['S', 'r4', [11]], ['MB', 'r4', [11]]] };
// Für die Seite: je Region und Seite bis zu 20 Teams, gleichmäßig aus der Rangliste der gemessenen Teams. In Stufen teilt sie vorlagen.cjs ein, nachdem sie gegeneinander gespielt haben
function packGegner() {
  const { meta } = motor(), gpots = [], wo = new Map(), pot = p => { if (!p) return -1; const k = JSON.stringify(p); if (!wo.has(k)) { wo.set(k, gpots.length); gpots.push(p); } return wo.get(k); }, sp = p => [p.id, pot(p.pot), p.memory ? p.memory.id : 0, p.memory ? p.memory.lv : 0];
  const gleich = { setterSlot: 'auto', attackPolicy: 'smart', priority: [], opening: [], blockLead: null, bondStar: 5, collLv: 5, collLvs: {}, concedeFirst: false, concedeSpikes: 'rand', finisher: null, finishPoint: 1 };
  const pack = t => { const r = {}; for (const k in t) if (!['slots', 'libero', 'bench'].includes(k) && JSON.stringify(t[k]) !== JSON.stringify(gleich[k])) r[k] = t[k]; return { t: r, s: [1, 2, 3, 4, 5, 6].map(k => sp(t.slots[k])), l: sp(t.libero), b: (t.bench || []).map(sp) }; };
  const gegner = {}; for (const reg of L.REGIONEN) gegner[reg] = [meta.atk, meta.def].map((T, seite) => {
    const R = T.map((t, i) => { const r = meta.res.filter(r => r[seite] === i); return { t, v: r.reduce((a, r) => a + (seite ? 1 - r[2] : r[2]), 0) / (r.length || 1) }; }).filter(q => reg === 'jp' || q.t.global).sort((p, q) => p.v - q.v);
    return (R.length <= 20 ? R : Array.from({ length: 20 }, (_, i) => R[Math.round(i * (R.length - 1) / 19)])).map(q => pack(von(q.t, reg)));
  });
  return { gegner, gpots, gleich, regeln: meta.rules };
}
module.exports = { packGegner, rang, motor, bekannte, gegner, arbeitspaket, haupt, TYPISCH };
