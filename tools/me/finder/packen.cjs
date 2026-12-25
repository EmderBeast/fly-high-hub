/* Schritt 4: Modell, Ausrüstung und bekannte Bestteams in eine Datei packen.
   node tools/me/finder/packen.cjs <ordner> [ziel=me/finder-modell.js, mit SPIEL=peak me/finder-peak-modell.js]

   Jedes Gewicht wird ein Byte, je Merkmalsart gibt es eine Stufe (skala). Das kostet keine messbare Stärke und spart drei Viertel der Größe. */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const L = require('./labor.cjs'), { messen, schreib, gegner } = require('./vorlagen.cjs'), { O, n } = L, dir = L.ordner(process.argv[2]), ziel = path.resolve(process.argv[3] || path.join(L.ROOT, L.DATEI));
if (!fs.existsSync(path.join(dir, 'modell.f32')) || fs.statSync(path.join(dir, 'modell.f32')).size !== O.size * 4) { console.error('modell.f32 fehlt oder passt nicht zum Kern: erst lernen (lernen.cjs)'); process.exit(1); }
const { M, W } = L.arbeitspaket(dir), roh = W.gl, G = {};
const b64 = q => Buffer.from(q.buffer).toString('base64'), stufe = (a, z, wert) => { let m = 0; for (let j = a; j < z; j++) if (wert(j) !== -9) m = Math.max(m, Math.abs(wert(j))); return +(m / 127 || 1).toPrecision(4); };
for (const reg of L.REGIONEN) { const g = W[reg].subarray(O.g, O.g + n * 12), s = stufe(0, g.length, j => g[j]), q = new Int8Array(g.length); for (let j = 0; j < g.length; j++) q[j] = g[j] === -9 ? -128 : Math.round(g[j] / s); G[reg] = { skala: s, w: b64(q) }; }

// Der Mittelwert steckt in den vier Boss-Plätzen: eigener Wert (grund), sonst wäre die Stufe dort viel zu grob. Die Ausrüstung (g) steht je Region in G
const grund = (roh[O.b] + roh[O.b + 1] + roh[O.b + 2] + roh[O.b + 3]) / 4, lang = O.ro - O.g, q = new Int8Array(O.size - lang), skala = [];
for (const [a, z] of O.arten) {
  if (a === O.g) { skala.push(1); continue; }
  const w = j => roh[j] - (a === O.b ? grund : 0), s = stufe(a, z, w), von = a > O.g ? lang : 0; skala.push(s); for (let j = a; j < z; j++) q[j - von] = Math.round(w(j) / s);
}

(async () => {
  Object.assign(M, gegner()); const v = await messen(M), P = Object.assign({ v: 2, stand: new Date().toISOString().slice(0, 10), kern: L.kern(), form: L.form() }, M, { vor: v.vor, vorKennung: v.kennung, G, W: { grund: +grund.toFixed(4), skala, w: b64(q) } });
  schreib(ziel, P); const text = fs.readFileSync(ziel), kb = w => Math.round(w / 1024) + ' KB';
  console.log(ziel, kb(text.length), 'übertragen etwa', kb(zlib.brotliCompressSync(text).length), '|', M.pots.length, 'Potential-Sets,', L.REGIONEN.map(r => v.vor[r].reduce((a, w) => a + Buffer.from(w, 'base64').length / 27, 0) + ' Vorlagen ' + r).join(', '));
})();
