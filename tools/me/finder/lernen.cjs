/* Schritt 3: Das Schätzmodell lernen.
   node --max-old-space-size=9000 tools/me/finder/lernen.cjs <ordner> <runden,…> [alt=<runden,…>] [bremse=4, mit SPIEL=peak 100: ein einzelnes Match streut dort viel mehr]   -> <ordner>/modell.f32

   Gelernt wird log(Punkte + 1 Mio.) als Summe von Gewichten (Merkmale in me/finder-kern.js), Ridge-Regression mit konjugierten Gradienten. Seltene Paare werden
   stärker gebremst als einzelne Karten. Ein Modell für beide Regionen: Runden, deren Name mit j beginnt, kommen aus Japan und bekommen je Boss einen eigenen
   Abstand, mehr unterscheidet sich nicht (gemessen: 5 bis 9 %, für alle Teams fast gleich).
   alt = Runden, die mit einer älteren ausruestung.json gespielt wurden: Sie bekommen je Hauptangreifer und Boss einen eigenen Abstand und zählen sonst voll mit.
   Jedes 16. Team lernt nicht mit. An ihnen sieht man, wie gut das Modell ist: Ziel ist R² über 0,95 und bei den besten 10 % eine Streuung unter 0,2. */
'use strict';
const fs = require('fs'), path = require('path');
const L = require('./labor.cjs'), { F, K, O, n: N } = L, [ziel, neu, ...rest] = process.argv.slice(2), dir = L.ordner(ziel), opt = k => (rest.find(x => x.startsWith(k + '=')) || '').slice(k.length + 1);
const altR = new Set(opt('alt').split(',').filter(Boolean)), runden = [...(neu || '').split(',').filter(Boolean), ...altR], bremse = +opt('bremse') || (L.PEAK ? 100 : 4), t0 = Date.now(), sek = () => Math.round((Date.now() - t0) / 1000) + ' s';
if (!runden.length) { console.error('node tools/me/finder/lernen.cjs <ordner> <runden,…> [alt=<runden,…>]'); process.exit(1); }
const dateien = runden.flatMap(r => fs.readdirSync(dir).filter(f => f.startsWith(r + '_') && f.endsWith('.jsonl')).map(f => [r, path.join(dir, f)]));
// Der gemessene Vorteil der Ausrüstung wird vorher abgezogen: Er steht im Paket als eigenes Gewicht (g), das Modell soll ihn nicht zweimal lernen
// In Peak ist nichts vorher gemessen: Dort lernt das Modell auch den Coach (g) selbst, und jeder Gegner (Region, Seite, Team, Ausbau) bekommt einen eigenen Abstand
const P = L.PEAK, aus = P ? { haupt: {} } : JSON.parse(fs.readFileSync(path.join(dir, 'ausruestung.json'))), abzug = (reg, m, b, g) => { const t = aus.haupt[`${reg}|${L.ids[m]}|${b}`]; return t && t[g] ? t[g].d : 0; };

const JP = O.size, ALT = JP + (P ? 2000 : 4), MAX = ALT + N * 4;   // zusätzliche Plätze, die nur beim Lernen gebraucht werden
let idx = new Int32Array(1 << 26), z = 0; const ptr = [0], y = [], aus_ = [], platz = new Int32Array(500), lv = new Uint8Array(N);
for (const [r, f] of dateien) { const jp = r[0] === 'j', alt = altR.has(r); for (const zeile of fs.readFileSync(f, 'utf8').split('\n')) {
  if (!zeile) continue; const d = JSON.parse(zeile); if (P ? d[9] == null : d[9] <= 0) continue; for (const [i, l] of d[8]) lv[i] = l;
  const c = F.merkmale(K, O, { b: d[0], m: d[1], s: d[2], e: d[3], r: d[4], li: d[5], lf: d[6], x: d[7], g: d[10] || 0, z: d[11] || [], f: d[12] || 0, a: d[14] || 0 }, lv, platz);
  if (z + c + 2 > idx.length) { const a = new Int32Array(idx.length * 2); a.set(idx); idx = a; }
  for (let i = 0; i < c; i++) if (P || platz[i] < O.g || platz[i] >= O.ro) idx[z++] = platz[i];   // die Ausrüstung ist schon abgezogen
  if (P) idx[z++] = JP + ((jp ? 2 : 0) + d[0]) * 500 + d[13]; else if (jp) idx[z++] = JP + d[0]; if (alt) idx[z++] = ALT + d[1] * 4 + d[0];
  ptr.push(z); y.push(P ? d[9] : Math.log(d[9] + 1e6) - (alt ? d[13] || 0 : abzug(jp ? 'jp' : 'gl', d[1], d[0], d[10] || 0))); aus_.push(r);
} }
const n = y.length; console.log(n, 'Teams,', O.size, 'Plätze,', Math.round(z / n), 'Merkmale je Team,', sek());
let h = 12345; const probe = new Uint8Array(n); for (let i = 0; i < n; i++) { h = Math.imul(h ^ i, 16777619) >>> 0; probe[i] = (h >>> 8) % 16 === 0 ? 1 : 0; }
let mu = 0, c = 0; for (let i = 0; i < n; i++) if (!probe[i]) { mu += y[i]; c++; } mu /= c;
const ZUG = { b: .1, cn: .2, sc: .5, m: .3, ml: 1, ms: .1, mb: 2, c: .6, l: 2, pe: 4, cb: 3, cs: 1, ls: 3, ps: 6, csr: 3, sr: .1, k: .1, li: .6, ll: 2, lb: 3, lf: .5, bx: .5, xe: 5, xs: 6, p: 6, q: 9, xb: 4, g: 1, ro: .3, fi: .3, rb: .3, ci: 3, lx: 3, lo: .5, tb: .1, tm: 1, te: 2, ts: 2 };
const pen = new Float64Array(MAX).fill(.1); { const arten = Object.keys(ZUG).sort((a, b) => O[a] - O[b]); arten.forEach((k, i) => pen.fill(ZUG[k] * bremse, O[k], i + 1 < arten.length ? O[arten[i + 1]] : O.size)); pen.fill(2 * bremse, ALT); }
const mal = v => { const r = new Float64Array(n); for (let i = 0; i < n; i++) { if (probe[i]) continue; let s = 0; for (let j = ptr[i]; j < ptr[i + 1]; j++) s += v[idx[j]]; r[i] = s; } return r; };
const quer = r => { const v = new Float64Array(MAX); for (let i = 0; i < n; i++) { if (probe[i]) continue; const s = r[i]; for (let j = ptr[i]; j < ptr[i + 1]; j++) v[idx[j]] += s; } return v; };
const diag = pen.slice(); for (let i = 0; i < n; i++) if (!probe[i]) for (let j = ptr[i]; j < ptr[i + 1]; j++) diag[idx[j]]++;
const w = new Float64Array(MAX), r = quer(Float64Array.from(y, (v, i) => probe[i] ? 0 : v - mu)), d = r.map((v, j) => v / diag[j]), q = d.slice(); let rz = 0; for (let j = 0; j < MAX; j++) rz += r[j] * d[j]; const r0 = rz;
for (let it = 0; it < 150 && rz > 1e-7 * r0; it++) {
  const a = quer(mal(q)); let qa = 0; for (let j = 0; j < MAX; j++) { a[j] += pen[j] * q[j]; qa += q[j] * a[j]; } const al = rz / qa; let rn = 0;
  for (let j = 0; j < MAX; j++) { w[j] += al * q[j]; r[j] -= al * a[j]; d[j] = r[j] / diag[j]; rn += r[j] * d[j]; } const be = rn / rz; rz = rn; for (let j = 0; j < MAX; j++) q[j] = d[j] + be * q[j];
}
const W = Float32Array.from(w.subarray(0, O.size)); for (let b = 0; b < 4; b++) W[O.b + b] += mu;
const bericht = (name, ok) => { let k = 0, se = 0, m = 0, mm = 0, bi = 0; for (let i = 0; i < n; i++) { if (!ok(i)) continue; let s = mu; for (let j = ptr[i]; j < ptr[i + 1]; j++) s += w[idx[j]]; const e = y[i] - s; se += e * e; bi += e; k++; m += y[i]; mm += y[i] * y[i]; } if (k) console.log(name.padEnd(26), String(k).padStart(7), 'R²', (1 - se / (mm - m * m / k)).toFixed(3), 'Streuung', Math.sqrt(se / k).toFixed(3), 'schief', (bi / k).toFixed(3), 'Mittel', (Math.exp(m / k) / 1e6).toFixed(1) + ' M'); };
bericht('gelernt', i => !probe[i]); bericht('ungesehen', i => probe[i]); for (const k of new Set(aus_)) bericht('ungesehen ' + k, i => probe[i] && aus_[i] === k);
const oben = y.filter((v, i) => probe[i]).sort((a, b) => b - a), ab = oben[Math.floor(oben.length * .1)]; bericht('ungesehen, beste 10 %', i => probe[i] && y[i] >= ab);
if (!P) console.log('Abstand Japan je Boss', [...w.subarray(JP, ALT)].map(v => v.toFixed(3)).join(' '));
fs.writeFileSync(path.join(dir, 'modell.f32'), Buffer.from(W.buffer)); console.log('fertig', path.join(dir, 'modell.f32'), sek());
