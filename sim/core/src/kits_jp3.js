/* HFH Simulator – kits for JP-only SP characters (part 3): the JP update of 26.11.2026 (hfh-builder texts, JP client stats).
 * Kiyoomi Sakusa (Winter Break) 5604, Motoya Komori (Winter Break) 5605, Aran Ojiro (Winter Sports) 5703, Koshi Sugawara
 * (Winter Sports) 5704, their bonds 1264 / 1265 and memories 215604 / 245605 / 215703 / 235704.
 * Not checked against the server yet (no captures): built from the skill texts. Where a text cannot be followed exactly, the
 * comment says what the simulator does instead. [Germaphobe] is one debuff (key 'germ') for every source, so the stacks of
 * Sakusa, Komori and the memory share the limit of 10. */
(function (root) {
'use strict';
const HFH = root.HFH, K = HFH.KITS, B = HFH.BONDS, M = HFH.MEMS;
const isSpike = HFH.isSpike, isPower = HFH.isPower, isQuick = HFH.isQuick;
const TOUCH = {serve: 1, receive: 1, set: 1, spike: 1, block: 1, save: 1, dump: 1};
const GERM = 'germ';
// [Germaphobe]: all seven Basic stats -2 % each stack, up to 10 (buff 56041121 ModifyTarget [0..6], tag 9; 4.63.243-245 had Save only,
// read from the first ModifyTarget entry)
const germ = (sim, q, n, pct, max) => sim.addDebuff(q, GERM, 'Basic', -pct, {max, add: n});
const own = (sim, a) => a && a.actor && sim.players.includes(a.actor);

// ---------------------------------------------------------------- Kiyoomi Sakusa (Winter Break)
K[5604] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  const SD = 'sakSD', sd = () => sim.stacks(p, SD);
  // S1 PERFECTIONIST: Power and Receive +%; a touch that is not PERFECT (either side) gives every player on the court a stack of
  // [Germaphobe] (Basic -2 % each, up to 10, for the match). The opponent's touches are not simulated one by one: each of its
  // touches (oppTouch) counts as not PERFECT, and the opponent gets the debuff as a marker.
  k.self('sakS1', ['Power', 'Receive'], P('S1', 1));   // buff 56041113 ModifyTarget [1, 4]: Power ATK and Receive, as the text
  const spread = () => { if (!p.onCourt) return; for (const q of sim.court()) germ(sim, q, P('S1', 2), P('S1', 3), P('S1', 4)); sim.oppDebuff('all', 'sakGerm', 99, P('S1', 2), P('S1', 4)); };
  k.on(HFH.touchEvt(sim), a => { if (own(sim, a) && TOUCH[a.type] && !HFH.isPerfect(sim, a)) spread(); });
  k.on('oppTouch', () => spread());
  // S3 NO REGRETS: every debuff stack he loses gives him a [Self-Discipline] stack (Receive +2 % each, up to 50, for the match);
  // over 10 stacks [ADVANTAGEOUS SPIKE] counts as an Ultimate with 4 net crossings more cooldown, and his spikes get +300 % of
  // Power ATK; over 20 stacks Power ATK +2400/4200/6000 for the match
  // 4.63.307 (rule sakSdOnce): e.m = the stacks with a debuff on two stats ([Tranquil]) counted once; skill 56043111 (ILoseDeBuff,
  // no cooldown) adds one stack of buff 56043111 (limit 50)
  k.on('debuffLost', e => { if (e.p === p && k.has('S3')) k.self(SD, 'Receive', P('S3', 3), {max: P('S3', 4), add: (sim.cc.sakSdOnce !== false && e.m != null ? e.m : e.n) * P('S3', 2) / P('S3', 1)}); });
  const as = k.sk('S2');
  if (as) {
    as.ultIf = () => k.has('S3') && sd() > P('S3', 6);
    let longer = false;
    k.on('debuffLost', () => { if (!longer && as.ultIf()) { longer = true; as.cdMods.push({v: P('S3', 7), src: 'sakS3'}); } });
    // S2: each [Self-Discipline] stack Power ATK +10 %, up to 150 %, for 2 net crossings
    as.before = () => k.self('sakS2', 'Power', Math.min(P('S2', 3), sd() * P('S2', 2)), {dur: {nc: P('S2', 4)}, stackless: true, replace: true});
  }
  k.on('preAction', a => {
    if (a.actor !== p) return;
    if (isSpike(a) && k.has('S3') && sd() > P('S3', 6)) a.bonus.push({ref: 'Power', pct: P('S3', 8)});
    // R4: receive power +20 % of Receive per stack (up to 600 %); a spike gives Strength +7.5 % per stack (up to 150 %) for 2 nc
    if (k.has('R4') && a.type === 'receive') a.bonus.push({ref: 'Receive', pct: Math.min(P('R4', 1), sd() * P('R4', 0))});
    if (k.has('R4') && isSpike(a)) k.self('sakR4', 'Strength', Math.min(P('R4', 3), sd() * P('R4', 2)), {dur: {nc: P('R4', 4)}, stackless: true, replace: true});
  });
  k.aura({stat: 'Power', mode: 'flat', val: () => P('S3', 10), who: q => q === p, when: () => k.has('S3') && sd() > P('S3', 9)});
  // S4 POWERFUL RECEIVE: critical with +60 % of Receive when he got a debuff in this rally
  const pr = k.sk('S4');
  if (pr) pr.before = a => { if (p.debuffRally === sim.rally) { a.forceCrit = true; a.bonus.push({ref: 'Receive', pct: P('S4', 2)}); } };
  // R2: a debuff he gets: Spirit +20 %, up to 100 %, for 1 round; a debuff he loses resets [POWERFUL RECEIVE]
  if (k.has('R2')) {
    k.on('debuffGained', e => { if (e.p === p) k.self('sakR2', 'Spirit', P('R2', 0), {max: P('R2', 1) / P('R2', 0), dur: {turn: P('R2', 2)}}); });
    k.on('debuffLost', e => { if (e.p === p && pr) sim.resetCd(pr); });
  }
};

// ---------------------------------------------------------------- Motoya Komori (Winter Break, libero)
K[5605] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S1 KEY TO THE TEAM: Set and Receive +1200/2100/3000; after his set the next spike is critical if its spiker has a debuff;
  // a critical touch of a teammate with a debuff makes his next set critical
  k.self('koS1', ['Set', 'Receive'], P('S1', 1), {mode: 'flat'});   // buff 56051113 ModifyTarget [2, 4]: Set and Receive, as the text
  let setCrit = false, spikeCrit = false;
  k.on('action', a => {
    if (a.actor === p && a.type === 'set') spikeCrit = true;
    else if (isSpike(a)) spikeCrit = false;
    if (p.onCourt && own(sim, a) && a.actor !== p && a.crit && sim.hasDebuff(a.actor)) setCrit = true;
  });
  k.on('preAction', a => {
    if (a.actor === p && a.type === 'set' && setCrit) { setCrit = false; a.forceCrit = true; }
    if (isSpike(a) && own(sim, a) && spikeCrit && sim.hasDebuff(a.actor)) a.forceCrit = true;
  });
  // 4.63.307 (rule koRandomType): S2 and S3 take the stack from ONE debuff of the player, picked at random, not from each of his
  // debuffs. Text: "randomly have 1 Debuff stack(s) removed" / "1 Debuff stack(s) are randomly removed from that player". JP
  // table 167475: skills 56052131 (S2) and 56053141 (S3) use RemoveRandomTypeBuff (1 = debuff, 1 stack, target 100 = our players
  // on the court / 1 = the player); Kita FF S4 53044131 has RemoveAllTypeBuff 1, 1 = a stack of every debuff, his own S4
  // 56054121 RemoveAllTypeBuff with all stacks. A CC video with Sakusa WB and Komori WB (all R1): Sakusa's [Self-Discipline]
  // over 10 after about 140 s and 27 at the end; with a stack of every debuff the simulator had over 10 after 66 s.
  const rmRandom = (q, n) => sim.cc.koRandomType !== false ? sim.removeRandomDebuff(q, n) : sim.removeDebuff(q, null, n);
  // S2 ALL-AROUND DEFENSIVE GUARDIAN: after the receive every player on our court loses 1 debuff stack and gets 1 [Germaphobe]
  const dg = k.sk('S2');
  if (dg) dg.after = () => { for (const q of sim.court()) { rmRandom(q, P('S2', 2)); germ(sim, q, P('S2', 3), P('S2', 4), P('S2', 5)); } };
  // S3 TEAM SUPPORT: Set +2000/3500/5000; a teammate with a debuff who touches the ball: Strength and Spirit +12/21/30 %, up to
  // 60 %, for 1 round, then 1 of his debuff stacks goes; after [GAME-CHANGING SET]: Set -7000 (1 stack, 2 rounds) and his set power
  // +50 % of Set, up to 150 %, for the match
  k.self('koS3', 'Set', P('S3', 1), {mode: 'flat'});
  k.on('action', a => {
    if (!p.onCourt || !own(sim, a) || !TOUCH[a.type] || !sim.hasDebuff(a.actor)) return;
    k.buff(a.actor, 'koS3', ['Strength', 'Spirit'], P('S3', 2), {max: P('S3', 3) / P('S3', 2), dur: {turn: P('S3', 4)}});
    rmRandom(a.actor, P('S3', 5));
  });
  // S4 GAME-CHANGING SET: with a debuff on him all his debuffs go, its cooldown is reset and the set gets +80 % of Set
  const gc = k.sk('S4');
  if (gc) {
    let reset = false;
    gc.before = a => { reset = false; if (sim.hasDebuff(p)) { sim.removeDebuff(p, null); reset = true; a.bonus.push({ref: 'Set', pct: P('S4', 2)}); } };
    gc.after = () => {
      if (reset) sim.resetCd(gc);
      if (k.has('S3')) { sim.addDebuff(p, 'koS3d', 'Set', -P('S3', 6), {mode: 'flat', stackless: true, dur: {turn: P('S3', 8)}}); k.self('koS3u', 'Set', P('S3', 6), {mode: 'flat', stackless: true, dur: {nc: 2}});   /* game data: one stack (tag 9), and Set +7000 for 2 nc (buffs 56053151/56053161) */ sim.addPB(p, 'koS3p', P('S3', 9), {filter: a => a.type === 'set', ref: 'Set', max: P('S3', 10) / P('S3', 9)}); }
    };
  }
  // R2: Strength +60 % on the court; a teammate's Power spike: +20 % of Power ATK for every debuff stack he got this match (up to
  // 200 %); a Quick spike: Quick ATK +10 % per stack (up to 60 %) for 2 nc
  if (k.has('R2')) {
    k.aura({stat: 'Strength', val: P('R2', 0), who: q => q === p, when: () => p.onCourt});
    k.on('preAction', a => {
      if (!p.onCourt || !own(sim, a) || !isSpike(a)) return;
      const n = a.actor.debuffsGot || 0;
      if (isPower(a)) a.bonus.push({ref: 'Power', pct: Math.min(P('R2', 3), Math.floor(n / P('R2', 1)) * P('R2', 2))});
      else k.buff(a.actor, 'koR2q', 'Quick', Math.min(P('R2', 7), Math.floor(n / P('R2', 5)) * P('R2', 6)), {dur: {nc: P('R2', 8)}, stackless: true, replace: true});
    });
  }
  // R4: at the start of each round our players Spirit +60 % (1 round) and 1 [Germaphobe]; at the end 1 [Germaphobe] goes and
  // Strength +60 % (1 round)
  if (k.has('R4')) {
    k.on('turnStart', () => { if (!p.onCourt) return; for (const q of sim.court()) { k.buff(q, 'koR4s', 'Spirit', P('R4', 0), {dur: {turn: P('R4', 1)}, stackless: true}); germ(sim, q, P('R4', 2), 2, 10); } });
    k.on('turnEnd', () => { if (!p.onCourt) return; for (const q of sim.court()) { sim.removeDebuff(q, GERM, P('R4', 3)); k.buff(q, 'koR4t', 'Strength', P('R4', 4), {dur: {turn: P('R4', 5)}, stackless: true}); } });
  }
};

// ---------------------------------------------------------------- Aran Ojiro (Winter Sports)
K[5703] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  const BC = 'arBC';
  // S1 ULTIMATE OFFENSE: Power +%; each round on the court +4 [Bold and Carefree] (Awareness -5 % each, up to 10); every stack
  // gained costs 12 Stamina, every stack lost gives 10 back
  k.self('arS1', 'Power', P('S1', 1));
  const gain = n => { if (n <= 0) return; const b = sim.stacks(p, BC); sim.addDebuff(p, BC, 'Awareness', -P('S1', 3), {max: P('S1', 4), add: n}); const got = sim.stacks(p, BC) - b; if (got > 0) sim.drain(p, Math.floor(got / P('S1', 5)) * P('S1', 6)); };
  k.on('turnStart', () => { if (p.onCourt) gain(P('S1', 2)); });
  k.on('debuffLost', e => { if (e.p === p && (e.key === BC || e.key == null)) sim.heal(p, Math.floor(e.n / P('S1', 7)) * P('S1', 8), 'Aran WS S1'); });
  // S2 EXPERT SERVE: Strength +10 % for 1 round; critical below 60 Stamina
  const es = k.sk('S2');
  if (es) { es.before = a => { if (p.stamina < P('S2', 4)) a.forceCrit = true; }; es.after = () => k.self('arS2', 'Strength', P('S2', 2), {dur: {turn: P('S2', 3)}, stackless: true}); }
  // S3 EXCEPTIONAL STRENGTH: a serve skill of our side gives him 2 [Bold and Carefree]; every 20 Stamina he recovers Power +%
  let healed = 0;
  k.on('skillStart', a => { if (p.onCourt && own(sim, a) && a.type === 'serve' && k.has('S3')) gain(P('S3', 1)); });
  k.on('heal', e => { if (e.p === p && e.n > 0) healed += e.n; });
  k.aura({stat: 'Power', val: () => k.has('S3') ? Math.min(P('S3', 4), Math.floor(healed / P('S3', 2)) * P('S3', 3)) : 0, who: q => q === p});
  // S4 BOLD SPIKE: below 40 Stamina Strength +100 % for 2 nc
  const bs = k.sk('S4');
  if (bs) bs.before = () => { if (p.stamina < P('S4', 2)) k.self('arS4', 'Strength', P('S4', 3), {dur: {nc: P('S4', 4)}, stackless: true}); };
  // R2: his Stamina does not fall below 25; at the end of each round our players +5 Stamina and one stack goes
  if (k.has('R2')) {
    p.stFloor = P('R2', 0);
    k.on('turnEnd', () => { if (!p.onCourt) return; for (const q of sim.court()) sim.heal(q, P('R2', 1), 'Aran WS R2'); sim.removeDebuff(p, BC, P('R2', 2)); });
  }
  // R4: a teammate losing a debuff gives him 2 Stamina; his spike costs 20 Stamina and gets +300 % of Power ATK; below 40 Stamina
  // Power ATK +4000
  if (k.has('R4')) {
    k.on('debuffLost', e => { if (p.onCourt && e.p !== p && sim.players.includes(e.p)) sim.heal(p, P('R4', 0), 'Aran WS R4'); });
    k.on('preAction', a => { if (a.actor === p && isSpike(a)) { sim.drain(p, P('R4', 1)); a.bonus.push({ref: 'Power', pct: P('R4', 2)}); } });
    k.aura({stat: 'Power', mode: 'flat', val: P('R4', 5), who: q => q === p && q.stamina < P('R4', 4)});
  }
};

// ---------------------------------------------------------------- Koshi Sugawara (Winter Sports, setter)
K[5704] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  const CO = 'suwCo';
  // [Cooperation] raises Set and Serve (buff 57041124 ModifyTarget [2, 5]), up to 20 stacks
  const coop = n => { if (n > 0) k.self(CO, ['Set', 'Serve'], P('S1', 4), {max: P('S1', 5), add: n}); };
  const coN = () => sim.stacks(p, CO + ':Set');
  // S1 COURT AWARENESS: at the start of each round our players lose 20 % of their current Stamina; every 10 lost gives him a
  // [Cooperation] stack (Set and Serve +0.5/1/1.5 % each, up to 20)
  let lostAcc = 0;
  const drainAll = pct => { let lost = 0; for (const q of sim.court()) { const b = q.stamina; sim.drain(q, b * pct / 100); lost += b - q.stamina; } return lost; };
  k.on('turnStart', () => {
    if (!p.onCourt) return;
    lostAcc += drainAll(P('S1', 1));
    const n = Math.floor(lostAcc / P('S1', 2)); lostAcc -= n * P('S1', 2); coop(n * P('S1', 3));
    // R2: below 80 Stamina Set +1500 (1 round) and 4 stacks, below 60 two more; total court Stamina below 540: ATK/DEF Tech +20 %
    if (k.has('R2')) {
      if (p.stamina < P('R2', 0)) { k.self('suwR2s', 'Set', P('R2', 1), {mode: 'flat', dur: {turn: P('R2', 2)}, stackless: true}); coop(P('R2', 3)); }
      if (p.stamina < P('R2', 4)) coop(P('R2', 5));
      if (sim.court().reduce((s, q) => s + q.stamina, 0) < P('R2', 6)) for (const q of sim.court()) k.buff(q, 'suwR2t', ['AtkTech', 'DefTech'], P('R2', 7), {dur: {turn: P('R2', 8)}, stackless: true});
    }
    // R4: every point of Stamina below the maximum Basic +0.5 %, up to 30 %, for 1 round
    if (k.has('R4')) for (const q of sim.court()) k.buff(q, 'suwR4', 'Basic', Math.min(P('R4', 2), Math.floor((q.maxStamina - q.stamina) / P('R4', 0)) * P('R4', 1)), {dur: {turn: P('R4', 3)}, stackless: true, replace: true});
  });
  // S2 DISRUPTIVE SERVE: the receiver's Basic -20 % (1 round; the opponent is a marker); over 10 stacks our players Basic +10 %
  // for 1 round. R2: always critical, the debuff lasts 1 round.
  const ds = k.sk('S2');
  if (ds) {
    ds.before = () => {};
    ds.after = () => { sim.oppDebuff('back', 'suwDS', 2 * P('S2', 3)); if (coN() > P('S2', 4)) for (const q of sim.court()) k.buff(q, 'suwS2', 'Basic', P('S2', 5), {dur: {turn: P('S2', 6)}, stackless: true}); };
  }
  // S3 STRONG-WILLED: a ball-touching skill of our side takes 2 stacks and gives that player ATK/DEF Tech +1/2/4 %, up to 40 %;
  // at the end of the round every stack taken gives our players 1 Stamina and Basic +3 % (1 round)
  let used = 0;
  k.on('skillStart', a => {
    if (!p.onCourt || !own(sim, a) || !k.has('S3') || !TOUCH[a.type] || coN() < 1) return;
    const n = Math.min(P('S3', 1), coN()); for (const st of ['Set', 'Serve']) { const b = p.buffs.find(x => x.key === CO + ':' + st); if (b) b.stacks -= n; }
    p.buffs = p.buffs.filter(x => !(x.key.startsWith(CO + ':') && x.stacks <= 0)); used += n;
    k.buff(a.actor, 'suwS3', ['AtkTech', 'DefTech'], P('S3', 2), {max: P('S3', 3) / P('S3', 2)});   // buff 57043113 ModifyTarget [11, 14]
  });
  k.on('turnEnd', () => {
    if (used > 0 && p.onCourt) { const m = Math.floor(used / P('S3', 4)); for (const q of sim.court()) { sim.heal(q, m * P('S3', 5), 'Sugawara WS S3'); k.buff(q, 'suwS3e', 'Basic', m * P('S3', 6), {dur: {turn: P('S3', 7)}, stackless: true, replace: true}); } }
    used = 0;
    // R4: players below 40 Stamina +10 at the end of the round
    if (k.has('R4') && p.onCourt) for (const q of sim.court()) if (q.stamina < P('R4', 6)) sim.heal(q, P('R4', 7), 'Sugawara WS R4');
  });
  // S4 CAREFUL SET: our players lose 10 % of their current Stamina; the spiker gets ATK Tech +2 % per Stamina point he lost, for
  // 2 nc; below 80 Stamina the set and the spike are critical; a spiker below 40 Stamina gets +150 % of his stat on the spike
  const cs = k.sk('S4');
  if (cs) {
    cs.before = a => {
      const t = a.extra && a.extra.target, b = t ? t.stamina : 0;
      drainAll(P('S4', 2));
      if (t) { k.buff(t, 'suwS4', 'AtkTech', Math.floor((b - t.stamina) / P('S4', 3)) * P('S4', 4), {dur: {nc: P('S4', 5)}, stackless: true, replace: true}); if (t.stamina < P('S4', 7)) sim.nextSpikeBonus = (sim.nextSpikeBonus || 0) + P('S4', 8); }
      if (p.stamina < P('S4', 6)) { a.forceCrit = true; sim.suwSpikeCrit = true; }
    };
  }
  k.on('preAction', a => { if (isSpike(a) && own(sim, a) && sim.suwSpikeCrit) { sim.suwSpikeCrit = false; a.forceCrit = true; } });
  // R2 (game data, buff 57045241 Type 19 on Serve): every serve of his is critical, not only [DISRUPTIVE SERVE]
  if (k.has('R2')) k.on('preAction', a => { if (a.actor === p && a.type === 'serve') a.forceCrit = true; });
  // R4: when he first enters the game, his Stamina -24 and Serve/Set +2000 for the match
  if (k.has('R4')) {
    const enter = () => { sim.drain(p, P('R4', 4)); k.self('suwR4e', ['Serve', 'Set'], P('R4', 5), {mode: 'flat', stackless: true});   /* buff 57045421 ModifyTarget [2, 5] */ };
    k.on('matchStart', () => { if (p.onCourt) enter(); });
    k.on('subIn', e => { if (e.p === p && e.first) enter(); });
  }
};

// ---------------------------------------------------------------- bonds
B[1264] = (sim, P) => { // Winter Break: Sakusa's touch gives Komori ATK Tech, Komori's touch gives Sakusa DEF Tech (1 round)
  const sa = sim.byId[5604], ko = sim.byId[5605]; if (!sa || !ko) return;
  sim.on('action', a => {
    if (a.actor === sa) sim.addBuff(ko, 'bWBa', 'AtkTech', Math.min(P(1), P(0) / 100 * sa.sec('AtkTech')), {dur: {turn: P(2)}, stackless: true, replace: true});
    if (a.actor === ko) sim.addBuff(sa, 'bWBd', 'DefTech', Math.min(P(4), P(3) / 100 * ko.sec('DefTech')), {dur: {turn: P(5)}, stackless: true, replace: true});
  });
};
B[1265] = (sim, P) => { // Winter Sports: [CAREFUL SET] -8 cooldown, 2 [Bold and Carefree] off each round end, Strength/Spirit when we counter
  const ar = sim.byId[5703], su = sim.byId[5704];
  const cs = su && su.skills.find(s => s.slot === 'S4'); if (cs) cs.cdMods.push({v: -P(0), src: 'bWS'});
  if (ar) sim.on('turnEnd', () => sim.removeDebuff(ar, 'arBC', P(1)));
  if (sim.counter) for (const q of sim.players) sim.addBuff(q, 'bWSc', ['Strength', 'Spirit'], P(2) + (/\(Winter Sports\)/.test(q.name) ? P(3) : 0));
};

// ---------------------------------------------------------------- memories
const me = (k, a) => a.actor === k.p;
M[215604] = (k, P) => { // Sakusa WB: Receive +% at the start of a round with a debuff; a debuff he gets: Power +%, up to 15 stacks
  // 4.63.250: skill 215604111 (RoundStart + IHaveDebuff) gives buff 215604111 with Time 2 = for the match (the same time type as
  // his S1 56041113 and [Germaphobe]), OverlayType 2 / limit 1: once given it stays (up to 4.63.249 only for 1 round)
  k.on('turnStart', () => { if (k.sim.hasDebuff(k.p)) k.self('mSa1', 'Receive', P(0), {stackless: true}); });
  k.on('debuffGained', e => { if (e.p === k.p) k.self('mSa2', 'Power', P(1), {max: P(2)}); });
};
M[245605] = (k, P) => { // Komori WB: Set +%; a touch without a debuff: 1 [Germaphobe] and touch power +60..120 % for 2 nc
  k.self('m1', 'Set', P(0));
  k.on('preAction', a => { if (me(k, a) && TOUCH[a.type] && !k.sim.hasDebuff(k.p)) { germ(k.sim, k.p, P(1), P(2), P(3)); k.sim.addPB(k.p, 'mKo2', P(4), {ref: null, dur: {nc: P(5)}, stackless: true}); } });
};
M[215703] = (k, P) => { // Aran WS: Power +%; a Power skill below 40 Stamina: spike power +60..120 % for 2 nc
  k.self('m1', 'Power', P(0));
  // 4.63.250: skill 215703121 triggers on BattleEnergy < 40 and SelfFormulaType 5 (any spike of his, also without a skill), CDType 6 /
  // CDValue 2 (2 net crossings); up to 4.63.249 only on a Power skill and without a cooldown
  let ready = -1e9;
  k.on('preAction', a => { if (me(k, a) && isSpike(a) && k.p.stamina < P(1) && k.sim.ncTotal >= ready) { ready = k.sim.ncTotal + 2; k.sim.addPB(k.p, 'mAr2', P(2), {filter: isSpike, ref: 'Power', dur: {nc: P(3)}, stackless: true}); } });
};
M[235704] = (k, P) => { // Sugawara WS: Set +%; his set skill: Strength for everyone by his missing Stamina; his serve skill: morale +20
  k.self('m1', 'Set', P(0));
  k.on('skillStart', a => {
    if (!me(k, a)) return;
    if (a.type === 'set') { const v = Math.min(P(3), Math.floor((k.p.maxStamina - k.p.stamina) / P(1)) * P(2)); for (const q of k.sim.court()) k.buff(q, 'mSu2', 'Strength', v, {dur: {nc: P(4)}, stackless: true, replace: true}); }
  });
  // 4.63.250: skill 235704131 triggers on SelfFormulaType 1 (every serve of his, no TouchBallSkillUnique as for the set part),
  // CDType 6 / CDValue 2; up to 4.63.249 only on a serve skill
  let ready = -1e9;
  k.on('preAction', a => { if (me(k, a) && a.type === 'serve' && k.sim.ncTotal >= ready) { ready = k.sim.ncTotal + 2; k.sim.addMorale(P(5)); } });
};

})(typeof window !== 'undefined' ? window : globalThis);
