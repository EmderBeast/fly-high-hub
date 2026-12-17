// Round C: closer look at what round A only screened (budget, libero), the investment focus, the screenshot lineup and the attack side.
// node genC.js [base.json]  -> out/vC.json   (needs out/oA_d.json; 150 matches per opponent unless noted)
process.env.LIVE = process.env.LIVE || '../../peak';
const L = require(__dirname + '/lib.js'); const {D, clone} = L; const fs = require('fs');
const baseF = process.argv[2] || __dirname + '/out/def.json';
const base0 = (j => j.team || j)(JSON.parse(fs.readFileSync(baseF, 'utf8'))), o = require(__dirname + '/out/oA_d.json');
const val = (v) => (typeof v === 'object' && v ? v.v : v);
const IDS = [5604, 5602, 5305, 5603, 5304, 5601, 5605];
const V = []; const add = (key, t, per, extra) => V.push(Object.assign({key, team: t, side: 'd', per, seed: 5000}, extra || {}));
const R = {R1: {S1: 1, S2: 1, S3: 1, S4: 1}, R2: {S1: 1, S2: 1, S3: 1, S4: 3}, R4: {S1: 2, S2: 2, S3: 2, S4: 4}};
// budget: the 3 best replacements of round A per card, now with 150 matches per opponent
for (const id of IDS.filter((x) => x !== 5605)) { const s = L.slotOf(base0, id);
  const top = Object.entries(o).filter(([k]) => k.startsWith(`bud:${id}:`)).sort((a, b) => val(b[1]) - val(a[1])).slice(0, 3).map(([k]) => +k.split(':')[2]);
  for (const c of top) { const t = clone(base0); t.slots[s] = L.B(c); if (+t.coach.target === id) t.coach.target = c; t.bench = t.bench.filter((x) => x.id !== c); add(`bud:${id}:${c}`, t, 150, {po: true}); } }
// libero: Komori WB at R1/R2/R4 and the best other liberos at full resonance
for (const r of ['R1', 'R2', 'R4']) { const t = clone(base0); t.libero.skill = clone(R[r]); add(`li:5605:${r}`, t, 150); }
for (const li of [5507, 5903, 5303, 1104, 2513]) { const t = clone(base0); t.libero = L.B(li) || Object.assign(clone(base0.libero), {id: li, memory: null}); add(`li:${li}:R6`, t, 150); }
// investment focus: Sakusa + Komori full, everyone else lower; and the other way round
for (const r of ['R1', 'R2', 'R4']) {
  { const t = clone(base0); for (const id of IDS) if (id !== 5604 && id !== 5605) L.get(t, id).skill = clone(R[r]); add(`core6:rest${r}`, t, 150); }
  { const t = clone(base0); for (const id of [5604, 5605]) L.get(t, id).skill = clone(R[r]); add(`core${r}:rest6`, t, 150); } }
// potentials: only Sakusa + Komori have potentials / everyone but them
{ const t = clone(base0); for (const id of IDS) if (id !== 5604 && id !== 5605) L.get(t, id).pot = null; add('pot:onlycore', t, 150); }
{ const t = clone(base0); for (const id of [5604, 5605]) L.get(t, id).pot = null; add('pot:nocore', t, 150); }
{ const t = clone(base0); for (const id of IDS) L.get(t, id).pot.lvl = 6; add('pot:all6', t, 150); }
// memories: nobody has one / everyone at tier 1
{ const t = clone(base0); for (const id of IDS) L.get(t, id).memory = null; add('mem:none', t, 150); }
{ const t = clone(base0); for (const id of IDS) L.get(t, id).memory.lv = 1; add('mem:all1', t, 150); }
// Python's idea: Kita's memory on Sakusa
{ const t = clone(base0); L.get(t, 5604).memory = {id: 215304, lv: 5}; add('mem:sakusa-kita', t, 150); }
// coach: Washijo against Kurosu with 300 matches per opponent, Kurosu's target
{ const t = clone(base0); t.coach.id = 5; add('coach:washijo300', t, 300, {po: true}); }
for (const id of [5604, 5602, 5305, 5304, 5601]) { const t = clone(base0); t.coach.target = id; add('ctarget:' + id, t, 150); }
// the lineup of the screenshot and the result of search 1 on the same seeds
for (const f of ['start', 'def_s1']) { const t = (j => j.team || j)(JSON.parse(fs.readFileSync(__dirname + `/out/${f}.json`, 'utf8'))); add('team:' + f, t, 300, {po: true}); }
// the found order with the builds of the screenshot team (what the order alone is worth) and the screenshot order with the found builds
{ const s = (j => j.team || j)(JSON.parse(fs.readFileSync(__dirname + '/out/start.json', 'utf8'))); const t = clone(s);
  for (const k of Object.keys(base0.slots)) t.slots[k] = clone(L.get(s, base0.slots[k].id)); add('team:order-only', t, 300);
  const u = clone(base0); for (const k of Object.keys(s.slots)) u.slots[k] = clone(L.get(base0, s.slots[k].id)); add('team:builds-only', u, 300); }
// the same lineup as an attack
add('atk:base', clone(base0), 300, {side: 'a', po: true});
{ const s = (j => j.team || j)(JSON.parse(fs.readFileSync(__dirname + '/out/start.json', 'utf8'))); add('atk:start', s, 300, {side: 'a', po: true}); }
for (const sp of ['auto', 'receive', 'power', 'block']) { const t = clone(base0); t.specialty = sp; add('atk:spec:' + sp, t, 150, {side: 'a'}); }
{ const t = clone(base0); t.autoSwitch = true; add('atk:autoswitch', t, 150, {side: 'a'}); }
fs.writeFileSync(__dirname + '/out/vC.json', JSON.stringify(V));
console.log(V.length, 'matches', V.reduce((s, v) => s + v.per * 8, 0), V.map((v) => v.key).join(' '));
