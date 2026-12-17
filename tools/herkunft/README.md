# Herkunft der Mechaniken (Wiki-Seite "Herkunft", Abzeichen an Skills/Resonanzen/Bonds/Memories)

Erzeugt `wiki/lib/herkunft.js` (`window.HFH_SRC`). Nicht von Hand ändern, neu bauen:

**Mitschnitt-Zahlen neu (ab 17.12.2026), läuft im Repo ohne Eingaben vom PC:**

```
python tools/herkunft/build.py --base tools/tests/base.json --prev wiki/lib/herkunft.js --data wiki/lib/hfh-data.js --out wiki/lib/herkunft.js --csv herkunft.csv
node tools/tests/build.cjs && node tools/tests/test.mjs
```

- `tools/tests/base.json` ist die Zählung mit dem Prüfer des Bots (`client/tests/scan.cjs`) über alle eigenen Mitschnitte:
  je Schlüssel `[Global, Japan]` Matches. Der Server je Match kommt aus dem Konto im Match, nicht aus dem Dateinamen.
  Fehlgeschlagene Skills zählen nicht, Skill- und Buff-Nummern sind getrennt, Abweichungen vom Ziffernmuster stehen in `idmap.json`.
  Neu zählen: siehe `tools/tests/README.md` ("Grundstock neu zählen").
- `--prev` übernimmt je Teil die Tabellen-Angaben aus dem letzten Stand (Tabelle Global/JP vorhanden, Zahl der abgeglichenen
  Tabellenwerte). Der Kit-Audit dahinter ist vom 10.12.2026 (Simulator 4.63.293), deshalb bleibt `sim` auf diesem Stand.
- Von der Bank: Schlüssel mit `:bench` (Karte saß nur auf der Bank und stand nie auf dem Feld) kommen als 7. Feld
  `[JP, Global]` an den Eintrag, wenn es zusammen mindestens 3 Matches sind. Die Seite zeigt dann 🪑.

Bis 17.12.2026 galt "`hfa_*` = JP". Das war falsch: 18 von 20 `hfa`-Dateien stammen von Emders Global-Konto, Japan sind nur
`hfa_ch1911` und `hfa_runs4`. Die Seite zeigte deshalb 141 JP-Matches und 37 Global-Matches, richtig sind 30 und 276.

**Ganz neu bauen (mit Tabellen-Abgleich, braucht die Eingaben vom PC):**

1. Mitschnitte (PC, aus `game-capture-setup/server`): `python capscan2.py capscan2.json`
   Japan sind nur `hfa_ch1911` und `hfa_runs4`, alle anderen Global. Dieser Weg zählt fehlgeschlagene Skills mit und kennt keine Bank-Belege.
2. Kit-Audit gegen die aktuelle CC-Seite: `node kit_audit_paired.mjs --tables <tables_en> --html cc/index.html --json audit.json`
   (Kopie von hfh-cc-simulator `tools/audit/kit_audit.mjs`, gibt zusätzlich `paired` aus.)
3. `python build.py --caps capscan2.json --gl gl.json --jp jp.json --audit audit.json --reso resonanceskilldetail.json --data wiki/lib/hfh-data.js --out wiki/lib/herkunft.js --csv herkunft.csv --sim <Version>`
   `gl.json`/`jp.json` = Skilltext-Abgleich vom 08.12.2026 (`_claude-temp/skilltext-abgleich`).

Stufen (stärkste zuerst): Mitschnitt (im echten Match gesehen) · Im Spiel bestätigt · Spieltabelle (Simulatorwerte = Tabelle oder Konflikt zugunsten der Tabelle geklärt) · Skilltext (Tabelle da, nicht abgeglichen) · Spielerbeobachtung (unbestätigt) · Nur Skilltext (unbestätigt).
Bekannte Text/Tabelle-Konflikte und Entscheidungen stehen von Hand in `CUR`/`BCUR` in `build.py`.
