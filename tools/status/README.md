# Statusseite und Alarm

Emder soll Ausfälle vor den Spielern merken. Dafür gibt es drei Dinge:

| Was | Wo | Für wen |
|---|---|---|
| Seite mit dem Zustand aller Teile und den letzten Ausfällen | `/status/` (`status/index.html`) | alle, fünf Sprachen |
| Hinweis im Hub, wenn etwas ausgefallen ist | `status/hint.js`, eingebunden in `index.html` | nur Emder |
| Issue mit Mail, wenn etwas ausgefallen ist | `.github/workflows/status.yml`, `tools/status/check.mjs` | nur Emder |

Den Hinweis im Hub zeigt ein Gerät, sobald Emder dort angemeldet einmal `/status/` geöffnet hat. Alle anderen Besucher fragen den Dienst nie von sich aus.
Weggeklickt bleibt er weg, bis sich etwas ändert. Ist die Datenbank oder der Status-Dienst weg, gilt das nur sechs Stunden, denn deren Beginn kennt niemand.

Die Daten kommen aus `GET /api/status` (`functions/api/status.js`, Regeln in `chat-api/status.js`). Gespeichert werden Zustände, Versionen,
Uhrzeiten und Fehlerzahlen, nichts über Personen und keine Adressen.

## Ab wann etwas ein Ausfall ist

| Teil | Ausfall (rot) | Hinweis (gelb) |
|---|---|---|
| Hub-Seite | Startseite, CC oder Peak lädt nicht | |
| Datenbank | keine Antwort in 4,5 Sekunden (mit einer Wiederholung), oder Speichern geht nicht (Probe alle 10 Minuten, 3 Sekunden Geduld), oder ihr Tageslimit ist erreicht | ab 80 % voll, ab 70 % des Tageslimits, oder langsamer als 2 Sekunden |
| Web-Chat | kein Schlüssel da, oder Datenbank weg. Ob die KI antwortet, prüft hier niemand, denn jede Frage kostet Geld | abgeschaltet |
| Discord-Bot | 12 Minuten ohne Lebenszeichen | |
| Emders Server | der Bot meldet, dass der Server keine Verbindungen annimmt | |
| Simulator | | CC-Seite, Peak-Seite oder Bot haben eine andere Version als der Kern. Der Bot darf einen Tag hinterher sein. Fehlt eine Version, zählt ihr letzter Stand |
| Fehler der Dienste | | ab 20 in 24 Stunden. Gezählt werden Antworten ab 500, außer 503 (abgeschaltet, gerade viel los), 504 (Discord antwortet nicht) und 507 (Speicher voll), von einem Anschluss höchstens fünf am Tag |

Schweigt der Bot, weiß der Hub nichts Neues über die Server. Dann steht dort „Unklar“, außer der Server war schon vorher weg.
**Die Server sieht nur Emder**, wenn er angemeldet ist. Für alle anderen fehlen sie auf der Seite, im Satz oben, im Verlauf und in der Antwort des Dienstes (`forAll` in
`chat-api/status.js`). Auch ihre Namen stehen in keiner Datei, die der Hub ausliefert. Der Alarm fragt ohne Anmeldung und erfährt nur, dass etwas fehlt (`own`, je Server ein Eintrag).
Dasselbe sieht Emder auf seinem Gerät, wenn seine Anmeldung abgelaufen ist oder die Datenbank hakt: eine Karte „Nur für dich“, und im Hub den Hinweis ohne Namen.
Jeder Wechsel steht genau einmal im Verlauf, höchstens 40 Einträge je Teil. Fehlerzahlen, die älter als zwei Tage sind, räumt der Dienst weg.
Ausfälle des Bots und der Datenbank kommen erst mit dem nächsten Lebenszeichen in den Verlauf. Ist die Datenbank weg, kann sie nämlich niemand eintragen, und wer
später nachsieht, kann nicht unterscheiden, ob der Bot schwieg oder ob seine Zeichen nicht ankamen. Der Bot weiß es (`lost`, siehe unten).
Geht die Datenbank nach einem Ausfall wieder, fehlt das Zeichen des Bots noch, bis er es das nächste Mal versucht, höchstens 5 Minuten. So lange steht er auf der Seite
als „meldet sich nicht“. In den Verlauf kommt das nicht, und der Alarm wartet es ab.
Die Vorschau eines Branches (`<Name>.fly-high-hub.pages.dev`) kann dieselbe Datenbank haben. Sie zeigt den Verlauf an, schreibt aber nichts hinein und zählt keine Fehler.

## Das Tageslimit der Datenbank

Im kostenlosen Tarif von Cloudflare darf D1 je Tag 5 Mio. Zeilen lesen und 100.000 schreiben. Danach lehnt sie jede Abfrage ab, bis der Tag um ist (0 Uhr UTC, bei uns 1 oder 2 Uhr
nachts). So war es am 23.12.2026. Cloudflare warnt nur per Mail und erst kurz davor, darum zählt der Hub selbst mit (`chat-api/quota.js`, für alle Dienste unter `/api/`).

- **Ab 70 %** steht auf `/status/` ein Hinweis, und der Alarm legt ein Issue an. Die Zahl sieht nur Emder, mit den Tabellen, die am meisten verbrauchen.
- **Ist das Limit erreicht,** sagen Seite, Issue und jeder Dienst, ab wann es wieder geht: 503 mit `"limit": "db"` und `"until"` (Millisekunden).
- Gespeichert wird je Tag und Tabelle, wie viele Zeilen gelesen und geschrieben wurden (`status_use`), 14 Tage lang. Kleine Mengen werden ausgelost, damit das Zählen selbst
  nichts verbraucht. Die Summe stimmt so auf wenige Prozent. Was `/t/`, `/v/` und die anderen Seiten außerhalb von `/api/` lesen, fehlt darin.
- Beim bezahlten Plan (`DB_MAX_MB` über 500) gibt es kein Tageslimit, dann fallen Hinweis und Alarm von selbst weg.

## Lebenszeichen des Bots

`POST /api/bot/alive`, Anmeldung wie bei den anderen Bot-Diensten, alle 5 Minuten und einmal nach dem Start:

```json
{"v": "Stand des Bots", "sim": "4.63.322", "start": 1766500000000,
 "jobs": {"match guess": 1766500000000}, "servers": [{"id": "gl", "up": true}, {"id": "jp", "up": true}],
 "lost": [[1766499400000, 503], [1766499700000, 503]]}
```

Nur `v` ist Pflicht. `jobs` nennt je Lauf die Zeit des letzten Erfolgs (0 oder `null` = noch nie), höchstens 20. `up` heißt: nimmt Verbindungen an.
Hat der Bot einen Server noch nicht angesehen, lässt er ihn weg: Der letzte Stand gilt dann noch 12 Minuten. Fehlt er länger, wird er nicht mehr überwacht, und ein laufender Ausfall ist beendet.
Alles andere wird ignoriert und nicht gespeichert. Antwort: `{"ok": true}`. Bei 503 geht die Datenbank gerade nicht, bei 504 hat
Discord den Token gerade nicht bestätigt, 500 ist ein Fehler im Dienst selbst. In allen drei Fällen versucht es der Bot beim nächsten Mal wieder.

`lost` nennt jeden vergeblichen Versuch seit dem letzten, der ankam: Zeit und HTTP-Status (0 = keine Verbindung), höchstens 2000. Gab es keinen, ist es `[]`.
Daraus trägt der Hub nach, was in der Zwischenzeit war:

- 12 Minuten oder länger kein Versuch: Da lief der Bot nicht.
- Mindestens zweimal 503, weniger als 12 Minuten auseinander: Die Datenbank war weg, vom ersten bis zum Versuch nach dem letzten. Andere Fehler dazwischen ändern nichts.
- Andere Fehler allein, zum Beispiel keine Verbindung: Wessen Schuld das war, weiß niemand, also steht dort nichts.

Die Liste muss einen Neustart des Bots überstehen. Kann er das nicht versprechen, lässt er `lost` weg, dann bleibt die Zeit davor ohne Eintrag.

## Der Alarm

Nach Zeitplan und nach jedem „Hub smoke test“ sieht `check.mjs` von außen nach, auch nach dem, was der Hub selbst nicht merken kann: Startseite, CC, Peak,
Wiki, eine Datendatei, ein Video, die Anmeldung, der Status-Dienst und der Download des Clients. Dazu kommt, was `/api/status` meldet, und ob die letzte Änderung online ist.

- **Kein Fehlalarm:** Etwas muss dreimal fehlen, mit 30 Sekunden Pause dazwischen, und darf dabei nie da gewesen sein. Beim Bot müssen es über 6 Minuten sein, ein Server
  muss mindestens 6 Minuten weg sein. Ein Blick ohne Auskunft zählt nicht mit. 10 Minuten nach dem ersten Blick ist Schluss, den Rest sieht der nächste Lauf.
- **Eine Meldung je Ausfall:** ein Issue „Status: … antwortet nicht“ für EmderBeast. Ist der ganze Hub weg, gibt es ein Issue und nicht zehn.
- **Ende:** Antwortet es zweimal hintereinander, schließt sich das Issue, und ein Kommentar nennt die Dauer.
- **Letzte Änderung nicht online:** Cloudflare veröffentlicht alles, was auf `main` kommt, und schreibt das Ergebnis als „Cloudflare Pages“ an den Commit. Bricht es ab, merkt man es
  am Hub nicht, denn er antwortet weiter, nur mit dem alten Stand. Das Issue nennt den Commit und den Stand, den Besucher sehen. Läuft gerade die nächste Veröffentlichung, wartet der Alarm
  zuerst bis zu drei Minuten auf ihr Ergebnis. Vorbei ist es erst, wenn die letzte Änderung online ist, auch durch eine Wiederholung von Hand. Normal dauert eine Veröffentlichung 30 bis 90 Sekunden
  (gemessen an 100 Commits im Dezember 2026), nach 20 Minuten ohne Ergebnis gilt sie als hängen geblieben. Abgebrochene zählen nicht, und auch nicht, was Cloudflare mit Absicht auslässt,
  weil die Nachricht des Commits mit `[CF-Pages-Skip]` oder `[CI Skip]` beginnt. Vorschauen von Branches sind in Cloudflare aus. Wären sie an, zählte ein Branch auf demselben Commit mit.
- **Aus Versehen ausgelassen:** Cloudflare sucht diese Marken in der ganzen Nachricht, nicht nur am Anfang. Ein Zitat, ein Revert oder eine Zeile aus einem zusammengefassten Commit genügt, und die
  Änderung geht ohne jeden Eintrag nicht online (so bei #378 und #524). Das meldet der Alarm nach 20 Minuten. Wer in einer Commit-Nachricht über die Marken schreibt, lässt die eckigen Klammern weg.
- **Was der Alarm nicht merkt:** wenn jemand von Hand eine ältere Veröffentlichung wiederholt, obwohl schon eine neuere online ist.
- **Schneller, privat an Emder (seit 31.12.2026):** Der Discord-Bot fragt `/api/status` alle 2,5 Minuten ab und schreibt Emder eine private Nachricht, wenn ein Teil zweimal hintereinander
  `down` ist oder die Adresse zweimal nicht richtig antwortet, bei der Datenbank auch bei `near` und `full`. `unknown` meldet er nie. Es gibt eine Nachricht je Ausfall und eine am Ende mit der
  Dauer. Fällt der Bot selbst aus, meldet das nur der Alarm auf GitHub. Wer die Felder `parts`, `state` oder `code` in der Antwort ändert, muss den Bot mit ändern.
- **Was dann zu tun ist:** Kommt gleich die nächste Änderung, nichts, denn sie bringt alles mit. Sonst in Cloudflare „Retry deployment“. Warum es scheiterte, steht nur dort: „Workers & Pages“,
  Projekt, „Deployments“, „View details“, „Build log“. Am 24. und 25.12.2026 brachen vier ab, vermutlich weil die Dienste beim Start zu lange rechneten (`tools/wissen/start-test.mjs`).
- **Von Hand geschlossen:** Für diesen Ausfall kommt kein neues Issue, für den nächsten schon.
- **War es zwischendurch wieder da:** Steht das Ende im Verlauf des Hubs, schließt sich das alte Issue mit der richtigen Dauer, und der neue Ausfall bekommt ein eigenes.
  Bei Seiten, Videos, Anmeldung und Download gibt es keinen Verlauf, und solange die Datenbank weg ist, für sie auch nicht. Dort zählt es als derselbe Ausfall,
  bis eine Prüfung sieht, dass es wieder geht.
- **Die Server** nennt das Issue nicht, denn es ist öffentlich: „Etwas, das nur Emder sieht (Nr. 1), antwortet nicht“. Was es ist, steht auf `/status/`, angemeldet.
- **Hinweise** melden sich nur, wenn jemand etwas tun muss: Datenbank ab 80 % voll oder ab 70 % ihres Tageslimits, Simulator-Version nicht überall gleich, viele Fehler.
- **Gedächtnis:** nur die Issues selbst. Eine unsichtbare Zeile im Text sagt, wozu sie gehören. Es zählen nur Issues von `github-actions[bot]`, denn schreiben kann hier jeder.
- **Grenze:** Was zwischen zwei Prüfungen anfängt und wieder endet, meldet niemand. Es steht nur im Verlauf auf `/status/`.
- **Protokoll:** Es ist öffentlich. Darum stehen dort nur eigene Wörter, nie die Adresse des Downloads und nie die Meldung eines Fehlers.

**Probealarm:** GitHub, „Actions“, „Status“, „Run workflow“, Haken bei „probe“. Das legt ein Issue an, prüft Zuweisung und Wiederfinden und schließt es gleich
wieder. Kommt keine Mail, sieh in deinen GitHub-Einstellungen unter „Notifications“ nach, ob bei „Participating, @mentions and custom“ auch „Email“ an ist.

Nur ansehen, ohne etwas auf GitHub zu ändern: `node tools/status/check.mjs --nur-sehen`

### Was GitHub dazu sagt (nachgelesen am 23.12.2026)

- **Pünktlich ist das nicht.** Geplante Läufe können sich bei viel Betrieb verspäten, vor allem zur vollen Stunde, und einzelne können ganz ausfallen.
  Die Prüfung ist alle 15 Minuten geplant, jeweils um Minute 11, 26, 41 und 56. ([Quelle](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule))
- **In diesem Repo fallen die meisten aus.** Gemessen vom 17. bis 23. Dezember 2026 an „Match Guess auto“: 291 Läufe geplant, 28 gelaufen, im Mittel gut fünf Stunden
  Abstand. Darum prüft der Alarm auch nach jedem „Hub smoke test“, also auch kurz nach jedem Live-Stellen. Nachgerechnet mit den Läufen vom 20. bis 23. Dezember
  vergeht bis zur nächsten Prüfung so in der Hälfte der Fälle höchstens eine gute halbe Stunde statt drei Stunden. Die längste Pause wären sechseinhalb Stunden gewesen.
  An Tagen, an denen niemand am Repo arbeitet, bleibt nur der Zeitplan.
- **Nur der Hauptzweig zählt.** Der Zeitplan läuft erst, wenn die Datei auf `main` liegt.
- **Nach 60 Tagen ohne Aktivität schaltet GitHub geplante Läufe in öffentlichen Repos ab.** Hier kommen fast täglich Änderungen dazu, dann passiert das nicht.
  Wieder an: „Actions“, „Status“, „Enable workflow“ oder `gh workflow enable status.yml`. In Kopien des Repos sind sie von Anfang an aus.
  ([Quelle](https://docs.github.com/actions/managing-workflow-runs/disabling-and-enabling-a-workflow))
- **Wer die Mail zum Issue bekommt:** wer zugewiesen oder mit @ genannt ist, dazu alle, die das Repo beobachten.
  ([Quelle](https://docs.github.com/en/subscriptions-and-notifications/get-started/configuring-notifications))
- **Wer eine Mail über einen roten Lauf bekommt:** das Konto, das den Zeitplan angelegt oder zuletzt geändert hat, oder das, das ihn wieder eingeschaltet hat,
  und nur, wenn es Mails zu „Actions“ eingeschaltet hat. Rot wird ein Lauf hier nur, wenn das Prüfen oder Melden selbst nicht geht,
  auch wenn GitHub nicht sagen will, ob die letzte Änderung online ist (das Übrige meldet er dann trotzdem). Ein Ausfall des Hubs macht ihn nicht rot,
  sonst kämen zwei Mails. ([Quelle](https://docs.github.com/en/actions/concepts/workflows-and-actions/notifications-for-workflow-runs))
- **Kosten:** keine. Die normalen Rechner von GitHub sind für öffentliche Repos kostenlos. ([Quelle](https://docs.github.com/en/billing/concepts/product-billing/github-actions))

## Tests

| Befehl | Prüft |
|---|---|
| `node tools/status/dienst-test.mjs` | den Dienst: alle Zustände, Grenzen, Anmeldung, gleichzeitige Aufrufe, Ausfall der Datenbank |
| `node tools/status/check-test.mjs` | den Alarm mit nachgestelltem Hub und nachgestelltem GitHub. `--protokoll` zeigt einen Ausfall Schritt für Schritt |
| `node tools/client/quota-test.mjs` | das Tageslimit: Zählen, und was jeder Dienst antwortet, wenn es erreicht ist |
| `node tools/status/seite-test.cjs` | die Seite und den Hinweis im echten Browser. `--fotos <Ordner>` macht die Bildschirmfotos |

**Ein neuer Teil:** in `chat-api/status.js` (`PARTS`, `judge`), dazu Name und Sätze in allen fünf Sprachen in `status/index.html`, der Name in `status/hint.js`
und, wenn er Alarm geben soll, `TEXT` und `judge` in `check.mjs`. Fehlt zu einem Code ein Satz, wird `seite-test.cjs` rot.
