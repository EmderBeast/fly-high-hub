/* HFH Simulator – kits for UR characters. */
(function (root) {
'use strict';
const HFH = root.HFH, K = HFH.KITS;
const isSpike = HFH.isSpike, isPower = HFH.isPower, isQuick = HFH.isQuick;
const DEF = {block: true, receive: true, save: true};
const hasOppDebuff = (sim, key) => sim.opp.debuffs.some(d => d.key === key);

// ---------------------------------------------------------------- Tobio Kageyama (UR)
K[1109] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // 4.63.247: every set of his, 15 % (11091121); before only the S1 skill with {2} = 18 %
  k.on('action', a => { if (a.actor === p && a.type === 'set' && a.extra.target) k.buff(a.extra.target, 'kgS1', 'Quick', 15 / 100 * p.stat('Set'), {mode: 'flat', dur: {nc: P('S1', 3)}, replace: true}); });
  const ps = k.sk('S2'); if (ps) ps.after = a => { if (a.crit) for (const q of sim.players) k.buff(q, 'kgS2', 'AtkTech', P('S2', 2), {dur: {nc: P('S2', 3)}, stackless: true}); };
  // rule kgS4OppBlockCd (4.63.320): [DUMP AND DOMINATE] raises the running cooldowns of the Block skills of the opponent's front row
  // by {2} net crossings; a ready Block skill stays ready (buff 11094121; captures 19 of 19 and 10 of 10; Peak only, the CC opponent
  // has no skills)
  const dd = k.sk('S4'); if (dd) dd.after = () => { if (sim.cc.kgS4OppBlockCd) sim.oppCdUp('block', P('S4', 2), q => q.front, true); };
  k.self('kgS3', 'AtkTech', P('S3', 1));
  let cs = 0; const addCS = n => { cs = Math.min(P('S3', 3), cs + n); };
  p.st.addCS = addCS;   // for bonds that give [Competitive Spirit]
  p.st.useCS = n => { if (cs < n) return false; cs -= n; return true; }; // bond The Freak Quick (Sakura) consumes stacks
  // 4.63.284: game data 11093131 (opponent's critical serve / dump / spike) has no ComeOnPlayer, Global and JP alike: the stacks
  // also come while he sits on the bench (rule kgS3Bench; spending them still needs him on the court, 11093121/41)
  k.on('oppSpike', e => { if ((p.onCourt || sim.cc.kgS3Bench !== false) && e.crit) addCS(P('S3', 2)); });
  k.on('turnStart', () => { if (p.onCourt) addCS(P('S3', 8)); });
  k.on('preAction', a => {
    if (!p.onCourt || !(a.type === 'serve' || a.type === 'dump' || isSpike(a)) || cs < P('S3', 4)) return;
    const big = k.has('R2') && cs >= P('R2', 7);
    cs -= P('S3', 4);
    const q = a.actor;
    k.buff(q, 'kgCS', 'Awareness', P('S3', 5) + (k.has('R2') ? P('R2', 1) : 0), {dur: {nc: P('S3', 7)}, replace: true});
    k.buff(q, 'kgCS2', 'Strength', P('S3', 6), {dur: {nc: P('S3', 7)}, replace: true});
    if (k.has('R2') && q === p) { addCS(P('R2', 3)); a.bonus.push({pct: P('R2', 4)}); k.self('kgR2a', 'Awareness', P('R2', 5), {dur: {nc: P('R2', 6)}, replace: true}); }
    if (big) k.buff(q, 'kgR2t', 'AtkTech', P('R2', 8), {dur: {nc: P('R2', 9)}, replace: true});
  });
  if (k.has('R2')) k.self('kgR2', 'Strength', P('R2', 0));
  if (k.has('R4')) {
    k.self('kgR4', 'Set', P('R4', 0));
    k.on('preAction', a => { if (p.onCourt && (isQuick(a) || a.type === 'dump')) a.critStr = (a.critStr || 0) + Math.min(P('R4', 3), Math.floor(p.stat('Set') / P('R4', 1)) * P('R4', 2)); });
    k.on('skill', a => { if (a.actor === p) for (const s of p.skills) if (s !== a.skill) sim.reduceCd(s, P('R4', 4)); });
  }
};

// ---------------------------------------------------------------- Toru Oikawa (UR)
K[1201] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // [Attack Tempo] is ONE counter of the team in the game (buff 121, one Awareness aura): this S1, his memory and the bond with Iwaizumi add to
  // it, his S3 takes from it (captures: the bonus of the memory comes at 6 stacks, S3 takes 6 of them, the bond gives its 2 to the same
  // counter 11 of 11 times). With the second half of his memory (rule m231201Tempo) all of them use sim.attackTempo and this aura
  // counts it for everybody (sim.tempoOne). Without that memory his stacks stay his own as before
  let own = 0, r2 = 0;
  const one = sim.tempoOne = !!sim.cc.m231201Tempo && sim.players.some(q => q.cfg.memory && q.cfg.memory.id === 231201);
  const tempo = () => one ? Math.min(P('S1', 4), sim.attackTempo || 0) : own, setTempo = n => { if (one) sim.attackTempo = n; else own = n; };
  k.aura({stat: 'Awareness', val: () => tempo() * P('S1', 3), who: () => true});
  // Attack Tempo only comes and goes while he is on the court (up to 4.36.2 also from the bench)
  k.on('action', a => { if (p.onCourt && (isSpike(a) || sim.cc.oiS1All) && a.crit) setTempo(Math.min(P('S1', 4), tempo() + P('S1', 2))); });
  k.aura({stat: 'Strength', val: P('S2', 2), who: q => q.specialty.includes('power'), when: () => p.onCourt});
  k.aura({stat: 'Awareness', val: P('S3', 1), who: () => true, when: () => p.onCourt || p.everOnCourt});   // 4.63.247: a set buff (12013113) that stays after he is subbed out
  k.on('preAction', a => { if (p.onCourt && isPower(a) && a.isSkill && tempo() >= P('S3', 2)) { setTempo(tempo() - P('S3', 2)); sim.tempoUsed = true; a.forceCrit = true; if (k.has('R2')) r2 = Math.min(P('R2', 2), r2 + 1); } });   // 4.63.246: one stack per consumption (12015211, Limit 5); before +6 at once
  if (k.has('R2')) { k.self('oiR2', 'Serve', P('R2', 0)); k.aura({stat: 'Power', val: () => r2 * P('R2', 1), who: () => true}); }
  const js = k.sk('S4');
  if (js) js.before = a => { k.self('oiS4', 'Awareness', P('S4', 2), {dur: {touch: 1}, replace: true}); a.critStr = (a.critStr || 0) + P('S4', 3); };
  if (k.has('R4')) {
    let servedAt = -99;
    k.on('preAction', a => { if (a.actor === p && a.type === 'serve') servedAt = sim.ncTotal; });
    k.on('action', a => { if (a.actor === p && a.type === 'serve') for (const q of sim.players) { k.buff(q, 'oiR4a', 'Awareness', P('R4', 0), {dur: {nc: P('R4', 2)}, stackless: true}); k.buff(q, 'oiR4s', 'Strength', P('R4', 1), {dur: {nc: P('R4', 2)}, stackless: true}); } });
    k.on('score', () => { if (js && sim.ncTotal - servedAt <= P('R4', 3) + 1) sim.resetCd(js); });
  }
};

// ---------------------------------------------------------------- Tetsuro Kuroo (UR)
K[1301] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('kuS1', 'Quick', P('S1', 1));
  k.on('nc', () => { if (p.onCourt) k.self('kuS1s', ['Block', 'Quick'], P('S1', 2), {max: P('S1', 3)}); });
  const aq = k.sk('S2'); let charge = 0;
  if (aq) {
    if (k.has('R2')) aq.baseCd = P('R2', 0);
    // 4.63.247: the stack first, then the power buff (13012131 before 13012121): 1/2/3/3 instead of 0/1/2/3
    aq.before = a => { charge = Math.min(P('S2', 4), charge + P('S2', 2)); a.bonus.push({ref: 'Quick', pct: P('S2', 3) * charge}); };
  }
  k.self('kuS3', 'Block', P('S3', 1));
  k.on('preAction', a => { if (a.actor === p && a.type === 'block' && k.has('R4')) a.bonus.push({ref: 'Block', pct: P('R4', 0)}); });
  // S3: [Enrage] when his block is PERFECT = sends the ball back (13013121 OwnFormulaResult 6 = 3; captures: a critical block that was only touched gave
  // none, a block without a critical hit that went back gave it), with R4 at every block of his. 4.63.246: it lasts 8 net crossings (buff 1111); before 2
  k.on(HFH.touchEvt(sim), a => { if (a.actor === p && a.type === 'block' && (HFH.isPerfect(sim, a) || k.has('R4'))) sim.oppDebuff('front', 'kuEnrage', 8); });
  const rb = k.sk('S4'); if (rb) rb.before = a => { if (sim.oppHasDebuff('front')) a.bonus.push({ref: 'Block', pct: P('S4', 2)}); };
  p.spikeSub = 'quick';
};

// ---------------------------------------------------------------- Wakatoshi Ushijima (UR)
K[1601] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('usS1', 'Awareness', P('S1', 1));
  k.on('turnEnd', () => { if (p.onCourt) k.self('usS1t', 'Awareness', P('S1', 2), {max: 99}); });
  k.on('action', a => { if (isSpike(a) && a.crit) k.self('usS3', 'Basic', P('S3', 1), {max: P('S3', 2)}); });
  const ua = k.sk('S4');
  if (ua) { if (k.has('R2')) ua.baseCd = ua.baseCd - 1;   /* 4.63.246: 16015211 lowers the base cooldown by 1 (Args -10000), the text says to {0} = 4 */ ua.after = a => { if (a.crit) sim.reduceCd(ua, P('S4', 2)); }; }
  if (k.has('R2')) k.on('action', a => { if (a.crit && ua && a.skill !== ua) sim.reduceCd(ua, P('R2', 1)); });
  if (k.has('R4')) { k.self('usR4', 'Awareness', 2, {mode: 'mul'}); k.on('action', a => { if (a.actor === p && a.crit) sim.heal(p, P('R4', 0), 'Ushijima UR'); }); }
};

// ---------------------------------------------------------------- Kotaro Bokuto (UR)
K[1704] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  let down = false, fired = false;
  p.st.exitDown = () => { down = false; };   // the Miracle Ace bond ends Down Mode
  k.on('matchStart', () => { if (p.onCourt) sim.addMorale(P('S1', 1)); });
  k.on('subIn', e => { if (e.p === p) sim.addMorale(P('S1', 1)); });
  k.on('action', () => { if (p.onCourt) sim.addMorale(P('S1', 2)); });
  // Fired Up and Down Mode only while he is on the court (otherwise his R2 would buff the team from the bench)
  k.on('awaken', () => { if (!p.onCourt) return; sim.awakenPctOverride = P('S1', 3); sim.awakening = P('S1', 4) + (sim.cc.boShortBonus ? sim.awakenMore() : 0); fired = true; down = false; p.st.firedUp = true; });
  k.on('awakenEnd', () => { sim.awakenPctOverride = null; p.st.firedUp = false; if (fired) { fired = false; down = true; } });
  k.on('turnEnd', () => { down = false; });
  k.aura({stat: 'Power', val: () => (fired ? P('S3', 1) : 0), who: q => q === p});
  k.aura({stat: 'Strength', val: () => (fired ? P('S3', 2) : 0), who: q => q === p});
  for (const s of p.skills) if (s.type === 'spike') s.cond = () => !down;
  const tba = k.sk('S4');
  // 4.63.203: one buff for 2 net crossings (buff 17044116-120: OverlayType 3, OverlayLimit 1, Time 6 / 2); up to 4.63.202 it
  // stacked up to 5 times for the whole match
  // 4.63.246: the Strength comes with every use and counts for this spike (17044111 gives 17044116..120 before SkillBehaviour);
  // only the morale +{3} needs the critical (CritSkillEffect). Before: Strength only after a critical Ult
  if (tba) { tba.before = () => k.self('boS4', 'Strength', P('S4', 2), {dur: {nc: 2}, stackless: true}); tba.after = a => { if (a.crit) sim.addMorale(P('S4', 3)); }; }
  if (k.has('R2')) k.aura({stat: 'Basic', val: () => (down && p.onCourt ? P('R2', 0) : 0), who: q => q !== p});
  if (k.has('R4')) { k.self('boR4', 'Power', P('R4', 0)); k.on('spikeResult', e => { if (e.a.actor === p && tba) sim.resetCd(tba); }); }
  k.note('Annahme: Der Strength-Bonus der Ult stapelt bis zu 5-mal.');
};

// ---------------------------------------------------------------- Takeru Nakashima (UR)
K[2301] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  const AG = 'naAg'; const ag = () => sim.stacks(p, AG + ':Power');
  const addAg = n => { if (k.has('R4')) n += P('R4', 0); k.self(AG, ['Power', 'Receive'], P('S1', 2), {max: P('S1', 3), add: n}); };
  k.on(HFH.touchEvt(sim), a => { if (p.onCourt && HFH.isPerfect(sim, a)) addAg(P('S1', 1)); });
  if (k.has('R2')) k.aura({stat: 'Strength', val: () => P('R2', 0) * ag(), who: q => q === p});
  const hr = k.sk('S2');
  if (hr) hr.before = a => { a.bonus.push({ref: 'Receive', pct: P('S2', 2) * ag()}); if (sim.lastReceiveQ === 'PERFECT') HFH.forcePerfect(sim, a); };
  k.on('preAction', a => {
    if (a.actor !== p) return;
    const n = ag();
    if ((a.type === 'receive' || isSpike(a)) && n > P('S3', 1)) a.forceCrit = true;
    if (isSpike(a) && n > P('S3', 3)) { a.extra.ignoreBlock = true; a.bonus.push({ref: 'Power', pct: P('S3', 4)}); }
    if (k.has('R4') && isSpike(a) && HFH.isPerfect(sim, sim.pendingSet)) a.critStr = (a.critStr || 0) + P('R4', 1);
  });
  const vam = k.sk('S4');
  if (vam) {
    vam.before = a => { const n = ag(); a.extra.naN = n; a.bonus.push({ref: 'Power', pct: P('S4', 3) * Math.floor(n / P('S4', 2))}); };
    vam.after = a => { sim.removeBuff(p, AG); if (a.extra.naN > P('S4', 4)) sim.reduceCd(vam, P('S4', 5)); };
  }
  // 4.63.247: R2 after every spike of his, at most every 2 net crossings (23015231/41)
  if (k.has('R2')) { let naR2 = -99; k.on('action', a => { if (a.actor === p && isSpike(a) && sim.ncTotal - naR2 >= 2) { naR2 = sim.ncTotal; addAg(P('R2', 2)); } });
  }
  k.note('Gegner-Specialty Block wird nicht simuliert.');
};

// ---------------------------------------------------------------- Kiyoomi Sakusa (UR)
K[2510] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('saS1', 'Power', P('S1', 1)); k.self('saS1r', 'Receive', P('S1', 2));
  let pf = 0, consumed = 0, bt = 0, scoredRound = false;
  // 4.63.310 rule saS1Nc: the spike only leaves a mark (25101141), his next receive gets the bonus for 1 net crossing (25101142)
  k.on('freeRecv', a => { if (a.actor === p) k.self('saS1p', 'Power', P('S1', 3), {max: P('S1', 4)}); });   // rule freeForm8 (14 of 14); the Receive below stays: 25101142 asks for a real receive, it has no row for free balls (form 8)
  let saMark = false; k.on('preAction', a => { if (saMark && a.actor === p && a.type === 'receive') { saMark = false; k.self('saS1q', 'Receive', P('S1', 5), {dur: {nc: 1}, stackless: true}); } });
  const cap = k.has('R2') ? Math.max(P('S3', 4), P('R2', 3)) : P('S3', 4);
  const addPf = n => { pf = Math.min(cap, pf + n); };
  let saR2 = false; k.on('turnStart', () => { if (k.has('R2') && !saR2 && p.onCourt) { saR2 = true; addPf(P('R2', 0)); } });   // 4.63.247: 25105211
  k.on('preAction', a => {
    if (a.actor !== p) return;
    if (a.type === 'receive') a.bonus.push({ref: 'Receive', pct: pf * P('S3', 2)});
    if (isSpike(a)) {
      a.bonus.push({ref: 'Power', pct: pf * P('S3', 3)});
      if (pf) k.self('saS3a', 'Awareness', pf * P('S3', 5), {dur: {nc: P('S3', 6)}, replace: true});
      if (bt) a.critStr = (a.critStr || 0) + bt * P('R4', 2);
    }
  });
  k.on('action', a => {
    if (a.actor === p) {
      if (a.type === 'receive') { k.self('saS1p', 'Power', P('S1', 3), {max: P('S1', 4)}); if (sim.cc.saS1Nc === false) sim.removeBuff(p, 'saS1q'); }
      if (isSpike(a)) { sim.removeBuff(p, 'saS1p'); if (sim.cc.saS1Nc !== false) saMark = true; else k.self('saS1q', 'Receive', P('S1', 5), {stackless: true}); bt = 0; }
    }
    if (p.onCourt && a.crit && DEF[a.type]) {
      addPf(P('S3', 1));
      if (k.has('R4')) bt = Math.min(P('R4', 3), bt + Math.floor(a.actor.sec('Reflex') / P('R4', 0)) * P('R4', 1));
    }
  });
  k.on('score', e => {
    if (e.scorer !== p) return;
    consumed += pf; pf = 0; scoredRound = true;
    k.self('saS3r', 'Reflex', Math.min(P('S3', 9), consumed / P('S3', 7)) * P('S3', 8), {replace: true});
    if (k.has('R2')) for (const q of sim.players) k.buff(q, 'saR2r', 'Reflex', Math.min(P('R2', 9), consumed / P('R2', 7)) * P('R2', 8), {replace: true});
  });
  k.on('turnEnd', () => { if (scoredRound) addPf(P('S3', 10)); scoredRound = false; });
  const fl = k.sk('S2'); let fl1 = false, fl2 = false;
  if (fl) fl.after = a => {
    const r = p.stat('Receive');
    if (!fl1 && a.power > P('S2', 2) / 100 * r) { fl1 = true; k.self('saS2r', 'Reflex', P('S2', 3)); sim.addCdMod(fl, -P('S2', 4), 'saS2'); }
    if (!fl2 && a.power > P('S2', 6) / 100 * r) { fl2 = true; k.self('saS2d', 'DefTech', P('S2', 7)); }
  };
  const sp = k.sk('S4'); if (sp) sp.before = a => { if (p.back) a.bonus.push({ref: 'Power', pct: P('S4', 2)}); };
};

// ---------------------------------------------------------------- Motoya Komori (UR)
K[2513] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  let rtn = 0; const addR = n => { rtn = Math.min(P('S1', 5), rtn + n); };
  k.aura({stat: 'DefTech', val: P('S1', 1), who: q => q.back, when: () => p.onCourt});
  k.aura({stat: 'Set', val: () => rtn * P('S1', 3), who: q => q === p});
  k.aura({stat: 'Reflex', val: () => rtn * P('S1', 4), who: q => q === p});
  k.self('koS3', 'Receive', P('S3', 1));
  k.on('turnStart', () => { if (p.onCourt) addR(P('S1', 2)); });
  const next = [];
  const nextSpike = (key, stat, val, nc) => next.push({key, stat, val, nc});
  k.on('preAction', a => {
    if (isSpike(a) && next.length) { for (const n of next) k.buff(a.actor, n.key, n.stat, n.val, {dur: n.nc ? {nc: n.nc} : {touch: 1}, replace: true}); next.length = 0; }
    if (a.actor === p && a.type === 'set' && k.has('R2') && rtn >= P('R2', 0)) a.bonus.push({ref: 'Set', pct: rtn * P('R2', 2)});
    if (!p.onCourt || a.type !== 'receive') return;
    const consume = (a.actor !== p && !a.isSkill) || a.actor === p;   // 4.63.247: every receive of his (25133131)
    if (consume && k.has('R2') && rtn >= P('R2', 0) && rtn >= P('S3', 2) && !a.isUlt) a.bonus.push({ref: 'Receive', pct: rtn * P('R2', 1)});   // only when it uses stacks (25135221/22)
    if (consume && rtn >= P('S3', 2)) { rtn -= P('S3', 2); a.bonus.push({ref: 'Receive', pct: P('S3', 3)}); nextSpike('koS3n', 'PowerQuick', P('S3', 4), 0); a.extra.koUsed = true; }
    if (k.has('R4')) k.buff(a.actor, 'koR4', 'Strength', Math.min(P('R4', 2), P('R4', 1) / 100 * a.actor.sec('Reflex')), {dur: {nc: P('R4', 3)}, replace: true});
  });
  // rule freeForm8 (4.63.334): a received free ball uses [Receive the Next] up as well (70 of 70)
  k.on('freeRecv', () => { if (p.onCourt && rtn >= P('S3', 2)) { rtn -= P('S3', 2); nextSpike('koS3n', 'PowerQuick', P('S3', 4), 0); } });
  // rule koR4Free: R4 also comes on a received free ball (25135414, GetSelfFormulaType 8), for the players who were on the court with him
  // when the rally began (they carry the part 25135414): 19 of 19 with the part, 0 of 267 without it
  let r4Court = [];
  k.on('turnStart', () => { r4Court = p.onCourt ? sim.court().slice() : []; });
  k.on('freeRecv', a => { if (sim.cc.koR4Free && k.has('R4') && r4Court.includes(a.actor)) k.buff(a.actor, 'koR4', 'Strength', Math.min(P('R4', 2), P('R4', 1) / 100 * a.actor.sec('Reflex')), {dur: {nc: P('R4', 3)}, replace: true}); });
  k.on('action', a => { if (a.extra.koUsed && a.actor !== p && a.crit) addR(P('S3', 5)); });
  const ps = k.sk('S2'); if (ps) ps.after = () => { sim.addMorale(P('S2', 2)); nextSpike('koS2n', 'Awareness', P('S2', 3), P('S2', 4)); };
  const ri = k.sk('S4'); if (ri) ri.after = () => nextSpike('koS4n', 'AtkTech', P('S4', 2), P('S4', 3));
  if (k.has('R2')) k.on('score', e => { if (e.scorer && ps && rtn >= P('R2', 3)) sim.reduceCd(ps, P('R2', 4)); });
  if (k.has('R4')) k.aura({stat: 'Reflex', val: P('R4', 0), who: q => q.back, when: () => p.onCourt});
};

// ---------------------------------------------------------------- Korai Hoshiumi (UR)
K[2605] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  const old = k.sk('S2'); const cd = (old && old.baseCd) || 6;
  const omni = [
    k.replace('S2', {name: 'Omni: Jump Serve', type: 'serve', ctype: 'serve', pct: () => P('S2', 1), cd}),
    k.skill({slot: 'S2', name: 'Omni: Receive', type: 'receive', ctype: 'receive', pct: () => P('S2', 2), cd}),
    k.skill({slot: 'S2', name: 'Omni: Block', type: 'block', ctype: 'block', pct: () => P('S2', 3), cd})
  ];
  k.self('kuS3p', 'Power', P('S3', 1));
  let ar = 0, cbNext = 0;
  k.on('blockStart', ctx => {
    if (!p.onCourt) return;
    const sum = ctx.blockers.reduce((s, b) => s + b.stat('Block'), 0);
    const red = Math.min(P('S1', 3), Math.floor(sum / P('S1', 1)) * P('S1', 2));
    cbNext = red / P('S1', 4) * P('S1', 5);
    sim.oppDebuff('front', 'kuCB', 2);
  });
  k.on('preAction', a => {
    if (a.actor !== p) return;
    if (a.isSkill && cbNext) { a.bonus.push({pct: cbNext}); cbNext = 0; }
    if (isSpike(a) && k.has('R2')) k.self('kuR2q', 'Power', P('R2', 0) / 100 * p.stat('Quick'), {mode: 'flat', dur: {touch: 1}, replace: true});
  });
  k.on('skillStart', a => {
    if (a.actor !== p || ar <= 0) return;
    ar--;
    if (isPower(a)) k.self('kuS3a', 'Awareness', P('S3', 3), {dur: {nc: P('S3', 4)}, replace: true});
    else if (a.type === 'serve') sim.oppDebuff('back', 'kuS3s', P('S3', 6));
    else if (a.type === 'receive') k.self('kuS3r', 'Reflex', P('S3', 7), {dur: {nc: sim.cc.hoS3Nc !== false ? 1 : P('S3', 8)}, replace: true});   // rule hoS3Nc: 26053141-43 last 1 net crossing
    else if (a.type === 'block') sim.oppDebuff('front', 'kuS3b', 2);
  });
  k.on('skill', a => {
    if (a.actor !== p || !omni.includes(a.skill)) return;
    const v = (k.has('R4') && a.crit) ? 0 : a.skill.cdLeft;
    for (const o of omni) o.cdLeft = v;
    if (k.has('R4') && a.crit && P('R4', 1)) sim.heal(p, P('R4', 1), 'Korai UR');
    ar += P('S3', 2);
  });
  const fs = k.sk('S4'); if (fs) fs.before = a => { if (p.front) a.bonus.push({ref: 'Power', pct: P('S4', 2)}); };
  // 4.63.284: game data 26055212 lends the counting parts (26055213/14) to the court players every round without ComeOnPlayer,
  // Global and JP alike: Hoshiumi also gains the stacks while he sits on the bench (rule kuR2Bench)
  if (k.has('R2')) k.on('action', a => { if ((p.onCourt || sim.cc.kuR2Bench !== false) && (a.type === 'serve' || a.type === 'block')) k.self('kuR2s', ['Strength', 'Spirit'], P('R2', 1), {max: P('R2', 2)}); });
  // R4 (4.63.104, game files): the numbers are 85 and 10, the builder data had only "10". Awareness and Reflex both become
  // 85 % of their sum at the start of the match (zh: raised to 85 % of the sum of Awareness and Reflex; buff 26055411 sets
  // Awareness to 85 % Awareness + 85 % Reflex, buff 26055415 sets Reflex to that Awareness), and a critical OMNI MOTION
  // restores 10 Stamina besides resetting its cooldown (buff 26055414). Before: +10 on both, no Stamina.
  if (k.has('R4')) k.on('matchStart', () => { const A = p.sec('Awareness'), R = p.sec('Reflex'), t = P('R4', 0) / 100 * (A + R);
    k.self('kuR4a', 'Awareness', t - A); k.self('kuR4r', 'Reflex', t - R); });
};

// ---------------------------------------------------------------- Sachiro Hirugami (UR)
K[2606] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.on('preAction', a => { if (a.actor === p && a.type === 'serve') k.self('hgS1a', 'Awareness', P('S1', 1), {dur: {touch: 1}, replace: true}); });
  k.on('action', a => { if (p.onCourt && a.type === 'block') k.buff(a.actor, 'hgSys', 'Basic', P('S1', 3) + (a.actor === p ? P('S1', 5) : 0), {max: P('S1', 4), add: P('S1', 2)}); });
  k.on('score', () => { for (const q of sim.players) sim.removeBuff(q, 'hgSys'); });
  let ib = 0; sim.immovable = () => ib;   // for his own memory (rule m222606Wall)
  k.on('nc', () => { if (p.onCourt) ib += P('S3', 1); });
  k.on('blockStart', ctx => {
    if (!p.onCourt) return;
    if (ib >= 1) for (const b of ctx.blockers) sim.addPB(b, 'hgS3b', P('S3', 3), {filter: x => x.type === 'block', ref: 'Block', dur: {nc: P('S3', 4)}, stackless: true});
    if (ib >= P('S3', 5)) for (const q of sim.players) k.buff(q, 'hgS3r', 'Receive', P('S3', 6), {dur: {nc: P('S3', 7)}, stackless: true});
    if (ib >= P('S3', 8)) sim.nextSpikeBonus = Math.max(sim.nextSpikeBonus || 0, P('S3', 9));
  });
  k.on('turnEnd', () => {
    const n = p.onCourt ? Math.floor(ib / P('S3', 11)) : 0; ib = 0;
    if (n > 0) for (const q of sim.players) { k.buff(q, 'hgS3t', 'AtkTech', n * P('S3', 12), {dur: {turn: P('S3', 14) + 1}, replace: true}); k.buff(q, 'hgS3d', 'DefTech', n * P('S3', 13), {dur: {turn: P('S3', 14) + 1}, replace: true}); }
  });
  const ih = k.sk('S4'); if (ih) ih.before = a => { if (a.opp && a.opp.sub === 'power') a.bonus.push({ref: 'Block', pct: P('S4', 2)}); };
  if (k.has('R2')) {
    k.on('concede', () => { if (p.onCourt) { ib += P('R2', 2); k.self('hgR2', 'Basic', P('R2', 3), {dur: {nc: P('R2', 4)}, stackless: true}); } });
    k.on('score', () => { if (ih) sim.reduceCd(ih, P('R2', 5)); });
  }
  if (k.has('R4')) {
    k.self('hgR4', 'DefTech', P('R4', 0));
    k.on('oppSpike', () => {
      if (!p.onCourt) return;
      if (hasOppDebuff(sim, 'hgDis')) { if (ih) sim.reduceCd(ih, P('R4', 4)); for (const q of sim.players) k.buff(q, 'hgR4d', 'DefTech', P('R4', 5), {dur: {nc: P('R4', 6)}, stackless: true}); }
      sim.oppDebuff('front', 'hgDis', P('R4', 3));
    });
  }
};

// ---------------------------------------------------------------- Atsumu Miya (UR)
K[2707] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('auS3', 'Set', P('S3', 1));
  let pr = 0; const addPr = n => { pr = Math.min(P('S3', 4), pr + n); };
  // rule auR4From (4.63.333): the extra Set per stack hangs on S3 as a BeforeSkill, the game gives it at every resonance step (one capture)
  const r4Set = k.has('R4') || (p.R || 0) >= (+sim.cc.auR4From || 4);
  k.aura({stat: 'Set', val: () => pr * (P('S3', 3) + (r4Set ? P('R4', 0) : 0)), who: q => q === p});
  k.on('action', a => {
    if (!a.crit && p.onCourt && sim.players.includes(a.actor) && !(a.actor === p && a.type === 'set')) addPr(P('S3', 2));   // 4.63.247: his own touches too
    if (a.actor !== p) return;
    if (a.type !== 'set' || !pr) return;
    const n = pr; pr = 0; const t = a.extra.target;
    if (t) { k.buff(t, 'auS3t', 'AtkTech', n / P('S3', 5) * P('S3', 6), {dur: {nc: P('S3', 8)}, replace: true}); k.buff(t, 'auS3q', 'Quick', n / P('S3', 5) * P('S3', 7), {dur: {nc: P('S3', 8)}, replace: true}); }
    if (k.has('R4')) addPr(P('R4', 1));
  });
  k.on('preAction', a => {
    if (a.actor !== p || a.type !== 'serve') return;
    if (sim.chance(0.5)) a.bonus.push({ref: 'Serve', pct: P('S1', 1)});
    else for (const q of sim.backRow()) k.buff(q, 'auS1', 'Receive', P('S1', 2), {dur: {turn: P('S1', 3)}, stackless: true});
  });
  const dw = k.sk('S4'); let jp = false;
  if (dw) {
    dw.pct = () => (jp ? P('S4', 3) : P('S4', 1));
    dw.before = () => { if (jp) k.self('auS4a', 'Awareness', Math.floor(sim.morale / P('S4', 4)) * P('S4', 5), {dur: {nc: P('S4', 6)}, replace: true}); };
    // 4.63.247: every serve of his switches between float and power (27074211/31), not only the Ultimate
    k.on('action', a => { if (a.actor === p && a.type === 'serve') jp = !jp; });
  }
  if (k.has('R2')) {
    k.self('auR2', 'Strength', P('R2', 0));
    k.on('matchStart', () => { if (p.onCourt) addPr(P('R2', 1)); });
    k.on('subIn', e => { if (e.p === p) addPr(P('R2', 1)); });
  }
  k.note('Annahme: Der Aufschlag trifft in 50 % der Fälle die Schwachstelle.');
};

// ---------------------------------------------------------------- Osamu Miya (UR)
K[2711] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('omS1', 'Quick', P('S1', 1)); k.self('omS3', 'AtkTech', P('S3', 1));
  // rule omS1Enter: S1 reads his Awareness when his first round on the court starts (27111122 = 124.26 and 123.26 at his entry in rally 7
  // and 6): his own value plus the running [Attack Tempo] and [Leading] of Oikawa (SF); only his own value is taken away (27111131)
  let s1Own = 0, s1Off = false;
  const s1 = more => { s1Off = true; if (s1Own > 0) { k.self('omS1a', 'Awareness', -s1Own); k.self('omS1t', 'AtkTech', (s1Own + more) / P('S1', 3) * P('S1', 4)); } };
  k.on('matchStart', () => { s1Own = p.sec('Awareness') - P('S1', 2); if (!sim.cc.omS1Enter || p.onCourt) s1(0); });
  k.on('turnStart', () => { if (sim.cc.omS1Enter && !s1Off && p.onCourt) s1(sim.oiAware ? sim.oiAware() : 0); });
  k.on('subIn', e => { if (sim.cc.omS1Enter && !s1Off && e.p === p && e.pinch) s1(sim.oiAware ? sim.oiAware() : 0); });   // a substitute for the serve comes after turnStart
  const sup = () => hasOppDebuff(sim, 'omSup');
  const ss = k.sk('S2'); if (ss) ss.before = () => { if (sup()) k.self('omS2', 'AtkTech', P('S2', 2), {dur: {nc: P('S2', 3)}, stackless: true}); };
  const fq = k.sk('S4'); if (fq) fq.before = () => { k.self('omS4', 'Quick', P('S4', 2) / 100 * p.sec('AtkTech'), {dur: {nc: P('S4', 3)}, replace: true}); };
  // rule omR2Late: the game adds R2 (27115212) one frame after the power of the spike is worked out, so it is never in it (5 of 5 spikes)
  if (k.has('R2') && !sim.cc.omR2Late) k.on('preAction', a => { if (a.actor === p && isSpike(a) && sup()) a.bonus.push({ref: 'Quick', pct: P('R2', 0)}); });
  k.on('action', a => { if (a.actor === p && (isQuick(a) || a.type === 'serve')) sim.oppDebuff('back', 'omSup', P('S3', 4)); });
  if (k.has('R4')) {
    let left = 0;
    k.on('score', e => { if (e.scorer === p) left = P('R4', 0); });
    k.on('skillStart', a => { if (a.isUlt && left > 0) { left--; k.buff(a.actor, 'omR4', ['AtkTech', 'DefTech'], P('R4', 1), {dur: {touch: 1}, replace: true}); } });
  }
  p.spikeSub = 'quick';
};

})(typeof window !== 'undefined' ? window : globalThis);
