# HFH Client – gemeinsamer Kosmetik-Dienst

Der HFH Client (Desktop-Programm auf dem PC, im Launcher) meldet sich hier an und veröffentlicht die Kosmetik des Spielers
(Rahmen, Titel, Avatar, Namensfarbe, Skins …) zu seiner Spieler-ID. Andere Clients holen sich die Kosmetik der Spieler,
die sie gerade sehen, und zeigen sie an, dazu das Abzeichen „nutzt HFH Client“.

| Datei | Aufgabe |
|---|---|
| `functions/api/client/[[path]].js` | Pages Function `/api/client/…`: Code-Anmeldung, Token, Profile, `lookup`, Geräteliste. Nutzt dieselbe D1 (`ACCOUNTS_DB`) und Discord-Anmeldung wie die Konten, legt eigene Tabellen `client_*` an. |
| `client/link/index.html` | Seite zum Bestätigen des Codes (englisch). Nach dem Discord-Login kommt man hierher zurück. |
| `client/accounts/index.html` | „My game accounts“: Konto-Mitschnitte je Instanz/Spieler-ID, in CC-Sim oder Peak laden (merkt `hfh:konto:active`), löschen. |
| `client/import/index.html` | Einmal-Übernahme direkt vom Client auf 127.0.0.1 (ohne Hochladen). |
| `tools/client/e2e.cjs` | Ende-zu-Ende-Test (Code, Login, Token, Kosmetik, lookup, Trennen). |

Keine neue Einrichtung nötig: läuft, sobald die Konten laufen (`ACCOUNTS_DB`, `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`).

**Regionen:** `gl` Garena Global, `jp` Garena JP, `pgl`/`pjp` Private Server. Eine Spieler-ID gehört dem Hub-Konto, das sie zuerst einträgt (höchstens 6 je Konto).
**Grenzen:** Kosmetik höchstens 4 KB, Schlüssel `a-z0-9_`, Namensfarbe `#rrggbb`. `lookup` höchstens 200 IDs, 30 s Cache.
**Garena:** Der Client schreibt nur ankommende Daten auf dem eigenen Bildschirm um, an Garena geht nichts.

Test lokal: wie `tools/acct/README.md` (wrangler pages dev aus einer Kopie ohne `wrangler.jsonc`, **im Kopie-Ordner starten**, mit `chat-api/`), dann `node tools/client/e2e.cjs http://127.0.0.1:8788 shots/`.

**Konto-Mitschnitte:** `PUT /api/client/konto` (Token) nach jedem Login, je Hub-Konto und Spieler-ID die letzten 10, höchstens 8 MB je Mitschnitt und 120 MB je Konto, in D1 in Stücken zu 0,9 MB (`client_caps`, `client_cap_parts`). Die Spieler-ID darf keinem anderen Hub-Konto gehören.

## Extras nur für Emder (15.12.2026)

Alle bekommen dieselbe exe. Timer stoppen, CC-KI, Trust-Tools und ähnliche Werkzeuge stecken **nicht** in der exe,
sondern in einem Modul (zip), das nur hier im Dienst liegt (`client_extras`, `client_extra_parts`) und nur an Emders Hub-Konto geht.

- Wer Emder ist, entscheidet nur der Discord-Login des Hubs: sha256 der Hub-Konto-ID in `ADMIN_H` (wie `/api/cap`) oder Variable `CLIENT_ADMINS`.
  Spieler-IDs, Relay-Pakete oder Garena-Daten spielen dabei keine Rolle, deshalb kann sie niemand über ein Relay fälschen.
- Der Client fragt `GET /api/client/extras` mit seinem Token. Nur bei `extras:true` lädt er `extras/get?name=…`, prüft die
  Ed25519-Signatur mit dem eingebauten öffentlichen Schlüssel und lädt das Modul erst dann.
- Hochladen: `PUT /api/client/extras {name, ver, data(base64 zip), sig(base64 Ed25519 über die zip-Bytes)}`, nur Emders Token.
  Signieren nur auf dem PC mit dem Schlüssel aus `D:\HFH\client-signing\`.
- Test: e2e.cjs prüft beide Fälle. Einmal ohne `CLIENT_ADMINS` (Sperre 403), einmal mit `--binding CLIENT_ADMINS=d111111111111111111` (ganzer Weg).

**Freunde (HFH Client):** `functions/api/client/social.js` = `/api/client/social` (Token). `GET` liefert eigenen Freundescode, Freunde mit Status (online = Lebenszeichen in den letzten 150 s, `presence` = Modus/Server/Spieler-ID, nur wenn der Freund Teilen an hat), offene Anfragen und Einladungen (30 Min gültig). `POST op=presence|offline|add|accept|decline|remove|invite|invite_done`. Tabellen `client_social`, `client_friends`, `client_invites`. Höchstens 200 Freunde, 20 Einladungen je 10 Min. Test: `node tools/client/social-test.mjs` (node:sqlite, ohne wrangler).

**Vorschläge (Feedback):** `functions/api/client/feedback.js` = `/api/client/feedback`. Jeder Client-Nutzer kann senden (ohne Anmeldung 5 am Tag, mit Hub-Konto 20; Zähler über Tageshash der IP, IP nicht gespeichert; E-Mail/lange Nummern werden unkenntlich). Liste, Status (neu/gelesen/erledigt), Notiz und Löschen nur für Emder (`ADMIN_H` wie `/api/cap`, oder `CLIENT_ADMINS`). Seite `/client/feedback/` (nur Emder). Nutzer sehen ihre eigenen Vorschläge mit Status über `?mine=1`. Tabelle `client_feedback`. Test: `node tools/client/feedback-test.mjs`.
