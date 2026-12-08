/* 08.12.2026 (the owner: "beschreibe auch, warum diese Memory genau auf diesem Charakter, wann man welche Memory spielen soll und warum"):
 * HFH.memWhy(memoryId, lang) -> {name, effect, when}: the memory's game text at tier 5 and, from what the text says, when it
 * pays off (conditions like a debuffed blocker, crits, changing skills, stacking). Used by the Peak page (meta, tier list team
 * window) and the CC-Simulator (team window of the tier list). Loaded by both pages: cc/ uses ../peak/memwhy.js. */
(function (root) {
'use strict';
const HFH = root.HFH = root.HFH || {};
const fill = m => String(m.desc || '').replace(/\{(\d+)\}/g, (_, i) => { const p = String((m.params || [])[+i] || '').split('/'); return p[p.length - 1]; }).replace(/\\n/g, ' ');
// rules: [test on the English game text, German, English]
const RULES = [
  [/(receives?|applies|inflicts?|gains?) (the |a )?\[?[A-Za-z ]*\]? ?Debuff/i, 'Schwächt selbst Gegner (Debuff): Das schaltet Memories und Skills frei, die einen geschwächten Gegner brauchen (z. B. Tanaka Sakura).', 'Weakens opponents itself (debuff): that unlocks memories and skills that need a weakened opponent (e.g. Tanaka Sakura).', 'gives'],
  [/(if|while|when)[^.;]*(has|have) a Debuff/i, 'Der Zusatz greift nur, wenn der Gegner geschwächt ist (Debuff, z. B. Tendos [Enrage]). Ohne Mitspieler, die das oft schaffen, bleibt nur der Grundbonus.', 'The extra only works while the opponent is weakened (a debuff, e.g. Tendo\'s [Enrage]). Without team mates who do that often, only the base bonus is left.', 'needs'],
  [/not the same type of ball contact skill/i, 'Wächst, wenn er abwechselnd verschiedene Skills nutzt (Angriff, Annahme, Block): stark für Allrounder, die überall den Ball berühren.', 'Grows when he alternates different skills (attack, receive, block): strong on all-rounders who touch the ball everywhere.'],
  [/Critical/i, 'Lohnt sich mehr, je öfter er kritisch trifft.', 'Pays off more the more often he lands criticals.'],
  [/stacking up to/i, 'Baut sich im Match auf: In kurzen Peak-Sätzen bis 5 wird es selten voll.', 'Builds up during the match: in short Peak sets to 5 it rarely gets full.'],
  [/Basic Stats/i, 'Hebt die Grundwerte: bringt in jedem Team etwas, auch ohne Bedingung.', 'Raises the basic stats: helps in any team, without a condition.'],
  [/Receive|Dig|Save/i, 'Hilft bei Annahme und Abwehr: eher für Verteidigung und Spieler hinten.', 'Helps receive and defense: more for defenses and back-row players.'],
  [/Spike|Power ATK|Quick ATK|Attack/i, 'Hilft beim Angriff: für den Spieler, der die meisten Bälle bekommt.', 'Helps the attack: for the player who gets the most balls.'],
  [/Block/i, 'Hilft am Block: für Spieler, die oft vorne stehen.', 'Helps at the block: for players who often stand at the net.'],
];
HFH.memWhy = function (id, lang) {
  const D = HFH.DATA, m = D && D.memById && D.memById[id]; if (!m) return null;
  const de = lang === 'de', txt = fill(m), when = [];
  const tags = [];
  for (const [re, a, b, tag] of RULES) if (re.test(txt)) { if (tag) tags.push(tag); if (when.length < 2) when.push(de ? a : b); }
  return {name: m.name, rarity: m.rarity, effect: txt, when: when.join(' '), gives: tags.includes('gives'), needs: tags.includes('needs')};
};
// one line per player with a memory: "Korai WS: ATK & DEF Boost (SP) – effect. When ..."
HFH.memWhyList = function (players, lang, nameOf, esc) {
  const de = lang === 'de', rows = [];
  for (const p of players) { if (!p || !p.memory || !p.memory.id) continue; const w = HFH.memWhy(+p.memory.id, lang); if (!w) continue;
    const own = w.name.split(':').slice(1).join(':').trim().toUpperCase() === String(nameOf(p.id, true) || '').toUpperCase();
    rows.push(`<li><b>${esc(nameOf(p.id))}</b>: <span>${esc(w.name.split(':')[0])}</span> <small>(${esc(w.name.split(':').slice(1).join(':').trim())}, ${esc(w.rarity)})</small> · ${esc(w.effect)}${w.when ? ` <i>${esc(w.when)}</i>` : ''}${own ? ` <i>${de ? 'Seine eigene Memory.' : 'His own memory.'}</i>` : ''}</li>`); }
  // team fit: a memory that needs a debuffed opponent next to one that gives debuffs
  const ws = players.filter(p => p && p.memory && p.memory.id).map(p => ({p, w: HFH.memWhy(+p.memory.id, lang)})).filter(x => x.w);
  const need = ws.filter(x => x.w.needs), give = ws.filter(x => x.w.gives && !x.w.needs);
  if (need.length) rows.push(`<li class="mw-fit">${give.length
    ? (de ? `Passt zusammen: ${give.map(x => esc(nameOf(x.p.id))).join(', ')} schwächt mit der Memory Gegner, das schaltet den Zusatz bei ${need.map(x => esc(nameOf(x.p.id))).join(', ')} frei.` : `Fits together: ${give.map(x => esc(nameOf(x.p.id))).join(', ')} weakens opponents with the memory, which unlocks the extra of ${need.map(x => esc(nameOf(x.p.id))).join(', ')}.`)
    : (de ? `Achtung: ${need.map(x => esc(nameOf(x.p.id))).join(', ')} braucht geschwächte Gegner, aber keine Memory im Team verteilt Debuffs; nur Skills können das noch.` : `Note: ${need.map(x => esc(nameOf(x.p.id))).join(', ')} needs weakened opponents, but no memory in the team gives debuffs; only skills still can.`)}</li>`);
  return rows.length ? `<ul class="mw-list">${rows.join('')}</ul>` : '';
};
})(typeof window !== 'undefined' ? window : globalThis);
