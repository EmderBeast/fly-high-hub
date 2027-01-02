/* HFH Simulator – kits for Global SP characters. */
(function (root) {
'use strict';
const HFH = root.HFH, K = HFH.KITS;
const isSpike = HFH.isSpike, isPower = HFH.isPower, isQuick = HFH.isQuick;
const DEF = {block: true, receive: true, save: true};

// ---------------------------------------------------------------- Shoyo Hinata (Sakura)
K[5001] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.aura({stat: 'DefTech', val: P('S1', 1), who: q => q.front, when: () => p.onCourt});
  k.on('action', a => { if (a.actor === p && a.crit) k.self('hsS1', 'AtkTech', P('S1', 2), {max: P('S1', 3)}); });
  const sl = k.sk('S2'); if (sl) sl.after = () => { for (const q of sim.players) k.buff(q, 'hsSL', 'Basic', P('S2', 2), {dur: {nc: P('S2', 3)}, stackless: true}); };
  k.aura({stat: 'DefTech', val: P('S3', 1), who: q => q.back, when: () => p.back});
  k.on('receiveEnd', e => { if (e.quality !== 'BAD') k.self('hsS3q', 'Quick', P('S3', 2), {dur: {nc: P('S3', 3)}, stackless: true}); if (e.a.crit && !e.free) p.st.hsAw = true; });   // the crit part not with a free ball (50013151/161, 0 of 67), but with a lost receive too (45 of 98, after a PERFECT one 102 of 284)
  k.on('preAction', a => { if (a.actor === p && isQuick(a) && p.st.hsAw) { p.st.hsAw = false; k.self('hsS3a', 'Awareness', P('S3', 4), {dur: {touch: 1}, stackless: true}); } });
  const ss = k.sk('S4'); if (ss) ss.before = a => { (a.critBonus = a.critBonus || []).push({ref: 'Quick', pct: P('S4', 2)}); };
  if (k.has('R2')) { k.self('hsR2', 'AtkTech', P('R2', 0)); k.on('action', a => { if (a.actor === p && isQuick(a) && a.crit) { a.extra.ignoreBlock = true; sim.oppDebuff('all', 'hsR2', P('R2', 2)); } }); }
  if (k.has('R4')) {
    k.self('hsR4', 'Strength', P('R4', 0));
    k.on('matchStart', () => { const aw = p.sec('Awareness'); if (aw > 0) { k.self('hsR4a', 'Awareness', -aw); k.self('hsR4s', 'Strength', aw / P('R4', 2) * P('R4', 3)); } });
    k.on('preAction', a => { if (a.actor === p && isQuick(a)) a.critStr = (a.critStr || 0) + Math.min(P('R4', 5), P('R4', 4) / 100 * Math.max(0, p.sec('Awareness'))); });
  }
};

// ---------------------------------------------------------------- Kenma Kozume (Sakura)
K[5003] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.aura({stat: 'Reflex', val: P('S1', 1), who: () => true, when: () => p.onCourt});
  k.aura({stat: 'Reflex', val: () => Math.min(sim.keFortMax || P('S1', 4), sim.keFort || 0) * P('S1', 3), who: () => true});
  const fort = n => { sim.keFort = Math.min(sim.keFortMax || P('S1', 4), (sim.keFort || 0) + n); }; // keFortMax: bond Sakura
  p.st.fort = fort;
  k.on('receiveEnd', e => { if (p.onCourt) fort(P('S1', 2) + (e.quality !== 'BAD' ? P('S1', 5) : 0)); });
  k.on('action', a => { if (p.onCourt && a.type === 'save') fort(P('S1', 2) + P('S1', 5)); });
  const ht = k.sk('S2'); if (ht) ht.after = a => { const t = a.extra.target; if (t && t.back) sim.addPB(t, 'keHT', P('S2', 2), {filter: isSpike, ref: null, dur: {touch: 1}, stackless: true}); };
  k.on('preAction', a => { if (a.actor === p && (a.type === 'set' || a.type === 'dump')) k.self('keS3', 'Awareness', P('S3', 1) / 100 * p.sec('Reflex'), {dur: {touch: 1}, replace: true}); });
  if (k.has('R2')) k.on('action', a => { if (a.actor === p && (a.type === 'set' || a.type === 'dump')) sim.keNextStr = Math.min(P('R2', 1), P('R2', 0) / 100 * p.sec('Reflex')); });
  k.on('preAction', a => { if ((isSpike(a) || a.type === 'dump') && a.actor !== p && sim.keNextStr) { a.critStr = (a.critStr || 0) + sim.keNextStr; sim.keNextStr = 0; } });
  if (k.has('R4')) k.on('concede', () => { if (p.onCourt) fort(P('R4', 5)); });
};

// ---------------------------------------------------------------- Ryunosuke Tanaka (Sakura)
K[5004] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('tsaS1', ['Receive', 'Power'], P('S1', 1));
  let tense = false, reduces = 0, rpUsed = 0, firstSpikeRound = true;
  const tenseHit = () => { if (tense) { reduces++; sim.oppDebuff('front', 'taTense', 4); } };
  k.on('turnStart', () => { firstSpikeRound = true; });
  k.on(HFH.touchEvt(sim), a => {
    if (HFH.isPerfect(sim, a) && a.actor.side !== 'opp') tenseHit();
    if (k.has('R4') && HFH.isPerfect(sim, a)) k.self('tsaR4', 'Strength', P('R4', 1), {max: P('R4', 2) / P('R4', 1)});
  });
  if (k.has('R2')) {
    k.on('oppReceive', e => { if (!e.perfect && (p.onCourt || k.has('R4'))) tenseHit(); });
    let dbs = 0; const orig = sim.oppDebuff.bind(sim);
    sim.oppDebuff = (...a) => { orig(...a); dbs = Math.min(P('R2', 4) / P('R2', 3), dbs + 1); };
    k.aura({stat: 'Awareness', val: () => dbs * P('R2', 3), who: q => q === p}); k.aura({stat: 'Reflex', val: () => dbs * P('R2', 3), who: q => q === p});
  }
  const rp = k.sk('S2'); if (rp) rp.before = a => { if (tense) { a.bonus.push({ref: 'Receive', pct: P('S2', 2)}); if (rpUsed < P('S2', 3)) { rpUsed++; HFH.forcePerfect(sim, a); } } };
  k.on('preAction', a => { if (a.actor === p && isSpike(a) && HFH.isPerfect(sim, sim.pendingSet)) { a.bonus.push({ref: 'Power', pct: P('S3', 1)}); a.forceCrit = true; } });
  const us = k.sk('S4');
  if (us) {
    us.before = a => { if (firstSpikeRound) a.bonus.push({ref: 'Power', pct: P('S4', 2)}); if (reduces > P('S4', 3)) a.bonus.push({ref: 'Power', pct: P('S4', 4)}); };
    us.after = () => { tense = true; tenseHit(); };
  }
  k.on('action', a => { if (a.actor === p && isSpike(a)) firstSpikeRound = false; });
};

// ---------------------------------------------------------------- Taketora Yamamoto (Sakura)
K[5005] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('yaS1', ['Receive', 'Power'], P('S1', 1));
  const G = 'yaGrit'; const grit = () => sim.stacks(p, G);
  const addG = n => { k.self(G, 'Basic', P('S1', 3), {max: P('S1', 4), add: n}); if (n > 0 && p.st.onGrit) p.st.onGrit(n); }; // onGrit: bond Grit and Competitive
  let perfectThisRound = 0, nextCrit = false;
  k.on('turnStart', () => { perfectThisRound = 0; });
  k.on(HFH.touchEvt(sim), a => {
    if (!p.onCourt) return;
    const perfect = HFH.isPerfect(sim, a);
    // rule perfectReal: a BAD touch gives no stack (game data 50051211 TouchBallEvaluate not 0)
    if (!sim.cc.perfectReal || a.quality !== 'BAD') addG(P('S1', 2) + (k.has('R2') && perfect ? P('R2', 1) : 0));
    if (perfect) { perfectThisRound++; k.self('yaS1a', 'Awareness', P('S1', 5), {max: P('S1', 6)}); }
    if (k.has('R2') && isSpike(a) && a.isSkill && perfect) p.st.yaNext = P('R2', 0);
    if (k.has('R4') && perfect) { sim.addPB(p, 'yaR4r', P('R4', 0), {filter: x => x.type === 'receive', ref: 'Receive', max: P('R4', 2) / P('R4', 0), dur: {turn: P('R4', 3)}}); sim.addPB(p, 'yaR4s', P('R4', 1), {filter: isSpike, ref: 'Power', max: P('R4', 2) / P('R4', 1), dur: {turn: P('R4', 3)}}); }
  });
  const ir = k.sk('S2'); if (ir) ir.before = a => { a.bonus.push({ref: 'Receive', pct: P('S2', 2) * grit()}); if (grit() >= P('S2', 3)) HFH.forcePerfect(sim, a); };
  k.on('preAction', a => {
    if (a.actor !== p) return;
    // 4.63.323: in Global the sure critical receive only comes when he receives an attack (buff 50053311, action 7), not a serve
    if ((isSpike(a) || (a.type === 'receive' && !(a.serveReceive && sim.cc.glYamS3 && !sim.debJp))) && nextCrit) { a.forceCrit = true; if (isSpike(a)) nextCrit = false; }
    if (isSpike(a)) {
      const g = grit();
      if (g >= P('S3', 3)) sim.oppDebuff('all', 'yaS3', P('S3', 5));
      if (g >= P('S3', 6)) nextCrit = true;
      if (g >= P('S3', 7)) k.self('yaS3s', 'Strength', P('S3', 8), {dur: {turn: P('S3', 9)}, stackless: true});
      if (p.st.yaNext) { a.bonus.push({ref: 'Power', pct: p.st.yaNext}); p.st.yaNext = 0; }
    }
  });
  const ns = k.sk('S4');
  if (ns) {
    ns.before = a => {
      const g = grit();
      k.self('yaS3p', 'Power', Math.min(P('S3', 2), P('S3', 1) * g), {dur: {touch: 1}, replace: true});
      if (perfectThisRound >= P('S4', 5)) a.bonus.push({ref: 'Power', pct: P('S4', 6)});
    };
    ns.after = () => { const g = grit(); sim.removeBuff(p, G); k.self('yaNS', ['AtkTech', 'DefTech'], Math.min(P('S4', 3), P('S4', 2) * g), {dur: {turn: P('S4', 4)}, replace: true}); if (k.has('R4')) addG(P('R4', 4)); };
  }
};

// ---------------------------------------------------------------- Yu Nishinoya (After-School)
K[5101] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('noS1r', 'Reflex', P('S1', 1)); k.self('noS1v', 'Receive', P('S1', 2));
  const both = k.has('R2');
  k.on('oppSpike', e => { if (e.crit) k.self('noS1x', 'Reflex', P('S1', 3), {max: P('S1', 4), dur: {nc: P('S1', 5)}}); });
  if (both) k.on('action', a => { if (a.crit) k.self('noS1x', 'Reflex', P('S1', 3), {max: P('S1', 4), dur: {nc: P('S1', 5)}}); });
  const as = k.sk('S2'); if (as) as.after = () => { k.self('noAS', 'Awareness', P('S2', 2) / 100 * p.sec('Reflex'), {dur: {nc: P('S2', 3)}, replace: true}); for (const q of sim.players) for (const s of q.skills) if (s.type === 'set') sim.reduceCd(s, P('S2', 4)); };
  k.self('noS3', 'Spirit', P('S3', 1));
  const ks = k.sk('S4');
  if (ks && both) ks.baseCd = P('R2', 0);
  k.on('action', a => { if (a.crit && ks) sim.reduceCd(ks, P('S3', 2)); });
  if (both) k.on('oppSpike', e => { if (e.crit && ks) sim.reduceCd(ks, P('S3', 2)); });
  let ultsThisRound = 0;
  k.on('turnStart', () => { ultsThisRound = 0; });
  k.on('skillStart', a => { if (!a.isUlt) return; if (a.actor === p && ultsThisRound > 0) k.self('noS3s', 'Spirit', P('S3', 3), {max: P('S3', 4), dur: {turn: P('S3', 5)}, own: k.sim.cc.stackTimers !== false}); ultsThisRound++; });
  if (ks) ks.after = () => { k.self('noKS', 'Receive', P('S4', 2), {dur: {nc: P('S4', 4)}, stackless: true}); k.self('noKS2', 'Reflex', P('S4', 3), {dur: {nc: P('S4', 4)}, stackless: true}); };
  if (k.has('R4')) {
    k.aura({stat: 'Reflex', val: P('R4', 0), who: () => true, when: () => p.onCourt});
    k.on('preAction', a => { if (a.actor === p && a.type === 'receive' && a.opp && a.opp.sub === 'power') a.bonus.push({ref: 'Receive', pct: P('R4', 1)}); });
    k.on('receiveEnd', e => { if (e.a.actor === p && !e.free && e.quality !== 'BAD') sim.noNextSpikeCd = P('R4', 2); });   // 51015431 SelfFormulaIsCatch: not a free ball (0 of 6)
    k.on('skill', a => { if (isSpike(a) && sim.noNextSpikeCd) { sim.reduceCd(a.skill, sim.noNextSpikeCd); sim.noNextSpikeCd = 0; } });
  }
};

// ---------------------------------------------------------------- Kotaro Bokuto (Blazing Beach)
K[5201] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('bbS1', 'Power', P('S1', 1));
  const U = 'bbUWS';
  let uws = 0; const addU = n => { uws = Math.min(P('S1', 6), uws + n); };
  k.aura({stat: 'Basic', val: () => uws * P('S1', 5), who: () => true});
  // morale conversion while on court
  const origAdd = sim.addMorale.bind(sim); let own = false, carry = 0;
  sim.addMorale = n => {
    if (p.onCourt && !own && n > 0) { carry += n * P('S1', 2) / 100; while (P('S1', 3) > 0 && carry >= P('S1', 3)) { carry -= P('S1', 3); addU(P('S1', 4)); } const left = n * (1 - P('S1', 2) / 100); if (left > 0) origAdd(left); return; }
    origAdd(n);
  };
  k.on('turnEnd', () => { if (p.onCourt) { own = true; sim.addMorale(P('S1', 7)); own = false; addU(P('S1', 8)); } });
  k.on('awaken', () => { if (p.onCourt) { sim.awakenPctOverride = P('S1', 9); sim.awakening = P('S1', 10); } });
  k.on('awakenEnd', () => { sim.awakenPctOverride = null; if (p.onCourt) { own = true; sim.addMorale(P('S3', 9)); own = false; if (k.has('R4')) addU(P('R4', 0)); } fired = false; });
  const jd = k.sk('S2'); if (jd) jd.after = () => addU(P('S2', 2));
  // S3 states
  let fired = false, unstable = true;
  // [Fired Up] ends with his next attack Ult or with the awakening (p.st.firedUp for the memory of Akaashi BB, rule m235202Fire)
  k.on('awaken', () => { fired = true; unstable = false; p.st.firedUp = true; });
  k.on('action', a => { if (a.actor === p && a.isUlt && isSpike(a)) p.st.firedUp = false; });
  k.on('awakenEnd', () => { p.st.firedUp = false; });
  const ms = k.sk('S4');
  if (ms) ms.cond = () => !unstable;
  k.on('skillStart', a => {
    if (a.actor !== p || !a.isUlt) return;
    if (fired) { k.self('bbS3p', 'Power', Math.min(P('S3', 2), uws * P('S3', 1)), {dur: {nc: P('S3', 3)}, replace: true}); sim.addPB(p, 'bbS3s', Math.min(P('S3', 5), uws * P('S3', 4)), {filter: isSpike, ref: 'Power', dur: {nc: P('S3', 6)}, replace: true, stackless: true}); unstable = true; }
    if (k.has('R2')) a.critStr = (a.critStr || 0) + Math.min(P('R2', 3), P('R2', 2) / 100 * p.sec('Awareness'));
  });
  k.on('preAction', a => { if (a.actor === p && isSpike(a) && unstable) a.bonus.push({ref: 'Power', pct: P('S3', 7)}); });
  k.on('action', a => { if (a.actor === p && isSpike(a) && unstable) addU(P('S3', 8)); });
  if (ms) ms.after = () => k.self('bbMS', 'AtkTech', Math.min(P('S4', 3), uws * P('S4', 2)), {dur: {nc: P('S4', 4)}, replace: true});
  if (k.has('R2')) k.aura({stat: 'Awareness', val: () => Math.min(P('R2', 1), uws * P('R2', 0)), who: q => q === p});
  if (k.has('R4')) k.aura({stat: 'Strength', val: () => fired ? Math.min(P('R4', 2), uws * P('R4', 1)) : 0, who: q => q === p});
};

// ---------------------------------------------------------------- Keiji Akaashi (Blazing Beach)
K[5202] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('akS1', 'Set', P('S1', 1));
  let ca = 0, lastMg = 0, caGained = 0;
  const syncCA = () => { const mg = sim.moraleGained || 0; const n = Math.floor((mg - lastMg) / P('S1', 2)); if (n > 0) { lastMg += n * P('S1', 2); ca = Math.min(P('S1', 5), ca + n * P('S1', 3)); caGained += n * P('S1', 3); } };
  k.aura({stat: 'Set', val: () => ca * P('S1', 4), who: q => q === p});
  k.on('preAction', a => {
    syncCA();
    if (a.actor !== p) return;
    if (!sim.isAwakened() && ca > 0) { k.self('akS1a', 'Awareness', Math.min(P('S1', 8), Math.floor(ca / P('S1', 6)) * P('S1', 7)), {dur: {nc: P('S1', 9)}, replace: true}); ca = 0; }
    if (sim.isAwakened() && ca >= P('S3', 1)) { ca -= P('S3', 1); k.self('akS3a', 'Awareness', P('S3', 2), {dur: {nc: P('S3', 3)}, stackless: true}); }
  });
  k.on('action', a => {
    if (a.actor !== p) return;
    if (a.type === 'set' && a.crit && a.extra.target) { const t = a.extra.target; const v = Math.min(P('S3', 5), P('S3', 4) / 100 * p.sec('Awareness')) + (t.spikeSub === 'power' ? Math.min(P('S3', 7), P('S3', 6) / 100 * p.sec('Awareness')) : 0); k.buff(t, 'akS3t', 'Awareness', v, {dur: {touch: 1}, replace: true}); }
  });
  const rt = k.sk('S2');
  if (rt) rt.after = a => {
    p.st.akNextUlt = true;
    const t = a.extra.target; if (t) { k.buff(t, 'akS3p', 'Power', Math.min(P('S3', 10), ca * P('S3', 9)), {dur: {touch: 1}, replace: true}); if (k.has('R4')) k.buff(t, 'akR4s', 'Strength', Math.min(P('R4', 3), ca * P('R4', 2)) + (t.spikeSub === 'power' ? Math.min(P('R4', 6), ca * P('R4', 5)) : 0), {dur: {nc: P('R4', 4)}, replace: true}); }
  };
  k.on('skillStart', a => { if (a.actor === p && a.isUlt && p.st.akNextUlt) { p.st.akNextUlt = false; k.self('akRT', 'Set', P('S2', 2), {dur: {nc: P('S2', 3)}, stackless: true}); } });
  const db = k.sk('S4');
  if (db) {
    db.before = a => { if (k.has('R4')) a.bonus.push({ref: 'Set', pct: Math.min(P('R4', 10), caGained * P('R4', 9))}); };
    db.after = a => { if (a.crit) { if (rt) sim.reduceCd(rt, P('S4', 3)); ca = Math.min(P('S1', 5), ca + P('S4', 4)); caGained += P('S4', 4); } };
  }
  if (k.has('R2')) {
    k.self('akR2', 'Strength', P('R2', 0));
    k.on('turnEnd', () => { if (p.onCourt) sim.addMorale(P('R2', 1)); });
    k.aura({stat: 'Receive', val: P('R2', 2), who: () => true, when: () => p.onCourt && !sim.isAwakened()});
    k.aura({stat: 'Block', val: P('R2', 2), who: () => true, when: () => p.onCourt && !sim.isAwakened()});
  }
};


// ---------------------------------------------------------------- Hitoshi Ginjima (Cleanup)
K[5504] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('giS1', 'Power', P('S1', 1));
  k.on('oppReceive', () => { if (p.onCourt) sim.addPB(p, 'giS1pb', P('S1', 2), {filter: isSpike, ref: 'Power', max: P('S1', 3)}); });
  const pd = k.sk('S2'); if (pd) pd.after = () => { p.st.giNext = true; };
  const nFirst = k.has('R4') ? P('R4', 2) : P('S3', 3);
  let spikes = 0, sideSpikeUlts = 0;
  k.on('preAction', a => {
    if (a.actor !== p || !isSpike(a)) return;
    k.self('giS3q', 'Power', Math.min(P('S3', 2), P('S3', 1) / 100 * p.stat('Quick')), {mode: 'flat', dur: {touch: 1}, replace: true});
    if (spikes < nFirst) {
      sim.removeBuff(p, 'giS3a'); const aw = p.sec('Awareness');
      k.self('giS3a', 'Awareness', Math.max(0, P('S3', 4) - aw), {dur: {nc: P('S3', 6)}, replace: true});
      k.self('giS3s', 'Strength', P('S3', 5), {dur: {nc: P('S3', 6)}, stackless: true});
    }
    if (a.isUlt && sideSpikeUlts === P('S3', 7) - 1) k.self('giS3u', 'Power', P('S3', 8), {dur: {nc: P('S3', 9)}, stackless: true});
    if (p.st.giNext) { a.bonus.push({ref: 'Power', pct: P('S2', 2)}); p.st.giNext = false; }
    if (k.has('R2')) (a.critBonus = a.critBonus || []).push({ref: 'Power', pct: P('R2', 0)});
  });
  k.on('action', a => { if (a.actor === p && isSpike(a)) { spikes++; if (k.has('R4')) sim.nextSpikeBonus = (sim.nextSpikeBonus || 0) + P('R4', 3); } });
  k.on('ult', a => { if (isSpike(a)) sideSpikeUlts++; });
  const tts = k.sk('S4');
  if (tts) { if (k.has('R4')) tts.baseCd = P('R4', 0); tts.before = a => { if (sim.counter) a.techAdd = (a.techAdd || 0) + P('S4', 3); }; }
};

// ---------------------------------------------------------------- Satori Tendo (Winter Break)
K[5601] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('teS1', 'Block', P('S1', 1));
  p.st.defAw = true; // uses Awareness for defensive crits
  k.on('matchStart', () => {
    const r = p.sec('Reflex'), cut = r - P('S1', 2);
    if (cut > 0) { k.self('teS1r', 'Reflex', -cut); k.self('teS1s', 'Spirit', cut / P('S1', 3) * P('S1', 4)); }
    k.self('teS3a', 'Awareness', P('S3', 1));
  });
  const so = k.sk('S2'); if (so) so.after = a => { if (a.power > P('S2', 2) / 100 * p.stat('Quick')) k.self('teS2', 'Quick', P('S2', 3), {dur: {nc: P('S2', 4)}, stackless: true}); };
  k.on('preAction', a => {
    if (a.actor !== p) return;
    (a.critBonus = a.critBonus || []).push({pct: P('S3', 5)});
    (a.nonCritBonus = a.nonCritBonus || []).push({pct: -P('S3', 6)});
  });
  k.on('action', a => { if (a.actor === p && a.crit) { k.self('teS3c', 'Awareness', -P('S3', 2), {max: P('S3', 4)}); k.self('teS3b', 'Block', P('S3', 3), {max: P('S3', 4)}); } });
  // S3 [Multiplicative Effect]: only while he is on the court, although the text names no condition (a test in the game, 02.11.2026)
  k.on('ult', a => {
    if (!p.onCourt) return;
    const q = a.actor;
    k.buff(q, 'teME', 'Basic', 0, {max: 99, add: P('S3', 7)});
    if (sim.stacks(q, 'teME') >= P('S3', 8)) { sim.removeBuff(q, 'teME'); k.buff(q, 'teMEx', ['AtkTech', 'DefTech'], P('S3', 9), {dur: {turn: P('S3', 10)}, stackless: true}); sim.addMorale(P('S3', 11)); }
    if (k.has('R4')) sim.teR4 = Math.min(P('R4', 1), (sim.teR4 || 0) + P('R4', 0));
  });
  const tb = k.sk('S4'); let casts = 0;
  // rule debuffSrv (4.63.321): in a match with the JP debuff marks the longer cooldown is a debuff on him (buff 56014122, type 5, up
  // to 20 stacks); what removes debuffs takes stacks of it and the cooldown gets shorter again. The Block bonus per use stays
  const cdJp = sim.debJp && sim.cc.debuffSrv && !!HFH.DEBUFF_JP.teS4d; let cdSt = 0;
  if (tb) { tb.before = a => { if (casts) a.bonus.push({ref: 'Block', pct: P('S4', 2) * casts}); }; tb.after = () => { casts++; sim.addCdMod(tb, P('S4', 3), 'teS4'); if (cdJp) { sim.addDebuff(p, 'teS4d', 'Basic', 0, {max: 20, add: 1}); cdSt = sim.stacks(p, 'teS4d'); } }; }
  if (tb && cdJp) k.on('debuffLost', e => {
    if (e.p !== p) return; const now = sim.stacks(p, 'teS4d');
    for (let i = now; i < cdSt; i++) { const j = tb.cdMods.findIndex(m => m.src === 'teS4'); if (j >= 0) tb.cdMods.splice(j, 1); }
    cdSt = now;
  });
  if (k.has('R2')) { k.self('teR2', 'Awareness', P('R2', 0)); k.aura({stat: 'Spirit', val: () => Math.min(P('R2', 2), P('R2', 1) / 100 * p.sec('Strength')), who: q => q === p}); }
  if (k.has('R4')) {
    k.aura({stat: 'Basic', val: () => sim.teR4 || 0, who: q => q.onCourt});
    let left = false;
    k.on('subOut', e => { if (e.p === p && !left) { left = true; k.buff(e.by, 'teR4d', 'DefTech', P('R4', 3), {dur: {turn: P('R4', 4)}, stackless: true}); sim.teSafe = P('R4', 5); } });
    k.on('preAction', a => { if (a.type === 'receive' && sim.teSafe > 0) { sim.teSafe--; a.forceCrit = true; a.extra.noLoss = true; } });
  }
};

// ---------------------------------------------------------------- Atsumu Miya (Winter Break)
K[5602] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('amS1', ['Set', 'Serve'], P('S1', 1));
  const hasFA = q => sim.stacks(q, 'amFA') > 0;
  k.on('turnStart', () => {
    if (!p.onCourt) return;
    for (const q of sim.court()) {
      const aw = q.sec('Awareness');
      if (aw <= P('S1', 2)) { k.buff(q, 'amFA', 'AtkTech', P('S1', 3), {dur: {turn: P('S1', 5)}, stackless: true}); k.buff(q, 'amFA2', 'DefTech', P('S1', 4), {dur: {turn: P('S1', 5)}, stackless: true}); }
      if (k.has('R2') && aw <= P('R2', 0)) for (const s of q.skills) if (s.isUlt()) sim.reduceCd(s, P('R2', 1));
    }
    k.self('amS3', 'Set', P('S3', 1), {stackless: true});
  });
  k.on('action', a => { if (a.actor === p) sim.removeBuff(p, 'amS3'); });
  const us = k.sk('S2'); let jump = false, serves = 0;
  if (us) { us.pct = () => (jump ? P('S2', 3) : P('S2', 1)); us.before = a => { if (k.has('R4') && serves < P('R4', 3)) a.forceCrit = true; }; us.after = () => { jump = !jump; }; }
  k.on('action', a => { if (a.actor === p && a.type === 'serve') serves++; });
  // 4.63.247: every kind of serve counts (56025431 BeforeSelectSkill, GetSelfFormulaType E 1)
  if (k.has('R4')) k.on('preAction', a => { if (a.actor === p && a.type === 'serve' && serves < P('R4', 3)) a.forceCrit = true; });
  const pgs = k.sk('S4'); let r2n = 0;
  if (pgs) {
    // S4 "guarantees the next set is Critical" (4.63.124): the PGS arms his next set (sim.amNextSet); rule amS4This: the PGS
    // itself is critical (up to 4.63.27 and until 4.63.123). R2: every Set Ultimate of your players, his own PGS included,
    // adds {3} % of Set to the PGS for the rest of the match; rule amR2Others: only the Set Ultimates of other players;
    // rule amR2Once: the bonus goes to the next PGS only and starts again from 0.
    // rule amS3First (4.63.219, JP captures 19.11.2026, 7 PGS): the server gives S3's ATK/DEF Technique to the [Flexible
    // Adaptation] players when the PGS is cast, before S4 checks his ATK Technique (21.1 % -> 41.1 % and 39.8 % -> 59.8 %,
    // both armed); false: after the PGS and after the check (up to 4.63.218)
    const s3 = () => { for (const q of sim.players) if (hasFA(q)) { k.buff(q, 'amS3fa', 'AtkTech', P('S3', 2), {dur: {turn: P('S3', 4)}, stackless: true}); k.buff(q, 'amS3fd', 'DefTech', P('S3', 3), {dur: {turn: P('S3', 4)}, stackless: true}); } };
    pgs.before = a => {
      if (sim.cc.amS3First !== false) s3();
      if (sim.cc.amS4This && p.sec('AtkTech') >= P('S4', 2)) a.forceCrit = true;
      if (r2n) { a.bonus.push({ref: 'Set', pct: P('R2', 3) * r2n}); if (sim.cc.amR2Once) r2n = 0; }
    };
    pgs.after = () => {
      if (!sim.cc.amS4This && p.sec('AtkTech') >= P('S4', 2)) sim.amNextSet = true;
      if (sim.cc.amS3First === false) s3();
      sim.amPGS = true;
    };
  }
  const pgsCrit = a => { if (isSpike(a) && sim.amPGS) { sim.amPGS = false; if (a.actor.sec('AtkTech') + (a.techAdd || 0) >= P('S3', 5)) a.forceCrit = true; } };
  k.on('preAction', a => { if (!a.isSkill) pgsCrit(a); });
  k.on('skillStart', pgsCrit);
  // the next set of his after an armed PGS (normal set or skill) is critical
  k.on('preAction', a => { if (sim.amNextSet && a.actor === p && a.type === 'set') { sim.amNextSet = false; a.forceCrit = true; } });
  // rule amR2Skills (4.63.228, JP capture 19.11.2026, 7 of 7): every active Set skill of your players counts, not only the
  // Ultimates (Osamu (Winter Break) S2 MASTERFUL SET and Nishinoya (Jazz) S2 LIBERO'S SET gave a stack and PGS cooldown −1);
  // false: only Set Ultimates (up to 4.63.227)
  if (k.has('R2')) k.on(sim.cc.amR2Skills !== false ? 'skill' : 'ult', a => { if (!p.onCourt || a.type !== 'set' || !pgs) return; if (sim.cc.amR2Others && a.actor === p) return; sim.reduceCd(pgs, P('R2', 2)); r2n++; });
  if (k.has('R4')) {
    let g = false;
    const tech = q => { g = true; const v = q.sec('AtkTech'); g = false; return v; };
    k.aura({stat: 'AtkTech', val: q => (g ? 0 : (tech(q) > P('R4', 0) ? P('R4', 1) : 0)), who: q => q.onCourt, when: () => p.onCourt});
    k.aura({stat: 'DefTech', val: q => (g ? 0 : (tech(q) > P('R4', 0) ? P('R4', 2) : 0)), who: q => q.onCourt, when: () => p.onCourt});
  }
};

// ---------------------------------------------------------------- Osamu Miya (Winter Break)
K[5603] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.aura({stat: 'Quick', mode: 'flat', val: () => Math.min(P('S1', 2), P('S1', 1) / 100 * p.stat('Set')), who: q => q === p});
  const zeroAw = key => { sim.removeBuff(p, key); const aw = p.sec('Awareness'); if (aw > P('S1', 7)) k.self(key, 'Awareness', -(aw - P('S1', 7)), {replace: true}); return aw; };
  // the Awareness of his memory (e.g. Ushijima UR) is not part of the conversion (4.64.0 report); rule osS1MemAw: it is
  const memAw = () => p.buffs.filter(b => b.stat === 'Awareness' && b.mode === 'pct' && !b.debuff && b.from && b.from.kind === 'mem').reduce((t, b) => t + b.val * (b.stacks || 1), 0);
  k.on('matchStart', () => { const aw = zeroAw('osS1a') - (sim.cc.osS1MemAw ? 0 : memAw()); const red = Math.max(0, aw - P('S1', 3)); if (red > 0) sim.addPB(p, 'osS1pb', Math.min(P('S1', 6), red / P('S1', 4) * P('S1', 5)), {filter: isQuick, ref: 'Quick'}); });
  k.on('turnEnd', () => { zeroAw('osS1b'); });
  let ms = 0; const msPct = () => P('S2', 1) + ms + (k.has('R4') ? P('R4', 0) : 0);
  const mset = k.sk('S2');
  if (mset) { mset.pct = msPct; mset.ultIf = () => msPct() >= P('S3', 7); }
  k.aura({stat: 'Set', val: () => (mset && msPct() >= P('S3', 7) ? P('S3', 8) : 0), who: q => q === p});
  k.on('skill', a => {
    if (a.type !== 'set' || !p.onCourt) return;
    ms = Math.min(P('S2', 3), ms + P('S2', 2));
    for (const q of sim.players) if (q.skills.some(s => s.type === 'set')) k.buff(q, 'osS3', ['AtkTech', 'DefTech'], P('S3', 1), {max: P('S3', 3)});
    if (k.has('R2')) { for (const q of sim.players) k.buff(q, 'osR2', 'Quick', P('R2', 0), {max: P('R2', 1) / P('R2', 0), dur: {turn: P('R2', 2)}, own: k.sim.cc.stackTimers !== false}); k.self('osR2b', 'Quick', P('R2', 3), {max: P('R2', 4) / P('R2', 3), dur: {turn: P('R2', 2)}, own: k.sim.cc.stackTimers !== false}); }
  });
  k.on('preAction', a => { if (a.actor === p && a.isUlt) k.self('osS3u', 'AtkTech', Math.min(P('S3', 5), P('S3', 4) / 100 * p.sec('AtkTech')), {dur: {nc: P('S3', 6)}, replace: true}); });
  const dq = k.sk('S4'); if (dq) dq.before = a => { if (p.sec('AtkTech') >= P('S4', 2)) { a.bonus.push({ref: 'Quick', pct: P('S4', 3)}); a.extra.ignoreBlock = true; } };
  if (k.has('R4')) k.on('action', a => { if (a.actor === p && a.type === 'set' && a.extra.target) k.buff(a.extra.target, 'osR4', 'AtkTech', Math.min(P('R4', 2), P('R4', 1) / 100 * p.sec('AtkTech')), {dur: {nc: P('R4', 3)}, replace: true}); });
};

// ---------------------------------------------------------------- Kenma Kozume (Term-End)
K[5801] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // 4.63.246: HaveSkillTag(3) also holds for players with a quick attack skill (server skills.py QUICK_COUNTS_AS_RECEIVE, 78 casts
  // of 58011131 on 5702/5802/5601/1109 in captures, never on a player with neither)
  const hasRec = q => q.skills.some(s => s.type === 'receive' || (s.type === 'spike' && s.sub === 'quick'));
  let maint = 0, gained = 0, gainedTotal = 0, lastConsumed = 0, rescueRound = -1;
  const kmUntil = new Map(); let kmWasOn = false, kmSrvBlock = new Set();
  k.on('turnEnd', () => { kmWasOn = p.onCourt; kmSrvBlock = new Set(sim.players.filter(q => (kmUntil.get(q) || 0) > sim.ncTotal)); });
  const gain = n => { if (n <= 0) return; maint += n; gained += n; gainedTotal += n; };
  k.aura({stat: 'Awareness', val: () => Math.min(P('S1', 4), maint * P('S1', 3)), who: q => q.onCourt, when: () => p.onCourt});
  k.aura({stat: 'Reflex', val: () => Math.min(P('S1', 4), maint * P('S1', 3)), who: q => q.onCourt, when: () => p.onCourt});
  // rule kmS1Cap (4.63.232, JP captures 19.11.2026: atsumu m1/m2, ch1911 m2): the S1 Set/Receive bonus counts at most 20 gained
  // [Maintain] stacks (server counter 58011123, OverlayLimit 20: +20 % at Lv 3, never reset); false: up to the skill's 25 %, up to 4.63.231
  const kmN = () => sim.cc.kmS1Cap === false ? gained : Math.min(20, gained);
  k.aura({stat: 'Set', val: () => Math.min(P('S1', 6), kmN() * P('S1', 5)), who: q => q === p});
  k.aura({stat: 'Receive', val: () => Math.min(P('S1', 6), kmN() * P('S1', 5)), who: q => q === p});
  k.on('preAction', a => {
    if (!p.onCourt || !hasRec(a.actor)) return;
    const last = sim.lastAction; if (!last) return;
    if (sim.flow('kmServeOnce') && a.type === 'serve' && (!kmWasOn || kmSrvBlock.has(a.actor))) return; if (last.quality !== 'BAD') kmUntil.set(a.actor, sim.ncTotal + 2);   // carried only when the bonus is really given
    if (last.quality !== 'BAD') k.buff(a.actor, 'kmS1', 'Basic', P('S1', 1), {dur: {touch: 1}, replace: true});
    if (last.quality === 'PERFECT') k.buff(a.actor, 'kmS3', 'Basic', P('S3', 1), {dur: {touch: 1}, replace: true});
  });
  // 4.63.246: the [Maintain] stacks come with every non-BAD touch of ours (58011121 / 58013121 AfterCast), whoever plays next
  // (before: only when the next player had a receive skill, never for the last touch of a rally)
  k.on(HFH.touchEvt(sim), a => {
    if (!p.onCourt || !a.actor || !sim.players.includes(a.actor)) return;
    if (a.quality !== 'BAD') gain(P('S1', 2));
    if (a.quality === 'PERFECT') gain(P('S3', 2));
  });
  // rule korS3Cd: the S1 bonus (58011124) ends behind the checks of the rally end
  // rule kmS3Exh (4.63.336): with 0 stamina at the rally end the stacks are not turned into the Strength / Spirit of the next rally (58013141 / 58013131
  // need 1 stamina; captures 31.12.2026: 25 of 26 rallies without it)
  let leer = false;
  const reset = () => { if (p.onCourt) { lastConsumed = leer ? 0 : maint; maint = 0; } };
  k.on('turnEnd', () => { leer = !!sim.cc.kmS3Exh && p.stamina <= 0; if (!sim.cc.korS3Cd) reset(); });
  k.on('endDone', () => { if (sim.cc.korS3Cd) reset(); });
  k.on('receiveBad', e => { if (p.onCourt && rescueRound !== sim.rally && maint > 0) { rescueRound = sim.rally; lastConsumed += maint; maint = 0; e.rescue = true; } });
  k.on('turnStart', () => {
    if (!p.onCourt) return;
    if (lastConsumed > 0) for (const q of sim.players) if (sim.flow('kmS3Rec') ? q.skills.some(x => x.type === 'receive') : hasRec(q)) k.buff(q, 'kmS3b', ['Strength', 'Spirit'], Math.min(P('S3', 7), Math.floor(lastConsumed / P('S3', 5)) * P('S3', 6)), {dur: {turn: P('S3', 8)}, replace: true});
    lastConsumed = 0;
    if (k.has('R2')) {
      if (sim.points.us > sim.points.opp) gain(P('R2', 0));
      else if (sim.points.us < sim.points.opp) { gain(P('R2', 1)); for (const q of sim.players) k.buff(q, 'kmR2r', 'Receive', P('R2', 2), {dur: {turn: 1}, stackless: true}); }
    }
  });
  if (k.has('R2')) k.aura({stat: 'Spirit', val: () => Math.min(P('R2', 5), Math.floor(gainedTotal / P('R2', 3)) * P('R2', 4)), who: () => true, when: () => !sim.cc.kmR2Court || p.onCourt});   // rule kmR2Court (4.63.334): gone for the whole team once he leaves the court (5 of 5)
  const dt = k.sk('S2');
  if (dt) dt.after = () => { for (const q of sim.players) k.buff(q, 'kmS2', 'Set', P('S2', 2), {dur: {nc: P('S2', 4)}, stackless: true}); sim.kmHealUntil = sim.ncTotal + P('S2', 4); };
  k.on('action', a => { if (a.type === 'set' && sim.kmHealUntil != null && sim.ncTotal < sim.kmHealUntil) sim.heal(a.actor, P('S2', 3), 'Kenma TE'); });
  const et = k.sk('S4');
  if (et) {
    et.before = a => { if (sim.lastReceiveQ === 'PERFECT') { a.forceCrit = true; a.extra.kmFree = true; } else { a.bonus.push({ref: 'Set', pct: P('S4', 2)}); gain(P('S4', 3)); } };
    et.after = a => { if (a.extra.kmFree) et.cdLeft = 0; };
  }
  if (k.has('R4')) {
    k.on('action', a => {
      if (!p.onCourt) return;
      if (a.type === 'set' && HFH.isPerfect(sim, a)) for (const q of sim.players) if (hasRec(q)) k.buff(q, 'kmR4', 'PowerQuick', P('R4', 0), {dur: {nc: P('R4', 1)}, stackless: true});
      if (a.actor === p && a.type === 'receive') sim.kmR4Next = true;
    });
    k.on('preAction', a => { if (a.type === 'receive' && sim.kmR4Next) { sim.kmR4Next = false; a.bonus.push({ref: 'Receive', pct: P('R4', 2)}); } });
  }
};

// ---------------------------------------------------------------- Lev Haiba (Term-End)
K[5802] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  let perfectRound = 0, aceTouches = 0;
  const setAce = q => { sim.leAce = q; aceTouches = P('S3', 1); q.st.leT = P('S3', 1); };
  // rule leAceNeedsLev (4.63.236, JP capture 22.11.2026, lev2211: Lev out after rally 4, the ace moves to the scorer at the end of rally 4,
  // at frame 1 of rally 5 buff 58021121 is taken from him and 58025221 is not set again, no ace buff in rallies 5-8): the ace bonuses of
  // S1, R2 and R4 need Lev on the court. The R4 stacks stop growing (the stacks already given stay: 58025222 has no end). The two
  // stronger touches of S3 are kept (58023161 was still used up by a former holder in rally 5).
  const live = () => sim.cc.leAceNeedsLev === false || p.onCourt; let r4pts = 0;
  k.on('turnEnd', () => { if (p.onCourt) r4pts = sim.points.us; });
  k.on('matchStart', () => setAce(p));
  k.on('turnStart', () => { perfectRound = 0; });
  k.on(HFH.touchEvt(sim), a => {
    if (HFH.isPerfect(sim, a)) { perfectRound++; if (p.onCourt) k.self('leS1', ['Block', 'Quick'], P('S1', 1), {max: P('S1', 2)}); }
  });
  // rule leAceEach: every point renews the 2 stronger touches of the player who made it, also of the one who already is the ace
  // (58023151: RoundEnd, Score, OwnLastTouchBallManIsSelf -> 58023161 twice, no other condition; captures 11/12 2026)
  k.on('score', e => { if (sim.cc.leAceEach && p.onCourt && e.scorer && e.scorer === sim.leAce) setAce(e.scorer); });
  k.on('score', e => { if (p.onCourt && e.scorer && e.scorer !== sim.leAce) setAce(e.scorer); });
  // 4.63.246: [Scoring Ace] gives +1000 Basic (game data buff 58021121 Args 10000000, JP capture match_4: delta 1000); the text says {3} = 500
  k.aura({stat: 'Basic', mode: 'flat', val: 1000, who: q => q === sim.leAce && q.onCourt && live()});
  // 4.63.246: R4 goes to every player on the court (58025411 gives 58025421 to target 100; JP capture match_4: cast by players
  // without the ace), not only to the ace holder
  k.on('preAction', a => {
    if (k.has('R4') && perfectRound && live() && a.actor && a.actor.onCourt && sim.players.includes(a.actor)) a.bonus.push({pct: Math.min(P('R4', 1), P('R4', 0) * perfectRound)});
    // rule leAceNc: each of the 2 touches starts a buff of 2 net crossings (58023131-33), so a further touch within them is stronger too, and a
    // former holder keeps the touches he has left. The crossing of a serve and of a block is already counted here, in the game it comes after
    if (sim.cc.leAceNc) {
      const q = a.actor; if (!q || !sim.players.includes(q)) return;
      if (q.st.leT > 0) { q.st.leT--; q.st.leTo = sim.ncTotal + (a.type === 'serve' && sim.cc.serveNcFirst || a.type === 'block' ? 1 : 2); }
      if (q.st.leTo > sim.ncTotal) a.bonus.push({pct: P('S3', 2)});
      return;
    }
    if (a.actor !== sim.leAce) return;
    if (aceTouches > 0) { aceTouches--; if (a.actor.st.leT > 0) a.actor.st.leT--; a.bonus.push({pct: P('S3', 2)}); }
  });
  // copy 50 % of the ace's stats
  // rule leSelfAce (4.63.232, JP captures 19.11.2026: ch1911 m11, atsumu m1): while Lev holds [Scoring Ace] himself he copies 50 % of his
  // OWN stats (Basic +min(50 %, 2000), the secondary stats +50 % up to their caps), recomputed at every touch; false: 0 while he is
  // the ace, up to 4.63.231. The guard leaves this copy out of the stat it is taken from.
  const inCopy = {}, src = (q, st, get) => { if (q !== p) return get(); if (sim.cc.leSelfAce === false || inCopy[st]) return 0; inCopy[st] = true; try { return get(); } finally { inCopy[st] = false; } };
  for (const st of HFH.C.STATS) k.aura({stat: st, mode: 'flat', val: () => { const q = sim.leAce; return q ? Math.min(P('S3', 4), P('S3', 3) / 100 * src(q, st, () => q.stat(st))) : 0; }, who: q => q === p});
  for (const st of ['Awareness', 'Reflex', 'Strength', 'Spirit']) k.aura({stat: st, val: () => { const q = sim.leAce; return q ? Math.min(P('S3', 5), P('S3', 3) / 100 * src(q, 's' + st, () => q.sec(st))) : 0; }, who: q => q === p});
  for (const st of ['AtkTech', 'DefTech']) k.aura({stat: st, val: () => { const q = sim.leAce; return q ? Math.min(P('S3', 6), P('S3', 3) / 100 * src(q, 's' + st, () => q.sec(st))) : 0; }, who: q => q === p});
  const sb = k.sk('S2');
  if (sb) sb.before = a => {
    if (sim.backRow().some(q => q.skills.some(s => s.type === 'receive'))) k.self('leS2r', 'Reflex', P('S2', 2), {dur: {touch: 1}, replace: true});
    if (sim.frontRow().some(q => q !== p && q.skills.some(s => s.type === 'block'))) a.bonus.push({ref: 'Block', pct: P('S2', 3)});
  };
  const eo = k.sk('S4');
  if (eo) eo.before = a => {
    const setP = HFH.isPerfect(sim, sim.pendingSet);
    if (setP) a.bonus.push({ref: 'Quick', pct: P('S4', 2)});
    if (setP && sim.lastReceiveQ === 'PERFECT') { a.extra.ignoreBlock = true; a.bonus.push({ref: 'Quick', pct: P('S4', 3)}); }
  };
  if (k.has('R2')) {
    k.aura({stat: 'Basic', val: () => P('R2', 0) + (sim.leAce === p ? P('R2', 1) : 0), who: q => q === sim.leAce && (live() || !!sim.cc.leR2Stay)});   // rule leR2Stay
    // rule leR2Both: the ace of this rally who has used up his stronger touches recovers too, also when a new one takes over at its end
    let aceStart = null; k.on('turnStart', () => { aceStart = sim.leAce || null; });
    k.on('turnEnd', () => { if (!live()) return; for (const q of new Set(sim.cc.leR2Both ? [aceStart && !(aceStart.st.leT > 0) ? aceStart : null, sim.leAce] : [sim.leAce])) if (q) sim.heal(q, P('R2', 2), 'Lev TE'); });
  }
  if (k.has('R4')) for (const st of ['Strength', 'Spirit']) k.aura({stat: st, val: () => Math.min(P('R4', 5), Math.floor((live() ? sim.points.us : r4pts) / P('R4', 3)) * P('R4', 4)), who: q => q === sim.leAce});
};

// ---------------------------------------------------------------- Shoyo Hinata (Jazz)
K[5901] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('hjS1', 'Quick', P('S1', 1)); k.self('hjS1b', 'Block', P('S1', 2));
  let yearn = 0, benchGained = 0, consumed = 0;
  p.st.addYearning = n => { yearn += n; };
  k.on('score', () => { if (!p.onCourt && benchGained < P('S3', 3)) { const n = Math.min(P('S3', 1), P('S3', 3) - benchGained); yearn += n; benchGained += n; } });
  k.on('concede', () => { if (!p.onCourt && benchGained < P('S3', 3)) { const n = Math.min(P('S3', 2), P('S3', 3) - benchGained); yearn += n; benchGained += n; } });
  k.aura({stat: 'Quick', val: () => yearn * P('S3', 5) + Math.min(P('S3', 10), consumed * P('S3', 9)), who: q => q === p});
  // 4.63.310 rule hjS1Nc: a spike turns the waiting bonus (59011121) into the same bonus for 2 net crossings (59011131)
  k.on('preAction', a => { if (sim.cc.hjS1Nc !== false && isSpike(a) && sim.stacks(a.actor, 'hjEQA')) { sim.removeBuff(a.actor, 'hjEQA'); k.buff(a.actor, 'hjEQA2', 'Quick', P('S1', 3), {dur: {nc: 2}, stackless: true}); } });
  k.on('preAction', a => {
    if (a.actor !== p || !isSpike(a)) return;
    // 4.63.310 rule hjR2Table: at his spike the stacks (59015221, up to 8) become one buff of at most {5} % for 2 net crossings (59015231)
    const tn = sim.cc.hjR2Table !== false ? sim.stacks(p, 'hjR2t') : 0;
    if (tn) { sim.removeBuff(p, 'hjR2t'); k.self('hjR2u', 'AtkTech', Math.min(P('R2', 5), tn * P('R2', 4)), {dur: {nc: 2}, replace: true}); }
    a.bonus.push({ref: 'Quick', pct: yearn * P('S3', 4) + Math.min(P('S3', 8), consumed * P('S3', 7))});
    if (k.has('R4') && yearn > 0) { k.self('hjR4a', 'Awareness', -(k.sim.cc.hjR4Tab ? 60 : P('R4', 1)) * yearn, {dur: k.sim.cc.hjR4Tab ? {nc: 2} : {touch: 1}, replace: true}); a.critStr = (a.critStr || 0) + Math.min(P('R4', 3), P('R4', 2) * yearn); }
  });
  k.on('action', a => {
    if (isSpike(a)) { if (a.actor === p) { for (const q of sim.players) sim.removeBuff(q, 'hjEQA'); } else sim.removeBuff(a.actor, 'hjEQA'); }
    if (a.actor !== p || !isSpike(a)) return;
    sim.removeBuff(p, 'hjR2t');
    if (yearn > 0) {
      const n = yearn; consumed += n; yearn = 0;
      if (k.has('R2') && p.onCourt) for (const q of sim.players) if (q.specialty.includes('quick')) { k.buff(q, 'hjR2q', 'Quick', Math.min(P('R2', 1), n * P('R2', 0)), {replace: true}); sim.addPB(q, 'hjR2p', Math.min(P('R2', 3), n * P('R2', 2)), {filter: isSpike, ref: 'Quick', replace: true}); }
    }
  });
  const ub = k.sk('S2'); let first = true;
  if (ub) {
    ub.before = a => { if (first) { a.forceCrit = true; a.bonus.push({ref: 'Block', pct: P('S2', 2)}); } };
    ub.after = () => { if (!first) return; first = false; ub.ultBase = false; sim.addCdMod(ub, -P('S2', 3), 'hjS2'); k.self('hjS2b', 'Block', -P('S2', 4), {mode: 'flat'}); k.self('hjS2q', 'Quick', P('S2', 5), {mode: 'flat'}); };
  }
  const eqa = k.sk('S4');
  if (eqa) {
    eqa.before = a => { a.extra.ignoreBlock = true; if (p.sec('AtkTech') > P('S4', 2)) a.bonus.push({ref: 'Quick', pct: P('S4', 3)}); };
    eqa.after = () => { for (const q of sim.court()) k.buff(q, 'hjEQA', 'Quick', P('S1', 3), {stackless: true}); };
  }
  if (k.has('R2')) k.on('skill', a => { if (a.type === 'set' && p.onCourt) k.self('hjR2t', 'AtkTech', P('R2', 4), {max: sim.cc.hjR2Table !== false ? 8 : P('R2', 5) / P('R2', 4)}); });
  if (k.has('R4')) k.on('skill', a => { if (p.onCourt && a.actor !== p && isSpike(a)) yearn += P('R4', 0); });
  p.spikeSub = 'quick';
};

// ---------------------------------------------------------------- Tobio Kageyama (Jazz)
K[5902] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  const DOM = 'kjDom';
  const addDom = (q, n) => k.buff(q, DOM, 'Set', P('S3', 2), {mode: 'flat', max: 999, add: n});
  let consumed = 0, serveSkillBy = null;
  const clearDom = a => {
    const n = sim.stacks(a.actor, DOM); sim.removeBuff(a.actor, DOM);
    consumed += n; sim.kjSpikeCrit = true;
    for (const q of sim.court()) { k.buff(q, 'kjS3s', 'Set', Math.min(P('S3', 5), Math.floor(n / P('S3', 3)) * P('S3', 4)), {dur: {nc: P('S3', 8)}, replace: true}); k.buff(q, 'kjS3q', 'Quick', Math.min(P('S3', 7), Math.floor(n / P('S3', 3)) * P('S3', 6)), {dur: {nc: P('S3', 8)}, replace: true}); }
    return n;
  };
  const s4Strength = () => { const v = Math.min(P('S4', 4), Math.floor(consumed / P('S4', 2)) * P('S4', 3)); if (v > 0) for (const q of sim.players) k.buff(q, 'kjS4', 'Strength', v, {dur: {nc: P('S4', 5)}, replace: true}); };
  k.on('matchStart', () => { if (k.has('R2')) addDom(p, P('R2', 0)); });
  k.on('turnStart', () => { serveSkillBy = null; });
  k.on('preAction', a => {
    if (!p.onCourt) return;
    if (a.type === 'set' || (sim.cc.kjDump && a.type === 'dump')) a.bonus.push({ref: 'Set', pct: P('S1', 1)});   // rule kjDump: setter dumps too (captures: 7 of 7 of Koganegawa's)
    // at 0 stamina S3 does not go off (exhNow): no critical, and the stacks stay
    const s3Off = (sim.cc.exhNow || sim.cc.kjDomHalf) && sim.exhAus({from: {kind: 'kit', p}, src: 'S3'}, a.actor, true);
    if (a.type === 'set' && a.isSkill && !s3Off && sim.stacks(a.actor, DOM) > 0) { a.forceCrit = true; a.extra.kjClear = true; }
    // rule kjDomHalf: the stacks go before the set is calculated and count 1,000 Set each (59023141), with the +% for the court and S4 already for this set
    if (sim.cc.kjDomHalf && a.extra.kjClear) { const n = clearDom(a); k.buff(a.actor, 'kjS3v', 'Set', Math.min(20000, 1000 * n), {mode: 'flat', dur: {nc: P('S3', 8)}, replace: true}); }
    if (sim.cc.kjDomHalf && k.sk('S4') && a.skill === k.sk('S4')) s4Strength();
    if (isSpike(a) && sim.kjSpikeCrit) { sim.kjSpikeCrit = false; a.forceCrit = true; }
  });
  k.on('skillStart', a => {
    if (!p.onCourt) return;
    if (k.has('R2') && a.isUlt && a.actor.skills.some(s => s.type === 'set')) k.buff(a.actor, 'kjR2', 'Strength', P('R2', 1), {dur: {nc: P('R2', 2)}, stackless: true});
    if (k.has('R4') && isQuick(a)) a.critStr = (a.critStr || 0) + P('R4', 0) + (a.extra.ignoreBlock ? P('R4', 1) : 0);
  });
  k.on('skill', a => {
    if (a.type === 'serve') serveSkillBy = a;
    if (!p.onCourt || a.type !== 'set') return;
    if (a.extra.kjClear) {
      // 4.63.246: the setter uses up only his own stacks (59023131 AddBuffBySelfBuffValue, 59023132 removes his), the bonus goes to the
      // court (target 100); [Domination] stacks only for the court players (59023121 target 100)
      if (!sim.cc.kjDomHalf) clearDom(a);
    }
    for (const q of sim.court()) if (q !== a.actor) addDom(q, P('S3', 1));
  });
  k.on('score', () => {
    if (!p.onCourt || !serveSkillBy) return;
    if (serveSkillBy.skill) sim.resetCd(serveSkillBy.skill);
    for (const q of sim.court()) k.buff(q, 'kjS1', 'Strength', P('S1', 2), {dur: {turn: P('S1', 3) + 1}, stackless: true});
  });
  const ss = k.sk('S2');
  // 4.63.297 (rule kjS2Table, the user 12.12.2026: per game version as in the tables): the +60/80/100 % of SHARP SERVE are buff
  // 59022111-13 (Type 6 action power, on him, 2 net crossings). JP: ModifyTarget 5 = Serve, so the serve has 160/180/200 % as the text.
  // Global (tables 02.12.2026 and CDN 166317): ModifyTarget 4 = Receive, so the serve stays at 100 % and his Receive gets the bonus.
  const kjGl = !sim.jp && sim.cc.kjS2Table !== false;
  if (ss) {
    ss.before = a => { a.forceCrit = true; if (kjGl) a.pct = 100; };
    ss.after = () => {
      for (const q of sim.players) sim.addPB(q, 'kjS2', P('S2', 2), {filter: isQuick, ref: 'Quick', dur: {turn: P('S2', 3)}, stackless: true});
      if (kjGl) sim.addPB(p, 'kjS2r', P('S2', 1) - 100, {filter: a => a.type === 'receive' && a.actor === p, ref: 'Receive', dur: {nc: 2}, stackless: true});
    };
  }
  const os = k.sk('S4');
  if (os) os.after = () => { if (!sim.cc.kjDomHalf) s4Strength(); };
};

// ---------------------------------------------------------------- Yu Nishinoya (Jazz)
K[5903] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('njS1', 'Receive', P('S1', 1)); k.self('njS1s', 'Set', P('S1', 2));
  const SF = 'njSF';
  let focus = 0, setPlayers = 0;
  const sf = () => sim.stacks(p, SF);
  k.on('oppTouch', () => { focus += P('S1', 6); });
  k.on('action', a => { if (a.actor === p && a.type === 'receive') { const max = sim.cc.njS1Max !== false ? 3 : 999;   /* rule njS1Max: 59031121 OverlayLimit 3 */ k.self(SF, 'Receive', P('S1', 4), {mode: 'flat', max, add: P('S1', 3)}); sim.addPB(p, SF + 'pb', P('S1', 5), {filter: x => x.type === 'receive', ref: 'Receive', max, add: P('S1', 3)}); } });
  const clearSF = () => { sim.removeBuff(p, SF); sim.removeBuff(p, SF + 'pb'); for (const q of sim.players) k.buff(q, 'njS3', 'Strength', P('S3', 3), {max: 99});   /* 4.63.203: 99 as buff 59033121 (was 10) */ sim.addMorale(P('S3', 4)); };
  k.on('preAction', a => {
    if (a.actor !== p || a.type !== 'receive' || !(a.opp && a.opp.sub)) return;
    if (sf() > P('S3', 1)) { a.bonus.push({ref: 'Receive', pct: P('S3', 2)}); a.extra.noLoss = true; a.extra.njClear = true; }
  });
  k.on('action', a => { if (a.extra.njClear) clearSF(); });
  const ls = k.sk('S2');
  k.on('turnStart', () => { setPlayers = sim.court().filter(q => q.skills.some(s => s.type === 'set')).length; });
  if (ls) { ls.before = a => { a.bonus.push({ref: 'Set', pct: P('S2', 2) * setPlayers}); }; ls.ultIf = () => setPlayers > P('S2', 3); }
  const da = k.sk('S4');
  k.on('skill', a => { if (a.type === 'set' && da) sim.resetCd(da); });
  if (da) da.before = a => { const add = P('S4', 3) * Math.floor(focus / 3 / P('S4', 2)); a.techAdd = (a.techAdd || 0) + add; if (p.sec('DefTech') + add > P('S4', 4)) a.forceCrit = true; };
  if (k.has('R2')) {
    k.self('njR2', 'Save', P('R2', 0), {mode: 'flat'}); k.self('njR2s', 'Spirit', P('R2', 1));
    k.skill({slot: 'R2', name: 'Save (R2)', type: 'save', pct: () => P('R2', 2), cd: P('R2', 4), before: a => HFH.forcePerfect(sim, a), after: () => sim.addMorale(P('R2', 3))});
  }
  // R4 only while he is on the court: from the bench or behind another player it gives nothing (the user, 06.11.2026; up to
  // 4.63.3 it also worked from the bench and gave the best CC team about 12 % through Atsumu Winter Break's sets)
  if (k.has('R4')) k.on('skill', a => {
    if (!p.onCourt || a.type !== 'set' || !(a.actor === p || a.actor.specialty.includes('quick'))) return;
    const t = a.extra.target; if (!t) return;
    k.buff(t, 'njR4s', 'Strength', Math.min(P('R4', 1), P('R4', 0) / 100 * t.sec('Strength')), {dur: {touch: 1}, replace: true});
    k.buff(t, 'njR4t', 'AtkTech', Math.min(P('R4', 3), P('R4', 2) / 100 * t.sec('AtkTech')), {dur: {touch: 1}, replace: true});
  });
};

})(typeof window !== 'undefined' ? window : globalThis);
