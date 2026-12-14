# Fly High Hub

Wiki, CC-Simulator und Peak Challenge für Haikyu!! Fly High auf einer Seite, von Emder.

- `index.html` + `hub/shell.js` + `hub/shell.css`: die Hülle (Umbau 13.12.2026). EINE Navigation für alle drei Apps mit 5 Bereichen (Teams, Karten, Events, Rechner, Für Profis), Bereichs-Übersichten (`#teams`, `#cards`, `#events`, `#tools`, `#pro`), Brotkrumen, Handy-Leiste unten, Sprache und „Profi-Ansicht“ zentral (schaltet „Erweiterter Modus“ in allen Apps). `wiki/`, `cc/` und `peak/` laufen unverändert in iframes; ihre eigene Seitenleiste blendet die Hülle per CSS aus und klickt deren Knöpfe.
- Adressen bleiben `#<app>/<seite>` (Liste `PAGES` in `index.html`, alte deutsche über `OLD`). Neue Menüpunkte: in `PAGES` UND in der Liste `R` in `hub/shell.js` (Bereich, Gruppe, Name, Kurzbeschreibung DE/EN) eintragen. Kurzadressen (`#players`, `#cc-simulator` …) in `ALIAS`.
- Globale Suche `search/` (Strg+K, Knopf oben): Index neu bauen mit `node tools/search/build-index.cjs` nach jedem Wiki-Datenupdate, siehe `search/README.md`.
- Backup vor dem Umbau: Branch `backup/vor-umbau-2026-12-13` (Stand 20d3e7d).
- Läuft als statische Seite auf Cloudflare Pages (kein Build-Schritt, Ausgabeordner `/`).
- Jeder Push auf `main` ist nach etwa einer Minute live.

Hinweis: `wiki/_pack/img0.js` ist hier leer, die Wiki-Bilder liegen als echte Dateien in `wiki/img/`.

Nach jedem neuen CC-Stand einmal `python3 tools/cc-schlank.py` laufen lassen: holt die eingebetteten Bilder aus `cc/index.html` nach `cc/img/x/` und drei große Teile nach `cc/data/`, die erst bei Bedarf laden: den Potential-Guide-Text (beim Öffnen des Guides), die Liste „Was ist neu“ (beim Öffnen der Seite oder wenn das Neuigkeiten-Fenster etwas zeigt) und die 3D-Ansicht des Matches (beim Einschalten von 3D). Das Skript sagt, was es gefunden hat; steht dort „Code-Stellen nicht gefunden“, bleibt der Teil eingebettet und das Skript muss an den neuen Stand angepasst werden. Achtung: Kleine Korrekturen, die direkt in `cc/index.html` gemacht wurden (z. B. Handy-Layout, Übersetzungen), gehen bei einem neuen Stand vom PC verloren, wenn sie dort nicht auch eingebaut sind. Spart gut die Hälfte der Ladezeit, ändert keine Werte. Für Peak entsprechend `tools/peak-schlank.py`.

## Chat "Frag den Bot"

- Knopf oben rechts öffnet `chat/chat.js` (Fenster), das fragt die Cloudflare Pages Function `functions/api/chat.js` (`/api/chat`).
- Gleiche KI und gleiches Wissen wie der Discord-Bot. Werkzeuge im Web: search_wiki, Diamanten- und Gacha-Rechner (keine Simulationen, keine Bilder).
- Wissen neu bauen, wenn sich das Bot-Wissen ändert: `node tools/chat-wissen.cjs "D:\2nd Brain\hfh-discord-bot"` → schreibt `chat-api/daten.js` und `chat-api/prompt.js`, dann committen.
- Geheimnis und Einstellungen nur in Cloudflare (Pages → Settings → Variables and Secrets): `ANTHROPIC_API_KEY` (geheim), optional `CHAT_PER_VISITOR` (15), `CHAT_PER_DAY` (300), `CHAT_MODEL`, `CHAT_EFFORT`, `CHAT_OFF=1` zum Abschalten. KV-Bindung `CHAT_KV` (Namespace `hub-chat`) für die Tageszähler. Neue Variablen wirken erst ab dem nächsten Deploy.

## Konten (Login per Discord, 13.12.2026)
- Knopf „Log in“ oben öffnet `#account`. Nach dem Login laufen alle Hub-Daten aus dem localStorage (Schlüssel `hfh…`, `peak.…`, `pk-pts-…`) über die Pages Function `functions/api/acct/[[path]].js` in eine D1-Datenbank und auf alle Geräte. Browser-Teil: `hub/account.js` + `hub/account.css`.
- Ohne die Einstellungen in Cloudflare (`ACCOUNTS_DB`, `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`) bleibt der Knopf unsichtbar und alles läuft wie bisher.
- Einrichtung Schritt für Schritt, Regeln beim Zusammenführen und lokaler Test: `tools/acct/README.md`.
- Neue App-Daten laufen automatisch mit, wenn ihr localStorage-Schlüssel mit `hfh`, `peak.` oder `pk-pts-` anfängt. Gerätezustände, die nicht mitlaufen sollen, in `EXCL` in `hub/account.js` eintragen.

## Automatischer Seitentest
Bei jedem Push auf `main` und bei jedem PR öffnet die GitHub Action „Hub smoke test“ (`.github/workflows/smoke.yml`) alle Unterseiten aus `PAGES` in `index.html` (39 Stück) mit [Playwright](https://github.com/microsoft/playwright) und schlägt fehl, wenn auf einer Seite ein JavaScript-Fehler kommt (auch in Wiki/CC/Peak-Rahmen). Lokal: `node tools/smoke/smoke.cjs` (braucht `playwright`; `ONLY=wiki,cc` nur bestimmte Tabs, `WAIT=ms` Wartezeit je Seite). Neue Menüpunkte in `PAGES` werden automatisch mitgetestet.

### Menüleiste oben und Anpassen (13.12.2026)
- PC/Tablet: obere Leiste `nav#bar` mit Start, Bereichen (Aufklapp-Menü je Bereich) und angehefteten Seiten; links nur die Seiten des aktuellen Bereichs. Handy unverändert (Schublade + Leiste unten).
- `hub/theme.css` = gemeinsamer Look, wird in jede App im Rahmen geladen. Die Hülle setzt am `<html>` jeder App `data-hub-app/theme/acc/size`; alle Apps nutzen dieselben Variablen (`--accent`, `--surface` …).
- ⚙️ Anpassen speichert in localStorage `hfh:ui` (theme hall|plain|light, acc, size s|m|l, menu top|both|side, hide = ausgeblendete Seiten, pins = angeheftete Seiten). Ausgeblendetes gilt nur ohne Profi-Ansicht (`hfh:pro`), Adressen bleiben erreichbar. Vorauswahl: Bereich „Für Profis“ aus.

## Installierbare Web-App (PWA, 13.12.2026)
- `manifest.webmanifest` (Name, Farben, Symbole in `img/app/`, Kurzbefehle CC/Peak/Team-Builder/Scan), eingebunden in `index.html`.
- `sw.js` (Service Worker, Bereich `/`): Seiten/JS/CSS/Daten immer zuerst aus dem Netz, Cache nur als Ersatz ohne Internet; Bilder/Modelle erst aus dem Cache (max. 1500). Vorab nur die kleine Hülle, Wiki/CC/Peak erst nach dem ersten Besuch. **Nie** über den Service Worker: `/api/*` (Discord-Login, Konto-Sync, Chat), `/chat-api/*`, `/tools/*`, `/wiki/vid/*`, Range-Anfragen, fremde Seiten. Neue Fassung: `VERSION` in `sw.js` hochzählen (räumt alte Caches). Abschalten zum Testen: `?nosw` an die Adresse.
- `hub/pwa.js`: meldet `sw.js` an; Knopf „📲 App installieren“ oben (PC, nur wenn der Browser die Installation anbietet), am Handy eine Leiste über der unteren Navigation („Später“ = 14 Tage Ruhe, Merker `pwa:later`), am iPhone eine Anleitung (Teilen → Zum Home-Bildschirm, „Nicht mehr zeigen“ = `pwa:hide`). Die Merker beginnen nicht mit `hfh`, laufen also nicht übers Konto mit.
- Ein Bild unter gleichem Namen ersetzt: kommt bei Installierten erst nach `VERSION`-Wechsel an, deshalb wie bisher neuen Dateinamen nehmen.
