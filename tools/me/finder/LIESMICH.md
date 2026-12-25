# Werkstatt der Teamsuche

Die Teamsuche steht auf `#me/for-you` („Bestes Team aus meinen Karten suchen“), direkt unter den Teams aus der Liste (`me/sparen.js`: gemessene Bestteams mit Ersatz, ohne Rechnen sofort da). Findet sie etwas, steht es über der Liste, mit dem Abstand in Prozent. Sie stellt aus den eigenen Karten Teams auf, lässt sie im CC-Simulator spielen und behält das beste. Gerechnet wird auf dem Gerät des Spielers.

| Datei | Aufgabe |
|---|---|
| `me/finder.js`, `finder.css` | Kasten auf der Seite, Worker starten, Ergebnis zeigen und merken |
| `me/finder-worker.js` | ein Rechen-Worker, lädt den Simulator aus `sim/core/` |
| `me/finder-kern.js` | Schätzmodell, Teams verändern, Rennen, fertiges Team bauen (ohne Browser, auch für Tests) |
| `me/finder-modell.js` | gelerntes Paket: Gewichte, Ausrüstung, bekannte Bestteams. Wird hier gebaut, nie von Hand ändern |
| `tools/me/finder/` | die Werkstatt. Läuft nur beim Bauen |
| `me/finder-peak-modell.js` | dasselbe Paket für Peak, siehe „Peak“ |
| `tools/me/finder-test.cjs`, `finder-peak-test.cjs` | Prüfungen, laufen in `tools/smoke/alle.cjs` mit |

## Wie sie sucht

1. Ein Schätzmodell schlägt gute Teams vor. Es ist eine Summe aus Gewichten (Karte, Platz, Paare, Wechsel, Libero, Bank …) und braucht je Team wenige Mikrosekunden.
2. Dazu kommen die bekannten Bestteams, auf die eigenen Karten gebracht.
   Auch das Team, das die Liste gerade zeigt, spielt mit (`ausListe()`): Das Ergebnis ist nie schwächer als sie.
3. Alle Vorschläge spielen im echten Simulator gegeneinander. Wer vorne liegt, spielt mehr, und seine Nachbarn (eine Karte oder ein Platz anders) spielen mit.
4. Die Zahl am Ende kommt nur aus frischen Matches.

## Was muss ich wann tun?

**Meistens nichts.** `.github/workflows/finder.yml` schaut nach jeder Änderung an der CC-Seite nach und baut das Paket neu:

- **Neue Bestteams auf der CC-Seite:** nur die Vorlagen (`node tools/me/finder/vorlagen.cjs`, wenige Minuten).
- **Neue Karte im Simulator:** alles neu (`node tools/me/finder/neu.cjs <ordner>`, gut anderthalb Stunden). Bis dahin lässt die Suche die Karte weg und sagt das auf der Seite.
- **Neue Simulator-Regel:** nichts. Die Punkte rechnet die Suche immer mit dem aktuellen Kern, das Modell schlägt nur vor.
- **Andere Merkmale im Kern (`plan()`):** `neu.cjs` im selben PR laufen lassen, sonst passt das Paket nicht zum Kern und die Suche bricht ab.

`node tools/me/finder/vorlagen.cjs --check` sagt, was nötig ist.

## Das Modell neu bauen

`neu.cjs` macht alle Schritte hintereinander. Der Arbeitsordner liegt außerhalb vom Repo, die Runden sind groß. Einzeln geht es so:

```
O=/tmp/finder
node tools/me/finder/ausruestung.cjs $O                       # 1. Potentials, Memory, Coach je Angreifer und Boss (40 Minuten; nur neue Karten: gl,jp 5801,5802)
node tools/me/finder/teams.cjs $O zufall  gl 50000 1 g0       # 2. Lernteams spielen lassen (200 je Sekunde)
node tools/me/finder/teams.cjs $O zufall  jp 50000 2 j0
node tools/me/finder/teams.cjs $O bekannt gl 80000 3 g1
node tools/me/finder/teams.cjs $O bekannt jp 80000 4 j1
node --max-old-space-size=9000 tools/me/finder/lernen.cjs $O g0,j0,g1,j1      # 3. Modell lernen (5 Minuten)
node tools/me/finder/teams.cjs $O suche   gl 40000 5 g2       #    noch eine Runde mit dem, was die Suche jetzt selbst vorschlägt
node tools/me/finder/teams.cjs $O suche   jp 40000 6 j2
node --max-old-space-size=9000 tools/me/finder/lernen.cjs $O g0,j0,g1,j1,g2,j2
node tools/me/finder/packen.cjs $O                            # 4. me/finder-modell.js schreiben, misst auch die bekannten Bestteams
node tools/me/finder/messen.cjs gl                            # 5. nachmessen, dann mit jp und mit TRICK=1
```

Runden, deren Name mit `j` beginnt, zählen als Japan. `ausruestung.json` hier im Ordner ist die gemessene Ausrüstung aller Angreifer, `neu.cjs` misst nur, was darin fehlt.

## Peak

Für Peak steht derselbe Kasten bei „Dein bestes Peak-Team“ (`HFHMePeakFinder` in `me/finder.js`), mit demselben Kern und einem eigenen Paket `me/finder-peak-modell.js`. Alle Skripte hier verstehen `SPIEL=peak` davor:

```
SPIEL=peak node tools/me/finder/vorlagen.cjs --check      # stimmen Meta-Teams, Gegner und Regeln noch?
SPIEL=peak node tools/me/finder/neu.cjs /tmp/finder-peak   # alles neu, gut eine halbe Stunde
SPIEL=peak node tools/me/finder/messen.cjs gl              # nachmessen: Angriff und Abwehr gegen vier Stufen Gegner
node tools/me/finder-peak-test.cjs                         # Prüfung
```

Was anders ist (`tools/me/finder/peak.cjs`):

- **Seite statt Boss:** `b` ist 0 für Angriff und 1 für Abwehr. Gespielt wird mit der PvP-Klasse aus `peak/index.html`, der Worker schneidet sie dort heraus.
- **Abstand statt Punkte:** Verglichen wird, mit wie vielen Punkten Abstand ein Match endet (−5 bis +5). Ein Sieg zählt dabei wie zwei Punkte mehr (`MASS` im Kern): Mit dem Abstand allein lagen Teams vorne, die hoch gewinnen, aber seltener. Liegt das beste neue Team nur knapp vor dem aus der Liste, bleibt es beim bekannten.
- **Gegner:** bis zu 20 gemessene Teams der Peak-Meta je Region und Seite in vier Stufen, vom schwächsten bis zum stärksten Viertel. Sie sind so ausgebaut wie das Konto: voll oder mit einer Kopie je SP und UR. Für beides misst `vorlagen.cjs` eine eigene Rangliste. In Global zählt nur, wer dort auch auf der Bank erschienen ist: Eine einzige Japan-Karte schaltet das ganze Match auf Japans Werte. Gesucht wird gegen die schwerste Stufe, gegen die das Team aus der Liste noch mithält (`passt()` im Kern), und gegen die darunter. Cheers und Sammlungs-Bonds sind wie auf der Peak-Seite für beide Seiten voll. Bei lauter 0:5 sähe die Suche keinen Unterschied.
- **Hauptangreifer** ist, wen der Coach stärkt. Im Angriff ist er auch der Spieler für „Choose Spiker“, außer Auto ist besser (`f` = 1). Eine Abwehr spielt immer auf Auto und kennt keine Wechsel.
- **Ausrüstung** kommt aus dem stärksten gemessenen Meta-Team mit der Karte, sonst aus dem Potential-Guide für Peak. `ausruestung.cjs` braucht es hier nicht.
- **N-Karten** sind dabei (im Club Contest nicht): Toobetsu, Suzuki und Oritsume stehen in Meta-Teams, die übrigen setzt die Liste als Ersatz ein.
- **Bremse beim Lernen 100 statt 4:** Ein einzelnes Match streut um gut 3 Punkte.

## Was sie bringt (24.12.2026)

Fünf Zufallskonten gegen alle vier Boss-Typen, 3.000 Matches je Suche, danach 400 frische Matches für das Team aus der Liste. Beide spielen mit denselben Skill-Stufen:

| Global | gegenüber der Liste |
|---|---|
| alle Karten, voll ausgebaut | −1,4 bis +1,7 % (gleich, im Rahmen der Streuung) |
| Konto 3, 8, 21, 34, 47 | +16 bis +118 %, im Mittel rund +68 % |

Der Grund: Die Liste geht von voll ausgebauten Karten aus und tauscht nur, wer fehlt. Mit einer Kopie je SP lohnt sich oft ein anderer Hauptangreifer. Nachmessen: `TRICK=1 node tools/me/finder/messen.cjs gl 3000`.

**Peak (25.12.2026, Simulator 4.63.327):** dieselben fünf Konten in Global, 5.000 Matches je Suche, danach 400 frische Matches je Stufe. Siegquote über alle vier Stufen Gegner:

| Global | Team aus der Liste | Suche |
|---|---|---|
| Angriff und Abwehr der fünf Konten (zehn Paare) | 45 % | 63 % |
| alle Karten, voll ausgebaut | 72 % | 72 % |

In neun von zehn Fällen fand die Suche ein stärkeres Team, einmal ein gleich starkes. Eine Suche dauert mit vier Workern 20 bis 30 Sekunden. Nachmessen: `SPIEL=peak node tools/me/finder/messen.cjs gl`.

## Welche neue Karte bringt am meisten? (25.12.2026)

`neukarten()` im Kern: Jede SP und UR, die fehlt, kommt mit einer Kopie dazu.

1. Schnelles Rennen über alle Karten: Das Modell baut je Karte bis zu einem Dutzend Teams, sie spielen wenige Matches.
2. Für die vorderen zehn läuft eine kurze ganze Suche, für die besten vier danach eine gründlichere (`stufen`). In der zweiten Runde kennt jede Suche auch die Teams der anderen, mit eigenen Karten gefüllt.
3. Dieselbe Suche läuft auch ohne neue Karte. Damit wird verglichen, sonst sähe jede Karte gut aus, nur weil noch einmal gesucht wurde.

Nie nur die Karte ins fertige Team tauschen: Mit dem ersten schnellen Rennen allein stand Shirabu BB bei 13 %, mit eigenem Team sind es über 20 %.

Gemessen gegen eine lange Suche je Karte (2.000 Matches für jede einzelne, `NEU=wahr`), Global, eine Kopie:

| Konto, Boss | Seite (rund 16.000 Matches, vier Worker: 45 Sekunden) | lange Suche |
|---|---|---|
| 34, Power | Aone AS +32 %, Shirabu BB +21 %, Oikawa ScF +17 % | Shirabu BB +28 %, Oikawa ScF +27 %, Hirugami WS +22 %, Aone AS +14 % |
| 21, Power | Shirabu BB +25 %, Hirugami WS +24 %, Hirugami +20 %, Futakuchi AS +16 % | Shirabu BB +30 %, Hirugami WS +26 %, Hirugami +24 %, Kuroo FF +15 %, Futakuchi AS +14 % |
| 8, Quick | Oikawa ScF +11 %, Futakuchi AS +3 % | Oikawa ScF +8 %, Osamu WB +3 %, Futakuchi AS +2 % |

Beide finden nicht immer das beste Team, aber was dasteht, ist mit frischen Matches gespielt. Die Zahl heißt also: So viel bringt die Karte mindestens.

## Fallen

- **Lernteams mit fast besten Teams mischen.** Nur mit Zufallsteams kennt das Modell die Spitze nicht: Beste 10 % mit Streuung 0,30 statt 0,18.
- **Aufschlag-Trick:** Wer den ersten Ballwechsel abgibt, dreht sein Team um einen Platz. Der Hauptangreifer steht darum bei Bestteams mit Trick auf Platz 2, ohne Trick auf Platz 1. `drehe()` im Kern stellt um. Ein Team mit Trick einfach ohne ihn zu spielen, kostet 22 bis 27 %.
- **Block-Führung:** `BLOCK` im Kern nennt, wer führt, wenn er dabei ist (Kuroo FF, Aone AS). Sonst bleibt sie leer, dann führt der höhere Block. Früher führte der erste Mittelblocker vorne: Das beste Team gegen Quick verlor so 11 %, mit Hirugami WS in Japan waren es bis 37 %.
- **Unberührte Karten:** „Meine Karten“ legt jede Karte im Simulator voll ausgebaut an. Das sind keine Angaben des Spielers (`rosterSk()` in `me/sparen.js`), auch nicht bei R-Karten mit 2/2/2/3.
- **Doppelter Wechsel auf einem Platz** (`z`) und **Punktmacher** (`f`, nur Tanaka und Daichi) kommen in jedem fünften Bestteam aus Japan vor. Ohne sie lag die Suche dort bis 45 % zurück.
- **Memorys von SP-Karten** gibt es erst mit der Karte. `memDa()` prüft das je Region.
- **Karten, die nur von der Bank helfen** (`BANK` in `labor.cjs`), sind gemessen: gleiche Startwerte mit und ohne die Karte auf der Bank. Bei neuen Karten nachprüfen.
- Das Paket passt nur zum Kern, mit dem es gebaut wurde. Ändert sich `plan()` oder die Form der Vorlagen, muss `packen.cjs` laufen.
