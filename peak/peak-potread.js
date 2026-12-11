/* HFH Simulator – read potential pieces from screenshots of the game (05.11.2026).
   A screenshot of a piece's window ("Precise Block I", "+12", Main Stats, Sub Stats, Set Effect) becomes a piece for the
   potential inventory: set, slot, level, main stat and the substats as rolls. Plain JavaScript on the pixels, no outside
   library: the window is found by its three orange section bars, the texts are compared with templates of the game's font,
   the set by its picture (potread_data.js, made by tools/potread/train.js from 48 screenshots of the game).
   HFH.POTREAD.read(img) takes {width, height, data} (RGBA, like canvas ImageData); HFH.POTREAD.readFile(file) does the same
   for a dropped picture file in the browser. */
(function (root) {
'use strict';
const HFH = root.HFH;
const R = HFH.POTREAD = HFH.POTREAD || {};
const TD = () => HFH.POTREAD_DATA || null;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// ---------------------------------------------------------------- the window
// orange of the three section bars (Main Stats, Sub Stats, Set Effect)
// (by hue and saturation: a JPEG blurs the colour of the thin bars, chroma at half resolution)
const isOrange = (r, g, b) => { if (r < 175 || r <= g || g <= b) return false; const s = (r - b) / r, h = 60 * (g - b) / (r - b); return s >= 0.45 && h >= 12 && h <= 42; };
// a second, looser pass for small JPEG pictures, where the 2-pixel bars come out pale
const isOrangeLoose = (r, g, b) => { if (r < 165 || r <= g || g <= b) return false; const s = (r - b) / r, h = 60 * (g - b) / (r - b); return s >= 0.2 && h >= 8 && h <= 46; };
function orangeComps(img, test) {
  test = test || isOrange;
  const W = img.width, H = img.height, D = img.data, seen = new Uint8Array(W * H), out = [], st = [];
  for (let i = 0; i < W * H; i++) {
    if (seen[i]) continue; seen[i] = 1;
    const o = i * 4; if (!test(D[o], D[o + 1], D[o + 2])) continue;
    let x0 = W, x1 = 0, y0 = H, y1 = 0, n = 0; st.length = 0; st.push(i);
    while (st.length) {
      const j = st.pop(), x = j % W, y = (j - x) / W; n++;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      const nb = [x > 0 ? j - 1 : -1, x < W - 1 ? j + 1 : -1, y > 0 ? j - W : -1, y < H - 1 ? j + W : -1];
      for (const k of nb) { if (k < 0 || seen[k]) continue; seen[k] = 1; const q = k * 4; if (test(D[q], D[q + 1], D[q + 2])) st.push(k); }
    }
    const w = x1 - x0 + 1, h = y1 - y0 + 1;
    if (h >= 6 && h <= 120 && h / w >= 2.2 && n / (w * h) >= 0.55) out.push({x0, x1, y0, y1, w, h, cy: (y0 + y1) / 2});
  }
  return out;
}
// three bars with the same x and height: Main -> Sub is 2 rows (one main stat), Sub -> Set Effect n + 1 rows (n substats)
R.findPanels = function (img, loose) {
  const c = orangeComps(img, loose ? isOrangeLoose : isOrange), res = [];
  for (const a of c) for (const b of c) {
    if (b.y0 <= a.y0) continue;
    // a small JPEG blurs the thin bars: their heights differ more there
    const tol = Math.max(2, a.h * 0.3), tolH = loose ? Math.max(3, a.h * 0.5) : tol;
    if (Math.abs(a.x0 - b.x0) > tol || Math.abs(a.h - b.h) > tolH) continue;
    const p = (b.cy - a.cy) / 2; if (p / a.h < 1.4 || p / a.h > 3) continue;
    for (const e of c) {
      if (e.y0 <= b.y0 || Math.abs(a.x0 - e.x0) > tol || Math.abs(a.h - e.h) > tolH) continue;
      const n = (e.cy - b.cy) / p - 1, nr = Math.round(n);
      if (Math.abs(n - nr) > 0.22 || nr < 0 || nr > 4) continue;
      res.push({x0: a.x0, ya: a.cy, yb: b.cy, ye: e.cy, p, n: nr, bh: a.h, fit: Math.abs(n - nr)});
    }
  }
  if (!res.length && !loose) return R.findPanels(img, true);
  if (!res.length) return pairPanels(img, c).concat(pairPanels(img, orangeComps(img, isOrange)));
  return res.sort((u, v) => u.fit - v.fit);
};
// a picture cut off under the substats (no Set Effect bar, 06.11.2026): Main and Sub Stats bars only; the substats are the
// rows under Sub Stats that hold a green value and fit in the picture (at most four)
function pairPanels(img, c) {
  const res = [];
  for (const a of c) for (const b of c) {
    if (b.y0 <= a.y0) continue;
    const tol = Math.max(2, a.h * 0.3);
    if (Math.abs(a.x0 - b.x0) > tol || Math.abs(a.h - b.h) > Math.max(3, a.h * 0.5)) continue;
    const p = (b.cy - a.cy) / 2; if (p / a.h < 1.4 || p / a.h > 3) continue;
    const green = cy => { if (cy + 0.3 * p > img.height) return false; const m = inkMap(img, a.x0 + 3 * p, cy - 0.4 * p, a.x0 + 11.2 * p, cy + 0.4 * p, 'green'); let s = 0; for (let i = 0; i < m.v.length; i++) s += m.v[i]; return s > 0.8 * p; };
    if (!green(a.cy + p)) continue;
    let n = 0; while (n < 4 && green(b.cy + p * (n + 1))) n++;
    if (n >= 3) res.push({x0: a.x0, ya: a.cy, yb: b.cy, ye: b.cy + p * (n + 1), p, n, bh: a.h, fit: 0.5, cut: true});
  }
  return res;
}

// ---------------------------------------------------------------- ink
// how much a pixel is text: 'dark' (names, title), 'green' (values), 'white' (level on the grey pill)
function inkOf(mode, r, g, b) {
  if (mode === 'green') return clamp((g - Math.max(r, b) - 12) / 55, 0, 1);
  if (mode === 'text') return clamp((222 - (0.299 * r + 0.587 * g + 0.114 * b)) / 105, 0, 1);
  const l = 0.299 * r + 0.587 * g + 0.114 * b;
  if (mode === 'white') return clamp((l - 150) / 70, 0, 1) * (Math.max(r, g, b) - Math.min(r, g, b) < 40 ? 1 : 0);
  return clamp((205 - l) / 115, 0, 1) * (Math.max(r, g, b) - Math.min(r, g, b) < 60 ? 1 : 0.3);
}
function inkMap(img, x0, y0, x1, y1, mode) {
  x0 = Math.max(0, Math.round(x0)); y0 = Math.max(0, Math.round(y0)); x1 = Math.min(img.width, Math.round(x1)); y1 = Math.min(img.height, Math.round(y1));
  const w = Math.max(0, x1 - x0), h = Math.max(0, y1 - y0), v = new Float32Array(w * h), D = img.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = ((y0 + y) * img.width + x0 + x) * 4; v[y * w + x] = inkOf(mode, D[o], D[o + 1], D[o + 2]); }
  return {x0, y0, w, h, v};
}
const colSums = (m, ya, yb) => { const c = new Float32Array(m.w); for (let y = ya; y < yb; y++) for (let x = 0; x < m.w; x++) c[x] += m.v[y * m.w + x]; return c; };
const rowSums = (m, xa, xb) => { const r = new Float32Array(m.h); for (let y = 0; y < m.h; y++) for (let x = xa; x < xb; x++) r[y] += m.v[y * m.w + x]; return r; };
// vertical extent of the text in columns xa..xb: the longest stretch of rows with ink
function lineExtent(m, xa, xb, thr) {
  const r = rowSums(m, xa, xb); let best = null, s = -1;
  for (let y = 0; y <= m.h; y++) {
    const on = y < m.h && r[y] > thr;
    if (on && s < 0) s = y;
    if (!on && s >= 0) { if (!best || y - s > best[1] - best[0]) best = [s, y]; s = -1; }
  }
  return best;
}
// runs of columns with ink (glyphs or words), gaps of at least minGap columns separate them
function runs(col, thr, minGap) {
  const out = []; let s = -1, last = -1;
  for (let x = 0; x <= col.length; x++) {
    const on = x < col.length && col[x] > thr;
    if (on) { if (s < 0) s = x; else if (x - last - 1 >= minGap) { out.push([s, last + 1]); s = x; } last = x; }
  }
  if (s >= 0) out.push([s, last + 1]);
  return out;
}
// a glyph or word as a small picture (area average) plus its width/height ratio
function feature(m, xa, xb, ya, yb, GW, GH) {
  const f = new Float32Array(GW * GH), w = xb - xa, h = yb - ya;
  for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) {
    const sx0 = xa + gx * w / GW, sx1 = xa + (gx + 1) * w / GW, sy0 = ya + gy * h / GH, sy1 = ya + (gy + 1) * h / GH;
    let acc = 0, ar = 0;
    for (let y = Math.floor(sy0); y < Math.ceil(sy1); y++) {
      const wy = Math.min(y + 1, sy1) - Math.max(y, sy0); if (wy <= 0 || y < 0 || y >= m.h) continue;
      for (let x = Math.floor(sx0); x < Math.ceil(sx1); x++) {
        const wx = Math.min(x + 1, sx1) - Math.max(x, sx0); if (wx <= 0 || x < 0 || x >= m.w) continue;
        acc += m.v[y * m.w + x] * wx * wy; ar += wx * wy;
      }
    }
    f[gy * GW + gx] = ar ? acc / ar : 0;
  }
  return {f, a: w / Math.max(1, h)};
}
const GW = 10, GH = 16, NW = 48, NH = 12;

// ---------------------------------------------------------------- rows
// one stat row: the name (dark, left) and the value (green, right)
function rowParts(img, G, cy) {
  const p = G.p, m = inkMap(img, G.x0 - 0.1 * p, cy - 0.48 * p, G.x0 + 11.2 * p, cy + 0.48 * p, 'dark');
  const gl = inkMap(img, G.x0 + 3 * p, cy - 0.48 * p, G.x0 + 11.2 * p, cy + 0.48 * p, 'green');
  // value: where the green is, read by luminance (the glyphs' shapes survive a JPEG better than their colour)
  const gc = colSums(gl, 0, gl.h); let ga = -1, gb = -1;
  for (let x = 0; x < gl.w; x++) if (gc[x] > 1.2) { if (ga < 0) ga = x; gb = x + 1; }
  let val = null, g = null, gr = [];
  if (ga >= 0) {
    // the "+" (and on small JPEG pictures the first digit too) is thin and pale, so its green is lost: the value starts at the
    // glyphs left of the green that are closer than half a row height to it (the stat name is much further away)
    const wide = inkMap(img, gl.x0 + ga - 1.4 * p, cy - 0.48 * p, gl.x0 + gb + 0.12 * p, cy + 0.48 * p, 'text');
    const wr = runs(colSums(wide, 0, wide.h), 0.3, 1), gx = gl.x0 + ga - wide.x0;
    let k = wr.findIndex(([, b]) => b > gx);
    if (k > 0) { while (k > 0 && wr[k][0] - wr[k - 1][1] <= 0.45 * p) k--; }
    const left = k >= 0 ? Math.min(wide.x0 + wr[k][0], gl.x0 + ga) : gl.x0 + ga;
    // the same on the right: a pale "%" after the last green glyph (the window's edge is far)
    const wide2 = inkMap(img, gl.x0 + ga, cy - 0.48 * p, Math.min(img.width, gl.x0 + gb + 1.2 * p), cy + 0.48 * p, 'text');
    const wr2 = runs(colSums(wide2, 0, wide2.h), 0.3, 1), gx2 = gl.x0 + gb - wide2.x0;
    let j = wr2.length - 1; while (j >= 0 && wr2[j][0] >= gx2) j--;
    if (j >= 0) { while (j < wr2.length - 1 && wr2[j + 1][0] - wr2[j][1] <= 0.45 * p) j++; }
    const right = j >= 0 ? Math.max(wide2.x0 + wr2[j][1], gl.x0 + gb) : gl.x0 + gb;
    g = inkMap(img, left - 0.12 * p, cy - 0.48 * p, right + 0.12 * p, cy + 0.48 * p, 'text');
    gr = runs(colSums(g, 0, g.h), 0.3, 1);
  }
  if (gr.length) {
    // the line: top and bottom of the tall glyphs (digits, %), so that a comma's tail does not make the line taller
    const ex = gr.map(([a, b]) => lineExtent(g, a, b, 0.25)).filter(Boolean), hmax = Math.max(0, ...ex.map(e => e[1] - e[0]));
    const tall = ex.filter(e => e[1] - e[0] >= 0.75 * hmax);
    if (tall.length) val = {m: g, runs: gr, ext: [Math.min(...tall.map(e => e[0])), Math.max(...tall.map(e => e[1]))], xa: gr[0][0], xb: gr[gr.length - 1][1]};
  }
  // name: dark ink left of the value
  const stop = val ? g.x0 + val.xa - m.x0 - Math.round(0.3 * p) : m.w;
  const ncol = colSums(m, 0, m.h), nr = runs(ncol.subarray(0, Math.max(0, stop)), 0.8, Math.round(p * 0.9));
  let name = null;
  if (nr.length) {
    // the first word group from the left (a gap of almost a row height ends it)
    const [xa, xb] = nr[0], ext = lineExtent(m, xa, xb, 0.6);
    if (ext) name = {m, xa, xb, ext};
  }
  return {name, val};
}
function valueGlyphs(v, T) {
  const [ya, yb] = v.ext, h = yb - ya, out = [];
  const best = (a, b) => { const f = feature(v.m, a, b, ya, yb, GW, GH); let d = Infinity; if (T) for (const list of Object.values(T.glyphs)) for (const t of list) d = Math.min(d, dist(f, t, 0.05)); return {f, d}; };
  // glyphs that touch (small or blurred pictures): a run wider than any glyph is cut where the pieces look most like glyphs
  const split = (xa, xb) => {
    if (xb - xa <= 1.12 * h || !T) { out.push(feature(v.m, xa, xb, ya, yb, GW, GH)); return; }
    let bc = -1, bd = Infinity;
    for (let x = xa + Math.max(2, Math.round(0.2 * h)); x <= xb - Math.max(2, Math.round(0.2 * h)); x++) {
      const l = best(xa, x), r = xb - x > 1.12 * h ? {d: 0.5 * best(x, xb).d + 0.02} : best(x, xb), d = l.d + r.d;
      if (d < bd) { bd = d; bc = x; }
    }
    if (bc < 0) { out.push(feature(v.m, xa, xb, ya, yb, GW, GH)); return; }
    split(xa, bc); split(bc, xb);
  };
  for (const [xa, xb] of v.runs) split(xa, xb);
  return out;
}
// the value text from the glyphs, as "+", digits, maybe "," and one digit, maybe "%" (the best labels that fit this pattern)
function valueText(gl, T) {
  const cls = gl.map(u => { const d = {}; for (const [k, list] of Object.entries(T.glyphs)) d[k] = Math.min(...list.map(t => dist(u, t, 0.05))); return d; });
  const DIG = '0123456789'.split('');
  // states: 0 start, 1 after "+", 2 in the number, 3 after ",", 4 after the decimal digit, 5 after "%"
  const next = (st, c) => st === 0 ? (c === '+' ? 1 : -1) : st === 1 ? (DIG.includes(c) ? 2 : -1) : st === 2 ? (DIG.includes(c) ? 2 : c === ',' ? 3 : c === '%' ? 5 : -1)
    : st === 3 ? (DIG.includes(c) ? 4 : -1) : st === 4 ? (c === '%' ? 5 : -1) : -1;
  let cur = new Map([[0, {cost: 0, s: '', worst: 0}]]);
  for (const d of cls) {
    const nx = new Map();
    for (const [st, e] of cur) for (const [c, dc] of Object.entries(d)) {
      const ns = next(st, c); if (ns < 0) continue;
      const cand = {cost: e.cost + dc, s: e.s + c, worst: Math.max(e.worst, dc)};
      if (!nx.has(ns) || nx.get(ns).cost > cand.cost) nx.set(ns, cand);
    }
    cur = nx;
  }
  const ends = [2, 4, 5].map(st => cur.get(st)).filter(Boolean).sort((a, b) => a.cost - b.cost);
  return ends[0] || null;
}
const nameFeature = n => feature(n.m, n.xa, n.xb, n.ext[0], n.ext[1], NW, NH);
const dist = (u, t, lam) => { let s = 0; for (let i = 0; i < u.f.length; i++) { const d = u.f[i] - t.f[i]; s += d * d; } return s / u.f.length + lam * (u.a - t.a) * (u.a - t.a); };
function classify(u, set, lam) {
  let best = null, bd = Infinity, second = Infinity;
  for (const [k, list] of Object.entries(set)) for (const t of list) { const d = dist(u, t, lam); if (d < bd) { second = Math.min(second, bd); bd = d; best = k; } else if (d < second && k !== best) second = d; }
  return {k: best, d: bd, margin: second - bd};
}

// ---------------------------------------------------------------- title (slot numeral) and level pill
function titleParts(img, G) {
  const p = G.p, m = inkMap(img, G.x0 + 3.5 * p, G.ya - 4.1 * p, G.x0 + 11.2 * p, G.ya - 2.35 * p, 'dark');
  const col = colSums(m, 0, m.h), all = runs(col, 0.6, 1);
  if (!all.length) return null;
  const ext = lineExtent(m, all[0][0], all[all.length - 1][1], 0.8); if (!ext) return null;
  const lh = ext[1] - ext[0], col2 = colSums(m, ext[0], ext[1]);
  // letters, and words split at gaps of more than a quarter of the line height (inside a word 1 to 4 px, between words 7 to 10
  // px at a line height of 22 to 25 px; the gaps inside "III" are 4 to 5 px)
  const letters = runs(col2, 0.5, 1).map(([a, b]) => { const e = lineExtent(m, a, b, 0.3) || [0, 0]; return [a, b, e[1] - e[0]]; }).filter(l => l[2] >= 0.25 * lh || l[1] - l[0] >= 0.25 * lh); // no specks
  const words = []; let cur = null;
  letters.forEach((l, i) => { if (!cur || l[0] - letters[i - 1][1] > 0.27 * lh) words.push(cur = []); cur.push(l); });
  return {m, ext, lh, letters, words};
}
// the numeral, the last word: I is a thin tall bar, V a wide shape
function numeral(t) {
  if (!t || !t.words.length) return null;
  const ls = t.words[t.words.length - 1];
  if (!ls.length || ls.length > 3) return null;
  let s = '';
  for (const [a, b, h] of ls) { const r = (b - a) / t.lh; if (h < 0.55 * t.lh) return null; if (r < 0.33) s += 'I'; else if (r > 0.5 && r < 1.15) s += 'V'; else return null; }
  return ['I', 'II', 'III', 'IV', 'V', 'VI'].includes(s) ? s : null;
}
function pillGlyphs(img, G) {
  const p = G.p, m = inkMap(img, G.x0 + 3.5 * p, G.ya - 2.6 * p, G.x0 + 7.5 * p, G.ya - 1.2 * p, 'white');
  const col = colSums(m, 0, m.h), r = runs(col, 0.6, 1); if (!r.length) return null;
  // the pill's white text: the glyphs inside the grey pill (the light background around it is white too, so only take
  // columns whose rows are not all white)
  const ext = lineExtent(m, r[0][0], r[r.length - 1][1], 0.6); if (!ext) return null;
  return {m, ext, runs: r};
}

// ---------------------------------------------------------------- stats
const NAMES = {'Power Attack': 'Power', 'Quick Attack': 'Quick', 'Set': 'Set', 'Serve': 'Serve', 'Receive': 'Receive', 'Block': 'Block', 'Save': 'Save',
  'Awareness': 'Awareness', 'Strength': 'Strength', 'Reflex': 'Reflex', 'Spirit': 'Spirit', 'Attack Technique': 'AtkTech', 'Defense Technique': 'DefTech'};
R.NAMES = NAMES;
const SEC = ['Awareness', 'Reflex', 'Strength', 'Spirit', 'AtkTech', 'DefTech'];
const keyOf = (st, pct) => SEC.includes(st) ? st : st + (pct ? 'Pct' : 'Flat');
const parseVal = s => { const m = String(s || '').match(/^\+?(\d+(?:[.,]\d+)?)(%?)$/); return m ? {v: parseFloat(m[1].replace(',', '.')), pct: !!m[2]} : null; };
// level from the main value: value = max * (level + 3) / 15
function levelFromMain(st, v, flat) {
  const max = flat ? HFH.POT_MAINVAL.flat : (HFH.POT_MAINVAL[st] || HFH.POT_MAINVAL.pct);
  const lv = Math.round(v * 15 / max - 3);
  if (lv < 0 || lv > 12) return null;
  return Math.abs(max * (lv + 3) / 15 - v) <= Math.max(0.06, max * 0.004) ? lv : null;
}

// ---------------------------------------------------------------- set picture
// the set's picture in the circle left of the title, compared with the 15 pictures in potread_data.js (dark and light parts
// of the figure on a 16 x 16 grid, the part under the "Equipped" banner left out)
function iconFeature(img, G) {
  const p = G.p, cx = G.x0 + (TD() && TD().icon ? TD().icon.cx : 1.7) * p, cy = G.ya + (TD() && TD().icon ? TD().icon.cy : -3.3) * p;
  const rad = (TD() && TD().icon ? TD().icon.r : 1.2) * p, N = 16, f = new Float32Array(N * N * 2), D = img.data;
  for (let gy = 0; gy < N; gy++) for (let gx = 0; gx < N; gx++) {
    let dk = 0, lt = 0, n = 0;
    const x0 = cx - rad + gx * 2 * rad / N, y0 = cy - rad + gy * 2 * rad / N, st = 2 * rad / N;
    for (let y = Math.floor(y0); y < y0 + st; y++) for (let x = Math.floor(x0); x < x0 + st; x++) {
      if (x < 0 || y < 0 || x >= img.width || y >= img.height) continue;
      const o = (y * img.width + x) * 4, r = D[o], g = D[o + 1], b = D[o + 2], l = 0.299 * r + 0.587 * g + 0.114 * b;
      dk += l < 95 ? 1 : 0; lt += l > 200 && Math.max(r, g, b) - Math.min(r, g, b) < 45 ? 1 : 0; n++;
    }
    f[(gy * N + gx) * 2] = n ? dk / n : 0; f[(gy * N + gx) * 2 + 1] = n ? lt / n : 0;
  }
  return f;
}
function matchSet(img, G) {
  const T = TD(); if (!T || !T.icon || !T.icon.sets) return null;
  const f = iconFeature(img, G), N = 16, rows0 = T.icon.skipRows || 0, scores = [];
  for (const [set, t] of Object.entries(T.icon.sets)) {
    let s = 0, n = 0;
    for (let i = rows0 * N; i < N * N; i++) { const dx = Math.hypot((i % N) + 0.5 - N / 2, Math.floor(i / N) + 0.5 - N / 2); if (dx > N / 2) continue; for (let c = 0; c < 2; c++) { const d = f[i * 2 + c] - t[i * 2 + c]; s += d * d; n++; } }
    scores.push([set, s / Math.max(1, n)]);
  }
  scores.sort((a, b) => a[1] - b[1]);
  return {set: scores[0][0], d: scores[0][1], margin: scores.length > 1 ? scores[1][1] - scores[0][1] : 1, alts: scores.slice(0, 3).map(x => x[0]), all: Object.fromEntries(scores)};
}
// the set's name in the title (06.11.2026): the widths of its words in row heights tell the sets apart much better than the
// small picture on small screenshots (measured on 58 screenshots; Rapid Quick Attack, Sharp Sense, Supreme Receive and
// Awareness EnH. estimated from a similar font). Power Rise and Status EnH. have the same widths: there the picture decides.
const SET_WORDS = {'Precise Block': [2.88, 2.19], 'Block Movement': [1.94, 3.85], 'Forceful Guard': [3.21, 2.41], 'Precise Set': [2.88, 1.28],
  'Precise Serve': [2.87, 2.26], 'Power Vibe': [2.58, 1.83], 'Status EnH.': [2.53, 1.58], 'Power Rise': [2.58, 1.59], 'Morale Surge': [2.87, 2.31],
  'Setter Dump': [2.54, 2.40], 'Assist Receive': [2.43, 3.24], 'Rapid Quick Attack': [2.37, 2.28, 2.59], 'Sharp Sense': [2.36, 2.35],
  'Supreme Receive': [3.5, 3.24], 'Awareness EnH.': [4.3, 1.58]};
R.SET_WORDS = SET_WORDS;
function titleSet(t, G) {
  if (!t || t.words.length < 2) return null;
  const ws = t.words.slice(0, -1).map(w => (w[w.length - 1][1] - w[0][0]) / G.p);
  return Object.entries(SET_WORDS).map(([k, v]) => [k, v.length !== ws.length ? 9 : v.reduce((a, x, i) => a + ((ws[i] - x) / x) ** 2, 0) / v.length]).sort((a, b) => a[1] - b[1]);
}
// the set: the title's best names (all within a small distance of the best one), the picture decides between them; without a
// readable title the picture alone
function pickSet(ts, sm) {
  if (!ts || ts[0][1] > 0.03) return sm ? {set: sm.set, by: 'icon', unsure: sm.margin < ((TD() && TD().icon.minMargin) || 0)} : null;
  const lim = ts[0][1] + Math.max(0.002, 2 * ts[0][1]), cands = ts.filter(([, d]) => d <= lim).map(([k]) => k);
  if (cands.length === 1 || !sm) return {set: cands[0], by: 'title', unsure: cands.length > 1};
  const by = cands.map(k => [k, sm.all[k] != null ? sm.all[k] : 9]).sort((a, b) => a[1] - b[1]);
  return {set: by[0][0], by: 'title+icon', unsure: by[1][1] - by[0][1] < ((TD() && TD().icon.minMargin) || 0)};
}

// ---------------------------------------------------------------- reading one piece
R.read = function (img, opt) {
  opt = opt || {};
  const T = TD(), out = {ok: false, issues: []};
  const panels = R.findPanels(img);
  if (!panels.length) { out.issues.push('noPanel'); return out; }
  const G = out.panel = panels[0];
  if (!T) { out.issues.push('noTemplates'); return out; }
  // rows: the main stat and the substats
  const rows = [], cys = [G.ya + G.p].concat(Array.from({length: G.n}, (_, k) => G.yb + G.p * (k + 1)));
  for (const cy of cys) {
    const rp = rowParts(img, G, cy), row = {name: null, text: '', conf: 1};
    if (rp.name) { const c = classify(nameFeature(rp.name), T.names, 0.02); row.name = c.k; row.nameD = c.d; row.nameM = c.margin; }
    if (rp.val) { const vt = valueText(valueGlyphs(rp.val, T), T); if (vt) { row.text = vt.s; row.valD = vt.worst; } }
    rows.push(row);
  }
  out.rows = rows;
  // slot from the title, level from the main value (the pill confirms it)
  const tp = titleParts(img, G), num = numeral(tp);
  out.slotRead = num;
  const sm = matchSet(img, G), ps = pickSet(titleSet(tp, G), sm); out.setRead = Object.assign({}, sm || {}, ps || {});
  const piece = {slot: num, set: ps ? ps.set : null, lv: null, main: null, rolls: {}};
  const mv = parseVal(rows[0] && rows[0].text), mst = rows[0] && rows[0].name ? NAMES[rows[0].name] : null;
  if (!mv || !mst) out.issues.push('main');
  else {
    const flat = !mv.pct;
    piece.lv = levelFromMain(mst, mv.v, flat);
    // a comma lost on a small picture: "+53%" is "+5,3%"
    if (piece.lv == null && !flat && levelFromMain(mst, mv.v / 10, flat) != null) { piece.lv = levelFromMain(mst, mv.v / 10, flat); rows[0].text = '+' + String(mv.v / 10).replace('.', ',') + '%'; }
    if (piece.lv == null) out.issues.push('level');
    // the slot from the main stat where the numeral was not read: Serve flat only on III, a % main never on I, III, V
    if (!piece.slot) { if (flat && mst === 'Serve') piece.slot = 'III'; out.issues.push('slot'); }
    if (piece.slot && !!HFH.POT_FLATSLOT[piece.slot] !== flat) out.issues.push('slotMain');
    if (piece.slot === 'III' && mst !== 'Serve') out.issues.push('slotMain');
    if (piece.slot === 'V' && mst !== 'Receive') out.issues.push('slotMain');
    if (piece.slot === 'I' && piece.set && HFH.setStat(piece.set) !== mst) out.issues.push('setMain');
    if (piece.slot && !HFH.POT_FLATSLOT[piece.slot] && HFH.POT_MAIN[piece.slot] && !HFH.POT_MAIN[piece.slot].includes(mst)) out.issues.push('slotMain');
    piece.main = mst;
  }
  // substats as rolls: every value is a whole number of rolls
  for (const row of rows.slice(1)) {
    const v = parseVal(row.text), st = row.name ? NAMES[row.name] : null;
    if (!v || !st) { out.issues.push('sub'); continue; }
    const k = keyOf(st, v.pct), base = HFH.potSubBase(k), whole = x => { const n = Math.round(x / base); return n >= 1 && n <= 5 && Math.abs(n * base - x) <= base * 0.06 ? n : 0; };
    let n = base ? whole(v.v) : 0;
    // a comma lost on a small picture: "+64%" Spirit is "+6,4%" (at most 5 rolls on one substat)
    if (!n && base && v.pct && whole(v.v / 10)) { n = whole(v.v / 10); row.text = '+' + String(v.v / 10).replace('.', ',') + '%'; }
    if (!n) { out.issues.push('subValue'); continue; }
    if (SEC.includes(st) !== !!v.pct && !v.pct) { out.issues.push('subValue'); continue; }
    piece.rolls[k] = (piece.rolls[k] || 0) + n;
  }
  // rolls: 3 or 4 substats at +0, one more roll at +3, +6, +9 and +12
  const tot = Object.values(piece.rolls).reduce((a, b) => a + b, 0);
  if (piece.lv != null) { const lo = 3 + Math.floor(piece.lv / 3), hi = 4 + Math.floor(piece.lv / 3); if (tot < lo || tot > hi) out.issues.push('rolls'); }
  if (!piece.set) out.issues.push('set'); else if (ps && ps.unsure) out.issues.push('setUnsure');
  out.piece = piece;
  out.ok = !!(piece.set && piece.slot && piece.lv != null && piece.main && tot) && !out.issues.some(x => ['main', 'level', 'sub', 'subValue', 'slotMain', 'setMain', 'rolls'].includes(x));
  return out;
};
// the building blocks, for the training and the tests (tools/potread)
R._ = {orangeComps, inkMap, colSums, runs, lineExtent, feature, rowParts, valueGlyphs, valueText, nameFeature, titleParts, numeral, pillGlyphs, iconFeature, titleSet, pickSet, pairPanels, classify, dist, levelFromMain, parseVal, keyOf, GW, GH, NW, NH};

// ---------------------------------------------------------------- browser: a dropped picture file
R.readFile = function (file) {
  const draw = src => { const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; const x = c.getContext('2d'); x.drawImage(src, 0, 0); return x.getImageData(0, 0, c.width, c.height); };
  const done = img => { const r = R.read(img); r.file = file && file.name; return r; };
  if (root.createImageBitmap) return root.createImageBitmap(file).then(b => { const d = draw(b); if (b.close) b.close(); return done(d); });
  return new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => { const im = new Image(); im.onload = () => res(done(draw(im))); im.onerror = rej; im.src = fr.result; }; fr.onerror = rej; fr.readAsDataURL(file); });
};
})(typeof window !== 'undefined' ? window : globalThis);
