// Kit audit: the stack limit, duration and stacking type of every stat buff a character's kit gives in the simulator,
// against the game's buff table (tables_en/buff.json). Runs every character a few matches with max skills and R4,
// records each addBuff call of his kit and pairs it with a table buff of the same character, stat and value.
// usage: node tools/audit/kit_audit.mjs [--tables <dir with buff.json>] [--html dist/live/index.html] [--runs 3] [--json out.json] [--all]
// Codes (checked against server captures 17./18.11.2026): Time 2 = whole match, 3 = turns (rallies), 6 = net crossings;
// OverlayType 1 = stacks with an own timer each (Sugawara AS R4, Korai WS S1), 2 = one, refreshed, 3 = one;
// ModifyType 2 = % of the base value, 1 = fixed (secondary stats in 1/100 %-points). ModifyTarget: 0 Quick 1 Power 2 Set
// 3 Block 4 Receive 5 Serve 6 Save 9 Awareness 10 Strength 11 ATK Technique 12 Reflex 13 Spirit 14 DEF Technique.
import fs from 'fs';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const TABLES = arg('tables', 'D:/2nd Brain/Haikyu-Fly-High-Analyse/tables_en');
const HTML = arg('html', 'dist/live/index.html'), RUNS = +arg('runs', 3), OUT = arg('json', null);
const html = fs.readFileSync(HTML, 'utf8');
const a0 = html.indexOf('// ---- engine.js'), z0 = html.indexOf('// ---- art.js');
const dm = html.match(/<script type="application\/json" id="hfh-data">([\s\S]*?)<\/script>/);
globalThis.self = globalThis; globalThis.window = globalThis; globalThis.HFH = {};
(0, eval)(html.slice(a0, z0));
const D = HFH.loadData(JSON.parse(dm[1]));
const rows = n => { const d = JSON.parse(fs.readFileSync(`${TABLES}/${n}.json`, 'utf8')); return d.rows || d; };

// ---- table side: stat buffs (Type 2) per character, grouped by slot
const STAT = {0: 'Quick', 1: 'Power', 2: 'Set', 3: 'Block', 4: 'Receive', 5: 'Serve', 6: 'Save', 9: 'Awareness', 10: 'Strength', 11: 'AtkTech', 12: 'Reflex', 13: 'Spirit', 14: 'DefTech'};
const GROUPS = {Basic: [0, 1, 2, 3, 4, 5, 6], BlockPowerQuick: [0, 1, 3], PowerQuick: [0, 1], BlockQuick: [0, 3], BlockPowerQuick2: [1, 3], PowerBlock: [1, 3]};
const SEC = new Set([9, 10, 11, 12, 13, 14]);
const SLOT = {1: 'S1', 2: 'S2', 3: 'S3', 4: 'S4', 5: 'R'};
const tb = {};
for (const r of rows('buff')) {
  if (r.Type !== 2) continue;
  const id = String(r.ID); if (id.length !== 8) continue;
  const ch = +id.slice(0, 4), slot = SLOT[id[4]] || '?';
  let tg = r.ModifyTarget; tg = Array.isArray(tg) ? tg : [tg]; if (tg.some(t => !(t in STAT))) continue;
  if (r.ArgsType !== 1 || typeof r.Args !== 'number') continue;   // only plain values (others depend on a stat or stack count)
  const pct = r.ModifyType === 2 || (r.ModifyType === 1 && tg.every(t => SEC.has(t)));
  const val = r.ModifyType === 2 || tg.every(t => SEC.has(t)) ? r.Args / 100 : r.Args;
  (tb[ch] = tb[ch] || []).push({id: r.ID, slot, stats: tg.slice().sort((a, b) => a - b).join(','), val, mode: pct ? 'pct' : 'flat', overlay: r.OverlayType, limit: r.OverlayLimit, time: r.Time, tv: r.TimeValue});
}

// the table has every skill part once per skill level (e.g. 27113111/12/13 = 10/13/16 %); the audit plays max levels, so a
// lower-level row only matches some other part by chance: drop a row when a row of the same part with a higher id (1-9 up)
// and a higher value exists
for (const ch of Object.keys(tb)) {
  const L = tb[ch], same = (a, b) => a.slot === b.slot && a.stats === b.stats && a.mode === b.mode && a.overlay === b.overlay && a.limit === b.limit && a.time === b.time && a.tv === b.tv;
  tb[ch] = L.filter(t => !L.some(u => u !== t && same(t, u) && u.id > t.id && u.id - t.id <= 9 && u.val > t.val));
}
// ---- simulator side: record addBuff calls of each kit
const statIds = s => (Array.isArray(s) ? s : [s]).flatMap(x => GROUPS[x] || Object.entries(STAT).filter(([, n]) => n === x).map(([k]) => +k));
const rec = {};
const orig = HFH.Sim.prototype.addBuff;
HFH.Sim.prototype.addBuff = function (p, key, stat, val, o) {
  o = o || {}; const src = o.from || this.curSrc;
  const owner = src && src.p && src.p.id; const kind = src && src.kind;
  if (owner && kind !== 'mem' && typeof val === 'number' && val && stat !== 'PB' && !String(key).includes(':')) {
    const ids = [...new Set(statIds(stat))].sort((a, b) => a - b).join(',');
    if (ids) { const k = `${owner}|${key}|${ids}|${+val.toFixed(4)}|${o.mode || 'pct'}`; if (!rec[k]) rec[k] = {owner, key, stats: ids, val: +val.toFixed(4), mode: o.mode || 'pct', max: o.max || 1, dur: o.dur ? JSON.stringify(o.dur) : 'match', own: !!o.own, n: 0}; rec[k].n++; }
  }
  return orig.call(this, p, key, stat, val, o);
};
// auras with a fixed value (permanent conditional bonuses such as "while he is on court, players with a block skill +10 % Block")
const origAura = HFH.Sim.prototype.aura;
HFH.Sim.prototype.aura = function (def) {
  const r = origAura.call(this, def); const src = def.from || this.curSrc;
  const owner = src && src.p && src.p.id;
  if (owner && src.kind !== 'mem' && typeof def.val === 'number' && def.val && def.stat !== 'PB') {
    const ids = [...new Set(statIds(def.stat))].sort((a, b) => a - b).join(','), mode = def.mode || 'pct';
    if (ids) { const k = `${owner}|aura|${ids}|${+def.val.toFixed(4)}|${mode}`; if (!rec[k]) rec[k] = {owner, key: 'aura', stats: ids, val: +def.val.toFixed(4), mode, max: 1, dur: 'match', own: false, n: 0}; rec[k].n++; }
  }
  return r;
};
const chars = D.characters.filter(c => c.pos !== 'Li'), libs = D.characters.filter(c => c.pos === 'Li');
const full = c => ({id: c.id, lv: 80, stars: 6, R: 4, skill: {S1: 3, S2: 3, S3: 3, S4: 5}});
let errs = 0;
for (const c of [...chars, ...libs]) {
  for (let r = 0; r < RUNS; r++) {
    const others = chars.filter(x => x.id !== c.id); const pick = i => others[(c.id * 7 + r * 13 + i * 31) % others.length];
    const slots = {}; for (let s = 1; s <= 6; s++) slots[s] = full(s === 1 && c.pos !== 'Li' ? c : pick(s));
    const team = {slots, libero: c.pos === 'Li' ? full(c) : full(libs[(c.id + r) % libs.length]), bench: [full(pick(7)), full(pick(8))], liberoFor: 'WS', coach: {id: 1, lv: 3}};
    try { new HFH.Sim(D, team, {}, 1000 + r, {}).run(); } catch (e) { errs++; }
  }
}

// ---- pair and compare
const findings = []; const unmatched = []; const paired = [];
const durOf = t => t.time === 2 ? 'match' : t.time === 3 ? JSON.stringify({turn: t.tv}) : t.time === 6 ? JSON.stringify({nc: t.tv}) : `time${t.time}:${t.tv}`;
for (const ch of Object.keys(tb)) {
  const sims = Object.values(rec).filter(x => x.owner === +ch);
  const name = (D.charById[ch] || {}).name || ch;
  for (const t of tb[ch]) {
    const cand = sims.filter(s => s.stats === t.stats && Math.abs(s.val - t.val) < 1e-3 && s.mode === t.mode);
    if (!cand.length) { if (D.charById[ch]) unmatched.push({ch: +ch, name, ...t}); continue; }
    // several kit buffs can have the same stat and value (a permanent base bonus and a short extra): take the one that fits best
    const check = s => {
      const issues = [];
      if ((t.limit || 1) !== (s.max || 1)) issues.push(`limit table ${t.limit} / sim ${s.max}`);
      const td = durOf(t); if (!td.startsWith('time') && td !== s.dur) issues.push(`duration table ${td} / sim ${s.dur}`);
      if (t.overlay === 1 && (t.limit || 1) > 1 && t.time !== 2 && !s.own) issues.push('stacks share one timer in sim (table: own timer per stack)');
      return issues;
    };
    const eqv = i => /duration table \{"nc":[12]\} \/ sim \{"touch":1\}/.test(i) || /duration table \{"turn":1\} \/ sim match/.test(i);
    const score = L => L.filter(i => !eqv(i)).length;
    const best = cand.map(s => ({s, issues: check(s)})).sort((x, y) => score(x.issues) - score(y.issues) || x.issues.length - y.issues.length)[0];
    const s = best.s, issues = best.issues;
    paired.push({ch: +ch, buff: t.id, slot: t.slot, simKey: s.key, issues: issues.filter(i => !eqv(i))});
    if (issues.length) findings.push({ch: +ch, name, buff: t.id, slot: t.slot, simKey: s.key, stats: t.stats, val: t.val, issues});
  }
}
const covered = new Set(Object.values(rec).map(x => x.owner));
console.log(`characters ${chars.length + libs.length}, with table stat buffs ${Object.keys(tb).length}, with recorded kit buffs ${covered.size}, run errors ${errs}`);
console.log(`table buffs paired: ${Object.values(tb).flat().length - unmatched.length} of ${Object.values(tb).flat().length}; findings ${findings.length}`);
// probably the same behaviour, written another way: "for 1-2 net crossings" vs "the next touch only" (a buff given right
// before the player's own action), and "1 turn, given again at every turn start" vs "for the match"
const equiv = i => /duration table \{"nc":[12]\} \/ sim \{"touch":1\}/.test(i) || /duration table \{"turn":1\} \/ sim match/.test(i);
// findings checked by hand (char|sim key|start of the issue): shown apart with the reason, not as open
const REVIEWED = {
  '1110|h1110s3c|limit': 'right: with R2 the limit rises on purpose (the audit runs with R4)',
  '2704|aranSW|limit': 'same: 99 and 999 both mean no limit in practice',
  '5303|yaAn|limit': 'same: 99 and 999 both mean no limit in practice',
  '5104|fuS1s|limit': 'wrong pairing: the table buff is R4 (fuR4, max 2, whole match: right)',
  '5104|fuS1s|duration': 'wrong pairing: the table buff is R4 (fuR4, max 2, whole match: right)',
  '5502|iwR4|limit': 'wrong pairing: the table buff is his permanent S1 Receive bonus',
  '5502|iwR4|duration': 'wrong pairing: the table buff is his permanent S1 Receive bonus',
  '5603|osS3u|limit': 'wrong pairing: the table buff is the set-skill part (osS3, max 4, whole match: right)',
  '5603|osS3u|duration': 'wrong pairing: the table buff is the set-skill part (osS3, max 4, whole match: right)',
  '5901|hjR2q|limit': 'wrong pairing: the table buff is S3 Yearning (an aura per stack in the simulator)',
  '5901|hjR2t|limit': 'open conflict: text "up to 20 %" (4 stacks), table OverlayLimit 8; no server data, the text stays',
  '1201|aura|duration': 'wrong pairing: the table row is S4 "for this serve +20 % Strength" (done for the serve); the aura is his S2 Strength for power players',
  '1506|f1506r2|duration': 'open conflict: text R2 "Serve +10 %" (permanent), table 2 crossings (trigger: resonance >= 6, TimePoint 2); the text stays',
  '1604|ohiraS3a|duration': 'wrong pairing: the table row is R2 (setter +8 % Awareness on the next set, ohiraR2a, right); ohiraS3a is his permanent S3',
  '2510|saS1q|duration': 'open conflict: text "Receive +15 % until the next receive" (simulator), table 1 crossing; the text stays',
  '5402|aura|duration': 'wrong pairing: the table row is S1 "next set +30 % Awareness" (koS1set, right); the aura is his S3',
  '5402|koR2d|duration': 'right, seen in the game (Effect Info 18.11.2026: Defense Technique Up +10 %, 1 Set(s)): the text "for 1 match" is right, the table (2 crossings) is not',
  '5901|hjS1|duration': 'wrong pairing: the table row is S1 "after EVOLVED QUICK +20 % Quick until the next spike"; hjS1 is his permanent +20 % Quick',
  '5206|haS3|duration': 'same: given at the end of a rally for 1 rally; the simulator ticks turns right after turnEnd, so it writes 1 + 1',
  '5304|kiR2s|duration': 'same: given at the end of a rally for 1 rally; the simulator ticks turns right after turnEnd, so it writes 1 + 1',
  '5304|kiR2p|duration': 'same: given at the end of a rally for 1 rally; the simulator ticks turns right after turnEnd, so it writes 1 + 1',
  '5902|kjS1|duration': 'same: given at the end of a rally for 1 rally; the simulator ticks turns right after turnEnd, so it writes 1 + 1',
  '1512|obrR4|duration': 'same: the table marks him at every rally start while he is in the front row; the simulator gives the blocker the Reflex for his block',
  '1231|o1231s2|duration': 'open conflict: text "8 net crossings" (simulator), table 9; the text stays',
  '2605|kuS3r|duration': 'open conflict: text "Reflex +20 % for 2 net crossings" (simulator), table 1; the text stays',
  '5504|giS3u|duration':'right: the table has this +100 % Power twice (55043161 whole match, 55043162 2 net crossings); the text and the simulator use 2 crossings',
};
const reviewed = [];
const real = new Map();
for (const f of findings) { const iss0 = f.issues.filter(i => !equiv(i)); const iss = iss0.filter(i => { const r = REVIEWED[`${f.ch}|${f.simKey}|${i.split(' ')[0]}`]; if (r) reviewed.push(`${f.ch} ${f.name.slice(0, 30)} ${f.simKey}: ${i} -> ${r}`); return !r; }); if (!iss.length) continue; const k = f.ch + '|' + f.simKey + '|' + iss.join(';'); if (!real.has(k)) real.set(k, {...f, issues: iss, ids: [f.buff]}); else real.get(k).ids.push(f.buff); }
const cat = i => i.startsWith('stacks') ? 'A own timer per stack missing' : i.startsWith('limit') ? 'B stack limit' : i.includes('table match') ? 'C table: whole match, sim: runs out' : i.includes('/ sim match') ? 'D table: runs out, sim: whole match' : 'E other duration';
const groups = {}; for (const f of real.values()) for (const i of f.issues) (groups[cat(i)] = groups[cat(i)] || []).push({...f, issue: i});
console.log(`\nafter dropping probably equal cases and level variants: ${[...real.values()].length} open findings, ${new Set(reviewed).size} checked by hand`);
if (process.argv.includes('--reviewed')) for (const r of new Set(reviewed)) console.log('  checked: ' + r);
for (const g of Object.keys(groups).sort()) { console.log(`\n## ${g} (${groups[g].length})`); for (const f of groups[g]) console.log(`  ${f.ch} ${f.name.slice(0, 34).padEnd(34)} ${f.slot} buff ${f.ids[0]}${f.ids.length > 1 ? ' (+' + (f.ids.length - 1) + ' levels)' : ''} sim ${f.simKey} [${f.stats}] ${f.val}: ${f.issue}`); }
if (process.argv.includes('--all')) {
const byType = {}; for (const f of findings) for (const i of f.issues) { const k = i.replace(/[\d.]+/g, 'n').replace(/\{[^}]*\}/g, '{..}'); byType[k] = (byType[k] || 0) + 1; }
console.log('by kind:', byType);
for (const f of findings) console.log(`${f.ch} ${f.name.padEnd(36).slice(0, 36)} ${f.slot} ${f.buff} ${f.simKey} [${f.stats}] ${f.val}: ${f.issues.join('; ')}`);
}
if (OUT) fs.writeFileSync(OUT, JSON.stringify({paired, findings, real: [...real.values()], unmatched}, null, 1));
