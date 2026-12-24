# Werkstatt der Teamsuche

Die Teamsuche steht auf `#me/for-you` („Bestes Team aus meinen Karten suchen“). Sie stellt aus den eigenen Karten Teams auf, lässt sie im CC-Simulator spielen und behält das beste. Gerechnet wird auf dem Gerät des Spielers.

| Datei | Aufgabe |
|---|---|
| `me/finder.js`, `finder.css` | Kasten auf der Seite, Worker starten, Ergebnis zeigen und merken |
| `me/finder-worker.js` | ein Rechen-Worker, lädt den Simulator aus `sim/core/` |
| `me/finder-kern.js` | Schätzmodell, Teams verändern, Rennen, fertiges Team bauen (ohne Browser, auch für Tests) |
| `me/finder-modell.js` | gelerntes Paket: Gewichte, Ausrüstung, bekannte Bestteams. Wird hier gebaut, nie von Hand ändern |
| `tools/me/finder/` | die Werkstatt. Läuft nur beim Bauen |
| `tools/me/finder-test.cjs` | Prüfung, läuft in `tools/smoke/alle.cjs` mit |

## Wie sie sucht

1. Ein Schätzmodell schlägt gute Teams vor. Es ist eine Summe aus Gewichten (Karte, Platz, Paare, Wechsel, Libero, Bank …) und braucht je Team wenige Mikrosekunden.
2. Dazu kommen die bekannten Bestteams, auf die eigenen Karten gebracht.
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

## Fallen

- **Lernteams mit fast besten Teams mischen.** Nur mit Zufallsteams kennt das Modell die Spitze nicht: Beste 10 % mit Streuung 0,30 statt 0,18.
- **Aufschlag-Trick:** Wer den ersten Ballwechsel abgibt, dreht sein Team um einen Platz. Der Hauptangreifer steht darum bei Bestteams mit Trick auf Platz 2, ohne Trick auf Platz 1. `drehe()` im Kern stellt um. Ein Team mit Trick einfach ohne ihn zu spielen, kostet 22 bis 27 %.
- **Doppelter Wechsel auf einem Platz** (`z`) und **Punktmacher** (`f`, nur Tanaka und Daichi) kommen in jedem fünften Bestteam aus Japan vor. Ohne sie lag die Suche dort bis 45 % zurück.
- **Memorys von SP-Karten** gibt es erst mit der Karte. `memDa()` prüft das je Region.
- **Karten, die nur von der Bank helfen** (`BANK` in `labor.cjs`), sind gemessen: gleiche Startwerte mit und ohne die Karte auf der Bank. Bei neuen Karten nachprüfen.
- Das Paket passt nur zum Kern, mit dem es gebaut wurde. Ändert sich `plan()` oder die Form der Vorlagen, muss `packen.cjs` laufen.
