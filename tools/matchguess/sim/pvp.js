/* HFH Peak Challenge – PvP match (11.11.2026).
 * Peak Challenge (in the game files "arena", FIGHT_ARENA) is played against another player's saved defense lineup.
 * Both teams are full HFH.Sim instances (kits, memories, potentials, bonds, coach, cheers, stamina) from the CC simulator;
 * this file only drives the rally between them.
 *
 * From the game files:
 * - gametype row 2 (used for FIGHT_ARENA): BoType 1, BoScore 5 -> one set to 5 points (rules.target).
 * - the attacker plays his lineup with substitutions, the defense lineup has none (the user, 11.11.2026).
 * - Quick Win: Team Rating >= 1.15 x the opponent's (arena row 23 = 1500 / 10000, rule text 31).
 * - formulafactor: the caps of the result chances per formula type (Limit 10 / 43 / 40 / 40 / 40 %). How the game turns two
 *   values into the weights of a result is in the compiled code (libil2cpp.so) and not readable: HFH.PVP.chance below is an
 *   estimate (a logistic curve of the power ratio, capped at those limits).
 */
(function (root) {
'use strict';
const HFH = root.HFH = root.HFH || {};

HFH.PVP = {
  // rules of the match; all of them can be changed on the page
  defaults: () => ({
    target: 5,          // points to win the set (gametype BoScore 5)
    winBy: 1,           // lead needed (1 = first to 5; 2 = deuce)
    k: 2,               // steepness of the power ratio curve
    serveFail: 0.10,    // ace cap (formulafactor Formula 1, Limit 10)
    recvBad: 0.43,      // bad receive cap (Formula 2, Limit 43)
    spikeFail: 0.40,    // spike gets through the defense cap (Formula 3, Limit 40)
    blockKill: 0.40,    // block point cap (Formula 6, Limit 40)
    blockSoft: 0.5,     // a block that does not score takes up to this share of the spike's power
    saveFail: 0.5,      // after a bad receive: chance that the save fails
    debuffPct: 6,       // each active opponent debuff on a player's row: -x % action power (the CC simulator only marks them)
    debuffMax: 30,
    rallyGuard: 40,
    cal: true,          // 21.11.2026: result chances from the Peak captures (calTabs) instead of the estimated curve
    calSaveFail: 0.27,  // save after an own receive of level 1 fails (42 of 157); otherwise the ball goes over as a free ball
    calBlockBack: 0.13  // after a PERFECT block the attacker's save holds the ball (29 of 224); otherwise block point
  }),
  // measured chances per power ratio (defender / attacker, the numbers shown at the ball contact), anchors in log10 of the ratio
  calTabs: {
    block:  [[0.05, [.22, .48, .14, .16]], [0.4, [.11, .50, .15, .24]], [1.1, [.08, .42, .13, .37]], [3, [.04, .43, .17, .36]], [15, [0, .38, .26, .36]]],   // through (point), BAD, NORMAL, PERFECT
    bad:    [[0.02, [.51, .21, .10, .18]], [0.2, [.38, .24, .05, .33]], [0.8, [.27, 0, 0, .73]], [2, [.15, .05, 0, .80]], [8, [.09, .05, .02, .84]]],       // receive after a BAD block: floor, save needed, over, playable
    normal: [[0.02, [.38, .08, .19, .35]], [0.15, [.14, .17, .14, .55]], [0.6, [0, .05, 0, .95]], [2, [0, 0, 0, 1]]],                                        // receive after a NORMAL block
    serve:  [[0.02, [.21, .15, 0, .64]], [0.15, [0, .25, .05, .70]], [0.6, [0, .12, 0, .88]], [3, [0, .10, 0, .90]], [15, [0, .07, 0, .93]]]                 // serve receive
  },
  cal(tab, ratio) {
    const T = HFH.PVP.calTabs[tab], x = Math.log10(Math.max(1e-9, ratio));
    if (x <= Math.log10(T[0][0])) return T[0][1];
    for (let i = 1; i < T.length; i++) { const a = Math.log10(T[i - 1][0]), b = Math.log10(T[i][0]); if (x <= b) { const f = (x - a) / (b - a); return T[i][1].map((v, j) => T[i - 1][1][j] + (v - T[i - 1][1][j]) * f); } }
    return T[T.length - 1][1];
  },
  // chance that the attacking value wins a step: L * x^k / (1 + x^k), x = attack / defense (equal values: L / 2)
  chance(att, def, L, k) {
    if (!(def > 0)) return L;
    if (!(att > 0)) return 0;
    const x = Math.pow(att / def, k);
    return L * x / (1 + x);
  },
  quickWinRatio: 1.15
};

const SIDE_CC = {
  duration: 1e9, finishLastRally: true, earlyFinish: 0, firstSpikeReceived: 'off', pSpikePoint: 0,
  rallyLimit: 1e6, oppDrain: {p: 0, n: 0, crit: 0}, pOppFreeBall: 0
};

class PvP {
  // teamA: the challenger (subs allowed), teamB: the defense lineup (no subs)
  constructor(D, teamA, teamB, rules, seed, opts) {
    this.D = D; this.R = Object.assign(HFH.PVP.defaults(), rules || {});
    seed = seed || 1;
    this.rng = HFH.util.mulberry32(seed * 7919 + 13);
    this.logOn = !!(opts && opts.log); this.log = [];
    const clone = o => JSON.parse(JSON.stringify(o));
    const A0 = clone(teamA), B0 = clone(teamB);
    B0.subs = []; B0.autoSwitch = !!B0.autoSwitch; delete B0.concedeFirst; delete B0.opening; delete B0.finisher;
    delete A0.concedeFirst;
    // lineup specialties first (without an opponent), then each side counters the other's (the CC rule set: counterPct)
    const spec = t => { try { return new HFH.Sim(D, clone(t), Object.assign({}, SIDE_CC, {oppSpecialty: 'none'}), 1).specialty || 'none'; } catch (e) { return 'none'; } };
    const sa = spec(A0), sb = spec(B0);
    const ccA = Object.assign({}, (opts && opts.ccA) || {}, SIDE_CC, {oppSpecialty: sb});
    const ccB = Object.assign({}, (opts && opts.ccB) || {}, SIDE_CC, {oppSpecialty: sa, maxSubs: B0.autoSwitch ? 4 : 0});
    this.A = new HFH.Sim(D, A0, ccA, seed * 2 + 1, {log: this.logOn});
    this.B = new HFH.Sim(D, B0, ccB, seed * 2 + 2, {log: this.logOn});
    this.A.side = 'A'; this.B.side = 'B'; this.A.other = this.B; this.B.other = this.A;
    for (const s of [this.A, this.B]) { s.firstPointDone = true; s.rotatePending = false; }
    this.rally = 0; this.ended = false; this.winner = null;
    this.stats = {A: this.blank(), B: this.blank()};
  }
  blank() { return {aces: 0, serveFaults: 0, spikePts: 0, blockPts: 0, dumpPts: 0, oppErrors: 0, attacks: 0, blocks: 0, digs: 0, badRecv: 0, saves: 0}; }
  L(msg) { if (this.logOn) this.log.push(`R${this.rally} ${this.A.points.us}:${this.B.points.us}  ${msg}`); }
  chance(p) { return this.rng() < p; }
  name(s) { return s === this.A ? 'Du' : 'Gegner'; }

  // opponent debuffs (the CC simulator keeps them as markers on an abstract opponent): each one on the player's row costs power
  debuffMult(side, p) {
    const o = side.other; if (!o.opp.debuffs.length) return 1;
    const row = HFH.C.FRONT.includes(p.slot) ? 'front' : 'back';
    const n = o.opp.debuffs.filter(d => d.row === row || d.row === 'all').length;
    return 1 - Math.min(this.R.debuffMax, n * this.R.debuffPct) / 100;
  }
  act(side, p, type, o) {
    o = Object.assign({}, o || {});
    o.mult = (o.mult || 1) * this.debuffMult(side, p);
    const a = side.act(p, type, o);
    const other = side.other;
    if (other.cc.stamina.countOpp) other.touchDrain(null);
    other.emit('oppTouch', {kind: type});
    return a;
  }
  nc() { this.A.nc(); this.B.nc(); }

  rallyStart(s, serving) {
    s.rally = this.rally; s.ncRally = 0; s.lastScorer = null; s.lastScoreAction = null; s.lastScoreBlockers = null; s.servingSide = serving;
    s.blocksThisRally = 0; s.firstBlockHit = false; s.freeBall = false; s.spikesThisRally = 0; s.oppAtkRally = 0;
    for (const p of s.court()) p.stats.court++;
    s.emit('turnStart', {rally: s.rally, serving});
  }

  // a receive against an incoming value; returns {res: 'fail' | 'bad' | 'good' | 'perfect', a}
  receive(side, rec, incoming, Lfail, o) {
    const ra = this.act(side, rec, 'receive', o || {});
    const R = this.R;
    let res;
    const safe = ra.extra.noLoss || side.nextReceiveSafe || this.safeDig === side;
    side.nextReceiveSafe = false; if (this.safeDig === side) this.safeDig = null;
    // the crit is already in the receive's value (act); it only makes a successful receive PERFECT
    if (R.cal) {
      const tab = (o && o.calTab) || 'bad', pr = HFH.PVP.cal(tab, ra.power / Math.max(1, incoming)), u = this.rng();
      res = u < pr[0] ? 'fail' : u < pr[0] + pr[1] ? 'bad' : u < pr[0] + pr[1] + pr[2] ? 'over' : 'ok';
      if (safe) res = 'ok';
      // the level of a playable receive (3 BAD, 4 NORMAL, 5 PERFECT) does not follow the crit (captures: 35 / 25 / 40 %, serve receive 12 / 26 / 62 %)
      if (res === 'ok') { const v = this.rng(), d = tab === 'serve' ? [.12, .38] : [.35, .60]; res = v < d[0] ? 'weak' : v < d[1] ? 'good' : 'perfect'; }
    }
    else if (!safe && this.chance(HFH.PVP.chance(incoming, ra.power, Lfail, R.k))) res = 'fail';
    else if (!safe && !ra.crit && this.chance(HFH.PVP.chance(incoming, ra.power, R.recvBad, R.k))) res = 'bad';
    else res = ra.crit ? 'perfect' : 'good';
    if (res === 'bad') { const ev = {a: ra, rescue: false}; side.emit('receiveBad', ev); if (ev.rescue) res = 'perfect'; }
    const q = res === 'perfect' ? 'PERFECT' : res === 'good' ? 'GOOD' : 'BAD';
    side.lastReceiveQ = q;
    if (res !== 'fail') { const rev = {a: ra, quality: q, serveReceive: !!(o && o.serveReceive)}; side.emit('receiveEnd', rev); side.markQ(ra, rev.quality); }
    else side.markQ(ra, 'BAD');
    return {res, a: ra};
  }

  // a free ball (the other side's ball came over without an attack): received without a risk
  freeRecv(side) {
    const rec = side.chooseReceiver(); if (!rec) return {res: 'good', a: null};
    const ra = this.act(side, rec, 'receive', {}); side.lastReceiveQ = 'GOOD';
    side.emit('receiveEnd', {a: ra, quality: 'GOOD'}); side.markQ(ra, 'GOOD');
    return {res: 'good', a: ra};
  }

  // the attacking side plays set + spike (or a dump); returns the attack {a, scorer, dump} or null when it cannot attack
  attack(side, exclude, afterSave) {
    const setter = afterSave ? null : side.chooseSetter(exclude);
    const also = afterSave ? exclude : null;
    side.curSetter = setter;
    const dk = afterSave ? null : side.dumpSkill(setter);
    if (dk && side.dumpWanted(setter, dk)) {
      side.setTarget = null;
      const a = this.act(side, setter, 'dump', {skill: dk});
      side.spikesThisMatch++; side.spikesThisRally++;
      return {a, scorer: setter, dump: true};
    }
    const atk = side.chooseAttacker(setter, also) || side.court().find(p => !p.isLibero && p !== setter && p !== also);
    if (!atk) return null;
    side.setTarget = atk;
    const sa = setter ? this.act(side, setter, 'set', {extra: {target: atk}}) : null;
    side.pendingSet = sa;
    const first = side.spikesThisMatch === 0;
    const a = this.act(side, atk, 'spike', {first, extra: {set: sa}});
    side.spikesThisMatch++; side.spikesThisRally++; side.pendingSet = null;
    return {a, scorer: atk};
  }

  // the defending side blocks; returns {res: 'kill' | 'touch' | 'miss', power, lead, order}
  block(def, atk, A) {
    const spike = {crit: atk.a.crit, sub: atk.a.sub || 'power', drain: 0};
    def.lastOppSpike = spike;
    def.emit('oppSpike', {crit: spike.crit, sub: spike.sub});
    if (atk.a.extra.ignoreBlock || atk.a.extra.noBlock) { this.L(`${atk.scorer.short}: Angriff ohne Block`); return {res: 'miss', power: 0, spike}; }
    const blockers = def.chooseBlockers();
    if (!blockers.length) return {res: 'miss', power: 0, spike};
    const lead = def.autoPick(blockers, 'block', p => p.stat('Block'));
    const order = [lead, ...blockers.filter(b => b !== lead)], multi = order.length;
    def.blockCtx = {blockers: order, multi, spike};
    def.emit('blockStart', def.blockCtx);
    const a = this.act(def, lead, 'block', {multi, blockers: order, opp: spike});
    for (const q of order.slice(1)) def.blockFollow(q, a);
    this.stats[def.side].blocks++;
    const idx = def.blocksThisRally++;
    let res, tab = 'bad';
    if (this.R.cal) {
      const pr = HFH.PVP.cal('block', a.power / Math.max(1, A)), u = this.rng();
      if (u < pr[0]) res = 'thru';
      else if (u < pr[0] + pr[1]) res = 'touch';
      else if (u < pr[0] + pr[1] + pr[2]) { res = 'touch'; tab = 'normal'; }
      else res = this.chance(this.R.calBlockBack) ? 'back' : 'kill';
    }
    else if (this.chance(HFH.PVP.chance(a.power, A, this.R.blockKill, this.R.k))) res = 'kill';
    else if (this.chance(Math.min(0.9, a.power / Math.max(1, A)))) res = 'touch';
    else res = 'miss';
    const safe = order.find(q => q.st.hwSafe); if (safe) { safe.st.hwSafe = false; if (res === 'miss' || res === 'thru') res = 'touch'; }
    if (def.blockCtx.forceNoLoss && (res === 'miss' || res === 'thru')) res = 'touch';
    if (idx === 0) def.firstBlockHit = res !== 'miss' && res !== 'thru';
    const quality = res === 'kill' || res === 'back' ? 'PERFECT' : res === 'touch' && (!this.R.cal || tab === 'normal') ? 'GOOD' : 'BAD';
    def.markQ(a, quality);
    def.emit('blockEnd', {acts: [a], multi, res, quality, total: a.power, blockers: order, spike});
    def.blockCtx = null; def.lastBlockers = order;
    // a block that "will not lose the point": the dig after it cannot fail
    if (safe) this.safeDig = def;
    return {res, power: a.power, lead, order, spike, tab};
  }

  point(win, how, scorer, action) {
    const lose = win.other;
    win.lastScorer = scorer || null; win.lastScoreAction = action || null;
    const st = this.stats[win.side];
    if (how === 'ace') st.aces++; else if (how === 'spike') st.spikePts++; else if (how === 'dump') st.dumpPts++; else if (how === 'block') st.blockPts++; else st.oppErrors++;
    if (how === 'fault') this.stats[lose.side].serveFaults++;
    this.L(`Punkt ${this.name(win)} (${how}${scorer ? ', ' + scorer.short : ''})`);
    return win;
  }

  // measured rule: after a receive of level 1 another player saves; false = the save failed
  calSave(side, recv) {
    this.stats[side.side].badRecv++;
    const savers = side.court().filter(p => !recv.a || p !== recv.a.actor);
    const sv2 = side.autoPick(savers, 'save', p => p.stat('Save'));
    if (!sv2 || this.chance(this.R.calSaveFail)) return false;
    this.act(side, sv2, 'save', {}); this.stats[side.side].saves++;
    return true;
  }

  // one rally; returns the side that won it
  playRally(S) {
    const R = this.R, Rv = S.other;
    this.rally++;
    this.rallyStart(S, 'us'); this.rallyStart(Rv, 'opp');
    S.pinchServe();
    const server = S.atSlot(1) || S.court()[0];
    const sv = this.act(S, server, 'serve', {});
    if (sv.extra.fault) return this.point(Rv, 'fault');
    this.nc();
    let rec = Rv.chooseReceiver();
    if (!rec) return this.point(S, 'ace', server, sv);
    const r1 = this.receive(Rv, rec, sv.power, R.serveFail, {serveReceive: true, calTab: 'serve'});
    S.emit('oppReceive', {perfect: r1.res === 'perfect', serve: sv});
    if (r1.res === 'fail') return this.point(S, 'ace', server, sv);
    // the ball is now on the receiving side: attack, block, dig ... until a point
    let att = Rv, lastRecv = r1, guard = 0;
    if (R.cal && (r1.res === 'bad' || r1.res === 'over')) {
      if (r1.res === 'bad' && !this.calSave(Rv, r1)) return this.point(S, 'ace', server, sv);
      att = S; lastRecv = this.freeRecv(S);
    }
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
      att.oppAtkRally = att.oppAtkRally || 0;
      const at = this.attack(att, exclude, afterSave);
      if (!at) return this.point(def, 'error');
      this.stats[att.side].attacks++;
      def.oppAtkRally = (def.oppAtkRally || 0) + 1;
      this.nc();
      const bl = this.block(def, at, at.a.power);
      if (bl.res === 'kill') { att.emit('spikeResult', {a: at.a, scored: false}); return this.point(def, 'block', bl.lead, null); }
      if (bl.res === 'thru') { att.emit('spikeResult', {a: at.a, scored: true}); return this.point(att, at.dump ? 'dump' : 'spike', at.scorer, at.a); }
      if (bl.res === 'back') { att.emit('spikeResult', {a: at.a, scored: false}); att = def; lastRecv = this.freeRecv(def); continue; }
      const left = R.cal ? at.a.power : bl.res === 'touch' ? at.a.power * Math.max(0, 1 - R.blockSoft * Math.min(1, bl.power / Math.max(1, at.a.power))) : at.a.power;
      const digger = def.chooseReceiver(def.lastBlockers || []);
      def.lastBlockers = null;
      if (!digger) { att.emit('spikeResult', {a: at.a, scored: true}); return this.point(att, at.dump ? 'dump' : 'spike', at.scorer, at.a); }
      const dg = this.receive(def, digger, left, R.spikeFail, {opp: bl.spike, calTab: bl.tab || 'bad'});
      if (dg.res === 'fail') { att.emit('spikeResult', {a: at.a, scored: true}); return this.point(att, at.dump ? 'dump' : 'spike', at.scorer, at.a); }
      if (R.cal && (dg.res === 'bad' || dg.res === 'over')) {
        if (dg.res === 'bad' && !this.calSave(def, dg)) { att.emit('spikeResult', {a: at.a, scored: true}); return this.point(att, at.dump ? 'dump' : 'spike', at.scorer, at.a); }
        // the ball comes back over the net as a free ball: the attacker attacks again
        att.emit('spikeResult', {a: at.a, scored: false}); lastRecv = this.freeRecv(att); continue;
      }
      att.emit('spikeResult', {a: at.a, scored: false});
      this.stats[def.side].digs++;
      att = def; lastRecv = dg;
    }
    return this.point(this.chance(0.5) ? this.A : this.B, 'error');
  }

  done() {
    const a = this.A.points.us, b = this.B.points.us, T = this.R.target, W = this.R.winBy;
    if (a >= T && a - b >= W) return this.A;
    if (b >= T && b - a >= W) return this.B;
    return null;
  }

  run() {
    for (const s of [this.A, this.B]) { for (const p of s.court()) { p.wasIn = true; p.startCourt = true; } s.started = true; s.emit('matchStart', {}); }
    // the challenger serves first (not in the files; a coin toss would be: this.chance(0.5))
    let serving = this.R.firstServe === 'B' ? this.B : this.R.firstServe === 'rand' ? (this.chance(0.5) ? this.A : this.B) : this.A;
    while (!this.ended && this.rally < 200) {
      const win = this.playRally(serving);
      const lose = win.other;
      win.finishRally('us'); lose.finishRally('opp');
      // side-out: the team that wins the serve back rotates (real volleyball; the CC simulator rotates only once)
      if (win !== serving) { win.rotated = false; win.rotate(); }
      serving = win;
      const w = this.done(); if (w) { this.ended = true; this.winner = w; }
    }
    return this.result();
  }

  result() {
    const ra = this.A.result(), rb = this.B.result();
    return {
      win: this.winner === this.A, score: [this.A.points.us, this.B.points.us], rallies: this.rally,
      stats: this.stats, A: {per: ra.per, specialty: this.A.specialty, counter: this.A.counterPct, subs: this.A.subsUsed},
      B: {per: rb.per, specialty: this.B.specialty, counter: this.B.counterPct}, log: this.log
    };
  }
}
HFH.PvP = PvP;

// many matches with paired seeds: win rate, average score, how the points were made
HFH.pvpSeries = function (D, teamA, teamB, n, rules, seed0) {
  const agg = {n: 0, wins: 0, ptsFor: 0, ptsAgainst: 0, rallies: 0, A: {}, B: {}, scores: {}, perA: {}, perB: {}};
  for (let i = 0; i < n; i++) {
    const m = new PvP(D, teamA, teamB, rules, (seed0 || 1000) + i);
    const r = m.run();
    agg.n++; if (r.win) agg.wins++;
    agg.ptsFor += r.score[0]; agg.ptsAgainst += r.score[1]; agg.rallies += r.rallies;
    const key = r.score.join(':'); agg.scores[key] = (agg.scores[key] || 0) + 1;
    for (const s of ['A', 'B']) for (const [k, v] of Object.entries(r.stats[s])) agg[s][k] = (agg[s][k] || 0) + v;
    for (const [s, per] of [['perA', r.A.per], ['perB', r.B.per]]) for (const x of per) {
      const o = agg[s][x.id] = agg[s][x.id] || {name: x.name, short: x.short, power: 0, touches: 0, ults: 0};
      o.power += x.power; o.touches += x.touches; o.ults += x.ults;
    }
  }
  agg.winRate = agg.wins / agg.n;
  return agg;
};
})(typeof window !== 'undefined' ? window : globalThis);
