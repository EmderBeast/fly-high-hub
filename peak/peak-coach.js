/* Peak Challenge – Team Coach (12.11.2026), like the CC-Simulator's Team Coach: a wizard with 8 steps (goal, team, subs and
 * libero, players, memories, potentials, coaches, analysis). At the end the coach tries every change that only uses what
 * you have (or the meta builds), measures each with the Peak Challenge engine against the chosen opponents and shows the
 * single suggestions with their gain, the best combination of them and upgrades for later, each with one tap to apply.
 *
 * Goal of the measure: points per set (your points minus the opponent's, one set to 5) against the opponents, averaged.
 * It moves less by chance than the win rate (a set to 5 is short); the win rate is shown next to it.
 * - Angriff: your team challenges with its subs (up to 4) against the top 5 (or 10) defenses or the chosen opponent.
 * - Verteidigung: your team as the saved defense (no sub plan; libero, serve pre-setting and auto switch) against the top 5
 *   attack teams with their subs.
 * 24.12.2026: the calculation is peak-coach-run.js: the matches run on several cores (the runner of ../hub/teamfit.js), every suggestion
 * has to win again on matches the search has not seen, every number shows its ±, what may still be luck stands in a list of its own,
 * "Choose Spiker" is one of the changes, and "Automatisch verbessern" goes on with the better team until nothing helps any more.
 * Texts in 5 languages (AT below); the coach's area is marked data-noi18n, the page's dictionary leaves it alone.
 * HFH.peakCoach(api) returns {html, bind}. */
(function (root) {
'use strict';
const HFH = root.HFH;
HFH.peakCoach = function (api) {
const {D, META, S, esc, clone, ch, short, baseUp, pchip, headOf, subPair, coachAv, coachOf, INVM, store, ranking, withCheer, rulesNow,
  engineTeam, build, okChar, swapIds, ratingOf, liActive, liIds, toast, render, saveTeams, go, busyUi} = api;
// 08.12.2026: team rating for the Quick Win (attacker's rating >= 1.15 x the defense's wins at once) and the specialty tags
const teamRating = api.teamRating || (() => 0), QW = (HFH.PVP && HFH.PVP.quickWinRatio) || 1.15;
const RUN = HFH.peakCoachRun, HG = root.HFHGenau;

// ---------------------------------------------------------------- texts: German, English, French, Spanish, Portuguese
const AT = {
  stepOf: ['Schritt {0} von {1}', 'Step {0} of {1}', 'Étape {0} sur {1}', 'Paso {0} de {1}', 'Passo {0} de {1}'],
  nGoal: ['Ziel', 'Goal', 'Objectif', 'Objetivo', 'Objetivo'], nTeam: ['Team', 'Team', 'Équipe', 'Equipo', 'Time'],
  nSubs: ['Wechsel', 'Subs', 'Remplacements', 'Cambios', 'Substituições'], nChars: ['Spieler', 'Players', 'Joueurs', 'Jugadores', 'Jogadores'],
  nMems: ['Memories', 'Memories', 'Memories', 'Memories', 'Memories'], nPots: ['Potentials', 'Potentials', 'Potentiels', 'Potenciales', 'Potenciais'],
  nCoach: ['Coaches', 'Coaches', 'Coachs', 'Entrenadores', 'Treinadores'], nEval: ['Auswertung', 'Analysis', 'Analyse', 'Análisis', 'Análise'],
  tGoal: ['Angriff oder Verteidigung, gegen wen', 'Attack or defense, against whom', 'Attaque ou défense, contre qui', 'Ataque o defensa, contra quién', 'Ataque ou defesa, contra quem'],
  tTeam: ['Dein Team mit Bank', 'Your team and bench', 'Ton équipe et le banc', 'Tu equipo y el banquillo', 'Seu time e o banco'],
  tSubs: ['Wechsel, Libero und Aufschlag', 'Subs, libero and serve', 'Remplacements, libéro et service', 'Cambios, líbero y saque', 'Substituições, líbero e saque'],
  tChars: ['Welche Spieler er probiert', 'Which players he tries', 'Quels joueurs il essaie', 'Qué jugadores prueba', 'Quais jogadores ele testa'],
  tMems: ['Memories, die du hast', 'Memories you own', 'Memories que tu as', 'Memories que tienes', 'Memories que você tem'],
  tPots: ['Potentials, die du hast', 'Potentials you own', 'Potentiels que tu as', 'Potenciales que tienes', 'Potenciais que você tem'],
  tCoach: ['Coaches', 'Coaches', 'Coachs', 'Entrenadores', 'Treinadores'],
  tEval: ['Was du für die Peak Challenge ändern solltest', 'What to change for the Peak Challenge', 'Ce qu’il faut changer pour le Peak Challenge', 'Qué cambiar para el Peak Challenge', 'O que mudar para o Peak Challenge'],
  back: ['Zurück', 'Back', 'Retour', 'Atrás', 'Voltar'], next: ['Weiter', 'Next', 'Suivant', 'Siguiente', 'Avançar'],
  toEval: ['Zur Auswertung', 'To the analysis', 'Vers l’analyse', 'Al análisis', 'Para a análise'],
  // 1 goal
  goalIntro: ['In der Peak Challenge greifst du an (du darfst bis zu 4 Mal wechseln) und dein Team steht als gespeicherte Verteidigung für andere bereit (ohne Wechsel-Plan). Wähl, was der Coach verbessern soll und gegen wen er testet.',
    'In the Peak Challenge you attack (you may sub up to 4 times) and your team waits as a saved defense for others (no sub plan). Choose what the coach should improve and whom he tests against.',
    'Dans le Peak Challenge, tu attaques (jusqu’à 4 remplacements) et ton équipe attend les autres comme défense enregistrée (sans plan de remplacements). Choisis ce que le coach doit améliorer et contre qui il teste.',
    'En el Peak Challenge atacas (puedes hacer hasta 4 cambios) y tu equipo espera a los demás como defensa guardada (sin plan de cambios). Elige qué debe mejorar el coach y contra quién prueba.',
    'No Peak Challenge você ataca (pode substituir até 4 vezes) e seu time fica como defesa salva para os outros (sem plano de substituições). Escolha o que o coach deve melhorar e contra quem ele testa.'],
  mAtk: ['Angriff', 'Attack', 'Attaque', 'Ataque', 'Ataque'], mDef: ['Verteidigung', 'Defense', 'Défense', 'Defensa', 'Defesa'],
  mAtkD: ['Dein Team fordert heraus, mit Wechsel-Plan (bis zu 4 Wechsel).', 'Your team challenges, with a sub plan (up to 4 subs).', 'Ton équipe défie, avec un plan de remplacements (jusqu’à 4).', 'Tu equipo desafía, con plan de cambios (hasta 4).', 'Seu time desafia, com plano de substituições (até 4).'],
  mDefD: ['Dein Team als gespeicherte Verteidigung: kein Wechsel-Plan, nur Libero, Aufschlag-Voreinstellung und Auto-Wechsel.', 'Your team as the saved defense: no sub plan, only libero, serve pre-setting and auto switch.', 'Ton équipe comme défense enregistrée : pas de plan, seulement libéro, pré-réglage de service et remplacement auto.', 'Tu equipo como defensa guardada: sin plan de cambios, solo líbero, preajuste de saque y cambio automático.', 'Seu time como defesa salva: sem plano, só líbero, pré-ajuste de saque e substituição automática.'],
  vs: ['Testen gegen', 'Test against', 'Tester contre', 'Probar contra', 'Testar contra'],
  vsTop5: ['die Top 5 Verteidigungen', 'the top 5 defenses', 'les 5 meilleures défenses', 'las 5 mejores defensas', 'as 5 melhores defesas'],
  vsTop10: ['die Top 10 Verteidigungen', 'the top 10 defenses', 'les 10 meilleures défenses', 'las 10 mejores defensas', 'as 10 melhores defesas'],
  vsOpp: ['den Gegner unter „Aufstellung“', 'the opponent under “Lineup”', 'l’adversaire sous « Composition »', 'el rival en «Alineación»', 'o adversário em “Escalação”'],
  vsAtk5: ['die Top 5 Angriffsteams', 'the top 5 attack teams', 'les 5 meilleures équipes d’attaque', 'los 5 mejores equipos de ataque', 'os 5 melhores times de ataque'],
  vsAtk10: ['die Top 10 Angriffsteams', 'the top 10 attack teams', 'les 10 meilleures équipes d’attaque', 'los 10 mejores equipos de ataque', 'os 10 melhores times de ataque'],
  server: ['Server', 'Server', 'Serveur', 'Servidor', 'Servidor'], glob: ['Global', 'Global', 'Global', 'Global', 'Global'], jp: ['Japan', 'Japan', 'Japon', 'Japón', 'Japão'],
  serverD: ['Global: nur Charaktere, die es in Global gibt, und die Global-Meta. Japan: alle.', 'Global: only characters that exist in Global, and the Global meta. Japan: all.', 'Global : seulement les personnages de Global et la méta Global. Japon : tous.', 'Global: solo personajes de Global y la meta Global. Japón: todos.', 'Global: só personagens do Global e a meta Global. Japão: todos.'],
  field: ['Gegner im Test', 'Opponents in the test', 'Adversaires du test', 'Rivales de la prueba', 'Adversários do teste'],
  // 2 team
  teamIntro: ['Das ist das Team, das der Coach verbessert. Du stellst es unter „Aufstellung“ auf; ein Tipp auf einen Spieler bringt dich dorthin.', 'This is the team the coach improves. You set it up under “Lineup”; tap a player to go there.', 'C’est l’équipe que le coach améliore. Tu la composes sous « Composition » ; touche un joueur pour y aller.', 'Este es el equipo que mejora el coach. Lo preparas en «Alineación»; toca un jugador para ir allí.', 'Este é o time que o coach melhora. Você monta em “Escalação”; toque num jogador para ir lá.'],
  srcTeam: ['Welches Team', 'Which team', 'Quelle équipe', 'Qué equipo', 'Qual time'],
  srcMine: ['Dein Team (unter „Aufstellung“ links)', 'Your team (under “Lineup”, left)', 'Ton équipe (sous « Composition », à gauche)', 'Tu equipo (en «Alineación», izquierda)', 'Seu time (em “Escalação”, à esquerda)'],
  noInvProf: ['Im Testlabor und bei den Top Teams zählt das Inventar nicht. Wähl unter „Aufstellung“ oben „Mein Team“, damit der Coach mit deinen Spielern, Memories und Potentials arbeitet.', 'In the test lab and the top teams the inventory does not count. Pick “My team” at the top under “Lineup” so the coach works with your players, memories and potentials.', 'Dans le labo de test et les meilleures équipes, l’inventaire ne compte pas. Choisis « Mon équipe » en haut sous « Composition » pour que le coach utilise tes joueurs, memories et potentiels.', 'En el laboratorio y en los mejores equipos el inventario no cuenta. Elige «Mi equipo» arriba en «Alineación» para que el coach use tus jugadores, memories y potenciales.', 'No laboratório e nos melhores times o inventário não conta. Escolha “Meu time” no alto em “Escalação” para o coach usar seus jogadores, memories e potenciais.'],
  bestNote: ['Die Top Teams werden nicht gespeichert. Übernommene Vorschläge gehen beim Wechsel des Profils verloren; kopier das Team vorher ins Testlabor.', 'The top teams are not saved. Applied suggestions are lost when you switch the profile; copy the team to the test lab first.', 'Les meilleures équipes ne sont pas enregistrées. Les suggestions appliquées se perdent au changement de profil ; copie d’abord l’équipe dans le labo de test.', 'Los mejores equipos no se guardan. Las sugerencias aplicadas se pierden al cambiar de perfil; copia antes el equipo al laboratorio.', 'Os melhores times não são salvos. As sugestões aplicadas se perdem ao trocar de perfil; copie antes o time para o laboratório.'],
  srcOpp: ['Das Gegner-Team (unter „Aufstellung“ rechts)', 'The opponent team (under “Lineup”, right)', 'L’équipe adverse (sous « Composition », à droite)', 'El equipo rival (en «Alineación», derecha)', 'O time adversário (em “Escalação”, à direita)'],
  starters: ['Startaufstellung', 'Starting lineup', 'Titulaires', 'Titulares', 'Titulares'], libero: ['Libero', 'Libero', 'Libéro', 'Líbero', 'Líbero'],
  bench: ['Bank', 'Bench', 'Banc', 'Banquillo', 'Banco'], coach: ['Coach', 'Coach', 'Coach', 'Entrenador', 'Treinador'], none: ['Keiner', 'None', 'Aucun', 'Ninguno', 'Nenhum'],
  r1: ['hinten rechts, schlägt auf', 'back right, serves', 'arrière droit, sert', 'atrás derecha, saca', 'atrás direita, saca'], r2: ['vorne rechts', 'front right', 'avant droit', 'delante derecha', 'frente direita'],
  r3: ['vorne Mitte', 'front middle', 'avant centre', 'delante centro', 'frente centro'], r4: ['vorne links', 'front left', 'avant gauche', 'delante izquierda', 'frente esquerda'],
  r5: ['hinten links', 'back left', 'arrière gauche', 'atrás izquierda', 'atrás esquerda'], r6: ['hinten Mitte', 'back middle', 'arrière centre', 'atrás centro', 'atrás centro'],
  invApply: ['Werte aus dem Inventar übernehmen', 'Take the values from the inventory', 'Prendre les valeurs de l’inventaire', 'Tomar los valores del inventario', 'Usar os valores do inventário'],
  invApplyD: ['Setzt bei allen Spielern, die du im Inventar hast, deren Level, Skills, Memory und Potentials ein.', 'Puts level, skills, memory and potentials from the inventory on every player you have there.', 'Met niveau, skills, memory et potentiels de l’inventaire sur chaque joueur que tu y as.', 'Pone nivel, skills, memory y potenciales del inventario en cada jugador que tengas allí.', 'Coloca nível, skills, memory e potenciais do inventário em cada jogador que você tem lá.'],
  invDone: ['Werte übernommen', 'Values taken', 'Valeurs prises', 'Valores tomados', 'Valores usados'],
  toMatch: ['Unter „Aufstellung“ ändern', 'Change under “Lineup”', 'Changer sous « Composition »', 'Cambiar en «Alineación»', 'Mudar em “Escalação”'],
  need6: ['Das Team braucht sechs Starter.', 'The team needs six starters.', 'L’équipe a besoin de six titulaires.', 'El equipo necesita seis titulares.', 'O time precisa de seis titulares.'],
  // 3 subs
  subsIntro: ['So spielt dein Team gerade. Der Coach kann diese Einstellungen selbst ändern, wenn du unten das Häkchen setzt.', 'This is how your team plays now. The coach may change these settings himself when you tick the box below.', 'Voici comment ton équipe joue. Le coach peut changer ces réglages lui-même si tu coches la case ci-dessous.', 'Así juega tu equipo ahora. El coach puede cambiar estos ajustes si marcas la casilla de abajo.', 'É assim que seu time joga agora. O coach pode mudar esses ajustes se você marcar a caixa abaixo.'],
  liFor: ['Libero für', 'Libero for', 'Libéro pour', 'Líbero por', 'Líbero para'], liOff: ['Libero: aus (wird nie eingewechselt)', 'Libero: off (never comes on)', 'Libéro : désactivé (n’entre jamais)', 'Líbero: desactivado (nunca entra)', 'Líbero: desligado (nunca entra)'],
  subsT: ['Wechsel-Plan ({0} von 4)', 'Sub plan ({0} of 4)', 'Plan de remplacements ({0} sur 4)', 'Plan de cambios ({0} de 4)', 'Plano de substituições ({0} de 4)'],
  afterR: ['nach Ballwechsel {0}', 'after rally {0}', 'après l’échange {0}', 'tras el rally {0}', 'após o rally {0}'],
  noSubs: ['Keine Wechsel geplant.', 'No subs planned.', 'Aucun remplacement prévu.', 'No hay cambios previstos.', 'Nenhuma substituição planejada.'],
  defNoPlan: ['Verteidigung: kein Wechsel-Plan (wie im Spiel).', 'Defense: no sub plan (like the game).', 'Défense : pas de plan (comme dans le jeu).', 'Defensa: sin plan de cambios (como en el juego).', 'Defesa: sem plano (como no jogo).'],
  serve: ['Aufschlag-Voreinstellung', 'Serve pre-setting', 'Pré-réglage de service', 'Preajuste de saque', 'Pré-ajuste de saque'], off: ['aus', 'off', 'désactivé', 'desactivado', 'desligado'],
  auto: ['Auto-Wechsel', 'Auto switch', 'Remplacement auto', 'Cambio automático', 'Substituição automática'], on: ['an', 'on', 'activé', 'activado', 'ligado'],
  blockLead: ['Block führt an', 'Leads the block', 'Mène le contre', 'Dirige el bloqueo', 'Lidera o bloqueio'], autoPick: ['automatisch', 'automatic', 'automatique', 'automático', 'automático'],
  catPlanD: ['Der Coach darf Wechsel, Libero, Aufschlag-Voreinstellung, Auto-Wechsel, „Choose Spiker“ und wer den Block anführt ändern.', 'The coach may change subs, libero, serve pre-setting, auto switch, “Choose Spiker” and who leads the block.', 'Le coach peut changer remplacements, libéro, pré-réglage de service, remplacement auto, « Choose Spiker » et qui mène le contre.', 'El coach puede cambiar cambios, líbero, preajuste de saque, cambio automático, «Choose Spiker» y quién dirige el bloqueo.', 'O coach pode mudar substituições, líbero, pré-ajuste de saque, substituição automática, “Choose Spiker” e quem lidera o bloqueio.'],
  // 4 players
  charsIntro: ['Der Coach setzt auf jeden Platz andere Spieler derselben Position und schaut, ob das Team dadurch besser wird.', 'The coach puts other players of the same position on every spot and checks whether the team gets better.', 'Le coach met d’autres joueurs du même poste à chaque place et regarde si l’équipe s’améliore.', 'El coach pone otros jugadores de la misma posición en cada puesto y mira si el equipo mejora.', 'O coach coloca outros jogadores da mesma posição em cada vaga e vê se o time melhora.'],
  srcMeta: ['Alle (mit vollem Build wie in der Meta)', 'All (full build like the meta)', 'Tous (build complet comme la méta)', 'Todos (build completo como la meta)', 'Todos (build completo como a meta)'],
  srcInv: ['Nur meine (Werte aus dem Inventar)', 'Only mine (values from the inventory)', 'Seulement les miens (valeurs de l’inventaire)', 'Solo los míos (valores del inventario)', 'Só os meus (valores do inventário)'],
  srcPick: ['Spieler', 'Players', 'Joueurs', 'Jugadores', 'Jogadores'],
  charsN: ['{0} Spieler zur Auswahl', '{0} players to choose from', '{0} joueurs au choix', '{0} jugadores para elegir', '{0} jogadores para escolher'],
  charsInvNone: ['Im Inventar sind noch keine Spieler. Lade unter „Inventar“ die Scan-Datei des HFH-Bots oder markier deine Spieler.', 'The inventory has no players yet. Load the HFH-Bot’s scan file under “Inventory” or mark your players.', 'L’inventaire n’a pas encore de joueurs. Charge le fichier de scan du HFH-Bot sous « Inventaire » ou coche tes joueurs.', 'El inventario aún no tiene jugadores. Carga el archivo de escaneo del HFH-Bot en «Inventario» o marca tus jugadores.', 'O inventário ainda não tem jogadores. Carregue o arquivo de scan do HFH-Bot em “Inventário” ou marque seus jogadores.'],
  toInv: ['Zum Inventar', 'To the inventory', 'Vers l’inventaire', 'Al inventario', 'Para o inventário'],
  catCharsD: ['Andere Spieler probieren', 'Try other players', 'Essayer d’autres joueurs', 'Probar otros jugadores', 'Testar outros jogadores'],
  // 5 memories
  memsIntro: ['Die Memories aus deinem Inventar (mit ihrer Stufe). Der Coach gibt jedem Spieler, der im Match spielt, jede passende Memory, die kein Mitspieler trägt.', 'The memories from your inventory (with their tier). The coach gives every player of the match every fitting memory no teammate wears.', 'Les memories de ton inventaire (avec leur rang). Le coach donne à chaque joueur du match chaque memory adaptée qu’aucun coéquipier ne porte.', 'Las memories de tu inventario (con su rango). El coach da a cada jugador del partido cada memory adecuada que no lleve un compañero.', 'As memories do seu inventário (com o nível). O coach dá a cada jogador da partida cada memory adequada que nenhum colega usa.'],
  memsN: ['{0} Memories im Inventar', '{0} memories in the inventory', '{0} memories dans l’inventaire', '{0} memories en el inventario', '{0} memories no inventário'],
  memsNone: ['Im Inventar sind noch keine Memories. Der Coach probiert dann nur „Upgrades für später“ (SP- und UR-Memories, die du nicht hast).', 'The inventory has no memories yet. Then the coach only tries “upgrades for later” (SP and UR memories you do not have).', 'L’inventaire n’a pas encore de memories. Le coach essaie alors seulement les « améliorations pour plus tard » (memories SP et UR que tu n’as pas).', 'El inventario aún no tiene memories. El coach solo prueba «mejoras para después» (memories SP y UR que no tienes).', 'O inventário ainda não tem memories. O coach só testa “melhorias para depois” (memories SP e UR que você não tem).'],
  catMemD: ['Memories aus dem Inventar probieren', 'Try memories from the inventory', 'Essayer les memories de l’inventaire', 'Probar memories del inventario', 'Testar memories do inventário'],
  tier: ['Stufe {0}', 'tier {0}', 'rang {0}', 'rango {0}', 'nível {0}'], wornBy: ['trägt {0}', 'worn by {0}', 'portée par {0}', 'la lleva {0}', 'usada por {0}'],
  // 6 potentials
  potsIntro: ['Die Legendary-Teile aus deinem Inventar. Für jeden Spieler im Match stellt der Coach aus den freien Teilen den Aufbau zusammen, den die Meta-Builds für ihn nutzen (4er- und 2er-Set, Hauptwerte, Nebenwerte), und testet ihn im Match.', 'The Legendary pieces from your inventory. For every player of the match the coach puts the free pieces together the way his meta build does (4-set and 2-set, main stats, substats) and tests it in the match.', 'Les pièces Légendaires de ton inventaire. Pour chaque joueur du match, le coach assemble les pièces libres comme son build méta (set 4 et set 2, stats principales, secondaires) et le teste en match.', 'Las piezas Legendary de tu inventario. Para cada jugador del partido, el coach junta las piezas libres como su build meta (set de 4 y de 2, stats principales, secundarias) y lo prueba en el partido.', 'As peças Lendárias do seu inventário. Para cada jogador da partida, o coach monta as peças livres como o build meta dele (set de 4 e de 2, atributos principais e secundários) e testa na partida.'],
  potsN: ['{0} Teile im Inventar, {1} davon frei', '{0} pieces in the inventory, {1} of them free', '{0} pièces dans l’inventaire, dont {1} libres', '{0} piezas en el inventario, {1} libres', '{0} peças no inventário, {1} livres'],
  potsNone: ['Im Inventar sind noch keine Potential-Teile. Lade unter „Inventar“ die Scan-Datei des HFH-Bots oder trag Teile ein.', 'The inventory has no potential pieces yet. Load the HFH-Bot’s scan file under “Inventory” or enter pieces.', 'L’inventaire n’a pas encore de pièces de potentiel. Charge le fichier de scan du HFH-Bot sous « Inventaire » ou saisis des pièces.', 'El inventario aún no tiene piezas de potencial. Carga el archivo de escaneo del HFH-Bot en «Inventario» o introduce piezas.', 'O inventário ainda não tem peças de potencial. Carregue o arquivo de scan do HFH-Bot em “Inventário” ou adicione peças.'],
  catPotD: ['Potentials aus dem Inventar probieren', 'Try potentials from the inventory', 'Essayer les potentiels de l’inventaire', 'Probar potenciales del inventario', 'Testar potenciais do inventário'],
  // 7 coaches
  coachIntro: ['Der Coach probiert die anderen Coaches mit Seltenheit, Level und PAs deines jetzigen Coaches, bei Ukai auch, auf wen sein Cooldown-Bonus fällt.', 'The coach tries the other coaches with the rarity, level and PAs of your current one, for Ukai also who gets his cooldown bonus.', 'Le coach essaie les autres coachs avec la rareté, le niveau et les PA de ton coach actuel, pour Ukai aussi qui reçoit son bonus de cooldown.', 'El coach prueba los otros entrenadores con la rareza, el nivel y los PA del actual; con Ukai, también a quién va su bonus de cooldown.', 'O coach testa os outros treinadores com a raridade, o nível e os PA do atual; com Ukai, também quem recebe o bônus de cooldown.'],
  catCoachD: ['Andere Coaches probieren', 'Try other coaches', 'Essayer d’autres coachs', 'Probar otros entrenadores', 'Testar outros treinadores'],
  current: ['jetzt', 'now', 'actuel', 'actual', 'atual'],
  // 8 analysis
  evalIntro: ['Der Coach misst jede Änderung mit der Peak-Challenge-Engine (ein Satz bis 5). Gezählt werden Punkte pro Satz (deine minus die des Gegners), weil sie weniger vom Zufall abhängen als die Siegquote; die Siegquote steht daneben. Was gut aussieht, muss zum Schluss noch einmal auf neuen Matches gewinnen, erst dann empfiehlt er es.',
    'The coach measures every change with the Peak Challenge engine (one set to 5). He counts points per set (yours minus the opponent’s) because they depend less on chance than the win rate; the win rate stands next to it. What looks good has to win again on new matches at the end, only then he suggests it.',
    'Le coach mesure chaque changement avec le moteur du Peak Challenge (un set jusqu’à 5). Il compte les points par set (les tiens moins ceux de l’adversaire), moins liés au hasard que le taux de victoire, affiché à côté. Ce qui semble bon doit gagner encore une fois sur de nouveaux matchs à la fin, et seulement alors il le conseille.',
    'El coach mide cada cambio con el motor del Peak Challenge (un set hasta 5). Cuenta puntos por set (los tuyos menos los del rival) porque dependen menos del azar que la tasa de victorias, que aparece al lado. Lo que parece bueno tiene que ganar otra vez en partidos nuevos al final, y solo entonces lo recomienda.',
    'O coach mede cada mudança com o motor do Peak Challenge (um set até 5). Ele conta pontos por set (os seus menos os do adversário) porque dependem menos da sorte que a taxa de vitória, que aparece ao lado. O que parece bom precisa ganhar de novo em partidas novas no fim, e só então ele recomenda.'],
  sumT: ['Was er testet', 'What he tests', 'Ce qu’il teste', 'Qué prueba', 'O que ele testa'],
  cPlan: ['Wechsel und Einstellungen', 'Subs and settings', 'Remplacements et réglages', 'Cambios y ajustes', 'Substituições e ajustes'], cChars: ['Spieler', 'Players', 'Joueurs', 'Jugadores', 'Jogadores'],
  cMem: ['Memories', 'Memories', 'Memories', 'Memories', 'Memories'], cPot: ['Potentials', 'Potentials', 'Potentiels', 'Potenciales', 'Potenciais'],
  cCoach: ['Coach', 'Coach', 'Coach', 'Entrenador', 'Treinador'], cUpg: ['Upgrades für später', 'Upgrades for later', 'Améliorations pour plus tard', 'Mejoras para después', 'Melhorias para depois'],
  effort: ['Aufwand', 'Effort', 'Effort', 'Esfuerzo', 'Esforço'],
  eLow: ['Niedrig', 'Low', 'Faible', 'Bajo', 'Baixo'], eMid: ['Mittel (empfohlen)', 'Medium (recommended)', 'Moyen (conseillé)', 'Medio (recomendado)', 'Médio (recomendado)'],
  eHigh: ['Hoch', 'High', 'Élevé', 'Alto', 'Alto'], eXHigh: ['Extra hoch', 'Extra high', 'Très élevé', 'Muy alto', 'Muito alto'],
  eTime: ['{0} Änderungen, etwa {1} Matches, {2}', '{0} changes, about {1} matches, {2}', '{0} changements, environ {1} matchs, {2}', '{0} cambios, unos {1} partidos, {2}', '{0} mudanças, cerca de {1} partidas, {2}'],
  eMin: ['ca. {0} Min.', 'about {0} min', 'env. {0} min', 'aprox. {0} min', 'aprox. {0} min'],
  min: ['{0} Min.', '{0} min', '{0} min', '{0} min', '{0} min'], sec: ['unter 1 Min.', 'under 1 min', 'moins d’1 min', 'menos de 1 min', 'menos de 1 min'],
  start: ['Coach starten', 'Start the coach', 'Lancer le coach', 'Iniciar el coach', 'Iniciar o coach'], again: ['Noch einmal', 'Again', 'Encore', 'Otra vez', 'De novo'],
  stop: ['Abbrechen', 'Cancel', 'Annuler', 'Cancelar', 'Cancelar'], stopping: ['Wird abgebrochen …', 'Stopping …', 'Arrêt …', 'Cancelando …', 'Cancelando …'],
  running: ['{0} von {1} Matches', '{0} of {1} matches', '{0} matchs sur {1}', '{0} de {1} partidos', '{0} de {1} partidas'],
  ph0: ['Dein Team wird gemessen …', 'Measuring your team …', 'Mesure de ton équipe …', 'Midiendo tu equipo …', 'Medindo seu time …'],
  ph1: ['Jede Änderung wird kurz getestet ({0} Stück) …', 'Every change gets a quick test ({0}) …', 'Chaque changement est testé brièvement ({0}) …', 'Cada cambio se prueba rápido ({0}) …', 'Cada mudança é testada rápido ({0}) …'],
  ph2: ['Die besten {0} werden genauer geprüft …', 'The best {0} are checked more closely …', 'Les {0} meilleurs sont vérifiés de plus près …', 'Los {0} mejores se revisan con más detalle …', 'Os {0} melhores são verificados com mais cuidado …'],
  ph3: ['Die beste Kombination wird gesucht …', 'Looking for the best combination …', 'Recherche de la meilleure combinaison …', 'Buscando la mejor combinación …', 'Procurando a melhor combinação …'],
  ph4: ['Gegenprobe mit neuen Matches …', 'Cross-check with new matches …', 'Contre-épreuve sur de nouveaux matchs …', 'Comprobación con partidos nuevos …', 'Contraprova com partidas novas …'],
  ph9: ['Matches werden vorbereitet …', 'Getting the matches ready …', 'Préparation des matchs …', 'Preparando los partidos …', 'Preparando as partidas …'],
  your: ['Dein Team jetzt', 'Your team now', 'Ton équipe maintenant', 'Tu equipo ahora', 'Seu time agora'],
  after: ['Mit der Kombination', 'With the combination', 'Avec la combinaison', 'Con la combinación', 'Com a combinação'],
  ppS: ['{0} Punkte pro Satz', '{0} points per set', '{0} points par set', '{0} puntos por set', '{0} pontos por set'],
  winR: ['Siegquote {0}', 'win rate {0}', 'taux de victoire {0}', 'tasa de victorias {0}', 'taxa de vitória {0}'],
  heldR: ['gehaltene Angriffe {0}', 'attacks held {0}', 'attaques tenues {0}', 'ataques resistidos {0}', 'ataques segurados {0}'],
  nMatches: ['{0} Matches', '{0} matches', '{0} matchs', '{0} partidos', '{0} partidas'],
  comboT: ['Beste Kombination', 'Best combination', 'Meilleure combinaison', 'Mejor combinación', 'Melhor combinação'],
  comboD: ['Diese {0} Änderungen zusammen, in der Gegenprobe mit neuen Matches bestätigt.', 'These {0} changes together, confirmed in the cross-check with new matches.', 'Ces {0} changements ensemble, confirmés par la contre-épreuve sur de nouveaux matchs.', 'Estos {0} cambios juntos, confirmados en la comprobación con partidos nuevos.', 'Estas {0} mudanças juntas, confirmadas na contraprova com partidas novas.'],
  comboNo: ['Die beste Kombination hat die Gegenprobe nicht bestanden. Mit höherem Aufwand prüft der Coach genauer.', 'The best combination did not pass the cross-check. With a higher effort the coach checks more closely.', 'La meilleure combinaison n’a pas passé la contre-épreuve. Avec un effort plus élevé, le coach vérifie de plus près.', 'La mejor combinación no pasó la comprobación. Con más esfuerzo, el coach lo revisa con más detalle.', 'A melhor combinação não passou na contraprova. Com mais esforço, o coach verifica com mais cuidado.'],
  applyAll: ['Alles übernehmen', 'Apply all', 'Tout appliquer', 'Aplicar todo', 'Aplicar tudo'],
  single: ['Einzelne Vorschläge', 'Single suggestions', 'Suggestions une par une', 'Sugerencias sueltas', 'Sugestões avulsas'],
  apply: ['Übernehmen', 'Apply', 'Appliquer', 'Aplicar', 'Aplicar'], applied: ['übernommen', 'applied', 'appliqué', 'aplicado', 'aplicado'],
  clash: ['Geht nicht zusammen mit einer schon übernommenen Änderung.', 'Does not go with a change already applied.', 'Incompatible avec un changement déjà appliqué.', 'No es compatible con un cambio ya aplicado.', 'Não combina com uma mudança já aplicada.'],
  // a defense against far stronger attack teams was shown as "0 % held, already well set up": no match had been played at all (24.12.2026)
  nothingLow: ['Keine einzelne Änderung ist sicher besser, obwohl dein Team gegen diese Gegner öfter verliert. Weiter kommst du mit mehr Level, Skills und Resonanzen oder mit einem Team aus der Meta.', 'No single change is clearly better, although your team loses more often against these opponents. More levels, skills and resonances or a team from the meta will get you further.', 'Aucun changement isolé n’est vraiment meilleur, même si ton équipe perd plus souvent contre ces adversaires. Pour aller plus loin : plus de niveaux, de skills et de résonances, ou une équipe de la méta.', 'Ningún cambio por sí solo es mejor con seguridad, aunque tu equipo pierde más a menudo contra estos rivales. Para avanzar: más nivel, habilidades y resonancias, o un equipo de la meta.', 'Nenhuma mudança sozinha é melhor com certeza, embora seu time perca mais vezes contra esses adversários. Para avançar: mais nível, habilidades e ressonâncias, ou um time da meta.'],
  qwDef: ['Gegen {0} der {1} Angriffsteams kommt es zu keinem Match: Quick Win, ihr Team-Rating ist mindestens 115 % von deinem. Dein Team hat {2}, ab {3} wird gegen alle gespielt.', 'There is no match against {0} of the {1} attack teams: Quick Win, their team rating is at least 115% of yours. Your team has {2}, from {3} on every match is played.', 'Contre {0} des {1} équipes d’attaque, il n’y a pas de match : Quick Win, leur Team Rating atteint au moins 115 % du tien. Ton équipe a {2}, à partir de {3} tous les matchs sont joués.', 'Contra {0} de los {1} equipos de ataque no hay partido: Quick Win, su Team Rating es al menos el 115 % del tuyo. Tu equipo tiene {2}, a partir de {3} se juegan todos los partidos.', 'Contra {0} dos {1} times de ataque não há partida: Quick Win, o Team Rating deles é pelo menos 115% do seu. Seu time tem {2}, a partir de {3} todas as partidas são jogadas.'],
  qwAtk: ['Gegen {0} der {1} Abwehrteams gewinnst du ohne Match: Quick Win, dein Team-Rating ist mindestens 115 % von ihrem. Dort kann kein Vorschlag mehr bringen.', 'You win without a match against {0} of the {1} defenses: Quick Win, your team rating is at least 115% of theirs. No suggestion can add anything there.', 'Contre {0} des {1} défenses, tu gagnes sans match : Quick Win, ton Team Rating atteint au moins 115 % du leur. Aucune suggestion ne peut y apporter plus.', 'Contra {0} de las {1} defensas ganas sin partido: Quick Win, tu Team Rating es al menos el 115 % del suyo. Ahí ninguna sugerencia puede aportar más.', 'Contra {0} das {1} defesas você vence sem partida: Quick Win, seu Team Rating é pelo menos 115% do delas. Lá nenhuma sugestão pode ajudar mais.'],
qwAll: ['Gegen keins der {1} Angriffsteams kommt es zu einem Match: Quick Win, ihr Team-Rating ist mindestens 115 % von deinem. Dein Team hat {2}, ab {3} wird gegen alle gespielt. Bis dahin ändert hier kein Wechsel etwas, nur mehr Team-Rating hilft: Level, Skills, Resonanzen, Memories und Potentials.', 'None of the {1} attack teams needs a match against you: Quick Win, their team rating is at least 115% of yours. Your team has {2}, from {3} on every match is played. Until then no swap changes anything here, only more team rating helps: levels, skills, resonances, memories and potentials.', 'Aucune des {1} équipes d’attaque n’a besoin de jouer contre toi : Quick Win, leur Team Rating atteint au moins 115 % du tien. Ton équipe a {2}, à partir de {3} tous les matchs sont joués. D’ici là, aucun changement n’a d’effet ici, seul un meilleur Team Rating aide : niveaux, skills, résonances, memories et potentiels.', 'Ninguno de los {1} equipos de ataque necesita jugar contra ti: Quick Win, su Team Rating es al menos el 115 % del tuyo. Tu equipo tiene {2}, a partir de {3} se juegan todos los partidos. Hasta entonces ningún cambio sirve aquí, solo ayuda más Team Rating: niveles, habilidades, resonancias, memories y potenciales.', 'Nenhum dos {1} times de ataque precisa jogar contra você: Quick Win, o Team Rating deles é pelo menos 115% do seu. Seu time tem {2}, a partir de {3} todas as partidas são jogadas. Até lá nenhuma troca muda nada aqui, só mais Team Rating ajuda: níveis, habilidades, ressonâncias, memories e potenciais.'],
  qwOnly: ['Quick Win, ohne Match', 'Quick Win, no match', 'Quick Win, sans match', 'Quick Win, sin partido', 'Quick Win, sem partida'],
  nothing: ['Keine Änderung ist sicher besser. Dein Team ist für diese Gegner schon gut aufgestellt.', 'No change is clearly better. Your team is already well set up for these opponents.', 'Aucun changement n’est vraiment meilleur. Ton équipe est déjà bien composée pour ces adversaires.', 'Ningún cambio es mejor con seguridad. Tu equipo ya está bien preparado para estos rivales.', 'Nenhuma mudança é melhor com certeza. Seu time já está bem montado para esses adversários.'],
  nearT: ['Zu knapp, kann Zufall sein ({0})', 'Too close, may be luck ({0})', 'Trop serré, peut être le hasard ({0})', 'Muy justo, puede ser azar ({0})', 'Apertado demais, pode ser sorte ({0})'],
  nearD: ['Diese Änderungen lagen auch in der Gegenprobe vorn, aber nicht weiter, als es der Zufall kann. Wenn eine dich ohnehin nichts kostet, schadet sie wahrscheinlich nicht. Mit höherem Aufwand prüft der Coach genauer.', 'These changes were ahead in the cross-check too, but not by more than luck can do. If one costs you nothing anyway, it probably does no harm. With a higher effort the coach checks more closely.', 'Ces changements étaient aussi devant à la contre-épreuve, mais pas plus que le hasard ne le permet. Si l’un ne te coûte rien, il ne fait sans doute pas de mal. Avec un effort plus élevé, le coach vérifie de plus près.', 'Estos cambios también iban por delante en la comprobación, pero no más de lo que puede hacer el azar. Si uno no te cuesta nada, seguramente no hace daño. Con más esfuerzo, el coach lo revisa con más detalle.', 'Estas mudanças também ficaram à frente na contraprova, mas não mais do que a sorte permite. Se uma não te custa nada, provavelmente não faz mal. Com mais esforço, o coach verifica com mais cuidado.'],
  pmN: ['±{0} · zu knapp', '±{0} · too close', '±{0} · trop serré', '±{0} · muy justo', '±{0} · apertado demais'],
  pmW: ['Beide Teams spielen {1} neue Matches gegen dieselben Gegner. In 95 von 100 Fällen liegt der wahre Unterschied höchstens {0} Punkte pro Satz daneben. Sicher ist ein Gewinn, der größer ist als dieses ±.', 'Both teams play {1} new matches against the same opponents. In 95 out of 100 cases the true difference is at most {0} points per set away. A gain is certain when it is bigger than this ±.', 'Les deux équipes jouent {1} nouveaux matchs contre les mêmes adversaires. Dans 95 cas sur 100, le vrai écart est à {0} points par set au plus. Un gain est sûr quand il dépasse ce ±.', 'Ambos equipos juegan {1} partidos nuevos contra los mismos rivales. En 95 de 100 casos la diferencia real se aleja como mucho {0} puntos por set. Una ganancia es segura cuando supera este ±.', 'Os dois times jogam {1} partidas novas contra os mesmos adversários. Em 95 de 100 casos a diferença real fica a no máximo {0} pontos por set. Um ganho é certo quando é maior que este ±.'],
  stale: ['Das Team wurde seit der Auswertung geändert. Starte den Coach noch einmal, bevor du weitere Vorschläge übernimmst.', 'The team changed since the analysis. Run the coach again before you apply more suggestions.', 'L’équipe a changé depuis l’analyse. Relance le coach avant d’appliquer d’autres suggestions.', 'El equipo cambió desde el análisis. Vuelve a iniciar el coach antes de aplicar más sugerencias.', 'O time mudou desde a análise. Rode o coach de novo antes de aplicar mais sugestões.'],
  upgD: ['Was sich lohnt, wenn du Material hast: Skills auf Maximum, Memory auf Stufe 5, Level 80, Teile auf +12 (nur der Hauptwert) und SP- und UR-Memories, die du noch nicht hast. Im Spiel umsetzen, dann die Werte ins Inventar übernehmen.', 'What pays off when you have the materials: skills to maximum, memory to tier 5, level 80, pieces to +12 (main stat only) and SP and UR memories you do not have yet. Do it in the game, then take the values into the inventory.', 'Ce qui vaut le coup si tu as le matériel : skills au maximum, memory au rang 5, niveau 80, pièces à +12 (stat principale seulement) et memories SP et UR que tu n’as pas encore. Fais-le dans le jeu, puis reprends les valeurs dans l’inventaire.', 'Lo que vale la pena si tienes materiales: skills al máximo, memory a rango 5, nivel 80, piezas a +12 (solo stat principal) y memories SP y UR que aún no tienes. Hazlo en el juego y luego pasa los valores al inventario.', 'O que vale a pena se você tiver material: skills no máximo, memory no nível 5, nível 80, peças em +12 (só o atributo principal) e memories SP e UR que ainda não tem. Faça no jogo e depois passe os valores para o inventário.'],
  upgNone: ['Kein Upgrade ist sicher besser.', 'No upgrade is clearly better.', 'Aucune amélioration n’est vraiment meilleure.', 'Ninguna mejora es mejor con seguridad.', 'Nenhuma melhoria é melhor com certeza.'],
  upgApply: ['Zum Testen übernehmen', 'Apply to test', 'Appliquer pour tester', 'Aplicar para probar', 'Aplicar para testar'],
  inGame: ['Im Spiel umsetzen: Memories und Potentials zieht der Coach nur hier im Simulator an. Im Spiel musst du sie selbst ausrüsten (Potentials auch mit dem HFH-Bot).', 'Do it in the game: the coach equips memories and potentials only here in the simulator. In the game you equip them yourself (potentials also with the HFH-Bot).', 'À faire dans le jeu : le coach n’équipe memories et potentiels qu’ici dans le simulateur. Dans le jeu, équipe-les toi-même (potentiels aussi avec le HFH-Bot).', 'Hazlo en el juego: el coach equipa memories y potenciales solo aquí en el simulador. En el juego equípalos tú (potenciales también con el HFH-Bot).', 'Faça no jogo: o coach equipa memories e potenciais só aqui no simulador. No jogo, equipe você mesmo (potenciais também com o HFH-Bot).'],
  toMatchSim: ['Unter „Aufstellung“ testen', 'Test under “Lineup”', 'Tester sous « Composition »', 'Probar en «Alineación»', 'Testar em “Escalação”'],
  tested: ['{0} Änderungen getestet, {1} Matches in {2}.', '{0} changes tested, {1} matches in {2}.', '{0} changements testés, {1} matchs en {2}.', '{0} cambios probados, {1} partidos en {2}.', '{0} mudanças testadas, {1} partidas em {2}.'],
  stopped: ['Abgebrochen.', 'Cancelled.', 'Annulé.', 'Cancelado.', 'Cancelado.'],
  awayDone: ['Der Team Coach ist fertig.', 'The Team Coach is done.', 'Le Team Coach a terminé.', 'El Team Coach ha terminado.', 'O Team Coach terminou.'], awayErr: ['Beim Team Coach gab es einen Fehler.', 'The Team Coach ran into an error.', 'Le Team Coach a rencontré une erreur.', 'El Team Coach tuvo un error.', 'O Team Coach teve um erro.'],
  awayShow: ['Ansehen', 'Show', 'Voir', 'Ver', 'Ver'],
  err: ['Fehler: {0}', 'Error: {0}', 'Erreur : {0}', 'Error: {0}', 'Erro: {0}'],
  noTeam: ['Erst unter „Aufstellung“ ein Team aufstellen.', 'Set up a team under “Lineup” first.', 'Compose d’abord une équipe sous « Composition ».', 'Primero prepara un equipo en «Alineación».', 'Primeiro monte um time em “Escalação”.'],
  gPlan: ['Wechsel und Einstellungen', 'Subs and settings', 'Remplacements et réglages', 'Cambios y ajustes', 'Substituições e ajustes'],
  // suggestion texts
  dSwapSlot: ['Pos {2}: {0} statt {1}', 'Pos {2}: {0} instead of {1}', 'Poste {2} : {0} au lieu de {1}', 'Pos {2}: {0} en lugar de {1}', 'Pos {2}: {0} no lugar de {1}'],
  dSwapLi: ['Libero: {0} statt {1}', 'Libero: {0} instead of {1}', 'Libéro : {0} au lieu de {1}', 'Líbero: {0} en lugar de {1}', 'Líbero: {0} no lugar de {1}'],
  dSwapSub: ['{0} kommt statt {1} rein', '{0} comes in instead of {1}', '{0} entre au lieu de {1}', '{0} entra en lugar de {1}', '{0} entra no lugar de {1}'],
  dLi: ['Libero für {0} statt {1}', 'Libero for {0} instead of {1}', 'Libéro pour {0} au lieu de {1}', 'Líbero por {0} en lugar de {1}', 'Líbero para {0} no lugar de {1}'],
  dAdd: ['Neuer Wechsel nach Ballwechsel {0}: {1} für {2}', 'New sub after rally {0}: {1} for {2}', 'Nouveau remplacement après l’échange {0} : {1} pour {2}', 'Nuevo cambio tras el rally {0}: {1} por {2}', 'Nova substituição após o rally {0}: {1} por {2}'],
  dAddFor: ['Neuer Wechsel nach Ballwechsel {0}: {1} für {2}, auf der Bank statt {3}', 'New sub after rally {0}: {1} for {2}, on the bench instead of {3}', 'Nouveau remplacement après l’échange {0} : {1} pour {2}, sur le banc à la place de {3}', 'Nuevo cambio tras el rally {0}: {1} por {2}, en el banquillo en lugar de {3}', 'Nova substituição após o rally {0}: {1} por {2}, no banco no lugar de {3}'],
  dDel: ['Wechsel streichen: {0} für {1}', 'Drop the sub: {0} for {1}', 'Supprimer le remplacement : {0} pour {1}', 'Quitar el cambio: {0} por {1}', 'Tirar a substituição: {0} por {1}'],
  dTime: ['{0} für {1} jetzt nach Ballwechsel {2} (statt {3})', '{0} for {1} now after rally {2} (instead of {3})', '{0} pour {1} maintenant après l’échange {2} (au lieu de {3})', '{0} por {1} ahora tras el rally {2} (en vez de {3})', '{0} por {1} agora após o rally {2} (em vez de {3})'],
  dServe: ['Aufschlag-Voreinstellung: {0} schlägt für {1} auf', 'Serve pre-setting: {0} serves for {1}', 'Pré-réglage de service : {0} sert pour {1}', 'Preajuste de saque: {0} saca por {1}', 'Pré-ajuste de saque: {0} saca por {1}'],
  dServeOff: ['Aufschlag-Voreinstellung aus (bisher {0} für {1})', 'Serve pre-setting off (was {0} for {1})', 'Pré-réglage de service désactivé (avant {0} pour {1})', 'Preajuste de saque desactivado (antes {0} por {1})', 'Pré-ajuste de saque desligado (antes {0} por {1})'],
  dAutoOn: ['Auto-Wechsel an', 'Auto switch on', 'Remplacement auto activé', 'Cambio automático activado', 'Substituição automática ligada'],
  dAutoOff: ['Auto-Wechsel aus', 'Auto switch off', 'Remplacement auto désactivé', 'Cambio automático desactivado', 'Substituição automática desligada'],
  dLead: ['{0} führt immer den Block an', '{0} always leads the block', '{0} mène toujours le contre', '{0} siempre dirige el bloqueo', '{0} sempre lidera o bloqueio'],
  dSpiker: ['Choose Spiker: immer {0}', 'Choose Spiker: always {0}', 'Choose Spiker : toujours {0}', 'Choose Spiker: siempre {0}', 'Choose Spiker: sempre {0}'],
  dSpikerOff: ['Choose Spiker: wieder Auto (bisher immer {0})', 'Choose Spiker: back to Auto (was always {0})', 'Choose Spiker : de nouveau Auto (avant toujours {0})', 'Choose Spiker: otra vez Auto (antes siempre {0})', 'Choose Spiker: de novo Auto (antes sempre {0})'],
  spikerL: ['Choose Spiker', 'Choose Spiker', 'Choose Spiker', 'Choose Spiker', 'Choose Spiker'], spikerA: ['Auto', 'Auto', 'Auto', 'Auto', 'Auto'], always: ['immer', 'always', 'toujours', 'siempre', 'sempre'],
  spikerH: ['Im Match bei jedem Angriff denselben Spieler antippen, sobald das Spiel „Choose Spiker“ zeigt. Auto muss dafür aus sein.', 'In the match tap the same player at every attack as soon as the game shows “Choose Spiker”. Auto has to be off for that.', 'Pendant le match, touche le même joueur à chaque attaque dès que le jeu affiche « Choose Spiker ». Auto doit être désactivé.', 'En el partido, toca al mismo jugador en cada ataque en cuanto el juego muestre «Choose Spiker». Auto tiene que estar desactivado.', 'Na partida, toque no mesmo jogador em cada ataque assim que o jogo mostrar “Choose Spiker”. O Auto precisa estar desligado.'],
  dSpec: ['Lineup-Specialty: {0} statt {1}', 'Lineup specialty: {0} instead of {1}', 'Spécialité de l’équipe : {0} au lieu de {1}', 'Especialidad del equipo: {0} en lugar de {1}', 'Especialidade do time: {0} em vez de {1}'],
  spAuto: ['automatisch', 'automatic', 'automatique', 'automática', 'automática'],
  dLeadAuto: ['Wer den Block anführt: automatisch', 'Who leads the block: automatic', 'Qui mène le contre : automatique', 'Quién dirige el bloqueo: automático', 'Quem lidera o bloqueio: automático'],
  dMem: ['{0}: Memory {1} (Stufe {2})', '{0}: memory {1} (tier {2})', '{0} : memory {1} (rang {2})', '{0}: memory {1} (rango {2})', '{0}: memory {1} (nível {2})'],
  dMemFor: ['{0}: Memory {1} (Stufe {2}) statt {3}', '{0}: memory {1} (tier {2}) instead of {3}', '{0} : memory {1} (rang {2}) au lieu de {3}', '{0}: memory {1} (rango {2}) en lugar de {3}', '{0}: memory {1} (nível {2}) no lugar de {3}'],
  dMemUp: ['{0}: {1} auf Stufe {2}', '{0}: {1} to tier {2}', '{0} : {1} au rang {2}', '{0}: {1} a rango {2}', '{0}: {1} para o nível {2}'],
  dPot: ['{0}: Potentials {1} aus dem Inventar', '{0}: potentials {1} from the inventory', '{0} : potentiels {1} de l’inventaire', '{0}: potenciales {1} del inventario', '{0}: potenciais {1} do inventário'],
  dCoach: ['Coach {0} statt {1}', 'Coach {0} instead of {1}', 'Coach {0} au lieu de {1}', 'Entrenador {0} en lugar de {1}', 'Treinador {0} no lugar de {1}'],
  dCoachU: ['Coach {0}, Cooldown-Bonus auf {1}', 'Coach {0}, cooldown bonus on {1}', 'Coach {0}, bonus de cooldown sur {1}', 'Entrenador {0}, bonus de cooldown a {1}', 'Treinador {0}, bônus de cooldown em {1}'],
  dUkai: ['Ukai-Bonus immer auf {0}', 'Ukai bonus always on {0}', 'Bonus d’Ukai toujours sur {0}', 'Bonus de Ukai siempre a {0}', 'Bônus de Ukai sempre em {0}'],
  dUkaiR: ['Ukai-Bonus zufällig', 'Ukai bonus random', 'Bonus d’Ukai au hasard', 'Bonus de Ukai al azar', 'Bônus de Ukai aleatório'],
  dSkill: ['{0}: alle Skills auf Maximum ({1})', '{0}: all skills to maximum ({1})', '{0} : toutes les skills au maximum ({1})', '{0}: todas las skills al máximo ({1})', '{0}: todas as skills no máximo ({1})'],
  dMemLv: ['{0}: Memory {1} auf Stufe 5 (jetzt {2})', '{0}: memory {1} to tier 5 (now {2})', '{0} : memory {1} au rang 5 (maintenant {2})', '{0}: memory {1} a rango 5 (ahora {2})', '{0}: memory {1} no nível 5 (agora {2})'],
  dLv: ['{0}: Level 80 (jetzt {1})', '{0}: level 80 (now {1})', '{0} : niveau 80 (maintenant {1})', '{0}: nivel 80 (ahora {1})', '{0}: nível 80 (agora {1})'],
  dPc: ['{0}: {1} Teile auf +12', '{0}: {1} pieces to +12', '{0} : {1} pièces à +12', '{0}: {1} piezas a +12', '{0}: {1} peças em +12'],
  dMemNew: ['{0}: Memory {1} (hast du noch nicht, Stufe 5)', '{0}: memory {1} (you do not have it yet, tier 5)', '{0} : memory {1} (pas encore à toi, rang 5)', '{0}: memory {1} (aún no la tienes, rango 5)', '{0}: memory {1} (você ainda não tem, nível 5)'],
  kplan: ['Plan', 'Plan', 'Plan', 'Plan', 'Plano'], kchars: ['Spieler', 'Player', 'Joueur', 'Jugador', 'Jogador'], kmem: ['Memory', 'Memory', 'Memory', 'Memory', 'Memory'],
  kpot: ['Potentials', 'Potentials', 'Potentiels', 'Potenciales', 'Potenciais'], kcoach: ['Coach', 'Coach', 'Coach', 'Entrenador', 'Treinador'], kupg: ['Upgrade', 'Upgrade', 'Amélioration', 'Mejora', 'Melhoria'],
  pieces: ['Teile ansehen', 'See the pieces', 'Voir les pièces', 'Ver las piezas', 'Ver as peças'], fromInv: ['Inventar', 'inventory', 'inventaire', 'inventario', 'inventário'],
  fromChar: ['von {0}', 'from {0}', 'de {0}', 'de {0}', 'de {0}'], hasIt: ['trägt er schon', 'he wears it', 'il la porte', 'ya la lleva', 'ele já usa'],
  autoB: ['Automatisch verbessern', 'Improve automatically', 'Améliorer automatiquement', 'Mejorar automáticamente', 'Melhorar automaticamente'],
  autoH: ['Automatisch: übernimmt, was die Gegenprobe besteht, und sucht mit dem neuen Team weiter, bis nichts mehr hilft (höchstens {0} Runden). Danach siehst du jede Änderung und kannst alles mit einem Klick rückgängig machen.', 'Automatically: applies what passes the cross-check and keeps searching with the new team until nothing helps any more (at most {0} rounds). Then you see every change and can undo everything with one click.', 'Automatiquement : applique ce qui passe la contre-épreuve et continue avec la nouvelle équipe jusqu’à ce que plus rien n’aide ({0} tours au maximum). Ensuite, tu vois chaque changement et tu peux tout annuler d’un clic.', 'Automáticamente: aplica lo que supera la comprobación y sigue buscando con el equipo nuevo hasta que ya nada ayuda (como mucho {0} rondas). Después ves cada cambio y puedes deshacerlo todo con un clic.', 'Automaticamente: aplica o que passa na contraprova e continua buscando com o time novo até nada mais ajudar (no máximo {0} rodadas). Depois você vê cada mudança e pode desfazer tudo com um clique.'],
  autoRun: ['Automatisch verbessern: Runde {0} von höchstens {1}', 'Improving automatically: round {0} of at most {1}', 'Amélioration automatique : tour {0} sur {1} au maximum', 'Mejora automática: ronda {0} de {1} como mucho', 'Melhoria automática: rodada {0} de no máximo {1}'],
  autoCmp: ['Vergleich von vorher und jetzt …', 'Comparing before and now …', 'Comparaison avant et maintenant …', 'Comparando antes y ahora …', 'Comparando antes e agora …'],
  autoSoFar: ['Bisher übernommen', 'Applied so far', 'Appliqué jusqu’ici', 'Aplicado hasta ahora', 'Aplicado até agora'],
  autoT: ['Automatisch verbessert', 'Improved automatically', 'Amélioré automatiquement', 'Mejorado automáticamente', 'Melhorado automaticamente'],
  autoBefore: ['Vorher', 'Before', 'Avant', 'Antes', 'Antes'], autoNow: ['Jetzt', 'Now', 'Maintenant', 'Ahora', 'Agora'],
  autoSteps: ['{0} Änderungen in {1} Runden', '{0} changes in {1} rounds', '{0} changements en {1} tours', '{0} cambios en {1} rondas', '{0} mudanças em {1} rodadas'],
  autoStep1: ['1 Änderung in 1 Runde', '1 change in 1 round', '1 changement en 1 tour', '1 cambio en 1 ronda', '1 mudança em 1 rodada'],
  autoStop: ['Du hast abgebrochen. Was bis dahin geholfen hat, ist übernommen.', 'You stopped it. What helped until then is applied.', 'Tu as arrêté. Ce qui aidait jusque-là est appliqué.', 'Lo has parado. Lo que ayudaba hasta ahí está aplicado.', 'Você parou. O que ajudava até ali está aplicado.'],
  autoFail: ['Dann kam ein Fehler. Was bis dahin geholfen hat, ist übernommen.', 'Then an error came up. What helped until then is applied.', 'Puis une erreur est survenue. Ce qui aidait jusque-là est appliqué.', 'Luego hubo un error. Lo que ayudaba hasta ahí está aplicado.', 'Depois houve um erro. O que ajudava até ali está aplicado.'],
  autoNone: ['Der Coach hat keine Änderung gefunden, die sicher besser ist. Nichts wurde geändert.', 'The coach found no change that is clearly better. Nothing was changed.', 'Le coach n’a trouvé aucun changement vraiment meilleur. Rien n’a été changé.', 'El coach no encontró ningún cambio que sea mejor con seguridad. No se cambió nada.', 'O coach não achou nenhuma mudança que seja melhor com certeza. Nada foi mudado.'],
  autoChanged: ['Das Team wurde währenddessen geändert, deshalb hat der Coach aufgehört.', 'The team was changed in the meantime, so the coach stopped.', 'L’équipe a été modifiée entre-temps, le coach s’est donc arrêté.', 'El equipo se cambió mientras tanto, por eso el coach paró.', 'O time foi mudado nesse meio-tempo, por isso o coach parou.'],
  autoUndo: ['Rückgängig', 'Undo', 'Annuler', 'Deshacer', 'Desfazer'],
  autoUndone: ['Dein Team steht wieder wie vorher.', 'Your team is as it was before.', 'Ton équipe est de nouveau comme avant.', 'Tu equipo vuelve a estar como antes.', 'Seu time está de novo como antes.'],
  teamName: ['{0} (Team Coach)', '{0} (Team Coach)', '{0} (Team Coach)', '{0} (Team Coach)', '{0} (Team Coach)']
};
const LI = {de: 0, en: 1, fr: 2, es: 3, pt: 4};
const at = (k, ...a) => { const r = AT[k]; let s = r ? (r[LI[S.lang]] != null ? r[LI[S.lang]] : r[1]) : k; a.forEach((v, i) => { s = s.split('{' + i + '}').join(String(v)); }); return s; };
const LOC = () => ({de: 'de-DE', en: 'en-US', fr: 'fr-FR', es: 'es-ES', pt: 'pt-BR'}[S.lang] || 'de-DE');
const n1 = v => (Math.round(v * 10) / 10).toLocaleString(LOC(), {minimumFractionDigits: 1, maximumFractionDigits: 1});
const n2 = v => (Math.round(v * 100) / 100).toLocaleString(LOC(), {minimumFractionDigits: 2, maximumFractionDigits: 2});
const fmt = v => Math.round(v).toLocaleString(LOC());
const sgn = (v, f) => (v >= 0 ? '+' : '−') + f(Math.abs(v));
const pct = v => Math.round(v * 100) + (S.lang === 'en' ? '%' : ' %');
const pp = v => sgn(v * 100, n1) + (S.lang === 'de' ? ' Pp.' : ' pp');
// "±0,15", green when the gain is bigger, yellow with "zu knapp" when not; a tap explains it (hub/genau.js)
const pmHtml = x => { const p = n2(x.pm); return `<button type="button" class="hz ${x.sure > 0 ? 'up' : x.sure < 0 ? 'dn' : 'eq'}" data-hz="${esc(at('pmW', p, fmt(x.n)))}" aria-expanded="false">${esc(x.sure ? '±' + p : at('pmN', p))}</button>`; };
const nm = id => short(id);

// ---------------------------------------------------------------- state
const ORDER = ['goal', 'team', 'subs', 'chars', 'mems', 'pots', 'coach', 'eval'];
const NAMES = {goal: 'nGoal', team: 'nTeam', subs: 'nSubs', chars: 'nChars', mems: 'nMems', pots: 'nPots', coach: 'nCoach', eval: 'nEval'};
const TITLES = {goal: 'tGoal', team: 'tTeam', subs: 'tSubs', chars: 'tChars', mems: 'tMems', pots: 'tPots', coach: 'tCoach', eval: 'tEval'};
const CATS = [['plan', 'cPlan'], ['chars', 'cChars'], ['mem', 'cMem'], ['pot', 'cPot'], ['coach', 'cCoach'], ['upg', 'cUpg']];
const CATK = {plan: 'plan', chars: 'roster', mem: 'mem', pot: 'pot', coach: 'coach', upg: 'skill'};
const GRP = [['chars', 'cChars'], ['pot', 'cPot'], ['mem', 'cMem'], ['plan', 'gPlan'], ['coach', 'cCoach']];
// the four efforts (how many matches each step plays) stand in peak-coach-run.js
const EFFL = {low: 'eLow', mid: 'eMid', high: 'eHigh', xhigh: 'eXHigh'};
const MAXSUBS = 4, BENCH = 6, RALLIES = [1, 2, 3, 4], LI_ROLES = ['MB', 'WS', 'OP', 'S'], ROUNDS = 6;
const AC = {step: Math.max(0, ORDER.indexOf(store.get('pcStep', 'goal'))), mode: store.get('pcMode', 'atk'), field: store.get('pcField', 'top5'),
  side: store.get('pcSide', 'mine'), src: store.get('pcSrc', 'meta'), effort: store.get('pcEffort', 'mid'),
  cats: Object.assign({plan: true, chars: true, mem: true, pot: true, coach: true, upg: true}, store.get('pcCats', {}) || {}),
  run: null, res: null, auto: null, open: new Set(), msPerMatch: +store.get('pcMs', 0) || 6};
if (!EFFL[AC.effort]) AC.effort = 'mid';

// ---------------------------------------------------------------- the inventory (peak-inv.js keeps it in localStorage "peak.inv")
const invOn = () => !S.prof || S.prof === 'acc';
const inv = () => invOn() ? store.get('inv', null) || {} : {};
const invMems = () => { const m = new Map(); for (const [k, t] of Object.entries(inv().mems || {})) if (D.memById[+k]) m.set(+k, Math.max(1, Math.min(5, Math.round(+t || 1)))); return m; };
const invPieces = () => (Array.isArray(inv().pots) ? inv().pots : []).filter(p => p && HFH.POT_SLOTS.includes(p.slot) && HFH.POT_SETS.includes(p.set));
const own = () => invOn() && AC.src === 'inv' && INVM.count() > 0;
// a player as the coach puts him in: your own from the inventory, the others with the meta build
const mkP = id => invOn() && INVM.owns(id) ? INVM.build(id) : build(id);
// a memory is named after a character ("… KOSHI SUGAWARA (After-School)"); in Global only those of Global characters
const memCharC = {};
const memChar = m => { if (m.id in memCharC) return memCharC[m.id]; const n = m.name.toUpperCase(); let best = null;
  for (const c of D.characters) { const cn = c.name.toUpperCase(); if (n.includes(cn) && (!best || cn.length > best.name.length)) best = c; } return (memCharC[m.id] = best); };
const memOk = m => !!m && (S.pool === 'japan' || !memChar(m) || HFH.isGlobal(memChar(m).id));
const coachOk = co => S.pool === 'japan' || !(HFH.GL_MISSING_COACH || {})[co.id];   // 24.12.2026: Kurosu and Takeda are not in Global, up to then the coach tried them there too

// ---------------------------------------------------------------- team helpers
const team = () => AC.mode === 'def' ? S[AC.side] : S.mine;
const sideNow = () => AC.mode === 'def' ? AC.side : 'mine';
const members = T => [...Object.values(T.slots || {}), T.libero, ...(T.bench || [])].filter(Boolean);
function memberOf(T, id) {
  for (const k of Object.keys(T.slots || {})) if (T.slots[k] && +T.slots[k].id === +id) return T.slots[k];
  if (T.libero && +T.libero.id === +id) return T.libero;
  return (T.bench || []).find(p => p && +p.id === +id) || null;
}
// replace a member by a new player object (slot, libero or bench) and carry the plan over
function replaceIn(T, oldId, np) {
  for (const k of Object.keys(T.slots || {})) if (T.slots[k] && +T.slots[k].id === +oldId) { T.slots[k] = np; swapIds(T, +oldId, np.id); return; }
  if (T.libero && +T.libero.id === +oldId) { T.libero = np; return; }
  T.bench = (T.bench || []).filter(Boolean);
  const i = T.bench.findIndex(p => +p.id === +oldId); if (i < 0) return;
  T.bench[i] = np; for (const s of T.subs || []) if (+s.in === +oldId) s.in = np.id;
  if (T.serveSub && +T.serveSub.in === +oldId) T.serveSub.in = np.id;
  for (const key of ['attackRest', 'blockLead', 'finisher']) if (+T[key] === +oldId) T[key] = np.id;
}
// who plays in the match: the starters, the libero when his role is on court, who comes in by plan or by serve pre-setting
function playing(T) {
  const ids = Object.values(T.slots || {}).filter(Boolean).map(p => +p.id);
  if (AC.mode !== 'def') for (const s of T.subs || []) if (s.in && s.out && !ids.includes(+s.in)) ids.push(+s.in);
  if (T.serveSub && T.serveSub.in && T.serveSub.out && !ids.includes(+T.serveSub.in)) ids.push(+T.serveSub.in);
  if (T.libero && liActive(T.liberoFor || 'MB', liIds(T))) ids.push(+T.libero.id);
  return ids.filter(id => ch(id));
}
const forEngine = T => { const X = engineTeam(T); if (AC.mode === 'def') X.subs = []; else X.subs = (X.subs || []).slice(0, MAXSUBS); return X; };
const keyOf = T => JSON.stringify(forEngine(T || {}));
const teamOk = T => !!T && [1, 2, 3, 4, 5, 6].every(i => T.slots && T.slots[i] && ch(T.slots[i].id));

// the opponents of the test
function fieldOf() {
  const rk = ranking();
  if (AC.mode === 'def') return rk.atk.slice(0, AC.field === 'top10' ? 10 : 5).map(x => withCheer(META.atk[x.i].team));
  if (AC.field === 'opp' && S.opp && AC.side !== 'opp') return [Object.assign(clone(S.opp), {subs: []})];
  return rk.def.slice(0, AC.field === 'top10' ? 10 : 5).map(x => withCheer(META.def[x.j].team));
}
// against how many of the opponents no match is played, the rating of the team and the one from which on a defense gets to play against all of them
function quickWins(T, field) {
  const def = AC.mode === 'def', r = teamRating(T), rO = field.map(o => teamRating(o)), n = r > 0 ? rO.filter(o => o > 0 && (def ? o >= r * QW : r >= o * QW)).length : 0;
  return {n, of: field.length, def, mine: r, need: Math.floor(Math.max(0, ...rO) / QW) + 1};
}
// what the runner of ../hub/teamfit.js needs: which side your team plays, the opponents, the rules, the page's engine for the workers, and against whom the
// Quick Win counts (08.12.2026: with a team rating of 115 % of the other side the challenger wins at once, no match is played)
function runnerEnv(field) {
  const def = AC.mode === 'def', rules = rulesNow(), rO = field.map(o => teamRating(o)), memo = new Map();
  const qw = T => { const k = JSON.stringify(T); if (!memo.has(k)) { const r = teamRating(T); memo.set(k, rO.map(o => r > 0 && o > 0 && (def ? o >= r * QW : r >= o * QW))); } return memo.get(k); };
  return {mode: 'peak', HFH, D, worker: HFH.peakGear && HFH.peakGear.workerSrc, qw, job: {side: def ? 'd' : 'a', opps: field.map(o => JSON.stringify(o)), rules, target: +rules.target || 5}};
}
// "Choose Spiker" (peak-choice.js): who can be the fixed choice, and setting it
const {spikers, setSpiker} = api.choice;

// ---------------------------------------------------------------- the changes the coach tries
const clashes = (a, b) => a.keys.some(k => b.keys.includes(k)) || a.drops.some(d => b.needs.includes(d) || b.drops.includes(d)) || b.drops.some(d => a.needs.includes(d));
// what nobody can field: more than six on the bench, a character twice (also as another card of his), more subs than the attack has, a sub or a serve pre-setting with somebody who is not there
function faults(U) {
  const b = (U.bench || []).filter(Boolean).map(p => +p.id), court = Object.values(U.slots || {}).filter(Boolean).map(p => +p.id), names = members(U).map(p => baseUp(p.id)), subs = (U.subs || []).filter(s => s.out && s.in), v = U.serveSub;
  return Math.max(0, b.length - BENCH) + names.length - new Set(names).size + Math.max(0, subs.length - MAXSUBS)
    + subs.filter(s => !b.includes(+s.in) || !(court.includes(+s.out) || subs.some(o => +o.in === +s.out))).length + (v && v.out && v.in && !(court.includes(+v.out) && b.includes(+v.in)) ? 1 : 0);
}
// 24.12.2026: a step does what it says or it throws (the run and "Übernehmen" then leave it out). Up to then "Neuer Wechsel" put a seventh player on a full bench,
// he was gone after a reload, and two steps together could bring the same character twice
const checked = mut => U => { const was = JSON.stringify(U), f = faults(U); mut(U); if (faults(U) > f || JSON.stringify(U) === was) throw new Error('not possible in this team'); };
const fits = (T, c) => { try { c.mut(clone(T)); return true; } catch (e) { return false; } };
function candidates(T, share) {
  const out = [], add = o => out.push(Object.assign({keys: [], needs: [], drops: []}, o, {mut: checked(o.mut)})), cats = AC.run && AC.run.auto ? Object.assign({}, AC.cats, {upg: false}) : AC.cats;
  const play = playing(T), byShare = play.slice().sort((a, b) => (share[b] || 0) - (share[a] || 0));
  const have = new Set(members(T).map(p => baseUp(p.id)));
  // ---- plan
  if (cats.plan) {
    if (T.libero) { const cur = T.liberoFor || 'MB'; const roles = new Set(Object.values(T.slots).filter(Boolean).map(p => ch(p.id) && ch(p.id).pos));
      for (const r of LI_ROLES) if (r !== cur && roles.has(r)) add({cat: 'plan', keys: ['lfor'], txt: () => at('dLi', r, cur), mut: U => { U.liberoFor = r; }}); }
    const ps = T.serveSub && T.serveSub.out && T.serveSub.in ? T.serveSub : null, bench = (T.bench || []).filter(Boolean);
    if (ps) add({cat: 'plan', keys: ['serve'], needs: [+ps.in, +ps.out], txt: () => at('dServeOff', nm(+ps.in), nm(+ps.out)), mut: U => { U.serveSub = null; }});
    for (const a of Object.values(T.slots).filter(Boolean)) for (const b of bench) {
      if (!ch(a.id) || !ch(b.id) || ch(a.id).pos !== ch(b.id).pos || (ps && +ps.out === a.id && +ps.in === b.id)) continue;
      add({cat: 'plan', keys: ['serve'], needs: [a.id, b.id], txt: () => at('dServe', nm(b.id), nm(a.id)), mut: U => { U.serveSub = {out: a.id, in: b.id}; }});
    }
    // 08.12.2026: the lineup specialty: every specialty the starters (and the libero) reach, and back to automatic
    { const st = [...[1, 2, 3, 4, 5, 6].map(i => T.slots[i]), T.libero].filter(Boolean), cur = T.specialty && T.specialty !== 'auto' ? T.specialty : 'auto';
      const SPN = {receive: 'Receive', power: 'Power', quick: 'Quick', block: 'Block'}, nm2 = k => k === 'auto' ? at('spAuto') : SPN[k];
      const ok = k => st.filter(p => ch(p.id) && (ch(p.id).specialty || []).some(s => String(s).toLowerCase() === k)).length >= (k === 'receive' ? 5 : 4);
      for (const k of ['auto', 'receive', 'power', 'quick', 'block']) if (k !== cur && (k === 'auto' || ok(k))) add({cat: 'plan', keys: ['spec'], txt: () => at('dSpec', nm2(k), nm2(cur)), mut: U => { U.specialty = k; }}); }
    if (AC.mode === 'def') add({cat: 'plan', keys: ['auto'], txt: () => at(T.autoSwitch ? 'dAutoOff' : 'dAutoOn'), mut: U => { U.autoSwitch = !U.autoSwitch; }});
    else {
      // 24.12.2026: "Choose Spiker": always the same player, or back to Auto. For Hinata (Sakura) teams it is worth more than any single card
      const cur = api.choice.spiker(T);
      for (const id of spikers(T)) if (id !== cur) add({cat: 'plan', keys: ['spiker'], needs: [id], txt: () => at('dSpiker', nm(id)), hint: () => at('spikerH'), mut: U => setSpiker(U, id)});
      if (cur) add({cat: 'plan', keys: ['spiker'], needs: [cur], txt: () => at('dSpikerOff', nm(cur)), mut: U => setSpiker(U, null)});
      // who leads the block: the middle blockers that start at the front (2, 3 or 4)
      for (const k of ['2', '3', '4']) { const p = T.slots[k]; if (p && ch(p.id) && ch(p.id).pos === 'MB' && +T.blockLead !== p.id) add({cat: 'plan', keys: ['blead'], needs: [p.id], txt: () => at('dLead', nm(p.id)), mut: U => { U.blockLead = p.id; }}); }
      if (T.blockLead) add({cat: 'plan', keys: ['blead'], txt: () => at('dLeadAuto'), mut: U => { U.blockLead = null; }});
      // the sub plan: new subs (the 3 best of the position not in the team and your bench players), drop, time, someone else in
      const subs = (T.subs || []).filter(s => s.out && s.in), outs = new Set(subs.map(s => +s.out)), ins = new Set(subs.map(s => +s.in));
      const best = pos => pool().filter(id => ch(id).pos === pos && !have.has(baseUp(id))).sort((a, b) => rVal(b) - rVal(a)).slice(0, 3)
        .concat(bench.filter(p => ch(p.id) && ch(p.id).pos === pos && !ins.has(p.id)).map(p => p.id));
      // somebody new needs a place on the bench. When it is full, the weakest one who does not play makes room; when all six play, only they can come in
      const idle = bench.length < BENCH ? null : bench.filter(p => !ins.has(+p.id) && !(ps && +ps.in === +p.id)).sort((a, b) => rVal(+a.id) - rVal(+b.id))[0] || null;
      if (subs.length < MAXSUBS) for (const p of Object.values(T.slots).filter(Boolean)) {
        if (outs.has(p.id) || ins.has(p.id) || !ch(p.id)) continue;
        for (const id of [...new Set(best(ch(p.id).pos))]) {
          const there = bench.some(q => +q.id === id), off = !there && idle ? +idle.id : 0; if (!there && bench.length >= BENCH && !off) continue;
          add({cat: 'plan', keys: ['sub+' + p.id, there ? 'in:' + id : 'char:' + baseUp(id)], needs: there ? [p.id, id] : [p.id], drops: off ? [off] : [], txt: () => off ? at('dAddFor', 1, nm(id), nm(p.id), nm(off)) : at('dAdd', 1, nm(id), nm(p.id)),
            mut: U => { U.subs = (U.subs || []).filter(s => s.out && s.in); U.subs.push({afterRally: 1, out: p.id, in: id}); if (there) return;
              U.bench = (U.bench || []).filter(Boolean); const i = off ? U.bench.findIndex(q => +q.id === off) : -1; if (i < 0) U.bench.push(mkP(id)); else U.bench[i] = mkP(id); }});
        }
      }
      subs.forEach((s, i) => {
        add({cat: 'plan', keys: ['sub:' + i], needs: [+s.out, +s.in], txt: () => at('dDel', nm(+s.in), nm(+s.out)), mut: U => { U.subs = (U.subs || []).filter(x => !(+x.out === +s.out && +x.in === +s.in)); }});
        for (const r of RALLIES) if (r !== (+s.afterRally || 1)) add({cat: 'plan', keys: ['sub:' + i], needs: [+s.out, +s.in], txt: () => at('dTime', nm(+s.in), nm(+s.out), r, +s.afterRally || 1),
          mut: U => { const x = (U.subs || []).find(y => +y.out === +s.out && +y.in === +s.in); if (x) x.afterRally = r; }});
      });
    }
  }
  // ---- players: every spot (starters, libero, players who come in) with the others of his position
  if (cats.chars) {
    const spots = [...Object.entries(T.slots).filter(([, p]) => p).map(([k, p]) => ({k, id: +p.id})), ...(T.libero ? [{k: 'li', id: +T.libero.id}] : []),
      ...(T.subs || []).filter(s => AC.mode !== 'def' && s.in && s.out).map(s => ({k: 'sub', id: +s.in})), ...(T.serveSub && T.serveSub.in ? [{k: 'sub', id: +T.serveSub.in}] : [])];
    const seen = new Set();
    for (const sp of spots) {
      if (seen.has(sp.id) || !ch(sp.id)) continue; seen.add(sp.id);
      const pos = ch(sp.id).pos;
      // the best 12 who are not in the team, and the other cards of the same character (24.12.2026: Kenma Term-End for Kenma was never tried)
      const all = pool().filter(id => ch(id).pos === pos && id !== sp.id), same = id => baseUp(id) === baseUp(sp.id);
      const cands = [...all.filter(same), ...all.filter(id => !have.has(baseUp(id))).sort((a, b) => rVal(b) - rVal(a)).slice(0, 12)];
      for (const id of cands) add({cat: 'chars', keys: ['char:' + baseUp(id), 'spot:' + sp.id], needs: [], drops: [sp.id], pid: id,
        txt: () => sp.k === 'li' ? at('dSwapLi', nm(id), nm(sp.id)) : sp.k === 'sub' ? at('dSwapSub', nm(id), nm(sp.id)) : at('dSwapSlot', nm(id), nm(sp.id), sp.k),
        mut: U => replaceIn(U, sp.id, mkP(id))});
    }
  }
  // ---- memories you own, for every player of the match (who scores most first), at most 10 per player
  if (cats.mem) {
    const mems = invMems(), RK = {SP: 5, UR: 4, SSR: 3, SR: 2, R: 1, N: 0};
    for (const id of byShare) {
      const p = memberOf(T, id), c = ch(id); if (!p || !c) continue;
      const cur = p.memory && p.memory.id ? D.memById[p.memory.id] : null;
      if (cur && mems.has(cur.id) && mems.get(cur.id) > (+p.memory.lv || 1)) { const t = mems.get(cur.id);
        add({cat: 'mem', keys: ['mem:' + id], needs: [id], txt: () => at('dMemUp', nm(id), cur.name, t), mut: U => { const q = memberOf(U, id); if (q) q.memory = {id: cur.id, lv: t}; }}); }
      const worn = new Set(members(T).filter(q => +q.id !== id && q.memory && q.memory.id).map(q => +q.memory.id));
      [...mems].map(([mid, t]) => ({m: D.memById[mid], t})).filter(x => x.m.pos === c.pos && (!cur || cur.id !== x.m.id) && !worn.has(x.m.id) && memOk(x.m))
        .sort((a, b) => (RK[b.m.rarity] || 0) - (RK[a.m.rarity] || 0) || b.t - a.t).slice(0, 10)
        .forEach(({m, t}) => add({cat: 'mem', keys: ['mem:' + id, 'memid:' + m.id], needs: [id], txt: () => cur ? at('dMemFor', nm(id), m.name, t, cur.name) : at('dMem', nm(id), m.name, t),
          mut: U => { const q = memberOf(U, id); if (q) q.memory = {id: m.id, lv: t}; }}));
    }
  }
  // ---- potentials from the inventory: the meta build's sets and stats, filled with the free pieces
  if (cats.pot) {
    const all = invPieces(), inTeam = new Set(members(T).map(p => +p.id));
    for (const id of byShare) {
      const pool0 = all.filter(p => !p.char || +p.char === id || !inTeam.has(+p.char));
      const wornNow = new Set(all.filter(p => +p.char === id).map(p => p.uid));
      for (const b of potBuilds(id, pool0)) {
        if (b.pieces.every(p => wornNow.has(p.uid)) && b.pieces.length === wornNow.size) continue;
        add({cat: 'pot', keys: ['pot:' + id, ...b.pieces.map(p => 'pc:' + p.uid)], needs: [id], pieces: b.pieces, pid: id,
          txt: () => at('dPot', nm(id), b.sets), mut: U => { const q = memberOf(U, id); if (q) { const pot = INVM.potOf(b.pieces); if (pot) q.pot = pot; } }});
      }
    }
  }
  // ---- coaches: every other coach with the rarity, level and PAs of the current one; Ukai also on the two best scorers
  if (cats.coach) {
    const cur = T.coach && T.coach.id ? T.coach : null, starters = Object.values(T.slots).filter(Boolean).map(p => +p.id);
    const top = starters.slice().sort((a, b) => (share[b] || 0) - (share[a] || 0)).slice(0, 2);
    const mkC = (id, target) => cur ? Object.assign(clone(cur), {id, target: target || 'random'}) : {id, lv: 3, level: HFH.coachLevel({id, lv: 3}), basic: null, pas: [], target: target || 'random'};
    const curName = cur && coachOf(cur) ? coachOf(cur).name : at('none');
    for (const co of D.coaches || []) {
      if (cur && +cur.id === +co.id || !coachOk(co)) continue;
      add({cat: 'coach', keys: ['coach'], txt: () => at('dCoach', co.name, curName), mut: U => { U.coach = mkC(co.id); }});
      if (+co.id === 1) for (const id of top) add({cat: 'coach', keys: ['coach'], needs: [id], txt: () => at('dCoachU', co.name, nm(id)), mut: U => { U.coach = mkC(co.id, id); }});
    }
    if (cur && +cur.id === 1) {
      for (const id of top) if (+cur.target !== id) add({cat: 'coach', keys: ['coach'], needs: [id], txt: () => at('dUkai', nm(id)), mut: U => { U.coach.target = id; }});
      if (cur.target != null && cur.target !== 'random') add({cat: 'coach', keys: ['coach'], txt: () => at('dUkaiR'), mut: U => { U.coach.target = 'random'; }});
    }
  }
  // ---- upgrades for later: skills to max, memory tier 5, level 80, pieces to +12; SP/UR memories you lack for the 3 best scorers
  if (cats.upg) {
    const mems = invMems();
    for (const id of byShare) {
      const p = memberOf(T, id), c = ch(id); if (!p || !c) continue;
      const mx = HFH.skillMaxOf(c), sk = p.skill || {}, ks = ['S1', 'S2', 'S3', 'S4'].filter(k => c.skills && c.skills[k] && (+sk[k] || 0) < mx[k]);
      if (ks.length) add({cat: 'upg', keys: ['upg:sk:' + id], needs: [id], txt: () => at('dSkill', nm(id), ks.join(', ')), mut: U => { const q = memberOf(U, id); if (q) { q.skill = Object.assign({}, q.skill); ks.forEach(k => { q.skill[k] = mx[k]; }); delete q.R; } }});
      const m = p.memory && p.memory.id ? D.memById[p.memory.id] : null;
      if (m && (+p.memory.lv || 5) < 5) add({cat: 'upg', keys: ['upg:ml:' + id], needs: [id], txt: () => at('dMemLv', nm(id), m.name, +p.memory.lv), mut: U => { const q = memberOf(U, id); if (q && q.memory) q.memory = {id: q.memory.id, lv: 5}; }});
      if ((+p.lv || 80) < 80) add({cat: 'upg', keys: ['upg:lv:' + id], needs: [id], txt: () => at('dLv', nm(id), +p.lv), mut: U => { const q = memberOf(U, id); if (q) q.lv = 80; }});
      const low = p.pot && Array.isArray(p.pot.slots) ? p.pot.slots.filter(pc => pc && pc.set && (+pc.lv || 0) < 12) : [];
      if (low.length) add({cat: 'upg', keys: ['upg:pc:' + id], needs: [id], txt: () => at('dPc', nm(id), low.length), mut: U => { const q = memberOf(U, id); if (!q || !q.pot || !Array.isArray(q.pot.slots)) return;
        const pieces = q.pot.slots.map((pc, j) => pc && pc.set ? {uid: pc.uid || 'u' + j, slot: HFH.POT_SLOTS[j], set: pc.set, lv: 12, main: pc.main, rolls: Object.assign({}, pc.subs)} : null).filter(Boolean);
        const pot = INVM.potOf(pieces); if (pot) q.pot = pot; }});
    }
    for (const id of byShare.slice(0, 3)) {
      const p = memberOf(T, id), c = ch(id); if (!p || !c) continue;
      for (const m of D.memories) if (m.pos === c.pos && (m.rarity === 'SP' || m.rarity === 'UR') && !mems.has(m.id) && memOk(m) && !(p.memory && +p.memory.id === m.id))
        add({cat: 'upg', keys: ['upg:mem:' + id + ':' + m.id], needs: [id], txt: () => at('dMemNew', nm(id), m.name), mut: U => { const q = memberOf(U, id); if (q) q.memory = {id: m.id, lv: 5}; }});
    }
  }
  return out;
}
// players he may try: from the meta builds (full build) or only yours from the inventory
function pool() {
  const ids = own() ? INVM.ownIds() : [...new Set([...Object.keys(META.builds).map(Number), ...(invOn() ? INVM.ownIds() : [])])];
  return ids.filter(id => ch(id) && okChar(ch(id)));
}
const rCache = new Map();
const rVal = id => { if (!rCache.has(id)) { const r = ratingOf(mkP(id)); rCache.set(id, r ? r.total : 0); } return rCache.get(id); };

// ---------------------------------------------------------------- potential builds from your pieces
// The guide is the character's meta build (set4, set2, main stats on I/II/IV/VI and the substats it rolls); a character
// without one takes the most common build of his position. A piece is worth its level and the rolls on the guide's stats;
// the 4-set goes on 4 slots and the 2-set on 2, each slot gets the best free piece of its set. A second variant takes the
// best piece on each slot whatever its set.
const posGuide = (() => { const m = {}; return pos => { if (m[pos] !== undefined) return m[pos];
  const cnt = {}; for (const b of Object.values(META.builds)) { if (!b.pot || !ch(b.id) || ch(b.id).pos !== pos) continue; const k = b.pot.set4 + '|' + b.pot.set2; cnt[k] = cnt[k] || {n: 0, pot: b.pot}; cnt[k].n++; }
  const best = Object.values(cnt).sort((a, b) => b.n - a.n)[0]; return (m[pos] = best ? best.pot : null); }; })();
function potBuilds(id, pieces) {
  const g = (META.builds[id] && META.builds[id].pot) || posGuide(ch(id).pos); if (!g || !pieces.length) return [];
  const want = Object.keys(g.rolls || {}), main = {I: null, II: g.II, IV: g.IV, VI: g.VI};
  const statOf = k => String(k).replace(/(Flat|Pct)$/, '');
  const val = p => { let v = (+p.lv || 0) * 0.5;
    for (const [k, n] of Object.entries(p.rolls || {})) v += (want.includes(k) ? 3 : want.some(w => statOf(w) === statOf(k)) ? 1.5 : 0.2) * (+n || 0);
    if (main[p.slot] && statOf(p.main) === statOf(main[p.slot])) v += 6; return v; };
  const bySlot = {}; for (const s of HFH.POT_SLOTS) bySlot[s] = pieces.filter(p => p.slot === s).map(p => ({p, v: val(p)})).sort((a, b) => b.v - a.v);
  const pickSet = (slot, set) => (bySlot[slot].find(x => x.p.set === set) || {}).p || null;
  const out = [];
  // guide sets: every way to put the 2-set on 2 of the 6 slots
  let best = null;
  const S6 = HFH.POT_SLOTS;
  for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) {
    const ps = S6.map((s, i) => pickSet(s, i === a || i === b ? (g.set2 || g.set4) : g.set4));
    if (ps.some(x => !x)) continue;
    const v = ps.reduce((t, p) => t + val(p), 0); if (!best || v > best.v) best = {pieces: ps, v};
  }
  if (best) out.push(best);
  // best piece per slot, any set (only if it is a different build)
  const free = S6.map(s => (bySlot[s][0] || {}).p).filter(Boolean);
  if (free.length >= 4 && (!best || free.some((p, i) => !best.pieces.includes(p)))) out.push({pieces: free, v: free.reduce((t, p) => t + val(p), 0)});
  return out.map(b => { const pot = INVM.potOf(b.pieces); return Object.assign(b, {sets: pot ? (pot.set2 && pot.set2 !== pot.set4 ? `4× ${pot.set4} + 2× ${pot.set2}` : pot.set4 ? `6× ${pot.set4}` : '') : ''}); });
}

// ---------------------------------------------------------------- the run
function estimate() {
  const T = team(); if (!teamOk(T)) return null;
  const field = fieldOf(), q = quickWins(T, field), n = candidates(T, {}).length, total = RUN.estimate(AC.effort, n, field.length) * (1 - q.n / q.of);   // a Quick Win plays no match
  return {n, total, ms: total * AC.msPerMatch};
}
const timeTxt = ms => ms < 60000 ? at('sec') : at('min', Math.round(ms / 60000));
// put a team on the coach's side; its name says that the coach had a hand in it
const nameKey = side => side === 'mine' ? 'mineName' : 'oppName';
function putTeam(side, T, name) {
  const X = clone(T); if (S[side] && S[side].cheer) X.cheer = S[side].cheer;
  S[side] = X; S[nameKey(side)] = name || at('teamName', String(S[nameKey(side)] || '').replace(/ \((geändert|Team Coach)\)$/, '') || 'Team');
  S.result = null; saveTeams(); if (S.tab !== 'coach') render();   // on another page (Aufstellung …) the new team is there at once
}
// auto: take what passed the cross check and go on with the better team, at most ROUNDS times
async function start(auto) {
  if (AC.run || S.busy) return;
  const T0 = team(); if (!teamOk(T0)) { toast(at('need6')); return; }
  const side = sideNow(), pool0 = S.pool, was = clone(T0), wasName = S[nameKey(side)], field = fieldOf();
  const R = {stop: false, done: 0, total: 0, phase: 9, n: 0, drawn: 0, runner: null, auto: auto ? {round: 1, steps: []} : null};
  AC.run = R; AC.res = null; AC.auto = null; AC.err = null; AC.stopped = false; AC.open.clear(); S.busy = true; draw('#pcStop');
  let cur = clone(T0), key = keyOf(cur), res = null, cmp = null, changed = false, t0 = 0, now = '';
  try {
    if (!root.HFHTeamFit) await HFH.lazy('/hub/teamfit.js?v=3');
    const runner = R.runner = new root.HFHTeamFit.Runner(runnerEnv(field), {onTick: n => { R.done = n; progressDraw(); }});
    await runner.init(); if (R.stop) throw new Error('stop');
    t0 = performance.now();
    for (let round = 0; round < (auto ? ROUNDS : 1); round++) {
      if (auto && round) { R.auto.round = round + 1; draw('#pcStop'); }
      res = await RUN.run({runner, team: cur, forEngine, candidates, clashes, effort: AC.effort, round,
        onPhase: (p, n, left) => { R.phase = p; R.n = n; R.total = R.done + left; progressDraw(true); }});
      if (!auto) break;
      if (S.pool !== pool0 || keyOf(S[side]) !== key) { changed = true; res = null; break; }
      const take = res.combo.length ? res.combo : res.list.slice(0, 1); if (!take.length) break;
      cur = clone(cur); for (const x of take) { x.c.mut(cur); R.auto.steps.push(x.c); }
      putTeam(side, cur); key = keyOf(cur); now = JSON.stringify(S[side]); res = null;       // the numbers of this round belong to the team before
    }
    if (auto && R.auto.steps.length && !changed) {
      const n = 2 * RUN.EFF[AC.effort].f; R.phase = 5; R.total = R.done + 2 * n; progressDraw(true);
      cmp = await RUN.compare(runner, forEngine(was), forEngine(cur), Math.ceil(n / field.length) * field.length);
      Object.assign(cmp, {qwWas: quickWins(was, field), qwNow: quickWins(cur, field)});
    }
    if (runner.err) console.error('Team Coach: ' + runner.err + ' matches failed');
  } catch (e) {
    res = null; if (R.stop) AC.stopped = true; else { AC.err = e.message; console.error(e); }
  }
  const secs = t0 ? (performance.now() - t0) / 1000 : 0; if (R.runner) R.runner.stop();
  if (R.done > 200 && !R.stop) { AC.msPerMatch = Math.max(1, Math.min(60, secs * 1000 / R.done)); store.set('pcMs', Math.round(AC.msPerMatch * 100) / 100); }
  if (res) AC.res = Object.assign(res, {qw: quickWins(cur, field), qwAfter: res.combo.length ? quickWins(res.combo.reduce((U, x) => { x.c.mut(U); return U; }, clone(cur)), field) : null, mode: AC.mode, side, key, matches: R.done - (R.runner ? R.runner.sure : 0), secs, upg: AC.cats.upg && !auto, applied: new Set()});
  // (after an error too when a round had already changed the team: what was applied stays visible, with the way back)
  // now: the team as the coach left it. If you changed it since then, even in a round that was stopped or failed, "Rückgängig" would drop your change: no button then
  if (auto && R.auto.steps.length && JSON.stringify(S[side]) !== now) changed = true;
  if (auto && (!AC.err || R.auto.steps.length)) AC.auto = {side, mode: AC.mode, steps: R.auto.steps, rounds: R.auto.steps.length ? Math.max(1, R.auto.round - (res || AC.err ? 1 : 0)) : 0, cmp, changed, stopped: R.stop, failed: !!AC.err, was, wasName, now};
  AC.run = null; S.busy = false;
  if (S.tab !== 'coach') { busyUi(); if (!AC.stopped) toast(at(AC.err ? 'awayErr' : 'awayDone'), '', [at('awayShow'), () => go('coach')]); return; }   // on another page by now: its buttons are free again
  draw(auto ? '#pcAuto' : '#pcGo');
  const h = document.getElementById('pcAutoT') || document.getElementById('pcResT'); if (h) h.scrollIntoView({block: 'center'});
}
const canUndo = () => !!AC.auto && !!AC.auto.was && AC.auto.steps.length > 0 && JSON.stringify(S[AC.auto.side]) === AC.auto.now;
function undoAuto() {
  if (!canUndo()) { draw(); return; }
  const A = AC.auto; putTeam(A.side, A.was, A.wasName); AC.auto = {undone: true, steps: []}; AC.res = null; draw('#pcAuto'); toast(at('autoUndone'));
}
function progressDraw(now) {
  const R = AC.run; if (!R) return;
  const t = performance.now(); if (!now && t - R.drawn < 120) return; R.drawn = t;
  const bar = document.getElementById('pcBar'), lab = document.getElementById('pcLab'), ph = document.getElementById('pcPh');
  if (bar) bar.style.width = Math.min(100, R.done / Math.max(1, R.total) * 100) + '%';
  if (lab) lab.textContent = R.total ? at('running', fmt(R.done), fmt(Math.max(R.done, R.total))) : '';
  if (ph) { const s = R.phase === 9 ? at('ph9') : R.phase === 5 ? at('autoCmp') : at('ph' + R.phase, R.n); if (ph.textContent !== s) ph.textContent = s; }
}
// apply suggestions to the team (the side the coach worked on)
function applyItems(items) {
  const res = AC.res; if (!res) return;
  let T = clone(S[res.side]); const took = [];
  for (const x of items) { if (res.applied.has(x)) continue; const U = clone(T); try { x.c.mut(U); } catch (e) { continue; } T = U; res.applied.add(x); took.push(x); }
  if (!took.length) { draw(); toast(at('clash')); return; }
  putTeam(res.side, T); res.key = keyOf(T); draw();
  toast(at('applied'), took.map(x => x.c.txt()).join(' · ').slice(0, 140));
}

// ---------------------------------------------------------------- drawing
const chip = (g, v, l, on, dis) => `<button type="button" class="chip ${on ? 'on' : ''}" data-pcg="${g}" data-pcv="${esc(v)}" aria-pressed="${!!on}" ${dis ? 'disabled' : ''}>${esc(l)}</button>`;
function html() {
  const st = AC.step, k = ORDER[st], N = ORDER.length;
  const body = {goal: goalHtml, team: teamHtml, subs: subsHtml, chars: charsHtml, mems: memsHtml, pots: potsHtml, coach: coachHtml, eval: evalHtml}[k]();
  return `<div class="grid pk-aigrid"><section class="panel" id="side" aria-label="Team Coach"><div class="ai pk-ai" id="pcAi" data-noi18n lang="${esc(S.lang)}">
    <header class="ai-h"><p class="ai-eb"><span>Team Coach · Peak Challenge</span><span>${esc(at('stepOf', st + 1, N))}</span></p>
      <h2 id="pcT" tabindex="-1">${esc(at(TITLES[k]))}</h2>
      <ol class="ai-steps">${ORDER.map((s, i) => `<li class="${i < st ? 'done' : ''}${i === st ? ' on' : ''}"><button type="button" data-pcstep="${i}" ${i === st ? 'aria-current="step"' : ''} title="${esc(at(NAMES[s]))}" aria-label="${esc(at('stepOf', i + 1, N) + ': ' + at(NAMES[s]))}">${i + 1}</button><span class="ai-sl" aria-hidden="true">${esc(at(NAMES[s]))}</span></li>`).join('')}</ol>
    </header>
    <div class="ai-b">${body}</div>
    <footer class="ai-f">${st ? `<button type="button" class="btn ai-prev" id="pcPrev"><span aria-hidden="true">←</span> ${esc(at('back'))}</button>` : '<span></span>'}
      ${st < N - 1 ? `<button type="button" class="btn primary ai-next" id="pcNext">${esc(st === N - 2 ? at('toEval') : at('next'))} <span aria-hidden="true">→</span></button>` : ''}</footer>
  </div></section></div>`;
}
const profNote = () => invOn() ? '' : `<p class="ai-warn">${esc(at('noInvProf'))}</p>`;
const catBox = k => `<label class="check pk-aicat"><input type="checkbox" data-pccat="${k}" ${AC.cats[k] ? 'checked' : ''} ${AC.run ? 'disabled' : ''}> ${esc(at({plan: 'catPlanD', chars: 'catCharsD', mem: 'catMemD', pot: 'catPotD', coach: 'catCoachD'}[k]))}</label>`;
// 1 goal
function goalHtml() {
  const f = fieldOf(), def = AC.mode === 'def';
  const opts = def ? [['top5', at('vsAtk5')], ['top10', at('vsAtk10')]] : [['top5', at('vsTop5')], ['top10', at('vsTop10')], ['opp', at('vsOpp')]];
  const heads = T => [1, 2, 3, 4, 5, 6].map(i => T.slots && T.slots[i] ? headOf(T.slots[i].id) : '').join('') + (T.libero ? headOf(T.libero.id) : '');
  return `<p class="ai-p">${esc(at('goalIntro'))}</p>
    <div class="pk-aimode" role="group">${['atk', 'def'].map(m => `<button type="button" class="pk-aimb ${AC.mode === m ? 'on' : ''}" data-pcmode="${m}" aria-pressed="${AC.mode === m}" ${AC.run ? 'disabled' : ''}><b>${esc(at(m === 'atk' ? 'mAtk' : 'mDef'))}</b><small>${esc(at(m === 'atk' ? 'mAtkD' : 'mDefD'))}</small></button>`).join('')}</div>
    <div class="row pk-airow"><label class="field"><span>${esc(at('vs'))}</span><select id="pcField" ${AC.run ? 'disabled' : ''}>${opts.map(([v, l]) => `<option value="${v}" ${AC.field === v || (v === 'top5' && !opts.some(o => o[0] === AC.field)) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
      <div class="field"><span>${esc(at('server'))}</span><div class="chips">${chip('pool', 'global', at('glob'), S.pool === 'global', AC.run)}${chip('pool', 'japan', at('jp'), S.pool === 'japan', AC.run)}</div></div></div>
    <p class="ai-p muted">${esc(at('serverD'))}</p>
    <p class="ai-tsh">${esc(at('field'))} <span class="cnt">${f.length}</span></p>
    <div class="pk-aifield">${f.map(T => `<div class="pk-aift"><span class="pk-pls">${heads(T)}</span></div>`).join('')}</div>`;
}
// 2 team
function teamHtml() {
  const T = team(), def = AC.mode === 'def';
  const row = (no, p, role) => { const c = p && ch(p.id), m = c && p.memory && D.memById[p.memory.id];
    return `<button type="button" class="ai-tr${c ? ' r-' + c.rarity.toLowerCase() : ' empty'}" data-pcgo="1" ${c ? `style="--rc:${api.ROLE_COL[c.pos]}"` : ''}>
      <span class="ai-no">${esc(no)}</span>${c ? `<span class="rh">${HFH.ART.head ? HFH.ART.head(c) : ''}</span><span class="ai-tn"><b>${esc(short(c.id))}</b><small>${c.pos} · Lv ${p.lv || 80}${m ? ' · ' + esc(m.name) : ''}</small></span>`
      : `<span class="ai-tn"><b>–</b><small>${esc(role || '')}</small></span>`}<span class="ai-chev" aria-hidden="true">›</span></button>`; };
  const co = T && T.coach ? coachOf(T.coach) : null;
  return `<p class="ai-p">${esc(at('teamIntro'))}</p>
    ${def ? `<label class="field"><span>${esc(at('srcTeam'))}</span><select id="pcSide" ${AC.run ? 'disabled' : ''}><option value="mine" ${AC.side !== 'opp' ? 'selected' : ''}>${esc(at('srcMine'))}</option><option value="opp" ${AC.side === 'opp' ? 'selected' : ''}>${esc(at('srcOpp'))}</option></select></label>` : ''}
    ${T ? `<p class="ai-sum"><b>${esc((api.nameTr || (n => n))(def ? (AC.side === 'opp' ? S.oppName : S.mineName) : S.mineName))}</b></p>
    <div class="ai-ts"><div class="ai-tsc"><p class="ai-tsh">${esc(at('starters'))}</p>${[1, 2, 3, 4, 5, 6].map(i => row(String(i), T.slots[i], at('r' + i))).join('')}</div>
      <div class="ai-tsc"><p class="ai-tsh">${esc(at('libero'))}</p>${row('L', T.libero, '')}
        <p class="ai-tsh">${esc(at('bench'))}</p>${(T.bench || []).filter(Boolean).map((p, i) => row('B' + (i + 1), p, '')).join('') || `<p class="ai-p muted">–</p>`}
        <p class="ai-tsh">${esc(at('coach'))}</p><div class="pk-aico">${coachAv(co, T.coach)}<b>${esc(co ? co.name : at('none'))}</b></div></div></div>
    ${teamOk(T) ? '' : `<p class="ai-warn">${esc(at('need6'))}</p>`}
    <div class="ai-qb"><button type="button" class="btn small" data-pcgo="1">${esc(at('toMatch'))}</button>
      ${INVM.count() && invOn() ? `<button type="button" class="btn small" id="pcInv" ${AC.run ? 'disabled' : ''}>${esc(at('invApply'))}</button>` : ''}</div>
    ${INVM.count() && invOn() ? `<p class="ai-p muted">${esc(at('invApplyD'))}</p>` : ''}` : `<p class="ai-warn">${esc(at('noTeam'))}</p>`}`;
}
// 3 subs and settings
function subsHtml() {
  const T = team(); if (!T) return `<p class="ai-warn">${esc(at('noTeam'))}</p>`;
  const def = AC.mode === 'def', role = T.liberoFor || 'MB', subs = (T.subs || []).filter(s => s.out && s.in).slice().sort((a, b) => (+a.afterRally || 1) - (+b.afterRally || 1));
  const ps = T.serveSub && T.serveSub.out && T.serveSub.in ? T.serveSub : null;
  return `<p class="ai-p">${esc(at('subsIntro'))}</p>
    <section class="scard"><h3>${esc(at('libero'))}</h3><p class="ai-p">${T.libero ? headOf(T.libero.id) + ' ' : ''}${esc(liActive(role, liIds(T)) ? at('liFor') + ' ' + role : at('liOff'))}</p></section>
    <section class="scard"><h3>${esc(def ? at('nSubs') : at('subsT', subs.length))}</h3>
      ${def ? `<p class="ai-p muted">${esc(at('defNoPlan'))}</p>` : subs.length ? subs.map(s => `<p class="ai-p pk-aisub"><span>${esc(at('afterR', +s.afterRally || 1))}</span>${subPair(+s.out, +s.in)}</p>`).join('') : `<p class="ai-p muted">${esc(at('noSubs'))}</p>`}
      <p class="ai-p pk-aisub"><span>${esc(at('serve'))}:</span>${ps ? subPair(+ps.out, +ps.in) : esc(at('off'))}</p>
      ${def ? `<p class="ai-p"><span>${esc(at('auto'))}:</span> <b>${esc(at(T.autoSwitch ? 'on' : 'off'))}</b></p>` : `<p class="ai-p"><span>${esc(at('spikerL'))}:</span> ${api.choice.spiker(T) ? esc(at('always')) + ' ' + headOf(api.choice.spiker(T)) + ' <b>' + esc(nm(api.choice.spiker(T))) + '</b>' : esc(at('spikerA'))}</p>
      <p class="ai-p"><span>${esc(at('blockLead'))}:</span> ${T.blockLead && ch(T.blockLead) ? headOf(+T.blockLead) : esc(at('autoPick'))}</p>`}
      <div class="ai-qb"><button type="button" class="btn small" data-pcgo="1">${esc(at('toMatch'))}</button></div></section>
    <div class="ai-cats">${catBox('plan')}</div>`;
}
// 4 players
function charsHtml() {
  const ids = pool(), byPos = {}; for (const id of ids) (byPos[ch(id).pos] = byPos[ch(id).pos] || []).push(id);
  const n = invOn() ? INVM.count() : 0;
  return `<p class="ai-p">${esc(at('charsIntro'))}</p>${profNote()}
    <label class="field"><span>${esc(at('srcPick'))}</span><select id="pcSrc" ${AC.run ? 'disabled' : ''}><option value="meta" ${AC.src !== 'inv' ? 'selected' : ''}>${esc(at('srcMeta'))}</option><option value="inv" ${AC.src === 'inv' ? 'selected' : ''} ${n ? '' : 'disabled'}>${esc(at('srcInv'))}</option></select></label>
    ${n ? '' : `<p class="ai-p muted">${esc(at('charsInvNone'))}</p><div class="ai-qb"><button type="button" class="btn small" data-pcinv="1">${esc(at('toInv'))}</button></div>`}
    <p class="ai-sum">${esc(at('charsN', ids.length))}</p>
    ${['WS', 'MB', 'S', 'OP', 'Li'].filter(p => byPos[p]).map(p => `<p class="ai-tsh">${p} <span class="cnt">${byPos[p].length}</span></p><div class="pk-pls pk-aipool">${byPos[p].sort((a, b) => rVal(b) - rVal(a)).map(id => headOf(id)).join('')}</div>`).join('')}
    <div class="ai-cats">${catBox('chars')}</div>`;
}
// 5 memories
function memsHtml() {
  const mems = invMems(), T = team(), wear = new Map(); if (T) for (const p of members(T)) if (p.memory && p.memory.id) wear.set(+p.memory.id, +p.id);
  const RK = {SP: 0, UR: 1, SSR: 2, SR: 3, R: 4, N: 5}, byPos = {};
  for (const [id, t] of mems) { const m = D.memById[id]; (byPos[m.pos] = byPos[m.pos] || []).push({m, t}); }
  const card = ({m, t}) => `<div class="pk-aimem r-${String(m.rarity || '').toLowerCase()}"><span class="pk-aimi">${HFH.ART.memPic ? HFH.ART.memPic(m) : ''}</span><span><b>${esc(m.name)}</b><small>${esc(m.rarity || '')} · ${esc(at('tier', t))}${wear.has(m.id) ? ' · ' + esc(at('wornBy', nm(wear.get(m.id)))) : ''}</small></span></div>`;
  return `<p class="ai-p">${esc(at('memsIntro'))}</p>${profNote()}
    <p class="ai-sum">${esc(at('memsN', mems.size))}</p>
    ${mems.size ? ['WS', 'MB', 'S', 'OP', 'Li'].filter(p => byPos[p]).map(p => `<p class="ai-tsh">${p} <span class="cnt">${byPos[p].length}</span></p><div class="pk-aimems">${byPos[p].sort((a, b) => (RK[a.m.rarity] || 9) - (RK[b.m.rarity] || 9) || b.t - a.t).map(card).join('')}</div>`).join('')
      : `<p class="ai-p muted">${esc(at('memsNone'))}</p><div class="ai-qb"><button type="button" class="btn small" data-pcinv="1">${esc(at('toInv'))}</button></div>`}
    <div class="ai-cats">${catBox('mem')}</div>`;
}
// 6 potentials
function potsHtml() {
  const all = invPieces(), free = all.filter(p => !p.char).length, sets = {};
  for (const p of all) sets[p.set] = (sets[p.set] || 0) + 1;
  return `<p class="ai-p">${esc(at('potsIntro'))}</p>${profNote()}
    ${all.length ? `<p class="ai-sum">${esc(at('potsN', all.length, free))}</p>
      <div class="pk-aisets">${Object.entries(sets).sort((a, b) => b[1] - a[1]).map(([s, n]) => `<span class="pk-aiset">${HFH.POTIMG && HFH.POTIMG.icon && HFH.POTIMG.icon[s] ? `<img src="${HFH.POTIMG.icon[s]}" alt="">` : ''}<b>${esc(s)}</b><i>${n}</i></span>`).join('')}</div>`
      : `<p class="ai-p muted">${esc(at('potsNone'))}</p><div class="ai-qb"><button type="button" class="btn small" data-pcinv="1">${esc(at('toInv'))}</button></div>`}
    <div class="ai-cats">${catBox('pot')}</div>`;
}
// 7 coaches
function coachHtml() {
  const T = team(), cur = T && T.coach && T.coach.id ? +T.coach.id : null;
  return `<p class="ai-p">${esc(at('coachIntro'))}</p>
    <div class="pk-aicos">${(D.coaches || []).filter(co => coachOk(co) || cur === +co.id).map(co => `<div class="pk-aico${cur === +co.id ? ' on' : ''}">${coachAv(co, cur === +co.id ? T.coach : {id: co.id, lv: (T && T.coach && T.coach.lv) || 3})}<b>${esc(co.name)}</b>${cur === +co.id ? `<small>${esc(at('current'))}</small>` : ''}</div>`).join('')}</div>
    <div class="ai-cats">${catBox('coach')}</div>`;
}
// 8 analysis
function evalHtml() {
  const T = team(), est = !AC.run && T ? estimate() : null, R = AC.run;
  const effOpts = Object.entries(EFFL).map(([k, l]) => `<option value="${k}" ${AC.effort === k ? 'selected' : ''}>${esc(at(l))}</option>`).join(''), no = teamOk(T) && !S.busy ? '' : 'disabled';
  const vsTxt = AC.mode === 'def' ? at(AC.field === 'top10' ? 'vsAtk10' : 'vsAtk5') : at(AC.field === 'top10' ? 'vsTop10' : AC.field === 'opp' ? 'vsOpp' : 'vsTop5');
  return `<p class="ai-p">${esc(at('evalIntro'))}</p>${profNote()}${S.prof === 'best' ? `<p class="ai-warn">${esc(at('bestNote'))}</p>` : ''}
    <div class="ai-in"><p><b>${esc(at('sumT'))}</b> ${esc(at(AC.mode === 'def' ? 'mDef' : 'mAtk'))} · ${esc(vsTxt)} · ${esc(S.pool === 'japan' ? at('jp') : at('glob'))}</p></div>${teamOk(T) ? qwHtml(quickWins(T, fieldOf())) : ''}
    <div class="ai-cats">${CATS.map(([k, l]) => `<label class="check"><input type="checkbox" data-pccat="${k}" ${AC.cats[k] ? 'checked' : ''} ${R ? 'disabled' : ''}> ${esc(at(l))}</label>`).join('')}</div>
    <div class="row pk-airow"><label class="field"><span>${esc(at('effort'))}</span><select id="pcEff" ${R ? 'disabled' : ''}>${effOpts}</select></label>
      ${R ? `<button type="button" class="btn" id="pcStop">${esc(R.stop ? at('stopping') : at('stop'))}</button>` : `<button type="button" class="btn primary" id="pcGo" ${no}>${esc(AC.res ? at('again') : at('start'))}</button><button type="button" class="btn" id="pcAuto" ${no}>${esc(at('autoB'))}</button>`}</div>
    ${est ? `<p class="ai-p muted">${esc(at('eTime', fmt(est.n), fmt(est.total), est.ms < 60000 ? at('sec') : at('eMin', Math.round(est.ms / 60000))))}</p><p class="ai-p muted">${esc(at('autoH', ROUNDS))}</p>` : ''}
    ${R ? `<div class="ai-run pk-airun">${R.auto ? `<p class="ai-p"><b>${esc(at('autoRun', R.auto.round, ROUNDS))}</b></p>` : ''}<p id="pcPh" class="ai-p" aria-live="polite"></p><div class="progress"><i id="pcBar" style="width:0%"></i></div><p id="pcLab" class="ai-p muted"></p>${R.auto && R.auto.steps.length ? `<p class="ai-tsh">${esc(at('autoSoFar'))}</p><ol class="pk-aol">${R.auto.steps.map(c => `<li>${esc(c.txt())}</li>`).join('')}</ol>` : ''}</div>` : ''}
    ${!R && AC.err ? `<p class="ai-warn">${esc(at('err', AC.err))}</p>` : ''}
    ${!R && AC.stopped && !AC.auto ? `<p class="ai-p muted">${esc(at('stopped'))}</p>` : ''}
    ${!R ? autoHtml() : ''}${!R && AC.res ? resHtml(AC.res) : ''}`;
}
// q: quick wins (quickWins); they are certain and no match is played for them, so the number of matches and the ± come from the others
const tile = (lab, m, mode, hero, q) => { const sure = q && q.of ? m.n * q.n / q.of : 0, n = m.n - sure, r = HG.rate(m.wins - (mode === 'def' ? 0 : sure), n);
  return `<div class="tile${hero ? ' hero' : ''}"><div class="k">${esc(lab)}</div><div class="v">${esc(at('ppS', sgn(m.v, n2)))}</div><div class="d">${esc(at(mode === 'def' ? 'heldR' : 'winR', pct(m.w)))} · ${n ? HG.html.rate({n, pm: r.pm * n / m.n}) : esc(at('qwOnly'))}</div></div>`; };
// a gain: points per set with its ±, and the win rate beside it
const gain = x => `<span class="imp-gain">${esc(at('ppS', sgn(x.d, n2)))}<small>${pmHtml(x)} · ${esc(pp(x.dw))}</small></span>`;
const hintOf = cs => cs.some(c => c.hint) ? `<p class="ai-note pk-aihint">${esc(cs.find(c => c.hint).hint())}</p>` : '';
const qwHtml = q => q.n ? `<p class="ai-warn" id="pcQw">${esc(at(!q.def ? 'qwAtk' : q.n === q.of ? 'qwAll' : 'qwDef', q.n, q.of, fmt(q.mine), fmt(q.need)))}</p>` : '';
// what "Automatisch verbessern" did: before and now on the same new matches, every change, the way back
function autoHtml() {
  const A = AC.auto; if (!A) return '';
  if (A.undone) return `<p class="ai-none" id="pcAutoT">${esc(at('autoUndone'))}</p>`;
  const head = g => `<div class="ai-ch"><b id="pcAutoT">${esc(at('autoT'))}</b>${g ? gain(g) : ''}</div>`, n = A.steps.length;
  if (!n) return `<div class="ai-combo">${head()}<p class="ai-p">${esc(at(A.changed ? 'autoChanged' : A.stopped ? 'stopped' : 'autoNone'))}</p></div>`;
  return `<div class="ai-combo pk-aauto">${head(A.cmp && A.cmp.gain)}
    ${A.cmp ? `<div class="tiles pk-aitiles">${tile(at('autoBefore'), A.cmp.before, A.mode, false, A.cmp.qwWas)}${tile(at('autoNow'), A.cmp.after, A.mode, true, A.cmp.qwNow)}</div>` : ''}
    <p class="ai-p">${esc(n === 1 ? at('autoStep1') : at('autoSteps', n, A.rounds))}${A.changed ? '. ' + esc(at('autoChanged')) : A.stopped ? '. ' + esc(at('autoStop')) : A.failed ? '. ' + esc(at('autoFail')) : ''}</p>
    <ol class="pk-aol">${A.steps.map(c => `<li>${esc(c.txt())}</li>`).join('')}</ol>${hintOf(A.steps)}
    <div class="ai-qb">${canUndo() ? `<button type="button" class="btn" id="pcUndo">${esc(at('autoUndo'))}</button>` : ''}<button type="button" class="btn" data-pcsim="${A.side}">${esc(at('toMatchSim'))}</button></div></div>`;
}
function resHtml(res) {
  const stale = res.key !== keyOf(S[res.side]), applied = [...res.applied];
  const good = res.list.filter(x => x.c.cat !== 'upg'), upg = res.list.filter(x => x.c.cat === 'upg');
  const clash = x => applied.some(a => a !== x && clashes(a.c, x.c)) || (applied.length > 0 && !stale && !fits(S[res.side], x.c));
  const piecesHtml = (x, key) => !x.c.pieces ? '' : `<details class="ai-sgp" data-pcopen="${key}" ${AC.open.has(key) ? 'open' : ''}><summary>${esc(at('pieces'))}</summary><div class="ai-sgt">${x.c.pieces.map(p => `<div class="ai-sgr"><span class="ai-pi sm">${HFH.POTIMG && HFH.POTIMG.icon && HFH.POTIMG.icon[p.set] ? `<img src="${HFH.POTIMG.icon[p.set]}" alt="">` : ''}<b>${esc(p.slot)}</b></span><span class="ai-sgm"><b>${esc(p.set)} +${+p.lv || 0}</b> · ${esc(p.main || '')}<small>${Object.entries(p.rolls || {}).map(([k, n]) => `${esc(k)} ${n}×`).join(' · ')}</small></span><span class="ai-sgf">${esc(p.char ? (+p.char === x.c.pid ? at('hasIt') : at('fromChar', nm(+p.char))) : at('fromInv'))}</span></div>`).join('')}</div></details>`;
  const row = (x, i, u) => { const done = res.applied.has(x), cl = !done && clash(x), to = {u: 'upg', n: 'near'}[u] || 'apply';   // u: u = an upgrade, n = too close
    return `<div class="ai-sg${done ? ' done' : ''}"><span class="imp-cat k-${CATK[x.c.cat]}">${esc(at('k' + x.c.cat))}</span><span class="ai-sgd">${esc(x.c.txt())}</span>${gain(x)}
      ${done ? `<span class="ai-ok">✓ ${esc(at('applied'))}</span>` : `<button type="button" class="btn small" data-pc${to}="${i}" ${stale || cl ? 'disabled' : ''}>${esc(at(x.c.cat === 'upg' ? 'upgApply' : 'apply'))}</button>`}
      ${cl ? `<p class="ai-note">${esc(at('clash'))}</p>` : ''}${hintOf([x.c])}${piecesHtml(x, (u || 's') + i)}</div>`; };
  const C = res.combo, comboOk = C.length && !stale && C.some(x => !res.applied.has(x)) && C.every(x => res.applied.has(x) || !clash(x));
  const groups = GRP.map(([k, l]) => [l, good.map((x, i) => [x, i]).filter(([x]) => x.c.cat === k)]).filter(([, xs]) => xs.length);
  const hasPotMem = [...C, ...good, ...res.near].some(x => x.c.cat === 'mem' || x.c.cat === 'pot');
  return `${AC.auto && AC.auto.cmp ? '' : `<div class="tiles pk-aitiles" id="pcResT">${tile(at('your'), res.base, res.mode, false, res.qw)}${res.after && C.length ? tile(at('after'), res.after, res.mode, true, res.qwAfter) : ''}</div>`}
    ${stale ? `<p class="ai-warn">${esc(at('stale'))}</p>` : ''}
    ${C.length ? `<div class="ai-combo"><div class="ai-ch"><b>${esc(at('comboT'))}</b>${gain(res.after.gain)}</div>
      <p class="ai-p">${esc(at('comboD', C.length))}</p><ol>${C.map(x => `<li class="${res.applied.has(x) ? 'done' : ''}">${esc(x.c.txt())}</li>`).join('')}</ol>${hintOf(C.map(x => x.c))}
      <div class="ai-qb"><button type="button" class="btn primary" id="pcAll" ${comboOk ? '' : 'disabled'}>${esc(at('applyAll'))}</button>${res.applied.size ? `<button type="button" class="btn" data-pcsim="${res.side}">${esc(at('toMatchSim'))}</button>` : ''}</div></div>`
      : res.comboNo ? `<p class="ai-warn">${esc(at('comboNo'))}</p>` : ''}
    ${good.length ? `${C.length ? `<p class="ai-tsh">${esc(at('single'))}</p>` : ''}${groups.map(([l, xs]) => `<h4 class="ai-gh">${esc(at(l))}</h4><div class="ai-sgl">${xs.map(([x, i]) => row(x, i)).join('')}</div>`).join('')}` : res.qw.def && res.qw.n === res.qw.of ? '' : `<p class="ai-none">${esc(at(res.base.v < 0 ? 'nothingLow' : 'nothing'))}</p>`}
    ${res.near.length ? `<details class="ai-sgp pk-ainear" data-pcopen="near" ${AC.open.has('near') ? 'open' : ''}><summary>${esc(at('nearT', res.near.length))}</summary><p class="ai-p muted">${esc(at('nearD'))}</p><div class="ai-sgl">${res.near.map((x, i) => row(x, i, 'n')).join('')}</div></details>` : ''}
    ${hasPotMem ? `<p class="ai-p muted">${esc(at('inGame'))}</p>` : ''}
    ${res.upg ? `<section class="ai-upg"><h4 class="ai-gh">${esc(at('cUpg'))}</h4><p class="ai-p muted">${esc(at('upgD'))}</p>${upg.length ? `<div class="ai-sgl">${upg.map((x, i) => row(x, i, 'u')).join('')}</div>` : `<p class="ai-p">${esc(at('upgNone'))}</p>`}</section>` : ''}
    <p class="ai-p muted">${esc(at('tested', fmt(res.tested), fmt(res.matches), timeTxt(res.secs * 1000)).replace(/\.\.$/, '.'))}</p>`;
}

// ---------------------------------------------------------------- binding
function draw(focusSel) {
  if (S.tab !== 'coach') return;
  const y = window.scrollY; render(); if (window.scrollY !== y) window.scrollTo(0, y);
  if (focusSel) { const el = document.querySelector(focusSel); if (el) el.focus({preventScroll: true}); }
  if (AC.run) progressDraw();
}
function stepTo(i) { AC.step = Math.max(0, Math.min(ORDER.length - 1, i)); store.set('pcStep', ORDER[AC.step]); render(); window.scrollTo(0, 0); const h = document.getElementById('pcT'); if (h) h.focus({preventScroll: true}); }
function bind(root) {
  const $$ = s => root.querySelectorAll(s), $1 = s => root.querySelector(s);
  $$('[data-pcstep]').forEach(b => b.addEventListener('click', () => stepTo(+b.dataset.pcstep)));
  const p = $1('#pcPrev'); if (p) p.addEventListener('click', () => stepTo(AC.step - 1));
  const n = $1('#pcNext'); if (n) n.addEventListener('click', () => stepTo(AC.step + 1));
  $$('[data-pcmode]').forEach(b => b.addEventListener('click', () => { if (AC.run) return; AC.mode = b.dataset.pcmode; store.set('pcMode', AC.mode); if (AC.mode === 'def' && AC.field === 'opp') AC.field = 'top5'; AC.res = AC.auto = null; draw(`[data-pcmode="${AC.mode}"]`); }));
  const f = $1('#pcField'); if (f) f.addEventListener('change', () => { AC.field = f.value; store.set('pcField', AC.field); AC.res = AC.auto = null; draw('#pcField'); });
  $$('[data-pcg="pool"]').forEach(b => b.addEventListener('click', () => { if (AC.run) return; S.pool = b.dataset.pcv; store.set('pool', S.pool); rCache.clear(); AC.res = AC.auto = null; draw(`[data-pcv="${S.pool}"]`); }));
  const sd = $1('#pcSide'); if (sd) sd.addEventListener('change', () => { AC.side = sd.value; store.set('pcSide', AC.side); AC.res = AC.auto = null; draw('#pcSide'); });
  const sr = $1('#pcSrc'); if (sr) sr.addEventListener('change', () => { AC.src = sr.value; store.set('pcSrc', AC.src); rCache.clear(); AC.res = AC.auto = null; draw('#pcSrc'); });
  $$('[data-pcgo]').forEach(b => b.addEventListener('click', () => { S.side = sideNow(); go('match'); }));
  $$('[data-pcinv]').forEach(b => b.addEventListener('click', () => go('inv')));
  const iv = invOn() ? $1('#pcInv') : null; if (iv) iv.addEventListener('click', () => { const k = api.applyInvSide(sideNow()); AC.res = null; draw('#pcInv'); toast(at('invDone'), String(k)); });
  $$('[data-pccat]').forEach(b => b.addEventListener('change', () => { AC.cats[b.dataset.pccat] = b.checked; store.set('pcCats', AC.cats); draw(`[data-pccat="${b.dataset.pccat}"]`); }));
  const ef = $1('#pcEff'); if (ef) ef.addEventListener('change', () => { AC.effort = ef.value; store.set('pcEffort', AC.effort); draw('#pcEff'); });
  const g = $1('#pcGo'); if (g) g.addEventListener('click', () => { start(); });
  const au = $1('#pcAuto'); if (au) au.addEventListener('click', () => { start(true); });
  const un = $1('#pcUndo'); if (un) un.addEventListener('click', undoAuto);
  $$('[data-pcsim]').forEach(b => b.addEventListener('click', () => { S.side = b.dataset.pcsim; go('match'); }));
  const st = $1('#pcStop'); if (st) st.addEventListener('click', () => { const R = AC.run; if (!R) return; R.stop = true; st.textContent = at('stopping'); if (R.runner) R.runner.stop(); });
  const res = AC.res; if (!res) return;
  const good = res.list.filter(x => x.c.cat !== 'upg'), upg = res.list.filter(x => x.c.cat === 'upg');
  $$('[data-pcapply]').forEach(b => b.addEventListener('click', () => { const x = good[+b.dataset.pcapply]; if (x) applyItems([x]); }));
  $$('[data-pcnear]').forEach(b => b.addEventListener('click', () => { const x = res.near[+b.dataset.pcnear]; if (x) applyItems([x]); }));
  $$('[data-pcupg]').forEach(b => b.addEventListener('click', () => { const x = upg[+b.dataset.pcupg]; if (x) applyItems([x]); }));
  const all = $1('#pcAll'); if (all) all.addEventListener('click', () => applyItems(res.combo));
  $$('[data-pcopen]').forEach(d => d.addEventListener('toggle', () => { if (d.open) AC.open.add(d.dataset.pcopen); else AC.open.delete(d.dataset.pcopen); }));
}
return {html, bind, state: AC, steps: candidates, clashes};   // steps, clashes: tools/peak/coach-schritte-test.cjs
};
})(typeof window !== 'undefined' ? window : globalThis);
