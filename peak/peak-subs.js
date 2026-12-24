/* Peak Challenge – the substitution settings like the game (12.11.2026): the bar above "Wechsel" with the game's icons
 * (Server Pre-Setting, Switch Libero, Auto Switch ON/OFF from Bundle/language/<lang>/ui/teamlineup.ab: UI_System__TeamLineup_16,
 * _282, _174, _175; each language has its own picture with the label), their styles and the texts of the two windows. */
(function () {
  'use strict';
  const ART_CSS = ":root {--pk-sp-serve:url(/cc/img/x/c3f23a8188c1.webp);--pk-sp-li:url(/cc/img/x/bb1f84db45fa.webp);--pk-sp-auton:url(/cc/img/x/a1eff4cf9edb.webp);--pk-sp-autooff:url(/cc/img/x/e4e9e2ff25bf.webp);}\nhtml[lang=\"en\"] {--pk-sp-serve:url(/cc/img/x/edc1b3b64e45.webp);--pk-sp-li:url(/cc/img/x/41c504955933.webp);--pk-sp-auton:url(/cc/img/x/4c333431e8b7.webp);--pk-sp-autooff:url(/cc/img/x/4cb1278f9cbe.webp);}\nhtml[lang=\"es\"] {--pk-sp-serve:url(/cc/img/x/9a7a384ca074.webp);--pk-sp-li:url(/cc/img/x/a14b1412100d.webp);--pk-sp-auton:url(/cc/img/x/6e1c1ae8234f.webp);--pk-sp-autooff:url(/cc/img/x/f9a28c145ae3.webp);}\nhtml[lang=\"fr\"] {--pk-sp-serve:url(/cc/img/x/7766acb19231.webp);--pk-sp-li:url(/cc/img/x/7b98d4808d8d.webp);--pk-sp-auton:url(/cc/img/x/ae75d4f4cb8c.webp);--pk-sp-autooff:url(/cc/img/x/d4369161f490.webp);}\nhtml[lang=\"pt\"] {--pk-sp-serve:url(/cc/img/x/ba95deaece6d.webp);--pk-sp-li:url(/cc/img/x/d98425235613.webp);--pk-sp-auton:url(/cc/img/x/6d32a219793e.webp);--pk-sp-autooff:url(/cc/img/x/5881fe21782d.webp);}";
  // ---- styles: the substitution bar with the game's icons (they carry their label in each language)
  const CSS = `
.pk-sp { gap: 0; padding: 8px 4px 6px; }
.pk-sp .sp-b { width: auto; min-width: 112px; padding: 0 8px; gap: 0; justify-content: flex-start; }
.pk-spi { display: block; width: 116px; height: 86px; background: center / contain no-repeat; filter: drop-shadow(0 2px 3px rgba(0, 0, 0, .45)); transition: transform .12s; }
.pk-spi-serve { background-image: var(--pk-sp-serve); }
.pk-spi-li { background-image: var(--pk-sp-li); }
.pk-spi-auto { background-image: var(--pk-sp-autooff); }
.pk-spi-auto.on { background-image: var(--pk-sp-auton); }
.pk-sp .sp-b:hover .pk-spi { transform: scale(1.05); }
.pk-sp .sp-tag { top: 0; right: 6px; }
.pk-sp .sp-plan .sp-ic { margin-top: 6px; }
.pk-sp .sp-plan .sp-l { margin-top: 6px; }
.gw-serve .sv-col h3, .gw-libero .lw-t { text-transform: none; }
.gw-serve .gw-body, .gw-libero .gw-body { background: #f4f5f7; color: #23242a; }
@container (max-width: 560px) { .pk-spi { width: 84px; height: 64px; } .pk-sp .sp-b { min-width: 84px; padding: 0 2px; } }
`;
  const st = document.createElement('style'); st.id = 'peak-subs-css'; st.textContent = ART_CSS + '\n' + CSS; document.head.appendChild(st);

  // ---- texts: German → English, then English → [French, Spanish, Portuguese] (the game's own words where it has them)
  if (!window.HFH || !HFH.peakAdd) return;
  HFH.peakAdd({
    'Aufschlag-Voreinstellung': 'Server Pre-Setting', 'Libero wechseln': 'Switch Libero', 'Auswechslungseinstellungen': 'Substitution Settings',
    '*Startspieler mit schwachem Aufschlag tauschen beim Aufschlag mit einem starken Aufschläger von der Bank. Beide müssen dieselbe Position spielen.':
      '*Switch starter players with weaker serving abilities with bench players with strong serving skills during service. Both must play the same position.',
    'Startspieler': 'Starter Players', 'Bankspieler': 'Bench Players', 'Zurücksetzen': 'Reset', 'Auto': 'Auto',
    'Noch keine Spieler auf dem Feld.': 'No players on the court yet.', 'Keine Spieler auf der Bank.': 'No players on the bench.',
    'schlägt für': 'serves for', 'auf und geht bei der nächsten Rotation zurück auf die Bank.': 'and goes back to the bench at the next rotation.',
    'Kein Aufschlagspezialist gesetzt.': 'No pinch server set.', 'Beide müssen dieselbe Position spielen': 'Both must play the same position',
    'Kein besserer Aufschläger derselben Position auf der Bank': 'No better server of the same position on the bench', 'Aufschlagspezialist gesetzt': 'Pinch server set',
    'Position für den Libero': 'Preset Sub Position', 'Der Libero kann nur Spieler der hinteren Reihe ersetzen.': 'Libero can be subbed in from the bench, but can only replace back row players.',
    'Keine Option an: Der Libero spielt nicht.': 'No option on: the libero does not play.', 'Noch kein Libero aufgestellt.': 'No libero set yet.',
    'Erst die andere Option ausschalten': 'Switch the other option off first', 'Der Libero tauscht nur mit einer Position': 'The libero only swaps with one position',
    'Auto-Wechsel an': 'Auto Switch on', 'Auto-Wechsel aus': 'Auto Switch off', 'Unter 30 % Ausdauer kommt ein Spieler derselben Position von der Bank': 'Below 30 % stamina a player of the same position comes from the bench',
    'Aufschlag': 'Serve', 'Aufschlag-Voreinstellung gestrichen': 'Server Pre-Setting removed',
    'Verteidigung: kein Wechsel-Plan, nur Libero-Tausch und Aufschlag-Voreinstellung.': 'Defense: no substitution plan, only the libero swap and the Server Pre-Setting.',
    'Verteidigung · Libero und Aufschlag': 'Defense · libero and serve',
    'Verteidigung: Dein Team wird als gespeicherte Verteidigung aufgestellt. Wie im Spiel gibt es keinen Wechsel-Plan; der Auto-Wechsel bleibt, wie du ihn eingestellt hast. Der Coach probiert andere Spieler auf jeder Position, für welche Position der Libero einspringt und die Aufschlag-Voreinstellung, gegen die Top 5 Angriffsteams mit ihren Wechseln.':
      'Defense: your team is set up as the saved defense. As in the game there is no substitution plan; Auto Switch stays as you set it. The coach tries other players on every position, which position the libero stands in for and the Server Pre-Setting, against the top 5 attack teams with their substitutions.',
    'Angriff: Dein Team fordert heraus und darf wechseln, höchstens 4 Mal. Der Coach probiert andere Spieler auf jeder Position, für welche Position der Libero einspringt, einen Wechsel-Plan mit bis zu 4 Wechseln (wer raus, wer rein, nach welchem Ballwechsel) und die Aufschlag-Voreinstellung.':
      'Attack: your team challenges and may substitute, at most 4 times. The coach tries other players on every position, which position the libero stands in for, a sub plan with up to 4 substitutions (who goes out, who comes in, after which rally) and the Server Pre-Setting.'
  }, [
    [/^Option (\d)$/, (m, a) => `Option ${a}`],
    [/^Hintere Reihe (\w+)$/, (m, a) => `Sub Back Row ${a}`],
    [/^Libero für die hintere Reihe (\w+)$/, (m, a) => `Libero for the back row ${a}`]
  ], {
    'Server Pre-Setting': ['Préréglages du serveur', 'Preajuste del sacador', 'Pré-config. do Sacador'], 'Switch Libero': ['Changer le libéro', 'Cambiar líbero', 'Trocar o Líbero'],
    'Substitution Settings': ['Réglages des remplacements', 'Ajustes de cambios', 'Configurações de substituição'],
    '*Switch starter players with weaker serving abilities with bench players with strong serving skills during service. Both must play the same position.': [
      '*Au service, échange un titulaire au service faible contre un remplaçant au service fort. Les deux doivent jouer au même poste.',
      '*En el saque, cambia a un titular con saque débil por un suplente con saque fuerte. Ambos deben jugar en la misma posición.',
      '*No saque, troque um titular com saque fraco por um reserva com saque forte. Os dois precisam jogar na mesma posição.'],
    'Starter Players': ['Titulaires', 'Titulares', 'Titulares'], 'Bench Players': ['Remplaçants', 'Suplentes', 'Reservas'], 'Reset': ['Réinitialiser', 'Restablecer', 'Redefinir'], 'Auto': ['Auto', 'Auto', 'Auto'],
    'No players on the court yet.': ['Pas encore de joueurs sur le terrain.', 'Aún no hay jugadores en la pista.', 'Ainda não há jogadores em quadra.'],
    'No players on the bench.': ['Aucun joueur sur le banc.', 'No hay jugadores en el banquillo.', 'Não há jogadores no banco.'],
    'serves for': ['sert pour', 'saca por', 'saca por'], 'and goes back to the bench at the next rotation.': ['et retourne sur le banc à la rotation suivante.', 'y vuelve al banquillo en la siguiente rotación.', 'e volta ao banco na próxima rotação.'],
    'No pinch server set.': ['Aucun serveur remplaçant défini.', 'Ningún sacador suplente fijado.', 'Nenhum sacador reserva definido.'],
    'Both must play the same position': ['Les deux doivent jouer au même poste', 'Ambos deben jugar en la misma posición', 'Os dois precisam jogar na mesma posição'],
    'No better server of the same position on the bench': ['Aucun meilleur serveur du même poste sur le banc', 'Ningún mejor sacador de la misma posición en el banquillo', 'Nenhum sacador melhor da mesma posição no banco'],
    'Pinch server set': ['Serveur remplaçant défini', 'Sacador suplente fijado', 'Sacador reserva definido'],
    'Preset Sub Position': ['Poste de remplacement prédéfini', 'Posición de cambio predefinida', 'Posição de troca predefinida'],
    'Libero can be subbed in from the bench, but can only replace back row players.': ['Le libéro peut entrer depuis le banc, mais ne remplace que des joueurs de la ligne arrière.', 'El líbero puede entrar desde el banquillo, pero solo sustituye a jugadores de la zona de zaga.', 'O líbero pode entrar do banco, mas só substitui jogadores da linha de trás.'],
    'No option on: the libero does not play.': ['Aucune option activée : le libéro ne joue pas.', 'Ninguna opción activada: el líbero no juega.', 'Nenhuma opção ligada: o líbero não joga.'],
    'No libero set yet.': ['Pas encore de libéro.', 'Aún no hay líbero.', 'Ainda sem líbero.'],
    'Switch the other option off first': ['Désactive d’abord l’autre option', 'Primero desactiva la otra opción', 'Primeiro desligue a outra opção'],
    'The libero only swaps with one position': ['Le libéro ne remplace qu’un seul poste', 'El líbero solo cambia con una posición', 'O líbero só troca com uma posição'],
    'Auto Switch on': ['Remplacement auto activé', 'Cambio auto. activado', 'Troca Auto. ligada'], 'Auto Switch off': ['Remplacement auto désactivé', 'Cambio auto. desactivado', 'Troca Auto. desligada'],
    'Below 30 % stamina a player of the same position comes from the bench': ['Sous 30 % d’endurance, un joueur du même poste entre depuis le banc', 'Por debajo del 30 % de resistencia entra un jugador de la misma posición desde el banquillo', 'Abaixo de 30 % de resistência entra um jogador da mesma posição do banco'],
    'Serve': ['Service', 'Saque', 'Saque'], 'Server Pre-Setting removed': ['Préréglage du serveur supprimé', 'Preajuste del sacador eliminado', 'Pré-config. do sacador removida'],
    'Defense: no substitution plan, only the libero swap and the Server Pre-Setting.': ['Défense : pas de plan de remplacements, seulement l’échange du libéro et le préréglage du serveur.', 'Defensa: sin plan de cambios, solo el cambio de líbero y el preajuste del sacador.', 'Defesa: sem plano de substituições, só a troca do líbero e a pré-config. do sacador.'],
    'Defense · libero and serve': ['Défense · libéro et service', 'Defensa · líbero y saque', 'Defesa · líbero e saque'],
    'Defense: your team is set up as the saved defense. As in the game there is no substitution plan; Auto Switch stays as you set it. The coach tries other players on every position, which position the libero stands in for and the Server Pre-Setting, against the top 5 attack teams with their substitutions.': [
      'Défense : ton équipe est placée comme défense enregistrée. Comme dans le jeu, il n’y a pas de plan de remplacements ; le remplacement auto reste comme tu l’as réglé. Le coach essaie d’autres joueurs à chaque poste, le poste que remplace le libéro et le préréglage du serveur, contre les 5 meilleures équipes d’attaque avec leurs remplacements.',
      'Defensa: tu equipo se coloca como defensa guardada. Como en el juego no hay plan de cambios; el cambio automático queda como lo ajustaste. El coach prueba otros jugadores en cada posición, qué posición cubre el líbero y el preajuste del sacador, contra los 5 mejores equipos de ataque con sus cambios.',
      'Defesa: seu time é montado como defesa salva. Como no jogo não há plano de substituições; a troca automática fica como você ajustou. O coach testa outros jogadores em cada posição, qual posição o líbero cobre e a pré-config. do sacador, contra os 5 melhores times de ataque com suas substituições.'],
    'Attack: your team challenges and may substitute, at most 4 times. The coach tries other players on every position, which position the libero stands in for, a sub plan with up to 4 substitutions (who goes out, who comes in, after which rally) and the Server Pre-Setting.': [
      'Attaque : ton équipe défie et peut remplacer, au plus 4 fois. Le coach essaie d’autres joueurs à chaque poste, le poste que remplace le libéro, un plan avec jusqu’à 4 remplacements (qui sort, qui entre, après quel échange) et le préréglage du serveur.',
      'Ataque: tu equipo desafía y puede hacer cambios, como máximo 4. El coach prueba otros jugadores en cada posición, qué posición cubre el líbero, un plan con hasta 4 cambios (quién sale, quién entra, tras qué rally) y el preajuste del sacador.',
      'Ataque: seu time desafia e pode substituir, no máximo 4 vezes. O coach testa outros jogadores em cada posição, qual posição o líbero cobre, um plano com até 4 substituições (quem sai, quem entra, após qual rally) e a pré-config. do sacador.']
  }, [
    [/^Option (\d)$/, 'Option $1', 'Opción $1', 'Opção $1'],
    [/^Sub Back Row (\w+)$/, 'Remplacer $1 arrière', 'Cambiar $1 de zaga', 'Trocar $1 de trás'],
    [/^Libero for the back row (\w+)$/, 'Libéro pour $1 arrière', 'Líbero por $1 de zaga', 'Líbero por $1 de trás']
  ]);
})();
