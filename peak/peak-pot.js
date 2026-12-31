/* Peak Challenge – tab "Potentials" (12.11.2026, new calculation 18.12.2026 with tools/peak/pot/peakpot.js: Global and JP cards,
 * each in the best meta team of his region that really plays him, see P.method; the text below is the old method of 12.11.):
 * the best potential build per Global character in Peak matches.
 * Data: window.PEAK_POT (peak-pot-data.js), made with the page's match engine (HFH.PvP, first to 5 points). Each character
 * takes the spot of his position in the best Global meta team (lineup after its substitutions; a spiker is the attacker his
 * team plays for, a setter is the one who sets): half of the matches as challenger against the top 5 Global defenses, half as the defense against the top 5
 * Global attack teams. Value: point difference per set from his team's view, the same seeds for every build (SP, UR, SSR:
 * 200 matches per build, the rest 100). Search like the CC-Simulator's Potential-Guide: 4-set, 2-set, slot I, II, IV, VI,
 * 4-set again, then 15 more rolls per substat. f4/f2/fI/fII/fIV/fVI: [option, difference to the best, its standard error].
 * The page calls HFH.peakPot.html() and HFH.peakPot.bind(view) for the tab "pot". Own texts (German, English for the rest). */
(function () {
'use strict';
const H = window.HFH, P = window.PEAK_POT;
if (!H) return;
const CH = {}; for (const c of (window.HFH_RAW && window.HFH_RAW.characters) || []) CH[c.id] = c;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const lang = () => { try { const v = JSON.parse(localStorage.getItem('peak.lang') || 'null'); if (v) return v; } catch (e) { /* no storage */ } return (document.documentElement.lang || 'de').slice(0, 2); };
const GROUPS2 = {Power: ['Status EnH.', 'Morale Surge', 'Power Vibe', 'Power Rise'], Quick: ['Rapid Quick Attack', 'Sharp Sense'], Set: ['Precise Set', 'Precise Serve', 'Setter Dump'],
  Block: ['Precise Block', 'Block Movement'], Receive: ['Assist Receive', 'Supreme Receive'], Awareness: ['Awareness EnH.'], Reflex: ['Forceful Guard']};
const STAT = {Power: 'Power Attack', Quick: 'Quick Attack', Set: 'Set', Serve: 'Serve', Block: 'Block', Receive: 'Receive', Save: 'Save', Awareness: 'Awareness', Strength: 'Strength', Reflex: 'Reflex', Spirit: 'Spirit', AtkTech: 'ATK Technique', DefTech: 'DEF Technique'};
const BONUS = {Power: 'Power Attack +15 %', Quick: 'Quick Attack +15 %', Set: 'Set +15 %', Block: 'Block +15 %', Receive: 'Receive +15 %', Awareness: 'Awareness +7.5 %', Reflex: 'Reflex +7.5 %'};
const bonus = b => (BONUS[b] || b).replace('7.5', L.loc === 'en-US' ? '7.5' : '7,5');
const basic = k => ['Power', 'Quick', 'Set', 'Serve', 'Block', 'Receive', 'Save'].includes(k);
const mainName = k => STAT[k] + (basic(k) ? ' %' : '');
const T = {
  de: {loc: 'de-DE', title: 'Potentials für die Peak Challenge',
    mode: 'Nur für Peak. Im Club Contest ist oft ein anderer Aufbau besser: oben auf „CC“ umschalten.', cc: 'CC-Fassung', perfect: 'Perfekte Potentials (Peak)',
    intro: 'Für jeden Charakter (Global und JP) der beste Potential-Aufbau in Peak-Matches (ein Satz bis 5 Punkte): 4er- und 2er-Set, das Teil für Platz I, die Hauptwerte auf II, IV und VI und die Reihenfolge der Nebenwerte. Tippe auf einen Charakter für die Details.',
    how2: (d, v, hi, lo) => `Stand ${d} · Engine ${v}. Jeder Charakter spielt im besten Angriffs-Team und im besten Verteidigungs-Team seiner Region, das ihn wirklich einsetzt (Global-Karten in Global-Teams, JP-Karten in allen Teams), gegen die Top 5 der Gegenseite. Spielt ihn kein Meta-Team, oder nur als Starter-Trick (nach Ballwechsel 1 ausgewechselt) bzw. ungenutzt auf der Bank, übernimmt er den Platz seiner Position im besten Team. SP, UR und SSR: ${hi} Matches pro Aufbau, alle anderen ${lo}. Alle Teile auf +12.`,
    xn: {aw: 'Awareness bringt ihm nichts: Seine Angriffs-Crits sind durch Skills erzwungen.', rf: 'Reflex bringt ihm nichts: Seine Abwehr-Crits sind durch Skills erzwungen.'},
    jp: 'JP', spot: 'Kein Meta-Team spielt ihn: auf dem Platz seiner Position im besten Team getestet.', trick: 'Die Meta-Teams nutzen ihn nur als Starter-Trick oder lassen ihn auf der Bank: auf dem Platz seiner Position im besten Team getestet.',
    t3: (sets, d, v) => `2+2+2 (${sets}): ${d} gegenüber 4+2 (${v}). Drei 2er-Boni, aber kein 4er-Effekt.`, t3v: ['besser', 'fast gleich', '4+2 ist besser'],
    how: (d, v) => `Stand ${d} · Engine ${v}. Jeder Charakter übernimmt den Platz seiner Position im besten Global-Meta-Team (Aufstellung nach den Wechseln; ein Angreifer bekommt die Bälle, ein Zuspieler stellt). Die Hälfte der Matches spielt er als Herausforderer gegen die Top 5 Verteidigungen, die andere Hälfte als Verteidigung gegen die Top 5 Angriffsteams. SP, UR und SSR: 200 Matches pro Aufbau, alle anderen 100. Alle Teile auf +12.`,
    noise: 'Die Zahlen sind Punkte pro Satz. Ein Satz ist kurz, deshalb schwankt das Ergebnis: Unterschiede bis etwa 0,1 Punkte liegen im Rahmen der Messgenauigkeit. Was so nah beieinander liegt, steht als „fast gleich“ oder „egal“ da.',
    slotI: 'Platz I hat immer den Hauptwert des Sets, aus dem das Teil kommt. Den Hauptwert wählst du nur auf II, IV und VI.',
    avg: 'Was Potentials im Schnitt bringen, in Punkten pro Satz (in Klammern: Zahl der Charaktere):',
    avgNote: 'Bei Angreifern entscheiden Potentials am meisten. Ein Blocker profitiert nur, wenn er der führende Blocker seines Teams ist (der mit dem höchsten Block oder einem bereiten Block-Ult), denn nur dessen Wert zählt. Bei Zuspielern, Aufschlägern und den meisten Annahme-Spielern ändern die eigenen Potentials das Ergebnis in der Rechnung dieser Seite kaum. Dort ist die Wahl des Sets fast egal.',
    search: 'Suche: Korai, Jazz …', all: 'Alle', allRar: 'Alle Seltenheiten', allRole: 'Alle Rollen', count: n => n === 1 ? '1 Charakter' : n + ' Charaktere', none: 'Keine Treffer.', noData: 'Keine Guide-Daten geladen.',
    role: {power: 'Power-Angreifer', quick: 'Quick-Angreifer', block: 'Blocker', receive: 'Annahme-Spieler', set: 'Zuspieler', dump: 'Setter Dump', serve: 'Aufschläger'},
    gain: 'Punkte pro Satz durch Potentials', gainLow: 'kaum messbar', sets: 'Sets', sameBonus: b => `gleicher 2er-Bonus: ${b}`, slot: 'Platz I', mains: 'Hauptwerte', subs: 'Nebenwerte', test: 'Im Test',
    any: (s) => `${s} +300, egal aus welchem der Sets`, must: (s, from, other, os) => `${s} +300: nur ein Teil aus ${from}. Ein Teil aus ${other} gäbe hier ${os}.`,
    soft: (s, from, other, os) => `${s} +300 aus ${from}. Ein Teil aus ${other} gäbe hier ${os}, das macht aber kaum einen Unterschied.`, set4of: s => `dem 4er-Set (${s})`, set2of: s => `dem 2er-Set (${s})`,
    egal: 'egal', near: 'fast gleich', all4: 'Alle getesteten 4er-Sets sind fast gleich gut.', subNone: 'kein Nebenwert hebt sich messbar ab', flat: 'flach', pts: 'Pkt.', l4: '4er-Set', l2: '2er-Bonus', lsub: 'Nebenwerte (+15 Würfe)',
    tieRole: (o, d, r) => `Im Test lag ${o} um ${d} Punkte pro Satz vorn. Das ist kein sicherer Vorsprung${r ? ', deshalb entscheidet seine Rolle' : ': Hast du es schon, behalte es'}.`,
    sides: {a: 'Nur als Herausforderer getestet.', d: 'Nur als Verteidigung getestet.'}},
  en: {loc: 'en-US', title: 'Potentials for the Peak Challenge',
    mode: 'Peak only. In Club Contest another build is often better: switch to “CC” at the top.', cc: 'CC version', perfect: 'Perfect potentials (Peak)',
    intro: 'For every character (Global and JP) the best potential build in Peak matches (one set to 5 points): 4-set and 2-set, the piece for slot I, the main stats on II, IV and VI and the order of the substats. Tap a character for the details.',
    how2: (d, v, hi, lo) => `As of ${d} · Engine ${v}. Each character plays in the best attack team and the best defense team of his region that really uses him (Global cards in Global teams, JP cards in all teams), against the other side’s top 5. If no meta team plays him, or only as a starter trick (subbed out after rally 1) or unused on the bench, he takes his position’s spot in the best team. SP, UR and SSR: ${hi} matches per build, all others ${lo}. All pieces on +12.`,
    xn: {aw: 'Awareness does nothing for him: his attack crits are forced by skills.', rf: 'Reflex does nothing for him: his defence crits are forced by skills.'},
    jp: 'JP', spot: 'No meta team plays him: tested on his position’s spot in the best team.', trick: 'The meta teams only use him as a starter trick or leave him on the bench: tested on his position’s spot in the best team.',
    t3: (sets, d, v) => `2+2+2 (${sets}): ${d} vs. 4+2 (${v}). Three 2-piece bonuses but no 4-set effect.`, t3v: ['better', 'nearly equal', '4+2 is better'],
    how: (d, v) => `As of ${d} · Engine ${v}. Each character takes the spot of his position in the best Global meta team (lineup after its substitutions; a spiker gets the balls, a setter sets). He plays half of the matches as challenger against the top 5 defenses and the other half as the defense against the top 5 attack teams. SP, UR and SSR: 200 matches per build, all others 100. All pieces on +12.`,
    noise: 'The numbers are points per set. A set is short, so results vary: differences up to about 0.1 points are within measurement accuracy. Options that close are shown as “nearly equal” or “any”.',
    slotI: 'Slot I always has the main stat of the set its piece comes from. You only choose the main stat on II, IV and VI.',
    avg: 'What potentials bring on average, in points per set (in brackets: number of characters):',
    avgNote: 'Potentials matter most for attackers. A blocker only benefits when he is his team’s leading blocker (the one with the highest Block or a ready block Ult), because only that value counts. For setters, servers and most receivers their own potentials hardly change the result in this page’s model, so the choice of set barely matters there.',
    search: 'Search: Korai, Jazz …', all: 'All', allRar: 'All rarities', allRole: 'All roles', count: n => n === 1 ? '1 character' : n + ' characters', none: 'No matches.', noData: 'No guide data loaded.',
    role: {power: 'Power attacker', quick: 'Quick attacker', block: 'Blocker', receive: 'Receiver', set: 'Setter', dump: 'Setter dump', serve: 'Server'},
    gain: 'points per set from potentials', gainLow: 'hardly measurable', sets: 'Sets', sameBonus: b => `same 2-set bonus: ${b}`, slot: 'Slot I', mains: 'Main stats', subs: 'Substats', test: 'In the test',
    any: (s) => `${s} +300, from either set`, must: (s, from, other, os) => `${s} +300: only a piece from ${from}. A piece from ${other} would give ${os} here.`,
    soft: (s, from, other, os) => `${s} +300 from ${from}. A piece from ${other} would give ${os} here, but that hardly matters.`, set4of: s => `the 4-set (${s})`, set2of: s => `the 2-set (${s})`,
    egal: 'any', near: 'nearly equal', all4: 'All tested 4-sets are nearly equally good.', subNone: 'no substat stands out measurably', flat: 'flat', pts: 'pts', l4: '4-set', l2: '2-set bonus', lsub: 'Substats (+15 rolls)',
    tieRole: (o, d, r) => `${o} was ${d} points per set ahead in the test. That is not a reliable lead${r ? ', so his role decides' : ': if you already have it, keep it'}.`,
    sides: {a: 'Only tested as challenger.', d: 'Only tested as defense.'}},
  fr: {loc: 'fr-FR', title: 'Potentials pour le Peak Challenge',
    mode: 'Seulement pour Peak. En Club Contest, un autre build est souvent meilleur : passe sur « CC » en haut.', cc: 'Version CC', perfect: 'Potentials parfaits (Peak)',
    intro: 'Pour chaque personnage (Global et JP), le meilleur build de potentials en match Peak (un set jusqu’à 5 points) : set de 4 et set de 2, la pièce de l’emplacement I, les stats principales sur II, IV et VI et l’ordre des sous-stats. Touche un personnage pour les détails.',
    how2: (d, v, hi, lo) => `État du ${d} · moteur ${v}. Chaque personnage joue dans la meilleure équipe d’attaque et la meilleure équipe de défense de sa région qui l’utilisent vraiment (cartes Global dans les équipes Global, cartes JP dans toutes), contre le top 5 de l’autre côté. Si aucune équipe méta ne l’utilise, ou seulement comme astuce de départ (remplacé après l’échange 1) ou inactif sur le banc, il prend la place de son poste dans la meilleure équipe. SP, UR et SSR : ${hi} matchs par build, tous les autres ${lo}. Toutes les pièces à +12.`,
    xn: {aw: 'Awareness ne lui apporte rien : ses critiques en attaque sont garantis par des compétences.', rf: 'Reflex ne lui apporte rien : ses critiques en défense sont garantis par des compétences.'},
    jp: 'JP', spot: 'Aucune équipe méta ne le joue : testé à la place de son poste dans la meilleure équipe.', trick: 'Les équipes méta ne l’utilisent que comme astuce de départ ou le laissent sur le banc : testé à la place de son poste dans la meilleure équipe.',
    t3: (sets, d, v) => `2+2+2 (${sets}) : ${d} par rapport à 4+2 (${v}). Trois bonus de 2 pièces, mais pas d’effet de set de 4.`, t3v: ['meilleur', 'presque égal', '4+2 est meilleur'],
    how: (d, v) => `État du ${d} · moteur ${v}. Chaque personnage prend la place de son poste dans la meilleure équipe méta Global (composition après les remplacements ; un attaquant reçoit les ballons, un passeur fait la passe). Il joue la moitié des matchs en tant que challenger contre les 5 meilleures défenses, l’autre moitié en défense contre les 5 meilleures équipes d’attaque. SP, UR et SSR : 200 matchs par build, tous les autres 100. Toutes les pièces à +12.`,
    noise: 'Les chiffres sont des points par set. Un set est court, donc le résultat varie : les écarts jusqu’à environ 0,1 point restent dans la marge de mesure. Ce qui est aussi proche est noté « presque égal » ou « au choix ».',
    slotI: 'L’emplacement I a toujours la stat principale du set dont vient la pièce. Tu ne choisis la stat principale que sur II, IV et VI.',
    avg: 'Ce que les potentials apportent en moyenne, en points par set (entre parenthèses : nombre de personnages) :',
    avgNote: 'C’est pour les attaquants que les potentials comptent le plus. Un contreur n’en profite que s’il est le contreur principal de son équipe (celui avec le Block le plus haut ou un Ult de contre prêt), car seule sa valeur compte. Pour les passeurs, les serveurs et la plupart des réceptionneurs, leurs propres potentials ne changent presque pas le résultat dans le calcul de cette page. Le choix du set y est presque sans importance.',
    search: 'Recherche : Korai, Jazz …', all: 'Tous', allRar: 'Toutes les raretés', allRole: 'Tous les rôles', count: n => n === 1 ? '1 personnage' : n + ' personnages', none: 'Aucun résultat.', noData: 'Aucune donnée de guide chargée.',
    role: {power: 'Attaquant Power', quick: 'Attaquant Quick', block: 'Contreur', receive: 'Réceptionneur', set: 'Passeur', dump: 'Setter Dump', serve: 'Serveur'},
    gain: 'points par set grâce aux potentials', gainLow: 'à peine mesurable', sets: 'Sets', sameBonus: b => `même bonus de 2 pièces : ${b}`, slot: 'Emplacement I', mains: 'Stats principales', subs: 'Sous-stats', test: 'Au test',
    any: (s) => `${s} +300, peu importe le set`, must: (s, from, other, os) => `${s} +300 : seulement une pièce ${from}. Une pièce de ${other} donnerait ici ${os}.`,
    soft: (s, from, other, os) => `${s} +300 avec une pièce ${from}. Une pièce de ${other} donnerait ici ${os}, mais cela ne change presque rien.`, set4of: s => `du set de 4 (${s})`, set2of: s => `du set de 2 (${s})`,
    egal: 'au choix', near: 'presque égal', all4: 'Tous les sets de 4 testés se valent presque.', subNone: 'aucune sous-stat ne se détache de façon mesurable', flat: 'fixe', pts: 'pts', l4: 'Set de 4', l2: 'Bonus de 2 pièces', lsub: 'Sous-stats (+15 tirages)',
    tieRole: (o, d, r) => `Au test, ${o} était devant de ${d} point par set. Ce n’est pas une avance fiable${r ? ', c’est donc son rôle qui décide' : ' : si tu l’as déjà, garde-le'}.`,
    sides: {a: 'Testé seulement comme challenger.', d: 'Testé seulement en défense.'}},
  es: {loc: 'es-ES', title: 'Potentials para el Peak Challenge',
    mode: 'Solo para Peak. En Club Contest suele ser mejor otra build: cambia a «CC» arriba.', cc: 'Versión CC', perfect: 'Potentials perfectos (Peak)',
    intro: 'Para cada personaje (Global y JP), la mejor build de potentials en partidos de Peak (un set a 5 puntos): set de 4 y set de 2, la pieza del hueco I, las stats principales en II, IV y VI y el orden de las substats. Toca un personaje para ver los detalles.',
    how2: (d, v, hi, lo) => `A fecha de ${d} · motor ${v}. Cada personaje juega en el mejor equipo de ataque y en el mejor equipo de defensa de su región que lo usan de verdad (cartas de Global en equipos de Global, cartas de JP en todos), contra el top 5 del otro lado. Si ningún equipo meta lo usa, o solo como truco inicial (cambiado tras el rally 1) o sin uso en el banquillo, ocupa el lugar de su posición en el mejor equipo. SP, UR y SSR: ${hi} partidos por build, todos los demás ${lo}. Todas las piezas a +12.`,
    xn: {aw: 'Awareness no le aporta nada: sus críticos de ataque están garantizados por habilidades.', rf: 'Reflex no le aporta nada: sus críticos de defensa están garantizados por habilidades.'},
    jp: 'JP', spot: 'Ningún equipo meta lo usa: probado en el lugar de su posición en el mejor equipo.', trick: 'Los equipos meta solo lo usan como truco inicial o lo dejan en el banquillo: probado en el lugar de su posición en el mejor equipo.',
    t3: (sets, d, v) => `2+2+2 (${sets}): ${d} frente a 4+2 (${v}). Tres bonus de 2 piezas, pero sin efecto de set de 4.`, t3v: ['mejor', 'casi igual', '4+2 es mejor'],
    how: (d, v) => `A fecha de ${d} · motor ${v}. Cada personaje ocupa el lugar de su posición en el mejor equipo meta de Global (alineación tras los cambios; un atacante recibe los balones, un colocador coloca). Juega la mitad de los partidos como retador contra las 5 mejores defensas y la otra mitad como defensa contra los 5 mejores equipos de ataque. SP, UR y SSR: 200 partidos por build, todos los demás 100. Todas las piezas a +12.`,
    noise: 'Los números son puntos por set. Un set es corto, así que el resultado varía: las diferencias de hasta unos 0,1 puntos están dentro de la precisión de la medición. Lo que está tan cerca aparece como «casi igual» o «cualquiera».',
    slotI: 'El hueco I siempre tiene la stat principal del set del que viene la pieza. La stat principal solo se elige en II, IV y VI.',
    avg: 'Lo que aportan los potentials de media, en puntos por set (entre paréntesis: número de personajes):',
    avgNote: 'Donde más cuentan los potentials es en los atacantes. Un bloqueador solo se beneficia si es el bloqueador principal de su equipo (el que tiene más Block o un Ult de bloqueo listo), porque solo cuenta su valor. En colocadores, sacadores y la mayoría de los receptores, sus propios potentials apenas cambian el resultado en el cálculo de esta página, así que allí la elección del set casi no importa.',
    search: 'Buscar: Korai, Jazz …', all: 'Todos', allRar: 'Todas las rarezas', allRole: 'Todos los roles', count: n => n === 1 ? '1 personaje' : n + ' personajes', none: 'Sin resultados.', noData: 'No hay datos de la guía cargados.',
    role: {power: 'Atacante Power', quick: 'Atacante Quick', block: 'Bloqueador', receive: 'Receptor', set: 'Colocador', dump: 'Setter Dump', serve: 'Sacador'},
    gain: 'puntos por set gracias a los potentials', gainLow: 'apenas medible', sets: 'Sets', sameBonus: b => `mismo bonus de 2 piezas: ${b}`, slot: 'Hueco I', mains: 'Stats principales', subs: 'Substats', test: 'En la prueba',
    any: (s) => `${s} +300, de cualquiera de los sets`, must: (s, from, other, os) => `${s} +300: solo una pieza ${from}. Una pieza de ${other} daría aquí ${os}.`,
    soft: (s, from, other, os) => `${s} +300 con una pieza ${from}. Una pieza de ${other} daría aquí ${os}, pero apenas cambia nada.`, set4of: s => `del set de 4 (${s})`, set2of: s => `del set de 2 (${s})`,
    egal: 'cualquiera', near: 'casi igual', all4: 'Todos los sets de 4 probados son casi igual de buenos.', subNone: 'ninguna substat destaca de forma medible', flat: 'fijo', pts: 'pts', l4: 'Set de 4', l2: 'Bonus de 2 piezas', lsub: 'Substats (+15 tiradas)',
    tieRole: (o, d, r) => `En la prueba, ${o} quedó ${d} puntos por set por delante. No es una ventaja segura${r ? ', así que decide su rol' : ': si ya lo tienes, quédatelo'}.`,
    sides: {a: 'Probado solo como retador.', d: 'Probado solo en defensa.'}},
  pt: {loc: 'pt-BR', title: 'Potentials para o Peak Challenge',
    mode: 'Só para Peak. No Club Contest outra build costuma ser melhor: mude para “CC” no topo.', cc: 'Versão CC', perfect: 'Potentials perfeitos (Peak)',
    intro: 'Para cada personagem (Global e JP), a melhor build de potentials em partidas de Peak (um set até 5 pontos): set de 4 e set de 2, a peça do espaço I, os atributos principais em II, IV e VI e a ordem dos substats. Toque em um personagem para ver os detalhes.',
    how2: (d, v, hi, lo) => `Situação em ${d} · motor ${v}. Cada personagem joga no melhor time de ataque e no melhor time de defesa da sua região que realmente o usam (cartas Global em times Global, cartas JP em todos), contra o top 5 do outro lado. Se nenhum time meta o usa, ou só como truque inicial (substituído após o rali 1) ou sem uso no banco, ele ocupa o lugar da sua posição no melhor time. SP, UR e SSR: ${hi} partidas por build, todos os outros ${lo}. Todas as peças em +12.`,
    xn: {aw: 'Awareness não ajuda em nada: os críticos de ataque dele são garantidos por habilidades.', rf: 'Reflex não ajuda em nada: os críticos de defesa dele são garantidos por habilidades.'},
    jp: 'JP', spot: 'Nenhum time meta o usa: testado no lugar da sua posição no melhor time.', trick: 'Os times meta só o usam como truque inicial ou o deixam no banco: testado no lugar da sua posição no melhor time.',
    t3: (sets, d, v) => `2+2+2 (${sets}): ${d} em relação a 4+2 (${v}). Três bônus de 2 peças, mas sem efeito de set de 4.`, t3v: ['melhor', 'quase igual', '4+2 é melhor'],
    how: (d, v) => `Situação em ${d} · motor ${v}. Cada personagem ocupa o lugar da sua posição no melhor time meta Global (escalação depois das substituições; um atacante recebe as bolas, um levantador levanta). Ele joga metade das partidas como desafiante contra as 5 melhores defesas e a outra metade como defesa contra os 5 melhores times de ataque. SP, UR e SSR: 200 partidas por build, todos os outros 100. Todas as peças em +12.`,
    noise: 'Os números são pontos por set. Um set é curto, então o resultado varia: diferenças de até cerca de 0,1 ponto estão dentro da precisão da medição. O que fica tão perto aparece como “quase igual” ou “tanto faz”.',
    slotI: 'O espaço I tem sempre o atributo principal do set de onde vem a peça. Só dá para escolher o atributo principal em II, IV e VI.',
    avg: 'O que os potentials trazem em média, em pontos por set (entre parênteses: número de personagens):',
    avgNote: 'Os potentials contam mais para os atacantes. Um bloqueador só ganha com eles quando é o bloqueador principal do time (o que tem o Block mais alto ou um Ult de bloqueio pronto), porque só o valor dele conta. Para levantadores, sacadores e a maioria dos receptores, os próprios potentials quase não mudam o resultado no cálculo desta página, então ali a escolha do set quase não importa.',
    search: 'Buscar: Korai, Jazz …', all: 'Todos', allRar: 'Todas as raridades', allRole: 'Todas as funções', count: n => n === 1 ? '1 personagem' : n + ' personagens', none: 'Nenhum resultado.', noData: 'Nenhum dado do guia carregado.',
    role: {power: 'Atacante Power', quick: 'Atacante Quick', block: 'Bloqueador', receive: 'Receptor', set: 'Levantador', dump: 'Setter Dump', serve: 'Sacador'},
    gain: 'pontos por set com os potentials', gainLow: 'quase não mensurável', sets: 'Sets', sameBonus: b => `mesmo bônus de 2 peças: ${b}`, slot: 'Espaço I', mains: 'Atributos principais', subs: 'Substats', test: 'No teste',
    any: (s) => `${s} +300, de qualquer um dos sets`, must: (s, from, other, os) => `${s} +300: só uma peça ${from}. Uma peça de ${other} daria aqui ${os}.`,
    soft: (s, from, other, os) => `${s} +300 com uma peça ${from}. Uma peça de ${other} daria aqui ${os}, mas isso quase não faz diferença.`, set4of: s => `do set de 4 (${s})`, set2of: s => `do set de 2 (${s})`,
    egal: 'tanto faz', near: 'quase igual', all4: 'Todos os sets de 4 testados são quase igualmente bons.', subNone: 'nenhum substat se destaca de forma mensurável', flat: 'fixo', pts: 'pts', l4: 'Set de 4', l2: 'Bônus de 2 peças', lsub: 'Substats (+15 rolagens)',
    tieRole: (o, d, r) => `No teste, ${o} ficou ${d} ponto por set à frente. Não é uma vantagem segura${r ? ', então a função dele decide' : ': se você já tem, mantenha'}.`,
    sides: {a: 'Testado só como desafiante.', d: 'Testado só na defesa.'}}
};
let L = T.de;
const num = (v, d) => (+v).toLocaleString(L.loc, {minimumFractionDigits: d == null ? 2 : d, maximumFractionDigits: d == null ? 2 : d});
const sgn = v => (v > 0 ? '+' : v < 0 ? '−' : '±') + num(Math.abs(v));
// an option is as good as the best when its distance is inside the noise of the test
const tied = x => x[1] > -Math.max(0.05, 2 * (x[2] || 0));
const ties = list => (list || []).filter((x, i) => i === 0 || tied(x)).map(x => x[0]);
// In a tie the role decides (25.12.2026, tools/pot/rolle.cjs, field rl: the slots where it did): the recommended option stands first and keeps its distance;
// what was ahead of it in the test
const ahead = list => { const l = list || [], x = l.slice(1).sort((p, q) => q[1] - p[1])[0]; return x && x[1] - l[0][1] > 0.004 ? x : null; };
const subName = k => { const m = String(k).match(/^(\w+?)(Pct|Flat)$/); return m ? STAT[m[1]] + (m[2] === 'Pct' ? ' %' : ' ' + L.flat) : STAT[k] || k; };
const ROLE_COL = {S: '#3f9f48', WS: '#25a9c6', MB: '#d03a38', OP: '#a64cac', Li: '#e59a2f'};
const POS_TXT = {Li: [22, 20, '#9a5a12'], S: [12, 22, '#1d6427'], WS: [33, 18.5], OP: [31, 18.5], MB: [33, 18.5]};
function posIcon(pos) {
  const col = ROLE_COL[pos] || '#888', [w, fs, dark] = POS_TXT[pos] || [30, 18];
  const txt = dark ? `fill="#fff" stroke="${dark}" stroke-width="2.6"` : `fill="${col}" stroke="#fff" stroke-width="3.4"`;
  return `<svg class="posi" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19" fill="rgba(255,255,255,.62)"/><circle cx="20" cy="20" r="15.2" fill="#15151c"/><circle cx="20" cy="20" r="12.8" fill="${col}"/><text x="20" y="${(20 + fs * 0.35).toFixed(1)}" text-anchor="middle" textLength="${w}" lengthAdjust="spacingAndGlyphs" font-size="${fs}" ${txt} stroke-linejoin="round" paint-order="stroke" font-family="Arial Black, Arial, sans-serif" font-weight="900">${pos}</text></svg>`;
}
function face(c) {
  let art = ''; try { art = H.ART && H.ART.half ? H.ART.half(c) : ''; } catch (e) { art = ''; }
  return `<span class="pk-face r-${String(c.rarity).toLowerCase()}" style="--rc:${ROLE_COL[c.pos] || '#888'}" aria-hidden="true"><span class="art">${art}</span>${posIcon(c.pos)}</span>`;
}
const St = {q: '', pos: 'all', rar: 'all', role: 'all', open: new Set()};
const RAR = ['SP', 'UR', 'SSR', 'SR', 'R', 'N'];
function cmp(list, label, role) {
  if (!list || list.length < 2) return '';
  const a = ahead(list);
  return `<p class="pp-t">${list.map((x, i) => `<span class="${i === 0 ? 'on' : tied(x) ? 'eq' : ''}">${esc(label(x[0]))}${i === 0 && !a ? '' : ' ' + (Math.abs(x[1]) < 0.005 ? '±0' : sgn(x[1]))}</span>`).join('')}</p>${a ? `<p class="small">${esc(L.tieRole(label(a[0]), num(a[1] - list[0][1]), role))}</p>` : ''}`;
}
function card(c, g) {
  const two = (GROUPS2[g.b2] || []).filter(s => s !== g.s4), st4 = H.setStat(g.s4), st2 = H.setStat(g.s2);
  const altI = (g.fI || []).find(x => x[0] !== g.I), mustI = st4 !== st2 && altI && !tied(altI);
  const from = st4 === g.I ? L.set4of(g.s4) : L.set2of(two.join(' / ')), other = st4 === g.I ? two.join(' / ') : g.s4, os = STAT[st4 === g.I ? st2 : st4];
  const slotI = st4 === st2 ? L.any(STAT[g.I]) : mustI ? L.must(STAT[g.I], from, other, os) : L.soft(STAT[g.I], from, other, os);
  const main = (slot, list, k) => { const t = list ? ties(list) : [k], all = list && list.length > 2 && t.length === list.length;
    return `<span><i>${slot}</i>${all ? L.egal : t.map(x => esc(mainName(x))).join(' / ') + (t.length > 1 ? ` <small>${L.near}</small>` : '')}</span>`; };
  const good = g.subs.filter(x => x[1] > Math.max(0.03, 1.5 * (x[2] || 0)));
  const low = !(g.g > Math.max(0.1, 2 * (g.gs || 0)));
  const t4 = ties(g.f4).filter(x => x !== g.s4), eq4 = !t4.length ? '' : `<br><small>${g.f4 && t4.length === g.f4.length - 1 ? L.all4 : L.near + ': ' + esc(t4.join(', '))}</small>`;
  const sideNote = (g.sd === 'a' || g.sd === 'd' ? `<small>${L.sides[g.sd]}</small> ` : '') + (g.own === 0 ? `<small>${g.st ? L.trick : L.spot}</small>` : '') + (g.x || []).map(k => L.xn && L.xn[k] ? ` <small>${L.xn[k]}</small>` : '').join('');
  const by = k => (g.rl || []).includes(k);   // a tie where his role decided
  const t3 = g.t3 ? (() => { const [sets, , d, se] = g.t3, lim = Math.max(0.05, 2 * (se || 0)); return `<div class="pp-tl">2+2+2</div><p class="pp-t"><span class="${d > -lim ? 'eq' : ''}">${esc(L.t3(sets.join(' / '), Math.abs(d) < 0.005 ? '±0' : sgn(d), L.t3v[d > lim ? 0 : d > -lim ? 1 : 2]))}</span></p>`; })() : '';
  return `<details class="pp-c" data-pp="${c.id}" ${St.open.has(c.id) ? 'open' : ''}><summary>${face(c)}
      <span class="pp-nm"><b>${esc(c.name)}</b><small>${c.rarity} · ${c.pos} · ${L.role[g.r] || g.r}${(H.isGlobal ? H.isGlobal(c.id) : g.gl !== 0) ? '' : ' · ' + L.jp}</small><span class="pp-sets"><b>4×</b> ${esc(g.s4)} <b>+ 2×</b> ${esc(two.join(' / '))}</span></span>
      <span class="pp-g${low ? ' low' : ''}"><b>${low ? L.gainLow : sgn(g.g)}</b>${low ? '' : L.gain}</span></summary>
    <dl class="pp-b">
      <dt>${L.sets}</dt><dd><b>4×</b> ${esc(g.s4)} <b>+ 2×</b> ${esc(two.join(' / '))} <small>(${esc(L.sameBonus(bonus(g.b2)))})</small>${eq4}</dd>
      <dt>${L.slot}</dt><dd>${esc(slotI)}</dd>
      <dt>${L.mains}</dt><dd class="pp-m">${main('II', g.fII, g.II)}${main('IV', g.fIV, g.IV)}${main('VI', g.fVI, g.VI)}</dd>
      <dt>${L.subs}</dt><dd class="pp-sub">${good.length ? good.map(x => `<span>${esc(subName(x[0]))}</span>`).join('<span class="sep" aria-hidden="true">›</span>') : `<small>${L.subNone}</small>`}</dd>
      <dt>${L.test}</dt><dd>${sideNote}
        <div class="pp-tl">${L.l4}</div>${cmp(g.f4, x => x, by('s4'))}
        <div class="pp-tl">${L.l2}</div>${cmp(g.f2, x => bonus(x), by('two'))}
        <div class="pp-tl">II</div>${cmp(g.fII, mainName, by('II'))}<div class="pp-tl">IV</div>${cmp(g.fIV, mainName, by('IV'))}<div class="pp-tl">VI</div>${cmp(g.fVI, mainName, by('VI'))}
        ${t3}<div class="pp-tl">${L.lsub}</div><p class="pp-t">${g.subs.map(x => `<span>${esc(subName(x[0]))} ${Math.abs(x[1]) < 0.005 ? '±0' : sgn(x[1])}</span>`).join('')}</p></dd>
    </dl></details>`;
}
function items() {
  const G = (P && P.chars) || {}, q = St.q.trim().toLowerCase();
  return Object.keys(G).map(id => CH[id]).filter(c => c && (St.pos === 'all' || c.pos === St.pos) && (St.rar === 'all' || c.rarity === St.rar) && (St.role === 'all' || G[c.id].r === St.role)
    && (!q || c.name.toLowerCase().includes(q) || String(G[c.id].s4).toLowerCase().includes(q)))
    .sort((a, b) => RAR.indexOf(a.rarity) - RAR.indexOf(b.rarity) || (window.hfhRelIdx ? window.hfhRelIdx(a.id) - window.hfhRelIdx(b.id) : 0) || a.id - b.id);   // nach Erscheinen (relorder.js)
}
const roleAvg = () => { const m = {}; for (const g of Object.values(P.chars)) { const o = m[g.r] = m[g.r] || [0, 0]; o[0] += g.g; o[1]++; } return Object.entries(m).map(([r, o]) => [r, o[0] / o[1], o[1]]).sort((x, y) => y[1] - x[1]); };
function listHtml() { const it = items(); return {n: it.length, html: it.map(c => card(c, P.chars[c.id])).join('') || `<p class="muted">${L.none}</p>`}; }
function html() {
  L = T[lang()] || T.en;
  if (!P) return `<div class="pk-page"><div class="panel"><h2>${L.title}</h2><p class="warn">${L.noData}</p></div></div>`;
  const chip = (k, v, lab) => `<button type="button" class="chip ${St[k] === v ? 'on' : ''}" data-ppf="${k}" data-ppv="${v}" aria-pressed="${St[k] === v}">${esc(lab)}</button>`;
  const roles = [...new Set(Object.values(P.chars).map(g => g.r))].filter(r => L.role[r]);
  const l = listHtml();
  return `<div class="pk-page pp" data-noi18n><div class="panel"><h2>${L.title}</h2>
    <p class="hint basic pp-mode"><b>${esc(L.mode)}</b> <a href="/#cc/potential-guide" target="_top">${esc(L.cc)} →</a> · <a href="/#pot/perfect-peak" target="_top">${esc(L.perfect)} →</a></p>
    <p class="hint basic">${L.intro}</p><p class="hint basic">${L.slotI}</p><p class="hint basic">${L.noise}</p>
    <p class="hint basic">${L.avg}</p><p class="pp-t">${roleAvg().map(([r, v, n]) => `<span>${esc(L.role[r] || r)} ${sgn(v)} <small>(${n})</small></span>`).join('')}</p><p class="hint basic">${L.avgNote}</p>
    <div class="pp-f"><input class="pp-q" id="ppQ" type="search" placeholder="${esc(L.search)}" value="${esc(St.q)}" aria-label="${esc(L.search)}" autocomplete="off">
      <div class="chips" role="group">${chip('pos', 'all', L.all)}${['WS', 'MB', 'S', 'OP', 'Li'].map(p => chip('pos', p, p)).join('')}</div>
      <div class="chips" role="group">${chip('rar', 'all', L.allRar)}${RAR.map(r => chip('rar', r, r)).join('')}</div>
      <div class="chips" role="group">${chip('role', 'all', L.allRole)}${roles.map(r => chip('role', r, L.role[r])).join('')}</div></div>
    <p class="pp-cnt" id="ppCnt" aria-live="polite">${L.count(l.n)}</p>
    <div class="pp-list" id="ppList">${l.html}</div>
    <p class="hint basic">${esc(P.method ? L.how2(P.date, P.ver, P.seeds.hi, P.seeds.lo) : L.how(P.date, P.ver))}</p></div></div>`;
}
function bind(root) {
  if (!P || !root) return;
  const list = root.querySelector('#ppList'), cnt = root.querySelector('#ppCnt'), q = root.querySelector('#ppQ'); if (!list) return;
  const draw = () => { const l = listHtml(); list.innerHTML = l.html; cnt.textContent = L.count(l.n); };
  q.addEventListener('input', () => { St.q = q.value; draw(); });
  root.querySelectorAll('[data-ppf]').forEach(b => b.addEventListener('click', () => {
    St[b.dataset.ppf] = b.dataset.ppv;
    root.querySelectorAll(`[data-ppf="${b.dataset.ppf}"]`).forEach(x => { const on = x.dataset.ppv === St[b.dataset.ppf]; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
    draw();
  }));
  list.addEventListener('toggle', e => { const d = e.target; if (d && d.dataset && d.dataset.pp) { if (d.open) St.open.add(+d.dataset.pp); else St.open.delete(+d.dataset.pp); } }, true);
}
H.peakPot = {html, bind};
})();
