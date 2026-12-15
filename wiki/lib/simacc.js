/* Wiki-Seite "Sim vs. echtes Spiel" (#wiki/sim-accuracy, 15.12.2026): Wie nah liegt der CC-Simulator an echten Garena-Matches?
   Quelle: passive Mitschnitte echter Club-Contest-Matches auf Garena (Global), 06.-09.12.2026, gegen dasselbe Team im CC-Simulator
   (300 Spiele je Match, gleicher Konter wie im echten Match, Sim 4.63.303). Gewertet werden die ersten 5 Minuten Spielzeit.
   Teams anonym (Team A/B/C): keine Spielernamen, keine Rohdaten. Zahlen in Mio. Punkten.
   Neue Mitschnitte: Zeilen in rows ergänzen, sum neu rechnen, v hochsetzen. */
window.HFH_SIMACC = {
  v: "2026-12-15 · CC-Sim 4.63.303",
  // team: A/B/C; real/sim = Mio. Punkte, lo/hi = mittlere 80 % der Sim-Spiele (10.-90. Perzentil); r = echte / Sim-Ballwechsel
  rows: [
    { team: "A", real: 171.95, sim: 173.65, lo: 147.5, hi: 198.6, r: [11, 11.8] },
    { team: "A", real: 190.88, sim: 185.04, lo: 157.9, hi: 214.1, r: [11, 11.7] },
    { team: "B", real: 29.52, sim: 28.12, lo: 25.4, hi: 31.0, r: [10, 11.7] },
    { team: "B", real: 41.81, sim: 40.10, lo: 36.3, hi: 43.7, r: [10, 11.7] },
    { team: "B", real: 36.60, sim: 40.37, lo: 36.4, hi: 44.7, r: [11, 11.6] },
    { team: "B", real: 36.54, sim: 26.39, lo: 23.8, hi: 29.5, r: [11, 11.7], note: 1 },
    { team: "C", real: 11.93, sim: 14.62, lo: 13.0, hi: 16.2, r: [9, 11.9], note: 2 }
  ],
  // Matches, die NICHT in die Wertung gehen (Spielerentscheidung statt Sim-Fehler)
  excluded: { n: 5, team: "B", dev: "+26 … +62 %" },
  fixes: [
    { v: "4.63.302", before: "−7 … −3 %", after: "−3 … +1 %" }
  ],
  en: {
    tab: "Sim vs. real game",
    h: "How close is the simulator to the real game?",
    intro: "The CC simulator is a calculation, not a guarantee. To show how good the estimate is, we recorded real Club Contest matches on Garena (Global) and ran the same team through the simulator. Every number on this page comes from that comparison. No AI guesses, no \"100 % accurate\".",
    estH: "Every simulator number is an estimate",
    est: "Scores, win chances and \"best team\" rankings in the CC simulator and in Peak are averages over many simulated matches. Your single match can land higher or lower: luck (crits, blocks, who gets the ball) moves a real match by about ±15 %.",
    sumH: "Result in short",
    sum: [
      ["Matches compared", "7 real CC matches of 3 teams (06.–09.12.2026), each against 300 simulated matches"],
      ["Total points", "simulator −2.1 % below the real points (all 7 matches together)"],
      ["Typical gap per match", "4.7 % (median), 10.5 % on average"],
      ["Real result inside the simulator's middle 80 %", "5 of 7 matches"]
    ],
    tblH: "Match by match",
    cols: ["Team", "Real", "Simulator (average)", "Simulator middle 80 %", "Gap", "Rallies real / sim"],
    unit: "M",
    inside: "inside", outside: "outside",
    teams: { A: "Team A (strong, Korai R4)", B: "Team B (mid, with subs)", C: "Team C (other player)" },
    notes: {
      1: "Cause still open: the real team scored much more than the simulator expects for this line-up.",
      2: "The real match had only 9 rallies, the simulator plays about 12. Per rally the two are close (1.33 vs 1.24 M)."
    },
    exclH: "Not counted, and why",
    excl: "5 more matches of team B were left out. In them the player (or auto play) gave about half of the attacks to weak cards (level 1 and level 20) instead of the main spiker. The simulator always sets the best attacker, so it was 26 to 62 % higher. That is a decision in the match, not a calculation error.",
    fixH: "What the comparison already fixed",
    fix: "Korai (Winter Sports) S3: with R4 the game renews his Strength/Spirit bonus every rally (22 of 22 rallies in the recordings), the simulator only did it every other rally. Fixed in version 4.63.302. Team A moved from",
    fixTo: "to",
    limH: "Known limits",
    lim: [
      "Single matches scatter by about ±15 %. A simulator can only be right on average, never for every single match.",
      "The simulator plays about 11.7 rallies per match, real matches had 9 to 13 (10.6 on average). Real rallies have about 10 % more ball contacts, which roughly evens it out.",
      "Your own decisions in the match (who attacks, when you sub, which blocker you choose) are not in the simulation unless you set them in the simulator.",
      "Peak: no recorded Peak battle yet, so the Peak simulator is not checked this way yet (only the Quick-Win badges of the lobby matched).",
      "Only 3 teams so far. More recordings make this page more reliable."
    ],
    howH: "How we compare",
    how: [
      "Real matches are recorded passively (read only, nothing is changed or sent) on a second account.",
      "Each card's real stats from the recording are compared with the simulator first: all base stats matched.",
      "Then the same line-up, subs and counter run 300 times in the simulator. Only the first 5 minutes of game time count, like a normal CC match.",
      "Every difference that has a clear cause in the game becomes its own rule in the simulator (see Rules in the CC simulator)."
    ],
    more: "Where each mechanic comes from:", moreLink: "Data sources"
  },
  de: {
    tab: "Sim vs. echtes Spiel",
    h: "Wie nah ist der Simulator am echten Spiel?",
    intro: "Der CC-Simulator ist eine Rechnung, keine Garantie. Damit du siehst, wie gut die Schätzung ist, haben wir echte Club-Contest-Matches auf Garena (Global) mitgeschnitten und dasselbe Team durch den Simulator geschickt. Jede Zahl auf dieser Seite stammt aus diesem Vergleich. Keine KI-Schätzung, kein „100 % genau“.",
    estH: "Jede Simulator-Zahl ist eine Schätzung",
    est: "Punkte, Gewinnchancen und „Bestes Team“-Ranglisten im CC-Simulator und in Peak sind Durchschnitte über viele simulierte Matches. Dein einzelnes Match kann höher oder tiefer landen: Glück (Krits, Blocks, wer den Ball bekommt) verschiebt ein echtes Match um etwa ±15 %.",
    sumH: "Ergebnis kurz",
    sum: [
      ["Verglichene Matches", "7 echte CC-Matches von 3 Teams (06.–09.12.2026), jedes gegen 300 simulierte Matches"],
      ["Punkte gesamt", "Simulator −2,1 % unter den echten Punkten (alle 7 Matches zusammen)"],
      ["Typische Abweichung je Match", "4,7 % (Median), 10,5 % im Schnitt"],
      ["Echtes Ergebnis in den mittleren 80 % des Simulators", "5 von 7 Matches"]
    ],
    tblH: "Match für Match",
    cols: ["Team", "Echt", "Simulator (Schnitt)", "Simulator mittlere 80 %", "Abweichung", "Ballwechsel echt / Sim"],
    unit: "Mio.",
    inside: "drin", outside: "draußen",
    teams: { A: "Team A (stark, Korai R4)", B: "Team B (mittel, mit Wechseln)", C: "Team C (anderer Spieler)" },
    notes: {
      1: "Ursache noch offen: Das echte Team hat deutlich mehr gemacht, als der Simulator für diese Aufstellung erwartet.",
      2: "Das echte Match hatte nur 9 Ballwechsel, der Simulator spielt etwa 12. Je Ballwechsel liegen beide nah beieinander (1,33 zu 1,24 Mio.)."
    },
    exclH: "Nicht gewertet, und warum",
    excl: "5 weitere Matches von Team B sind nicht dabei. Darin hat der Spieler (oder das Auto-Spiel) etwa die Hälfte der Angriffe an schwache Karten (Level 1 und Level 20) statt an den Hauptangreifer gegeben. Der Simulator spielt immer den besten Angreifer an und lag deshalb 26 bis 62 % höher. Das ist eine Entscheidung im Match, kein Rechenfehler.",
    fixH: "Was der Vergleich schon verbessert hat",
    fix: "Korai (Winter Sports) S3: Mit R4 erneuert das Spiel seinen Strength/Spirit-Bonus in jedem Ballwechsel (22 von 22 Ballwechseln in den Mitschnitten), der Simulator tat das nur jeden zweiten. Behoben in Version 4.63.302. Team A lag vorher bei",
    fixTo: "jetzt bei",
    limH: "Bekannte Grenzen",
    lim: [
      "Einzelne Matches streuen um etwa ±15 %. Ein Simulator kann nur im Schnitt richtig liegen, nie für jedes einzelne Match.",
      "Der Simulator spielt etwa 11,7 Ballwechsel je Match, echte Matches hatten 9 bis 13 (im Schnitt 10,6). Echte Ballwechsel haben etwa 10 % mehr Ballkontakte, das gleicht sich ungefähr aus.",
      "Deine eigenen Entscheidungen im Match (wer angreift, wann du wechselst, welchen Blocker du wählst) stecken nur in der Rechnung, wenn du sie im Simulator einstellst.",
      "Peak: Noch kein Peak-Kampf mitgeschnitten, der Peak-Simulator ist so noch nicht geprüft (nur die Quick-Win-Abzeichen der Lobby stimmten).",
      "Bisher nur 3 Teams. Mehr Mitschnitte machen diese Seite verlässlicher."
    ],
    howH: "So vergleichen wir",
    how: [
      "Echte Matches werden passiv mitgeschnitten (nur mitlesen, nichts wird verändert oder gesendet), auf einem Zweitkonto.",
      "Zuerst werden die echten Werte jeder Karte aus dem Mitschnitt mit dem Simulator verglichen: Alle Grundwerte stimmten.",
      "Dann laufen dieselbe Aufstellung, dieselben Wechsel und derselbe Konter 300-mal im Simulator. Gewertet werden die ersten 5 Minuten Spielzeit, wie in einem normalen CC-Match.",
      "Jede Abweichung mit klarer Ursache im Spiel wird eine eigene Regel im Simulator (siehe Regeln im CC-Simulator)."
    ],
    more: "Woher jede Mechanik stammt:", moreLink: "Herkunft der Daten"
  }
};
