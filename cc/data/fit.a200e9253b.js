/* CC-Sim: „Warum passen diese Spieler zusammen?“ (fit.js), von tools/cc-schlank.py aus cc/index.html ausgelagert. Nicht von Hand ändern. */
//~X_FIT.1
// ---- fit.js
/* HFH Simulator – "Warum passen diese Spieler zusammen?" (4.63.255, 01.12.2026, the user: "So ein Fenster auch für CC", like the
 * window of the same name in the Peak tab, peak/peak-fit.js of the Fly High Hub). For a team: its active bonds, what each player
 * gives the others, whom of this team that reaches, with whom he fits especially well and from whom he gets something, and, measured
 * with the simulator (ui.js, fitOpen), who needs whom.
 *
 * Where the text comes from:
 * - RULES: entries per character, written from his skill texts in data/hfh_data.json (S1–S4, R2, R4, the values of the highest
 *   level). An entry names its slots; it is shown only when the player has one of them (a skill of level 0 or a resonance the
 *   team does not reach drops out). An entry names the teammates it reaches by a test on the lineup (players with a block skill,
 *   a set skill, the "Team Morale" tag, diagonal to him …), so the same entry gives the right names in every team. The texts of
 *   the characters that are also in Peak's window follow it word for word where the game data says the same (Peak's Tendo text
 *   "no cooldown" is wrong for the CC data: his block ultimate starts at 2 net crossings and gets 2 longer with every use).
 * - PAIRS: two players that need each other beyond the tests (both on the court together, a third id when a bond is needed).
 * - BONDS: a short text per bond; a bond is listed when all its members stand on the court together (start or after the subs,
 *   with the libero). Other bonds show the game text.
 * - The measurement (passed in as M): score with all skills, without one player's skills (S1–S4, R2, R4 off; stats and bonds
 *   stay), without two players' skills; same seeds. In CC the score multiplies, so two players are compared on the ratio:
 *   i = ln(W·W_ab / (W_a·W_b)). i clearly above 0: without one of them the other already loses part of his effect ("boost each
 *   other"). i clearly below 0: each covers for the other, the team loses much more only without both. Shown from |i| ≥ 0.05,
 *   a single player from 1 % of the score.
 */
(function (root) {
'use strict';
const HFH = root.HFH;
const SK = ['S1', 'S2', 'S3', 'S4'];
const CH = id => HFH.DATA && HFH.DATA.charById[id];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const short = id => CH(id) ? (HFH.shortName ? HFH.shortName(CH(id).name) : CH(id).name) : '?';
// ---------------------------------------------------------------- tests on a character's kit
const tags = id => { const o = [], c = CH(id); for (const k of SK) { const s = c && c.skills && c.skills[k]; if (s && s.tags) o.push(s.tags); } return o; };
const has = (id, t) => tags(id).some(a => a.includes(t));
const blockUlt = id => tags(id).some(a => a.includes('Block') && a.includes('Ultimate'));
const spikes = id => has(id, 'Power Attack') || has(id, 'Quick Attack') || has(id, 'Spike');
const school = (id, s) => CH(id) && CH(id).school === s;
const specTag = (id, t) => [].concat((CH(id) && CH(id).specialty) || []).includes(t);
const list = (ids, de) => { const n = ids.map(short); return n.length < 2 ? n.join('') : n.slice(0, -1).join(', ') + (de ? ' und ' : ' and ') + n[n.length - 1]; };

// ---------------------------------------------------------------- what each character gives his team
// R(id, slots, [German, English], to, opt): to(x) = the teammates the effect reaches (x.o = the others on the court with him,
// x.line = his lineup slots 1–6, x.subFor(id) = who comes in for him); {N} = their names. The entry is skipped when to gives nobody,
// unless opt.need === false. opt.bench: true = only for a player who stays on the bench, 'any' = on the court and on the bench.
// opt.rev: the named players feed him ("gets something from" goes to him), not the other way round.
const R = (id, sl, t, to, opt) => ({id, sl: sl.split(','), t, to: to || null, need: !!to && !(opt && opt.need === false), bench: opt && opt.bench || false, rev: !!(opt && opt.rev)});
const morale = x => x.o.filter(i => has(i, 'Team Morale'));
const RULES = [
  // ---- the characters of the CC best teams (checked against the game data, 01.12.2026)
  R(5505, 'S1,S3', ['Bringt beiden Teams jede Runde 60 Moral und macht aus dem eigenen Awakening +30 % Grundwerte für alle auf dem Feld. Kommt sein Team ins Awakening, kommt auch der Gegner hinein. Am meisten haben davon Spieler, deren Skills an der Moral oder am Awakening hängen: {N}.',
    'Gives both teams 60 morale every round and turns his side\'s awakening into +30 % basic stats for everyone on the court. When his side enters the awakening, the opponent enters it too. Players whose skills depend on morale or on the awakening profit most: {N}.'], morale),
  R(5505, 'R2', ['Im Awakening haben seine Skills keine Abklingzeit, er schlägt dann fast jeden Ball mit Ultimate. Die Grundwerte aller Spieler beider Teams steigen dann um 40 %.', 'During the awakening his skills have no cooldown, so he spikes almost every ball with his ultimate. The basic stats of all players of both teams rise by 40 % then.']),
  R(5506, 'S1', ['Gibt allen bis zu 40 % DEF Technique, je mehr Moral das Team sammelt. Moral kommt hier von {N}.', 'Gives everyone up to 40 % Defense Technique, the more morale the team gains. Morale comes from {N} here.'], morale, {rev: true}),
  R(5506, 'S3', ['Solange er weniger als 4 [Spirited]-Stufen hat, sind seine Abwehraktionen kritisch. Nutzt dann ein Mitspieler ein Block-, Annahme- oder Save-Skill, während Konohas Ultimate bereit ist, bekommt dieser +150 % Reflex und Spirit für 2 Netzüberquerungen. Solche Skills haben hier {N}.',
    'While he has fewer than 4 [Spirited] stacks, his defensive plays are critical. When a teammate then uses a block, receive or save skill while Konoha\'s ultimate is ready, that player gets +150 % Reflex and Spirit for 2 net crossings. Such skills here: {N}.'], x => x.o.filter(i => has(i, 'Block') || has(i, 'Receive') || has(i, 'Save'))),
  R(5506, 'R4', ['Startet mit 4 [Spirited]-Stufen und ist damit gleich Angreifer: Sein Ultimate ist kritisch und hat keine Abklingzeit, seine Strength +150 %.', 'Starts with 4 [Spirited] stacks, so he is an attacker from the start: his ultimate is critical and has no cooldown, his Strength +150 %.']),
  R(5506, 'R2', ['Mit 4 [Spirited]-Stufen gibt sein Ultimate im Awakening allen +30 % Strength und Spirit (bis 3×), außerhalb bringt es 120 Moral.', 'With 4 [Spirited] stacks his ultimate gives everyone +30 % Strength and Spirit during the awakening (up to 3×), outside it brings 120 morale.']),
  R(5507, 'S1', ['Wird für jeden Spieler mit „Team Morale“-Skill stärker (+7 % Annahme und Save, +10 Moral). Bei mehr als drei sind seine Annahmen immer kritisch. Dafür zählen in diesem Team: {N}.',
    'Grows with every player who has a “Team Morale” skill (+7 % receive and save, +10 morale). With more than three, his receives are always critical. In this team that counts: {N}.'], morale, {rev: true}),
  R(5507, 'R4', ['Jede seiner Ballberührungen macht den nächsten Schlag des Teams stärker (+200 % des Angriffswerts, eine Runde).', 'Every touch of his makes the team\'s next spike stronger (+200 % of the attack stat, for a round).']),
  R(5507, 'R2', ['Ein perfekter Save von ihm gibt dem nächsten Angreifer +2000 Power Attack.', 'A perfect save of his gives the next spiker +2000 Power Attack.']),
  R(5205, 'S1', ['Sein Zuspiel und seine Awareness wachsen mit der Moral des Teams. Nutzt ein Mitspieler ein Ultimate, steigt dessen Power Attack (bis +15 %). Moral kommt hier von {N}.', 'His set and Awareness grow with the team\'s morale. A teammate who uses an ultimate gains Power Attack (up to +15 %). Morale comes from {N} here.'], morale, {rev: true}),
  R(5205, 'S3,S2', ['Außerhalb des Awakenings haben alle +25 % Strength, ab 600 gesammelter Moral +65 %, ab 1200 +120 % (die Moral-Teile nur, solange er auf dem Feld steht). Sein Setter Dump macht die Spike-Skills des Teams sofort wieder bereit.', 'Outside the awakening everyone has +25 % Strength, +65 % once 600 morale are gathered, +120 % from 1200 (the morale parts only while he is on the court). His setter dump makes the team\'s spike skills ready again at once.']),
  R(5205, 'S3,S4', ['Im Awakening macht sein Ultimate den nächsten Power-Spike um 225 % stärker und gibt allen +110 % Awareness und +225 % Strength für 2 Netzüberquerungen. Danach endet das Awakening.', 'During the awakening his ultimate makes the next power spike 225 % stronger and gives everyone +110 % Awareness and +225 % Strength for 2 net crossings. Then the awakening ends.']),
  R(5205, 'R4', ['Beendet er so das Awakening, haben alle +40 % Strength und Spirit bis zum nächsten Awakening, in dem er auf dem Feld steht.', 'When he ends the awakening this way, everyone has +40 % Strength and Spirit until the next awakening that starts while he is on the court.']),
  R(5703, 'S1,S3', ['Lebt von Ausdauer: Jede [Bold and Carefree]-Stufe kostet ihn 12 Ausdauer, jede verlorene bringt 10 zurück, und je 20 zurückgewonnene Ausdauer steigt sein Power Attack um 20 % (bis 320 %). Aufschlag-Skills der Mitspieler geben ihm 2 Stufen: {N}.',
    'Lives on stamina: every [Bold and Carefree] stack costs him 12 stamina, every lost one brings 10 back, and every 20 stamina he regains raise his Power Attack by 20 % (up to 320 %). Serve skills of teammates give him 2 stacks: {N}.'], x => x.o.filter(i => has(i, 'Serve')), {rev: true}),
  R(5703, 'R2', ['Am Ende jeder Runde bekommen alle 5 Ausdauer zurück.', 'At the end of every round everyone regains 5 stamina.']),
  R(5704, 'S1,S3', ['Nimmt allen jede Runde 20 % ihrer Ausdauer und sammelt daraus [Cooperation]. Nutzt ein Mitspieler ein Skill mit Ballberührung, kostet das 2 Stufen und gibt ihm +4 % ATK und DEF Technique (bis 40 %). Am Rundenende gibt es pro verbrauchter Stufe +1 Ausdauer und +3 % Grundwerte für eine Runde.',
    'Takes 20 % of everyone\'s stamina every round and builds [Cooperation] from it. When a teammate uses a skill that touches the ball, that costs 2 stacks and gives him +4 % ATK and DEF Technique (up to 40 %). At the end of the round every stack used gives +1 stamina and +3 % basic stats for a round.']),
  R(5704, 'R4', ['Jeder Punkt fehlender Ausdauer gibt +0,5 % Grundwerte (bis 30 %). Spieler unter 40 Ausdauer bekommen am Rundenende 10 zurück. Dazu passen vor allem Spieler, deren Skills an der Ausdauer hängen: {N}.',
    'Every point of missing stamina gives +0.5 % basic stats (up to 30 %). Players below 40 stamina regain 10 at the end of the round. That fits players whose skills depend on stamina best: {N}.'], x => x.o.filter(i => has(i, 'Stamina')), {need: false}),
  R(5704, 'S4', ['Sein Zuspiel-Ultimate kostet alle 10 % Ausdauer; der Angreifer bekommt dafür ATK Technique, und hat er unter 40 Ausdauer, wird der Schlag um 150 % stärker.', 'His set ultimate costs everyone 10 % stamina; in return the spiker gains ATK Technique, and below 40 stamina the spike gets 150 % stronger.']),
  R(1705, 'R2', ['Bringt dem Team bei jeder Netzüberquerung 10 Moral.', 'Brings the team 10 morale on every net crossing.']),
  R(1705, 'S3,R4', ['Ein kritisches Zuspiel macht den nächsten Schlag sicher kritisch. Jedes brauchbare Zuspiel nimmt dem Angreifer die Debuffs und gibt ihm +4 % Power/Quick Attack (bis 3×).', 'A critical set makes the next spike surely critical. Every usable set removes the spiker\'s debuffs and gives him +4 % Power/Quick Attack (up to 3×).']),
  R(1705, 'S1', ['Perfekte Blocks und Annahmen der Mitspieler nehmen diesen die Debuffs und bringen 3 Moral.', 'Perfect blocks and receives of teammates remove their debuffs and bring 3 morale.']),
  R(5302, 'S1,S3,S4', ['Gibt den Spielern in seiner Reihe +30 % Spirit. Steht er vorne, bekommen alle +20 % ATK Technique, hinten +20 % DEF Technique. Trifft sein Block-Ultimate perfekt, bekommen alle +15 % Grundwerte.',
    'Gives the players in his row +30 % Spirit. In the front row everyone gets +20 % ATK Technique, in the back row +20 % DEF Technique. A perfect block ultimate gives everyone +15 % basic stats.']),
  R(5302, 'R2', ['Jede seiner Ballberührungen gibt dem nächsten Angreifer Power/Quick Attack in Höhe von 20 % seines Blocks (bis 1600).', 'Every touch of his gives the next spiker Power/Quick Attack worth 20 % of his block (up to 1600).']),
  R(5302, 'R4', ['Schlägt er auf, haben alle +40 % Power/Quick Attack und die hintere Reihe +30 % Annahme für eine Runde.', 'When he serves, everyone has +40 % Power/Quick Attack and the back row +30 % receive for a round.']),
  R(5702, 'S1', ['Kürzt lange Abklingzeiten von Block-Ultimates (über 8 Netzüberquerungen: −4) und gibt Blockern mit kurzer Abklingzeit +15 % Grundwerte. Das trifft {N}.',
    'Cuts long cooldowns of block ultimates (above 8 net crossings: −4) and gives blockers with a short cooldown +15 % basic stats. That reaches {N}.'], x => x.o.filter(blockUlt)),
  R(5702, 'S3', ['Jede Ballberührung des Teams stärkt seinen Block und gibt am Rundenende allen ATK und DEF Technique (bis 60 %).', 'Every touch of the team strengthens his block and gives everyone ATK and DEF Technique at the end of the round (up to 60 %).']),
  R(5702, 'R4', ['Blockt er mit anderen zusammen, haben alle mit Block-Skill +20 % Grundwerte und die vordere Reihe +2000 Block und Quick Attack. Block-Skills haben hier {N}.', 'When he blocks together with others, everyone with a block skill has +20 % basic stats and the front row +2000 block and Quick Attack. Block skills here: {N}.'], x => x.o.filter(i => has(i, 'Block'))),
  R(5702, 'R2', ['Sein Aufschlag nimmt dem Gegner 40 Moral, und der Gegner sammelt eine Runde lang keine.', 'His serve takes 40 morale from the opponent, who gains none for a round.']),
  R(5501, 'S1', ['Der Spieler diagonal zu ihm wird [Inspired]: +30 % Awareness, Reflex und Grundwerte. In dieser Aufstellung ist das {N}.',
    'The player diagonal to him becomes [Inspired]: +30 % Awareness, Reflex and basic stats. In this lineup that is {N}.'], x => { const e = x.line, s = e.indexOf(x.id); return s < 0 ? [] : [e[(s + 3) % 6]].filter(i => CH(i)); }),
  R(5501, 'R4', ['[Inspired]-Spieler bekommen dazu die Hälfte seiner Angriffswerte (bis 1500 Grundwerte, 100 % Strength).', '[Inspired] players also get half of his attack stats (up to 1500 basic stats, 100 % Strength).']),
  R(5501, 'S1,S3', ['Jedes Ultimate eines Mitspielers gibt [Attack Tempo]. Ab sechs Stufen wird der nächste Schlag deutlich stärker (+20 % je Stufe), und alle bekommen Awareness.', 'Every ultimate of a teammate gives [Attack Tempo]. From six stacks the next spike gets much stronger (+20 % per stack) and everyone gains Awareness.']),
  R(5401, 'S2', ['Sein Annahme-Skill gibt allen +10 % Grundwerte für zwei Netzüberquerungen. Er selbst wird im Lauf des Matches stärker.', 'His receive skill gives everyone +10 % basic stats for two net crossings. He himself grows stronger over the match.']),
  R(5401, 'R4', ['Solange er in der Aufstellung steht, auch auf der Bank, haben alle +5 % Grundwerte.', 'While he is in the lineup, on the bench too, everyone has +5 % basic stats.'], null, {bench: 'any'}),
  R(5401, 'R2', ['Sitzt er auf der Bank, bekommen alle auf dem Feld am Ende jeder Runde 8 Ausdauer zurück.', 'While he sits on the bench everyone on the court regains 8 stamina at the end of every round.'], null, {bench: true}),
  R(6102, 'R2', ['Solange sein Aufschlag-Skill bereit ist, haben alle +10 % ATK und DEF Technique. Auf der Bank ist er das immer.', 'While his serve skill is ready everyone has +10 % ATK and DEF Technique. On the bench it always is.'], null, {bench: 'any'}),
  R(6102, 'S4', ['Sein Aufschlag-Ultimate ist immer kritisch und sperrt dem Annehmenden das Ultimate, bis Yamaguchi das Feld verlässt.', 'His serve ultimate is always critical and locks the receiver\'s ultimate until Yamaguchi leaves the court.']),
  R(6102, 'S3', ['Punktet das Team in einer Runde mit seinem Aufschlag, haben alle bis Matchende +20 % ATK und DEF Technique. Liegt es dabei zurück, kommt es ins Awakening.', 'When the team scores in a round he serves, everyone has +20 % ATK and DEF Technique until the end of the match. If it is behind, it enters the awakening.']),
  R(5601, 'S4', ['Sein Block-Ultimate hat am Anfang nur 2 Netzüberquerungen Abklingzeit. Jedes Ultimate macht es stärker (+20 % des Blocks), aber auch die Abklingzeit um 2 länger.', 'His block ultimate starts with a cooldown of only 2 net crossings. Every ultimate makes it stronger (+20 % of the block), but its cooldown also 2 longer.']),
  R(5601, 'S3', ['Nach jedem zweiten Ultimate eines Mitspielers bekommt dieser +15 % ATK und DEF Technique, und das Team 10 Moral.', 'After every second ultimate of a teammate that player gets +15 % ATK and DEF Technique and the team 10 morale.']),
  R(5601, 'R4', ['Jedes Ultimate des Teams gibt allen auf dem Feld +1 % Grundwerte (bis 20 %, einen Satz lang).', 'Every ultimate of the team gives everyone on the court +1 % basic stats (up to 20 %, for a set).']),
  R(5601, 'R4', ['Geht er zum ersten Mal raus, bekommt sein Ersatz +15 % DEF Technique, und dessen nächste Annahme ist kritisch und kostet keinen Punkt. Hier ist das {N}.', 'When he goes out for the first time, his replacement gets +15 % DEF Technique and his next receive is critical and does not lose the point. Here that is {N}.'], x => x.subFor(5601)),
  R(1512, 'S1', ['Alle blocken um 3 % ihres Blockwerts stärker, solange er auf dem Feld steht.', 'Everyone blocks 3 % of their block stat stronger while he is on the court.']),
  R(1512, 'S3,R2', ['Perfekte Blocks des Teams bringen 5 Moral, jeder seiner eigenen Blocks 3.', 'Perfect blocks of the team bring 5 morale, every block of his own 3.']),
  R(1512, 'R4', ['Steht er vorne, bekommt jeder Blocker +8 % Reflex.', 'In the front row he gives every blocker +8 % Reflex.']),
  R(2702, 'R4', ['Jeder seiner Blocks bringt 10 Moral.', 'Every block of his brings 10 morale.']),
  R(1557, 'S3', ['Steht er vorne, haben die anderen Block-Spieler vorne +12 % Block. Block-Spieler hier: {N}.', 'In the front row he gives the other Block players in front +12 % block. Block players here: {N}.'], x => x.o.filter(i => specTag(i, 'Block'))),
  R(1557, 'S1,R4', ['Ein perfekter Block von ihm macht den nächsten Block des Teams stärker. Blocken Block-Spieler einen Power-Spike, wird ihr Block um 15 % stärker.', 'A perfect block of his makes the team\'s next block stronger. When Block players block a power spike, their block gets 15 % stronger.']),
  R(1557, 'R2', ['Nach seinem Zuspiel-Skill ist der nächste Schlag um 10 % stärker.', 'After his set skill the next spike is 10 % stronger.']),
  R(5203, 'R4', ['Sitzt er auf der Bank, hat die vordere Reihe +25 % Block.', 'While he sits on the bench the front row has +25 % block.'], null, {bench: true}),
  R(5203, 'S1', ['Bei Mehrfach-Blocks wird sein Block pro Mitspieler mit Block-Skill um 20 % stärker: {N}.', 'In multi-player blocks his block gets 20 % stronger for every teammate with a block skill: {N}.'], x => x.o.filter(i => has(i, 'Block')), {rev: true}),
  R(5203, 'S2,R4', ['Verlässt er das Feld, nachdem er seinen Aufschlag-Skill genutzt hat, haben alle bis zu seiner Rückkehr +5 % ATK und DEF Technique (ab 3 [Resilient Block] +15 %), und die vordere Reihe +25 % Block.', 'When he leaves the court after using his serve skill, everyone has +5 % ATK and DEF Technique until he returns (+15 % from 3 [Resilient Block]), and the front row +25 % block.'], x => x.subFor(5203)),
  R(5206, 'S3,S2', ['Bringt am Ende jeder Runde außerhalb des Awakenings 20 Moral und gibt allen +15 % ATK und DEF Technique für eine Runde. Sein Zuspiel gibt im Awakening allen +10 % Power und Quick Attack.', 'Brings 20 morale at the end of every round outside the awakening and gives everyone +15 % ATK and DEF Technique for a round. During the awakening his set gives everyone +10 % Power and Quick Attack.']),
  R(5206, 'R4', ['Nach seiner ersten Runde auf dem Feld bringt er 150 Moral. Sein Ultimate gibt allen +20 % ATK Technique für 2 Netzüberquerungen. Auf Moral bauen hier: {N}.', 'After his first round on the court he brings 150 morale. His ultimate gives everyone +20 % ATK Technique for 2 net crossings. Built on morale here: {N}.'], morale, {need: false}),
  R(1302, 'S4,S3', ['Sein Annahme-Ultimate macht aus einer normalen Annahme eine perfekte; das hilft allen, deren Skills auf perfekte Ballberührungen warten. Perfekte Annahmen von ihm bringen 5 Moral.', 'His receive ultimate turns a normal receive into a perfect one; that helps everyone whose skills wait for perfect touches. Perfect receives of his bring 5 morale.']),
  R(1302, 'R4', ['Liegt das Team zurück, nimmt die hintere Reihe um 10 % stärker an.', 'While the team is behind, the back row receives 10 % stronger.']),
  R(5304, 'S1,S3,S4', ['Verteilt [Tranquil]-Debuffs an beide Teams (−10 % Awareness und Reflex je Stufe) und nimmt sie dem eigenen mit seinem Ultimate wieder ab. Wer so einen Debuff verliert, bekommt +15 % ATK und DEF Technique; jeder verlorene Debuff stärkt Kita, und alle bekommen bei Ballberührung Strength (bis 50 %).',
    'Hands out [Tranquil] debuffs to both teams (−10 % Awareness and Reflex per stack) and removes them from his own with his ultimate. Whoever loses a debuff this way gets +15 % ATK and DEF Technique; every lost debuff makes Kita stronger, and everyone gains Strength on a touch (up to 50 %).']),
  R(5304, 'R2', ['Am Rundenende bekommen Spieler mit höchstens 30 % Awareness +30 % Strength, Spieler mit Debuff +30 % Spirit.', 'At the end of the round players with at most 30 % Awareness get +30 % Strength, players with a debuff +30 % Spirit.']),
  R(5304, 'R4', ['Nach seiner ersten Runde verlieren alle eigenen Spieler ihre Debuffs; ihre Awareness sinkt um 100 %, ihre Strength steigt um 60 %, solange er auf dem Feld steht.', 'After his first round all players of his side lose their debuffs; their Awareness drops by 100 % and their Strength rises by 60 % while he is on the court.']),
  R(5802, 'S2', ['Sein Block-Skill wird um 150 % stärker, wenn die anderen vorne auch Block-Skills haben: {N}.', 'His block skill gets 150 % stronger when the others in the front row have block skills too: {N}.'], x => x.o.filter(i => has(i, 'Block')), {rev: true}),
  R(5802, 'S1,S3', ['Wer punktet, bekommt [Scoring Ace] (+1000 Grundwerte, die nächsten 2 Ballberührungen +60 %). Lev übernimmt die Hälfte der Werte dieses Spielers.', 'Whoever scores gets [Scoring Ace] (+1000 basic stats, the next 2 touches +60 %). Lev takes over half of that player\'s stats.']),
  R(5802, 'R2', ['[Scoring Ace] gibt zusätzlich +15 % Grundwerte und am Rundenende 5 Ausdauer.', '[Scoring Ace] also gives +15 % basic stats and 5 stamina at the end of the round.']),
  R(5802, 'R4', ['Solange Lev auf dem Feld steht, bekommen alle dort +20 % Power je PERFECT-Berührung des Teams im Ballwechsel. Der [Scoring Ace] bekommt je eigenem Punkt +5 % Strength und Spirit (bis 50 %).', 'While Lev is on the court, everyone there gets +20 % power per PERFECT touch of the team in the rally. The [Scoring Ace] gets +5 % Strength and Spirit per own point (up to 50 %).']),
  R(5902, 'S1,R4', ['Zuspiele aller Spieler sind 60 % stärker. Nutzt jemand ein Quick-Skill, bekommt er +40 % Strength, bei einem Schlag, der Blocks ignoriert, weitere 60 %. Quick-Skills haben hier {N}.',
    'Everyone\'s sets are 60 % stronger. Whoever uses a quick skill gets +40 % Strength, another 60 % when the spike ignores blocks. Quick skills here: {N}.'], x => x.o.filter(i => has(i, 'Quick Attack'))),
  R(5902, 'S3', ['Jedes Zuspiel-Skill gibt den anderen [Domination] (+2000 Zuspiel). Setzt einer mit [Domination], sind Zuspiel und Schlag kritisch, und alle bekommen bis +40 % Zuspiel und Quick Attack. Zuspiel-Skills haben hier {N}.', 'Every set skill gives the others [Domination] (+2000 set). When a player with [Domination] sets, set and spike are critical and everyone gets up to +40 % set and Quick Attack. Set skills here: {N}.'], x => x.o.filter(i => has(i, 'Set'))),
  R(5902, 'S1', ['Punktet das Team nach einem Aufschlag-Skill, ist dieser sofort wieder bereit, und alle haben +10 % Strength für eine Runde.', 'When the team scores after a serve skill, that skill is ready again at once and everyone has +10 % Strength for a round.']),
  R(1104, 'S1,S4', ['Ein guter Save stärkt das nächste Power-Spike-Skill um 20 %, sein Annahme-Ultimate verkürzt dessen Abklingzeit um 6. Power-Skills haben hier {N}.', 'A good save boosts the next power spike skill by 20 %, his receive ultimate cuts its cooldown by 6. Power skills here: {N}.'], x => x.o.filter(i => has(i, 'Power Attack'))),
  R(1104, 'S3', ['Kommt er aufs Feld, bringt er 25 Moral.', 'When he comes onto the court he brings 25 morale.']),
  R(5502, 'S3,R2', ['Gibt allen auf dem Feld +30 % Strength (mit R2 weitere 20 %). Sein Annahme-Ultimate ist sofort wieder bereit.', 'Gives everyone on the court +30 % Strength (another 20 % with R2). His receive ultimate is ready again at once.']),
  R(5701, 'S1', ['Berührt ein Spieler mit Block-Skill den Ball, steigen dessen Block und Angriff um 6 % (bis 3×), mit Block-Ultimate doppelt so stark. Das trifft {N}.',
    'When a player with a block skill touches the ball, his block and attack rise by 6 % (up to 3×), twice as much with a block ultimate. That reaches {N}.'], x => x.o.filter(i => has(i, 'Block'))),
  R(5701, 'S2,S3', ['Richtet sich nach der Lineup Specialty: Bei Block oder Quick +3000 Block, bei Power oder Receive +3000 Annahme. Jedes Skill eines Mitspielers vom Typ der Specialty stärkt ihn weiter.',
    'Follows the lineup specialty: +3000 block with Block or Quick, +3000 receive with Power or Receive. Every skill of a teammate of the specialty\'s type makes him stronger.']),
  R(5103, 'S1', ['Spieler mit Block-Skill bekommen +10 % Block. Sein Block-Ultimate schickt alle bereiten Block-Skills in die Abklingzeit und wird pro Skill stärker; die schon abklingenden werden um 4 kürzer. Block-Skills haben hier {N}.',
    'Players with a block skill get +10 % block. His block ultimate puts all ready block skills on cooldown and grows with each of them; those already on cooldown get 4 shorter. Block skills here: {N}.'], x => x.o.filter(i => has(i, 'Block'))),
  R(5103, 'R2', ['Sein Block-Ultimate gibt allen mit Block-Skill bis +20 % Power/Quick Attack. Schlägt ein Spieler, während sein Block-Skill abklingt, ist der Schlag kritisch.', 'His block ultimate gives everyone with a block skill up to +20 % Power/Quick Attack. When such a player spikes while his block skill is on cooldown, the spike is critical.']),
  R(5103, 'R4', ['Hat das Team mehr als drei Spieler mit Block-Skill auf dem Feld, haben alle +10 % Block.', 'With more than three players with a block skill on the court, everyone has +10 % block.']),
  R(5104, 'S1,S3', ['Solange sein Block-Skill oder sein Ultimate abklingt, sind die Schläge aller 100 % stärker. Sein Angriff wächst mit den Block-Werten der Spieler mit Block-Skill: {N}.',
    'While his block skill or his ultimate is on cooldown, everyone\'s spikes are 100 % stronger. His attack grows with the block stats of the players with a block skill: {N}.'], x => x.o.filter(i => has(i, 'Block')), {rev: true}),
  R(5104, 'R2,R4', ['Wird eine Block-Ult deiner Seite wieder bereit, auch seine, bekommen alle +10 % Grundwerte (bis 30 %) und +10 % Strength (bis 20 %).', 'When a block ultimate of your side is ready again, his included, everyone gets +10 % basic stats (up to 30 %) and +10 % Strength (up to 20 %).']),
  R(1105, 'R4', ['Punktet er mit seinem Ultimate, haben alle +40 % Power Attack (einmal pro Satz).', 'When he scores with his ultimate, everyone has +40 % Power Attack (once per set).']),
  R(1207, 'S4,R4', ['Trifft sein Annahme-Ultimate perfekt, haben Power-Spikes des Teams eine Runde lang +10 bis 20 % Strength.', 'When his receive ultimate is perfect, the team\'s power spikes have +10 to 20 % Strength for a round.']),
  R(1207, 'R2', ['Die hintere Reihe nimmt um 5 % stärker an.', 'The back row receives 5 % stronger.']),
  R(5801, 'S1,S3', ['Nach jeder guten Ballberührung bekommt der nächste Spieler mit Annahme-Skill +10 bis 15 % Grundwerte. Annahme-Skills haben hier {N}.',
    'After every good touch the next player with a receive skill gets +10 to 15 % basic stats. Receive skills here: {N}.'], x => x.o.filter(i => has(i, 'Receive'))),
  R(5801, 'S3', ['Einmal pro Runde macht er aus einer schlechten Annahme eine perfekte. Seine [Maintain]-Stufen geben allen Awareness und Reflex.', 'Once per round he turns a bad receive into a perfect one. His [Maintain] stacks give everyone Awareness and Reflex.']),
  R(5801, 'R4', ['Ist ein Zuspiel perfekt, haben alle mit Annahme-Skill +40 % Power/Quick Attack für 2 Netzüberquerungen.', 'After a perfect set everyone with a receive skill has +40 % Power/Quick Attack for 2 net crossings.']),
  R(5602, 'S1,S2', ['Spieler mit höchstens 30 % Awareness bekommen jede Runde +10 % ATK und DEF Technique, nach seinem Zuspiel-Ultimate nochmal +20 % / +15 %. Sein Aufschlag sperrt dem Gegner die Spike- oder Annahme-Ultimates.',
    'Players with at most 30 % Awareness get +10 % ATK and DEF Technique every round, and +20 % / +15 % more after his set ultimate. His serve locks the opponent\'s spike or receive ultimates.']),
  R(5602, 'R2', ['Spielern mit höchstens 30 % Awareness klingt das Ultimate jede Runde 2 schneller ab.', 'For players with at most 30 % Awareness the ultimate cools down 2 faster every round.']),
  R(5602, 'R4', ['Spieler mit mehr als 40 % ATK Technique bekommen +35 % ATK und +25 % DEF Technique.', 'Players with more than 40 % ATK Technique get +35 % ATK and +25 % DEF Technique.']),
  R(5603, 'S3,R2', ['Jedes Zuspiel-Skill eines Mitspielers stärkt sein eigenes Zuspiel und gibt allen +10 % Quick Attack (bis 30 %). Zuspiel-Skills haben hier {N}.',
    'Every set skill of a teammate strengthens his own set and gives everyone +10 % Quick Attack (up to 30 %). Set skills here: {N}.'], x => x.o.filter(i => has(i, 'Set')), {rev: true}),
  R(5603, 'R4', ['Setzt er, bekommt der Angreifer ATK Technique (60 % seiner eigenen, bis 60 %).', 'When he sets, the spiker gains ATK Technique (60 % of his own, up to 60 %).']),
  R(5102, 'S1,S2', ['Blockt jemand vorne, bekommt er Block aus den Werten der anderen vorne; nimmt jemand hinten an, Annahme aus den Werten der anderen hinten (je bis 1500). Sein Aufschlag-Skill gibt allen +16 % Grundwerte für eine Runde.',
    'A front-row blocker gets block from the stats of the others in front; a back-row receiver gets receive from the others in the back (up to 1500 each). His serve skill gives everyone +16 % basic stats for a round.']),
  R(5102, 'S3', ['Kommt er aufs Feld, verlieren alle die Hälfte ihrer Ausdauer und bekommen dafür +1,6 % Grundwerte je 6 verlorene Ausdauer; danach 4 Runden lang je 15 Ausdauer zurück.', 'When he comes onto the court everyone loses half of their stamina and gets +1.6 % basic stats per 6 stamina lost; then 15 stamina back for 4 rounds.']),
  R(5102, 'R4', ['Solange er auf dem Feld steht, haben alle +10 % Grundwerte; Punkte geben ATK Technique, verlorene Punkte DEF Technique.', 'While he is on the court everyone has +10 % basic stats; points scored give ATK Technique, points lost DEF Technique.']),
  R(5402, 'S3,R4', ['Block-Skills des Teams sammeln [Forged Iron Wall]: erst Awareness und Reflex für alle, dann Block für die vordere Reihe. Wer ein Ultimate nutzt und einen Block-Skill hat, bekommt +35 % Strength und Spirit. Hier betrifft das {N}.',
    'The team\'s block skills build [Forged Iron Wall]: first Awareness and Reflex for everyone, then block for the front row. Whoever uses an ultimate and has a block skill gets +35 % Strength and Spirit. Here that is {N}.'], x => x.o.filter(i => has(i, 'Block'))),
  R(5402, 'S4', ['Nutzt ein Mitspieler ein Block-Ultimate, während [HIGH WALL] bereit ist, blockt dieser mit +100 % seines Blocks. Block-Ultimates haben hier {N}.', 'When a teammate uses a block ultimate while [HIGH WALL] is ready, he blocks with +100 % of his block. Block ultimates here: {N}.'], x => x.o.filter(blockUlt)),
  R(5402, 'R2', ['Ist die Aufschlag-Annahme des Gegners nicht perfekt, sinkt dessen Power/Quick Attack um 16 % für 2 Netzüberquerungen.', 'When the opponent\'s serve receive is not perfect, his Power/Quick Attack drops by 16 % for 2 net crossings.']),
  R(2701, 'S3,R2', ['Nicht kritische Annahmen des Teams sammeln [Reliable Action]; bei 3 Stufen hat die vordere Reihe +10 % ATK Technique für 8 Netzüberquerungen.', 'Non-critical receives of the team build [Reliable Action]; at 3 stacks the front row has +10 % ATK Technique for 8 net crossings.']),
  R(2701, 'R4', ['Jedes Ultimate eines Mitspielers bringt diesem 10 Ausdauer. Annahmen von ihm ohne Punktverlust bringen 10 Moral.', 'Every ultimate of a teammate gives that player 10 stamina. Receives of his that do not lose the point bring 10 morale.']),
  R(1711, 'S1,S2', ['Jede brauchbare Annahme von ihm nimmt dem Gegner 12 Moral; ein brauchbarer Save gibt allen +8 % Grundwerte.', 'Every usable receive of his takes 12 morale from the opponent; a usable save gives everyone +8 % basic stats.']),
  R(1711, 'R2', ['Sein Ultimate gibt allen +3 % Power Attack (bis 5×).', 'His ultimate gives everyone +3 % Power Attack (up to 5×).']),
  R(1711, 'R4', ['Nach einem verlorenen Punkt ist die nächste Annahme der hinteren Reihe um 30 % stärker.', 'After a lost point the next receive of the back row is 30 % stronger.']),
  // ---- further characters, texts as in Peak's window (the same game data)
  R(5903, 'S3', ['Jedes Zuspiel-Skill eines Mitspielers macht sein Annahme-Ultimate sofort wieder bereit, und sein eigenes Zuspiel wird pro Spieler mit Zuspiel-Skill stärker. Hier betrifft das {N}.',
    'Every set skill of a teammate makes his receive ultimate ready again, and his own set grows per player with a set skill. Here that is {N}.'], x => x.o.filter(i => has(i, 'Set')), {rev: true}),
  R(5903, 'S2,S1', ['Sein Save ist immer perfekt und bringt 40 Moral. Setzt er oder ein Quick-Spieler, bekommt der Angreifer Strength und ATK Technique.', 'His save is always perfect and brings 40 morale. When he or a Quick player sets, the spiker gets Strength and ATK Technique.']),
  R(5901, 'S1', ['Nutzt ein Mitspieler ein Spike-Skill, sammelt er [Yearning] für seinen nächsten Quick. Das kommt von {N}.', 'When a teammate uses a spike skill he gains [Yearning] for his next quick. That comes from {N}.'], x => x.o.filter(spikes), {rev: true}),
  R(5901, 'S4', ['Sein Quick-Ultimate ignoriert Blocks. Danach bekommen alle +20 % Quick Attack bis zu ihrem nächsten Schlag.', 'His quick ultimate ignores blocks. After it everyone gets +20 % Quick Attack until their next spike.']),
  R(5503, 'S1,S3', ['Jeder kritische Treffer eines Mitspielers gibt ihm +8 % Awareness. Mit genug Awareness wird sein Ultimate schneller und stärker.', 'Every critical touch of a teammate gives him +8 % Awareness. With enough Awareness his ultimate gets faster and stronger.']),
  R(5001, 'S1,S2', ['Gibt der vorderen Reihe +16 % DEF Technique, steht er hinten auch der hinteren. Nach seinem Annahme-Skill haben alle +12 % Grundwerte.', 'Gives the front row +16 % DEF Technique, and the back row too while he is there. After his receive skill everyone has +12 % basic stats.']),
  R(6001, 'S1', ['Bekommt pro Nekoma-Spieler auf dem Feld eine Stufe [MAINTAIN] (+20 % Kraft je Stufe beim Ballkontakt) und gibt jeden Ballwechsel einem zufälligen Mitspieler auf dem Feld dieselben Stufen. Nekoma sind hier {N}.',
    'Gets one stack of [MAINTAIN] per Nekoma player on the court (+20 % power per stack on a touch) and gives the same stacks to one random teammate on the court each rally. Nekoma here: {N}.'], x => x.o.filter(i => school(i, 'Nekoma')), {rev: true}),
  R(6002, 'S1', ['Bekommt pro Karasuno-Spieler auf dem Feld eine Stufe [Fly]. Jede Stufe gibt allen +2 % Grundwerte bei Ballberührung, ab vier Stufen +20 % ATK und DEF Technique. Karasuno sind hier {N}.',
    'Gets one stack of [Fly] per Karasuno player on the court. Each stack gives everyone +2 % basic stats on a touch, from four stacks +20 % ATK and DEF Technique. Karasuno here: {N}.'], x => x.o.filter(i => school(i, 'Karasuno')), {rev: true}),
  R(5303, 'S1,S3', ['Macht aus jeder normalen Annahme des Teams eine perfekte. Das hilft allen, deren Skills auf perfekte Ballberührungen warten. Jedes Annahme-Skill eines Mitspielers macht sein Ultimate wieder bereit: {N}.',
    'Turns every normal receive of the team into a perfect one. That helps everyone whose skills wait for perfect touches. Every receive skill of a teammate makes his ultimate ready again: {N}.'], x => x.o.filter(i => has(i, 'Receive'))),
  R(5305, 'S1,S3', ['Wird stärker, sobald er Debuffs verliert, und blockt kritisch, solange er einen hat.', 'Gets stronger when he loses debuffs and blocks critically while he has one.']),
  R(5005, 'S1,S3', ['Sammelt [Gritty Spirit] aus guten und perfekten Ballberührungen des ganzen Teams. Ab fünf Stufen ist seine Annahme immer perfekt, sein Schlag schwächt Block und Annahme des Gegners um 20 %.', 'Gains [Gritty Spirit] from good and perfect touches of the whole team. From five stacks his receive is always perfect; his spike cuts the opponent\'s block and receive by 20 %.']),
  R(2301, 'S1,S3', ['Sammelt [Agility] aus perfekten Aktionen des Teams. Ab sieben Stufen ignoriert sein Schlag Blocks. Gegen ein Block-Team zählt gegnerischer Block bei seinem Schlag nicht.', 'Gains [Agility] from the team\'s perfect plays. From seven stacks his spike ignores blocks. Against a Block team the opposing block does not count against his spike.']),
  R(2513, 'S1,S4', ['Gibt der hinteren Reihe +16 % DEF Technique und +15 % Reflex. Nach einer verstärkten Annahme hat der nächste Angreifer +20 % Angriff.', 'Gives the back row +16 % DEF Technique and +15 % Reflex. After a boosted receive the next spiker has +20 % attack.']),
  R(1110, 'S1', ['Gibt allen +13 % Power und Quick Attack, solange er auf dem Feld steht.', 'Gives everyone +13 % Power and Quick Attack while he is on the court.']),
  R(2204, 'S1,S3', ['Nach jeder brauchbaren Annahme hat die vordere Reihe +12 % Power Attack. Als Starter verhindert er, dass die ersten zwei Annahmen den Punkt kosten.', 'After every usable receive the front row has +12 % Power Attack. As a starter he keeps the first two receives from losing the point.']),
  R(2707, 'S4,S3', ['Sein Zuspiel gibt dem Angreifer ATK Technique und Quick Attack (bis +25 %) und entfernt dessen Debuffs.', 'His set gives the spiker ATK Technique and Quick Attack (up to +25 %) and removes his debuffs.']),
  R(6101, 'S3', ['Sobald ein Mitspieler ein Block-Ultimate nutzt, ist seins sofort wieder bereit und sein Block steigt für eine Runde um 1500. Auslöser hier: {N}.',
    'As soon as a teammate uses a block ultimate, his own is ready again and his block rises by 1500 for a round. Triggers here: {N}.'], x => x.o.filter(blockUlt), {rev: true}),
  R(6101, 'S1', ['Kritische Blocks und Spikes des Teams schwächen den gegnerischen Angreifer oder Blocker (Strength −1 % je Stufe, bis 10).', 'Critical blocks and spikes of the team weaken the opposing spiker or blocker (Strength −1 % per stack, up to 10).'])
];
// pairs that need each other beyond the tests above: [idA, idB, German, English, extra ids that must be on the court too]
const PAIRS = [
  [5601, 5702, 'Tendos Block-Ultimate bekommt mit jedem Einsatz eine längere Abklingzeit. Hirugami kürzt genau solche langen Abklingzeiten, deshalb blockt Tendo weiter mit Ultimate.',
    'Tendo\'s block ultimate gets a longer cooldown with every use. Hirugami cuts exactly such long cooldowns, so Tendo keeps blocking with his ultimate.'],
  [5601, 6101, 'Tendo blockt fast jeden Ball mit Ultimate. Jedes davon macht Tsukishimas Block-Ultimate sofort wieder bereit.', 'Tendo blocks almost every ball with his ultimate. Each one makes Tsukishima\'s block ultimate ready again.'],
  [5602, 5603, 'Osamus Awareness liegt bei 0 %, also bekommt er Atsumus Bonus für Spieler mit wenig Awareness in jeder Runde.', 'Osamu\'s Awareness is at 0 %, so he gets Atsumu\'s bonus for low-Awareness players every round.'],
  [5602, 5601, 'Durch den Winter-Break-Bond fällt Tendos Awareness jede Runde auf 0 %, also bekommt er Atsumus Bonus für Spieler mit wenig Awareness.', 'The Winter Break bond drops Tendo\'s Awareness to 0 % every round, so he gets Atsumu\'s bonus for low-Awareness players.', [5603]],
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
  [5103, 5104, 'Aones Ultimate schickt alle bereiten Block-Skills in die Abklingzeit. Solange Futakuchis Block-Skill abklingt, sind die Schläge aller 100 % stärker.', 'Aone\'s ultimate puts all ready block skills on cooldown. While Futakuchi\'s block skill is on cooldown, everyone\'s spikes are 100 % stronger.'],
  [5704, 5401, 'Sugawara nimmt allen Ausdauer. Kunimi bekommt für je 10 verlorene Ausdauer des Teams eine Stufe [CONSERVING STRENGTH] (+7 % Awareness).', 'Sugawara takes stamina from everyone. Kunimi gets a stack of [CONSERVING STRENGTH] (+7 % Awareness) for every 10 stamina the team loses.']
];
// bonds in short: id -> [German, English]
const BONDS = {
  1254: ['Schlägt Bokuto im Awakening, bekommen die anderen School-Festival-Spieler +20 % Grundwerte. Nutzen sie ihr Ultimate, wird Bokutos nächster Schlag stärker (bis +40 %).', 'When Bokuto spikes during the awakening, the other School Festival players get +20 % basic stats. When they use their ultimate, Bokuto\'s next spike gets stronger (up to +40 %).'],
  1213: ['Kontert die eigene Specialty die des Gegners, bekommen alle +15 % Grundwerte, Korai, Hirugami und die anderen Winter-Sports-Spieler weitere 20 %. Gilt nur, wenn Korai und Hirugami von Anfang an stehen.', 'When the team\'s specialty counters the opponent\'s, everyone gets +15 % basic stats, Korai, Hirugami and the other Winter Sports players another 20 %. Only when Korai and Hirugami both start.'],
  1265: ['Sugawaras Zuspiel-Ultimate klingt 8 schneller ab, Aran verliert jede Runde 2 [Bold and Carefree]-Stufen. Kontert die eigene Specialty die des Gegners, haben alle +20 % Strength und Spirit, Winter-Sports-Spieler weitere 10 %.', 'Sugawara\'s set ultimate cools down 8 faster, Aran loses 2 [Bold and Carefree] stacks every round. When the team\'s specialty counters the opponent\'s, everyone has +20 % Strength and Spirit, Winter Sports players another 10 %.'],
  1215: ['Alle bekommen +20 % Awareness und Reflex. Perfekte Annahmen stärken Annahme und Schläge des ganzen Teams (bis 5 Stufen). Quick-Spieler bekommen ein Dig-Skill.', 'Everyone gets +20 % Awareness and Reflex. Perfect receives strengthen the whole team\'s receives and spikes (up to 5 stacks). Quick players get a dig skill.'],
  1216: ['Yamamoto bekommt +2000 Annahme. Sammelt er [Gritty Spirit], bekommt Kenma es auch (+2 % Grundwerte je Stufe).', 'Yamamoto gets +2000 receive. When he gains [Gritty Spirit], Kenma gets it too (+2 % basic stats per stack).'],
  1228: ['Pro Jazz-Spieler auf dem Feld +5 % Quick Attack und Zuspiel für alle; Quick-Spieler und Nishinoya bekommen zusätzlich Zuspiel.', 'Per Jazz player on the court +5 % Quick Attack and set for everyone; Quick players and Nishinoya get extra set.'],
  1233: ['Kombo: Kageyama setzt, Hinata schlägt einen kritischen Freak Quick mit 500 %, der Blocks ignoriert und Block und Annahme des Gegners senkt.', 'Combo: Kageyama sets, Hinata hits a critical Freak Quick with 500 % that ignores blocks and lowers the opponent\'s block and receive.'],
  1263: ['Hinatas Quick-Ultimate klingt 3 schneller ab, Tsukishima bekommt +1500 Block und sein Block-Ultimate klingt 8 schneller ab.', 'Hinata\'s quick ultimate cools down 3 faster, Tsukishima gets +1500 block and his block ultimate cools down 8 faster.'],
  1259: ['In der Runde von Yamaguchis Aufschlag-Ultimate bekommt Tsukishima +2000 Block, und sein erster Block verliert den Punkt nicht. Der Annehmende verliert für eine Runde 25 % Grundwerte.', 'In the round of Yamaguchi\'s serve ultimate Tsukishima gets +2000 block and his first block does not lose the point. The receiver loses 25 % basic stats for a round.'],
  1210: ['Stehen die Miya-Brüder nicht in derselben Reihe, haben beide +30 % Strength. Tendos erste Ballberührung jeder Runde ist kritisch, seine Awareness fällt jede Runde auf 0 %. Pro Winter-Break-Spieler auf dem Feld haben alle +2 % ATK und DEF Technique.', 'When the Miya brothers are not in the same row, both have +30 % Strength. Tendo\'s first touch every round is critical, his Awareness drops to 0 % every round. Per Winter Break player on the court everyone has +2 % ATK and DEF Technique.'],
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
  de: {h: 'Warum diese Spieler zusammenpassen', bonds: 'Aktive Bonds', noBonds: 'Kein Bond aktiv. Die Spieler sind wegen ihrer einzelnen Stärken und der Verbindungen unten im Team.',
    top: 'Gemessen: wer wen braucht', topF: 'So viel Score verliert das Team, wenn die Skills dieser Spieler fehlen (S1–S4 und Resonanzen aus, Werte und Bonds bleiben). „Fangen sich auf“: Fehlt einer, wird der andere wichtiger; ohne beide fehlt mehr, als die beiden Verluste einzeln erwarten lassen. „Verstärken sich“: Fehlt einer, bringt auch der andere weniger, weil ein Teil seiner Wirkung am ersten hängt.',
    cover: (b, x, y) => `fangen sich auf: ohne beide ${b}, ohne nur einen ${x} / ${y}`, boost: (b, x, y) => `verstärken sich: ohne beide ${b}, ohne nur einen ${x} / ${y}`,
    pcover: (n, b) => `${n} fängt ihn auf: Ohne die Skills von beiden verliert das Team ${b} Score.`, pboost: (n, b) => `Mit ${n} zusammen stärker: Ohne die Skills von beiden verliert das Team ${b} Score.`,
    gives: 'Was er den anderen gibt', gets: 'Bekommt etwas von', pair: 'Passt besonders zu', solo: v => `Ohne seine Skills: ${v} Score`,
    bench: 'Bank', li: 'Libero', in: (n, w) => `kommt nach Ballwechsel ${n} für ${w}`, out: (n, w) => `geht nach Ballwechsel ${n} raus für ${w}`, only: 'Nur seine Werte zählen: Kein Skill von ihm ist an Mitspieler gebunden.',
    none: 'Für ihn gibt es noch keine Kurzfassung. Wie viel er dem Team bringt, steht oben in der Messung.',
    run: (d, t) => `Wird gemessen … ${d} von ${t} Matches`, wait: 'Die Messung startet …', stop: 'Abgebrochen.', noRun: 'Für die Messung muss das Team vollständig sein.', start: 'Messen',
    small: 'Kein Paar und kein einzelner Spieler über der Zufallsgrenze.',
    after: (n, w) => `Nach seinem Wechsel (Ballwechsel ${n}, für ${w})`, stays: 'Bleibt bei den Mitspielern', ends: 'Endet', cdx: (q, nm, a, b) => `Abklingzeit von ${nm} (${q}): ${a} statt ${b} Netzüberquerungen`,
    nothing: 'Nichts von ihm wirkt bei den Mitspielern weiter.', bondAfter: n => `Nach dem Wechsel von ${n}:`, bondNone: 'nichts bleibt',
    subF: 'Wechsel: ermittelt mit einem simulierten Match, einmal mit und einmal ohne diesen Wechsel, verglichen am Anfang des nächsten Ballwechsels bei den Spielern, die auf dem Feld bleiben. Was erst bei späteren Ereignissen auslöst (jede Runde, bei einer Ballberührung), endet mit dem Wechsel, außer ein Skill wirkt ausdrücklich von der Bank.',
    foot: n => `Die Texte fassen die Skills aus den Spieldaten zusammen (mit den Skill-Stufen und der Resonanz dieses Teams); welche Mitspieler ein Skill erreicht, wird aus dieser Aufstellung bestimmt.${n ? ` Die Zahlen stammen aus je ${n} simulierten Matches mit denselben Würfen: mit allen Skills, ohne die Skills eines Spielers und ohne die Skills von zweien (Paare für die Spieler, die allein mindestens 1 % bringen). Kleine Unterschiede sind Zufall und werden nicht gezeigt (ein Spieler unter 1 %, ein Paar unter 5 %).` : ''} Ein Bond startet beim Anpfiff oder später, sobald alle Mitglieder zusammen auf dem Feld stehen (Winter Sports nur, wenn Korai und Hirugami von Anfang an stehen). Er wirkt nur, solange alle auf dem Feld sind; Buffs, die er einmal gegeben hat, bleiben.`},
  en: {h: 'Why these players fit together', bonds: 'Active bonds', noBonds: 'No bond is active. The players are in for their own strengths and the links below.',
    top: 'Measured: who needs whom', topF: 'How much score the team loses when the skills of these players are missing (S1–S4 and resonances off, stats and bonds stay). “Cover each other”: with one missing the other matters more; without both more is lost than the two single losses lead you to expect. “Boost each other”: with one missing the other brings less too, because part of his effect hangs on the first.',
    cover: (b, x, y) => `cover each other: without both ${b}, without only one ${x} / ${y}`, boost: (b, x, y) => `boost each other: without both ${b}, without only one ${x} / ${y}`,
    pcover: (n, b) => `${n} covers for him: without the skills of both the team loses ${b} score.`, pboost: (n, b) => `Stronger together with ${n}: without the skills of both the team loses ${b} score.`,
    gives: 'What he gives the others', gets: 'Gets something from', pair: 'Fits especially well with', solo: v => `Without his skills: ${v} score`,
    bench: 'Bench', li: 'Libero', in: (n, w) => `comes in after rally ${n} for ${w}`, out: (n, w) => `goes out after rally ${n} for ${w}`, only: 'Only his stats count: none of his skills is tied to teammates.',
    none: 'There is no summary for him yet. How much he brings the team is in the measurement above.',
    run: (d, t) => `Measuring … ${d} of ${t} matches`, wait: 'The measurement starts …', stop: 'Cancelled.', noRun: 'The team must be complete for the measurement.', start: 'Measure',
    small: 'No pair and no single player above the noise level.',
    after: (n, w) => `After his sub (rally ${n}, for ${w})`, stays: 'Stays with the teammates', ends: 'Ends', cdx: (q, nm, a, b) => `Cooldown of ${nm} (${q}): ${a} instead of ${b} net crossings`,
    nothing: 'Nothing of his keeps working on the teammates.', bondAfter: n => `After ${n}'s sub:`, bondNone: 'nothing stays',
    subF: 'Subs: worked out with one simulated match, once with and once without the sub, compared at the start of the next rally on the players who stay on the court. What only fires on later events (every round, on a touch) ends with the sub, unless a skill works from the bench.',
    foot: n => `The texts sum up the skills from the game data (with this team's skill levels and resonance); which teammates a skill reaches is worked out from this lineup.${n ? ` The numbers come from ${n} simulated matches each with the same dice: with all skills, without one player's skills and without two players' skills (pairs for the players who bring at least 1 % alone). Small differences are noise and are not shown (one player below 1 %, a pair below 5 %).` : ''} A bond starts at kick-off or later as soon as all its members stand on the court together (Winter Sports only when Korai and Hirugami both start). It works only while all of them are on the court; buffs it gave once stay.`}
};
const hasRule = new Set(RULES.map(r => r.id));
// ---------------------------------------------------------------- the team
// T: the team as in the page (slots 1–6, libero, liberoFor, bench, subs). Returns who stands where.
function teamInfo(team) {
  const id = p => p && p.id ? +p.id : 0;
  const start = [1, 2, 3, 4, 5, 6].map(i => id(team.slots && team.slots[i]));
  const subs = (team.subs || []).filter(s => s && s.out && s.in).map(s => ({out: +s.out, in: +s.in, r: +s.afterRally || 1}));
  let end = start.slice(); const lines = [start];
  for (const r of [...new Set(subs.map(s => s.r))].sort((x, y) => x - y)) { for (const s of subs.filter(x => x.r === r)) end = end.map(i => i === s.out ? s.in : i); lines.push(end.slice()); }
  const li = team.liberoFor === 'off' ? 0 : id(team.libero);
  const court = [...new Set([...start, ...end, li])].filter(i => CH(i));
  const bench = [...new Set((team.bench || []).map(id))].filter(i => CH(i) && !court.includes(i));
  const cfg = {}; for (const p of [...Object.values(team.slots || {}), team.libero, ...(team.bench || [])]) if (p && p.id && !cfg[+p.id]) cfg[+p.id] = p;
  return {start, end, lines, li, court, bench, subs, cfg};
}
// the slots a member really has: S1–S4 from level 1, R2 and R4 from his resonance
function slotsOf(id, cfg) {
  const c = CH(id), o = new Set(); if (!c) return o;
  const lv = {}; for (const k of SK) lv[k] = HFH.skillLvOf ? HFH.skillLvOf(c, cfg && cfg.skill, k) : 1;
  for (const k of SK) if (lv[k] > 0) o.add(k);
  const r = HFH.resFromSkills ? HFH.resFromSkills(c, lv) : 6; if (r >= 2) o.add('R2'); if (r >= 4) o.add('R4');
  return o;
}
function bondText(b, de) {
  const t = BONDS[b.id]; if (t) return t[de ? 0 : 1];
  return String(b.desc || '').replace(/\{(\d+)\}/g, (m, i) => { const p = (b.params || [])[+i]; return p == null ? m : String(p).split('/').pop(); });
}
// ---------------------------------------------------------------- what stays after a sub (4.63.262)
// 02.12.2026 (the user: "schreibe bitte auch dazu ob die bonds mit anderen spielern nach dem raus subben noch halten oder welche
// skills noch halten ... zb bei dem team JP Receive ist ja Aran drinne mit Sugawara"): for every sub of the team one match is
// simulated twice with the same seed, with this sub and without it. At the start of the rally after the sub both sims are compared
// on the players who stay on the court: buffs and auras from the player who went out (his skills, his memory, bonds with him) that
// are still there ("stays"), those the sim without the sub has and this one not ("ends"), and ultimate cooldowns that differ.
// Effects that only fire on later events (every round, on a touch) are not seen here: they end with the sub unless a rule
// lets them work from the bench.
const STATN = {Basic: ['Grundwerte', 'basic stats'], PowerQuick: ['Power/Quick ATK', 'Power/Quick ATK'], Power: ['Power ATK', 'Power ATK'], Quick: ['Quick ATK', 'Quick ATK'],
  Set: ['Zuspiel', 'set'], Serve: ['Aufschlag', 'serve'], Receive: ['Annahme', 'receive'], Block: ['Block', 'block'], Save: ['Save', 'save'], Awareness: ['Awareness', 'Awareness'],
  BlockPowerQuick: ['Block, Power und Quick ATK', 'block, Power and Quick ATK'], Reflex: ['Reflex', 'Reflex'], Strength: ['Strength', 'Strength'], Spirit: ['Spirit', 'Spirit'], AtkTech: ['ATK Technique', 'ATK Technique'], DefTech: ['DEF Technique', 'DEF Technique'], PB: ['Kraft der Aktion', 'action power']};
const SUBC = {};
function subSnap(sim, skip) {
  const o = {};
  for (const q of sim.players) { if (!q.onCourt || skip.includes(q.id)) continue;
    for (const b of q.buffs || []) { if (b.debuff) continue; const v = (+b.val || 0) * (b.stacks || 1); if (!v) continue; o[q.id + '|b|' + b.key + '|' + b.stat] = {q: q.id, from: b.from, key: b.key, stat: b.stat, v, mode: b.mode, src: b.src, dur: !!(b.exp || (b.timers && b.timers.length))}; }
    sim.auras.forEach((a, i) => { let on = false, v = 0; try { on = !a.on || a.on(q); v = on ? (typeof a.val === 'function' ? a.val(q) : a.val) : 0; } catch (e) { on = false; }
      if (on && v && v === v && !(a.mode === 'mul' && v === 1)) o[q.id + '|a|' + i + '|' + a.stat] = {q: q.id, from: a.from, key: a.key || '', stat: a.stat, v, mode: a.mode, src: a.src || '', aura: true}; });
    for (const sk of q.skills || []) if (sk.slot === 'S4' || sk.ult) { let c = 0; try { c = sk.maxCd(); } catch (e) { c = 0; }
      // cooldown changes a bond made (src "Bond" through HFH.applyBonds, or its own short tag like "bWS" of Winter Sports 1265)
      const bm = (sk.cdMods || []).filter(m => /^(Bond|b[A-Z])/.test(String(m.src || ''))).map(m => ({src: String(m.src), v: +m.v || 0}));
      o[q.id + '|cd|' + sk.slot] = {q: q.id, cd: c, name: sk.name ? String(sk.name).toLowerCase().replace(/(^|[\s\-])([a-z])/g, (m, x, y) => x + y.toUpperCase()) : sk.slot, slot: sk.slot, bm}; } }
  return o;
}
function subRun(team, cc, cut, at) {
  // at = the turn after the sub: snapshot at its start, after the rules' own turnStart handlers
  const sim = new HFH.Sim(HFH.DATA, JSON.parse(JSON.stringify(team)), cc || {}, 1000, {slotTrack: true}); let n = 0, snap = null;
  sim.on('turnStart', () => { n++; if (n === at && !snap) snap = subSnap(sim, cut); });
  try { sim.run(); } catch (e) { /* a broken sim gives no info */ }
  return {snap: snap || {}, sim};
}
// effects with a fixed number that no skill slot is read for: Lev (Term-End), [Scoring Ace] +1000 Basic is from S1
const SUB_SRC = {'5802:Basic': 'S1'};
HFH.fitSubs = function (team, cc) {
  const t = JSON.parse(JSON.stringify(team)); t.bench = (t.bench || []).filter(Boolean); t.subs = (t.subs || []).filter(x => x && x.out && x.in);
  const key = JSON.stringify([t, cc || {}]); if (SUBC[key]) return SUBC[key];
  const out = {};
  for (const s of t.subs) {
    const out0 = +s.out, inn = +s.in, at = (+s.afterRally || 1) + 1;
    const A = subRun(t, cc, [out0, inn], at), B = subRun(Object.assign({}, t, {subs: t.subs.filter(x => x !== s)}), cc, [out0, inn], at);
    const bondIds = (A.sim.activeBonds || []).map(b => b.id).filter(id => { const b = HFH.DATA.bondById && HFH.DATA.bondById[id]; return b && b.chars.map(Number).includes(out0); });
    const bondNames = bondIds.map(id => HFH.DATA.bondById[id].name);
    const mine = x => x.from && ((x.from.p && x.from.p.id === out0) || (x.from.kind === 'bond' && bondNames.includes(x.from.name)));
    const lab = x => { if (x.from && x.from.kind === 'bond') return {bond: x.from.name, name: 'Bond „' + x.from.name + '“', sub: ''};
      let l = null; try { l = HFH.whyLabel ? HFH.whyLabel(A.sim, x.src || !x.from || !x.from.p || !SUB_SRC[x.from.p.id + ':' + x.stat] ? x : Object.assign({}, x, {src: SUB_SRC[x.from.p.id + ':' + x.stat]}), null) : null; } catch (e) { l = null; }
      // the source next to the player: skill slot and name, resonance step, memory or set bonus (4.63.288)
      const k = x.from && x.from.kind, sub = !l ? '' : k === 'kit' ? l.sub : k === 'mem' || k === 'set' ? l.name : l.sub;
      return {name: x.from && x.from.p ? short(x.from.p.id) : l ? l.name : '?', sub}; };
    // a bond's cooldown change on a teammate who shares that bond with the player going out (only one such bond: else unclear)
    const bondOf = q => { const bs = bondIds.filter(id => HFH.DATA.bondById[id].chars.map(Number).includes(+q)); return bs.length === 1 ? HFH.DATA.bondById[bs[0]].name : null; };
    const cdItem = (x, v) => ({q: x.q, bond: bondOf(x.q), name: 'Bond „' + bondOf(x.q) + '“', sub: '', stat: 'CD', v, mode: 'cd', skill: x.name});
    const stays = [], ends = [], cds = [];
    for (const x of Object.values(A.snap)) { if (x.cd == null) { if (mine(x)) stays.push(Object.assign({}, x, lab(x))); continue; }
      const v = x.bm.reduce((a, m) => a + m.v, 0); if (v && bondOf(x.q)) stays.push(cdItem(x, v)); }
    for (const [k, x] of Object.entries(B.snap)) { if (x.cd != null) { const y = A.snap[k]; if (!y) continue;
        const vb = x.bm.reduce((a, m) => a + m.v, 0), va = y.bm.reduce((a, m) => a + m.v, 0);
        if (vb && !va && bondOf(x.q)) ends.push(Object.assign(cdItem(x, vb), {now: 0})); else if (y.cd !== x.cd) cds.push({q: x.q, name: x.name, slot: x.slot, with: x.cd, without: y.cd}); continue; }
      if (!mine(x)) continue; const y = A.snap[k]; if (!y || Math.abs(y.v - x.v) > 1e-9 * Math.max(1, Math.abs(x.v))) ends.push(Object.assign({}, x, lab(x), {now: y ? y.v : 0})); }
    out[out0] = {inn, r: +s.afterRally || 1, stays, ends, cds, bonds: bondIds};
  }
  SUBC[key] = out; return out;
};
const fmtV = (x, loc) => { const v = x.v; if (x.mode === 'cd') return (v > 0 ? '+' : '−') + Math.abs(v); if (x.mode === 'flat') return (v > 0 ? '+' : '−') + Math.round(Math.abs(v)).toLocaleString(loc); if (x.mode === 'mul') return '×' + (+v).toLocaleString(loc, {maximumFractionDigits: 2});
  return (v > 0 ? '+' : '−') + Math.abs(v).toLocaleString(loc, {maximumFractionDigits: 1}) + ' %'; };
// one line per source: "Bond „Winter Sports“: Strength +20 % (alle), Spirit +20 % (alle)" – who gets it: everyone on the court or names
function subLines(items, de, loc, courtN) {
  const g = new Map();
  for (const x of items) { const nm = x.bond ? (de ? 'Bond „' + x.bond + '“' : 'Bond “' + x.bond + '”') : x.name, sub = x.sub && x.sub !== x.name ? x.sub : '', k = nm + '|' + sub; if (!g.has(k)) g.set(k, {name: nm, sub, st: new Map()}); const e = g.get(k), sk = x.stat + '|' + fmtV(x, loc) + '|' + (x.skill || '') + '|' + (x.dur ? 1 : 0); if (!e.st.has(sk)) e.st.set(sk, {x, who: new Set()}); e.st.get(sk).who.add(x.q); }
  return [...g.values()].map(e => { const parts = [...e.st.values()].map(({x, who}) => { const sn = (STATN[x.stat] || [x.stat, x.stat])[de ? 0 : 1];
    if (x.mode === 'cd') return de ? `Abklingzeit von ${x.skill} (${list([...who], de)}) ${fmtV(x, loc)} Netzüberquerungen` : `cooldown of ${x.skill} (${list([...who], de)}) ${fmtV(x, loc)} net crossings`;
    const w = who.size >= courtN ? (de ? 'alle' : 'everyone') : list([...who], de); return `${sn} ${fmtV(x, loc)} (${w}${x.dur ? (de ? ', bis die Dauer abläuft' : ', until it runs out') : ''})`; });
    return `${e.name}${e.sub ? ' · ' + e.sub : ''}: ${parts.join(', ')}`; });
}
// members whose kit the measurement switches off: everyone on the court at some time and every bench player
HFH.fitMembers = team => { const I = teamInfo(team); return [...I.court, ...I.bench]; };
// M: null (no measurement yet) or {n, W, solo: {id: score without his skills}, pair: [[a, b, score without both]], run: html of the progress}
HFH.fitHtml = function (team, M, opt) {
  const de = HFH.LANG === 'de', d = de ? 0 : 1, L = T[de ? 'de' : 'en'], I = teamInfo(team), all = [...I.court, ...I.bench];
  const loc = de ? 'de-DE' : 'en-US', pa = v => Math.abs(v * 100).toLocaleString(loc, {maximumFractionDigits: 0}) + ' %', pc = v => (v > 0 ? '−' : '+') + Math.abs(v * 100).toLocaleString(loc, {maximumFractionDigits: v >= 0.1 || v <= -0.1 ? 0 : 1}) + ' %';
  // who stands on the court together: the lineups from the start through every sub (with the libero); a player's mates are
  // everyone of the lineups he is part of, a bond is active when all its members are in one of them
  const Ls = I.lines.map(l => [...new Set([...l, I.li])].filter(i => CH(i)));
  const mates = id => [...new Set(Ls.filter(l => l.includes(id)).flat())].filter(i => i !== id), together = ids => Ls.some(l => ids.every(i => l.includes(i)));
  // like HFH.applyBonds (support.js): a bond starts at kick-off or later as soon as its members stand on the court together; the
  // bonds in HFH.START_ONLY_BONDS (Winter Sports) only when all of them start; New Iron Wall (1183) needs Koganegawa and one more
  const meets = (b, l) => b.id === 1183 ? l.includes(5402) && b.chars.filter(c => l.includes(+c)).length >= 2 : b.chars.every(c => l.includes(+c));
  const startOnly = HFH.START_ONLY_BONDS || [];
  const bonds = (HFH.DATA.bonds || []).filter(b => (b.chars || []).length > 1 && (startOnly.includes(b.id) ? meets(b, Ls[0]) : Ls.some(l => meets(b, l))));
  const subFor = id => I.subs.filter(s => s.out === id).map(s => s.in);
  const gives = {}, gets = {};
  for (const r of RULES) {
    if (!all.includes(r.id)) continue; const onB = I.bench.includes(r.id);
    if (r.bench === true ? !onB : r.bench === 'any' ? false : onB) continue;
    const sl = slotsOf(r.id, I.cfg[r.id]); if (!r.sl.some(s => sl.has(s))) continue;
    const to = r.to ? r.to({id: r.id, o: mates(r.id), line: [...I.lines].reverse().find(l => l.includes(r.id)) || I.start, subFor}) : null;
    if (r.need && !(to && to.length)) continue;
    // nobody reached (an entry with need: false): its last sentence, the one with the names, drops out
    const txt = to && !to.length ? r.t[d].replace(/[^.]*\{N\}[^.]*\.\s*$/, '').trim() : r.t[d].split('{N}').join(to ? list(to, de) : '');
    (gives[r.id] = gives[r.id] || []).push(txt);
    for (const i of to || []) if (i !== r.id) { if (r.rev) (gets[r.id] = gets[r.id] || new Set()).add(i); else (gets[i] = gets[i] || new Set()).add(r.id); }
  }
  const pairs = {}; for (const p of PAIRS) if (together([p[0], p[1], ...(p[4] || [])])) for (const [a, b] of [[p[0], p[1]], [p[1], p[0]]]) (pairs[a] = pairs[a] || []).push([b, p[2 + d]]);
  // the measurement: loss of one player, of two, and how they hang together
  const W = M && M.W, loss = id => W && M.solo[id] != null ? 1 - M.solo[id] / W : 0;
  const good = W ? (M.pair || []).map(([a, b, s]) => { const ra = Math.max(0.01, 1 - loss(a)), rb = Math.max(0.01, 1 - loss(b)), rab = Math.max(0.01, s / W); return {a, b, i: Math.log(rab / (ra * rb)), lab: 1 - s / W}; })
    .filter(x => Math.abs(x.i) >= 0.05).sort((x, y) => Math.abs(y.i) - Math.abs(x.i)) : [];
  // what stays after a sub (HFH.fitSubs), with the simulator's own team when the page passes it (opt.simTeam, opt.cc)
  let SB = {}; try { SB = I.subs.length && HFH.Sim ? HFH.fitSubs(opt && opt.simTeam || team, opt && opt.cc) : {}; } catch (e) { SB = {}; }
  const courtN = Math.max(1, ...I.lines.map(l => l.filter(i => CH(i)).length + (I.li ? 1 : 0))) - 2;
  const subHtml = id => { const x = SB[id]; if (!x) return '';
    const st = subLines(x.stays, de, loc, courtN), en = subLines(x.ends, de, loc, courtN), cd = x.cds.map(c => L.cdx(short(c.q), c.name, c.without, c.with));
    const li = st.map(t2 => `<li class="cf-st">${esc(t2)}</li>`), le = [...en, ...cd].map(t2 => `<li class="cf-en">${esc(t2)}</li>`);
    return `<div class="cf-h">${esc(L.after(x.r, short(x.inn)))}</div>${li.length ? `<p class="cf-sl st">${L.stays}</p><ul class="cf-sul">${li.join('')}</ul>` : `<p class="cf-only">${L.nothing}</p>`}${le.length ? `<p class="cf-sl en">${L.ends}</p><ul class="cf-sul">${le.join('')}</ul>` : ''}`; };
  const bondAfter = b => b.chars.map(Number).filter(c => SB[c]).map(c => { const x = SB[c], f = it => it.bond === b.name, cut = t2 => t2.replace(/^Bond [„“][^“”]*[“”]: /, '');
    const st = subLines(x.stays.filter(f), de, loc, courtN).map(cut), en = subLines(x.ends.filter(f), de, loc, courtN).map(cut);
    return `<br><small class="cf-ba"><b>${esc(L.bondAfter(short(c)))}</b> ${st.length ? `${esc(L.stays)}: ${esc(st.join('; '))}` : esc(L.bondNone)}${en.length ? ` · ${esc(L.ends)}: ${esc(en.join('; '))}` : ''}</small>`; }).join('');
  const player = id => {
    const p = CH(id), sIn = I.subs.find(s => s.in === id), sOut = I.subs.find(s => s.out === id);
    const role = id === I.li ? L.li : I.bench.includes(id) ? L.bench : sIn ? `${p.pos} · ${L.in(sIn.r, short(sIn.out))}` : sOut ? `${p.pos} · ${L.out(sOut.r, short(sOut.in))}` : p.pos;
    const sl = W && loss(id) >= 0.01 ? `<span class="cf-num">${esc(L.solo(pc(loss(id))))}</span>` : '';
    const mine = good.filter(x => x.a === id || x.b === id).slice(0, 3).map(x => { const o = short(x.a === id ? x.b : x.a); return `<li class="cf-m">${esc(x.i < 0 ? L.pcover(o, pa(x.lab)) : L.pboost(o, pa(x.lab)))}</li>`; }).join('');
    const g = (gives[id] || []).map(s => `<li>${esc(s)}</li>`).join('');
    const pr = (pairs[id] || []).map(x => `<li><b>${esc(short(x[0]))}:</b> ${esc(x[1])}</li>`).join('');
    const from = [...(gets[id] || [])];
    const bd = bonds.filter(b => b.chars.map(Number).includes(id)).map(b => `<span class="cf-bt">${esc(b.name)}</span>`).join('');
    const body = `${g ? `<div class="cf-h">${L.gives}</div><ul>${g}</ul>` : ''}${pr || mine ? `<div class="cf-h">${L.pair}</div><ul>${pr}${mine}</ul>` : ''}${from.length ? `<div class="cf-h">${L.gets}</div><p class="cf-from">${from.map(i => `<span class="cf-ch">${esc(short(i))}</span>`).join('')}</p>` : ''}${opt && opt.mem ? opt.mem(id) : ''}${subHtml(id)}`;
    const face = (opt && opt.face) ? opt.face(id) : '';
    return `<div class="cf-p">${face}<div class="cf-b"><div class="cf-nm"><b>${esc(p.name)}</b><small>${esc(role)}</small>${bd}${sl}</div>${body || `<p class="cf-only">${hasRule.has(id) ? L.only : L.none}</p>`}</div></div>`;
  };
  const benchShown = I.bench.filter(i => gives[i] || (W && loss(i) >= 0.01) || (opt && opt.mem && opt.mem(i)));
  const meas = M && M.run ? `<div class="cf-sec"><h4>${L.top}</h4>${M.run}</div>`
    : W ? `<div class="cf-sec"><h4>${L.top}</h4>${good.length ? `<ol class="cf-top">${good.slice(0, 5).map(x => `<li><b>${esc(short(x.a))}</b> + <b>${esc(short(x.b))}</b> <span class="cf-num">${esc((x.i < 0 ? L.cover : L.boost)(pc(x.lab), pc(loss(x.a)), pc(loss(x.b))))}</span></li>`).join('')}</ol>` : `<p>${L.small}</p>`}<p class="cf-f">${L.topF}</p></div>` : '';
  return `<h3 id="cfT">${L.h}</h3><p class="why-sub">${esc(I.start.filter(i => CH(i)).map(short).join(' · '))}${I.li ? ` · ${esc(L.li)} ${esc(short(I.li))}` : ''}</p>
    <div class="cf-sec"><h4>${L.bonds}</h4>${bonds.length ? `<ul class="cf-bl">${bonds.map(b => `<li><b>${esc(b.name)}</b> <small>${esc(list(b.chars.map(Number), de))}</small><br>${esc(bondText(b, de))}${bondAfter(b)}</li>`).join('')}</ul>` : `<p>${L.noBonds}</p>`}</div>
    ${meas}
    <div class="cf-l">${I.court.map(player).join('')}${benchShown.map(player).join('')}</div>
    <p class="why-foot">${esc(L.foot(W ? M.n : 0))}${Object.keys(SB).length ? ' ' + esc(L.subF) : ''}${opt && opt.memFoot ? ' ' + esc(opt.memFoot) : ''}</p>`;
};
// the look of the sub part (own style, so the page template stays as it is)
try { if (typeof document !== 'undefined' && !document.getElementById('cfSubCss')) { const st = document.createElement('style'); st.id = 'cfSubCss';
  st.textContent = '.cf-sl{margin:4px 0 1px!important;font-size:12px;font-weight:600}.cf-sl.st{color:#8fe3b0}.cf-sl.en{color:#ff9a8a}.cf-b ul.cf-sul{gap:2px}.cf-sul li{font-size:13px}.cf-ba{display:block;margin-top:3px;color:#b9b4c9;line-height:1.4}.cf-ba b{color:#ece9f6}';
  (document.head || document.documentElement).appendChild(st); } } catch (e) { /* no DOM */ }
HFH.FIT_T = T;
HFH.FIT_RULES = RULES; HFH.FIT_PAIRS = PAIRS; HFH.FIT_BONDS = BONDS;
})(typeof window !== 'undefined' ? window : globalThis);

//~X_FIT.0
HFH.X_FIT = 1;
