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
//     viel Resonanz, die er in keinem Modus braucht; Ziel = Spieler seines besten Teams mit wenig Resonanz. Wert = gemessener
//     Teamverlust des Ziels bei R1 (tools/me/reso.cjs / preso.cjs) × Anteil der fehlenden Stufen, die der Tausch bringt.
(function (root) {
  'use strict';
  const PULL = 150, CAP = 140, MAXSK = 14, MINSK = 4, MIN_GAIN = 1, MIN_PEAK = 1;
  const OPPN = { r: 'Receive', p: 'Power', q: 'Quick', b: 'Block' };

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
  function ccRows(D, reg) {
    return (D.cc[reg] || []).filter(x => x[1] !== 'L').map(x => ({ id: x[0], t: x[1], v: x[2], s: x[5], e: x[6], li: x[7], main: x[8], per: x[9] || {} }));
  }
  function peakRows(D, reg, side) {
    const want = reg === 'gl' ? 1 : 0;
    return (D.peak[side] || []).filter(t => t.g === want).map(t => Object.assign({}, t, { sig: t.s.map(x => x || 0).join(',') + '|' + (t.li || 0) }));
  }
  // bestes Team, dessen 6 Startspieler alle da sind (Libero/Wechsel ändern den Score kaum bzw. sind extra vermerkt)
  function bestOf(rows, has, val) {
    let best = null;
    for (const r of rows) { if (r.s.some(id => id && !has(id))) continue; if (!best || val(r) > val(best)) best = r; }
    return best;
  }
  const ccVal = r => r.v, pkVal = r => r.sc;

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
    // ---- CC
    const cr = ccRows(D, reg);
    const ccBest = extra => bestOf(cr, id => has(id) || (extra && extra.has(id)), ccVal);
    const base = ccBest(null), baseV = base ? base.v : 0;
    const ccGain = id => { const b = ccBest(new Set([id])); return b && b.v > baseV ? { d: b.v - baseV, r: b } : { d: 0, r: b }; };
    // ---- Peak (Abwehr und Angriff getrennt, Wert für den Plan = Mittel)
    const pr = { def: peakRows(D, reg, 'def'), atk: peakRows(D, reg, 'atk') };
    const pkBest = (side, extra) => bestOf(pr[side], id => has(id) || (extra && extra.has(id)), pkVal);
    const pBase = { def: pkBest('def'), atk: pkBest('atk') };
    const pv = (side, extra) => { const b = pkBest(side, extra); return b ? b.sc : 0; };
    const pBaseV = { def: pv('def'), atk: pv('atk') };
    const inPeak = new Set(); pr.def.concat(pr.atk).forEach(t => t.s.concat(t.e || [], t.bench || [], [t.li]).forEach(id => id && inPeak.add(id)));
    const inCC = new Set(); cr.forEach(r => r.s.forEach(id => id && inCC.add(id)));

    // zwei Karten entfernt: X + eine weitere fehlende Karte Y ergeben ein noch besseres Team (z. B. Trio-Banner, Rerun)
    function pairOf(id, than) {
      let best = null;
      for (const r of cr) {
        if (!r.s.includes(id) || r.v <= than + MIN_GAIN) continue;
        const miss = [...new Set(r.s.filter(x => x && x !== id && !has(x)))];
        if (miss.length !== 1) continue;
        if (!best || r.v > best.r.v) best = { y: miss[0], r, d: r.v - baseV };
      }
      return best;
    }
    // Karten, die es in Global noch nicht gibt (oder die die Global-Tierliste noch nicht kennt), stehen nur in den JP-Listen.
    // Dann zählt der Zuwachs in den JP-Listen (dein bestes JP-Bestteam mit vs. ohne die Karte, gleiche Skala: % des stärksten Teams).
    const J = reg === 'gl' ? (() => {
      const cj = ccRows(D, 'jp'), pj = { def: peakRows(D, 'jp', 'def'), atk: peakRows(D, 'jp', 'atk') };
      const cb = x => bestOf(cj, id => has(id) || (x && x.has(id)), ccVal), pb = (side, x) => bestOf(pj[side], id => has(id) || (x && x.has(id)), pkVal);
      const c0 = cb(null), p0 = { def: pb('def'), atk: pb('atk') };
      const inC = new Set(), inP = new Set();
      cj.forEach(r => r.s.forEach(id => id && inC.add(id))); pj.def.concat(pj.atk).forEach(t => t.s.concat(t.e || [], t.bench || [], [t.li]).forEach(id => id && inP.add(id)));
      return { cb, pb, c0: c0 ? c0.v : 0, p0: { def: p0.def ? p0.def.sc : 0, atk: p0.atk ? p0.atk.sc : 0 }, inC, inP };
    })() : null;
    const ccD = pick => { const b = ccBest(pick), d = (b ? b.v : 0) - baseV; if (!J || [...pick].every(id => inCC.has(id))) return d; const bj = J.cb(pick); return Math.max(d, (bj ? bj.v : 0) - J.c0); };
    const pkD = (side, pick) => { const d = pv(side, pick) - pBaseV[side]; if (!J || [...pick].every(id => inPeak.has(id))) return d; const bj = J.pb(side, pick); return Math.max(d, (bj ? bj.sc : 0) - J.p0[side]); };
    const info = cands.map(c => {
      const x = new Set([c.id]), ccJp = J && !inCC.has(c.id), pkJp = J && !inPeak.has(c.id);
      const g = ccJp ? (() => { const b = J.cb(x); return { d: Math.max(0, (b ? b.v : 0) - J.c0), r: b }; })() : ccGain(c.id);
      const pd = pkD('def', x), pa = pkD('atk', x);
      return Object.assign({}, c, { cc: g.d, ccRow: g.r && g.d > 0 ? g.r : null, ccJp, pkJp, pDef: pd, pAtk: pa,
        pDefRow: pd > 0 ? (pkJp ? J.pb('def', x) : pkBest('def', x)) : null, pAtkRow: pa > 0 ? (pkJp ? J.pb('atk', x) : pkBest('atk', x)) : null,
        ccMeasured: inCC.has(c.id) || !!(J && J.inC.has(c.id)), peakMeasured: inPeak.has(c.id) || !!(J && J.inP.has(c.id)), cost: dist(money.pity), pair: ccJp ? null : pairOf(c.id, g.r && g.d > 0 ? g.r.v : baseV) });
    });
    const ccValue = pick => baseV + ccD(pick);
    const pkValue = pick => (pBaseV.def + pkD('def', pick) + pBaseV.atk + pkD('atk', pick)) / 2;
    const ccPlan = optimize(cands, money, goal, now, ccValue), pkPlan = optimize(cands, money, goal, now, pkValue);
    const both = optimize(cands, money, goal, now, pick => ccValue(pick) - baseV + pkValue(pick) - (pBaseV.def + pBaseV.atk) / 2);
    const desc = (p, val, b0) => p ? { pick: [...p.pick], v: val(p.pick), d: val(p.pick) - b0, steps: p.sim.steps, spent: p.sim.spent } : null;
    R.cands = info;
    const close = base ? [] : cr.map(r => ({ r, miss: [...new Set(r.s.filter(id => id && !has(id)))] })).sort((a, b) => a.miss.length - b.miss.length || b.r.v - a.r.v).slice(0, 3);
    R.cc = { base, baseV, complete: !!base, close, plan: desc(ccPlan, ccValue, baseV), best: ccValue(new Set(cands.map(c => c.id))) };
    R.peak = { base: pBase, baseV: pBaseV, complete: { def: !!pBase.def, atk: !!pBase.atk }, plan: desc(pkPlan, pkValue, (pBaseV.def + pBaseV.atk) / 2) };
    R.both = both ? { pick: [...both.pick], steps: both.sim.steps, spent: both.sim.spent } : null;

    // ---- Wunschliste: SP-Karten, die er nicht hat und die nicht im Plan-Zeitraum kommen (z. B. Rerun Bokuto ScF)
    const candIds = new Set(cands.map(c => c.id)), wish = [];
    const all = new Set(); cr.forEach(r => r.s.concat(r.e).forEach(id => id && all.add(id))); pr.def.concat(pr.atk).forEach(t => t.s.concat(t.e || []).forEach(id => id && all.add(id)));
    for (const id of all) {
      const c = D.cards[id]; if (!c || c[1] !== 'SP' || has(id) || candIds.has(id)) continue;
      if (reg === 'gl' && !(D.rel.chars || []).some(x => x[0] === id && x[3])) continue;   // noch nicht in Global erschienen
      const x = new Set([id]), g = { d: ccD(x), r: ccGain(id).r }, pd = pkD('def', x), pa = pkD('atk', x);
      if (g.d >= MIN_GAIN || pd >= MIN_PEAK || pa >= MIN_PEAK) wish.push({ id, cc: g.d, ccRow: g.d > 0 ? g.r : null, pDef: pd, pAtk: pa });
    }
    (o.wish || []).forEach(id => { if (!wish.some(w => w.id === +id) && !has(+id)) { const g = ccGain(+id), x = new Set([+id]); wish.push({ id: +id, cc: g.d, ccRow: g.d > 0 ? g.r : null, pDef: pv('def', x) - pBaseV.def, pAtk: pv('atk', x) - pBaseV.atk, asked: true }); } });
    R.wish = wish.sort((a, b) => Math.max(b.cc, (b.pDef + b.pAtk) / 2) - Math.max(a.cc, (a.pDef + a.pAtk) / 2)).slice(0, 8);
    // eine volle Garantie (140 Züge ab Pity 0) – wann hat er sie zusammen?
    const fullCost = Math.max(0, (dist(0).cap - money.tix) * PULL);
    R.guarDays = money.perDay > 0 ? Math.max(0, Math.ceil((fullCost - money.dia) / money.perDay)) : null;
    R.pullsNow = Math.floor(money.dia / PULL) + money.tix;

    // ---- Resonance Swap
    R.swap = swapPlan(D, o, reg, base, pBase, has);
    return R;
  }

  function swapPlan(D, o, reg, base, pBase, has) {
    const S = D.swap, sk = o.sk;
    if (!S) return { err: 'nodata' };
    if (!sk || !sk.size) return { err: 'noskills' };
    const pool = {}; ['SSR', 'UR', 'SP'].forEach(r => (S[r] || []).forEach(id => { pool[id] = r; }));
    // wer wird gebraucht? CC: bestes Team (Start, Ende, Libero) + seine CC-Aufstellung. Peak: seine Peak-Aufstellung (mit
    // Starter-Regel), sonst die besten Meta-Teams, die er stellen kann.
    const usedCC = new Set(), usedPk = new Set();
    if (base) [...base.s, ...base.e, base.li].forEach(id => id && usedCC.add(id));
    if (o.ccF) [...o.ccF.court, o.ccF.libero, ...(o.ccF.bench || [])].forEach(id => id && usedCC.add(id));
    const core = new Set(); ['def', 'atk'].forEach(k => { const t = pBase[k]; if (t) [...t.s, ...(t.e || []), ...(t.bench || []), t.li].forEach(id => id && core.add(id)); });
    const pu = peakUse(D, o.peakF, core);
    if (pu) pu.used.forEach(id => usedPk.add(id));
    else ['def', 'atk'].forEach(k => { const t = pBase[k]; if (t) [...t.s, ...(t.e || []), ...(t.bench || []), t.li].forEach(id => id && usedPk.add(id)); });
    const tot = id => sk.get(id) || 0;
    // Ziel-Wert: gemessener Verlust bei R1, linear auf die Stufen verteilt
    const RS = D.reso || {};
    const ccLoss = id => { const m = RS.cc && RS.cc[reg] && base && RS.cc[reg][base.id]; return m && m.m && m.m[id] != null ? Math.max(0, m.m[id]) : null; };
    const pkLoss = (id, side) => { const t = pBase[side]; if (!t || !RS.peak) return null; const sig = t.s.map(x => x || 0).join(',') + '|' + (t.li || 0); const m = RS.peak[side] && RS.peak[side][reg] && RS.peak[side][reg][sig]; return m && m.m && m.m[id] != null ? Math.max(0, m.m[id]) : null; };
    const frac = (from, to) => Math.max(0, Math.min(MAXSK, to) - Math.max(MINSK, from)) / (MAXSK - MINSK);
    const owned = [...sk.keys()].filter(id => pool[id] && has(id));
    const sources = owned.filter(id => !usedCC.has(id) && !usedPk.has(id) && tot(id) > MINSK).sort((a, b) => tot(b) - tot(a));
    const pairs = mode => {
      const used = mode === 'cc' ? usedCC : usedPk, out = [];
      for (const t of owned) {
        if (!used.has(t) || tot(t) >= MAXSK) continue;
        const ld = mode === 'pk' ? pkLoss(t, 'def') : null, la = mode === 'pk' ? pkLoss(t, 'atk') : null;
        const lossFull = mode === 'cc' ? ccLoss(t) : (ld == null && la == null ? null : Math.max(ld || 0, la || 0));
        for (const s of sources) {
          if (s === t || pool[s] !== pool[t] || tot(s) <= tot(t)) continue;
          const f = frac(tot(t), tot(s));
          out.push({ to: t, from: s, rar: pool[t], toSk: tot(t), fromSk: tot(s), d: lossFull != null ? lossFull * f : null, f, measured: lossFull != null,
            side: mode === 'pk' ? ((pkLoss(t, 'def') || 0) >= (pkLoss(t, 'atk') || 0) ? 'def' : 'atk') : null });
        }
      }
      // je Ziel nur die beste Quelle, gemessen vor ungemessen
      const best = new Map();
      out.sort((a, b) => (b.d == null ? -1 : b.d) - (a.d == null ? -1 : a.d) || b.f - a.f).forEach(p => { if (!best.has(p.to)) best.set(p.to, p); });
      return [...best.values()].slice(0, 4);
    };
    return { cc: pairs('cc'), pk: pairs('pk'), sources: sources.slice(0, 8).map(id => ({ id, sk: tot(id), rar: pool[id] })), peakUse: pu, last: S.last && S.last[reg], pools: { SSR: (S.SSR || []).length, UR: (S.UR || []).length, SP: (S.SP || []).length } };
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
  function text(D, R, lang) {
    const de = lang === 'de', nm = id => (D.cards[id] || [String(id)])[0];
    const n1 = v => (Math.round(v * 10) / 10).toFixed(1).replace('.', de ? ',' : '.');
    const pc = v => (v >= 0 ? '+' : '') + n1(v) + (de ? ' %' : '%');
    const pp = v => (v >= 0 ? '+' : '') + n1(v) + (de ? ' Pp.' : ' pts');
    const dt = s => new Date(ms(s)).toLocaleDateString(de ? 'de-DE' : 'en-GB', { day: 'numeric', month: 'short' });
    const L = [];
    const c = R.cc, p = R.peak, m = R.money;
    L.push(de ? `Geld: ${m.dia.toLocaleString('de-DE')} Diamanten, ${m.tix} SP-Tickets, Pity ${m.pity}/140 = ${R.pullsNow} Züge jetzt, +${m.perDay}/Tag.`
      : `Money: ${m.dia.toLocaleString('en-US')} diamonds, ${m.tix} SP tickets, pity ${m.pity}/140 = ${R.pullsNow} pulls now, +${m.perDay}/day.`);
    const line = (x, mode) => {
      const v = mode === 'cc' ? (x.cc >= MIN_GAIN ? (R.cc.complete || x.ccJp ? pc(x.cc) : (de ? 'macht ein Team komplett: ' : 'completes a team: ') + n1(x.ccRow ? x.ccRow.v : x.cc) + (de ? ' %' : '%')) : '±0') + (x.ccJp ? (de ? ' [JP-Liste]' : ' [JP list]') : '') : `${de ? 'Abwehr' : 'defense'} ${pp(x.pDef)}, ${de ? 'Angriff' : 'attack'} ${pp(x.pAtk)}`;
      const why = mode === 'cc' && x.ccRow ? (de ? ` (Bestteam von ${nm(x.ccRow.id)})` : ` (${nm(x.ccRow.id)}'s best team)`) : '';
      return `${nm(x.id)} ${x.live ? (de ? 'läuft bis ' : 'live until ') + dt(x.e) : (x.est ? '≈' : '') + dt(x.s)}: ${v}${why}`;
    };
    const planTxt = (pl, mode) => {
      if (!pl) return de ? 'kein bezahlbarer Plan' : 'no affordable plan';
      if (!pl.pick.length) return de ? 'nichts ziehen, sparen (keine kommende Karte bringt dir genug)' : 'pull nothing, save (no upcoming card helps you enough)';
      return pl.steps.map(s => `${nm(s.id)} (${s.pulls} ${de ? 'Züge' : 'pulls'}${s.tix ? ', ' + s.tix + ' Tickets' : ''})`).join(' → ') + (de ? `, danach ${mode === 'cc' ? pc(pl.d) : pp(pl.d)}` : `, then ${mode === 'cc' ? pc(pl.d) : pp(pl.d)}`);
    };
    L.push('');
    L.push('CC: ' + (c.base ? (de ? `heute ${n1(c.baseV)} % (Bestteam von ${nm(c.base.id)}).` : `now ${n1(c.baseV)}% (${nm(c.base.id)}'s best team).`)
      : (de ? 'noch kein gemessenes Bestteam komplett. Am nächsten: ' : 'no measured best team complete yet. Closest: ') + c.close.map(x => `${nm(x.r.id)} ${n1(x.r.v)} % (${de ? 'fehlt' : 'missing'} ${x.miss.map(nm).join(', ')})`).join('; ')));
    R.cands.filter(x => x.cc >= MIN_GAIN).sort((a, b) => b.cc - a.cc).slice(0, 4).forEach(x => L.push('  • ' + line(x, 'cc')));
    L.push('  ' + (de ? 'Plan: ' : 'Plan: ') + planTxt(c.plan, 'cc'));
    L.push('');
    L.push('Peak: ' + (de ? `heute Abwehr ${n1(p.baseV.def)} %, Angriff ${n1(p.baseV.atk)} %.` : `now defense ${n1(p.baseV.def)}%, attack ${n1(p.baseV.atk)}%.`));
    R.cands.filter(x => x.pDef >= MIN_PEAK || x.pAtk >= MIN_PEAK).sort((a, b) => (b.pDef + b.pAtk) - (a.pDef + a.pAtk)).slice(0, 4).forEach(x => L.push('  • ' + line(x, 'pk')));
    L.push('  Plan: ' + planTxt(p.plan, 'pk'));
    if (R.wish.length) {
      L.push('');
      L.push(de ? 'Falls sie wiederkommen (Rerun):' : 'If they come back (rerun):');
      R.wish.slice(0, 4).forEach(w => L.push(`  • ${nm(w.id)}: CC ${w.cc >= MIN_GAIN ? (R.cc.complete ? pc(w.cc) : '→ ' + n1(w.ccRow ? w.ccRow.v : w.cc) + (de ? ' %' : '%')) : '±0'}, Peak ${de ? 'Abwehr' : 'def'} ${pp(w.pDef)} / ${de ? 'Angriff' : 'atk'} ${pp(w.pAtk)}`));
    }
    const S = R.swap;
    if (S && !S.err && (S.cc.length || S.pk.length)) {
      L.push('');
      L.push(de ? 'Resonance Swap (nächstes Event):' : 'Resonance Swap (next event):');
      const sw = (x, mode) => `${nm(x.from)} (${de ? 'Stufen' : 'skills'} ${x.fromSk}) → ${nm(x.to)} (${x.toSk})` + (x.d != null ? `: ${mode === 'cc' ? pc(x.d) : pp(x.d)}` : (de ? ': nicht gemessen' : ': not measured'));
      if (S.cc[0]) L.push('  CC: ' + sw(S.cc[0], 'cc'));
      if (S.pk[0]) L.push('  Peak: ' + sw(S.pk[0], 'pk'));
    }
    return L.join('\n');
  }

  const api = { plan, text, dist, chance, fromAccount, peakUse, upcoming, PULL, CAP, MIN_GAIN, MIN_PEAK };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.HFHSave = api;
})(typeof self !== 'undefined' ? self : this);
