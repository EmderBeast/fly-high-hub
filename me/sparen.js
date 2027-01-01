// Fly High Hub – Sparplan "Worauf sparen?" (15.12.2026). Emder: "du wirst ja sehen was leute für teams und charactere haben etc.
// du kennst ja auch die banner die bald rauskommen. dann sollst du vorschläge machen was man sich als nächstes holen sollte für
// peak oder für cc" + Resonance Swap ("welcher character sich lohnen würde dafür weil er nicht viel nutzen hat") + Peak-Starter
// für die Konter-Specialty zählen als genutzt, außer ein anderer Spieler im Team gibt dieselbe Specialty schon.
//
// Läuft im Browser (me/, window.HFHSave) und in Node (Discord-Bot, HFH Client: require). Keine Abhängigkeiten.
// Daten: me/data.js (window.HFHME, tools/me/build.cjs). Eingaben je Spieler:
//   O      Set der Karten-IDs, die er hat          sk   Map id -> Summe der Skill-Stufen (Resonanz, 4 = R1 … 14 = R6)
//   res    {diamonds, spTickets, pity}             at     wann das stand (Zeit des Logins), sonst jetzt
//   stock / perDay / passes = was dazukommt, siehe purse(); ohne Angabe die Einnahmen eines aktiven Spielers aus dem Diamanten-Rechner
//   peakF  seine Peak-Aufstellung {court:[6], libero, bench:[]} aus dem Konto-Mitschnitt (0x0B01, Modus Peak), sonst null
//   ccF    seine CC-Aufstellung (gleiches Format) oder null
// Regeln:
//   - CC-Wert einer Karte = um wie viel seine Teams besser werden, wenn er sie hat, minus heute. Je Boss-Typ zählt das stärkste Team, das mit seinen
//     Karten geht: die Bestteams, die im Hub stehen, auch mit Ersatz für Karten, die ihm fehlen, und das eigene Bestteam jeder Karte (Tierliste v2),
//     siehe felder(). Nie nur ein Tausch ins Meta-Team. Score in % des stärksten Teams im Spiel (Mittel der 4 Boss-Typen).
//   - Peak-Wert = dasselbe mit den Teams der Peak-Meta (Abwehr: wie oft es hält, Angriff: Siegquote), in Prozentpunkten.
//   - Kosten wie der Pull-Planer im Wiki (Spieldateien): 150 Diamanten oder 1 SP-Ticket je Zug, 0,1 % je Zug, ab Zug 91 +0,32 % je
//     Zug, Zug 140 sicher; die Pity zählt über alle SP-Banner weiter und beginnt nach jedem SP bei 0. Bei Zug 10 und 50 kommen Tickets zurück.
//     Japan (24.12.2026, Spieltabellen vom 12.12., an keinem Japan-Konto nachgeprüft): 300 Diamanten je Zug, ab Zug 81 +0,22 % je Zug, sonst gleich.
//   - Plan = die bezahlbaren Banner, mit denen seine Teams im Schnitt der nächsten Monate am stärksten sind; jedes muss mindestens 1 % bringen. Was zuerst endet, wird zuerst bezahlt, mit dem Guthaben am
//     letzten Tag des Banners (heute + Einnahmen bis dahin − schon geplante Züge). Banner, Termine, Kosten und Guthaben sind dieselben wie im
//     Diamanten-Rechner und im Pull-Planer (wiki/lib/diacore.js); das prüft tools/dia/gleich-test.cjs, auch dass die Suche keinen besseren Plan übersieht.
//   - Resonance Swap tauscht die Resonanz (Skill-Stufen) zweier Karten derselben Seltenheit aus der Event-Liste. Quelle = Karte mit
//     viel Resonanz, die er in keinem Modus braucht; Ziel = Spieler seines besten Teams mit wenig Resonanz. Wert = wie viel
//     stärker das eigene Bestteam des Ziels mit der neuen Stufe ist als mit der alten (Resonanz-Seite, tools/reso: jede Stufe
//     R1..R6 einzeln gemessen, zwischen zwei Stufen zählt die untere). Nicht linear: Korai (Winter Sports) springt erst auf R4.
(function (root) {
  'use strict';
  // Preis eines Zugs und ab wann die Chance je Zug um wie viel steigt, je Server. Ohne Angabe gilt Global
  const RULES = { gl: { pull: 150, from: 90, add: 0.0032 }, jp: { pull: 300, from: 80, add: 0.0022 } }, rule = srv => RULES[srv] || RULES.gl;
  const PULL = RULES.gl.pull, CAP = 140, MAXSK = 14, MINSK = 4, MIN_GAIN = 1, MIN_PEAK = 1;
  const OPPN = { r: 'Receive', p: 'Power', q: 'Quick', b: 'Block' };
  // Peak-Konter wie die Engine (HFH.COUNTERS): Receive schlägt Quick, Quick schlägt Block, Block schlägt Power, Power schlägt Receive
  const COUNTER_OF = { q: 'r', b: 'q', p: 'b', r: 'p' };   // gegen Gegner-Specialty X hilft COUNTER_OF[X]
  const NEED = k => k === 'r' ? 5 : 4;
  const RNEED = [4, 6, 8, 10, 12, 14];                      // Skill-Summe für R1..R6
  const rOf = t => RNEED.filter(x => t >= x).length;
  // Karten, die in CC auch von der Bank wirken (Wiki "Auswechslung", Spieltabellen/Mitschnitte): zählen als genutzt, wenn sie auf der Bank sitzen
  const BENCH = { 5506: ['S3 +150 % Reflex/Spirit', 'S3 +150% reflex/spirit'], 5401: ['S1/R2 Heilung von der Bank', 'S1/R2 heal from the bench'], 5102: ['ATK/DEF-Tech von der Bank', 'ATK/DEF tech from the bench'], 1109: ['S3-Stapel von der Bank', 'S3 stacks from the bench'], 5901: ['S3 [Yearning] nur auf der Bank', 'S3 [Yearning] only on the bench'], 5501: ['S3 wirkt auf die Bank', 'S3 works on the bench'] };

  // Züge bis zum SP, wenn die Pity schon bei p steht (wie wiki/lib/pullplan.js)
  const DIST = {}, hit = (n, Z) => n >= CAP ? 1 : 0.001 + (n > Z.from ? Z.add * (n - Z.from) : 0);
  function dist(p, srv) {
    p = Math.max(0, Math.min(CAP - 1, p | 0));
    const Z = rule(srv), key = Z.pull + '|' + p; if (DIST[key]) return DIST[key];
    let surv = 1, mean = 0, acc = 0, p90 = CAP - p, p50 = CAP - p;
    for (let n = p + 1; n <= CAP; n++) {
      const h = hit(n, Z), q = surv * h, k = n - p;
      mean += q * k; acc += q;
      if (acc >= 0.5 && p50 === CAP - p) p50 = k;
      if (acc >= 0.9 && p90 === CAP - p) p90 = k;
      surv *= 1 - h;
    }
    return (DIST[key] = { mean: Math.round(mean), p50, p90, cap: CAP - p });
  }
  // Chance, mit n Zügen (ab Pity p) das SP zu bekommen
  function chance(p, n, srv) {
    let surv = 1; const Z = rule(srv);
    for (let k = p + 1; k <= Math.min(CAP, p + n); k++) surv *= 1 - hit(k, Z);
    return 1 - surv;
  }

  const ms = s => Date.parse(String(s).length <= 10 ? s + 'T06:00Z' : s + 'Z');
  const tagsOf = (D, id) => ((D.cards[id] || [])[4] || '');

  // ---------------------------------------------------------------- Teams
  // bank = wer nur auf der Bank sitzt. Heißt mit Absicht nicht bench: Die Bank von fast jedem JP-Team gibt es in Global noch nicht (Yamaguchi
  // Hw), und need in felder() würde dann kein JP-Team mehr gelten lassen, obwohl ohne sie nur wenige Prozent fehlen
  // gilt = gegen welche Boss-Typen es genau dieses Team ist. Gegen die anderen spielt die Karte in einer anderen Aufstellung, per[o] gehört dann zu der
  function ccRows(D, reg) {
    return (D.cc[reg] || []).filter(x => x[1] !== 'L').map(x => ({ id: x[0], t: x[1], v: x[2], best: x[4], s: x[5], e: x[6], li: x[7], main: x[8], per: x[9] || {}, bank: x[10] || [], gilt: x[11] || String(x[4] || '')[0] || '' }));
  }
  // Die JP-Liste zählt in Prozent vom stärksten Team in Japan, und das macht heute etwa 1,65-mal so viele Punkte wie das stärkste in
  // Global (top = D.cc.jpTop, je Gegner). Umgerechnet auf Global, sonst stünde ein Team, das so gut ist wie das beste hier, mit 60 % da.
  function inGlobal(r, top) {
    const k = Object.keys(top || {}); if (!k.length) return r;
    const per = Object.fromEntries(Object.entries(r.per).map(([o, v]) => [o, v * (top[o] || 1)]));
    return Object.assign({}, r, { per, v: k.every(o => o in per) ? mittel(k.map(o => per[o])) : r.v * mittel(k.map(o => top[o])) });
  }
  function peakRows(D, reg, side) {
    const want = reg === 'gl' ? 1 : 0;
    return (D.peak[side] || []).filter(t => t.g === want).map(t => Object.assign({}, t, { sig: t.s.map(x => x || 0).join(',') + '|' + (t.li || 0) }));
  }
  const SIDES = ['cc', 'def', 'atk'], BOSS = ['r', 'p', 'q', 'b'], mittel = a => a.reduce((x, y) => x + y, 0) / a.length, uniq = a => [...new Set(a.filter(Boolean))], jeder = t => uniq(t.s.concat(t.e || [], t.bank || [], t.bench || [], t.li));

  /* Gerechnet wird je Seite (cc, def, atk) mit Feldern: {w: Gewicht, o: Boss-Typ, T: Teams, das stärkste zuerst}. In CC hat jeder der vier Boss-Typen ein Feld, die Seite ist ihr Mittel.
     Ein Team im Feld ist {v: Wert, ids: wer da sein muss, al: Ersatz, r: das Team zum Zeigen, jp: aus der JP-Liste}.
     Grundteams (D.cc.teams, D.peak.ersatz.teams, 24.12.2026): Die vollen Bestteams hat kaum jemand. Bis dahin zählte ein Team erst, wenn alle Starter da waren: Mit drei Vierteln der
     SP- und UR-Karten stand hier das zweitbeste Team, mit der Hälfte 0 %. Darum ist für Teams, die im Hub stehen, vom Einsteiger ohne SP bis zu den kommenden Karten, je Platz der beste
     Ersatz gemessen: al = Karte -> [[Ersatz, was vom Wert bleibt, Person, Kosten = −ln davon], …], der beste zuerst, Ersatz 0 = der Platz auf der Bank bleibt leer. Messung: tools/me/grundteams.cjs.
     Macht eine andere Karte ein altes Team besser, zählt sie nur als voller Ersatz (höchstens 1): Zwei solche Tausche zusammen brachten in nachgespielten Teams kaum mehr als gar keiner.
     Das eigene Bestteam jeder Karte zählt weiter mit, sobald alle dafür da sind. Fehlen die Grundteams (alte Datendatei, oder für diese Region noch nicht gemessen), zählen nur die Listen, wie früher */
  const GELESEN = new WeakMap();   // Grundteams, ausgepackt
  function grund(D, X) {
    if (!X || !X.teams || !X.teams.length) return null;
    const wer = id => String((D.cards[id] || [id])[0]).split(' ')[0], KARTEN = Object.keys(D.cards).map(Number), libero = id => (D.cards[id] || [])[2] === 'Li';
    if (!GELESEN.has(X.teams)) GELESEN.set(X.teams, X.teams.map(t => {
      const im = new Set(uniq(t.s.concat(t.b || [], t.li)).map(wer)), al = new Map(Object.entries(t.al || {}).map(([id, a]) => {
        const l = [], rein = (e, f) => l.push([e, f, e ? wer(e) : '', -Math.log(Math.max(1e-9, f))]); for (let i = 0; i < a.length; i += 2) rein(a[i], 1 + Math.min(0, a[i + 1]) / 100); l.sort((x, y) => y[1] - x[1]);
        // Das Einsteiger-Team (a) nimmt auf dem Feld jeden, sonst hätte ein Konto mit 30 Karten gegen manchen Boss kein Team. Wer nicht gemessen ist, zählt vorsichtig: ein Fünftel weniger als der letzte der Liste
        if (t.a && l.length && (t.s.includes(+id) || +id === t.li)) { const da = new Set(l.map(e => e[0])), f = l[l.length - 1][1] * 0.8; KARTEN.forEach(c => { if (!da.has(c) && !im.has(wer(c)) && libero(c) === (+id === t.li)) rein(c, f); }); }
        return [+id, l]; }));
      const r = { id: t.m, main: t.m, s: t.s, li: t.li, bank: t.b, subs: t.u || [], tak: t.t || {}, q: t.q, aus: t.g, spec: t.spec, frei: t.fr }; r.e = ende(r.s, r.subs);
      const ids = jeder(r), nr = new Map(ids.map((id, i) => [id, i])), z = t.z ? { n: (t.z.n || 0) / 100, p: ids.map(() => ids.map(() => 0)) } : null;
      if (z) Object.entries(t.z).forEach(([k, x]) => { const [a, b] = k.split(',').map(id => nr.get(+id)); if (a != null && b != null) z.p[a][b] = z.p[b][a] = x / 100; });
      return { al, r, ids, nr, z, kennt: new Set(ids.concat([...al.values()].flatMap(l => l.map(e => e[0])))), v: { gl: t.v, jp: t.j }, o: t.o, quote: X === D.peak.ersatz, neu: t.n ? { w: t.n, q: t.r ? t.r / t.v : 1, summe: Object.values(t.n).reduce((a, x) => a + x, 0), alle: Object.keys(t.n).map(Number) } : null };
    }));
    return GELESEN.get(X.teams);
  }
  // Wer steht am Ende auf dem Feld? subs = [[Ballwechsel, raus, rein], …]
  function ende(s, subs) { const e = s.slice(); subs.slice().sort((a, b) => a[0] - b[0]).forEach(([, raus, rein]) => { const i = e.indexOf(raus); if (i >= 0) e[i] = rein; }); return e; }
  function felder(D, reg) {
    const eigen = { cc: ccRows(D, reg), def: peakRows(D, reg, 'def'), atk: peakRows(D, reg, 'atk') }, hat = (X, os) => X && os.every(o => X.some(t => t.o === o && t.v[reg] > 0)) ? X : null, GC = hat(grund(D, D.cc), BOSS), GP = hat(grund(D, D.peak.ersatz), ['def', 'atk']), hier = uniq(SIDES.flatMap(k => eigen[k].flatMap(jeder)));
    // In Global zählen immer beide Listen: Karten, die es hier noch nicht gibt (oder die die Global-Tierliste noch nicht kennt), stehen nur in den JP-Listen (CC umgerechnet, siehe
    // inGlobal; Peak: gs = gemessen gegen die Teams, die in Global gespielt werden. Fehlt es, bleibt die Siegquote gegen Japans Teams, die eher zu niedrig ist, weil sie stärker sind).
    // Ein JP-Team braucht auch seine Wechsel (und Libero oder Bankspieler, die es hier noch nicht gibt), sonst stünde ein Wert da, den hier niemand erreicht
    const da = new Set(hier), need = r => Object.assign({}, r, { need: uniq(r.s.concat(r.e || [], (r.bench || []).concat(r.li).filter(id => !da.has(id)))) });
    const gegenGl = r => r.gs == null ? r : Object.assign({}, r, { sc: r.gs });
    const jp = reg === 'gl' ? { cc: ccRows(D, 'jp').map(r => need(inGlobal(r, D.cc.jpTop))), def: peakRows(D, 'jp', 'def').map(gegenGl).map(need), atk: peakRows(D, 'jp', 'atk').map(gegenGl).map(need) } : { cc: [], def: [], atk: [] };
    // Prozent vom stärksten Team heute. Ist ein Bestteam neuer als die Tierliste, zählt sie noch vom Team davor (D.cc.skala, je Boss-Typ)
    const skala = (D.cc.skala || {})[reg] || {}, feld = (w, o, T) => ({ w, o, T: T.filter(t => t.v > 0).sort((a, b) => b.v - a.v) }), F = {};
    // In der eigenen Region ist nichts stärker als das Bestteam: Einzelne Teams der Liste liegen wegen der Streuung bis 1,9 % darüber. Teams aus Japan dürfen das, sie haben neuere Karten
    const ausListe = (k, v, voll) => eigen[k].map(r => ({ v: Math.min(100, v(r)), ids: voll ? jeder(r) : uniq(r.s), r })).concat(jp[k].map(r => ({ v: v(r), ids: voll ? jeder(r) : r.need, r, jp: true })));
    F.cc = GC ? BOSS.map(o => feld(1 / 4, o, GC.filter(t => t.o === o).map(t => Object.assign({}, t, { v: t.v[reg] || 0, neu: reg === 'gl' ? t.neu : null })).concat(ausListe('cc', r => r.gilt.includes(o) ? (r.per[o] || 0) * (skala[o] || 1) : 0, true)))) : [feld(1, '', ausListe('cc', r => r.v))];
    for (const k of ['def', 'atk']) F[k] = [feld(1, '', (GP || []).filter(t => t.o === k).map(t => Object.assign({}, t, { v: t.v[reg] || 0, neu: reg === 'gl' ? t.neu : null })).concat(ausListe(k, r => r.sc, !!GP)))];
    return { F, eigen, jp, skala, pkErsatz: !!GP, hoch: (D.cc.ers || [])[0] ? D.cc.ers : null };
  }
  /* Was fehlt Team t, und wer kann dort einspringen? Je fehlender Karte {id, b, l: [[Ersatz, was vom Wert bleibt, Person, Kosten, b], …]}, der beste zuerst. b = Bit einer Karte, die erst noch
     dazukommt (bit, für die Plansuche), 0 = sie ist da. Je Platz genügen so viele Leute, die sicher da sind, wie Plätze frei sind: Mehr können einem die anderen Plätze nicht wegnehmen.
     Nach dem leeren Platz (Ersatz 0) kommt nur Schlechteres. null = dieses Team geht nicht */
  function luecken(t, has, bit) {
    const weg = t.ids.filter(id => !has(id)), L = [];
    for (const id of weg) {
      const l = [], da = new Set(), b = bit ? bit(id) : 0;
      for (const [e, f, p, k] of t.al && t.al.get(id) || []) {
        const x = !e || has(e) ? 0 : bit ? bit(e) : 0; if (e && (da.has(p) || !x && !has(e))) continue;
        l.push([e, f, p, k, x]); if (!x && (!e || da.add(p).size >= weg.length)) break;
      }
      if (!l.length && !b) return null; L.push({ id, b, l });
    }
    return L;
  }
  /* Wer spielt auf welchem Platz, damit zusammen am meisten übrig bleibt? Q = je Platz [[Ersatz, was bleibt, Person, Kosten], …], der beste zuerst, jede Person nur einmal, der leere Platz (0)
     beliebig oft. Ungarische Methode, Kosten = −ln(was bleibt): Platz für Platz kommt dazu, und wer schon steht, rückt um, wenn es dann zusammen billiger ist. null = geht nicht oder kostet
     mehr als hoechst. Alle Möglichkeiten durchzugehen dauerte bei kleinen Konten bis zu anderthalb Sekunden */
  function zuteilen(Q, hoechst) {
    const da = new Set(); if (Q.every(l => !l[0][0] || !da.has(l[0][2]) && da.add(l[0][2]))) return Q.map(l => l[0]);   // niemand wird zweimal gebraucht
    const nr = new Map(), n = Q.length, X = Q.map((l, i) => { const o = []; for (const x of l) { const p = x[0] ? x[2] : i; if (!nr.has(p)) nr.set(p, nr.size + 1); o[nr.get(p)] = o[nr.get(p)] || x; } return o; }), m = nr.size;
    const K = X.map(o => Array.from({ length: m + 1 }, (_, j) => o[j] ? o[j][3] : Infinity)), u = Array(n + 1).fill(0), v = Array(m + 1).fill(0), p = Array(m + 1).fill(0);   // p = welcher Platz (ab 1) gehört Person j
    for (let i = 1; i <= n; i++) {
      const min = Array(m + 1).fill(Infinity), weg = Array(m + 1).fill(0), war = Array(m + 1).fill(false); let j0 = 0; p[0] = i;
      do {
        const z = p[j0]; let d = Infinity, j1 = 0; war[j0] = true;
        for (let j = 1; j <= m; j++) if (!war[j]) { const k = K[z - 1][j] - u[z] - v[j]; if (k < min[j]) { min[j] = k; weg[j] = j0; } if (min[j] < d) { d = min[j]; j1 = j; } }
        if (d === Infinity) return null;
        for (let j = 0; j <= m; j++) if (war[j]) { u[p[j]] += d; v[j] -= d; } else min[j] -= d;
        j0 = j1;
      } while (p[j0]);
      while (j0) { p[j0] = p[weg[j0]]; j0 = weg[j0]; }
      if (-v[0] > hoechst) return null;
    }
    const o = []; p.forEach((i, j) => { if (j && i) o[i - 1] = X[i - 1][j]; }); return o;
  }
  /* Was macht Team t, wenn L fehlt (luecken) und die Karten in m (Bits) dazukommen? Für jeden, der dann noch fehlt, spielt der beste Ersatz, jeder nur einmal. Gerechnet wird mit −ln, dann
     sind Verluste zum Zusammenzählen da: grenze = so viel darf es höchstens kosten, sonst ist es nicht mehr als min. Teams ohne z rechnen mit hoch, dem Exponenten nach der Zahl der
     Fehlenden. Zurück kommt der Wert v, der Verlust k und wer für wen spielt. null = geht nicht oder ist nicht mehr als min */
  function rechne(t, L, m, hoch, min) {
    const P = m ? L.filter(p => !(p.b & m)) : L; if (!P.length) return { t, v: t.v, k: 0, ers: [] }; if (!t.al) return null;
    const weg = P.map(p => p.id); if (t.neu && t.neu.alle.every(id => weg.includes(id))) return null;
    const ganz = vollWert(t, weg), e = hoch && !t.z ? hoch[Math.min(weg.length, hoch.length) - 1] : 1, extra = t.z ? paare(t, weg) : 0, grenze = min > 0 ? Math.log(staerke(t, ganz) / staerke(t, min)) : Infinity, da = x => !(x[4] & ~m);
    // Reicht es nicht einmal, wenn überall der Beste spielt, dann auch nicht, wenn jeder nur einmal darf
    let k = 0; for (const p of P) { const x = p.l.find(da); k += x ? x[3] : Infinity; } if (e * k + extra >= grenze) return null;
    const M = P.map(p => p.l.filter(da)); let w = zuteilen(M, (grenze - extra) / e); if (!w) return null;
    if (t.z) [k, w] = verteile(t, weg, M, w, extra, grenze); else k = e * w.reduce((a, x) => a + x[3], 0);
    if (k >= grenze) return null; const rest = k => wertAus(t, staerke(t, ganz) * Math.exp(-k));
    return { t, v: rest(k), k, ers: weg.map((id, i) => [id, w[i][0], t.quote ? 1 - (ganz - rest(w[i][3])) / 100 : w[i][1]]) };
  }
  /* Fehlen mehrere, ist der Verlust nicht einfach die Summe: Fehlen beide guten Zuspieler, kostet es doppelt so viel. Fehlt mit dem Hauptangreifer auch der, der ihm zuspielt, kostet der zweite
     fast nichts mehr. z = {n: je weiterer Fehlender, p: je Paar}, gelernt aus Zufallskonten, die der Simulator nachgespielt hat (tools/me/grundteams.cjs, zusammen). Unter null = mehr Verlust */
  const paare = (t, weg) => { const n = weg.map(id => t.nr.get(id)); let s = (1 - n.length) * t.z.n; for (let i = 1; i < n.length; i++) for (let j = 0; j < i; j++) s -= t.z.p[n[i]][n[j]]; return s; };
  // Eine Karte mehr zu haben macht ein Team nie schlechter: Es zählt der höchste Verlust, den ein Teil der Fehlenden schon allein macht. Durchprobiert wird nur, wer ihn überhaupt senken kann.
  // Zurück kommt [Verlust, welche Fehlenden ihn machen]
  function zusammen(t, weg, k) {
    const n = weg.map(id => t.nr.get(id)), p = (i, j) => t.z.p[n[i]][n[j]], dazu = (T, i) => T.length ? T.reduce((a, j) => a - p(i, j), k[i] - t.z.n) : k[i], fest = [], offen = []; let s = 0, best = 0, wer = [];
    n.forEach((_, i) => { (n.reduce((a, _, j) => j === i ? a : a - Math.max(0, p(i, j)), k[i] - Math.max(0, t.z.n)) >= 0 ? fest : offen).push(i); });
    fest.forEach((i, x) => { s += dazu(fest.slice(0, x), i); });
    const geh = (x, T, s) => { if (s > best) { best = s; wer = T; } for (let y = x; y < offen.length; y++) geh(y + 1, T.concat(offen[y]), s + dazu(T, offen[y])); }; geh(0, fest, s); return [best, wer];
  }
  /* Wer springt wo ein, wenn sie zusammenhängen? w = die Verteilung mit der kleinsten Summe. Kostet dabei schon ein Teil der Fehlenden (T) mehr als alle zusammen, zählen nur dessen Plätze, und die
     anderen sollen ihnen niemanden wegnehmen: noch einmal verteilt, nur nach T, bis derselbe Teil wiederkommt. unten = weniger kann es nie kosten. Meist ist das schon das Beste. Sonst werden von dort
     aus die übrigen Verteilungen durchprobiert, solange sie noch weniger kosten könnten. Höchstens 100 Schritte: Bei 14 Karten in Japan waren es 15.000, „Für dich“ stand eine halbe Minute */
  function verteile(t, weg, M, w, extra, grenze) {
    let [k, T] = zusammen(t, weg, w.map(x => x[3])), unten = w.reduce((a, x) => a + x[3], extra), n = 0; const war = new Set(), offen = () => Math.min(k, grenze) > unten + 1e-3;
    while (offen() && !war.has(T.join())) {
      war.add(T.join()); const v = zuteilen(M.map((l, i) => l.map(x => [x[0], x[1], x[2], T.includes(i) ? x[3] : 1e-6 * x[3], x])), Infinity).map(x => x[4]), [kv, Tv] = zusammen(t, weg, v.map(x => x[3]));
      unten = Math.max(unten, T.reduce((a, i) => a + v[i][3], paare(t, T.map(i => weg[i])))); if (kv < k) { k = kv; w = v; } T = Tv;
    }
    const min = M.map(l => l[0][3]), geh = (l, leute) => { const i = l.length; if (i === M.length) { k = zusammen(t, weg, l.map(x => x[3]))[0]; w = l; return; }
      for (const x of M[i]) if (!x[0] || !leute.includes(x[2])) { if (++n > 100 || zusammen(t, weg, [...l.map(y => y[3]), x[3], ...min.slice(i + 1)])[0] > Math.min(k, grenze) - 1e-9) return; geh([...l, x], [...leute, x[2]]); } };
    if (offen()) geh([], []); return [k, w];
  }
  /* Womit ein Verlust malgenommen wird: in CC mit den Punkten, in Peak mit e^Punktabstand. Von 97 % Siegquote kostet eine schwächere Karte kaum etwas, weil das Team fast immer gewinnt. Fehlen
     fünf, summiert es sich, und in Prozent malgenommen stünden dann 64 % da, wo es in nachgespielten Matches 9 % waren. Der Punktabstand je Match zählt sich dagegen zusammen. MATCH rechnet ihn
     um: Ein Peak-Match geht bis 5 Punkte, und zu jeder Chance auf einen Punkt gehören ein mittlerer Abstand und eine Siegquote in Prozent */
  const MATCH = Array.from({ length: 601 }, (_, i) => { const p = 1 / (1 + Math.exp(6 - i / 50)), q = 1 - p; let d = 0, v = 0; for (let k = 0, c = 1; k < 5; c = c * (5 + k) / ++k) { const a = c * p ** 5 * q ** k, b = c * q ** 5 * p ** k; v += 100 * a; d += (5 - k) * (a - b); } return [d, v]; });
  const lies = (x, von, nach) => { let a = 0, b = MATCH.length - 1; if (!(x > MATCH[a][von])) return MATCH[a][nach]; if (x >= MATCH[b][von]) return MATCH[b][nach]; while (b - a > 1) { const m = a + b >> 1; if (MATCH[m][von] <= x) a = m; else b = m; } const [p, q] = [MATCH[a], MATCH[b]]; return p[nach] + (q[nach] - p[nach]) * (x - p[von]) / (q[von] - p[von]); };
  const abstand = v => lies(v, 1, 0), siegquote = d => lies(d, 0, 1), staerke = (t, v) => t.quote ? Math.exp(abstand(v)) : v, wertAus = (t, x) => t.quote ? siegquote(Math.log(x)) : x;
  const wert = (t, has, hoch, min) => { const L = luecken(t, has); return L && rechne(t, L, 0, hoch, min); };
  /* Was ist Team t wert, bevor der Ersatz abgezogen wird? Ein Team mit Karten, die es in Global noch nicht gibt (neu), ist weniger gründlich gesucht als die von heute. Sein Wert v ist
     darum hochgerechnet, gemessen ist weniger (v × q). Der Aufschlag gehört zu den neuen Karten: Wer sie nicht hat, bekommt ihn nicht, jede zählt nach ihrem Anteil am Team (w).
     Ohne eine einzige neue Karte zählt so ein Team gar nicht (siehe wert): Nachgespielt an 34 Konten war es dann nicht besser als das beste Team von heute */
  function vollWert(t, weg) { return t.neu ? t.v * Math.pow(t.neu.q, weg.reduce((a, id) => a + (t.neu.w[id] || 0), 0) / t.neu.summe) : t.v; }
  // Nur dieses eine Team aus tools/me/teams.json: {ers: [[wer fehlt, wer dafür spielt], …], k: was das einzeln zusammen kostet (−ln)}, null = geht nicht. Damit spielt grundteams.cjs Zufallskonten nach
  function ersatzFuer(D, t, has, quote) { const X = { teams: [Object.assign({}, t, { z: null, n: null })] }, w = wert(Object.assign(grund({ cards: D.cards, peak: { ersatz: quote && X } }, X)[0], { v: 50 }), has); return w && { ers: w.ers.map(x => x.slice(0, 2)), k: w.k }; }
  // So steht das Team auf dem Feld, mit dem Ersatz darin. ers = [[wer fehlt, wer dafür spielt (0 = niemand), was bleibt, wenn nur er fehlt], …], in Peak 1 − Punkte Siegquote / 100. Fehlt der Hauptangreifer, greift sein Ersatz an, wer
  // sonst eröffnen oder abschließen sollte, gibt an den Hauptangreifer ab, außer das Spiel wählt den Angreifer (frei), dann übernimmt es der Ersatz selbst: genau so ist es gemessen. Eine Specialty braucht vier Starter mit ihrem Zeichen (Receive fünf, dort zählt der Libero mit):
  // Mit viel Ersatz sind es weniger, dann steht keine dabei
  function steht(D, x) {
    const r = x.t.r; if (!x.t.al) return r;
    const m = new Map(x.ers), neu = id => m.has(id) ? m.get(id) : id, s = r.s.map(neu), subs = r.subs.map(([n, a, b]) => [n, neu(a), neu(b)]).filter(u => u[1] && u[2]), main = neu(r.main), da = id => m.has(id) ? r.frei && m.get(id) || main : id;
    const t = Object.assign({}, r.tak); ['ar', 'ct'].forEach(k => { if (t[k]) t[k] = da(t[k]); }); ['op', 'pr'].forEach(k => { if (t[k]) t[k] = t[k].map(da); }); if (m.has(t.bl)) delete t.bl; if (m.has(t.fi)) { delete t.fi; delete t.fp; }
    const li = neu(r.li), z = String(r.spec || '')[0], spec = z && s.concat(z === 'r' ? li : []).filter(id => id && tagsOf(D, id).includes(z)).length >= NEED(z) ? r.spec : '';
    return Object.assign({}, r, { id: main, main, v: x.v, sc: x.v, s, subs, e: ende(s, subs), li, bank: r.bank.map(neu).filter(Boolean), tak: t, spec, ers: x.ers });
  }
  // Dein stärkstes Team je Seite (k = cc, def, atk) mit den Karten, die du hast (has), und denen aus x dazu.
  // after(k, x) = {v, r: Team, jp: steht nur in der JP-Liste}, heute = ohne neue Karte, own = bestes Team aus der Liste der eigenen Region
  // In CC mit Grundteams ist r das Mittel der vier Boss-Typen: per = {r, p, q, b}, boss = das Team je Typ; s, e, li … gehören zum stärksten der vier
  function strongest(D, reg, has) {
    const Z = felder(D, reg), F = Z.F, hoch = k => k === 'cc' ? Z.hoch : null, mit = x => x && x.size ? id => has(id) || x.has(id) : has, von = {};
    // das stärkste Team im Feld. b = Ergebnis ohne x: Dann genügen die Teams, die eine Karte aus x brauchen können (alle: jede)
    const suche = (k, f, x, b, nur, alle) => { const h = mit(x), passt = t => { const da = id => t.kennt ? t.kennt.has(id) : t.ids.includes(id); return alle ? [...x].every(da) : [...x].some(da); }; let best = b || null;
      for (const t of f.T) { if (best && t.v <= best.v) break; if (nur && !nur(t) || b !== undefined && x && !passt(t)) continue; const w = wert(t, h, hoch(k), best ? best.v : 0); if (w && (!best || w.v > best.v)) best = w; }
      return best; };
    const fertig = (k, P) => {
      if (P.length === 1) return P[0] ? { v: P[0].v, r: steht(D, P[0]), jp: !!P[0].t.jp } : { v: 0, r: null, jp: false };
      const boss = {}; P.forEach((p, i) => { if (p) boss[F[k][i].o] = Object.assign({}, steht(D, p), { v: p.v, jp: !!p.t.jp, best: OPPN[F[k][i].o].toLowerCase() }); });
      const l = Object.values(boss), o = Object.keys(boss).reduce((a, b) => !a || boss[b].v > boss[a].v ? b : a, ''), v = P.reduce((a, p, i) => a + (p ? p.v * F[k][i].w : 0), 0); if (!l.length) return { v: 0, r: null, jp: false };
      return { v, jp: l.some(t => t.jp), r: Object.assign({}, boss[o], { id: boss[o].main || boss[o].id, v, per: Object.fromEntries(Object.entries(boss).map(([q, t]) => [q, t.v])), boss }) };
    };
    SIDES.forEach(k => { von[k] = F[k].map(f => suche(k, f)); });
    // je Feld das stärkste Team, wenn die Karten X dazukommen. Bei zweien muss das Team beide brauchen können: Was jede allein bringt, ist schon gerechnet
    const heute = Object.fromEntries(SIDES.map(k => [k, fertig(k, von[k])])), fertigeSuche = new Map(), je = (k, x) => {
      const X = [...(x || [])].sort((a, b) => a - b), s = k + X; if (!X.length) return von[k]; if (fertigeSuche.has(s)) return fertigeSuche.get(s);
      const [a, b] = X.length === 2 ? X.map(id => je(k, [id])) : [], ab = i => a[i] && (!b[i] || a[i].v >= b[i].v) ? a[i] : b[i], P = F[k].map((f, i) => suche(k, f, new Set(X), a ? ab(i) : von[k][i], null, !!a)); fertigeSuche.set(s, P); return P; };
    // zahl = nur der Wert, after = mit dem Team dazu
    const zahl = (k, x) => je(k, x).reduce((a, p, i) => a + (p ? p.v * F[k][i].w : 0), 0), after = (k, x) => x && x.size ? fertig(k, je(k, x)) : heute[k];
    // Wer wird gebraucht? Wer in den gezeigten Teams steht und ohne den es mindestens 1 % weniger wäre, auch mit dem besten Ersatz oder ganz anderen Teams (Resonanztausch)
    const noetig = (k, x) => { const r = after(k, x).r, h = mit(x); if (!r) return []; const v = weg => F[k].reduce((a, f) => { let best = 0; for (const t of f.T) { if (t.v <= best) break; const w = wert(t, id => id !== weg && h(id), hoch(k), best); if (w && w.v > best) best = w.v; } return a + f.w * best; }, 0), v0 = v();
      return uniq((r.boss ? Object.values(r.boss) : [r]).flatMap(jeder)).filter(id => v0 - v(id) >= MIN_GAIN - 1e-9); };
    const own = (k, x) => fertig(k, F[k].map(f => suche(k, f, x, undefined, t => !t.jp))).r;
    // Die n stärksten Teams gegen einen Boss-Typ (o), mit dem Ersatz darin: Von ihnen aus sucht der CC-Simulator weiter (cc/scantake.js, HFH.hubStarts)
    const liste = (k, o, n) => { const f = F[k].find(f => f.o === o), L = [];
      for (const t of f ? f.T : []) { const min = L.length < n ? 0 : L[n - 1].v; if (t.v <= min) break; const w = wert(t, has, hoch(k), min); if (w) { L.push(w); L.sort((a, b) => b.v - a.v); L.length = Math.min(n, L.length); } }
      return L.map(w => Object.assign({}, steht(w), { v: w.v, jp: !!w.t.jp, best: OPPN[o].toLowerCase() })); };
    /* Für die Plansuche: derselbe Wert wie zahl, nur schnell genug für tausende Auswahlen. Die Karten aus cands sind Bits. Was jedem Team fehlt und wer dort einspringen kann, steht einmal
       fest (luecken). Je Feld {w, r: Bits, die etwas ändern können, v(m, ab)}: ab = ein Teil von m, dessen Wert schon gerechnet ist, dann zählen nur noch Teams, die eine der neuen Karten brauchen */
    const schnell = (k, cands) => { const bit = new Map(cands.slice(0, 31).map((c, i) => [c.id, 1 << i])), b = id => bit.get(id) || 0;
      return F[k].map((f, i) => {
        const v0 = von[k][i] ? von[k][i].v : 0, W = new Map([[0, v0]]), T = [];
        for (const t of f.T) { if (t.v <= v0) break; const L = luecken(t, has, b), r = L ? L.reduce((a, p) => p.l.reduce((x, e) => x | e[4], a | p.b), 0) : 0; if (r) T.push({ t, L, r }); }
        const r = T.reduce((a, x) => a | x.r, 0), v = (m, ab) => { m &= r; let x = W.get(m); if (x != null) return x; ab &= r; x = W.get(ab); if (x == null) { ab = 0; x = v0; }
          for (const y of T) { if (y.t.v <= x) break; if (!(y.r & m & ~ab)) continue; const z = rechne(y.t, y.L, m, hoch(k), x); if (z && z.v > x) x = z.v; }
          W.set(m, x); return x; };
        return { w: f.w, r, v };
      });
    };
    return Object.assign(Z, { von, own, after, zahl, heute, schnell, noetig, liste });
  }
  // Ein CC-Team von hier für den Simulator (cc/scantake.js): die Aufstellung, die Wechsel und wo er das gemessene Team samt Ausrüstung findet.
  // Ein Grundteam (tak) ist für genau einen Boss gebaut: q sagt, wo es im Simulator steht (steht es dort nicht: aus), statt, wer für wen einspringt.
  // O = deine Karten: dann steht unter fehlt, was dir davon noch fehlt
  function uebergabe(r, name, O) {
    const slots = {}, subs = r.tak ? r.subs.map(([n, raus, rein]) => ({ r: n, out: raus, in: rein })) : r.s.map((id, i) => id && r.e && r.e[i] && r.e[i] !== id ? { r: 1, out: id, in: r.e[i] } : null).filter(Boolean); r.s.forEach((id, i) => { slots[i + 1] = id || null; });
    const wechsel = (r.e || []).concat(r.subs || [], r.bank || r.bench || []).flatMap(x => Array.isArray(x) ? [x[2]] : [x]), bank = uniq(wechsel.filter(id => id !== r.li && !r.s.includes(id))).slice(0, 6);
    return Object.assign({ name, sp: r.best, from: r.jp ? 'jp' : undefined, fehlt: O ? uniq(r.s.concat(bank, r.li)).filter(id => !O.has(id)) : undefined, team: { slots, libero: r.li || null, bench: bank, subs, coach: null } },
      r.tak ? { q: r.q, aus: r.aus, tak: r.tak, statt: Object.fromEntries((r.ers || []).map(([weg, da]) => [weg, da])) } : { pt: r.id });
  }
  // Wer greift in den vier CC-Teams an? [[Karte, [Boss-Typen]], …], wer am häufigsten angreift, zuerst
  function angreifer(r) { const m = new Map(); Object.entries(r.boss || {}).forEach(([o, t]) => m.set(t.main, (m.get(t.main) || []).concat(o))); return [...m].sort((a, b) => b[1].length - a[1].length); }
  const anzahl = m => { let n = 0; while (m) { m &= m - 1; n++; } return n; };
  // Gab es die Karte in Global schon? Es zählt ihr Tag in der Release-Liste (das letzte Feld dort heißt nur „steht in den Spieldateien“).
  // Karten ohne Eintrag sind alte Karten, die es von Anfang an gibt
  function erschienen(D, now) {
    const tag = new Map((D.rel.chars || []).map(x => [x[0], x[1]])), t = now.toISOString();
    return id => !tag.has(id) || !!tag.get(id) && tag.get(id) <= t;
  }
  // Welche der eingetragenen Karten zählen? In Global nur, was es dort schon gibt: Mit Karten, die erst in Japan da sind, stand dein Team bis 24.12.2026 bei 707 statt 393 Mio, fast doppelt
  // so stark wie das beste Global-Team. Empfohlen werden sie ihm auch nicht, er hat sie ja eingetragen. me/app.js sagt, welche nicht zählen, und bietet die Japan-Ansicht an
  function zaehlt(D, reg, O, now) { if (reg === 'jp') return O; const raus = erschienen(D, now || new Date()); return new Set([...O].filter(raus)); }
  // „Für dich“ und „Banner-Wert“ (me/app.js), aus derselben Rechnung wie der Plan. Je Seite (cc, def, atk):
  // best = dein Team von heute, alt = weitere, die gehen, gains = was eine Karte allein bringt (d = Gewinn), near = zwei Karten, die zusammen mehr bringen als jede für sich,
  // close = am nächsten dran, solange noch keins geht (je Satz fehlender Karten das stärkste Team; nur = v gilt gegen diesen Boss-Typ, per hat nur ihn),
  // closeBy = dasselbe für jeden Boss-Typ (Startseite), top = das stärkste Team der eigenen Liste
  function overview(D, reg, O, now, S) {
    now = now || new Date(); const alle = O; O = zaehlt(D, reg, alle, now); S = S || strongest(D, reg === 'jp' ? 'jp' : 'gl', id => O.has(id));
    const raus = erschienen(D, now), t = now.toISOString().slice(0, 16), fehlt = ids => uniq(ids).filter(id => !O.has(id));
    // Karten, die es in Global noch nicht gibt, nur wenn ihr Banner feststeht. Dass eine in der Global-Liste steht, reicht nicht: Alte Teams der Peak-Meta („Meta im Zeitverlauf“) spielen mit
    // Nakashima, und bis 24.12.2026 riet „Für dich“ darum in Global zu ihm
    const geplant = new Set((D.rel.gl || []).filter(b => b[1] >= t).flatMap(b => b[4])), holbar = id => !alle.has(id) && (raus(id) || geplant.has(id));
    const seite = k => {
      const { v: base, r, jp } = S.heute[k], voll = S.F[k].some(f => f.T.some(t => t.al)), wer = r => r.s.slice().sort().join(), welche = a => a.slice().sort().join();
      const zeig = (r, jp, miss) => Object.assign({}, r, { jp: !!jp, miss: miss || [], missB: voll ? [] : fehlt((r.e || []).filter(id => !r.s.includes(id) && !(miss || []).includes(id))) });
      const best = r && zeig(r, jp), offen = S.F[k].flatMap((f, i) => { const v0 = S.von[k][i] ? S.von[k][i].v : 0; return f.T.filter(t => t.v > v0).map(t => ({ t, o: f.o, miss: fehlt(t.ids) })).filter(x => x.miss.length && (reg !== 'gl' || x.t.al || x.miss.every(holbar))); });
      const einzeln = uniq(offen.flatMap(x => x.t.al ? [...x.t.kennt] : x.miss.length === 1 ? x.miss : [])).filter(id => !O.has(id) && (reg !== 'gl' || holbar(id)));
      const gains = einzeln.filter(id => S.zahl(k, [id]) - base >= MIN_GAIN).map(id => { const a = S.after(k, new Set([id])); return { id, r: zeig(a.r, a.jp, [id]), d: a.v - base, v: a.v }; }).sort((a, b) => b.d - a.d);
      // Mit Ersatz geht fast immer ein Team: dann zählen die Paare aus dem stärksten Team, das einem noch fehlt, in CC aus einem je Boss-Typ
      const paare = new Map(), merke = (a, b) => paare.set(welche([a, b]), [a, b]); if (!voll) offen.forEach(({ miss }) => { if (miss.length === 2) merke(...miss); });
      else S.F[k].forEach(f => { const x = offen.find(x => f.T.includes(x.t) && (reg !== 'gl' || x.miss.every(holbar))); if (x) x.miss.forEach((a, i) => x.miss.slice(i + 1).forEach(b => merke(a, b))); });
      const near = [...paare.values()].map(p => [p, S.zahl(k, p)]).filter(([p, v]) => v - Math.max(base, ...p.map(id => S.zahl(k, [id]))) >= MIN_GAIN).sort((x, y) => y[1] - x[1]).slice(0, 4).map(([p]) => { const a = S.after(k, new Set(p)); return zeig(a.r, a.jp, p); });
      const naechste = best ? [] : offen.filter(x => reg !== 'gl' || x.miss.every(holbar)).map(x => zeig(Object.assign({}, x.t.r, x.t.al ? { v: x.t.v, sc: x.t.v } : {}, x.o ? { v: x.t.v, nur: x.o, per: { [x.o]: x.t.v }, best: OPPN[x.o].toLowerCase() } : {}), x.t.jp, x.miss)).sort((a, b) => a.miss.length - b.miss.length);
      const nah = new Map(); naechste.forEach(r => { if (!nah.has(welche(r.miss))) nah.set(welche(r.miss), r); });
      const wv = r => k === 'cc' ? r.v : r.sc, skala = Object.values(S.skala), alt = S.eigen[k].concat(S.jp[k]).filter(r => !fehlt(voll ? jeder(r) : r.need || r.s).length).map(r => zeig(voll && k === 'cc' && skala.length ? Object.assign({}, r, { v: r.v * mittel(skala) }) : r, S.jp[k].includes(r))).sort((a, b) => wv(b) - wv(a));
      return { best, base, alt: best ? alt.filter(r => wv(r) <= base && !(best.boss ? Object.values(best.boss) : [best]).some(b => wer(b) === wer(r))).slice(0, 2) : [], gains, near, close: [...nah.values()].slice(0, 3), closeBy: Object.fromEntries(BOSS.map(o => [o, naechste.find(r => r.nur === o)]).filter(x => x[1])), top: S.eigen[k].reduce((a, r) => !a || wv(r) > wv(a) ? r : a, null) };
    };
    return Object.fromEntries(SIDES.map(k => [k, seite(k)]));
  }

  // ---------------------------------------------------------------- Banner (kommende SP-Karten)
  // Tage sind Spieltage als Zahl, wie im Rechenkern: Der Tag wechselt in Global um 06:00 UTC, in Japan um 06:00 Uhr dort (alle Zeiten in me/data.js sind UTC)
  const RESET = { gl: 6, jp: -3 }, gameDay = (t, reg) => Math.floor((t - RESET[reg] * 36e5) / 864e5), iso = d => new Date(d * 864e5).toISOString().slice(0, 10);
  // first und last = erster und letzter Spieltag. est = ohne festen Termin, geschätzt aus dem Start in Japan (schon vorbei = könnte jeden Tag kommen)
  function upcoming(D, reg, now) {
    const t = now.getTime(), today = gameDay(t, reg), out = [], seen = new Set(), raus = erschienen(D, now), first = {};
    (D.rel[reg] || []).forEach(b => b[4].forEach(id => { const x = ms(b[0]); if (!(first[id] <= x)) first[id] = x; }));
    for (const b of (D.rel[reg] || []).filter(b => b[2] === 'SP' && ms(b[1]) > t).sort((a, b) => ms(a[0]) - ms(b[0]))) for (const id of b[4]) {
      if (seen.has(id)) continue; seen.add(id);
      out.push({ id, s: b[0], e: b[1], first: gameDay(ms(b[0]), reg), last: gameDay(ms(b[1]), reg), live: ms(b[0]) <= t, rr: first[id] < ms(b[0]), name: b[3] || {}, est: false });
    }
    if (reg === 'gl') for (const [id, d] of (D.rel.est || [])) {
      if (seen.has(id) || raus(id) || (D.cards[id] || [])[1] !== 'SP') continue; seen.add(id);   // nur SP: das UR-Banner von Nakashima kostet anders
      const von = Math.max(gameDay(ms(d), reg), today);
      out.push({ id, s: iso(von), e: iso(von + 14) + 'T05:59', first: von, last: von + 13, live: false, rr: false, name: {}, est: true });
    }
    return out.sort((a, b) => ms(a.s) - ms(b.s));
  }

  // ---------------------------------------------------------------- Geld
  /* Diamanten und SP-Tickets an jedem Spieltag: at(Tag) = {dia, tix} am Ende dieses Tages. Woher die Einnahmen kommen, das Erste gilt:
       o.stock   {start, dia: [...], sp: [...]}: fertiger Verlauf aus dem Diamanten-Rechner (me/geld.js, HFH Client); ein Teil darf fehlen
       o.perDay  feste Zahl Diamanten am Tag und sonst nichts: Der HFH Client bis 1.2.66 holt diese Datei vom Hub und nennt eine Zahl, in der die SP-Tickets
                 schon stecken. Mit o.mitTix sind es nur die Diamanten, dann kommen Tickets im Verhältnis dazu, höchstens so viele wie bei einem aktiven Spieler
       D.inc     was ein aktiver Spieler bekommt, Tag für Tag mit Events und Prognosen (tools/me/build.cjs)
     o.at = wann o.res im Spiel stand: Was seitdem dazukam, zählt mit. o.passes = [{per, to}], laufende Pässe bis zum Tag to.
     Zurück kommen auch dia und tix von heute, perDay und tixDay (Schnitt der nächsten zwölf Wochen) und since, wenn das Guthaben hochgerechnet ist. Dazu srv =
     wessen Preis und Chancen gelten, und pull = Diamanten je Zug. In einer Zahl der alten Clients (perDay ohne mitTix) sind die Tickets mit 150 Diamanten
     verrechnet: Zu ihr gehört auch in Japan der Preis von Global, sonst wäre die eine Hälfte der Rechnung neu und die andere alt. */
  function purse(D, o) {
    const reg = o.reg === 'jp' ? 'jp' : 'gl', res = o.res || {}, today = gameDay(+(o.now || new Date()), reg), start = o.at ? Math.min(gameDay(+o.at, reg), today) : today;
    const st = o.stock || {}, I = (D.inc || {})[reg], fest = o.perDay != null && o.perDay !== '' ? +o.perDay || 0 : null, schnitt = a => a.reduce((x, y) => x + y, 0) / a.length;
    const tag = k => { const a = I && I[k], m = a ? schnitt(a) : k === 'dia' ? 593 : 0; return d => a && a[d - I.from] != null ? a[d - I.from] : m; }, dia = tag('dia'), sp = tag('sp');
    const teil = fest == null ? 1 : !o.mitTix || !I ? 0 : Math.max(0, Math.min(1, fest / schnitt(I.dia))), pass = d => (o.passes || []).reduce((a, p) => a + (d <= p.to ? +p.per || 0 : 0), 0);
    const srv = reg === 'jp' && fest != null && !o.mitTix && !(st.dia && st.dia.length) ? 'gl' : reg;
    // Vor dem Verlauf gilt sein erster Wert, danach geht es im Durchschnitt weiter. Ohne Zeitangabe ist der heutige Tag schon abgeholt
    const lauf = (von, a) => d => { const i = d - von, n = a.length - 1; return i <= 0 ? a[0] : i <= n ? a[i] : a[n] + (a[n] - a[0]) / (n || 1) * (i - n); };
    const summe = (have, plus) => { const a = []; let v = Math.max(0, +have || 0); for (let d = start; d <= today + 400; d++) { if (d > start || o.at) v += plus(d); a.push(v); } return lauf(start, a); };
    const D1 = st.dia && st.dia.length ? lauf(st.start, st.dia) : summe(res.diamonds, d => (fest == null ? dia(d) : fest) + pass(d)), T1 = st.sp && st.sp.length ? lauf(st.start, st.sp) : summe(res.spTickets, d => teil * sp(d));
    const at = d => ({ dia: Math.floor(D1(d)), tix: Math.floor(T1(d) + 1e-9) }), hoch = start < today, da = hoch ? at(today - 1) : { dia: Math.max(0, +res.diamonds || 0), tix: Math.max(0, +res.spTickets || 0) };
    return { dia: da.dia, tix: da.tix, pity: Math.max(0, Math.min(CAP - 1, +res.pity || 0)), perDay: Math.round((D1(today + 84) - D1(today)) / 84), tixDay: Math.round((T1(today + 84) - T1(today)) / 8.4) / 10, known: res.diamonds != null, since: hoch ? iso(start) : null, today, at, srv, pull: rule(srv).pull };
  }
  // n Züge auf einem Banner: zuerst Tickets, dann Diamanten. Bei Zug 10 kommen 2 Tickets zurück und bei Zug 50 noch 5, beide sind sofort nutzbar
  const BACK = [[10, 2], [50, 5], [Infinity, 0]];
  function draw(n, tix, srv) {
    let left = tix, made = 0, dia = 0;
    for (const [bis, mehr] of BACK) { const k = Math.min(n, bis) - made, t = Math.min(left, k); left -= t; dia += k - t; made += k; if (made < bis) break; left += mehr; }
    return { tix: n - dia, dia: dia * rule(srv).pull, left };
  }
  // Wie viele Züge gehen auf einem Banner mit diesem Guthaben?
  function most(dia, tix, srv) {
    let left = tix, geld = Math.floor(dia / rule(srv).pull), made = 0;
    for (const [bis, mehr] of BACK) { const k = Math.min(bis - made, left + geld), t = Math.min(left, k); left -= t; geld -= k - t; made += k; if (made < bis) break; left += mehr; }
    return made;
  }

  // ---------------------------------------------------------------- Plan
  // Die Banner aus pick der Reihe nach bezahlt, Ziel je Banner (mean/p90/cap): Züge, Kosten, was danach übrig ist; ok = alles bezahlbar
  const reihe = (a, b) => a.last - b.last || a.first - b.first || a.est - b.est || a.id - b.id;
  // ein Banner mehr: k = {pity, spent, tix}, tix = was die Banner davor an Tickets verbraucht (−) oder zurückgegeben haben (+)
  function zahle(k, c, money, goal) {
    const da = money.at(c.last), z = dist(k.pity, money.srv), pulls = z[goal] || z.p90, t = Math.max(0, da.tix + k.tix), d = draw(pulls, t, money.srv), have = Math.max(0, da.dia - k.spent), after = have - d.dia;
    return { pity: 0, spent: k.spent + d.dia, tix: k.tix + d.left - t, step: { id: c.id, last: c.last, pulls, tix: d.tix, cost: d.dia, have, after, ok: after >= 0 } };
  }
  function simulate(cands, pick, money, goal) {
    let k = { pity: money.pity, spent: 0, tix: 0 };
    const steps = cands.filter(c => pick.has(c.id)).sort(reihe).map(c => (k = zahle(k, c, money, goal)).step);
    return { ok: steps.every(s => s.ok), steps, spent: k.spent };
  }
  /* Der beste bezahlbare Plan. felder = aus schnell(), je {w: Gewicht, r: Bits, v: Wert}.
     Gewinn = um wie viel die Teams stärker sind als heute, jeden Tag bis ein halbes Jahr nach dem letzten Banner. Nur aufs Ende zu sehen, ließ Yaku (Fireworks Festival) weg, der ein halbes
     Jahr lang 13 % bringt und erst dann ersetzt wird, für eine Karte, die am Ende 2 % ausmacht. Ein Banner kostet rund 16.000 Diamanten, darum muss jedes von seinem letzten Tag an im Schnitt
     mindest bringen: So viel zieht es jeden Tag vom Gewinn ab, und der Plan, bei dem am meisten übrig bleibt, ist der beste. Bis zum 24.12.2026 musste nur der ganze Plan etwas bringen, da
     standen in Peak fünf Banner für zusammen 0,9 Punkte. Bleibt fast gleich viel (NAH): weniger Banner, dann das frühere Ende, dann der kleinere Preis.
     short = nichts Bezahlbares lohnt sich, ohne Blick aufs Geld aber schon */
  const HALB = 180, NAH = 0.1;
  function optimize(felder, cands, money, goal, mindest) {
    const nutzt = felder.reduce((a, f) => a | f.r, 0), C = cands.slice(0, 31).map((c, i) => ({ c, b: 1 << i })).filter(x => nutzt & x.b).sort((a, b) => reihe(a.c, b.c)), rest = C.map((x, i) => C.slice(i).reduce((a, y) => a | y.b, 0));
    const heute = felder.reduce((a, f) => a + f.w * f.v(0, 0), 0), mehr = (m, teil) => felder.reduce((a, f) => a + f.w * f.v(m, teil), 0) - heute, A = money.today, Z = cands.reduce((a, c) => Math.max(a, c.last), A) + HALB;
    // Der Reihe nach, wie bezahlt wird, jedes Banner nehmen oder nicht. m = genommen, n = wie viele, k = Geld danach, summe = was bis zum Tag t übrig bleibt, v = Gewinn je Tag seitdem.
    // Käme von hier an jedes übrige Banner auf einmal dazu und kostete nur das letzte etwas, und das wäre trotzdem zu wenig, geht es hier nicht weiter
    const suche = geld => { let top = 0; const gut = [], fertig = () => !geld && gut.length;
      const geh = (i, m, n, k, summe, v, t) => { for (; i < C.length && !fertig(); i++) {
        const { c, b } = C[i], d = c.last, s = summe + (v - n * mindest) * (d - t), bis = (w, n) => (s + (w - n * mindest) * (Z - d)) / (Z - A), hoechstens = bis(mehr(m | rest[i], m), n) - mindest * HALB / (Z - A); if (hoechstens <= 0 || hoechstens < top - NAH) return;
        const x = geld ? zahle(k, c, money, goal) : k; if (geld && !x.step.ok) continue;   // reicht es für ein Banner nicht, dann mit weiteren erst recht nicht
        const z = m | b, w = mehr(z, m), j = bis(w, n + 1); if (j > 0 && j >= top - NAH) { gut.push({ m: z, n: n + 1, j }); top = Math.max(top, j); }
        geh(i + 1, z, n + 1, x, s, w, d); } };
      geh(0, 0, 0, { pity: money.pity, spent: 0, tix: 0 }, 0, 0, A); return gut.filter(p => p.j >= top - NAH); };
    const gut = suche(true), n = gut.reduce((a, p) => Math.min(a, p.n), 99), ende = p => p.sim.steps[p.sim.steps.length - 1].last;
    if (!gut.length) return { pick: new Set(), sim: simulate(cands, new Set(), money, goal), short: suche(false).length > 0 };
    return gut.filter(p => p.n === n).map(({ m, j }) => { const pick = new Set(cands.filter((c, i) => i < 31 && m >> i & 1).map(c => c.id)); return { j, pick, sim: simulate(cands, pick, money, goal), short: false }; }).sort((a, b) => ende(a) - ende(b) || a.sim.spent - b.sim.spent || b.j - a.j)[0];
  }
  /* Läuft oder kommt ein Auswahl-Banner (eine SP frei wählen)? Welche Karte dort am meisten bringt, misst me/pick.js an einer einzelnen Kopie, wie auf der
     Seite „Welche SP?“. Darum steht das Banner neben dem Plan und nicht darin: Der kennt nur ganze Teams. geht = reicht das Guthaben dafür, mit = auch
     zusammen mit dem Plan. o.kopien = Skill-Summen samt den Kopien, die er auf „Welche SP?“ eingetragen hat (sonst o.sk). Im Browser ist me/pick.js daneben geladen, im Bot liegt es neben dieser Datei. Ohne die Datei fällt nur dieser Hinweis weg */
  let PICK;
  function auswahl(D, o, now, money, goal, cands, plaene) {
    if (!PICK && (PICK = root.HFHPick) === undefined && typeof require === 'function') try { PICK = require('./pick.js'); } catch (e) { PICK = null; }
    const B = PICK && D.pick && D.pick.cc ? PICK.banner(D, now) : null; if (!B || !B.start) return null;
    const c = { id: 0, first: gameDay(ms(B.start), 'gl'), last: gameDay(ms(B.ende), 'gl'), est: false }, mit = pick => simulate(cands.concat(c), new Set([...pick, 0]), money, goal), s = mit([]).steps[0];
    const r = PICK.rate(D, { ids: B.ids, O: o.O, sk: o.kopien || o.sk }), erste = L => (L.find(x => x.s > 0 && !x.braucht) || { id: null }).id;
    return { s: B.start, e: B.ende, live: B.live, name: B.name || {}, ids: B.ids, cc: erste(r.cc), pk: erste(r.pk), price: { pulls: s.pulls, tix: s.tix, dia: s.cost }, geht: s.ok, mit: { cc: mit(plaene.cc).ok, pk: mit(plaene.pk).ok } };
  }

  // ---------------------------------------------------------------- Peak: wer steht nur für die Konter-Specialty am Anfang?
  // Specialty aus den 7 Startern (Libero zählt nur für Receive), Schwelle 4 (Receive 5), wie die Engine.
  // Wer in seiner Peak-Aufstellung startet, aber in keinem der besten Peak-Teams steht, die er stellen kann (core), steht dort
  // vermutlich nur für die Specialty am Anfang (Starter-Trick, wird früh gewechselt). Er zählt als genutzt, wenn er für eine aktive
  // Specialty gebraucht wird (ohne ihn unter der Schwelle), sonst ist er frei (Emder 15.12.2026: "falls man durch den character
  // auch diese speciality hat im team dann soll sie auch ausgetauscht werden").
  function peakUse(D, f, core) {
    if (!f || !f.court) return null;
    const need = k => k === 'r' ? 5 : 4, cnt = { p: 0, q: 0, b: 0, r: 0 };
    const starters = f.court.filter(Boolean);
    for (const id of starters) for (const t of tagsOf(D, id)) if (cnt[t] != null) cnt[t]++;
    if (f.libero && tagsOf(D, f.libero).includes('r')) cnt.r++;
    const active = Object.keys(cnt).filter(k => cnt[k] >= need(k));
    const out = { cnt, active, start: [], used: new Set([f.libero, ...(f.bench || [])].filter(Boolean)), free: [] };
    // f.startOnly = Starter, die in gespielten Peak-Matches früh ausgewechselt wurden (HFH Client, Match-Mitschnitte) – genauer als die Vermutung
    const early = Array.isArray(f.startOnly) ? new Set(f.startOnly.map(Number)) : null;
    for (const id of starters) {
      if (early ? !early.has(id) : (!core || core.has(id))) { out.used.add(id); continue; }
      const tg = tagsOf(D, id).split('').filter(k => cnt[k] != null);
      const only = tg.filter(k => active.includes(k) && cnt[k] - 1 < need(k));   // ohne ihn fiele die Specialty weg
      if (only.length) { out.used.add(id); out.start.push({ id, keeps: only }); }
      else out.free.push({ id, also: tg.filter(k => active.includes(k)) });
    }
    return out;
  }

  // ---------------------------------------------------------------- Hauptrechnung
  function plan(D, o) {
    const now = o.now || new Date(), reg = o.reg === 'jp' ? 'jp' : 'gl', O = zaehlt(D, reg, o.O, now), has = id => O.has(id);
    const goal = o.goal || 'p90', money = purse(D, Object.assign({}, o, { now }));
    const R = { reg, now: now.toISOString(), goal, money, cc: null, peak: null, swap: null, wish: null, sel: null };

    const cands = upcoming(D, reg, now).filter(c => !o.O.has(c.id)), candIds = new Set(cands.map(c => c.id)), raus = erschienen(D, now);
    // Wozu man raten darf: nicht eingetragen (auch nicht als Karte, die es bisher nur in Japan gibt) und in Global zu bekommen
    const offen = id => !o.O.has(id) && (reg !== 'gl' || raus(id) || candIds.has(id));
    const SV = strongest(D, reg, has), { F, own, after, heute, schnell } = SV;   // Peak: Abwehr und Angriff getrennt, Wert für den Plan = Mittel
    const base = own('cc'), baseV = base ? base.v : 0, pBase = { def: own('def'), atk: own('atk') }, pBaseV = { def: pBase.def ? pBase.def.sc : 0, atk: pBase.atk ? pBase.atk.sc : 0 };

    // Welche Karten kommen in Teams vor? eigen = Liste der eigenen Region und Grundteams, sonst nur in den JP-Listen
    const teile = (ks, jp) => new Set(ks.flatMap(k => F[k].flatMap(f => f.T.filter(t => !!t.jp === jp).flatMap(t => t.kennt ? [...t.kennt] : k === 'cc' ? t.r.s : t.ids)))), inCC = teile(['cc'], false), inPeak = teile(['def', 'atk'], false), jpCC = teile(['cc'], true), jpPeak = teile(['def', 'atk'], true);
    // zwei Karten entfernt: X + eine weitere fehlende Karte Y ergeben ein noch besseres Team (z. B. Trio-Banner, Rerun), mehr als beide einzeln zusammen
    function pairOf(id) {
      const mit = SV.zahl('cc', [id]), y = new Set(); let best = null;
      F.cc.forEach((f, i) => f.T.forEach(t => { if (!t.ids.includes(id) || t.jp || t.v <= (SV.von.cc[i] ? SV.von.cc[i].v : 0)) return; const weg = t.ids.filter(z => z !== id && !has(z)); if (t.al || weg.length === 1) weg.filter(offen).forEach(z => y.add(z)); }));
      for (const z of y) { const v = SV.zahl('cc', [id, z]); if (v > mit + SV.zahl('cc', [z]) - heute.cc.v + MIN_GAIN && (!best || v > best.v)) best = { y: z, v }; }
      return best && { y: best.y, r: after('cc', new Set([id, best.y])).r, d: best.v - heute.cc.v };
    }
    // was eine einzelne Karte bringt; ccJp/pkJp: gemessen mit Teams aus Japan (ohne Gewinn: die Global-Liste kennt die Karte nicht)
    const gains = id => {
      const x = new Set([id]), a = { cc: after('cc', x), def: after('def', x), atk: after('atk', x) }, d = {}; SIDES.forEach(k => { d[k] = a[k].v - heute[k].v; });
      const row = k => d[k] > 0 ? a[k].r : null, jp = (ks, known) => ks.some(k => d[k] > 0) ? ks.some(k => d[k] > 0 && a[k].jp) : reg === 'gl' && !known.has(id);
      return { cc: d.cc, ccRow: row('cc'), ccJp: jp(['cc'], inCC), pDef: d.def, pAtk: d.atk, pDefRow: row('def'), pAtkRow: row('atk'), pkJp: jp(['def', 'atk'], inPeak) };
    };
    const info = cands.map(c => {
      const g = gains(c.id);
      return Object.assign({}, c, g, { ccMeasured: inCC.has(c.id) || jpCC.has(c.id), peakMeasured: inPeak.has(c.id) || jpPeak.has(c.id), cost: dist(money.pity, money.srv), pair: pairOf(c.id) });
    });
    const ccValue = pick => SV.zahl('cc', pick), pkValue = pick => (SV.zahl('def', pick) + SV.zahl('atk', pick)) / 2, halb = k => schnell(k, cands).map(f => Object.assign(f, { w: f.w / 2 }));
    const ccSets = schnell('cc', cands), pkSets = halb('def').concat(halb('atk')), suche = (sets, mindest) => optimize(sets, cands, money, goal, mindest);
    // Jedes Banner muss etwas bringen: in CC 1 %. Peak ist das Mittel aus Abwehr und Angriff: Ein Punkt auf nur einer Seite (0,5) ist noch kein Grund zu ziehen
    // Für beides zusammen gilt dasselbe: 1 % in CC wiegt so viel wie ein halber Punkt in Peak
    const PK = MIN_PEAK / 2 + 1e-9, ccPlan = suche(ccSets, MIN_GAIN - 1e-9), pkPlan = suche(pkSets, PK), both = suche(ccSets.map(f => Object.assign({}, f, { w: f.w * PK / MIN_GAIN })).concat(pkSets), PK);
    // short: Es gäbe einen lohnenden Plan, nur das Guthaben reicht nicht
    // steps[i].v = Wert nach diesem Banner (in Peak dazu def und atk): So sieht man, welches wie viel bringt und welches erst mit späteren Karten hilft
    const desc = (p, value, seiten) => { const S = p.sim.steps; S.forEach((s, i) => { const X = S.slice(0, i + 1).map(x => x.id); s.v = value(X); (seiten || []).forEach(k => { s[k] = SV.zahl(k, X); }); }); return { pick: [...p.pick], v: value(p.pick), d: value(p.pick) - value(new Set()), steps: S, spent: p.sim.spent, short: p.short }; };
    R.cands = info;
    const close = overview(D, reg, o.O, now, SV).cc.close.map(r => ({ r, miss: r.miss }));
    R.cc = { base, baseV, complete: !!base, close, now: heute.cc, jpBase: heute.cc.jp ? heute.cc.v : null, plan: desc(ccPlan, ccValue), best: ccValue(new Set(cands.map(c => c.id))) };
    R.peak = { base: pBase, baseV: pBaseV, complete: { def: !!pBase.def, atk: !!pBase.atk }, now: { def: heute.def, atk: heute.atk }, plan: desc(pkPlan, pkValue, ['def', 'atk']) };
    // Abwehr und Angriff nach dem Plan einzeln: Fehlt eine Seite noch ganz, sagt das Mittel nichts
    ['def', 'atk'].forEach(k => { R.peak.plan[k] = after(k, pkPlan.pick).v; });
    R.both = { pick: [...both.pick], steps: both.sim.steps, spent: both.sim.spent };

    // ---- Auswahl-Banner und Wunschliste: SP-Karten, die er nicht hat und die kein Banner im Plan-Zeitraum haben (z. B. Rerun Bokuto ScF).
    // sel = liegt im Auswahl-Banner. Die Liste rechnet mit ausgebauten Karten im ganzen Bestteam, die Empfehlung in R.sel mit der einen Kopie, die es dort gibt
    R.sel = reg === 'gl' ? auswahl(D, o, now, money, goal, cands, { cc: ccPlan.pick, pk: pkPlan.pick }) : null;
    const waehlbar = new Set(R.sel ? R.sel.ids : []), wish = [], all = new Set();
    SIDES.forEach(k => F[k].forEach(f => f.T.forEach(t => (t.kennt || uniq(t.r.s.concat(t.r.e || []))).forEach(id => id && all.add(id)))));
    for (const id of all) {
      const c = D.cards[id]; if (!c || c[1] !== 'SP' || has(id) || candIds.has(id)) continue;
      if (reg === 'gl' && !raus(id)) continue;
      const g = gains(id);
      if (g.cc >= MIN_GAIN || g.pDef >= MIN_PEAK || g.pAtk >= MIN_PEAK) wish.push(Object.assign({ id, sel: waehlbar.has(id) }, g));
    }
    (o.wish || []).forEach(id => { if (!wish.some(w => w.id === +id) && !o.O.has(+id)) wish.push(Object.assign({ id: +id }, gains(+id), { asked: true, sel: waehlbar.has(+id) })); });
    R.wish = wish.sort((a, b) => Math.max(b.cc, (b.pDef + b.pAtk) / 2) - Math.max(a.cc, (a.pDef + a.pAtk) / 2)).slice(0, 8);
    R.pullsNow = most(money.dia, money.tix, money.srv);
    // eine volle Garantie (140 Züge ab Pity 0) – in wie vielen Tagen hat er sie zusammen? null = nicht im nächsten Jahr
    R.guarDays = null; for (let d = 0; d <= 365 && R.guarDays == null; d++) { const x = d ? money.at(money.today + d) : money; if (x.dia >= draw(CAP, x.tix, money.srv).dia) R.guarDays = d; }

    // ---- Resonance Swap
    // (1) Zukunft nach dem Plan: wer steht nach den geplanten Bannern im besten Team? (CC und Peak)
    const viele = !!heute.cc.r && !!heute.cc.r.boss, fut = { cc: after('cc', ccPlan.pick).r, pk: {}, braucht: viele ? [SV.noetig('cc'), SV.noetig('cc', ccPlan.pick)] : null, brauchtPk: null };   // mit Grundteams stehen in den vier Teams bis zu 25 Karten, längst nicht jede zählt
    ['def', 'atk'].forEach(k => { fut.pk[k] = after(k, pkPlan.pick).r; }); if (SV.pkErsatz) fut.brauchtPk = { def: [SV.noetig('def'), SV.noetig('def', pkPlan.pick)], atk: [SV.noetig('atk'), SV.noetig('atk', pkPlan.pick)] };   // auch in Peak spielt jetzt immer jemand
    R.swap = swapPlan(D, o, reg, heute.cc.r, { def: heute.def.r, atk: heute.atk.r }, has, fut, R);
    // (2)+(4) Peak-Konter-Abdeckung je Gegner-Specialty, gewichtet mit der Gegner-Meta (aus Mitschnitten, sonst Peak-Meta)
    R.cover = coverage(D, o, reg, has, cands, pBase);
    // (5) Kosten gegen Nutzen: Züge ab der jetzigen Pity, wenn er nur diese Karte holt, mit den Tickets, die er am letzten Tag des Banners hat. Δ je 100 Züge
    for (const c of R.cands) {
      const pulls = c.cost[goal] || c.cost.p90, d = draw(pulls, Math.max(0, money.at(c.last).tix), money.srv);
      c.price = { pulls, tix: d.tix, dia: d.dia, ccPer100: c.cc / pulls * 100, pkPer100: (c.pDef + c.pAtk) / 2 / pulls * 100 };
    }
    return R;
  }

  // Skill-Summen aus den Spielern des CC-Simulators ("Mein Account"). Manche stehen dort nur mit Standardwerten: Level 80, alle Skills voll,
  // ohne Memory und Potentials. Das ist keine Angabe des Spielers, also gelten seine Kopien als unbekannt. Nach dem ersten Speichern dort heißt „keine Potentials“ {buff: {}} statt null.
  // cards (me/data.js) sagt, welche R oder N sind: Nur die sind mit 2/2/2/3 schon voll. spiel: Das Konto kommt aus dem Spiel, dann stimmen die Stufen immer
  function rosterSk(ro, cards, spiel) {
    const m = new Map(), ohne = p => !p || !(p.set4 || p.set2 || Object.values(p.buff || {}).some(v => +v) || (p.slots || []).some(Boolean));
    for (const k in ro || {}) {
      const q = ro[k], x = q && (q.skill || q.skills); if (!x) continue;
      const t = (+x.S1 || 0) + (+x.S2 || 0) + (+x.S3 || 0) + (+x.S4 || 0), voll = L => ['S1', 'S2', 'S3', 'S4'].every((k, i) => !+x[k] || +x[k] === L[i]);
      const std = !spiel && !(q.memory && q.memory.id) && ohne(q.pot) && (+q.lv || 80) === 80 && voll(/^[RN]$/.test(((cards || {})[q.id || k] || [])[1]) ? [2, 2, 2, 3] : [3, 3, 3, 5]);
      if (t && !std) m.set(+(q.id || k), t);
    }
    return m;
  }

  function swapPlan(D, o, reg, base, pBase, has, fut, R) {
    const S = D.swap, sk = o.sk;
    if (!S) return { err: 'nodata' };
    // last = letzter Termin in dieser Region (Global hatte noch keinen), jp = der in Japan
    const L = S.last || {}, when = { last: L[reg] || null, jp: L.jp || null };
    if (!sk || !sk.size) return { err: 'noskills', ...when };
    const pool = {}; ['SSR', 'UR', 'SP'].forEach(r => (S[r] || []).forEach(id => { pool[id] = r; }));
    // wer wird gebraucht? CC: bestes Team (Start, Ende, Libero) + seine CC-Aufstellung. Peak: seine Peak-Aufstellung (mit
    // Starter-Regel), sonst die besten Meta-Teams, die er stellen kann.
    const usedCC = new Set(), usedPk = new Set();
    // Mit Grundteams sind es vier Teams, eins je Boss-Typ, mit bis zu 25 Karten, und in Peak steht auf jedem Platz wenigstens ein Ersatz: Gebraucht wird, wessen Fehlen im Mittel mindestens
    // 1 % kostet (Peak: einen Punkt Siegquote). Die anderen (leicht) dürfen Kopien abgeben, aber nur, wenn das mehr bringt, und mit dem Hinweis, dass sie in einem der Teams spielen
    const spielt = t => new Set(t ? t.boss ? Object.values(t.boss).flatMap(jeder) : uniq([...t.s, ...t.e, t.li]) : []), imTeam = (t, i) => fut && fut.braucht ? fut.braucht[i] : [...spielt(t)];
    const imPeak = (k, i) => { const t = i ? fut && fut.pk[k] : pBase[k]; return !t ? [] : fut && fut.brauchtPk ? fut.brauchtPk[k][i] : jeder(t); }, alleImPeak = P => new Set(['def', 'atk'].flatMap(k => P && P[k] ? jeder(P[k]) : []));   // i: 0 = heute, 1 = nach dem Plan
    if (base) imTeam(base, 0).forEach(id => usedCC.add(id));
    if (o.ccF) [...o.ccF.court, o.ccF.libero, ...(o.ccF.bench || [])].forEach(id => id && usedCC.add(id));
    // (3) Bank-Wert: wirkt von der Bank -> genutzt, wenn er in seiner CC-Aufstellung auf der Bank sitzt (oder im besten Team steht)
    const benchUse = [];
    if (o.ccF) (o.ccF.bench || []).forEach(id => { if (BENCH[id]) { usedCC.add(id); benchUse.push({ id, why: BENCH[id][0], whyEn: BENCH[id][1] }); } });
    const heutePk = alleImPeak(pBase), pu = peakUse(D, o.peakF, heutePk);
    // Gebraucht wird auch, wer nur im besten Team steht und nicht in der Aufstellung aus dem Spiel: Sonst nahm der Tausch Kenma die Skill-Level weg, ohne den die beste Abwehr 9 Punkte verliert
    if (pu) pu.used.forEach(id => usedPk.add(id));
    ['def', 'atk'].forEach(k => imPeak(k, 0).forEach(id => usedPk.add(id)));
    if (pu) pu.free = pu.free.filter(x => !usedPk.has(x.id) && !usedCC.has(x.id));
    const tot = id => sk.get(id) || 0;
    // Ziel-Wert: gemessener Unterschied seiner Resonanz-Stufen (D.steps). CC in % des Scores, Peak in Punkten Siegquote.
    const ST = D.steps || {}, lvl = t => Math.max(1, rOf(t)), at = (a, t) => a[Math.min(a.length, lvl(t)) - 1];
    const gain = (a, from, to) => a && a.length ? Math.max(0, at(a, to) - at(a, from)) : null, stages = (a, from, to) => a && a.length ? [at(a, from), at(a, to)] : null;
    // Hat die Karte in deinem besten Team eine andere Rolle (Hauptangreifer oder nicht) als bei der Messung, sagt die Zahl dort nichts
    const sameRole = (id, l) => { const own = (D.cc[l] || []).find(x => x[0] === id); return !base || !own || own[1] === 'L' || (own[8] === id) === (base.boss ? Object.values(base.boss) : [base]).some(t => t.main === id); };
    // Gemessen ist jede Karte in ihrem eigenen Bestteam. Zuerst zählt die Liste, aus der dein bestes Team kommt; Karten, die Global noch nicht lange hat, stehen nur in der JP-Liste
    const listen = reg === 'jp' ? ['jp'] : R.cc.now.jp ? ['jp', 'gl'] : ['gl', 'jp'], ccMess = ST.cc || {};
    const ccArr = id => { const l = listen.find(k => ccMess[k] && ccMess[k][id]); return l && sameRole(id, l) ? ccMess[l][id] : null; }, pkArr = (id, side) => ST.pk && ST.pk[id] ? ST.pk[id][side[0]] : null;
    // Peak misst Angriff und Abwehr einzeln: Nur die Seite zählt, auf der die Karte spielt (eigene Aufstellung aus dem Spiel, sonst das beste Team dieser Seite)
    const onSide = (id, k) => { return !!(pu && pu.used.has(id)) || imPeak(k, 0).includes(id); };
    const frac = (from, to) => Math.max(0, Math.min(MAXSK, to) - Math.max(MINSK, from)) / (MAXSK - MINSK);
    const owned = [...sk.keys()].filter(id => pool[id] && has(id));
    const sources = owned.filter(id => !usedCC.has(id) && !usedPk.has(id) && tot(id) > MINSK).sort((a, b) => tot(b) - tot(a)), heuteCC = spielt(base), leichtPk = id => !!(fut && fut.brauchtPk) && heutePk.has(id) && !['def', 'atk'].some(k => imPeak(k, 0).includes(id)), leicht = id => heuteCC.has(id) || leichtPk(id);
    const futCC = new Set(), futPk = new Set(), danachCC = spielt(fut && fut.cc), danachPk = alleImPeak(fut && fut.pk);
    if (fut && fut.cc) imTeam(fut.cc, 1).forEach(id => futCC.add(id));
    ['def', 'atk'].forEach(k => imPeak(k, 1).forEach(id => futPk.add(id)));
    // (1) neue Karten aus dem Plan, die in der Swap-Liste stehen und im künftigen Team spielen: starten mit R1 und brauchen Resonanz
    const planNew = mode => ((mode === 'cc' ? R.cc.plan : R.peak.plan) || { pick: [] }).pick.filter(id => pool[id] && (mode === 'cc' ? futCC : futPk).has(id));
    const pairs = mode => {
      const used = mode === 'cc' ? usedCC : usedPk, future = mode === 'cc' ? futCC : futPk, out = [];
      for (const t of owned) {
        if (!used.has(t) || tot(t) >= MAXSK) continue;
        for (const s of sources) {
          if (s === t || pool[s] !== pool[t] || tot(s) <= tot(t)) continue;
          const f = frac(tot(t), tot(s)), from = tot(t), to = tot(s);
          const gd = mode === 'pk' && onSide(t, 'def') ? gain(pkArr(t, 'def'), from, to) : null, ga = mode === 'pk' && onSide(t, 'atk') ? gain(pkArr(t, 'atk'), from, to) : null;
          const d = mode === 'cc' ? gain(ccArr(t), from, to) : gd == null && ga == null ? null : Math.max(gd || 0, ga || 0);
          const x = { to: t, from: s, rar: pool[t], toSk: from, fromSk: to, d, at: mode === 'cc' ? stages(ccArr(t), from, to) : null, f, measured: d != null, side: mode === 'pk' ? ((gd || 0) >= (ga || 0) ? 'def' : 'atk') : null };
          // (1) nach dem Banner-Plan: Ziel fliegt raus -> lieber warten
          const pl = mode === 'cc' ? R.cc.plan : R.peak.plan;
          x.stale = !!(pl && pl.pick.length && future.size && !(mode === 'cc' ? danachCC : danachPk).has(t));
          // (5) Kosten: 1 Swap-Material der Seltenheit (Tabelle: SP 354, UR 355, SSR 356); hat er es? (Rucksack 0x0801)
          const mat = (D.swap.item || {})[pool[t]], have = o.res && o.res.swapItems ? o.res.swapItems[pool[t]] : null;
          x.cost = { item: mat, n: 1, have };
          // (6) Warnung: was wird schwächer
          const w = [];
          const rs0 = rOf(tot(s)), rs1 = rOf(tot(t)), rt0 = rOf(tot(t)), rt1 = rOf(tot(s));
          if (rs1 < rs0) w.push({ k: 'srcR', id: s, from: rs0, to: rs1 });
          if (rt1 > rt0) w.push({ k: 'dstR', id: t, from: rt0, to: rt1 });
          if (usedPk.has(s) || usedCC.has(s)) w.push({ k: 'srcUsed', id: s });
          if (leicht(s)) w.push({ k: 'srcLeicht', id: s, cc: heuteCC.has(s), pk: leichtPk(s) });
          if (future.has(s) || futCC.has(s) || futPk.has(s)) w.push({ k: 'srcFuture', id: s });
          const trick = pu && pu.free.find(q => q.id === s); if (trick) w.push({ k: 'srcTrick', id: s, also: trick.also });
          w.push({ k: 'keep' });   // Bonds und Memories hängen nicht an der Resonanz: bleiben
          x.warn = w;
          x.netto = x.d == null ? -1 : x.d - (leicht(s) ? MIN_GAIN : 0);   // so viel kostet es höchstens, wenn die Quelle in einem deiner Teams spielt
          if (x.measured && x.netto < 0.1) continue;   // gemessen ohne Nutzen: nicht vorschlagen
          out.push(x);
        }
      }
      // je Ziel nur die beste Quelle; gemessen vor ungemessen, Ziele, die nach dem Plan noch spielen, zuerst
      const best = new Map();
      out.sort((a, b) => (a.stale - b.stale) || b.netto - a.netto || leicht(a.from) - leicht(b.from) || b.f - a.f).forEach(p => { if (!best.has(p.to)) best.set(p.to, p); });
      return [...best.values()].slice(0, 4);
    };
    return { cc: pairs('cc'), pk: pairs('pk'), wait: { cc: planNew('cc'), pk: planNew('pk') }, benchUse, sources: sources.filter(id => !leicht(id)).slice(0, 8).map(id => ({ id, sk: tot(id), rar: pool[id] })), peakUse: pu, ...when, pools: { SSR: (S.SSR || []).length, UR: (S.UR || []).length, SP: (S.SP || []).length } };
  }

  // (2)+(4) Peak: gegen jede Gegner-Specialty die passende Konter-Specialty – kann er sie stellen? Wie oft trifft er den Gegner?
  // Stellen = mindestens 4 (Receive 5) Starter mit dem Tag aus seinen Peak-Karten (Peak-Aufstellung + Bank, sonst SP/UR/SSR, die er hat).
  // Gegner-Anteile: o.oppMeta {p,q,b,r: Anzahl} aus den Lobby-/Match-Mitschnitten des Clients, sonst die Teams der Peak-Meta von heute (h = Team einer früheren Zeit).
  function coverage(D, o, reg, has, cands, pBase) {
    const f = o.peakF, pool = new Set();
    // Die Aufstellung kommt aus dem Spiel und zählt ganz, auch wenn es eine Karte davon bisher nur in Japan gibt: Der Text nennt, wie viele darin stehen
    if (f) [...f.court, f.libero, ...(f.bench || [])].forEach(id => id && o.O.has(id) && pool.add(id));
    else for (const id in D.cards) { const r = D.cards[id][1]; if (has(+id) && (r === 'SP' || r === 'UR' || r === 'SSR')) pool.add(+id); }
    const cnt = { p: 0, q: 0, b: 0, r: 0 }, who = { p: [], q: [], b: [], r: [] };
    const lib = f && f.libero;
    pool.forEach(id => { for (const t of tagsOf(D, id)) if (cnt[t] != null && (id !== lib || t === 'r')) { cnt[t]++; who[t].push(id); } });
    let meta = o.oppMeta, src = 'capture';
    if (!meta) {
      src = 'meta'; meta = { p: 0, q: 0, b: 0, r: 0 };
      const want = reg === 'gl' ? 1 : 0, key = { power: 'p', quick: 'q', block: 'b', receive: 'r' };
      // Gegner sind Abwehr- und Angriffsteams der Meta; "auto" = Specialty mit den meisten Tags der Starter (Libero nur Receive)
      const specOf = t => {
        const k = key[String(t.spec || '').toLowerCase().split(' ')[0]]; if (k) return k;
        const n = { p: 0, q: 0, b: 0, r: 0 };
        t.s.forEach(id => id && [...tagsOf(D, id)].forEach(g => { if (n[g] != null) n[g]++; }));
        if (t.li && tagsOf(D, t.li).includes('r')) n.r++;
        let bestK = null; for (const g in n) if (n[g] >= NEED(g) && (!bestK || n[g] > n[bestK])) bestK = g;
        return bestK;
      };
      [...(D.peak.def || []), ...(D.peak.atk || [])].filter(t => t.g === want && !t.h).forEach(t => { const k = specOf(t); if (k) meta[k]++; });
    }
    const tot = Object.values(meta).reduce((a, b) => a + (+b || 0), 0) || 1;
    const rows = Object.keys(OPPN).map(opp => {
      const k = COUNTER_OF[opp], share = (+meta[opp] || 0) / tot, ok = cnt[k] >= NEED(k);
      const buy = ok ? [] : cands.filter(c => tagsOf(D, c.id).includes(k)).map(c => c.id);
      // nicht in der Aufstellung, aber mit eigenen Karten stellbar? -> umstellen statt kaufen
      const alt = ok || !f ? [] : Object.keys(D.cards).map(Number).filter(id => has(id) && !pool.has(id) && /^(SP|UR|SSR)$/.test(D.cards[id][1]) && tagsOf(D, id).includes(k));
      const canSwitch = !ok && cnt[k] + alt.length >= NEED(k);
      return { opp, k, share, n: cnt[k], need: NEED(k), ok, who: who[k], buy: canSwitch ? [] : buy, alt: canSwitch ? alt.slice(0, NEED(k) - cnt[k] + 2) : [], extra: Math.max(0, cnt[k] - NEED(k)) };
    }).sort((a, b) => b.share - a.share);
    return { rows, src, pool: pool.size, team: !!f };
  }

  // ---------------------------------------------------------------- Konto-Mitschnitt -> Eingaben (Bot, Client, Hub)
  // acc = {players:[{id, skills:{S1..S4}}], formations:[{court, libero, bench, uses:[...]}], res} (Bot buildAccount / Hub)
  function fromAccount(acc) {
    const O = new Set(), sk = new Map();
    for (const p of acc.players || []) { O.add(+p.id); const s = p.skills || p.skill || {}; const t = (s.S1 || 0) + (s.S2 || 0) + (s.S3 || 0) + (s.S4 || 0); if (t) sk.set(+p.id, t); }
    const f = acc.formations || [];
    const pick = name => f.find(x => (x.uses || []).includes(name)) || null;
    // Peak-Aufstellungen stehen nicht immer in 0x0B01 (Modus 15 fehlt oft): dann die Aufstellung, die nach Peak benannt ist
    const named = re => f.find(x => re.test(x.name || '')) || null;
    return { O, sk, res: acc.res || null, peakF: pick('Peak') || named(/peak|attack|angriff|defen[cs]e|abwehr/i), ccF: pick('Club Contest') || named(/\bcc\b|club/i) };
  }

  // ---------------------------------------------------------------- Kurztext (Bot / Client)
  // Eine Discord-Nachricht fasst 2.000 Zeichen. Wird der Text länger, fällt in Stufen das Unwichtigste weg: erst die hinteren Karten jeder Liste,
  // dann abgedeckte und seltene Gegner und die Bank, dann Wunschliste und Konter, dann der Resonanztausch, zuletzt das Auswahl-Banner. Guthaben, heutiges Team und Plan bleiben immer
  function text(D, R, lang, max = 1900) {
    for (let knapp = 0; ; knapp++) { const s = schreib(D, R, lang, knapp); if (s.length <= max || knapp >= 6) return s; }
  }
  function schreib(D, R, lang, knapp) {
    const viele = [4, 3, 2, 1, 1, 1, 1][knapp];
    const de = lang === 'de', t = (a, b) => de ? a : b, nm = id => (D.cards[id] || [String(id)])[0];
    const n1 = v => (Math.round(v * 10) / 10).toFixed(1).replace('.', de ? ',' : '.'), pc = v => v > 0 && v < 0.95 ? t('unter 1 %', 'under 1%') : n1(v) + t(' %', '%');
    const nf = v => Math.round(v).toLocaleString(de ? 'de-DE' : 'en-US'), num = (n, one, many) => nf(n) + ' ' + (n === 1 ? one : many);
    const and = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + t(' und ', ' and ') + a[a.length - 1];
    const dt = s => new Date(ms(s)).toLocaleDateString(de ? 'de-DE' : 'en-GB', { day: 'numeric', month: 'short' });
    const spec = k => de && k === 'r' ? 'Annahme' : OPPN[k];
    const L = [], c = R.cc, p = R.peak, m = R.money;
    const ccNow = c.now.v, pkNow = s => p.now[s].v;
    const JPT = t('gemessen mit Teams aus Japan', 'measured with teams from Japan'), jp = x => x ? ` (${JPT})` : '';
    const when = x => x.live ? t('Banner läuft bis ', 'banner until ') + dt(x.e) : t('Banner ab ', 'banner from ') + (x.est ? '≈' : '') + dt(x.s);
    const pay = (tix, dia) => and([tix ? num(tix, t('SP-Ticket', 'SP ticket'), t('SP-Tickets', 'SP tickets')) : '', dia ? num(dia, t('Diamant', 'diamond'), t('Diamanten', 'diamonds')) : ''].filter(Boolean));
    const seit = m.since ? [` (hochgerechnet seit deinem Login am ${dt(m.since)})`, ` (estimated from your login on ${dt(m.since)})`] : ['', ''], tix = m.tixDay > 0;
    L.push(t(`Dein Guthaben: ${nf(m.dia)} Diamanten und ${num(m.tix, 'SP-Ticket', 'SP-Tickets')}${seit[0]}. Das reicht jetzt für ${num(R.pullsNow, 'Zug', 'Züge')}. Deine Pity steht bei ${m.pity} von ${CAP}. Im Schnitt kommen am Tag etwa ${nf(m.perDay)} Diamanten${tix ? ` und ${n1(m.tixDay)} SP-Tickets` : ''} dazu.`,
      `Your savings: ${nf(m.dia)} diamonds and ${num(m.tix, 'SP ticket', 'SP tickets')}${seit[1]}. That is enough for ${num(R.pullsNow, 'pull', 'pulls')} now. Your pity is at ${m.pity} of ${CAP}. On average about ${nf(m.perDay)} diamonds${tix ? ` and ${n1(m.tixDay)} SP tickets` : ''} come in per day.`)
      + (m.srv === 'jp' ? ' ' + t('Preise, Chancen und Einnahmen für Japan stehen so in den Spieldateien, an einem Japan-Konto geprüft sind sie nicht.', 'Prices, rates and income for Japan come from the game files and have not been checked on a Japanese account.') : ''));
    const around = r => t(`das Team rund um ${nm(r.id)}`, `the team around ${nm(r.id)}`);
    // Mit Grundteams steht hinter der CC-Zahl je Boss-Typ ein eigenes Team: wer dort angreift, „Korai WS, gegen Block Lev TE“
    const voll = !!(c.now.r && c.now.r.boss), ANG = voll ? angreifer(c.now.r) : [], werGreiftAn = a => a.map(([id, o], i) => (i ? t('gegen ', 'against ') + and(o.map(spec)) + ' ' : '') + nm(id)).join(', ');
    const neuAn = r => { const n = r && r.boss && voll ? angreifer(r).map(a => a[0]).filter(id => !ANG.some(a => a[0] === id)) : []; return n.length ? t(`Hauptangreifer ist dann ${and(n.map(nm))}`, `${and(n.map(nm))} ${n.length > 1 ? 'are' : 'is'} the main scorer then`) : ''; };
    // was eine Karte ändert, als ganzer Satz mit vorher und nachher; '' = nichts
    const ccTxt = x => {
      if (!(x.cc >= MIN_GAIN)) return '';
      const how = [voll ? neuAn(x.ccRow) : x.ccRow && !x.ccRow.boss && x.ccRow.id !== x.id ? around(x.ccRow) : '', x.ccJp ? JPT : ''].filter(Boolean), add = how.length ? ` (${how.join(', ')})` : '';
      return voll ? t(`In CC kommen deine Teams damit auf ${pc(ccNow + x.cc)} statt ${pc(ccNow)}${add}.`, `In CC your teams then reach ${pc(ccNow + x.cc)} instead of ${pc(ccNow)}${add}.`) : ccNow > 0 ? t(`In CC kommt dein bestes Team damit auf ${pc(ccNow + x.cc)} statt ${pc(ccNow)}${add}.`, `In CC your best team then reaches ${pc(ccNow + x.cc)} instead of ${pc(ccNow)}${add}.`)
        : t(`Damit ist dein erstes CC-Team vollständig. Es kommt auf ${pc(x.ccRow ? x.ccRow.v : x.cc)}${add}.`, `That completes your first CC team. It reaches ${pc(x.ccRow ? x.ccRow.v : x.cc)}${add}.`);
    };
    const mehrPk = (v0, v) => v - v0 >= 0.05 && (!(v0 > 0) || v >= 0.95);   // „unter 1 % statt unter 1 %“ sagt nichts
    const pkTxt = x => {
      const a = [], d0 = pkNow('def'), k0 = pkNow('atk'), d = mehrPk(d0, d0 + x.pDef), k = mehrPk(k0, k0 + x.pAtk);
      if (d) a.push(d0 > 0 ? t(`hält deine Abwehr ${pc(d0 + x.pDef)} statt ${pc(d0)}`, `your defense then holds ${pc(d0 + x.pDef)} instead of ${pc(d0)}`)
        : t(`ist damit dein erstes Abwehrteam vollständig, es hält ${pc(x.pDef)}${k ? ',' : ''}`, `that completes your first defense team, which holds ${pc(x.pDef)}${k ? ',' : ''}`));
      if (k) a.push(k0 > 0 ? t(`${d ? 'dein Angriff gewinnt' : 'gewinnt dein Angriff'} ${pc(k0 + x.pAtk)} statt ${pc(k0)}`, `your attack ${d ? '' : 'then '}wins ${pc(k0 + x.pAtk)} instead of ${pc(k0)}`)
        : t(`${!d ? 'ist damit dein erstes Angriffsteam vollständig' : d0 > 0 ? 'dein erstes Angriffsteam ist vollständig' : 'dein erstes Angriffsteam auch'}, es gewinnt ${pc(x.pAtk)}`, `${!d ? 'that completes your first attack team, which' : d0 > 0 ? 'your first attack team is complete and' : 'your first attack team, which'} wins ${pc(x.pAtk)}`));
      return a.length ? 'In Peak ' + a.join(t(' und ', ' and ')) + jp(x.pkJp) + '.' : '';
    };
    const price = x => {
      if (!x.price) return '';
      const n = x.price.pulls, cost = pay(x.price.tix, x.price.dia), z = num(n, t('Zug', 'pull'), t('Zügen', 'pulls'));
      return ' ' + (R.goal === 'mean' ? t(`Im Schnitt brauchst du ${num(n, 'Zug', 'Züge')} (${cost}).`, `You need ${z} on average (${cost}).`)
        : R.goal === 'cap' ? t(`Nach ${z} hast du die Karte sicher (${cost}).`, `After ${z} you have the card for sure (${cost}).`)
          : t(`Nach ${z} hast du die Karte zu 90 % (${cost}).`, `After ${z} you have the card with a 90% chance (${cost}).`));
    };
    const line = (x, first, second) => `${nm(x.id)} (${when(x)}): ${[first(x), second(x)].filter(Boolean).join(' ')}${price(x)}`;
    const planTxt = (pl, mode) => {
      const cc = mode === 'cc';
      if (!pl || !pl.pick.length) return t('Zieh jetzt nichts und spar weiter. ', 'Pull nothing now and keep saving. ') + (!pl || pl.short ? t('Für die Karten, die dir helfen, reicht dein Guthaben noch nicht.', 'Your savings are not enough yet for the cards that help you.')
        : t('Keine kommende Karte macht dein Team spürbar stärker.', 'No upcoming card makes your team noticeably stronger.'));
      // Hinter jedem Banner steht, wo die CC-Teams danach stehen, wenn es schon etwas bringt. Wird der Platz knapp, haben nur die ersten drei Banner Termin und Preis, von den übrigen steht der Name da
      const voll3 = knapp ? pl.steps.slice(0, 3) : pl.steps, rest = pl.steps.slice(voll3.length).map(s => nm(s.id)), mehr = (s, i) => cc && voll && pl.steps.length > 1 && s.v - (i ? pl.steps[i - 1].v : pl.v - pl.d) >= 0.05;
      const steps = voll3.map((s, i) => {
        const x = R.cands.find(y => y.id === s.id), w = x ? when(x) + ', ' : '', z = num(s.pulls, t('Zug', 'pull'), t('Züge', 'pulls'));
        return `${nm(s.id)} (${w}${z}${s.tix >= s.pulls ? (s.pulls === 1 ? t(' mit einem SP-Ticket', ' with an SP ticket') : t(', alle mit SP-Tickets', ', all with SP tickets')) : s.tix ? t(`, davon ${s.tix} mit SP-Ticket`, `, ${s.tix} of them with ${s.tix === 1 ? 'an SP ticket' : 'SP tickets'}`) : ''}${mehr(s, i) ? t(`, danach ${pc(s.v)}`, `, then ${pc(s.v)}`) : ''})`;
      });
      const v0 = pl.v - pl.d, d0 = pkNow('def'), k0 = pkNow('atk');
      const res = cc ? (voll ? t(`Deine CC-Teams kommen dann auf ${pc(pl.v)} vom heute stärksten Team, jetzt sind es ${pc(v0)}.`, `Your CC teams then reach ${pc(pl.v)} of today's strongest team. Right now it is ${pc(v0)}.`) : v0 > 0 ? t(`Dein bestes CC-Team kommt dann auf ${pc(pl.v)} vom heute stärksten Team, jetzt sind es ${pc(v0)}.`, `Your best CC team then reaches ${pc(pl.v)} of today's strongest team. Right now it is ${pc(v0)}.`)
        : t(`Dann ist dein erstes CC-Team vollständig. Es kommt auf ${pc(pl.v)} vom heute stärksten Team.`, `Then your first CC team is complete. It reaches ${pc(pl.v)} of today's strongest team.`))
        : [!mehrPk(d0, pl.def) ? '' : d0 > 0 ? t(`Deine Abwehr hält dann ${pc(pl.def)} der Matches, heute sind es ${pc(d0)}.`, `Your defense then holds ${pc(pl.def)} of the matches. Today it is ${pc(d0)}.`)
          : t(`Dann ist dein erstes Abwehrteam vollständig. Es hält ${pc(pl.def)} der Matches.`, `Then your first defense team is complete. It holds ${pc(pl.def)} of the matches.`),
        !mehrPk(k0, pl.atk) ? '' : k0 > 0 ? t(`Dein Angriff gewinnt dann ${pc(pl.atk)} der Matches, heute sind es ${pc(k0)}.`, `Your attack then wins ${pc(pl.atk)} of the matches. Today it is ${pc(k0)}.`)
          : t(`Dann ist dein erstes Angriffsteam vollständig. Es gewinnt ${pc(pl.atk)} der Matches.`, `Then your first attack team is complete. It wins ${pc(pl.atk)} of the matches.`)].filter(Boolean).join(' ');
      return t('Zieh ', 'Pull for ') + steps.join(t(', dann ', ', then for ')) + (rest.length ? t(', danach ', ', after that for ') + and(rest) : '') + '. ' + res;
    };
    L.push('');
    L.push('CC: ' + (voll ? t('Deine besten Teams schaffen jetzt etwa ', 'Your best teams now make about ') + pc(ccNow) + t(' der Punkte vom heute stärksten Team', " of the points of today's strongest team") + ` (${and(Object.keys(OPPN).filter(o => c.now.r.per[o] != null).map(o => `${spec(o)} ${pc(c.now.r.per[o])}`))}). `
      + t(`Hauptangreifer: ${werGreiftAn(ANG)}`, `Main scorer: ${werGreiftAn(ANG)}`) + (c.now.jp ? ` (${JPT})` : '') + '.' + (knapp < 4 && Object.values(c.now.r.boss).some(b => (b.ers || []).length) ? t(' Fehlt dir dort eine Karte, spielt der beste Ersatz, den du hast.', ' Where you lack a card, the best stand-in you own plays.') : '')
      : ccNow > 0 ? t('Dein bestes Team schafft jetzt ', 'Your best team now makes ') + pc(ccNow) + t(' der Punkte vom heute stärksten Team', " of the points of today's strongest team") + ` (${[around(c.now.r), c.now.jp ? JPT : ''].filter(Boolean).join(', ')}).`
      : t('Mit deinen Karten ist noch keins der gemessenen Teams vollständig.', 'Your cards do not complete any of the measured teams yet.') + (c.close.length ? t(' Am nächsten dran: ', ' You are closest to: ') + c.close.slice(0, knapp ? 1 : 2).map(x => t(`das Team rund um ${nm(x.r.id)}`, `the team around ${nm(x.r.id)}`) + ` (${pc(x.r.v)}${x.r.nur ? t(' gegen ', ' vs ') + OPPN[x.r.nur] : ''}, ${x.miss.length === 1 ? t('dir fehlt', 'you are missing') : t('dir fehlen', 'you are missing')} ${and(x.miss.map(nm))}${x.r.jp ? ', ' + JPT : ''})`).join('; ') + '.' : '')));
    // Hilft eine Karte in beiden Modi, steht sie in beiden Listen. Wird der Platz knapp, nennt jede nur ihren Modus, und Termin und Preis stehen einmal da
    const ccL = R.cands.filter(x => x.cc >= MIN_GAIN).sort((a, b) => b.cc - a.cc).slice(0, viele), pkL = R.cands.filter(x => x.pDef >= MIN_PEAK || x.pAtk >= MIN_PEAK).sort((a, b) => (b.pDef + b.pAtk) - (a.pDef + a.pAtk)).slice(0, viele), beide = x => knapp > 0 && ccL.includes(x) && pkL.includes(x);
    ccL.forEach(x => L.push('  • ' + line(x, ccTxt, beide(x) ? () => '' : pkTxt)));
    L.push('  Plan: ' + planTxt(c.plan, 'cc'));
    L.push('');
    const dN = pkNow('def'), kN = pkNow('atk'), hold = pc(dN) + t(' der Matches', ' of the matches') + jp(p.now.def.jp), win = pc(kN) + (dN > 0 ? '' : t(' der Matches', ' of the matches')) + jp(p.now.atk.jp);
    L.push('Peak: ' + (dN > 0 && kN > 0 ? t(`Deine beste Abwehr hält heute ${hold}, dein bester Angriff gewinnt ${win}.`, `Your best defense now holds ${hold}, and your best attack wins ${win}.`)
      : dN > 0 ? t(`Deine beste Abwehr hält heute ${hold}. Für den Angriff ist noch keins der gemessenen Teams vollständig.`, `Your best defense now holds ${hold}. For the attack, none of the measured teams is complete yet.`)
        : kN > 0 ? t(`Dein bester Angriff gewinnt heute ${win}. Für die Abwehr ist noch keins der gemessenen Teams vollständig.`, `Your best attack now wins ${win}. For the defense, none of the measured teams is complete yet.`)
          : t('Mit deinen Karten ist noch keins der gemessenen Peak-Teams vollständig.', 'Your cards do not complete any of the measured Peak teams yet.')));
    pkL.forEach(x => L.push('  • ' + (beide(x) ? `${nm(x.id)} (${t('steht oben bei CC', 'see CC above')}): ${pkTxt(x)}` : line(x, pkTxt, ccTxt))));
    L.push('  Plan: ' + planTxt(p.plan, 'pk'));
    const W = R.sel;
    if (W && knapp < 6) {
      const bn = (de ? W.name.de : W.name.en) || W.name.en || '', fuer = (id, was) => nm(id) + t(' für ', ' for ') + was, wer = W.cc && W.cc === W.pk ? [fuer(W.cc, t('CC und Peak', 'CC and Peak'))] : [W.cc && fuer(W.cc, 'CC'), W.pk && fuer(W.pk, 'Peak')].filter(Boolean), z = num(W.price.pulls, t('Zug', 'pull'), t('Zügen', 'pulls')), g = R.goal;
      const ohne = [c.plan.pick.length && !W.mit.cc && 'CC', p.plan.pick.length && !W.mit.pk && 'Peak'].filter(Boolean), kost = `(${pay(W.price.tix, W.price.dia)})`, cap = CAP - m.pity;
      L.push('');
      L.push(t(`Auswahl-Banner: „${bn}“ ${W.live ? 'läuft bis' : 'startet am'} ${dt(W.live ? W.e : W.s)} und lässt dich eine von ${W.ids.length} SP-Karten wählen. `, `Select banner: “${bn}” ${W.live ? 'runs until' : 'starts on'} ${dt(W.live ? W.e : W.s)} and lets you choose one of ${W.ids.length} SP cards. `)
        + (!wer.length ? t('Für dich ist keine dabei, die messbar etwas bringt.', 'None of them helps you measurably.') : [t(`Eine einzelne Kopie bringt dir dort am meisten von ${and(wer)}.`, `With a single copy, the best ${wer.length > 1 ? 'picks for you are' : 'pick for you is'} ${and(wer)}.`),
          t(`Laut Spieltabellen kommt deine Wahl ${g === 'mean' ? 'im Schnitt' : g === 'cap' ? 'sicher' : 'zu 90 %'} in ${z} ${kost}${g === 'cap' ? '' : `, spätestens in ${cap}`}.`, `By the game tables your pick comes ${g === 'mean' ? 'on average' : g === 'cap' ? 'for sure' : 'with a 90% chance'} within ${z} ${kost}${g === 'cap' ? '' : `, at the latest after ${cap}`}.`),
          !W.geht ? t('So viel hast du bis zum letzten Tag nicht.', 'You will not have that much by the last day.')
            : ohne.length ? t(`Das reicht bis zum letzten Tag, aber nicht zusammen mit deinem ${ohne.length > 1 ? 'CC- oder Peak-Plan' : ohne[0] + '-Plan'}.`, `You can afford that by the last day, but not together with your ${ohne.join(' or ')} plan.`)
              : t('Das reicht bis zum letzten Tag.', 'You can afford that by the last day.')].join(' ')));
    }
    if (R.wish.length && knapp < 4) {
      L.push('');
      L.push(R.wish.some(w => w.sel) ? t('Lohnt sich auch, voll ausgebaut im ganzen Bestteam gerechnet:', 'Also worth it, measured fully built in a complete best team:') : t('Lohnt sich, falls der Banner wiederkommt:', 'Worth pulling if the banner comes back:'));
      R.wish.slice(0, viele).forEach(w => L.push(`  • ${nm(w.id)}${w.sel ? t(' (jetzt im Auswahl-Banner)', ' (in the select banner now)') : ''}: ${[ccTxt(w), pkTxt(w)].filter(Boolean).join(' ') || t('Bringt deinen Teams nichts.', 'It does not help your teams.')}`));
    }
    if (R.cover && knapp < 4) {
      L.push('');
      L.push(t(`Konter in Peak: In Klammern steht, wie oft du auf diese Specialty triffst (${R.cover.src === 'capture' ? 'aus den Gegnern in deinen Peak-Lobbys' : 'geschätzt aus der Peak-Meta'}).`, `Counters in Peak: The number in brackets is how often you meet this specialty (${R.cover.src === 'capture' ? 'from the opponents in your Peak lobbies' : 'estimated from the Peak meta'}).`));
      const hoechst = knapp ? 3 : 6, names = a => a.slice(0, hoechst).map(nm).join(', ') + (a.length > hoechst ? ' …' : ''), opp = r => `${spec(r.opp)} (${Math.round(r.share * 100)}${t(' %', '%')})`;
      R.cover.rows.filter(r => !r.ok).sort((a, b) => b.share - a.share).slice(0, viele).forEach(r => {
        const k = spec(r.k), team = R.cover.team;
        let s = t(`Gegen ${opp(r)} hilft ${k}. Dafür brauchst du ${r.need} Starter mit ${k}, ${team ? 'in deiner Peak-Aufstellung' : 'unter deinen Karten'} ${r.n === 1 ? 'ist nur 1' : r.n ? `sind nur ${r.n}` : 'ist keiner'}.`,
          `Against ${opp(r)}, ${k} helps. It needs ${r.need} starters with ${k}, but ${team ? 'your Peak lineup has' : 'you have'} ${r.n ? `only ${r.n}` : 'none'}.`);
        if (r.alt.length) s += t(` Diese Karten von dir passen: ${names(r.alt)}.`, ` These cards of yours fit: ${names(r.alt)}.`);
        if (r.buy.length) s += r.share < 0.1 ? t(` Diesen Gegner triffst du selten, dafür lohnt sich ein Banner kaum (${names(r.buy)}).`, ` You rarely meet this opponent, so a banner is hardly worth it (${names(r.buy)}).`)
          : t(` Aus den kommenden Bannern ${r.buy.length === 1 ? 'passt' : 'passen'}: ${names(r.buy)}.`, ` From the upcoming banners ${r.buy.length === 1 ? 'this one fits' : 'these fit'}: ${names(r.buy)}.`);
        L.push('  • ' + s);
      });
      const done = R.cover.rows.filter(r => r.ok).map(r => t(`${opp(r)} mit ${spec(r.k)} (${r.n} Karten, ${r.need} nötig)`, `${opp(r)} with ${spec(r.k)} (${r.n} cards, ${r.need} needed)`));
      if (done.length && knapp < 2) L.push('  • ' + t('Schon abgedeckt: ', 'Already covered: ') + done.join(', ') + '.');
    }
    const S = R.swap;
    if (S && !S.err && (S.cc.length || S.pk.length) && knapp < 5) {
      L.push('');
      L.push(S.last ? t('Resonanztausch: Beim nächsten Event kannst du die Skill-Level von zwei Karten tauschen. Das lohnt sich für dich:', 'Resonance Swap: In the next event you can swap the skill levels of two cards. This is worth it for you:')
        : t('Resonanztausch: Dieses Event tauscht die Skill-Level von zwei Karten. In Global gab es das noch nicht, ein Termin steht nicht fest. Wenn es kommt, lohnt sich für dich:', 'Resonance Swap: This event swaps the skill levels of two cards. Global has not had it yet and there is no date. When it comes, this is worth it for you:'));
      const nutzen = (x, mode) => x.d == null ? t(' Wie viel das bringt, ist noch nicht gemessen.', ' How much that helps has not been measured yet.') : mode === 'cc' ? t(` Das eigene Bestteam von ${nm(x.to)} macht damit ${pc(x.at[1])} statt ${pc(x.at[0])} seiner vollen Punkte.`, ` The best team around ${nm(x.to)} then makes ${pc(x.at[1])} instead of ${pc(x.at[0])} of its full points.`)
        : t(` ${zwei ? 'In Peak' : 'Damit'} gewinnst du ${zwei ? 'damit ' : ''}etwa ${x.d < 1 ? n1(x.d) : nf(x.d)} von 100 Matches mehr.`, ` ${zwei ? 'In Peak you' : 'You'} then win about ${x.d < 1 ? n1(x.d) : nf(x.d)} more matches out of 100.`);
      // Derselbe Tausch für CC und Peak steht nur einmal da
      const c0 = S.cc[0], p0 = S.pk[0], zwei = !!(c0 && p0 && c0.from === p0.from && c0.to === p0.to && c0.stale === p0.stale);
      const sw = (x, mode) => t(`Tausche ${nm(x.from)} (zusammen ${x.fromSk} Skill-Level) mit ${nm(x.to)} (${x.toSk}).`, `Swap ${nm(x.from)} (${x.fromSk} skill levels in total) with ${nm(x.to)} (${x.toSk}).`)
        + x.warn.filter(w => w.k === 'srcLeicht' && !(mode === 'pk' && c0 && c0.from === x.from)).map(w => { const wo = w.cc && w.pk ? ['deiner CC- und Peak-Teams', 'your CC and Peak teams'] : w.pk ? ['deiner Peak-Teams', 'your Peak teams'] : ['deiner CC-Teams', 'your CC teams']; return t(` ${nm(x.from)} spielt zwar in einem ${wo[0]}, ist dort aber fast ohne Verlust ersetzbar.`, ` ${nm(x.from)} plays in one of ${wo[1]}, but someone else can take over there with hardly any loss.`); }).join('')
        + nutzen(x, mode) + (zwei ? nutzen(p0, 'pk') : '')
        + (x.stale ? t(` Entscheide das erst nach deinem Banner-Plan, denn danach spielt ${nm(x.to)} nicht mehr in deinem besten Team.`, ` Decide this after your banner plan, because ${nm(x.to)} no longer plays in your best team then.`) : '')
        + t(` Das kostet 1 ${x.rar}-Resonanzvolleyball`, ` It costs 1 ${x.rar} Resonance Volleyball`) + (x.cost.have != null ? t(`, du hast ${x.cost.have || 'keinen'}`, `, you have ${x.cost.have || 'none'}`) : '') + '.'
        + x.warn.filter(w => w.k === 'srcR').map(w => t(` Achtung: ${nm(w.id)} fällt dadurch von R${w.from} auf R${w.to}.`, ` Careful: ${nm(w.id)} drops from R${w.from} to R${w.to}.`)).join('');
      if (S.wait && S.wait.cc.length) L.push('  ' + t(`Warte noch mit dem Tausch: ${and(S.wait.cc.map(nm))} aus deinem CC-Plan ${S.wait.cc.length === 1 ? 'startet mit R1 und braucht' : 'starten mit R1 und brauchen'} die Skill-Level dringender.`, `Wait with the swap: ${and(S.wait.cc.map(nm))} from your CC plan ${S.wait.cc.length === 1 ? 'starts at R1 and needs' : 'start at R1 and need'} the skill levels more.`));
      if (c0) L.push((zwei ? t('  CC und Peak: ', '  CC and Peak: ') : '  CC: ') + sw(c0, 'cc'));
      if (p0 && !zwei) L.push('  Peak: ' + sw(p0, 'pk'));
      if (S.benchUse && S.benchUse.length && knapp < 2) L.push('  ' + t('Diese Karten helfen deinem CC-Team schon von der Bank aus und bleiben deshalb, wie sie sind: ', 'These cards already help your CC team from the bench, so they stay as they are: ') + S.benchUse.map(b => nm(b.id) + ' (' + (de ? b.why : b.whyEn) + ')').join(', ') + '.');
    }
    return L.join('\n');
  }

  // Für welchen Server jemand die Seiten sieht (p = Einstellungen von „Für dich“): Der Login weiß, wo er spielt, und gilt, bis danach jemand den anderen wählt
  // (p.regT = wann). Im Diamanten-Rechner genauso (login() in wiki/lib/diastate.js), auf allen anderen Seiten auch (region() in wiki/lib/besitz.js).
  // Bis zum 24.12.2026 stand kein Tag dabei: „jp“ hat dann jemand gewählt, „gl“ war nur die Vorgabe
  function server(p, login) {
    const wo = /^(gl|na|jp):/.exec((login || {}).acc);
    if (wo && +login.t > (+p.regT || (p.reg === 'jp' ? Infinity : 0))) { p.reg = wo[1] === 'jp' ? 'jp' : 'gl'; p.regT = +login.t; }
    return p.reg === 'jp' ? 'jp' : 'gl';
  }

  const api = { plan, overview, zaehlt, server, text, angreifer, dist, chance, draw, most, purse, day: (s, reg) => gameDay(ms(s), reg || 'gl'), simulate, strongest, uebergabe, ersatzFuer, abstand, siegquote, fromAccount, rosterSk, peakUse, upcoming, PULL, CAP, MIN_GAIN, MIN_PEAK };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.HFHSave = api;
})(typeof self !== 'undefined' ? self : this);
