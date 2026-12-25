/* Peak Challenge – playable match (12.11.2026): the CC-Simulator's match view (play.js) on the Peak engine: your team
 * against the opponent's saved lineup (HFH.PvP.runG in peak-pvpg.js), one set to 5 points, no clock.
 * Below the CC-Simulator's original header.
 * HFH Simulator – playable Club Contest match (court view, decisions, animations).
 * 4.40 (test, 02.11.2026): built after the match screen of the game. The court is seen at a slant with our team on the left,
 * the game's round buttons (buffs at the top left, auto and exit at the top right) are drawn after screenshots from the game, a score
 * board sits at the top, our six players are a strip at the bottom (picture, stamina, buffs), one line says exactly what happens
 * with its value, a log can be opened, and the result shows the average value of every action per player. */
(function () {
'use strict';
const HFH = window.HFH;
const PLAY = HFH.PKPLAY = {};
const LOC = () => HFH.LOC ? HFH.LOC() : 'de-DE';
const NFS = {}; const nf = () => NFS[LOC()] || (NFS[LOC()] = new Intl.NumberFormat(LOC()));
const fmt = v => nf().format(Math.round(v));
const CFS = {}; const cfmt = v => (CFS[LOC()] || (CFS[LOC()] = new Intl.NumberFormat(LOC(), {notation: 'compact', maximumSignificantDigits: 3}))).format(Math.round(v));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const clone = o => JSON.parse(JSON.stringify(o));
const sleep = ms => new Promise(r => setTimeout(r, ms));
// 3D: the steps of a rally wait on the 3D world's clock (it stands still in a decision and runs slow in the game's slow motion),
// so ball, motions and the page's own steps stay together (11.11.2026); without 3D on real time as before
const vsleep = ms => typeof M !== 'undefined' && M && M.r3 && M.r3.wait ? M.r3.wait(ms) : sleep(ms);
// position colours as on hfh-builder (same as in the line-up)
const ROLE_COL = {S: '#3f9f48', WS: '#25a9c6', MB: '#d03a38', OP: '#a64cac', Li: '#e59a2f'};
const TYPE_DE = {serve: 'Aufschlag', receive: 'Annahme', set: 'Zuspiel', spike: 'Angriff', block: 'Block', save: 'Save', dump: 'Setter Dump'};
const KIND_DE = {serve: 'Aufschlag', attack: 'Angriff', block: 'Block'};
const KINDS = ['serve', 'receive', 'set', 'spike', 'dump', 'block', 'save'];
const LS = 'hfh-peak-play-v1';
const store = {get(k, d) { try { const v = localStorage.getItem(LS + ':' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(LS + ':' + k, JSON.stringify(v)); } catch (e) {} }};

// ---------------------------------------------------------------- texts of the new parts (the rest goes through the page's translator)
const TX = {
  de: {us: 'Dein Team', glbHint: 'Die Modelle aus deinen Ganzkörperbildern (TRELLIS, ohne das, was sie in der Hand halten), mit Skelett: Arme, Beine und Rücken bewegen sich bei jeder Aktion wie bei den gebauten Figuren. Ohne Haken spielen die gebauten Figuren.', opp: 'Gegner', countdown: 'Countdown', rally: n => `Rallye ${n}`, morale: n => `Team Morale ${n}`, awake: n => n == null ? 'Awakening' : `Awakening · noch ${n}`,
    buffs: 'Buffs', menu: 'Menü', subs: 'Wechsel', log: 'Verlauf', logEmpty: 'Noch keine Aktion.', manual: 'Manuell', modeTip: 'Manuell → Auto x1 → Auto x1,2 → Manuell',
    toastManual: 'Manuell: du entscheidest selbst', toastAuto: v => `Auto-Spiel x${v}`,
    v: {serve: 'schlägt auf', receive: 'nimmt an', set: 'spielt zu', spike: 'greift an', dump: 'spielt einen Setter Dump', block: 'führt den Block an', save: 'rettet den Ball'},
    fol: a => `${a} springt mit`, fols: a => `${a} springen mit`, and: ' und ',
    o: {serve: 'Gegner schlägt auf', receive: 'Gegner nimmt an', set: 'Gegner spielt zu', spike: 'Gegner greift an', free: 'Gegner spielt einen freien Ball', block: 'Gegner blockt', save: 'Gegner rettet den Ball', dump: 'Gegner spielt einen Setter Dump'},
    res: {kill: 'Blockpunkt!', touch: 'Block berührt, wir nehmen an', thru: 'Durch den Block, der Ball ist unten', back: 'Geblockt, der Gegner rettet den Ball: wir greifen an', miss: 'Am Block vorbei', recBad: 'Annahme misslungen'},
    pt: (a, b) => `Punkt für dich · ${a}:${b}`, ptx: (a, b) => `Punkt für den Gegner · ${a}:${b}`, sub: (a, b) => `Wechsel: ${a} kommt für ${b}`, awaken: 'Team Morale Awakening!',
    awTeam: p => `Alle Teamwerte +${p} %`, crit: 'kritisch', noSkill: 'ohne Skill', banWin: 'PUNKT!', banLose: 'Punkt für den Gegner', banAwake: 'TEAM MORALE AWAKENING',
    ask: {serve: 'Aufschlag', attack: 'Angreifer wählen', block: 'Blocker wählen'}, exp: 'erwartet',
    sdir: {left: 'Links', center: 'Mitte', right: 'Rechts'}, sTime: 'Timing', sHint: 'Tippe auf Aufschlag, wenn der Ball über PERFECT läuft (× 1,2). Auf BAD daneben × 0,8, auf NORMAL × 1. Leertaste geht auch.', casting: 'Casting', castUlt: 'Casting Ultimate',
    menuT: 'Pause', resume: 'Weiterspielen', restart: 'Neu starten', result: 'Zwischenstand', settings: 'Einstellungen', leave: 'Verlassen',
    confT: 'Bestätigung', confTxt: 'Wenn du das Match verlässt, verfallen alle Belohnungen. Willst du das Match verlassen oder neu starten?', restartB: 'Neu starten', exitB: 'Match verlassen', leaveB: 'Match verlassen', close: 'Schließen',
    end: 'Match beendet', stopped: 'Zwischenstand', score: 'CC-Score', points: 'Punkte', rallies: 'Rallyes', best: 'Stärkste Aktion', moraleTot: n => `Team Morale gesamt · ${n} Awakenings`,
    avgH: 'Ø-Wert pro Aktion', avgHint: 'Durchschnitt aller Aktionen dieser Art im ganzen Match, darunter der höchste (▲) und der niedrigste Wert (▼) und wie oft. Spieler antippen zeigt die Skills.',
    player: 'Spieler', share: 'Anteil', again: 'Nochmal', back: 'Zur Aufstellung',
    cols: {serve: 'Aufschlag', receive: 'Annahme', set: 'Zuspiel', spike: 'Angriff', dump: 'Dump', block: 'Block', save: 'Save'},
    max: 'höchster', min: 'niedrigster', critN: n => `${n}× kritisch`, total: 'Stärke gesamt', tempo: 'Tempo', tempoHint: 'Der Knopf oben rechts schaltet Manuell → Auto x1 → Auto x1,2. Hier geht auch langsamer oder schneller.',
    rotate: 'Quer halten zeigt das Feld größer.', stamina: 'Ausdauer', instant: 'Sofort', step: 'Schritt', next: 'Nächste Aktion', nextTip: 'Nächste Aktion (Leertaste oder →)'},
  en: {us: 'Your team', glbHint: 'The models from your full-body pictures (TRELLIS, without what they hold), with a skeleton: arms, legs and back move with every action like the built figures. Without the tick the built figures play.', opp: 'Opponent', countdown: 'Countdown', rally: n => `Rally ${n}`, morale: n => `Team Morale ${n}`, awake: n => n == null ? 'Awakening' : `Awakening · ${n} left`,
    buffs: 'Buffs', menu: 'Menu', subs: 'Substitute', log: 'Log', logEmpty: 'No action yet.', manual: 'Manual', modeTip: 'Manual → Auto x1 → Auto x1.2 → Manual',
    toastManual: 'Manual: you decide', toastAuto: v => `Auto play x${v}`,
    v: {serve: 'serves', receive: 'receives', set: 'sets', spike: 'spikes', dump: 'plays a setter dump', block: 'leads the block', save: 'saves the ball'},
    fol: a => `${a} jumps along`, fols: a => `${a} jump along`, and: ' and ',
    o: {serve: 'Opponent serves', receive: 'Opponent receives', set: 'Opponent sets', spike: 'Opponent spikes', free: 'Opponent plays a free ball', block: 'Opponent blocks', save: 'Opponent saves the ball', dump: 'Opponent plays a setter dump'},
    res: {kill: 'Block point!', touch: 'Block touch, we receive', thru: 'Through the block, the ball is down', back: 'Blocked, the opponent saves the ball: we attack', miss: 'Past the block', recBad: 'Receive failed'},
    pt: (a, b) => `Your point · ${a}:${b}`, ptx: (a, b) => `Opponent's point · ${a}:${b}`, sub: (a, b) => `Sub: ${a} comes in for ${b}`, awaken: 'Team Morale Awakening!',
    awTeam: p => `All Team Stat +${p}%`, crit: 'critical', noSkill: 'no skill', banWin: 'POINT!', banLose: 'Opponent scores', banAwake: 'TEAM MORALE AWAKENING',
    ask: {serve: 'Serve', attack: 'Choose spiker', block: 'Choose blocker'}, exp: 'expected',
    sdir: {left: 'Left', center: 'Center', right: 'Right'}, sTime: 'Timing', sHint: 'Tap Serve while the ball runs over PERFECT (× 1.2). On BAD next to it × 0.8, on NORMAL × 1. The space bar works too.', casting: 'Casting', castUlt: 'Casting Ultimate',
    menuT: 'Pause', resume: 'Continue', restart: 'Restart', result: 'Current result', settings: 'Settings', leave: 'Leave',
    confT: 'Confirmation', confTxt: 'Exiting the match will forfeit all rewards. Would you like to exit or restart the match?', restartB: 'Restart', exitB: 'Exit Match', leaveB: 'Leave match', close: 'Close',
    end: 'Match over', stopped: 'Current result', score: 'CC score', points: 'Points', rallies: 'Rallies', best: 'Strongest action', moraleTot: n => `Team Morale in total · ${n} awakenings`,
    avgH: 'Average value per action', avgHint: 'Average of all actions of this kind over the whole match, below it the highest (▲) and lowest value (▼) and how often. Tap a player for the skills.',
    player: 'Player', share: 'Share', again: 'Play again', back: 'Back to the lineup',
    cols: {serve: 'Serve', receive: 'Receive', set: 'Set', spike: 'Spike', dump: 'Dump', block: 'Block', save: 'Save'},
    max: 'highest', min: 'lowest', critN: n => `${n}× critical`, total: 'Total power', tempo: 'Speed', tempoHint: 'The button at the top right switches Manual → Auto x1 → Auto x1.2. Slower or faster speeds are here.',
    rotate: 'Turn the phone sideways for a bigger court.', stamina: 'Stamina', instant: 'Instant', step: 'Step', next: 'Next action', nextTip: 'Next action (Space or →)'},
  fr: {us: 'Ton équipe', glbHint: 'Les modèles tirés de tes images en pied (TRELLIS, sans ce qu’ils tiennent), avec un squelette : bras, jambes et dos bougent à chaque action comme les figurines construites. Sans la coche, ce sont les figurines construites qui jouent.', opp: 'Adversaire', countdown: 'Compte à rebours', rally: n => `Échange ${n}`, morale: n => `Team Morale ${n}`, awake: n => n == null ? 'Awakening' : `Awakening · encore ${n}`,
    buffs: 'Buffs', menu: 'Menu', subs: 'Remplacements', log: 'Historique', logEmpty: 'Aucune action pour l’instant.', manual: 'Manuel', modeTip: 'Manuel → Auto x1 → Auto x1,2 → Manuel',
    toastManual: 'Manuel : tu décides', toastAuto: v => `Jeu auto x${v}`,
    v: {serve: 'sert', receive: 'réceptionne', set: 'fait la passe', spike: 'attaque', dump: 'fait un setter dump', block: 'mène le contre', save: 'sauve le ballon'},
    fol: a => `${a} saute avec`, fols: a => `${a} sautent avec`, and: ' et ',
    o: {serve: 'L’adversaire sert', receive: 'L’adversaire réceptionne', set: 'L’adversaire fait la passe', spike: 'L’adversaire attaque', free: 'L’adversaire renvoie une balle facile', block: 'L’adversaire contre', save: 'L’adversaire sauve le ballon', dump: 'L’adversaire fait un setter dump'},
    res: {kill: 'Point de contre !', touch: 'Contre touché, on réceptionne', thru: 'À travers le contre, le ballon est au sol', back: 'Contré, l’adversaire sauve le ballon : à nous d’attaquer', miss: 'Le contre est passé', recBad: 'Réception ratée'},
    pt: (a, b) => `Point pour toi · ${a}:${b}`, ptx: (a, b) => `Point pour l’adversaire · ${a}:${b}`, sub: (a, b) => `Remplacement : ${a} entre pour ${b}`, awaken: 'Team Morale Awakening !',
    awTeam: p => `Toutes les stats de l’équipe +${p} %`, crit: 'critique', noSkill: 'sans compétence', banWin: 'POINT !', banLose: 'Point pour l’adversaire', banAwake: 'TEAM MORALE AWAKENING',
    ask: {serve: 'Service', attack: 'Choisis l’attaquant', block: 'Choisis le contre'}, exp: 'attendu',
    sdir: {left: 'Gauche', center: 'Centre', right: 'Droite'}, sTime: 'Timing', sHint: 'Touche Service quand la balle passe sur PERFECT (× 1,2). Sur BAD juste à côté × 0,8, sur NORMAL × 1. La barre d’espace marche aussi.', casting: 'Casting', castUlt: 'Casting Ultimate',
    menuT: 'Pause', resume: 'Continuer', restart: 'Recommencer', result: 'Résultat actuel', settings: 'Réglages', leave: 'Quitter',
    confT: 'Confirmation', confTxt: 'Quitter le match fait perdre toutes les récompenses. Veux-tu quitter ou recommencer le match ?', restartB: 'Recommencer', exitB: 'Quitter le match', leaveB: 'Quitter le match', close: 'Fermer',
    end: 'Match terminé', stopped: 'Résultat actuel', score: 'Score CC', points: 'Points', rallies: 'Échanges', best: 'Action la plus forte', moraleTot: n => `Team Morale au total · ${n} awakenings`,
    avgH: 'Valeur moyenne par action', avgHint: 'Moyenne de toutes les actions de ce type sur tout le match, en dessous la valeur la plus haute (▲), la plus basse (▼) et combien de fois. Touche un joueur pour voir les compétences.',
    player: 'Joueur', share: 'Part', again: 'Rejouer', back: 'Retour à la composition',
    cols: {serve: 'Service', receive: 'Réception', set: 'Passe', spike: 'Attaque', dump: 'Dump', block: 'Contre', save: 'Sauvetage'},
    max: 'max.', min: 'min.', critN: n => `${n}× critique`, total: 'Puissance totale', tempo: 'Vitesse', tempoHint: 'Le bouton en haut à droite passe de Manuel → Auto x1 → Auto x1,2. Ici, plus lent ou plus rapide.',
    rotate: 'Tourne le téléphone pour un terrain plus grand.', stamina: 'Endurance', instant: 'Instantané', step: 'Pas à pas', next: 'Action suivante', nextTip: 'Action suivante (Espace ou →)'},
  es: {us: 'Tu equipo', glbHint: 'Los modelos de tus imágenes de cuerpo entero (TRELLIS, sin lo que sostienen), con esqueleto: brazos, piernas y espalda se mueven en cada acción como las figuras construidas. Sin la marca juegan las figuras construidas.', opp: 'Rival', countdown: 'Cuenta atrás', rally: n => `Rally ${n}`, morale: n => `Team Morale ${n}`, awake: n => n == null ? 'Awakening' : `Awakening · quedan ${n}`,
    buffs: 'Buffs', menu: 'Menú', subs: 'Cambios', log: 'Historial', logEmpty: 'Aún ninguna acción.', manual: 'Manual', modeTip: 'Manual → Auto x1 → Auto x1,2 → Manual',
    toastManual: 'Manual: decides tú', toastAuto: v => `Juego auto x${v}`,
    v: {serve: 'saca', receive: 'recibe', set: 'coloca', spike: 'remata', dump: 'hace un setter dump', block: 'dirige el bloqueo', save: 'salva el balón'},
    fol: a => `${a} salta también`, fols: a => `${a} saltan también`, and: ' y ',
    o: {serve: 'El rival saca', receive: 'El rival recibe', set: 'El rival coloca', spike: 'El rival remata', free: 'El rival devuelve un balón fácil', block: 'El rival bloquea', save: 'El rival salva el balón', dump: 'El rival hace un setter dump'},
    res: {kill: '¡Punto de bloqueo!', touch: 'Bloqueo tocado, recibimos', thru: 'Atraviesa el bloqueo, el balón cae', back: 'Bloqueado, el rival salva el balón: atacamos nosotros', miss: 'Pasó el bloqueo', recBad: 'Recepción fallida'},
    pt: (a, b) => `Punto para ti · ${a}:${b}`, ptx: (a, b) => `Punto del rival · ${a}:${b}`, sub: (a, b) => `Cambio: entra ${a} por ${b}`, awaken: '¡Team Morale Awakening!',
    awTeam: p => `Todas las stats del equipo +${p} %`, crit: 'crítico', noSkill: 'sin habilidad', banWin: '¡PUNTO!', banLose: 'Punto del rival', banAwake: 'TEAM MORALE AWAKENING',
    ask: {serve: 'Saque', attack: 'Elige rematador', block: 'Elige bloqueador'}, exp: 'esperado',
    sdir: {left: 'Izquierda', center: 'Centro', right: 'Derecha'}, sTime: 'Timing', sHint: 'Toca Saque cuando la pelota pase por PERFECT (× 1,2). En BAD justo al lado × 0,8, en NORMAL × 1. La barra espaciadora también sirve.', casting: 'Casting', castUlt: 'Casting Ultimate',
    menuT: 'Pausa', resume: 'Seguir', restart: 'Reiniciar', result: 'Resultado actual', settings: 'Ajustes', leave: 'Salir',
    confT: 'Confirmación', confTxt: 'Salir del partido hace perder todas las recompensas. ¿Quieres salir o reiniciar el partido?', restartB: 'Reiniciar', exitB: 'Salir del partido', leaveB: 'Salir del partido', close: 'Cerrar',
    end: 'Partido terminado', stopped: 'Resultado actual', score: 'Puntuación CC', points: 'Puntos', rallies: 'Rallies', best: 'Acción más fuerte', moraleTot: n => `Team Morale en total · ${n} awakenings`,
    avgH: 'Valor medio por acción', avgHint: 'Media de todas las acciones de este tipo en todo el partido, debajo el valor más alto (▲), el más bajo (▼) y cuántas veces. Toca un jugador para ver las habilidades.',
    player: 'Jugador', share: 'Parte', again: 'Otra vez', back: 'Volver a la alineación',
    cols: {serve: 'Saque', receive: 'Recepción', set: 'Colocación', spike: 'Remate', dump: 'Dump', block: 'Bloqueo', save: 'Salvamento'},
    max: 'máx.', min: 'mín.', critN: n => `${n}× crítico`, total: 'Potencia total', tempo: 'Velocidad', tempoHint: 'El botón de arriba a la derecha cambia Manual → Auto x1 → Auto x1,2. Aquí hay más lento o más rápido.',
    rotate: 'Gira el móvil para ver la pista más grande.', stamina: 'Resistencia', instant: 'Instantáneo', step: 'Paso a paso', next: 'Siguiente acción', nextTip: 'Siguiente acción (Espacio o →)'},
  pt: {us: 'Seu time', glbHint: 'Os modelos das suas imagens de corpo inteiro (TRELLIS, sem o que seguram), com esqueleto: braços, pernas e costas se mexem em cada ação como nas figuras construídas. Sem a marca jogam as figuras construídas.', opp: 'Adversário', countdown: 'Tempo', rally: n => `Rally ${n}`, morale: n => `Team Morale ${n}`, awake: n => n == null ? 'Awakening' : `Awakening · restam ${n}`,
    buffs: 'Buffs', menu: 'Menu', subs: 'Substituições', log: 'Histórico', logEmpty: 'Nenhuma ação ainda.', manual: 'Manual', modeTip: 'Manual → Auto x1 → Auto x1,2 → Manual',
    toastManual: 'Manual: você decide', toastAuto: v => `Jogo auto x${v}`,
    v: {serve: 'saca', receive: 'recebe', set: 'levanta', spike: 'ataca', dump: 'faz um setter dump', block: 'comanda o bloqueio', save: 'salva a bola'},
    fol: a => `${a} salta junto`, fols: a => `${a} saltam junto`, and: ' e ',
    o: {serve: 'O adversário saca', receive: 'O adversário recebe', set: 'O adversário levanta', spike: 'O adversário ataca', free: 'O adversário devolve uma bola fácil', block: 'O adversário bloqueia', save: 'O adversário salva a bola', dump: 'O adversário faz um setter dump'},
    res: {kill: 'Ponto de bloqueio!', touch: 'Bloqueio tocou, nós recebemos', thru: 'Atravessou o bloqueio, a bola caiu', back: 'Bloqueado, o adversário salva a bola: nós atacamos', miss: 'Passou pelo bloqueio', recBad: 'Recepção falhou'},
    pt: (a, b) => `Ponto para você · ${a}:${b}`, ptx: (a, b) => `Ponto do adversário · ${a}:${b}`, sub: (a, b) => `Substituição: entra ${a} no lugar de ${b}`, awaken: 'Team Morale Awakening!',
    awTeam: p => `Todos os atributos do time +${p} %`, crit: 'crítico', noSkill: 'sem habilidade', banWin: 'PONTO!', banLose: 'Ponto do adversário', banAwake: 'TEAM MORALE AWAKENING',
    ask: {serve: 'Saque', attack: 'Escolha o atacante', block: 'Escolha o bloqueador'}, exp: 'esperado',
    sdir: {left: 'Esquerda', center: 'Centro', right: 'Direita'}, sTime: 'Timing', sHint: 'Toque em Saque quando a bola passar por PERFECT (× 1,2). Em BAD logo ao lado × 0,8, em NORMAL × 1. A barra de espaço também funciona.', casting: 'Casting', castUlt: 'Casting Ultimate',
    menuT: 'Pausa', resume: 'Continuar', restart: 'Reiniciar', result: 'Resultado atual', settings: 'Configurações', leave: 'Sair',
    confT: 'Confirmação', confTxt: 'Sair da partida faz perder todas as recompensas. Quer sair ou reiniciar a partida?', restartB: 'Reiniciar', exitB: 'Sair da partida', leaveB: 'Sair da partida', close: 'Fechar',
    end: 'Partida encerrada', stopped: 'Resultado atual', score: 'Pontuação CC', points: 'Pontos', rallies: 'Rallies', best: 'Ação mais forte', moraleTot: n => `Team Morale no total · ${n} awakenings`,
    avgH: 'Valor médio por ação', avgHint: 'Média de todas as ações deste tipo na partida inteira, abaixo o maior valor (▲), o menor (▼) e quantas vezes. Toque num jogador para ver as habilidades.',
    player: 'Jogador', share: 'Parcela', again: 'De novo', back: 'Voltar à escalação',
    cols: {serve: 'Saque', receive: 'Recepção', set: 'Levantamento', spike: 'Ataque', dump: 'Dump', block: 'Bloqueio', save: 'Defesa'},
    max: 'máx.', min: 'mín.', critN: n => `${n}× crítico`, total: 'Força total', tempo: 'Velocidade', tempoHint: 'O botão em cima à direita muda Manual → Auto x1 → Auto x1,2. Aqui há mais lento ou mais rápido.',
    rotate: 'Gire o celular para ver a quadra maior.', stamina: 'Stamina', instant: 'Instantâneo', step: 'Passo a passo', next: 'Próxima ação', nextTip: 'Próxima ação (Espaço ou →)'}
};
const tx = () => TX[HFH.LANG] || TX.en;
const num1 = v => (+v).toLocaleString(LOC(), {maximumFractionDigits: 2});
const tcase0 = t => String(t || '').toLowerCase().replace(/(^|[\s:\-(/])([a-z])/g, (m, a, b) => a + b.toUpperCase());

// the game's round buttons, drawn after screenshots from the game (02.11.2026): dark brown disc, light ring with dots at the top right, white symbol
const GB_RING = '<path d="M88.0 50.0A38 38 0 1 1 47.3 12.0" fill="none" class="gr" stroke-width="1.9" stroke-linecap="round"/><circle cx="57.2" cy="12.7" r="1.2" class="gd"/><circle cx="63.6" cy="14.5" r="1.2" class="gd"/><circle cx="69.5" cy="17.4" r="1.2" class="gd"/><circle cx="74.9" cy="21.3" r="1.2" class="gd"/><circle cx="79.5" cy="26.0" r="1.2" class="gd"/><circle cx="83.2" cy="31.5" r="1.2" class="gd"/><circle cx="85.9" cy="37.6" r="1.2" class="gd"/><circle cx="87.5" cy="44.0" r="1.2" class="gd"/>';
const GB_GLYPH = {
  buff: '<path d="M74.6 65.4 73.6 65.7 72.4 67.5 72.3 69.0 72.9 69.8 74.1 69.5 75.5 68.0 75.5 66.5ZM63.9 44.9 62.3 45.7 52.6 55.3 51.7 58.5 52.9 59.7 58.9 59.5 60.2 60.4 60.8 70.5 63.0 72.8 65.5 73.2 67.3 72.3 68.8 70.1 68.8 61.9 69.3 60.6 70.8 59.5 76.8 59.4 77.7 58.6 77.9 57.4 76.2 54.6 67.3 45.8 65.8 44.9ZM36.7 43.6 32.5 44.2 31.0 45.5 29.7 47.6 28.5 52.0 28.5 61.6 30.3 63.9 32.4 64.8 34.9 65.0 37.2 64.4 36.1 57.9 36.6 49.3 37.6 45.2 37.5 44.0ZM58.4 43.3 56.5 41.6 53.0 40.9 44.9 41.5 42.5 42.8 40.1 46.9 39.0 52.8 39.0 60.1 40.2 63.6 44.7 66.5 41.7 67.5 28.3 67.2 24.5 66.0 24.1 68.0 24.8 69.3 27.1 70.8 54.7 71.0 56.8 70.4 57.4 68.4 56.0 66.5 57.5 64.7 57.5 63.2 56.0 61.9 50.7 60.7 48.9 58.6 48.6 56.4 49.7 54.0 58.7 45.5ZM63.4 26.4 62.3 27.6 62.6 32.0 62.0 34.2 60.1 38.1 61.9 39.8 65.2 40.1 67.6 39.2 69.7 37.4 70.8 35.0 70.9 32.1 70.0 29.6 68.7 27.9 66.1 26.5ZM37.6 26.4 34.9 27.6 33.6 29.0 32.2 32.0 32.2 34.5 33.1 36.8 34.9 38.7 37.0 39.8 40.4 40.0 42.5 38.9 42.6 37.5 39.9 32.1 40.1 27.1 39.3 26.4ZM50.4 22.2 47.4 23.2 45.0 25.2 43.2 27.9 42.8 30.9 44.0 35.1 45.2 36.8 46.8 37.8 52.0 39.1 55.7 37.5 57.7 35.4 58.9 32.7 59.0 29.1 57.8 26.1 55.9 23.8 53.2 22.3Z"  fill-rule="evenodd"/>',
  // a gear for the settings (05.11.2026), drawn like the other symbols
  gear: '<path fill-rule="evenodd" d="M45.6 22.5h8.8l1.5 7.1a21 21 0 0 1 5.3 3.1l6.9-2.3 4.4 7.6-5.4 4.8a21 21 0 0 1 0 6.2l5.4 4.8-4.4 7.6-6.9-2.3a21 21 0 0 1-5.3 3.1l-1.5 7.1h-8.8l-1.5-7.1a21 21 0 0 1-5.3-3.1l-6.9 2.3-4.4-7.6 5.4-4.8a21 21 0 0 1 0-6.2l-5.4-4.8 4.4-7.6 6.9 2.3a21 21 0 0 1 5.3-3.1zM50 41.2a8.8 8.8 0 1 0 0 17.6 8.8 8.8 0 0 0 0-17.6z"/>',
  exit: '<path d="M32.7 30.3H57.7V38.7H40.9V61.3H57.7V69.7H32.7Z" /><path d="M45.6 44.8H62.9V34.2L79.6 50 62.9 65.8V55.2H45.6Z"  class="gs" stroke-width=".6" stroke-linejoin="round"/>',
  auto: '<path d="M75.2 59.6A27.0 27.0 0 1 1 74.0 37.7" fill="none" class="gs" stroke-width="3.6"/><path d="M70.1 39.7L77.9 35.7 77.0 46.6Z"  class="gs" stroke-width=".8" stroke-linejoin="round"/><path d="M41.4 35.6V64.6L66.6 50.1Z"  class="gs" stroke-width="1.8" stroke-linejoin="round"/>',
  log: '<path d="M39 35.5h30M39 50h30M39 64.5h30" class="gs" stroke-width="5.6" stroke-linecap="round" fill="none"/><circle cx="29.5" cy="35.5" r="3.6"/><circle cx="29.5" cy="50" r="3.6"/><circle cx="29.5" cy="64.5" r="3.6"/>'
};
const gbSvg = k => `<svg class="gb-svg" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44.5" class="gb-disc"/>${GB_RING}${GB_GLYPH[k]}</svg>`;
// small pictures: stamina bolt, the CC score badge, the team emblems (volleyball), the substitution card
const BOLT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.6 2 5 13.4h5.6L9.4 22l9-12.2h-5.8z"/></svg>';
const VBALL = '<circle cx="12" cy="12" r="9.2" fill="none" stroke-width="1.8"/><path d="M12 2.8c-1.7 3.4-1.4 7.2 0 9.2 2.6.4 6.3-.6 8.8-3.2M12 12c-1.2 2.3-4.6 4.6-8.6 4.6M12 12c2.4 1.4 4 4.8 3.6 8.6" fill="none" stroke-width="1.6"/>';
// the game's substitute button (cards with arrows on a white pedestal), cut from the CC video; the word comes from the page
const SUBCARD = '<i class="g-subimg" aria-hidden="true"></i>';

// ---------------------------------------------------------------- court geometry: a camera beside the court (like the game)
// World: x across the court (0 to 9), y along it (opponent 0 to 9, net at 9, our half 9 to 18), z up. The camera stands beside the
// near side line, a little towards the opponent, and looks across: our half is on the left, the net runs from the bottom left to
// the top right, and our left side (position 4) is at the back, as for a team that faces the net from the left.
const CAMP = {pos: [20, 4, 10], at: [4.5, 8.7, 0], f: 1000};
const vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], vdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const vnorm = a => { const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; };
const CF = vnorm(vsub(CAMP.at, CAMP.pos)), CR = vnorm(vcross(CF, [0, 0, 1])), CU = vcross(CR, CF);
const Z0 = vdot(vsub([4.5, 9, 0], CAMP.pos), CF);
let camProj = null; // 3D with the game's camera: where a court point is in its moving picture (set3D)
function proj(x, y, z) {
  if (camProj) { const q = camProj(x, y, z); if (q) return q; }
  const d = [x - CAMP.pos[0], y - CAMP.pos[1], (z || 0) - CAMP.pos[2]];
  const Z = Math.max(0.6, vdot(d, CF));
  // mirrored, so that our half (y > 9) is on the left
  return {x: -CAMP.f * vdot(d, CR) / Z, y: -CAMP.f * vdot(d, CU) / Z, s: Z0 / Z};
}
// a point in the air and the spot on the floor under it (ball and shadow)
function hp(x, y, z) { const a = proj(x, y, z), b = proj(x, y, 0); return {x: a.x, y: a.y, fx: b.x, fy: b.y, s: b.s, w: [x, y, z || 0]}; }
const OUR = {4: [1.5, 11.2], 3: [4.5, 11.2], 2: [7.5, 11.2], 5: [1.6, 15.6], 6: [4.5, 15.9], 1: [7.4, 15.6]};
const OPP = {4: [7.5, 6.8], 3: [4.5, 6.8], 2: [1.5, 6.8], 5: [7.4, 2.4], 6: [4.5, 2.1], 1: [1.6, 2.4]};
const SERVE_US = [7.6, 18.9], SERVE_OPP = [1.4, -0.9];
// our serve aimed like in the game: Left / Center / Right of the opponent's court as our server sees it (small x is his left)
const SDIRS = ['left', 'center', 'right'], SERVE_X = {left: [0.9, 3.1], center: [3.4, 5.6], right: [5.9, 8.1]};
const GEM = '<defs><linearGradient id="plGemG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6c4ff"/><stop offset=".42" stop-color="#c46ce8"/><stop offset="1" stop-color="#7526ad"/></linearGradient></defs><path d="M5 3.5h30a3 3 0 0 1 2.4 4.8L22.4 29.6a3 3 0 0 1-4.8 0L2.6 8.3A3 3 0 0 1 5 3.5z" fill="url(#plGemG)" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M8.5 7h23l-4.6 6.2H13.1z" fill="rgba(255,255,255,.42)"/>';
// the part of the picture that always has to be visible: court, servers, net posts, players with their name plates
const BOX = (() => {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const add = (p, up, side) => { x0 = Math.min(x0, p.x - side * p.s); x1 = Math.max(x1, p.x + side * p.s); y0 = Math.min(y0, p.y - up * p.s); y1 = Math.max(y1, p.y + 10 * p.s); };
  for (const [x, y] of [[0, 0], [9, 0], [9, 18], [0, 18]]) add(proj(x, y), 0, 0);
  for (const c of [...Object.values(OUR), ...Object.values(OPP), SERVE_US, SERVE_OPP]) add(proj(c[0], c[1]), 104, 50);
  for (const x of [-0.75, 9.75]) add(proj(x, 9, 3.6), 0, 0);
  const m = 12; return {x0: x0 - m, y0: y0 - m, w: x1 - x0 + 2 * m, h: y1 - y0 + 2 * m};
})();
const pctX = x => ((x - BOX.x0) / BOX.w * 100).toFixed(3) + '%', pctY = y => ((y - BOX.y0) / BOX.h * 100).toFixed(3) + '%';
const ARC = BOX.w / 1000; // ball arcs were tuned for a 1000 wide picture

// ---------------------------------------------------------------- state
let M = null;
// match speed: slower (0.25x to 0.75x) or faster (1.2x to 4x), or no animation at all (test, 02.11.2026: dropdown next to the auto
// button and in the settings), or step by step (0): the match stops after every action until "Next action"
// in 3D the ball takes as long as the game's own motion needs up to its contact (08.11.2026: the serve had 0.16 s for a motion of
// 1.3 s, a spike 0.42 s for a run-up of 0.9 s, so the motions ran up to twice too fast or started in their middle)
const T3D = {serve: 1450, spike: 960, dump: 760, set: 640, receive: 500, save: 500, block: 660, free: 500};
const SPEEDS = [0, 0.25, 0.5, 0.75, 1, 1.2, 2, 3, 4, 99];
const stepMode = () => +settings.speed === 0;
const speedName = v => v >= 99 ? tx().instant : v === 0 ? tx().step : speedLabel(v);
const settings = Object.assign({speed: 1, auto: false, clock: true, log: false, d3: false, manual: {serve: true, attack: true, block: true, receive: false}}, store.get('settings', {}));
const saveSettings = () => store.set('settings', settings);
PLAY.d3 = () => !!settings.d3;   // peak-schlank: die Seite holt peak-3d.js nur, wenn 3D an ist
let d3neu = false;
if (!SPEEDS.includes(+settings.speed)) settings.speed = 1;
const speedLabel = v => v >= 99 ? 'Sofort' : num1(v) + '×'; // numbers are not translated by i18n
const xLabel = v => v >= 99 ? 'x∞' : v === 0 ? tx().step : 'x' + num1(v); // like the game's "x1" and "x1,2" under the auto button

// Der Hub macht Platz, solange hier ein Match läuft (hub/shell.css, iframe[data-spielt]), wie beim Match im CC-Simulator: am Handy quer weichen seine Leisten
function frameFlag(on) { try { const fe = window.frameElement; if (fe) { if (on) fe.dataset.spielt = '1'; else delete fe.dataset.spielt; } } catch (e) { /* eigenes Fenster */ } }

PLAY.open = function (opts) {
  if (M) PLAY.close();
  const root = document.createElement('div'); root.id = 'play'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Club-Contest-Match'); root.zurueck = zurueck;
  document.body.appendChild(root); document.body.classList.add('playing'); frameFlag(true);
  M = {opts, root, queue: [], pending: null, done: false, animating: false, paused: false, tokens: {}, cards: {}, order: [], log: [], promptAt: 0, subQueue: [],
    ball: {x: 0, y: 0, fx: 0, fy: 0}, lineup: null, seed: opts.seed || (Date.now() % 1e9), hinted: {}, toastAt: 0, toastSeen: {}};
  buildDom();
  newSim();
  fitStage();
  advance(undefined);
};
PLAY.close = function () {
  if (!M) return;
  M.closed = true; if (M.serveTimer) cancelAnimationFrame(M.serveTimer); if (M.ro) M.ro.disconnect(); else window.removeEventListener('resize', fitStage);
  if (M.r3) { M.r3.destroy(); M.r3 = null; camProj = null; }
  document.removeEventListener('keydown', onKey);
  M.root.remove(); document.body.classList.remove('playing'); frameFlag(false);
  const cb = M.opts.onClose; M = null; if (cb) cb();
};
// „Zurück“ (hub/wache.js): erst das offene Blatt zu, sonst nachfragen wie #plExit. M.done gilt schon, während der letzte Ballwechsel noch läuft: dann kommt das
// Ergebnis, und erst von dort geht es hinaus
function zurueck() { if (!M) return; const sh = $p('#plSheet'); if (M.done && sh.querySelector('.end')) PLAY.close(); else if (!sh.hidden) closeSheet(); else if (M.done) showEnd(); else openLeave(); }
// the page's language changed during a match
PLAY.relang = function () { if (!M) return; renderStatic(); renderMode(); renderBench(); renderLog(); if (M.capEv) caption(M.capEv); };
function restart() { const o = M.opts; o.seed = (M.seed * 7 + 13) % 1e9; PLAY.open(o); }

function newSim() {
  const o = M.opts;
  // Peak: both teams play in HFH.PvP; the view follows your side (pvp.A), the opponent's touches come as its 'opp...' events
  const pvp = new HFH.PvP(o.D, clone(o.team), clone(o.opp), o.rules || {}, M.seed, {});
  const sim = pvp.A; M.pvp = pvp;
  M.sim = sim; M.queue = []; M.pending = null; M.done = false; M.log = []; M.lastScore = 0; M.best = null; M.subsDone = 0; M.agg = {}; M.order = []; M.lastStam = null; M.prevBuff = null;
  const snap = () => ({stam: Object.fromEntries(sim.players.map(p => [p.id, p.stamina])), ult: Object.fromEntries(sim.players.map(p => [p.id, p.skills.some(s => s.isUlt() && s.ready())])), buffs: buffSnap(sim)});
  const push = (type, data) => M.queue.push(Object.assign({type, t: sim.time, score: sim.score, us: sim.points.us, opp: sim.points.opp, morale: sim.morale, moraleTot: sim.moraleGained || 0, awake: sim.isAwakened(), awakeLeft: sim.awakening, perm: !!sim.permanentAwakening, rally: sim.rally}, data || {}));
  sim.on('turnStart', e => push('turn', Object.assign({serving: e.serving, lineup: lineupOf(sim)}, snap())));
  sim.on('action', a => {
    push('act', Object.assign({id: a.actor.id, kind: a.type, sub: a.sub, power: a.power, crit: a.crit, q: a.q, skill: a.skill ? a.skill.name : '', mate: bondMate(a), isUlt: !!a.isUlt, timing: a.timing, slot: a.actor.slot, libero: a.actor.isLibero, multi: a.multi || 0}, snap()));
    a.playEv = M.queue[M.queue.length - 1];   // the block result and the final receive quality come later (blockEnd, receiveEnd)
    M.lastTouch = {us: true, kind: a.type};
    if (!M.best || a.power > M.best.power) M.best = {id: a.actor.id, power: a.power, skill: a.skill ? a.skill.name : '', kind: a.type};
    // averages per player and action for the result (test, 02.11.2026): count, sum, highest, crits, Ults and per skill
    const g = M.agg[a.actor.id] = M.agg[a.actor.id] || {};
    // with the highest and the lowest single value (test, 02.11.2026: a spike of 1 Mio. and one of 3 Mio. are Ø 2 Mio., max 3, min 1)
    const e = g[a.type] = g[a.type] || {n: 0, sum: 0, max: 0, min: Infinity, crit: 0, ult: 0, sk: {}};
    e.n++; e.sum += a.power; if (a.power > e.max) e.max = a.power; if (a.power < e.min) e.min = a.power; if (a.crit) e.crit++; if (a.isUlt) e.ult++;
    const sn = a.skill ? a.skill.name : ''; const s = e.sk[sn] = e.sk[sn] || {n: 0, sum: 0, max: 0, min: Infinity, ult: !!a.isUlt}; s.n++; s.sum += a.power; if (a.power > s.max) s.max = a.power; if (a.power < s.min) s.min = a.power;
  });
  // a blocker who only jumps with the leader (no number of his own; only the leader's block counts, test 02.11.2026)
  sim.on('blockStart', () => { M.blockFol = []; });
  sim.on('blockFollow', e => { push('act', Object.assign({id: e.p.id, kind: 'block', power: 0, crit: false, skill: '', isUlt: false, slot: e.p.slot, libero: e.p.isLibero, follow: true}, snap())); (M.blockFol = M.blockFol || []).push(M.queue[M.queue.length - 1]); });
  sim.on('oppTouch', e => { M.lastTouch = {us: false, kind: e.kind}; push('opp', {kind: e.kind, stam: Object.fromEntries(sim.players.map(p => [p.id, p.stamina]))}); });
  // the opponent's attack: Power or Quick, critical or not (comes right after its touch)
  sim.on('oppSpike', e => { const q = M.queue[M.queue.length - 1]; if (q && q.type === 'opp' && q.kind === 'spike') { q.sub = e.sub; q.crit = e.crit; } });
  sim.on('oppReceive', e => { const q = M.queue[M.queue.length - 1]; if (q && q.type === 'opp' && q.kind === 'receive') q.perfect = !!e.perfect; });
  // how the block went (PERFECT, NORMAL, BAD), for every blocker
  sim.on('blockEnd', e => { for (const x of e.acts) if (x.playEv) x.playEv.q = e.quality; for (const f of M.blockFol || []) f.q = e.quality; M.blockFol = []; push('blockEnd', {res: e.res}); });
  sim.on('oppFreeBall', () => push('opp', {kind: 'free'}));
  sim.on('receiveEnd', e => { if (e.a && e.a.playEv) e.a.playEv.q = e.quality; if (e.quality === 'BAD') push('note', {text: 'recBad', id: e.a.actor.id, bad: true}); });
  sim.on('spikeResult', e => push('spikeRes', {scored: e.scored}));
  // a block point of ours comes without an action: then our last touch was the block (the ball drops close to the net)
  sim.on('score', e => push('point', {mine: true, by: e.scorer ? e.scorer.id : null, how: e.action ? e.action.type : M.lastTouch && M.lastTouch.us && M.lastTouch.kind === 'block' ? 'block' : null}));
  // the opponent's point: after our own spike or dump they blocked it, otherwise their spike went through
  sim.on('concede', () => push('point', {mine: false, how: M.lastTouch && M.lastTouch.us && (M.lastTouch.kind === 'spike' || M.lastTouch.kind === 'dump') ? 'block' : 'spike'}));
  sim.on('lineup', () => push('lineup', {lineup: lineupOf(sim)}));
  sim.on('subIn', e => { push('sub', {inId: e.p.id, outId: e.out ? e.out.id : null}); if (M.subQueue) M.subQueue = M.subQueue.filter(q => q.in !== e.p.id); });
  sim.on('awaken', () => push('banner', {text: 'awake', cls: 'awake'}));
  M.gen = pvp.runG();
  M.lineup = lineupOf(sim);
  M.buffs = null;
  renderTokens(); renderStrip(); renderHud({t: 0, score: 0, us: 0, opp: 0, morale: sim.morale, awake: sim.isAwakened(), awakeLeft: 0, rally: 0});
  renderBench(); renderLog(); caption(null);
  placeBall(hp(SERVE_US[0], SERVE_US[1] - (M.r3 ? 0.35 : 0), M.r3 ? 1.05 : 1.2));
}
function lineupOf(sim) {
  const slots = {}; for (const p of sim.court()) slots[p.slot] = p.id;
  return {slots, bench: sim.players.filter(p => !p.onCourt).map(p => p.id)};
}
const P = id => M.sim.byId[id];

// ---------------------------------------------------------------- engine driving
function advance(answer) {
  if (!M || M.closed) return;
  M.pending = null;
  let r;
  try { r = M.gen.next(answer); } catch (e) { console.error(e); toastP(window.HFHKlar(e)); M.done = true; M.result = M.sim.result(); pump(); return; }
  if (r.done) { M.done = true; M.result = r.value || M.sim.result(); } else M.pending = r.value;
  pump();
}
async function pump() {
  if (!M || M.animating || M.paused) return;
  const m = M, gone = () => M !== m || m.closed; // the match was left or started again during an await
  M.animating = true;
  try {
    while (M && !M.closed && M.queue.length && !M.paused) {
      const ev = M.queue[0];
      // step by step: before the next action wait for "Next action"; what an action causes (block result, followers) still plays
      if (stepMode() && M.stepWait && isStepEv(ev)) { await waitStep(); if (gone()) return; if (M.paused || !M.queue.length) continue; }
      M.queue.shift();
      await animate(ev);
      if (gone()) return; // the match was left during the animation
      if ((ev.type === 'act' && !ev.follow) || ev.type === 'opp') M.stepWait = true;
      M.lastType = ev.type;
    }
  } finally { if (M === m) M.animating = false; }
  if (gone() || M.paused) return;
  if (M.queue.length) return pump();
  if (M.done) return showEnd();
  const req = M.pending; if (!req) return;
  if (req.kind === 'break') {
    if (M.subQueue.length) applySubsNow();
    await sleep(dur(450));
    if (!gone() && !M.paused && M.pending === req) advance({});
    return;
  }
  // like the game: a ready skill is always used, so a receive has nothing to choose; serve, block and attack can be chosen
  if (settings.auto || req.kind === 'receive' || !settings.manual[req.kind]) {
    // on auto the game also shows "Choose Spiker" / "Choose Blocker" for a moment (the court goes dark), then it picks
    if ((req.kind === 'attack' || req.kind === 'block') && fxOn()) { await flashChoose(req); if (gone() || M.paused || M.pending !== req) return; }
    advance(req.def); return;
  }
  showPrompt(req);
}
const dur = ms => settings.speed >= 99 ? 0 : ms / (+settings.speed || 1);
const fast = () => settings.speed >= 3;

// ---------------------------------------------------------------- DOM
function buildDom() {
  const r = M.root;
  const vb = `${BOX.x0.toFixed(1)} ${BOX.y0.toFixed(1)} ${BOX.w.toFixed(1)} ${BOX.h.toFixed(1)}`;
  // the team emblem: the game's ball (cut from the CC video) inside the ring that shows Team Morale
  // (06.11.2026, the user's screenshot) the gauge is a white band inside the rim, in six parts; r 25.1 of the 64 box like there
  const emb = cls => `<i class="e-img" aria-hidden="true"></i><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="26" class="e-bg"/><circle cx="32" cy="32" r="29.5" class="e-tr"/>${cls === 'us' ? '<circle cx="32" cy="32" r="25.1" class="e-mo" id="plMor" pathLength="100" stroke-dasharray="0 100"/><circle cx="32" cy="32" r="25.1" class="e-seg" pathLength="100"/>' : ''}<g transform="translate(14.5 14.5) scale(1.46)" class="e-ball">${VBALL}</g></svg>`;
  r.innerHTML = `
  <div class="g-stage" id="plStage">
    <svg class="g-court" viewBox="${vb}" preserveAspectRatio="none" aria-hidden="true">${courtSvg()}</svg>
    <div class="pl-layer" id="plLayer"></div>
    <svg class="g-net" viewBox="${vb}" preserveAspectRatio="none" aria-hidden="true">${netSvg()}</svg>
    <div class="pl-ball" id="plShadow"></div>
    <div class="pl-ball" id="plBall"></div>
  </div>
  <div class="pl-cut" id="plCut" data-noi18n></div>
  <div class="pl-banner" id="plBanner" data-noi18n></div>
  <div class="g-msg" id="plMsg" data-noi18n></div>
  <div class="g-fx" id="plFx" data-noi18n hidden></div>
  <div class="g-top" data-noi18n>
    <div class="g-tl"><button type="button" class="gbtn" id="plBuffs">${gbSvg('buff')}</button><div class="g-toasts" id="plToasts" aria-live="polite"></div></div>
    <div class="g-board">
      <div class="g-sbrow">
        <div class="g-team us"><span class="g-emb us" id="plEmb">${emb('us')}</span><span class="g-tn" id="plUsName" data-noi18n></span><b id="plUs">0</b></div>
        <div class="g-clock"><small id="plCdLab"></small><b id="plTime">5:00</b></div>
        <div class="g-team opp"><b id="plOpp">0</b><span class="g-tn" id="plOppName" data-noi18n></span><span class="g-emb opp">${emb('opp')}</span></div>
      </div>
      <div class="g-ccs"><span class="g-ccic"><svg viewBox="0 0 24 24" aria-hidden="true">${VBALL}</svg></span><b id="plScore">0</b><i id="plDelta"></i></div>
      <div class="g-meta"><span id="plRally"></span><span class="sep">·</span><span id="plMorTxt"></span></div>
    </div>
    <div class="g-tr"><select class="g-speed" id="plSpeed"></select><button type="button" class="gbtn" id="plMode">${gbSvg('auto')}<span class="spd" id="plSpd"></span></button><button type="button" class="gbtn" id="plSet">${gbSvg('gear')}</button><button type="button" class="gbtn" id="plExit">${gbSvg('exit')}</button></div>
  </div>
  <div class="g-cap" id="plCap" aria-live="polite" data-noi18n></div>
  <button type="button" class="g-step" id="plStep" data-noi18n hidden><span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5v14l9-7zM16 5h3v14h-3z"/></svg></button>
  <div class="g-log" id="plLog" data-noi18n hidden></div>
  <div class="g-ask" id="plAsk" data-noi18n></div>
  <div class="g-bot">
    <button type="button" class="g-subbtn" id="plSubs" data-noi18n>${SUBCARD}<span class="t" id="plSubsT"></span><span class="n" id="plSubsN"></span></button>
    <div class="g-strip" id="plStrip"></div>
    <button type="button" class="gbtn sm" id="plLogBtn" aria-pressed="false">${gbSvg('log')}</button>
  </div>
  <div class="pl-dock" id="plDock"></div>
  <div class="pl-sheet" id="plSheet" hidden></div>`;
  const $ = s => r.querySelector(s);
  $('#plBuffs').addEventListener('click', () => openBuffs());
  $('#plStage').addEventListener('click', stagePick);
  $('#plMode').addEventListener('click', cycleMode);
  $('#plSpeed').addEventListener('change', e => setSpeed(e.target.value));
  $('#plStep').addEventListener('click', () => { if (M.stepRes) M.stepRes(); });
  $('#plExit').addEventListener('click', () => { if (M.done) showEnd(); else openLeave(); });
  $('#plSet').addEventListener('click', () => openSettings());
  $('#plSubs').addEventListener('click', openSubs);
  $('#plLogBtn').addEventListener('click', toggleLog);
  document.addEventListener('keydown', onKey); r.tabIndex = -1; r.focus();
  renderStatic(); renderMode();
  if (settings.log) toggleLog(true);
  if (settings.d3) set3D(true, true);
  if (window.ResizeObserver) { M.ro = new ResizeObserver(() => fitStage()); M.ro.observe(r); } else window.addEventListener('resize', fitStage);
}
// the opponent of the Club Contest is a school that goes with its specialty (06.11.2026). Seen in the CC videos: Receive
// Aoba Johsai (Video2), Power Johzenji (the friend's best run, Block 6 against Power), Quick the "Quick Attack Trial Opponent"
// (the user's screenshot, 06.11.2026); Block is not known yet
const OPP_SCHOOL = {receive: 'AOBA JOHSAI\nHIGH SCHOOL', power: 'JOHZENJI\nHIGH SCHOOL', quick: 'Quick Attack\nTrial Opponent'};
// their players in the 3D view, as the game's models, by slot (3 sets, 2 3 4 attack, 1 serves): Aoba Johsai with Matsukawa, Kyotani,
// Oikawa, Iwaizumi, Hanamaki and Watari; Johzenji with Bobata, Numajiri, Futamata, Terushima, Higashiyama and Tsuchiyu. The Quick
// trial opponent and the one against Block have no school: built figures
// SP and the other versions without their own model from the game wear their school's jersey in the game's matches (CC video:
// Kuroo (Fireworks Festival) in Nekoma red): the 3D view gives them the model of their base version, the same name without "(...)"
let baseMap = null;
const baseOf = id => {
  const D = M && M.opts && M.opts.D; if (!D || !D.charById) return null;
  if (!baseMap) { baseMap = {}; for (const c of Object.values(D.charById)) if (c.name.indexOf('(') < 0) baseMap[c.name.toUpperCase()] = c.id; }
  const c = D.charById[id]; if (!c) return null;
  const b = baseMap[c.name.replace(/\s*\(.*\)\s*$/, '').toUpperCase()]; return b && b !== c.id ? b : null;
};
const OPP_MODELS = {receive: {1: 1202, 2: 1216, 3: 1201, 4: 1204, 5: 1203, 6: 1207}, power: {1: 2202, 2: 2207, 3: 2203, 4: 2201, 5: 2204, 6: 2211}};
// Every school of the Club Contest as the opponent (11.11.2026, the user): the eight schools and their line-ups are the game's own
// (table of the CC stages, highest level; 09_Simulator_Export/cc_gegner.json: positions 1 to 7 are S, WS, MB, OP, WS, MB, Li).
// Here by slot as above: 1 serves (a middle blocker), 2 the opposite, 3 the setter, 4 and 5 the wing spikers, 6 the libero.
// Only the name and the figures change; how strong the opponent is stays with the rules of the simulator.
const OPP_TEAMS = {
  karasuno: {name: 'KARASUNO\nHIGH SCHOOL', label: 'Karasuno', ids: {1: 1111, 2: 1101, 3: 1109, 4: 1103, 5: 1105, 6: 1104}},
  aoba: {name: 'AOBA JOHSAI\nHIGH SCHOOL', label: 'Aoba Johsai', ids: OPP_MODELS.receive},
  nekoma: {name: 'NEKOMA\nHIGH SCHOOL', label: 'Nekoma', ids: {1: 1301, 2: 1302, 3: 1305, 4: 1304, 5: 1306, 6: 1303}},
  date: {name: 'DATE TECH\nHIGH SCHOOL', label: 'Date Kogyo', ids: {1: 1507, 2: 1503, 3: 1527, 4: 1506, 5: 1512, 6: 1513}},
  shiratorizawa: {name: 'SHIRATORIZAWA\nACADEMY', label: 'Shiratorizawa', ids: {1: 1605, 2: 1601, 3: 1610, 4: 1604, 5: 1608, 6: 1614}},
  fukurodani: {name: 'FUKURODANI\nACADEMY', label: 'Fukurodani', ids: {1: 1702, 2: 1707, 3: 1705, 4: 1704, 5: 1703, 6: 1711}},
  johzenji: {name: 'JOHZENJI\nHIGH SCHOOL', label: 'Johzenji', ids: OPP_MODELS.power},
  inarizaki: {name: 'INARIZAKI\nHIGH SCHOOL', label: 'Inarizaki', ids: {1: 2710, 2: 2711, 3: 2707, 4: 2704, 5: 2705, 6: 2715}}
};
// '' = the school that goes with the opponent's specialty: Receive Aoba Johsai and Power Johzenji as seen in the CC videos, Block
// Date Kogyo (the user, 11.11.2026: "Date als Block Team"; the school of the block), Quick Karasuno or Inarizaki (the user:
// "Karasuno, Inarizaki sollten die Quick Teams sein"): Karasuno, and Inarizaki when one of our six is from Karasuno himself, so
// that the same players do not stand on both sides
const OPP_AUTO = {receive: 'aoba', power: 'johzenji', block: 'date', quick: 'karasuno'};
const oppAuto = () => {
  const k = OPP_AUTO[(M && M.opts.cc || {}).oppSpecialty];
  if (k !== 'karasuno') return k;
  const D = M.opts.D, t = M.opts.team || {}, ids = Object.values(t.slots || {}).concat(t.libero ? [t.libero] : []).map(p => p && p.id);
  return ids.some(id => { const c = D && D.charById && D.charById[id]; return c && c.school === 'Karasuno'; }) ? 'inarizaki' : 'karasuno';
};
const pvpOpp = () => { const B = M.pvp.B, ids = {}; for (const p of B.court()) ids[p.slot] = p.id; return {name: String(M.opts.oppName || tx().opp).toUpperCase(), label: M.opts.oppName || tx().opp, ids}; };
const oppTeam = () => M && M.pvp ? pvpOpp() : OPP_TEAMS[settings.oppSchool] || (M ? OPP_TEAMS[oppAuto()] : null) || null;
const oppIds = () => { const t = oppTeam(); return t ? t.ids : null; };
const oppName = () => { const t = oppTeam(); return t ? t.name : OPP_SCHOOL[(M && M.opts.cc || {}).oppSpecialty] || tx().opp; };
// texts that depend on the language
function renderStatic() {
  const T = tx(), set = (s, v) => { const e = $p(s); if (e) e.textContent = v; };
  set('#plUsName', M.opts.name || T.us); set('#plOppName', oppName());
  const on = $p('#plOppName'); if (on) on.classList.toggle('two', /\n/.test(on.textContent)); set('#plCdLab', M && M.pvp ? ({de: 'Satz bis 5', en: 'Set to 5', fr: 'Set en 5', es: 'Set a 5', pt: 'Set até 5'}[HFH.LANG] || 'Set to 5') : T.countdown);
  for (const [id, t] of [['#plBuffs', T.buffs], ['#plExit', T.leaveB], ['#plSet', T.settings], ['#plLogBtn', T.log], ['#plSpeed', T.tempo]]) { const b = $p(id); if (b) { b.title = t; b.setAttribute('aria-label', t); } }
  const sp = $p('#plSpeed'); if (sp) { sp.innerHTML = SPEEDS.map(v => `<option value="${v}">${esc(speedName(v))}</option>`).join(''); sp.value = String(settings.speed); }
  const nx = $p('#plStep'); if (nx) { nx.querySelector('span').textContent = T.next; nx.title = T.nextTip; }
  if (M.hud) renderHud(M.hud);
}
// the hall: a school gym like in the game (pictures from the game, 02.11.2026), the same as in 3D (play3d.js): honey wood floor, orange wooden
// walls with concrete pillars, doors and air grilles, a gallery all round with a white railing and the spectators on it, basketball
// boards, windows with blue curtains above, the referee on his stand at the far post. x0: far wall, y0 / y1: end walls
const HALL = {x0: -5.2, x1: 18.5, y0: -7.6, y1: 25.6, g: 4.6, gd: 1.4, rail: 1.05, top: 11.5};
function courtSvg() {
  const {x0, x1, y0, y1, g, gd, rail, top} = HALL, uz = g + 0.32, rz = g + 0.45;
  const pt = (x, y, z) => { const p = proj(x, y, z); return p.x.toFixed(1) + ',' + p.y.toFixed(1); };
  const poly = (arr, cls, st) => `<polygon class="${cls}" points="${arr.map(a => pt(a[0], a[1], a[2])).join(' ')}"${st ? ` style="${st}"` : ''}/>`;
  // a rectangle on the far wall (x fixed, from y a to b, z from z0 to z1) or on an end wall (y fixed, from x a to b)
  const fw = (x, a, b, z0, z1, cls, st) => poly([[x, a, z1], [x, b, z1], [x, b, z0], [x, a, z0]], cls, st);
  const ew = (y, a, b, z0, z1, cls, st) => poly([[a, y, z1], [b, y, z1], [b, y, z0], [a, y, z0]], cls, st);
  // court lines as 5 cm wide strips on the floor, so they get thinner towards the back
  const line = (xa, ya, xb, yb) => { const w = 0.05, dx = xb - xa, dy = yb - ya, l = Math.hypot(dx, dy), nx = -dy / l * w, ny = dx / l * w; return poly([[xa + nx, ya + ny], [xb + nx, yb + ny], [xb - nx, yb - ny], [xa - nx, ya - ny]], 'ln'); };
  let s = `<defs><linearGradient id="gPanel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9aa55"/><stop offset="1" stop-color="#d08b38"/></linearGradient>
    <linearGradient id="gWin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#97b3d8"/><stop offset="1" stop-color="#6f8fbd"/></linearGradient>
    <radialGradient id="gLight" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff3d6" stop-opacity=".22"/><stop offset="1" stop-color="#fff3d6" stop-opacity="0"/></radialGradient></defs>`;
  // upper walls with windows, then the lower walls with panels, pillars, doors and grilles
  s += fw(x0, y0, y1, uz, top, 'up');
  for (let y = y0 + 0.3; y + 4.5 <= y1; y += 4.8) s += fw(x0 + 0.01, y + 0.3, y + 4.5, uz + 0.6, top - 1.6, 'win');
  for (const yy of [y0, y1]) { s += ew(yy, x0, x1, uz, top, 'up end'); for (let x = x0 + 0.3; x + 4.5 <= x1; x += 4.8) s += ew(yy, x + 0.3, x + 4.5, uz + 0.6, top - 1.6, 'win'); }
  s += fw(x0, y0, y1, 0, g, 'panel');
  for (let y = y0 + 1.2; y < y1; y += 1.2) s += fw(x0 + 0.01, y, y + 0.05, 0, g, 'pseam');
  for (const yy of [y0, y1]) { s += ew(yy, x0, x1, 0, g, 'panel end'); for (let x = x0 + 1.2; x < x1; x += 1.2) s += ew(yy, x, x + 0.05, 0, g, 'pseam'); }
  for (let y = y0 + 3; y < y1 - 1; y += 6) s += fw(x0 + 0.02, y, y + 0.55, 0, g, 'pil');
  for (const yy of [y0, y1]) for (let x = x0 + 3.2; x < x1 - 1; x += 6) s += ew(yy, x, x + 0.55, 0, g, 'pil');
  // wooden double doors with two narrow windows
  for (const y of [-4.4, 22.6]) s += fw(x0 + 0.02, y - 1.1, y + 1.1, 0, 2.5, 'door') + fw(x0 + 0.03, y - 0.02, y + 0.02, 0.05, 2.45, 'dsplit') + fw(x0 + 0.03, y - 0.66, y - 0.54, 1.15, 2.2, 'dwin') + fw(x0 + 0.03, y + 0.54, y + 0.66, 1.15, 2.2, 'dwin');
  for (const yy of [y0, y1]) s += ew(yy, 0.5, 2.7, 0, 2.5, 'door') + ew(yy, 1.58, 1.62, 0.05, 2.45, 'dsplit') + ew(yy, 0.94, 1.06, 1.15, 2.2, 'dwin') + ew(yy, 2.14, 2.26, 1.15, 2.2, 'dwin');
  for (const y of [3.2, 15.2]) s += fw(x0 + 0.02, y - 1.5, y + 1.5, 0.3, 0.75, 'grille');
  s += fw(x0 + 0.02, y0, y1, 0, 0.16, 'skirt');
  // the floor with its plank seams
  s += poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], 'floor');
  for (let x = x0 + 0.4; x < x1; x += 0.62) s += poly([[x, y0], [x + 0.03, y0], [x + 0.03, y1], [x, y1]], 'seam');
  // the shine of the windows on the floor along the far wall
  s += poly([[x0, y0], [x0 + 3.2, y0], [x0 + 3.2, y1], [x0, y1]], 'shine');
  // galleries: floor, spectators, railing, front; basketball boards and banners on the far one
  s += poly([[x0, y0, uz], [x0 + gd, y0 + gd, uz], [x0 + gd, y1 - gd, uz], [x0, y1, uz]], 'gfloor');
  for (const yy of [y0, y1]) { const sg = yy === y0 ? 1 : -1; s += poly([[x0, yy, uz], [x1, yy, uz], [x1, yy + sg * gd, uz], [x0 + gd, yy + sg * gd, uz]], 'gfloor'); }
  s += crowdSvg();
  const rails = (a, b, fixed, onFar) => {
    let r = onFar ? fw(fixed, a, b, rz + rail - 0.06, rz + rail, 'rail') : ew(fixed, a, b, rz + rail - 0.06, rz + rail, 'rail');
    for (let t = a + 0.06; t < b; t += 0.15) r += onFar ? fw(fixed, t, t + 0.035, rz, rz + rail, 'rail') : ew(fixed, t, t + 0.035, rz, rz + rail, 'rail');
    return r;
  };
  s += rails(y0 + gd, y1 - gd, x0 + gd, true) + fw(x0 + gd, y0 + gd, y1 - gd, g - 0.25, rz, 'gfront');
  for (const yy of [y0, y1]) { const yf = yy + (yy === y0 ? gd : -gd); s += rails(x0 + gd, x1, yf, false) + ew(yf, x0 + gd, x1, g - 0.25, rz, 'gfront'); }
  for (const y of [-3, 21]) {
    s += fw(x0 + gd + 0.28, y - 0.9, y + 0.9, 3.58, 4.63, 'board') + fw(x0 + gd + 0.29, y - 0.28, y + 0.28, 3.66, 4.06, 'bsq');
    const h = proj(x0 + gd + 0.64, y, 3.66), u = CAMP.f / Z0 * h.s;
    s += `<ellipse class="hoop" cx="${h.x.toFixed(1)}" cy="${h.y.toFixed(1)}" rx="${(0.23 * u).toFixed(1)}" ry="${(0.07 * u).toFixed(1)}"/><path class="hnet" d="M${(h.x - 0.21 * u).toFixed(1)} ${h.y.toFixed(1)}L${(h.x - 0.13 * u).toFixed(1)} ${(h.y + 0.4 * u).toFixed(1)}H${(h.x + 0.13 * u).toFixed(1)}L${(h.x + 0.21 * u).toFixed(1)} ${h.y.toFixed(1)}"/>`;
  }
  // on the floor along the far wall: blue benches, the ball cart, the score stand
  for (const y of [3.6, 14.4]) s += poly([[x0 + 0.47, y - 1.3, 0.47], [x0 + 0.77, y - 1.3, 0.47], [x0 + 0.77, y + 1.3, 0.47], [x0 + 0.47, y + 1.3, 0.47]], 'bench') + fw(x0 + 0.77, y - 1.3, y + 1.3, 0.05, 0.42, 'bench leg');
  s += fw(x0 + 1.3, -2.7, -1.7, 0.1, 1.0, 'cart');
  { const b = proj(x0 + 1.3, -2.2, 0.75), u = CAMP.f / Z0 * b.s; for (const [dx, dy] of [[-0.2, 0], [0.2, 0], [0, -0.3]]) s += `<circle class="cball" cx="${(b.x + dx * u).toFixed(1)}" cy="${(b.y + dy * u).toFixed(1)}" r="${(0.19 * u).toFixed(1)}"/>`; }
  s += fw(x0 + 1.5, 21.75, 23.05, 0.9, 1.6, 'score');
  // court lines
  for (const l of [[0, 0, 9, 0], [0, 18, 9, 18], [0, 0, 0, 18], [9, 0, 9, 18], [0, 6, 9, 6], [0, 12, 9, 12], [0, 9, 9, 9]]) s += line(...l);
  // the referee on his blue stand at the far post: he raises the arm on the side of the team that won the point (class ref-us / ref-opp)
  {
    const rx = -1.85, ry = 9, pz = 1.1;
    for (const [dx, dy] of [[-0.3, -0.32], [0.3, -0.32], [-0.3, 0.32], [0.3, 0.32]]) { const a = proj(rx + dx, ry + dy, 0), b = proj(rx + dx, ry + dy, pz); s += `<line class="rstand" x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}"/>`; }
    s += poly([[rx - 0.37, ry - 0.39, pz], [rx + 0.37, ry - 0.39, pz], [rx + 0.37, ry + 0.39, pz], [rx - 0.37, ry + 0.39, pz]], 'rplat');
    const f = proj(rx, ry, pz), u = CAMP.f / Z0 * f.s * 1.42, n = v => (v * u).toFixed(1);
    s += `<g class="ref" transform="translate(${f.x.toFixed(1)} ${f.y.toFixed(1)})">
      <rect x="${n(-0.16)}" y="${n(-0.96)}" width="${n(0.14)}" height="${n(0.96)}" rx="${n(0.04)}" class="rp"/><rect x="${n(0.02)}" y="${n(-0.96)}" width="${n(0.14)}" height="${n(0.96)}" rx="${n(0.04)}" class="rp"/>
      <rect x="${n(-0.27)}" y="${n(-1.5)}" width="${n(0.09)}" height="${n(0.58)}" rx="${n(0.04)}" class="rs arm us"/><rect x="${n(0.18)}" y="${n(-1.5)}" width="${n(0.09)}" height="${n(0.58)}" rx="${n(0.04)}" class="rs arm opp"/>
      <rect x="${n(-0.2)}" y="${n(-1.56)}" width="${n(0.4)}" height="${n(0.66)}" rx="${n(0.08)}" class="rs"/><rect x="${n(-0.025)}" y="${n(-1.5)}" width="${n(0.05)}" height="${n(0.36)}" class="rt"/>
      <circle cx="0" cy="${n(-1.72)}" r="${n(0.13)}" class="rh"/><path d="M${n(-0.13)} ${n(-1.74)}a${n(0.13)} ${n(0.13)} 0 0 1 ${n(0.26)} 0z" class="rhair"/></g>`;
  }
  const c = proj(4.5, 9);
  s += `<ellipse cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" rx="${(BOX.w * 0.6).toFixed(1)}" ry="${(BOX.h * 0.75).toFixed(1)}" fill="url(#gLight)"/>`;
  return s;
}
// spectators standing on the galleries behind the railing (the player wanted spectators in the background): three groups that bob a little
// out of step and jump up after our points (class cheer on the court)
function crowdSvg() {
  const {x0, y0, y1, gd, g} = HALL, uz = g + 0.32, k = CAMP.f / Z0, f1 = v => v.toFixed(1);
  const SH = ['#d8443c', '#f2c230', '#2f62c9', '#f4f4f4', '#2e9a6a', '#f07f22', '#3b3f4a', '#c94f8a', '#7a4fc0', '#e8e1d0', '#1f2a44'], HA = ['#2b2420', '#1c1a1a', '#5a3e2b', '#c99b5a', '#3a2d24'], SK = ['#f2cfae', '#e8bd98', '#d8a882', '#f6d9bf'];
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const grp = ['', '', ''];
  const person = (X, Y) => {
    const sc = 1.22 + rnd() * 0.16, b = proj(X, Y, uz + 1.2 * sc), h = proj(X, Y, uz + 1.68 * sc), u = k * b.s * sc, up = rnd() < 0.3, sh = SH[Math.floor(rnd() * SH.length)], sk = SK[Math.floor(rnd() * SK.length)];
    let o = `<ellipse cx="${f1(b.x)}" cy="${f1(b.y)}" rx="${f1(0.21 * u)}" ry="${f1(0.34 * u)}" fill="${sh}"/>`;
    if (up) o += `<rect x="${f1(b.x - 0.27 * u)}" y="${f1(h.y - 0.36 * u)}" width="${f1(0.08 * u)}" height="${f1(0.5 * u)}" rx="${f1(0.04 * u)}" fill="${sk}"/><rect x="${f1(b.x + 0.19 * u)}" y="${f1(h.y - 0.36 * u)}" width="${f1(0.08 * u)}" height="${f1(0.5 * u)}" rx="${f1(0.04 * u)}" fill="${sk}"/>`;
    o += `<circle cx="${f1(h.x)}" cy="${f1(h.y - 0.05 * u)}" r="${f1(0.13 * u)}" fill="${HA[Math.floor(rnd() * HA.length)]}"/><circle cx="${f1(h.x)}" cy="${f1(h.y + 0.025 * u)}" r="${f1(0.11 * u)}" fill="${sk}"/>`;
    grp[Math.floor(rnd() * 3)] += o;
  };
  for (const [dx, off] of [[0.45, 0], [0.98, 0.3]]) for (let y = y0 + gd + 0.4 + off; y < y1 - gd - 0.3; y += 0.62) if (rnd() > 0.16) person(x0 + dx, y + (rnd() - 0.5) * 0.14);
  for (const [Y, sg] of [[y0, 1], [y1, -1]]) for (const dd of [0.45, 0.98]) for (let x = x0 + 0.5; x < x0 + 9.5; x += 0.62) if (rnd() > 0.25) person(x, Y + sg * dd);
  return '<g class="crowd">' + grp.map((q, i) => `<g class="c${i}">${q}</g>`).join('') + '</g>';
}
// the net is drawn above our players (they stand behind it, seen from the camera) and below the opponent's. It is drawn a bit
// taller than real (1.2 to 2.75 m) so that it reads as a net from this camera, like in the game.
const NET_T = 2.75, NET_B = 1.2;
function netSvg() {
  const f = p => p.x.toFixed(1) + ',' + p.y.toFixed(1);
  const a = proj(-0.6, 9, NET_T), b = proj(9.6, 9, NET_T), c = proj(9.6, 9, NET_B), d = proj(-0.6, 9, NET_B);
  let s = '<defs><pattern id="gMesh" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><path d="M0 0H6M0 0V6" fill="none" stroke="rgba(24,24,24,.6)" stroke-width="1"/></pattern></defs>';
  s += `<polygon class="mesh" points="${[a, b, c, d].map(f).join(' ')}"/>`;
  s += `<line class="cord" x1="${d.x.toFixed(1)}" y1="${d.y.toFixed(1)}" x2="${c.x.toFixed(1)}" y2="${c.y.toFixed(1)}"/><line class="band" x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}"/>`;
  for (const x of [0, 9]) { const p0 = proj(x, 9, NET_T), p1 = proj(x, 9, NET_T + 0.8); s += `<line class="ant" x1="${p0.x.toFixed(1)}" y1="${p0.y.toFixed(1)}" x2="${p1.x.toFixed(1)}" y2="${p1.y.toFixed(1)}"/>`; }
  // steel posts with the blue padding round their lower part (like in the game)
  for (const x of [-0.85, 9.85]) {
    const p0 = proj(x, 9, 0), p1 = proj(x, 9, NET_T + 0.15), pp = proj(x, 9, 1.95);
    s += `<line class="post" x1="${p0.x.toFixed(1)}" y1="${p0.y.toFixed(1)}" x2="${p1.x.toFixed(1)}" y2="${p1.y.toFixed(1)}" stroke-width="${(7 * p0.s).toFixed(1)}"/>`;
    s += `<line class="pad" x1="${p0.x.toFixed(1)}" y1="${p0.y.toFixed(1)}" x2="${pp.x.toFixed(1)}" y2="${pp.y.toFixed(1)}" stroke-width="${(24 * p0.s).toFixed(1)}"/>`;
  }
  return s;
}
const $p = s => M.root.querySelector(s);
// the court gets the space between the score board and the player strip, as large as it fits
function fitStage() {
  if (!M || M.closed) return;
  if (M.svFit) M.svFit();
  const r = M.root, st = $p('#plStage'), bd = $p('.g-board'), bt = $p('.g-bot'); if (!st || !bd || !bt) return;
  const rb = r.getBoundingClientRect(); if (!rb.width || !rb.height) return;
  const top = bd.getBoundingClientRect().bottom - rb.top, bot = rb.bottom - bt.getBoundingClientRect().top;
  const pad = Math.max(4, rb.height * 0.01), fw = rb.width - 2 * pad, fh = Math.max(60, rb.height - top - bot - 2 * pad);
  const s = Math.min(fw / BOX.w, fh / BOX.h), w = BOX.w * s, h = BOX.h * s;
  st.style.width = w + 'px'; st.style.height = h + 'px'; st.style.left = (pad + (fw - w) / 2) + 'px'; st.style.top = (top + pad + (fh - h) / 2) + 'px';
  st.style.setProperty('--u', s.toFixed(4));
  r.style.setProperty('--topH', top.toFixed(0) + 'px'); r.style.setProperty('--botH', bot.toFixed(0) + 'px');
  r.classList.toggle('tiny', s < 0.5);
}

// ---------------------------------------------------------------- players on court
function slotPos(side, slot, serving) {
  if (side === 'us' && slot === 1 && serving) return proj(SERVE_US[0], SERVE_US[1]);
  if (side === 'opp' && slot === 1 && serving) return proj(SERVE_OPP[0], SERVE_OPP[1]);
  const c = (side === 'us' ? OUR : OPP)[slot]; return proj(c[0], c[1]);
}
function renderTokens(serving) {
  const layer = $p('#plLayer'); if (!layer) return;
  const lu = M.lineup;
  const want = new Set(Object.values(lu.slots).map(String));
  for (const [id, el] of Object.entries(M.tokens)) if (!want.has(id)) { el.remove(); delete M.tokens[id]; }
  for (const [slot, id] of Object.entries(lu.slots)) {
    const p = P(id); let el = M.tokens[id];
    if (!el) {
      el = document.createElement('button'); el.className = 'tok us'; el.dataset.id = id; el.type = 'button'; el.title = p.name;
      el.style.setProperty('--rc', ROLE_COL[p.isLibero ? 'Li' : p.role] || '#999');
      // the character's picture as a standee on the court (test, 02.11.2026), in the colours of its rarity
      const rg = RAR_GRAD[(p.ch && p.ch.rarity) || 'N'] || RAR_GRAD.N;
      el.style.setProperty('--r1', rg[0]); el.style.setProperty('--r2', rg[1]);
      // the name tag like the game (07.11.2026): the position's plate and the name in capitals, under the player at the ball only
      const rl = p.isLibero ? 'Li' : p.role;
      el.innerHTML = `<span class="disc std art">${HFH.ART.half(p.ch || p)}<span class="role">${rl}</span></span><span class="plate" data-noi18n><i class="ps" style="background-image:var(--mi-pos-${rl})" aria-hidden="true"></i><b>${esc(String(p.name).replace(/\s*\(.*$/, ''))}</b></span>`;
      el.addEventListener('click', () => onPlayerClick(p));
      layer.appendChild(el); M.tokens[id] = el;
    }
    setTokPos(el, slotPos('us', +slot, serving === 'us'), false);
  }
  for (let s = 1; s <= 6; s++) {
    let el = layer.querySelector(`.tok.opp[data-slot="${s}"]`);
    if (!el) { el = document.createElement('div'); el.className = 'tok opp'; el.dataset.slot = s; el.innerHTML = `<span class="disc"><span class="role">${s === 3 ? 'S' : s === 2 || s === 5 ? 'OP' : s === 6 ? 'MB' : 'WS'}</span></span>`; layer.appendChild(el); }
    setTokPos(el, slotPos('opp', s, serving === 'opp'), true);
  }
  if (M.r3) M.r3.lineup(lu.slots, serving);
}
function setTokPos(el, pos, opp) {
  el.style.left = pctX(pos.x); el.style.top = pctY(pos.y);
  el.style.setProperty('--s', pos.s.toFixed(3));
  // nearer players in front; our players behind the net, the opponent's in front of it
  el.style.zIndex = (opp ? 600 : 100) + Math.round(Math.max(0, Math.min(1, (pos.y - BOX.y0) / BOX.h)) * 290);
}
function bump(id) { setCur(id); const t = M.tokens[id]; if (t) { t.classList.remove('hit'); void t.offsetWidth; t.classList.add('hit'); } const c = M.cards[id]; if (c) { c.classList.remove('act'); void c.offsetWidth; c.classList.add('act'); } }
// the player at the ball: his name tag and the ring under him, like the game
function setCur(id) {
  if (!M) return;
  if (M.curId && M.curId !== id) { const o = M.tokens[M.curId]; if (o) o.classList.remove('cur'); }
  M.curId = id; const t = id && M.tokens[id]; if (t) t.classList.add('cur');
}

// ---------------------------------------------------------------- player strip at the bottom (like the game: picture, stamina, buffs)
// every player keeps his place; who comes in takes the place of the one who went out (same court position)
function stripOrder() {
  const on = Object.entries(M.lineup.slots).map(([s, id]) => [+s, +id]);
  if (!M.order.length) { M.order = on.slice().sort((a, b) => a[0] - b[0]).map(x => x[1]); M.slotOf = Object.fromEntries(on.map(([s, id]) => [id, s])); return; }
  const onIds = new Set(on.map(x => x[1])), fresh = on.filter(([, id]) => !M.order.includes(id)), prev = M.slotOf || {};
  for (let i = 0; i < M.order.length && fresh.length; i++) {
    if (onIds.has(M.order[i])) continue;
    let k = fresh.findIndex(([s]) => s === prev[M.order[i]]); if (k < 0) k = 0;
    M.order[i] = fresh[k][1]; fresh.splice(k, 1);
  }
  M.order = M.order.filter(id => onIds.has(id)).concat(fresh.map(x => x[1]));
  M.slotOf = Object.fromEntries(on.map(([s, id]) => [id, s]));
}
function renderStrip() {
  const host = $p('#plStrip'); if (!host || !M.lineup) return;
  stripOrder();
  const have = new Set(M.order.map(String));
  for (const [id, el] of Object.entries(M.cards)) if (!have.has(id)) { el.remove(); delete M.cards[id]; }
  M.order.forEach((id, i) => {
    let el = M.cards[id];
    if (!el) { el = makeCard(P(id)); M.cards[id] = el; }
    if (host.children[i] !== el) host.insertBefore(el, host.children[i] || null);
  });
}
function makeCard(p) {
  const el = document.createElement('button'); el.type = 'button'; el.className = 'g-card'; el.dataset.id = p.id; el.title = p.name; el.setAttribute('aria-label', p.name);
  el.style.setProperty('--rc', ROLE_COL[p.isLibero ? 'Li' : p.role] || '#999');
  el.innerHTML = `<span class="g-pic art">${HFH.ART.half(p.ch || p)}</span><span class="g-rl">${p.isLibero ? 'Li' : p.role}</span><span class="g-ult" data-noi18n>Ultimate</span>
    <span class="g-nm" data-noi18n>${esc(p.short)}</span><span class="g-dec" data-noi18n></span>
    <span class="g-st"><i class="g-bolt">${BOLT}</i><b>${Math.round(p.stamina)}</b><span class="g-bar"><i style="--f:${Math.max(0, Math.min(1, p.stamina / p.maxStamina)).toFixed(3)}"></i></span></span><span class="g-bfs"></span>`;
  el.addEventListener('click', () => onPlayerClick(p));
  return el;
}
function updateStrip(ev, actor) {
  if (!ev.stam) return;
  const prev = M.lastStam;
  for (const [id, el] of Object.entries(M.cards)) {
    const p = P(id), st = ev.stam[id]; if (st == null) continue;
    el.querySelector('.g-st b').textContent = Math.round(st);
    el.querySelector('.g-bar i').style.setProperty('--f', Math.max(0, Math.min(1, st / p.maxStamina)).toFixed(3));
    el.classList.toggle('low', st < 20);
    if (ev.ult) el.classList.toggle('ultready', !!ev.ult[id]);
    // like "Stamina -7" in the game: what the player at the ball lost, and bigger heals of anyone (everyone loses 1 per touch)
    if (prev && prev[id] != null && !fast()) { const d = Math.round(st - prev[id]); if ((d <= -2 && +id === actor) || d >= 3) dltLabel(el, d); }
  }
  M.lastStam = ev.stam;
  if (ev.buffs) for (const q of ev.buffs.players) {
    const el = M.cards[q.id]; if (!el) continue;
    const sig = q.list.map(e => (e.deb ? '-' : '+') + (e.kind === 'cd' ? 'cd' : e.stat) + (e.stacks || '')).join(',');
    if (el.dataset.bs !== sig) { el.dataset.bs = sig; el.querySelector('.g-bfs').innerHTML = buffIcons(q.list, P(q.id)); }
  }
}
// like the game: the skill a player uses shows on his card for a moment, with its symbol (an Ultimate in gold)
function cardSkill(ev) {
  if (fast()) return;
  const el = M.cards[ev.id]; if (!el) return;
  const old = el.querySelector('.g-skp'); if (old) old.remove();
  const t = document.createElement('span'); t.className = 'g-skp' + (ev.isUlt ? ' u' : ''); t.setAttribute('data-noi18n', '');
  t.innerHTML = `${skSym(ev.kind, ev.sub)}<b>${esc(tcase0(ev.skill))}</b>`;
  el.appendChild(t); setTimeout(() => t.remove(), Math.max(900, dur(1900)));
}
function dltLabel(el, d) {
  const t = document.createElement('span'); t.className = 'g-dlt ' + (d > 0 ? 'up' : 'dn'); t.setAttribute('data-noi18n', '');
  t.textContent = `${tx().stamina} ${d > 0 ? '+' : '−'}${Math.abs(d)}`;
  el.appendChild(t); setTimeout(() => t.remove(), Math.max(700, dur(1300)));
}
// small round buff symbols under the stamina bar: up to five, then "+n"
const MINI = {up: '<path d="M12 5 5.5 12H10v7h4v-7h4.5z"/>', dn: '<path d="M12 19 5.5 12H10V5h4v7h4.5z"/>', cd: '<circle cx="12" cy="12" r="7" fill="none" stroke-width="2.4"/><path d="M12 8v4.4l2.8 1.8" fill="none" stroke-width="2.4"/>', pw: '<path d="M6 18 15 9" stroke-width="3"/><circle cx="16.5" cy="7.5" r="3.4"/>'};
const MINI_CLS = {Power: 'atk', Quick: 'atk', Serve: 'atk', Offense: 'atk', PowerQuick: 'atk', Set: 'set', Block: 'def', Receive: 'def', Save: 'def', BlockPowerQuick: 'def', BlockQuick: 'def', AtkTech: 'tech', DefTech: 'tech', Awareness: 'sec', Strength: 'sec', Reflex: 'sec', Spirit: 'sec', Basic: 'all', PB: 'pb'};
function buffIcons(list, p) {
  const show = list.slice(0, 5), more = list.length - show.length, B = HFH.BUFF_IMG && HFH.BUFF_IMG.fx;
  return show.map(e => {
    const n = e.max && e.stacks > 1 ? `<b class="bin">${e.stacks}</b>` : '';
    if (B) { const u = B[fxKey(e, p)] || B.hex; return `<i class="bi gm${e.deb ? ' deb' : ''}"><img src="${u}" alt="" draggable="false"></i>${n}`; }
    const k = e.kind === 'cd' ? 'cd' : e.stat === 'PB' ? 'pw' : e.deb ? 'dn' : 'up'; const c = e.deb ? 'deb' : e.kind === 'cd' ? 'cdx' : (MINI_CLS[e.stat] || 'all'); return `<i class="bi ${c}"><svg viewBox="0 0 24 24" aria-hidden="true">${MINI[k]}</svg></i>${n}`;
  }).join('') + (more > 0 ? `<i class="bi more">+${more}</i>` : '');
}
function stagePick(e) {
  if (!M || !M.tokenPick || !M.root.classList.contains('choosing') || !$p('#plDock').dataset.kind) return;
  if (e.target.closest && e.target.closest('.tok, .g-card, .pl-dock, button')) return;
  let best = null, bd = Infinity;
  for (const el of Object.values(M.tokens)) {
    if (!el.classList.contains('cand')) continue;
    const r = el.getBoundingClientRect(); if (!r.width) continue;
    const dd = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height * 0.45));
    if (dd < bd) { bd = dd; best = el; }
  }
  if (best && bd < Math.max(70, best.getBoundingClientRect().height * 0.9)) onPlayerClick(P(+best.dataset.id));
}
function onPlayerClick(p) {
  if (!M) return;
  if ($p('#plDock').dataset.kind) { if (M.tokenPick) M.tokenPick(p); return; }
  openBuffs(p.id);
}

// ---------------------------------------------------------------- ball
function placeBall(pt) {
  if (pt.w) M.ballW = pt.w.slice();
  if (M.r3 && pt.w) M.r3.ballAt(pt.w);
  M.ball = {x: pt.x, y: pt.y, fx: pt.fx != null ? pt.fx : pt.x, fy: pt.fy != null ? pt.fy : pt.y};
  const b = $p('#plBall'), sh = $p('#plShadow');
  b.style.left = pctX(M.ball.x); b.style.top = pctY(M.ball.y);
  sh.style.left = pctX(M.ball.fx); sh.style.top = pctY(M.ball.fy);
}
function flyBall(to, ms, height) {
  if (window.__plTrace && to.w) window.__plTrace.push({fly: to.w.slice()}); // test hook (test/play_block.js)
  return new Promise(res => {
    const from = Object.assign({}, M.ball), b = $p('#plBall'), sh = $p('#plShadow');
    const tfx = to.fx != null ? to.fx : to.x, tfy = to.fy != null ? to.fy : to.y;
    if (!ms) { placeBall(to); return res(); }
    if (to.w) M.ballW = to.w.slice();
    if (M.r3 && to.w) {
      // 3D: the ball flies in the 3D world, on its clock; the flat ball is not shown, it only remembers where it ends
      M.r3.ballTo(to.w, ms, (height == null ? 120 : height) / 42);
      if (M.r3.wait) { const m = M; M.r3.wait(ms).then(() => { if (M === m && !m.closed) m.ball = {x: to.x, y: to.y, fx: tfx, fy: tfy}; res(); }); return; }
    }
    const t0 = performance.now(), h = (height == null ? 120 : height) * ARC;
    const step = now => {
      if (!M || M.closed) return res();
      const t = Math.min(1, (now - t0) / ms);
      const x = from.x + (to.x - from.x) * t, y = from.y + (to.y - from.y) * t - h * 4 * t * (1 - t);
      b.style.left = pctX(x); b.style.top = pctY(y);
      sh.style.left = pctX(from.fx + (tfx - from.fx) * t); sh.style.top = pctY(from.fy + (tfy - from.fy) * t);
      sh.style.opacity = String(0.55 - 0.35 * Math.sin(Math.PI * t));
      if (t < 1) requestAnimationFrame(step); else { M.ball = {x: to.x, y: to.y, fx: tfx, fy: tfy}; res(); }
    };
    requestAnimationFrame(step);
  });
}
// 3D: how long the ball flies to a touch and how high its arc is (in the units of flyBall, 42 = 1 m above the straight line), from
// what the touch before it was. A serve is tossed and hit inside the server's own motion.
function fl3(kind, prev, down) {
  const pk = prev ? prev.kind : null;
  if (kind === 'serve') return {ms: T3D.serve, arc: 110};
  if (kind === 'receive' || kind === 'save' || kind === 'free') {
    if (pk === 'serve') return {ms: 1050, arc: 38};          // the serve's flight over the net
    if (down || pk === 'spike' || pk === 'dump') return {ms: 400, arc: 5};  // an attack comes fast and flat
    if (pk === 'block') return {ms: 520, arc: 30};           // off the block
    return {ms: 800, arc: 90};
  }
  if (kind === 'set') return {ms: 950, arc: 95};              // the pass to the setter, high
  if (kind === 'spike') return {ms: T3D.spike, arc: 105};     // the set to the attacker
  if (kind === 'dump') return {ms: T3D.dump, arc: 60};
  if (kind === 'block') return {ms: T3D.block, arc: 40};      // (attack and block: still the old timing)
  return {ms: T3D[kind] || 500, arc: 80};
}
// 3D: the ball's time from the attacker's hand to the block
const FB3 = 180;
// the other side's attack that waited for our blockers: its motion and the set's flight start, nothing is waited for here
function oppSpikeStart() {
  const ev = M.heldSpike; M.heldSpike = null;
  renderHud(ev); updateStrip(ev);
  let pt = oppTouchPt('spike'); M.spikeDown = null; M.lastAtkX = pt.w[0];
  const fl = fl3('spike', M.prevTouch, false); let ms = dur(fl.ms);
  const hit = M.r3.opp('spike', {to: pt.w, ms, plan: true, sub: ev.sub, crit: !!ev.crit}); if (hit) pt = hp(hit[0], hit[1], hit[2]); if (M.r3.lastMs) ms = M.r3.lastMs() || ms;
  const run = {ev, end: M.r3.clock() + ms, fly: flyBall(pt, ms, fl.arc)};
  M.spikeRun = run; return run;
}
function oppSpikeDone(run) { const ev = run.ev; M.prevTouch = {kind: 'spike', mine: false}; say({kind: 'opp', o: ev.kind, sub: ev.sub, crit: ev.crit, perfect: ev.perfect}); }
function oppTouchPt(kind) {
  const r = (a, b) => a + Math.random() * (b - a);
  if (kind === 'serve') return hp(SERVE_OPP[0], SERVE_OPP[1], 2.2);
  if (kind === 'receive' && M && M.serveDst) { const d = M.serveDst; M.serveDst = null; return d; } // where the serve came down (3D)
  if (kind === 'receive' || kind === 'save') return hp(r(1.2, 7.8), r(2, 4), 1);
  if (kind === 'set') return hp(r(5, 6.5), 7.6, 2.6);
  if (kind === 'free') return hp(r(2, 7), r(3, 5.5), 1.2);
  return hp(r(1.5, 7.5), 7.9, 3.1);
}

// ---------------------------------------------------------------- animation of one engine event
async function animate(ev) {
  if (!M) return;
  // the match can be left (or started again) while an animation waits; nothing may touch it after that
  const m0 = M, gone = () => M !== m0 || m0.closed;
  if (window.__plTrace) window.__plTrace.push({ev: ev.type, kind: ev.kind || null, res: ev.res || null, how: ev.how || null, mine: ev.mine, follow: !!ev.follow});
  // 3D, attack and block together (11.11.2026): the other side's attack waits for our choice of blockers (heldSpike) and then runs
  // with the block, so the blockers are in the air when the ball is hit. If no block of ours follows, it is played first.
  if (M.heldSpike && !(ev.type === 'act' && ev.kind === 'block')) { const sp = M.heldSpike; M.heldSpike = null; sp.held = true; await animate(sp); if (gone()) return; }
  switch (ev.type) {
    case 'turn': {
      M.spikeDown = null; M.lineup = ev.lineup; renderTokens(ev.serving); renderStrip(); updateStrip(ev); renderHud(ev); renderBench(); buffToasts(ev);
      // in 3D the server holds the ball in front of him at hip height (08.11.2026: at 2.4 it sat on his head); the serve tosses it up
      M.serveDst = null; M.prevTouch = null; M.serveAim = null;
      placeBall(ev.serving === 'us' ? hp(SERVE_US[0], SERVE_US[1] - (M.r3 ? 0.35 : 0), M.r3 ? 1.05 : 2.4) : hp(SERVE_OPP[0], SERVE_OPP[1] + (M.r3 ? 0.35 : 0), M.r3 ? 1.05 : 2.4));
      say({kind: 'rally', rally: ev.rally, us: ev.us, opp: ev.opp, serving: ev.serving}, true);
      await vsleep(dur(350));
      // 3D with the game's camera: before the first serve the flight through the hall of the game (StageStartLens1)
      if (!M.introDone) { M.introDone = true; if (M.r3 && M.r3.intro) { const w = M.r3.intro(); if (w) await vsleep(w); } }
      if (M.r3 && M.r3.serverMs) { const w = M.r3.serverMs(); if (w) await vsleep(w); } // 3D: the server walks to his place first
      break;
    }
    case 'lineup': M.lineup = ev.lineup; renderTokens(); renderStrip(); renderBench(); await sleep(dur(250)); break;
    case 'sub': { const a = P(ev.inId), b = ev.outId ? P(ev.outId) : null; say({kind: 'sub', a: a ? a.short : '?', b: b ? b.short : '?'}); await sleep(dur(250)); break; }
    case 'act': {
      const p = P(ev.id);
      // a blocker who only jumps with the leading blocker: he jumps, the block's number is the leader's alone
      if (ev.follow) {
        bump(ev.id); updateStrip(ev);
        if (M.r3) { const c = OUR[ev.slot] || [4.5, 11], run = M.heldSpike ? oppSpikeStart() : M.spikeRun; M.r3.act(ev.id, 'block', {to: [c[0], 9.35, 2.9], ms: run ? Math.max(120, run.end - M.r3.clock()) + dur(FB3) : dur(T3D.block)}); }
        if (M.capEv && M.capEv.kind === 'block') { M.capEv.fol = (M.capEv.fol || []).concat(p.short); caption(M.capEv); if (settings.log) renderLog(); }
        if (!M.r3) await sleep(dur(60)); break;
      }
      const mate = ev.mate ? P(ev.mate) : null;
      if (ev.isUlt && settings.speed < 4) { await cutIn(p, ev.skill, mate, ev.kind, ev.sub); if (gone()) return; }
      const c = ev.kind === 'serve' ? SERVE_US : (OUR[ev.slot] || [4.5, 14]);
      // 3D: a block goes to where the blocker really stands at the net (he side-steps to the attack, 08.11.2026)
      const bx = M.r3 && ev.kind === 'block' && M.r3.posOf ? M.r3.posOf(ev.id) : null;
      const wx = ev.kind === 'set' ? Math.min(7.6, Math.max(1.4, c[0])) : bx ? bx[0] : c[0];
      // 3D: an attack is hit at the net (a back-row player at the 3 m line), not from his spot at the back (08.11.2026, test video)
      const wy = ev.kind === 'block' ? 9.35 : ev.kind === 'set' ? Math.min(c[1], 11) : M.r3 && (ev.kind === 'spike' || ev.kind === 'dump') ? (c[1] > 13 ? 12.3 : 10.1) : c[1];
      if (ev.kind === 'spike' || ev.kind === 'dump') M.lastAtkX = wx;
      const z = ev.kind === 'spike' || ev.kind === 'dump' ? 3.1 : ev.kind === 'block' ? (M.r3 ? 3.5 : 2.9) : ev.kind === 'set' ? 2.5 : ev.kind === 'serve' ? 2.2 : 0.9;
      let target = hp(wx, wy, z);
      bump(ev.id);
      // 06.11.2026 (the user: a blocked ball always flew behind the blockers first): a spike only flies to the net, where it goes
      // from there the next event decides (the block, a receive, the point); a receive or save right after it takes it fast and
      // low like the spike itself
      const down = M.spikeDown && (ev.kind === 'receive' || ev.kind === 'save'); M.spikeDown = null;
      // 3D, the ball's way (11.11.2026): every touch is ONE flight from the last contact straight to this player's contact, and it
      // lasts as long as that flight takes (fl3); the player's motion is timed to it. Before, the ball first flew to a spot (the
      // serve's landing point, the net after a set) and then made a second arc in place while the player's motion ran.
      const fl = M.r3 ? fl3(ev.kind, M.prevTouch, down) : null;
      let ms = dur(fl ? fl.ms : ev.kind === 'serve' ? 160 : down ? 260 : 420);
      // our block against the other side's attack: the attack starts now (if a blocker who jumps along has not started it), the
      // block's contact comes FB3 after the attacker's
      const run = M.r3 && ev.kind === 'block' ? (M.heldSpike ? oppSpikeStart() : M.spikeRun) : null; M.spikeRun = null;
      if (run) ms = Math.max(120, run.end - M.r3.clock()) + dur(FB3);
      if (M.r3) { const hit = M.r3.act(ev.id, ev.kind, {to: [wx, wy, z], ms, plan: true, ult: !!ev.isUlt, sub: ev.sub, sk: !!ev.skill, crit: !!ev.crit, svk: ev.kind === 'serve' ? serveKind(p) : null}); if (hit) target = hp(hit[0], hit[1], hit[2]); if (M.r3.lastMs) ms = M.r3.lastMs() || ms; } // the ball goes where his hands meet it (3D)
      // 3D (12.11.2026, the user: "manchmal sliden die setter einfach zum ball"): like in the game the setter starts to his spot while
      // the ball comes to the receive, and the attacker to his while the set goes up, so they run there instead of being pushed
      if (M.r3 && M.r3.prep) {
        const spot = (pl, kind) => { const c = OUR[pl.slot] || [4.5, 14]; return kind === 'set' ? [Math.min(7.6, Math.max(1.4, c[0])), Math.min(c[1], 11), 2.5] : [c[0], c[1] > 13 ? 12.3 : 10.1, 3.1]; };
        const st = M.pending && M.pending.kind === 'attack' && M.pending.setter;
        if ((ev.kind === 'receive' || ev.kind === 'block') && st && st.id !== ev.id) M.r3.prep(st.id, 'set', spot(st, 'set'));
        const nx = ev.kind === 'set' ? M.queue.find(e => e.type === 'act' && !e.follow) : null;
        if (nx && (nx.kind === 'spike' || nx.kind === 'dump') && nx.id !== ev.id) M.r3.prep(nx.id, nx.kind, spot(nx, nx.kind));
      }
      if (run) { await run.fly; if (gone()) return; oppSpikeDone(run); await flyBall(target, dur(FB3), 4); }
      else await flyBall(target, ms, fl ? fl.arc : down ? 25 : ev.kind === 'set' ? 70 : ev.kind === 'block' ? 40 : 110);
      if (gone()) return;
      M.prevTouch = {kind: ev.kind, mine: true};
      updateStrip(ev, ev.id); renderHud(ev); buffToasts(ev);
      popup(target, ev);
      say({kind: ev.kind, sub: ev.sub, id: ev.id, who: mate ? mate.short + ' + ' + p.short : p.short, rc: ROLE_COL[p.isLibero ? 'Li' : p.role], skill: ev.skill, ult: ev.isUlt, crit: ev.crit, q: ev.q, timing: ev.kind === 'serve' ? ev.timing : null, value: ev.power});
      if (ev.skill) cardSkill(ev);
      if (ev.kind === 'serve') {
        // a serve goes where you aimed it (Left / Center / Right)
        const xr = M.serveTo ? SERVE_X[M.serveTo] : [1, 8]; M.serveTo = null;
        // 3D: the serve's flight belongs to whoever takes it (the next event); only the spot is fixed here
        const dst = hp(xr[0] + Math.random() * (xr[1] - xr[0]), 2 + Math.random() * 4.5, M.r3 ? 1 : 0.8); if (M.r3) M.serveDst = dst; else { await flyBall(dst, dur(520), 150); if (gone()) return; }
      } else if (ev.kind === 'spike' || ev.kind === 'dump') M.spikeDown = {from: 'us'};
      if (ev.kind === 'serve') renderTokens();
      if (!M.r3) await sleep(dur(130));
      break;
    }
    case 'opp': {
      if (M.r3 && ev.kind === 'spike' && !ev.held && !M.queue.length && M.pending && M.pending.kind === 'block') { M.heldSpike = ev; break; }
      renderHud(ev); updateStrip(ev);

      // 3D: the other side blocks where our attack comes, the ball at the height of the hands in the jump
      let pt = M.r3 && ev.kind === 'block' && M.lastAtkX != null ? hp(M.lastAtkX, 8.6, 3.5) : oppTouchPt(ev.kind); const down = M.spikeDown && ev.kind === 'receive'; M.spikeDown = null;
      if (ev.kind === 'spike') M.lastAtkX = pt.w[0];
      const fl = M.r3 ? fl3(ev.kind, M.prevTouch, down) : null;
      let ms = dur(fl ? fl.ms : ev.kind === 'serve' ? 150 : down ? 260 : 360);
      if (M.r3) { const hit = M.r3.opp(ev.kind, {to: pt.w, ms, plan: true, sub: ev.sub, crit: !!ev.crit}); if (hit) pt = hp(hit[0], hit[1], hit[2]); if (M.r3.lastMs) ms = M.r3.lastMs() || ms; }
      await flyBall(pt, ms, fl ? fl.arc : down ? 25 : ev.kind === 'set' ? 60 : 100);
      if (gone()) return;
      M.prevTouch = {kind: ev.kind, mine: false};
      say({kind: 'opp', o: ev.kind, sub: ev.sub, crit: ev.crit, perfect: ev.perfect});
      if (ev.kind === 'spike') M.spikeDown = {from: 'opp'};
      else if (ev.kind === 'serve') { if (!M.r3) { const dst = hp(1.5 + Math.random() * 6, 14 + Math.random() * 3, 1); await flyBall(dst, dur(520), 150); if (gone()) return; } renderTokens(); }
      else if (ev.kind === 'free' && !M.r3) { const dst = hp(2 + Math.random() * 5, 12 + Math.random() * 3, 1.4); await flyBall(dst, dur(520), 120); }
      break;
    }
    case 'blockEnd': {
      const T = tx();
      if (ev.res === 'miss' || ev.res === 'thru') M.spikeDown = {from: 'opp'};
      if (ev.res === 'kill') showFloat(T.res.kill, 'good');
      say({kind: 'res', res: ev.res}); await vsleep(dur(M.r3 ? 60 : 150)); break;
    }
    case 'note': showFloat('BAD', 'bad'); say({kind: 'res', res: 'recBad'}); await vsleep(dur(M.r3 ? 60 : 200)); break;
    case 'spikeRes': break;
    case 'point': {
      renderHud(ev);
      // a block point drops close to the net on the attacker's side, any other point anywhere in the court
      const blk = ev.how === 'block'; M.spikeDown = null;
      const pt = ev.mine ? hp(1.2 + Math.random() * 6.6, blk ? 5.8 + Math.random() * 2.8 : 1 + Math.random() * 6, 0) : hp(1.2 + Math.random() * 6.6, blk ? 9.4 + Math.random() * 2.6 : 11.5 + Math.random() * 5.5, 0);
      // 3D: the ball takes as long to the floor as the way is long (an ace flies the whole court), not always 0.3 s
      { let pms = 300, arc = 20; if (M.r3 && M.r3.ballPos) { const b = M.r3.ballPos(), d = Math.hypot(pt.w[0] - b[0], pt.w[1] - b[1], b[2]), sv = M.prevTouch && M.prevTouch.kind === 'serve'; pms = Math.max(280, Math.min(1100, d / (sv ? 13 : 17) * 1000)); arc = sv ? 30 : d > 6 ? 14 : 4; }
        await flyBall(pt, dur(pms), arc); }
      if (gone()) return;
      if (M.r3) M.r3.point(ev.mine);
      if (ev.mine) cheerCrowd();
      refSignal(ev.mine);
      say({kind: 'point', mine: ev.mine, us: ev.us, opp: ev.opp});
      // like the game: our point first the celebration, then the score board with the flipping digits (video 01.11.2026)
      if (fxOn()) {
        if (ev.mine) { await sleep(dur(250)); if (gone()) return; await celebrate(ev); if (gone()) return; }
        await pointBoard(ev);
        break;
      }
      const T = tx(); banner(ev.mine ? T.banWin : T.banLose, ev.mine ? 'win' : 'lose');
      await sleep(dur(800));
      break;
    }
    case 'banner': {
      renderHud(ev); say({kind: 'awaken'});
      if (fxOn()) { await awakenFx(ev); break; }
      banner(tx().banAwake, ev.cls); await sleep(dur(700)); break;
    }
  }
}
function popup(pt, ev) {
  if (fast()) return;
  const layer = $p('#plLayer'), old = layer.querySelectorAll('.pop'); if (old.length > 1) old[0].remove();
  const el = document.createElement('div'); el.setAttribute('data-noi18n', '');
  el.className = 'pop' + (ev.crit ? ' crit' : '') + (ev.isUlt ? ' ult' : '');
  if (camProj && pt.w) pt = hp(pt.w[0], pt.w[1], pt.w[2]); // the camera has moved since the action began
  el.style.left = pctX(pt.x); el.style.top = pctY(pt.y);
  // the game writes the quality under the number: PERFECT, NORMAL or BAD (every action since 4.57)
  // the same word as in the line at the bottom: the serve's timing when it was not NORMAL, otherwise the action's result
  const tm = ev.kind === 'serve' && ev.timing && ev.timing !== 'NORMAL' ? ev.timing : ev.q ? (HFH.Q_WORD[ev.q] || 'NORMAL') : ev.kind === 'serve' && ev.timing ? ev.timing : (ev.kind === 'receive' || ev.kind === 'block') && ev.crit ? 'PERFECT' : '';
  el.innerHTML = `<span class="pv"><i class="pic" aria-hidden="true"></i><b>${fmt(ev.power)}</b></span>${tm ? (tm === 'PERFECT' ? '<span class="tm perfect img" role="img" aria-label="PERFECT"></span>' : `<span class="tm ${tm.toLowerCase()}">${tm}</span>`) : ''}`;
  layer.appendChild(el);
  setTimeout(() => el.remove(), Math.max(500, dur(1300)));
}
function showFloat(text, cls) {
  if (fast()) return;
  const layer = $p('#plLayer'), el = document.createElement('div'); el.setAttribute('data-noi18n', '');
  el.className = 'flt ' + (cls || ''); el.textContent = text;
  el.style.left = pctX(M.ball.x); el.style.top = pctY(M.ball.y);
  layer.appendChild(el); setTimeout(() => el.remove(), Math.max(400, dur(1100)));
}
async function cutIn(p, skill, mate, kind, sub) {
  const el = $p('#plCut');
  el.style.setProperty('--rc', ROLE_COL[p.isLibero ? 'Li' : p.role] || '#ff7a2f');
  el.innerHTML = `<div class="band"><span class="k">Ultimate</span><b>${skSym(kind, sub)}${esc(tcase0(skill || ''))}</b><span class="who">${esc(mate ? mate.name + ' + ' + p.name : p.name)}</span></div>`;
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  await sleep(dur(900));
  el.classList.remove('show');
}
function banner(text, cls) {
  if (fast()) return;
  const el = $p('#plBanner'); el.className = 'pl-banner ' + (cls || ''); el.textContent = text;
  void el.offsetWidth; el.classList.add('show'); setTimeout(() => el && el.classList.remove('show'), Math.max(500, dur(900)));
}
// a short message in the middle, like "Enable Auto Play" in the game
function message(text) {
  const el = $p('#plMsg'); if (!el) return; el.textContent = text;
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  clearTimeout(M.msgT); M.msgT = setTimeout(() => el.classList.remove('show'), 1400);
}

// ---------------------------------------------------------------- the game's UI animations, from the CC video (01.11.2026)
// After a point: for our point first the celebration (players with a light blue streak, bottom left, about 1 s), then the score
// board in the middle on black: "Team VS Opponent", five orange flip cards (our points, the white set card, their points), the
// changed digit flips over, below it the scorer's card ("Spike Kill", "Block Kill" and his name), behind it a glowing ball; at the
// end it zooms away and a ball wipes back to the court (about 2 s). Team Morale Awakening: lightning from the left, the slanted
// golden writing with speed lines, then the players on court in slanted panels with "All Team Stat +20%". Choose Spiker and
// Choose Blocker: the court goes dark, rings light up under the candidates, also on auto for a moment.
// A tap skips the point board and the awakening. Off in the settings, from 3x speed and with reduced motion.
const fxOn = () => settings.fx !== false && !fast() && !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
const KILL = {spike: 'Spike Kill', block: 'Block Kill', dump: 'Dump Kill', serve: 'Service Ace'};
function fxPlay(cls, html, ms, init) {
  return new Promise(res => {
    const host = M && $p('#plFx'); if (!host) { res(); return; }
    const el = document.createElement('div'); el.className = 'fx ' + cls; el.innerHTML = html;
    el.style.setProperty('--fxd', Math.max(0.2, ms / 1000).toFixed(3) + 's');
    host.hidden = false; host.appendChild(el); if (init) init(el);
    let done = false, t = 0;
    const end = () => { if (done) return; done = true; clearTimeout(t); el.remove(); if (!host.children.length) host.hidden = true; res(); };
    t = setTimeout(end, ms);
    el.addEventListener('click', end);
  });
}
const fxArt = p => `<span class="art fx-art">${HFH.ART.half(p.ch || p)}</span>`;
// a split-flap card: the old digit, the top half falls and shows the new one
function flipCard(a, b, cls) {
  const h = (k, d) => `<i class="h ${k}"><s>${d}</s></i>`;
  return `<span class="fx-fl${cls ? ' ' + cls : ''}${a !== b ? ' go' : ''}">${h('t', b)}${h('b', a)}${a !== b ? h('ft', a) + h('fb', b) : ''}</span>`;
}
async function celebrate(ev) {
  const sc = ev.by ? P(ev.by) : null;
  const who = [sc, ...M.sim.court().filter(p => p !== sc && !p.isLibero)].filter(Boolean).slice(0, 3);
  if (!who.length) return;
  await fxPlay('fx-cel', `<i class="streak"></i><i class="streak s2"></i><div class="cel">${who.map((p, i) => `<span class="cp c${i}">${fxArt(p)}</span>`).join('')}</div>`, dur(1100));
}
async function pointBoard(ev) {
  const T = tx(), dd = n => String(Math.max(0, Math.min(99, n))).padStart(2, '0');
  const a = dd(ev.mine ? ev.us - 1 : ev.us), b = dd(ev.us), c = dd(ev.mine ? ev.opp : ev.opp - 1), d = dd(ev.opp);
  const sc = ev.mine && ev.by ? P(ev.by) : null;
  const pic = sc ? fxArt(sc) : `<span class="kb"><svg viewBox="0 0 24 24" aria-hidden="true">${VBALL}</svg></span>`;
  await fxPlay('fx-pt ' + (ev.mine ? 'us' : 'opp'), `<i class="bg"></i><i class="glow"><svg viewBox="0 0 24 24" aria-hidden="true">${VBALL}</svg></i>
    <div class="fx-board">
      <div class="fx-head" data-noi18n><b>${esc(M.opts.name || T.us)}</b><span>VS</span><b>${esc(oppName())}</b></div>
      <div class="fx-digits">${flipCard(a[0], b[0])}${flipCard(a[1], b[1])}${flipCard('1', '1', 'set')}${flipCard(c[0], d[0])}${flipCard(c[1], d[1])}</div>
      <div class="fx-kill ${ev.mine ? 'us' : 'opp'}"><span class="kp">${pic}</span><b>${KILL[ev.how] || KILL.spike}</b><small data-noi18n>${esc(sc ? sc.name : oppName())}</small></div>
    </div><i class="wipe"></i>`, dur(2000), el => {
    // as large as in the game: the board about four fifths of the picture high (its layout size, the animation scales it)
    const b = el.querySelector('.fx-board'), H = el.clientHeight, W = el.clientWidth;
    if (b && b.offsetHeight && H) b.style.setProperty('--bz', Math.max(1, Math.min(W * 0.9 / b.offsetWidth, H * 0.8 / b.offsetHeight)).toFixed(3));
  });
}
const BOLTS = ['M0 22 6 18 10 25 16 17 22 26 28 19 34 27 40 21 47 28 54 22', 'M0 33 5 36 9 29 15 38 20 31 27 40 33 34 38 39', 'M0 12 7 15 12 8 18 16 24 10 29 14', 'M0 44 8 41 13 48 19 42 26 50 31 45', 'M16 17 19 11 23 9', 'M27 40 29 46 33 49'];
async function awakenFx(ev) {
  const T = tx(), pct = M.sim.cc.awakening ? M.sim.cc.awakening.statPct : null;
  const team = M.sim.court().slice().sort((x, y) => (x.slot || 0) - (y.slot || 0)).slice(0, 6);
  await fxPlay('fx-aw', `<i class="tint"></i>
    <svg class="bolt" viewBox="0 0 100 60" preserveAspectRatio="xMinYMid slice" aria-hidden="true">${BOLTS.map((d, i) => `<path d="${d}" pathLength="100" style="--i:${i}"/>`).join('')}</svg>
    <div class="lines">${[0, 1, 2, 3, 4, 5, 6].map(i => `<i class="ln l${i}"></i>`).join('')}</div>
    <div class="aw-t"><b>Team Morale</b><b>Awakening</b></div>
    <div class="aw-team">${team.map((p, i) => `<span class="ap" style="--i:${i};--rc:${ROLE_COL[p.isLibero ? 'Li' : p.role] || '#ff8a3d'}">${fxArt(p)}</span>`).join('')}</div>
    ${pct != null ? `<div class="aw-cap"><b>${esc(T.awTeam(pct))}</b><small>Team Morale Awakening</small></div>` : ''}`, dur(2300));
}
// on auto: the dark court with "Choose Spiker" for a moment, the picked player marked
async function flashChoose(req) {
  const m = M;
  const ids = req.kind === 'attack' ? (req.cands || []).map(c => c.id) : (req.front || []).map(b => b.id);
  const pick = req.kind === 'attack' ? (req.def.attacker ? [req.def.attacker.id] : []) : (req.def.blockers || []).map(b => b.id);
  M.root.classList.add('choosing'); showAsk(req.kind); markCands(ids, pick, null);
  await sleep(dur(450));
  if (M !== m || m.closed) return;
  M.root.classList.remove('choosing');
  for (const el of Object.values(M.tokens)) el.classList.remove('cand', 'picked');
  for (const el of Object.values(M.cards)) el.classList.remove('cand', 'picked', 'dim');
  const a = $p('#plAsk'); if (a) a.classList.remove('on');
}
// the emblem of the side that scored lights up
function flashTeam(side) {
  const t = $p('.g-team.' + side); if (!t) return;
  t.classList.remove('flash'); void t.offsetWidth; t.classList.add('flash');
}

// ---------------------------------------------------------------- what happens right now, with its value (test, 02.11.2026), and the log
const OWN = {serve: 1, receive: 1, set: 1, spike: 1, dump: 1, block: 1, save: 1};
function say(o, quiet) {
  o.rally = M.sim.rally;
  M.log.push(o); if (M.log.length > 400) M.log.splice(0, M.log.length - 400);
  // a result (block, failed receive, point) is added to the action that caused it, so the line keeps the action's value
  const cur = M.capEv;
  if (!quiet && (o.kind === 'res' || o.kind === 'point') && cur && !cur.tail && (OWN[cur.kind] || cur.kind === 'opp')) { cur.tail = o; caption(cur); }
  else if (!quiet) caption(o);
  if (settings.log) renderLog();
}
function capHtml(o, inLog) {
  return capOne(o, inLog) + (!inLog && o.tail ? `<span class="c-to">→</span>${capOne(o.tail, inLog)}` : '');
}
function capOne(o, inLog) {
  const T = tx();
  const val = !inLog && o.value > 0 ? `<b class="c-val">${fmt(o.value)}</b>` : '';
  const tags = [];
  // how the action went (05.11.2026): PERFECT, NORMAL or BAD like the words in the game; a serve with a chosen timing shows the
  // timing. The crit has its own mark next to it: since 4.63.327 a crit and PERFECT come independently of each other (rule perfectReal).
  const qw = o.kind === 'serve' && o.timing && o.timing !== 'NORMAL' ? o.timing : o.q ? (HFH.Q_WORD[o.q] || 'NORMAL') : null;
  if (qw && OWN[o.kind]) tags.push(`<em class="c-tag ${qw.toLowerCase()}">${qw}</em>`);
  if (o.crit) tags.push(`<em class="c-tag crit">${esc(T.crit)}</em>`);
  switch (o.kind) {
    case 'serve': case 'receive': case 'set': case 'spike': case 'dump': case 'block': case 'save': {
      const sk = o.skill ? `<span class="c-sk ${o.ult ? 'u' : ''}">${skSym(o.kind, o.sub)}${esc(tcase0(o.skill))}${o.ult ? '<em>ULT</em>' : ''}</span>` : `<span class="c-sk none">${esc(T.noSkill)}</span>`;
      const fol = o.fol && o.fol.length ? `<span class="c-fol">${esc((o.fol.length > 1 ? T.fols : T.fol)(o.fol.join(T.and)))}</span>` : '';
      return `<span class="c-who" style="--rc:${o.rc || '#9fb0cc'}">${esc(o.who)}</span><span class="c-v">${esc(T.v[o.kind])}</span>${sk}${val}${tags.join('')}${fol}`;
    }
    case 'opp': {
      if (o.o === 'spike' && o.sub) tags.unshift(`<em class="c-tag">${o.sub === 'quick' ? 'Quick' : 'Power'}</em>`);
      if (o.o === 'receive' && o.perfect) tags.unshift('<em class="c-tag perfect">PERFECT</em>');
      return `<span class="c-who opp">${esc(T.o[o.o] || T.o.spike)}</span>${tags.join('')}`;
    }
    case 'res': return `<span class="c-res ${o.res}">${esc(T.res[o.res] || '')}</span>`;
    case 'point': return `<span class="c-pt ${o.mine ? 'win' : 'lose'}">${esc(o.mine ? T.pt(o.us, o.opp) : T.ptx(o.us, o.opp))}</span>`;
    case 'sub': return `<span class="c-sub">${esc(T.sub(o.a, o.b))}</span>`;
    case 'awaken': return `<span class="c-aw">${esc(T.awaken)}</span>`;
    case 'rally': return `<span class="c-ra">${esc(T.rally(o.rally))} · ${o.us}:${o.opp}</span>`;
  }
  return '';
}
function caption(o) {
  const el = $p('#plCap'); if (!el) return;
  M.capEv = o;
  if (!o) { el.innerHTML = ''; el.classList.remove('on'); return; }
  el.innerHTML = `<span class="c-in ${o.kind === 'opp' ? 'opp' : ''}">${capHtml(o)}</span>`;
  el.classList.add('on');
}
function toggleLog(force) {
  const el = $p('#plLog'), b = $p('#plLogBtn'); if (!el) return;
  const on = typeof force === 'boolean' ? force : el.hidden;
  el.hidden = !on; settings.log = on; saveSettings();
  if (b) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }
  if (on) renderLog();
}
function renderLog() {
  const el = $p('#plLog'); if (!el || el.hidden) return;
  const T = tx(), rows = [];
  for (let i = M.log.length - 1; i >= 0 && rows.length < 120; i--) {
    const o = M.log[i];
    if (o.kind === 'rally') { rows.push(`<div class="lg-h">${capHtml(o, true)}</div>`); continue; }
    const cls = o.kind === 'point' ? (o.mine ? 'win' : 'lose') : o.kind === 'opp' ? 'opp' : o.ult ? 'ult' : o.crit ? 'crit' : '';
    rows.push(`<div class="lg ${cls}"><span class="lt">${capHtml(o, true)}</span>${o.value > 0 ? `<b>${fmt(o.value)}</b>` : ''}</div>`);
  }
  el.innerHTML = `<div class="lg-top"><b>${esc(T.log)}</b><button type="button" class="lg-x" aria-label="×">×</button></div><div class="lg-list">${rows.join('') || `<p class="lg-none">${esc(T.logEmpty)}</p>`}</div>`;
  el.querySelector('.lg-x').addEventListener('click', () => toggleLog(false));
}

// ---------------------------------------------------------------- HUD, buff messages, mode button
function renderHud(ev) {
  const T = tx(); M.hud = ev;
  const tm = $p('#plTime');
  if (M.pvp) { tm.textContent = `${ev.us || 0}:${ev.opp || 0}`; tm.classList.remove('low'); }
  else { const left = Math.max(0, (M.sim.cc.duration || 300) - (ev.t || 0));
  const mm = Math.floor(left / 60), ss = Math.floor(left % 60);
  tm.textContent = `${mm}:${String(ss).padStart(2, '0')}`; tm.classList.toggle('low', left < 30); }
  $p('#plRally').textContent = T.rally(ev.rally || 0);
  $p('#plUs').textContent = ev.us; $p('#plOpp').textContent = ev.opp;
  if (M.hudPts && !fast()) { if (ev.us > M.hudPts.us) flashTeam('us'); if (ev.opp > M.hudPts.opp) flashTeam('opp'); }
  M.hudPts = {us: ev.us || 0, opp: ev.opp || 0};
  if (ev.buffs) M.buffs = ev.buffs;
  const sc = $p('#plScore'), d = (ev.score || 0) - (M.lastScore || 0);
  sc.textContent = fmt(ev.score || 0);
  if (d > 0 && !fast()) { const de = $p('#plDelta'); de.textContent = '+' + fmt(d); de.classList.remove('go'); void de.offsetWidth; de.classList.add('go'); }
  M.lastScore = ev.score || 0;
  // Team Morale: the ring around our emblem fills up; full and golden during the awakening
  const mor = $p('#plMor'), emb = $p('#plEmb');
  if (mor) mor.setAttribute('stroke-dasharray', `${ev.awake ? 100 : Math.max(0, Math.min(100, ev.morale || 0)).toFixed(1)} 100`);
  if (emb) emb.classList.toggle('awake', !!ev.awake);
  const mt = $p('#plMorTxt');
  mt.textContent = ev.awake ? T.awake(ev.perm ? null : ev.awakeLeft) : T.morale(Math.round(ev.morale || 0));
  // all Team Morale gained so far, also during an awakening (it does not fill the bar there, but counts for skills)
  mt.title = 'Team Morale · ' + Math.round(ev.moraleTot || 0).toLocaleString(LOC());
}
// new buffs of our players as a short message under the buff button, like in the game
function buffToasts(ev) {
  if (!ev.buffs) return;
  const cur = {};
  for (const q of ev.buffs.players) for (const e of q.list) if (!e.deb && e.kind !== 'aura') cur[q.id + '|' + (e.key || e.src || e.stat) + '|' + e.val] = [q, e];
  const prev = M.prevBuff; M.prevBuff = cur;
  if (!prev || fast()) return;
  const now = performance.now(), fresh = Object.entries(cur).filter(([k]) => !prev[k]);
  // like the game (07.11.2026): a new buff also shows on the player's card ("Basic Stats Up"), the newest one per player
  const onCard = new Set();
  for (const [, [q, e]] of fresh) if (!onCard.has(q.id)) { onCard.add(q.id); cardBuff(q.id, e); }
  if (now - M.toastAt < dur(700)) return;
  for (const [k, [q, e]] of fresh) {
    const p = P(q.id), f = fxOf(e, p), key = f.title + '|' + q.id;
    if (M.toastSeen[key] && now - M.toastSeen[key] < 8000) continue;
    M.toastSeen[key] = now; M.toastAt = now;
    const host = $p('#plToasts'); if (!host) return;
    const t = document.createElement('div'); t.className = 'g-toast';
    t.innerHTML = `<span class="ti">${buffIcons([e], p)}</span><b>${esc(f.title)}</b><small>${esc(p.short)}</small>`;
    host.prepend(t); while (host.children.length > 2) host.lastChild.remove();
    setTimeout(() => t.remove(), Math.max(1200, dur(2200)));
    break;
  }
}
function cardBuff(id, e) {
  const el = M.cards[id]; if (!el) return;
  const p = P(id), f = fxOf(e, p), old = el.querySelector('.g-bfl'); if (old) old.remove();
  const t = document.createElement('span'); t.className = 'g-bfl'; t.setAttribute('data-noi18n', '');
  t.innerHTML = `<span class="ti">${buffIcons([e], p)}</span><b>${esc(f.title)}</b>`;
  el.appendChild(t); setTimeout(() => t.remove(), Math.max(1200, dur(2400)));
}
// the auto button cycles like in the game: manual, auto x1, auto x1.2, manual (test, 02.11.2026)
function cycleMode() {
  if (!settings.auto) { settings.auto = true; settings.speed = 1; }
  else if (settings.speed < 1.2) settings.speed = 1.2;
  else { settings.auto = false; settings.speed = 1; }
  saveSettings(); renderMode(); if (M.stepRes && !stepMode()) M.stepRes();
  const T = tx(); message(settings.auto ? T.toastAuto(num1(settings.speed)) : T.toastManual);
  if (settings.auto && M.pending && $p('#plDock').dataset.kind) { const req = M.pending; closeDock(); advance(req.def); }
}
function setSpeed(v) {
  settings.speed = SPEEDS.includes(+v) ? +v : 1; saveSettings(); renderMode();
  if (M.stepRes && !stepMode()) M.stepRes();
  if (stepMode()) message(tx().nextTip);
}
// step by step: one action, then wait (test, 02.11.2026)
// every own ball contact is one step; the opponent's receive, set and attack in a row are one step together
const isStepEv = ev => (ev.type === 'act' && !ev.follow) || (ev.type === 'opp' && M.lastType !== 'opp');
function waitStep() {
  return new Promise(res => {
    const b = $p('#plStep');
    M.stepRes = () => { M.stepRes = null; M.stepWait = false; if (b) b.hidden = true; res(); };
    if (b) b.hidden = false;
  });
}
function renderMode() {
  const b = $p('#plMode'); if (!b) return; const T = tx();
  b.classList.toggle('on', !!settings.auto);
  $p('#plSpd').textContent = settings.auto ? xLabel(settings.speed) : '';
  const sp = $p('#plSpeed'); if (sp && sp.value !== String(settings.speed)) sp.value = String(settings.speed);
  const lab = settings.auto ? 'Auto ' + xLabel(settings.speed) : T.manual;
  b.title = `${lab} · ${T.modeTip}`; b.setAttribute('aria-label', b.title);
}
function renderBench() {
  if (!M.lineup) return;
  const T = tx(), max = M.sim.cc.maxSubs, left = Math.max(0, max - M.sim.subsUsed - M.subQueue.length);
  const t = $p('#plSubsT'), n = $p('#plSubsN'), b = $p('#plSubs');
  if (t) t.textContent = T.subs; if (n) n.textContent = `${left}/${max}`;
  if (b) { b.classList.toggle('none', left <= 0); b.title = `${T.subs} ${left}/${max}`; }
}
// ---------------------------------------------------------------- buffs (like the buff window in the game)
// Snapshot with every action: the active buffs and debuffs of the players on court (no fixed values from potentials,
// cheers, collection bonds, resonance or the memory's base stats: they are in Stats Info), conditional effects that hold
// right now, cooldown changes, the team's specialty and awakening and the opponent's debuffs.
const STATIC_KEY = /^(cheer:|pot:|set2:|coll:|collp:|res:|mem:base:|coach:basic)/;
const BASIC7 = ['Quick', 'Power', 'Set', 'Serve', 'Receive', 'Block', 'Save'], SEC6 = ['Awareness', 'Strength', 'AtkTech', 'Reflex', 'Spirit', 'DefTech'];
function buffSnap(sim) {
  const ent = (b, extra) => Object.assign({stat: b.stat, mode: b.mode || 'pct', val: b.val, stacks: b.stacks || 1, max: b.max || 0, exp: b.exp ? Object.assign({}, b.exp) : null, deb: !!b.debuff || (+b.val < 0 && b.mode !== 'mul'), ref: b.ref, filter: b.filter, from: b.from, key: b.key, src: b.src}, extra || {});
  const players = sim.court().map(p => {
    const list = [];
    for (const b of p.buffs) { if (STATIC_KEY.test(b.key) || (b.from && b.from.kind === 'static') || !+b.val) continue; list.push(ent(b, {kind: 'buff'})); }
    const cds = {};
    for (const sk of p.skills) for (const m of sk.cdMods || []) if (m.v) { const k = (m.src || '') + '|' + m.v; (cds[k] = cds[k] || {kind: 'cd', val: m.v, src: m.src, deb: m.v > 0, skills: [], ult: true}).skills.push(sk.name); if (!sk.isUlt()) cds[k].ult = false; }
    list.push(...Object.values(cds));
    for (const a of sim.auras) { let on = false; try { on = a.on(p); } catch (e) { on = false; } if (!on) continue; let v = a.val; try { v = typeof a.val === 'function' ? a.val(p) : a.val; } catch (e) { v = 0; } if (!+v) continue; list.push(ent({stat: a.stat, mode: a.mode || 'pct', val: v, from: a.from, key: ''}, {kind: 'aura'})); }
    // Stats Info like in the match: white base value plus everything else in green
    const stats = {};
    for (const k of BASIC7) stats[k] = [p.base[k] || 0, p.stat(k)];
    for (const k of SEC6) stats[k] = [p.secBase[k] || 0, p.sec(k)];
    return {id: p.id, short: p.short, slot: p.slot, li: p.isLibero, list, stats};
  });
  const team = [];
  if (sim.counter) team.push({kind: 'spec', spec: sim.specialty, lv: sim.specLevel, pct: sim.counterPct});
  if (sim.isAwakened()) team.push({kind: 'awake', left: sim.permanentAwakening ? null : sim.awakening, pct: sim.cc.awakening.statPct});
  const opp = sim.opp.debuffs.map(d => ({kind: 'opp', row: d.row, nc: d.nc, from: d.from}));
  return {t: sim.time, rally: sim.rally, players, team, opp};
}
// ---- texts of the buff window (the game's English wording; German, French and Spanish to match)
const BL = {
  en: {us: 'Your Side Buffs', them: 'Opponent Buffs', stats: 'Stats Info', skills: 'Skill Details', cdr: 'shortens cooldowns', fx: 'Effect Info', close: 'Close', team: 'Team', none: 'No effects right now.', src: 'Source', lv: 'Lv',
    sn: {Quick: 'Quick Attack', Power: 'Power Attack', Set: 'Set', Serve: 'Serve', Receive: 'Receive', Block: 'Block', Save: 'Save', Awareness: 'Awareness', Strength: 'Strength', AtkTech: 'Attack Technique', Reflex: 'Reflex', Spirit: 'Spirit', DefTech: 'Defense Technique'},
    st: {Power: 'Power ATK', Quick: 'Quick ATK', Set: 'Set', Serve: 'Serve', Receive: 'Receive', Block: 'Block', Save: 'Save', Awareness: 'Awareness', Strength: 'Strength', Reflex: 'Reflex', Spirit: 'Spirit', AtkTech: 'Attack Technique', DefTech: 'Defense Technique'},
    list: a => a.length < 2 ? a[0] : a.length === 2 ? a[0] + ' and ' + a[1] : a.slice(0, -1).join(', ') + ', and ' + a[a.length - 1],
    group: {Basic: 'Basic Stats', Offense: 'attack stats'},
    up: n => n + ' Up', down: n => n + ' Down', statUp: n => n + ' Stat Up', multiUp: 'Stat Up', multiDown: 'Stat Down', basicUp: 'Basic Stats Up', basicDown: 'Basic Stats Down',
    pbUp: a => (a ? a + ' ' : '') + 'Power Up', cdCoach: 'Skill Cooldown Reduction', cdUlt: 'Ultimate Cooldown Reduced', cdSkill: 'Skill Cooldown Reduced', cdUp: 'Cooldown Increased',
    inc: (x, v) => `Increases ${x} by ${v}.`, dec: (x, v) => `Decreases ${x} by ${v}.`, each: (x, v, m) => `Each stack increases ${x} by ${v}, stacking up to ${m} time(s).`, eachDec: (x, v, m) => `Each stack decreases ${x} by ${v}, stacking up to ${m} time(s).`,
    ofBase: v => `${v} of the base value`, mul: (x, v) => `Multiplies ${x} by ${v}.`, stat1: x => x + ' stat', statN: x => x + ' stats',
    pb: (a, v, r) => `${a ? a + ' power' : 'Power'} increases by ${v} of ${r} stats.`, pbEach: (a, v, r, m) => `Each stack increases ${a ? a.toLowerCase() + ' power' : 'power'} by ${v} of ${r} stats, stacking up to ${m} time(s).`, actStat: 'the action',
    acts: {spike: 'Spike', receive: 'Receive', block: 'Block', serve: 'Serve', set: 'Set', dump: 'Setter Dump', save: 'Save', power: 'Power Spike', quick: 'Quick Spike'},
    ultOnly: ' (Ultimate only)', cdTxt: (n, sk) => `Reduces ${sk} cooldown by ${n} net crossing(s).`, cdTxtUp: (n, sk) => `Increases ${sk} cooldown by ${n} net crossing(s).`, ultWord: 'Ultimate',
    turns: n => `${n} Scoring Turn(s)`, ncs: n => `${n} Net Crossing(s)`, touches: n => `${n} Ball Contact(s)`, set1: '1 Set(s)', cond: 'Conditional', condTxt: ' While its condition holds.',
    memory: 'Memory', set4: '4-set', coachPA: 'Coach’s Positional Advantage', school: 'School Bonus',
    spec: (k, n) => `Lineup Specialty: ${k} ${n}`, specTxt: p => `Your Lineup Specialty counters the opponent: the power of all actions increases by ${p}%.`, awake: 'Team Morale Awakening', awakeTxt: p => `Basic Stats increase by ${p}%.`,
    oppTitle: r => `Weakened (${r})`, rows: {front: 'front row', back: 'back row', all: 'all', any: 'all'}, oppTxt: r => `The opponent's ${r} is weakened.`,
    note: 'State after the last ball contact shown. Fixed values from potentials, cheers, collection and resonance are part of the stats, not effects.',
    find: 'Search buffs: Block, Stat Up, Ukai, Bond …', bondsF: 'Bonds', fltr: 'Filter', hits: n => n === 1 ? '1 effect' : n + ' effects', noHit: 'No effect matches the filter.', bondSrc: 'Player Bond', stk: (n, m) => `${n} of ${m} stacks`, showAll: 'Clear filter', bondTag: 'Bond'},
  de: {us: 'Deine Buffs', them: 'Gegner-Buffs', stats: 'Werte (Stats Info)', skills: 'Skills', cdr: 'verkürzt Cooldowns', fx: 'Effekte', close: 'Schließen', team: 'Team', none: 'Gerade keine Effekte.', src: 'Quelle', lv: 'Lv',
    sn: {Quick: 'Quick Attack', Power: 'Power Attack', Set: 'Set', Serve: 'Serve', Receive: 'Receive', Block: 'Block', Save: 'Save', Awareness: 'Awareness', Strength: 'Strength', AtkTech: 'Attack Technique', Reflex: 'Reflex', Spirit: 'Spirit', DefTech: 'Defense Technique'},
    st: {Power: 'Power ATK', Quick: 'Quick ATK', Set: 'Set', Serve: 'Serve', Receive: 'Receive', Block: 'Block', Save: 'Save', Awareness: 'Awareness', Strength: 'Strength', Reflex: 'Reflex', Spirit: 'Spirit', AtkTech: 'Attack Technique', DefTech: 'Defense Technique'},
    list: a => a.length < 2 ? a[0] : a.slice(0, -1).join(', ') + ' und ' + a[a.length - 1],
    group: {Basic: 'Grundwerte', Offense: 'Angriffswerte'},
    up: n => n + ' erhöht', down: n => n + ' gesenkt', statUp: n => n + ' erhöht', multiUp: 'Werte erhöht', multiDown: 'Werte gesenkt', basicUp: 'Grundwerte erhöht', basicDown: 'Grundwerte gesenkt',
    pbUp: a => (a ? a + '-Stärke' : 'Stärke') + ' erhöht', cdCoach: 'Skill-Cooldown verkürzt', cdUlt: 'Ult-Cooldown verkürzt', cdSkill: 'Skill-Cooldown verkürzt', cdUp: 'Cooldown verlängert',
    inc: (x, v) => `Erhöht ${x} um ${v}.`, dec: (x, v) => `Senkt ${x} um ${v}.`, each: (x, v, m) => `Jeder Stapel erhöht ${x} um ${v}, bis zu ${m}-mal.`, eachDec: (x, v, m) => `Jeder Stapel senkt ${x} um ${v}, bis zu ${m}-mal.`,
    ofBase: v => `${v} vom Grundwert`, mul: (x, v) => `Multipliziert ${x} mit ${v}.`, stat1: x => x, statN: x => x,
    pb: (a, v, r) => `${a ? 'Die Stärke von ' + a : 'Die Stärke'} steigt um ${v} von ${r}.`, pbEach: (a, v, r, m) => `Jeder Stapel erhöht ${a ? 'die Stärke von ' + a : 'die Stärke'} um ${v} von ${r}, bis zu ${m}-mal.`, actStat: 'der Aktion',
    acts: {spike: 'Spikes', receive: 'Annahmen', block: 'Blocks', serve: 'Aufschlägen', set: 'Zuspielen', dump: 'Setter Dumps', save: 'Saves', power: 'Power-Spikes', quick: 'Quick-Spikes'},
    ultOnly: ' (nur Ult)', cdTxt: (n, sk) => `Verkürzt den Cooldown von ${sk} um ${n} Netzüberquerung(en).`, cdTxtUp: (n, sk) => `Verlängert den Cooldown von ${sk} um ${n} Netzüberquerung(en).`, ultWord: 'der Ult',
    turns: n => `${n} Ballwechsel`, ncs: n => `${n} Netzüberquerung(en)`, touches: n => `${n} Ballkontakt(e)`, set1: '1 Satz', cond: 'mit Bedingung', condTxt: ' Gilt, solange die Bedingung erfüllt ist.',
    memory: 'Memory', set4: '4er-Set', coachPA: 'Positional Advantage des Coaches', school: 'Schul-Bonus',
    spec: (k, n) => `Lineup Specialty: ${k} ${n}`, specTxt: p => `Deine Lineup Specialty kontert den Gegner: Die Stärke aller Aktionen steigt um ${p} %.`, awake: 'Team Morale Awakening', awakeTxt: p => `Die Grundwerte steigen um ${p} %.`,
    oppTitle: r => `Geschwächt (${r})`, rows: {front: 'vorne', back: 'hinten', all: 'alle', any: 'alle'}, oppTxt: r => `Der Gegner (${r}) ist geschwächt.`,
    note: 'Stand nach dem letzten gezeigten Ballkontakt. Feste Werte aus Potentials, Cheers, Sammlung und Resonance stecken in den Werten, nicht in den Effekten.',
    find: 'Buffs durchsuchen: Block, Stat Up, Ukai, Bond …', bondsF: 'Bonds', fltr: 'Filter', hits: n => n === 1 ? '1 Effekt' : n + ' Effekte', noHit: 'Kein Effekt passt zum Filter.', bondSrc: 'Player Bond', stk: (n, m) => `${n} von ${m} Stapeln`, showAll: 'Filter löschen', bondTag: 'Bond'},
  fr: {us: 'Tes buffs', them: 'Buffs adverses', stats: 'Stats', skills: 'Compétences', cdr: 'réduit les recharges', fx: 'Effets', close: 'Fermer', team: 'Équipe', none: 'Aucun effet en ce moment.', src: 'Source', lv: 'Niv',
    sn: {Quick: 'Quick Attack', Power: 'Power Attack', Set: 'Set', Serve: 'Serve', Receive: 'Receive', Block: 'Block', Save: 'Save', Awareness: 'Awareness', Strength: 'Strength', AtkTech: 'Attack Technique', Reflex: 'Reflex', Spirit: 'Spirit', DefTech: 'Defense Technique'},
    st: {Power: 'Power ATK', Quick: 'Quick ATK', Set: 'Set', Serve: 'Serve', Receive: 'Receive', Block: 'Block', Save: 'Save', Awareness: 'Awareness', Strength: 'Strength', Reflex: 'Reflex', Spirit: 'Spirit', AtkTech: 'Attack Technique', DefTech: 'Defense Technique'},
    list: a => a.length < 2 ? a[0] : a.slice(0, -1).join(', ') + ' et ' + a[a.length - 1],
    group: {Basic: 'les stats de base', Offense: 'les stats d’attaque'},
    up: n => n + ' en hausse', down: n => n + ' en baisse', statUp: n => n + ' en hausse', multiUp: 'Stats en hausse', multiDown: 'Stats en baisse', basicUp: 'Stats de base en hausse', basicDown: 'Stats de base en baisse',
    pbUp: a => 'Puissance' + (a ? ' (' + a + ')' : '') + ' en hausse', cdCoach: 'Recharge des compétences réduite', cdUlt: 'Recharge de l’Ult réduite', cdSkill: 'Recharge réduite', cdUp: 'Recharge augmentée',
    inc: (x, v) => `Augmente ${x} de ${v}.`, dec: (x, v) => `Réduit ${x} de ${v}.`, each: (x, v, m) => `Chaque cumul augmente ${x} de ${v}, jusqu’à ${m} fois.`, eachDec: (x, v, m) => `Chaque cumul réduit ${x} de ${v}, jusqu’à ${m} fois.`,
    ofBase: v => `${v} de la valeur de base`, mul: (x, v) => `Multiplie ${x} par ${v}.`, stat1: x => x, statN: x => x,
    pb: (a, v, r) => `La puissance${a ? ' des ' + a : ''} augmente de ${v} de ${r}.`, pbEach: (a, v, r, m) => `Chaque cumul augmente la puissance${a ? ' des ' + a : ''} de ${v} de ${r}, jusqu’à ${m} fois.`, actStat: 'l’action',
    acts: {spike: 'smashs', receive: 'réceptions', block: 'contres', serve: 'services', set: 'passes', dump: 'setter dumps', save: 'sauvetages', power: 'smashs Power', quick: 'smashs Quick'},
    ultOnly: ' (Ult seulement)', cdTxt: (n, sk) => `Réduit la recharge de ${sk} de ${n} passage(s) du filet.`, cdTxtUp: (n, sk) => `Augmente la recharge de ${sk} de ${n} passage(s) du filet.`, ultWord: 'l’Ult',
    turns: n => `${n} échange(s)`, ncs: n => `${n} passage(s) du filet`, touches: n => `${n} contact(s)`, set1: '1 set', cond: 'sous condition', condTxt: ' Tant que la condition est remplie.',
    memory: 'Mémoire', set4: 'Set de 4', coachPA: 'Avantage de position du coach', school: 'Bonus d’école',
    spec: (k, n) => `Lineup Specialty : ${k} ${n}`, specTxt: p => `Ta Lineup Specialty contre l’adversaire : la puissance de toutes les actions augmente de ${p} %.`, awake: 'Team Morale Awakening', awakeTxt: p => `Les stats de base augmentent de ${p} %.`,
    oppTitle: r => `Affaibli (${r})`, rows: {front: 'avant', back: 'arrière', all: 'tous', any: 'tous'}, oppTxt: r => `L’adversaire (${r}) est affaibli.`,
    note: 'État après le dernier contact affiché. Les valeurs fixes des potentiels, cheers, collection et résonance font partie des stats, pas des effets.',
    find: 'Chercher des buffs : Block, Stat Up, Ukai, Bond …', bondsF: 'Bonds', fltr: 'Filtre', hits: n => n === 1 ? '1 effet' : n + ' effets', noHit: 'Aucun effet ne correspond au filtre.', bondSrc: 'Player Bond', stk: (n, m) => `${n} cumul(s) sur ${m}`, showAll: 'Effacer le filtre', bondTag: 'Bond'},
  es: {us: 'Tus buffs', them: 'Buffs del rival', stats: 'Estadísticas', skills: 'Habilidades', cdr: 'acorta las recargas', fx: 'Efectos', close: 'Cerrar', team: 'Equipo', none: 'Ningún efecto ahora.', src: 'Origen', lv: 'Nv',
    sn: {Quick: 'Quick Attack', Power: 'Power Attack', Set: 'Set', Serve: 'Serve', Receive: 'Receive', Block: 'Block', Save: 'Save', Awareness: 'Awareness', Strength: 'Strength', AtkTech: 'Attack Technique', Reflex: 'Reflex', Spirit: 'Spirit', DefTech: 'Defense Technique'},
    st: {Power: 'Power ATK', Quick: 'Quick ATK', Set: 'Set', Serve: 'Serve', Receive: 'Receive', Block: 'Block', Save: 'Save', Awareness: 'Awareness', Strength: 'Strength', Reflex: 'Reflex', Spirit: 'Spirit', AtkTech: 'Attack Technique', DefTech: 'Defense Technique'},
    list: a => a.length < 2 ? a[0] : a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1],
    group: {Basic: 'las estadísticas básicas', Offense: 'las estadísticas de ataque'},
    up: n => n + ' aumentado', down: n => n + ' reducido', statUp: n => n + ' aumentado', multiUp: 'Estadísticas aumentadas', multiDown: 'Estadísticas reducidas', basicUp: 'Estadísticas básicas aumentadas', basicDown: 'Estadísticas básicas reducidas',
    pbUp: a => 'Potencia' + (a ? ' (' + a + ')' : '') + ' aumentada', cdCoach: 'Enfriamiento de habilidades reducido', cdUlt: 'Enfriamiento de la Ult reducido', cdSkill: 'Enfriamiento reducido', cdUp: 'Enfriamiento aumentado',
    inc: (x, v) => `Aumenta ${x} un ${v}.`, dec: (x, v) => `Reduce ${x} un ${v}.`, each: (x, v, m) => `Cada acumulación aumenta ${x} un ${v}, hasta ${m} veces.`, eachDec: (x, v, m) => `Cada acumulación reduce ${x} un ${v}, hasta ${m} veces.`,
    ofBase: v => `${v} del valor base`, mul: (x, v) => `Multiplica ${x} por ${v}.`, stat1: x => x, statN: x => x,
    pb: (a, v, r) => `La potencia${a ? ' de ' + a : ''} aumenta un ${v} de ${r}.`, pbEach: (a, v, r, m) => `Cada acumulación aumenta la potencia${a ? ' de ' + a : ''} un ${v} de ${r}, hasta ${m} veces.`, actStat: 'la acción',
    acts: {spike: 'remates', receive: 'recepciones', block: 'bloqueos', serve: 'saques', set: 'colocaciones', dump: 'setter dumps', save: 'salvamentos', power: 'remates Power', quick: 'remates Quick'},
    ultOnly: ' (solo Ult)', cdTxt: (n, sk) => `Reduce el enfriamiento de ${sk} en ${n} paso(s) de red.`, cdTxtUp: (n, sk) => `Aumenta el enfriamiento de ${sk} en ${n} paso(s) de red.`, ultWord: 'la Ult',
    turns: n => `${n} punto(s)`, ncs: n => `${n} paso(s) de red`, touches: n => `${n} contacto(s)`, set1: '1 set', cond: 'con condición', condTxt: ' Mientras se cumpla la condición.',
    memory: 'Memoria', set4: 'Set de 4', coachPA: 'Ventaja posicional del entrenador', school: 'Bonus de escuela',
    spec: (k, n) => `Lineup Specialty: ${k} ${n}`, specTxt: p => `Tu Lineup Specialty contrarresta al rival: la potencia de todas las acciones aumenta un ${p} %.`, awake: 'Team Morale Awakening', awakeTxt: p => `Las estadísticas básicas aumentan un ${p} %.`,
    oppTitle: r => `Debilitado (${r})`, rows: {front: 'delante', back: 'detrás', all: 'todos', any: 'todos'}, oppTxt: r => `El rival (${r}) está debilitado.`,
    note: 'Estado tras el último contacto mostrado. Los valores fijos de potenciales, cheers, colección y resonancia forman parte de las estadísticas, no de los efectos.',
    find: 'Buscar buffs: Block, Stat Up, Ukai, Bond …', bondsF: 'Bonds', fltr: 'Filtro', hits: n => n === 1 ? '1 efecto' : n + ' efectos', noHit: 'Ningún efecto coincide con el filtro.', bondSrc: 'Player Bond', stk: (n, m) => `${n} de ${m} acumulaciones`, showAll: 'Quitar filtro', bondTag: 'Bond'},
  pt: {us: 'Seus buffs', them: 'Buffs do adversário', stats: 'Atributos', skills: 'Habilidades', cdr: 'encurta as recargas', fx: 'Efeitos', close: 'Fechar', team: 'Time', none: 'Nenhum efeito agora.', src: 'Origem', lv: 'Nv',
    sn: {Quick: 'Quick Attack', Power: 'Power Attack', Set: 'Set', Serve: 'Serve', Receive: 'Receive', Block: 'Block', Save: 'Save', Awareness: 'Awareness', Strength: 'Strength', AtkTech: 'Attack Technique', Reflex: 'Reflex', Spirit: 'Spirit', DefTech: 'Defense Technique'},
    st: {Power: 'Power ATK', Quick: 'Quick ATK', Set: 'Set', Serve: 'Serve', Receive: 'Receive', Block: 'Block', Save: 'Save', Awareness: 'Awareness', Strength: 'Strength', Reflex: 'Reflex', Spirit: 'Spirit', AtkTech: 'Attack Technique', DefTech: 'Defense Technique'},
    list: a => a.length < 2 ? a[0] : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1],
    group: {Basic: 'os atributos básicos', Offense: 'os atributos de ataque'},
    up: n => n + ' aumentado', down: n => n + ' reduzido', statUp: n => n + ' aumentado', multiUp: 'Atributos aumentados', multiDown: 'Atributos reduzidos', basicUp: 'Atributos básicos aumentados', basicDown: 'Atributos básicos reduzidos',
    pbUp: a => 'Força' + (a ? ' (' + a + ')' : '') + ' aumentada', cdCoach: 'Recarga das habilidades reduzida', cdUlt: 'Recarga do Ult reduzida', cdSkill: 'Recarga reduzida', cdUp: 'Recarga aumentada',
    inc: (x, v) => `Aumenta ${x} em ${v}.`, dec: (x, v) => `Reduz ${x} em ${v}.`, each: (x, v, m) => `Cada acúmulo aumenta ${x} em ${v}, até ${m} vezes.`, eachDec: (x, v, m) => `Cada acúmulo reduz ${x} em ${v}, até ${m} vezes.`,
    ofBase: v => `${v} do valor base`, mul: (x, v) => `Multiplica ${x} por ${v}.`, stat1: x => x, statN: x => x,
    pb: (a, v, r) => `A força${a ? ' de ' + a : ''} aumenta em ${v} de ${r}.`, pbEach: (a, v, r, m) => `Cada acúmulo aumenta a força${a ? ' de ' + a : ''} em ${v} de ${r}, até ${m} vezes.`, actStat: 'a ação',
    acts: {spike: 'ataques', receive: 'recepções', block: 'bloqueios', serve: 'saques', set: 'levantamentos', dump: 'setter dumps', save: 'defesas', power: 'ataques Power', quick: 'ataques Quick'},
    ultOnly: ' (só Ult)', cdTxt: (n, sk) => `Reduz a recarga de ${sk} em ${n} passagem(ns) de rede.`, cdTxtUp: (n, sk) => `Aumenta a recarga de ${sk} em ${n} passagem(ns) de rede.`, ultWord: 'o Ult',
    turns: n => `${n} ponto(s)`, ncs: n => `${n} passagem(ns) de rede`, touches: n => `${n} toque(s)`, set1: '1 set', cond: 'com condição', condTxt: ' Enquanto a condição for cumprida.',
    memory: 'Memory', set4: 'Set de 4', coachPA: 'Vantagem posicional do treinador', school: 'Bônus de escola',
    spec: (k, n) => `Lineup Specialty: ${k} ${n}`, specTxt: p => `Sua Lineup Specialty tem vantagem sobre o adversário: a força de todas as ações aumenta ${p} %.`, awake: 'Team Morale Awakening', awakeTxt: p => `Os atributos básicos aumentam ${p} %.`,
    oppTitle: r => `Enfraquecido (${r})`, rows: {front: 'frente', back: 'trás', all: 'todos', any: 'todos'}, oppTxt: r => `O adversário (${r}) está enfraquecido.`,
    note: 'Estado após o último toque mostrado. Valores fixos de potentials, cheers, coleção e ressonância fazem parte dos atributos, não dos efeitos.',
    find: 'Buscar buffs: Block, Stat Up, Ukai, Bond …', bondsF: 'Bonds', fltr: 'Filtro', hits: n => n === 1 ? '1 efeito' : n + ' efeitos', noHit: 'Nenhum efeito combina com o filtro.', bondSrc: 'Player Bond', stk: (n, m) => `${n} de ${m} acúmulos`, showAll: 'Remover filtro', bondTag: 'Bond'}
};
let BL_FORCE = null; // the search also finds the game's English words in any language
const bl = () => BL[BL_FORCE || HFH.LANG] || BL.en;
const tcase = t => String(t || '').toLowerCase().replace(/(^|[\s:\-(/])([a-z])/g, (m, a, b) => a + b.toUpperCase());
const nfx = d => v => new Intl.NumberFormat(LOC(), {minimumFractionDigits: d, maximumFractionDigits: d}).format(v);
const nf1 = v => new Intl.NumberFormat(LOC(), {maximumFractionDigits: 1}).format(v);
const pctS = () => (HFH.LANG === 'en' ? '%' : ' %');
const SECSET = new Set(SEC6);
const GROUPS = {Basic: null, PowerQuick: ['Power', 'Quick'], BlockPowerQuick: ['Block', 'Power', 'Quick'], BlockQuick: ['Block', 'Quick'], Offense: null};
// stats a buff names, in words ("Block, Power ATK, and Quick ATK stats")
function statWords(stat) {
  const L = bl();
  if (stat === 'Basic' || stat === 'Offense') return {x: L.group[stat], n: 2, sec: false, basic: stat === 'Basic'};
  const list = GROUPS[stat] || [stat];
  return {x: list.length > 1 ? L.statN(L.list(list.map(k => L.st[k] || k))) : (SECSET.has(stat) ? L.st[stat] || stat : L.stat1(L.st[stat] || stat)), n: list.length, sec: SECSET.has(stat), basic: false};
}
// which actions a power bonus counts for (its filter, tried on sample actions)
function pbActs(e, p) {
  if (!e.filter) return {name: '', ult: false, keys: []};
  const L = bl(), seen = [], cases = [['serve'], ['receive'], ['set'], ['spike', 'power'], ['spike', 'quick'], ['block'], ['dump'], ['save']];
  let plain = 0, ult = 0;
  for (const [type, sub] of cases) {
    const t = (isUlt, isSkill) => { try { return !!e.filter({type, sub: sub || null, actor: p, isUlt, isSkill, skill: isSkill ? {isUlt: () => isUlt, type} : null, opp: {}, extra: {}, bonus: [], first: false}); } catch (x) { return false; } };
    const a = t(false, false), b = t(false, true), c = t(true, true);
    if (a || b || c) seen.push(sub || type);
    if (a || b) plain++; else if (c) ult++;
  }
  if (!seen.length || seen.length === cases.length) return {name: '', ult: false, keys: []};
  const spikes = seen.includes('power') && seen.includes('quick');
  const names = seen.filter(k => !(spikes && (k === 'power' || k === 'quick'))).map(k => L.acts[k]);
  if (spikes) names.unshift(L.acts.spike);
  return {name: L.list(names), ult: !plain && ult > 0, keys: seen};
}
// which of the game's effect icons an effect gets (05.11.2026): the stat's own icon for Awareness, Reflex, Strength, Spirit, the two
// techniques, Block, Receive, Quick and Power, the action's icon for a power bonus, the hexagon for several stats, the clock for cooldowns
const FXK = {Awareness: 'Awareness', Reflex: 'Awareness', Strength: 'Strength', Spirit: 'Spirit', AtkTech: 'AtkTech', DefTech: 'DefTech', Block: 'Block', Receive: 'Receive', Quick: 'Quick', Power: 'Power'};
function fxKey(e, p) {
  if (e.kind === 'cd') return 'cd';
  if (e.stat === 'PB') {
    const k = p ? pbActs(e, p).keys : [];
    if (k.length && k.every(x => x === 'quick')) return 'Quick';
    if (k.length && k.every(x => x === 'power' || x === 'quick' || x === 'spike')) return 'Power';
    if (k.length === 1 && (k[0] === 'block' || k[0] === 'receive')) return k[0] === 'block' ? 'Block' : 'Receive';
    return 'hex';
  }
  return FXK[e.stat] || 'hex';
}
const fxImg = (key, deb, cls) => { const B = HFH.BUFF_IMG && HFH.BUFF_IMG.fx, u = B && (B[key] || B.hex); return u ? `<span class="bw-ic gm ${cls || ''}${deb ? ' dn' : ''}"><img src="${u}" alt="" draggable="false"></span>` : ico(key === 'cd' ? 'clock' : 'hex', (cls || '') + (deb ? ' dn' : '')); };
// the 13 stats in Stats Info with the game's icons
const stIco = k => { const u = HFH.BUFF_IMG && HFH.BUFF_IMG.st[k]; return u ? `<span class="bw-ic gm st"><img src="${u}" alt="" draggable="false"></span>` : ico(k); };
// one effect like an "Effect Info" entry in the game: icon, title, time left, source, description
function fxOf(e, p) {
  const L = bl();
  if (e.kind === 'cd') {
    const n = Math.abs(e.val), sk = e.ult ? L.ultWord : L.list(e.skills.map(tcase));
    const bd = e.src && e.src !== 'Ukai' ? bondByName(e.src) : null;
    return {icon: 'cd', ik: 'cd', deb: e.deb, title: e.deb ? L.cdUp : e.src === 'Ukai' ? L.cdCoach : e.ult ? L.cdUlt : L.cdSkill, dur: L.set1, src: e.src === 'Ukai' ? 'KEISHIN UKAI' : bd ? L.bondSrc + ' „' + bd.name + '“' : srcName(e.src), sub: bd ? bondWho(bd) : '', txt: e.deb ? L.cdTxtUp(n, sk) : L.cdTxt(n, sk), bond: !!bd};
  }
  const per = Math.abs(e.val), neg = e.val < 0;
  const dur = e.kind === 'aura' ? L.cond : !e.exp ? L.set1 : e.exp.turn != null ? L.turns(e.exp.turn) : e.exp.nc != null ? L.ncs(e.exp.nc) : e.exp.touch != null ? L.touches(e.exp.touch) : L.set1;
  let title, txt, icon = 'stat';
  if (e.stat === 'PB') {
    const a = pbActs(e, p), v = nf1(per) + pctS(), r = e.ref ? (L.st[e.ref] || e.ref) : L.actStat;
    title = L.pbUp(a.name.split(/,| and | und | et | y /)[0] || ''); icon = 'power';
    txt = (e.max ? L.pbEach(a.name, v, r, e.max) : L.pb(a.name, v, r)) + (a.ult ? L.ultOnly : '');
  } else {
    const w = statWords(e.stat), isPct = e.mode !== 'flat' || w.sec;
    const v = e.mode === 'mul' ? nf1(e.val) : nf1(per) + (isPct ? pctS() : '');
    const vv = e.mode === 'base' ? L.ofBase(v) : v;
    title = w.basic ? (neg ? L.basicDown : L.basicUp) : w.n > 1 ? (neg ? L.multiDown : L.multiUp) : (neg ? L.down : (w.sec ? L.up : L.statUp))(L.st[e.stat] || e.stat);
    if (e.stat === 'AtkTech' || e.stat === 'DefTech') icon = 'tech';
    txt = e.mode === 'mul' ? L.mul(w.x, vv) : e.max ? (neg ? L.eachDec : L.each)(w.x, vv, e.max) : (neg ? L.dec : L.inc)(w.x, vv);
  }
  if (e.kind === 'aura') txt += L.condTxt;
  const s = srcOf(e, p);
  return {icon, ik: fxKey(e, p), deb: e.deb, title, dur, src: s.name, sub: s.sub, txt, stacks: e.max ? e.stacks : 0, max: e.max || 0, bond: !!s.bond};
}
const srcName = s => s ? String(s).toUpperCase() : '';
// a bond always has two (or three) members: they are named with every bond effect (05.11.2026)
// the partner of a bond combo (the setter who set it, or the bond's other member)
function bondMate(a) {
  if (!a.skill || a.skill.slot !== 'BOND' || !M || !M.sim) return null;
  const s = M.sim.curSetter; if (s && s !== a.actor) return s.id;
  const b = bondOfSkill(a.actor, a.skill), o = b && b.chars.find(id => id !== a.actor.id && M.sim.byId[id]);
  return o || null;
}
const normN = s => String(s || '').toLowerCase().replace(/^the\s+/, '').replace(/[^a-z0-9]+/g, '');
function bondByName(nm) {
  const all = (HFH.DATA.bonds || []).filter(b => b.name === nm); if (!M || !M.sim) return all[0] || null;
  return all.find(b => b.chars.every(id => M.sim.byId[id])) || all[0] || null;
}
// the bond behind a combo skill (slot BOND): the active bond of that player whose name matches the skill
function bondOfSkill(p, sk) {
  if (!M || !M.sim || !sk || sk.slot !== 'BOND') return null;
  const n = normN(sk.name), act = (M.sim.activeBonds || []).map(a => HFH.DATA.bondById[a.id]).filter(b => b && b.chars.includes(p.id));
  return act.find(b => normN(b.name) === n) || act.find(b => normN(b.name).includes(n) || n.includes(normN(b.name))) || (act.length === 1 ? act[0] : null);
}
const bondWho = b => b.chars.map(id => { const q = M && M.sim && M.sim.byId[id]; return q ? q.short : (HFH.DATA.charById[id] ? HFH.DATA.charById[id].name : String(id)); }).join(' + ');
// source like in the game ("Source: KORAI HOSHIUMI (Winter Sports)"), with the skill when known
function srcOf(e, p) {
  const L = bl(), f = e.from; if (!f) return {name: ''};
  if (f.kind === 'kit' && f.skill && f.skill.slot === 'BOND') { const b = bondOfSkill(f.p, f.skill); return {name: b ? bondWho(b) : f.p.name, sub: tcase(f.skill.name) + ' · ' + L.bondTag, bond: true}; }
  if (f.kind === 'kit') {
    let sk = f.skill ? f.skill.name : '';
    if (!sk) { const m = String(e.src || e.key || '').match(/(S[1-4]|R[24])/); const slot = m && m[1], d = slot && f.p.ch.skills[slot]; sk = d && d.name ? d.name : slot || ''; }
    return {name: f.p.name, sub: sk ? tcase(sk) : ''};
  }
  if (f.kind === 'mem') return {name: L.memory + (f.p.memory ? ': ' + f.p.memory.name.split(':')[0].trim() : ''), sub: f.p !== p ? f.p.short : ''};
  if (f.kind === 'set') { const s4 = f.p.cfg && f.p.cfg.pot && f.p.cfg.pot.set4; return {name: (s4 || '') + ' (' + L.set4 + ')', sub: f.p !== p ? f.p.short : ''}; }
  if (f.kind === 'bond') { const nm = f.name ? (typeof f.name === 'object' ? (f.name[HFH.LANG] || f.name.en || '') : f.name) : ''; const b = nm ? bondByName(nm) : null; return {name: L.bondSrc + (nm ? ' „' + nm + '“' : ''), sub: b ? bondWho(b) : '', bond: true}; }
  if (f.kind === 'coachpa') return {name: L.coachPA};
  if (f.kind === 'coach') return {name: srcName(M.sim.coach || 'Coach')};
  if (f.kind === 'school') return {name: L.school};
  return {name: ''};
}
// small round icons: the six specialty pictures of hfh-builder for the stats and skill types, drawn ones for the rest
const SICON = {
  Awareness: '<circle cx="12" cy="12" r="3.2"/><path d="M2.5 12s3.6-6 9.5-6 9.5 6 9.5 6-3.6 6-9.5 6-9.5-6-9.5-6z" fill="none" stroke-width="2"/>',
  Strength: '<path d="M7 11V7.5a1.6 1.6 0 0 1 3.2 0V10m0-3.2a1.6 1.6 0 0 1 3.2 0V10m0-2.4a1.6 1.6 0 0 1 3.2 0V13a6 6 0 0 1-6 6h-.6A5.4 5.4 0 0 1 5.6 14l-.8-2.4a1.5 1.5 0 0 1 2.4-1.6L8.4 11" fill="none" stroke-width="1.8"/>',
  AtkTech: '<circle cx="12" cy="12" r="7.5" fill="none" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="none" stroke-width="2"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5" stroke-width="2"/>',
  Reflex: '<path d="M13.4 2.6 5.6 13.4h5.2l-1.2 8 8-11h-5.3z"/>',
  Spirit: '<path d="M12 21c-4 0-6.5-2.6-6.5-6 0-3.7 3.4-5.6 3.2-9.5 2.8 1.6 4 3.8 3.9 6.1 1-.8 1.6-2 1.7-3.4 2.2 1.9 4.2 4.2 4.2 7 0 3.3-2.6 5.8-6.5 5.8z"/>',
  DefTech: '<path d="M12 2.5 20 5.5v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10v-6z" fill="none" stroke-width="2"/><path d="M8.5 12l2.4 2.4 4.6-4.8" fill="none" stroke-width="2"/>',
  Save: '<path d="M4 15c3-1 5-4 8-4s5 3 8 4" fill="none" stroke-width="2.2"/><circle cx="12" cy="6.5" r="3.2"/>',
  hex: '<path d="M12 2.5l8.2 4.75v9.5L12 21.5l-8.2-4.75v-9.5z" fill="none" stroke-width="1.8"/><path d="M12 7l4.3 2.5v5L12 17l-4.3-2.5v-5z"/>',
  // a clock with an arrow turning back: the cooldown gets shorter (test, 02.11.2026)
  clock: '<circle cx="12.6" cy="13.2" r="6.9" fill="none" stroke-width="2.1"/><path d="M12.6 9.3v4.2l2.8 1.7" fill="none" stroke-width="2.1" stroke-linecap="round"/><path d="M4.6 9.4A8.9 8.9 0 0 1 20.9 8.2" fill="none" stroke-width="1.8" stroke-linecap="round"/><path d="M2.9 5.6l1.6 4.2 4.2-1.4" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  power: '<path d="M5 19 15 9" stroke-width="2.6"/><circle cx="17" cy="7" r="3.4"/>', team: '<circle cx="12" cy="7.5" r="3.4"/><circle cx="5.5" cy="9.5" r="2.4"/><circle cx="18.5" cy="9.5" r="2.4"/><path d="M6 21v-3.5A6 6 0 0 1 18 17.5V21zM1.5 18v-2.4A4 4 0 0 1 5 12M22.5 18v-2.4A4 4 0 0 0 19 12"/>'
};
const SPECIMG = {Quick: 'quick', Power: 'power', Set: 'set', Serve: 'serve', Receive: 'receive', Block: 'block'};
// a skill's symbol like in the game (06.11.2026, the owner's wish, from the videos): the icon of its action (Quick or Power for a
// spike, Set also for a dump, Serve, Receive also for a save, Block), wherever a skill is named in the match
const SKSYM = {serve: 'serve', receive: 'receive', set: 'set', dump: 'set', block: 'block', save: 'receive'};
function skSym(kind, sub) {
  const k = kind === 'spike' ? (sub === 'quick' ? 'quick' : 'power') : SKSYM[kind], im = k && HFH.SPEC_IMG && HFH.SPEC_IMG[k];
  return im ? `<i class="ski" aria-hidden="true"><img src="${im}" alt="" draggable="false"></i>` : '';
}
const ico = (k, cls) => { const im = SPECIMG[k] && HFH.SPEC_IMG && HFH.SPEC_IMG[SPECIMG[k]]; return `<span class="bw-ic ${cls || ''}">${im ? `<img src="${im}" alt="" draggable="false">` : `<svg viewBox="0 0 24 24" aria-hidden="true">${SICON[k] || SICON.hex}</svg>`}</span>`; };
const TYPE_IMG = {serve: 'Serve', receive: 'Receive', set: 'Set', block: 'Block', dump: 'Set', save: 'Save'};
// does a skill (or its R2/R4 upgrade) shorten cooldowns? The game's tag "Cooldown Reduction" or the text says so
const CDR_RX = /cooldown[^.;]{0,60}(reduc|decreas|shorten|reset)|(reduc|decreas|shorten|reset)[^.;]{0,60}cooldown/i;
function cdCut(d, p, slot) {
  if (!d) return false;
  if ((d.tags || []).some(t => /cooldown reduction/i.test(t))) return true;
  return CDR_RX.test(String(d.desc || ''));
}
const RAR_GRAD = {SP: ['#b28cf5', '#6fc8ee'], UR: ['#f47a8e', '#d8344c'], SSR: ['#f7d57e', '#e9a12e'], SR: ['#c69af2', '#9256d6'], R: ['#86c2ee', '#3f8ad6'], N: ['#86dcb0', '#3fae6e']};
function skillIcons(p) {
  const L = bl(), out = [];
  for (const slot of ['S1', 'S2', 'S3', 'S4']) {
    const d = p.ch.skills[slot]; if (!d) continue;
    const sk = p.skills.find(s => s.slot === slot);
    const k = !sk ? 'hex' : sk.type === 'spike' ? (sk.sub === 'quick' ? 'Quick' : 'Power') : TYPE_IMG[sk.type] || 'hex';
    const lv = p.skillLv[slot];
    // skills that cut cooldowns get a clock as their picture, the skill type stays as a small badge
    const cdr = cdCut(d, p, slot);
    out.push(`<div class="bw-sk ${sk && sk.isUlt() ? 'ult' : ''} ${lv === 0 ? 'off' : ''} ${cdr ? 'cdr' : ''}" title="${esc(tcase(d.name))}${cdr ? ' · ' + esc(bl().cdr) : ''}">${cdr ? ico('clock', 'big clk') + `<span class="bw-tb">${ico(k)}</span>` : ico(k, 'big')}<b class="bw-lv">${lv == null ? 1 : lv}</b><small>${esc(tcase(d.name))}</small></div>`);
  }
  return out.join('');
}
// the team's effects (specialty counter, awakening) as card data
function teamFx(e) {
  const L = bl();
  return e.kind === 'spec' ? {icon: 'power', title: L.spec(tcase(e.spec), e.lv), dur: L.set1, src: '', txt: L.specTxt(e.pct)} : {icon: 'stat', title: L.awake, dur: e.left == null ? L.set1 : L.touches(e.left), src: '', txt: L.awakeTxt(e.pct)};
}
// the search's words in a text, marked (the text is escaped piece by piece)
let bwMark = [];
function mk(t) {
  t = String(t == null ? '' : t); if (!bwMark.length) return esc(t);
  const rx = new RegExp('(' + bwMark.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'gi');
  return t.split(rx).map((x, i) => i % 2 ? `<mark>${esc(x)}</mark>` : esc(x)).join('');
}
function fxCard(f, who) {
  const L = bl();
  return `<div class="bw-fx ${f.deb ? 'dn' : ''}${f.bond ? ' bond' : ''}"><div class="bw-fh">${fxImg(f.ik || (f.icon === 'cd' ? 'cd' : 'hex'), f.deb, 'fxi')}${f.stacks ? `<b class="bw-stk" title="${esc(L.stk(f.stacks, f.max || f.stacks))}">×${f.stacks}${f.max ? `<small>/${f.max}</small>` : ''}</b>` : ''}<b class="bw-ft">${mk(f.title)}</b>${who ? `<span class="bw-who">${mk(who)}</span>` : ''}<span class="bw-rib">${esc(f.dur)}</span></div>
    ${f.src ? `<p class="bw-src">${esc(L.src)}: ${mk(f.src)}${f.sub ? `<i> · ${mk(f.sub)}</i>` : ''}</p>` : ''}<p class="bw-tx">${mk(f.txt)}</p></div>`;
}
function openBuffs(selId) {
  if (!M) return;
  // between two decisions the engine can be ahead of the animation: then the state of the last animated event counts
  const data = (!M.queue.length && M.sim) ? buffSnap(M.sim) : (M.buffs || buffSnap(M.sim));
  const order = data.players.slice().sort((a, b) => (a.li - b.li) || (a.slot - b.slot));
  const st = {tab: 'us', sel: selId != null && order.some(q => String(q.id) === String(selId)) ? String(selId) : order.length ? String(order[0].id) : 'team'};
  // the search and the filter (05.11.2026): words from anywhere in an effect, only bond effects, only some of the players on court.
  // They stay for the match, so the window opens again with the same filter.
  const F = M.bwF || (M.bwF = {q: '', bonds: false, who: []});
  F.who = F.who.filter(id => order.some(q => String(q.id) === id));
  const words = () => String(F.q || '').toLowerCase().split(/\s+/).filter(Boolean);
  const fOn = () => !!(words().length || F.bonds || F.who.length);
  const hay = (f, who) => [f.title, f.txt, f.src, f.sub, f.dur, who].join(' ').toLowerCase();
  const all = () => {
    const L = bl(), out = [], en = (fn, ...a) => { BL_FORCE = 'en'; try { return fn(...a); } finally { BL_FORCE = null; } };
    for (const q of order) { const p = P(q.id); for (const e of q.list) { const f = fxOf(e, p); out.push({id: String(q.id), who: p.short, f, h: hay(f, p.short) + ' ' + hay(en(fxOf, e, p), '')}); } }
    for (const e of data.team) { const f = teamFx(e); out.push({id: 'team', who: L.team, f, h: hay(f, L.team) + ' ' + hay(en(teamFx, e), '')}); }
    return out;
  };
  // the whole text as one phrase first ("stat up"), else every word somewhere in the effect
  const filtered = () => {
    const base = all().filter(x => (!F.bonds || x.f.bond) && (!F.who.length || F.who.includes(x.id))), ws = words(); if (!ws.length) return {hits: base, mark: []};
    const ph = ws.join(' '), byPh = base.filter(x => x.h.includes(ph));
    if (byPh.length) return {hits: byPh, mark: [ph]};
    return {hits: base.filter(x => ws.every(w => x.h.includes(w))), mark: ws};
  };
  const toolsHtml = () => {
    const L = bl();
    return `<div class="bw-tools"><label class="bw-q"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg><input type="search" id="bwQ" value="${esc(F.q)}" placeholder="${esc(L.find)}" aria-label="${esc(L.find)}" autocomplete="off"></label>
      <div class="bw-chips" role="group" aria-label="${esc(L.fltr)}"><button type="button" class="bw-chip bond ${F.bonds ? 'on' : ''}" data-bf="bonds" aria-pressed="${F.bonds}">${esc(L.bondsF)}</button>${order.map(q => { const on = F.who.includes(String(q.id)); return `<button type="button" class="bw-chip ${on ? 'on' : ''}" data-bw="${q.id}" aria-pressed="${on}">${esc(P(q.id).short)}</button>`; }).join('')}${fOn() ? `<button type="button" class="bw-chip clr" data-bf="clear">${esc(L.showAll)}</button>` : ''}</div></div>`;
  };
  const bodyHtml = () => {
    const L = bl();
    bwMark = [];
    if (st.tab === 'opp') return `<h3 class="bw-h">${esc(L.fx)}</h3>${data.opp.length ? data.opp.map(e => fxCard({icon: 'stat', deb: true, title: L.oppTitle(L.rows[e.row] || e.row), dur: L.ncs(e.nc), src: e.from && e.from.p ? e.from.p.name : '', sub: e.from && e.from.skill ? tcase(e.from.skill.name) : '', txt: L.oppTxt(L.rows[e.row] || e.row)})).join('') : `<p class="bw-none">${esc(L.none)}</p>`}`;
    // with a search or a filter: the matching effects of every player, each with his name
    if (fOn()) {
      const {hits, mark} = filtered(); bwMark = mark;
      const out = `<h3 class="bw-h">${esc(L.fx)} <small class="bw-n">${esc(L.hits(hits.length))}</small></h3>${hits.length ? hits.map(x => fxCard(x.f, x.who)).join('') : `<p class="bw-none">${esc(L.noHit)}</p>`}`;
      bwMark = []; return out;
    }
    if (st.sel === 'team') return `<h3 class="bw-h">${esc(L.fx)}</h3>${data.team.length ? data.team.map(e => fxCard(teamFx(e))).join('') : `<p class="bw-none">${esc(L.none)}</p>`}`;
    const q = data.players.find(x => String(x.id) === st.sel), p = P(q.id);
    const f1 = nfx(1), row = (k, sec) => { const [b, t] = q.stats[k], g = t - b; return `<div class="bw-st">${stIco(k)}<span class="n">${esc(L.sn[k])}</span><span class="v">${sec ? f1(b) + '%' : f1(b)}${Math.abs(g) >= 0.05 ? `<em class="${g < 0 ? 'neg' : ''}">${g < 0 ? '−' : '+'}${f1(Math.abs(g))}${sec ? '%' : ''}</em>` : ''}</span></div>`; };
    return `<h3 class="bw-h">${esc(L.stats)}</h3><div class="bw-stats"><div>${BASIC7.map(k => row(k, false)).join('')}</div><div>${SEC6.map(k => row(k, true)).join('')}</div></div>
      <h3 class="bw-h">${esc(L.skills)}</h3><div class="bw-skills">${skillIcons(p)}</div>
      <h3 class="bw-h">${esc(L.fx)}</h3>${q.list.length ? q.list.map(e => fxCard(fxOf(e, p))).join('') : `<p class="bw-none">${esc(L.none)}</p>`}`;
  };
  const draw = () => {
    const L = bl(), filt = st.tab === 'us' && fOn();
    const side = `<div class="bw-side" role="tablist">${st.tab === 'us' ? [`<button type="button" class="bw-av team ${st.sel === 'team' && !filt ? 'on' : ''}" data-bp="team" title="${esc(L.team)}" aria-label="${esc(L.team)}"><svg viewBox="0 0 24 24" aria-hidden="true">${SICON.team}</svg></button>`, ...order.map(q => { const p = P(q.id), rar = (p.ch && p.ch.rarity) || 'N', rg = RAR_GRAD[rar] || RAR_GRAD.N; return `<button type="button" class="bw-av ${st.sel === String(q.id) && !filt ? 'on' : ''}" data-bp="${q.id}" title="${esc(p.name)} · ${rar}" aria-label="${esc(p.name)}, ${rar}" style="--r1:${rg[0]};--r2:${rg[1]}"><span class="i">${esc(p.short.split(' ').map(w => w[0]).join('').slice(0, 2))}</span>${HFH.ART.head(p.ch)}<span class="rb">${rar}</span></button>`; })].join('') : ''}</div>`;
    openSheet(`<div data-noi18n class="bw-wrap">${side}<div class="bw-board"><span class="bw-clip" aria-hidden="true"></span><button type="button" class="bw-x" id="shX" aria-label="${esc(L.close)}" title="${esc(L.close)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
      <div class="bw-paper"><div class="bw-tabs" role="tablist"><button type="button" class="${st.tab === 'us' ? 'on' : ''}" data-tab="us" role="tab" aria-selected="${st.tab === 'us'}">${esc(L.us)}</button><button type="button" class="${st.tab === 'opp' ? 'on' : ''}" data-tab="opp" role="tab" aria-selected="${st.tab === 'opp'}">${esc(L.them)}</button></div>
      ${st.tab === 'us' ? toolsHtml() : ''}<div class="bw-body">${bodyHtml()}<p class="bw-note">${esc(L.note)}</p></div></div></div></div>`, 'bw');
    const sh = $p('#plSheet');
    sh.querySelector('#shX').addEventListener('click', closeSheet);
    sh.addEventListener('click', e => { if (e.target === sh) closeSheet(); }, {once: true});
    sh.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { st.tab = b.dataset.tab; draw(); const t = $p(`#plSheet [data-tab="${st.tab}"]`); if (t) t.focus(); }));
    // a portrait shows that player's stats, skills and effects; it ends a search or filter
    sh.querySelectorAll('[data-bp]').forEach(b => b.addEventListener('click', () => { st.sel = b.dataset.bp; F.q = ''; F.bonds = false; F.who = []; draw(); const t = $p(`#plSheet [data-bp="${st.sel}"]`); if (t) t.focus(); }));
    bindTools(sh);
  };
  // only the list changes while typing, so the field keeps its focus
  const refresh = () => {
    const sh = $p('#plSheet'), body = sh && sh.querySelector('.bw-body'); if (!body) return;
    body.innerHTML = bodyHtml() + `<p class="bw-note">${esc(bl().note)}</p>`;
    const tools = sh.querySelector('.bw-tools .bw-chips'), tmp = document.createElement('div'); tmp.innerHTML = toolsHtml();
    if (tools) { tools.replaceWith(tmp.querySelector('.bw-chips')); bindChips(sh); }
    const filt = fOn(); sh.querySelectorAll('[data-bp]').forEach(b => b.classList.toggle('on', !filt && b.dataset.bp === st.sel));
  };
  const bindChips = sh => sh.querySelectorAll('.bw-chips [data-bf], .bw-chips [data-bw]').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.bf === 'bonds') F.bonds = !F.bonds;
    else if (b.dataset.bf === 'clear') { F.q = ''; F.bonds = false; F.who = []; const i = $p('#bwQ'); if (i) i.value = ''; }
    else { const id = b.dataset.bw, i = F.who.indexOf(id); if (i < 0) F.who.push(id); else F.who.splice(i, 1); }
    const key = b.dataset.bf === 'clear' ? '#bwQ' : b.dataset.bf ? `[data-bf="${b.dataset.bf}"]` : `[data-bw="${b.dataset.bw}"]`;
    refresh(); const f = $p('#plSheet ' + key); if (f) f.focus();
  }));
  const bindTools = sh => {
    const q = sh.querySelector('#bwQ'); if (!q) return;
    q.addEventListener('input', () => { F.q = q.value; refresh(); });
    // Escape first empties the field, then closes the window
    q.addEventListener('keydown', e => { if (e.key !== 'Escape') return; e.preventDefault(); e.stopPropagation(); if (q.value) { q.value = ''; F.q = ''; refresh(); } else closeSheet(); });
    bindChips(sh);
  };
  draw();
  const x = $p('#shX'); if (x) x.focus();
}

// ---------------------------------------------------------------- decisions: pick in the strip at the bottom or on the court, confirm in the bar above
function closeDock() {
  const d = $p('#plDock'); d.innerHTML = ''; delete d.dataset.kind; d.classList.remove('open', 'st2'); M.root.classList.remove('deciding', 'choosing', 'serving');
  if (M.aimEl) { M.aimEl.remove(); M.aimEl = null; }
  for (const el of Object.values(M.tokens)) el.classList.remove('pick', 'picked', 'cand');
  for (const el of Object.values(M.cards)) { el.classList.remove('cand', 'picked', 'dim'); const g = el.querySelector('.g-dec'); if (g) g.innerHTML = ''; }
  const a = $p('#plAsk'); if (a) a.classList.remove('on');
  M.tokenPick = null; M.go = null; M.svStep = 0; M.serveAim = null; M.svFit = null;
  if (M.serveTimer) { cancelAnimationFrame(M.serveTimer); M.serveTimer = null; }
}
function answer(ans) {
  const req = M.pending; if (!req) return;
  const real = (performance.now() - M.promptAt) / 1000;
  closeDock(); M.stepWait = false;
  if (settings.clock && real > 0 && !M.pvp) M.sim.spend(Math.min(real, 60));
  advance(ans);
}
// the skill the player uses: like in the game a ready skill is always used (Ult first), there is no choice
function skillLine(label, p, type, sub) {
  const sk = p ? M.sim.pickSkill(p, type, sub) : null;
  return `<div class="chips"><span class="lab">${label}</span>${sk ? `<span class="chip static ${sk.isUlt() ? 'ult' : ''}">${skSym(sk.type, sk.sub || sub)}${esc(sk.name)}${sk.isUlt() ? ' <em>Ult</em>' : ''}</span>` : '<span class="chip static muted">kein Skill bereit</span>'}</div>`;
}
// candidates light up in the strip and on the court, the others are dimmed
function markCands(ids, picked, decor) {
  for (const [id, el] of Object.entries(M.cards)) {
    const on = ids.includes(+id);
    el.classList.toggle('cand', on); el.classList.toggle('dim', !on); el.classList.toggle('picked', picked.includes(+id));
    el.querySelector('.g-dec').innerHTML = on && decor ? decor(+id) : '';
  }
  for (const el of Object.values(M.tokens)) { const id = +el.dataset.id; el.classList.toggle('cand', ids.includes(id)); el.classList.toggle('picked', picked.includes(id)); }
}
function showAsk(kind) {
  const a = $p('#plAsk'); if (!a) return;
  a.textContent = tx().ask[kind] || ''; a.classList.remove('on'); void a.offsetWidth; a.classList.add('on');
}
function hintOnce(kind, text) { if (M.hinted[kind]) return ''; M.hinted[kind] = true; return `<span class="hint">${text}</span>`; }
function showPrompt(req) {
  M.promptAt = performance.now();
  const d = $p('#plDock'); d.dataset.kind = req.kind; d.classList.add('open'); M.root.classList.add('deciding'); M.root.classList.toggle('choosing', req.kind === 'attack' || req.kind === 'block');
  showAsk(req.kind);
  const timerHtml = settings.clock && !M.pvp ? '<span class="pl-run">Uhr läuft</span>' : '';
  if (req.kind === 'serve') {
    // like the game (the user's screenshots, 06.11.2026): first Left / Center / Right at the bottom right; a tap on one
    // brings the timing bar (NORMAL | BAD | PERFECT | BAD | NORMAL, the serve type above it) and the big Serve button with
    // the chosen direction's ball. Serve while the ball runs over PERFECT: × 1.2; on BAD next to it × 0.8.
    const T = tx(), p = req.actor, sk = M.sim.pickSkill(p, 'serve');
    M.root.classList.add('serving'); M.svStep = 1; M.svKind = serveKind(p); d.dataset.sv = M.svKind; setCur(p.id);
    d.innerHTML = `<div class="sv-shade" aria-hidden="true"></div>
      <div class="sv-cut" data-noi18n>
        <span class="sv-art art" aria-hidden="true">${HFH.ART.half(p.ch || p)}</span>
        <span class="sv-tag" style="--rc:${ROLE_COL[p.isLibero ? 'Li' : p.role] || '#999'}"><b>${p.isLibero ? 'Li' : esc(p.role)}</b><span>${esc(String(p.name).replace(/\s*\(.*$/, ''))}${/\(/.test(p.name) ? ` <small>${esc(String(p.name).replace(/^[^(]*/, ''))}</small>` : ''}</span></span>
        ${sk ? `<span class="sv-sk${sk.isUlt() ? ' u' : ''}"><small>${esc(sk.isUlt() ? T.castUlt : T.casting)}</small><b>${esc(tcase0(sk.name))}</b></span>` : ''}
      </div>
      <div class="sv-ctl">
        <div class="sv-btns" role="group" aria-label="${esc(T.ask.serve)}" data-noi18n>${SDIRS.map(k => `<button type="button" class="sv-b ${k}" data-sdir="${k}"${k === 'center' ? ' id="plServe"' : ''}><i aria-hidden="true"></i><span>${esc(T.sdir[k])}</span></button>`).join('')}</div>
      </div>`;
    const aim = document.createElement('div'); aim.className = 'pl-aim'; aim.setAttribute('aria-hidden', 'true');
    aim.innerHTML = `<span class="ring"></span><svg class="gem" viewBox="0 0 40 34">${GEM}</svg>`;
    if (M.aimEl) M.aimEl.remove(); $p('#plLayer').querySelectorAll('.pl-aim').forEach(e => e.remove()); // only one aim ring (08.11.2026)
    $p('#plLayer').appendChild(aim); M.aimEl = aim;
    // the ring stays on its spot of the court while the camera moves (3D, the game's serve camera)
    M.aimPos = () => { if (!aim.isConnected || !M.serveDir) return; const [a, b] = SERVE_X[M.serveDir], c = hp((a + b) / 2, 4.4, 0); aim.style.left = pctX(c.x); aim.style.top = pctY(c.y); aim.style.setProperty('--s', c.s.toFixed(3)); };
    const setAim = k => {
      M.serveDir = k; M.aimPos();
      d.querySelectorAll('.sv-b').forEach(x => { const on = x.dataset.sdir === k; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
    };
    const hitServe = () => {
      // not in the first moment of the bar: a double tap on a direction must not serve right away
      if (M.svStep !== 2 || performance.now() - M.svAt < 150) return;
      M.serveTo = M.serveDir || 'center';
      answer({skill: 'auto', timing: serveZoneOf(M.markPos || 0, M.svKind)});
    };
    // step 2: the three buttons give way to the Serve button, the bar comes up and its ball starts running
    const choose = k => {
      if (M.svStep !== 1 || !SERVE_X[k]) return;
      setAim(k); M.svStep = 2; M.svAt = performance.now(); d.classList.add('st2');
      const ctl = d.querySelector('.sv-ctl');
      ctl.innerHTML = `<button type="button" class="sv-go ${k}" id="plServe"><i aria-hidden="true"></i><span>${esc(T.ask.serve)}</span></button>`;
      ctl.insertAdjacentHTML('beforebegin', `<div class="sv-bar"><div class="sv-grp">
        <span class="sv-ty" data-noi18n><i class="sv-tyi" aria-hidden="true"></i><b>${esc(serveType(p))}</b></span>
        <div class="sv-time" id="plTiming" role="img" aria-label="${esc(T.sTime)}" title="${esc(T.sHint)}" data-noi18n><span class="sv-trk"><span class="mark" id="plMark"><i></i></span></span></div>
      </div></div>`);
      d.querySelector('#plTiming').addEventListener('click', hitServe);
      const go = ctl.querySelector('#plServe'); go.addEventListener('click', hitServe); go.focus({preventScroll: true});
      M.svFit = () => serveFit(d); M.svFit();
      startMarker();
    };
    d.querySelectorAll('.sv-b').forEach(b => {
      const k = b.dataset.sdir;
      b.addEventListener('pointerenter', () => setAim(k)); b.addEventListener('focus', () => setAim(k));
      b.addEventListener('click', () => choose(k));
    });
    setAim(SERVE_X[M.serveDir] ? M.serveDir : 'center');
    // space: first the direction that is aimed at, then the serve; the arrow keys move the aim before that
    M.serveHit = () => { if (M.svStep === 1) choose(M.serveDir || 'center'); else hitServe(); };
    M.serveAim = dx => { if (M.svStep !== 1) return; const i = Math.max(0, Math.min(2, SDIRS.indexOf(M.serveDir) + dx)); setAim(SDIRS[i]); };
    markCands([req.actor.id], [req.actor.id], null);
    return;
  }
  if (req.kind === 'block') {
    // like the game ("Choose Blocker", 06.11.2026): you tap ONE player of the front row, he blocks right away and his skill
    // counts; how many jump with him the game decides (the same random number as on auto, the others in the same order)
    const n = Math.max(1, req.def.blockers.length);
    const autoLead = req.def.lead && req.def.lead.p ? req.def.lead.p : M.sim.fixedBlockLead(req.def.blockers) || M.sim.autoPick(req.def.blockers, 'block', b => b.stat('Block')) || req.def.blockers[0] || req.front[0];
    const hint = hintOnce('block', 'Tipp auf den Spieler, der blocken soll: Karte unten, Figur auf dem Feld oder Name hier. Er blockt sofort und sein Skill zählt, wie im Spiel. Wie viele mitspringen, entscheidet das Spiel.');
    const pick = p => {
      if (!p || !req.front.includes(p)) return;
      const rest = req.def.blockers.filter(b => b !== p && req.front.includes(b));
      answer({blockers: [p, ...rest].slice(0, n), lead: {p, skill: 'auto'}});
    };
    d.innerHTML = `<div class="dk-head"><b>Block</b><span>Gegner greift an${req.spike && req.spike.sub ? ': ' + (req.spike.sub === 'quick' ? 'Quick' : 'Power') + (req.spike.crit ? ', kritisch' : '') : ''}</span>${timerHtml}</div>
      <div class="chips dk-pick"><span class="lab">Blocker:</span>${req.front.map(b => `<button type="button" class="chip ${autoLead && b.id === autoLead.id ? 'on' : ''}" data-blk="${b.id}"><span data-noi18n>${esc(b.short)}</span></button>`).join('')}</div>
      ${autoLead ? skillLine(`Skill von ${esc(autoLead.short)}:`, autoLead, 'block') : ''}
      <div class="dk-foot">${hint}<button class="pbtn primary" id="plGo">Blocken</button></div>`;
    markCands(req.front.map(b => b.id), autoLead ? [autoLead.id] : [], id => { const b = P(id), ks = M.sim.readySkills(b, 'block'); return `<span class="dv">Block ${cfmt(b.stat('Block'))}</span>${ks.length ? `<em class="${ks.some(k => k.isUlt()) ? 'u' : ''}">${skSym(ks[0].type, ks[0].sub)}<span>${esc(tcase0(ks[0].name))}</span></em>` : ''}`; });
    d.querySelectorAll('[data-blk]').forEach(b => b.addEventListener('click', () => pick(P(+b.dataset.blk))));
    // "Blocken": the game's own choice (a ready block Ult first, else the highest Block, or the block leader from the plan)
    const go = () => pick(autoLead);
    d.querySelector('#plGo').addEventListener('click', go);
    M.tokenPick = pick;
    M.go = go;
    return;
  }
  if (req.kind === 'attack') {
    const st = {atk: req.def.attacker ? req.def.attacker.id : (req.cands[0] || {}).id, dump: !!req.def.dump};
    const hint = hintOnce('attack', 'Tipp auf den Spieler, der angreifen soll: Karte unten, Figur auf dem Feld oder Name hier. Er greift sofort an, wie im Spiel. Der Balken zeigt die erwartete Stärke, bereite Skills setzt jeder automatisch ein.');
    const est = c => M.sim.expectSpike(c);
    const maxE = Math.max(1, ...req.cands.map(est));
    const draw = () => {
      const atk = req.cands.find(c => c.id === st.atk);
      d.innerHTML = `<div class="dk-head"><b>Angriff</b><span>Zuspiel: ${req.setter ? esc(req.setter.short) : '–'}</span>${timerHtml}</div>
        <div class="chips dk-pick"><span class="lab">Angreifer:</span>${req.cands.map(c => `<button type="button" class="chip ${!st.dump && c.id === st.atk ? 'on' : ''}" data-atk="${c.id}" aria-pressed="${!st.dump && c.id === st.atk}"><span data-noi18n>${esc(c.short)}</span></button>`).join('')}</div>
        ${!st.dump && atk ? skillLine(`Spike von ${esc(atk.short)}:`, atk, 'spike', atk.spikeSub || 'power') : ''}
        ${!st.dump && req.setter ? skillLine(`Zuspiel von ${esc(req.setter.short)}:`, req.setter, 'set') : ''}
        ${req.dump ? `<div class="chips"><button type="button" class="chip ${st.dump ? 'on' : ''}" data-dump="1" aria-pressed="${st.dump}">Setter Dump · ${esc(req.dump.name)}${req.dump.isUlt() ? ' <em>Ult</em>' : ''}</button></div>` : ''}
        <div class="dk-foot">${hint}<button class="pbtn primary" id="plGo">${st.dump ? 'Dump spielen' : 'Angreifen'}</button></div>`;
      markCands(req.cands.map(c => c.id), st.dump ? [] : [st.atk], id => { const c = P(id), e = est(c), ks = M.sim.readySkills(c, 'spike'); return `<span class="mt"><i style="width:${Math.round(e / maxE * 100)}%"></i></span><span class="dv">${cfmt(e)}</span>${ks.length ? `<em class="${ks.some(k => k.isUlt()) ? 'u' : ''}">${skSym(ks[0].type, ks[0].sub || c.spikeSub)}<span>${esc(tcase0(ks[0].name))}</span></em>` : ''}`; });
      const dm = d.querySelector('[data-dump]'); if (dm) dm.addEventListener('click', () => { st.dump = !st.dump; draw(); });
      d.querySelectorAll('[data-atk]').forEach(b => b.addEventListener('click', () => pick(P(+b.dataset.atk))));
      d.querySelector('#plGo').addEventListener('click', go);
    };
    const go = () => {
      if (st.dump && req.dump) return answer({dump: true});
      const atk = req.cands.find(c => c.id === st.atk) || req.def.attacker;
      answer({attacker: atk, dump: false, spike: 'auto', set: 'auto'});
    };
    // like the game ("Choose spiker", 06.11.2026): a tap on a player who can spike attacks with him right away; "Angreifen"
    // takes the one the game would pick
    const pick = p => { if (!p || !req.cands.includes(p)) return; st.atk = p.id; st.dump = false; go(); };
    M.tokenPick = pick;
    M.go = go;
    draw(); return;
  }
  advance(req.def);
}
// the zones of the game's bar (measured on the user's screenshot, 06.11.2026), as parts of its inner length:
// NORMAL | BAD | PERFECT | BAD | NORMAL
const SERVE_ZONES = [0.3186, 0.4146, 0.5887, 0.6797];
const serveZone = m => m >= SERVE_ZONES[1] && m <= SERVE_ZONES[2] ? 'PERFECT' : (m >= SERVE_ZONES[0] && m < SERVE_ZONES[1]) || (m > SERVE_ZONES[2] && m <= SERVE_ZONES[3]) ? 'BAD' : 'NORMAL';
// the serve type over the bar like the game, from what the player's serve skill says he performs: Jump Serve (also Power Jump),
// Jump Float, Overhand (also a skill that only says "Serve", and a player without a serve skill), Underhand. A standing serve
// (Overhand, Underhand) has no BAD on the bar (the user, 07.11.2026: "wenn er einen Stand-Serve-Skill hat, gibt es keine BAD-Spots"):
// NORMAL | PERFECT | NORMAL, PERFECT from 0.33 to 0.67 of the bar (the game's picture UI_Match_Match_27_01).
const SERVE_KIND = {jump: 'Jump Serve', jfloat: 'Jump Float', over: 'Overhand', under: 'Underhand'};
function serveKind(p) {
  const ch = p.ch || {}, texts = Object.values(ch.skills || {}).map(s => (s && s.desc) || '').concat((p.skills || []).filter(s => s.type === 'serve').map(s => s.name || ''));
  for (const t of texts) {
    if (/\b(power jump serve|jump power serve)\b/i.test(t)) return 'jump';
    if (/\bjump float(er)? serve\b/i.test(t)) return 'jfloat';
    if (/\bjump serve\b/i.test(t)) return 'jump';
    if (/\b(underhand|ceiling) serve\b/i.test(t)) return 'under';
    if (/\b(overhand|float) serve\b/i.test(t)) return 'over';
  }
  return 'over';
}
const serveType = p => SERVE_KIND[serveKind(p)];
const SERVE_STAND = [0.33, 0.67];
const serveZoneOf = (m, kind) => kind === 'over' || kind === 'under' ? (m >= SERVE_STAND[0] && m <= SERVE_STAND[1] ? 'PERFECT' : 'NORMAL') : serveZone(m);
// where the bar goes (06.11.2026): like the game in the bottom row between the server's name and the Serve button, as large
// as there (0.4 of a direction button high) or smaller; when that row is too narrow for a readable bar (narrow screens held
// sideways, tablets upright) it goes above the Serve button, right-aligned with it. Phones held upright: the CSS.
function serveFit(d) {
  const bar = d.querySelector('.sv-bar'), go = d.querySelector('#plServe'), ctl = d.querySelector('.sv-ctl'), cut = d.querySelector('.sv-cut'); if (!bar || !go || !ctl) return;
  bar.classList.remove('up'); bar.style.left = bar.style.right = bar.style.bottom = '';
  if (window.matchMedia('(max-width: 700px) and (min-height: 521px)').matches) return;
  // layout boxes (offsets), so the buttons' and the picture's entry animations do not count
  const W = d.clientWidth, H = d.clientHeight, gl = ctl.offsetLeft + go.offsetLeft, gt = ctl.offsetTop + go.offsetTop, gw = go.offsetWidth, svd = go.offsetHeight / .82;
  const box = e => e && e.offsetWidth ? {l: cut.offsetLeft + e.offsetLeft, r: cut.offsetLeft + e.offsetLeft + e.offsetWidth} : null;
  const tag = box(cut && cut.querySelector('.sv-tag')), sk = box(cut && cut.querySelector('.sv-sk'));
  const low = Math.max(tag ? tag.r : 0, sk ? sk.r : 0, cut ? cut.offsetLeft + cut.offsetWidth * .6 : 0) + 12;
  if ((gl - 16 - low) / 15.1 >= .25 * svd) { bar.style.left = low + 'px'; bar.style.right = (W - gl + 16) + 'px'; return; }
  bar.classList.add('up');
  bar.style.left = ((cut ? cut.offsetLeft + cut.offsetWidth : 0) + 12) + 'px'; bar.style.right = (W - gl - gw) + 'px'; bar.style.bottom = (H - gt + 14) + 'px';
}
// the ball runs over the bar and back; its trail points the other way
function startMarker() {
  const t0 = performance.now(), period = 1500;
  const mk = () => {
    const el = M && $p('#plMark'); if (!el) return;
    const t = ((performance.now() - t0) % period) / period;
    M.markPos = t < 0.5 ? t * 2 : 2 - t * 2;
    el.style.left = (M.markPos * 100) + '%'; el.classList.toggle('back', t >= 0.5);
    M.serveTimer = requestAnimationFrame(mk);
  };
  M.serveTimer = requestAnimationFrame(mk);
}
function onKey(e) {
  if (!M || M.closed || (e.target && (e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT'))) return;
  const kind = $p('#plDock').dataset.kind;
  if (M.stepRes && !kind && $p('#plSheet').hidden && (e.code === 'Space' || e.key === 'ArrowRight' || (e.key === 'Enter' && !(e.target && e.target.closest && e.target.closest('button, select, input, a'))))) { e.preventDefault(); M.stepRes(); return; }
  if (e.code === 'Space' && kind === 'serve') { e.preventDefault(); M.serveHit && M.serveHit(); }
  else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && kind === 'serve' && M.svStep === 1) { e.preventDefault(); M.serveAim && M.serveAim(e.key === 'ArrowLeft' ? -1 : 1); }
  else if (e.key === 'Enter' && kind && kind !== 'serve' && !(e.target && e.target.closest && e.target.closest('button, select, input, a'))) { e.preventDefault(); M.go && M.go(); }
  else if (e.key === 'Escape') { e.preventDefault(); const sh = $p('#plSheet'); if (!sh.hidden) closeSheet(); else if (!M.done) openLeave(); }
}

// ---------------------------------------------------------------- menu, sheets, subs, settings
function closeSheet() { const sh = $p('#plSheet'); sh.hidden = true; sh.innerHTML = ''; if (M.sheetPaused) { M.sheetPaused = false; M.paused = false; pump(); } M.root.focus(); }
function openSheet(html, cls) { const sh = $p('#plSheet'); sh.innerHTML = '<div class="sh-box' + (cls ? ' ' + cls : '') + '">' + html + '</div>'; sh.hidden = false; if (!M.paused) { M.paused = true; M.sheetPaused = true; } if (!M.root.contains(document.activeElement)) M.root.focus(); }
// the exit button: pause with continue, restart, current result, settings and leave
// leaving like in the game (CC video 03.11.2026): a "Confirmation" with Restart and Exit Match, the X goes back to the match
const CLIP = '<svg class="cf-clip" viewBox="0 0 40 60" aria-hidden="true"><path d="M27 14v28a8 8 0 0 1-16 0V10a6 6 0 0 1 12 0v30a3.5 3.5 0 0 1-7 0V16" fill="none" stroke-width="3.2" stroke-linecap="round"/></svg>';
function openLeave() {
  if (!M) return; const T = tx();
  openSheet(`<div class="cf" role="alertdialog" aria-modal="true" aria-labelledby="cfT" aria-describedby="cfX" data-noi18n>${CLIP}
    <div class="cf-h"><b id="cfT">${esc(T.confT)}</b><i class="cf-dots" aria-hidden="true"></i><button type="button" class="cf-x" id="cfClose" aria-label="${esc(T.close)}" title="${esc(T.close)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
    <div class="cf-b"><p id="cfX">${esc(T.confTxt)}</p>
      <div class="cf-btns"><button type="button" class="cf-btn red" id="cfRe"><span>${esc(T.restartB)}</span><i aria-hidden="true">HAIKYU!!</i></button><button type="button" class="cf-btn cyan" id="cfEx"><span>${esc(T.exitB)}</span><i aria-hidden="true">HAIKYU!!</i></button></div></div></div>`, 'conf');
  const sh = $p('#plSheet');
  sh.querySelector('#cfClose').addEventListener('click', closeSheet);
  sh.querySelector('#cfRe').addEventListener('click', () => restart());
  sh.querySelector('#cfEx').addEventListener('click', () => PLAY.close());
  sh.addEventListener('click', e => { if (e.target === sh) closeSheet(); }, {once: true});
  const f = sh.querySelector('#cfEx'); if (f) f.focus();
}
function openSubs() {
  if (M.done) return;
  const sim = M.sim, left = sim.cc.maxSubs - sim.subsUsed - M.subQueue.length;
  const st = {out: null, in: null};
  const draw = () => {
    const court = sim.court().filter(p => !p.isLibero), rep = sim.players.find(p => p.replaced);
    const outs = court.concat(rep ? [rep] : []);
    // no libero (he only comes on for a libero) and no starter who is being served for (he comes back by himself)
    const bench = sim.players.filter(p => !p.onCourt && !p.replaced && !p.isLibero && p.role !== 'Li' && !p.pinchOut && !M.subQueue.some(q => q.in === p.id));
    openSheet(`<div class="sh-head"><b>Wechsel</b><span>noch ${Math.max(0, left)} von ${sim.cc.maxSubs}</span><button class="pbtn ghost" id="shX">Schließen</button></div>
      <p class="hint">Wer raus soll, dann wer reinkommt. Der Wechsel passiert nach der laufenden Rallye.</p>
      ${rep && sim.cc.subBehindLibero !== false ? `<p class="hint">${esc(rep.short)} wird vom Libero vertreten. Wer für ihn reinkommt, bleibt hinter dem Libero, bis der auf Position 4 oder 1 muss.</p>` : ''}
      <div class="sh-cols"><div><span class="pl-lab">Raus</span>${outs.map(p => `<button class="pcard sm ${st.out === p.id ? 'on' : ''}" data-o="${p.id}" style="--rc:${ROLE_COL[p.role]}"><b>${esc(p.short)}</b><span>${p.replaced ? 'durch Libero ersetzt' : 'Pos ' + p.slot} · Ausdauer ${Math.round(p.stamina)}</span></button>`).join('')}</div>
      <div><span class="pl-lab">Rein</span>${bench.map(p => `<button class="pcard sm ${st.in === p.id ? 'on' : ''}" data-i="${p.id}" style="--rc:${ROLE_COL[p.role]}"><b>${esc(p.short)}</b><span>${p.role} · Ausdauer ${Math.round(p.stamina)}</span></button>`).join('') || '<p class="hint">Keine Bankspieler frei.</p>'}</div></div>
      ${M.subQueue.length ? `<p class="hint">Geplant: ${M.subQueue.map(q => `${esc(P(q.in).short)} für ${esc(P(q.out).short)}`).join(', ')}</p>` : ''}
      <div class="dk-foot"><span></span><button class="pbtn primary" id="shGo" ${st.out && st.in && left > 0 ? '' : 'disabled'}>Wechseln</button></div>`);
    const sh = $p('#plSheet');
    sh.querySelector('#shX').addEventListener('click', closeSheet);
    sh.querySelectorAll('[data-o]').forEach(b => b.addEventListener('click', () => { st.out = +b.dataset.o; draw(); }));
    sh.querySelectorAll('[data-i]').forEach(b => b.addEventListener('click', () => { st.in = +b.dataset.i; draw(); }));
    sh.querySelector('#shGo').addEventListener('click', () => { M.subQueue.push({out: st.out, in: st.in}); M.sim.manualSubs = (M.sim.manualSubs || []).concat([{out: st.out, in: st.in, afterRally: -1}]); renderBench(); closeSheet(); });
  };
  draw();
}
function applySubsNow() {
  if (!M.sim.manualSubs || !M.sim.manualSubs.length) { M.subQueue = []; return; }
  M.sim.doSubs(true); M.subQueue = []; renderBench();
}
// planned subs from the line-up stay in the engine (team.subs); manual ones go through sim.manualSubs at the next break
function openSettings() {
  const m = settings.manual, T = tx();
  openSheet(`<div class="sh-head"><b>Einstellungen</b><span></span><button class="pbtn ghost" id="shX">Schließen</button></div>
    <span class="pl-lab">Selbst entscheiden bei</span>
    <div class="sh-checks">${Object.entries(KIND_DE).map(([k, l]) => `<label class="check"><input type="checkbox" data-m="${k}" ${m[k] ? 'checked' : ''}> ${l}</label>`).join('')}</div>
    <p class="hint">Bereite Skills setzt jeder Spieler automatisch ein, wie im Spiel. Selbst wählst du, wer blockt und wer angreift, und das Timing beim Aufschlag. Alles andere entscheidet die KI wie im Simulator.</p>
    <label class="check"><input type="checkbox" id="shClock" ${settings.clock ? 'checked' : ''}> Uhr läuft weiter, während du entscheidest (wie im Original)</label>
    <div class="sh-row" data-noi18n><span class="pl-lab">${esc(T.tempo)}</span><select class="pbtn" id="shSpeed" aria-label="${esc(T.tempo)}">${SPEEDS.map(v => `<option value="${v}" ${+settings.speed === v ? 'selected' : ''}>${esc(speedName(v))}</option>`).join('')}</select></div>
    <p class="hint" data-noi18n>${esc(T.tempoHint)}</p>
    <label class="check"><input type="checkbox" id="shFx" ${settings.fx !== false ? 'checked' : ''}> Animationen wie im Spiel</label>
    <p class="hint">Punktetafel nach jedem Punkt, Team Morale Awakening und das dunkle Feld bei „Choose Spiker“, auch auf Auto. Antippen überspringt sie. Ab 3× Tempo aus.</p>
    <div class="sh-row"><span class="pl-lab">Gegner</span><select class="pbtn" id="shOpp" aria-label="Gegner"><option value="">Automatisch (nach Specialty des Gegners)</option>${Object.entries(OPP_TEAMS).map(([k, t]) => `<option value="${k}" ${settings.oppSchool === k ? 'selected' : ''} data-noi18n>${esc(t.label)}</option>`).join('')}</select></div>
    <p class="hint">Welche Schule auf der anderen Seite steht: Name und, in 3D, die Spieler der Schule aus dem Club Contest des Spiels. Die Stärke des Gegners ändert sich dadurch nicht. Automatisch: Receive Aoba Johsai, Power Johzenji, Block Date Kogyo, Quick Karasuno (Inarizaki, wenn bei dir selbst Karasuno-Spieler stehen).</p>
    <div class="sh-row sh-3d"><span class="pl-lab">3D-Modus</span><button type="button" class="pbtn sh-tog${settings.d3 ? ' on' : ''}" id="shD3" data-noi18n aria-pressed="${settings.d3 ? 'true' : 'false'}">${settings.d3 ? 'An' : 'Aus'}</button></div>
    <p class="hint">Spieler als 3D-Figuren mit Animationen für jede Aktion. Jede Version ist nach ihren Bildern gebaut: Kopf aus dem Kopfbild, Oberteil aus dem Bild (Nummer, Logo, Muster), SP-Versionen in ihrem Outfit. Was sie in der Hand halten, bleibt weg. Die Bilder enden an der Hüfte, darunter geht das Outfit passend weiter.</p>
    <div class="sh-sub${settings.d3 ? '' : ' off'}" id="shSub3">
    <label class="check"><input type="checkbox" id="shCam" ${settings.gcam !== false ? 'checked' : ''}> Kamera wie im Spiel (3D)</label>
    <p class="hint">Die Kameras aus den Spieldateien: Nahaufnahme beim Aufschlag, die Kamera folgt dem Ball, eigene Einstellungen beim Angriff, bei Ultimates und nach dem Punkt, dazu Zeitlupe und Wackeln bei harten Bällen. Aus: fester Blick aufs ganze Feld.</p>
    <label class="check"><input type="checkbox" id="shGlb" ${settings.glb !== false ? 'checked' : ''}> Neue 3D-Modelle aus den Ganzkörperbildern</label>
    <p class="hint" data-noi18n>${esc(tx().glbHint)}</p>
    </div>
    <label class="check"><input type="checkbox" id="shConcede" ${M.opts.team && M.opts.team.concedeFirst ? 'checked' : ''}> Ersten Punkt abgeben (Aufschlag-Trick)</label>
    <p class="hint">Wie im CC-Lauf deines Freundes: Der erste Ballwechsel geht verloren, der Gegner schlägt einmal auf, das Team rotiert einmal, danach geht es normal weiter und der Spieler von Position 2 schlägt auf. Gilt sofort, solange der erste Ballwechsel läuft, sonst ab „Neu starten“. Dauerhaft unter „Wechsel → Angriff“ (Knopf unter dem Feld).</p>
    <div class="sh-row sh-res"><button type="button" class="pbtn" id="shRes">${esc(T.result)}</button></div>`);
  const sh = $p('#plSheet');
  sh.querySelector('#shX').addEventListener('click', closeSheet);
  sh.querySelectorAll('[data-m]').forEach(c => c.addEventListener('change', () => { settings.manual[c.dataset.m] = c.checked; saveSettings(); }));
  sh.querySelector('#shClock').addEventListener('change', e => { settings.clock = e.target.checked; saveSettings(); });
  sh.querySelector('#shSpeed').addEventListener('change', e => setSpeed(e.target.value));
  sh.querySelector('#shFx').addEventListener('change', e => { settings.fx = e.target.checked; saveSettings(); });
  // 3D mode: one button; what belongs to it (the game's camera, the new models) sits under it and is only live with 3D on
  const sync3 = () => { const b = sh.querySelector('#shD3'), on = !!settings.d3; if (!b) return; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.textContent = HFH.tr ? HFH.tr(on ? 'An' : 'Aus') : (on ? 'An' : 'Aus'); sh.querySelector('#shSub3').classList.toggle('off', !on); for (const i of sh.querySelectorAll('#shSub3 input')) i.disabled = !on; };
  sh.querySelector('#shD3').addEventListener('click', async e => {
    const b = e.currentTarget, on = !settings.d3, m = M; if (b.disabled) return;
    if (on && !HFH.P3D && HFH.lazy) { b.disabled = true; b.textContent = '…';
      // nach 20 Sekunden ohne Antwort ist der Knopf wieder frei und fragt beim nächsten Druck neu an; kommt die Datei doch noch, geht 3D von selbst an
      const uhr = setTimeout(() => { d3neu = true; b.disabled = false; sync3(); toastP(HFH.dauertText(HFH.LANG)); }, 20000);
      try { await HFH.lazy('peak-3d.js', d3neu); } catch (x) { /* Meldung unten */ } clearTimeout(uhr); b.disabled = d3neu = false;
      if (!HFH.P3D) { sync3(); const t = '3D konnte nicht geladen werden. Prüf deine Verbindung und versuch es noch einmal.'; toastP(HFH.tr ? HFH.tr(t) : t); return; }
      if (M !== m) return; }
    set3D(on); sync3();
  });
  sync3();
  sh.querySelector('#shOpp').addEventListener('change', e => { settings.oppSchool = e.target.value; saveSettings(); renderStatic(); if (M && M.r3) { set3D(false, true); set3D(true, true); } });
  sh.querySelector('#shCam').addEventListener('change', e => { settings.gcam = e.target.checked; saveSettings(); });
  sh.querySelector('#shGlb').addEventListener('change', e => { settings.glb = e.target.checked; saveSettings(); if (M && M.r3) { set3D(false, true); set3D(true, true); } });
  sh.querySelector('#shRes').addEventListener('click', () => showEnd(true));
  sh.querySelector('#shConcede').addEventListener('change', e => {
    const on = e.target.checked;
    M.opts.team = Object.assign({}, M.opts.team, {concedeFirst: on});
    if (M.sim && M.sim.team) M.sim.team.concedeFirst = on;
    if (M.opts.onConcede) M.opts.onConcede(on);
  });
}
// the 3D view on or off; off when the browser has no WebGL
function set3D(on, quiet) {
  if (!M) return;
  settings.d3 = !!on; saveSettings();
  if (on && !M.r3) {
    const st = $p('#plStage');
    M.r3 = HFH.P3D && HFH.P3D.supported() ? HFH.P3D.create(st, {paused: () => { const d = $p('#plDock'), cut = $p('#plCut'); return !!(M && ((d && d.classList.contains('open') && d.dataset.kind && d.dataset.kind !== 'serve') || (cut && cut.classList.contains('show')) || M.root.classList.contains('choosing'))); }, full: M.root, gcam: () => settings.gcam !== false, speed: () => +settings.speed || 1, Z0, serveUI: () => { const d = $p('#plDock'); return !!(d && d.classList.contains('open') && d.dataset.kind === 'serve'); }, onCam: () => { if (M && M.aimPos) M.aimPos(); }, glb: settings.glb !== false, oppIds: oppIds(), baseOf, CAMP, CF, CR, CU, BOX, OUR, OPP, SERVE_US, SERVE_OPP, P: id => P(id), onPos: (id, w) => { const el = M.tokens[id]; if (el) { const q = proj(w[0], w[1]), fx = (q.x - BOX.x0) / BOX.w, fy = (q.y - BOX.y0) / BOX.h; el.style.left = pctX(q.x); el.style.top = pctY(q.y); el.classList.toggle('off3', fx < 0.02 || fx > 0.98 || fy < 0.04 || fy > 0.98); } }}) : null;
    if (!M.r3) { settings.d3 = false; saveSettings(); if (!quiet) toastP('3D geht in diesem Browser nicht (kein WebGL).'); return; }
    M.root.classList.add('m3d'); camProj = (x, y, z) => M && M.r3 && M.r3.proj ? M.r3.proj(x, y, z) : null;
    if (M.lineup) M.r3.lineup(M.lineup.slots, M.hud && M.hud.serving);
    if (M.ball) { const w = M.ballW; if (w) M.r3.ballAt(w); }
  } else if (!on && M.r3) { M.r3.destroy(); M.r3 = null; camProj = null; M.root.classList.remove('m3d'); }
}
// the referee raises the arm on the side of the team that won the point (2D; our half is on the left)
function refSignal(mine) { const c = $p('.g-court'); if (!c) return; c.classList.remove('ref-us', 'ref-opp'); void c.getBoundingClientRect(); c.classList.add(mine ? 'ref-us' : 'ref-opp'); clearTimeout(M.refT); M.refT = setTimeout(() => c.classList.remove('ref-us', 'ref-opp'), 1600); }
// the crowd jumps up after our points (2D)
function cheerCrowd() { const c = $p('.g-court'); if (!c || fast()) return; c.classList.remove('cheer'); void c.getBoundingClientRect(); c.classList.add('cheer'); clearTimeout(M.cheerT); M.cheerT = setTimeout(() => c.classList.remove('cheer'), 1800); }

// ---------------------------------------------------------------- result: score, tiles and the average value of every action per player (test, 02.11.2026)
function showEnd(early) {
  closeDock();
  const r = M.result || M.sim.result(), T = tx(), pc = HFH.LANG === 'en' ? '%' : ' %';
  const per = r.per.filter(x => x.touches > 0).sort((a, b) => b.power - a.power);
  const kinds = KINDS.filter(k => per.some(x => M.agg[x.id] && M.agg[x.id][k]));
  const avg = a => a.sum / a.n;
  const top = {}; for (const k of kinds) top[k] = Math.max(0, ...per.map(x => { const a = (M.agg[x.id] || {})[k]; return a ? avg(a) : 0; }));
  const best = M.best ? P(M.best.id) : null;
  const tip = (k, a) => `${T.cols[k]}: Ø ${fmt(avg(a))} · ${T.max} ${fmt(a.max)} · ${T.min} ${fmt(a.min)} · ${a.n}×${a.ult ? ` · ${a.ult}× Ult` : ''}${a.crit ? ' · ' + T.critN(a.crit) : ''}`;
  const mm = a => a.n > 1 ? `<small class="mm"><i class="up" aria-label="${esc(T.max)}">▲</i>${cfmt(a.max)} <i class="dn" aria-label="${esc(T.min)}">▼</i>${cfmt(a.min)}</small>` : '';
  const cell = (k, a) => !a ? '<td class="na">–</td>' : `<td class="av ${per.length > 1 && avg(a) >= top[k] * 0.9995 ? 'best' : ''}" title="${esc(tip(k, a))}"><b>${cfmt(avg(a))}</b>${mm(a)}<small>${a.n}×</small></td>`;
  const detail = g => kinds.filter(k => g[k]).map(k => {
    const a = g[k], sks = Object.entries(a.sk).sort((x, y) => avg(y[1]) - avg(x[1]));
    return `<div class="ed-k"><span class="ed-t">${esc(T.cols[k])}</span>${sks.map(([n, s]) => `<span class="ed-s ${s.ult ? 'u' : ''}">${esc(n ? tcase0(n) : T.noSkill)}${s.ult ? '<em>ULT</em>' : ''} <b>Ø ${cfmt(avg(s))}</b>${s.n > 1 ? ` <small class="mm"><i class="up">▲</i>${cfmt(s.max)} <i class="dn">▼</i>${cfmt(s.min)}</small>` : ''} <small>${s.n}×</small></span>`).join('')}<span class="ed-m">${esc(T.max)} ${cfmt(a.max)} · ${esc(T.min)} ${cfmt(a.min)}${a.crit ? ' · ' + esc(T.critN(a.crit)) : ''}</span></div>`;
  }).join('');
  const rows = per.map(x => {
    const g = M.agg[x.id] || {}, p = P(x.id), sh = r.score ? x.power / r.score * 100 : 0;
    return `<tr class="er" data-er="${x.id}" tabindex="0" aria-expanded="false"><td class="pn"><span class="dot" style="--rc:${p ? ROLE_COL[p.isLibero ? 'Li' : p.role] : '#999'}"></span>${esc(x.short)}</td><td class="sh" title="${esc(T.total)}: ${fmt(x.power)}"><b>${Math.round(sh)}${pc}</b><span class="shb"><i style="width:${Math.min(100, sh).toFixed(1)}%"></i></span></td>${kinds.map(k => cell(k, g[k])).join('')}</tr>
      <tr class="ed" data-ed="${x.id}" hidden><td colspan="${2 + kinds.length}">${detail(g)}</td></tr>`;
  }).join('');
  const going = early && !M.done;
  openSheet(`<div class="end" data-noi18n>
    <span class="pl-lab">${esc(going ? T.stopped : T.end)}</span>
    ${M.pvp && r.pvp ? `<div class="end-score"><b>${r.pvp.score[0]} : ${r.pvp.score[1]}</b><span>${esc((r.pvp.win ? {de: 'Sieg', en: 'Victory', fr: 'Victoire', es: 'Victoria', pt: 'Vitória'} : {de: 'Niederlage', en: 'Defeat', fr: 'Défaite', es: 'Derrota', pt: 'Derrota'})[HFH.LANG] || (r.pvp.win ? 'Victory' : 'Defeat'))}</span></div>` : `<div class="end-score"><b>${fmt(r.score)}</b><span>${esc(T.score)}</span></div>`}
    <div class="end-tiles"><div><b>${r.points.us} : ${r.points.opp}</b><span>${esc(T.points)}</span></div><div><b>${r.rallies}</b><span>${esc(T.rallies)}</span></div>
      <div><b>${M.best ? fmt(M.best.power) : '–'}</b><span>${esc(T.best)}${best ? ': ' + esc(best.short) + (M.best.skill ? ' · ' + esc(tcase0(M.best.skill)) : '') : ''}</span></div>
      <div title="Team Morale"><b>${fmt(Math.round((r.morale && r.morale.total) || 0))}</b><span>${esc(T.moraleTot((r.morale && r.morale.awakenings) || 0))}</span></div></div>
    <div class="end-h"><b>${esc(T.avgH)}</b><span class="hint">${esc(T.avgHint)}</span></div>
    <div class="end-tabw"><table class="end-tab avg"><thead><tr><th>${esc(T.player)}</th><th>${esc(T.share)}</th>${kinds.map(k => `<th>${esc(T.cols[k])}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>
    <div class="dk-foot">${going ? `<button class="pbtn" id="enGo">${esc(T.resume)}</button>` : ''}<button class="pbtn ghost" id="enBack">${esc(going ? T.leave : T.back)}</button><button class="pbtn primary" id="enAgain">${esc(going ? T.restart : T.again)}</button></div>
  </div>`, 'endbox');
  const sh = $p('#plSheet');
  sh.querySelectorAll('[data-er]').forEach(tr => {
    const tog = () => { const d = sh.querySelector(`[data-ed="${tr.dataset.er}"]`); if (!d) return; d.hidden = !d.hidden; tr.classList.toggle('open', !d.hidden); tr.setAttribute('aria-expanded', String(!d.hidden)); };
    tr.addEventListener('click', tog); tr.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tog(); } });
  });
  const g = sh.querySelector('#enGo'); if (g) g.addEventListener('click', closeSheet);
  sh.querySelector('#enBack').addEventListener('click', () => PLAY.close());
  sh.querySelector('#enAgain').addEventListener('click', restart);
  if (M.opts.onResult && M.done) M.opts.onResult(r);
}
function toastP(msg) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2400); }
})();
