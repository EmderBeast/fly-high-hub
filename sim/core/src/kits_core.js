/* HFH Simulator – hand-written kits (core team, part 1). */
(function (root) {
'use strict';
const HFH = root.HFH, K = HFH.KITS;
const isSpike = HFH.isSpike, isPower = HFH.isPower, isQuick = HFH.isQuick;
const spec = sim => sim.specialty;
const ultSkills = p => p.skills.filter(s => s.isUlt());

// ---------------------------------------------------------------- Korai Hoshiumi (Winter Sports)
K[5701] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S1 Dominant Player. 4.63.196: the stack comes before the touch and already counts for it (server, match team2b, 17.11.2026:
  // the buff 57011123/57011133 arrives 17-22 frames before the player's block or spike; Kuroo's Block W was 12 % of his base
  // value too low when it came after the action)
  let own = 0, ownAt = -1, ownSk = -1; k.on('skillStart', a => { if (a.actor === p) ownSk = sim.rally; });
  const s1Touch = a => {
    if (!p.onCourt) return; const q = a.actor; if (!HFH.hasBlockSkill(q)) return;
    if (q === p && sim.flow('korS1Full')) { if (ownAt !== sim.rally) { ownAt = sim.rally; own = 0; } if (++own > (sim.rally === 1 && sim.flow('korS1Third') && !(k.has('R4') && (ownSk === 1 || a.isSkill)) ? 3 : 2)) return; }   // rule korS1Full: Korai himself gains at most 2 stacks a rally (27 of 27; in rally 1 of one account 3; korS1Third)
    k.buff(q, 'korS1', 'BlockPowerQuick', P('S1', 1), {max: P('S1', 2), dur: {turn: P('S1', 3)}, own: k.sim.cc.stackTimers !== false});
    if (q.hasBlockUlt()) k.buff(q, 'korS1u', 'BlockPowerQuick', P('S1', 4), {max: P('S1', 5), dur: {turn: P('S1', 6)}, own: k.sim.cc.stackTimers !== false});
  };
  // rule korS1Block: a block is calculated before the stack it gives (609 of 609 blocks where one can tell), a spike after it (all others)
  k.on('preAction', a => { if (!(sim.cc.korS1Block && a.type === 'block')) s1Touch(a); });
  k.on('action', a => { if (sim.cc.korS1Block && a.type === 'block') s1Touch(a); });
  k.on('freeRecv', a => { if (sim.cc.korS1Free) s1Touch(a); });   // rule korS1Free: a received free ball is a touch as well (166 of 169)
  // rule korS1Won (raw captures 31.12.2026): each stack runs 2 rallies on its own, won or lost, and a full stack takes no new one: 5,688 of
  // 5,688 gains and 4,786 of 4,786 rally ends in 94 matches
  // The stacks go when we win the rally (rule korS1Won, 4.55). Kuroo-Blocks video 03.11.2026: on Kuroo they stood at his 2nd
  // block of a rally ("2 Scoring Turn(s)") and were gone at the 1st block of the next rally after each of the 7 won rallies;
  // after the lost 1st rally they still stood there with "1 Scoring Turn(s)". Up to 4.54 they lasted 2 rallies after each touch.
  k.on('turnEnd', e => { if (e.winner === 'us' && !sim.cc.korS1Won) for (const q of sim.players) { sim.removeBuff(q, 'korS1'); sim.removeBuff(q, 'korS1u'); } });
  // S2 Versatile Attacks: three ball contact skills
  const r4 = k.has('R4');
  const vs = {ultIf: () => r4, ctype: null, pickAsSkill: true};
  k.replace('S2', Object.assign({}, vs, {name: 'Versatile: Jump Serve', type: 'serve', ctype: 'serve', pct: () => P('S2', 1), cd: P('S2', 2),
    after: () => k.self('korJS', 'PowerQuick', P('S2', 3), {mode: 'flat', dur: {turn: P('S2', 4)}, stackless: true})}));
  const vr = k.skill(Object.assign({}, vs, {slot: 'S2', name: 'Versatile: Receive', type: 'receive', ctype: 'receive', pct: () => P('S2', 5), cd: P('S2', 6)}));
  // 4.63.250: at least cc.korRecvMinCd net crossings (Garena captures: never a second Versatile Receive in one rally, see engine.js)
  // rule ukaiAllUlts: Coach Ukai's cut on this skill lowers the floor too (3 - 2 = 1, the captures show receives 2 net crossings apart)
  vr.minCd = () => Math.max(0, (+sim.cc.korRecvMinCd || 0) + (sim.cc.ukaiAllUlts ? vr.cdMods.reduce((x, m) => m.src === 'Ukai' ? x + m.v : x, 0) : 0));
  k.skill(Object.assign({}, vs, {slot: 'S2', name: 'Versatile: Block', type: 'block', ctype: 'block', pct: () => P('S2', 7), cd: P('S2', 8)}));
  k.on('matchStart', () => {
    const bq = sim.specActive('block') || sim.specActive('quick'), pr = sim.specActive('power') || sim.specActive('receive');
    if (bq) { k.self('korS2b', 'Block', P('S2', 9), {mode: 'flat'}); sim.addPB(p, 'korS3b', P('S3', 14), {filter: a => a.type === 'block', ref: 'Block'}); }
    if (pr) { k.self('korS2r', 'Receive', P('S2', 10), {mode: 'flat'}); sim.addPB(p, 'korS3r', P('S3', 15), {filter: a => a.type === 'receive', ref: 'Receive'}); }
    // R2: counter bonus
    if (k.has('R2') && sim.counter) {
      k.self('korR2c', 'Power', P('R2', 6));
      // "matching specialty stats": the stat of the specialty that is countered (in the game: Power 5 against a Receive
      // opponent gives Power ATK +20 % and Receive +20 %, buff window 31.10.2026)
      // rule korR2Own: it is the stat of our own specialty (skills 57017121-24 TeamSpecific 0-3; 431 of 431 captures with the bonus,
      // 17.11.-24.12.2026: Power team buff 57017121 Power, Quick 57017122, Block 57017123, Receive 57017124), so a Power team gets Power twice
      const m = {power: 'Power', quick: 'Quick', block: 'Block', receive: 'Receive'}[sim.cc.korR2Own ? sim.counterSpec : HFH.COUNTERS[sim.counterSpec]];
      if (m) k.self('korR2c2', m, P('R2', 7));
    }
  });
  // S3 All-Rounder
  const WR = 'korWR';
  const addWR = n => k.self(WR, 'Basic', P('S3', 2), {max: P('S3', 3), add: n});
  k.on('skillStart', a => {
    if (!sim.specialty || !p.onCourt) return;   // 4.63.247: only on the court (57013111-41 ComeOnPlayer)
    const mt = HFH.specMatch(sim.specialty, a);
    if (mt) addWR(P('S3', 1));
    if (a.actor === p && a.isUlt && mt) addWR(P('S3', 4));
  });
  const strCheck = () => {
    if (p.sec('Awareness') > P('S3', 8)) k.self('korS3s', 'Strength', P('S3', 9), {dur: {turn: P('S3', 10)}, stackless: true});
    if (p.sec('Reflex') > P('S3', 11)) k.self('korS3p', 'Spirit', P('S3', 12), {dur: {turn: P('S3', 13)}, stackless: true});
  };
  // 4.63.187 (rule korS3Round): the Strength/Spirit check runs at the end of a rally (skill table: once per round) and the buff
  // holds for the next rally; an active one runs out at that moment instead, so it is there every other rally (CC capture
  // 17.11.2026, all 12 rallies). Up to 4.63.186 it was checked at every skill.
  // 4.63.302 (rule korS3R4): with R4 the check finds no alternation: in 22 of 22 rallies after the first the buff was renewed at
  // the end of the rally whenever Awareness/Reflex were still above the limit (Global CC captures 08./09.12.2026, Korai S3 Lv3 R4:
  // buff 57013165 "-+" at every rally end, off only after a rally ending with Awareness 0.33 / 0.15). Without R4 (S3 Lv1, R2) it
  // stays every other rally (10 Global CC captures 06./07.12.2026). Rule korS3R1: in both cases Korai gets it in the middle of
  // rally 1 at the first touch with Awareness/Reflex over the limit (10 of 10 captures, frames 31-58), not only from rally 2.
  // 4.63.305 (rule korS3Pos1): it is not R4 but his place in the lineup. 303 Global captures with Korai (06.-09.12.2026): on
  // Platz 1 (first entry of the formation, the first server) the renewed buff is taken off again at every second rally end
  // (372 of 386 rally ends with the buff on and Awareness/Reflex over the limit), on any other place it stays (946 of 948), with
  // or without R4. Tables (Global = JP): 57013162/63 GetProperty 12/9 > 10000, TimePoint 7, CDType 3 (rallies) CDValue 1; buffs
  // 57013164/65 Time 3/1, OverlayLimit 1; no R4 row touches them. korS3Pos1: false = the rule of 4.63.302 (korS3R4: R4 = every rally).
  const every = () => sim.cc.korS3Pos1 !== false ? !(p.starter && p.homeSlot === 1) : (sim.cc.korS3R4 !== false && k.has('R4'));
  let s3Next = null, s3Had = {s: false, p: false};
  // rule korS3Cd (captures 18.11.-16.12.2026): the check runs whenever Awareness/Reflex are over the limit and is free again after each rally end
  // (57013162/63 CDType 3). If it finds the buff at a rally end, it only renews it: on Platz 1 the buff then goes all the same (entry
  // count 0, time 1), so the next one can come at the following rally end; on any other place it stays. If the values are too low at the
  // rally end, the buff ends and the check stays free: it comes in the next rally as soon as a value is over the limit, for the serve too.
  const pos1 = p.starter && p.homeSlot === 1, s3St = {s: {on: false, free: true}, p: {on: false, free: true}};
  // rule korS3Stay: on slot 1 the renewed bonus stays when it stands since the last rally end and his own S1 stack was empty after that end; with both bonuses
  // standing only Spirit stays (355 of 355 rally ends in 49 matches). Needs korS1Full and korS1Third, else the stack never runs empty in time
  let s1Left = 0; k.on('turnStart', () => { s1Left = sim.stacks(p, 'korS1'); });
  const s3Of = {s: ['korS3s', 'Strength', 9, 'Awareness', 8], p: ['korS3p', 'Spirit', 12, 'Reflex', 11]};
  const s3Run = end => { const spiOld = end && s3St.p.on && s3St.p.since; for (const x of ['s', 'p']) {
    const st = s3St[x], [key, stat, val, prop, lim] = s3Of[x], high = p.sec(prop) > Math.min(100, P('S3', lim));   // the table has 100 % for both, the text 105 % for Awareness
    if (end) { const was = st.on; st.free = !high; st.on = high && !(was && pos1 && !(sim.flow('korS3Stay') && sim.flow('korS1Full') && sim.flow('korS1Third') && st.since && !s1Left && !(x === 's' && spiOld))); if (was && !st.on) sim.removeBuff(p, key); if (st.on && !was) { k.self(key, stat, P('S3', val), {stackless: true}); if (!(st.on = sim.stacks(p, key) > 0)) st.free = true; } st.since = st.on; }
    else if (high && st.free) { st.free = false; if (!st.on) { st.since = false; k.self(key, stat, P('S3', val), {stackless: true}); st.on = sim.stacks(p, key) > 0; if (!st.on) st.free = true; } }
  } };
  const liveCheck = () => {
    if (sim.cc.korS3Round === false) return;
    if (sim.cc.korS3Cd) { s3Run(false); return; }
    if (!every() && !(sim.cc.korS3R1 !== false && sim.rally === 1)) return;
    if (!sim.stacks(p, 'korS3s') && p.sec('Awareness') > P('S3', 8)) { k.self('korS3s', 'Strength', P('S3', 9), {stackless: true}); s3Had.s = true; }
    if (!sim.stacks(p, 'korS3p') && p.sec('Reflex') > P('S3', 11)) { k.self('korS3p', 'Spirit', P('S3', 12), {stackless: true}); s3Had.p = true; }
  };
  k.on('turnEnd', () => {
    if (sim.cc.korS3Round === false) return;
    if (sim.cc.korS3Cd) return;   // endCheck
    const e = every();
    s3Next = {s: (e || !s3Had.s) && p.sec('Awareness') > P('S3', 8), p: (e || !s3Had.p) && p.sec('Reflex') > P('S3', 11)};
  });
  // the end check comes behind the other effects of the rally end: Hirugami's R4 (57025421, +50 to +120 % Reflex) already counts,
  // and what ends with the rally (Kenma's [Maintain], 58011124) still counts (captures)
  k.on('endCheck', () => { if (sim.cc.korS3Cd && sim.cc.korS3Round !== false) s3Run(true); });
  k.on('turnStart', () => { if (sim.cc.korS3Round === false || !s3Next) return; sim.removeBuff(p, 'korS3s'); sim.removeBuff(p, 'korS3p'); if (s3Next.s) k.self('korS3s', 'Strength', P('S3', 9), {stackless: true}); if (s3Next.p) k.self('korS3p', 'Spirit', P('S3', 12), {stackless: true}); s3Had = {s: s3Next.s, p: s3Next.p}; s3Next = null; });
  // 4.63.247: R4 makes every serve, receive and block of his critical (57018111-13, formulas 1, 2, 6, 7), skill or not
  if (k.has('R4')) k.on('preAction', a => { if (a.actor === p && ['serve', 'receive', 'block'].includes(a.type)) a.forceCrit = true; });
  k.on('skillStart', a => {
    if (a.actor !== p) return;
    const v = P('S3', 5) + P('S3', 6) * sim.stacks(p, WR);
    k.self('korS3a', ['Awareness', 'Reflex'], v, {dur: {nc: P('S3', 7)}, replace: true});
    // R2 spike power stacks
    if (k.has('R2')) {
      sim.addPB(p, 'korR2s', P('R2', 0), {filter: isSpike, ref: 'Power', max: P('R2', 1) / P('R2', 0), dur: {turn: P('R2', 2)}});
      if (a.isUlt) sim.addPB(p, 'korR2u', P('R2', 3), {filter: isSpike, ref: 'Power', max: P('R2', 4) / P('R2', 3), dur: {turn: P('R2', 5)}});
    }
    // R4: Versatile always critical; Strength/Spirit per Ultimate
    if (r4 && a.skill && a.skill.slot === 'S2') a.forceCrit = true;
    // 4.63.202: at most 4 stacks (buff 57018131 OverlayLimit 4; server, match team2b: never more than 4 at once), the text says 200 % = 5
    if (r4 && a.isUlt) k.self('korR4', ['Strength', 'Spirit'], P('R4', 0), {max: Math.min(4, P('R4', 1) / P('R4', 0)), dur: {turn: P('R4', 2)}, own: k.sim.cc.stackTimers !== false});
    if (sim.cc.korS3Round === false) strCheck(); else liveCheck();
  });
  k.on('preAction', a => { if (a.actor !== p || a.isSkill) return; if (sim.cc.korS3Round === false) strCheck(); else liveCheck(); });
  // rule korS3Cd: every change of the values counts, a teammate's buff too (55013132 of Oikawa raises it in the middle of a rally)
  for (const ev of ['preAction', 'skill', 'action', 'ballCross']) k.on(ev, () => { if (sim.cc.korS3Cd && sim.cc.korS3Round !== false) s3Run(false); });
  // S4 Scoring Machine
  const sm = k.sk('S4');
  if (sm) sm.before = (a) => {
    const bq = sim.specActive('block') || sim.specActive('quick'), pr = sim.specActive('power') || sim.specActive('receive');
    if (bq) { const n = p.stat('Quick') / P('S4', 2), v = Math.min(P('S4', 4), (sim.flow('korS4Exact') ? n : Math.floor(n)) * P('S4', 3)); k.self('korSMq', 'Power', v, {dur: {nc: P('S4', 5)}, replace: true}); }
    if (pr) { a.bonus.push({ref: 'Power', pct: P('S4', 6)}); (a.critBonus = a.critBonus || []).push({ref: 'Power', pct: P('S4', 7)}); }
  };
  if (sm) sm.alsoSub = 'quick';
};

// ---------------------------------------------------------------- Sachiro Hirugami (Winter Sports)
K[5702] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  const uw = k.sk('S4'), fus = k.sk('S2');
  // S1: only while he is on the court, the +15 % Basic Stats branch after the ';' too (a test in the game, 02.11.2026)
  k.on('turnStart', () => {
    if (!p.onCourt) return;
    sim.addPB(p, 'hiruS1', P('S1', 1), {filter: a => a.type === 'block', ref: 'Block', max: P('S1', 2)});
    for (const q of sim.players) {
      const bu = q.skills.find(s => s.type === 'block' && s.isUlt()); if (!bu) continue;
      // rule ukaiAllUlts: the check "block Ult with a cooldown over 8" looks at the cooldown without Coach Ukai's cut, so both cuts
      // work together as in the game (Korai's Ult 8 - 4 - 2 = 2 in 138 of 138 uses; his Versatile: Block would fall from 10 to 8)
      const ukai = sim.cc.ukaiAllUlts && sim.cc.cdIsMax ? bu.cdMods.reduce((x, m) => m.src === 'Ukai' ? x - m.v : x, 0) : 0;
      const cdv = sim.cc.cdIsMax ? bu.maxCd() + ukai : bu.cdLeft;
      // the cooldown cut only reaches players who started the match on the court with him (test, 02.11.2026: Korai has to start
      // with Hirugami, or he never gets it; the other buffs still work)
      if (cdv > P('S1', 3)) { if (q.startCourt || (sim.cc.hiruCutSubs !== false && bu.ultBase)) for (const u of q.skills.filter(s => s.isUlt() && !(s.noHiruCut && !sim.cc.hwCdCut))) { if (sim.cc.cdIsMax) sim.addCdMod(u, -P('S1', 4), 'Hirugami S1'); else sim.reduceCd(u, P('S1', 4)); } }
      // lasts the whole set ("1 Set(s)" in the game's buff window, 31.10.2026)
      // 4.63.163: the same turn start checks the cooldown again after the cut (Effect Info in the game, 15.11.2026: in rally 1
      // Hirugami had "Ultimate Cooldown Reduced by 4" and "Basic Stats Up 15 %" together; before, the 15 % came one rally later)
      const cd2 = sim.cc.cdIsMax ? bu.maxCd() : bu.cdLeft;
      if (cd2 < P('S1', 5)) k.buff(q, 'hiruS1b', 'Basic', P('S1', 6), {stackless: true});
    }
  });
  // S2 follow-up: when using UW while FUS ready -> DEF tech, FUS on cooldown
  // the DEF Technique counts for this [UNASSAILABLE WALL] already (4.63.163; Stats Info at "Choose Blocker", 15.11.2026: DEF
  // Technique 45 % with the buff in the list, and his block of 377,854 fits 45 %, not 35 %); before, it came after the block
  if (uw) uw.before = a => { if (fus && fus.cdLeft <= 0) { k.self('hiruFUS', 'DefTech', P('S2', 2), {dur: {nc: P('S2', 3)}, stackless: true}); fus.cdLeft = fus.maxCd(); } if (sim.lastOppSpike && sim.lastOppSpike.crit) k.self('hiruUWr', 'Reflex', P('S4', 2), {dur: {touch: 1}, stackless: true}); };
  // S3 Role Swap. In the game's buff window (video 01.11.2026) the consumed stacks give "Role Swap" for the next scoring
  // turn only, and its value follows the stacks of the last turn (40 % after 8 touches, 30 % after 6), it does not
  // add up over the match. A double or triple block counts as one touch.
  sim.hiruTech = sim.hiruTech || 0;
  // rule hiS3Exh: with no stamina left he neither gains stacks nor uses them at the rally end, they wait (57023111/121 RemainEnergy 10000; captures
  // 31.12.2026: no stack in 569 of 569 actions at 0 stamina, one in 3,824 of 3,833 above; not used up in 156 of 156 rally ends at 0, used up in 427 of 427 above)
  let live = true; k.on('preAction', () => { live = !sim.cc.hiS3Exh || p.stamina > 0; });
  k.on('action', a => { if (live && p.onCourt && !(a.type === 'block' && a.blockers && a.blockers[0] !== a.actor)) k.self('hiruRS', 'Block', P('S3', 2), {max: 99}); });
  // rule hiS3Free: a received free ball counts like any receive (57023112: 63 of 63, captures 31.12.2026)
  k.on('freeRecv', () => { if (sim.cc.hiS3Free && p.onCourt && (!sim.cc.hiS3Exh || p.stamina > 0)) k.self('hiruRS', 'Block', P('S3', 2), {max: 99}); });
  // Only the players on the court when the stacks are consumed get the buffs: in the video the four players who came in
  // after rally 1 had none of them in rally 2 (Oikawa at 4:05: Reflex 4.8 %, Spirit 43.2 %, DEF Technique 6 %; Kuroo no
  // Role Swap in his buff list), Korai had "Role Swap" +40 % ATK/DEF Technique.
  sim.hiruTechOn = sim.hiruTechOn || new Set();
  k.on('turnEnd', () => {
    const n = sim.stacks(p, 'hiruRS'); sim.hiruTech = 0; sim.hiruTechOn = new Set(); if (!n || (sim.cc.hiS3Exh && p.stamina <= 0)) return; sim.removeBuff(p, 'hiruRS');
    sim.hiruTech = Math.min(P('S3', 5), Math.floor(n / P('S3', 3)) * P('S3', 4)); sim.hiruTechOn = new Set(sim.court());
    if (k.has('R4')) for (const q of sim.court()) { k.buff(q, 'hiruR4r', 'Reflex', P('R4', 4) * n, {dur: {turn: 2}, replace: true}); k.buff(q, 'hiruR4s', 'Spirit', P('R4', 5) * n, {dur: {turn: 2}, replace: true}); }
  });
  if (!sim.hiruTechAura) { sim.hiruTechAura = true; sim.aura({stat: 'AtkTech', val: () => sim.hiruTech, on: q => sim.hiruTechOn.has(q)}); sim.aura({stat: 'DefTech', val: () => sim.hiruTech, on: q => sim.hiruTechOn.has(q)}); }
  k.on('matchStart', () => { if (uw) { if (sim.cc.cdIsMax) sim.addCdMod(uw, -P('S3', 6), 'Hirugami S3'); else sim.reduceCd(uw, P('S3', 6)); } });
  // R2
  if (k.has('R2')) {
    k.on('oppSpike', e => { if (e.crit && p.onCourt) { if (uw) sim.reduceCd(uw, P('R2', 0)); k.self('hiruR2', 'Spirit', P('R2', 1), {dur: {nc: P('R2', 2)}, stackless: true}); } });
    k.skill({slot: 'R2', name: 'Jump Float Serve', type: 'serve', pct: () => P('R2', 3), cd: 6, after: () => { sim.opp.noMoraleTurns = P('R2', 5); }});
  }
  // R4 multi-block: counts for the block he takes part in, not only for the next ones (test videos 03.11.2026: Kuroo's first
  // block of a rally with Hirugami and a Lv1 partner gave exactly the 289,922 of a replay in which the buffs were already in
  // the buff window, 10,010 against 13,440 Block; with strong partners +36 % against weak ones). Up to 4.47 after the block.
  if (k.has('R4')) k.on('blockStart', e => {
    if (e.multi < 2 || !e.blockers.includes(p)) return;
    for (const q of sim.players) if (HFH.hasBlockSkill(q)) k.buff(q, 'hiruR4b', 'Basic', P('R4', 0), {dur: {turn: P('R4', 2)}, stackless: true});
    for (const q of sim.frontRow()) k.buff(q, 'hiruR4f', 'BlockPowerQuick', P('R4', 1),   /* 4.63.247: Power too (57025412 [3, 0, 1]) */ {mode: 'flat', dur: {turn: P('R4', 2)}, stackless: true});
  });
};

// ---------------------------------------------------------------- Toru Oikawa (School Festival)
K[5501] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  sim.attackTempo = 0; sim.tempoGained = 0;
  const gainTempo = n => { const before = sim.attackTempo; sim.attackTempo = Math.min(sim.cc.tempoCap !== false ? P('S1', 7) : 99, sim.attackTempo + n); sim.tempoGained += n; if (k.has('R2') && sim.cc.oiR2Touch === false) for (const q of sim.court().filter(q => q.role === 'S')) k.buff(q, 'oiR2t', ['Set', 'Serve'], P('R2', 3), {max: P('R2', 4) / P('R2', 3), add: n, dur: {nc: P('R2', 5)}}); };
  k.self('oiS1', 'Set', P('S1', 1));
  // R2 Set/Serve (rule oiR2Touch, 4.63.252): game data 55015231 = Set and Serve +2 % x counter 55011171 (one stack per [Attack Tempo]
  // gained, up to 10, the whole match), set when one of our setters touches the ball, for 2 net crossings (lent by 55015251).
  // Garena (7 CC matches): every one of ~430 such buffs on Oikawa was exactly +20 %. Up to 4.63.251 it held only the stacks of the
  // last gain (about 4 % at his Ults).
  k.on('preAction', a => {
    if (!k.has('R2') || sim.cc.oiR2Touch === false) return;
    const q = a.actor; if (!q || q.role !== 'S' || !q.onCourt || !sim.players.includes(q)) return;
    const v = Math.min(P('R2', 4), P('R2', 3) * Math.floor(sim.tempoGained / P('R2', 2)));
    if (v > 0) k.buff(q, 'oiR2t', ['Set', 'Serve'], v, {replace: true, stackless: true, dur: {nc: P('R2', 5)}});
  });
  // Inspired
  k.on('turnStart', () => {
    if (!p.onCourt) return;
    const d = sim.atSlot(HFH.C.DIAG[p.slot]);
    if (d && !d.isLibero) d.st.inspired = true;
  });
  // [Inspired] ends when the inspired player leaves the court, and also when Oikawa himself is substituted out
  // (a test in the game, 02.11.2026: the diagonal player lost the buff when Oikawa went to the bench)
  // (rule pcInspStay: the [Inspired] of the bond 1185 has no end)
  k.on('subOut', e => { if (e.p === p) { for (const q of sim.players) if (!q.st.inspBond) q.st.inspired = false; } else if (!e.p.st.inspBond) e.p.st.inspired = false; });
  const insp = q => q.onCourt && q.st.inspired && !(sim.cc.exhNoPassive && p.exh0);
  k.aura({stat: 'Awareness', val: P('S1', 2), who: insp}); k.aura({stat: 'Reflex', val: P('S1', 3), who: insp}); k.aura({stat: 'Basic', val: P('S1', 4), who: insp});
  k.aura({stat: 'Awareness', val: () => Math.min(P('S1', 7), sim.attackTempo) * P('S1', 6), who: q => q.onCourt});
  // rule tsNoTempo: Tsukishima's (FF) spike Ult gives no stack, every other Ult does (4 matches, 8 of 8 counts)
  k.on('action', a => {
    sim.oiLeadNew = 0;
    if (!sim.cc.oiTempoStart && insp(a.actor)) gainTempo(P('S1', 5));
    if (sim.cc.oiTempoStart !== 2 && p.onCourt && a.isUlt && !(sim.cc.tsNoTempo && a.actor.id === 5301 && a.type === 'spike')) gainTempo(P('S1', 8));
    // R2 "when your side's players perform exceptionally, Synchronized Pass's cooldown decreases by 1 net crossing". Rule oiR2:
    // 'act' = every critical action of a teammate (up to 4.63.194), 'nc' = at most once per net crossing (TEST)
    if (k.has('R2') && a.crit && a.actor !== p) { const sp = k.sk('S4'); const mode = sim.cc.oiR2 || 'act';
      if (sp && (mode !== 'nc' || sim.oiR2nc !== sim.ncTotal)) { sim.oiR2nc = sim.ncTotal; sim.reduceCd(sp, P('R2', 1)); } }
  });
  // S3 Control Tower
  sim.leading = 0;
  const leadAw = [0, P('S3', 7), P('S3', 7) + P('S3', 9), P('S3', 7) + P('S3', 9) + P('S3', 11), P('S3', 7) + P('S3', 9) + P('S3', 11) + P('S3', 13)];
  k.aura({stat: 'Awareness', val: () => leadAw[Math.min(4, sim.leading)], who: q => true});
  sim.oiAware = () => leadAw[Math.min(4, sim.leading)] + Math.min(P('S1', 7), sim.attackTempo) * P('S1', 6);   // for Osamu WB S1 (rule omS1Enter)
  k.aura({stat: 'Strength', val: () => Math.min(P('S3', 15), sim.leading * P('S3', 14)), who: q => q === p});
  // rule oiTempoStart: the touch of an [Inspired] player gives its stack when it starts, so his own spike already counts it
  k.on('freeRecv', a => { if (sim.flow('oiFreeTempo') && a.actor && sim.players.includes(a.actor) && insp(a.actor)) gainTempo(P('S1', 5)); });   // rule oiFreeTempo: a received free ball is a touch as well (29 of 32)
  const tempoAt = a => { if (sim.cc.oiTempoStart && a.actor && sim.players.includes(a.actor)) { if (insp(a.actor)) gainTempo(P('S1', 5)); if (sim.cc.oiTempoStart === 2 && p.onCourt && a.isUlt) gainTempo(P('S1', 8)); } };
  k.on('preAction', a => { if (!sim.flow('oiTempoServe')) tempoAt(a); });
  // rule oiTempoServe: the stack comes before all other checks of the touch (Korai's S3 already sees its +1 % Awareness)
  k.on('preAction', a => { if (sim.flow('oiTempoServe')) tempoAt(a); }); { const hs = sim.handlers.preAction; hs.unshift(hs.pop()); }
  // 4.63.247: the evaluation of [Attack Tempo] is lent to the court players every round (55013111, no trigger), Oikawa may sit on the bench
  k.on('preAction', a => {
    if (a.type !== 'spike' || !a.actor || !a.actor.onCourt || !sim.players.includes(a.actor)) return;
    if (sim.attackTempo >= P('S3', 1)) {
      const n = sim.attackTempo; sim.attackTempo = 0;
      // rule oiSetCrit: Garena works the set out when the spike is announced, so the +15 % Strength of this spike's [Leading] stack
      // (55013133) is already in Oikawa's critical set before it (first set 2.97 = 1.5 + 1.32 + 0.15; 242 of 284 sets with a new stack)
      const ls = sim.lastAction, str0 = p.sec('Strength');
      const lead0 = sim.leading;
      sim.leading = Math.min(P('S3', 3), sim.leading + P('S3', 2));
      // rule oiLeadLate: the [Inspired] spiker's share of his Strength (R4) does not yet know the stack of this very spike
      if (sim.cc.oiLeadLate) sim.oiLeadNew = P('S3', 14) * (sim.leading - lead0);
      if (sim.cc.oiSetCrit !== false && ls && ls.type === 'set' && ls.actor === p && ls.crit) sim.raiseCrit(ls, p.sec('Strength') - str0);
      a.bonus.push({ref: a.stat, pct: P('S3', 5) * n / P('S3', 4)});
    }
  });
  // 4.63.247: any court player who scores at 4 [Leading] resets his cooldowns (55013141 OwnLastTouchBallManIsSelf, no [Inspired] condition)
  k.on('score', e => { if (sim.leading >= P('S3', 16) && e.scorer && e.scorer.onCourt && sim.players.includes(e.scorer)) for (const s of p.skills) sim.resetCd(s); });
  // S2 serve bonus at 4 Leading
  const ps = k.sk('S2'); if (ps) ps.before = a => { if (sim.leading >= P('S2', 2)) a.bonus.push({ref: 'Serve', pct: P('S2', 3)}); };
  // S4 Synchronized Pass
  let firstSP = true;
  // rule oiDebuffPre: 55014116 is on the opponent's back row before the set is worked out (Garena frames: debuff, then the set)
  const sp = k.sk('S4'); if (sp && sim.cc.oiDebuffPre !== false) sp.before = () => { sim.oppDebuff('back', 'oiRecv', P('S4', 3)); };
  if (sp) sp.after = a => {
    if (sim.cc.oiDebuffPre === false) sim.oppDebuff('back', 'oiRecv', P('S4', 3));
    if (a.extra.target && insp(a.extra.target)) sim.oppDebuff('front', 'oiBlock', P('S4', 5));
    if (firstSP) { firstSP = false; gainTempo(P('S4', 6)); }
  };
  // R2 / R4
  if (k.has('R2')) { k.self('oiR2', 'Strength', P('R2', 0)); k.on('preAction', a => { if (a.actor === p) a.forceCrit = true; }); }
  if (k.has('R4')) {
    k.self('oiR4', 'Strength', P('R4', 0));
    const f = P('R4', 1) / 100, cap = P('R4', 2);
    for (const st of ['Power', 'Quick', 'Set', 'Serve']) k.aura({stat: st, mode: 'flat', val: () => Math.min(cap, f * p.stat(st)), who: q => insp(q) && q !== p});
    k.aura({stat: 'Awareness', val: () => f * p.sec('Awareness'), who: q => insp(q) && q !== p});
    k.aura({stat: 'Strength', val: () => Math.min(P('R4', 3), f * (p.sec('Strength') - (sim.oiLeadNew || 0))), who: q => insp(q) && q !== p});
    k.aura({stat: 'AtkTech', val: () => Math.min(P('R4', 4), f * p.sec('AtkTech')), who: q => insp(q) && q !== p});
  }
};

// ---------------------------------------------------------------- Hajime Iwaizumi (School Festival)
K[5502] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('iwS1p', 'Power', P('S1', 1)); k.self('iwS1r', 'Receive', P('S1', 2));
  k.on('turnStart', () => { if (p.sec('Awareness') > P('S1', 3)) k.self('iwS1x', 'Receive', P('S1', 4), {dur: {turn: P('S1', 5)}, stackless: true}); });
  const bb = k.sk('S2'); if (bb) bb.before = a => { if (sim.rng() < 0.5) a.bonus.push({ref: 'Power', pct: P('S2', 2)}); };
  k.aura({stat: 'Strength', val: P('S3', 1), who: q => q.onCourt, when: () => p.onCourt});
  if (k.has('R2')) k.aura({stat: 'Strength', val: P('R2', 0), who: q => q.onCourt, when: () => p.onCourt});
  // 4.63.247: 55025231/41 take the R2 morale back at the round end if Bokuto (Blazing Beach) is not in the team
  k.on('turnEnd', () => { if (p.st.iwR2back) { if (!sim.isAwakened()) sim.morale = Math.max(0, sim.morale - p.st.iwR2back); p.st.iwR2back = 0; } });
  k.on('skillStart', a => { if (a.actor === p) k.self('iwS3a', 'Awareness', P('S3', 2), {max: P('S3', 3)}); });
  const dr = k.sk('S4');
  const iwHeal = () => { for (const q of sim.cc.iwR2All ? sim.players : sim.court()) sim.heal(q, P('R2', 1), 'Iwaizumi', true); };
  if (dr && k.has('R2') && sim.cc.paHealFirst) k.on('midDrain', a => { if (a.skill === dr) iwHeal(); });
  // 4.63.311 (rule iwS4Now, 22.12.2026): in the game the ult's buffs already count for the receive that casts them. Game table:
  // skill 55024111 first casts 55023121 (the Awareness stack) and 55023131 (the S3 penalty, -50 % Receive power), its own buffs
  // are Reflex (55024121) and Spirit (55024131); R2 (55025221) and R4 (55025411) are in its second list and come after it.
  // Captures: 104 of 104 ult receives of 10 CC matches have penalty, Reflex and Spirit at the receive (formula visible in 30,
  // the multiplier is equal in 29). The cooldown reset, the R2 heal and morale and the R4 Receive stay after the receive
  // (R2 seen so in the captures; R4 as its place in the table, no capture shows it yet). Off: everything after the receive.
  const iwPen = () => {
    k.self('iwS3dr', 'Receive', 0, {dur: {turn: P('S3', 5)}, stackless: true});
    sim.addPB(p, 'iwS3pen', -P('S3', 4), {filter: x => x.type === 'receive', ref: 'Receive', dur: {turn: P('S3', 5)}, max: 99, add: 1});   // 4.63.247: stacks (55023131)
  };
  const iwBuffs = () => {
    k.self('iwS4r', 'Reflex', P('S4', 2) / 100 * p.sec('Awareness'), {dur: {nc: P('S4', 3)}, replace: true});
    k.self('iwS4s', 'Spirit', P('S4', 4), {max: P('S4', 5), dur: {turn: P('S4', 6)}, own: k.sim.cc.stackTimers !== false});
  };
  // registered after the Awareness stack of S3 above, so the Reflex of this receive counts the new stack like the game
  if (dr) k.on('skillStart', a => { if (a.skill === dr && sim.cc.iwS4Now) { iwPen(); iwBuffs(); } });
  // rule iwR2Start: the Team Morale of R2 comes when his receive starts, so a full bar awakens at once and not at the next set. In the game his receive starts
  // before our block touches the ball; the sim plays the block first, so that block is not boosted here. Giving it after the receive was measured and is worse
  if (dr && k.has('R2')) k.on('skillStart', a => { if (a.skill === dr && sim.cc.iwR2Start) { sim.awakenHold = null; sim.addMorale(P('R2', 2)); } });
  if (dr) dr.after = a => {
    if (!sim.cc.iwS4Now) iwPen();
    sim.resetCd(dr);
    if (!sim.cc.iwS4Now) iwBuffs();
    if (k.has('R2')) { if (!sim.cc.paHealFirst) iwHeal(); if (!sim.cc.iwR2Start) sim.addMorale(P('R2', 2)); if (!sim.players.some(q => q.id === 5201)) p.st.iwR2back = (p.st.iwR2back || 0) + P('R2', 2); }
    if (k.has('R4')) k.self('iwR4', 'Receive', P('R4', 0), {max: P('R4', 1), dur: {turn: P('R4', 2)}, own: k.sim.cc.stackTimers !== false});
  };
  if (k.has('R4')) k.aura({stat: 'Spirit', val: () => Math.min(P('R4', 6), Math.max(0, p.sec('Awareness') - P('R4', 3)) * P('R4', 5) / P('R4', 4)), who: q => q === p});
};

// ---------------------------------------------------------------- Akira Kunimi (Sports Festival)
K[5401] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // rule debuffSrv (4.63.321): in a match with the JP debuff marks the cut of his maximum stamina is a debuff on him (buff 54011131,
  // property 100, up to 10 stacks); what removes debuffs takes stacks of it and gives the maximum back
  const stJp = sim.debJp && sim.cc.debuffSrv && !!HFH.DEBUFF_JP.kuS1d; let stSt = 0;
  if (stJp) k.on('debuffLost', e => { if (e.p !== p) return; const now = sim.stacks(p, 'kuS1d'); if (now < stSt) p.maxStamina += (stSt - now) * P('S1', 5); stSt = now; });
  k.self('kuS1', 'Power', P('S1', 1));
  k.aura({stat: 'Power', val: P('S1', 3), who: q => q === p && q.stamina < P('S1', 2)});
  k.on('turnEnd', () => {
    if (p.maxStamina > P('S1', 4)) { p.maxStamina -= P('S1', 5); p.stamina = Math.min(p.stamina, p.maxStamina); if (stJp) { sim.addDebuff(p, 'kuS1d', 'Basic', 0, {max: 10, add: 1}); stSt = sim.stacks(p, 'kuS1d'); } sim.heal(p, P('S1', 6), 'Kunimi S1'); }   // 4.63.247: also on the bench (54011131, no ComeOnPlayer)
    if (k.has('R4')) { sim.heal(p, P('R4', 5), 'Kunimi R4'); if (p.stamina < P('R4', 6)) sim.heal(p, P('R4', 7), 'Kunimi R4'); }
    // R2 from the bench; behind the libero too with rule liberoBench (up to 4.56 not)
    if (k.has('R2') && !p.onCourt && (!p.replaced || sim.cc.liberoBench)) for (const q of sim.court()) sim.heal(q, P('R2', 2), 'Kunimi R2');
  });
  // Conserving Strength
  let lastDrain = 0, gainedThisRound = 0;
  k.on('turnStart', () => { gainedThisRound = 0; });
  k.on('action', () => {
    if (!p.onCourt) { lastDrain = sim.drainTotal || 0; return; }
    const d = (sim.drainTotal || 0) - lastDrain; const n = Math.floor(d / P('S1', 7));
    if (n > 0) { lastDrain += n * P('S1', 7); const g = Math.min(n, P('S1', 11) - gainedThisRound); if (g > 0) { gainedThisRound += g; k.self('kuCS', 'Awareness', P('S1', 9), {max: P('S1', 10), add: g}); } }
  });
  // S3 Full Potential
  k.on('heal', e => {
    const ok = k.has('R2') ? (p.onCourt && sim.court().includes(e.p)) : e.p === p;
    if (ok && e.n > 0) k.self('kuS3', 'Power', P('S3', 1), {max: Math.round(P('S3', 2) / P('S3', 1))});
  });
  const bs = k.sk('S4');
  let dm = false, resets = 0;
  k.on('turnStart', () => {
    if (p.maxStamina <= P('S3', 3) && !dm) { dm = true; resets = 0; if (bs) bs.baseCd = P('S3', 4); }
  });
  k.aura({stat: 'Strength', val: () => dm ? Math.min(P('S3', 8), Math.max(0, p.sec('Awareness') - P('S3', 5)) * P('S3', 7) / P('S3', 6)) : 0, who: q => q === p});
  if (bs) {
    bs.before = a => { if (p.stamina > P('S4', 3)) a.bonus.push({ref: 'Power', pct: P('S4', 4)}); };
    bs.after = () => {
      if (dm && resets < P('S3', 9)) { resets++; sim.resetCd(bs); }
      if (dm && k.has('R2')) { for (const q of sim.court()) sim.heal(q, P('R2', 0), 'Kunimi R2'); const low = sim.court().slice().sort((a, b) => a.stamina - b.stamina)[0]; if (low) sim.heal(low, P('R2', 1), 'Kunimi R2'); }
    };
  }
  // S2 Targeted Defense
  const td = k.sk('S2'); if (td) td.after = () => { for (const q of sim.court()) k.buff(q, 'kuTD', 'Basic', P('S2', 2), {dur: {nc: P('S2', 3)}, stackless: true}); };
  // R4
  if (k.has('R4')) {
    // "in the formation": also from the bench after his substitution (a test in the game, 02.11.2026)
    k.aura({stat: 'Basic', val: P('R4', 0), who: () => true, bench: true});
    // 4.63.247 (54015412 no trigger, 54015411 RoundStart & ComeOnPlayer once per set): max Stamina 80 from the start, on the bench too;
    // the Strength at his first round start on the court
    let red = 0, given = false;
    k.on('matchStart', () => { if (p.maxStamina > P('R4', 1)) { red = p.maxStamina - P('R4', 1); p.maxStamina = P('R4', 1); p.stamina = Math.min(p.stamina, p.maxStamina); } });
    k.on('turnStart', () => { if (!given && p.onCourt && red > 0) { given = true; k.self('kuR4s', 'Strength', Math.min(P('R4', 4), red / P('R4', 2) * P('R4', 3))); } });
  }
};

// ---------------------------------------------------------------- Ryunosuke Tanaka (SSR)
K[1105] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  let powerSpikes = 0, spikes = 0, r4done = false;
  const firstN = k.has('R2') ? P('R2', 1) : P('S1', 1);
  k.on('preAction', a => {
    if (a.actor !== p || !isPower(a)) return;
    if (powerSpikes < firstN) a.bonus.push({ref: 'Power', pct: P('S1', 2)});
    a.bonus.push({ref: 'Power', pct: P('S3', 1)});
  });
  k.on('action', a => { if (a.actor === p && isSpike(a)) { spikes++; if (isPower(a)) powerSpikes++; } });
  const sic = k.sk('S4');
  if (sic) sic.before = a => { if (spikes === 0) a.bonus.push({ref: 'Power', pct: P('S4', 4)}); };
  const ts = k.sk('S2'); if (ts) ts.before = () => k.self('taS2', 'Reflex', P('S2', 2), {dur: {touch: 1}, stackless: true});
  if (k.has('R4')) k.on('score', e => {
    // 4.63.247: once S4 was used in the set, any spike point of his counts (11055411 + marker 11054116)
    if (r4done || e.scorer !== p || !e.action || !isSpike(e.action) || !sic || sic.uses < 1) return;
    r4done = true; for (const q of sim.players) k.buff(q, 'taR4', 'Power', P('R4', 0));
    sim.L('Tanaka R4: +40 % Power ATK fürs Team');
  });
};

// ---------------------------------------------------------------- Shinji Watari (SR libero)
K[1207] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('waS1', ['Save', 'Receive'], P('S1', 1));
  k.on('preAction', a => { if (a.actor === p && a.type === 'receive' && a.opp && a.opp.sub === 'quick') a.bonus.push({ref: 'Receive', pct: P('S3', 1)}); });
  const cr = k.sk('S4');
  const str = () => (P('S4', 2) || 10) + (k.has('R4') ? P('R4', 0) : 0);
  if (cr) cr.after = a => {
    const v = k.has('R4') ? P('R4', 1) : 0;   // 4.63.247: {1} is the value (12075411 +10), {0} the duration
    if (v) for (const q of sim.players) sim.addBuff(q, 'waR4', 'Strength', v, {dur: {turn: 1}, stackless: true});
  };
  k.on('receiveEnd', e => { if (e.a.actor === p && e.a.isUlt && e.quality === 'PERFECT') for (const q of sim.players) sim.addBuff(q, 'waS4', 'Strength', P('S4', 3) || 10, {dur: {turn: 1}, stackless: true}); });   // 4.63.247: {3}
  if (k.has('R2')) k.on('preAction', a => { if (p.onCourt && a.type === 'receive' && a.actor.back) a.bonus.push({ref: 'Receive', pct: P('R2', 0)}); });
};

})(typeof window !== 'undefined' ? window : globalThis);
