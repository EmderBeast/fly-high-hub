// Team-Scanner: Kanten-Vorlage der Kartenrahmen aus vermessenen Screenshots bauen (13.12.2026).
// node tools/scan/build_tmpl.js <ausgabe.json>   (Screenshots + Boxen unten; Boxen mit matchSlot vermessen)
const sharp = require('sharp'), E = require('../../scan/engine.js'), fs = require('fs');
const CU = 10, MX = 0.2, MT = 0.12, MB = 0.35;   // Zellen je Kartenbreite, Ränder links/rechts, oben, unten (in Kartenbreiten)
const H = process.env.SHOTS || '/mnt/project-files/uploads/hearth/';   // Ordner mit den Test-Screenshots
const SHOTS = {
  game: [
    {f: H + 'ac5baea9-7980-4e37-a09e-d5f90e1a2c89', u: 208, x: 478, y: 128}
  ],
  cc: [
    {f: H + '69db2d2f-2f0a-47a4-ad14-4f8b7de29e34', u: 192.8, x: 458.1, y: 148.8}
  ]
};
async function rgba(p) { const {data, info} = await sharp(p).ensureAlpha().raw().toBuffer({resolveWithObject: true}); return {w: info.width, h: info.height, data}; }
(async () => {
  const out = {};
  for (const mode of Object.keys(SHOTS)) {
    const Lo = E.LAYOUTS[mode], ar = Lo.ar;
    const tw = Math.round((1 + 2 * MX) * CU), th = Math.round((ar + MT + MB) * CU), acc = new Float64Array(tw * th); let n = 0;
    for (const S of SHOTS[mode]) {
      const II = E.integral(await rgba(S.f));
      for (const b of E.boxesFor(mode, S.x, S.y, S.u)) {
        const cell = b.w / CU, x0 = b.x - MX * b.w, y0 = b.y - MT * b.w, L = new Float32Array((tw + 2) * (th + 2)), t = new Float32Array(3);
        for (let j = 0; j < th + 2; j++) for (let i = 0; i < tw + 2; i++) {
          const xx = x0 + (i - 1) * cell, yy = y0 + (j - 1) * cell;
          const tmp = new Float32Array(3); E.sample(II, xx, yy, cell, cell, 1, 1, tmp);   // Mittelwert der Zelle
          L[j * (tw + 2) + i] = 0.299 * tmp[0] + 0.587 * tmp[1] + 0.114 * tmp[2];
        }
        const W2 = tw + 2;
        for (let j = 0; j < th; j++) for (let i = 0; i < tw; i++) {
          const k = (j + 1) * W2 + i + 1;
          const gx = L[k - W2 + 1] + 2 * L[k + 1] + L[k + W2 + 1] - L[k - W2 - 1] - 2 * L[k - 1] - L[k + W2 - 1];
          const gy = L[k + W2 - 1] + 2 * L[k + W2] + L[k + W2 + 1] - L[k - W2 - 1] - 2 * L[k - W2] - L[k - W2 + 1];
          acc[j * tw + i] += Math.sqrt(gx * gx + gy * gy);
        }
        n++;
      }
    }
    const v = Array.from(acc, a => a / n), m = v.reduce((a, b) => a + b, 0) / v.length;
    for (let i = 0; i < v.length; i++) v[i] -= m;
    // Inneres (die Figur) zählt halb: dort unterscheiden sich die Karten
    const ix0 = Math.round((MX + 0.12) * CU), ix1 = Math.round((MX + 0.88) * CU), iy0 = Math.round((MT + 0.15) * CU), iy1 = Math.round((MT + ar - 0.15) * CU);
    for (let j = iy0; j < iy1; j++) for (let i = ix0; i < ix1; i++) v[j * tw + i] *= 0.5;
    const m2 = v.reduce((a, b) => a + b, 0) / v.length; for (let i = 0; i < v.length; i++) v[i] -= m2;
    const nr = Math.sqrt(v.reduce((a, b) => a + b * b, 0)); for (let i = 0; i < v.length; i++) v[i] = +(v[i] / nr).toFixed(4);
    out[mode] = {cu: CU, ox: MX * CU, oy: MT * CU, tw, th, v};
  }
  fs.writeFileSync(process.argv[2], JSON.stringify(out));
  console.log(Object.entries(out).map(([k, t]) => k + ' ' + t.tw + 'x' + t.th).join(', '));
})();
