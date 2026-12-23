/* Pull-Planer im Diamanten-Rechner (13.12.2026, Idee nach valkren.app "Economy"; Simulation 16.12.2026):
   Kommende SP-Banner (Global) untereinander, je Banner "Will ich": 1–5 Kopien oder "bis Zug 200" (Gratis-Kopie).
   Simuliert die Züge (Monte Carlo, fester Seed): SP-Tickets zuerst, Pity läuft über alle SP-Banner weiter und fängt nach jedem SP-Treffer bei 0 an.
   Banner-Meilensteine aus lotterytimerewardconfig (Global, SP-Banner Typ 13): Zug 10 = 2 SP-Tickets, Zug 50 = 5 SP-Tickets,
   Zug 200 = Gratis-Kopie des Banner-Spielers (setzt die Pity nicht zurück), Kaffeemilch-Gutscheine bei 160/240/280/320/360.
   17.12.2026 (Emder): ALLE kumulativen Banner-Belohnungen je Banner-Art (Tabelle lotterytimerewardconfig, Global 16.11., deckt sich mit
   Emders Screenshot vom SP-Banner): SP (Typ 13) bis Zug 600, UR (Typ 9) bis Zug 400 mit zweiter Gratis-Kopie. Zieh-Tickets gehen sofort in
   den Vorrat ihrer Banner-Art (SP-Tickets nur SP, UR-Tickets nur UR), Milch-Gutscheine werden gesammelt: 20 = 1 Milch = so viel wie eine Kopie
   (Kaffeemilch für SP-Spieler aus SP-Bannern, Bananenmilch für UR-Spieler aus UR-Bannern). Dazu Memory-Tickets, SSR-Auswahlpakete, Boost-Pakete.
   23.12.2026: Eine weitere Kopie (oder Milch) hebt einen Skill um eine Stufe, erst zwei sind eine Resonanz-Stufe. Vorher stand hier und in den
   Texten "1 Milch = 1 Resonanz-Stufe". Die Kopien je Stufe stehen jetzt über der Banner-Liste (cop).
   Diamanten am letzten Banner-Tag kommen aus dem Diamanten-Rechner (Stand + Einnahmen), davon gehen die Ausgaben des Laufs ab.
   Banner: Release-Plan (Global-Daten, Start 06:00 UTC); ohne Global-Datum ≈ geschätzt aus dem Japan-Abstand. */
(function () {
  "use strict";
  const KEY = "hfh-pullplan-v1", PULL = 150, CAP = 140, RUNS = 4000, MILK = 20;
  // Kumulative Banner-Belohnungen [Zug, Belohnung, Menge] aus lotterytimerewardconfig (Global). tix = Zieh-Tickets der eigenen Banner-Art,
  // free = Gratis-Kopie des Banner-Spielers, cv/bv = Kaffee-/Bananenmilch-Gutscheine, mem = Memory-Tickets (9901), ssr = SSR-Auswahlpaket,
  // mb = Memory-Boost-Auswahlpaket (990000016), pb = Spieler-Boost-Auswahlpaket (990000017)
  const REW = {
    SP: [[10, "tix", 2], [20, "mem", 5], [50, "tix", 5], [80, "mem", 10], [120, "ssr", 1], [160, "cv", 5], [200, "free", 1], [240, "cv", 2],
      [280, "cv", 3], [320, "cv", 5], [360, "cv", 5], [420, "mem", 20], [480, "mb", 1], [600, "pb", 1]],
    UR: [[10, "tix", 2], [20, "mem", 5], [50, "tix", 5], [80, "mem", 5], [120, "ssr", 1], [160, "bv", 5], [200, "free", 1], [210, "tix", 2],
      [220, "mem", 5], [250, "tix", 5], [280, "mem", 5], [320, "ssr", 1], [360, "bv", 5], [400, "free", 1]] };
  const RMAP = {}; for (const k in REW) { RMAP[k] = {}; REW[k].forEach(([n, it, q]) => (RMAP[k][n] = RMAP[k][n] || []).push([it, q])); }
  const ITEMS = ["tix", "free", "mem", "ssr", "cv", "bv", "mb", "pb"];
  const OPTS = { SP: ["1", "2", "3", "4", "5", "200", "360", "600"], UR: ["1", "2", "3", "4", "5", "200", "400"] };
  const ALLOPTS = ["1", "2", "3", "4", "5", "200", "360", "400", "600"];
  const isPulls = (w) => +w >= 100; // "200"/"360"/"400"/"600" = bis zu diesem Zug ziehen, sonst Kopien
  const T = {
    de: { game: (d) => `Tickets, Pity und Diamanten aus dem Spiel übernommen (Login ${d}). Wieder lesen: App „Fly High Hub“ → Konto jetzt lesen.`, live: "läuft", h: "Pull-Planer: Züge für kommende Banner simulieren",
      intro: "Wähl bei jedem Banner, wie viele Kopien du willst. Der Planer spielt deine Züge 4.000-mal durch: mit deiner Pity, die über alle SP-Banner weiterläuft, deinen Tickets, den Banner-Belohnungen (Zug 10, 50 und die Gratis-Kopie bei Zug 200) und den Diamanten, die du bis zum Banner-Ende hast.",
      tix: "SP-Tickets schon da", pity: "Pity jetzt (Züge seit dem letzten SP)", res: "Diamanten-Reserve (nie darunter)",
      o: { "1": "1 Kopie", "2": "2 Kopien", "3": "3 Kopien", "4": "4 Kopien", "5": "5 Kopien", "200": "Bis Zug 200 (Gratis-Kopie)" },
      date: "Start", ban: "Banner", want: "Will ich", chance: "Chance", copies: "Ø Kopien", pulls: "Züge Ø (Pech)", cost: "Ø Diamanten", pa: "Pity danach", bal: "Stand danach", nw: "NEU", rr: "RERUN", est: "geschätzt",
      sum: (p, n) => `Chance, dass du alle ${n} Wunsch-Banner schaffst: ${p}`, none: "Noch nichts gewählt. Wähl oben bei „Will ich“ die Kopien.", end: "Endstand Ø", endLo: "mit Pech (10 %)", spend: "Ausgaben Ø",
      flow: "Diamanten-Verlauf (Stand nach jedem Banner: Linie = typisch, gestrichelt = mit Pech)", balTip: "typisch · mit Pech (10 % der Läufe schlechter)",
      try: "🎲 Probelauf: einmal ziehen", tryH: "Probelauf (ein zufälliger Durchgang)", tryAgain: "🎲 Nochmal",
      hit: (n) => `SP bei Zug ${n}`, spark: "Gratis-Kopie bei Zug 200", noCopy: "keine Kopie", broke: "Diamanten alle", got: (a, b) => `${a}/${b} Kopien`, gotS: (n, c) => `${n}/200 Züge, ${c} Kopien`, used: (z, d) => `${z} Züge, ${d} 💎`, vouch: (v) => `${v} Kaffeemilch-Gutscheine`, tixGot: (n) => `+${n} SP-Tickets`,
      note: "Regeln aus den Spieldateien: 1 Zug = 150 Diamanten = 1 SP-Ticket, 0,1 % pro Zug, ab Zug 91 +0,32 % je Zug, Zug 140 sicher. Die Pity zählt über alle SP-Banner weiter und beginnt nach jedem SP-Treffer neu. Jedes SP-Banner zählt deine Züge dort: Zug 10 = 2 SP-Tickets, Zug 50 = 5 SP-Tickets, Zug 200 = eine Gratis-Kopie des Spielers (die Pity läuft dabei weiter), Kaffeemilch-Gutscheine bei Zug 160, 240, 280, 320 und 360. Gezogen wird, bis die Kopien da sind oder Diamanten und Tickets alle sind. Gespeichert nur in diesem Browser.",
      none2: "Keine kommenden SP-Banner in den Daten." },
    en: { game: (d) => `Tickets, pity and diamonds taken from the game (login ${d}). Read again: app "Fly High Hub" → Read account now.`, live: "live", h: "Pull planner: simulate pulls for upcoming banners",
      intro: "Pick how many copies you want on each banner. The planner plays your pulls 4,000 times: with your pity carrying over between SP banners, your tickets, the banner rewards (pull 10, 50 and the free copy at pull 200) and the diamonds you have by the end of each banner.",
      tix: "SP tickets you have", pity: "Pity now (pulls since your last SP)", res: "Diamond reserve (never go below)",
      o: { "1": "1 copy", "2": "2 copies", "3": "3 copies", "4": "4 copies", "5": "5 copies", "200": "Up to pull 200 (free copy)" },
      date: "Start", ban: "Banner", want: "Want", chance: "Chance", copies: "Avg copies", pulls: "Pulls avg (unlucky)", cost: "Avg diamonds", pa: "Pity after", bal: "Balance after", nw: "NEW", rr: "RERUN", est: "estimate",
      sum: (p, n) => `Chance to get all ${n} wanted banners: ${p}`, none: "Nothing picked yet. Choose copies under “Want” above.", end: "Final balance avg", endLo: "unlucky (10%)", spend: "Spending avg",
      flow: "Diamond flow (balance after each banner: line = typical, dashed = unlucky)", balTip: "typical · unlucky (10% of runs are worse)",
      try: "🎲 Test run: pull once", tryH: "Test run (one random playthrough)", tryAgain: "🎲 Again",
      hit: (n) => `SP at pull ${n}`, spark: "free copy at pull 200", noCopy: "no copy", broke: "out of diamonds", got: (a, b) => `${a}/${b} copies`, gotS: (n, c) => `${n}/200 pulls, ${c} copies`, used: (z, d) => `${z} pulls, ${d} 💎`, vouch: (v) => `${v} coffee milk vouchers`, tixGot: (n) => `+${n} SP tickets`,
      note: "Rules from the game files: 1 pull = 150 diamonds = 1 SP ticket, 0.1% per pull, +0.32% per pull from pull 91, pull 140 guaranteed. Pity carries over between SP banners and restarts after every SP hit. Each SP banner counts your pulls on it: pull 10 = 2 SP tickets, pull 50 = 5 SP tickets, pull 200 = a free copy of the player (pity keeps running), coffee milk vouchers at pulls 160, 240, 280, 320 and 360. You pull until you have the copies or run out of diamonds and tickets. Saved in this browser only.",
      none2: "No upcoming SP banners in the data." },
    es: { game: (d) => `Tickets, pity y diamantes tomados del juego (login ${d}). Volver a leer: app "Fly High Hub" → Read account now.`, live: "activo", h: "Planificador: simula tiradas para banners futuros",
      intro: "Elige cuántas copias quieres en cada banner. El planificador juega tus tiradas 4.000 veces: con tu pity que sigue entre banners SP, tus tickets, las recompensas del banner (tirada 10, 50 y la copia gratis en la 200) y los diamantes que tendrás al final de cada banner.",
      tix: "Tickets SP que tienes", pity: "Pity actual (tiradas desde tu último SP)", res: "Reserva de diamantes (nunca por debajo)",
      o: { "1": "1 copia", "2": "2 copias", "3": "3 copias", "4": "4 copias", "5": "5 copias", "200": "Hasta la tirada 200 (copia gratis)" },
      date: "Inicio", ban: "Banner", want: "Lo quiero", chance: "Probab.", copies: "Copias Ø", pulls: "Tiradas Ø (mala suerte)", cost: "Diamantes Ø", pa: "Pity después", bal: "Saldo después", nw: "NUEVO", rr: "RERUN", est: "estimado",
      sum: (p, n) => `Probabilidad de conseguir los ${n} banners deseados: ${p}`, none: "Aún no elegiste nada. Elige copias en „Lo quiero“.", end: "Saldo final Ø", endLo: "mala suerte (10 %)", spend: "Gasto Ø",
      flow: "Flujo de diamantes (saldo tras cada banner: línea = típico, discontinua = mala suerte)", balTip: "típico · mala suerte (10 % de las pruebas peor)",
      try: "🎲 Prueba: tirar una vez", tryH: "Prueba (una partida al azar)", tryAgain: "🎲 Otra vez",
      hit: (n) => `SP en la tirada ${n}`, spark: "copia gratis en la tirada 200", noCopy: "sin copia", broke: "sin diamantes", got: (a, b) => `${a}/${b} copias`, gotS: (n, c) => `${n}/200 tiradas, ${c} copias`, used: (z, d) => `${z} tiradas, ${d} 💎`, vouch: (v) => `${v} vales de leche con café`, tixGot: (n) => `+${n} tickets SP`,
      note: "Reglas de los archivos del juego: 1 tirada = 150 diamantes = 1 ticket SP, 0,1 % por tirada, +0,32 % por tirada desde la 91, la 140 garantizada. El pity sigue entre banners SP y vuelve a 0 tras cada SP. Cada banner SP cuenta tus tiradas en él: tirada 10 = 2 tickets SP, tirada 50 = 5 tickets SP, tirada 200 = una copia gratis del jugador (el pity sigue), vales de leche con café en las tiradas 160, 240, 280, 320 y 360. Se tira hasta tener las copias o quedarse sin diamantes y tickets. Se guarda solo en este navegador.",
      none2: "No hay banners SP próximos en los datos." },
    fr: { game: (d) => `Tickets, pity et diamants repris du jeu (connexion ${d}). Relire : app « Fly High Hub » → Read account now.`, live: "en cours", h: "Planificateur : simule tes tirages sur les bannières à venir",
      intro: "Choisis combien de copies tu veux sur chaque bannière. Le planificateur joue tes tirages 4 000 fois : avec ton pity qui continue d'une bannière SP à l'autre, tes tickets, les récompenses de bannière (tirage 10, 50 et la copie gratuite au tirage 200) et les diamants que tu auras à la fin de chaque bannière.",
      tix: "Tickets SP que tu as", pity: "Pity actuel (tirages depuis ton dernier SP)", res: "Réserve de diamants (jamais en dessous)",
      o: { "1": "1 copie", "2": "2 copies", "3": "3 copies", "4": "4 copies", "5": "5 copies", "200": "Jusqu'au tirage 200 (copie gratuite)" },
      date: "Début", ban: "Bannière", want: "Je veux", chance: "Chance", copies: "Copies Ø", pulls: "Tirages Ø (malchance)", cost: "Diamants Ø", pa: "Pity après", bal: "Solde après", nw: "NOUVEAU", rr: "RERUN", est: "estimation",
      sum: (p, n) => `Chance d'obtenir les ${n} bannières voulues : ${p}`, none: "Rien de choisi. Choisis des copies sous « Je veux ».", end: "Solde final Ø", endLo: "malchance (10 %)", spend: "Dépenses Ø",
      flow: "Évolution des diamants (solde après chaque bannière : ligne = typique, pointillés = malchance)", balTip: "typique · malchance (10 % des essais pires)",
      try: "🎲 Essai : tirer une fois", tryH: "Essai (une partie au hasard)", tryAgain: "🎲 Encore",
      hit: (n) => `SP au tirage ${n}`, spark: "copie gratuite au tirage 200", noCopy: "aucune copie", broke: "plus de diamants", got: (a, b) => `${a}/${b} copies`, gotS: (n, c) => `${n}/200 tirages, ${c} copies`, used: (z, d) => `${z} tirages, ${d} 💎`, vouch: (v) => `${v} bons de lait au café`, tixGot: (n) => `+${n} tickets SP`,
      note: "Règles des fichiers du jeu : 1 tirage = 150 diamants = 1 ticket SP, 0,1 % par tirage, +0,32 % par tirage dès le 91e, 140e garanti. Le pity continue d'une bannière SP à l'autre et repart à 0 après chaque SP. Chaque bannière SP compte tes tirages : tirage 10 = 2 tickets SP, tirage 50 = 5 tickets SP, tirage 200 = une copie gratuite du joueur (le pity continue), bons de lait au café aux tirages 160, 240, 280, 320 et 360. On tire jusqu'à avoir les copies ou plus de diamants ni tickets. Enregistré dans ce navigateur uniquement.",
      none2: "Aucune bannière SP à venir dans les données." },
    pt: { game: (d) => `Tickets, pity e diamantes trazidos do jogo (login ${d}). Ler de novo: app "Fly High Hub" → Read account now.`, live: "ativo", h: "Planejador: simule giros para banners futuros",
      intro: "Escolha quantas cópias você quer em cada banner. O planejador joga seus giros 4.000 vezes: com o pity que continua entre banners SP, seus tickets, as recompensas do banner (giro 10, 50 e a cópia grátis no giro 200) e os diamantes que você terá no fim de cada banner.",
      tix: "Tickets SP que você tem", pity: "Pity atual (giros desde o último SP)", res: "Reserva de diamantes (nunca abaixo)",
      o: { "1": "1 cópia", "2": "2 cópias", "3": "3 cópias", "4": "4 cópias", "5": "5 cópias", "200": "Até o giro 200 (cópia grátis)" },
      date: "Início", ban: "Banner", want: "Quero", chance: "Chance", copies: "Cópias Ø", pulls: "Giros Ø (azar)", cost: "Diamantes Ø", pa: "Pity depois", bal: "Saldo depois", nw: "NOVO", rr: "RERUN", est: "estimado",
      sum: (p, n) => `Chance de conseguir os ${n} banners desejados: ${p}`, none: "Nada escolhido ainda. Escolha cópias em „Quero“.", end: "Saldo final Ø", endLo: "azar (10 %)", spend: "Gastos Ø",
      flow: "Fluxo de diamantes (saldo após cada banner: linha = típico, tracejado = azar)", balTip: "típico · azar (10 % das rodadas pior)",
      try: "🎲 Teste: girar uma vez", tryH: "Teste (uma rodada aleatória)", tryAgain: "🎲 De novo",
      hit: (n) => `SP no giro ${n}`, spark: "cópia grátis no giro 200", noCopy: "nenhuma cópia", broke: "sem diamantes", got: (a, b) => `${a}/${b} cópias`, gotS: (n, c) => `${n}/200 giros, ${c} cópias`, used: (z, d) => `${z} giros, ${d} 💎`, vouch: (v) => `${v} vales de leite com café`, tixGot: (n) => `+${n} tickets SP`,
      note: "Regras dos arquivos do jogo: 1 giro = 150 diamantes = 1 ticket SP, 0,1 % por giro, +0,32 % por giro a partir do 91, o 140 garantido. O pity continua entre banners SP e recomeça após cada SP. Cada banner SP conta seus giros nele: giro 10 = 2 tickets SP, giro 50 = 5 tickets SP, giro 200 = uma cópia grátis do jogador (o pity continua), vales de leite com café nos giros 160, 240, 280, 320 e 360. Gira-se até ter as cópias ou acabarem diamantes e tickets. Salvo só neste navegador.",
      none2: "Nenhum banner SP futuro nos dados." } };
  // 17.12.2026: Banner-Belohnungen (alle Stufen, SP + UR, Milch) – überschreibt/ergänzt T
  const T2 = {
    de: { h: "Pull-Planer: Züge und Banner-Belohnungen für kommende Banner",
      intro: "Wähl bei jedem Banner, wie viele Kopien du willst oder bis zu welchem Zug du ziehst. Der Planer spielt deine Züge 4.000-mal durch: mit deiner Pity, die über alle Banner gleicher Art weiterläuft, deinen Tickets, allen Banner-Belohnungen (Zieh-Tickets, Gratis-Kopie, Milch-Gutscheine, Memory-Tickets, Auswahlpakete) und den Diamanten, die du bis zum Banner-Ende hast.",
      o: { "1": "1 Kopie", "2": "2 Kopien", "3": "3 Kopien", "4": "4 Kopien", "5": "5 Kopien", "200": "Bis Zug 200 (Gratis-Kopie)", "360": "Bis Zug 360 (1 Kaffeemilch)", "400": "Bis Zug 400 (2 Gratis-Kopien)", "600": "Bis Zug 600 (alle Belohnungen)" },
      tixU: "UR-Tickets schon da", pityU: "UR-Pity jetzt", vc: "Kaffeemilch-Gutscheine schon da", vb: "Bananenmilch-Gutscheine schon da",
      it: { tix: "Zieh-Tickets", tixSP: "SP-Tickets", tixUR: "UR-Tickets", free: "Gratis-Kopie", mem: "Memory-Tickets", ssr: "SSR-Auswahlpaket", cv: "Kaffeemilch-Gutscheine", bv: "Bananenmilch-Gutscheine", mb: "Memory-Boost-Auswahlpaket", pb: "Spieler-Boost-Auswahlpaket" },
      rewH: "Banner-Belohnungen (Ø über alle gewählten Banner)", rewNone: "Wähl oben Banner aus, dann siehst du hier, was du an Belohnungen mitnimmst.",
      milk: (kind, v, have, m, p1) => `<b>${m} ${kind === "SP" ? "Kaffeemilch" : "Bananenmilch"}</b> Ø aus ${v} Gutscheinen${have ? ` (davon ${have} schon da)` : ""} · Chance auf mindestens 1: ${p1}`,
      milkWhy: (kind) => kind === "SP" ? "20 Kaffeemilch-Gutscheine = 1 Kaffeemilch = +1 Skill-Stufe für einen SP-Spieler deiner Wahl, so viel wie eine Kopie. Zwei davon sind eine Resonanz-Stufe. Gutscheine gibt es nur in SP-Bannern." : "20 Bananenmilch-Gutscheine = 1 Bananenmilch = +1 Skill-Stufe für einen UR-Spieler deiner Wahl, so viel wie eine Kopie. Zwei davon sind eine Resonanz-Stufe. Gutscheine gibt es nur in UR-Bannern.",
      cop: "<b>Wie viele Kopien braucht eine Resonanz-Stufe?</b> Insgesamt R1 = 1, R2 = 3, R3 = 5, R4 = 7, R5 = 9, R6 (alle Skills max) = 11 Kopien. Jede weitere Kopie hebt einen Skill um eine Stufe, zwei Kopien sind eine Resonanz-Stufe.",
      tixWhy: (kind) => kind === "SP" ? "SP-Tickets aus SP-Bannern sind schon eingerechnet: sie werden für die nächsten SP-Züge benutzt." : "UR-Tickets aus UR-Bannern sind schon eingerechnet: sie werden für die nächsten UR-Züge benutzt.",
      rowRew: "Belohnungen Ø", ladH: "Alle Belohnungsstufen je Banner-Art (aus den Spieldateien)", ladZ: "Zug", ladAll: (n) => `bis Zug ${n}`,
      spark: (n) => `Gratis-Kopie bei Zug ${n}`, gotS: (n, z, c) => `${n}/${z} Züge, ${c} Kopien`,
      note: "Regeln aus den Spieldateien: 1 Zug = 150 Diamanten oder 1 Ticket der Banner-Art, 0,1 % pro Zug, ab Zug 91 +0,32 % je Zug, Zug 140 sicher. Die Pity zählt über alle Banner gleicher Art weiter (SP und UR getrennt) und beginnt nach jedem Treffer neu. Jedes Banner zählt deine Züge dort und gibt die Belohnungen aus der Tabelle unten; die Gratis-Kopie setzt die Pity nicht zurück. SP-Tickets gelten nur in SP-Bannern, UR-Tickets nur in UR-Bannern. Gezogen wird, bis die Kopien bzw. der Zug erreicht sind oder Diamanten und Tickets alle sind. Gespeichert nur in diesem Browser.",
      none2: "Keine kommenden SP- oder UR-Banner in den Daten." },
    en: { h: "Pull planner: pulls and banner rewards for upcoming banners",
      intro: "Pick how many copies you want on each banner, or up to which pull you go. The planner plays your pulls 4,000 times: with your pity carrying over between banners of the same type, your tickets, every banner reward (pull tickets, free copy, milk vouchers, memory tickets, selection packs) and the diamonds you have by the end of each banner.",
      o: { "1": "1 copy", "2": "2 copies", "3": "3 copies", "4": "4 copies", "5": "5 copies", "200": "Up to pull 200 (free copy)", "360": "Up to pull 360 (1 coffee milk)", "400": "Up to pull 400 (2 free copies)", "600": "Up to pull 600 (all rewards)" },
      tixU: "UR tickets you have", pityU: "UR pity now", vc: "Coffee milk vouchers you have", vb: "Banana milk vouchers you have",
      it: { tix: "Pull tickets", tixSP: "SP tickets", tixUR: "UR tickets", free: "Free copy", mem: "Memory tickets", ssr: "SSR selection pack", cv: "Coffee milk vouchers", bv: "Banana milk vouchers", mb: "Memory boost selection pack", pb: "Player boost selection pack" },
      rewH: "Banner rewards (avg over all picked banners)", rewNone: "Pick banners above to see the rewards you collect.",
      milk: (kind, v, have, m, p1) => `<b>${m} ${kind === "SP" ? "coffee milk" : "banana milk"}</b> avg from ${v} vouchers${have ? ` (${have} already owned)` : ""} · chance of at least 1: ${p1}`,
      milkWhy: (kind) => kind === "SP" ? "20 coffee milk vouchers = 1 coffee milk = +1 skill level for an SP player of your choice, the same as one copy. Two of them are one resonance step. Vouchers only come from SP banners." : "20 banana milk vouchers = 1 banana milk = +1 skill level for a UR player of your choice, the same as one copy. Two of them are one resonance step. Vouchers only come from UR banners.",
      cop: "<b>How many copies does a resonance step take?</b> In total R1 = 1, R2 = 3, R3 = 5, R4 = 7, R5 = 9, R6 (all skills max) = 11 copies. Every further copy raises one skill by one level, two copies are one resonance step.",
      tixWhy: (kind) => kind === "SP" ? "SP tickets from SP banners are already counted: they are used for your next SP pulls." : "UR tickets from UR banners are already counted: they are used for your next UR pulls.",
      rowRew: "Rewards avg", ladH: "All reward tiers per banner type (from the game files)", ladZ: "Pull", ladAll: (n) => `up to pull ${n}`,
      spark: (n) => `free copy at pull ${n}`, gotS: (n, z, c) => `${n}/${z} pulls, ${c} copies`,
      note: "Rules from the game files: 1 pull = 150 diamonds or 1 ticket of the banner type, 0.1% per pull, +0.32% per pull from pull 91, pull 140 guaranteed. Pity carries over between banners of the same type (SP and UR separately) and restarts after every hit. Each banner counts your pulls on it and gives the rewards in the table below; the free copy does not reset pity. SP tickets only work on SP banners, UR tickets only on UR banners. You pull until you reach the copies or the pull, or run out of diamonds and tickets. Saved in this browser only.",
      none2: "No upcoming SP or UR banners in the data." },
    es: { h: "Planificador: tiradas y recompensas de banners futuros",
      intro: "Elige cuántas copias quieres en cada banner o hasta qué tirada llegas. El planificador juega tus tiradas 4.000 veces: con tu pity que sigue entre banners del mismo tipo, tus tickets, todas las recompensas del banner (tickets, copia gratis, vales de leche, tickets de memoria, paquetes de selección) y los diamantes que tendrás al final de cada banner.",
      o: { "1": "1 copia", "2": "2 copias", "3": "3 copias", "4": "4 copias", "5": "5 copias", "200": "Hasta la tirada 200 (copia gratis)", "360": "Hasta la tirada 360 (1 leche con café)", "400": "Hasta la tirada 400 (2 copias gratis)", "600": "Hasta la tirada 600 (todas las recompensas)" },
      tixU: "Tickets UR que tienes", pityU: "Pity UR actual", vc: "Vales de leche con café que tienes", vb: "Vales de leche de plátano que tienes",
      it: { tix: "Tickets", tixSP: "Tickets SP", tixUR: "Tickets UR", free: "Copia gratis", mem: "Tickets de memoria", ssr: "Paquete de selección SSR", cv: "Vales de leche con café", bv: "Vales de leche de plátano", mb: "Paquete de mejora de memoria", pb: "Paquete de mejora de jugador" },
      rewH: "Recompensas de banner (Ø de todos los banners elegidos)", rewNone: "Elige banners arriba para ver las recompensas que consigues.",
      milk: (kind, v, have, m, p1) => `<b>${m} ${kind === "SP" ? "leche con café" : "leche de plátano"}</b> Ø de ${v} vales${have ? ` (${have} ya tienes)` : ""} · probabilidad de al menos 1: ${p1}`,
      milkWhy: (kind) => kind === "SP" ? "20 vales de leche con café = 1 leche con café = +1 nivel de skill para un jugador SP que elijas, igual que una copia. Dos de ellas son un nivel de resonancia. Los vales solo salen en banners SP." : "20 vales de leche de plátano = 1 leche de plátano = +1 nivel de skill para un jugador UR que elijas, igual que una copia. Dos de ellas son un nivel de resonancia. Los vales solo salen en banners UR.",
      cop: "<b>¿Cuántas copias pide un nivel de resonancia?</b> En total R1 = 1, R2 = 3, R3 = 5, R4 = 7, R5 = 9, R6 (todas las skills al máximo) = 11 copias. Cada copia extra sube una skill un nivel, dos copias son un nivel de resonancia.",
      tixWhy: (kind) => kind === "SP" ? "Los tickets SP de los banners SP ya están contados: se usan en tus siguientes tiradas SP." : "Los tickets UR de los banners UR ya están contados: se usan en tus siguientes tiradas UR.",
      rowRew: "Recompensas Ø", ladH: "Todos los niveles de recompensa por tipo de banner (archivos del juego)", ladZ: "Tirada", ladAll: (n) => `hasta la tirada ${n}`,
      spark: (n) => `copia gratis en la tirada ${n}`, gotS: (n, z, c) => `${n}/${z} tiradas, ${c} copias`,
      note: "Reglas de los archivos del juego: 1 tirada = 150 diamantes o 1 ticket del tipo de banner, 0,1 % por tirada, +0,32 % por tirada desde la 91, la 140 garantizada. El pity sigue entre banners del mismo tipo (SP y UR por separado) y vuelve a 0 tras cada acierto. Cada banner cuenta tus tiradas y da las recompensas de la tabla de abajo; la copia gratis no reinicia el pity. Los tickets SP solo sirven en banners SP y los UR solo en banners UR. Se tira hasta tener las copias o la tirada, o quedarse sin diamantes y tickets. Se guarda solo en este navegador.",
      none2: "No hay banners SP ni UR próximos en los datos." },
    fr: { h: "Planificateur : tirages et récompenses des bannières à venir",
      intro: "Choisis combien de copies tu veux sur chaque bannière ou jusqu'à quel tirage tu vas. Le planificateur joue tes tirages 4 000 fois : avec ton pity qui continue entre bannières du même type, tes tickets, toutes les récompenses de bannière (tickets, copie gratuite, bons de lait, tickets mémoire, packs de sélection) et les diamants que tu auras à la fin de chaque bannière.",
      o: { "1": "1 copie", "2": "2 copies", "3": "3 copies", "4": "4 copies", "5": "5 copies", "200": "Jusqu'au tirage 200 (copie gratuite)", "360": "Jusqu'au tirage 360 (1 lait au café)", "400": "Jusqu'au tirage 400 (2 copies gratuites)", "600": "Jusqu'au tirage 600 (toutes les récompenses)" },
      tixU: "Tickets UR que tu as", pityU: "Pity UR actuel", vc: "Bons de lait au café que tu as", vb: "Bons de lait à la banane que tu as",
      it: { tix: "Tickets", tixSP: "Tickets SP", tixUR: "Tickets UR", free: "Copie gratuite", mem: "Tickets mémoire", ssr: "Pack de sélection SSR", cv: "Bons de lait au café", bv: "Bons de lait à la banane", mb: "Pack boost mémoire", pb: "Pack boost joueur" },
      rewH: "Récompenses de bannière (Ø sur toutes les bannières choisies)", rewNone: "Choisis des bannières plus haut pour voir les récompenses obtenues.",
      milk: (kind, v, have, m, p1) => `<b>${m} ${kind === "SP" ? "lait au café" : "lait à la banane"}</b> Ø avec ${v} bons${have ? ` (dont ${have} déjà là)` : ""} · chance d'en avoir au moins 1 : ${p1}`,
      milkWhy: (kind) => kind === "SP" ? "20 bons de lait au café = 1 lait au café = +1 niveau de skill pour un joueur SP de ton choix, autant qu'une copie. Deux d'entre eux font un niveau de résonance. Les bons ne viennent que des bannières SP." : "20 bons de lait à la banane = 1 lait à la banane = +1 niveau de skill pour un joueur UR de ton choix, autant qu'une copie. Deux d'entre eux font un niveau de résonance. Les bons ne viennent que des bannières UR.",
      cop: "<b>Combien de copies faut-il pour un niveau de résonance ?</b> Au total R1 = 1, R2 = 3, R3 = 5, R4 = 7, R5 = 9, R6 (tous les skills au max) = 11 copies. Chaque copie de plus monte un skill d'un niveau, deux copies font un niveau de résonance.",
      tixWhy: (kind) => kind === "SP" ? "Les tickets SP des bannières SP sont déjà comptés : ils servent pour tes prochains tirages SP." : "Les tickets UR des bannières UR sont déjà comptés : ils servent pour tes prochains tirages UR.",
      rowRew: "Récompenses Ø", ladH: "Tous les paliers de récompense par type de bannière (fichiers du jeu)", ladZ: "Tirage", ladAll: (n) => `jusqu'au tirage ${n}`,
      spark: (n) => `copie gratuite au tirage ${n}`, gotS: (n, z, c) => `${n}/${z} tirages, ${c} copies`,
      note: "Règles des fichiers du jeu : 1 tirage = 150 diamants ou 1 ticket du type de bannière, 0,1 % par tirage, +0,32 % par tirage dès le 91e, 140e garanti. Le pity continue entre bannières du même type (SP et UR séparément) et repart à 0 après chaque réussite. Chaque bannière compte tes tirages et donne les récompenses du tableau ci-dessous ; la copie gratuite ne remet pas le pity à 0. Les tickets SP ne servent que sur les bannières SP, les UR que sur les bannières UR. On tire jusqu'à avoir les copies ou le tirage visé, ou plus de diamants ni tickets. Enregistré dans ce navigateur uniquement.",
      none2: "Aucune bannière SP ou UR à venir dans les données." },
    pt: { h: "Planejador: giros e recompensas de banners futuros",
      intro: "Escolha quantas cópias você quer em cada banner ou até qual giro vai. O planejador joga seus giros 4.000 vezes: com o pity que continua entre banners do mesmo tipo, seus tickets, todas as recompensas do banner (tickets, cópia grátis, vales de leite, tickets de memória, pacotes de seleção) e os diamantes que você terá no fim de cada banner.",
      o: { "1": "1 cópia", "2": "2 cópias", "3": "3 cópias", "4": "4 cópias", "5": "5 cópias", "200": "Até o giro 200 (cópia grátis)", "360": "Até o giro 360 (1 leite com café)", "400": "Até o giro 400 (2 cópias grátis)", "600": "Até o giro 600 (todas as recompensas)" },
      tixU: "Tickets UR que você tem", pityU: "Pity UR atual", vc: "Vales de leite com café que você tem", vb: "Vales de leite de banana que você tem",
      it: { tix: "Tickets", tixSP: "Tickets SP", tixUR: "Tickets UR", free: "Cópia grátis", mem: "Tickets de memória", ssr: "Pacote de seleção SSR", cv: "Vales de leite com café", bv: "Vales de leite de banana", mb: "Pacote de reforço de memória", pb: "Pacote de reforço de jogador" },
      rewH: "Recompensas de banner (Ø de todos os banners escolhidos)", rewNone: "Escolha banners acima para ver as recompensas que você ganha.",
      milk: (kind, v, have, m, p1) => `<b>${m} ${kind === "SP" ? "leite com café" : "leite de banana"}</b> Ø de ${v} vales${have ? ` (${have} você já tem)` : ""} · chance de pelo menos 1: ${p1}`,
      milkWhy: (kind) => kind === "SP" ? "20 vales de leite com café = 1 leite com café = +1 nível de skill para um jogador SP à sua escolha, o mesmo que uma cópia. Dois deles são um nível de ressonância. Os vales só vêm de banners SP." : "20 vales de leite de banana = 1 leite de banana = +1 nível de skill para um jogador UR à sua escolha, o mesmo que uma cópia. Dois deles são um nível de ressonância. Os vales só vêm de banners UR.",
      cop: "<b>Quantas cópias pede um nível de ressonância?</b> No total R1 = 1, R2 = 3, R3 = 5, R4 = 7, R5 = 9, R6 (todas as skills no máximo) = 11 cópias. Cada cópia a mais sobe uma skill em um nível, duas cópias são um nível de ressonância.",
      tixWhy: (kind) => kind === "SP" ? "Os tickets SP dos banners SP já estão contados: são usados nos seus próximos giros SP." : "Os tickets UR dos banners UR já estão contados: são usados nos seus próximos giros UR.",
      rowRew: "Recompensas Ø", ladH: "Todos os níveis de recompensa por tipo de banner (arquivos do jogo)", ladZ: "Giro", ladAll: (n) => `até o giro ${n}`,
      spark: (n) => `cópia grátis no giro ${n}`, gotS: (n, z, c) => `${n}/${z} giros, ${c} cópias`,
      note: "Regras dos arquivos do jogo: 1 giro = 150 diamantes ou 1 ticket do tipo de banner, 0,1 % por giro, +0,32 % por giro a partir do 91, o 140 garantido. O pity continua entre banners do mesmo tipo (SP e UR separados) e recomeça após cada acerto. Cada banner conta seus giros e dá as recompensas da tabela abaixo; a cópia grátis não zera o pity. Tickets SP só valem em banners SP, tickets UR só em banners UR. Gira-se até ter as cópias ou o giro, ou acabarem diamantes e tickets. Salvo só neste navegador.",
      none2: "Nenhum banner SP ou UR futuro nos dados." } };
  for (const l in T2) Object.assign(T[l], T2[l]);
  const ICON = { tixSP: "img/ev/it/icon_item_318.webp", tixUR: "img/ev/it/icon_item_23.webp", mem: "img/ev/it/icon_wupin_zhuiyizhaomuquan.webp", cv: "img/ev/it/icon_item_39.webp" };
  const EMO = { free: "🎁", bv: "🍌", mb: "🧠", pb: "⬆️", ssr: "📦" };
  const L = () => { const l = (document.documentElement.lang || "en").slice(0, 2); return T[l] ? l : "en"; };
  const t = () => T[L()];
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const nf = () => new Intl.NumberFormat(L());
  const pct = (v) => new Intl.NumberFormat(L(), { style: "percent", maximumFractionDigits: v > 0.995 && v < 1 ? 1 : 0 }).format(v);
  let P; try { P = JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { P = null; }
  if (!P || typeof P !== "object") P = { want: {}, tix: 0, pity: 0 };
  if (!P.want || typeof P.want !== "object") P.want = {};
  // alte Fassung (13.12.): Ziel Durchschnitt/90 %/Garantie je Banner -> jetzt 1 Kopie
  for (const k in P.want) if (!ALLOPTS.includes(String(P.want[k]))) P.want[k] = "1";
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) {} };
  // SP-Tickets und Pity aus dem Spiel (App "Fly High Hub" / PC-Mitschnitt, cc/kontotake.js -> "hfh:konto:res", 13.12.2026):
  // Item 318 Supreme Recruit Ticket, Pity = Züge seit dem letzten SP der SP-Banner-Gruppe 90 (LotteryInfoS2C share_data).
  function kontoRes() {
    let k = null; try { k = JSON.parse(localStorage.getItem("hfh:konto:res")); } catch (e) {}
    if (!k || !k.res || !(+k.t > (+P.kontoT || 0))) return false;
    if (typeof k.res.spTickets === "number") P.tix = k.res.spTickets;
    if (typeof k.res.pity === "number") P.pity = Math.min(k.res.pity, CAP - 1);
    if (typeof k.res.ultraTickets === "number") P.tixU = k.res.ultraTickets;
    if (typeof k.res.ultraPity === "number") P.pityU = Math.min(k.res.ultraPity, CAP - 1);
    if (typeof k.res.coffeeVouchers === "number") P.vc = k.res.coffeeVouchers;
    if (typeof k.res.bananaVouchers === "number") P.vb = k.res.bananaVouchers;
    P.kontoT = +k.t; save(); return true;
  }
  kontoRes();
  addEventListener("storage", (e) => { if (e.key === "hfh:konto:res" && kontoRes()) try { render(); } catch (err) {} });
  const clamp = (v, a, b) => { v = Math.floor(Number(v)); return v !== v ? a : Math.min(b, Math.max(a, v)); };

  // Treffer-Wahrscheinlichkeit beim n-ten Zug seit dem letzten SP
  const HZ = new Float64Array(CAP + 1);
  for (let n = 1; n <= CAP; n++) HZ[n] = n >= CAP ? 1 : Math.min(1, 0.001 + (n > 90 ? 0.0032 * (n - 90) : 0));
  // kleiner Zufallsgenerator mit Seed (gleiche Eingaben = gleiche Zahlen, nichts flackert)
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let x = a; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }

  // Ein Banner ziehen. st = {SP: {tix, pity}, UR: {tix, pity}}; kind = Banner-Art; avail = Diamanten, die man hier ausgeben darf.
  // Gibt Züge, Kopien, Ausgaben und alle Belohnungen (rw) zurück. log = Ereignisse für den Probelauf
  function pullBanner(st, kind, want, avail, R, log) {
    const s = st[kind], M = RMAP[kind], pulls = isPulls(want), goal = pulls ? Infinity : +want, stopAt = pulls ? +want : Infinity;
    let n = 0, copies = 0, spent = 0, broke = false; const rw = {};
    while (copies < goal && n < stopAt) {
      if (s.tix > 0) s.tix--; else if (avail - spent >= PULL) spent += PULL; else { broke = true; break; }
      n++; s.pity++;
      if (R() < HZ[s.pity]) { copies++; if (log) log.push(["hit", n]); s.pity = 0; }
      const got = M[n];
      if (got) for (const [it, q] of got) {
        rw[it] = (rw[it] || 0) + q;
        if (it === "tix") { s.tix += q; if (log) log.push(["tix", q]); }
        else if (it === "free") { copies += q; if (log) log.push(["spark", n]); }
      }
    }
    return { n, copies, spent, rw, vouch: rw.cv || rw.bv || 0, broke, ok: pulls ? n >= stopAt : copies >= goal };
  }

  const isoUTC = (ms) => { const d = new Date(ms); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const glT = (s) => Date.parse(s.length <= 10 ? s + "T06:00Z" : s + "Z") + (/:59$/.test(s) ? 6e4 : 0);
  function rows() {
    const R = window.HFH_REL; if (!R) return [];
    const now = Date.now(), first = {}, out = [];
    R.gl.forEach((b) => b.c.forEach((id) => { const x = glT(b.s); if (!(first[id] <= x)) first[id] = x; }));
    R.gl.filter((b) => (b.kind === "SP" || b.kind === "UR") && glT(b.e || b.s) > now).forEach((b) => b.c.forEach((id) => {
      const s = glT(b.s), e = glT(b.e || b.s);
      out.push({ k: b.id + "-" + id, id, kind: b.kind, s, on: s <= now, last: isoUTC(e - 864e5 / 2), title: (b.name[L()] || b.name.en || ""), rr: first[id] < s, est: false });
    }));
    const W = window.HFHW, have = new Set(out.map((r) => r.id));
    if (W && W.relChars) W.relChars().filter((c) => c.r === "SP" && !c.gl && c.glEst && !have.has(c.id)).forEach((c) => {
      const s = glT(c.glEst.slice(0, 10)); out.push({ k: "est-" + c.id, id: c.id, kind: "SP", s, last: isoUTC(s + 13.5 * 864e5), title: "", rr: false, est: true });
    });
    return out.sort((a, b) => a.s - b.s || a.id - b.id).slice(0, 24);
  }
  const nameOf = (id) => (window.HFHW && window.HFHW.charName ? window.HFHW.charName(id) : String(id));
  const fmtD = (ms) => new Date(ms).toLocaleDateString(L(), { day: "2-digit", month: "2-digit", year: "2-digit" });

  // Event-Tickets (kumuliert ab heute) bis zum letzten Tag jedes Banners
  function evTix(list) { const D = window.HFHDia; return list.map((r) => { try { return D && D.ticketsOn ? D.ticketsOn(r.last) : { sp: 0, ur: 0 }; } catch (e) { return { sp: 0, ur: 0 }; } }); }
  // Gewinne aus gekauften Packs je Banner (kumuliert) und Stand inklusive Pack-Diamanten
  const packGain = (list) => (window.HFHPacks ? window.HFHPacks.forList(list, P.want) : null);
  function balances(list) { const D = window.HFHDia, pk = packGain(list); return list.map((r, i) => Math.round(D.balanceOn(r.last) + (pk ? pk[i].dia : 0))); }
  // Alle Banner der Reihe nach, RUNS-mal (oder einmal mit Protokoll für den Probelauf)
  function simulate(list, base, runs, seed, withLog) {
    const R = rng(seed), m = list.length, wantIdx = list.map((r, i) => (P.want[r.k] ? i : -1)).filter((i) => i >= 0);
    const acc = list.map(() => ({ ok: 0, copies: 0, n: 0, ns: [], spent: 0, pity: 0, bal: [], rw: {} }));
    const tot = { SP: {}, UR: {} }, milk = { SP: 0, UR: 0 }, milk1 = { SP: 0, UR: 0 }, vouch = { SP: 0, UR: 0 };
    let allOk = 0, logs = null;
    const reserve = clamp(P.res, 0, 1e9), vc0 = clamp(P.vc, 0, 99999), vb0 = clamp(P.vb, 0, 99999);
    // 18.12.2026: SP-/UR-Tickets aus Events (lib/diaev.js) bis zum letzten Tag des jeweiligen Banners kommen vor dem Ziehen dazu
    // 22.12.2026: dazu die Tickets aus gekauften Echtgeld-Packs (lib/packs.js); deren Diamanten stecken schon in base
    const evT = evTix(list), pk = packGain(list);
    for (let run = 0; run < runs; run++) {
      const st = { SP: { tix: clamp(P.tix, 0, 99999), pity: clamp(P.pity, 0, CAP - 1) }, UR: { tix: clamp(P.tixU, 0, 99999), pity: clamp(P.pityU, 0, CAP - 1) } };
      let spent = 0, all = true; const v = { SP: vc0, UR: vb0 }, got = { sp: 0, ur: 0 }; if (withLog) logs = [];
      for (let i = 0; i < m; i++) {
        const w = P.want[list[i].k], a = acc[i], kind = list[i].kind || "SP";
        const sp = evT[i].sp + (pk ? pk[i].sp : 0), ur = evT[i].ur + (pk ? pk[i].ur : 0);
        if (sp > got.sp) { st.SP.tix += sp - got.sp; got.sp = sp; }
        if (ur > got.ur) { st.UR.tix += ur - got.ur; got.ur = ur; }
        if (w) {
          const log = withLog ? [] : null, r = pullBanner(st, kind, w, base[i] - spent - reserve, R, log);
          spent += r.spent; if (r.ok) a.ok++; else all = false;
          a.copies += r.copies; a.n += r.n; a.ns.push(r.n); a.spent += r.spent; a.pity += st[kind].pity;
          for (const it in r.rw) { a.rw[it] = (a.rw[it] || 0) + r.rw[it]; tot[kind][it] = (tot[kind][it] || 0) + r.rw[it]; }
          v.SP += r.rw.cv || 0; v.UR += r.rw.bv || 0;
          if (withLog) logs.push({ i, r, log, pity: st[kind].pity });
        }
        a.bal.push(base[i] - spent);
      }
      for (const k of ["SP", "UR"]) { const mk = Math.floor(v[k] / MILK); milk[k] += mk; if (mk >= 1) milk1[k]++; vouch[k] += v[k]; }
      if (all) allOk++;
    }
    const q = (arr, p) => { const s = Float64Array.from(arr).sort(); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : 0; };
    const avg = (o) => { const r = {}; for (const k in o) r[k] = o[k] / runs; return r; };
    return { runs, all: wantIdx.length ? allOk / runs : null, wantN: wantIdx.length, logs,
      rew: { SP: avg(tot.SP), UR: avg(tot.UR) }, milk: avg(milk), milk1: avg(milk1), vouch: avg(vouch),
      rows: acc.map((a) => ({ ok: a.ok / runs, copies: a.copies / runs, n: a.n / runs, n90: a.ns.length ? q(a.ns, 0.9) : 0, spent: a.spent / runs, pity: a.pity / runs, mid: q(a.bal, 0.5), lo: q(a.bal, 0.1), avg: a.bal.reduce((x, y) => x + y, 0) / runs, rw: avg(a.rw) })) };
  }

  // Belohnung als kleines Symbol + Menge
  const itName = (x, it, kind) => (it === "tix" ? x.it["tix" + kind] : x.it[it]);
  const ico = (it, kind) => { const k = it === "tix" ? "tix" + kind : it, src = ICON[k]; return src ? `<img class="pp-ico" src="${src}" alt="" loading="lazy">` : `<span class="pp-ico">${EMO[k] || "•"}</span>`; };
  const fmtQ = (v) => { const N = new Intl.NumberFormat(L(), { maximumFractionDigits: v < 10 && v % 1 ? 1 : 0 }); return N.format(v); };
  function rewChips(rw, kind, x, skipFree) {
    return ITEMS.filter((it) => rw[it] > 0.05 && !(skipFree && it === "free")).map((it) => `<span class="pp-chip" title="${esc(itName(x, it, kind))}">${ico(it, kind)}${fmtQ(rw[it])}</span>`).join("");
  }
  function rewBox(list, S, x) {
    if (!S.wantN) return "";
    const kinds = ["SP", "UR"].filter((k) => list.some((r) => (r.kind || "SP") === k && P.want[r.k]));
    const blocks = kinds.map((k) => {
      const rw = S.rew[k], vk = k === "SP" ? "cv" : "bv", have = clamp(k === "SP" ? P.vc : P.vb, 0, 99999);
      const items = ITEMS.filter((it) => rw[it] > 0.05).map((it) => `<li>${ico(it, k)}<span>${esc(itName(x, it, k))}</span><b>${fmtQ(rw[it])}</b></li>`).join("");
      return `<div class="pp-rewk"><h3>${k}</h3><ul class="pp-rewl">${items}</ul>
        <p class="pp-milk">${ico(vk, k)} ${x.milk(k, fmtQ(S.vouch[k]), have, fmtQ(S.milk[k]), pct(S.milk1[k]))}</p><p class="hint">${x.milkWhy(k)} ${x.tixWhy(k)}</p></div>`;
    }).join("");
    return `<div class="pp-rew"><h3 class="pp-rewh">${x.rewH}</h3>${blocks}</div>`;
  }
  function ladder(list, x) {
    const kinds = ["SP", "UR"].filter((k) => list.some((r) => (r.kind || "SP") === k));
    return `<details class="pp-lad"><summary>${x.ladH}</summary>${kinds.map((k) => `<h3>${k} <span class="hint">(${x.ladAll(REW[k][REW[k].length - 1][0])})</span></h3>
      <div class="tablewrap"><table class="bp"><thead><tr><th class="num">${x.ladZ}</th>${REW[k].map(([n]) => `<th class="num">${n}</th>`).join("")}</tr></thead>
      <tbody><tr><td></td>${REW[k].map(([, it, q]) => `<td class="num" title="${esc(itName(x, it, k))}">${ico(it, k)}<div>×${q}</div></td>`).join("")}</tr></tbody></table></div>`).join("")}</details>`;
  }

  let tryRun = null; // letzter Probelauf {seed}
  function render() {
    const box = document.getElementById("ppPanel"), D = window.HFHDia; if (!box || !D) return;
    const x = t(), N = nf(), list = rows();
    if (window.HFHPacks) window.HFHPacks.render(list, P.want);
    if (!list.length) { box.innerHTML = `<h2>${x.h}</h2><p class="hint">${x.none2}</p>`; return; }
    const base = balances(list), hasUR = list.some((r) => r.kind === "UR");
    const S = simulate(list, base, RUNS, 20261216, false);
    const body = list.map((r, i) => {
      const g = P.want[r.k] || "", s = S.rows[i];
      const cls = g ? (s.ok >= 0.9 ? "ok" : s.ok >= 0.5 ? "mid" : "bad") : "no";
      const sel = `<select data-ppg="${r.k}" aria-label="${esc(x.want)}"><option value="">–</option>${OPTS[r.kind || "SP"].map((k) => `<option value="${k}"${g === k ? " selected" : ""}>${esc(x.o[k])}</option>`).join("")}</select>`;
      return `<tr class="pp-${cls}"><td class="nw">${r.on ? `<span class="badge run">${x.live}</span>` : fmtD(r.s)}${r.est ? ` <span class="hint" title="${esc(x.est)}">≈</span>` : ""}</td>
        <td><span class="pp-who"><img src="img/head/${r.id}.webp" alt="" loading="lazy">${esc(nameOf(r.id))}</span><div class="hint">${r.kind === "UR" ? '<span class="badge pp-ur">UR</span> ' : ""}${esc(r.title)} <span class="badge ${r.rr ? "old" : "next"}">${r.rr ? x.rr : x.nw}</span></div>${g ? `<div class="pp-chips" title="${esc(x.rowRew)}">${rewChips(s.rw, r.kind || "SP", x)}</div>` : ""}</td>
        <td>${sel}</td><td class="num pp-ch">${g ? pct(s.ok) : "–"}</td><td class="num">${g ? N.format(Math.round(s.copies * 10) / 10) : "–"}</td>
        <td class="num">${g ? `${N.format(Math.round(s.n))} <span class="hint">(${N.format(s.n90)})</span>` : "–"}</td><td class="num">${g ? N.format(Math.round(s.spent)) : "–"}</td>
        <td class="num">${g ? N.format(Math.round(s.pity)) : "–"}</td>
        <td class="num pp-bal" title="${esc(x.balTip)}">${N.format(Math.round(s.mid))}${g && s.lo < s.mid ? `<div class="hint">${N.format(Math.round(s.lo))}</div>` : ""}</td></tr>`;
    }).join("");
    const last = S.rows[S.rows.length - 1], spentAll = S.rows.reduce((a, s) => a + s.spent, 0);
    const evL = evTix(list.slice(-1))[0], EV = window.HFHDiaEv, evNote = EV && (evL.sp || evL.ur) ? `<p class="hint">🎪 ${EV.t().ppTix(N.format(evL.sp), evL.ur ? N.format(evL.ur) : 0)}</p>` : "";
    const PK = window.HFHPacks, pkL = PK ? packGain(list)[list.length - 1] : null;
    const pkHtml = pkL && (pkL.sp || pkL.ur || pkL.dia) ? `<p class="hint">${PK.fromPacks(["sp", "ur", "dia"].filter((k) => pkL[k]).map((k) => PK.chip(k, pkL[k])).join(" "))}</p>` : "";
    const sum = S.wantN ? `<div class="pp-sum ${S.all >= 0.9 ? "good" : S.all >= 0.5 ? "midt" : "badt"}"><b>${x.sum(pct(S.all), S.wantN)}</b><span>${x.spend}: ${N.format(Math.round(spentAll))} · ${x.end}: ${N.format(Math.round(last.avg))} · ${x.endLo}: ${N.format(Math.round(last.lo))}</span></div>` : `<p class="hint">${x.none}</p>`;
    box.innerHTML = `<h2>${x.h}</h2><p class="hint" style="margin-top:0">${x.intro}</p>
      <div class="cp-grid"><label class="field"><span>${x.tix}</span><input type="number" min="0" step="1" data-pp="tix" value="${clamp(P.tix, 0, 99999)}"></label>
        <label class="field"><span>${x.pity}</span><input type="number" min="0" max="139" step="1" data-pp="pity" value="${clamp(P.pity, 0, CAP - 1)}"></label>
        <label class="field"><span>${x.res}</span><input type="number" min="0" step="150" data-pp="res" value="${clamp(P.res, 0, 1e9)}"></label>
        <label class="field"><span>${x.vc}</span><input type="number" min="0" step="1" data-pp="vc" value="${clamp(P.vc, 0, 99999)}"></label>
        ${hasUR ? `<label class="field"><span>${x.tixU}</span><input type="number" min="0" step="1" data-pp="tixU" value="${clamp(P.tixU, 0, 99999)}"></label>
        <label class="field"><span>${x.pityU}</span><input type="number" min="0" max="139" step="1" data-pp="pityU" value="${clamp(P.pityU, 0, CAP - 1)}"></label>
        <label class="field"><span>${x.vb}</span><input type="number" min="0" step="1" data-pp="vb" value="${clamp(P.vb, 0, 99999)}"></label>` : ""}</div>${P.kontoT ? `<p class="hint">${x.game(new Date(P.kontoT).toLocaleString(L(), { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }))}</p>` : ""}
      ${evNote}${pkHtml}${sum}${rewBox(list, S, x)}${chart(list, S, x)}
      <p class="hint" style="margin:6px 0 10px">${x.cop}</p>
      <div class="tablewrap"><table class="bp pp-tbl"><thead><tr><th>${x.date}</th><th>${x.ban}</th><th>${x.want}</th><th class="num">${x.chance}</th><th class="num">${x.copies}</th><th class="num">${x.pulls}</th><th class="num">${x.cost}</th><th class="num">${x.pa}</th><th class="num">${x.bal}</th></tr></thead><tbody>${body}</tbody></table></div>
      ${S.wantN ? `<div class="pp-try"><button class="btn" type="button" data-pptry>${tryRun ? x.tryAgain : x.try}</button>${tryRun ? tryHtml(list, base, x) : ""}</div>` : ""}
      ${ladder(list, x)}<p class="note">${x.note}</p>`;
  }
  function tryHtml(list, base, x) {
    const N = nf(), S = simulate(list, base, 1, tryRun.seed, true);
    const li = S.logs.map(({ i, r, log, pity }) => {
      const ev = log.filter((e) => e[0] !== "tix").map((e) => (e[0] === "hit" ? x.hit(e[1]) : x.spark(e[1])));
      const g = P.want[list[i].k];
      return `<li class="${r.ok ? "ok" : "bad"}"><b>${esc(nameOf(list[i].id))}</b> · ${r.ok ? "✅" : "❌"} ${isPulls(g) ? x.gotS(r.n, g, r.copies) : x.got(r.copies, +g)} — ${ev.length ? ev.join(", ") : x.noCopy}${r.broke ? ` · ${x.broke}` : ""}
        <div class="hint">${x.used(N.format(r.n), N.format(r.spent))} · ${x.pa}: ${pity}</div><div class="pp-chips">${rewChips(r.rw, list[i].kind || "SP", x, true)}</div></li>`;
    }).join("");
    return `<h3>${x.tryH}</h3><ul class="pp-trylist">${li}</ul>`;
  }
  function chart(list, S, x) {
    const pts = S.rows.map((s, i) => ({ mid: s.mid, lo: s.lo, w: !!P.want[list[i].k], ok: s.ok }));
    if (pts.length < 2) return "";
    const W = 640, H = 150, pad = 8, lo = Math.min(0, ...pts.map((p) => p.lo)), hi = Math.max(1, ...pts.map((p) => p.mid));
    const X = (i) => pad + i * (W - 2 * pad) / (pts.length - 1), Y = (v) => H - 18 - (v - lo) / (hi - lo) * (H - 30);
    const path = (k) => pts.map((p, i) => (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(p[k]).toFixed(1)).join(" ");
    const line = path("mid");
    return `<div class="pp-chart"><div class="hint">${x.flow}</div><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${esc(x.flow)}">
      ${lo < 0 ? `<line x1="0" x2="${W}" y1="${Y(0)}" y2="${Y(0)}" stroke="#ff6b6b" stroke-dasharray="4 4" stroke-width="1"/>` : ""}
      <path d="${line} L ${X(pts.length - 1)} ${H - 18} L ${X(0)} ${H - 18} Z" fill="rgba(70,224,220,.12)"/><path d="${line}" fill="none" stroke="#46e0dc" stroke-width="2"/>
      <path d="${path("lo")}" fill="none" stroke="#f5a524" stroke-width="1.5" stroke-dasharray="5 4"/>
      ${pts.map((p, i) => p.w ? `<circle cx="${X(i)}" cy="${Y(p.mid)}" r="4" fill="${p.ok >= 0.9 ? "#5fe3a1" : p.ok >= 0.5 ? "#f5a524" : "#ff6b6b"}"/>` : "").join("")}
      <text x="${W - 4}" y="12" text-anchor="end" fill="#9fb8bf" font-size="11">${nf().format(Math.round(hi))}</text></svg></div>`;
  }
  document.addEventListener("change", (e) => {
    const g = e.target.closest && e.target.closest("[data-ppg]");
    if (g) { if (g.value) P.want[g.dataset.ppg] = g.value; else delete P.want[g.dataset.ppg]; save(); render(); }
  });
  document.addEventListener("click", (e) => {
    if (e.target.closest && e.target.closest("[data-pptry]")) { tryRun = { seed: (Math.random() * 4294967296) >>> 0 }; render(); }
  });
  document.addEventListener("input", (e) => {
    const f = e.target.closest && e.target.closest("[data-pp]"); if (!f) return;
    const k = f.dataset.pp; P[k] = (k === "pity" || k === "pityU") ? clamp(f.value, 0, CAP - 1) : clamp(f.value, 0, k === "res" ? 1e9 : 99999); save();
    clearTimeout(render.t); render.t = setTimeout(() => { const a = document.activeElement && document.activeElement.dataset.pp; render(); if (a) { const el = document.querySelector(`[data-pp="${a}"]`); if (el) { el.focus(); const v = el.value; el.value = ""; el.value = v; } } }, 350);
  });
  // Bei jeder Änderung im Diamanten-Rechner (Stand, Einnahmen, Sprache) mitrechnen
  const prev = window.HFHcp;
  window.HFHcp = function () { if (prev) prev.apply(this, arguments); try { render(); } catch (e) { console.warn("pullplan", e); } };
  window.HFHPullRender = render;
  // für Tests (Node/Konsole)
  window.HFHPullSim = { pullBanner, rng, HZ, REW, simulate };
  const st = document.createElement("style");
  st.textContent = "#ppPanel .pp-tbl td{vertical-align:middle}#ppPanel .pp-who{display:inline-flex;align-items:center;gap:8px;font-weight:700}#ppPanel .pp-who img{width:28px;height:28px;border-radius:6px;object-fit:cover}" +
    "#ppPanel select{min-width:190px}#ppPanel tr.pp-ok .pp-ch{color:#5fe3a1;font-weight:800}#ppPanel tr.pp-mid .pp-ch{color:#f5a524;font-weight:800}#ppPanel tr.pp-bad .pp-ch{color:#ff6b6b;font-weight:800}#ppPanel tr.pp-bad{background:rgba(255,107,107,.07)}" +
    "#ppPanel .pp-bal .hint{font-size:.78em;color:#f5a524}" +
    "#ppPanel .pp-sum{display:flex;flex-wrap:wrap;gap:6px 16px;align-items:baseline;padding:10px 12px;border-radius:10px;margin:10px 0;border:1px solid}#ppPanel .pp-sum.good{border-color:#5fe3a1;background:rgba(95,227,161,.08)}#ppPanel .pp-sum.midt{border-color:#f5a524;background:rgba(245,165,36,.08)}#ppPanel .pp-sum.badt{border-color:#ff6b6b;background:rgba(255,107,107,.08)}" +
    "#ppPanel .pp-chart svg{width:100%;height:150px;display:block}#ppPanel .pp-chart{margin:6px 0 12px}" +
    "#ppPanel .pp-chips{display:flex;flex-wrap:wrap;gap:4px 8px;margin-top:4px}#ppPanel .pp-chip{display:inline-flex;align-items:center;gap:3px;font-size:.8em;color:#cfe3e6;white-space:nowrap}" +
    "#ppPanel .pp-ico{width:18px;height:18px;object-fit:contain;display:inline-block;text-align:center;line-height:18px;font-size:14px;vertical-align:middle}#ppPanel .badge.pp-ur{background:#7a4be0;color:#fff}" +
    "#ppPanel .pp-rew{margin:10px 0;padding:10px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.03)}#ppPanel .pp-rewh{margin:0 0 6px}#ppPanel .pp-rewk h3{margin:8px 0 4px;font-size:1em}" +
    "#ppPanel .pp-rewl{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:4px 14px}#ppPanel .pp-rewl li{display:flex;align-items:center;gap:6px}#ppPanel .pp-rewl li b{margin-left:auto}" +
    "#ppPanel .pp-milk{margin:8px 0 2px}#ppPanel .pp-lad{margin:12px 0}#ppPanel .pp-lad summary{cursor:pointer;font-weight:700}#ppPanel .pp-lad h3{margin:10px 0 4px;font-size:1em}#ppPanel .pp-lad td div{font-size:.8em}#ppPanel .pp-lad .pp-ico{width:26px;height:26px;line-height:26px;font-size:20px}" +
    "#ppPanel .pp-try{margin:12px 0}#ppPanel .pp-try h3{margin:12px 0 6px}#ppPanel .pp-trylist{list-style:none;padding:0;margin:0;display:grid;gap:6px}#ppPanel .pp-trylist li{padding:8px 10px;border-radius:8px;border-left:3px solid #5fe3a1;background:rgba(255,255,255,.03)}#ppPanel .pp-trylist li.bad{border-left-color:#ff6b6b}";
  document.head.appendChild(st);
  render();
})();
