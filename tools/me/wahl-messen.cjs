#!/usr/bin/env node
/* Messung für "Welche SP soll ich nehmen?" (#me/pick, 23.12.2026): Was bringt EINE Kopie einer SP-Karte, je nachdem wie groß das Konto ist?

   Warum eine eigene Messung: Tierliste und Resonanz-Seite messen volle Teams mit voll ausgebauten Karten. In einem kleinen Konto wirkt eine
   Karte auf R1 ganz anders (Beispiel CC: Hirugami (Winter Sports) bringt einem vollen Team über 60 %, einem Konto ohne SP rund 5 %).

   CC, je Beispiel-Konto (leer = keine SP, klein = 6 SP, mittel = 16 SP, gross = alle 27 SP auf R3):
     1. Team-Suche mit dem echten Simulator, je Gegner-Specialty: Start sind die gemessenen Bestteams (HFH.PTEAM) mit allen Taktik-Einstellungen,
        fehlende Karten werden ersetzt, dann Karte für Karte verbessert. Das Gleiche für jede Variante "Konto + diese SP mit einer Kopie"
        (oder "Konto ohne diese SP", wenn sie im Beispiel-Konto steckt).
     2. Alle gefundenen Teams kommen in einen Topf. Am Ende spielt JEDE Variante JEDES Team aus dem Topf (fehlende Karten ersetzt), das beste
        zählt. So vergleicht man Karten und nicht das Glück der Suche.
   CC, volles Team: die Karte steht auf R1 in ihrem eigenen Bestteam (Werte der Resonanz-Seite), verglichen mit dem besten Team ohne sie und mit
     dem besten Ersatz bis UR auf ihrem Platz ("ersatz").
   Peak: leer und klein bauen vom besten Global-Team ohne SP aus (SP mit einer Kopie auf dem besten Platz), Gegner sind die Teams der Zeitleiste
     mit 0 bis 8 SP. voll = bestes Global-Team mit der Karte gegen dasselbe Team mit dem besten Ersatz bis UR, Gegner die acht besten Teams.

   node tools/me/wahl-messen.cjs cc leer|klein|mittel|gross <ordner>     je rund 30 Minuten
   node tools/me/wahl-messen.cjs paar leer|klein|mittel <ordner>         je rund 11 Minuten: Kenma (Term-End) und Oikawa (School Festival), keiner, einer, beide
   node tools/me/wahl-messen.cjs hiru leer|klein|mittel|gross <ordner>   je rund 6 Minuten: Hirugami (Winter Sports), wenn Korai Hoshiumi (Winter Sports) schon auf R4 steht
   node tools/me/wahl-messen.cjs ersatz <teil> <teile> <ordner>          zusammen rund 20 Minuten
   node tools/me/wahl-messen.cjs peak leer|klein|voll [a|d] <ordner>     je Seite (a = Angriff, d = Abwehr) rund 10 bis 20 Minuten
   node tools/me/wahl-messen.cjs fertig <ordner>                         fasst alles in tools/me/wahl.json zusammen (danach tools/me/build.cjs) */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..'), clone = o => JSON.parse(JSON.stringify(o));
const win = (f, k) => { const w = {}; w.window = w; vm.runInNewContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), w); return w[k]; };
const D = win('me/data.js', 'HFHME'), nm = id => (D.cards[id] || [id])[0], r1 = v => Math.round(v * 10) / 10;
const POOL = (D.rel.gl.find(b => b[2] === 'SP-Auswahl') || [0, 0, 0, 0, D.cc.gl.map(x => x[0]).filter(id => D.cards[id][1] === 'SP')])[4];
const [, , modus, ...arg] = process.argv, ordner = arg[arg.length - 1];
const merke = (f, o) => fs.appendFileSync(path.join(ordner, f), JSON.stringify(o) + '\n');
const lies = f => { try { return fs.readFileSync(path.join(ordner, f), 'utf8').trim().split('\n').map(l => JSON.parse(l)); } catch (e) { return []; } };
const zufall = (s => () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff)(7);
const cpu = () => { const u = process.cpuUsage(); return (u.user + u.system) / 1000; };   // Rechenzeit statt Uhrzeit: gleiche Suchtiefe, auch wenn der Rechner beschäftigt ist
const mische = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(zufall() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ================================================================ Club Contest
// SP: id -> Skill-Summe (4 = eine Kopie). ur = Skill-Summe aller UR. SSR und darunter sind voll.
const KONTO = {
  leer: { ur: 4, sp: {} },
  klein: { ur: 10, sp: { 5701: 4, 5801: 4, 5302: 5, 5101: 4, 5001: 6, 5602: 4 } },
  mittel: { ur: 14, sp: { 5001: 6, 5003: 4, 5101: 5, 5102: 4, 5201: 4, 5202: 4, 5203: 5, 5301: 4, 5302: 6, 5401: 4, 5402: 4, 5501: 4, 5502: 4, 5601: 4, 5602: 5, 5701: 6 } },
  gross: { ur: 14, sp: Object.fromEntries(POOL.map(id => [id, 8])) }
};
// Karten, die in mindestens einem Beispiel-Konto oder im vollen Team etwas bringen (Vorprüfung aller 27 im Konto ohne SP); alle anderen: 0
const KERN = [5702, 5801, 5501, 5802, 5302, 5902, 5502, 5602, 5401, 5402, 5601, 5903];
function ccWelt() {
  const L = require('../reso/lib.cjs'), C = L.loadCC(), ch = C.D.charById, T4 = C.PTEAM.gl.T, OPPS = L.OPPS, RESO = win('reso/data.js', 'RESO');
  const gl = id => C.HFH.isGlobal ? !!C.HFH.isGlobal(id) : true, base = id => ch[id].name.replace(/\s*\(.*\)$/, ''), li = id => ch[id].pos === 'Li';   // gleiche Person = gleicher Name ohne Zusatz
  const ids = T => L.members(T).map(p => p.id), alle = Object.keys(ch).map(Number).filter(id => gl(id) && T4[id]);
  // Einstellungen einer Karte (Potentials, Skills …): aus ihrem eigenen Bestteam gegen diesen Gegner
  const merk = {}, cfg = (id, sp) => { const k = id + sp; if (merk[k] !== undefined) return merk[k]; let p = null; for (const s of [sp, ...OPPS]) { const t = T4[id] && T4[id][s] && L.ptTeam(C, 'gl', id, s); p = t && L.members(t).find(x => x.id === id); if (p) break; } return merk[k] = p || null; };
  // Skill-Stufen zu einer Summe: die gemessene Reihenfolge der Karte (Resonanz-Seite), sonst voll
  const skill = (id, sum) => { const m = L.skMax(C, ch[id]), x = RESO.cc.gl.find(q => q.id === id), lv = x && x.lv[Math.max(1, Math.min(x.lv.length, Math.floor((sum - 2) / 2))) - 1].sk.split('').map(Number), o = {}; L.SK.forEach((k, i) => { if (m[k]) o[k] = lv ? Math.min(m[k], lv[i] || 1) : m[k]; }); return o; };
  // Karte o durch n ersetzen: gleicher Platz, gleiche Aufgabe
  function tausch(T, o, n, sp) {
    const t = clone(T), p = clone(cfg(n, sp)); if (!p) return null; const r = x => x === o ? n : x;
    for (const s in t.slots) if (t.slots[s] && t.slots[s].id === o) t.slots[s] = p;
    t.bench = t.bench.map(x => x && x.id === o ? p : x); if (t.libero && t.libero.id === o) t.libero = p;
    t.subs = (t.subs || []).map(s => Object.assign({}, s, { out: r(s.out), in: r(s.in) })); t.opening = (t.opening || []).map(r); t.priority = (t.priority || []).map(r);
    t.attackRest = r(t.attackRest); t.blockLead = r(t.blockLead); if (t.coach && t.coach.target === o) t.coach.target = n; return t;
  }
  const REF = {}; for (const sp of OPPS) { const T = L.ptTeam(C, 'gl', 5701, sp); let s = 0; for (let i = 0; i < 60; i++) s += L.play(C, T, 'gl', sp, i).score; REF[sp] = s / 60; }
  return { L, C, ch, OPPS, alle, base, li, ids, cfg, skill, tausch, REF };
}
// Zwei Zusammenhänge, die die Kontogröße allein nicht zeigt (eigene, kleine Läufe):
// paar = Kenma (Term-End) und Oikawa (School Festival) sind beide Zuspieler. Wer schon einen hat, gewinnt durch den anderen viel weniger.
// hiru = Hirugami (Winter Sports) wirkt erst neben Korai Hoshiumi (Winter Sports) ab R4: Dann zählt Korais Block als Ultimate (Skill-Text R4),
//        und Hirugamis S1 verkürzt die Abklingzeit genau bei Mitspielern mit Block-Ultimate
const PAAR = [5801, 5501];
function ccKonto(name, art) {
  const W = ccWelt(), { L, C, ch, OPPS, base, li, ids } = W, K = KONTO[name], aus = art + '-' + name + '.jsonl', kurz = art !== 'cc';
  // Varianten: das Konto selbst, mit bzw. ohne jede Kern-Karte, und Korai Hoshiumi (Winter Sports) kurz vor und auf R4
  const V = [{ n: 'konto', sp: K.sp }];
  for (const x of KERN) { const sp = Object.assign({}, K.sp); if (name === 'gross') { delete sp[x]; V.push({ n: 'ohne', x, sp }); V.push({ n: 'mit', x, sp: Object.assign({}, sp, { [x]: 4 }) }); } else if (sp[x]) { delete sp[x]; V.push({ n: 'ohne', x, sp }); } else V.push({ n: 'mit', x, sp: Object.assign({}, sp, { [x]: 4 }) }); }
  if (name === 'leer') V.push({ n: 'mit', x: 5701, sp: { 5701: 4 } }); if (name === 'gross') V.splice(1, V.length, ...V.slice(1).filter(v => [5702, 5801, 5501, 5802, 5302].includes(v.x)));
  if (name !== 'leer') for (const s of [9, 10]) V.push({ n: 'korai' + s, sp: Object.assign({}, K.sp, { 5701: s }) });
  if (art === 'hiru') { const sp = Object.assign({}, K.sp, { 5701: 10 }); delete sp[5702]; V.splice(0, V.length, { n: 'hiru0', x: 0, sp }, { n: 'hiru1', x: 0, sp: Object.assign({}, sp, { 5702: 4 }) }); }
  if (art === 'paar') { const ohne = Object.assign({}, K.sp); PAAR.forEach(id => delete ohne[id]); V.splice(0, V.length, ...[[], [PAAR[0]], [PAAR[1]], PAAR].map((p, i) => ({ n: 'paar' + i, x: 0, sp: Object.assign({}, ohne, Object.fromEntries(p.map(id => [id, 4]))) }))); }
  for (const v of V) { v.sk = {}; for (const id of W.alle) if (ch[id].rarity === 'UR') v.sk[id] = K.ur; for (const id in v.sp) v.sk[+id] = v.sp[id]; v.karten = W.alle.filter(id => ch[id].rarity !== 'SP' || v.sp[id] != null); v.da = new Set(v.karten); v.w = {}; }
  const REIHE = [1231, 1705, 2704, 1105, 2701, 2606, 2605, 1704, 1101, 1507, 1203, 1707, 1301, 1601, 1201, 1604, 1108, 2301, 1506, 1139, 1110, 1135, 1610], LIB = [1513, 1333, 1104, 2715];
  for (const sp of OPPS) {
    const M = new Map(), wert = (T, n) => { const k = JSON.stringify([T.slots, T.libero, T.bench, T.subs, T.opening, T.attackRest, T.blockLead, T.priority, T.coach]); let e = M.get(k); if (!e) M.set(k, e = []); while (e.length < n) e.push(L.play(C, T, 'gl', sp, e.length).score / W.REF[sp] * 100); let s = 0; for (let i = 0; i < n; i++) s += e[i]; return s / n; };
    const setz = (T, v) => { for (const p of L.members(T)) if (v.sk[p.id] != null) p.skill = W.skill(p.id, v.sk[p.id]); return T; };
    // Team an ein Konto anpassen: fehlende Karten ersetzen. gut = den Ersatz mit dem Simulator aussuchen, sonst den ersten freien nehmen
    function passe(T, v, gut) {
      T = setz(clone(T), v);
      for (const id of [...new Set(ids(T))]) {
        if (v.da.has(id)) continue; const im = new Set(ids(T).filter(x => x !== id).map(base)), frei = (li(id) ? LIB : gut ? [...Object.keys(v.sp).map(Number), ...REIHE] : REIHE).filter(x => v.da.has(x) && !li(x) === !li(id) && !im.has(base(x)) && W.cfg(x, sp));
        const T2 = frei.map(x => W.tausch(T, id, x, sp)).filter(Boolean).map(t => setz(t, v));
        if (T2.length) { T = !gut ? T2[0] : T2.map(t => [t, wert(t, 3)]).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([t]) => [t, wert(t, 10)]).sort((a, b) => b[1] - a[1])[0][0]; continue; }
        if (Object.values(T.slots).some(p => p && p.id === id) || (T.libero && T.libero.id === id)) return null;
        T.bench = T.bench.filter(p => p && p.id !== id); T.subs = (T.subs || []).filter(s => s.in !== id && s.out !== id);
      }
      return T;
    }
    const beste = (l, stufen) => { let a = [...new Map(l.filter(Boolean).map(T => [JSON.stringify(T), T])).values()]; for (const [n, k] of stufen) a = a.map(T => [T, wert(T, n)]).sort((p, q) => q[1] - p[1]).slice(0, k).map(p => p[0]); return a; };
    // Bergsteigen: erste Verbesserung nehmen; kurz prüfen, dann bestätigen
    function steige(T, v, ms) {
      const t0 = cpu(); let again = true;
      while (again && cpu() - t0 < ms) {
        again = false; const m = [...new Set(ids(T))], b = new Map(m.map(x => [base(x), x])), z = [];
        for (const o of m) for (const c of v.karten) { const w = b.get(base(c)); if (c !== o && (w == null || w === o) && li(c) === li(o)) z.push([o, c]); }
        for (const c of m) if (v.da.has(c) && ['WS', 'OP', 'MB'].includes(ch[c].pos)) z.push([0, c]);   // anderer Hauptangreifer
        for (const [o, c] of mische(z)) {
          if (cpu() - t0 > ms) break; let t; if (o) t = W.tausch(T, o, c, sp); else { t = clone(T); t.opening = (t.opening || []).map(() => c); t.attackRest = c; } if (!t) continue; setz(t, v);
          if (wert(t, 3) < wert(T, 3) * 0.95 || wert(t, 10) < wert(T, 10) || wert(t, 26) <= wert(T, 26) * 1.01) continue; T = t; again = true; break;
        }
      }
      return T;
    }
    const VORL = [...new Map(W.alle.map(id => L.ptTeam(C, 'gl', id, sp)).filter(Boolean).map(T => [JSON.stringify(T), T])).values()], topf = [];
    // Runde 1: aus den gemessenen Bestteams. Runde 2: aus dem gemeinsamen Topf aller Varianten
    for (let runde = 1; runde <= 2; runde++) for (const v of V) {
      let S = beste([...(runde === 1 ? VORL : []), ...topf].map(T => passe(T, v, false)), [[2, 12], [8, 3]]);
      // die neue Karte auf jedem Platz des besten Teams probieren
      if (v.n === 'mit' && S[0]) { const T = S[0], im = ids(T); if (!im.includes(v.x)) S = beste([...S, ...[...new Set(im)].filter(o => li(o) === li(v.x) && !im.some(y => y !== o && base(y) === base(v.x))).map(o => W.tausch(T, o, v.x, sp)).filter(Boolean).map(t => setz(t, v))], [[4, 5], [12, 2]]); }
      // kurze Läufe haben wenige Varianten und damit einen kleinen Topf: dafür von drei verschiedenen Teams aus suchen
      for (const T of S.slice(0, kurz && runde === 1 ? 3 : 1)) topf.push(steige(T, v, runde === 1 ? (v.n === 'konto' ? 30000 : 10000) : 8000));
    }
    // Schluss: jede Variante spielt jedes Team aus dem Topf
    for (const v of V) { const [T] = beste(topf.map(T => passe(T, v, true)), [[6, 8], [24, 3], [100, 1]]); v.w[sp] = { v: wert(T, 100), T: ids(T) }; }
    console.log(name, sp, Math.round(cpu() / 1000) + ' s', V.map(v => (v.n === 'konto' ? '' : v.n + ' ' + (v.x ? nm(v.x) + ' ' : '')) + v.w[sp].v.toFixed(1)).join(' | '));
  }
  for (const v of V) merke(aus, { konto: name, n: v.n, x: v.x || 0, v: OPPS.reduce((s, sp) => s + v.w[sp].v, 0) / 4, je: Object.fromEntries(OPPS.map(sp => [sp, r1(v.w[sp].v)])), T: Object.fromEntries(OPPS.map(sp => [sp, v.w[sp].T])) });
}
// Volles Team: beste Karte bis UR auf dem Platz der SP in ihrem eigenen Bestteam, in % des Teams mit ihr
function ccErsatz(teil, teile) {
  const W = ccWelt(), { L, C, ch, OPPS, base, li, ids } = W, spiel = (T, sp, n) => { let s = 0; for (let i = 0; i < n; i++) s += L.play(C, T, 'gl', sp, i).score; return s / n; };
  const kand = W.alle.filter(id => ['UR', 'SSR', 'SR'].includes(ch[id].rarity));
  for (const c of POOL.filter((x, i) => i % teile === teil)) {
    const je = {};
    for (const sp of OPPS) {
      const T = L.ptTeam(C, 'gl', c, sp); if (!T || !ids(T).includes(c)) continue; const im = new Set(ids(T).filter(x => x !== c).map(base)), s0 = spiel(T, sp, 60);
      const libero = !!(T.libero && T.libero.id === c), r = kand.filter(x => !im.has(base(x)) && li(x) === libero).map(x => W.tausch(T, c, x, sp)).filter(Boolean).map(t => [t, spiel(t, sp, 5)]).sort((a, b) => b[1] - a[1]).slice(0, 5);
      je[sp] = Math.max(...r.map(([t]) => spiel(t, sp, 60) / s0 * 100));
    }
    const w = Object.values(je); merke('ersatz-' + teil + '.jsonl', { c, r: w.length ? r1(w.reduce((a, b) => a + b, 0) / w.length) : null, je }); console.log(nm(c), w.length ? r1(w.reduce((a, b) => a + b, 0) / w.length) + ' %' : 'kein Team');
  }
}

// ================================================================ Peak
function peak(name) {
  process.env.LIVE = '../../peak'; const { HFH, D: G, M, CHEER } = require('../peak/harness9.js')(), ch = {}; G.characters.forEach(c => ch[c.id] = c);
  const mem = t => [...Object.values(t.slots), t.libero, ...(t.bench || [])].filter(Boolean), base = id => ch[id].name.replace(/\s*\(.*\)$/, ''), gl = id => HFH.isGlobal ? !!HFH.isGlobal(id) : true, zelle = {};
  for (const r of M.res) zelle[r[0] + ':' + r[1]] = r[2];
  const jetzt = L => L.map((x, i) => i).filter(i => !L[i].hist), aA = jetzt(M.atk), aD = jetzt(M.def);
  const A = aA.filter(i => M.atk[i].global).map(i => ({ T: M.atk[i].team, v: aD.reduce((s, j) => s + (zelle[i + ':' + j] || 0), 0) })).sort((p, q) => q.v - p.v), B = aD.filter(j => M.def[j].global).map(j => ({ T: M.def[j].team, v: -aA.reduce((s, i) => s + (zelle[i + ':' + j] || 0), 0) })).sort((p, q) => q.v - p.v);
  const CFG = {}; for (const T of [...A, ...B].map(q => q.T).concat(M.atk.map(x => x.team), M.def.map(x => x.team))) for (const p of mem(T)) if (!CFG[p.id]) CFG[p.id] = p;
  const kand = Object.keys(CFG).map(Number).filter(id => gl(id) && ['UR', 'SSR', 'SR'].includes((ch[id] || {}).rarity)), wc = t => Object.assign({}, t, { cheer: CHEER });
  const kraft = T => { let s = 0; for (const p of [...Object.values(T.slots), T.libero].filter(Boolean)) s += HFH.rating(p, { collLv: 5 }).total; return s + HFH.bondRating(T).total + HFH.cheerRating(CHEER, T) + (HFH.coachRating(T.coach) || 0) + HFH.schoolRating(T).total; };
  function tausch(T, o, n) {
    const t = clone(T), p = clone(CFG[n]), r = x => x === o ? n : x; for (const s in t.slots) if (t.slots[s] && t.slots[s].id === o) t.slots[s] = p; t.bench = (t.bench || []).map(x => x && x.id === o ? p : x); if (t.libero && t.libero.id === o) t.libero = p;
    t.subs = (t.subs || []).map(s => Object.assign({}, s, { out: r(s.out), in: r(s.in) })); for (const k of ['opening', 'priority']) if (Array.isArray(t[k])) t[k] = t[k].map(r); for (const k of ['attackRest', 'blockLead', 'finisher']) if (t[k] != null) t[k] = r(t[k]); if (t.coach && t.coach.target === o) t.coach.target = n; return t;
  }
  // Siegquote gegen eine Liste von Teams; ab 15 % mehr Rating gewinnt das Spiel sofort (Regel im Spiel)
  function sieg(seite, t, geg, n, ab = 0) { const T = wc(t), rt = kraft(t); let w = 0, k = 0; for (const o of geg) { const O = wc(o), ro = kraft(o); k += n; if (seite === 'a' ? rt >= ro * 1.15 : ro >= rt * 1.15) { w += seite === 'a' ? n : 0; continue; } for (let i = ab; i < ab + n; i++) { const r = (seite === 'a' ? new HFH.PvP(G, T, O, M.rules, 1000 + i * 7919) : new HFH.PvP(G, O, T, M.rules, 1000 + i * 7919)).run(), d = r.score[0] - r.score[1]; w += seite === 'a' ? d > 0 : d < 0; } } return 100 * w / k; }
  const eins = T => { T = clone(T); for (const p of mem(T)) if ((ch[p.id] || {}).rarity === 'SP') { p.skill = Object.assign({}, p.skill); for (const k in p.skill) p.skill[k] = 1; } return T; };   // jede SP mit einer Kopie
  const aktiv = (t, id) => (t.libero && t.libero.id === id) || (Object.values(t.slots).some(p => p && p.id === id) && !(t.subs || []).some(s => s.out === id && +s.afterRally <= 2)) || ((t.bench || []).some(p => p && p.id === id) && (t.subs || []).some(s => s.in === id));
  const zeit = L => L.filter(x => /zeit_/.test(x.src) && x.global), leer = L => zeit(L).find(x => /zeit_k-1_/.test(x.src)).team;
  const seiten = { a: { geg: zeit(M.def).slice(0, 9).map(x => x.team), L: A, G: B, T: leer(M.atk) }, d: { geg: zeit(M.atk).slice(0, 9).map(x => x.team), L: B, G: A, T: leer(M.def) } };
  // In den Beispiel-Konten nur Karten mit Wirkung: Vorprüfung aller 27 im Konto ohne SP (ab 3 Punkten), dazu Hirugami (Winter Sports) aus dem vollen Team
  const KERNPK = [5801, 5302, 5502, 5802, 5402, 5701, 5601, 5901, 5004, 5301, 5203, 5501, 5001, 5401, 5602, 5503, 5005, 5702];
  const karten = POOL.filter(id => CFG[id] && (name === 'voll' || KERNPK.includes(id))), z = new Map(karten.map(c => [c, { konto: name, c }]));
  for (const s of ['a', 'd'].includes(arg[1]) ? [arg[1]] : ['a', 'd']) {
    const S = seiten[s];
    if (name === 'voll') {
      for (const c of karten) {
        const q = S.L.find(q => aktiv(q.T, c)); if (!q) continue; const T = q.T, geg = S.G.slice(0, 8).map(o => o.T), libero = !!(T.libero && T.libero.id === c), n = new Set(mem(T).filter(p => p.id !== c).map(p => base(p.id)));
        const l = kand.filter(x => !n.has(base(x)) && (ch[x].pos === 'Li') === libero).map(x => tausch(T, c, x)).map(t => [t, sieg(s, t, geg, 5)]).sort((p, q) => q[1] - p[1]).slice(0, 4).map(([t]) => sieg(s, t, geg, 40));
        z.get(c)[s] = { ohne: r1(Math.max(...l)), mit: r1(sieg(s, T, geg, 40)) }; console.log(name, s, nm(c), JSON.stringify(z.get(c)[s]));
      }
      continue;
    }
    // Konto aufbauen: vom besten Team ohne SP aus jede eigene SP (eine Kopie) auf jedem Platz probieren, Verbesserungen behalten.
    // Gesucht wird mit wenigen Spielen, die Zahl am Ende kommt aus 60 neuen Spielen je Gegner.
    const G0 = new Map(), such = T => { const k = JSON.stringify(T); if (!G0.has(k)) G0.set(k, sieg(s, T, S.geg, 20)); return G0.get(k); }, ende = T => sieg(s, T, S.geg, 60, 100);
    const plaetze = (T, c) => { const im = mem(T); return im.some(p => p.id === c) ? [] : im.filter(p => (ch[c].pos === 'Li') === !!(T.libero && T.libero.id === p.id) && !im.some(q => q.id !== p.id && base(q.id) === base(c))).map(p => eins(tausch(T, p.id, c))); };
    const dazu = (T, c) => { const l = plaetze(T, c).map(t => [t, sieg(s, t, S.geg, 3)]).sort((p, q) => q[1] - p[1]).slice(0, 2).map(([t]) => [t, such(t)]).sort((p, q) => q[1] - p[1])[0]; return l && l[1] > such(T) + 1 ? l[0] : T; };
    const bau = sp => sp.reduce(dazu, S.T), eigen = Object.keys(KONTO[name].sp).map(Number).filter(id => CFG[id]).sort((a, b) => b - a), T0 = bau(eigen), w0 = ende(T0);
    console.log(name, s, 'Konto', r1(w0), mem(T0).map(p => nm(p.id)).join(', '));
    for (const c of karten) {
      if (eigen.includes(c)) z.get(c)[s] = { mit: r1(w0), ohne: r1(mem(T0).some(p => p.id === c) ? ende(bau(eigen.filter(x => x !== c))) : w0) };
      else { const T = dazu(T0, c); z.get(c)[s] = { ohne: r1(w0), mit: r1(T === T0 ? w0 : ende(T)) }; }
      console.log(name, s, nm(c), JSON.stringify(z.get(c)[s]));
    }
  }
  for (const x of z.values()) if (x.a || x.d) merke('peak-' + name + '.jsonl', x);
}

// ================================================================ Zusammenfassen
function fertig() {
  const lage = k => Object.values(k.sp).reduce((s, t) => s + t - 3, 0), ALT = {}, neu = {}, KONT = ['leer', 'klein', 'mittel', 'gross'];
  for (const f of fs.readdirSync(ordner).filter(f => /^ersatz-/.test(f))) for (const x of lies(f)) ALT[x.c] = x.r;
  // volles Team: eine Kopie (R1) gegen das beste Team ohne die Karte
  const rows = D.cc.gl.filter(x => x[1] !== 'L'), top = Math.max(...rows.map(x => x[2])), alt = {}, voll = {};
  for (const c of POOL) { const z = D.cc.gl.find(x => x[0] === c), v = z ? z[2] : 0, ohne = Math.max(...rows.filter(r => ![...r[5], ...r[6], r[7]].includes(c)).map(r => r[2]), v * (ALT[c] || 0) / 100); if (ohne < top * 0.97) alt[c] = r1(ohne / v * 100); voll[c] = Math.max(0, (v * D.steps.cc.gl[c][0] / 100 / ohne - 1) * 100); }
  // Fehlt ein Lauf, wird die Lücke aus den Nachbarn geschätzt, auf der gleichen Skala wie auf der Seite (Log der Kopien)
  const KK = [...KONT.map(k => lage(KONTO[k])), 297], S = require('../../me/pick.js'), fuell = a => { const X = KK.map(S.lage), da = X.map((x, i) => i).filter(i => a[i] != null); return a.map((v, i) => v != null ? v : da.length ? S.zwischen(da.map(j => X[j]), da.map(j => a[j]), X[i]) : 0); };
  const haupt = k => lies('cc-' + k + '.jsonl'), von = (L, n, x) => (L.find(z => z.n === n && (x == null || z.x === x)) || {}).v, plus = (a, b) => a && b ? (a / b - 1) * 100 : null, rein = a => fuell(a).map(v => v < 2 ? 0 : r1(v));   // unter 2: Messrauschen
  for (const c of POOL) neu[c] = fuell([...KONT.map(k => { const L = haupt(k), K = von(L, 'konto'), mit = von(L, 'mit', c), ohne = von(L, 'ohne', c); return !L.length ? null : mit ? plus(mit, ohne || K) : ohne ? plus(K, ohne) : 0; }), voll[c]]);
  const korai = fuell([...KONT.map(k => plus(von(haupt(k), 'korai10'), von(haupt(k), 'korai9'))), null]).slice(0, KONT.length);
  // paar: andere Werte, wenn eine bestimmte zweite Karte schon da ist (mit, ab = ab dieser Resonanz-Stufe).
  // Zuspieler: vier Konten, 0 = keiner, 1 = Kenma, 2 = Oikawa, 3 = beide. Drei davon stehen im Hauptlauf, das vierte nur im kurzen Lauf. Der sucht
  // weniger gründlich und findet schwächere Teams; um wie viel, zeigen die drei gemeinsamen Konten.
  const paar = {}, vier = KONT.map(k => {
    const L = haupt(k), P = lies('paar-' + k + '.jsonl'), s0 = PAAR.reduce((s, c, i) => s + (KONTO[k].sp[c] ? 1 << i : 0), 0), V = [null, null, null, null]; if (k === 'gross' || !L.length || !P.length) return null;
    V[s0] = von(L, 'konto'); PAAR.forEach((c, i) => { V[s0 ^ (1 << i)] = von(L, 'mit', c) || von(L, 'ohne', c); });
    const da = [0, 1, 2, 3].filter(i => V[i]), f = da.reduce((s, i) => s + V[i] / von(P, 'paar' + i), 0) / da.length, fehlt = s0 ^ 3; V[fehlt] = von(P, 'paar' + fehlt) * f;
    for (const i of [1, 2]) V[i] = Math.max(V[i], V[0]); V[3] = Math.max(...V); return V;   // eine Karte mehr macht kein Konto schwächer
  });
  PAAR.forEach((c, i) => {
    const andere = PAAR[1 - i], je = KONT.map((k, n) => { const V = vier[n], L = haupt(k); return V ? { allein: plus(V[1 << i], V[0]), dazu: plus(V[3], V[1 << (1 - i)]) } : { allein: null, dazu: plus(von(L, 'mit', c), von(L, 'ohne', c)) }; });
    neu[c] = fuell([...je.map(x => x.allein), voll[c]]); paar[c] = { mit: andere, neu: rein([...je.map(x => x.dazu), voll[c]]) };
  });
  paar[5702] = { mit: 5701, ab: 4, neu: rein([...KONT.map(k => { const H = lies('hiru-' + k + '.jsonl'); return plus(von(H, 'hiru1'), von(H, 'hiru0')); }), voll[5702]]) };
  const PK = ['leer', 'klein', 'voll'], pneu = {}, palt = {};
  for (const c of POOL) {
    pneu[c] = PK.map(k => { const z = Object.assign({}, ...lies('peak-' + k + '.jsonl').filter(z => z.c === c)); return ['a', 'd'].map(s => { if (!z[s]) return 0; const dw = k === 'voll' ? ((D.steps.pk[c] || {})[s] || [0])[0] : 0; return Math.max(0, z[s].mit + dw - z[s].ohne); }).reduce((x, y) => x + y, 0) / 2; });
    const z = Object.assign({}, ...lies('peak-voll.jsonl').filter(z => z.c === c)); if (pneu[c][2] > 0) palt[c] = ['a', 'd'].map(s => z[s] ? r1(Math.max(0, z[s].mit - z[s].ohne)) : 0);
  }
  const rund = o => Object.fromEntries(Object.entries(o).map(([id, a]) => [id, a.map(v => v < 2 ? 0 : r1(v))]).filter(([, a]) => a.some(v => v)));   // unter 2: Messrauschen
  const E = { ver: D.steps.ver, date: new Date().toISOString().slice(0, 10), ids: POOL, cc: { k: KK, alt, neu: rund(neu), paar, korai: korai.map(r1) }, pk: { k: [0, lage(KONTO.klein), 297], alt: palt, neu: rund(pneu) } };
  fs.writeFileSync(path.join(ROOT, 'tools/me/wahl.json'), JSON.stringify(E, null, 1).replace(/\[\s+([^\]]*?)\s+\]/g, (m, a) => '[' + a.replace(/\s+/g, ' ') + ']') + '\n'); console.log(JSON.stringify(E));
}

if (['cc', 'paar', 'hiru'].includes(modus)) ccKonto(arg[0], modus); else if (modus === 'ersatz') ccErsatz(+arg[0], +arg[1]); else if (modus === 'peak') peak(arg[0]); else if (modus === 'fertig') fertig(); else console.log('Aufruf siehe oben in dieser Datei');
