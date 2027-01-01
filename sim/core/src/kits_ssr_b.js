/* HFH Simulator – kits for SSR characters (part B: Shiratorizawa, Fukurodani, Johzenji, Inarizaki). */
(function (root) {
'use strict';
const HFH = root.HFH, K = HFH.KITS;
const isSpike = HFH.isSpike, isPower = HFH.isPower, isQuick = HFH.isQuick;
const recTagged = sim => sim.court().filter(q => q.specialty.includes('receive')).length;   // Receive-tagged players on court
const oppHas = (sim, key) => sim.opp.debuffs.some(d => d.key === key);
const useStacks = (sim, q, key, n) => { const b = q.buffs.find(x => x.key === key); if (!b) return; b.stacks = (b.stacks || 1) - n; if (b.stacks <= 0) sim.removeBuff(q, key); };

// ---------------------------------------------------------------- Eita Semi (SSR)
K[1603] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S1: opponent back row Receive down while it lasts (opponent stats do not change our score)
  k.on('action', a => { if (a.actor === p && a.type === 'serve') sim.oppDebuff('back', 'semiS1', P('S1', 2)); });
  // S3: Awareness and Strength for each of his serves
  k.on('preAction', a => { if (a.actor === p && a.type === 'serve') { k.self('semiS3a', 'Awareness', P('S3', 1), {dur: {touch: 1}, replace: true}); k.self('semiS3s', 'Strength', P('S3', 2), {dur: {touch: 1}, replace: true}); } });
  // S4 bonus / R2 need a serve that scores itself (Service Ace): no aces in Club Contest, so inert unless a score event carries his serve; S4 buff has no duration: kept, not stacked
  const is = k.sk('S4');
  k.on('score', e => {
    const a = e.action; if (!a || a.actor !== p || a.type !== 'serve') return;
    if (is && a.skill === is) for (const q of sim.players) { k.buff(q, 'semiS4a', 'Awareness', P('S4', 2), {stackless: true}); k.buff(q, 'semiS4r', 'Reflex', P('S4', 3), {stackless: true}); }
    if (k.has('R2') && is) sim.resetCd(is);
  });
  // R4: Serve +{0}% of his Awareness (percentage points)
  if (k.has('R4')) k.aura({stat: 'Serve', val: () => P('R4', 0) / 100 * Math.max(0, p.sec('Awareness')), who: q => q === p});
};

// ---------------------------------------------------------------- Reon Ohira (SSR)
K[1604] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.on('preAction', a => { if (a.actor === p && a.type === 'receive' && a.opp && a.opp.crit) a.bonus.push({ref: 'Receive', pct: P('S1', 1)}); });
  k.self('ohiraS3a', 'Awareness', P('S3', 1)); k.self('ohiraS3r', 'Reflex', P('S3', 2));
  let setBoost = false;
  k.on('action', a => {
    if (a.actor !== p || !a.crit || !(a.type === 'receive' || isSpike(a))) return;
    if (k.has('R2')) setBoost = true;
    if (k.has('R4')) for (const q of sim.players) for (const s of q.skills) if (s.isUlt()) sim.reduceCd(s, P('R4', 0));
  });
  // R2: the next Set of our side (whoever sets) gets Awareness and Strength
  if (k.has('R2')) k.on('preAction', a => { if (a.type === 'set' && setBoost && a.actor.role === 'S') { setBoost = false; k.buff(a.actor, 'ohiraR2a', 'Awareness', P('R2', 0), {dur: {touch: 1}, replace: true}); k.buff(a.actor, 'ohiraR2s', 'Strength', P('R2', 1), {dur: {touch: 1}, replace: true}); } });
};

// ---------------------------------------------------------------- Satori Tendo (SSR)
K[1605] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('tendoS1', 'Reflex', P('S1', 1));
  const wi = k.sk('S4');
  k.on('action', a => { if (a.actor === p && a.type === 'block' && a.crit && wi) sim.reduceCd(wi, P('S3', 1)); });
  if (wi) wi.before = a => { if (a.opp && a.opp.crit) k.self('tendoS4', 'Reflex', P('S4', 2), {dur: {touch: 1}, replace: true}); };
  // R2: the [Enrage] on all opponents lasts 7 net crossings (16.11.2026, the user tested it in the game; before: the whole match)
  if (k.has('R2')) k.on('matchStart', () => { if (p.onCourt) sim.oppDebuff('all', 'tendoEnrage', 7); });
  // 4.63.247: R4 gives nothing - the node 160504 has no skill; its parts 16055411/21 sit at Shirabu (SSR)'s node 161004 (JP and Global):
  // so in the game data, probably a data error of the game
};

// ---------------------------------------------------------------- Tsutomu Goshiki (SSR)
K[1608] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S1: his points = his scoring spikes and block kills he took part in
  let blockPt = false;
  k.on('turnStart', () => { blockPt = false; });
  k.on('blockEnd', e => { blockPt = e.res === 'kill' && e.blockers.includes(p); });
  k.on('score', e => { if (e.scorer === p || blockPt) sim.addMorale(P('S1', 1)); });
  const SH = 'goshSharp';
  k.on('turnEnd', () => { k.self(SH, 'Power', P('S3', 2), {max: P('S3', 3), add: P('S3', 1)}); });   // 4.63.247: on the bench too (16083121/31)
  const mm = k.sk('S4');
  if (mm) mm.before = () => k.self('goshS4', 'Awareness', P('S4', 2), {dur: {touch: 1}, replace: true});
  if (k.has('R2')) k.aura({stat: 'Awareness', val: () => sim.stacks(p, SH) * P('R2', 0), who: q => q === p});
  if (k.has('R4') && mm) { k.on('awaken', () => sim.resetCd(mm)); mm.after = () => { if (sim.isAwakened()) mm.cdLeft = 0; }; }
};

// ---------------------------------------------------------------- Kenjiro Shirabu (SSR)
K[1610] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('shirS1', 'Set', P('S1', 1));
  k.on('preAction', a => { const s = sim.pendingSet; if (isPower(a) && s && s.actor === p && a.actor.specialty.includes('power')) a.bonus.push({ref: 'Power', pct: P('S1', 2)}); });
  // S2: unblockable is only marked (the engine has no opponent block on our attacks)
  const cd = k.sk('S2'); if (cd) cd.before = a => { a.extra.ignoreBlock = true; };
  k.self('shirS3', 'Awareness', P('S3', 1));
  const aa = k.sk('S4'); let first = true;
  if (aa) {
    aa.before = a => { k.self('shirS4', 'Awareness', P('S4', 2), {dur: {touch: 1}, replace: true}); if (k.has('R4') && first) a.forceCrit = true; };
    aa.after = () => { if (k.has('R4') && first) aa.cdLeft = 0; first = false; };
  }
  // 4.63.247: his R4 node 161004 also adds Tendo (UR)'s R4 parts 16055411/21 (Block +10 %, Reflex +10 % blocking a spiker with a debuff):
  // so in the game data, probably a data error of the game
  if (k.has('R4')) { k.self('tendoR4', 'Block', 10); k.on('preAction', a => { if (a.actor === p && a.type === 'block' && sim.oppHasDebuff('front')) k.self('tendoR4r', 'Reflex', 10, {dur: {touch: 1}, replace: true}); }); }
  if (k.has('R2')) k.on('skill', a => { if (p.onCourt && isPower(a)) for (const q of sim.players) { k.buff(q, 'shirR2a', 'Awareness', P('R2', 0), {max: P('R2', 2)}); k.buff(q, 'shirR2r', 'Reflex', P('R2', 1), {max: P('R2', 2)}); } });
};

// ---------------------------------------------------------------- Hayato Yamagata (SSR)
K[1614] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('yamaS1', 'Reflex', P('S1', 1));
  // S3: opponent blocks are not modelled: a spike of ours that does not score counts as their PERFECT block, his next Save in that rally gets the bonus
  let blocked = false;
  k.on('turnStart', () => { blocked = false; });
  k.on('spikeResult', e => { if (!e.scored) blocked = true; });
  k.on('preAction', a => { if (a.actor === p && a.type === 'save' && blocked) { blocked = false; a.bonus.push({ref: 'Save', pct: P('S3', 1)}); } });
  if (k.has('R2')) k.on('matchStart', () => { if (p.onCourt) for (const q of sim.backRow()) k.buff(q, 'yamaR2', 'Receive', P('R2', 0), {dur: {turn: P('R2', 1)}, stackless: true}); });
  const sr = k.sk('S4');
  if (k.has('R4')) k.on('action', a => { if (a.crit && sr) sim.reduceCd(sr, P('R4', 0)); });
};

// ---------------------------------------------------------------- Tatsuki Washio (SSR)
K[1702] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('washS1', 'Block', P('S1', 1));
  let nextRecv = false, nextOwn = false, nextBlocker = false;
  k.on('action', a => { if (a.actor === p && a.type === 'block') nextRecv = true; });
  k.on('blockEnd', e => { if (e.blockers.includes(p) && e.quality !== 'BAD') { nextOwn = true; if (k.has('R4')) nextBlocker = true; } });
  k.on('preAction', a => {
    if (a.type === 'receive' && nextRecv) { nextRecv = false; a.bonus.push({ref: 'Receive', pct: P('S1', 2)}); }
    if (a.type !== 'block') return;
    if (a.actor === p && nextOwn) { nextOwn = false; k.self('washS1n', 'Block', P('S1', 3), {dur: {touch: 1}, replace: true}); }
    if (nextBlocker) { nextBlocker = false; k.buff(a.actor, 'washR4', 'Block', P('R4', 0), {dur: {touch: 1}, replace: true}); }
  });
  // S3: the opponent's critical actions we see are critical spikes and PERFECT receives
  const silent = () => { if (p.onCourt) k.self('washS3', 'BlockQuick', P('S3', 1), {max: P('S3', 2)}); };
  k.on('oppSpike', e => { if (e.crit) silent(); });
  k.on('oppReceive', e => { if (e.perfect) silent(); });
  if (k.has('R2')) k.on('score', () => { if (!p.onCourt) return; if (sim.isAwakened()) k.self('washR2', 'Block', P('R2', 1), {max: P('R2', 2)}); sim.addMorale(P('R2', 0)); });
};

// ---------------------------------------------------------------- Keiji Akaashi (SSR)
K[1705] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S1: a teammate's PERFECT Receive or PERFECT (kill) Block; his Awareness has no duration or stacking given: kept, not stacked
  // (17051118 SelfCatchResult: after a free ball the receiver keeps his debuffs, the rest comes: 17051151)
  const clarity = (q, free) => { if (!p.onCourt || q === p) return; if (!free) sim.removeDebuff(q, null); k.self('akaS1', 'Awareness', P('S1', 1), {stackless: true}); sim.addMorale(P('S1', 2)); };
  k.on('receiveEnd', e => { if (e.quality === 'PERFECT') clarity(e.a.actor, e.free); });
  k.on('blockEnd', e => { if (e.quality === 'PERFECT') for (const q of e.blockers) clarity(q); });
  // S2: unblockable is only marked; if the dump scores, the next serve gains power
  const tc = k.sk('S2'); let nextServe = false, nextCrit = false, mg0 = 0;
  if (tc) tc.before = a => { a.extra.ignoreBlock = true; };
  k.on('spikeResult', e => { if (tc && e.a.skill === tc && e.scored) nextServe = true; });
  k.on('preAction', a => {
    if (a.type === 'serve' && nextServe) { nextServe = false; a.bonus.push({ref: 'Serve', pct: P('S2', 2)}); }
    if (isSpike(a) && nextCrit) { nextCrit = false; a.forceCrit = true; }
  });
  // S3: Awareness per {2} Morale gained during the current awakening (lost when it ends)
  k.self('akaS3', 'Set', 10);   // 4.63.247: 10 % at every level (17053111-13), the text says {1}
  k.on('awaken', () => { mg0 = sim.moraleGained || 0; });
  k.aura({stat: 'Awareness', val: () => sim.isAwakened() ? Math.floor(Math.max(0, (sim.moraleGained || 0) - mg0) / P('S3', 2)) * P('S3', 3) : 0, who: q => q === p});
  k.on('action', a => { if (a.actor === p && a.type === 'set' && a.crit) nextCrit = true; });
  const cs = k.sk('S4');
  if (k.has('R2')) { k.on('nc', () => { if (p.onCourt) sim.addMorale(P('R2', 0)); }); k.on('awaken', () => { if (cs) sim.resetCd(cs); }); }
  // R4: sets are never BAD in the engine; the buff is given before that spike
  if (k.has('R4')) k.on('action', a => {
    const t = a.extra.target; if (a.actor !== p || a.type !== 'set' || !t) return;
    sim.removeDebuff(t, null);
    k.buff(t, 'akaR4', 'PowerQuick', P('R4', 0), {max: P('R4', 1), dur: {turn: P('R4', 2)}, own: k.sim.cc.stackTimers !== false});
  });
};

// ---------------------------------------------------------------- Akinori Konoha (SSR)
K[1707] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('konoS1', 'Receive', P('S1', 1));
  for (const st of ['Receive', 'Save']) k.aura({stat: st, val: P('S1', 2), who: q => q === p, when: () => sim.isAwakened()});
  k.aura({stat: 'Block', val: P('S3', 1), who: q => q.front, when: () => p.front});
  k.aura({stat: 'PowerQuick', val: P('S3', 2), who: q => q.front, when: () => p.front});
  for (const st of ['Receive', 'Save']) k.aura({stat: st, val: P('S3', 3), who: q => q.back, when: () => p.back});
  const ja = k.sk('S4'); let nextSet = false;
  k.on('receiveEnd', e => {
    if (e.a.actor !== p || e.quality === 'BAD') return;
    if (ja && e.a.skill === ja) sim.addMorale(P('S4', 2));
    if (k.has('R2')) nextSet = true;
  });
  // 4.63.247: the whole court for 1 net crossing (17075211 / 17075221 target 100)
  if (k.has('R2')) k.on('receiveEnd', e => { if (e.a.actor === p && e.quality !== 'BAD') { nextSet = false; for (const q of sim.court()) { k.buff(q, 'konoR2s', 'Set', P('R2', 0), {dur: {nc: 1}, replace: true}); k.buff(q, 'konoR2a', 'Awareness', P('R2', 1), {dur: {nc: 1}, replace: true}); } } });
  // R4: a receive during the awakening gives its touch back; a BAD one takes it again
  if (k.has('R4')) {
    k.on('preAction', a => { if (a.type === 'receive' && p.onCourt && sim.awakening > 0 && !sim.permanentAwakening) { sim.awakening++; a.extra.konoR4 = true; } });
    k.on('receiveEnd', e => { if (e.a.extra.konoR4 && e.quality === 'BAD' && sim.awakening > 0) { if (sim.awakening > 1) sim.awakening--; else sim.exitAwakening(); } });
  }
};

// ---------------------------------------------------------------- Haruki Komi (SSR)
K[1711] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('komiS1', 'Receive', P('S1', 1));
  // S1: opponent Team Morale is not modelled, it is only recorded
  k.on('receiveEnd', e => { if (e.a.actor === p && e.quality !== 'BAD') sim.opp.morale = Math.max(0, (sim.opp.morale || 0) - P('S1', 2)); });
  // S2: saves are never BAD in the engine
  const te = k.sk('S2'); if (te) te.after = () => { for (const q of sim.players) k.buff(q, 'komiS2', 'Basic', P('S2', 2), {dur: {turn: P('S2', 3)}, stackless: true}); };
  k.on('preAction', a => { if (a.actor === p && a.type === 'receive' && a.opp && a.opp.sub === 'power') a.bonus.push({ref: 'Receive', pct: P('S3', 1)}); });
  const sr = k.sk('S4');
  if (k.has('R2') && sr) { sr.baseCd = P('R2', 0); sr.after = () => { for (const q of sim.players) k.buff(q, 'komiR2', 'Power', P('R2', 1), {max: P('R2', 2)}); }; }
  if (k.has('R4')) {
    let next = false;
    k.on('concede', () => { if (p.onCourt) next = true; });
    k.on('preAction', a => { if (next && a.type === 'receive' && a.actor.back) { next = false; a.bonus.push({ref: 'Receive', pct: P('R4', 0)}); } });
  }
};

// ---------------------------------------------------------------- Yuji Terushima (SSR)
K[2201] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // 4.63.247: no table part for the permanent Power ATK of the text (2201101-03), so none here
  // S1 "Play Hard" (R4 restates the per-stack value {3} and cap {4})
  const PH = 'teruPH', ph = () => sim.stacks(p, PH), r4 = k.has('R4');
  const su = k.sk('S4');
  const addPH = () => {
    const before = ph();
    k.self(PH, 'PowerQuick', r4 ? P('R4', 3) : P('S1', 3), {max: r4 ? P('R4', 4) : P('S1', 4), add: P('S1', 2)});
    if (r4 && su && before < P('R4', 0) && ph() >= P('R4', 0)) sim.resetCd(su);
  };
  k.on('receiveEnd', e => { if (p.onCourt && e.a.actor !== p && e.quality !== 'BAD') addPH(); });
  k.on('action', a => { if (p.onCourt && a.actor !== p && (a.type === 'save' || a.type === 'set')) addPH(); });
  // S3: a failed (BAD) receive is rescued (the engine turns it into PERFECT), then {3} net crossings of cooldown
  k.aura({stat: 'Receive', val: () => Math.floor(recTagged(sim) / P('S3', 1)) * P('S3', 2), who: q => q === p});
  let guardAt = -1e9;
  k.on('receiveBad', e => { if (e.a.actor === p && !e.rescue && sim.ncTotal - guardAt >= P('S3', 3)) { guardAt = sim.ncTotal; e.rescue = true; } });
  k.on('spikeResult', e => { if (su && e.a.skill === su && e.scored) for (const q of sim.players) sim.addPB(q, 'teruS4', P('S4', 2), {filter: x => x.type === 'receive', ref: 'Receive', dur: {nc: P('S4', 3)}, stackless: true}); });   // 4.63.247: receive power (Type 6)
  if (k.has('R2')) for (const st of ['Receive', 'Save']) k.aura({stat: st, val: () => Math.floor(recTagged(sim) / P('R2', 0)) * P('R2', 1), who: q => q.back, when: () => p.onCourt});
  // R4: a spike with {1} stacks uses them up front (they do not count for it) and gains {2}% of Power
  if (r4) k.on('preAction', a => { if (a.actor === p && isSpike(a) && ph() >= P('R4', 1)) { useStacks(sim, p, PH, P('R4', 1)); a.bonus.push({ref: 'Power', pct: P('R4', 2)}); } });
};

// ---------------------------------------------------------------- Shinsuke Kita (SSR)
K[2701] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('kitaS1', 'Basic', P('S1', 1));
  k.on('preAction', a => { if (a.actor === p) a.noCrit = true; });
  k.aura({stat: 'DefTech', val: () => P('S1', 2) / 100 * Math.max(0, p.sec('Reflex')), who: q => q === p});
  k.self('kitaS3', 'Receive', P('S3', 1));
  const RA = 'kitaRA';
  // R2: every non-critical receive of your players counts, also while Kita sits on the bench, and the +10 % ATK Technique
  // then still goes to the front row (the user is sure it works from the bench, 06.11.2026; neither S3 nor R2 names the
  // court; up to 4.63.9 the other players' receives only counted while he was on the court)
  // rule freeForm8 (4.63.334): received free balls count too (310 of 310)
  const kitaRec = a => {
    if (a.type !== 'receive' || a.crit || !(a.actor === p || k.has('R2'))) return;
    // rule kiFreeCrit: a free ball can be received critically too and then gives no stack (0 of 35, without crit 82 of 82); Kita himself never crits (0 of 4)
    if (sim.cc.kiFreeCrit && a.free && a.actor !== p && (a.freeCrit == null ? (a.freeCrit = sim.freeCrit(a.actor)) : a.freeCrit)) return;
    k.self(RA, 'Receive', P('S3', 3), {max: P('S3', 4), add: P('S3', 2)});
    if (sim.stacks(p, RA) < P('S3', 5)) return;
    useStacks(sim, p, RA, P('S3', 6));
    for (const q of sim.frontRow()) k.buff(q, 'kitaS3t', 'AtkTech', P('S3', 7), {dur: {nc: P('S3', 8)}, stackless: true});
  };
  k.on('action', kitaRec); k.on('freeRecv', kitaRec);
  if (k.has('R4')) {
    // "without conceding a point" = his receive is not BAD
    k.on('receiveEnd', e => { if (e.a.actor === p && e.quality !== 'BAD') sim.addMorale(P('R4', 0)); });
    k.on(sim.cc.paHealFirst ? 'midDrain' : 'ult', a => { if ((a.isUlt || !sim.cc.paHealFirst) && p.onCourt && a.actor && !(sim.cc.kiR4Bond && a.skill && a.skill.slot === 'BOND')) sim.heal(a.actor, P('R4', 1), 'Kita R4'); });   // 4.63.247: Kita too (27015413)
  }
};

// ---------------------------------------------------------------- Aran Ojiro (SSR)
K[2704] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  const SW = 'aranSW';
  const gain = n => { if (n > 0) k.self(SW, 'AtkTech', P('S1', 3), {max: 999, add: n}); };
  // S1: count the stamina he loses (touches, skill costs, S3)
  // rule arS1Cost: the cost of his own touch is paid in the frame of the announcement, so its stacks count for the power of that very touch.
  // pre = what was counted ahead and comes off the real costs later
  let used = 0, pre = 0; const drain0 = sim.drain.bind(sim);
  sim.drain = (q, n) => { const b = q.stamina; drain0(q, n); if (q !== p) return; let l = b - q.stamina; const v = Math.min(pre, l); pre -= v; l -= v; used += l; const st = Math.floor(used / P('S1', 1)); if (st > 0) { used -= st * P('S1', 1); gain(st * P('S1', 2)); } };
  k.on('turnEnd', () => { const n = sim.stacks(p, SW); if (!n) return; sim.removeBuff(p, SW); sim.heal(p, Math.floor(n / P('S1', 4)) * P('S1', 5), 'Aran S1'); });
  // S2: opponent receivers' Receive down (no score effect)
  const ps = k.sk('S2'); if (ps) ps.after = () => sim.oppDebuff('back', 'aranS2', P('S2', 3));
  k.self('aranS3p', 'Power', P('S3', 1)); k.self('aranS3s', 'Serve', P('S3', 2));
  // S3: "consumes {3}% Stamina" read as that share of his current stamina, paid when the spike starts
  k.on('preAction', a => { if (a.actor === p && isPower(a)) { sim.drain(p, p.stamina * P('S3', 3) / 100); a.bonus.push({ref: 'Power', pct: P('S3', 4)}); } });
  k.on('preAction', a => {
    if (!sim.cc.arS1Cost || a.actor !== p) return;
    pre = Math.min(Math.max(0, p.stamina), sim.touchTotal(a.type, a.skill)); used += pre;
    const st = Math.floor(used / P('S1', 1)); if (st > 0) { used -= st * P('S1', 1); gain(st * P('S1', 2)); }
  });
  if (k.has('R2')) k.on('turnStart', () => { if (p.onCourt) gain(P('R2', 0)); });
  if (k.has('R4')) {
    let n = 0;
    k.on('turnStart', () => { n = 0; });
    k.on('heal', e => { if (p.onCourt && e.n > 0 && e.src !== 'Aran R4' && n < P('R4', 0)) { n++; sim.heal(p, P('R4', 1), 'Aran R4'); } });
  }
};

// ---------------------------------------------------------------- Hitoshi Ginjima (SSR)
K[2705] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('ginS1p', 'Power', P('S1', 1)); k.self('ginS1r', 'Receive', P('S1', 2));
  k.on('preAction', a => { if (a.actor === p && a.type === 'receive' && a.opp && a.opp.sub === 'power') a.bonus.push({ref: 'Receive', pct: P('S1', 3)}); });
  k.aura({stat: 'AtkTech', val: () => Math.floor(recTagged(sim) / P('S3', 1)) * P('S3', 2), who: q => q === p});
  k.on('receiveEnd', e => {
    if (!p.onCourt || e.quality === 'BAD') return;
    k.self('ginS3', 'Power', P('S3', 3), {dur: {nc: P('S3', 4)}, stackless: true});   // 4.63.247: his own receive too (27053211)
    if (k.has('R4')) k.self('ginR4', 'Awareness', P('R4', 0) / 100 * p.sec('Awareness'), {dur: {turn: P('R4', 1)}, stackless: true, replace: true});   // relative (27055411)
  });
  // 4.63.247: every spike of his from the back row (27054211 GetSelfFormulaType E 5 & PlayerPosition(8))
  k.on('preAction', a => { if (a.actor === p && isSpike(a) && p.back) a.bonus.push({ref: 'Power', pct: P('S4', 2)}); });
  if (k.has('R2')) {
    k.self('ginR2', 'Receive', P('R2', 0));
    let first = true;
    k.on('preAction', a => { if (a.actor === p && a.type === 'receive' && first) { first = false; a.extra.noLoss = true; } });
  }
};

// ---------------------------------------------------------------- Rintaro Suna (SSR)
K[2710] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // [MISREAD] lowers the opponent front row's Block (no score effect); stacks are not counted, only its presence matters
  const misread = () => sim.opp.debuffs.some(d => d.key.startsWith('sunaMisread'));
  k.self('sunaS1', 'Block', P('S1', 1));
  // S1: the opponent spiker is a front-row player, so [MISREAD] on their front row counts
  // 4.63.247: Block stat +15 % (27101221, the same at every level), not +{2} % power
  k.on('preAction', a => { if (p.onCourt && a.type === 'block' && misread() && a.actor === p) k.self('sunaS1m', 'Block', 15, {dur: {touch: 1}, replace: true}); });
  k.self('sunaS3', 'Quick', P('S3', 1));
  k.on('action', a => { if (a.actor === p && isQuick(a)) sim.oppDebuff('front', 'sunaMisread', P('S3', 4)); });
  if (k.has('R2')) k.on('skill', a => { if (a.actor === p && a.isUlt) sim.oppDebuff('front', 'sunaMisreadR2', P('R2', 2)); });
  if (k.has('R4')) k.on('score', e => { if (e.scorer === p && e.action && isSpike(e.action)) k.self('sunaR4', 'AtkTech', P('R4', 0), {max: P('R4', 1)}); });
};

// ---------------------------------------------------------------- Michinari Akagi (SSR)
K[2715] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('akagS1', ['Receive', 'Save'], P('S1', 1));
  k.on('action', a => { if (a.actor === p && (a.type === 'receive' || a.type === 'save')) sim.addMorale(P('S1', 2)); });
  const rl = k.sk('S2'); if (rl) rl.after = () => { for (const q of sim.players) k.buff(q, 'akagS2', 'DefTech', P('S2', 2), {dur: {nc: P('S2', 3)}, stackless: true}); };
  k.self('akagS3', sim.cc.glAkaS3 && !sim.debJp ? 'Save' : 'Receive', P('S3', 1));   // 4.63.323: Global raises Save
  // S3: [Pressure] lowers the opponent's Power (no score effect); an opponent spike while a [Pressure] from an earlier Power Spike lasts counts as a pressured spiker
  k.on('oppSpike', e => {
    if (!p.onCourt) return;
    if (oppHas(sim, 'akagPressure')) for (const q of sim.players) k.buff(q, 'akagS3d', 'DefTech', P('S3', 5), {dur: {nc: P('S3', 6)}, stackless: true});
    if (e.sub === 'power') sim.oppDebuff('front', 'akagPressure', P('S3', 4));
  });
  if (k.has('R2')) {
    k.self('akagR2', 'Receive', P('R2', 0));
    k.on('action', a => { if (p.onCourt && a.actor.back && !a.crit) for (const s of a.actor.skills) if (s.type === 'receive') sim.reduceCd(s, P('R2', 1)); });
  }
  if (k.has('R4')) {
    k.self('akagR4', 'DefTech', P('R4', 0));
    let next = false;
    k.on('receiveEnd', e => { if (e.a.actor === p && e.quality !== 'BAD') next = true; });
    k.on('action', a => { if (a.actor === p && a.type === 'save') next = true; });
    k.on('preAction', a => { if (next && isSpike(a)) { next = false; k.buff(a.actor, 'akagR4t', 'AtkTech', P('R4', 1), {dur: {nc: P('R4', 2)}, stackless: true}); } });
  }
};

})(typeof window !== 'undefined' ? window : globalThis);
