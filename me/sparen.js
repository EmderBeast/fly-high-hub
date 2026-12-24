// Fly High Hub – Sparplan "Worauf sparen?" (15.12.2026). Emder: "du wirst ja sehen was leute für teams und charactere haben etc.
// du kennst ja auch die banner die bald rauskommen. dann sollst du vorschläge machen was man sich als nächstes holen sollte für
// peak oder für cc" + Resonance Swap ("welcher character sich lohnen würde dafür weil er nicht viel nutzen hat") + Peak-Starter
// für die Konter-Specialty zählen als genutzt, außer ein anderer Spieler im Team gibt dieselbe Specialty schon.
//
// Läuft im Browser (me/, window.HFHSave) und in Node (Discord-Bot, HFH Client: require). Keine Abhängigkeiten.
// Daten: me/data.js (window.HFHME, tools/me/build.cjs). Eingaben je Spieler:
//   O      Set der Karten-IDs, die er hat          sk   Map id -> Summe der Skill-Stufen (Resonanz, 4 = R1 … 14 = R6)
//   res    {diamonds, spTickets, pity}             perDay Diamanten pro Tag (Diamanten-Rechner, Standard 586)
//   peakF  seine Peak-Aufstellung {court:[6], libero, bench:[]} aus dem Konto-Mitschnitt (0x0B01, Modus Peak), sonst null
//   ccF    seine CC-Aufstellung (gleiches Format) oder null
// Regeln:
//   - CC-Wert einer Karte = um wie viel sein bestes Team besser wird, wenn er sie hat: bestes Bestteam (Tierliste v2 = eigenes
//     Bestteam jeder Karte, nie Tausch ins Meta-Team), das er mit seinen Karten + der neuen stellen kann, minus heute. Score in % des
//     stärksten Teams im Spiel (Mittel der 4 Boss-Specialties).
//   - Peak-Wert = dasselbe mit den Teams der Peak-Meta (Abwehr: wie oft es hält, Angriff: Siegquote), in Prozentpunkten.
//   - Kosten wie der Pull-Planer im Wiki (Spieldateien): 150 Diamanten oder 1 SP-Ticket je Zug, 0,1 % je Zug, ab Zug 91 +0,32 % je
//     Zug, Zug 140 sicher; die Pity zählt über alle SP-Banner weiter und beginnt nach jedem SP bei 0.
//   - Plan = die Auswahl kommender Banner, die das beste Team ergibt und bezahlbar ist (Diamanten am letzten Banner-Tag =
//     heute + Einnahmen bis dahin − schon geplante Züge). Alle Teilmengen werden geprüft (höchstens 12 Banner).
//   - Resonance Swap tauscht die Resonanz (Skill-Stufen) zweier Karten derselben Seltenheit aus der Event-Liste. Quelle = Karte mit
//     viel Resonanz, die er in keinem Modus braucht; Ziel = Spieler seines besten Teams mit wenig Resonanz. Wert = wie viel
//     stärker das eigene Bestteam des Ziels mit der neuen Stufe ist als mit der alten (Resonanz-Seite, tools/reso: jede Stufe
//     R1..R6 einzeln gemessen, zwischen zwei Stufen zählt die untere). Nicht linear: Korai (Winter Sports) springt erst auf R4.
(function (root) {
  'use strict';
  const PULL = 150, CAP = 140, MAXSK = 14, MINSK = 4, MIN_GAIN = 1, MIN_PEAK = 1;
  const OPPN = { r: 'Receive', p: 'Power', q: 'Quick', b: 'Block' };
  // Peak-Konter wie die Engine (HFH.COUNTERS): Receive schlägt Quick, Quick schlägt Block, Block schlägt Power, Power schlägt Receive
  const COUNTER_OF = { q: 'r', b: 'q', p: 'b', r: 'p' };   // gegen Gegner-Specialty X hilft COUNTER_OF[X]
  const NEED = k => k === 'r' ? 5 : 4;
  const RNEED = [4, 6, 8, 10, 12, 14];                      // Skill-Summe für R1..R6
  const rOf = t => RNEED.filter(x => t >= x).length;
  // Karten, die in CC auch von der Bank wirken (Wiki "Auswechslung", Spieltabellen/Mitschnitte): zählen als genutzt, wenn sie auf der Bank sitzen
  const BENCH = { 5506: ['S3 +150 % Reflex/Spirit', 'S3 +150% reflex/spirit'], 5401: ['S1/R2 Heilung von der Bank', 'S1/R2 heal from the bench'], 5102: ['ATK/DEF-Tech von der Bank', 'ATK/DEF tech from the bench'], 1109: ['S3-Stapel von der Bank', 'S3 stacks from the bench'], 5901: ['S3 [Yearning] nur auf der Bank', 'S3 [Yearning] only on the bench'], 5501: ['S3 wirkt auf die Bank', 'S3 works on the bench'] };

  // Züge bis zum SP, wenn die Pity schon bei p steht (wie wiki/lib/pullplan.js)
  const DIST = {};
  function dist(p) {
    p = Math.max(0, Math.min(CAP - 1, p | 0));
    if (DIST[p]) return DIST[p];
    let surv = 1, mean = 0, acc = 0, p90 = CAP - p, p50 = CAP - p;
    for (let n = p + 1; n <= CAP; n++) {
      const h = n >= CAP ? 1 : Math.min(1, 0.001 + (n > 90 ? 0.0032 * (n - 90) : 0)), q = surv * h, k = n - p;
      mean += q * k; acc += q;
      if (acc >= 0.5 && p50 === CAP - p) p50 = k;
      if (acc >= 0.9 && p90 === CAP - p) p90 = k;
      surv *= 1 - h;
    }
    return (DIST[p] = { mean: Math.round(mean), p50, p90, cap: CAP - p });
  }
  // Chance, mit n Zügen (ab Pity p) das SP zu bekommen
  function chance(p, n) {
    let surv = 1;
    for (let k = p + 1; k <= Math.min(CAP, p + n); k++) { const h = k >= CAP ? 1 : 0.001 + (k > 90 ? 0.0032 * (k - 90) : 0); surv *= 1 - h; }
    return 1 - surv;
  }

  const ms = s => Date.parse(String(s).length <= 10 ? s + 'T06:00Z' : s + 'Z');
  const tagsOf = (D, id) => ((D.cards[id] || [])[4] || '');

  // ---------------------------------------------------------------- Teams
  // bank = wer nur auf der Bank sitzt. Heißt mit Absicht nicht bench: Die Bank von fast jedem JP-Team gibt es in Global noch nicht (Yamaguchi
  // Hw), und need in strongest() würde dann kein JP-Team mehr gelten lassen, obwohl ohne sie nur wenige Prozent fehlen
  const zeile = x => ({ id: x[0], t: x[1], v: x[2], best: x[4], s: x[5], e: x[6], li: x[7], main: x[8], per: x[9] || {}, bank: x[10] || [] }), mitte = a => a.reduce((x, y) => x + y, 0) / a.length;
  // Was ist „das stärkste Team“? Die Tierliste zählt in Prozent der Bestteams, mit denen sie gerechnet ist. Gibt es inzwischen stärkere (D.cc.neu, gebaut
  // von tools/me/build.cjs, seit 24.12.2026), sind die 100 %: Alle Werte werden daran gemessen (anMarke), und die neuen Teams zählen mit (neuRow)
  const neuIn = (D, reg) => { const N = (D.cc.neu || {})[reg]; return N && N.m && N.tabs ? Object.assign({ wer: id => String((D.cards[id] || [id])[0]).split(' ')[0] }, N) : null; };   // wer: „Kunimi SpF“ -> „Kunimi“
  function anMarke(r, m) {   // m = {Boss: so viel % macht das neue Team vom alten}
    const k = Object.keys(m), per = Object.fromEntries(Object.entries(r.per).map(([o, v]) => [o, m[o] ? 100 * v / m[o] : v]));
    return Object.assign({}, r, { per, v: k.every(o => o in per) ? mitte(k.map(o => per[o])) : 100 * r.v / mitte(k.map(o => m[o])) });
  }
  function ccRows(D, reg) {
    const N = neuIn(D, reg), rows = (D.cc[reg] || []).filter(x => x[1] !== 'L').map(zeile);
    return N ? rows.map(r => anMarke(r, N.m)) : rows;
  }
  // Die vier neuen Bestteams (eins je Boss) mit den Karten, die du hast (hat = id => ja/nein), als ein Eintrag wie in der Tierliste: Auch dort hat eine
  // Karte je Boss ihr eigenes Team. Fehlt dir eine Karte, steht auf ihrem Platz der beste andere, den du hast, und der dafür gemessene Verlust geht ab
  // (tools/me/ersatz.cjs), bei mehreren malgenommen. Das Spiel lässt jeden Spieler nur einmal zu, auch in zwei Fassungen: Wer schon im Team steht,
  // springt nicht ein. Null heißt: Der Hauptangreifer fehlt dir (dann ist es ein anderes Team), oder für einen Platz hast du niemanden, der gemessen ist.
  //   je     {Boss: {s, e, li, bank, tab, best, statt, trick}}. Gezeigt wird das Team mit dem höchsten Wert, gegen(r, Boss) nimmt ein anderes
  //   statt  {fehlende Karte: wer dort steht}, 0 = der Platz auf der Bank bleibt leer
  //   fehlt  was dir davon fehlt und mindestens 1 % kostet, das Wichtigste zuerst
  const BOSS = { r: 'receive', p: 'power', q: 'quick', b: 'block' };
  function neuRow(N, hat) {
    if (!N || !hat(N.main)) return null;
    const O = Object.keys(N.tabs), per = {}, je = {}, minus = {};
    for (const o of O) {
      const t = N.tabs[o], wir = new Set(t.s.concat(t.e, t.li, t.bank).filter(hat).map(N.wer)), statt = {}; per[o] = 100;
      for (const id of Object.keys(t.ohne).map(Number).filter(id => !hat(id)).sort((a, b) => t.ohne[b][0][1] - t.ohne[a][0][1])) {
        const x = t.ohne[id].find(([wer]) => !wer || hat(wer) && !wir.has(N.wer(wer))); if (!x) return null;
        statt[id] = x[0]; wir.add(N.wer(x[0])); per[o] *= 1 - x[1] / 100; minus[id] = (minus[id] || 0) + x[1] / O.length;
      }
      const da = id => id in statt ? statt[id] : id; je[o] = { s: t.s.map(da), e: t.e.map(da), li: da(t.li), bank: t.bank.map(da).filter(Boolean), tab: t.k, best: BOSS[o], statt, trick: !!t.trick };
    }
    const r = { id: N.main, t: 'S', main: N.main, neu: true, per, v: mitte(O.map(o => per[o])), je, fehlt: Object.keys(minus).map(Number).filter(id => minus[id] >= MIN_GAIN).sort((a, b) => minus[b] - minus[a]) };
    return gegen(r, O.slice().sort((a, b) => per[b] - per[a] || N.m[b] - N.m[a])[0]);
  }
  const gegen = (r, o) => r && r.je && r.je[o] ? Object.assign({}, r, r.je[o]) : r;
  // Karten der neuen Bestteams, die im Mittel über die vier Bosse mindestens 1 % bringen, wenn dafür nur einfache Karten da sind
  const neuIds = N => { const m = {}, T = Object.values(N ? N.tabs : {}); T.forEach(t => Object.entries(t.ohne).forEach(([id, L]) => { m[id] = (m[id] || 0) + L[L.length - 1][1] / T.length; })); return Object.keys(m).map(Number).filter(id => m[id] >= MIN_GAIN); };
  // Die JP-Liste zählt in Prozent vom stärksten Team in Japan, und das macht heute etwa 1,65-mal so viele Punkte wie das stärkste in
  // Global (top = D.cc.jpTop, je Gegner). Umgerechnet auf Global, sonst stünde ein Team, das so gut ist wie das beste hier, mit 60 % da.
  function inGlobal(r, top) {
    const k = Object.keys(top || {});
    if (!k.length) return r;
    const per = Object.fromEntries(Object.entries(r.per).map(([o, v]) => [o, v * (top[o] || 1)]));
    return Object.assign({}, r, { per, v: k.every(o => o in per) ? mitte(k.map(o => per[o])) : r.v * mitte(k.map(o => top[o])) });
  }
  function peakRows(D, reg, side) {
    const want = reg === 'gl' ? 1 : 0;
    return (D.peak[side] || []).filter(t => t.g === want).map(t => Object.assign({}, t, { sig: t.s.map(x => x || 0).join(',') + '|' + (t.li || 0) }));
  }
  // bestes Team, dessen 6 Startspieler alle da sind (Libero/Wechsel ändern den Score kaum bzw. sind extra vermerkt; JP-Teams: siehe need)
  function bestOf(rows, has, val) {
    let best = null;
    for (const r of rows) { if ((r.need || r.s).some(id => id && !has(id))) continue; if (!best || val(r) > val(best)) best = r; }
    return best;
  }
  const ccVal = r => r.v, pkVal = r => r.sc, SIDES = ['cc', 'def', 'atk'];
  // Dein stärkstes Team je Seite (k = cc, def, atk) mit den Karten, die du hast (has), und denen aus x dazu.
  // In Global zählen immer beide Listen: Karten, die es hier noch nicht gibt (oder die die Global-Tierliste noch nicht kennt), stehen nur in
  // den JP-Listen (CC umgerechnet, siehe inGlobal; Peak: die Gegner in Japan sind stärker, der Wert ist also eher zu niedrig).
  // Ein JP-Team braucht auch seine Wechsel (und Libero oder Bankspieler, die es hier noch nicht gibt), sonst stünde ein Wert da, den hier niemand erreicht.
  // after(k, x) = {v, r: Team, jp: steht nur in der JP-Liste}, heute = ohne neue Karte, own = bestes Team aus der Liste der eigenen Region
  function strongest(D, reg, has) {
    const cr = ccRows(D, reg), N = neuIn(D, reg), nn = neuIds(N), pr = { def: peakRows(D, reg, 'def'), atk: peakRows(D, reg, 'atk') }, mem = t => t.s.concat(t.e || [], t.bench || [], [t.li]);
    const set = a => new Set(a.filter(Boolean)), inCC = set(cr.flatMap(r => r.s).concat(nn)), inPeak = set(pr.def.concat(pr.atk).flatMap(mem));
    const J = reg === 'gl' ? (() => {
      const here = set([...cr.flatMap(mem), ...inPeak]), need = r => Object.assign({}, r, { need: [...set(r.s.concat(r.e || [], (r.bench || []).concat(r.li).filter(id => !here.has(id))))] });
      const mj = neuIn(D, 'jp'), top = Object.fromEntries(Object.entries(D.cc.jpTop || {}).map(([o, v]) => [o, v * (mj ? mj.m[o] : 100) / (N ? N.m[o] : 100)]));   // jpTop gilt zwischen den Bestteams der beiden Tierlisten
      const cj = ccRows(D, 'jp').map(r => need(inGlobal(r, top))), pj = { def: peakRows(D, 'jp', 'def').map(need), atk: peakRows(D, 'jp', 'atk').map(need) };
      return { rows: { cc: cj, def: pj.def, atk: pj.atk }, inC: set(cj.flatMap(r => r.s)), inP: set(pj.def.concat(pj.atk).flatMap(mem)) };
    })() : null;
    const val = k => k === 'cc' ? ccVal : pkVal, mit = x => id => has(id) || !!x && x.has(id), best = (rows, k, x) => bestOf(rows, mit(x), val(k));
    // Mit vielen Lücken ist das neue Bestteam nicht mehr dieses Team. Unter der Hälfte der Punkte zählt es nur, wenn auch ein ganzes Team aus den Listen geht
    const neu = x => { const n = neuRow(N, mit(x)); return n && (n.v >= 50 || best(cr, 'cc', x) || J && best(J.rows.cc, 'cc', x)) ? n : null; };
    const own = (k, x) => { const a = best(k === 'cc' ? cr : pr[k], k, x), n = k === 'cc' && neu(x); return n && !(a && a.v >= n.v) ? n : a; };
    const after = (k, x) => {
      const a = own(k, x), b = J && best(J.rows[k], k, x), va = a ? val(k)(a) : 0, vb = b ? val(k)(b) : 0;
      return vb > va ? { v: vb, r: b, jp: true } : { v: va, r: a, jp: false };
    };
    return { cr, N, nn, neu, pr, J, inCC, inPeak, own, after, heute: Object.fromEntries(SIDES.map(k => [k, after(k)])) };
  }
  // Gab es die Karte in Global schon? Es zählt ihr Tag in der Release-Liste (das letzte Feld dort heißt nur „steht in den Spieldateien“).
  // Karten ohne Eintrag sind alte Karten, die es von Anfang an gibt
  function erschienen(D, now) {
    const tag = new Map((D.rel.chars || []).map(x => [x[0], x[1]])), t = now.toISOString();
    return id => !tag.has(id) || !!tag.get(id) && tag.get(id) <= t;
  }
  // „Für dich“ und „Banner-Wert“ (me/app.js), aus derselben Rechnung wie der Plan. Je Seite (cc, def, atk):
  // best = dein Team von heute, alt = weitere, die gehen, gains = Karten, von denen eine allein reicht (d = Gewinn), near = zwei fehlen noch,
  // close = am nächsten dran, solange noch keins geht (je Satz fehlender Karten das stärkste Team), top = das stärkste Team der eigenen Liste
  function overview(D, reg, O, now, S) {
    now = now || new Date(); S = S || strongest(D, reg === 'jp' ? 'jp' : 'gl', id => O.has(id));
    const uniq = a => [...new Set(a)], raus = erschienen(D, now), t = now.toISOString().slice(0, 16);
    // Teams aus der JP-Liste nur, wenn man die fehlenden Karten in Global schon holen kann oder ihr Banner feststeht
    const geplant = new Set((D.rel.gl || []).filter(b => b[1] >= t).flatMap(b => b[4])), holbar = id => raus(id) || geplant.has(id) || S.inCC.has(id) || S.inPeak.has(id);
    const fehlt = ids => uniq(ids.filter(id => id && !O.has(id)));
    const seite = k => {
      const v = k === 'cc' ? ccVal : pkVal, mit = jp => r => { const miss = fehlt(r.need || r.s); return Object.assign({}, r, { jp, miss, missB: fehlt((r.e || []).filter(id => !r.s.includes(id) && !miss.includes(id))) }); };
      // die neuen Bestteams: mit deinen Karten von heute, und mit einer oder zwei von denen, die dir dafür fehlen
      const nf = fehlt(S.nn), neue = k !== 'cc' || !S.N ? [] : [[], ...nf.map(a => [a]), ...nf.flatMap((a, i) => nf.slice(i + 1).map(b => [a, b]))]
        .map(miss => { const r = S.neu(new Set(miss)); return r && Object.assign(r, { jp: false, miss, missB: r.fehlt }); }).filter(Boolean);
      const eigen = neue.concat((k === 'cc' ? S.cr : S.pr[k]).map(mit(false))), alle = eigen.concat(S.J ? S.J.rows[k].map(mit(true)).filter(r => r.miss.every(holbar)) : []).sort((a, b) => v(b) - v(a));
      const ok = alle.filter(r => !r.miss.length), best = ok[0] || null, base = best ? v(best) : 0, wer = r => r.s.slice().sort().join(), gain = new Map(), paar = new Map(), nah = new Map();
      // je Satz fehlender Karten ein Team, und das neue Bestteam nur einmal: Bei ihm ginge fast jedes Paar
      const dazu = (M, r) => { const w = r.miss.slice().sort().join(); if (!M.has(w) && !(r.neu && [...M.values()].some(x => x.neu))) M.set(w, r); };
      for (const r of alle) {
        if (v(r) - base < MIN_GAIN) break;
        if (r.miss.length === 1 && !gain.has(r.miss[0])) gain.set(r.miss[0], { id: r.miss[0], r, d: v(r) - base });
        if (r.miss.length === 2) dazu(paar, r);
      }
      if (!best) alle.sort((a, b) => a.miss.length - b.miss.length).forEach(r => dazu(nah, r));
      return { best, base, alt: ok.slice(1).filter(r => wer(r) !== wer(best)).slice(0, 2), gains: [...gain.values()], near: [...paar.values()].slice(0, 4),
        close: [...nah.values()].slice(0, 3), top: eigen.reduce((a, r) => !a || v(r) > v(a) ? r : a, null) };
    };
    return Object.fromEntries(SIDES.map(k => [k, seite(k)]));
  }

  // ---------------------------------------------------------------- Banner (kommende SP-Karten)
  function upcoming(D, reg, now) {
    const t = now.getTime(), out = [], seen = new Set();
    const list = (D.rel[reg] || []).filter(b => b[2] === 'SP' && ms(b[1]) > t).sort((a, b) => ms(a[0]) - ms(b[0]));
    const first = {};
    (D.rel[reg] || []).forEach(b => b[4].forEach(id => { const x = ms(b[0]); if (!(first[id] <= x)) first[id] = x; }));
    for (const b of list) for (const id of b[4]) {
      if (seen.has(id)) continue; seen.add(id);
      out.push({ id, s: b[0], e: b[1], live: ms(b[0]) <= t, rr: first[id] < ms(b[0]), name: b[3] || {}, est: false });
    }
    if (reg === 'gl') for (const [id, d] of (D.rel.est || [])) {
      if (seen.has(id) || ms(d) < t - 864e5) continue; seen.add(id);
      out.push({ id, s: d, e: new Date(ms(d) + 14 * 864e5 - 6e4).toISOString().slice(0, 16), live: false, rr: false, name: {}, est: true });
    }
    return out.sort((a, b) => ms(a.s) - ms(b.s)).slice(0, 12);
  }

  // ---------------------------------------------------------------- Kosten / Plan
  // Reihenfolge der Banner, Ziel je Banner (mean/p90/cap). Liefert je Banner Züge, Kosten, Stand danach; ok = alles bezahlbar
  function simulate(cands, pick, money, goal, now) {
    let tix = money.tix, pity = money.pity, spent = 0, ok = true;
    const steps = [];
    for (const c of cands) {
      if (!pick.has(c.id)) continue;
      const pulls = dist(pity)[goal] || dist(pity).p90, useT = Math.min(tix, pulls), cost = (pulls - useT) * PULL;
      const days = Math.max(0, (ms(c.e) - now.getTime()) / 864e5);
      const have = money.dia + Math.floor(days) * money.perDay - spent;   // am letzten Banner-Tag
      tix -= useT; spent += cost; pity = 0;
      const after = have - cost;
      if (after < 0) ok = false;
      steps.push({ id: c.id, pulls, tix: useT, cost, have, after, ok: after >= 0 });
    }
    return { ok, steps, spent, tixLeft: tix };
  }
  function optimize(cands, money, goal, now, value) {
    const n = Math.min(cands.length, 12);
    const pulls = sim => sim.steps.reduce((a, x) => a + x.pulls, 0);
    let best = null;
    for (let m = 0; m < 1 << n; m++) {
      const pick = new Set(); for (let i = 0; i < n; i++) if (m & (1 << i)) pick.add(cands[i].id);
      const sim = simulate(cands, pick, money, goal, now); if (!sim.ok) continue;
      const v = value(pick);
      // mehr Wert gewinnt; bei gleichem Wert (unter 0,1) weniger Züge (Tickets und Diamanten sparen)
      if (!best || v > best.v + 0.1 || (Math.abs(v - best.v) <= 0.1 && pulls(sim) < pulls(best.sim))) best = { v, pick, sim };
    }
    // keine Karte im Plan, die nichts beiträgt (ohne sie gleicher Wert)
    if (best) for (let again = true; again;) {
      again = false;
      for (const id of [...best.pick]) {
        const p2 = new Set(best.pick); p2.delete(id);
        if (value(p2) >= best.v - MIN_GAIN / 2) { const sim = simulate(cands, p2, money, goal, now); if (sim.ok) { best = { v: value(p2), pick: p2, sim }; again = true; break; } }
      }
    }
    return best;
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
    const now = o.now || new Date(), reg = o.reg === 'jp' ? 'jp' : 'gl', O = o.O, has = id => O.has(id);
    const goal = o.goal || 'p90';
    const res = o.res || {};
    const money = { dia: Math.max(0, +res.diamonds || 0), tix: Math.max(0, +res.spTickets || 0), pity: Math.max(0, Math.min(CAP - 1, +res.pity || 0)), perDay: o.perDay != null ? +o.perDay : 586, known: res.diamonds != null };
    const R = { reg, now: now.toISOString(), goal, money, cc: null, peak: null, swap: null, wish: null };

    const cands = upcoming(D, reg, now).filter(c => !has(c.id));
    const SV = strongest(D, reg, has), { cr, pr, J, inCC, inPeak, own, after, heute } = SV;   // Peak: Abwehr und Angriff getrennt, Wert für den Plan = Mittel
    const base = own('cc'), baseV = base ? base.v : 0, pBase = { def: own('def'), atk: own('atk') }, pBaseV = { def: pBase.def ? pBase.def.sc : 0, atk: pBase.atk ? pBase.atk.sc : 0 };

    // zwei Karten entfernt: X + eine weitere fehlende Karte Y ergeben ein noch besseres Team (z. B. Trio-Banner, Rerun)
    function pairOf(id, than) {
      let best = null;
      for (const r of cr) {
        if (!r.s.includes(id) || r.v <= than + MIN_GAIN) continue;
        const miss = [...new Set(r.s.filter(x => x && x !== id && !has(x)))];
        if (miss.length !== 1) continue;
        if (!best || r.v > best.r.v) best = { y: miss[0], r, d: r.v - heute.cc.v };
      }
      if (SV.nn.includes(id)) for (const y of SV.nn) {
        const r = y !== id && !has(y) && SV.neu(new Set([id, y]));
        if (r && r.v > than + MIN_GAIN && !(best && best.r.v >= r.v)) best = { y, r, d: r.v - heute.cc.v };
      }
      return best;
    }
    // was eine einzelne Karte bringt; ccJp/pkJp: gemessen mit Teams aus Japan (ohne Gewinn: die Global-Liste kennt die Karte nicht)
    const gains = id => {
      const x = new Set([id]), a = {}, d = {}; SIDES.forEach(k => { a[k] = after(k, x); d[k] = a[k].v - heute[k].v; });
      const row = k => d[k] > 0 ? a[k].r : null, jp = (ks, known) => ks.some(k => d[k] > 0) ? ks.some(k => d[k] > 0 && a[k].jp) : !!J && !known.has(id);
      return { cc: d.cc, ccRow: row('cc'), ccJp: jp(['cc'], inCC), pDef: d.def, pAtk: d.atk, pDefRow: row('def'), pAtkRow: row('atk'), pkJp: jp(['def', 'atk'], inPeak) };
    };
    const info = cands.map(c => {
      const g = gains(c.id);
      return Object.assign({}, c, g, { ccMeasured: inCC.has(c.id) || !!(J && J.inC.has(c.id)), peakMeasured: inPeak.has(c.id) || !!(J && J.inP.has(c.id)),
        cost: dist(money.pity), pair: pairOf(c.id, heute.cc.v + g.cc) });
    });
    const ccValue = pick => after('cc', pick).v, pkValue = pick => (after('def', pick).v + after('atk', pick).v) / 2;
    const ccPlan = optimize(cands, money, goal, now, ccValue), pkPlan = optimize(cands, money, goal, now, pkValue);
    const both = optimize(cands, money, goal, now, pick => ccValue(pick) + pkValue(pick));
    // short: Es gäbe einen lohnenden Plan, nur das Guthaben reicht nicht (dieselbe Suche noch einmal ohne Grenze)
    const desc = (p, value) => p ? { pick: [...p.pick], v: value(p.pick), d: value(p.pick) - value(new Set()), steps: p.sim.steps, spent: p.sim.spent,
      short: !p.pick.size && optimize(cands, Object.assign({}, money, { dia: 1e12 }), goal, now, value).pick.size > 0 } : null;
    R.cands = info;
    const close = overview(D, reg, O, now, SV).cc.close.map(r => ({ r, miss: r.miss }));
    R.cc = { base, baseV, complete: !!base, close, now: heute.cc, jpBase: heute.cc.jp ? heute.cc.v : null, plan: desc(ccPlan, ccValue), best: ccValue(new Set(cands.map(c => c.id))) };
    R.peak = { base: pBase, baseV: pBaseV, complete: { def: !!pBase.def, atk: !!pBase.atk }, now: { def: heute.def, atk: heute.atk }, plan: desc(pkPlan, pkValue) };
    // Abwehr und Angriff nach dem Plan einzeln: Fehlt eine Seite noch ganz, sagt das Mittel nichts
    if (R.peak.plan) ['def', 'atk'].forEach(k => { R.peak.plan[k] = after(k, pkPlan.pick).v; });
    R.both = both ? { pick: [...both.pick], steps: both.sim.steps, spent: both.sim.spent } : null;

    // ---- Wunschliste: SP-Karten, die er nicht hat und die nicht im Plan-Zeitraum kommen (z. B. Rerun Bokuto ScF)
    const candIds = new Set(cands.map(c => c.id)), wish = [];
    const all = new Set(), raus = erschienen(D, now);
    for (const t of cr.concat(pr.def, pr.atk, J ? J.rows.cc.concat(J.rows.def, J.rows.atk) : [])) t.s.concat(t.e || []).forEach(id => id && all.add(id));
    SV.nn.forEach(id => all.add(id));
    for (const id of all) {
      const c = D.cards[id]; if (!c || c[1] !== 'SP' || has(id) || candIds.has(id)) continue;
      if (reg === 'gl' && !raus(id)) continue;
      const g = gains(id);
      if (g.cc >= MIN_GAIN || g.pDef >= MIN_PEAK || g.pAtk >= MIN_PEAK) wish.push(Object.assign({ id }, g));
    }
    (o.wish || []).forEach(id => { if (!wish.some(w => w.id === +id) && !has(+id)) wish.push(Object.assign({ id: +id }, gains(+id), { asked: true })); });
    R.wish = wish.sort((a, b) => Math.max(b.cc, (b.pDef + b.pAtk) / 2) - Math.max(a.cc, (a.pDef + a.pAtk) / 2)).slice(0, 8);
    // eine volle Garantie (140 Züge ab Pity 0) – wann hat er sie zusammen?
    const fullCost = Math.max(0, (dist(0).cap - money.tix) * PULL);
    R.guarDays = money.perDay > 0 ? Math.max(0, Math.ceil((fullCost - money.dia) / money.perDay)) : null;
    R.pullsNow = Math.floor(money.dia / PULL) + money.tix;

    // ---- Resonance Swap
    // (1) Zukunft nach dem Plan: wer steht nach den geplanten Bannern im besten Team? (CC und Peak)
    const fut = { cc: R.cc.plan ? after('cc', new Set(R.cc.plan.pick)).r : heute.cc.r, pk: {} };
    ['def', 'atk'].forEach(k => { fut.pk[k] = R.peak.plan ? after(k, new Set(R.peak.plan.pick)).r : heute[k].r; });
    R.swap = swapPlan(D, o, reg, heute.cc.r, { def: heute.def.r, atk: heute.atk.r }, has, fut, R);
    // (2)+(4) Peak-Konter-Abdeckung je Gegner-Specialty, gewichtet mit der Gegner-Meta (aus Mitschnitten, sonst Peak-Meta)
    R.cover = coverage(D, o, reg, has, cands, pBase);
    // (5) Kosten gegen Nutzen: Züge (90 % ab jetziger Pity), Diamanten nach Tickets, Δ je 100 Züge
    for (const c of R.cands) {
      const pulls = dist(money.pity)[goal] || dist(money.pity).p90, useT = Math.min(money.tix, pulls);
      c.price = { pulls, tix: useT, dia: (pulls - useT) * PULL, ccPer100: c.cc / pulls * 100, pkPer100: (c.pDef + c.pAtk) / 2 / pulls * 100 };
    }
    return R;
  }

  // Skill-Summen aus den Spielern des CC-Simulators ("Mein Account"). "Meine Karten" legt dort Standardspieler an: Level 80, alle Skills voll,
  // ohne Memory und Potentials. Das ist keine Angabe des Spielers, also gelten seine Kopien als unbekannt
  function rosterSk(ro) {
    const m = new Map();
    for (const k in ro || {}) {
      const q = ro[k], x = q && (q.skill || q.skills); if (!x) continue;
      const t = (+x.S1 || 0) + (+x.S2 || 0) + (+x.S3 || 0) + (+x.S4 || 0), std = t === MAXSK && !q.memory && !q.pot && (+q.lv || 80) === 80;
      if (t && !std) m.set(+(q.id || k), t);
    }
    return m;
  }

  function swapPlan(D, o, reg, base, pBase, has, fut, R) {
    const S = D.swap, sk = o.sk;
    if (!S) return { err: 'nodata' };
    if (!sk || !sk.size) return { err: 'noskills' };
    const pool = {}; ['SSR', 'UR', 'SP'].forEach(r => (S[r] || []).forEach(id => { pool[id] = r; }));
    // wer wird gebraucht? CC: bestes Team (Start, Ende, Libero) + seine CC-Aufstellung. Peak: seine Peak-Aufstellung (mit
    // Starter-Regel), sonst die besten Meta-Teams, die er stellen kann.
    const usedCC = new Set(), usedPk = new Set();
    // Das neue Bestteam hat je Boss eine Aufstellung samt Bank. Gebraucht wird dort, ohne wen es mindestens 1 % verliert. Wen eine andere deiner Karten so
    // gut wie ersetzt, der darf Kopien abgeben. hat = deine Karten, beim Team nach dem Plan mit den neuen
    const N = neuIn(D, reg), ccTeam = (r, hat) => !r.je ? [...r.s, ...r.e, r.li] : [...new Set(Object.values(r.je).flatMap(t => [...t.s, ...t.e, t.li, ...t.bank]))].filter(id => { const x = hat(id) && neuRow(N, y => y !== id && hat(y)); return hat(id) && !(x && r.v - x.v < MIN_GAIN); });
    if (base) ccTeam(base, has).forEach(id => id && usedCC.add(id));
    if (o.ccF) [...o.ccF.court, o.ccF.libero, ...(o.ccF.bench || [])].forEach(id => id && usedCC.add(id));
    // (3) Bank-Wert: wirkt von der Bank -> genutzt, wenn er in seiner CC-Aufstellung auf der Bank sitzt (oder im besten Team steht)
    const benchUse = [];
    if (o.ccF) (o.ccF.bench || []).forEach(id => { if (BENCH[id]) { usedCC.add(id); benchUse.push({ id, why: BENCH[id][0], whyEn: BENCH[id][1] }); } });
    const core = new Set(); ['def', 'atk'].forEach(k => { const t = pBase[k]; if (t) [...t.s, ...(t.e || []), ...(t.bench || []), t.li].forEach(id => id && core.add(id)); });
    const pu = peakUse(D, o.peakF, core);
    if (pu) pu.used.forEach(id => usedPk.add(id));
    else ['def', 'atk'].forEach(k => { const t = pBase[k]; if (t) [...t.s, ...(t.e || []), ...(t.bench || []), t.li].forEach(id => id && usedPk.add(id)); });
    const tot = id => sk.get(id) || 0;
    // Ziel-Wert: gemessener Unterschied seiner Resonanz-Stufen (D.steps). CC in % des Scores, Peak in Punkten Siegquote.
    const ST = D.steps || {}, lvl = t => Math.max(1, rOf(t)), at = (a, t) => a[Math.min(a.length, lvl(t)) - 1];
    const gain = (a, from, to) => a && a.length ? Math.max(0, at(a, to) - at(a, from)) : null, stages = (a, from, to) => a && a.length ? [at(a, from), at(a, to)] : null;
    // Hat die Karte in deinem besten Team eine andere Rolle (Hauptangreifer oder nicht) als bei der Messung, sagt die Zahl dort nichts
    const sameRole = (id, l) => { const own = (D.cc[l] || []).find(x => x[0] === id); return !base || !own || own[1] === 'L' || (own[8] === id) === (base.main === id); };
    // Gemessen ist jede Karte in ihrem eigenen Bestteam. Zuerst zählt die Liste, aus der dein bestes Team kommt; Karten, die Global noch nicht lange hat, stehen nur in der JP-Liste
    const listen = reg === 'jp' ? ['jp'] : R.cc.now.jp ? ['jp', 'gl'] : ['gl', 'jp'], ccMess = ST.cc || {};
    const ccArr = id => { const l = listen.find(k => ccMess[k] && ccMess[k][id]); return l && sameRole(id, l) ? ccMess[l][id] : null; }, pkArr = (id, side) => ST.pk && ST.pk[id] ? ST.pk[id][side[0]] : null;
    // Peak misst Angriff und Abwehr einzeln: Nur die Seite zählt, auf der die Karte spielt (eigene Aufstellung aus dem Spiel, sonst das beste Team dieser Seite)
    const onSide = (id, k) => { const t = pBase[k]; return !!(pu && pu.used.has(id)) || !!t && [...t.s, ...(t.e || []), ...(t.bench || []), t.li].includes(id); };
    const frac = (from, to) => Math.max(0, Math.min(MAXSK, to) - Math.max(MINSK, from)) / (MAXSK - MINSK);
    const owned = [...sk.keys()].filter(id => pool[id] && has(id));
    const sources = owned.filter(id => !usedCC.has(id) && !usedPk.has(id) && tot(id) > MINSK).sort((a, b) => tot(b) - tot(a));
    const futCC = new Set(), futPk = new Set();
    if (fut && fut.cc) ccTeam(fut.cc, id => has(id) || !!R.cc.plan && R.cc.plan.pick.includes(id)).forEach(id => id && futCC.add(id));
    if (fut) ['def', 'atk'].forEach(k => { const t = fut.pk[k]; if (t) [...t.s, ...(t.e || []), ...(t.bench || []), t.li].forEach(id => id && futPk.add(id)); });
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
          x.stale = !!(pl && pl.pick.length && future.size && !future.has(t));
          // (5) Kosten: 1 Swap-Material der Seltenheit (Tabelle: SP 354, UR 355, SSR 356); hat er es? (Rucksack 0x0801)
          const mat = (D.swap.item || {})[pool[t]], have = o.res && o.res.swapItems ? o.res.swapItems[pool[t]] : null;
          x.cost = { item: mat, n: 1, have };
          // (6) Warnung: was wird schwächer
          const w = [];
          const rs0 = rOf(tot(s)), rs1 = rOf(tot(t)), rt0 = rOf(tot(t)), rt1 = rOf(tot(s));
          if (rs1 < rs0) w.push({ k: 'srcR', id: s, from: rs0, to: rs1 });
          if (rt1 > rt0) w.push({ k: 'dstR', id: t, from: rt0, to: rt1 });
          if (usedPk.has(s) || usedCC.has(s)) w.push({ k: 'srcUsed', id: s });
          if (future.has(s) || futCC.has(s) || futPk.has(s)) w.push({ k: 'srcFuture', id: s });
          const trick = pu && pu.free.find(q => q.id === s); if (trick) w.push({ k: 'srcTrick', id: s, also: trick.also });
          w.push({ k: 'keep' });   // Bonds und Memories hängen nicht an der Resonanz: bleiben
          x.warn = w;
          if (x.measured && x.d < 0.1) continue;   // gemessen ohne Nutzen: nicht vorschlagen
          out.push(x);
        }
      }
      // je Ziel nur die beste Quelle; gemessen vor ungemessen, Ziele, die nach dem Plan noch spielen, zuerst
      const best = new Map();
      out.sort((a, b) => (a.stale - b.stale) || (b.d == null ? -1 : b.d) - (a.d == null ? -1 : a.d) || b.f - a.f).forEach(p => { if (!best.has(p.to)) best.set(p.to, p); });
      return [...best.values()].slice(0, 4);
    };
    return { cc: pairs('cc'), pk: pairs('pk'), wait: { cc: planNew('cc'), pk: planNew('pk') }, benchUse, sources: sources.slice(0, 8).map(id => ({ id, sk: tot(id), rar: pool[id] })), peakUse: pu, last: S.last && S.last[reg], pools: { SSR: (S.SSR || []).length, UR: (S.UR || []).length, SP: (S.SP || []).length } };
  }

  // (2)+(4) Peak: gegen jede Gegner-Specialty die passende Konter-Specialty – kann er sie stellen? Wie oft trifft er den Gegner?
  // Stellen = mindestens 4 (Receive 5) Starter mit dem Tag aus seinen Peak-Karten (Peak-Aufstellung + Bank, sonst SP/UR/SSR, die er hat).
  // Gegner-Anteile: o.oppMeta {p,q,b,r: Anzahl} aus den Lobby-/Match-Mitschnitten des Clients, sonst die Abwehr-Teams der Peak-Meta.
  function coverage(D, o, reg, has, cands, pBase) {
    const f = o.peakF, pool = new Set();
    if (f) [...f.court, f.libero, ...(f.bench || [])].forEach(id => id && has(id) && pool.add(id));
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
      [...(D.peak.def || []), ...(D.peak.atk || [])].filter(t => t.g === want).forEach(t => { const k = specOf(t); if (k) meta[k]++; });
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
  // dann abgedeckte und seltene Gegner und die Bank, zuletzt Wunschliste, Konter und Resonanztausch. Guthaben, heutiges Team und Plan bleiben immer
  function text(D, R, lang, max = 1900) {
    for (let knapp = 0; ; knapp++) { const s = schreib(D, R, lang, knapp); if (s.length <= max || knapp >= 5) return s; }
  }
  function schreib(D, R, lang, knapp) {
    const viele = [4, 3, 2, 1, 1, 1][knapp];
    const de = lang === 'de', t = (a, b) => de ? a : b, nm = id => (D.cards[id] || [String(id)])[0];
    const n1 = v => (Math.round(v * 10) / 10).toFixed(1).replace('.', de ? ',' : '.'), pc = v => n1(v) + t(' %', '%');
    const nf = v => Math.round(v).toLocaleString(de ? 'de-DE' : 'en-US'), num = (n, one, many) => nf(n) + ' ' + (n === 1 ? one : many);
    const and = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + t(' und ', ' and ') + a[a.length - 1];
    const dt = s => new Date(ms(s)).toLocaleDateString(de ? 'de-DE' : 'en-GB', { day: 'numeric', month: 'short' });
    const spec = k => de && k === 'r' ? 'Annahme' : OPPN[k];
    const L = [], c = R.cc, p = R.peak, m = R.money;
    const ccNow = c.now.v, pkNow = s => p.now[s].v;
    const JPT = t('gemessen mit Teams aus Japan', 'measured with teams from Japan'), jp = x => x ? ` (${JPT})` : '';
    const when = x => x.live ? t('Banner läuft bis ', 'banner until ') + dt(x.e) : t('Banner ab ', 'banner from ') + (x.est ? '≈' : '') + dt(x.s);
    const pay = (tix, dia) => and([tix ? num(tix, t('SP-Ticket', 'SP ticket'), t('SP-Tickets', 'SP tickets')) : '', dia ? num(dia, t('Diamant', 'diamond'), t('Diamanten', 'diamonds')) : ''].filter(Boolean));
    L.push(t(`Dein Guthaben: ${nf(m.dia)} Diamanten und ${num(m.tix, 'SP-Ticket', 'SP-Tickets')}. Das reicht jetzt für ${num(R.pullsNow, 'Zug', 'Züge')}. Deine Pity steht bei ${m.pity} von ${CAP}. Pro Tag kommen etwa ${nf(m.perDay)} Diamanten dazu.`,
      `Your savings: ${nf(m.dia)} diamonds and ${num(m.tix, 'SP ticket', 'SP tickets')}. That is enough for ${num(R.pullsNow, 'pull', 'pulls')} now. Your pity is at ${m.pity} of ${CAP}. About ${nf(m.perDay)} diamonds a day come in.`));
    const around = r => t(`das Team rund um ${nm(r.id)}`, `the team around ${nm(r.id)}`);
    // was von einem neuen Bestteam noch fehlt (in der Zahl schon abgezogen)
    const ohne = r => { const f = (r && r.fehlt || []).map(nm); return !f.length ? '' : t('noch ohne ', 'still without ') + (f.length > 3 ? f.slice(0, 2).join(', ') + t(` und ${f.length - 2} weitere`, ` and ${f.length - 2} more`) : and(f)); };
    // was eine Karte ändert, als ganzer Satz mit vorher und nachher; '' = nichts
    const ccTxt = x => {
      if (!(x.cc >= MIN_GAIN)) return '';
      const how = [x.ccRow && x.ccRow.id !== x.id ? around(x.ccRow) : '', ohne(x.ccRow), x.ccJp ? JPT : ''].filter(Boolean), add = how.length ? ` (${how.join(', ')})` : '';
      return ccNow > 0 ? t(`In CC kommt dein bestes Team damit auf ${pc(ccNow + x.cc)} statt ${pc(ccNow)}${add}.`, `In CC your best team then reaches ${pc(ccNow + x.cc)} instead of ${pc(ccNow)}${add}.`)
        : t(`Damit ist dein erstes CC-Team vollständig. Es kommt auf ${pc(x.ccRow ? x.ccRow.v : x.cc)}${add}.`, `That completes your first CC team. It reaches ${pc(x.ccRow ? x.ccRow.v : x.cc)}${add}.`);
    };
    const pkTxt = x => {
      const a = [], d = x.pDef >= 0.05, k = x.pAtk >= 0.05, d0 = pkNow('def'), k0 = pkNow('atk');
      if (d) a.push(d0 > 0 ? t(`hält deine Abwehr ${pc(d0 + x.pDef)} statt ${pc(d0)}`, `your defense then holds ${pc(d0 + x.pDef)} instead of ${pc(d0)}`)
        : t(`ist damit dein erstes Abwehrteam vollständig, es hält ${pc(x.pDef)}`, `that completes your first defense team, which holds ${pc(x.pDef)}`));
      if (k) a.push(k0 > 0 ? t(`${d ? 'dein Angriff gewinnt' : 'gewinnt dein Angriff'} ${pc(k0 + x.pAtk)} statt ${pc(k0)}`, `your attack ${d ? '' : 'then '}wins ${pc(k0 + x.pAtk)} instead of ${pc(k0)}`)
        : t(`${d ? 'dein erstes Angriffsteam ist vollständig' : 'ist damit dein erstes Angriffsteam vollständig'}, es gewinnt ${pc(x.pAtk)}`, `${d ? 'your first attack team is complete, which' : 'that completes your first attack team, which'} wins ${pc(x.pAtk)}`));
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
      const steps = pl.steps.map(s => {
        const x = R.cands.find(y => y.id === s.id), w = x ? when(x) + ', ' : '', z = num(s.pulls, t('Zug', 'pull'), t('Züge', 'pulls'));
        return `${nm(s.id)} (${w}${z}${s.tix >= s.pulls ? (s.pulls === 1 ? t(' mit einem SP-Ticket', ' with an SP ticket') : t(', alle mit SP-Tickets', ', all with SP tickets')) : s.tix ? t(`, davon ${s.tix} mit SP-Ticket`, `, ${s.tix} of them with ${s.tix === 1 ? 'an SP ticket' : 'SP tickets'}`) : ''})`;
      });
      const v0 = pl.v - pl.d, d0 = pkNow('def'), k0 = pkNow('atk');
      const res = cc ? (v0 > 0 ? t(`Dein bestes CC-Team kommt dann auf ${pc(pl.v)} vom heute stärksten Team, jetzt sind es ${pc(v0)}.`, `Your best CC team then reaches ${pc(pl.v)} of today's strongest team. Right now it is ${pc(v0)}.`)
        : t(`Dann ist dein erstes CC-Team vollständig. Es kommt auf ${pc(pl.v)} vom heute stärksten Team.`, `Then your first CC team is complete. It reaches ${pc(pl.v)} of today's strongest team.`))
        : [pl.def - d0 < 0.05 ? '' : d0 > 0 ? t(`Deine Abwehr hält dann ${pc(pl.def)} der Matches, heute sind es ${pc(d0)}.`, `Your defense then holds ${pc(pl.def)} of the matches. Today it is ${pc(d0)}.`)
          : t(`Dann ist dein erstes Abwehrteam vollständig. Es hält ${pc(pl.def)} der Matches.`, `Then your first defense team is complete. It holds ${pc(pl.def)} of the matches.`),
        pl.atk - k0 < 0.05 ? '' : k0 > 0 ? t(`Dein Angriff gewinnt dann ${pc(pl.atk)} der Matches, heute sind es ${pc(k0)}.`, `Your attack then wins ${pc(pl.atk)} of the matches. Today it is ${pc(k0)}.`)
          : t(`Dann ist dein erstes Angriffsteam vollständig. Es gewinnt ${pc(pl.atk)} der Matches.`, `Then your first attack team is complete. It wins ${pc(pl.atk)} of the matches.`)].filter(Boolean).join(' ');
      return t('Zieh ', 'Pull for ') + steps.join(t(', dann ', ', then for ')) + '. ' + res;
    };
    L.push('');
    L.push('CC: ' + (ccNow > 0 ? t('Dein bestes Team schafft jetzt ', 'Your best team now makes ') + pc(ccNow) + t(' der Punkte vom heute stärksten Team', " of the points of today's strongest team") + ` (${[around(c.now.r), ohne(c.now.r), c.now.jp ? JPT : ''].filter(Boolean).join(', ')}).`
      : t('Mit deinen Karten ist noch keins der gemessenen Teams vollständig.', 'Your cards do not complete any of the measured teams yet.') + (c.close.length ? t(' Am nächsten dran: ', ' You are closest to: ') + c.close.slice(0, knapp ? 1 : 2).map(x => t(`das Team rund um ${nm(x.r.id)}`, `the team around ${nm(x.r.id)}`) + ` (${pc(x.r.v)}, ${x.miss.length === 1 ? t('dir fehlt', 'you are missing') : t('dir fehlen', 'you are missing')} ${and(x.miss.map(nm))}${ohne(x.r) && ', ' + ohne(x.r)}${x.r.jp ? ', ' + JPT : ''})`).join('; ') + '.' : '')));
    R.cands.filter(x => x.cc >= MIN_GAIN).sort((a, b) => b.cc - a.cc).slice(0, viele).forEach(x => L.push('  • ' + line(x, ccTxt, pkTxt)));
    L.push('  Plan: ' + planTxt(c.plan, 'cc'));
    L.push('');
    const dN = pkNow('def'), kN = pkNow('atk'), hold = pc(dN) + t(' der Matches', ' of the matches') + jp(p.now.def.jp), win = pc(kN) + (dN > 0 ? '' : t(' der Matches', ' of the matches')) + jp(p.now.atk.jp);
    L.push('Peak: ' + (dN > 0 && kN > 0 ? t(`Deine beste Abwehr hält heute ${hold}, dein bester Angriff gewinnt ${win}.`, `Your best defense now holds ${hold}, and your best attack wins ${win}.`)
      : dN > 0 ? t(`Deine beste Abwehr hält heute ${hold}. Für den Angriff ist noch keins der gemessenen Teams vollständig.`, `Your best defense now holds ${hold}. For the attack, none of the measured teams is complete yet.`)
        : kN > 0 ? t(`Dein bester Angriff gewinnt heute ${win}. Für die Abwehr ist noch keins der gemessenen Teams vollständig.`, `Your best attack now wins ${win}. For the defense, none of the measured teams is complete yet.`)
          : t('Mit deinen Karten ist noch keins der gemessenen Peak-Teams vollständig.', 'Your cards do not complete any of the measured Peak teams yet.')));
    R.cands.filter(x => x.pDef >= MIN_PEAK || x.pAtk >= MIN_PEAK).sort((a, b) => (b.pDef + b.pAtk) - (a.pDef + a.pAtk)).slice(0, viele).forEach(x => L.push('  • ' + line(x, pkTxt, ccTxt)));
    L.push('  Plan: ' + planTxt(p.plan, 'pk'));
    if (R.wish.length && knapp < 4) {
      L.push('');
      L.push(t('Lohnt sich, falls der Banner wiederkommt:', 'Worth pulling if the banner comes back:'));
      R.wish.slice(0, viele).forEach(w => L.push(`  • ${nm(w.id)}: ${[ccTxt(w), pkTxt(w)].filter(Boolean).join(' ') || t('Bringt deinen Teams nichts.', 'It does not help your teams.')}`));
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
      L.push(t('Resonanztausch: Beim nächsten Event kannst du die Skill-Level von zwei Karten tauschen. Das lohnt sich für dich:', 'Resonance Swap: In the next event you can swap the skill levels of two cards. This is worth it for you:'));
      const sw = (x, mode) => t(`Tausche ${nm(x.from)} (zusammen ${x.fromSk} Skill-Level) mit ${nm(x.to)} (${x.toSk}).`, `Swap ${nm(x.from)} (${x.fromSk} skill levels in total) with ${nm(x.to)} (${x.toSk}).`)
        + (x.d == null ? t(' Wie viel das bringt, ist noch nicht gemessen.', ' How much that helps has not been measured yet.') : mode === 'cc' ? t(` Das eigene Bestteam von ${nm(x.to)} macht damit ${pc(x.at[1])} statt ${pc(x.at[0])} seiner vollen Punkte.`, ` The best team around ${nm(x.to)} then makes ${pc(x.at[1])} instead of ${pc(x.at[0])} of its full points.`) : t(` Damit gewinnst du etwa ${x.d < 1 ? n1(x.d) : nf(x.d)} von 100 Matches mehr.`, ` You then win about ${x.d < 1 ? n1(x.d) : nf(x.d)} more matches out of 100.`))
        + (x.stale ? t(` Entscheide das erst nach deinem Banner-Plan, denn danach spielt ${nm(x.to)} nicht mehr in deinem besten Team.`, ` Decide this after your banner plan, because ${nm(x.to)} no longer plays in your best team then.`) : '')
        + t(` Das kostet 1 Tausch-Item für ${x.rar}-Karten`, ` It costs 1 swap item for ${x.rar} cards`) + (x.cost.have != null ? t(`, du hast ${x.cost.have || 'keins'}`, `, you have ${x.cost.have || 'none'}`) : '') + '.'
        + x.warn.filter(w => w.k === 'srcR').map(w => t(` Achtung: ${nm(w.id)} fällt dadurch von R${w.from} auf R${w.to}.`, ` Careful: ${nm(w.id)} drops from R${w.from} to R${w.to}.`)).join('');
      if (S.wait && S.wait.cc.length) L.push('  ' + t(`Warte noch mit dem Tausch: ${and(S.wait.cc.map(nm))} aus deinem CC-Plan ${S.wait.cc.length === 1 ? 'startet mit R1 und braucht' : 'starten mit R1 und brauchen'} die Skill-Level dringender.`, `Wait with the swap: ${and(S.wait.cc.map(nm))} from your CC plan ${S.wait.cc.length === 1 ? 'starts at R1 and needs' : 'start at R1 and need'} the skill levels more.`));
      if (S.cc[0]) L.push('  CC: ' + sw(S.cc[0], 'cc'));
      if (S.pk[0]) L.push('  Peak: ' + sw(S.pk[0], 'pk'));
      if (S.benchUse && S.benchUse.length && knapp < 2) L.push('  ' + t('Diese Karten helfen deinem CC-Team schon von der Bank aus und bleiben deshalb, wie sie sind: ', 'These cards already help your CC team from the bench, so they stay as they are: ') + S.benchUse.map(b => nm(b.id) + ' (' + (de ? b.why : b.whyEn) + ')').join(', ') + '.');
    }
    return L.join('\n');
  }

  const api = { plan, overview, gegen, text, dist, chance, fromAccount, rosterSk, peakUse, upcoming, PULL, CAP, MIN_GAIN, MIN_PEAK };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.HFHSave = api;
})(typeof self !== 'undefined' ? self : this);
