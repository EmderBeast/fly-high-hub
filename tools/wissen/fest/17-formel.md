# Die Rechenformel des Spiels (Wiki-Tab „Formel“) – Stand 04.12.2026

Für Fragen wie „wie rechnet das Spiel den Schaden/Score?“, „was bringt Strength / Awareness / Technique?“, „Strength oder Awareness?“. Nachgebaut im CC-Simulator und mit Server-Mitschnitten (Club Contest) geprüft. Im Wiki des Fly High Hub erklärt der Tab „Formel“ das mit Farben; dieselben Farben markieren in den Skill-Texten von Spielern, Memories, Coaches und Bonds, wo ein Skill in der Rechnung wirkt. Diese Farben sind standardmäßig aus; man schaltet sie oben im Tab „Formel“ mit „Farben in den Skill-Texten anzeigen“ an.

**Wert einer Aktion** (Aufschlag, Annahme, Zuspiel, Angriff, Block, Rettung):
Wert = (Grundwert × Skill-% + Extra-Kraft) × Krit × (1 + Technik) × 2 × Konter

- **Grundwert** (blau): der Wert der Aktion (Power Attack, Quick Attack, Set, Serve, Block, Receive, Save) = (Basiswert × (1 + Basis-%) + feste Werte) × (1 + Prozent-Buffs im Match). Basis-% z. B. aus Potentials (+35 % als Hauptwert), feste Werte aus Memories und Potential-Platz I (+300), Prozent-Buffs aus Skills („+13 % Power Attack“) und Team Morale.
- **Skill-% und Extra-Kraft** (lila): Der Skill sagt, mit wie viel % des Grundwerts die Aktion läuft (z. B. „Power Spike mit 300 % Power Attack“). Extra-Kraft „+20 % of Power Attack“ wirkt wie 20 Prozentpunkte mehr Skill-%.
- **Krit-Chance** (grün): Angriff, Aufschlag, Zuspiel mit Awareness; Annahme, Block, Rettung mit Reflex; höchstens 100 %. Manche Skills machen eine Aktion sicher kritisch. PERFECT ist etwas anderes: So heißt die Qualität einer Aktion (BAD, NORMAL, PERFECT), im Spiel ein eigenes Ergebnis neben dem Krit. Nur die Simulatoren setzen beides vereinfacht gleich.
- **Krit-Stärke** (orange): Kritische Aktion zählt × (1,5 + Strength) im Angriff bzw. × (1,5 + Spirit) in der Abwehr. 70 % Strength = × 2,2.
- **Technik** (rot): × (1 + ATK Technique) im Angriff bzw. × (1 + DEF Technique) in der Abwehr, bei jeder Aktion, kritisch oder nicht. 20 % = × 1,2.
- **Morale, Ausdauer, Abklingzeit** (grau-blau): nicht direkt in der Formel, entscheiden aber, wann ein Skill wirkt (Abklingzeit in Netzüberquerungen, wenig Ausdauer schwächt die Werte, volle Team Morale startet die Team-Morale-Awakening mit Prozent-Buffs).
- **Rest**: Jede Aktion zählt am Ende × 2. Kontert die eigene Lineup-Spezialität die des Gegners, zählt jede Aktion 15/20/25 % mehr (bei 4/5/6 passenden Startern, für Receive 5/6/7). Ohne Konter bringt die Spezialität in der Formel nichts. Beim Mehrfach-Block zählt nur der Block des ersten Blockers, nicht der Block der Mitspringer (gemessen: × 1,0 statt × 2 oder × 3).

**Rechenbeispiel:** Power Attack 5.000, Skill 300 %, Extra-Kraft +20 % → 5.000 × 3,2 = 16.000. Nicht kritisch × 1,2 (20 % ATK Technique) = 19.200. Kritisch mit 70 % Strength: 16.000 × 2,2 × 1,2 = 42.240. Bei 60 % Awareness im Schnitt 0,4 × 19.200 + 0,6 × 42.240 = 33.024 (vor × 2 und Konter).

**Strength oder Awareness?** Im Schnitt ist eine Aktion 1 − c + c × (1,5 + Strength) wert (c = Krit-Chance). Daraus: +40 % Strength schlägt +20 % Awareness, sobald die Krit-Chance über 25 % + Strength/2 liegt. Wer selten kritisch trifft, braucht zuerst Awareness; wer im Team fast immer kritisch trifft, braucht Strength. Für einzelne Charaktere: Potential-Guide „Warum?“ im CC-Simulator (search_wiki „<Name> CC potentials why“).
