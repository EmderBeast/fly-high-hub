# Team-Video-Rechnung (Peak)

Rechnet für ein Peak-Team alles, was ein Team-Video laut Regel (Emre 16.12.2026) zeigen muss. Erstes Beispiel: Nekoma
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
