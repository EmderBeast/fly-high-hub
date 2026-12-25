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
  importScripts(...liste.core.map(f => '../sim/core/src/' + f), 'finder-kern.js' + location.search, (a.peak ? 'finder-peak-modell.js' : 'finder-modell.js') + location.search);
  // Peak spielt dieselbe Match-Klasse wie die Peak-Seite: Sie steht nur dort, in einem eigenen Skript-Block
  if (a.peak) { const r = await fetch('../peak/index.html'), s = r.ok ? await r.text() : '', i = s.indexOf('/* HFH Peak Challenge – PvP match'); if (i < 0) throw new Error('peak/index.html: ' + r.status); (0, eval)(s.slice(i, s.indexOf('</script>', i))); }
  const F = self.HFHFinder, M = a.peak ? self.HFHFinderPeak : self.HFHFinderModell, K = F.tabelle(a.karten, M.ids, a.peak), O = F.plan(M.ids.length), W = F.gewichte(M, a.reg), B = F.bauer({ HFH: self.HFH, D: self.HFH.loadData(daten), regeln: M.regeln }, M);
  const nr = ids => ids.map(id => K.ix.get(id)).filter(i => i != null), lv = new Uint8Array(M.ids.length); M.ids.forEach((id, i) => { lv[i] = a.klasse[id] == null ? 5 : a.klasse[id]; });
  const meine = new Set(a.konto.karten), stand = i => a.stand[M.ids[i]] || 14, 
    // Sammlungs-Bonds wie im Simulator (collWho): Wer im Team steht, zählt so, wie er dort spielt, alle anderen so, wie sie in „Mein Account“ stehen
    // Peak rechnet wie die Peak-Seite: volle Cheers und Sammlungs-Bonds für beide Seiten (steht so schon im Team)
    werte = a.peak ? null : t => { const im = new Map([...Object.values(t.slots), ...t.bench, t.libero].map(p => [p.id, p])); return B.kontoWerte(a.konto, id => im.get(id) || (meine.has(id) ? a.konto.leute[id] || { lv: 80 } : null)); };
  S = { a, F, M, K, O, W, B, lv, eigene: nr(a.eigene), bank: nr(M.bank), A: F.kader(K, nr(a.eigene), nr(M.bank), M.haupt[a.reg], a.trick), team: (x, c) => B.team(a.reg, x, c == null ? stand : i => i === c ? 4 : stand(i), werte), dazu: new Map() };
  if (a.peak) { S.stufen = B.gegner(a.reg, a.b, a.gegen); S.gegen = S.stufen[1]; }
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
// Der Kader mit einer Karte mehr (Platz c), die mit einer Kopie dazukommt (Skills 1/1/1/1)
const mit = c => { if (c == null) return S; if (!S.dazu.has(c)) { const lv = Uint8Array.from(S.lv); lv[c] = 0; S.dazu.set(c, { lv, A: S.F.kader(S.K, [...S.eigene, c], S.bank, S.M.haupt[S.a.reg], S.a.trick) }); } return S.dazu.get(c); };
// Womit das Team kontert, mit den Tags der gesuchten Region (Kageyama Jazz hat in Global kein Power)
const tags = t => { const { HFH } = self, cc = Object.assign(HFH.defaultCC(), { oppSpecialty: 'none', region: S.a.reg }); return HFH.lineupSpec(HFH.regionData(HFH.DATA, t, cc), t, cc); };
const auf = {
  start,
  vorlagen: ({ n, c }) => { const { a, F, M, K, O, W } = S, { lv, A } = mit(c); return F.vorlagen(K, O, W, M, a.reg, a.b, lv, A, n); },
  klettern: ({ m, seed, x, c }) => { const { a, F, K, O, W } = S, { lv, A } = mit(c); return F.klettern(K, O, W, x || F.anfang(K, A, m, a.b, F.zufall(seed)), lv, A); },
  umfeld: ({ x, n, c, nur }) => { const { F, K, O, W } = S, { lv, A } = mit(c), L = F.umfeld(K, O, W, x, lv, A, nur ? 4 * n : n); return nur ? L.filter(q => F.hat(q.x, c)).slice(0, n) : L; },
  neu: ({ c, x }) => { const { a, F, M, K, O, W } = S, { lv, A } = mit(c); return F.neueKarte(K, O, W, M, a.reg, a.b, lv, A, x, c); },
  // Peak: Gegner in vier Stufen, von einfach bis sehr stark. x: Welche passt zu diesem Team (passt() im Kern)? nimm: gegen diese und die nächstleichtere wird gesucht
  stufe({ x, nimm }) {
    if (nimm != null) { S.gegen = S.F.mische(S.stufen[nimm], S.stufen[nimm ? nimm - 1 : 1]); return nimm; }
    const t = S.team(x || (auf.vorlagen({ n: 1 })[0] || auf.klettern({ m: [...S.A.M][0], seed: 1 })).x), d = S.stufen.map(G => S.B.spiele(S.a.reg, t, S.a.b, 0, 30, G).reduce((p, q) => p + q, 0) / 30); return S.F.passt(d);
  },
  quote: ({ x, stufe, n }) => S.B.spiele(S.a.reg, S.team(x), S.a.b, 900000, n, S.stufen[stufe]).filter(v => v > 0).length / n,
  spielen: ({ x, team, von, n, c }) => S.a.peak ? S.B.spiele(S.a.reg, S.team(x, c), S.a.b, von, n, S.gegen) : S.B.spielen(S.a.reg, team || S.team(x, c), S.a.b, von, n),
  // fertiges Team für den Simulator, dazu je Spieler Potential-Sets und Memory zum Lesen und was der Hauptangreifer allein ausmacht
  team({ x }) {
    const t = S.team(x), D = self.HFH.DATA, r = ['', 'I', 'II', 'III', 'IV', 'V'];
    const zeug = [...Object.values(t.slots), ...t.bench, t.libero].map(p => { const m = p.memory && D.memById[p.memory.id], q = p.pot; return { id: p.id, sets: q ? [q.set4, q.set2].filter(Boolean).join(' + ') : '', mem: m ? `${m.name} ${r[+p.memory.lv || 1]}` : '' }; });
    return { team: t, zeug, pruef: pruefstand(t), anteil: S.a.peak ? 0 : S.B.anteil(S.a.reg, t, S.a.b, 8),
      coach: (D.coaches.find(c => c.id === t.coach.id) || {}).name || '', spec: S.a.peak ? tags(t).best || '' : '' };
  }
};
onmessage = async e => {
  const { id, t, d } = e.data;
  try { postMessage({ id, o: await auf[t](d) }); } catch (f) { postMessage({ id, fehler: String(f && f.message || f) }); }
};
