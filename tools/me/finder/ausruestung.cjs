/* Schritt 1: Womit spielt jede Karte?
   node tools/me/finder/ausruestung.cjs <ordner> [gl,jp] [Karten-IDs, sonst alle Angreifer, „-“ = keinen]   -> <ordner>/ausruestung.json

   Für jede Aufgabe (startet und bleibt, startet und geht, kommt rein, nur Bank, Libero) zählt, was die Karte in den bekannten Bestteams (HFH.PTEAM) trägt. Der
   Hauptangreifer macht fast alle Punkte, bei ihm lohnt sich Messen: Für jeden Angreifer und jeden Boss spielen Potential-Sets, Memory und Coach
   gegeneinander, im Umfeld bekannter Bestteams und eines gewöhnlichen Kontos, alle Fassungen auf denselben Startwerten. Gemerkt werden die besten vier mit
   ihrem Abstand (d in log) zur ersten Fassung. Etwa 1.000 Matches je Angreifer und Boss, mit 4 Kernen rund 20 Minuten je Region. */
'use strict';
const fs = require('fs'), path = require('path'), { isMainThread, workerData, parentPort } = require('worker_threads');
const L = require('./labor.cjs'), { F, K, O, ids, nr, cards, klon, POT, MEM, memDa } = L;

if (!isMainThread) {
  const { M, reg, W } = workerData, C = L.motor(), B = F.bauer({ HFH: C.HFH, D: C.D }, M), bank = L.bank(), alt = L.bekannte(reg).map(b => b.x), alle = L.voll(reg);
  // Umfeld: bis zu zwei bekannte Teams mit diesem Hauptangreifer (sonst die besten gegen diesen Boss mit ihm an der Spitze) und das beste Team eines gewöhnlichen Kontos
  const umfeld = (m, b) => {
    const U = [], A = F.kader(K, alle.own, bank); A.M = new Set([m]);
    const rang = alt.filter(x => x.b === b).map(x => { const y = F.kopie(x), k = y.e.indexOf(y.m); if (y.m !== m) { if (y.s.includes(m) || y.e.includes(m) || y.z[1] === m) return null; if (y.s[k] !== y.e[k]) return null; y.s[k] = y.e[k] = y.m = m; } y.g = 0; return { x: y, v: F.schaetze(K, O, W, y, alle.lv) + (x.m === m ? 9 : 0) }; }).filter(Boolean).sort((p, q) => q.v - p.v);
    for (const q of rang.slice(0, 2)) U.push({ x: q.x, lv: alle.lv });
    for (let s = m * 3 + 1; U.length < 3; s++) { const k = L.konto(F.zufall(s), reg); if (!k.own.includes(m)) k.own.push(m); const a = F.kader(K, k.own, bank); a.M = new Set([m]); if (a.F.length < 12 || !a.L.length) continue; let best = null; for (let i = 0; i < 4; i++) { const c = F.klettern(K, O, W, F.anfang(K, a, m, b, F.zufall(m * 100 + i)), k.lv, a); if (!best || c.v > best.v) best = c; } U.push({ x: best.x, lv: k.lv }); }
    return U;
  };
  const trainer = (id, m) => { const pos = cards[ids[m]][2]; return { id, lv: 3, level: 15, basic: 210, rating: 0, pas: M.pas[id === 1 ? 'quick' : 'sonst'].map(q => ({ pos: q[0] || pos, t: q[1], v: q[2].slice() })), target: ids[m] }; };
  parentPort.on('message', ({ m, b, N }) => {
    const U = umfeld(m, b), pos = cards[ids[m]][2], seen = new Map(), teams = U.map(u => JSON.stringify(B.team(reg, u.x, i => F.STUFEN[u.lv[i]])));
    // Fassung v n-mal spielen, reihum in allen Umfeldern. Mittel von log(Punkte + 1 Mio.)
    const lauf = (v, bis) => {
      const k = v.pot + '|' + v.mem + '|' + v.coach; let c = seen.get(k); if (!c) seen.set(k, c = { v, s: 0, n: 0 });
      while (c.n < bis) {
        const t = JSON.parse(teams[c.n % U.length]), H = [...Object.values(t.slots), ...t.bench].find(p => p.id === ids[m]); H.pot = klon(POT[v.pot]); H.memory = v.mem ? { id: v.mem, lv: 5 } : null; t.coach = trainer(v.coach, m);
        c.s += Math.log(B.spielen(reg, t, b, 500 + Math.floor(c.n / U.length), 1)[0] + 1e6); c.n++;
      }
      return c.s / c.n;
    };
    const mems = MEM[pos].filter(i => memDa(reg, i)), erste = L.erste(m); let best = null, bv = -1e9;
    const probier = v => { const q = lauf(v, N); if (q > bv) { bv = q; best = v; } };
    probier(erste); for (const [p, c] of [['P1', 1], ['P1', 5], ['P1', 6], ['Q2', 1], ['Q2', 6], ['P1', 7], ['Q2', 7], ['P1', 2]]) probier({ pot: p, coach: c, mem: mems[0] });
    for (const e of mems) probier({ ...best, mem: e }); for (const p of Object.keys(POT).filter(p => p[0] === best.pot[0])) probier({ ...best, pot: p }); for (const c of [1, 2, 5, 6, 7]) probier({ ...best, coach: c }); for (const e of mems) probier({ ...best, mem: e });
    // Die besten sechs spielen dreimal so viel, erst dann wird sortiert
    const top = [...seen.values()].sort((p, q) => q.s / q.n - p.s / p.n).slice(0, 6); for (const c of top) lauf(c.v, N * 3); const v0 = lauf(erste, N * 3); top.sort((p, q) => q.s / q.n - p.s / p.n);
    parentPort.postMessage({ reg, id: ids[m], b, top: top.slice(0, 4).map(c => ({ ...c.v, d: +(c.s / c.n - v0).toFixed(3) })), punkte: Math.round(Math.exp(top[0].s / top[0].n) - 1e6), spiele: [...seen.values()].reduce((a, c) => a + c.n, 0) });
  });
} else (async () => {
  const [ziel, regs = 'gl,jp', nur = ''] = process.argv.slice(2), dir = L.ordner(ziel), datei = path.join(dir, 'ausruestung.json'), aus = L.lies(dir, 'ausruestung.json') || { haupt: {} };
  aus.rollen = rollen(L.motor(), L.R); fs.writeFileSync(datei, JSON.stringify(aus)); const { M, W: gewichte } = L.arbeitspaket(dir);
  for (const reg of regs.split(',')) {
    const W = gewichte[reg], wer = nur === '-' ? [] : nur ? nur.split(',').map(id => nr(+id)) : L.da(reg).filter(i => K.pos[i] < 3), jobs = [];
    for (let b = 0; b < 4; b++) wer.map(m => [m, W[O.m + m] + W[O.ml + m * 6 + 5] + W[O.mb + m * 4 + b]]).sort((p, q) => q[1] - p[1]).forEach(([m], r) => jobs.push({ m, b, r, N: r < 50 ? 24 : 12 }));
    const t0 = Date.now(); let k = 0, sp = 0;
    await L.verteile(__filename, { M, reg, W }, jobs.sort((p, q) => p.r - q.r), { fertig: o => {
      aus.haupt[`${reg}|${o.id}|${o.b}`] = o.top; sp += o.spiele; if (++k % 20 === 0 || k === jobs.length) { fs.writeFileSync(datei, JSON.stringify(aus)); console.log(`${reg} ${k}/${jobs.length}`, Math.round((Date.now() - t0) / 1000) + ' s', sp, 'Matches |', F.BOSS[o.b], L.name(nr(o.id)), JSON.stringify(o.top[0])); }
    } });
  }
  console.log('fertig', datei);
})();

// Aufgabe -> {pot, mem} je Karte und Region, gezählt in den bekannten Bestteams. B bleibt, S startet und geht, I kommt rein, X nur Bank, L Libero
function rollen(C, R) {
  const NAH = { B: 'SILX', S: 'BIXL', I: 'BSXL', X: 'IBSL', L: 'BSIX' }, G = { gl: {}, jp: {} }, top = o => Object.keys(o || {}).reduce((a, k) => a == null || (o[k].n || o[k]) > (o[a].n || o[a]) ? k : a, null);
  const rolle = (t, p) => p.id === t.attackRest ? 'M' : t.libero && p.id === t.libero.id ? 'L' : Object.values(t.slots).some(x => x && x.id === p.id) ? t.subs.some(s => s.out === p.id) ? 'S' : 'B' : t.subs.some(s => s.in === p.id) ? 'I' : 'X';
  const satz = p => p.pot ? JSON.stringify([p.pot.set4, p.pot.set2, p.pot.buff || null, p.pot.I, p.pot.II, p.pot.IV, p.pot.VI, p.pot.rolls]) : '0';
  for (const reg of L.REGIONEN) for (const id in C.PTEAM[reg].T) for (const sp of R.OPPS) {
    const t = R.ptTeam(C, reg, id, sp); if (!t) continue;
    for (const p of R.members(t)) {
      const r = rolle(t, p), q = G[reg][p.id] = G[reg][p.id] || { pot: {}, mem: {} }, a = q.pot[r] = q.pot[r] || {}, k = satz(p); (a[k] = a[k] || { n: 0, p: p.pot }).n++;
      const mm = p.memory && C.D.memById[p.memory.id]; if (mm && mm.pos === C.D.charById[p.id].pos) { const m = q.mem[r] = q.mem[r] || {}; m[p.memory.id] = (m[p.memory.id] || 0) + 1; }
    }
  }
  // Vorgabe je Position (und Aufgabe) für Karten, die in keinem Bestteam stehen: jede Karte zählt einmal, sonst gewinnt, wer am häufigsten in Teams steht
  const vorM = { gl: {}, jp: {} }, vorP = {}, pos = id => C.D.charById[id].pos;
  for (const reg of L.REGIONEN) for (const id in G[reg]) {
    for (const r in G[reg][id].mem) { const o = vorM[reg][pos(id) + r] = vorM[reg][pos(id) + r] || {}; for (const m in G[reg][id].mem[r]) if (memDa(reg, m)) o[m] = (o[m] || 0) + 1; }
    for (const r in G[reg][id].pot) { const t = G[reg][id].pot[r][top(G[reg][id].pot[r])]; if (!t.p) continue; const o = vorP[pos(id)] = vorP[pos(id)] || {}, k = satz({ pot: t.p }); (o[k] = o[k] || { n: 0, p: t.p }).n++; }
  }
  const out = {};
  for (const reg of L.REGIONEN) out[reg] = ids.map(id => {
    const o = {}, p = pos(id), quellen = [G[reg][id], G[reg === 'gl' ? 'jp' : 'gl'][id]].filter(Boolean), mem = m => { const e = Object.fromEntries(Object.entries(m || {}).filter(([k]) => memDa(reg, k))); return +top(e) || 0; };
    for (const r of 'BSIXL') {
      if ((r === 'L') !== (p === 'Li')) continue; let q = null, m = 0;
      for (const g of quellen) { for (const s of r + NAH[r]) if (!q && g.pot[s]) q = g.pot[s][top(g.pot[s])].p; if (!m) m = mem(g.mem[r]); }
      if (!q) q = vorP[p] ? vorP[p][top(vorP[p])].p : null;
      m = m || mem(vorM[reg][p + r]) || mem(vorM.jp[p + r]); for (const g of quellen) for (const s of NAH[r]) m = m || mem(g.mem[s]);
      o[r] = { pot: q, mem: m };
    }
    return o;
  });
  return out;
}
