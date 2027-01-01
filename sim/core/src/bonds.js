/* HFH Simulator – bond effects. A bond starts when all members are in the starting line-up (7 incl. libero) or later stand on the
   court together, and it works only while all of them are on the court (support.js, HFH.applyBonds). */
(function (root) {
'use strict';
const HFH = root.HFH, B = HFH.BONDS;
const isSpike = HFH.isSpike, isPower = HFH.isPower, isQuick = HFH.isQuick;
const by = (sim, id) => sim.byId[id];
const allOn = (sim, ids) => ids.every(id => by(sim, id) && by(sim, id).onCourt);
// a member of bond b by a part of his name ("YAKU"), so the code needs no ids
const mem = (sim, b, frag) => { const id = b.chars.find(i => { const c = HFH.DATA.charById[i]; return c && c.name.includes(frag); }); return id ? by(sim, id) : null; };
const statUp = (sim, q, key, stat, v) => { if (q) sim.addBuff(q, key, stat, v); };

// generic combo: setter X sets, spiker Y performs a special spike
function combo(sim, setterId, spikerId, pct, sub, extra) {
  const y = by(sim, spikerId), x = by(sim, setterId); if (!x || !y) return;
  const s = new HFH.Skill(y, Object.assign({slot: 'BOND', name: extra && extra.name || 'Kombo', type: 'spike', sub: sub || 'power', pct: () => pct, cd: (extra && extra.cd) || 12, ult: true,
    cond: () => sim.curSetter === x && x.onCourt, prio: 5}, extra || {}));
  y.skills.push(s); return s;
}
HFH.combo = combo;
function comboB(sim, b, pct, sub, extra) {
  const mem = b.chars.map(id => by(sim, id)).filter(Boolean); if (mem.length < 2) return null;
  const setter = mem.find(q => q.role === 'S') || mem[0]; const spiker = mem.find(q => q !== setter);
  return combo(sim, setter.id, spiker.id, pct, sub, extra);
}

B[1213] = (sim, P) => { // Winter Sports
  // rule wsBondStay: once started it works on with a member behind the libero or on the bench (table skill 112131111 has no
  // ComeOnPlayer condition; captures 31 of 31 and 8 of 8)
  const s = sim.cc.wsBondStay ? sim.always : sim;
  s.aura({stat: 'Basic', val: P(1), on: q => sim.counter});
  // JP update of 26.11.2026: also Aran and Sugawara (Winter Sports); 4.63.323: in Global only Korai and Hirugami (row 112131121)
  const more = sim.cc.glWinterBond && !sim.debJp ? [5701, 5702] : [5701, 5702, 5703, 5704];
  s.aura({stat: 'Basic', val: P(2), on: q => sim.counter && more.includes(q.id)});
};
B[1184] = (sim, P) => { // School Festival (Iwaizumi/Oikawa/Ushijima)
  const oi = by(sim, 5501);
  // "Oikawa and all players in the [Inspired] state recover" (up to 4.56 only the player at the ball and Oikawa). Like the
  // rest of the bond it works only while all three stand on the court. From 4.57 to 4.63.156 the stamina part kept working
  // after one of them left (a showcase on the JP server, 06.11.2026). The test video "Uhsijima or Tanaka" (14.11.2026, two CC
  // matches, Ushijima or Tanaka (SSR) on position 2, subbed out after rally 1) shows it does not: in rally 1 Korai got an
  // extra "Stamina +5" and "+2" with Ushijima on the court, after the substitution the green numbers were the same in both
  // matches and Korai's stamina only fell inside a rally
  sim.on('action', a => { if (!a.actor.st.inspired) return; for (const q of sim.court()) if (q.st.inspired || q === oi) sim.heal(q, P(0), 'School Festival'); });
  // at the start of each rally: +P(2) % Strength and Spirit for everybody per [School Festival] player on the court (all
  // School Festival versions), up to P(3) %, for that rally. the test video 03.11.2026: "Strength&Spirit Stat Up – Source: Player
  // Bond – Increases Strength and Spirit by 12% – 1 Scoring Turn(s)" with the three on the court (5 stars: 3 x 4 %); up to 4.44
  // the simulator stacked it every rally up to 24 % for the whole match
  const SF = [5501, 5502, 5503, 5505, 5506, 5507];
  sim.on('turnStart', () => {
    const v = Math.min(P(3), P(2) * sim.court().filter(q => SF.includes(q.id)).length);
    for (const q of sim.players) sim.addBuff(q, 'bSF', ['Strength', 'Spirit'], v, {dur: {turn: 1}, replace: true});
  });
};
B[1185] = (sim, P) => { // Perfect Chemistry (SF)
  const s = combo(sim, 5501, 5502, P(0), 'power', {name: 'Perfect Chemistry'});
  if (s) s.after = () => { const iw = by(sim, 5502); iw.st.inspired = true; iw.st.inspBond = !!sim.cc.pcInspStay; };   // rule pcInspStay: buff 111851121 has no end
};
B[1019] = (sim, P, b) => {
  const s = comboB(sim, b, P(0), 'power', {name: 'Perfect Chemistry'}); if (s) s.after = () => { sim.attackTempo = Math.min(99, (sim.attackTempo || 0) + P(1)); };
  // each stack +P(2) % Awareness for your side, up to P(3) stacks (Oikawa (School Festival)'s kit has its own; this Oikawa has none, unless
  // he counts the stacks of the whole team: sim.tempoOne, K[1201])
  if (!by(sim, 5501)) sim.aura({stat: 'Awareness', val: () => (sim.tempoOne ? 0 : Math.min(P(3), sim.attackTempo || 0) * P(2)), on: q => q.onCourt});
};
B[1197] = (sim, P) => { // Long-standing Rivals
  const oi = by(sim, 5501), us = by(sim, 5503);
  sim.aura({stat: 'Set', val: P(0), on: q => q === oi && us.st.inspired}); sim.aura({stat: 'Serve', val: P(0), on: q => q === oi && us.st.inspired});
  sim.on('action', a => { if (a.actor === us && isSpike(a) && sim.curSetter === oi && (sim.attackTempo || 0) < P(3)) sim.attackTempo = Math.min(P(3), (sim.attackTempo || 0) + P(1)); }); // up to {3} stacks from this bond
};
B[1177] = (sim, P) => { // Fireworks Festival (Tsukishima/Kuroo)
  sim.aura({stat: 'Basic', val: P(0), on: () => true});
  sim.on('turnEnd', () => { if (sim.opp.debuffs.some(d => d.key === 'bFFen')) sim.oppDebuff('front', 'bFFen2', P(4) + 1); sim.oppDebuff('front', 'bFFen', P(2) + 1); });
};
B[1182] = (sim, P) => { // Simulated Junior Training Teammate
  sim.aura({stat: 'Block', val: P(0), on: q => q.onCourt && HFH.hasBlockSkill(q)});
  // 4.63.250 (skill 111821111 of the JP tables): the Block bonus is a round buff (111821111, Time 3) and ends with the bond; the
  // [BLOCK SYSTEM] cooldown cut (111821116) and the waiting buff for the serve [Enrage] (111821117) are match buffs (Time 2), which
  // Garena does not take away when a member leaves -> sim.always
  const ts = by(sim, 5301); const bs = ts && ts.skills.find(s => s.slot === 'S2'); if (bs) sim.always.addCdMod(bs, -P(1), 'Bond');
  sim.always.on('action', a => { if (a.type === 'serve' && a.isSkill) sim.oppDebuff('back', 'bSJen', P(3)); });
};
B[1178] = (sim, P) => { // Sports Festival
  sim.on('action', a => { sim.drain(a.actor, P(0)); sim.addBuff(a.actor, 'bSpF', 'Basic', P(1), {dur: {nc: P(2)}, stackless: true}); if (a.type === 'block') sim.addBuff(a.actor, 'bSpFb', 'Block', P(3), {dur: {nc: P(4)}, stackless: true}); });
};
B[1183] = (sim, P) => { // New Iron Wall (Blazing Beach version)
  sim.on('blockEnd', e => { if (e.multi >= 2) for (const q of sim.frontRow()) sim.addBuff(q, 'bNIW', 'DefTech', P(1), {dur: {turn: P(2)}, stackless: true}); });
};
B[1239] = (sim, P) => { // New Iron Wall (After-School version)
  const ids = [5103, 5104, 5402]; let used = false;
  for (const id of ids) { const q = by(sim, id); if (q) sim.addPB(q, 'bNIW2', P(0), {filter: a => a.type === 'block', ref: 'Block'}); }
  sim.on('action', () => {
    if (used) return; const sk = ids.map(id => by(sim, id)).filter(Boolean).flatMap(q => q.skills.filter(s => s.type === 'block'));
    if (sk.length && sk.every(s => s.cdLeft > 0)) { used = true; for (const s of sk) sim.reduceCd(s, P(2)); }
  });
};
B[1238] = (sim, P) => { // After-School (Aone AS + Futakuchi AS)
  const ao = by(sim, 5103), fu = by(sim, 5104);
  sim.on('skillStart', a => {
    if (!a.isUlt) return;
    if (a.actor === ao) for (const q of [ao, fu]) sim.addBuff(q, 'bASd', 'Block', P(1), {max: P(2)});
    if (a.actor === fu) for (const q of [ao, fu]) sim.addBuff(q, 'bASa', ['Strength', 'Spirit'], P(4), {max: P(5)});
  });
};
B[1153] = (sim, P) => { // After-School (Nishinoya AS + Sugawara AS)
  const no = by(sim, 5101), su = by(sim, 5102);
  sim.addBuff(no, 'bAS1', 'Reflex', P(0));
  sim.aura({stat: 'Reflex', val: P(2), on: q => q === no && su.onCourt && no.stamina < P(1)});
};
B[1143] = (sim, P) => { // Junior High Friends (UR Hirugami + UR Korai)
  const ko = by(sim, 2605); if (ko) sim.addBuff(ko, 'bJHF', 'Basic', P(0));
  sim.aura({stat: 'Block', val: P(1), on: q => q.front});
};
B[1171] = (sim, P) => { // Brain and Control Tower (Kenma Sakura + Kuroo FF)
  const s = combo(sim, 5003, 5302, P(0), 'quick', {name: 'Brain & Control Tower'});
  if (s) { s.before = a => { a.forceCrit = true; }; s.after = () => { for (const q of sim.players) sim.addBuff(q, 'bBCT', 'AtkTech', P(1), {stackless: true}); }; }
};
B[1031] = (sim, P, b) => { comboB(sim, b, P(0), 'quick', {name: 'Brain & Control Tower'}); };
B[1176] = (sim, P) => { // Sun and Moon (Hinata Sakura + Tsukishima FF)
  sim.on('action', a => { if (a.type === 'set') for (const q of sim.court()) sim.addBuff(q, 'bSM', 'Awareness', P(0), {dur: {nc: P(1)}, stackless: true}); });
  const hi = by(sim, 5001), ts = by(sim, 5301), ss = hi && hi.skills.find(x => x.slot === 'S4');
  sim.on('action', a => { if (a.actor !== hi || !isSpike(a) || !a.crit) return; if (ss) sim.reduceCd(ss, P(2)); if (ts) sim.addBuff(ts, 'bSMt', 'Awareness', Math.min(P(4), P(3) / 100 * hi.sec('Awareness')), {dur: {nc: P(5)}, replace: true, stackless: true}); });
};
B[1225] = (sim, P) => { // Sakura (Yamamoto + Tanaka)
  for (const id of [5004, 5005]) { const q = by(sim, id); if (q) { sim.addBuff(q, 'bSak', 'Power', P(0), {mode: 'flat'}); sim.addBuff(q, 'bSak2', 'Receive', P(0), {mode: 'flat'}); } }
  sim.on('action', a => { if (sim.oppHasDebuff('any')) for (const id of [5004, 5005]) { const q = by(sim, id); if (q) sim.addBuff(q, 'bSak3', ['AtkTech', 'DefTech'], P(1), {max: P(2) / P(1)}); } });
};
B[1228] = (sim, P) => { // Jazz
  const give = n => {
    for (const q of sim.players) sim.addBuff(q, 'bJazz', ['Quick', 'Set'], P(1) * n, {replace: true, stackless: true});
    // "Quick Attack-tagged players plus YU NISHINOYA (Jazz) gain an additional P(2) % Set stat" (per Jazz player, like the first part)
    for (const q of sim.players) if (q.specialty.includes('quick') || q.id === 5903) sim.addBuff(q, 'bJazz2', 'Set', P(2) * n, {replace: true, stackless: true});
  };
  const count = () => sim.court().filter(q => [5901, 5902, 5903].includes(q.id)).length;
  // rule jazzHinata: the mark 112281131 lasts one rally and is set by every Jazz player on the court; the bonus for the team is
  // only in Hinata's bond list (round start, on the court). So it follows Hinata: counted anew at every round start while he is
  // on the court, also when Kageyama or Nishinoya is not, and gone in a round he starts off the court or behind the libero.
  // Nishinoya's own list gives him the extra Set: he keeps it for the Jazz players on the court while he is on the court himself
  // (captures: 10 % with two players in 111 of 111 rallies with Hinata behind the libero).
  // With bonds that work from the bench (benchBonds) and with the rule off: as up to 4.63.325.
  if (sim.cc.jazzHinata === false || sim.cc.benchBonds) { sim.on('turnStart', () => give(count())); return; }
  const hi = by(sim, 5901), ny = by(sim, 5903);
  sim.always.on('turnStart', () => {
    if (hi && hi.onCourt) { give(count()); return; }
    for (const q of sim.players) { sim.removeBuff(q, 'bJazz'); sim.removeBuff(q, 'bJazz2'); }
    if (ny && ny.onCourt) sim.addBuff(ny, 'bJazz2', 'Set', P(2) * count(), {replace: true, stackless: true});
  });
};
B[1233] = (sim, P) => { const s = combo(sim, 5902, 5901, P(0), 'quick', {name: 'Freak Quick (Jazz)'}); if (s) { s.before = a => { a.forceCrit = true; a.extra.ignoreBlock = true; }; } };
B[1001] = (sim, P, b) => { const s = comboB(sim, b, P(0), 'quick', {name: 'Freak Quick'}); if (s) s.before = a => { sim.addBuff(a.actor, 'bFQ', 'Awareness', P(1), {dur: {touch: 1}, stackless: true}); a.extra.ignoreBlock = true; a.critStr = (a.critStr || 0) + Math.min(P(3), P(2) / 100 * a.actor.sec('Awareness')); }; };
B[1215] = (sim, P) => { // Term-End
  sim.aura({stat: 'Awareness', val: P(0), on: () => true}); sim.aura({stat: 'Reflex', val: P(0), on: () => true});
  let st = 0; sim.on('receiveEnd', e => { if (e.quality === 'PERFECT') st = Math.min(P(3), st + 1); });
  // rule teStay: the stacks are team buffs 111215121/122, and the table takes them away only when a
  // member COMES ONTO the court (skill 111215131, ToPosition 4), not when one leaves; new stacks need both on the court
  const s = sim.cc.teStay ? sim.always : sim;
  s.on('preAction', a => { if (a.type === 'receive') a.bonus.push({ref: 'Receive', pct: P(1) * st}); if (isSpike(a)) a.bonus.push({ref: a.stat, pct: P(2) * st}); });
  sim.always.on('preAction', a => { if (!sim.flow('teLevRec') || a.type !== 'receive' || !a.actor || !sim.players.includes(a.actor)) return; if (![5801, 5802].every(id => sim.players.some(q => q.id === id && q.onCourt))) return; const bq = sim.specActive('block') || sim.specActive('quick'); if (a.actor.skills.some(x => x.type === 'spike' && (x.sub === 'quick' || (x.alsoSub === 'quick' && bq)))) a.bonus.push({ref: 'Receive', pct: P(4) - 100}); });
};
B[1216] = (sim, P) => { // Grit and Competitive: when Yamamoto gains [Gritty Spirit], Kenma (Term-End) gains {1} stack(s), each +{2} % Basic Stats, up to {3}
  const y = by(sim, 5005), ke = by(sim, 5801); if (y) sim.addBuff(y, 'bGC', 'Receive', P(0), {mode: 'flat'});
  if (y && ke) y.st.onGrit = () => sim.addBuff(ke, 'bGCke', 'Basic', P(2), {max: P(3), add: P(1)});
};
B[1210] = (sim, P) => { // Winter Break
  const at = by(sim, 5602), os = by(sim, 5603);
  sim.aura({stat: 'Strength', val: P(0), on: q => (q === at || q === os) && at.onCourt && os.onCourt && at.front !== os.front});
  sim.on('turnStart', () => { const n = sim.court().filter(q => [5601, 5602, 5603].includes(q.id)).length; for (const q of sim.players) { sim.addBuff(q, 'bWB:AtkTech', 'AtkTech', Math.min(P(7), P(5) * Math.floor(n / P(4))), {replace: true, stackless: true}); sim.addBuff(q, 'bWB:DefTech', 'DefTech', Math.min(P(7), P(6) * Math.floor(n / P(4))), {replace: true, stackless: true}); } });
  // Tendo (4.63.124, from the 4.64.0 report): at the end of each turn his Awareness drops to {1} % and he gains {2} % DEF
  // Technique (up to {3} stacks); his first ball touch of each turn is always critical
  const te = by(sim, 5601); if (!te) return;
  sim.on('turnEnd', () => {
    sim.removeBuff(te, 'bWBaw'); const aw = te.sec('Awareness');
    if (aw > P(1)) sim.addBuff(te, 'bWBaw', 'Awareness', -(aw - P(1)), {replace: true, stackless: true});
    sim.addBuff(te, 'bWBdt', 'DefTech', P(2), {max: P(3)});
  });
  let touched = -1;
  sim.on('preAction', a => { if (a.actor === te && touched !== sim.rally) { touched = sim.rally; a.forceCrit = true; } });
};
B[1204] = (sim, P) => { // Strongest Twins (Winter Break)
  const at = by(sim, 5602), os = by(sim, 5603); let sa = 0, so = 0;
  // at kick-off Osamu has {0} stack(s) of [Flexible Adaptation] (Atsumu WB S1: ATK/DEF Technique, lasting its turns)
  sim.on('matchStart', () => { if (!os || !at) return; sim.addBuff(os, 'amFA', 'AtkTech', at.P('S1', 3), {dur: {turn: at.P('S1', 5)}, max: P(0), add: P(0)}); sim.addBuff(os, 'amFA2', 'DefTech', at.P('S1', 4), {dur: {turn: at.P('S1', 5)}, max: P(0), add: P(0)}); });
  sim.on('action', a => { if (a.type === 'set') { if (a.actor === at) sa++; if (a.actor === os) so++; if (sa >= P(1) && so >= P(1)) { for (const q of sim.players) { sim.addBuff(q, 'bSHT:AtkTech', 'AtkTech', P(2), {dur: {turn: P(4)}, stackless: true}); sim.addBuff(q, 'bSHT:DefTech', 'DefTech', P(3), {dur: {turn: P(4)}, stackless: true}); } } } });
};
B[1131] = (sim, P, b) => {
  const s = comboB(sim, b, P(0), 'quick', {name: 'Twin Quick'}); if (!s) return;
  const tw = b.chars.map(id => by(sim, id)).filter(Boolean);
  s.before = a => { a.extra.ignoreBlock = true; };
  s.after = () => { for (const q of tw) sim.addBuff(q, 'bTwin', 'AtkTech', P(1), {stackless: true}); };
  sim.on('subOut', e => { if (tw.includes(e.p)) for (const q of tw) sim.removeBuff(q, 'bTwin'); });
};
B[1135] = (sim, P) => {
  const os = by(sim, 2711), at = by(sim, 2707), ki = by(sim, 2701);
  if (os) sim.addBuff(os, 'bCC', 'AtkTech', P(0)); if (ki) sim.addBuff(ki, 'bCC2', 'Basic', P(1));
  // the stacks have no other source in the simulator, so they stay at their start value
  if (at) sim.addBuff(at, 'bCCp', 'Set', Math.min(P(4), P(2)) * P(3)); if (ki) sim.addBuff(ki, 'bCCr', 'Receive', Math.min(P(7), P(5)) * P(6));
  let first = true; sim.on('preAction', a => { if (first && a.actor === os && isSpike(a)) { first = false; a.bonus.push({ref: 'Quick', pct: P(8)}); } });
};
B[1144] = (sim, P) => { // Sakura: Kenma starts with {0} stacks of [Fortified], up to {1}; each stack: Kenma +{2} % Awareness, Hinata (Sakura) +{3} % Quick ATK on a critical spike
  const ke = by(sim, 5003), hi = by(sim, 5001); if (!ke) return;
  sim.keFortMax = P(1);
  sim.on('matchStart', () => { if (ke.st.fort) ke.st.fort(P(0)); else sim.keFort = Math.min(P(1), (sim.keFort || 0) + P(0)); });
  // 4.63.250: the [Fortified] stacks are buff 111441131 (Time 2, for the match), given at the start; Garena does not take them away
  // when a bond member leaves, so their Awareness keeps counting (sim.always: not switched off with the bond)
  sim.always.aura({stat: 'Awareness', val: () => (sim.keFort || 0) * P(2), on: q => q === ke});
  if (hi) sim.on('preAction', a => { if (a.actor === hi && isSpike(a) && sim.keFort) (a.critBonus = a.critBonus || []).push({ref: 'Quick', pct: sim.keFort * P(3) * a.pct / 100}); });
};
B[1145] = (sim, P) => { // The Freak Quick (Sakura): a Receive skill uses {0} of Kageyama's [Competitive Spirit] stacks for +{1} % Reflex;
  // Hinata (Sakura) gets +{2} % more and gives Kageyama {3} stack(s) back; Hinata's Ultimate gives Kageyama {4} stack(s)
  const hi = by(sim, 5001), kg = by(sim, 1109); if (!kg) return;
  const use = n => (kg.st.useCS ? kg.st.useCS(n) : true), add = n => { if (kg.st.addCS) kg.st.addCS(n); };
  sim.on('preAction', a => {
    if (a.type !== 'receive' || !a.isSkill || !use(P(0))) return;
    sim.addBuff(a.actor, 'bFQS', 'Reflex', P(1) + (a.actor === hi ? P(2) : 0), {dur: {touch: 1}, stackless: true, replace: true});
    if (a.actor === hi) add(P(3));
  });
  if (hi) sim.on('ult', a => { if (a.actor === hi) add(P(4)); });
};
B[1157] = (sim, P) => { // Karasuno's Prodigies: Noya's Ultimate gives Kageyama {2} [Competitive Spirit]; a PERFECT one: next spike +{3} %
  const no = by(sim, 5101), kg = by(sim, 1109); if (!no) return;
  sim.addBuff(no, 'bKP', 'Receive', P(0)); sim.addBuff(no, 'bKP2', 'Reflex', P(1));
  sim.on('ult', a => { if (a.actor === no && kg && kg.st.addCS) kg.st.addCS(P(2)); });
  sim.on('receiveEnd', e => { if (e.a && e.a.actor === no && e.a.isUlt && e.quality === 'PERFECT') sim.nextSpikeBonus = (sim.nextSpikeBonus || 0) + P(3); });
};
B[1160] = (sim, P) => {
  sim.on('turnStart', () => sim.addMorale(P(2)));
  sim.on('blockStart', c => { if (sim.isAwakened() && c.multi >= 2) for (const q of c.blockers) sim.addBuff(q, 'bBB1', 'Reflex', P(0), {dur: {nc: P(1)}, replace: true, stackless: true}); });
};
B[1163] = (sim, P) => { const ak = by(sim, 5202), bo = by(sim, 5201); if (ak) sim.addBuff(ak, 'bMA', 'Set', P(0)); sim.aura({stat: 'Power', val: P(1), on: q => q === bo && sim.isAwakened()}); sim.aura({stat: 'Set', val: P(2), on: q => q === ak && sim.isAwakened()}); };
B[1122] = (sim, P, b) => {
  const s = comboB(sim, b, P(0), 'power', {name: 'Miracle Ace'}); if (!s) return;
  s.before = a => { if (a.actor.st.exitDown) a.actor.st.exitDown(); sim.addBuff(a.actor, 'bMA2', 'Power', P(1), {dur: {touch: 1}, stackless: true}); };
  s.after = () => sim.addMorale(P(2));
};
B[1166] = (sim, P) => { const sa = by(sim, 2510), ko = by(sim, 2513); if (sa) sim.addBuff(sa, 'bTS', 'Power', P(0)); if (ko) sim.addBuff(ko, 'bTL', 'Receive', P(1)); sim.on('preAction', a => { if (a.type === 'receive') a.bonus.push({ref: 'Receive', pct: P(2)}); }); };
B[1242] = (sim, P, b) => {
  const s = comboB(sim, b, P(0), 'power', {name: 'Undisputed Ace'}); if (!s) return;
  let aw = false; s.before = a => { if (!(sim.D && sim.D.oldUS)) a.forceCrit = true;   /* JP update of 26.11.2026: the bond spike is always critical (not in Global) */ aw = sim.isAwakened(); if (aw) sim.addBuff(a.actor, 'bUA', 'Power', P(1), {dur: {nc: P(2)}, replace: true, stackless: true}); };
  s.after = () => { if (aw) sim.exitAwakening(); };
};
// 4.63.300 rule uaBondGl: with the Global tables (sim.D.glTab) the bond's buff 111041121 raises Awareness (ModifyTarget 9) for 2 net crossings; JP: Strength
B[1104] = (sim, P, b) => { const s = comboB(sim, b, P(0), 'power', {name: 'Undisputed Ace'}); if (s) s.before = a => { if (sim.cc.uaBondGl && sim.D && sim.D.glTab) sim.addBuff(a.actor, 'bUAaw', 'Awareness', P(1), {dur: {nc: 2}, replace: true, stackless: true}); else a.critStr = (a.critStr || 0) + P(1); }; };
B[1241] = (sim, P) => { // Blazing Beach
  // rule bbBondOne: the round end counts the stacks of the team mark 112411131, which every Blazing Beach player sets but which does
  // not stack: {1} morale, not {1} per player. The skill belongs to Ushijima, who has to be on the court; the others do not matter.
  const us = by(sim, 5204);
  if (sim.cc.bbBondOne) sim.always.on('turnEnd', () => { if (us && us.onCourt) sim.addMorale(Math.min(P(2), P(1))); });
  else sim.on('turnEnd', () => sim.addMorale(Math.min(P(2), P(1) * sim.court().filter(q => [5204, 5205, 5206].includes(q.id)).length)));
  sim.on('awaken', () => { for (const q of sim.players) sim.addBuff(q, 'bBB2', ['AtkTech', 'DefTech'], P(3), {dur: {turn: P(4) + (sim.cc.bbBondTurns ? 0 : 1)}, stackless: true}); });   // 4.63.300 rule bbBondTurns: 3 rallies as buff 112411121-25
};
B[1244] = (sim, P) => {
  const ki = by(sim, 5304), su = by(sim, 5305); if (ki) sim.addBuff(ki, 'bFF1', 'Receive', P(0), {mode: 'flat'}); if (su) sim.addBuff(su, 'bFF2', 'Quick', P(1), {mode: 'flat'});
  let done = false; sim.on('turnStart', () => { done = false; });
  sim.on('skillStart', a => { if (!done && a.isUlt) { done = true; sim.addDebuff(a.actor, 'kiTr', ['Awareness', 'Reflex'], -P(3), {max: P(4), add: P(2)}); } });
};
B[1250] = (sim, P) => { const ya = by(sim, 5303), te = by(sim, 5306); if (ya) sim.addBuff(ya, 'bFF3', 'Save', P(0), {mode: 'flat'}); if (te) te.skills.push(new HFH.Skill(te, {slot: 'BOND', name: 'Bond Receive', type: 'receive', pct: () => P(1), cd: P(2)})); };
B[1254] = (sim, P) => { // School Festival (Bokuto/Konoha/Komi)
  const bo = by(sim, 5505);
  // "other [School Festival] players" are all School Festival versions, the old trio too (Oikawa, Iwaizumi, Ushijima; up to
  // 4.63.3 only Konoha and Komi)
  const SF = [5501, 5502, 5503, 5506, 5507];
  sim.on('action', a => {
    if (a.actor === bo && isSpike(a) && sim.isAwakened()) for (const q of sim.players) if (SF.includes(q.id)) sim.addBuff(q, 'bSF2', 'Basic', P(0), {dur: {turn: 1}, stackless: true});
    // rule sfBondNext: "during his next spike": that spike still counts with all stacks, then all of them are gone (skill 112541123)
    if (sim.cc.sfBondNext && a.actor === bo && isSpike(a)) sim.removeBuff(bo, 'bSF3');
    if (SF.includes(a.actor.id) && a.isUlt && bo) { sim.heal(bo, P(2), 'Bond'); sim.addBuff(bo, 'bSF3', 'Power', P(3), {max: P(4) / P(3)}); }
  });
};
B[1259] = (sim, P) => { // Halloween (Tsukishima + Yamaguchi): in the round of SIGNATURE WEAPON Tsukishima's Block +P(0) and his first block keeps the point
  const ts = by(sim, 6101), ya = by(sim, 6102), uw = ya && ya.skills.find(x => x.slot === 'S4'); if (!ts || !uw) return;
  sim.on('action', a => { if (a.skill === uw) { sim.addBuff(ts, 'bHw', 'Block', P(0), {mode: 'flat', dur: {turn: 1}, stackless: true}); ts.st.hwSafe = true; sim.oppDebuff('back', 'bHwRecv', P(2) * 2 + 1); } }); // the receiver's Basic Stats -{1} % (the opponent has no stats: a debuff marker)
  sim.on('turnEnd', () => { ts.st.hwSafe = false; });
};
B[1263] = (sim, P) => {
  const hi = by(sim, 5901), ts = by(sim, 6101);
  const eq = hi && hi.skills.find(s => s.slot === 'S4'); if (eq) sim.addCdMod(eq, -P(0), 'Bond');
  if (hi) sim.on('turnEnd', () => { if (hi.st.addYearning) hi.st.addYearning(P(1)); });
  if (ts) { sim.addBuff(ts, 'bSM2', 'Block', P(2), {mode: 'flat'}); const rib = ts.skills.find(s => s.slot === 'S4'); if (rib) sim.addCdMod(rib, -P(4), 'Bond'); const hh = ts.skills.find(s => s.slot === 'S2'); if (hh) sim.addCdMod(hh, P(3), 'Bond'); }
};
B[1251] = (sim, P) => { // School Flag (Kuroo + Daichi): the smaller of Fly and MAINTAIN is raised to P(0) / P(1) stacks
  const ku = by(sim, 6001), da = by(sim, 6002); if (!ku || !da) return;
  sim.on('turnStart', () => {
    // both are counted again at the start of every round (kits_jp2.js); the one with fewer stacks goes up to four
    const f = da.st.fly ? da.st.fly() : sim.stacks(da, 'dfFly'), m = sim.stacks(ku, 'kfMAINTAIN');
    if (m > f && f < P(0) && da.st.addFly) da.st.addFly(P(0) - f);
    else if (f > m && m < P(1) && ku.st.giveMaintain) ku.st.giveMaintain(P(1) - m);
  });
};
B[1187] = (sim, P) => { // The King and The Great King: who uses a Serve skill first wins the serve rights
  const kg = by(sim, 1109), oi = by(sim, 5501); let won = null;
  sim.on('action', a => {
    if (!won && a.type === 'serve' && a.isSkill && (a.actor === kg || a.actor === oi)) { won = a.actor; if (won === oi) kg.st.inspired = true; return; }
    // Kageyama won: Oikawa's touches give him P(1) [Competitive Spirit], Oikawa's skills P(2) more
    if (won === kg && a.actor === oi && kg.st.addCS) kg.st.addCS(P(1) + (a.isSkill ? P(2) : 0));
  });
};
B[1192] = (sim, P) => { // Lifelong Best Friends (Ushijima ScF + Tendo WB)
  const us = by(sim, 5503), te = by(sim, 5601); let left = 0;
  // Tendo's critical block: Ushijima's spikes +P(2) % of his Power ATK for P(3) rally (the debuff part needs debuffs from the
  // opponent on our players, which the simulator does not have)
  sim.on('blockEnd', e => { if (e.acts.some(a => a.actor === te && a.crit)) left = P(3); });
  sim.on('preAction', a => { if (left > 0 && a.actor === us && isSpike(a)) a.bonus.push({ref: 'Power', pct: P(2)}); });
  sim.on('turnEnd', () => { if (left > 0) left--; });
};
// simple stat bonds of older characters
const simple = {
  1010: (sim, P) => sim.on('score', () => sim.addMorale(P(0))),
  1007: (sim, P) => sim.on('preAction', a => { if (isPower(a)) sim.addBuff(a.actor, 'bKS', 'AtkTech', P(1), {dur: {touch: 1}, stackless: true}); }),
  1013: (sim, P, b) => { statUp(sim, mem(sim, b, 'TSUKISHIMA'), 'b' + b.id, 'Block', P(0)); statUp(sim, mem(sim, b, 'YAMAGUCHI'), 'b' + b.id, 'Serve', P(1)); },
  1016: (sim, P) => sim.on('preAction', a => { if ([1103, 1104].includes(a.actor.id) && a.isSkill) sim.addBuff(a.actor, 'bGD', ['AtkTech', 'DefTech'], P(0), {dur: {touch: 1}, stackless: true}); }),
  1022: (sim, P, b) => { for (const id of b.chars) statUp(sim, by(sim, id), 'b' + b.id, 'Power', P(0)); },
  1023: (sim, P, b) => { statUp(sim, mem(sim, b, 'KINDAICHI'), 'b' + b.id, 'Quick', P(0)); statUp(sim, mem(sim, b, 'KUNIMI'), 'b' + b.id, 'Power', P(1)); },
  1024: (sim, P, b) => { statUp(sim, mem(sim, b, 'MATSUKAWA'), 'b' + b.id, 'Block', P(0)); statUp(sim, mem(sim, b, 'HANAMAKI'), 'b' + b.id, 'Receive', P(1)); },
  1026: (sim, P, b) => { // double block of Aone and Futakuchi with P(0) % of Aone's Block, Enrage on the spiker
    const ao = mem(sim, b, 'AONE'), fu = mem(sim, b, 'FUTAKUCHI'); if (!ao || !fu) return;
    ao.skills.push(new HFH.Skill(ao, {slot: 'BOND', name: 'The Silent and the Snarky', type: 'block', pct: () => P(0), cd: 12, ult: true, prio: 5,
      cond: () => !!(sim.blockCtx && sim.blockCtx.blockers.includes(fu)), after: () => sim.oppDebuff('front', 'bSSen', 2)}));
  },
  1033: (sim, P, b) => { statUp(sim, mem(sim, b, 'YAKU'), 'b' + b.id, 'Receive', P(0)); statUp(sim, mem(sim, b, 'LEV'), 'b' + b.id, 'Quick', P(1)); },
  1037: (sim, P, b) => { for (const id of b.chars) statUp(sim, by(sim, id), 'b' + b.id, ['Receive', 'Power'], P(0)); },
  1039: (sim, P) => sim.aura({stat: 'Block', val: P(0), on: q => q.front}),
  1041: (sim, P, b) => { statUp(sim, mem(sim, b, 'OBARA'), 'b' + b.id, 'Block', P(0)); statUp(sim, mem(sim, b, 'SASAYA'), 'b' + b.id, 'Power', P(1)); }, 1042: (sim, P) => sim.on('skillStart', a => { if (a.type === 'block') sim.addMorale(P(0)); }), 1053: (sim, P, b) => sim.on('preAction', a => { if (b.chars.includes(a.actor.id) && isQuick(a) && a.isSkill) sim.addBuff(a.actor, 'bTC', 'Awareness', P(0), {dur: {touch: 1}, stackless: true}); }), 1054: (sim, P, b) => sim.on('preAction', a => { if (b.chars.includes(a.actor.id) && a.isSkill) sim.addBuff(a.actor, 'bGD', ['AtkTech', 'DefTech'], P(0), {dur: {touch: 1}, stackless: true}); }), 1056: (sim, P, b) => { statUp(sim, mem(sim, b, 'TSUKISHIMA'), 'b' + b.id, 'Block', P(0)); statUp(sim, mem(sim, b, 'YAMAGUCHI'), 'b' + b.id, 'Serve', P(1)); }, 1059: (sim, P, b) => { for (const id of b.chars) statUp(sim, by(sim, id), 'b' + b.id, 'Awareness', P(0)); }, 1060: (sim, P, b) => { for (const id of b.chars) statUp(sim, by(sim, id), 'b' + b.id, 'Awareness', P(0)); }, 1061: (sim, P, b) => { statUp(sim, mem(sim, b, 'KENMA'), 'b' + b.id, 'Set', P(0)); statUp(sim, mem(sim, b, 'KUROO'), 'b' + b.id, 'Block', P(1)); }, 1070: (sim, P) => sim.aura({stat: 'Receive', val: P(0), on: q => q.back}),
  1008: (sim, P) => sim.on('receiveEnd', e => { if (e.quality === 'PERFECT') sim.addMorale(P(0)); }), 1109: (sim, P, b) => { statUp(sim, mem(sim, b, 'USHIJIMA'), 'b' + b.id, 'AtkTech', P(0)); statUp(sim, mem(sim, b, 'TENDO'), 'b' + b.id, 'DefTech', P(1)); }, 1118: (sim, P) => sim.aura({stat: 'Power', val: P(0), on: () => true}), 1119: (sim, P) => sim.aura({stat: 'Block', val: P(0), on: q => q.front})
};
for (const [id, fn] of Object.entries(simple)) if (!B[id]) B[id] = fn;

})(typeof window !== 'undefined' ? window : globalThis);
