/* Schritt 5: Wie gut ist die Suche? Spielt Beispielkonten mit demselben Kern durch wie die Seite.
   node tools/me/finder/messen.cjs <region> [matches=5000] [konten=alles,3,8,21,34,47,55] [bosse=0123] [paket=me/finder-modell.js]
   „alles“ hat jede Karte voll ausgebaut, „alles-5303-5103“ alle bis auf diese beiden, die Zahlen sind Zufallskonten (labor.cjs konto()). WORKER=4 stellt die Zahl der Worker ein, AUS=<datei> schreibt die Teams mit, TRICK=1 erlaubt den Aufschlag-Trick.
   SPIEL=peak misst Angriff (0) und Abwehr (1) in Peak: gegen Teams, die etwa so stark sind wie das aus der Liste, danach gegen alle vier Stufen.
   NEU=1 fragt danach, welche neue SP oder UR am meisten bringt (neukarten() im Kern). NEU=wahr sucht zum Vergleich mit jeder dieser Karten ein ganzes Team (fünf Minuten je Zeile). */
'use strict';
const fs = require('fs'), path = require('path'), { isMainThread, Worker, parentPort, workerData } = require('worker_threads');
const L = require('./labor.cjs'), { F, PEAK } = L, Sp = require('../../../me/sparen.js');
const R0 = (reg, own) => { const O = new Set(own); for (const id in L.cards) if (L.cards[id][1] === 'N') O.add(+id); return Sp.strongest(L.daten, reg, id => O.has(id)).heute; };

if (!isMainThread) {
  const M = require(workerData), C = L.motor(), B = F.bauer({ HFH: C.HFH, D: C.D, regeln: C.regeln }, M); let S = null; const bau = (x, c) => B.team(S.d.reg, x, i => F.STUFEN[i === c ? 0 : S.d.lv[i]]);
  const mit = c => { if (c == null) return { lv: S.d.lv, A: S.A }; const lv = Uint8Array.from(S.d.lv); lv[c] = 0; return { lv, A: F.kader(S.K, [...S.d.own, c], S.d.bank, M.haupt[S.d.reg], S.d.trick) }; };
  const auf = {
    start: d => { const K = F.tabelle(L.cards, M.ids, PEAK); S = { K, O: F.plan(M.ids.length), W: F.gewichte(M, d.reg), A: F.kader(K, d.own, d.bank, M.haupt[d.reg], d.trick), d }; if (PEAK) S.stufen = B.gegner(d.reg, d.b, d.gegen); return 1; },
    // wie im Worker der Seite
    stufe: ({ x, nimm }) => { if (nimm != null) { S.gegen = F.mische(S.stufen[nimm], S.stufen[nimm ? nimm - 1 : 1]); return nimm; } const t = bau(x || (auf.vorlagen({ n: 1 })[0] || auf.klettern({ m: [...S.A.M][0], seed: 1 })).x), v = S.stufen.map(G => B.spiele(S.d.reg, t, S.d.b, 0, 30, G).reduce((p, q) => p + q, 0) / 30); return F.passt(v); },
    quote: ({ x, stufe, von = 900000, n }) => B.spiele(S.d.reg, bau(x), S.d.b, von, n, S.stufen[stufe]).filter(v => v > 0).length / n,
    vorlagen: ({ n, c }) => { const { lv, A } = mit(c); return F.vorlagen(S.K, S.O, S.W, M, S.d.reg, S.d.b, lv, A, n); },
    klettern: ({ x, m, seed, c }) => { const { lv, A } = mit(c); return F.klettern(S.K, S.O, S.W, x || F.anfang(S.K, A, m, S.d.b, F.zufall(seed)), lv, A); },
    umfeld: ({ x, n, c, nur }) => { const { lv, A } = mit(c), N = F.umfeld(S.K, S.O, S.W, x, lv, A, nur ? 4 * n : n); return nur ? N.filter(q => F.hat(q.x, c)).slice(0, n) : N; },
    neu: ({ c, x }) => { const { lv, A } = mit(c); return F.neueKarte(S.K, S.O, S.W, M, S.d.reg, S.d.b, lv, A, x, c); },
    spielen: ({ x, von, n, c }) => PEAK ? B.spiele(S.d.reg, bau(x, c), S.d.b, von, n, S.gegen) : B.spielen(S.d.reg, bau(x, c), S.d.b, von, n)
  };
  parentPort.on('message', ({ id, t, d }) => parentPort.postMessage({ id, o: auf[t](d) }));
} else (async () => {
  const [reg = 'gl', matches = 5000, konten = 'alles,3,8,21,34,47,55', bosse = PEAK ? '01' : '0123', pfad = path.join(L.ROOT, L.DATEI)] = process.argv.slice(2), datei = path.resolve(pfad), M = require(datei), K = F.tabelle(L.cards, M.ids, PEAK), O = F.plan(M.ids.length), W = F.gewichte(M, reg);
  if (JSON.stringify(M.ids) !== JSON.stringify(L.ids)) console.log('Achtung: Dem Paket fehlen Karten:', L.ids.filter(i => !M.ids.includes(i)).join(', '));
  const ws = Array.from({ length: +process.env.WORKER || 4 }, () => new Worker(__filename, { workerData: datei })), frei = [...ws], reihe = [], offen = new Map(); let nr = 0;
  const weiter = () => { while (frei.length && reihe.length) frei.pop().postMessage(reihe.shift()); }; ws.forEach(k => k.on('message', m => { frei.push(k); offen.get(m.id)(m.o); offen.delete(m.id); weiter(); }));
  const gib = (t, d) => new Promise(ja => { offen.set(++nr, ja); reihe.push({ id: nr, t, d }); weiter(); }), allen = (d, t = 'start') => Promise.all(ws.map(k => new Promise(ja => { offen.set(++nr, ja); frei.splice(frei.indexOf(k), 1); k.postMessage({ id: nr, t, d }); })));
  const helferMit = c => ({ vorlagen: n => gib('vorlagen', { n, c }), klettern: J => Promise.all(J.map(d => gib('klettern', { ...d, c }))), umfeld: (x, n, d = c) => gib('umfeld', { x, n, c: d, nur: d !== c }), neu: (c, x) => gib('neu', { c, x }), mit: helferMit,
    spielen: J => Promise.all(J.map(j => { const p = []; for (let i = 0; i < j.n; i += 8) p.push(gib('spielen', { x: j.x, c: j.c == null ? c : j.c, von: j.von + i, n: Math.min(8, j.n - i) })); return Promise.all(p).then(r => r.flat()); })) }), helfer = helferMit(null);
  const zeig = x => x.e.map((e, k) => (x.s[k] === e ? '' : L.name(x.s[k]) + '→' + x.r[k] + ' ' + (x.z[0] === k ? L.name(x.z[1]) + '→' + x.z[2] + ' ' : '')) + L.name(e) + (e === x.m ? x.o ? ' [HAUPT, Spiel wählt]' : ' [HAUPT]' : '')).join(' | ') + ' || Libero ' + L.name(x.li) + ' für ' + F.LF[x.lf] + (x.x.length ? ' || Bank ' + x.x.map(L.name).join(', ') : '') + (x.f ? PEAK ? ' || Auto' : ' || Punktmacher ' + x.f : '') + (x.a ? ' || Aufschlag-Trick' : '');
  const trick = process.env.TRICK === '1'; if (trick) console.log('mit Aufschlag-Trick');
  // Welche neue Karte bringt am meisten? Peak: Siegquote, sonst Punkte. Der zweite Teil ist das Maß: mit jeder Karte eine eigene Suche
  async function neu(k, b, x, start) {
    const t0 = Date.now(), kand = L.da(reg).filter(i => !k.own.includes(i) && /^(SP|UR)$/.test(K.rar[i])), kader = c => { if (c == null) return { lv: k.lv, A: F.kader(K, k.own, L.bank(), M.haupt[reg], trick) }; const lv = Uint8Array.from(k.lv); lv[c] = 0; return { lv, A: F.kader(K, [...k.own, c], L.bank(), M.haupt[reg], trick) }; }, N = await F.neukarten({ K, O, W, b, x, kand, helfer, kader }), wert = w => PEAK ? w.filter(v => v > 0).length / w.length : w.reduce((p, q) => p + q, 0) / w.length;
    const um = (v, v0) => PEAK ? (100 * (v - v0)).toFixed(1) : (100 * (v / v0 - 1)).toFixed(1) + ' %', v0 = wert(N.basis), wahr = {};
    if (process.env.NEU === 'wahr') { const f = 900000, w0 = wert((await helfer.spielen([{ x, von: f, n: 400 }]))[0]);
      for (const c of [-1, ...kand]) {
        const lv = Uint8Array.from(k.lv); if (c >= 0) lv[c] = 0; const own = c < 0 ? k.own : [...k.own, c]; await start({ lv, own }); const E = await F.rennen({ dazu: [x], K, O, W, lv, A: F.kader(K, own, L.bank(), M.haupt[reg], trick), b, helfer, matches: 2000, seed: 7 });
        wahr[c] = um(wert((await helfer.spielen([{ x: E.x, von: f, n: 400 }]))[0]), w0); } await start({}); }
    console.log(`   Neue Karte (${kand.length} zur Wahl, ${N.gespielt} Matches, ${Math.round((Date.now() - t0) / 1000)} s): ` + N.karten.map(q => L.name(q.c) + ' ' + um(wert(q.werte), v0) + (q.c in wahr ? ' [' + wahr[q.c] + ']' : '')).join(', '));
    if (Object.keys(wahr).length) console.log('   Eigene Suche je Karte (ohne neue Karte ' + wahr[-1] + '): ' + kand.sort((p, q) => parseFloat(wahr[q]) - parseFloat(wahr[p])).slice(0, 10).map(c => L.name(c) + ' ' + wahr[c]).join(', '));
  }
  // Peak: gesucht wird gegen gleich starke Gegner, gemessen danach mit frischen Matches gegen alle vier Stufen
  async function peak(k, b, t0, lx, start) {
    const stufe = await gib('stufe', { x: lx }); await allen({ nimm: stufe }, 'stufe');
    const E = await F.rennen({ dazu: lx ? [lx] : [], K, O, W, lv: k.lv, A: F.kader(K, k.own, L.bank(), M.haupt[reg], false), b, helfer, matches: +matches, seed: +process.env.SEED || 7 }), s = Math.round((Date.now() - t0) / 1000);
    const q = async x => { const v = []; for (const st of [0, 1, 2, 3]) v.push((await Promise.all([0, 1, 2, 3].map(i => gib('quote', { x, stufe: st, von: 900000 + i * 100, n: 100 })))).reduce((a, w) => a + w, 0) / 4); return v.map(w => (100 * w).toFixed(0).padStart(3) + ' %').join(' '); };
    console.log((b ? 'Abwehr' : 'Angriff').padEnd(8), (E.punkte >= 0 ? '+' : '') + E.punkte.toFixed(2), 'Abstand gegen Stufe', stufe, '|', E.gespielt, 'Matches,', E.teams, 'Teams,', s + ' s\n   ' + zeig(E.x) + '\n   Suche ' + await q(E.x) + (lx ? '\n   Liste ' + await q(lx) : '\n   Liste: kein Team'));
    if (process.env.AUS) fs.appendFileSync(process.env.AUS, JSON.stringify({ reg, b, x: E.x }) + '\n');
    if (process.env.NEU) await neu(k, b, E.x, async a => { await start(a); await allen({ nimm: stufe }, 'stufe'); });
  }
  for (const wer of konten.split(',')) {
    let k = L.voll(reg); const weg = wer.split('-').slice(1).map(id => K.ix.get(+id)); if (weg.length) k.own = k.own.filter(i => !weg.includes(i)); else if (wer !== 'alles') { const r = F.zufall(+wer); for (let i = 0; i <= +wer % 7; i++) k = L.konto(r, reg); }
    const bank = L.bank(), zahl = {}; k.own.forEach(i => { zahl[K.rar[i]] = (zahl[K.rar[i]] || 0) + 1; }); console.log(`\n## ${reg} Konto ${wer}`, JSON.stringify(zahl));
    for (const c of bosse) {
      const b = +c, t0 = Date.now(), start = a => allen({ reg, b, lv: k.lv, own: k.own, bank, trick, gegen: wer.startsWith('alles') ? 'voll' : 'kopie', ...a }); await start({});
      // Das Team, das die Seite ohne Suche zeigt (Liste der Bestteams mit Ersatz, me/sparen.js), spielt hier mit denselben Karten und derselben Ausrüstung
      const heute = R0(reg, k.own.map(i => M.ids[i])), liste = PEAK ? heute[b ? 'def' : 'atk'].r : ((heute.cc.r || {}).boss || {})[F.BOSS[b][0]], lx = PEAK ? F.ausPeakListe(K, O, W, k.lv, bank.filter(i => k.own.includes(i)), b, liste) : F.ausListe(K, bank, b, liste);
      if (PEAK) { await peak(k, b, t0, lx, start); continue; }
      const E = await F.rennen({ dazu: lx ? [lx] : [], K, O, W, lv: k.lv, A: F.kader(K, k.own, bank, M.haupt[reg], trick), b, helfer, matches: +matches, seed: +process.env.SEED || 7 });
      console.log(F.BOSS[b].padEnd(8), (E.punkte / 1e6).toFixed(1) + ' M ±' + (100 * E.genau).toFixed(1) + ' %', '|', E.gespielt, 'Matches,', E.teams, 'Teams,', Math.round((Date.now() - t0) / 1000) + ' s\n   ' + zeig(E.x));
      if (lx) { const w = (await helfer.spielen([{ x: lx, von: 900000, n: 400 }]))[0], v = w.reduce((p, q) => p + q, 0) / w.length; console.log('   Liste: ' + (v / 1e6).toFixed(1) + ' M' + (lx.a ? ' (mit Trick)' : '') + ', die Suche liegt ' + (100 * (E.punkte / v - 1)).toFixed(1) + ' % davor'); } else console.log('   Liste: ' + (liste ? 'nicht abbildbar' : 'kein Team'));
      if (process.env.AUS) fs.appendFileSync(process.env.AUS, JSON.stringify({ wer, reg, b, punkte: E.punkte, genau: E.genau, x: E.x, gespielt: E.gespielt }) + '\n');
      if (process.env.NEU) await neu(k, b, E.x, start);
    }
  }
  ws.forEach(k => k.terminate());
})();
