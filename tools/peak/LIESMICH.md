# Peak: Meta, Tier-Liste und Teamsuche rechnen

Kopien der Skripte aus `D:\2nd Brain\HFH 3 in 1\peakwork`, angepasst am 08.12.2026, damit sie ohne `D:/`-Pfade laufen.
Alle Skripte laden die Peak-Seite in einer Sandbox (`harness9.js`). `LIVE=<Ordner>` zeigt auf einen Ordner mit
`index.html`, `data/`, `peak-meta-base.js`, `peak-meta-time.js`, `peak-sub-fix.js`, `peak-meta-res.js` und `peak-meta-cal.js` (zum Beispiel eine Kopie von `peak/`).
Spieldaten und Meta-Teams stehen nicht mehr in `index.html`; `tools/peak-seite.cjs` setzt sie für die Werkzeuge wieder ein. Die Seite selbst lädt den fertig
zusammengerechneten Stand `peak/data/meta.<Prüfsumme>.js`: **nach jeder Änderung an `peak-meta-*.js` oder `peak-sub-fix.js` einmal
`python3 tools/peak-schlank.py`** (der Test `tools/hub/leicht-peak-test.cjs` wird sonst rot).
Potential-Guide-Dateien (`out*.json` aus `hfh-sim-repo/tools/potguide`) gehören in den Unterordner `pg/`.

| Skript | Wozu |
|---|---|
| `metares12.js` | Jede Meta-Paarung neu (96 Matches, Seeds ab 1000), in Blöcken und jederzeit abbrechbar, dazu die Teams mit festem „Choose Spiker“ einmal auf Auto; `write` trägt `M.res` und `M.resAuto` gleich in `peak-meta-cal.js` ein. Ersetzt `metares11.js` |
| `global.cjs` | Welche Meta-Teams in Global gehen (nach jedem neuen Global-Stand, `HFH.GLOBAL_LAST`) |
| `bald.cjs` | „Bald in Global“, Liste „Die Nächsten“: jede kommende Karte im eigenen Team und als Tausch in die besten Global-Teams |
| `rang-genau.cjs` | Wie genau Rangliste und Tierliste sind („Ehrliche Zahlen“, Grenzen in `peak/peak-genau.js`) |
| `mkmetacal10.js` | Schreibt `M.res` in `peak-meta-cal.js` (Dateiname der Ergebnisse im Skript anpassen) |
| `rank10.js` | Rangliste vorher/nachher |
| `tier10.js` | Tier-Liste (`tier_new.json`) wie am 22.11., nur mit der aktuellen Engine und den Cheers der Seite |
| `gsearch4.js` | Teamsuche (siehe unten) |
| `speccmp.js` | Ein Meta-Team mit jeder möglichen Lineup Specialty gegen ein Gegnerfeld |
| `qw.js` | Wie oft der Quick Win (Rating ≥ 115 %) in der Meta greift |

**Nach einer neuen Meta** (neue Teams, neuer Kern, neuer Global-Stand) in dieser Reihenfolge:

```
WORKERS=4 node tools/peak/metares12.js run meta.jsonl && node tools/peak/metares12.js write meta.jsonl   # rund 30 Minuten
node tools/peak/global.cjs
WORKERS=4 node tools/peak/bald.cjs run bald.jsonl && node tools/peak/bald.cjs write bald.jsonl            # rund 20 Minuten
node tools/me/build.cjs && node tools/wissen/build.cjs
node tools/peak/meta-test.cjs && node tools/peak/bald-test.cjs                                            # Tabelle und Seite passen zusammen
```

**Tests** laufen ohne Browser über `seite.cjs` (lädt Kern, Match-Skript, Daten und Meta wie die Seite): `region-test` (ein Match, ein Server), `meta-test` (gespeicherte
Paarungen nachgespielt), `bald-test`, `choice-test` („Choose Spiker“, Block-Anführer), `coach-test` (Team Coach), `genau-test` (Genauigkeit), `block-regel-test`, `cal2212-test`, `friendband-test` (Teamstärke in Freundschaftsspielen, aus),
`oppcd-test`, `pvpg-test`. Dazu einer im Browser: `klick-test` klickt sich durch die Seite, allein und im Hub (Adresse, „Zurück“, Fenster, Knöpfe nach dem Team Coach).
Alle zusammen mit dem Rest des Hubs: `node tools/smoke/alle.cjs`.

## Teamsuche (`gsearch4.js`)

```
WORKERS=14 LIVE=live node gsearch4.js a g 74 top:8 gl_atk_neu      # Angriff, Global, Start = Meta-Team 74, Gegner = Top 8 Verteidigungen
WORKERS=14 LIVE=live node gsearch4.js d jp 43 top:8 jp_def_neu     # Verteidigung, Japan
```

So sucht sie:
- **Peak-Regeln** aus der Seite: ein Satz bis 5, der Angreifer darf bis zu 4-mal wechseln, die Verteidigung hat keinen Wechselplan (nur Libero, Server Pre-Setting, Auto Switch).
- **Lineup Specialty** wird mitgesucht (Gruppe `spec`): auto, Receive, Power, Quick oder Block, und bei der Verteidigung Auto Switch an oder aus. Der Angreifer darf vor dem Anpfiff auf einen Konter wechseln, die Verteidigung nicht.
- **Quick Win**: Ist das Team-Rating mindestens 1,15-mal so hoch wie das des Gegners, zählt das Match als gewonnen (5:0).
- **Gegnerfeld** `top:N`: die N stärksten Teams der anderen Seite im Pool, wie die Seite sie reiht. So wird gegen die Meta gesucht und nicht gegen einen einzelnen Gegner.
- **Rauschen** (neu seit 16.12.2026): Jeder Schritt ist ein Rennen mit Seed-Cache, wie in der CC-Suche (`race.js`).
  1. *Auswahl* nach Punktdifferenz: alle Kandidaten 4 Seeds je Gegner, dann wird verdoppelt (8, 16, 32, 64) und je Runde geht höchstens ein Drittel weiter. Wer das aktuelle Team statistisch nicht mehr schlagen kann (gepaarte Differenz + 3 Standardfehler unter 0), fliegt sofort raus.
  2. *Bestätigung* auf frischen Seeds, die die Auswahl nie gesehen hat (64, 128 … bis `FMAX` = 8 × P3): Der Tausch wird nur übernommen, wenn die Siegrate um mehr als 1 Punkt (`MINW`) **und** um 1,64 Standardfehler besser ist und die Punktdifferenz auch. Sobald das nicht mehr erreichbar ist, wird abgebrochen.
  3. Jedes gespielte Match bleibt im Cache (Team × Seed), das aktuelle Team wird also nur einmal je Änderung gespielt.
  Am Ende wird wie bisher mit 600 Matches pro Gegner auf neuen Seeds gemessen. `OLDSTAGE=1` schaltet auf die alte Stufe vom 08.12. zurück (alle kurz, die besten 40 länger, die besten 5 mit P3 Matches, Übernahme ab 2,5 Punkten).
  Warum: gemessen am besten JP-Angriffsteam gegen die Top-5-Abwehr (2000 Seeds × 5 Gegner) schwankt die Siegrate desselben Teams bei 120 Matches je Gegner um ±2,5 Punkte, die gepaarte Differenz zweier ähnlicher Teams um 2,2–2,8 Punkte (gleiche Seeds helfen: Korrelation 0,4–0,7). Die alte Regel nahm den besten von 3 (leichte Einstellung von `tier3peak.js`) bzw. 5 Finalisten ab +2,5 Punkten, also in etwa 4 von 10 bzw. 1 von 8 Schritten einen Zufallstausch, wenn es nichts Besseres gab.
  Vorher/Nachher (16.12.2026, leichte Einstellung P 12/48/120, JP-Angriff gegen die Top-5-Abwehr, Endteams auf 2000 frischen Seeds × 5 Gegnern gepaart gemessen):
  - `tier3peak.js 5206 jp a` (Hanamaki Blazing Beach): alt 39 Min und rund 128 Tsd. Matches, übernimmt einen Bond-Tausch („+3,8 Punkte“) und endet 2,7 ± 0,7 Punkte **unter** dem Startteam; neu 13 Min und 65 Tsd. Matches, lehnt denselben Tausch ab und behält das Startteam.
  - Start = Meta-Angriff Nr. 24 (43 %), `SWEEPS=2`, alt und neu nebeneinander mit je 2 Workern: beide 32 Min; alt findet nichts, neu einen bestätigten Tausch (Miya → Tsukishima Halloween) und ist 1,9 ± 0,5 Punkte besser. Der zweite Durchgang der neuen Suche kostet nichts mehr, weil alles im Cache liegt.

Weitere Gruppen für `GRP` (17.12.2026, nicht im Standard, weil groß):
- `pot`: je Spieler jedes andere 4er- und 2er-Set, jeder Hauptwert auf I/II/IV/VI, die 30 Würfe auf einen anderen Wert, jeder 6er-Nebenwert getauscht (rund 95 Kandidaten je Spieler).
- `coachpa`: jeder der 5 Positional Advantages des Coaches mit jedem Mythic-Vorteil für jede Position (rund 225 Kandidaten).
- `PLACEALL=1` lässt `place` alle 720 Reihenfolgen der 6 Feldspieler prüfen statt nur Paartausch und Drehen.

Beste Reihenfolge für eine neue Meta (Double Oracle):
1. Angriff gegen `top:8` Verteidigungen suchen, für jeden Pool.
2. Verteidigung gegen `top:8` Angriffe suchen, die neuen Angriffe eingeschlossen.
3. Die neuen Teams mit `mkmetacal10.js a:<tag> d:<tag>` in die Meta aufnehmen, die Rangliste neu bilden.
4. Schritte 1 bis 3 wiederholen, bis kein Team mehr als 1 Punkt gewinnt.

## Einwechslungen richtig testen (14.12.2026)

Fehler, der bei der Prüfung eines Discord-Teams passiert ist: Ein eingewechselter Spieler (Tanaka für einen Ballwechsel, dann Oikawa
für ihn) wurde nur „mitgezählt“. In seinem einen Ballwechsel bekam er nie den Ball, seine Erst-Spike-Boni (Tanaka S1/S4) liefen also nie.
Daraus folgte ein unfairer Vergleich. Seit diesem Stand macht `gsearch4.js` das von selbst:

- **Erzwungener Angreifer:** Jede Wechsel-Variante wird zusätzlich mit dem neuen Spieler als `opening` (erzwungener Angreifer,
  solange er auf dem Feld steht) getestet. So zählt nicht nur „er war drin“, sondern „er hat auch angegriffen“.
- **Wechselketten:** Ein eingewechselter Spieler darf ein oder zwei Ballwechsel später wieder für einen reinen Bankspieler raus
  (z. B. Kunimi > Tanaka nach 1 > Oikawa nach 2). Die Engine spielt das; jede Einwechslung zählt gegen das Limit von 4.

Regel für Hand-Vergleiche (ohne `gsearch4.js`):
1. Prüfen, ob der eingewechselte Spieler überhaupt Ballkontakte hat (`pvpSeries(...).perA[id].touches`). 0 Kontakte = der Test
   sagt nichts über ihn.
2. Dann dieselbe Variante noch einmal mit `team.opening` auf ihn (`opening` zählt Spikes ab Matchbeginn, `null` = frei) rechnen und
   den besseren Wert nehmen.
3. Bedenken: Das Spiel lässt nur festlegen, wer angespielt wird, nicht ob er punktet.

Ergebnis des Falls (Global, Top-8-Verteidigungen): Oikawa direkt nach Ballwechsel 1 für Kunimi 51,1 %; mit Tanaka dazwischen
47,8 % (ohne Zwang) und 42,8–45,4 % (Tanaka erzwungen angespielt), weil er dann Korai Bälle wegnimmt und Oikawas [Inspired] später kommt.
