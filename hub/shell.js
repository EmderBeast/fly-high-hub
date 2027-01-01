// Fly High Hub – Hülle (Umbau 13.12.2026): EINE Navigation für Wiki, CC-Simulator und Peak.
// Die drei Apps laufen weiter unverändert in Rahmen (iframes). Ihre eigenen Seitenleisten blendet die Hülle aus (CSS-Einschub),
// Seitenwechsel laufen wie bisher über die Knöpfe der App (Reihenfolge = PAGES in index.html).
// Hängt von außen an: guide/guide.js (location.hash "#app/seite", "main iframe.on", ".chatbtn", window.hfhHubLang),
// chat/chat.js (nav#top + #reload, window.hfhHubLang), Wiki-Startseite (parent .chatbtn). Diese Stellen stabil halten.
(function () {
  "use strict";
  // ---------- Bereiche und Seiten ----------
  // Hauptleiste nach den Fragen der Spieler (17.12.2026, Emder hat diese Fassung gewählt): CC, Peak, Diamanten & Pulls, Charaktere,
  // Events & Codes, Mehr. Vorher war sie nach Art der Seite sortiert (Teams, Cards, Events, Calculators). Zahlen dazu: 26 % der Aufrufe
  // gingen auf CC-Seiten, 11 % auf Peak, 16 % nur auf die Zwischenseiten. Die Schlüssel "cc-home" / "peak-home" heißen so, weil
  // "#cc" und "#peak" weiter direkt den Simulator bzw. die Peak-Meta öffnen (Links vom Bot und aus Discord).
  // l = langer Name (Übersicht, Aufklapp-Menü), s = kurzer Name für schmale Bildschirme.
  const AREAS = {
    exercising: { ico: "✎", de: "Exercising", en: "Exercising", d: { de: "Fragen, Antworten und Karten zum Training.", en: "Training questions, answers and cards." } },
    tiers: { ico: "▤", de: "Tierlisten", en: "Tier lists", d: { de: "Erstelle deine Liste oder vergleiche CC und Peak.", en: "Build your own list or compare CC and Peak." } },
    "cc-home":   { ico: "🏐", de: "CC", en: "CC", l: { de: "Club Contest (CC)", en: "Club Contest (CC)" }, d: { de: "Jede Woche gegen das Boss-Team einer Schule, es zählt die höchste Punktzahl: Team simulieren, verbessern und das beste Team finden.", en: "Every week against a school's boss team, the highest score counts: simulate your team, improve it and find the best one." } },
    "peak-home": { ico: "🏔️", de: "Peak", en: "Peak", l: { de: "Peak Challenge", en: "Peak Challenge" }, d: { de: "PvP, dein Team gegen die Teams anderer Spieler: was gerade stark ist und wie dein Team besser wird.", en: "PvP, your team against other players' teams: what is strong right now and how your team gets better." } },
    pulls:  { ico: "💎", de: "Pulls", en: "Pulls", l: { de: "Pull-Rechner", en: "Pull calculator" }, d: { de: "Reichen meine Diamanten, lohnt sich das Banner und wen hole ich als Nächstes?", en: "Will my diamonds last, is the banner worth it and who should I get next?" } },
    cards:  { ico: "🃏", de: "Charaktere", en: "Characters", d: { de: "Was kann diese Karte und wie baue ich sie? Spieler, perfekte Potentials, Memories, Coaches, Schulen und Bonds.", en: "What does this card do and how do I build it? Players, perfect potentials, memories, coaches, schools and bonds." } },
    events: { ico: "📅", de: "Events & Codes", en: "Events & codes", s: { de: "Events", en: "Events" }, d: { de: "Was läuft gerade: Events, Geschenk-Codes, Videos und der Meta-Bericht der Woche.", en: "What's on right now: events, gift codes, videos and the weekly meta report." } },
    more:   { ico: "➕", de: "Mehr", en: "More", d: { de: "Deine Karten, Community, Bestenlisten, der HFH Client und die App.", en: "Your cards, community, leaderboards, the HFH Client and the app." } },
    pro:    { ico: "🔬", de: "Für Profis", en: "For pros", s: { de: "Profis", en: "Pros" }, d: { de: "Formeln, Herkunft der Daten, Regeln der Simulatoren und Änderungslisten. Für den Anfang nicht nötig.", en: "Formulas, data sources, simulator rules and change logs. Not needed to get started." } },
    me:     { ico: "👤", de: "Ich", en: "Me", d: { de: "Dein Team, deine Karten, dein Sparplan und dein Konto.", en: "Your team, your cards, what to save for and your account." } }
  };
  // „Ich“ (24.12.2026) ist nur eine Übersicht, der rechte Punkt der Handy-Leiste: ihre Seiten bleiben in ihren Bereichen, darum fehlt sie in AREA_ORDER
  const ICH = ["me/for-you", "scan/account", "me/save", "me/pick", "scan/pots", "me/club", "me/leaderboard"];
  const AREA_ORDER = ["cc-home", "peak-home", "pulls", "cards", "events", "exercising", "tiers", "pro", "more"];
  // Alte Bereichs-Adressen (bis 17.12.2026) -> neue Übersicht
  const OLD_AREAS = { teams: "cc-home", tools: "pulls" };
  // [Adresse, Bereich, Gruppe, Name DE, Name EN, Beschreibung DE, Beschreibung EN, top = auf der Übersicht hervorheben]
  const R = [
    ["wiki/tier-list", "tiers", "", "Eigene Tier List", "Your own tier list", "Spieler selbst einsortieren und die Liste teilen.", "Rank the players yourself and share your list."],
    ["cc/tierlist", "tiers", "", "CC-Tierlist", "CC tier list", "Spieler-Rangliste für Club Contest, aus dem Simulator.", "Player ranking for Club Contest, from the simulator."],
    ["peak/tierlist", "tiers", "", "Peak-Tierlist", "Peak tier list", "Spieler-Rangliste für Peak.", "Player ranking for Peak."],
    // CC: alles für Club Contest
    // CC und Peak (Emder 17.12.2026: "immer gleich"): beide Listen haben dieselben sechs Punkte in derselben Reihenfolge (Simulator, Meta,
    // Team Coach, Tierlist, Inventar, Videos). Darunter steht, was es nur auf einer Seite gibt. Neue Seite für eine Seite = Gegenstück prüfen.
    ["cc/lineup", "cc-home", "", "CC-Simulator", "CC simulator", "Club-Contest-Team aufstellen und viele Matches simulieren: Wie viele Punkte macht dein Team?", "Set up your Club Contest team and simulate many matches: how much does your team score?", 1],
    ["pot/perfect", "cc-home", "", "CC Potentials", "CC Potentials", "Für jede Karte die besten Potentials im Club Contest: Sets, Hauptwerte, Nebenwerte (auch je Resonanz), perfekte Zielwerte und alle getesteten Möglichkeiten.", "For every card the best potentials in Club Contest: sets, main stats, substats (also per resonance), perfect target values and every tested option.", 1],
    // 22.12.2026 (Emder: „viele wollen wissen, ob R2 reicht oder man R4 braucht, und wie gut die Karte dann gegenüber anderen ist“)
    ["reso/cc", "cc-home", "", "CC-Resonanz: reicht R2?", "CC resonance: is R2 enough?", "Reicht R2 oder braucht die Karte R4? Für jede Karte die Stärke auf jeder Resonanz-Stufe im eigenen Bestteam, der Rang gegenüber den anderen Karten und warum.", "Is R2 enough or does the card need R4? For every card its strength on every resonance step in its own best team, its rank against the other cards and why.", 1, "resonance resonanz r1 r2 r3 r4 r5 r6 copies kopien dupes skill level is r2 enough reicht r2 braucht r4 need r4"],
    ["cc/meta", "cc-home", "", "CC-Meta", "CC meta", "Die stärksten Club-Contest-Teams, für Global und Japan. Öffnet gleich das beste Team gegen den Gegner dieser Woche.", "The strongest Club Contest teams, Global and Japan. Opens the best team against this week's opponent right away.", 1, "best teams beste teams bestes team best team meta this week diese woche strongest"],
    ["cc/ai-coach", "cc-home", "", "Team Coach (CC)", "Team Coach (CC)", "Tipps, wie dein Club-Contest-Team mehr Punkte macht.", "Tips on how your Club Contest team scores more.", 1, "ai coach ki-coach ki coach improve team verbessern improvements"],
    ["cc/inventory", "cc-home", "", "Inventar (CC)", "Inventory (CC)", "Deine Spieler, Memories, Potentials und Coaches für den CC-Simulator.", "Your players, memories, potentials and coaches for the CC simulator."],
    ["wiki/cc-videos", "cc-home", "", "CC-Videos", "CC videos", "Erklärvideos zu Club Contest: Bestteams mit Rechnung, Guides, kommende SPs.", "Club Contest explainer videos: best teams with the math, guides, upcoming SPs."],
    // 19.12.2026 (Emder: „die sollen dann im Reiter CC und Peak stehen“): Potentials (CC) / (Peak), beide an 7. Stelle nach den Videos
    ["scan/team", "cc-home", "", "Team-Scanner", "Team scanner", "Screenshot deiner Aufstellung hochladen: Karten werden erkannt und im CC-Simulator geprüft. Alles bleibt in deinem Browser.", "Upload a lineup screenshot: the cards are recognised and checked in the CC simulator. Everything stays in your browser."],
    ["wiki/club-contest", "cc-home", "", "Club-Contest-Plan", "Club Contest schedule", "Welche Schule ist diese Woche dran? Ablauf, Bosse, Reihenfolge.", "Which school is up this week? Schedule, bosses, order."],
    // Peak: alles für Peak Challenge
    ["peak/lineup", "peak-home", "", "Peak-Simulator", "Peak simulator", "Eigenes Peak-Team gegen die stärksten Gegner spielen lassen.", "Play your own Peak team against the strongest opponents.", 1],
    ["pot/perfect-peak", "peak-home", "", "Peak Potentials", "Peak Potentials", "Für jede Karte die besten Potentials in der Peak Challenge, eigene Rechnung mit der Peak-Engine: Sets, Hauptwerte, Nebenwerte, Wirkung und alle getesteten Möglichkeiten.", "For every card the best potentials in Peak Challenge, calculated with the Peak engine: sets, main stats, substats, effect and every tested option.", 1],
    ["reso/peak", "peak-home", "", "Peak-Resonanz: reicht R2?", "Peak resonance: is R2 enough?", "Reicht R2 oder braucht die Karte R4 in der Peak Challenge? Siegquote ihres Teams auf jeder Resonanz-Stufe, Angriff und Abwehr getrennt, und warum.", "Is R2 enough or does the card need R4 in Peak Challenge? The win rate of its team on every resonance step, attack and defense separately, and why.", 1, "resonance resonanz r1 r2 r3 r4 r5 r6 copies kopien dupes skill level is r2 enough reicht r2 braucht r4 need r4"],
    ["peak/meta", "peak-home", "", "Peak-Meta", "Peak meta", "Die stärksten Teams im PvP-Modus Peak, für Global und Japan.", "The strongest teams in the Peak PvP mode, Global and Japan.", 1],
    ["peak/ai-coach", "peak-home", "", "Team Coach (Peak)", "Team Coach (Peak)", "Tipps zu deinem Peak-Team.", "Tips for your Peak team.", 1, "ai coach ki-coach ki coach improve team verbessern"],
    ["peak/inventory", "peak-home", "", "Inventar (Peak)", "Inventory (Peak)", "Deine Spieler für die Peak-Simulation.", "Your players for the Peak simulation."],
    ["wiki/peak-videos", "peak-home", "", "Peak-Videos", "Peak videos", "Erklärvideos zu Peak Challenge: Guide, Bestteams, Tierliste, kommende SPs.", "Peak Challenge explainer videos: guide, best teams, tier list, upcoming SPs."],
    ["peak/improve", "peak-home", "", "Peak-Team verbessern", "Improve Peak team", "Welcher Tausch dein Peak-Team am meisten stärkt.", "Which swap improves your Peak team the most."],
    // Diamanten & Pulls: reichen die Diamanten, lohnt das Banner, wen als Nächstes
    ["wiki/diamond-calculator", "pulls", "", "Diamanten-Rechner & Pull-Planer", "Diamond calculator & pull planner", "Reichen meine Diamanten bis zum Wunsch-Banner?", "Will my diamonds last until the banner I want?", 1],
    ["me/save", "pulls", "", "Worauf sparen?", "What to save for?", "Was du als Nächstes holst – CC und Peak getrennt, mit Diamanten, Pity und Resonance Swap.", "What to get next – CC and Peak separately, with diamonds, pity and Resonance Swap.", 1],
    ["me/pick", "pulls", "", "Welche SP soll ich nehmen?", "Which SP should I pick?", "Auswahl-Banner: welche SP-Karte aus der Wahlbox dir mit einer Kopie am meisten bringt, für CC und Peak, mit deinen Karten.", "Select banner: which SP card from the choice box helps you most with one copy, for CC and Peak, with your cards.", 1, "which sp best sp first sp select banner supreme select recruit choice box 200 pulls pull 200 welche sp beste sp auswahl-banner auswahlbanner auswahlrekrutierung wahlbox auswahlbox zug 200 which memory best memory memory select banner memory wishlist welche memory memory-auswahl"],
    ["me/for-you", "pulls", "", "Für dich", "For you", "Dein bestes CC- und Peak-Team aus deinen Karten und die eine Karte, die dir am meisten bringt.", "Your best CC and Peak team from your cards, and the one card that helps you most.", 1],
    ["wiki/banners", "pulls", "", "Banner & Release-Plan", "Banners & release plan", "Alle Banner, neu oder Rerun, mit Terminen. Schalter „Predictions“ zeigt, wann Japan-Karten nach Global kommen.", "All banners, new or rerun, with dates. The “Predictions” switch shows when Japan cards come to Global.", 1],
    ["wiki/release-plan", "pulls", "", "Release-Plan", "Release plan", "Wann kommen Japan-Karten nach Global?", "When do Japan cards come to Global?"],
    ["me/banners", "pulls", "", "Banner-Wert", "Banner worth", "Lohnt sich das Banner für dein Konto? +x % fürs beste Team, dazu Diamanten und Pity.", "Is the banner worth it for your account? +x% for your best team, plus diamonds and pity.", 1],
    ["wiki/gacha-calculator", "pulls", "", "Gacha-Rechner", "Gacha calculator", "Chancen und Ziehungen bis zur Wunschkarte.", "Odds and pulls until the card you want."],
    // Charaktere
    ["wiki/players", "cards", "", "Spieler", "Players", "Alle Karten mit Skills, Werten, Potentialen und Videos.", "All cards with skills, stats, potentials and videos.", 1],
    // 23.12.2026: „Oikawa oder Kageyama?“ ist die häufigste Frage im Discord
    ["me/compare", "cards", "", "Zwei Karten vergleichen", "Compare two cards", "Wen ziehen, wen aufbauen? Zwei Karten nebeneinander: wer im Club Contest und wer in Peak besser ist, mit Zahl und Grund.", "Who to pull, who to build? Two cards side by side: who is better in Club Contest and who in Peak, with number and reason.", 1, "vs versus oder or wen ziehen who to pull which one better besser vergleich vergleichen comparison duell"],
    ["wiki/memories", "cards", "", "Memories", "Memories", "Alle Memories und ihre Effekte.", "All memories and their effects."],
    ["wiki/coaches", "cards", "", "Coaches", "Coaches", "Alle Coaches und was sie bewirken.", "All coaches and what they do."],
    ["wiki/bonds", "cards", "", "Bonds", "Bonds", "Bonds und Sammlungen: wer mit wem zusammen stärker wird.", "Bonds and collections: who gets stronger together."],
    ["wiki/schools", "cards", "", "Schulen", "Schools", "Schulen mit ihren Spielern.", "Schools and their players."],
    // Events & Codes
    ["wiki/events", "events", "", "Events & Videos", "Events & videos", "Laufende und kommende Events als Timeline mit Belohnungen, darunter die Erklärvideos.", "Current and upcoming events as a timeline with rewards, explainer videos below.", 1],
    ["wiki/codes", "events", "", "Codes", "Codes", "Geschenk-Codes zum Einlösen.", "Gift codes to redeem.", 1],
    ["wiki/videos", "events", "", "Videos", "Videos", "Alle Erklärvideos zu Karten, Events, Gacha und Einstieg, mit Kommentaren.", "All explainer videos on cards, events, gacha and getting started, with comments."],
    ["me/meta", "pro", "", "Meta-Bericht", "Meta report", "Jeden Montag: was sich geändert hat – Tierlisten, Bestteams, Simulator, Banner, Codes, Videos.", "Every Monday: what changed – tier lists, best teams, simulator, banners, codes, videos."],
    ["me/jp-preview", "events", "", "JP-Vorschau", "JP preview", "JP-Karten vor Global: Stärke, eigenes Bestteam und wann sie kommen.", "JP cards before Global: strength, own best team and when they arrive."],
    // Mehr: Team Builder und Client haben zusätzlich ihren festen Reiter (TB, CL); „Meine Karten“ stand bis 17.12.2026 unter „Für Profis“ und war für Einsteiger ausgeblendet
    ["wiki/team-builder", "more", "", "Team Builder", "Team Builder", "Team wie im Spiel zusammenstellen, mit Bonds und Teilen-Code.", "Build a team like in the game, with bonds and a share code.", 1],
    ["scan/account", "more", "", "Meine Karten", "My cards", "Deine Karten einmal speichern, Hub-weit nutzen (Konto-Import).", "Save your cards once and use them across the Hub (account import).", 1],
    ["scan/pots", "more", "", "Meine Potentials", "My potentials", "Alle Potentials aus deinem Konto, jede Seltenheit, mit Haupt- und Nebenwerten, Rolls und Spieler.", "Every potential of your account, every rarity, with main and substats, rolls and player."],
    ["com/feed", "more", "", "Community: Teams & Hilfe", "Community: teams & help", "Teams teilen, um Hilfe fragen und Verbesserungen bekommen: andere sehen dein Team und Inventar und schicken dir ihren Vorschlag.", "Share teams, ask for help and get improvements: others see your team and inventory and send you their suggestion.", 1],
    ["me/club", "more", "", "Club", "Club", "Die CC-Wochenwerte deines Clubs und das Wochenarchiv.", "Your club’s weekly CC scores and previous weeks."],
    ["me/leaderboard", "more", "", "Bestenlisten", "Leaderboards", "CC-Score, Peak und Match-Guess-Trefferquote echter Spieler, direkt aus dem HFH Client.", "CC score, Peak and Match Guess hit rate of real players, straight from the HFH Client."],
    // 17.12.2026 (Hikenplays-Stream: Download nicht gefunden, Suche "client" zeigte nur die Bestenlisten): eigene Seite außerhalb der Rahmen, siehe EXT
    ["client/download", "more", "", "HFH Client (PC-Download)", "HFH Client (PC download)", "Kostenloses PC-Programm für LDPlayer und BlueStacks: holt dein Konto und deine Teams aus dem Spiel in den Hub, dazu Live-HUD, Clips und Team Coach.", "Free PC app for LDPlayer and BlueStacks: brings your account and teams from the game into the Hub, plus live HUD, clips and Team Coach.", 1, "download herunterladen launcher installieren install windows exe ldplayer bluestacks emulator hud overlay capture mitschnitt konto account import desktop programm app"],
    ["scan/app", "more", "", "App: Konto aus dem Spiel", "App: account from the game", "Android-App: liest beim Login dein Konto (Spieler, Potentials, Diamanten, SP-Tickets) und trägt es im Hub ein. Nur Global, nur lesend.", "Android app: reads your account at login (players, potentials, diamonds, SP tickets) and puts it into the Hub. Global only, read only."],
    ["status/live", "more", "", "Status des Hubs", "Hub status", "Was im Hub gerade läuft und was nicht, mit den letzten Ausfällen.", "What is running in the Hub right now and what is not, with recent outages.", 0, "ausfall störung kaputt offline server down outage uptime bot discord geht nicht not working"],   // eigene Seite, siehe EXT
    ["wiki/exercising-questions", "exercising", "ex", "Exercising-Fragen", "Exercising questions", "Alle Exercising-Fragen mit Antworten.", "All Exercising questions with answers."],
    ["wiki/exercising-bot", "exercising", "ex", "Exercising: Bot", "Exercising: bot", "Frage eintippen, Antwort bekommen.", "Type a question, get the answer."],
    ["wiki/exercising-cards", "exercising", "ex", "Exercising: Karten", "Exercising: cards", "Exercising-Karten im Überblick.", "Exercising cards at a glance."],
    // Für Profis (17.12.2026, Emder: „sortiere viel mehr noch bei For pros ein“): Bestteam je Spieler, Sichern, Potential-Rechner, Hintergrund
    ["cc/best-team", "pro", "acc", "Bestes Team je Spieler", "Best team per player", "Für jeden Spieler das beste CC-Team mit ihm.", "The best CC team for each player."],
    ["cc/save", "pro", "acc", "Speichern & Laden", "Save & load", "Teams und Konto sichern oder auf ein anderes Gerät holen.", "Back up teams and account or move them to another device."],
    ["cc/potential-calculator", "pro", "acc", "Potential-Rechner", "Potential calculator", "Potentials und Memories für dein CC- oder Peak-Team", "Potentials and memories for your CC or Peak lineup"],
    ["wiki/formula", "pro", "bg", "Formeln", "Formulas", "Wie die Werte im Spiel berechnet werden.", "How the game calculates the stats."],
    ["wiki/sources", "pro", "bg", "Herkunft der Daten", "Data sources", "Woher jede Mechanik stammt: Mitschnitt, Tabelle oder Skilltext.", "Where each mechanic comes from: capture, table or skill text."],
    ["wiki/substitutions", "pro", "bg", "Auswechslung: was bleibt?", "Substitutions: what stays?", "Welche Skill-, Resonanz-, Bond- und Memory-Effekte nach dem Auswechseln weiterwirken.", "Which skill, resonance, bond and memory effects keep working after a sub-out."],
    ["wiki/sim-accuracy", "pro", "bg", "Sim vs. echtes Spiel", "Sim vs. real game", "Wie nah der CC-Simulator an echten Garena-Matches liegt: Abweichung in %, Matches, Grenzen.", "How close the CC simulator is to real Garena matches: gap in %, matches, limits."],
    ["cc/rules", "pro", "bg", "Simulator-Regeln", "Simulator rules", "Annahmen und Einstellungen der Simulatoren, für Club Contest und Peak.", "Assumptions and settings of the simulators, for Club Contest and Peak."],
    ["peak/rules", "pro", "bg", "Regeln Peak", "Peak rules", "Regeln und Annahmen der Peak-Simulation.", "Rules and assumptions of the Peak simulation."],
    ["peak/hfh-bot", "pro", "bg", "HFH-Bot (Peak)", "HFH bot (Peak)", "Der Peak-Gegner-Bot und wie er spielt.", "The Peak opponent bot and how it plays."],
    ["cc/new", "pro", "bg", "Was ist neu (CC)", "What's new (CC)", "Änderungsliste des CC-Simulators.", "Change log of the CC simulator."],
    ["wiki/home", "", "", "Start", "Home", "", ""]
  ];
  // Zusammengelegte Seiten (17.12.2026, Emder: „My account (CC) und (Peak) zusammenfassen, oben ein Schalter mit Peak und CC“):
  // im Menü steht nur die erste Adresse, oben in der Brotkrumen-Zeile schaltet man um. Beide Adressen bleiben gültig
  // (Bot, Discord, alte Links). Zweite Adresse -> erste. Der Banner-Eintrag zeigt den Release-Plan gleich mit (Schalter „Predictions“).
  // 18.12.2026 (Emder: „Potential Guide ist nicht in CC und Peak unterteilt“): Potential-Guide und Perfekte Potentials haben je eine
  // CC- und eine Peak-Fassung, ein Menü-Eintrag mit Schalter oben (peak/potentials stand vorher allein unter „For pros“)
  const TWIN = { "peak/lineup": "cc/lineup", "peak/inventory": "cc/inventory", "wiki/peak-videos": "wiki/cc-videos", "peak/ai-coach": "cc/ai-coach", "peak/tierlist": "cc/tierlist", "peak/rules": "cc/rules", "peak/meta": "cc/meta", "pot/perfect-peak": "pot/perfect", "reso/peak": "reso/cc" };
  // 19.12.2026: alte Potential-Guide-Seiten -> die zusammengelegte Seite (Links aus Bot, Discord, Videos gehen weiter, auch mit /<Karten-id>)
  const MOVED = { "cc/potential-guide": "pot/perfect", "peak/potentials": "pot/perfect-peak", "cc/potentials": "pot/perfect", "cc/resonance": "reso/cc", "peak/resonance": "reso/peak" };
  // 20.12.2026 (Emder): sprechende Adressen für die Potential-Seiten. Intern bleiben pot/perfect(-peak) (Pins, Namen, Menü-Merker),
  // in der Adresszeile und in Links steht #cc/potentials bzw. #peak/potentials (MOVED leitet zurück; alte Links gehen weiter).
  const PRETTY = { "pot/perfect": "cc/potentials", "pot/perfect-peak": "peak/potentials", "reso/cc": "cc/resonance", "reso/peak": "peak/resonance" };   // 22.12.2026: Resonanz-Seiten ebenso
  const pretty = h => { const s = String(h || "").split("/"), k = s.slice(0, 2).join("/"); return PRETTY[k] ? [PRETTY[k]].concat(s.slice(2)).join("/") : h; };
  const TWIN2 = {}; Object.keys(TWIN).forEach(k => { TWIN2[TWIN[k]] = k; });
  // Im Menü zusammengelegt (nur ein Eintrag) sind seit dem 17.12.2026 abends nur noch Release-Plan und die Peak-Regeln; die Team-Seiten
  // stehen einzeln in ihrem Bereich CC bzw. Peak.
  const MERGED = { "wiki/release-plan": "wiki/banners", "peak/rules": "cc/rules" };   // 19.12.: Potential-Seiten wieder einzeln (CC und Peak), Schalter oben bleibt (TWIN)   // nicht im Menü, gehört zu …
  // Bereiche mit festen Spalten: Seiten bleiben immer nach diesen Gruppen sortiert (eigene Reihenfolge gilt innerhalb der Gruppe)
  // (17.12.2026 kurz für "Teams" genutzt: links CC, rechts Peak. Seit CC und Peak eigene Reiter sind, hat kein Bereich mehr Spalten.)
  const COLS = {};
  const head = id => MERGED[id] || id;
  // Seiten, die nicht in einem Rahmen der Hülle laufen, sondern eine eigene Adresse haben (Menü, Übersicht, Suche und "#client/download" führen dorthin)
  const EXT = { "client/download": "/client/download/", "status/live": "/status/" };
  const GROUPS = { cc: ["Club Contest (CC)", "Club Contest (CC)"], peak: ["Peak Challenge", "Peak Challenge"], both: ["Für beide & mehr", "For both & more"], acc: ["Konto & Werkzeuge", "Account & tools"], ex: ["Exercising", "Exercising"], bg: ["Hintergrund & Regeln", "Background & rules"] };
  // Erklärvideo je Tab (16.12.2026), gefüllt aus discord/tabs.json
  const TABVID = {}, TVX = { de: ["So funktioniert's", "Kurzes Video: so funktioniert diese Seite", "Schließen"], en: ["How it works", "Short video: how this page works", "Close"] };
  const GDESC = { cc: ["Jede Woche gegen das Boss-Team einer Schule: Es zählt die höchste Punktzahl.", "Every week against a school's boss team: the highest score counts."], peak: ["PvP: dein Team gegen die Teams anderer Spieler.", "PvP: your team against other players' teams."] };
  const ROUTE = {}; R.forEach(r => { ROUTE[r[0]] = { id: r[0], area: r[1], grp: r[2], de: r[3], en: r[4], dde: r[5], den: r[6], top: !!r[7] }; });
  // 19.12.2026 (Emder: „man soll selber Seiten umbenennen und die Unterpunkte verschieben können, z. B. Potentials wieder zu Characters“):
  // Standard-Bereich und -Name je Seite; eigene Werte aus ⚙️ Anpassen (prefs.move / prefs.names) schreibt applyCustom() in R und ROUTE
  const DEF = {}; R.forEach(r => { DEF[r[0]] = [r[1], r[3], r[4]]; });
  // Kurzadressen: "#players" → wiki/players, "#cc-simulator" → cc/lineup usw.
  const CL = "client/download";     // fester Reiter "Client" in der Leiste oben (führt auf die Download-Seite)
  const TB = "wiki/team-builder";   // fester Platz in der Leiste oben und unten am Handy
  const ALIAS = { home: "wiki/home", start: "wiki/home", "cc-simulator": "cc/lineup", "cc-sim": "cc/lineup", simulator: "cc/lineup", "peak-meta": "peak/meta", peak: "peak/meta", "peak-simulator": "peak/lineup", "team-builder": "wiki/team-builder", "tier-list": "wiki/tier-list", teams: "#cc-home", tools: "#pulls", calculators: "#pulls", rechner: "#pulls", diamonds: "#pulls", diamanten: "#pulls", karten: "#cards", characters: "#cards", charaktere: "#cards", profis: "#pro", mehr: "#more", "club-contest-home": "#cc-home", videos: "wiki/videos", "cc-videos": "wiki/cc-videos", "peak-videos": "wiki/peak-videos" };
  ["players", "memories", "coaches", "schools", "bonds", "banners", "release-plan", "codes", "club-contest", "formula", "sources", "substitutions", "sim-accuracy", "diamond-calculator", "gacha-calculator", "exercising-questions", "exercising-bot", "exercising-cards"].forEach(p => { ALIAS[p] = "wiki/" + p; });
  ["best-team", "potential-calculator"].forEach(p => { ALIAS[p] = "cc/" + p; });
  ALIAS["potential-guide"] = "pot/perfect"; ALIAS.resonance = "reso/cc"; ALIAS.resonanz = "reso/cc"; ALIAS.reso = "reso/cc"; ALIAS["is-r2-enough"] = "reso/cc";
  ALIAS.potentials = "pot/perfect-peak"; ALIAS["perfect-potentials"] = "pot/perfect"; ALIAS.perfect = "pot/perfect"; ALIAS.pot = "pot/perfect"; ALIAS.scan = "scan/team"; ALIAS["team-scanner"] = "scan/team"; ALIAS["my-cards"] = "scan/account"; ALIAS.app = "scan/app"; ALIAS["my-potentials"] = "scan/pots"; ALIAS["android-app"] = "scan/app";
  ALIAS.compare = ALIAS.vergleich = ALIAS.vs = "me/compare";   // auch mit Karten: #vs/5501-5902
  Object.assign(ALIAS, { inventory: "cc/inventory", "my-account": "cc/inventory", community: "com/feed", com: "com/feed", help: "com/feed", "team-help": "com/feed" });
  Object.assign(ALIAS, { pick: "me/pick", "which-sp": "me/pick", "welche-sp": "me/pick", "which-memory": "me/pick/memory", "welche-memory": "me/pick/memory" });   // Auswahl-Banner (23.12.2026)
  // "For you" (15.12.2026)
  Object.assign(ALIAS, { "for-you": "me/for-you", "first-team": "me/for-you", ich: "#me", foryou: "me/for-you", "banner-worth": "me/banners", save: "me/save", "save-for": "me/save", sparen: "me/save", "what-to-pull": "me/save", "jp-preview": "me/jp-preview", "meta-report": "me/meta", meta: "me/meta", club: "me/club", leaderboard: "me/leaderboard", leaderboards: "me/leaderboard" });
  ALIAS.calendar = ALIAS.kalender = "wiki/events";   // darüber öffnet hub/calendar.js das Fenster „In meinen Kalender“
  Object.assign(ALIAS, { client: "client/download", "hfh-client": "client/download", download: "client/download", launcher: "client/download", "client-download": "client/download" });
  ALIAS.status = ALIAS.ausfall = ALIAS.down = ALIAS.outage = "status/live";
  const ART = /^(player|memory|coach|school|bond|collection)-[a-z0-9-]+$/;
  const ART_LIST = { player: "wiki/players", memory: "wiki/memories", coach: "wiki/coaches", school: "wiki/schools", bond: "wiki/bonds", collection: "wiki/bonds" };

  // ---------- Sprache ----------
  const LANGS = ["de", "en", "es", "fr", "pt"];
  function store(k, v) { try { v === undefined ? (v = localStorage.getItem(k)) : localStorage.setItem(k, v); } catch (e) { v = null; } return v; }
  const pick = l => { l = String(l || "").slice(0, 2).toLowerCase(); return LANGS.includes(l) ? l : null; };
  window.hfhHubLang = function () {
    const h = store("hfh:lang");
    if (h === "de") return "de";
    if (h === "en") { const w = store("hfhtools:lang"); return ["es", "fr", "pt"].includes(w) ? w : "en"; }
    try { const f = document.querySelector("main iframe.on"), l = f && f.contentDocument && pick(f.contentDocument.documentElement.lang); if (l) return l; } catch (e) {}
    return "en";   // 13.12.2026: Englisch ist Standard der ganzen Seite, andere Sprachen nur per Auswahl (bleibt gespeichert)
  };
  if (store("hfh:lang") === null) store("hfh:lang", "en");   // vor dem ersten Rahmen: alle Apps starten auf Englisch
  const L = () => window.hfhHubLang() === "de" ? "de" : "en";   // Hülle: Deutsch oder Englisch (ES/FR/PT → Englisch)
  const TX = {
    de: { h1: "Fly High Hub: Wiki, Team-Simulatoren und Tierlisten für Haikyu!! Fly High", search: "Suchen: Spieler, Events, Seiten …", searchS: "Suchen", reload: "Neu laden", reloadT: "Aktuelle Seite neu laden", menu: "Menü", home: "Start", lang: "Sprache", pro: "Profi-Ansicht", proS: "Mehr Zahlen und Einstellungen", back: "← Zur Startseite", team: "Mein Team", more: "Weitere Seiten", start: "Gut für den Anfang", areas: "Bereiche", tbShort: "Builder", client: "Client" },
    en: { h1: "Fly High Hub: wiki, team simulators and tier lists for Haikyu!! Fly High", search: "Search: players, events, pages …", searchS: "Search", reload: "Reload", reloadT: "Reload current page", menu: "Menu", home: "Home", lang: "Language", pro: "Pro view", proS: "More numbers and settings", back: "← Back to home", team: "My team", more: "More pages", start: "Good to start with", areas: "Sections", tbShort: "Builder", client: "Client" }
  };
  // Discord-Einladung (wie wiki.js DISCORD); Texte auch ES/FR/PT, weil der Knopf überall steht.
  // 4. Text = Beschriftung in der Kopfleiste (17.12.2026): „Join Discord“ statt nur „Discord“, weil ein Streamer dort die Anmeldung
  // gesucht hat und in der Server-Einladung gelandet ist. Die Anmeldung heißt „Log in with Discord“ und steht ganz rechts (hub/account.js).
  const DISCORD = "https://discord.gg/bn7TNdfJxw";
  const DC = {
    de: ["Komm auf unseren Discord", "Fragen zu Teams, neue Videos, Banner und der HFH-Bot.", "Discord-Server beitreten", "Discord beitreten"],
    en: ["Join our Discord", "Team questions, new videos, banners and the HFH bot.", "Join the Discord server", "Join Discord"],
    es: ["Únete a nuestro Discord", "Preguntas de equipos, vídeos nuevos, banners y el bot de HFH.", "Unirse al servidor de Discord", "Unirse a Discord"],
    fr: ["Rejoins notre Discord", "Questions d'équipe, nouvelles vidéos, bannières et le bot HFH.", "Rejoindre le serveur Discord", "Rejoindre Discord"],
    pt: ["Entre no nosso Discord", "Dúvidas de times, vídeos novos, banners e o bot do HFH.", "Entrar no servidor do Discord", "Entrar no Discord"]
  };
  const dc = () => DC[window.hfhHubLang()] || DC.en;
  const dcCard = () => `<a class="dccard" href="${DISCORD}" target="_blank" rel="noopener"><i>💬</i><span><b>${dc()[0]}</b>${dc()[1]}</span></a>`;
  const APP = { wiki: "Wiki", cc: "CC-Simulator", peak: "Peak", scan: "Team-Scanner", pot: "Potentials", reso: "Resonance", me: "For you", com: "Community", client: "HFH Client", status: "Status" };
  // Design-Feinschliff (13.12.2026, Tipps aus UI-Videos): je Seite ein Symbol, damit man die Übersichts-Kacheln schneller überfliegt
  const ICO = { "cc/lineup": "🏐", "cc/meta": "👑", "peak/meta": "🏔️", "wiki/team-builder": "🧩", "scan/team": "📷", "peak/lineup": "⚔️", "wiki/cc-videos": "🎬", "wiki/peak-videos": "🎬",
    "cc/best-team": "🏆", "peak/improve": "📈", "wiki/tier-list": "🥇", "cc/tierlist": "🥇", "peak/tierlist": "🥇", "scan/account": "🗂️", "scan/app": "📱", "scan/pots": "💠", "cc/inventory": "🎒", "peak/inventory": "🎒",
    "cc/ai-coach": "🤖", "peak/ai-coach": "🤖", "cc/save": "💾", "wiki/players": "👤", "wiki/memories": "🖼️", "wiki/bonds": "🔗", "wiki/coaches": "📋", "wiki/schools": "🏫",
    "wiki/videos": "🎬", "wiki/events": "🎉", "wiki/banners": "🎴", "wiki/release-plan": "🗓️", "wiki/codes": "🎁", "wiki/club-contest": "🏟️",
    "wiki/diamond-calculator": "💎", "me/pick": "☝️", "wiki/gacha-calculator": "🎰", "cc/potential-calculator": "🧪", "cc/potential-guide": "📘", "pot/perfect": "🎯", "pot/perfect-peak": "🎯", "reso/cc": "📶", "reso/peak": "📶", "peak/potentials": "📘",
    "wiki/exercising-questions": "❓", "wiki/exercising-bot": "💬", "wiki/exercising-cards": "🃏", "wiki/formula": "➗", "wiki/sources": "🔍", "wiki/substitutions": "🔄", "wiki/sim-accuracy": "🎯", "cc/rules": "📜", "peak/rules": "📜",
    "peak/hfh-bot": "🤖", "cc/new": "🆕", "me/for-you": "✨", "me/banners": "🎟️", "me/save": "🐷", "me/jp-preview": "🗾", "me/compare": "⚖️", "me/meta": "📰", "me/leaderboard": "🏆", "me/club": "👥", "com/feed": "🤝", "client/download": "🖥️", "status/live": "🚦" };
  const ico = id => ICO[id] || (ROUTE[id] && AREAS[ROUTE[id].area] ? AREAS[ROUTE[id].area].ico : "📄");
  const UX = {
    de: { recent: "Weitermachen", recentS: "Zuletzt geöffnet", copy: "Link kopieren", copied: "Link kopiert", copyFail: "Kopieren ging nicht – Link steht in der Adresszeile",
      emptyT: "Hier ist gerade alles ausgeblendet", emptyD: "Du hast unter „Anpassen“ alle Seiten dieses Bereichs abgewählt. Hol sie mit einem Klick zurück.", emptyB: "⚙️ Anpassen öffnen" },
    en: { recent: "Continue where you left off", recentS: "Recently opened", copy: "Copy link", copied: "Link copied", copyFail: "Could not copy – the link is in the address bar",
      emptyT: "Everything here is hidden right now", emptyD: "You unticked every page of this area under “Customize”. Bring them back with one click.", emptyB: "⚙️ Open Customize" }
  };
  const ux = () => UX[L()];

  // ---------- Anpassen (13.12.2026): Aussehen, Menü-Lage, angezeigte und angeheftete Seiten ----------
  // Gespeichert in localStorage "hfh:ui". Die Profi-Ansicht zeigt immer alle Seiten, die Auswahl gilt nur im Einsteiger-Modus.
  const PREF_KEY = "hfh:ui";
  const BEGIN_HIDE = R.filter(r => r[1] === "pro" && !MERGED[r[0]]).map(r => r[0]);   // Vorauswahl "Beginner"
  // view: "beginner" (Vorauswahl) oder "custom" (eigene Häkchen in hide). "Pro" = Profi-Ansicht hfh:pro, zeigt alles; die eigene Auswahl bleibt dabei erhalten.
  // order (14.12.2026): eigene Reihenfolge der Bereiche (Tabs oben) und der Seiten je Bereich (Seitenleiste), { areas: [...], pages: { teams: [...] } }
  // tabs (22.12.2026, Emder): Seiten als eigener Hauptreiter in der Leiste, { "wiki/exercising-questions": "❓" } = Seite -> selbst gewähltes Emoji.
  // Reihenfolge wie Bereiche (Schlüssel "t:<seite>" in order.areas). "Exercising questions" ist ab Werk ein eigener Reiter.
  const PREF_DEF = { theme: "hall", acc: "teal", size: "m", menu: "top", view: "beginner", hide: BEGIN_HIDE.slice(), pins: [], order: {}, tabs: { "wiki/exercising-questions": "❓" } };
  const TK = "t:", isTab = a => a.slice(0, 2) === TK, tabId = a => a.slice(2);
  // ein Emoji (erstes Schriftzeichen samt Zusätzen wie Hautfarbe/ZWJ); Text ohne Emoji zählt auch, bleibt aber kurz
  function oneIco(v) {
    v = typeof v === "string" ? v.trim() : ""; if (!v) return "";
    try { if (window.Intl && Intl.Segmenter) { const g = new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(v)[Symbol.iterator]().next().value; return g ? g.segment : ""; } } catch (e) {}
    return Array.from(v).slice(0, 2).join("");
  }
  let prefs = loadPrefs();
  applyCustom();
  function loadPrefs() {
    let p = {}; try { p = JSON.parse(store(PREF_KEY) || "{}") || {}; } catch (e) { p = {}; }
    const o = Object.assign({}, PREF_DEF, p);
    if (!Array.isArray(o.hide)) o.hide = PREF_DEF.hide.slice();
    if (o.view !== "custom" && o.view !== "beginner") o.view = JSON.stringify([...o.hide].sort()) === JSON.stringify([...BEGIN_HIDE].sort()) ? "beginner" : "custom";
    if (o.view === "custom") o.customSet = true;
    if (!Array.isArray(o.pins)) o.pins = [];
    o.pins = o.pins.filter(id => ROUTE[id]);
    if (!o.order || typeof o.order !== "object" || Array.isArray(o.order)) o.order = {};
    if (!o.order.pages || typeof o.order.pages !== "object") o.order.pages = {};
    // Bereiche Teams und Rechner gibt es seit dem Umbau vom 17.12.2026 nicht mehr: ihre gespeicherte Seiten-Reihenfolge fällt weg
    delete o.order.pages.teams; delete o.order.pages.tools;
    // eigene Menüs und Namen: nur bekannte Seiten mit eigenem Bereich (nicht die Startseite), nur Bereiche der Leiste
    const obj = v => v && typeof v === "object" && !Array.isArray(v) ? v : {};
    o.move = obj(o.move); o.names = obj(o.names); o.tabs = Object.assign({}, obj(o.tabs));
    for (const k of Object.keys(o.tabs)) { const v = oneIco(o.tabs[k]); if (!DEF[k] || !DEF[k][0]) delete o.tabs[k]; else o.tabs[k] = v || ico(k); }
    for (const k of Object.keys(o.move)) if (!DEF[k] || !DEF[k][0] || !AREA_ORDER.includes(o.move[k]) || o.move[k] === DEF[k][0]) delete o.move[k];
    for (const k of Object.keys(o.names)) { const v = typeof o.names[k] === "string" ? o.names[k].trim().slice(0, 40) : ""; if (!DEF[k] || !v) delete o.names[k]; else o.names[k] = v; }
    return o;
  }
  function applyCustom() {
    R.forEach(r => { const d = DEF[r[0]], a = prefs.move[r[0]] || d[0], n = prefs.names[r[0]];
      r[1] = a; r[3] = n || d[1]; r[4] = n || d[2]; const q = ROUTE[r[0]]; q.area = a; q.de = r[3]; q.en = r[4]; });
  }
  const customized = () => Object.keys(prefs.move).length + Object.keys(prefs.names).length > 0 || JSON.stringify(prefs.tabs) !== JSON.stringify(PREF_DEF.tabs);
  function savePrefs() { store(PREF_KEY, JSON.stringify(prefs)); applyCustom(); applyPrefs(); }
  const viewMode = () => proOn() ? "pro" : prefs.view;
  const ownHide = () => prefs.view === "custom" ? prefs.hide : BEGIN_HIDE;   // Häkchen-Stand ohne Pro
  const hidden = id => !proOn() && ownHide().includes(head(id));
  // ---------- Eigene Reihenfolge (14.12.2026) ----------
  // Gespeicherte Liste + Standard: Unbekanntes fällt weg, neue Seiten/Bereiche reihen sich hinter ihren Standard-Vorgänger ein.
  function mergeOrder(saved, def) {
    const out = (Array.isArray(saved) ? saved : []).filter((x, i, a) => def.includes(x) && a.indexOf(x) === i);
    def.forEach((x, i) => { if (out.includes(x)) return; let j = i - 1; while (j >= 0 && !out.includes(def[j])) j--; out.splice(j < 0 ? 0 : out.indexOf(def[j]) + 1, 0, x); });
    return out;
  }
  const RROW = {}; R.forEach(r => { RROW[r[0]] = r; });
  const ownTabs = () => Object.keys(prefs.tabs).filter(id => ROUTE[id]);
  const areaOrder = () => mergeOrder(prefs.order.areas, AREA_ORDER.filter(a => a !== "more").concat(ownTabs().map(id => TK + id), "more")).filter(a => a !== "more").concat("more");
  // Reihenfolge der ganzen Leiste oben (22.12.2026, Emder: Reiter ziehen wie Browser-Tabs): "home", "cl" (Client), "tb" (Team Builder),
  // Bereiche und eigene Reiter. Gespeichert in order.bar; ohne eigene Reihenfolge wie bisher (Team Builder hinter Peak).
  const barOrder = () => {
    const def = ["home", "cl"].concat(areaOrder());
    def.splice(def.indexOf("peak-home") + 1, 0, "tb");
    return mergeOrder(prefs.order.bar, def);
  };
  const isAreaKey = k => !["home", "cl", "tb"].includes(k);
  // Seiten, die jemand in dieses Menü verschoben hat, stehen ohne eigene Reihenfolge hinten (nicht an ihrer Stelle in R)
  const pagesOf = a => { if (a === "me") return ICH.map(id => RROW[id]); const rows = R.filter(r => r[1] === a && !MERGED[r[0]]), l = mergeOrder(prefs.order.pages[a], rows.filter(r => !prefs.move[r[0]]).concat(rows.filter(r => prefs.move[r[0]])).map(r => r[0])).map(id => RROW[id]); return COLS[a] ? COLS[a].flatMap(g => l.filter(r => r[2] === g)) : l; };
  // Gruppen-Überschriften nur, solange jede Gruppe am Stück steht (eigene Reihenfolge kann sie mischen)
  const grouped = rows => { const seen = []; return rows.every((r, i) => { if (i && rows[i - 1][2] === r[2]) return true; if (seen.includes(r[2])) return false; seen.push(r[2]); return true; }); };
  const orderCustom = () => !!(prefs.order.bar && prefs.order.bar.length) || !!(prefs.order.areas && prefs.order.areas.length) || Object.keys(prefs.order.pages).some(a => (prefs.order.pages[a] || []).length);
  const shownR = a => pagesOf(a).filter(r => !hidden(r[0]));
  // eigener Reiter (tabs) steht nicht mehr im Aufklapp-Menü seines Bereichs; ein Bereich ganz ohne weitere Seiten fällt weg
  const areaShown = a => isTab(a) ? !!ROUTE[tabId(a)] && !hidden(tabId(a)) : shownR(a).some(r => !prefs.tabs[r[0]]);
  function themeDoc(d, app) {
    if (!d || !d.documentElement) return;
    const h = d.documentElement;
    h.setAttribute("data-hub", ""); h.setAttribute("data-hub-app", app);
    h.setAttribute("data-hub-theme", prefs.theme); h.setAttribute("data-hub-size", prefs.size);
    if (prefs.acc && prefs.acc !== "teal") h.setAttribute("data-hub-acc", prefs.acc); else h.removeAttribute("data-hub-acc");
    if (app !== "shell" && d.head && !d.getElementById("hub-theme")) { const l = d.createElement("link"); l.id = "hub-theme"; l.rel = "stylesheet"; l.href = "/hub/theme.css"; d.head.appendChild(l); }
  }
  function applyPrefs() {
    themeDoc(document, "shell");
    document.body.classList.toggle("m-top", prefs.menu !== "side");
    document.body.classList.toggle("m-full", prefs.menu !== "top");
    for (const k in frames) { try { themeDoc(frames[k].contentDocument, k); } catch (e) {} }
    if (window.HFHSearch && window.HFHSearch.setPageFilter) window.HFHSearch.setPageFilter(h => !hidden(h));
    side.__h = bar.__h = areaEl.__h = null; paint();
    if (prefsEl.classList.contains("on")) renderPrefs();
  }
  const PX = {
    de: { mode: "Ansicht", modes: { beginner: "Einsteiger", custom: "Custom", pro: "Pro (alles)" }, modeT: { beginner: "Empfohlene Auswahl für den Anfang", custom: "Deine eigene Auswahl aus ⚙️ Anpassen", pro: "Alle Seiten, mehr Zahlen und Einstellungen in allen Apps" }, title: "Anpassen", btn: "Anpassen", look: "Aussehen", theme: "Darstellung", themes: { hall: "Halle (Standard)", plain: "Schlicht", light: "Hell (Beta)" }, acc: "Akzentfarbe", accs: { teal: "Türkis", orange: "Orange", green: "Grün", violet: "Violett", pink: "Pink" }, size: "Schriftgröße", sizes: { s: "Klein", m: "Normal", l: "Groß" },
      menu: "Menü", menus: { top: "Oben (Standard)", both: "Oben und links", side: "Nur links" },
      pages: "Was soll angezeigt werden?", pagesD: "Sobald du ein Häkchen änderst, wechselt die Ansicht auf „Custom“. Mit „Pro (alles)“ siehst du jederzeit alles, zurück auf „Custom“ ist deine Auswahl wieder da. Ausgeblendete Seiten bleiben über Links erreichbar. Mit ★ heftest du eine Seite an. Spieler, Videos, Teams usw. pinnst du mit 📌 direkt am Inhalt an.", proNow: "Gerade ist „Pro (alles)“ an: alles wird angezeigt. Die Häkchen zeigen deine Auswahl für „Custom“.",
      all: "Alle anhaken", rec: "Einsteiger-Auswahl", pin: "Oben anheften", reset: "Alles zurücksetzen",
      ren: "Umbenennen", moveT: "In welchem Menü", std: "Standard", origT: "Ursprünglicher Name", custReset: "Namen und Menüs zurücksetzen", ownTab: "⭐ Eigener Reiter oben", icoT: "Emoji wählen", icoIn: "Oder eigenes Emoji eintippen", untab: "Zurück ins Menü",
      custD: "Mit ✏️ gibst du einer Seite einen eigenen Namen (leer lassen = wieder der normale Name). Mit der Auswahl daneben schiebst du sie in ein anderes Menü, zum Beispiel „CC Potentials“ zu „Charaktere“, oder machst sie mit „⭐ Eigener Reiter oben“ zu einem eigenen Hauptpunkt in der Leiste. Das Emoji davor wählst du selbst: Klick auf das Emoji im Kasten des Reiters.",
      order: "Reihenfolge", orderD: "Die Reiter oben kannst du auch direkt mit der Maus ziehen, wie Browser-Tabs (mit dem Finger: lange drücken). Hier ziehst du Bereiche (Tabs oben) und Seiten am Griff ⠿ an die Stelle, die du willst – am Handy Griff gedrückt halten und ziehen. Die Pfeile ▲ ▼ gehen auch. Neue Seiten reihen sich von selbst ein.", orderReset: "Reihenfolge zurücksetzen", orderBtn: "Reihenfolge ändern", drag: "Ziehen zum Verschieben", up: "Nach vorne", down: "Nach hinten", pinsH: "📌 Angepinnt (Startseite, „Für dich“ und Leiste oben)", unpin: "Lösen", close: "Fertig", saved: "Wird sofort gespeichert und gilt für Wiki, CC-Simulator, Peak und Team-Scanner." },
    en: { mode: "View", modes: { beginner: "Beginner", custom: "Custom", pro: "Pro (all)" }, modeT: { beginner: "Recommended selection to start with", custom: "Your own selection from ⚙️ Customize", pro: "Every page, more numbers and settings in all apps" }, title: "Customize", btn: "Customize", look: "Look", theme: "Style", themes: { hall: "Arena (default)", plain: "Plain", light: "Light (beta)" }, acc: "Accent colour", accs: { teal: "Teal", orange: "Orange", green: "Green", violet: "Violet", pink: "Pink" }, size: "Text size", sizes: { s: "Small", m: "Normal", l: "Large" },
      menu: "Menu", menus: { top: "Top (default)", both: "Top and left", side: "Left only" },
      pages: "What should be shown?", pagesD: "As soon as you change a tick, the view switches to “Custom”. “Pro (all)” shows everything at any time; back on “Custom” your selection returns. Hidden pages still open from links. Use ★ to pin a page. Pin players, videos, teams and more with 📌 right on the content.", proNow: "“Pro (all)” is on right now: everything is shown. The ticks show your “Custom” selection.",
      all: "Tick all", rec: "Beginner selection", pin: "Pin to top bar", reset: "Reset everything",
      ren: "Rename", moveT: "Which menu", std: "default", origT: "Original name", custReset: "Reset names and menus", ownTab: "⭐ Own tab in the bar", icoT: "Pick an emoji", icoIn: "Or type your own emoji", untab: "Back into the menu",
      custD: "With ✏️ you give a page your own name (leave it empty for the normal name again). The list next to it moves the page to another menu, for example “CC Potentials” to “Characters”, or makes it a main tab of its own in the bar with “⭐ Own tab in the bar”. You pick its emoji yourself: click the emoji in the tab's box.",
      order: "Order", orderD: "You can also drag the top tabs straight in the bar, like browser tabs (on touch: press and hold first). Here, drag sections (top tabs) and pages by the ⠿ handle to where you want them – on a phone, press and hold the handle, then drag. The ▲ ▼ arrows work too. New pages slot in by themselves.", orderReset: "Reset order", orderBtn: "Change order", drag: "Drag to move", up: "Move earlier", down: "Move later", pinsH: "📌 Pinned (home, “For you” and top bar)", unpin: "Unpin", close: "Done", saved: "Saved right away and used in the Wiki, CC simulator, Peak and Team scanner." }
  };
  const ICO_PICK = ["❓", "⭐", "🔥", "🏐", "🏔️", "⚔️", "🛡️", "👑", "🏆", "🎯", "💎", "🎁", "🃏", "👤", "🧩", "📷", "🎬", "📅", "📊", "📈", "🧮", "🔬", "📜", "💬", "🤝", "🔔", "⚡", "💪", "🧠", "✏️", "📌", "🚀"];
  const ACC_HEX = { teal: "#63d4e2", orange: "#f6a53a", green: "#5fd88a", violet: "#ae94ff", pink: "#ff7eb6" };
  const nm = r => r[L()];

  // ---------- Grundgerüst ----------
  const main = document.getElementById("main"), side = document.getElementById("side"), areaEl = document.getElementById("area"),
    crumbs = document.getElementById("crumbs"), bottom = document.getElementById("bottom"), loadEl = document.getElementById("load"),
    bar = document.getElementById("bar"), prefsEl = document.getElementById("prefs");
  const frames = {}, sub = {}, want = {}, ready = {};
  const extra = {};   // Zusatz einer Seite in der Adresse: "me/compare" -> "5501-5902"
  let cur = null, curArea = null, langCache = null, peakSearch = "";

  // CSS-Einschub in die Apps: eigene Seitenleiste und Menüknopf aus, Inhalt volle Breite (die Knöpfe bleiben im DOM, die Hülle klickt sie)
  const EMBED_CSS = `.app{grid-template-columns:minmax(0,1fr)!important}.app>.snav,#snav{display:none!important}#navShade,.navshade,#navBtn,.navbtn{display:none!important}
#x3nav{display:none!important}`;
  function navButtons(id) {
    try {
      const d = frames[id].contentDocument, nav = d && d.querySelector(".snav");
      if (!nav) return [];
      return [...nav.querySelectorAll("button")].filter(b => !b.id || /^tab/.test(b.id)).filter(b => !/ld-btn|(^| )sw( |$)|snav-tut/.test(b.className));
    } catch (e) { return []; }
  }
  function embed(id) {
    try {
      const d = frames[id].contentDocument; if (!d || !d.head) return;
      themeDoc(d, id);
      if (!d.getElementById("hub-embed")) { const st = d.createElement("style"); st.id = "hub-embed"; st.textContent = EMBED_CSS; d.head.appendChild(st); }
      // Ctrl+K in der App öffnet die Hub-Suche
      if (!d.__hubKeys) { d.__hubKeys = 1; d.addEventListener("keydown", e => { if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === "k" || e.key === "K")) { e.preventDefault(); openSearch(); } }, true); }
    } catch (e) {}
  }

  // ---------- Adresse ----------
  // "CC meta" (17.12.2026, Emder: CC und Peak sollen dieselben Punkte haben). Peak hat die eigene Seite "Peak meta"; bei CC stehen die
  // stärksten Teams im Simulator, im Profil "Best teams" (ein Reiter je Gegner-Specialty). "#cc/meta" ist deshalb keine Seite der App
  // (steht nicht in PAGES), sondern: Simulator öffnen, Profil "Best teams" wählen, Reiter gegen den Gegner dieser Woche zeigen (ccWant).
  // Solange dieses Profil offen ist, heißt die Seite in Menü, Brotkrumen und Adresse "CC meta" (subOf); "CC simulator" führt zurück
  // ins zuletzt offene andere Profil. Wechselt jemand das Profil im Simulator selbst, zieht die Hülle nach (ccMetaSync).
  let ccMeta = false, ccProf = "mine", ccWantT = 0, ccTeamT = 0, ccPending = false, ccWeekShown = false;
  const subOf = id => id === "cc" && sub.cc === "lineup" && ccMeta ? "meta" : sub[id] || "";
  function ccMetaSync(force, byUser) {
    const A = !ccPending && ready.cc && ccApi(); if (!A) return;
    const b = A.S.prof === "best"; if (!b && A.S.prof) ccProf = A.S.prof;
    // Wer "Best teams" im Simulator antippt, sieht beim ersten Mal denselben Reiter wie bei "CC meta": den Gegner dieser Woche
    if (b && !ccMeta && byUser === true && !ccWeekShown) return ccWant(true);
    if (b !== ccMeta || force === true) { ccMeta = b; if (cur === "cc" && !curArea) setHash(); }
  }
  function ccWant(meta) {
    clearInterval(ccWantT); let n = 0; ccPending = true;
    const go = () => {
      const A = ready.cc && ccApi(); if (!A) return false;
      if (meta) ccWeekShown = true;
      try {
        const S = A.S;
        if (!meta) { if (S.prof === "best") A.switchProfile(S.profiles[ccProf] ? ccProf : "mine"); }
        else {
          if (S.prof !== "best" && S.profiles.best) A.switchProfile("best");
          // Gegner dieser Woche gibt es nur für Global: die Global-Reiter stehen nur in der Fassung Global in der Leiste
          const wk = A.ccWeekBoss ? A.ccWeekBoss() : null, i = wk ? S.teams.findIndex(t => t && t.fixed === "b_g_" + wk.spec[0]) : -1;
          if (S.prof === "best" && i >= 0 && frames.cc.contentDocument.querySelector('.tt[data-team="' + i + '"]')) {
            if (i !== S.cur) A.switchTeam(i);
            const sp = wk.spec[0].toUpperCase() + wk.spec.slice(1), de = L() === "de";
            A.toast(de ? "CC-Meta" : "CC meta", de ? `Diese Woche: ${wk.school} (${sp}). Das ist das stärkste Team dagegen.` : `This week: ${wk.school} (${sp}). This is the strongest team against it.`, true);
          }
        }
      } catch (e) {}
      ccPending = false; ccMetaSync(true); return true;
    };
    if (!go()) ccWantT = setInterval(() => { if (go() || !keinNetz("cc") && ++n > 200) { clearInterval(ccWantT); ccPending = false; } }, 150);
  }
  function curId() { return cur ? cur + "/" + subOf(cur) : ""; }
  // Hat gerade jemand eine andere Seite gewählt und das Ereignis „hashchange“ ist noch unterwegs, darf setHash (läuft auch von selbst, wenn eine
  // App fertig geladen ist) die neue Adresse nicht mit der alten überschreiben: der Klick wäre sonst weg.
  // Ohne den Filter-Teil (?o=new …) verglichen: den schreibt die Videoseite selbst in die Adresse (vidUrlSync in wiki.js), ganz ohne Ereignis.
  let hashAt = location.hash;
  const bare = h => h.split("?")[0];
  function setHash() {
    const moved = bare(location.hash) !== bare(hashAt);   // hashAt zieht erst das Ereignis nach: hook() ruft setHash mehrmals hintereinander
    const raw = curArea ? curArea : cur + (subOf(cur) ? "/" + subOf(cur) : AREAS[cur] ? "/" + PAGES[cur][0] : ""), h = curArea ? raw : pretty(raw) + (extra[raw] ? "/" + extra[raw] : "");
    const hv = location.hash.slice(1), qi = hv.indexOf("?");   // Filter-Teil der Videoseiten (?o=new …) bleibt stehen, solange die Seite gleich ist
    if (!moved && (qi > 0 ? hv.slice(0, qi) : hv) !== h) { history.replaceState(history.state, "", "#" + h + (qi > 0 && /videos$/.test(h) && /videos$/.test(hv.slice(0, qi)) ? hv.slice(qi) : "")); hashAt = location.hash; }
    paint(); if (window.HFHHead) HFHHead.draw();
    if (window.HFHStat) HFHStat.page(raw);   // Zählung unter dem inneren Namen (pot/perfect …), damit /stats/ weiter passt   // Besucherzählung (hub/stats.js), ohne persönliche Daten
    lesen(raw);
  }
  // ---------- Das erste Ergebnis (24.12.2026) ----------
  // Simulatoren und Scanner melden selbst, wenn ein Ergebnis dasteht: parent.HFHWin("cc", "#simLine", 1). Seiten, die ihres gleich beim Öffnen zeigen (LESEN), zählen, wenn jemand
  // acht Sekunden dort bleibt. Gezählt wird je Besuch und Name einmal (win_…). Beim ersten eigenen Ergebnis auf diesem Gerät fragt hub/erfolg.js gleich daneben, ob es geholfen hat.
  // name = App und was, "cc_example" oder "me/pick". wo = Auswahl in der App (innen: in der Zeile, sonst darunter). Ohne „wo“ wird nur gezählt: Das Beispielteam ist noch kein eigenes Ergebnis
  const LESEN = { "me/for-you": "#ccBest", "me/save": "#pg-save .cols", "me/pick": ".pk-top", "me/compare": ".vs-v2" }, WIN = "hfh3in1:win", offen = {}; let lese = 0, gelesen = [], frageJs = null;
  // Was dieser Besuch (dieser Tab, auch nach dem Neuladen) schon hatte: gezählte Namen und „?“ = gefragt
  const hatte = new Set((() => { try { return sessionStorage.getItem("st:w") || ""; } catch (e) { return ""; } })().split("|")), neuBeim = was => { if (hatte.has(was)) return false; hatte.add(was); try { sessionStorage.setItem("st:w", [...hatte].join("|")); } catch (e) {} return true; };
  const gewonnen = o => { try { const w = JSON.parse(localStorage.getItem(WIN) || "{}") || {}; if (o) localStorage.setItem(WIN, JSON.stringify(Object.assign(w, o))); return w; } catch (e) { return { a: 1 }; } };
  const seite = id => { try { return frames[id].contentDocument; } catch (e) { return null; } };
  // Die acht Sekunden beginnen mit einer neuen Seite oder einem neu geladenen Rahmen, nicht mit jedem setHash(): Das läuft auch auf derselben Seite jede Sekunde (syncSub)
  function lesen(raw) {
    if (!curArea && offen[cur]) { const o = offen[cur]; delete offen[cur]; frag(cur, ...o); }
    const wo = !curArea && LESEN[raw], d = wo && ready[cur] ? seite(cur) : null; if (raw === gelesen[0] && d === gelesen[1]) return;
    gelesen = [raw, d]; clearTimeout(lese); if (!d) return;
    const schau = () => { if (!document.hidden && d.querySelector(wo)) HFHWin(raw, wo); else lese = setTimeout(schau, 8000); };   // vielleicht hakt gerade jemand seine Karten an
    frag(cur, wo); lese = setTimeout(schau, 8000);
  }
  function frag(id, wo, innen) {
    if (curArea || cur !== id) { offen[id] = [wo, innen]; return; }   // die Rechnung wurde fertig, während man woanders war: Gefragt wird, wenn man zurückkommt
    const w = gewonnen(); if (w.a || w.n > 1 && !hatte.has("?")) return;
    if (!frageJs) frageJs = new Promise((ja, nein) => { const s = document.createElement("script"); s.src = "hub/erfolg.js"; s.onload = ja; s.onerror = () => { frageJs = null; s.remove(); nein(); }; document.head.append(s); });
    frageJs.then(() => { const d = cur === id && !curArea && seite(id); if (d && d.body) HFHFrage.hier(d, wo, innen); }, () => {});   // eine Datei für alle Aufrufe: zwei Fassungen stritten sich um den Platz
  }
  window.HFHWin = (name, wo, innen) => {
    if (window.HFHStat && neuBeim(name)) HFHStat.event("win_" + name.replace("/", "_"));
    if (wo) { if (!gewonnen().t) gewonnen({ t: Date.now() }); frag(name.split(/[/_]/)[0], wo, innen); }
  };
  function syncSub(id) {
    try {
      const h = decodeURIComponent(frames[id].contentWindow.location.hash.slice(1)); if (!h) return;
      const bs = navButtons(id), i = bs.findIndex(b => b.dataset && b.dataset.tab === h);
      if (i >= 0 && PAGES[id][i]) sub[id] = PAGES[id][i]; else if (id === "wiki" && ART.test(h)) sub[id] = h; else return;
      if (cur === id && !curArea) setHash();
    } catch (e) {}
  }
  function shownSub(id) {
    if (sub[id]) return;
    syncSub(id); if (sub[id]) return;
    const i = navButtons(id).findIndex(b => b.getAttribute("aria-selected") === "true" || b.hasAttribute("aria-current"));
    if (i >= 0 && PAGES[id][i]) sub[id] = PAGES[id][i];
  }
  // Seite in einer App öffnen, ohne dass der Rahmen einen eigenen Eintrag im Verlauf anlegt: den hat schon die Adresse des Hubs. Bis 24.12.2026 waren es
  // zwei je Seite, am Handy tat jedes zweite „Zurück“ nichts. Volle Adresse, denn „#seite“ allein gälte hier für die Hülle: der Rahmen lüde den Hub in sich
  function frameHash(id, h) { try { const l = frames[id].contentWindow.location; if (l.hash !== "#" + h) l.replace(l.href.split("#")[0] + "#" + h); return true; } catch (e) { return false; } }
  // Ein Link in einer App zu einer anderen Seite derselben App (heute: Wiki, HFHLade.geh). Den Schritt im Verlauf macht die Hülle, wie bei einem Klick im
  // Menü, der Rahmen folgt ihr sofort. Läge der Schritt nur im Rahmen, wäre er nach dem Neuladen weg und „Zurück“ täte einmal nichts.
  // h = Name der Seite in der App. false: die Hülle kennt sie nicht, die App geht selbst dorthin
  function geh(id, h) {
    const i = navButtons(id).findIndex(b => b.dataset.tab === h), p = i >= 0 ? PAGES[id][i] : ART.test(h) ? h : ""; if (!p || cur !== id || curArea || !ready[id]) return false;
    const a = "#" + pretty(id + "/" + p); if (bare(location.hash) === a) return true;
    zurueckBis = 0; location.hash = a; if (location.hash === a) frameHash(id, h); return true;   // hält handy.js den Schritt noch an, folgt der Rahmen erst mit ihm
  }
  // CC und Peak wechseln die Seite auch selbst („← Aufstellung“, „Als mein Team“, die Schnellwahl unten in Peak …): Adresse, Menü und Hilfe ziehen nach,
  // und „Zurück“ führt zur Seite davor. Klickt die Hülle selbst (press), steht die Seite schon in sub, dann passiert nichts
  const SELBST = new Set(["cc", "peak"]);
  function press(id, b) {
    const t = b.dataset && b.dataset.tab;
    if (id === "wiki" && t && frameHash(id, t)) return;   // das Wiki folgt nur seiner Adresse
    if ((id === "pot" || id === "reso") && t) try { frames[id].contentWindow.history.replaceState(null, "", "#" + t); } catch (e) {}   // der Knopf findet sie dann schon vor
    b.click();
  }
  // Statt der App liegt die Offline-Seite im Rahmen (sw.js: diese App ist noch nicht gespeichert). Antwortet der Hub wieder, lädt sie sich selbst neu,
  // hook() öffnet dann die gewünschte Seite (want). Liegt der Rahmen im Hintergrund, versucht es show() beim nächsten Öffnen
  const keinNetz = id => { try { return frames[id].contentDocument.documentElement.hasAttribute("data-offline"); } catch (e) { return false; } };
  // ---------- Laden ----------
  // Das Ladebild steht in index.html und ist ab dem ersten Bild zu sehen; dass es länger dauert, sagt es selbst (hub/shell.css). Kommt die offene App nicht hoch,
  // steht dort statt des Skeletts, was los ist und was hilft. Bis 24.12.2026 ging das Ladebild nach zwölf Sekunden einfach weg und zeigte eine leere Seite
  const aus = {};   // je App: "netz" = keine Antwort, im Rahmen liegt die Fehlerseite des Browsers | "start" = die Seite ist da, startet aber nicht
  const AUS = {
    de: { netz: ["📡", "Keine Verbindung zum Hub", "Schau kurz nach deinem Internet. Ist es wieder da, öffnet sich die Seite von selbst.", "Nochmal versuchen"],
      start: ["🏐", "Diese Seite startet nicht", "Einmal neu laden hilft meistens. Wenn nicht, sag uns kurz Bescheid.", "Neu laden"], heim: "Startseite" },
    en: { netz: ["📡", "No connection to the Hub", "Check your internet. As soon as it is back, the page opens by itself.", "Try again"],
      start: ["🏐", "This page does not start", "Reloading it once usually helps. If not, please tell us.", "Reload"], heim: "Main page" }
  };
  function laden(neu) {   // neu = die Offline-Seite steht noch im Rahmen, wird aber gerade ersetzt
    if (!cur && !curArea) return;   // noch ist keine Seite gewählt (wer angemeldet ist, wartet erst auf sein Konto): Das Ladebild aus index.html bleibt stehen
    const an = !!cur && !curArea && !ready[cur] && (neu || !keinNetz(cur)), was = an && aus[cur] || "";
    loadEl.classList.toggle("on", an);
    if (was) loadEl.dataset.aus = was; else delete loadEl.dataset.aus;
    let k = loadEl.querySelector(".h-state");
    if (!was) { if (k) k.remove(); return; }
    const t = AUS[L()], key = was + L() + cur; if (k && k.dataset.k === key) return;
    if (!k) { k = document.createElement("div"); k.className = "h-state"; k.setAttribute("role", "status"); loadEl.append(k); }
    k.dataset.k = key;
    k.innerHTML = `<i aria-hidden="true">${t[was][0]}</i><b>${t[was][1]}</b><p>${t[was][2]}</p><div class="h-btns"><button type="button" class="h-btn main">${t[was][3]}</button>${curId() === "wiki/home" ? "" : `<a class="h-btn" href="#wiki/home">${t.heim}</a>`}</div>` +
      (was === "start" && window.HFHWrong ? HFHWrong.html("head") : "");
    k.querySelector("button").addEventListener("click", () => document.getElementById("reload").click());
  }
  document.getElementById("loadNeu").onclick = () => document.getElementById("reload").click();   // nur diese App, alles andere bleibt, wo es ist
  { const wieder = () => { if (!document.hidden && cur && !curArea && aus[cur] === "netz") reloadFrame(cur); }; addEventListener("online", wieder); document.addEventListener("visibilitychange", wieder); }
  // Eine Minute nach dem Laden noch keine Knöpfe, und es ist noch dieselbe Seite: Die App kam nicht hoch, hub/fehler.js meldet es. Nach zwölf Sekunden wäre es oft nur ein langsames Netz.
  // Ohne Dokument steht im Rahmen die Fehlerseite des Browsers: Dann war das Netz ganz weg
  function kamNicht(id) {
    const d = seite(id);
    if (d && window.hfhF) setTimeout(() => { if (seite(id) === d && !keinNetz(id) && !navButtons(id).length) hfhF.push([{ hub: "Start", f: TABS[id] + "index.html" }, window]); }, 48e3);
  }
  const weg = {};   // je App der letzte Weg (Adresse), bis sie ihn geöffnet hat
  const hookT = {};   // laufender Takt je App: reloadFrame() beendet ihn, sonst klickt er noch in die alte Seite und verbraucht den Wunsch
  function hook(id) {
    let tries = 0;
    embed(id); clearInterval(hookT[id]); delete aus[id];
    const da = !!seite(id);
    if (!da) aus[id] = "netz";
    if (!da || keinNetz(id)) { ready[id] = false; want[id] = want[id] || sub[id] || null; if (cur === id) laden(); return; }   // gleich beim nächsten Laden: dieselbe Seite
    // Erst zeigen, wenn auch das gemeinsame Aussehen da ist (höchstens anderthalb Sekunden warten), sonst springen Farben und Abstände vor den Augen um
    const schoen = () => { try { const l = frames[id].contentDocument.getElementById("hub-theme"); return !l || !!l.sheet; } catch (e) { return true; } };
    const t = hookT[id] = setInterval(() => {
      if (++tries > 81 && tries % 7) return;   // nach zwölf Sekunden nur noch jede Sekunde nachsehen
      embed(id);
      const bs = navButtons(id);
      if (!bs.length && tries === 81) { aus[id] = "start"; kamNicht(id); if (cur === id) laden(); }
      if (bs.length && (tries > 10 || schoen())) {
        clearInterval(t); delete aus[id];
        ready[id] = true; weg[id] = "";
        try { frames[id].contentWindow.addEventListener("hashchange", () => { zurueckBis = 0; syncSub(id); }); } catch (e) {}   // die App hat ihre Seite gerade geöffnet und HFHShell.back() schon gefragt
        try { frames[id].contentDocument.addEventListener("click", e => {
          zurueckBis = 0;   // was jetzt kommt, ist eine neue Seite
          const b = e.target.closest && e.target.closest("button"); if (!b) return;
          const i = navButtons(id).indexOf(b); if (i < 0 || !PAGES[id][i] || SELBST.has(id)) return;
          sub[id] = PAGES[id][i]; if (cur === id && !curArea && !(window.HFHHandy && HFHHandy.halte(setHash))) setHash();
        }, true); } catch (e) {}
        if (SELBST.has(id)) try {
          const nav = frames[id].contentDocument.querySelector(".snav");
          new MutationObserver(() => {
            const i = navButtons(id).findIndex(b => b.hasAttribute("aria-current")), p = i >= 0 && PAGES[id][i];
            if (!p || p === sub[id]) return;
            sub[id] = p; if (cur !== id || curArea) return;
            const neu = () => { schritt(null, "#" + pretty(curId())); hashAt = location.hash; setHash(); };   // pushState löst kein hashchange aus, hashAt zieht sonst nicht nach
            if (!(window.HFHHandy && HFHHandy.halte(neu))) neu();
          }).observe(nav, { subtree: true, childList: true, attributes: true, attributeFilter: ["aria-current"] });
        } catch (e) {}
        if (id === "cc") { try { ["click", "keyup"].forEach(ev => frames.cc.contentDocument.addEventListener(ev, () => setTimeout(ccMetaSync, 60, false, true), true)); } catch (e) {} ccMetaSync(); }
        const w = want[id]; want[id] = null;
        if (w) { const i = PAGES[id].indexOf(w); if (i >= 0 && bs[i]) { press(id, bs[i]); sub[id] = w; } else sub[id] = id === "wiki" && ART.test(w) && frameHash(id, w) ? w : ""; }   // "" = shownSub fragt die App
        shownSub(id);
        syncPro(id); syncLang(id); watchPins(id);
        try { if (window.HFHStat) HFHStat.watch(frames[id].contentDocument, id); } catch (e) {}   // Klicks auf Teamsuche, Quick share … zählen
        if (window.HFHHandy) HFHHandy.app(frames[id].contentWindow);   // „Zurück“ schließt Fenster, Runterziehen lädt neu
        if (cur === id && !curArea) { laden(); setHash(); }
      }
    }, 150);
  }
  // Gewünschte Seite einer App, die noch lädt. Adresse, Menü und Brotkrumen zeigen sie schon (sub), geöffnet wird sie in hook()
  function wish(id, page) { want[id] = page; if (PAGES[id].includes(page) || id === "wiki" && ART.test(page)) sub[id] = page; }
  function goPage(id, page) {
    if (!page) return;
    // App lädt noch: Wunsch merken, hook() öffnet die Seite, sobald sie bereit ist. Bis 23.12.2026 wurde hier schon geklickt, wenn die Knöpfe im
    // HTML standen; der Klick lief ins Leere, danach öffnete hook() die ZUERST gewünschte Seite. Wer schnell weitertippte, landete wieder dort.
    if (!ready[id]) return wish(id, page);
    const bs = navButtons(id), i = PAGES[id].indexOf(page);
    if (bs.length) { if (i >= 0 && bs[i]) { press(id, bs[i]); sub[id] = page; } else if (id === "wiki" && ART.test(page) && frameHash(id, page)) sub[id] = page; }
    else want[id] = page;
  }
  function show(id, page, raw) {
    if (!TABS[id]) { id = "wiki"; page = "home"; }
    let neu = false; curArea = null; areaEl.classList.remove("on"); weg[id] = !ready[id] && raw || "";
    if (!frames[id]) {
      const f = document.createElement("iframe");
      f.src = TABS[id] + (id === "peak" && /[?&]team=/.test(location.search) ? location.search : id === "peak" && peakSearch ? peakSearch : "");   // Team-Link aus Peak (oder angepinntes Peak-Team)
      if (id === "peak") peakSearch = "";
      f.title = APP[id]; f.id = "panel-" + id;
      f.addEventListener("load", () => { delete f.dataset.spielt; hook(id); });   // im laufenden Match neu geladen: es ist vorbei, die Leisten kommen wieder
      main.appendChild(f);
      frames[id] = f;
      if (page) wish(id, page);
    } else if (aus[id]) { if (page) wish(id, page); reloadFrame(id); }   // kam vorhin nicht: gleich noch ein Versuch
    else if (keinNetz(id)) { if (page) wish(id, page); neu = true; frames[id].src = frames[id].src; }   // noch ein Versuch, die Adresse bleibt (Peak: ?team=…)
    else goPage(id, page);
    for (const k in frames) frames[k].classList.toggle("on", k === id);
    cur = id; laden(neu);
    store("hfh3in1:tab", id);
    setHash();
    closeDrawer();
    try { frames[id].contentWindow.focus(); } catch (e) {}
  }
  function showArea(a) {
    if (a === "tiers" && ROUTE["wiki/tier-list"].area === a && !hidden("wiki/tier-list")) return show("wiki", "tier-list");
    curArea = a;
    for (const k in frames) frames[k].classList.remove("on");   // guide.js sucht "iframe.on": auf der Übersicht gibt es keinen
    laden();
    renderArea();
    areaEl.classList.add("on"); areaEl.scrollTop = 0;
    setHash(); closeDrawer();
  }
  function resolve(raw) {
    let h = decodeURIComponent(raw || "").replace(/^#/, "").replace(/^\/+|\/+$/g, "");
    if (!h) return null;
    if (/^account(\?|$)/.test(h)) return { acct: true };   // Konto-Fenster (hub/account.js), darunter die zuletzt offene Seite
    { const qi = h.indexOf("?"); if (qi > 0) { const qs = h.slice(qi + 1); h = h.slice(0, qi);   // Filter der Videoseiten (#wiki/peak-videos?o=new&s=Nekoma) -> wiki.js über hfh:vidQ
      if (/videos$/.test(h) && /^[\w=&%.+-]*$/.test(qs)) try { sessionStorage.setItem("hfh:vidQ", qs + "|" + Date.now()); } catch (e) {}
      const qa = /(?:^|&)a=(\d+)/.exec(qs), qb = /(?:^|&)b=(\d+)/.exec(qs);   // #me/compare?a=5501&b=5902 = #me/compare/5501-5902
      if (qa && /(^|\/)(compare|vergleich|vs)$/.test(h)) h += "/" + qa[1] + (qb ? "-" + qb[1] + (/(?:^|&)r=jp\b/.test(qs) ? "-jp" : "") : ""); } }
    if (AREAS[h]) return { area: h };
    if (ALIAS[h]) { const a = ALIAS[h]; if (a[0] === "#") return { area: a.slice(1) }; h = a; }
    if (EXT[h]) return { ext: EXT[h] };
    if (ART.test(h)) return { id: "wiki", page: h };
    // Video-Links: #video/<id>, #wiki/peak-videos/<id>, #peak-videos/<id> (Video wird auf der Videoseite geöffnet, Merker hfh:vidOpen für wiki.js;
    // sessionStorage statt localStorage (17.12.2026): sonst schnappte ein anderer offener Hub-Tab auf einer Videoseite den Merker weg und hier lief das Rundgang-Video)
    const VP = { videos: 1, "cc-videos": 1, "peak-videos": 1 }, vid = (v, t) => { if (v && /^[a-z0-9.-]+$/i.test(v)) try { sessionStorage.setItem("hfh:vidOpen", v + "|" + Date.now() + (/^\d+$/.test(t || "") ? "|" + t : "")); } catch (e) {} };   // #video/<id>/<Sekunde>: Kapitel-Sprung
    let seg = h.split("/");
    { const mv = MOVED[seg.slice(0, 2).join("/")]; if (mv) seg = mv.split("/").concat(seg.slice(2)); }
    if ((seg[0] === "video" || seg[0] === "v") && seg[1]) { vid(seg[1], seg[2]); return { id: "wiki", page: "videos" }; }
    if (seg.length === 1 && /-(\d{4}-\d{2}(-\d{2})?|4\.\d+\.\d+)(-v\d+)?$/.test(seg[0])) { vid(seg[0]); return { id: "wiki", page: "videos" }; }   // nackte Video-id
    if ((AREAS[seg[0]] && !TABS[seg[0]] || OLD_AREAS[seg[0]]) && seg[1]) seg = seg.slice(1);   // #teams/peak-videos -> peak-videos
    if (!TABS[seg[0]] && ALIAS[seg[0]] && ALIAS[seg[0]][0] !== "#" && seg.length > 1) seg = ALIAS[seg[0]].split("/").concat(seg.slice(1));
    else if (!TABS[seg[0]] && PAGES.wiki.includes(seg[0])) seg = ["wiki"].concat(seg);   // #peak-videos/<id>
    if (seg[0] === "wiki" && (seg[1] === "peakvideos" || seg[1] === "ccvideos")) seg[1] = seg[1].replace("videos", "-videos");
    if (seg[0] === "wiki" && VP[seg[1]] && seg[2]) vid(seg[2]);
    // Karten-Link der Seite "Perfekte Potentials": #pot/perfect/<id> klappt die Karte auf (Merker hfhpot:open für pot/app.js)
    // Beitrag der Community: #com/feed/<id> öffnet ihn (Merker hfh:com:open für com/app.js)
    if (seg[0] === "com" && /^[a-z2-9]{8}$/.test(seg[2] || "")) try { sessionStorage.setItem("hfh:com:open", seg[2] + "|" + Date.now()); } catch (e) {}
    // 20.12.2026: sessionStorage (nur dieser Tab + sein pot-iframe), sonst schnappte ein anderer offener Hub-Tab den Merker weg und der Build-Link /b/… öffnete die Karte nicht
    if (seg[0] === "pot" && /^\d+$/.test(seg[2] || "")) try { sessionStorage.setItem("hfhpot:open", seg[2] + "|" + Date.now()); } catch (e) {}
    // 22.12.2026: Karten-Link der Resonanz-Seite, #cc/resonance/<id> bzw. #peak/resonance/<id> (Merker hfhreso:open für reso/app.js)
    if (seg[0] === "reso" && /^\d+$/.test(seg[2] || "")) try { sessionStorage.setItem("hfhreso:open", seg[1] + "|" + seg[2] + "|" + Date.now()); } catch (e) {}
    // 23.12.2026: Zwei Karten vergleichen, #me/compare/5501-5902 (-jp = JP-Ansicht; eine Karte allein = Knopf auf der Spielerseite im Wiki).
    // Merker hfhme:compare für me/vergleich.js; dort gewählte Karten meldet die Seite über HFHShell.extra zurück in die Adresse
    if (seg[0] === "me" && seg[1] === "compare" && /^\d+(-\d+(-jp)?)?$/.test(seg[2] || "")) { extra["me/compare"] = seg[2]; try { sessionStorage.setItem("hfhme:compare", seg[2] + "|" + Date.now()); } catch (e) {} }
    // 01.01.2027: #me/pick/memory = "Welche SP?" mit der Memory-Auswahl (Merker hfhme:pickart für me/pick.js; dort gewählt meldet die Seite es über HFHShell.extra zurück)
    if (seg[0] === "me" && seg[1] === "pick" && seg[2] === "memory") { extra["me/pick"] = seg[2]; try { sessionStorage.setItem("hfhme:pickart", seg[2] + "|" + Date.now()); } catch (e) {} }
    // Geteiltes Team (Kurzlink /t/<id>, functions/t/[id].js): cc/sharetake.js holt es und öffnet es als neuen Tab
    if (seg[0] === "t" && /^[a-z2-9]{7}$/.test(seg[1] || "")) { try { sessionStorage.setItem("hfh:share:want", seg[1] + "|" + Date.now()); } catch (e) {} return { id: "cc", page: "lineup" }; }
    let [id, page] = seg;
    if (!TABS[id]) return { id: "wiki", page: "home" };
    page = (page && OLD[id] && OLD[id][page]) || page || null;
    if (id === "cc" && page === "meta") return { id, page: "lineup", ccMeta: true };   // "CC meta" = Simulator im Profil "Best teams"
    return { id, page };
  }
  // Die Offline-Seite (sw.js) ruft das, bevor sie sich selbst neu lädt. Welche Karte, welches Video, welcher Filter gemeint war, steht in Merkern, die nur
  // ein bis fünf Minuten gelten: resolve() schreibt sie noch einmal
  function nochmal() { if (weg[cur]) resolve(weg[cur]); laden(true); }
  function route(raw) {
    const r = resolve(raw);
    if (r && r.ext) { closeDrawer(); return location.replace(r.ext); }   // eigene Seite; die Adresse "#client/download" bleibt nicht im Verlauf stehen
    if (r && r.acct) { if (window.HFHAccount) window.HFHAccount.checkHash(); const t = store("hfh3in1:tab"); return cur ? setHash() : show(TABS[t] ? t : "wiki", TABS[t] ? null : "home"); }
    if (!r) { const t = store("hfh3in1:tab"); return show(TABS[t] ? t : "wiki", TABS[t] ? null : "home"); }
    const lineup = r.id === "cc" && r.page === "lineup";
    if (!lineup) { clearInterval(ccWantT); ccPending = false; }   // wer woanders hingeht, will „CC meta“ und das angepinnte Team nicht mehr
    if (!lineup || r.ccMeta) clearInterval(ccTeamT);
    if (r.area) return showArea(r.area);
    if (lineup) ccMeta = !!r.ccMeta;   // Adresse und Menü zeigen gleich die gewünschte Seite, ccWant stellt den Simulator um
    show(r.id, r.page, raw);
    if (lineup) ccWant(!!r.ccMeta);
  }

  // ---------- Zeichnen: Seitenleiste, Brotkrumen, Leiste unten, Übersicht ----------
  function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }
  function currentRoute() {
    if (curArea || !cur) return null;
    const s = subOf(cur);
    if (cur === "wiki" && ART.test(s)) return ROUTE[ART_LIST[s.split("-")[0]]];
    return ROUTE[head(cur + "/" + s)] || null;
  }
  // CC oder Peak: was der Schalter oben zuletzt gewählt hat; Menü-Einträge zusammengelegter Seiten öffnen diese Fassung
  const MODE_KEY = "hfh:mode";
  const mode = () => store(MODE_KEY) === "peak" ? "peak" : "cc";
  const modeId = id => TWIN2[id] && MERGED[TWIN2[id]] && mode() === "peak" ? TWIN2[id] : id;
  const openAreas = new Set();
  const mq = matchMedia("(max-width:899px)");
  const LANGN = { de: "Deutsch", en: "English", es: "Español", fr: "Français", pt: "Português" };
  const langOpts = () => LANGS.map(l => `<option value="${l}"${l === window.hfhHubLang() ? " selected" : ""}>${LANGN[l]}</option>`).join("");
  // Liste der Seiten eines Bereichs (mit Gruppen-Überschriften); "keep" bleibt sichtbar, auch wenn ausgeblendet (gerade offen)
  function pageList(a, id0, only) {
    let lis = "", g = null;
    const all = pagesOf(a), heads = grouped(all);
    all.filter(r => (only === undefined || r[2] === only) && (!hidden(r[0]) || r[0] === id0) && !prefs.tabs[r[0]]).forEach(r => {
      if (heads && r[2] !== g) { g = r[2]; if (g && GROUPS[g]) lis += `<li class="grp">${GROUPS[g][L() === "de" ? 0 : 1]}</li>`; }
      lis += `<li><a href="${EXT[r[0]] || "#" + pretty(modeId(r[0]))}"${r[0] === id0 ? ' aria-current="page"' : ""}>${esc(L() === "de" ? r[3] : r[4])}</a></li>`;
    });
    return lis;
  }
  // Seitenleiste: Handy-Schublade und Menü "links" = alle Bereiche zum Aufklappen.
  // Menü "oben" (Standard am PC): nur die Seiten des aktuellen Bereichs; auf Start und Übersichten keine Leiste.
  const modeCtl = id => { const P = PX[L()], m = viewMode();
    return `<div class="mode" role="radiogroup" aria-label="${P.mode}"${id ? ` id="${id}"` : ""}>${["beginner", "custom", "pro"].map(k => `<button type="button" role="radio" data-mode="${k}" aria-checked="${m === k}" title="${P.modeT[k]}">${P.modes[k]}</button>`).join("")}</div>`; };
  function setMode(k) {
    if (k === "pro") return setPro(true);
    if (k === "custom" && prefs.view !== "custom") { prefs.view = "custom"; if (!prefs.customSet) { prefs.hide = BEGIN_HIDE.slice(); store(PREF_KEY, JSON.stringify(prefs)); setPro(false); return openPrefs(); } }
    if (k === "beginner") prefs.view = "beginner";
    store(PREF_KEY, JSON.stringify(prefs)); setPro(false);
  }
  // eigener Hauptreiter einer Seite (prefs.tabs): Link mit dem gewählten Emoji
  const ownHref = id => EXT[id] || "#" + pretty(modeId(id));
  const ownOn = (id, id0) => id === id0 && !curArea;
  function renderSide() {
    const t = TX[L()], r0 = currentRoute(), act = curArea || (r0 && r0.area), id0 = r0 && r0.id;
    const isHome = !curArea && r0 && r0.id === "wiki/home";
    // Team Builder am PC immer ohne Leiste links (Emder 22.12.2026: volle Breite), auch bei Menü „Oben und links“
    const full = mq.matches || prefs.menu !== "top" && id0 !== TB;
    let h = "";
    if (full) {
      barOrder().filter(a => a !== "cl" && (a !== "tb" || mq.matches && (!hidden(TB) || id0 === TB))).forEach((a, i, all) => {
        if (a === "tb") { h += `<a class="home${id0 === TB ? " cur" : ""}" data-k="tb" href="#${TB}"><span class="ico">${ICO[TB]}</span>${esc(nm(ROUTE[TB]))}</a>`; return; }   // am Handy steht er nicht mehr unten, darum hier gleich oben
        if (a === "home") { h += `<a class="home${isHome ? " cur" : ""}" data-k="home" href="#wiki/home"><span class="ico">🏠</span>${t.home}</a>`; return; }
        if (isTab(a)) { const id = tabId(a); if (areaShown(a) || id === id0) h += `<a class="home own${ownOn(id, id0) ? " cur" : ""}" data-k="${esc(a)}" href="${ownHref(id)}"><span class="ico">${esc(prefs.tabs[id])}</span>${esc(nm(ROUTE[id]))}</a>`; return; }
        if (!areaShown(a) && a !== act) return;
        if (a === "pro" && i === all.length - 1) h += `<div class="sep"></div>`;
        const A = AREAS[a], open = a === act || openAreas.has(a), cu = a === act && !(id0 && prefs.tabs[id0] && !curArea);
        h += `<div class="area${open ? " open" : ""}${cu ? " cur" : ""}" data-k="${a}" data-a="${a}"><a href="#${a}"><span class="ico">${A.ico}</span>${A[L()]}<i class="chev"></i></a><ul>${pageList(a, id0)}</ul></div>`;
      });
      h += dcCard() + (window.HFHWrong ? HFHWrong.html("side") : "");
    }
    document.body.classList.toggle("noside", !full);
    const ver = verText();
    h += `<div class="opts">
      <label class="opt"><span>🌐</span><select class="langSel" aria-label="${t.lang}">${langOpts()}</select></label>
      <div class="opt optm"><span>${PX[L()].mode}</span>${modeCtl()}</div>
      <button type="button" class="ibtn prefOpen">⚙️ ${PX[L()].btn}</button>
      <button type="button" class="ibtn orderOpen">↕ ${PX[L()].orderBtn}</button>
      <button type="button" class="ibtn reloadSide">↻ ${t.reload}</button>
      ${ver ? `<div class="ver">${esc(ver)}</div>` : ""}</div>`;
    if (side.__h !== h) { side.__h = h; side.innerHTML = h; bindSide(); }
  }
  function bindSide() {
    side.querySelectorAll(".area > a").forEach(a => a.addEventListener("click", e => {
      const k = a.parentNode.dataset.a;
      // Klick auf den offenen Bereich (nicht auf seiner Übersicht): nur zuklappen
      if (a.parentNode.classList.contains("open") && curArea !== k && e.offsetX > a.clientWidth - 34) { e.preventDefault(); openAreas.delete(k); a.parentNode.classList.remove("open"); }
    }));
    bindOpts(side);
  }
  function bindOpts(el) {
    el.querySelectorAll(".langSel").forEach(ls => ls.addEventListener("change", () => setLang(ls.value)));
    el.querySelectorAll(".mode [data-mode]").forEach(b => b.addEventListener("click", () => setMode(b.dataset.mode)));
    el.querySelectorAll(".prefOpen").forEach(b => b.addEventListener("click", () => openPrefs()));
    el.querySelectorAll(".orderOpen").forEach(b => b.addEventListener("click", () => openPrefs("order")));
    el.querySelectorAll(".reloadSide").forEach(b => b.addEventListener("click", () => { closeDrawer(); document.getElementById("reload").click(); }));   // schmale Handys: steht hier statt oben
  }
  // Menüleiste oben (PC/Tablet): Start, Bereiche mit Aufklapp-Menü, angeheftete Seiten, Sprache und Profi-Ansicht
  // Leiste passt sich an (17.12.2026, Emder wollte die Emojis vor den Reitern zurück): erst kurze Namen (f1), dann enger und ohne
  // Pfeilchen (f2), erst ganz zuletzt ohne Emoji (f3). Gemessen wird die echte Leiste, damit Ansicht, Sprache und Pins mitzählen.
  function fitBar() {
    if (!bar || mq.matches) return;
    document.body.classList.remove("bar-wrap");
    bar.classList.remove("f1", "f2", "f3");
    const over = () => bar.scrollWidth > bar.clientWidth + 1;
    for (const f of ["f1", "f2", "f3"]) { if (!over()) break; bar.classList.add(f); }
    document.body.classList.toggle("bar-wrap", over());
  }
  // Kopfleiste mit Sprache + Ansicht (22.12.2026): bei wenig Platz Stufe für Stufe enger (t1 ohne 🌐, t2 Suche schmal, t3 ohne
  // "Neu laden"/"Anpassen"-Text, t4 Ansicht enger + Suche nur Lupe, t5 Knöpfe der Brotkrumen nur Symbol, t6 Discord nur Symbol). Die Brotkrumen sollen lesbar bleiben.
  function fitTop() {
    const top = document.getElementById("top"), cr = crumbs; if (!top || mq.matches) return;
    const T = ["t1", "t2", "t3", "t4", "t5", "t6", "t7", "t8", "t9"]; top.classList.remove(...T);
    // Abgeschnitten heißt: der Inhalt passt nicht. (Bis 23.12.2026 galt auch „schmaler als 150 px“, dadurch war die Leiste auf Bereichsseiten selbst bei 2560 px ohne Beschriftung)
    const cut = () => !!cr && [cr].concat([...cr.querySelectorAll(".cur")]).some(e => e.scrollWidth > e.getBoundingClientRect().width + 1);
    // Steht im Suchfeld nur noch „S …“, werden erst „Neu laden“ und „Anpassen“ zu Symbolen (bei 1280 px war das so)
    const lb = document.getElementById("searchLbl"), stub = () => !!lb && !!lb.offsetParent && lb.clientWidth < 64 && lb.scrollWidth > lb.clientWidth + 1;
    const tight = () => top.scrollWidth > top.clientWidth + 1 || cut() || stub();
    for (const f of T) { if (!tight()) break; top.classList.add(f); }
  }
  let fitT = 0;
  addEventListener("resize", () => { cancelAnimationFrame(fitT); fitT = requestAnimationFrame(() => { fitBar(); fitTop(); }); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { fitBar(); fitTop(); });
  // Chat-Knopf, Konto und Community-Zähler kommen später in die Kopfleiste: dann neu einpassen
  try { new MutationObserver(() => { cancelAnimationFrame(fitT); fitT = requestAnimationFrame(fitTop); }).observe(document.getElementById("top"), { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] }); } catch (e) {}
  function renderBar() {
    const t = TX[L()], r0 = currentRoute(), act = curArea || (r0 && (r0.id === "wiki/home" ? "home" : r0.area)), id0 = r0 && r0.id;
    const seg = {};
    seg.home = `<a class="tab${act === "home" ? " cur" : ""}" data-k="home" href="#wiki/home"${act === "home" ? ' aria-current="page"' : ""}><i class="ti" aria-hidden="true">🏠</i> ${t.home}</a>`;
    // Feste Reiter (Emder 17.12.2026): Team Builder hinter Peak (ohne Peak hinter CC, sonst gleich nach Start), Client direkt nach Home
    const tbOn = id0 === TB && !curArea;
    const tbTab = ROUTE[TB] && (!hidden(TB) || tbOn) ? `<a class="tab tb${tbOn ? " cur" : ""}" data-k="tb" href="#${TB}"${tbOn ? ' aria-current="page"' : ""} title="${esc(ROUTE[TB]["d" + L()])}"><i class="ti" aria-hidden="true">${ICO[TB]}</i> <span class="tbl">${esc(nm(ROUTE[TB]))}</span><span class="tbs">${t.tbShort}</span></a>` : "";
    const clTab = ROUTE[CL] && !hidden(CL) ? `<a class="tab cl" data-k="cl" href="${EXT[CL]}" title="${esc(ROUTE[CL]["d" + L()])}"><i class="ti" aria-hidden="true">${ICO[CL] || "🖥️"}</i> <span>${t.client}</span></a>` : "";
    const tabs = areaOrder().filter(a => areaShown(a) || a === act || isTab(a) && tabId(a) === id0), ownCur = !!(id0 && prefs.tabs[id0] && !curArea);
    seg.cl = clTab; seg.tb = tbTab;
    tabs.forEach(a => {
      if (isTab(a)) { const id = tabId(a), on = ownOn(id, id0);
        seg[a] = `<a class="tab own${on ? " cur" : ""}" data-k="${esc(a)}" href="${ownHref(id)}" data-t="${esc(id)}"${on ? ' aria-current="page"' : ""} title="${esc(ROUTE[id]["d" + L()] || "")}"><i class="ti" aria-hidden="true">${esc(prefs.tabs[id])}</i> <span>${esc(nm(ROUTE[id]))}</span></a>`;
        return; }
      const A = AREAS[a], all = pagesOf(a), many = !!COLS[a] || all.filter(r => !hidden(r[0])).length > 8;
      // je Gruppe ein eigener Block, damit Überschrift und Seiten in derselben Spalte bleiben (gemischte eigene Reihenfolge: ein Block)
      const list = grouped(all) ? [...new Set(all.map(r => r[2]))].map(g => {
        const li = pageList(a, id0, g); return li ? `<ul data-g="${g}">${li}</ul>` : "";
      }).join("") : `<ul>${pageList(a, id0)}</ul>`;
      const cu = a === act && !tbOn && !ownCur;
      seg[a] = `<div class="dd${cu ? " cur" : ""}" data-k="${a}" data-a="${a}"><a class="tab" href="#${a}" aria-haspopup="true"${cu ? ' aria-current="true"' : ""}><i class="ti" aria-hidden="true">${A.ico}</i> ${A.s ? `<span class="al">${A[L()]}</span><span class="as">${A.s[L()]}</span>` : A[L()]}<i class="chev"></i></a>
        <div class="ddp${many ? " two" : ""}${COLS[a] ? " cols" : ""}"><a class="ddh" href="#${a}"><b>${(A.l || A)[L()]}</b><span>${esc(A.d[L()])}</span></a><div class="ddc">${list}</div><button type="button" class="ddo orderOpen">↕ ${PX[L()].orderBtn}</button></div></div>`;
    });
    let h = barOrder().map(k => seg[k] || "").join("");
    const pins = pinList().filter(p => !(p.k === "page" && (p.h === TB || p.h === CL))), pa = p => `<a class="tab pin${p.h === id0 || p.h === curH() && p.k !== "ccteam" && p.k !== "peakteam" ? " cur" : ""}" href="#${esc(p.h)}" data-pinopen="${esc(p.id)}" title="${esc(pinSub(p))}">${pinIco(p)} ${esc(short(p.t, 20))}</a>`;
    if (pins.length) {
      h += `<span class="bsep"></span>` + pins.slice(0, 3).map(pa).join("");
      if (pins.length > 3) h += `<div class="dd pinmore"><a class="tab pin" href="#wiki/home" aria-haspopup="true">📌 +${pins.length - 3}<i class="chev"></i></a><div class="ddp"><div class="ddc"><ul>${pins.slice(3).map(p => `<li>${pa(p).replace('class="tab pin', 'class="')}</li>`).join("")}</ul></div></div></div>`;
    }
    h += `<span class="bfill"></span>`;
    if (bar.__h !== h) {
      bar.__h = h; bar.innerHTML = h; bindOpts(bar);
      bar.querySelectorAll(".dd").forEach(dd => {
        dd.addEventListener("mouseleave", () => dd.classList.remove("open"));
        dd.addEventListener("keydown", e => { if (e.key === "Escape") { dd.classList.remove("open"); dd.querySelector(".tab").focus(); } });
        dd.querySelectorAll(".ddp a").forEach(x => x.addEventListener("click", () => { dd.classList.add("shut"); setTimeout(() => dd.classList.remove("shut"), 400); }));
      });
    }
    renderTopOpts();
  }
  // Sprache und Ansicht stehen seit 22.12.2026 oben in der Kopfleiste (Emder: Platz in der Leiste für weitere Reiter)
  function renderTopOpts() {
    const el = document.getElementById("topopts"); if (!el) return;
    const t = TX[L()], h = `<label class="bopt lang"><span aria-hidden="true">🌐</span><b class="lshort" aria-hidden="true">${window.hfhHubLang().toUpperCase()}</b><select id="langSel" class="langSel" aria-label="${t.lang}">${langOpts()}</select></label>
      <div class="bopt">${modeCtl("modeSel")}</div>`;
    if (el.__h !== h) { el.__h = h; el.innerHTML = h; bindOpts(el); }
  }

  // ---------- Fenster "Anpassen" ----------
  function openPrefs(part) {
    closeDrawer(); renderPrefs(); prefsEl.classList.add("on"); prefsEl.querySelector(".pclose").focus();
    const h = document.getElementById(part === "order" ? "prefOrder" : part === "pins" ? "prefPins" : "-"); if (h) prefsEl.scrollTop += h.getBoundingClientRect().top - 20;   // direkt zur Reihenfolge
  }
  function closePrefs() { prefsEl.classList.remove("on"); }
  function renderPrefs() {
    const P = PX[L()], de = L() === "de";
    const seg = (key, opts, names) => `<div class="seg" role="radiogroup">${opts.map(o => `<button type="button" role="radio" data-k="${key}" data-v="${o}" aria-checked="${prefs[key] === o}">${names[o]}</button>`).join("")}</div>`;
    let h = `<div class="pbox" role="dialog" aria-modal="true" aria-labelledby="prefT">
      <div class="phead"><h2 id="prefT">⚙️ ${P.title}</h2><button type="button" class="ibtn pclose" aria-label="${P.close}">✕</button></div>
      <p class="pnote">${P.saved}</p>
      <h3>${P.look}</h3>
      <div class="prow"><span>${P.theme}</span>${seg("theme", ["hall", "plain", "light"], P.themes)}</div>
      <div class="prow"><span>${P.acc}</span><div class="sw5" role="radiogroup">${Object.keys(ACC_HEX).map(a => `<button type="button" role="radio" data-k="acc" data-v="${a}" aria-checked="${prefs.acc === a}" title="${P.accs[a]}" style="--c:${ACC_HEX[a]}"><i></i>${P.accs[a]}</button>`).join("")}</div></div>
      <div class="prow"><span>${P.size}</span>${seg("size", ["s", "m", "l"], P.sizes)}</div>
      <div class="prow pmenu"><span>${P.menu}</span>${seg("menu", ["top", "both", "side"], P.menus)}</div>
      <h3>${P.pages}</h3><div class="prow"><span>${P.mode}</span>${modeCtl()}</div><p class="pnote">${P.pagesD}</p>${proOn() ? `<p class="pwarn">${P.proNow}</p>` : ""}
      <div class="pbtns"><button type="button" class="ibtn" data-act="all">${P.all}</button><button type="button" class="ibtn" data-act="rec">${P.rec}</button></div>
      <h3 id="prefOrder">↕ ${P.order}</h3><p class="pnote">${P.orderD}</p><p class="pnote">${P.custD}</p>${orderCustom() || customized() ? `<div class="pbtns">${orderCustom() ? `<button type="button" class="ibtn" data-act="order">↺ ${P.orderReset}</button>` : ""}${customized() ? `<button type="button" class="ibtn" data-act="cust">↺ ${P.custReset}</button>` : ""}</div>` : ""}
      <div class="plist" data-sort="areas">`;
    const mv = (kind, id, nameTxt) => `<span class="mv"><button type="button" data-mv="${kind}" data-id="${id}" data-d="-1" title="${P.up}" aria-label="${P.up}: ${esc(nameTxt)}">▲</button><button type="button" data-mv="${kind}" data-id="${id}" data-d="1" title="${P.down}" aria-label="${P.down}: ${esc(nameTxt)}">▼</button></span>`;
    const grip = `<span class="grip" title="${P.drag}" aria-hidden="true">⠿</span>`;
    areaOrder().forEach(a => {
      if (isTab(a)) { const id = tabId(a), n = nm(ROUTE[id]);
        h += `<fieldset class="own" data-sid="${esc(a)}"><legend>${grip}<button type="button" class="pico" data-ico="${esc(id)}" title="${P.icoT}" aria-label="${P.icoT}: ${esc(n)}">${esc(prefs.tabs[id])}</button><span>${esc(n)}</span>${mv("area", esc(a), n)}</legend><button type="button" class="ibtn untab" data-untab="${esc(id)}">↩ ${P.untab}</button></fieldset>`;
        return; }
      h += `<fieldset data-sid="${a}"><legend>${grip}<span>${AREAS[a].ico} ${AREAS[a][L()]}</span>${mv("area", a, AREAS[a][L()])}</legend><div data-sort="pages" data-a="${a}">`;
      let pg = null;
      pagesOf(a).forEach(r => {
        const on = !ownHide().includes(r[0]), pin = pinHas(r[0]), n = de ? r[3] : r[4];
        if (COLS[a] && r[2] !== pg) { pg = r[2]; h += `<div class="pgh">${GROUPS[pg][de ? 0 : 1]}</div>`; }
        const own = prefs.names[r[0]], dn = DEF[r[0]][de ? 1 : 2], moved = prefs.move[r[0]];
        const sel = `<select class="pmv" data-move="${r[0]}" title="${P.moveT}" aria-label="${P.moveT}: ${esc(n)}"><option value="__tab"${prefs.tabs[r[0]] ? " selected" : ""}>${P.ownTab}</option>${AREA_ORDER.map(x => `<option value="${x}"${x === a && !prefs.tabs[r[0]] ? " selected" : ""}>${esc(AREAS[x][L()])}${x === DEF[r[0]][0] && moved ? " (" + P.std + ")" : ""}</option>`).join("")}</select>`;
        h += `<div class="pi" data-sid="${r[0]}">${grip}<label><input type="checkbox" data-id="${r[0]}"${on ? " checked" : ""}> <span class="pn">${esc(n)}</span>${own ? ` <small title="${P.origT}">(${esc(dn)})</small>` : ""}</label><button type="button" class="ren" data-ren="${r[0]}" title="${P.ren}" aria-label="${P.ren}: ${esc(n)}">✏️</button>${sel}<button type="button" class="star" data-pin="${r[0]}" aria-pressed="${pin}" title="${P.pin}" aria-label="${P.pin}: ${esc(n)}">${pin ? "★" : "☆"}</button>${mv("page", r[0], n)}</div>`;
      });
      h += `</div></fieldset>`;
    });
    const pins = pinList();
    if (pins.length) {
      h += `<fieldset class="pins" id="prefPins"><legend><span>${P.pinsH}</span></legend><div data-sort="pins">`;
      pins.forEach(p => { const n = p.t; h += `<div class="pi" data-sid="${esc(p.id)}">${grip}<label><span aria-hidden="true">${pinIco(p)}</span> ${esc(n)} <small>${esc(pinSub(p))}</small></label>${mv("pin", esc(p.id), n)}<button type="button" class="unpin" data-unpin="${esc(p.id)}" title="${P.unpin}" aria-label="${P.unpin}: ${esc(n)}">✕</button></div>`; });
      h += `</div></fieldset>`;
    }
    h += `</div><div class="pfoot"><button type="button" class="ibtn" data-act="reset">↺ ${P.reset}</button><button type="button" class="ibtn pdone">${P.close}</button></div></div>`;
    prefsEl.innerHTML = h;
    prefsEl.querySelectorAll("[data-k]").forEach(b => b.addEventListener("click", () => { prefs[b.dataset.k] = b.dataset.v; savePrefs(); }));
    prefsEl.querySelectorAll("input[data-id]").forEach(c => c.addEventListener("change", () => {
      const id = c.dataset.id, base = ownHide().filter(x => x !== id); if (!c.checked) base.push(id);
      prefs.hide = base; prefs.view = "custom"; prefs.customSet = true;   // eigene Häkchen = Ansicht "Custom"
      if (proOn()) { store(PREF_KEY, JSON.stringify(prefs)); setPro(false); } else savePrefs();
    }));
    prefsEl.querySelectorAll("[data-pin]").forEach(b => b.addEventListener("click", () => {
      pinToggle(pagePin(b.dataset.pin));
    }));
    prefsEl.querySelectorAll("[data-unpin]").forEach(b => b.addEventListener("click", () => pinRemove(b.dataset.unpin)));
    prefsEl.querySelectorAll("[data-act]").forEach(b => b.addEventListener("click", () => {
      const k = b.dataset.act;
      if (k === "all") { prefs.hide = []; prefs.view = "custom"; prefs.customSet = true; }
      else if (k === "rec") { prefs.hide = BEGIN_HIDE.slice(); prefs.view = "beginner"; }
      else if (k === "order") { prefs.order = { pages: {} }; }
      else if (k === "cust") { prefs.move = {}; prefs.names = {}; prefs.tabs = Object.assign({}, PREF_DEF.tabs); }
      else prefs = JSON.parse(JSON.stringify(PREF_DEF));   // Zurücksetzen = Beginner
      store(PREF_KEY, JSON.stringify(prefs)); applyCustom();
      if (proOn()) setPro(false); else applyPrefs();
    }));
    prefsEl.querySelectorAll("[data-mv]").forEach(b => b.addEventListener("click", () => {
      const kind = b.dataset.mv, id = b.dataset.id, d = +b.dataset.d;
      const list = kind === "area" ? areaOrder() : kind === "pin" ? pinList().map(p => p.id) : pagesOf(ROUTE[id].area).map(r => r[0]);
      const i = list.indexOf(id), j = i + d; if (i < 0 || j < 0 || j >= list.length) return;
      if (kind === "page" && COLS[ROUTE[id].area] && ROUTE[list[j]].grp !== ROUTE[id].grp) return;   // Spalten: nur innerhalb der eigenen Gruppe
      list.splice(i, 1); list.splice(j, 0, id); setOrder(kind, kind === "page" ? ROUTE[id].area : null, list);
      const again = prefsEl.querySelector(`[data-mv="${kind}"][data-id="${id}"][data-d="${d}"]`); if (again) again.focus();   // Tastatur: Fokus bleibt am Pfeil
    }));
    // eigenes Menü je Seite: der Bereich ändert sich sofort, Fokus bleibt auf der Auswahl der Seite
    prefsEl.querySelectorAll("select[data-move]").forEach(sl => sl.addEventListener("change", () => {
      const id = sl.dataset.move;
      if (sl.value === "__tab") prefs.tabs[id] = prefs.tabs[id] || ico(id);
      else { delete prefs.tabs[id]; if (sl.value === DEF[id][0]) delete prefs.move[id]; else prefs.move[id] = sl.value; }
      savePrefs(); const again = prefsEl.querySelector(`select[data-move="${id}"]`); if (again) again.focus();
    }));
    // umbenennen: der Name wird zum Eingabefeld (Enter oder Klick daneben speichert, Esc bricht ab, leer = Standardname)
    prefsEl.querySelectorAll("[data-ren]").forEach(b => b.addEventListener("click", () => {
      const id = b.dataset.ren, row = b.closest(".pi"), lab = row.querySelector("label"), dn = DEF[id][de ? 1 : 2];
      if (row.querySelector("input.pren")) return;
      const inp = document.createElement("input"); inp.type = "text"; inp.className = "pren"; inp.maxLength = 40; inp.value = prefs.names[id] || ""; inp.placeholder = dn;
      inp.setAttribute("aria-label", P.ren + ": " + dn); lab.hidden = true; lab.after(inp); inp.focus(); inp.select();
      let done = false;
      const fin = ok => { if (done) return; done = true; if (ok) { const v = inp.value.trim().slice(0, 40); if (!v || v === dn) delete prefs.names[id]; else prefs.names[id] = v; savePrefs(); } else renderPrefs();
        const again = prefsEl.querySelector(`[data-ren="${id}"]`); if (again) again.focus(); };
      inp.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); fin(true); } else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); fin(false); } });
      inp.addEventListener("blur", () => fin(true));
    }));
    prefsEl.querySelectorAll("[data-untab]").forEach(b => b.addEventListener("click", () => { delete prefs.tabs[b.dataset.untab]; savePrefs(); }));
    // Emoji des eigenen Reiters: Auswahl-Kästchen mit Vorschlägen + Feld für jedes andere Emoji (Enter/Klick daneben speichert)
    prefsEl.querySelectorAll("[data-ico]").forEach(b => b.addEventListener("click", () => {
      const id = b.dataset.ico, fs = b.closest("fieldset"), old = fs.querySelector(".icopick"); if (old) { old.remove(); return; }
      const box = document.createElement("div"); box.className = "icopick";
      box.innerHTML = ICO_PICK.map(e => `<button type="button" data-e="${e}" aria-pressed="${e === prefs.tabs[id]}">${e}</button>`).join("") + `<input type="text" class="icoin" maxlength="16" placeholder="${P.icoIn}" aria-label="${P.icoIn}">`;
      fs.appendChild(box);
      let done = false;
      const set = v => { v = oneIco(v); if (!v || done) return; done = true; prefs.tabs[id] = v; savePrefs(); const again = prefsEl.querySelector(`[data-ico="${id}"]`); if (again) again.focus(); };
      box.querySelectorAll("[data-e]").forEach(x => x.addEventListener("click", () => set(x.dataset.e)));
      const inp = box.querySelector("input");
      inp.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); set(inp.value); } else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); box.remove(); b.focus(); } });
      inp.addEventListener("change", () => setTimeout(() => set(inp.value), 0));
      (box.querySelector('[aria-pressed="true"]') || box.querySelector("button")).focus();
    }));
    prefsEl.querySelectorAll("[data-sort]").forEach(sortable);
    prefsEl.querySelectorAll(".mode [data-mode]").forEach(b => b.addEventListener("click", () => setMode(b.dataset.mode)));
    prefsEl.querySelectorAll(".pclose, .pdone").forEach(b => b.addEventListener("click", closePrefs));
  }
  function setOrder(kind, a, list) {
    if (kind === "area") {
      if (prefs.order.bar) { const l = list.filter(k => k !== "more"); let i = 0; prefs.order.bar = barOrder().map(k => isAreaKey(k) && k !== "more" ? l[i++] : k); }
      prefs.order.areas = list;
    }
    else if (kind === "pin") return pinOrder(list);
    else prefs.order.pages[a] = list;
    savePrefs();
  }
  // Ziehen am Griff ⠿ (Maus, Stift und Finger über Pointer-Events; der Griff hat touch-action:none, der Rest scrollt normal)
  function sortable(box) {
    const kind = box.dataset.sort === "areas" ? "area" : box.dataset.sort === "pins" ? "pin" : "page";
    const items = () => [...box.children].filter(x => x.dataset.sid);
    items().forEach(it => {
      const g = kind === "area" ? it.querySelector("legend > .grip") : it.querySelector(":scope > .grip"); if (!g) return;
      g.addEventListener("pointerdown", e => {
        if (e.button > 0) return;
        e.preventDefault();
        const start = items().map(x => x.dataset.sid).join();
        it.classList.add("drag"); box.classList.add("sorting");
        let px = e.clientX, py = e.clientY;
        const hit = () => {
          const el = document.elementFromPoint(px, py), t = el && el.closest("[data-sid]");
          const tt = t && t.parentNode === box ? t : null;
          if (!tt || tt === it) return;
          // erst tauschen, wenn der Zeiger über die Mitte des Ziels ist (sonst springt es bei verschieden hohen Zeilen hin und her)
          const l = items(), later = l.indexOf(tt) > l.indexOf(it), r = tt.getBoundingClientRect(), ri = it.getBoundingClientRect();
          const row = Math.abs(r.top - ri.top) < 8, p0 = row ? px : py, mid = row ? r.left + r.width / 2 : r.top + r.height / 2;
          if (later && p0 > mid) tt.after(it); else if (!later && p0 < mid) tt.before(it);
        };
        const move = ev => { px = ev.clientX; py = ev.clientY; hit(); };
        // Zeiger am oberen/unteren Rand: Fenster läuft weiter, auch wenn der Finger stillhält
        const auto = setInterval(() => {
          const h = innerHeight, d = py < 60 ? -Math.ceil((60 - py) / 4) : py > h - 60 ? Math.ceil((py - h + 60) / 4) : 0;
          if (d) { prefsEl.scrollTop += d; hit(); }
        }, 16);
        const end = () => {
          clearInterval(auto);
          removeEventListener("pointermove", move); removeEventListener("pointerup", end); removeEventListener("pointercancel", end);
          it.classList.remove("drag"); box.classList.remove("sorting");
          const ids = items().map(x => x.dataset.sid);
          if (ids.join() !== start) setOrder(kind, box.dataset.a, ids);
        };
        // am Fenster lauschen, nicht am Griff: Umhängen im DOM beendet sonst die Zeiger-Bindung
        addEventListener("pointermove", move); addEventListener("pointerup", end); addEventListener("pointercancel", end);
      });
    });
  }
  // Reiter direkt ziehen wie Browser-Tabs: Maus sofort, Finger/Stift erst nach langem Drücken (sonst scrollt bzw. tippt man).
  // box = Leiste oben (quer) oder Menü links (längs); gezogen werden die direkten Kinder mit data-k.
  function saveBarOrder(seen) {
    const all = barOrder(), vis = seen.filter(k => all.includes(k)); let i = 0;
    prefs.order.bar = all.map(k => vis.includes(k) ? vis[i++] : k);
    prefs.order.areas = prefs.order.bar.filter(isAreaKey);
    savePrefs();
  }
  function dragTabs(box, axis) {
    if (!box) return;
    const X = axis === "x";
    box.addEventListener("dragstart", e => e.preventDefault());   // sonst zieht der Browser den Link selbst
    box.addEventListener("pointerdown", e => {
      if (e.button > 0 || e.target.closest(".ddp, ul, select, button")) return;
      const it = e.target.closest("[data-k]"); if (!it || it.parentNode !== box) return;
      const items = () => [...box.children].filter(x => x.dataset.k);
      const touch = e.pointerType !== "mouse", pos = ev => X ? ev.clientX : ev.clientY;
      const x0 = e.clientX, y0 = e.clientY, start = items().map(x => x.dataset.k).join();
      let on = false, p = pos(e), grab = 0, off = 0, timer = 0;
      const rect = el => { const r = el.getBoundingClientRect(); return X ? [r.left, r.width] : [r.top, r.height]; };
      const begin = () => {
        on = true; grab = pos({ clientX: x0, clientY: y0 }) - rect(it)[0];
        it.classList.add("tabdrag"); box.classList.add("sorting");
        if (touch && navigator.vibrate) try { navigator.vibrate(15); } catch (err) {}
      };
      const step = () => {
        const l = items(), i = l.indexOf(it), nat = rect(it)[0] - off, size = rect(it)[1];
        const mid = p - grab + size / 2, next = l[i + 1], prev = l[i - 1];
        // Nachbarn umhängen (nicht den gezogenen Reiter), sobald dessen Mitte über ihre Mitte wandert
        if (next && mid > rect(next)[0] + rect(next)[1] / 2) { it.before(next); return step(); }
        if (prev && mid < rect(prev)[0] + rect(prev)[1] / 2) { it.after(prev); return step(); }
        const [b0, bs] = rect(box);   // der gezogene Reiter bleibt in der Leiste
        off = Math.max(b0, Math.min(b0 + bs - size, p - grab)) - nat; it.style.transform = (X ? "translateX(" : "translateY(") + off + "px)";
      };
      const move = ev => {
        p = pos(ev);
        if (!on) {
          const far = Math.hypot(ev.clientX - x0, ev.clientY - y0);
          if (touch) { if (far > 8) end(); return; }
          if (far <= 6) return;
          begin();
        }
        ev.preventDefault(); step();
      };
      const noScroll = ev => { if (on) ev.preventDefault(); };
      const noMenu = ev => ev.preventDefault();
      const end = ev => {
        clearTimeout(timer);
        removeEventListener("pointermove", move); removeEventListener("pointerup", end); removeEventListener("pointercancel", end);
        box.removeEventListener("touchmove", noScroll); box.removeEventListener("contextmenu", noMenu);
        if (!on) return;
        on = false; it.style.transform = ""; it.classList.remove("tabdrag"); box.classList.remove("sorting");
        // der Klick direkt nach dem Loslassen darf den Reiter nicht öffnen
        const eat = c => { c.preventDefault(); c.stopPropagation(); };
        addEventListener("click", eat, true); setTimeout(() => removeEventListener("click", eat, true), 50);
        const now = items().map(x => x.dataset.k);
        if (now.join() !== start) saveBarOrder(now);
      };
      if (touch) { timer = setTimeout(begin, 350); box.addEventListener("contextmenu", noMenu); box.addEventListener("touchmove", noScroll, { passive: false }); }
      addEventListener("pointermove", move); addEventListener("pointerup", end); addEventListener("pointercancel", end);
    });
  }
  dragTabs(bar, "x"); dragTabs(side, "y");
  prefsEl.addEventListener("click", e => { if (e.target === prefsEl) closePrefs(); });
  addEventListener("keydown", e => { if (e.key === "Escape" && prefsEl.classList.contains("on")) closePrefs(); });
  document.getElementById("prefBtn").addEventListener("click", () => openPrefs());
  function renderCrumbs() {
    const t = TX[L()], r = currentRoute();
    let h = "";
    if (curArea) h = `<span class="cur">${AREAS[curArea].ico} ${AREAS[curArea][L()]}</span>`;
    else if (r && r.id !== "wiki/home") {
      const A = AREAS[r.area], s = sub[cur] || "";
      h = `<a class="lvl1" href="#${r.area}">${A[L()]}</a><span class="sep sep1">›</span>`;
      if (cur === "wiki" && ART.test(s)) { h += `<a href="#${r.id}">${esc(nm(r))}</a><span class="sep">›</span><span class="cur">${esc(artTitle() || "…")}</span>`; }
      else h += `<span class="cur">${esc(nm(r))}</span>`;
      const pair = TWIN2[r.id] ? [r.id, TWIN2[r.id]] : TWIN[r.id] ? [TWIN[r.id], r.id] : null;
      const tier = ["wiki/tier-list", "cc/tierlist", "peak/tierlist"].includes(r.id);
      if (tier || pair) {
        const choices = tier ? [["wiki/tier-list", L() === "de" ? "Eigene" : "Mine"], ["cc/tierlist", "CC"], ["peak/tierlist", "Peak"]]
          : [[pair[0], "CC"], [pair[1], "Peak"]];
        const title = tier ? AREAS.tiers[L()] : (L() === "de" ? "Zwischen Club Contest und Peak umschalten" : "Switch between Club Contest and Peak");
        h += `<span class="twsw" role="radiogroup" aria-label="${title}" title="${title}">${choices.map(([id,n]) =>
          `<button type="button" role="radio" data-tw="${id}" aria-checked="${curId() === id}">${n}</button>`).join("")}</span>`;
      }
    }
    const tv = !curArea && r && (TABVID[curId()] || TABVID[r.id]);
    if (h && tv) h += `<button type="button" class="tvid" title="${esc(TVX[L()][1])}"><span aria-hidden="true">▶</span><span class="lg">${esc(TVX[L()][0])}</span></button>`;
    if (h) h += `<button type="button" class="cpy" title="${ux().copy}" aria-label="${ux().copy}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg></button>`;
    if (h) { const pt = pinTarget(), on = pt && pinHas(pt.id), P = PN[L()];
      if (pt) h += `<button type="button" class="pinb" aria-pressed="${!!on}" title="${esc(on ? P.unpinT(pt) : P.pinT(pt))}"><span aria-hidden="true">📌</span><span class="lg">${on ? P.pinned : P.pin}</span></button>`; }
    if (crumbs.__h !== h) { crumbs.__h = h; crumbs.innerHTML = h; }
    document.body.classList.toggle("sub", !!h);
    const r2 = currentRoute(), title = curArea ? AREAS[curArea][L()] : r2 && r2.id !== "wiki/home" ? (cur === "wiki" && ART.test(sub.wiki || "") && artTitle()) || nm(r2) : null;
    const want = title ? title + " – Fly High Hub" : (L() === "de" ? "Fly High Hub – HFH Wiki, CC-Simulator und Peak Challenge für Haikyu!! Fly High" : "Fly High Hub – HFH Wiki, CC Simulator and Peak Challenge for Haikyu!! Fly High");
    if (document.title !== want) document.title = want;
    // Hauptüberschrift für Screenreader und Suchmaschinen; Übersichten haben ihre eigene, sichtbare
    const h1 = document.getElementById("pgH1"), h1T = title || TX[L()].h1; if (h1) { h1.hidden = !!curArea; if (h1.textContent !== h1T) h1.textContent = h1T; }
  }
  function artTitle() { try { const e = frames.wiki.contentDocument.getElementById("pageTitle"); return e.dataset.art === sub.wiki ? e.dataset.name : ""; } catch (e) { return ""; } }   // leer, solange das Wiki den Artikel noch nicht zeigt
  // Handy-Leiste unten (24.12.2026, Emder: „Neue Leiste in beiden“, abgestimmt mit der Android-App): Start links, „Mein Team“ in der Mitte, „Ich“ rechts,
  // alles andere im Menü ☰. Wer CC oder Peak ausgeblendet hat, bekommt dort den nächsten Bereich: der runde Knopf bleibt in der Mitte
  function renderBottom() {
    const r = currentRoute(), t = TX[L()], id = r && r.id;
    const act = curArea || (id === "wiki/home" ? "home" : id === "me/for-you" ? "team" : cur === "me" || ICH.includes(id) ? "me" : r && (AREAS[cur + "-home"] ? cur + "-home" : r.area));   // auch die Tierlisten: CC bei CC, Peak bei Peak
    const frei = ["cards", "pulls", "events"].filter(areaShown), platz = a => areaShown(a) || a === act ? a : frei.shift(), links = platz("cc-home"), rechts = platz("peak-home");
    const items = [["home", "#wiki/home", "🏠", t.home], links, ["team", "#me/for-you", ICO["me/for-you"], t.team], rechts, "me"].map(x => typeof x === "string" ? [x, "#" + x, AREAS[x].ico, (AREAS[x].s || AREAS[x])[L()]] : x);
    const da = items.some(x => x && x[0] === act);   // steht die offene Seite nicht in der Leiste, leuchtet „Start“
    const h = items.map(x => { if (!x) return "<span></span>"; const [k, href, i, n] = x, an = k === act;
      return `<a href="${href}" class="${k === "team" ? "mid" : ""}${an || !da && k === "home" ? " cur" : ""}"${an ? ` aria-current="${href === location.hash ? "page" : "true"}"` : ""}><i aria-hidden="true">${i}</i>${esc(n)}</a>`; }).join("");
    if (bottom.__h !== h) { bottom.__h = h; bottom.innerHTML = h; }
  }
  // Noch einmal auf den offenen Punkt getippt: nach oben, wie in anderen Apps
  bottom.addEventListener("click", e => {
    const a = e.target.closest("a"); if (!a || a.getAttribute("href") !== location.hash) return;
    e.preventDefault(); const o = { top: 0, behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" };
    if (curArea) areaEl.scrollTo(o); else try { frames[cur].contentWindow.scrollTo(o); } catch (x) {}
  });
  const budget = { gems: 0, tickets: 0, reserve: 0, goal: 140 };
  function renderBudget(de) {
    const labels = de ? ["Diamanten", "Tickets", "Reserve in Diamanten", "Ziel in Pulls"] :
      ["Diamonds", "Tickets", "Diamond reserve", "Target pulls"];
    const form = document.createElement("section");
    form.className = "quick-pulls";
    form.innerHTML = '<div class="qp-fields"></div><output aria-live="polite"></output>';
    const format = new Intl.NumberFormat(de ? "de" : "en");
    function refresh() {
      const {gems, tickets, reserve, goal} = budget;
      const available = Math.max(0, gems - reserve);
      const pulls = tickets + Math.floor(available / 150);
      const missing = Math.max(0, (goal - tickets) * 150 - available);
      const out = form.querySelector("output");
      out.textContent = format.format(pulls) + " Pulls";
      const note = document.createElement("small");
      note.textContent = (missing ? (de ? "Zum Ziel fehlen " : "Still needed: ") + format.format(missing) +
        (de ? " Diamanten" : " diamonds") : (de ? "Ziel erreicht" : "Target reached")) +
        (de ? " · 150 Diamanten je Pull" : " · 150 diamonds per pull");
      out.append(note);
    }
    Object.keys(budget).forEach((key, i) => {
      const label = document.createElement("label");
      label.textContent = labels[i];
      const input = document.createElement("input");
      input.type = "number"; input.min = "0"; input.max = "999999999"; input.step = "1";
      input.placeholder = "0"; input.value = budget[key] || "";
      input.oninput = () => {
        budget[key] = Math.min(999999999, Math.max(0, Math.floor(input.valueAsNumber || 0)));
        refresh();
      };
      input.onchange = () => { input.value = budget[key]; };
      label.append(input);
      form.firstElementChild.append(label);
    });
    refresh();
    areaEl.querySelector("h1").after(form);
  }
  // Übersichtsseiten (23.12.2026): eine große Hauptkachel je Bereich, daneben die zweitwichtigste Seite, darunter der Rest. Vorher waren
  // fünf gleich große, alle hervorgehobene Kacheln nebeneinander. CC und Peak bleiben gleich aufgebaut (Emder 17.12.2026).
  // [Hauptseite, Knopftext DE, Knopftext EN, zweite Seite]
  const LEAD = { me: ["me/for-you", "Mein bestes Team finden", "Find my best team", "scan/account"], "cc-home": ["cc/lineup", "Team aufstellen", "Set up my team", "cc/meta"], "peak-home": ["peak/lineup", "Team aufstellen", "Set up my team", "peak/meta"],
    cards: ["wiki/players", "Karte suchen", "Find a card"], events: ["wiki/events", "Zeitleiste öffnen", "Open the timeline", "wiki/codes"] };
  // Gegner-Schule der laufenden Club-Contest-Woche (Global, Wechsel montags 06:00 UTC). Reihenfolge und Anker wie CC_ORDER/CC_ANCHOR in
  // wiki/lib/wiki.js und CC_WEEK in cc/index.html; CC_OPP = Boss-Typ je Schule (r Receive, p Power, q Quick, b Block). tools/hub/ccweek-test.cjs prüft, dass alles gleich ist
  const CC_ORDER = ["Karasuno", "Aoba Johsai", "Nekoma", "Date Kogyo", "Shiratorizawa", "Fukurodani", "Johzenji", "Inarizaki"], CC_ANCHOR = Date.UTC(2026, 10, 9, 6), CC_ANCHOR_I = 2, CC_OPP = "qprbpppq";
  const ccI = () => ((CC_ANCHOR_I + Math.floor((Date.now() - CC_ANCHOR) / (7 * 864e5))) % 8 + 8) % 8, ccSchool = () => CC_ORDER[ccI()];
  function renderArea() {
    const a = curArea; if (!a) return;
    const A = AREAS[a], t = TX[L()], rs = shownR(a), de = L() === "de";
    const card = (r, cls = "") => { const d = esc(de ? r[5] : r[6]);
      return `<a class="card${cls}" href="${EXT[r[0]] || "#" + pretty(modeId(r[0]))}"><span class="ch"><i class="cico" aria-hidden="true">${ico(r[0])}</i><b>${esc(de ? r[3] : r[4])}</b></span><span class="cd">${d}</span>${
        r[0] === "cc/meta" ? `<span class="cw">${de ? "Diese Woche (Global)" : "This week (Global)"} <b>${ccSchool()}</b></span>` : ""}${
        cls === " main" ? `<span class="h-btn main">${esc(LEAD[a][de ? 1 : 2])}</span>` : '<s aria-hidden="true">→</s>'}</a>`; };
    let h = `<h1><span>${A.ico}</span>${(A.l || A)[L()]}</h1><p>${A.d[L()]}</p>`;
    if (a === "me" && window.HFHAccount) h += areaEl.__k = HFHAccount.card();
    const rec = recentList().filter(x => x.a === a).slice(0, 4);
    if (rec.length) h += `<h2>${ux().recent}</h2><div class="recent">${rec.map(x => `<a class="chip" href="#${esc(x.h)}"><i aria-hidden="true">${x.i}</i>${esc(x.n)}</a>`).join("")}</div>`;
    if (!rs.length) h += `<div class="empty"><i aria-hidden="true">🙈</i><b>${ux().emptyT}</b><span>${ux().emptyD}</span><button type="button" class="prefOpen">${ux().emptyB}</button></div>`;
    // eigene Reihenfolge für diesen Bereich: Kacheln genau so, ohne "Gut für den Anfang" nach vorn zu ziehen
    // Bereiche mit Spalten (Teams): links Club Contest, rechts Peak, darunter kleiner der Rest
    const colsA = COLS[a] && rs.length ? COLS[a] : null;
    if (colsA) {
      const col = g => { const list = rs.filter(r => r[2] === g); return `<section class="col col-${g}"><h2>${g === "cc" ? "🏐" : "🏔️"} ${GROUPS[g][de ? 0 : 1]}</h2><p>${GDESC[g][de ? 0 : 1]}</p><div class="cards">${list.map(r => card(r)).join("")}</div></section>`; };
      h += `<div class="cols2">${colsA.slice(0, 2).map(col).join("")}</div>`;
      const rest = rs.filter(r => colsA.indexOf(r[2]) > 1);
      if (rest.length) h += `<h2>${GROUPS[colsA[2]][de ? 0 : 1]}</h2><div class="cards sm">${rest.map(r => card(r)).join("")}</div>`;
    }
    const own = !!colsA || (prefs.order.pages[a] || []).length > 0, top = own ? [] : rs.filter(r => r[7]);
    const ld = !own && LEAD[a] ? [LEAD[a][0], LEAD[a][3]].map(id => top.find(r => r[0] === id)) : [], led = !!ld[0];
    if (led) h += `<div class="cards lead${ld[1] ? "" : " one"}">${card(ld[0], " main")}${ld[1] ? card(ld[1], " sec") : ""}</div>`;
    const good = led ? top.filter(r => !ld.includes(r)) : top;
    if (good.length) h += `${led ? "" : `<h2>${t.start}</h2>`}<div class="cards">${good.map(r => card(r)).join("")}</div>`;
    const heads = grouped(pagesOf(a)), groups = heads ? [...new Set(rs.filter(r => own || !r[7]).map(r => r[2]))] : [""];
    const lists = colsA ? [] : groups.map(g => [g, rs.filter(r => (own || !r[7]) && (!heads || r[2] === g))]).filter(x => x[1].length);
    const cal = a === "events" && rs.length && window.HFHCal ? HFHCal.card() : "";   // Kalender-Abo: genau einmal, auch mit eigenem Menü (dann kann es keine oder mehrere Gruppen geben)
    lists.forEach(([g, list], i) => {
      h += `<h2>${g && GROUPS[g] ? GROUPS[g][de ? 0 : 1] : (top.length ? t.more : "")}</h2><div class="cards${top.length ? " rows" : ""}">${list.map(r => card(r)).join("")}${i === lists.length - 1 ? cal : ""}</div>`;
    });
    if (cal && !lists.length) h += `<div class="cards">${cal}</div>`;
    if (a === "me") h += `<h2>${de ? "Einstellungen" : "Settings"}</h2><div class="cards rows"><button type="button" class="card prefOpen"><span class="ch"><i class="cico" aria-hidden="true">⚙️</i><b>${PX[L()].btn}</b></span><span class="cd">${de ? "Hell oder dunkel, Schriftgröße, Farbe und was im Menü steht." : "Light or dark, text size, colour and what the menu shows."}</span><s aria-hidden="true">→</s></button>`
      + `<label class="card"><span class="ch"><i class="cico" aria-hidden="true">🌐</i><b>${t.lang}</b></span><select class="langSel">${langOpts()}</select></label></div>`;
    h += dcCard();
    h += `<a class="back" href="#wiki/home">${t.back}</a>`;
    if (a === "pulls") {
      const first = h.indexOf("</h1>") + 5;
      h = h.slice(0, first) + '<details class="qp-more"><summary>' +
        (de ? "Banner, Planung und weitere Rechner" : "Banners, planning and more calculators") +
        "</summary>" + h.slice(first) + "</details>";
    }
    if (window.HFHWrong) h = HFHWrong.html("head") + h + HFHWrong.html("end");   // „Stimmt nicht?“ (hub/wrong-knopf.js)
    if (areaEl.__h !== h) {
      areaEl.__h = h; areaEl.innerHTML = h;
      if (a === "pulls") renderBudget(de);
    }
  }
  function verText() {
    if (!cur || curArea) return "";
    try { const v = frames[cur].contentDocument.querySelector(".snav-ver"); return v ? v.textContent.trim() : ""; } catch (e) { return ""; }
  }
  function paint() {
    const t = TX[L()];
    document.documentElement.lang = window.hfhHubLang();
    noteRecent(); renderSide(); renderBar(); fitBar(); renderCrumbs(); renderBottom(); if (curArea) renderArea();
    const sb = document.getElementById("searchBtn"); document.getElementById("searchLbl").textContent = t.search; sb.title = t.searchS + " (Ctrl+K)"; sb.setAttribute("aria-label", t.search);
    const rl = document.getElementById("reload"); rl.title = t.reloadT; rl.setAttribute("aria-label", t.reloadT); rl.querySelector(".lg").textContent = " " + t.reload;
    const mb = document.getElementById("menuBtn"); mb.setAttribute("aria-label", t.menu); mb.title = t.menu;
    for (const [e, n] of [[bar, t.areas], [bottom, t.areas], [side, t.menu]]) e.setAttribute("aria-label", n);
    const pb = document.getElementById("prefBtn"); pb.title = PX[L()].title; pb.setAttribute("aria-label", PX[L()].title); document.getElementById("prefLbl").textContent = " " + PX[L()].btn;
    const db = document.getElementById("dcBtn"); if (db) { db.title = dc()[2]; db.setAttribute("aria-label", dc()[3]); const dl = document.getElementById("dcLbl"); if (dl) dl.textContent = dc()[3]; }
    if (loadEl.lang !== L()) { loadEl.lang = L(); loadEl.querySelectorAll("[data-de]").forEach(e => { e.textContent = e.dataset[L()]; }); laden(); }
    if (window.HFHSearch && langCache !== L()) { langCache = L(); window.HFHSearch.setLang(L()); }
    fitTop();
  }

  // ---------- Zuletzt geöffnet (Tipp „Verlauf, damit man wiederfindet“) ----------
  // Nur dieses Gerät: Schlüssel hfh3in1:* lässt der Konto-Abgleich (hub/account.js EXCL) aus.
  const REC_KEY = "hfh3in1:recent";
  function recentRaw() { try { const a = JSON.parse(store(REC_KEY) || "[]"); return Array.isArray(a) ? a.filter(x => x && typeof x.h === "string") : []; } catch (e) { return []; } }
  function noteRecent() {
    if (curArea || !cur || !ready[cur]) return;
    const s = subOf(cur); if (!s) return;
    const h = cur + "/" + s, art = cur === "wiki" && ART.test(s);
    if (h === "wiki/home" || (!art && !ROUTE[h])) return;
    const t = art ? artTitle() : ""; if (art && !t) return;
    const a = recentRaw(); if (a[0] && a[0].h === h && (a[0].t || "") === t) return;
    store(REC_KEY, JSON.stringify([{ h, t }].concat(a.filter(x => x.h !== h)).slice(0, 10)));
  }
  // [{h, n = Name, i = Symbol, a = Bereich}]; ausgeblendete Seiten nicht vorschlagen
  function recentList() {
    return recentRaw().map(x => {
      const pg = x.h.split("/")[1] || "";
      if (ART.test(pg)) { const r = ROUTE[ART_LIST[pg.split("-")[0]]]; return r && x.t ? { h: x.h, n: x.t, i: ico(r.id), a: r.area, s: nm(r) } : null; }
      const r = ROUTE[x.h]; return r && r.area && !hidden(r.id) ? { h: x.h, n: nm(r), i: ico(r.id), a: r.area, s: AREAS[r.area][L()] } : null;
    }).filter(Boolean);
  }
  // ---------- Link kopieren (Tipp „jede Aktion bekommt eine Rückmeldung“) ----------
  const NO_SHARE = ["wiki/cc-videos", "wiki/peak-videos", "scan/team", "scan/account", "scan/app", "scan/pots"];   // ohne eigene Teilen-Seite
  function shareUrl() {
    const o = /^https?:/.test(location.origin) ? location.origin : "https://fly-high-hub.pages.dev";
    if (curArea) return ["cards", "events", "pro"].includes(curArea) ? o + "/" + curArea + "/" : o + "/#" + curArea;   // eigene Teilen-Seiten gibt es nur für diese drei
    const s = subOf(cur), h = cur + "/" + s;
    // Artikel haben eine feste Seite mit eigenem Bild und Text für Discord und Google (tools/seiten). Mit Nummer leitet _redirects auf den Namen weiter
    const art = cur === "wiki" && s.match(/^(player|memory|bond|school|coach|collection)-(.+)$/);
    if (art) return o + ({ coach: "/coaches/#c", collection: "/collections/#c" }[art[1]] || `/${{ player: "players", memory: "memories", bond: "bonds", school: "schools" }[art[1]]}/`) + art[2] + (art[1] === "school" ? "/" : "");
    if (h === "me/compare") { const x = (extra[h] || "").split("-"); return o + "/me/compare/" + (x[0] ? "?a=" + x[0] + (x[1] ? "&b=" + x[1] : "") + (x[2] ? "&r=jp" : "") : ""); }   // eigene Teilen-Seite, mit beiden Karten (me/compare/index.html)
    if (ROUTE[h] && h !== "wiki/home") return o + "/p/" + h;   // 16.12.2026: /p/<tab> (functions/p) zeigt in Discord das Erklärvideo genau dieses Tabs
    return PAGES[cur] && PAGES[cur].includes(s) && !NO_SHARE.includes(h) ? o + "/" + h + "/" : o + "/#" + h;
  }
  let toastT = 0;
  function toast(msg) {
    let el = document.getElementById("toast");
    if (!el) { el = document.createElement("div"); el.id = "toast"; el.setAttribute("role", "status"); document.body.appendChild(el); }
    el.textContent = msg; el.classList.remove("on"); void el.offsetWidth; el.classList.add("on");
    clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove("on"), 2200);
  }
  // Mit Herkunft „share“ (hub/stats.js): am Handy über das Teilen-Menü, sonst in die Zwischenablage
  async function teilen() {
    const u = new URL(shareUrl()); u.searchParams.set("ref", "share");
    if (navigator.share && matchMedia("(pointer:coarse)").matches) { try { return await navigator.share({ title: "Fly High Hub", url: u.href }); } catch (e) { if (e && e.name === "AbortError") return; } }
    copyLink(u.href);
  }
  function copyLink(link) {
    const u = link || shareUrl(), ok = () => toast("✓ " + ux().copied), bad = () => toast(ux().copyFail);
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(ok, bad);
    else { try { const t = document.createElement("textarea"); t.value = u; document.body.appendChild(t); t.select(); const r = document.execCommand("copy"); t.remove(); r ? ok() : bad(); } catch (e) { bad(); } }
  }
  // ---------- Erklärvideo je Tab (16.12.2026): discord/tabs.json (tools/video/tab/tabs-json.cjs), Video im Overlay, nur Frauenstimme (17.12.2026) ----------
  fetch("/discord/tabs.json", { cache: "no-cache" }).then(r => r.ok ? r.json() : null).then(j => { if (!j || !j.tabs) return; for (const k in j.tabs) if (j.tabs[k].vid) TABVID[k] = j.tabs[k].vid; crumbs.__h = null; renderCrumbs(); }).catch(() => {});
  function tabVideo() {
    const r = currentRoute(), id = r && (TABVID[curId()] || TABVID[r.id]); if (!id) return;
    let el = document.getElementById("tvbox"); const t = TVX[L()];
    if (!el) { el = document.createElement("div"); el.id = "tvbox"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); document.body.appendChild(el);
      el.addEventListener("click", e => { if (e.target === el || e.target.closest(".x")) { el.classList.remove("on"); const v = el.querySelector("video"); v && v.pause(); } });
      addEventListener("keydown", e => { if (e.key === "Escape" && el.classList.contains("on")) { el.classList.remove("on"); const v = el.querySelector("video"); v && v.pause(); } }); }
    el.innerHTML = `<div class="in"><div class="hd"><b>▶ ${esc(nm(r))}</b><button type="button" class="x" aria-label="${esc(t[2])}">×</button></div><video controls autoplay playsinline preload="metadata" poster="/wiki/vid/${id}.jpg" src="/wiki/vid/${id}-f.mp4"></video></div>`;
    el.classList.add("on");
  }
  crumbs.addEventListener("click", e => { const tw = e.target.closest("[data-tw]"); if (tw) { if (tw.dataset.tw !== "wiki/tier-list") store(MODE_KEY, /^peak\/|peak-videos$|-peak$/.test(tw.dataset.tw) ? "peak" : "cc"); side.__h = bar.__h = areaEl.__h = null; location.hash = "#" + tw.dataset.tw; return; }
    if (e.target.closest(".tvid")) tabVideo(); if (e.target.closest(".cpy")) copyLink(); if (e.target.closest(".pinb")) { const pt = pinTarget(); if (pt) pinToggle(pt, true); } });
  areaEl.addEventListener("click", e => { if (e.target.closest(".prefOpen")) openPrefs(); if (e.target.closest("[data-acct]")) window.HFHAccount.open(); });
  areaEl.addEventListener("change", e => { if (e.target.matches(".langSel")) setLang(e.target.value); });
  // Das Konto meldet sich (hub/account.js), beim Abgleichen alle 90 Sekunden: nur seine Karte neu, sonst ginge eine offene Sprachliste zu
  addEventListener("hfh:acct", () => {
    if (curArea !== "me" || !areaEl.__h) return;
    const alt = areaEl.__k || "", neu = HFHAccount.card(), b = areaEl.querySelector(".ichk .card"); if (alt === neu) return;
    if (!b || !neu) return renderArea();
    const x = document.createElement("div"); x.innerHTML = neu; b.innerHTML = x.querySelector(".card").innerHTML; areaEl.__h = areaEl.__h.replace(alt, () => neu); areaEl.__k = neu;
  });

  // ---------- Anpinnen (15.12.2026, Emder: „auf der Seite auch Sachen anpinnen können“) ----------
  // Ein Speicher für alles Angepinnte: localStorage "hfh:pins" = [{id, h = Adresse, k = Art, t = Titel, img, d = Daten (Teams), at}].
  // Arten: page (★ Seite), art (Wiki-Artikel: Spieler, Memory, Coach, Schule, Bond), video, pot (Karte in „Perfekte Potentials“),
  // ccteam / peakteam (Team als Kopie, öffnet als Team-Tab im CC-Simulator bzw. per Team-Link im Peak-Simulator).
  // Läuft über das Hub-Konto mit (Schlüssel beginnt mit hfh, hub/account.js vereinigt die Listen beim ersten Login).
  // Angezeigt: Leiste oben, Startseite (Wiki), „Für dich“ und unter ⚙️ Anpassen (Reihenfolge, Lösen).
  // In den Apps: jedes Element mit data-pin-h (+ data-pin-k, -t, -img) wird zum 📌-Knopf; die Hülle setzt die Knöpfe selbst ein (decorate).
  const PIN_KEY = "hfh:pins", PIN_MAX = 60;
  const PN = {
    de: { pin: "Anpinnen", pinned: "Angepinnt", pinT: p => `„${p.t}“ anpinnen: steht dann oben auf der Startseite, bei „Für dich“ und in der Leiste`, unpinT: p => `„${p.t}“ lösen`,
      added: t => `📌 Angepinnt: ${t}`, removed: t => `Gelöst: ${t}`, full: `Höchstens ${PIN_MAX} Pins – löse zuerst einen alten`, empty: "Das Team ist noch leer",
      head: "Angepinnt", edit: "↕ Bearbeiten", done: "Fertig", up: "Nach vorne", down: "Nach hinten", rm: "Lösen", more: "Alle Pins verwalten",
      k: { video: "Video", pot: "Perfekte Potentials", ccteam: "CC-Team", peakteam: "Peak-Team" }, teamOpen: "Angepinntes Team geöffnet", teamFull: "Kein Platz für das angepinnte Team", teamFullS: "Du hast schon 12 Teams. Lösch eins und öffne den Pin noch einmal." },
    en: { pin: "Pin", pinned: "Pinned", pinT: p => `Pin “${p.t}”: it then shows at the top of the home page, in “For you” and in the top bar`, unpinT: p => `Unpin “${p.t}”`,
      added: t => `📌 Pinned: ${t}`, removed: t => `Unpinned: ${t}`, full: `At most ${PIN_MAX} pins – unpin an old one first`, empty: "The team is still empty",
      head: "Pinned", edit: "↕ Edit", done: "Done", up: "Move earlier", down: "Move later", rm: "Unpin", more: "Manage all pins",
      k: { video: "Video", pot: "Perfect potentials", ccteam: "CC team", peakteam: "Peak team" }, teamOpen: "Pinned team opened", teamFull: "No room for the pinned team", teamFullS: "You already have 12 teams. Delete one and open the pin again." }
  };
  const short = (s, n) => { s = String(s || ""); return s.length > n ? s.slice(0, n - 1) + "…" : s; };
  function fnv(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); }
  function pinRaw() {
    let a = null; try { a = JSON.parse(store(PIN_KEY) || "null"); } catch (e) { a = null; }
    if (!Array.isArray(a)) {   // erster Start: bisherige ★-Seiten (hfh:ui.pins) übernehmen
      a = (prefs.pins || []).filter(id => ROUTE[id]).map(id => ({ id, h: id, k: "page", t: "", at: Date.now() }));
      if (a.length) { store(PIN_KEY, JSON.stringify(a)); prefs.pins = []; store(PREF_KEY, JSON.stringify(prefs)); }
    }
    return a.filter(p => p && typeof p.id === "string" && typeof p.h === "string" && (p.k !== "page" || ROUTE[p.h]));
  }
  function pinSave(a) { store(PIN_KEY, JSON.stringify(a.slice(0, PIN_MAX))); pinChanged(); }
  // Seiten-Pins bekommen ihren Namen immer frisch (Sprache)
  const pinList = () => pinRaw().map(p => p.k === "page" ? Object.assign({}, p, { t: nm(ROUTE[p.h]) }) : p);
  const pinHas = id => pinRaw().some(p => p.id === id);
  const pagePin = id => ({ id, h: id, k: "page", t: ROUTE[id] ? nm(ROUTE[id]) : id });
  const ART_ICO = { player: "👤", memory: "🖼️", coach: "📋", school: "🏫", bond: "🔗", collection: "🔗" };
  function pinIco(p) {
    if (p.k === "page") return ico(p.h);
    if (p.k === "art") return ART_ICO[(p.h.split("/")[1] || "").split("-")[0]] || "📄";
    return { video: "🎬", pot: "🎯", ccteam: "🏐", peakteam: "🏔️" }[p.k] || "📌";
  }
  function pinSub(p) {
    if (p.k === "page") { const r = ROUTE[p.h]; return r && AREAS[r.area] ? AREAS[r.area][L()] : ""; }
    if (p.k === "art") { const r = ROUTE[ART_LIST[(p.h.split("/")[1] || "").split("-")[0]]]; return r ? nm(r) : ""; }
    return PN[L()].k[p.k] || "";
  }
  function pinToggle(p, loud) {
    const a = pinRaw(), i = a.findIndex(x => x.id === p.id), P = PN[L()];
    if (i >= 0) { a.splice(i, 1); pinSave(a); if (loud) toast(P.removed(p.t)); return false; }
    if (a.length >= PIN_MAX) { toast(P.full); return true; }
    a.unshift(Object.assign({}, p, { at: Date.now() })); pinSave(a);   // neu = vorne
    if (loud) toast(P.added(short(p.t, 40)));
    return true;
  }
  function pinRemove(id) { pinSave(pinRaw().filter(p => p.id !== id)); }
  function pinOrder(ids) { const a = pinRaw(); pinSave(ids.map(id => a.find(p => p.id === id)).filter(Boolean).concat(a.filter(p => !ids.includes(p.id)))); }
  function pinMove(id, d) { const ids = pinRaw().map(p => p.id), i = ids.indexOf(id), j = i + d; if (i < 0 || j < 0 || j >= ids.length) return; ids.splice(i, 1); ids.splice(j, 0, id); pinOrder(ids); }
  function pinChanged() { bar.__h = crumbs.__h = null; paint(); for (const k in frames) decorate(k); if (prefsEl.classList.contains("on")) renderPrefs(); }
  const curH = () => cur && !curArea ? cur + "/" + subOf(cur) : "";

  // Was der 📌-Knopf oben gerade anpinnen würde: Wiki-Artikel, aktuelles CC-/Peak-Team oder die Seite
  function ccApi() { try { const w = frames.cc.contentWindow; return w.HFH && w.HFH.ccApi ? w.HFH.ccApi() : null; } catch (e) { return null; } }
  const teamFull = T => !!T && Object.values(T.slots || {}).filter(Boolean).length > 0;
  function peakTeamNow() {
    for (const k of ["peak.mine", "peak.lab.mine"]) { try { const v = JSON.parse(store(k) || "null"); if (v && teamFull(v.t)) return { name: v.n || "Peak", team: v.t }; } catch (e) {} }
    return null;
  }
  function pinTarget() {
    if (curArea || !cur) return null;
    const s = sub[cur] || "", h = cur + "/" + s;
    if (cur === "wiki" && ART.test(s)) { const t = artTitle(); return t ? { id: h, h, k: "art", t, img: artImg() } : null; }
    if (h === "cc/lineup") { const A = ccApi(); if (A && teamFull(A.S.team)) { const team = A.S.team, j = JSON.stringify(team); return { id: "ccteam:" + fnv(j), h, k: "ccteam", t: (A.S.teamName || "Team") + " · CC", d: { name: A.S.teamName || "Team", team: JSON.parse(j) } }; } return ROUTE[h] ? pagePin(h) : null; }
    if (h === "peak/lineup") { const P = peakTeamNow(); if (P) { const j = JSON.stringify(P.team); return { id: "peakteam:" + fnv(j), h, k: "peakteam", t: P.name.replace(/ \((Link|importiert)\)$/, "") + " · Peak", d: { name: P.name, team: JSON.parse(j) } }; } return ROUTE[h] ? pagePin(h) : null; }
    return ROUTE[h] ? pagePin(h) : null;
  }
  function artImg() { try { const i = frames.wiki.contentDocument.querySelector(".wk-ib-img, img.pc-img"); return i ? new URL(i.src).pathname : ""; } catch (e) { return ""; } }

  // Öffnen: Teams werden eingespielt, alles andere ist eine Adresse
  function pinOpen(id) {
    const p = pinRaw().find(x => x.id === id); if (!p || window.HFHHandy && HFHHandy.halte(() => pinOpen(id))) return;
    if (p.k === "ccteam") return openCcTeam(p);
    if (p.k === "peakteam") return openPeakTeam(p);
    if (location.hash.slice(1) === p.h) route(p.h); else location.hash = p.h;
  }
  function openCcTeam(p) {
    location.hash = "cc/lineup";
    clearInterval(ccTeamT); let n = 0;
    const t = ccTeamT = setInterval(() => {
      const A = ready.cc && ccApi(); if (!A) { if (!keinNetz("cc") && ++n > 200) clearInterval(t); return; }
      clearInterval(t);
      try {
        const j = JSON.stringify(p.d.team), S = A.S, name = String(p.d.name || "Team").slice(0, 40);
        if (JSON.stringify(S.team) === j) return;
        const i = S.teams.findIndex(x => x && JSON.stringify(x.team) === j);
        if (i >= 0) A.switchTeam(i);
        else {
          const T = JSON.parse(j); A.migrateTeam(T); A.fixMems(T); A.applyRoster(T, S.roster);   // wie in jedem eigenen Reiter: die Charaktere mit ihren Werten von heute
          let k = S.teams.length;
          // 23.12.2026: mit 12 Teams in den ersten leeren Reiter; vorher hat der Pin das offene Team überschrieben und die Charaktere auf den Stand von damals zurückgesetzt
          if (k >= A.TEAM_MAX) { k = S.teams.findIndex(x => !A.isFixedTab(x) && !A.teamMembers(x.team).length); if (k < 0) { A.toast(PN[L()].teamFull, PN[L()].teamFullS); return; } S.teams[k] = { name, team: T }; } else S.teams.push({ name, team: T });
          A.save();
          if (k === S.cur) { S.team = T; S.teamName = name; A.save(); A.renderAll(); } else A.switchTeam(k);
        }
        A.toast(PN[L()].teamOpen, name);
      } catch (e) {}
    }, 150);
  }
  // Peak liest Teams über den Team-Link "?team=j<base64url(JSON)>" (teamFromLink in peak/index.html)
  function openPeakTeam(p) {
    const u = new TextEncoder().encode(JSON.stringify({ name: p.d.name, side: "mine", team: p.d.team }));
    let b = ""; u.forEach(x => { b += String.fromCharCode(x); });
    const code = "j" + btoa(b).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    if (frames.peak) { want.peak = "lineup"; ready.peak = false; frames.peak.src = TABS.peak + "?team=" + code; }
    else peakSearch = "?team=" + code;
    if (location.hash.slice(1) === "peak/lineup") route("peak/lineup"); else location.hash = "peak/lineup";
  }

  // ---------- 📌 in den Apps: Knöpfe am Inhalt + Liste „Angepinnt“ (Startseite, Für dich) ----------
  const attrs = p => `data-pin-h="${esc(p.h)}" data-pin-k="${esc(p.k)}" data-pin-t="${esc(p.t)}"${p.img ? ` data-pin-img="${esc(p.img)}"` : ""}`;
  const pinBtn = (p, cls) => { const on = pinHas(p.id), P = PN[L()]; return `<button type="button" class="hubpin${cls ? " " + cls : ""}" ${attrs(p)} aria-pressed="${on}" title="${esc(on ? P.unpinT(p) : P.pinT(p))}" aria-label="${esc(on ? P.unpinT(p) : P.pinT(p))}">📌</button>`; };
  const fromEl = b => { const h = b.dataset.pinH, k = b.dataset.pinK || "page"; return { id: h, h, k, t: b.dataset.pinT || h, img: b.dataset.pinImg || "" }; };
  let pinEdit = false, artSeen = "";
  function panelHtml() {
    const pins = pinList(), P = PN[L()]; if (!pins.length) return "";
    const it = (p, i) => `<div class="hp-it" data-pid="${esc(p.id)}"><button type="button" class="hp-go" data-pinopen="${esc(p.id)}" title="${esc(p.t)}">${p.img ? `<img src="${esc(p.img)}" alt="" loading="lazy">` : `<i aria-hidden="true">${pinIco(p)}</i>`}<span><b>${esc(short(p.t, 48))}</b><small>${esc(pinSub(p))}</small></span></button>${pinEdit ? `<span class="hp-ed"><button type="button" data-pinmv="-1" data-pid="${esc(p.id)}" title="${P.up}" aria-label="${P.up}"${i ? "" : " disabled"}>▲</button><button type="button" data-pinmv="1" data-pid="${esc(p.id)}" title="${P.down}" aria-label="${P.down}"${i < pins.length - 1 ? "" : " disabled"}>▼</button><button type="button" data-pinrm="${esc(p.id)}" title="${P.rm}" aria-label="${P.rm}: ${esc(p.t)}">✕</button></span>` : ""}</div>`;
    return `<div class="hp-head"><h2>📌 ${P.head} <small>${pins.length}</small></h2><span class="hp-tools"><button type="button" data-pinedit>${pinEdit ? P.done : P.edit}</button>${pinEdit ? `<button type="button" data-pinprefs>⚙️ ${P.more}</button>` : ""}</span></div><div class="hp-grid${pinEdit ? " ed" : ""}">${pins.map(it).join("")}</div>`;
  }
  function putPanel(d, after, cls) {
    const html = panelHtml(); let el = d.querySelector(".hub-pinned");
    if (!html) { if (el) el.remove(); return; }
    if (!el) { el = d.createElement("section"); el.className = "hub-pinned " + cls; el.setAttribute("aria-label", PN[L()].head);
      el.addEventListener("wheel", e => { const g = el.querySelector(".hp-grid"), v = g ? g.scrollLeft : 0; if (g && !e.shiftKey && Math.abs(e.deltaY) > Math.abs(e.deltaX)) { g.scrollLeft += e.deltaY; if (g.scrollLeft !== v) e.preventDefault(); } }, { passive: false }); }
    if (el.previousElementSibling !== after) after.after(el);
    el.classList.toggle("ed", pinEdit);
    if (el.__h !== html) { el.__h = html; el.innerHTML = html; }
  }
  function decorate(id) {
    let d; try { d = frames[id] && frames[id].contentDocument; } catch (e) { return; }
    if (!d || !d.body) return;
    if (!d.__hubPin) { d.__hubPin = 1; d.addEventListener("click", pinClick, true); }
    if (id === "wiki") {
      if (artTitle() !== artSeen) { artSeen = artTitle(); renderCrumbs(); }   // der Artikel steht: Name in Titel, Überschrift und Pfad nachtragen
      const s = sub.wiki || "", h1 = ART.test(s) && d.querySelector("h1.wk-h1");
      if (h1 && !h1.querySelector(".hubpin")) { const t = artTitle() || h1.textContent.trim(); h1.insertAdjacentHTML("beforeend", pinBtn({ id: "wiki/" + s, h: "wiki/" + s, k: "art", t, img: artImg() }, "big")); h1.setAttribute("aria-label", t); }   // sonst liest ein Screenreader den Hinweis des Knopfes als Teil der Überschrift vor
      d.querySelectorAll("button[data-vplay]").forEach(b => {
        if (b.parentNode.classList.contains("hp-vwrap")) return;
        const v = b.dataset.vplay, spans = b.querySelectorAll(":scope > span"), t = (spans[1] && spans[1].textContent.trim()) || v;
        const w = d.createElement("div"); w.className = "hp-vwrap"; b.replaceWith(w); w.appendChild(b);
        w.insertAdjacentHTML("beforeend", pinBtn({ id: "video/" + v, h: "video/" + v, k: "video", t, img: "/wiki/vid/" + v + ".jpg" }, "ov"));
      });
      const gross = d.querySelector("#tab-wiki .sta-gross"); if (gross) putPanel(d, gross, "wk-panel");
    }
    if (id === "pot") d.querySelectorAll("article.card[data-id]").forEach(a => {
      if (a.querySelector(":scope > .hubpin")) return;
      const nmEl = a.querySelector(".nm b"), im = a.querySelector(".hd img"), cid = a.dataset.id, pk = d.body.dataset.pm === "peak", pg = pk ? "pot/perfect-peak/" : "pot/perfect/";
      a.insertAdjacentHTML("afterbegin", pinBtn({ id: pg + cid, h: pretty(pg + cid), k: "pot", t: (nmEl ? nmEl.textContent.trim() : cid) + (pk ? " (Peak)" : " (CC)"), img: im ? new URL(im.src).pathname : "" }, "ov"));
    });
    if (id === "me") { const hero = d.querySelector("#pg-for-you > header.hero"); if (hero) putPanel(d, hero, "box"); }
    // Zustand aller Knöpfe auffrischen (nach Lösen woanders)
    const P = PN[L()], have = new Set(pinRaw().map(p => p.id));
    d.querySelectorAll(".hubpin[data-pin-h]").forEach(b => { const p = fromEl(b), on = have.has(p.id); if (b.getAttribute("aria-pressed") !== String(on)) { b.setAttribute("aria-pressed", on); b.title = on ? P.unpinT(p) : P.pinT(p); b.setAttribute("aria-label", b.title); } });
  }
  function pinClick(e) {
    const t = e.target.closest && e.target.closest("[data-pin-h], [data-pinopen], [data-pinmv], [data-pinrm], [data-pinedit], [data-pinprefs]"); if (!t) return;
    e.preventDefault(); e.stopPropagation();
    if (t.dataset.pinH) { pinToggle(fromEl(t), true); return; }
    if (t.dataset.pinopen) return pinOpen(t.dataset.pinopen);
    if (t.dataset.pinmv) return pinMove(t.dataset.pid, +t.dataset.pinmv);
    if (t.dataset.pinrm) return pinRemove(t.dataset.pinrm);
    if (t.hasAttribute("data-pinedit")) { pinEdit = !pinEdit; for (const k in frames) decorate(k); return; }
    if (t.hasAttribute("data-pinprefs")) openPrefs("pins");
  }
  document.addEventListener("click", e => { const a = e.target.closest && e.target.closest("#bar [data-pinopen]"); if (!a) return; e.preventDefault(); pinOpen(a.dataset.pinopen); });
  // Inhalte der Apps ändern sich ohne Adresswechsel (Videofilter, Artikel, Startseite): beobachten und Knöpfe nachsetzen
  function watchPins(id) {
    try {
      const d = frames[id].contentDocument; if (!d || !d.body || d.__hubPinMo) return;
      let q = 0; d.__hubPinMo = new MutationObserver(() => { if (q) return; q = 1; requestAnimationFrame(() => { q = 0; decorate(id); }); });
      d.__hubPinMo.observe(d.body, { childList: true, subtree: true });
      decorate(id);
    } catch (e) {}
  }

  // ---------- Sprache und Profi-Ansicht an die Apps weitergeben ----------
  function setLang(l) {
    store("hfh:lang", l === "de" ? "de" : "en"); store("hfhtools:lang", l);
    for (const id in frames) syncLang(id, true);
    side.__h = bar.__h = null; paint(); if (prefsEl.classList.contains("on")) renderPrefs();
  }
  function syncLang(id, force) {
    const l = window.hfhHubLang();
    try {
      const d = frames[id].contentDocument; if (!d) return;
      if (!force && pick(d.documentElement.lang) === l) return;
      const li = d.querySelector('.snav .ld-list li[data-lang="' + l + '"], #ldList li[data-lang="' + l + '"]');
      if (li && li.getAttribute("aria-selected") !== "true") li.click();
      // Nimmt die App den Klick nicht an (CC bei ES/FR/PT), eigene Sprachwahl der App setzen und den Rahmen neu laden
      if (force && li) setTimeout(() => {
        try {
          const li2 = frames[id].contentDocument.querySelector('.snav .ld-list li[data-lang="' + l + '"], #ldList li[data-lang="' + l + '"]');
          if (!li2 || li2.getAttribute("aria-selected") === "true") return;
          if (id === "cc") store("hfhcc:lang", l + "|" + (l === "de" ? "de" : "en"));
          reloadFrame(id);
        } catch (e) {}
      }, 700);
    } catch (e) {}
  }
  // Neuladen ist kein Schritt im Verlauf, sonst zeigt das nächste „Zurück“ nur dieselbe Seite noch einmal. Darum lädt sich der Rahmen selbst neu und bekommt
  // keine neue Adresse (src, location.replace): Chrome setzt ihn sonst beim Zurückgehen auf seine alte Seite und die Hülle zieht mit
  function reloadFrame(id) {
    clearInterval(hookT[id]); want[id] = sub[id] || null; ready[id] = false; delete aus[id]; delete offen[id]; if (cur === id) laden(true);
    const f = frames[id], w = f.contentWindow;
    // Noch nichts da: erst die hängende Anfrage beenden, sonst fragt Chrome kein zweites Mal. Auf der Fehlerseite des Browsers wirkt reload() nicht (es wirft).
    // Die Adresse bleibt in beiden Fällen (Peak: ?team=…)
    try { if (w.location.href !== "about:blank") return w.location.reload(); w.stop(); } catch (e) {}
    f.src = f.src;
  }
  function proOn() { return store("hfh:pro") === "1"; }
  function setPro(on) { store("hfh:pro", on ? "1" : "0"); for (const id in frames) syncPro(id); applyPrefs(); }
  function syncPro(id) {
    try {
      const sw = frames[id].contentDocument.getElementById("advSw"); if (!sw) return;
      const inner = sw.getAttribute("aria-checked") === "true";
      if (store("hfh:pro") === null) { store("hfh:pro", inner ? "1" : "0"); side.__h = null; return; }   // erster Besuch: Stand der App übernehmen
      if (inner !== proOn()) sw.click();
    } catch (e) {}
  }

  // ---------- Handy-Schublade ----------
  function closeDrawer() { document.body.classList.remove("drawer"); document.getElementById("menuBtn").setAttribute("aria-expanded", "false"); }
  document.getElementById("menuBtn").addEventListener("click", () => { const o = !document.body.classList.contains("drawer"); document.body.classList.toggle("drawer", o); document.getElementById("menuBtn").setAttribute("aria-expanded", String(o)); });
  document.getElementById("shade").addEventListener("click", closeDrawer);
  addEventListener("keydown", e => { if (e.key === "Escape") closeDrawer(); });

  // ---------- Suche ----------
  function openSearch() { if (window.HFHSearch) window.HFHSearch.open(); }
  document.getElementById("searchBtn").addEventListener("click", openSearch);
  function initSearch() {
    if (!window.HFHSearch || initSearch.done) return; initSearch.done = 1;
    window.HFHSearch.addPages(R.filter(r => r[1]).map(r => ({ k: "page", h: r[0], de: r[3], en: r[4], s_de: r[5], s_en: r[6], area_de: AREAS[r[1]].de, area_en: AREAS[r[1]].en, x: r[0].replace(/[\/-]/g, " ") + " " + APP[r[0].split("/")[0]] + (r[8] ? " " + r[8] : "") }))
      .concat(AREA_ORDER.concat("me").map(a => ({ k: "page", h: a, de: (AREAS[a].l || AREAS[a]).de + " – Übersicht", en: (AREAS[a].l || AREAS[a]).en + " – overview", s_de: AREAS[a].d.de, s_en: AREAS[a].d.en, area_de: "", area_en: "", x: a === "me" ? "profil profile konto account einstellungen settings" : "" }))));
    window.HFHSearch.onPick(h => { if (location.hash.slice(1) === h) route(h); else location.hash = h; });
    if (window.HFHSearch.setPageFilter) window.HFHSearch.setPageFilter(h => !hidden(h));
    // Letzte Zeile der Suche: mit demselben Wort im Wiki weitersuchen (hfhSuche in wiki/index.html). Ist das Wiki noch nicht da, erst dorthin
    if (window.HFHSearch.onMore) window.HFHSearch.onMore(q => {
      if (cur !== "wiki" || curArea) location.hash = "wiki/home";
      const bis = Date.now() + 20000, los = () => { let w = null; try { w = cur === "wiki" && !curArea && frames.wiki.contentWindow; } catch (e) {}
        if (w && w.hfhSuche) w.hfhSuche(q); else if (Date.now() < bis) setTimeout(los, 120); }; los();
    });
    if (window.HFHSearch.setRecent) window.HFHSearch.setRecent(() => recentList().slice(0, 5).map(x => ({ k: "page", h: x.h, de: x.n, en: x.n, s_de: x.s, s_en: x.s })));
    langCache = L(); window.HFHSearch.setLang(L());
  }
  addEventListener("DOMContentLoaded", initSearch); addEventListener("load", initSearch);

  // ---------- Start ----------
  document.getElementById("reload").addEventListener("click", () => {
    if (curArea) return location.reload();
    if (cur && frames[cur]) reloadFrame(cur);
  });
  // Jeder Eintrag im Verlauf trägt eine Nummer (state.hub). So weiß die Hülle, ob jemand zurück (-1) oder vor (1) geht oder ob die Seite neu ist (0):
  // das Wiki zeigt auf dem Rückweg dieselbe Stelle der Liste (HFHShell.back), hub/handy.js schließt bei „Zurück“ zuerst das offene Fenster (HFHShell.lauf).
  // Der Stand liegt in sessionStorage: er gilt nur für diesen Tab und übersteht das Neuladen
  const PLATZ = "hfh3in1:verlauf"; let zurueckBis = 0, richtung = 0, stelle = 0, letzte = 0;
  try { [stelle, letzte] = (sessionStorage.getItem(PLATZ) || "0|0").split("|").map(Number); } catch (e) {}
  const merke = () => { try { sessionStorage.setItem(PLATZ, stelle + "|" + letzte); } catch (e) {} };
  function schritt(mehr, adr) { history.pushState(Object.assign({}, mehr, { hub: letzte = ++stelle }), "", adr); richtung = 0; merke(); }
  function schau() {
    const n = history.state && history.state.hub;
    richtung = n ? Math.sign(n - stelle) : 0; zurueckBis = richtung ? Date.now() + 5000 : 0;
    if (n) { stelle = n; letzte = Math.max(letzte, n); } else { letzte = ++stelle; try { history.replaceState(Object.assign({}, history.state, { hub: stelle }), ""); } catch (e) {} }
    merke();
  }
  addEventListener("popstate", schau);   // kommt auch, wenn jemand einen Link antippt, und immer vor „hashchange“
  addEventListener("hashchange", () => {
    if (!(history.state && history.state.hub)) schau();
    if (richtung && location.hash === hashAt) return;   // die Hülle zeigt diese Seite schon (handy.js nimmt beim Schließen eines Fensters die neue Adresse mit)
    hashAt = location.hash; route(location.hash);
  });
  schau();
  mq.addEventListener("change", () => { side.__h = null; paint(); });
  applyPrefs();
  // Konten (hub/account.js): war das Gerät angemeldet, kurz auf den ersten Abgleich warten, damit die Apps mit den Konto-Daten starten
  (window.HFHAccount ? window.HFHAccount.ready : Promise.resolve()).then(() => { hashAt = location.hash; route(location.hash); });
  function reloadFrames() { for (const id in frames) reloadFrame(id); }
  // Für den Seitenkopf (hub/pagehead.js): welche Seite gerade offen ist, ihr Name, ein Satz dazu und ob es ein Erklärvideo gibt
  function pageInfo() {
    const r = currentRoute(); if (!r || !ready[cur]) return null;
    const id = curId();
    return { app: cur, id, art: cur === "wiki" && ART.test(sub[cur] || ""), name: nm(r), desc: L() === "de" ? r.dde : r.den, video: !!(TABVID[id] || TABVID[r.id]), frame: frames[cur] };
  }
  // Für „Stimmt nicht?“ (hub/wrong.js): Adresse und Name der offenen Seite, anders als pageInfo auch auf Übersichten und bevor die App fertig ist
  function where() {
    const r = currentRoute(), art = !curArea && cur === "wiki" && ART.test(sub.wiki || "") ? artTitle() : "";
    return { app: curArea ? "" : cur, id: curArea || curId(), addr: bare(location.hash).slice(1) || "wiki/home", name: curArea ? (AREAS[curArea].l || AREAS[curArea])[L()] : art || (r ? nm(r) : ""), ver: verText() };
  }
  window.HFHShell = { reloadFrames, nochmal, page: pageInfo, where, back: () => Date.now() < zurueckBis, neu: () => { zurueckBis = 0; }, schritt, geh, lauf: () => ({ richtung, vorn: stelle >= letzte }), video: tabVideo, teilen, neuBeim, fit: fitTop, week: () => ({ school: ccSchool(), opp: CC_OPP[ccI()] }) };
  addEventListener("hfh:acct-applied", e => {
    prefs = loadPrefs(); applyPrefs(); side.__h = bar.__h = null; paint(); pinChanged();
    if (e.detail && e.detail.auto) reloadFrames();
  });
  // Eine Seite hängt ihre Auswahl an die Adresse (me/vergleich.js: "5501-5902"), damit Neuladen und „Link kopieren“ genau diese Karten zeigen
  window.HFHShell.extra = (id, v) => { if (/^[\w-]{1,40}$/.test(v || "")) extra[id] = v; else delete extra[id]; if (curId() === id && !curArea) setHash(); };
  // Community (com/): 🤝 mit Zahl oben in der Leiste, sobald jemand einen Vorschlag oder Kommentar zu den eigenen Beiträgen geschickt hat
  (function comBadge() {
    const btn = document.getElementById("comBtn"), num = document.getElementById("comN"); if (!btn || !num) return;
    let last = -1, wait = 0;
    async function check() {
      if (document.hidden || !(window.HFHAccount && window.HFHAccount.user)) { if (!(window.HFHAccount && window.HFHAccount.user)) { btn.hidden = true; last = -1; } return; }
      try {
        const r = await fetch("/api/com/inbox", { credentials: "same-origin" }); if (!r.ok || !(r.headers.get("content-type") || "").includes("json")) return;
        const j = await r.json(), n = +j.n || 0;
        btn.hidden = !n; num.textContent = n ? String(n) : "";
        btn.title = L() === "de" ? n + " neu in der Community: Vorschläge und Kommentare zu deinen Beiträgen" : n + " new in the community: suggestions and comments on your posts";
        btn.setAttribute("aria-label", btn.title);
        if (n > last && last >= 0 && j.items && j.items[0]) note(j.items[0]);
        last = n;
      } catch (e) {}
    }
    // kurzer Hinweis unten, wenn während des Besuchs etwas Neues ankommt
    function note(x) {
      const d = document.createElement("div"); d.className = "comnote"; d.setAttribute("role", "status");
      const who = document.createElement("b"); who.textContent = x.from || "";
      d.append(x.kind === "sug" ? "💡 " + (L() === "de" ? "Neuer Vorschlag von " : "New suggestion from ") : "💬 " + (L() === "de" ? "Neuer Kommentar von " : "New comment from "), who);
      const a = document.createElement("a"); a.href = "#com/feed/" + x.post; a.textContent = L() === "de" ? "Ansehen" : "Show"; d.append(a);
      a.addEventListener("click", () => d.remove()); document.body.appendChild(d); setTimeout(() => d.remove(), 15000);
    }
    window.HFHComBadge = check;
    setTimeout(check, 2500); setInterval(() => { if (++wait % 2 === 0 || last > 0) check(); }, 60000);
    addEventListener("visibilitychange", () => { if (!document.hidden) check(); });
    addEventListener("hfh:acct-applied", () => setTimeout(check, 500));
  })();
  // Sprachwahl/Artikelwechsel in der App mitbekommen. Nicht, solange sie noch lädt: dann steht sie auf ihrer eigenen Startseite, und die Hülle hielt
  // das für die Wahl des Nutzers. Kam der Konto-Abgleich dazwischen, landete man statt auf „Worauf sparen?“ auf „Für dich“ (23.12.2026)
  setInterval(() => { if (cur && !curArea && ready[cur]) syncSub(cur); paint(); }, 1000);
  addEventListener("storage", e => { if (e.key === PREF_KEY) { prefs = loadPrefs(); applyPrefs(); } if (e.key === PIN_KEY) pinChanged(); if (e.key === "hfh:lang" || e.key === "hfhtools:lang" || e.key === "hfh:pro") { side.__h = bar.__h = null; paint(); } });
})();
