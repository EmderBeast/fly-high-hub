/* HFH Simulator – kits for JP-only SP characters (part 1). */
(function (root) {
'use strict';
const HFH = root.HFH, K = HFH.KITS;
const isSpike = HFH.isSpike, isPower = HFH.isPower, isQuick = HFH.isQuick;
const blockers = sim => sim.players.filter(q => HFH.hasBlockSkill(q));

// ---------------------------------------------------------------- Takanobu Aone (After-School)
K[5103] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // rule aoS1Bench (4.63.239, screenshot of a CC match, 23.11.2026): after Aone was subbed out a teammate with a block skill still has
  // "Block Stat Up" from him for the set (next to the R2 and R4 stacks), so the S1 aura stays once he has stood on the court
  // rule aoS1Table (strict table, 51031111: RoundStart & ComeOnPlayer, cooldown 1 set, buff of 1 set, target 28): at his first round
  // on the court every player with a block skill gets it for the set. Garena captures (peak 21.11.) show target 28 also reaches the
  // bench, so later subs with a block skill have it too
  const aoS1 = new Set();
  k.on('turnStart', () => { if (sim.cc.aoS1Table && p.onCourt && !aoS1.size) for (const q of sim.players) if (HFH.hasBlockSkill(q)) aoS1.add(q); });
  k.aura({stat: 'Block', val: P('S1', 1), who: q => HFH.hasBlockSkill(q) && (!sim.cc.aoS1Table || aoS1.has(q)), when: () => sim.cc.aoS1Table ? aoS1.size > 0 : (p.onCourt || (sim.cc.aoS1Bench !== false && p.everOnCourt && !p.behindLibero))});
  k.on('turnStart', () => {
    if (!p.onCourt) return;
    // "% of the Block stat ... up to 1000 points per player": the whole Block stat, like every other "% of a stat" in the kits (4.53.1;
    // up to 4.53 the white value, which never came near the cap)
    const v = blockers(sim).filter(q => q !== p && q.onCourt).reduce((s, q) => s + Math.min(P('S1', 3), P('S1', 2) / 100 * q.stat('Block')), 0);
    k.self('aaS1', 'Block', v, {mode: 'flat', dur: {turn: P('S1', 4)}, replace: true});
  });
  // only the players on the court count and get his team effects, never the bench (the user, 06.11.2026: the skill text names
  // neither; CYCLE and Scorpion read S1 as the block skills on the court, up to 250 %). Up to 4.63.10 his ultimate also sent the
  // block skills of bench players into cooldown, and their end of cooldown reset it again (S3).
  const court = () => sim.court().filter(q => HFH.hasBlockSkill(q));
  // rule aoR24Bench (4.63.238, the user 23.11.2026): his R2 and R4 keep working after he is subbed out, once he has stood on the
  // court (sure crit, new R4 stacks and the Block bonus per turn); the R2 stacks come from his Ult and so only from the court
  const r24 = () => p.onCourt || (sim.cc.aoR24Bench !== false && p.everOnCourt && !p.behindLibero);
  const fb = k.sk('S4');
  if (fb) fb.before = a => {
    let n = 0;
    for (const q of sim.court()) for (const s of q.skills) if (HFH.isBlockSkill(s, sim) && s !== fb) { if (s.cdLeft <= 0) { s.cdLeft = s.maxCd(); s.wasUlt = s.isUlt(); n++; sim.emit('cdStart', {skill: s, p: q}); } else sim.reduceCd(s, P('S1', 6)); }
    a.bonus.push({ref: 'Block', pct: P('S1', 5) * n});
    if (a.multi >= 2) k.self('aaFBr', 'Reflex', P('S4', 2), {dur: {nc: P('S4', 3)}, stackless: true});
    for (const q of court()) k.buff(q, 'aaS3', ['Spirit', 'Reflex'], P('S3', 2), {max: P('S3', 3) / P('S3', 2)});
    k.self('aaS3s', 'Spirit', P('S3', 4), {max: P('S3', 5)});
    if (k.has('R2')) for (const q of (sim.cc.aoR2Table ? sim.players.filter(x => HFH.hasBlockSkill(x)) : court())) { k.buff(q, 'aaR2', 'PowerQuick', P('R2', 0), {max: P('R2', 1) / P('R2', 0)}); if (sim.cc.aoR2Table) q.st.aaT50 = true; else q.st.aaNext = true; }
  };
  k.on('blockEnd', e => { if (fb && e.acts.some(a => a.skill === fb) && e.res !== 'miss') sim.addMorale(P('S4', 4)); });
  k.on('cdReady', e => { if (p.onCourt && e.p && e.p.onCourt && HFH.isBlockSkill(e.skill, sim) && fb && e.skill !== fb) { sim.resetCd(fb); sim.heal(p, P('S3', 1), 'Aone S3'); } });
  if (k.has('R2')) k.on('turnStart', () => { if (sim.cc.aoR2Table && p.onCourt) for (const q of sim.players) if (HFH.hasBlockSkill(q)) q.st.aaCritT = true; });
  if (k.has('R2')) k.on('subOut', e => { if (e.p === p && !e.libero && !e.pinch && sim.cc.aoR2Set !== false) for (const q of sim.players) if (q !== p && q.st.aaNext) q.st.aaSet = true; });
  if (k.has('R2')) k.on('preAction', a => {
    if (!isSpike(a) || !HFH.hasBlockSkill(a.actor)) return;
    // rule aoR2Set (4.63.239, a player's CC match, 23.11.2026): the R2 buffs of 2 net crossings ("Spike Power Up" +50 % and "Critical") a
    // teammate holds when Aone is subbed out turn into buffs for the set ("1 Set(s)" in the buff list from the round after the sub):
    // from then on every spike of that player has the bonus and is critical
    // rule aoR2Table (strict table): 51035221 is an armed buff of 1 set that gives +50 % at every spike (it is not used up), and the
    // sure crit (51035231 -> 51035232) is an armed buff of 1 set for the block players at a round start with him on the court; both go
  // to bench players with a block skill too (target 28 in Garena captures, peak 21.11.)
    if (sim.cc.aoR2Table) { if (a.actor.st.aaT50) a.bonus.push({ref: a.stat, pct: P('R2', 2)}); if (a.actor.st.aaCritT && a.actor.skills.some(s => HFH.isBlockSkill(s, sim) && s.cdLeft > 0)) a.forceCrit = true; return; }
    if (a.actor.st.aaSet) { a.bonus.push({ref: a.stat, pct: P('R2', 2)}); a.forceCrit = true; }
    else if (a.actor.st.aaNext) { a.bonus.push({ref: a.stat, pct: P('R2', 2)}); a.actor.st.aaNext = false; }
    if (r24() && a.actor.skills.some(s => HFH.isBlockSkill(s, sim) && s.cdLeft > 0)) a.forceCrit = true;
  });
  if (k.has('R4')) {
    // 4.63.246: R4 only while he is on the court (51035411 / 51035421 RoundStart & ComeOnPlayer IF); rule aoR24Bench keeps R2 only
    const onCd = e => { if (p.onCourt && e.skill && (!e.skill.p || e.skill.p.onCourt) && HFH.isBlockSkill(e.skill, sim)) for (const q of court()) k.buff(q, 'aaR4', ['AtkTech', 'DefTech'], P('R4', 0), {max: P('R4', 1) / P('R4', 0)}); };
    k.on('skill', a => onCd({skill: a.skill})); k.on('cdStart', onCd);
    k.on('turnStart', () => { if (p.onCourt && sim.court().filter(q => HFH.hasBlockSkill(q)).length > P('R4', 2)) for (const q of sim.court()) k.buff(q, 'aaR4b', 'Block', P('R4', 3), {dur: {turn: P('R4', 4)}, stackless: true}); });
  }
  const rs = k.sk('S2'); if (rs) rs.after = () => sim.oppDebuff('back', 'aaRJS', 2);
};

// ---------------------------------------------------------------- Kenji Futakuchi (After-School)
K[5104] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  const eeb = k.sk('S2'), us = k.sk('S4');
  // rule fuS3Bench (4.63.207, CC captures 18.11.2026): his S3 spike bonus while [ULTRA SPIKE] is on cooldown goes on after he is
  // subbed out, and his cooldowns stand still on the bench (Ultra Spike in rallies 3 and 4, out from rally 5: Hirugami's Quick spike
  // x1.6 instead of x1.0 in all 9 spikes of the 18 rallies after; the same team without him x1.0)
  const bench = () => sim.cc.fuS3Bench !== false && !p.onCourt && p.everOnCourt;
  k.on('preAction', a => {
    if (!isSpike(a)) return;
    if (sim.cc.fuS3Table ? a.actor.st.fuS3T : (us && us.cdLeft > 0 && (p.onCourt || bench()))) a.bonus.push({ref: a.stat, pct: P('S3', 4)});
    if (!p.onCourt) return;
    if (eeb && eeb.cdLeft > 0) a.bonus.push({ref: a.stat, pct: P('S1', 1)});
  });
  const held = new Map(); k.on('nc', () => { for (const s of p.skills) { if (bench() && held.has(s)) s.cdLeft = held.get(s); else held.set(s, s.cdLeft); } });
  const onEEBcd = () => k.self('fuS1', ['Awareness', 'Reflex'], P('S1', 2), {dur: {turn: P('S1', 3)}, stackless: true});
  if (eeb) eeb.after = () => onEEBcd();
  k.on('cdStart', e => { if (e.skill === eeb) onEEBcd(); });
  k.on('skillStart', a => {
    if (!p.onCourt) return;
    if (a.type === 'block' && a.isUlt) k.self('fuS1s', 'Strength', P('S1', 4), {dur: {nc: P('S1', 5)}, stackless: true});
    if (a.type === 'block' && a.actor !== p) k.self('fuS2', ['Awareness', 'Reflex'], P('S2', 2), {dur: {turn: P('S2', 3)}, stackless: true});
  });
  let fuNc = -1;
  k.on('cdReady', e => {
    // rule fuAnyBlock: the end of the cooldown of any block Ult of ours counts, not only of (the table row, TagTypeSkillCDComplete 2, names no
    // skill id and may mean normal block skills too, no capture shows one yet)
    // [EVER-EVOLVING BLOCK]: in the captures the stacks come in the frame in which the block Ult of Hirugami or Kuroo is ready again
    if (sim.cc.fuAnyBlock ? !(e.skill && e.skill.type === 'block' && (e.skill === eeb || (e.skill.wasUlt != null ? e.skill.wasUlt : e.skill.isUlt())) && p.onCourt) : e.skill !== eeb) return;
    // once per net crossing (51045211-421 and 51042131 CDType 6, CDValue 1): two cooldowns that end together give one stack
    if (sim.cc.fuAnyBlock) { if (fuNc === sim.ncTotal) return; fuNc = sim.ncTotal; }
    if (us && us.cdLeft > 0) sim.reduceCd(us, P('S2', 4));
    if (!p.onCourt) return;
    // 4.63.246: only the players on the court (51045211 / 51045411 target 100); before: the bench too
    if (k.has('R2')) { for (const q of sim.court()) k.buff(q, 'fuR2', 'Basic', P('R2', 0), {max: P('R2', 1) / P('R2', 0)}); k.self('fuR2c', 'Power', P('R2', 3), {max: P('R2', 4), add: P('R2', 2)}); }
    if (k.has('R4')) { for (const q of sim.court()) k.buff(q, 'fuR4', 'Strength', P('R4', 0), {max: P('R4', 1) / P('R4', 0)}); sim.addPB(p, 'fuR4p', P('R4', 2), {filter: isPower, ref: 'Power', max: P('R4', 3)}); }
  });
  // rule fuR2Keep (4.63.220, JP capture 19.11.2026): his R2/R4 stacks stay on the players after he is subbed out (2+2 stacks,
  // unchanged in the 2 rallies after, no revert of the stats); false: they end as soon as he is not on the court (up to 4.63.219)
  k.on('turnStart', () => { if (!p.onCourt && sim.cc.fuR2Keep === false) for (const q of sim.players) q.buffs = q.buffs.filter(b => !/^fuR[24]/.test(String(b.key))); });
  k.on('turnStart', () => {
    if (!p.onCourt) return;
    // the whole Block stat of the block players, capped at 1000 each (4.53.1; up to 4.53 the white value)
    // rule fuAsS3Tab: 6.5 % as the table (buff 51043132), the text says P('S3', 5) = 6 %
    const pct = sim.cc.fuAsS3Tab !== false ? 6.5 : P('S3', 5);
    // rule fuS3Team: every player of ours with a block skill counts, he himself and the bench too (51043131 target 28 with tag 2; the
    // buff sits on 7 of 13 players in every capture, 3 of them on the bench)
    // rule fuS3Order (with fuS3Team): since the update of 12/2026 the sum starts again when his own turn comes, so only he himself and the
    // players after him in the line-up (positions 1-6, libero, bench) count: 53 of 53 first rallies (Global), before the update 42 of 42 full
    const me = sim.players.indexOf(p);
    const v = blockers(sim).filter(q => sim.cc.fuS3Team ? !sim.cc.fuS3Order || sim.players.indexOf(q) >= me : q.onCourt && q !== p).reduce((s, q) => s + Math.min(P('S3', 6), pct / 100 * q.stat('Block')), 0);
    k.self('fuS3', 'Power', v, {mode: 'flat', dur: {turn: P('S3', 7)}, replace: true});
  });
  if (us) {
    us.before = a => { if (eeb && eeb.cdLeft > P('S4', 2) || sim.cc.fuAnyBlock && sim.players.some(q => q.skills.some(s => s.type === 'block' && s.cdLeft > P('S4', 2)))) a.bonus.push({ref: 'Power', pct: P('S4', 3)}); };
    // rule fuS3Table (strict table, 51043121: SkillEnterCD of Ultra Spike -> +100 % spike power as a buff of 1 set for the players on
    // the court at that moment): it does not end with the cooldown, and players who come on later do not get it
    us.after = () => { if (sim.cc.fuS3Table) for (const q of sim.court()) q.st.fuS3T = true; for (const q of sim.players) k.buff(q, 'fuS3u', 'PowerQuick', P('S3', 1), {max: P('S3', 2) / P('S3', 1), dur: {turn: P('S3', 3)}, own: k.sim.cc.stackTimers !== false}); if (eeb) sim.resetCd(eeb); };
  }
};

// ---------------------------------------------------------------- Wakatoshi Ushijima (Blazing Beach)
K[5204] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('ubS1', 'Power', P('S1', 1));
  k.aura({stat: 'Power', val: P('S1', 3), who: q => q === p && (sim.moraleGained || 0) >= P('S1', 2)});
  k.aura({stat: 'Power', mode: 'flat', val: P('S1', 5), who: q => q === p && (sim.moraleGained || 0) >= P('S1', 4)});
  const dp = k.sk('S4'), cs = k.sk('S2');
  if (dp) { dp.after = () => { if (!sim.isAwakened()) dp.cdLeft = 0; }; dp.before = a => { if (!sim.isAwakened()) a.forceCrit = true; }; }
  let nextServeBonus = false;
  k.on('awaken', () => { nextServeBonus = true; if (k.has('R2')) k.self('ubR2', 'AtkTech', P('R2', 0), {stackless: true}); });
  // 4.63.247: the R2 ATK Technique stays after the awakening (52045211 lasts 1 set, no part removes it)
  k.on('awakenEnd', () => { if (k.has('R2')) { if (cs) sim.resetCd(cs); if (dp) sim.resetCd(dp); } });
  if (cs) { cs.before = a => { if (nextServeBonus) { a.bonus.push({ref: 'Serve', pct: P('S2', 3)}); nextServeBonus = false; } }; cs.after = () => sim.addMorale(P('S2', 2)); }
  k.aura({stat: 'Power', val: () => sim.isAwakened() ? -P('S3', 2) : P('S3', 1), who: q => q === p});
  const assist = () => Math.min(P('S3', 6), Math.floor((sim.moraleGained || 0) / P('S3', 3)) * P('S3', 4));
  k.on('preAction', a => {
    if (a.actor !== p || !isPower(a)) return;
    a.bonus.push({ref: 'Power', pct: P('S3', 5) * assist()});
    if (k.has('R4') && !sim.isAwakened()) k.self('ubR4s', 'Strength', Math.min(P('R4', 4), P('R4', 3) * assist()), {dur: {nc: P('R4', 5)}, replace: true});
  });
  if (k.has('R4')) k.on('turnStart', () => { if (!sim.isAwakened()) k.self('ubR4', 'Power', P('R4', 0), {dur: {turn: P('R4', 1)}, stackless: true}); });
};

// ---------------------------------------------------------------- Kenjiro Shirabu (Blazing Beach)
K[5205] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  const mg = () => sim.moraleGained || 0;
  k.aura({stat: 'Set', val: () => Math.min(P('S1', 3), Math.floor(mg() / P('S1', 1)) * P('S1', 2)), who: q => q === p});
  k.aura({stat: 'Awareness', val: () => Math.min(P('S1', 5), Math.floor(mg() / P('S1', 1)) * P('S1', 4)), who: q => q === p});
  k.on('skillStart', a => { if (p.onCourt && a.isUlt) k.buff(a.actor, 'shS1', 'Power', P('S1', 6), {max: P('S1', 7) / P('S1', 6)}); });
  k.on('turnStart', () => { if (!p.onCourt) for (const q of sim.players) sim.removeBuff(q, 'shS1'); });   // 4.63.247: 52051151 RoundStart & ComeOnPlayer NIF
  const td = k.sk('S2'); if (td && sim.cc.shS2Ult) td.ultBase = true; if (td) td.after = () => { for (const q of sim.players) for (const s of q.skills) if (s.type === 'spike') sim.resetCd(s); };
  // 4.63.247 (game data 52053131 / 52053141 / 52053161-191): set buffs; the base part once he stood on the court; the awakening removes
  // them only while he is on the court.
  // 4.63.286 (rule shMorCourt, the user 09.12.2026: in the game the 600/1200 morale parts only come while he is on the court): the
  // morale parts are given at a round start (52053131 -> 52053171/172) or when the awakening ends (52053151 -> 52053161/162), both
  // with ComeOnPlayer, so only while he stands on the court; once given they last for the set until an awakening that starts while
  // he is on the court (52053141). The bench path 52053181 (600 part, no ComeOnPlayer) does not show in the game. Off: the morale
  // parts count from the bench too, as up to 4.63.285.
  const morCourt = sim.cc.shMorCourt !== false;
  const mor = {600: false, 1200: false};
  // shMorCourt 'table' (strict table): 600/1200 at a round start or the end of an awakening while he is on the court (ComeOnPlayer),
  // the 600 part also from the bench (52053181), and once given they stay for the set until an awakening starts with him on the court
  const morTab = sim.cc.shMorCourt === 'table';
  const grant = () => { if (!sim.isAwakened() && (p.onCourt || (morTab && mg() >= P('S3', 5)))) { if (mg() >= P('S3', 5)) mor[600] = true; if (p.onCourt && mg() >= P('S3', 7)) mor[1200] = true; } };
  if (morCourt) {
    k.on('turnStart', grant);
    k.on('awakenEnd', () => { if (p.onCourt) { mor[600] = mg() >= P('S3', 5); mor[1200] = mg() >= P('S3', 7); } });
    k.on('awaken', () => { if (p.onCourt) mor[600] = mor[1200] = false; });
  }
  // 4.63.286 (the user 09.12.2026, game): the 600 / 1200 parts are lost as soon as he is no longer on the court (the table would keep
  // them for the set); with shMorCourt off they count from the bench as up to 4.63.285
  const m6 = () => morCourt ? mor[600] && (morTab || p.onCourt) : mg() >= P('S3', 5), m12 = () => morCourt ? mor[1200] && (morTab || p.onCourt) : mg() >= P('S3', 7);
  k.aura({stat: 'Strength', val: () => (p.onCourt && sim.isAwakened()) ? 0 : ((sim.cc.shBaseCourt ? p.onCourt : p.everOnCourt) ? P('S3', 4) : 0) + (m6() ? P('S3', 6) : 0) + (m12() ? P('S3', 8) : 0), who: q => q.onCourt});
  const fs = k.sk('S4');
  let exitBuff = false;
  // 4.63.296 (rule shR4From): the exit buff 52055421 is an AfterSkill of the S3 part 52053121. Up to 11.12.2026 it ran in the game
  // at every resonance step (a player's screenshot 09.12.2026: skills 1/1/1/1 gave "Strength&Spirit Stat Up +40 %, 1 Set(s)"; sim
  // 4.63.286-295, rule shR4Any); on 12.12.2026 players reported it only from R2 (sim 4.63.296-331); two captures of 29.12.2026
  // show it at R1 again on all six players (4.63.332). The table's own check is
  // SkillResonanceNumber >= 10 (= R4), value 4. The removal at the next awakening (52055431) is only in the R4 step, so below R4 the
  // buff stays for the set. Older saves with shR4Any false read as 4.
  const r4From = sim.cc.shR4Any === false ? 4 : (+sim.cc.shR4From || 1);
  const r4Any = (p.R || 0) >= Math.min(4, Math.max(1, Math.round(r4From)));
  // rule shR4First (4.63.339): the exit skill 52053121 runs on the first player of the team list who is on the court (64 of 64 captured exits:
  // the lowest seat), and the table's check SkillResonanceNumber >= 10 looks at that player. So the buff comes when he has R4 (Club
  // Contest: 41 with it, 8 without it, no exception); Shirabu's own step does not matter. This also explains the older reports about R1 and R2
  const first = () => sim.players.filter(q => q.onCourt).sort((a, b) => (a.starter ? a.homeSlot : 9) - (b.starter ? b.homeSlot : 9))[0];
  const exitOk = () => { if (!sim.cc.shR4First) return k.has('R4') || r4Any; const q = first(); return !!q && (q.R || 0) >= 4; };
  if (fs) {
    // rule shS4Now (4.63.313): in an awakening the +Strength and +Awareness of S3 already count for the
    // FOCUSED SET that casts them, like Iwaizumi's iwS4Now (captures: 43 awakening sets of 15 matches carry the +150 % themselves, their
    // power in the sim -35.8 % against the game, with the rule -2.3 %). The duration stays 2 net crossings
    const s3Buffs = () => { for (const q of sim.players) { k.buff(q, 'shS3a', 'Awareness', P('S3', 1), {dur: {nc: P('S3', 3)}, stackless: true}); k.buff(q, 'shS3s', 'Strength', P('S3', 2), {dur: {nc: P('S3', 3)}, stackless: true}); } };
    let s3Now = false;
    let fill = false;   // rule shFillSet: this set starts the awakening, also when the bar was already full before it (counted in the captures: leaving that case out makes them worse)
    k.on('skillStart', a => { if (a.skill !== fs) return; fill = !!(sim.cc.shFillSet && sim.awakenFree); if (sim.cc.shS4Now && sim.isAwakened() && !fill) { s3Buffs(); s3Now = true; } });
    fs.after = a => {
      const now = s3Now; s3Now = false;
      if (sim.isAwakened() && !fill) {
        sim.nextPowerSpikeBonus = P('S4', 2);
        if (!now) s3Buffs();
        sim.shExitAfterSpike = true;
      } else sim.reduceCd(fs, P('S4', 3));
      if (k.has('R2')) for (const q of sim.players) k.buff(q, 'shR2', 'Power', P('R2', 0), {dur: {nc: P('R2', 1)}, stackless: true});
    };
    // 4.63.286 (rule shR4Bench, game data 52055431: ComeOnPlayer + awakening starts -> RemoveBuff 52055421): the R4 exit buff only
    // ends at an awakening that starts while he is on the court; while he sits on the bench it goes on. Off: it ends at the next
    // awakening wherever he is, as up to 4.63.285.
    k.on('awaken', () => { if (k.has('R4') && (p.onCourt || sim.cc.shR4Bench === false)) exitBuff = false; if (k.has('R2')) { sim.resetCd(fs); k.self('shR2s', 'Set', P('R2', 2), {dur: {nc: P('R2', 3)}, stackless: true}); } });
  }
  k.on('preAction', a => { if (isPower(a) && sim.nextPowerSpikeBonus) { a.bonus.push({ref: 'Power', pct: sim.nextPowerSpikeBonus}); sim.nextPowerSpikeBonus = 0; } });
  // rule shExitPre: the exit runs with the spike after his FOCUSED SET, not after it (52053121 TimePoint 5): [Awakening] 300 and 52053113 go,
  // the S3 base part 52053131-33 and the exit buff 52055421 come before the spike, so it already has them
  const shExit = a => { if (isSpike(a) && sim.shExitAfterSpike) { sim.shExitAfterSpike = false; sim.exitAwakening(); if (exitOk()) exitBuff = true; } };
  k.on('preAction', a => { if (sim.cc.shExitPre) shExit(a); });
  k.on('action', shExit);
  // 4.63.286 (rule shR2R4): the game data put the R4 text's first part (+100 % Strength for him once 600 morale are gathered,
  // 52055411) into the R2 step (resonanceskilldetail 5205502 AddSkill 52055221, 52055411); R4 (5205504) only holds the exit buff
  // 52055421/431. So it already works at R2, as players see in the game. Off: only from R4, as up to 4.63.285.
  if (sim.cc.shR2R4 !== false ? k.has('R2') : k.has('R4')) k.aura({stat: 'Strength', val: P('R4', 1), who: q => q === p, when: () => mg() >= P('R4', 0)});
  if (k.has('R4') || r4Any || sim.cc.shR4First) {
    k.aura({stat: 'Strength', val: P('R4', 2), who: () => true, when: () => exitBuff});
    k.aura({stat: 'Spirit', val: P('R4', 3), who: () => true, when: () => exitBuff});
  }
};

// ---------------------------------------------------------------- Takahiro Hanamaki (Blazing Beach)
K[5206] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('haS1', 'DefTech', P('S1', 1));
  k.on('awaken', () => { k.self('haS1a', 'Set', P('S1', 2), {dur: {turn: P('S1', 4)}, stackless: true}); k.self('haS1b', 'Receive', P('S1', 3), {dur: {turn: P('S1', 4)}, stackless: true}); });
  k.on('awakenEnd', () => { k.self('haS1c', 'Receive', P('S1', 5), {dur: {turn: P('S1', 7)}, stackless: true}); k.self('haS1d', 'Set', P('S1', 6), {dur: {turn: P('S1', 7)}, stackless: true}); });
  const st = k.sk('S2');
  if (st) st.after = () => { if (!sim.isAwakened()) sim.addMorale(P('S2', 2)); else for (const q of sim.players) k.buff(q, 'haSS', 'PowerQuick', P('S2', 3), {dur: {nc: P('S2', 4)}, stackless: true}); };
  if (st && k.has('R2')) st.ultIf = () => (sim.moraleGained || 0) >= P('R2', 3);
  k.on('turnEnd', () => { if (p.onCourt && !sim.isAwakened()) { sim.addMorale(P('S3', 1)); for (const q of sim.players) k.buff(q, 'haS3', ['AtkTech', 'DefTech'], P('S3', 2), {dur: {turn: P('S3', 4) + 1}, stackless: true}); } });
  const ad = k.sk('S4');
  let cut = 0;
  const steps = () => Math.floor((sim.moraleGained || 0) / P('S3', 5));
  k.on('action', () => { const n = steps(); if (ad && n > cut) { sim.addCdMod(ad, -(n - cut) * P('S3', 6), 'Hanamaki'); cut = n; } });
  k.aura({stat: 'Receive', val: () => Math.min(P('S3', 8), steps() * P('S3', 7)), who: q => q === p});
  k.aura({stat: 'Reflex', val: () => Math.min(P('S3', 10), steps() * P('S3', 9)), who: q => q === p});
  if (ad) { ad.before = a => { if (!sim.awakenedOnce) sim.addMorale(P('S4', 2)); else { a.bonus.push({ref: 'Receive', pct: P('S4', 3)}); sim.addMorale(P('S4', 4)); } }; }
  if (k.has('R2')) {
    k.on('preAction', a => { if (a.actor === p && a.type === 'set') a.bonus.push({ref: 'Set', pct: Math.min(P('R2', 2), Math.floor((sim.moraleGained || 0) / P('R2', 0)) * P('R2', 1))}); });
    k.aura({stat: 'Set', mode: 'flat', val: P('R2', 4), who: q => q === p && (sim.moraleGained || 0) >= P('R2', 3)});
  }
  if (k.has('R4')) {
    let pending = false, once = false;   // 4.63.247: once per set (52065411 cd 1 set)
    const enter = () => { if (!once) { once = true; pending = true; } };
    k.on('matchStart', () => { if (p.onCourt) enter(); }); k.on('subIn', e => { if (e.p === p) enter(); });
    k.on('turnEnd', () => { if (pending) { pending = false; if (ad) sim.resetCd(ad); sim.addMorale(P('R4', 0)); } });
    k.on('skillStart', a => { if (a.actor === p && a.isUlt) for (const q of sim.players) k.buff(q, 'haR4', 'AtkTech', P('R4', 1), {dur: {nc: P('R4', 2)}, stackless: true}); });
  }
};

// ---------------------------------------------------------------- Morisuke Yaku (Fireworks Festival, libero)
K[5303] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('yaS1', 'Receive', P('S1', 1));
  let analysis = 0, gained = 0;
  const addA = n => { analysis += n; gained += n; k.self('yaAn', ['Receive', 'Save'], P('S1', 3), {max: 999, add: n}); if (k.has('R2') && Math.floor(gained / P('R2', 0)) > Math.floor((gained - n) / P('R2', 0))) p.st.yaCrit = true; };
  k.on('matchStart', () => { if (k.has('R4')) addA(P('R4', 0)); });
  k.on(HFH.touchEvt(sim), a => { if (p.onCourt && HFH.isPerfect(sim, a)) addA(P('S1', 2)); });
  const as = k.sk('S2');
  if (as) as.before = a => { if (sim.lastReceiveQuality === 'PERFECT') a.forceCrit = true; };
  k.on('turnStart', () => { if (as && as.cdLeft <= 0 && p.onCourt) for (const q of sim.players) k.buff(q, 'yaAS', 'Spirit', P('S2', 2), {dur: {turn: P('S2', 3)}, stackless: true}); });
  const dc = k.sk('S4');
  // rule yaRecvNow: the teammate's receive skill that starts S3 has the bonus itself (53033115, 53 of 53), then every receive up to Yaku's next one (53033118)
  const now = () => sim.flow('yaRecvNow');
  k.on('skillStart', a => { if (p.onCourt && a.actor !== p && a.type === 'receive') { if (dc) sim.resetCd(dc); const had = sim.yaRecv; sim.yaRecv = P('S3', 1); if (now() && !had) a.bonus.push({ref: 'Receive', pct: sim.yaRecv}); } });
  k.on('preAction', a => {
    if (a.type === 'receive' && sim.yaRecv) a.bonus.push({ref: 'Receive', pct: sim.yaRecv});
    if (a.actor === p && a.type === 'receive') { if (p.st.yaCrit) { a.forceCrit = true; p.st.yaCrit = false; } }
  });
  k.on('action', a => { if (a.actor === p && a.type === 'receive') sim.yaRecv = 0; });
  // 4.63.247: S3 part 53033141/53033151 (missing up to 4.63.246): the first save of each round is PERFECT while he is on the court
  let yaSave = false; k.on('turnStart', () => { yaSave = p.onCourt; });
  k.on('preAction', a => { if (yaSave && a.type === 'save' && sim.players.includes(a.actor)) { yaSave = false; HFH.forcePerfect(sim, a); } });
  const lift = e => { if (p.onCourt && e.quality === 'GOOD') e.quality = 'PERFECT'; sim.lastReceiveQuality = e.quality; };
  if (sim.cc.perfectReal) {   // before every other effect, also for a free ball (game data 53033131-33 change the result itself)
    (sim.handlers.receiveEnd = sim.handlers.receiveEnd || []).unshift({owner: p, fn: lift});
  } else k.on('receiveEnd', lift);
  if (dc) dc.after = () => { if (analysis > P('S4', 2)) { analysis = 0; sim.removeBuff(p, 'yaAn'); for (const q of sim.court()) sim.heal(q, P('S4', 3), 'Yaku'); for (const q of sim.players) if (q !== p) k.buff(q, 'yaDC', 'Receive', P('S4', 4), {mode: 'flat', stackless: true}); } };
  k.on('action', a => { if (a.actor === p && a.type === 'receive') for (const q of sim.players) sim.removeBuff(q, 'yaDC'); });   // 4.63.247: 53034141
  if (k.has('R2')) k.skill({slot: 'R2', name: 'Save (R2)', type: 'save', ult: true, pct: () => P('R2', 1), cd: P('R2', 4), before: a => { a.forceCrit = true; k.self('yaR2', 'Spirit', P('R2', 2), {dur: {turn: P('R2', 3)}, stackless: true}); }});
  if (k.has('R4')) {
    // 4.63.284: game data 53035411/21 check only the [Analysis] stacks, no ComeOnPlayer (Global and JP alike): the team buffs go on
    // after he is subbed out (rule yaR4Bench)
    const yaR4on = () => p.onCourt || sim.cc.yaR4Bench !== false;
    k.aura({stat: 'DefTech', val: P('R4', 3), who: () => true, when: () => yaR4on() && gained >= P('R4', 2)});
    k.aura({stat: 'AtkTech', val: P('R4', 5), who: () => true, when: () => yaR4on() && gained >= P('R4', 4)});
  }
};

// ---------------------------------------------------------------- Shinsuke Kita (Fireworks Festival)
K[5304] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.on('preAction', a => {
    if (a.actor === p) {
      a.noCrit = true;
      const v = Math.min(P('S1', 4), p.sec('DefTech') / P('S1', 1) * P('S1', 2));
      k.self('kiS1r', 'Receive', v, {replace: true, stackless: true}); k.self('kiS1s', 'Save', Math.min(P('S1', 4), p.sec('DefTech') / P('S1', 1) * P('S1', 3)), {replace: true, stackless: true});
    }
  });
  const tranq = n => { for (const q of sim.players) sim.addDebuff(q, 'kiTr', ['Awareness', 'Reflex'], -P('S1', 6), {max: P('S1', 7), add: n}); };
  let kiOnce = false;   // 4.63.247: once per set (53041121 cd 1 set)
  k.on('matchStart', () => { if (p.onCourt && !kiOnce) { kiOnce = true; tranq(P('S1', 5)); } });
  k.on('subIn', e => { if (e.p === p && !kiOnce) { kiOnce = true; tranq(P('S1', 5)); } });
  const ss = k.sk('S2'); if (ss) ss.after = () => { tranq(P('S2', 2)); for (const q of sim.court()) if (sim.hasDebuff(q)) k.buff(q, 'kiSS', ['AtkTech', 'DefTech'], P('S2', 5), {dur: {turn: P('S2', 6)}, stackless: true}); };
  let def = 0;
  k.on('debuffLost', e => { if (p.onCourt) def = Math.min(P('S3', 3), def + P('S3', 1) * e.n); });
  k.on('preAction', a => { if (!p.onCourt) return; if (a.type === 'receive' || a.type === 'save') a.bonus.push({ref: a.stat, pct: P('S3', 2) * def}); k.buff(a.actor, 'kiS3', 'Strength', Math.min(P('S3', 5), P('S3', 4) * def), {replace: true, stackless: true}); });
  // rule kiS4Before (4.63.217, JP captures 19.11.2026, 4 of 4): RALLY THE TROOPS removes the debuffs, gives +15 % ATK/DEF
  // Technique and the S3 [Defense] stacks when it starts, before his own receive; the receive counts with all of it
  const rally = a => {
    const d0 = def;
    for (const q of sim.court()) { const n = sim.removeDebuff(q, null, P('S4', 2)); if (n) k.buff(q, 'kiRT', ['AtkTech', 'DefTech'], P('S4', 3), {dur: {turn: P('S4', 4)}, stackless: true}); }
    if (a && def > d0 && p.onCourt) { a.bonus.push({ref: a.stat, pct: P('S3', 2) * (def - d0)}); k.buff(p, 'kiS3', 'Strength', Math.min(P('S3', 5), P('S3', 4) * def), {replace: true, stackless: true}); }
  };
  const rt = k.sk('S4');
  if (rt) { rt.before = a => { if (sim.cc.kiS4Before !== false) rally(a); }; rt.after = () => { if (sim.cc.kiS4Before === false) rally(null); }; }
  if (k.has('R2')) k.on('turnEnd', () => { if (!p.onCourt) return; for (const q of sim.court()) { if (q.sec('Awareness') <= P('R2', 0)) k.buff(q, 'kiR2s', 'Strength', P('R2', 1), {dur: {turn: P('R2', 2) + 1}, stackless: true}); if (sim.hasDebuff(q)) k.buff(q, 'kiR2p', 'Spirit', P('R2', 3), {dur: {turn: P('R2', 4) + 1}, stackless: true}); } });
  if (k.has('R4')) {
    let first = true;
    if (rt) sim.addCdMod(rt, -P('R4', 5), 'Kita R4');
    k.on('turnEnd', () => {
      if (!p.onCourt) return;
      if (first) { first = false; for (const q of sim.court()) { sim.removeDebuff(q, null); k.buff(q, 'kiR4a', 'Awareness', -P('R4', 0), {stackless: true}); k.buff(q, 'kiR4s', 'Strength', P('R4', 1), {stackless: true}); } }
      for (const q of sim.players) sim.addDebuff(q, 'kiTr', ['Awareness', 'Reflex'], -P('R4', 3), {max: P('R4', 4), add: P('R4', 2)});
    });
    k.on('subOut', e => { if (e.p === p) for (const q of sim.players) { sim.removeBuff(q, 'kiR4a'); sim.removeBuff(q, 'kiR4s'); } });
  }
};

// ---------------------------------------------------------------- Rintaro Suna (Fireworks Festival)
K[5305] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  const SO = 'suSO';
  const so = () => sim.stacks(p, SO);
  k.on('matchStart', () => { sim.addDebuff(p, SO, 'Quick', -P('S1', 4), {max: P('S1', 5), add: P('S1', 3)}); });
  let quickFlat = 0;
  k.aura({stat: 'Quick', mode: 'flat', val: () => quickFlat, who: q => q === p});
  let below5 = false, below3 = false, below7 = false, spikeBonus = 0;
  k.on('debuffLost', e => {
    if (e.p !== p) return;
    quickFlat = Math.min(P('S1', 2), quickFlat + P('S1', 1) * e.n);
    if (k.has('R2')) spikeBonus = Math.min(P('R2', 3), spikeBonus + P('R2', 2) * e.n);
    const n = so(); const us = k.sk('S4');
    if (!below5 && n < P('S3', 4)) { below5 = true; if (us) sim.addCdMod(us, -P('S3', 5), 'Suna'); }
    if (!below3 && n < P('S4', 2)) below3 = true;
    if (!below7 && k.has('R2') && n < P('R2', 0)) below7 = true;
  });
  k.self('suS3', 'Quick', P('S3', 1)); k.self('suS3b', 'Block', P('S3', 2), {mode: 'flat'});
  k.on('preAction', a => {
    if (a.actor !== p) return;
    if (a.type === 'block' && sim.hasDebuff(p)) a.forceCrit = true;
    if (isSpike(a) && spikeBonus) { a.bonus.push({ref: 'Quick', pct: spikeBonus}); spikeBonus = 0; }
    if (k.has('R4') && sim.hasDebuff(p)) k.self('suR4', 'Strength', P('R4', 4), {dur: {nc: P('R4', 5)}, stackless: true});
  });
  // 4.63.247: on the bench too (53053131); R4 refills at the round start (53055411), before the removal of this round
  k.on('turnStart', () => { if (k.has('R4') && so() < P('R4', 0)) sim.addDebuff(p, SO, 'Quick', -P('R4', 2), {max: P('R4', 3), add: P('R4', 1)}); sim.removeDebuff(p, SO, P('S3', 3)); });
  const pb = k.sk('S2'); if (pb) pb.before = a => a.bonus.push({ref: 'Block', pct: P('S2', 2) * so()});
  const us = k.sk('S4'); if (us) us.before = a => { if (below3) { a.extra.ignoreBlock = true; a.bonus.push({ref: 'Quick', pct: P('S4', 3)}); } if (below7) a.forceCrit = true; };
};

})(typeof window !== 'undefined' ? window : globalThis);
