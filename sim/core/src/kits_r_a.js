/* HFH Simulator – kits for R characters (part A). */
(function (root) {
'use strict';
const HFH = root.HFH, K = HFH.KITS;
const isSpike = HFH.isSpike, isPower = HFH.isPower, isQuick = HFH.isQuick;
const behind = sim => sim.points.us < sim.points.opp;
// R skills have no tags and no cooldown in the data, so only S4 is auto-built. The "performs a ..." skills in S1-S3 are
// added with k.replace and the engine's default cooldown for actives without one (6 net crossings, as in buildSkills).
const CD = 6;

// ---------------------------------------------------------------- Hisashi Kinoshita (R)
K[1107] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r1107S1', 'Serve', P('S1', 1)); k.self('r1107S2', 'Receive', P('S2', 1));
  // S3: entering = on court at kick-off or coming on later (sub, rotation past the libero); only the {1}st entry counts
  let entries = 0, was = false;
  const enter = () => { if (p.onCourt && !was && ++entries === P('S3', 1)) sim.addMorale(P('S3', 2)); was = p.onCourt; };
  k.on('matchStart', enter); k.on('lineup', enter);
  // S4 Tension Serve: auto-built Jump Float Serve ult with {1} % Serve
};

// ---------------------------------------------------------------- Kazuhito Narita (R)
K[1108] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r1108S1', 'Serve', P('S1', 1)); k.self('r1108S2', 'Receive', P('S2', 1)); k.self('r1108S3', 'Block', P('S3', 1));
  // S4 Hearty Spike: auto-built Quick Spike ult with {1} % Quick
};

// ---------------------------------------------------------------- Chikara Ennoshita (Practice, R)
K[1136] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r1136S1', 'Power', P('S1', 1)); k.self('r1136S3', 'Receive', P('S3', 1));
  k.replace('S2', {name: 'SKILLED SPIKE', type: 'spike', sub: 'power', cd: CD, pct: () => P('S2', 1)});
  // S4 Tenacious Successor: auto-built Receive ult with {1} % Receive
};

// ---------------------------------------------------------------- Tadashi Yamaguchi (Practice, R)
K[1142] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r1142S1', 'Serve', P('S1', 1)); k.self('r1142S2', 'Receive', P('S2', 1));
  k.replace('S3', {name: 'WILL AND POWER', type: 'receive', cd: CD, pct: () => P('S3', 1)});
  // S4 Signature Serve: auto-built Jump Float Serve ult with {1} % Serve
  p.spikeSub = 'quick';
};

// ---------------------------------------------------------------- Yuki Shibayama (R libero)
K[1312] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r1312S1', 'Receive', P('S1', 1)); k.self('r1312S2', 'Save', P('S2', 1));
  k.replace('S3', {name: 'HEARTY SAVE', type: 'save', cd: CD, pct: () => P('S3', 1)});
  // S4 Hearty Receive: auto-built Receive ult with {1} % Receive
};

// ---------------------------------------------------------------- Hikaru Komaki (R)
K[1401] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r1401S1', 'Power', P('S1', 1)); k.self('r1401S3', 'Receive', P('S3', 1));
  k.replace('S2', {name: 'HEARTY SPIKE', type: 'spike', sub: 'power', cd: CD, pct: () => P('S2', 1)});
  // S4 Hearty Receive: auto-built Receive ult with {1} % Receive
};

// ---------------------------------------------------------------- Kazuma Chaya (R)
K[1403] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r1403S1', 'Quick', P('S1', 1)); k.self('r1403S3', 'Block', P('S3', 1));
  k.replace('S2', {name: 'HEARTY SPIKE', type: 'spike', sub: 'quick', cd: CD, pct: () => P('S2', 1)});
  // S4 Hearty Block: auto-built Block ult with {1} % Block
};

// ---------------------------------------------------------------- Hayato Ikejiri (R)
K[1404] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r1404S1', 'Power', P('S1', 1));
  k.replace('S2', {name: 'HEARTY RECEIVE', type: 'receive', cd: CD, pct: () => P('S2', 1)});
  k.aura({stat: 'Basic', val: P('S3', 1), who: q => q === p, when: () => behind(sim)});
  // S4 Hearty Spike: auto-built Power Spike ult with {1} % Power
};

// ---------------------------------------------------------------- Hiroki Tamagawa (R)
K[1405] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r1405S1', 'Power', P('S1', 1));
  k.replace('S2', {name: 'HEARTY RECEIVE', type: 'receive', cd: CD, pct: () => P('S2', 1)});
  let tmS3 = false; k.on('turnStart', () => { if (!tmS3 && p.onCourt) { tmS3 = true; sim.addMorale(P('S3', 1)); } });   // 4.63.247: also when he comes in
  // S4 Hearty Spike: auto-built Power Spike ult with {1} % Power
};

// ---------------------------------------------------------------- Yoshiharu Haga (R)
K[1409] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r1409S1', 'Serve', P('S1', 1)); k.self('r1409S3', 'Set', P('S3', 1));
  k.replace('S2', {name: 'HEARTY SERVE', type: 'serve', cd: CD, pct: () => P('S2', 1)});
  // S4 Hearty Setting: auto-built Set ult with {1} % Set
};

// ---------------------------------------------------------------- Rikuto Shibuya (R)
K[1410] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r1410S1', 'Quick', P('S1', 1)); k.self('r1410S3', 'Block', P('S3', 1));
  k.replace('S2', {name: 'HEARTY SPIKE', type: 'spike', sub: 'quick', cd: CD, pct: () => P('S2', 1)});
  // S4 Hearty Block: auto-built Block ult with {1} % Block
};

// ---------------------------------------------------------------- Taiga Sakurai (R libero)
K[1412] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r1412S1', 'Save', P('S1', 1)); k.self('r1412S3', 'Receive', P('S3', 1));
  k.replace('S2', {name: 'HEARTY SAVE', type: 'save', cd: CD, pct: () => P('S2', 1)});
  // S4 Hearty Receive: auto-built Receive ult with {1} % Receive
};

// ---------------------------------------------------------------- Taro Onagawa (R)
K[1508] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r1508S1', 'Block', P('S1', 1)); k.self('r1508S2', 'Receive', P('S2', 1)); k.self('r1508S3', 'Serve', P('S3', 1));
  // S4 Hearty Block: auto-built Block ult with {1} % Block
};

// ---------------------------------------------------------------- Jingo Fukiage (R)
K[1511] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r1511S1', 'Block', P('S1', 1)); k.self('r1511S2', 'Quick', P('S2', 1)); k.self('r1511S3', 'Serve', P('S3', 1));
  // S4 Hearty Block: auto-built Block ult with {1} % Block
  p.spikeSub = 'quick';
};

// ---------------------------------------------------------------- Kosuke Sakunami (R libero)
K[1513] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r1513S1', 'Receive', P('S1', 1)); k.self('r1513S2', 'Save', P('S2', 1));
  k.replace('S3', {name: 'HEARTY SAVE', type: 'save', cd: CD, pct: () => P('S3', 1)});
  // S4 Hearty Receive: auto-built Receive ult with {1} % Receive
};

// ---------------------------------------------------------------- Wataru Onaga (R)
K[1712] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r1712S1', 'Block', P('S1', 1)); k.self('r1712S3', 'Quick', P('S3', 1));
  k.replace('S2', {name: 'HEARTY BLOCK', type: 'block', cd: 8 /* 4.63.247: table cooldown 8 */, pct: () => P('S2', 1)});
  // S4 Hearty Spike: auto-built Quick Spike ult with {1} % Quick
};

// ---------------------------------------------------------------- Yoshiki Towada (R)
K[2001] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r2001S1', 'Power', P('S1', 1)); k.self('r2001S3', 'Save', P('S3', 1));
  k.replace('S2', {name: 'HEARTY RECEIVE', type: 'receive', cd: CD, pct: () => P('S2', 1)});
  // S4 Hearty Spike: auto-built Power Spike ult with {1} % Power
};

// ---------------------------------------------------------------- Noboru Akimiya (R)
K[2021] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S1/S2: the data swaps their params (7/9 % spike, +120/130 % Receive); spike uses S2's {1}, Receive buff uses S1's {1}
  k.replace('S1', {name: 'HEARTY SPIKE', type: 'spike', sub: 'power', cd: CD, pct: () => P('S2', 1)});
  k.self('r2021S2', 'Receive', P('S1', 1));
  k.aura({stat: 'Receive', val: P('S3', 1), who: () => true, when: () => p.onCourt && behind(sim)});
  // S4 Hearty Receive: auto-built Receive ult with {1} % Receive
};

})(typeof window !== 'undefined' ? window : globalThis);
