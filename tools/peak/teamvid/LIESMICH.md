# Team-Video-Rechnung (Peak)

Rechnet für ein Peak-Team alles, was ein Team-Video laut Regel (Emder 16.12.2026) zeigen muss. Erstes Beispiel: Nekoma
(SP Yaku + SP Kuroo School Flag), Video `peak-team-nekoma-2026-12-16`.

Pflichtteile jedes Team-Videos (je für CC und Peak getrennt):
1. beste Memory je Spieler bei **Tier 1 und Tier 5**,
2. **Resonanz-Fokus**: wen zuerst hochziehen (Spieler auf R1/R2/R4, Rest voll),
3. **Potentials nach Wichtigkeit** (Spieler ohne Potentials, Potentials nur halb gelevelt),
4. **Bond-Stufen** (1/3/5 Sterne),
5. **Libero-Wahl** bei niedriger und hoher Investition (R1/R6) und wen er auswechselt,
6. **Budget-Fassung**: fehlt eine SP, bester Ersatz und Verlust,
7. **Konter** (Peak: Lineup Specialty je Gegner; CC: Aufstellung je Bosstyp),
8. **Upgrade-Reihenfolge** aus 2–7.

Ablauf (aus `tools/peak`, `LIVE=../../peak`):
```
node teamvid/gen.js        # Runde 1: alle Varianten (out/vA.json), Team in lib.js team()
node teamvid/run.js teamvid/out/vA.json teamvid/out/oA.json   # WORKERS=4, ~30 ms/Match
node teamvid/genB.js && node teamvid/run.js teamvid/out/vB.json teamvid/out/oB.json   # Memories genauer (Top 5 je Spieler)
node teamvid/genC.js && node teamvid/run.js teamvid/out/vC.json teamvid/out/oC.json   # Budget + Libero genauer
node teamvid/show.js teamvid/out/oA.json; node teamvid/showB.js teamvid/out/oB.json
```
Gegner: die 8 stärksten Angriffe (Abwehr-Team, Regel 14.12.) aus PEAK_META wie die Seite. Gleiche Seeds je Runde (gepaart).
Rauschen: 1.200 Matches ≈ ±1,3 Punkte. Unterschiede unter ~2 Punkten im Video als „gleich gut“ sagen.
`lib.js` hängt `team._cc` an die Sim-Einstellungen (z. B. `liberoSlotFirst`). Ungültige Specialty (zu wenige Tags) wirkt in der
Abwehr wie „auto mit Konter“ – nicht als Ergebnis nehmen.

## Zweites Beispiel: Inarizaki + Itachiyama (`inz/`, 17.12.2026)

Video `peak-team-inarizaki-2026-12-17` (Generator `tools/video/gen/peak-inarizaki.cjs`). Team aus einem Builder-Screenshot
(Sakusa WB, Komori WB, Atsumu WB, Osamu WB, Kita FF, Suna FF, Tendo WB; Bank Kunimi SpF, Aone BB, Yamaguchi Halloween).
```
# Suche (alle 7 Karten fest): Reihenfolge (alle 720), Einstellungen, Potentials, Coach-Vorteile, Memories, Libero, Specialty, Bank
KEEP=5604,5602,5305,5603,5304,5601,5605 GRP=place,settings,pot,coachpa,memory,libero,spec,bench PLACEALL=1 SWEEPS=1 \
  P1=12 P2=48 P3=120 WORKERS=4 LIVE=../../peak node gsearch4.js d jp teamvid/inz/out/start.json top:8 inz_def
node teamvid/inz/genA.js teamvid/inz/out/def.json d && node teamvid/inz/run.js teamvid/inz/out/vA_d.json teamvid/inz/out/oA_d.json
node teamvid/inz/genB.js teamvid/inz/out/def.json d && node teamvid/inz/run.js teamvid/inz/out/vB_d.json teamvid/inz/out/oB_d.json
node teamvid/inz/genC.js teamvid/inz/out/def.json   && node teamvid/inz/run.js teamvid/inz/out/vC.json  teamvid/inz/out/oC.json
node teamvid/inz/show.js teamvid/inz/out/oA_d.json        # Runde A nach Gruppen
node teamvid/inz/probe.js teamvid/inz/out/def.json d 40   # Stapel, Ballkontakte, Anteil kritisch, Feldzeit je Spieler
```
- `inz/lib.js` baut das Screenshot-Team (`shot()`), `genA.js` nimmt jedes Team als Datei (nicht mehr fest in lib.js), `run.js` setzt
  nach einem Abbruch fort (fertige Schlüssel bleiben). `genC.js` rechnet zusätzlich: Investitions-Fokus (Kern R6, Rest R1/R2/R4),
  Potentials nur beim Kern, Memories aus / alle Tier 1, Screenshot-Reihenfolge gegen die gefundene, dasselbe Team als Angriff.
- `probe.js` beantwortet das „Warum“: z. B. Komori auf dem Feld 78 % (Screenshot-Reihenfolge) gegen 100 %, Sakusa 13 gegen 22
  Ballkontakte je Match. Solche Zahlen gehören mit der Quelle (Skill/Resonanz) ins Video.
- Motor-Stand beachten: Die erste Rechnung lief mit dem Stand vor 4.63.307 (Komori WB S2/S3, Sakusa WB Tranquil-Zählung) und
  musste wiederholt werden (25,3 % -> 21,6 %). Vor jeder Rechnung `git fetch origin main` und prüfen, ob `peak/index.html` neuer ist.
