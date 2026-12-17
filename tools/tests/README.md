# Testliste und Belohnungen ("Help test the simulator")

Spieler mit dem HFH Client spielen Matches, der Client schickt sie anonym an `/api/client/simdata`. Hier wird daraus
eine Liste: was ist je Spielserver schon in echten Matches gesehen worden, was noch nicht, und wer hat es belegt.

| Datei | Aufgabe |
|---|---|
| `build.cjs` | baut `client/tests/list.json` aus `wiki/lib/hfh-data.js`, `herkunft.js`, `release.js` (nur SSR/UR/SP, Punkte, Server, Rollen-Stufen). Läuft auch als Action `tests-list.yml`. |
| `client/tests/scan.cjs` | (liegt bei der Seite, damit der Bot sie laden kann) liest ein hochgeladenes Match (.jsonl, anonymisiert) und nennt die Schlüssel, die darin gewirkt haben (`c5501:S3`, `c5501:S3:bench`, `b1001`, `m221110`). Der Discord-Bot holt sich diese Datei. |
| `fake.cjs` | baut künstliche Matches für Tests. Echte Mitschnitte gehören nie ins Repo (die Seite ist öffentlich). |
| `test.mjs` | Tests für Liste, Prüfer und Dienst: `node tools/tests/test.mjs` |

Dienst: `functions/api/client/tests.js` (Liste, Zählung, eigener Stand, Melden) und `functions/api/bot/tests.js`
(Warteschlange, Ergebnis, Auskunft, Rangliste, Vergabe von Hand; nur für den Bot).

## Ablauf

1. Client schickt das Match anonym (`/api/client/simdata`, wie bisher, ohne Konto).
2. Wer "Join the rewards" eingeschaltet hat, meldet danach mit seinem Client-Token: "dieses Match (Hash) ist von mir"
   (`POST /api/client/tests {op:"claim", mh, kind, srv}`). Ohne Upload gibt es nichts zu melden (`no_upload`).
3. Der Bot holt offene Uploads (`/api/bot/tests?op=queue`), prüft sie mit `scan.cjs` und meldet die Schlüssel
   (`op:"result"`). Der Hub schreibt gut und sagt dem Bot, wer was bekommen hat.
4. Der Client meldet beim Start seinen Stand (`op:"status"`: Mitschnitt an/aus, Senden an/aus, Belohnungen an/aus),
   damit der Bot sagen kann, warum es keine Belohnung gab.

## Regeln

- N, R und SR stehen nicht in der Liste und geben nichts. Bonds zählen, wenn mindestens eine SSR/UR/SP-Karte dabei ist.
- Ein Eintrag ist nach `need` (3) Matches auf dem Server bestätigt. Erster Beleg volle Punkte, weitere halbe, danach nichts.
- Je Konto, Server und Eintrag nur einmal. Emders eigene Mitschnitte (Herkunft-Zahlen) zählen als Grundstock (`base`).
- "Von der Bank": die Karte stand bis zu dem Moment nie auf dem Feld (auch nicht eingewechselt).
- Punkte von Hand vergibt nur Emder über den Bot (`op:"grant"`, auch negativ zum Zurücknehmen).
- Server ohne Kennung (`srv` leer) geben keine Punkte (`no_server`); Private Server haben nie eine Kennung.
