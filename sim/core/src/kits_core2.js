/* HFH Simulator – hand-written kits (core team, part 2). */
(function (root) {
'use strict';
const HFH = root.HFH, K = HFH.KITS;
const isSpike = HFH.isSpike, isPower = HFH.isPower, isQuick = HFH.isQuick;

// ---------------------------------------------------------------- Kanji Koganegawa (Sports Festival)
K[5402] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('koS1', 'Set', P('S1', 1));
  sim.fiw = sim.fiw || 0;
  const addFIW = n => { sim.fiw = Math.min(P('S3', 4), sim.fiw + n); };
  // rule kgFiwStart: the stacks come at the start of the serve or block (captures: every rise of 54023111 in the frame the action starts)
  k.on('preAction', a => {
    if (!sim.cc.kgFiwStart || !p.onCourt) return;
    if (a.type === 'serve') addFIW(P('S1', 5) + (a.isSkill ? P('S1', 6) : 0));
    if (a.type === 'block' && a.isSkill) addFIW(P('S3', 3));
  });
  // the stack for the multi-player block comes after R4 has counted (16 of 20 block Ults)
  const fiwMulti = a => { if (sim.cc.kgFiwStart && p.onCourt && a.type === 'block' && a.multi > 1) addFIW(P('S3', 3)); };
  k.on('action', fiwMulti);
  // rule kgS3Round: the limits of S3 (more than 3 / 10 stacks) are read once at the start of a rally (buffs 54023131/133/142: 1,777 of 1,777 there)
  let fiwR = 0; const fiwS3 = () => sim.cc.kgS3Round ? fiwR : sim.fiw;
  k.on('action', a => {
    if (!p.onCourt) return;
    if (a.type === 'serve') { k.buff(a.actor, 'koS1aw', 'Awareness', P('S1', 2), {stackless: true}); if (!sim.cc.kgFiwStart) addFIW(P('S1', 5) + (a.isSkill ? P('S1', 6) : 0)); }
    if (a.type === 'block' && a.isSkill && !sim.cc.kgFiwStart) addFIW(P('S3', 3));
  });
  k.on('blockEnd', e => { if (!p.onCourt || e.multi < 2) return; if (!sim.cc.kgFiwStart) addFIW(P('S3', 3)); sim.koNextSet = true; });
  // 4.63.252 (rule koS1Self): "the next set" is Koganegawa's own next set. Game data 54021161 is his own skill (not lent), target
  // self, condition own formula type set and counter 54021151 > 0; Garena (7 CC matches): 54021162 (+10 % Set) only ever on him
  k.on('preAction', a => { if (a.type === 'set' && sim.koNextSet && (a.actor === p || sim.cc.koS1Self === false)) { sim.koNextSet = false; k.buff(a.actor, 'koS1set', 'Awareness', P('S1', 7), {dur: {touch: 1}, stackless: true}); k.buff(a.actor, 'koS1set2', 'Set', P('S1', 8), {dur: {touch: 1}, stackless: true}); } });
  // S2 Short Set
  const ss = k.sk('S2');
  // rule kgS2Start: the +6 Team Morale comes when the set starts; if it fills the bar, this set already uses up one of the 8 touches
  if (ss) k.on('skillStart', a => { if (a.skill === ss && sim.cc.kgS2Start && sim.awakenFree && sim.awakenSelf) sim.awakenFree = false; });
  if (ss) ss.after = a => { const t = a.extra.target; if (t) { k.buff(t, 'koSS', 'Awareness', P('S2', 2), {dur: {nc: P('S2', 4)}, stackless: true}); k.buff(t, 'koSS2', 'PowerQuick', P('S2', 3), {dur: {nc: P('S2', 4)}, stackless: true}); } sim.addMorale(P('S2', 5)); };
  // S3 thresholds
  k.on('turnStart', () => {
    fiwR = sim.fiw;
    if (!p.onCourt) return;
    for (const q of sim.court()) if (q.sec('Reflex') > P('S3', 1)) k.buff(q, 'koS3t', ['AtkTech', 'DefTech'], P('S3', 2), {dur: {turn: 1}, stackless: true});
    if (sim.fiw > P('S3', 8)) for (const q of sim.frontRow()) k.buff(q, 'koS3b', 'Block', Math.min(P('S3', 10), P('S3', 9) / 100 * p.stat('Block')), {mode: 'flat', dur: {turn: 1}, stackless: true});
  });
  k.aura({stat: 'Awareness', val: P('S3', 6), who: q => q.onCourt, when: () => p.onCourt && fiwS3() > P('S3', 5)});
  k.aura({stat: 'Reflex', val: P('S3', 6), who: q => q.onCourt, when: () => p.onCourt && fiwS3() > P('S3', 5)});
  k.aura({stat: 'Awareness', val: P('S3', 7), who: q => q === p, when: () => fiwS3() > P('S3', 5)});
  k.aura({stat: 'Reflex', val: P('S3', 7), who: q => q === p, when: () => fiwS3() > P('S3', 5)});
  const koS3Last = () => {
    if (!p.onCourt || fiwS3() <= P('S3', 11)) return;
    for (const q of sim.players) {
      // whoever has them keeps them to the end of the match: no need to look again after every action
      if (!sim.stacks(q, 'koS3str') && q.sec('Awareness') > P('S3', 12)) k.buff(q, 'koS3str', 'Strength', P('S3', 13), {stackless: true});
      if (!sim.stacks(q, 'koS3spi') && q.sec('Reflex') > P('S3', 15)) k.buff(q, 'koS3spi', 'Spirit', P('S3', 16), {stackless: true});
    }
  };
  k.on('action', () => { if (!sim.cc.kgS3Round) koS3Last(); });
  k.on('startDone', () => { if (sim.cc.kgS3Round) koS3Last(); });
  // S4 High Wall
  const hw = k.sk('S4');
  // Hirugami S1's cooldown cut reaches High Wall unless rule hwCdCut is off (4.63.198: server captures, High Wall every 8 net
  // crossings at the first teammate block Ult). From 4.55 to 4.63.197 it was off after the Kuroo-Blocks video (03.11.2026), where
  // only about every 2nd Ult of Kuroo had it: the rest went to Hirugami's Ults (rule blockUltRand).
  if (hw) hw.noHiruCut = true;
  if (hw) {
    hw.before = a => { if (a.multi >= 2) k.self('koHWr', 'Reflex', P('S4', 2), {dur: {touch: 1}, stackless: true}); };
    k.on('skillStart', a => { if (a.actor !== p && a.type === 'block' && a.isUlt && p.onCourt && hw.cdLeft <= 0) { a.bonus.push({ref: 'Block', pct: P('S4', 3)}); a.hwPct = P('S4', 3); hw.cdLeft = hw.maxCd(); onHWcd(); } });
    if (k.has('R4')) hw.cond = () => true;
  }
  let r2Healed = false;   // rule kgR2Once: the 2 stamina come only the first time in a match
  const onHWcd = () => { if (k.has('R2')) { if (ss) sim.reduceCd(ss, P('R2', 2)); if (!(sim.cc.kgR2Once && r2Healed)) sim.heal(p, P('R2', 3), 'Koganegawa R2'); r2Healed = true; } };
  if (hw) { const prev = hw.after; hw.after = (a, s) => { if (prev) prev(a, s); onHWcd(); }; }
  if (k.has('R4') && hw) k.on('turnStart', () => { hw.baseCd = p.front ? P('R4', 0) : 12; });
  // R2
  if (k.has('R2')) {
    k.on('oppReceive', e => { if (p.onCourt && !e.perfect) sim.oppDebuff('all', 'koR2', P('R2', 1)); });
    // 4.63.247: cooldown 1 (54025231), DEF Technique for 2 net crossings (54025232); before cd 6 and for the whole match
    k.skill({slot: 'R2', name: 'Jump Serve (R2)', type: 'serve', pct: () => P('R2', 4), cd: 1, after: () => { for (const q of sim.players) k.buff(q, 'koR2d', 'DefTech', P('R2', 5), {dur: {nc: 2}, stackless: true}); }});
  }
  // R4 Ultimate users
  // R4 works only while he is on the court (a player waiting on the bench gives nothing; a test in the game, 02.11.2026)
  // The Strength/Spirit do not count for the Ultimate that triggers them (rule koR4Ult, 4.55): Kuroo's crit Ults with
  // Koganegawa on the court (Kuroo-Blocks video and "1 bad blocker, Kuroo and Hirugami", 03.11.2026) fit without them, with
  // +45 % Spirit they would be ~18 % higher; the replicas of the CC videos 01.11 and 02.11.2026 come closer to the scores too
  if (k.has('R4')) k.on('skillStart', a => {
    if (!a.isUlt || !p.onCourt || !sim.cc.koR4Ult) return;
    // rule kgR4Nc: buffs 54025421 (per stack; a second one in the same net crossing does nothing, a later one adds up) and 54025431 (block
    // skills, not renewed while it runs), each 2 net crossings. The crossing of our serve is counted before the serve here (rule serveNcFirst),
    // in the game it comes at the hit: one crossing less is left, and a part that ends at that crossing was still there at the start. Before
    // a block the crossing of the spike is counted here too, in the game it comes after the block starts (-0.5)
    if (sim.cc.kgR4Nc) {
      const q = a.actor, srv = a.type === 'serve' && sim.cc.serveNcFirst ? 1 : 0, now = sim.ncTotal - (a.type === 'block' ? 0.5 : srv), w = Math.min(P('R4', 2), sim.fiw * P('R4', 1)), dur = {nc: 2 - srv};
      if (w > 0 && q.st.koR4At !== now) { q.st.koR4At = now; k.buff(q, 'koR4' + (q.st.koR4n = (q.st.koR4n || 0) % 2 + 1), ['Strength', 'Spirit'], w, {dur, replace: true}); }
      if (HFH.hasBlockSkill(q) && !(q.st.koR4bAt + 2 > now)) { q.st.koR4bAt = now; k.buff(q, 'koR4b', ['Strength', 'Spirit'], P('R4', 3), {dur, stackless: true}); }
      return;
    }
    const v = Math.min(P('R4', 2), sim.fiw * P('R4', 1)) + (HFH.hasBlockSkill(a.actor) ? P('R4', 3) : 0);
    k.buff(a.actor, 'koR4', ['Strength', 'Spirit'], v, {dur: {touch: 1}, replace: true});
  });
};

// ---------------------------------------------------------------- Koshi Sugawara (After-School)
K[5102] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('suS3', 'Set', P('S3', 1));
  // S1 support: only while he is on the court, the Receive part after the ';' too (a test in the game, 02.11.2026)
  k.on('preAction', a => {
    if (!p.onCourt) return;
    const q = a.actor;
    if (a.type === 'block' && a.isSkill && q.front) { const tot = sim.frontRow().filter(x => x !== q).reduce((s, x) => s + x.stat('Block'), 0); k.buff(q, 'suS1b', 'Block', Math.min(P('S1', 2), P('S1', 1) / 100 * tot), {mode: 'flat', dur: {nc: P('S1', 3)}, replace: true}); }
    if (a.type === 'receive' && q.back) { const tot = sim.backRow().filter(x => x !== q).reduce((s, x) => s + x.stat('Receive'), 0); k.buff(q, 'suS1r', 'Receive', Math.min(P('S1', 5), P('S1', 4) / 100 * tot), {mode: 'flat', dur: {nc: P('S1', 6)}, replace: true}); }
  });
  // rule freeForm8 (4.63.334): a received free ball counts for S1 too (50 of 51 in Global CC captures)
  k.on('freeRecv', a => { const q = a.actor; if (p.onCourt && q.back) { const tot = sim.backRow().filter(x => x !== q).reduce((t, x) => t + x.stat('Receive'), 0); k.buff(q, 'suS1r', 'Receive', Math.min(P('S1', 5), P('S1', 4) / 100 * tot), {mode: 'flat', dur: {nc: P('S1', 6)}, replace: true}); } });
  // S2 Ambush Serve
  const as = k.sk('S2'); if (as) as.after = () => { sim.addMorale(P('S2', 2)); for (const q of sim.court()) k.buff(q, 'suAS', 'Basic', P('S2', 3), {dur: {turn: P('S2', 4)}, stackless: true}); };
  // S3 first entry: "your side's players" means the bench too (Video2, 03.11.2026: Oikawa ScF came in for rally 3 with 75
  // stamina and Basic Stats +16 %, halved on the bench when Sugawara came in after rally 1, then the heals)
  let healTurns = 0;
  const enter = () => {
    for (const q of sim.players) {
      const lost = Math.floor(q.stamina * P('S3', 2) / 100);
      sim.drain(q, lost);
      k.buff(q, 'suS3b', 'Basic', Math.floor(lost / P('S3', 3)) * P('S3', 4), {stackless: true, replace: true});
    }
    healTurns = P('S3', 6);
    sim.L(`Sugawara S3: Ausdauer halbiert, Grundwerte-Bonus vergeben`);
  };
  k.on('matchStart', () => { if (p.onCourt) enter(); });
  k.on('subIn', e => { if (e.p === p && e.first) enter(); });
  // the 4 rounds of healing only while he is on the court: after he went to the bench after rally 1 there was no more
  // healing in rounds 2 to 4 (a test in the game, 02.11.2026); while he is on the court the bench gets them too (Video2)
  k.on('turnEnd', () => { if (healTurns > 0) { healTurns--; if (p.onCourt) for (const q of sim.players) sim.heal(q, P('S3', 5), 'Sugawara S3'); } });
  // S4 Confirmed Signal
  const cs = k.sk('S4'); if (cs) cs.after = a => { const t = a.extra.target; if (t) k.buff(t, 'suCS', 'AtkTech', P('S4', 3), {dur: {nc: P('S4', 4)}, stackless: true}); };
  // R2
  if (k.has('R2')) {
    k.on(sim.cc.paHealFirst ? 'midDrain' : 'action', a => { if (a.actor === p && p.stamina < P('R2', 0)) sim.heal(p, P('R2', 1), 'Sugawara R2'); });
    k.on('freeRecv', a => { if (sim.cc.suR2Free && a.actor === p && p.stamina < P('R2', 0)) sim.heal(p, P('R2', 1), 'Sugawara R2'); });
    k.on('score', e => { if (p.onCourt && e.scorer) { sim.heal(e.scorer, P('R2', 2), 'Sugawara R2'); k.buff(e.scorer, 'suR2', ['Awareness', 'Reflex'], P('R2', 3), {max: P('R2', 5)}); } });
  }
  // R4
  if (k.has('R4')) {
    k.aura({stat: 'Basic', val: P('R4', 0), who: () => true, when: () => p.onCourt});
    // ATK Technique on our points and the DEF Technique parts also come while he sits on the bench (test, 02.11.2026: "Suga buffs
    // from bench Attack tech", "ja die def tech"); only the Basic Stats need him on the court
    // 4.63.201: every stack runs out on its own after 8 net crossings (rule stackTimers; server, match team2b: buff 51025421
    // +4 % at the end of a won rally, -4 % 8 crossings later; at Korai's Ult spikes always exactly 1 stack, the simulator
    // had 3 because each new point restarted the timer of all of them)
    const own = sim.cc.stackTimers !== false;
    k.on('score', () => { for (const q of sim.players) k.buff(q, 'suR4a', 'AtkTech', P('R4', 1), {max: P('R4', 3), dur: {nc: P('R4', 2)}, own}); });
    k.on('concede', () => { for (const q of sim.players) k.buff(q, 'suR4d', 'DefTech', P('R4', 4), {max: P('R4', 6), dur: {nc: P('R4', 5)}, own}); });
    // rule suR4eLoss (TEST 17.11.2026): the extra DEF Technique for a short rally belongs to the "lose a point" clause
    // (server: no such DEF Technique on Kuroo's and Hirugami's blocks in six won matches)
    // 4.63.247 (game data 51025441/51025451): from the bench the counter stays 0, so the condition always holds
    k.on('turnEnd', e => { if (sim.cc.suR4eLoss && e && e.winner === 'us') return; if (!p.onCourt || sim.ncRally <= P('R4', 7)) for (const q of sim.players) k.buff(q, 'suR4e', 'DefTech', P('R4', 8), {max: P('R4', 10), dur: {nc: P('R4', 9)}, own}); });
  }
};

// ---------------------------------------------------------------- Tetsuro Kuroo (Fireworks Festival)
K[5302] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  const sameRow = q => q.onCourt && p.onCourt && q !== p && (q.front === p.front);
  // S1 "players in the same row gain 30% Spirit": Kuroo himself too (the Kuroo-Blocks test video 03.11.2026: "Spirit Up – TETSURO
  // KUROO (Fireworks Festival) – Increases your front row players' Spirit by 30%" in Kuroo's own buff list, Spirit +122.2 %)
  k.aura({stat: 'Spirit', val: P('S1', 1), who: q => q.onCourt && p.onCourt && q.front === p.front});
  k.on('preAction', a => { if (sim.cc.kuS1Power && sim.kuNext && sim.kuNext.type === a.type && a.actor !== p) { a.bonus.push({ref: a.stat, pct: P('S1', 2)}); sim.kuNext = null; } });
  // S3 Spirit from his last touch does not count for his own next touch (rule kuS3Spirit, 4.55). Multiblock videos 03.11.2026,
  // Kuroo leads every block: the 2nd block of a rally shows "Spirit +100 %" from his 1st block in the Stats Info, but its number
  // fits only with the Spirit of the 1st block (strong partners 6 blocks, Aone + Lv1 7, Hirugami + Lv1 5, Kuroo-Blocks video 4;
  // typical error x1.06-1.10 instead of x1.2-1.35). The buff is taken off before his touch and set again after it (action).
  // Reflex (crit chance): no test, so it still counts.
  k.on('preAction', a => { if (a.actor === p && !sim.cc.kuS3Spirit) sim.removeBuff(p, 'kuS3s'); });
  // 4.63.187 (rule kuS3Pre): the S3 Reflex/Spirit is set when he touches the ball and counts for that touch already (CC capture
  // 17.11.2026: crit = 1.5 + Spirit with his +100 % at all 17 blocks, also at the first block of a rally)
  const kuS3Set = () => {
    const others = sim.court().filter(sameRow);
    k.self('kuS3r', 'Reflex', Math.min(P('S3', 2), others.reduce((s, q) => s + q.sec('Reflex') * P('S3', 1) / 100, 0)), {replace: true, stackless: true, dur: {turn: sim.cc.kuS3Turns || 1}});
    k.self('kuS3s', 'Spirit', Math.min(P('S3', 4), others.reduce((s, q) => s + q.sec('Spirit') * P('S3', 3) / 100, 0)), {replace: true, stackless: true, dur: {turn: sim.cc.kuS3Turns || 1}});
  };
  let blk0 = null; k.on('actBegin', a => { if (a.actor === p) blk0 = sim.cc.kuR2Early ? p.stat('Block') : null; });
  k.on('preAction', a => { if (a.actor === p && sim.cc.kuS3Pre !== false && sim.cc.kuS3Spirit) kuS3Set(); });
  k.on('freeRecv', a => { if (a.actor === p && sim.cc.kuS3Spirit) kuS3Set(); });   // rule freeForm8 (18 of 19)
  k.on('action', a => {
    if (a.actor !== p) return;
    sim.kuNext = {type: a.type};
    if (a.crit) sim.oppDebuff(sim.rng() < 0.5 ? 'front' : 'back', 'kuEnrage', 8);
    // S3 Reflex/Spirit from same row
    const others = sim.court().filter(sameRow);
    // they last until the end of the scoring turn: the buff window of the Kuroo-Blocks video (03.11.2026, first block) lists
    // "Spirit Up - TETSURO KUROO (Fireworks Festival) - Increases Spirit by 54% - 1 Scoring Turn(s)" (4.55; up to 4.54 they
    // stayed until his next touch, so late in a match he carried the 100 % cap from rally to rally)
    k.self('kuS3r', 'Reflex', Math.min(P('S3', 2), others.reduce((s, q) => s + q.sec('Reflex') * P('S3', 1) / 100, 0)), {replace: true, stackless: true, dur: {turn: sim.cc.kuS3Turns || 1}});
    k.self('kuS3s', 'Spirit', Math.min(P('S3', 4), others.reduce((s, q) => s + q.sec('Spirit') * P('S3', 3) / 100, 0)), {replace: true, stackless: true, dur: {turn: sim.cc.kuS3Turns || 1}});
    if (k.has('R2') && !(sim.cc.kuR2Mark && sim.exhLeer(p, true))) sim.kuSpike = {flat: Math.min(P('R2', 1), P('R2', 0) / 100 * (blk0 == null ? p.stat('Block') : blk0))};
  });
  // rule kuR2Rally: the mark (53025432, one round) is gone when the next rally starts
  k.on('turnStart', () => { if (sim.cc.kuR2Rally) sim.kuSpike = null; });
  k.on('preAction', a => {
    if (a.type === 'spike' && sim.kuSpike && a.actor !== p) {
      k.buff(a.actor, 'kuR2', 'PowerQuick', sim.kuSpike.flat, {mode: 'flat', dur: {touch: 1}, replace: true, mark: !!sim.cc.kuR2Mark});
      // 4.63.250: to the spiker when he is in the back row (4.63.247 gave it to Kuroo). 53025422 is the BeforeSkill of 53025421,
      // the part Kuroo lends to every team-mate (buff 53025411, type 7, target 102): it runs on the spiker, so PlayerPosition(8)
      // and target 1 are the spiker's; skill text "When the spiker is in the back row". Garena check (6 CC matches): total -8.6 % -> -5.4 %
      if (a.actor.back) k.buff(a.actor, 'kuR2t', 'AtkTech', P('R2', 2), {dur: {nc: P('R2', 3)}, stackless: true, mark: !!sim.cc.kuR2Mark});
      sim.kuSpike = null;
    }
  });
  k.aura({stat: 'AtkTech', val: P('S3', 5), who: q => true, when: () => p.front});
  k.aura({stat: 'DefTech', val: P('S3', 7), who: q => true, when: () => p.back});
  sim.addPB(p, 'kuS3b', P('S3', 6), {filter: a => a.type === 'block' && p.front, ref: 'Block'});
  sim.addPB(p, 'kuS3rc', P('S3', 8), {filter: a => a.type === 'receive' && p.back, ref: 'Receive'});
  const pr = k.sk('S2'); if (pr) pr.critBonus = null, pr.before = a => { (a.critBonus = a.critBonus || []).push({ref: 'Receive', pct: P('S2', 2)}); };
  const db = k.sk('S4');
  k.on('blockEnd', e => {
    if (!e.acts.some(a => a.actor === p && a.skill === db)) return;
    if (e.quality === 'PERFECT') for (const q of sim.players) k.buff(q, 'kuDB', 'Basic', P('S4', 2), {dur: {nc: P('S4', 3) - (sim.cc.kuS4Nc ? 1 : 0)}, stackless: true});   // rule kuS4Nc: it starts with the jump, the crossing of the blocked spike is the first of the 8
    else if (e.res === 'touch') sim.nextReceiveSafe = true;
  });
  if (k.has('R4')) {
    k.self('kuR4', 'DefTech', P('R4', 3)); k.aura({stat: 'DefTech', val: P('R4', 4), who: q => q === p && p.back});
    k.on('action', a => { if (a.actor === p && a.type === 'serve') { for (const q of sim.players) k.buff(q, 'kuR4s', 'PowerQuick', P('R4', 0), {dur: {turn: P('R4', 2)}, stackless: true}); for (const q of sim.backRow()) k.buff(q, 'kuR4r', 'Receive', P('R4', 1), {dur: {turn: P('R4', 2)}, stackless: true}); } });
  }
};

// ---------------------------------------------------------------- Takanobu Aone (Blazing Beach)
K[5203] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('aoS1', 'Reflex', P('S1', 1));
  k.aura({stat: 'Block', val: P('S1', 3), who: q => q === p && p.stamina < P('S1', 2)});
  k.aura({stat: 'Serve', val: P('S1', 3), who: q => q === p && p.stamina < P('S1', 2)});
  // S1 multi-block bonus: also when he only jumps with another leader, the bonus (his Block x 20 % per teammate with a Block
  // skill in the block) goes into that block (test video 03.11.2026, Kuroo with Aone BB and a Lv1 partner against two Lv1
  // partners: Ult with crit +11.6 % per point of Kuroo's Block, normal block with crit +24 %; this rule gives +11 % and +28 %)
  k.on('preAction', a => {
    if (a.type !== 'block' || !(a.multi >= 2) || !a.blockers || !a.blockers.includes(p)) return;
    const n = a.blockers.filter(q => q !== p && HFH.hasBlockSkill(q)).length; if (!n) return;
    if (a.actor === p) a.bonus.push({ref: 'Block', pct: P('S1', 5) * n / P('S1', 4)});
    else a.bonus.push({flat: p.stat('Block') * P('S1', 5) * n / P('S1', 4) / 100});
  });
  // S2 leave-court team buff
  let usedRJS = false;
  // rule aoS2OppSetCd (4.63.319): the serve raises the cooldown of the opponents' Set skills by {2} net crossings, also of a ready one
  // (52032111 -> buff 52032121 on all opponents; Peak only, the CC opponent has no skills)
  const rjs = k.sk('S2'); if (rjs) rjs.after = () => { usedRJS = true; if (sim.cc.aoS2OppSetCd) sim.oppCdUp('set', P('S2', 2)); };
  k.aura({stat: 'AtkTech', val: () => P('S2', 3) + (sim.stacks(p, 'aoRB') >= P('S2', 4) ? P('S2', 5) : 0), who: () => true, when: () => usedRJS && !p.onCourt});
  k.aura({stat: 'DefTech', val: () => P('S2', 3) + (sim.stacks(p, 'aoRB') >= P('S2', 4) ? P('S2', 5) : 0), who: () => true, when: () => usedRJS && !p.onCourt});
  // S3 Lock Down -> Resilient Block. Every opponent counts his own stacks (4.41; up to 4.40 one pool): the six opponents
  // start with 1 each when Aone starts on the court, so the first spike of each of the five attackers gives a stack. That
  // is how a friend's run (video 02.11.2026) had the full +15 % ATK/DEF Technique after Aone left in the 3rd rally.
  let r2reset = false, lastAtk = -1;
  const locks = [0, 0, 0, 0, 0, 0];
  const sab = k.sk('S4');
  const gainRB = () => {
    k.self('aoRB', 'Reflex', P('S3', 5), {max: P('S3', 6)});
    const n = sim.stacks(p, 'aoRB');
    if (sab) { if (n >= P('S3', 13)) sab.baseCd = P('S3', 14); else if (n >= P('S3', 9)) sab.baseCd = P('S3', 10); }
    if (k.has('R2') && !r2reset && n >= P('R2', 2) && sab) { r2reset = true; sim.resetCd(sab); }
  };
  const addLock = i => { if (i < 0) return; locks[i]++; if (locks[i] >= P('S3', 3)) { locks[i] = 0; gainRB(); } };
  k.on('matchStart', () => { locks.fill(P('S3', 2)); });   // 4.63.247: from the bench too (52033211)
  // rule aoS3Round (4.63.308, Garena captures 06.-09.12.2026, 63 CC and Specialty Trial matches with Aone on the court): the start
  // stack comes at the start of EVERY rally while he is on the court (52033211, cast once per rally), and [Lock Down] (52033111,
  // Time 2 = 1 round) ends with the rally, so every opponent starts each rally with 1 stack. R2 (52035211, rally end when the
  // opponent scores, target 200) gives the stack to ALL six opponents, so every one still at 1 stack turns into [Resilient Block]
  // (bursts of 5-6 in the captures). Game: 4.0 [Resilient Block] per rally (389 in 98 rallies). false: start stack once per match,
  // stacks kept for the match, R2 only for the last attacker (up to 4.63.307)
  const perRally = () => sim.cc.aoS3Round !== false;
  k.on('turnStart', () => { if (perRally() && p.onCourt) locks.fill(P('S3', 2)); });
  // the opponent's attacker: one of five (setter and libero do not spike), drawn with the match's random numbers
  k.on('oppSpike', () => { lastAtk = Math.floor(sim.rng() * 5); if (p.onCourt) addLock(lastAtk); });
  if (k.has('R2')) k.on('concede', () => { if (!p.onCourt) return; if (perRally()) for (let i = 0; i < locks.length; i++) addLock(i); else addLock(lastAtk >= 0 ? lastAtk : 0); });
  sim.addPB(p, 'aoS3b', P('S3', 8), {filter: a => a.type === 'block' && sim.stacks(p, 'aoRB') > P('S3', 7), ref: 'Block'});
  k.aura({stat: 'Spirit', val: P('S3', 12), who: q => q === p && sim.stacks(p, 'aoRB') >= P('S3', 11)});
  if (sab) sab.after = () => sim.addMorale(P('S4', 2));
  if (k.has('R4')) {
    k.aura({stat: 'Block', val: P('R4', 0), who: q => q.front, when: () => !p.onCourt});
    k.aura({stat: 'Spirit', val: () => Math.min(P('R4', 4), Math.max(0, p.sec('Reflex') - P('R4', 1)) * P('R4', 3) / P('R4', 2)), who: q => q === p});
  }
};

// ---------------------------------------------------------------- Kei Tsukishima (Fireworks Festival)
K[5301] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // 4.63.247: checked after every touch (53011111 AfterCast), before only at the round start
  const s1 = () => {
    if (!sim.oppHasDebuff('any') || !p.onCourt || sim.stacks(p, 'tsS1') > 0) return;
    k.self('tsS1', ['Awareness', 'Reflex'], P('S1', 1), {dur: {turn: P('S1', 3)}, stackless: true});
    for (const q of sim.players) k.buff(q, 'tsS1t', ['AtkTech', 'DefTech'], P('S1', 2), {dur: {turn: P('S1', 3)}, stackless: true});
  };
  k.on('action', s1);
  // rule tsS1Start: the check runs at the start of every touch too, so it is already there for the serve (53011114 in the frame of the serve)
  k.on('actBegin', () => { if (sim.cc.tsS1Start) s1(); });
  // a debuff the set skill itself puts on the opponent before the set (Oikawa SF S4) already counts for that set (53011114, same frame)
  k.on('skillStart', a => { if (a.type === 'set' && sim.cc.oiDebuffPre !== false) s1(); });
  k.on('action', a => {
    const r2 = k.has('R2') && a.actor === p;
    if ((a.type === 'block' && a.isSkill) || r2) k.self('tsS1q', 'Quick', P('S1', 4), {max: P('S1', 5)});
    if ((isQuick(a) && a.isSkill) || r2) k.self('tsS1b', 'Block', P('S1', 6), {max: P('S1', 7)});
  });
  const bs = k.sk('S2'), tw = k.sk('S4');
  if (bs) bs.after = () => { for (const q of sim.backRow()) { k.buff(q, 'tsBS', 'Reflex', P('S2', 2), {dur: {nc: P('S2', 4)}, stackless: true}); k.buff(q, 'tsBS2', 'Spirit', P('S2', 3), {dur: {nc: P('S2', 4)}, stackless: true}); } };
  let mode = null;
  k.on('matchStart', () => {
    mode = p.sec('AtkTech') >= p.sec('DefTech') ? 'atk' : 'def';
    if (mode === 'atk') { if (bs) sim.addCdMod(bs, -P('S3', 1), 'Rational'); k.self('tsS3q', 'Quick', P('S3', 3)); if (k.has('R2')) { k.self('tsR2a', 'AtkTech', P('R2', 0)); k.self('tsR2b', 'DefTech', P('R2', 1)); } }
    else { if (tw) sim.addCdMod(tw, -P('S3', 7), 'Rational'); k.self('tsS3b', 'Block', P('S3', 9)); if (k.has('R2')) { k.self('tsR2a', 'DefTech', P('R2', 2)); k.self('tsR2b', 'AtkTech', P('R2', 3)); } }
  });
  if (bs) bs.before = a => { if (mode === 'atk') a.bonus.push({ref: 'Block', pct: -P('S3', 2)}); };
  // rule tsDefFull: the [Defense] state does not take the 100 % off his [TOWERING SPIKE] (captures: 18 of 18 attacks without it;
  // the table has the cut, 53013231, but asks for TouchBallSkillUnique, and this buff never shows up in the captures)
  if (tw) tw.before = a => { if (mode === 'def' && !sim.cc.tsDefFull) a.bonus.push({ref: 'Quick', pct: -P('S3', 8)}); if (sim.oppHasDebuff('any')) a.bonus.push({ref: 'Quick', pct: P('S4', 2)}); };
  k.on('preAction', a => {
    if (a.actor !== p) return;
    if (mode === 'atk' && isQuick(a)) k.self('tsS3aw', 'Awareness', Math.min(P('S3', 5), P('S3', 4) / 100 * p.sec('Reflex')), {dur: {nc: P('S3', 6)}, replace: true});
    if (mode === 'def' && a.type === 'block') k.self('tsS3rf', 'Reflex', Math.min(P('S3', 11), P('S3', 10) / 100 * p.sec('Awareness')), {dur: {nc: P('S3', 12)}, replace: true});
  });
  if (k.has('R4')) {
    k.self('tsR4', ['Strength', 'Spirit'], P('R4', 0));
    k.on('action', a => {
      if (a.actor !== p || !a.crit) return;
      if (a.type === 'block') sim.oppDebuff('front', 'tsEnrage', 8);
    });
    k.on('preAction', a => { if (a.actor === p) { (a.critBonus = a.critBonus || []).push({ref: a.type === 'block' ? 'Block' : 'Quick', pct: a.type === 'block' ? P('R4', 1) : (isSpike(a) ? P('R4', 3) : 0)}); } });
  }
};

// ---------------------------------------------------------------- Wakatoshi Ushijima (School Festival)
K[5503] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.on('action', a => { if (p.onCourt && a.crit && sim.players.includes(a.actor)) k.self('usS1', 'Awareness', P('S1', 3), {max: P('S1', 4)}); });
  k.self('usS3', 'Awareness', 2, {mode: 'mul'});
  const bg = k.sk('S4');
  let cutA = false, firstThisTurn = true;
  k.on('turnStart', () => { firstThisTurn = true; });
  k.on('preAction', a => {
    const aw = p.sec('Awareness');
    if (bg && !cutA && aw >= P('S3', 1)) { cutA = true; sim.addCdMod(bg, -P('S3', 2), 'Utter Defeat'); }
  });
  k.aura({stat: 'Strength', val: () => { const aw = p.sec('Awareness'); return aw > P('S3', 6) ? Math.min(P('S3', 9), (aw - P('S3', 6)) * P('S3', 8) / P('S3', 7)) : 0; }, who: q => q === p});
  if (bg) bg.before = a => {
    if (firstThisTurn && p.sec('Awareness') >= P('S3', 3)) a.bonus.push({ref: 'Power', pct: P('S3', 4)});
    firstThisTurn = false;
    if (sim.rng() < 0.5) sim.oppDebuff('back', 'usBG', P('S4', 3));
  };
  const ds = k.sk('S2'); if (ds) ds.after = () => sim.oppDebuff('back', 'usDS', P('S2', 3));
  if (k.has('R2')) {
    if (bg) k.on('matchStart', () => sim.addCdMod(bg, -P('R2', 0), 'Ushijima R2'));
    k.on('preAction', a => { if (a.actor === p && isSpike(a)) { const tot = a.pct + a.bonus.reduce((s, b) => s + b.pct, 0); if (tot > P('R2', 1)) a.mult *= 1 + P('R2', 2) / 100; } });
  }
  if (k.has('R4')) {
    k.self('usR4', 'Awareness', P('R4', 0));
    k.on('turnEnd', () => { k.self('usR4d', 'Awareness', -P('R4', 1), {max: 5});   /* 4.63.247: up to 5 (55035431) */ k.self('usR4p', 'Power', P('R4', 2), {max: P('R4', 3)}); });
  }
};

})(typeof window !== 'undefined' ? window : globalThis);
