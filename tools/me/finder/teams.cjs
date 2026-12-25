/* Schritt 2: Lernteams spielen lassen.
   node tools/me/finder/teams.cjs <ordner> <art> <region> <anzahl> <startwert> <name>   -> <ordner>/<name>_<worker>.jsonl

   art  zufall   Zufallsteams aus Zufallskonten: So lernt das Modell jede Karte, auch die schwachen
        suche    was die Suche selbst vorschlagen würde, dazu fast so gute Nachbarn: So lernt es, was bei starken Teams den Unterschied macht
        bekannt  die bekannten Bestteams, auf ein Konto gebracht und ein wenig verändert: So lernt es auch Aufstellungen, auf die es selbst nicht käme
   Jedes Team spielt genau ein Match. Eine Zeile: [Boss, Hauptangreifer, Start, Ende, Wechsel, Libero, für wen, nur Bank, [[Karte, Skill-Klasse] …], Punkte, Ausrüstung, Zwischenspieler, Punktmacher, 0, Aufschlag-Trick]
   200 bis 250 Teams je Sekunde mit 4 Kernen. */
'use strict';
const fs = require('fs'), path = require('path'), { isMainThread, workerData, parentPort } = require('worker_threads');
const L = require('./labor.cjs'), { F, K, O } = L;

if (!isMainThread) {
  const { M, W, reg, art, anzahl, seed, datei } = workerData, C = L.motor(), B = F.bauer({ HFH: C.HFH, D: C.D, regeln: C.regeln }, M), gegner = L.PEAK && [0, 1].map(b => require('./peak.cjs').gegner(B, M, reg, b).flat()), rang = L.PEAK && [0, 1].map(b => require('./peak.cjs').rang(reg, b)), BOSSE = L.PEAK ? 2 : 4, bank = L.bank(), rnd = F.zufall(seed), eins = A => A[Math.floor(rnd() * A.length)];
  const wurf = a => { let q = rnd(); for (let i = 0; i < a.length; i++) { q -= a[i]; if (q < 0) return i; } return a.length - 1; };
  const fd = fs.openSync(datei, 'w'); let puffer = '', fertig = 0;
  const spiel = (x, lv) => {
    x = F.kopie(x); x.g = rnd() < .6 ? 0 : Math.floor(rnd() * M.haupt[reg][M.ids[x.m]][x.b].length); let v = -1, geg = 0;
    if (L.PEAK) {   // gegen ein Team der anderen Seite, eher ein schwächeres: Aus lauter 0:5 lernt niemand etwas. Welches es war, steht in der Zeile
      const G = gegner[x.b], R = rang[x.b]; geg = R[Math.floor(R.length * Math.min(rnd(), rnd()))]; try { v = B.spiele(reg, B.team(reg, x, i => F.STUFEN[lv[i]]), x.b, Math.floor(rnd() * 1e6), 1, [G[geg]])[0]; } catch (e) { v = null; }
    } else try { v = B.spielen(reg, B.team(reg, x, i => F.STUFEN[lv[i]]), x.b, Math.floor(rnd() * 1e6), 1)[0]; } catch (e) { /* zählt als ungültig */ }
    puffer += JSON.stringify([x.b, x.m, x.s, x.e, x.r, x.li, x.lf, x.x, [...new Set([...x.s, ...x.e, ...x.x, ...x.z.slice(1, 2), x.li])].map(i => [i, lv[i]]), v == null ? null : Math.round(v), x.g, x.z, x.f, geg, x.a]) + '\n';
    if (puffer.length > 1 << 18) { fs.writeSync(fd, puffer); puffer = ''; } fertig++;
  };
  // Hauptangreifer nach Seltenheit gewichtet, 1–3 Zuspieler, bis 3 Mittelblocker, 0–4 Wechsel, 0–2 Karten nur auf der Bank
  const wert = i => ({ SP: 3, UR: 2, SSR: 1.2, SR: .7, R: .3 })[K.rar[i]] || .3, zieh = (P, nicht) => { const c = P.filter(i => !nicht.has(i)); if (!c.length) return -1; let u = rnd() * c.reduce((a, i) => a + wert(i), 0); for (const i of c) { u -= wert(i); if (u <= 0) return i; } return c[c.length - 1]; };
  const zufall = (A, b) => {
    const nicht = new Set(), rein = P => { let i = zieh(P, nicht); if (i < 0) i = zieh(A.F, nicht); nicht.add(i); return i; }, von = p => A.F.filter(i => p.includes(K.pos[i])), S = von([3]), MB = von([2]), WO = von([0, 1, 2]);
    const m = rein([...A.M]), e = [], nS = 1 + wurf([.3, .5, .2]), nM = wurf([.1, .3, .4, .2]); for (let i = 0; i < nS; i++) e.push(rein(S)); for (let i = 0; i < nM && e.length < 5; i++) e.push(rein(MB)); while (e.length < 5) e.push(rein(WO));
    for (let i = 4; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [e[i], e[j]] = [e[j], e[i]]; }
    // Hauptangreifer meist auf den Platz, von dem er aufschlägt. Mit dem Aufschlag-Trick steht dort, wer auf Platz 2 beginnt
    const a = !L.PEAK && rnd() < .4 ? 1 : 0, ms = ((rnd() < .85 ? Math.floor(rnd() * 2) : Math.floor(rnd() * 6)) + a) % 6; e.splice(ms, 0, m); const s = e.slice(), r = [1, 1, 1, 1, 1, 1], plaetze = [0, 1, 2, 3, 4, 5].filter(i => i !== ms).sort(() => rnd() - .5); let k = L.PEAK && b ? 0 : wurf([.12, .1, .18, .3, .3]), z = [];
    for (let i = 0; i < k; i++) { s[plaetze[i]] = rein(rnd() < .85 ? WO : S); r[plaetze[i]] = 1 + wurf([.46, .24, .16, .14]); }
    if (k && k < 4 && rnd() < .2) { const p = plaetze[Math.floor(rnd() * k)]; if (r[p] < 4) { const c = A.P.length && rnd() < .6 ? A.P.find(i => !nicht.has(i)) : null; z = [p, c != null ? (nicht.add(c), c) : rein(WO), Math.min(4, r[p] + 1 + wurf([.7, .3]))]; k++; } }
    const nur = []; for (const c of A.X) if (!nicht.has(c) && nur.length < Math.min(3, 6 - k) && rnd() < .5) nur.push(c);
    const x = { b, m, s, e, r, li: eins(A.L), lf: wurf([.24, .24, .24, .18, .1]), x: nur, g: 0, z, f: 0, a }; if (L.PEAK) x.f = !b && rnd() < .3 ? 1 : 0; else if (F.macher(K, x) >= 0 && rnd() < .5) x.f = 1 + Math.floor(rnd() * 2); return x;
  };
  const nah = (y, A, lv, ab, wie) => { const v0 = F.schaetze(K, O, W, y, lv), N = []; F.nachbarn(y, A, q => { if (q.g === y.g && F.schaetze(K, O, W, q, lv) > v0 - ab && rnd() < wie) N.push(F.kopie(q)); }); return N; };
  const alt = art === 'bekannt' ? L.bekannte(reg).map(b => b.x) : null, alle = L.da(reg), max = new Uint8Array(L.n).fill(5);
  const reicht = A => A.F.length >= 14 && A.L.length && A.F.some(i => K.pos[i] === 3);
  while (fertig < anzahl) {
    if (art === 'bekannt') {
      const k = rnd() < .35 ? { own: alle.filter(() => rnd() > .15 * rnd()), lv: rnd() < .6 ? max : L.konto(rnd, reg).lv } : L.konto(rnd, reg), x = F.kopie(eins(alt)); if (!L.PEAK && rnd() < .15) x.b = Math.floor(rnd() * 4);
      for (const c of [x.m, ...x.z.slice(1, 2)]) if (!k.own.includes(c) && rnd() < .7) k.own.push(c); const A = F.kader(K, k.own, bank, M.haupt[reg], rnd() < .6); if (!reicht(A)) continue;
      let y = F.anpassen(K, O, W, x, k.lv, A, rnd); if (!y) continue;
      if (rnd() < .2) y = F.klettern(K, O, W, y, k.lv, A, 30).x; else for (let j = Math.floor(rnd() * rnd() * 5); j > 0; j--) { const N = nah(y, A, k.lv, rnd() < .3 ? 9 : .1, .3); if (N.length) y = eins(N); }
      spiel(y, k.lv); continue;
    }
    const k = L.konto(rnd, reg), A = F.kader(K, k.own, bank, M.haupt[reg], rnd() < .5); if (!reicht(A)) continue; const b = Math.floor(rnd() * BOSSE);
    if (art === 'zufall') { for (let j = 0; j < 4; j++) spiel(zufall(A, Math.floor(rnd() * BOSSE)), k.lv); continue; }
    const kopf = [...A.M].map(m => [m, W[O.m + m] + W[O.ml + m * 6 + k.lv[m]] + W[O.mb + m * 4 + b]]).sort((p, q) => q[1] - p[1]).slice(0, 8), c = F.klettern(K, O, W, F.anfang(K, A, kopf[Math.floor(rnd() * rnd() * kopf.length)][0], b, rnd), k.lv, A); spiel(c.x, k.lv);
    const N = nah(c.x, A, k.lv, .35, .25); for (let j = 0; j < 5 && N.length; j++) { let y = eins(N); if (j > 2) { const w = nah(y, A, k.lv, .6, .05); if (w.length) y = eins(w); } spiel(y, k.lv); }
  }
  fs.writeSync(fd, puffer); fs.closeSync(fd); parentPort.postMessage(fertig);
} else {
  const [ziel, art, reg, anzahl, start, name] = process.argv.slice(2), dir = L.ordner(ziel), w = +process.env.WORKER || require('os').cpus().length, t0 = Date.now(), { Worker } = require('worker_threads');
  if (!['zufall', 'suche', 'bekannt'].includes(art) || !L.REGIONEN.includes(reg) || !name) { console.error('node tools/me/finder/teams.cjs <ordner> zufall|suche|bekannt gl|jp <anzahl> <startwert> <name>'); process.exit(1); }
  const { M, W } = L.arbeitspaket(dir);
  Promise.all(Array.from({ length: w }, (_, i) => new Promise((ja, nein) => new Worker(__filename, { workerData: { M, W: W[reg], reg, art, anzahl: Math.ceil(+anzahl / w), seed: +start * 1000 + i, datei: path.join(dir, `${name}_${i}.jsonl`) } }).on('message', ja).on('error', nein))))
    .then(a => console.log('fertig', name, a.reduce((x, y) => x + y, 0), 'Teams in', Math.round((Date.now() - t0) / 1000), 's'), e => { console.error(e); process.exit(1); });
}
