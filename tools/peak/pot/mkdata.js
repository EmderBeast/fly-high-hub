// 18.12.2026: pk*.json of peakpot.js -> peak/peak-pot-data.js (window.PEAK_POT, read by peak/peak-pot.js and pot/app.js).
// usage: node mkdata.js <date> <engine version> <seeds per opponent> pk0.json pk1.json ...   (later files win)
// Only after a full new search with peakpot.js: since 25.12.2026 re-checks after new rules (tools/pot/pruefen.cjs) go straight into
// peak/peak-pot-data.js with tools/pot/rolle.cjs --neu, the pk*.json in this folder are the search of 18.12.2026.
const fs = require('fs'), path = require('path');
const [date, ver, NS, ...files] = process.argv.slice(2);
// cards whose attack (aw) or defence (rf) crits are forced by skills (audit of the CC guide, tools/potguide/audit.js in the simulator,
// and the thread "Awareness auf SP Kageyama" for 5902): Awareness / Reflex can not add anything, a tied option without it wins
const AW = [5303, 5501, 5801, 5902], RF = [5005, 5701, 6101];
const tie = x => x[1] > -Math.max(0.05, 2 * (x[2] || 0));
const SET2 = {Power: 'Status EnH.', Quick: 'Rapid Quick Attack', Set: 'Precise Set', Block: 'Precise Block', Receive: 'Assist Receive', Awareness: 'Awareness EnH.', Reflex: 'Forceful Guard'};
const GROUPS2 = {Power: ['Status EnH.', 'Morale Surge', 'Power Vibe', 'Power Rise'], Quick: ['Rapid Quick Attack', 'Sharp Sense'], Set: ['Precise Set', 'Precise Serve', 'Setter Dump'], Block: ['Precise Block', 'Block Movement'], Receive: ['Assist Receive', 'Supreme Receive'], Awareness: ['Awareness EnH.'], Reflex: ['Forceful Guard']};
const fixes = [];
function avoid(x, id, name, stat, bonus, set) {
  const swap = (key, list) => { if (x[key] !== stat || !list) return; const alt = list.find(q => q[0] !== stat && tie(q)); if (alt) { fixes.push(`${id} ${name}: ${key} ${stat} -> ${alt[0]}`); x[key] = alt[0]; } };
  const own = {set: 'Set', dump: 'Set', serve: 'Set', power: 'Power', quick: 'Quick', block: 'Block', receive: 'Receive'}[x.r];
  if (x.b2 === bonus && x.f2) { const ok = x.f2.filter(q => q[0] !== bonus && tie(q)), alt = ok.find(q => q[0] === own) || ok[0]; if (alt) { fixes.push(`${id} ${name}: 2-set ${bonus} -> ${alt[0]}`); x.b2 = alt[0]; x.s2 = GROUPS2[alt[0]].find(q => q !== x.s4) || SET2[alt[0]]; } }
  swap('II', x.fII); swap('IV', x.fIV);
  x.subs = x.subs.map(q => q[0] === stat ? [q[0], 0, q[2]] : q).sort((a, b) => b[1] - a[1]);
  if (x.t3 && x.t3[0].includes(set)) delete x.t3;
}
const chars = {};
for (const f of files) for (const [id, o] of Object.entries(JSON.parse(fs.readFileSync(f, 'utf8')))) {
  if (o.error) { console.error('skip', id, o.name, o.error); continue; }
  const x = {r: o.r, gl: o.gl ? 1 : 0, n: o.n, sd: o.sd, own: o.own ? 1 : 0, g: o.g, gs: o.gs, s4: o.s4, s2: o.s2, b2: o.b2, I: o.I, II: o.II, IV: o.IV, VI: o.VI,
    f4: o.f4, f2: o.f2, fI: o.fI, fII: o.fII, fIV: o.fIV, fVI: o.fVI, subs: o.subs};
  if (o.st) x.st = 1;
  const t3s = (o.t222 || []).filter(t => !(AW.includes(+id) && t[0].includes('Awareness EnH.')) && !(RF.includes(+id) && t[0].includes('Forceful Guard')));
  if (t3s.length) x.t3 = t3s[0];   // best 2+2+2: [sets, slot I, distance to the best 4+2, its standard error]
  if (AW.includes(+id)) { avoid(x, id, o.name, 'Awareness', 'Awareness', 'Awareness EnH.'); x.x = ['aw']; }
  if (RF.includes(+id)) { avoid(x, id, o.name, 'Reflex', 'Reflex', 'Forceful Guard'); x.x = ['rf']; }
  chars[id] = x;
}
const out = {date, ver, seeds: {hi: 20 * NS, lo: 10 * NS}, method: 'own', chars};
const head = `/* Peak Challenge – data of the potential guide (peak-pot.js, pot/app.js), made with the page's match engine on ${date} (tools/peak/pot/peakpot.js).
   A card plays in the best attack and defense team of his region that already uses him (own: 1); a card no such team really plays
   (st: 1 = only a starter trick or unused on the bench) goes on his position's spot in the best team. Global and JP cards. */\n`;
fs.writeFileSync(path.join(__dirname, '../../../peak/peak-pot-data.js'), head + 'window.PEAK_POT = ' + JSON.stringify(out) + ';\n');
const byRole = require('../../pot/rolle.cjs').run(true).peak.length; if (byRole) console.log(`${byRole} Karten: bei Gleichstand entscheidet die Rolle (tools/pot/rolle.cjs)`);
console.log(fixes.join('\n')); console.log(Object.keys(chars).length, 'cards');
