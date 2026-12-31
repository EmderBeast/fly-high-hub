/* HFH Simulator – kits for JP-only SP characters (part 2). */
(function (root) {
'use strict';
const HFH = root.HFH, K = HFH.KITS;
const isSpike = HFH.isSpike, isPower = HFH.isPower, isQuick = HFH.isQuick;
const DEF = {block: true, receive: true, save: true};

// ---------------------------------------------------------------- Yuji Terushima (Fireworks Festival)
K[5306] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.on(HFH.touchEvt(sim), a => {
    const perfect = HFH.isPerfect(sim, a);
    if ((a.type === 'receive' || a.type === 'save') && perfect && sim.players.includes(a.actor)) k.self('teS1', ['Power', 'Save'], P('S1', 1), {max: P('S1', 2) / P('S1', 1)});
    if (a.actor !== p && p.onCourt) k.self('teFun', 'Power', P('S1', 4), {max: P('S1', 5), add: P('S1', 3)});
    if (a.type === 'save' && perfect) p.st.teAw = true;
    if (k.has('R2') && perfect) k.self('teR2', 'Power', P('R2', 1), {max: P('R2', 2) / P('R2', 1)});
    if (k.has('R4') && a.type === 'set' && perfect) k.self('teR4', 'Strength', P('R4', 0), {dur: {nc: P('R4', 1)}, stackless: true});
    if (a.actor === p && isSpike(a)) sim.removeBuff(p, 'teR2');
  });
  const ar = k.sk('S2'); if (ar) ar.after = () => sim.addPB(p, 'teAR', P('S2', 2), {filter: isSpike, ref: 'Power', dur: {touch: 99}, stackless: true});
  k.on('action', a => { if (a.actor === p && isSpike(a)) { sim.removeBuff(p, 'teAR'); } });
  k.on('preAction', a => { if (a.actor === p && isSpike(a) && p.st.teAw) { p.st.teAw = false; k.self('teS3a', 'Awareness', P('S3', 1), {dur: {touch: 1}, stackless: true}); } });
  k.on('turnEnd', () => { const n = sim.stacks(p, 'teFun'); sim.removeBuff(p, 'teFun'); if (n) sim.addPB(p, 'teS3', Math.min(P('S3', 4), n / P('S3', 2) * P('S3', 3)), {ref: null, dur: {turn: P('S3', 5) + 1}, replace: true, stackless: true}); });
  // 4.63.247: S3 part 53063111/12 and R4 part 53065421/31, missing up to 4.63.246
  let teSave = false, teNext = false;
  k.on(HFH.touchEvt(sim), a => { if (!sim.players.includes(a.actor)) return; if (isSpike(a) && a.isSkill) teSave = true; if (k.has('R4') && a.type === 'save' && HFH.isPerfect(sim, a)) teNext = true; });
  k.on('preAction', a => { if (!sim.players.includes(a.actor) || !a.actor.onCourt) return; if (teSave && a.type === 'save') { teSave = false; HFH.forcePerfect(sim, a); } else if (teNext && a.type !== 'save') { teNext = false; HFH.forcePerfect(sim, a); } });
  const ij = k.sk('S4');
  if (!ij) {
    k.skill({slot: 'S4', name: 'SNAP SPIKE', type: 'spike', sub: 'power', ult: true, cd: 8, pct: () => P('S4', 1)});
  }
  if (k.has('R2')) k.self('teR2a', 'Awareness', P('R2', 0));
};

// ---------------------------------------------------------------- Tetsuro Kuroo (School Flag)
K[6001] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  const M = 'kfMAINTAIN';
  const maint = q => sim.stacks(q, M);
  // 4.63.293 rule kfS1One (default): S1 60011111 gives the MAINTAIN buff to Kuroo (target 1) and to target 34, and the JP
  // captures ch1911 + runs4 (70 rallies in 14 matches) show exactly two holders every rally: Kuroo and one teammate on the
  // court that changes from rally to rally. Only holders get the power per stack on a touch (60011131 needs BuffNumber
  // 60011111); the team counter 60011112 (target 106) sets the value, and S3 60013121 and the School Flag bond read that
  // team counter. false: every player of the side holds the stacks, up to 4.63.292
  const one = () => sim.cc.kfS1One !== false;
  let mate = null;
  const holders = () => one() ? [p, mate].filter(Boolean) : sim.players;
  const giveAll = n => { for (const q of holders()) sim.addPB(q, M, P('S1', 3), {ref: null, max: P('S1', 4), add: n}); };
  p.st.giveMaintain = giveAll;   // for the School Flag bond (112511121/22: target 22, the holders of 60011111)
  // MAINTAIN is counted again at the start of every round and does not pile up: one stack per Nekoma player on the court
  // (Kuroo too), one more with R2 from five (videos by CYCLE, 06.09.2026, and Python, 14.09.2026: the buff lasts one rally,
  // four Nekoma players on the court give four stacks)
  k.on('turnStart', () => {
    for (const q of sim.players) sim.removeBuff(q, M);
    mate = null;
    if (!p.onCourt) return;
    if (one()) { const pool = sim.court().filter(q => q !== p); mate = pool.length ? pool[Math.floor(sim.rng() * pool.length)] : null; }
    const nek = sim.court().filter(q => q.school === 'Nekoma').length;
    let n = Math.floor(nek / P('S1', 1)) * P('S1', 2);
    if (k.has('R2') && nek >= P('R2', 2)) n += P('R2', 3);
    if (n) giveAll(n);
  });
  const sr = k.sk('S2');
  // rule perfectReal: the result of the touch counts, not of a free ball (game data 60012141-43 and 60013171: receive and save)
  const kfPerf = a => sim.players.includes(a.actor) && !a.free && HFH.isPerfect(sim, a);
  if (sim.cc.perfectReal) k.on('touchEnd', a => {
    if ((a.type === 'receive' || a.type === 'save') && kfPerf(a)) for (const q of sim.court()) k.buff(q, 'kfSR', 'Set', P('S2', 2), {mode: 'flat', dur: {turn: P('S2', 3)}, stackless: true});
    if (maint(p) >= P('S3', 5) && a.type === 'save' && kfPerf(a)) for (const q of sim.players) k.buff(q, 'kfS3b', ['AtkTech', 'DefTech'], P('S3', 6), {dur: {turn: P('S3', 7)}, stackless: true});
  });
  k.on('action', a => {
    // 4.63.247: no court condition, the court players get it (60012141-43 AfterCast, target 100)
    if (!sim.cc.perfectReal && sim.players.includes(a.actor) && (a.type === 'receive' || a.type === 'save') && a.crit) for (const q of sim.court()) k.buff(q, 'kfSR', 'Set', P('S2', 2), {mode: 'flat', dur: {turn: P('S2', 3)}, stackless: true});
    if (p.onCourt && a.actor.onCourt && a.actor.skills.some(s => s.type === 'receive' || (s.type === 'spike' && s.sub === 'quick'))) k.buff(a.actor, 'kfS3', ['AtkTech', 'DefTech'], P('S3', 1) * (one() ? maint(p) : maint(a.actor)), {dur: {nc: P('S3', 2)}, replace: true, stackless: true});
    if (!sim.cc.perfectReal && maint(p) >= P('S3', 5) && a.type === 'save' && a.crit) for (const q of sim.players) k.buff(q, 'kfS3b', ['AtkTech', 'DefTech'], P('S3', 6), {dur: {turn: P('S3', 7)}, stackless: true});
  });
  k.on('preAction', a => {
    if (a.actor !== p) return;
    if (DEF[a.type] && maint(p) >= P('S3', 3)) { a.forceCrit = true; }
    if (k.has('R4') && !DEF[a.type] && maint(p) > P('R4', 2)) a.forceCrit = true;   // 4.63.247: G 2 (60015421)
  });
  k.aura({stat: 'Spirit', val: P('S3', 4), who: q => q === p && maint(p) >= P('S3', 3)});
  // 4.63.247: R2 first part (60015212 UseEffectTypeSkill(2): a skill tagged 'Modify Results'), missing up to 4.63.246
  if (k.has('R2')) k.on('skillStart', a => { const s = a.actor && a.skill && a.actor.ch.skills[a.skill.slot]; if (p.onCourt && sim.players.includes(a.actor) && s && (s.tags || []).includes('Modify Results')) k.self('kfR2', ['Strength', 'Spirit'], P('R2', 0), {max: P('R2', 1) / P('R2', 0)}); });
  { const ls = k.skill({slot: 'S3', name: 'Save (Leadership)', type: 'save', pct: () => P('S3', 8), cd: P('S3', 9)}); if (ls) ls.cond = () => maint(p) >= P('S3', 5); }   // 4.63.247: 60013151 BuffNumber G 5
  const sb = k.sk('S4');
  k.on('blockEnd', e => { if (sb && e.acts.some(a => a.skill === sb) && e.quality !== 'PERFECT') { sim.resetCd(sb); sim.addPB(p, 'kfSB', P('S4', 2), {filter: a => a.type === 'block', ref: 'Block', dur: {touch: 99}, stackless: true}); } });
  k.on('action', a => { if (a.actor === p && a.type === 'block' && a.skill !== sb) sim.removeBuff(p, 'kfSB'); });
  // R4 only while he is on the court: from the bench or behind the libero he gives nothing (up to 4.36.2 it worked from
  // the bench too, which did not show while he always came in after rally 2)
  // rule kfR4AfterSub (4.63.236): once he has stood on the court it goes on after he is subbed out (screenshot, no capture yet);
  // a Kuroo who never came in still gives nothing
  // 4.63.247: game data 60015411 has no trigger (no ComeOnPlayer): it works from the bench as well (rule kfR4AfterSub kept for the old behaviour)
  const r4on = () => sim.cc.kfR4AfterSub === 'court' ? (p.onCourt || (p.everOnCourt && !p.behindLibero)) : true;
  if (k.has('R4')) {
    k.aura({stat: 'Strength', val: () => Math.min(P('R4', 1), P('R4', 0) / 100 * p.sec('Strength')), who: q => q !== p, when: r4on});
    k.aura({stat: 'Spirit', val: () => Math.min(P('R4', 1), P('R4', 0) / 100 * p.sec('Spirit')), who: q => q !== p, when: r4on});
    k.aura({stat: 'Strength', val: P('R4', 3), who: q => q === p && maint(p) > P('R4', 2)});
  }
};

// ---------------------------------------------------------------- Daichi Sawamura (School Flag)
K[6002] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  const F = 'dfFly';
  // Fly is counted again at the start of every round and does not pile up: one stack per Karasuno player on the court
  // (Daichi too), one more with R2 from five (videos by CYCLE, 06.09.2026, and Python, 14.09.2026: the buff lasts one
  // rally). Only these stacks give the +500 Power Attack and Receive (the buffs dfFly and dfFlyr): raised to 4 by the
  // School Flag bond, Daichi had +500 with one Karasuno player on the court and +1,000 with two. The stacks the bond adds
  // (bond) count as Fly for everything else (CYCLE: the +20 % ATK and DEF Technique from four stacks worked).
  let bond = 0;
  const fly = () => sim.stacks(p, F) + bond;
  p.st.fly = fly;
  p.st.addFly = n => { if (n > 0) bond += Math.max(0, Math.min(n, P('S1', 5) - fly())); };
  k.on('turnStart', () => {
    bond = 0; sim.removeBuff(p, F); sim.removeBuff(p, F + 'r');
    const kar = sim.court().filter(q => q.school === 'Karasuno').length;
    // 4.63.247: from the bench only the R2 stack (60025221 has no court condition)
    if (!p.onCourt) { if (k.has('R2') && kar >= P('R2', 2)) k.self(F, 'Power', P('S1', 3), {mode: 'flat', max: P('S1', 5), add: P('R2', 3)}); return; }
    let n = Math.floor(kar / P('S1', 1)) * P('S1', 2);
    if (k.has('R2') && kar >= P('R2', 2)) n += P('R2', 3);
    if (n) { k.self(F, 'Power', P('S1', 3), {mode: 'flat', max: P('S1', 5), add: n}); k.self(F + 'r', 'Receive', P('S1', 4), {mode: 'flat', max: P('S1', 5), add: n}); }
  });
  k.on('action', a => {
    const f = fly(); if (!f || !sim.players.includes(a.actor)) return;
    // 4.63.247: the S3 part has no court condition (60023111), it goes to the court (target 100)
    for (const q of sim.court()) k.buff(q, 'dfS3', 'Basic', P('S3', 1) * f, {dur: {nc: P('S3', 2)}, replace: true, stackless: true});
    // rule dfS1Touch (4.63.224, JP captures 19.11.2026): S1 gives its own Basic +1/1.5/2 % per Fly on every touch of your
    // players, for 2 net crossings, next to the S3 buff (server buff 6002112x: 9 % beside 12 % and 8 % beside 6 %)
    if (!p.onCourt) return;
    if (sim.cc.dfS1Touch !== false && k.has('S1')) for (const q of sim.players) k.buff(q, 'dfS1', 'Basic', P('S1', 6) * f, {dur: {nc: P('S1', 7)}, replace: true, stackless: true});
    if (f >= P('S3', 5) && a.crit) sim.heal(a.actor, P('S3', 7), 'Daichi S3');
    if (k.has('R4') && a.actor === p && a.crit) sim.dfNextStr = P('R4', 2);
  });
  k.on('preAction', a => { if (isSpike(a) && sim.dfNextStr) { a.critStr = (a.critStr || 0) + sim.dfNextStr; sim.dfNextStr = 0; } });
  k.aura({stat: 'AtkTech', val: () => (fly() >= P('S3', 3) ? P('S3', 4) : 0) + (k.has('R2') && fly() >= P('R2', 0) ? P('R2', 1) : 0), who: () => true, when: () => p.onCourt});
  k.aura({stat: 'DefTech', val: () => (fly() >= P('S3', 3) ? P('S3', 4) : 0) + (k.has('R2') && fly() >= P('R2', 0) ? P('R2', 1) : 0), who: () => true, when: () => p.onCourt});
  // S3 from six Fly: the Ultimates' maximum cooldown is shorter while Daichi has six stacks and stands on the court (with
  // Fly counted every round it is no longer for good once reached)
  let cdSet = false;
  k.on('turnStart', () => { if (cdSet) return; cdSet = true; for (const q of sim.players) for (const s of q.skills) if (s.isUlt()) s.cdMods.push({get v() { return p.onCourt && fly() >= P('S3', 5) ? -P('S3', 6) : 0; }, src: 'Daichi S3'}); });
  // rule dfHeal6 (4.63.224, JP captures 19.11.2026): the 5 Stamina on your team's point only come from six Fly (6 Fly: after
  // every point, 4 Fly: never, in matches the team won every rally)
  k.on('score', () => { if (p.onCourt && (sim.cc.dfHeal6 === false || fly() >= P('S3', 5))) for (const q of sim.court()) sim.heal(q, P('S3', 8), 'Daichi S3'); });
  const es = k.sk('S2'); if (es) { es.before = a => a.bonus.push({ref: 'Power', pct: P('S2', 2) * fly()}); es.after = a => { if (a.crit) sim.nextSpikeBonus = (sim.nextSpikeBonus || 0) + P('S2', 3); }; }
  const sr = k.sk('S4'); if (sr) sr.before = a => { a.bonus.push({ref: 'Receive', pct: P('S4', 2) * fly()}); if (fly() > P('S4', 3)) a.forceCrit = true; };
};

// ---------------------------------------------------------------- Kotaro Bokuto (School Festival)
K[5505] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.aura({stat: 'Power', mode: 'flat', val: () => Math.min(P('S1', 3), Math.floor((sim.moraleGained || 0) / P('S1', 1)) * P('S1', 2)), who: q => q === p, when: () => p.onCourt});
  k.aura({stat: 'Awareness', val: P('S1', 4), who: q => q === p && sim.isAwakened()});
  // awakening is modified while he is on court: Basic +30% until he leaves
  k.on('awaken', () => { if (p.onCourt) { sim.permanentAwakening = true; sim.awakenPctOverride = P('S1', 5); } });
  let r2Morale = false; // R2: after your side exits the awakening, +120 morale at the start of the next round
  k.on('subOut', e => { if (e.p === p) { sim.permanentAwakening = false; sim.awakenPctOverride = null; sim.awakening = 0; sim.emit('awakenEnd', {}); r2Morale = false; } });
  // bokutoAlwaysAwake (off since 4.63.232, JP captures): awake from kick-off; the server awakens his side in rally 1 at 120 morale (awaken above)
  if (sim.cc.bokutoAlwaysAwake === true) k.on('matchStart', () => { if (p.onCourt) { sim.morale = 0; sim.awakenedOnce = true; sim.permanentAwakening = true; sim.awakenPctOverride = P('S1', 5); sim.emit('awaken', {}); } });
  const os = k.sk('S2'); if (os) os.before = a => { if (sim.isAwakened() && sim.opp.awakened) { a.bonus.push({ref: 'Serve', pct: P('S2', 2)}); for (const q of sim.players) for (const s of q.skills) if (s.isUlt()) sim.reduceCd(s, P('S2', 3)); } };
  k.on('turnStart', () => { if (p.onCourt) { if (r2Morale) { r2Morale = false; sim.addMorale(P('R2', 2)); } sim.addMorale(P('S3', 1)); sim.opp.awakened = sim.isAwakened(); } });
  k.on('turnEnd', () => { if (p.onCourt && sim.isAwakened()) k.self('boS3', 'Strength', P('S3', 2), {max: P('S3', 3) / P('S3', 2)}); });
  // S3 Strength and R4 spike stacks last until your side exits the awakening (video by CYCLE, 19.09.2026: Shirabu BB's Focused Set removes them)
  k.on('awakenEnd', () => { sim.removeBuff(p, 'boS3'); sim.removeBuff(p, 'boR4'); if (k.has('R2') && p.onCourt) r2Morale = true; });
  const fe = k.sk('S4'); if (fe) fe.before = a => { if (sim.isAwakened()) a.bonus.push({ref: 'Power', pct: P('S4', 2)}); };
  if (k.has('R2')) {
    // rule boR2Start (4.63.334, JP captures 16 of 16): the players on the court when the awakening starts get it, on both sides; a
    // player who comes in later does not (1 case). Off: everyone of our side who stands on the court at the moment
    // As in the game (55055211 our side, 55055212 the opponent) it is a buff on both sides, so an exhausted Bokuto starts it for nobody,
    // and one that is already there stays
    const both = () => [sim, sim.other].filter(S => S && S.players), off = () => { for (const S of both()) for (const q of S.players) S.removeBuff(q, S === sim ? 'boR2own' : 'boR2opp'); };
    k.aura({stat: 'Basic', val: P('R2', 0), who: q => q.onCourt, when: () => !sim.cc.boR2Start && p.onCourt && sim.isAwakened()});
    k.on('awaken', () => { if (!sim.cc.boR2Start) return; off(); const from = {kind: 'kit', p}; if (!p.onCourt || sim.rally > 0 && sim.exhAus({from, src: 'R2'}, p, true)) return;
      for (const S of both()) for (const q of S.court()) S.addBuff(q, S === sim ? 'boR2own' : 'boR2opp', 'Basic', P('R2', 0), {stackless: true, from, src: 'R2'}); });
    k.on('awakenEnd', () => { if (sim.cc.boR2Start) off(); });
    k.on('subOut', e => { if (e.p === p && sim.cc.boR2Start) off(); });
    k.aura({stat: 'Strength', val: P('R2', 1), who: q => q === p, when: () => sim.isAwakened()});
    k.on('skill', a => { if (a.actor === p && sim.isAwakened()) a.skill.cdLeft = 0; });
  }
  // rule boR4Debuff (4.63.334): at the rally start each player on the court loses one debuff, on both sides (55055413 our side, 55055414
  // the opponent; JP captures: the opponent 66 of 66, our side had none on the court). What a team puts on the opponent is a mark on a row
  // in its own sim (opp.debuffs), what a card puts on its own players is a real debuff; one of the two goes. TriggerOrder 1 in the table:
  // after the effects without an order, e.g. Komori (Winter Break) R4, whichever team serves
  if (k.has('R4')) k.on('startDone', () => {
    if (!sim.cc.boR4Debuff || !p.onCourt || !sim.isAwakened() || sim.exhAus({from: {kind: 'kit', p}, src: 'R4'}, p)) return;   // both rows need stamina
    const drop = (S, by) => { const rows = by ? by.oppLoseMark() : [], fr = S && S.court ? S.frontRow() : []; if (S && S.court) for (const q of S.court()) if (!rows.includes(fr.includes(q) ? 'front' : 'back')) S.removeRandomDebuff(q, P('R4', 2)); };
    drop(sim, sim.other); drop(sim.other, sim);
  });
  // 4.63.246: the stack comes before the spike and counts for it (55055411 BeforeSelectSkill); before: after the spike
  if (k.has('R4')) k.on('preAction', a => { if (a.actor === p && isSpike(a) && sim.isAwakened()) sim.addPB(p, 'boR4', P('R4', 0), {filter: isSpike, ref: 'Power', max: P('R4', 1) / P('R4', 0)}); });
};

// ---------------------------------------------------------------- Akinori Konoha (School Festival)
K[5506] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  const S = 'koSpirited';
  const sp = () => sim.stacks(p, S);
  let gainedThisRound = false;
  const addSp = n => { k.self(S, 'Power', P('S1', 2), {mode: 'flat', max: 99, add: n}); };
  k.on('turnStart', () => { gainedThisRound = false; });
  k.on('awaken', () => { if (p.onCourt && !gainedThisRound) { gainedThisRound = true; addSp(P('S1', 1)); } });
  k.on('turnEnd', () => { if (p.onCourt && sim.isAwakened() && !gainedThisRound) { gainedThisRound = true; addSp(P('S1', 1)); } });
  // rule koS1Keep (strict table: 55061111 counts the morale only while he is on the court, 55061112 gives the DEF Technique as a
  // buff of 1 set to all own players): the DEF Technique he built up stays after he is subbed out; off: only while he is on the court
  let koMg = 0, koOn = null;
  k.on('turnStart', () => { if (p.onCourt && koOn == null) koOn = sim.moraleGained || 0; });
  k.on('subOut', e => { if (e.p === p && koOn != null) { koMg += (sim.moraleGained || 0) - koOn; koOn = null; } });
  k.on('subIn', e => { if (e.p === p) koOn = sim.moraleGained || 0; });
  const koDef = () => sim.cc.koS1Keep ? koMg + (p.onCourt && koOn != null ? (sim.moraleGained || 0) - koOn : 0) : (sim.moraleGained || 0);
  k.aura({stat: 'DefTech', val: () => Math.min(P('S1', 7), Math.floor(koDef() / P('S1', 5)) * P('S1', 6)), who: () => true, when: () => p.onCourt || (sim.cc.koS1Keep && p.everOnCourt)});
  const rr = k.sk('S2'); if (rr) { rr.ultIf = () => sim.isAwakened(); rr.before = a => { if (sim.isAwakened()) a.bonus.push({ref: 'Receive', pct: P('S2', 2)}); }; }
  const as = k.sk('S4');
  if (as) sim.addCdMod(as, -P('S3', 5), 'Konoha S3');
  k.on('preAction', a => {
    if (a.actor === p && DEF[a.type] && sp() < P('S3', 1)) { a.forceCrit = true; a.bonus.push({ref: a.stat, pct: P('S3', 2)}); }
    if (a.actor === p && k.has('R2')) a.bonus.push({ref: a.stat, pct: P('R2', 0) * sp()});
  });
  // the +150 % Reflex and Spirit for a defensive skill only while Konoha is on the court, like the whole skill text
  // ("While ... on the court"). 4.63.5 and 4.63.6 also gave it from the bench (after CYCLE's test video of 25.10.2026,
  // where Komi seemed to get it with Konoha on the bench); corrected on 06.11.2026: it does not work from the bench.
  // 4.63.246: only with fewer than {1} = 4 [Spirited] stacks (55063121-23 BuffNumber(55061121) L 4)
  // 4.63.247: also from the bench (no ComeOnPlayer in 55063121-23); there once, as his cooldown does not run on the bench
  let koBench = false;
  k.on('subIn', e => { if (e.p === p) koBench = true; });
  // rule koS3Bench 'cd' (strict table, 55063121-23 without ComeOnPlayer): from the bench every time his S4 is ready, also after he
  // was subbed in or out; the cooldown that the part sets (LetSkillCD 55064111) runs on the bench like every other cooldown
  k.on('skillStart', a => { if ((p.onCourt || !koBench || sim.cc.koS3Bench === 'cd') && sim.players.includes(a.actor) && DEF[a.type] && sp() < P('S3', 1) && as && as.cdLeft <= 0 && a.actor !== p) { if (!p.onCourt) koBench = true; as.cdLeft = as.maxCd(); k.buff(a.actor, 'koS3', ['Reflex', 'Spirit'], P('S3', 3), {dur: {nc: P('S3', 4)}, stackless: true}); } });
  k.aura({stat: 'Strength', val: P('S3', 7), who: q => q === p && sp() >= P('S3', 6)});
  // 4.63.247: table part 55063124 (not in the skill text): his spike skill with 4 or more [Spirited] gives him Power ATK +12400 for 2 nc
  k.on('preAction', a => { if (a.actor === p && isSpike(a) && a.isSkill && sp() >= P('S3', 1)) k.self('koS3x', 'Power', 12400, {mode: 'flat', dur: {nc: 2}, stackless: true}); });
  k.aura({stat: 'Power', mode: 'flat', val: () => sp() >= P('S3', 6) ? P('S3', 8) * sp() : 0, who: q => q === p});
  if (as) {
    as.before = a => { if (sp() >= P('S4', 2)) a.forceCrit = true; };
    as.after = a => {
      if (sp() >= P('S4', 2)) {
        as.cdLeft = 0;
        if (k.has('R2') && sp() >= P('R2', 1)) { if (!sim.isAwakened()) sim.addMorale(P('R2', 2)); else for (const q of sim.players) k.buff(q, 'koR2', ['Strength', 'Spirit'], P('R2', 3), {max: P('R2', 4)}); }
        const b = p.buffs.find(x => x.key === S); if (b) { b.stacks -= P('S4', 3); if (b.stacks <= 0) sim.removeBuff(p, S); }
      }
    };
  }
  if (k.has('R4')) { k.on('matchStart', () => addSp(P('R4', 0))); k.on('turnStart', () => { if (as) as.baseCd = sim.isAwakened() ? 8 - P('R4', 1) : 8; }); }
  // R2's +30 % Strength and Spirit last "until AKINORI KONOHA (School Festival) leaves the court" (skill text): they end
  // when he is substituted out (06.11.2026; up to 4.63.17 they stayed for the rest of the match)
  k.on('subOut', e => { if (e.p === p) for (const q of sim.players) sim.removeBuff(q, 'koR2'); });
};

// ---------------------------------------------------------------- Haruki Komi (School Festival, libero)
K[5507] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  const moraleTag = q => Object.values(q.ch.skills).some(s => (s.tags || []).includes('Team Morale'));
  // S1 needs him on the court (game data: skills 55071111 / 55071132 trigger with ComeOnPlayer), before 4.63.246 it also worked from the bench
  k.on('turnStart', () => {
    if (!p.onCourt) { p.st.kmCrit = false; return; }
    const n = sim.court().filter(moraleTag).length;
    if (n) { sim.addMorale(P('S1', 2) * n); k.self('kmS1', ['Receive', 'Save'], Math.min(P('S1', 4), P('S1', 3) * n), {dur: {turn: P('S1', 5)}, replace: true, stackless: true}); }
    p.st.kmCrit = n > P('S1', 6);
  });
  k.on('preAction', a => {
    if (a.actor !== p) return;
    if (a.type === 'receive' && p.st.kmCrit) a.forceCrit = true;
    if (k.has('R4') && (sim.isAwakened() || p.st.kmAwThisRound)) a.bonus.push({ref: a.stat, pct: P('R4', 2)});
  });
  // S2's "the first Save resulting from the opponent's block in each round is guaranteed to be PERFECT" has no trigger here:
  // the engine has no save after the opponent's block (that block only costs stamina), saves follow a BAD receive
  const sr = k.sk('S2'); if (sr) sr.before = a => { if (sim.isAwakened()) a.forceCrit = true; };
  // R2: after a PERFECT save of his, the next spiker has +2000 Power Attack for the round (up to 4.63.3 missing)
  if (k.has('R2')) {
    let next = false;
    k.on(HFH.touchEvt(sim), a => { if (a.actor === p && a.type === 'save' && a.quality === 'PERFECT') next = true; });
    k.on('preAction', a => { if (next && isSpike(a)) { next = false; k.buff(a.actor, 'kmR2', 'Power', P('R2', 2), {mode: 'flat', dur: {turn: P('R2', 3)}, stackless: true}); } });
  }
  const de = k.sk('S4');
  k.on('awakenEnd', () => { if (p.onCourt && de) { sim.resetCd(de); k.self('kmS3', 'Receive', P('S3', 1), {dur: {touch: 99}, stackless: true}); } });
  k.on('action', a => { if (a.actor === p && a.type === 'receive') sim.removeBuff(p, 'kmS3'); if (a.actor === p && k.has('R4')) sim.nextSpikeBonus = Math.max(sim.nextSpikeBonus || 0, P('R4', 0)); });   // 4.63.247: replaces, does not add up (55075412)
  if (de) {
    de.after = () => { if (sim.isAwakened() && p.onCourt) de.cdLeft = 0; };
    de.before = a => { const s = sim.lastOppSpike || {}; a.bonus.push({ref: 'Receive', pct: s.sub === 'quick' ? P('S4', 3) : P('S4', 2)}); };
  }
  k.aura({stat: 'DefTech', val: P('S3', 2), who: q => q === p && sim.isAwakened()});
  k.on('awaken', () => { p.st.kmAwThisRound = true; });
  k.on('turnEnd', () => { if (p.onCourt && (sim.isAwakened() || p.st.kmAwThisRound)) k.self('kmS3s', 'Spirit', P('S3', 3), {max: P('S3', 4) / P('S3', 3)}); p.st.kmAwThisRound = false; });
  if (k.has('R2')) k.aura({stat: 'Receive', mode: 'flat', val: () => P('R2', 0) + (sim.opp.awakened ? P('R2', 1) : 0), who: q => q === p && sim.isAwakened()});
};

// ---------------------------------------------------------------- Kei Tsukishima (Halloween)
K[6101] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.on('action', a => {
    if (a.actor === p) k.self('thIntel', ['Quick', 'Block'], P('S1', 2), {max: P('S1', 3)});
    if (p.onCourt && a.crit && (isSpike(a) || a.type === 'block')) sim.oppDebuff(isSpike(a) ? 'front' : 'all', 'thImp', 8);
  });
  const hh = k.sk('S2'), rib = k.sk('S4');
  // 4.63.247 (61012121/22): every spike of his in a round without a serve of ours, this spike included, at most every 2 nc
  let thHHnc = -99; k.on('preAction', a => { if (a.actor === p && isSpike(a) && sim.servingSide === 'opp' && sim.ncTotal - thHHnc >= 2) { thHHnc = sim.ncTotal; k.self('thHH', 'Quick', P('S2', 2), {mode: 'flat', dur: {nc: P('S2', 3)}, stackless: true}); } });
  // 4.63.247 (61013111 counts every gained [Intel] for the match, 61013121 at the round end: +{2} % per stack up to {3} % on Quick, Set,
  // Block, Receive, Serve and Save, not Power)
  let thTot = 0; k.on('action', a => { if (a.actor === p) thTot = Math.min(99, thTot + 1); });
  k.on('turnEnd', () => { sim.removeBuff(p, 'thIntel'); if (thTot) sim.addPB(p, 'thS3', Math.min(P('S3', 3), P('S3', 2) * thTot / P('S3', 1)), {ref: null, filter: a => !isPower(a), replace: true, stackless: true}); });
  if (k.has('R2')) k.on('oppTouch', () => { if (p.onCourt) sim.oppDebuff('all', 'thImp', 4); });   // 4.63.247: 61015211, missing before
  k.on('oppSpike', () => { if (sim.oppHasDebuff('any')) p.st.thBlockCrit = Math.min(P('S3', 4), (p.st.thBlockCrit || 0) + 1); });
  k.on('preAction', a => { if (a.actor === p && a.type === 'block' && p.st.thBlockCrit) { a.forceCrit = true; p.st.thBlockCrit--; } });
  if (rib) {
    rib.after = () => { if (sim.serveSkillThisRally) { rib.cdLeft = 0; k.self('thS3b', 'Block', P('S3', 5), {mode: 'flat', dur: {turn: 1}, stackless: true}); } };
    k.on('skillStart', a => { if (a.actor !== p && a.type === 'block' && a.isUlt) { sim.resetCd(rib); k.self('thRIB', 'Block', P('S4', 2), {mode: 'flat', dur: {turn: P('S4', 3)}, stackless: true}); if (k.has('R2')) p.st.thNextBlock = P('R2', 5); } if (k.has('R2') && a.actor !== p && isSpike(a) && a.isUlt) p.st.thNextSpike = P('R2', 4); });
  }
  k.on('preAction', a => {
    if (a.actor !== p) return;
    if (isSpike(a) && p.st.thNextSpike) { a.bonus.push({ref: 'Quick', pct: p.st.thNextSpike}); p.st.thNextSpike = 0; }
    if (a.type === 'block' && p.st.thNextBlock) { a.bonus.push({ref: 'Block', pct: p.st.thNextBlock}); p.st.thNextBlock = 0; }
  });
  k.on('action', a => { if (a.type === 'serve' && a.isSkill) sim.serveSkillThisRally = true; });
  k.on('turnStart', () => { sim.serveSkillThisRally = false; });
  if (k.has('R4')) {
    k.aura({stat: 'Spirit', val: P('R4', 1), who: q => q === p && rib && rib.maxCd() !== P('R4', 0)});
    k.aura({stat: 'Strength', val: P('R4', 3), who: q => q === p && hh && hh.maxCd() !== P('R4', 2)});
  }
};

// ---------------------------------------------------------------- Tadashi Yamaguchi (Halloween)
K[6102] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('yaS1', ['Serve', 'Receive'], P('S1', 1));
  let effort = 0, consumed = 0;
  k.on('skillStart', a => { if (!p.onCourt && a.isUlt) effort += P('S1', 2); });
  k.on('oppUlt', () => { if (sim.cc.yaEffOpp && !p.onCourt) effort += P('S1', 2); });   // rule yaEffOpp: "a player on either side casts an Ultimate"
  k.on('ult', () => {});
  k.on('turnEnd', () => {
    // rule yaS3Keep (4.63.291 for Global, 4.63.326 also for JP): below 5 stacks 61023112 counts the stacks but does not remove them;
    // JP captures: 9 of 9 rallies that ended with fewer than 5 stacks kept them, and the used-up counter grew all the same
    const keep = sim.cc.yaS3Keep !== false;
    const n = Math.min(P('S3', 1), effort); if (!n) return; if (!(keep && n < P('S3', 1))) effort -= n; consumed += n;
    // 4.63.247: the total used up in the match counts (61023111 match counter), not only this round
    k.self('yaS3', 'Serve', P('S3', 3) * consumed, {mode: 'flat', max: 1, replace: true, stackless: true});
    sim.addPB(p, 'yaS3p', P('S3', 4) * consumed, {filter: a => a.type === 'serve', ref: 'Serve', replace: true, stackless: true});
    if (k.has('R2') && consumed > P('R2', 1)) k.self('yaR2s', 'Strength', P('R2', 2), {stackless: true});
  });
  k.aura({stat: 'Serve', val: () => effort * P('S1', 3), who: q => q === p});
  k.on('score', () => { if (sim.servingSide === 'us' && sim.atSlot(1) === p && sim.points.us - 1 < sim.points.opp && !sim.isAwakened()) sim.addMorale((sim.cc.awakening && sim.cc.awakening.at) || 120); });   // 4.63.247: 61021131
  k.on('score', () => { if (sim.servingSide === 'us' && sim.atSlot(1) === p) for (const q of sim.players) k.buff(q, 'yaS3t', ['AtkTech', 'DefTech'], P('S3', 5), {max: P('S3', 6)}); });
  const uw = k.sk('S4'); if (uw) uw.before = a => { a.forceCrit = true; };
  if (k.has('R2')) {
    const ready = () => p.skills.some(s => s.type === 'serve' && s.cdLeft <= 0);
    k.aura({stat: 'AtkTech', val: P('R2', 0), who: () => true, when: ready}); k.aura({stat: 'DefTech', val: P('R2', 0), who: () => true, when: ready});
  }
  if (k.has('R4')) {
    k.on('turnStart', () => { if (!p.onCourt || !uw) return; if (uw.cdLeft <= 0) k.self('yaR4', 'Serve', P('R4', 0), {mode: 'flat', dur: {turn: 1}, stackless: true}); else sim.resetCd(uw); });
    // 4.63.247 (61025431 RoundStart & ComeOnPlayer, scaled by the used-up stacks 61023111): every round on the court, not only at the sub-in
    k.on('turnStart', () => { if (!p.onCourt || !consumed) return; const v = Math.min(P('R4', 3), consumed * P('R4', 2)); for (const q of sim.court()) k.buff(q, 'yaR4t', ['AtkTech', 'DefTech'], v, {stackless: true, replace: true}); });
  }
};

})(typeof window !== 'undefined' ? window : globalThis);
