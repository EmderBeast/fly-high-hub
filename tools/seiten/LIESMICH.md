# Feste Seiten des Hubs

`/players/…`, `/memories/…`, `/bonds/…`, `/schools/…`, `/banners/…`, `/coaches/`, `/collections/`, `/tier-list/…`, `/best-teams/`, `/release-plan/`, `/codes/`, `/exercising/` und `/club-contest/`
sind fertige HTML-Seiten. Google, Discord und Leute ohne Zeit sehen dort die Antwort sofort, und ein Knopf führt in den Hub. Gemessen am gedrosselten Handy (24.12.2026): Eine
Spielerseite ist nach 1,0 s mit 97 KB fertig, dieselbe Karte im Hub nach 4,0 s mit 626 KB. Im Hub selbst gehen alle Adressen mit `#` unverändert weiter.

## Bauen

```
node tools/seiten/build.cjs            schreibt, was sich geändert hat (unter 2 s)
node tools/seiten/build.cjs --check    schreibt nichts, meldet nur
node tools/seiten/bilder.cjs           malt fehlende oder veraltete Vorschaubilder (braucht playwright), danach noch einmal bauen
```

Von allein: `.github/workflows/discord.yml` baut nach jedem Merge, der eine Quelle ändert, Seiten und Bilder neu. In einem PR für eine neue Karte muss also niemand daran denken.
Von Hand ändert man nie die fertigen Seiten, `hub/pages.css`, `search/seiten.json`, `_redirects` oder `sitemap.xml`, sondern das hier:

| Datei | Aufgabe |
|---|---|
| `daten.cjs` | liest alles aus denselben Dateien wie Hub, Bot und Web-Chat. Rechnet nichts und erfindet nichts |
| `adressen.cjs`, `slugs.json` | Adresse je Karte, Memory, Bond, Schule, Banner. Einmal vergeben, bleibt sie für immer: Zeilen in `slugs.json` nie ändern oder löschen |
| `spieler.cjs`, `wiki.cjs`, `listen.cjs` | Inhalt der Seiten |
| `html.cjs` | Rahmen: Kopf, Leiste, Fuß, Angaben für Google und Discord |
| `seiten.css`, `hub/pages.js` | Aussehen (Farben und Knöpfe kommen aus `hub/theme.css`) und Verhalten: Filter, Suche, „läuft noch 3 Tage“ |
| `bilder.cjs`, `img/og/` | Vorschaubilder 1200 × 630 für Memories, Bonds, Schulen und Banner. Spieler haben das Build-Bild aus `img/build/` |
| `../share/`, `img/share/` | Vorschaubilder der Übersichten und der Hub-Seiten: `make.cjs` malt sie, `bild.cjs` hängt ihre Prüfsumme an die Adresse |
| `stand.json` | Prüfsumme und Tag je Seite, damit das Datum in der Sitemap nur mit dem Inhalt springt |

## Kurze Adressen für Bot, Client und App

`/players/5001`, `/memories/210001`, `/bonds/1001` (Nummern aus dem Spiel) leiten auf die Seite mit Namen weiter. Schulen: `/schools/karasuno/`, Coaches und Kollektionen: `/coaches/#c1`, `/collections/#c1002`.
„Link kopieren“ im Hub gibt genau diese Adressen (`shareUrl` in `hub/shell.js`).

## Regeln

- Texte ohne „heute“, „aktuell“ oder „läuft gerade“: Der Bau kennt den Tag nicht, an dem jemand liest. Das ergänzt `hub/pages.js` aus `data-s` und `data-e`.
- Kein Skript und kein `style=` in der Seite (Content-Security-Policy). Ohne JavaScript muss der Inhalt vollständig dastehen.
- Karten sachlich nennen („the best team built around this card“), CC und Peak immer getrennt, Reihenfolge nach `wiki/lib/relorder.js`.
- Cloudflare Pages: höchstens 20.000 Dateien je Upload, 2.000 feste Weiterleitungen und 100 mit `*` oder `:name`. Feste stehen immer zuerst: Was hinter der ersten beweglichen
  steht, zählt zu den 100, und der Rest der Datei fällt ohne Fehler weg. `/players/5001` und `/players/5001/` sind für Cloudflare zwei Adressen, deshalb gibt es jede zweimal.
- Neue Daten dürfen den Bau nie anhalten: Karten, die nur der Release-Plan kennt, Banner ohne Namen, lange Namen und viele Codes. `morgen.cjs` spielt das durch, neue Fälle kommen dort dazu.

Tests: `seiten-test.cjs` (Vollständigkeit, Zahlen gegen Spieltabelle und Bot, Links, Weiterleitungen, Automatik, danach alles noch einmal mit den Daten aus `morgen.cjs`) und
`seiten-fenster-test.cjs` (im Browser, Handy und PC). `cloudflare.cjs` liest `_redirects` so wie Cloudflare Pages.
