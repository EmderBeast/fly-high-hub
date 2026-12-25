/* Die bekannten Bestteams (HFH.PTEAM in cc/index.html) als Startpunkte für die Suche.
   node tools/me/finder/vorlagen.cjs            misst sie neu und tauscht sie in me/finder-modell.js aus. Das reicht, wenn nur neue Bestteams dazugekommen sind
   node tools/me/finder/vorlagen.cjs --check    stehen in me/finder-modell.js die Bestteams von heute? (Rückgabewert 0 = ja, 1 = nein, 2 = es fehlen sogar Karten)

   Mit SPIEL=peak davor dasselbe für die Peak-Meta und me/finder-peak-modell.js, dazu die Gegner und die Regeln der Peak-Seite.

   Jedes Team spielt 24 Matches, voll ausgebaut und mit der Ausrüstung, die auch die Suche benutzt. 1.150 Teams dauern mit 4 Kernen rund zwei Minuten.
   27 Byte je Team: Hauptangreifer, 6 Start, 6 am Ende, Wechsel (je 2 Bit), Libero, für wen, bis zu 5 nur Bank, Zwischenspieler (Platz, Karte, Ballwechsel),
   Punktmacher + 4 × Aufschlag-Trick, gemessene Stärke. 255 = keiner. Teams mit Aufschlag-Trick stehen zweimal drin, einmal ohne ihn (dann sind die Plätze gedreht). */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { isMainThread, workerData, parentPort } = require('worker_threads');
const L = require('./labor.cjs'), { F } = L, MATCHES = L.PEAK ? 60 : 24, A = L.PEAK ? F.ANKERP : F.ANKER;
const liste = reg => L.bekannte(reg).flatMap(t => t.x.a ? [t.x, F.drehe(t.x)] : [t.x]);

// Woran man sieht, ob das Paket noch zu den Bestteams passt: Prüfsumme über die Aufstellungen, ohne die gemessene Stärke
// Peak: dazu die Regeln der Peak-Seite und die Gegner, beide stehen im Paket
const gegner = () => L.PEAK ? require('./peak.cjs').packGegner() : {}, kennung = () => crypto.createHash('sha1').update(JSON.stringify([L.REGIONEN.map(r => liste(r).map(F.schluessel)), ...(L.PEAK ? [gegner()] : [])].flat(L.PEAK ? 0 : 1))).digest('hex').slice(0, 12);

async function messen(M) {
  // Peak: zuerst die Rangliste der Gegner, einmal voll ausgebaut, einmal mit einer Kopie. Jeder spielt gegen alle der anderen Seite
  if (L.PEAK) {
    delete M.stufen; const w = {}, J = L.REGIONEN.flatMap(reg => [0, 1].flatMap(seite => [0, 1].flatMap(g => M.gegner[reg][seite].map((_, i) => ({ gegner: 1, reg, seite, g, i }))))); await L.verteile(__filename, { M }, J, { fertig: o => { w[[o.reg, o.seite, o.g, o.i]] = o.v; } });
    M.stufen = Object.fromEntries(L.REGIONEN.map(reg => [reg, [0, 1].map(seite => [0, 1].map(g => M.gegner[reg][seite].map((_, i) => i).sort((p, q) => w[[reg, seite, g, p]] - w[[reg, seite, g, q]])))]));
  }
  const aufgaben = L.REGIONEN.flatMap(reg => liste(reg).map((x, i) => ({ reg, i, x }))), wert = {};
  await L.verteile(__filename, { M }, aufgaben, { fertig: o => { wert[o.reg + o.i] = o.v; } });
  const vor = {}; for (const reg of L.REGIONEN) vor[reg] = [0, 1, 2, 3].map(b => {
    const T = liste(reg).map((x, i) => ({ x, v: wert[reg + i] })).filter(t => t.x.b === b), B = Buffer.alloc(T.length * 27, 255);
    T.forEach(({ x, v }, i) => {
      const o = i * 27, leg = (von, a) => a.forEach((w, k) => { B[o + von + k] = w; }); B[o] = x.m; leg(1, x.s); leg(7, x.e); B.writeUInt16LE(x.r.reduce((a, w, k) => a | w - 1 << 2 * k, 0), o + 13);
      B[o + 15] = x.li; B[o + 16] = x.lf; leg(17, x.x.slice(0, 5)); leg(22, x.z); B[o + 25] = x.f + 4 * x.a; B[o + 26] = Math.max(0, Math.min(255, Math.round((v - A(0)) / (A(1) - A(0)))));
    });
    return B.toString('base64');
  });
  return { vor, kennung: kennung() };
}
const schreib = (ziel, P) => fs.writeFileSync(ziel, `// Gelerntes Paket für die Teamsuche (me/finder-kern.js). Nicht von Hand ändern, gebaut von tools/me/finder/packen.cjs und vorlagen.cjs\n(function (r) { const M = ${JSON.stringify(P)};\n  if (typeof module === 'object' && module.exports) module.exports = M; if (r) r.${P.peak ? 'HFHFinderPeak' : 'HFHFinderModell'} = M;\n})(typeof self !== 'undefined' ? self : null);\n`);
module.exports = { messen, schreib, kennung, gegner };

if (!isMainThread) {
  const C = L.motor(), B = F.bauer({ HFH: C.HFH, D: C.D, regeln: C.regeln }, workerData.M);
  const G = L.PEAK && Object.fromEntries(L.REGIONEN.map(r => [r, [0, 1].map(b => B.gegner(r, b, 'voll').flat())]));   // Peak: gegen Gegner aller vier Stufen
  const alle = {}, klein = (reg, b) => alle[reg + b] = alle[reg + b] || B.gegner(reg, b, 'kopie').flat();
  if (L.PEAK) parentPort.on('message', ({ reg, i, x, gegner, seite, g }) => {
    if (gegner) { const T = b => g ? klein(reg, b) : G[reg][b], p = B.spiele(reg, JSON.parse(T(1 - seite)[i]), seite, 0, 100, T(seite)); return parentPort.postMessage({ reg, seite, g, i, v: p.reduce((a, v) => a + v, 0) }); }
    const p = B.spiele(reg, B.team(reg, x, () => 14), x.b, 0, MATCHES, G[reg][x.b]); parentPort.postMessage({ reg, i, v: p.reduce((a, v) => a + v, 0) / p.length });
  });
  else parentPort.on('message', ({ reg, i, x }) => { const p = B.spielen(reg, B.team(reg, x, () => 14), x.b, 0, MATCHES); parentPort.postMessage({ reg, i, v: Math.log(p.reduce((a, v) => a + v, 0) / p.length + 1e6) }); });
} else if (require.main === module) (async () => {
  const ziel = path.join(L.ROOT, L.DATEI), P = require(ziel), k = kennung();
  // Platznummern sind die des Pakets: Fehlt dort eine Karte, reichen neue Vorlagen nicht
  const fehlt = JSON.stringify(P.ids) !== JSON.stringify(L.ids) && L.DATEI + ' kennt nicht alle Karten (neu: ' + (L.ids.filter(i => !P.ids.includes(i)).join(', ') || '–') + '): node tools/me/finder/neu.cjs <ordner>' || P.form !== L.form() && L.DATEI + ' passt nicht zu plan() im Kern: node tools/me/finder/neu.cjs <ordner>';
  if (process.argv.includes('--check')) { console.log(fehlt || (P.vorKennung === k ? 'Vorlagen aktuell' : `${L.DATEI} kennt die Bestteams von heute nicht (${P.vorKennung} statt ${k}): node tools/me/finder/vorlagen.cjs`)); process.exit(fehlt ? 2 : P.vorKennung === k ? 0 : 1); }
  if (fehlt) { console.error(fehlt); process.exit(2); }
  Object.assign(P, gegner()); const t0 = Date.now(), v = await messen(P); schreib(ziel, Object.assign(P, { vor: v.vor, vorKennung: v.kennung })); console.log('fertig', ziel, Math.round((Date.now() - t0) / 1000) + ' s');
})();
