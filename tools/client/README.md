# HFH Client – gemeinsamer Kosmetik-Dienst

Der HFH Client (Desktop-Programm auf dem PC, im Launcher) meldet sich hier an und veröffentlicht die Kosmetik des Spielers
(Rahmen, Titel, Avatar, Namensfarbe, Skins …) zu seiner Spieler-ID. Andere Clients holen sich die Kosmetik der Spieler,
die sie gerade sehen, und zeigen sie an, dazu das Abzeichen „nutzt HFH Client“.

| Datei | Aufgabe |
|---|---|
| `functions/api/client/[[path]].js` | Pages Function `/api/client/…`: Code-Anmeldung, Token, Profile, `lookup`, Geräteliste. Nutzt dieselbe D1 (`ACCOUNTS_DB`) und Discord-Anmeldung wie die Konten, legt eigene Tabellen `client_*` an. |
| `client/link/index.html` | Seite zum Bestätigen des Codes, Deutsch und Englisch, für den HFH Client am PC und mit eigenen Worten für die Android-App (erkannt an `FlyHighHubApp` im User-Agent). Nach dem Discord-Login kommt man hierher zurück. Test: `link-test.cjs`. |
| `client/accounts/index.html` | „My game accounts“: Konto-Mitschnitte je Instanz/Spieler-ID, in CC-Sim oder Peak laden (merkt `hfh:konto:active`), löschen. |
| `client/import/index.html` | Einmal-Übernahme direkt vom Client auf 127.0.0.1 (ohne Hochladen). |
| `tools/client/e2e.cjs` | Ende-zu-Ende-Test (Code, Login, Token, Kosmetik, lookup, Trennen). |

Keine neue Einrichtung nötig: läuft, sobald die Konten laufen (`ACCOUNTS_DB`, `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`).

**Regionen:** `gl` Garena Global, `jp` Garena JP, `pgl`/`pjp` Private Server. Eine Spieler-ID gehört dem Hub-Konto, das sie zuerst einträgt (höchstens 6 je Konto).
**Grenzen:** Kosmetik höchstens 4 KB, Schlüssel `a-z0-9_`, Namensfarbe `#rrggbb`. `lookup` höchstens 200 IDs, 30 s Cache.
**Garena:** Der Client schreibt nur ankommende Daten auf dem eigenen Bildschirm um, an Garena geht nichts.

Test lokal: wie `tools/acct/README.md` (wrangler pages dev aus einer Kopie ohne `wrangler.jsonc`, **im Kopie-Ordner starten**, mit `chat-api/`), dann `node tools/client/e2e.cjs http://127.0.0.1:8788 shots/`.

**Konto-Mitschnitte:** `PUT /api/client/konto` (Token) nach jedem Login, je Hub-Konto und Spieler-ID die letzten 10, höchstens 8 MB je Mitschnitt und 120 MB je Konto, in D1 in Stücken zu 0,9 MB (`client_caps`, `client_cap_parts`). Die Spieler-ID darf keinem anderen Hub-Konto gehören.
`GET /api/client/konto/own` (Token) gibt dem Client das eigene Konto zurück: den neuesten Mitschnitt je Spieler-ID und „Mein Account“ aus dem Konto-Abgleich (Handy-App), wenn es aus dem Spiel kam; `?id=N` einen Mitschnitt. Nur das Hub-Konto des Tokens. Test: `node tools/client/konto-own-test.mjs`.
Aus der Android-App (`hub/android-sync.js`, `POST …/konto/mobile` mit dem Discord-Login): Bis App 2.6.4 stand im Mitschnitt keine Spieler-ID, alles von einem Handy lief unter `android-…`. Seit 2.7.0 steht sie drin. Welcher Account im CC-Simulator (`cc/konten.js`) dem Spieler gehört, sagen seine Karten: Jede hat im Spiel eine eigene Nummer, der Account merkt sich die besten zwölf (`a.cards`). Bei einem Account von vor dem 24.12.2026 steht das im letzten Mitschnitt, der darin ist. Den liest der Simulator erst, wenn er jemanden damit vergleichen muss. Fehlt der, sagen es die Potentials (`a.pots`, gemerkt, bevor jemand etwas von Hand hineinlädt). Das ist nur geschätzt, darum verschwindet deswegen kein Mitschnitt aus dem Menü. So bleibt jeder auf jedem Gerät bei seinen Teams. `a.phones` merkt die Handy-Nummern, damit auch die Mitschnitte von davor dabei bleiben. Jede Nummer gehört genau einem Account. Hat ein Spieler zwei Accounts oder teilen sich zwei Spieler ein Handy, stehen die Mitschnitte des anderen Accounts in `a.also`, und was davon nicht seine sind, in `a.others`. Tests: `node tools/client/android-sync-test.mjs`, `node tools/client/android-konto-test.mjs`, im Browser `node tools/cc/konten-test.cjs`.

## Extras nur für Emder (15.12.2026)

Alle bekommen dieselbe exe. Timer stoppen, CC-KI, Trust-Tools und ähnliche Werkzeuge stecken **nicht** in der exe,
sondern in einem Modul (zip), das nur hier im Dienst liegt (`client_extras`, `client_extra_parts`) und nur an Emders Hub-Konto geht.

- Wer Emder ist, entscheidet nur der Discord-Login des Hubs: sha256 der Hub-Konto-ID in `ADMIN_H` (`chat-api/token.js`, für alle Dienste) oder Variable `CLIENT_ADMINS`.
  Spieler-IDs, Relay-Pakete oder Garena-Daten spielen dabei keine Rolle, deshalb kann sie niemand über ein Relay fälschen.
- Der Client fragt `GET /api/client/extras` mit seinem Token. Nur bei `extras:true` lädt er `extras/get?name=…`, prüft die
  Ed25519-Signatur mit dem eingebauten öffentlichen Schlüssel und lädt das Modul erst dann.
- Hochladen: `PUT /api/client/extras {name, ver, data(base64 zip), sig(base64 Ed25519 über die zip-Bytes)}`, nur Emders Token.
  Signieren nur auf dem PC mit dem Schlüssel aus `D:\HFH\client-signing\`.
- Test: e2e.cjs prüft beide Fälle. Einmal ohne `CLIENT_ADMINS` (Sperre 403), einmal mit `--binding CLIENT_ADMINS=d111111111111111111` (ganzer Weg).

**Freunde (HFH Client):** `functions/api/client/social.js` = `/api/client/social` (Token). `GET` liefert eigenen Freundescode, Freunde mit Status (online = Lebenszeichen in den letzten 150 s, `presence` = Modus/Server/Spieler-ID, nur wenn der Freund Teilen an hat), offene Anfragen und Einladungen (30 Min gültig). `POST op=presence|offline|add|accept|decline|remove|invite|invite_done`. Tabellen `client_social`, `client_friends`, `client_invites`. Höchstens 200 Freunde, 20 Einladungen je 10 Min. Test: `node tools/client/social-test.mjs` (node:sqlite, ohne wrangler).

**Vorschläge (Feedback):** `functions/api/client/feedback.js` = `/api/client/feedback`. Jeder Client-Nutzer kann senden (ohne Anmeldung 5 am Tag, mit Hub-Konto 20; Zähler in `chat-api/limit.js`, IP nicht gespeichert; E-Mail/lange Nummern werden unkenntlich). Liste, Status (neu/gelesen/erledigt), Notiz und Löschen nur für Emder (`isAdmin` in `chat-api/token.js`). Seite `/client/feedback/` (nur Emder). Nutzer sehen ihre eigenen Vorschläge mit Status über `?mine=1`. Dieselbe Liste bekommt „Stimmt nicht?“ von den Hub-Seiten (`hub/wrong.js`), erkennbar an `page` = `hub:…`. Tabelle `client_feedback`. Test: `node tools/client/feedback-test.mjs`.

## Help improve the simulator (15.12.2026)

Schalter im Client, **standardmäßig an** (Emders Entscheidung, Hinweis beim ersten Start nach dem Update, Ausschalten unter Settings).
Nach Club Contest (pvp_type 9, kind `cc`), Peak Challenge/Arena (2, `peak`) oder Triple Clash (15, `tc`) schickt der Client die Match-Pakete anonymisiert an
`POST /api/client/simdata` (`functions/api/client/simdata.js`, Tabellen `client_simdata`, `client_simdata_parts`).

- Körper: gzip einer .jsonl wie `captures/garena_relay`, erste Zeile `{hfhsim:1, kind:"cc"|"peak", ver, n}`, danach nur Pakete 0x0300–0x03FF.
  Der Client entfernt Namen und ersetzt Spieler-IDs je Match durch Zufallswerte, bevor er sendet. Kein Konto, keine IP (Limit: `chat-api/limit.js`).
- Kopfzeilen `Content-Type: application/gzip`, `X-HFH-Kind` (cc|peak|tc), `X-HFH-Match` (64 hex, gegen doppelte Uploads), `X-HFH-Version`.
- Grenzen: 3 MB gzip / 40 MB entpackt je Match, 40 am Tag je Anschluss, 2 GB gesamt. `SIMDATA_OFF=1` schaltet ab.
- `GET ?stats=1` öffentlich (Anzahl), Liste `GET [?since=ID&kind=&limit=]`, Datei `GET ?id=N`, `POST {op:"delete",id}` nur Emder.
- Inhalt nach Anonymisierung (Emder 16.12.: im Text nennen, Hinweis nicht neu zeigen): je Karte ID, Level, Sterne, Training, Skills, Resonanz, fertige Werte, alle angelegten Potentials (Stufe, Haupt-/Nebenwerte), Memory (Stufe/Ausbau), Coach, Support, Bonds, Taktiken, Kampfkraft; Peak beide Seiten, CC Gegner = Boss.
- Spielserver (17.12.2026): Kopfzeilen `X-HFH-Server` (Kürzel `gl|na|jp|tw|sea|kr|cn`) und `X-HFH-LS` (Rohwert `<operator>:<ls_id>` aus dem
  Login-Paket 0x0101, z. B. `garena:3019`). Der Hub entscheidet das Kürzel selbst aus dem Rohwert (Tabelle `client_seen_srv`), Spalten `srv`, `ls`.
  `?stats=1` zählt zusätzlich je Server (`srv`), die Liste filtert mit `?srv=gl` (`?srv=?` = ohne Server).
- Test: `node tools/client/simdata-test.mjs`.

## Teams anderer Spieler je Server (17.12.2026)

Emder: „aus den Mitschnitten andere Leute auch sehen, z. B. beim Match Guess welche Charaktere da sind, und das je Server trennen“
(NA-Spieler haben im selben Match Guess andere Teams). Gehört zum Schalter „Help improve the simulator“.

Der Client (`hfh_client_seen.py`, `hfh_client_server.py`) schickt an `POST /api/client/seen` (`functions/api/client/seen.js`):

- `kind:"mg"`: Match-Guess-Stand des Spielservers (0x4901/0x4905): Runde, je Tag beide Schulen mit Aufstellung, Laune, Buff, Support, Ergebnis.
- `kind:"opp"`: die Gegner, die die Lobby von Peak Challenge (0x1401, `mode:"peak"`) und Triple Clash (0x4A01, `mode:"tc"`) anbietet:
  je Team Karten (ID, Level, Sterne, Resonanz, Training, Memory), Coach, Support, Bonds, Specialty, Kampfkraft auf 1000 gerundet.
  Kein Name, keine Spieler-ID: `who` = 5 Hex-Zeichen eines Hashes (nur damit derselbe Gegner nicht doppelt zählt), Rang nur als Stufe 1–5.
- Immer dabei: `ls` (Rohwert des Spielservers) und `srv` (Kürzel, falls der Client es kennt). Der Hub trennt alles nach `ls`.
- Server-Namen: `garena:3019` = Global ist fest. Ein unbekannter Server steht unter seiner Nummer, bis Emder ihn auf `/client/meta/` benennt
  (`POST {op:"label", ls, code}`), oder er meldet denselben Match-Guess-Tag wie ein benannter Server, dann übernimmt er dessen Namen.
  `POST {op:"forget", ls}` verwirft die Daten eines Servers (nur Emder).
- Lesen (öffentlich): `GET ?servers=1` (Liste + Kürzel-Tabelle, die der Client einmal am Tag holt), `GET ?mg=1[&srv=]` (je Server der
  Match-Guess-Stand im Format von `tools/matchguess/capture/term<N>.json`),
  `GET ?usage=1&srv=&mode=peak|tc[&season=&tier=]` (meistgespielte Karten, Coaches, Specialties). Alle drei kommen aus dem Speicher der
  Instanz (Match Guess 2 Minuten, die anderen 10 Minuten) mit ETag.
- Match Guess wird erst gezeigt, wenn es bestätigt ist (23.12.2026): mindestens zwei verschiedene Internet-Anschlüsse haben am selben Tag
  (UTC) dieselben Aufstellungen gemeldet, bei einem fertigen Tag auch dasselbe Ergebnis. Der Support des offenen Tages ist der höchste Stand,
  den zwei Anschlüsse gesehen haben. Bis dahin bleibt der bisherige Stand stehen; bei mehreren bestätigten gewinnt der mit den meisten
  Anschlüssen. Eine neue Runde löst die alte ab, sobald ihr erster Tag bestätigt ist. `wait` in `?servers=1` = Tage, die bisher nur ein
  Anschluss gemeldet hat. Global im Wiki und im Discord kommt nicht von hier, sondern vom Mitschnitt des PCs (`tools/matchguess/pc`).
- Gegner: ein Team ist eine Zeile, seine Karten stehen als JSON in `cards` (vor dem 23.12.2026 je Karte eine Zeile in `client_seen_cards`,
  die wird nur noch gelesen und verschwindet, sobald dasselbe Team wieder gemeldet wird).
- Grenzen: 300 Meldungen und 1000 Teams am Tag je Anschluss, 300 KB je Meldung, Runde 1–99, höchstens 28 Tage. `SEEN_OFF=1` schaltet ab.
- Seite: `/client/meta/` (Reiter je Server). Match Guess anderer Server: `tools/matchguess/hubcaps.py` holt `?mg=1` alle 30 Minuten
  (Workflow „Match Guess auto“), `auto.py` rechnet je Server nach `data/auto-days-<srv>.json`, `mkmg.py` trägt NA ins Wiki ein.
- Tests: `node tools/client/seen-test.mjs`, `node tools/client/matchguess-test.mjs`.

**Erinnerungen bei geschlossenem Client (17.12.2026):** `functions/api/client/remind.js` = `/api/client/remind` (Token) und
`functions/api/bot/remind.js` = `/api/bot/remind` (nur der Bot).
- Der Client (Seite „Reminders“, Schalter „Discord message when the client is closed“, ab Werk aus) rechnet aus dem zuletzt
  gesehenen Spielstand aus, wann welche Erinnerung fällig wird, und legt den Plan mit `PUT` ab (`list:[{k, at, title, text}]`,
  `at` in Unix-Sekunden, höchstens 40 Einträge je Spielkonto, 6 Spielkonten, 8 Tage voraus). Gespeichert werden nur fertige Texte.
  Am Tag gehen 2000 neue oder geänderte Einträge, danach `429 limit`: der letzte Plan gilt weiter, derselbe Plan zählt nicht.
- Der Bot holt mit `POST {op:"claim"}` Fälliges ab und schreibt eine Direktnachricht. Ein Eintrag kommt nie zweimal; älter als
  3 Stunden wird verworfen; gleichzeitig Fälliges einer Person gehört in eine Nachricht (höchstens 10 Zeilen); höchstens
  12 Nachrichten je Person in 24 Stunden; `@` und `://` werden entschärft.
  Wer keinen verbundenen Client mehr hat (Hub-Konto im Client getrennt), bekommt nichts mehr.
  `{op:"fail", discord}` = Direktnachricht ging nicht (6 Stunden Pause, der Client zeigt es an), `{op:"ok", discord}` hebt das auf.
- `GET` zeigt dem Client `{on, planned, next, sent:[k…], dm_fail}`; verschickte Schlüssel zeigt der Client nicht noch einmal.
  `DELETE` (Schalter aus) löscht Plan und Einstellungen sofort. Tabellen `client_remind`, `client_remind_user`.
- Test: `node tools/client/remind-test.mjs`.

## KI-Hilfe „What's wrong?“ (19.12.2026)

Knopf „What's wrong?“ im HFH Client: Der Client schickt einen Zustandsbericht ohne Namen/IDs (Version, Kanal, LDPlayer/ADB/Spiel/Relay/Mitschnitt, My-list-Status mit Gründen, Aufstellungen als Karten-IDs, Log-Enden) an `POST /api/client/help` (Token optional). Der Dienst scrubbt noch einmal (Instanz-/Konto-/Freundesnamen, Pfade mit Benutzernamen, öffentliche IPs, lange Zahlen, Schlüssel, Mails), prüft bekannte Fehler mit festen Regeln und lässt dieselbe KI wie den Web-Chat antworten (Sprache der Frage, sonst `lang`). Die KI liest und erklärt nur.

| Datei | Aufgabe |
|---|---|
| `chat-api/clienthelp.js` | Prompt, Wissen über den Client (`KNOW`), feste Regeln (`checkReport`), Scrub. **Neue bekannte Fehler hier nachtragen.** |
| `functions/api/client/help.js` | `/api/client/help`: Bericht annehmen, Limits, KI, Speichern (`client_help`, je Konto letzte 10, alles 30 Tage). `?mine=1` eigene, `?all=1` / `?id=N` nur Emder. |
| `functions/api/bot/help.js` | `/api/bot/help` für den Discord-Bot, nur nach `/link`: `GET ?discord=ID` letzter Bericht, `POST {discord, question}` KI-Antwort auf den letzten Bericht. |
| `client/help/` | Übersicht aller Berichte mit Antwort (nur Emder). |

Limits: 10/Tag mit Hub-Konto, 3/Tag ohne, 200/Tag alle (`HELP_PER_USER`, `HELP_PER_ANON`, `HELP_PER_DAY`), `HELP_OFF=1` aus, Modell `HELP_MODEL` (Standard `claude-haiku-5-5`). Neueste stable liest der Dienst von `/client/download/` (`id="ver"`), sonst `HELP_STABLE`. Bei Limit/KI-Fehler kommen die Regel-Funde trotzdem mit (`findings`), damit der Knopf nie leer bleibt.
Test: `node tools/client/help-test.mjs` (node:sqlite, Anthropic-Ersatz auf localhost, Berros Fall als Beispiel); mit echter KI `--live` (braucht `ANTHROPIC_API_KEY`).

## Neueste Videos und „YouTuber ist live“ (22.12.2026)

`functions/api/client/youtube.js`: Der Discord-Bot meldet alle paar Minuten mit `PUT /api/client/youtube` die neuesten Videos und laufenden Streams der Kanäle aus `tools/discord/youtube.json`, der HFH Client liest sie mit `GET` (öffentlich, 60 s Cache) für die Startseite und den Live-Hinweis. Meldet der Bot 15 Minuten nichts, gilt niemand mehr als live. Neue Kanäle nur in `tools/discord/youtube.json` eintragen. Tabelle `client_youtube` (eine Zeile).
Test: `node tools/client/youtube-test.mjs`.

## Profile und Chat (22.12.2026)

| Datei | Aufgabe |
|---|---|
| `chat-api/people.js` | Gemeinsames: Anmeldung (Client-Token oder Hub-Cookie), Tabellen, Textreinigung, Limits, Blockieren, Meldungen (3 verschiedene Melder blenden aus). |
| `functions/api/client/people.js` | `/api/client/people`: Profil, Bild und Banner (Zusatzdaten entfernen, KI-Prüfung), blockieren, melden, Aufsicht und Nutzerübersicht. |
| `functions/api/client/chat.js` | `/api/client/chat`: Räume `main`, `help`, `friends` und private Nachrichten unter Freunden. Löschfrist 30 Tage, privat 90. |
| `functions/api/client/duel.js` | `/api/client/duel`: 1v1 unter Freunden (jeder ein Freundschaftsspiel gegen das Team des anderen, Spielstand live). Offene stehen auch in `/api/client/social` unter `duels`. |
| `client/mod/` | Seite für Emder: wartende Bilder, Meldungen, Nutzer, Sperren. |

**Bilder neben Namen:** Andere bekommen in `avatar` nie die Adresse bei Discord (darin steht die Konto-ID), sondern eine zufällige Nummer
(Tabelle `client_faces`, 16 Zeichen, bleibt gleich). Im Chat steht sie als `who` auch bei Leuten ohne Bild: daran trennt der Client zwei mit
demselben Namen. `GET /api/client/people?img=<Nummer>` holt das Bild bei Discord (mit Anmeldung), `GET /api/com/face/<Nummer>` zeigt es ohne
Anmeldung nur von Leuten, von denen in der Community gerade etwas zu sehen ist. Namen gehen immer durch `nameOf` (eine Zeile, nichts Unsichtbares).
Test: `node tools/client/namen-test.mjs`.

Animierte GIFs warten immer auf Emder, weil die KI nur das erste Bild sieht. Ausschalten: `PEOPLE_OFF=1`, nur den Chat: `CHAT_ROOMS_OFF=1`. Club Wars: siehe unten. Neue Tabellen mit `uid` gehören in die Löschliste in `functions/api/acct/[[path]].js`.
Test: `node tools/client/people-test.mjs`.

## Club Wars (22.12.2026, ohne Preise mit Geldwert)

`functions/api/client/wars.js` (`/api/client/wars`): antreten, Rangliste, Abschluss. Ein Monat besteht aus den Club-Contest-Wochen, die in ihm beginnen. Je Woche zählen die fünf besten Spieler eines Clubs, Punkte nach Platz 25-18-15-12-10-8-6-4-2-1, ab drei Antretenden, Global und Japan getrennt. Start ist `START` (2027-01). Die Werte kommen aus `client_board_week` und damit vom Client selbst, deshalb reicht das nicht für Geldpreise.
Drei Tage nach der letzten Woche schreibt der nächste Abruf das Ergebnis fest (`client_war_final`) und vergibt die Abzeichen (`client_badges`). `functions/api/bot/wars.js` nennt dem Bot, wer die Sieger-Rolle haben soll. Prüfen und Spieler herausnehmen: `/client/mod/`. Ausschalten: `WARS_OFF=1`.
Test: `node tools/client/wars-test.mjs`.

## Tests für alle Dienste zusammen (23.12.2026)

`welt.mjs` baut Datenbank, Konten und alle Dienste im Speicher auf, `anfragen.mjs` hat dazu eine Ausgangslage und eine Anfrage für jeden Weg. **Ein neuer
Weg gehört in diese Liste**, dann prüfen ihn alle diese Tests mit:

| Test | Was er für jede Anfrage prüft |
|---|---|
| `ausfall-test.mjs` | Die Datenbank fällt bei einer beliebigen Abfrage aus: nichts Halbes, Fehler ab 500, danach geht es wieder. |
| `eingaben-test.mjs` | Leere, riesige, endlose und verdrehte Inhalte: eine Antwort mit Grund, nie ein Abbruch. |
| `gleichzeitig-test.mjs` | Viele Aufrufe zur selben Zeit: Grenzen und Zähler stimmen, nichts gibt es doppelt. |
| `menge-test.mjs` | Abfragen je Aufruf mit wenigen und mit vielen Einträgen (`TABELLE=1` zeigt sie), höchstens 50. |
| `plan-test.mjs` | Keine Abfrage liest eine ganze Tabelle, wenn ein Index reicht. |
| `merker-test.mjs` | Was sich eine Instanz kurz merkt, ist nach einer Änderung wieder richtig. |
| `namen-test.mjs` | Keine Antwort nennt die Konto-ID eines anderen, jeder Name ist eine Zeile lesbarer Text. |
| `once-test.mjs` | Ein abgebrochener erster Aufruf hält die nächsten nicht auf (`chat-api/once.js`). |
| `helfer-test.mjs` | Die Helferfigur im Client: Mit `client` darf der Web-Chat eine Handlung aus fester Liste nennen (`chat-api/clienttun.js`), ohne bleibt er wie auf der Seite. |
