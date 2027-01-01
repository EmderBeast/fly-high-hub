# Ein Simulator für alle Stellen

Seit 22.12.2026 hat der Rechenkern (Motor, Karten-Kits, Memories, Bonds, Cheers, Spieldaten) **eine Quelle**:
das Simulator-Repo `hfh-cc-simulator` (`src/` und `data/hfh_data.json`). Dieser Hub trägt davon einen unveränderten
Abzug in `sim/core/` (mit Prüfsummen in `sim/core/manifest.json`). Alles andere wird daraus gefüllt.

| Stelle | Datei | kommt aus dem Kern |
|---|---|---|
| CC-Simulator | `cc/index.html` (Abschnitte `// ---- datei.js`, Datenblock `hfh-data`) | ja |
| Peak | `peak/index.html` (Abschnitte `/* datei.js */`), Spieldaten in `peak/data/raw.<Prüfsumme>.js` | ja, bis auf `cheers.js` (den Grund zeigt `--status`) |
| Wiki Team Builder | `wiki/lib/engine.js` (Abschnitte `// ---- datei.js`) | ja, seit 22.12.2026 (vorher Stand Ende November). Ohne die Liste „Was ist neu“ |
| Match Guess | `tools/matchguess/mg.cjs` | ja, seit 22.12.2026: liest bei jedem Lauf die Peak-Seite, keine eigene Kopie mehr (vorher Stand 28.11.) |
| Discord-Bot, HFH Client | holen `sim/core/` (Manifest) von der Seite | eigener Schritt |

## Eine Sim-Korrektur einbauen (immer dieser Weg)

1. Im Simulator-Repo `src/` ändern, `node test/all.js` muss „all ok“ sagen, PR dort.
2. Hier im Hub: `node tools/sim/sync.cjs --from <Pfad zum Simulator-Repo>`. Das holt den Kern nach `sim/core/` und trägt
   ihn in alle Stellen ein. Nichts davon von Hand ändern. Versionsnummer und die Liste „Was ist neu“ (`src/changelog.js`
   im Simulator-Repo) reisen mit: CC-Seite und Peak-Seite bekommen die neue `HFH.VERSION`, die Liste landet in
   `cc/data/changelog.<hash>.js`. Den Eintrag also im Simulator-Repo schreiben, nicht hier.
   Bei einer neuen Version baut der Befehl auch die abgeleiteten Dateien neu (`tools/discord/build.cjs`,
   `tools/wissen/build.cjs`), weil die Versionsnummer dort mit drinsteht.
   Danach teilt er die CC-Seite neu (`python3 tools/cc-schlank.py`): Was davon erst bei Bedarf lädt, hängt auch an den
   Namen im Kern. Die geänderten Dateien in `cc/data/` mit einchecken.
3. `node tools/sim/stand-test.cjs`. Der Test spielt festgehaltene Matches nach (CC-Bestteams, Peak-Meta, Zufallsteams
   aus allen Karten). Er schlägt fehl, sobald sich ein Ergebnis ändert.
   - Sollte sich nichts ändern (Umbau, schneller machen): Fehler suchen.
   - Soll sich etwas ändern (Korrektur mit Emders Ja): `node tools/sim/stand-test.cjs --update` und im PR sagen, was sich ändert.
4. Stimmen die gespeicherten Zahlen noch? Bestteams, Peak-Meta, Tierlisten und „Bald in Global“ sind mit einer bestimmten
   Fassung gemessen (`HFH.BEST_AVG.ver`, `resEngine` in `peak/peak-meta-cal.js` …). Ändern neue Regeln sie spürbar und wird
   nicht gleich neu gemessen, dann `RULES` in `hub/genau.js` auf die neue Fassung setzen. An jeder dieser Stellen steht ab da
   „Gemessen mit Simulator …, vor den neuen Regeln“: in CC, Peak, den Discord-Beiträgen und im Wissen des Bots.
   - Dazu die acht Bestteams mit alten und neuen Regeln in denselben Matches rechnen (200 reichen, bei Änderungen unter 3 % besser 1.000) und die Prozente in
     `HFH.BEST_AVG.now` in `cc/index.html` eintragen. Sie stehen dann neben den Scores, und die Sätze `oldCc` und `oldPeak`
     in `hub/genau.js` nennen dieselben Zahlen.
   - Regeln, die nur im Club Contest gelten (`HFH.PEAK_RULES_OFF`), erhöhen nur `RULES`. Für Peak gilt `RULES_PK` in derselben Datei.
   - Nach einer neuen Messung geht der Hinweis von selbst weg. `node tools/hub/altstand-test.cjs` prüft beides.
   - Ein neuer Schalter bekommt eine Zeile auf der Regeln-Seite des CC-Simulators, auf Deutsch und auf Englisch.
5. PR im Hub. Die Prüfung `node tools/sim/sync.cjs --check` läuft bei jedem PR mit und wird rot, wenn eine Stelle vom
   Kern abweicht (zum Beispiel weil jemand nur `cc/index.html` geändert hat).

## Regeln

- **Nie** den Motor direkt in `cc/index.html`, `peak/index.html`, `wiki/lib/engine.js` ändern.
  Der Prüfer meldet das, und der nächste Lauf von `sync.cjs` würde es überschreiben.
- `wiki/lib/werte.js` ist ein kleiner Auszug aus `wiki/lib/engine.js` (den ganzen Motor lädt das Wiki erst für die
  Team-Wertung). `sync.cjs` baut ihn beim Eintragen mit (`node tools/wiki/leicht.cjs`), auch er wird nie von Hand geändert.
- Alles außerhalb der Kern-Abschnitte (Oberfläche, Nur-Hub-Stellen, Texte, Bestteams) fasst `sync.cjs` nicht an.
- Peak-Regeln: `HFH.PEAK_RULES_OFF` im Peak-Match-Skript von `peak/index.html` nennt Regeln des Kerns, die in Peak aus
  bleiben. Seit 31.12.2026 stehen dort die 25 Regeln von 4.63.336, seit 01.01.2027 auch die 31 von 4.63.337, die zwei von 4.63.338, die 17 von 4.63.339 und die drei von 4.63.340: Emder hat sie nur für den Club Contest eingeschaltet. Eine Regel
  eintragen oder streichen heißt: Peak rechnet anders (Meta und Tierliste neu). Nur mit Emders Ja.
- „Angehalten“ (`pin` in `sync.cjs`): So kann eine Stelle bewusst auf einem alten Stand bleiben, bis ihre Umstellung gemessen
  und entschieden ist. Zurzeit ist keine Stelle angehalten.

## Befehle

```
node tools/sim/sync.cjs --status     Übersicht: welche Stelle ist gleich dem Kern, welche hat Ausnahmen
node tools/sim/sync.cjs --check      wie oben, Exit 1 bei Abweichung (läuft im Smoke-Test)
node tools/sim/sync.cjs --write      Kern aus sim/core/ noch einmal überall eintragen
node tools/sim/sync.cjs --from DIR   Kern aus dem Simulator-Repo holen und überall eintragen
node tools/sim/stand-test.cjs        rechnen CC und Peak noch wie festgehalten?
```
