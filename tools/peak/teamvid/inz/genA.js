// Round A: every part a team video must show (see ../LIESMICH.md), for the team in out/<base>.json (default def.json = defense).
// node genA.js [base.json] [side d|a]  -> out/vA_<side>.json
process.env.LIVE = process.env.LIVE || '../../peak';
const L = require(__dirname + '/lib.js'); const {D, M, clone, HFH} = L; const fs = require('fs');
const baseF = process.argv[2] || __dirname + '/out/def.json', side = process.argv[3] || 'd';
const base0 = (j => j.team || j)(JSON.parse(fs.readFileSync(baseF, 'utf8')));
const team = () => clone(base0);
const IDS = [5604, 5602, 5305, 5603, 5304, 5601, 5605];
const V = []; const add = (key, t, per, extra) => V.push(Object.assign({key, team: t, side, per, seed: 5000}, extra || {}));
add('base', team(), 300, {po: true}); add('base150', team(), 150);
// lineup specialty + auto switch (defense)
for (const sp of ['auto', 'receive', 'power', 'quick', 'block']) { const t = team(); t.specialty = sp; add('spec:' + sp, t, 150, {po: true}); }
if (side === 'd') { const t = team(); t.autoSwitch = !t.autoSwitch; add('spec:autoswitch', t, 150, {po: true}); }
// coaches (same level and traits, only the coach changes) and the coach's target
for (const c of D.coaches) { const t = team(); t.coach.id = c.id; add('coach:' + c.id, t, 150); }
// libero role
for (const r of ['MB', 'WS', 'OP', 'S', 'off']) { const t = team(); t.liberoFor = r; add('lifor:' + r, t, 150); }
// memory screen: every memory of the position at tier 1 and tier 5, and none
for (const id of IDS) { const pos = D.charById[id].pos;
  { const t = team(); L.get(t, id).memory = null; add(`m:${id}:none:0`, t, 30); }
  for (const m of D.memories.filter((m) => m.pos === pos)) for (const lv of [1, 5]) { const t = team(); L.get(t, id).memory = {id: m.id, lv}; add(`m:${id}:${m.id}:${lv}`, t, 30); } }
// resonance: one player down, the rest full
for (const id of IDS) for (const [nm, sk] of [['R1', {S1: 1, S2: 1, S3: 1, S4: 1}], ['R2', {S1: 1, S2: 1, S3: 1, S4: 3}], ['R4', {S1: 2, S2: 2, S3: 2, S4: 4}]]) { const t = team(); L.get(t, id).skill = sk; add(`r:${id}:${nm}`, t, 150); }
// everyone at the same resonance (how the whole team scales)
for (const [nm, sk] of [['R1', {S1: 1, S2: 1, S3: 1, S4: 1}], ['R2', {S1: 1, S2: 1, S3: 1, S4: 3}], ['R4', {S1: 2, S2: 2, S3: 2, S4: 4}]]) { const t = team(); for (const id of IDS) L.get(t, id).skill = clone(sk); add('rall:' + nm, t, 150); }
// potentials: none / level 6 / other 4-piece sets / main stats
const SETS = {WS: ['Power Rise', 'Status EnH.', 'Morale Surge', 'Power Vibe', 'Assist Receive', 'Supreme Receive', 'Forceful Guard'], MB: ['Rapid Quick Attack', 'Sharp Sense', 'Awareness EnH.', 'Precise Block', 'Block Movement', 'Forceful Guard'],
  OP: ['Rapid Quick Attack', 'Sharp Sense', 'Awareness EnH.', 'Precise Set', 'Forceful Guard'], S: ['Precise Set', 'Precise Serve', 'Setter Dump', 'Rapid Quick Attack'], Li: ['Precise Set', 'Assist Receive', 'Supreme Receive', 'Forceful Guard', 'Precise Serve']};
for (const id of IDS) { const pos = D.charById[id].pos;
  { const t = team(); L.get(t, id).pot = null; add(`p:${id}:none`, t, 150); }
  { const t = team(); L.get(t, id).pot.lvl = 6; add(`p:${id}:lvl6`, t, 150); }
  const cur = L.get(base0, id).pot;
  // another 4-piece set (the old 4-piece becomes the 2-piece when the new one was the 2-piece); the search (gsearch4 GRP pot) tries more
  for (const s4 of SETS[pos]) { if (s4 === cur.set4) continue; const t = team(); const p = L.get(t, id).pot; if (s4 === p.set2) p.set2 = p.set4; p.set4 = s4; add(`ps:${id}:${s4}`, t, 60); } }
// bonds
for (const b of [1, 3]) { const t = team(); t.bondStar = b; add('b:star' + b, t, 150); }
// libero choice (R6 and R1) and budget (one card missing: every card of the same position that has a meta build)
const LIS = D.characters.filter((c) => c.pos === 'Li').map((c) => c.id);
for (const li of LIS) { if (li === 5605) continue; const t = team(); const b = L.B(li); t.libero = b || Object.assign(clone(base0.libero), {id: li, memory: null});
  add(`li:${li}:R6`, t, 60); const t2 = clone(t); t2.libero.skill = {S1: 1, S2: 1, S3: 1, S4: 1}; add(`li:${li}:R1`, t2, 60); }
{ const t = team(); t.libero.skill = {S1: 1, S2: 1, S3: 1, S4: 1}; add('li:5605:R1', t, 60); }
for (const id of IDS.filter((x) => x !== 5605)) { const pos = D.charById[id].pos; const s = L.slotOf(base0, id);
  for (const c of D.characters.filter((c) => c.pos === pos && c.id !== id)) { if (IDS.includes(c.id)) continue; const b = L.B(c.id); if (!b) continue; const t = team(); t.slots[s] = b; if (+t.coach.target === id) t.coach.target = c.id; t.bench = t.bench.filter((x) => x.id !== c.id); add(`bud:${id}:${c.id}`, t, 30); } }
// bench: without each bench player
for (const b of base0.bench) { const t = team(); t.bench = t.bench.filter((x) => x.id !== b.id); add('bench:-' + b.id, t, 150); }
{ const t = team(); t.bench = []; add('bench:none', t, 150); }
fs.writeFileSync(__dirname + `/out/vA_${side}.json`, JSON.stringify(V));
const cnt = {}; for (const v of V) { const k = v.key.split(':')[0]; cnt[k] = (cnt[k] || 0) + 1; } console.log(V.length, cnt, 'matches', V.reduce((s, v) => s + v.per * 8, 0));
