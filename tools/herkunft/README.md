# Herkunft der Mechaniken (Wiki-Seite "Herkunft", Abzeichen an Skills/Resonanzen/Bonds/Memories)

Erzeugt `wiki/lib/herkunft.js` (`window.HFH_SRC`). Nicht von Hand ändern, neu bauen:

1. Mitschnitte (PC, aus `game-capture-setup/server`): `python capscan2.py capscan2.json`
   `hfa_*` (hq_capture_*) = JP, alle anderen (Garena-Konto) = Global.
2. Kit-Audit gegen die aktuelle CC-Seite: `node kit_audit_paired.mjs --tables <tables_en> --html cc/index.html --json audit.json`
   (Kopie von hfh-cc-simulator `tools/audit/kit_audit.mjs`, gibt zusätzlich `paired` aus.)
3. `python build.py --caps capscan2.json --gl gl.json --jp jp.json --audit audit.json --reso resonanceskilldetail.json --data wiki/lib/hfh-data.js --out wiki/lib/herkunft.js --csv herkunft.csv --sim <Version>`
   `gl.json`/`jp.json` = Skilltext-Abgleich vom 08.12.2026 (`_claude-temp/skilltext-abgleich`).

Stufen (stärkste zuerst): Mitschnitt (im echten Match gesehen) · Im Spiel bestätigt · Spieltabelle (Simulatorwerte = Tabelle oder Konflikt zugunsten der Tabelle geklärt) · Skilltext (Tabelle da, nicht abgeglichen) · Spielerbeobachtung (unbestätigt) · Nur Skilltext (unbestätigt).
Bekannte Text/Tabelle-Konflikte und Entscheidungen stehen von Hand in `CUR`/`BCUR` in `build.py`.
