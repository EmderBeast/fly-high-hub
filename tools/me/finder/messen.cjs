/* Schritt 5: Wie gut ist die Suche? Spielt Beispielkonten mit demselben Kern durch wie die Seite.
   node tools/me/finder/messen.cjs <region> [matches=5000] [konten=alles,3,8,21,34,47,55] [bosse=0123] [paket=me/finder-modell.js]
   „alles“ hat jede Karte voll ausgebaut, „alles-5303-5103“ alle bis auf diese beiden, die Zahlen sind Zufallskonten (labor.cjs konto()). WORKER=4 stellt die Zahl der Worker ein, AUS=<datei> schreibt die Teams mit, TRICK=1 erlaubt den Aufschlag-Trick. */
'use strict';
const fs = require('fs'), path = require('path'), { isMainThread, Worker, parentPort, workerData } = require('worker_threads');
const L = require('./labor.cjs'), { F } = L, Sp = require('../../../me/sparen.js');
const R0 = (reg, own) => { const O = new Set(own); for (const id in L.cards) if (L.cards[id][1] === 'N') O.add(+id); return Sp.strongest(L.daten, reg, id => O.has(id)).heute; };

if (!isMainThread) {
  const M = require(workerData), C = L.motor(), B = F.bauer({ HFH: C.HFH, D: C.D }, M); let S = null;
  const auf = {
    start: d => { const K = F.tabelle(L.cards, M.ids); S = { K, O: F.plan(M.ids.length), W: F.gewichte(M, d.reg), A: F.kader(K, d.own, d.bank, M.haupt[d.reg], d.trick), d }; return 1; },
    vorlagen: ({ n }) => F.vorlagen(S.K, S.O, S.W, M, S.d.reg, S.d.b, S.d.lv, S.A, n),
    klettern: ({ x, m, seed }) => F.klettern(S.K, S.O, S.W, x || F.anfang(S.K, S.A, m, S.d.b, F.zufall(seed)), S.d.lv, S.A),
    umfeld: ({ x, n }) => F.umfeld(S.K, S.O, S.W, x, S.d.lv, S.A, n),
    spielen: ({ x, von, n }) => B.spielen(S.d.reg, B.team(S.d.reg, x, i => F.STUFEN[S.d.lv[i]]), S.d.b, von, n)
  };
  parentPort.on('message', ({ id, t, d }) => parentPort.postMessage({ id, o: auf[t](d) }));
} else (async () => {
  const [reg = 'gl', matches = 5000, konten = 'alles,3,8,21,34,47,55', bosse = '0123', pfad = path.join(L.ROOT, 'me/finder-modell.js')] = process.argv.slice(2), datei = path.resolve(pfad), M = require(datei), K = F.tabelle(L.cards, M.ids), O = F.plan(M.ids.length), W = F.gewichte(M, reg);
  if (JSON.stringify(M.ids) !== JSON.stringify(L.ids)) console.log('Achtung: Dem Paket fehlen Karten:', L.ids.filter(i => !M.ids.includes(i)).join(', '));
  const ws = Array.from({ length: +process.env.WORKER || 4 }, () => new Worker(__filename, { workerData: datei })), frei = [...ws], reihe = [], offen = new Map(); let nr = 0;
  const weiter = () => { while (frei.length && reihe.length) frei.pop().postMessage(reihe.shift()); }; ws.forEach(k => k.on('message', m => { frei.push(k); offen.get(m.id)(m.o); offen.delete(m.id); weiter(); }));
  const gib = (t, d) => new Promise(ja => { offen.set(++nr, ja); reihe.push({ id: nr, t, d }); weiter(); }), allen = d => Promise.all(ws.map(k => new Promise(ja => { offen.set(++nr, ja); frei.splice(frei.indexOf(k), 1); k.postMessage({ id: nr, t: 'start', d }); })));
  const helfer = { vorlagen: n => gib('vorlagen', { n }), klettern: J => Promise.all(J.map(d => gib('klettern', d))), umfeld: (x, n) => gib('umfeld', { x, n }),
    spielen: J => Promise.all(J.map(j => { const p = []; for (let i = 0; i < j.n; i += 8) p.push(gib('spielen', { x: j.x, von: j.von + i, n: Math.min(8, j.n - i) })); return Promise.all(p).then(r => r.flat()); })) };
  const zeig = x => x.e.map((e, k) => (x.s[k] === e ? '' : L.name(x.s[k]) + '→' + x.r[k] + ' ' + (x.z[0] === k ? L.name(x.z[1]) + '→' + x.z[2] + ' ' : '')) + L.name(e) + (e === x.m ? ' [HAUPT]' : '')).join(' | ') + ' || Libero ' + L.name(x.li) + ' für ' + F.LF[x.lf] + (x.x.length ? ' || Bank ' + x.x.map(L.name).join(', ') : '') + (x.f ? ' || Punktmacher ' + x.f : '') + (x.a ? ' || Aufschlag-Trick' : '');
  const trick = process.env.TRICK === '1'; if (trick) console.log('mit Aufschlag-Trick');
  for (const wer of konten.split(',')) {
    let k = L.voll(reg); const weg = wer.split('-').slice(1).map(id => K.ix.get(+id)); if (weg.length) k.own = k.own.filter(i => !weg.includes(i)); else if (wer !== 'alles') { const r = F.zufall(+wer); for (let i = 0; i <= +wer % 7; i++) k = L.konto(r, reg); }
    const bank = L.bank(), zahl = {}; k.own.forEach(i => { zahl[K.rar[i]] = (zahl[K.rar[i]] || 0) + 1; }); console.log(`\n## ${reg} Konto ${wer}`, JSON.stringify(zahl));
    for (const c of bosse) {
      const b = +c, t0 = Date.now(); await allen({ reg, b, lv: k.lv, own: k.own, bank, trick });
      // Das Team, das die Seite ohne Suche zeigt (Liste der Bestteams mit Ersatz, me/sparen.js), spielt hier mit denselben Karten und derselben Ausrüstung
      const liste = ((R0(reg, k.own.map(i => M.ids[i])).cc.r || {}).boss || {})[F.BOSS[b][0]], lx = F.ausListe(K, bank, b, liste);
      const E = await F.rennen({ dazu: lx ? [lx] : [], K, O, W, lv: k.lv, A: F.kader(K, k.own, bank, M.haupt[reg], trick), b, helfer, matches: +matches, seed: +process.env.SEED || 7 });
      console.log(F.BOSS[b].padEnd(8), (E.punkte / 1e6).toFixed(1) + ' M ±' + (100 * E.genau).toFixed(1) + ' %', '|', E.gespielt, 'Matches,', E.teams, 'Teams,', Math.round((Date.now() - t0) / 1000) + ' s\n   ' + zeig(E.x));
      if (lx) { const w = (await helfer.spielen([{ x: lx, von: 900000, n: 400 }]))[0], v = w.reduce((p, q) => p + q, 0) / w.length; console.log('   Liste: ' + (v / 1e6).toFixed(1) + ' M' + (lx.a ? ' (mit Trick)' : '') + ', die Suche liegt ' + (100 * (E.punkte / v - 1)).toFixed(1) + ' % davor'); } else console.log('   Liste: ' + (liste ? 'nicht abbildbar' : 'kein Team'));
      if (process.env.AUS) fs.appendFileSync(process.env.AUS, JSON.stringify({ wer, reg, b, punkte: E.punkte, genau: E.genau, x: E.x, gespielt: E.gespielt }) + '\n');
    }
  }
  ws.forEach(k => k.terminate());
})();
