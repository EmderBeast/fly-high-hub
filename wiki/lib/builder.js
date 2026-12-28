/* HFH Tools – Team-Bereiche: Spieler, Memories, Coaches, Team Builder, Tier List.
   Funktionen nach dem Vorbild des HFH-Builders (hfh-builder.pages.dev), Look von HFH Tools.
   Daten: lib/hfh-data.js; beim Start der Startseite erst nur lib/hfh-kern.js, siehe voll(). Kleine Rechnungen (Werte, Memories, Coaches): lib/werte.js, aus dem Motor geholt (tools/wiki/leicht.cjs).
   Team-Wertung: der Motor des HFH CC-Simulators (lib/engine.js), lädt erst im erweiterten Modus, siehe motor().
   Spieltexte in 5 Sprachen: lib/tr-game.js (aus language.json der Spieldateien), beim Start der Startseite nur der Auszug lib/tr-kern-de.js usw. */
(function () {
  "use strict";
  const H = window.HFH;
  H.loadData(window.HFH_RAW);
  const D = H.DATA; let ganz = !window.HFH_KERN;   // ganz: die vollen Daten sind da
  let GTR = window.HFH_GTR || {}; // bei Englisch wird lib/tr-game.js erst beim Sprachwechsel geladen (siehe HFHLade.sprache in index.html)
  const L = () => { try { return S.lang || "de"; } catch (e) { return "de"; } };
  let bondMissOpen = false;   // Team Builder: „fehlt noch“-Bonds aufgeklappt? (bleibt über das Neuzeichnen)
  document.addEventListener("toggle", (e) => { if (e.target && e.target.classList && e.target.classList.contains("bondmiss")) bondMissOpen = e.target.open; }, true);
  const LOC = () => ({ de: "de-DE", en: "en-US", es: "es-ES", fr: "fr-FR", pt: "pt-BR" })[L()] || "en-US";
  const nf = (n) => Math.round(n).toLocaleString(LOC());
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem("hfhtools:" + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem("hfhtools:" + k, JSON.stringify(v)); } catch (e) {} }
  };

  /* ---------------------------------------------------------------- Texte */
  const U = {
    de: { team: "Team", tb: "Team Builder", pl: "Spieler", mem: "Memories", co: "Coaches", tl: "Tier List", adv: "Erweiterter Modus",
      pos: "Position", rar: "Seltenheit", spec: "Spezialität", school: "Schule", tag: "Skill-Tag", allTags: "Alle Skill-Tags", search: "Suchen …", all: "Alle", reset: "Zurücksetzen",
      shown: (n, t) => `${n} von ${t}`, skill: "Skill", res: "Resonanz", bonds: "Bonds", stats: "Werte", desc: "Beschreibung", total: "Gesamt", level: "Level", cd: (n) => `Abklingzeit: ${n} Netzüberquerungen`,
      depBonds: "Einsatz-Bonds", collBonds: "Sammlungs-Bonds", noBonds: "Keine Bonds.", stars: "Sterne", needs: "Braucht", tier: "Stufe",
      coachOv: "Coaches", coachRar: ["Selten", "Episch", "Legendär"], pa: "Positionsvorteile", paT: { r: "Mythisch", o: "Legendär", p: "Episch", b: "Selten" },
      court: "Spielfeld", libero: "Libero", bench: "Bank", coach: "Coach", pickCoach: "Coach wählen", noCoach: "Kein Coach", bank: "Spielerbank",
      tapHint: "Tippe ein Feld an und dann einen Spieler – oder zieh Spieler direkt aufs Feld.", specCount: "Spezialitäten auf dem Feld", schoolB: "Schul-Bonus", schoolNone: "Ab 4 Spielern derselben Schule auf dem Feld gibt es einen Bonus.",
      active: "aktiv", inactive: "fehlt noch", teams: "Team", newTeam: "Neu", rename: "Umbenennen", del: "Löschen", teamName: (n) => `Team ${n}`,
      share: "Teilen", copyCode: "Code kopieren", loadCode: "Code laden", copied: "Kopiert ✓", loaded: "Team geladen ✓", bad: "Code nicht lesbar", clear: "Leeren", shot: "📷 Team herunterladen", shotWait: "Bild wird erstellt …", shotOk: "Bild gespeichert ✓", shotBad: "Bild konnte nicht erstellt werden.", shotCopy: "📋 Bild kopieren", shotCopyTip: "Bild in die Zwischenablage kopieren und z. B. in Discord mit Strg+V einfügen", shotCopied: "Bild kopiert ✓ – mit Strg+V einfügen", shotNoCopy: "Kopieren geht in diesem Browser nicht – Bild wurde heruntergeladen",
      rating: "Team-Wertung", ratingOn: "Team-Wertung anzeigen", starters: "Spieler (Feld + Libero)", coachR: "Coach", cheer: "Cheer-Bonus", sum: "Gesamt",
      bondsR: "Bonds", ratingNote: "Wie im Spiel: Startspieler, Libero, Coach, Einsatz-Bonds, Schul-Bond und Cheer-Bonus. Die Bank zählt nicht. Der Peak-Simulator rechnet dazu alle Cheers mit 6 Sternen.",
      acc: "Account-Werte", collLv: "Sammlungs-Bonds (Stufe 0–5)", gallery: "Galerie-Wert (0–10000)", training: "Training zählt", cheerRb: "Cheer-Bonus (Wertung)",
      edit: "Bearbeiten", cfgOf: (n) => `Einstellungen: ${n}`, lv: "Level", st: "Sterne (auto)", s: (k) => "Skill " + k, memory: "Memory", noMem: "Kein Memory", memTier: "Memory-Stufe (I–V)", memLv: "Memory-Level",
      memFit: "Memory-Effekt zählt nur auf seiner Position", pot: "Potentiale", set4: "4er-Set", set2: "2er-Set", none: "–", addRow: "+ Wert", stat: "Wert", flat: "fest", pct: "%",
      cLv: "Coach-Level (1–15)", cRating: "Coach-Wertung (leer = schätzen)", pas: "Positionsvorteile", paPos: "Position", paVal: "Wert", est: "geschätzt", close: "Schließen",
      pickMem: "Memory wählen", parts: { hex: "6 Werte", bonus: "Bonus-%", skills: "Skills", set4: "4er-Set", mem: "Memory", train: "Training" }, player: "Spieler",
      tlHint: "Tippe einen Spieler an und dann eine Reihe – oder ziehe ihn hinein. Antippen im Pool legt ihn zurück.", tlPool: "Nicht eingeordnet", addTier: "+ Reihe",
      tlReset: "Alles zurücksetzen", tlImg: "Als Bild speichern", tlName: "Name", tlColor: "Farbe", tlSaved: "Gespeichert ✓", tlNoDl: "Speichern geht in dieser Ansicht nicht. Öffne die Seite direkt auf claude.ai.",
      ok: "OK", up: "Nach oben", down: "Nach unten", remove: "Entfernen", empty: "leer", wrongPos: "andere Position" },
    en: { team: "Team", tb: "Team Builder", pl: "Players", mem: "Memories", co: "Coaches", tl: "Tier List", adv: "Advanced mode",
      pos: "Position", rar: "Rarity", spec: "Specialty", school: "School", tag: "Skill tag", allTags: "All skill tags", search: "Search …", all: "All", reset: "Reset",
      shown: (n, t) => `${n} of ${t}`, skill: "Skill", res: "Resonance", bonds: "Bonds", stats: "Stats", desc: "Description", total: "Total", level: "Level", cd: (n) => `Cooldown: ${n} net crossings`,
      depBonds: "Deployment bonds", collBonds: "Collection bonds", noBonds: "No bonds.", stars: "Stars", needs: "Needs", tier: "Tier",
      coachOv: "Coaches", coachRar: ["Rare", "Epic", "Legendary"], pa: "Positional advantages", paT: { r: "Mythic", o: "Legendary", p: "Epic", b: "Rare" },
      court: "Court", libero: "Libero", bench: "Bench", coach: "Coach", pickCoach: "Pick a coach", noCoach: "No coach", bank: "Player bank",
      tapHint: "Tap a slot, then a player – or drag players straight onto the court.", specCount: "Specialties on court", schoolB: "School bonus", schoolNone: "4 or more players from the same school on court give a bonus.",
      active: "active", inactive: "missing", teams: "Team", newTeam: "New", rename: "Rename", del: "Delete", teamName: (n) => `Team ${n}`,
      share: "Share", copyCode: "Copy code", loadCode: "Load code", copied: "Copied ✓", loaded: "Team loaded ✓", bad: "Code not readable", clear: "Clear", shot: "📷 Download team", shotWait: "Making image …", shotOk: "Image saved ✓", shotBad: "Could not make the image.", shotCopy: "📋 Copy image", shotCopyTip: "Copy the image to the clipboard and paste it e.g. into Discord with Ctrl+V", shotCopied: "Image copied ✓ – paste with Ctrl+V", shotNoCopy: "This browser cannot copy images – the image was downloaded",
      rating: "Team rating", ratingOn: "Show team rating", starters: "Players (court + libero)", coachR: "Coach", cheer: "Cheer bonus", sum: "Total",
      bondsR: "Bonds", ratingNote: "Like the game: starters, libero, coach, deployment bonds, school bond and cheer bonus. The bench doesn't count. The Peak simulator adds all cheers at 6 stars.",
      acc: "Account values", collLv: "Collection bonds (level 0–5)", gallery: "Gallery value (0–10000)", training: "Training counts", cheerRb: "Cheer bonus (rating)",
      edit: "Edit", cfgOf: (n) => `Settings: ${n}`, lv: "Level", st: "Stars (auto)", s: (k) => "Skill " + k, memory: "Memory", noMem: "No memory", memTier: "Memory tier (I–V)", memLv: "Memory level",
      memFit: "The memory effect only counts on its own position", pot: "Potentials", set4: "4-set", set2: "2-set", none: "–", addRow: "+ Stat", stat: "Stat", flat: "flat", pct: "%",
      cLv: "Coach level (1–15)", cRating: "Coach rating (empty = estimate)", pas: "Positional advantages", paPos: "Position", paVal: "Value", est: "estimated", close: "Close",
      pickMem: "Pick a memory", parts: { hex: "6 stats", bonus: "Bonus %", skills: "Skills", set4: "4-set", mem: "Memory", train: "Training" }, player: "Player",
      tlHint: "Tap a player, then a row – or drag it in. Tapping in the pool puts it back.", tlPool: "Unranked", addTier: "+ Row",
      tlReset: "Reset everything", tlImg: "Save as image", tlName: "Name", tlColor: "Colour", tlSaved: "Saved ✓", tlNoDl: "Saving isn't available in this view. Open the page directly on claude.ai.",
      ok: "OK", up: "Move up", down: "Move down", remove: "Remove", empty: "empty", wrongPos: "other position" },
    es: { team: "Equipo", tb: "Creador de equipos", pl: "Jugadores", mem: "Recuerdos", co: "Entrenadores", tl: "Tier list", adv: "Modo avanzado",
      pos: "Posición", rar: "Rareza", spec: "Especialidad", school: "Escuela", tag: "Etiqueta de habilidad", allTags: "Todas las etiquetas", search: "Buscar …", all: "Todos", reset: "Restablecer",
      shown: (n, t) => `${n} de ${t}`, skill: "Habilidad", res: "Resonancia", bonds: "Vínculos", stats: "Atributos", desc: "Descripción", total: "Total", level: "Nivel", cd: (n) => `Enfriamiento: ${n} cruces de red`,
      depBonds: "Vínculos de alineación", collBonds: "Vínculos de colección", noBonds: "Sin vínculos.", stars: "Estrellas", needs: "Requiere", tier: "Nivel",
      coachOv: "Entrenadores", coachRar: ["Inusual", "Épico", "Legendario"], pa: "Ventajas posicionales", paT: { r: "Mítico", o: "Legendario", p: "Épico", b: "Inusual" },
      court: "Cancha", libero: "Líbero", bench: "Banco", coach: "Entrenador", pickCoach: "Elegir entrenador", noCoach: "Sin entrenador", bank: "Banco de jugadores",
      tapHint: "Toca una posición y luego un jugador, o arrastra jugadores a la cancha.", specCount: "Especialidades en la cancha", schoolB: "Bonus de escuela", schoolNone: "Con 4 o más jugadores de la misma escuela en la cancha hay un bonus.",
      active: "activo", inactive: "falta", teams: "Equipo", newTeam: "Nuevo", rename: "Renombrar", del: "Borrar", teamName: (n) => `Equipo ${n}`,
      share: "Compartir", copyCode: "Copiar código", loadCode: "Cargar código", copied: "Copiado ✓", loaded: "Equipo cargado ✓", bad: "Código no válido", clear: "Vaciar", shot: "📷 Descargar equipo", shotWait: "Creando imagen …", shotOk: "Imagen guardada ✓", shotBad: "No se pudo crear la imagen.", shotCopy: "📋 Copiar imagen", shotCopyTip: "Copiar la imagen al portapapeles y pegarla p. ej. en Discord con Ctrl+V", shotCopied: "Imagen copiada ✓ – pega con Ctrl+V", shotNoCopy: "Este navegador no puede copiar imágenes – se descargó la imagen",
      rating: "Clasificación del equipo", ratingOn: "Mostrar clasificación", starters: "Jugadores (cancha + líbero)", coachR: "Entrenador", cheer: "Bonus de hinchas", sum: "Total",
      bondsR: "Vínculos", ratingNote: "Como en el juego: titulares, líbero, entrenador, vínculos de alineación, vínculo de escuela y bonus de hinchas. El banco no cuenta. El simulador de Peak suma además todos los hinchas con 6 estrellas.",
      acc: "Valores de cuenta", collLv: "Vínculos de colección (nivel 0–5)", gallery: "Valor de galería (0–10000)", training: "Contar entrenamiento", cheerRb: "Bonus de hinchas (clasif.)",
      edit: "Editar", cfgOf: (n) => `Ajustes: ${n}`, lv: "Nivel", st: "Estrellas (auto)", s: (k) => "Habilidad " + k, memory: "Recuerdo", noMem: "Sin recuerdo", memTier: "Grado del recuerdo (I–V)", memLv: "Nivel del recuerdo",
      memFit: "El efecto del recuerdo solo cuenta en su posición", pot: "Potenciales", set4: "Set de 4", set2: "Set de 2", none: "–", addRow: "+ Atributo", stat: "Atributo", flat: "fijo", pct: "%",
      cLv: "Nivel del entrenador (1–15)", cRating: "Clasif. del entrenador (vacío = estimar)", pas: "Ventajas posicionales", paPos: "Posición", paVal: "Valor", est: "estimado", close: "Cerrar",
      pickMem: "Elegir recuerdo", parts: { hex: "6 atributos", bonus: "Bonus %", skills: "Habilidades", set4: "Set de 4", mem: "Recuerdo", train: "Entrenam." }, player: "Jugador",
      tlHint: "Toca un jugador y luego una fila, o arrástralo. Tocar en la reserva lo devuelve.", tlPool: "Sin clasificar", addTier: "+ Fila",
      tlReset: "Restablecer todo", tlImg: "Guardar como imagen", tlName: "Nombre", tlColor: "Color", tlSaved: "Guardado ✓", tlNoDl: "Guardar no funciona en esta vista. Abre la página directamente en claude.ai.",
      ok: "OK", up: "Subir", down: "Bajar", remove: "Quitar", empty: "vacío", wrongPos: "otra posición" },
    fr: { team: "Équipe", tb: "Créateur d'équipe", pl: "Joueurs", mem: "Souvenirs", co: "Entraîneurs", tl: "Tier list", adv: "Mode avancé",
      pos: "Poste", rar: "Rareté", spec: "Spécialité", school: "École", tag: "Tag de compétence", allTags: "Tous les tags", search: "Rechercher …", all: "Tous", reset: "Réinitialiser",
      shown: (n, t) => `${n} sur ${t}`, skill: "Compétence", res: "Résonance", bonds: "Liaisons", stats: "Stats", desc: "Description", total: "Total", level: "Niveau", cd: (n) => `Recharge : ${n} passages du filet`,
      depBonds: "Liaisons de composition", collBonds: "Liaisons de collection", noBonds: "Aucune liaison.", stars: "Étoiles", needs: "Requiert", tier: "Rang",
      coachOv: "Entraîneurs", coachRar: ["Rare", "Épique", "Légendaire"], pa: "Avantages positionnels", paT: { r: "Mythique", o: "Légendaire", p: "Épique", b: "Rare" },
      court: "Terrain", libero: "Libéro", bench: "Banc", coach: "Entraîneur", pickCoach: "Choisir un entraîneur", noCoach: "Aucun entraîneur", bank: "Réserve de joueurs",
      tapHint: "Touche une place, puis un joueur – ou fais glisser les joueurs sur le terrain.", specCount: "Spécialités sur le terrain", schoolB: "Bonus d'école", schoolNone: "4 joueurs ou plus de la même école sur le terrain donnent un bonus.",
      active: "actif", inactive: "manquant", teams: "Équipe", newTeam: "Nouvelle", rename: "Renommer", del: "Supprimer", teamName: (n) => `Équipe ${n}`,
      share: "Partager", copyCode: "Copier le code", loadCode: "Charger un code", copied: "Copié ✓", loaded: "Équipe chargée ✓", bad: "Code illisible", clear: "Vider", shot: "📷 Télécharger l'équipe", shotWait: "Création de l'image …", shotOk: "Image enregistrée ✓", shotBad: "Impossible de créer l'image.", shotCopy: "📋 Copier l'image", shotCopyTip: "Copier l'image dans le presse-papiers et la coller p. ex. dans Discord avec Ctrl+V", shotCopied: "Image copiée ✓ – coller avec Ctrl+V", shotNoCopy: "Ce navigateur ne peut pas copier d'images – l'image a été téléchargée",
      rating: "Note d'équipe", ratingOn: "Afficher la note", starters: "Joueurs (terrain + libéro)", coachR: "Entraîneur", cheer: "Bonus de supporters", sum: "Total",
      bondsR: "Liaisons", ratingNote: "Comme dans le jeu : titulaires, libéro, entraîneur, liaisons de composition, liaison d'école et bonus de supporters. Le banc ne compte pas. Le simulateur Peak ajoute tous les supporters à 6 étoiles.",
      acc: "Valeurs du compte", collLv: "Liaisons de collection (niveau 0–5)", gallery: "Valeur de galerie (0–10000)", training: "Compter l'entraînement", cheerRb: "Bonus de supporters (note)",
      edit: "Modifier", cfgOf: (n) => `Réglages : ${n}`, lv: "Niveau", st: "Étoiles (auto)", s: (k) => "Compétence " + k, memory: "Souvenir", noMem: "Aucun souvenir", memTier: "Rang du souvenir (I–V)", memLv: "Niveau du souvenir",
      memFit: "L'effet du souvenir ne compte qu'à son poste", pot: "Potentiels", set4: "Set de 4", set2: "Set de 2", none: "–", addRow: "+ Stat", stat: "Stat", flat: "fixe", pct: "%",
      cLv: "Niveau de l'entraîneur (1–15)", cRating: "Note de l'entraîneur (vide = estimer)", pas: "Avantages positionnels", paPos: "Poste", paVal: "Valeur", est: "estimé", close: "Fermer",
      pickMem: "Choisir un souvenir", parts: { hex: "6 stats", bonus: "Bonus %", skills: "Compétences", set4: "Set de 4", mem: "Souvenir", train: "Entraîn." }, player: "Joueur",
      tlHint: "Touche un joueur puis une rangée – ou fais-le glisser. Toucher dans la réserve le remet.", tlPool: "Non classés", addTier: "+ Rangée",
      tlReset: "Tout réinitialiser", tlImg: "Enregistrer en image", tlName: "Nom", tlColor: "Couleur", tlSaved: "Enregistré ✓", tlNoDl: "L'enregistrement ne marche pas dans cette vue. Ouvre la page directement sur claude.ai.",
      ok: "OK", up: "Monter", down: "Descendre", remove: "Retirer", empty: "vide", wrongPos: "autre poste" },
    pt: { team: "Time", tb: "Montador de time", pl: "Jogadores", mem: "Memórias", co: "Treinadores", tl: "Tier list", adv: "Modo avançado",
      pos: "Posição", rar: "Raridade", spec: "Especialidade", school: "Colégio", tag: "Tag de habilidade", allTags: "Todas as tags", search: "Buscar …", all: "Todos", reset: "Redefinir",
      shown: (n, t) => `${n} de ${t}`, skill: "Habilidade", res: "Ressonância", bonds: "Vínculos", stats: "Atributos", desc: "Descrição", total: "Total", level: "Nível", cd: (n) => `Recarga: ${n} travessias da rede`,
      depBonds: "Vínculos de escalação", collBonds: "Vínculos de coleção", noBonds: "Sem vínculos.", stars: "Estrelas", needs: "Requer", tier: "Grau",
      coachOv: "Treinadores", coachRar: ["Raro", "Épico", "Lendário"], pa: "Vantagens de posição", paT: { r: "Mítica", o: "Lendária", p: "Épica", b: "Rara" },
      court: "Quadra", libero: "Líbero", bench: "Banco", coach: "Treinador", pickCoach: "Escolher treinador", noCoach: "Sem treinador", bank: "Banco de jogadores",
      tapHint: "Toque numa posição e depois num jogador – ou arraste os jogadores para a quadra.", specCount: "Especialidades na quadra", schoolB: "Bônus de colégio", schoolNone: "4 ou mais jogadores do mesmo colégio na quadra dão um bônus.",
      active: "ativo", inactive: "falta", teams: "Time", newTeam: "Novo", rename: "Renomear", del: "Excluir", teamName: (n) => `Time ${n}`,
      share: "Compartilhar", copyCode: "Copiar código", loadCode: "Carregar código", copied: "Copiado ✓", loaded: "Time carregado ✓", bad: "Código ilegível", clear: "Limpar", shot: "📷 Baixar time", shotWait: "Criando imagem …", shotOk: "Imagem salva ✓", shotBad: "Não foi possível criar a imagem.", shotCopy: "📋 Copiar imagem", shotCopyTip: "Copiar a imagem para a área de transferência e colar p. ex. no Discord com Ctrl+V", shotCopied: "Imagem copiada ✓ – cole com Ctrl+V", shotNoCopy: "Este navegador não pode copiar imagens – a imagem foi baixada",
      rating: "Avaliação do time", ratingOn: "Mostrar avaliação", starters: "Jogadores (quadra + líbero)", coachR: "Treinador", cheer: "Bônus de torcida", sum: "Total",
      bondsR: "Vínculos", ratingNote: "Como no jogo: titulares, líbero, treinador, vínculos de escalação, vínculo de colégio e bônus de torcida. O banco não conta. O simulador de Peak soma ainda todas as torcidas com 6 estrelas.",
      acc: "Valores da conta", collLv: "Vínculos de coleção (nível 0–5)", gallery: "Valor da galeria (0–10000)", training: "Contar treino", cheerRb: "Bônus de torcida (avaliação)",
      edit: "Editar", cfgOf: (n) => `Ajustes: ${n}`, lv: "Nível", st: "Estrelas (auto)", s: (k) => "Habilidade " + k, memory: "Memória", noMem: "Sem memória", memTier: "Grau da memória (I–V)", memLv: "Nível da memória",
      memFit: "O efeito da memória só conta na posição dela", pot: "Potenciais", set4: "Set de 4", set2: "Set de 2", none: "–", addRow: "+ Atributo", stat: "Atributo", flat: "fixo", pct: "%",
      cLv: "Nível do treinador (1–15)", cRating: "Avaliação do treinador (vazio = estimar)", pas: "Vantagens de posição", paPos: "Posição", paVal: "Valor", est: "estimado", close: "Fechar",
      pickMem: "Escolher memória", parts: { hex: "6 atributos", bonus: "Bônus %", skills: "Habilidades", set4: "Set de 4", mem: "Memória", train: "Treino" }, player: "Jogador",
      tlHint: "Toque num jogador e depois numa fileira – ou arraste. Tocar na reserva devolve.", tlPool: "Sem classificação", addTier: "+ Fileira",
      tlReset: "Redefinir tudo", tlImg: "Salvar como imagem", tlName: "Nome", tlColor: "Cor", tlSaved: "Salvo ✓", tlNoDl: "Salvar não funciona nesta visualização. Abra a página direto no claude.ai.",
      ok: "OK", up: "Subir", down: "Descer", remove: "Remover", empty: "vazio", wrongPos: "outra posição" }
  };
  const u = () => U[L()] || U.en;
  // Only link to the protected guide. Manual setup and shared teams remain free.
  const recText = {
    de: ["Empfohlene Potentials", n => `Mit Discord anmelden und ${n} Punkte bei Help the Sim sammeln.`, "Zugang gesperrt.", "Zugang konnte nicht geprüft werden."],
    en: ["Recommended Potentials", n => `Sign in with Discord and earn ${n} Help the Sim points.`, "Access restricted.", "Could not verify access."],
    es: ["Potenciales recomendados", n => `Inicia sesión con Discord y consigue ${n} puntos en Help the Sim.`, "Acceso restringido.", "No se pudo comprobar el acceso."],
    fr: ["Potentiels recommandés", n => `Connecte-toi avec Discord et gagne ${n} points dans Help the Sim.`, "Accès restreint.", "Vérification impossible."],
    pt: ["Potenciais recomendados", n => `Entre com o Discord e ganhe ${n} pontos no Help the Sim.`, "Acesso restrito.", "Não foi possível verificar o acesso."]
  };
  async function recommendations(el, id) {
    const [label, unlock, restricted, offline] = recText[L()] || recText.en;
    let state;
    try {
      const r = await fetch("/api/client/access", { cache: "no-store", credentials: "same-origin" });
      if (r.ok) state = await r.json();
    } catch { /* Leave the manual editor available. */ }
    if (!el.isConnected) return;
    const can = key => state?.active === false || (state?.features?.["hub." + key] ?? state?.open) === true;
    const links = ["cc", "peak"].filter(k => can("pot") && can(k));
    if (links.length) {
      el.innerHTML = esc(label) + " " + links.map(k => `<a class="btn small" target="_top" href="/#${k}/potentials/${+id}">${k === "cc" ? "CC" : "Peak"} ›</a>`).join(" ");
    } else {
      const why = !Number.isSafeInteger(state?.goal) ? offline : state.open || state.denied?.includes("hub.pot") ? restricted : unlock(state.goal);
      el.innerHTML = `<button class="btn small" type="button" disabled style="filter:grayscale(1);opacity:.7">🔒 ${esc(label)}</button> <small>${esc(why)}</small>`;
    }
  }

  // Positionen, Spezialitäten, Werte: Begriffe aus den Spieldateien
  const POSN = {
    de: { WS: "Außenangreifer", MB: "Mittelblocker", S: "Zuspieler", OP: "Diagonalspieler", Li: "Libero" },
    en: { WS: "Wing Spiker", MB: "Middle Blocker", S: "Setter", OP: "Opposite Hitter", Li: "Libero" },
    es: { WS: "Rematador lateral", MB: "Bloqueador central", S: "Colocador", OP: "Opuesto", Li: "Líbero" },
    fr: { WS: "Attaquant extérieur", MB: "Contreur central", S: "Passeur", OP: "Pointu", Li: "Libéro" },
    pt: { WS: "Ponta", MB: "Central", S: "Levantador", OP: "Oposto", Li: "Líbero" }
  };
  const STN = {
    de: { Serve: "Aufschlag", Block: "Block", Set: "Zuspiel", Quick: "Schnellangriff", Power: "Kraftangriff", Save: "Retten", Receive: "Annahme", Awareness: "Wahrnehmung", Reflex: "Reflex", Strength: "Stärke", Spirit: "Geist", AtkTech: "Angriffstechnik", DefTech: "Abwehrtechnik" },
    en: { Serve: "Serve", Block: "Block", Set: "Set", Quick: "Quick Attack", Power: "Power Attack", Save: "Save", Receive: "Receive", Awareness: "Awareness", Reflex: "Reflex", Strength: "Strength", Spirit: "Spirit", AtkTech: "ATK Technique", DefTech: "DEF Technique" },
    es: { Serve: "Saque", Block: "Bloqueo", Set: "Colocación", Quick: "Ataque rápido", Power: "Ataque poderoso", Save: "Salvada", Receive: "Recepción", Awareness: "Percepción", Reflex: "Reflejos", Strength: "Fuerza", Spirit: "Espíritu", AtkTech: "Técnica de ataque", DefTech: "Técnica de defensa" },
    fr: { Serve: "Service", Block: "Contre", Set: "Passe", Quick: "Attaque rapide", Power: "Attaque puissante", Save: "Sauvetage", Receive: "Réception", Awareness: "Conscience", Reflex: "Réflexe", Strength: "Force", Spirit: "Esprit", AtkTech: "Technique d'attaque", DefTech: "Technique de défense" },
    pt: { Serve: "Saque", Block: "Bloqueio", Set: "Levantamento", Quick: "Ataque Rápido", Power: "Ataque Potente", Save: "Defesa", Receive: "Recepção", Awareness: "Percepção", Reflex: "Reflexo", Strength: "Força", Spirit: "Empenho", AtkTech: "Técnica de ataque", DefTech: "Técnica de defesa" }
  };
  const posN = (p) => (POSN[L()] || POSN.en)[p] || p;
  const stN = (k) => (STN[L()] || STN.en)[k] || k;
  const specN = (t) => stN(t);
  const POS = ["WS", "MB", "S", "OP", "Li"], RAR = ["SP", "UR", "SSR", "SR", "R", "N"], SPEC = ["Block", "Power", "Quick", "Receive", "Serve", "Set"];
  const SCHOOLS = [...new Set(D.characters.map((c) => c.school))];

  // Spieltext übersetzen (Englisch ist die Grundlage)
  const tr = (s) => { const e = GTR[s]; if (e === undefined && GTR === window.HFH_GTR_KERN) HFH_KERN.fehlt = HFH_KERN.fehlt || "Text: " + s; return e && e[L()]; };   // nicht im Auszug: HFHLade holt die ganze Datei
  const gt = (s) => { if (s == null) return ""; if (L() === "en") return s; return tr(s) || s; };
  function cName(c) {
    const n = c.name, t = L() !== "en" && tr(n);
    if (t) return t;
    const m = /^(.*) \(([^()]+)\)$/.exec(n);
    if (!m) return gt(n);
    return gt(m[1]) + " (" + gt(m[2]) + ")";
  }
  const nameParts = (c) => { const n = cName(c), m = /^(.*?) \((.+)\)$/.exec(n); return m ? [m[1], m[2]] : [n, ""]; };
  // 04.12.2026 (Tab „Formel“): Begriffe der Spieltexte in der Farbe ihres Teils der Formel. Wert einer Aktion =
  // (Grundwert × Skill-% + Extra-Kraft) × Krit (1,5 + Stärke/Geist, Chance aus Wahrnehmung/Reflex) × (1 + Technik) × 2 × Konter × Spezialität.
  // fx-stat Grundwert, fx-pow Skill-Stärke/Extra-Kraft, fx-chc Krit-Chance, fx-crt Krit-Stärke, fx-tec Technik, fx-res Moral/Ausdauer/Abklingzeit.
  // Je Sprache die Wörter der übersetzten Spieltexte (tr-game.js); längere Begriffe zuerst.
  const FX_TERMS = {
    en: { stat: ["Power ATK", "Power Attack", "Quick ATK", "Quick Attack", "Basic Stats?", "(?:Serve|Block|Set|Receive|Save|Power|Quick) stats?", "Power/Quick ATK"],
      pow: ["power"], chc: ["Awareness", "Reflex", "Critical(?:ly)?", "critical(?:ly)?", "exceptional(?:ly)?", "PERFECT"], crt: ["Strength", "Spirit"],
      tec: ["ATK Technique", "DEF Technique", "Attack Technique", "Defense Technique", "Technique"], res: ["Team Morale Awakening", "Team Morale", "Morale", "Stamina", "cooldowns?", "Cooldowns?"] },
    de: { stat: ["Kraftangriff(?:s|-?[Ww]erte?s?)?", "Schnellangriff(?:s|-?[Ww]erte?s?)?", "Grundwerte?n?", "[\\p{L}]+-?[Ww]erte?s?"], pow: ["[\\p{L}]*[Kk]raft(?!-Typ)"],
      chc: ["Wahrnehmung", "Reflexe?", "[Kk]ritische?[nrms]?", "kritisch", "PERFEKTE?N?", "PERFECT", "außergewöhnliche?[nrms]?", "außergewöhnlich"], crt: ["Stärke", "Kampfgeist", "Geist"],
      tec: ["Angriffstechnik", "Abwehrtechnik", "ANG?riff-Technik", "ABW-Technik", "Technik"], res: ["Teammoralschub", "Teammoral", "Moral", "Ausdauer", "Abklingzeite?n?"] },
    es: { stat: ["ATQ poderoso", "ATQ rápido", "ataque poderoso", "ataque rápido", "atributos? básicos?", "atributos?(?: de)? (?:Saque|Bloqueo|Colocación|Pase|Recepción|Recuperación|Salvada)"],
      pow: ["poder"], chc: ["percepción", "reflejos?", "crític[oa]s?", "PERFECT[OA]S?"], crt: ["fuerza", "espíritu"],
      tec: ["Técnica (?:ofensiva|defensiva|de ATQ|DEF)", "técnica (?:ofensiva|defensiva|de ATQ|DEF)", "[Tt]écnica"], res: ["Despertar de la moral del equipo", "moral(?: del equipo)?", "resistencia", "recarga"] },
    fr: { stat: ["ATQ puissante", "ATQ rapide", "attaque puissante", "attaque rapide", "stat(?:istique)?s? de base", "stat(?:istique)?s? (?:de |d')(?:service|contre|passe|réception|sauvetage|attaque (?:puissante|rapide))"],
      pow: ["puissance"], chc: ["conscience", "réflexes?", "critiques?", "PARFAITE?S?"], crt: ["force", "esprit"],
      tec: ["technique (?:offensive|défensive|d'ATQ|de DÉF)", "[Tt]echnique"], res: ["moral d'équipe", "moral", "endurance", "recharge"] },
    pt: { stat: ["ATQ Potente", "ATQ Rápido", "Ataque Potente", "Ataque Rápido", "atributos? básicos?", "atributos?(?: de)? (?:Saque|Bloqueio|Levantamento|Passe|Recepção|Defesa)"],
      pow: ["poder", "potência"], chc: ["Percepção", "Reflexos?", "crític[oa]s?", "PERFEIT[OA]S?", "Superior(?:es)?(?! (?:a|ao|à|que)(?![\\p{L}]))", "excepciona(?:l|is)"], crt: ["Força", "Empenho", "Espírito"],
      tec: ["[Tt]écnica de (?:ATQ|DEF|ataque|defesa)", "[Tt]écnica"], res: ["Despertar da Moral", "Moral(?: do time)?", "vigor", "recarga"] }
  };
  const FX_RE = {};
  const fxRe = (l) => {
    if (FX_RE[l]) return FX_RE[l];
    const T = FX_TERMS[l] || FX_TERMS.en, parts = [];
    for (const [cat, list] of Object.entries(T)) for (const s of list) parts.push([cat, s]);
    // längere Muster zuerst; ein Treffer je Stelle, die Kategorie aus der Gruppe
    parts.sort((a, b) => b[1].length - a[1].length);
    const cats = parts.map((p) => p[0]);
    const re = new RegExp("(^|[^\\p{L}])(?:" + parts.map((p) => "(" + p[1].replace(/\((?!\?)/g, "(?:") + ")").join("|") + ")(?![\\p{L}])", (l === "en" ? "" : "i") + "gu");
    return (FX_RE[l] = { re, cats });
  };
  const fxOn = () => { try { return localStorage.getItem("hfhwiki:fx") === "1"; } catch (e) { return false; } };
  const fxColor = (h, lang) => {
    if (!fxOn()) return h;
    const { re, cats } = fxRe(lang || L());
    return h.replace(re, (m, vor, ...g) => { const i = g.findIndex((x, k) => k < cats.length && x != null); return i < 0 ? m : `${vor}<span class="fx fx-${cats[i]}">${m.slice(vor.length)}</span>`; });   // vor: das Zeichen davor
  };
  // {0} … mit den Werten der gewählten Stufe füllen
  function fill(desc, params, idx) {
    const t = gt(desc);
    // nicht übersetzte Texte bleiben Englisch: dann die englischen Begriffe färben
    return fxColor(esc(t), t === desc ? "en" : L()).replace(/\{(\d+)\}/g, (_, i) => {
      const p = params && params[+i]; if (p == null) return "?";
      const parts = String(p).split("/"); return '<span class="v">' + esc(parts[Math.min(idx, parts.length - 1)]) + "</span>";
    }).replace(/\\n/g, "\n");
  }
  const maxLv = (params) => Math.max(1, ...(params || []).map((p) => String(p).split("/").length));
  const img = { head: (id) => "img/head/" + id + ".webp", photo: (id) => "img/photo/" + id + ".webp", mem: (id) => "img/mem/" + id + ".webp", coach: (id) => "img/coach/" + id + ".webp" };
  // Halbbilder liegen als Dateien in img/half/ und werden erst geladen, wenn sie gezeigt werden. Spieler ohne Halbbild (neue Karten) nehmen das Foto, damit es keinen 404 gibt.
  const HALF_IDS = new Set("1101 1102 1103 1104 1105 1106 1107 1108 1109 1110 1111 1112 1131 1133 1134 1135 1136 1139 1140 1141 1142 1201 1202 1203 1204 1206 1207 1212 1213 1216 1231 1234 1246 1301 1302 1303 1304 1305 1306 1307 1309 1311 1312 1331 1333 1335 1341 1401 1403 1404 1405 1409 1410 1412 1501 1502 1503 1506 1507 1508 1511 1512 1513 1527 1533 1536 1537 1557 1601 1603 1604 1605 1608 1610 1612 1614 1702 1703 1704 1705 1707 1711 1712 2001 2021 2201 2202 2203 2204 2205 2207 2211 2301 2510 2513 2605 2606 2701 2702 2704 2705 2707 2710 2711 2713 2714 2715 3101 3102 3103 3104 3105 3106 3201 3202 3203 3205 3206 3210 3212 5001 5003 5004 5005 5101 5102 5103 5104 5201 5202 5203 5204 5205 5206 5301 5302 5303 5304 5305 5306 5401 5402 5501 5502 5503 5504 5505 5506 5507 5601 5602 5603 5701 5702 5801 5802 5901 5902 5903 6001 6002 6101 6102".split(" "));
  img.half = (id) => (window.HFH_HALF && HFH_HALF[id]) || (HALF_IDS.has(String(id)) ? "img/half/" + id + ".webp" : img.photo(id));
  // Team Builder: echte Aufstellungsbilder wie im Spiel (teamplayerlihui.ab, NewPlayerHalfBody, ungeschnitten 234x358, 13.12.2026)
  const LINEUP_IDS = new Set("1101 1102 1103 1104 1105 1106 1107 1108 1109 1110 1111 1112 1131 1133 1134 1135 1136 1139 1140 1141 1142 1201 1202 1203 1204 1206 1207 1212 1213 1216 1231 1234 1246 1301 1302 1303 1304 1305 1306 1307 1309 1311 1312 1331 1333 1335 1341 1401 1403 1404 1405 1409 1410 1412 1501 1502 1503 1506 1507 1508 1511 1512 1513 1527 1533 1536 1537 1557 1601 1603 1604 1605 1608 1610 1612 1614 1702 1703 1704 1705 1707 1711 1712 2001 2021 2201 2202 2203 2204 2205 2207 2211 2301 2510 2513 2605 2606 2701 2702 2704 2705 2707 2710 2711 2713 2714 2715 3101 3102 3103 3104 3105 3106 3201 3202 3203 3205 3206 3210 3212 5001 5003 5004 5005 5101 5102 5103 5104 5201 5202 5203 5204 5205 5206 5301 5302 5303 5304 5305 5306 5401 5402 5501 5502 5503 5504 5505 5506 5507 5601 5602 5603 5604 5605 5701 5702 5703 5704 5801 5802 5901 5902 5903 6001 6002 6101 6102".split(" "));
  img.lineup = (id) => LINEUP_IDS.has(String(id)) ? "img/lineup/" + id + ".webp" : img.half(id);
  const ui = (n) => (window.HFH_UI && HFH_UI[n]) || "img/ui/" + n + ".webp";
  const SPEC_IC = { Block: "block", Power: "power", Quick: "quick", Receive: "receive", Serve: "serve", Set: "set" };
  const orb = (r, cls) => `<img class="${cls || "orb"}" src="${ui("orb_" + r)}" alt="${r}" title="${r}">`;
  const posIc = (p, cls) => `<img class="${cls || "posic"}" src="${ui("ic_" + p)}" alt="${p}" title="${esc(posN(p))}">`;
  const specIc = (sp, cls) => SPEC_IC[sp] ? `<img class="${cls || "specic"}" src="${ui("ic_" + SPEC_IC[sp])}" alt="" title="${esc(specN(sp))}">` : "";
  const headImg = (c, cls) => `<img class="${cls || "head"} r-${c.rarity}" src="${img.head(c.id)}" alt="" loading="lazy" style="--rc:var(--rc)">`;
  // Kopfbild wie im HFH-Builder: Seltenheits-Hintergrund, Kopf, Positions-Symbol, Name
  const headCard = (c, attrs, extra) => `<button type="button" class="hc2" ${attrs} title="${esc(cName(c))}"><img class="hc-bg" src="${ui("head_" + c.rarity)}" alt="" draggable="false"><img class="hc-img" src="${img.head(c.id)}" alt="" loading="lazy" draggable="false">${posIc(c.pos, "hc-pos")}<span class="hc-spec">${c.specialty.map((sp) => specIc(sp, "hc-sp")).join("")}</span><span class="hc-name">${esc(nameParts(c)[0])}</span>${extra || ""}</button>`;
  const HALF_XY = {"1101":["0","10%"],"1103":["0.5%","7.5%"],"1104":["0","4%"],"1105":["0","10%"],"1109":["4%","-1%"],"1110":["0","7.5%"],"1139":["5%","-2%"],"1201":["-3%","0.5%"],"1204":["0","7.5%"],"1216":["-1%","-2%"],"1231":["7.5%","0"],"1301":["0.25%","5%"],"1303":["0","7.5%"],"1311":["6%","0"],"1503":["0","7.5%"],"1527":["7.5%","0"],"1601":["-1%","5%"],"1603":["0","5%"],"1604":["0","3.5%"],"1605":["0.5%","2.5%"],"1608":["0.5%","7.5%"],"1610":["5%","3%"],"1614":["0","5%"],"1702":["7.5%","0"],"1704":["0.5%","5%"],"1707":["0","7.5%"],"1711":["0","7.5%"],"2201":["0","5%"],"2510":["0","8%"],"2513":["0%","0"],"2605":["0%","7.5%"],"2606":["0","-1.5%"],"2701":["-1%","10%"],"2704":["0","5%"],"2705":["0","7.5%"],"2707":["0.4%","0"],"5001":["1%","3%"],"5003":["-2.5%","5%"],"5004":["0","8%"],"5005":["0","8%"],"5101":["0.5%","2%"],"5102":["1.5%","3%"],"5103":["0","5%"],"5104":["0","5%"],"5201":["0%","8%"],"5202":["0","5%"],"5203":["0","5%"],"5205":["0","3%"],"5206":["0","5%"],"5301":["0%","5%"],"5302":["0","5%"],"5304":["0","3%"],"5305":["0","3%"],"5306":["0","3%"],"5401":["0","5%"],"5402":["0","5%"],"5501":["0","4%"],"5502":["0","3%"],"5503":["0","5%"],"5504":["0","4%"],"5505":["0","2.5%"],"5506":["0","2.5%"],"5507":["0","2.5%"],"5601":["0","5%"],"5602":["0","4%"],"5603":["0","4%"],"5701":["0","5%"],"5702":["0","5%"],"5801":["0","5%"],"5802":["0","8%"],"5901":["-5%","8%"],"5902":["0","8%"],"5903":["0","5%"],"6001":["0","5%"],"6002":["0","5%"],"6101":["0","3%"],"6102":["0","3%"]};
  const charBy = (id) => D.charById[id];

  /* ---------------------------------------------------------------- Dialog */
  const modal = document.createElement("div");
  modal.className = "hbm"; modal.hidden = true;
  modal.innerHTML = '<div class="box" role="dialog" aria-modal="true"><button type="button" class="x" aria-label="×">×</button><div class="mb"></div></div>';
  document.body.appendChild(modal);
  let modalRender = null;
  function openModal(fn) { modalRender = fn; fn($(".mb", modal)); modal.hidden = false; $(".x", modal).setAttribute("aria-label", u().close); }
  function closeModal() { modal.hidden = true; modalRender = null; }
  modal.addEventListener("click", (e) => { if (e.target === modal || e.target.closest(".x")) closeModal(); });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !modal.hidden) closeModal(); });

  /* ---------------------------------------------------------------- Filter-Leiste */
  function chipRow(label, key, vals, cur, fmt) {
    return `<div class="frow"><span class="lbl">${esc(label)}</span><div class="chips">` +
      vals.map((v) => `<button type="button" class="chip${cur.includes(v) ? " on" : ""}" data-f="${key}" data-v="${esc(v)}">${esc(fmt ? fmt(v) : v)}</button>`).join("") + "</div></div>";
  }
  function toggleIn(arr, v) { const i = arr.indexOf(v); if (i < 0) arr.push(v); else arr.splice(i, 1); }
  function matchChar(c, f) {
    if (f.pos.length && !f.pos.includes(c.pos)) return false;
    if (f.rar.length && !f.rar.includes(c.rarity)) return false;
    if (f.spec && f.spec.length && !f.spec.some((s) => c.specialty.includes(s))) return false;
    if (f.school && f.school.length && !f.school.includes(c.school)) return false;
    if (f.tag && !Object.values(c.skills).some((s) => (s.tags || []).includes(f.tag))) return false;
    if (f.q) { const q = f.q.toLowerCase(); if (!(c.name.toLowerCase().includes(q) || cName(c).toLowerCase().includes(q)) && !skillHit(c, f.q)) return false; }
    return true;
  }
  // Volltext der Fähigkeiten je Spieler (Name, Beschreibung mit Werten der höchsten Stufe, Tags) in der gewählten Sprache
  const SKTXT = {};
  const plain = (desc, params) => gt(desc).replace(/\{(\d+)\}/g, (_, i) => { const p = params && params[+i]; return p == null ? "" : String(p).split("/").pop(); }).replace(/\\n/g, " ");
  function skillTexts(c) {
    const k = L() + ":" + c.id; if (SKTXT[k]) return SKTXT[k];
    const out = [];
    for (const key of ["S1", "S2", "S3", "S4", "R2", "R4"]) { const sk = c.skills[key]; if (!sk) continue;
      out.push([key, gt(sk.name || ""), (gt(sk.name || "") + " " + plain(sk.desc, sk.params) + " " + (sk.tags || []).map((g) => gt(g)).join(" ")).toLowerCase()]); }
    for (const b of (c.bonds || []).map((x) => D.bondById[x]).filter(Boolean)) out.push(["dep", gt(b.name), (gt(b.name) + " " + plain(b.desc, b.params)).toLowerCase()]);
    return (SKTXT[k] = out);
  }
  // alle Wörter der Suche müssen in derselben Fähigkeit vorkommen; gibt [Abschnitt, Name] der ersten passenden zurück
  function skillHit(c, q) {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean); if (!words.length || words.join("").length < 2) return null;
    for (const [key, name, txt] of skillTexts(c)) if (words.every((w) => txt.includes(w))) return [key, name];
    return null;
  }
  const order = (a, b) => RAR.indexOf(a.rarity) - RAR.indexOf(b.rarity) || b.id - a.id;
  // Grundliste hfh-builder; Charaktere mit Banner-Datum neu nach Erscheinen (erst Global, dann nur-JP), siehe lib/relorder.js
  const BORDER = ((l) => (window.hfhRelOrder ? window.hfhRelOrder(l) : l))([5001,5003,5101,5102,5201,5202,5203,5301,5302,5401,5402,5501,5502,5503,5504,5601,5602,5603,5701,5702,5801,5802,5004,5005,5901,5902,5903,5103,5104,5204,5205,5206,5303,5304,5305,5306,6001,6002,5505,5506,5507,6101,6102,5604,5605,5703,5704,2301,1601,1301,1201,1704,2707,2711,2605,2606,2510,2513,1109,1110,1139,1101,1103,1104,1105,1111,1605,1608,1610,1603,1604,1614,1231,1204,1216,1305,1331,1303,1311,1507,1506,1527,1503,1705,1707,1711,1702,2201,2701,2710,2704,2715,2705,1140,1131,1102,1133,1134,1135,1141,1112,1106,1234,1202,1203,1206,1207,1212,1213,1246,1335,1333,1341,1304,1302,1306,1307,1309,1537,1536,1557,1501,1502,1533,1512,1612,1703,2203,2204,2702,3202,1142,1136,1107,1108,1312,1513,1508,1511,1712,2202,2207,2205,2211,2713,2714,1404,1401,1403,1405,1409,1410,1412,2001,2021,3101,3205,3206,3106,3105,3103,3104,3102,3201,3210,3203,3212]);
  const bIdx = (id) => { const i = BORDER.indexOf(id); return i < 0 ? 9999 : i; };
  const charSort = () => D.characters.slice().sort((a, b) => bIdx(a.id) - bIdx(b.id) || order(a, b));
  const CHARS = charSort();
  const alleTags = () => [...new Set(D.characters.flatMap((c) => Object.values(c.skills).flatMap((s) => s.tags || [])))].filter((t) => !["Passive", "Active", "Ultimate"].includes(t)).sort();
  let TAGS = ganz ? alleTags() : [];

  /* ================================================================ Spieler */
  const FP = store.get("fPlayers", { pos: [], rar: [], spec: [], school: [], tag: "", q: "" });
  function renderPlayers() {
    const root = $("#tab-players"); if (!root) return; if (later(root, renderPlayers)) return;
    const t = u(), list = CHARS.filter((c) => matchChar(c, FP));
    root.innerHTML = `<div class="panel filters">` +
      chipRow(t.pos, "pos", POS, FP.pos, posN) + chipRow(t.rar, "rar", RAR, FP.rar) + chipRow(t.spec, "spec", SPEC, FP.spec, specN) + chipRow(t.school, "school", SCHOOLS, FP.school) +
      `<div class="frow"><span class="lbl">${t.tag}</span><select class="fselect" data-f="tag" aria-label="${t.tag}"><option value="">${t.allTags}</option>${TAGS.map((g) => `<option${FP.tag === g ? " selected" : ""} value="${esc(g)}">${esc(gt(g))}</option>`).join("")}</select>
        <input class="fsearch" type="search" data-f="q" value="${esc(FP.q)}" aria-label="${t.search}" placeholder="${({ de: "Name oder Text aus einer Fähigkeit …", en: "Name or text from a skill …", es: "Nombre o texto de una habilidad …", fr: "Nom ou texte d\u2019une compétence …", pt: "Nome ou texto de uma habilidade …" })[L()] || t.search}"><button type="button" class="btn small" data-reset>${t.reset}</button><span class="count">${t.shown(list.length, CHARS.length)}</span></div></div>
      <div class="grid-cards">${list.map((c) => { const [n, v] = nameParts(c); const nameHit = !FP.q || c.name.toLowerCase().includes(FP.q.toLowerCase()) || cName(c).toLowerCase().includes(FP.q.toLowerCase()), hit = nameHit ? null : skillHit(c, FP.q);
        return `<button type="button" class="pcard3${hit ? " has-hit" : ""}" data-char="${c.id}"${hit ? ` data-jump="${hit[0]}" title="${esc(hit[1])}"` : ""}>${hit ? `<span class="pc-hit">${esc(hit[1])}</span>` : ""}
        <img class="pc-bg" src="${ui("card_" + c.rarity)}" alt="" draggable="false"><img class="pc-img" src="${img.photo(c.id)}" alt="" loading="lazy" draggable="false">
        <span class="pc-spec">${c.specialty.map((sp) => specIc(sp, "pc-sp")).join("")}</span>${posIc(c.pos, "pc-pos")}<span class="pc-name">${esc(n)}${v ? `<small>(${esc(v)})</small>` : ""}</span></button>`; }).join("")}</div>`;
  }
  function bindFilters(root, F, key, rerender) {
    root.addEventListener("click", (e) => {
      const ch = e.target.closest("[data-f][data-v]");
      if (ch && root.contains(ch)) { toggleIn(F[ch.dataset.f], ch.dataset.v); store.set(key, F); rerender(); return; }
      if (e.target.closest("[data-reset]")) { for (const k of Object.keys(F)) F[k] = Array.isArray(F[k]) ? [] : ""; store.set(key, F); rerender(); }
    });
    root.addEventListener("change", (e) => { const s = e.target.closest("select[data-f]"); if (s) { F[s.dataset.f] = s.value; store.set(key, F); rerender(); } });
    root.addEventListener("input", (e) => {
      const s = e.target.closest("input[data-f]"); if (!s) return;
      F[s.dataset.f] = s.value; store.set(key, F);
      const pos = s.selectionStart; rerender(); const n = root.querySelector('input[data-f="' + s.dataset.f + '"]'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (er) {} }
    });
  }

  function playerModal(id, tab0) {
    const c = charBy(id); if (!c) return;
    let tab = tab0 || "S1", lvIdx = {}, statLv = 80;
    openModal(function draw(mb) {
      const t = u(), [n, v] = nameParts(c);
      const tabs = ["S1", "S2", "S3", "S4"].filter((k) => c.skills[k]).map((k, i) => [k, t.skill + " " + (i + 1)]);
      if (c.skills.R2 || c.skills.R4) tabs.push(["RES", t.res]);
      tabs.push(["BONDS", t.bonds], ["STATS", t.stats]);
      let body = "";
      if (/^S\d$/.test(tab)) {
        const s = c.skills[tab], mx = maxLv(s.params), cur = lvIdx[tab] != null ? lvIdx[tab] : mx - 1;
        body = `<div class="skh"><b>${esc(gt(s.name || ""))}</b>${(s.tags || []).map((g) => `<span class="tag t-${esc(g)}">${esc(gt(g))}</span>`).join("")}
          <span class="lvls">${Array.from({ length: mx }, (_, i) => `<button type="button" class="${i === cur ? "on" : ""}" data-lv="${i}">${i + 1}</button>`).join("")}</span></div>
          ${s.cd ? `<p class="hint2">${t.cd(s.cd)}</p>` : ""}<div class="desc">${fill(s.desc, s.params, cur)}</div>`;
      } else if (tab === "RES") {
        body = ["R2", "R4"].filter((k) => c.skills[k]).map((k) => `<div class="bond"><div class="skh"><b>${t.res} ${k.slice(1)}</b></div><div class="desc">${fill(c.skills[k].desc, c.skills[k].params, 0)}</div></div>`).join("");
      } else if (tab === "BONDS") {
        const dep = (c.bonds || []).map((b) => D.bondById[b]).filter(Boolean);
        const coll = (D.collections || []).filter((x) => x.chars && x.chars[c.id] != null);
        body = `<h3 class="sec">${t.depBonds}</h3>` + (dep.length ? dep.map((b) => `<div class="bond"><b>${esc(gt(b.name))}</b>
            <div class="heads">${b.chars.map((i) => charBy(i)).filter(Boolean).map((x) => `<img class="head r-${x.rarity}" src="${img.head(x.id)}" title="${esc(cName(x))}" alt="">`).join("")}</div>
            <div class="desc">${fill(b.desc, b.params, maxLv(b.params) - 1)}</div></div>`).join("") : `<p class="hint2">${t.noBonds}</p>`) +
          `<h3 class="sec">${t.collBonds}</h3>` + (coll.length ? coll.map((b) => `<div class="bond"><b>${esc((b.name && (b.name[L()] || b.name.en)) || b.id)}</b>
            <div class="heads">${Object.keys(b.chars).map((i) => charBy(+i)).filter(Boolean).map((x) => `<img class="head r-${x.rarity}" src="${img.head(x.id)}" title="${esc(cName(x))} – ${esc(stN(b.chars[x.id]))}" alt="">`).join("")}</div>
            <div class="hint2">${esc(stN(b.chars[c.id]))} +${D.collLevels.flat[5]} / +${D.collLevels.pct[5]} %</div></div>`).join("") : `<p class="hint2">${t.noBonds}</p>`);
      } else {
        const b = H.baseStats(c.id, statLv) || {}, keys = ["Serve", "Block", "Set", "Quick", "Power", "Save", "Receive"], tot = keys.reduce((a, k) => a + (b[k] || 0), 0);
        body = `<div class="slider"><b>${t.level} ${statLv}</b><input type="range" min="1" max="80" value="${statLv}" data-slv></div>` +
          `<p class="hint2">${t.total}: <b>${nf(tot)}</b></p>` + radar(keys.map((k) => [stN(k), b[k] || 0]));
      }
      mb.innerHTML = `<h2>${esc(n)}</h2><div class="sub">${orb(c.rarity, "orb-s")}<span class="tag tagic">${posIc(c.pos, "ti")}${esc(posN(c.pos))}</span><span class="tag">${esc(c.school)}</span>${v ? `<span>${esc(v)}</span>` : ""}${c.specialty.map((s) => `<span class="tag tagic">${specIc(s, "ti")}${esc(specN(s))}</span>`).join("")}</div>
        <div class="split"><img class="art" src="${img.photo(c.id)}" alt=""><div><div class="tabs2">${tabs.map(([k, l]) => `<button type="button" data-tab2="${k}" class="${k === tab ? "on" : ""}">${esc(l)}</button>`).join("")}</div>${body}</div></div>`;
      mb.onclick = (e) => {
        const tb = e.target.closest("[data-tab2]"); if (tb) { tab = tb.dataset.tab2; draw(mb); return; }
        const lv = e.target.closest("[data-lv]"); if (lv) { lvIdx[tab] = +lv.dataset.lv; draw(mb); }
      };
      mb.oninput = (e) => { if (e.target.matches("[data-slv]")) { statLv = +e.target.value; const f = document.createElement("div"); draw(f); if (!slidePatch(mb, f, "[data-slv]")) { draw(mb); const r = mb.querySelector("[data-slv]"); if (r) r.focus(); } } };
    });
  }
  // Schieberegler beim Ziehen nicht neu bauen (sonst bricht das Ziehen nach 1 Schritt ab): nur Beschriftung + Inhalt daneben tauschen.
  function slidePatch(live, fresh, sel) {
    const a = live.querySelector(sel), b = fresh.querySelector(sel); if (!a || !b) return false;
    const boxA = a.parentElement, boxB = b.parentElement, la = boxA.querySelector("b"), lb = boxB.querySelector("b");
    if (la && lb) la.textContent = lb.textContent;
    [...boxA.parentElement.childNodes].forEach((n) => { if (n !== boxA) n.remove(); });
    const kids = [...boxB.parentElement.childNodes], i = kids.indexOf(boxB);
    boxA.before(...kids.slice(0, i)); boxA.after(...kids.slice(i + 1));
    return true;
  }
  function radar(pairs) {
    const W = 380, Hh = 300, cx = W / 2, cy = Hh / 2 + 6, R = 100, n = pairs.length, mx = Math.max(2000, ...pairs.map((p) => p[1]));
    const pt = (i, r) => [cx + r * Math.sin(2 * Math.PI * i / n), cy - r * Math.cos(2 * Math.PI * i / n)];
    let g = "";
    for (const f of [0.25, 0.5, 0.75, 1]) g += `<polygon points="${pairs.map((_, i) => pt(i, R * f).join(",")).join(" ")}" fill="none" stroke="rgba(255,255,255,.18)"/>`;
    const poly = pairs.map((p, i) => pt(i, R * Math.max(0.04, p[1] / mx)).join(",")).join(" ");
    const lab = pairs.map((p, i) => { const [x, y] = pt(i, R + 26); return `<text x="${x}" y="${y - 6}" text-anchor="middle" class="val">${nf(p[1])}</text><text x="${x}" y="${y + 8}" text-anchor="middle">${esc(p[0])}</text>`; }).join("");
    return `<svg class="radar" viewBox="0 0 ${W} ${Hh + 12}">${g}<polygon points="${poly}" fill="rgba(99,212,226,.35)" stroke="#63d4e2" stroke-width="2"/>${lab}</svg>`;
  }

  /* ================================================================ Memories */
  // 19.12.2026 (Emder): Memory im Team Builder direkt am Spieler wählen, Auswahlfenster wie im Spiel ("Choose a memory")
  const MTX = {
    de: { mem: "Memory", pick: "Memory wählen", pickFor: (n) => `Memory wählen: ${n}`, all: "Alle", none: "Kein Memory", close: "Schließen", count: (n) => `${n} Memories`, used: (n) => `bei ${n}`, fit: "Passt zur Position", search: "Suchen …" },
    en: { mem: "Memory", pick: "Choose a memory", pickFor: (n) => `Choose a memory: ${n}`, all: "All", none: "No memory", close: "Close", count: (n) => `${n} memories`, used: (n) => `on ${n}`, fit: "Fits the position", search: "Search …" },
    es: { mem: "Recuerdo", pick: "Elegir recuerdo", pickFor: (n) => `Elegir recuerdo: ${n}`, all: "Todos", none: "Sin recuerdo", close: "Cerrar", count: (n) => `${n} recuerdos`, used: (n) => `en ${n}`, fit: "Encaja con la posición", search: "Buscar …" },
    fr: { mem: "Souvenir", pick: "Choisir un souvenir", pickFor: (n) => `Choisir un souvenir : ${n}`, all: "Tous", none: "Aucun souvenir", close: "Fermer", count: (n) => `${n} souvenirs`, used: (n) => `sur ${n}`, fit: "Correspond au poste", search: "Rechercher …" },
    pt: { mem: "Memória", pick: "Escolher memória", pickFor: (n) => `Escolher memória: ${n}`, all: "Todas", none: "Sem memória", close: "Fechar", count: (n) => `${n} memórias`, used: (n) => `em ${n}`, fit: "Combina com a posição", search: "Buscar …" },
  };
  const MT = () => MTX[L()] || MTX.en;
  // Reihenfolge wie im HFH-Builder: nach Seltenheit, dann nach dem Charakter der Memory (Erscheinungsreihenfolge)
  const memSort = () => D.memories.slice().sort((a, b) => RAR.indexOf(a.rarity) - RAR.indexOf(b.rarity) || bIdx(a.id % 10000) - bIdx(b.id % 10000) || a.id - b.id);
  const MEMS = memSort();
  const FM = store.get("fMem", { pos: [], rar: [], q: "" });
  const matchMem = (m, f) => (!f.pos.length || f.pos.includes(m.pos)) && (!f.rar.length || f.rar.includes(m.rarity)) && (!f.q || (m.name + " " + gt(m.name)).toLowerCase().includes(f.q.toLowerCase()));
  // Memory-Karte wie im HFH-Builder: Rahmen in der Farbe der Seltenheit, Positions-Symbol und Name unten im Balken
  function memCard(m, attr) { const n = esc(gt(m.name)); return `<button type="button" class="mcard2 r-${m.rarity}" ${attr} title="${n}"><img class="mc-bg" src="${ui("membg_" + (["SP", "UR", "SSR", "SR", "R"].includes(m.rarity) ? m.rarity.toLowerCase() : "blank"))}" alt="${m.rarity}" draggable="false"><img class="mc-img" src="${img.mem(m.id)}" alt="" loading="lazy" draggable="false">${m.pos ? `<img class="mc-pos" src="${ui("mempos_" + m.pos.toLowerCase())}" alt="${m.pos}" title="${esc(posN(m.pos))}" draggable="false">` : ""}<span class="mc-name"><span>${n}</span></span></button>`; }
  function renderMemories() {
    const root = $("#tab-memories"); if (!root) return; if (later(root, renderMemories)) return;
    const t = u(), list = MEMS.filter((m) => matchMem(m, FM));
    root.innerHTML = `<div class="panel filters">${chipRow(t.pos, "pos", POS, FM.pos, posN)}${chipRow(t.rar, "rar", ["SP", "UR", "SSR", "SR", "R"], FM.rar)}
      <div class="frow"><input class="fsearch" type="search" data-f="q" value="${esc(FM.q)}" placeholder="${t.search}" aria-label="${t.search}"><button type="button" class="btn small" data-reset>${t.reset}</button><span class="count">${t.shown(list.length, MEMS.length)}</span></div></div>
      <div class="grid-mem">${list.map((m) => memCard(m, `data-mem="${m.id}"`)).join("")}</div>`;
  }
  function memModal(id) {
    const m = D.memById[id]; if (!m) return;
    let tab = "D", tier = 4, mlv = 80;
    openModal(function draw(mb) {
      const t = u();
      let body;
      if (tab === "D") body = `<div class="skh"><span class="lvls" style="margin-left:0">${[0, 1, 2, 3, 4].map((i) => `<button type="button" class="${i === tier ? "on" : ""}" data-lv="${i}">${"I II III IV V".split(" ")[i]}</button>`).join("")}</span></div><div class="desc">${fill(m.desc, m.params, tier)}</div>`;
      else {
        // the game's values per memory (H.memStats), highest first
        const sv = H.memStats(m, mlv, D), same = Math.abs((sv.Power || 0) - (sv.Quick || 0)) < 0.001;
        const rows = Object.entries(sv).filter(([k]) => !same || k !== "Quick").sort((a, b) => b[1] - a[1]);
        body = `<div class="slider"><b>${t.level} ${mlv}</b><input type="range" min="1" max="80" value="${mlv}" data-slv></div><table class="rt">` +
          rows.map(([st, v]) => `<tr><td>${same && st === "Power" ? stN("Power") + " / " + stN("Quick") : esc(stN(st))}</td><td>+${nf(v)}</td></tr>`).join("") + "</table>";
      }
      mb.innerHTML = `<h2>${esc(gt(m.name))}</h2><div class="sub">${orb(m.rarity, "orb-s")}${m.pos ? `<span class="tag tagic">${posIc(m.pos, "ti")}${esc(posN(m.pos))}</span>` : ""}</div>
        <img class="art" src="${img.mem(m.id)}" alt="" style="max-height:260px;object-fit:cover;margin-bottom:8px">
        <div class="tabs2"><button type="button" data-tab2="D" class="${tab === "D" ? "on" : ""}">${t.desc}</button><button type="button" data-tab2="S" class="${tab === "S" ? "on" : ""}">${t.stats}</button></div>${body}`;
      mb.onclick = (e) => { const tb = e.target.closest("[data-tab2]"); if (tb) { tab = tb.dataset.tab2; draw(mb); return; } const lv = e.target.closest("[data-lv]"); if (lv) { tier = +lv.dataset.lv; draw(mb); } };
      mb.oninput = (e) => { if (e.target.matches("[data-slv]")) { mlv = +e.target.value; const f = document.createElement("div"); draw(f); if (!slidePatch(mb, f, "[data-slv]")) { draw(mb); const r = mb.querySelector("[data-slv]"); if (r) r.focus(); } } };
    });
  }

  /* ================================================================ Coaches */
  const paText = (pa) => { const v = pa.max; return esc(gt(pa.txt)).replace(/\{(\d)\}/g, (_, i) => "<b>" + (v[+i] != null ? v[+i] : "?") + "</b>"); };
  function renderCoaches() {
    const root = $("#tab-coaches"); if (!root) return; if (later(root, renderCoaches)) return;
    const t = u();
    root.innerHTML = `<div class="grid-co">${D.coaches.map((c) => `<button type="button" class="ccard" data-coach="${c.id}"><img src="${img.coach(c.id)}" alt="" loading="lazy"><div class="nm">${esc(gt(c.name))}<small>${esc(c.school)}</small></div></button>`).join("")}</div>` +
      ["r", "o", "p", "b"].map((tr) => `<h3 class="sec">${t.pa}: ${t.paT[tr]}</h3><div class="pa-grid">${H.COACH_PA.filter((p) => p.t === tr).map((p) => `<div class="pa pa-${tr}">${paText(p)}</div>`).join("")}</div>`).join("");
  }
  function coachModal(id) {
    const c = D.coaches.find((x) => x.id === +id); if (!c) return;
    let lv = 2;
    openModal(function draw(mb) {
      const t = u();
      mb.innerHTML = `<h2>${esc(gt(c.name))}</h2><div class="sub"><span class="tag">${esc(c.school)}</span></div><div class="split"><img class="art" src="${img.coach(c.id)}" alt="">
        <div><div class="skh"><span class="lvls" style="margin-left:0">${t.coachRar.map((r, i) => `<button type="button" style="width:auto;padding:0 10px;border-radius:99px" class="${i === lv ? "on" : ""}" data-lv="${i}">${esc(r)}</button>`).join("")}</span></div>
        <div class="desc">${fill(c.desc, c.params, lv)}</div>${D.schools[c.school] ? `<h3 class="sec">${t.schoolB}</h3><div class="desc">${esc(gt(D.schools[c.school]))}</div>` : ""}</div></div>`;
      mb.onclick = (e) => { const b = e.target.closest("[data-lv]"); if (b) { lv = +b.dataset.lv; draw(mb); } };
    });
  }

  /* ================================================================ Team Builder */
  const SLOTS = ["4", "3", "2", "5", "6", "1"];   // vorne: 4 3 2 – hinten: 5 6 1
  const BENCH = ["b1", "b2", "b3", "b4", "b5", "b6"];
  const blankTeam = (n) => ({ name: u().teamName(n), slots: {}, libero: null, bench: {}, coach: null });
  let TB = store.get("teams", null);
  if (!TB || !Array.isArray(TB.list) || !TB.list.length) TB = { cur: 0, list: [blankTeam(1)] };
  let ACC = store.get("acc", { collLv: 5, gallery: 10000, training: true, cheerRb: 0 });
  let selSlot = null;
  const team = () => TB.list[TB.cur] || TB.list[0];
  const saveTB = () => store.set("teams", TB);
  const adv = () => document.body.classList.contains("adv");
  const getP = (tm, k) => k === "L" ? tm.libero : k[0] === "b" ? tm.bench[k] : tm.slots[k];
  function setP(tm, k, p) { if (k === "L") tm.libero = p; else if (k[0] === "b") { if (p) tm.bench[k] = p; else delete tm.bench[k]; } else { if (p) tm.slots[k] = p; else delete tm.slots[k]; } }
  const allKeys = [...SLOTS, "L", ...BENCH];
  // Geladene Teams können von anderen stammen (Code HFHT1:…): Texte bleiben schlichter Text, wie HFHCom.safe in com/lib.js, das hier noch nicht da ist, und Karten, die es nicht gibt, fallen heraus
  const clean = (o) => { if (o && typeof o === "object") for (const k of Object.keys(o)) { if (/[<>"`]/.test(k) || k in Object.prototype) delete o[k]; else if (typeof o[k] === "string") { o[k] = o[k].replace(/[<>"`]/g, ""); if (o[k] in Object.prototype) o[k] = ""; } else clean(o[k]); } return o; };
  TB.list = TB.list.filter((x) => x && typeof x === "object").map((x) => { for (const k of ["slots", "bench"]) x[k] = clean(x[k]) || {}; clean(x.libero); clean(x.coach); allKeys.forEach((k) => { const p = getP(x, k); if (p && !charBy(p.id)) setP(x, k, null); }); return x; });
  if (!TB.list.length) TB.list.push(blankTeam(1));
  const usedIds = (tm) => new Set(allKeys.map((k) => getP(tm, k)).filter(Boolean).map((p) => p.id));
  const deployed = (tm) => [...SLOTS, "L", ...BENCH].map((k) => getP(tm, k)).filter(Boolean);
  const onCourt = (tm) => [...SLOTS, "L"].map((k) => getP(tm, k)).filter(Boolean);
  const ctx = () => ({ collLv: +ACC.collLv, training: ACC.training !== false, gallery: +ACC.gallery });
  // Der Motor (174 KB) lädt erst, wenn die Team-Wertung zu sehen ist (23.12.2026). Bis dahin stehen dort Platzhalter, das Feld geht sofort.
  const MOT = { de: ["lädt …", "ließ sich nicht laden", "Nochmal versuchen"], en: ["loading …", "could not be loaded", "Try again"], es: ["cargando …", "no se pudo cargar", "Reintentar"], fr: ["chargement …", "n’a pas pu être chargé", "Réessayer"], pt: ["carregando …", "não foi possível carregar", "Tentar de novo"] };
  let motP = null, motBad = false, zieht = false, knipst = false;
  function motor() {
    if (H.rating || motP) return; motBad = false;
    motP = new Promise((ok, no) => { const s = document.createElement("script"); s.src = "lib/engine.js"; s.onload = ok; s.onerror = () => { s.remove(); no(); }; document.head.appendChild(s); })
      .then(() => { H.loadData(D); }, () => { motBad = true; }).then(() => { motP = null; nachtrag(0); });
  }
  // Wertungen nachtragen, aber nicht, während jemand tippt, auswählt oder zieht (Neuzeichnen nähme ihm das Feld weg) oder das Team-Bild entsteht (teamShot)
  function nachtrag(n) {
    const f = document.activeElement, box = $("#tab-teambuilder"), dlg = !modal.hidden && modalRender && modalRender.wert;
    if (!adv() || (!dlg && !$("[data-mot]", box))) return;
    if (knipst || (n < 200 && (zieht || (f && f.matches("input,select") && (box.contains(f) || modal.contains(f)))))) { setTimeout(nachtrag, 300, n + 1); return; }
    renderTB(); if (dlg) modalRender($(".mb", modal));
  }
  function pRating(p) { try { const r = H.rating(Object.assign({ lv: 80 }, p), ctx()); return r; } catch (e) { return null; } }
  function teamRating(tm) {
    const per = [...SLOTS, "L"].map((k) => [k, getP(tm, k)]).filter((x) => x[1]).map(([k, p]) => ({ k, p, r: pRating(p) }));
    const sp = per.reduce((a, x) => a + (x.r ? x.r.total : 0), 0);
    const co = tm.coach && tm.coach.id ? H.coachRating(tm.coach) : 0, cheer = +ACC.cheerRb || 0;
    const L7 = { slots: tm.slots, libero: tm.libero, bench: Object.values(tm.bench || {}).filter(Boolean), bondStar: 5 }, bo = H.bondRating && H.schoolRating ? H.bondRating(L7).total + H.schoolRating(L7).total : 0;   // wie im Spiel (Einsatz-Bonds, Schul-Bond)
    return { per, sp, co, coEst: !!co && !(+tm.coach.rating > 0), cheer, bo, total: sp + co + cheer + bo };
  }
  // Platz auf dem Spielfeld wie im HFH-Builder: Sechseck mit Seltenheits-Hintergrund und Spielfeld-Bild
  function slotHtml(k, label) {
    const tm = team(), p = getP(tm, k), c = p && charBy(p.id), sel = selSlot === k ? " sel" : "", t = u();
    const posCls = k === "L" ? "pos0" : "pos" + k;
    const frame = `<img class="cc-border" src="${ui(k === "L" ? "hexframe_dash" : "hexframe")}" alt="" draggable="false">` + (k !== "L" ? `<img class="cc-num" src="${ui("ic_pos" + k)}" alt="${k}" draggable="false">` : "");
    if (!c) return `<div class="cc ${posCls}${sel}" data-slot="${k}" tabindex="0" role="button" aria-label="${k === "L" ? t.libero : k}">${frame}<img class="cc-add" src="${ui("ic_add")}" alt="+" draggable="false"></div>`;
    const [n, v] = nameParts(c), r = adv() ? pRating(p) : null, m = p.memory && p.memory.id ? D.memById[p.memory.id] : null;
    const off = LINEUP_IDS.has(String(c.id)) ? null : HALF_XY[c.id], tr = off ? `transform:translate(${off[0]},${off[1]})` : "";   // Aufstellungsbilder (img/lineup/) liegen schon wie im Spiel
    const wrong = k === "L" ? c.pos !== "Li" : c.pos === "Li";
    return `<div class="cc full ${posCls}${sel}${m ? " hasmem" : ""}" data-slot="${k}" draggable="true" tabindex="0" role="button" title="${esc(cName(c))}">${frame}
      <img class="cc-bg" src="${ui("hex_" + c.rarity)}" alt="" draggable="false"><div class="cc-imgw"><img class="cc-img${LINEUP_IDS.has(String(c.id)) ? " lu" : ""}" src="${img.lineup(c.id)}" alt="" draggable="false" style="${tr}"></div>
      <span class="cc-bottom"></span><span class="cc-name">${esc(n)}${v ? `<br>(${esc(v)})` : ""}</span>${posIc(c.pos, "cc-pos")}<span class="cc-spec">${c.specialty.map((sp) => specIc(sp, "cc-sp")).join("")}</span>
      ${m ? `<button type="button" class="cc-mem" data-memslot="${k}" title="${esc(gt(m.name))}"><img src="${img.mem(m.id)}" alt="" draggable="false">${p.memory.lv ? `<span class="cc-mtier">${"I II III IV V".split(" ")[Math.max(0, Math.min(4, (+p.memory.lv || 5) - 1))]}</span>` : ""}</button>` : `<button type="button" class="cc-memadd" data-memslot="${k}" title="${esc(MT().pick)}"><span>+</span>${esc(MT().mem)}</button>`}${wrong ? `<span class="cc-warn">${t.wrongPos}</span>` : ""}
      ${r ? `<span class="cc-rt adv-only">≈ ${nf(r.total)}</span>` : ""}<button type="button" class="cc-rm" data-rm="${k}" aria-label="${t.remove}">×</button>
      ${adv() ? `<button type="button" class="cc-edit adv-only" data-cfg="${k}" aria-label="${t.edit}" title="${t.edit}">✎</button>` : ""}</div>`;
  }
  function benchHtml(k) {
    const tm = team(), p = getP(tm, k), c = p && charBy(p.id), sel = selSlot === k ? " sel" : "";
    if (!c) return `<div class="bp${sel}" data-slot="${k}" tabindex="0" role="button"><img class="bp-border" src="${ui("outerframe")}" alt="" draggable="false"><img class="bp-add" src="${ui("ic_add")}" alt="+" draggable="false"></div>`;
    return `<div class="bp full${sel}" data-slot="${k}" draggable="true" tabindex="0" role="button" title="${esc(cName(c))}"><img class="bp-rar" src="${ui("circle_" + c.rarity)}" alt="" draggable="false">
      <span class="bp-imgw"><img src="${img.head(c.id)}" alt="" draggable="false"></span><img class="bp-frame" src="${ui("benchframe")}" alt="" draggable="false">${posIc(c.pos, "bp-pos")}<button type="button" class="cc-rm" data-rm="${k}" aria-label="${u().remove}">×</button></div>`;
  }
  const FB = store.get("fBank", { pos: [], rar: [], spec: [], school: [], tag: "", q: "" });
  function renderTB() {
    const root = $("#tab-teambuilder"); if (!root) return; if (later(root, renderTB)) return; settle(root);
    const t = u(), tm = team(), used = usedIds(tm), list = CHARS.filter((c) => matchChar(c, FB));
    const court = onCourt(tm), deps = deployed(tm), depIds = new Set(deps.map((p) => p.id));
    const cnt = (sp) => court.filter((p) => (charBy(p.id) || { specialty: [] }).specialty.includes(sp)).length;
    const schoolCnt = {}; court.forEach((p) => { const c = charBy(p.id); if (c) schoolCnt[c.school] = (schoolCnt[c.school] || 0) + 1; });
    const schoolOn = Object.entries(schoolCnt).filter(([s, n]) => n >= 4 && D.schools[s]);
    const relBonds = D.bonds.filter((b) => b.chars.some((i) => depIds.has(i)));
    relBonds.sort((a, b) => (b.chars.every((i) => depIds.has(i)) - a.chars.every((i) => depIds.has(i))));
    const R = adv() ? teamRating(tm) : null, wart = R && !H.rating, nw = (x) => wart ? "…" : nf(x), mt0 = MOT[L()] || MOT.en;
    if (wart && !motBad) motor();
    const coach = tm.coach && tm.coach.id ? D.coaches.find((x) => x.id === tm.coach.id) : null;
    const ORDER_DOM = ["L", "2", "3", "4", "1", "6", "5"];   // wie im Builder: unten Libero 2 3 4, oben 1 6 5
    root.innerHTML = `<div class="tb2"><div class="tb2-main">
      <div class="tb-top"><span class="lbl">${t.teams}</span><select data-tsel aria-label="${t.teams}">${TB.list.map((x, i) => `<option value="${i}"${i === TB.cur ? " selected" : ""}>${esc(x.name)}</option>`).join("")}</select>
        <button type="button" class="btn small" data-tnew>${t.newTeam}</button><button type="button" class="btn small" data-tren>${t.rename}</button><button type="button" class="btn small" data-tclr>${t.clear}</button><button type="button" class="btn small" data-tdel>${t.del}</button><button type="button" class="btn small primary" data-tshot>${t.shot}</button><button type="button" class="btn small" data-tcopy title="${t.shotCopyTip}">${t.shotCopy}</button><span class="msg" data-shotmsg></span></div>
      ${R ? `<div class="panel adv-only blk" style="margin-bottom:12px"><h3 class="sec" style="margin-top:0">${t.rating}${wart ? ` <small data-mot role="status">${motBad ? `${mt0[1]} <button type="button" class="btn small" data-motor>${mt0[2]}</button>` : mt0[0]}</small>` : ""}</h3><div class="rating-box">
          <div class="rt-tile hero"><div class="k">${t.sum}</div><div class="v">${nw(R.total)}</div></div>
          <div class="rt-tile"><div class="k">${t.starters}</div><div class="v">${nw(R.sp)}</div></div>
          <div class="rt-tile"><div class="k">${t.coachR}${R.coEst ? " (" + t.est + ")" : ""}</div><div class="v">${nf(R.co)}</div></div>
          <div class="rt-tile"><div class="k">${t.bondsR}</div><div class="v">${nf(R.bo)}</div></div>
          <div class="rt-tile"><div class="k">${t.cheer}</div><div class="v">${nf(R.cheer)}</div></div></div>
          <table class="rt"><tr><th>${t.player}</th>${Object.values(t.parts).map((x) => `<th>${esc(x)}</th>`).join("")}<th>${t.sum}</th></tr>
          ${R.per.map(({ p, r }) => { const c = charBy(p.id); return `<tr><td>${esc(nameParts(c)[0])}</td>${r ? [r.hex, r.parts.bonus, r.parts.skills, r.parts.set4, r.parts.mem, r.parts.train].map((x) => `<td>${nf(x)}</td>`).join("") + `<td><b>${nf(r.total)}</b></td>` : wart ? "<td>…</td>".repeat(7) : "<td colspan=7>–</td>"}</tr>`; }).join("")}</table>
          <p class="hint2" style="margin-top:8px">${t.ratingNote}</p></div>` : ""}
      <div class="court2"><img class="court2-bg" src="${ui("court")}" alt="" draggable="false">
        <div class="spc">${["power", "block", "quick", "receive"].map((k) => { const sp = k[0].toUpperCase() + k.slice(1), n = cnt(sp), mx = k === "receive" ? 7 : 6, on = k === "receive" ? n > 4 : n > 3; return `<div class="spc-row" title="${esc(specN(sp))}"><img src="${ui("ic_" + k)}" alt=""><span class="${on ? "on" : ""}">${n}/${mx}</span></div>`; }).join("")}</div>
        <button type="button" class="rot" data-rot title="Rotation"><img src="${ui("ic_rotate")}" alt="⟳"></button>
        <div class="team2">${ORDER_DOM.map((k) => slotHtml(k)).join("")}</div>
        <div class="bench2">${BENCH.map((k) => benchHtml(k)).join("")}</div>
        <button type="button" class="coach2" data-coachslot title="${coach ? esc(gt(coach.name)) : t.pickCoach}"><img class="c2-whistle" src="${ui("ic_coach")}" alt="">
          ${coach ? `<span class="c2-face"><img src="${img.coach(coach.id)}" alt=""></span>` : `<img class="c2-sup" src="${ui("ic_support")}" alt="">`}<img class="c2-bg" src="${ui("ic_supportbackground")}" alt=""><span class="c2-plat"></span></button>
      </div>
      <p class="hint2" style="margin-top:8px">${t.tapHint}</p>
      <div class="info-grid">
        <div class="panel"><h3 class="sec" aria-level="2" style="margin-top:0">${t.depBonds}</h3>${schoolOn.map(([s, n]) => `<div class="bondline"><span><b>${esc(s)} (${n})</b><small>${esc(gt(D.schools[s]))}</small></span></div>`).join("")}
          ${(() => {
            // 17.12.2026 (Emder): Bonds, für die noch Spieler fehlen, stehen eingeklappt hinter einem Pfeil
            const line = (b, on) => `<div class="bondline${on ? "" : " off"}"><span class="heads">${b.chars.map((i) => charBy(i)).filter(Boolean).map((x) => `<img class="head r-${x.rarity}" src="${img.head(x.id)}" alt="" title="${esc(cName(x))}" style="${depIds.has(x.id) ? "" : "filter:grayscale(1);opacity:.5"}">`).join("")}</span><span><b>${esc(gt(b.name))}</b><small>${on ? t.active : t.inactive}</small></span></div>`;
            const on = relBonds.filter((b) => b.chars.every((i) => depIds.has(i))), off = relBonds.filter((b) => !on.includes(b));
            const mt = ({ de: (n) => `${n} weitere, für die noch Spieler fehlen`, en: (n) => `${n} more that still need players`, es: (n) => `${n} más a los que les faltan jugadores`, fr: (n) => `${n} autres auxquelles il manque des joueurs`, pt: (n) => `${n} a mais que ainda precisam de jogadores` })[L()] || ((n) => `${n} more that still need players`);
            return (on.length ? on.map((b) => line(b, true)).join("") : (schoolOn.length || off.length ? "" : `<p class="hint2">${t.noBonds}</p>`))
              + (off.length ? `<details class="bondmiss"${bondMissOpen ? " open" : ""}><summary>${esc(mt(off.length))}</summary>${off.map((b) => line(b, false)).join("")}</details>` : "");
          })()}
          ${schoolOn.length ? "" : `<p class="hint2" style="margin-top:8px">${t.schoolNone}</p>`}</div>
        <div class="panel adv-only blk"><h3 class="sec" style="margin-top:0">${t.acc}</h3><div class="cfg">
          <label>${t.collLv}<input type="number" min="0" max="5" data-acc="collLv" value="${ACC.collLv}"></label>
          <label>${t.gallery}<input type="number" min="0" max="10000" step="100" data-acc="gallery" value="${ACC.gallery}"></label>
          <label>${t.cheerRb}<input type="number" min="0" step="10" data-acc="cheerRb" value="${ACC.cheerRb}"></label>
          <label>${t.training}<select data-acc="training"><option value="1"${ACC.training !== false ? " selected" : ""}>✓</option><option value="0"${ACC.training === false ? " selected" : ""}>✗</option></select></label></div></div>
        <div class="panel"><h3 class="sec" aria-level="2" style="margin-top:0">${t.share}</h3><div class="codebox2"><input readonly data-code aria-label="${t.share}" value="${esc(encodeTeam(tm))}"><button type="button" class="btn small primary" data-copy>${t.copyCode}</button></div>
          <div class="codebox2"><input data-codein placeholder="HFHT1:…" aria-label="${t.loadCode}"><button type="button" class="btn small" data-load>${t.loadCode}</button></div><div class="msg" data-msg></div></div>
      </div></div>
      <div class="bank2"><h3 class="b2-h" aria-level="2">${t.bank}</h3><div class="filters">${chipRow(t.pos, "pos", POS, FB.pos, (p) => p)}${chipRow(t.rar, "rar", RAR, FB.rar)}${chipRow(t.spec, "spec", SPEC, FB.spec, specN)}${chipRow(t.school, "school", SCHOOLS, FB.school)}
        <div class="frow"><input class="fsearch" type="search" data-f="q" value="${esc(FB.q)}" placeholder="${t.search}" aria-label="${t.search}"><button type="button" class="btn small" data-reset>${t.reset}</button></div></div>
        <div class="heads2">${list.map((c) => { const r = adv() ? pRating({ id: c.id }) : null; return headCard(c, `data-pick="${c.id}" draggable="true"`, r ? `<span class="hc-rt adv-only">${nf(r.total)}</span>` : "").replace('class="hc2"', 'class="hc2' + (used.has(c.id) ? " used" : "") + '"'); }).join("")}</div></div>
    </div>`;
  }
  // Rotation im Uhrzeigersinn wie im Spiel: 2→1, 1→6, 6→5, 5→4, 4→3, 3→2
  function rotate() { const tm = team(), o = Object.assign({}, tm.slots), nx = { 2: "1", 1: "6", 6: "5", 5: "4", 4: "3", 3: "2" }; tm.slots = {}; for (const [k, p] of Object.entries(o)) tm.slots[nx[k]] = p; saveTB(); renderTB(); }
  function encodeTeam(tm) {
    const pk = (p) => p ? [p.id, p.lv || 80, p.stars || 0, p.skill ? [p.skill.S1, p.skill.S2, p.skill.S3, p.skill.S4] : 0, p.memory ? [p.memory.id, p.memory.lv, p.memory.level] : 0, p.pot || 0] : 0;
    const o = { n: tm.name, s: Object.fromEntries(Object.entries(tm.slots).map(([k, p]) => [k, pk(p)])), l: pk(tm.libero), b: Object.fromEntries(Object.entries(tm.bench).map(([k, p]) => [k, pk(p)])), c: tm.coach || 0 };
    try { return "HFHT1:" + btoa(unescape(encodeURIComponent(JSON.stringify(o)))); } catch (e) { return ""; }
  }
  function decodeTeam(s) {
    const o = HFHCom.safe(JSON.parse(decodeURIComponent(escape(atob(String(s).trim().replace(/^HFHT1:/, ""))))));   // Codes kommen von anderen: nur schlichte Werte (com/lib.js)
    const up = (a) => { if (!a || !charBy(a[0])) return null; const p = { id: a[0], lv: a[1] || 80 }; if (a[2]) p.stars = a[2]; if (a[3]) p.skill = { S1: a[3][0], S2: a[3][1], S3: a[3][2], S4: a[3][3] }; if (a[4]) p.memory = { id: a[4][0], lv: a[4][1], level: a[4][2] }; if (a[5]) p.pot = a[5]; return p; };
    const tm = { name: o.n || u().teamName(TB.list.length + 1), slots: {}, libero: up(o.l), bench: {}, coach: o.c || null };
    for (const [k, a] of Object.entries(o.s || {})) { const p = up(a); if (p && SLOTS.includes(k)) tm.slots[k] = p; }
    for (const [k, a] of Object.entries(o.b || {})) { const p = up(a); if (p && BENCH.includes(k)) tm.bench[k] = p; }
    return tm;
  }
  function place(id, key) {
    const tm = team(); id = +id;
    // schon im Team? dann dorthin tauschen
    const from = allKeys.find((k) => { const p = getP(tm, k); return p && p.id === id; });
    if (!key) key = (charBy(id).pos === "Li" && !tm.libero) ? "L" : ["1", "2", "3", "4", "5", "6"].find((k) => !tm.slots[k]) || BENCH.find((k) => !tm.bench[k]);
    if (!key) return;
    if (from) { const a = getP(tm, from), b = getP(tm, key); setP(tm, key, a); setP(tm, from, b || null); }
    else setP(tm, key, { id, lv: 80 });
    selSlot = null; saveTB(); renderTB();
  }
  function cfgModal(key) {
    openModal(function draw(mb) {
      const t = u(), tm = team(), p = getP(tm, key); if (!p) { closeModal(); return; }
      const c = charBy(p.id), mxs = H.skillMaxOf(c), sk = p.skill || Object.assign({}, mxs), r = pRating(p);
      const m = p.memory && p.memory.id ? D.memById[p.memory.id] : null, pot = p.pot || {}, buff = pot.buff || {};
      const statKeys = ["Serve", "Block", "Set", "Quick", "Power", "Save", "Receive"], buffRows = Object.entries(buff);
      const sets = H.POT_SETS;
      mb.innerHTML = `<h2>${esc(t.cfgOf(cName(c)))}</h2><div class="sub">${r ? `<span class="tag">≈ ${nf(r.total)}</span>` : ""}${orb(c.rarity, "orb-s")}<span class="tag tagic">${posIc(c.pos, "ti")}${esc(posN(c.pos))}</span></div>
        <div class="cfg"><label>${t.lv}<input type="number" min="1" max="80" data-k="lv" value="${p.lv || 80}"></label>
          <label>${t.st}<select data-k="stars"><option value="0">auto</option>${[2, 3, 4, 5, 6].map((s) => `<option${+p.stars === s ? " selected" : ""}>${s}</option>`).join("")}</select></label>
          ${["S1", "S2", "S3", "S4"].filter((k) => c.skills[k]).map((k) => `<label>${t.s(k.slice(1))}<select data-sk="${k}">${Array.from({ length: mxs[k] + 1 }, (_, i) => `<option${+sk[k] === i ? " selected" : ""}>${i}</option>`).join("")}</select></label>`).join("")}</div>
        <h3 class="sec">${t.memory}</h3><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
          ${m ? `<img src="${img.mem(m.id)}" alt="" style="width:120px;border-radius:8px"><div><b>${esc(gt(m.name))}</b><br><small class="hint2">${m.pos && m.pos !== c.pos ? t.memFit : ""}</small></div>` : `<span class="hint2">${t.noMem}</span>`}
          <button type="button" class="btn small" data-pickmem>${t.pickMem}</button>${m ? `<button type="button" class="btn small" data-nomem>${t.remove}</button>` : ""}</div>
        ${m ? `<div class="cfg" style="margin-top:8px"><label>${t.memTier}<select data-mk="lv">${[1, 2, 3, 4, 5].map((i) => `<option${+p.memory.lv === i ? " selected" : ""}>${i}</option>`).join("")}</select></label><label>${t.memLv}<input type="number" min="1" max="80" data-mk="level" value="${p.memory.level || 80}"></label></div>` : ""}
        <h3 class="sec">${t.pot}</h3><div data-recommendations aria-live="polite" style="margin-bottom:10px">…</div><div class="cfg"><label>${t.set4}<select data-pk="set4"><option value="">${t.none}</option>${sets.map((s) => `<option${pot.set4 === s ? " selected" : ""}>${esc(s)}</option>`).join("")}</select></label>
          <label>${t.set2}<select data-pk="set2"><option value="">${t.none}</option>${sets.map((s) => `<option${pot.set2 === s ? " selected" : ""}>${esc(s)}</option>`).join("")}</select></label></div>
        <div style="margin-top:8px">${buffRows.map(([k, v], i) => { const mm = /^(\w+?)(Flat|Pct)$/.exec(k), st = mm ? mm[1] : k, md = mm ? mm[2] : "Pct"; return `<div class="potrow" data-row="${i}"><select data-bk="st">${[...statKeys, ...H.POT_SEC].map((s) => `<option value="${s}"${s === st ? " selected" : ""}>${esc(stN(s))}</option>`).join("")}</select>
          <select data-bk="md"${H.POT_SEC.includes(st) ? " disabled" : ""}><option value="Flat"${md === "Flat" ? " selected" : ""}>${t.flat}</option><option value="Pct"${md === "Pct" ? " selected" : ""}>${t.pct}</option></select>
          <input type="number" step="0.1" data-bk="v" value="${v}"><button type="button" class="btn small" data-bdel="${i}">×</button></div>`; }).join("")}
          <button type="button" class="btn small" data-badd>${t.addRow}</button></div>
        <p style="margin-top:14px"><button type="button" class="btn primary" data-done>${t.ok}</button></p>`;
      const commit = () => { saveTB(); draw(mb); renderTB(); };
      void recommendations($("[data-recommendations]", mb), p.id);
      const readBuff = () => { const o = {}; $$(".potrow", mb).forEach((row) => { const st = $('[data-bk="st"]', row).value, md = $('[data-bk="md"]', row).value, v = +$('[data-bk="v"]', row).value || 0; const key = H.POT_SEC.includes(st) ? st : st + md; o[key] = (o[key] || 0) + v; }); return o; };
      mb.onchange = (e) => {
        const el = e.target;
        if (el.dataset.k === "lv") p.lv = Math.max(1, Math.min(80, +el.value || 80));
        else if (el.dataset.k === "stars") { if (+el.value) p.stars = +el.value; else delete p.stars; }
        else if (el.dataset.sk) { p.skill = Object.assign({}, sk, { [el.dataset.sk]: +el.value }); }
        else if (el.dataset.mk) p.memory[el.dataset.mk] = el.dataset.mk === "level" ? Math.max(1, Math.min(80, +el.value || 80)) : +el.value;
        else if (el.dataset.pk) { p.pot = Object.assign({}, pot, { [el.dataset.pk]: el.value || undefined }); }
        else if (el.dataset.bk) { p.pot = Object.assign({}, pot, { buff: readBuff() }); }
        else return;
        commit();
      };
      mb.onclick = (e) => {
        if (e.target.closest("[data-done]")) { closeModal(); return; }
        if (e.target.closest("[data-nomem]")) { delete p.memory; commit(); return; }
        if (e.target.closest("[data-badd]")) { const b = Object.assign({}, buff); let k = "PowerFlat"; let i = 0; while (b[k] != null) k = ["ReceiveFlat", "BlockFlat", "SetFlat", "ServeFlat", "SaveFlat", "QuickFlat", "Awareness"][i++] || "Reflex"; b[k] = 0; p.pot = Object.assign({}, pot, { buff: b }); commit(); return; }
        const bd = e.target.closest("[data-bdel]"); if (bd) { const b = readBuff(); delete b[Object.keys(b)[+bd.dataset.bdel]]; p.pot = Object.assign({}, pot, { buff: b }); commit(); return; }
        if (e.target.closest("[data-pickmem]")) memPicker(c, (mid) => { setMem(key, mid); saveTB(); renderTB(); cfgModal(key); }, key);
      };
    });
    if (modalRender) modalRender.wert = true;   // zeigt die Wertung, siehe nachtrag()
  }
  // Auswahlfenster wie im Spiel: Reiter Alle/WS/MB/S/OP/L (Start = Position des Spielers), Suche, Anzahl, Kein Memory / Schließen.
  // key = Platz im Team: aktuelles Memory ist markiert, Memories anderer Spieler zeigen deren Kopf (Wählen nimmt es dort weg, wie im Spiel).
  function memPicker(c, done, key) {
    let q = "", fp = c.pos;
    openModal(function draw(mb) {
      const t = u(), x = MT(), tm = team(), me = key ? getP(tm, key) : null, curId = me && me.memory ? me.memory.id : 0;
      const owner = {}; allKeys.forEach((k) => { const p2 = getP(tm, k); if (k !== key && p2 && p2.memory && p2.memory.id) owner[p2.memory.id] = charBy(p2.id); });
      const list = MEMS.filter((m) => (fp === "all" || m.pos === fp) && (!q || (m.name + " " + gt(m.name)).toLowerCase().includes(q.toLowerCase())));
      mb.innerHTML = `<h2>${esc(x.pickFor(cName(c)))}</h2>
        <div class="mp-bar"><div class="chips">${["all", ...POS].map((ps) => `<button type="button" class="chip${fp === ps ? " on" : ""}" data-mpos="${ps}">${ps === "all" ? esc(x.all) : ps === "Li" ? "L" : ps}</button>`).join("")}</div>
          <input class="fsearch mp-q" type="search" data-q value="${esc(q)}" placeholder="${esc(x.search)}"></div>
        <div class="pick-grid hb mp-grid">${list.map((m) => { const o = owner[m.id]; return `<div class="mp-it${m.id === curId ? " cur" : ""}${o ? " used" : ""}">${memCard(m, `data-pm="${m.id}"`).replace('class="mcard2', 'class="mcard2' + (m.id === curId ? " sel" : ""))}${o ? `<span class="mp-own" title="${esc(x.used(cName(o)))}"><img src="${img.head(o.id)}" alt=""></span>` : ""}</div>`; }).join("")}</div>
        <div class="mp-foot"><span>${esc(x.count(list.length))}</span><span class="mp-btns">${done.none !== false ? `<button type="button" class="btn small" data-mnone>${esc(x.none)}</button>` : ""}<button type="button" class="btn small primary" data-mclose>${esc(x.close)}</button></span></div>`;
      mb.oninput = (e) => { if (e.target.matches("[data-q]")) { q = e.target.value; draw(mb); const s2 = mb.querySelector("[data-q]"); s2.focus(); s2.setSelectionRange(q.length, q.length); } };
      mb.onclick = (e) => {
        const ps = e.target.closest("[data-mpos]"); if (ps) { fp = ps.dataset.mpos; draw(mb); return; }
        if (e.target.closest("[data-mclose]")) { closeModal(); return; }
        if (e.target.closest("[data-mnone]")) { done(null); return; }
        const b = e.target.closest("[data-pm]"); if (b) done(+b.dataset.pm);
      };
    });
  }
  // Memory an einen Platz hängen (null = abnehmen). Hatte ein anderer Spieler dasselbe Memory, verliert er es (ein Memory = ein Spieler).
  function setMem(key, mid) {
    const tm = team(), p = getP(tm, key); if (!p) return;
    if (!mid) { delete p.memory; return; }
    allKeys.forEach((k) => { const o = getP(tm, k); if (k !== key && o && o.memory && o.memory.id === mid) delete o.memory; });
    const old = p.memory || {};
    p.memory = { id: mid, lv: old.lv || 5, level: old.level || 80 };
  }
  function memSlot(key) {
    const p = getP(team(), key), c = p && charBy(p.id); if (!c) return;
    memPicker(c, (mid) => { setMem(key, mid); saveTB(); renderTB(); closeModal(); }, key);
  }
  function coachPicker() {
    openModal(function draw(mb) {
      const t = u(), tm = team(), cc = tm.coach;
      const co = cc && cc.id ? D.coaches.find((x) => x.id === cc.id) : null;
      const pas = cc && Array.isArray(cc.pas) ? cc.pas : [];
      mb.innerHTML = `<h2>${t.pickCoach}</h2><div class="grid-co hb" style="grid-template-columns:repeat(auto-fill,minmax(110px,1fr))">${D.coaches.map((c) => `<button type="button" class="ccard" data-pc="${c.id}" style="${co && co.id === c.id ? "box-shadow:0 0 0 3px #ffd166" : ""}"><img src="${img.coach(c.id)}" alt=""><div class="nm">${esc(gt(c.name))}</div></button>`).join("")}</div>
        <p style="margin-top:10px"><button type="button" class="btn small" data-nocoach>${t.noCoach}</button></p>
        ${co ? `<div class="adv-only blk"><h3 class="sec">${t.coach}: ${esc(gt(co.name))}</h3><div class="cfg"><label>${t.cLv}<input type="number" min="1" max="15" data-ck="level" value="${H.coachLevel(cc)}"></label>
          <label>${t.cRating}<input type="number" min="0" data-ck="rating" value="${+cc.rating > 0 ? cc.rating : ""}" placeholder="≈ ${nf(H.coachRatingEst(cc))}"></label></div>
          <h3 class="sec">${t.pas}</h3>${[0, 1, 2, 3, 4].map((i) => { const pa = pas[i] || {}; return `<div class="potrow" data-pa="${i}" style="grid-template-columns:minmax(0,3fr) minmax(0,1fr) minmax(0,1fr)"><select data-pak="t"><option value="">${t.none} (Lv ${(i + 1) * 3})</option>${H.COACH_PA.map((d) => `<option value="${d.id}"${pa.t === d.id ? " selected" : ""}>${esc(t.paT[d.t])}: ${esc(gt(d.txt).replace(/\{(\d)\}/g, (_, j) => d.max[+j]))}</option>`).join("")}</select>
            <select data-pak="pos">${H.PA_POS.map((ps) => `<option${pa.pos === ps ? " selected" : ""}>${ps}</option>`).join("")}</select><input type="number" data-pak="v" placeholder="${t.paVal}" value="${pa.v && pa.v[0] != null ? pa.v[0] : ""}"></div>`; }).join("")}</div>` : ""}
        <p style="margin-top:12px"><button type="button" class="btn primary" data-done>${t.ok}</button></p>`;
      mb.onclick = (e) => {
        if (e.target.closest("[data-done]")) { closeModal(); return; }
        if (e.target.closest("[data-nocoach]")) { tm.coach = null; saveTB(); renderTB(); draw(mb); return; }
        const b = e.target.closest("[data-pc]"); if (b) { tm.coach = Object.assign({ level: 15, pas: [] }, tm.coach || {}, { id: +b.dataset.pc }); saveTB(); renderTB(); draw(mb); }
      };
      mb.onchange = (e) => {
        const el = e.target, c2 = tm.coach; if (!c2) return;
        if (el.dataset.ck === "level") c2.level = Math.max(1, Math.min(15, +el.value || 15));
        else if (el.dataset.ck === "rating") c2.rating = +el.value || 0;
        else if (el.dataset.pak) {
          const row = el.closest("[data-pa]"), i = +row.dataset.pa, arr = Array.isArray(c2.pas) ? c2.pas : (c2.pas = []);
          const tv = $('[data-pak="t"]', row).value, pos = $('[data-pak="pos"]', row).value, v = $('[data-pak="v"]', row).value;
          arr[i] = tv ? { t: tv, pos, v: v === "" ? undefined : [+v] } : null;
          c2.pas = Array.from({ length: 5 }, (_, j) => arr[j] || null);
        } else return;
        saveTB(); renderTB(); draw(mb);
      };
    });
  }
  // Handy: Spielerbank als Fenster, wenn ein leeres Feld angetippt wird
  function bankModal(key) {
    const F = { pos: key === "L" ? ["Li"] : [], rar: [], q: "" };
    openModal(function draw(mb) {
      const t = u(), used = usedIds(team()), list = CHARS.filter((c) => matchChar(c, F));
      mb.innerHTML = `<h2>${t.bank}</h2><div class="filters">${chipRow(t.pos, "pos", POS, F.pos, (p) => p)}${chipRow(t.rar, "rar", RAR, F.rar)}
        <div class="frow"><input class="fsearch" type="search" data-f="q" value="${esc(F.q)}" placeholder="${t.search}" aria-label="${t.search}" style="border:1px solid #2c2c40;background:#1c1c28;color:var(--ink);border-radius:99px;padding:7px 14px;flex:1"></div></div>
        <div class="hb"><div class="heads2">${list.map((c) => headCard(c, `data-bp="${c.id}"`).replace('class="hc2"', 'class="hc2' + (used.has(c.id) ? " used" : "") + '"')).join("")}</div></div>`;
      mb.onclick = (e) => {
        const f = e.target.closest("[data-f][data-v]"); if (f) { toggleIn(F[f.dataset.f], f.dataset.v); draw(mb); return; }
        const b = e.target.closest("[data-bp]"); if (b) { closeModal(); place(b.dataset.bp, key); }
      };
      mb.oninput = (e) => { if (e.target.matches("[data-f]")) { F.q = e.target.value; draw(mb); const n = mb.querySelector("input[data-f]"); n.focus(); n.setSelectionRange(F.q.length, F.q.length); } };
    });
  }
  function bindTB() {
    const root = $("#tab-teambuilder"); if (!root) return;
    let dragId = null, dragFrom = null, dropped = false;
    root.addEventListener("click", (e) => {
      const t = u();
      if (e.target.closest("[data-rot]")) { rotate(); return; }
      if (e.target.closest("[data-motor]")) { motor(); renderTB(); return; }
      if (e.target.closest(".bank2 [data-f][data-v]")) { const ch = e.target.closest("[data-f][data-v]"); toggleIn(FB[ch.dataset.f], ch.dataset.v); store.set("fBank", FB); renderTB(); return; }
      if (e.target.closest(".bank2 [data-reset]")) { for (const k of Object.keys(FB)) FB[k] = Array.isArray(FB[k]) ? [] : ""; store.set("fBank", FB); renderTB(); return; }
      const rm = e.target.closest("[data-rm]"); if (rm) { setP(team(), rm.dataset.rm, null); saveTB(); renderTB(); return; }
      const cf = e.target.closest("[data-cfg]"); if (cf) { cfgModal(cf.dataset.cfg); return; }
      const ms = e.target.closest("[data-memslot]"); if (ms) { memSlot(ms.dataset.memslot); return; }
      if (e.target.closest("[data-coachslot]")) { coachPicker(); return; }
      const pk = e.target.closest("[data-pick]"); if (pk) { place(pk.dataset.pick, selSlot); return; }
      const sl = e.target.closest("[data-slot]"); if (sl) {
        if (adv() && sl.dataset.slot[0] !== "b" && getP(team(), sl.dataset.slot)) { cfgModal(sl.dataset.slot); return; }
        if (innerWidth < 1180 && !getP(team(), sl.dataset.slot)) { bankModal(sl.dataset.slot); return; }
        selSlot = selSlot === sl.dataset.slot ? null : sl.dataset.slot; renderTB(); return; }
      if (e.target.closest("[data-tnew]")) { TB.list.push(blankTeam(TB.list.length + 1)); TB.cur = TB.list.length - 1; saveTB(); renderTB(); return; }
      if (e.target.closest("[data-tren]")) { const tm = team(); const inp = document.createElement("input"); inp.value = tm.name; const sel = $("[data-tsel]", root); sel.replaceWith(inp); inp.className = "fsearch"; inp.style.flex = "0 1 200px"; inp.focus(); inp.select(); const fin = () => { tm.name = inp.value.trim() || tm.name; saveTB(); renderTB(); }; inp.addEventListener("blur", fin); inp.addEventListener("keydown", (ev) => { if (ev.key === "Enter") inp.blur(); }); return; }
      if (e.target.closest("[data-tclr]")) { const tm = team(); Object.assign(tm, blankTeam(1), { name: tm.name }); saveTB(); renderTB(); return; }
      if (e.target.closest("[data-tshot]")) { teamShot(); return; }
      if (e.target.closest("[data-tcopy]")) { teamShot("copy"); return; }
      if (e.target.closest("[data-tdel]")) { TB.list.splice(TB.cur, 1); if (!TB.list.length) TB.list.push(blankTeam(1)); TB.cur = Math.max(0, TB.cur - 1); saveTB(); renderTB(); return; }
      if (e.target.closest("[data-copy]")) { const v = $("[data-code]", root).value, msg = $("[data-msg]", root); try { navigator.clipboard.writeText(v).then(() => { msg.textContent = t.copied; }, () => { $("[data-code]", root).select(); }); } catch (er) { $("[data-code]", root).select(); } return; }
      if (e.target.closest("[data-load]")) {
        const say = (m) => { $("[data-msg]", root).textContent = m; }, cur = TB.cur;
        try {
          const tm = decodeTeam($("[data-codein]", root).value); TB.list.push(tm); TB.cur = TB.list.length - 1;
          try { renderTB(); } catch (er) { TB.list.pop(); TB.cur = cur; renderTB(); throw er; }   // erst zeichnen, dann speichern
          saveTB(); say(t.loaded);
        } catch (er) { say(t.bad); }
      }
    });
    root.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-slot]")) { e.preventDefault(); e.target.click(); } });
    root.addEventListener("change", (e) => {
      if (e.target.matches("[data-tsel]")) { TB.cur = +e.target.value; selSlot = null; saveTB(); renderTB(); return; }
      const a = e.target.closest("[data-acc]"); if (a) { const k = a.dataset.acc; ACC[k] = k === "training" ? a.value === "1" : Math.max(0, +a.value || 0); store.set("acc", ACC); renderTB(); }
    });
    root.addEventListener("input", (e) => {
      const s = e.target.closest(".bank2 input[data-f]"); if (!s) return;
      FB.q = s.value; store.set("fBank", FB); const pos = s.selectionStart; renderTB(); const n = $(".bank2 input[data-f]", root); n.focus(); try { n.setSelectionRange(pos, pos); } catch (er) {}
    });
    root.addEventListener("dragstart", (e) => {
      const pk = e.target.closest("[data-pick]"), sl = e.target.closest("[data-slot]");
      dropped = false;
      if (pk) { dragId = +pk.dataset.pick; dragFrom = null; } else if (sl) { const p = getP(team(), sl.dataset.slot); if (!p) return; dragId = p.id; dragFrom = sl.dataset.slot; root.classList.add("tb-dragout"); } else return;
      zieht = true;
      try { e.dataTransfer.setData("text/plain", String(dragId)); e.dataTransfer.effectAllowed = "move"; } catch (er) {}
    });
    root.addEventListener("dragover", (e) => { const sl = e.target.closest("[data-slot]"); if (sl && dragId) { e.preventDefault(); $$("[data-slot].drop", root).forEach((x) => x !== sl && x.classList.remove("drop")); sl.classList.add("drop"); } });
    root.addEventListener("dragleave", (e) => { const sl = e.target.closest("[data-slot]"); if (sl && !sl.contains(e.relatedTarget)) sl.classList.remove("drop"); });
    // 19.12.2026 (Emder): Ziehen auf einen besetzten Platz tauscht. Vorher lief das Drop-Ereignis nach dem Neuzeichnen weiter bis zum
    // document-Handler "rausziehen = entfernen" (Ziel hing nicht mehr im Baum) und löschte den getauschten Spieler.
    root.addEventListener("drop", (e) => { zieht = false; const sl = e.target.closest("[data-slot]"); if (sl && dragId) { e.preventDefault(); e.stopPropagation(); dropped = true; const id = dragId; dragId = null; dragFrom = null; place(id, sl.dataset.slot); } dragId = null; });
    // Spieler aus dem Feld/der Bank herausziehen = aus dem Team entfernen
    const outOver = (e) => { if (dragFrom && !e.target.closest("#tab-teambuilder [data-slot]")) { e.preventDefault(); try { e.dataTransfer.dropEffect = "move"; } catch (er) {} } };
    const outDrop = (e) => { zieht = false; if (dragFrom && e.target.isConnected && !e.target.closest("#tab-teambuilder [data-slot]")) { e.preventDefault(); dropped = true; const k = dragFrom; dragFrom = null; dragId = null; if (selSlot === k) selSlot = null; setP(team(), k, null); saveTB(); renderTB(); } };
    document.addEventListener("dragover", outOver); document.addEventListener("drop", outDrop);
    root.addEventListener("dragend", (e) => { zieht = false;
      // außerhalb des Fensters losgelassen → ebenfalls entfernen
      if (dragFrom && !dropped && e.dataTransfer && e.dataTransfer.dropEffect === "none" && getP(team(), dragFrom)) { if (selSlot === dragFrom) selSlot = null; setP(team(), dragFrom, null); saveTB(); renderTB(); }
      dragId = null; dragFrom = null; dropped = false; root.classList.remove("tb-dragout"); $$("[data-slot].drop", root).forEach((x) => x.classList.remove("drop")); });
  }

  /* ================================================================ Tier List */
  const TL_DEF = () => ({ rows: [["S", "#ff7f7f"], ["A", "#ffbf7f"], ["B", "#ffdf7f"], ["C", "#ffff7f"], ["D", "#bfff7f"], ["F", "#7fffff"]].map(([n, c], i) => ({ id: "r" + i, name: n, color: c, items: [] })) });
  let TL = store.get("tier", null); if (!TL || !Array.isArray(TL.rows)) TL = TL_DEF();
  const FT = store.get("fTier", { pos: [], rar: [] });
  let tlSel = null, tlEdit = null;
  const saveTL = () => store.set("tier", TL);
  function tlCard(c) { return headCard(c, `data-tc="${c.id}" draggable="true"`, "").replace('class="hc2"', 'class="hc2' + (tlSel === c.id ? " sel" : "") + '"'); }
  function renderTL() {
    const root = $("#tab-tierlist"); if (!root) return; if (later(root, renderTL)) return; settle(root);
    const t = u(), placed = new Set(TL.rows.flatMap((r) => r.items));
    const pool = CHARS.filter((c) => !placed.has(c.id) && (!FT.pos.length || FT.pos.includes(c.pos)) && (!FT.rar.length || FT.rar.includes(c.rarity)));
    root.innerHTML = `<p class="hint2">${t.tlHint}</p><div class="tl">${TL.rows.map((r, i) => `<div class="tl-row" data-row="${r.id}"><div class="tl-lab" style="--tc:${esc(r.color)}">${esc(r.name)}</div>
        <div class="tl-items" data-drop="${r.id}">${r.items.map((id) => charBy(id)).filter(Boolean).map(tlCard).join("")}</div>
        <div class="tl-ctl"><button type="button" data-tedit="${r.id}" aria-label="${t.edit}">⚙</button><button type="button" data-tup="${i}" aria-label="${t.up}">▲</button><button type="button" data-tdown="${i}" aria-label="${t.down}">▼</button></div>
        ${tlEdit === r.id ? `<div class="tl-edit"><label>${t.tlName} <input type="text" data-tname="${r.id}" value="${esc(r.name)}"></label><label>${t.tlColor} <input type="color" data-tcol="${r.id}" value="${esc(r.color)}"></label><button type="button" class="btn small" data-tdelrow="${r.id}">${t.del}</button><button type="button" class="btn small primary" data-tok>${t.ok}</button></div>` : ""}</div>`).join("")}</div>
      <p style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0"><button type="button" class="btn small" data-taddrow>${t.addTier}</button><button type="button" class="btn small" data-timg>${t.tlImg}</button><button type="button" class="btn small" data-treset>${t.tlReset}</button><span class="msg" data-tmsg></span></p>
      <div class="panel"><h3 class="sec" aria-level="2" style="margin-top:0">${t.tlPool} (${pool.length})</h3><div class="filters">${chipRow(t.pos, "pos", POS, FT.pos, (p) => p)}${chipRow(t.rar, "rar", RAR, FT.rar)}</div>
        <div class="tl-pool" data-drop="pool">${pool.map(tlCard).join("")}</div></div>`;
  }
  function tlMove(id, to) {
    id = +id; for (const r of TL.rows) r.items = r.items.filter((x) => x !== id);
    if (to !== "pool") { const r = TL.rows.find((x) => x.id === to); if (r) r.items.push(id); }
    tlSel = null; saveTL(); renderTL();
  }
  function bindTL() {
    const root = $("#tab-tierlist"); if (!root) return;
    let dragId = null;
    root.addEventListener("click", (e) => {
      const f = e.target.closest("[data-f][data-v]"); if (f) { toggleIn(FT[f.dataset.f], f.dataset.v); store.set("fTier", FT); renderTL(); return; }
      const card = e.target.closest("[data-tc]");
      if (card) { const id = +card.dataset.tc; tlSel = tlSel === id ? null : id; renderTL(); return; }
      const drop = e.target.closest("[data-drop]"); if (drop && tlSel) { tlMove(tlSel, drop.dataset.drop); return; }
      const ed = e.target.closest("[data-tedit]"); if (ed) { tlEdit = tlEdit === ed.dataset.tedit ? null : ed.dataset.tedit; renderTL(); return; }
      if (e.target.closest("[data-tok]")) { tlEdit = null; renderTL(); return; }
      const up = e.target.closest("[data-tup]"); if (up) { const i = +up.dataset.tup; if (i > 0) { [TL.rows[i - 1], TL.rows[i]] = [TL.rows[i], TL.rows[i - 1]]; saveTL(); renderTL(); } return; }
      const dn = e.target.closest("[data-tdown]"); if (dn) { const i = +dn.dataset.tdown; if (i < TL.rows.length - 1) { [TL.rows[i + 1], TL.rows[i]] = [TL.rows[i], TL.rows[i + 1]]; saveTL(); renderTL(); } return; }
      const dr = e.target.closest("[data-tdelrow]"); if (dr) { TL.rows = TL.rows.filter((r) => r.id !== dr.dataset.tdelrow); tlEdit = null; saveTL(); renderTL(); return; }
      if (e.target.closest("[data-taddrow]")) { TL.rows.push({ id: "r" + Date.now(), name: "?", color: "#aaaaaa", items: [] }); saveTL(); renderTL(); return; }
      if (e.target.closest("[data-treset]")) { TL = TL_DEF(); tlSel = null; tlEdit = null; saveTL(); renderTL(); return; }
      if (e.target.closest("[data-timg]")) tlImage();
    });
    root.addEventListener("change", (e) => {
      const n = e.target.closest("[data-tname]"); if (n) { const r = TL.rows.find((x) => x.id === n.dataset.tname); r.name = n.value || "?"; saveTL(); renderTL(); return; }
      const c = e.target.closest("[data-tcol]"); if (c) { const r = TL.rows.find((x) => x.id === c.dataset.tcol); r.color = c.value; saveTL(); renderTL(); }
    });
    root.addEventListener("dragstart", (e) => { const c = e.target.closest("[data-tc]"); if (c) { dragId = +c.dataset.tc; try { e.dataTransfer.setData("text/plain", String(dragId)); } catch (er) {} } });
    root.addEventListener("dragover", (e) => { const d = e.target.closest("[data-drop]"); if (d && dragId) { e.preventDefault(); $$("[data-drop].drop", root).forEach((x) => x !== d && x.classList.remove("drop")); d.classList.add("drop"); } });
    root.addEventListener("drop", (e) => { const d = e.target.closest("[data-drop]"); if (d && dragId) { e.preventDefault(); tlMove(dragId, d.dataset.drop); } dragId = null; });
    root.addEventListener("dragend", () => { dragId = null; $$("[data-drop].drop", root).forEach((x) => x.classList.remove("drop")); });
  }
  // Tier List als Bild (Canvas) und über die Download-Fähigkeit speichern
  // PNG speichern: normale Seite = Browser-Download, in Claude eingebettet = downloads-Fähigkeit
  async function saveBlob(blob, filename) {
    let DLc = null; try { DLc = await window.claude?.use?.("downloads"); } catch (e) { DLc = null; }
    if (!DLc && blob && !window.claude) { const a = document.createElement("a"), url = URL.createObjectURL(blob); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000); return true; }
    if (!DLc || !blob) return false;
    try { await DLc.save({ filename, data: new Uint8Array(await blob.arrayBuffer()) }); return true; } catch (e) { if (e && e.code === "declined") return null; return false; }
  }
  let h2iP = null;
  const h2i = () => h2iP || (h2iP = window.htmlToImage ? Promise.resolve(window.htmlToImage) : new Promise((res, rej) => { const s = document.createElement("script"); s.src = "lib/html-to-image.js"; s.onload = () => res(window.htmlToImage); s.onerror = () => { h2iP = null; rej(new Error("h2i")); }; document.head.appendChild(s); }));
  // "Team herunterladen" (12.12.2026): Aufstellung als Bild wie ein Screenshot – Spielfeld mit Feld + Libero + Coach, ohne Bank (Subs nur im CC-Sim)
  function shotName(tm) { const d = new Date(), z = (n) => String(n).padStart(2, "0"); return "HFH_Team_" + (String(tm.name || "Team").normalize("NFKD").replace(/[^\w\-]+/g, "_").replace(/^_+|_+$/g, "") || "Team") + "_" + d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate()) + ".png"; }
  // mode "copy" (15.12.2026): Bild in die Zwischenablage, damit man es direkt in Discord einfügen kann; geht das nicht, Download
  async function teamShot(mode) {
    const root = $("#tab-teambuilder"), t = u(), tm = team(), msg = $("[data-shotmsg]", root), btns = $$("[data-tshot],[data-tcopy]", root);
    const court = $(".court2", root); if (!court) return;
    if (msg) msg.textContent = t.shotWait; btns.forEach((b) => { b.disabled = true; });
    const W = 1280, box = document.createElement("div");
    box.className = "tshot-box"; box.style.cssText = "position:fixed;left:-20000px;top:0;width:" + W + "px;padding:14px;background:#13131b;border-radius:16px;box-sizing:border-box;font-family:var(--f-display,sans-serif)";
    const head = document.createElement("div");
    head.style.cssText = "display:flex;justify-content:space-between;align-items:baseline;gap:12px;color:#eaf6f8;margin:0 4px 10px;font:800 26px var(--f-display,sans-serif)";
    head.innerHTML = `<span>${esc(tm.name || "")}</span><span style="font:600 15px var(--f-display,sans-serif);color:#9fd3dc">fly-high-hub.pages.dev · Team Builder</span>`;
    const cl = court.cloneNode(true); cl.classList.add("tshot");
    cl.querySelectorAll(".bench2,.rot,.cc-rm,.cc-edit,.cc-memadd").forEach((x) => x.remove());
    cl.querySelectorAll(".sel,.drop").forEach((x) => x.classList.remove("sel", "drop"));
    cl.querySelectorAll(".cc:not(.full)").forEach((x) => x.style.visibility = "hidden");
    box.appendChild(head); box.appendChild(cl); root.appendChild(box);
    const blobP = (async () => {
      const lib = await h2i();
      await Promise.all([...box.querySelectorAll("img")].map((im) => im.complete ? 0 : new Promise((r) => { im.onload = im.onerror = r; })));
      const opt = { pixelRatio: 2, cacheBust: false, backgroundColor: "#13131b", width: W, height: box.offsetHeight, style: { left: "0", top: "0", position: "static" } };
      await lib.toBlob(box, opt);               // erster Lauf lädt Bilder (Safari braucht das)
      return lib.toBlob(box, opt);
    })();
    // ClipboardItem mit dem Bild als Promise: der Aufruf muss noch im Klick passieren (Safari)
    const C = navigator.clipboard, canCopy = mode === "copy" && C && C.write && typeof window.ClipboardItem === "function" && window.isSecureContext;
    const copyP = canCopy ? C.write([new window.ClipboardItem({ "image/png": blobP })]).then(() => true, (e) => { console.warn("teamShot copy", e); return false; }) : Promise.resolve(false);
    try {
      knipst = true; const blob = await blobP;
      if (await copyP) { if (msg) msg.textContent = t.shotCopied; return; }
      const ok = await saveBlob(blob, shotName(tm));
      if (msg) msg.textContent = ok ? (mode === "copy" ? t.shotNoCopy : t.shotOk) : ok === null ? "" : t.shotBad;
    } catch (e) { console.warn("teamShot", e); if (msg) msg.textContent = t.shotBad; }
    finally { knipst = false; box.remove(); btns.forEach((b) => { b.disabled = false; }); }
  }
  async function tlImage() {
    const t = u(), msg = $("[data-tmsg]"), S2 = 64, G = 4, LW = 110, W = 1100, perRow = Math.floor((W - LW - G) / (S2 + G));
    const rowsH = TL.rows.map((r) => Math.max(1, Math.ceil(r.items.length / perRow)) * (S2 + G) + G);
    const Hh = rowsH.reduce((a, b) => a + b + 4, 0) + 40;
    const cv = document.createElement("canvas"); cv.width = W; cv.height = Hh; const g = cv.getContext("2d");
    g.fillStyle = "#13131b"; g.fillRect(0, 0, W, Hh);
    const load = (src) => new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
    let y = 0;
    for (let i = 0; i < TL.rows.length; i++) {
      const r = TL.rows[i], h = rowsH[i];
      g.fillStyle = r.color; g.fillRect(0, y, LW, h); g.fillStyle = "#0f0f15"; g.font = "italic 800 26px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(r.name, LW / 2, y + h / 2, LW - 10);
      g.fillStyle = "#202031"; g.fillRect(LW, y, W - LW, h);
      for (let j = 0; j < r.items.length; j++) { const im = await load(img.head(r.items[j])); const x = LW + G + (j % perRow) * (S2 + G), yy = y + G + Math.floor(j / perRow) * (S2 + G); if (im) g.drawImage(im, x, yy, S2, S2 * 156 / 140 > S2 ? S2 : S2); }
      y += h + 4;
    }
    g.fillStyle = "#9fd3dc"; g.font = "600 14px sans-serif"; g.textAlign = "right"; g.fillText("HFH Wiki · Tier List", W - 10, Hh - 16);
    const blob = await new Promise((res) => cv.toBlob(res, "image/png"));
    let DLc = null; try { DLc = await window.claude?.use?.("downloads"); } catch (e) { DLc = null; }
    // Normale Webseite (nicht in Claude eingebettet): gewöhnlicher Browser-Download statt der Meldung "geht hier nicht"
    if (!DLc && blob && !window.claude) { const a = document.createElement("a"), url = URL.createObjectURL(blob); a.href = url; a.download = "HFH_Tier_List.png"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000); msg.textContent = t.tlSaved; return; }
    if (!DLc || !blob) { msg.textContent = t.tlNoDl; return; }
    try { await DLc.save({ filename: "HFH_Tier_List.png", data: new Uint8Array(await blob.arrayBuffer()) }); msg.textContent = t.tlSaved; } catch (e) { msg.textContent = e && e.code === "declined" ? "" : t.tlNoDl; }
  }

  /* ================================================================ Verdrahtung */
  function bindSimple() {
    const pr = $("#tab-players"); if (pr) { bindFilters(pr, FP, "fPlayers", renderPlayers); pr.addEventListener("click", (e) => { const c = e.target.closest("[data-char]"); if (c) { if (c.dataset.jump && window.HFHW) window.HFHW.jump = c.dataset.jump; HFHLade.geh("player-" + c.dataset.char); } }); }
    const mr = $("#tab-memories"); if (mr) { bindFilters(mr, FM, "fMem", renderMemories); mr.addEventListener("click", (e) => { const c = e.target.closest("[data-mem]"); if (c) HFHLade.geh("memory-" + c.dataset.mem); }); }
    const cr = $("#tab-coaches"); if (cr) cr.addEventListener("click", (e) => { const c = e.target.closest("[data-coach]"); if (c) HFHLade.geh("coach-" + c.dataset.coach); });
  }
  function labels() {
    const t = u(), set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    set("secTeam", t.team); set("tabTB", t.tb); set("tabPl", t.pl); set("tabMem", t.mem); set("tabCo", t.co); set("tabTL", t.tl); set("advLbl", t.adv);
    const sel = document.querySelector('.tab[aria-selected="true"]'); if (sel) { set("pageTitle", sel.textContent); document.title = sel.textContent + " · HFH Wiki"; }
  }
  // Unterseiten, die gerade nicht zu sehen sind, werden erst beim Öffnen aufgebaut (spart beim Start Zeit und Bilder), und erst mit den vollen Daten.
  const laterQ = new Map();
  function later(root, fn) { if (root.hidden || !ganz) { laterQ.set(root, fn); return true; } laterQ.delete(root); return false; }
  // Die Startseite kommt mit lib/hfh-kern.js aus. Ist lib/hfh-data.js da, füllt voll() dieselben Objekte auf: D, CHARS, MEMS … zeigen weiter
  // darauf. Nach id statt nach Stelle, falls zwischen beiden Dateien ein Update lag. Ruft HFHLade (index.html) auf.
  function voll() {
    GTR = window.HFH_GTR || {};
    const R = window.HFH_RAW; if (ganz || R === D) return; ganz = true; Object.setPrototypeOf(D, Object.prototype);
    for (const k of Object.keys(R)) {
      if (!Array.isArray(D[k])) { D[k] = R[k]; continue; }
      const m = new Map(D[k].map((x) => [x.id, x]));
      D[k].splice(0, D[k].length, ...R[k].map((x) => (m.has(x.id) ? Object.assign(Object.setPrototypeOf(m.get(x.id), Object.prototype), x) : x)));
    }
    H.loadData(D); window.HFH_RAW = D; TAGS = alleTags();
    CHARS.splice(0, CHARS.length, ...charSort()); MEMS.splice(0, MEMS.length, ...memSort());
  }
  // Steht der Cursor noch in einem Feld, wird die Eingabe erst übernommen und dann neu gezeichnet. Sonst meldet der Browser sie, während er das Feld
  // entfernt, und die Seite zeichnet sich mitten im Zeichnen ein zweites Mal (Seitenfehler). Suchfelder ([data-f]) übernehmen schon jeden Buchstaben.
  function settle(root) { const a = document.activeElement; if (a && root.contains(a) && !a.matches("[data-f]")) a.blur(); }
  addEventListener("hashchange", () => { for (const [root, fn] of [...laterQ]) if (!root.hidden) fn(); });
  function renderAll() { if (!modal.hidden) settle(modal); labels(); renderPlayers(); renderMemories(); renderCoaches(); renderTB(); renderTL(); if (modalRender && !modal.hidden) modalRender($(".mb", modal)); if (window.HFHW) window.HFHW.render(); }
  // Erweiterter Modus
  const sw = document.getElementById("advSw");
  function setAdv(on) { document.body.classList.toggle("adv", on); if (sw) sw.setAttribute("aria-checked", String(on)); store.set("adv", on); renderTB(); }
  if (sw) sw.addEventListener("click", () => setAdv(!adv()));
  document.body.classList.toggle("adv", !!store.get("adv", false)); if (sw) sw.setAttribute("aria-checked", String(adv()));
  bindSimple(); bindTB(); bindTL(); renderAll();
  // Memory-Namen wie im HFH-Builder: kurze Namen mittig; lange laufen als Laufschrift von rechts nach links
  // (1 s stehen, nach links hinauslaufen, 1 s Pause, von rechts wieder hereinlaufen), 40 px pro Sekunde
  let mcT = 0;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function fitMemNames() {
    $$(".mc-name").forEach((el) => {
      const u = el.clientWidth, sp = el.firstElementChild; if (!u || !sp) return;
      if (el.dataset.w === String(u) && el.dataset.t === sp.textContent) return;
      el.dataset.w = u; el.dataset.t = sp.textContent;
      sp.getAnimations().forEach((a) => a.cancel());
      const f = sp.scrollWidth, run = f > u - 2;
      el.classList.toggle("run", run);
      if (!run || still) return;
      const V = 40, tOut = f / V, tIn = u / V, T = 1 + tOut + 1 + tIn, o = (t) => Math.min(1, t / T);
      sp.animate([
        { transform: "translateX(0)", offset: 0 }, { transform: "translateX(0)", offset: o(1) },
        { transform: `translateX(${-f}px)`, offset: o(1 + tOut) }, { transform: `translateX(${-f}px)`, offset: o(2 + tOut) - 0.0001 },
        { transform: `translateX(${u}px)`, offset: o(2 + tOut) }, { transform: "translateX(0)", offset: 1 }
      ], { duration: T * 1000, iterations: Infinity, easing: "linear" });
    });
  }
  const fitSoon = () => { clearTimeout(mcT); mcT = setTimeout(fitMemNames, 60); };
  new MutationObserver(fitSoon).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] });
  addEventListener("resize", fitSoon); fitSoon();

  // Wiki: Einträge öffnen als eigene Artikelseite (#player-ID usw.), Hilfsfunktionen für lib/wiki.js
  const goArt = (k, id) => HFHLade.geh(k + "-" + id);
  window.HFHB = { relang: renderAll, voll, gtr: () => { GTR = window.HFH_GTR || {}; renderAll(); }, openPlayer: (id) => goArt("player", id), openMem: (id) => goArt("memory", id), openCoach: (id) => goArt("coach", id),
    playerModal, memModal, coachModal,
    _: { H, D, L, LOC, nf, esc, u, gt, cName, nameParts, fill, maxLv, img, ui, orb, posIc, specIc, headCard, posN, stN, specN, charBy, CHARS, MEMS, radar, paText, POS, RAR, SPEC, SCHOOLS, store } };
})();
