/* Pull-Planer im Diamanten-Rechner. 13.12.2026 (Idee nach valkren.app "Economy"), 17.12. alle Banner-Belohnungen, 18.12. Event-Tickets, 22.12. Packs.
   23.12.2026 (Emder: "so wie im Client", "auch für Memories"): neu auf dem gemeinsamen Rechenkern lib/diacore.js. Je Banner eine Karte mit Bild und
   einem Feld für die Zahl der Züge. Es wird nicht mehr gewürfelt, der Kern rechnet genau: zuerst Tickets der Banner-Art, dann Diamanten,
   die am letzten Tag des Banners da sind. Banner kommen aus HFH_REL (SP, UR, Auswahl) und HFH_MEMB (Memory, wenn die Datei da ist).
   Gespeichert in hfh-pullplan-v1: want {Banner-Schlüssel des Kerns: Züge}, sel {Auswahl-Banner: Karte}, Pity je Art, old = Plan der alten Fassung (Tickets: siehe rechner.js).
   23.12.2026: Eine weitere Kopie (oder Milch) hebt einen Skill um eine Stufe, erst zwei sind eine Resonanz-Stufe (cop).
   24.12.2026: Bekommt eine Prognose ihren festen Termin, ziehen die geplanten Züge mit um (movePlan im Kern, wie im Client). Dazu Japan: Banner, Preise,
   Chancen und Belohnungen kommen vom Server, der oben gewählt ist (HFHDia.server). want und sel gelten für beide, die Schlüssel sind verschieden. */
(function () {
  "use strict";
  const GL = window.HFHDiaCore, KEY = "hfh-pullplan-v1", MILK = 20; if (!GL) return;
  let C = GL; // der Rechenkern des gewählten Servers, siehe core()
  const T = {
    de: { h: "Pull-Planer", intro: "Trag bei jedem Banner ein, wie viele Züge du machen willst. Zuerst werden deine Tickets benutzt, dann die Diamanten, die du bis zum letzten Tag des Banners hast.",
      dia: "Diamanten jetzt", diaH: "aus „Dein Stand“ oben", tk: { sp: "SP-Tickets", ur: "UR-Tickets", mem: "Memory-Tickets" }, pity: (k) => `${k}-Pity`, left: (n) => `noch ${n} Züge bis sicher`,
      game: (d) => `Tickets, Pity und Diamanten aus dem Spiel übernommen (Login ${d}).`, pred: "🔮 Prognosen", predT: "Geschätzte Banner und vorhergesagte Events mitrechnen", hid: (n) => `${n} geschätzte Banner sind ausgeblendet. Schalte „Prognosen“ ein, um sie zu sehen.`,
      f: { all: "Alle", sp: "SP", ur: "UR", mem: "Memory" }, clear: "Plan leeren", undo: "Rückgängig", auto: 'Ohne Eintippen: Der <a href="/client/">HFH Client</a> und die App übernehmen Diamanten, Tickets und Pity aus deinem Login.', one: (a, b, c) => `Für eine Kopie: ${a} Züge in der Hälfte der Fälle, ${b} in 9 von 10, ${c} immer.`, more: "Reserve und Gutscheine", res: "Diamanten-Reserve (nie darunter)", vc: "Kaffeemilch-Gutscheine schon da", vb: "Bananenmilch-Gutscheine schon da",
      none: "Noch keine Züge geplant. Trag unten bei einem Banner eine Zahl ein.", have: (t, d, p) => `Du hast gerade ${t} SP-Tickets und ${d} Diamanten. Das sind ${p} SP-Züge.`,
      plan: (n, a, b, c) => `Plan: ${n} Züge, ${a} mit Tickets und ${b} mit Diamanten (${c} Diamanten)`, good: "Deine Tickets und Diamanten reichen für den ganzen Plan.", bad: (n, d) => `Dir fehlen ${n} Züge (${d} Diamanten). Plane weniger Züge oder spar länger.`, end: "Am Ende übrig", ev: "aus Events bis dahin",
      live: (d) => `läuft bis ${d}`, open: (d) => `läuft ohne Ende, gerechnet bis ${d}`, est: "Prognose", nw: "NEU", rr: "RERUN", pulls: "Züge", q90: "1 Kopie 90 %", sure: "Sicher", free: "Gratis-Kopie", max: "Alles", zero: "0",
      empty: "Keine Züge geplant", here: (d, t, k, n) => `Hier verfügbar: ${d} Diamanten und ${t} ${k}, reicht für ${n} Züge`, ut: (a) => `${a} Züge mit Tickets`, ud: (b, c) => `${b} Züge mit Diamanten (${c} Diamanten)`, show: (n) => `Alle ${n} Banner zeigen`, less: "Weniger zeigen", ok: "Reicht ✓", no: (n, d, m) => `Reicht nicht. Es fehlen ${n} Züge (${d} Diamanten). Möglich sind ${m}.`,
      ch: "Chance auf mindestens 1", av: "Kopien im Schnitt", gu: "sicher", aft: (d, t, k, p, c) => `Danach übrig: ${d} Diamanten · ${t} ${k} · Pity etwa ${p}/${c}`, rew: "Banner-Belohnungen", selH: "Wähl deine Karte", selM: "Wähl dein Memory", selN: "Auswahl-Banner",
      it: { sp: "SP-Tickets", ur: "UR-Tickets", copy: "Gratis-Kopie", mem: "Memory-Tickets", ssr: "SSR-Auswahlpaket", cv: "Kaffeemilch-Gutscheine", vb: "Bananenmilch-Gutscheine", mb: "Memory-Boost-Auswahlpaket", pb: "Spieler-Boost-Auswahlpaket", ct: "Begrenzte Cheer-Tickets", ml: "Auswahlbox für ein legendäres Memory" },
      rewH: "Alle Belohnungen aus deinem Plan", rewN: "Sobald du Züge planst, siehst du hier, was du an Belohnungen mitnimmst.", mk: { cv: "Kaffeemilch", vb: "Bananenmilch" }, milk: (m, n, v, h) => `<b>${m} ${n}</b> aus ${v} Gutscheinen${h ? ` (davon ${h} schon da)` : ""}`,
      why: { cv: "20 Kaffeemilch-Gutscheine = 1 Kaffeemilch = +1 Skill-Stufe für einen SP-Spieler, den du schon hast, so viel wie eine weitere Kopie. Zwei davon sind eine Resonanz-Stufe. Gutscheine gibt es nur in SP-Bannern.", vb: "20 Bananenmilch-Gutscheine = 1 Bananenmilch = +1 Skill-Stufe für einen UR-Spieler, den du schon hast, so viel wie eine weitere Kopie. Zwei davon sind eine Resonanz-Stufe. Gutscheine gibt es nur in UR-Bannern." },
      cop: "<b>Wie viele Kopien braucht eine Resonanz-Stufe?</b> Insgesamt R1 = 1, R2 = 3, R3 = 5, R4 = 7, R5 = 9, R6 (alle Skills max) = 11 Kopien. Jede weitere Kopie hebt einen Skill um eine Stufe, zwei Kopien sind eine Resonanz-Stufe.",
      flow: "Diamanten nach jedem Banner", tryH: "Probelauf: einmal ziehen", tryB: "🎲 Ziehen", again: "🎲 Nochmal", hit: (n) => `Treffer bei Zug ${n}`, spark: (n) => `Gratis-Kopie bei Zug ${n}`, noC: "keine Kopie", got: (n, c) => `${n} Züge, ${c} Kopien`,
      lad: "Alle Belohnungsstufen je Banner-Art", ladZ: "Zug", ladR: "alle 200 Züge wieder", rules: "Regeln und Chancen", none2: "Keine laufenden oder kommenden Banner in den Daten.",
      note: (p, m, ab, um) => `Regeln aus den Spieldateien: SP und UR: 1 Zug = 1 Ticket oder ${p} Diamanten, 0,1 % pro Zug, ab Zug ${ab} +${um} % je Zug, Zug 140 sicher. Memory: 1 Zug = 1 Memory-Ticket oder ${m} Diamanten, 0,2 % pro Zug, ab Zug 81 +2,8 % je Zug, Zug 100 sicher. Die Pity zählt über alle Banner derselben Art weiter und beginnt nach jedem Treffer neu. Die Gratis-Kopie setzt sie nicht zurück. Tickets gelten nur in Bannern ihrer Art. Was zuerst endet, wird zuerst bezahlt. Gespeichert nur in diesem Browser.` },
    en: { h: "Pull planner", intro: "Type how many pulls you want on each banner. Your tickets are used first, then the diamonds you have by the last day of the banner.",
      dia: "Diamonds now", diaH: "from “Your count” above", tk: { sp: "SP tickets", ur: "UR tickets", mem: "Memory tickets" }, pity: (k) => `${k} pity`, left: (n) => `${n} pulls to the guaranteed one`,
      game: (d) => `Tickets, pity and diamonds taken from the game (login ${d}).`, pred: "🔮 Forecasts", predT: "Count estimated banners and predicted events", hid: (n) => `${n} estimated banners are hidden. Turn on “Forecasts” to see them.`,
      f: { all: "All", sp: "SP", ur: "UR", mem: "Memory" }, clear: "Clear plan", undo: "Undo", auto: 'No typing: the <a href="/client/">HFH Client</a> and the app take diamonds, tickets and pity from your login.', one: (a, b, c) => `For one copy: ${a} pulls half of the time, ${b} in 9 of 10, ${c} always.`, more: "Reserve and vouchers", res: "Diamond reserve (never go below)", vc: "Coffee milk vouchers you have", vb: "Banana milk vouchers you have",
      none: "No pulls planned yet. Type a number at a banner below.", have: (t, d, p) => `You have ${t} SP tickets and ${d} diamonds at the moment. That is ${p} SP pulls.`,
      plan: (n, a, b, c) => `Plan: ${n} pulls, ${a} with tickets and ${b} with diamonds (${c} diamonds)`, good: "Your tickets and diamonds are enough for the whole plan.", bad: (n, d) => `You are ${n} pulls short (${d} diamonds). Plan fewer pulls or save longer.`, end: "Left at the end", ev: "from events until then",
      live: (d) => `running until ${d}`, open: (d) => `no end date, counted until ${d}`, est: "Forecast", nw: "NEW", rr: "RERUN", pulls: "Pulls", q90: "1 copy 90%", sure: "Guaranteed", free: "Free copy", max: "Max", zero: "0",
      empty: "No pulls planned", here: (d, t, k, n) => `Available here: ${d} diamonds and ${t} ${k}, enough for ${n} pulls`, ut: (a) => `${a} pulls with tickets`, ud: (b, c) => `${b} pulls with diamonds (${c} diamonds)`, show: (n) => `Show all ${n} banners`, less: "Show fewer", ok: "Enough ✓", no: (n, d, m) => `Not enough. Still needed: ${n} pulls (${d} diamonds). Possible: ${m}.`,
      ch: "chance for at least 1", av: "copies on average", gu: "guaranteed", aft: (d, t, k, p, c) => `Left after this banner: ${d} diamonds · ${t} ${k} · pity about ${p}/${c}`, rew: "Banner rewards", selH: "Choose your card", selM: "Choose your memory", selN: "Selection banner",
      it: { sp: "SP tickets", ur: "UR tickets", copy: "Free copy", mem: "Memory tickets", ssr: "SSR selection pack", cv: "Coffee milk vouchers", vb: "Banana milk vouchers", mb: "Memory boost selection pack", pb: "Player boost selection pack", ct: "Limited cheer tickets", ml: "Legendary memory selection box" },
      rewH: "All rewards from your plan", rewN: "As soon as you plan pulls, you see the rewards you collect here.", mk: { cv: "coffee milk", vb: "banana milk" }, milk: (m, n, v, h) => `<b>${m} ${n}</b> from ${v} vouchers${h ? ` (${h} already owned)` : ""}`,
      why: { cv: "20 coffee milk vouchers = 1 coffee milk = +1 skill level for an SP player you already have, the same as one more copy. Two of them are one resonance step. Vouchers only come from SP banners.", vb: "20 banana milk vouchers = 1 banana milk = +1 skill level for a UR player you already have, the same as one more copy. Two of them are one resonance step. Vouchers only come from UR banners." },
      cop: "<b>How many copies does a resonance step take?</b> In total R1 = 1, R2 = 3, R3 = 5, R4 = 7, R5 = 9, R6 (all skills max) = 11 copies. Every further copy raises one skill by one level, two copies are one resonance step.",
      flow: "Diamonds after each banner", tryH: "Test run: pull once", tryB: "🎲 Pull", again: "🎲 Again", hit: (n) => `hit at pull ${n}`, spark: (n) => `free copy at pull ${n}`, noC: "no copy", got: (n, c) => `${n} pulls, ${c} copies`,
      lad: "All reward tiers per banner type", ladZ: "Pull", ladR: "again every 200 pulls", rules: "Rules and chances", none2: "No running or upcoming banners in the data.",
      note: (p, m, ab, um) => `Rules from the game files: SP and UR: 1 pull = 1 ticket or ${p} diamonds, 0.1% per pull, +${um}% per pull from pull ${ab}, pull 140 guaranteed. Memory: 1 pull = 1 memory ticket or ${m} diamonds, 0.2% per pull, +2.8% per pull from pull 81, pull 100 guaranteed. Pity carries over between banners of the same type and restarts after every hit. The free copy does not reset it. Tickets only work on banners of their type. What ends first is paid first. Saved in this browser only.` },
    es: { h: "Planificador de tiradas", intro: "Escribe en cada banner cuántas tiradas quieres hacer. Primero se usan tus tickets, después los diamantes que tendrás el último día del banner.",
      dia: "Diamantes ahora", diaH: "de tu saldo de arriba", tk: { sp: "tickets SP", ur: "tickets UR", mem: "tickets de memoria" }, pity: (k) => `Pity ${k}`, left: (n) => `faltan ${n} tiradas para la garantizada`,
      game: (d) => `Tickets, pity y diamantes tomados del juego (login ${d}).`, pred: "🔮 Predicciones", predT: "Contar banners estimados y eventos previstos", hid: (n) => `Hay ${n} banners estimados ocultos. Activa “Predicciones” para verlos.`,
      f: { all: "Todos", sp: "SP", ur: "UR", mem: "Memoria" }, clear: "Vaciar plan", undo: "Deshacer", auto: 'Sin escribir: el <a href="/client/">HFH Client</a> y la app toman diamantes, tickets y pity de tu login.', one: (a, b, c) => `Para una copia: ${a} tiradas en la mitad de los casos, ${b} en 9 de 10, ${c} siempre.`, more: "Reserva y vales", res: "Reserva de diamantes (nunca por debajo)", vc: "Vales de leche con café que tienes", vb: "Vales de leche de plátano que tienes",
      none: "Aún no hay tiradas planeadas. Escribe un número en un banner de abajo.", have: (t, d, p) => `Ahora tienes ${t} tickets SP y ${d} diamantes. Son ${p} tiradas SP.`,
      plan: (n, a, b, c) => `Plan: ${n} tiradas, ${a} con tickets y ${b} con diamantes (${c} diamantes)`, good: "Tus tickets y diamantes alcanzan para todo el plan.", bad: (n, d) => `Te faltan ${n} tiradas (${d} diamantes). Planea menos tiradas o ahorra más tiempo.`, end: "Queda al final", ev: "de eventos hasta entonces",
      live: (d) => `activo hasta el ${d}`, open: (d) => `sin fecha de fin, calculado hasta el ${d}`, est: "Predicción", nw: "NUEVO", rr: "RERUN", pulls: "Tiradas", q90: "1 copia 90 %", sure: "Segura", free: "Copia gratis", max: "Todo", zero: "0",
      empty: "Sin tiradas planeadas", here: (d, t, k, n) => `Disponible aquí: ${d} diamantes y ${t} ${k}, alcanza para ${n} tiradas`, ut: (a) => `${a} tiradas con tickets`, ud: (b, c) => `${b} tiradas con diamantes (${c} diamantes)`, show: (n) => `Ver los ${n} banners`, less: "Ver menos", ok: "Alcanza ✓", no: (n, d, m) => `No alcanza. Faltan ${n} tiradas (${d} diamantes). Posibles: ${m}.`,
      ch: "de probabilidad de al menos 1", av: "copias de media", gu: "seguras", aft: (d, t, k, p, c) => `Después queda: ${d} diamantes · ${t} ${k} · pity aprox. ${p}/${c}`, rew: "Recompensas del banner", selH: "Elige tu carta", selM: "Elige tu memoria", selN: "Banner de selección",
      it: { sp: "Tickets SP", ur: "Tickets UR", copy: "Copia gratis", mem: "Tickets de memoria", ssr: "Paquete de selección SSR", cv: "Vales de leche con café", vb: "Vales de leche de plátano", mb: "Paquete de mejora de memoria", pb: "Paquete de mejora de jugador", ct: "Tickets de cheer limitados", ml: "Caja de selección de memoria legendaria" },
      rewH: "Todas las recompensas de tu plan", rewN: "Cuando planees tiradas, verás aquí las recompensas que consigues.", mk: { cv: "leche con café", vb: "leche de plátano" }, milk: (m, n, v, h) => `<b>${m} ${n}</b> de ${v} vales${h ? ` (${h} ya tienes)` : ""}`,
      why: { cv: "20 vales de leche con café = 1 leche con café = +1 nivel de skill para un jugador SP que ya tengas, igual que una copia más. Dos de ellas son un nivel de resonancia. Los vales solo salen en banners SP.", vb: "20 vales de leche de plátano = 1 leche de plátano = +1 nivel de skill para un jugador UR que ya tengas, igual que una copia más. Dos de ellas son un nivel de resonancia. Los vales solo salen en banners UR." },
      cop: "<b>¿Cuántas copias pide un nivel de resonancia?</b> En total R1 = 1, R2 = 3, R3 = 5, R4 = 7, R5 = 9, R6 (todas las skills al máximo) = 11 copias. Cada copia extra sube una skill un nivel, dos copias son un nivel de resonancia.",
      flow: "Diamantes después de cada banner", tryH: "Prueba: tirar una vez", tryB: "🎲 Tirar", again: "🎲 Otra vez", hit: (n) => `acierto en la tirada ${n}`, spark: (n) => `copia gratis en la tirada ${n}`, noC: "sin copia", got: (n, c) => `${n} tiradas, ${c} copias`,
      lad: "Todos los niveles de recompensa por tipo de banner", ladZ: "Tirada", ladR: "de nuevo cada 200 tiradas", rules: "Reglas y probabilidades", none2: "No hay banners activos ni próximos en los datos.",
      note: (p, m, ab, um) => `Reglas de los archivos del juego: SP y UR: 1 tirada = 1 ticket o ${p} diamantes, 0,1 % por tirada, +${um} % por tirada desde la ${ab}, la 140 garantizada. Memoria: 1 tirada = 1 ticket de memoria o ${m} diamantes, 0,2 % por tirada, +2,8 % por tirada desde la 81, la 100 garantizada. El pity sigue entre banners del mismo tipo y vuelve a 0 tras cada acierto. La copia gratis no lo reinicia. Los tickets solo sirven en banners de su tipo. Lo que termina antes se paga antes. Se guarda solo en este navegador.` },
    fr: { h: "Planificateur de tirages", intro: "Écris pour chaque bannière combien de tirages tu veux faire. Tes tickets servent d'abord, puis les diamants que tu auras le dernier jour de la bannière.",
      dia: "Diamants maintenant", diaH: "de ton solde ci-dessus", tk: { sp: "tickets SP", ur: "tickets UR", mem: "tickets mémoire" }, pity: (k) => `Pity ${k}`, left: (n) => `encore ${n} tirages avant le garanti`,
      game: (d) => `Tickets, pity et diamants repris du jeu (connexion ${d}).`, pred: "🔮 Prévisions", predT: "Compter les bannières estimées et les événements prévus", hid: (n) => `${n} bannières estimées sont masquées. Active « Prévisions » pour les voir.`,
      f: { all: "Toutes", sp: "SP", ur: "UR", mem: "Mémoire" }, clear: "Vider le plan", undo: "Annuler", auto: "Sans rien taper : le <a href=\"/client/\">HFH Client</a> et l'appli reprennent diamants, tickets et pity de ta connexion.", one: (a, b, c) => `Pour une copie : ${a} tirages une fois sur deux, ${b} dans 9 cas sur 10, ${c} toujours.`, more: "Réserve et bons", res: "Réserve de diamants (jamais en dessous)", vc: "Bons de lait au café que tu as", vb: "Bons de lait à la banane que tu as",
      none: "Aucun tirage prévu. Écris un nombre sur une bannière ci-dessous.", have: (t, d, p) => `Tu as ${t} tickets SP et ${d} diamants en ce moment. Cela fait ${p} tirages SP.`,
      plan: (n, a, b, c) => `Plan : ${n} tirages, ${a} avec des tickets et ${b} avec des diamants (${c} diamants)`, good: "Tes tickets et diamants suffisent pour tout le plan.", bad: (n, d) => `Il te manque ${n} tirages (${d} diamants). Prévois moins de tirages ou épargne plus longtemps.`, end: "Reste à la fin", ev: "des événements d'ici là",
      live: (d) => `en cours jusqu'au ${d}`, open: (d) => `sans date de fin, compté jusqu'au ${d}`, est: "Prévision", nw: "NOUVEAU", rr: "RERUN", pulls: "Tirages", q90: "1 copie 90 %", sure: "Garanti", free: "Copie gratuite", max: "Tout", zero: "0",
      empty: "Aucun tirage prévu", here: (d, t, k, n) => `Disponible ici : ${d} diamants et ${t} ${k}, assez pour ${n} tirages`, ut: (a) => `${a} tirages avec des tickets`, ud: (b, c) => `${b} tirages avec des diamants (${c} diamants)`, show: (n) => `Voir les ${n} bannières`, less: "Voir moins", ok: "Ça suffit ✓", no: (n, d, m) => `Pas assez. Il manque ${n} tirages (${d} diamants). Possibles : ${m}.`,
      ch: "de chance d'en avoir au moins 1", av: "copies en moyenne", gu: "garanties", aft: (d, t, k, p, c) => `Reste ensuite : ${d} diamants · ${t} ${k} · pity environ ${p}/${c}`, rew: "Récompenses de la bannière", selH: "Choisis ta carte", selM: "Choisis ta mémoire", selN: "Bannière au choix",
      it: { sp: "Tickets SP", ur: "Tickets UR", copy: "Copie gratuite", mem: "Tickets mémoire", ssr: "Pack de sélection SSR", cv: "Bons de lait au café", vb: "Bons de lait à la banane", mb: "Pack boost mémoire", pb: "Pack boost joueur", ct: "Tickets cheer limités", ml: "Coffret au choix : mémoire légendaire" },
      rewH: "Toutes les récompenses de ton plan", rewN: "Dès que tu prévois des tirages, tu vois ici les récompenses obtenues.", mk: { cv: "lait au café", vb: "lait à la banane" }, milk: (m, n, v, h) => `<b>${m} ${n}</b> avec ${v} bons${h ? ` (dont ${h} déjà là)` : ""}`,
      why: { cv: "20 bons de lait au café = 1 lait au café = +1 niveau de skill pour un joueur SP que tu as déjà, autant qu'une copie de plus. Deux d'entre eux font un niveau de résonance. Les bons ne viennent que des bannières SP.", vb: "20 bons de lait à la banane = 1 lait à la banane = +1 niveau de skill pour un joueur UR que tu as déjà, autant qu'une copie de plus. Deux d'entre eux font un niveau de résonance. Les bons ne viennent que des bannières UR." },
      cop: "<b>Combien de copies faut-il pour un niveau de résonance ?</b> Au total R1 = 1, R2 = 3, R3 = 5, R4 = 7, R5 = 9, R6 (tous les skills au max) = 11 copies. Chaque copie de plus monte un skill d'un niveau, deux copies font un niveau de résonance.",
      flow: "Diamants après chaque bannière", tryH: "Essai : tirer une fois", tryB: "🎲 Tirer", again: "🎲 Encore", hit: (n) => `réussite au tirage ${n}`, spark: (n) => `copie gratuite au tirage ${n}`, noC: "aucune copie", got: (n, c) => `${n} tirages, ${c} copies`,
      lad: "Tous les paliers de récompense par type de bannière", ladZ: "Tirage", ladR: "de nouveau tous les 200 tirages", rules: "Règles et chances", none2: "Aucune bannière en cours ou à venir dans les données.",
      note: (p, m, ab, um) => `Règles des fichiers du jeu : SP et UR : 1 tirage = 1 ticket ou ${p} diamants, 0,1 % par tirage, +${um} % par tirage dès le ${ab}e, 140e garanti. Mémoire : 1 tirage = 1 ticket mémoire ou ${m} diamants, 0,2 % par tirage, +2,8 % par tirage dès le 81e, 100e garanti. Le pity continue entre bannières du même type et repart à 0 après chaque réussite. La copie gratuite ne le remet pas à 0. Les tickets ne servent que sur les bannières de leur type. Ce qui finit en premier est payé en premier. Enregistré dans ce navigateur uniquement.` },
    pt: { h: "Planejador de giros", intro: "Escreva em cada banner quantos giros você quer fazer. Primeiro são usados seus tickets, depois os diamantes que você terá no último dia do banner.",
      dia: "Diamantes agora", diaH: "do seu saldo acima", tk: { sp: "tickets SP", ur: "tickets UR", mem: "tickets de memória" }, pity: (k) => `Pity ${k}`, left: (n) => `faltam ${n} giros para o garantido`,
      game: (d) => `Tickets, pity e diamantes trazidos do jogo (login ${d}).`, pred: "🔮 Previsões", predT: "Contar banners estimados e eventos previstos", hid: (n) => `${n} banners estimados estão ocultos. Ative “Previsões” para vê-los.`,
      f: { all: "Todos", sp: "SP", ur: "UR", mem: "Memória" }, clear: "Limpar plano", undo: "Desfazer", auto: 'Sem digitar: o <a href="/client/">HFH Client</a> e o app trazem diamantes, tickets e pity do seu login.', one: (a, b, c) => `Para uma cópia: ${a} giros em metade dos casos, ${b} em 9 de 10, ${c} sempre.`, more: "Reserva e vales", res: "Reserva de diamantes (nunca abaixo)", vc: "Vales de leite com café que você tem", vb: "Vales de leite de banana que você tem",
      none: "Nenhum giro planejado ainda. Escreva um número em um banner abaixo.", have: (t, d, p) => `Você tem ${t} tickets SP e ${d} diamantes agora. São ${p} giros SP.`,
      plan: (n, a, b, c) => `Plano: ${n} giros, ${a} com tickets e ${b} com diamantes (${c} diamantes)`, good: "Seus tickets e diamantes bastam para o plano inteiro.", bad: (n, d) => `Faltam ${n} giros (${d} diamantes). Planeje menos giros ou guarde por mais tempo.`, end: "Sobra no fim", ev: "de eventos até lá",
      live: (d) => `ativo até ${d}`, open: (d) => `sem data para acabar, contado até ${d}`, est: "Previsão", nw: "NOVO", rr: "RERUN", pulls: "Giros", q90: "1 cópia 90 %", sure: "Garantido", free: "Cópia grátis", max: "Tudo", zero: "0",
      empty: "Nenhum giro planejado", here: (d, t, k, n) => `Disponível aqui: ${d} diamantes e ${t} ${k}, dá para ${n} giros`, ut: (a) => `${a} giros com tickets`, ud: (b, c) => `${b} giros com diamantes (${c} diamantes)`, show: (n) => `Ver os ${n} banners`, less: "Ver menos", ok: "Dá ✓", no: (n, d, m) => `Não dá. Faltam ${n} giros (${d} diamantes). Possíveis: ${m}.`,
      ch: "de chance de pelo menos 1", av: "cópias em média", gu: "garantidas", aft: (d, t, k, p, c) => `Sobra depois: ${d} diamantes · ${t} ${k} · pity cerca de ${p}/${c}`, rew: "Recompensas do banner", selH: "Escolha sua carta", selM: "Escolha sua memória", selN: "Banner de seleção",
      it: { sp: "Tickets SP", ur: "Tickets UR", copy: "Cópia grátis", mem: "Tickets de memória", ssr: "Pacote de seleção SSR", cv: "Vales de leite com café", vb: "Vales de leite de banana", mb: "Pacote de reforço de memória", pb: "Pacote de reforço de jogador", ct: "Tickets de cheer limitados", ml: "Caixa de seleção de memória lendária" },
      rewH: "Todas as recompensas do seu plano", rewN: "Assim que você planejar giros, verá aqui as recompensas que ganha.", mk: { cv: "leite com café", vb: "leite de banana" }, milk: (m, n, v, h) => `<b>${m} ${n}</b> de ${v} vales${h ? ` (${h} você já tem)` : ""}`,
      why: { cv: "20 vales de leite com café = 1 leite com café = +1 nível de skill para um jogador SP que você já tem, o mesmo que mais uma cópia. Dois deles são um nível de ressonância. Os vales só vêm de banners SP.", vb: "20 vales de leite de banana = 1 leite de banana = +1 nível de skill para um jogador UR que você já tem, o mesmo que mais uma cópia. Dois deles são um nível de ressonância. Os vales só vêm de banners UR." },
      cop: "<b>Quantas cópias pede um nível de ressonância?</b> No total R1 = 1, R2 = 3, R3 = 5, R4 = 7, R5 = 9, R6 (todas as skills no máximo) = 11 cópias. Cada cópia a mais sobe uma skill em um nível, duas cópias são um nível de ressonância.",
      flow: "Diamantes depois de cada banner", tryH: "Teste: girar uma vez", tryB: "🎲 Girar", again: "🎲 De novo", hit: (n) => `acerto no giro ${n}`, spark: (n) => `cópia grátis no giro ${n}`, noC: "nenhuma cópia", got: (n, c) => `${n} giros, ${c} cópias`,
      lad: "Todos os níveis de recompensa por tipo de banner", ladZ: "Giro", ladR: "de novo a cada 200 giros", rules: "Regras e chances", none2: "Nenhum banner ativo ou futuro nos dados.",
      note: (p, m, ab, um) => `Regras dos arquivos do jogo: SP e UR: 1 giro = 1 ticket ou ${p} diamantes, 0,1 % por giro, +${um} % por giro a partir do ${ab}, o 140 garantido. Memória: 1 giro = 1 ticket de memória ou ${m} diamantes, 0,2 % por giro, +2,8 % por giro a partir do 81, o 100 garantido. O pity continua entre banners do mesmo tipo e recomeça após cada acerto. A cópia grátis não o zera. Tickets só valem em banners do seu tipo. O que termina primeiro é pago primeiro. Salvo só neste navegador.` } };
  const ICON = { sp: "img/ev/it/icon_item_318.webp", ur: "img/ev/it/icon_item_23.webp", mem: "img/ev/it/icon_wupin_zhuiyizhaomuquan.webp", cv: "img/ev/it/icon_item_39.webp" }, EMO = { copy: "🎁", vb: "🍌", mb: "🧠", pb: "⬆️", ssr: "📦", ct: "📣", ml: "🃏" };
  const ITEMS = ["t", "copy", "mem", "ssr", "cv", "vb", "mb", "pb", "ct", "ml"], KN = { sp: "SP", ur: "UR", mem: "MEM" }, TKEY = { sp: "tix", ur: "tixU", mem: "tixM" }, TK = { tix: "sp", tixU: "ur", tixM: "mem" }, PKEY = { sp: "pity", ur: "pityU", mem: "pityM" };
  const L = () => { const l = (document.documentElement.lang || "en").slice(0, 2); return T[l] ? l : "en"; }, t = () => T[L()];
  const esc = (x) => String(x == null ? "" : x).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const num = (v, d) => new Intl.NumberFormat(L(), { maximumFractionDigits: d || 0 }).format(v);
  const pct = (v) => new Intl.NumberFormat(L(), { style: "percent", maximumFractionDigits: (v > 0.99 && v < 1) || (v > 0 && v < 0.02) ? 1 : 0 }).format(v > 0.999 && v < 1 ? 0.999 : v);
  const day = (n, y) => new Date(n * 864e5 + 432e5).toLocaleDateString(L(), Object.assign({ day: "2-digit", month: "2-digit", timeZone: "UTC" }, y ? { year: "2-digit" } : {}));
  const clamp = (v, a, b) => { v = Math.floor(Number(v)); return v !== v ? a : Math.min(b, Math.max(a, v)); };
  const localDay = (ms) => { const d = ms ? new Date(ms) : new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };

  // ---------------------------------------------------------------- Gespeicherter Stand
  // Gespeichert wird nur, was jemand hier ändert, und zwei Fenster überschreiben sich nicht (lib/stand.js)
  const Q = window.HFHDiaState, store = window.HFHStand(KEY, Q.PSETS), P = store.open({ v: 2 }), core = () => (C = Q.core(window.HFHDia && window.HFHDia.state()));
  const heal = () => store.auto(P, () => { for (const k of ["want", "sel"]) if (!P[k] || typeof P[k] !== "object") P[k] = {}; migrate(); Q.pity(P); });
  const save = () => { if (store.save(P)) { heal(); later(0); } };
  // Alte Fassung (bis 23.12.2026): want {"<Banner-ID>-<Karte>": "1".."5" Kopien | "200".."600" bis zu diesem Zug}. Jetzt zählt überall die Zahl der Züge:
  // Kopien werden zu den Zügen, mit denen es in 9 von 10 Fällen klappt. Der alte Plan bleibt in P.old liegen.
  function migrate() {
    // Alte Einträge erkennt man am Text als Wert. Auch später noch: Der Abgleich mit einem zweiten Gerät (hub/account.js) kann einen alten Plan bringen
    const all = P.want, old = {}, neu = {}; for (const k in all) if (typeof all[k] === "string") old[k] = all[k]; else neu[k] = all[k];
    if (P.v === 2 && !Object.keys(old).length) return; const R = window.HFH_REL, dist = { sp: GL.pityDist("sp", P.pity), ur: GL.pityDist("ur", P.pityU) }, hits = [];
    for (const k in old) {
      const w = +old[k] || 1; let b = null, id = 0, key = "", ty = "sp", e = 1e9;
      if (/^est-\d+$/.test(k)) { key = k; } else if (/^\d{4}-\d{2}-\d{2}-/.test(k)) key = k; else {
        id = +k.slice(k.lastIndexOf("-") + 1); b = ((R && R.gl) || []).find((x) => String(x.id) + "-" + id === k && (x.c || []).includes(id));
        if (!b) continue; key = b.s.slice(0, 10) + "-" + id; ty = b.t === 9 || b.kind === "UR" ? "ur" : "sp"; e = b.e ? GL.lastDay(b.e) : GL.dn(b.s);
      }
      hits.push({ key, w, ty, e });
    }
    hits.sort((a, b) => a.e - b.e).forEach((h) => { const n = h.w >= 10 ? h.w : GL.need(h.ty, dist[h.ty], Math.min(5, h.w)).p90; if (!(neu[h.key] > 0)) neu[h.key] = n; dist[h.ty] = GL.odds(h.ty, dist[h.ty], n).dist; });
    if (Object.keys(old).length) P.old = Object.assign({}, P.old, old);
    // Bis zu welchem Login die alte Fassung die Tickets kannte, braucht lib/diastate.js auch noch, wenn hier schon neu gespeichert ist
    if (P.v !== 2 && P.tixT === undefined) P.tixT = +P.kontoT || 0;
    P.want = neu; P.v = 2;
  }
  heal();
  // Ein Feld, in dem gerade jemand schreibt, zeigt Neues von woanders erst, wenn er es verlässt. Im anderen Fenster zählt es nicht mehr als belegt
  let late = false; const busy = (el) => el === document.activeElement && document.hasFocus();
  addEventListener("storage", (e) => { if (e.key === KEY || e.key === "hfh:konto:res") { store.take(P); heal(); late = true; later(0); } });
  document.addEventListener("focusout", () => { if (late) { late = false; later(250); } });

  // ---------------------------------------------------------------- Eingaben für den Kern
  // Die Tickets hat lib/rechner.js (HFHDia.tix), jede Art mit dem Tag, für den sie gilt
  const EV = () => window.HFHDiaEv, have = () => { const D = window.HFHDia, q = D && D.tix ? D.tix() : {}; return { sp: clamp(q.sp, 0, 99999), ur: clamp(q.ur, 0, 99999), mem: clamp(q.mem, 0, 99999) }; };
  const pity = () => ({ sp: clamp(P.pity, 0, 139), ur: clamp(P.pityU, 0, 139), mem: clamp(P.pityM, 0, 99) });
  function input() {
    const E = EV(), D = window.HFHDia; let i = E && E.inp ? E.inp(pity()) : null;
    if (!i) { const s = localDay(); let d = 0; try { d = D && D.balanceOn ? D.balanceOn(C.iso(s)) : 0; } catch (e) {} i = { start: s, done: false, have: Object.assign({ dia: d }, have()), sources: [], plan: null, pity: pity() }; }
    return i;
  }
  const pred = () => { const E = EV(), c = E && E.cfg ? E.cfg() : null; return c ? !!c.pred : true; };
  let hidden = 0;
  function banners() {
    core(); if (!window.HFH_REL) return []; const now = C.gameDay(Date.now()), on = pred(), first = {};
    window.HFH_REL[C.server].forEach((b) => (b.c || []).forEach((id) => { if (!(first[id] <= b.s)) first[id] = b.s; }));
    const all = C.banners(window.HFH_REL, window.HFH_MEMB, now).filter((b) => !gone(b)); if (C === GL) store.auto(P, () => C.movePlan(all, P.want, P.sel)); // aus einer Prognose wurde ein fester Termin
    const out = all.filter((b) => !b.est || on || P.want[b.k] > 0); hidden = all.length - out.length;
    return out.map((b) => Object.assign({ on: b.s <= now, rr: !b.est && b.c && b.t !== "mem" && first[b.c] && C.dn(first[b.c]) < b.s }, b));
  }
  function compute() {
    const list = banners(), i = input(), res = clamp(P.res, 0, 1e9), W = P.want, PK = C === GL && window.HFHPacks;
    // Packs aus "Echtgeld-Packs": Diamanten und Tickets bis zum letzten Tag jedes Banners, als einmalige Einnahmen
    const pr = list.filter((b) => b.t !== "mem").map((b) => ({ k: b.k, id: b.c || (b.sel || [])[0], kind: KN[b.t], last: C.iso(b.e) })).sort((a, b) => (a.last < b.last ? -1 : a.last > b.last ? 1 : 0));
    i.sources = i.sources.slice(); let pk = null;
    if (PK && PK.forList && pr.length) { let g = []; try { g = PK.forList(pr, W); } catch (e) {} const was = { sp: 0, ur: 0, mem: 0, dia: 0 };
      g.forEach((x, n) => { const d = {}; let any = 0; for (const c of ["sp", "ur", "mem", "dia"]) { d[c] = (x[c] || 0) - was[c]; if (d[c]) any = 1; was[c] = x[c] || 0; } if (!any) return;
        if (C.dn(pr[n].last) <= i.start) for (const c in d) i.have[c] += d[c]; else i.sources.push(Object.assign({ n: "Packs", f: "once", a: pr[n].last }, d)); }); if (was.sp || was.ur || was.dia) pk = was; }
    // Stand ohne Reserve für die Anzeige "danach übrig"
    const bal = {}; if (list.length) C.walk(i, Math.max(i.start, ...list.map((b) => b.e)), (d, s) => { bal[d] = s.dia; });
    const inp = res ? Object.assign({}, i, { have: Object.assign({}, i.have, { dia: i.have.dia - res }) }) : i, R = C.pullPlan(inp, list, W);
    const ORD = { sp: 0, ur: 1, mem: 2 }, dist = {}, py = pity(); for (const k in ORD) dist[k] = C.pityDist(k, py[k]);
    let sp = 0; list.slice().sort((a, b) => a.e - b.e || ORD[a.t] - ORD[b.t] || a.s - b.s || (a.k < b.k ? -1 : 1)).forEach((b) => { const r = R.byKey[b.k]; r.nd = C.need(b.t, dist[b.t], 1); dist[b.t] = r.dist; sp += r.dia; r.left = Math.max(0, bal[Math.max(b.e, i.start)] - sp); });
    const plan = list.filter((b) => R.byKey[b.k].want > 0), le = plan.length ? Math.max(...plan.map((b) => b.e)) : 0, E = plan.length ? C.pullPlan(inp, list.filter((b) => b.e <= le), W) : R;
    return { list, i, R, pk, pr, ends: res, E, le };
  }

  // ---------------------------------------------------------------- Anzeige
  const MEM = () => { const B = window.HFHB && window.HFHB._, o = {}; ((B && B.MEMS) || []).forEach((m) => (o[m.id] = B.gt ? B.gt(m.name) : m.name)); return o; };
  const cName = (id) => (window.HFHW && window.HFHW.charName ? window.HFHW.charName(id) : String(id));
  const picked = (b) => (b.sel ? (b.sel.includes(P.sel[b.k]) ? P.sel[b.k] : null) : b.t === "mem" ? b.m : b.c);
  const order = (ids, mem) => (!mem && window.hfhRelOrder ? window.hfhRelOrder(ids.map((id) => ({ id }))).map((x) => x.id) : ids);
  const pic = (b, id) => (b.t === "mem" ? `<span class="pp-mem"><img src="img/mem/${id}.webp" alt="" loading="lazy"></span>` : `<span class="pp-face pp-${b.t}"><img src="img/head/${id}.webp" alt="" loading="lazy"></span>`);
  const nameOf = (b, x, M) => { const id = picked(b); return id ? (b.t === "mem" ? M[id] || (b.c ? cName(b.c) : x.f.mem) : cName(id)) : x.selN; };
  const ico = (it, kind) => { const k = it === "t" ? kind : it; return ICON[k] ? `<img class="pp-ico" src="${ICON[k]}" alt="" loading="lazy">` : `<span class="pp-ico" aria-hidden="true">${EMO[k] || "•"}</span>`; };
  const itN = (x, it, kind) => x.it[it === "t" ? kind : it];
  const chips = (rw, kind, x) => ITEMS.filter((it) => rw[it]).map((it) => `<span class="pp-chip">${ico(it, kind)}<b>${num(rw[it])}</b> ${esc(itN(x, it, kind))}</span>`).join("");
  let flt = "all", all = false, seed = 0, sig = "", last = null;

  function resHtml(b, r, x) {
    const tk = x.tk[b.t], cap = C.CURVE[b.t].cap;
    if (!r.want) return `<b class="pp-main">${x.empty}</b><p>${x.here(num(r.left), num(r.tixIn), tk, num(r.max))}</p><p class="hint">${x.one(r.nd.half, r.nd.p90, r.nd.sure)}</p>`;
    const rw = chips(r.rew, b.t, x);
    return `<b class="pp-main">${[r.fromTix && x.ut(num(r.fromTix)), r.fromDia && x.ud(num(r.fromDia), num(r.dia))].filter(Boolean).join(" + ") || x.here(num(r.left), num(r.tixIn), tk, num(r.max))}</b><p class="${r.missPulls ? "pp-bad" : "pp-ok"}">${r.missPulls ? x.no(num(r.missPulls), num(r.missDia), num(r.made)) : x.ok}</p>
      <p class="pp-odds"><b>${pct(r.any)}</b> ${x.ch} · <b>${num(r.exp, r.exp < 0.1 ? 2 : 1)}</b> ${x.av}${r.sure ? ` · <b>${r.sure}</b> ${x.gu}` : ""}</p><p>${x.aft(num(r.left), num(r.tixLeft), tk, num(r.pityAvg), cap)}</p>${rw ? `<div class="pp-chips" aria-label="${esc(x.rew)}">${rw}</div>` : ""}`;
  }
  const quick = (b, r, x) => [[r.nd.p90, `${x.q90} (${r.nd.p90})`], [r.nd.sure, `${x.sure} (${r.nd.sure})`]].concat(b.t === "mem" ? [] : [[200, `${x.free} (200)`]], [[r.max, `${x.max} (${num(r.max)})`], [0, x.zero]])
    .map(([n, l]) => `<button type="button" class="h-btn quiet s" data-ppq="${n}"${n && n === r.want ? ' aria-pressed="true"' : ""}>${l}</button>`).join("");
  // Wann ein Banner wirklich endet (Uhrzeit des Spielers, wie im Client): je Server {Schlüssel des Banners: Zeit aus der Tabelle}. Der Kern rechnet mit dem letzten
  // Spieltag. Der endet um 6:00 UTC des nächsten Tages, in Japan um 6:00 japanischer Zeit
  let ends = null;
  function table() {
    if (ends) return ends; ends = { gl: {}, jp: {} }; const R = window.HFH_REL || {}, M = window.HFH_MEMB || {};
    for (const r in ends) (R[r] || []).forEach((y) => { const d = y.s.slice(0, 10); ends[r][d + "-sel" + y.id] = y.e; (y.c || []).forEach((c) => (ends[r][d + "-" + c] = y.e)); });
    (M.gl || []).forEach((y) => { const d = y.s.slice(0, 10); ends.gl[d + "-msel" + y.id] = y.e; (y.m || []).forEach((m) => (ends.gl[d + "-m" + m] = y.e)); });
    return ends;
  }
  function endAt(b) {
    core(); const e = !b.est && table()[C.server][b.k]; return new Date(e && e.length > 10 ? Date.parse(e + (C === GL ? "Z" : "+09:00")) : (b.e + 1) * 864e5 + (C === GL ? 6 : -3) * 36e5 - 6e4);
  }
  // Japans Banner enden um 23:59 Uhr, der Spieltag erst um 6:00 Uhr. Dazwischen zählt der Kern sie noch mit, ziehen kann man dort aber nicht mehr
  const gone = (b) => !b.est && !b.open && endAt(b) <= Date.now();
  // Name eines Banners in der Sprache der Seite. Japans Tabelle hat ihn nur auf Japanisch; lief dasselbe Banner schon in Global, kommt er von dort
  function title(n) {
    if (!n) return ""; const l = L(); if (n[l] || n.en) return n[l] || n.en;
    const g = n.ja && ((window.HFH_REL || {}).gl || []).find((b) => b.name && b.name.ja === n.ja); return g ? g.name[l] || g.name.en : n.ja || "";
  }
  const endD = (b, y) => endAt(b).toLocaleDateString(L(), Object.assign({ day: "2-digit", month: "2-digit" }, y ? { year: "2-digit" } : {}));
  const endT = (b) => endD(b) + ", " + endAt(b).toLocaleTimeString(L(), { hour: "2-digit", minute: "2-digit" });
  const NEAR = 8;
  const far = (c) => { const o = {}; let n = 0; c.list.forEach((b, i) => { if (i >= NEAR && !(P.want[b.k] > 0)) { o[b.k] = 1; n++; } }); return { o, n }; };
  function card(b, r, x, M) {
    const id = picked(b), nm = nameOf(b, x, M), name = title(b.name), when = b.open ? x.open(day(b.e)) : b.on ? x.live(endT(b)) : `${b.est ? "≈ " : ""}${day(b.s)} ${{ de: "bis", en: "to", fr: "au" }[L()] || "a"} ${endD(b, 1)}`;
    const sel = b.sel ? `<div class="pp-sel" role="group" aria-label="${esc(b.t === "mem" ? x.selM : x.selH)}"><span class="hint">${b.t === "mem" ? x.selM : x.selH}</span><div class="pp-selg">${order(b.sel, b.t === "mem").map((i) => `<button type="button" data-ppsel="${i}" aria-pressed="${i === id}" title="${esc(b.t === "mem" ? M[i] || i : cName(i))}" aria-label="${esc(b.t === "mem" ? M[i] || i : cName(i))}">${pic(b, i)}</button>`).join("")}</div></div>` : "";
    return `<article class="pp-card${r.want ? " on" : ""}" data-k="${esc(b.k)}"><div class="pp-pic">${id ? pic(b, id) : `<span class="pp-face pp-${b.t}"><b aria-hidden="true">?</b></span>`}</div>
      <div class="pp-who"><div class="pp-when${b.on ? " live" : ""}">${when}</div><h3>${esc(nm)}</h3><div class="pp-tags"><span class="h-tag ${b.t === "mem" ? "ssr" : b.t}">${b.t === "mem" ? x.f.mem : KN[b.t]}</span>${b.est ? `<span class="h-tag warn">${x.est}</span>` : b.t === "mem" || b.sel ? "" : `<span class="h-tag">${b.rr ? x.rr : x.nw}</span>`}${name ? `<span class="hint">${esc(name)}</span>` : ""}</div></div>
      <div class="pp-in"><label class="field"><span>${x.pulls}</span><input type="number" inputmode="numeric" min="0" max="${C.PULL_MAX}" step="1" data-ppn value="${r.want || ""}" placeholder="0" aria-label="${esc(x.pulls + ": " + nm)}"></label><div class="pp-q">${quick(b, r, x)}</div></div>
      <div class="pp-res">${resHtml(b, r, x)}</div>${sel}</article>`;
  }
  function sumHtml(c, x) {
    const o = c.R.total, h = c.i.have, E = c.E.end, want = c.list.some((b) => P.want[b.k] > 0);
    if (!want) return `<b class="pp-main">${x.none}</b><p>${x.have(num(Math.max(0, h.sp)), num(h.dia), num(C.pull("sp", C.PULL_MAX, Math.max(0, h.sp), h.dia).made))}</p>`;
    const ev = c.E.ev, evT = ev ? ["dia", "sp", "ur", "mem"].filter((k) => ev[k]).map((k) => `${num(ev[k])} ${k === "dia" ? "💎" : x.tk[k]}`).join(", ") : "";
    return `<b class="pp-main">${x.plan(num(o.pulls), num(o.fromTix), num(o.fromDia), num(o.dia))}</b><p class="${o.missPulls ? "pp-bad" : "pp-ok"}">${o.missPulls ? x.bad(num(o.missPulls), num(o.missDia)) : x.good}</p>
      <p>${x.end} (${day(Math.max(c.le, c.i.start))}): <b>${num(Math.max(0, E.dia + c.ends))}</b> 💎 · <b>${num(E.sp)}</b> ${x.tk.sp} · <b>${num(E.ur)}</b> ${x.tk.ur} · <b>${num(E.mem)}</b> ${x.tk.mem}${evT ? ` <span class="hint">(${x.ev}: ${evT})</span>` : ""}</p>${c.pk && window.HFHPacks ? `<p class="hint">${window.HFHPacks.fromPacks(["sp", "ur", "dia"].filter((k) => c.pk[k]).map((k) => window.HFHPacks.chip(k, c.pk[k])).join(" "))}</p>` : ""}`;
  }
  function rewHtml(c, x) {
    const tot = { sp: {}, ur: {} }; c.list.forEach((b) => { const r = c.R.byKey[b.k]; if (r.made && tot[b.t]) for (const it in r.rew) tot[b.t][it] = (tot[b.t][it] || 0) + r.rew[it]; });
    const part = ["sp", "ur"].map((k) => {
      const v = k === "sp" ? "cv" : "vb", own = clamp(k === "sp" ? P.vc : P.vb, 0, 99999), n = (tot[k][v] || 0) + own, any = Object.keys(tot[k]).length;
      return `${any ? `<h4>${KN[k]}</h4><div class="pp-chips">${chips(tot[k], k, x)}</div>` : ""}${any || own ? `<p>${ico(v, k)} ${x.milk(num(Math.floor(n / MILK)), x.mk[v], num(n), own ? num(own) : 0)}</p>` : ""}<p class="hint">${x.why[v]}</p>`;
    }).join("");
    return `${Object.keys(tot.sp).length + Object.keys(tot.ur).length ? "" : `<p class="hint">${x.rewN}</p>`}${part}<p class="hint">${x.cop}</p>`;
  }
  function chart(c, x) {
    const pts = c.list.slice().sort((a, b) => a.e - b.e).map((b) => ({ v: c.R.byKey[b.k].left, w: c.R.byKey[b.k].want > 0, m: c.R.byKey[b.k].missPulls > 0, e: b.e })); if (pts.length < 2) return "";
    const W = Math.max(220, Math.min(640, (window.innerWidth || 728) - 88)), H = 150, hi = Math.max(1, ...pts.map((p) => p.v)), X = (i) => 10 + i * (W - 20) / (pts.length - 1), Y = (v) => H - 20 - v / hi * (H - 38), line = pts.map((p, i) => (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(p.v).toFixed(1)).join(" ");
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(x.flow)}"><path d="${line} L ${X(pts.length - 1)} ${H - 20} L ${X(0)} ${H - 20} Z" fill="rgba(70,224,220,.12)"/><path d="${line}" fill="none" stroke="#46e0dc" stroke-width="2"/>
      ${pts.map((p, i) => (p.w ? `<circle cx="${X(i)}" cy="${Y(p.v)}" r="4" fill="${p.m ? "#ff6b6b" : "#5fe3a1"}"/>` : "")).join("")}<text x="${W - 6}" y="13" text-anchor="end" fill="#b2b2c2" font-size="12">${num(hi)}</text><text x="6" y="${H - 5}" fill="#b2b2c2" font-size="12">${day(pts[0].e)}</text><text x="${W - 6}" y="${H - 5}" text-anchor="end" fill="#b2b2c2" font-size="12">${day(pts[pts.length - 1].e, 1)}</text></svg>`;
  }
  // kleiner Zufallsgenerator mit Startwert (gleicher Startwert = gleicher Durchgang)
  function rng(s) { let a = s >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let x = a; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }
  function tryOut(c, s) {
    const R = rng(s), py = pity(), ORD = { sp: 0, ur: 1, mem: 2 };
    return c.list.filter((b) => c.R.byKey[b.k].made > 0).sort((a, b) => a.e - b.e || ORD[a.t] - ORD[b.t]).map((b) => { const n = c.R.byKey[b.k].made, log = []; let got = 0;
      const free = {}; C.REW[b.t].forEach(([z, w, q]) => { if (w === "copy") free[z] = q; });
      for (let i = 1; i <= n; i++) { py[b.t]++; if (R() < C.chance(b.t, py[b.t])) { got++; log.push(["hit", i]); py[b.t] = 0; } if (free[i]) { got += free[i]; log.push(["spark", i]); } }
      return { b, n, got, log, pity: py[b.t] }; });
  }
  const tryHtml = (c, x, M) => `<p><button class="h-btn" type="button" data-pptry>${seed ? x.again : x.tryB}</button></p>${seed ? `<ul class="pp-try">${tryOut(c, seed).map((r) => `<li><b>${esc(nameOf(r.b, x, M))}</b>: ${r.log.length ? r.log.map((e) => x[e[0]](e[1])).join(", ") : x.noC}<div class="hint">${x.got(num(r.n), r.got)} · ${x.pity(KN[r.b.t])} ${r.pity}</div></li>`).join("")}</ul>` : ""}`;
  // Japans UR-Auswahl gibt dieselben Stufen alle 200 Züge wieder: Eine Runde genügt
  const ladder = (x) => ["sp", "ur"].map((k) => { const one = C !== GL && k === "ur", R = C.REW[k].filter(([n]) => !one || n <= 200);
    return `<h4>${KN[k]}${one ? ` <small class="hint">(${x.ladR})</small>` : ""}</h4><div class="tablewrap"><table class="bp"><thead><tr><th class="num">${x.ladZ}</th>${R.map(([n]) => `<th class="num">${n}</th>`).join("")}</tr></thead><tbody><tr><td></td>${R.map(([, it, q]) => `<td class="num" title="${esc(itN(x, it, k))}">${ico(it, k)}<div>×${q}</div></td>`).join("")}</tr></tbody></table></div>`; }).join("");
  // „Plan leeren“ meint den Plan, der gerade zu sehen ist: Was nur in Japans Banner-Liste steht, gehört zu Japan, alles andere zu Global
  const mine = (k) => (C !== GL) === (k in table().jp && !(k in table().gl)), wants = () => Object.keys(P.want).some(mine), undoable = () => !wants() && !!P.undo && Object.keys(P.undo).some(mine);
  // Kacheln für Tickets und Pity oben in „Dein Stand“, neben den Diamanten (wie auf der Seite „Pull-Planer“ im Client)
  function tiles(c, x) {
    const box = document.getElementById("ppTiles"), note = document.getElementById("kontoNote"); if (!box) return;
    const sub = (k) => x.left(C.CURVE[k].cap - pity()[k]);
    if (box.dataset.l !== L()) { box.dataset.l = L();
      const f = (k, l, v, max) => `<label class="field"><span>${l}</span><input type="number" inputmode="numeric" min="0" max="${max}" step="1" data-pp="${k}" value="${v}"></label>`;
      box.innerHTML = ["sp", "ur", "mem"].map((k) => `<div class="pp-tile"><div class="pp-two">${f(TKEY[k], x.tk[k], have()[k], 99999)}${f(PKEY[k], x.pity(k === "mem" ? x.f.mem : KN[k]), pity()[k], C.CURVE[k].cap - 1)}</div><small data-ppl="${k}">${sub(k)}</small></div>`).join("");
    } else for (const k in TKEY) { const v = { [TKEY[k]]: have()[k], [PKEY[k]]: pity()[k] };
      for (const n in v) { const el = box.querySelector(`[data-pp="${n}"]`); if (el && !busy(el) && el.value !== String(v[n])) el.value = v[n]; }
      const el = box.querySelector(`[data-ppl="${k}"]`), h = sub(k); if (el && el.innerHTML !== h) el.innerHTML = h; }
    if (note) { const h = P.kontoT ? x.game(new Date(P.kontoT).toLocaleString(L(), { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })) : x.auto; if (note.innerHTML !== h) note.innerHTML = h; }
  }

  function render() {
    const box = document.getElementById("ppPanel"); if (!box || !window.HFHDia) return;
    const x = t(), c = (last = compute()), N = clamp, cv = C.CURVE.sp; tiles(c, x);
    if (window.HFHPacks) window.HFHPacks.render(c.pr, P.want);
    if (!c.list.length) { box.innerHTML = `<h2>${x.h}</h2><p class="hint">${x.none2}</p>`; sig = ""; return; }
    const M = MEM(), s = JSON.stringify([L(), C.server, c.list.map((b) => [b.k, b.on]), P.sel, hidden, Object.keys(M).length]);
    if (s === sig && box.querySelector && box.querySelector(".pp-cards")) return refresh(box, c, x, M);
    sig = s; const kinds = ["sp", "ur", "mem"].filter((k) => k !== "mem" || c.list.some((b) => b.t === "mem")); if (!kinds.includes(flt)) flt = "all"; // Japan hat keine Memory-Banner
    const fld = (k, l, v, max, step) => `<label class="field"><span>${l}</span><input type="number" inputmode="numeric" min="0"${max ? ` max="${max}"` : ""} step="${step || 1}" data-pp="${k}" value="${v}"></label>`;
    const det = (k, h, body) => `<details class="pp-det" data-ppd="${k}"><summary>${h}</summary><div>${body}</div></details>`;
    box.innerHTML = `<h2>${x.h}</h2><p class="hint pp-lead">${x.intro}</p>
      <div class="pp-sum" aria-live="polite">${sumHtml(c, x)}</div>
      <div class="pp-bar"><label class="pp-sw"${C === GL ? "" : " hidden"}><input type="checkbox" data-pppred${pred() ? " checked" : ""}><span><b>${x.pred}</b><small>${x.predT}</small></span></label>
        <div class="pp-f" role="group">${["all"].concat(kinds).map((k) => `<button type="button" class="h-btn quiet s" data-ppf="${k}" aria-pressed="${flt === k}">${x.f[k]}</button>`).join("")}</div><button type="button" class="h-btn quiet s" data-ppclear${wants() ? "" : " hidden"}>${x.clear}</button><button type="button" class="h-btn quiet s" data-ppundo${undoable() ? "" : " hidden"}>${x.undo}</button></div>
      <div class="pp-cards" data-f="${flt}" data-all="${all ? 1 : 0}">${c.list.map((b) => card(b, c.R.byKey[b.k], x, M).replace("<article ", `<article data-t="${b.t}"${far(c).o[b.k] ? " data-far" : ""} `)).join("")}</div>${far(c).n ? `<p class="pp-more"><button type="button" class="h-btn" data-ppall aria-expanded="${all}">${all ? x.less : x.show(c.list.length)}</button></p>` : ""}${hidden ? `<p class="hint">${x.hid(hidden)}</p>` : ""}
      ${det("rew", x.rewH, rewHtml(c, x))}${det("flow", x.flow, chart(c, x))}${det("try", x.tryH, tryHtml(c, x, M))}
      ${det("more", x.more, `<div class="cp-grid">${fld("res", x.res, N(P.res, 0, 1e9), 1e9, C.COST.sp)}${fld("vc", x.vc, N(P.vc, 0, 99999), 99999)}${fld("vb", x.vb, N(P.vb, 0, 99999), 99999)}</div>`)}${det("lad", x.lad, ladder(x))}${det("rules", x.rules, `<p class="note">${x.note(C.COST.sp, C.COST.mem, cv.from + 1, num(cv.add * 100, 2))}</p>`)}`;
  }
  // Nur Zahlen austauschen, damit beim Tippen das Feld den Fokus behält
  function refresh(box, c, x, M) {
    const q = (s) => box.querySelector(s), hide = (el, h) => { if (el && el.hidden !== h) el.hidden = h; }, set = (el, h) => { if (el && el.innerHTML !== h) el.innerHTML = h; }, val = (el, v) => { if (el && !busy(el) && el.value !== String(v)) el.value = v; };
    hide(q("[data-ppclear]"), !wants()); hide(q("[data-ppundo]"), !undoable());
    const pr = q("[data-pppred]"); if (pr) pr.checked = pred(); set(q(".pp-sum"), sumHtml(c, x));
    c.list.forEach((b) => { const el = q(`.pp-card[data-k="${b.k}"]`), r = c.R.byKey[b.k]; if (!el) return; el.classList.toggle("on", !!r.want); set(el.querySelector(".pp-res"), resHtml(b, r, x)); val(el.querySelector("[data-ppn]"), r.want || "");
      const old = el.querySelector(".pp-q"), a = document.activeElement, i = old.contains(a) ? [...old.children].indexOf(a) : -1, h = quick(b, r, x); if (old.innerHTML !== h) { old.innerHTML = h; if (i >= 0 && old.children[i]) old.children[i].focus({ preventScroll: true }); } });
    const d = (k) => q(`[data-ppd="${k}"] > div`); set(d("rew"), rewHtml(c, x)); set(d("flow"), chart(c, x)); set(d("try"), tryHtml(c, x, M));
  }
  const later = (ms) => { clearTimeout(later.t); later.t = setTimeout(() => { try { render(); if (window.HFHCharRender) window.HFHCharRender(); } catch (e) { console.warn("pullplan", e); } }, ms); };
  const setWant = (k, n) => { n = clamp(n, 0, C.PULL_MAX); if (n) P.want[k] = n; else delete P.want[k]; save(); };
  document.addEventListener("input", (e) => {
    const el = e.target; if (!el.closest || !el.closest("#ppPanel, #ppTiles")) return;
    if (el.hasAttribute("data-ppn")) { setWant(el.closest("[data-k]").dataset.k, el.value); later(120); return; }
    const k = el.dataset.pp; if (!k) return; const max = { pity: 139, pityU: 139, pityM: 99, res: 1e9 }[k] || 99999, v = clamp(el.value, 0, max);
    if (TK[k]) window.HFHDia.tix(TK[k], v); else { P[k] = v; save(); } later(200);
  });
  document.addEventListener("change", (e) => {
    const el = e.target; if (!el.closest || !el.closest("#ppPanel, #ppTiles")) return;
    if (el.hasAttribute("data-ppn")) { const v = clamp(el.value, 0, C.PULL_MAX); el.value = v || ""; }
    else if (el.dataset.pp) el.value = TK[el.dataset.pp] ? have()[TK[el.dataset.pp]] : P[el.dataset.pp];
    else if (el.hasAttribute("data-pppred")) { const c = EV() && EV().cfg(); if (c) { c.pred = el.checked; if (EV().reset) EV().reset(); window.HFHDia.update(); } render(); const n = document.querySelector("[data-pppred]"); if (n) n.focus({ preventScroll: true }); }
  });
  document.addEventListener("click", (e) => {
    const el = e.target.closest && e.target.closest("#ppPanel button"); if (!el) return; const card = el.closest("[data-k]"), k = card && card.dataset.k, d = el.dataset;
    if (d.ppq !== undefined) { setWant(k, d.ppq); const f = card.querySelector("[data-ppn]"); f.value = +d.ppq || ""; render(); }
    else if (d.ppsel) { P.sel[k] = P.sel[k] === +d.ppsel ? 0 : +d.ppsel; save(); render(); const n = document.querySelector(`.pp-card[data-k="${k}"] [data-ppsel="${d.ppsel}"]`); if (n) n.focus({ preventScroll: true }); }
    else if (d.ppf) { flt = d.ppf; document.querySelector("#ppPanel .pp-cards").dataset.f = flt; const mo = document.querySelector("#ppPanel .pp-more"); if (mo) mo.hidden = flt !== "all"; document.querySelectorAll("#ppPanel [data-ppf]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.ppf === flt)); }
    else if (el.hasAttribute("data-ppall")) { all = !all; document.querySelector("#ppPanel .pp-cards").dataset.all = all ? 1 : 0; el.setAttribute("aria-expanded", all); el.textContent = all ? t().less : t().show(last.list.length); }
    else if (el.hasAttribute("data-ppclear")) { const weg = {}, rest = {}; for (const k in P.want) (mine(k) ? weg : rest)[k] = P.want[k]; if (Object.keys(weg).length) P.undo = weg; P.want = rest; save(); render(); const n = document.querySelector("#ppPanel [data-ppundo]"); if (n) n.focus({ preventScroll: true }); }
    else if (el.hasAttribute("data-ppundo")) { if (undoable()) P.want = Object.assign({}, P.want, P.undo); delete P.undo; save(); render(); const n = document.querySelector("#ppPanel [data-ppclear]"); if (n) n.focus({ preventScroll: true }); }
    else if (el.hasAttribute("data-pptry")) { seed = (Math.random() * 4294967296) >>> 0 || 1; render(); const n = document.querySelector("#ppPanel [data-pptry]"); if (n) n.focus({ preventScroll: true }); }
  });
  // Bei jeder Änderung im Diamanten-Rechner (Stand, Einnahmen, Sprache) mitrechnen
  const prev = window.HFHcp;
  window.HFHcp = function () { if (prev) prev.apply(this, arguments); try { render(); } catch (e) { console.warn("pullplan", e); } };
  window.HFHPullRender = render;
  // Plan setzen (Charakter-Planer) und für Tests (Node/Konsole)
  window.HFHPull = { endAt, endD, endT, gone, title, reveal: (k) => { const b = last && last.list.find((o) => o.k === k); if (!b) return; if (flt !== "all" && flt !== b.t) flt = "all"; sig = ""; render(); const el = document.querySelector(`#ppPanel .pp-card[data-k="${k}"]`); if (!el) return;
    el.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); const f = el.querySelector("[data-ppn]"); if (f) f.focus({ preventScroll: true }); }, set: (k, n) => { setWant(k, n); render(); }, state: () => P, banners, input, have, pity, last: () => last };
  window.HFHPullSim = { rng, tryOut, compute, REW: C.REW };
  const st = document.createElement("style");
  st.textContent = "#ppTiles{display:contents}#standPanel .pp-tile .field>span{text-transform:none;letter-spacing:0;font-size:.84rem;white-space:nowrap}#standPanel .pp-dia input{font-size:1.5rem;font-weight:800;padding-top:4px;padding-bottom:4px}#ppPanel .pp-lead{margin:0 0 12px}#standPanel .pp-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;margin:12px 0}#standPanel .pp-tile{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);border-radius:12px;padding:12px 14px;display:flex;flex-direction:column;gap:4px;min-width:0}#standPanel .pp-tile[hidden]{display:none}" +
    "#standPanel .pp-tile>span{color:#b8b8c7;font-size:.86rem}#standPanel .pp-tile>b{font-size:1.7rem;line-height:1.3}#standPanel .pp-tile small{color:#b8b8c7}#standPanel .pp-two{display:grid;grid-template-columns:1fr 1fr;gap:10px;align-items:end}#standPanel .pp-tile .field{margin:0;min-width:0}#standPanel .pp-tile input{width:100%;min-width:0}" +
    "#ppPanel .pp-bar{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;margin:14px 0}#ppPanel .pp-sw{display:flex;gap:10px;align-items:center;min-height:44px;cursor:pointer;margin-right:auto}#ppPanel .pp-sw input{width:22px;height:22px;flex:none}#ppPanel .pp-sw small{display:block;color:#b8b8c7}#ppPanel .pp-f{display:flex;flex-wrap:wrap;gap:6px}" +
    "#ppPanel .h-btn[aria-pressed=true]{border-color:#46e0dc;color:#46e0dc}#ppPanel .pp-sum{padding:14px 16px;border-radius:12px;border:1px solid rgba(70,224,220,.45);background:rgba(70,224,220,.07);margin:0 0 14px}#ppPanel .pp-sum p{margin:4px 0 0}#ppPanel .pp-main{font-size:1.05rem}" +
    "#ppPanel .pp-cards{display:grid;grid-template-columns:minmax(0,1fr);gap:12px}#ppPanel .pp-card>*{min-width:0}#ppPanel .pp-cards[data-f=all][data-all=\"0\"]>[data-far]{display:none}#ppPanel .pp-more{text-align:center}#ppPanel .pp-cards[data-f=sp]>:not([data-t=sp]),#ppPanel .pp-cards[data-f=ur]>:not([data-t=ur]),#ppPanel .pp-cards[data-f=mem]>:not([data-t=mem]){display:none}" +
    "#ppPanel .pp-card{display:grid;grid-template-columns:76px minmax(170px,1fr) minmax(250px,1.3fr) minmax(230px,1.4fr);gap:8px 16px;align-items:start;padding:14px 16px;border-radius:12px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.035)}#ppPanel .pp-card.on{border-color:rgba(70,224,220,.6)}" +
    "#ppPanel .pp-face{position:relative;display:block;width:72px;height:72px;border-radius:50%;overflow:hidden;background:#26263e center/cover;box-shadow:0 0 0 2px rgba(255,255,255,.16)}#ppPanel .pp-face.pp-sp{background-image:url(/img/game/portrait/bg6.png)}#ppPanel .pp-face.pp-ur{background-image:url(/img/game/portrait/bg5.png)}#ppPanel .pp-face img{width:100%;height:100%;object-fit:cover;display:block}#ppPanel .pp-face b{display:grid;place-items:center;height:100%;font-size:2rem}" +
    "#ppPanel .pp-mem{display:block;width:72px;height:72px;border-radius:10px;overflow:hidden;box-shadow:0 0 0 2px rgba(255,255,255,.16)}#ppPanel .pp-mem img{width:100%;height:100%;object-fit:cover;display:block}" +
    "#ppPanel .pp-when{color:#ffb14e;font-weight:700;font-size:.86rem}#ppPanel .pp-card h3{margin:2px 0 6px;font-size:1.02rem;line-height:1.25;hyphens:auto;overflow-wrap:break-word}#ppPanel .pp-tags{display:flex;flex-wrap:wrap;gap:6px;align-items:center}#ppPanel .pp-in .field{margin:0}#ppPanel .pp-in input{width:100%;font-size:1.15rem;font-weight:700}#ppPanel .pp-q{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}#ppPanel .pp-q .h-btn{padding-left:9px;padding-right:9px;border-color:rgba(255,255,255,.14)}#ppPanel .pp-q .h-btn[aria-pressed=true]{border-color:#46e0dc}" +
    "#ppPanel .pp-res p{margin:4px 0 0;color:#cfcfdb}#ppPanel .pp-res p.pp-ok,#ppPanel .pp-sum p.pp-ok{color:#5fe3a1;font-weight:700}#ppPanel .pp-res p.pp-bad,#ppPanel .pp-sum p.pp-bad{color:#ff8f8f;font-weight:700}#ppPanel .pp-chips{display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:6px}#ppPanel .pp-chip{display:inline-flex;align-items:center;gap:4px;font-size:.86rem;color:#dfdfe8}#ppPanel .pp-ico{width:18px;height:18px;object-fit:contain;display:inline-block;text-align:center;line-height:18px;font-size:14px;vertical-align:middle}" +
    "#ppPanel .pp-sel{grid-column:1/-1}#ppPanel .pp-selg{display:flex;flex-wrap:wrap;gap:8px;margin-top:6px}#ppPanel .pp-selg button{background:none;border:0;padding:3px;border-radius:14px;cursor:pointer;opacity:.75}#ppPanel .pp-selg .pp-face,#ppPanel .pp-selg .pp-mem{width:52px;height:52px}#ppPanel .pp-selg button[aria-pressed=true]{opacity:1;outline:3px solid #46e0dc}#ppPanel .pp-selg button:focus-visible{outline:3px solid #fff;opacity:1}" +
    "#ppPanel .pp-det{margin-top:10px;border:1px solid rgba(255,255,255,.1);border-radius:12px;padding:0 14px}#ppPanel .pp-det summary{cursor:pointer;font-weight:700;padding:12px 0;min-height:44px;box-sizing:border-box}#ppPanel .pp-det>div{padding-bottom:12px}#ppPanel .pp-det h4{margin:10px 0 4px}#ppPanel .pp-det svg{width:100%;height:auto;display:block}#ppPanel .pp-try{list-style:none;padding:0;margin:0;display:grid;gap:6px}#ppPanel .pp-try li{padding:8px 10px;border-radius:8px;background:rgba(255,255,255,.04)}" +
    "@media(max-width:1090px){#ppPanel .pp-card{grid-template-columns:76px 1fr}#ppPanel .pp-in,#ppPanel .pp-res{grid-column:1/-1}}@media(max-width:560px){#ppPanel .pp-card{padding:12px;grid-template-columns:60px 1fr;gap:8px 12px}#ppPanel .pp-pic .pp-face,#ppPanel .pp-pic .pp-mem{width:58px;height:58px}#ppPanel .pp-q .h-btn,#ppPanel .pp-bar .h-btn,#ppPanel .pp-more .h-btn,#ppPanel .pp-det .h-btn{min-height:44px}#standPanel .pp-tiles{grid-template-columns:1fr;gap:8px}#standPanel .pp-tile{padding:8px 12px}#ppTiles .pp-tile small{display:none}}";
  document.head.appendChild(st);
  // Ist die Unterseite nicht offen, wird erst beim Öffnen gerechnet (HFHDiaRe)
  const tab = document.getElementById("tab-diamanten"); try { if (!tab || !tab.hidden) render(); } catch (e) { console.warn("pullplan", e); }
})();
