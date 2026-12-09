// 08.12.2026: tier_new.json (tier10.js) -> peak/peak-tier-data-v2.js (HFH.PEAK_TIER). Keeps the rank texts (why) of the old file,
// adds teams = the meta indices of the measured teams per pool (for "Team zeigen" in the tier list).
// usage: node mktier10.js tier_new.json ../../peak/peak-tier-data-v2.js DD.MM.YYYY
const fs = require('fs'), [src, dst, date] = process.argv.slice(2);
const R = JSON.parse(fs.readFileSync(src, 'utf8'));
global.window = {}; window.HFH = {}; global.HFH = window.HFH;
eval(fs.readFileSync(dst, 'utf8'));
const old = window.HFH.PEAK_TIER;
const teams = {}; for (const p of Object.keys(R.teams)) teams[p] = {atk: R.teams[p].atk, def: R.teams[p].def};
const out = {date, ver: R.ver, cut: old.cut, teams, list: R.list, why: old.why};
const head = `/* Peak Challenge – data of the tab "Tierlist" (${date}: engine ${R.ver}, meta with the specialty fix (the defense keeps its own
 * specialty, only the attacker counters); before: 22.11.2026, engine 4.63.236).
 * Same method as before (tools/peak/tier10.js): for the two best attack teams and the two best defenses of Global and Japan (meta of
 * peak-meta-cal.js; a position none of them uses is measured in the best team that has it) every character on every slot of his
 * position (starter, sub coming in, libero), against the top 5 of the other side, ${R.per} matches per opponent, full build.
 * v: percentage points above the best N or R card on that slot. teams: the meta indices of the measured teams (rank = index + 1). */
window.HFH = window.HFH || {};
HFH.PEAK_TIER = `;
fs.writeFileSync(dst, head + JSON.stringify(out) + ';\n');
console.log('list', R.list.length, 'teams', JSON.stringify(teams));
