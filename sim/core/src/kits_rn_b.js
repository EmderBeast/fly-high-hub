/* HFH Simulator – kits for R and N characters (part B: Johzenji, Inarizaki, Yukigaoka, Kitagawa Daiichi). */
(function (root) {
'use strict';
const HFH = root.HFH, K = HFH.KITS;
// R/N skills have no tags and no cooldown in the data, so only S4 is auto-built (Ultimate, engine default cd 8, block
// ultimates 12 as on all higher rarities; it covers the whole S4 text). The "performs a ..." skills in S2/S3 are added with k.replace and the engine's default
// cooldown for actives without one (6 net crossings, as in buildSkills). "Quick/Power Spike stat" = Quick/Power Attack.
const CD = 6;

// ---------------------------------------------------------------- Kazuma Bobata (R)
K[2202] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r2202S1', 'Block', P('S1', 1)); k.self('r2202S3', 'Quick', P('S3', 1));
  k.replace('S2', {name: 'HEARTY SPIKE', type: 'spike', sub: 'quick', cd: 8 /* 4.63.247: table cooldown 8 */, pct: () => P('S2', 1)});
  // S4 Hearty Block: auto-built Block ult with {1} % Block
};

// ---------------------------------------------------------------- Nobuyoshi Izaka (R)
K[2205] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // 4.63.323: Global gives Quick Attack on level 1 of S1 (rule glIzaS1)
  k.self('r2205S1', sim.cc.glIzaS1 && !sim.debJp && p.skillLv.S1 === 1 ? 'Quick' : 'Block', P('S1', 1)); k.self('r2205S3', 'Quick', P('S3', 1));
  k.replace('S2', {name: 'HEARTY BLOCK', type: 'block', cd: 8 /* 4.63.247: table cooldown 8 */, pct: () => P('S2', 1)});
  // S4 Hearty Spike: auto-built Quick Spike ult with {1} % Quick
};

// ---------------------------------------------------------------- Rintaro Numajiri (R)
K[2207] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r2207S1', 'Serve', P('S1', 1)); k.self('r2207S3', 'Receive', P('S3', 1));
  // 4.63.247: as the table does it (22072111/21: a Receive with buff 22074101..102 = 200/210 %, cooldown 8). The skill uses the buffs
  // of Tsuchiyu's S4: so in the game data, probably a data error of the game
  k.replace('S2', {name: 'HEARTY RECEIVE', type: 'receive', stat: 'Receive', cd: 8, pct: () => (p.skillLv.S2 >= 2 ? 210 : 200)});
  // S4 Hearty Serve: auto-built Overhand Serve ult with {1} % Serve
};

// ---------------------------------------------------------------- Arata Tsuchiyu (R)
K[2211] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r2211S1', 'Save', P('S1', 1)); k.self('r2211S3', 'Receive', P('S3', 1));
  k.replace('S2', {name: 'HEARTY SAVE', type: 'save', stat: 'Save', cd: CD, pct: () => P('S2', 1)});   // 4.63.247: the Save stat (buff 22073101 target 6)
  // S4 Hearty Receive: auto-built Receive ult with {1} % Receive
};

// ---------------------------------------------------------------- Yuto Kosaku (R)
K[2713] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r2713S1', 'Receive', P('S1', 1)); k.self('r2713S3', 'Serve', P('S3', 1));
  k.replace('S2', {name: 'HEARTY RECEIVE', type: 'receive', cd: CD, pct: () => P('S2', 1)});
  // S4 Hearty Serve: auto-built Serve ult with {1} % Serve
};

// ---------------------------------------------------------------- Heisuke Riseki (R)
K[2714] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r2714S1', 'Power', P('S1', 1)); k.self('r2714S3', 'Serve', P('S3', 1));
  k.replace('S2', {name: 'HEARTY SPIKE', type: 'spike', sub: 'power', cd: CD, pct: () => P('S2', 1)});
  // S4 Hearty Serve: auto-built Serve ult with {1} % Serve
};

// ---------------------------------------------------------------- Shoyo Hinata (Yukigaoka) (R)
K[3101] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r3101S1', 'Quick', P('S1', 1)); k.self('r3101S2', 'Save', P('S2', 1)); k.self('r3101S3', 'Receive', P('S3', 1));
  // S4 Thirst for Victory: auto-built Quick Spike ult with {1} % Quick
};

// ---------------------------------------------------------------- Yutaro Kindaichi (Kitagawa Daiichi) (R)
K[3205] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r3205S1', 'Quick', P('S1', 1)); k.self('r3205S2', 'Block', P('S2', 1));
  k.replace('S3', {name: 'HEARTY BLOCK', type: 'block', cd: 8 /* 4.63.247: table cooldown 8 */, pct: () => P('S3', 1)});
  // S4 Hearty Spike: auto-built Quick Spike ult with {1} % Quick
};

// ---------------------------------------------------------------- Akira Kunimi (Kitagawa Daiichi) (R)
K[3206] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r3206S1', 'Power', P('S1', 1)); k.self('r3206S2', 'Receive', P('S2', 1));
  k.replace('S3', {name: 'HEARTY RECEIVE', type: 'receive', cd: CD, pct: () => P('S3', 1)});
  // S4 Hearty Spike: auto-built Power Spike ult with {1} % Power
};

// ---------------------------------------------------------------- Saiya Suzuki (N)
K[3102] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('n3102S1', 'Serve', P('S1', 1)); k.self('n3102S2', 'Receive', P('S2', 1)); k.self('n3102S3', 'Power', P('S3', 1));
  // S4 Hearty Receive: auto-built Receive ult with {1} % Receive
};

// ---------------------------------------------------------------- Yuki Kawashima (N)
K[3103] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('n3103S1', 'Receive', P('S1', 1)); k.self('n3103S2', 'Quick', P('S2', 1)); k.self('n3103S3', 'Block', P('S3', 1));
  // S4 Hearty Block: auto-built Block ult with {1} % Block
};

// ---------------------------------------------------------------- Tatsuya Mori (N)
K[3104] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('n3104S1', 'Power', P('S1', 1)); k.self('n3104S2', 'Receive', P('S2', 1)); k.self('n3104S3', 'Block', P('S3', 1));
  // S4 Hearty Spike: auto-built Power Spike ult with {1} % Power
};

// ---------------------------------------------------------------- Koji Sekimukai (N)
K[3105] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('n3105S1', 'Power', P('S1', 1)); k.self('n3105S3', 'Receive', P('S3', 1));
  k.replace('S2', {name: 'HEARTY SAVE', type: 'save', cd: CD, pct: () => P('S2', 1)});
  // S4 Hearty Receive: auto-built Receive ult with {1} % Receive
};

// ---------------------------------------------------------------- Yukitaka Izumi (N)
K[3106] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('n3106S1', 'Serve', P('S1', 1)); k.self('n3106S2', 'Set', P('S2', 1)); k.self('n3106S3', 'Block', P('S3', 1));
  // S4 Hearty Setting: auto-built Set ult with {1} % Set
};

// ---------------------------------------------------------------- Kaito Hashikami (N)
K[3201] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('n3201S1', 'Power', P('S1', 1)); k.self('n3201S2', 'Receive', P('S2', 1)); k.self('n3201S3', 'Serve', P('S3', 1));
  // S4 Hearty Spike: auto-built Power Spike ult with {1} % Power
};

// ---------------------------------------------------------------- Raimu Oritsume (N)
K[3203] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('n3203S1', 'Power', P('S1', 1)); k.self('n3203S2', 'Save', P('S2', 1)); k.self('n3203S3', 'Receive', P('S3', 1));
  // S4 Hearty Receive: auto-built Receive ult with {1} % Receive
};

// ---------------------------------------------------------------- Kosuke Tashiro (N)
K[3210] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('n3210S1', 'Quick', P('S1', 1)); k.self('n3210S2', 'Receive', P('S2', 1)); k.self('n3210S3', 'Block', P('S3', 1));
  // S4 Hearty Block: auto-built Block ult with {1} % Block
};

// ---------------------------------------------------------------- Keigo Toobetsu (N)
K[3212] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('n3212S1', 'Save', P('S1', 1)); k.self('n3212S2', 'Receive', P('S2', 1));
  k.replace('S3', {name: 'HEARTY SAVE', type: 'save', cd: CD, pct: () => P('S3', 1)});
  // S4 Hearty Receive: auto-built Receive ult with {1} % Receive
};

})(typeof window !== 'undefined' ? window : globalThis);
