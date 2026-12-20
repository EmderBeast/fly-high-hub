// 20.12.2026 (Emder: build link per character with the best memory and "why", plus other memories that are almost as good):
// in-page part of the CC memory test (runs inside cc/index.html, loaded by ccmem.cjs). Every card plays in the same setup as the
// CC potential guide (pot/data.js): its own best team (HFH.PTEAM, one team per opponent specialty) or, for the cards that hardly
// play the ball there (flag "few"), the guide's fixed test role (SpecTr lineup of tools/potguide/eval.js in the simulator).
// Only the tested card's memory changes; seeds are paired (1000 + i*7919), so every variant plays the same matches.
window.MEMT = (() => {
  const D = HFH.DATA || HFH.loadData(window.HFH_RAW), PT = HFH.PTEAM;
  const clone = o => JSON.parse(JSON.stringify(o));
  const baseName = n => n.replace(/\s*\(.*\)\s*$/, '').trim();
  const memCharCache = {};
  const memChar = m => { if (m.id in memCharCache) return memCharCache[m.id]; const n = m.name.toUpperCase(); let best = null;
    for (const c of D.characters) { const cn = c.name.toUpperCase(); if (n.includes(cn) && (!best || cn.length > best.name.length)) best = c; }
    return (memCharCache[m.id] = best); };
  const memGlobal = m => { const c = memChar(m); return !c || HFH.isGlobal(c.id); };
  // ------------------------------------------------------------ own best team (like evalown.js of the potential guide)
  function hydrate(reg, t) {
    const tab = PT[reg], p = i => i == null ? null : clone(tab.P[i]);
    const team = clone(t); team.slots = {}; for (const s in t.slots) team.slots[s] = p(t.slots[s]);
    team.libero = p(t.libero); team.bench = (t.bench || []).map(p); team.coach = t.coach == null ? null : clone(tab.C[t.coach]); team.cheer = t.cheer == null ? null : clone(tab.H[t.cheer]);
    return team;
  }
  const meOf = (t, id) => (t.libero && t.libero.id === id && t.libero) || Object.values(t.slots).find(s => s && s.id === id) || (t.bench || []).find(s => s && s.id === id) || null;
  const members = t => [...Object.values(t.slots), t.libero, ...(t.bench || [])].filter(Boolean);
  function ownTeams(id) {
    for (const reg of ['gl', 'jp']) {
      const per = PT[reg].T[id]; if (!per) continue;
      const list = Object.entries(per).map(([spec, x]) => ({spec, reg, team: hydrate(reg, x[3])})).filter(x => meOf(x.team, id));
      if (list.length) return list;
    }
    return null;
  }
  // ------------------------------------------------------------ fixed test role (port of setup() in tools/potguide/eval.js)
  const BASE = {1: 5701, 2: 5302, 3: 5702, 4: 5501, 5: 5102, 6: 5402, Li: 1207};
  const ALT = {5701: 5505, 5302: 5103, 5702: 6101, 5501: 5202, 5102: 5602, 5402: 5205, 1207: 5303};
  const PRE = {
    atk: {set4: 'Status EnH.', set2: 'Morale Surge', I: 'Power', II: 'Strength', IV: 'Spirit', VI: 'AtkTech', lvl: 12, rolls: {Strength: 12, Awareness: 3, AtkTech: 2, PowerPct: 6, PowerFlat: 6}},
    quick: {set4: 'Sharp Sense', set2: 'Rapid Quick Attack', I: 'Quick', II: 'Strength', IV: 'Spirit', VI: 'AtkTech', lvl: 12, rolls: {Strength: 12, Awareness: 3, AtkTech: 2, QuickPct: 6, QuickFlat: 6}},
    block: {set4: 'Precise Block', set2: 'Block Movement', I: 'Block', II: 'Quick', IV: 'Spirit', VI: 'Block', lvl: 12, rolls: {Spirit: 9, Reflex: 3, DefTech: 2, BlockPct: 6, BlockFlat: 6}},
    receive: {set4: 'Assist Receive', set2: 'Forceful Guard', I: 'Receive', II: 'Strength', IV: 'Spirit', VI: 'DefTech', lvl: 12, rolls: {Spirit: 9, Reflex: 3, DefTech: 2, ReceivePct: 6, ReceiveFlat: 6}},
    set: {set4: 'Precise Set', set2: 'Precise Serve', I: 'Set', II: 'Set', IV: 'Spirit', VI: 'Set', lvl: 12, rolls: {Strength: 6, AtkTech: 2, SetPct: 6, SetFlat: 6}}
  };
  let SPECTR = null, byId = {}, CHEER = null;
  const ownMem = c => { const m = D.memories.filter(m => m.pos === c.pos && m.name.includes(c.name)).sort((a, b) => b.id - a.id)[0]; return m ? {id: m.id, lv: 5} : null; };
  const player = (id, pot) => { const c = D.charById[id]; return {id, lv: 80, skill: Object.assign({}, HFH.skillMaxOf(c)), memory: ownMem(c), pot: pot || null}; };
  const real = id => byId[id] ? clone(byId[id]) : null;
  const altPlayer = id => { const c = D.charById[id]; const k = c.pos === 'MB' ? 'block' : c.pos === 'S' ? 'set' : c.pos === 'Li' ? 'receive' : (c.lv80['Quick Attack'] > c.lv80['Power Attack'] ? 'quick' : 'atk'); return player(id, clone(PRE[k])); };
  function setup(c, role, pot) {
    const slots = {}; for (const k of ['1', '2', '3', '4', '5', '6']) slots[k] = real(BASE[k]);
    let libero = real(BASE.Li), liberoFor = 'MB', setterSlot = 'auto', attackPolicy = 'smart', priority = [], opening = [5701], target = 5701, at;
    if (role === 'power' || role === 'quick') { at = '1'; attackPolicy = 'priority'; priority = [c.id]; opening = [c.id]; target = c.id; }
    else if (role === 'block') { at = c.pos === 'MB' ? '3' : '2'; if (c.pos === 'S') setterSlot = '4'; }
    else if (role === 'receive') { if (c.pos === 'Li') { at = 'Li'; liberoFor = 'S'; } else { at = '5'; libero = null; } }
    if (role === 'receive') { const k = slots['1']; slots['1'] = slots['2']; slots['2'] = k; }
    else if (role === 'set' || role === 'dump') { at = '4'; setterSlot = '4'; }
    else if (role === 'serve') { at = '1'; slots['5'] = slots['1']; }
    const me = player(c.id, pot);
    if (at === 'Li') libero = me; else slots[at] = me;
    const bn = baseName(c.name);
    for (const k of Object.keys(slots)) if (slots[k] && slots[k].id !== c.id && baseName(D.charById[slots[k].id].name) === bn) { slots[k] = altPlayer(ALT[slots[k].id]); if (opening[0] === 5701 && slots[k].id !== 5701 && !Object.values(slots).some(s => s && s.id === 5701)) opening = [slots[k].id]; }
    if (libero && libero.id !== c.id && baseName(D.charById[libero.id].name) === bn) libero = altPlayer(ALT[libero.id]);
    const onCourt = Object.values(slots).map(s => s.id);
    if (!onCourt.includes(target)) target = onCourt.includes(opening[0]) ? opening[0] : onCourt[0];
    if (!onCourt.includes(opening[0])) opening = [];
    const coach = clone(SPECTR.coach); coach.target = target;
    return {slots, libero, bench: [], liberoFor, setterSlot, attackPolicy, priority, opening, subs: [], coach, bondStar: 5, specialty: 'auto', cheer: CHEER, collLv: 5, collLvs: {}};
  }
  // ------------------------------------------------------------ public
  function init(spectr) {
    SPECTR = spectr; byId = {}; for (const p of [...Object.values(SPECTR.slots), SPECTR.libero, ...SPECTR.bench.filter(Boolean)]) byId[p.id] = p;
    CHEER = HFH.cheerTeam(HFH.cheerMine());
    return {ver: HFH.VERSION, n: D.characters.length, ptDate: PT.date, ptVer: PT.ver};
  }
  // contexts of a card: own teams or the fixed role; pot = the guide's build for the fixed role
  function contexts(id, few, role, pot) {
    const own = few ? null : ownTeams(id);
    if (own) return {kind: 'own', reg: own[0].reg, ctx: own.map(x => ({spec: x.spec, team: x.team}))};
    const c = D.charById[id];
    return {kind: 'role', reg: HFH.isGlobal(id) ? 'gl' : 'jp', ctx: [{spec: null, team: setup(c, role, pot)}]};
  }
  // memories the card can wear: same position, not R; Global cards in a Global setup only with Global memories
  function pool(id, reg) {
    const c = D.charById[id];
    return D.memories.filter(m => m.pos === c.pos && m.rarity !== 'R' && (reg !== 'gl' || memGlobal(m))).map(m => m.id);
  }
  // scores of every variant ({id, lv} or null = no memory), per context and seed (paired): out[v] = [ctx][seed]
  function play(id, info, variants, nSeeds) {
    const seeds = Array.from({length: nSeeds}, (_, i) => 1000 + i * 7919);
    return variants.map(v => info.ctx.map(x => seeds.map(seed => {
      const t = clone(x.team), me = meOf(t, id); me.memory = v ? {id: v.id, lv: v.lv} : null;
      return new HFH.Sim(D, t, x.spec ? {oppSpecialty: x.spec} : {}, seed, {}).run().score;
    })));
  }
  // who else in the team wears a memory (a second copy is needed then)
  function wornBy(info, id) { const o = {}; for (const x of info.ctx) for (const p of members(x.team)) if (p.id !== id && p.memory) (o[p.memory.id] = o[p.memory.id] || new Set()).add(p.id); return Object.fromEntries(Object.entries(o).map(([k, s]) => [k, [...s]])); }
  // action counts of the card in its setup (to say whether he plays the ball at all)
  return {init, contexts, pool, play, wornBy, cur: (info, id) => { const p = meOf(info.ctx[0].team, id); return p && p.memory ? p.memory : null; }};
})();
