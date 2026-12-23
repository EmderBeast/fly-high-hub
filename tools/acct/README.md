# Konten (Login per Discord) – Aufbau, Einrichtung, Test

Seit 13.12.2026 können sich Besucher mit Discord anmelden. Danach sind ihre Hub-Daten auf allen Geräten gleich.
Ohne Login ändert sich nichts: alles bleibt wie bisher nur im Browser.

## Teile

| Datei | Aufgabe |
|---|---|
| `functions/api/acct/[[path]].js` | Cloudflare Pages Function unter `/api/acct/…`: Login, Sitzung, Speichern, Export, Sicherungen, Löschen. Legt die Tabellen in D1 selbst an. |
| `hub/account.js` | Browser: Konto-Knopf oben, Konto-Fenster (`#account`), Abgleich des localStorage. |
| `hub/account.css` | Aussehen (wie das Fenster „Anpassen“). |
| `hub/shell.js` | wartet beim Start kurz auf den ersten Abgleich (nur wenn das Gerät angemeldet war) und lädt die Apps neu, wenn Daten von einem anderen Gerät kommen. |
| `tools/acct/e2e.cjs`, `mock-discord.cjs` | Test mit zwei „Geräten“ und einem Test-Discord. |

**Was mitläuft:** alle localStorage-Schlüssel, die mit `hfh`, `peak.` oder `pk-pts-` anfangen (Meine Karten, CC-Simulator mit Teams/Profilen/Konten/Inventar, Peak, Team Builder, Rechner, Pull-Planer, Codes, Anpassen, Sprache, Profi-Ansicht). Nicht: `hfh:acct` (Abgleich-Zustand des Geräts), `hfh:scan:handoff` (Übergabe Scanner→CC), `hfh3in1:*` (zuletzt offener Tab), `hfhchat:*`. Neue Daten einer App laufen automatisch mit, wenn ihr Schlüssel so anfängt.

**Erster Login auf einem Gerät:** Nur auf einer Seite vorhanden → wird übernommen. Gleich → nichts. Unterschiedlich: Meine Karten, Codes-Häkchen, Team-Builder-Liste und Pull-Planer-Wünsche werden vereinigt. Einstellungen (Sprache, Anpassen, Profi-Ansicht …) nimmt das Konto. Bei allem anderen (z. B. CC-Teams) fragt ein Fenster: Konto-Stand oder Stand dieses Geräts. Vorher legt der Hub immer eine Sicherung des Geräte-Stands im Konto an (bei Wahl „Gerät“ zusätzlich eine des Konto-Stands). Sicherungen lassen sich im Konto-Fenster zurückholen (höchstens 10, die älteste fällt weg). Klappt dabei etwas nicht (Netz weg, Dienst gestört), lädt das Gerät nichts hoch und holt die erste Anmeldung später nach (`tools/acct/erst-test.mjs`).

**Danach:** Änderungen gehen nach wenigen Sekunden hoch. Andere Geräte holen sie beim Öffnen, beim Zurückkehren in den Tab und alle 90 s. Haben zwei Geräte denselben Eintrag geändert, gewinnt die letzte Änderung.

**Grenzen:** 1 MB je Eintrag, 10 MB je Konto. Sitzung 180 Tage (verlängert sich bei Benutzung). Gespeichert werden Discord-ID, Anzeigename, Avatar-Kennung und die Hub-Daten. Kein Passwort, keine E-Mail, kein Discord-Token.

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
