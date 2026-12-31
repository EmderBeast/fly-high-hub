# Testliste und Belohnungen ("Help test the simulator")

Spieler mit dem HFH Client spielen Matches, der Client schickt sie anonym an `/api/client/simdata`. Hier wird daraus
eine Liste: was ist je Spielserver schon in echten Matches gesehen worden, was noch nicht, und wer hat es belegt.

| Datei | Aufgabe |
|---|---|
| `build.cjs` | baut `client/tests/list.json` aus `wiki/lib/hfh-data.js`, `herkunft.js`, `release.js` (nur SSR/UR/SP, Punkte, Server, Rollen-Stufen). Läuft auch als Action `tests-list.yml`. |
| `guide.cjs` | baut (mit `build.cjs`) `client/tests/guide.json` für die Handy-App: Karten mit Position, Skill-, Bond- und Memory-Texte je Test (englisch und deutsch) und was ein Test außer der Karte braucht (`WHEN`, gleich wie `CONDITIONS` im HFH Client). |
| `wichtig.cjs` | misst, wie viel die besten Teams (CC, Peak) verlieren, wenn ein noch nicht belegter Effekt fehlt; schreibt `wichtig.json`. `build.cjs` setzt die 30 größten nach oben (60 bis 100 Punkte, `imp`, "TOP −x%" vor dem Namen). Nach neuen Bestteams oder einem neuen Simulator-Stand neu laufen lassen (ca. 12 Minuten auf 4 Kernen). `wichtig-teams.json`: zusätzliche CC-Teams, die noch nicht auf der CC-Seite stehen. |
| `client/tests/scan.cjs` | (liegt bei der Seite, damit der Bot sie laden kann) liest ein hochgeladenes Match (.jsonl, anonymisiert) und nennt die Schlüssel, die darin gewirkt haben (`c5501:S3`, `c5501:S3:bench`, `b1001`, `m221110`). Der Discord-Bot holt sich diese Datei. |
| `base.json` | Grundstock: in wie vielen von Emders eigenen Matches jeder Schlüssel gesehen wurde, getrennt `[Global, Japan]`. Nur Zählungen. Erzeugt auf dem PC, siehe "Grundstock neu zählen". |
| `idmap.json` | Skill- und Buff-Nummern, deren Teil (S1-S4, R2, R4) nicht dem Ziffernmuster folgt, laut Spieltabellen. Steht wortgleich in `scan.cjs` (der Bot lädt nur diese eine Datei); der Test vergleicht beide. |
| `basis/` | Skripte für den PC: `basis.cjs` (jedes Match einer Mitschnitt-Datei durch `scan.cjs`), `agg.py` (zusammenzählen, Server je Match aus dem Bestand), `idmap.py` (Zuordnung aus den Spieltabellen). |
| `fake.cjs` | baut künstliche Matches für Tests. Echte Mitschnitte gehören nie ins Repo (die Seite ist öffentlich). |
| `test.mjs` | Tests für Liste, Prüfer und Dienst: `node tools/tests/test.mjs` |
| `zug-test.mjs` | ein Match wird in einem Zug fertig: Ausfall an jeder Stelle, 40 Freigaben auf einmal, Aufrufe zugleich. `node --no-warnings tools/tests/zug-test.mjs` |
| `lesen-test.mjs` | gerechnet wird nur nach einer Änderung, sonst liest ein Abruf ein paar Zeilen, und jede Instanz sagt trotzdem immer den neuesten Stand. Wer Zählung, Belege, Punkte oder Gesamtstand ändert, nimmt dafür `change()` aus `functions/api/client/tests.js`. `node --no-warnings tools/tests/lesen-test.mjs` |

Dienst: `functions/api/client/tests.js` (Liste, Zählung, eigener Stand, Melden) und `functions/api/bot/tests.js`
(Warteschlange, Ergebnis, Auskunft, Rangliste, Vergabe von Hand; nur für den Bot).

## Ablauf

1. Client schickt das Match anonym (`/api/client/simdata`, wie bisher, ohne Konto).
2. Wer "Join the rewards" eingeschaltet hat, meldet danach mit seinem Client-Token: "dieses Match (Hash) ist von mir"
   (`POST /api/client/tests {op:"claim", mh, kind, srv}`). Ohne Upload gibt es nichts zu melden (`no_upload`).
3. Der Bot holt offene Uploads (`/api/bot/tests?op=queue`), prüft sie mit `scan.cjs` und meldet die Schlüssel
   (`op:"result"`). Der Hub schreibt gut und sagt dem Bot, wer was bekommen hat.
   Seit 20.12.2026 zählt das noch nicht: die Belege warten in `st_proofs`, bis geprüft ist, ob das Match den Test wirklich
   belegt (`op:"decide"`, passt / passt nicht). Vorher keine Punkte, kein "bestätigt", kein Beitrag in Discord.
   Alte Punkte und Zählungen bleiben. Zurück zur alten Regel: Umgebungsvariable `TESTS_VERIFY=0` (wartende Belege
   bleiben dann liegen, bis sie mit `decide` entschieden sind).
4. Der Client meldet beim Start seinen Stand (`op:"status"`: Mitschnitt an/aus, Senden an/aus, Belohnungen an/aus),
   damit der Bot sagen kann, warum es keine Belohnung gab.

## Regeln

- N, R und SR stehen nicht in der Liste und geben nichts. Bonds zählen, wenn mindestens eine SSR/UR/SP-Karte dabei ist.
- Ein Eintrag ist nach `need` (3) Matches auf dem Server bestätigt. Erster Beleg volle Punkte, weitere halbe, danach nichts.
- Je Konto, Server und Eintrag nur einmal. Emders eigene Mitschnitte zählen als Grundstock (`base`, aus `base.json`).
- "Von der Bank": die Karte sitzt bei einem Spieler auf einem Bankplatz (7-12) und stand im ganzen Match nie auf dem Feld
  (auch nicht später eingewechselt, kein Ballkontakt). Ein Libero oder Startspieler, der noch nicht im Bild war, ist keine
  Bank. Bank-Belege zählen nur in Matches mit mindestens 10 Ballkontakten (abgebrochene und übersprungene Matches sagen
  zu wenig). Seit 17.12.2026 außerdem:
  - Steht dieselbe Karte irgendwo auf dem Feld, auch beim Gegner und auch als Computer-Fassung (Nummer 50000 + Karte,
    gleiche Skill- und Buff-Nummern), gibt es keinen Bank-Beleg: die Effekte kommen dann von dort.
  - Das Ereignis muss auf der Seite wirken, auf der die Karte sitzt. Auf der anderen Seite zählt nur ein Buff (eine
    Schwächung des Gegners) und nur gegen echte Spieler, weil Computer-Gegner auch Skills fremder Karten benutzen.
  - Grund: von 108 Bank-Schlüsseln in Emders Mitschnitten waren 28 Fehltreffer (24 durch Computer-Gegner mit derselben
    Karte, 3 durch eine spätere Einwechslung, 1 durch einen fremden Skill beim Computer-Gegner).
- Fehlgeschlagene Skills (`failed_skill_infos`: Abklingzeit, Bedingung nicht erfüllt) und die Abklingzeiten-Liste zählen nicht.
- Skill- und Buff-Nummern sind getrennte Nummernkreise. Welcher Teil einer Karte eine Nummer ist, sagt zuerst `idmap.json`
  (Spieltabellen), sonst das Ziffernmuster.
- Punkte von Hand vergibt nur Emder über den Bot (`op:"grant"`, auch negativ zum Zurücknehmen).
- Punkte gibt es seit 19.12.2026 nur für das eigene Team (`own` vom Prüfer; wer aufnimmt, ist immer Heim). Ein Beleg vom Gegner
  bestätigt den Test weiter für die Liste, der Grund heißt dann `not_yours`. Bei einer Wiederholung ist die Seite nicht sicher:
  keine Punkte. Seit 22.12.2026 gehören im Freundschaftsspiel (pvp 21) auch die Belege des Freundes zu `own`, wenn seine Karte
  auf dem Feld stand; Wechsel- und Bank-Tests (`:bench`, `:out`, `:lib`) nur mit eigener Karte. Die Prüfung gilt genauso. Schon vergebene Punkte bleiben. Meldet ein älterer Bot kein `own`, gilt die alte Regel.
- "Bleibt der Effekt nach dem Wechsel?" (22.12.2026, Emders Auftrag): jeder dauerhafte Effekt an andere (Karten-Teil oder Bond,
  `lasting.json` aus den Global-Spieltabellen) hat einen Test `:out` (ausgewechselt) und `:lib` (Libero-Wechsel). Ein Match belegt
  ihn, wenn das Spiel den Buff beim Wechsel wegnimmt (count 0 vor der ersten Ballberührung) oder ihn trotz Weiterspielen nicht
  wegnimmt. Bei Karten nur, wenn der Skill ausgelöst hat, während die Karte auf dem Feld stand (ein Libero-Tausch davor sagt
  nichts). Beides zählt; geht ein Teil und bleibt ein anderer, zählt nichts (liest ein Mensch). Liste ändern: `lasting.json`,
  dann `node tools/tests/lasting.cjs`, dieselbe Datei liegt als `server/testdata/lasting.json` beim Prüfer (`server/after_sub.py`).
  Grundstock dafür: `python after_sub.py --states` auf dem PC.
  Karten auf der Libero-Position haben kein `:out`: Ein Libero kommt und geht nur über „Switch Libero“. `scan.cjs` wertet den
  Libero-Platz (6) darum nie als ausgewechselt, auch wenn er bis zum Schluss draußen bleibt (31.12.2026).
- Ein Ultimate, das nur bereit wird oder verfällt (`ultimate_skills`, `deactived_ultimate_skills`), ist kein Beleg.
- Server ohne Kennung (`srv` leer) geben keine Punkte (`no_server`); Private Server haben nie eine Kennung.

## Grundstock neu zählen (PC)

Die Zahlen aus `wiki/lib/herkunft.js` taugen nicht als Grundstock: dort gibt es keine Bank-Belege, fehlgeschlagene Skills
zählen mit, und die alten `hfa_*`-Aufnahmen gelten als Japan, obwohl 18 von 20 vom Global-Konto stammen (17.12.2026:
Kunimi SP Resonanz 2 von der Bank stand als ungetestet in der Liste, obwohl sie in 260 Global-Matches wirkt).
Deshalb läuft derselbe Prüfer wie beim Bot über alle Mitschnitte auf dem PC:

1. Je Mitschnitt-Datei (`decoded/*match_msgs.json`, `captures/garena_relay/*.jsonl`, `captures/peakodds/*.jsonl`):
   `node basis.cjs out/<datei>.out <datei>` (ein Lauf je Datei, große Dateien brauchen ein paar Minuten).
2. `python3 agg.py` zählt je Schlüssel die Matches, getrennt nach Server (aus `mitschnitt-bestand/bestand.json`:
   Japan sind nur `hfa_ch1911` und `hfa_runs4`), ohne Wiedergaben und ohne Matches ohne Frames. Ergebnis `base.json`.
3. `k` und `matches` nach `tools/tests/base.json` übernehmen, `node tools/tests/build.cjs`, `node tools/tests/test.mjs`.

Nach neuen Karten oder einem Tabellen-Update: `PYTHONPATH=. python3 idmap.py idmap.json` aus `game-capture-setup/server`,
Ergebnis nach `tools/tests/idmap.json` und zwischen `IDMAP-ANFANG`/`IDMAP-ENDE` in `client/tests/scan.cjs`.
Stand 17.12.2026: 306 Matches (276 Global, 30 Japan), 757 Schlüssel, davon 80 von der Bank.
