/* HFH Simulator – kits for SR characters (part A: Karasuno, Aoba Johsai, Nekoma). */
(function (root) {
'use strict';
const HFH = root.HFH, K = HFH.KITS;
const isSpike = HFH.isSpike, isPower = HFH.isPower, isQuick = HFH.isQuick;
const quickOpp = a => !!(a.opp && a.opp.sub === 'quick');
const powerOpp = a => !!(a.opp && a.opp.sub === 'power');
const lowest = qs => qs.slice().sort((x, y) => x.stamina - y.stamina)[0];
const avgStamina = sim => { const c = sim.court(); return c.length ? c.reduce((s, q) => s + q.stamina, 0) / c.length : 0; };
// stamina a touch costs its actor: the drain every court player pays per touch, the actor's own cost and the skill's own cost
const touchCost = (sim, a) => sim.touchTotal(a.type, a.skill) + ((a.skill && a.skill.stamina) || 0);
// a stamina cost reduction gives back the saved part after the touch (not a recovery: no heal event)
const refund = (sim, q, n) => { const g = Math.min(n, q.maxStamina - q.stamina, (q.drained || 0) - (q.drained0 || 0)); if (g > 0) { q.stamina += g; q.drained -= g; if (q.onCourt) sim.drainTotal = Math.max(0, (sim.drainTotal || 0) - g); } };
// opponent stats are not simulated: an opponent debuff is only recorded (with its value) for effects that check it
const oppDeb = (sim, row, key, nc, val) => { sim.oppDebuff(row, key, nc); const d = sim.opp.debuffs.find(x => x.key === key); if (d) d.val = val; };
// removes n whole debuffs (every stack of one debuff) from q; multi-stat debuffs are stored as key:Stat
const STATKEYS = new Set([...HFH.C.STATS, ...HFH.C.SEC, ...Object.keys(HFH.C.GROUP), 'PB']);
const debuffBase = key => { const i = key.lastIndexOf(':'); return i > 0 && STATKEYS.has(key.slice(i + 1)) ? key.slice(0, i) : key; };
const cleanse = (sim, q, n) => { for (let i = 0; i < n; i++) { const b = q.buffs.find(x => x.debuff); if (!b) return; sim.removeDebuff(q, debuffBase(b.key)); } };
// "when X scores": a point from X's spike, or a block kill X took part in (the engine names the block leader as the
// scorer of a block point since 4.50; the other blockers count too)
const pointsOf = (k, p) => { let pt = false; k.on('turnStart', () => { pt = false; }); k.on('blockEnd', e => { pt = e.res === 'kill' && e.blockers.includes(p); }); return e => e.scorer === p || (pt && !!e.blockers); };

// ---------------------------------------------------------------- Koshi Sugawara (SR)
K[1102] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S1: Overhand Serve, auto-built
  // S2: the Set is auto-built; while he is on court, Power-type players' Power Spike skills gain {2}% of their Power ATK
  k.on('preAction', a => { if (p.onCourt && isPower(a) && a.isSkill && a.actor.specialty.includes('power')) a.bonus.push({ref: 'Power', pct: P('S2', 2)}); });
  // S3: while he is on court, Power Spike skills cost {1}% less stamina
  k.on('action', a => { if (p.onCourt && isPower(a) && a.isSkill) refund(sim, a.actor, touchCost(sim, a) * P('S3', 1) / 100); });
  // S4: the Set's own power is not given (100% of Set like a plain set); "his" stat read as the spiker's (Power/Quick by spike type)
  const sw = k.sk('S4');
  k.replace('S4', {name: sw.name, type: 'set', cd: sw.baseCd, ult: true, pct: () => 100, after: () => { sim.k1102next = true; }});
  k.on('preAction', a => {
    if (!isSpike(a) || !sim.k1102next) return;
    sim.k1102next = false;
    a.bonus.push({ref: a.stat, pct: P('S4', 1)});
    if (isPower(a)) a.bonus.push({ref: 'Power', pct: P('S4', 2)});
  });
  // R2: his sets gain another {0}% of Set
  if (k.has('R2')) k.on('preAction', a => { if (a.actor === p && a.type === 'set') a.bonus.push({ref: 'Set', pct: P('R2', 0)}); });
  // R4: {0} time(s) per match, while he is on court a court player below {1} stamina recovers {2}
  if (k.has('R4')) {
    let used = 0;
    const check = () => { if (!p.onCourt || used >= P('R4', 0)) return; const q = lowest(sim.court()); if (q && q.stamina < P('R4', 1)) { used++; sim.heal(q, P('R4', 2), 'Sugawara R4'); } };
    k.on('action', check); k.on('oppTouch', check);
  }
};

// ---------------------------------------------------------------- Chikara Ennoshita (SR)
K[1106] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S1: Power Spike, auto-built
  // S2: at each turn start while he is on court, {1}% chance that every court player loses {2} debuff(s) (rolled only when there is one)
  // 4.63.246 (game data 11062111): at the END of each round, {1}% chance, ALL debuffs of ONE random court player who has one
  // (RemoveRandomTypeBuff [1, 99, 14]); before: at the start of the round, one debuff of every court player
  k.on('turnEnd', () => { if (!p.onCourt) return; const w = sim.court().filter(q => sim.hasDebuff(q)); if (w.length && sim.chance(P('S2', 1) / 100)) cleanse(sim, w[Math.floor(sim.rng() * w.length)], 99); });
  // S3: a point lost while he is on court gives the next spike {1}% of its Power/Quick ATK, +{2}% of Power ATK if it is a Power Spike skill (not stacking)
  const rising = () => { sim.k1106next = true; if (k.has('R2')) sim.k1106ps = true; };
  k.on('concede', () => { if (p.onCourt) rising(); });
  k.on('preAction', a => {
    if (isSpike(a) && sim.k1106next) { sim.k1106next = false; a.bonus.push({ref: a.stat, pct: P('S3', 1)}); if (isPower(a) && a.isSkill) a.bonus.push({ref: 'Power', pct: P('S3', 2)}); }
    if (isPower(a) && a.isSkill && sim.k1106ps) { sim.k1106ps = false; a.extra.k1106 = true; }
  });
  // R2: Rising Leader also makes the next Power Spike skill cost {0}% less stamina and cuts its cooldown by {1} net crossings
  if (k.has('R2')) {
    k.on('action', a => { if (a.extra.k1106) refund(sim, a.actor, touchCost(sim, a) * P('R2', 0) / 100); });
    k.on('skill', a => { if (a.extra.k1106) sim.reduceCd(a.skill, P('R2', 1)); });
  }
  // S4: Receive, auto-built; R4: casting it triggers Rising Leader {0} time(s)
  const fs = k.sk('S4');
  if (fs && k.has('R4')) fs.after = () => { for (let i = 0; i < P('R4', 0); i++) rising(); };
};

// ---------------------------------------------------------------- Tadashi Yamaguchi (SR)
K[1112] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  let serves = 0;
  k.on('preAction', a => {
    if (a.actor !== p || a.type !== 'serve') return;
    // S1: manual serve timing (play mode): PERFECT +{1}% of Serve, BAD -{2}%; the automatic driver serves NORMAL
    if (a.timing === 'PERFECT') a.bonus.push({ref: 'Serve', pct: P('S1', 1)});
    else if (a.timing === 'BAD') a.bonus.push({ref: 'Serve', pct: -P('S1', 2)});
    // S2: his {1}st serve of the match (R2: his first {1} serves) +{2}% of Serve and +{3}% Awareness
    if (k.has('R2') ? serves < P('R2', 1) : serves === P('S2', 1) - 1) { a.bonus.push({ref: 'Serve', pct: P('S2', 2)}); k.self('k1112s2', 'Awareness', P('S2', 3), {dur: {touch: 1}, stackless: true}); }
  });
  k.on('action', a => { if (a.actor === p && a.type === 'serve') serves++; });
  // S3
  k.self('k1112s3', 'Serve', P('S3', 1));
  // S4: Jump Float Serve, auto-built; +{2}% of Serve while your side is behind
  const df = k.sk('S4');
  if (df) df.before = a => { if (sim.points.us < sim.points.opp) a.bonus.push({ref: 'Serve', pct: P('S4', 2)}); };
  // R4 (cooldown reset and "Supporting Hand" stacks when scoring with DEFIANT FLOAT): a serve never scores in Club Contest
  // (no service aces; the engine always lets the opponent receive it), so this effect never triggers
};

// ---------------------------------------------------------------- Daichi Sawamura (Practice, SR)
K[1131] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('k1131s1', ['Save', 'Receive'], P('S1', 1));
  // S2: Power Spike, auto-built
  // S3: each touch of his costs {1} more stamina; when your side scores he recovers {2} ("that player" read as him);
  // while he is on court every receive gains {3}% of the receiver's Receive
  k.on('action', a => { if (a.actor === p) sim.drain(p, P('S3', 1)); });
  k.on('score', e => { if (p.onCourt && e.scorer && e.scorer !== p && sim.players.includes(e.scorer) && e.action && isSpike(e.action)) sim.heal(e.scorer, P('S3', 2), 'Daichi Pr S3'); });   // 4.63.247: 11313131
  k.on('preAction', a => { if (p.onCourt && a.type === 'receive') a.bonus.push({ref: 'Receive', pct: P('S3', 3)}); });
  // S4: Receive, auto-built; your side's next attack skill (spike or setter dump) gains {2}% of its stat
  // R4: casting it restores {0} stamina to the court player with the lowest stamina
  const pr = k.sk('S4');
  if (pr) pr.after = () => { sim.k1131next = true; if (k.has('R4')) { const q = lowest(sim.court()); if (q) sim.heal(q, P('R4', 0), 'Daichi Pr R4'); } };
  k.on('preAction', a => { if (sim.k1131next && a.isSkill && isSpike(a)) {   /* 4.63.247: spike skills only (11314141) */ sim.k1131next = false; a.bonus.push({ref: a.stat, pct: P('S4', 2)}); } });
  // R2: while he is on court, every skill cast costs up to {0} stamina less
  if (k.has('R2')) k.on('action', a => { if (p.onCourt && a.isSkill) refund(sim, a.actor, Math.min(P('R2', 0), touchCost(sim, a))); });
};

// ---------------------------------------------------------------- Asahi Azumane (Practice, SR)
K[1133] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  const es = k.sk('S4');
  k.self('k1133s1', 'Power', P('S1', 1));
  k.on('score', e => {
    if (e.scorer !== p || !e.action) return;
    // S2: a point with a Power Spike lowers the opponent receivers' Receive by {1}% for {2} net crossings (recorded only)
    if (isPower(e.action)) oppDeb(sim, 'back', 'k1133s2', P('S2', 2), P('S2', 1));
    // R2: a point with EXHAUST SPIKE cuts its cooldown by {0} net crossings
    if (k.has('R2') && es && e.action.skill === es) sim.reduceCd(es, P('R2', 0));
  });
  // S3: while your side leads, his Power Spikes gain {1}% of Power ATK
  k.on('preAction', a => { if (a.actor === p && isPower(a) && sim.points.us > sim.points.opp) a.bonus.push({ref: 'Power', pct: P('S3', 1)}); });
  // S4: Power Spike with {1} extra stamina, auto-built; R4: lowers a debuffed opponent receiver's Receive power by {0}% (recorded only)
  if (es && k.has('R4')) es.after = () => { if (sim.oppHasDebuff('back')) oppDeb(sim, 'back', 'k1133r4', 1, P('R4', 0)); };
};

// ---------------------------------------------------------------- Yu Nishinoya (Practice, SR libero)
K[1134] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S1: a save of his that is not BAD gives your side's next spike {1}% of the spiker's Power/Quick ATK (no duration given: next spike)
  k.on('action', a => { if (a.actor === p && a.type === 'save' && a.quality !== 'BAD') sim.k1134next = true; });
  k.on('preAction', a => { if (isSpike(a) && sim.k1134next) { sim.k1134next = false; a.bonus.push({ref: a.stat, pct: P('S1', 1)}); } });
  // S2: Save, auto-built
  // S3: +{1}% Receive; +{2} Team Morale for each receive of his that is not BAD (SelfCatchResult: not a free ball)
  k.self('k1134s3', 'Receive', P('S3', 1));
  k.on('receiveEnd', e => { if (e.a.actor === p && !e.free && e.quality !== 'BAD') sim.addMorale(P('S3', 2)); });
  // S4: Receive, auto-built; +{2}% of Receive against a Quick Spike (R4: {0}% more)
  const gd = k.sk('S4');
  if (gd) gd.before = a => { if (quickOpp(a)) a.bonus.push({ref: 'Receive', pct: P('S4', 2) + (k.has('R4') ? P('R4', 0) : 0)}); };
  // R2: +{0} Team Morale when he casts a Receive skill
  if (k.has('R2')) k.on('skill', a => { if (a.actor === p && a.type === 'receive') sim.addMorale(P('R2', 0)); });
};

// ---------------------------------------------------------------- Ryunosuke Tanaka (Practice, SR)
K[1135] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('k1135s1', 'Save', P('S1', 1));
  // S2: Power Spike, auto-built; [Taunt] on the opponent receiver for {2} net crossings, Receive power -{3}% (recorded only)
  const pn = k.sk('S2');
  if (pn) pn.after = () => oppDeb(sim, 'back', 'k1135taunt', P('S2', 2), P('S2', 3));
  // S3: {1} "Progress" stack(s) after each of his receives, +{2}% Receive each (R2: Power ATK too), up to {3}
  k.on('action', a => { if (a.actor === p && a.type === 'receive') k.self('k1135prog', k.has('R2') ? ['Receive', 'Power'] : 'Receive', P('S3', 2), {max: P('S3', 3), add: P('S3', 1)}); });
  // S4: Receive, auto-built; +{2}% Reflex against a Quick Attack; R4: +{0}% Spirit
  const sr = k.sk('S4');
  if (sr) sr.before = a => { if (quickOpp(a)) k.self('k1135s4', 'Reflex', P('S4', 2), {dur: {touch: 1}, stackless: true}); if (k.has('R4')) a.critStr = (a.critStr || 0) + P('R4', 0); };
};

// ---------------------------------------------------------------- Shoyo Hinata (Practice, SR)
K[1140] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('k1140s1', 'Quick', P('S1', 1));
  const mine = pointsOf(k, p);
  k.on('score', e => {
    if (!mine(e)) return;
    // S2: his points give court players "Spike Intuition" for {1} net crossings: spikes +{2}% of their Power/Quick ATK
    for (const q of sim.court()) if (q !== p) k.pb(q, 'k1140si', P('S2', 2), {filter: isSpike, dur: {nc: P('S2', 1)}, stackless: true});
    // R2: +{0} Team Morale for a point with a Quick Spike
    if (k.has('R2') && e.scorer === p && e.action && isQuick(e.action)) sim.addMorale(P('R2', 0));
  });
  // S3: his Quick Spikes lower the opponent blockers' blocking power by {1}% of Block (recorded only)
  k.on('action', a => { if (a.actor === p && isQuick(a)) oppDeb(sim, 'front', 'k1140s3', 1, P('S3', 1)); });
  // S4: Quick Spike, auto-built, with +{2}% Strength (R4: {0}% more)
  const sq = k.sk('S4');
  if (sq) sq.before = a => { a.critStr = (a.critStr || 0) + P('S4', 2) + (k.has('R4') ? P('R4', 0) : 0); };
};

// ---------------------------------------------------------------- Kei Tsukishima (Practice, SR)
K[1141] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S1: Quick Spike, auto-built
  // S2 / S3: +{1}% Block / Quick; +{2}% Reflex on his blocks / Awareness on his Quick Spikes
  k.self('k1141s2', 'Block', P('S2', 1)); k.self('k1141s3', 'Quick', P('S3', 1));
  k.on('preAction', a => {
    if (a.actor !== p) return;
    if (a.type === 'block') k.self('k1141s2r', 'Reflex', P('S2', 2), {dur: {touch: 1}, stackless: true});
    if (isQuick(a)) k.self('k1141s3a', 'Awareness', P('S3', 2), {dur: {touch: 1}, stackless: true});
  });
  // R2: while he is on court, front row players +{0}% Block
  if (k.has('R2')) k.aura({stat: 'Block', val: P('R2', 0), who: q => q.front, when: () => p.onCourt});
  // S4: Block, auto-built; R4: against a Power Spike it is at least NORMAL (a miss becomes a touch) and puts [Enrage]
  // (-{1}% Power/Quick ATK, recorded only) on the spiker. Rule ts41R4Every (4.63.324), from 8 captured friend matches with him on R4:
  // it comes with every DELAYED BLOCK against a Power Spike (7 of 7, twice in one match; skill 11415411 CDType 2, CDValue 1) and never
  // against a Quick Spike (0 of 4), and [Enrage] lasts 8 net crossings (buff 1111, TimeValue 8). Off: {0} time(s) per match as the
  // text says and 2 net crossings (up to 4.63.323)
  const db = k.sk('S4');
  if (db && k.has('R4')) {
    let used = 0;
    db.before = a => {
      const every = sim.cc.ts41R4Every !== false;
      if ((!every && used >= P('R4', 0)) || !powerOpp(a)) return;
      used++; if (sim.blockCtx) sim.blockCtx.forceNoLoss = true; oppDeb(sim, 'front', 'k1141enrage', every ? 8 : 2, P('R4', 1));
    };
  }
};

// ---------------------------------------------------------------- Issei Matsukawa (SR)
K[1202] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S1: blocking a Quick Spike +{1}% of Block (R2: every block)
  k.on('preAction', a => { if (a.actor === p && a.type === 'block' && (k.has('R2') || quickOpp(a))) a.bonus.push({ref: 'Block', pct: P('S1', 1)}); });
  // S2: Quick Spike, auto-built
  // S3: +{1}% Block; a PERFECT block (block result, as in the other PERFECT-block kits) he takes part in gives your side's next spiker +{2}% Awareness
  k.self('k1202s3', 'Block', P('S3', 1));
  k.on('blockEnd', e => { if (e.quality === 'PERFECT' && e.blockers.includes(p)) sim.k1202aw = true; });
  k.on('preAction', a => { if (isSpike(a) && sim.k1202aw) { sim.k1202aw = false; k.buff(a.actor, 'k1202s3a', 'Awareness', P('S3', 2), {dur: {touch: 1}, stackless: true}); } });
  // S4: Block, auto-built; R4: +{0}% Reflex for it
  const ub = k.sk('S4');
  if (ub && k.has('R4')) ub.before = () => k.self('k1202r4', 'Reflex', P('R4', 0), {dur: {touch: 1}, stackless: true});
};

// ---------------------------------------------------------------- Takahiro Hanamaki (SR)
K[1203] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S1: +{1}% Awareness; his critical Power Spikes lower the blockers' Block by {2}% (recorded only)
  k.self('k1203s1', 'Awareness', P('S1', 1));
  k.on('action', a => { if (a.actor === p && isPower(a) && a.crit) oppDeb(sim, 'front', 'k1203s1', 1, P('S1', 2)); });
  // S2: Power Spike, auto-built, then your side gains {2} "Attack Tempo" stack(s) (shared sim.attackTempo);
  // each stack gives court players +{3}% Awareness, up to {4}: one aura per match, none when Oikawa (School Festival) is on the team
  // and paused while Oikawa (Practice) is on court (their kits give the same Attack Tempo Awareness), nor when Oikawa (UR) counts the
  // stacks of the whole team himself (sim.tempoOne, K[1201])
  const ps = k.sk('S2');
  if (ps) ps.after = () => { sim.attackTempo = (sim.attackTempo || 0) + P('S2', 2); };
  if (!sim.attackTempoAura && !sim.players.some(q => q.id === 5501)) {
    sim.attackTempoAura = true;
    const oiPr = sim.players.find(q => q.id === 1231);
    k.aura({stat: 'Awareness', val: () => (sim.tempoOne || (oiPr && oiPr.onCourt) ? 0 : Math.min(P('S2', 4), sim.attackTempo || 0) * P('S2', 3)), who: q => q.onCourt});
  }
  // S3: +{1}% Receive; receiving a Quick Spike +{2}% of Receive
  k.self('k1203s3', 'Receive', P('S3', 1));
  k.on('preAction', a => { if (a.actor === p && a.type === 'receive' && quickOpp(a)) a.bonus.push({ref: 'Receive', pct: P('S3', 2)}); });
  // S4: Receive, auto-built; R4: casting it gives court players +{0}% Reflex for {1} net crossings
  const pr = k.sk('S4');
  if (pr && k.has('R4')) pr.after = () => { for (const q of sim.court()) k.buff(q, 'k1203r4', 'Reflex', P('R4', 0), {dur: {nc: P('R4', 1)}, stackless: true}); };
  // R2: {0} "Attack Tempo" stack(s) at match start (if he starts on court)
  if (k.has('R2')) k.on('matchStart', () => { if (p.onCourt) sim.attackTempo = (sim.attackTempo || 0) + P('R2', 0); });
};

// ---------------------------------------------------------------- Shigeru Yahaba (SR)
K[1206] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S1: Set and S4: Jump Serve, auto-built
  // S2 / S3: +{1}% Serve and Set / +{1}% Set; while he is on court, court players +{2}% Awareness and Reflex
  k.self('k1206s2', ['Serve', 'Set'], P('S2', 1)); k.self('k1206s3', 'Set', P('S3', 1));
  k.aura({stat: 'Awareness', val: P('S3', 2), who: q => q.onCourt, when: () => p.onCourt});
  k.aura({stat: 'Reflex', val: P('S3', 2), who: q => q.onCourt, when: () => p.onCourt});
  // R2: his {0}st serve of the match +{1}% of Serve
  if (k.has('R2')) { let serves = 0; k.on('preAction', a => { if (a.actor === p && a.type === 'serve' && serves++ === P('R2', 0) - 1) a.bonus.push({ref: 'Serve', pct: P('R2', 1)}); }); }
  // R4: while he is on court, your side's first {0} Power Spikes of the match +{1}% of the spiker's Power ATK and +{2}% Awareness
  if (k.has('R4')) {
    let n = 0;
    k.on('preAction', a => {
      if (!isPower(a) || n++ >= P('R4', 0) || !p.onCourt) return;
      a.bonus.push({ref: 'Power', pct: P('R4', 1)}); k.buff(a.actor, 'k1206r4', 'Awareness', P('R4', 2), {dur: {touch: 1}, stackless: true});
    });
  }
};

// ---------------------------------------------------------------- Yutaro Kindaichi (SR)
K[1212] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S1: his Quick Spikes lower the opponent blocker's Block by {1}%; R4: critical ones lower their blocking power by {0}% (recorded only)
  k.on('action', a => {
    if (a.actor !== p || !isQuick(a)) return;
    oppDeb(sim, 'front', 'k1212s1', 1, P('S1', 1));
    if (k.has('R4') && a.crit) oppDeb(sim, 'front', 'k1212r4', 1, P('R4', 0));
  });
  // S2: Block, auto-built
  // S3
  k.self('k1212s3a', 'Awareness', P('S3', 1)); k.self('k1212s3s', 'Strength', P('S3', 2));
  // S4: Quick Spike, auto-built; R2: after it, your side's next Spike skill gets +{0}% Strength
  const cq = k.sk('S4');
  if (cq && k.has('R2')) cq.after = () => { sim.k1212str = P('R2', 0); };
  k.on('preAction', a => { if (isSpike(a) && a.isSkill && sim.k1212str) { a.critStr = (a.critStr || 0) + sim.k1212str; sim.k1212str = 0; } });
};

// ---------------------------------------------------------------- Akira Kunimi (SR)
K[1213] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('k1213s1', 'Power', P('S1', 1));
  // S2: Receive, auto-built
  // S3: all of his stamina consumption is {1}% lower (sim.drain is wrapped for him)
  const drain0 = sim.drain.bind(sim);
  sim.drain = (q, n) => drain0(q, q === p ? n * (1 - P('S3', 1) / 100) : n);
  // S4: Power Spike, auto-built; R4: it becomes a tip attack (still simulated as a Power Spike) with +{0}% of Power ATK and +{1}% Strength
  const fm = k.sk('S4');
  if (fm && k.has('R4')) fm.before = a => { a.bonus.push({ref: 'Power', pct: P('R4', 0)}); a.critStr = (a.critStr || 0) + P('R4', 1); };
  // R2: once the turn count exceeds {0}, +{1}% Awareness when he spikes
  if (k.has('R2')) k.on('preAction', a => { if (a.actor === p && isPower(a) && sim.rally > P('R2', 0))   /* 4.63.247: power spikes only (12135211) */ k.self('k1213r2', 'Awareness', P('R2', 1), {dur: {touch: 1}, stackless: true}); });
};

// ---------------------------------------------------------------- Hajime Iwaizumi (Practice, SR)
K[1234] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('k1234s1', 'Power', P('S1', 1));
  // S2: Receive, auto-built, with +{2}% Spirit
  const cr = k.sk('S2');
  if (cr) cr.before = a => { a.critStr = (a.critStr || 0) + P('S2', 2); };
  // S3
  k.self('k1234s3', ['Awareness', 'Reflex'], P('S3', 1));
  // S4: Power Spike, auto-built; R2: +{0}% Awareness and R4: +{0}% Strength for it
  const us = k.sk('S4');
  if (us) us.before = a => { if (k.has('R2')) k.self('k1234r2', 'Awareness', P('R2', 0), {dur: {touch: 1}, stackless: true}); if (k.has('R4')) a.critStr = (a.critStr || 0) + P('R4', 0); };
};

// ---------------------------------------------------------------- Kentaro Kyotani (Practice, SR)
K[1246] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S1: Jump Serve, auto-built
  // S2: +{1}% Strength on his Power Spikes
  k.on('preAction', a => { if (a.actor === p && isPower(a)) a.critStr = (a.critStr || 0) + P('S2', 1); });
  // S3: +{1}% Power ATK; {2} "Heat Up" stack(s) after each of his Power Spikes (R4: after each of his touches), +{3}% Power ATK each, up to {4}
  k.self('k1246s3', 'Power', P('S3', 1));
  k.on('action', a => { if (a.actor === p && (k.has('R4') || isPower(a))) k.self('k1246heat', 'Power', P('S3', 3), {max: P('S3', 4), add: P('S3', 2)}); });
  // S4: Power Spike, auto-built; R2: +{0}% Awareness for it
  const ro = k.sk('S4');
  if (ro && k.has('R2')) ro.before = () => k.self('k1246r2', 'Awareness', P('R2', 0), {dur: {touch: 1}, stackless: true});
};

// ---------------------------------------------------------------- Nobuyuki Kai (SR)
K[1302] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('k1302s3', 'Receive', P('S3', 1));
  k.on('preAction', a => {
    if (a.actor !== p || a.type !== 'receive') return;
    // S1: opponent serve types are not simulated: half of the serves he receives are taken as Jump Serves (+{1}% of Receive)
    if (!(a.opp && a.opp.sub) && sim.chance(0.5)) a.bonus.push({ref: 'Receive', pct: P('S1', 1)});
    // S3 (4.63.247): Receive stat +{1} % (Type 2 buff), given at the start below, not receive power
  });
  // S2: Power Spike, auto-built
  // S4: Receive, auto-built; a NORMAL result becomes PERFECT (result only, no crit power; BAD stays possible);
  // this receiveEnd handler runs first so every other one sees PERFECT
  // R2: against a Quick Spike it is always PERFECT while the spiker has < {0} stamina (opponent stamina taken as our court's average)
  const pr = k.sk('S4');
  if (pr && k.has('R2')) pr.before = a => { if (quickOpp(a) && avgStamina(sim) < P('R2', 0)) a.extra.noLoss = true; };
  if (pr) (sim.handlers.receiveEnd = sim.handlers.receiveEnd || []).unshift({owner: p, fn: e => { if (e.a.skill === pr && e.quality === 'GOOD') e.quality = e.a.quality = sim.lastReceiveQ = 'PERFECT'; }});
  // S3: +{2} Team Morale for each PERFECT receive of his (13023121 SelfFormulaIsCatch: not a free ball)
  k.on('receiveEnd', e => { if (e.a.actor === p && !e.free && e.quality === 'PERFECT') sim.addMorale(P('S3', 2)); });
  // R4: while he is on court and your side is behind, back row players +{0}% Receive
  if (k.has('R4')) k.aura({stat: 'Receive', val: P('R4', 0), who: q => q.back, when: () => p.onCourt && sim.points.us < sim.points.opp});
};

// ---------------------------------------------------------------- Taketora Yamamoto (SR)
K[1304] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S1: his Power Spikes +{1}% of Power ATK
  k.on('preAction', a => { if (a.actor === p && isPower(a)) a.bonus.push({ref: 'Power', pct: P('S1', 1)}); });
  const es = k.sk('S4'), mine = pointsOf(k, p);
  const yaHeal = () => { const q = lowest(sim.court().filter(x => x !== p)); if (q) sim.heal(q, P('S3', 1), 'Yamamoto S3'); };
  let yaWon = false;
  k.on('endCheck', () => { if (yaWon && p.onCourt) yaHeal(); yaWon = false; });   // rule yaS3End
  k.on('score', e => {
    // S1: while he is on court +{2} Team Morale per point; S3: the teammate with the lowest stamina recovers {1}
    if (p.onCourt) { sim.addMorale(P('S1', 2)); if (sim.cc.yaS3End) yaWon = true; else yaHeal(); }
    if (!mine(e)) return;
    // S4: +{2} Team Morale when EXHAUST SPIKE scores
    // R2: his points clear every debuff of the back row players
    if (k.has('R2')) for (const q of sim.backRow()) sim.removeDebuff(q, null);
  });
  // S2: Receive, auto-built
  // R4: EXHAUST SPIKE +{0}% of Power ATK
  if (es) es.before = a => { sim.addMorale(P('S4', 2)); if (k.has('R4')) a.bonus.push({ref: 'Power', pct: P('R4', 0)}); };   // 4.63.247: morale on the cast (13044116)
};

})(typeof window !== 'undefined' ? window : globalThis);
