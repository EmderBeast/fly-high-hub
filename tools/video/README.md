# Hub-Videos (Vorlage)

Alle Hub-Videos sehen gleich aus und klingen gleich. Vorbild ist der Stil gängiger HFH-Erklärvideos auf YouTube: Motion Graphics aus Spielgrafiken, keine KI-Bilder, keine Anime-Clips.

## Stil (fest, nicht pro Video ändern)
- **Look:** cremefarbenes Papier mit feinem Punktraster, Sanddüne unten, Wasserzeichen „FLY HIGH HUB by Emder“ oben rechts, Untertitel unten (schwarzer Balken).
- **Bausteine** (`engine.html`, Feld `kind`):
  - `tag`: schwarzes Etikett, Szenen-Überschrift oben links (x 120, y 110). `white: true` = weiß.
  - `big`: große Titelzeilen, letzte Zeile orange.
  - `chip`: weißer Aufkleber mit farbigem Kopf (`color`: leer = orange, `p` lila = Gacha, `g` grün, `b` blau = Memory/Winter, `r` rot = Warnung, `k` schwarz).
  - `stamp`: schräger grüner (oder `red`) Stempel für Fazit/Betonung.
  - `card`: SP-Karte (wiki/img/half/<id>) mit Namensschild `name` + `sub`.
  - `photo`: Polaroid mit Klebestreifen, `src` relativ zu wiki/img (Memories `mem/…`, Event-Hintergründe `ev/bg/…`), `label` lila.
  - `court`: Taktikfeld (links eigenes Team, rechts Gegner), `tokens: [{side:"L"|"R", pos:1-6, id, name, hl}]` mit Köpfen aus wiki/img/head, `awakeAt` (s) färbt das Feld gelb (Awakening).
  - `timeline`: Datumsleiste mit `ticks` [[Text, Datum, oben?]], füllt von `fromMark` bis `mark`.
  - `img`: freies Spielbild (`src` relativ zu wiki/img, `size` Breite), z. B. Schulwappen `mg/s1`–`s8`, `mg/vs`.
  - `logo`: Hub-Logo.
  - Für jedes Element: `x`, `y` (1920×1080), `at` = Sekunde in der Szene, zu der es erscheint (passend zum gesprochenen Wort), oder `atF` = Anteil der Sprechzeit (0–1, z. B. Position des Worts im Text), optional `anim` (left/right/up/pop/stamp), `rot`.
- **Gleichlauf Bild und Ton (Regel, Emder 13.12.2026):** Was gesagt wird, erscheint auch auf dem Bild, und zwar kurz BEVOR es gesagt wird (Standard 0,4 s, `lead` im Video-JSON). Nichts zeigen, was (noch) nicht gesprochen wird; Skills, Bonds, Memories, Karten, Zahlen und Teams kommen genau mit ihrem Satz.
  - Am besten `cue: "Wort oder Satzteil"` (muss genau so im `say` stehen) statt fester `at`-Sekunden. `atF` (Anteil am Text) geht auch: die Engine rechnet es über die echten Satz-Zeiten um. `at` nur für Titel, Logo und Elemente, die ab Szenenbeginn stehen.
  - So geht es: `tts.py` spricht jede Szene Satz für Satz (lange Teilsätze an Komma/Semikolon getrennt), nimmt je Teilsatz die längere Stimme und füllt die kürzere mit Stille auf. Beide Stimmen haben dadurch dieselben Startzeiten (`timing.json` → `cues` [{c Zeichen, t Start, d Dauer}]), ein Bild passt für beide Fassungen. `CHUNK_SPEED` (Standard 1,08) gleicht aus, dass Kokoro einzelne Sätze langsamer spricht; die Länge bleibt wie früher.
- **Rang-Farben (Emder 13.12.2026):** Kartenrahmen (`card`) und Kreis hinter dem Kopf (`court`-Token) kommen immer aus der Seltenheit der Karte laut Spieltabelle (`hex_<Rang>`/`circle_<Rang>` aus wiki/img/ui: UR rot, SSR orange, SR lila, R blau, N grün, SP bunt), nie fest. `make.cjs` gibt `RAR` an die Engine und startet vorher `check-rar.cjs` (Karte bekannt, Bild da, Name passt zur Karte, Rang im Untertitel stimmt); bei Abweichung bricht der Render ab. Ohne Halbbild zeigt die Karte den Kopf.
- **Wiki ohne CC (Emder 13.12.2026):** Videos im Wiki (Spielerseiten, Events, Allgemeines) erklären nur die Karte bzw. das Thema, keine CC-Teams oder CC-Rechnungen. Club Contest und Peak haben eigene Videos (`mode: "cc"`/`"peak"` in `EVVID`, Seiten CC-Videos und Peak-Videos).
- **Team-Videos: Pflichtteile (Emder 16.12.2026):** Jedes Team-Video (CC und Peak, getrennt) zeigt mit Sim-Zahlen (Δ Punkte, Spielanzahl):
  1. je Spieler die beste Memory bei **Tier 1 und Tier 5** (und sagt, wenn es nur Rauschen ist),
  2. **Resonanz-Fokus** (wen zuerst hochziehen, ab welcher Stufe es reicht),
  3. **Potentials nach Wichtigkeit** (wo Max-Potential zählt, wo „gut genug“ reicht),
  4. **Bond-Stufen**, 5. **Libero-Wahl** bei niedriger und hoher Investition + wen er wann ersetzt,
  6. **Budget-Fassung** (fehlt eine SP: bester Ersatz und Verlust), 7. **Konter** (Peak: Specialty je Gegner, CC: Aufstellung je Bosstyp),
  8. **Upgrade-Reihenfolge** (Reso, Memory, Potential, Bond).
  Peak-Rechnung: `tools/peak/teamvid/` (LIESMICH.md), Peak-Teams immer als Abwehr. Vorlage: `gen/peak-nekoma.cjs` (v2, 16.12.).
- **Ablauf:** 1. Szene Titel (`big` + `tag` mit Zeitraum + Karten), Mittelteil, letzte Szene Outro (`big` „… on Fly High Hub“, `tag` weiß mit Adresse, `chip` rot „Note“, `logo`). Satz am Ende: „See you on the court!“.
- **Stimme:** Englisch, nur Frauenstimme Kokoro `af_heart` (Tempo 1,05). Die Männerstimme (`bm_george`) und die Stimmenwahl auf der Seite sind seit 17.12.2026 entfernt (Emder: Seite minimalistischer, spart ~1/3 Renderzeit). Datei heißt weiter `<id>-f.mp4` bzw. `<id>/f.m3u8`, damit alte Links gehen.

## Look v3 (Valkren-Stil, Emder 16.12.2026)
`"style": "v3"` im Video-JSON schaltet den neuen Look ein; ohne das Feld bleibt alles wie bisher (alte Videos rendern gleich).
- Graues, wolkiges Papier mit Punktraster-Flecken, Titel in Archivo Black (`fonts/archivo.ttf`), Infotexte in Space Mono Bold (`fonts/spacemono.ttf`, beide OFL), Großbuchstaben.
- `card` zeigt die Chibi-Ganzkörperfigur aus dem Spiel (`wiki/img/q/<id>.webp`, Feld `Qpicture` in playerlist) mit weißem Aufkleberrand. Ohne Chibi (JP-only-Karten) bleibt der Rang-Rahmen.
- Skill-Icons der Karte: `wiki/img/skic/<id>_<1-4>.webp` (skilllist `skillicon`, ID = Karte·1000 + Skill·100 + 1). `tag` und `chip` nehmen `icon: "<id>_<n>"`.
- `chip`: `color: "g"`/`"r"` = volle grüne/rote Box, `num: 1` = nummerierter Schritt. Neuer Baustein `morale` (Moral-Balken, `from`/`to` 0–1, `toCue`, `marks`). `court`-Token können `buff` tragen (grünes Schildchen).
- Szene `focus: true`: sobald der nächste Chip kommt, werden die vorherigen blasser (alle paar Sekunden ändert sich etwas). `keep: true` am Chip verhindert das.
- Wischblende nur bei Szenen mit `chapter: true`, sonst weicher Übergang. Untertitel kleiner (Space Mono), Wasserzeichen klein unten rechts.
- Generator: `STYLE=v3 MODE=card node gen/sp.cjs <id> <datum>` → id endet auf `-v3`.

## Bauen
1. Neue Datei `videos/<id>.json` (Vorlage: `videos/global-roadmap-2026-12-v2.json`). Je Szene `say` (Sprechtext) und `els`.
2. Kokoro-Modell (`kokoro-v1.0.onnx`, `voices-v1.0.bin` aus den Releases von [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx)) in einen Ordner legen, `pip install kokoro-onnx soundfile`.
3. Standbilder prüfen: `STILLS=2,15,30 node tools/video/make.cjs tools/video/videos/<id>.json <kokoro-ordner>` → `tools/video/build/<id>/still-*.png`.
4. Video: dasselbe ohne `STILLS` (Playwright + ffmpeg, ~3 Min). Schreibt `wiki/vid/<id>-f.mp4`, `<id>.jpg` (Vorschau, Sekunde `poster`). Neuer Text → `TTS=1` setzen, sonst wird die alte Stimme wiederverwendet. Lange Videos: `PAR=4` rendert die Bilder in 4 Seiten nebeneinander und fügt die Teile ohne neues Kodieren zusammen (nicht für HQ-Videos).
5. Auf der Seite eintragen: `EVVID` in `wiki/lib/wiki.js`.
6. Windows (Render-Station auf dem PC): `make.cjs` nimmt dort `python` (oder `PYTHON`), legt Junctions statt Symlinks an und setzt `PYTHONUTF8=1`. ffmpeg muss im PATH sein.
7. Ein geändertes Video bekommt eine neue `id` (z. B. `-v2`), weil Browser `/wiki/vid/*` 7 Tage zwischenspeichern.

Wo die Videos liegen (seit 22.12.2026): in Cloudflare R2, nicht mehr im Repo. Adressen unverändert (`/wiki/vid/…`), `functions/wiki/vid/[[path]].js` liefert sie aus (auch Range zum Spulen).
- **Neues Video:** wie bisher nach `wiki/vid` legen und auf main bringen. Der Workflow „Discord videos“ baut die Discord-Fassung, kopiert alles nach R2, vergleicht jede Datei und nimmt sie danach aus dem Repo. Vorschaubilder (.jpg) bleiben im Repo.
- **Vorhandenes Video bearbeiten:** `node tools/video/r2.cjs pull <id>` holt es zurück nach `wiki/vid`.
- **Liste aller Videos:** `tools/video/r2.json`. Werkzeuge fragen über `tools/video/vidfiles.cjs`, nie direkt in `wiki/vid`.

## Generatoren (Videos aus Daten, gleicher Stil)
- `gen/cc-best.cjs g|jp` → Bestteam-Video CC (cc/index.html: BEST_B_*, BEST_WHY, HFH.VERSION). Rechnung: 400 Spiele je Team, jede Karte auf jedem Platz (16 Spiele, beste 8 mit 200 Spielen), jeder Skill aus (300 Spiele), gleiche Seeds. Je Gegner: Schlüsselspieler, beste Alternative mit Verlust in %, fehlender Skill.
- `gen/sp.cjs <karten-id>` → SP-Video (Skills/Resonanz/Bond aus wiki/lib/hfh-data.js, Kurzfassung von Hand in `gen/sp-text.json`; CC-Zahlen aus BEST_WHY; Termin aus wiki/lib/release.js, Global-Schätzung = Japan + LAG wie im Wiki).
- `gen/tour.cjs [datum]` → Willkommensvideo/Hub-Rundgang (Startseite oben, EVVID page "home-top"; Screenshots wiki/img/vidx/tour-*.webp).
- **HQ (`"hq": true` im Video-JSON):** 60 fps, `zoom: [{cue, x, y, s}]` an `photo` (Kamerafahrt auf eine Bildstelle, x/y 0–1), langsames Hineinfahren, eigene Musik + Geräusche aus `music.py` (selbst erzeugt, keine Lizenz), Musik duckt unter der Stimme. Fast immer > 24 MB → HLS.
- `gen/client.cjs [version] [datum]` → Vorstellungsvideo HFH Client (nur Funktionen der öffentlichen Fassung laut client/download/; Bilder wiki/img/vidx/client-*.webp; neue Version = Szenen/NEXT anpassen, neue id, Link in client/download/index.html umstellen).
- `gen/peak-best.cjs` → Peak-Bestteam-Video (lädt peak/index.html mit Playwright, Rangliste wie die Meta-Seite; Abstand zum zweitbesten Team und was es anders macht).
- Neue Sim-Version → Generator erneut laufen lassen (die id enthält die Version, also neue Datei und neues Video).

## Wissen für Bot und Web-Chat
Nach jedem neuen Video: `node tools/video/vid-wissen.cjs`
- trägt alle fertigen SP-Videos (`wiki/vid/sp-*.mp4`) in `SPVID` in wiki/lib/wiki.js ein (erscheinen auf der Spielerseite),
- baut `wiki/lib/vidmeta.js` (Länge, Datum, Schulen, Server je Video für Filter und Sortierung der Videoseiten; einzeln: `node tools/video/vid-meta.cjs`),
- baut das Wissen von Bot und Web-Chat neu (`tools/wissen/build.cjs`, Videos: `tools/wissen/videos.cjs`). Lange Videos stehen dort in Teilen, jeder mit seinen Themen und dem Link an die richtige Stelle. Der Bot holt sich den neuen Stand selbst, auf den Server muss nichts.
- Stimmt ein gesprochener Satz nicht mehr, kommt er in `tools/wissen/build.cjs` in die Liste `VIDFIX` (alt, neu), bis das Video neu gemacht ist.
