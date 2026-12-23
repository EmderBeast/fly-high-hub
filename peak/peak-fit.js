/* Peak Challenge – the "?" of every meta team (21.11.2026, wish of the user: like the "?" of "Beste Teams" in the CC simulator,
 * but about why the players fit each other).
 * Adds a round "?" button to the head of every team in the meta lists (rows with an "Als Gegner" / "Als mein Team" button) and
 * opens a dialog: the team's bonds, and for every player what he gives the others, whom of this team that reaches and from
 * whom he gets something. Works on its own (watches #view), so index.html only loads this file after the page logic.
 *
 * Where the text comes from:
 * - RULES: one entry per character, written from his skill texts (S1–S4, R2, R4). An entry names the teammates it reaches
 *   by a test on the lineup (players with a block skill, a set skill, the "Team Morale" tag, of a school, diagonal to him …),
 *   so the same entry gives the right names in every team.
 * - BONDS: a short text per bond; a bond is listed when all its members stand in the team (start, after the subs or libero).
 *   Other bonds show the game text.
 * - PEAK_FIT (peak-fit-data.js, optional): measured with the match engine. Per team (same key as peak-why.js):
 *   solo[id] = [win rate lost, points per set lost] when this player's whole kit is off (all four skills at level 0, so also
 *   R2/R4), pair = [idA, idB, i, points per set, win rate lost without both kits]; i = W - W(A off) - W(B off) + W(both off),
 *   same seeds. i clearly above 0: the two bring more together than each alone. i clearly below 0: each covers for the
 *   other, the team only breaks down without both (typical for two blockers). Shown from 5 percentage points; the kit of
 *   one player from 3. Teams without data show the texts only.
 */
(function () {
'use strict';
const H = window.HFH, META = window.PEAK_META, RAW = window.HFH_RAW;
if (!H || !META || !RAW) return;
const FIT = (window.PEAK_FIT && window.PEAK_FIT.teams) || {};
const CH = {}; for (const c of RAW.characters || []) CH[c.id] = c;
const BD = RAW.bonds || [];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const short = id => CH[id] ? (H.shortName ? H.shortName(CH[id].name) : CH[id].name) : '?';
const lang = () => { try { const v = JSON.parse(localStorage.getItem('peak.lang') || 'null'); if (v) return v; } catch (e) { /* no storage */ } return (document.documentElement.lang || 'de').slice(0, 2); };
const de = () => lang() === 'de';
const sig = (side, c) => side + '|' + Object.values(c.end).map(Number).sort((a, b) => a - b).join(',') + '|' + (c.liOrig || c.li) + '|' + (c.subs || 0) + '|' + c.coach;

// ---------------------------------------------------------------- tests on a character's kit
const SK = ['S1', 'S2', 'S3', 'S4'];
const tags = id => { const o = []; for (const k of SK) { const s = CH[id] && CH[id].skills && CH[id].skills[k]; if (s && s.tags) o.push(s.tags); } return o; };
const has = (id, t) => tags(id).some(a => a.includes(t));
const blockUlt = id => tags(id).some(a => a.includes('Block') && a.includes('Ultimate'));
const spikes = id => has(id, 'Power Attack') || has(id, 'Quick Attack') || has(id, 'Spike');
const school = (id, s) => CH[id] && CH[id].school === s;
const quickTag = id => [].concat((CH[id] && CH[id].specialty) || []).includes('Quick');
const list = (ids, d) => { const n = ids.map(short); return n.length < 2 ? n.join('') : n.slice(0, -1).join(', ') + (d ? ' und ' : ' and ') + n[n.length - 1]; };

// ---------------------------------------------------------------- what each character gives his team
// to(x): the teammates the effect reaches (x.o = the other players on the court, x.c = the meta entry); missing = the whole team.
// t: [German, English]; {N} = their names. need: skip the entry when nobody is reached.
// bench: the entry is for the player sitting on the bench (all other entries need him on the court)
const R = (id, t, to, need, bench) => ({id, t, to, need: need !== false && !!to, bench: !!bench});
const RULES = [
  R(5505, ['Bringt beiden Teams jede Runde 60 Moral und macht aus dem eigenen Awakening +30 % Grundwerte für alle auf dem Feld. Davon leben vor allem {N}: Ihre Skills hängen an der Moral oder am Awakening.',
    'Gives both teams 60 morale every round and turns his side\'s awakening into +30 % basic stats for everyone on the court. {N} profit most: their skills depend on morale or on the awakening.'], x => x.o.filter(i => has(i, 'Team Morale'))),
  R(5505, ['Im Awakening haben seine Skills keine Abklingzeit, er schlägt dann fast jeden Ball mit Ultimate.', 'During the awakening his skills have no cooldown, so he spikes almost every ball with his ultimate.']),
  R(5506, ['Gibt allen bis zu 40 % Defense Technique, je mehr Moral das Team sammelt. Moral bringen hier {N}.', 'Gives everyone up to 40 % Defense Technique, the more morale the team gains. Morale comes from {N} here.'], x => x.o.filter(i => has(i, 'Team Morale'))),
  R(5506, ['Am Anfang sind alle seine Abwehraktionen kritisch. Nach vier Awakening-Runden wird er selbst zum Angreifer mit kritischem Ultimate ohne Abklingzeit.', 'At first all his defensive plays are critical. After four awakening rounds he turns into an attacker whose ultimate is critical and has no cooldown.']),
  R(5507, ['Wird für jeden Spieler mit „Team Morale“-Skill stärker (+7 % Annahme und Save, +10 Moral). Bei mehr als drei sind seine Annahmen immer kritisch. In diesem Team zählen dafür {N}.',
    'Grows with every player who has a “Team Morale” skill (+7 % receive and save, +10 morale). With more than three, his receives are always critical. In this team {N} count for that.'], x => x.o.filter(i => has(i, 'Team Morale'))),
  R(5601, ['Sein Block-Ultimate hat keine Abklingzeit und wird mit jedem Einsatz stärker. Nach jedem zweiten Ultimate eines Mitspielers bekommt dieser +15 % ATK und DEF Technique, und das Team 10 Moral.',
    'His block ultimate has no cooldown and grows with every use. After every second ultimate of a teammate that player gets +15 % ATK and DEF Technique and the team 10 morale.']),
  R(5702, ['Kürzt lange Abklingzeiten von Block-Ultimates (über 8 Netzüberquerungen: −4) und gibt Blockern mit kurzer Abklingzeit +15 % Grundwerte. Das trifft {N}.',
    'Cuts long cooldowns of block ultimates (above 8 net crossings: −4) and gives blockers with a short cooldown +15 % basic stats. That reaches {N}.'], x => x.o.filter(blockUlt)),
  R(5702, ['Jede Ballberührung des Teams stärkt seinen Block und gibt am Rundenende allen ATK und DEF Technique (bis 60 %).', 'Every touch of the team strengthens his block and gives everyone ATK and DEF Technique at the end of the round (up to 60 %).']),
  R(6101, ['Sobald ein Mitspieler ein Block-Ultimate nutzt, ist seins sofort wieder bereit und sein Block steigt für eine Runde um 1500. Auslöser hier: {N}.',
    'As soon as a teammate uses a block ultimate, his own is ready again and his block rises by 1500 for a round. Triggers here: {N}.'], x => x.o.filter(blockUlt)),
  R(6101, ['Kritische Blocks und Spikes des Teams schwächen den gegnerischen Angreifer oder Blocker (Strength −1 % je Stufe, bis 10).', 'Critical blocks and spikes of the team weaken the opposing spiker or blocker (Strength −1 % per stack, up to 10).']),
  R(5302, ['Gibt den Spielern in seiner Reihe +30 % Spirit. Steht er vorne, bekommen alle +20 % ATK Technique, hinten +20 % DEF Technique. Trifft sein Block-Ultimate perfekt, bekommen alle +15 % Grundwerte.',
    'Gives the players in his row +30 % Spirit. In the front row everyone gets +20 % ATK Technique, in the back row +20 % DEF Technique. A perfect block ultimate gives everyone +15 % basic stats.']),
  R(5701, ['Berührt ein Spieler mit Block-Skill den Ball, steigen dessen Block und Angriff um 6 % (bis 3×), mit Block-Ultimate doppelt so stark. Das trifft {N}.',
    'When a player with a block skill touches the ball, his block and attack rise by 6 % (up to 3×), twice as much with a block ultimate. That reaches {N}.'], x => x.o.filter(i => has(i, 'Block'))),
  R(5701, ['Richtet sich nach der gewählten Speciality: Bei Block oder Quick +3000 Block, bei Power oder Receive +3000 Annahme. Jeder passende Skill eines Mitspielers stärkt ihn weiter.',
    'Follows the chosen specialty: +3000 block with Block or Quick, +3000 receive with Power or Receive. Every matching skill of a teammate makes him stronger.']),
  R(5801, ['Nach jeder guten Ballberührung bekommt der nächste Spieler mit Annahme-Skill +10 bis 15 % Grundwerte. Annahme-Skills haben hier {N}.',
    'After every good touch the next player with a receive skill gets +10 to 15 % basic stats. {N} have receive skills here.'], x => x.o.filter(i => has(i, 'Receive'))),
  R(5801, ['Einmal pro Runde macht er aus einer schlechten Annahme eine perfekte. Seine [Maintain]-Stufen geben allen Awareness und Reflex.', 'Once per round he turns a bad receive into a perfect one. His [Maintain] stacks give everyone Awareness and Reflex.']),
  R(5802, ['Sein Block-Skill wird um 150 % stärker, wenn die anderen vorne auch Block-Skills haben: {N}.', 'His block skill gets 150 % stronger when the others in the front row have block skills too: {N}.'], x => x.o.filter(i => has(i, 'Block'))),
  R(5802, ['Wer punktet, bekommt [Scoring Ace] (+1000 Grundwerte, mit R2 +15 %). Lev übernimmt die Hälfte der Werte dieses Spielers.', 'Whoever scores gets [Scoring Ace] (+1000 basic stats, +15 % with R2). Lev takes over half of that player\'s stats.']),
  R(5802, ['Mit R4 bekommen alle auf dem Feld +20 % Power je PERFECT-Berührung des Teams im Ballwechsel, solange Lev dort steht. Der [Scoring Ace] bekommt je eigenem Punkt +5 % Strength und Spirit (bis 50 %).', 'With R4 everyone on the court gets +20 % power per PERFECT touch of the team in the rally, as long as Lev stands there. The [Scoring Ace] gets +5 % Strength and Spirit per own point (up to 50 %).']),
  R(5903, ['Jedes Zuspiel-Skill eines Mitspielers macht sein Annahme-Ultimate sofort wieder bereit, und sein eigenes Zuspiel wird pro Spieler mit Zuspiel-Skill stärker. Das sind {N}.',
    'Every set skill of a teammate makes his receive ultimate ready again, and his own set grows per player with a set skill. Those are {N}.'], x => x.o.filter(i => has(i, 'Set'))),
  R(5903, ['Sein Save ist immer perfekt und bringt 40 Moral. Setzt er oder ein Quick-Spieler, bekommt der Angreifer Strength und ATK Technique.', 'His save is always perfect and brings 40 morale. When he or a Quick player sets, the spiker gets Strength and ATK Technique.']),
  R(5901, ['Nutzt ein Mitspieler ein Spike-Skill, sammelt er [Yearning] für seinen nächsten Quick. Das liefern {N}.', 'When a teammate uses a spike skill he gains [Yearning] for his next quick. {N} deliver that.'], x => x.o.filter(spikes)),
  R(5901, ['Sein Quick-Ultimate ignoriert Blocks. Danach bekommen alle +20 % Quick Attack bis zu ihrem nächsten Schlag.', 'His quick ultimate ignores blocks. After it everyone gets +20 % Quick Attack until their next spike.']),
  R(5902, ['Zuspiele aller Spieler sind 60 % stärker. Nutzt jemand ein Quick-Skill, bekommt er +40 % Strength, bei einem Schlag, der Blocks ignoriert, weitere 60 %. Quick-Skills haben {N}.',
    'Everyone\'s sets are 60 % stronger. Whoever uses a quick skill gets +40 % Strength, another 60 % when the spike ignores blocks. {N} have quick skills.'], x => x.o.filter(i => has(i, 'Quick Attack'))),
  R(5602, ['Spieler mit höchstens 30 % Awareness bekommen jede Runde +10 % ATK und DEF Technique, nach seinem Zuspiel-Ultimate nochmal +20 % / +15 %. Sein Aufschlag sperrt dem Gegner die Spike- oder Annahme-Ultimates.',
    'Players with at most 30 % Awareness get +10 % ATK and DEF Technique every round, and +20 % / +15 % more after his set ultimate. His serve locks the opponent\'s spike or receive ultimates.']),
  R(5603, ['Jedes Zuspiel-Skill eines Mitspielers stärkt sein eigenes Zuspiel und gibt allen +10 % Quick Attack (bis 30 %). Zuspiel-Skills haben {N}.',
    'Every set skill of a teammate strengthens his own set and gives everyone +10 % Quick Attack (up to 30 %). {N} have set skills.'], x => x.o.filter(i => has(i, 'Set'))),
  R(5501, ['Der Spieler diagonal zu ihm wird [Inspired]: +30 % Awareness, Reflex und Grundwerte. In dieser Aufstellung ist das {N}.',
    'The player diagonal to him becomes [Inspired]: +30 % Awareness, Reflex and basic stats. In this lineup that is {N}.'], x => { const e = x.line, s = e.indexOf(5501); return s < 0 ? [] : [e[(s + 3) % 6]].filter(i => CH[i]); }),
  R(5501, ['Jedes Ultimate eines Mitspielers gibt [Attack Tempo]. Ab sechs Stufen wird der nächste Schlag deutlich stärker, und alle bekommen Awareness.', 'Every ultimate of a teammate gives [Attack Tempo]. From six stacks the next spike gets much stronger and everyone gains Awareness.']),
  R(5502, ['Gibt allen auf dem Feld +30 % Strength (mit R2 weitere 20 %). Sein Annahme-Ultimate ist sofort wieder bereit.', 'Gives everyone on the court +30 % Strength (another 20 % with R2). His receive ultimate is ready again at once.']),
  R(5503, ['Jeder kritische Treffer eines Mitspielers gibt ihm +8 % Awareness. Mit genug Awareness wird sein Ultimate schneller und stärker.', 'Every critical touch of a teammate gives him +8 % Awareness. With enough Awareness his ultimate gets faster and stronger.']),
  R(5402, ['Block-Skills des Teams sammeln [Forged Iron Wall]: erst Awareness und Reflex für alle, dann Block für die vordere Reihe. Wer ein Ultimate nutzt und einen Block-Skill hat, bekommt +35 % Strength und Spirit. Das sind {N}.',
    'The team\'s block skills build [Forged Iron Wall]: first Awareness and Reflex for everyone, then block for the front row. Whoever uses an ultimate and has a block skill gets +35 % Strength and Spirit. Those are {N}.'], x => x.o.filter(i => has(i, 'Block'))),
  R(5401, ['Sein Annahme-Skill gibt allen +10 % Grundwerte für zwei Netzüberquerungen. Er selbst wird im Lauf des Matches stärker.', 'His receive skill gives everyone +10 % basic stats for two net crossings. He himself grows stronger over the match.']),
  R(5102, ['Blockt jemand vorne, bekommt er Block aus den Werten der anderen vorne; nimmt jemand hinten an, Annahme aus den Werten der anderen hinten (je bis 1500). Sein Aufschlag-Skill gibt allen +16 % Grundwerte für eine Runde.',
    'A front-row blocker gets block from the stats of the others in front; a back-row receiver gets receive from the others in the back (up to 1500 each). His serve skill gives everyone +16 % basic stats for a round.']),
  R(5001, ['Gibt der vorderen Reihe +16 % DEF Technique, steht er hinten auch der hinteren. Nach seinem Annahme-Skill haben alle +12 % Grundwerte.', 'Gives the front row +16 % DEF Technique, and the back row too while he is there. After his receive skill everyone has +12 % basic stats.']),
  R(5103, ['Spieler mit Block-Skill bekommen +10 % Block; bei mehr als drei solchen Spielern bekommen alle +10 % Block. Sein Ultimate wird für jeden bereiten Block-Skill der anderen stärker. Block-Skills haben {N}.',
    'Players with a block skill get +10 % block; with more than three of them everyone gets +10 % block. His ultimate grows with every ready block skill of the others. {N} have block skills.'], x => x.o.filter(i => has(i, 'Block'))),
  R(5104, ['Solange sein Block-Skill oder sein Ultimate abklingt, sind die Schläge aller 100 % stärker. Sein Angriff wächst mit den Block-Werten der Spieler mit Block-Skill: {N}.',
    'While his block skill or his ultimate is on cooldown, everyone\'s spikes are 100 % stronger. His attack grows with the block stats of the players with a block skill: {N}.'], x => x.o.filter(i => has(i, 'Block'))),
  R(6001, ['Bekommt pro Nekoma-Spieler auf dem Feld eine Stufe [MAINTAIN] (+20 % Kraft je Stufe beim Ballkontakt) und gibt jeden Ballwechsel einem zufälligen Mitspieler auf dem Feld dieselben Stufen. Nekoma sind hier {N}.',
    'Gets one stack of [MAINTAIN] per Nekoma player on the court (+20 % power per stack on a touch) and gives the same stacks to one random teammate on the court each rally. Nekoma here: {N}.'], x => x.o.filter(i => school(i, 'Nekoma'))),
  R(6002, ['Bekommt pro Karasuno-Spieler auf dem Feld eine Stufe [Fly]. Jede Stufe gibt allen +2 % Grundwerte bei Ballberührung, ab vier Stufen +20 % ATK und DEF Technique. Karasuno sind hier {N}.',
    'Gets one stack of [Fly] per Karasuno player on the court. Each stack gives everyone +2 % basic stats on a touch, from four stacks +20 % ATK and DEF Technique. Karasuno here: {N}.'], x => x.o.filter(i => school(i, 'Karasuno'))),
  R(5303, ['Macht aus jeder normalen Annahme des Teams eine perfekte. Das hilft allen, deren Skills auf perfekte Ballberührungen warten. Jedes Annahme-Skill eines Mitspielers macht sein Ultimate wieder bereit: {N}.',
    'Turns every normal receive of the team into a perfect one. That helps everyone whose skills wait for perfect touches. Every receive skill of a teammate makes his ultimate ready again: {N}.'], x => x.o.filter(i => has(i, 'Receive'))),
  R(5304, ['Verteilt [Tranquil]-Debuffs an beide Teams und nimmt sie dem eigenen wieder ab. Wer einen Debuff verliert, bekommt +15 % ATK und DEF Technique; alle bekommen Strength.', 'Hands out [Tranquil] debuffs to both teams and removes them from his own. Whoever loses a debuff gets +15 % ATK and DEF Technique; everyone gains Strength.']),
  R(5305, ['Wird stärker, sobald er Debuffs verliert, und blockt kritisch, solange er einen hat.', 'Gets stronger when he loses debuffs and blocks critically while he has one.']),
  R(5005, ['Sammelt [Gritty Spirit] aus guten und perfekten Ballberührungen des ganzen Teams. Ab fünf Stufen ist seine Annahme immer perfekt, sein Schlag schwächt Block und Annahme des Gegners um 20 %.', 'Gains [Gritty Spirit] from good and perfect touches of the whole team. From five stacks his receive is always perfect; his spike cuts the opponent\'s block and receive by 20 %.']),
  R(2301, ['Sammelt [Agility] aus perfekten Aktionen des Teams. Ab sieben Stufen ignoriert sein Schlag Blocks. Gegen ein Block-Team zählt gegnerischer Block bei seinem Schlag nicht.', 'Gains [Agility] from the team\'s perfect plays. From seven stacks his spike ignores blocks. Against a Block team the opposing block does not count against his spike.']),
  R(2513, ['Gibt der hinteren Reihe +16 % DEF Technique und +15 % Reflex. Nach einer verstärkten Annahme hat der nächste Angreifer +20 % Angriff.', 'Gives the back row +16 % DEF Technique and +15 % Reflex. After a boosted receive the next spiker has +20 % attack.']),
  R(1104, ['Ein guter Save stärkt das nächste Power-Spike-Skill um 20 %, sein Annahme-Ultimate verkürzt dessen Abklingzeit um 6. Power-Skills haben {N}.', 'A good save boosts the next power spike skill by 20 %, his receive ultimate cuts its cooldown by 6. {N} have power skills.'], x => x.o.filter(i => has(i, 'Power Attack'))),
  R(1207, ['Trifft sein Annahme-Ultimate perfekt, haben Power-Spikes des Teams eine Runde lang +10 bis 20 % Strength.', 'When his receive ultimate is perfect, the team\'s power spikes have +10 to 20 % Strength for a round.']),
  R(1110, ['Gibt allen +13 % Power und Quick Attack, solange er auf dem Feld steht.', 'Gives everyone +13 % Power and Quick Attack while he is on the court.']),
  R(2204, ['Nach jeder brauchbaren Annahme hat die vordere Reihe +12 % Power Attack. Als Starter verhindert er, dass die ersten zwei Annahmen den Punkt kosten.', 'After every usable receive the front row has +12 % Power Attack. As a starter he keeps the first two receives from losing the point.']),
  R(2707, ['Sein Zuspiel gibt dem Angreifer ATK Technique und Quick Attack (bis +25 %) und entfernt dessen Debuffs.', 'His set gives the spiker ATK Technique and Quick Attack (up to +25 %) and removes his debuffs.']),
  R(5203, ['Sitzt er auf der Bank, hat die vordere Reihe +25 % Block (R4).', 'While he sits on the bench the front row has +25 % block (R4).'], null, false, true),
  R(5401, ['Sitzt er auf der Bank, heilt er am Ende jeder Runde die Stamina aller Spieler auf dem Feld (R2).', 'While he sits on the bench he heals the stamina of everyone on the court at the end of every round (R2).'], null, false, true),
  R(6102, ['Solange sein Aufschlag-Skill bereit ist, haben alle mehr ATK und DEF Technique (R2). Auf der Bank ist er das immer.', 'While his serve skill is ready everyone has more ATK and DEF Technique (R2). On the bench it always is.'], null, false, true),
  R(5205, ['Sein Zuspiel und seine Awareness wachsen mit der Moral des Teams. Nutzt ein Mitspieler ein Ultimate, steigt dessen Power Attack (bis +15 %). Moral bringen hier {N}.', 'His set and Awareness grow with the team\'s morale. A teammate who uses an ultimate gains Power Attack (up to +15 %). Morale comes from {N} here.'], x => x.o.filter(i => has(i, 'Team Morale'))),
  R(5205, ['Außerhalb des Awakenings haben alle mehr Strength, ab 600 und 1200 gesammelter Moral noch einmal deutlich mehr. Sein Setter Dump macht die Spike-Skills des Teams sofort wieder bereit.', 'Outside the awakening everyone has more Strength, and clearly more once 600 and 1200 morale are gathered. His setter dump makes the team\'s spike skills ready again at once.']),
  R(5206, ['Bringt am Ende jeder Runde außerhalb des Awakenings Moral und gibt allen +15 % ATK und DEF Technique für eine Runde. Sein Zuspiel gibt im Awakening allen +10 % Power und Quick Attack.', 'Brings morale at the end of every round outside the awakening and gives everyone +15 % ATK and DEF Technique for a round. During the awakening his set gives everyone +10 % Power and Quick Attack.'])
];
// pairs that need each other beyond the tests above: [idA, idB, German, English]
const PAIRS = [
  [5601, 5702, 'Tendos Block-Ultimate bekommt mit jedem Einsatz eine längere Abklingzeit. Hirugami kürzt genau solche langen Abklingzeiten, deshalb blockt Tendo weiter mit Ultimate.',
    'Tendo\'s block ultimate gets a longer cooldown with every use. Hirugami cuts exactly such long cooldowns, so Tendo keeps blocking with his ultimate.'],
  [5601, 6101, 'Tendo blockt fast jeden Ball mit Ultimate. Jedes davon macht Tsukishimas Block-Ultimate sofort wieder bereit.', 'Tendo blocks almost every ball with his ultimate. Each one makes Tsukishima\'s block ultimate ready again.'],
  [5602, 5603, 'Osamus Awareness liegt bei 0 %, also bekommt er Atsumus Bonus für Spieler mit wenig Awareness in jeder Runde.', 'Osamu\'s Awareness is at 0 %, so he gets Atsumu\'s bonus for low-Awareness players every round.'],
  [5602, 5001, 'Hinatas Awareness liegt mit R4 bei 0 %, also bekommt er Atsumus Bonus für Spieler mit wenig Awareness in jeder Runde.', 'With R4 Hinata\'s Awareness is at 0 %, so he gets Atsumu\'s bonus for low-Awareness players every round.'],
  [5304, 5305, 'Kita verteilt Debuffs und nimmt sie wieder ab. Suna wird mit jedem verlorenen Debuff stärker (+200 Quick Attack, bis 8000) und blockt kritisch, solange er einen hat.',
    'Kita hands out debuffs and removes them again. Suna gets stronger with every debuff he loses (+200 Quick Attack, up to 8000) and blocks critically while he has one.'],
  [5303, 5801, 'Yaku macht normale Annahmen perfekt. Nach einer perfekten Annahme ist Kenmas Zuspiel-Ultimate kritisch und hat keine Abklingzeit.', 'Yaku turns normal receives into perfect ones. After a perfect receive Kenma\'s set ultimate is critical and has no cooldown.'],
  [5801, 5802, 'Kenma sorgt für perfekte Annahmen und Zuspiele. Sind beide perfekt, ignoriert Levs Quick-Ultimate den Block.', 'Kenma provides perfect receives and sets. When both are perfect, Lev\'s quick ultimate ignores the block.'],
  [5801, 2301, 'Kenma macht einmal pro Runde aus einer schlechten Annahme eine perfekte. Nakashima sammelt aus jeder perfekten Aktion des Teams [Agility].', 'Once per round Kenma turns a bad receive into a perfect one. Nakashima gains [Agility] from every perfect play of the team.'],
  [5801, 5005, 'Kenma sorgt für perfekte Ballberührungen, aus denen Yamamoto [Gritty Spirit] sammelt.', 'Kenma provides the perfect touches Yamamoto gains [Gritty Spirit] from.'],
  [5902, 5901, 'Kageyamas Bonus für Schläge, die Blocks ignorieren (+100 % Strength), passt genau auf Hinatas Quick-Ultimate.', 'Kageyama\'s bonus for spikes that ignore blocks (+100 % Strength) fits Hinata\'s quick ultimate exactly.'],
  [5902, 5903, 'Mit Kageyama, Nishinoya und weiteren Zuspiel-Skills auf dem Feld setzt fast jeder Ball ein Skill frei, und Nishinoyas Annahme-Ultimate ist dauernd bereit.', 'With Kageyama, Nishinoya and more set skills on the court almost every ball triggers a skill, and Nishinoya\'s receive ultimate is ready all the time.'],
  [5505, 5903, 'Nishinoyas perfekter Save bringt 40 Moral. Das bringt Bokutos Team schneller ins Awakening.', 'Nishinoya\'s perfect save brings 40 morale. That gets Bokuto\'s team into the awakening sooner.'],
  [5701, 5702, 'Hirugami hat Block-Skill und Block-Ultimate, bekommt also Korais doppelten Bonus auf Block und Angriff.', 'Hirugami has a block skill and a block ultimate, so he gets Korai\'s double bonus on block and attack.'],
  [5402, 5702, 'Koganegawas [HIGH WALL] gibt dem Block-Ultimate eines Mitspielers +100 % Block. Hirugami blockt am häufigsten mit Ultimate.', 'Koganegawa\'s [HIGH WALL] gives a teammate\'s block ultimate +100 % block. Hirugami blocks with his ultimate most often.'],
  [5103, 5104, 'Aones Ultimate schickt alle bereiten Block-Skills in die Abklingzeit. Solange Futakuchis Block-Skill abklingt, sind die Schläge aller 100 % stärker.', 'Aone\'s ultimate puts all ready block skills on cooldown. While Futakuchi\'s block skill is on cooldown, everyone\'s spikes are 100 % stronger.']
];
// bonds in short: id -> [German, English]
const BONDS = {
  1254: ['Schlägt Bokuto im Awakening, bekommen die anderen School-Festival-Spieler +20 % Grundwerte. Nutzen sie ihr Ultimate, wird Bokutos nächster Schlag stärker (bis +40 %).', 'When Bokuto spikes during the awakening, the other School Festival players get +20 % basic stats. When they use their ultimate, Bokuto\'s next spike gets stronger (up to +40 %).'],
  1213: ['Kontert die eigene Speciality die des Gegners, bekommen alle +15 % Grundwerte, Korai und Hirugami weitere 20 %. Gilt nur, wenn beide von Anfang an stehen.', 'When the team\'s specialty counters the opponent\'s, everyone gets +15 % basic stats, Korai and Hirugami another 20 %. Only when both start.'],
  1215: ['Alle bekommen +20 % Awareness und Reflex. Perfekte Annahmen stärken Annahme und Schläge des ganzen Teams (bis 5 Stufen). Quick-Spieler bekommen ein Dig-Skill.', 'Everyone gets +20 % Awareness and Reflex. Perfect receives strengthen the whole team\'s receives and spikes (up to 5 stacks). Quick players get a dig skill.'],
  1216: ['Yamamoto bekommt +2000 Annahme. Sammelt er [Gritty Spirit], bekommt Kenma es auch (+2 % Grundwerte je Stufe).', 'Yamamoto gets +2000 receive. When he gains [Gritty Spirit], Kenma gets it too (+2 % basic stats per stack).'],
  1228: ['Pro Jazz-Spieler auf dem Feld +5 % Quick Attack und Zuspiel für alle; Quick-Spieler und Nishinoya bekommen zusätzlich Zuspiel.', 'Per Jazz player on the court +5 % Quick Attack and set for everyone; Quick players and Nishinoya get extra set.'],
  1233: ['Kombo: Kageyama setzt, Hinata schlägt einen kritischen Freak Quick mit 500 %, der Blocks ignoriert und Block und Annahme des Gegners senkt.', 'Combo: Kageyama sets, Hinata hits a critical Freak Quick with 500 % that ignores blocks and lowers the opponent\'s block and receive.'],
  1263: ['Hinatas Quick-Ultimate klingt 3 schneller ab, Tsukishima bekommt +1500 Block und sein Block-Ultimate klingt 8 schneller ab.', 'Hinata\'s quick ultimate cools down 3 faster, Tsukishima gets +1500 block and his block ultimate cools down 8 faster.'],
  1259: ['In der Runde von Yamaguchis Aufschlag-Ultimate bekommt Tsukishima +2000 Block, und sein erster Block verliert den Punkt nicht. Der Annehmende verliert für eine Runde 25 % Grundwerte.', 'In the round of Yamaguchi\'s serve ultimate Tsukishima gets +2000 block and his first block does not lose the point. The receiver loses 25 % basic stats for a round.'],
  1210: ['Stehen die Miya-Brüder nicht in derselben Reihe, haben beide +30 % Strength. Tendos erste Ballberührung jeder Runde ist kritisch. Pro Winter-Break-Spieler bekommen alle ATK und DEF Technique.', 'When the Miya brothers are not in the same row, both have +30 % Strength. Tendo\'s first touch every round is critical. Per Winter Break player everyone gets ATK and DEF Technique.'],
  1204: ['Nach je einem Zuspiel beider Brüder haben alle +12,5 % ATK und DEF Technique für eine Runde.', 'After one set by each brother everyone has +12.5 % ATK and DEF Technique for a round.'],
  1192: ['Bekommt Ushijima einen Debuff, steigen Tendos Block und Quick Attack. Blockt Tendo kritisch, wird Ushijimas Schlag um 10 % stärker.', 'When Ushijima gets a debuff, Tendo\'s block and Quick Attack rise. When Tendo blocks critically, Ushijima\'s spike gets 10 % stronger.'],
  1184: ['Pro School-Festival-Spieler haben alle +4 % Strength und Spirit (bis 24 %). [Inspired]-Spieler und Oikawa bekommen Ausdauer zurück.', 'Per School Festival player everyone has +4 % Strength and Spirit (up to 24 %). [Inspired] players and Oikawa recover stamina.'],
  1185: ['Kombo: Oikawa setzt, Iwaizumi schlägt mit 360 % Power und wird für das ganze Match [Inspired].', 'Combo: Oikawa sets, Iwaizumi spikes with 360 % power and becomes [Inspired] for the whole match.'],
  1197: ['Ist Ushijima [Inspired], hat Oikawa +10 % Zuspiel und Aufschlag. Setzt Oikawa für Ushijima, gibt es [Attack Tempo].', 'While Ushijima is [Inspired], Oikawa has +10 % set and serve. When Oikawa sets for Ushijima, the team gains [Attack Tempo].'],
  1177: ['Alle haben +10 % Grundwerte. Am Rundenende bekommt die gegnerische vordere Reihe [Enrage] (Angriff −10 %, bei Wiederholung −20 %).', 'Everyone has +10 % basic stats. At the end of the round the opposing front row gets [Enrage] (attack −10 %, −20 % when repeated).'],
  1178: ['Jede Ballberührung kostet 1 Ausdauer mehr und gibt dafür +5 % Grundwerte für zwei Netzüberquerungen, bei einem Block zusätzlich +5 % Block.', 'Every touch costs 1 more stamina and gives +5 % basic stats for two net crossings, plus +5 % block on a block.'],
  1183: ['Bei Mehrfach-Blocks hat die vordere Reihe +7 % DEF Technique. Aufschlag-Skills gehen nicht ins Aus.', 'On multi-player blocks the front row has +7 % DEF Technique. Serve skills do not fail.'],
  1238: ['Nutzt Aone sein Ultimate, bekommen beide Block (bis +15 %). Nutzt Futakuchi seins, bekommen beide Strength und Spirit (bis +15 %).', 'When Aone uses his ultimate, both gain block (up to +15 %). When Futakuchi uses his, both gain Strength and Spirit (up to +15 %).'],
  1239: ['Aone, Futakuchi und Koganegawa blocken 100 % stärker. Einmal pro Match klingen ihre Block-Skills 4 schneller ab.', 'Aone, Futakuchi and Koganegawa block 100 % stronger. Once per match their block skills cool down 4 faster.'],
  1244: ['Kita bekommt +2000 Annahme, Suna +1000 Quick Attack. Wer in einer Runde zuerst sein Ultimate nutzt, bekommt einen [Tranquil]-Debuff, den Suna zum Stärkerwerden braucht.', 'Kita gets +2000 receive, Suna +1000 Quick Attack. Whoever uses his ultimate first in a round gets a [Tranquil] debuff, which Suna needs to grow.'],
  1251: ['Kuroos [MAINTAIN] und Daichis [Fly] ziehen sich gegenseitig auf mindestens vier Stufen.', 'Kuroo\'s [MAINTAIN] and Daichi\'s [Fly] pull each other up to at least four stacks.'],
  1153: ['Nishinoya hat +10 % Reflex, mit Sugawara auf dem Feld und wenig Ausdauer weitere 10 %.', 'Nishinoya has +10 % Reflex, another 10 % with Sugawara on the court and low stamina.'],
  1171: ['Kombo: Kenma setzt, Kuroo schlägt einen kritischen Quick mit 360 %; alle bekommen +10 % ATK Technique für einen Satz.', 'Combo: Kenma sets, Kuroo hits a critical quick with 360 %; everyone gets +10 % ATK Technique for a set.']
};
const T = {
  de: {q: 'Warum passen diese Spieler zusammen?', h: 'Warum diese Spieler zusammenpassen', bonds: 'Aktive Bonds', noBonds: 'Kein Bond aktiv. Die Spieler sind wegen ihrer einzelnen Stärken und der Verbindungen unten im Team.',
    top: 'Gemessen: wer wen braucht', topF: 'Siegquote des Teams in Prozentpunkten, wenn die Skills dieser Spieler fehlen. „Fangen sich auf“: Fehlt nur einer, gleicht der andere es fast aus; fehlen beide, bricht das Team ein. „Verstärken sich“: Zusammen bringen sie mehr als jeder für sich.',
    cover: (b, x, y) => `fangen sich auf: ohne beide ${b}, ohne nur einen ${x} / ${y}`, boost: v => `verstärken sich: zusammen ${v} mehr als einzeln`,
    pcover: (n, b) => `${n} fängt ihn auf: Ohne die Skills von beiden verliert das Team ${b} Prozentpunkte.`, pboost: (n, v) => `Mit ${n} zusammen ${v} Prozentpunkte mehr als beide einzeln.`,
    gives: 'Was er den anderen gibt', gets: 'Bekommt etwas von', pair: 'Passt besonders zu', solo: v => `Ohne seine Skills: ${v} Prozentpunkte Siegquote`, 
    bench: 'Bank', li: 'Libero', sub: 'kommt per Wechsel', only: 'Nur seine Werte zählen: Kein Skill von ihm ist an Mitspieler gebunden.', close: 'Schließen', game: 'Spieltext',
    foot: (n) => `Die Texte fassen die Skills aus den Spieldaten zusammen (alles auf Maximalstufe); welche Mitspieler ein Skill erreicht, wird aus dieser Aufstellung bestimmt. ${n ? `Die Zahlen stammen aus ${n} simulierten Matches je Variante gegen die Meta-Teams der Gegenseite: einmal mit allen Skills, einmal ohne die Skills eines Spielers, einmal ohne die Skills von zweien. Kleine Unterschiede sind Zufall und werden nicht gezeigt (ein Spieler unter 3, ein Paar unter 5 Prozentpunkten).` : 'Für dieses Team gibt es noch keine Messung, deshalb stehen hier keine Zahlen.'} Ein Bond wirkt nur, solange alle Mitglieder auf dem Feld stehen.`},
  en: {q: 'Why do these players fit together?', h: 'Why these players fit together', bonds: 'Active bonds', noBonds: 'No bond is active. The players are in for their own strengths and the links below.',
    top: 'Measured: who needs whom', topF: 'The win rate of the team in percentage points when the skills of these players are missing. “Cover each other”: with only one missing the other almost makes up for it; with both missing the team breaks down. “Boost each other”: together they bring more than each alone.',
    cover: (b, x, y) => `cover each other: without both ${b}, without only one ${x} / ${y}`, boost: v => `boost each other: together ${v} more than alone`,
    pcover: (n, b) => `${n} covers for him: without the skills of both the team loses ${b} percentage points.`, pboost: (n, v) => `With ${n}: ${v} percentage points more than both alone.`,
    gives: 'What he gives the others', gets: 'Gets something from', pair: 'Fits especially well with', solo: v => `Without his skills: ${v} percentage points of win rate`, 
    bench: 'Bench', li: 'Libero', sub: 'comes in by a sub', only: 'Only his stats count: none of his skills is tied to teammates.', close: 'Close', game: 'Game text',
    foot: (n) => `The texts sum up the skills from the game data (everything at maximum level); which teammates a skill reaches is worked out from this lineup. ${n ? `The numbers come from ${n} simulated matches per variant against the meta teams of the other side: with all skills, without one player's skills, and without two players' skills. Small differences are noise and are not shown (one player below 3, a pair below 5 percentage points).` : 'There is no measurement for this team yet, so no numbers are shown.'} A bond only works while all its members are on the court.`}
};
let L = T.de;
const pp = v => (v >= 0 ? '+' : '−') + Math.abs(Math.round(v * 100)).toLocaleString(de() ? 'de-DE' : 'en-US');

// ---------------------------------------------------------------- one team
function teamInfo(side, c) {
  // the lineup the team really plays: its slots and its sub plan (a defense does not sub: c.start is then the attack team it came from)
  const TM = c.team || {}, st = c.start || c.end, start = [1, 2, 3, 4, 5, 6].map(i => TM.slots && TM.slots[i] ? +TM.slots[i].id : +st[i]), li = +c.li;
  let end = start.slice(); for (const x of (TM.subs || []).filter(x => x.out && x.in)) end = end.map(i => i === +x.out ? +x.in : i);
  if (!TM.slots && c.subs && c.start) end = [1, 2, 3, 4, 5, 6].map(i => +c.end[i]);
  const court = [...new Set([...start, ...end, li])].filter(i => CH[i]);
  const bench = (((c.team || {}).bench) || []).map(p => +p.id).filter(i => CH[i] && !court.includes(i));
  const subIn = end.filter(i => !start.includes(i));
  return {start, end, li, court, bench, subIn, fit: FIT[sig(side, c)] || null};
}
function bondText(b) {
  const t = BONDS[b.id]; if (t) return t[de() ? 0 : 1];
  return String(b.desc || '').replace(/\{(\d+)\}/g, (m, i) => { const p = (b.params || [])[+i]; return p == null ? m : String(p).split('/').pop(); });
}
function face(id) {
  const c = CH[id]; let art = '';
  try { art = H.ART && H.ART.half ? H.ART.half(c) : ''; } catch (e) { art = ''; }
  const ini = String(c.name).replace(/\s*\(.*\)\s*$/, '').split(/\s+/).map(w => w[0] || '').slice(0, 2).join('');
  return art ? `<span class="pk-face pf-face r-${String(c.rarity).toLowerCase()}" title="${esc(c.name)}"><span class="art">${art}</span></span>` : `<span class="pf-ini" aria-hidden="true">${esc(ini)}</span>`;
}
function dialogHtml(side, c) {
  const I = teamInfo(side, c), d = de() ? 0 : 1, all = [...I.court, ...I.bench];
  // who stands on the court together: the lineup after the subs (with the libero), for a starter who goes out the starting lineup
  const A = [...new Set([...I.end, I.li])].filter(i => CH[i]), B = [...new Set([...I.start, I.li])].filter(i => CH[i]);
  const mates = id => (A.includes(id) || !B.includes(id) ? A : B).filter(i => i !== id), together = ids => ids.every(i => A.includes(i)) || ids.every(i => B.includes(i));
  const bonds = BD.filter(b => (b.chars || []).length > 1 && together(b.chars.map(Number)));
  // every rule with the teammates it reaches
  const gives = {}, gets = {};
  for (const r of RULES) { if (!all.includes(r.id)) continue; if (I.bench.includes(r.id) !== r.bench) continue;
    const to = r.to ? r.to({o: mates(r.id), c, line: I.end.includes(r.id) ? I.end : I.start}) : null; if (r.need && !(to && to.length)) continue;
    (gives[r.id] = gives[r.id] || []).push(r.t[d].split('{N}').join(to ? list(to, !d) : ''));
    for (const i of to || []) (gets[i] = gets[i] || new Set()).add(r.id); }
  const pairs = {}; for (const p of PAIRS) if (together([p[0], p[1]])) for (const [a, b] of [[p[0], p[1]], [p[1], p[0]]]) (pairs[a] = pairs[a] || []).push([b, p[2 + d]]);
  const F = I.fit, good = F ? F.pair.filter(p => Math.abs(p[2]) >= 0.05).sort((a, b) => Math.abs(b[2]) - Math.abs(a[2])) : [];
  const soloOf = i => (F && F.solo[i] ? F.solo[i][0] : 0);
  const player = id => {
    const p = CH[id], role = id === I.li ? L.li : I.bench.includes(id) ? L.bench : I.subIn.includes(id) ? `${p.pos} · ${L.sub}` : p.pos;
    const solo = F && F.solo[id] && F.solo[id][0] >= 0.03 ? `<span class="pf-num">${L.solo(pp(-F.solo[id][0]))}</span>` : '';
    const mine = good.filter(x => x[0] === id || x[1] === id).slice(0, 3).map(x => { const o = short(x[0] === id ? x[1] : x[0]); return `<li class="pf-m">${esc(x[2] < 0 ? L.pcover(o, Math.abs(Math.round(x[4] * 100))) : L.pboost(o, pp(x[2])))}</li>`; }).join('');
    const g = (gives[id] || []).map(s => `<li>${esc(s)}</li>`).join('');
    const pr = (pairs[id] || []).map(x => `<li><b>${esc(short(x[0]))}:</b> ${esc(x[1])}</li>`).join('');
    const from = [...(gets[id] || [])].filter(i => i !== id);
    const bd = bonds.filter(b => b.chars.map(Number).includes(id)).map(b => `<span class="pf-bt">${esc(b.name)}</span>`).join('');
    const body = `${g ? `<div class="pf-h">${L.gives}</div><ul>${g}</ul>` : ''}${pr || mine ? `<div class="pf-h">${L.pair}</div><ul>${pr}${mine}</ul>` : ''}${from.length ? `<div class="pf-h">${L.gets}</div><p class="pf-from">${from.map(i => `<span class="pf-ch">${esc(short(i))}</span>`).join('')}</p>` : ''}`;
    return `<div class="pf-p">${face(id)}<div class="pf-b"><div class="pf-nm"><b>${esc(p.name)}</b><small>${esc(role)}</small>${bd}${solo}</div>${body || `<p class="pf-only">${L.only}</p>`}</div></div>`;
  };
  const benchShown = I.bench.filter(i => gives[i]);
  return `<div class="why-box pf-box" role="dialog" aria-modal="true" aria-labelledby="pfT"><button type="button" class="why-x" aria-label="${L.close}">×</button>
    <h3 id="pfT">${L.h}</h3><p class="why-sub">${esc(I.start.map(short).join(' · '))}</p>
    <div class="pf-sec"><h4>${L.bonds}</h4>${bonds.length ? `<ul class="pf-bl">${bonds.map(b => `<li><b>${esc(b.name)}</b> <small>${esc(list(b.chars.map(Number), !d))}</small><br>${esc(bondText(b))}</li>`).join('')}</ul>` : `<p>${L.noBonds}</p>`}</div>
    ${good.length ? `<div class="pf-sec"><h4>${L.top}</h4><ol class="pf-top">${good.slice(0, 5).map(x => `<li><b>${esc(short(x[0]))}</b> + <b>${esc(short(x[1]))}</b> <span class="pf-num">${esc(x[2] < 0 ? L.cover(pp(-x[4]), pp(-soloOf(x[0])), pp(-soloOf(x[1]))) : L.boost(pp(x[2])))}</span></li>`).join('')}</ol><p class="pf-f">${L.topF}</p></div>` : ''}
    <div class="pf-l">${I.court.map(player).join('')}${benchShown.map(player).join('')}</div>
    <p class="why-foot">${esc(L.foot(F ? F.n : 0))}</p></div>`;
}
function openDialog(side, c, from) {
  L = T[lang()] || T.en;
  const el = document.createElement('div'); el.className = 'why-bg pf-bg'; el.setAttribute('data-noi18n', '');
  el.innerHTML = dialogHtml(side, c);
  const close = () => { el.remove(); document.removeEventListener('keydown', key); if (from && from.isConnected) from.focus(); };
  const key = e => { if (e.key === 'Escape') close(); };
  el.addEventListener('click', e => { if (e.target === el) close(); });
  el.querySelector('.why-x').addEventListener('click', close); document.addEventListener('keydown', key);
  document.body.appendChild(el); el.querySelector('.why-x').focus();
}
// ---------------------------------------------------------------- the "?" in every meta row
const CSS = `.pf-q{flex:none;width:28px;height:28px;border-radius:50%;border:1.5px solid #f2c94c;background:rgba(0,0,0,.35);color:#f2c94c;font:700 15px/1 inherit;cursor:pointer;display:inline-grid;place-items:center;padding:0;margin-left:6px}
.pf-q:hover,.pf-q:focus-visible{background:#f2c94c;color:#111;outline:none}
.pf-bg{position:fixed;inset:0;z-index:9000;background:rgba(0,0,0,.66);display:grid;place-items:center;padding:16px}
.pf-box{position:relative;width:min(860px,100%);max-height:calc(100vh - 32px);overflow:auto;background:#0e0e16;color:#ece9f6;border:1px solid #f2c94c;border-radius:14px;padding:20px 22px 16px;box-shadow:0 20px 60px rgba(0,0,0,.6);font-size:14px;line-height:1.45}
.pf-box h3{margin:0 34px 4px 0;font-size:20px;color:#fbe7a8}.pf-box .why-sub{margin:0 0 12px;color:#b9b4c9;font-size:13px}
.pf-box .why-x{position:absolute;top:12px;right:12px;width:32px;height:32px;border-radius:50%;border:0;background:#2a2a36;color:#fff;font-size:20px;cursor:pointer}
.pf-sec{margin:0 0 12px;padding:10px 12px;border-radius:10px;background:rgba(255,255,255,.05)}.pf-sec h4{margin:0 0 6px;font-size:14px;color:#fbe7a8}
.pf-sec p{margin:0}.pf-bl,.pf-top{margin:0;padding-left:20px;display:grid;gap:6px}.pf-bl small{color:#b9b4c9}.pf-f{margin-top:6px!important;font-size:12px;color:#b9b4c9}
.pf-l{display:grid}.pf-p{display:grid;grid-template-columns:52px minmax(0,1fr);gap:12px;padding:12px 0;border-top:1px solid rgba(255,255,255,.12)}
.pf-face{width:52px;height:60px;display:block;border-radius:8px;overflow:hidden;position:relative;background:#1b1b26}.pf-face .art,.pf-face .art>*{width:100%;height:100%;display:block;object-fit:cover}
.pf-ini{display:grid;place-items:center;width:48px;height:48px;border-radius:50%;background:#1b1b26;border:1px solid rgba(255,255,255,.2);font-weight:700}
.pf-b{min-width:0}.pf-nm{display:flex;flex-wrap:wrap;gap:4px 8px;align-items:baseline}.pf-nm small{color:#b9b4c9}
.pf-bt{font-size:11px;padding:1px 7px;border-radius:999px;background:rgba(242,201,76,.16);color:#f2c94c}
.pf-num{font-size:12px;color:#ff8f7a;white-space:nowrap}.pf-top .pf-num{color:#8fe3b0;margin-left:6px;white-space:normal}
.pf-h{font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:#9a95ad;margin:8px 0 3px}
.pf-b ul{margin:0;padding-left:18px;display:grid;gap:4px}.pf-m{color:#8fe3b0}.pf-from{margin:0;display:flex;flex-wrap:wrap;gap:4px}
.pf-ch{font-size:12px;padding:1px 8px;border-radius:999px;background:rgba(255,255,255,.09)}.pf-only{margin:6px 0 0;color:#b9b4c9}
.pf-box .why-foot{margin:12px 0 0;font-size:12px;color:#9a95ad}
@media (max-width:640px){.pf-box{padding:16px 14px 12px}.pf-p{grid-template-columns:40px minmax(0,1fr);gap:9px}.pf-face{width:40px;height:46px}}`;
try { const st = document.createElement('style'); st.textContent = CSS; (document.head || document.documentElement).appendChild(st); } catch (e) { /* no DOM */ }
function inject() {
  const view = document.getElementById('view'); if (!view) return;
  L = T[lang()] || T.en;
  for (const b of view.querySelectorAll('[data-opp], [data-mine]')) {
    const row = b.closest('.pk-row'); if (!row || row.querySelector('.pf-q')) continue;
    const side = b.hasAttribute('data-opp') ? 'def' : 'atk', c = META[side] && META[side][+(b.dataset.opp != null ? b.dataset.opp : b.dataset.mine)];
    if (!c || !c.end) continue;
    const q = document.createElement('button'); q.type = 'button'; q.className = 'pf-q'; q.textContent = '?'; q.title = L.q; q.setAttribute('aria-label', L.q); q.setAttribute('data-noi18n', '');
    q.addEventListener('click', e => { e.stopPropagation(); openDialog(side, c, q); });
    b.insertAdjacentElement('afterend', q);
  }
}
let queued = false;
const later = () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; inject(); }); };
const start = () => { const v = document.getElementById('view'); if (!v) return; new MutationObserver(later).observe(v, {childList: true, subtree: true}); inject(); };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
window.PEAK_FIT_UI = {dialogHtml, teamInfo};
})();
