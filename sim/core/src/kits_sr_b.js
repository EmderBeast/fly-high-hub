/* HFH Simulator – kits for SR characters (part B: Nekoma, Date Kogyo, Shiratorizawa, Fukurodani, Johzenji, Inarizaki, Kitagawa Daiichi). */
(function (root) {
'use strict';
const HFH = root.HFH, K = HFH.KITS;
const isSpike = HFH.isSpike, isPower = HFH.isPower, isQuick = HFH.isQuick;
const behind = sim => sim.points.us < sim.points.opp;
const blockType = q => HFH.blockTypes(q);
// "when the other front row players are of Block-type": every other front row player (at least one) is Block-type
const othersBlockType = (sim, p) => { const o = sim.frontRow().filter(q => q !== p); return o.length > 0 && o.every(blockType); };
// bonus power equal to pct % of q's stat st, also when another player performs the action
const powerOf = (a, q, st, pct) => {
  if (a.actor === q) { a.bonus.push({ref: st, pct}); return; }
  const own = a.actor.stat(a.stat); if (own > 0) a.bonus.push({ref: a.stat, pct: pct * q.stat(st) / own});
};

// ---------------------------------------------------------------- Shohei Fukunaga (SR)
K[1306] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S1 (receive) and S4 (power spike): auto-built
  const allRec = () => { const b = sim.backRow(); return b.length > 0 && b.every(q => q.specialty.includes('receive')); };
  k.on('preAction', a => { if (a.actor === p && a.type === 'receive' && allRec()) a.bonus.push({ref: 'Receive', pct: P('S2', 1)}); });
  // S2: the back-row condition is assumed to cover the NORMAL -> PERFECT clause too; this handler runs first so every other kit sees PERFECT
  (sim.handlers.receiveEnd = sim.handlers.receiveEnd || []).unshift({owner: p, fn: e => { if (e.a.actor === p && e.quality === 'GOOD' && allRec()) e.quality = e.a.quality = sim.lastReceiveQ = 'PERFECT'; }});
  k.self('fkuS3', 'Receive', P('S3', 1));
  // R2: opponent receive power is not simulated, recorded as an opponent debuff for that receive
  if (k.has('R2')) k.on('action', a => { if (a.actor === p && isPower(a)) sim.oppDebuff('back', 'fkuR2', 2); });
  if (k.has('R4')) k.on('receiveEnd', e => { if (p.onCourt && e.quality === 'PERFECT') sim.addPB(p, 'fkuR4', P('R4', 0), {filter: isPower, ref: 'Power', dur: {turn: P('R4', 1)}, stackless: true}); });
};

// ---------------------------------------------------------------- So Inuoka (SR)
K[1307] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S1 (quick spike) and S4 (block): auto-built
  k.self('inuS2', 'Block', P('S2', 1));
  k.on('preAction', a => {
    if (!p.onCourt || !behind(sim)) return;
    if (a.type === 'block') a.bonus.push({ref: 'Block', pct: P('S3', 1)});
    if (a.type === 'receive' && a.actor.back) a.bonus.push({ref: 'Receive', pct: P('S3', 2)});
  });
  if (k.has('R2')) k.on('turnStart', () => sim.removeDebuff(p, null));
  const cb = k.sk('S4');
  if (k.has('R4') && cb) {
    // PERFECT touch = critical play, a receive turned PERFECT, or a PERFECT block result without a critical blocker
    const cut = () => sim.reduceCd(cb, P('R4', 0));
    if (sim.cc.perfectReal) k.on('touchEnd', a => { if (a.quality === 'PERFECT') cut(); });
    else {
      k.on('action', a => { if (a.crit) cut(); });
      k.on('receiveEnd', e => { if (e.quality === 'PERFECT' && !e.a.crit) cut(); });
      k.on('blockEnd', e => { if (e.quality === 'PERFECT' && !e.acts.some(x => x.crit)) cut(); });
    }
  }
};

// ---------------------------------------------------------------- Tamahiko Teshiro (SR)
K[1309] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S1 (set): auto-built
  k.self('tshS2', 'Serve', P('S2', 1));
  k.aura({stat: 'Receive', val: P('S3', 1), who: q => q.back, when: () => p.onCourt});
  const cs = k.sk('S4'); if (cs) cs.before = () => k.self('tshS4', 'Awareness', P('S4', 2), {dur: {touch: 1}, replace: true});
  if (k.has('R2')) k.on('preAction', a => { if (a.actor === p && a.type === 'serve' && behind(sim)) a.bonus.push({ref: 'Serve', pct: P('R2', 0)}); });
  if (k.has('R4')) k.on('nc', () => { if (p.onCourt) for (const q of sim.backRow()) k.buff(q, 'tshR4', 'Receive', P('R4', 0), {max: P('R4', 1), dur: {turn: P('R4', 2)}}); });
};

// ---------------------------------------------------------------- Morisuke Yaku (Practice, SR libero)
K[1333] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S4 (receive): auto-built
  k.self('ykpS1', ['Receive', 'Save'], P('S1', 1));
  k.aura({stat: 'Receive', val: P('S2', 1), who: q => q.back, when: () => p.onCourt});
  k.on('preAction', a => {
    if (a.actor !== p) return;
    if (a.type === 'receive' && a.opp && a.opp.sub === 'quick') a.bonus.push({ref: 'Receive', pct: P('S3', 1)});
    if (k.has('R2') && behind(sim)) { if (a.type === 'receive') a.bonus.push({ref: 'Receive', pct: P('R2', 0)}); if (a.type === 'save') a.bonus.push({ref: 'Save', pct: P('R2', 1)}); }
  });
  if (k.has('R4')) {
    // R4: once per turn his BAD receive that would lose the point is kept alive (the teammate's save always succeeds) instead of an opponent free ball; a lost Save is not separate (the engine decides the point before the save)
    let used = -1, keep = null;
    const restore = () => { if (keep != null) { sim.cc.pConcedeOnBad = keep; keep = null; } };
    k.on('receiveBad', e => { if (e.a.actor !== p || e.rescue || used === sim.rally) return; keep = sim.cc.pConcedeOnBad; if (sim.chance(keep)) used = sim.rally; sim.cc.pConcedeOnBad = 0; });
    k.on('preAction', restore); k.on('turnEnd', restore);
  }
};

// ---------------------------------------------------------------- Kenma Kozume (Practice, SR)
K[1335] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S4 (set): auto-built
  // 4.63.247 (13351111 / 13351121): once, for the players in the back row at that moment, until Kenma goes to the front or leaves
  let kzpGot = null, kzpDone = false;
  k.on('turnStart', () => { if (!kzpDone && p.onCourt && p.back) { kzpDone = true; kzpGot = new Set(sim.court().filter(q => q.back)); } if (kzpGot && (!p.onCourt || !p.back)) kzpGot = new Set(); });
  k.aura({stat: 'Receive', val: P('S1', 1), who: q => !!kzpGot && kzpGot.has(q)});
  k.self('kzpS3', 'Set', P('S3', 1));
  let kia = 0;
  const cap = () => (k.has('R2') && p.onCourt ? P('R2', 0) : P('S3', 4));
  // Keep It Alive stays for the match (no duration given), above the normal cap only while he is on court with R2
  k.aura({stat: 'Receive', val: () => Math.min(kia, cap()) * P('S3', 3), who: q => q.onCourt});
  k.on('receiveEnd', e => {
    if (!p.onCourt) return;
    if (k.has('R4') ? e.quality !== 'BAD' : e.quality === 'PERFECT') sim.kzpNext = P('S2', 1);
    if (e.quality === 'PERFECT') kia = Math.min(cap(), kia + P('S3', 2));
  });
  k.on('preAction', a => { if (isSpike(a) && sim.kzpNext) { a.bonus.push({ref: a.stat, pct: sim.kzpNext}); sim.kzpNext = 0; } });
};

// ---------------------------------------------------------------- Lev Haiba (Practice, SR)
K[1341] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S4 (quick spike): auto-built
  k.self('lvpS1', 'Quick', P('S1', 1));
  k.on('nc', () => { if (p.onCourt) k.self('lvpExp', 'Quick', P('S1', 4), {max: P('S1', 5), add: P('S1', 2) + (k.has('R4') ? P('R4', 0) : 0), dur: {turn: P('S1', 3)}, own: k.sim.cc.stackTimers !== false}); });
  const eb = k.sk('S2'); let growth = 0;
  if (eb) { eb.before = a => { if (growth) a.bonus.push({ref: 'Block', pct: P('S2', 3) * growth}); }; eb.after = () => { growth = Math.min(P('S2', 4), growth + P('S2', 2)); }; }
  k.aura({stat: 'Quick', val: P('S3', 1), who: q => q === p && p.front});
  // R2: Enrage only marks the opponent (duration not given: 8 net crossings as in the other Enrage kits)
  if (k.has('R2')) k.on('blockEnd', e => { if (e.res === 'kill' && e.blockers.includes(p)) sim.oppDebuff('front', 'lvpEnrage', 8); });
};

// ---------------------------------------------------------------- Yasushi Kamasaki (SR)
K[1501] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S1 is tagged Active (cd 6) but has no action and passive-like values: modelled as a permanent Quick bonus
  k.self('kmsS1', 'Quick', P('S1', 1));
  // S2 (block): auto-built
  k.on('preAction', a => {
    if (a.type !== 'block') return;
    if (p.front) a.bonus.push({ref: 'Block', pct: P('S3', 1)});
    if (k.has('R4') && p.onCourt) k.buff(a.actor, 'kmsR4', 'Reflex', P('R4', 0), {dur: {touch: 1}, replace: true});
  });
  const ss = k.sk('S4'); if (ss) ss.before = () => k.self('kmsS4', 'Awareness', P('S4', 2), {dur: {touch: 1}, replace: true});
  if (k.has('R2')) k.on('action', a => { if (p.onCourt && a.crit) sim.addMorale(P('R2', 0)); });
};

// ---------------------------------------------------------------- Kaname Moniwa (SR)
K[1502] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S1 (set): auto-built
  k.self('mnwS2', 'Set', P('S2', 1));
  k.on('preAction', a => {
    if (!p.onCourt || a.type !== 'block') return;
    k.buff(a.actor, 'mnwS2r', 'Reflex', P('S2', 2), {dur: {touch: 1}, replace: true});
    a.bonus.push({ref: 'Block', pct: P('S3', 1)});
  });
  const iw = k.sk('S4'); if (iw) iw.before = a => { if (a.opp && a.opp.sub === 'power') a.bonus.push({ref: 'Block', pct: P('S4', 2)}); };
  if (k.has('R2')) k.on('blockEnd', e => { if (p.onCourt && e.quality === 'PERFECT') sim.addMorale(P('R2', 0)); });
  if (k.has('R4')) k.aura({stat: 'Block', val: P('R4', 0), who: q => q.onCourt && blockType(q), when: () => p.onCourt});
};

// ---------------------------------------------------------------- Yutaka Obara (SR)
K[1512] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S2 (receive): auto-built
  k.on('preAction', a => {
    if (a.type !== 'block') return;
    if (p.onCourt) a.bonus.push({ref: 'Block', pct: P('S1', 1)});
    // R4: the Reflex bonus is assumed to last for that block
    if (k.has('R4') && p.front) k.buff(a.actor, 'obrR4', 'Reflex', P('R4', 0), {dur: {touch: 1}, replace: true});
  });
  k.on('blockEnd', e => { if (p.onCourt && e.quality === 'PERFECT') sim.addMorale(P('S3', 1)); });
  const bm = k.sk('S4'); if (bm) bm.before = a => { if (a.opp && a.opp.sub === 'power') a.bonus.push({ref: 'Block', pct: P('S4', 2)}); };
  if (k.has('R2')) k.on('action', a => { if (a.actor === p && a.type === 'block') sim.addMorale(P('R2', 0)); });
};

// ---------------------------------------------------------------- Takehito Sasaya (Practice, SR)
K[1533] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S2 (block) and S4 (power spike): auto-built
  k.self('ssyS1', 'Power', P('S1', 1)); k.self('ssyS1a', 'Awareness', P('S1', 2));
  k.on('preAction', a => {
    if (p.onCourt && a.type === 'block' && a.isSkill) a.bonus.push({ref: 'Block', pct: P('S3', 1)});
    if (k.has('R2') && a.actor === p) sim.removeDebuff(p, null);
  });
  if (k.has('R4')) k.aura({stat: 'Reflex', val: P('R4', 0), who: q => q.onCourt, when: () => p.onCourt});
};

// ---------------------------------------------------------------- Kenji Futakuchi (Practice, SR)
K[1536] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S2 (block): auto-built; S4 (power spike) costs its extra stamina through the auto-built skill
  k.on('preAction', a => {
    if (a.type !== 'block') return;
    if (p.front) a.bonus.push({ref: 'Block', pct: P('S1', 1)});
    if (a.actor !== p) return;
    if (!k.has('R2')) sim.drain(p, P('S3', 1));
    a.bonus.push({ref: 'Block', pct: P('S3', 2)});
    if (k.has('R4') && othersBlockType(sim, p)) a.bonus.push({ref: 'Block', pct: P('R4', 0)});
  });
  const ap = k.sk('S4'); if (ap && k.has('R2')) ap.stamina = 0;
};

// ---------------------------------------------------------------- Takanobu Aone (Practice, SR)
K[1537] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S2 (quick spike): auto-built. Opponent stamina is not simulated: the reductions are only recorded
  const oppStam = n => { sim.opp.staminaLost = (sim.opp.staminaLost || 0) + n; };
  k.self('aopS1', 'Block', P('S1', 1));
  k.on('blockEnd', e => { if (e.quality === 'PERFECT' && e.blockers.includes(p)) oppStam(P('S1', 2)); });
  k.aura({stat: 'Block', val: P('S3', 1), who: q => q === p && p.onCourt && sim.frontRow().some(x => x !== p && blockType(x))});
  const vw = k.sk('S4'); if (vw && k.has('R4')) vw.before = a => { if (a.opp && a.opp.sub === 'power') a.bonus.push({ref: 'Block', pct: P('R4', 0)}); };
  if (k.has('R2')) k.on('action', a => { if (a.actor === p && a.type === 'block') oppStam(P('R2', 0)); });
};

// ---------------------------------------------------------------- Kanji Koganegawa (Practice, SR)
K[1557] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.on('blockEnd', e => { if (e.quality === 'PERFECT' && e.blockers.includes(p)) sim.kgpNextBlock = P('S1', 1); });
  k.on('preAction', a => {
    if (a.type === 'block' && sim.kgpNextBlock) { a.bonus.push({ref: 'Block', pct: sim.kgpNextBlock}); sim.kgpNextBlock = 0; }
    if (isSpike(a) && sim.kgpNextSpike) { a.bonus.push({ref: a.stat, pct: sim.kgpNextSpike}); sim.kgpNextSpike = 0; }
    if (k.has('R4') && a.type === 'block' && sim.players.includes(a.actor) && blockType(a.actor) && a.opp && a.opp.sub === 'power')   /* 4.63.247: from the bench too (15575411) */ a.bonus.push({ref: 'Block', pct: P('R4', 0)});
  });
  // S2: the Set bonus is gained when SHORT SET is cast and kept for the match (no duration given, not stacking)
  const ss = k.sk('S2');
  k.on('turnStart', () => { if (p.onCourt) k.self('kgpS2', 'Set', P('S2', 1), {stackless: true}); });   // 4.63.247: 15571111 RoundStart & ComeOnPlayer
  if (ss) { ss.before = () => {}; if (k.has('R2')) ss.after = () => { sim.kgpNextSpike = P('R2', 0); }; }
  k.aura({stat: 'Block', val: P('S3', 1), who: q => q.front, when: () => p.front});   // 4.63.247: whole front row (15573111)
  const ab = k.sk('S4'); if (ab) ab.before = a => { if (othersBlockType(sim, p)) a.bonus.push({ref: 'Block', pct: P('S4', 2)}); };
};

// ---------------------------------------------------------------- Taichi Kawanishi (SR)
K[1612] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S2 (quick spike): auto-built
  k.self('kwnS1', 'Block', P('S1', 1));
  k.on('preAction', a => {
    if (a.actor !== p || a.type !== 'block') return;
    if (a.opp && a.opp.sub === 'quick') k.self('kwnS3', 'Reflex', P('S3', 1), {dur: {touch: 1}, replace: true});
    if (k.has('R4')) k.self('kwnR4', 'Reflex', P('R4', 0), {dur: {touch: 1}, replace: true});
  });
  const am = k.sk('S4'); if (am && k.has('R2')) sim.addCdMod(am, -P('R2', 0), 'Kawanishi R2');
};

// ---------------------------------------------------------------- Yamato Sarukui (SR)
K[1703] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S2 (receive) and S4 (power spike): auto-built
  k.self('srkS1', 'Receive', P('S1', 1));
  k.on('preAction', a => { if (a.actor === p && a.type === 'receive' && a.opp && a.opp.sub === 'power') a.bonus.push({ref: 'Receive', pct: P('S1', 2)}); });
  k.aura({stat: 'Receive', val: P('S3', 1), who: q => q === p && behind(sim)});
  k.aura({stat: 'Power', val: P('S3', 1), who: q => q === p && behind(sim)});
  if (k.has('R2')) {
    k.self('srkR2', 'Power', P('R2', 0));
    // the engine takes one awakening touch after the action: add it back beforehand
    const us = k.sk('S4'); if (us) us.before = () => { if (sim.awakening > 0 && !sim.permanentAwakening) sim.awakening++; };
  }
  if (k.has('R4')) k.on('action', a => { if (a.actor === p && isSpike(a)) for (const q of sim.players) k.buff(q, 'srkR4', 'Reflex', P('R4', 0), {dur: {nc: P('R4', 1)}, stackless: true}); });
};

// ---------------------------------------------------------------- Takeharu Futamata (SR)
K[2203] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S2 (serve) and S4 (set): auto-built
  k.self('fmtS1', 'Set', P('S1', 1));
  k.on('receiveEnd', e => {
    if (e.quality === 'BAD') return;
    if (p.onCourt) sim.fmtNextSet = true;
    if (k.has('R4')) sim.fmtCrit = true;
  });
  k.on('preAction', a => {
    if (a.type === 'set' && sim.fmtNextSet) { sim.fmtNextSet = false; powerOf(a, p, 'Set', P('S3', 1)); }
    // R4: the next setter after the receive (a dump also uses the chance up)
    if ((a.type === 'set' || a.type === 'dump') && sim.fmtCrit) { sim.fmtCrit = false; if (a.actor === p && a.type === 'set') a.forceCrit = true; }
    if (isPower(a) && sim.fmtNextPow) { a.bonus.push({ref: 'Power', pct: sim.fmtNextPow}); sim.fmtNextPow = 0; }
  });
  if (k.has('R2')) k.on('action', a => { if (a.actor === p && a.type === 'set') sim.fmtNextPow = P('R2', 0); });
};

// ---------------------------------------------------------------- Katsumichi Higashiyama (SR)
K[2204] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S2 (receive) and S4 (power spike): auto-built
  k.on('receiveEnd', e => { if (p.onCourt && e.quality !== 'BAD') for (const q of sim.frontRow()) k.buff(q, 'hgyS1', 'Power', P('S1', 1), {dur: {turn: P('S1', 2)}, stackless: true}); });
  // 4.63.247: receive and save power (Type 6), not the stat
  k.on('action', a => { if (a.actor === p && isSpike(a)) for (const q of sim.backRow()) sim.addPB(q, 'hgyS3', P('S3', 1), {filter: x => x.type === 'receive' || x.type === 'save', ref: null, dur: {nc: P('S3', 2)}, stackless: true}); });
  if (k.has('R2')) {
    k.on('skill', a => { if (a.actor === p && isSpike(a)) sim.addMorale(P('R2', 0)); });
    k.on('spikeResult', e => { if (e.scored && e.a.actor === p && e.a.isSkill) sim.addMorale(P('R2', 1)); });
  }
  if (k.has('R4')) {
    k.on('matchStart', () => { if (p.starter) sim.hgyNoLoss = P('R4', 0); });
    k.on('preAction', a => { if (a.type === 'receive' && sim.hgyNoLoss > 0) { sim.hgyNoLoss--; a.extra.noLoss = true; } });
  }
};

// ---------------------------------------------------------------- Ren Omimi (SR)
K[2702] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S4 (block): auto-built
  k.self('ommS1', 'Block', P('S1', 1));
  k.on('action', a => {
    if (a.actor !== p || a.type !== 'block') return;
    sim.heal(p, P('S2', 1), 'Omimi S2'); k.self('ommS2', 'Block', P('S2', 2), {max: P('S2', 3)});
    if (k.has('R4') && !p.st.omR4) { p.st.omR4 = true; sim.addMorale(P('R4', 0)); }   // 4.63.247: once per set (27025411)
  });
  k.self('ommS3', 'Reflex', P('S3', 1));
  // S3: registered at match start so the cut also removes the Reflex that other kits give to blockers
  k.on('matchStart', () => k.on('preAction', a => {
    if (a.actor !== p || a.type !== 'block') return;
    const cut = p.sec('Reflex') - P('S3', 2); if (cut <= 0) return;
    k.self('ommS3r', 'Reflex', -cut, {dur: {touch: 1}, replace: true});
    k.self('ommS3d', 'DefTech', cut / P('S3', 3) * P('S3', 4), {dur: {nc: P('S3', 5)}, replace: true});
  }));
  if (k.has('R2')) k.self('ommR2', 'Reflex', P('R2', 0));
};

// ---------------------------------------------------------------- Tobio Kageyama (Kitagawa Daiichi, SR)
K[3202] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S4 (jump serve): auto-built
  k.aura({stat: 'PowerQuick', val: P('S1', 1), who: q => q.onCourt, when: () => p.onCourt});
  // S2: the extra stamina is paid by the spiker, not by Kageyama
  const gs = k.sk('S2'); if (gs) gs.stamina = 0;
  k.self('kkdS3', 'Set', P('S3', 1));
  k.on('preAction', a => {
    if (!isSpike(a)) return;
    if (gs && sim.pendingSet && sim.pendingSet.skill === gs) { if (!k.has('R4')) sim.drain(a.actor, P('S2', 2)); a.bonus.push({ref: a.stat, pct: P('S2', 3)}); }
    if (p.onCourt && isQuick(a)) a.bonus.push({ref: 'Quick', pct: P('S3', 2)});
  });
  if (k.has('R2')) k.aura({stat: 'Awareness', val: P('R2', 0), who: q => q.onCourt && q.specialty.includes('quick'), when: () => p.onCourt});
};

})(typeof window !== 'undefined' ? window : globalThis);
