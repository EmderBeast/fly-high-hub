# HFH Client – gemeinsamer Kosmetik-Dienst

Der HFH Client (Desktop-Programm auf dem PC, im Launcher) meldet sich hier an und veröffentlicht die Kosmetik des Spielers
(Rahmen, Titel, Avatar, Namensfarbe, Skins …) zu seiner Spieler-ID. Andere Clients holen sich die Kosmetik der Spieler,
die sie gerade sehen, und zeigen sie an, dazu das Abzeichen „nutzt HFH Client“.

| Datei | Aufgabe |
|---|---|
| `functions/api/client/[[path]].js` | Pages Function `/api/client/…`: Code-Anmeldung, Token, Profile, `lookup`, Geräteliste. Nutzt dieselbe D1 (`ACCOUNTS_DB`) und Discord-Anmeldung wie die Konten, legt eigene Tabellen `client_*` an. |
| `client/link/index.html` | Seite zum Bestätigen des Codes (englisch). Nach dem Discord-Login kommt man hierher zurück. |
| `tools/client/e2e.cjs` | Ende-zu-Ende-Test (Code, Login, Token, Kosmetik, lookup, Trennen). |

Keine neue Einrichtung nötig: läuft, sobald die Konten laufen (`ACCOUNTS_DB`, `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`).

**Regionen:** `gl` Garena Global, `jp` Garena JP, `pgl`/`pjp` Private Server. Eine Spieler-ID gehört dem Hub-Konto, das sie zuerst einträgt (höchstens 6 je Konto).
**Grenzen:** Kosmetik höchstens 4 KB, Schlüssel `a-z0-9_`, Namensfarbe `#rrggbb`. `lookup` höchstens 200 IDs, 30 s Cache.
**Garena:** Der Client schreibt nur ankommende Daten auf dem eigenen Bildschirm um, an Garena geht nichts.

Test lokal: wie `tools/acct/README.md` (wrangler pages dev aus einer Kopie ohne `wrangler.jsonc`, **im Kopie-Ordner starten**, mit `chat-api/`), dann `node tools/client/e2e.cjs http://127.0.0.1:8788 shots/`.
