// Ausführliches CC-Bestteam-Video je Region (Emder 24.12.2026): Rollen (Zuspieler, Angreifer, Annehmer) mit Warum, was jeder
// Spieler dem Team gibt, was nach der Auswechslung weiter zählt, Test-Stand aus dem Spiel, Resonanz-Skala, Top 3 Memorys
// (Tier 1 + Tier 5), Potentials.
//   node tools/video/gen/cc-team.cjs jp|g <messordner> > tools/video/videos/cc-team-<reg>-<version>.json
// Zahlen: tools/video/cc-team/analyse.cjs (je Team eine BEST_B_*.jsonl). Teams und Wechsel: cc/index.html. Test-Stand:
// teams/tested.json (tools/teams/tested.cjs); nur st "ok" heißt "im Spiel bestätigt".
'use strict';
const fs = require('fs'), path = require('path');
const HUB = path.resolve(__dirname, '../../..'), reg = process.argv[2] || 'jp', DIR = process.argv[3];
const R = reg === 'g' ? 'G' : 'JP', regName = reg === 'g' ? 'Global' : 'Japan';
const html = require('../../cc-seite.cjs')();
const VER = (html.match(/HFH\.VERSION = '([\d.]+)'/) || [])[1];
const team = k => JSON.parse(html.match(new RegExp('^const ' + k + ' = (\\{.*\\});\\s*$', 'm'))[1]);
const D = JSON.parse(html.match(/<script type="application\/json" id="hfh-data">([\s\S]*?)<\/script>/)[1].replace(/<\\\//g, '</'));
const CH = Object.fromEntries(D.characters.map(c => [c.id, c])), MEM = Object.fromEntries(D.memories.map(m => [m.id, m]));
const SPT = require('./sp-text.json'), OWN = require('./cc-team-text.json');   // handgeschrieben aus den Skilltexten (max. Stufe)
const W = JSON.parse(html.slice(html.indexOf('const BEST_WHY = ') + 17, html.indexOf('\n', html.indexOf('const BEST_WHY = '))).replace(/;\s*$/, ''));
const TESTED = (() => { try { return JSON.parse(fs.readFileSync(path.join(HUB, 'teams/tested.json'), 'utf8')).teams; } catch (e) { return []; } })();
const {abbr} = require('./names.cjs');

// ---------------------------------------------------------------- Namen
const NICK = {KOZUME: 'Kenma', HAIBA: 'Lev', OJIRO: 'Aran', HOSHIUMI: 'Korai'};
const title = s => s.toLowerCase().replace(/\b[a-z]/g, x => x.toUpperCase()).replace(/'S\b/g, "'s");
const setOf = n => (n.match(/\((.+)\)/) || [])[1];
const nickOf = n => { const w = n.replace(/ \(.+\)$/, '').split(' '), l = w[w.length - 1].toUpperCase(); return NICK[l] || title(l === 'MIYA' ? w[0] : l); };
const nm = id => nickOf(CH[id].name);
const shown = id => nm(id) + (setOf(CH[id].name) ? ' ' + abbr(setOf(CH[id].name)) : CH[id].rarity === 'SP' ? '' : ` (${CH[id].rarity})`);
const spoken = id => nm(id) + (setOf(CH[id].name) ? ' from ' + setOf(CH[id].name) : CH[id].rarity === 'SP' ? '' : ' ' + CH[id].rarity);
const memName = mid => { const x = MEM[mid].name.match(/^(.*?): (.*)$/); if (!x) return MEM[mid].name; const c = D.characters.find(c => c.name === x[2]); return `${c ? shown(c.id) : title(x[2])} ${MEM[mid].rarity} · ${x[1]}`; };
const memSpoken = mid => { const x = MEM[mid].name.match(/^(.*?): (.*)$/); if (!x) return MEM[mid].name; const c = D.characters.find(c => c.name === x[2]); return `${c ? nickOf(c.name) + (setOf(c.name) ? ' ' + setOf(c.name) : '') : title(x[2])}'s ${MEM[mid].rarity} memory, ${x[1].replace(/&/g, 'and').replace(/ATK/g, 'Attack').replace(/DEF/g, 'Defense').toLowerCase()}`; };
const pc = v => (Math.round(Math.abs(v) * 10) / 10).toString();
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const short = (s, n) => s.length <= n ? s : s.slice(0, s.lastIndexOf(' ', n - 1)) + ' …';
// erster Satzteil eines Skilltextes, Namen gekürzt (nur für Karten ohne handgeschriebene Kurzfassung)
function clause(id, k) {
  const s = CH[id].skills[k]; if (!s) return '';
  let t = s.desc.replace(/\{(\d+)\}/g, (_, i) => String((s.params[i] || '').split('/').pop())).replace(/^\[Lv\.[^\]]*\]:?\s*/, '');
  t = t.split(CH[id].name).join(nm(id)).split(CH[id].name.replace(/ \(.+\)$/, '')).join(nm(id)).replace(/\[([^\]]+)\]/g, (_, x) => title(x)).replace(/net crossings?/g, 'net crossings');
  return t.split(/;|\. /)[0].trim();
}
const partName = (id, k) => k[0] === 'R' ? 'Resonance ' + k[1] : title(CH[id].skills[k].name || k);
const partShort = (id, k) => { if (OWN[id] && OWN[id][k]) return OWN[id][k]; const t = SPT[id]; if (t) { if (k[0] === 'S') return t.sk[+k[1] - 1]; return t.res[k === 'R2' ? 0 : 1]; } return short(clause(id, k), 120); };

// ---------------------------------------------------------------- Daten je Team
const BOSS = [['R', 'Receive'], ['P', 'Power'], ['Q', 'Quick'], ['B', 'Block']];
const TEAMS = BOSS.map(([k, opp]) => {
  const key = `BEST_B_${R}_${k}`, file = path.join(DIR, key + '.jsonl');
  const M = Object.fromEntries(fs.readFileSync(file, 'utf8').split('\n').filter(x => x.trim()).map(l => JSON.parse(l)).map(x => [x.k, x]));
  const T = team(key), ids = [...Object.values(T.slots), T.libero, ...T.bench].filter(Boolean).map(p => p.id);
  const tested = TESTED.find(t => t.id === `b_${reg}_${k.toLowerCase()}`);
  return {k, opp, key, T, M, ids, tested};
});
const uses = id => TEAMS.filter(t => t.ids.includes(id));
const CORE = [...new Set(TEAMS.flatMap(t => t.ids))].filter(id => uses(id).length >= 3 && uses(id).some(t => loss(t, id) >= 8));
// wie viel fehlt, wenn die wichtigste Wirkung der Karte fehlt (für die Auswahl der Kernspieler)
function loss(t, id) { return Math.max(0, ...['S1', 'S2', 'S3', 'S4', 'R2', 'R4'].map(k => -((t.M[`off:${id}:${k}`] || {}).d || 0))); }

// ---------------------------------------------------------------- Test-Stand (teams/tested.json)
// ok = geprüfter Mitschnitt, diff = belegt aber anders als der Simulator, seen = teilweise belegt, open = nichts belegt, none = kein Test
const BADGE = {ok: ['TESTED IN GAME ✓', 'g'], diff: ['GAME DIFFERS FROM SIM', 'r'], seen: ['PARTLY SEEN IN GAME', ''], open: ['NOT TESTED YET', 'k'], none: ['NO TEST FOR THIS YET', 'k']};
const SAY = {ok: 'That is confirmed by a real match recording.', diff: 'This is confirmed in real matches, but the game behaves differently from the simulator.', seen: 'Only part of it has been seen in real matches.', open: 'Nobody has tested this in the game yet.', none: 'There is no test for this yet.'};
const rowsOf = t => (t.tested && t.tested.rows) || [];
const row = (t, id, part, kinds) => rowsOf(t).find(r => r.card === id && r.part === part && kinds.includes(r.kind)) || null;
const stOf = r => (r && BADGE[r.st] ? r.st : 'open');
const badge = r => BADGE[stOf(r)];
// auf dem anderen Server bestätigt: dazusagen, zählt aber nicht für diesen
const otherSay = r => (r && r.other && r.other.st === 'ok' && r.st !== 'ok' ? ` On ${r.other.srv === 'gl' ? 'Global' : 'Japan'} it is confirmed.` : '');

// bleibt die Wirkung nach der Auswechslung? aus dem Skilltext
function after(id, k) {
  const s = CH[id].skills[k] ? CH[id].skills[k].desc : '';
  if (/until [^.;]*leaves the court/i.test(s)) return 'ends when he leaves';
  if (/when [^,;]*leaves the court/i.test(s)) return 'has a part that triggers when he leaves';
  if (/(while|when) [^,;]*is on the (court|field)/i.test(s)) return 'stops when he leaves; buffs already given run out normally';
  if (/for \{\d\} (net crossing|round|turn|set)|lasting/i.test(s)) return 'what he already gave keeps running';
  return 'no court condition in the text';
}
const subOf = (T, id) => ({out: (T.subs || []).find(s => s && s.out === id), in: (T.subs || []).find(s => s && s.in === id)});
function fieldTime(t, id) {
  const T = t.T, s = subOf(T, id), pos = Object.keys(T.slots).find(p => T.slots[p].id === id);
  if (T.libero && T.libero.id === id) return 'libero';
  if (pos) return s.out ? `starts, out after rally ${s.out.afterRally}` : 'whole match';
  if (s.in) return `in after rally ${s.in.afterRally}${s.out ? `, out after rally ${s.out.afterRally}` : ''}`;
  return 'bench only';
}

// ---------------------------------------------------------------- Szenen
const scenes = [];
const tag = (text, icon) => Object.assign({kind: 'tag', x: icon ? 190 : 120, y: 90, text}, icon ? {icon} : {});
const card = (id, at) => ({kind: 'card', x: 1470, y: 190, id, name: nm(id).toUpperCase(), sub: `${CH[id].rarity}${setOf(CH[id].name) ? ' · ' + abbr(setOf(CH[id].name)) : ''}`, atF: at || 0.02, rot: 3});
const chip = (y, head, text, o) => Object.assign({kind: 'chip', x: 120, y, head, text: short(text, 74), w: 1300}, o || {});
const sum = a => a.reduce((x, y) => x + y, 0);

// Titel + Lesehilfe
const nMatches = TEAMS[0].M.roles ? 'six hundred' : '';
scenes.push({chapter: true, say: `The best Club Contest teams on ${regName}, one for each boss, in full detail. Who sets, who spikes, who receives, what each player gives the team, what still counts after he is subbed out, what has been tested in the real game, how much every resonance step is worth, the top three memories and the potentials. Simulator version ${VER.replace(/\./g, ' point ')}.`, els: [
  {kind: 'big', x: 120, y: 220, lines: ['Best teams ' + regName, 'in full detail'], size: 116, at: 0.1},
  {kind: 'tag', x: 126, y: 520, text: `Club Contest · simulator ${VER}`, at: 0.8},
  {kind: 'chip', x: 126, y: 650, head: '4 bosses', text: 'Receive · Power · Quick · Block', color: 'k', cue: 'one for each boss'}]});
scenes.push({say: 'How to read the numbers. Every percentage is team score compared with the team shown on the hub, same matches, same random numbers. Below one percent is noise. And for every important effect you will see one of four stamps. Tested in game means a real match recording proves it. Game differs means the game does something else than the simulator. Seen means it showed up but is not fully checked. Not tested yet means it comes only from the skill text or the game tables.', els: [
  tag('How to read it'),
  chip(230, 'Numbers', 'team score vs the hub team · same matches', {cue: 'Every percentage'}),
  chip(350, 'Noise', 'below 1 % = no real difference', {color: 'k', cue: 'Below one percent'}),
  chip(490, BADGE.ok[0], 'a real match recording proves it', {color: 'g', cue: 'Tested in game'}),
  chip(610, BADGE.diff[0], 'the game does something else', {color: 'r', cue: 'Game differs'}),
  chip(730, BADGE.seen[0], 'showed up, check not finished', {cue: 'Seen means'}),
  chip(850, BADGE.open[0], 'only skill text or game tables', {color: 'k', cue: 'Not tested yet'})]});

// Rollen: wer stellt zu?
{
  const rows = TEAMS.map(t => {
    const a = t.M.roles.acts, tot = sum(Object.values(a).map(x => x.set || 0));
    const sets = Object.entries(a).filter(([, x]) => x.set).map(([id, x]) => [+id, x.set / tot]).sort((x, y) => y[1] - x[1]).filter(x => x[1] >= 0.05);
    return {t, sets, noI: t.M.noInspired ? t.M.noInspired.d : null};
  });
  const setters = [...new Set(rows.flatMap(r => r.sets.map(s => s[0])))];
  scenes.push({chapter: true, say: `First the setter question, because you hear a lot about it: is Sugawara the main setter and Oikawa only there for the diagonal boost? We counted every set in the simulator. ${rows.map(r => `Against a ${r.t.opp} boss: ${list(r.sets.map(([id, s]) => `${nm(id)} ${Math.round(s * 100)} percent`))}.`).join(' ')}`, els: [
    tag('Who really sets?'),
    ...rows.map((r, i) => chip(230 + i * 140, `vs ${r.t.opp}`, r.sets.map(([id, s]) => `${nm(id)} ${Math.round(s * 100)} %`).join(' · '), {color: i % 2 ? 'b' : '', cue: `Against a ${r.t.opp} boss`})),
    ...setters.slice(0, 1).map(id => card(id, 0.3))]});
  const insp = rows.filter(r => r.noI != null);
  const who = Object.entries(TEAMS[0].M.roles.insp).sort((a, b) => b[1] - a[1])[0];
  const oikSetsNone = rows.filter(r => !r.sets.some(s => s[0] === 5501)), t0 = TEAMS[0];
  const topOik = rows.filter(r => r.sets[0] && r.sets[0][0] === 5501);
  const r0 = row(t0, 5501, 'S1', ['skill']), b0 = badge(r0);
  scenes.push({say: `${setters.includes(5401) || setters.some(id => /sugawara/i.test(nm(id))) ? 'So the answer is: it depends on the boss.' : `Sugawara does not set in any of these four teams, so on ${regName} the question is who else sets. ${topOik.length ? `Oikawa is the top setter only against ${list(topOik.map(r => r.t.opp))}.` : 'Oikawa is never the top setter.'}`} ${oikSetsNone.length ? `Against ${list(oikSetsNone.map(r => r.t.opp))} Oikawa does not set at all. ` : ''}${setters.some(id => /sugawara/i.test(nm(id))) ? 'In the other teams Oikawa and Sugawara share the setting. ' : ''}But the boost is real in every team. Oikawa makes the player diagonal to him Inspired, here that is ${nm(+who[0])}. Switch only that state off and the team loses ${list(insp.map(r => `${pc(r.noI)} percent against ${r.t.opp}`))}. ${SAY[stOf(r0)]}`, els: [
    tag('Oikawa: the diagonal boost', '5501_1'),
    ...insp.map((r, i) => chip(230 + i * 125, `vs ${r.t.opp} without Inspired`, `−${pc(r.noI)} % score`, {color: 'r', cue: `against ${r.t.opp}`, w: 900})),
    chip(750, 'Inspired', `${nm(+who[0])} · diagonal to Oikawa · round start`, {color: 'g', cue: 'here that is'}),
    chip(870, b0[0], 'Oikawa · 100% Performance', {color: b0[1], atF: 0.95}),
    card(5501)]});
}

// ein Spieler, ausführlich (t = Team, dessen Zahlen gezeigt werden)
function player(id, t, label, deep) {
  const M = t.M, roles = M.roles, a = roles.acts[id] || {}, T = t.T;
  const total = sum(Object.values(roles.power)), share = (roles.power[id] || 0) / total;
  const allSets = sum(Object.values(roles.acts).map(x => x.set || 0)), allRec = sum(Object.values(roles.acts).map(x => (x.receive || 0) + (x.save || 0)));
  const spikes = Object.entries(roles.acts).sort((x, y) => (y[1].spike || 0) - (x[1].spike || 0))[0][0];
  const recv = Object.entries(roles.acts).sort((x, y) => (y[1].receive || 0) - (x[1].receive || 0))[0][0];
  const why = (W[`b_${reg}_${t.k.toLowerCase()}`] || {rows: []}).rows.find(r => r.n.toUpperCase() === CH[id].name.toUpperCase());
  const role = [], time0 = fieldTime(t, id);
  if (+spikes === id) role.push('main spiker');
  if (+recv === id) role.push('main receiver');
  if ((a.set || 0) / allSets >= 0.3) role.push('setter');
  if (!role.length && time0 === 'bench only') role.push('bench support');
  if (!role.length) role.push((a.set || 0) >= 1 ? 'second setter' : (a.block || 0) >= 3 ? 'blocker' : (a.receive || 0) >= 1 ? 'receiver' : (a.serve || 0) >= 3 ? 'server' : 'support from his skills');
  const what = [['spike', 'spikes'], ['set', 'sets'], ['receive', 'receives'], ['block', 'blocks'], ['serve', 'serves']].filter(([k]) => (a[k] || 0) >= 0.5).map(([k, w]) => `${Math.round(a[k] * 10) / 10} ${w}`);
  const sub = subOf(T, id), time = fieldTime(t, id);
  scenes.push({chapter: deep, say: `${spoken(id)}: ${list(role)}. ${time === 'whole match' ? 'He plays the whole match.' : time === 'libero' ? 'He is the libero.' : time === 'bench only' ? 'He stays on the bench the whole match.' : `He ${time.replace('starts, out', 'starts and leaves').replace(/^in /, 'comes in ')}.`} ${what.length ? `Per match he makes ${list(what)}. ` : ''}${share >= 0.03 ? `${Math.round(share * 100)} percent of the team's points power comes from him.` : ''}`, els: [
    tag(`${label} · ${shown(id)}`),
    chip(230, 'Role', role.join(' · '), {color: 'g', atF: 0.05}),
    chip(360, 'On court', time, {atF: 0.3}),
    ...(what.length ? [chip(490, 'Per match', what.join(' · '), {color: 'b', atF: 0.5})] : []),
    ...(share >= 0.03 ? [{kind: 'stamp', x: 140, y: 650, text: `${Math.round(share * 100)} % of the points`, atF: 0.85}] : []),
    card(id)]});

  // Ersatz, wenn man die Karte nicht hat (BEST_WHY der Seite)
  const alt = why && why.a && D.characters.find(c => c.name.toUpperCase() === why.a.toUpperCase());
  if (alt && why.c != null) scenes.push({say: why.c > -1 ? `You do not have ${nm(id)}? ${spoken(alt.id)} does the same job with almost no loss.` : `You do not have ${nm(id)}? The best replacement on his spot is ${spoken(alt.id)}, and the team loses ${pc(why.c)} percent.`, els: [
    tag(`${shown(id)} · budget option`), chip(300, 'Best replacement', shown(alt.id), {color: 'b', atF: 0.3}), chip(430, 'Team score', why.c > -1 ? 'almost the same' : `−${pc(why.c)} %`, {color: why.c > -1 ? 'g' : 'r', atF: 0.7}), card(alt.id)]});

  // was er von der Bank gibt
  const bench = rowsOf(t).filter(r => r.card === id && r.kind === 'bench');
  if (bench.length) scenes.push({say: `${nm(id)} also works from the bench. ${bench.slice(0, 3).map(r => `${r.part[0] === 'R' ? 'Resonance ' + r.part[1] : title(r.title)}${r.loss ? `, worth ${pc(r.loss)} percent` : ''}. ${SAY[stOf(r)].replace(/\.$/, '')}`).join('. ')}.`, els: [
    tag(`${shown(id)} · from the bench`), ...bench.slice(0, 4).map((r, i) => chip(230 + i * 140, r.part[0] === 'R' ? 'Resonance ' + r.part[1] : title(r.title), `${badge(r)[0]}${r.loss ? `  ·  worth ${pc(r.loss)} %` : ''}`, {color: badge(r)[1], atF: 0.1 + i * 0.25})), card(id)]});

  // was er gibt
  const parts = ['S1', 'S2', 'S3', 'S4', 'R2', 'R4'].map(k => [k, (M[`off:${id}:${k}`] || {}).d]).filter(x => x[1] != null && x[1] <= -1.5).sort((x, y) => x[1] - y[1]).slice(0, deep ? 3 : 2);
  if (parts.length) {
    for (const [k, d] of parts) {
      const r = row(t, id, k, ['skill', 'reso']), r2 = r || row(t, id, k, ['bench']), bo = badge(r2);
      const out = sub.out ? row(t, id, k, ['out']) : null, lib = row(t, id, k, ['lib']);
      const note = out && out.note ? out.note.en : null;
      const stays = sub.out ? (note || after(id, k)) : null;
      const afterSay = !sub.out ? '' : ` He leaves after rally ${sub.out.afterRally}. ${note ? short(note.replace(/\[([^\]]+)\]/g, '$1'), 200) : 'By the text: ' + after(id, k) + '.'} ${out && out.st === 'ok' ? 'What the game does after the substitution is seen in a recording.' : 'What happens after the substitution is not confirmed in game.'}`;
      scenes.push({say: `${partName(id, k)}: ${partShort(id, k).replace(/\+/g, 'plus ').replace(/−/g, 'minus ').replace(/%/g, ' percent').replace(/ {2,}/g, ' ')}. Without it the team scores ${pc(d)} percent less. ${SAY[stOf(r2)]}${otherSay(r2)}${r2 && r2.diff ? ' ' + short(r2.diff.en, 200) + '.' : ''}${afterSay}${!sub.out && lib && lib.st !== 'ok' && d <= -5 ? ' Whether it still works while the libero stands in for him is not tested.' : ''}`, els: [
        tag(`${shown(id)} · ${partName(id, k)}`, k[0] === 'S' && fs.existsSync(path.join(HUB, 'wiki/img/skic', `${id}_${k[1]}.webp`)) ? `${id}_${k[1]}` : null),
        chip(230, k[0] === 'S' ? 'Skill' : 'Resonance', partShort(id, k), {atF: 0.02, text: partShort(id, k)}),
        chip(390, 'Without it', `−${pc(d)} % team score`, {color: 'r', cue: 'Without it'}),
        chip(515, bo[0], 'in the real game', {color: bo[1], atF: 0.55}),
        ...(sub.out ? [chip(660, `After sub out (rally ${sub.out.afterRally})`, stays, {color: 'b', cue: 'He leaves after'}),
          chip(795, badge(out)[0], 'behaviour after the substitution', {color: badge(out)[1], atF: 0.92})] : []),
        card(id)]});
    }
  }

  // Resonanz-Skala
  const reso = [1, 2, 3, 4, 5].map(n => M[`reso:${id}:${n}`]).filter(Boolean);
  if (reso.length) {
    const val = {}; for (const r of reso) val[r.R] = r.d; val[6] = 0;
    const lv = Object.keys(val).map(Number).sort((x, y) => x - y);
    const dip = lv.some((n, i) => i && val[n] < val[lv[i - 1]] - 2);
    const steps = lv.map((n, i) => { const g = i ? val[n] - val[lv[i - 1]] : null; return {r: 'R' + n, lines: [`${val[n] >= -0.05 ? '±0' : '−' + pc(val[n])} %`], level: g != null && g >= 5 ? 'must' : g != null && g >= 1.5 ? 'good' : 'wait', g}; });
    const flat = val[lv[0]] > -1.5, big = steps.filter(s => s.level === 'must').map(s => s.r), good = steps.filter(s => s.level === 'good').map(s => s.r);
    scenes.push({say: dip ? `${nm(id)}'s resonance scale looks odd in the simulator: some in between levels score lower than less resonance. We have not explained that yet and it is not tested in game, so do not plan around it. Maxed is as good as the team gets.` : flat ? `${nm(id)}'s resonance hardly matters for this team: even at resonance one the score stays within ${pc(val[lv[0]])} percent.` : `${nm(id)}'s resonance scale, only his card changes. At resonance one the team scores ${pc(val[lv[0]])} percent less than with him maxed. ${big.length ? `The big steps are ${list(big.map(x => 'resonance ' + x[1]))}. ` : ''}${good.length ? `${list(good.map(x => 'resonance ' + x[1])).replace(/^r/, 'R')} ${good.length > 1 ? 'are' : 'is'} worth it. ` : ''}${[4, 2].filter(n => val[n] != null).map(n => `At resonance ${n} you are ${val[n] >= -1 ? 'as good as maxed' : pc(val[n]) + ' percent behind'}.`).join(' ')}`, els: [
      tag(`${shown(id)} · resonance`),
      {kind: 'scale', x: 120, y: 260, id, name: nm(id).toUpperCase(), steps, atF: 0.05},
      chip(520, 'Read it', 'team score against this card maxed (R6)', {color: 'k', atF: 0.1}), chip(650, 'Colours', 'green = big step · orange = worth it · grey = small step', {atF: 0.3})]});
  }

  // Memorys
  const m5 = M[`mem:${id}:5`], m1 = M[`mem:${id}:1`];
  if (m5 && m1) {
    const spread = Math.max(Math.abs(m5.top[0].d - m5.none.d), Math.abs(m1.top[0].d - m1.none.d));
    const flat = spread < 1.5;
    const line = x => x.top.slice(0, 3).map((e, i) => `${i + 1}. ${memName(e.id)}  ${i ? '−' + pc(x.top[0].d - e.d) + ' %' : ''}`);
    const same = x => x.top[0].d - x.top[2].d < 1;
    const mr = rowsOf(t).find(r => r.kind === 'memory' && r.card === id);
    scenes.push({say: flat ? `Memory: for ${nm(id)} it does not matter here. The best one and no memory at all are within ${pc(spread)} percent.` : `Top three memories for ${nm(id)}. At tier five: ${memSpoken(m5.top[0].id)}. Then ${memSpoken(m5.top[1].id)}, ${pc(m5.top[0].d - m5.top[1].d)} percent behind, and ${memSpoken(m5.top[2].id)}, ${pc(m5.top[0].d - m5.top[2].d)} behind.${same(m5) ? ' These three are so close that it is noise: take what you have.' : ''} At tier one ${m1.top[0].id === m5.top[0].id ? 'the same memory is still first' : `the best one is different: ${memSpoken(m1.top[0].id)}`}. No memory at all would cost ${pc(m5.top[0].d - m5.none.d)} percent.`, els: flat ? [
      tag(`${shown(id)} · memory`), chip(300, 'Memory', 'does not matter here (within noise)', {color: 'k', atF: 0.1}), card(id)] : [
      tag(`${shown(id)} · memory top 3`),
      ...line(m5).map((s, i) => chip(195 + i * 112, 'Tier 5', s, {color: 'b', atF: 0.08 + i * 0.15, w: 1330})),
      ...line(m1).map((s, i) => chip(550 + i * 112, 'Tier 1', s, {color: '', atF: 0.65 + i * 0.05, w: 1330})),
      chip(895, 'No memory', `−${pc(m5.top[0].d - m5.none.d)} %`, {color: 'r', cue: 'No memory'}),
      ...(mr && mr.mem === undefined && mr.k === 'm' + m5.top[0].id || (mr && mr.k === 'm' + m5.top[0].id) ? [{kind: 'stamp', x: 900, y: 905, text: badge(mr)[0], red: mr.st === 'diff', atF: 0.9}] : []),
      card(id)]});
  }

  // Potentials
  const pot = (T.slots && Object.values(T.slots).concat(T.libero, T.bench).filter(Boolean).find(p => p.id === id) || {}).pot, pn = M[`pot:none:${id}`], pa = M[`pot:avg:${id}`];
  if (pot && pn) {
    const mains = [...new Set((pot.slots || []).map(s => s.main).filter(Boolean))].map(x => x.replace('AtkTech', 'Attack Technique').replace('DefTech', 'Defense Technique'));
    const no = -pn.d, av = pa ? -pa.d : null;
    scenes.push({say: no < 1.5 ? `Potentials on ${nm(id)} barely change the score here, so build him last.` : `Potentials: ${pot.set4} four piece with ${pot.set2} two piece. Main stats: ${list(mains)}. Without potentials the team loses ${pc(no)} percent. ${av != null ? (av < 1 ? 'Average substats are almost as good as perfect ones.' : `With average good substats instead of perfect ones you lose ${pc(av)} percent.`) : ''}`, els: [
      tag(`${shown(id)} · potentials`),
      ...(no < 1.5 ? [chip(300, 'Potentials', 'almost no effect on this team', {color: 'k', atF: 0.1})] : [
        chip(250, '4 piece', pot.set4, {color: 'p', cue: 'four piece'}), chip(370, '2 piece', pot.set2, {color: 'p', cue: 'two piece'}),
        chip(490, 'Main stats', mains.join(' · '), {cue: 'Main stats'}), chip(610, 'No potentials', `−${pc(no)} %`, {color: 'r', cue: 'Without potentials'}),
        ...(av != null ? [chip(730, 'Average substats', av < 1 ? 'almost the same' : `−${pc(av)} %`, {atF: 0.9})] : [])]),
      card(id)]});
  }
}

for (const id of CORE) player(id, uses(id)[0], 'Core player', true);
const covered = new Set(CORE);
// schon erklärt: nur, was in diesem Team anders ist (Zeit auf dem Feld, Memory dieses Teams)
function again(id, t) {
  const time = fieldTime(t, id), m5 = t.M[`mem:${id}:5`], first = m5 && Math.abs(m5.top[0].d - m5.none.d) >= 1.5 ? m5.top[0].id : null;
  scenes.push({say: `${nm(id)} you already know. In this team: ${time === 'bench only' ? 'he stays on the bench' : time === 'whole match' ? 'he plays the whole match' : time.replace('starts, out', 'he starts and leaves').replace(/^in /, 'he comes in ')}.${first ? ` Best memory here: ${memSpoken(first)}.` : ''}`, els: [
    tag(`vs ${t.opp} · ${shown(id)}`), chip(300, 'In this team', time, {atF: 0.2}), ...(first ? [chip(430, 'Best memory here', memName(first), {color: 'b', atF: 0.65})] : []), card(id)]});
}

// je Boss: Aufstellung mit Wechseln, dann die übrigen Spieler
for (const t of TEAMS) {
  const T = t.T, tok = p => ({pos: +p, id: T.slots[p].id, name: nm(T.slots[p].id).toUpperCase(), hl: CORE.includes(T.slots[p].id)});
  const posOf = id => { let x = id; for (let i = 0; i < 6; i++) { const p = Object.keys(T.slots).find(p => T.slots[p].id === x); if (p) return +p; const s = (T.subs || []).find(s => s && s.in === x); if (!s) return 1; x = s.out; } return 1; };
  const subs = (T.subs || []).filter(Boolean).slice().sort((a, b) => a.afterRally - b.afterRally);
  const sm = t.tested && t.tested.sum, spec = ((W[`b_${reg}_${t.k.toLowerCase()}`] || {}).spec || '').split(' ')[0];
  scenes.push({chapter: true, say: `The team against a ${t.opp} boss. ${spec ? `It uses the ${title(spec)} lineup specialty, because ${title(spec)} counters ${t.opp}. ` : ''}Start: ${list(Object.keys(T.slots).sort().map(p => nm(T.slots[p].id)))}${T.libero ? `, with ${nm(T.libero.id)} as libero` : ''}. ${subs.map(s => `After rally ${s.afterRally}, ${nm(s.in)} comes in for ${nm(s.out)}.`).join(' ')}${sm ? ` Test status: of ${sm.all} things this team relies on, ${sm.ok + sm.diff} are confirmed by recordings, ${sm.seen} are only partly seen and the rest is not tested yet.` : ''}`, els: [
    tag(`${regName} · vs ${t.opp} boss`),
    {kind: 'subs', x: 120, y: 200, tokens: Object.keys(T.slots).map(tok), libero: T.libero ? {id: T.libero.id, name: nm(T.libero.id).toUpperCase()} : null,
      subs: subs.map(s => ({id: s.in, name: nm(s.in).toUpperCase(), pos: posOf(s.out), label: `AFTER RALLY ${s.afterRally}`, cue: `After rally ${s.afterRally}, ${nm(s.in)} comes`})), atF: 0.02}]});
  // Tipps der Seite zu diesem Team (BEST_WHY intro): Wechsel-Zeitpunkt, Aufschlag-Trick, Libero
  const tips = ((((W[`b_${reg}_${t.k.toLowerCase()}`] || {}).intro || [])[1]) || []).filter(x => !/^New since/.test(x)).map(x => x.replace(/(, about \d+ M)\. If you do not use the trick.*$/, '$1. The team from before 24 December without the trick is shown on the hub.'));
  const speak = x => x.replace(/×/g, ' times').replace(/\+/g, 'plus ').replace(/−/g, 'minus ').replace(/±/g, 'plus minus ').replace(/%/g, ' percent').replace(/\(OP\)/g, '').replace(/\bOP\b/g, 'opposite').replace(/\bMB\b/g, 'middle blocker').replace(/ \(([^)]*)\)/g, ', $1,').replace(/,([:.])/g, '$1').replace(/ {2,}/g, ' ');
  // Die Zeile im Bild ist einzeilig: Stichworte statt des ganzen Tipps
  const num = x => (x.match(/−\d+ %|\d+ % less/) || [''])[0].replace(/(\d+) % less/, '−$1 %');
  const brief = x => { let m;
    if ((m = x.match(/(\d+× \w+) at kick-off gives (\+\d+ %).*makes (\d+ %) less/))) return ['Counter tags', `${m[1]} at kick-off: ${m[2]} · wrong starters −${m[3]}`];
    if (/first point/i.test(x)) return ['First point', /^Do not give/.test(x) ? `keep it · serve trick would be ${num(x)}` : `give it away (serve trick) · without it ${num(x)}`];
    if (/^(Do not sub|Set the subs)/.test(x)) return ['Sub timing', x.replace(/^[^:]*: /, '').split('. ')[0].replace(/\.$/, '')];
    if ((m = x.match(/without (\w+) \(.*?\) it is (\d+ %) less/))) return ['4th sub', `without ${m[1]}: −${m[2]}`];
    if ((m = x.match(/^Libero (\w+) .*?comes in for the (\w+)\. For the (\w+) .*?: (−\d+ %)/))) return ['Libero', `${m[1]} for the ${m[2]} · for the ${m[3]} ${m[4]}`];
    if ((m = x.match(/^(\w+) leads the block.*On Auto: (−\d+ %)/))) return ['Block lead', `${m[1]} · on Auto ${m[2]}`];
    return ['Tip', short(x, 80)]; };
  for (let i = 0; i < tips.length; i += 3) { const l = tips.slice(i, i + 3);
    scenes.push({say: l.map(speak).join(' '), els: [tag(`vs ${t.opp} · ${i ? 'more tips' : 'how to play it'}`), ...l.map((x, j) => chip(230 + j * 230, brief(x)[0], brief(x)[1], {w: 1660, color: /first point/i.test(x) ? 'r' : '', atF: 0.02 + j * 0.3}))]}); }
  // Bindungen dieses Teams: was sie bringen, ob getestet, ob sie nach dem Wechsel bleiben
  for (const bd of (t.M.bonds && t.M.bonds.list) || []) {
    const def = (D.bonds || []).find(x => x.id === bd.id) || {}, d = (t.M[`bond:${bd.id}`] || {}).d;
    if (d == null || d > -1) continue;
    const r = rowsOf(t).find(x => x.k === 'b' + bd.id), out = rowsOf(t).find(x => x.k === `b${bd.id}:out`);
    const members = (def.chars || []).filter(id => t.ids.includes(id)), leaves = subs.find(q => (def.chars || []).includes(q.out));
    scenes.push({say: `Bond: ${bd.name}, ${list(members.map(nm))}. Without this bond the team scores ${pc(d)} percent less. ${SAY[stOf(r)]}${r && r.diff ? ' ' + short(r.diff.en, 200) + '.' : ''} ${leaves ? `${nm(leaves.out)} leaves after rally ${leaves.afterRally}. A bond is checked again from the next rally, so it switches off then. Bond buffs that are already running are not removed. ${out && out.st === 'ok' ? 'What happens then is seen in a recording.' : 'For this team that moment has not been confirmed in game.'}` : 'All its players stay on the court, so it stays active.'}`, els: [
      tag(`vs ${t.opp} · bond ${bd.name}`),
      chip(230, 'Players', members.map(nm).join(' + '), {atF: 0.05}),
      chip(360, 'Without the bond', `−${pc(d)} % team score`, {color: 'r', cue: 'Without this bond'}),
      chip(490, badge(r)[0], 'in the real game', {color: badge(r)[1], atF: 0.35}),
      chip(640, leaves ? `After rally ${leaves.afterRally}` : 'Substitutions', leaves ? `${nm(leaves.out)} leaves · bond off · running buffs stay` : 'bond stays active', {color: 'b', atF: 0.6}),
      ...(leaves ? [chip(770, badge(out)[0], 'the moment after the substitution', {color: badge(out)[1], atF: 0.9})] : [])]});
  }
  const s1 = t.M['bondstar:1'], s3 = t.M['bondstar:3'];
  if (s1 && s3) scenes.push({say: -s1.d < 1 ? 'Bond stars barely matter for this team.' : `Bond stars: with one star instead of five the team loses ${pc(s1.d)} percent, with three stars ${pc(s3.d)} percent.`, els: [
    tag(`vs ${t.opp} · bond stars`), chip(300, '1 star', -s1.d < 1 ? 'almost the same' : `−${pc(s1.d)} %`, {atF: 0.2}), chip(430, '3 stars', -s3.d < 1 ? 'almost the same' : `−${pc(s3.d)} %`, {atF: 0.6})]});
  for (const id of t.ids) if (!CORE.includes(id)) { if (covered.has(id)) again(id, t); else { covered.add(id); player(id, t, `vs ${t.opp}`, false); } }
}
{
  // Upgrade-Reihenfolge: die größten Resonanz-Sprünge über alle vier Teams
  const best = {};
  for (const t of TEAMS) for (const id of t.ids) {
    const v = {6: 0}; for (let n = 1; n <= 5; n++) { const r = t.M[`reso:${id}:${n}`]; if (r) v[r.R] = r.d; }
    const lv = Object.keys(v).map(Number).sort((a, b) => a - b);
    for (let i = 1; i < lv.length; i++) { if (lv[i] - lv[i - 1] > 1) continue;   // ohne die Stufe davor gemessen ist es kein Sprung
      const g = v[lv[i]] - Math.max(...lv.slice(0, i).map(n => v[n])); const k = id + ':' + lv[i]; if (g > (best[k] || {g: 0}).g) best[k] = {id, R: lv[i], g}; }
  }
  const top = Object.values(best).sort((a, b) => b.g - a.g), per = [];
  for (const x of top) if (per.filter(y => y.id === x.id).length < 2 && per.length < 6) per.push(x);
  scenes.push({chapter: true, say: `What to upgrade first. The biggest resonance steps over all four teams: ${list(per.map(x => `${nm(x.id)} resonance ${x.R}`))}. After the resonances come the memories of your main spiker, then potentials.`, els: [
    tag('Upgrade order'), ...per.map((x, i) => chip(210 + i * 125, `${i + 1}.`, `${shown(x.id)} to R${x.R}  ·  +${pc(x.g)} %`, {color: i < 2 ? 'g' : '', atF: 0.15 + i * 0.1}))]});
}
scenes.push({chapter: true, say: 'All teams with their test status are on Fly High Hub, and you can help: play the open tests with the client. See you on the court!', els: [
  {kind: 'big', x: 120, y: 260, lines: ['Teams and test status', 'on Fly High Hub'], size: 100, at: 0.1},
  {kind: 'tag', x: 126, y: 560, text: 'fly-high-hub.pages.dev', white: true, at: 0.8},
  {kind: 'chip', x: 126, y: 700, head: 'Note', text: 'simulator results, not a guarantee', color: 'r', at: 1.4},
  {kind: 'logo', x: 1350, y: 250, at: 0.5}]});

process.stdout.write(JSON.stringify({id: `cc-team-${reg === 'g' ? 'global' : 'jp'}-${VER}`, title: `Best Club Contest teams ${regName} in full detail`, style: 'v3', poster: 8, scenes}, null, 1));
