// Ausführliches Peak-Video zum besten Abwehrteam eines Servers (Emder 24.12.2026), Gegenstück zu cc-team.cjs: Aufstellung,
// Specialty, Rollen, was jeder Spieler gibt, Libero und Bank, Test-Stand aus dem Spiel, Resonanz-Skala (Siegquote), Top 3
// Memorys auf Tier 1 und 5, Potentials, Bonds, Budget, Konter, Upgrade-Reihenfolge.
//   node tools/video/gen/peak-team.cjs gl|jp <messung.jsonl> > tools/video/videos/peak-team-<reg>-<version>.json
// Zahlen: tools/video/peak-team/analyse.cjs. Test-Stand: teams/tested.json (peak-<reg>-def-1); nur st "ok" heißt bestätigt.
'use strict';
const fs = require('fs'), path = require('path');
const HUB = path.resolve(__dirname, '../../..'), reg = process.argv[2] || 'gl', FILE = process.argv[3];
const regName = reg === 'gl' ? 'Global' : 'Japan';
const M = Object.fromEntries(fs.readFileSync(FILE, 'utf8').split('\n').filter(x => x.trim()).map(l => JSON.parse(l)).map(x => [x.k, x]));
const {D} = require(path.join(HUB, 'tools/teams/tested.cjs')).loadPeak();
const CH = Object.fromEntries(D.characters.map(c => [c.id, c])), MEM = Object.fromEntries(D.memories.map(m => [m.id, m]));
const SPT = require('./sp-text.json'), OWN = require('./cc-team-text.json');
const {abbr} = require('./names.cjs');
const T = M.info.team, VER = M.info.ver;
const TESTED = JSON.parse(fs.readFileSync(path.join(HUB, 'teams/tested.json'), 'utf8')).teams.find(t => t.id === `peak-${reg}-def-1`);

// ---------------------------------------------------------------- Namen und Sprache
const NICK = {KOZUME: 'Kenma', HAIBA: 'Lev', OJIRO: 'Aran', HOSHIUMI: 'Korai'};
const title = s => s.trim().toLowerCase().replace(/\b[a-z]/g, x => x.toUpperCase()).replace(/'S\b/g, "'s");
const setOf = n => (n.match(/\((.+)\)/) || [])[1];
const nickOf = n => { const w = n.replace(/ \(.+\)$/, '').split(' '), l = w[w.length - 1].toUpperCase(); return NICK[l] || title(l === 'MIYA' ? w[0] : l); };
const nm = id => nickOf(CH[id].name);
const shown = id => nm(id) + (setOf(CH[id].name) ? ' ' + abbr(setOf(CH[id].name)) : CH[id].rarity === 'SP' ? '' : ` (${CH[id].rarity})`);
const spoken = id => nm(id) + (setOf(CH[id].name) ? ' from ' + setOf(CH[id].name) : CH[id].rarity === 'SP' ? '' : ' ' + CH[id].rarity);
const memName = mid => { const x = MEM[mid].name.match(/^(.*?): (.*)$/); if (!x) return MEM[mid].name; const c = D.characters.find(c => c.name === x[2]); return `${c ? shown(c.id) : title(x[2])} ${MEM[mid].rarity} · ${x[1]}`; };
const memSpoken = mid => { const x = MEM[mid].name.match(/^(.*?): (.*)$/); if (!x) return MEM[mid].name; const c = D.characters.find(c => c.name === x[2]); return `${c ? nickOf(c.name) + (setOf(c.name) ? ' ' + setOf(c.name) : '') : title(x[2])}'s ${MEM[mid].rarity} memory, ${x[1].replace(/&/g, 'and').replace(/ATK/g, 'Attack').replace(/DEF/g, 'Defense').toLowerCase()}`; };
const pt = v => (Math.round(Math.abs(v) * 10) / 10).toString();
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const short = (s, n) => s.length <= n ? s : s.slice(0, s.lastIndexOf(' ', n - 1)) + ' …';
const speak = x => x.replace(/(\d)\+/g, '$1 or more').replace(/\+/g, 'plus ').replace(/−/g, 'minus ').replace(/%/g, ' percent').replace(/ {2,}/g, ' ');
function clause(id, k) {
  const s = CH[id].skills[k]; if (!s) return '';
  let t = s.desc.replace(/\{(\d+)\}/g, (_, i) => String((s.params[i] || '').split('/').pop())).replace(/^\[Lv\.[^\]]*\]:?\s*/, '');
  t = t.split(CH[id].name).join(nm(id)).split(CH[id].name.replace(/ \(.+\)$/, '')).join(nm(id)).replace(/\[([^\]]+)\]/g, (_, x) => title(x));
  return t.split(/;|\. /)[0].trim();
}
const partName = (id, k) => k[0] === 'R' ? 'Resonance ' + k[1] : title(CH[id].skills[k].name || k);
const partShort = (id, k) => { if (OWN[id] && OWN[id][k]) return OWN[id][k]; const t = SPT[id]; if (t) { if (k[0] === 'S') return t.sk[+k[1] - 1]; return t.res[k === 'R2' ? 0 : 1]; } return short(clause(id, k), 120); };

// ---------------------------------------------------------------- Test-Stand
const BADGE = {ok: ['TESTED IN GAME ✓', 'g'], diff: ['GAME DIFFERS FROM SIM', 'r'], seen: ['PARTLY SEEN IN GAME', ''], open: ['NOT TESTED YET', 'k'], none: ['NO TEST FOR THIS YET', 'k']};
const SAY = {ok: 'That is confirmed by a real match recording.', diff: 'This is confirmed in real matches, but the game behaves differently from the simulator.', seen: 'Only part of it has been seen in real matches.', open: 'Nobody has tested this in the game yet.', none: 'There is no test for this yet.'};
const rows = TESTED.rows || [];
const row = (id, part, kinds) => rows.find(r => r.card === id && r.part === part && kinds.includes(r.kind)) || null;
const stOf = r => (r && BADGE[r.st] ? r.st : 'open');
const badge = r => BADGE[stOf(r)];

// ---------------------------------------------------------------- Team
const starters = Object.keys(T.slots).sort().map(p => T.slots[p].id), li = T.libero && T.libero.id, bench = (T.bench || []).map(p => p.id);
const ids = [...starters, li, ...bench].filter(Boolean);
const BASE = M.roles.win;
const scenes = [];
const tag = (text, icon) => Object.assign({kind: 'tag', x: icon ? 190 : 120, y: 90, text}, icon ? {icon} : {});
const card = (id, at) => ({kind: 'card', x: 1470, y: 190, id, name: nm(id).toUpperCase(), sub: `${CH[id].rarity}${setOf(CH[id].name) ? ' · ' + abbr(setOf(CH[id].name)) : ''}`, atF: at || 0.02, rot: 3});
const chip = (y, head, text, o) => Object.assign({kind: 'chip', x: 120, y, head, text: short(text, 130), w: 1300}, o || {});
// Verlust in Punkten Siegquote: unter 2 ist Rauschen
const lossOf = k => (M[k] ? -M[k].d : null);
const lossSay = v => v < 2 ? 'the win rate stays about the same' : `the win rate drops by ${pt(v)} points`;
const lossShow = v => v < 2 ? 'about the same' : `−${pt(v)} points`;
const spec = T.specialty && T.specialty !== 'auto' ? T.specialty : null;

scenes.push({chapter: true, say: `The best Peak defense team on ${regName}, in full detail. The lineup and its specialty, who sets, who spikes, who receives, what every player gives the team, what has been tested in the real game, how much every resonance step is worth, the top three memories, the potentials, budget swaps and what to upgrade first. Simulator version ${VER.replace(/\./g, ' point ')}.`, els: [
  {kind: 'big', x: 120, y: 220, lines: ['Best Peak defense', regName], size: 116, at: 0.1},
  {kind: 'tag', x: 126, y: 520, text: `Peak Challenge · simulator ${VER}`, at: 0.8},
  {kind: 'chip', x: 126, y: 650, head: 'Defense team', text: M.info.rank.names.join(' · '), w: 1600, color: 'k', cue: 'The lineup'}]});
scenes.push({say: `How to read the numbers. A defense team cannot substitute by plan, so we measure it against the eight strongest attack teams on ${regName}. The team as shown on the hub wins ${pt(BASE)} percent of those matches. Every loss you hear is in points of win rate, with the same matches and the same random numbers. Below two points is noise. Tested in game means a real match recording proves it. Not tested yet means it comes only from the skill text or the game tables.`, els: [
  tag('How to read it'),
  chip(230, 'Opponents', `the 8 strongest ${regName} attack teams`, {cue: 'eight strongest'}),
  chip(360, 'Team as shown', `${pt(BASE)} % wins`, {color: 'g', cue: 'wins'}),
  chip(490, 'Noise', 'below 2 points = no real difference', {color: 'k', cue: 'Below two points'}),
  chip(620, BADGE.ok[0], 'a real match recording proves it', {color: 'g', cue: 'Tested in game'}),
  chip(750, BADGE.open[0], 'only skill text or game tables', {color: 'k', cue: 'Not tested yet'})]});

// Aufstellung
const sm = TESTED.sum;
scenes.push({chapter: true, say: `The lineup. Positions one to six: ${list(starters.map(nm))}. ${li ? `${nm(li)} is the libero and comes in for the ${({MB: 'middle blocker', OP: 'opposite', WS: 'wing spiker'})[T.liberoFor] || 'back row player'}. ` : ''}${bench.length ? `On the bench: ${list(bench.map(nm))}. ` : ''}Test status: of ${sm.all} things this team relies on, ${sm.ok + sm.diff} are confirmed by recordings, ${sm.seen} are only partly seen and the rest is not tested yet.`, els: [
  tag(`${regName} · defense lineup`),
  {kind: 'subs', x: 120, y: 200, tokens: Object.keys(T.slots).map(p => ({pos: +p, id: T.slots[p].id, name: nm(T.slots[p].id).toUpperCase()})), libero: li ? {id: li, name: nm(li).toUpperCase()} : null, subs: [], bench: bench.map(id => ({id, name: nm(id).toUpperCase()})), atF: 0.02}]});
// Specialty: nur was mit den Tags der Aufstellung wirklich geht
{
  const names = {receive: 'Receive', power: 'Power', quick: 'Quick', block: 'Block'};
  const vals = ['auto', 'receive', 'power', 'quick', 'block'].map(k => M['spec:' + k]).filter(Boolean), same = vals.every(v => v.win === vals[0].win);
  const act = M.info.specs || [];
  const say = !act.length ? 'The lineup specialty. This lineup does not reach any specialty, because it does not have enough tags of one kind. So the setting changes nothing here.'
    : act.length === 1 && same ? `The lineup specialty. This lineup only has enough tags for ${names[act[0]]}, so that is what it gets, whatever you set. Set it to ${names[act[0]]}.`
    : `The lineup specialty. ${list(['auto', ...act].map(k => `${names[k] || 'Auto'} wins ${pt(M['spec:' + k].win)} percent`))}. A defense cannot react to the attacker, so this setting is fixed.`;
  scenes.push({say, els: [tag('Lineup specialty'),
    ...(!act.length ? [chip(300, 'Specialty', 'none: not enough tags of one kind', {color: 'k', atF: 0.2})]
      : act.map((k, i) => chip(300 + i * 130, names[k], `${pt(M['spec:' + k].win)} % wins`, {color: 'g', atF: 0.2 + i * 0.2}))),
    ...(M.autoswitch ? [chip(700, `Auto Switch ${M.autoswitch.now ? 'on' : 'off'}`, `${pt(M.autoswitch.win)} % wins`, {color: 'b', atF: 0.85})] : [])]});
  // Konter: je Gegner
  const po = M.roles.po, opp = M.info.opps.map((o, i) => ({n: o.names.slice(0, 3).join(', '), w: po[i]})).sort((a, b) => a.w - b.w);
  scenes.push({say: `Where it struggles. Its worst matchup is the attack with ${opp[0].n}, where it wins ${pt(opp[0].w)} percent. Its best is against ${opp[opp.length - 1].n}, with ${pt(opp[opp.length - 1].w)} percent.`, els: [
    tag('Matchups'), ...opp.slice(0, 8).map((o, i) => chip(190 + i * 100, o.n, `${pt(o.w)} % wins`, {color: o.w < 45 ? 'r' : o.w >= 60 ? 'g' : '', atF: 0.05 + i * 0.1, w: 1660}))]});
  if (M.autoswitch && Math.abs(M.autoswitch.d) >= 2) scenes.push({say: `Auto switch. Turning it ${M.autoswitch.now ? 'on' : 'off'} would ${M.autoswitch.d > 0 ? 'raise' : 'lower'} the win rate by ${pt(M.autoswitch.d)} points.`, els: [tag('Auto switch'), chip(300, `Auto Switch ${M.autoswitch.now ? 'on' : 'off'}`, `${M.autoswitch.d > 0 ? '+' : '−'}${pt(M.autoswitch.d)} points`, {color: M.autoswitch.d > 0 ? 'g' : 'r'})]});
}

// Zuspiel: wer stellt wirklich zu, wer ist nur für den Boost da
{
  const a = M.roles.acts, tot = k => Object.values(a).reduce((s, x) => s + (x[k] || 0), 0);
  const shares = k => Object.entries(a).filter(([, x]) => x[k]).map(([id, x]) => [+id, x[k] / tot(k)]).sort((x, y) => y[1] - x[1]).filter(x => x[1] >= 0.05);
  const sets = shares('set'), sp = shares('spike'), rc = shares('receive');
  const pc = v => Math.round(v * 100);
  scenes.push({chapter: true, say: `Who does what. We counted every touch. Sets: ${list(sets.map(([id, s]) => `${nm(id)} ${pc(s)} percent`))}. ${sets[1] && sets[1][1] >= 0.4 ? `So ${nm(sets[0][0])} and ${nm(sets[1][0])} share the setting.` : `So ${nm(sets[0][0])} is the main setter.`} Spikes: ${list(sp.map(([id, s]) => `${nm(id)} ${pc(s)} percent`))}. ${nm(sp[0][0])} is the main spiker. Receives: ${list(rc.map(([id, s]) => `${nm(id)} ${pc(s)} percent`))}, so ${nm(rc[0][0])} is the main receiver.`, els: [
    tag('Who does what'),
    chip(230, 'Sets', sets.map(([id, s]) => `${nm(id)} ${pc(s)} %`).join(' · '), {color: 'g', cue: 'Sets'}),
    chip(370, 'Spikes', sp.map(([id, s]) => `${nm(id)} ${pc(s)} %`).join(' · '), {cue: 'Spikes'}),
    chip(510, 'Receives', rc.map(([id, s]) => `${nm(id)} ${pc(s)} %`).join(' · '), {color: 'b', cue: 'Receives'}), card(sp[0][0])]});
}
const actsOf = id => M.roles.acts[id] || {};
function roleOf(id) {
  const a = actsOf(id), tot = k => Object.values(M.roles.acts).reduce((s, x) => s + (x[k] || 0), 0) || 1, role = [];
  if ((a.spike || 0) / tot('spike') >= 0.35) role.push('main spiker');
  if ((a.receive || 0) / tot('receive') >= 0.45) role.push('main receiver');
  if ((a.set || 0) / tot('set') >= 0.4) role.push('setter');
  if ((a.block || 0) / tot('block') >= 0.3) role.push('blocker');
  if (!role.length) role.push((a.spike || 0) >= 1 ? 'second attacker' : (a.receive || 0) >= 1 ? 'receiver' : 'support from his skills');
  return role;
}

// ein Spieler, ausführlich
function player(id) {
  const where = li === id ? 'libero' : bench.includes(id) ? 'bench' : 'court';
  const a = actsOf(id), what = [];
  for (const [k, one] of [['spike', 'spikes'], ['set', 'sets'], ['receive', 'receives'], ['block', 'blocks'], ['serve', 'serves']]) if (a[k] >= 0.5) what.push(`${pt(a[k])} ${one}`);
  const role = where === 'bench' ? ['bench support'] : roleOf(id);
  scenes.push({chapter: true, say: `${spoken(id)}: ${list(role)}. ${where === 'libero' ? 'He is the libero.' : where === 'bench' ? 'He stays on the bench. What he gives comes from his bench skills.' : 'He starts on the court.'} ${what.length ? `Per match he makes ${list(what)}.` : ''}`, els: [
    tag(shown(id)),
    chip(230, 'Role', role.join(' · '), {color: 'g', atF: 0.05}),
    chip(360, 'Where', where === 'court' ? 'starter' : where, {atF: 0.3}),
    ...(what.length ? [chip(490, 'Per match', what.join(' · '), {color: 'b', atF: 0.55})] : []), card(id)]});

  // von der Bank
  const br = rows.filter(r => r.card === id && r.kind === 'bench');
  if (br.length) scenes.push({say: `${nm(id)} works from the bench with ${list(br.slice(0, 4).map(r => r.part[0] === 'R' ? 'Resonance ' + r.part[1] : title(r.title)))}. ${br.slice(0, 4).every(r => r.st === 'ok') ? (br.length > 1 ? 'All of that is confirmed by real match recordings.' : SAY.ok) : 'Not all of that is confirmed in game yet.'}${M['bench:' + id] ? ` Without him on the bench, ${lossSay(lossOf('bench:' + id))}.` : ''}`, els: [
    tag(`${shown(id)} · from the bench`), ...br.slice(0, 4).map((r, i) => chip(230 + i * 140, r.part[0] === 'R' ? 'Resonance ' + r.part[1] : title(r.title), badge(r)[0], {color: badge(r)[1], atF: 0.1 + i * 0.2})),
    ...(M['bench:' + id] ? [chip(230 + Math.min(br.length, 4) * 140, 'Without him', lossShow(lossOf('bench:' + id)), {color: 'r', cue: 'Without him'})] : []), card(id)]});
  else if (where === 'bench' && M['bench:' + id]) scenes.push({say: `Without ${nm(id)} on the bench, ${lossSay(lossOf('bench:' + id))}.`, els: [tag(`${shown(id)} · bench`), chip(300, 'Without him', lossShow(lossOf('bench:' + id)), {color: 'k', atF: 0.1}), card(id)]});

  // was er gibt: die wichtigsten Skills und Resonanzen
  const parts = ['S1', 'S2', 'S3', 'S4', 'R2', 'R4'].map(k => [k, lossOf(`off:${id}:${k}`)]).filter(x => x[1] != null && x[1] >= 2).sort((x, y) => y[1] - x[1]).slice(0, 3);
  for (const [k, d] of parts) {
    const r = row(id, k, ['skill', 'reso']) || row(id, k, ['bench']), lib = row(id, k, ['lib']);
    const libSay = lib ? (lib.st === 'ok' ? ' It keeps counting while the libero stands in for him, seen in a recording.' : ' Whether it still counts while the libero stands in for him is not tested.') : '';
    scenes.push({say: `${partName(id, k)}: ${speak(partShort(id, k))}. Without it, ${lossSay(d)}. ${SAY[stOf(r)]}${libSay}`, els: [
      tag(`${shown(id)} · ${partName(id, k)}`, k[0] === 'S' && fs.existsSync(path.join(HUB, 'wiki/img/skic', `${id}_${k[1]}.webp`)) ? `${id}_${k[1]}` : null),
      chip(230, k[0] === 'S' ? 'Skill' : 'Resonance', partShort(id, k), {atF: 0.02}),
      chip(390, 'Without it', lossShow(d), {color: 'r', cue: 'Without it'}),
      chip(515, badge(r)[0], 'in the real game', {color: badge(r)[1], atF: 0.55}),
      ...(lib ? [chip(660, 'Libero swap', lib.st === 'ok' ? 'still counts, seen in game' : 'not tested while the libero is in', {color: 'b', cue: 'libero stands'})] : []),
      card(id)]});
  }

  // Resonanz-Skala
  const reso = [1, 2, 3, 4, 5].map(n => M[`reso:${id}:${n}`]).filter(Boolean);
  if (reso.length) {
    const val = {}; for (const r of reso) val[r.R] = r.d; val[6] = 0;
    const lv = Object.keys(val).map(Number).sort((x, y) => x - y);
    const steps = lv.map((n, i) => { const g = i ? val[n] - val[lv[i - 1]] : null; return {r: 'R' + n, lines: [`${val[n] >= -0.05 ? '±0' : (val[n] > 0 ? '+' : '−') + pt(val[n])}`], level: g != null && g >= 5 ? 'must' : g != null && g >= 2 ? 'good' : 'wait'}; });
    const flat = Math.min(...lv.map(n => val[n])) > -2, big = steps.filter(s => s.level === 'must').map(s => s.r), good = steps.filter(s => s.level === 'good').map(s => s.r);
    scenes.push({say: flat ? `${nm(id)}'s resonance hardly matters for this team: even at resonance one the win rate stays within noise.` : `${nm(id)}'s resonance scale, only his card changes. At resonance one the win rate is ${pt(val[lv[0]])} points lower than with him maxed. ${big.length ? `The big step${big.length > 1 ? 's are' : ' is'} ${list(big.map(x => 'resonance ' + x[1]))}. ` : ''}${good.length ? `${list(good.map(x => 'resonance ' + x[1])).replace(/^r/, 'R')} ${good.length > 1 ? 'are' : 'is'} worth it. ` : ''}${[4, 2].filter(n => val[n] != null && !(n === 4 && val[2] > -2)).map(n => `At resonance ${n} you are ${val[n] > -2 ? 'as good as maxed' : pt(val[n]) + ' points behind'}.`).join(' ')}`, els: [
      tag(`${shown(id)} · resonance`),
      {kind: 'scale', x: 120, y: 260, id, name: nm(id).toUpperCase(), steps, atF: 0.05},
      chip(520, 'Read it', 'points of win rate against this card maxed (R6)', {color: 'k', atF: 0.1}), chip(650, 'Colours', 'green = big step · orange = worth it · grey = small step', {atF: 0.3})]});
  }

  // Memorys
  const m5 = M[`mem:${id}:5`], m1 = M[`mem:${id}:1`];
  if (m5 && m1) {
    const spread = Math.max(Math.abs(m5.top[0].d - m5.none.d), Math.abs(m1.top[0].d - m1.none.d));
    const flat = spread < 2;
    const line = x => x.top.slice(0, 3).map((e, i) => `${i + 1}. ${memName(e.id)}  ${i ? '−' + pt(x.top[0].d - e.d) : ''}`);
    const same = x => x.top[0].d - x.top[2].d < 2;
    const mr = rows.find(r => r.kind === 'memory' && r.card === id), top = m5.top[0];
    scenes.push({say: flat ? `Memory: for ${nm(id)} it does not matter here. The best one and no memory at all are within noise.` : `Top three memories for ${nm(id)}. At tier five: ${memSpoken(m5.top[0].id)}. Then ${memSpoken(m5.top[1].id)}, ${pt(m5.top[0].d - m5.top[1].d)} point${pt(m5.top[0].d - m5.top[1].d) == 1 ? '' : 's'} behind, and ${memSpoken(m5.top[2].id)}, ${pt(m5.top[0].d - m5.top[2].d)} behind.${same(m5) ? ' These three are so close that it is noise: take what you have.' : ''} At tier one ${m1.top[0].id === m5.top[0].id ? 'the same memory is still first' : `the best one is different: ${memSpoken(m1.top[0].id)}`}. No memory at all would cost ${pt(m5.top[0].d - m5.none.d)} points.`, els: flat ? [
      tag(`${shown(id)} · memory`), chip(300, 'Memory', 'does not matter here (within noise)', {color: 'k', atF: 0.1}), card(id)] : [
      tag(`${shown(id)} · memory top 3`),
      ...line(m5).map((s, i) => chip(195 + i * 112, 'Tier 5', s, {color: 'b', atF: 0.08 + i * 0.15, w: 1330})),
      ...line(m1).map((s, i) => chip(550 + i * 112, 'Tier 1', s, {atF: 0.65 + i * 0.05, w: 1330})),
      chip(895, 'No memory', `−${pt(m5.top[0].d - m5.none.d)} points`, {color: 'r', cue: 'No memory'}),
      ...(mr && mr.k === 'm' + top.id ? [{kind: 'stamp', x: 900, y: 905, text: badge(mr)[0], red: mr.st === 'diff', atF: 0.9}] : []),
      card(id)]});
  }

  // Potentials
  const p = [...Object.values(T.slots), T.libero, ...(T.bench || [])].filter(Boolean).find(q => q.id === id), pot = p && p.pot, no = lossOf(`pot:none:${id}`), l6 = lossOf(`pot:lvl6:${id}`);
  if (pot && no != null) {
    const mains = [...new Set([pot.I, pot.II, pot.IV, pot.VI, ...(pot.slots || []).map(s => s.main)].filter(Boolean))].map(x => x.replace('AtkTech', 'Attack Technique').replace('DefTech', 'Defense Technique'));
    scenes.push({say: no < 2 ? `Potentials on ${nm(id)} barely change the win rate here, so build him last.` : `Potentials: ${pot.set4} four piece with ${pot.set2} two piece. ${mains.length ? `Main stats: ${list(mains)}. ` : ''}Without potentials, ${lossSay(no)}. ${l6 != null ? (l6 < 2 ? 'Level six is almost as good as level twelve here.' : `At level six instead of twelve you lose ${pt(l6)} points.`) : ''}`, els: [
      tag(`${shown(id)} · potentials`),
      ...(no < 2 ? [chip(300, 'Potentials', 'almost no effect on this team', {color: 'k', atF: 0.1})] : [
        chip(250, '4 piece', pot.set4, {color: 'p', cue: 'four piece'}), chip(370, '2 piece', pot.set2, {color: 'p', cue: 'two piece'}),
        ...(mains.length ? [chip(490, 'Main stats', mains.join(' · '), {cue: 'Main stats'})] : []), chip(610, 'No potentials', lossShow(no), {color: 'r', cue: 'Without potentials'}),
        ...(l6 != null ? [chip(730, 'Level 6', l6 < 2 ? 'almost the same' : `−${pt(l6)} points`, {atF: 0.9})] : [])]),
      card(id)]});
  }

  // Ersatz
  const bud = M['bud:' + id];
  if (bud && bud.top[0]) {
    const alt = bud.top[0], v = M.roles && -alt.d;
    scenes.push({say: v < 2 ? `You do not have ${nm(id)}? ${spoken(alt.id)} does the same job with no real loss.` : `You do not have ${nm(id)}? The best replacement we found is ${spoken(alt.id)}, and ${lossSay(v)}.`, els: [
      tag(`${shown(id)} · budget option`), chip(300, 'Best replacement', shown(alt.id), {color: 'b', atF: 0.3}), chip(430, 'Win rate', v < 2 ? 'about the same' : `−${pt(v)} points`, {color: v < 2 ? 'g' : 'r', atF: 0.7}), card(alt.id)]});
  }
}
for (const id of starters) player(id);
if (li) player(li);
for (const id of bench) player(id);

// Libero-Rolle, Bonds, Sterne
{
  const names = {MB: 'the middle blocker', WS: 'the wing spiker', OP: 'the opposite', off: 'nobody'}, cur = T.liberoFor;
  const alts = ['MB', 'WS', 'OP', 'off'].filter(r => r !== cur && M['lifor:' + r]);
  if (li && alts.length) scenes.push({chapter: true, say: `Who should the libero come in for? On the hub team it is ${names[cur] || cur}. ${alts.every(r => M['lifor:' + r].d === M['lifor:' + alts[0]].d) && -M['lifor:' + alts[0]].d >= 2 ? `Keep it that way: any other setting costs ${pt(M['lifor:' + alts[0]].d)} points of win rate.` : list(alts.map(r => `for ${names[r]} instead, ${lossSay(-M['lifor:' + r].d)}`)).replace(/^f/, 'F') + '.'}`, els: [
    tag('Libero swap'), chip(230, 'Now', `${nm(li)} for ${names[cur] || cur}`, {color: 'g'}), ...alts.map((r, i) => chip(370 + i * 130, `for ${names[r]}`, lossShow(-M['lifor:' + r].d), {color: -M['lifor:' + r].d >= 2 ? 'r' : '', atF: 0.3 + i * 0.2}))]});
  for (const bd of (M.bonds && M.bonds.list) || []) {
    const d = lossOf('bond:' + bd.id); if (d == null) continue;
    const def = D.bonds.find(x => x.id === bd.id) || {}, members = (def.chars || []).filter(id => ids.includes(id)), r = rows.find(x => x.k === 'b' + bd.id);
    scenes.push({say: `Bond: ${bd.name}, ${list(members.map(nm))}. Without it, ${lossSay(d)}. ${SAY[stOf(r)]}${r && r.diff ? ' ' + short(r.diff.en, 200) + '.' : ''}`, els: [
      tag(`Bond · ${bd.name}`), chip(230, 'Players', members.map(nm).join(' + '), {atF: 0.05}), chip(360, 'Without the bond', lossShow(d), {color: 'r', cue: 'Without it'}), chip(490, badge(r)[0], 'in the real game', {color: badge(r)[1], atF: 0.5})]});
  }
  const s1 = lossOf('bondstar:1'), s3 = lossOf('bondstar:3');
  if (s1 != null && s3 != null) scenes.push({say: s1 < 2 ? 'Bond stars barely matter for this team.' : `Bond stars: with one star instead of five, ${lossSay(s1)}, with three stars, ${lossSay(s3)}.`, els: [
    tag('Bond stars'), chip(300, '1 star', lossShow(s1), {atF: 0.2}), chip(430, '3 stars', lossShow(s3), {atF: 0.6})]});
}
// Upgrade-Reihenfolge: größte Resonanz-Sprünge
{
  const best = {};
  for (const id of ids) {
    const v = {6: 0}; for (let n = 1; n <= 5; n++) { const r = M[`reso:${id}:${n}`]; if (r) v[r.R] = r.d; }
    const lv = Object.keys(v).map(Number).sort((a, b) => a - b);
    for (let i = 1; i < lv.length; i++) { const g = v[lv[i]] - Math.max(...lv.slice(0, i).map(n => v[n])); const k = id + ':' + lv[i]; if (g >= 2 && g > (best[k] || {g: 0}).g) best[k] = {id, R: lv[i], g}; }
  }
  const per = [];
  for (const x of Object.values(best).sort((a, b) => b.g - a.g)) if (per.filter(y => y.id === x.id).length < 2 && per.length < 6) per.push(x);
  if (per.length) scenes.push({chapter: true, say: `What to upgrade first. The biggest resonance steps: ${list(per.map(x => `${nm(x.id)} resonance ${x.R}`))}. After the resonances come the memories, then potentials.`, els: [
    tag('Upgrade order'), ...per.map((x, i) => chip(210 + i * 125, `${i + 1}.`, `${shown(x.id)} to R${x.R}  ·  +${pt(x.g)} points`, {color: i < 2 ? 'g' : '', atF: 0.15 + i * 0.1}))]});
}
scenes.push({chapter: true, say: 'The team and its test status are on Fly High Hub, and you can help: play the open tests with the client. See you on the court!', els: [
  {kind: 'big', x: 120, y: 260, lines: ['Fly High Hub', 'Peak teams'], size: 116, at: 0.1}, {kind: 'chip', x: 126, y: 620, head: 'Help the Sim', text: 'play the open tests with the HFH Client', w: 1600, color: 'g', atF: 0.5}]});

process.stdout.write(JSON.stringify({id: `peak-team-${reg === 'gl' ? 'global' : 'jp'}-${VER}`, title: `Best Peak defense ${regName} in full detail`, style: 'v3', poster: 8, scenes}, null, 1));
