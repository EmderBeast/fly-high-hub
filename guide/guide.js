/* Fly High Hub – "Kurz erklärt" (13.12.2026): Kasten für Einsteiger auf jeder Werkzeugseite: was die Seite macht, 3 Schritte,
   2–3 häufige Fragen, Video und Knopf "Frag den Bot". Geöffnet wird er mit „So geht's“ im Seitenkopf (hub/pagehead.js, 23.12.2026).
   Läuft im Hub (index.html) und setzt den Kasten in den Rahmen (wiki/, cc/, peak/), damit neue CC-/Peak-Stände vom PC ihn nicht überschreiben.
   Außerdem: im CC-Sim ist der Profi-Schalter "JP-Werte: Ushijima + Shirabu BB" nur im Erweiterten Modus zu sehen (außer er ist an). */
(function () {
  "use strict";
  // Texte je Seite: [Einleitung, [Schritte], [[Frage, Antwort]]]. Sprachen de/en/es/fr/pt; fehlt eine, wird en gezeigt.
  // Spielbegriffe (Bonds, Memories, Potentials, Pity, Club Contest, Peak Challenge …) bleiben in allen Sprachen englisch.
  const G = {
    "wiki/team-builder": {
      de: ["Stell eine Aufstellung zusammen wie im Spiel und sieh sofort, welche Bonds aktiv sind.",
        ["Tippe auf ein Feld und dann auf einen Spieler rechts (oder zieh ihn aufs Feld).", "Unten siehst du, welche Bonds aktiv sind und welche Spieler noch fehlen.", "„Code kopieren“ zum Teilen, „Team herunterladen“ für ein Bild."],
        [["Welches Team ist am stärksten?", "Das rechnet der CC-Simulator aus (oben im Tab „CC-Simulator“ → Beste Teams)."], ["Muss ich alle Spieler besitzen?", "Nein, hier kannst du frei ausprobieren."]]],
      en: ["Build a lineup like in the game and see right away which bonds are active.",
        ["Tap a slot, then a player on the right (or drag them onto the court).", "Below you see which bonds are active and which players are still missing.", "“Copy code” to share, “Download team” for an image."],
        [["Which team is the strongest?", "The CC Simulator works that out (tab “CC Simulator” at the top → Best teams)."], ["Do I need to own all players?", "No, you can try anything here."]]],
      es: ["Arma una alineación como en el juego y ve al instante qué Bonds están activos.",
        ["Toca una posición y luego un jugador a la derecha (o arrástralo a la cancha).", "Abajo ves qué Bonds están activos y qué jugadores faltan.", "“Copiar código” para compartir, “Descargar equipo” para una imagen."],
        [["¿Qué equipo es el más fuerte?", "Eso lo calcula el CC Simulator (pestaña “CC Simulator” arriba → Best teams)."], ["¿Necesito tener todos los jugadores?", "No, aquí puedes probar lo que quieras."]]],
      fr: ["Compose une équipe comme dans le jeu et vois tout de suite quels Bonds sont actifs.",
        ["Touche un poste, puis un joueur à droite (ou fais-le glisser sur le terrain).", "En bas, tu vois les Bonds actifs et les joueurs qui manquent.", "« Copier le code » pour partager, « Télécharger l'équipe » pour une image."],
        [["Quelle équipe est la plus forte ?", "C'est le CC Simulator qui le calcule (onglet « CC Simulator » en haut → Best teams)."], ["Dois-je posséder tous les joueurs ?", "Non, ici tu peux tout essayer."]]],
      pt: ["Monte uma escalação como no jogo e veja na hora quais Bonds estão ativos.",
        ["Toque numa posição e depois num jogador à direita (ou arraste-o para a quadra).", "Embaixo você vê quais Bonds estão ativos e quais jogadores faltam.", "“Copiar código” para compartilhar, “Baixar time” para uma imagem."],
        [["Qual time é o mais forte?", "Isso o CC Simulator calcula (aba “CC Simulator” em cima → Best teams)."], ["Preciso ter todos os jogadores?", "Não, aqui você pode testar à vontade."]]] },
    "wiki/players": {
      de: ["Alle Spieler mit Werten, Skills, Memories und Bonds, für Global und Japan.",
        ["Oben nach Position, Seltenheit, Schule oder Skill-Tag filtern.", "Auf einen Spieler tippen für Skills, Werte und Video.", "Auf der Spielerseite steht auch, wann er in Global kommt."],
        [["Warum fehlen manche deutschen Skilltexte?", "Bei ganz neuen Karten gibt es sie noch nicht, dann steht der englische Text da."], ["Was ist ein Skill-Tag?", "Eine Art Stichwort, was der Skill macht (z. B. Block Power Up). So findest du Spieler mit ähnlichem Effekt."]]],
      en: ["Every player with stats, skills, memories and bonds, for Global and Japan.",
        ["Filter by position, rarity, school or skill tag at the top.", "Tap a player for skills, stats and video.", "The player page also shows when the card comes to Global."],
        [["What is a skill tag?", "A keyword for what the skill does (e.g. Block Power Up). Use it to find players with a similar effect."]]],
      es: ["Todos los jugadores con stats, skills, Memories y Bonds, para Global y Japón.",
        ["Filtra arriba por posición, rareza, escuela o skill tag.", "Toca un jugador para ver skills, stats y video.", "La página del jugador también dice cuándo llega a Global."],
        [["¿Qué es un skill tag?", "Una palabra clave de lo que hace el skill (p. ej. Block Power Up). Sirve para encontrar jugadores con un efecto parecido."]]],
      fr: ["Tous les joueurs avec stats, skills, Memories et Bonds, pour Global et le Japon.",
        ["Filtre en haut par poste, rareté, école ou skill tag.", "Touche un joueur pour ses skills, stats et sa vidéo.", "La page du joueur indique aussi quand il arrive sur Global."],
        [["C'est quoi un skill tag ?", "Un mot-clé qui dit ce que fait le skill (ex. Block Power Up). Pratique pour trouver des joueurs à l'effet similaire."]]],
      pt: ["Todos os jogadores com stats, skills, Memories e Bonds, para Global e Japão.",
        ["Filtre em cima por posição, raridade, escola ou skill tag.", "Toque num jogador para ver skills, stats e vídeo.", "A página do jogador também mostra quando ele chega ao Global."],
        [["O que é um skill tag?", "Uma palavra-chave do que o skill faz (ex.: Block Power Up). Serve para achar jogadores com efeito parecido."]]] },
    "wiki/release-plan": {
      de: ["Wann welcher Spieler in Global und in Japan erscheint, aus den Spieldateien beider Versionen.",
        ["Oben „Nur kommende“ anhaken, um nur die nächsten Karten zu sehen.", "Links steht das Japan-Datum, daneben das (geschätzte) Global-Datum.", "Auf einen Namen tippen öffnet die Spielerseite."],
        [["Was heißt „≈ geschätzt“?", "Für Global gibt es noch kein festes Datum. Wir rechnen mit dem üblichen Abstand zu Japan (etwa 180 Tage)."], ["Lohnt sich Sparen?", "Im Diamanten-Rechner zeigt der Pull-Planer, ob deine Diamanten bis dahin reichen."]]],
      en: ["When each player comes out on Global and in Japan, from the game files of both versions.",
        ["Tick “Upcoming only” at the top to see only the next cards.", "The Japan date is on the left, the (estimated) Global date next to it.", "Tap a name to open the player page."],
        [["What does “≈ estimate” mean?", "Global has no fixed date yet. We use the usual gap to Japan (about 180 days)."], ["Is it worth saving?", "The pull planner in the Diamond calculator shows whether your diamonds last until then."]]],
      es: ["Cuándo sale cada jugador en Global y en Japón, según los archivos del juego de ambas versiones.",
        ["Marca “Solo próximos” arriba para ver solo las siguientes cartas.", "A la izquierda la fecha de Japón, al lado la fecha (estimada) de Global.", "Toca un nombre para abrir la página del jugador."],
        [["¿Qué significa “≈ estimado”?", "Global aún no tiene fecha fija. Usamos la distancia habitual con Japón (unos 180 días)."], ["¿Vale la pena ahorrar?", "El planificador de tiradas de la calculadora de diamantes muestra si te alcanzan hasta entonces."]]],
      fr: ["Quand chaque joueur sort sur Global et au Japon, d'après les fichiers du jeu des deux versions.",
        ["Coche « À venir seulement » en haut pour ne voir que les prochaines cartes.", "À gauche la date Japon, à côté la date Global (estimée).", "Touche un nom pour ouvrir la page du joueur."],
        [["Que veut dire « ≈ estimation » ?", "Global n'a pas encore de date fixe. On prend l'écart habituel avec le Japon (environ 180 jours)."], ["Ça vaut le coup d'économiser ?", "Le planificateur de tirages du calculateur de diamants montre si tes diamants suffiront d'ici là."]]],
      pt: ["Quando cada jogador sai no Global e no Japão, segundo os arquivos do jogo das duas versões.",
        ["Marque “Só próximos” em cima para ver só as próximas cartas.", "À esquerda a data do Japão, ao lado a data (estimada) do Global.", "Toque num nome para abrir a página do jogador."],
        [["O que significa “≈ estimativa”?", "O Global ainda não tem data fixa. Usamos a distância habitual para o Japão (cerca de 180 dias)."], ["Vale a pena economizar?", "O planejador de giros na calculadora de diamantes mostra se seus diamantes dão até lá."]]] },
    "wiki/club-contest": {
      de: ["Im Club Contest spielt dein Club jede Woche gegen eine andere Schule. Hier siehst du, wer diese und nächste Woche dran ist.",
        ["Oben steht der Gegner dieser Woche und der nächsten Woche.", "Darunter die Reihenfolge aller 8 Schulen mit Datum.", "Das passende Team findest du im CC-Simulator unter „Beste Teams“."],
        [["Wechselt der Gegner wirklich jede Woche?", "Ja, immer in derselben Reihenfolge. Nach Inarizaki geht es wieder mit Karasuno los."]]],
      en: ["In Club Contest your club faces a different school every week. Here you see who is up this week and next week.",
        ["This week's and next week's opponent are at the top.", "Below is the order of all 8 schools with dates.", "The right team is in the CC Simulator under “Best teams”."],
        [["Does the opponent really change every week?", "Yes, always in the same order. After Inarizaki it starts again with Karasuno."]]],
      es: ["En Club Contest tu club juega cada semana contra otra escuela. Aquí ves a quién toca esta semana y la próxima.",
        ["Arriba está el rival de esta semana y de la próxima.", "Debajo, el orden de las 8 escuelas con fechas.", "El equipo adecuado está en el CC Simulator, en “Best teams”."],
        [["¿El rival cambia de verdad cada semana?", "Sí, siempre en el mismo orden. Después de Inarizaki vuelve a empezar Karasuno."]]],
      fr: ["En Club Contest, ton club affronte une école différente chaque semaine. Ici tu vois qui joue cette semaine et la suivante.",
        ["En haut, l'adversaire de cette semaine et de la suivante.", "En dessous, l'ordre des 8 écoles avec les dates.", "La bonne équipe est dans le CC Simulator, sous « Best teams »."],
        [["L'adversaire change vraiment chaque semaine ?", "Oui, toujours dans le même ordre. Après Inarizaki, on recommence avec Karasuno."]]],
      pt: ["No Club Contest seu clube enfrenta uma escola diferente toda semana. Aqui você vê quem vem nesta semana e na próxima.",
        ["Em cima está o adversário desta semana e da próxima.", "Abaixo, a ordem das 8 escolas com datas.", "O time certo está no CC Simulator, em “Best teams”."],
        [["O adversário muda mesmo toda semana?", "Sim, sempre na mesma ordem. Depois de Inarizaki recomeça com Karasuno."]]] },
    "wiki/tier-list": {
      de: ["Sortier die Spieler in Stufen (S, A, B …) und teil deine Liste.", ["Zieh Spieler in eine Stufe.", "Name und Farbe der Stufen kannst du ändern.", "„Als Bild speichern“ zum Teilen."],
        [["Ist das eine offizielle Rangliste?", "Nein, das ist deine eigene Liste. Rechnerisch beste Teams findest du im CC-Simulator und bei Peak."]]],
      en: ["Sort the players into tiers (S, A, B …) and share your list.", ["Drag players into a tier.", "You can change the name and colour of tiers.", "“Save as image” to share it."],
        [["Is this an official ranking?", "No, it is your own list. Teams that are best by the numbers are in the CC Simulator and Peak."]]],
      es: ["Ordena a los jugadores en niveles (S, A, B …) y comparte tu lista.", ["Arrastra jugadores a un nivel.", "Puedes cambiar el nombre y el color de los niveles.", "“Guardar como imagen” para compartir."],
        [["¿Es un ranking oficial?", "No, es tu propia lista. Los equipos mejores según los números están en el CC Simulator y en Peak."]]],
      fr: ["Classe les joueurs par niveaux (S, A, B …) et partage ta liste.", ["Fais glisser des joueurs dans un niveau.", "Tu peux changer le nom et la couleur des niveaux.", "« Enregistrer en image » pour partager."],
        [["C'est un classement officiel ?", "Non, c'est ta propre liste. Les meilleures équipes selon les calculs sont dans le CC Simulator et Peak."]]],
      pt: ["Organize os jogadores em níveis (S, A, B …) e compartilhe sua lista.", ["Arraste jogadores para um nível.", "Você pode mudar o nome e a cor dos níveis.", "“Salvar como imagem” para compartilhar."],
        [["É um ranking oficial?", "Não, é a sua própria lista. Os melhores times pelos números estão no CC Simulator e no Peak."]]] },
    "wiki/diamond-calculator": {
      de: ["Rechnet aus, wann du genug Diamanten für dein Ziel hast, und plant mehrere Banner auf einmal.",
        ["Trag ein, wie viele Diamanten du gerade hast.", "Prüf die Einnahmen unten (Beispielwerte, pass sie an dich an).", "Im Pull-Planer die Banner anhaken, die du willst: du siehst sofort, ob es reicht."],
        [["Wie viele Züge brauche ich für einen SP?", "Im Schnitt etwa 101, spätestens nach 140 Zügen ist er sicher (je Zug 150 Diamanten)."], ["Geht die Pity ins nächste Banner mit?", "Ja, die Pity zählt über alle SP-Banner weiter und beginnt nach jedem SP neu."]]],
      en: ["Works out when you have enough diamonds for your goal and plans several banners at once.",
        ["Enter how many diamonds you have right now.", "Check the income below (example values, adjust them to you).", "In the pull planner, tick the banners you want: you see right away whether it is enough."],
        [["How many pulls do I need for an SP?", "About 101 on average, guaranteed by pull 140 at the latest (150 diamonds per pull)."], ["Does pity carry over to the next banner?", "Yes, pity counts across all SP banners and restarts after every SP."]]],
      es: ["Calcula cuándo tendrás diamantes suficientes para tu objetivo y planifica varios banners a la vez.",
        ["Escribe cuántos diamantes tienes ahora.", "Revisa los ingresos de abajo (valores de ejemplo, ajústalos a ti).", "En el planificador de tiradas marca los banners que quieres: ves al instante si te alcanza."],
        [["¿Cuántas tiradas necesito para un SP?", "Unas 101 de media, seguro como muy tarde en la tirada 140 (150 diamantes por tirada)."], ["¿La pity pasa al siguiente banner?", "Sí, la pity sigue contando en todos los banners SP y vuelve a empezar tras cada SP."]]],
      fr: ["Calcule quand tu auras assez de diamants pour ton objectif et planifie plusieurs bannières à la fois.",
        ["Indique combien de diamants tu as maintenant.", "Vérifie les revenus en dessous (valeurs d'exemple, adapte-les).", "Dans le planificateur de tirages, coche les bannières voulues : tu vois tout de suite si ça suffit."],
        [["Combien de tirages pour un SP ?", "Environ 101 en moyenne, garanti au plus tard au tirage 140 (150 diamants par tirage)."], ["La pity passe-t-elle à la bannière suivante ?", "Oui, la pity continue sur toutes les bannières SP et repart à zéro après chaque SP."]]],
      pt: ["Calcula quando você terá diamantes suficientes para sua meta e planeja vários banners de uma vez.",
        ["Digite quantos diamantes você tem agora.", "Confira as rendas abaixo (valores de exemplo, ajuste para você).", "No planejador de giros marque os banners que quer: você vê na hora se dá."],
        [["Quantos giros preciso para um SP?", "Cerca de 101 em média, garantido no giro 140 no máximo (150 diamantes por giro)."], ["A pity passa para o próximo banner?", "Sim, a pity continua contando em todos os banners SP e recomeça depois de cada SP."]]] },
    "wiki/gacha-calculator": {
      de: ["Zeigt die Chancen für SP-, UR- und SSR-Banner, mit Pity.", ["Karte wählen.", "Tickets, Diamanten und Pity prüfen: Was du nicht einträgst, kommt aus dem Diamanten-Rechner und dem Pull-Planer.", "Ablesen, wie wahrscheinlich du sie bekommst."],
        [["Was heißt 90 % sicher?", "Mit so vielen Zügen bekommen 9 von 10 Spielern die Karte."]]],
      en: ["Shows the odds for SP, UR and SSR banners, with pity.", ["Pick a card.", "Check tickets, diamonds and pity: what you don't enter comes from the diamond calculator and the pull planner.", "Read how likely you get it."],
        [["What does 90% sure mean?", "With that many pulls, 9 out of 10 players get the card."]]],
      es: ["Muestra las probabilidades de los banners SP, UR y SSR, con pity.", ["Elige una carta.", "Revisa tickets, diamantes y pity: lo que no indiques sale de la calculadora de diamantes y del planificador de tiradas.", "Lee qué tan probable es que la consigas."],
        [["¿Qué significa 90 % seguro?", "Con esas tiradas, 9 de cada 10 jugadores consiguen la carta."]]],
      fr: ["Montre les chances des bannières SP, UR et SSR, avec pity.", ["Choisis une carte.", "Vérifie tickets, diamants et pity : ce que tu n'indiques pas vient du calculateur de diamants et du planificateur de tirages.", "Lis la probabilité de l'obtenir."],
        [["Que veut dire sûr à 90 % ?", "Avec autant de tirages, 9 joueurs sur 10 obtiennent la carte."]]],
      pt: ["Mostra as chances dos banners SP, UR e SSR, com pity.", ["Escolha uma carta.", "Confira tickets, diamantes e pity: o que você não preencher vem da calculadora de diamantes e do planejador de giros.", "Veja a chance de conseguir."],
        [["O que significa 90 % de certeza?", "Com esses giros, 9 de cada 10 jogadores conseguem a carta."]]] },
    "wiki/events": {
      de: ["Alle Events mit Terminen und Belohnungen, für Global und Japan.", ["Oben Global oder Japan wählen.", "Auf ein Event tippen für alle Details.", "Japan ist etwa ein halbes Jahr voraus: so siehst du, was bei Global kommt."],
        [["Stimmen die Termine sicher?", "Termine aus den Spieldateien sind fest, „Prognose“ ist geschätzt."]]],
      en: ["Every event with dates and rewards, for Global and Japan.", ["Pick Global or Japan at the top.", "Tap an event for all details.", "Japan is about half a year ahead: that shows what is coming to Global."],
        [["Are the dates certain?", "Dates from the game files are fixed, “forecast” is an estimate."]]],
      es: ["Todos los eventos con fechas y recompensas, para Global y Japón.", ["Elige Global o Japón arriba.", "Toca un evento para ver todos los detalles.", "Japón va medio año por delante: así ves lo que llegará a Global."],
        [["¿Las fechas son seguras?", "Las fechas de los archivos del juego son fijas, “previsión” es una estimación."]]],
      fr: ["Tous les événements avec dates et récompenses, pour Global et le Japon.", ["Choisis Global ou Japon en haut.", "Touche un événement pour tous les détails.", "Le Japon a environ six mois d'avance : tu vois ce qui arrive sur Global."],
        [["Les dates sont-elles sûres ?", "Les dates des fichiers du jeu sont fixes, « prévision » est une estimation."]]],
      pt: ["Todos os eventos com datas e recompensas, para Global e Japão.", ["Escolha Global ou Japão em cima.", "Toque num evento para ver todos os detalhes.", "O Japão está meio ano à frente: assim você vê o que vem para o Global."],
        [["As datas são certas?", "As datas dos arquivos do jogo são fixas, “previsão” é uma estimativa."]]] },
    "wiki/exercising-questions": {
      de: ["Schlag die Exercising-Fragen nach und sieh, was jede Antwort bringt.", ["Frage oder Stichwort ins Suchfeld tippen.", "Bei jeder Antwort steht, was sie bringt.", "Für unterwegs: Exercising-Bot nebenan."], []],
      en: ["Look up Exercising questions and see what each answer gives.", ["Type the question or a keyword into the search.", "Each answer shows what it gives.", "On the go: Exercising bot next to it."], []],
      es: ["Busca las preguntas de Exercising y ve qué da cada respuesta.", ["Escribe la pregunta o una palabra en el buscador.", "En cada respuesta pone lo que da.", "Para el móvil: el Exercising bot al lado."], []],
      fr: ["Cherche les questions d'Exercising et vois ce que rapporte chaque réponse.", ["Tape la question ou un mot-clé dans la recherche.", "Chaque réponse indique ce qu'elle rapporte.", "En déplacement : l'Exercising bot juste à côté."], []],
      pt: ["Consulte as perguntas de Exercising e veja o que cada resposta dá.", ["Digite a pergunta ou uma palavra na busca.", "Cada resposta mostra o que dá.", "No celular: o Exercising bot ao lado."], []] },
    "cc/lineup": {
      de: ["Stell dein Club-Contest-Team auf und lass den Simulator viele Matches spielen.",
        ["Zuerst dein Konto aus dem Spiel holen: oben rechts mit Discord anmelden, dann das Spiel einmal über den HFH Client (PC, Menü Teams) starten. Deine Karten und Teams stehen danach unter „Mein Account“.", "Spieler aufs Feld setzen (ohne Client trägst du unter „Mein Account“ von Hand ein, welche du hast).", "Unten Coach und Bonds wählen.", "„Simulieren“ drücken: die Punktzahl zeigt, wie stark das Team ist. Höher ist besser."],
        [["Was ist das beste Team?", "Oben „Beste Teams“, oder „★ Beste Teams aus meinem Inventar“ für deine eigenen Spieler."], ["Global oder JP?", "Global ist unsere Spielversion. JP ist die japanische Version, etwa ein halbes Jahr voraus."], ["Was macht die Profi-Ansicht?", "Oben rechts in der Menüleiste „Pro (alles)“ wählen (am Handy unter ☰): zeigt alle Seiten, mehr Zahlen und Einstellungen. Unter ⚙️ Anpassen stellst du dir „Custom“ zusammen. Für den Anfang nicht nötig."]]],
      en: ["Set up your Club Contest team and let the simulator play many matches.",
        ["First bring in your game account: log in with Discord (top right), then start the game once through the HFH Client (PC, menu Teams). Your cards and teams then show up under “My account”.", "Put players on the court (without the client, tick the ones you own under “My account” by hand).", "Pick coach and bonds at the bottom.", "Press “Simulate”: the score shows how strong the team is. Higher is better."],
        [["What is the best team?", "“Best teams” at the top, or “★ Best teams from my inventory” for your own players."], ["Global or JP?", "Global is our game version. JP is the Japanese version, about half a year ahead."], ["What does Pro view do?", "Pick “Pro (all)” at the top right of the menu bar (on phones under ☰): every page, more numbers and settings. Build your own “Custom” view under ⚙️ Customize. Not needed to get started."]]],
      es: ["Arma tu equipo de Club Contest y deja que el simulador juegue muchos partidos.",
        ["Primero trae tu cuenta del juego: inicia sesión con Discord (arriba a la derecha) y abre el juego una vez con el HFH Client (PC, menú Teams). Tus cartas y equipos aparecen luego en “My account”.", "Pon jugadores en la cancha (sin el cliente, marca a mano en “My account” cuáles tienes).", "Abajo elige coach y Bonds.", "Pulsa “Simulate”: la puntuación muestra qué tan fuerte es el equipo. Más alto es mejor."],
        [["¿Cuál es el mejor equipo?", "Arriba “Best teams”, o “★ Best teams from my inventory” para tus propios jugadores."], ["¿Global o JP?", "Global es nuestra versión del juego. JP es la versión japonesa, medio año por delante."], ["¿Qué hace Pro view?", "Elige “Pro (all)” arriba a la derecha en la barra (en el móvil en ☰): todas las páginas, más números y ajustes. Tu propia vista “Custom” en ⚙️ Customize. No hace falta para empezar."]]],
      fr: ["Compose ton équipe de Club Contest et laisse le simulateur jouer beaucoup de matchs.",
        ["D'abord, récupère ton compte du jeu : connecte-toi avec Discord (en haut à droite), puis lance le jeu une fois via le HFH Client (PC, menu Teams). Tes cartes et équipes apparaissent ensuite sous « My account ».", "Place des joueurs sur le terrain (sans le client, coche à la main sous « My account » ceux que tu possèdes).", "En bas, choisis coach et Bonds.", "Appuie sur « Simulate » : le score montre la force de l'équipe. Plus haut, c'est mieux."],
        [["Quelle est la meilleure équipe ?", "En haut « Best teams », ou « ★ Best teams from my inventory » pour tes propres joueurs."], ["Global ou JP ?", "Global est notre version du jeu. JP est la version japonaise, environ six mois en avance."], ["À quoi sert Pro view ?", "Choisis « Pro (all) » en haut à droite de la barre (sur téléphone sous ☰) : toutes les pages, plus de chiffres et de réglages. Ta vue « Custom » dans ⚙️ Customize. Pas nécessaire pour débuter."]]],
      pt: ["Monte seu time de Club Contest e deixe o simulador jogar muitas partidas.",
        ["Primeiro traga sua conta do jogo: entre com Discord (em cima à direita) e abra o jogo uma vez pelo HFH Client (PC, menu Teams). Suas cartas e times aparecem depois em “My account”.", "Coloque jogadores na quadra (sem o cliente, marque à mão em “My account” quais você tem).", "Embaixo escolha coach e Bonds.", "Aperte “Simulate”: a pontuação mostra a força do time. Mais alto é melhor."],
        [["Qual é o melhor time?", "Em cima “Best teams”, ou “★ Best teams from my inventory” para os seus jogadores."], ["Global ou JP?", "Global é a nossa versão do jogo. JP é a versão japonesa, meio ano à frente."], ["O que faz o Pro view?", "Em cima à direita na barra, “Pro (all)” (no celular em ☰): mostra todas as páginas e mais números e ajustes. Não é preciso para começar."]]] },
    "cc/best-team": {
      de: ["Die stärksten Club-Contest-Teams, mit vielen Simulationen ausgerechnet.", ["Oben die Version wählen (Global, Bald in Global, JP).", "Team ansehen, mit „Warum?“ steht dabei, was es stark macht.", "Mit einem Klick in deine Aufstellung übernehmen."],
        [["Ich habe nicht alle Spieler. Was jetzt?", "Im Tab „Aufstellung“ gibt es „★ Beste Teams aus meinem Inventar“."]]],
      en: ["The strongest Club Contest teams, worked out with many simulations.", ["Pick the version at the top (Global, Soon in Global, JP).", "Look at a team, “Why?” explains what makes it strong.", "Take it over into your lineup with one click."],
        [["I don't own all players. Now what?", "In the “Lineup” tab there is “★ Best teams from my inventory”."]]],
      es: ["Los equipos de Club Contest más fuertes, calculados con muchas simulaciones.", ["Elige la versión arriba (Global, Soon in Global, JP).", "Mira un equipo, “Why?” explica qué lo hace fuerte.", "Pásalo a tu alineación con un clic."],
        [["No tengo todos los jugadores. ¿Y ahora?", "En la pestaña “Lineup” está “★ Best teams from my inventory”."]]],
      fr: ["Les équipes de Club Contest les plus fortes, calculées avec de nombreuses simulations.", ["Choisis la version en haut (Global, Soon in Global, JP).", "Regarde une équipe, « Why? » explique ce qui la rend forte.", "Reprends-la dans ton équipe en un clic."],
        [["Je n'ai pas tous les joueurs. Et maintenant ?", "Dans l'onglet « Lineup », il y a « ★ Best teams from my inventory »."]]],
      pt: ["Os times de Club Contest mais fortes, calculados com muitas simulações.", ["Escolha a versão em cima (Global, Soon in Global, JP).", "Veja um time, “Why?” explica o que o torna forte.", "Leve-o para sua escalação com um clique."],
        [["Não tenho todos os jogadores. E agora?", "Na aba “Lineup” existe “★ Best teams from my inventory”."]]] },
    "cc/inventory": {
      de: ["Trag ein, welche Spieler und Memories du im Spiel hast, damit der Simulator mit deinem Account rechnet.", ["Am schnellsten: mit Discord anmelden und das Spiel einmal über den HFH Client (PC) starten, dann kommt dein Konto von selbst.", "Von Hand: Spieler antippen, die du hast.", "Stufe (R-Level) wie im Spiel einstellen.", "Danach in der Aufstellung „★ Beste Teams aus meinem Inventar“."], []],
      en: ["Enter which players and memories you own so the simulator uses your account.", ["Fastest: log in with Discord and start the game once through the HFH Client (PC), then your account comes in by itself.", "By hand: tap the players you own.", "Set the level (R level) like in the game.", "Then use “★ Best teams from my inventory” in the lineup."], []],
      es: ["Indica qué jugadores y Memories tienes para que el simulador calcule con tu cuenta.", ["Lo más rápido: inicia sesión con Discord y abre el juego una vez con el HFH Client (PC); tu cuenta llega sola.", "A mano: toca los jugadores que tienes.", "Ajusta el nivel (R) como en el juego.", "Luego usa “★ Best teams from my inventory” en la alineación."], []],
      fr: ["Indique les joueurs et Memories que tu possèdes pour que le simulateur calcule avec ton compte.", ["Le plus rapide : connecte-toi avec Discord et lance le jeu une fois via le HFH Client (PC), ton compte arrive tout seul.", "À la main : touche les joueurs que tu as.", "Règle le niveau (R) comme dans le jeu.", "Ensuite, « ★ Best teams from my inventory » dans l'équipe."], []],
      pt: ["Informe quais jogadores e Memories você tem para o simulador calcular com a sua conta.", ["Mais rápido: entre com Discord e abra o jogo uma vez pelo HFH Client (PC); sua conta chega sozinha.", "À mão: toque nos jogadores que você tem.", "Ajuste o nível (R) como no jogo.", "Depois use “★ Best teams from my inventory” na escalação."], []] },
    "cc/ai-coach": {
      de: ["Der Team Coach prüft dein eigenes Club-Contest-Team Schritt für Schritt und sagt dir, was du verbessern kannst.",
        ["Schritt 1: deine sechs Stammspieler, Libero und Bank eintragen.", "Mit „Weiter“ durch die Schritte (Wechsel, Memories, Potentials, Coaches, Bonds).", "Am Ende zeigt die Analyse, was am meisten bringt."],
        [["Muss ich alle Schritte ausfüllen?", "Nein, nur Schritt 1 (das Team) ist nötig. Je mehr du einträgst, desto genauer wird der Rat."], ["Wo ist der Unterschied zu „Beste Teams“?", "„Beste Teams“ zeigt fertige Top-Teams. Der Coach arbeitet mit genau deinem Team."]]],
      en: ["The Team Coach checks your own Club Contest team step by step and tells you what to improve.",
        ["Step 1: enter your six starters, libero and bench.", "Use “Next” to go through the steps (subs, memories, potentials, coaches, bonds).", "At the end the analysis shows what helps most."],
        [["Do I have to fill in every step?", "No, only step 1 (the team) is needed. The more you enter, the more precise the advice."], ["How is this different from “Best teams”?", "“Best teams” shows finished top teams. The coach works with exactly your team."]]],
      es: ["El Team Coach revisa tu propio equipo de Club Contest paso a paso y te dice qué mejorar.",
        ["Paso 1: indica tus seis titulares, el libero y el banquillo.", "Con “Next” recorre los pasos (cambios, Memories, Potentials, coaches, Bonds).", "Al final el análisis muestra lo que más ayuda."],
        [["¿Tengo que rellenar todos los pasos?", "No, solo el paso 1 (el equipo). Cuanto más pongas, más preciso es el consejo."], ["¿En qué se diferencia de “Best teams”?", "“Best teams” muestra equipos top ya hechos. El coach trabaja con tu equipo exacto."]]],
      fr: ["Le Team Coach vérifie ta propre équipe de Club Contest étape par étape et te dit quoi améliorer.",
        ["Étape 1 : indique tes six titulaires, le libéro et le banc.", "Avec « Next », passe les étapes (remplacements, Memories, Potentials, coaches, Bonds).", "À la fin, l'analyse montre ce qui aide le plus."],
        [["Dois-je remplir toutes les étapes ?", "Non, seule l'étape 1 (l'équipe) est nécessaire. Plus tu remplis, plus le conseil est précis."], ["Quelle différence avec « Best teams » ?", "« Best teams » montre des équipes toutes faites. Le coach travaille avec ton équipe à toi."]]],
      pt: ["O Team Coach analisa o seu próprio time de Club Contest passo a passo e diz o que melhorar.",
        ["Passo 1: informe seus seis titulares, o líbero e o banco.", "Com “Next” passe pelos passos (trocas, Memories, Potentials, coaches, Bonds).", "No fim a análise mostra o que mais ajuda."],
        [["Preciso preencher todos os passos?", "Não, só o passo 1 (o time) é necessário. Quanto mais você preencher, mais preciso o conselho."], ["Qual a diferença para “Best teams”?", "“Best teams” mostra times top prontos. O coach trabalha com exatamente o seu time."]]] },
    "cc/tierlist": {
      de: ["Welche Spieler im Club Contest am meisten bringen, nach Simulator-Rechnung geordnet.",
        ["Oben Global oder JP wählen.", "Nach Seltenheit oder Position filtern.", "„Warum Rang S?“ aufklappen für die Begründung."],
        [["Was heißt der Stern ★?", "Fährt man mit der Maus darüber (oder tippt), steht dort die Erklärung zum Spieler."], ["Ist ein C-Spieler schlecht?", "Nicht unbedingt: in passenden Teams kann er trotzdem gut sein. Die Liste zeigt den Durchschnitt."]]],
      en: ["Which players help most in Club Contest, ranked by the simulator.",
        ["Pick Global or JP at the top.", "Filter by rarity or position.", "Open “Why rank S?” for the reasoning."],
        [["What does the star ★ mean?", "Hover over it (or tap) to see the note for that player."], ["Is a C player bad?", "Not always: in the right team he can still be good. The list shows the average."]]],
      es: ["Qué jugadores aportan más en Club Contest, ordenados según el simulador.",
        ["Elige Global o JP arriba.", "Filtra por rareza o posición.", "Abre “Why rank S?” para ver el motivo."],
        [["¿Qué significa la estrella ★?", "Pasa el ratón por encima (o tócala) para ver la nota del jugador."], ["¿Un jugador C es malo?", "No siempre: en el equipo adecuado puede ser bueno. La lista muestra la media."]]],
      fr: ["Quels joueurs apportent le plus en Club Contest, classés par le simulateur.",
        ["Choisis Global ou JP en haut.", "Filtre par rareté ou poste.", "Ouvre « Why rank S? » pour l'explication."],
        [["Que veut dire l'étoile ★ ?", "Passe la souris dessus (ou touche-la) pour voir la note sur ce joueur."], ["Un joueur C est-il mauvais ?", "Pas forcément : dans la bonne équipe, il peut être bon. La liste montre la moyenne."]]],
      pt: ["Quais jogadores mais ajudam no Club Contest, ordenados pelo simulador.",
        ["Escolha Global ou JP em cima.", "Filtre por raridade ou posição.", "Abra “Why rank S?” para ver o motivo."],
        [["O que significa a estrela ★?", "Passe o mouse (ou toque) para ver a nota sobre o jogador."], ["Um jogador C é ruim?", "Nem sempre: no time certo ele pode ser bom. A lista mostra a média."]]] },
    "peak/meta": {
      de: ["Peak Challenge ist der PvP-Modus. Hier siehst du, welche Teams am häufigsten gewinnen und welche Verteidigungen am besten halten.",
        ["Oben die Version wählen (Global, Bald in Global, Japan).", "Links stehen die stärksten Verteidigungen, rechts die stärksten Angriffe.", "„Als mein Team“ übernimmt die Aufstellung zum Ausprobieren."],
        [["Was heißt „71 % held“?", "Diese Verteidigung hat 71 % aller getesteten Angriffe abgewehrt."], ["Warum ist ein Team stark?", "Unter jedem Team: „Warum ist dieses Team stark?“ aufklappen."]]],
      en: ["Peak Challenge is the PvP mode. Here you see which teams win most often and which defenses hold best.",
        ["Pick the version at the top (Global, Soon in Global, Japan).", "Strongest defenses on the left, strongest attacks on the right.", "“As my team” takes over the lineup so you can try it."],
        [["What does “71% held” mean?", "This defense stopped 71% of all tested attacks."], ["Why is a team strong?", "Under each team, open “Why is this team strong?”."]]],
      es: ["Peak Challenge es el modo PvP. Aquí ves qué equipos ganan más y qué defensas aguantan mejor.",
        ["Elige la versión arriba (Global, Soon in Global, Japan).", "A la izquierda las defensas más fuertes, a la derecha los ataques más fuertes.", "“As my team” copia la alineación para que la pruebes."],
        [["¿Qué significa “71% held”?", "Esta defensa paró el 71 % de todos los ataques probados."], ["¿Por qué un equipo es fuerte?", "Debajo de cada equipo abre “Why is this team strong?”."]]],
      fr: ["Peak Challenge est le mode PvP. Ici tu vois quelles équipes gagnent le plus et quelles défenses tiennent le mieux.",
        ["Choisis la version en haut (Global, Soon in Global, Japan).", "À gauche les défenses les plus fortes, à droite les attaques les plus fortes.", "« As my team » reprend l'équipe pour que tu l'essaies."],
        [["Que veut dire « 71% held » ?", "Cette défense a stoppé 71 % de toutes les attaques testées."], ["Pourquoi une équipe est-elle forte ?", "Sous chaque équipe, ouvre « Why is this team strong? »."]]],
      pt: ["Peak Challenge é o modo PvP. Aqui você vê quais times vencem mais e quais defesas aguentam melhor.",
        ["Escolha a versão em cima (Global, Soon in Global, Japan).", "À esquerda as defesas mais fortes, à direita os ataques mais fortes.", "“As my team” copia a escalação para você testar."],
        [["O que significa “71% held”?", "Esta defesa parou 71 % de todos os ataques testados."], ["Por que um time é forte?", "Embaixo de cada time abra “Why is this team strong?”."]]] },
    "peak/lineup": {
      de: ["Stell ein Peak-Team auf und lass es gegen die stärksten Gegner spielen.", ["Spieler aufs Feld setzen.", "Gegner wählen oder gegen die Meta testen.", "Ergebnis ablesen: Gewinnchance in Prozent."], []],
      en: ["Set up a Peak team and play it against the strongest opponents.", ["Put players on the court.", "Pick an opponent or test against the meta.", "Read the result: win chance in percent."], []],
      es: ["Arma un equipo de Peak y hazlo jugar contra los rivales más fuertes.", ["Pon jugadores en la cancha.", "Elige un rival o prueba contra el meta.", "Lee el resultado: probabilidad de ganar en porcentaje."], []],
      fr: ["Compose une équipe Peak et fais-la jouer contre les adversaires les plus forts.", ["Place des joueurs sur le terrain.", "Choisis un adversaire ou teste contre le meta.", "Lis le résultat : chance de victoire en pourcentage."], []],
      pt: ["Monte um time de Peak e jogue contra os adversários mais fortes.", ["Coloque jogadores na quadra.", "Escolha um adversário ou teste contra o meta.", "Veja o resultado: chance de vitória em porcentagem."], []] },
    "peak/improve": {
      de: ["Sucht automatisch, welcher Spielertausch dein Peak-Team am meisten stärkt.",
        ["Zuerst unter „Aufstellung“ dein Team einstellen.", "Hier wählen, gegen wen getestet wird und welche Kandidaten (Meta-Teams oder dein Inventar).", "„Tausche testen“ drücken und warten: die besten Tausche stehen oben."],
        [["Warum dauert das so lange?", "Für jeden Kandidaten werden viele Matches gespielt. Bei vielen Kandidaten ein bis zwei Minuten."]]],
      en: ["Automatically finds which player swap makes your Peak team stronger.",
        ["First set your team under “Lineup”.", "Here, pick whom to test against and which candidates (meta teams or your inventory).", "Press “Test swaps” and wait: the best swaps are at the top."],
        [["Why does it take so long?", "Many matches are played for each candidate. With many candidates one to two minutes."]]],
      es: ["Busca automáticamente qué cambio de jugador refuerza más tu equipo de Peak.",
        ["Primero ajusta tu equipo en “Lineup”.", "Aquí elige contra quién probar y qué candidatos (equipos meta o tu inventario).", "Pulsa “Test swaps” y espera: los mejores cambios salen arriba."],
        [["¿Por qué tarda tanto?", "Se juegan muchos partidos por cada candidato. Con muchos candidatos, uno o dos minutos."]]],
      fr: ["Cherche automatiquement quel échange de joueur renforce le plus ton équipe Peak.",
        ["D'abord, règle ton équipe sous « Lineup ».", "Ici, choisis contre qui tester et quels candidats (équipes meta ou ton inventaire).", "Appuie sur « Test swaps » et attends : les meilleurs échanges sont en haut."],
        [["Pourquoi c'est si long ?", "Beaucoup de matchs sont joués pour chaque candidat. Avec beaucoup de candidats, une à deux minutes."]]],
      pt: ["Procura automaticamente qual troca de jogador mais fortalece seu time de Peak.",
        ["Primeiro ajuste seu time em “Lineup”.", "Aqui escolha contra quem testar e quais candidatos (times meta ou seu inventário).", "Aperte “Test swaps” e espere: as melhores trocas ficam em cima."],
        [["Por que demora tanto?", "Muitas partidas são jogadas para cada candidato. Com muitos candidatos, um a dois minutos."]]] },
    "peak/ai-coach": {
      de: ["Der Team Coach prüft dein Peak-Team für Angriff oder Verteidigung und sagt dir, was du ändern solltest.",
        ["Schritt 1: Angriff (mit bis zu 4 Wechseln) oder Verteidigung wählen und gegen wen getestet wird.", "Mit „Weiter“ Team, Wechsel, Memories, Potentials und Coaches eintragen.", "Am Ende zeigt die Analyse die wichtigsten Verbesserungen."],
        [["Angriff oder Verteidigung?", "Angriff = du forderst andere heraus. Verteidigung = dein gespeichertes Team, gegen das andere spielen (ohne Wechselplan)."]]],
      en: ["The Team Coach checks your Peak team for attack or defense and tells you what to change.",
        ["Step 1: pick attack (up to 4 subs) or defense and whom to test against.", "Use “Next” to enter team, subs, memories, potentials and coaches.", "At the end the analysis shows the most important improvements."],
        [["Attack or defense?", "Attack = you challenge others. Defense = your saved team that others play against (no sub plan)."]]],
      es: ["El Team Coach revisa tu equipo de Peak para ataque o defensa y te dice qué cambiar.",
        ["Paso 1: elige ataque (hasta 4 cambios) o defensa y contra quién probar.", "Con “Next” indica equipo, cambios, Memories, Potentials y coaches.", "Al final el análisis muestra las mejoras más importantes."],
        [["¿Ataque o defensa?", "Ataque = tú desafías a otros. Defensa = tu equipo guardado contra el que juegan otros (sin plan de cambios)."]]],
      fr: ["Le Team Coach vérifie ton équipe Peak en attaque ou en défense et te dit quoi changer.",
        ["Étape 1 : choisis attaque (jusqu'à 4 remplacements) ou défense, et contre qui tester.", "Avec « Next », indique équipe, remplacements, Memories, Potentials et coaches.", "À la fin, l'analyse montre les améliorations les plus importantes."],
        [["Attaque ou défense ?", "Attaque = tu défies les autres. Défense = ton équipe enregistrée contre laquelle les autres jouent (sans plan de remplacements)."]]],
      pt: ["O Team Coach analisa seu time de Peak para ataque ou defesa e diz o que mudar.",
        ["Passo 1: escolha ataque (até 4 trocas) ou defesa e contra quem testar.", "Com “Next” informe time, trocas, Memories, Potentials e coaches.", "No fim a análise mostra as melhorias mais importantes."],
        [["Ataque ou defesa?", "Ataque = você desafia os outros. Defesa = seu time salvo contra o qual os outros jogam (sem plano de trocas)."]]] },
    "peak/tierlist": {
      de: ["Welche Spieler in der Peak Challenge am meisten bringen, getrennt nach Angriff und Verteidigung.",
        ["Oben Angriff oder Verteidigung wählen.", "Nach Seltenheit, Position oder „nur Global“ filtern.", "„Warum Rang S?“ aufklappen für die Begründung."],
        [["Wie wird gerechnet?", "Jeder Spieler mit vollem Build (Lv 80, alle Skills max., eigene Memory). Unterschiede bis etwa 2 Prozentpunkte sind Messgenauigkeit."]]],
      en: ["Which players help most in Peak Challenge, split into attack and defense.",
        ["Pick attack or defense at the top.", "Filter by rarity, position or “Global only”.", "Open “Why rank S?” for the reasoning."],
        [["How is it calculated?", "Every player with a full build (Lv 80, all skills max, own memory). Differences up to about 2 percentage points are within measuring accuracy."]]],
      es: ["Qué jugadores aportan más en Peak Challenge, separados en ataque y defensa.",
        ["Elige ataque o defensa arriba.", "Filtra por rareza, posición o “Global only”.", "Abre “Why rank S?” para ver el motivo."],
        [["¿Cómo se calcula?", "Cada jugador con build completo (Lv 80, todos los skills al máximo, su propia Memory). Diferencias de hasta unos 2 puntos son margen de medida."]]],
      fr: ["Quels joueurs apportent le plus en Peak Challenge, séparés en attaque et défense.",
        ["Choisis attaque ou défense en haut.", "Filtre par rareté, poste ou « Global only ».", "Ouvre « Why rank S? » pour l'explication."],
        [["Comment est-ce calculé ?", "Chaque joueur avec un build complet (Lv 80, tous les skills au max, sa propre Memory). Des écarts jusqu'à environ 2 points sont dans la marge de mesure."]]],
      pt: ["Quais jogadores mais ajudam no Peak Challenge, separados em ataque e defesa.",
        ["Escolha ataque ou defesa em cima.", "Filtre por raridade, posição ou “Global only”.", "Abra “Why rank S?” para ver o motivo."],
        [["Como é calculado?", "Cada jogador com build completo (Lv 80, todos os skills no máximo, sua própria Memory). Diferenças de até uns 2 pontos estão na margem de medição."]]] } };
  const UI = { de: ["Kurz erklärt", "So geht's", "Häufige Fragen", "Frag den Bot", "Schließen", "Noch Fragen?", "Video dazu ansehen"], en: ["Quick guide", "How it works", "Common questions", "Ask the bot", "Close", "More questions?", "Watch the video"],
    es: ["Guía rápida", "Cómo funciona", "Preguntas frecuentes", "Pregunta al bot", "Cerrar", "¿Más preguntas?", "Ver el vídeo"], fr: ["En bref", "Comment ça marche", "Questions fréquentes", "Demande au bot", "Fermer", "D'autres questions ?", "Voir la vidéo"],
    pt: ["Guia rápido", "Como funciona", "Perguntas frequentes", "Pergunte ao bot", "Fechar", "Mais perguntas?", "Ver o vídeo"] };
  const lang = () => { const l = window.hfhHubLang ? window.hfhHubLang() : "en"; return UI[l] ? l : "en"; };
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const CSS = `.hfh-guide{margin:0 0 14px;padding:12px 16px 16px;border:1px solid var(--h-line);border-radius:var(--h-rad-l);background:var(--h-card);color:var(--h-text);font:400 var(--h-t-m)/1.5 var(--h-f-ui);box-shadow:var(--h-sh-card);position:relative;z-index:2;scroll-margin-top:12px}
.hfh-guide:focus{outline:none}
.hfh-guide .hd{display:flex;align-items:center;gap:10px;margin-bottom:6px}.hfh-guide .hd b{flex:1;color:var(--h-on);font:italic 800 var(--h-t-l)/1.2 var(--h-f-ui)}
.hfh-guide .b{display:grid;grid-template-columns:1fr 1fr;gap:8px 28px}
.hfh-guide h4{margin:4px 0;font:700 var(--h-t-xs)/1.4 var(--h-f-ui);letter-spacing:.06em;text-transform:uppercase;color:var(--h-sel)}
.hfh-guide ol{margin:0;padding-left:22px}.hfh-guide li{margin:4px 0}
.hfh-guide dl{margin:0}.hfh-guide dt{color:var(--h-on);font-weight:700;margin-top:6px}.hfh-guide dd{margin:0 0 2px;color:var(--h-text)}
.hfh-guide .h-btns{margin-top:12px}
@media (max-width:760px){.hfh-guide .b{grid-template-columns:1fr}}
body:not(.mode-adv) .ver-us:not(.on){display:none!important}`;
  // Seit 23.12.2026 überall erst nach Antippen von „So geht's“ im Seitenkopf (hub/pagehead.js). Vorher war der Kasten am PC auf jeder
  // Werkzeugseite aufgeklappt und schob den Inhalt weit nach unten; am Handy war er schon seit dem 22.12. zu.
  let openKey = "";
  function box(doc, key) {
    const g = G[key][lang()] || G[key].en, u = UI[lang()] || UI.en, d = doc.createElement("section"), S = window.HFHShell, p = S && S.page && S.page(), vid = !!(p && p.video);
    d.className = "hfh-guide"; d.dataset.key = key + "|" + lang() + "|" + vid; d.tabIndex = -1; d.setAttribute("aria-label", u[0]); d.setAttribute("data-noi18n", "");
    d.innerHTML = `<div class="hd"><b>${esc(g[0])}</b><button type="button" class="h-btn quiet s x">${u[4]} ✕</button></div>
      <div class="b"><div><h4>${u[1]}</h4><ol>${g[1].map((s) => `<li>${esc(s)}</li>`).join("")}</ol></div>
      <div>${g[2].length ? `<h4>${u[2]}</h4><dl>${g[2].map(([q, a]) => `<dt>${esc(q)}</dt><dd>${esc(a)}</dd>`).join("")}</dl>` : `<h4>${u[5]}</h4>`}
      <div class="h-btns">${vid ? `<button type="button" class="h-btn s vid">▶ ${u[6]}</button>` : ""}<button type="button" class="h-btn s bot">💬 ${u[3]}</button></div></div></div>`;
    d.addEventListener("click", (e) => {
      if (e.target.closest(".x")) { toggle(key); const b = doc.querySelector(".hub-how"); if (b) b.focus(); }
      else if (e.target.closest(".vid")) S.video();
      else if (e.target.closest(".bot")) { const c = document.querySelector(".chatbtn"); if (c) c.click(); }
    });
    d.addEventListener("keydown", (e) => { if (e.key === "Escape") d.querySelector(".x").click(); });
    return d;
  }
  function toggle(key) {
    openKey = openKey === key ? "" : key; tick();
    if (window.HFHHead) window.HFHHead.draw();
    if (!openKey) return;
    try { const d = document.querySelector("main iframe.on").contentDocument.querySelector(".hfh-guide"); if (d) d.focus({ preventScroll: true }); } catch (e) {}
  }
  function tick() {
    const [tab, page] = location.hash.slice(1).split("/");
    const f = document.querySelector('main iframe.on') || document.querySelector('main iframe[src^="' + tab + '/"]');
    let doc; try { doc = f && f.contentDocument; } catch (e) { return; }
    if (!doc || !doc.body) return;
    if (!doc.getElementById("hfh-guide-css")) { const st = doc.createElement("style"); st.id = "hfh-guide-css"; st.textContent = CSS; doc.head.appendChild(st); }
    const key = tab + "/" + (page || "");
    if (openKey && openKey !== key) openKey = "";   // andere Seite: wieder zu
    const S = window.HFHShell, p = S && S.page && S.page(), want = openKey ? key + "|" + lang() + "|" + !!(p && p.video) : "";
    let ok = false;
    doc.querySelectorAll(".hfh-guide").forEach((x) => { if (want && x.dataset.key === want) ok = true; else x.remove(); });
    if (!want || ok) return;
    const bar = doc.querySelector("header.hbar"); if (bar) bar.after(box(doc, key));
  }
  window.hfhGuide = { has: (k) => !!G[k], intro: (k) => G[k] ? (G[k][lang()] || G[k].en)[0] : "", isOpen: (k) => !!k && openKey === k, toggle };
  setInterval(tick, 700);
  addEventListener("hashchange", () => setTimeout(tick, 50));
})();
