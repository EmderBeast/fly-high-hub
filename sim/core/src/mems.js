/* HFH Simulator – memory special effects (only active when memory position = player position). */
(function (root) {
'use strict';
const HFH = root.HFH, M = HFH.MEMS;
const isSpike = HFH.isSpike, isPower = HFH.isPower, isQuick = HFH.isQuick;
const me = (k, a) => a.actor === k.p;

// ---------------- WS
M[210001] = (k, P) => { k.self('m1', 'Power', P(0)); k.on('action', a => { if (me(k, a) && isPower(a)) k.sim.oppDebuff('front', 'mWSblk', P(2)); }); };
// 4.63.300 rule ennoMem: Ennoshita memory 210002 as the table (210002111-15 DEF Technique, 210002121-25 back-row Receive for 3 net crossings after
// his scoring Power Spike; the text says 2); without the rule only its DEF Technique part counts, as before (the generic text reading)
M[210002] = (k, P) => { k.sim.addBuff(k.p, 'mem:DefTech', 'DefTech', P(0)); if (!k.sim.cc.ennoMem) return; k.on('spikeResult', e => { if (e.a.actor === k.p && isPower(e.a) && e.scored) for (const q of k.sim.backRow()) k.buff(q, 'mEnno', 'Receive', P(1), {dur: {nc: 3}, replace: true}); }); };
M[211103] = (k, P) => { k.aura({stat: 'Power', val: P(1), who: q => q === k.p && q.stamina > P(0)}); k.on('preAction', a => { if (me(k, a) && isPower(a) && a.skill && (a.skill.stamina || 0) > P(2)) a.bonus.push({ref: 'Power', pct: P(3)}); }); };
M[211105] = (k, P) => { k.self('m1', 'Power', P(0)); let n = 0; k.on('preAction', a => { if (me(k, a) && isPower(a) && a.isUlt && n < P(1)) { n++; a.bonus.push({ref: 'Power', pct: P(2)}); } }); };
M[211204] = (k, P) => { k.self('m1', 'Receive', P(0)); k.on('action', a => { if (me(k, a) && isPower(a) && a.isUlt && a.crit) k.self('m2', 'Power', P(1) / 100 * k.p.stat('Receive'), {mode: 'flat', dur: {nc: P(2)}, replace: true}); }); };
M[211506] = (k, P) => { k.self('m1', 'Block', P(0)); k.on('preAction', a => { if (me(k, a) && a.isUlt) { const n = k.sim.court().filter(q => HFH.blockTypes(q)).length; a.bonus.push({ref: a.stat, pct: P(2) * n}); } }); };
M[211604] = (k, P) => { k.on('skillStart', a => { if (me(k, a)) { k.self('m1', 'Awareness', P(0), {max: P(2)}); k.self('m2', 'Reflex', P(1), {max: P(2)}); } }); };
M[211608] = (k, P) => { k.self('m1', 'Power', P(0)); k.aura({stat: 'Power', val: P(1), who: q => q === k.p && k.sim.isAwakened()}); };
M[211704] = (k, P) => { k.self('m1', 'Power', P(0)); k.on('awaken', () => k.self('m2', 'Power', P(1), {max: P(2)})); (k.sim.awakenBonusSrc = k.sim.awakenBonusSrc || []).push({p: k.p, n: P(3)}); };
M[212201] = (k, P) => { k.self('m1', 'Power', P(0)); k.self('m2', 'PowerQuick', P(2) * P(1)); };
M[212301] = (k, P) => { k.self('m1', 'Power', P(0)); k.on('action', a => { if (me(k, a) && isSpike(a) && a.extra.ignoreBlock) k.self('m2', ['AtkTech', 'DefTech'], P(1), {dur: {turn: P(2)}, stackless: true}); }); };
M[212510] = (k, P) => { k.self('m1', 'Power', P(0)); k.on('freeRecv', a => { if (k.sim.cc.m212510Free && me(k, a)) { k.self('m2', 'AtkTech', P(1), {dur: {nc: P(2)}, stackless: true}); k.self('m3', 'Spirit', P(3), {max: P(4)}); } }); k.on('action', a => { if (me(k, a) && a.type === 'receive') { k.self('m2', 'AtkTech', P(1), {dur: {nc: P(2)}, stackless: true}); k.self('m3', 'Spirit', P(3), {max: P(4)}); } }); };
M[212605] = (k, P) => { k.self('m1', ['AtkTech', 'DefTech'], P(0)); k.on('action', a => { if (me(k, a) && a.isSkill) k.self('m2', 'Basic', P(1), {max: P(2), add: a.crit ? 2 : 1}); }); };
M[212701] = (k, P) => { k.self('m1', 'Receive', P(0)); k.on('action', a => { if (me(k, a) && a.type === 'receive' && !a.crit) k.sim.mKitaNext = P(1); }); k.on('preAction', a => { if (a.type === 'receive' && k.sim.mKitaNext && !me(k, a)) { a.bonus.push({ref: 'Receive', pct: k.sim.mKitaNext}); k.sim.mKitaNext = 0; } }); };
// 4.63.310 rule m2704Stack: one Power stack for every {1} stamina he gets back (212704121-25: the rest is kept for the next recovery), every
// stack with its own {3} net crossings, at most 99 (Garena captures: up to 22 at once); false: one stack per recovery of {1} or more
M[212704] = (k, P) => {
  k.self('m1', 'Power', P(0)); let rest = 0;
  k.on('heal', e => {
    if (e.p !== k.p) return;
    if (k.sim.cc.m2704Stack !== false) { rest += e.n; const n = Math.floor(rest / P(1)); rest -= n * P(1); if (n > 0) k.self('m2', 'Power', P(2), {max: 99, add: n, own: true, dur: {nc: P(3)}}); }
    else if (e.n >= P(1)) k.self('m2', 'Power', P(2), {dur: {nc: P(3)}, stackless: true});
    if (e.n > P(4)) k.self('m3', 'AtkTech', P(5), k.sim.cc.m2704Tech !== false ? {max: 99, own: true, dur: {nc: P(6)}} : {dur: {nc: P(6)}, stackless: true});   // rule m2704Tech (212704131-35)
  });
};
M[212705] = (k, P) => { k.self('m1', 'Receive', P(0)); k.on('action', a => { if (me(k, a) && a.type === 'receive') { k.self('m2', 'Power', P(1), {dur: {nc: P(2)}, stackless: true}); if (a.crit) k.p.st.mGinCrit = true; } }); k.on('preAction', a => { if (me(k, a) && isSpike(a) && k.p.st.mGinCrit) { a.forceCrit = true; k.p.st.mGinCrit = false; } }); };
M[215004] = (k, P) => { k.self('m1', 'Power', P(0)); k.on('preAction', a => { if (me(k, a) && isSpike(a) && k.sim.oppHasDebuff('front')) a.bonus.push({ref: 'Power', pct: P(1)}); }); };
M[215005] = (k, P) => { k.self('m1', 'Power', P(0)); k.on(HFH.touchEvt(k.sim), a => { if (isPower(a) && (k.sim.cc.perfectReal ? a.lvl >= 4 : a.crit)) k.self('m2', 'Strength', P(1), {max: P(2)}); }); };   // game data 215005121: attack result above 3, so NORMAL counts too
// Futakuchi AS memory: one [Offense and Defense] counter for the whole team, so two wearers give one stack each (tested in the game,
// 19.11.2026, the user: Futakuchi and Tanaka both wearing it, each spiking once with a Power Ult = 2 stacks)
M[215104] = (k, P) => { k.self('m1', 'Power', P(0)); if (!k.sim.mFutaAura) { k.sim.mFutaAura = true; k.aura({stat: 'BlockPowerQuick', val: () => P(1) * Math.min(P(2), k.sim.mFutaOD || 0), who: q => q.onCourt, bench: true}); } k.on('action', a => { if (me(k, a) && isPower(a) && a.isUlt) k.sim.mFutaOD = Math.min(P(2), (k.sim.mFutaOD || 0) + 1); }); };
// rule m215201Left: the {3} % only while the awakening has at least {2} ball touches left after this one (text and captures); the lasting
// awakening of Bokuto (School Festival) counts no touches (rule m215201Perm, off: not enough; an assumption, no capture yet)
M[215201] = (k, P) => {
  k.self('m1', 'Strength', P(0)); const sim = k.sim;
  const more = () => sim.isAwakened() && (!sim.cc.m215201Left || (sim.permanentAwakening ? !!sim.cc.m215201Perm : sim.awakening - (sim.awakenFree ? 0 : 1) >= P(2)));
  k.on('preAction', a => { if (me(k, a) && isSpike(a)) a.techAdd = (a.techAdd || 0) + P(1) + (more() ? P(3) : 0); });
};
M[215206] = (k, P) => { k.self('m1', 'Receive', P(0)); k.on('preAction', a => { if (me(k, a) && a.type === 'receive' && !k.sim.isAwakened()) a.bonus.push({ref: 'Receive', pct: P(1)}); }); };
M[215304] = (k, P) => { k.self('m1', 'Receive', P(0)); };
M[215306] = (k, P) => { k.self('m1', 'Power', P(0)); k.on('action', a => { if (a.type === 'save') k.p.st.mTeruSave = true; }); k.on('preAction', a => { if (me(k, a) && isSpike(a) && k.p.st.mTeruSave) { a.bonus.push({ref: a.stat, pct: P(1)}); k.p.st.mTeruSave = false; } }); };
M[215502] = (k, P) => { k.self('m1', 'Receive', P(0)); k.on('preAction', a => { if (me(k, a) && a.type === 'receive' && a.isUlt) a.bonus.push({ref: 'Receive', pct: P(1)}); }); k.on('action', a => { if (me(k, a) && a.type === 'receive' && a.isUlt) k.self('m2', 'Power', P(2), {max: P(3)}); if (me(k, a) && isSpike(a)) k.sim.removeBuff(k.p, 'm2'); }); };
M[215504] = (k, P) => { k.self('m1', 'Power', P(0)); let n = 0; k.on('preAction', a => { if (me(k, a) && isSpike(a) && n < P(1)) { n++; k.self('m2', 'PowerQuick', P(2), {dur: {touch: 1}, stackless: true}); } }); k.on('score', e => { if (e.scorer === k.p && e.action && isSpike(e.action)) { k.sim.mGinBasic = Math.min(P(4), (k.sim.mGinBasic || 0) + 1); } }); k.aura({stat: 'Basic', val: () => P(3) * (k.sim.mGinBasic || 0), who: () => true}); };
M[215505] = (k, P) => { k.self('m1', 'AtkTech', P(0)); k.on('turnEnd', () => { if (k.sim.isAwakened()) k.self('m2', 'Strength', P(1), {max: Math.round(P(2) / P(1))}); else k.sim.removeBuff(k.p, 'm2'); }); };
M[215701] = (k, P) => { k.self('m1', 'Basic', P(0)); let last = null, at = null, late = false, on = false; k.on('preAction', a => { const sim = k.sim; if (!sim.cc.m215701Side || !me(k, a) || at === sim.ncTotal) return; if (a.skill) on = true; if (!on && sim.flow('m215701First')) return; at = sim.ncTotal - (a.type === 'block' ? 0.5 : 0); if (a.type === 'receive' || a.type === 'block') late = true; else k.self('m2', ['AtkTech', 'DefTech'], P(1), {max: P(2)}); }); k.on('freeRecv', a => { const sim = k.sim; if (sim.cc.m215701Side && me(k, a) && at !== sim.ncTotal && (on || !sim.flow('m215701First'))) { at = sim.ncTotal; late = false; k.self('m2', ['AtkTech', 'DefTech'], P(1), {max: P(2)}); } }); k.on('action', a => { if (late && me(k, a)) { late = false; k.self('m2', ['AtkTech', 'DefTech'], P(1), {max: P(2)}); } }); k.on('skillStart', a => { if (k.sim.cc.m215701Side || !me(k, a)) return; const t = a.skill.ctype || a.type; if (last !== t) k.self('m2', ['AtkTech', 'DefTech'], P(1), {max: P(2)}); last = t; }); };   // the first skill counts too (4.63.162: Stats Info in the game, 14.11.2026, Iwaizumi (School Festival) after his first skill: ATK Technique 12 %, DEF Technique 11.6 %, 2 % more than before)
// ---------------- MB
M[220001] = (k, P) => { k.self('m1', 'Quick', P(0) + P(2) * 1); };
M[221110] = (k, P) => { k.self('m1', 'Awareness', P(0)); k.aura({stat: 'Awareness', val: P(2), who: q => q === k.p && (q.secBase.Awareness + P(0)) > P(1)}); };
M[221111] = (k, P) => { k.self('m1', 'Block', P(0)); k.on('preAction', a => { if (me(k, a) && a.type === 'block' && a.isUlt && k.sim.oppHasDebuff('front')) a.bonus.push({ref: 'Block', pct: P(1)}); }); };
M[221301] = (k, P) => { k.self('m1', 'Block', P(0)); let lock = 0; k.on('action', a => { if (me(k, a) && k.p.buffs.some(b => (b.stat === 'Quick' || b.stat === 'PowerQuick' || b.stat === 'BlockQuick' || b.stat === 'BlockPowerQuick') && b.src !== 'mem')) lock = Math.min(P(3), lock + P(1)); if (me(k, a) && a.type === 'block' && a.isUlt && lock >= P(4)) { lock -= P(4); k.sim.reduceCd(a.skill, P(5)); } }); k.aura({stat: 'Block', val: () => lock * P(2), who: q => q === k.p}); };
M[221311] = (k, P) => { k.aura({stat: 'Receive', val: P(0), who: q => q.back, when: () => k.p.onCourt}); };
M[221331] = (k, P) => { k.self('m1', 'Awareness', P(0)); k.on('preAction', a => { if (me(k, a) && a.type === 'block') a.techAdd = (a.techAdd || 0) + P(1) / 100 * k.p.sec('Strength'); }); };
M[221507] = (k, P) => { k.self('m1', 'DefTech', P(0)); };
M[221605] = (k, P) => { k.self('m1', 'Block', P(0)); k.on('action', a => { if (me(k, a) && a.crit) { const bu = k.p.skills.find(s => s.type === 'block' && s.isUlt()); if (bu) k.sim.reduceCd(bu, P(1)); } }); };
M[221702] = (k, P) => { k.self('m1', 'Block', P(0)); k.on('preAction', a => { if (me(k, a) && a.type === 'block' && a.opp && a.opp.crit) a.forceCrit = true; }); k.on('blockEnd', e => { if (e.blockers.includes(k.p) && e.quality !== 'BAD') k.self('m2', 'Block', P(1), {max: P(2)}); }); };
M[222606] = (k, P) => { k.self('m1', 'Block', P(0)); k.on('score', () => k.self('m2', 'Block', P(1), {max: P(2)})); };
M[222710] = (k, P) => { k.self('m1', 'Quick', P(0)); k.on('preAction', a => { if (me(k, a) && isSpike(a) && k.sim.oppHasDebuff('front')) a.bonus.push({ref: 'Quick', pct: P(1)}); }); };
M[225001] = (k, P) => { k.self('m1', 'Strength', P(0)); k.on('action', a => { if (me(k, a) && isQuick(a) && a.crit) k.self('m2', 'Strength', P(1), {max: P(2)}); }); };
M[225103] = (k, P) => { k.self('m1', 'Block', P(0)); k.on('action', a => { if (!me(k, a) || a.type !== 'block') return; if (a.isUlt) k.self('m2', ['AtkTech', 'DefTech'], P(1), {max: P(2)}); if (a.isSkill && a.crit) k.self('m3', 'Block', P(3), {dur: {turn: P(4)}, stackless: true}); }); };
// in a multi-player block, also when the equipper only jumps with the leader (his Block counts for the block since 4.36)
// DEF Technique & Block Boost: Aone BB. The multi-block bonuses do not come when the holder leads the block (rule aoneMemLead,
// 4.55): Kuroo FF with this memory led ~50 multi-blocks in the videos of 03.11.2026; no buff window showed them (other memory
// buffs are listed there), and his blocks fit 3 blockers x 1.25 counter with no room for +15 % / +12 %.
M[225203] = (k, P) => { k.self('m1', 'DefTech', P(0)); k.on('blockStart', c => { /* 4.63.163: his own +15 % Block also when he leads the block (Effect Info of Hirugami leading a triple block, 15.11.2026) */ if (c.multi >= 2 && c.blockers.includes(k.p)) k.self('m3', 'Block', P(3), {stackless: true}); if (c.blockers[0] === k.p && !k.sim.cc.aoneMemLead) return; if (c.multi >= 2 && c.blockers.includes(k.p)) { for (const q of k.sim.frontRow()) k.buff(q, 'mAoneBB', 'Block', P(1), {dur: {nc: P(2)}, stackless: true}); } }); k.on('blockEnd', () => k.sim.removeBuff(k.p, 'm3')); };
M[225301] = (k, P) => { k.self('m1', 'Quick', P(0)); k.on('action', a => { if (me(k, a) && a.crit) { k.self('m2', 'Block', P(1), {max: P(2)}); k.sim.oppDebuff(k.sim.rng() < 0.5 ? 'front' : 'back', 'mWeaken', P(5)); } }); };
M[225302] = (k, P) => { k.self('m1', 'Block', P(0)); k.on('preAction', a => { if (me(k, a) && (a.type === 'block' || a.type === 'receive') && k.sim.oppHasDebuff('any')) k.self('m2', 'DefTech', P(1), {dur: {nc: P(2)}, stackless: true}); }); };
M[225305] = (k, P) => {};
M[225601] = (k, P) => { k.self('m1', 'Awareness', P(0)); k.on('skillStart', a => { if (me(k, a) && a.isUlt) { k.self('m2', 'BlockQuick', P(1), {max: P(3), dur: {nc: P(4)}}); k.self('m3', 'DefTech', P(2), {max: P(3), dur: {nc: P(4)}}); } }); };
M[225702] = (k, P) => { k.self('m1', 'Block', P(0)); k.aura({stat: 'BlockQuick', val: P(2), who: () => true, when: () => k.p.onCourt && k.sim.court().filter(q => HFH.blockTypes(q)).length >= P(1)}); };
M[225802] = (k, P) => { k.self('m1', 'Quick', P(0)); k.on(HFH.touchEvt(k.sim), a => { const pf = HFH.isPerfect(k.sim, a); if (pf && a.type === 'set') k.self('m2', 'AtkTech', P(1), {dur: {nc: P(2)}, stackless: true}); if (pf && a.type === 'receive') k.self('m3', 'AtkTech', P(3), {dur: {nc: P(4)}, stackless: true}); }); };
M[225901] = (k, P) => { k.self('m1', 'Quick', P(0)); k.on('preAction', a => { if (me(k, a) && isSpike(a) && a.extra.ignoreBlock) a.critStr = (a.critStr || 0) + P(1); }); };
// rule sfMemSelf (226001 and 256002): the equipper counts himself while he is on the court, capped at the stack limit of the
// mark (226001131: 6, 256002121: 7). Off: only his teammates and no cap, as up to 4.63.325.
const sameSchool = (k, cap) => { const on = k.sim.cc.sfMemSelf !== false, n = k.sim.court().filter(q => (on || q !== k.p) && q.school === k.p.school).length; return on ? Math.min(cap, n) : n; };
M[226001] = (k, P) => { k.self('m1', 'Receive', P(0)); k.aura({stat: 'Block', val: () => P(2) * sameSchool(k, 6) / P(1), who: q => q === k.p}); };
M[226101] = (k, P) => { k.self('m1', 'Block', k.sim.cc.tsMemTable ? [12, 15, 18, 21, 24][(k.p.memLv || 5) - 1] : P(0));   /* 4.63.300 rule tsMemTable: buff 226101111-15 */ k.on('action', a => { if (me(k, a) && isSpike(a) && k.sim.oppHasDebuff('front')) k.self('m2', 'Quick', P(1), {max: Math.round(P(2) / P(1))}); }); };
M[226102] = (k, P) => { k.self('m1', 'Serve', P(0)); k.on('preAction', a => { if (me(k, a) && a.type === 'serve') (a.critBonus = a.critBonus || []).push({ref: 'Serve', pct: P(1)}); }); };
// ---------------- S
M[230001] = (k, P) => { k.aura({stat: 'Set', val: P(0), who: q => q.onCourt, when: () => k.p.onCourt}); let used = 0; k.on('action', a => { if (me(k, a) && used < P(1) && k.p.stamina < P(2)) { used++; k.sim.heal(k.p, P(3), 'Memory'); } }); };
M[231109] = (k, P) => { k.self('m1', 'Set', P(0)); k.on('preAction', a => { if (me(k, a) && a.type === 'dump') { a.critStr = (a.critStr || 0) + Math.min(P(2), P(1) / 100 * k.p.sec('Awareness')); k.sim.nextSpikeBonus = (k.sim.nextSpikeBonus || 0) + P(3); } }); };
M[231139] = (k, P) => { k.self('m1', 'Serve', P(0)); };
M[231201] = (k, P) => { k.self('m1', 'Serve', P(0)); };
M[231231] = (k, P) => { k.self('m1', 'Set', P(0)); };
// 4.63.300 rule keMemTable: skill 231305111 gives buff 231231111+level (Set +10..20 %) to the back row instead of the Receive buff of the text
M[231305] = (k, P) => { k.self('m1', 'Set', P(0)); const t = k.sim.cc.keMemTable; k.aura({stat: t ? 'Set' : 'Receive', val: t ? [10, 12.5, 15, 17.5, 20][(k.p.memLv || 5) - 1] : P(1), who: q => q.back, when: () => k.p.onCourt}); };
M[231527] = (k, P) => { k.self('m1', 'Set', P(0)); };
M[231603] = (k, P) => { k.on('preAction', a => { if (me(k, a) && a.type === 'serve') k.self('m1', 'Awareness', P(0), {dur: {touch: 1}, stackless: true}); }); };
M[231610] = (k, P) => { k.self('m1', 'Set', P(0)); k.on('nc', () => { if (k.sim.cc.m231610Nc) k.sim.mShirabu = 0; }); k.on('action', a => { if (me(k, a) && a.type === 'set' && a.crit) k.sim.mShirabu = P(1); }); k.on('preAction', a => { if (isPower(a) && k.sim.mShirabu) { a.critStr = (a.critStr || 0) + k.sim.mShirabu; k.sim.mShirabu = 0; } }); };
M[231705] = (k, P) => { k.self('m1', 'Set', P(0)); k.on('action', a => { if (me(k, a) && a.type === 'set' && k.sim.isAwakened() && a.extra.target) { k.sim.heal(a.extra.target, P(1), 'Memory'); k.buff(a.extra.target, 'mAkaashi', 'AtkTech', P(2), {dur: {touch: 1}, stackless: true}); } }); };
M[232707] = (k, P) => { k.self('m1', 'Set', P(0)); k.on('action', a => { if (!a.crit && k.p.onCourt && a.actor !== k.p) k.self('m2', ['AtkTech', 'DefTech'], P(3), {max: P(4), dur: {turn: P(5)}}); }); };
M[235003] = (k, P) => { k.self('m1', 'Reflex', P(0)); };
M[235102] = (k, P) => { k.self('m1', 'Basic', P(0)); k.on('action', a => { if (me(k, a) && a.type === 'set' && a.extra.target) k.buff(a.extra.target, 'mSuga', 'PowerQuick', Math.min(P(3), Math.floor(k.p.stamina / P(1)) * P(2)), {dur: {nc: P(4)}, replace: true}); if (me(k, a) && a.skill && a.skill.stamina) { const low = k.sim.court().slice().sort((x, y) => x.stamina - y.stamina)[0]; if (low) k.sim.heal(low, P(5), 'Memory'); } }); };
M[235202] = (k, P) => { k.self('m1', 'Set', P(0)); k.aura({stat: 'Awareness', val: P(1), who: q => q === k.p && k.sim.isAwakened()}); };
M[235205] = (k, P) => { k.self('m1', 'Set', P(0)); k.on('preAction', a => { if (k.p.onCourt && !k.sim.isAwakened()) k.buff(a.actor, 'mShirabuBB', 'Strength', P(1), {dur: {nc: P(2)}, stackless: true}); }); };
M[235402] = (k, P) => { k.self('m1', 'Block', P(0)); k.on('blockEnd', e => { if (e.multi >= 2 && e.blockers.includes(k.p)) k.self('m2', 'Set', P(1), {max: P(2)}); }); k.on('action', a => { if (a.type === 'serve' && k.p.onCourt) for (const q of k.sim.frontRow()) k.buff(q, 'mKoga', 'DefTech', P(3), {dur: {turn: P(4)}, stackless: true}); }); };
M[235501] = (k, P) => { k.self('m1', 'Set', P(0)); k.on('turnStart', () => { if ((k.sim.attackTempo || 0) > P(1)) k.self('m2', k.sim.cc.m235501Sec ? ['Offense', 'Awareness', 'Strength', 'AtkTech'] : 'Offense', P(2), {dur: {turn: P(3)}, stackless: true}); }); };
M[235602] = (k, P) => { k.self('m1', 'Set', P(0)); k.on('turnStart', () => { for (const q of k.sim.court()) { const aw = q.sec('Awareness'); if (aw <= P(1)) k.buff(q, 'mAtsu1', 'Basic', P(2), {dur: {turn: 1}, stackless: true}); if (aw <= P(3)) k.buff(q, 'mAtsu2', 'PowerQuick', P(4), {dur: {turn: 1}, stackless: true}); } }); };
M[235801] = (k, P) => { k.self('m1', 'Set', P(0)); };
M[235902] = (k, P) => { k.on('preAction', a => { if (me(k, a) && a.type === 'set') a.techAdd = (a.techAdd || 0) + P(0); }); };
// ---------------- Li
M[240001] = (k, P) => { k.self('m1', 'Basic', P(0)); k.on('receiveEnd', e => { if (e.a.actor === k.p && e.quality !== 'BAD') k.sim.nextPowerBonus = P(1); }); k.on('preAction', a => { if (isPower(a) && k.sim.nextPowerBonus) { a.bonus.push({ref: 'Power', pct: k.sim.nextPowerBonus}); k.sim.nextPowerBonus = 0; } }); };
M[241104] = (k, P) => { k.aura({stat: 'Save', val: P(0), who: q => q.back, when: () => k.p.onCourt}); };
M[241303] = (k, P) => { k.on('action', a => { if (me(k, a) && a.type === 'receive') k.self('m1', 'Receive', P(0), {max: P(1)}); }); };
M[241614] = (k, P) => { k.self('m1', 'Receive', P(0)); };
M[241711] = (k, P) => { k.self('m1', ['Receive', 'Save'], P(0)); k.on('receiveEnd', e => { if (e.a.actor === k.p && e.quality !== 'BAD') { k.sim.addMorale(P(1)); k.sim.nextPowerBonus = P(2); } }); k.on('preAction', a => { if (isPower(a) && k.sim.nextPowerBonus) { a.bonus.push({ref: 'Power', pct: k.sim.nextPowerBonus}); k.sim.nextPowerBonus = 0; } }); };
M[242513] = (k, P) => { k.self('m1', 'Receive', P(0)); k.on('action', a => { if (me(k, a) && a.type === 'receive') for (const q of k.sim.backRow()) k.buff(q, 'mKomori', 'DefTech', P(1), {max: P(2)}); if (k.p.onCourt && a.type === 'receive' && a.isSkill) { k.sim.heal(a.actor, P(3), 'Memory'); k.buff(a.actor, 'mKomori2', 'PowerQuick', P(4), {dur: {nc: P(5)}, stackless: true}); } }); };
M[242715] = (k, P) => { k.self('m1', 'Receive', P(0)); k.on('receiveEnd', e => { if (e.a.actor === k.p && e.quality !== 'BAD') for (const q of k.sim.players) k.buff(q, 'mAkagi', 'DefTech', P(1), {max: P(2), dur: {turn: P(3)}}); }); };
M[245101] = (k, P) => { k.self('m1', 'Receive', P(0)); k.on('skillStart', a => { if (me(k, a) && a.isUlt) { k.self('m2', 'Reflex', P(1), {max: P(3)}); k.self('m3', 'Spirit', P(2), {max: P(3)}); } }); };
M[245303] = (k, P) => { k.self('m1', 'Receive', P(0)); k.on(HFH.touchEvt(k.sim), a => { if (me(k, a) && HFH.isPerfect(k.sim, a)) k.self('m2', 'Spirit', P(1), {max: P(2)}); }); };
M[245507] = (k, P) => { k.self('m1', 'Receive', P(0)); k.on('preAction', a => { if (me(k, a) && (k.sim.morale > P(1) || k.sim.isAwakened())) a.bonus.push({ref: a.stat, pct: P(2)}); }); };
M[245903] = (k, P) => { k.self('m1', 'Receive', P(0)); k.on('action', a => { if (me(k, a)) k.self('m2', 'Spirit', P(1), {max: P(2)}); }); k.aura({stat: 'Receive', mode: 'flat', val: () => Math.min(P(4), P(3) / 100 * k.p.stat('Save')), who: q => q === k.p}); }; // whole Save stat, capped at 2000 (4.53.1; up to 4.53 the white value)
// ---------------- OP
// 4.63.300 rule opMemTable: buff 250001111-15 lasts 2 rallies (text {1} = 3)
M[250001] = (k, P) => { const T = () => k.sim.cc.opMemTable ? 2 : P(1); k.on('subIn', e => { if (e.p === k.p && e.first) k.self('m1', 'Receive', P(0), {dur: {turn: T()}, stackless: true}); }); k.on('matchStart', () => { if (k.p.onCourt) k.self('m1', 'Receive', P(0), {dur: {turn: T()}, stackless: true}); }); };
// rule m251101Own: every player gets [Grit] for the stamina HE spent himself, not for the sum of the team (buff 251101131-135 and stat 135
// of the captures 12/2026: 54 of 55 stacks come exactly at 20, 40, 60 ... of his own)
M[251101] = (k, P) => { k.self('m1', 'Receive', P(0)); if (k.sim.cc.m251101Own) { const n = q => Math.min(P(4), q.mGritN || 0); k.on('action', () => { if (k.p.onCourt) for (const q of k.sim.players) if (q.onCourt) q.mGritN = Math.floor((q.drained || 0) / P(1)) * P(2); });
  const g = a => { if (!a.mGritDone && isPower(a) && a.actor.specialty.includes('power') && n(a.actor)) { a.mGritDone = true; a.bonus.push({ref: 'Power', pct: P(3) * n(a.actor)}); } }; g.memStay = true; k.on('preAction', g); return; }
  let last = 0; k.on('action', () => { if (!k.p.onCourt) return; const d = (k.sim.drainTotal || 0) - last; const n = Math.floor(d / P(1)); if (n > 0) { last += n * P(1); k.sim.mGrit = Math.min(P(4), (k.sim.mGrit || 0) + n * P(2)); } }); const grit = a => { if (!a.mGritDone && isPower(a) && a.actor.specialty.includes('power') && k.sim.mGrit) { a.mGritDone = true; a.bonus.push({ref: 'Power', pct: P(3) * k.sim.mGrit}); } }; grit.memStay = true; k.on('preAction', grit); };
M[251216] = (k, P) => { k.aura({stat: 'Strength', val: P(0), who: q => q.onCourt && q.specialty.includes('power'), when: () => k.p.onCourt}); };
M[251503] = (k, P) => { k.self('m1', ['Power', 'Block'], P(0)); k.on('preAction', a => { if (me(k, a) && isPower(a) && k.sim.points.us < k.sim.points.opp) a.bonus.push({ref: 'Power', pct: P(1)}); }); };
M[251601] = (k, P) => { k.self('m1', 'Awareness', P(0)); k.aura({stat: 'Strength', val: () => Math.min(P(4), Math.max(0, k.p.sec('Awareness') - P(1)) * P(3) / P(2)), who: q => q === k.p}); };
M[251707] = (k, P) => { k.self('m1', 'Basic', P(0)); k.aura({stat: 'Reflex', val: () => P(1) / 100 * k.sim.morale + (k.sim.isAwakened() ? P(2) : 0), who: q => q === k.p}); };
M[252711] = (k, P) => { k.self('m1', 'Quick', P(0)); k.on('preAction', a => { if (me(k, a) && isSpike(a) && k.p.sec('AtkTech') > P(1)) a.bonus.push({ref: 'Quick', pct: P(2)}); }); };
M[255204] = (k, P) => { k.self('m1', 'Strength', P(0)); k.on('action', a => { if (me(k, a) && isSpike(a) && !k.sim.isAwakened()) k.self('m2', 'Power', P(1), {dur: {nc: P(2)}, stackless: true}); }); };
M[255401] = (k, P) => { k.self('m1', 'Power', P(0)); k.aura({stat: 'AtkTech', val: P(2), who: q => q === k.p && q.stamina < P(1)}); k.on('heal', e => { if (e.p === k.p && e.n > 0) k.self('m2', 'Strength', P(3), {max: P(4)}); }); };
M[255503] = (k, P) => { k.self('m1', 'Strength', P(0)); k.self('m2', 'Awareness', P(1)); k.on('action', a => { if (me(k, a) && isSpike(a)) { k.self('m3', 'Awareness', -P(2), {max: P(4)}); k.self('m4', 'Strength', P(3), {max: P(4)}); } }); };
M[255506] = (k, P) => { k.self('m1', 'Receive', P(0)); k.on('action', a => { if (me(k, a) && a.isUlt) k.self('m2', 'Power', P(1), {max: Math.round(P(2) / P(1))}); if (me(k, a) && isSpike(a) && !a.isUlt) k.sim.removeBuff(k.p, 'm2'); }); };
M[255603] = (k, P) => { k.self('m1', 'Quick', P(0)); k.on('action', a => { if (a.type === 'set') k.self('m2', 'Strength', P(1), {max: P(2), add: me(k, a) ? 1 + P(3) : 1}); }); };
M[256002] = (k, P) => { k.self('m1', 'Power', P(0)); k.aura({stat: 'Receive', val: () => P(2) * sameSchool(k, 7) / P(1), who: q => q === k.p}); };

// ------------- second halves of memories (24.12.2026, seen in captures, all off until the user says yes). The first half stands
// above; each second half has its own switch in HFH.defaultCC. The row numbers are those of the game table (Global and JP alike)
const half = (id, rule, f) => { const first = M[id]; M[id] = (k, P) => { if (first) first(k, P); if (k.sim.cc[rule]) f(k, P, k.sim); }; };
const lasting = f => { f.memStay = true; return f; };   // goes on when the wearer has left the court
const everyTouch = (k, f) => { k.on('action', f); k.on('oppTouch', f); };   // the touches of both sides
const afterPerfect = (k, f) => k.on('receiveEnd', e => { if (e.quality === 'PERFECT') f(e); });   // the free ball too (e.free)
// Kenma (Term-End): after a PERFECT receive his set is PERFECT and gets +{1} % of Set, as often in a rally as it happens (235802121-141)
half(235801, 'm235801Set', (k, P, sim) => {
  let at = -1; afterPerfect(k, () => { at = sim.ncTotal; });
  k.on('preAction', a => { if (me(k, a) && a.type === 'set' && at === sim.ncTotal) { at = -1; HFH.forcePerfect(sim, a); a.bonus.push({ref: 'Set', pct: P(1)}); } });
});
// Lev (SSR): a PERFECT receive adds +{1} % of Quick to his next attack Ult, however late it comes (221311121-131)
half(221311, 'm221311Ult', (k, P, sim) => {
  let ready = false; afterPerfect(k, () => { ready = true; });
  k.on('preAction', a => { if (ready && me(k, a) && isSpike(a) && a.isUlt) { ready = false; a.bonus.push({ref: 'Quick', pct: P(1)}); } });
});
// Yaku (SSR): his own PERFECT receive adds +{2} % of Quick to the next quick attack of the team (241303121-131)
half(241303, 'm241303Quick', (k, P, sim) => {
  let ready = false; afterPerfect(k, e => { if (e.a.actor === k.p) ready = true; });
  k.on('preAction', lasting(a => { if (ready && isQuick(a) && sim.players.includes(a.actor)) { ready = false; a.bonus.push({ref: 'Quick', pct: P(2)}); } }));
});
// Kageyama (Jazz): every player who casts a set Ult gets +{1} % Strength, up to {2} stacks, already for this set (235902131)
half(235902, 'm235902Str', (k, P, sim) => { k.on('preAction', a => { if (a.type === 'set' && a.isUlt && sim.players.includes(a.actor)) k.buff(a.actor, 'mKjStr', 'Strength', P(1), {max: P(2)}); }); });
// Oikawa (UR): a critical serve gives {1} [Attack Tempo], a scoring one {4} more (231201121-131); at {5} stacks everybody on the court
// gets +{6} % Strength and Spirit, up to {7} times. It is ready again only after the S3 of Oikawa (UR) has used stacks up: only that sets the
// mark 12013140 (231201141-151). So without him it comes once a match (captures: 27 bonuses, all 9 later ones of a team after such an S3)
half(231201, 'm231201Tempo', (k, P, sim) => {
  const gain = n => { sim.attackTempo = Math.min(10, (sim.attackTempo || 0) + n); };
  // +{2} % Awareness per stack, one aura for the team: the kits of Oikawa (UR) and (School Festival) have it, Oikawa (Practice) while he is on the court
  if (!sim.attackTempoAura && !sim.players.some(q => q.id === 1201 || q.id === 5501)) {
    sim.attackTempoAura = true; const oiPr = sim.players.find(q => q.id === 1231);
    sim.aura({stat: 'Awareness', val: () => (oiPr && oiPr.onCourt ? 0 : Math.min(P(3), sim.attackTempo || 0) * P(2)), on: q => q.onCourt});
  }
  let armed = true;
  k.on('action', a => { if (me(k, a) && a.type === 'serve' && a.crit) gain(P(1)); });
  k.on('score', e => { if (e.scorer === k.p && e.action && e.action.type === 'serve') gain(P(4)); });
  everyTouch(k, () => { const n = sim.attackTempo || 0; if (!armed && sim.tempoUsed) { armed = true; sim.tempoUsed = false; } if (armed && n >= P(5)) { armed = false; sim.tempoUsed = false; for (const q of sim.court()) k.buff(q, 'mOiUR', ['Strength', 'Spirit'], P(6), {max: P(7)}); } });
});
// Nishinoya (After-School): from his {5}nd Ult of a rally on every touch gives him {6} stamina and his next Ult +{7} % DEF Technique (245101126-141).
// It ends at the first net crossing (buff Time 6, TimeValue 1, captures 4 of 4); the skill text says two
half(245101, 'm245101Two', (k, P, sim) => {
  let n = 0, next = false; k.on('turnStart', () => { n = 0; });
  k.on('skillStart', a => { if (!me(k, a) || !a.isUlt) return; n++; if (next) { next = false; k.self('mNoTech', 'DefTech', P(7), {dur: {nc: 1}, replace: true}); } });
  everyTouch(k, () => { if (n >= P(5)) { sim.heal(k.p, P(6), 'Memory'); next = true; } });
});
// Kenma (Sakura): a block or receive skill against a critical touch gives that player a stack, +{2} % Reflex each, up to {3}; the third
// is used up at once for +{6} % Reflex on this touch (235003320-421). Lent for the whole match
half(235003, 'm235003Pers', (k, P, sim) => {
  let lent = false; k.on('turnStart', () => { lent = true; });
  k.on('preAction', lasting(a => {
    if (!lent || (a.type !== 'block' && a.type !== 'receive') || !a.isSkill || !(a.opp && a.opp.crit) || !sim.players.includes(a.actor)) return;
    const q = a.actor, s = Math.min(P(3), (q.st.mPers || 0) + P(1));   // 10 of 10: two stacks before the touch that uses them up
    if (s >= P(4)) { q.st.mPers = 0; sim.removeBuff(q, 'mPers'); k.buff(q, 'mPersNow', 'Reflex', P(6), {dur: {nc: P(7)}, replace: true}); }
    else { q.st.mPers = s; k.buff(q, 'mPers', 'Reflex', P(2) * s, {replace: true}); }
  }));
});
// Akaashi (Blazing Beach): Bokuto in his [Fired Up] state has +{2} % base stats; when it ends everybody gets +{3} % Reflex for {4} net crossings (235202211-226)
half(235202, 'm235202Fire', (k, P, sim) => {
  const hot = q => (q.id === 5201 || q.id === 1704) && q.onCourt && q.st.firedUp === true; let was = false;
  k.aura({stat: 'Basic', val: P(2), who: hot, when: () => k.p.onCourt && sim.isAwakened()});
  const end = () => { if (was) { was = false; for (const q of sim.players) k.buff(q, 'mAkReflex', 'Reflex', P(3), {dur: {nc: P(4)}, replace: true}); } };
  everyTouch(k, () => { const on = sim.isAwakened() && sim.players.some(hot); if (on) was = true; else end(); });
});
// Atsumu (UR): players with Awareness and Reflex both below {1} % have +{2} % ATK and DEF Technique (232707126-131; the text says "or")
half(232707, 'm232707Low', (k, P, sim) => { for (const stat of ['AtkTech', 'DefTech']) k.aura({stat, val: P(2), who: q => q.onCourt && q.sec('Awareness') < P(1) && q.sec('Reflex') < P(1), when: () => k.p.onCourt}); });
// Hirugami (UR): a block of the team with [Immovable Block] gives everybody +{3} % DEF Technique and him another {4} %, {5} net crossings, up to {6} times (222606131-161)
half(222606, 'm222606Wall', (k, P, sim) => {
  let at = -1;
  k.on('preAction', a => { if (a.type !== 'block' || at === sim.ncTotal || !sim.immovable || !(sim.immovable() >= 1)) return; at = sim.ncTotal;
    for (const q of sim.court()) k.buff(q, 'mHiWall', 'DefTech', P(3), {max: P(6), dur: {nc: P(5)}}); k.self('mHiWall2', 'DefTech', P(4), {max: P(6), dur: {nc: P(5)}}); });
});
// Kita (Fireworks Festival): at the team's serve every player with a debuff gets a mark for this rally; his next touch after the serve turns
// it into +{1} % of the matching stat, which lasts two net crossings (215304121-131; captures: 0 of 4 on the serve itself, 15 of 15 on the next touch)
half(215304, 'm215304Next', (k, P, sim) => {
  k.on('preAction', a => { if (a.type === 'serve' && sim.players.includes(a.actor)) for (const q of sim.court()) if (sim.hasDebuff(q)) q.st.mKita = sim.rally; });
  k.on('preAction', lasting(a => { const q = a.actor; if (a.type !== 'serve' && q && q.st && q.st.mKita === sim.rally) { q.st.mKita = -1; k.pb(q, 'mKita', P(1), {dur: {nc: 2}, stackless: true}); } }));
});
// Suna (Fireworks Festival): starting a rally with a debuff gives +{0} % Block for the match, every debuff stack lost +{1} % Quick, up to {2} (225305111-121).
// A debuff on two stats is one debuff (e.m; captures: 9 of 9)
half(225305, 'm225305Debuff', (k, P, sim) => {
  k.on('turnStart', () => { if (sim.hasDebuff(k.p)) k.self('m1', 'Block', P(0), {replace: true}); });
  k.on('debuffLost', e => { if (e.p === k.p) k.self('m2', 'Quick', P(1), {max: P(2), add: e.m}); });
});

// ---------------- SR memories with a condition, so far read only from their text without it. Each has its own rule m<id> (cc), all seen in captures.
const SR = HFH.MEMS_SR = {};
const nextSpike = (k, pct) => { let on = false; return {set() { on = true; }, init() { k.on('preAction', a => { if (on && isSpike(a) && k.sim.players.includes(a.actor)) { on = false; a.bonus.push({ref: a.stat, pct}); } }); k.on('turnStart', () => { on = false; }); }}; };
SR[210004] = (k, P) => { k.self('m1', 'Awareness', P(0)); k.on('action', a => { if (me(k, a) && a.crit) k.self('m2', 'Strength', P(1), {max: P(2)}); }); };
SR[230002] = (k, P) => { k.self('m1', 'Serve', P(0)); if (k.p.specialty.includes('quick')) k.self('m2', 'Serve', P(1)); };
SR[240004] = (k, P) => { const n = nextSpike(k, P(0)); n.init(); k.on('receiveEnd', e => { if (me(k, e.a) && e.quality !== 'BAD') n.set(); }); };
SR[250002] = (k, P) => { k.self('m1', 'Serve', P(0)); k.on('preAction', a => { if (me(k, a) && a.type === 'serve') (a.critBonus = a.critBonus || []).push({ref: 'Serve', pct: P(1)}); }); };
SR[250004] = (k, P) => { const n = nextSpike(k, P(0)); n.init(); k.on('receiveEnd', e => { if (me(k, e.a)) n.set(); }); };
})(typeof window !== 'undefined' ? window : globalThis);
