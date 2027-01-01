/* Peak Challenge – the Match tab like the CC-Simulator's "Aufstellung" (12.11.2026): the court takes the full width and its height
 * follows the window (fitCourt of the CC-Simulator), the overlays grow with it; texts of the new windows. */
(function () {
'use strict';
const PHONE = () => window.innerWidth <= 860;
function fitCourt() {
  const app = document.getElementById('app'), f = document.querySelector('#court .bfield'), bar = f && f.querySelector('.gbar');
  if (!f || !bar) return;
  if (PHONE() || !app || app.dataset.tab !== 'pk-match') { f.classList.remove('fill'); f.style.removeProperty('--fitW'); f.style.removeProperty('--fitH'); return; }
  f.classList.add('fill');
  const W = f.parentElement.clientWidth;
  for (let i = 0; i < 2; i++) {
    const top = f.getBoundingClientRect().top + window.scrollY, avail = window.innerHeight - top - bar.offsetHeight - 14;
    const h = Math.round(Math.min(W / 1.55, Math.max(420, avail, W / 2.15)));
    f.style.setProperty('--fitH', h + 'px');
    f.style.setProperty('--zm', Math.min(1.7, Math.max(.78, h / 640)).toFixed(3));
    f.style.setProperty('--bz', Math.min(1.9, Math.max(.8, h * .148 / 80)).toFixed(3));
  }
}
let raf = 0;
const later = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(fitCourt); };
window.addEventListener('resize', later);
(function watch() {
  const v = document.getElementById('view'), app = document.getElementById('app');
  if (!v || !app) { setTimeout(watch, 100); return; }
  new MutationObserver(later).observe(v, {childList: true});
  new MutationObserver(later).observe(app, {attributes: true, attributeFilter: ['data-tab']});
  later();
})();
if (window.HFH && HFH.peakAdd) HFH.peakAdd({
  'Team-Rating ansehen': 'View Team Rating', 'Lineup Specialty ansehen': 'View Lineup Specialty', 'Gegner-Specialty ansehen': 'View opponent specialty',
  'Gegner-Specialty': 'Opponent specialty', 'Herausforderer-Specialty': 'Challenger specialty', 'Match starten': 'Start match',
  'Die sechs Werte jedes Spielers zählen wie im Spiel, der Rest ist geschätzt. Schneller Sieg ab 115 % des Gegner-Ratings.': 'Each player’s six stats count as in the game, the rest is estimated. Quick win from 115 % of the opponent’s rating.',
  'Ab 4 Startern mit demselben Tag (Receive ab 5, der Libero zählt mit). Kontert sie die des Gegners, steigt die Stärke aller Aktionen um 15/20/25 %.': 'From 4 starters with the same tag (Receive from 5, the libero counts). If it counters the opponent’s, all actions get 15/20/25 % stronger.',
  'Teamcode': 'Team code', 'Teamcode zum Kopieren und Weiterleiten': 'Team code to copy and forward', 'Team herunterladen': 'Download team', 'Bild der Aufstellung mit Gewinnchance kopieren': 'Copy an image of the lineup with its win chance', 'Quick share: Bild der Aufstellung mit Gewinnchance kopieren': 'Quick share: copy an image of the lineup with its win chance',
  'Du': 'You', 'Sieg': 'Win', 'Niederlage': 'Loss', 'Noch ein Match': 'One more match', 'Aktiv': 'Active', 'Fehler in der Simulation': 'Error in the simulation'
}, [], {
  'View Team Rating': ['Voir la valeur d’équipe', 'Ver valor del equipo', 'Ver avaliação do time'], 'Start match': ['Lancer le match', 'Empezar partido', 'Iniciar partida'],
  'Opponent specialty': ['Specialty adverse', 'Specialty del rival', 'Specialty do adversário'], 'Challenger specialty': ['Specialty du challenger', 'Specialty del retador', 'Specialty do desafiante'],
  'Download team': ['Télécharger l’équipe', 'Descargar equipo', 'Baixar time'],
  'Team code': ['Code d’équipe', 'Código de equipo', 'Código do time'],
  'Team code to copy and forward': ['Code d’équipe à copier et à transmettre', 'Código de equipo para copiar y reenviar', 'Código do time para copiar e encaminhar'],
  'Copy an image of the lineup with its win chance': ['Copier une image de la composition avec ses chances de victoire', 'Copiar una imagen de la alineación con su probabilidad de victoria', 'Copiar uma imagem da escalação com a chance de vitória'],
  'Quick share: copy an image of the lineup with its win chance': ['Quick share : copier une image de la composition avec ses chances de victoire', 'Quick share: copiar una imagen de la alineación con su probabilidad de victoria', 'Quick share: copiar uma imagem da escalação com a chance de vitória'],
  'You': ['Toi', 'Tú', 'Você'], 'Win': ['Victoire', 'Victoria', 'Vitória'], 'Loss': ['Défaite', 'Derrota', 'Derrota'], 'One more match': ['Encore un match', 'Otro partido', 'Mais uma partida'],
  'Each player’s six stats count as in the game, the rest is estimated. Quick win from 115 % of the opponent’s rating.': ['Les six valeurs de chaque joueur comptent comme dans le jeu, le reste est estimé. Victoire rapide dès 115 % de la valeur adverse.', 'Los seis valores de cada jugador cuentan como en el juego, el resto es estimado. Victoria rápida desde el 115 % del valor del rival.', 'Os seis valores de cada jogador contam como no jogo, o resto é estimado. Vitória rápida a partir de 115 % da avaliação do adversário.']
}, []);
})();
