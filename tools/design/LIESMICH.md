# Gemeinsames Aussehen von Hub, HFH Client und Android-App

Stand 24.12.2026. Alle drei Produkte nehmen dieselben Werte aus **`hub/tokens.json`**. Die Muster aller Bausteine stehen auf **`/design/`** (nicht verlinkt, nicht in Suchmaschinen).

## Werte ändern

1. `hub/tokens.json` ändern (nur dort).
2. `node tools/design/build.cjs` schreibt den Block in `hub/theme.css` und die Fassungen in `tools/design/out/`:
   - `hfh_tokens.py` für den Client (Konstanten und `rgba()` für Qt-Stylesheets)
   - `HfhTokens.java` und `hfh_colors.xml` für die App
3. `node tools/design/test.cjs` prüft: Dateien aktuell, Schrift überall gut lesbar (Kontrast mindestens 4,5 zu 1), keine unbekannten Namen.
4. Ändern sich die Farben sichtbar, die Vorschaubilder für Discord und Google neu malen (zusammen etwa 5 Minuten):
   - `node tools/seiten/bilder.cjs` (`img/og`, merkt an der Prüfsumme selbst, was neu muss) und `node tools/pot/mem/shots.cjs` (`img/build`)
   - `BILDER=1 node tools/share/make.cjs . http://localhost:<Port>` (`img/share`, braucht einen laufenden Server mit diesem Stand). Trägt am Ende die Prüfsummen in die Adressen ein (`tools/share/bild.cjs`), damit Discord nicht die alten Bilder behält
   - danach `node tools/seiten/build.cjs`

## Was welche Farbe heißt

| Name | Aufgabe |
|---|---|
| `main` Orange | **Die eine Hauptaktion** auf dem Bildschirm. Genau ein Knopf, schräg, kursiv. Nie für „ausgewählt“. |
| `sel` Türkis | Ausgewählt, Links, Fokus, kleine Überzeilen. Nie für die Hauptaktion. |
| `go` Grün | Nur Start: „Spielen“, „Spiel starten“. Nicht für „Speichern“ oder „Laden“. |
| `good` / `warn` / `bad` | besser oder erledigt / läuft bald ab / schlechter, Fehler, Löschen |
| `cc` / `peak` | kleine Marken für Club Contest und Peak. Beides steht immer getrennt. |
| `r-sp` … `r-n` | Seltenheit, aus den runden Hintergründen im Spiel gemessen |
| `bg` < `bar` < `card` < `card-hi` < `up` | Ebenen von hinten nach vorn. Eine Karte liegt nie auf einer Fläche derselben Stufe. |
| `line` / `line-hi` | Rahmen und Trennlinien / Rahmen von Feldern und Knöpfen, die ruhigen Balken |

**Flächen seit 24.12.2026 wie im HFH Client** (Entscheidung von Emder, vorher Petrol): fast schwarz mit einem Hauch Violett (`#0d0d12` bis `#2c2c48`), im hellen Aussehen neutrales Hellgrau. Farbe tragen nur Orange, Türkis, Grün, die Seltenheiten und die Bilder aus dem Spiel. Flächen haben keinen farbigen Schein und keinen Verlauf. Das Hallenbild hinter CC, Peak und Wiki liegt ohne eigene Farbe darunter (`background-blend-mode: luminosity`), sonst schimmert der Holzboden braun durch. Neue Farben immer als `var(--h-…)` schreiben, nicht als Zahl.

## Regeln

1. **Pro Bildschirm eine Hauptaktion.** Alles andere ist ein ruhiger Knopf oder nur Schrift.
2. **Wichtiges groß, Details auf Klick.** Zuerst die Antwort (Zahl, Team, Datum), dann der Grund, dann alles Weitere.
3. **Überschriften** in Libre Franklin 800 kursiv. Seitentitel in Großbuchstaben mit den drei Schrägstrichen dahinter, Abschnitte mit einem orangen Schrägstrich davor (wie die Überschriften im Spiel). Das ist das Erkennungszeichen der drei Produkte.
4. **Abstände** nur 4, 8, 12, 16, 24, 32, 48. Ecken nur 6 (Marken), 8 (Knöpfe, Felder), 12 (Karten), 16 (Fenster), rund.
5. **Leer, lädt, Fehler** sehen überall gleich aus und sagen immer drei Dinge: was los ist, was jetzt zu tun ist, und ein Knopf dafür. Nie eine leere Fläche, nie nur eine Fehlernummer. Bei Fehlern dazu, was sicher ist („Deine Eingaben sind noch da“).
6. **Zahlen** mit gleich breiten Ziffern (`tabular-nums`), Änderungen mit Vorzeichen und Farbe **und** Pfeil oder Wort, damit sie auch ohne Farbe verständlich sind.
7. **Am Handy** ist alles Klickbare mindestens 44 hoch.
8. Emojis in der Hub-Leiste, runde Porträts wie im Spiel und Memories auf den Karten bleiben.
9. **Leisten:** Bereiche mit Zeichen und Wort, Seiten nur als Wort. Der gewählte Eintrag hat eine türkise Linie darunter, keine gefüllte Fläche. Runde Marken (`.h-chip`) sind nur Filter, die Umschalter `.h-seg` nur für zwei bis vier Ansichten derselben Seite (CC | Peak, Global | Japan).

10. **Jede Schrift ist gut zu lesen:** mindestens 4,5 zu 1, große 3 zu 1, dunkel wie hell. `node tools/design/lesbar-test.cjs` misst das an den echten Pixeln. Was gesperrt, vorbei oder nicht im Besitz ist, wird über das **Bild** blasser oder über die Farbe `dim`, nie über `opacity` an einem Kasten mit Text darin.

## Das helle Aussehen

Die Hülle hat eigene helle Farben (`light` in `hub/tokens.json`). Die Seiten im Rahmen färbt der Browser als Ganzes um (`filter: invert(1) hue-rotate(180deg)` auf `<html>`), dafür rechnet `build.cjs` die hellen Farben einmal zurück: Aus `var(--h-…)` wird so in den Seiten genau das, was die Hülle zeigt.

- Wer eine Farbe als Zahl schreibt, bekommt im Hellen ihr Gegenteil. Darum immer `var(--h-…)`.
- Was seine echten Farben behalten soll (Spielfeld, weiße Spiel-Fenster, Karten, Noten, Event-Kacheln, die orange Hauptaktion), steht in `hub/theme.css` im Abschnitt „Hell“ in einer der Listen mit `filter: var(--h-echt)`. Liegen Bilder darin, gehört es auch in die Liste „nicht noch einmal umkehren“ (`--h-echt: none` für alles darin).
- Läuft ein Match (`body.playing`), wird gar nichts umgekehrt. Ein `<dialog>` liegt über der Seite und kehrt sich selbst um.
- Eigene `filter` an Bildern oder Hauptknöpfen (Leuchten, heller beim Drüberfahren) nehmen im Hellen die echte Farbe weg: `filter: var(--h-echt, none)` schreiben. `lesbar-test.cjs` meldet Bilder, die verkehrt herum dastehen.
- Halb durchsichtige Farben mischen sich dort mit Weiß statt mit Dunkel: Kästen mit eigener Farbe brauchen eine feste Farbe darunter.

## Seitenkopf im Hub (`hub/pagehead.js`)

Jede Seite im Rahmen beginnt gleich: Name mit Schrägstrichen, ein Satz, rechts „Stimmt nicht?“ (`hub/wrong-knopf.js`, am Handy am Ende der Seite), „So geht's“ (Kurzhilfe aus `guide/guide.js`, sonst das Erklärvideo) und die Schalter der Seite. Name und Satz kommen aus der Seitenliste `R` in `hub/shell.js`, eine neue Seite braucht dafür nichts Eigenes. Die Kurzhilfe ist immer zu, bis jemand sie öffnet. Übersichtsseiten haben eine Hauptkachel (`LEAD` in `hub/shell.js`), CC und Peak gleich aufgebaut. Test: `node tools/hub/seitenkopf-test.cjs`.

## Bausteine im Hub (`hub/theme.css`)

`.h-title` `.h-lead` `.h-head` `.h-h2` `.h-over` · `.h-btn` (`.main` `.go` `.quiet` `.bad`, `.s` `.l`, `aria-busy`) `.h-btns` · `.h-card` (`.on` `.top`) `.h-ct` `.h-cp` `.h-grid` · `.h-chip` `.h-chips` · `.h-seg` · `.h-tag` (`.cc` `.peak` `.good` `.warn` `.bad` `.sp` … `.n`) · `.h-num` `.h-up` `.h-down` `.h-meter` `.h-rows` `.h-in` · `.h-state` (`.err` `.load`) `.h-skel`

Die alten Namen (`--accent`, `--surface`, `--surface-2`, `--line`, `--ink`, `--ink-2`, `--ink-3`, `--bg`) gelten weiter.
