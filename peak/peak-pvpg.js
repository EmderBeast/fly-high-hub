/* Peak Challenge – the PvP match as a generator for the match view (12.11.2026), like HFH.Sim.runG in the CC-Simulator:
 * it yields your decisions (serve, receive, attack, block) and a break after every rally, the opponent decides for himself.
 * Same rules and steps as HFH.PvP.run (pvp.js): one set to 5 points, the side-out rotates. */
(function (root) {
'use strict';
const HFH = root.HFH; if (!HFH || !HFH.PvP) return;
const P = HFH.PvP.prototype;
const QMULT = {PERFECT: 1.2, NORMAL: 1, BAD: 0.8};

P.receiveG = function* (side, rec, incoming, Lfail, o) {
  o = Object.assign({}, o || {});
  if (side === this.A) {
    const rs = side.readySkills(rec, 'receive');
    if (rs.length) { const ans = yield {kind: 'receive', actor: rec, skills: rs, serveReceive: !!o.serveReceive, def: {skill: 'auto'}}; Object.assign(o, side.skillOpt(ans && ans.skill, rec, 'receive')); }
  }
  return this.receive(side, rec, incoming, Lfail, o);
};
P.attackG = function* (side, exclude, afterSave) {
  if (side !== this.A) return this.attack(side, exclude, afterSave);
  const setter = afterSave ? null : side.chooseSetter(exclude);
  const also = afterSave ? exclude : null;
  side.curSetter = setter;
  const dk = afterSave ? null : side.dumpSkill(setter);
  const dumpDef = dk ? !!side.dumpWanted(setter, dk) : false;
  const atkDef = side.chooseAttacker(setter, also) || side.court().find(p => !p.isLibero && p !== setter && p !== also);
  if (!atkDef && !dk) return null;
  const cands = side.attackCands(setter, also);
  const ans = yield {kind: 'attack', setter, cands: cands.length ? cands : (atkDef ? [atkDef] : []), dump: dk || null, setSkills: setter ? side.readySkills(setter, 'set') : [],
    def: {attacker: atkDef, spike: 'auto', set: 'auto', dump: dumpDef}};
  if (ans && ans.dump && dk && dk.ready()) {
    side.setTarget = null;
    const a = this.act(side, setter, 'dump', {skill: dk});
    side.spikesThisMatch++; side.spikesThisRally++;
    return {a, scorer: setter, dump: true};
  }
  const pick = ans && ans.attacker;
  const atk = pick && side.court().includes(pick) && pick !== setter && pick !== also && !pick.isLibero ? pick : atkDef;
  if (!atk) return null;
  side.setTarget = atk;
  const sa = setter ? this.act(side, setter, 'set', Object.assign({extra: {target: atk}}, side.skillOpt(ans && ans.set, setter, 'set'))) : null;
  side.pendingSet = sa;
  const first = side.spikesThisMatch === 0;
  const a = this.act(side, atk, 'spike', Object.assign({first, extra: {set: sa}}, side.skillOpt(ans && ans.spike, atk, 'spike')));
  side.spikesThisMatch++; side.spikesThisRally++; side.pendingSet = null;
  return {a, scorer: atk};
};
P.blockG = function* (def, atk, A) {
  if (def !== this.A) return this.block(def, atk, A);
  const spike = {crit: atk.a.crit, sub: atk.a.sub || 'power', drain: 0};
  def.lastOppSpike = spike;
  def.emit('oppSpike', {crit: spike.crit, sub: spike.sub});
  if (atk.a.extra.ignoreBlock || atk.a.extra.noBlock) { this.L(`${atk.scorer.short}: Angriff ohne Block`); return {res: 'miss', power: 0, spike}; }
  let blockers = def.chooseBlockers();
  const front = def.frontRow ? def.frontRow() : blockers;
  let leadChoice = 'auto';
  if (front.length) {
    const ans = yield {kind: 'block', front, spike, def: {blockers, lead: 'auto'}};
    if (ans && ans.blockers) { const c = ans.blockers.filter((b, i, arr) => front.includes(b) && arr.indexOf(b) === i).slice(0, 3); if (c.length) blockers = c; }
    leadChoice = (ans && ans.lead) || 'auto';
  }
  if (!blockers.length) return {res: 'miss', power: 0, spike};
  let lead, leadOpt = {};
  if (leadChoice !== 'auto' && leadChoice.p && blockers.includes(leadChoice.p)) { lead = leadChoice.p; leadOpt = def.skillOpt(leadChoice.skill, lead, 'block'); }
  else lead = def.autoPick(blockers, 'block', p => p.stat('Block'));
  const order = [lead, ...blockers.filter(b => b !== lead)], multi = order.length;
  def.blockCtx = {blockers: order, multi, spike};
  def.emit('blockStart', def.blockCtx);
  const a = this.act(def, lead, 'block', Object.assign({multi, blockers: order, opp: spike}, leadOpt));
  for (const q of order.slice(1)) def.blockFollow(q, a);
  this.stats[def.side].blocks++;
  const idx = def.blocksThisRally++;
  let res;
  if (this.chance(HFH.PVP.chance(a.power, A, this.R.blockKill, this.R.k))) res = 'kill';
  else if (this.chance(Math.min(0.9, a.power / Math.max(1, A)))) res = 'touch';
  else res = 'miss';
  const safe = order.find(q => q.st.hwSafe); if (safe) { safe.st.hwSafe = false; if (res === 'miss') res = 'touch'; }
  if (def.blockCtx.forceNoLoss && res === 'miss') res = 'touch';
  if (idx === 0) def.firstBlockHit = res !== 'miss';
  const quality = res === 'kill' ? 'PERFECT' : res === 'touch' ? 'GOOD' : 'BAD';
  def.markQ(a, quality);
  def.emit('blockEnd', {acts: [a], multi, res, quality, total: a.power, blockers: order, spike});
  def.blockCtx = null; def.lastBlockers = order;
  if (safe) this.safeDig = def;
  return {res, power: a.power, lead, order, spike};
};
// one rally like HFH.PvP.playRally, with your decisions
P.playRallyG = function* (S) {
  const R = this.R, Rv = S.other;
  this.rally++;
  this.rallyStart(S, 'us'); this.rallyStart(Rv, 'opp');
  S.pinchServe();
  const server = S.atSlot(1) || S.court()[0];
  let so = {};
  if (S === this.A) {
    const ans = yield {kind: 'serve', actor: server, skills: S.readySkills(server, 'serve'), def: {skill: 'auto', timing: 'NORMAL'}};
    so = S.skillOpt(ans && ans.skill, server, 'serve');
    const timing = (ans && ans.timing) || 'NORMAL';
    so.mult = (S.cc.qualityMult && S.cc.qualityMult[timing]) || QMULT[timing] || 1; so.timing = timing;
  }
  const sv = this.act(S, server, 'serve', so);
  if (sv.extra.fault) return this.point(Rv, 'fault');
  this.nc();
  const rec = Rv.chooseReceiver();
  if (!rec) return this.point(S, 'ace', server, sv);
  const r1 = yield* this.receiveG(Rv, rec, sv.power, R.serveFail, {serveReceive: true});
  S.emit('oppReceive', {perfect: r1.res === 'perfect', serve: sv});
  if (r1.res === 'fail') return this.point(S, 'ace', server, sv);
  let att = Rv, lastRecv = r1, guard = 0;
  while (guard++ < R.rallyGuard) {
    const def = att.other;
    let exclude = lastRecv.a ? lastRecv.a.actor : null, afterSave = false;
    if (lastRecv.res === 'bad') {
      this.stats[att.side].badRecv++;
      const savers = att.court().filter(p => p !== exclude);
      const sv2 = att.autoPick(savers, 'save', p => p.stat('Save'));
      if (!sv2 || this.chance(R.saveFail)) return this.point(def, 'error');
      this.act(att, sv2, 'save', {}); this.stats[att.side].saves++;
      exclude = sv2; afterSave = true;
    }
    const at = yield* this.attackG(att, exclude, afterSave);
    if (!at) return this.point(def, 'error');
    this.stats[att.side].attacks++;
    def.oppAtkRally = (def.oppAtkRally || 0) + 1;
    this.nc();
    const bl = yield* this.blockG(def, at, at.a.power);
    if (bl.res === 'kill') { att.emit('spikeResult', {a: at.a, scored: false}); return this.point(def, 'block', bl.lead, null); }
    const left = bl.res === 'touch' ? at.a.power * Math.max(0, 1 - R.blockSoft * Math.min(1, bl.power / Math.max(1, at.a.power))) : at.a.power;
    const digger = def.chooseReceiver(def.lastBlockers || []);
    def.lastBlockers = null;
    if (!digger) { att.emit('spikeResult', {a: at.a, scored: true}); return this.point(att, at.dump ? 'dump' : 'spike', at.scorer, at.a); }
    const dg = yield* this.receiveG(def, digger, left, R.spikeFail, {opp: bl.spike});
    if (dg.res === 'fail') { att.emit('spikeResult', {a: at.a, scored: true}); return this.point(att, at.dump ? 'dump' : 'spike', at.scorer, at.a); }
    att.emit('spikeResult', {a: at.a, scored: false});
    this.stats[def.side].digs++;
    att = def; lastRecv = dg;
  }
  return this.point(this.chance(0.5) ? this.A : this.B, 'error');
};
// the whole match; returns your side's result (like HFH.Sim.result) with the PvP result in .pvp
P.runG = function* () {
  for (const s of [this.A, this.B]) { for (const p of s.court()) { p.wasIn = true; p.startCourt = true; } s.started = true; s.emit('matchStart', {}); }
  let serving = this.R.firstServe === 'B' ? this.B : this.R.firstServe === 'rand' ? (this.chance(0.5) ? this.A : this.B) : this.A;
  while (!this.ended && this.rally < 200) {
    const win = yield* this.playRallyG(serving);
    const lose = win.other;
    win.finishRally('us'); lose.finishRally('opp');
    if (win !== serving) { win.rotated = false; win.rotate(); }
    serving = win;
    const w = this.done(); if (w) { this.ended = true; this.winner = w; this.A.ended = true; }
    if (!this.ended) yield {kind: 'break', def: {}};
  }
  const r = this.A.result();
  r.pvp = this.result();
  return r;
};
})(typeof window !== 'undefined' ? window : globalThis);
