/* Wiki-Seite "Sim vs. echtes Spiel" (#wiki/sim-accuracy): Wie nah liegt der CC-Simulator an echten Garena-Matches?
   Hier stehen NUR die Texte (EN/DE, andere Sprachen = EN). Alle Zahlen kommen aus lib/sim-vs-spiel.json:
   Ein neuer Lauf tauscht nur diese Datei aus, die Seite rechnet Summen, Klassen und Sätze daraus selbst (renderSimAcc in wiki.js).
   Aufbau der Datei: stand, kern, laeufe, summe/summeAlle (frei, eroeffnung), nichtGewertet (Grund -> Zahl), teams (Klasse je Team),
   zeilen (je Match: team, echt, bw, frei, eroeffnung, gewertet, grund). Teams sind anonym (Team A, B, ...): keine Spielernamen,
   keine Kartennamen, keine Rohdaten. Platzhalter in den Texten: {name}. */
window.HFH_SIMACC = {
  file: "lib/sim-vs-spiel.json",
  near: 15, // "passt": höchstens so viele Prozent neben dem echten Ergebnis
  strong: "ueber 100 Mio.", // Klasse der starken Teams in der Datei
  en: {
    tab: "Sim vs. real game",
    intro: "The CC simulator is a calculation, not a guarantee. To show how good the estimate is, we compare real Club Contest matches on Garena (Global) with the same team in the simulator. Every number on this page comes from that comparison. All teams are anonymous.",
    estH: "Every simulator number is an estimate",
    est: "Scores, win chances and \"best team\" rankings are averages over many simulated matches. Your single match can land higher or lower. Luck (crits, blocks, who gets the ball) moves a match in the simulator by about ±{spread} %.",
    loading: "Loading the numbers …", failed: "The numbers could not be loaded. Please reload the page.",
    sumH: "Result in short",
    sumIntro: "{all} real CC matches of {teams} teams, {n} of them counted. Each match runs {runs} times in the simulator.",
    sumCols: ["", "Same opening", "Played freely"],
    sumRows: { total: "Total points, simulator against real", median: "Typical gap per match (median)", inside: "Real result inside the simulator's middle 80 %", totalR: "Total points with the same number of rallies", medianR: "Typical gap with the same number of rallies", rallies: "Rallies per match, real / simulator" },
    ofMatches: "{a} of {b} matches",
    sumNote: "\"Same opening\" is the main comparison: the simulator starts the match like the real one. \"Played freely\": the simulator plays everything by itself.",
    clsH: "Strong teams fit, weaker teams are calculated too high",
    clsText: "Teams above 100 M points: {a} of {b} matches are at most {near} % away from the real result. Below 100 M it is only {c} of {d}. There the simulator usually calculates too much, in single matches up to {max}.",
    clsCols: ["Team score", "Teams", "Matches", "Gap from … to", "At most {near} % away"],
    clsNote: "Comparison \"same opening\", counted matches only. Why weaker teams come out too high is still being looked into.",
    classes: { "ueber 100 Mio.": "above 100 M", "30 bis 100 Mio.": "30 to 100 M", "10 bis 30 Mio.": "10 to 30 M", "unter 10 Mio.": "below 10 M" },
    tblH: "Match by match",
    cols: ["Team", "Real", "Simulator (average)", "Middle 80 %", "Gap", "Played freely", "Same number of rallies", "Rallies real / sim"],
    tblNote: "Simulator columns without a label: same opening. Grey rows are not counted.",
    unit: "M", team: "Team {t}",
    inside: "inside", outside: "outside",
    reasonShort: { uhr_laenger: "clock ran longer", auto_aus: "auto was off", schwache_karten: "weak cards attacked" },
    exclH: "Not counted, and why",
    excl: "{x} of {all} matches do not count. The simulator cannot replay them fairly:",
    reasons: {
      uhr_laenger: "{n}×: the clock stood still for a while, so the match ran longer than 5 minutes.",
      auto_aus: "{n}×: auto was off for a while. The player chose who plays the ball.",
      schwache_karten: "{n}×: at least 20 % of the attacks went to cards below level 60."
    },
    cmpH: "The three comparisons",
    cmp: [
      "Same opening: same line-up, subs, coach and counter. On top the simulator starts like the real match: first rally given away or not, and the first 3 attacks go to the same cards.",
      "Played freely: same line-up, subs, coach and counter. The simulator plays everything by itself.",
      "Same number of rallies: the simulator's points after as many rallies as the real match had. This separates the clock (how many rallies fit into 5 minutes) from the calculation of the values."
    ],
    limH: "Known limits",
    lim: [
      "Single matches scatter. A simulator can only be right on average, never for every single match.",
      "With uploaded recordings we cannot see whether the clock ran longer than 5 minutes. Such matches can be among the counted ones without us noticing.",
      "The simulator plays {bwSim} rallies per match on average, the real matches had {bwReal}.",
      "Your own decisions in the match (who attacks, when you sub, which blocker you choose) are only in the calculation if you set them in the simulator.",
      "Peak: the simulator predicts the winner of 327 of 365 real matches (90 %), and of 116 of 147 between similarly strong teams (79 %), tested on matches it did not know (22 Dec 2026). Almost all were friendly matches, only 3 from the Peak Challenge. The weaker side still scores a little too often.",
      "{teams} teams are few. More recordings make this page more reliable."
    ],
    howH: "How we compare",
    how: [
      "Real matches are recorded passively: read only, nothing is changed or sent. Recordings that players upload with the HFH Client are added.",
      "The teams are anonymous (Team A to {last}). The page shows no player names, no cards and no raw data.",
      "The same line-up, subs, coach and counter run {runs} times in the simulator. 5 minutes of game time count, like in a normal CC match.",
      "Every difference with a clear cause in the game becomes its own rule in the simulator (see Rules in the CC simulator)."
    ],
    more: "Where each mechanic comes from:", moreLink: "Data sources", asOf: "As of {stand}"
  },
  de: {
    tab: "Sim vs. echtes Spiel",
    intro: "Der CC-Simulator ist eine Rechnung, keine Garantie. Damit du siehst, wie gut die Schätzung ist, vergleichen wir echte Club-Contest-Matches auf Garena (Global) mit demselben Team im Simulator. Jede Zahl auf dieser Seite stammt aus diesem Vergleich. Alle Teams sind anonym.",
    estH: "Jede Simulator-Zahl ist eine Schätzung",
    est: "Punkte, Gewinnchancen und „Bestes Team“-Ranglisten sind Durchschnitte über viele simulierte Matches. Dein einzelnes Match kann höher oder tiefer landen. Glück (Krits, Blocks, wer den Ball bekommt) verschiebt ein Match im Simulator um etwa ±{spread} %.",
    loading: "Die Zahlen werden geladen …", failed: "Die Zahlen konnten nicht geladen werden. Bitte lade die Seite neu.",
    sumH: "Ergebnis kurz",
    sumIntro: "{all} echte CC-Matches von {teams} Teams, {n} davon gewertet. Jedes Match läuft {runs}-mal im Simulator.",
    sumCols: ["", "Gleiche Eröffnung", "Frei gespielt"],
    sumRows: { total: "Punkte gesamt, Simulator gegen echt", median: "Typische Abweichung je Match (Median)", inside: "Echtes Ergebnis in den mittleren 80 % des Simulators", totalR: "Punkte gesamt bei gleicher Zahl Ballwechsel", medianR: "Typische Abweichung bei gleicher Zahl Ballwechsel", rallies: "Ballwechsel je Match, echt / Simulator" },
    ofMatches: "{a} von {b} Matches",
    sumNote: "„Gleiche Eröffnung“ ist der Hauptvergleich: Der Simulator beginnt das Match wie das echte. „Frei gespielt“: Der Simulator spielt alles selbst.",
    clsH: "Starke Teams passen, schwächere rechnet der Simulator zu hoch",
    clsText: "Teams über 100 Mio. Punkte: {a} von {b} Matches liegen höchstens {near} % neben dem echten Ergebnis. Unter 100 Mio. sind es nur {c} von {d}. Dort rechnet der Simulator meist zu viel, in einzelnen Matches bis {max}.",
    clsCols: ["Punkte des Teams", "Teams", "Matches", "Abweichung von … bis", "Höchstens {near} % daneben"],
    clsNote: "Vergleich „gleiche Eröffnung“, nur gewertete Matches. Warum schwächere Teams zu hoch herauskommen, wird noch untersucht.",
    classes: { "ueber 100 Mio.": "über 100 Mio.", "30 bis 100 Mio.": "30 bis 100 Mio.", "10 bis 30 Mio.": "10 bis 30 Mio.", "unter 10 Mio.": "unter 10 Mio." },
    tblH: "Match für Match",
    cols: ["Team", "Echt", "Simulator (Schnitt)", "Mittlere 80 %", "Abweichung", "Frei gespielt", "Gleiche Zahl Ballwechsel", "Ballwechsel echt / Sim"],
    tblNote: "Simulator-Spalten ohne Zusatz: gleiche Eröffnung. Graue Zeilen sind nicht gewertet.",
    unit: "Mio.", team: "Team {t}",
    inside: "drin", outside: "draußen",
    reasonShort: { uhr_laenger: "Uhr lief länger", auto_aus: "Auto war aus", schwache_karten: "schwache Karten griffen an" },
    exclH: "Nicht gewertet, und warum",
    excl: "{x} von {all} Matches zählen nicht mit. Der Simulator kann sie nicht fair nachspielen:",
    reasons: {
      uhr_laenger: "{n}-mal: Die Uhr stand zeitweise, das Match lief länger als 5 Minuten.",
      auto_aus: "{n}-mal: Auto war zeitweise aus. Der Spieler hat selbst gewählt, wer den Ball spielt.",
      schwache_karten: "{n}-mal: Mindestens 20 % der Angriffe liefen über Karten unter Level 60."
    },
    cmpH: "Die drei Vergleiche",
    cmp: [
      "Gleiche Eröffnung: gleiche Aufstellung, Wechsel, Coach und Konter. Dazu beginnt der Simulator wie das echte Match: erster Ballwechsel abgegeben oder nicht, und die ersten 3 Angriffe gehen an dieselben Karten.",
      "Frei gespielt: gleiche Aufstellung, Wechsel, Coach und Konter. Der Simulator spielt alles selbst.",
      "Gleiche Zahl Ballwechsel: die Punkte des Simulators nach so vielen Ballwechseln, wie das echte Match hatte. Das trennt die Uhr (wie viele Ballwechsel passen in 5 Minuten) von der Rechnung der Werte."
    ],
    limH: "Bekannte Grenzen",
    lim: [
      "Einzelne Matches streuen. Ein Simulator kann nur im Schnitt richtig liegen, nie für jedes einzelne Match.",
      "Bei hochgeladenen Mitschnitten sehen wir nicht, ob die Uhr länger als 5 Minuten lief. Solche Matches können unerkannt in der Wertung sein.",
      "Der Simulator spielt im Schnitt {bwSim} Ballwechsel je Match, die echten Matches hatten {bwReal}.",
      "Deine eigenen Entscheidungen im Match (wer angreift, wann du wechselst, welchen Blocker du wählst) stecken nur in der Rechnung, wenn du sie im Simulator einstellst.",
      "Peak: Der Simulator sagt in 327 von 365 echten Matches den Sieger richtig voraus (90 %), bei ähnlich starken Teams in 116 von 147 (79 %), geprüft an Matches, die er nicht kannte (22.12.2026). Fast alle waren Freundschaftsspiele, nur 3 aus der Peak Challenge. Die schwächere Seite punktet noch etwas zu oft.",
      "{teams} Teams sind wenig. Mehr Mitschnitte machen diese Seite verlässlicher."
    ],
    howH: "So vergleichen wir",
    how: [
      "Echte Matches werden passiv mitgeschnitten: nur mitlesen, nichts wird verändert oder gesendet. Dazu kommen Mitschnitte, die Spieler mit dem HFH Client hochladen.",
      "Die Teams sind anonym (Team A bis {last}). Die Seite zeigt keine Spielernamen, keine Karten und keine Rohdaten.",
      "Dieselbe Aufstellung, dieselben Wechsel, derselbe Coach und derselbe Konter laufen {runs}-mal im Simulator. Gewertet werden 5 Minuten Spielzeit, wie in einem normalen CC-Match.",
      "Jede Abweichung mit klarer Ursache im Spiel wird eine eigene Regel im Simulator (siehe Regeln im CC-Simulator)."
    ],
    more: "Woher jede Mechanik stammt:", moreLink: "Herkunft der Daten", asOf: "Stand {stand}"
  }
};
