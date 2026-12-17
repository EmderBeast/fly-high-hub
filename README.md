# Fly High Hub

Wiki, CC-Simulator und Peak Challenge für Haikyu!! Fly High auf einer Seite, von Emder.

- `index.html` + `hub/shell.js` + `hub/shell.css`: die Hülle (Umbau 13.12.2026). EINE Navigation für alle drei Apps mit 5 Bereichen (Teams, Karten, Events, Rechner, Für Profis), Bereichs-Übersichten (`#teams`, `#cards`, `#events`, `#tools`, `#pro`), Brotkrumen, Handy-Leiste unten, Sprache und „Profi-Ansicht“ zentral (schaltet „Erweiterter Modus“ in allen Apps). `wiki/`, `cc/` und `peak/` laufen unverändert in iframes; ihre eigene Seitenleiste blendet die Hülle per CSS aus und klickt deren Knöpfe.
- Adressen bleiben `#<app>/<seite>` (Liste `PAGES` in `index.html`, alte deutsche über `OLD`). Neue Menüpunkte: in `PAGES` UND in der Liste `R` in `hub/shell.js` (Bereich, Gruppe, Name, Kurzbeschreibung DE/EN) eintragen. Kurzadressen (`#players`, `#cc-simulator` …) in `ALIAS`.
- Leiste oben (17.12.2026): „Team Builder“ steht fest neben Start (PC) und als zweiter Knopf in der Handy-Leiste (`TB` in `hub/shell.js`). Bereich Teams hat feste Spalten (`COLS`): Gruppe `cc` links, `peak` rechts, `both` darunter. Neue Team-Seite = in `R` eine dieser drei Gruppen eintragen. CC- und Peak-Fassung einer Seite stehen einzeln im Menü, der Schalter CC | Peak oben (`TWIN`) bleibt. Im Menü zusammengelegt (`MERGED`) sind nur Release-Plan und Peak-Regeln. Hinter den Bereichen steht fest der Reiter „Client“ (`CL`, führt auf `/client/download/`). Die Download-Seite hat unten „Older versions“ (Liste `OLD` in der Seite): bei jeder neuen Client-Version die bisherige dort oben eintragen, nur Versionen ab 1.2.10.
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

## „For you“, Banner-Wert, JP-Vorschau, Meta-Bericht, Bestenlisten, Team-Kurzlinks (15.12.2026)
Emder: „Was wären gute Ideen, damit Leute nicht HFH Builder oder valkren, sondern meine Seite benutzen?“ → alles gebaut.
- App `me/` (Tab `me` in `TABS`/`PAGES`, Einträge in `R` in `hub/shell.js`): `#me/for-you` (bestes CC-/Peak-Team aus deinen Karten, die Karte mit dem größten Gewinn, Ein-Klick-Import vom HFH Client), `#me/banners` (lohnt sich das Banner für dein Konto, Diamanten/Pity aus `hfh:konto:res`), `#me/jp-preview` (JP-only-Karten mit Termin oder Schätzung), `#me/meta` (Wochenbericht), `#me/leaderboard`.
- Bewertung immer mit dem **eigenen Bestteam je Karte** (Tierliste v2 `HFH.TIER2`), nie per Tausch ins Meta-Team. Ein Team zählt als spielbar, wenn die 6 Startspieler da sind; Gewinne unter 1 % werden nicht gezeigt (Messgenauigkeit). Deine Karten = `hfh:own` + CC „Mein Account“ (+ N/R auf Wunsch).
- Daten: `node tools/me/build.cjs` → `me/data.js` (aus `cc/index.html`, `peak/`, `wiki/lib/release.js`). Nach neuen CC-/Peak-Ständen oder Release-Plan neu bauen (läuft auch jeden Montag in der Action).
- Meta-Bericht: `node tools/me/meta-report.cjs` vergleicht mit dem Stand vor 7 Tagen aus der Git-Historie → `me/reports/<datum>.json`, `me/reports/index.json`, `discord/meta.json`. GitHub Action `.github/workflows/meta-report.yml` jeden Montag 07:00 UTC. **Discord-Post:** im Repo unter Settings → Secrets → Actions `DISCORD_META_WEBHOOK` (Webhook-URL des Kanals) eintragen.
- Team-Kurzlinks: im CC-Simulator „Team herunterladen“ → „🔗 Link teilen“ (`cc/teamshot.js`) → `POST /api/share` (`functions/api/share/[[path]].js`, D1 `ACCOUNTS_DB`, Tabellen `shares`/`share_rate`, 40 Links je Tag und IP) → `/t/<id>` (`functions/t/[id].js`, Vorschau mit Teambild für Discord) → Hub `#t/<id>` → `cc/sharetake.js` öffnet das Team als neuen Tab. Script-Tag `sharetake.js` in `cc/index.html` bei CC-Updates erhalten.
- Bestenlisten: `functions/api/client/board.js` (`GET /api/client/board?kind=cc|peak|mg&region=gl`, `PUT` mit Client-Token; nur Spieler-IDs mit Client-Profil; cc behält den besten Wert). Der HFH Client muss die Werte schicken.
- Ein-Klick-Import nutzt den Konto-Dienst des HFH Clients (`GET /api/client/konten`, `GET /api/client/konto?id=N`, `hfh:konto:active`), keine eigene Speicherung.
- Teilen-Seiten `me/<seite>/index.html` + Bilder `img/share/me-*.jpg`.

## Anpinnen 📌 (15.12.2026)
- Emder: „auf der Seite auch Sachen anpinnen können“. Ein Speicher für alles: localStorage `hfh:pins` (Liste `{id, h, k, t, img, d}`), läuft übers Hub-Konto mit (`MERGE` in `hub/account.js` vereinigt beim ersten Login). Die alten ★-Seiten aus `hfh:ui.pins` werden beim ersten Start übernommen.
- Arten: `page` (★ unter ⚙️ Anpassen), `art` (Wiki-Artikel), `video`, `pot` (Karte in Perfekte Potentials), `ccteam`/`peakteam` (Kopie des Teams; öffnet als Team-Tab im CC-Simulator über `HFH.ccApi()` bzw. per Team-Link `?team=j…` im Peak-Simulator).
- Knöpfe: 📌 „Anpinnen“ neben „Link kopieren“ oben (pinnt Artikel, aktuelles CC-/Peak-Team oder die Seite), dazu 📌 direkt am Inhalt (Artikel-Überschrift, Video-Kacheln, Karten in Perfekte Potentials). Die Hülle setzt sie selbst ein (`decorate` in `hub/shell.js`, MutationObserver), die Apps bleiben unverändert. Aussehen in `hub/theme.css`.
- Anzeige: Kasten „📌 Angepinnt“ auf der Wiki-Startseite und bei „Für dich“ (↕ Bearbeiten: ▲ ▼ ✕), die ersten 3 in der Leiste oben, Rest unter „📌 +n“, alles unter ⚙️ Anpassen (Ziehen, Lösen). Höchstens 60 Pins.

## Runde Porträts wie im Spiel (17.12.2026)
- Emder: „die Hintergründe der Charaktere … genauso wie im Spiel“. Die Bank im CC- und im Peak-Simulator ist jetzt das Bank-Porträt aus dem Team-Menü des Spiels, nur aus Spielbildern: runder Hintergrund je Seltenheit (N grün, R blau, SR lila, SSR gold, UR rot, SP Kristall), Kopfbild des Spiels (ragt oben über den Kreis), dünner weißer Ring mit weißem Segment unten, Level-Kasten oben links, Positionsabzeichen rechts, Rating-Zeile mit dem Blitz (Zahl wie im Spiel ohne Tausender-Trennzeichen). Kein Ring in Positionsfarbe mehr. Die Plätze stehen so dicht wie im Spiel (111 Einheiten von Platz zu Platz).
- `hub/portrait.js` (`HFH_GP.bench()`, Liste der Karten mit Spiel-Kopfbild) + `hub/portrait.css` (Plätze und Größen aus dem Prefab `NewTeamView`, Knoten `PlayerField7`, als Anteile von 102 Einheiten). Bilder in `img/game/portrait/` (bg1–6, ring, lv, power, pos-*, empty, plus) und `img/game/head/<Karten-ID>.webp`; Quelle: Repo haikyuu-fly-high-server, `client_assets/lineup/` (Zuordnung Karte → Kopfbild in `cards.json`).
- Karten ohne Spiel-Kopfbild zeigen das Hub-Kopfbild im selben Zuschnitt (Stand 17.12.2026 hat jede Karte eins; die JP-only-Karten 5604, 5605, 5703, 5704 kommen aus den JP-Spieldateien, Atlas `ui/public/atlas/photo`, Sprites `head_<ID>`). Neue Karte: Kopfbild nach `img/game/head/` legen und die ID in `HEADS` in `hub/portrait.js` eintragen.
- Kleine runde Köpfe in Listen (Wechsel, Bonds, AI Coach, Inventar, Peak-Meta, Team-Bild) haben denselben Seltenheits-Hintergrund: `HFH.ART.head()` schreibt `data-r`, den Rest macht `hub/portrait.css`.
- Nur-Hub-Änderungen an `cc/index.html` (beim nächsten CC-Stand vom PC erhalten): `<link>`/`<script>` für `hub/portrait.*` nach dem ersten `</style>`, `data-r` in `HFH.ART.head`, der `HFH_GP`-Zweig in `benchHtml()` und in `dragStart()`. In `peak/index.html` dieselben Stellen (dort ohne Zieh-Bild) und Kopfbilder bei den Bond-Partnern. Ohne `hub/portrait.js` zeichnen beide Apps den alten Kreis.
