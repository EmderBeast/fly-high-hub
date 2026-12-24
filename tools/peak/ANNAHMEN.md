# Peak: Was ist aus den Spieldateien belegt, was nicht (Stand 24.12.2026)

Geprüft gegen die entpackten Tabellen aus `cfg.ab` (`game-capture-setup/gamedata/cfg/*.json`, Namen der Konstanten aus
`decoded/analysis/rules_tables.txt`) und gegen die Notizen zum Client-Code (`decoded/analysis/client_logic.md`).

Wichtig vorweg: Der Client enthält **keine** Ballwechsel-Formeln. Ob ein Aufschlag, ein Block oder eine Annahme gelingt,
rechnet allein Garenas Server. Diese Teile lassen sich nur aus Aufnahmen messen und nie direkt aus einer `.ab`-Datei lesen.

## Bestätigt (Wert der Seite = Tabelle)

| Regel auf der Seite | Tabelle |
|---|---|
| Ein Satz bis 5 Punkte | `gametype` Zeile 2: BoType 1, BoScore 5 |
| Quick Win ab 115 % Team-Rating | `arena` Zeile 23 = 1500 / 10000 |
| Höchstens 4 Wechsel | `battleconstant` 61 SubstituteNum = 4 |
| Lineup Specialty ab 4 Tags (Receive ab 5), Stufen bis 6 (Receive 7) | `playertagruleconf` TagNum 4/5/6 bzw. 5/6/7 |
| Konter-Bonus 15 / 20 / 25 % je Stufe | `playertagruleconf` Number 15 / 20 / 25 |
| Team-Moral +6 pro Ballkontakt, +10 pro gewonnenem, +30 pro verlorenem Punkt | `battleconstant` 66 TouchUpMorale, 67 ScoreUPMorale |
| Moral-Stufen 40 / 80 / 100 / 120, Höchstwert 120 | `battleconstant` 28 MoraleLevel, 3 moraleLimit |
| Obergrenzen der Ergebnisse (Ass 10 %, schlechte Annahme 43 %, Spike durch 40 %, Blockpunkt 40 %) | `formulafactor` Limit |

## Korrigiert

| Was | Vorher | Jetzt |
|---|---|---|
| Specialty der Verteidigung | Mit „auto“ wählte die Verteidigung einen Konter, und zwar gegen die Standard-Specialty des Angreifers | Die Verteidigung behält ihre Standard-Specialty, denn sie ist eine gespeicherte Aufstellung und kennt den Angreifer nicht. Nur der Angreifer darf vor dem Anpfiff wechseln (Spielbildschirme 30.10.2026). Konter werden gegen seine echte Wahl gewertet. |
| Simulationen „2000“ | wurden still auf 1000 gekappt | laufen mit 2000 |
| Server eines Matches (24.12.2026) | Jede Seite rechnete für sich mit den Werten von Global oder Japan. In einem Match konnten beide gemischt sein, und Shirabu (Blazing Beach) hatte in Global Japans Zahlen | Beide Seiten spielen auf demselben Server: Japan, sobald eine der beiden eine Karte hat, die Global noch nicht hat, oder wenn oben „Japan“ gewählt ist, sonst Global (`HFH.PVP.region`) |
| Gespeicherte Verteidigung (24.12.2026) | „Choose Spiker“ und Block-Anführer aus der Aufstellung galten auch für die Verteidigung | Sie gelten nur für den Angreifer. Er wählt während des Matches, für eine gespeicherte Verteidigung tut das niemand |

## Weiter nur Annahme oder gemessen (nicht aus Tabellen lesbar)

| Was | Stand | Wie man es klärt |
|---|---|---|
| Ergebnis-Wahrscheinlichkeiten je Kraftverhältnis (`calTabs`) | Block: aus 4 Peak-Aufnahmen gemessen (501 Blocks). Abwehr nach BAD- und NORMAL-Block und Annahme des Aufschlags (`bad`, `normal`, `serve`): seit 22.12.2026 aus 365 vollständigen Matches gegen echte Gegner gezählt, Ergebnis vor dem Skill (Regel `cal2212`; aus = Tabellen vom 29.11.2026 aus 4 Aufnahmen, 239 + 88 Digs) | fast nur Freundschaftsspiele, nur 3 Matches aus der Peak Challenge; die Formel liegt nur auf Garenas Server |
| `calSaveFailServe` 0,688, `calSaveFailDig` 0,366, `calBlockBack` 0,146 | seit 22.12.2026 aus 365 Matches gezählt (240 / 257 / 618 Fälle; Regel `cal2212`; aus = 0,57 / 0,42 / 0,23 aus 28 / 26 / 108 Fällen) | die schwächere Seite punktet im Simulator weiter zu oft (2,3 statt 0,9 Punkte je Match), Ursache offen |
| `debuffPct` 6 % pro Debuff, höchstens 30 % | **geschätzt** | durch die echten Debuff-Werte aus den Skill-Tabellen ersetzen (der Private Server hat sie in `skills.py`) |
| `k` 2, `blockSoft` 0,5, `saveFail` 0,5 | geschätzt, aber nur ohne `cal` aktiv (die Seite nutzt `cal`) | – |
| `rallyGuard` 40 Angriffe pro Ballwechsel | technische Bremse; im Spiel `battleconstant` 82 MaxCrossNetNum = 20 | wird praktisch nie erreicht |
| Konter-Faktor | Seite: 15 / 20 / 25 % nach Stufe (Tabelle). Der Private Server rechnet fest mit 1,15 und sah in einer Aufnahme 1,2 | in den Aufnahmen den „克制系数“ der power_des mit der Specialty-Stufe vergleichen |
| Konoha (School Festival) S3 von der Bank | Tabelle: wirkt von der Bank. Offen ist, ob einmal oder mehrmals | Garena-Aufnahme mit Konoha auf der Bank (Emder besitzt ihn auf Garena nicht) |
| Team-Rating: Rest −43 / −4 | nur in Räumen, in denen Tsukishima (Fireworks Festival) und Lev (Term-End) zusammen in den ersten 7 stehen; Schul-Bond ist dort nicht aktiv (3 Karasuno) | Kartenwerte dieser beiden in den Räumen mit Garenas Werten vergleichen |
