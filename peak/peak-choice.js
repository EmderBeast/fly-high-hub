/* Peak Challenge – what you tap yourself in the match (24.12.2026): "Choose Spiker" (always the same player, or the game's Auto) and who leads the block.
 * A meta team brings both along (team.attackRest, team.blockLead). Before, they counted in every match without being seen anywhere: a team loaded from the
 * meta won more often than the same team set up by hand, and nobody could tell why. Now the gear under the court (Match-Einstellungen) shows and changes
 * them, a number on the gear and a line under the court say that something is set, and the Team Coach tries them.
 * Only your attack has them: a saved defense plays on Auto. Texts in five languages, the parts are marked data-noi18n.
 * HFH.peakChoice({ch, short, esc, ROLE_COL, lang}) -> {spikers, leaders, setSpiker, spiker, leader, count, html, bind, line} */
(function (root) {
'use strict';
const HFH = root.HFH = root.HFH || {}, LANGS = ['de', 'en', 'fr', 'es', 'pt'];
const TX = {
  spikerD: ['Auto: Das Spiel wählt bei jedem Angriff selbst. Mit einem festen Spieler rechnet der Simulator so, als würdest du ihn im Match jedes Mal antippen, wenn „Choose Spiker“ erscheint und er angreifen kann.',
    'Auto: the game picks the spiker at every attack. With a fixed player the simulator plays as if you tapped him in the match every time “Choose Spiker” shows up and he can attack.',
    'Auto : le jeu choisit l’attaquant à chaque attaque. Avec un joueur fixe, le simulateur joue comme si tu le touchais à chaque fois que « Choose Spiker » apparaît et qu’il peut attaquer.',
    'Auto: el juego elige al rematador en cada ataque. Con un jugador fijo, el simulador juega como si lo tocaras cada vez que aparece «Choose Spiker» y él puede atacar.',
    'Auto: o jogo escolhe o atacante em cada ataque. Com um jogador fixo, o simulador joga como se você tocasse nele toda vez que “Choose Spiker” aparece e ele pode atacar.'],
  lead: ['Block führt an', 'Leads the block', 'Mène le contre', 'Dirige el bloqueo', 'Lidera o bloqueio'],
  leadD: ['Auto: Das Spiel nimmt den Spieler mit dem höchsten Block in der vorderen Reihe.', 'Auto: the game takes the player with the highest Block in the front row.', 'Auto : le jeu prend le joueur avec le plus haut Block au premier rang.',
    'Auto: el juego toma al jugador con más Block de la primera línea.', 'Auto: o jogo pega o jogador com o maior Block da linha de frente.'],
  always: ['immer {0}', 'always {0}', 'toujours {0}', 'siempre {0}', 'sempre {0}'], change: ['ändern', 'change', 'changer', 'cambiar', 'mudar']
};
HFH.peakChoice = function (api) {
  const {ch, short, esc, ROLE_COL} = api;
  const t = (k, v) => { const i = LANGS.indexOf(api.lang()); return TX[k][i < 0 ? 1 : i].replace('{0}', v); };
  // the starters and who comes in by the plan
  const onCourt = T => [...new Set([...Object.values((T && T.slots) || {}).filter(Boolean).map(p => +p.id), ...((T && T.subs) || []).filter(s => s.in && s.out).map(s => +s.in)])].filter(id => ch(id));
  const spikers = T => onCourt(T).filter(id => !['S', 'Li'].includes(ch(id).pos)), leaders = T => onCourt(T).filter(id => ch(id).pos !== 'Li');
  // the choice as long as he is still there
  const spiker = T => T && spikers(T).includes(+T.attackRest) ? +T.attackRest : null, leader = T => T && leaders(T).includes(+T.blockLead) ? +T.blockLead : null;
  // always this player (null: Auto). Single spikes planned in an old team (opening, finisher) would come before him, so they go
  const setSpiker = (T, id) => { T.attackRest = id ? +id : null; T.opening = []; T.finisher = null; T.attackPolicy = 'smart'; };
  const count = T => (spiker(T) ? 1 : 0) + (leader(T) ? 1 : 0);
  const pick = (key, label, ids, cur) => `<div class="sbp-pick ap-pick pk-chp" role="group" aria-label="${esc(label)}">
      <button type="button" class="sbp-o none${cur ? '' : ' on'}" data-choice="${key}" data-id="" aria-pressed="${!cur}"><span class="art sbp-art"></span><span class="sbp-nm">Auto</span></button>
      ${ids.map(id => { const c = ch(id), on = id === cur; return `<button type="button" class="sbp-o r-${c.rarity.toLowerCase()}${on ? ' on' : ''}" data-choice="${key}" data-id="${id}" aria-pressed="${on}" style="--rc:${ROLE_COL[c.pos]}"><span class="art sbp-art">${HFH.ART ? HFH.ART.half(c) : ''}</span><span class="sbp-nm">${esc(short(id))}</span><small>${c.pos}</small></button>`; }).join('')}
    </div>`;
  const html = T => `<div class="pk-choice" data-noi18n>
    <h3>Choose Spiker</h3><p class="hint basic">${esc(t('spikerD'))}</p>${pick('spiker', 'Choose Spiker', spikers(T), spiker(T))}
    <h3>${esc(t('lead'))}</h3><p class="hint basic">${esc(t('leadD'))}</p>${pick('lead', t('lead'), leaders(T), leader(T))}</div>`;
  // after(selector): the page redraws and puts the focus back on the picture that was tapped
  const bind = (w, T, after) => w.querySelectorAll('[data-choice]').forEach(b => b.addEventListener('click', () => {
    const id = +b.dataset.id || null; if (b.dataset.choice === 'spiker') setSpiker(T, id); else T.blockLead = id;
    after(`[data-choice="${b.dataset.choice}"][data-id="${b.dataset.id}"]`);
  }));
  // one line under the court, only when something is set; a tap opens the window
  const line = T => { const a = spiker(T), b = leader(T); if (!a && !b) return '';
    return `<button type="button" class="pk-ms-ch" id="sbChoice" data-noi18n aria-haspopup="dialog">🎯 ${[a && `Choose Spiker: <b>${esc(t('always', short(a)))}</b>`, b && `${esc(t('lead'))}: <b>${esc(t('always', short(b)))}</b>`].filter(Boolean).join(' · ')} <i>${esc(t('change'))}</i></button>`; };
  return {spikers, leaders, spiker, leader, setSpiker, count, html, bind, line};
};
HFH.peakChoice.TX = TX;
if (typeof module !== 'undefined' && module.exports) module.exports = HFH.peakChoice;
})(typeof window !== 'undefined' ? window : globalThis);
