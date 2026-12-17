// node showteam.js team.json : the lineup in words (places, memory, potentials, coach)
process.env.LIVE = process.env.LIVE || '../../peak';
const L = require(__dirname + '/lib.js'); const {D} = L;
const t = (j => j.team || j)(JSON.parse(require('fs').readFileSync(process.argv[2])));
const one = (s, p) => `${s} ${D.charById[p.id].name} | mem ${p.memory ? D.memById[p.memory.id].name + ' T' + p.memory.lv : '-'} | pot ${p.pot ? `4x ${p.pot.set4} + 2x ${p.pot.set2}; I ${p.pot.I} II ${p.pot.II} IV ${p.pot.IV} VI ${p.pot.VI}; rolls ${JSON.stringify(p.pot.rolls)}` : '-'}`;
for (const s of [1, 2, 3, 4, 5, 6]) console.log(one(s, t.slots[s]));
console.log(one('L', t.libero)); console.log('bench: ' + t.bench.map((p) => D.charById[p.id].name).join(', '));
console.log(`libero for ${t.liberoFor}, specialty ${t.specialty}, auto switch ${!!t.autoSwitch}, setter slot ${t.setterSlot}, attack ${t.attackPolicy}, block lead ${t.blockLead}, coach ${D.coaches.find((c) => c.id === t.coach.id).name} target ${t.coach.target}`);
console.log('coach PA: ' + t.coach.pas.map((x) => x.pos + ' ' + x.t).join(', '));
