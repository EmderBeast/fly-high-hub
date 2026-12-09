# Peak: Meta, Tier-Liste und Teamsuche rechnen

Kopien der Skripte aus `D:\2nd Brain\HFH 3 in 1\peakwork`, angepasst am 08.12.2026, damit sie ohne `D:/`-Pfade laufen.
Alle Skripte laden die Peak-Seite in einer Sandbox (`harness9.js`). `LIVE=<Ordner>` zeigt auf einen Ordner mit
`index.html`, `peak-meta-time.js`, `peak-sub-fix.js`, `peak-meta-res.js` und `peak-meta-cal.js` (zum Beispiel eine Kopie von `peak/`).
Potential-Guide-Dateien (`out*.json` aus `hfh-sim-repo/tools/potguide`) gehören in den Unterordner `pg/`.

| Skript | Wozu |
|---|---|
| `metares11.js` | Jede Meta-Paarung neu (96 Matches, Seeds ab 1000) → `out/metares11.json` |
| `mkmetacal10.js` | Schreibt `M.res` in `peak-meta-cal.js` (Dateiname der Ergebnisse im Skript anpassen) |
| `rank10.js` | Rangliste vorher/nachher |
| `tier10.js` | Tier-Liste (`tier_new.json`) wie am 22.11., nur mit der aktuellen Engine und den Cheers der Seite |
| `gsearch4.js` | Teamsuche (siehe unten) |
| `speccmp.js` | Ein Meta-Team mit jeder möglichen Lineup Specialty gegen ein Gegnerfeld |
| `qw.js` | Wie oft der Quick Win (Rating ≥ 115 %) in der Meta greift |

## Teamsuche (`gsearch4.js`)

```
WORKERS=14 LIVE=live node gsearch4.js a g 74 top:8 gl_atk_neu      # Angriff, Global, Start = Meta-Team 74, Gegner = Top 8 Verteidigungen
WORKERS=14 LIVE=live node gsearch4.js d jp 43 top:8 jp_def_neu     # Verteidigung, Japan
```

So sucht sie:
- **Peak-Regeln** aus der Seite: ein Satz bis 5, der Angreifer darf bis zu 4-mal wechseln, die Verteidigung hat keinen Wechselplan (nur Libero, Server Pre-Setting, Auto Switch).
- **Lineup Specialty** wird mitgesucht (Gruppe `spec`): auto, Receive, Power, Quick oder Block, und bei der Verteidigung Auto Switch an oder aus. Der Angreifer darf vor dem Anpfiff auf einen Konter wechseln, die Verteidigung nicht.
- **Quick Win**: Ist das Team-Rating mindestens 1,15-mal so hoch wie das des Gegners, zählt das Match als gewonnen (5:0).
- **Gegnerfeld** `top:N`: die N stärksten Teams der anderen Seite im Pool, wie die Seite sie reiht. So wird gegen die Meta gesucht und nicht gegen einen einzelnen Gegner.
- **Rauschen**: In drei Stufen mit gepaarten Seeds (alle Kandidaten kurz, die besten 40 länger, die besten 5 mit 300 Matches pro Gegner). Ein Tausch wird nur übernommen, wenn er mindestens 2,5 Punkte bringt. Am Ende wird mit 600 Matches pro Gegner auf neuen Seeds gemessen.

Beste Reihenfolge für eine neue Meta (Double Oracle):
1. Angriff gegen `top:8` Verteidigungen suchen, für jeden Pool.
2. Verteidigung gegen `top:8` Angriffe suchen, die neuen Angriffe eingeschlossen.
3. Die neuen Teams mit `mkmetacal10.js a:<tag> d:<tag>` in die Meta aufnehmen, die Rangliste neu bilden.
4. Schritte 1 bis 3 wiederholen, bis kein Team mehr als 1 Punkt gewinnt.
