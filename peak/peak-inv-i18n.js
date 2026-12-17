/* Peak Challenge – texts of the inventory (12.11.2026) in English, French, Spanish and Portuguese. The page's own language
 * tables live inside its i18n script; this file puts the inventory's texts in front of them: HFH.peakTr and HFH.peakI18n
 * first look here, then do what they did before. */
(function (root) {
'use strict';
const HFH = root.HFH; if (!HFH || !HFH.peakTr || !HFH.peakI18n) return;
const LI = {en: 0, fr: 1, es: 2, pt: 3};
const T = {
  "Alles, was du hier einträgst, gilt auch für den Team Coach.": ["Everything you enter here also counts for the Team Coach.", "Tout ce que tu saisis ici compte aussi pour le Team Coach.", "Todo lo que introduces aquí cuenta también para el Team Coach.", "Tudo o que você coloca aqui também vale para o Team Coach."],
  "Markier alle Charaktere, die du im Spiel hast. Der Team Coach probiert sie in deinem Team aus. Mit dem Zahnrad stellst du Level, Skills und Memory ein; ohne das rechnet er mit Lv 80 und vollen Skills.": ["Mark every character you own in the game. The Team Coach tries them in your team. The gear sets level, skills and memory; without that he counts Lv 80 and full skills.", "Coche tous les personnages que tu as dans le jeu. Le Team Coach les essaie dans ton équipe. La roue dentée règle niveau, skills et memory ; sinon il compte Nv 80 et toutes les skills.", "Marca todos los personajes que tienes en el juego. El Team Coach los prueba en tu equipo. El engranaje ajusta nivel, skills y memory; si no, cuenta Nv 80 y todas las skills.", "Marque todos os personagens que você tem no jogo. O Team Coach os testa no seu time. A engrenagem ajusta nível, skills e memory; sem isso ele conta Nv 80 e todas as skills."],
  "markiert, davon": ["marked,", "cochés, dont", "marcados,", "marcados,"],
  "eingestellt": ["of them set up", "réglés", "de ellos ajustados", "deles ajustados"],
  "Alle aus deinem Team markieren": ["Mark everyone from your team", "Cocher toute ton équipe", "Marcar a todo tu equipo", "Marcar todo o seu time"],
  "Alle Markierungen entfernen": ["Clear all marks", "Tout décocher", "Quitar todas las marcas", "Remover todas as marcas"],
  "Suche: Korai, Jazz, Receive …": ["Search: Korai, Jazz, Receive …", "Recherche : Korai, Jazz, Receive …", "Buscar: Korai, Jazz, Receive …", "Buscar: Korai, Jazz, Receive …"],
  "Nur markierte": ["Marked only", "Cochés seulement", "Solo marcados", "Só marcados"],
  "Tag entfernen": ["Remove tag", "Retirer le tag", "Quitar etiqueta", "Remover tag"],
  "Markiert": ["Marked", "Cochés", "Marcados", "Marcados"],
  "1 Spieler": ["1 player", "1 joueur", "1 jugador", "1 jogador"],
  "Simulationen": ["Simulations", "Simulations", "Simulaciones", "Simulações"],
  "Spielerauswahl": ["Player selection", "Sélection des joueurs", "Selección de jugadores", "Seleção de jogadores"],
  "Rotation": ["Rotation", "Rotation", "Rotación", "Rotação"],
  "Match-Einstellungen": ["Match settings", "Réglages du match", "Ajustes del partido", "Configurações da partida"],
  "Team Cheer": ["Team Cheer", "Team Cheer", "Team Cheer", "Team Cheer"],
  "Rotation: alle eine Position im Uhrzeigersinn weiter, der Libero bleibt": ["Rotation: everyone one position on clockwise, the libero stays", "Rotation : tous avancent d’un poste dans le sens horaire, le libéro reste", "Rotación: todos una posición en sentido horario, el líbero se queda", "Rotação: todos uma posição no sentido horário, o líbero fica"],
  "Alle eine Position weiter, der Libero bleibt": ["Everyone one position on, the libero stays", "Tous avancent d’un poste, le libéro reste", "Todos una posición más, el líbero se queda", "Todos uma posição adiante, o líbero fica"],
  "Noch keine Spieler auf dem Feld": ["No players on the court yet", "Pas encore de joueurs sur le terrain", "Aún no hay jugadores en la pista", "Ainda não há jogadores em quadra"],
  "Eingesetzte Cheers": ["Deployed cheers", "Cheers déployés", "Cheers desplegados", "Cheers posicionados"],
  "Bonus für alle 7 Spieler": ["Bonus for all 7 players", "Bonus pour les 7 joueurs", "Bonus para los 7 jugadores", "Bônus para os 7 jogadores"],
  "Die Cheers sind fest eingestellt: alle Cheers gesammelt und auf 6 Sternen, für beide Teams gleich.": ["The cheers are fixed: every cheer collected and at 6 stars, the same for both teams.", "Les cheers sont fixes : tous les cheers obtenus et à 6 étoiles, pareil pour les deux équipes.", "Los cheers son fijos: todos los cheers conseguidos y a 6 estrellas, igual para los dos equipos.", "Os cheers são fixos: todos os cheers obtidos e com 6 estrelas, igual para os dois times."],
  "Keine Cheers eingesetzt.": ["No cheers deployed.", "Aucun cheer déployé.", "No hay cheers desplegados.", "Nenhum cheer posicionado."],
  "Team Morale zu Beginn": ["Team Morale at kick-off", "Moral d’équipe au début", "Moral del equipo al inicio", "Moral do time no início"],
  "Mit „Meine Spieler (Inventar)“ testet sie nur Spieler, die du besitzt, mit ihren Werten aus dem Inventar.": ["With “My players (inventory)” it tests only players you own, with their values from the inventory.", "Avec « Mes joueurs (inventaire) », elle teste seulement les joueurs que tu possèdes, avec leurs valeurs de l’inventaire.", "Con «Mis jugadores (inventario)» prueba solo los jugadores que tienes, con sus valores del inventario.", "Com “Meus jogadores (inventário)” ela testa só os jogadores que você tem, com os valores do inventário."],
  "Inventar": ["Inventory", "Inventaire", "Inventario", "Inventário"],
  "Was du im Spiel besitzt: Spieler, Memories und Potentials. Dein Team im Match spielt mit diesen Werten, und „Verbessern“ kann nur deine Spieler testen.": ["What you own in the game: players, memories and potentials. Your team in the match plays with these values, and “Improve” can test only your players.", "Ce que tu possèdes dans le jeu : joueurs, memories et potentiels. Ton équipe joue le match avec ces valeurs, et « Améliorer » peut tester uniquement tes joueurs.", "Lo que tienes en el juego: jugadores, memories y potenciales. Tu equipo juega el partido con estos valores, y «Mejorar» puede probar solo tus jugadores.", "O que você tem no jogo: jogadores, memories e potenciais. Seu time joga a partida com esses valores, e “Melhorar” pode testar só os seus jogadores."],
  "Scan-Datei laden": ["Load scan file", "Charger le fichier de scan", "Cargar archivo de escaneo", "Carregar arquivo de scan"],
  "Dein Team übernehmen": ["Take your team", "Reprendre ton équipe", "Tomar tu equipo", "Pegar seu time"],
  "Inventar leeren": ["Empty inventory", "Vider l’inventaire", "Vaciar inventario", "Esvaziar inventário"],
  "Die Scan-Datei schreibt der HFH-Bot aus dem CC-Simulator („Speichern & Laden“ → HFH-Bot → „k“). „Dein Team übernehmen“ nimmt die Spieler deines Teams im Match mit ihren Werten und Potentials, z. B. nach „Export / Import“ aus dem CC-Simulator.": ["The scan file is written by the HFH-Bot from the CC-Simulator (“Save & load” → HFH-Bot → “k”). “Take your team” takes the players of your team in the match with their values and potentials, e.g. after “Export / Import” from the CC-Simulator.", "Le fichier de scan est écrit par le HFH-Bot du simulateur CC (« Enregistrer & charger » → HFH-Bot → « k »). « Reprendre ton équipe » prend les joueurs de ton équipe du match avec leurs valeurs et potentiels, p. ex. après « Export / Import » depuis le simulateur CC.", "El archivo de escaneo lo escribe el HFH-Bot del simulador CC («Guardar y cargar» → HFH-Bot → «k»). «Tomar tu equipo» toma los jugadores de tu equipo del partido con sus valores y potenciales, p. ej. tras «Export / Import» desde el simulador CC.", "O arquivo de scan é gerado pelo HFH-Bot do simulador CC (“Salvar e carregar” → HFH-Bot → “k”). “Pegar seu time” pega os jogadores do seu time na partida com seus valores e potenciais, por ex. após “Export / Import” do simulador CC."],
  "Spieler": ["Players", "Joueurs", "Jugadores", "Jogadores"],
  "Memories": ["Memories", "Memories", "Memories", "Memories"],
  "Potentials": ["Potentials", "Potentiels", "Potenciales", "Potenciais"],
  "Tipp auf eine Karte: Sie gehört dir oder nicht. Mit dem Zahnrad stellst du Level, Skills und Memory ein. Ohne Angabe spielt ein Spieler mit Lv 80 und vollen Skills.": ["Tap a card: it is yours or not. The gear sets level, skills and memory. Without them a player plays at Lv 80 with full skills.", "Touche une carte : elle est à toi ou non. La roue dentée règle niveau, skills et memory. Sans réglage, un joueur joue au Nv 80 avec tous ses skills.", "Toca una carta: es tuya o no. Con el engranaje ajustas nivel, skills y memory. Sin ajustes, un jugador juega a Nv 80 con todos los skills.", "Toque numa carta: ela é sua ou não. A engrenagem ajusta nível, skills e memory. Sem ajuste, o jogador joga no Nv 80 com skills completos."],
  "Spieler gehören dir": ["players are yours", "joueurs t’appartiennent", "jugadores son tuyos", "jogadores são seus"],
  "Alle abwählen": ["Deselect all", "Tout désélectionner", "Quitar todos", "Desmarcar todos"],
  "Charakter suchen": ["Search character", "Chercher un personnage", "Buscar personaje", "Buscar personagem"],
  "Nur meine": ["Only mine", "Seulement les miens", "Solo los míos", "Só os meus"],
  "Alle": ["All", "Tous", "Todos", "Todos"],
  "Charaktere": ["characters", "personnages", "personajes", "personagens"],
  "Keine Treffer.": ["No hits.", "Aucun résultat.", "Sin resultados.", "Nenhum resultado."],
  "Gehört mir": ["Mine", "À moi", "Mío", "Meu"],
  "Level": ["Level", "Niveau", "Nivel", "Nível"],
  "Resonance": ["Resonance", "Résonance", "Resonancia", "Ressonância"],
  "Memory": ["Memory", "Memory", "Memory", "Memory"],
  "Keine": ["None", "Aucune", "Ninguna", "Nenhuma"],
  "Keine eigene Memory für diese Position. Im Tab Memories markierst du, welche du hast.": ["No memory of yours for this position. Mark the ones you have in the Memories tab.", "Aucune memory à toi pour ce poste. Coche celles que tu as dans l’onglet Memories.", "Ninguna memory tuya para esta posición. Marca las que tienes en la pestaña Memories.", "Nenhuma memory sua para esta posição. Marque as que você tem na aba Memories."],
  "Er trägt keine Teile.": ["He wears no pieces.", "Il ne porte aucune pièce.", "No lleva piezas.", "Ele não usa peças."],
  "Zu den Potentials": ["To the potentials", "Vers les potentiels", "A los potenciales", "Para os potenciais"],
  "Fertig": ["Done", "Terminé", "Listo", "Pronto"],
  "Schließen": ["Close", "Fermer", "Cerrar", "Fechar"],
  "Tipp auf eine Memory: Sie gehört dir oder nicht. Die Sterne sind ihre Stufe (Tier 1 bis 5).": ["Tap a memory: it is yours or not. The stars are its tier (1 to 5).", "Touche une memory : elle est à toi ou non. Les étoiles sont son palier (1 à 5).", "Toca una memory: es tuya o no. Las estrellas son su nivel (1 a 5).", "Toque numa memory: ela é sua ou não. As estrelas são o nível (1 a 5)."],
  "Memories gehören dir": ["memories are yours", "memories t’appartiennent", "memories son tuyas", "memories são suas"],
  "Memory suchen": ["Search memory", "Chercher une memory", "Buscar memory", "Buscar memory"],
  "Stufe": ["Level", "Niveau", "Nivel", "Nível"],
  "Spieler suchen": ["Search player", "Chercher un joueur", "Buscar jugador", "Buscar jogador"],
  "Noch keine Spieler. Markier sie im Tab Spieler oder lade eine Scan-Datei.": ["No players yet. Mark them in the Players tab or load a scan file.", "Pas encore de joueurs. Coche-les dans l’onglet Joueurs ou charge un fichier de scan.", "Aún no hay jugadores. Márcalos en la pestaña Jugadores o carga un archivo de escaneo.", "Ainda sem jogadores. Marque-os na aba Jogadores ou carregue um arquivo de scan."],
  "im Team": ["in the team", "dans l’équipe", "en el equipo", "no time"],
  "Platz": ["Slot", "Emplacement", "Ranura", "Espaço"],
  "Keine Teile für diesen Filter.": ["No pieces for this filter.", "Aucune pièce pour ce filtre.", "No hay piezas para este filtro.", "Nenhuma peça para este filtro."],
  "Noch keine Potentials. Lade eine Scan-Datei, füg Screenshots ein oder leg Teile von Hand an.": ["No potentials yet. Load a scan file, paste screenshots or add pieces by hand.", "Pas encore de potentiels. Charge un fichier de scan, colle des captures ou ajoute des pièces à la main.", "Aún no hay potenciales. Carga un archivo de escaneo, pega capturas o añade piezas a mano.", "Ainda sem potenciais. Carregue um arquivo de scan, cole capturas ou adicione peças à mão."],
  "Mehr zeigen": ["Show more", "Afficher plus", "Mostrar más", "Mostrar mais"],
  "Screenshots der Teil-Fenster aus dem Spiel kannst du hier ablegen, mit Strg+V einfügen oder auswählen. Sie werden im Browser gelesen, nichts wird hochgeladen.": ["Drop, paste (Ctrl+V) or choose screenshots of the game’s piece windows here. They are read in the browser, nothing is uploaded.", "Dépose, colle (Ctrl+V) ou choisis ici des captures des fenêtres de pièce du jeu. Elles sont lues dans le navigateur, rien n’est envoyé.", "Suelta, pega (Ctrl+V) o elige aquí capturas de las ventanas de pieza del juego. Se leen en el navegador, no se sube nada.", "Solte, cole (Ctrl+V) ou escolha aqui capturas das janelas de peça do jogo. Elas são lidas no navegador, nada é enviado."],
  "Bilder einfügen": ["Add pictures", "Ajouter des images", "Añadir imágenes", "Adicionar imagens"],
  "Teil anlegen": ["Add piece", "Ajouter une pièce", "Añadir pieza", "Adicionar peça"],
  "Im Besitz": ["Owned", "Possédées", "En posesión", "Possuídas"],
  "Sortieren": ["Sort", "Trier", "Ordenar", "Ordenar"],
  "Stufe ↓": ["Level ↓", "Niveau ↓", "Nivel ↓", "Nível ↓"],
  "Stufe ↑": ["Level ↑", "Niveau ↑", "Nivel ↑", "Nível ↑"],
  "Neueste": ["Newest", "Plus récentes", "Más nuevas", "Mais novas"],
  "Filter": ["Filter", "Filtre", "Filtro", "Filtro"],
  "Voriger Spieler": ["Previous player", "Joueur précédent", "Jugador anterior", "Jogador anterior"],
  "Nächster Spieler": ["Next player", "Joueur suivant", "Siguiente jugador", "Próximo jogador"],
  "Er trägt keine Teile. Wähl unten ein Teil und „Ausrüsten“.": ["He wears no pieces. Pick a piece below and “Equip”.", "Il ne porte aucune pièce. Choisis une pièce ci-dessous et « Équiper ».", "No lleva piezas. Elige una pieza abajo y «Equipar».", "Ele não usa peças. Escolha uma peça abaixo e “Equipar”."],
  "Werte zusammen": ["Totals", "Totaux", "Totales", "Totais"],
  "Gelesene Bilder": ["Pictures read", "Images lues", "Imágenes leídas", "Imagens lidas"],
  "Verwerfen": ["Discard", "Rejeter", "Descartar", "Descartar"],
  "Gespeichert": ["Saved", "Enregistrée", "Guardada", "Salva"],
  "Zeigen": ["Show", "Afficher", "Mostrar", "Mostrar"],
  "Schon im Inventar": ["Already in the inventory", "Déjà dans l’inventaire", "Ya en el inventario", "Já no inventário"],
  "Trotzdem speichern": ["Save anyway", "Enregistrer quand même", "Guardar igualmente", "Salvar mesmo assim"],
  "Bitte prüfen": ["Please check", "À vérifier", "Por revisar", "Verificar"],
  "Prüfen": ["Check", "Vérifier", "Revisar", "Verificar"],
  "Kein Teil erkannt": ["No piece found", "Aucune pièce reconnue", "No se reconoció ninguna pieza", "Nenhuma peça reconhecida"],
  "Von Hand": ["By hand", "À la main", "A mano", "À mão"],
  "Liste leeren": ["Clear list", "Vider la liste", "Vaciar lista", "Limpar lista"],
  "Getragen": ["Worn", "Portée", "Equipada", "Equipada"],
  "gesperrt": ["locked", "verrouillée", "bloqueada", "bloqueada"],
  "Hauptwert": ["Main stat", "Stat principale", "Estadística principal", "Atributo principal"],
  "Nebenwerte": ["Substats", "Stats secondaires", "Estadísticas secundarias", "Atributos secundários"],
  "Set-Effekt": ["Set effect", "Effet de set", "Efecto de set", "Efeito de set"],
  "2 Teile": ["2 pieces", "2 pièces", "2 piezas", "2 peças"],
  "4 Teile": ["4 pieces", "4 pièces", "4 piezas", "4 peças"],
  "Dieses Teil löschen?": ["Delete this piece?", "Supprimer cette pièce ?", "¿Borrar esta pieza?", "Excluir esta peça?"],
  "Ja": ["Yes", "Oui", "Sí", "Sim"],
  "Nein": ["No", "Non", "No", "Não"],
  "Entsperren": ["Unlock", "Déverrouiller", "Desbloquear", "Desbloquear"],
  "Sperren": ["Lock", "Verrouiller", "Bloquear", "Bloquear"],
  "Bearbeiten": ["Edit", "Modifier", "Editar", "Editar"],
  "Gesperrte Teile kann man nicht löschen": ["Locked pieces cannot be deleted", "Les pièces verrouillées ne peuvent pas être supprimées", "Las piezas bloqueadas no se pueden borrar", "Peças bloqueadas não podem ser excluídas"],
  "Löschen": ["Delete", "Supprimer", "Borrar", "Excluir"],
  "Ablegen": ["Unequip", "Retirer", "Quitar", "Remover"],
  "Ausrüsten:": ["Equip:", "Équiper :", "Equipar:", "Equipar:"],
  "Trägt jetzt": ["Wears now", "Porte maintenant", "Lleva ahora", "Usa agora"],
  "Getragen von": ["Worn by", "Portée par", "Equipada por", "Equipada por"],
  "Im Inventar": ["In the inventory", "Dans l’inventaire", "En el inventario", "No inventário"],
  "Status": ["Status", "Statut", "Estado", "Status"],
  "Nicht gesperrt": ["Not locked", "Non verrouillées", "No bloqueadas", "Não bloqueadas"],
  "Gesperrt": ["Locked", "Verrouillées", "Bloqueadas", "Bloqueadas"],
  "Ort": ["Place", "Emplacement", "Lugar", "Local"],
  "Träger": ["Wearer", "Porteur", "Portador", "Portador"],
  "Egal": ["Anyone", "Peu importe", "Cualquiera", "Qualquer"],
  "Auswählen": ["Choose", "Choisir", "Elegir", "Escolher"],
  "Zurücksetzen": ["Reset", "Réinitialiser", "Restablecer", "Redefinir"],
  "OK": ["OK", "OK", "OK", "OK"],
  "Zurück": ["Back", "Retour", "Atrás", "Voltar"],
  "Teil bearbeiten": ["Edit piece", "Modifier la pièce", "Editar pieza", "Editar peça"],
  "Neues Teil": ["New piece", "Nouvelle pièce", "Nueva pieza", "Nova peça"],
  "kommt vom Set": ["comes from the set", "vient du set", "viene del set", "vem do set"],
  "fest auf diesem Platz": ["fixed on this slot", "fixe sur cet emplacement", "fija en esta ranura", "fixo neste espaço"],
  "Nebenwert": ["Substat", "Stat secondaire", "Estadística secundaria", "Atributo secundário"],
  "Ein Wurf weniger": ["One roll less", "Un jet de moins", "Una tirada menos", "Uma rolagem a menos"],
  "Ein Wurf mehr": ["One roll more", "Un jet de plus", "Una tirada más", "Uma rolagem a mais"],
  "Abbrechen": ["Cancel", "Annuler", "Cancelar", "Cancelar"],
  "Wähl zuerst ein Set.": ["Choose a set first.", "Choisis d’abord un set.", "Elige primero un set.", "Escolha um set primeiro."],
  "Nebenwert dazu": ["Add substat", "Ajouter une stat secondaire", "Añadir estadística secundaria", "Adicionar atributo secundário"],
  "Ein Teil startet mit 3 oder 4 Nebenwerten und bekommt auf +3, +6, +9 und +12 je einen Wurf dazu.": ["A piece starts with 3 or 4 substats and gets one more roll at +3, +6, +9 and +12.", "Une pièce commence avec 3 ou 4 stats secondaires et gagne un jet à +3, +6, +9 et +12.", "Una pieza empieza con 3 o 4 estadísticas secundarias y gana una tirada en +3, +6, +9 y +12.", "Uma peça começa com 3 ou 4 atributos secundários e ganha uma rolagem em +3, +6, +9 e +12."],
  "Teil speichern": ["Save piece", "Enregistrer la pièce", "Guardar pieza", "Salvar peça"],
  "Das Teil liegt jetzt im Inventar (anderer Platz).": ["The piece is in the inventory now (other slot).", "La pièce est maintenant dans l’inventaire (autre emplacement).", "La pieza está ahora en el inventario (otra ranura).", "A peça agora está no inventário (outro espaço)."],
  "Keine Bilder gefunden.": ["No pictures found.", "Aucune image trouvée.", "No se encontraron imágenes.", "Nenhuma imagem encontrada."],
  "Teile gespeichert": ["Pieces saved", "Pièces enregistrées", "Piezas guardadas", "Peças salvas"],
  "Scan geladen": ["Scan loaded", "Scan chargé", "Escaneo cargado", "Scan carregado"],
  "Übernommen": ["Taken over", "Repris", "Tomado", "Pego"],
  "Wirklich leeren?": ["Really empty it?", "Vraiment vider ?", "¿Vaciar de verdad?", "Esvaziar mesmo?"],
  "Inventar geleert.": ["Inventory emptied.", "Inventaire vidé.", "Inventario vaciado.", "Inventário esvaziado."],
  "Zurück ins Inventar": ["Back into the inventory", "Retour dans l’inventaire", "De vuelta al inventario", "De volta ao inventário"],
  "Vorher bei": ["Before on", "Avant chez", "Antes en", "Antes com"],
  "Abgelegt": ["Unequipped", "Retirée", "Quitada", "Removida"],
  "Entsperrt": ["Unlocked", "Déverrouillée", "Desbloqueada", "Desbloqueada"],
  "Teil gelöscht": ["Piece deleted", "Pièce supprimée", "Pieza borrada", "Peça excluída"],
  "Teil gespeichert": ["Piece saved", "Pièce enregistrée", "Pieza guardada", "Peça salva"],
  "Potentials im Inventar": ["potentials in the inventory", "potentiels dans l’inventaire", "potenciales en el inventario", "potenciais no inventário"],
  "Teile": ["pieces", "pièces", "piezas", "peças"],
  "NEU": ["NEW", "NOUV.", "NUEVO", "NOVO"],
  "Trag im Inventar ein, was du besitzt: Dann spielt dein Team mit deinen echten Werten.": ["Enter what you own in the inventory: then your team plays with your real values.", "Indique dans l’inventaire ce que tu possèdes : ton équipe joue alors avec tes vraies valeurs.", "Anota en el inventario lo que tienes: así tu equipo juega con tus valores reales.", "Registre no inventário o que você tem: assim seu time joga com seus valores reais."],
  "Spieler deines Teams sind in deinem Inventar.": ["players of your team are in your inventory.", "joueurs de ton équipe sont dans ton inventaire.", "jugadores de tu equipo están en tu inventario.", "jogadores do seu time estão no seu inventário."],
  "Werte aus dem Inventar": ["Values from the inventory", "Valeurs de l’inventaire", "Valores del inventario", "Valores do inventário"],
  "Deine Spieler (✓) spielen mit den Werten aus deinem Inventar.": ["Your players (✓) play with the values from your inventory.", "Tes joueurs (✓) jouent avec les valeurs de ton inventaire.", "Tus jugadores (✓) juegan con los valores de tu inventario.", "Seus jogadores (✓) jogam com os valores do seu inventário."],
  "Keine Spieler. Ändere den Filter oder trag Spieler im Inventar ein.": ["No players. Change the filter or enter players in the inventory.", "Aucun joueur. Change le filtre ou ajoute des joueurs dans l’inventaire.", "No hay jugadores. Cambia el filtro o añade jugadores en el inventario.", "Nenhum jogador. Mude o filtro ou registre jogadores no inventário."],
  "Kandidaten": ["Candidates", "Candidats", "Candidatos", "Candidatos"],
  "Spieler aus den Meta-Teams": ["Players from the meta teams", "Joueurs des équipes méta", "Jugadores de los equipos meta", "Jogadores dos times meta"],
  "Meine Spieler (Inventar)": ["My players (inventory)", "Mes joueurs (inventaire)", "Mis jugadores (inventario)", "Meus jogadores (inventário)"],
  "Werte aus dem Inventar übernommen": ["Values taken from the inventory", "Valeurs reprises de l’inventaire", "Valores tomados del inventario", "Valores pegos do inventário"],
  "Keine Scan-Datei des HFH-Bots": ["Not a scan file of the HFH-Bot", "Pas un fichier de scan du HFH-Bot", "No es un archivo de escaneo del HFH-Bot", "Não é um arquivo de scan do HFH-Bot"],
  "aus den Meta-Teams": ["from the meta teams", "des équipes méta", "de los equipos meta", "dos times meta"],
  "nur meine (Inventar)": ["only mine (inventory)", "seulement les miens (inventaire)", "solo los míos (inventario)", "só os meus (inventário)"],
  "Mit „nur meine (Inventar)“ probiert der Coach nur Spieler, die du besitzt, mit ihren Werten aus dem Inventar.": ["With “only mine (inventory)” the coach tries only players you own, with their values from the inventory.", "Avec « seulement les miens (inventaire) », le coach n’essaie que les joueurs que tu possèdes, avec leurs valeurs de l’inventaire.", "Con «solo los míos (inventario)» el coach prueba solo jugadores que tienes, con sus valores del inventario.", "Com “só os meus (inventário)” o coach testa só jogadores que você tem, com os valores do inventário."]
};
const P = [
  [/^(\d+) Spieler$/, ['$1 players', '$1 joueurs', '$1 jugadores', '$1 jogadores']],
  [/^Cheer: (\d) von 3$/, ['Cheer: $1 of 3', 'Cheer : $1 sur 3', 'Cheer: $1 de 3', 'Cheer: $1 de 3']],
  [/^Einstellen: (.+)$/, ['Set up: $1', 'Régler : $1', 'Ajustar: $1', 'Ajustar: $1']],
  [/^Potentials: (.+)$/, ['Potentials: $1', 'Potentiels : $1', 'Potenciales: $1', 'Potenciais: $1']],
  [/^Platz (I|II|III|IV|V|VI)(: .+)?$/, ['Slot $1$2', 'Emplacement $1$2', 'Ranura $1$2', 'Espaço $1$2']],
  [/^Entfernen: (.+)$/, ['Remove: $1', 'Retirer : $1', 'Quitar: $1', 'Remover: $1']],
  [/^Stufe (\d)$/, ['Level $1', 'Niveau $1', 'Nivel $1', 'Nível $1']],
  [/^Sortieren: (.+)$/, null]
];
function mine(t, lang) {
  const i = LI[lang]; if (i == null || !t) return null;
  const k = t.trim(); if (!k) return null;
  const lead = t.slice(0, t.indexOf(k)), tail = t.slice(t.indexOf(k) + k.length);
  if (T[k]) return lead + T[k][i] + tail;
  for (const [re, out] of P) {
    const m = k.match(re); if (!m) continue;
    if (!out) { const s = mine(m[1], lang); return lead + ['Sort', 'Trier', 'Ordenar', 'Ordenar'][i] + (lang === 'fr' ? ' : ' : ': ') + (s || m[1]) + tail; }
    return lead + k.replace(re, out[i]) + tail;
  }
  return null;
}
const oldTr = HFH.peakTr, oldI18n = HFH.peakI18n;
HFH.peakTr = (t, lang) => { const r = mine(t, lang); return r != null ? r : oldTr(t, lang); };
HFH.peakI18n = function (rootEl, lang) {
  if (rootEl && lang && lang !== 'de') {
    const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, {acceptNode: n => n.parentElement && n.parentElement.closest('[data-noi18n], script, style, pre, textarea') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT});
    const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const n of nodes) { const v = mine(n.nodeValue, lang); if (v != null && v !== n.nodeValue) n.nodeValue = v; }
    for (const el of rootEl.querySelectorAll('[aria-label], [title], [placeholder]')) {
      if (el.closest('[data-noi18n]')) continue;
      for (const a of ['aria-label', 'title', 'placeholder']) { const v = el.getAttribute(a); if (v) { const w = mine(v, lang); if (w != null && w !== v) el.setAttribute(a, w); } }
    }
  }
  return oldI18n.call(this, rootEl, lang);
};
})(typeof window !== 'undefined' ? window : globalThis);
