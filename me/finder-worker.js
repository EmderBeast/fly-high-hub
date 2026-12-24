// Fly High Hub – Teamsuche: ein Rechen-Worker (24.12.2026). me/finder.js startet zwei bis vier davon, was gerechnet wird, bestimmt rennen() in
// me/finder-kern.js. Gespielt wird mit demselben Kern wie im CC-Simulator (sim/core/, eine Quelle für alle Stellen).
'use strict';
self.window = self;   // so erwartet es der Kern
let S = null;         // alles für die laufende Suche

// a = {reg, b, trick: Aufschlag-Trick erlaubt, karten: me/data.js cards, eigene: [ids], stand: {id: Skill-Summe oder ganzer Spieler}, klasse: {id: Klasse im Modell},
//      konto: {cheer, coll, bstar} aus dem CC-Simulator, karten: [ids], die für die Sammlungs-Bonds zählen, leute: {id: Spieler}, wie sie dort stehen}
async function start(a) {
  const hole = async p => { const r = await fetch('../sim/core/' + p); if (!r.ok) throw new Error(p + ': ' + r.status); return r.json(); };
  const [liste, daten] = await Promise.all([hole('manifest.json'), hole('data/hfh_data.json')]);
  importScripts(...liste.core.map(f => '../sim/core/src/' + f), 'finder-kern.js' + location.search, 'finder-modell.js' + location.search);
  const F = self.HFHFinder, M = self.HFHFinderModell, K = F.tabelle(a.karten, M.ids), O = F.plan(M.ids.length), W = F.gewichte(M, a.reg), B = F.bauer({ HFH: self.HFH, D: self.HFH.loadData(daten) }, M);
  const nr = ids => ids.map(id => K.ix.get(id)).filter(i => i != null), lv = new Uint8Array(M.ids.length); M.ids.forEach((id, i) => { lv[i] = a.klasse[id] == null ? 5 : a.klasse[id]; });
  const meine = new Set(a.konto.karten), stand = i => a.stand[M.ids[i]] || 14, 
    // Sammlungs-Bonds wie im Simulator (collWho): Wer im Team steht, zählt so, wie er dort spielt, alle anderen so, wie sie in „Mein Account“ stehen
    werte = t => { const im = new Map([...Object.values(t.slots), ...t.bench, t.libero].map(p => [p.id, p])); return B.kontoWerte(a.konto, id => im.get(id) || (meine.has(id) ? a.konto.leute[id] || { lv: 80 } : null)); };
  S = { a, F, M, K, O, W, B, lv, A: F.kader(K, nr(a.eigene), nr(M.bank), M.haupt[a.reg], a.trick), team: x => B.team(a.reg, x, stand, werte) };
  return { kern: liste.version };
}
// Was hub/teamtested.js („Im Spiel getestet?“) über dieses Team wissen muss, ohne die ganzen Spieldaten: die Karten mit Skill-Namen, Memorys, Bonds
function pruefstand(t) {
  const { DATA: D, START_ONLY_BONDS: nurStart } = self.HFH, vorn = [...Object.values(t.slots), t.libero], alle = [...vorn, ...t.bench], drin = new Set(alle.map(p => p.id)), start = new Set(vorn.map(p => p.id));
  const knapp = p => ({ id: p.id, skill: p.skill, memory: p.memory && { id: p.memory.id } });
  return {
    team: { slots: Object.fromEntries(Object.entries(t.slots).map(([k, p]) => [k, knapp(p)])), libero: knapp(t.libero), liberoFor: t.liberoFor, bench: t.bench.map(knapp), subs: t.subs },
    D: {
      characters: alle.map(p => { const c = D.charById[p.id]; return { id: c.id, name: c.name, pos: c.pos, rarity: c.rarity, skills: Object.fromEntries(Object.entries(c.skills).map(([k, s]) => [k, { name: s.name }])) }; }),
      memories: [...new Set(alle.map(p => p.memory && p.memory.id).filter(Boolean))].map(id => ({ id, name: D.memById[id].name })),
      // 1183 zählt schon mit zwei Partnern; Bonds, die nur in der Startaufstellung gelten, fehlen hier, wenn einer der Partner erst später kommt
      bonds: D.bonds.filter(b => b.id === 1183 || b.chars.every(id => (nurStart.includes(b.id) ? start : drin).has(id))).map(b => ({ id: b.id, name: b.name, chars: b.chars }))
    }
  };
}
const auf = {
  start,
  vorlagen: ({ n }) => { const { a, F, M, K, O, W, lv, A } = S; return F.vorlagen(K, O, W, M, a.reg, a.b, lv, A, n); },
  klettern: ({ m, seed, x }) => { const { a, F, K, O, W, lv, A } = S; return F.klettern(K, O, W, x || F.anfang(K, A, m, a.b, F.zufall(seed)), lv, A); },
  umfeld: ({ x, n }) => { const { F, K, O, W, lv, A } = S; return F.umfeld(K, O, W, x, lv, A, n); },
  spielen: ({ x, team, von, n }) => S.B.spielen(S.a.reg, team || S.team(x), S.a.b, von, n),
  // fertiges Team für den Simulator, dazu je Spieler Potential-Sets und Memory zum Lesen und was der Hauptangreifer allein ausmacht
  team({ x }) {
    const t = S.team(x), D = self.HFH.DATA, r = ['', 'I', 'II', 'III', 'IV', 'V'];
    const zeug = [...Object.values(t.slots), ...t.bench, t.libero].map(p => { const m = p.memory && D.memById[p.memory.id], q = p.pot; return { id: p.id, sets: q ? [q.set4, q.set2].filter(Boolean).join(' + ') : '', mem: m ? `${m.name} ${r[+p.memory.lv || 1]}` : '' }; });
    return { team: t, zeug, pruef: pruefstand(t), anteil: S.B.anteil(S.a.reg, t, S.a.b, 8) };
  }
};
onmessage = async e => {
  const { id, t, d } = e.data;
  try { postMessage({ id, o: await auf[t](d) }); } catch (f) { postMessage({ id, fehler: String(f && f.message || f) }); }
};
