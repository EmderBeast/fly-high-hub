#!/usr/bin/env node
/* Wer springt ein? (24.12.2026)
   Für die Bestteams, die neuer sind als die Tierliste (TL3_NEW in cc/index.html), misst dieses Werkzeug je Platz, wie viele Punkte fehlen, wenn dort eine andere
   Karte steht. BEST_WHY auf der CC-Seite kennt je Platz nur den besten anderen, und das ist oft eine SP-Karte, die auch nicht jeder hat. „Für dich“ rechnet
   mit der ersten Karte der Liste, die im Konto ist (me/sparen.js, neuRow).

   node tools/me/ersatz.cjs [reiter=alle] [matches=300]     WORKER=4 stellt die Zahl der Worker ein. Mit 4 Kernen rund 20 Minuten für vier Teams
   schreibt tools/me/ersatz.json, danach node tools/me/build.cjs. Passt ein Eintrag nicht mehr zum Team der CC-Seite, zählt build.cjs ihn nicht mit

   Je Platz spielen alle Karten der Region vor (dieselben Startwerte wie das volle Team), die besten jeder Seltenheit spielen es aus. Es bleiben die zwei besten
   SP oder UR, zwei SSR, zwei SR und drei R (die zählen auf der Seite als vorhanden). Kein Spieler steht dabei zweimal im Team, auch nicht in zwei Fassungen.
   Ausrüstung: aus dem eigenen gemessenen Team der Karte gegen diesen Boss, sonst Potentials nach Guide und die Memory der fehlenden Karte, wenn sie zur
   Position passt. Genauso setzt der CC-Simulator den Ersatz ein (cc/scantake.js, einsetzen).

   Fehlen mehrere Karten, nimmt „Für dich“ die Verluste mal. Nachgespielt am 24.12.2026 (fünf Konten, je Boss 60 Matches): fünf fehlen 65,0 % erwartet und 64,3 %
   gespielt, die Hälfte der SP fehlt 33,0 und 31,7, alle SP bis auf drei 35,8 und 30,7, alle bis auf eine 11,3 und 6,4. Je mehr fehlt, desto eher ist die Zahl zu
   hoch. Darum zählt das Team unter 50 % nur, wenn auch ein ganzes Team aus den Listen geht. */
'use strict';
const fs = require('fs'), path = require('path'), { isMainThread, Worker, parentPort, workerData } = require('worker_threads');
const R = require('../reso/lib.cjs'), L = require('./lib.cjs'), ZIEL = path.join(__dirname, 'ersatz.json'), NR = [1, 2, 3, 4, 5, 6], OPP = { r: 'receive', p: 'power', q: 'quick', b: 'block' };
const html = fs.readFileSync(path.join(R.ROOT, 'cc/index.html'), 'utf8'), json = k => { const i = html.indexOf(k) + k.length; return JSON.parse(html.slice(i, html.indexOf('\n', i)).replace(/;\s*$/, '')); };
const team = k => json('const BEST_' + k.toUpperCase() + ' = '), leute = T => [...NR.map(p => T.slots[p]), T.libero, ...(T.bench || [])].filter(Boolean);
// Woran man sieht, ob eine Messung noch zum Team gehört
const kennung = B => [B.s, B.li, B.bench, B.subs.map(u => [u.r, u.out, u.in])].flat(3).join('.');

if (!isMainThread) {
  const C = R.loadCC(), { HFH, D } = C, ch = id => D.charById[id], figur = id => ch(id).name.replace(/\s*\(.*\)\s*$/, '').trim();
  // Potentials nach Guide: dieselben Funktionen wie auf der Seite
  const a = html.indexOf("const POT_ROMAN = "), z = html.indexOf('// what a guide build has'), g = html.indexOf('HFH.POT_GUIDE = ') + 16;
  HFH.POT_GUIDE = new Function('return ' + html.slice(g, html.indexOf('\n', g)).replace(/;?\s*\}\)\(.*$/, ''))();
  const guide = new Function('HFH', 'clone', 'fmt', 'LOC', 'pgN', html.slice(a, z) + '; return guidePresets;')(HFH, R.clone, String, () => 'en', String);
  const karte = (reg, id, sp, statt) => { const Q = R.ptTeam(C, reg, id, sp), p = Q && leute(Q).find(x => x.id === id); if (p) return p;
    const m = statt.memory && D.memById[statt.memory.id].pos === ch(id).pos ? R.clone(statt.memory) : null; return { id, lv: 80, skill: R.skMax(C, ch(id)), memory: m, pot: R.clone(guide(id)[0].pot) }; };
  // T mit einer anderen Karte auf dem Platz von weg (0 = der Platz auf der Bank bleibt leer)
  const mit = (T, reg, sp, weg, neu) => {
    const t = R.clone(T), alt = leute(t).find(p => p.id === weg), p = neu ? karte(reg, neu, sp, alt) : null, da = x => x && x.id === weg ? p : x;
    for (const k of NR) t.slots[k] = da(t.slots[k]); t.libero = da(t.libero); t.bench = (t.bench || []).map(da);
    for (const u of t.subs || []) { if (u.out === weg) u.out = neu; if (u.in === weg) u.in = neu; }
    if (t.blockLead === weg) t.blockLead = neu && ch(neu).pos === 'MB' ? neu : null; if (t.finisher === weg) { delete t.finisher; delete t.finishPoint; } return t;
  };
  const basis = {};   // Punkte des vollen Teams je Startwert
  parentPort.on('message', ({ k, reg, weg, n }) => {
    const T = team(k), sp = OPP[k.slice(-1)], B = basis[k] || (basis[k] = []), punkte = (t, i) => R.play(C, t, reg, sp, i).score, li = weg === T.libero.id, drin = new Set(leute(T).filter(p => p.id !== weg).map(p => figur(p.id))), nurBank = !li && !NR.some(p => T.slots[p].id === weg) && !(T.subs || []).some(u => u.in === weg);
    const K = D.characters.filter(c => c.id !== weg && c.rarity !== 'N' && (reg === 'jp' || HFH.isGlobal(c.id)) && (c.pos === 'Li') === li && !drin.has(figur(c.id))).map(c => ({ id: c.id, r: { SP: 0, UR: 0, SSR: 1, SR: 2, R: 3 }[c.rarity], v: [] })); if (nurBank) K.push({ id: 0, r: 4, v: [] });
    const bis = (L, m) => { while (B.length < m) B.push(punkte(T, B.length)); for (const c of L) { const t = mit(T, reg, sp, weg, c.id); while (c.v.length < m) c.v.push(punkte(t, c.v.length)); } }, summe = (a, m) => { let s = 0; for (let i = 0; i < m; i++) s += a[i]; return s; };
    const rang = L => L.sort((x, y) => summe(y.v, y.v.length) / summe(B, y.v.length) - summe(x.v, x.v.length) / summe(B, x.v.length)), beste = (L, zahl) => zahl.flatMap((m, r) => rang(L.filter(c => c.r === r)).slice(0, m));
    bis(K, 10); const zwei = beste(K, [8, 6, 6, 7, 1]); bis(zwei, 40); const drei = beste(zwei, [2, 2, 2, 3, 1]); bis(drei, n);
    parentPort.postMessage({ k, weg, liste: rang(drei).map(c => [c.id, Math.round(1000 * (1 - summe(c.v, n) / summe(B, n))) / 10]), gespielt: K.reduce((a, c) => a + c.v.length, 0) });
  });
} else {
  module.exports = { kennung, ZIEL };
  if (require.main === module) (async () => {
    const C = L.cc(html), wahl = (process.argv[2] || 'alle').split(','), n = +process.argv[3] || 300, aus = fs.existsSync(ZIEL) ? JSON.parse(fs.readFileSync(ZIEL, 'utf8')) : {}, reihe = [];
    for (const reg of Object.keys(C.tl3.neu)) for (const k of Object.keys(C.tl3.neu[reg].v || {})) if (wahl[0] === 'alle' || wahl.includes(k)) {
      const B = C.best[k], T = team(k), haupt = T.attackRest || (T.opening || [])[0]; aus[k] = { team: kennung(B), ver: C.version, n, ohne: {} };
      for (const weg of new Set(B.s.concat(B.li, B.bench).filter(Boolean))) if (weg !== haupt) reihe.push({ k, reg, weg, n });
    }
    const t0 = Date.now(), alle = reihe.length, name = id => { const c = C.chars.find(x => x.id === id); return c ? c.name + ' ' + c.rarity : 'niemand'; }; let fertig = 0;
    await Promise.all(Array.from({ length: Math.min(alle, +process.env.WORKER || 4) }, () => new Promise((ja, nein) => {
      const w = new Worker(__filename), weiter = () => { const a = reihe.shift(); if (a) w.postMessage(a); else { w.terminate(); ja(); } }; w.on('error', nein);
      w.on('message', o => { aus[o.k].ohne[o.weg] = o.liste; fs.writeFileSync(ZIEL, JSON.stringify(aus).replace(/("b_\w+":)/g, '\n$1') + '\n'); console.log(`${++fertig}/${alle} ${Math.round((Date.now() - t0) / 1000)} s  ${o.k} ohne ${name(o.weg)}: ${o.liste.map(([id, v]) => name(id) + ' -' + v + '%').join(' | ')}  (${o.gespielt} Matches)`); weiter(); }); weiter();
    })));
  })().catch(e => { console.error(e); process.exit(1); });
}
