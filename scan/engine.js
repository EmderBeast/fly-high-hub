// Team-Scanner (13.12.2026): erkennt die Karten einer Aufstellung auf einem Screenshot, ganz im Browser.
// Zwei Bildarten: das Spiel (Team Lineup, Match Guess, CC-Aufstellung) und der CC-Simulator des Hubs.
// Weg: 1) Kartenrahmen finden (Kanten-Vorlage + feste Anordnung 3 oben / 4 unten), 2) jede Karte mit den Bildern
// aller 167 Karten vergleichen (nur die Pixel der Figur zählen, nicht der Hintergrund), mit kleiner Verschiebung/Größe.
// Läuft im Browser (Canvas-Pixel) und in Node (Tests mit sharp). Keine fremden Bibliotheken.
(function (root) {
  'use strict';

  // ---------- Integralbild: Mittelwert jedes Rechtecks in O(1), damit Größe und Lage frei wählbar sind
  function integral(img) {
    const {w, h, data} = img, W = w + 1, n = W * (h + 1);
    const R = new Float64Array(n), G = new Float64Array(n), B = new Float64Array(n);
    for (let y = 0; y < h; y++) {
      let r = 0, g = 0, b = 0;
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4; r += data[i]; g += data[i + 1]; b += data[i + 2];
        const k = (y + 1) * W + x + 1; R[k] = R[k - W] + r; G[k] = G[k - W] + g; B[k] = B[k - W] + b;
      }
    }
    return {w, h, W, R, G, B};
  }
  // Rechteck [x0,x1)x[y0,y1) (Kommazahlen erlaubt, auf ganze Pixel gerundet) als Mittelwert
  function boxMean(II, x0, y0, x1, y1, out, o) {
    const {w, h, W, R, G, B} = II;
    let a = Math.max(0, Math.min(w - 1, Math.floor(x0))), c = Math.max(a + 1, Math.min(w, Math.ceil(x1)));
    let b = Math.max(0, Math.min(h - 1, Math.floor(y0))), d = Math.max(b + 1, Math.min(h, Math.ceil(y1)));
    const k1 = b * W + a, k2 = b * W + c, k3 = d * W + a, k4 = d * W + c, n = (c - a) * (d - b);
    out[o] = (R[k4] - R[k2] - R[k3] + R[k1]) / n; out[o + 1] = (G[k4] - G[k2] - G[k3] + G[k1]) / n; out[o + 2] = (B[k4] - B[k2] - B[k3] + B[k1]) / n;
  }
  // Ausschnitt (x,y,bw,bh) auf tw x th Pixel bringen (RGB, Float32)
  function sample(II, x, y, bw, bh, tw, th, out) {
    out = out || new Float32Array(tw * th * 3);
    const sx = bw / tw, sy = bh / th;
    for (let j = 0; j < th; j++) for (let i = 0; i < tw; i++) boxMean(II, x + i * sx, y + j * sy, x + (i + 1) * sx, y + (j + 1) * sy, out, (j * tw + i) * 3);
    return out;
  }

  // ---------- Vergleichsbilder: Atlas (RGBA) -> je Karte Farben + Maske der Figur, in zwei Auflösungen
  function makeRefs(atlas, meta, mode) {
    const [tw, th] = meta[mode], cols = meta.cols, cards = meta.cards;
    const lv = [[tw, th], [tw >> 1, Math.round(th / 2)]];
    const refs = lv.map(([w, h]) => ({w, h, list: []}));
    for (let k = 0; k < cards.length; k++) {
      const ox = (k % cols) * tw, oy = Math.floor(k / cols) * th;
      lv.forEach(([w, h], L) => {
        const f = tw / w, fy = th / h, px = [], col = [];
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
          let r = 0, g = 0, b = 0, a = 0, n = 0;
          for (let yy = Math.floor(j * fy); yy < Math.floor((j + 1) * fy); yy++) for (let xx = Math.floor(i * f); xx < Math.floor((i + 1) * f); xx++) {
            const q = ((oy + yy) * atlas.w + ox + xx) * 4; const al = atlas.data[q + 3]; r += atlas.data[q] * al; g += atlas.data[q + 1] * al; b += atlas.data[q + 2] * al; a += al; n++;
          }
          if (a / n > 235) { px.push(j * w + i); col.push(r / a, g / a, b / a); }   // nur sicher deckende Pixel der Figur
        }
        refs[L].list.push({k, id: cards[k].id, px: Int32Array.from(px), col: Float32Array.from(col)});
      });
    }
    return {mode, levels: refs, cards};
  }

  // Fehler eines Ausschnitts gegen eine Karte: mittlere Farbabweichung über die Figur, gedeckelt (Abzeichen, Zahlen stören wenig).
  // Helligkeit wird angeglichen (abgedunkelte Screenshots, andere Farbprofile), höchstens Faktor 0,5 bis 2,6.
  function err(S, ref) {
    const px = ref.px, col = ref.col, n = px.length; if (!n) return 999;
    let ss = 0, sr = 0;
    for (let t = 0; t < n; t++) { const q = px[t] * 3, c = t * 3; ss += S[q] + S[q + 1] + S[q + 2]; sr += col[c] + col[c + 1] + col[c + 2]; }
    let g = ss > 1 ? sr / ss : 1; if (g < 0.5) g = 0.5; else if (g > 2.6) g = 2.6;
    let s = 0, s1 = 0;
    for (let t = 0; t < n; t++) {
      const q = px[t] * 3, c = t * 3;
      let d = Math.abs(S[q] * g - col[c]) + Math.abs(S[q + 1] * g - col[c + 1]) + Math.abs(S[q + 2] * g - col[c + 2]);
      if (d > 150) d = 150; s += d;
      let e = Math.abs(S[q] - col[c]) + Math.abs(S[q + 1] - col[c + 1]) + Math.abs(S[q + 2] - col[c + 2]);
      if (e > 150) e = 150; s1 += e;
    }
    return Math.min(s, s1 * 1.0) / n;
  }

  // Eine Karte erkennen: kleine Suche über Größe und Lage, erst grob alle Karten, dann die besten genau
  function matchSlot(II, R, box, opt) {
    opt = opt || {};
    const sc = opt.scales || [0.94, 0.97, 1, 1.03, 1.06], sh = opt.shifts || [-0.04, -0.02, 0, 0.02, 0.04];
    const L0 = R.levels[0], L1 = R.levels[1];
    const pl = [];
    for (const s of sc) for (const dx of sh) for (const dy of sh) {
      const bw = box.w * s, bh = box.h * s;
      pl.push({x: box.x + box.w * dx + (box.w - bw) / 2, y: box.y + box.h * dy + (box.h - bh) / 2, w: bw, h: bh});
    }
    const S1 = pl.map(p => sample(II, p.x, p.y, p.w, p.h, L1.w, L1.h));
    const allow = opt.allow;   // Set erlaubter IDs (z. B. nur eigene Karten), sonst alle
    const coarse = [];
    for (const r of L1.list) {
      if (allow && !allow.has(r.id)) continue;
      let best = 1e9, bi = 0; for (let p = 0; p < pl.length; p++) { const e = err(S1[p], r); if (e < best) { best = e; bi = p; } }
      coarse.push({k: r.k, e: best, p: bi});
    }
    coarse.sort((a, b) => a.e - b.e);
    const top = coarse.slice(0, opt.top || 12), S0 = new Map(), out = [];
    for (const c of top) {
      const r = L0.list[c.k]; let best = 1e9, bp = 0;
      for (let p = 0; p < pl.length; p++) {
        let S = S0.get(p); if (!S) { S = sample(II, pl[p].x, pl[p].y, pl[p].w, pl[p].h, L0.w, L0.h); S0.set(p, S); }
        const e = err(S, r); if (e < best) { best = e; bp = p; }
      }
      out.push({id: r.id, k: r.k, e: best, box: pl[bp]});
    }
    out.sort((a, b) => a.e - b.e);
    return out;
  }

  // ---------- Kanten (Gradientenbetrag) eines Bildes in gegebener Rasterweite; ringsum P leere Zellen Rand,
  // damit angeschnittene Karten (Bild endet mitten in der unteren Reihe) noch zählen
  function gradMap(II, cell, P) {
    P = P || 0;
    const iw = Math.floor(II.w / cell), ih = Math.floor(II.h / cell), gw = iw + 2 * P, gh = ih + 2 * P;
    const L = new Float32Array(iw * ih), t = new Float32Array(3);
    for (let j = 0; j < ih; j++) for (let i = 0; i < iw; i++) { boxMean(II, i * cell, j * cell, (i + 1) * cell, (j + 1) * cell, t, 0); L[j * iw + i] = 0.299 * t[0] + 0.587 * t[1] + 0.114 * t[2]; }
    const E = new Float32Array(gw * gh);
    for (let j = 1; j < ih - 1; j++) for (let i = 1; i < iw - 1; i++) {
      const k = j * iw + i;
      const gx = L[k - iw + 1] + 2 * L[k + 1] + L[k + iw + 1] - L[k - iw - 1] - 2 * L[k - 1] - L[k + iw - 1];
      const gy = L[k + iw - 1] + 2 * L[k + iw] + L[k + iw + 1] - L[k - iw - 1] - 2 * L[k - iw] - L[k - iw + 1];
      E[(j + P) * gw + i + P] = Math.sqrt(gx * gx + gy * gy);
    }
    return {gw, gh, E, P};
  }

  // Vorlage (Kanten eines typischen Kartenrahmens) über das ganze Bild schieben: normierte Korrelation je Lage
  function corrMap(G, T) {
    const {gw, gh, E} = G, {tw, th, v} = T, ow = gw - tw + 1, oh = gh - th + 1;
    if (ow < 1 || oh < 1) return null;
    const C = new Float32Array(ow * oh);
    // lokale Energie per Integral der Quadrate
    const W = gw + 1, I2 = new Float64Array(W * (gh + 1)), I1 = new Float64Array(W * (gh + 1));
    for (let y = 0; y < gh; y++) { let s = 0, s1 = 0; for (let x = 0; x < gw; x++) { const e = E[y * gw + x]; s += e * e; s1 += e; I2[(y + 1) * W + x + 1] = I2[y * W + x + 1] + s; I1[(y + 1) * W + x + 1] = I1[y * W + x + 1] + s1; } }
    const N = tw * th;
    for (let y = 0; y < oh; y++) for (let x = 0; x < ow; x++) {
      let s = 0;
      for (let j = 0; j < th; j++) { const r = (y + j) * gw + x, q = j * tw; for (let i = 0; i < tw; i++) s += v[q + i] * E[r + i]; }
      const a = y * W + x, b = a + tw, c = (y + th) * W + x, d = c + tw;
      const e2 = I2[d] - I2[b] - I2[c] + I2[a], e1 = I1[d] - I1[b] - I1[c] + I1[a];
      const varE = e2 - e1 * e1 / N;
      C[y * ow + x] = varE > 1e-6 ? s / Math.sqrt(varE) : 0;   // v ist mittelwertfrei und auf Länge 1 normiert
    }
    return {ow, oh, C};
  }

  // ---------- Anordnung je Bildart. Einheit: Breite u der Karten-Box der oberen Reihe; Box-Höhe = u * ar.
  // Obere Reihe Pos 1, 6, 5 (Abstand st), untere Reihe Libero, 2, 3, 4 (Abstand sb, Box bs-mal so groß), Reihenabstand gap,
  // Mitte der unteren Reihe um dcx gegen die obere verschoben. Der CC-Sim ordnet je nach Fensterbreite enger/weiter an:
  // deshalb werden Abstand (k) und Reihenabstand (g) beim Suchen mitgeschätzt.
  // Spiel gemessen an Match Guess + Team Lineup (13.12.2026), CC an zwei Hub-Screenshots.
  const LAYOUTS = {
    game: {ar: 358 / 234, st: 1.59, sb: 1.635, bs: 1.034, gap: 1.74, dcx: -0.05, ks: [0.96, 1, 1.04], gs: [1.62, 1.68, 1.74, 1.8, 1.86]},
    cc: {ar: 72 / 48, st: 1.523, sb: 1.523, bs: 1, gap: 1.659, dcx: -0.15, ks: [0.88, 0.94, 1, 1.06], gs: [1.5, 1.6, 1.7, 1.8, 1.9, 2.0, 2.1, 2.2]}
  };
  const POS = [1, 6, 5, 'L', 2, 3, 4];
  // Plätze relativ zur linken oberen Box (Einheiten von u)
  function offsets(Lo, k, g) {
    const st = Lo.st * k, sb = Lo.sb * k, cx = st + Lo.dcx * k, bx0 = cx - 1.5 * sb;
    return [[0, 0, 1], [st, 0, 1], [2 * st, 0, 1], [bx0, g, Lo.bs], [bx0 + sb, g, Lo.bs], [bx0 + 2 * sb, g, Lo.bs], [bx0 + 3 * sb, g, Lo.bs]];
  }
  function boxesFor(mode, x, y, u, k, g) {
    const Lo = LAYOUTS[mode]; k = k || 1; g = g || Lo.gap;
    return offsets(Lo, k, g).map(([ox, oy, s], i) => { const w = u * s, h = w * Lo.ar; return {pos: POS[i], x: x + ox * u - (w - u) / 2, y: y + oy * u, w, h}; });
  }

  // Kartenrahmen finden: für viele Kartengrößen die Kanten-Vorlage über das Bild schieben, beste Summe über alle 7 Plätze
  function locate(II, mode, tmpl, onProg) {
    const Lo = LAYOUTS[mode], T = tmpl[mode]; if (!T) return null;
    const minU = 0.05 * II.w, maxU = 0.26 * II.w; let best = null;
    const us = []; for (let u = minU; u <= maxU; u *= 1.06) us.push(u);
    const combos = []; for (const k of Lo.ks) for (const g of Lo.gs) combos.push({k, g, o: offsets(Lo, k, g).map(([ox, oy]) => [Math.round(ox * T.cu), Math.round(oy * T.cu)])});
    us.forEach((u, ui) => {
      const cell = u / T.cu;   // Rasterweite: u entspricht T.cu Zellen
      if (cell < 1) return;
      const P = Math.ceil(T.th * 0.6), G = gradMap(II, cell, P), M = corrMap(G, T); if (!M) return;
      const {ow, oh, C} = M;
      for (const cb of combos) {
        const o = cb.o;
        for (let y = 0; y < oh; y++) for (let x = 0; x < ow; x++) {
          let s = 0, ok = 0;
          for (let i = 0; i < 7; i++) { const X = x + o[i][0], Y = y + o[i][1]; if (X < 0 || Y < 0 || X >= ow || Y >= oh) { s -= 0.3; continue; } s += C[Y * ow + X]; ok++; }
          if (ok >= 5 && (!best || s > best.s)) best = {s, u, k: cb.k, g: cb.g, x: (x + T.ox - P) * cell, y: (y + T.oy - P) * cell, cell};
        }
      }
      if (onProg) onProg((ui + 1) / us.length);
    });
    return best;
  }

  // ---------- alles zusammen: beide Bildarten probieren; die Anordnung mit der kleineren Fehlersumme gewinnt
  function scan(img, R, tmpl, opt) {
    opt = opt || {};
    const II = img.R ? img : integral(img), prog = f => { if (opt.onProg) opt.onProg(f); };
    const modes = ['game', 'cc'].filter(m => R[m] && LAYOUTS[m]), cand = [];
    modes.forEach((mode, mi) => {
      const L = locate(II, mode, tmpl, f => prog((mi + f * 0.5) / modes.length * 0.45));
      if (!L) return;
      // ganze Anordnung fein nachschieben: grob jede Karte gegen alle Bilder, kleinste Fehlersumme gewinnt
      const L1 = R[mode].levels[1], buf = new Float32Array(L1.w * L1.h * 3);
      const slotErr = b => { sample(II, b.x, b.y, b.w, b.h, L1.w, L1.h, buf); let m = 999; for (const r of L1.list) { if (opt.allow && !opt.allow.has(r.id)) continue; const e = err(buf, r); if (e < m) m = e; } return m; };
      const texOf = b => {   // Struktur in der Box; ein leerer Platz (nur Spielfeld + Plus) hat kaum welche
        const S = sample(II, b.x + b.w * 0.15, b.y + b.h * 0.1, b.w * 0.7, b.h * 0.7, 12, 12), mu = [0, 0, 0];
        for (let k = 0; k < 144; k++) for (let c = 0; c < 3; c++) mu[c] += S[k * 3 + c] / 144;
        let v = 0; for (let k = 0; k < 144; k++) for (let c = 0; c < 3; c++) v += (S[k * 3 + c] - mu[c]) ** 2;
        return Math.sqrt(v / 432) / Math.max(30, (mu[0] + mu[1] + mu[2]) / 3);
      };
      let bestG = null;
      const tryG = (f, dx, dy) => {
        const u = L.u * f, bx = boxesFor(mode, L.x + dx * L.u - (u - L.u) / 2, L.y + dy * L.u, u, L.k, L.g);
        const es = bx.map(slotErr).sort((a, b) => a - b), sc = es.slice(0, 6).reduce((a, b) => a + b, 0) / 6;   // ein leerer/verdeckter Platz zählt nicht mit
        if (!bestG || sc < bestG.sc) bestG = {sc, bx, f, dx, dy};
      };
      for (const f of [0.94, 1, 1.06]) for (let dy = -0.18; dy <= 0.181; dy += 0.09) for (let dx = -0.18; dx <= 0.181; dx += 0.09) tryG(f, dx, dy);
      const g0 = bestG;
      for (const f of [g0.f * 0.97, g0.f, g0.f * 1.03]) for (const dy of [-0.04, 0, 0.04]) for (const dx of [-0.04, 0, 0.04]) if (f !== g0.f || dx || dy) tryG(f, g0.dx + dx, g0.dy + dy);
      const flat = bestG.bx.filter(b => texOf(b) < 0.18).length;   // mehr als ein leerer Platz: wohl keine Aufstellung
      cand.push({mode, loc: L, g: bestG, texOf, rank: bestG.sc + 15 * Math.max(0, flat - 1)});
      prog((mi + 1) / modes.length * 0.45);
    });
    if (!cand.length) return null;
    cand.sort((a, b) => a.rank - b.rank);
    const {mode, loc, g} = cand[0];
    const slots = g.bx.map((b, i) => {
      const m0 = matchSlot(II, R[mode], b, {scales: [0.92, 0.96, 1, 1.04, 1.08], shifts: [-0.08, -0.04, 0, 0.04, 0.08], top: 8, allow: opt.allow});
      const m = matchSlot(II, R[mode], m0[0].box, {scales: [0.97, 1, 1.03], shifts: [-0.02, 0, 0.02], top: 8, allow: new Set(m0.map(c => c.id))});
      const tex = cand[0].texOf(b);
      prog(0.45 + 0.55 * (i + 1) / g.bx.length);
      const c = m.slice(0, 6), sure = c.length > 1 ? c[1].e - c[0].e : 99;
      return {pos: b.pos, box: m[0].box, cands: c, tex, empty: tex < 0.18 && c[0].e > 58, sure: c[0].e < 80 && sure >= 6};
    });
    const used = slots.filter(s => !s.empty);
    return {mode, loc, slots, meanE: used.length ? used.reduce((a, s) => a + s.cands[0].e, 0) / used.length : 999, alt: cand.slice(1).map(c => ({mode: c.mode, sc: +c.rank.toFixed(1)})), sc: cand[0].rank};
  }

  const API = {integral, sample, makeRefs, matchSlot, gradMap, corrMap, locate, boxesFor, scan, LAYOUTS, err};
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.HFHScan = API;
})(typeof self !== 'undefined' ? self : this);
