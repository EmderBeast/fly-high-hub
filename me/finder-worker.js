// Fly High Hub – Teamsuche: ein Rechen-Worker (24.12.2026). me/finder.js startet zwei bis vier davon, was gerechnet wird, bestimmt rennen() in
// me/finder-kern.js. Gespielt wird mit demselben Kern wie im CC-Simulator (sim/core/, eine Quelle für alle Stellen).
'use strict';
self.window = self;   // so erwartet es der Kern
let S = null;         // alles für die laufende Suche

// a = {reg, b, karten: me/data.js cards, eigene: [ids], stand: {id: Skill-Summe oder ganzer Spieler}, klasse: {id: Klasse im Modell},
//      konto: {cheer, coll, bstar} aus dem CC-Simulator, karten: [ids], die für die Sammlungs-Bonds zählen}
async function start(a) {
  const hole = async p => { const r = await fetch('../sim/core/' + p); if (!r.ok) throw new Error(p + ': ' + r.status); return r.json(); };
  const [liste, daten] = await Promise.all([hole('manifest.json'), hole('data/hfh_data.json')]);
  importScripts(...liste.core.map(f => '../sim/core/src/' + f), 'finder-kern.js' + location.search, 'finder-modell.js' + location.search);
  const F = self.HFHFinder, M = self.HFHFinderModell, K = F.tabelle(a.karten, M.ids), O = F.plan(M.ids.length), W = F.gewichte(M, a.reg), B = F.bauer({ HFH: self.HFH, D: self.HFH.loadData(daten) }, M);
  const nr = ids => ids.map(id => K.ix.get(id)).filter(i => i != null), lv = new Uint8Array(M.ids.length); M.ids.forEach((id, i) => { lv[i] = a.klasse[id] == null ? 5 : a.klasse[id]; });
  const meine = new Set(a.konto.karten), stand = i => a.stand[M.ids[i]] || 14, werte = B.kontoWerte(a.konto, id => { const s = meine.has(id) && a.stand[id]; return s && s.id ? s : s ? { lv: 80 } : null; });
  S = { a, F, M, K, O, W, B, lv, A: F.kader(K, nr(a.eigene), nr(M.bank), M.haupt[a.reg]), team: x => B.team(a.reg, x, stand, werte) };
  return { kern: liste.version };
}
const auf = {
  start,
  vorlagen: ({ n }) => { const { a, F, M, K, O, W, lv, A } = S; return F.vorlagen(K, O, W, M, a.reg, a.b, lv, A, n); },
  klettern: ({ m, seed, x }) => { const { a, F, K, O, W, lv, A } = S; return F.klettern(K, O, W, x || F.anfang(K, A, m, a.b, F.zufall(seed)), lv, A); },
  // die n besten Nachbarn laut Modell
  umfeld({ x, n }) {
    const { F, K, O, W, lv, A } = S, v = F.schaetze(K, O, W, x, lv), L = [];
    F.nachbarn(x, A, y => { const d = F.schaetze(K, O, W, y, lv) - v; if (L.length < n || d > L[L.length - 1].d) { L.push({ d, x: F.kopie(y) }); L.sort((p, q) => q.d - p.d); if (L.length > n) L.pop(); } });
    return L;
  },
  spielen: ({ x, team, von, n }) => S.B.spielen(S.a.reg, team || S.team(x), S.a.b, von, n),
  // fertiges Team für den Simulator, dazu je Spieler Potential-Sets und Memory zum Lesen
  team({ x }) {
    const t = S.team(x), D = self.HFH.DATA, r = ['', 'I', 'II', 'III', 'IV', 'V'];
    const zeug = [...Object.values(t.slots), ...t.bench, t.libero].map(p => { const m = p.memory && D.memById[p.memory.id], q = p.pot; return { id: p.id, sets: q ? [q.set4, q.set2].filter(Boolean).join(' + ') : '', mem: m ? `${m.name} ${r[+p.memory.lv || 1]}` : '' }; });
    return { team: t, zeug };
  }
};
onmessage = async e => {
  const { id, t, d } = e.data;
  try { postMessage({ id, o: await auf[t](d) }); } catch (f) { postMessage({ id, fehler: String(f && f.message || f) }); }
};
