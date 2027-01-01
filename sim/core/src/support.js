/* HFH Simulator – memories, potentials, bonds, schools, coaches. */
(function (root) {
'use strict';
const HFH = root.HFH;
const pv = HFH.pval;
HFH.MEMS = HFH.MEMS || {};
HFH.BONDS = HFH.BONDS || {};

// ------------------------------------------------------------- memories
// Memory level 1 to 80 (4.63.102, game files: table recallingarrt, client BuildRecallingAttr): base stat = start + level x
// growth, with a new start and growth from Lv. 20, 40, 60 and 70. All rarities and all six stats follow the same curve, so
// one factor against Lv. 80 is enough (SP top stat: 155.768 + 80 x 8.537 = 838.7). memory.lv is the tier I to V (the effect),
// memory.level the level; without it Lv. 80. Lv. 60 gives 65 %, Lv. 40 38 %, Lv. 1 9 %.
HFH.MEM_BANDS = [[0, 69.155, 3.492], [20, 72.151, 4.505], [40, 90.895, 5.654], [60, 120.019, 7.028], [70, 155.768, 8.537]];
HFH.memLevelF = function (level) {
  const L = level == null || level === '' || isNaN(+level) ? 80 : Math.max(1, Math.min(80, Math.round(+level)));
  const at = l => { let b = HFH.MEM_BANDS[0]; for (const x of HFH.MEM_BANDS) if (l >= x[0]) b = x; return b[1] + l * b[2]; };
  return at(L) / at(80);
};
// Memory base stats of the game, per memory (22.12.2026, game table recallingarrt via recalling.AttrGroupId): value = start + level x
// growth, with start and growth from the row of Lv. 1, 20, 40, 60 or 70 (client BuildRecallingAttr). MEM_ATTR: one entry per
// stat ladder [[starts], [growth]] x 5 rows, in thousandths; MEM_OF: memory -> 'ladder:rung of Quick, Power, Set, Block, Receive,
// Serve, Save'. A memory missing here is newer than the table and keeps the rounded values per rarity (memBase, MEM_BANDS).
HFH.MEM_ATTR = [[[[54668,49914,42784,40407,38030],[2760,2520,2160,2040,1920]],[[57037,52077,44637,42157,39678],[3561,3252,2787,2632,2478]],[[71853,65605,56233,53109,49985],[4470,4081,3498,3304,3109]],[[94876,86626,74251,70126,66001],[5556,5073,4348,4107,3865]],[[123137,112429,96368,91014,85661],[6749,6162,5282,4988,4695]]],[[[46329,42300,36257,34243,32229],[2339,2136,1831,1729,1627]],[[48336,44133,37828,35727,33625],[3018,2756,2362,2231,2100]],[[60893,55598,47655,45008,42360],[3788,3458,2964,2800,2635]],[[80404,73412,62925,59429,55933],[4708,4299,3685,3480,3275]],[[104353,95279,81668,77131,72594],[5719,5222,4476,4227,3979]]],[[[39262,35848,30727,29020,27313],[1982,1810,1551,1465,1379]],[[40963,37401,32058,30277,28496],[2558,2335,2002,1891,1779]],[[51604,47117,40386,38142,35898],[3210,2931,2512,2373,2233]],[[68139,62214,53326,50363,47401],[3990,3643,3123,2949,2776]],[[88435,80745,69210,65365,61520],[4847,4426,3793,3583,3372]]],[[[60135,54906,47062,44448,41833],[3036,2772,2376,2244,2112]],[[62740,57285,49101,46373,43645],[3918,3577,3066,2896,2725]],[[79039,72166,61856,58420,54983],[4917,4489,3848,3634,3420]],[[104364,95289,81676,77139,72601],[6111,5580,4783,4517,4251]],[[135451,123672,106005,100116,94227],[7424,6778,5810,5487,5164]]],[[[69155,63142,54122,51115,48108],[3492,3188,2733,2581,2429]],[[72151,65877,56466,53329,50192],[4505,4113,3526,3330,3134]],[[90895,82991,71135,67183,63231],[5654,5162,4425,4179,3933]],[[120019,109582,93928,88709,83491],[7028,6417,5500,5195,4889]],[[155768,142223,121906,115133,108361],[8537,7795,6681,6310,5939]]],[[[60135,54906,54906,47062,44448,41833],[3036,3036,2772,2376,2244,2112]],[[62740,57285,57285,49101,46373,43645],[3918,3918,3577,3066,2896,2725]],[[79039,72166,72166,61856,58420,54983],[4917,4917,4489,3848,3634,3420]],[[104364,95289,95289,81676,77139,72601],[6111,6111,5580,4783,4517,4251]],[[135451,123672,123672,106005,100116,94227],[7424,7424,6778,5810,5487,5164]]]];
HFH.MEM_OF = {210001:'0:0042013',210002:'1:0042013',210003:'1:0042013',210004:'1:0042013',210005:'2:0042013',210006:'2:0042013',211103:'0:0042013',211105:'0:0042013',211204:'0:0042013',211506:'0:0042013',211604:'0:0042013',211608:'0:0042013',211704:'3:0042013',212201:'0:0042013',212301:'4:0042013',212510:'4:0042013',212605:'3:0042013',212701:'0:0042013',212704:'0:0042103',212705:'0:0042013',215004:'4:0042013',215005:'4:0042013',215104:'4:0040213',215201:'4:0042013',215206:'4:0023041',215304:'4:0023041',215306:'4:0023041',215502:'4:0023041',215504:'4:0042013',215505:'4:0021403',215604:'4:0042013',215701:'4:0042013',215703:'4:0021403',220001:'0:0040213',220002:'1:0040213',220003:'1:0040213',220004:'1:0040213',220005:'2:0040213',220006:'2:0040213',221110:'0:0040213',221111:'0:0040213',221301:'3:0040213',221311:'0:0040213',221331:'0:0040213',221507:'0:0040213',221605:'0:0040213',221702:'0:0040213',222606:'5:1250304',222710:'0:0040213',225001:'4:0021034',225103:'4:1120304',225203:'4:1120304',225301:'4:0020134',225302:'4:2230014',225305:'4:0040132',225601:'4:0040213',225702:'4:1120304',225802:'4:0020134',225901:'4:0040132',226001:'4:2230014',226101:'4:0020134',226102:'4:1321004',230001:'0:2201304',230002:'1:2201304',230003:'1:2201304',230004:'1:2201304',230005:'2:2201304',230006:'2:2201304',231109:'3:2201304',231139:'0:2201304',231201:'3:2201304',231231:'0:2201304',231305:'0:2201304',231527:'0:2201304',231603:'0:2201304',231610:'0:2201304',231705:'0:2201304',232707:'3:2201304',235003:'4:2203014',235102:'4:2201304',235202:'4:2201304',235205:'4:1203204',235402:'4:2200314',235501:'4:2201304',235602:'4:2201304',235704:'4:2201304',235801:'4:2203014',235902:'4:1203204',240001:'0:2214030',240002:'1:2214030',240003:'1:2214030',240004:'1:2214030',240005:'2:2214030',240006:'2:2214030',241104:'0:2214030',241303:'0:2214030',241614:'0:2214030',241711:'0:2214030',242513:'4:2204031',242715:'0:2214030',245101:'4:2214030',245303:'4:2204031',245507:'4:2214030',245605:'4:2204031',245903:'4:2204031',250001:'0:0041023',250002:'1:0041023',250003:'1:0041023',250004:'1:0041023',250005:'2:0041023',250006:'2:0041023',251101:'0:0041023',251216:'0:0041023',251503:'0:0041023',251601:'3:0041023',251707:'0:0041023',252711:'3:0041023',255204:'4:0021403',255401:'4:0042013',255503:'4:0021403',255506:'4:0041023',255603:'4:0001423',256002:'4:0023041'};
// the base stats of one memory on one level: exact from the table, else the rounded values per rarity
HFH.MEM_STATS = ['Quick', 'Power', 'Set', 'Block', 'Receive', 'Serve', 'Save'];
HFH.memStats = function (m, level, D, unbroken) {
  const out = {}; if (!m) return out;
  const L = level == null || level === '' || isNaN(+level) ? 80 : Math.max(1, Math.min(80, Math.round(+level)));
  const of = HFH.MEM_OF[m.id];
  if (of) {
    const [t, rung] = of.split(':'), [start, growth] = HFH.MEM_ATTR[+t][[20, 40, 60, 70].filter(x => L > x || (L === x && !unbroken)).length];
    HFH.MEM_STATS.forEach((st, i) => { const r = +rung[i]; out[st] = (start[r] + L * growth[r]) / 1000; });
    return out;
  }
  D = D || HFH.DATA;
  const vals = D.memBase[m.baseRarity] || D.memBase[m.rarity], order = D.memBase[m.order], mf = HFH.memLevelF(L);
  if (vals && order) order.forEach((st, i) => { for (const k of st === 'PowerQuick' ? ['Power', 'Quick'] : [st]) out[k] = (vals[i] || 0) * mf; });
  return out;
};
HFH.applyMemory = function (p, sim) {
  const mc = p.cfg.memory; if (!mc || !mc.id) return;
  const m = ((sim && sim.D) || HFH.DATA).memById[mc.id]; if (!m) return;   // 4.63.291: region data (Global values of a memory)
  const lv = mc.lv || 5;
  p.memory = m; p.memLv = lv;
  // base stats: the memory on its level (memory.level, without it Lv. 80)
  for (const [st, v] of Object.entries(HFH.memStats(m, mc.level, null, mc.unbroken))) sim.addBuff(p, 'mem:base:' + st, st, v, {mode: 'flat'});
  if (m.pos !== p.role) { p.memNote = 'Position passt nicht – nur Grundwerte'; return; }
  const P = i => pv(m.params[i], lv);
  const custom = HFH.MEMS[m.id] || (sim.cc['m' + m.id] && (HFH.MEMS_SR || {})[m.id]);   // SR memories: each with its own switch (proposal, off)
  if (custom) { p.memKind = 'full'; custom(HFH.kitApi(p, sim), P); return; }
  p.memKind = 'generic';
  const clauses = m.desc.replace(/\\n/g, ';').split(/;|\. /);
  for (const c of clauses) {
    if (/\bwhen|\bif\b|while|for every|each time|after|during|chance|until|lasting|stack|opponent|your side|your players|teammate/i.test(c)) continue;
    const mm = c.match(/increases? (?:the )?equipper'?s? ([A-Za-z\/ &]+?)(?: stat| stats)?(?: on sets)? by \{(\d+)\}%/i);
    if (!mm) continue;
    // 4.63.323: Global gives Reflex where the text of memory 240003 says Defense Technique (rule glNoyaMem)
    for (const w of mm[1].split(/ and |\/|, | & /)) { let st = HFH.statWord(w); if (st === 'DefTech' && m.id === 240003 && sim.cc.glNoyaMem && !sim.debJp) st = 'Reflex'; if (st) sim.addBuff(p, 'mem:' + st, st, P(+mm[2])); }
  }
};

// ------------------------------------------------------------- potentials
HFH.POT_SETS = ['Status EnH.', 'Morale Surge', 'Power Vibe', 'Power Rise', 'Precise Serve', 'Precise Set', 'Setter Dump', 'Rapid Quick Attack', 'Sharp Sense', 'Awareness EnH.', 'Precise Block', 'Block Movement', 'Assist Receive', 'Supreme Receive', 'Forceful Guard'];
HFH.POT_MAIN = {
  I: ['Power', 'Quick', 'Set', 'Block', 'Receive'],
  II: ['Power', 'Quick', 'Set', 'Serve', 'Awareness', 'Strength'],
  IV: ['Block', 'Receive', 'Save', 'Reflex', 'Spirit'],
  VI: ['Power', 'Quick', 'Set', 'Block', 'Receive', 'Serve', 'Save', 'AtkTech', 'DefTech']
};
HFH.POT_FIXED = {III: 'Serve', V: 'Receive'};
HFH.POT_SLOTS = ['I', 'II', 'III', 'IV', 'V', 'VI'];
HFH.POT_FLATSLOT = {I: true, III: true, V: true};
// Legendary potentials, read in game on 31.10.2026. Main value at +12: flat slots (I, III, V) 300, basic stats 35 %,
// Strength and Spirit 40 %, Awareness and Reflex 20 %, ATK and DEF Technique 15 %.
// +0 gives a fifth of that and every level adds a fifteenth: value = max * (level + 3) / 15 (e.g. Set 60 / 180 / 300, Serve % 7 / 21 / 35).
HFH.POT_MAINVAL = {pct: 35, Awareness: 20, Strength: 40, Reflex: 20, Spirit: 40, AtkTech: 15, DefTech: 15, flat: 300};
HFH.potMain = (st, lvl, flat) => (flat ? HFH.POT_MAINVAL.flat : (HFH.POT_MAINVAL[st] || HFH.POT_MAINVAL.pct)) * (Math.max(0, Math.min(12, +lvl || 0)) + 3) / 15;
// value of one substat roll; every extra roll adds the same value again (Reflex 1.6 / 3.2 / 4.8 %, never 1.7 %)
HFH.POT_SUB = {flat: 24, pct: 2, Awareness: 1.6, Reflex: 1.6, Strength: 3.2, Spirit: 3.2, AtkTech: 1.2, DefTech: 1.2};
HFH.POT_SEC = ['Awareness', 'Reflex', 'Strength', 'Spirit', 'AtkTech', 'DefTech'];
const SUBRX = /^(Serve|Block|Set|Quick|Power|Save|Receive)(Pct|Flat)$/;
HFH.potSubBase = k => { const m = String(k).match(SUBRX); return m ? (m[2] === 'Pct' ? HFH.POT_SUB.pct : HFH.POT_SUB.flat) : (HFH.POT_SUB[k] || 0); };
HFH.potLvl = (c, slot) => { const l = c && c.lvls && c.lvls[slot] != null ? c.lvls[slot] : (c && c.lvl != null ? c.lvl : 12); return Math.max(0, Math.min(12, Math.round(+l || 0))); };
// rolls per piece: 3 or 4 substats at +0, then one roll at +3, +6, +9 and +12 (a new substat while there are fewer than 4, otherwise +1 on one of them)
HFH.potRollRange = c => { let lo = 0, hi = 0; for (const s of HFH.POT_SLOTS) { const n = Math.floor(HFH.potLvl(c, s) / 3); lo += 3 + n; hi += 4 + n; } return [lo, hi]; };
// substats as roll counts {key: n}; older saves keep totals in c.subs, they are rounded to whole rolls
HFH.potRolls = c => {
  if (!c) return {};
  if (c.rolls) return c.rolls;
  const r = {};
  for (const [k, v] of Object.entries(c.subs || {})) { const b = HFH.potSubBase(k); if (!b) continue; const n = Math.round(+v / b); if (n > 0) r[k] = n; }
  return r;
};
HFH.potMainStat = (c, slot) => slot === 'I' ? (c.I || HFH.setStat(c.set4 || c.set2 || 'Status EnH.')) : (HFH.POT_FIXED[slot] || c[slot] || null);
// main stat of a piece on slot I: fixed by the piece's set, for all 15 sets (from the game, test 31.10.2026)
HFH.POT_SET_MAIN = {'Status EnH.': 'Power', 'Morale Surge': 'Power', 'Power Vibe': 'Power', 'Power Rise': 'Power', 'Precise Serve': 'Set',
  'Precise Set': 'Set', 'Rapid Quick Attack': 'Quick', 'Sharp Sense': 'Quick', 'Block Movement': 'Block', 'Forceful Guard': 'Block',
  'Assist Receive': 'Receive', 'Supreme Receive': 'Receive', 'Precise Block': 'Block', 'Setter Dump': 'Set', 'Awareness EnH.': 'Quick'};
HFH.setStat = set => HFH.POT_SET_MAIN[set] || 'Power';
// Team Cheer: collection Stat Buff (flat, every player) + deployed cheers (+basic stats on all 7, +Team Morale at kick-off)
HFH.applyCheer = function (sim) {
  const c = sim.team.cheer; if (!c) return;
  const buff = c.buff || {}, dep = (c.deploy || []).filter(Boolean);
  const basic = dep.reduce((a, d) => a + (+d.basic || 0), 0), morale = dep.reduce((a, d) => a + (+d.morale || 0), 0);
  for (const p of sim.players) for (const st of HFH.C.STATS) { const v = (+buff[st] || 0) + basic; if (v) sim.addBuff(p, 'cheer:' + st, st, v, {mode: 'flat'}); }
  if (morale > 0) { sim.morale = Math.min(99, sim.morale + morale); sim.cheerMorale = morale; }
  sim.cheerInfo = {basic, morale, deployed: dep.length};
};
// Potentials are entered like the in-game list "Player Potential -> Stat Buff": the totals of all six pieces, main stats and
// substats together, without the 2-/4-set bonuses. Keys: <Stat>Flat and <Stat>Pct for the 7 basic stats, plus Awareness,
// Reflex, Strength, Spirit, AtkTech and DefTech in %.
HFH.POT_BASIC = ['Power', 'Quick', 'Set', 'Serve', 'Receive', 'Block', 'Save'];
HFH.POT_BUFF_KEYS = [...HFH.POT_BASIC.flatMap(s => [s + 'Flat', s + 'Pct']), ...HFH.POT_SEC];
// older saves describe the six pieces (main stat and level per slot, substat rolls); they become the totals the game lists
HFH.potBuff = c => {
  if (!c) return {};
  if (c.buff) return c.buff;
  const out = {}, add = (k, v) => { if (v) out[k] = (out[k] || 0) + v; };
  for (const slot of HFH.POT_SLOTS) {
    const st = HFH.potMainStat(c, slot); if (!st) continue;
    const flat = !!HFH.POT_FLATSLOT[slot];
    add(flat ? st + 'Flat' : HFH.POT_SEC.includes(st) ? st : st + 'Pct', HFH.potMain(st, HFH.potLvl(c, slot), flat));
  }
  for (const [k, cnt] of Object.entries(HFH.potRolls(c))) add(k, HFH.potSubBase(k) * (+cnt || 0));
  for (const k of Object.keys(out)) out[k] = /Flat$/.test(k) ? Math.round(out[k]) : Math.round(out[k] * 10) / 10;
  return out;
};
// set -> number of pieces (2 and more): from the circle or the 4-set and 2-set of the list, plus the pieces below Legendary
// that an account import keeps apart (pot.low: the circle holds Legendary pieces only)
HFH.potSetsOf = c => {
  const n = {}, add = (s, k) => { if (s) n[s] = (n[s] || 0) + (+k || 0); };
  if (c && c.sets) for (const [s, k] of Object.entries(c.sets)) add(s, k);
  else if (c) { add(c.set4, 4); add(c.set2, 2); }
  for (const [s, k] of Object.entries((c && c.low && c.low.sets) || {})) add(s, k);
  for (const s of Object.keys(n)) if (n[s] < 2) delete n[s];
  return n;
};
// Percent values of potentials count on the base value only (mode 'base'), like the Stats Info screen in game.
HFH.applyPotential = function (p, sim) {
  const c = p.cfg.pot; if (!c) return;
  let n = 0;
  const buffs = Object.entries(HFH.potBuff(c)).concat(Object.entries((c.low && c.low.buff) || {}));
  for (const [k, v0] of buffs) {
    const v = +v0 || 0; if (!v) continue; n++;
    const m = String(k).match(SUBRX);
    if (m) sim.addBuff(p, 'pot:' + m[1] + ':' + n, m[1], v, {mode: m[2] === 'Pct' ? 'base' : 'flat'});
    else if (HFH.POT_SEC.includes(k)) sim.addBuff(p, 'pot:' + k + ':' + n, k, v);
  }
  // set bonuses: from the six pieces of the potential circle (also 2 + 2 + 2), otherwise from the 4-set and the 2-set of the list
  for (const [s, k] of Object.entries(HFH.potSetsOf(c))) HFH.potSet(p, sim, s, k);
};
HFH.potSet = function (p, sim, s, n) {
  const on = (e, fn) => sim.on(e, fn, p), me = a => a.actor === p;
  const two = {
    'Precise Serve': ['Set', 15], 'Precise Set': ['Set', 15], 'Power Vibe': ['Power', 15], 'Power Rise': ['Power', 15], 'Rapid Quick Attack': ['Quick', 15], 'Sharp Sense': ['Quick', 15],
    'Precise Block': ['Block', 15], 'Block Movement': ['Block', 15], 'Assist Receive': ['Receive', 15], 'Supreme Receive': ['Receive', 15], 'Morale Surge': ['Power', 15],
    'Awareness EnH.': ['Awareness', 7.5], 'Setter Dump': ['Set', 15], 'Forceful Guard': ['Reflex', 7.5], 'Status EnH.': ['Power', 15]
  }[s];
  if (two) sim.addBuff(p, 'set2:' + s, two[0], two[1], {mode: 'base'});
  if (n < 4) return;
  switch (s) {
    case 'Precise Serve': on('preAction', a => { if (me(a) && a.type === 'serve') a.techAdd = (a.techAdd || 0) + 15, sim.addBuff(p, 'ps4', 'AtkTech', 15, {dur: {touch: 1}}); }); break;
    case 'Precise Set': on('preAction', a => { if (me(a) && (a.type === 'set' || (sim.cc.psDump && a.type === 'dump'))) a.bonus.push({ref: 'Set', pct: 15}); }); break;
    case 'Power Vibe': sim.addBuff(p, 'pv4', 'Awareness', 15); on('preAction', a => { if (me(a) && HFH.isPower(a)) (a.critStr = (a.critStr || 0) + 10); }); break;
    case 'Power Rise': on('preAction', a => { if (me(a) && HFH.isPower(a)) sim.addBuff(p, 'pr4', 'AtkTech', 10, {dur: {nc: 1}}); }); on('score', e => { if (e.scorer === p && e.action && HFH.isPower(e.action)) sim.heal(p, 5, 'Power Rise'); }); break;
    case 'Rapid Quick Attack':
      on('preAction', a => { if (sim.flow('rq4Now') && me(a) && HFH.isQuick(a) && a.skill) sim.addBuff(p, 'rq4', 'Quick', 5, {max: 5}); });   // rule rq4Now
      on('action', a => { if (!sim.flow('rq4Now') && me(a) && HFH.isQuick(a)) sim.addBuff(p, 'rq4', 'Quick', 5, {max: 5}); }); break;
    case 'Sharp Sense': sim.addBuff(p, 'ss4', 'Awareness', 15); on('preAction', a => { if (me(a) && HFH.isQuick(a)) (a.critStr = (a.critStr || 0) + 10); }); break;
    case 'Precise Block': on('preAction', a => { if (me(a) && a.type === 'block' && a.opp && a.opp.sub === 'power') a.bonus.push({ref: 'Block', pct: 20}); }); break;
    case 'Block Movement': on('preAction', a => { if (me(a) && a.type === 'block' && sim.frontRow().some(q => q !== p && HFH.blockTypes(q))) a.bonus.push({ref: 'Block', pct: 20}); }); break;
    case 'Assist Receive': on('receiveEnd', e => { if (e.a.actor === p && !e.free && e.quality === 'PERFECT') sim.nextSpikeBonus = (sim.nextSpikeBonus || 0) + 30; }); break;   // 5052412 SelfFormulaIsCatch: not a free ball
    case 'Supreme Receive': on('preAction', a => { if (me(a) && a.type === 'receive' && a.opp && a.opp.sub === 'quick') a.bonus.push({ref: 'Receive', pct: 30}); }); break;
    case 'Morale Surge': on('action', a => { if (me(a) && a.type === 'spike') sim.addMorale(5); }); sim.aura({stat: 'Awareness', val: 10, on: q => q === p && sim.isAwakened()}); sim.aura({stat: 'Strength', val: 20, on: q => q === p && sim.isAwakened()}); break;
    case 'Awareness EnH.': sim.addBuff(p, 'ae4', 'Awareness', 22.5); on('action', a => { if (me(a) && a.crit) { sim.addBuff(p, 'ae4a', 'Awareness', -10, {max: 3}); sim.addBuff(p, 'ae4q', 'Quick', 5, {max: 3}); } }); break;
    case 'Setter Dump': sim.addBuff(p, 'sd4', 'Awareness', 10); on('preAction', a => { if (me(a) && a.type === 'dump') a.critStr = (a.critStr || 0) + 30; }); break;
    case 'Forceful Guard': sim.addBuff(p, 'fg4', 'Spirit', 15); on('action', a => { if (me(a) && a.crit && (a.type === 'receive' || a.type === 'block')) { p.st.fgNext = a.type; (p.st.fgW = p.st.fgW || {})[a.type] = true; } }); on('preAction', a => { if (me(a) && (a.isSkill || sim.cc.fgAll) && (sim.cc.fgOwn ? p.st.fgW && p.st.fgW[a.type] : p.st.fgNext)) { a.bonus.push({pct: 20}); p.st.fgNext = false; if (p.st.fgW) p.st.fgW[a.type] = false; } }); break;
    case 'Status EnH.': sim.aura({stat: 'Awareness', val: 10, on: q => q === p && q.stamina < 70}); on('heal', e => {
      if (e.p !== p) return;
      if (sim.cc.seHeal) { if (e.own || p.st.seAt === sim.actNo) return; p.st.seAt = sim.actNo; } else if (!(e.n > 0)) return;
      sim.addBuff(p, 'se4', 'Strength', 10, {max: 3}); }); break;
  }
};

// ------------------------------------------------------------- bonds
// bonds that only work when all members start the match, never later (08.11.2026, the user: Winter Sports, Korai and
// Hirugami, only works when both start together)
HFH.START_ONLY_BONDS = [1213];
HFH.applyBonds = function (sim) {
  // a libero who is never subbed in ("Libero für: Aus") does not count for bonds, also not later
  const liOff = sim.team.liberoFor === 'off' && sim.libero ? sim.libero : null;
  const starters = new Set(sim.players.filter(p => p.starter && p !== liOff).map(p => p.id));
  const all = new Set(sim.players.filter(p => p !== liOff).map(p => p.id));
  const pool = sim.cc.benchBonds ? all : starters;
  sim.activeBonds = [];
  const meets = (b, has) => b.id === 1183 ? has(5402) && b.chars.filter(c => has(c)).length >= 2 : b.chars.every(c => has(c));
  // A bond works only while all its members stand on the court (the test video "School festival Bond Buff", 03.11.2026: after
  // Ushijima (School Festival) was subbed out, the bond's "Strength&Spirit Stat Up – Player Bond" was gone, although Oikawa and
  // Iwaizumi were still on the court). The bond's handlers, auras, cooldown changes and combo skills check that live; buffs it
  // gives once at activation are taken away while it is off and come back when all members stand on the court again.
  const activate = (b, late) => {
    const star = (sim.team.bondStars && sim.team.bondStars[b.id]) || sim.team.bondStar || 5;
    const fn = HFH.BONDS[b.id];
    sim.activeBonds.push({id: b.id, name: b.name, kind: fn ? 'full' : 'text', late: !!late});
    if (!fn) return;
    const ends = sim.cc.bondsEndOnExit !== false && !sim.cc.benchBonds;
    const mem = b.chars.map(id => sim.players.filter(q => q.id === id)), onc = l => { for (const q of l) if (q.onCourt) return true; return false; };
    const live = b.id === 1183 ? () => !ends || meets(b, id => sim.players.some(q => q.id === id && q.onCourt)) : () => { if (!ends) return true; for (const l of mem) if (!onc(l)) return false; return true; };
    const statics = [], before = new Map(sim.players.map(q => [q, q.skills.length]));
    let inAct = true;
    const w = new Proxy(sim, {get(t, k) {
      // a part of a bond that keeps working once the bond has started, also with a member off the court
      if (k === 'always') return t;
      if (k === 'on') return (e, h, o) => t.on(e, (...a) => (live() ? h(...a) : undefined), o);
      if (k === 'aura') return d => { const on0 = d.on; d.on = q => live() && (on0 ? on0(q) : true); return t.aura(d); };
      if (k === 'addCdMod') return (sk, v, src) => sk.cdMods.push({get v() { return live() ? v : 0; }, src});
      if (k === 'addBuff') return (...a) => { if (inAct) statics.push(a); return t.addBuff(...a); };
      const v = t[k]; return typeof v === 'function' ? v.bind(t) : v;
    }});
    sim.withSrc({kind: 'bond', name: b.name, id: b.id}, () => fn(w, i => pv(b.params[i], star), b));
    inAct = false;
    for (const q of sim.players) for (const sk of q.skills.slice(before.get(q))) { const c = sk.cond; sk.cond = (...a) => live() && (!c || c(...a)); }
    // 4.63.250: buffs a bond gave once stay when a member leaves (Garena sends no removal for them: captures garena2, hfa_1, hfa_3,
    // hfa_series1, private server docs/garena-abgleich.md); its handlers, auras and combos still stop. bondBuffsStay: false = old way
    if (ends && statics.length && sim.cc.bondBuffsStay === false) {
      let on = true;
      sim.on('turnStart', () => {
        const now = live(); if (now === on) return; on = now;
        for (const a of statics) { const [p, key] = a; if (!now) p.buffs = p.buffs.filter(x => x.key !== key && !String(x.key).startsWith(key + ':')); else sim.addBuff(...a); }
      });
    }
  };
  const later = [];
  for (const b of HFH.DATA.bonds) {
    if (meets(b, id => pool.has(id))) activate(b);
    else if (sim.cc.bondsOnEntry !== false && !(HFH.START_ONLY_BONDS || []).includes(b.id) && meets(b, id => all.has(id))) later.push(b);
  }
  // for the bond panel: the bonds the libero would bring if he were subbed in
  if (liOff) {
    const withLi = new Set([...pool, liOff.id]);
    sim.liberoOffBonds = HFH.DATA.bonds.filter(b => b.chars.includes(liOff.id) && meets(b, id => withLi.has(id)) && !meets(b, id => pool.has(id))).map(b => b.name);
  }
  // a bond whose members were not all on the court at kick-off starts as soon as they stand on it together, at the start of a
  // rally (a friend's CC video, 02.11.2026: "Competitive Power Up – Source: Term-End" was in the buff window in rally 3 after
  // Kenma TE came on for rally 3, and not in rally 2 while he sat on the bench); since 4.45 it stops when one of them leaves
  if (later.length) sim.on('turnStart', () => {
    for (let i = later.length - 1; i >= 0; i--) {
      const b = later[i];
      if (!meets(b, id => sim.players.some(q => q.id === id && q.onCourt))) continue;
      // its own "at the start of each rally" effects already count for this rally (up to 4.56 only from the next one: the
      // handlers it registers here were not part of this turnStart any more)
      const hs = sim.handlers.turnStart || [], n0 = hs.length;
      later.splice(i, 1); activate(b, true); sim.L(`Bond ${b.name} aktiv (alle Mitglieder auf dem Feld)`);
      const prev = sim.curSrc;
      for (const h of (sim.handlers.turnStart || []).slice(n0)) { sim.curSrc = h.src || prev; h.fn({}, sim); }
      sim.curSrc = prev;
    }
  });
};
HFH.applySchools = function (sim) {
  const cnt = {};
  for (const p of sim.players.filter(p => p.starter)) cnt[p.school] = (cnt[p.school] || 0) + 1;
  const s = Object.keys(cnt).find(k => cnt[k] >= 4 && k !== 'Kamomedai');
  if (!s) return;
  sim.activeSchool = s;
  const all = q => q.onCourt;
  // rule schoolStart (captures 11/12 2026, 107 matches with the bonus): the game gives the bonus to the players who start the match
  // (the libero too, nobody on the bench) as a share of the card's bare base value, once in the start value and once more at the
  // beginning of the match (Korai Power 7,391.4 -> 7,684.2 -> 7,977.0 = twice 15 % of 1,952). schuleImStartwert: start values out of a
  // capture already hold the first of the two.
  const twice = sim.cc.schoolStart && ['Karasuno', 'Aoba Johsai', 'Nekoma', 'Date Kogyo', 'Johzenji'].includes(s),
    // the second one does not count Futakuchi (After-School) and Kenma (Term-End): with them as the fourth player it never came (51 and 3 matches)
    inUp = q => q.onCourt || q.isLibero || q.replaced,
    four = () => { let c = 0; for (const p of sim.players) if (p.school === s && p.id !== 5104 && p.id !== 5801 && inUp(p)) c++; return c >= 4; }, inStart = !!(sim.team && sim.team.schuleImStartwert);
  const A = (stat, v) => { if (!twice) { sim.aura({stat, val: v, on: all}); return; }
    // first: part of the start value, the percentages of the match count on it; second: a fixed value on top, they do not (Korai: every 5 % stack is 307.2 = 5 % of 6,144.25, not of 6,437)
    if (!inStart) for (const q of sim.players) if (q.starter) sim.addBuff(q, 'school:' + s, stat, v, {mode: 'base'});
    // second: for the same starters, only while four of the school are in the line-up (a player replaced by the libero and the libero count, a player who was subbed out does not)
    for (const t of stat === 'PowerQuick' ? ['Power', 'Quick'] : [stat]) sim.aura({stat: t, mode: 'flat', val: q => q.base[t] * v / 100, on: q => q.starter && inUp(q) && four()}); };
  switch (s) {
    case 'Karasuno': A('PowerQuick', 10); break;
    case 'Aoba Johsai': A('Power', 15); break;
    case 'Nekoma': A('Receive', 15); break;
    case 'Date Kogyo': A('Block', 15); break;
    case 'Shiratorizawa': A('Awareness', 10); A('Strength', 10); break;
    case 'Fukurodani': sim.on('matchStart', () => sim.addMorale(20)); break;
    case 'Inarizaki': A('AtkTech', 5); A('DefTech', 5); break;
    case 'Johzenji': A('PowerQuick', 5); break;
  }
};

// ------------------------------------------------------------- Rating-Rechner order (06.11.2026)
// Who keeps the court and who scores, from n quick matches of the team (the same team config and rules as „Simulieren“).
// Per player: court = share of the rallies he is on the court, end = share of the matches he is on the court at the end,
// share = his share of the team's score, starter, subbed (a sub takes him out), libero (he starts, but the libero stands
// in his place the whole match). Sorted: first the players on the court at the end of the match (end >= 0.5), then the
// others; in each group the higher score share first. The Rating-Rechner hands its pieces out in this order.
HFH.rcPriority = function (D, team, cc, n, seed) {
  n = n || 30; const acc = {};
  for (let i = 0; i < n; i++) {
    const sim = new HFH.Sim(D, JSON.parse(JSON.stringify(team)), cc || {}, (seed || 7000) + i * 7919, {});
    // ball contacts (12.11.2026, for the priority in the Rating-Rechner): every action of a player (serve, receive, set, spike, block, save)
    const tch = {}; sim.on('action', a => { if (a.actor && a.actor.id != null) tch[a.actor.id] = (tch[a.actor.id] || 0) + 1; });
    const r = sim.run(), tot = r.per.reduce((a, x) => a + (x.power || 0), 0) || 1;
    for (const x of r.per) { const a = acc[x.id] = acc[x.id] || {id: x.id, court: 0, rallies: 0, end: 0, share: 0, touch: 0}; a.court += x.court || 0; a.rallies += r.rallies || 0; a.end += x.end ? 1 : 0; a.share += (x.power || 0) / tot; a.touch += tch[x.id] || 0; }
  }
  const outs = new Set((team.subs || []).map(s => +s.out)), starters = new Set(Object.values(team.slots || {}).filter(Boolean).map(p => +p.id));
  return Object.values(acc).map(a => ({id: a.id, court: a.rallies ? a.court / a.rallies : 0, end: a.end / n, share: a.share / n, touch: a.touch / n,
    starter: starters.has(a.id), subbed: outs.has(a.id), libero: starters.has(a.id) && a.court === 0}))
    .sort((x, y) => ((y.end >= 0.5) - (x.end >= 0.5)) || (y.share - x.share));
};

// ------------------------------------------------------------- collection bonds (hfh-builder: Bonds -> Collection)
// Every bond member with a stat gets +5/7/9/12/15 on it and +1..5 % of the base value (collection level 1..5).
// They belong to the account, so they count without deploying the partners. Each bond has its own level in game
// (on a second account the same player had bonds at level 5 and at level 1). A bond's level: team.collLvs[bondId] (chosen
// by hand, only upwards of a computed level), else team.collAuto[bondId] (from what you own, HFH.collAuto), else team.collLv (default 5, 0 = off).
HFH.collOf = id => (HFH.DATA && HFH.DATA.collections || []).filter(b => b.chars[id]).map(b => ({b, stat: b.chars[id]}));
HFH.collLevel = (team, id) => {
  const per = team && team.collLvs && id != null ? team.collLvs[id] : null;
  const auto = team && team.collAuto && id != null ? team.collAuto[id] : null;
  // computed from your players (stars) first, like the resonance (09.11.2026). A level by hand where nothing is computed,
  // and above a computed level from 1 up (4.63.124: right after a rank-up the computed level can be one too low); a bond
  // computed as 0 (a member you do not own) stays off. 4.63.180: unless the level was read by the bot in the Bond Gallery
  // (team.collScan): a scan of only the players from Lv.40 on leaves the low cards out, so their bonds came out as 0
  // although they are on in the game (second account, 17.11.2026). A level chosen by hand still does not switch one on.
  const hasA = auto != null && auto !== '', hasP = per != null && per !== '';
  const v = hasA ? ((+auto > 0 || team.collScan) && hasP ? Math.max(+auto, +per) : auto) : hasP ? per : team && team.collLv;
  return v == null || v === '' ? 5 : Math.max(0, Math.min(5, Math.round(+v || 0)));
};
// Levels from what you own (06.11.2026): a bond counts once you own all its members ("receives stat bonuses by obtaining
// all players in a bond group"; JP guide: 「該当するメンバー全員を獲得すると解放される」), and its level follows the lowest
// rank among them: rank 2 (as from the gacha) Lv 1, all members rank 3 Lv 2, rank 4 Lv 3, rank 5 Lv 4, rank 6 Lv 5
// (JP guide on bond levels: 「該当するメンバー全員がランク3になるとLv.2に、…ランク6になるとLv.5に上がる」).
// The simulator stores a player's level, not his rank. Each rank caps the level (rank 2 Lv 20, 3 Lv 40, 4 Lv 60,
// 5 Lv 70, 6 Lv 80), so a level above a cap needs the next rank: Lv 1-20 -> bond Lv 1, 21-40 -> 2, 41-60 -> 3,
// 61-70 -> 4, 71-80 -> 5. Right after a rank-up the level still sits on the old cap (20/40/60/70); then the
// level says one rank too few, and a level chosen by hand (team.collLvs) fixes that bond.
HFH.RANK_CAPS = [20, 40, 60, 70];
HFH.bondLvOf = lv => 1 + HFH.RANK_CAPS.filter(c => +lv > c).length;
// lvOf(charId): the level of that character if you own him, else null. Returns {bondId: 0..5} for every collection bond.
HFH.collAuto = lvOf => {
  const o = {};
  for (const b of (HFH.DATA && HFH.DATA.collections) || []) {
    let L = 5;
    for (const id of Object.keys(b.chars)) {
      const lv = lvOf(+id);
      if (lv == null || lv === false) { L = 0; break; }
      L = Math.min(L, HFH.bondLvOf(lv));
    }
    o[b.id] = L;
  }
  return o;
};
// Bond level from the stars (rank) like in the game (Emder, 09.11.2026): the lowest stars among the members, 2 stars Lv 1 ...
// 6 stars Lv 5. Without stars (old scan, player added by hand) the level is estimated from the player level as above.
HFH.bondLvOfStars = st => Math.max(1, Math.min(5, Math.round(+st) - 1));
HFH.collAutoFrom = memberOf => {
  const o = {};
  for (const b of (HFH.DATA && HFH.DATA.collections) || []) {
    let L = 5;
    for (const id of Object.keys(b.chars)) {
      const m = memberOf(+id);
      if (!m) { L = 0; break; }
      L = Math.min(L, +m.stars > 0 ? HFH.bondLvOfStars(m.stars) : HFH.bondLvOf(m.lv || 1));
    }
    o[b.id] = L;
  }
  return o;
};
HFH.collBonus = (L, base) => { const t = HFH.DATA.collLevels; return L && t ? t.flat[L] + base * t.pct[L] / 100 : 0; };
// Which of them can be active (rule collOut, 4.63.323): a bond works once the account holds all its members. So in a Global match a bond
// with a member Global does not have yet stays off, and the bonds only Japan's gallery has (b.jp) count with Japan's newest cards only. A
// level computed from the cards you own counts everywhere. false: every bond of the common list, as up to 4.63.322
HFH.collOut = (b, sim) => {
  if (sim.cc && sim.cc.collOut === false) return !b.jp;
  if (sim.debJp || (sim.team && sim.team.collAuto && +sim.team.collAuto[b.id] > 0)) return true;
  return !b.jp && (!!(sim.D && sim.D.glf) || Object.keys(b.chars).every(id => HFH.isGlobal(+id)));
};
HFH.applyCollection = function (p, sim) {
  const t = HFH.DATA.collLevels; if (!t) return;
  for (const {b, stat} of HFH.collOf(p.id)) {
    const L = HFH.collOut(b, sim) ? HFH.collLevel(sim.team, b.id) : 0; if (!L) continue;
    sim.addBuff(p, 'coll:' + b.id, stat, t.flat[L], {mode: 'flat'});
    sim.addBuff(p, 'collp:' + b.id, stat, t.pct[L], {mode: 'base'});
  }
};
// Skill Resonance: basic stats in %, on the base value. The tier comes from the skill levels (HFH.resFromSkills), the
// tiers and the bonus per tier depend on the rarity (HFH.RES_RULES in engine.js): SP and UR +13 %, SSR +10 %, SR +6 % on
// I, III and V (II and IV are the R2/R4 skill effects, VI gives nothing), N +2 % on each of its three tiers, R estimated +4 %.
HFH.resPct = rarity => Math.max(...HFH.resRule(rarity).basic);
HFH.resBasic = (R, rarity) => HFH.resRule(rarity).basic.slice(0, Math.max(0, +R || 0)).reduce((a, v) => a + v, 0);
HFH.applyResonance = function (p, sim) { const v = HFH.resBasic(p.R, p.rarity); if (v) sim.addBuff(p, 'res:basic', 'Basic', v, {mode: 'base'}); };
// Training (4.63.100, game files): table train, one row per card and step. Steps 1 to 6 give stats, step 7 unlocks the
// training skill S3 (skilllist unlockcondition "2,7"); the client adds the steps in order up to the card's training level
// (PlayerAttributeUtility.BuildTrainAttr): a flat value on a basic stat, +6.5 % of the white value (attribute ids 200+),
// or +5 points on a bonus stat. So a card whose S3 is unlocked has all six. Checked on Stats Info of Korai (Winter Sports),
// 11.11.2026, training complete: with these values the four trained stats leave the same small rest as the three
// untrained ones (60 to 160), with the old estimate they were 270 to 450 short. The old estimate: +4.4 % on every basic
// stat for SP only, fitted on 6 SP players (31.10.2026); it stays for SP cards the game files do not have.
// Applied from R up (4.63.102; R cards have the lock too, screenshot Narita 11.11.2026: "Training Required", Serve +158).
// S3 unlocked (level > 0): all six steps. S3 locked: the first cfg.train steps (0 to 6, default 0). N cards have no training.
// Rule "training" switches it off. [stat, value, mode]: 'flat' = points, 'base' = % of the white value.
HFH.TRAIN = {
  1101: [['Block', 220, 'flat'], ['Receive', 220, 'flat'], ['Power', 6.5, 'base'], ['Serve', 220, 'flat'], ['Power', 220, 'flat'], ['Receive', 6.5, 'base']],
  1102: [['Power', 186, 'flat'], ['Serve', 186, 'flat'], ['Set', 6.5, 'base'], ['Block', 186, 'flat'], ['Set', 186, 'flat'], ['Serve', 6.5, 'base']],
  1103: [['Receive', 220, 'flat'], ['Power', 220, 'flat'], ['Serve', 6.5, 'base'], ['Block', 220, 'flat'], ['Serve', 220, 'flat'], ['Power', 6.5, 'base']],
  1104: [['Set', 220, 'flat'], ['Receive', 220, 'flat'], ['Save', 6.5, 'base'], ['Reflex', 5, 'flat'], ['Save', 220, 'flat'], ['Receive', 6.5, 'base']],
  1105: [['Block', 220, 'flat'], ['Power', 220, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 220, 'flat'], ['Receive', 220, 'flat'], ['Power', 6.5, 'base']],
  1106: [['Block', 186, 'flat'], ['Receive', 186, 'flat'], ['Power', 6.5, 'base'], ['Serve', 186, 'flat'], ['Power', 186, 'flat'], ['Receive', 6.5, 'base']],
  1107: [['Receive', 158, 'flat'], ['Power', 158, 'flat'], ['Serve', 6.5, 'base'], ['Block', 158, 'flat'], ['Serve', 158, 'flat'], ['Power', 6.5, 'base']],
  1108: [['Serve', 158, 'flat'], ['Block', 158, 'flat'], ['Quick', 6.5, 'base'], ['Receive', 158, 'flat'], ['Quick', 158, 'flat'], ['Block', 6.5, 'base']],
  1109: [['Quick', 250, 'flat'], ['Set', 250, 'flat'], ['Serve', 6.5, 'base'], ['Block', 250, 'flat'], ['Serve', 250, 'flat'], ['Set', 6.5, 'base']],
  1110: [['Save', 220, 'flat'], ['Quick', 220, 'flat'], ['Block', 6.5, 'base'], ['Receive', 220, 'flat'], ['Block', 220, 'flat'], ['Quick', 6.5, 'base']],
  1111: [['Serve', 220, 'flat'], ['Block', 220, 'flat'], ['Quick', 6.5, 'base'], ['Receive', 220, 'flat'], ['Quick', 220, 'flat'], ['Block', 6.5, 'base']],
  1112: [['Quick', 186, 'flat'], ['Serve', 186, 'flat'], ['Set', 6.5, 'base'], ['Block', 186, 'flat'], ['Set', 186, 'flat'], ['Serve', 6.5, 'base']],
  1131: [['Block', 186, 'flat'], ['Receive', 186, 'flat'], ['Power', 6.5, 'base'], ['Serve', 186, 'flat'], ['Power', 186, 'flat'], ['Receive', 6.5, 'base']],
  1133: [['Receive', 186, 'flat'], ['Power', 186, 'flat'], ['Serve', 6.5, 'base'], ['Block', 186, 'flat'], ['Serve', 186, 'flat'], ['Power', 6.5, 'base']],
  1134: [['Set', 186, 'flat'], ['Receive', 186, 'flat'], ['Save', 6.5, 'base'], ['Reflex', 5, 'flat'], ['Save', 186, 'flat'], ['Receive', 6.5, 'base']],
  1135: [['Block', 186, 'flat'], ['Power', 186, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 186, 'flat'], ['Receive', 186, 'flat'], ['Power', 6.5, 'base']],
  1136: [['Block', 158, 'flat'], ['Receive', 158, 'flat'], ['Power', 6.5, 'base'], ['Serve', 158, 'flat'], ['Power', 158, 'flat'], ['Receive', 6.5, 'base']],
  1139: [['Quick', 220, 'flat'], ['Set', 220, 'flat'], ['Serve', 6.5, 'base'], ['Block', 220, 'flat'], ['Serve', 220, 'flat'], ['Set', 6.5, 'base']],
  1140: [['Save', 186, 'flat'], ['Quick', 186, 'flat'], ['Block', 6.5, 'base'], ['Receive', 186, 'flat'], ['Block', 186, 'flat'], ['Quick', 6.5, 'base']],
  1141: [['Serve', 186, 'flat'], ['Block', 186, 'flat'], ['Quick', 6.5, 'base'], ['Receive', 186, 'flat'], ['Quick', 186, 'flat'], ['Block', 6.5, 'base']],
  1142: [['Quick', 158, 'flat'], ['Serve', 158, 'flat'], ['Set', 6.5, 'base'], ['Block', 158, 'flat'], ['Set', 158, 'flat'], ['Serve', 6.5, 'base']],
  1201: [['Power', 250, 'flat'], ['Serve', 250, 'flat'], ['Set', 6.5, 'base'], ['Block', 250, 'flat'], ['Set', 250, 'flat'], ['Serve', 6.5, 'base']],
  1202: [['Serve', 186, 'flat'], ['Block', 186, 'flat'], ['Quick', 6.5, 'base'], ['Receive', 186, 'flat'], ['Quick', 186, 'flat'], ['Block', 6.5, 'base']],
  1203: [['Block', 186, 'flat'], ['Receive', 186, 'flat'], ['Power', 6.5, 'base'], ['Serve', 186, 'flat'], ['Power', 186, 'flat'], ['Receive', 6.5, 'base']],
  1204: [['Block', 220, 'flat'], ['Power', 220, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 220, 'flat'], ['Receive', 220, 'flat'], ['Power', 6.5, 'base']],
  1206: [['Power', 186, 'flat'], ['Serve', 186, 'flat'], ['Set', 6.5, 'base'], ['Block', 186, 'flat'], ['Set', 186, 'flat'], ['Serve', 6.5, 'base']],
  1207: [['Set', 186, 'flat'], ['Receive', 186, 'flat'], ['Save', 6.5, 'base'], ['Reflex', 5, 'flat'], ['Save', 186, 'flat'], ['Receive', 6.5, 'base']],
  1212: [['Save', 186, 'flat'], ['Quick', 186, 'flat'], ['Block', 6.5, 'base'], ['Receive', 186, 'flat'], ['Block', 186, 'flat'], ['Quick', 6.5, 'base']],
  1213: [['Block', 186, 'flat'], ['Power', 186, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 186, 'flat'], ['Receive', 186, 'flat'], ['Power', 6.5, 'base']],
  1216: [['Receive', 220, 'flat'], ['Power', 220, 'flat'], ['Serve', 6.5, 'base'], ['Block', 220, 'flat'], ['Serve', 220, 'flat'], ['Power', 6.5, 'base']],
  1231: [['Power', 220, 'flat'], ['Serve', 220, 'flat'], ['Set', 6.5, 'base'], ['Block', 220, 'flat'], ['Set', 220, 'flat'], ['Serve', 6.5, 'base']],
  1234: [['Block', 186, 'flat'], ['Power', 186, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 186, 'flat'], ['Receive', 186, 'flat'], ['Power', 6.5, 'base']],
  1246: [['Receive', 186, 'flat'], ['Power', 186, 'flat'], ['Serve', 6.5, 'base'], ['Block', 186, 'flat'], ['Serve', 186, 'flat'], ['Power', 6.5, 'base']],
  1301: [['Serve', 250, 'flat'], ['Block', 250, 'flat'], ['Quick', 6.5, 'base'], ['Receive', 250, 'flat'], ['Quick', 250, 'flat'], ['Block', 6.5, 'base']],
  1302: [['Block', 186, 'flat'], ['Receive', 186, 'flat'], ['Power', 6.5, 'base'], ['Serve', 186, 'flat'], ['Power', 186, 'flat'], ['Receive', 6.5, 'base']],
  1303: [['Set', 220, 'flat'], ['Receive', 220, 'flat'], ['Save', 6.5, 'base'], ['Reflex', 5, 'flat'], ['Save', 220, 'flat'], ['Receive', 6.5, 'base']],
  1304: [['Block', 186, 'flat'], ['Power', 186, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 186, 'flat'], ['Receive', 186, 'flat'], ['Power', 6.5, 'base']],
  1305: [['Block', 220, 'flat'], ['Set', 220, 'flat'], ['Power', 6.5, 'base'], ['Serve', 220, 'flat'], ['Power', 220, 'flat'], ['Set', 6.5, 'base']],
  1306: [['Block', 186, 'flat'], ['Power', 186, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 186, 'flat'], ['Receive', 186, 'flat'], ['Power', 6.5, 'base']],
  1307: [['Serve', 186, 'flat'], ['Block', 186, 'flat'], ['Quick', 6.5, 'base'], ['Receive', 186, 'flat'], ['Quick', 186, 'flat'], ['Block', 6.5, 'base']],
  1309: [['Power', 186, 'flat'], ['Serve', 186, 'flat'], ['Set', 6.5, 'base'], ['Block', 186, 'flat'], ['Set', 186, 'flat'], ['Serve', 6.5, 'base']],
  1311: [['Serve', 220, 'flat'], ['Block', 220, 'flat'], ['Quick', 6.5, 'base'], ['Receive', 220, 'flat'], ['Quick', 220, 'flat'], ['Block', 6.5, 'base']],
  1312: [['Set', 158, 'flat'], ['Receive', 158, 'flat'], ['Save', 6.5, 'base'], ['Reflex', 5, 'flat'], ['Save', 158, 'flat'], ['Receive', 6.5, 'base']],
  1331: [['Serve', 220, 'flat'], ['Block', 220, 'flat'], ['Quick', 6.5, 'base'], ['Receive', 220, 'flat'], ['Quick', 220, 'flat'], ['Block', 6.5, 'base']],
  1333: [['Set', 186, 'flat'], ['Receive', 186, 'flat'], ['Save', 6.5, 'base'], ['Reflex', 5, 'flat'], ['Save', 186, 'flat'], ['Receive', 6.5, 'base']],
  1335: [['Block', 186, 'flat'], ['Set', 186, 'flat'], ['Power', 6.5, 'base'], ['Serve', 186, 'flat'], ['Power', 186, 'flat'], ['Set', 6.5, 'base']],
  1341: [['Serve', 186, 'flat'], ['Block', 186, 'flat'], ['Quick', 6.5, 'base'], ['Receive', 186, 'flat'], ['Quick', 186, 'flat'], ['Block', 6.5, 'base']],
  1401: [['Block', 158, 'flat'], ['Power', 158, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 158, 'flat'], ['Receive', 158, 'flat'], ['Power', 6.5, 'base']],
  1403: [['Serve', 158, 'flat'], ['Block', 158, 'flat'], ['Quick', 6.5, 'base'], ['Receive', 158, 'flat'], ['Quick', 158, 'flat'], ['Block', 6.5, 'base']],
  1404: [['Block', 158, 'flat'], ['Receive', 158, 'flat'], ['Power', 6.5, 'base'], ['Serve', 158, 'flat'], ['Power', 158, 'flat'], ['Receive', 6.5, 'base']],
  1405: [['Block', 158, 'flat'], ['Power', 158, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 158, 'flat'], ['Receive', 158, 'flat'], ['Power', 6.5, 'base']],
  1409: [['Block', 158, 'flat'], ['Set', 158, 'flat'], ['Power', 6.5, 'base'], ['Serve', 158, 'flat'], ['Power', 158, 'flat'], ['Set', 6.5, 'base']],
  1410: [['Save', 158, 'flat'], ['Quick', 158, 'flat'], ['Block', 6.5, 'base'], ['Receive', 158, 'flat'], ['Block', 158, 'flat'], ['Quick', 6.5, 'base']],
  1412: [['Set', 158, 'flat'], ['Receive', 158, 'flat'], ['Save', 6.5, 'base'], ['Reflex', 5, 'flat'], ['Save', 158, 'flat'], ['Receive', 6.5, 'base']],
  1501: [['Serve', 186, 'flat'], ['Block', 186, 'flat'], ['Quick', 6.5, 'base'], ['Receive', 186, 'flat'], ['Quick', 186, 'flat'], ['Block', 6.5, 'base']],
  1502: [['Power', 186, 'flat'], ['Set', 186, 'flat'], ['Serve', 6.5, 'base'], ['Block', 186, 'flat'], ['Serve', 186, 'flat'], ['Set', 6.5, 'base']],
  1503: [['Block', 220, 'flat'], ['Power', 220, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 220, 'flat'], ['Receive', 220, 'flat'], ['Power', 6.5, 'base']],
  1506: [['Serve', 220, 'flat'], ['Block', 220, 'flat'], ['Power', 6.5, 'base'], ['Receive', 220, 'flat'], ['Power', 220, 'flat'], ['Block', 6.5, 'base']],
  1507: [['Serve', 220, 'flat'], ['Block', 220, 'flat'], ['Quick', 6.5, 'base'], ['Receive', 220, 'flat'], ['Quick', 220, 'flat'], ['Block', 6.5, 'base']],
  1508: [['Block', 158, 'flat'], ['Power', 158, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 158, 'flat'], ['Receive', 158, 'flat'], ['Power', 6.5, 'base']],
  1511: [['Save', 158, 'flat'], ['Quick', 158, 'flat'], ['Block', 6.5, 'base'], ['Receive', 158, 'flat'], ['Block', 158, 'flat'], ['Quick', 6.5, 'base']],
  1512: [['Block', 186, 'flat'], ['Power', 186, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 186, 'flat'], ['Receive', 186, 'flat'], ['Power', 6.5, 'base']],
  1513: [['Set', 158, 'flat'], ['Receive', 158, 'flat'], ['Save', 6.5, 'base'], ['Reflex', 5, 'flat'], ['Save', 158, 'flat'], ['Receive', 6.5, 'base']],
  1527: [['Block', 220, 'flat'], ['Set', 220, 'flat'], ['Power', 6.5, 'base'], ['Serve', 220, 'flat'], ['Power', 220, 'flat'], ['Set', 6.5, 'base']],
  1533: [['Block', 186, 'flat'], ['Power', 186, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 186, 'flat'], ['Receive', 186, 'flat'], ['Power', 6.5, 'base']],
  1536: [['Serve', 186, 'flat'], ['Block', 186, 'flat'], ['Power', 6.5, 'base'], ['Receive', 186, 'flat'], ['Power', 186, 'flat'], ['Block', 6.5, 'base']],
  1537: [['Serve', 186, 'flat'], ['Block', 186, 'flat'], ['Quick', 6.5, 'base'], ['Receive', 186, 'flat'], ['Quick', 186, 'flat'], ['Block', 6.5, 'base']],
  1557: [['Block', 186, 'flat'], ['Set', 186, 'flat'], ['Power', 6.5, 'base'], ['Serve', 186, 'flat'], ['Power', 186, 'flat'], ['Set', 6.5, 'base']],
  1601: [['Receive', 250, 'flat'], ['Power', 250, 'flat'], ['Serve', 6.5, 'base'], ['Block', 250, 'flat'], ['Serve', 250, 'flat'], ['Power', 6.5, 'base']],
  1603: [['Power', 220, 'flat'], ['Serve', 220, 'flat'], ['Set', 6.5, 'base'], ['Block', 220, 'flat'], ['Set', 220, 'flat'], ['Serve', 6.5, 'base']],
  1604: [['Block', 220, 'flat'], ['Power', 220, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 220, 'flat'], ['Receive', 220, 'flat'], ['Power', 6.5, 'base']],
  1605: [['Serve', 220, 'flat'], ['Block', 220, 'flat'], ['Quick', 6.5, 'base'], ['Receive', 220, 'flat'], ['Quick', 220, 'flat'], ['Block', 6.5, 'base']],
  1608: [['Block', 220, 'flat'], ['Power', 220, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 220, 'flat'], ['Receive', 220, 'flat'], ['Power', 6.5, 'base']],
  1610: [['Power', 220, 'flat'], ['Set', 220, 'flat'], ['Serve', 6.5, 'base'], ['Block', 220, 'flat'], ['Serve', 220, 'flat'], ['Set', 6.5, 'base']],
  1612: [['Serve', 186, 'flat'], ['Block', 186, 'flat'], ['Quick', 6.5, 'base'], ['Receive', 186, 'flat'], ['Quick', 186, 'flat'], ['Block', 6.5, 'base']],
  1614: [['Set', 220, 'flat'], ['Receive', 220, 'flat'], ['Save', 6.5, 'base'], ['Reflex', 5, 'flat'], ['Save', 220, 'flat'], ['Receive', 6.5, 'base']],
  1702: [['Serve', 220, 'flat'], ['Block', 220, 'flat'], ['Quick', 6.5, 'base'], ['Receive', 220, 'flat'], ['Quick', 220, 'flat'], ['Block', 6.5, 'base']],
  1703: [['Block', 186, 'flat'], ['Power', 186, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 186, 'flat'], ['Receive', 186, 'flat'], ['Power', 6.5, 'base']],
  1704: [['Receive', 250, 'flat'], ['Power', 250, 'flat'], ['Serve', 6.5, 'base'], ['Block', 250, 'flat'], ['Serve', 250, 'flat'], ['Power', 6.5, 'base']],
  1705: [['Power', 220, 'flat'], ['Set', 220, 'flat'], ['Serve', 6.5, 'base'], ['Block', 220, 'flat'], ['Serve', 220, 'flat'], ['Set', 6.5, 'base']],
  1707: [['Save', 220, 'flat'], ['Power', 220, 'flat'], ['Block', 6.5, 'base'], ['Receive', 220, 'flat'], ['Block', 220, 'flat'], ['Power', 6.5, 'base']],
  1711: [['Set', 220, 'flat'], ['Receive', 220, 'flat'], ['Save', 6.5, 'base'], ['Reflex', 5, 'flat'], ['Save', 220, 'flat'], ['Receive', 6.5, 'base']],
  1712: [['Serve', 158, 'flat'], ['Block', 158, 'flat'], ['Quick', 6.5, 'base'], ['Receive', 158, 'flat'], ['Quick', 158, 'flat'], ['Block', 6.5, 'base']],
  2001: [['Block', 158, 'flat'], ['Receive', 158, 'flat'], ['Power', 6.5, 'base'], ['Serve', 158, 'flat'], ['Power', 158, 'flat'], ['Receive', 6.5, 'base']],
  2021: [['Block', 158, 'flat'], ['Power', 158, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 158, 'flat'], ['Receive', 158, 'flat'], ['Power', 6.5, 'base']],
  2201: [['Receive', 220, 'flat'], ['Power', 220, 'flat'], ['Serve', 6.5, 'base'], ['Block', 220, 'flat'], ['Serve', 220, 'flat'], ['Power', 6.5, 'base']],
  2202: [['Serve', 158, 'flat'], ['Block', 158, 'flat'], ['Quick', 6.5, 'base'], ['Receive', 158, 'flat'], ['Quick', 158, 'flat'], ['Block', 6.5, 'base']],
  2203: [['Power', 186, 'flat'], ['Set', 186, 'flat'], ['Serve', 6.5, 'base'], ['Block', 186, 'flat'], ['Serve', 186, 'flat'], ['Set', 6.5, 'base']],
  2204: [['Block', 186, 'flat'], ['Power', 186, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 186, 'flat'], ['Receive', 186, 'flat'], ['Power', 6.5, 'base']],
  2205: [['Save', 158, 'flat'], ['Quick', 158, 'flat'], ['Block', 6.5, 'base'], ['Receive', 158, 'flat'], ['Block', 158, 'flat'], ['Quick', 6.5, 'base']],
  2207: [['Block', 158, 'flat'], ['Power', 158, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 158, 'flat'], ['Receive', 158, 'flat'], ['Power', 6.5, 'base']],
  2211: [['Set', 158, 'flat'], ['Receive', 158, 'flat'], ['Save', 6.5, 'base'], ['Reflex', 5, 'flat'], ['Save', 158, 'flat'], ['Receive', 6.5, 'base']],
  2510: [['Serve', 280, 'flat'], ['Power', 280, 'flat'], ['Receive', 6.5, 'base'], ['Block', 280, 'flat'], ['Receive', 280, 'flat'], ['Power', 6.5, 'base']],
  2513: [['Save', 280, 'flat'], ['Receive', 280, 'flat'], ['Set', 6.5, 'base'], ['Reflex', 5, 'flat'], ['Set', 280, 'flat'], ['Receive', 6.5, 'base']],
  2605: [['Receive', 250, 'flat'], ['Power', 250, 'flat'], ['Serve', 6.5, 'base'], ['Block', 250, 'flat'], ['Serve', 250, 'flat'], ['Power', 6.5, 'base']],
  2606: [['Quick', 250, 'flat'], ['Block', 250, 'flat'], ['Serve', 6.5, 'base'], ['Receive', 250, 'flat'], ['Serve', 250, 'flat'], ['Block', 6.5, 'base']],
  2701: [['Set', 220, 'flat'], ['Receive', 220, 'flat'], ['Save', 6.5, 'base'], ['Reflex', 5, 'flat'], ['Save', 220, 'flat'], ['Receive', 6.5, 'base']],
  2702: [['Serve', 186, 'flat'], ['Block', 186, 'flat'], ['Quick', 6.5, 'base'], ['Receive', 186, 'flat'], ['Quick', 186, 'flat'], ['Block', 6.5, 'base']],
  2704: [['Receive', 220, 'flat'], ['Power', 220, 'flat'], ['Serve', 6.5, 'base'], ['Block', 220, 'flat'], ['Serve', 220, 'flat'], ['Power', 6.5, 'base']],
  2705: [['Block', 220, 'flat'], ['Power', 220, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 220, 'flat'], ['Receive', 220, 'flat'], ['Power', 6.5, 'base']],
  2707: [['Quick', 250, 'flat'], ['Serve', 250, 'flat'], ['Set', 6.5, 'base'], ['Block', 250, 'flat'], ['Set', 250, 'flat'], ['Serve', 6.5, 'base']],
  2710: [['Save', 220, 'flat'], ['Quick', 220, 'flat'], ['Block', 6.5, 'base'], ['Receive', 220, 'flat'], ['Block', 220, 'flat'], ['Quick', 6.5, 'base']],
  2711: [['Receive', 250, 'flat'], ['Quick', 250, 'flat'], ['Serve', 6.5, 'base'], ['Block', 250, 'flat'], ['Serve', 250, 'flat'], ['Quick', 6.5, 'base']],
  2713: [['Block', 158, 'flat'], ['Power', 158, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 158, 'flat'], ['Receive', 158, 'flat'], ['Power', 6.5, 'base']],
  2714: [['Receive', 158, 'flat'], ['Power', 158, 'flat'], ['Serve', 6.5, 'base'], ['Block', 158, 'flat'], ['Serve', 158, 'flat'], ['Power', 6.5, 'base']],
  2715: [['Set', 220, 'flat'], ['Receive', 220, 'flat'], ['Save', 6.5, 'base'], ['Receive', 220, 'flat'], ['Save', 220, 'flat'], ['Receive', 6.5, 'base']],
  3101: [['Save', 158, 'flat'], ['Quick', 158, 'flat'], ['Block', 6.5, 'base'], ['Receive', 158, 'flat'], ['Block', 158, 'flat'], ['Quick', 6.5, 'base']],
  3202: [['Quick', 186, 'flat'], ['Set', 186, 'flat'], ['Serve', 6.5, 'base'], ['Block', 186, 'flat'], ['Serve', 186, 'flat'], ['Set', 6.5, 'base']],
  3205: [['Save', 158, 'flat'], ['Quick', 158, 'flat'], ['Block', 6.5, 'base'], ['Receive', 158, 'flat'], ['Block', 158, 'flat'], ['Quick', 6.5, 'base']],
  3206: [['Block', 158, 'flat'], ['Power', 158, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 158, 'flat'], ['Receive', 158, 'flat'], ['Power', 6.5, 'base']],
  5001: [['Block', 280, 'flat'], ['Quick', 280, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 280, 'flat'], ['Receive', 280, 'flat'], ['Quick', 6.5, 'base']],
  5003: [['Save', 280, 'flat'], ['Set', 280, 'flat'], ['Receive', 6.5, 'base'], ['Block', 280, 'flat'], ['Receive', 280, 'flat'], ['Set', 6.5, 'base']],
  5004: [['Block', 280, 'flat'], ['Power', 280, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 280, 'flat'], ['Receive', 280, 'flat'], ['Power', 6.5, 'base']],
  5005: [['Block', 280, 'flat'], ['Power', 280, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 280, 'flat'], ['Receive', 280, 'flat'], ['Power', 6.5, 'base']],
  5101: [['Set', 280, 'flat'], ['Receive', 280, 'flat'], ['Save', 6.5, 'base'], ['Reflex', 5, 'flat'], ['Save', 280, 'flat'], ['Receive', 6.5, 'base']],
  5102: [['Power', 280, 'flat'], ['Set', 280, 'flat'], ['Serve', 6.5, 'base'], ['Block', 280, 'flat'], ['Serve', 280, 'flat'], ['Set', 6.5, 'base']],
  5103: [['Quick', 250, 'flat'], ['Serve', 250, 'flat'], ['Block', 6.5, 'base'], ['Receive', 250, 'flat'], ['Block', 250, 'flat'], ['Serve', 6.5, 'base']],
  5104: [['Save', 280, 'flat'], ['Block', 280, 'flat'], ['Power', 6.5, 'base'], ['Receive', 280, 'flat'], ['Power', 280, 'flat'], ['Block', 6.5, 'base']],
  5201: [['Serve', 280, 'flat'], ['Power', 280, 'flat'], ['Receive', 6.5, 'base'], ['Block', 280, 'flat'], ['Receive', 280, 'flat'], ['Power', 6.5, 'base']],
  5202: [['Power', 280, 'flat'], ['Set', 280, 'flat'], ['Serve', 6.5, 'base'], ['Block', 280, 'flat'], ['Serve', 280, 'flat'], ['Set', 6.5, 'base']],
  5203: [['Quick', 280, 'flat'], ['Block', 280, 'flat'], ['Serve', 6.5, 'base'], ['Receive', 280, 'flat'], ['Serve', 280, 'flat'], ['Block', 6.5, 'base']],
  5204: [['Receive', 280, 'flat'], ['Power', 280, 'flat'], ['Serve', 6.5, 'base'], ['Block', 280, 'flat'], ['Serve', 280, 'flat'], ['Power', 6.5, 'base']],
  5205: [['Power', 280, 'flat'], ['Set', 280, 'flat'], ['Serve', 6.5, 'base'], ['Block', 280, 'flat'], ['Serve', 280, 'flat'], ['Set', 6.5, 'base']],
  5206: [['Save', 280, 'flat'], ['Set', 280, 'flat'], ['Receive', 6.5, 'base'], ['Reflex', 5, 'flat'], ['Receive', 280, 'flat'], ['Set', 6.5, 'base']],
  5301: [['Receive', 280, 'flat'], ['Quick', 280, 'flat'], ['Block', 6.5, 'base'], ['Serve', 280, 'flat'], ['Block', 280, 'flat'], ['Quick', 6.5, 'base']],
  5302: [['Quick', 280, 'flat'], ['Block', 280, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 280, 'flat'], ['Receive', 280, 'flat'], ['Block', 6.5, 'base']],
  5303: [['Save', 280, 'flat'], ['Set', 280, 'flat'], ['Receive', 6.5, 'base'], ['Reflex', 5, 'flat'], ['Receive', 280, 'flat'], ['Set', 6.5, 'base']],
  5304: [['Set', 280, 'flat'], ['Receive', 280, 'flat'], ['Save', 6.5, 'base'], ['Reflex', 5, 'flat'], ['Save', 280, 'flat'], ['Receive', 6.5, 'base']],
  5305: [['Save', 280, 'flat'], ['Block', 280, 'flat'], ['Power', 6.5, 'base'], ['Receive', 280, 'flat'], ['Power', 280, 'flat'], ['Block', 6.5, 'base']],
  5306: [['Block', 280, 'flat'], ['Power', 280, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 280, 'flat'], ['Receive', 280, 'flat'], ['Power', 6.5, 'base']],
  5401: [['Serve', 280, 'flat'], ['Power', 280, 'flat'], ['Receive', 6.5, 'base'], ['Block', 280, 'flat'], ['Receive', 280, 'flat'], ['Power', 6.5, 'base']],
  5402: [['Serve', 280, 'flat'], ['Set', 280, 'flat'], ['Block', 6.5, 'base'], ['Receive', 280, 'flat'], ['Block', 280, 'flat'], ['Set', 6.5, 'base']],
  5501: [['Power', 280, 'flat'], ['Serve', 280, 'flat'], ['Set', 6.5, 'base'], ['Block', 280, 'flat'], ['Set', 280, 'flat'], ['Serve', 6.5, 'base']],
  5502: [['Block', 280, 'flat'], ['Receive', 280, 'flat'], ['Power', 6.5, 'base'], ['Serve', 280, 'flat'], ['Power', 280, 'flat'], ['Receive', 6.5, 'base']],
  5503: [['Serve', 280, 'flat'], ['Power', 280, 'flat'], ['Receive', 6.5, 'base'], ['Block', 280, 'flat'], ['Receive', 280, 'flat'], ['Power', 6.5, 'base']],
  5504: [['Serve', 280, 'flat'], ['Power', 280, 'flat'], ['Receive', 6.5, 'base'], ['Block', 280, 'flat'], ['Receive', 280, 'flat'], ['Power', 6.5, 'base']],
  5601: [['Serve', 280, 'flat'], ['Power', 280, 'flat'], ['Receive', 6.5, 'base'], ['Block', 280, 'flat'], ['Receive', 280, 'flat'], ['Power', 6.5, 'base']],
  5602: [['Quick', 250, 'flat'], ['Serve', 250, 'flat'], ['Set', 6.5, 'base'], ['Block', 250, 'flat'], ['Set', 250, 'flat'], ['Serve', 6.5, 'base']],
  5603: [['Quick', 280, 'flat'], ['Block', 280, 'flat'], ['Serve', 6.5, 'base'], ['Receive', 280, 'flat'], ['Serve', 280, 'flat'], ['Block', 6.5, 'base']],
  5701: [['Receive', 280, 'flat'], ['Power', 280, 'flat'], ['Serve', 6.5, 'base'], ['Block', 280, 'flat'], ['Serve', 280, 'flat'], ['Power', 6.5, 'base']],
  5702: [['Serve', 280, 'flat'], ['Block', 280, 'flat'], ['Quick', 6.5, 'base'], ['Receive', 280, 'flat'], ['Quick', 280, 'flat'], ['Block', 6.5, 'base']],
  5801: [['Save', 280, 'flat'], ['Set', 280, 'flat'], ['Receive', 6.5, 'base'], ['Block', 280, 'flat'], ['Receive', 280, 'flat'], ['Set', 6.5, 'base']],
  5802: [['Serve', 280, 'flat'], ['Block', 280, 'flat'], ['Quick', 6.5, 'base'], ['Receive', 280, 'flat'], ['Quick', 280, 'flat'], ['Block', 6.5, 'base']],
  5901: [['Save', 280, 'flat'], ['Block', 280, 'flat'], ['Quick', 6.5, 'base'], ['Receive', 280, 'flat'], ['Quick', 280, 'flat'], ['Block', 6.5, 'base']],
  5902: [['Quick', 250, 'flat'], ['Serve', 250, 'flat'], ['Set', 6.5, 'base'], ['Block', 250, 'flat'], ['Set', 250, 'flat'], ['Serve', 6.5, 'base']],   // Global table 250, JP +280 (HFH.JP_VALUES.train, 28.11.2026)
  5903: [['Save', 280, 'flat'], ['Set', 280, 'flat'], ['Receive', 6.5, 'base'], ['Reflex', 5, 'flat'], ['Receive', 280, 'flat'], ['Set', 6.5, 'base']],
  // 28.11.2026: rows missing until now, from the game table train (Global = JP; 6102 Global 250, JP 280)
  2301: [['Block', 280, 'flat'], ['Receive', 280, 'flat'], ['Power', 6.5, 'base'], ['Serve', 280, 'flat'], ['Power', 280, 'flat'], ['Receive', 6.5, 'base']],
  5505: [['Serve', 280, 'flat'], ['Power', 280, 'flat'], ['Receive', 6.5, 'base'], ['Block', 280, 'flat'], ['Receive', 280, 'flat'], ['Power', 6.5, 'base']],
  5506: [['Block', 280, 'flat'], ['Receive', 280, 'flat'], ['Power', 6.5, 'base'], ['Serve', 280, 'flat'], ['Power', 280, 'flat'], ['Receive', 6.5, 'base']],
  5507: [['Save', 280, 'flat'], ['Set', 280, 'flat'], ['Receive', 6.5, 'base'], ['Reflex', 5, 'flat'], ['Receive', 280, 'flat'], ['Set', 6.5, 'base']],
  5604: [['Serve', 280, 'flat'], ['Power', 280, 'flat'], ['Receive', 6.5, 'base'], ['Block', 280, 'flat'], ['Receive', 280, 'flat'], ['Power', 6.5, 'base']],
  5605: [['Save', 280, 'flat'], ['Receive', 280, 'flat'], ['Set', 6.5, 'base'], ['Reflex', 5, 'flat'], ['Set', 280, 'flat'], ['Receive', 6.5, 'base']],
  5703: [['Receive', 280, 'flat'], ['Power', 280, 'flat'], ['Serve', 6.5, 'base'], ['Block', 280, 'flat'], ['Serve', 280, 'flat'], ['Power', 6.5, 'base']],
  5704: [['Power', 280, 'flat'], ['Set', 280, 'flat'], ['Serve', 6.5, 'base'], ['Block', 280, 'flat'], ['Serve', 280, 'flat'], ['Set', 6.5, 'base']],
  6101: [['Receive', 280, 'flat'], ['Quick', 280, 'flat'], ['Block', 6.5, 'base'], ['Serve', 280, 'flat'], ['Block', 280, 'flat'], ['Quick', 6.5, 'base']],
  6102: [['Quick', 250, 'flat'], ['Serve', 250, 'flat'], ['Block', 6.5, 'base'], ['Block', 250, 'flat'], ['Set', 250, 'flat'], ['Serve', 6.5, 'base']],
  6001: [['Quick', 280, 'flat'], ['Block', 280, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 280, 'flat'], ['Receive', 280, 'flat'], ['Block', 6.5, 'base']],
  6002: [['Block', 280, 'flat'], ['Receive', 280, 'flat'], ['Power', 6.5, 'base'], ['Serve', 280, 'flat'], ['Power', 280, 'flat'], ['Receive', 6.5, 'base']],
};
HFH.TRAINING = {SP: 4.4};
HFH.applyTraining = function (p, sim) {
  if (sim.cc && sim.cc.training === false) return;
  const steps = HFH.TRAIN[p.id];
  if (!steps) { const v = HFH.TRAINING[p.rarity]; if (v) sim.addBuff(p, 'train:basic', 'Basic', v, {mode: 'base'}); return; }
  if (p.rarity === 'N') return;
  // S3 unlocked = training complete (step 7 unlocks it); locked: the steps done so far, cfg.train 0 to 6 (4.63.102)
  const ch = HFH.DATA.charById[p.id], open = !ch || HFH.skillLvOf(ch, p.cfg && p.cfg.skill, 'S3') > 0;
  const done = open ? steps.length : Math.max(0, Math.min(steps.length, Math.round(+(p.cfg && p.cfg.train) || 0)));
  const jpFlat = sim.jp && HFH.JP_VALUES && HFH.JP_VALUES.train[p.id];   // 4.63.245: JP gives +280 where Global still gives +250
  steps.slice(0, done).forEach(([st, v, mode], i) => sim.addBuff(p, 'train:' + i, st, jpFlat && mode === 'flat' ? jpFlat : v, {mode}));
};

// Player Gallery (4.63.101, game files: playergalleryrewardconf, client TeamPlayerCalculator.AddIllustrationCollectAttr):
// every 100 points of the account's Collection Value unlock one reward; every second kind is a flat basic stat for one
// position. The 100 stat rewards go round WS, MB, S, Li, OP; within a position the stats go round Serve, Quick, Power, Set,
// Receive, Block, Save (libero: Set, Receive, Save) with the values of HFH.GALLERY_VALS. At 10000: 130 Serve, 140 Quick,
// 150 Power, 160 Set, 180 Receive, 190 Block, 110 Save (libero 360 Set, 390 Receive, 310 Save).
// Checked in the game, 11.11.2026: Collection Value 8040, "Stats Overview" WS Quick +140, Power +60, Set +70, Block +90,
// Receive +80, Serve +130, Save +110, as computed. With it, Stats Info of Korai (Winter Sports) is met on all seven
// basic stats within 1 point (memory, resonance, potentials, training, gallery).
// 4.63.167: up to 20000. The JP table (cfg.ab of 12.11.2026) has 400 rewards up to 20000; its first 200 are the Global
// table (10000), the stat rewards after them fall from 100 to 50. Four OP rewards give 10 less than the other positions (11000, 13000, 17000, 19000).
HFH.GALLERY_VALS = [10, 10, 10, 10, 20, 20, 40, 40, 50, 50, 60, 60, 70, 70, 80, 80, 90, 90, 100, 100,
  100, 100, 90, 90, 90, 90, 80, 80, 80, 80, 70, 70, 70, 70, 60, 60, 60, 60, 50, 50];
HFH.GALLERY_OP_LESS = [21, 25, 33, 37];
HFH.GALLERY_MAX = 20000;
HFH.galleryBonus = function (pos, value) {
  const J = ['WS', 'MB', 'S', 'Li', 'OP'], j = J.indexOf(pos), out = {}; if (j < 0) return out;
  const v = Math.max(0, Math.min(HFH.GALLERY_MAX, value == null || value === '' || isNaN(+value) ? 10000 : +value));
  const stats = pos === 'Li' ? ['Set', 'Receive', 'Save'] : ['Serve', 'Quick', 'Power', 'Set', 'Receive', 'Block', 'Save'];
  for (let r = 0; r < HFH.GALLERY_VALS.length; r++) if ((r * 5 + j + 1) * 100 <= v) { const st = stats[r % stats.length]; out[st] = (out[st] || 0) + (HFH.GALLERY_VALS[r] - (j === 4 && HFH.GALLERY_OP_LESS.includes(r) ? 10 : 0)); }
  return out;
};
HFH.applyGallery = function (p, sim) {
  const b = HFH.galleryBonus(p.role, sim.cc ? sim.cc.gallery : null);
  for (const st in b) sim.addBuff(p, 'gallery:' + st, st, b[st], {mode: 'flat'});
};

// ------------------------------------------------------------- player rating
// Exact formula from the game client (TeamView/TeamPlayerCalculator.CalcPower, read 10.11.2026), all values x10000:
// - the six hexagon stats count 1:1; the attack stat is Quick for the Quick attackers (attackType 2), otherwise Power
// - bonus stats: Awareness/Reflex 30, Strength/Spirit 15, ATK/DEF Technique 40 per 1 % at 6 stars Lv80, below that
//   the game's curve per star and level (gP)
// - x skillpowerfactor (skf; rarity, star, level; 6 stars Lv80: SP 0.9132, SSR 0.7197): skill levels (sk / skLow),
//   resonance (skill sum 6: +410, 10: +615; R1/R3/R5 are stat % and count through the hexagon), memory effect (only
//   when the memory fits the position), 4-set 340 (not Forceful Guard, Setter Dump, Awareness EnH.)
// - training skill: flat 50..300 (N..SP) when unlocked (S3 >= 1)
// Checked on the measurements of 31.10. and 03.11.2026 (SSR Lv80: memory SR 112 / SSR 279 / UR 337, +105 per stage;
// 4-set SP 310.5 / UR 275.3 / SSR 244.7). Stars: the game's 2..6 (level caps 20/40/60/70/80), the scanned stars when
// known, otherwise what the level needs. gP and skf are packed as [Lv1 value, step, hex bits: +1 on top of the step].
HFH.RT = {gP: [[247,12,'aaaaa'],[274,16,'2010080404'],[345,20,'844221108844220'],[454,25,'810102040808102020'],[588,30,'556aab5556aab5556aaa']],
  skf: {N: [[706,7,'00080'],[721,9,'0404040202'],[761,11,'954aa954aa554aa'],[823,14,'211108884442221110'],[898,17,'89122448912244892244']], R: [[872,8,'bbbb6'],[891,11,'2224444888'],[940,14,'810408102040810'],[1017,17,'6ad6ad6ad5ad5ad5a8'],[1110,21,'49492924a492924a4928']], SR: [[1121,11,'88844'],[1146,14,'552aaaaaaa'],[1210,18,'042108210821084'],[1308,22,'5b5ad6d6b5adad6b68'],[1428,27,'2aaa5552aaa5554aaa54']], SSR: [[2244,22,'95554'],[2292,29,'0000000000'],[2420,36,'a4a529294a4a528'],[2617,45,'108888444422211110'],[2856,54,'ffffbffff7fffeffffde']], UR: [[2525,25,'22444'],[2579,32,'adadadadac'],[2723,40,'ff7fffbfffdfffe'],[2944,50,'eff7fbfdfeff7fbfd8'],[3214,61,'7defbdf7bef7defbdf7a']], SP: [[2847,28,'ad554'],[2909,36,'7bdef77bde'],[3071,46,'210410410820820'],[3320,57,'94a525294a529294a0'],[3624,69,'edddbb76eeddbb76eedc']]},
  W80: {Awareness: 30, Reflex: 30, Strength: 15, Spirit: 15, AtkTech: 40, DefTech: 40},   // per 1 % at 6 stars Lv80
  // exact propertypowerfactor of the game (client 1.1.9 tables, Emder's analysis 16.11.2026): Awareness = Reflex (the gP curve),
  // Strength = Spirit, ATK = DEF Technique; per star 2..6 and level. W80 x gP/30 was off by up to 1 for Strength and Technique.
  pfStr: [[124,6,'11110'],[137,8,'0100008000'],[173,10,'010080402010080'],[227,12,'ad5ab56ad5ab55ab50'],[294,15,'22444488891112224444']],
  pfTech: [[330,16,'6db6c'],[366,21,'52aaaaaaa8'],[460,26,'ffffffbffffffbe'],[606,33,'55aaaaaaad55555568'],[784,40,'6eddbb76eddbb76eddba']],
  sk: {S1: [0, 184, 369], S2: [0, 184, 369], S3: [276, 461, 645], S4: [0, 462, 925, 1387, 1850]},
  skLow: {S1: [0, 369], S2: [0, 369], S3: [276, 645], S4: [0, 925, 1850]},
  res: [[6, 410], [10, 615]],                      // skill sum -> points (SR and up)
  trainPts: {N: 50, R: 100, SR: 150, SSR: 200, UR: 250, SP: 300},
  // N cards: their S3 is no training skill (skilllist unlockcondition "1,2"); all others have one ("2,7", 28.11.2026)
  trainNone: [3102, 3103, 3104, 3105, 3106, 3201, 3203, 3210, 3212],
  set4: 340, set4None: ['Forceful Guard', 'Setter Dump', 'Awareness EnH.'],
  // memory effect points per stage, by base rarity, and the memories that differ
  mem: {R: [103, 142, 181, 220, 258], SR: [155, 213, 271, 330, 388], SSR: [388, 533, 678, 824, 969], UR: [468, 644, 819, 995, 1170], SP: [538, 740, 942, 1144, 1346]},
  memX: {210002: 'SSR', 220004: 'SSR', 210004: [213, 293, 373, 453, 533], 230003: [213, 293, 373, 453, 533], 240004: [213, 293, 373, 453, 533], 250003: [213, 293, 373, 453, 533]}
};
(() => { const T = HFH.RT, N = [20, 40, 60, 70, 80];
  const un = ([v, d, h], n) => { const b = [...h].map(c => parseInt(c, 16).toString(2).padStart(4, '0')).join(''), o = [v];
    for (let i = 1; i < n; i++) o.push(v += d + +b[i - 1]); return o; };
  const tab = a => { const o = {}; a.forEach((x, i) => { o[i + 2] = un(x, N[i]); }); return o; };
  T.gP = tab(T.gP); T.pfStr = tab(T.pfStr); T.pfTech = tab(T.pfTech); for (const q of Object.keys(T.skf)) T.skf[q] = tab(T.skf[q]); T.trainNone = new Set(T.trainNone); })();
// star 2..6 (the game's star, level caps 20/40/60/70/80): at least what the level needs, otherwise the scanned stars
HFH.starOf = (lv, stars) => { lv = Math.max(1, Math.min(80, +lv || 80));
  return Math.max(2 + HFH.RANK_CAPS.filter(c => lv > c).length, Math.min(6, Math.round(+stars) || 0)); };
// the star of a configured player for the base stats: only when it is known (scan or set by hand)
HFH.cfgStar = cfg => cfg && +cfg.stars >= 2 ? HFH.starOf(cfg.lv || 80, cfg.stars) : null;
HFH.rtAt = (arr, lv) => arr[Math.max(0, Math.min(arr.length, Math.round(+lv) || 80) - 1)];
HFH.rtStatW = (lv, star) => HFH.rtAt(HFH.RT.gP[star], lv) / 3000;                    // x W80 = rating per 1 %
// rating per 1 % of a bonus stat (propertypowerfactor / 100), exact per stat, star and level
HFH.rtSecF = (k, lv, star) => { const T = HFH.RT, t = k === 'Strength' || k === 'Spirit' ? T.pfStr : k === 'AtkTech' || k === 'DefTech' ? T.pfTech : k === 'Awareness' || k === 'Reflex' ? T.gP : null;
  return t && t[star] ? HFH.rtAt(t[star], lv) / 100 : 0; };
HFH.rtSkillF = (rarity, lv, star) => HFH.rtAt((HFH.RT.skf[rarity] || HFH.RT.skf.SR)[star], lv) / 10000;
// attack stat of the rating (playerlist.attackType): Quick for the Quick attackers, otherwise Power
HFH.rtSpike = id => { const b = HFH.baseStats(id, 80) || {}; return b.Quick > b.Power ? 'Quick' : 'Power'; };
HFH.rtMemPts = m => { const x = HFH.RT.memX[m.id]; return Array.isArray(x) ? x : HFH.RT.mem[x || m.baseRarity || m.rarity] || []; };
HFH.rtTrain = ch => HFH.RT.trainNone.has(ch.id) ? 0 : HFH.RT.trainPts[ch.rarity] || 0;
// kept for older callers (potential calculator); W = rating per bonus-stat point at 6 stars Lv80
HFH.RATING = {W: HFH.RT.W80, set4None: HFH.RT.set4None};
HFH.ratingLvF = lv => HFH.rtStatW(lv, HFH.starOf(lv));
// Static stats like the in-game Stats Info: base + collection Stat Buff of the cheers + collection bonds + resonance
// + memory base stats + potentials (mains, substats, set bonuses) + the training estimate (HFH.TRAINING). Lineup effects
// (deployment bonds, schools, coach, deployed cheers) and match effects are left out.
HFH.staticStats = function (cfg, ctx) {
  const D = HFH.DATA, ch = D.charById[cfg && cfg.id]; if (!ch) return null;
  ctx = ctx || {};
  const lv = cfg.lv || 80, R = HFH.resFromSkills(ch, cfg.skill);
  const p = {cfg, id: ch.id, role: ch.pos, rarity: ch.rarity, R, level: lv, base: HFH.baseStats(ch.id, lv, true, HFH.cfgStar(cfg)), secBase: HFH.baseSec(ch.id), buffs: [], skills: [], st: {}, stamina: 100};
  const fake = {team: {collLv: ctx.collLv, collLvs: ctx.collLvs, collAuto: ctx.collAuto, collScan: ctx.collScan}, players: [p], auras: [], cc: {training: ctx.training !== false, gallery: ctx.gallery, collOut: ctx.collOut}, debJp: ctx.jp != null ? !!ctx.jp : !HFH.isGlobal(ch.id), on() {}, aura() {}, addMorale() {}, heal() {}, isAwakened: () => false, frontRow: () => [], court: () => [], addPB() {}};
  fake.addBuff = HFH.Sim.prototype.addBuff; fake.modsFor = HFH.Sim.prototype.modsFor;
  // memory base stats on its level; the exclusive effect is not part of Stats Info
  const mc = cfg.memory, m = mc && mc.id ? D.memById[mc.id] : null;
  if (m) for (const [st, v] of Object.entries(HFH.memStats(m, mc.level, D, mc.unbroken))) fake.addBuff(p, 'mem:' + st, st, v, {mode: 'flat'});
  const buff = ctx.cheerBuff || {};
  for (const st of HFH.C.STATS) if (+buff[st]) fake.addBuff(p, 'cheer:' + st, st, +buff[st], {mode: 'flat'});
  HFH.applyPotential(p, fake); HFH.applyCollection(p, fake); HFH.applyResonance(p, fake); HFH.applyTraining(p, fake); HFH.applyGallery(p, fake);
  const basic = {}, green = {}, sec = {};
  for (const st of HFH.C.STATS) { const mo = fake.modsFor(p, st); const v = p.base[st] * (1 + mo.base / 100) + mo.flat; basic[st] = v; green[st] = v - p.base[st]; }
  for (const k of HFH.POT_SEC) { const mo = fake.modsFor(p, k); sec[k] = (p.secBase[k] || 0) + mo.flat + mo.pct + mo.base; }
  return {base: p.base, basic, green, sec, secBase: p.secBase, R, lv};
};
HFH.rating = function (cfg, ctx) {
  const s = HFH.staticStats(cfg, ctx); if (!s) return null;
  const b = s.basic, T = HFH.RT, D = HFH.DATA, ch = D.charById[cfg.id];
  const star = HFH.starOf(s.lv, cfg.stars), wS = HFH.rtStatW(s.lv, star), kF = HFH.rtSkillF(ch.rarity, s.lv, star);
  const spikeStat = HFH.rtSpike(ch.id);
  const hexSt = [spikeStat, 'Set', 'Serve', 'Receive', 'Block', 'Save'];
  const hex = hexSt.reduce((a, k) => a + b[k], 0), hexW = hexSt.reduce((a, k) => a + (s.base[k] || 0), 0);
  const bonus = HFH.POT_SEC.reduce((a, k) => a + (s.sec[k] || 0), 0);
  const bonusR = HFH.POT_SEC.reduce((a, k) => a + (s.sec[k] || 0) * HFH.rtSecF(k, s.lv, star), 0);
  const low = HFH.lowCard(ch), tab = low ? T.skLow : T.sk, sk = {};
  for (const k of ['S1', 'S2', 'S3', 'S4']) sk[k] = HFH.skillLvOf(ch, cfg.skill, k);
  const slots = ['S1', 'S2', 'S3', 'S4'].filter(k => ch.skills[k]);
  const skills = slots.reduce((a, k) => a + (+sk[k] || 0), 0);
  const skPts = slots.reduce((a, k) => a + (+sk[k] >= 1 ? (tab[k][+sk[k] - 1] || 0) : 0), 0);
  const n = HFH.skillSum(ch, cfg.skill), resPts = low ? 0 : T.res.reduce((a, [t, v]) => a + (n >= t ? v : 0), 0);
  const ps = cfg.pot ? HFH.potSetsOf(cfg.pot) : {}, s4 = Object.keys(ps).find(k => ps[k] >= 4) || null;
  const set4 = s4 && !T.set4None.includes(s4) ? T.set4 : 0;
  const mc = cfg.memory, m = mc && mc.id ? D.memById[mc.id] : null;
  const memFit = !!(m && (!m.pos || m.pos === ch.pos));
  const memPts = memFit ? (HFH.rtMemPts(m)[Math.max(1, Math.min(5, +mc.lv || 5)) - 1] || 0) : 0;
  const train = +sk.S3 >= 1 ? HFH.rtTrain(ch) : 0;
  const parts = {bonus: bonusR, skills: (skPts + resPts) * kF, set4: set4 * kF, mem: memPts * kF, train};
  const extra = parts.bonus + parts.skills + parts.set4 + parts.mem + parts.train;
  return {total: Math.floor(hex + extra + 1e-6), hex: Math.floor(hex + 1e-6), extra: Math.round(extra), parts, bonus, skills, spikeStat, hexW, memFit, star, stats: s};
};

// ------------------------------------------------------------- bond rating
// Deployment bonds in the team rating (client TeamCalculator.GetFetterPlayerPower + GetTeamFetterIdLevelsByPlayersAndType,
// 28.11. / 08.12.2026): a bond counts when at least trammel.CharacterNumber of its members stand in the lineup (6 on the court
// + libero; all members, only 1183 needs 2 of 3). Its level is the lowest card star of those members - 1. Power =
// floor(sum of the members' skillpowerfactor / number of members) x TrammeIsStrength[level - 1], summed and / 10000; the sum
// takes every member of the team, the bench too (a missing member counts 0). TrammeIsStrength: 438..1236 for 10 bonds,
// 62..238 for all others (1264 / 1265 are not in the tables yet: like the others).
HFH.BOND_STR = {big: [1001, 1019, 1026, 1031, 1104, 1131, 1171, 1185, 1233, 1242], hi: [438, 549, 714, 941, 1236], lo: [62, 86, 121, 171, 238]};
HFH.rtLineup = team => { const D = HFH.DATA; return team && D ? [...Object.values(team.slots || {}), team.libero].filter(p => p && D.charById[p.id]) : []; };
HFH.rtSkf = p => { const ch = HFH.DATA.charById[p.id], lvl = p.lv || 80; return HFH.rtAt((HFH.RT.skf[ch.rarity] || HFH.RT.skf.SR)[HFH.starOf(lvl, p.stars)], lvl); };
HFH.bondRating = function (team) {
  const D = HFH.DATA, out = {total: 0, list: []}; if (!team || !D) return out;
  const cfgs = HFH.rtLineup(team), by = new Map(cfgs.map(p => [p.id, p]));
  const all = new Map(cfgs.map(p => [p.id, p])); for (const p of team.bench || []) if (p && D.charById[p.id] && !all.has(p.id)) all.set(p.id, p);
  const need = b => b.id === 1183 ? 2 : b.chars.length;
  let sum = 0;
  for (const b of D.bonds || []) {
    const here = b.chars.filter(id => by.has(id)); if (here.length < need(b)) continue;
    const set = (team.bondStars && team.bondStars[b.id]) || team.bondStar;
    const lv = Math.max(1, Math.min(5, Math.round(+set || Math.min(...here.map(id => HFH.starOf(by.get(id).lv || 80, by.get(id).stars))) - 1)));
    const str = (HFH.BOND_STR.big.includes(b.id) ? HFH.BOND_STR.hi : HFH.BOND_STR.lo)[lv - 1];
    const f = b.chars.reduce((a, id) => a + (all.has(id) ? HFH.rtSkf(all.get(id)) : 0), 0);
    const v = Math.floor(f / b.chars.length) * str; sum += v;
    out.list.push({id: b.id, name: b.name, lv, pts: v / 10000});
  }
  out.total = Math.floor(sum / 10000);
  return out;
};

// School bond in the team rating (client TeamCalculator.CalcPower: fetterSchoolAttrPower + GetFetterSchoolSkillPower, 08.12.2026).
// Active with 4 or more players of one school in the lineup (6 + libero). Its stats count on ALL 7 players: percent of the white
// base value (trammelproperty 2xx) on the rated stats (own attack stat, Set, Serve, Receive, Block, Save), flat bonus stats
// x propertypowerfactor; Fukurodani and Johzenji (no stats) count floor(1380 x sum of the 7 skillpowerfactors / 7) x 7 / 10000.
// Checked on the captured Garena rooms: the rooms that were +1 077 / +1 188 / +1 518 above the formula without it come out
// exact (1 077) or on the -43 / +43 rest the other rooms show.
HFH.SCHOOL_RT = {Karasuno: {pct: {Quick: 1000, Power: 1000}}, 'Aoba Johsai': {pct: {Power: 1500}}, Nekoma: {pct: {Receive: 1500}},
  'Date Kogyo': {pct: {Block: 1500}}, Shiratorizawa: {flat: {Awareness: 1000, Strength: 1000}}, Inarizaki: {flat: {AtkTech: 500, DefTech: 500}},
  Fukurodani: {str: 1380}, Johzenji: {str: 1380}};
HFH.schoolRating = function (team) {
  const D = HFH.DATA, out = {total: 0, school: null}; if (!team || !D) return out;
  const cfgs = HFH.rtLineup(team), cnt = {};
  for (const p of cfgs) { const s = D.charById[p.id].school; if (s) cnt[s] = (cnt[s] || 0) + 1; }
  const school = Object.keys(cnt).find(k => cnt[k] >= 4 && HFH.SCHOOL_RT[k]); if (!school) return out;
  const R = HFH.SCHOOL_RT[school]; out.school = school;
  let attr = 0;
  for (const p of cfgs) {
    const lvl = p.lv || 80, star = HFH.starOf(lvl, p.stars), base = HFH.baseStats(p.id, lvl, true, HFH.cfgStar(p)) || {};
    const rated = [HFH.rtSpike(p.id), 'Set', 'Serve', 'Receive', 'Block', 'Save'];
    for (const [k, x] of Object.entries(R.pct || {})) if (rated.includes(k)) attr += (base[k] || 0) * x;
    for (const [k, x] of Object.entries(R.flat || {})) attr += x * Math.round(HFH.rtSecF(k, lvl, star) * 100);
  }
  let skill = 0;
  if (R.str) { const f = cfgs.reduce((a, p) => a + HFH.rtSkf(p), 0); skill = Math.floor(R.str * f / 7) * cfgs.length; }
  out.total = Math.floor(attr / 10000) + Math.floor(skill / 10000);
  return out;
};

// Cheers in the team rating (client TeamCalculator.CalcPower, 28.11.2026): the stats of all collected cheers plus the basic
// stats of the deployed ones, on the 6 rated stats (own attack stat, Set, Serve, Receive, Block, Save) of each of the 7 players.
// ct = HFH.cheerTeam(state). Checked: the cheer state of 30.10.2026 gives the Rating Bonus read in the game (16180) exactly.
HFH.cheerRating = function (ct, team) {
  if (!ct || !ct.buff || !team || !HFH.DATA) return 0;
  const b = ct.buff, dep = (ct.deploy || []).reduce((a, d) => a + (+d.basic || 0), 0), rest = ['Set', 'Serve', 'Receive', 'Block', 'Save'].reduce((a, k) => a + (+b[k] || 0), 0);
  return [...Object.values(team.slots || {}), team.libero].filter(p => p && HFH.DATA.charById[p.id]).reduce((a, p) => a + rest + (+b[HFH.rtSpike(p.id)] || 0) + 6 * dep, 0);
};

// ------------------------------------------------------------- coaches
// Seen in the game (31.10.2026, main account, only viewed): the three values of the Expert Guidance belong to the
// coach rarity (Rare/Epic/Legendary = c.lv 1/2/3); a Legendary coach on Lv1 already has the third value.
// The coach level (1..15, c.level) gives basic stats on Set, Serve, Receive, Block, Save and Spike (Quick and Power):
// coachlist.PropertyNumber of the rarity + coachlevel.Property of the level (game tables, 28.11.2026): Legendary 42 + 12 per
// level (Lv15 210), Epic 36 + 10..11 per level (Lv15 179), Rare 29 + 8..9 per level (Lv15 147). In-game help: deploying a coach
// enhances the team's stats.
// Positional Advantages (PA): one at each of Lv3, 6, 9, 12, 15 (c.pas, up to 5), each for one position (WS, MB, S, OP, Li);
// it works for the players of that position. 4 rarities: Rare (blue), Epic (purple), Legendary (orange), Mythic (red).
// Rating (client TeamCalculator.CalcPower, 28.11.2026): the coach's basic stats on the 6 rated stats of the 7 players (42 x basic)
// + coachlist.ForceNumber of the rarity (600 / 1000 / 2000) + coachbuff.ForceNumber of every PA: Rare 600, Epic 700..1000,
// Legendary 1000..2000, Mythic 2000..4000 by its value. Exact on all 12 coaches seen in the game (test/coach_check.js).
HFH.COACH = {
  base: {1: 29, 2: 36, 3: 42},
  lvAdd: {1: [0, 9, 17, 26, 34, 42, 51, 59, 68, 76, 84, 93, 101, 110, 118], 2: [0, 10, 20, 30, 41, 51, 61, 71, 81, 92, 102, 112, 122, 132, 143]},
  basic: (L, r) => { L = Math.max(1, Math.min(15, Math.round(+L) || 15)); r = [1, 2, 3].includes(+r) ? +r : 3;
    return HFH.COACH.base[r] + (r === 3 ? 12 * (L - 1) : HFH.COACH.lvAdd[r][L - 1]); },
  force: {1: 600, 2: 1000, 3: 2000},
  // PA force: [lowest value of the first parameter, step, force per step]; by tier, with the PAs that differ
  paF: (() => { const M = [2000, 2284, 2570, 2856, 3142, 3428, 3714, 4000], O = [1000, 1142, 1285, 1428, 1571, 1714, 1857, 2000];
    return {r: [4, 1, M], o: [3, 1, O], p: [3, 1, [700, 800, 900, 1000]], b: [35, 1, [600]],
      r1: [6, 2, [2000, 2284, 2570, 2856, 3142, 3714, 4000, 4000]], r2: [20, 5, M], r8: [20, 5, M], o1: [4, 2, O], o2: [15, 5, O], o8: [15, 5, O]}; })()};
HFH.PA_POS = ['WS', 'MB', 'S', 'OP', 'Li'];
HFH.PA_TIER = {b: 'Rare', p: 'Epic', o: 'Legendary', r: 'Mythic'};
// the 32 Positional Advantages from the in-game list (Positional Advantage Details), max values per parameter
HFH.COACH_PA = [
  {id: 'r1', t: 'r', max: [20, 2], txt: 'When performing Block, increases DEF Technique by {0}%, lasting for {1} net crossings; when Block result is PERFECT, removes all debuffs from self'},
  {id: 'r2', t: 'r', max: [55, 4], txt: 'When Block result is BAD, increases your side\'s back row players\' Receive power by {0}% of their Receive stat, lasting for {1} net crossings'},
  {id: 'r3', t: 'r', max: [11, 11], txt: 'When performing Set, increases your side\'s next spiking player\'s ATK Technique by {0}% and Power/Quick ATK stat by {1}%'},
  {id: 'r4', t: 'r', max: [11], txt: 'When casting skills, recovers {0} Stamina'},
  {id: 'r5', t: 'r', max: [11, 11], txt: 'When performing Receive, increases your side\'s next spiking player\'s ATK Technique by {0}% and Strength by {1}%'},
  {id: 'r6', t: 'r', max: [11, 4, 6], txt: 'When performing Receive or Set, increases Basic Stats by {0}%, lasting for {1} net crossings, and increases your Team Morale by {2}'},
  {id: 'r7', t: 'r', max: [11, 11], txt: 'Increases Basic Stats by {0}%; when your side is behind, additionally increases Basic Stats by {1}%'},
  {id: 'r8', t: 'r', max: [55, 50], txt: 'When stamina is above {1} points, increases Spike power by {0}% of Power/Quick ATK stat', low: [1]},
  {id: 'r9', t: 'r', max: [11, 5, 2], txt: 'When the ball crosses the net, increases Power/Quick ATK stat by {0}%, up to {1} stacks, lasting {2} rounds'},
  {id: 'r10', t: 'r', max: [11, 13], txt: 'Increases ATK Technique by {0}%; when scoring with Spike or Setter Dump, recovers {1} Stamina'},
  {id: 'o1', t: 'o', max: [18, 2], txt: 'When performing Block, increases DEF Technique by {0}%, lasting for {1} net crossings'},
  {id: 'o2', t: 'o', max: [50, 2], txt: 'When Block result is BAD, increases your side\'s back row players\' Receive power by {0}% of their Receive stat, lasting for {1} net crossings'},
  {id: 'o3', t: 'o', max: [10], txt: 'When performing Set, increases your side\'s next spiking player\'s ATK Technique by {0}%'},
  {id: 'o4', t: 'o', max: [10], txt: 'When casting Ultimate skills, recovers {0} Stamina'},
  {id: 'o5', t: 'o', max: [10], txt: 'When performing Receive, increases your side\'s next spiking player\'s ATK Technique by {0}%'},
  {id: 'o6', t: 'o', max: [10, 2], txt: 'When performing Receive or Set, increases Basic Stats by {0}%, lasting for {1} net crossings'},
  {id: 'o7', t: 'o', max: [10], txt: 'When your side is behind, increases Basic Stats by {0}%'},
  {id: 'o8', t: 'o', max: [50, 90], txt: 'When stamina is above {1} points, increases Spike power by {0}% of Power/Quick ATK stat', low: [1]},
  {id: 'o9', t: 'o', max: [10, 4, 1], txt: 'When the ball crosses the net, increases Power/Quick ATK stat by {0}%, up to {1} stacks, lasting {2} rounds'},
  {id: 'o10', t: 'o', max: [10], txt: 'Increases Attack Technique by {0}%'},
  ...[['Save', 'Save'], ['Block', 'Block'], ['Set', 'Set'], ['Serve', 'Serve'], ['Receive', 'Receive'], ['PowerQuick', 'Power/Quick Attack']].map(([st, nm]) => ({id: 'p' + st, t: 'p', max: [6], stat: st, txt: `Increases ${nm} stat by {0}%`})),
  ...[['Save', 'Save'], ['Block', 'Block'], ['Set', 'Set'], ['Serve', 'Serve'], ['Receive', 'Receive'], ['PowerQuick', 'Power/Quick Attack']].map(([st, nm]) => ({id: 'b' + st, t: 'b', max: [35], stat: st, txt: `Increases ${nm} stat by {0}`}))
];
HFH.paById = id => HFH.COACH_PA.find(x => x.id === id);
HFH.paVals = pa => { const d = HFH.paById(pa && pa.t); if (!d) return []; return d.max.map((m, i) => { const v = pa.v && pa.v[i] != null && pa.v[i] !== '' ? +pa.v[i] : m; return isFinite(v) ? v : m; }); };
HFH.paText = pa => { const d = HFH.paById(pa && pa.t); if (!d) return ''; const v = HFH.paVals(pa); return d.txt.replace(/\{(\d)\}/g, (_, i) => v[+i]); };
HFH.coachLevel = c => Math.max(1, Math.min(15, Math.round(+(c && c.level) || 15)));
HFH.coachPAs = c => (c && Array.isArray(c.pas) ? c.pas : []).slice(0, Math.floor(HFH.coachLevel(c) / 3)).filter(x => x && x.t && HFH.paById(x.t) && HFH.PA_POS.includes(x.pos));
HFH.coachRarity = c => [1, 2, 3].includes(+(c && c.lv)) ? +c.lv : 3;
HFH.coachBasic = c => +(c && c.basic) > 0 ? +c.basic : HFH.COACH.basic(HFH.coachLevel(c), HFH.coachRarity(c));
HFH.paForce = pa => { const d = HFH.paById(pa && pa.t); if (!d) return 0;
  const [lo, st, f] = HFH.COACH.paF[d.id] || HFH.COACH.paF[d.t], v = HFH.paVals(pa)[0];
  return f[Math.max(0, Math.min(f.length - 1, Math.floor((v - lo) / st + 1e-6)))]; };
// the coach's rating from the tables (name kept for older callers; exact, no longer an estimate)
HFH.coachRatingEst = c => !c || !c.id ? 0 : 42 * HFH.coachBasic(c) + HFH.COACH.force[HFH.coachRarity(c)] + HFH.coachPAs(c).reduce((a, pa) => a + HFH.paForce(pa), 0);
HFH.coachRating = c => !c || !c.id ? 0 : (+c.rating > 0 ? +c.rating : HFH.coachRatingEst(c));
// Skills of the Club Contest opponent that lower our players' stats (rule oppSchoolSkills, 4.63.336; needs cc.oppSchool, the school of the
// week). Inarizaki, 21 captured matches of 12/2026:
//   Akagi S3 [Pressure] (27153211): our player who starts a power spike has -8 % Power for 3 net crossings, one stack more for every
//     further power spike in that time; it already counts for the same spike. It comes after the kits' own checks at the spike's start: whether a
//     card that asks for a debuff sees it on that same spike is open, no capture shows it
//   Suna S3 [Misread] (27103211): his quick spike gives our front row -10 % Block for 8 net crossings (72 of 76)
//     a further one only renews it (one stack in 1,500 of 1,521 reports, though the table allows 10)
HFH.applyOppSchool = function (sim) {
  // rule oppOsamu (off): Osamu Miya S3 lowers the Receive of our back row by 10 % for 10 net crossings (27113131, buff 1511). Captures
  // 31.12.2026: 53 of 53 of his Ults and 16 of 24 of his spikes without a set; together 29 % of Inarizaki's Power Spikes. A replay names him (e.osamu)
  if (sim.cc.oppOsamu && HFH.oppSchoolOf(sim.cc) === 'Inarizaki') sim.on('oppSpike', e => { if (e.osamu != null ? e.osamu : e.sub !== 'quick' && sim.chance(0.29)) for (const q of sim.backRow()) sim.addDebuff(q, 'oppOsamu', 'Receive', -10, {dur: {nc: 10}, replace: true}); });
  // rule oppKinBlock (4.63.341, off): the quick spike skill of Aoba Johsai's Kindaichi (12124111, buff 12121111) gives our front row -10 % Block for 2 net
  // crossings (26 of 27). A replay names the skill (e.sk); in free play each quick spike of Aoba Johsai counts as his
  if (HFH.oppSchoolOf(sim.cc) === 'Aoba Johsai' && sim.cc.oppKinBlock) {
    let until = 0; sim.on('oppSpike', e => { if (sim.flow('oppKinBlock') && (e.sk ? Math.floor(e.sk / 1e4) === 1212 : e.sub === 'quick')) until = sim.ncTotal + 2; });
    sim.on('preAction', x => { if (x.type === 'block' && sim.ncTotal < until) x.bonus.push({ref: 'Block', pct: -10}); });
  }
  if (!sim.cc.oppSchoolSkills || HFH.oppSchoolOf(sim.cc) !== 'Inarizaki') return;
  sim.on('preAction', a => { if (HFH.isSpike(a) && a.sub !== 'quick') sim.addDebuff(a.actor, 'oppPress', 'Power', -8, {max: 99, dur: {nc: 3}}); });
  sim.on('oppSpike', e => { if (e.sub === 'quick') for (const q of sim.frontRow()) sim.addDebuff(q, 'oppMisread', 'Block', -10, {dur: {nc: 8}, replace: true}); });
};
HFH.applyCoachPA = function (sim, pa, n) {
  const d = HFH.paById(pa.t); if (!d) return;
  const v = HFH.paVals(pa), key = 'cpa' + n + ':', pos = pa.pos;
  const mine = p => p && p.role === pos, here = p => mine(p) && p.onCourt;
  const team = sim.players.filter(mine);
  const behind = () => sim.points.us < sim.points.opp;
  const next = [];
  const nextSpike = (stat, val) => next.push({stat, val});
  if (['r3', 'o3', 'r5', 'o5'].includes(d.id)) sim.on('preAction', a => { if (HFH.isSpike(a) && next.length) { next.splice(0).forEach((x, i) => sim.addBuff(a.actor, key + 'n' + i + x.stat, x.stat, x.val, {dur: {touch: 1}, replace: true})); } });
  switch (d.id) {
    case 'r1': case 'o1':
      // rule coachPaBlock: it already counts for the block that starts it (6112151-158 TimePoint 2, before the formula)
      sim.on(sim.cc.coachPaBlock ? 'preAction' : 'action', a => { if (a.type === 'block' && here(a.actor)) sim.addBuff(a.actor, key + 'def', 'DefTech', v[0], {dur: {nc: v[1]}, replace: true}); });
      if (d.id === 'r1') sim.on('blockEnd', e => { if (e.quality === 'PERFECT') for (const p of (e.blockers || [])) if (here(p)) sim.removeDebuff(p); });
      break;
    case 'r2': case 'o2':
      // rule coachPaLead: only the player who blocks counts, not those who jump along (Iwaizumi beside the blocker: 0 of 41 receives with the bonus, captures 31.12.2026)
      sim.on('blockEnd', e => { if (e.quality === 'BAD' && (sim.cc.coachPaLead ? (e.blockers || []).slice(0, 1) : e.blockers || []).some(here)) for (const q of sim.court()) if (q.back) sim.addPB(q, key + 'rec', v[0], {filter: x => x.type === 'receive', ref: 'Receive', dur: {nc: v[1]}, replace: true}); });
      break;
    case 'r3': case 'o3':
      sim.on('action', a => { if (a.type === 'set' && here(a.actor)) { nextSpike('AtkTech', v[0]); if (d.id === 'r3') nextSpike('PowerQuick', v[1]); } });
      break;
    case 'r4': sim.on(sim.cc.paHealFirst ? 'midDrain' : 'skill', a => { if ((a.skill || !sim.cc.paHealFirst) && here(a.actor)) sim.heal(a.actor, v[0], 'Coach PA', true); }); break;
    case 'o4': sim.on(sim.cc.paHealFirst ? 'midDrain' : 'ult', a => {
      // rule paO4Once: a second Ultimate of the same player before the ball crosses the net gives nothing (the crossing before a block is already counted here)
      const nc = sim.ncTotal - (a.type === 'block' ? 0.5 : 0);
      if ((sim.cc.paHealFirst && !a.isUlt) || !here(a.actor) || (sim.cc.paO4Once && a.actor.st.o4nc === nc)) return;
      a.actor.st.o4nc = nc; sim.heal(a.actor, v[0], 'Coach PA', true);
    }); break;
    case 'r5': case 'o5':
      sim.on('action', a => { if (a.type === 'receive' && here(a.actor)) { nextSpike('AtkTech', v[0]); if (d.id === 'r5') nextSpike('Strength', v[1]); } });
      break;
    case 'r6': case 'o6':
      sim.on('action', a => { if ((a.type === 'receive' || a.type === 'set') && here(a.actor)) { sim.addBuff(a.actor, key + 'bas', 'Basic', v[0], {dur: {nc: v[1]}, replace: true}); if (d.id === 'r6') sim.addMorale(v[2]); } });
      break;
    case 'r7': sim.aura({stat: 'Basic', val: p => v[0] + (behind() ? v[1] : 0), on: here}); break;
    case 'o7': sim.aura({stat: 'Basic', val: v[0], on: p => here(p) && behind()}); break;
    case 'r8': case 'o8':
      sim.on('preAction', a => { if (HFH.isSpike(a) && here(a.actor) && a.actor.stamina > v[1]) a.bonus.push({ref: a.sub === 'quick' ? 'Quick' : 'Power', pct: v[0]}); });
      break;
    case 'r9': case 'o9':
      sim.on('nc', () => { for (const p of sim.court()) if (mine(p)) sim.addBuff(p, key + 'nc', 'PowerQuick', v[0], {max: v[1], dur: {turn: v[2]}}); });
      break;
    case 'r10': case 'o10':
      for (const p of team) sim.addBuff(p, key + 'at', 'AtkTech', v[0], {mode: 'flat'});
      if (d.id === 'r10') sim.on('score', e => { const a = e.action; if (here(e.scorer) && a && (a.type === 'spike' || a.type === 'dump')) sim.heal(e.scorer, v[1], 'Coach PA'); });
      break;
    default:
      if (d.t === 'p') for (const p of team) { sim.addBuff(p, key + 'pct', d.stat, v[0], {mode: 'base'});
        // rule coachPaPct: the start value already holds the percentage of the base value; in the match the same percentage comes once more
        // on the whole start value (captures 12/2026: buffs 6111001-6111064, e.g. Kuroo Block 5,001.5 with it, then +300.1 = 6 %)
        if (sim.cc.coachPaPct) sim.addBuff(p, key + 'pctM', d.stat, v[0]); }
      else if (d.t === 'b') for (const p of team) sim.addBuff(p, key + 'flat', d.stat, v[0], {mode: 'flat'});
  }
};
HFH.applyCoach = function (sim) {
  const c = sim.team.coach; if (!c || !c.id) return;
  const co = HFH.DATA.coaches.find(x => x.id === +c.id); if (!co) return;
  const lv = c.lv || 3, P = i => pv(co.params[i], lv);
  sim.coach = co.name;
  if (sim.cc.coachBasic !== false) { const basic = HFH.coachBasic(c); for (const p of sim.players) sim.addBuff(p, 'coach:basic', 'Basic', basic, {mode: 'flat'}); }
  sim.withSrc({kind: 'coachpa'}, () => HFH.coachPAs(c).forEach((pa, i) => HFH.applyCoachPA(sim, pa, i)));
  const pbAll = (key, val, filter, ref) => { for (const p of sim.players) sim.addPB(p, key, val, {filter, ref}); };
  switch (co.id) {
    case 1: // Ukai
      pbAll('coach:ukai', P(0), a => HFH.isQuick(a), 'Quick');
      sim.on('matchStart', () => {
        // random: one of the 6 starters on positions 1-6, each 1 in 6 (a starter the libero replaces counts, the libero does not).
        // A chosen player stands for restarting until the bonus lands on him.
        const starters = sim.players.filter(p => !p.isLibero && (p.onCourt || p.replaced));
        let t = c.target && c.target !== 'random' ? sim.byId[c.target] : null;
        if (!t || !starters.includes(t)) t = sim.pick(starters);
        sim.coachRandom = !(c.target && c.target !== 'random' && t && t.id === +c.target);
        const ult = t && t.skills.find(s => s.slot === 'S4');
        // rule ukaiAllUlts (4.63.313): the cut reaches every Ult of the target, not only S4. With Korai
        // (Winter Sports) R4 the three Versatile contacts are Ults too (captures: Ukai on Korai with R4, 24 Versatile receives 2 net
        // crossings apart in 9 matches; another coach 0 in 14 matches)
        const ults = t ? t.skills.filter(s => s === ult || (sim.cc.ukaiAllUlts && s.isUlt())) : [];
        for (const u of ults) { if (sim.cc.coachPermanent) sim.addCdMod(u, -P(2), 'Ukai'); else sim.reduceCd(u, P(2)); }
        if (ult) { sim.coachTarget = t.short; sim.L(`Coach Ukai: ${t.short} Ult-Cooldown -${P(2)}`); }
      });
      break;
    case 2: // Irihata
      pbAll('coach:iri', P(0), a => HFH.isPower(a), 'Power');
      // rule iriNow: the stack comes at the start of the Power Spike and counts for it (buff 6100123)
      sim.on(sim.cc.iriNow ? 'preAction' : 'action', a => { if (HFH.isPower(a)) sim.addPB(a.actor, 'coach:iri2', P(1), {filter: x => HFH.isPower(x), ref: 'Power', max: P(2)}); });
      break;
    case 3: // Nekomata
      pbAll('coach:neko', P(0), a => a.type === 'receive', 'Receive');
      sim.aura({stat: 'Receive', val: P(1), on: q => q.back}); sim.aura({stat: 'PowerQuick', val: P(2), on: q => q.back});
      break;
    case 4: // Oiwake
      pbAll('coach:oiw', P(0), a => a.type === 'block', 'Block');
      sim.on('preAction', a => { if (a.type === 'block' && a.opp && a.opp.sub === 'power') a.bonus.push({ref: 'Block', pct: P(1)}); });
      sim.on('blockEnd', e => { if (e.quality === 'PERFECT') sim.addMorale(P(2)); });
      break;
    case 5: // Washijo
      pbAll('coach:wash', P(0), a => HFH.isPower(a), 'Power');
      sim.on('matchStart', () => { const t = sim.court().slice().sort((a, b) => b.stat('Power') - a.stat('Power'))[0]; if (t) sim.addBuff(t, 'coach:wash2', 'Power', P(1)); });
      break;
    case 6: // Yamiji
      sim.on('matchStart', () => sim.addMorale(P(0)));
      sim.aura({stat: 'PowerQuick', val: P(1), on: () => sim.isAwakened()});
      sim.on('awaken', () => { sim.yamijiFirst = true; });
      sim.on('preAction', a => { if (a.type === 'spike' && sim.yamijiFirst) { a.bonus.push({ref: a.stat, pct: P(2)}); sim.yamijiFirst = false; } });
      break;
    case 7: // Kurosu
      // rule kurDebuff (4.63.321): the Awareness cut is a debuff where the buff table marks it (6100601/611/621: JP since 26.11.2026,
      // not Global). Set once at the start; what removes debuffs can take it for the rest of the match, the Strength stays
      for (const p of sim.players) { if (sim.cc.kurDebuff && sim.debJp) sim.addDebuff(p, 'coach:kur1', 'Awareness', -30); else sim.addBuff(p, 'coach:kur1', 'Awareness', -30); sim.addBuff(p, 'coach:kur2', 'Strength', P(0)); }
      sim.on('preAction', a => { const t = a.offense ? a.actor.sec('AtkTech') : a.actor.sec('DefTech'); if (t > 40) a.bonus.push({ref: a.stat, pct: P(1)}); });
      break;
    case 8: // Takeda (JP update of 26.11.2026; coachlist 22-24, buffs 61007xx, text FID 1933471341; not tested in the game)
      // after an own Power Spike the next own Quick Spike gets ATK Technique +P(0) for its spiker, after an own Quick Spike the
      // next own Power Spike gets Strength +P(1) (crit factor); 1 stack each, used up by that spike
      sim.takedaQ = false; sim.takedaP = false;
      sim.on('preAction', a => {
        if (HFH.isQuick(a) && sim.takedaQ) { a.techAdd = (a.techAdd || 0) + P(0); sim.takedaQ = false; sim.L(`Coach Takeda: ${a.actor.short} ATK Technique +${P(0)} %`); }
        else if (HFH.isPower(a) && sim.takedaP) { a.critStr = (a.critStr || 0) + P(1); sim.takedaP = false; sim.L(`Coach Takeda: ${a.actor.short} Strength +${P(1)} %`); }
      });
      sim.on('action', a => { if (HFH.isPower(a)) sim.takedaQ = true; else if (HFH.isQuick(a)) sim.takedaP = true; });
      break;
  }
};

})(typeof window !== 'undefined' ? window : globalThis);
