/* 08.12.2026 (the owner: "beschreibe auch, warum diese Memory genau auf diesem Charakter, wann man welche Memory spielen soll und warum"):
 * HFH.memWhy(memoryId, lang) -> {name, effect, when}: the memory's game text at tier 5 and, from what the text says, when it
 * pays off (conditions like a debuffed blocker, crits, changing skills, stacking). Used by the Peak page (meta, tier list team
 * window) and the CC-Simulator (team window of the tier list). Loaded by both pages: cc/ uses ../peak/memwhy.js. */
(function (root) {
'use strict';
const HFH = root.HFH = root.HFH || {};
const fill = m => String(m.desc || '').replace(/\{(\d+)\}/g, (_, i) => { const p = String((m.params || [])[+i] || '').split('/'); return p[p.length - 1]; }).replace(/\\n/g, ' ');
// rules: [test on the English game text, localized advice, optional team interaction]
const RULES = [
  [/(receives?|applies|inflicts?|gains?) (the |a )?\[?[A-Za-z ]*\]? ?Debuff/i, {de: 'Schwächt selbst Gegner (Debuff): Das schaltet Memories und Skills frei, die einen geschwächten Gegner brauchen (z. B. Tanaka Sakura).', en: 'Weakens opponents itself (debuff): that unlocks memories and skills that need a weakened opponent (e.g. Tanaka Sakura).', fr: 'Affaiblit les adversaires et active les bonus des Memories et compétences qui exigent un adversaire affaibli.', es: 'Debilita a los rivales y activa las bonificaciones de las Memories y habilidades que requieren un rival debilitado.', pt: 'Enfraquece os adversários e ativa os bônus de Memories e habilidades que exigem um adversário enfraquecido.'}, 'gives'],
  [/(if|while|when)[^.;]*(has|have) a Debuff/i, {de: 'Der Zusatz greift nur, wenn der Gegner geschwächt ist (Debuff, z. B. Tendos [Enrage]). Ohne Mitspieler, die das oft schaffen, bleibt nur der Grundbonus.', en: 'The extra only works while the opponent is weakened (a debuff, e.g. Tendo\'s [Enrage]). Without team mates who do that often, only the base bonus is left.', fr: 'Le bonus supplémentaire exige un adversaire affaibli. Sans affaiblissement, seul le bonus de base reste actif.', es: 'El efecto adicional requiere un rival debilitado. Sin ese efecto solo se aplica la bonificación básica.', pt: 'O efeito extra exige um adversário enfraquecido. Sem isso, só vale o bônus básico.'}, 'needs'],
  [/not the same type of ball contact skill/i, {de: 'Wächst, wenn er abwechselnd verschiedene Skills nutzt (Angriff, Annahme, Block): stark für Allrounder, die überall den Ball berühren.', en: 'Grows when he alternates different skills (attack, receive, block): strong on all-rounders who touch the ball everywhere.', fr: 'Alternez les gestes, par exemple attaque, réception et contre. Convient aux joueurs polyvalents.', es: 'Alterna acciones como ataque, recepción y bloqueo. Ideal para jugadores versátiles.', pt: 'Alterne ações como ataque, recepção e bloqueio. Ideal para jogadores versáteis.'}],
  [/Critical/i, {de: 'Lohnt sich mehr, je öfter er kritisch trifft.', en: 'Pays off more the more often he lands criticals.', fr: 'Plus les coups critiques sont fréquents, plus cette Memory est utile.', es: 'Cuantos más críticos consiga el jugador, más útil será esta Memory.', pt: 'Quanto mais acertos críticos, maior o benefício desta Memory.'}],
  [/stacking up to/i, {de: 'Baut sich im Match auf: In kurzen Peak-Sätzen bis 5 wird es selten voll.', en: 'Builds up during the match: in short Peak sets to 5 it rarely gets full.', fr: 'Le bonus augmente progressivement. Dans les sets de Peak en 5 points, il atteint rarement son maximum.', es: 'La bonificación se acumula. En los sets de Peak a 5 puntos rara vez llega al máximo.', pt: 'O bônus se acumula. Nos sets de Peak de 5 pontos, raramente chega ao máximo.'}],
  [/Basic Stats/i, {de: 'Hebt die Grundwerte: bringt in jedem Team etwas, auch ohne Bedingung.', en: 'Raises the basic stats: helps in any team, without a condition.', fr: 'Améliore les statistiques de base sans condition, quelle que soit l’équipe.', es: 'Mejora los atributos básicos sin condiciones en cualquier equipo.', pt: 'Melhora os atributos básicos sem condições em qualquer equipe.'}],
  [/Receive|Dig|Save/i, {de: 'Hilft bei Annahme und Abwehr: eher für Verteidigung und Spieler hinten.', en: 'Helps receive and defense: more for defenses and back-row players.', fr: 'Améliore la réception et la défense, surtout en ligne arrière.', es: 'Mejora la recepción y la defensa, sobre todo en la línea trasera.', pt: 'Melhora a recepção e a defesa, principalmente no fundo da quadra.'}],
  [/Spike|Power ATK|Quick ATK|Attack/i, {de: 'Hilft beim Angriff: für den Spieler, der die meisten Bälle bekommt.', en: 'Helps the attack: for the player who gets the most balls.', fr: 'Renforce l’attaque du joueur qui reçoit le plus de passes.', es: 'Refuerza el ataque del jugador que recibe más colocaciones.', pt: 'Reforça o ataque do jogador que recebe mais levantamentos.'}],
  [/Block/i, {de: 'Hilft am Block: für Spieler, die oft vorne stehen.', en: 'Helps at the block: for players who often stand at the net.', fr: 'Améliore le contre des joueurs souvent au filet.', es: 'Mejora el bloqueo de los jugadores que suelen estar en la red.', pt: 'Melhora o bloqueio dos jogadores que ficam muito tempo na rede.'}],
];
HFH.memWhy = function (id, lang) {
  const D = HFH.DATA, m = D && D.memById && D.memById[id]; if (!m) return null;
  const txt = fill(m), when = [];
  const tags = [];
  for (const [re, advice, tag] of RULES) if (re.test(txt)) { if (tag) tags.push(tag); if (when.length < 2) when.push(Object.hasOwn(advice, lang) ? advice[lang] : advice.en); }
  return {name: m.name, rarity: m.rarity, effect: txt, when: when.join(' '), gives: tags.includes('gives'), needs: tags.includes('needs')};
};
const labels = {
  title: {de: 'Memories im Team', en: 'Team memories', fr: 'Memories de l’équipe', es: 'Memories del equipo', pt: 'Memories da equipe'},
  own: {de: 'Seine eigene Memory.', en: 'His own memory.', fr: 'Sa propre Memory.', es: 'Su propia Memory.', pt: 'A própria Memory.'},
  fit: {de: '{0} schwächt Gegner und aktiviert so den Zusatz für {1}.', en: '{0} weakens opponents to unlock the bonus for {1}.', fr: 'Les effets de {0} affaiblissent les adversaires et activent le bonus de {1}.', es: 'Los efectos de {0} debilitan a los rivales y activan el extra de {1}.', pt: 'Os efeitos de {0} enfraquecem os adversários e ativam o bônus de {1}.'},
  missing: {de: '{0} braucht geschwächte Gegner. Keine Memory im Team schwächt sie, das geht hier nur über Skills.', en: '{0} needs weakened opponents. No memory here weakens them, so only skills can do it.', fr: 'Il faut des adversaires affaiblis pour {0}. Seules les compétences peuvent les affaiblir dans cette équipe.', es: '{0} necesita rivales debilitados. Solo las habilidades pueden debilitarlos en este equipo.', pt: '{0} precisa de adversários enfraquecidos. Só as habilidades podem enfraquecê-los nesta equipe.'},
  base: {de: 'Ohne Memory als Vergleich', en: 'Compared with no memory', fr: 'Par rapport au jeu sans Memory', es: 'En comparación con jugar sin Memory', pt: 'Em comparação com jogar sem Memory'},
  extra: {de: 'Davon entfallen etwa {0} auf den Debuff und der Rest auf den Grundbonus.', en: 'The debuff accounts for about {0}, the rest is the base bonus.', fr: 'L’affaiblissement représente environ {0}, le reste vient du bonus de base.', es: 'El debilitamiento aporta unos {0} y el resto se debe al efecto básico.', pt: 'O enfraquecimento contribui com cerca de {0} e o restante vem do bônus básico.'},
  metric: {de: 'Siegquote gegenüber der eigenen Memory', en: 'Win rate compared with the player’s own memory', fr: 'Taux de victoire par rapport à sa propre Memory', es: 'Tasa de victorias respecto a su propia Memory', pt: 'Taxa de vitórias em relação à própria Memory'},
  teams: {de: 'Teams', en: 'teams', fr: 'équipes', es: 'equipos', pt: 'equipes'},
  equal: {de: 'Das ist praktisch gleich gut.', en: 'That is about equal.', fr: 'Les résultats sont proches.', es: 'Los resultados son similares.', pt: 'Os resultados são semelhantes.'},
  alt: {de: 'Alternativen zu dieser Memory', en: 'Alternatives to this memory', fr: 'Alternatives à cette Memory', es: 'Alternativas a esta Memory', pt: 'Alternativas a esta Memory'},
  pair: {de: '{0} mit Debuffern, {1} ohne', en: '{0} with debuffers, {1} without', fr: '{0} avec des joueurs qui affaiblissent l’adversaire, {1} sans', es: '{0} con jugadores que debilitan al rival, {1} sin ellos', pt: '{0} com jogadores que enfraquecem o adversário, {1} sem eles'},
};
const text = (lang, key, ...args) => {
  const t = labels[key];
  return (Object.hasOwn(t, lang) ? t[lang] : t.en).replace(/\{(\d+)\}/g, (_, i) => args[i]);
};
HFH.memTitle = lang => text(lang, 'title');
// 08.12.2026 (the owner: "wie gut sie ist mit Debuffer und ohne Debuffer im Team"): the measured numbers of
// window.PEAK_MEMCOND (memcond-data.js, Peak page only) for this player and memory, as a small line
HFH.memCondLine = function (id, mem, lang, esc) {
  const P = root.PEAK_MEMCOND, L = P && P.chars && P.chars[id]; if (!L) return '';
  const de = lang === 'de', D = HFH.DATA, mn = m => { const x = D && D.memById && D.memById[m]; return x ? x.name.split(':').slice(1).join(':').trim() : String(m); };
  const decimal = v => ['de', 'fr', 'es', 'pt'].includes(lang) ? String(v).replace('.', ',') : String(v);
  const unit = de ? 'Pp.' : 'pp';
  const pp = ([v]) => (v > 0 ? '+' : v < 0 ? '−' : '±') + decimal(Math.round(Math.abs(v) * 10) / 10) + ' ' + unit;
  const pair = x => text(lang, 'pair', pp(x.with), pp(x.without));
  const same = e => Math.abs(e.with[0]) <= 2 * e.with[1] + 0.5 && Math.abs(e.without[0]) <= 2 * e.without[1] + 0.5;
  const out = [];
  const e = L.find(x => x.mem === mem);
  if (e) {
    const error = decimal(Math.max(e.with[1], e.without[1]));
    out.push(`Peak · Global · ${e.teams} ${text(lang, 'teams')} · ${text(lang, 'metric')} — ${pair(e)} (± ${error} ${unit}).${same(e) ? ' ' + text(lang, 'equal') : ''}`);
    const z = P.none && P.none[id] && P.none[id].find(x => x.mem === mem);
    if (z) out.push(`${text(lang, 'base')} — ${pair(z)}. ${text(lang, 'extra', decimal(Math.round((z.with[0] - z.without[0]) * 10) / 10) + ' ' + unit)}`);
  } else {
    const alt = L.filter(x => x.own === mem).slice(0, 3);
    if (alt.length) out.push(`Peak · Global · ${text(lang, 'alt')} — ${alt.map(x => mn(x.mem) + ' ' + pair(x)).join(' / ')}.`);
  }
  return out.length ? ` <small class="tw-meas">${esc(out.join(' '))}</small>` : '';
};
// one line per player with a memory: "Korai WS: ATK & DEF Boost (SP) – effect. When ..."
HFH.memWhyList = function (players, lang, nameOf, esc) {
  const rows = [];
  for (const p of players) { if (!p || !p.memory || !p.memory.id) continue; const w = HFH.memWhy(+p.memory.id, lang); if (!w) continue;
    const own = w.name.split(':').slice(1).join(':').trim().toUpperCase() === String(nameOf(p.id, true) || '').toUpperCase();
    const mc = HFH.memCondLine ? HFH.memCondLine(p.id, +p.memory.id, lang, esc) : '';
    rows.push(`<li><b>${esc(nameOf(p.id))}</b>: <span>${esc(w.name.split(':')[0])}</span> <small>(${esc(w.name.split(':').slice(1).join(':').trim())}, ${esc(w.rarity)})</small> · ${esc(w.effect)}${w.when ? ` <i>${esc(w.when)}</i>` : ''}${own ? ` <i>${text(lang, 'own')}</i>` : ''}${mc}</li>`); }
  // team fit: a memory that needs a debuffed opponent next to one that gives debuffs
  const ws = players.filter(p => p && p.memory && p.memory.id).map(p => ({p, w: HFH.memWhy(+p.memory.id, lang)})).filter(x => x.w);
  const need = ws.filter(x => x.w.needs), give = ws.filter(x => x.w.gives && !x.w.needs);
  const names = group => group.map(x => nameOf(x.p.id)).join(', ');
  if (need.length) {
    const fit = give.length ? text(lang, 'fit', names(give), names(need)) : text(lang, 'missing', names(need));
    rows.push(`<li class="mw-fit">${esc(fit)}</li>`);
  }
  return rows.length ? `<ul class="mw-list">${rows.join('')}</ul>` : '';
};
})(typeof window !== 'undefined' ? window : globalThis);
