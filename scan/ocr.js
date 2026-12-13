// Team-Scanner: Spieler-Detailseiten aus dem Spiel lesen (13.12.2026). Texterkennung mit Tesseract.js (Apache-2.0, Dateien in ocr/),
// läuft im Browser und wird erst geladen, wenn jemand Detailseiten hochlädt (ca. 7 MB, danach im Browser-Cache).
// Geeicht an Screenshots 2796x1290 (Handy quer); Lage der Felder relativ zur Bildhöhe und zur Bildmitte (Buch ist mittig).
// Liest: Seitentitel, Spielername, Level (Seite Stats/Growth), Skill-Stufen (Seite Skills), Gesamt-Skillstufe (Skill Resonance),
// Memory (Featured Memory: "No Memory Equipped" bzw. Lv. x/y + Name), Potentials (Player Potential: "No Set Buff" bzw. Set-Namen).
(function (root) {
  'use strict';
  const BASE_H = 1188, BASE_CX = 1288;   // Bezugsmaße der Eichung
  const BOX = {title: [300, 720, 20, 110], name: [505, 965, 95, 150], right: [1430, 2230, 90, 1130], lv: [1960, 2200, 170, 300]};
  let worker = null, loading = null;
  const abs = p => new URL(p, location.href).href;
  function ready() {
    if (worker) return Promise.resolve(worker);
    if (loading) return loading;
    loading = new Promise((res, rej) => {
      const go = () => root.Tesseract.createWorker('eng', 1, {workerPath: abs('ocr/worker.min.js'), corePath: abs('ocr/'), langPath: abs('ocr'), cacheMethod: 'write'})
        .then(w => { worker = w; res(w); }, rej);
      if (root.Tesseract) return go();
      const s = document.createElement('script'); s.src = 'ocr/tesseract.min.js'; s.onload = go; s.onerror = () => rej(new Error('Tesseract')); document.head.appendChild(s);
    });
    loading.catch(() => { loading = null; });
    return loading;
  }
  // Ausschnitt als Canvas, optional vergrößert und vorbearbeitet
  function crop(img, key, opt) {
    opt = opt || {};
    const [x0, x1, y0, y1] = BOX[key], s = img.height / BASE_H, cx = img.width / 2;
    const X0 = Math.max(0, Math.round(cx + (x0 - BASE_CX) * s)), X1 = Math.min(img.width, Math.round(cx + (x1 - BASE_CX) * s));
    const Y0 = Math.max(0, Math.round(y0 * s)), Y1 = Math.min(img.height, Math.round(y1 * s));
    const f = opt.scale || 1, c = document.createElement('canvas'); c.width = Math.max(1, Math.round((X1 - X0) * f)); c.height = Math.max(1, Math.round((Y1 - Y0) * f));
    const g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(img, X0, Y0, X1 - X0, Y1 - Y0, 0, 0, c.width, c.height);
    const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      const r = p[i], gg = p[i + 1], b = p[i + 2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), sat = mx ? (mx - mn) / mx : 0;
      let v;
      if (opt.ink) v = sat < 0.3 && mx < 110 ? 0 : 255;          // nur dunkle, farblose Schrift (Level über dem roten Ball)
      else v = Math.round(0.299 * r + 0.587 * gg + 0.114 * b);    // Graustufen
      p[i] = p[i + 1] = p[i + 2] = v;
    }
    g.putImageData(d, 0, 0);
    return c;
  }
  async function ocr(c, params) {
    const w = await ready();
    await w.setParameters(Object.assign({tessedit_char_whitelist: '', tessedit_pageseg_mode: '3'}, params || {}));
    const r = await w.recognize(c);
    return (r.data.text || '').replace(/[ \t]+/g, ' ').trim();
  }
  // Ähnlichkeit zweier Texte (0..1) über Levenshtein, nur Buchstaben
  const clean = s => String(s || '').toUpperCase().replace(/[^A-Z]/g, '');
  function lev(a, b) { const m = a.length, n = b.length; if (!m || !n) return Math.max(m, n); let prev = Array.from({length: n + 1}, (_, j) => j); for (let i = 1; i <= m; i++) { const cur = [i]; for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; } return prev[n]; }
  function sim(a, b) { a = clean(a); b = clean(b); if (!a || !b) return 0; return 1 - lev(a, b) / Math.max(a.length, b.length); }
  // Name im Bild gegen die Karten des Teams (Grundname ohne Variante); bester Treffer ab 0.5
  function matchName(txt, cards) {
    let best = null;
    for (const c of cards) { const base = c.name.replace(/\s*\(.*$/, ''); const v = sim(txt, base); if (!best || v > best.v) best = {id: c.id, v}; }
    return best && best.v >= 0.5 ? best : null;
  }
  const SETS = ['Status EnH.', 'Morale Surge', 'Power Vibe', 'Power Rise', 'Rapid Quick Attack', 'Sharp Sense', 'Precise Set', 'Precise Block', 'Block Movement',
    'Assist Receive', 'Forceful Guard', 'Supreme Receive', 'Precise Serve', 'Setter Dump', 'Strong Serve', 'Swift Save', 'Sturdy Save'];
  async function read(img, ctx) {
    ctx = ctx || {};
    const out = {kind: null, name: '', id: null, nameScore: 0, f: {}};
    const title = await ocr(crop(img, 'title', {scale: 1.5}), {tessedit_pageseg_mode: '7'});
    const t = title.toLowerCase();
    out.kind = /potential/.test(t) ? 'pot' : /memory/.test(t) ? 'mem' : /bond/.test(t) ? 'bond' : /manage/.test(t) ? 'manage' : /stats|player/.test(t) ? 'stats' : null;
    if (out.kind !== 'mem') {
      out.name = await ocr(crop(img, 'name', {scale: 2}), {tessedit_pageseg_mode: '7'});
      const m = matchName(out.name, ctx.cards || []); if (m) { out.id = m.id; out.nameScore = m.v; }
    }
    const right = out.kind === 'bond' || out.kind === 'manage' ? '' : await ocr(crop(img, 'right'));
    out.text = right;
    let m;
    if ((m = /Current\s*Total\s*Skill\s*Level\s*[:;]?\s*(\d{1,2})/i.exec(right))) out.f.skillSum = +m[1];
    const lv = [...right.matchAll(/Level\s*(\d)\s*[\/|lI]\s*(\d)/g)].map(x => [+x[1], +x[2]]);
    if (lv.length >= 3 && !/Total\s*Skill/i.test(right)) out.f.skills = lv.slice(0, 4);
    if (out.kind === 'stats' && !out.f.skills && out.f.skillSum == null) {
      const L = await ocr(crop(img, 'lv', {scale: 2, ink: true}), {tessedit_char_whitelist: 'Lv.0123456789', tessedit_pageseg_mode: '7'});
      if ((m = /v\.?\s*(\d{1,2})/.exec(L)) && +m[1] >= 1 && +m[1] <= 80) out.f.lv = +m[1];
    }
    if (out.kind === 'mem') {
      if (/No\s*Mem/i.test(right) || /Lv\.?\s*0\s*\/\s*0/i.test(right)) out.f.mem = 0;
      else {
        if ((m = /Lv\.?\s*(\d)\s*\/\s*(\d)/i.exec(right))) out.f.mlv = +m[1];
        let best = null; for (const x of ctx.mems || []) { const parts = right.split(/\n/); for (const p of parts) { const v = sim(p, x.n); if (!best || v > best.v) best = {id: x.id, v}; } }
        if (best && best.v >= 0.6) out.f.mem = best.id;
      }
    }
    if (out.kind === 'pot') {
      if (/No\s*Set\s*Buff/i.test(right) && /No\s*Stat\s*Buff/i.test(right)) out.f.pot = 'none';
      else {
        const found = SETS.filter(s => right.toLowerCase().replace(/\s+/g, ' ').includes(s.toLowerCase().replace(/\.$/, '')));
        if (found.length) { out.f.pot = 'half'; out.f.sets = found; }
      }
    }
    return out;
  }
  root.HFHOcr = {ready, read, sim, matchName};
})(typeof self !== 'undefined' ? self : this);
