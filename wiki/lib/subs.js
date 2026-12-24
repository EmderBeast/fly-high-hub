/* Wiki-Seite "Substitutions" (#wiki/substitutions, 14.12.2026): Was bleibt, wenn ein Spieler ausgewechselt wird?
   Quelle der Regeln: Garena-Mitschnitte (Private Server skills.py), Spieltabellen (skill.json: ComeOnPlayer, ToPosition, PlayerPosition),
   Spielertests und der CC-Simulator. Jede Zeile nennt ihre Quelle (src):
   cap = Mitschnitt echter Matches, game = im Spiel getestet, tab = Spieltabelle, obs = Spielertest/Beobachtung, open = ungeklärt.
   Die Texte sind die Grundlage für den Bot/Web-Chat: tools/wissen/auswechslung.cjs macht daraus einen Eintrag (node tools/wissen/build.cjs).
   Öffentlich: nie echte Namen, nur "Emder". */
window.HFH_SUBS = {
  v: "2026-12-23",
  // Beispiele: Karte, Teil, Quelle; Text je Sprache in ex[i]
  rows: [
    { id: 5104, part: "R2", src: "cap" },
    { id: 6001, part: "R4", src: "cap" },
    { id: 5103, part: "R2", src: "cap" },
    { id: 5802, part: "S3", src: "cap" },
    { id: 5102, part: "S3", src: "game" },
    { id: 5506, part: "S1", src: "cap" },
    { id: 5003, part: "R4", src: "tab" },
    { id: 5304, part: "R4", src: "tab" },
    { id: 5203, part: "S2", src: "cap" },
    { id: 5601, part: "R4", src: "tab" },
    { id: 5901, part: "S3", src: "tab" },
    { id: 1104, part: "S3", src: "tab" },
    { id: 5506, part: "S3", src: "tab" },
    { id: 1109, part: "S3", src: "cap" }
  ],
  en: {
    tab: "Substitutions",
    h: "What stays when a player is subbed off?",
    intro: "Which skill, resonance, bond and memory effects keep working after a player leaves the court, and which stop. Built from captures of real Garena matches, the game tables and in-game tests. Every line says where it comes from.",
    tldrH: "Short answer",
    tldr: [
      ["Buffs and debuffs he already gave stay until they run out (their touches, net crossings, rounds or sets). Subbing him off does not take them away, unless a part of his skill removes them on purpose.", "cap"],
      ["Anything worded \"while he is on the court\" stops at once: no new stacks, no new procs, no heal at round end, no aura. Stacks already handed out stay.", "cap"],
      ["Some parts end exactly when he leaves (\"until he leaves the court\"), a few trigger when he leaves, and a few only work while he sits on the bench.", "tab"],
      ["Bonds are checked again from the next rally: a bond needs its members on the court (6 + libero). Bond buffs that are already running stay.", "cap"],
      ["A memory works only while its wearer is on the court. Stacks it already gave (e.g. Daichi SSR, Futakuchi After-School, Bokuto UR memories) stay.", "obs"],
      ["Team Morale he gained for the team stays. A running Team Morale Awakening goes on.", "cap"]
    ],
    readH: "How to read the skill text",
    readCols: ["Wording", "What happens after the sub"],
    read: [
      ["\"While X is on the court …\"", "Stops when he leaves (game table: condition ComeOnPlayer). What it already gave to others stays for its duration."],
      ["\"… until X leaves the court\"", "Removed the moment he leaves (game table: remove on ToPosition 3)."],
      ["\"When X leaves the court …\"", "Triggers when he goes off (ToPosition 3): when he is subbed off (44 of 44 recorded cases) and also when the libero takes his place (52 of 52), already at kick-off."],
      ["\"While X is on the bench …\"", "Only works while he is NOT on the court (PlayerPosition without a row)."],
      ["\"When X enters the court …\"", "Triggers when he comes on (ToPosition 4), so a sub-in gives it again, and so does coming back after the libero (only 1 recorded case). Whoever starts behind the libero does not get it at kick-off (0 of 13). Some parts only on the first entry."],
      ["\"… for N touches / net crossings / rounds / sets\"", "Keeps running for that time, also after he is gone."],
      ["Nothing about the court", "Watch out: the game tables sometimes have no on-court check although the text says \"on the court\" (see examples). Then it also works from the bench."]
    ],
    exH: "Examples",
    exCols: ["Player", "Part", "After he is subbed off", "Source"],
    ex: [
      "Text says \"while on court … Basic Stats +10 %, up to 30 %\". The stacks he already gave stay on all players after he leaves (JP capture). He just can't add new ones.",
      "Strength/Spirit share for your players is given at match start for the whole set, so it keeps working after he is subbed off.",
      "The +5 % Power/Quick ATK stacks he gave stay (they even reach block players on the bench). The \"while on court\" parts (always-crit spike, round-start buffs) stop.",
      "[Scoring Ace] parts that start at round start stop after the sub-out (Global capture).",
      "The stamina heal \"at the end of each round for 4 rounds\" stops when he is subbed off, even if the 4 rounds are not over (tested in game).",
      "The [Spirited] set buff he already has stays; Morale only counts while he is on the court.",
      "When he leaves, the [Fortified] stacks are removed from the opponents.",
      "Awareness −100 % / Strength +60 % on your players lasts \"until he leaves the court\" and is removed then.",
      "When he leaves (after using his Jump Serve on court): your players get +5 % ATK/DEF Technique (+10 % more with 3+ [Resilient Block]) until he comes back. The libero taking his place triggers it too (12 of 12 captures).",
      "The first time he leaves, the player who comes in gets +15 % DEF Technique for 1 turn and his next receive can't lose the point and is Critical.",
      "[Yearning] stacks are only gained while he is on the BENCH; a typical \"start on bench, sub in later\" card.",
      "+Team Morale every time he enters the court.",
      "Text says \"only on the court\", but the game table has no on-court check: works from the bench too (once per cooldown). No capture with him on the bench yet.",
      "Text says \"while he is on the court\", but table part 11093131 has no on-court check: the stacks keep coming from the bench."
    ],
    secs: [
      { h: "Bonds", items: [
        ["A deployment bond is active when enough of its members are in the first 7 places (6 on court + libero). Bench players don't count.", "cap"],
        ["After a substitution the game sends the new list of active bonds; it counts from the next rally. Subbing a member in can switch a bond on, subbing one off can switch it off.", "cap"],
        ["Bond buffs that are already running are NOT removed when the bond switches off; they run out normally.", "cap"],
        ["Substitutions of the opponent do not change your bonds.", "cap"]
      ] },
      { h: "Memories", items: [
        ["A memory only works while the player who wears it is on the court.", "obs"],
        ["Stacks it already gave stay after he leaves (tested for the Daichi SSR, Futakuchi After-School and Bokuto UR memories).", "obs"],
        ["Bokuto UR memory: the extra Awakening touches count once he has been on the court, also after he left.", "obs"]
      ] },
      { h: "Libero swaps", items: [
        ["The libero coming in for a back-row player is not a substitution: it does not use one of the 4 subs.", "tab"],
        ["But it does count as leaving the court: \"when he leaves the court\" parts trigger when the libero takes his place (52 of 52 recorded cases, all cards alike), also right at kick-off. Most of these matches are not Club Contest.", "cap"],
        ["While the libero stands in for him he is not on the court, so his \"while on the court\" parts pause (at 5,776 round starts behind the libero not one triggered) and come back when he returns.", "cap"],
        ["The libero only plays on 5 and 6. When the rotation takes him to the front row, he goes out and the player he replaced comes back.", "cap"],
        ["Two players of his role stand on 5 and 6 (usually two middle blockers): he replaces the one with the lower Receive, no matter which of the two spots. All 30 recorded matches with this case fit, but they only show the kick-off and a few different lineups.", "cap"]
      ] },
      { h: "Team Morale and Awakening", items: [
        ["Morale he gained for the team stays in the team bar.", "cap"],
        ["A running Team Morale Awakening goes on for all its touches.", "cap"],
        ["Morale effects \"while X is on the court\" (Nishinoya, Bokuto, Konoha School Festival …) stop with him.", "tab"]
      ] }
    ],
    openH: "Not settled yet",
    open: [
      "Do cooldowns of a player on the bench keep running? It fits the captures slightly better if they do; the CC simulator assumes they stand still for Konoha (School Festival). No clean capture.",
      "Konoha (School Festival) S3 from the bench: once or several times per match? No capture with him on the bench.",
      "One player report says Aone (After-School) R4 keeps working after a sub-out; not tested."
    ],
    srcH: "Sources",
    src: { cap: ["Capture", "Seen in recorded server data of real Garena matches."], game: ["Game test", "Checked in the game."], tab: ["Game table", "From the game's skill tables (conditions on the court / leaving / bench), no capture yet."], obs: ["Player test", "Tested by players in the game, no capture."], open: ["Open", "Not settled."] },
    more: "Want to check one player? The player pages show each part's source, and the full list is on Data sources.",
    moreLink: "Data sources"
  },
  de: {
    tab: "Auswechslung",
    h: "Was bleibt, wenn ein Spieler ausgewechselt wird?",
    intro: "Welche Effekte von Skills, Resonanzen, Bonds und Memories weiterlaufen, wenn ein Spieler vom Feld geht, und welche aufhören. Grundlage sind Mitschnitte echter Garena-Matches, die Spieltabellen und Tests im Spiel. Jede Zeile nennt ihre Quelle.",
    tldrH: "Kurz gesagt",
    tldr: [
      ["Buffs und Debuffs, die er schon verteilt hat, bleiben, bis sie ablaufen (Ballkontakte, Netzüberquerungen, Runden oder Sätze). Das Auswechseln nimmt sie nicht weg, außer ein Teil seines Skills entfernt sie ausdrücklich.", "cap"],
      ["Alles mit \"while he is on the court\" hört sofort auf: keine neuen Stacks, keine neuen Auslöser, keine Heilung am Rundenende, keine Aura. Schon verteilte Stacks bleiben.", "cap"],
      ["Manche Teile enden genau beim Verlassen (\"until he leaves the court\"), ein paar lösen beim Verlassen aus, und ein paar wirken nur, solange er auf der Bank sitzt.", "tab"],
      ["Bonds werden ab der nächsten Rally neu geprüft: ein Bond braucht seine Mitglieder auf dem Feld (6 + Libero). Laufende Bond-Buffs bleiben.", "cap"],
      ["Eine Memory wirkt nur, solange ihr Träger auf dem Feld steht. Schon gegebene Stacks (z. B. Memories von Daichi SSR, Futakuchi After-School, Bokuto UR) bleiben.", "obs"],
      ["Team Morale, die er fürs Team geholt hat, bleibt. Eine laufende Team Morale Awakening läuft weiter.", "cap"]
    ],
    readH: "So liest du den Skilltext",
    readCols: ["Formulierung", "Was nach dem Wechsel passiert"],
    read: [
      ["\"While X is on the court …\"", "Hört auf, wenn er geht (Spieltabelle: Bedingung ComeOnPlayer). Was es anderen schon gegeben hat, bleibt für seine Dauer."],
      ["\"… until X leaves the court\"", "Wird entfernt, sobald er geht (Spieltabelle: Entfernen bei ToPosition 3)."],
      ["\"When X leaves the court …\"", "Löst aus, wenn er rausgeht (ToPosition 3): wenn er ausgewechselt wird (44 von 44 Fällen in Mitschnitten) und auch, wenn der Libero für ihn kommt (52 von 52), schon beim Anpfiff."],
      ["\"While X is on the bench …\"", "Wirkt nur, solange er NICHT auf dem Feld ist (PlayerPosition ohne Reihe)."],
      ["\"When X enters the court …\"", "Löst aus, wenn er kommt (ToPosition 4); eine Einwechslung gibt es also wieder, ebenso die Rückkehr nach dem Libero (nur 1 Fall im Mitschnitt). Wer beim Anpfiff hinter dem Libero steht, bekommt es da noch nicht (0 von 13). Manche Teile nur beim ersten Mal."],
      ["\"… for N touches / net crossings / rounds / sets\"", "Läuft so lange weiter, auch wenn er schon weg ist."],
      ["Kein Wort zum Feld", "Achtung: Die Spieltabellen haben manchmal keine Feld-Prüfung, obwohl der Text \"on the court\" sagt (siehe Beispiele). Dann wirkt es auch von der Bank."]
    ],
    exH: "Beispiele",
    exCols: ["Spieler", "Teil", "Nachdem er ausgewechselt ist", "Quelle"],
    ex: [
      "Text: \"while on court … Basic Stats +10 %, bis 30 %\". Die schon gegebenen Stacks bleiben bei allen, wenn er geht (JP-Mitschnitt). Nur neue kommen nicht dazu.",
      "Der Anteil an Stärke/Geist für deine Spieler kommt beim Matchstart für den ganzen Satz und wirkt deshalb nach dem Auswechseln weiter.",
      "Die +5 % Kraft-/Schnellangriff-Stacks, die er verteilt hat, bleiben (sie erreichen sogar Block-Spieler auf der Bank). Die \"while on court\"-Teile (Spike immer kritisch, Buffs zum Rundenstart) hören auf.",
      "Die [Scoring Ace]-Teile, die zum Rundenstart kommen, hören nach dem Auswechseln auf (Global-Mitschnitt).",
      "Die Ausdauer-Heilung \"am Ende jeder Runde für 4 Runden\" hört auf, wenn er ausgewechselt wird, auch wenn die 4 Runden nicht vorbei sind (im Spiel getestet).",
      "Der [Spirited]-Satz-Buff, den er schon hat, bleibt; Moral zählt nur, solange er auf dem Feld ist.",
      "Wenn er geht, werden die [Fortified]-Stacks bei den Gegnern entfernt.",
      "Wahrnehmung −100 % / Stärke +60 % bei deinen Spielern gilt \"until he leaves the court\" und wird dann entfernt.",
      "Wenn er geht (und auf dem Feld seinen Sprungaufschlag benutzt hat): deine Spieler bekommen +5 % Angriffs-/Abwehrtechnik (+10 % mehr ab 3 [Resilient Block]), bis er zurückkommt. Kommt der Libero für ihn, löst es auch aus (12 von 12 Mitschnitten).",
      "Beim ersten Verlassen bekommt der eingewechselte Spieler +15 % Abwehrtechnik für 1 Turn, und seine nächste Annahme kann keinen Punkt verlieren und ist kritisch.",
      "[Yearning]-Stacks gibt es nur, solange er auf der BANK sitzt; typische Karte für \"auf der Bank starten, später einwechseln\".",
      "+Team Morale jedes Mal, wenn er das Feld betritt.",
      "Text: \"nur auf dem Feld\", aber die Spieltabelle hat keine Feld-Prüfung: wirkt auch von der Bank (einmal je Abklingzeit). Noch kein Mitschnitt mit ihm auf der Bank.",
      "Text: \"while he is on the court\", aber Tabellenteil 11093131 hat keine Feld-Prüfung: die Stacks kommen auch von der Bank."
    ],
    secs: [
      { h: "Bonds", items: [
        ["Ein Aufstellungs-Bond ist aktiv, wenn genug Mitglieder auf den ersten 7 Plätzen stehen (6 auf dem Feld + Libero). Die Bank zählt nicht.", "cap"],
        ["Nach einem Wechsel schickt das Spiel die neue Liste der aktiven Bonds; sie gilt ab der nächsten Rally. Ein Mitglied einwechseln kann einen Bond anschalten, eins auswechseln kann ihn ausschalten.", "cap"],
        ["Laufende Bond-Buffs werden beim Ausschalten NICHT entfernt, sie laufen normal ab.", "cap"],
        ["Wechsel des Gegners ändern deine Bonds nicht.", "cap"]
      ] },
      { h: "Memories", items: [
        ["Eine Memory wirkt nur, solange ihr Träger auf dem Feld steht.", "obs"],
        ["Schon gegebene Stacks bleiben, wenn er geht (getestet mit den Memories von Daichi SSR, Futakuchi After-School und Bokuto UR).", "obs"],
        ["Bokuto-UR-Memory: die zusätzlichen Awakening-Kontakte zählen, sobald er einmal auf dem Feld war, auch nachdem er gegangen ist.", "obs"]
      ] },
      { h: "Libero-Tausch", items: [
        ["Der Libero, der für einen Hinterfeldspieler kommt, ist keine Auswechslung: er verbraucht keinen der 4 Wechsel.", "tab"],
        ["Er zählt aber als Verlassen: Teile mit \"when he leaves the court\" lösen aus, wenn der Libero für den Spieler kommt (52 von 52 Fällen in Mitschnitten, bei allen Karten gleich), auch gleich beim Anpfiff. Die meisten dieser Matches sind kein Club Contest.", "cap"],
        ["Solange der Libero für ihn steht, ist er nicht auf dem Feld: seine \"while on the court\"-Teile pausieren (bei 5.776 Rundenstarts hinter dem Libero kam keiner) und kommen zurück, wenn er wiederkommt.", "cap"],
        ["Der Libero spielt nur auf 5 und 6. Bringt ihn die Rotation nach vorn, geht er raus und der ersetzte Spieler kommt zurück.", "cap"],
        ["Stehen zwei Spieler seiner Rolle auf 5 und 6 (meist zwei Mittelblocker), ersetzt er den mit weniger Receive, egal auf welchem der beiden Plätze. Alle 30 Mitschnitte mit diesem Fall passen dazu, sie zeigen aber nur den Anpfiff und wenige verschiedene Aufstellungen.", "cap"]
      ] },
      { h: "Team Morale und Awakening", items: [
        ["Moral, die er fürs Team geholt hat, bleibt im Balken.", "cap"],
        ["Eine laufende Team Morale Awakening läuft mit allen Kontakten weiter.", "cap"],
        ["Moral-Effekte \"while X is on the court\" (Nishinoya, Bokuto, Konoha School Festival …) hören mit ihm auf.", "tab"]
      ] }
    ],
    openH: "Noch nicht geklärt",
    open: [
      "Laufen Abklingzeiten auf der Bank weiter? Das passt etwas besser zu den Mitschnitten; der CC-Simulator nimmt für Konoha (School Festival) an, dass sie stehen. Kein sauberer Mitschnitt.",
      "Konoha (School Festival) S3 von der Bank: einmal oder mehrmals pro Match? Kein Mitschnitt mit ihm auf der Bank.",
      "Ein Spieler meldet, dass Aone (After-School) R4 nach dem Auswechseln weiterwirkt; nicht getestet."
    ],
    srcH: "Quellen",
    src: { cap: ["Mitschnitt", "In aufgezeichneten Serverdaten echter Garena-Matches gesehen."], game: ["Im Spiel getestet", "Im Spiel geprüft."], tab: ["Spieltabelle", "Aus den Skill-Tabellen des Spiels (Bedingung Feld / Verlassen / Bank), noch kein Mitschnitt."], obs: ["Spielertest", "Von Spielern im Spiel getestet, kein Mitschnitt."], open: ["Offen", "Nicht geklärt."] },
    more: "Einen Spieler genau prüfen? Die Spielerseiten zeigen die Quelle jedes Teils, die ganze Liste steht unter Herkunft.",
    moreLink: "Herkunft"
  }
};
