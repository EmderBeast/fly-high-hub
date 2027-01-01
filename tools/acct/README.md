# Konten (Login per Discord) – Aufbau, Einrichtung, Test

Seit 13.12.2026 können sich Besucher mit Discord anmelden. Danach sind ihre Hub-Daten auf allen Geräten gleich.
Ohne Login ändert sich nichts: alles bleibt wie bisher nur im Browser.

## Teile

| Datei | Aufgabe |
|---|---|
| `functions/api/acct/[[path]].js` | Cloudflare Pages Function unter `/api/acct/…`: Login, Sitzung, Speichern, Export, Sicherungen, Löschen. Legt die Tabellen in D1 selbst an. |
| `chat-api/konto.js` | die eine Stelle, die jede Tabelle mit Daten von Personen kennt: alles löschen (`wipe`) und alles herausgeben (`head`, `page`, `piece`). |
| `hub/login.js` | Browser: der Konto-Knopf oben. Das lädt jeder Besucher, darum bleibt es klein. Es holt `hub/account.js` und `hub/android-sync.js`, sobald sie jemand braucht: sofort, wenn das Gerät schon angemeldet war, sonst beim Tippen auf den Knopf, bei `#account` und wenn die Android-App einen Mitschnitt übergibt. |
| `hub/account.js` | Browser: Konto-Fenster (`#account`), Abgleich des localStorage. |
| `tools/acct/abgleich-…-test`, `erst-test.mjs` | Tests des Abgleichs: `dienst` nur der Dienst, `vereinigen` was beim Zusammenführen herauskommt, `geraete` mehrere Geräte und Tabs, `zufall` dieselben mit Zufallsläufen (nachgebaute Browser, darum schnell), `zweifenster` Zufallsläufe mit zwei Fenstern auf einem langsamen Computer, `fenster`, `tabs` und `gleichzeitig` echte Browserfenster, `erst-test.mjs` der erste Login. |
| `tools/acct/konto-knopf-test.cjs`, `konto-fenster-test.cjs`, `anmeldung-test.mjs` | Tests des Knopfs (wann der Rest lädt), des Konto-Fensters (die Frage beim ersten Login, Dienst nicht erreichbar, offline) und des Anmeldens (Rücksprung, was jemand sieht, wenn es nicht klappt). `server.cjs` ist der Hub dafür. |
| `hub/account.css` | Aussehen (wie das Fenster „Anpassen“). |
| `hub/shell.js` | wartet beim Start kurz auf den ersten Abgleich (nur wenn das Gerät angemeldet war) und lädt die Apps neu, wenn Daten von einem anderen Gerät kommen. |
| `tools/acct/e2e.cjs`, `mock-discord.cjs` | Test mit zwei „Geräten“ und einem Test-Discord. |
| `tools/acct/loeschen-test.mjs`, `export-test.mjs`, `export-seite-test.mjs`, `export-legal-test.mjs` | Löschen, Herunterladen, das Konto-Fenster dazu und die Zusagen auf `/legal/`. Laufen mit `node tools/smoke/alle.cjs acct` von selbst mit. |
| `tools/acct/konto-daten.mjs`, `loeschen-echt.mjs` | die Leute für diese Tests (Anna, Bodo, Zoe benutzen über die echten Dienste alles) und dieselbe Prüfung in der echten Cloudflare-Laufzeit. |

**Was mitläuft:** alle localStorage-Schlüssel, die mit `hfh`, `peak.` oder `pk-pts-` anfangen (Meine Karten, CC-Simulator mit Teams/Profilen/Konten/Inventar, Peak, Team Builder, Rechner, Pull-Planer, Codes, Anpassen, Sprache, Profi-Ansicht). Nicht: `hfh:acct…` (Abgleich-Zustand des Geräts), `hfh:scan:handoff` (Übergabe Scanner→CC), `hfh3in1:*` (zuletzt offener Tab), `hfhchat:*`. Neue Daten einer App laufen automatisch mit, wenn ihr Schlüssel so anfängt.

**Erster Login auf einem Gerät:** Nur auf einer Seite vorhanden → wird übernommen. Gleich → nichts. Unterschiedlich: Karten, Teams, Häkchen und Listen werden vereinigt. Einstellungen (Sprache, Anpassen, Profi-Ansicht …) nimmt das Konto. Nur bei einem Widerspruch (z. B. dasselbe CC-Team mit anderer Aufstellung) fragt ein Fenster: Konto-Stand oder Stand dieses Geräts. Vorher legt der Hub immer eine Sicherung des Geräte-Stands im Konto an (bei Wahl „Gerät“ zusätzlich eine des Konto-Stands). Sicherungen lassen sich im Konto-Fenster zurückholen (die neuesten 10, zusammen höchstens 20 MB; die neueste bleibt immer). Klappt dabei etwas nicht (Netz weg, Dienst gestört), lädt das Gerät nichts hoch und holt die erste Anmeldung später nach. War vorher ein anderes Konto angemeldet, fragt der Hub, mit welchen Daten es weitergeht. Noch nicht hochgeladene Änderungen des anderen Kontos warten im Browser auf dessen nächste Anmeldung.

**Meine Karten (`hfh:own`):** Die Liste gehört zu einem Spielkonto (`acc`). Zeigen zwei Geräte verschiedene, wird nichts gemischt: Jedes behält seine, die andere wartet in `rest`, bis der CC-Simulator sie in ihr Konto einträgt. `seit` sagt je Karte, wann sie angetippt wurde. Bei Widerspruch gilt die spätere Wahl, und ein Login aus dem Spiel ersetzt nur, was älter ist als er. Die Regeln stehen in `wiki/lib/besitz.js`.

**Wenn etwas nicht geht:** Antwortet der Dienst beim Öffnen nicht, bleibt der Konto-Knopf da, und das Fenster sagt es (mit Verweis auf `/status/`). Der Hub versucht es von selbst wieder: alle 90 Sekunden, beim Zurückkehren in den Tab und sobald das Netz wieder da ist. Klappt das Anmelden nicht, kommt man zurück in den Hub, `#account?login=…` nennt den Grund (Texte unter `err` in `hub/account.js`).

**Danach:** Änderungen gehen nach wenigen Sekunden hoch, beim Weglegen und Schließen sofort. Andere Geräte holen sie beim Öffnen, beim Zurückkehren in den Tab und alle 90 s. Keine Änderung verschwindet still:

- Jede Sendung nennt den Stand, den das Gerät kennt. Hat ein anderes Gerät inzwischen etwas davon geändert, schreibt der Dienst nichts und gibt das Neuere zurück. Das Gerät führt beides zusammen und schickt es noch einmal.
- Zusammengeführt wird je Team, Karte, Häkchen oder Feld (`fuse()` in `hub/account.js`). Ein Team hier umbenannt, ein neues dort angelegt, ein drittes gelöscht: alles gilt. Hat ein Gerät etwas gelöscht, das ein anderes geändert hat, bleibt es mit der Änderung da.
- Haben zwei Geräte dasselbe geändert (z. B. dasselbe Team), gilt die spätere Änderung. Die andere Fassung liegt unter „Sicherungen“ (der Name beginnt mit ⇄, davon höchstens 5 und zusammen 5 MB), und ein Hinweis sagt es. Bei Einstellungen und Ansichten gilt die spätere ohne Hinweis.
- Was hier fehlt, gilt als gelöscht. Fehlt auch der Abgleich-Zustand (Browserdaten gelöscht, der Speicher war zu voll), gilt das nicht: Dann kommt alles wieder aus dem Konto.
- „Alles zurücksetzen“ im CC-Simulator gilt auch im Konto und auf den anderen Geräten. Vorher legt der Hub eine Sicherung an („Vor dem Zurücksetzen“), und erst wenn sie im Konto liegt, geht etwas davon hoch. War der Simulator allein offen (unter `/cc/`, ohne Hub), sagt er es dem Hub mit dem Eintrag `hfh:acct:reset` (ab Simulator 4.63.327). Dann nimmt der Hub die Sicherung beim nächsten Öffnen aus dem Konto.
- Ein Spielkonto im Simulator behält die Kennung, die es im Konto hat. Dasselbe Spielkonto erkennt der Hub an seinen Nummern: der des Spielers (`game.key`) und denen der Handys, auf denen er spielt (`phones`). Kennen beide Seiten die des Spielers, entscheidet nur sie. Spielen auf einem Handy zwei, sagt dessen Nummer allein nicht, wer gemeint ist: Dann bleibt ein Spielkonto für sich, bis die Nummer des Spielers bekannt ist.
- Seiten und Apps, die noch mit einer früheren Fassung offen sind, laufen weiter. Überschreiben sie etwas, das sie nicht kannten, arbeitet das Gerät es wieder ein, von dem es kam.
- **Neuer Schlüssel mit Teams, einer Liste oder mehreren Teilen?** Die Art in `KIND` in `hub/account.js` eintragen und einen Fall in `abgleich-vereinigen-test.mjs` ergänzen. Ohne Eintrag gilt er als unteilbar. Das ist sicher, aber zwei Änderungen daran sind dann immer ein Widerspruch. Reine Einstellungen und Ansichten gehören in `QUIET`. Schreibt eine App ihren Schlüssel schon beim Öffnen von selbst (der Diamanten-Rechner rechnet den Stand auf heute hoch, Peak legt ein Meta-Team ab), muss die Art das erkennen. Sonst sieht Nachsehen wie eine Änderung aus. Kommt später ein Feld dazu, gehört der Blick in `KIND` auch dazu: Stimmt es nur zusammen mit anderen (wie der Server mit den Diamanten), kommt es in deren Satz (`unit`), eine Liste bekommt ihre eigene Art. Und stellt die App Stände von früher um, dürfen die ergänzten Felder nicht als Änderung zählen (wie die Tickets im Diamanten-Rechner): In `abgleich-vereinigen-test.mjs` läuft dafür sein echtes `heal` mit. Ist ein Stand von früher dabei, gibt ihm der Abgleich dessen Zeilen von damals mit (`alt`), denn nur damit erkennt `heal`, ob jemand etwas eingetragen hatte.

**Mehrere Tabs und offene Apps im selben Browser:** CC, Peak und Wiki halten ihren Stand im Speicher und schreiben ihn bei jeder Änderung ganz zurück. Was ein anderer Tab oder der Abgleich inzwischen geändert hat, wäre damit weg. Auf Geräten mit Konto verhindert das `hub/login.js` zusammen mit `mend()` in `hub/account.js`:

- `hub/login.js` hört am localStorage der Apps mit und weiß, welchen Stand jede kennt. Schreibt eine über etwas, das sie nicht kennt, kommt beides zusammengeführt in den Speicher. Die App zeigt das Neue, wenn sie das nächste Mal lädt.
- Zwei Tabs laufen meist in eigenen Prozessen und können im selben Augenblick speichern. Ein leeres Fenster daneben hört, in welcher Reihenfolge der Browser alles geschrieben hat. Wer zuletzt geschrieben hat, holt nach, was er dabei überschrieben hat. Schreiben beide denselben Text, meldet der Browser das nur einmal. Ob es der des anderen war, zeigt der nächste Punkt.
- Bekannte Lücke: Speichert ein Tab in demselben Augenblick, in dem ein anderer gerade etwas aus dem Konto einspielt, und wird er noch in derselben Zehntelsekunde geschlossen, kann er nichts mehr nachholen. In 1.000 Zufallsläufen, die genau solche Augenblicke suchen, ging so einmal ein Team verloren.
- Fehlt dem anderen Tab etwas, hat er es gelöscht oder nur noch nicht gekannt. Darum steht unter `hfh:acct:way` zu jedem Stand, woraus er entstanden ist (nur Prüfsummen, die letzten 60, bleibt im Browser).
- Diesen einen Eintrag schreibt jeder Tab ganz. Speichern zwei im selben Augenblick, überschreibt einer, was der andere dort eben eingetragen hat. Darum führt jeder Tab dazu ein eigenes Blatt, das kein anderer überschreibt: `hfh:acct:way:<zufällige Kennung des Tabs>` mit seinen letzten 20 Ständen. Es steht vor dem Stand selbst im Speicher. Der Code dafür liegt in `hub/account.js` (`leaf`, `peers`), `hub/login.js` ruft ihn nur auf: Was dort steht, lädt jeder Besucher, und die Wiki-Startseite ist an ihrer Grenze (`tools/hub/leicht-wiki-test.cjs`). Beim Öffnen räumt ein Tab Blätter weg, die über eine Stunde alt sind, und lässt höchstens die 16 jüngsten stehen. Ohne Blatt (frühere Fassung, Seite ohne Hub) gilt wie vorher: Ist das eigene Speichern über eine Sekunde her, hat es der andere gekannt.
- So ging am 31.12.2026 ein eben gebautes Team verloren, in beiden Tabs und im Konto, ohne Sicherung (mit gebremstem Prozessor in 1 von 12 Läufen): Beide speicherten zugleich, der eine überschrieb dabei das Team des anderen und dessen Eintrag zur Herkunft. Auf einem ausgelasteten Computer kommen die Meldungen des Browsers erst nach Sekunden an, so lange holt es niemand zurück. Speicherte der andere in dieser Zeit wieder, fand er zu dem fremden Stand keine Herkunft, hielt sein Team nach der Sekunden-Regel für gelöscht und schrieb es weg. `abgleich-langsam-test.cjs` stellt genau das im echten Browser her (ohne die Blätter 4 von 4 Läufen rot) und bremst danach den Prozessor wirklich, in `abgleich-geraete-test.mjs` ist es die Gruppe „Zwei Fenster auf einem ausgelasteten Computer“.
- Der zweite Weg (1.1.2027, bei GitHub einmal im Test `gleichzeitig` passiert, in der nachgebauten Welt in 3 von 300 Zufallsläufen): Beide speichern zugleich, A überschreibt B. B hört das, speichert aber selbst weiter und überließ das Nachtragen darum dem „späteren Schreiber“. A hatte inzwischen seine App neu geladen, aus einem Speicher ohne das Team von B, und weitergespeichert: Für A war alles in Ordnung, für B war A zuständig, und was nur B noch kannte, war weg. Seitdem trägt jedes Fenster immer selbst nach, was es überschrieben hat, und überlässt dem anderen nur den eigenen Stand (`mend`). Wächter: `abgleich-zweifenster-test.mjs` mit 67 festen Zufallsläufen. Was er nicht abdeckt, steht über `laufFenster` in `abgleich-geraete-test.mjs`: Braucht die Abschrift des Speichers 30 ms je Eintrag, sind noch 5 von 300 Läufen rot.
- Die beiden Einträge des Simulators (`profiles` und `accounts`) gelten nur zusammen. `hfh:acct:sum` zeigt den anderen Tabs, ob sie schon beide haben, `hfh:acct:ids`, welches Spielkonto eine neue Kennung bekommen hat.
- Abgeglichen wird immer nur in einem Tab zur gleichen Zeit (Web Lock `hfh:acct`).

**Zwei Konten im selben Browser:** Jede Anfrage nennt das Konto, das die Seite zeigt (`uid`). Hat sich in einem anderen Tab inzwischen jemand anders angemeldet, antwortet der Dienst 409 `other_account`, nichts passiert, und das Fenster zeigt das andere Konto. Die offenen Apps der anderen Tabs laden gleich neu. Bis dahin nimmt der Hub von ihnen nichts mehr an, denn sie zeigen noch den Stand des vorigen Kontos. Das Zeichen dafür ist die Zeit vorn in `hfh:acct:way`. Sie steht als `line` auch im Abgleich-Zustand (`hfh:acct:2` und `hfh:acct`): Ein Zustand, der noch zur Anmeldung davor gehört, gilt nicht. `hfh:acct:2` wird bei so einem Wechsel zuletzt geschrieben: Dann ist alles da. Bricht der Wechsel mittendrin ab (Tab geschlossen), holt ihn ein offener oder der nächste Tab nach. Wem gehört, was dann hier steht, weiß niemand mehr sicher: Es fragt wie bei einem anderen Konto, und bei „Mit den Daten meines Kontos“ ist weg, was seitdem nur in diesem Browser geändert wurde. Dafür muss der Browser genau in diesem Augenblick abstürzen. Passt der Zustand nicht mehr in den Speicher, gilt der kurze (`hfh:acct`), für den der lange Platz macht.

**Grenzen:** 1 MB je Eintrag, 10 MB je Konto. Was größer als 1 MB ist, bleibt in diesem Browser und liegt mit in den Sicherungen. Sitzung 180 Tage (verlängert sich bei Benutzung). Dieser Dienst speichert Discord-ID, Anzeigename, Avatar-Kennung und die Hub-Daten. Kein Passwort, keine E-Mail, kein Discord-Token. Was Client, App, Community und Bot dazu speichern, steht in `chat-api/konto.js` und für alle verständlich auf `/legal/`.

## Konto löschen und Daten herunterladen (23.12.2026)

- **Löschen** (`POST /api/acct/delete`): erst lesen, welche Tabellen und Spalten es gibt, dann alles in einem einzigen `db.batch()`. Das ist ganz oder gar nicht und zählt bei Cloudflare als eine Abfrage (kostenloser Tarif: 50 je Aufruf). Geht etwas schief, antwortet der Dienst mit `500 {"error":"not_deleted"}`, es ist noch alles da, und man bleibt angemeldet und kann es noch einmal versuchen. 25 Sekunden später läuft dasselbe noch einmal für Anfragen, die beim Löschen gerade noch unterwegs waren. Hat sich die Person inzwischen neu angemeldet, passiert dabei nichts.
- **Die Zähler für die Tageslimits gelten bis zum Ende des Tages weiter,** auch wenn man sich gleich neu anmeldet. Danach löscht `chat-api/limit.js` sie.
- **Was anderen gehört, bleibt:** Ein Club geht samt Namen an ein anderes Mitglied, der Platz in der Bestenliste an den neuen Besitzer des Spielkontos, und an Beiträgen anderer ändern sich nur die Zähler, wo die Person geantwortet hatte. Vorschläge an Emder bleiben ohne Namen und Konto stehen.
- **Herunterladen** (`GET /api/acct/export`): `?list=1` liefert alle kleinen Tabellen und eine Liste der Seiten und Dateien, `?t=…&a=…&b=…` eine Seite, `?f=…&n=…` ein Stück einer Datei (Sicherungen, Mitschnitte, Bilder). So bleibt jeder Aufruf klein, auch bei einem vollen Konto. `hub/account.js` setzt daraus eine Datei zusammen. Schlüssel, Prüfwerte von Anmeldungen und Daten anderer stehen nicht darin. Am Tag darf ein Konto dafür höchstens 200.000 Zeilen der Datenbank für die Listen ansehen und 200.000 für die Teile, danach kommt `429 {"error":"limit"}`.
- **Neue Tabelle mit Daten von Leuten?** `loeschen-test.mjs` findet jedes `CREATE TABLE` in `functions/` und `chat-api/` und bleibt rot, bis die Tabelle in `chat-api/konto.js` steht (oben dort steht, in welche Liste) und in `konto-daten.mjs` benutzt wird. Danach die Texte auf `/legal/` nachziehen, `export-legal-test.mjs` vergleicht dort Fristen, Knöpfe und Cookies mit dem Code.

**Nur auf fly-high-hub.pages.dev:** Die Worker-Adresse (workers.dev) hat keine Functions. Dort führt der Knopf zur Hauptadresse.

## Einrichtung (einmalig, Emder)

1. **Discord-App anlegen:** https://discord.com/developers/applications → *New Application* → Name „Fly High Hub“ → *Create*.
   (Die App des HFH-Discord-Bots geht auch; eine eigene ist sauberer.)
2. Links *OAuth2* öffnen:
   - Unter *Client information* die **Client ID** kopieren.
   - *Reset Secret* → **Client Secret** kopieren (wird nur einmal angezeigt).
   - Unter *Redirects* → *Add Redirect* → genau `https://fly-high-hub.pages.dev/api/acct/callback` eintragen → *Save Changes*.
3. **D1-Datenbank anlegen:** Cloudflare Dashboard → *Storage & Databases* → *D1 SQL Database* → *Create Database* → Name `hub-accounts` → *Create*. Tabellen braucht es nicht, die legt die Seite selbst an.
4. **Pages-Projekt verbinden:** *Workers & Pages* → **fly-high-hub** (das Pages-Projekt, nicht der Worker) → *Settings*:
   - *Bindings* → *Add* → *D1 database* → Variable name `ACCOUNTS_DB` → Datenbank `hub-accounts` → *Save*.
   - *Variables and Secrets* → *Add*: `DISCORD_CLIENT_ID` = Client ID (Typ Text). Noch einmal *Add*: `DISCORD_CLIENT_SECRET` = Client Secret (Typ **Secret**). *Save*.
   - Beides für *Production* eintragen.
5. Neu bereitstellen: *Deployments* → beim neuesten Production-Deploy *⋯* → *Retry deployment* (oder auf den nächsten Push warten). Erst dann wirken die Einstellungen.
6. Prüfen: https://fly-high-hub.pages.dev/api/acct/me muss `{"on":true,"user":null}` zeigen. Oben erscheint der Knopf „Log in“.

Abschalten ohne Daten zu verlieren: Variable `ACCT_OFF` = `1` setzen und neu bereitstellen.

## Lokal testen

```bash
npm i wrangler@4 playwright@1          # einmal, irgendwo
node tools/acct/mock-discord.cjs &     # Test-Discord auf 127.0.0.1:8799
# Pages-Vorschau OHNE wrangler.jsonc (die ist für den Worker; mit ihr liefert wrangler bei Seitenaufrufen die 404-Seite statt der Function)
wrangler pages dev <Kopie ohne wrangler.jsonc> --port 8788 --d1 ACCOUNTS_DB=acct-local \
  --binding DISCORD_CLIENT_ID=123 DISCORD_CLIENT_SECRET=test-secret DISCORD_API_BASE=http://127.0.0.1:8799
node tools/acct/e2e.cjs http://127.0.0.1:8788 shots/
```

`DISCORD_API_BASE` wirkt nur mit einer localhost-Adresse, online also nie.

Löschen und Herunterladen in derselben Laufzeit prüfen, mit einem Ausfall mitten im Löschen. Die Kopie bekommt dafür einen offenen Zugang zur Test-Datenbank, darum nie ins Repo und nie online:

```bash
node tools/acct/loeschen-echt.mjs --kopie <Kopie ohne .git und wrangler.jsonc>
# wrangler pages dev wie oben, dazu:
#   --binding HFH_BOT_KEY=kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk CLIENT_ADMINS=d999999999999999999 CAP_ADMINS=d999999999999999999 HELP_STABLE=1.2.60 TESTS_VERIFY=0
#   ANTHROPIC_API_KEY=test ANTHROPIC_API_BASE=<Test-KI auf diesem Rechner>
node --no-warnings tools/acct/loeschen-echt.mjs http://127.0.0.1:8788
```

Passt der Code zu den Tabellen, die es online wirklich gibt? Vor einer Änderung an `chat-api/konto.js` einmal prüfen. Dafür reichen Namen und Spalten, Daten von Leuten braucht es nicht: die Antwort auf `SELECT name, sql FROM sqlite_master WHERE type = 'table'` als JSON speichern (so, wie `wrangler d1 execute --json` sie ausgibt), dann

```bash
node --no-warnings tools/acct/loeschen-echt.mjs --tabellen <Datei>
```
