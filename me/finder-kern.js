// Fly High Hub – Teamsuche für jedes Konto (#me/for-you, 24.12.2026): der Rechenkern ohne Browser. window.HFHFinder, module.exports für Tests und Lernen.
//
// Die Bestenliste kennt nur volle Bestteams. Wer nicht genau deren sechs Starter hat, bekam bisher gar kein Team genannt. Hier entsteht es aus den
// eigenen Karten:
//   1. Ein Schätzmodell (me/finder-modell.js) schlägt in einem Augenblick Dutzende gute Teams vor. Gelernt hat es aus Hunderttausenden Teams, die der
//      CC-Simulator durchgespielt hat (tools/me/finder/LIESMICH.md). Es kennt den Wert jeder Karte, jedes Paars, der Bank und der Wechsel, mehr nicht.
//   2. Die Vorschläge spielen im echten Simulator gegeneinander (rennen). Wer vorne liegt, bekommt mehr Matches, und seine Nachbarn (eine Karte, ein
//      Platz, ein Wechsel anders) spielen mit.
//   3. Die Zahl am Ende kommt nur aus frischen Matches. Sonst stünde da das Glück der Suche.
// Karten sind im Modell Platznummern 0..n-1. Ein Team x = {b Boss, m Hauptangreifer, s [6] Start, e [6] am Ende, r [6] Wechsel nach Ballwechsel,
// li Libero, lf für wen er kommt (Platz in LF), x [nur Bank], g Ausrüstung des Hauptangreifers (0 = die beste),
// z [] oder [k, c, t]: auf Platz k spielt dazwischen noch c und geht nach Ballwechsel t wieder, f Punktmacher: 0 = keiner, 1 oder 2 = er macht den wievielten Punkt,
// a Aufschlag-Trick: 1 = der erste Ballwechsel geht absichtlich verloren. Danach dreht sich das Team, und wer auf Platz 2 stand, schlägt den Rest des Matches auf,
// o 1 = das Spiel wählt selbst, wer angreift (fehlt sonst). Nur der Schluss des Rennens probiert das, das Modell kennt es nicht}
// Peak läuft mit demselben Kern: K.peak = true, b = 0 Angriff oder 1 Abwehr, m = wen der Coach stärkt und wer im Angriff immer schlägt (f = 1: Auto), g = welcher Coach.
// Gemessen wird dort nicht in Punkten, sondern im Abstand am Ende eines Matches (5:0 = +5). Die Abwehr spielt ohne Wechsel
// Im Spiel steht kein Spieler zweimal im Team, auch nicht in zwei Fassungen und auch nicht auf der Bank (Aone und Aone BB). fig sagt, wer dieselbe Figur ist
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.HFHFinder = api;
})(typeof self !== 'undefined' ? self : null, function () {
  'use strict';
  const POS = ['WS', 'OP', 'MB', 'S', 'Li'], LF = ['MB', 'S', 'WS', 'OP', 'off'], BOSS = ['receive', 'power', 'quick', 'block'];
  // Welche eigene Specialty den Boss kontert (Receive-Boss: Power, Power-Boss: Block, Quick-Boss: Receive, Block-Boss: Quick) und ab wie vielen Karten
  const KONTER = [1, 3, 0, 2], AB = [5, 4, 4, 4];
  // Karten, die dem ganzen Team helfen, sobald sie selbst einen Punkt gemacht haben (R4 von Tanaka und Daichi). Für sie lohnt sich ein Punktmacher
  const MACHER = [1105, 1101];
  // Wer den Block führen soll, wenn er dabei ist (Kuroo FF, Aone AS), wie in den gemessenen Bestteams: gegen Quick bis 11 % mehr Punkte. Bei allen anderen entscheidet das Spiel selbst:
  // Der höhere Block führt. Den falschen festzulegen, kostet bis 37 % (tools/me/finder/LIESMICH.md)
  const BLOCK = [5302, 5103];
  const ANKER = byte => 13.8 + byte * .03, ANKERP = byte => byte / 25 - 5;   // gemessene Stärke der bekannten Bestteams in einem Byte: log(Punkte + 1 Mio.), in Peak der Abstand
  const STUFEN = [4, 6, 8, 10, 12, 14], stufe = summe => Math.max(0, Math.min(5, Math.round((summe - 4) / 2)));   // alle Skill-Stufen zusammen -> Klasse im Modell

  // cards = {id: [Name, Seltenheit, Position, Schule, Tags 'rpqb']} (me/data.js), ids = Reihenfolge des Modells
  function tabelle(cards, ids, peak) {
    const schulen = [...new Set(ids.map(id => (cards[id] || [])[3]))], figur = id => String((cards[id] || [''])[0]).split(' ')[0], figuren = [...new Set(ids.map(figur))];   // „Aone BB“ -> „Aone“
    return { peak: !!peak, ids, fig: ids.map(id => figuren.indexOf(figur(id))), ix: new Map(ids.map((id, i) => [id, i])), macher: MACHER.map(id => ids.indexOf(id)).filter(i => i >= 0), rar: ids.map(id => (cards[id] || [])[1] || ''), pos: ids.map(id => POS.indexOf((cards[id] || [])[2])),
      schule: ids.map(id => schulen.indexOf((cards[id] || [])[3])), tags: ids.map(id => BOSS.reduce((a, t, i) => ((cards[id] || [])[4] || '').includes(t[0]) ? a | 1 << i : a, 0)) };
  }

  // ---------------------------------------------------------------- Schätzmodell: Summe aus Gewichten, log(Punkte + 1 Mio.)
  // Plätze zählen so, wie das Team den Großteil des Matches steht, beim Aufschlag-Trick also nach der Drehung.
  // Merkmale: Boss, Konter-Tags, Schule, Hauptangreifer (Stufe, Platz, Boss), jede Karte (Stufe, Platz, Boss; r = eingewechselt), wer rausgeht und wann,
  // Libero, Bank, wie viele Zuspieler und Mittelblocker am Ende auf dem Feld stehen (ro), und alle Paare: Hauptangreifer × Karte (xe, xs), zusammen auf dem Feld (p), Starter × Feld danach (q), Bank × Feld (xb). g ist nicht
  // gelernt, sondern gemessen: was Potentials, Memory und Coach des Hauptangreifers gegen diesen Boss bringen (die besten drei Fassungen). fi: Punktmacher je Boss.
  // rb: wann gewechselt wird, je Boss und Trick, ci: wer wann reinkommt, lx und lo: für wen der Libero kommt (je Libero, je Boss), t…: was der Trick ausmacht
  // (je Boss, Hauptangreifer, Karte auf dem Feld, Starter, der geht)
  function plan(n) {
    const o = { n, arten: [] }, add = (k, v) => { o[k] = z; o.arten.push([z, z += v]); }; let z = 0;
    [['b', 4], ['cn', 16], ['sc', 16], ['m', n], ['ml', n * 6], ['ms', 6], ['mb', n * 4], ['c', 2 * n], ['l', 12 * n], ['pe', n * 6], ['cb', n * 4], ['cs', n], ['ls', n * 6],
      ['ps', n * 6], ['csr', n * 4], ['sr', 4], ['k', 5], ['li', n], ['ll', n * 6], ['lb', n * 4], ['lf', 25], ['bx', n], ['xe', n * n], ['xs', n * n], ['p', n * n], ['q', n * n], ['xb', n * n], ['g', n * 12], ['ro', 100], ['fi', 16],
      ['rb', 32], ['ci', n * 4], ['lx', n * 5], ['lo', 20], ['tb', 4], ['tm', n], ['te', n], ['ts', n]].forEach(a => add(...a));
    return Object.assign(o, { size: z });
  }
  const RUND = [5, 0, 1, 2, 3, 4], GERADE = [0, 1, 2, 3, 4, 5];   // Platz nach der Drehung: 2 wird 1, 1 wird 6
  const FELD = new Int32Array(12), SCHULE = new Int32Array(64), TAGS = new Int32Array(4), ROLLE = new Int32Array(5), PLATZ = new Int32Array(400), LIB = [2, 3, 0, 1];
  // schreibt die Merkmale von x nach out und gibt ihre Zahl zurück. lv = Skill-Klasse je Karte
  function merkmale(K, O, x, lv, out) {
    const n = O.n, m = x.m, b = x.b, E = FELD, tag = 1 << KONTER[b], trick = x.a ? 1 : 0, P = trick ? RUND : GERADE, rb = O.rb + trick * 16 + b * 4; let z = 0, ne = 0, subs = 0, cnt = 0, ms = 0, schule = -1;
    SCHULE.fill(0); ROLLE.fill(0); out[z++] = O.b + b; if (K.peak) TAGS.fill(0);
    for (let k = 0; k < 6; k++) {
      const e = x.e[k], a = x.s[k];
      if (K.tags[a] & tag) cnt++; if (K.peak) for (let t = 0; t < 4; t++) if (K.tags[a] & 1 << t) TAGS[t]++;
      if (++SCHULE[K.schule[a]] === 4) schule = K.schule[a];
      ROLLE[K.pos[e]]++;
      if (e === m) { ms = P[k]; continue; }
      const r = e === a ? 0 : n; E[ne++] = e;
      out[z++] = O.c + r + e; out[z++] = O.l + (r + e) * 6 + lv[e]; out[z++] = O.xe + m * n + e; out[z++] = O.pe + e * 6 + P[k]; out[z++] = O.cb + e * 4 + b; if (trick) out[z++] = O.te + e;
      if (r) { const t = x.r[k] - 1; subs++; out[z++] = O.cs + a; out[z++] = O.ls + a * 6 + lv[a]; out[z++] = O.xs + m * n + a; out[z++] = O.ps + a * 6 + P[k]; out[z++] = O.csr + a * 4 + t; out[z++] = O.sr + t; out[z++] = rb + t; out[z++] = O.ci + e * 4 + (x.z[0] === k ? x.z[2] - 1 : t); if (trick) out[z++] = O.ts + a; }
    }
    // Wer nur dazwischen spielt, zählt wie ein Starter, der geht
    const zc = x.z.length ? x.z[1] : -1;
    if (zc >= 0) { const t = x.z[2] - 1; subs++; out[z++] = O.cs + zc; out[z++] = O.ls + zc * 6 + lv[zc]; out[z++] = O.xs + m * n + zc; out[z++] = O.ps + zc * 6 + P[x.z[0]]; out[z++] = O.csr + zc * 4 + t; out[z++] = O.sr + t; out[z++] = rb + t; if (trick) out[z++] = O.ts + zc; }
    if (x.f && K.peak) out[z++] = O.fi + b * 4; else if (x.f) { const w = macher(K, x); if (w >= 0) out[z++] = O.fi + b * 4 + (w === K.macher[0] ? 0 : 2) + x.f - 1; }
    if (trick) { out[z++] = O.tb + b; out[z++] = O.tm + m; }
    const li = x.li; if (K.tags[li] & tag) cnt++; out[z++] = O.lx + li * 5 + x.lf; out[z++] = O.lo + b * 5 + x.lf;
    if (++SCHULE[K.schule[li]] === 4) schule = K.schule[li];
    // Im Club Contest zählt nur, was den Boss kontert. In Peak zählt jede eigene Specialty: Mal kontert sie den Gegner, mal er sie
    if (K.peak) for (let t = 0; t < 4; t++) { if (K.tags[li] & 1 << t) TAGS[t]++; out[z++] = O.cn + t * 4 + Math.max(0, Math.min(3, TAGS[t] - AB[t] + 1)); } else out[z++] = O.cn + b * 4 + Math.max(0, Math.min(3, cnt - AB[KONTER[b]] + 1)); if (schule >= 0) out[z++] = O.sc + schule;
    out[z++] = O.g + (m * 4 + b) * 3 + (x.g || 0); out[z++] = O.m + m; out[z++] = O.ml + m * 6 + lv[m]; out[z++] = O.ms + ms; out[z++] = O.mb + m * 4 + b; out[z++] = O.k + subs;
    out[z++] = O.li + li; out[z++] = O.ll + li * 6 + lv[li]; out[z++] = O.lb + li * 4 + b; out[z++] = O.xe + m * n + li; out[z++] = O.lf + x.lf * 5 + (x.lf < 4 ? Math.min(4, ROLLE[LIB[x.lf]]) : 0);
    out[z++] = O.ro + b * 25 + Math.min(4, ROLLE[3]) * 5 + Math.min(4, ROLLE[2]); E[ne++] = li; const nx = x.x.length;
    for (let j = 0; j < nx; j++) { out[z++] = O.bx + x.x[j]; out[z++] = O.xb + m * n + x.x[j]; }
    for (let i = 0; i < ne; i++) { const p = E[i]; for (let j = i + 1; j < ne; j++) { const q = E[j]; out[z++] = O.p + (p < q ? p * n + q : q * n + p); } for (let j = 0; j < nx; j++) out[z++] = O.xb + x.x[j] * n + p; }
    if (subs) for (let k = 0; k < 6; k++) { const a = x.s[k]; if (a === x.e[k]) continue; for (let j = 0; j < ne; j++) out[z++] = O.q + a * n + E[j]; }
    if (zc >= 0) for (let j = 0; j < ne; j++) out[z++] = O.q + zc * n + E[j];
    return z;
  }
  function schaetze(K, O, W, x, lv) { const z = merkmale(K, O, x, lv, PLATZ); let s = 0; for (let i = 0; i < z; i++) s += W[PLATZ[i]]; return s; }

  // Gewichte aus dem Modellpaket: je Merkmalsart eine Stufe (skala), jedes Gewicht ein Byte. Gelernt ist ein Modell für beide Regionen: Dieselben Karten
  // können in Global und Japan dasselbe. Nur die Ausrüstung des Hauptangreifers (g) ist je Region gemessen, in Japan gibt es mehr Memorys
  function gewichte(M, reg) {
    const O = plan(M.ids.length), W = new Float32Array(O.size), rein = (a, z, roh, von, stufe) => { for (let j = a; j < z; j++) W[j] = (roh.charCodeAt(von + j - a) << 24 >> 24) * stufe; }, alle = atob(M.W.w), g = M.G[reg];
    O.arten.forEach(([a, z], i) => { if (a === O.g) rein(a, z, atob(g.w), 0, g.skala); else rein(a, z, alle, a > O.g ? a - (O.ro - O.g) : a, M.W.skala[i]); });
    for (let b = 0; b < 4; b++) W[O.b + b] += M.W.grund;
    return W;
  }

  // ---------------------------------------------------------------- Teams verändern
  const kopie = x => ({ b: x.b, m: x.m, s: x.s.slice(), e: x.e.slice(), r: x.r.slice(), li: x.li, lf: x.lf, x: x.x.slice(), g: x.g || 0, z: x.z || [], f: x.f || 0, a: x.a || 0, ...(x.o && { o: 1 }) });
  // Dasselbe Team ohne den Aufschlag-Trick (oder mit): so umgestellt, dass jeder dort steht, wo er sonst nach der Drehung stünde
  const drehe = x => { const y = kopie(x), d = x.a ? 5 : 1; for (let k = 0; k < 6; k++) for (const q of ['s', 'e', 'r']) y[q][(k + d) % 6] = x[q][k]; if (x.z && x.z.length) y.z = [(x.z[0] + d) % 6, x.z[1], x.z[2]]; y.a = x.a ? 0 : 1; return y; };
  const schluessel = x => [x.b, x.m, x.s, x.e, x.r.map((r, k) => x.s[k] === x.e[k] ? 0 : r).join(''), x.li, x.lf, x.x.slice().sort((a, b) => a - b), x.g || 0, x.z, x.f, x.a || 0].join('|') + (x.o ? '|o' : '');
  // Wer im Team der Punktmacher wäre (Platznummer, -1 = keiner dabei)
  // Steht eine Figur zweimal im Team?
  const doppelt = (K, x) => { const L = [...new Set([...x.s, ...x.e, ...x.x, x.li, ...x.z.slice(1, 2)])]; return new Set(L.map(i => K.fig[i])).size < L.length; };
  const macher = (K, x) => { for (const i of K.macher) if (x.s.includes(i) || x.e.includes(i) || x.z[1] === i) return i; return -1; };
  // Eigene Karten nach Aufgabe: F Feld, L Libero, M kann Hauptangreifer sein, X hilft von der Bank (bank = Liste der Karten, bei denen der Simulator das zeigt),
  // P kann Punktmacher sein, G wie viele Ausrüstungen für diesen Hauptangreifer gegen diesen Boss gemessen sind (haupt = M.haupt[reg]),
  // T: darf die Suche den Aufschlag-Trick benutzen
  const kader = (K, eigene, bank, haupt, trick) => ({ peak: K.peak, T: !!trick && !K.peak, fig: K.fig, P: K.macher.filter(i => eigene.includes(i)), G: (m, b) => haupt ? ((haupt[K.ids[m]] || [])[b] || [0]).length : 3, F: eigene.filter(i => K.pos[i] !== 4), L: eigene.filter(i => K.pos[i] === 4), M: new Set(eigene.filter(i => K.pos[i] < 3)), X: bank.filter(i => eigene.includes(i)) });
  // Ruft f mit jedem Team auf, das sich in einer Sache unterscheidet. f bekommt immer dasselbe Objekt, wer es behalten will, nimmt kopie()
  function nachbarn(x, A, f) {
    // Wählt im Team x das Spiel den Angreifer (o), so tun es die Nachbarn nicht: Das prüft erst der Schluss von rennen()
    const y = kopie(x), [zk, zc, zt] = x.z, kette = x.z.length > 0, drin = new Set([...x.s, ...x.e, ...x.x]); let subs = kette ? 1 : 0; for (let k = 0; k < 6; k++) if (x.s[k] !== x.e[k]) subs++; delete y.o;
    if (kette) drin.add(zc); const platz = subs < 4 && x.x.length + subs < 6 && !(A.peak && x.b);   // geht noch ein Wechsel?
    const da = new Set([...drin, x.li].map(i => A.fig[i])), geht = (c, statt) => !da.has(A.fig[c]) || statt.some(i => A.fig[i] === A.fig[c]);   // darf c ins Team, wenn die Karten aus statt gehen?
    for (let k = 0; k < 6; k++) {
      const s = x.s[k], e = x.e[k], haupt = e === x.m, wechsel = s !== e;
      for (const c of A.F) {
        if (drin.has(c)) continue;
        const neu = geht(c, []), fs = neu || geht(c, [s]), fe = neu || geht(c, [e]);
        if (haupt) { if ((fs || fe) && A.M.has(c)) { y.s[k] = y.e[k] = y.m = c; y.g = 0; f(y); y.m = x.m; y.s[k] = s; y.e[k] = e; y.g = x.g; } continue; }
        if (wechsel) { if (fe) { y.e[k] = c; f(y); y.e[k] = e; } if (fs) { y.s[k] = c; f(y); y.s[k] = s; } if (neu && platz && !kette && x.r[k] < 4) { y.z = [k, c, x.r[k] + 1]; f(y); y.z = x.z; } }
        else { if (fs) { y.s[k] = y.e[k] = c; f(y); y.s[k] = s; y.e[k] = e; } if (neu && platz) { y.s[k] = c; y.r[k] = 1; f(y); y.s[k] = s; y.r[k] = x.r[k]; } }
      }
      if (wechsel) {
        const hier = zk === k; if (hier) { y.z = []; f(y); if (!haupt) { y.e[k] = zc; f(y); } }   // ohne den dazwischen, oder er bleibt
        if (!haupt || A.M.has(s)) { y.e[k] = s; if (haupt) { y.m = s; y.g = 0; } f(y); y.e[k] = e; y.m = x.m; y.g = x.g; } y.s[k] = e; f(y); y.s[k] = s; y.z = x.z;
        for (let r = 1; r <= (hier ? zt - 1 : 4); r++) if (r !== x.r[k]) { y.r[k] = r; f(y); } y.r[k] = x.r[k];
      } else if (!haupt && A.M.has(e)) { y.m = e; y.g = 0; f(y); y.m = x.m; y.g = x.g; }
      for (let j = k + 1; j < 6; j++) {
        for (const q of ['s', 'e', 'r']) { y[q][k] = x[q][j]; y[q][j] = x[q][k]; } if (zk === k || zk === j) y.z = [zk === k ? j : k, zc, zt];
        f(y); for (const q of ['s', 'e', 'r']) { y[q][k] = x[q][k]; y[q][j] = x[q][j]; } y.z = x.z;
      }
    }
    if (kette) {
      for (const c of A.F) if (!drin.has(c) && geht(c, [zc])) { y.z = [zk, c, zt]; f(y); }
      for (let t = x.r[zk] + 1; t <= 4; t++) if (t !== zt) { y.z = [zk, zc, t]; f(y); }
      for (let k = 0; k < 6; k++) if (k !== zk && x.s[k] !== x.e[k] && x.r[k] < 4) { y.z = [k, zc, Math.max(zt, x.r[k] + 1)]; f(y); }
      y.z = x.z;
    }
    if (A.T) { y.a = 1 - x.a; f(y); y.a = x.a; f(drehe(y)); }
    if (A.peak) { if (!x.b) { y.f = 1 - x.f; f(y); y.f = x.f; } } else if (A.P.some(c => drin.has(c))) for (let p = 0; p < 3; p++) if (p !== x.f) { y.f = p; f(y); } y.f = x.f;
    for (const l of A.L) if (l !== x.li && geht(l, [x.li])) { y.li = l; f(y); } y.li = x.li;
    for (let l = 0; l < 5; l++) if (l !== x.lf) { y.lf = l; f(y); } y.lf = x.lf;
    for (let g = A.G(x.m, x.b) - 1; g >= 0; g--) if (g !== x.g) { y.g = g; f(y); } y.g = x.g;
    for (const c of A.X) {
      if (drin.has(c)) { if (x.x.includes(c)) { y.x = x.x.filter(v => v !== c); f(y); } continue; }
      if (x.x.length + subs < 6) { if (geht(c, [])) { y.x = x.x.concat(c); f(y); } } else for (let j = 0; j < x.x.length; j++) if (geht(c, [x.x[j]])) { y.x = x.x.slice(); y.x[j] = c; f(y); }
    }
  }
  // Zufälliger Anfang um den Hauptangreifer m, mit einem Zuspieler, wenn einer da ist
  function anfang(K, A, m, b, rnd) {
    const eins = L => L[Math.floor(rnd() * L.length)], s = [m], frei = c => !s.some(q => K.fig[q] === K.fig[c]), zu = A.F.filter(c => K.pos[c] === 3 && frei(c)); if (zu.length) s.push(eins(zu));
    for (let i = 0; s.length < 6 && i < 9999; i++) { const c = eins(A.F); if (frei(c)) s.push(c); } if (s.length < 6) return null;
    for (let i = 5; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [s[i], s[j]] = [s[j], s[i]]; }
    return { b, m, s, e: s.slice(), r: [1, 1, 1, 1, 1, 1], li: eins(A.L.filter(frei)), lf: Math.floor(rnd() * 5), x: [], g: 0, z: [], f: 0, a: A.T && rnd() < .5 ? 1 : 0 };
  }
  // Ein bekanntes Team auf ein Konto bringen: Was fehlt, ersetzt die Karte, die nach dem Modell dort am besten passt (die Aufgaben auf dem Feld bleiben: Zuspieler
  // für Zuspieler, Mittelblocker für Mittelblocker, solange es welche gibt). Wer nur dazwischen spielt, fällt weg, wenn er fehlt: Diese Rolle kann kaum jemand sonst.
  // null, wenn der Hauptangreifer, ein Libero oder sechs verschiedene Figuren fehlen. rnd: eine der besten drei statt immer der besten
  function anpassen(K, O, W, x, lv, A, rnd) {
    if (!A.M.has(x.m) || !A.L.length) return null; if (x.a && !A.T) x = drehe(x);
    const y = kopie(x), da = new Set(A.F), drin = new Set(); delete y.o; for (const c of [...x.s, ...x.e]) if (da.has(c)) drin.add(c);
    if (y.z.length) { if (da.has(y.z[1])) drin.add(y.z[1]); else y.z = []; }
    y.x = x.x.filter(c => A.X.includes(c)); const figs = new Set([...drin, ...y.x].map(c => K.fig[c])), Li = A.L.filter(l => !figs.has(K.fig[l])); if (!Li.length) return null;
    if (!A.L.includes(y.li)) y.li = Li[0]; figs.add(K.fig[y.li]);
    const nimm = (alt, setz) => {
      const frei = A.F.filter(c => !figs.has(K.fig[c])), gleich = frei.filter(c => K.pos[c] === K.pos[alt]), L = [];
      for (const c of gleich.length ? gleich : frei) { setz(c); L.push([schaetze(K, O, W, y, lv), c]); }
      if (!L.length) return false; L.sort((p, q) => q[0] - p[0]); const c = L[rnd ? Math.floor(rnd() * Math.min(3, L.length)) : 0][1]; setz(c); figs.add(K.fig[c]); return true;
    };
    // Lücken zuerst mit irgendeiner Karte füllen, damit das Modell immer ein ganzes Team schätzt. Erst wer am Ende steht, dann die Starter
    const luecken = []; for (let k = 0; k < 6; k++) { const fest = x.s[k] === x.e[k]; if (!da.has(x.e[k])) luecken.push([x.e[k], k, fest ? 'se' : 'e']); if (!fest && !da.has(x.s[k])) luecken.push([x.s[k], k, 's']); }
    const f = A.F.find(c => !figs.has(K.fig[c])); if (luecken.length && f == null) return null; for (const [, k, w] of luecken) for (const q of w) y[q][k] = f;
    for (const [alt, k, w] of luecken) if (!nimm(alt, c => { for (const q of w) y[q][k] = c; })) return null;
    if (y.li !== x.li) { const andere = new Set([...y.s, ...y.e, ...y.x, ...y.z.slice(1, 2)].map(c => K.fig[c])); let v = -1e9, b = y.li; for (const l of Li) { if (andere.has(K.fig[l])) continue; y.li = l; const s = schaetze(K, O, W, y, lv); if (s > v) { v = s; b = l; } } y.li = b; }
    y.g = 0; if (!K.peak && macher(K, y) < 0) y.f = 0; return y;
  }
  // Die bekannten Bestteams dieser Region gegen diesen Boss (27 Byte je Team, gebaut in tools/me/finder/vorlagen.cjs), auf das Konto gebracht: die n, die am meisten
  // versprechen. Wie stark jedes voll ausgebaut ist, wurde beim Packen gemessen (Byte 26). Das Modell schätzt nur noch, was die Änderungen für dieses Konto kosten:
  // So steht auch ein Team mit ganz neuen Karten an der richtigen Stelle, die das Modell noch kaum kennt. Teams mit Aufschlag-Trick stehen zweimal drin, auch ohne ihn
  function vorlagen(K, O, W, M, reg, b, lv, A, n) {
    const roh = atob(M.vor[reg][b]), L = new Map(), z = i => roh.charCodeAt(i), sechs = i => [0, 1, 2, 3, 4, 5].map(k => z(i + k)), voll = new Uint8Array(O.n).fill(5);
    for (let o = 0; o < roh.length; o += 27) {
      const r = z(o + 13) | z(o + 14) << 8, x = { b, m: z(o), s: sechs(o + 1), e: sechs(o + 7), r: [0, 1, 2, 3, 4, 5].map(k => 1 + (r >> 2 * k & 3)), li: z(o + 15), lf: z(o + 16), x: [17, 18, 19, 20, 21].map(k => z(o + k)).filter(i => i < 255), g: 0,
        z: z(o + 22) < 255 ? [z(o + 22), z(o + 23), z(o + 24)] : [], f: z(o + 25) & 3, a: z(o + 25) >> 2 }; if (x.a && !A.T) continue; const y = anpassen(K, O, W, x, lv, A); if (!y) continue;
      const m = schaetze(K, O, W, y, lv), v = (K.peak ? ANKERP : ANKER)(z(o + 26)) + m - schaetze(K, O, W, x, voll), k = schluessel(y); if (!L.has(k) || L.get(k).v < v) L.set(k, { x: y, v, m });
    }
    return [...L.values()].sort((p, q) => q.v - p.v).slice(0, n);
  }
  // Die Wechsel eines Teams aus der Liste ([[Ballwechsel, raus, rein] …], bei Teams der Peak-Meta [{r, out, in} …]) als e, r, z. null = mehr, als ein Team der Suche haben kann
  function wechsel(t, nr) {
    const e = t.s.slice(), r = [1, 1, 1, 1, 1, 1]; let z = [];
    for (const [wann, raus, rein] of (t.subs || []).map(u => Array.isArray(u) ? u : [u.r, u.out, u.in]).sort((p, q) => p[0] - q[0])) {
      const k = e.indexOf(raus), w = Math.max(1, Math.min(4, wann)); if (k < 0) return null;
      if (e[k] === t.s[k]) { e[k] = rein; r[k] = w; } else if (!z.length && w > r[k]) { z = [k, nr(e[k]), w]; e[k] = rein; } else return null;
    }
    return { e, r, z };
  }
  // Ein Team aus der Liste (me/sparen.js strongest: gemessenes Bestteam mit deinem Ersatz darin, t = {main, s, subs, li, bank, tak}) als Team der Suche. null = lässt sich hier nicht abbilden
  function ausListe(K, bank, b, t) {
    if (!t || !t.tak || !t.li || t.s.some(id => !id)) return null;
    const nr = id => K.ix.has(id) ? K.ix.get(id) : -1, w = wechsel(t, nr); if (!w) return null; const { e, r, z } = w;
    const x = { b, m: nr(t.main), s: t.s.map(nr), e: e.map(nr), r, li: nr(t.li), lf: Math.max(0, LF.indexOf(t.tak.lf || 'off')), x: [], g: 0, z, f: K.macher.includes(nr(t.tak.fi)) ? Math.min(2, +t.tak.fp || 1) : 0, a: t.tak.cd ? 1 : 0 };
    x.x = t.bank.map(nr).filter(i => bank.includes(i) && !x.e.includes(i) && !x.s.includes(i) && x.z[1] !== i);
    return e.includes(t.main) && ![x.m, x.li, ...x.s, ...x.e, ...z.slice(1, 2)].some(i => i < 0) && new Set(x.s).size === 6 && new Set(x.e).size === 6 && !doppelt(K, x) ? x : null;
  }
  // Dasselbe für Peak: Die Liste sagt nicht, wen der Coach stärkt und wer im Angriff schlägt. Das bestimmt das Modell
  function ausPeakListe(K, O, W, lv, bank, b, t) {
    if (!t || !t.li || t.s.some(id => !id)) return null; const nr = id => K.ix.has(id) ? K.ix.get(id) : -1, w = wechsel(b ? { s: t.s } : t, nr); if (!w) return null;
    const s = t.s.map(nr), e = w.e.map(nr), { r, z } = w, li = nr(t.li), dabei = new Set([...s, ...e, li, ...z.slice(1, 2)]), x = (t.bank || t.bench || []).map(nr).filter(i => bank.includes(i) && !dabei.has(i));
    let best = null, v = -1e9; if ([li, ...s, ...e, ...z.slice(1, 2)].some(i => i < 0) || new Set(s).size < 6 || new Set(e).size < 6) return null;
    for (const m of e) if (K.pos[m] < 3) for (let lf = 0; lf < 5; lf++) for (let f = 0; f < (b ? 1 : 2); f++) { const y = { b, m, s, e, r, li, lf, x, g: 0, z, f, a: 0 }, q = schaetze(K, O, W, y, lv); if (q > v) { v = q; best = y; } }
    return best && !doppelt(K, best) ? best : null;
  }
  // Immer zum besten Nachbarn, bis das Modell keinen besseren mehr kennt
  function klettern(K, O, W, x, lv, A, max = 40) {
    let v = schaetze(K, O, W, x, lv);
    for (let i = 0; i < max; i++) { let y = null, w = v + 1e-6; nachbarn(x, A, z => { const s = schaetze(K, O, W, z, lv); if (s > w) { w = s; y = kopie(z); } }); if (!y) break; x = y; v = w; }
    return { x, v };
  }

  // Die n besten Nachbarn laut Modell, d = Abstand zu x
  function umfeld(K, O, W, x, lv, A, n) {
    const v = schaetze(K, O, W, x, lv), L = [];
    nachbarn(x, A, y => { const d = schaetze(K, O, W, y, lv) - v; if (L.length < n || d > L[L.length - 1].d) { L.push({ d, x: kopie(y) }); L.sort((p, q) => q.d - p.d); if (L.length > n) L.pop(); } });
    return L;
  }

  // ---------------------------------------------------------------- Rennen: Das Modell schlägt vor, der Simulator entscheidet
  // SM = so weit liegt das Modell bei einem einzelnen Team daneben, SP = Streuung eines einzelnen Matches (beides in log). Die Punkte eines Teams
  // werden als log(Mittel + 1 Mio.) verglichen, wie im Modell
  // In Peak zählt der Abstand am Ende des Matches (−5 bis +5), dazu der Sieg selbst wie zwei Punkte mehr: Mit dem Abstand allein lägen Teams vorne, die hoch gewinnen,
  // aber seltener. zahl ist so geteilt, dass ein Match gleich weit streut wie der Abstand, den das Modell gelernt hat
  const MASS = { cc: { SM: .16, SP: .22, zahl: v => v, wert: v => Math.log(v + 1e6) }, peak: { SM: .7, SP: 3.2, zahl: v => (v + 2 * Math.sign(v)) / 1.55, wert: v => v } };
  // helfer rechnet (im Browser verteilt auf mehrere Worker):
  //   vorlagen(n) -> n bekannte Bestteams für dieses Konto [{x, v, m}] (m = was das Modell allein sagt)   klettern([{m, seed}] oder [{x}]) -> [{x, v}]   umfeld(x, n) -> die n besten Nachbarn laut Modell [{x, d}] (d = Abstand zu x)   spielen([{x, von, n}]) -> [[Punkte …]]
  // ende() = true: Zeit ist um, jetzt nur noch den Schluss spielen
  async function rennen({ K, O, W, lv, A, b, helfer, dazu = [], mit = [], matches = 5000, seed = 1, angreifer = 10, starts = 5, schluss = 300, melde = () => {}, ende = () => false }) {
    const { SM, SP, zahl, wert } = MASS[K.peak ? 'peak' : 'cc'], rnd = zufall(seed), T = new Map(), schief = [0, 0, 0]; let gespielt = 0, runde = 0;
    // art 0 = Vorschlag des Modells, 1 = aus einem bekannten Bestteam, 2 = Nachbar eines Teams, das schon gespielt hat
    const rein = (x, p, s, art) => { if (!x || doppelt(K, x)) return; if (x.f && !K.peak && macher(K, x) < 0) x.f = 0; const k = schluessel(x); if (T.has(k)) return; T.set(k, { x, p, s, art, n: 0, sum: 0, roh: 0 }); };
    const mittel = c => wert(c.sum / c.n);
    // Schätzung aus Modell und Matches: Je mehr ein Team gespielt hat, desto weniger zählt das Modell. schief = so viel liegt die Schätzung dieser Art
    // bei diesem Konto im Mittel daneben
    const rate = c => { const a = 1 / (c.s * c.s), d = c.n / (SP * SP), p = c.p + schief[c.art]; c.v = c.n ? (p * a + mittel(c) * d) / (a + d) : p; c.u = Math.sqrt(1 / (a + d)); return c.v; };
    const vorne = n => [...T.values()].filter(c => c.n).sort((p, q) => rate(q) - rate(p)).slice(0, n);
    const spiele = async liste => { const R = await helfer.spielen(liste.map(j => ({ x: j.c.x, von: j.c.n, n: j.n }))); liste.forEach((j, i) => { for (const v of R[i]) { j.c.sum += zahl(v); j.c.roh += v; j.c.n++; gespielt++; if (j.c.neu) j.c.neu.push(v); } }); };
    const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(6.283185307 * rnd());

    const kopf = [...A.M].map(m => [m, W[O.m + m] + W[O.ml + m * 6 + lv[m]] + W[O.mb + m * 4 + b] + W[O.g + (m * 4 + b) * 3]]).sort((p, q) => q[1] - p[1]).slice(0, angreifer);
    // Zwei Sorten Vorschläge: die bekannten Bestteams, auf dieses Konto gebracht, und was das Modell von selbst findet. Die besten zwölf Vorlagen klettern auch noch
    const vor = await helfer.vorlagen(24), zwoelf = vor.slice(0, 12), start = await helfer.klettern([...zwoelf.map(c => ({ x: c.x })), ...kopf.flatMap(([m]) => Array.from({ length: starts }, () => ({ m, seed: Math.floor(rnd() * 1e9) })))]);
    // dazu = Teams, die mitspielen sollen, weil die Seite sie schon kennt. Sie stehen vorne, damit sie sicher in der ersten Runde sind. mit = weitere Vorschläge ohne Platz im Schluss
    dazu.filter(x => A.T || !x.a).forEach(x => rein(x, schaetze(K, O, W, x, lv), SM, 1)); const kennt = dazu.map(x => T.get(schluessel(x))).filter(Boolean);
    mit.forEach(x => rein(x, schaetze(K, O, W, x, lv), SM, 1)); vor.forEach(c => rein(c.x, c.v, SM, 1)); zwoelf.forEach((c, i) => rein(start[i].x, c.v + start[i].v - c.m, SM, 1)); start.slice(zwoelf.length).sort((p, q) => q.v - p.v).forEach(c => rein(c.x, c.v, SM, 0));
    // Alle Vorlagen und die besten Vorschläge spielen zwei Matches: Liegt die Schätzung bei diesem Konto insgesamt zu hoch oder zu niedrig?
    const alleT = [...T.values()], erste = [1, 0].map(a => alleT.filter(c => c.art === a).slice(0, a ? 36 : 24)); await spiele(erste.flat().map(c => ({ c, n: 2 })));
    for (const L of erste) if (L.length) schief[L[0].art] = L.reduce((a, c) => a + mittel(c) - c.p, 0) / L.length;
    while (gespielt < matches * .8 && !ende()) {
      if (runde++ % 2 === 0) for (const [c, near] of await Promise.all(vorne(4).map(async c => [c, await helfer.umfeld(c.x, 14)]))) near.forEach(q => rein(q.x, rate(c) + q.d, Math.hypot(SM * .625, c.u * .7), 2));
      // Wer mit etwas Glück der Beste sein könnte, spielt weiter (Thompson-Auswahl): 24-mal würfeln, je vier Matches
      const alle = [...T.values()]; alle.forEach(rate); const dran = new Map();
      for (let i = 0; i < 24; i++) { let best = null, h = -1e9; for (const c of alle) { const v = c.v + c.u * gauss(); if (v > h) { h = v; best = c; } } dran.set(best, (dran.get(best) || 0) + 4); }
      await spiele([...dran].map(([c, n]) => ({ c, n })));
      const f = vorne(1)[0]; melde({ x: f.x, punkte: f.roh / f.n, n: f.n, gespielt, teams: T.size, anteil: Math.min(1, gespielt / matches) });
    }
    // Schluss: die besten fünf spielen es aus, danach die besten zwei. Angezeigt werden nur diese frischen Matches. Endet die Suche früher (Zeit um, „Reicht mir“),
    // ist auch der Schluss kürzer
    const fuenf = [...new Set([...vorne(5), ...kennt])], rest = Math.max(schluss, Math.min(matches - gespielt, gespielt / 4));
    fuenf.forEach(c => { c.neu = []; }); await spiele(fuenf.map(c => ({ c, n: Math.ceil(rest / 2 / fuenf.length) })));
    // Das bekannte Team ist bis zuletzt dabei: So ist das Ergebnis nie schwächer als das, was ohne Suche schon dasteht
    fuenf.sort((p, q) => rate(q) - rate(p)); const zwei = [...new Set([...fuenf.slice(0, 2), ...kennt])]; await spiele(zwei.map(c => ({ c, n: Math.ceil(rest / 4) })));
    // Peak: Zwei fast gleich gute Teams sind auch nach 300 Matches kaum zu trennen. Dann bleibt es beim bekannten, das viel länger gemessen ist
    zwei.sort((p, q) => rate(q) - rate(p)); const w = K.peak && kennt[0] && rate(zwei[0]) - rate(kennt[0]) < Math.hypot(zwei[0].u, kennt[0].u) ? kennt[0] : zwei[0], n = w.neu.length, punkte = w.neu.reduce((a, v) => a + v, 0) / n, streu = Math.sqrt(w.neu.reduce((a, v) => a + (v - punkte) ** 2, 0) / (n - 1));
    // Club Contest: Gesucht wird mit einem festen Angreifer. Voll ausgebaut ist es manchmal besser, wenn das Spiel selbst wählt (Bokuto ScF: bis 8 %), in kleineren Konten
    // kostet es oft 10 bis 30 %. Darum spielt das beste Team dieselben Startwerte noch einmal so (oder mit festem Angreifer, wenn es schon so gespielt hat). Nur klar besser zählt, und die Zahl dafür kommt aus frischen Matches
    let frei = null; if (!K.peak) {
      const y = kopie(w.x); if (y.o) delete y.o; else y.o = 1; const d = (await helfer.spielen([{ x: y, von: w.n - n, n }]))[0].map((v, i) => v - w.neu[i]), m = d.reduce((a, v) => a + v, 0) / n, s = Math.sqrt(d.reduce((a, v) => a + (v - m) ** 2, 0) / (n - 1) / n);
      if (m > 2 * s && m > .01 * punkte) { const [alt, neu] = await helfer.spielen([w.x, y].map(x => ({ x, von: 600000, n }))), mit = L => L.reduce((a, v) => a + v, 0) / n; if (mit(neu) > mit(alt)) frei = { x: y, L: neu, p: mit(neu) }; }
    }
    // Was jede Karte bringt: Abstand zum besten Team ohne sie, das mindestens acht Matches hinter sich hat (d in log, negativ = so viel fehlt dann)
    const viel = [...T.values()].filter(c => c.n >= 8), hat = (x, i) => x.li === i || x.s.includes(i) || x.e.includes(i) || x.x.includes(i) || x.z[1] === i, top = rate(w);
    const ohne = [...new Set([...w.x.s, ...w.x.e, w.x.li, ...w.x.x, ...w.x.z.slice(1, 2)])].map(i => { const v = Math.max(...viel.filter(c => !hat(c.x, i)).map(rate)); return { i, d: v - top }; }).filter(o => isFinite(o.d)).sort((p, q) => p.d - q.d);
    // Dieselbe Zahl frischer Matches für das Team, das die Seite schon kannte: Um wie viel ist das gefundene besser?
    let bekannt = 0, neben = null; if (dazu[0]) { const R = kennt[0] ? kennt[0].neu : (await helfer.spielen([{ x: dazu[0], von: 500000, n: Math.max(200, n) }]))[0]; neben = R; bekannt = R.reduce((a, v) => a + v, 0) / R.length; }
    if (frei) { const s = Math.sqrt(frei.L.reduce((a, v) => a + (v - frei.p) ** 2, 0) / (n - 1)); return { x: frei.x, punkte: frei.p, n, einzeln: frei.L, dazu: bekannt, dazuEinzeln: neben, genau: 1.96 * s / Math.sqrt(n) / frei.p, gespielt, teams: T.size, ohne }; }
    return { x: w.x, punkte, n, einzeln: w.neu, dazu: bekannt, dazuEinzeln: neben, genau: 1.96 * streu / Math.sqrt(n) / punkte, gespielt, teams: T.size, ohne };   // genau = halbe Breite des 95-%-Bereichs als Anteil
  }

  // ---------------------------------------------------------------- Welche neue Karte bringt am meisten?
  const hat = (x, i) => x.li === i || x.s.includes(i) || x.e.includes(i) || x.x.includes(i) || x.z[1] === i;
  // Teams mit der neuen Karte c, die das Modell gut findet: um das Team x herum, aus den bekannten Bestteams und ganz neu aufgebaut. lv und A kennen die Karte schon
  // d = Abstand zu x laut Modell, v = Schätzung aus einem bekannten Bestteam
  function neueKarte(K, O, W, M, reg, b, lv, A, x, c) {
    const basis = schaetze(K, O, W, x, lv), nah = [], L = [], da = new Set(), rein = (y, q) => { if (!hat(y, c) || doppelt(K, y)) return; const k = schluessel(y); if (!da.has(k)) { da.add(k); L.push({ x: y, ...q }); } };
    nachbarn(x, A, y => { if (!hat(y, c)) return; const d = schaetze(K, O, W, y, lv) - basis; if (nah.length < 3 || d > nah[nah.length - 1].d) { nah.push({ d, x: kopie(y) }); nah.sort((p, q) => q.d - p.d); if (nah.length > 3) nah.pop(); } });
    // klettern, ohne die Karte wieder zu verlieren
    const fest = y => { let v = schaetze(K, O, W, y, lv); for (let i = 0; i < 40; i++) { let z = null, w = v + 1e-6; nachbarn(y, A, q => { if (!hat(q, c)) return; const s = schaetze(K, O, W, q, lv); if (s > w) { w = s; z = kopie(q); } }); if (!z) break; y = z; v = w; } return { x: y, v }; };
    for (const q of nah) { rein(q.x, { d: q.d, nah: 1 }); const k = fest(q.x); rein(k.x, { d: k.v - basis }); }
    vorlagen(K, O, W, M, reg, b, lv, A, 60).filter(q => hat(q.x, c)).slice(0, 4).forEach((q, i) => { rein(q.x, { v: q.v }); if (i < 3) { const k = fest(q.x); rein(k.x, { v: q.v + k.v - q.m }); } });
    const kopf = [...A.M].map(m => [m, W[O.m + m] + W[O.ml + m * 6 + lv[m]] + W[O.mb + m * 4 + b]]).sort((p, q) => q[1] - p[1]).slice(0, 5).map(p => p[0]); if (A.M.has(c) && !kopf.includes(c)) kopf.push(c);
    const rnd = zufall(99 + c), Z = [];
    for (const m of kopf) for (let j = 0; j < 2; j++) { let y = null; for (let t = 0; t < 60 && !(y && hat(y, c)); t++) y = anfang(K, A, m, b, rnd); if (y && hat(y, c)) Z.push(fest(y)); }
    Z.sort((p, q) => q.v - p.v).slice(0, 4).forEach(k => rein(k.x, { d: k.v - basis }));
    return L;
  }
  // x = bestes Team ohne neue Karte, kand = Plätze der Karten, die jemand holen könnte. Alle spielen gegeneinander, wer vorne liegt, spielt mehr. Am Ende stehen frische Matches
  // Erst ein schnelles Rennen über alle Karten. Für die besten paar läuft danach eine kurze ganze Suche (rennen()) mit der Karte im Kader, und eine ohne: Sonst
  // sähe jede Karte gut aus, nur weil noch einmal gesucht wurde
  //   helfer wie bei rennen(), dazu neu(c, x) -> neueKarte() und mit(c) -> derselbe Helfer für den Kader mit c. spielen/umfeld nehmen c = die neue Karte, die mit einer Kopie dabei ist
  //   kader(c) -> { lv, A } mit dieser Karte, c = null: ohne
  // Ergebnis: basis = das Team ohne neue Karte, karten = [{c, x, werte}] mit den frischen Matches je Team, beste zuerst
  async function neukarten({ K, O, W, b, x, kand, helfer, kader, frisch = 200, stufen = [[10, 400, 100], [4, 1200, 300]], melde = () => {}, ende = () => false }) {
    const { SM, SP, zahl, wert } = MASS[K.peak ? 'peak' : 'cc'], schnitt = L => L.reduce((a, v) => a + v, 0) / L.length, [basis] = await helfer.spielen([{ x, von: 700000, n: frisch }]), top = wert(schnitt(basis.map(zahl)));
    let gespielt = frisch; const RUNDEN = [[16, 3, 8, 1], [10, 3, 16, 1]], ganz = kand.length * 32 + 1500 + stufen.reduce((a, [n, m, s]) => a + (n + 1) * (m + s / 2), 0) + 5 * frisch;
    const rate = q => { const a = 1 / (q.s * q.s), d = q.n / (SP * SP); return q.n ? (q.p * a + wert(q.sum / q.n) * d) / (a + d) : q.p; }, best = t => t.L.reduce((p, q) => rate(q) > rate(p) ? q : p);
    const spiele = async (P, n) => { if (!P.length) return; const R = await helfer.spielen(P.map(([t, q]) => ({ x: q.x, c: t.c, von: q.n, n }))); P.forEach(([, q], i) => { for (const v of R[i]) { q.sum += zahl(v); q.n++; gespielt++; } }); melde({ anteil: Math.min(.98, gespielt / ganz), gespielt }); };
    const karte = (q, p, s) => ({ x: q.x, p, s, n: 0, sum: 0 }), ordne = L => L.sort((p, q) => rate(best(q)) - rate(best(p)));
    const T = (await Promise.all(kand.map(async c => ({ c, L: (await helfer.neu(c, x)).map(q => karte(q, q.v == null ? top + q.d : q.v, q.nah ? SM * .625 : SM)) })))).filter(t => t.L.length);
    const oben = (t, n) => t.L.slice().sort((p, q) => rate(q) - rate(p)).slice(0, n).map(q => [t, q]);
    await spiele(T.flatMap(t => oben(t, 8)), 4); let R = ordne(T);
    for (const [viele, je, n, um] of RUNDEN) {
      if (ende()) break; R = R.slice(0, viele);
      if (um) {
        const U = await Promise.all(R.map(t => helfer.umfeld(best(t).x, 10, t.c))), neu = [];
        R.forEach((t, i) => { const p = rate(best(t)), da = new Set(t.L.map(q => schluessel(q.x))); for (const q of U[i].slice(0, 6)) if (!da.has(schluessel(q.x))) { const z = karte(q, p + q.d, SM * .625); t.L.push(z); neu.push([t, z]); } }); await spiele(neu, 4);
      }
      await spiele(R.flatMap(t => oben({ ...t, L: t.L.filter(q => q.n) }, je).map(([, q]) => [t, q])), n); ordne(R);
    }
    // Die besten bekommen eine kurze ganze Suche, dazu eine ohne neue Karte. Verglichen wird mit dem Team, das ohne sie am Ende vorne liegt
    // Erst kurz für zehn Karten, dann gründlicher für die vorderen: Manche Karte lohnt sich erst in einem ganz anderen Team, das findet das schnelle Rennen nicht
    let fertig = [null, ...R].map(t => ({ c: t ? t.c : null, x: t ? best(t).x : x, dazu: [], v: 0 }));
    for (const [n, matches, schluss] of stufen) {
      const L = fertig.filter(t => t.c == null).concat(fertig.filter(t => t.c != null).slice(0, n)), neu = [];
      // In der zweiten Runde kennt jede Suche auch die Teams der anderen, mit eigenen Karten gefüllt. Sonst bekäme eine Karte das Lob für ein Team, das auch ohne sie geht
      const alle = fertig.filter(t => t.da).map(t => t.x);
      for (const t of L) {
        if (ende() && (neu.length > 2 || fertig[0].da)) break;
        const k = kader(t.c), E = await rennen({ K, O, W, b, ...k, helfer: helfer.mit(t.c), dazu: [t.x, ...t.dazu], mit: alle.map(y => anpassen(K, O, W, y, k.lv, k.A)).filter(Boolean), matches, schluss, seed: 11 + matches, angreifer: 6, starts: 3, ende, melde: f => melde({ anteil: Math.min(.98, (gespielt + f.gespielt) / ganz), gespielt: gespielt + f.gespielt }) });
        gespielt += E.gespielt; neu.push({ c: t.c, x: E.x, dazu: [t.x], v: schnitt(E.einzeln.map(zahl)), da: 1 });
      }
      // War die Zeit mitten in einer Runde um, bleibt für den Rest das Team aus der Runde davor
      if (neu.length) { const da = new Set(neu.map(t => t.c)); fertig = [...neu, ...L.filter(t => t.da && !da.has(t.c))].sort((p, q) => (q.c == null) - (p.c == null) || q.v - p.v); }
    }
    fertig = fertig.filter(t => t.da).slice(0, stufen[stufen.length - 1][0] + 1); gespielt += fertig.length * frisch;
    const F = await helfer.spielen(fertig.map(t => ({ x: t.x, c: t.c, von: 700000, n: frisch }))), punkte = w => schnitt(w.map(zahl)), ohne = fertig.length && punkte(F[0]) > punkte(basis) ? { x: fertig[0].x, werte: F[0] } : { x, werte: basis };
    return { basis: ohne.werte, x: ohne.x, gespielt, karten: fertig.map((t, i) => ({ ...t, werte: F[i] })).filter(t => t.c != null && hat(t.x, t.c)).sort((p, q) => punkte(q.werte) - punkte(p.werte)) };
  }

  // ---------------------------------------------------------------- Aus Platznummern wird ein vollständiges Team für den Simulator
  // Skill-Stufen zu einer Summe: erst S4 (Bond-Skill), dann S1, S2, S3, wie es fast alle hochziehen. R-Karten sind mit 2/2/2/3 voll, alle anderen mit 3/3/3/5
  const verteilt = (summe, max) => { const v = [1, 1, 1, 1]; let r = summe - 4; for (const i of [3, 0, 1, 2]) { const d = Math.max(0, Math.min(r, max[i] - 1)); v[i] += d; r -= d; } return v; };
  // E = {HFH, D} (Simulator), M = Modellpaket: pots, aus[reg][Platz][Aufgabe] = [Potentials, Memory], haupt[reg][id][Boss] = [[Potentials, Memory, Coach] …], pas, cheer
  // Aufgaben: B bleibt auf dem Feld, S startet und geht, I kommt rein, X nur Bank, L Libero
  function bauer(E, M) {
    const { HFH, D } = E, ch = id => D.charById[id], klon = o => JSON.parse(JSON.stringify(o));
    const skills = (id, summe) => { const c = ch(id), max = HFH.skillMaxOf(c), v = verteilt(summe || 14, ['S1', 'S2', 'S3', 'S4'].map(k => max[k])), o = {}; ['S1', 'S2', 'S3', 'S4'].forEach((k, i) => { if (c.skills[k]) o[k] = Math.min(max[k], v[i]); }); return o; };
    // stand(Platz) = Summe der Skill-Stufen, {S1..S4} oder ein ganzer Spieler mit eigener Ausrüstung (id, lv, skill, memory, pot). werte = kontoWerte() oder eine Funktion (Team) => kontoWerte()
    function team(reg, x, stand, werte) {
      const id = i => M.ids[i], spieler = (i, art) => {
        const a = M.aus[reg][i][art] || M.aus[reg][i].B, s = stand(i); if (s && s.id) return klon(s);
        const p = { id: id(i), lv: 80, skill: s && typeof s === 'object' ? klon(s) : skills(id(i), s), pot: klon(M.pots[a[0]]) };
        if (a[1]) p.memory = { id: a[1], lv: 5 };
        return p;
      };
      const t = { slots: {}, bench: [], subs: [], setterSlot: 'auto', attackPolicy: 'smart', priority: [], bondStar: 5, specialty: 'auto', cheer: klon(M.cheer), collLv: 5, collLvs: {} }, m = id(x.m);
      x.s.forEach((c, k) => {
        const bleibt = x.e[k] === c, z = x.z[0] === k ? x.z[1] : -1; t.slots[k + 1] = spieler(c, bleibt ? 'B' : 'S'); if (bleibt) return;
        t.subs.push({ afterRally: x.r[k] || 1, out: id(c), in: id(z < 0 ? x.e[k] : z) }); t.bench.push(spieler(x.e[k], 'I'));
        if (z >= 0) { t.subs.push({ afterRally: x.z[2], out: id(z), in: id(x.e[k]) }); t.bench.push(spieler(z, 'S')); }
      });
      if (x.a) t.concedeFirst = true;   // der Simulator rechnet dann mit null bis zwei eigenen Schlägen, bevor der Ball fällt
      if (x.f && !E.regeln) { const p = MACHER.find(q => [...Object.values(t.slots), ...t.bench].some(c => c.id === q)); if (p) { t.finisher = p; t.finishPoint = x.f; } }
      x.x.forEach(c => t.bench.push(spieler(c, 'X'))); t.libero = spieler(x.li, 'L'); t.liberoFor = LF[x.lf] || 'MB';
      // Das Team aus der Liste kann mit Ersatz einen Hauptangreifer haben, den die Suche nie nähme (einen Zuspieler): Er spielt mit der Ausrüstung seiner Position
      const g = (M.haupt[reg][m] || [])[x.b], h = g ? g[x.g || 0] || g[0] : [...M.aus[reg][x.m].B, 7], H = [...Object.values(t.slots), ...t.bench].find(p => p.id === m);
      if (!(stand(x.m) || {}).id) { H.pot = klon(M.pots[h[0]]); H.memory = h[1] ? { id: h[1], lv: 5 } : null; }
      const pos = ch(m).pos; t.coach = { id: h[2], lv: 3, level: 15, basic: 210, rating: 0, pas: M.pas[h[2] === 1 ? 'quick' : 'sonst'].map(q => ({ pos: q[0] || pos, t: q[1], v: q[2].slice() })), target: m };
      // Peak: Im Angriff tippst du deinen Hauptangreifer jedes Mal selbst an, oder das Spiel wählt (f = 1). Eine Abwehr spielt immer auf Auto
      if (E.regeln) { t.opening = []; t.attackRest = x.b || x.f ? null : m; t.blockLead = null; } else { t.opening = x.o ? [] : [m, m, m, m]; t.attackRest = x.o ? null : m; t.blockLead = BLOCK.find(q => [...Object.values(t.slots), ...t.bench].some(p => p.id === q)) || null; }
      return Object.assign(t, werte ? klon(typeof werte === 'function' ? werte(t) : werte) : {});
    }
    // Was im Konto für jedes Team gilt: Cheers, Sammlungs-Bonds, Sterne der Team-Bonds. Genauso rechnet der CC-Simulator (simTeamOf in cc/index.html), damit dort
    // dieselbe Zahl steht. k = {cheer, coll, bstar} aus dem Profil „Mein Account“, wer(id) = eigener Spieler oder null
    function kontoWerte(k, wer) {
      const c = k.coll || {}, stern = {}; for (const [b, v] of Object.entries(k.bstar || {})) if (D.bondById[b] && +v) stern[b] = +v;
      return { cheer: HFH.cheerTeam(k.cheer || HFH.cheerDefault()), collLv: c.def || 0, collLvs: c.lv || {}, collAuto: HFH.collAutoFrom(wer), collScan: !!c.scan, bondStars: stern };
    }
    const seedOf = i => 1000 + i * 7919;   // dieselben Startwerte wie auf der CC-Seite
    const match = (reg, t, b, i) => new HFH.Sim(D, t, Object.assign(HFH.defaultCC(), { oppSpecialty: BOSS[b], region: reg }), seedOf(i), {}).run();
    // n Matches ab dem i-ten Startwert. Der Simulator verändert das Team beim Spielen, darum jedes Mal eine frische Kopie
    // Peak: E = {HFH, D, regeln}, gegner = fertige Teams der anderen Seite, reihum. Ergebnis = Abstand am Ende aus unserer Sicht
    const spiele = (reg, t, b, von, n, gegner) => { const s = JSON.stringify(t), o = []; for (let i = von; i < von + n; i++) {
      const wir = JSON.parse(s), sie = JSON.parse(gegner[i % gegner.length]), r = new HFH.PvP(D, b ? sie : wir, b ? wir : sie, E.regeln, seedOf(i), orte[reg]).run(); o.push((r.score[0] - r.score[1]) * (b ? -1 : 1)); } return o; };
    const orte = { gl: {}, jp: { ccA: { region: 'jp' }, ccB: { region: 'jp' } } };
    // Die gemessenen Peak-Teams der anderen Seite in vier Stufen, vom schwächsten bis zum stärksten, so ausgebaut wie das eigene Konto: voll oder mit einer Kopie je SP und UR.
    // Wer der stärkste ist, hängt davon ab, darum gibt es zwei Ranglisten (M.stufen: Plätze in M.gegner, gemessen beim Packen)
    const gegner = (reg, b, gegen) => { const T = M.gegner[reg][1 - b], R = M.stufen ? M.stufen[reg][1 - b][gegen === 'voll' ? 0 : 1].map(i => T[i]) : T, z = R.length / 4; return [0, 1, 2, 3].map(s => R.slice(Math.round(s * z), Math.round((s + 1) * z))).map(S => S.map(g => {
      const p = q => { const [id, k, mem, lv] = q, c = ch(id); return { id, lv: 80, skill: skills(id, gegen === 'voll' ? 14 : c.rarity === 'SP' || c.rarity === 'UR' ? 4 : c.rarity === 'SSR' ? 8 : 14), pot: k < 0 ? null : klon(M.gpots[k]), memory: mem ? { id: mem, lv } : null }; };
      return JSON.stringify(Object.assign(klon(M.gleich), g.t, { slots: Object.fromEntries(g.s.map((q, i) => [i + 1, p(q)])), libero: p(g.l), bench: g.b.map(p), cheer: M.cheer })); })); };
    const spielen = (reg, t, b, von, n) => { const s = JSON.stringify(t), o = []; for (let i = 0; i < n; i++) o.push(match(reg, JSON.parse(s), b, von + i).score); return o; };
    // Wie viel vom Ergebnis der Hauptangreifer selbst macht (0 bis 1), im Schnitt über n Matches
    const anteil = (reg, t, b, n) => { const s = JSON.stringify(t); let er = 0, alle = 0; for (let i = 0; i < n; i++) for (const p of match(reg, JSON.parse(s), b, i).per) { alle += p.power; if (p.id === (t.attackRest || t.coach.target)) er += p.power; } return alle ? er / alle : 0; };
    return { team, spielen, spiele, gegner, anteil, skills, kontoWerte };
  }

  // Peak: gegen welche der vier Stufen wird gesucht? Die schwerste, gegen die das Team im Schnitt noch höchstens einen halben Punkt verliert, sonst die leichteste. d = Abstand je Stufe
  const passt = d => { for (let i = d.length - 1; i > 0; i--) if (d[i] >= -.5) return i; return 0; };
  // zwei Stufen Gegner abwechselnd: Auch wer erst wenige Matches hat, traf so beide
  const mische = (a, b) => { const o = []; for (let i = 0; i < Math.max(a.length, b.length) * 2; i++) { const l = i % 2 ? b : a; if (l.length) o.push(l[(i >> 1) % l.length]); } return o; };
  // mulberry32: gleicher Startwert, gleiche Folge
  const zufall = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  return { POS, LF, BOSS, KONTER, AB, ANKER, STUFEN, stufe, tabelle, plan, merkmale, schaetze, gewichte, kopie, drehe, schluessel, doppelt, macher, MASS, ANKERP, kader, nachbarn, anfang, anpassen, vorlagen, ausListe, ausPeakListe, klettern, umfeld, rennen, hat, neueKarte, neukarten, bauer, passt, mische, zufall };
});
