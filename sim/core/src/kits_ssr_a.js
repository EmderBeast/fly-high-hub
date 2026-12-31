/* HFH Simulator – kits for SSR characters (part A). */
(function (root) {
'use strict';
const HFH = root.HFH, K = HFH.KITS;
const isSpike = HFH.isSpike, isPower = HFH.isPower, isQuick = HFH.isQuick;
const typed = (q, t) => q.specialty.includes(t);
const behind = sim => sim.points.us < sim.points.opp;
// "Enrage" and other marks on the opposing spiker (no duration in the text): kept through the opponent's next attack
const MARK = 3;
// CC has no point limit: "match point for the opponent" = opponent has 24+ points and leads (25-point set)
const MATCH_POINT = 24;
// stamina an action does not consume after all (given back without a heal event)
const refund = (sim, q, n) => { const g = Math.min(n, q.maxStamina - q.stamina, (q.drained || 0) - (q.drained0 || 0)); if (g > 0) { q.stamina += g; q.drained -= g; if (q.onCourt) sim.drainTotal = Math.max(0, (sim.drainTotal || 0) - g); } };
// opponent stamina is not simulated: estimated as the average stamina of our court (same natural drain)
const oppStamina = sim => { const c = sim.court(); return c.length ? c.reduce((s, q) => s + q.stamina, 0) / c.length : sim.cc.stamina.max; };
const allBlockFront = (sim, n) => { const fr = sim.frontRow(); return fr.length > 0 && (n == null || fr.length === n) && fr.every(q => typed(q, 'block')); };

// ---------------------------------------------------------------- Daichi Sawamura (SSR)
K[1101] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.on('action', a => { if (a.actor === p && a.type === 'receive') { const t = sim.court().filter(q => q !== p).sort((x, y) => x.stamina - y.stamina)[0]; if (t) sim.heal(t, P('S1', 1), 'Daichi S1'); } });
  k.on('preAction', a => { if (p.onCourt && a.type === 'receive' && a.actor.back) a.bonus.push({ref: 'Receive', pct: P('S3', 1)}); });
  const rd = k.sk('S4');
  if (rd) rd.after = () => { sim.dsRD = true; if (k.has('R4')) sim.dsRD4 = true; };
  k.on('preAction', a => {
    if (!isSpike(a)) return;
    if (sim.dsRD) { sim.dsRD = false; if (isPower(a)) a.bonus.push({ref: 'Power', pct: P('S4', 2)}); }
    if (sim.dsRD4 && isPower(a) && a.isSkill) { sim.dsRD4 = false; a.bonus.push({ref: 'Power', pct: P('R4', 0)}); a.extra.dsCut = true; }
  });
  // R4: the spike's own Stamina use (extra touch drain + skill cost) is cut by {1} %
  k.on('action', a => { if (a.extra.dsCut) refund(sim, a.actor, (sim.touchTotal(a.type, a.skill) + (a.skill.stamina || 0)) * P('R4', 1) / 100); });
  // R2: checked at the start of every turn; a running cooldown is cut to the new maximum
  if (k.has('R2') && rd) { const cd = rd.baseCd; k.on('turnStart', () => { rd.baseCd = behind(sim) ? P('R2', 0) : cd; rd.cdLeft = Math.min(rd.cdLeft, rd.maxCd()); }); }
};

// ---------------------------------------------------------------- Asahi Azumane (SSR)
K[1103] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.on('preAction', a => { if (a.actor === p && isPower(a) && p.stamina > P('S3', 1)) a.bonus.push({ref: 'Power', pct: P('S3', 2)}); });
  const cs = k.sk('S4'); let charge = 0;
  if (cs) {
    if (k.has('R2')) cs.stamina = P('R2', 1);
    cs.before = a => { if (charge) a.bonus.push({ref: 'Power', pct: charge * (P('S4', 4) + (k.has('R4') ? P('R4', 0) : 0))}); };
    cs.after = () => { charge += P('S4', 3); };
  }
  // R2: the receive skill's own Stamina use (extra touch drain) drops to {0}
  const pd = k.sk('S1'); if (pd && k.has('R2')) pd.after = () => refund(sim, p, sim.touchTotal(pd.type || 'receive', pd) + (pd.stamina || 0) - P('R2', 0));
};

// ---------------------------------------------------------------- Yu Nishinoya (SSR)
K[1104] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.on('action', a => { if (a.actor === p && a.type === 'save' && a.quality !== 'BAD') sim.nyGD = P('S1', 1); });
  k.on('preAction', a => { if (sim.nyGD && isPower(a) && a.isSkill && typed(a.actor, 'power')) { a.bonus.push({ref: 'Power', pct: sim.nyGD}); sim.nyGD = 0; } });
  let was = false;
  const enter = () => { if (p.onCourt && !was) sim.addMorale(P('S3', 1)); was = p.onCourt; };
  k.on('matchStart', enter); k.on('lineup', enter);
  const rt = k.sk('S4');
  if (rt && k.has('R2')) { rt.stamina = P('R2', 0); rt.before = a => a.bonus.push({ref: 'Receive', pct: P('R2', 1)}); }
  k.on('receiveEnd', e => { if (rt && e.a.skill === rt && e.quality !== 'BAD') sim.nyRT = P('S4', 3); });
  k.on('skill', a => { if (sim.nyRT && isPower(a)) { sim.reduceCd(a.skill, sim.nyRT); sim.nyRT = 0; } });
  if (k.has('R4')) {
    let n = 0;
    k.on('preAction', a => { if (a.actor === p && (a.type === 'receive' || a.type === 'save') && ++n === P('R4', 0)) { a.bonus.push({ref: a.stat, pct: a.type === 'receive' ? P('R4', 1) : P('R4', 2)}); a.extra.noLoss = true; } });
  }
};

// ---------------------------------------------------------------- Shoyo Hinata (SSR)
K[1110] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.aura({stat: 'PowerQuick', val: P('S1', 1), who: q => q.onCourt, when: () => p.onCourt});
  // S2: the setter's Quick Attack is converted into a share of Hinata's own Quick Attack
  k.on('preAction', a => { const s = a.extra.set && a.extra.set.actor; if (a.actor === p && isQuick(a) && s && typed(s, 'quick')) a.bonus.push({ref: 'Quick', pct: P('S2', 1)}); });   // 4.63.247: +{1} % of his own Quick ATK (11102113)
  k.self('h1110s3', 'Awareness', P('S3', 1));
  const st = k.sk('S4');
  if (st) st.before = a => { (a.critBonus = a.critBonus || []).push({ref: 'Quick', pct: P('S4', 2)}); };
  k.on('action', a => {
    if (a.actor !== p || !a.crit) return;
    k.self('h1110s3c', 'Awareness', P('S3', 2), {max: k.has('R2') ? P('R2', 1) : P('S3', 3)});
    if (k.has('R4') && isQuick(a) && st) sim.resetCd(st);
  });
  p.spikeSub = 'quick';
};

// ---------------------------------------------------------------- Kei Tsukishima (SSR)
K[1111] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // 4.63.247: critical damage of quick attacks only (11111113 fastAtkCritDmg), not general Strength
  k.on('preAction', a => { if (p.onCourt && a.actor && a.actor.onCourt && typed(a.actor, 'quick') && isQuick(a)) a.critStr = (a.critStr || 0) + P('S1', 1); });
  const tq = k.sk('S2'); if (tq) tq.after = () => { sim.tkTQ = P('S2', 2); };
  k.on('skillStart', a => { if (sim.tkTQ && isSpike(a) && a.actor !== p) { k.buff(a.actor, 't1111s2', 'Awareness', sim.tkTQ, {dur: {touch: 1}, stackless: true}); sim.tkTQ = 0; } });
  k.on('preAction', a => { if (p.onCourt && a.type === 'block' && a.actor.front) a.bonus.push({ref: 'Block', pct: P('S3', 1)}); });
  // S4/R4: Enrage lowers opponent stats, which do not affect our score: recorded as debuffs on their front row
  const kr = k.sk('S4'); if (kr) kr.after = () => { sim.oppDebuff('front', 't1111s4', MARK); if (k.has('R4')) sim.oppDebuff('front', 't1111r4', MARK); };
  if (k.has('R2')) k.on('action', a => { if (a.actor === p && a.type === 'block') for (const q of sim.backRow()) k.buff(q, 't1111r2', 'Receive', P('R2', 0), {max: P('R2', 1)}); });   // 4.63.247: back row (11115211)
  p.spikeSub = 'quick';
};

// ---------------------------------------------------------------- Tobio Kageyama (Practice, SSR)
K[1139] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  const so = k.sk('S2'); if (so) so.after = () => { for (const q of sim.court()) k.buff(q, 'k1139s2', 'Strength', P('S2', 2), {dur: {nc: 2}, stackless: true}); };   // 4.63.247: 11392123
  const gl = sim.cc.glKagS3 && !sim.debJp;   // 4.63.323: Global gives the Awareness to him alone (11393111, target 1)
  k.aura({stat: 'Awareness', val: P('S3', 1), who: q => gl ? q === p : q.onCourt, when: () => p.onCourt});
  k.on('preAction', a => { if (p.onCourt && isSpike(a)) a.bonus.push({pct: P('S3', 2)}); });
  const sd = k.sk('S4');
  if (sd) {
    sd.before = a => { a.extra.ignoreBlock = true; if (k.has('R2')) k.self('k1139r2', ['Awareness', 'Strength'], P('R2', 0), {dur: {touch: 1}, stackless: true}); };
    if (k.has('R2')) sd.after = () => { for (const q of sim.players) k.buff(q, 'k1139r2t', ['Awareness', 'Strength'], P('R2', 2), {dur: {turn: P('R2', 1)}, stackless: true}); };
  }
  if (k.has('R4')) k.on('action', a => { if (sd && isSpike(a) && a.crit) sim.reduceCd(sd, P('R4', 0)); });
};

// ---------------------------------------------------------------- Hajime Iwaizumi (SSR)
K[1204] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('i1204s1a', 'Awareness', P('S1', 1)); k.self('i1204s1s', 'Strength', P('S1', 2));
  k.aura({stat: 'Strength', val: P('S3', 1) + (k.has('R2') ? P('R2', 0) : 0), who: q => q.onCourt, when: () => p.onCourt});
  const hh = k.sk('S4');
  if (hh) hh.before = a => {
    (a.critBonus = a.critBonus || []).push({ref: 'Power', pct: P('S4', 2)});
    // R4: the opponent's block is not simulated: recorded as a debuff on their front row for this spike
    if (k.has('R4')) sim.oppDebuff('front', 'i1204r4', 1);
  };
};

// ---------------------------------------------------------------- Kentaro Kyotani (SSR)
K[1216] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('k1216s1a', 'Awareness', P('S1', 1)); k.self('k1216s1p', 'Power', P('S1', 2)); k.self('k1216s3', 'Strength', P('S3', 1));
  // S2: a failed serve is a fault: no power and the point goes to the opponent
  const md = k.sk('S2');
  if (md) md.before = a => { k.self('k1216s2', 'Awareness', P('S2', 2), {dur: {touch: 1}, stackless: true}); if (sim.chance(P('S2', 3) / 100)) { a.mult = 0; a.noCrit = true; a.extra.fault = true; } };
  // S4/R2: the opponent Stamina they take only counts for R4 (a low-Stamina receiver loses Receive: recorded as a back-row debuff)
  let took = 0;
  const fang = k.sk('S4');
  if (fang) fang.before = () => { took += P('S4', 2); if (k.has('R4') && oppStamina(sim) - took < P('R4', 0) / 100 * sim.cc.stamina.max) sim.oppDebuff('back', 'k1216r4', 2); };
  if (k.has('R2')) k.on('action', a => { if (a.actor === p && isPower(a) && a.crit) took += P('R2', 0); });
};

// ---------------------------------------------------------------- Toru Oikawa (Practice, SSR)
K[1231] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('o1231s1', 'Set', P('S1', 1));
  const tempo = () => Math.min(P('S1', 4), sim.attackTempo || 0);
  const gain = n => { sim.attackTempo = Math.min(99, (sim.attackTempo || 0) + n); };
  k.on('skillStart', a => { if (p.onCourt && isSpike(a)) gain(P('S1', 2)); });
  k.aura({stat: 'Awareness', val: () => tempo() * P('S1', 3) + P('S3', 1) + tempo() * P('S3', 2), who: q => q.onCourt, when: () => p.onCourt});
  k.on('turnStart', () => { if (p.onCourt && behind(sim)) for (const q of sim.players) k.buff(q, 'o1231s2', 'Basic', P('S2', 1), {dur: {nc: sim.cc.oiS2Nc !== false ? 9 : P('S2', 2)}, stackless: true}); });   // rule oiS2Nc
  // S4: a failed serve is a fault: no power and the point goes to the opponent (never with R2)
  const de = k.sk('S4');
  if (de) {
    de.before = a => {
      k.self('o1231s4', 'Awareness', P('S4', 2), {dur: {touch: 1}, stackless: true});
      if (k.has('R4')) gain(P('R4', 0));
      if (!k.has('R2') && sim.chance(P('S4', 3) / 100)) { a.mult = 0; a.noCrit = true; a.extra.fault = true; }
    };
  }
  if (k.has('R2')) k.on('preAction', a => { if (a.actor === p && a.type === 'serve') { k.self('o1231r2a', 'Awareness', P('R2', 0), {dur: {touch: 1}, stackless: true}); k.self('o1231r2s', 'Strength', P('R2', 1), {dur: {touch: 1}, stackless: true}); } });
  // R4 cooldown reset when scoring with the serve: a serve never wins the rally in the simulation (no aces in CC), so it never fires
};

// ---------------------------------------------------------------- Morisuke Yaku (SSR)
K[1303] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.on('receiveEnd', e => { if (p.onCourt && e.quality !== 'BAD') k.self('y1303s1', ['Receive', 'Save'], P('S1', 1), {max: P('S1', 2)}); });
  k.on('preAction', a => { if (p.onCourt && isQuick(a) && typed(a.actor, 'quick')) a.bonus.push({ref: 'Quick', pct: P('S2', 1)}); });
  k.self('y1303s3', 'Receive', P('S3', 1));
  // S3: NORMAL -> PERFECT; this handler runs first so every other receiveEnd handler sees PERFECT
  // (of a free ball too, rule perfectReal: game table 13033121, targets 2, 7 and 8)
  (sim.handlers.receiveEnd = sim.handlers.receiveEnd || []).unshift({owner: p, fn: e => { if (e.a.actor === p && e.quality === 'GOOD') e.quality = e.a.quality = sim.lastReceiveQ = 'PERFECT'; }});
  const rr = k.sk('S4'); if (rr && k.has('R2')) rr.before = a => a.bonus.push({ref: 'Receive', pct: P('R2', 0)});
  if (k.has('R4')) for (const st of ['Receive', 'Save']) k.aura({stat: st, val: P('R4', 0), who: q => q === p, when: () => sim.points.opp >= MATCH_POINT && sim.points.opp > sim.points.us});
};

// ---------------------------------------------------------------- Kenma Kozume (SSR)
K[1305] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  let kia = 0; const addKia = n => { kia = Math.min(P('S1', 4), kia + n); };
  k.on('preAction', a => {
    if (!p.onCourt) return;
    const big = kia > P('S3', 2);
    if (a.type === 'receive') a.bonus.push({ref: 'Receive', pct: P('S1', 1) + kia * P('S1', 3) + P('S3', 1) + (big ? P('S3', 3) : 0)});
    if (a.type === 'save' && big) a.bonus.push({ref: 'Save', pct: P('S3', 4)});
  });
  k.on(HFH.touchEvt(sim), a => { if (a.actor === p && a.type === 'set' && HFH.isPerfect(sim, a)) addKia(P('S1', 2)); });
  k.on('receiveEnd', e => { if (p.onCourt && e.quality === 'PERFECT') addKia(P('S1', 2)); });
  // S3: a Save never fails in the simulation, so only failed receives are converted
  k.on('receiveBad', e => { if (p.onCourt && !e.rescue && kia >= P('S3', 5)) { kia -= P('S3', 5); e.rescue = true; } });
  const dd = k.sk('S4'); if (dd) { dd.before = a => { a.extra.ignoreBlock = true; }; if (k.has('R2')) dd.after = () => addKia(P('R2', 0)); }
  if (k.has('R4')) { let r4 = false; k.on('turnStart', () => { if (!r4 && p.onCourt) { r4 = true; addKia(P('R4', 0)); } }); }   // 4.63.247: 13055411
};

// ---------------------------------------------------------------- Lev Haiba (SSR)
K[1311] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.on('receiveEnd', e => { if (p.onCourt && e.quality === 'PERFECT') p.st.lvTB = true; });
  k.on('preAction', a => {
    if (a.actor !== p) return;
    if (isQuick(a) && p.st.lvTB) { p.st.lvTB = false; a.bonus.push({ref: 'Quick', pct: P('S1', 1)}); }
    // S3: the opposing blocker's Block power is not simulated: recorded as a debuff on their front row
    if (k.has('S3') && isQuick(a) && sim.oppHasDebuff('front')) sim.oppDebuff('front', 'l1311s3', 1);
    if (k.has('R2') && a.type === 'block' && sim.oppHasDebuff('front')) k.self('l1311r2', 'Block', P('R2', 0), {dur: {touch: 1}, stackless: true});
  });
  const ts = k.sk('S4'); if (ts && k.has('R4')) ts.before = a => { if (HFH.isPerfect(sim, a.extra.set)) a.bonus.push({ref: 'Quick', pct: P('R4', 0)}); };
  p.spikeSub = 'quick';
};

// ---------------------------------------------------------------- Tetsuro Kuroo (Practice, SSR)
K[1331] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // 4.63.247: critical damage of quick attacks only (13311113 fastAtkCritDmg), not general Strength
  k.on('preAction', a => { if (p.onCourt && a.actor && a.actor.onCourt && typed(a.actor, 'quick') && isQuick(a)) a.critStr = (a.critStr || 0) + P('S1', 1); });
  const so = k.sk('S2'); let charge = 0;
  if (so) {
    so.before = a => { if (charge) a.bonus.push({ref: 'Quick', pct: charge * P('S2', 3)}); };
    so.after = () => { charge = k.has('R2') ? charge + P('S2', 2) : Math.min(P('S2', 4), charge + P('S2', 2)); };
  }
  k.aura({stat: 'Block', val: P('S3', 1), who: q => q.onCourt, when: () => p.onCourt});
  const ld = k.sk('S4');
  if (ld) {
    ld.before = a => { if (sim.frontRow().some(q => q !== p && typed(q, 'block'))) a.bonus.push({ref: 'Block', pct: P('S4', 2)}); };
    // R4: Enrage only lowers opponent stats: recorded as a debuff on their front row
    if (k.has('R4')) ld.after = () => sim.oppDebuff('front', 'k1331r4', MARK);
  }
  p.spikeSub = 'quick';
};

// ---------------------------------------------------------------- Takehito Sasaya (SSR)
K[1503] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('s1503s1', 'Awareness', P('S1', 1));
  k.aura({stat: 'Reflex', val: P('S1', 2), who: q => q.onCourt, when: () => p.onCourt});
  k.on('preAction', a => {
    if (!p.onCourt || a.type !== 'block' || !behind(sim)) return;
    if (a.isSkill) a.bonus.push({ref: 'Block', pct: P('S3', 1)});
    k.buff(a.actor, 's1503s3', 'Reflex', P('S3', 2), {dur: {touch: 1}, stackless: true});
  });
  if (k.has('R2')) {
    // immune to debuffs: debuffs aimed at him are dropped
    const add = sim.addBuff.bind(sim);
    sim.addBuff = (q, key, stat, val, o) => { if (q === p && o && o.debuff) return; add(q, key, stat, val, o); };
    for (const st of ['Block', 'Power']) k.aura({stat: st, val: P('R2', 0), who: q => q === p, when: () => behind(sim)});
  }
  if (k.has('R4')) for (const sl of ['S2', 'S4']) { const s = k.sk(sl); if (s) sim.addCdMod(s, -P('R4', 0), 'Sasaya R4'); }
};

// ---------------------------------------------------------------- Kenji Futakuchi (SSR)
K[1506] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // 4.63.285: the game data (Global and JP alike) swaps S1 and S2: slot 1 holds the Jump Serve (15061111/12), slot 2 the Block
  // power part (15062111). The texts stay where they are, so with rule fuSlotSwap the serve takes S2's numbers at S1's level and
  // the block bonus S1's numbers at S2's level (both at level 3 nothing changes)
  const swap = sim.cc.fuSlotSwap !== false;
  const lvOf = slot => { const v = p.skillLv[slot]; return v == null ? 3 : Math.max(1, +v || 1); };
  const at = (txt, lvSlot) => (p.ch.skills[txt] && p.has(lvSlot)) ? HFH.pval(p.ch.skills[txt].params[1], lvOf(lvSlot)) : 0;
  const blockPct = () => swap ? at('S1', 'S2') : P('S1', 1);
  const sv = k.sk('S2'); if (sv && swap) sv.pct = () => at('S2', 'S1');
  k.on('preAction', a => {
    if (!p.onCourt || a.type !== 'block') return;
    const n = sim.court().filter(q => typed(q, 'block')).length;
    a.bonus.push({ref: 'Block', pct: blockPct() + Math.floor(n / P('S3', 1)) * P('S3', 2)});
  });
  const ui = k.sk('S4'); if (ui) ui.before = a => { if (sim.oppHasDebuff('front')) a.bonus.push({ref: 'Block', pct: P('S4', 2)}); };
  // R2, rule fuR2Serve (4.63.315): the Serve +10 % (buff 15065211) is no lasting bonus. It comes with the serve of his Jump Serve skill
  // and lasts 2 net crossings without stacking (game table: Time 6, TimeValue 2; 4 checked Global matches). Off: lasting, up to 4.63.314
  if (k.has('R2')) {
    if (sim.cc.fuR2Serve === false) k.self('f1506r2', 'Serve', P('R2', 0));
    else if (sv) { const b0 = sv.before; sv.before = a => { k.buff(p, 'f1506r2', 'Serve', P('R2', 0), {dur: {nc: 2}, stackless: true, src: 'R2'}); if (b0) b0(a, sim); }; }
  }
  // R4: Enrage only lowers opponent stats: recorded as a debuff on their front row (after the block)
  if (k.has('R4')) k.on('action', a => { if (a.actor === p && a.type === 'block') sim.oppDebuff('front', 'f1506r4', MARK); });
};

// ---------------------------------------------------------------- Takanobu Aone (SSR)
K[1507] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S1/R2: the mark (weaker next spike, +{2} % Stamina use) only affects the opponent: recorded as a debuff on their front row
  k.on('blockEnd', e => { if (k.has('S1') && e.blockers.includes(p) && (k.has('R2') || e.quality === 'PERFECT')) sim.oppDebuff('front', 'a1507s1', MARK); });
  k.on('preAction', a => {
    if (a.actor !== p || a.type !== 'block') return;
    const n = sim.court().filter(q => typed(q, 'block')).length;
    a.bonus.push({ref: 'Block', pct: Math.floor(n / P('S3', 1)) * P('S3', 2) + (allBlockFront(sim, P('S3', 3)) ? P('S3', 4) : 0)});
  });
  const ip = k.sk('S4'); if (ip) ip.before = a => { if (a.opp && a.opp.sub === 'power') a.bonus.push({ref: 'Block', pct: P('S4', 2)}); };
  // R4: the opposing spiker's Stamina is estimated (see oppStamina)
  if (k.has('R4')) k.on('blockStart', ctx => { if (ctx.blockers.includes(p) && oppStamina(sim) < P('R4', 0) / 100 * sim.cc.stamina.max) ctx.forceNoLoss = true; });
};

// ---------------------------------------------------------------- Kanji Koganegawa (SSR)
K[1527] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.on('preAction', a => {
    if (!p.onCourt || a.type !== 'block') return;
    if (a.opp && a.opp.sub === 'power') a.bonus.push({ref: 'Block', pct: P('S2', 2)});
    if (a.isSkill && a.actor !== p) a.bonus.push({ref: 'Block', pct: P('S3', 1)});
  });
  const fd = k.sk('S4'); if (fd) fd.before = a => { a.extra.ignoreBlock = true; if (k.has('R4') && allBlockFront(sim)) a.bonus.push({ref: 'Set', pct: P('R4', 0)}); };
  // R2: lower opponent Power Attack does not affect our score: recorded as a debuff on their whole court while he is in the front row
  if (k.has('R2')) { const r2 = () => { if (p.front) sim.oppDebuff('all', 'k1527r2', 2); }; k.on('matchStart', r2); k.on('nc', r2); }
};

})(typeof window !== 'undefined' ? window : globalThis);
