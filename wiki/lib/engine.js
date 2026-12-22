// ---- engine.js
/* HFH Simulator – match engine (Club Contest mode).
 * Approximation of HAIKYU!! FLY HIGH rules based on skill texts, the TapTap damage formula
 * and Club Contest rules described by the player. No DOM access here.
 */
(function (root) {
'use strict';
const HFH = root.HFH = root.HFH || {};

// ---------------------------------------------------------------- utils
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
HFH.util = {mulberry32, clamp};

const STATS = ['Serve', 'Block', 'Set', 'Quick', 'Power', 'Save', 'Receive'];
const SEC = ['Awareness', 'Reflex', 'Strength', 'Spirit', 'AtkTech', 'DefTech'];
const DATA_STAT = {Serve: 'Serve', Block: 'Block', Set: 'Set', 'Quick Attack': 'Quick', 'Power Attack': 'Power', Save: 'Save', Receive: 'Receive'};
const FRONT = [2, 3, 4], BACK = [1, 5, 6];
const DIAG = {1: 4, 4: 1, 2: 5, 5: 2, 3: 6, 6: 3};
// groups a buff stat can address
const GROUP = {
  Basic: STATS, PowerQuick: ['Power', 'Quick'], Offense: ['Power', 'Quick', 'Set', 'Serve'],
  BlockPowerQuick: ['Block', 'Power', 'Quick'], BlockQuick: ['Block', 'Quick']
};
const OFFENSIVE = {serve: true, set: true, spike: true, dump: true};
// the groups a stat belongs to (Power: atk, all ...), looked up once per stat
const GROUPS_OF = new Map();
const groupsOf = (stat) => { let g = GROUPS_OF.get(stat); if (!g) GROUPS_OF.set(stat, g = Object.keys(GROUP).filter(k => k !== stat && GROUP[k].includes(stat))); return g; };
// the auras that touch a stat, in the order they were registered (auras are only ever added). Kept per match and stat: modsFor
// runs for every stat read, and going through all auras each time was a large part of a match's computing time
const aurasOf = (sim, stat, groups) => {
  let c = sim._auraIdx; if (!c || c.n !== sim.auras.length) c = sim._auraIdx = {n: sim.auras.length, by: new Map()};
  let l = c.by.get(stat); if (!l) c.by.set(stat, l = sim.auras.filter(a => a.stat === stat || groups.includes(a.stat)));
  return l;
};
HFH.C = {STATS, SEC, FRONT, BACK, DIAG, GROUP};
HFH.COUNTERS = {receive: 'quick', quick: 'block', block: 'power', power: 'receive'};

// Calibrated with the CC video (01.11.2026, SpecTr after the four substitutions, Ukai bonus on Korai, quick play,
// opponent Karasuno, difficulty 10): 10 points and 139.2 Mio. at 0:28 on the clock. HFH.CALIB marks rules saved with
// these values; older saved rules get them on load (ui.js).
// CALIB 16 (11.11.2026, version 4.63.125): the clock. Touch 1.0 -> 1.05 s, Ult extra 0.6 -> 0.2 s, pause after a point 9 -> 12 s
//   +- 2 s (the game: 10 to 14 s). Rallies per match of the test teams 11 to 14 -> 10 to 12 (the game: 9 to 12; Video2 with the
//   SpecTr line-up 10th point at 0:23, the simulator 11.0 rallies); before, teams with few Ultimates played up to 14.
// CALIB 3 (01.11.2026, version 4.34): stamina all 0.5 -> 1. The six stamina bars of the same video, read every 4 s:
// players away from the ball lost about 0.8 per second on the clock during rallies (the simulator plays 0.79 touches per
// second, both sides), the match average of all readings was 44 (simulator before: 79, now 51), at 0:33 Korai 16,
// Kuroo 28, Hirugami 34, Oikawa 0, Sugawara 11, Koganegawa 42 (before: 76/95/80/92/64/113, now 36/33/16/30/10/64).
// CALIB 4 (01.11.2026, version 4.35): blocks. Each block of the same video showed one number with one crit mark, and
// only the leading blocker's block was counted (wrong, see CALIB 5).
// CALIB 5 (01.11.2026, version 4.36): blocks, rally structure and stamina, same video.
// - "Choose Blocker" shows each candidate's Block value and "Ultimate" or "Block"; the chosen one gets "Casting Ultimate"
//   or "Casting Block". From rally 2 on Kuroo (Fireworks Festival) led all 14 blocks, 5 of them with his Ult (4.35 had taken
//   his "Casting Block" for the Ult). The numbers fit blockScore 'pool': every blocker blocks with the leader's skill %, on
//   the leader's crit with his own Spirit, with his own DEF Technique; extra power only for the leader. Replica with Kuroo
//   leading as in the video (median, sim/video): Ult with crit 1.01, Ult without 0.80, normal block with crit 1.00, without 1.01;
//   the leader alone ('lead', 4.35) 0.66/0.35/0.59/0.45, every blocker's own block ('sum') 0.82/1.26/1.36/4.38.
// - Rally structure: 4 of 18 opponent possessions in rallies 2-10 came back without "Choose Blocker" (pOppFreeBall 0.05
//   -> 0.2); pSpikePoint 0.36 -> 0.45 gives Korai's 1.56 spikes per rally and the 10th point at 0:28. Replica: 16.1 blocks
//   by the 10th point (video 16), 9.4 % of the score (video 9.4 %).
// - Stamina, from the bars and the "Stamina -X" popups at the portraits: a block is one ball contact, all six bars lose 1,
//   the leader -2 in total, with a real Ult -7 (Kuroo, Hirugami; also Korai's spike Ult and Oikawa's set Ult), the others
//   who jump with him nothing extra. A normal set -2, serve and receive -3, Sugawara's Confirmed Signal -22. After every
//   spike of ours all bars lose 1 more (the opponent's block). Not modeled: Tanaka's spikes cost our leading blocker and our
//   receiver 5 (Burning Passion). Replica mean of 20 readings 55 (video 44).
// - One of the 16 blocks had only two name tags: as tested in the game, a player can be too far from the net (6 %).
// CALIB 6 (02.11.2026, version 4.37): stamina costs from the list from the game. The player at the ball pays by what he does: a real
//   Ultimate (spike, set, block, receive ...) 7, a serve with a skill (Korai's Jump Serve) 3, a set or receive with a skill
//   (no Ult) 3, a block or spike with a skill 2, an action without a skill 0; on top of that every action of either team
//   costs everybody on court 1, the player at the ball too. Save and setter dump are not on the list: like receive and spike.
//   Up to 4.36 the portrait popups were read as the actor's total (with the 1) and every action cost its type's amount,
//   with or without a skill.
// CALIB 7 (02.11.2026, version 4.37.1): test: the 1 every action costs is included in the list's numbers. They are the
//   total of the player at the ball (an Ult 7, an action without a skill 0); everybody else on court loses 1
//   (stamina.actorTotal). 4.37 had charged the player at the ball the 1 on top.
// CALIB 8 (02.11.2026, version 4.39): test: the Block of the players who only jump along does not count, the block's
//   number is the leader's block alone (blockScore 'lead'). Replica of the video: Kuroo's blocks reach only about half of
//   the video's numbers (Ult with crit 1306k/1992k, without 108k/307k, normal block with crit 315k/533k, without 39k/87k),
//   blocks 6.2 % of the score by the 10th point (video 9.3 %), the score 140.7M (video 139.2M). What else makes the
//   leader's block about twice as big in the game is open. 4.36 to 4.38 counted every blocker with the leader's skill %
//   ('pool'), which hit the video's numbers.
// CALIB 9 (02.11.2026, version 4.41): rally structure from a friend's CC run (video 02.11.2026, 10:1, 265.2M) and the tester's
//   video again. In every rally the AI returned our first spike (9 of 9 rallies from the 3rd on, the test video 9 of 9) and our
//   second spike scored (8 of 8, the test video 5 of 5); a rally never had a third spike. the 14 spikes are exactly 5 rallies
//   with two spikes plus 4 rallies ended by a block after the first one. firstSpikeReceived 'rally' and pSpikePoint 1 replace
//   'first spike of the match' and 45 %. Blocks at the opponent's 1st attack of a rally: 0 of 10 direct points (blockKill1 0
//   confirmed), at the 2nd attack 1 of 9 (the test video 4 of 9; blockKill stays fitted to the team).
// CALIB 10 (03.11.2026, version 4.47): stamina from the test video Video2 (five CC runs against Aoba Johsai), the six numbers read
//   frame by frame in runs 3-5 and the buff window at the end of run 2.
// - Confirmed: every action of either team costs everybody on court 1; at the ball a real Ult 7, Korai's Versatile 3, a block
//   with a skill 2, Sugawara's Confirmed Signal 22 (his R2 gives 5 back). Between rallies Sugawara's S3 15 (4 rounds) and
//   Kunimi's R2 8 for the court, the scorer 10 (Sugawara R2) and 13 more for a WS spike point (coach).
// - New: "Fatigue - Low Stamina: Basic stats reduced by 20 %" at 17, 21 and 26 stamina, not at 31; "Exhausted - Very low
//   Stamina: Basic stats reduced by 50 %" at 8 (Kuroo, Sugawara), not at 17: stamina.low 20 -> 30, new stamina.exh 10
//   (before: -50 % only at 0).
// - New: Kyotani (Aoba Johsai) "reduces the Stamina of the opponent's blocking and receiving players by 10" with his Ult
//   spike: popups "Stamina -10" at our leading blocker and our receiver, about 3 times a match (oppDrain).
// - Sugawara's S3 (stamina halved, Basic Stats per 6 lost, 4 rounds of 15) also hits the bench (kits_core2.js).
// CALIB 11 (05.11.2026, version 4.56): Team Morale Awakening at 120 instead of 100 (seen in the game); morale per touch, skill and point
//   x 1.2 so that the video of 01.11.2026 keeps its three awakenings (saved rules with the old 2 / 3 / 8 get the new values).
//   With two players of the libero's role at the back the libero takes the one with the lower Receive (seen in the game; before: position 5).
// CALIB 12 (05.11.2026, version 4.60): the AI returns our spikes until it has attacked twice in the rally (firstSpikeReceived
//   'opp2'): after our serve that is the first spike as before, after its own serve the first two, the third scores (the rally
//   after the point given away: the friend's video of 02.11.2026 has 3 of Korai's spikes and Tanaka's in rallies 1 and 2, the
//   tester describes it the same way). Giving the first point away: 0, 1 or 2 own spikes in rally 1, at random. Memories
//   only work while their wearer is on the court (memBench off; the tester: none works from the bench unless he says so).
// CALIB 26 (17.11.2026, version 4.63.197): stamina as on the server (71 counted sets of Oikawa in 7 CC captures, buffs in
//   FrameData.propertyData): every contact of either team costs everybody on court 1 (the player at the ball too), a real Ult
//   5 more (buff -100002), a normal skill 1 more, no skill nothing more -> on the ball ult 6, every skill 2, none 1 (actorTotal).
//   A skill is only used with stamina >= its remainEnergy before the contact (game files: real Ults 5, normal skills 1):
//   all 63 Ults of Oikawa at >= 5, his 7 late sets without skill at 0-1 (stamina.ultMin / skillMin).
HFH.CALIB = 31;
HFH.calibCC = () => ({
  time: {touch: 1.05, skill: 0.3, ult: 0.2, rallyBreak: 12, breakSpread: 2, start: 6},
  finishLastRally: true, blockTimeOnce: true, pSpikePoint: 1, firstSpikeReceived: 'prob', memBench: false,
  blockHit1: 0.95, blockHit2: 0.95, blockKill: 0.24, blockKill1: 0.074, blockKillCrit: 1, blockBack: 0, blockBack1: 0.227, blockStreak: false, pOppFreeBall: 0.1,
  pSpikeScore: {first: 0.04, later: 1, opp2: 0.92}, pOppCrit: 0.05,
  fgAll: true, kuS3Turns: 1, oiR2: 'nc', suR4eLoss: true,
  lateFlat: true, critAdd: false, critMult: 2, kAll: true, freeNoReceive: true, spikeSkillFirst: true, kuS3Pre: true, koR4Ult: true, korS3Round: true, blockers: [0, 0.06, 0.94], blockScore: 'lead', blockFollowTouch: false, oppBlockTouch: true,
  oppDrain: {p: 0.16, n: 10, crit: 5},
  stamina: {max: 120, all: 1, extra: 2, basic: 1, byType: {spike: 2, dump: 2, set: 2, serve: 2, receive: 2, block: 2, save: 2}, ult: 6, ultMin: 5, skillMin: 1, actorTotal: true, countOpp: true, low: 25, lowPct: 20, exh: 7, zeroPct: 50, sticky: false}
});
HFH.defaultCC = () => ({
  calib: HFH.CALIB,
  duration: 300,              // seconds of match clock (JP guide: 5 minutes)
  // time per touch, extra per skill and Ultimate, pause after a point, clock before the first serve (video: about 27 s per point)
  time: {touch: 1.05, skill: 0.3, ult: 0.2, rallyBreak: 12, breakSpread: 2, start: 6},
  earlyFinish: 3,             // the match ends at once when the opponent leads by this many points (game files: stage EarlyFinish 3,
                              // associationconstant BossMatchEarlyFinish 3; Club Contest rule text), 0 = off (4.63.98)
  finishLastRally: true,      // the clock is only checked when a rally ends: a started rally is played out (seen in the game)
  blockTimeOnce: true,        // a 2- or 3-man block costs the touch time once (one jump), not once per blocker
  firstSpikeReceived: 'prob', // 4.63.188: our spike scores by chance as in 6 recorded CC matches (1st spike of a rally 30 %, a later one 100 %, after 2 real opponent attacks 92 %). Before: the AI returns our spikes until it has attacked twice in the rally ('opp2', 4.60: after our
                              // serve the first spike, both videos 18 of 18; after its serve the first two); 'rally': the first
                              // spike of every rally (4.41 to 4.59), 'match': only the first spike of the match (up to 4.40), 'off': never
  memBench: false,            // memories also work from the bench (off: only while their wearer is on the court, 4.60)
  pSpikePoint: 1,             // our later spikes of a rally score (both videos: 13 of 13 second spikes; with 'match' up to 4.40
                              // 0.45: 5 of 14 of Korai's spikes, 1.56 spikes per rally)
  pKillBlock: 0.15,           // old block model (only without blockHit1/blockHit2/blockKill): our block ends the rally
  pBlockTouch: 0.5,           // old block model: otherwise the block touches the ball
  blockHit1: 0.95,            // chance our block gets the ball at the 1st opponent attack of a rally (null = from pKillBlock/pBlockTouch)
  blockHit2: 0.95,            // same from the 2nd opponent attack of a rally on
  blockKill: 0.24,            // share of blocked balls that end the rally from the 2nd opponent attack on (4.63.199 server: 11 of 48 = 23 % of blocks;
                              // 0.47 before, video: 4 of 8)
  blockKill1: 0.074,          // the same for the 1st opponent attack of a rally (4.63.199 server: 5 of 70 = 7 %; 0 before, video: 0 of 9; null = blockKill)
  blockStreak: false,         // if the 1st block of a rally gets the ball, the 2nd one does too
  blockKillCrit: 1,           // a critical block raises the share of direct points by this factor (1 = no effect)
  blockBack: 0,               // share of the other blocked balls that go back over the net (the opponent receives and attacks again),
                              // from the 2nd opponent attack on (4.63.199 server: 0 of 48; 0.06 before)
  blockBack1: 0.227,          // the same at the 1st opponent attack of a rally (4.63.199 server: 14 of 70 = 20 % of blocks; null = blockBack)
  pSpikeScore: {first: 0.04, later: 1, opp2: 0.92}, // rule firstSpikeReceived 'prob': our spike scores (4.63.199 server, 111 spikes in 6 matches:
                              // 1st spike of a rally while the opponent attacked at most once 2 of 57 (0.30 before), a later one 14 of 14,
                              // after 2 real opponent attacks 37 of 40)
  pOppFreeBall: 0.1,          // 4.63.195 PROVISIONAL (0.2 before): fitted to 6 one-sided server matches (normal blocks of Kuroo/Hirugami); check against matches with lost points
                              // a bad opponent receive sends the ball straight back over the net: no attack, no block
                              // (video: 4 of 18 opponent possessions in rallies 2-10 came back without "Choose Blocker"; 0.05 until 4.35)
  pReceiveBad: 0.06,          // non-critical receive ends BAD
  pConcedeOnBad: 0.5,         // BAD receive without a save loses the point
  pOppCrit: 0.05,             // opponent spike is critical (4.63.199 server: 6 of 118 opponent spikes; 0.3 before)
  pOppPerfectReceive: 0.3,    // opponent serve receive is PERFECT
  pOppQuick: 0.4,             // share of opponent quick spikes
  blockers: [0, 0.06, 0.94],  // chance for 1/2/3 blockers (video 01.11.2026: three name tags in 15 of 16 blocks, two once)
  blockScore: 'lead',         // multi-player block: 'lead' = the leader's block alone (the game, test 02.11.2026: the others'
                              // Block does not count), 'pool' = the leader's skill % on the Block of all blockers (4.36 to
                              // 4.38, fitted to the video 01.11.2026), 'sum' = every blocker's own block (up to 4.34)
  blockFollowTouch: false,    // the others are no ball contacts: in the video a block cost all six bars 1, the leader 1 more
  oppBlockTouch: true,        // after every attack of ours the opponent's block touches the ball: all bars lose 1 more
  counter: true,
  counterPct: [15, 20, 25],   // counter bonus at 4/5/6 tags (Receive 5/6/7), game text 30.10.2026
  counterAll: true,           // the bonus applies to the action power of all own actions
  oppSpecialty: 'receive',    // opponent lineup specialty ('always' = assume we always counter)
  // mode (4.64, 13.11.2026): 'cc' Club Contest, 'st' Specialty Trial. The Specialty Trial of the week is named after the
  // recommended lineup specialty (stTrial, e.g. "Block"); the opponent has the specialty it counters (Block -> Power). Its weekly
  // buff (game text): when our lineup specialty counters the opponent's, all actions +stWeekly.all % of the action's stat, the
  // trial's own action (Block: blocks) +stWeekly.extra % more. Only Auto x1 there: the times are fitted to x1.2, so x1.2 / speed.
  mode: 'cc',
  stTrial: 'block',
  stWeekly: {all: 30, extra: 60},
  speed: 1.2,                 // Auto speed the times are fitted to (CC videos: x1.2); the Specialty Trial has only x1
  lateFlat: true,             // fixed values from skills and other match effects come after the percentages (game's Stats Info)
  critAdd: false,             // old crit model: x(1 + critBase + Strength); false: x critMult x (1 + Strength)
  critBase: 0.5,              // critical play (old model): x(1 + critBase + Strength)
  critMult: 2,                // critical play: x critMult x (1 + Strength), Spirit for receive, block and save (video 01.11.2026)
  freeNoReceive: true,        // 4.63.186: a free ball from the opponent is set straight away, nobody of ours receives it (CC captures 17.11.2026)
  spikeSkillFirst: true,      // 4.63.186: auto attacker: a ready spike Ult first, then a player with a ready spike skill, then the highest attack value
  kAll: true,                 // 4.63.184: server formula (CC capture 17.11.2026): crit = 1.5 + Strength/Spirit, then every action x2 (k = 2 for receive and block, counted twice for serve, set and attack), with or without crit; off: x critMult x (1 + Strength) on a crit only
  critPlainBlock: false,      // 4.63.183: off (server formula in the CC capture of 17.11.2026: a crit block without skill has the same crit factor as a skill block). A crit block without skill: x (1 + critMult x Spirit) (multiblock videos 03.11.2026; false: as skills, up to 4.54)
  // 4.63.164: off. Three blocks with the leader's Stats Info read right before them (Specialty Trial, 14./15.11.2026) never
  // came to x2 or x3 of the leader's own block: Hirugami's critical [UNASSAILABLE WALL] 377,854 = x1.00, his critical block
  // without skill 349,920 = x0.96 to x1.08 (Kuroo not selectable), Kuroo's [DISGUSTING BLOCK] 175,480 (score 17,198,625 -> 17,374,105; first misread
  // as 1,754,8xx) = x1.06 of his block without crit, Hirugami selectable next to him. No share of the partners in any of them. true: once per blocker (4.55 to 4.63.163, videos 03.11.2026)
  blockPerBlocker: false,
  kuS3Spirit: true, kuS3Turns: 1, // 4.63.195: 1 (server: Kuroo's S3 buff is taken off at the end of a rally and set again at his touch, kuS3Pre; with 2 his Reflex stayed over 200 % at the next round start and Koganegawa S3 gave him DEF Technique the server does not show). Before: 4.63.183: on, and the S3 Reflex/Spirit lasts 2 scoring turns (server formula, CC capture 17.11.2026: Kuroo's crit factor always held his S3 Spirit from the touch before, also from the previous rally). Kuroo FF S3: the Spirit from his last touch counts for the crit of his own next touch (false: not, as in
                              // the multiblock videos 03.11.2026; true: up to 4.54)
  kuS3Pre: true,              // 4.63.187: Kuroo FF S3 Reflex/Spirit is set when he touches the ball and counts for that touch (CC capture 17.11.2026: Spirit +100 % at every block, also the first of a rally)
  fgAll: true,                // 4.63.195: Forceful Guard (4-set): after a critical receive/block the +20 % goes to his next action with or without skill (server: normal blocks of Kuroo and Hirugami M 1.65 / 1.80 = exactly +0.20); false: next skill only
  oiR2: 'nc',                 // 4.63.195: Oikawa ScF R2 cuts Synchronized Pass at most once per net crossing ('act': every critical action of a teammate, 37 crossings per match; server: 9.5 Ults instead of 11.5)
  suR4eLoss: true,            // 4.63.195 PROVISIONAL: Sugawara AS R4 extra DEF Technique for a short rally only on a lost point (server: none on 41 blocks, but all reference matches were won 11:0 to 13:0)
  korS3Round: true,           // 4.63.187: Korai WS S3 Strength/Spirit is checked at the end of a rally and holds for the next one; an active one runs out instead (every other rally, CC capture 17.11.2026)
  kiS4Before: true,           // 4.63.217: Kita FF S4 removes debuffs and gives its buffs before his own receive (JP captures 19.11.2026, 4 of 4); false: after it, up to 4.63.216
  dfS1Touch: true,            // 4.63.224: Daichi SP S1 gives its own Basic +x % per Fly on every touch next to S3 (JP captures 19.11.2026); false: only S3, up to 4.63.223
  dfHeal6: true,              // 4.63.224: Daichi SP S3 stamina on your point only from 6 Fly (JP captures 19.11.2026); false: with any Fly, up to 4.63.223
  bokutoAlwaysAwake: false,   // 4.63.232: Bokuto ScF does not start awake; his side awakens in rally 1 at 120 morale and stays awake (JP captures 19.11.2026, 16 matches); true: awake from kick-off, up to 4.63.231
  leAceNeedsLev: true,        // 4.63.236: [Scoring Ace] of Lev TE works only while Lev is on the court: once he is subbed out the holder loses the +500 Basic Stats and the R2/R4 ace bonuses from the next rally (JP capture 22.11.2026, lev2211); false: the holder keeps them, up to 4.63.234
  leSelfAce: true,            // 4.63.232: Lev TE copies 50 % of his own stats while he holds [Scoring Ace] himself (JP captures 19.11.2026); false: 0, up to 4.63.231
  kmS1Cap: true,              // 4.63.232: Kenma TE S1 Set/Receive counts at most 20 [Maintain] stacks, +20 % (JP captures 19.11.2026); false: 25 %, up to 4.63.231
  fuR2Keep: true,             // 4.63.220: Futakuchi AS R2/R4 stacks stay after he is subbed out (JP capture 19.11.2026); false: they end, up to 4.63.219
  kfS1One: true,              // 4.63.293: Kuroo (School Flag) S1 gives [MAINTAIN] to himself and ONE random teammate on the court each rally (game data target 34, JP captures ch1911/runs4: always two holders); S3 and the bond read his stack count; false: every player of the side, up to 4.63.292
  kfR4AfterSub: true,         // 4.63.236: Kuroo (School Flag) R4 (Strength/Spirit for the side) goes on after he was subbed out, once he has stood on the court (screenshot of a JP match with both buffs up and Kuroo off the court, 22.11.2026; no capture yet); false: only while he is on the court, 4.36.3 to 4.63.235
  aoR2Set: true,             // 4.63.239: the R2 buffs of 2 net crossings (next spike +50 %, sure crit) a teammate holds when Aone (After-School) is subbed out stay for the set, for every spike (a player's CC match: "2 Net Crossings" becomes "1 Set(s)" from the round after the sub; no capture); false: used up by the next spike, up to 4.63.238
  aoS1Bench: true,           // 4.63.239: Aone (After-School) S1 (+Block for players with a block skill) stays after he was subbed out, once he has stood on the court (screenshot of the buff list after his sub, 23.11.2026); false: only while he is on the court, up to 4.63.238
  aoR24Bench: true,          // 4.63.238: Aone (After-School) R2 (sure crit) and R4 (new AtkTech/DefTech stacks, Block bonus per turn) go on after he was subbed out, once he has stood on the court (the user, 23.11.2026); false: only while he is on the court, up to 4.63.237
  fuS3Bench: true,            // 4.63.207: Futakuchi AS S3 spike bonus (Ultra Spike on cooldown) goes on from the bench, his cooldowns stand still there (CC captures 18.11.2026)
  koR4Ult: true,              // 4.63.187: on (CC capture 17.11.2026: Koganegawa's +45 % Strength/Spirit are active at every Ult of Kuroo and Korai). Koganegawa SpF R4 Strength/Spirit count for the Ultimate that triggers them (false: not, as in the
                              // videos 03.11.2026; true: up to 4.54)
  korS1Won: false,            // Korai WS S1 stacks stay after a won rally (false: they go, Kuroo-Blocks video 03.11.2026; true: up to 4.54)
  aoneMemLead: false,         // Aone BB's memory gives its multi-block bonuses also when its holder leads (false: not; true: up to 4.54)
  amS4This: false,            // Atsumu WB S4: the PGS itself is critical (false: his next set, 4.63.124; true: up to 4.63.123)
  amR2Skills: true,           // 4.63.228: Atsumu WB R2 counts every active Set skill, not only Set Ultimates (JP capture 19.11.2026); false: only Ultimates
  amR2Others: false,          // Atsumu WB R2: only other players' Set Ultimates count (false: his own PGS counts too)
  amS3First: true,           // 4.63.219: Atsumu WB S3's ATK/DEF Technique comes before S4's ATK Technique check (JP captures 19.11.2026); false: after it, up to 4.63.218
  amR2Once: false,            // Atsumu WB R2: the Set bonus goes to the next PGS only (false: it adds up for the match)
  osS1MemAw: false,           // Osamu WB S1: the Awareness of his memory is converted too (false: not)
  hwCdCut: true,              // Hirugami WS S1's cooldown cut reaches Koganegawa SpF's High Wall (4.63.198, server: High Wall ready from net
                              // crossing 7, then every 8 crossings = 12 - 4, at the first block Ult of a teammate; 71 of 72 block Ults fit.
                              // false: not, 4.55 to 4.63.197)
  stackTimers: true,          // 4.63.201: buffs marked own (Sugawara AS R4) run out stack by stack, each after its own duration (server,
                              // 51025421 at Korai's Ult spikes always 1 stack); false: one timer for all stacks, restarted by every new one
  blockLeadNear: 10,          // no block Ult ready: the two highest Block values within 10 % -> one of them leads at random (4.63.200, server:
                              // Kuroo 19, Hirugami 13 times; normal blocks per match Kuroo 3.8 / Hirugami 3.2, before 4.5 / 2.3); 0 = the higher one
  blockUltRand: true,         // two or more players with a ready block Ult: the block leader is one of them at random (4.63.198, server: Hirugami
                              // 11, Kuroo 9 of 20 such blocks; false: the higher Block stat, up to 4.63.197)
  liberoBench: true,          // a player who goes out for the libero counts as a bench player: bench effects work, going out and coming back count as
                              // leaving and entering the court (05.11.2026; false: up to 4.56, he was only off the court)
  blockTagSkills: false,      // Korai's Versatile/Omni serve and receive count as block skills for Aone AS (in the game one skill with the Block tag):
                              // his Ult sends them into cooldown, their end of cooldown resets it. On from 4.63.144 to 4.63.149; off again from 4.63.150:
                              // in Wiz's test video (12.11.2026) Korai still received with Versatile Attacks right after Aone's Ult (5 of 5). Off: only the block part
  // Team Morale Awakening at 120 (seen in the game, 05.11.2026; up to 4.55 100). The morale per action is a fit: x 1.2 (up to 4.55 2 / 3 / 8)
  // keeps the three awakenings by 0:43 of the video of 01.11.2026 (replica 2.94 by the 10th point, with 2 / 3 / 8 only 2.22)
  awakening: {at: 120, gainTouch: 2.4, gainSkill: 3.6, gainPoint: 9.6, touches: 8, statPct: 20},
  // stamina (the list from the game, 02.11.2026): every action of either team costs the players on court `all`; the player at the
  // ball pays instead: `ult` for a real Ultimate, `byType` for an action with a (non-Ult) skill (else `extra`), `basic`
  // for an action without a skill, plus what the skill text adds (Sugawara's Confirmed Signal: "15 additional"). With
  // actorTotal (test: the 1 is included in his numbers) that is his whole loss, without it he pays `all` on top (4.37).
  // Korai's Versatile Attacks only count as Ults (R4): they cost like skills (Jump Serve 3, Receive 3, Block 2).
  // low/lowPct: "Fatigue" below `low`, exh/zeroPct: "Exhausted" below `exh` (Video2: Fatigue at 17-26, Exhausted at 8)
  // basic 1 (4.63.91, stamina video 07.11.2026 read frame by frame + the game files): every ball contact of either team costs
  // everybody on court 1, the player at the ball too; an action without a skill shows no popup but still costs him that 1
  // set 2 (4.63.95): a set with a normal skill costs 1 + 1 like block and spike (block video 03.11.2026: Koganegawa's Short Set
  // "Stamina -2"; video 01.11.2026 "a normal set -2"; game files: every normal skill 1); Ults 7, Confirmed Signal 7 + 15
  // 4.63.197 (server capture, propertyData): on the ball a real Ult 6 (1 + 5), every normal skill 2 (1 + 1), no skill 1;
  // ultMin / skillMin: a skill needs this stamina before the contact (remainEnergy: Ults 5, normal skills 1), else no skill
  stamina: {max: 120, all: 1, extra: 2, basic: 1, byType: {spike: 2, dump: 2, set: 2, serve: 2, receive: 2, block: 2, save: 2}, ult: 6, ultMin: 5, skillMin: 1, actorTotal: true, countOpp: true, low: 25, lowPct: 20, exh: 7, zeroPct: 50, sticky: false},
  // opponent spikes that cost our leading blocker and our receiver stamina: share p of the opponent's spikes, n stamina,
  // crit more on a critical spike. Aoba Johsai: Kyotani's Ult "Mad Dog's Fang" -10 (R2: +5 on a critical Power Spike),
  // Video2 about 3 a match. Karasuno: Tanaka's Burning Passion -5 on each of his power spikes. p 0 = off.
  oppDrain: {p: 0.16, n: 10, crit: 5},
  specialtyPct: {4: 0, 5: 0, 6: 0, 7: 0},
  skillsStartReady: true,
  coachPermanent: true,
  coachBasic: true,           // the coach's basic stats (30 + 12 per level) are added to every player in the match (in-game help)
  cdIsMax: true,              // "cooldown duration" changes alter the maximum cooldown
  cdEarlyReady: true,         // a cooldown cut to 0 or reset counts as finished ("finishes cooldown" effects fire; false: up to 4.52.1)
  benchBonds: false,
  bondsOnEntry: true,         // a bond also starts during the match once all its members stand on the court (friend's video 02.11.2026)
  bondsEndOnExit: true,       // a bond stops while one of its members is off the court (the test video 03.11.2026, School Festival)
  gallery: 10000,             // Player Gallery: the account's Collection Value (0 to 10000); its reward steps give flat basic stats by position (HFH.applyGallery, 4.63.101)
  training: true,             // training stats from the game files (HFH.TRAIN, 4.63.100); SP cards without data keep the estimate HFH.TRAINING
  maxSubs: 4,
  autoSwitchPct: 30,          // Auto-Wechsel (the game's Auto Switch): a player on the court is replaced below this share of his max stamina (%)
  rotateOnSideOut: true,      // the one rotation after a lost first point comes at the side-out (friend, 03.11.2026), not at once
  subBehindLiberoOtherRole: false, // a sub of another role than the libero's for the player behind him also stays behind (to 4.50)
  subBehindLibero: true,      // a player subbed in for the one the libero stands in for takes over the spot behind the libero
                              // and only comes on when the libero has to leave (front row or position 1; in the CC at most one
                              // rotation, so as good as never). the tester, 02.11.2026; up to 4.36.2 he came on at once.
  liberoSlotFirst: 'rec',     // two players of the libero's role at the back (5 and 6): he takes the one with the lower Receive ('rec', seen in the game,
                              // 05.11.2026) or the one on position '5' / '6' (up to 4.55: '5')
  qualityMult: {PERFECT: 1.2, NORMAL: 1, BAD: 0.8}, // serve timing (JP guide)
  dumps: true,                // setters use ready Setter-Dump skills (not when an attacker has a spike Ult ready)
  pointBonus: 100,            // score per own point (JP guide)
  rallyLimit: 400
});
// saved rules from before the calibration: take the calibrated values, keep the rest (opponent specialty, duration ...);
// later calibrations only replace values that were still the old defaults
HFH.blockScoreMode = cc => cc.blockScore || (cc.blockLeadOnly === false ? 'sum' : 'lead');
HFH.migrateCC = cc => {
  cc = Object.assign({}, cc || {});
  const v = +cc.calib || 0;
  if (v >= HFH.CALIB) return cc;
  const C = HFH.calibCC();
  if (v < 2) Object.assign(cc, C);
  else {
    if (v < 3 && cc.stamina && +cc.stamina.all === 0.5) cc.stamina = Object.assign({}, cc.stamina, {all: C.stamina.all});
    if (!cc.blockers || ['0.25,0.5,0.25', '0,0,1'].includes(String(cc.blockers))) cc.blockers = C.blockers.slice();
    // 4.35 counted the leader alone; it was a misreading of the video: 'lead' and the old default become 'pool'
    if (!cc.blockScore || (v < 5 && cc.blockScore === 'lead')) cc.blockScore = cc.blockLeadOnly === false ? 'sum' : C.blockScore;
    delete cc.blockLeadOnly;
    if (cc.blockFollowTouch == null || (v < 5 && cc.blockFollowTouch === true)) cc.blockFollowTouch = C.blockFollowTouch;
    if (cc.oppBlockTouch == null) cc.oppBlockTouch = C.oppBlockTouch;
    if (v < 5 && (cc.pOppFreeBall == null || +cc.pOppFreeBall === 0.05)) cc.pOppFreeBall = C.pOppFreeBall;
    if (v < 5 && (cc.pSpikePoint == null || +cc.pSpikePoint === 0.36)) cc.pSpikePoint = C.pSpikePoint;
    if (cc.stamina && cc.stamina.byType) {
      const bt = Object.assign({}, cc.stamina.byType);
      if (+bt.block === 2) bt.block = C.stamina.byType.block;
      if (v < 5 && +bt.set === 2) bt.set = C.stamina.byType.set;
      cc.stamina = Object.assign({}, cc.stamina, {byType: bt});
      if (cc.stamina.ult == null) cc.stamina.ult = C.stamina.ult;
    }
  }
  // 4.41: the first spike of every rally is returned, the second one scores (old defaults true / 45 % get the new ones)
  if (v < 9) {
    if (cc.firstSpikeReceived == null || cc.firstSpikeReceived === true) cc.firstSpikeReceived = C.firstSpikeReceived;
    if (cc.pSpikePoint == null || +cc.pSpikePoint === 0.45) cc.pSpikePoint = C.pSpikePoint;
    if (cc.bondsOnEntry == null) cc.bondsOnEntry = true;
    if (cc.bondsEndOnExit == null) cc.bondsEndOnExit = true;
  }
  // 4.39 (test): only the leader's block counts; rules saved with the earlier default 'pool' get 'lead'
  if (v >= 2 && v < 8 && cc.blockScore === 'pool') cc.blockScore = C.blockScore;
  // 4.37 (the list from the game): byType now counts for actions with a skill, actions without one cost `basic`, a real Ult 7;
  // 4.37.1: these are the total of the player at the ball (actorTotal). Saved stamina costs from before get the new
  // values (max, all, countOpp and the thresholds stay)
  if (v >= 2 && v < 7 && cc.stamina) cc.stamina = Object.assign({}, cc.stamina, {extra: C.stamina.extra, basic: C.stamina.basic, byType: Object.assign({}, C.stamina.byType), ult: C.stamina.ult, actorTotal: C.stamina.actorTotal});
  // 4.47 (Video2): Fatigue below 30 instead of 20, Exhausted below 10 instead of only at 0, Kyotani's -10 on our blocker
  // and receiver; values the player changed stay
  if (v >= 2 && v < 10) {
    if (cc.stamina) {
      const st = Object.assign({}, cc.stamina);
      if (st.low == null || +st.low === 20) st.low = C.stamina.low;
      if (st.exh == null) st.exh = C.stamina.exh;
      cc.stamina = st;
    }
    if (cc.oppDrain == null) cc.oppDrain = Object.assign({}, C.oppDrain);
  }
  // 4.56: Awakening at 120; saved rules with the old morale values get the new ones (other values stay as the user set them)
  if (v < 11 && cc.awakening) {
    const a = Object.assign({}, cc.awakening), d = HFH.defaultCC().awakening;
    if (a.at == null) a.at = d.at;
    if (+a.gainTouch === 2 && +a.gainSkill === 3 && +a.gainPoint === 8) Object.assign(a, {gainTouch: d.gainTouch, gainSkill: d.gainSkill, gainPoint: d.gainPoint});
    cc.awakening = a;
  }
  // 4.56: two players of the libero's role at the back: the libero takes the one with the lower Receive (the old default was '5')
  if (v < 11 && (cc.liberoSlotFirst == null || String(cc.liberoSlotFirst) === '5')) cc.liberoSlotFirst = 'rec';
  // 4.60: returned spikes until the opponent attacked twice (the old default 'rally' becomes 'opp2'), memories only on the court
  if (v < 12) { if (cc.firstSpikeReceived == null || cc.firstSpikeReceived === 'rally') cc.firstSpikeReceived = 'opp2'; if (cc.memBench == null) cc.memBench = false; }
  // 4.63.91 (CALIB 13): the player at the ball loses the 1 of an action without a skill too (was 0); a changed value stays
  if (v >= 2 && v < 13 && cc.stamina && (cc.stamina.basic == null || +cc.stamina.basic === 0)) cc.stamina = Object.assign({}, cc.stamina, {basic: C.stamina.basic});
  // 4.63.92: Fatigue at 20 % (below 25), Exhausted at 5 % (below 7), and both stay to the end of the match; old defaults 30 / 10 get the new ones
  if (v >= 2 && v < 14 && cc.stamina) { const st = Object.assign({}, cc.stamina); if (+st.low === 30) st.low = C.stamina.low; if (+st.exh === 10) st.exh = C.stamina.exh; if (st.sticky == null) st.sticky = C.stamina.sticky; cc.stamina = st; }
  // 4.63.95 (CALIB 15): a set with a skill costs 2 in total (was 3); a changed value stays
  if (v >= 2 && v < 15 && cc.stamina && cc.stamina.byType && +cc.stamina.byType.set === 3) cc.stamina = Object.assign({}, cc.stamina, {byType: Object.assign({}, cc.stamina.byType, {set: C.stamina.byType.set})});
  // 4.63.125: the clock. In the game a CC match has 9 to 12 rallies (the user, 11.11.2026), the simulator had 11 to 14: teams
  // with few Ultimates were too fast (+0.6 s per Ult carried too much of the time). The pause after a point is 10 to 14 s in the
  // game (cc-beobachtung), it was 9. The old defaults get the new ones.
  if (v < 16 && cc.time && +cc.time.touch === 1 && +cc.time.ult === 0.6 && +cc.time.rallyBreak === 9) cc.time = Object.assign({}, cc.time, {touch: C.time.touch, ult: C.time.ult, rallyBreak: C.time.rallyBreak, breakSpread: C.time.breakSpread});
  // 4.63.164: a multi-player block no longer counts once per blocker; saved rules that still have the old default follow
  if (v < 18 && cc.blockPerBlocker === true) cc.blockPerBlocker = false;
  // 4.63.182: Fatigue and Exhausted end again once the stamina is back above the threshold (game files: buffs 20019 / 20020,
  // removed by skills 20017 / 20024 and 20018 / 20025 at the next stamina change or round end above 20 % / 5 %; CC video
  // 17.11.2026: Korai's "Fatigue" at 3:20 was gone at 2:57 after he was healed). Saved rules with sticky on follow.
  if (v < 19 && cc.stamina && cc.stamina.sticky === true) cc.stamina = Object.assign({}, cc.stamina, {sticky: false});
  // 4.63.183 (CC capture with the server's formula per contact and video Test4, 17.11.2026): Kuroo's S3 Spirit counts for his next
  // block and lasts 2 scoring turns, a crit block without skill crits like a skill block, Hirugami S1's Ult cooldown cut also
  // reaches players with a block Ult who came in later (Kuroo FF had it in the Effect Info). Saved rules with the old defaults follow.
  if (v < 20) { if (cc.kuS3Spirit === false) cc.kuS3Spirit = true; if (cc.kuS3Turns == null) cc.kuS3Turns = 2; if (cc.critPlainBlock === true) cc.critPlainBlock = false; }
  // 4.63.184: server formula for crit and the x2 of every action
  if (v < 21 && cc.kAll == null) cc.kAll = true;
  // 4.63.186: rally flow from 7 recorded CC matches
  if (v < 22) { if (cc.freeNoReceive == null) cc.freeNoReceive = true; if (cc.spikeSkillFirst == null) cc.spikeSkillFirst = true; }
  // 4.63.187: buffs at the Ults of Kuroo and Korai as in the CC capture
  if (v < 23) { cc.kuS3Pre = true; cc.koR4Ult = true; cc.korS3Round = true; }
  // 4.63.188: when our spike scores, from 6 recorded CC matches
  if (v < 24 && (cc.firstSpikeReceived == null || cc.firstSpikeReceived === 'opp2')) cc.firstSpikeReceived = 'prob';
  // 4.63.195: server contacts of Kuroo, Hirugami, Oikawa (6 CC matches, potentials from the bot scan)
  if (v < 25) { cc.fgAll = true; cc.kuS3Turns = 1; cc.oiR2 = 'nc'; cc.suR4eLoss = true; if (cc.pOppFreeBall == null || +cc.pOppFreeBall === 0.2) cc.pOppFreeBall = 0.1; }
  // 4.63.197: stamina costs and the stamina a skill needs (remainEnergy) as on the server; saved rules with the old defaults follow
  if (v < 26 && cc.stamina) {
    const st = Object.assign({}, cc.stamina);
    if (+st.ult === 7) st.ult = C.stamina.ult;
    if (st.byType) { const bt = Object.assign({}, st.byType); for (const t of ['serve', 'receive', 'save']) if (+bt[t] === 3) bt[t] = C.stamina.byType[t]; st.byType = bt; }
    if (st.ultMin == null) st.ultMin = C.stamina.ultMin;
    if (st.skillMin == null) st.skillMin = C.stamina.skillMin;
    cc.stamina = st;
  }
  // 4.63.198: High Wall and the block leader when two block Ults are ready, from 72 block Ults in 6 CC server captures
  if (v < 27) { cc.hwCdCut = true; cc.blockUltRand = true; }
  // 4.63.199: rally flow from the server captures (6 CC matches): our 1st spike, block outcomes, opponent crits
  if (v < 28) {
    if (cc.pSpikeScore == null || +cc.pSpikeScore.first === 0.3) cc.pSpikeScore = Object.assign({}, C.pSpikeScore);
    if (cc.blockKill == null || +cc.blockKill === 0.47) cc.blockKill = C.blockKill;
    if (cc.blockKill1 == null || +cc.blockKill1 === 0) cc.blockKill1 = C.blockKill1;
    if (cc.blockBack == null || +cc.blockBack === 0.06) cc.blockBack = C.blockBack;
    if (cc.blockBack1 == null) cc.blockBack1 = C.blockBack1;
    if (cc.pOppCrit == null || +cc.pOppCrit === 0.3) cc.pOppCrit = C.pOppCrit;
  }
  // 4.63.200: block leader with nearly equal Block values (server captures)
  if (v < 29 && cc.blockLeadNear == null) cc.blockLeadNear = 10;
  if (v < 30) cc.stackTimers = true;
  // 4.63.232 (JP captures 19.11.2026, 16 matches): Bokuto ScF's side awakens in rally 1 when the morale reaches 120 and stays awake;
  // it does not start at kick-off. Turns off the old default bokutoAlwaysAwake of saved rule sets.
  if (v < 31) { cc.bokutoAlwaysAwake = false; cc.leSelfAce = true; cc.kmS1Cap = true; }
  cc.calib = HFH.CALIB;
  return cc;
};

// ---------------------------------------------------------------- params helpers
// the numbers of a parameter text ("10/12/15"), split once: the skills read them all through the match
const PVALS = new Map();
HFH.pval = function (str, lv) {
  if (str == null) return 0;
  let vals = PVALS.get(str);
  if (!vals) PVALS.set(str, vals = String(str).split('/').map(x => { const v = parseFloat(x); return isNaN(v) ? 0 : v; }));
  return vals[clamp((lv || vals.length) - 1, 0, vals.length - 1)];
};

// Fixed values that count like the character's own values (multiplied by the match percentages): memory and potential
// values, cheers, collection bonds, the coach's basic stats and positional advantages. Fixed values from skills, memory
// effects, bonds and schools in the match come on top after the percentages (rule lateFlat).
// Crit factor: x critMult x (1 + Strength/Spirit) (video 01.11.2026, all skill actions). A block without skill gets
// x (1 + critMult x Spirit) instead (rule critPlainBlock, 4.55): in the multiblock test videos (03.11.2026) the crit blocks
// without skill came to about 0.7 of the skill rule at 67-140 % Spirit, the crit Ults matched the skill rule.
// 4.63.184 (rule kAll, server formula from the CC capture 17.11.2026): crit = 1.5 + Strength/Spirit for every action (smallest
// value in the capture exactly 1.50); the x2 is applied to every action afterwards, crit or not (see act).
HFH.critFactor = (cc, type, skill, s) => {
  if (cc.kAll !== false) return 1.5 + s / 100;
  const m = cc.critMult != null ? +cc.critMult : 2;
  return type === 'block' && !skill && cc.critPlainBlock !== false ? 1 + m * s / 100 : m * (1 + s / 100);
};
// A multi-player block counts once per blocker (rule blockPerBlocker, 4.55): in the multiblock test videos (03.11.2026, Kuroo FF
// leading, all triple blocks, Stats Info read at every Choose Blocker) every block came to about 3x the leader's own block,
// with weak (Lv1) partners as with strong ones. A partner without a Block skill counts too (Kuroo-Blocks video 03.11.2026:
// with Hirugami + Oikawa ScF the same 3x as with Korai + Hirugami). Only in the game's mode 'lead' (the others' Block does not count).
// how an action went, for the logs and the play view (05.11.2026): PERFECT, NORMAL or BAD. A block shows its result
// (point or back = PERFECT, touched = NORMAL, through = BAD), a receive its PERFECT / BAD, every other action PERFECT when
// it is critical. The effects keep reading a.quality as before; the shown value is a.q.
HFH.Q_WORD = {PERFECT: 'PERFECT', GOOD: 'NORMAL', BAD: 'BAD'};
HFH.blockersFactor = (cc, type, multi) => type === 'block' && (multi || 1) > 1 && cc.blockPerBlocker !== false && HFH.blockScoreMode(cc) === 'lead' ? multi : 1;
HFH.staticFlat = b => { const k = b.from && b.from.kind; return k === 'set' || k === 'static' || k === 'coachpa' || (typeof b.key === 'string' && (b.key.startsWith('mem:base:') || b.key === 'coach:basic' || b.key.startsWith('cheer:'))); };

// Block outcome chances for the idx-th block of a rally (0 = 1st opponent attack).
// Without blockHit1/blockHit2/blockKill the old model applies unchanged: kill pKillBlock (x1.5 on a critical block),
// otherwise touch pBlockTouch. With them the block gets the ball with the set chance, a critical block only raises the
// share of direct points.
HFH.blockOld = cc => { const k = cc.pKillBlock || 0, t = cc.pBlockTouch || 0; const hit = k + (1 - k) * t; return {hit, kill: hit > 0 ? k / hit : 0}; };
HFH.blockProbs = function (cc, idx, crit) {
  const set = idx === 0 ? cc.blockHit1 : cc.blockHit2;
  if (set == null && cc.blockKill == null && cc.blockKill1 == null) return {kill: (cc.pKillBlock || 0) * (crit ? 1.5 : 1), touch: cc.pBlockTouch || 0};
  const old = HFH.blockOld(cc);
  const S = clamp(set != null ? +set : old.hit, 0, 1);
  const kv = idx === 0 && cc.blockKill1 != null ? cc.blockKill1 : cc.blockKill;
  const k = clamp(kv != null ? +kv : old.kill, 0, 1);
  const kill = Math.min(S, S * k * (crit ? (cc.blockKillCrit != null ? +cc.blockKillCrit : 1.5) : 1));
  return {kill, touch: kill < 1 ? clamp((S - kill) / (1 - kill), 0, 1) : 0};
};

// Skill Resonance follows the skill levels like in the game, by rarity: tier i+1 opens at a total skill level of need[i]
// and gives basic[i] % basic stats (0 = the tier unlocks the R2/R4 skill effects instead). A skill that still needs
// training (S3 at level 0, "locked") does not count.
// Seen in the game (31.10.2026): SP and UR 4/6/8/10/12 with +13 % on I, III and V (Nishinoya After-School, Korai UR),
// SSR +10 % (Tanaka), SR +6 %; N only three tiers at 5/7/9 with +2 % each (Kaito Hashikami). R has the same skill
// levels as N (2/2/2/3, total 4 to 9), so it gets N's tiers with an estimated 4 % (not seen yet).
// R6 at a total of 14 (all skills at max) gives nothing: players only call it that because every 2 levels open a tier
// (05.11.2026; up to 4.55 the highest tier was R5).
HFH.RES_RULES = {
  SP: {need: [4, 6, 8, 10, 12, 14], basic: [13, 0, 13, 0, 13, 0]},
  UR: {need: [4, 6, 8, 10, 12, 14], basic: [13, 0, 13, 0, 13, 0]},
  SSR: {need: [4, 6, 8, 10, 12, 14], basic: [10, 0, 10, 0, 10, 0]},
  SR: {need: [4, 6, 8, 10, 12, 14], basic: [6, 0, 6, 0, 6, 0]},
  R: {need: [5, 7, 9], basic: [4, 4, 4], guess: true},
  N: {need: [5, 7, 9], basic: [2, 2, 2]}
};
HFH.resRule = rarity => HFH.RES_RULES[rarity] || HFH.RES_RULES.SSR;
HFH.resMax = rarity => HFH.resRule(rarity).need.length;
HFH.RES_NEED = [0, 4, 6, 8, 10, 12, 14]; // SR and up; per rarity see HFH.resRule
// highest skill levels (the level lists of the skills): N and R 2/2/2/3, SR and up 3/3/3/5. Without a level the skill
// is on its highest level.
HFH.SKILL_DEF = {S1: 3, S2: 3, S3: 3, S4: 5};
HFH.SKILL_LOW = {S1: 2, S2: 2, S3: 2, S4: 3};
HFH.lowCard = ch => !!ch && (ch.rarity === 'N' || ch.rarity === 'R');
HFH.skillMaxOf = ch => HFH.lowCard(ch) ? HFH.SKILL_LOW : HFH.SKILL_DEF;
HFH.skillLvOf = (ch, sk, k) => { const mx = HFH.skillMaxOf(ch)[k]; const v = sk && sk[k] != null ? +sk[k] : mx; return Math.max(0, Math.min(mx, v || 0)); };
HFH.skillSum = (ch, sk) => ['S1', 'S2', 'S3', 'S4'].reduce((a, k) => a + (ch && ch.skills && ch.skills[k] ? HFH.skillLvOf(ch, sk, k) : 0), 0);
HFH.resFromSkills = (ch, sk) => { const n = HFH.skillSum(ch, sk); return HFH.resRule(ch && ch.rarity).need.filter(t => n >= t).length; };

// ---------------------------------------------------------------- Player
class Player {
  constructor(sim, cfg, ch) {
    this.sim = sim; this.cfg = cfg; this.ch = ch;
    this.id = ch.id; this.name = ch.name; this.short = HFH.shortName(ch.name);
    this.role = ch.pos; this.rarity = ch.rarity; this.school = ch.school;
    this.specialty = ch.specialty.map(s => s.toLowerCase());
    this.level = cfg.lv || 80;
    this.skillLv = {}; for (const k of ['S1', 'S2', 'S3', 'S4']) this.skillLv[k] = HFH.skillLvOf(ch, cfg.skill, k);
    this.R = HFH.resFromSkills(ch, this.skillLv); // resonance comes from the skill levels, a saved value is not used
    this.base = HFH.baseStats(ch.id, this.level, false, HFH.cfgStar ? HFH.cfgStar(cfg) : null);
    this.secBase = HFH.baseSec(ch.id);
    this.slot = null; this.onCourt = false; this.isLibero = false; this.replaced = false;
    this.buffs = []; this.skills = []; this.st = {}; this.stats = {touches: 0, power: 0, byType: {}, acts: {}, skills: 0, ults: 0, crits: 0, court: 0};
    this.maxStamina = sim.cc.stamina.max; this.stamina = this.maxStamina;
    this.kitKind = 'generic'; this.notes = [];
    this.everOnCourt = false;
  }
  P(slot, i) {
    const s = this.ch.skills[slot]; if (!s || (this.cfg.off && this.cfg.off.includes(slot))) return 0;
    // a locked skill (level 0, still needs training) keeps its level-1 values; its active part is switched off in setup
    const v = this.skillLv[slot];
    const lv = slot === 'S4' ? this.skillLv.S4 : v == null ? 3 : Math.max(1, +v || 1);
    return HFH.pval(s.params[i], lv);
  }
  // cfg.off (12.11.2026, the skill value panel): skills listed there count as missing, active and passive parts
  has(slot) { if (this.cfg.off && this.cfg.off.includes(slot)) return false; if (slot === 'R2') return this.R >= 2 && !!this.ch.skills.R2; if (slot === 'R4') return this.R >= 4 && !!this.ch.skills.R4; return !!this.ch.skills[slot]; }
  get front() { return this.onCourt && FRONT.includes(this.slot); }
  get back() { return this.onCourt && BACK.includes(this.slot); }
  hasSkillType(type) { return this.skills.some(s => s.type === type && s.enabled !== false); }
  hasBlockUlt() { return this.skills.some(s => s.type === 'block' && s.isUlt()); }
  stat(name) { return this.sim.statOf(this, name); }
  sec(name) { return this.sim.secOf(this, name); }
}

// ---------------------------------------------------------------- Skill
class Skill {
  constructor(p, def) {
    this.p = p; Object.assign(this, def);
    this.baseCd = def.cd == null ? 0 : def.cd; this.cdMods = []; this.cdLeft = 0;
    this.ultBase = !!def.ult; this.enabled = def.enabled !== false; this.uses = 0;
  }
  isUlt() { return this.ultBase || (this.ultIf && this.ultIf()); }
  maxCd() { let v = this.baseCd; for (const m of this.cdMods) v += m.v; return Math.max(0, v); }
  ready() { return this.enabled && this.cdLeft <= 0 && this.staminaOk() && (!this.cond || this.cond()); }
  // the stamina a skill needs before the contact (game files: remainEnergy; real Ults 5, normal skills 1). The server takes the
  // cost at the decision, shortly before the contact: an Ult at 5 leaves 0 (capture 17.11.2026, Oikawa 63 of 63 Ults at >= 5).
  staminaOk() {
    const sim = this.p && this.p.sim, S = sim && sim.cc && sim.cc.stamina; if (!S) return true;
    const need = this.ultBase ? +S.ultMin || 0 : +S.skillMin || 0;
    return !(need > 0) || this.p.stamina >= need;
  }
}

// ---------------------------------------------------------------- Sim
class Sim {
  constructor(data, team, cc, seed, opts) {
    this.D = data; this.cc = Object.assign(HFH.defaultCC(), cc || {});
    if (this.cc.mode === 'st') { this.cc.oppSpecialty = HFH.COUNTERS[this.cc.stTrial] || 'power'; this.cc.speed = 1; }
    this.timeScale = 1.2 / (+this.cc.speed || 1.2);
    this.rng = mulberry32(seed || 1); this.opts = opts || {};
    this.log = []; this.logOn = !!(opts && opts.log);
    // where a buff comes from (for the buff list in the match): set while the kits, memories, sets, bonds and the coach
    // are applied and while their event handlers and skill callbacks run
    this.regSrc = null; this.curSrc = null;
    this.handlers = {}; this.auras = []; this.time = 0; this.score = 0; this.rally = 0; this.ncTotal = 0; this.ncRally = 0;
    this.blockStats = {n: 0, kill: 0, back: 0, touch: 0, miss: 0, first: 0, firstHit: 0, later: 0, laterHit: 0}; this.blocksThisRally = 0; this.firstBlockHit = false;
    this.points = {us: 0, opp: 0}; this.subsUsed = 0; this.rotated = false; this.rotatePending = false; this.firstPointDone = false; this.spikesThisMatch = 0; this.spikesThisRally = 0; this.oppAtkRally = 0;
    this.morale = 0; this.awakening = 0; this.permanentAwakening = false;
    this.opp = {debuffs: [], morale: 0, noMoraleTurns: 0};
    this.team = team; this.players = []; this.byId = {};
    this.ended = false; this.actions = [];
    this.setup();
  }
  // ------------- logging
  L(msg) { if (this.logOn) this.log.push(`[${this.time.toFixed(1)}s R${this.rally}] ${msg}`); }
  // the shown quality of an action (PERFECT / GOOD = NORMAL / BAD), also in its log line and its entry in the action list
  markQ(a, q) {
    a.q = q || a.q || 'GOOD'; const w = HFH.Q_WORD[a.q] || 'NORMAL';
    if (a.entry) a.entry.q = w;
    if (a.logAt >= 0 && this.log[a.logAt] != null) this.log[a.logAt] = this.log[a.logAt].replace(/ · (PERFECT|NORMAL|BAD)$/, '') + ' · ' + w;
  }
  // ------------- events
  on(evt, fn, owner) { (this.handlers[evt] = this.handlers[evt] || []).push({fn, owner, src: this.regSrc || (owner ? {kind: 'kit', p: owner} : null)}); }
  emit(evt, ev) {
    if (evt === 'awaken') this.awakenCount = (this.awakenCount || 0) + 1;
    const hs = this.handlers[evt]; if (!hs) return;
    const prev = this.curSrc;
    const mb = !!this.cc.memBench;
    for (const h of hs.slice()) {
      // a memory works only while its wearer is on the court (rule memBench off, 05.11.2026)
      // (11.11.2026, the tester: stacks already gained from the memories of Daichi (SSR), Futakuchi (After-School) and Bokuto (UR)
      // stay after their wearer leaves the court: handlers marked memStay go on, they only use the stacks and gain none)
      if (!mb && h.src && h.src.kind === 'mem' && h.src.p && !h.src.p.onCourt && !h.fn.memStay) continue;
      this.curSrc = h.src || prev; h.fn(ev || {}, this);
    }
    this.curSrc = prev;
  }
  withCur(src, fn) { const b = this.curSrc; this.curSrc = src; try { return fn(); } finally { this.curSrc = b; } }
  withSrc(src, fn) { const a = this.regSrc, b = this.curSrc; this.regSrc = this.curSrc = src; try { return fn(); } finally { this.regSrc = a; this.curSrc = b; } }
  // ------------- roster helpers
  court() { return this.players.filter(p => p.onCourt); }
  bench() { return this.players.filter(p => !p.onCourt); }
  atSlot(s) { return this.players.find(p => p.onCourt && p.slot === s); }
  frontRow() { return this.court().filter(p => FRONT.includes(p.slot)); }
  backRow() { return this.court().filter(p => BACK.includes(p.slot)); }
  specActive(k) { return this.specialty === k; }   // only the chosen lineup specialty counts
  pick(arr) { return arr.length ? arr[Math.floor(this.rng() * arr.length)] : null; }
  chance(p) { return this.rng() < p; }

  // ------------- setup
  setup() {
    const T = this.team, D = this.D;
    const mk = (cfg) => { if (!cfg || !cfg.id) return null; const ch = D.charById[cfg.id]; if (!ch) return null; const p = new Player(this, cfg, ch); this.players.push(p); this.byId[p.id] = p; return p; };
    for (let s = 1; s <= 6; s++) { const p = mk(T.slots && T.slots[s]); if (p) { p.slot = s; p.homeSlot = s; p.onCourt = true; p.starter = true; p.everOnCourt = true; } }
    this.libero = mk(T.libero); if (this.libero) { this.libero.isLibero = true; this.libero.starter = true; }
    this.benchList = (T.bench || []).map(mk).filter(Boolean);
    // lineup specialty from the 7 starters (libero counts for receive only)
    const cnt = {power: 0, block: 0, quick: 0, receive: 0};
    for (const p of this.players.filter(p => p.starter)) for (const s of p.specialty) if (cnt[s] != null) cnt[s]++;
    this.specCount = cnt;
    // Specialties that reach their tag count are candidates. Only one is used: by default the most numerous,
    // and before kick-off the team can switch to another candidate (game screens 30.10.2026).
    const need = k => k === 'receive' ? 5 : 4;
    const active = ['power', 'quick', 'block', 'receive'].filter(k => cnt[k] >= need(k));
    const opp = this.cc.oppSpecialty || 'always';
    const counters = k => opp === 'always' || HFH.COUNTERS[k] === opp;
    let best = null;
    if (T.specialty && T.specialty !== 'auto' && active.includes(T.specialty)) best = T.specialty;
    else {
      // "auto" = the sensible choice: a candidate that counters the opponent, otherwise the most numerous one
      const pool = this.cc.counter !== false && active.some(counters) ? active.filter(counters) : active;
      for (const k of pool) if (!best || cnt[k] > cnt[best]) best = k;
    }
    this.specialties = active; this.specLevels = {}; for (const k of active) this.specLevels[k] = cnt[k];
    this.specialty = best; this.specLevel = best ? cnt[best] : 0;
    const cs = best && this.cc.counter !== false && counters(best) ? best : null;
    this.counter = !!cs; this.counterSpec = cs;
    const steps = this.cc.counterPct || [15, 20, 25];
    this.counterPct = cs ? steps[Math.max(0, Math.min(steps.length - 1, cnt[cs] - need(cs)))] : 0;
    // without a specialty every opponent specialty counters the team (only the opponent gains, so no score effect here)
    this.countered = opp !== 'always' && opp !== 'none' && (!best || HFH.COUNTERS[opp] === best);
    // kits, memories, potentials, bonds, coach, schools
    for (const p of this.players) this.withSrc({kind: 'kit', p}, () => HFH.applyKit(p, this));
    for (const p of this.players) this.withSrc({kind: 'mem', p}, () => HFH.applyMemory(p, this));
    for (const p of this.players) this.withSrc({kind: 'set', p}, () => HFH.applyPotential(p, this));
    if (HFH.applyCollection) for (const p of this.players) this.withSrc({kind: 'static'}, () => HFH.applyCollection(p, this));
    if (HFH.applyResonance) for (const p of this.players) this.withSrc({kind: 'static'}, () => HFH.applyResonance(p, this));
    if (HFH.applyTraining) for (const p of this.players) this.withSrc({kind: 'static'}, () => HFH.applyTraining(p, this));
    if (HFH.applyGallery) for (const p of this.players) this.withSrc({kind: 'static'}, () => HFH.applyGallery(p, this));
    this.withSrc({kind: 'bond'}, () => HFH.applyBonds(this)); this.withSrc({kind: 'school'}, () => HFH.applySchools(this));
    this.withSrc({kind: 'coach'}, () => HFH.applyCoach(this)); if (HFH.applyCheer) this.withSrc({kind: 'static'}, () => HFH.applyCheer(this));
    if (!this.cc.skillsStartReady) for (const p of this.players) for (const s of p.skills) s.cdLeft = s.maxCd();
    this.applyLibero();
  }
  // ------------- libero
  applyLibero() {
    const li = this.libero; if (!li) return;
    const role = this.team.liberoFor || 'MB';
    // "Libero für: Aus" (liberoFor 'off'): the libero is in the lineup (rating, specialty, school bonus) but is never
    // subbed in; his bonds do not work (applyBonds)
    if (role === 'off') return;
    // the libero keeps his spot while it is 5 or 6, also when a sub took over the spot behind him (the game; test
    // 02.11.2026); on any other spot he has to leave and the player behind him comes on
    if (li.onCourt) {
      const rep = this.players.find(p => p.replaced);
      const ok = rep && [5, 6].includes(li.slot) && (rep.role === role || this.cc.subBehindLibero !== false);
      if (ok) return;
      if (rep) this.liberoOut(li, rep); else { li.onCourt = false; li.slot = null; }
    }
    const cands = [5, 6].map(s => this.atSlot(s)).filter(p => p && p.role === role && !p.isLibero);
    const lf = String(this.cc.liberoSlotFirst);
    const target = lf === '5' || lf === '6' ? (cands.find(p => p.slot === +lf) || cands[0]) : cands.slice().sort((a, b) => a.stat('Receive') - b.stat('Receive'))[0];
    if (target) {
      li.slot = target.slot; li.onCourt = true; li.everOnCourt = true; target.onCourt = false; target.replaced = true; this.L(`Libero ${li.short} ersetzt ${target.short}`);
      // rule liberoBench: during the match this is like a substitution, he goes to the bench (at kick-off he simply starts there)
      if (this.cc.liberoBench && this.started && target.wasIn) this.emit('subOut', {p: target, by: li, libero: true});
    }
  }

  // the libero leaves his spot and the player he stood in for comes on there (after a sub behind the libero: his first entry)
  liberoOut(li, rep) {
    rep.replaced = false; rep.onCourt = true; rep.slot = li.slot; li.onCourt = false; li.slot = null;
    if (rep.behindLibero) {
      rep.behindLibero = false; rep.everOnCourt = true; rep.firstEntry = !rep.wasIn; rep.wasIn = true;
      this.L(`${rep.short} kommt für Libero ${li.short} auf Position ${rep.slot}`);
      this.emit('subIn', {p: rep, out: rep.subFor || null, first: rep.firstEntry});
    } else if (this.cc.liberoBench) {
      // rule liberoBench: he comes back from the bench (his first entry if he started behind the libero)
      rep.everOnCourt = true; rep.firstEntry = !rep.wasIn; rep.wasIn = true;
      this.emit('subIn', {p: rep, out: li, first: rep.firstEntry, libero: true});
    }
  }

  // ------------- stats
  modsFor(p, stat) {
    // base: percent of the base value only (static sources such as potentials, collection bonds, resonance, like the in-game Stats Info)
    // flat: fixed values that the match percentages multiply (memory and potential values, cheers, collection, coach);
    // late: fixed values from skills, bonds and other effects in the match, added after the percentages (see statOf)
    let flat = 0, late = 0, pct = 0, mul = 1, base = 0;
    const groups = groupsOf(stat);
    for (const b of p.buffs) if (b.stat === stat || groups.includes(b.stat)) { const v = b.val * (b.stacks || 1); if (b.mode === 'flat') { if (HFH.staticFlat(b)) flat += v; else late += v; } else if (b.mode === 'mul') mul *= v; else if (b.mode === 'base') base += v; else pct += v; }
    const mb = !!this.cc.memBench;
    for (const a of aurasOf(this, stat, groups)) if ((mb || a.bench || !a.from || a.from.kind !== 'mem' || !a.from.p || a.from.p.onCourt) && a.on(p)) { let v = typeof a.val === 'function' ? a.val(p) : a.val; if (v !== v) v = a.mode === 'mul' ? 1 : 0; if (a.mode === 'flat') late += v; else if (a.mode === 'mul') mul *= v; else if (a.mode === 'base') base += v; else pct += v; }
    if (!this.cc.lateFlat) { flat += late; late = 0; }
    return {flat, late, pct, mul, base};
  }
  statOf(p, stat) {
    const m = this.modsFor(p, stat);
    let pct = m.pct;
    if (this.isAwakened() && (p.onCourt || !this.awakenPctOverride)) pct += this.awakenPctOverride != null ? this.awakenPctOverride : this.cc.awakening.statPct;
    const S = this.cc.stamina;
    // "Exhausted" below exh (rules without exh: only at 0, up to 4.46), "Fatigue" below low
    const exh = S.exh != null ? +S.exh : 0;
    // 4.63.182: sticky is off by default (game files: the malus ends above 20 % / 5 % of max stamina).
    // 4.63.92: once a player was below a threshold the malus stays to the end of the match (sticky; block videos 03.11.2026:
    // Kuroo kept the red icon after being healed to 29-32 and across points); the game files say 20 % / 5 % of max stamina
    let lvl = (exh > 0 ? p.stamina < exh : p.stamina <= 0) ? 2 : p.stamina < S.low ? 1 : 0;
    if (S.sticky !== false) { if (lvl > (p.tiredLvl || 0)) p.tiredLvl = lvl; lvl = p.tiredLvl || 0; }
    const tired = lvl === 2 ? S.zeroPct : lvl === 1 ? S.lowPct : 0;
    // fitted to the game's Stats Info (video 01.11.2026): fixed values from skills come on top after the percentages,
    // and fatigue counts as -20 % (-50 % when exhausted) in the sum of the percentages
    if (this.cc.lateFlat) return Math.max(0, (p.base[stat] * (1 + m.base / 100) + m.flat) * Math.max(0, 1 + (pct - tired) / 100) * m.mul + m.late);
    let v = (p.base[stat] * (1 + m.base / 100) + m.flat) * (1 + pct / 100) * m.mul;
    if (tired) v *= 1 - tired / 100;
    return Math.max(0, v);
  }
  secOf(p, name) {
    const m = this.modsFor(p, name);
    return ((p.secBase[name] || 0) + m.flat + m.late + m.pct + m.base) * m.mul;
  }
  isAwakened() { return this.permanentAwakening || this.awakening > 0; }

  // ------------- buffs
  addBuff(p, key, stat, val, o) {
    o = o || {};
    // a skill switched off (cfg.off) has all its numbers at 0; a value or limit made from 0 / 0 must not reach the stats
    if (typeof val === 'number' && val !== val) val = 0; if (o.max !== undefined && o.max !== o.max) o = Object.assign({}, o, {max: 1});
    const stats = Array.isArray(stat) ? stat : [stat];
    for (const st of stats) {
      const k = stats.length > 1 ? key + ':' + st : key;
      let b = p.buffs.find(x => x.key === k);
      if (b && b.timers && o.dur) {
        // own: every stack has its own timer (4.63.201); at the limit the oldest stack goes
        for (let i = 0; i < (o.add || 1); i++) b.timers.push(Object.assign({}, o.dur));
        while (b.timers.length > (o.max || 1)) b.timers.shift();
        b.stacks = b.timers.length; if (o.replace) b.val = val;
      } else if (b) {
        if (o.max) b.stacks = Math.min(o.max, (b.stacks || 1) + (o.add || 1)); else if (o.stackless) b.stacks = 1; else if (o.replace) { b.val = val; }
        if (o.replace) b.val = val;
        if (o.dur) b.exp = Object.assign({}, o.dur);
      } else {
        b = {key: k, stat: st, val, mode: o.mode || 'pct', stacks: o.max ? Math.min(o.max, o.add || 1) : 1, max: o.max || 0, exp: o.dur && !o.own ? Object.assign({}, o.dur) : null,
          timers: o.own && o.dur ? Array.from({length: o.max ? Math.min(o.max, o.add || 1) : 1}, () => Object.assign({}, o.dur)) : null, src: o.src || '', from: o.from || this.curSrc || null, filter: o.filter, ref: o.ref, onExpire: o.onExpire, debuff: !!o.debuff};
        p.buffs.push(b);
      }
    }
  }
  // 4.63.242: every debuff a player gets counts (p.debuffsGot, for "for every Debuff stack received in this match", Komori WB R2)
  // and is told to the kits ('debuffGained', Sakusa WB R2, his memory); before, only losing one was an event
  addDebuff(p, key, stat, val, o) {
    const before = this.stacks(p, Array.isArray(stat) && stat.length > 1 ? key + ':' + stat[0] : key);
    this.addBuff(p, key, stat, val, Object.assign({debuff: true}, o || {}));
    const n = Math.max(0, this.stacks(p, Array.isArray(stat) && stat.length > 1 ? key + ':' + stat[0] : key) - before) || (o && o.max ? 0 : 1);
    if (n > 0) { p.debuffsGot = (p.debuffsGot || 0) + n; p.debuffRally = this.rally; this.emit('debuffGained', {p, key, n}); }
  }
  removeDebuff(p, key, n) {
    const bs = p.buffs.filter(b => b.debuff && (!key || b.key === key || b.key.startsWith(key + ':')));
    let lost = 0;
    for (const b of bs) { const take = n == null ? (b.stacks || 1) : Math.min(n, b.stacks || 1); b.stacks = (b.stacks || 1) - take; lost += take; }
    p.buffs = p.buffs.filter(b => !(b.debuff && b.stacks <= 0));
    if (lost > 0) this.emit('debuffLost', {p, key, n: lost});
    return lost;
  }
  hasDebuff(p) { return p.buffs.some(b => b.debuff && (b.stacks || 1) > 0); }
  stacks(p, key) { const b = p.buffs.find(x => x.key === key); return b ? (b.stacks || 1) : 0; }
  removeBuff(p, key) { p.buffs = p.buffs.filter(b => b.key !== key && !b.key.startsWith(key + ':')); }
  // power bonus: +val% of `ref` stat to matching actions
  addPB(p, key, val, o) { this.addBuff(p, key, 'PB', val, Object.assign({ref: o && o.ref}, o)); }
  aura(def) { if (!def.from) def.from = this.curSrc || this.regSrc || null; this.auras.push(def); return def; }
  tick(kind) {
    for (const p of this.players) {
      p.buffs = p.buffs.filter(b => {
        if (b.timers) { for (const t of b.timers) if (t[kind] != null) t[kind] -= 1; b.timers = b.timers.filter(t => !(t[kind] != null && t[kind] <= 0)); b.stacks = b.timers.length; if (!b.stacks) { if (b.onExpire) b.onExpire(p); return false; } return true; }
        if (!b.exp || b.exp[kind] == null) return true;
        b.exp[kind] -= 1; if (b.exp[kind] <= 0) { if (b.onExpire) b.onExpire(p); return false; } return true;
      });
    }
  }
  // ------------- cooldowns
  addCdMod(skill, v, src) { skill.cdMods.push({v, src}); }
  // A cooldown that ends early, cut to 0 or reset, has finished too: "finishes cooldown" effects fire as after the last net
  // crossing (rule cdEarlyReady). Aone (After-School): his Ult cuts the other block cooldowns by 4, a cooldown that ends that
  // way resets the Ult through his S3 (report 05.11.2026: up to 4.52.1 he could not chain it). Futakuchi (After-School):
  // ULTRA SPIKE resets EVER-EVOLVING BLOCK, which counts as it coming off cooldown (S2, R2, R4).
  reduceCd(skill, n) { if (n !== n) return; const was = skill.cdLeft; skill.cdLeft = Math.max(0, skill.cdLeft - n); if (was > 0 && skill.cdLeft <= 0) this.cdEnded(skill); }
  resetCd(skill) { const was = skill.cdLeft; skill.cdLeft = 0; if (was > 0) this.cdEnded(skill); }
  cdEnded(skill) { if (this.cc.cdEarlyReady !== false) this.emit('cdReady', {skill, p: skill.p}); }
  // ------------- stamina
  drain(p, n) {
    // stFloor: the stamina does not fall below it (Aran WS R2, 4.63.242)
    if (n <= 0) return; const b = p.stamina; p.stamina = Math.max(Math.min(b, p.stFloor || 0), p.stamina - n); if (p.onCourt) this.drainTotal = (this.drainTotal || 0) + (b - p.stamina);
    // 4.63.92: remember the lowest fatigue level reached in this match (rule stamina.sticky)
    const S = this.cc.stamina; if (S && S.sticky !== false) { const exh = S.exh != null ? +S.exh : 0; const lvl = (exh > 0 ? p.stamina < exh : p.stamina <= 0) ? 2 : p.stamina < +S.low ? 1 : 0; if (lvl > (p.tiredLvl || 0)) p.tiredLvl = lvl; }
  }
  heal(p, n, src) {
    if (n <= 0 || p.stamina >= p.maxStamina) { if (n > 0) this.emit('heal', {p, n: 0, src}); return; }
    const before = p.stamina; p.stamina = Math.min(p.maxStamina, p.stamina + n);
    this.emit('heal', {p, n: p.stamina - before, raw: n, src});
  }
  // every action of either team costs the players on court S.all (the bars of the video 01.11.2026: about 0.8 per second
  // during rallies); the player at the ball pays his action's cost instead (the list from the game, 02.11.2026: the 1 is included),
  // or on top of S.all without actorTotal (4.37)
  touchDrain(actor, type, skill) {
    const S = this.cc.stamina;
    for (const q of this.court()) if (!(S.actorTotal && q === actor)) this.drain(q, S.all);
    if (actor) this.drain(actor, this.actorCost(type, skill));
  }
  // the whole stamina an action costs the player at the ball, without the skill text's own cost (kits that cut it)
  touchTotal(type, skill) { return this.actorCost(type, skill) + (this.cc.stamina.actorTotal ? 0 : +this.cc.stamina.all); }
  // what an action costs the player at the ball (without the skill text's own cost): a real Ultimate S.ult (not one that
  // only counts as Ult, like Korai's Versatile Attacks), a (non-Ult) skill S.byType[type], no skill S.basic; with
  // actorTotal his whole loss, else on top of S.all. Rules saved before 4.37 without `basic`: every action its type's
  // amount, as up to 4.36.
  actorCost(type, skill) {
    const S = this.cc.stamina;
    if (skill && skill.ultBase && S.ult != null) return +S.ult;
    if (!skill && S.basic != null) return +S.basic;
    return S.byType && type && S.byType[type] != null ? +S.byType[type] : +S.extra;
  }
  // ------------- morale
  // moraleGained: all Team Morale gained in the match, also during an awakening (skills such as Shirabu BB's "a total of 600
  // Team Morale" or Akaashi BB's "while in [Team Morale Awakening], for every 5 points of Team Morale gained" count it there
  // too); moraleAwake: the part gained during an awakening, which does not fill the bar
  addMorale(n) {
    if (n !== n) return;
    if (n > 0) { this.moraleGained = (this.moraleGained || 0) + n; if (this.permanentAwakening || this.awakening > 0) this.moraleAwake = (this.moraleAwake || 0) + n; }
    if (this.permanentAwakening || this.awakening > 0) return;
    this.morale += n;
    if (this.morale >= (this.cc.awakening.at != null ? +this.cc.awakening.at : 120)) { this.morale = 0; this.awakenedOnce = true; /* Bokuto (UR)'s memory: +touches once its wearer stands or has stood on the court; it goes on after he is subbed out (the tester, 11.11.2026) */ this.awakening = this.cc.awakening.touches + (this.awakenBonusTouches || 0) + (this.awakenBonusSrc || []).reduce((t, x) => t + (this.cc.memBench || x.p.onCourt || x.p.everOnCourt ? x.n : 0), 0); this.L('Team-Morale-Awakening!'); this.emit('awaken', {}); }
  }
  // a forced exit (e.g. Shirabu BB's Focused Set) also ends a lasting awakening such as Bokuto (School Festival)'s; it is entered again from morale
  exitAwakening() { if (this.awakening > 0 || this.permanentAwakening) { this.awakening = 0; this.permanentAwakening = false; this.emit('awakenEnd', {}); } }
  oppDebuff(row, key, nc) { this.opp.debuffs = this.opp.debuffs.filter(d => d.key !== key); this.opp.debuffs.push({row, key, nc, from: this.curSrc}); }
  oppHasDebuff(row) { return this.opp.debuffs.some(d => d.row === row || d.row === 'all' || (row === 'any')); }
  // ------------- net crossing
  nc() {
    this.ncTotal++; this.ncRally++;
    const ready = [];
    for (const p of this.players) for (const s of p.skills) if (s.cdLeft > 0) { s.cdLeft--; if (s.cdLeft === 0) ready.push(s); }
    this.tick('nc');
    this.opp.debuffs = this.opp.debuffs.filter(d => --d.nc > 0);
    this.emit('nc', {});
    for (const s of ready) this.emit('cdReady', {skill: s, p: s.p});
  }
  spend(t) { this.time += t * this.timeScale; if (this.time >= this.cc.duration && !this.cc.finishLastRally) this.ended = true; }

  // ------------- choose skill
  pickSkill(p, type, sub) {
    const c = p.skills.filter(s => s.type === type && (!sub || !s.sub || s.sub === sub || (s.alsoSub && s.alsoSub === sub)) && s.ready());
    if (!c.length) return null;
    c.sort((a, b) => (b.isUlt() - a.isUlt()) || ((b.prio || 0) - (a.prio || 0)) || (b.pct() - a.pct()));
    return c[0];
  }
  statFor(type, sub) {
    return {serve: 'Serve', receive: 'Receive', set: 'Set', block: 'Block', save: 'Save', dump: 'Set', spike: sub === 'quick' ? 'Quick' : 'Power'}[type];
  }
  // ------------- the core action
  act(p, type, o) {
    o = o || {};
    const sub = o.sub || (type === 'spike' ? p.spikeSub || 'power' : null);
    let skill = o.noSkill ? null : (o.skill || this.pickSkill(p, type, sub));
    const a = {actor: p, type, sub, skill, isSkill: !!skill, isUlt: !!(skill && skill.isUlt()), bonus: [], mult: o.mult || 1, forceCrit: false, noCrit: false,
      pct: skill ? skill.pct() : 100, opp: o.opp || {}, multi: o.multi || 0, blockers: o.blockers || null, first: o.first, extra: o.extra || {}, timing: o.timing || null};
    if (skill) {
      a.stat = skill.stat || this.statFor(type, skill.sub || sub);
      if (skill.sub) a.sub = skill.sub;
      skill.cdLeft = skill.maxCd(); skill.uses++;
      if (skill.stamina) this.drain(p, skill.stamina);
      p.stats.skills++; if (a.isUlt) p.stats.ults++;
    } else a.stat = this.statFor(type, sub);
    a.offense = !!OFFENSIVE[type];
    if (type === 'spike' && this.nextSpikeBonus) { a.bonus.push({pct: this.nextSpikeBonus}); this.nextSpikeBonus = 0; }
    // Specialty Trial: weekly buff while our lineup specialty counters the opponent's (% of the action's stat)
    if (this.cc.mode === 'st' && this.counter && this.cc.stWeekly) {
      const w = this.cc.stWeekly; if (+w.all) a.bonus.push({pct: +w.all});
      if (+w.extra && HFH.specMatch(this.cc.stTrial, a)) a.bonus.push({pct: +w.extra});
    }
    this.emit('preAction', a);
    if (skill && skill.before) this.withCur({kind: 'kit', p: skill.p, skill}, () => skill.before(a, this));
    if (skill) this.emit('skillStart', a);
    // crit
    const chance = (a.offense || p.st.defAw) ? p.sec('Awareness') : p.sec('Reflex');
    a.crit = !a.noCrit && (a.forceCrit || this.rng() * 100 < chance);
    // power
    const stat = p.stat(a.stat);
    let pw = stat * a.pct / 100;
    for (const b of p.buffs) if (b.stat === 'PB' && (!b.filter || b.filter(a))) pw += p.stat(b.ref || a.stat) * b.val * (b.stacks || 1) / 100;
    for (const bo of a.bonus) { const v = bo.flat != null ? +bo.flat : p.stat(bo.ref || a.stat) * bo.pct / 100; if (v === v) pw += v; }
    const pre = pw;   // value x skill % + extra power, before crit (for the breakdown below)
    if (a.crit) {
      const s = (a.offense ? p.sec('Strength') : p.sec('Spirit')) + (a.critStr || 0);
      if (this.cc.critAdd) {
        pw *= 1 + this.cc.critBase + s / 100;
        for (const bo of (a.critBonus || [])) pw += p.stat(bo.ref || a.stat) * bo.pct / 100;
      } else {
        // fitted to the game (video 01.11.2026): extra power on a critical play counts like the skill power, then
        // x critMult x (1 + Strength) (Spirit for receive, block, save)
        for (const bo of (a.critBonus || [])) pw += p.stat(bo.ref || a.stat) * bo.pct / 100;
        pw *= HFH.critFactor(this.cc, type, skill, s);
      }
    } else for (const bo of (a.nonCritBonus || [])) pw += p.stat(bo.ref || a.stat) * bo.pct / 100;
    pw = Math.max(0, pw);
    const tech = (a.offense ? p.sec('AtkTech') : p.sec('DefTech')) + (a.techAdd || 0);
    pw *= 1 + tech / 100;
    // multi-player block like the game (blockScore 'pool', video 01.11.2026): every player who jumps with the leader blocks
    // with the leader's skill %, on the leader's crit with his own Spirit, and with his own DEF Technique. His extra power
    // (skills, potentials) does not count, only the leader's.
    if (o.pool && o.pool.length) {
      a.pool = 0;
      for (const q of o.pool) a.pool += q.stat('Block') * a.pct / 100 * (a.crit ? (this.cc.kAll !== false ? 1.5 + q.sec('Spirit') / 100 : (this.cc.critMult != null ? +this.cc.critMult : 2) * (1 + q.sec('Spirit') / 100)) : 1) * (1 + q.sec('DefTech') / 100);
      pw += a.pool;
    }
    // 4.63.184 (rule kAll): every action counts double like on the server (k = 2 for receive and block, x2 when summing up
    // serve, set and attack), with or without crit
    if (this.cc.kAll !== false) { pw *= 2; if (a.pool) a.pool *= 2; }
    if (this.counter && (skill || this.cc.counterAll !== false)) pw *= 1 + this.counterPct / 100;
    if (skill && this.specialty && HFH.specMatch(this.specialty, a)) pw *= 1 + (this.cc.specialtyPct[this.specLevel] || 0) / 100;
    const perBlocker = HFH.blockersFactor(this.cc, type, o.multi);
    pw *= perBlocker;
    pw *= a.mult;
    // breakdown for the analysis tools (tools/blocks), only when asked for
    if (this.dbgParts) {
      const cs = (a.offense ? p.sec('Strength') : p.sec('Spirit')) + (a.critStr || 0);
      a.parts = {stat, pct: a.pct, pool: a.pool || 0, extra: pre - stat * a.pct / 100, crit: a.crit, critF: a.crit ? HFH.critFactor(this.cc, type, skill, cs) : 1, blockers: perBlocker,
        tech: 1 + tech / 100, counter: this.counter && (skill || this.cc.counterAll !== false) ? 1 + this.counterPct / 100 : 1, mult: a.mult, power: pw};
    }
    a.power = pw;
    a.quality = a.crit ? 'PERFECT' : 'GOOD';
    // bookkeeping
    this.score += pw; p.stats.power += pw; p.stats.touches++; if (a.crit) p.stats.crits++;
    const key = type + (a.isUlt ? '*' : a.isSkill ? '+' : '');
    p.stats.byType[key] = (p.stats.byType[key] || 0) + pw;
    // every single value per action type (05.11.2026: largest, smallest and average spike): count, sum, smallest, largest
    const st = p.stats.acts[type] = p.stats.acts[type] || {n: 0, sum: 0, min: pw, max: pw}; st.n++; st.sum += pw; if (pw < st.min) st.min = pw; if (pw > st.max) st.max = pw;
    this.actions.push(a.entry = {r: this.rally, t: this.time, who: p.short, type, skill: skill ? skill.name : '', ult: a.isUlt, crit: a.crit, power: Math.round(pw), q: 'NORMAL'});
    this.L(`${p.short}: ${type}${skill ? ' [' + skill.name + (a.isUlt ? ', Ult' : '') + ']' : ''}${a.crit ? ' KRIT' : ''}${o.pool && o.pool.length ? ' (Mehrfach-Block)' : ''} = ${Math.round(pw)}`);
    a.logAt = this.logOn ? this.log.length - 1 : -1; this.markQ(a, a.quality);
    // stamina & time & morale
    this.touchDrain(p, type, skill);
    // a multi-block is one jump: with blockTimeOnce only the leading blocker costs touch time ('sum' mode)
    const sameJump = type === 'block' && this.cc.blockTimeOnce && o.blockers && o.blockers[0] !== p;
    this.spend((sameJump ? 0 : this.cc.time.touch) + (skill ? this.cc.time.skill : 0) + (a.isUlt ? this.cc.time.ult : 0));
    this.addMorale(this.cc.awakening.gainTouch + (skill ? this.cc.awakening.gainSkill : 0));
    if (this.awakening > 0 && !this.permanentAwakening) { this.awakening--; if (this.awakening === 0) this.emit('awakenEnd', {}); }
    p.lastSkillType = skill ? (skill.ctype || type) : p.lastSkillType;
    this.tick('touch');
    this.emit('action', a);
    if (skill) { this.emit('skill', a); if (a.isUlt) this.emit('ult', a); if (skill.after) this.withCur({kind: 'kit', p: skill.p, skill}, () => skill.after(a, this)); }
    this.lastAction = a;
    return a;
  }
  oppTouch(kind) {
    if (this.cc.stamina.countOpp) this.touchDrain(null);
    this.spend(this.cc.time.touch);
    this.emit('oppTouch', {kind});
  }

  // ------------- choices
  // How the game chooses on auto (test, 31.10.2026): first the players who have an Ult for this action ready, among them
  // the one with the highest value for it (block: Block, attack: his attack value, receive: Receive ...). Nobody with a
  // ready Ult: the highest value of all of them. Normal skills do not count for the choice. The value is the current one
  // in the match, with all buffs (the game shows it under "Choose Blocker").
  // A skill that is only "treated as an Ultimate" by another effect does not put its player in front (rule ultPickReal,
  // 4.63.161): Korai (Winter Sports)'s [VERSATILE ATTACKS] with R4. In the game's skill table its three contacts are ordinary
  // skills (EnergyCostList 10000, a real Ultimate such as [DIVINE REFLEXES] or [SCORING MACHINE] has 50000). Test in the
  // Specialty Trial, 14.11.2026: after Korai's serve Iwaizumi (School Festival) received with [DIVINE REFLEXES], although
  // Korai's Receive was higher (12,444 against 9,513) and his Versatile: Receive was ready
  hasUltReady(p, type) { return p.skills.some(s => s.type === type && s.isUlt() && !(s.pickAsSkill && this.cc.ultPickReal !== false) && s.ready()); }
  autoPick(cands, type, val) {
    if (!cands || !cands.length) return null;
    const ult = cands.filter(p => this.hasUltReady(p, type));
    if (type === 'block' && ult.length > 1 && this.cc.blockUltRand) return ult[Math.floor(this.rng() * ult.length)];
    // rule blockLeadNear (4.63.200): nobody has a block Ult ready and the two highest Block values are within this many %: one of
    // the two leads at random (server, 6 CC matches: Kuroo 19, Hirugami 13 of such blocks with nearly equal Block)
    const near = +this.cc.blockLeadNear || 0;
    if (type === 'block' && !ult.length && near > 0 && cands.length > 1) { const sv = cands.map(p => [p, val(p)]).sort((x, y) => y[1] - x[1]); if (sv[1][1] >= sv[0][1] * (1 - near / 100)) return sv[Math.floor(this.rng() * 2)][0]; }
    let best = null, bv = -Infinity;
    for (const p of ult.length ? ult : cands) { const v = val(p); if (v > bv) { bv = v; best = p; } }
    return best;
  }
  // attack value: Quick or Power ATK, as the ready spike Ult or the player's own spike uses it
  spikeVal(p) {
    const u = p.skills.find(s => s.type === 'spike' && s.isUlt() && s.ready());
    return p.stat((u && u.stat) || this.statFor('spike', (u && u.sub) || p.spikeSub || 'power'));
  }
  chooseSetter(exclude) {
    const T = this.team;
    const c = this.court().filter(p => p !== exclude);
    // the setter from the plan ("Zuspieler: Pos 4") is the player who started on that position, or whoever was subbed in for him.
    // He stays the setter after the rotation (up to 4.50 it was whoever stood on position 4 then, after the rotation Tanaka).
    // A libero standing in for him sets in his place, as before.
    if (T.setterSlot && T.setterSlot !== 'auto') {
      const home = +T.setterSlot;
      let s = c.find(p => p.homeSlot === home);
      if (!s && this.libero && c.includes(this.libero) && this.players.some(p => p.replaced && p.homeSlot === home)) s = this.libero;
      if (s) return s;
    }
    // like the game: a ready set Ult first, then the highest Set (a libero only with a set skill)
    const nl = c.filter(p => !p.isLibero || p.hasSkillType('set'));
    // rule setterNoUlt 'rand' (TEST 17.11.2026, server: without a ready set Ult Oikawa set 2.0 and Sugawara 1.7 times per match,
    // not always the higher Set): without a ready set Ult a random one of the setters (position S) on the court
    if (this.cc.setterNoUlt === 'rand' && !nl.some(p => this.hasUltReady(p, 'set'))) { const ss = nl.filter(p => p.role === 'S'); if (ss.length > 1) return ss[Math.floor(this.rng() * ss.length)]; }
    return this.autoPick(nl, 'set', p => p.stat('Set')) || c[0];
  }
  chooseAttacker(setter, also) {
    const c = this.attackCands(setter, also);
    if (!c.length) return null;
    const T = this.team;
    const fin = this.finisherNow(); if (fin) { const f = c.find(p => p.id === fin); if (f) return f; }
    const forced = T.opening && T.opening[this.spikesThisMatch];
    if (forced) { const f = c.find(p => p.id === forced); if (f) return f; }
    // the player set for all further spikes (test, 02.11.2026: like picking him at "Choose Spiker" every time), when he can
    const rest = this.fixedAttacker(c); if (rest) return rest;
    if (T.attackPolicy === 'priority' && T.priority && T.priority.length) {
      for (const id of T.priority) { const f = c.find(p => p.id === id); if (f) return f; }
    }
    // "best": the strongest spike right now (an own choice in the match, not the game's auto choice)
    if (T.attackPolicy === 'best') {
      let best = null, bv = -1;
      for (const p of c) { const v = this.expectSpike(p); if (v > bv) { bv = v; best = p; } }
      return best;
    }
    // auto like the game: a ready spike Ult first, then (rule spikeSkillFirst) a player with a ready spike skill, then the highest
    // attack value (CC captures 17.11.2026: Hirugami's FOLLOW-UP SPIKE took a third of the spikes without Ult, Korai spiked
    // without skill the rest)
    if (this.cc.spikeSkillFirst !== false && !c.some(p => this.hasUltReady(p, 'spike'))) { const sk = c.filter(p => this.readySkills(p, 'spike').length); if (sk.length) return this.autoPick(sk, 'spike', p => this.spikeVal(p)); }
    return this.autoPick(c, 'spike', p => this.spikeVal(p));
  }
  expectSpike(p) {
    const sub = p.spikeSub || 'power';
    const sk = this.pickSkill(p, 'spike', sub);
    const stat = p.stat(sk ? (sk.stat || this.statFor('spike', sk.sub || sub)) : this.statFor('spike', sub));
    let pct = sk ? sk.pct() : 100;
    for (const b of p.buffs) if (b.stat === 'PB' && (!b.filter || b.filter({type: 'spike', sub, actor: p, skill: sk, isUlt: sk && sk.isUlt()}))) pct += b.val * (b.stacks || 1);
    return stat * pct / 100 * (sk && sk.isUlt() ? 1.2 : 1) * (p.front ? 1 : 0.97);
  }
  // receive like the game: only the back row receives (test); among them a ready receive Ult first, then the highest Receive
  // nobody plays the ball twice in a row (test, 02.11.2026): a player who just blocked does not receive the ball that falls behind him
  chooseReceiver(exclude) {
    const ex = exclude || [], back = this.backRow().filter(p => !ex.includes(p)), all = this.court().filter(p => !ex.includes(p));
    return this.autoPick(back.length ? back : all.length ? all : this.court(), 'receive', p => p.stat('Receive'));
  }
  // block: the chosen blocker (his skill is used) like the game, from the front row; the others jump with him
  chooseBlockers() {
    const fr = this.frontRow(); if (!fr.length) return [];
    const r = this.rng(), w = this.cc.blockers;
    let n = r < w[0] ? 1 : r < w[0] + w[1] ? 2 : 3; n = Math.min(n, fr.length);
    const lead = this.fixedBlockLead(fr) || this.autoPick(fr, 'block', p => p.stat('Block'));
    const others = fr.filter(p => p !== lead);
    const mid = others.find(p => p.slot === 3);
    const rest = others.filter(p => p !== mid);
    for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(this.rng() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
    return [lead, ...(mid ? [mid] : []), ...rest].slice(0, n);
  }

  // ------------- phases
  // ------------- decisions
  // Every choice a player could make is a request {kind, ..., def}. The automatic driver answers with def,
  // the play mode lets the user answer. def is always the automatic behaviour.
  readySkills(p, type) {
    return p.skills.filter(s => s.type === type && s.ready()).sort((a, b) => (b.isUlt() - a.isUlt()) || ((b.prio || 0) - (a.prio || 0)) || (b.pct() - a.pct()));
  }
  // a ready skill is always used (no "without skill" in the game); a choice can only name one of the ready skills
  skillOpt(choice, p, type) {
    if (!choice || choice === 'auto') return {};
    if (choice instanceof Skill) return choice.ready() && choice.p === p && (!type || choice.type === type) ? {skill: choice} : {};
    return {};
  }
  drive(g) { let r = g.next(); while (!r.done) r = g.next(this.decide ? this.decide(r.value) : r.value.def); return r.value; }

  // ------------- phases
  *serveG() {
    const server = this.atSlot(1) || this.court()[0];
    const ans = yield {kind: 'serve', actor: server, skills: this.readySkills(server, 'serve'), def: {skill: 'auto', timing: 'NORMAL'}};
    const o = this.skillOpt(ans && ans.skill, server, 'serve');
    const timing = (ans && ans.timing) || 'NORMAL';
    o.mult = (this.cc.qualityMult && this.cc.qualityMult[timing]) || 1; o.timing = timing;
    const a = this.act(server, 'serve', o);
    // a serve fault (some serve skills have a chance to fail, kits set a.extra.fault) gives the opponent the point
    if (a.extra.fault) { this.L('Aufschlagfehler'); return 'opp'; }
    this.nc();
    // opponent serve receive
    const perfect = this.chance(this.cc.pOppPerfectReceive);
    this.oppTouch('receive'); this.emit('oppReceive', {perfect, serve: a});
  }
  // is this spike of ours returned by the AI no matter what (rule firstSpikeReceived)?
  spikeReturned(firstOfMatch) {
    const f = this.cc.firstSpikeReceived;
    // 'opp2' (05.11.2026): the AI returns our spikes until it has attacked twice in the rally. After our serve that is the
    // first spike (the second scores, as in both videos); after its own serve the first two (the third scores: the rally
    // after the point given away, in the friend's video and as the tester describes it)
    // 'prob' (4.63.188, 6 recorded CC matches, 70 rallies): the opponent has attacked twice or more (free balls not counted):
    // our spike scores 92 %; otherwise the 1st spike of the rally 30 % (4 % since 4.63.199) and a later one 100 % (cc.pSpikeScore)
    if (f === 'prob') { const ps = this.cc.pSpikeScore || {first: 0.04, later: 1, opp2: 0.92}; const p = (this.oppRealAtk || 0) >= 2 ? ps.opp2 : this.spikesThisRally === 0 ? ps.first : ps.later; return !this.chance(p); }
    if (f === 'opp2') return this.oppAtkRally < 2;
    if (f === 'rally') return this.spikesThisRally === 0;
    return (f === true || f === 'match') && firstOfMatch;
  }
  // plan "give the first point away" (a friend's CC strategy, video 02.11.2026): the starting server serves once, the first
  // rally is lost, and after the side-out the team has rotated: the player from position 2 serves from then on
  conceding() { return !!this.team.concedeFirst && this.rally === 1 && !this.firstPointDone && this.points.opp === 0 && this.points.us === 0; }
  // how many of our own spikes rally 1 has before the ball is let drop: 0, 1 or 2 (in the game the opponent can also score
  // before the first one, at most 2 are possible, 05.11.2026); plan concedeSpikes 0, 1, 2 or 'rand' (each a third, the default)
  concedeAfter() {
    if (this.concedeK == null) { const c = this.team.concedeSpikes; this.concedeK = c === 0 || c === 1 || c === 2 || c === '0' || c === '1' || c === '2' ? +c : Math.floor(this.rng() * 3); }
    return this.concedeK;
  }
  // the point maker of the plan (e.g. Tanaka makes our 1st or 2nd point): he takes the spike that is going to score
  finisherNow() {
    const T = this.team, id = +T.finisher; if (!id) return 0;
    if (this.points.us + 1 !== (+T.finishPoint || 1) || this.conceding() || this.spikeReturned(this.spikesThisMatch === 0)) return 0;
    return id;
  }
  oppAttack() {
    this.oppAtkRally++;
    // bad opponent receive: the ball flies straight back over the blockers (free ball). Block skills are not used.
    if (this.cc.pOppFreeBall > 0 && this.chance(this.cc.pOppFreeBall)) {
      this.lastOppSpike = null; this.freeBall = true; this.freeBalls = (this.freeBalls || 0) + 1;
      this.L('Gegner nimmt schlecht an, der Ball kommt direkt zurück');
      this.emit('oppFreeBall', {});
      this.nc(); return;
    }
    this.oppRealAtk = (this.oppRealAtk || 0) + 1;
    this.oppTouch('set');
    const crit = this.chance(this.cc.pOppCrit);
    const sub = this.chance(this.cc.pOppQuick) ? 'quick' : 'power';
    this.oppTouch('spike');
    // a spike that costs our leading blocker and our receiver stamina (rule oppDrain, Kyotani of Aoba Johsai)
    const dr = this.cc.oppDrain;
    const drain = dr && +dr.p > 0 && this.chance(+dr.p) ? (+dr.n || 0) + (crit ? +dr.crit || 0 : 0) : 0;
    this.lastOppSpike = {crit, sub, drain};
    this.emit('oppSpike', {crit, sub});
    this.nc();
  }
  // returns 'us' | 'opp' | null (rally continues with our attack)
  *defenseG() {
    const free = !!this.freeBall; this.freeBall = false;
    const spike = free ? {} : this.lastOppSpike || {};
    let blockers = free ? [] : this.chooseBlockers();
    const front = free ? [] : this.frontRow();
    let leadChoice = 'auto';
    if (front.length) {
      const fl = this.fixedBlockLead(blockers);
      const ans = yield {kind: 'block', front, spike, def: {blockers, lead: fl ? {p: fl, skill: 'auto'} : 'auto'}};
      if (ans && ans.blockers) { const ch = ans.blockers.filter((b, i, arr) => front.includes(b) && arr.indexOf(b) === i).slice(0, 3); if (ch.length) blockers = ch; }
      leadChoice = (ans && ans.lead) || 'auto';
    }
    if (blockers.length) {
      // the chosen blocker leads (his skill is used): the player's choice, otherwise like the game on auto
      let lead = null, leadOpt = null;
      if (leadChoice !== 'auto' && leadChoice.p && blockers.includes(leadChoice.p)) { lead = leadChoice.p; leadOpt = this.skillOpt(leadChoice.skill, lead, 'block'); }
      else lead = this.fixedBlockLead(blockers) || this.autoPick(blockers, 'block', p => p.stat('Block'));
      const order = lead ? [lead, ...blockers.filter(b => b !== lead)] : blockers;
      const multi = blockers.length;
      let total = 0; const acts = [];
      this.blockCtx = {blockers: order, multi, spike};
      this.emit('blockStart', this.blockCtx);
      const mode = HFH.blockScoreMode(this.cc);
      if (mode === 'sum') {
        // every blocker blocks on his own and counts (only the leader uses his skill)
        for (let i = 0; i < order.length; i++) {
          const o = {noSkill: i > 0, multi, blockers: order, opp: spike};
          if (i === 0 && leadOpt) Object.assign(o, leadOpt);
          const a = this.act(order[i], 'block', o);
          acts.push(a); total += a.power;
        }
      } else {
        // like the game: one block with one number and one crit mark. With 'pool' the leader's skill % also applies to
        // the Block of the others ("Choose Blocker" values), with 'lead' only to his own. The others only jump with him.
        const fol = order.slice(1);
        const o = {multi, blockers: order, opp: spike, pool: mode === 'pool' ? fol : null};
        if (leadOpt) Object.assign(o, leadOpt);
        const a = this.act(order[0], 'block', o);
        acts.push(a); total += a.power;
        for (const q of fol) this.blockFollow(q, a);
      }
      if (spike.drain) this.oppDrainHit(order[0], spike.drain, 'block');
      const anyCrit = acts.some(a => a.crit);
      const idx = this.blocksThisRally++;
      const pr = HFH.blockProbs(this.cc, idx, anyCrit);
      let res = this.chance(pr.kill) ? 'kill' : this.chance(pr.touch) ? 'touch' : 'miss';
      // a block that "will not lose the point" (bond Halloween: Tsukishima's first block in the round of UNIQUE WEAPON)
      const safe = order.find(q => q.st.hwSafe); if (safe) { safe.st.hwSafe = false; if (res === 'miss') res = 'touch'; }
      if (this.blockCtx.forceNoLoss && res === 'miss') res = 'touch';
      if (this.conceding() && (res === 'kill' || res === 'back')) res = 'touch';
      // block streak (option): the 2nd block of a rally gets the ball when the 1st one did
      if (this.cc.blockStreak && idx === 1 && this.firstBlockHit && res === 'miss') res = 'touch';
      if (idx === 0) this.firstBlockHit = res !== 'miss';
      // a blocked ball can also go back over the net: the opponent receives it and attacks again
      const bb = idx === 0 && this.cc.blockBack1 != null ? +this.cc.blockBack1 : this.cc.blockBack;   // 4.63.199: own value for the 1st block
      if (res === 'touch' && bb > 0 && this.chance(bb)) res = 'back';
      this.blockStats.n++; this.blockStats[res]++; if (idx === 0) { this.blockStats.first++; if (res !== 'miss') this.blockStats.firstHit++; } else { this.blockStats.later++; if (res !== 'miss') this.blockStats.laterHit++; }
      // a block that wins the point or sends the ball back is PERFECT (seen in the game)
      const quality = res === 'kill' || res === 'back' ? 'PERFECT' : res === 'touch' ? 'GOOD' : 'BAD';
      for (const x of acts) this.markQ(x, quality);
      this.emit('blockEnd', {acts, multi, res, quality, total, blockers: order, spike});
      this.blockCtx = null;
      this.lastBlockers = order;
      // a block kill is the block leader's point (in the game Lev TE's Scoring Ace goes to the blocker, feedback
      // 03.11.2026); up to 4.49 a block point had no scorer, so effects for "the player who scores" skipped it
      if (res === 'kill') { if (this.cc.blockScorer !== false) { this.lastScorer = order[0]; this.lastScoreAction = acts[0]; this.lastScoreBlockers = order; } this.nc(); return 'us'; }
      if (res === 'back') { this.nc(); return this.oppReturn(); }
    }
    // free ball: our setter plays it straight away, nobody receives (rule freeNoReceive, CC captures 17.11.2026: 19 of 111 sets
    // came without a receive of ours)
    if (free && this.cc.freeNoReceive !== false) { this.lastBlockers = null; return yield* this.attackG(null, false); }
    // receive
    const rec = this.chooseReceiver(this.lastBlockers);
    this.lastBlockers = null;
    if (!rec) return 'opp';
    const ro = {opp: spike};
    const rs = this.readySkills(rec, 'receive');
    if (rs.length) { const ans = yield {kind: 'receive', actor: rec, skills: rs, spike, free, def: {skill: 'auto'}}; Object.assign(ro, this.skillOpt(ans && ans.skill, rec, 'receive')); }
    const ra = this.act(rec, 'receive', ro);
    if (spike.drain) this.oppDrainHit(rec, spike.drain, 'receive');
    let bad = !free && !ra.crit && this.chance(this.cc.pReceiveBad) && !ra.extra.noLoss && !this.nextReceiveSafe;
    this.nextReceiveSafe = false;
    // giving the first point away: the receive after the opponent's 2nd attack is let drop (no save)
    const giveUp = this.conceding() && this.oppAtkRally >= this.concedeAfter() + 1;
    if (giveUp) { ra.quality = 'BAD'; this.lastReceiveQ = 'BAD'; this.emit('receiveEnd', {a: ra, quality: 'BAD', giveUp: true}); this.markQ(ra, 'BAD'); this.L('Ball fallen gelassen: erster Punkt wird abgegeben (Plan)'); return 'opp'; }
    let rescued = false;
    if (bad) { const ev = {a: ra, rescue: false}; this.emit('receiveBad', ev); if (ev.rescue) { bad = false; rescued = true; } }
    ra.quality = ra.crit || rescued ? 'PERFECT' : bad ? 'BAD' : 'GOOD';
    this.lastReceiveQ = ra.quality;
    const rev = {a: ra, quality: ra.quality}; this.emit('receiveEnd', rev); this.markQ(ra, rev.quality);
    let setterExclude = rec;
    if (bad) {
      // save like the game: a ready save Ult first, then the highest Save
      const savers = this.court().filter(p => p !== rec);
      const sv = this.autoPick(savers, 'save', p => p.stat('Save'));
      if (!sv || this.chance(this.cc.pConcedeOnBad)) return 'opp';
      this.act(sv, 'save'); setterExclude = sv;
    }
    return yield* this.attackG(setterExclude, bad);
  }
  // the plan's fixed attacker (team.attackRest) and block leader (team.blockLead), when they can play the ball now
  fixedAttacker(cands) { const id = +this.team.attackRest; return id ? cands.find(p => p.id === id) || null : null; }
  fixedBlockLead(cands) { const id = +this.team.blockLead; return id ? cands.find(p => p.id === id) || null : null; }
  // a ready dump skill of a front-row setter
  dumpSkill(setter) { return setter && setter.front ? this.pickSkill(setter, 'dump') : null; }
  // does the automatic play use it?
  dumpWanted(setter, dk) {
    if (!this.cc.dumps || !dk) return false;
    const T = this.team;
    if (T.opening && T.opening[this.spikesThisMatch]) return false;
    if (this.finisherNow() && this.court().some(p => p.id === this.finisherNow())) return false;
    if (this.fixedAttacker(this.attackCands(setter))) return false;
    if (dk.isUlt()) return true;
    const others = this.court().filter(p => p !== setter && !p.isLibero);
    return !others.some(p => { const sk = this.pickSkill(p, 'spike'); return sk && sk.isUlt(); });
  }
  attackCands(setter, also) { return this.court().filter(p => p !== setter && p !== also && !p.isLibero && p.role !== 'S' && p.role !== 'Li'); }
  // at most 3 ball contacts per side like in real volleyball (test, 02.11.2026; the block does not count): after a save, which was
  // the 2nd contact, the 3rd one is the attack itself, without a set, and not by the player who saved
  *attackG(exclude, afterSave) {
    const setter = afterSave ? null : this.chooseSetter(exclude);
    const also = afterSave ? exclude : null;
    this.curSetter = setter;
    const dk = afterSave ? null : this.dumpSkill(setter);
    const dumpDef = afterSave ? false : this.dumpWanted(setter, dk);
    const atkDef = this.chooseAttacker(setter, also) || this.court().find(p => !p.isLibero && p !== setter && p !== also) || this.court().find(p => !p.isLibero && p !== also);
    if (!atkDef && !dk) return 'opp';
    const cands = this.attackCands(setter, also);
    const ans = yield {kind: 'attack', setter, cands: cands.length ? cands : (atkDef ? [atkDef] : []), dump: dk || null, setSkills: setter ? this.readySkills(setter, 'set') : [],
      def: {attacker: atkDef, spike: 'auto', set: 'auto', dump: !!dumpDef}};
    if (ans && ans.dump && dk && dk.ready()) return this.dumpPlay(setter, dk);
    const atk = ans && ans.attacker && this.court().includes(ans.attacker) && ans.attacker !== setter && ans.attacker !== also && !ans.attacker.isLibero ? ans.attacker : atkDef;
    if (!atk) return 'opp';
    this.setTarget = atk; this.curSetter = setter;
    const sa = setter ? this.act(setter, 'set', Object.assign({extra: {target: atk}}, this.skillOpt(ans && ans.set, setter, 'set'))) : null;
    if (this.ended) return null;
    this.pendingSet = sa;
    const first = this.spikesThisMatch === 0;
    const returned = this.spikeReturned(first);
    const a = this.act(atk, 'spike', Object.assign({first, extra: {set: sa}}, this.skillOpt(ans && ans.spike, atk, 'spike')));
    this.spikesThisMatch++; this.spikesThisRally++;
    this.pendingSet = null;
    this.nc(); this.oppBlockContact();
    if (returned || this.conceding()) { this.emit('spikeResult', {a, scored: false}); return this.oppReturn(); }
    let scored = this.chance(clamp(this.cc.pSpikePoint * (a.extra.pointMult || 1), 0, 1));
    this.emit('spikeResult', {a, scored});
    if (scored) { this.lastScorer = atk; this.lastScoreAction = a; return 'us'; }
    return this.oppReturn();
  }
  // setter dump: replaces set + spike
  dumpPlay(setter, dk) {
    const first = this.spikesThisMatch === 0;
    const returned = this.spikeReturned(first);
    this.curSetter = setter; this.setTarget = null;
    const a = this.act(setter, 'dump', {skill: dk, first});
    this.spikesThisMatch++; this.spikesThisRally++;
    if (this.ended) return null;
    this.nc(); this.oppBlockContact();
    if (returned || this.conceding()) { this.emit('spikeResult', {a, scored: false}); return this.oppReturn(); }
    const scored = this.chance(clamp(this.cc.pSpikePoint * (a.extra.pointMult || 1), 0, 1));
    this.emit('spikeResult', {a, scored});
    if (scored) { this.lastScorer = setter; this.lastScoreAction = a; return 'us'; }
    return this.oppReturn();
  }
  // the opponent's block goes up against each attack of ours: one more ball contact for the stamina (video 01.11.2026:
  // right after each of Korai's spikes all six bars lost 1 more, also when the spike scored); no time, no other effects
  oppBlockContact() { if (this.cc.oppBlockTouch && this.cc.stamina.countOpp) this.touchDrain(null); }
  // a player who only jumps with the leading blocker: no ball contact of his own (video 01.11.2026: no stamina loss at his
  // portrait, the bars only lose the 1 of the block itself); with blockFollowTouch he counts as one, as up to 4.35
  blockFollow(q, lead) {
    q.stats.follows = (q.stats.follows || 0) + 1;
    this.L(`${q.short}: springt beim Block mit`);
    if (this.cc.blockFollowTouch) {
      this.touchDrain(null);
      this.addMorale(this.cc.awakening.gainTouch);
      if (this.awakening > 0 && !this.permanentAwakening) { this.awakening--; if (this.awakening === 0) this.emit('awakenEnd', {}); }
      this.tick('touch');
    }
    this.emit('blockFollow', {p: q, lead});
  }
  // the opponent's spike takes stamina from our leading blocker or our receiver (rule oppDrain; Video2: "Stamina -10"
  // at Kuroo's and Korai's portraits after Kyotani's Ult)
  oppDrainHit(p, n, role) {
    if (!p || !(n > 0)) return;
    const b = p.stamina; this.drain(p, n);
    this.oppDrains = (this.oppDrains || 0) + 1;
    this.L(`${p.short}: Ausdauer −${b - p.stamina} durch den Gegner-Spike (${role === 'block' ? 'Block' : 'Annahme'})`);
    this.emit('oppDrain', {p, n: b - p.stamina, role});
  }
  oppReturn() {
    this.oppTouch('receive');
    this.emit('oppReceive', {perfect: this.chance(this.cc.pOppPerfectReceive), spike: true});
    this.oppAttack();
    return null; // rally continues on our defense
  }

  *playRallyG(serving) {
    if (this.ended) return;
    this.rally++; this.ncRally = 0; this.lastScorer = null; this.lastScoreAction = null; this.lastScoreBlockers = null; this.servingSide = serving;
    this.blocksThisRally = 0; this.firstBlockHit = false; this.freeBall = false; this.spikesThisRally = 0; this.oppAtkRally = 0; this.oppRealAtk = 0;
    for (const p of this.court()) p.stats.court++; // rallies on the court (06.11.2026, for the Rating-Rechner's order)
    this.emit('turnStart', {rally: this.rally, serving});
    let winner = null;
    if (serving === 'us') { this.pinchServe(); winner = (yield* this.serveG()) || null; if (!winner && !this.ended) this.oppAttack(); }
    else {
      this.oppTouch('serve'); this.nc();
      const rec = this.chooseReceiver();
      let ra = null;
      if (rec) {
        const ro = {serveReceive: true};
        const rs = this.readySkills(rec, 'receive');
        if (rs.length) { const ans = yield {kind: 'receive', actor: rec, skills: rs, serveReceive: true, def: {skill: 'auto'}}; Object.assign(ro, this.skillOpt(ans && ans.skill, rec, 'receive')); }
        ra = this.act(rec, 'receive', ro);
      }
      if (ra) { this.lastReceiveQ = ra.crit ? 'PERFECT' : 'GOOD'; const rev = {a: ra, quality: this.lastReceiveQ, serveReceive: true}; this.emit('receiveEnd', rev); this.markQ(ra, rev.quality); }
      winner = this.ended ? null : yield* this.attackG(rec);
    }
    let guard = 0;
    while (!winner && !this.ended && guard++ < 30) winner = yield* this.defenseG();
    this.finishRally(winner);
  }
  finishRally(winner) {
    if (!winner) winner = this.ended ? null : 'us';
    if (winner === 'us') { this.points.us++; this.score += this.cc.pointBonus || 0; this.addMorale(this.cc.awakening.gainPoint); this.L(`Punkt für uns (${this.points.us}:${this.points.opp})`); this.emit('score', {scorer: this.lastScorer, action: this.lastScoreAction, blockers: this.lastScoreBlockers || null}); }
    else if (winner === 'opp') { this.points.opp++; this.L(`Punkt für Gegner (${this.points.us}:${this.points.opp})`); this.emit('concede', {}); }
    this.emit('turnEnd', {rally: this.rally, winner});
    this.tick('turn');
    if (this.opp.noMoraleTurns > 0) this.opp.noMoraleTurns--;
    // first point lost -> the team rotates once. Like in volleyball the rotation comes with the side-out, when the team wins the
    // serve back: at 0:1 the kick-off lineup is still on the court (a friend, 03.11.2026: "when they score your rotation doesn't
    // change yet, Korai should still be on front for 0-1"). rotateOnSideOut false: right after the lost point (up to 4.50).
    if (!this.firstPointDone && winner) {
      this.firstPointDone = true;
      if (winner === 'opp') { if (this.cc.rotateOnSideOut === false) this.rotate(); else this.rotatePending = true; }
    } else if (this.rotatePending && winner === 'us' && this.servingSide === 'opp') { this.rotatePending = false; this.rotate(); }
    this.autoSwitch();
    this.doSubs();
    if (this.cc.finishLastRally && this.time >= this.cc.duration) this.ended = true;
    if (+this.cc.earlyFinish > 0 && this.points.opp - this.points.us >= +this.cc.earlyFinish) { this.ended = true; this.earlyEnd = true; this.L(`Vorzeitiges Ende: Gegner ${this.points.opp - this.points.us} Punkte vorne (${this.points.us}:${this.points.opp})`); }
    // the pause after a point varies with its animations (10 to 14 s, seen in the game): rallyBreak +- breakSpread
    { const T = this.cc.time, sp = +T.breakSpread || 0; this.spend(+T.rallyBreak + (sp ? (this.rng() * 2 - 1) * sp : 0)); }
    this.nextServe = winner === 'opp' ? 'opp' : 'us';
  }
  playRally(serving) { this.drive(this.playRallyG(serving)); }
  rotate() {
    if (this.rotated) return; this.rotated = true;
    const li = this.libero && this.libero.onCourt ? this.libero : null;
    const rep = li ? this.players.find(p => p.replaced) : null;
    // everybody moves one spot on (the libero too); the player behind the libero moves with him
    for (const p of this.court()) p.slot = p.slot === 1 ? 6 : p.slot - 1;
    if (rep) rep.slot = li.slot;
    this.L(this.cc.rotateOnSideOut === false ? 'Rotation (erster Punkt verloren)' : 'Rotation (Side-out nach dem verlorenen ersten Punkt)');
    this.pinchBack();
    // the libero only plays on 5 and 6: on any other spot the player behind him comes on (applyLibero)
    this.applyLibero();
    this.emit('lineup', {why: 'rotate'});
  }
  // Aufschlag-Voreinstellung (the game's Server Pre-Setting, 06.11.2026; team.serveSub = {out, in}, both of the same position):
  // when the player set there is about to serve, his partner from the bench comes on for the service. At the next rotation
  // he goes back to the bench and the player he served for comes back on his spot (the user: "geht der Spieler, der für den
  // Sub eingewechselt wurde, wieder auf die Bank"). It is not one of the 4 substitutions.
  pinchServe() {
    const ps = this.team.serveSub; if (!ps || !ps.out || !ps.in || this.pinch) return;
    const out = this.byId[+ps.out], inn = this.byId[+ps.in];
    if (!out || !inn || inn === out || out.isLibero || inn.isLibero || out.role !== inn.role) return;
    if (!out.onCourt || out.slot !== 1 || inn.onCourt || inn.replaced || inn.behindLibero) return;
    const slot = out.slot;
    out.onCourt = false; out.slot = null; out.pinchOut = true;
    inn.slot = slot; inn.homeSlot = out.homeSlot; inn.onCourt = true; inn.everOnCourt = true; inn.firstEntry = !inn.wasIn; inn.wasIn = true;
    this.pinch = {out, inn}; this.pinchUsed = (this.pinchUsed || 0) + 1;
    this.L(`Aufschlag-Voreinstellung: ${inn.short} kommt zum Aufschlag für ${out.short}`);
    this.emit('subOut', {p: out, by: inn, pinch: true}); this.emit('subIn', {p: inn, out, first: inn.firstEntry, pinch: true});
    this.emit('lineup', {why: 'pinch'});
  }
  pinchBack() {
    const pc = this.pinch; if (!pc) return; this.pinch = null;
    const {out, inn} = pc; out.pinchOut = false;
    if (!inn.onCourt) return;
    const slot = inn.slot;
    inn.onCourt = false; inn.slot = null;
    out.onCourt = true; out.slot = slot; out.everOnCourt = true;
    this.L(`Aufschlag-Voreinstellung: ${inn.short} geht zurück auf die Bank, ${out.short} kommt wieder`);
    this.emit('subOut', {p: inn, by: out, pinch: true}); this.emit('subIn', {p: out, out: inn, first: false, pinch: true});
  }
  // Auto-Wechsel (the game's Auto Switch, 06.11.2026; team.autoSwitch): after a rally a player on the court whose stamina is
  // below cc.autoSwitchPct % of the maximum is replaced by the player of the same position from the bench with the most stamina
  // (in-game help: "When on-court players lack sufficient Stamina, the players in the same position will automatically be
  // deployed from the Bench"). It counts as one of the substitutions.
  autoSwitch() {
    if (!this.team.autoSwitch) return;
    const lim = (this.cc.autoSwitchPct != null ? +this.cc.autoSwitchPct : 30) / 100 * (this.cc.stamina.max || 100);
    let n = this.subsUsed + (this.team.subs || []).filter(x => x.afterRally === this.rally && !x.done).length + (this.manualSubs || []).length;
    const taken = new Set();
    for (const p of this.court()) {
      if (n >= this.cc.maxSubs) break;
      if (p.isLibero || p.stamina >= lim || (this.pinch && this.pinch.inn === p)) continue;
      const q = this.players.filter(x => !x.onCourt && !x.replaced && !x.behindLibero && !x.isLibero && !x.pinchOut && !taken.has(x) && x.role === p.role && x.stamina >= lim)
        .sort((a, b) => b.stamina - a.stamina)[0];
      if (!q) continue;
      taken.add(q); n++;
      (this.manualSubs = this.manualSubs || []).push({out: p.id, in: q.id, auto: true});
      this.L(`Auto-Wechsel: ${q.short} für ${p.short} (Ausdauer ${Math.round(p.stamina)})`);
    }
  }
  doSubs(manualOnly) {
    const plan = (manualOnly ? [] : (this.team.subs || []).filter(s => s.afterRally === this.rally && !s.done)).concat((this.manualSubs || []).splice(0));
    if (!plan.length) return;
    // a player can come back after he was subbed out (also in the same break): subs that bring on a player who is
    // still on the court go after the others (stable order otherwise)
    const onNow = s => { const q = this.byId[s.in]; return q && (q.onCourt || q.replaced) ? 1 : 0; };
    plan.sort((a, b) => onNow(a) - onNow(b));
    const ins = [];
    for (const s of plan) {
      if (this.subsUsed >= this.cc.maxSubs) break;
      let out = this.byId[s.out]; const inn = this.byId[s.in];
      if (!out || !inn || inn.onCourt || inn.replaced) continue;
      // 19.11.2026 (the user): the libero for a libero from the bench; the new one takes his place (on the court or not) and is the
      // libero from now on (applyLibero below puts him in when the old one was not on the court)
      if (out === this.libero) {
        if (inn.role !== 'Li') continue;
        const was = out.onCourt, sl = out.slot;
        out.onCourt = false; out.slot = null; out.subbedOut = true; out.isLibero = false;
        inn.isLibero = true; this.libero = inn; inn.firstEntry = !inn.wasIn; inn.wasIn = true;
        if (was) { inn.onCourt = true; inn.slot = sl; inn.everOnCourt = true; }
        this.subsUsed++; s.done = true; ins.push({inn, out});
        this.L(`Wechsel: Libero ${inn.short} für Libero ${out.short}`);
        continue;
      }
      // the libero may currently stand in for `out`: in the game the new player only takes over the spot behind the libero
      // and comes on when the libero has to leave (test, 02.11.2026); with subBehindLibero false he comes on at once (up to 4.36.2)
      let slot = out.slot;
      // only a player of the libero's role stays behind him; one of another role comes on at once and the libero leaves
      // (your Video2, 02.11.2026: Tanaka (WS) for Onagawa (OP, libero for OP) played on position 5 at 0:1, before the
      // rotation). subBehindLiberoOtherRole: he stays behind too (4.36.3 to 4.50)
      const sameRole = inn.role === (this.team.liberoFor || 'MB') || !!this.cc.subBehindLiberoOtherRole;
      if (out.replaced && this.cc.subBehindLibero !== false && sameRole) {
        const li = this.libero;
        out.replaced = false; out.onCourt = false; out.slot = null; out.subbedOut = true;
        inn.replaced = true; inn.onCourt = false; inn.slot = li.slot; inn.behindLibero = true; inn.subFor = out; inn.homeSlot = out.homeSlot;
        this.subsUsed++; s.done = true; ins.push({inn, out, behind: true});
        this.L(`Wechsel: ${inn.short} für ${out.short}, bleibt aber hinter Libero ${li.short} (Position ${li.slot})`);
        continue;
      }
      if (out.replaced) { const li = this.libero; slot = li.slot; li.onCourt = false; li.slot = null; out.replaced = false; }
      else if (!out.onCourt) continue;
      out.onCourt = false; out.slot = null; out.subbedOut = true;
      inn.slot = slot; inn.homeSlot = out.homeSlot; inn.onCourt = true; inn.everOnCourt = true; inn.firstEntry = !inn.wasIn; inn.wasIn = true;
      this.subsUsed++; s.done = true; ins.push({inn, out});
      this.L(`Wechsel: ${inn.short} für ${out.short}`);
    }
    for (const x of ins) this.emit('subOut', {p: x.out, by: x.inn});
    for (const x of ins) if (!x.behind) this.emit('subIn', {p: x.inn, out: x.out, first: x.inn.firstEntry});
    this.applyLibero();
    this.emit('lineup', {why: 'subs'});
  }

  // the whole match as a generator for the play mode (yields decisions and rally breaks)
  *runG() {
    for (const p of this.court()) { p.wasIn = true; p.startCourt = true; }
    this.started = true;
    this.emit('matchStart', {});
    if (this.cc.time.start) this.spend(this.cc.time.start);
    let serving = 'us';
    while (!this.ended && this.rally < this.cc.rallyLimit) {
      yield* this.playRallyG(serving);
      serving = this.nextServe || 'us';
      if (!this.ended) yield {kind: 'break', def: {}};
    }
    return this.result();
  }
  run() {
    for (const p of this.court()) { p.wasIn = true; p.startCourt = true; }
    this.started = true;
    this.emit('matchStart', {});
    if (this.cc.time.start) this.spend(this.cc.time.start);
    let serving = 'us';
    while (!this.ended && this.rally < this.cc.rallyLimit) { this.playRally(serving); serving = this.nextServe || 'us'; }
    this.L(`Team Morale im ganzen Match gesammelt: ${Math.round(this.moraleGained || 0)} (${this.awakenCount || 0} Awakenings)`);
    return this.result();
  }
  result() {
    const per = this.players.map(p => ({id: p.id, name: p.name, short: p.short, power: p.stats.power, touches: p.stats.touches, skills: p.stats.skills, ults: p.stats.ults, crits: p.stats.crits, byType: p.stats.byType, acts: p.stats.acts, staminaEnd: p.stamina, kit: p.kitKind, court: p.stats.court, end: !!p.onCourt}));
    const sp = {n: 0, sum: 0, min: 0, max: 0};
    for (const x of per) { const a = x.acts.spike; if (!a) continue; sp.min = sp.n ? Math.min(sp.min, a.min) : a.min; sp.max = Math.max(sp.max, a.max); sp.n += a.n; sp.sum += a.sum; }
    return {score: this.score, rallies: this.rally, points: this.points, time: this.time, per, spikes: sp, morale: {total: this.moraleGained || 0, awake: this.moraleAwake || 0, awakenings: this.awakenCount || 0}, blocks: Object.assign({free: this.freeBalls || 0}, this.blockStats), specialty: this.specialty, specLevel: this.specLevel, specialties: this.specialties, specLevels: this.specLevels, counterSpec: this.counterSpec, counterPct: this.counterPct, countered: this.countered, specCount: this.specCount, log: this.log, actions: this.logOn ? this.actions : null, bonds: this.activeBonds || [], school: this.activeSchool || null, notes: this.notes || []};
  }
}
HFH.Sim = Sim; HFH.Player = Player; HFH.Skill = Skill;

HFH.specMatch = function (spec, a) {
  if (spec === 'power') return a.type === 'spike' && a.sub === 'power';
  // 4.63.181: a skill that is "also treated as a Quick Spike skill" (Korai (Winter Sports)'s [SCORING MACHINE] with a Block or
  // Quick ATK lineup) counts as Quick too. Effect Info in a CC match (17.11.2026, Quick lineup): Korai had [Well-Rounded] at
  // 10 stacks from the 3rd point on; before, the simulator never gave him a stack for his own Ult
  if (spec === 'quick') return a.type === 'spike' && (a.sub === 'quick' || !!(a.skill && a.skill.alsoSub === 'quick'));
  if (spec === 'block') return a.type === 'block';
  if (spec === 'receive') return a.type === 'receive';
  return false;
};
HFH.VERSION_CODE = {'Sakura': 'Sakura', 'After-School': 'AS', 'Blazing Beach': 'BB', 'Fireworks Festival': 'FF', 'Sports Festival': 'SpF', 'School Festival': 'ScF', 'Cleanup': 'Cl', 'Winter Break': 'WB', 'Winter Sports': 'WS', 'Term-End': 'TE', 'Jazz': 'Jazz', 'School Flag': 'Flag', 'Halloween': 'Hw', 'Practice': 'Pr', 'KITAGAWA DAIICHI': 'KD', 'YUKIGAOKA': 'Yuk'};
HFH.GIVEN = ['KORAI', 'ATSUMU', 'OSAMU', 'KENMA', 'LEV', 'DAICHI', 'ASAHI'];
HFH.shortName = function (n) {
  const m = n.match(/^([A-Z'\- ]+?)(?: \((.+)\))?$/);
  if (!m) return n;
  const parts = m[1].trim().split(' ');
  const cap = s => s.split('-').map(w => w.charAt(0) + w.slice(1).toLowerCase()).join('-');
  const given = parts[0], fam = parts.length > 1 ? parts[parts.length - 1] : parts[0];
  const base = HFH.GIVEN.includes(given) ? cap(given) : cap(fam);
  const v = m[2] ? (HFH.VERSION_CODE[m[2]] || m[2]) : '';
  return base + (v ? ' ' + v : '');
};

// ---------------------------------------------------------------- stats from stage tables
// raw: the value with its decimals, as the game's Stats Info shows it (1950.1); the match counts the whole number
// star (2..6, optional): the stats belong to the star stage, not the level (Emder, 17.11.2026: a card can stand on Lv70 with
// 5 or 6 stars). Checked on the server values of a CC match (client 1.1.9): stage = star - 2, stat = base + growth x level
// (5-star Washio Lv70: Quick 1025.7). Without a star the stage switches at the level caps as before (Lv70 = 6 stars).
HFH.baseStats = function (id, lv, raw, star) {
  const t = HFH.DATA.stages[id];
  const out = {};
  if (!t) { for (const s of STATS) out[s] = 1000; return out; }
  const w = [20, 40, 60, 70, 80];
  const map = {Serve: [3, 18], Block: [6, 21], Set: [7, 22], Quick: [4, 19], Power: [5, 20], Save: [9, 24], Receive: [8, 23]};
  if (star != null && +star >= 2) {
    lv = Math.max(1, Math.min(80, Math.round(+lv) || 80));
    const need = HFH.RANK_CAPS ? HFH.RANK_CAPS.filter(c => lv > c).length : 0;
    const s = Math.max(0, Math.min(t.length - 1, Math.max(need, Math.round(+star) - 2)));
    for (const [g, [r, a]] of Object.entries(map)) { const e = t[s][r] + (t[s][a] || 0) * lv; out[g] = raw ? e / 1e4 : Math.floor(e / 1e4); }
    return out;
  }
  for (const [g, [r, a]] of Object.entries(map)) {
    let e = t[0][r] + (t[0][a] || 0), s = 0;
    for (let o = 2; o <= lv; o++) {
      if (w.includes(o) && t[s + 1]) { s += 1; const n = t[s]; e = n[r] + (n[a] || 0) * o; }
      else e += t[s][a] || 0;
    }
    out[g] = raw ? e / 1e4 : Math.floor(e / 1e4);
  }
  return out;
};
HFH.baseSec = function (id) {
  const t = HFH.DATA.stages[id]; const o = {Awareness: 0, Reflex: 0, Strength: 0, Spirit: 0, AtkTech: 0, DefTech: 0};
  if (!t) return o; const l = t[t.length - 1];
  if (l[10]) o.Awareness += l[10] / 100; if (l[11]) o.Strength += l[11] / 100; if (l[12]) o.Spirit += l[12] / 100; if (l[13]) o.Reflex += l[13] / 100;
  return o;
};

})(typeof window !== 'undefined' ? window : globalThis);

// ---- kits_base.js
/* HFH Simulator – kit framework: generic skill parsing + helpers for hand-written kits. */
(function (root) {
'use strict';
const HFH = root.HFH;
HFH.KITS = HFH.KITS || {};

const STAT_WORDS = [
  [/basic stats|base stats/i, 'Basic'], [/power attack|power atk/i, 'Power'], [/quick attack|quick atk/i, 'Quick'],
  [/attack technique|atk technique/i, 'AtkTech'], [/defense technique|def technique/i, 'DefTech'],
  [/awareness/i, 'Awareness'], [/reflex/i, 'Reflex'], [/strength/i, 'Strength'], [/spirit/i, 'Spirit'],
  [/receive/i, 'Receive'], [/block/i, 'Block'], [/serve/i, 'Serve'], [/save/i, 'Save'], [/\bset\b/i, 'Set']
];
HFH.statWord = function (txt) { for (const [re, s] of STAT_WORDS) if (re.test(txt)) return s; return null; };

// detect the action of an active skill from tags and text
HFH.detectAction = function (sk) {
  const tags = sk.tags || [];
  const d = (sk.desc || '');
  const m = d.match(/performs? (?:a|an|one)? ?([A-Za-z\- ]+?) (?:with|skill with)/i);
  const w = m ? m[1].toLowerCase() : '';
  if (/setter dump/.test(w) || tags.includes('Setter Dump')) return {type: 'dump'};
  if (/serve/.test(w)) return {type: 'serve'};
  if (/quick/.test(w) || /freak/.test(w)) return {type: 'spike', sub: 'quick'};
  if (/spike|attack|cross|smash/.test(w)) return {type: 'spike', sub: /quick/.test(w) ? 'quick' : 'power'};
  if (/block/.test(w)) return {type: 'block'};
  if (/receive|dig/.test(w)) return {type: 'receive'};
  if (/save/.test(w)) return {type: 'save'};
  if (/\bset\b/.test(w)) return {type: 'set'};
  if (tags.includes('Serve')) return {type: 'serve'};
  if (tags.includes('Quick Attack')) return {type: 'spike', sub: 'quick'};
  if (tags.includes('Power Attack')) return {type: 'spike', sub: 'power'};
  if (tags.includes('Block')) return {type: 'block'};
  if (tags.includes('Receive')) return {type: 'receive'};
  if (tags.includes('Save')) return {type: 'save'};
  if (tags.includes('Set')) return {type: 'set'};
  return null;
};
// index of the parameter that holds the main power percentage
HFH.powerParamIndex = function (desc) {
  const m = desc.match(/with (?:power equal to )?\{(\d+)\}%/i) || desc.match(/\{(\d+)\}% (?:of )?(?:his |her |their )?[A-Za-z ]*?stat/i);
  return m ? +m[1] : null;
};

// build skills from data for one player
HFH.buildSkills = function (p) {
  const out = [];
  for (const slot of ['S1', 'S2', 'S3', 'S4']) {
    const sk = p.ch.skills[slot]; if (!sk) continue;
    const tags = sk.tags || [];
    const active = slot === 'S4' || tags.includes('Active') || tags.includes('Ultimate');
    if (!active || tags.includes('Passive')) continue;
    const act = HFH.detectAction(sk); if (!act) continue;
    const pi = HFH.powerParamIndex(sk.desc);
    // no cooldown in the data (R and N cards): ultimates 8, block ultimates 12 as on every higher rarity, other actives 6
    const def = {slot, name: sk.name || slot, type: act.type, sub: act.sub, cd: sk.cd || (slot === 'S4' ? (act.type === 'block' && sk.cd == null ? 12 : 8) : 6), ult: slot === 'S4' || tags.includes('Ultimate'),
      pct: pi == null ? () => 150 : () => p.P(slot, pi)};
    const stam = sk.desc.match(/consumes \{(\d+)\} (?:additional|extra) stamina/i);
    if (stam) def.stamina = p.P(slot, +stam[1]);
    else { const st2 = sk.desc.match(/consumes (\d+) (?:additional|extra) stamina/i); if (st2) def.stamina = +st2[1]; }
    out.push(new HFH.Skill(p, def));
  }
  return out;
};

// very small generic parser for unconditional self stat boosts in passive text
HFH.genericPassives = function (p, sim) {
  const n = p.name.replace(/[()]/g, '.');
  for (const slot of ['S1', 'S2', 'S3', 'S4', 'R2', 'R4']) {
    if (!p.has(slot)) continue;
    const sk = p.ch.skills[slot];
    const clauses = sk.desc.replace(/\\n/g, ';').split(/;|\. /);
    const done = new Set();
    for (const c of clauses) if (HFH.genericTeamClause(p, sim, slot, c)) done.add(c);
    for (const c of clauses) {
      if (done.has(c)) continue;
      if (/\bwhen|\bif\b|while|for every|each time|after|during|chance|until|lasting|stack|opponent|your side|your players|teammate/i.test(c)) continue;
      const m = c.match(/(?:increases? (?:the )?(?:equipper's |[A-Z][A-Z'\. \-()]+?'s )?([A-Za-z\/ ]+?)(?: stat| stats)? by \{(\d+)\}%)|(?:'s ([A-Za-z\/ ]+?)(?: stat| stats)? increases? by \{(\d+)\}%)/);
      if (!m) continue;
      const word = m[1] || m[3]; const idx = +(m[2] || m[4]);
      const words = word.split(/ and |\/|, /);
      for (const w of words) { const st = HFH.statWord(w); if (st) sim.addBuff(p, 'gen:' + slot + ':' + st, st, p.P(slot, idx), {src: slot}); }
      const rest = c.slice(c.indexOf(m[0]) + m[0].length);
      for (const mm of rest.matchAll(/(?:,| and) ([A-Za-z\/ ]+?)(?: stat| stats)? by \{(\d+)\}%/g)) { const st = HFH.statWord(mm[1]); if (st) sim.addBuff(p, 'gen:' + slot + ':' + st + ':2', st, p.P(slot, +mm[2]), {src: slot}); }
    }
  }
};

// generic team effects: "While X is on the court / in the front row, increases ... by {n}%"
const ACT_WORD = [[/power spike/i, a => a.type === 'spike' && a.sub === 'power'], [/quick spike/i, a => a.type === 'spike' && a.sub === 'quick'], [/spike/i, a => a.type === 'spike'],
  [/block/i, a => a.type === 'block'], [/receiv/i, a => a.type === 'receive'], [/sav/i, a => a.type === 'save'], [/serv/i, a => a.type === 'serve'], [/set/i, a => a.type === 'set']];
HFH.genericTeamClause = function (p, sim, slot, c) {
  c = c.replace(/[’‘]/g, "'");
  const head = c.match(/^\s*(?:\[L[Vv]\.\{0\}\]:\s*)?While .+? is (on the court|in the front row|in the back row),\s*(.+)$/i);
  if (!head) return false;
  const where = head[1].toLowerCase(), body = head[2];
  if (/\bwhen\b|\bif\b|for every|each time|after|during|chance|until|lasting|stack|opponent|behind|ahead|lead/i.test(body)) return false;
  const selfOk = () => where === 'on the court' ? p.onCourt : where === 'in the front row' ? p.front : p.back;
  const rowOf = t => /back row/i.test(t) ? (q => q.back) : /front row/i.test(t) ? (q => q.front) : (q => q.onCourt);
  const typeOf = t => { const mm = t.match(/(Power|Quick Attack|Quick|Block|Receive|Serve|Set)[- ]type/i); if (!mm) return null; const w = mm[1].toLowerCase().replace(' attack', ''); return q => q.specialty.includes(w); };
  let t = body.match(/^increases the power of ([A-Za-z ]+?) skills used by your ([A-Za-z ]+?-type) players by \{(\d+)\}% of their ([A-Za-z ]+?) stats?\.?\s*$/i);
  if (t) {
    const act = ACT_WORD.find(([re]) => re.test(t[1])), ty = typeOf(t[2]), st = HFH.statWord(t[4]);
    if (act && ty && st) { const f = act[1], idx = +t[3]; sim.on('preAction', a => { if (selfOk() && a.isSkill && ty(a.actor) && f(a)) a.bonus.push({ref: st, pct: p.P(slot, idx)}); }, p); return true; }
  }
  t = body.match(/^increases (?:the )?([A-Za-z\/ ]+?) of your ([A-Za-z ]+?-type) players by \{(\d+)\}%\.?\s*$/i);
  if (t) {
    const ty = typeOf(t[2]); let any = false;
    if (ty) for (const w of t[1].split(/ and |\/|, /)) { const st = HFH.statWord(w); if (!st) continue; any = true; sim.aura({stat: st, val: p.P(slot, +t[3]), mode: 'pct', on: q => selfOk() && q.onCourt && ty(q)}); }
    if (any) return true;
  }
  t = body.match(/^increases ([A-Za-z ]+?) power by \{(\d+)\}% of the [a-z ]+?'s ([A-Za-z ]+?) stats?\.?\s*$/i);
  if (t) {
    const act = ACT_WORD.find(([re]) => re.test(t[1])), st = HFH.statWord(t[3]);
    if (act && st) { const f = act[1], idx = +t[2]; sim.on('preAction', a => { if (selfOk() && a.actor.onCourt && f(a)) a.bonus.push({ref: st, pct: p.P(slot, idx)}); }, p); return true; }
  }
  let m = body.match(/^increases (?:the )?([A-Za-z\/ ]+?) power of (?:your side's |your )?((?:back|front) row )?players by \{(\d+)\}% of their ([A-Za-z ]+?) stats?\.?\s*$/i)
    || body.match(/^increases (?:your side's |your )((?:back|front) row )?(?:players' )?([A-Za-z\/ ]+?) power by \{(\d+)\}% of (?:each player's|their|the [a-z ]+?'s|each [a-z ]+?'s) ([A-Za-z ]+?) stats?\.?\s*$/i);
  if (m) {
    const actW = /power of/i.test(body) ? m[1] : m[2], rowW = /power of/i.test(body) ? (m[2] || '') : (m[1] || '');
    const idx = +m[3], st = HFH.statWord(m[4]); const act = ACT_WORD.find(([re]) => re.test(actW));
    if (!st || !act) return false;
    const who = rowOf(rowW), f = act[1];
    sim.on('preAction', a => { if (selfOk() && who(a.actor) && f(a)) a.bonus.push({ref: st, pct: p.P(slot, idx)}); }, p);
    return true;
  }
  m = body.match(/^increases (?:the )?([A-Za-z\/ ]+?)(?: stats?)? of (?:all )?(?:the )?(players on your side|your side's (?:back|front) row players|your side's players|your players|players on the court)(?: on the court)? by \{(\d+)\}%\.?\s*$/i)
    || body.match(/^increases (your side's |your )((?:back|front) row )?players' ([A-Za-z\/ ]+?)(?: stats?)? by \{(\d+)\}%\.?\s*$/i);
  if (m) {
    const of = /^increases (?:the )?[A-Za-z\/ ]+?(?: stats?)? of /i.test(body);
    const statW = of ? m[1] : m[3], rowW = of ? m[2] : (m[2] || ''), idx = +(of ? m[3] : m[4]);
    const who = rowOf(rowW); let any = false;
    for (const w of statW.split(/ and |\/|, /)) { const st = HFH.statWord(w); if (!st) continue; any = true; sim.aura({stat: st, val: p.P(slot, idx), mode: 'pct', on: q => selfOk() && who(q)}); }
    return any;
  }
  return false;
};

HFH.applyKit = function (p, sim) {
  p.skills = HFH.buildSkills(p);
  const kit = HFH.KITS[p.id];
  if (kit) { p.kitKind = 'full'; kit(HFH.kitApi(p, sim)); }
  else { p.kitKind = 'generic'; HFH.genericPassives(p, sim); }
  // a skill that still needs training (S3 at level 0) cannot be used in the match
  if (p.skillLv && +p.skillLv.S3 === 0) for (const s of p.skills) if (s.slot === 'S3') s.enabled = false;
  // a skill switched off for the skill value panel (cfg.off): its active part is not used either
  if (p.cfg && p.cfg.off) for (const s of p.skills) if (p.cfg.off.includes(s.slot)) s.enabled = false;
  // default attack type for "smart" attacker choice
  if (!p.spikeSub) {
    const sp = p.skills.find(s => s.type === 'spike');
    p.spikeSub = sp ? sp.sub : (p.base.Quick > p.base.Power ? 'quick' : 'power');
  }
};

// ----------------------------------------------------------------- kit API
HFH.kitApi = function (p, sim) {
  const k = {
    p, sim,
    P: (slot, i) => p.P(slot, i),
    has: slot => p.has(slot),
    sk: slot => p.skills.find(s => s.slot === slot),
    on: (evt, fn) => sim.on(evt, fn, p),
    buff: (t, key, stat, val, o) => sim.addBuff(t, key, stat, val, o),
    self: (key, stat, val, o) => sim.addBuff(p, key, stat, val, o),
    pb: (t, key, val, o) => sim.addPB(t, key, val, o),
    aura: (def) => sim.aura({stat: def.stat, val: def.val, mode: def.mode || 'pct', on: q => (!def.when || def.when(q)) && (!def.who || def.who(q)), bench: def.bench}),
    court: () => sim.court(), all: () => sim.players, front: () => sim.frontRow(), back: () => sim.backRow(),
    onc: () => p.onCourt,
    mine: a => a.actor === p,
    skill: (def) => { const s = new HFH.Skill(p, def); p.skills.push(s); return s; },
    replace: (slot, def) => { p.skills = p.skills.filter(s => s.slot !== slot); const s = new HFH.Skill(p, Object.assign({slot}, def)); p.skills.push(s); return s; },
    note: t => p.notes.push(t)
  };
  return k;
};

HFH.isSpike = a => a.type === 'spike';
HFH.isPower = a => a.type === 'spike' && a.sub === 'power';
HFH.isQuick = a => a.type === 'spike' && a.sub === 'quick';
HFH.blockTypes = p => p.specialty.includes('block');
HFH.hasBlockSkill = p => p.skills.some(s => s.type === 'block');
// A block skill for texts like Aone AS's ("your players' block skills ... finish / enter cooldown"): a skill of type block or, with the
// rule blockTagSkills, a skill whose slot has the Block tag in the data. That only adds Korai's Versatile / Omni Attacks: one skill
// with the tags Serve, Receive and Block that the simulator splits into a serve, a receive and a block skill.
HFH.isBlockSkill = (s, sim) => s.type === 'block' || (!!sim && !!sim.cc.blockTagSkills && !!s.p && !!s.p.ch && !!s.p.ch.skills[s.slot] && (s.p.ch.skills[s.slot].tags || []).includes('Block'));

})(typeof window !== 'undefined' ? window : globalThis);

// ---- support.js
/* HFH Simulator – memories, potentials, bonds, schools, coaches. */
(function (root) {
'use strict';
const HFH = root.HFH;
const pv = HFH.pval;
HFH.MEMS = HFH.MEMS || {};
HFH.BONDS = HFH.BONDS || {};

// ------------------------------------------------------------- memories
// Memory level 1 to 80 (4.63.102, game files: table recallingarrt, client BuildRecallingAttr): base stat = start + level x
// growth, with a new start and growth from Lv. 20, 40, 60 and 70. All rarities and all six stats follow the same curve, so
// one factor against Lv. 80 is enough (SP top stat: 155.768 + 80 x 8.537 = 838.7). memory.lv is the tier I to V (the effect),
// memory.level the level; without it Lv. 80. Lv. 60 gives 65 %, Lv. 40 38 %, Lv. 1 9 %.
HFH.MEM_BANDS = [[0, 69.155, 3.492], [20, 72.151, 4.505], [40, 90.895, 5.654], [60, 120.019, 7.028], [70, 155.768, 8.537]];
HFH.memLevelF = function (level) {
  const L = level == null || level === '' || isNaN(+level) ? 80 : Math.max(1, Math.min(80, Math.round(+level)));
  const at = l => { let b = HFH.MEM_BANDS[0]; for (const x of HFH.MEM_BANDS) if (l >= x[0]) b = x; return b[1] + l * b[2]; };
  return at(L) / at(80);
};
HFH.applyMemory = function (p, sim) {
  const mc = p.cfg.memory; if (!mc || !mc.id) return;
  const m = HFH.DATA.memById[mc.id]; if (!m) return;
  const lv = mc.lv || 5;
  p.memory = m; p.memLv = lv;
  // base stats: the builder table is the memory on Lv. 80; below that HFH.memLevelF (4.63.102)
  const vals = HFH.DATA.memBase[m.baseRarity] || HFH.DATA.memBase[m.rarity];
  const order = HFH.DATA.memBase[m.order], mf = HFH.memLevelF(mc.level);
  if (vals && order) order.forEach((st, i) => {
    const v = (vals[i] || 0) * mf;
    if (st === 'PowerQuick') { sim.addBuff(p, 'mem:base:Power', 'Power', v, {mode: 'flat'}); sim.addBuff(p, 'mem:base:Quick', 'Quick', v, {mode: 'flat'}); }
    else sim.addBuff(p, 'mem:base:' + st, st, v, {mode: 'flat'});
  });
  if (m.pos !== p.role) { p.memNote = 'Position passt nicht – nur Grundwerte'; return; }
  const P = i => pv(m.params[i], lv);
  const custom = HFH.MEMS[m.id];
  if (custom) { p.memKind = 'full'; custom(HFH.kitApi(p, sim), P); return; }
  p.memKind = 'generic';
  const clauses = m.desc.replace(/\\n/g, ';').split(/;|\. /);
  for (const c of clauses) {
    if (/\bwhen|\bif\b|while|for every|each time|after|during|chance|until|lasting|stack|opponent|your side|your players|teammate/i.test(c)) continue;
    const mm = c.match(/increases? (?:the )?equipper'?s? ([A-Za-z\/ &]+?)(?: stat| stats)?(?: on sets)? by \{(\d+)\}%/i);
    if (!mm) continue;
    for (const w of mm[1].split(/ and |\/|, | & /)) { const st = HFH.statWord(w); if (st) sim.addBuff(p, 'mem:' + st, st, P(+mm[2])); }
  }
};

// ------------------------------------------------------------- potentials
HFH.POT_SETS = ['Status EnH.', 'Morale Surge', 'Power Vibe', 'Power Rise', 'Precise Serve', 'Precise Set', 'Setter Dump', 'Rapid Quick Attack', 'Sharp Sense', 'Awareness EnH.', 'Precise Block', 'Block Movement', 'Assist Receive', 'Supreme Receive', 'Forceful Guard'];
HFH.POT_MAIN = {
  I: ['Power', 'Quick', 'Set', 'Block', 'Receive'],
  II: ['Power', 'Quick', 'Set', 'Serve', 'Awareness', 'Strength'],
  IV: ['Block', 'Receive', 'Save', 'Reflex', 'Spirit'],
  VI: ['Power', 'Quick', 'Set', 'Block', 'Receive', 'Serve', 'Save', 'AtkTech', 'DefTech']
};
HFH.POT_FIXED = {III: 'Serve', V: 'Receive'};
HFH.POT_SLOTS = ['I', 'II', 'III', 'IV', 'V', 'VI'];
HFH.POT_FLATSLOT = {I: true, III: true, V: true};
// Legendary potentials, read in game on 31.10.2026. Main value at +12: flat slots (I, III, V) 300, basic stats 35 %,
// Strength and Spirit 40 %, Awareness and Reflex 20 %, ATK and DEF Technique 15 %.
// +0 gives a fifth of that and every level adds a fifteenth: value = max * (level + 3) / 15 (e.g. Set 60 / 180 / 300, Serve % 7 / 21 / 35).
HFH.POT_MAINVAL = {pct: 35, Awareness: 20, Strength: 40, Reflex: 20, Spirit: 40, AtkTech: 15, DefTech: 15, flat: 300};
HFH.potMain = (st, lvl, flat) => (flat ? HFH.POT_MAINVAL.flat : (HFH.POT_MAINVAL[st] || HFH.POT_MAINVAL.pct)) * (Math.max(0, Math.min(12, +lvl || 0)) + 3) / 15;
// value of one substat roll; every extra roll adds the same value again (Reflex 1.6 / 3.2 / 4.8 %, never 1.7 %)
HFH.POT_SUB = {flat: 24, pct: 2, Awareness: 1.6, Reflex: 1.6, Strength: 3.2, Spirit: 3.2, AtkTech: 1.2, DefTech: 1.2};
HFH.POT_SEC = ['Awareness', 'Reflex', 'Strength', 'Spirit', 'AtkTech', 'DefTech'];
const SUBRX = /^(Serve|Block|Set|Quick|Power|Save|Receive)(Pct|Flat)$/;
HFH.potSubBase = k => { const m = String(k).match(SUBRX); return m ? (m[2] === 'Pct' ? HFH.POT_SUB.pct : HFH.POT_SUB.flat) : (HFH.POT_SUB[k] || 0); };
HFH.potLvl = (c, slot) => { const l = c && c.lvls && c.lvls[slot] != null ? c.lvls[slot] : (c && c.lvl != null ? c.lvl : 12); return Math.max(0, Math.min(12, Math.round(+l || 0))); };
// rolls per piece: 3 or 4 substats at +0, then one roll at +3, +6, +9 and +12 (a new substat while there are fewer than 4, otherwise +1 on one of them)
HFH.potRollRange = c => { let lo = 0, hi = 0; for (const s of HFH.POT_SLOTS) { const n = Math.floor(HFH.potLvl(c, s) / 3); lo += 3 + n; hi += 4 + n; } return [lo, hi]; };
// substats as roll counts {key: n}; older saves keep totals in c.subs, they are rounded to whole rolls
HFH.potRolls = c => {
  if (!c) return {};
  if (c.rolls) return c.rolls;
  const r = {};
  for (const [k, v] of Object.entries(c.subs || {})) { const b = HFH.potSubBase(k); if (!b) continue; const n = Math.round(+v / b); if (n > 0) r[k] = n; }
  return r;
};
HFH.potMainStat = (c, slot) => slot === 'I' ? (c.I || HFH.setStat(c.set4 || c.set2 || 'Status EnH.')) : (HFH.POT_FIXED[slot] || c[slot] || null);
// main stat of a piece on slot I: fixed by the piece's set, for all 15 sets (from the game, test 31.10.2026)
HFH.POT_SET_MAIN = {'Status EnH.': 'Power', 'Morale Surge': 'Power', 'Power Vibe': 'Power', 'Power Rise': 'Power', 'Precise Serve': 'Set',
  'Precise Set': 'Set', 'Rapid Quick Attack': 'Quick', 'Sharp Sense': 'Quick', 'Block Movement': 'Block', 'Forceful Guard': 'Block',
  'Assist Receive': 'Receive', 'Supreme Receive': 'Receive', 'Precise Block': 'Block', 'Setter Dump': 'Set', 'Awareness EnH.': 'Quick'};
HFH.setStat = set => HFH.POT_SET_MAIN[set] || 'Power';
// Team Cheer: collection Stat Buff (flat, every player) + deployed cheers (+basic stats on all 7, +Team Morale at kick-off)
HFH.applyCheer = function (sim) {
  const c = sim.team.cheer; if (!c) return;
  const buff = c.buff || {}, dep = (c.deploy || []).filter(Boolean);
  const basic = dep.reduce((a, d) => a + (+d.basic || 0), 0), morale = dep.reduce((a, d) => a + (+d.morale || 0), 0);
  for (const p of sim.players) for (const st of HFH.C.STATS) { const v = (+buff[st] || 0) + basic; if (v) sim.addBuff(p, 'cheer:' + st, st, v, {mode: 'flat'}); }
  if (morale > 0) { sim.morale = Math.min(99, sim.morale + morale); sim.cheerMorale = morale; }
  sim.cheerInfo = {basic, morale, deployed: dep.length};
};
// Potentials are entered like the in-game list "Player Potential -> Stat Buff": the totals of all six pieces, main stats and
// substats together, without the 2-/4-set bonuses. Keys: <Stat>Flat and <Stat>Pct for the 7 basic stats, plus Awareness,
// Reflex, Strength, Spirit, AtkTech and DefTech in %.
HFH.POT_BASIC = ['Power', 'Quick', 'Set', 'Serve', 'Receive', 'Block', 'Save'];
HFH.POT_BUFF_KEYS = [...HFH.POT_BASIC.flatMap(s => [s + 'Flat', s + 'Pct']), ...HFH.POT_SEC];
// older saves describe the six pieces (main stat and level per slot, substat rolls); they become the totals the game lists
HFH.potBuff = c => {
  if (!c) return {};
  if (c.buff) return c.buff;
  const out = {}, add = (k, v) => { if (v) out[k] = (out[k] || 0) + v; };
  for (const slot of HFH.POT_SLOTS) {
    const st = HFH.potMainStat(c, slot); if (!st) continue;
    const flat = !!HFH.POT_FLATSLOT[slot];
    add(flat ? st + 'Flat' : HFH.POT_SEC.includes(st) ? st : st + 'Pct', HFH.potMain(st, HFH.potLvl(c, slot), flat));
  }
  for (const [k, cnt] of Object.entries(HFH.potRolls(c))) add(k, HFH.potSubBase(k) * (+cnt || 0));
  for (const k of Object.keys(out)) out[k] = /Flat$/.test(k) ? Math.round(out[k]) : Math.round(out[k] * 10) / 10;
  return out;
};
// Percent values of potentials count on the base value only (mode 'base'), like the Stats Info screen in game.
HFH.applyPotential = function (p, sim) {
  const c = p.cfg.pot; if (!c) return;
  let n = 0;
  for (const [k, v0] of Object.entries(HFH.potBuff(c))) {
    const v = +v0 || 0; if (!v) continue; n++;
    const m = String(k).match(SUBRX);
    if (m) sim.addBuff(p, 'pot:' + m[1] + ':' + n, m[1], v, {mode: m[2] === 'Pct' ? 'base' : 'flat'});
    else if (HFH.POT_SEC.includes(k)) sim.addBuff(p, 'pot:' + k + ':' + n, k, v);
  }
  // set bonuses: from the six pieces of the potential circle (also 2 + 2 + 2), otherwise from the 4-set and the 2-set of the list
  const sets = {};
  if (c.sets) { for (const [s, k] of Object.entries(c.sets)) if (+k >= 2) sets[s] = +k; }
  else { if (c.set4) sets[c.set4] = (sets[c.set4] || 0) + 4; if (c.set2) sets[c.set2] = (sets[c.set2] || 0) + 2; }
  for (const [s, k] of Object.entries(sets)) HFH.potSet(p, sim, s, k);
};
HFH.potSet = function (p, sim, s, n) {
  const on = (e, fn) => sim.on(e, fn, p), me = a => a.actor === p;
  const two = {
    'Precise Serve': ['Set', 15], 'Precise Set': ['Set', 15], 'Power Vibe': ['Power', 15], 'Power Rise': ['Power', 15], 'Rapid Quick Attack': ['Quick', 15], 'Sharp Sense': ['Quick', 15],
    'Precise Block': ['Block', 15], 'Block Movement': ['Block', 15], 'Assist Receive': ['Receive', 15], 'Supreme Receive': ['Receive', 15], 'Morale Surge': ['Power', 15],
    'Awareness EnH.': ['Awareness', 7.5], 'Setter Dump': ['Set', 15], 'Forceful Guard': ['Reflex', 7.5], 'Status EnH.': ['Power', 15]
  }[s];
  if (two) sim.addBuff(p, 'set2:' + s, two[0], two[1], {mode: 'base'});
  if (n < 4) return;
  switch (s) {
    case 'Precise Serve': on('preAction', a => { if (me(a) && a.type === 'serve') a.techAdd = (a.techAdd || 0) + 15, sim.addBuff(p, 'ps4', 'AtkTech', 15, {dur: {touch: 1}}); }); break;
    case 'Precise Set': on('preAction', a => { if (me(a) && a.type === 'set') a.bonus.push({ref: 'Set', pct: 15}); }); break;
    case 'Power Vibe': sim.addBuff(p, 'pv4', 'Awareness', 15); on('preAction', a => { if (me(a) && HFH.isPower(a)) (a.critStr = (a.critStr || 0) + 10); }); break;
    case 'Power Rise': on('preAction', a => { if (me(a) && HFH.isPower(a)) sim.addBuff(p, 'pr4', 'AtkTech', 10, {dur: {nc: 1}}); }); on('score', e => { if (e.scorer === p && e.action && HFH.isPower(e.action)) sim.heal(p, 5, 'Power Rise'); }); break;
    case 'Rapid Quick Attack': on('action', a => { if (me(a) && HFH.isQuick(a)) sim.addBuff(p, 'rq4', 'Quick', 5, {max: 5}); }); break;
    case 'Sharp Sense': sim.addBuff(p, 'ss4', 'Awareness', 15); on('preAction', a => { if (me(a) && HFH.isQuick(a)) (a.critStr = (a.critStr || 0) + 10); }); break;
    case 'Precise Block': on('preAction', a => { if (me(a) && a.type === 'block' && a.opp && a.opp.sub === 'power') a.bonus.push({ref: 'Block', pct: 20}); }); break;
    case 'Block Movement': on('preAction', a => { if (me(a) && a.type === 'block' && sim.frontRow().some(q => q !== p && HFH.blockTypes(q))) a.bonus.push({ref: 'Block', pct: 20}); }); break;
    case 'Assist Receive': on('receiveEnd', e => { if (e.a.actor === p && e.quality === 'PERFECT') sim.nextSpikeBonus = (sim.nextSpikeBonus || 0) + 30; }); break;
    case 'Supreme Receive': on('preAction', a => { if (me(a) && a.type === 'receive' && a.opp && a.opp.sub === 'quick') a.bonus.push({ref: 'Receive', pct: 30}); }); break;
    case 'Morale Surge': on('action', a => { if (me(a) && a.type === 'spike') sim.addMorale(5); }); sim.aura({stat: 'Awareness', val: 10, on: q => q === p && sim.isAwakened()}); sim.aura({stat: 'Strength', val: 20, on: q => q === p && sim.isAwakened()}); break;
    case 'Awareness EnH.': sim.addBuff(p, 'ae4', 'Awareness', 22.5); on('action', a => { if (me(a) && a.crit) { sim.addBuff(p, 'ae4a', 'Awareness', -10, {max: 3}); sim.addBuff(p, 'ae4q', 'Quick', 5, {max: 3}); } }); break;
    case 'Setter Dump': sim.addBuff(p, 'sd4', 'Awareness', 10); on('preAction', a => { if (me(a) && a.type === 'dump') a.critStr = (a.critStr || 0) + 30; }); break;
    case 'Forceful Guard': sim.addBuff(p, 'fg4', 'Spirit', 15); on('action', a => { if (me(a) && a.crit && (a.type === 'receive' || a.type === 'block')) p.st.fgNext = true; }); on('preAction', a => { if (me(a) && (a.isSkill || sim.cc.fgAll) && p.st.fgNext) { a.bonus.push({pct: 20}); p.st.fgNext = false; } }); break;
    case 'Status EnH.': sim.aura({stat: 'Awareness', val: 10, on: q => q === p && q.stamina < 70}); on('heal', e => { if (e.p === p && e.n > 0) sim.addBuff(p, 'se4', 'Strength', 10, {max: 3}); }); break;
  }
};

// ------------------------------------------------------------- bonds
// bonds that only work when all members start the match, never later (08.11.2026, the user: Winter Sports, Korai and
// Hirugami, only works when both start together)
HFH.START_ONLY_BONDS = [1213];
HFH.applyBonds = function (sim) {
  // a libero who is never subbed in ("Libero für: Aus") does not count for bonds, also not later
  const liOff = sim.team.liberoFor === 'off' && sim.libero ? sim.libero : null;
  const starters = new Set(sim.players.filter(p => p.starter && p !== liOff).map(p => p.id));
  const all = new Set(sim.players.filter(p => p !== liOff).map(p => p.id));
  const pool = sim.cc.benchBonds ? all : starters;
  sim.activeBonds = [];
  const meets = (b, has) => b.id === 1183 ? has(5402) && b.chars.filter(c => has(c)).length >= 2 : b.chars.every(c => has(c));
  // A bond works only while all its members stand on the court (the test video "School festival Bond Buff", 03.11.2026: after
  // Ushijima (School Festival) was subbed out, the bond's "Strength&Spirit Stat Up – Player Bond" was gone, although Oikawa and
  // Iwaizumi were still on the court). The bond's handlers, auras, cooldown changes and combo skills check that live; buffs it
  // gives once at activation are taken away while it is off and come back when all members stand on the court again.
  const activate = (b, late) => {
    const star = (sim.team.bondStars && sim.team.bondStars[b.id]) || sim.team.bondStar || 5;
    const fn = HFH.BONDS[b.id];
    sim.activeBonds.push({id: b.id, name: b.name, kind: fn ? 'full' : 'text', late: !!late});
    if (!fn) return;
    const ends = sim.cc.bondsEndOnExit !== false && !sim.cc.benchBonds;
    const live = () => !ends || meets(b, id => sim.players.some(q => q.id === id && q.onCourt));
    const statics = [], before = new Map(sim.players.map(q => [q, q.skills.length]));
    let inAct = true;
    const w = new Proxy(sim, {get(t, k) {
      // a part of a bond that keeps working once the bond has started, also with a member off the court
      if (k === 'always') return t;
      if (k === 'on') return (e, h, o) => t.on(e, (...a) => (live() ? h(...a) : undefined), o);
      if (k === 'aura') return d => { const on0 = d.on; d.on = q => live() && (on0 ? on0(q) : true); return t.aura(d); };
      if (k === 'addCdMod') return (sk, v, src) => sk.cdMods.push({get v() { return live() ? v : 0; }, src});
      if (k === 'addBuff') return (...a) => { if (inAct) statics.push(a); return t.addBuff(...a); };
      const v = t[k]; return typeof v === 'function' ? v.bind(t) : v;
    }});
    sim.withSrc({kind: 'bond', name: b.name}, () => fn(w, i => pv(b.params[i], star), b));
    inAct = false;
    for (const q of sim.players) for (const sk of q.skills.slice(before.get(q))) { const c = sk.cond; sk.cond = (...a) => live() && (!c || c(...a)); }
    if (ends && statics.length) {
      let on = true;
      sim.on('turnStart', () => {
        const now = live(); if (now === on) return; on = now;
        for (const a of statics) { const [p, key] = a; if (!now) p.buffs = p.buffs.filter(x => x.key !== key && !String(x.key).startsWith(key + ':')); else sim.addBuff(...a); }
      });
    }
  };
  const later = [];
  for (const b of HFH.DATA.bonds) {
    if (meets(b, id => pool.has(id))) activate(b);
    else if (sim.cc.bondsOnEntry !== false && !(HFH.START_ONLY_BONDS || []).includes(b.id) && meets(b, id => all.has(id))) later.push(b);
  }
  // for the bond panel: the bonds the libero would bring if he were subbed in
  if (liOff) {
    const withLi = new Set([...pool, liOff.id]);
    sim.liberoOffBonds = HFH.DATA.bonds.filter(b => b.chars.includes(liOff.id) && meets(b, id => withLi.has(id)) && !meets(b, id => pool.has(id))).map(b => b.name);
  }
  // a bond whose members were not all on the court at kick-off starts as soon as they stand on it together, at the start of a
  // rally (a friend's CC video, 02.11.2026: "Competitive Power Up – Source: Term-End" was in the buff window in rally 3 after
  // Kenma TE came on for rally 3, and not in rally 2 while he sat on the bench); since 4.45 it stops when one of them leaves
  if (later.length) sim.on('turnStart', () => {
    for (let i = later.length - 1; i >= 0; i--) {
      const b = later[i];
      if (!meets(b, id => sim.players.some(q => q.id === id && q.onCourt))) continue;
      // its own "at the start of each rally" effects already count for this rally (up to 4.56 only from the next one: the
      // handlers it registers here were not part of this turnStart any more)
      const hs = sim.handlers.turnStart || [], n0 = hs.length;
      later.splice(i, 1); activate(b, true); sim.L(`Bond ${b.name} aktiv (alle Mitglieder auf dem Feld)`);
      const prev = sim.curSrc;
      for (const h of (sim.handlers.turnStart || []).slice(n0)) { sim.curSrc = h.src || prev; h.fn({}, sim); }
      sim.curSrc = prev;
    }
  });
};
HFH.applySchools = function (sim) {
  const cnt = {};
  for (const p of sim.players.filter(p => p.starter)) cnt[p.school] = (cnt[p.school] || 0) + 1;
  const s = Object.keys(cnt).find(k => cnt[k] >= 4 && k !== 'Kamomedai');
  if (!s) return;
  sim.activeSchool = s;
  const all = q => q.onCourt;
  const A = (stat, v) => sim.aura({stat, val: v, on: all});
  switch (s) {
    case 'Karasuno': A('PowerQuick', 10); break;
    case 'Aoba Johsai': A('Power', 15); break;
    case 'Nekoma': A('Receive', 15); break;
    case 'Date Kogyo': A('Block', 15); break;
    case 'Shiratorizawa': A('Awareness', 10); A('Strength', 10); break;
    case 'Fukurodani': sim.on('matchStart', () => sim.addMorale(20)); break;
    case 'Inarizaki': A('AtkTech', 5); A('DefTech', 5); break;
    case 'Johzenji': A('PowerQuick', 5); break;
  }
};

// ------------------------------------------------------------- Rating-Rechner order (06.11.2026)
// Who keeps the court and who scores, from n quick matches of the team (the same team config and rules as „Simulieren“).
// Per player: court = share of the rallies he is on the court, end = share of the matches he is on the court at the end,
// share = his share of the team's score, starter, subbed (a sub takes him out), libero (he starts, but the libero stands
// in his place the whole match). Sorted: first the players on the court at the end of the match (end >= 0.5), then the
// others; in each group the higher score share first. The Rating-Rechner hands its pieces out in this order.
HFH.rcPriority = function (D, team, cc, n, seed) {
  n = n || 30; const acc = {};
  for (let i = 0; i < n; i++) {
    const sim = new HFH.Sim(D, JSON.parse(JSON.stringify(team)), cc || {}, (seed || 7000) + i * 7919, {});
    // ball contacts (12.11.2026, for the priority in the Rating-Rechner): every action of a player (serve, receive, set, spike, block, save)
    const tch = {}; sim.on('action', a => { if (a.actor && a.actor.id != null) tch[a.actor.id] = (tch[a.actor.id] || 0) + 1; });
    const r = sim.run(), tot = r.per.reduce((a, x) => a + (x.power || 0), 0) || 1;
    for (const x of r.per) { const a = acc[x.id] = acc[x.id] || {id: x.id, court: 0, rallies: 0, end: 0, share: 0, touch: 0}; a.court += x.court || 0; a.rallies += r.rallies || 0; a.end += x.end ? 1 : 0; a.share += (x.power || 0) / tot; a.touch += tch[x.id] || 0; }
  }
  const outs = new Set((team.subs || []).map(s => +s.out)), starters = new Set(Object.values(team.slots || {}).filter(Boolean).map(p => +p.id));
  return Object.values(acc).map(a => ({id: a.id, court: a.rallies ? a.court / a.rallies : 0, end: a.end / n, share: a.share / n, touch: a.touch / n,
    starter: starters.has(a.id), subbed: outs.has(a.id), libero: starters.has(a.id) && a.court === 0}))
    .sort((x, y) => ((y.end >= 0.5) - (x.end >= 0.5)) || (y.share - x.share));
};

// ------------------------------------------------------------- collection bonds (hfh-builder: Bonds -> Collection)
// Every bond member with a stat gets +5/7/9/12/15 on it and +1..5 % of the base value (collection level 1..5).
// They belong to the account, so they count without deploying the partners. Each bond has its own level in game
// (on a second account the same player had bonds at level 5 and at level 1). A bond's level: team.collLvs[bondId] (chosen
// by hand, only upwards of a computed level), else team.collAuto[bondId] (from what you own, HFH.collAuto), else team.collLv (default 5, 0 = off).
HFH.collOf = id => (HFH.DATA && HFH.DATA.collections || []).filter(b => b.chars[id]).map(b => ({b, stat: b.chars[id]}));
HFH.collLevel = (team, id) => {
  const per = team && team.collLvs && id != null ? team.collLvs[id] : null;
  const auto = team && team.collAuto && id != null ? team.collAuto[id] : null;
  // computed from your players (stars) first, like the resonance (09.11.2026). A level by hand where nothing is computed,
  // and above a computed level from 1 up (4.63.124: right after a rank-up the computed level can be one too low); a bond
  // computed as 0 (a member you do not own) stays off. 4.63.180: unless the level was read by the bot in the Bond Gallery
  // (team.collScan): a scan of only the players from Lv.40 on leaves the low cards out, so their bonds came out as 0
  // although they are on in the game (second account, 17.11.2026). A level chosen by hand still does not switch one on.
  const hasA = auto != null && auto !== '', hasP = per != null && per !== '';
  const v = hasA ? ((+auto > 0 || team.collScan) && hasP ? Math.max(+auto, +per) : auto) : hasP ? per : team && team.collLv;
  return v == null || v === '' ? 5 : Math.max(0, Math.min(5, Math.round(+v || 0)));
};
// Levels from what you own (06.11.2026): a bond counts once you own all its members ("receives stat bonuses by obtaining
// all players in a bond group"; JP guide: 「該当するメンバー全員を獲得すると解放される」), and its level follows the lowest
// rank among them: rank 2 (as from the gacha) Lv 1, all members rank 3 Lv 2, rank 4 Lv 3, rank 5 Lv 4, rank 6 Lv 5
// (JP guide on bond levels: 「該当するメンバー全員がランク3になるとLv.2に、…ランク6になるとLv.5に上がる」).
// The simulator stores a player's level, not his rank. Each rank caps the level (rank 2 Lv 20, 3 Lv 40, 4 Lv 60,
// 5 Lv 70, 6 Lv 80), so a level above a cap needs the next rank: Lv 1-20 -> bond Lv 1, 21-40 -> 2, 41-60 -> 3,
// 61-70 -> 4, 71-80 -> 5. Right after a rank-up the level still sits on the old cap (20/40/60/70); then the
// level says one rank too few, and a level chosen by hand (team.collLvs) fixes that bond.
HFH.RANK_CAPS = [20, 40, 60, 70];
HFH.bondLvOf = lv => 1 + HFH.RANK_CAPS.filter(c => +lv > c).length;
// lvOf(charId): the level of that character if you own him, else null. Returns {bondId: 0..5} for every collection bond.
HFH.collAuto = lvOf => {
  const o = {};
  for (const b of (HFH.DATA && HFH.DATA.collections) || []) {
    let L = 5;
    for (const id of Object.keys(b.chars)) {
      const lv = lvOf(+id);
      if (lv == null || lv === false) { L = 0; break; }
      L = Math.min(L, HFH.bondLvOf(lv));
    }
    o[b.id] = L;
  }
  return o;
};
// Bond level from the stars (rank) like in the game (Emder, 09.11.2026): the lowest stars among the members, 2 stars Lv 1 ...
// 6 stars Lv 5. Without stars (old scan, player added by hand) the level is estimated from the player level as above.
HFH.bondLvOfStars = st => Math.max(1, Math.min(5, Math.round(+st) - 1));
HFH.collAutoFrom = memberOf => {
  const o = {};
  for (const b of (HFH.DATA && HFH.DATA.collections) || []) {
    let L = 5;
    for (const id of Object.keys(b.chars)) {
      const m = memberOf(+id);
      if (!m) { L = 0; break; }
      L = Math.min(L, +m.stars > 0 ? HFH.bondLvOfStars(m.stars) : HFH.bondLvOf(m.lv || 1));
    }
    o[b.id] = L;
  }
  return o;
};
HFH.collBonus = (L, base) => { const t = HFH.DATA.collLevels; return L && t ? t.flat[L] + base * t.pct[L] / 100 : 0; };
HFH.applyCollection = function (p, sim) {
  const t = HFH.DATA.collLevels; if (!t) return;
  for (const {b, stat} of HFH.collOf(p.id)) {
    const L = HFH.collLevel(sim.team, b.id); if (!L) continue;
    sim.addBuff(p, 'coll:' + b.id, stat, t.flat[L], {mode: 'flat'});
    sim.addBuff(p, 'collp:' + b.id, stat, t.pct[L], {mode: 'base'});
  }
};
// Skill Resonance: basic stats in %, on the base value. The tier comes from the skill levels (HFH.resFromSkills), the
// tiers and the bonus per tier depend on the rarity (HFH.RES_RULES in engine.js): SP and UR +13 %, SSR +10 %, SR +6 % on
// I, III and V (II and IV are the R2/R4 skill effects, VI gives nothing), N +2 % on each of its three tiers, R estimated +4 %.
HFH.resPct = rarity => Math.max(...HFH.resRule(rarity).basic);
HFH.resBasic = (R, rarity) => HFH.resRule(rarity).basic.slice(0, Math.max(0, +R || 0)).reduce((a, v) => a + v, 0);
HFH.applyResonance = function (p, sim) { const v = HFH.resBasic(p.R, p.rarity); if (v) sim.addBuff(p, 'res:basic', 'Basic', v, {mode: 'base'}); };
// Training (4.63.100, game files): table train, one row per card and step. Steps 1 to 6 give stats, step 7 unlocks the
// training skill S3 (skilllist unlockcondition "2,7"); the client adds the steps in order up to the card's training level
// (PlayerAttributeUtility.BuildTrainAttr): a flat value on a basic stat, +6.5 % of the white value (attribute ids 200+),
// or +5 points on a bonus stat. So a card whose S3 is unlocked has all six. Checked on Stats Info of Korai (Winter Sports),
// 11.11.2026, training complete: with these values the four trained stats leave the same small rest as the three
// untrained ones (60 to 160), with the old estimate they were 270 to 450 short. The old estimate: +4.4 % on every basic
// stat for SP only, fitted on 6 SP players (31.10.2026); it stays for SP cards the game files do not have.
// Applied from R up (4.63.102; R cards have the lock too, screenshot Narita 11.11.2026: "Training Required", Serve +158).
// S3 unlocked (level > 0): all six steps. S3 locked: the first cfg.train steps (0 to 6, default 0). N cards have no training.
// Rule "training" switches it off. [stat, value, mode]: 'flat' = points, 'base' = % of the white value.
HFH.TRAIN = {
  1101: [['Block', 220, 'flat'], ['Receive', 220, 'flat'], ['Power', 6.5, 'base'], ['Serve', 220, 'flat'], ['Power', 220, 'flat'], ['Receive', 6.5, 'base']],
  1102: [['Power', 186, 'flat'], ['Serve', 186, 'flat'], ['Set', 6.5, 'base'], ['Block', 186, 'flat'], ['Set', 186, 'flat'], ['Serve', 6.5, 'base']],
  1103: [['Receive', 220, 'flat'], ['Power', 220, 'flat'], ['Serve', 6.5, 'base'], ['Block', 220, 'flat'], ['Serve', 220, 'flat'], ['Power', 6.5, 'base']],
  1104: [['Set', 220, 'flat'], ['Receive', 220, 'flat'], ['Save', 6.5, 'base'], ['Reflex', 5, 'flat'], ['Save', 220, 'flat'], ['Receive', 6.5, 'base']],
  1105: [['Block', 220, 'flat'], ['Power', 220, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 220, 'flat'], ['Receive', 220, 'flat'], ['Power', 6.5, 'base']],
  1106: [['Block', 186, 'flat'], ['Receive', 186, 'flat'], ['Power', 6.5, 'base'], ['Serve', 186, 'flat'], ['Power', 186, 'flat'], ['Receive', 6.5, 'base']],
  1107: [['Receive', 158, 'flat'], ['Power', 158, 'flat'], ['Serve', 6.5, 'base'], ['Block', 158, 'flat'], ['Serve', 158, 'flat'], ['Power', 6.5, 'base']],
  1108: [['Serve', 158, 'flat'], ['Block', 158, 'flat'], ['Quick', 6.5, 'base'], ['Receive', 158, 'flat'], ['Quick', 158, 'flat'], ['Block', 6.5, 'base']],
  1109: [['Quick', 250, 'flat'], ['Set', 250, 'flat'], ['Serve', 6.5, 'base'], ['Block', 250, 'flat'], ['Serve', 250, 'flat'], ['Set', 6.5, 'base']],
  1110: [['Save', 220, 'flat'], ['Quick', 220, 'flat'], ['Block', 6.5, 'base'], ['Receive', 220, 'flat'], ['Block', 220, 'flat'], ['Quick', 6.5, 'base']],
  1111: [['Serve', 220, 'flat'], ['Block', 220, 'flat'], ['Quick', 6.5, 'base'], ['Receive', 220, 'flat'], ['Quick', 220, 'flat'], ['Block', 6.5, 'base']],
  1112: [['Quick', 186, 'flat'], ['Serve', 186, 'flat'], ['Set', 6.5, 'base'], ['Block', 186, 'flat'], ['Set', 186, 'flat'], ['Serve', 6.5, 'base']],
  1131: [['Block', 186, 'flat'], ['Receive', 186, 'flat'], ['Power', 6.5, 'base'], ['Serve', 186, 'flat'], ['Power', 186, 'flat'], ['Receive', 6.5, 'base']],
  1133: [['Receive', 186, 'flat'], ['Power', 186, 'flat'], ['Serve', 6.5, 'base'], ['Block', 186, 'flat'], ['Serve', 186, 'flat'], ['Power', 6.5, 'base']],
  1134: [['Set', 186, 'flat'], ['Receive', 186, 'flat'], ['Save', 6.5, 'base'], ['Reflex', 5, 'flat'], ['Save', 186, 'flat'], ['Receive', 6.5, 'base']],
  1135: [['Block', 186, 'flat'], ['Power', 186, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 186, 'flat'], ['Receive', 186, 'flat'], ['Power', 6.5, 'base']],
  1136: [['Block', 158, 'flat'], ['Receive', 158, 'flat'], ['Power', 6.5, 'base'], ['Serve', 158, 'flat'], ['Power', 158, 'flat'], ['Receive', 6.5, 'base']],
  1139: [['Quick', 220, 'flat'], ['Set', 220, 'flat'], ['Serve', 6.5, 'base'], ['Block', 220, 'flat'], ['Serve', 220, 'flat'], ['Set', 6.5, 'base']],
  1140: [['Save', 186, 'flat'], ['Quick', 186, 'flat'], ['Block', 6.5, 'base'], ['Receive', 186, 'flat'], ['Block', 186, 'flat'], ['Quick', 6.5, 'base']],
  1141: [['Serve', 186, 'flat'], ['Block', 186, 'flat'], ['Quick', 6.5, 'base'], ['Receive', 186, 'flat'], ['Quick', 186, 'flat'], ['Block', 6.5, 'base']],
  1142: [['Quick', 158, 'flat'], ['Serve', 158, 'flat'], ['Set', 6.5, 'base'], ['Block', 158, 'flat'], ['Set', 158, 'flat'], ['Serve', 6.5, 'base']],
  1201: [['Power', 250, 'flat'], ['Serve', 250, 'flat'], ['Set', 6.5, 'base'], ['Block', 250, 'flat'], ['Set', 250, 'flat'], ['Serve', 6.5, 'base']],
  1202: [['Serve', 186, 'flat'], ['Block', 186, 'flat'], ['Quick', 6.5, 'base'], ['Receive', 186, 'flat'], ['Quick', 186, 'flat'], ['Block', 6.5, 'base']],
  1203: [['Block', 186, 'flat'], ['Receive', 186, 'flat'], ['Power', 6.5, 'base'], ['Serve', 186, 'flat'], ['Power', 186, 'flat'], ['Receive', 6.5, 'base']],
  1204: [['Block', 220, 'flat'], ['Power', 220, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 220, 'flat'], ['Receive', 220, 'flat'], ['Power', 6.5, 'base']],
  1206: [['Power', 186, 'flat'], ['Serve', 186, 'flat'], ['Set', 6.5, 'base'], ['Block', 186, 'flat'], ['Set', 186, 'flat'], ['Serve', 6.5, 'base']],
  1207: [['Set', 186, 'flat'], ['Receive', 186, 'flat'], ['Save', 6.5, 'base'], ['Reflex', 5, 'flat'], ['Save', 186, 'flat'], ['Receive', 6.5, 'base']],
  1212: [['Save', 186, 'flat'], ['Quick', 186, 'flat'], ['Block', 6.5, 'base'], ['Receive', 186, 'flat'], ['Block', 186, 'flat'], ['Quick', 6.5, 'base']],
  1213: [['Block', 186, 'flat'], ['Power', 186, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 186, 'flat'], ['Receive', 186, 'flat'], ['Power', 6.5, 'base']],
  1216: [['Receive', 220, 'flat'], ['Power', 220, 'flat'], ['Serve', 6.5, 'base'], ['Block', 220, 'flat'], ['Serve', 220, 'flat'], ['Power', 6.5, 'base']],
  1231: [['Power', 220, 'flat'], ['Serve', 220, 'flat'], ['Set', 6.5, 'base'], ['Block', 220, 'flat'], ['Set', 220, 'flat'], ['Serve', 6.5, 'base']],
  1234: [['Block', 186, 'flat'], ['Power', 186, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 186, 'flat'], ['Receive', 186, 'flat'], ['Power', 6.5, 'base']],
  1246: [['Receive', 186, 'flat'], ['Power', 186, 'flat'], ['Serve', 6.5, 'base'], ['Block', 186, 'flat'], ['Serve', 186, 'flat'], ['Power', 6.5, 'base']],
  1301: [['Serve', 250, 'flat'], ['Block', 250, 'flat'], ['Quick', 6.5, 'base'], ['Receive', 250, 'flat'], ['Quick', 250, 'flat'], ['Block', 6.5, 'base']],
  1302: [['Block', 186, 'flat'], ['Receive', 186, 'flat'], ['Power', 6.5, 'base'], ['Serve', 186, 'flat'], ['Power', 186, 'flat'], ['Receive', 6.5, 'base']],
  1303: [['Set', 220, 'flat'], ['Receive', 220, 'flat'], ['Save', 6.5, 'base'], ['Reflex', 5, 'flat'], ['Save', 220, 'flat'], ['Receive', 6.5, 'base']],
  1304: [['Block', 186, 'flat'], ['Power', 186, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 186, 'flat'], ['Receive', 186, 'flat'], ['Power', 6.5, 'base']],
  1305: [['Block', 220, 'flat'], ['Set', 220, 'flat'], ['Power', 6.5, 'base'], ['Serve', 220, 'flat'], ['Power', 220, 'flat'], ['Set', 6.5, 'base']],
  1306: [['Block', 186, 'flat'], ['Power', 186, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 186, 'flat'], ['Receive', 186, 'flat'], ['Power', 6.5, 'base']],
  1307: [['Serve', 186, 'flat'], ['Block', 186, 'flat'], ['Quick', 6.5, 'base'], ['Receive', 186, 'flat'], ['Quick', 186, 'flat'], ['Block', 6.5, 'base']],
  1309: [['Power', 186, 'flat'], ['Serve', 186, 'flat'], ['Set', 6.5, 'base'], ['Block', 186, 'flat'], ['Set', 186, 'flat'], ['Serve', 6.5, 'base']],
  1311: [['Serve', 220, 'flat'], ['Block', 220, 'flat'], ['Quick', 6.5, 'base'], ['Receive', 220, 'flat'], ['Quick', 220, 'flat'], ['Block', 6.5, 'base']],
  1312: [['Set', 158, 'flat'], ['Receive', 158, 'flat'], ['Save', 6.5, 'base'], ['Reflex', 5, 'flat'], ['Save', 158, 'flat'], ['Receive', 6.5, 'base']],
  1331: [['Serve', 220, 'flat'], ['Block', 220, 'flat'], ['Quick', 6.5, 'base'], ['Receive', 220, 'flat'], ['Quick', 220, 'flat'], ['Block', 6.5, 'base']],
  1333: [['Set', 186, 'flat'], ['Receive', 186, 'flat'], ['Save', 6.5, 'base'], ['Reflex', 5, 'flat'], ['Save', 186, 'flat'], ['Receive', 6.5, 'base']],
  1335: [['Block', 186, 'flat'], ['Set', 186, 'flat'], ['Power', 6.5, 'base'], ['Serve', 186, 'flat'], ['Power', 186, 'flat'], ['Set', 6.5, 'base']],
  1341: [['Serve', 186, 'flat'], ['Block', 186, 'flat'], ['Quick', 6.5, 'base'], ['Receive', 186, 'flat'], ['Quick', 186, 'flat'], ['Block', 6.5, 'base']],
  1401: [['Block', 158, 'flat'], ['Power', 158, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 158, 'flat'], ['Receive', 158, 'flat'], ['Power', 6.5, 'base']],
  1403: [['Serve', 158, 'flat'], ['Block', 158, 'flat'], ['Quick', 6.5, 'base'], ['Receive', 158, 'flat'], ['Quick', 158, 'flat'], ['Block', 6.5, 'base']],
  1404: [['Block', 158, 'flat'], ['Receive', 158, 'flat'], ['Power', 6.5, 'base'], ['Serve', 158, 'flat'], ['Power', 158, 'flat'], ['Receive', 6.5, 'base']],
  1405: [['Block', 158, 'flat'], ['Power', 158, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 158, 'flat'], ['Receive', 158, 'flat'], ['Power', 6.5, 'base']],
  1409: [['Block', 158, 'flat'], ['Set', 158, 'flat'], ['Power', 6.5, 'base'], ['Serve', 158, 'flat'], ['Power', 158, 'flat'], ['Set', 6.5, 'base']],
  1410: [['Save', 158, 'flat'], ['Quick', 158, 'flat'], ['Block', 6.5, 'base'], ['Receive', 158, 'flat'], ['Block', 158, 'flat'], ['Quick', 6.5, 'base']],
  1412: [['Set', 158, 'flat'], ['Receive', 158, 'flat'], ['Save', 6.5, 'base'], ['Reflex', 5, 'flat'], ['Save', 158, 'flat'], ['Receive', 6.5, 'base']],
  1501: [['Serve', 186, 'flat'], ['Block', 186, 'flat'], ['Quick', 6.5, 'base'], ['Receive', 186, 'flat'], ['Quick', 186, 'flat'], ['Block', 6.5, 'base']],
  1502: [['Power', 186, 'flat'], ['Set', 186, 'flat'], ['Serve', 6.5, 'base'], ['Block', 186, 'flat'], ['Serve', 186, 'flat'], ['Set', 6.5, 'base']],
  1503: [['Block', 220, 'flat'], ['Power', 220, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 220, 'flat'], ['Receive', 220, 'flat'], ['Power', 6.5, 'base']],
  1506: [['Serve', 220, 'flat'], ['Block', 220, 'flat'], ['Power', 6.5, 'base'], ['Receive', 220, 'flat'], ['Power', 220, 'flat'], ['Block', 6.5, 'base']],
  1507: [['Serve', 220, 'flat'], ['Block', 220, 'flat'], ['Quick', 6.5, 'base'], ['Receive', 220, 'flat'], ['Quick', 220, 'flat'], ['Block', 6.5, 'base']],
  1508: [['Block', 158, 'flat'], ['Power', 158, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 158, 'flat'], ['Receive', 158, 'flat'], ['Power', 6.5, 'base']],
  1511: [['Save', 158, 'flat'], ['Quick', 158, 'flat'], ['Block', 6.5, 'base'], ['Receive', 158, 'flat'], ['Block', 158, 'flat'], ['Quick', 6.5, 'base']],
  1512: [['Block', 186, 'flat'], ['Power', 186, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 186, 'flat'], ['Receive', 186, 'flat'], ['Power', 6.5, 'base']],
  1513: [['Set', 158, 'flat'], ['Receive', 158, 'flat'], ['Save', 6.5, 'base'], ['Reflex', 5, 'flat'], ['Save', 158, 'flat'], ['Receive', 6.5, 'base']],
  1527: [['Block', 220, 'flat'], ['Set', 220, 'flat'], ['Power', 6.5, 'base'], ['Serve', 220, 'flat'], ['Power', 220, 'flat'], ['Set', 6.5, 'base']],
  1533: [['Block', 186, 'flat'], ['Power', 186, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 186, 'flat'], ['Receive', 186, 'flat'], ['Power', 6.5, 'base']],
  1536: [['Serve', 186, 'flat'], ['Block', 186, 'flat'], ['Power', 6.5, 'base'], ['Receive', 186, 'flat'], ['Power', 186, 'flat'], ['Block', 6.5, 'base']],
  1537: [['Serve', 186, 'flat'], ['Block', 186, 'flat'], ['Quick', 6.5, 'base'], ['Receive', 186, 'flat'], ['Quick', 186, 'flat'], ['Block', 6.5, 'base']],
  1557: [['Block', 186, 'flat'], ['Set', 186, 'flat'], ['Power', 6.5, 'base'], ['Serve', 186, 'flat'], ['Power', 186, 'flat'], ['Set', 6.5, 'base']],
  1601: [['Receive', 250, 'flat'], ['Power', 250, 'flat'], ['Serve', 6.5, 'base'], ['Block', 250, 'flat'], ['Serve', 250, 'flat'], ['Power', 6.5, 'base']],
  1603: [['Power', 220, 'flat'], ['Serve', 220, 'flat'], ['Set', 6.5, 'base'], ['Block', 220, 'flat'], ['Set', 220, 'flat'], ['Serve', 6.5, 'base']],
  1604: [['Block', 220, 'flat'], ['Power', 220, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 220, 'flat'], ['Receive', 220, 'flat'], ['Power', 6.5, 'base']],
  1605: [['Serve', 220, 'flat'], ['Block', 220, 'flat'], ['Quick', 6.5, 'base'], ['Receive', 220, 'flat'], ['Quick', 220, 'flat'], ['Block', 6.5, 'base']],
  1608: [['Block', 220, 'flat'], ['Power', 220, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 220, 'flat'], ['Receive', 220, 'flat'], ['Power', 6.5, 'base']],
  1610: [['Power', 220, 'flat'], ['Set', 220, 'flat'], ['Serve', 6.5, 'base'], ['Block', 220, 'flat'], ['Serve', 220, 'flat'], ['Set', 6.5, 'base']],
  1612: [['Serve', 186, 'flat'], ['Block', 186, 'flat'], ['Quick', 6.5, 'base'], ['Receive', 186, 'flat'], ['Quick', 186, 'flat'], ['Block', 6.5, 'base']],
  1614: [['Set', 220, 'flat'], ['Receive', 220, 'flat'], ['Save', 6.5, 'base'], ['Reflex', 5, 'flat'], ['Save', 220, 'flat'], ['Receive', 6.5, 'base']],
  1702: [['Serve', 220, 'flat'], ['Block', 220, 'flat'], ['Quick', 6.5, 'base'], ['Receive', 220, 'flat'], ['Quick', 220, 'flat'], ['Block', 6.5, 'base']],
  1703: [['Block', 186, 'flat'], ['Power', 186, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 186, 'flat'], ['Receive', 186, 'flat'], ['Power', 6.5, 'base']],
  1704: [['Receive', 250, 'flat'], ['Power', 250, 'flat'], ['Serve', 6.5, 'base'], ['Block', 250, 'flat'], ['Serve', 250, 'flat'], ['Power', 6.5, 'base']],
  1705: [['Power', 220, 'flat'], ['Set', 220, 'flat'], ['Serve', 6.5, 'base'], ['Block', 220, 'flat'], ['Serve', 220, 'flat'], ['Set', 6.5, 'base']],
  1707: [['Save', 220, 'flat'], ['Power', 220, 'flat'], ['Block', 6.5, 'base'], ['Receive', 220, 'flat'], ['Block', 220, 'flat'], ['Power', 6.5, 'base']],
  1711: [['Set', 220, 'flat'], ['Receive', 220, 'flat'], ['Save', 6.5, 'base'], ['Reflex', 5, 'flat'], ['Save', 220, 'flat'], ['Receive', 6.5, 'base']],
  1712: [['Serve', 158, 'flat'], ['Block', 158, 'flat'], ['Quick', 6.5, 'base'], ['Receive', 158, 'flat'], ['Quick', 158, 'flat'], ['Block', 6.5, 'base']],
  2001: [['Block', 158, 'flat'], ['Receive', 158, 'flat'], ['Power', 6.5, 'base'], ['Serve', 158, 'flat'], ['Power', 158, 'flat'], ['Receive', 6.5, 'base']],
  2021: [['Block', 158, 'flat'], ['Power', 158, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 158, 'flat'], ['Receive', 158, 'flat'], ['Power', 6.5, 'base']],
  2201: [['Receive', 220, 'flat'], ['Power', 220, 'flat'], ['Serve', 6.5, 'base'], ['Block', 220, 'flat'], ['Serve', 220, 'flat'], ['Power', 6.5, 'base']],
  2202: [['Serve', 158, 'flat'], ['Block', 158, 'flat'], ['Quick', 6.5, 'base'], ['Receive', 158, 'flat'], ['Quick', 158, 'flat'], ['Block', 6.5, 'base']],
  2203: [['Power', 186, 'flat'], ['Set', 186, 'flat'], ['Serve', 6.5, 'base'], ['Block', 186, 'flat'], ['Serve', 186, 'flat'], ['Set', 6.5, 'base']],
  2204: [['Block', 186, 'flat'], ['Power', 186, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 186, 'flat'], ['Receive', 186, 'flat'], ['Power', 6.5, 'base']],
  2205: [['Save', 158, 'flat'], ['Quick', 158, 'flat'], ['Block', 6.5, 'base'], ['Receive', 158, 'flat'], ['Block', 158, 'flat'], ['Quick', 6.5, 'base']],
  2207: [['Block', 158, 'flat'], ['Power', 158, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 158, 'flat'], ['Receive', 158, 'flat'], ['Power', 6.5, 'base']],
  2211: [['Set', 158, 'flat'], ['Receive', 158, 'flat'], ['Save', 6.5, 'base'], ['Reflex', 5, 'flat'], ['Save', 158, 'flat'], ['Receive', 6.5, 'base']],
  2510: [['Serve', 280, 'flat'], ['Power', 280, 'flat'], ['Receive', 6.5, 'base'], ['Block', 280, 'flat'], ['Receive', 280, 'flat'], ['Power', 6.5, 'base']],
  2513: [['Save', 280, 'flat'], ['Receive', 280, 'flat'], ['Set', 6.5, 'base'], ['Reflex', 5, 'flat'], ['Set', 280, 'flat'], ['Receive', 6.5, 'base']],
  2605: [['Receive', 250, 'flat'], ['Power', 250, 'flat'], ['Serve', 6.5, 'base'], ['Block', 250, 'flat'], ['Serve', 250, 'flat'], ['Power', 6.5, 'base']],
  2606: [['Quick', 250, 'flat'], ['Block', 250, 'flat'], ['Serve', 6.5, 'base'], ['Receive', 250, 'flat'], ['Serve', 250, 'flat'], ['Block', 6.5, 'base']],
  2701: [['Set', 220, 'flat'], ['Receive', 220, 'flat'], ['Save', 6.5, 'base'], ['Reflex', 5, 'flat'], ['Save', 220, 'flat'], ['Receive', 6.5, 'base']],
  2702: [['Serve', 186, 'flat'], ['Block', 186, 'flat'], ['Quick', 6.5, 'base'], ['Receive', 186, 'flat'], ['Quick', 186, 'flat'], ['Block', 6.5, 'base']],
  2704: [['Receive', 220, 'flat'], ['Power', 220, 'flat'], ['Serve', 6.5, 'base'], ['Block', 220, 'flat'], ['Serve', 220, 'flat'], ['Power', 6.5, 'base']],
  2705: [['Block', 220, 'flat'], ['Power', 220, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 220, 'flat'], ['Receive', 220, 'flat'], ['Power', 6.5, 'base']],
  2707: [['Quick', 250, 'flat'], ['Serve', 250, 'flat'], ['Set', 6.5, 'base'], ['Block', 250, 'flat'], ['Set', 250, 'flat'], ['Serve', 6.5, 'base']],
  2710: [['Save', 220, 'flat'], ['Quick', 220, 'flat'], ['Block', 6.5, 'base'], ['Receive', 220, 'flat'], ['Block', 220, 'flat'], ['Quick', 6.5, 'base']],
  2711: [['Receive', 250, 'flat'], ['Quick', 250, 'flat'], ['Serve', 6.5, 'base'], ['Block', 250, 'flat'], ['Serve', 250, 'flat'], ['Quick', 6.5, 'base']],
  2713: [['Block', 158, 'flat'], ['Power', 158, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 158, 'flat'], ['Receive', 158, 'flat'], ['Power', 6.5, 'base']],
  2714: [['Receive', 158, 'flat'], ['Power', 158, 'flat'], ['Serve', 6.5, 'base'], ['Block', 158, 'flat'], ['Serve', 158, 'flat'], ['Power', 6.5, 'base']],
  2715: [['Set', 220, 'flat'], ['Receive', 220, 'flat'], ['Save', 6.5, 'base'], ['Receive', 220, 'flat'], ['Save', 220, 'flat'], ['Receive', 6.5, 'base']],
  3101: [['Save', 158, 'flat'], ['Quick', 158, 'flat'], ['Block', 6.5, 'base'], ['Receive', 158, 'flat'], ['Block', 158, 'flat'], ['Quick', 6.5, 'base']],
  3202: [['Quick', 186, 'flat'], ['Set', 186, 'flat'], ['Serve', 6.5, 'base'], ['Block', 186, 'flat'], ['Serve', 186, 'flat'], ['Set', 6.5, 'base']],
  3205: [['Save', 158, 'flat'], ['Quick', 158, 'flat'], ['Block', 6.5, 'base'], ['Receive', 158, 'flat'], ['Block', 158, 'flat'], ['Quick', 6.5, 'base']],
  3206: [['Block', 158, 'flat'], ['Power', 158, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 158, 'flat'], ['Receive', 158, 'flat'], ['Power', 6.5, 'base']],
  5001: [['Block', 280, 'flat'], ['Quick', 280, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 280, 'flat'], ['Receive', 280, 'flat'], ['Quick', 6.5, 'base']],
  5003: [['Save', 280, 'flat'], ['Set', 280, 'flat'], ['Receive', 6.5, 'base'], ['Block', 280, 'flat'], ['Receive', 280, 'flat'], ['Set', 6.5, 'base']],
  5004: [['Block', 280, 'flat'], ['Power', 280, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 280, 'flat'], ['Receive', 280, 'flat'], ['Power', 6.5, 'base']],
  5005: [['Block', 280, 'flat'], ['Power', 280, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 280, 'flat'], ['Receive', 280, 'flat'], ['Power', 6.5, 'base']],
  5101: [['Set', 280, 'flat'], ['Receive', 280, 'flat'], ['Save', 6.5, 'base'], ['Reflex', 5, 'flat'], ['Save', 280, 'flat'], ['Receive', 6.5, 'base']],
  5102: [['Power', 280, 'flat'], ['Set', 280, 'flat'], ['Serve', 6.5, 'base'], ['Block', 280, 'flat'], ['Serve', 280, 'flat'], ['Set', 6.5, 'base']],
  5103: [['Quick', 250, 'flat'], ['Serve', 250, 'flat'], ['Block', 6.5, 'base'], ['Receive', 250, 'flat'], ['Block', 250, 'flat'], ['Serve', 6.5, 'base']],
  5104: [['Save', 280, 'flat'], ['Block', 280, 'flat'], ['Power', 6.5, 'base'], ['Receive', 280, 'flat'], ['Power', 280, 'flat'], ['Block', 6.5, 'base']],
  5201: [['Serve', 280, 'flat'], ['Power', 280, 'flat'], ['Receive', 6.5, 'base'], ['Block', 280, 'flat'], ['Receive', 280, 'flat'], ['Power', 6.5, 'base']],
  5202: [['Power', 280, 'flat'], ['Set', 280, 'flat'], ['Serve', 6.5, 'base'], ['Block', 280, 'flat'], ['Serve', 280, 'flat'], ['Set', 6.5, 'base']],
  5203: [['Quick', 280, 'flat'], ['Block', 280, 'flat'], ['Serve', 6.5, 'base'], ['Receive', 280, 'flat'], ['Serve', 280, 'flat'], ['Block', 6.5, 'base']],
  5204: [['Receive', 280, 'flat'], ['Power', 280, 'flat'], ['Serve', 6.5, 'base'], ['Block', 280, 'flat'], ['Serve', 280, 'flat'], ['Power', 6.5, 'base']],
  5205: [['Power', 280, 'flat'], ['Set', 280, 'flat'], ['Serve', 6.5, 'base'], ['Block', 280, 'flat'], ['Serve', 280, 'flat'], ['Set', 6.5, 'base']],
  5206: [['Save', 280, 'flat'], ['Set', 280, 'flat'], ['Receive', 6.5, 'base'], ['Reflex', 5, 'flat'], ['Receive', 280, 'flat'], ['Set', 6.5, 'base']],
  5301: [['Receive', 280, 'flat'], ['Quick', 280, 'flat'], ['Block', 6.5, 'base'], ['Serve', 280, 'flat'], ['Block', 280, 'flat'], ['Quick', 6.5, 'base']],
  5302: [['Quick', 280, 'flat'], ['Block', 280, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 280, 'flat'], ['Receive', 280, 'flat'], ['Block', 6.5, 'base']],
  5303: [['Save', 280, 'flat'], ['Set', 280, 'flat'], ['Receive', 6.5, 'base'], ['Reflex', 5, 'flat'], ['Receive', 280, 'flat'], ['Set', 6.5, 'base']],
  5304: [['Set', 280, 'flat'], ['Receive', 280, 'flat'], ['Save', 6.5, 'base'], ['Reflex', 5, 'flat'], ['Save', 280, 'flat'], ['Receive', 6.5, 'base']],
  5305: [['Save', 280, 'flat'], ['Block', 280, 'flat'], ['Power', 6.5, 'base'], ['Receive', 280, 'flat'], ['Power', 280, 'flat'], ['Block', 6.5, 'base']],
  5306: [['Block', 280, 'flat'], ['Power', 280, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 280, 'flat'], ['Receive', 280, 'flat'], ['Power', 6.5, 'base']],
  5401: [['Serve', 280, 'flat'], ['Power', 280, 'flat'], ['Receive', 6.5, 'base'], ['Block', 280, 'flat'], ['Receive', 280, 'flat'], ['Power', 6.5, 'base']],
  5402: [['Serve', 280, 'flat'], ['Set', 280, 'flat'], ['Block', 6.5, 'base'], ['Receive', 280, 'flat'], ['Block', 280, 'flat'], ['Set', 6.5, 'base']],
  5501: [['Power', 280, 'flat'], ['Serve', 280, 'flat'], ['Set', 6.5, 'base'], ['Block', 280, 'flat'], ['Set', 280, 'flat'], ['Serve', 6.5, 'base']],
  5502: [['Block', 280, 'flat'], ['Receive', 280, 'flat'], ['Power', 6.5, 'base'], ['Serve', 280, 'flat'], ['Power', 280, 'flat'], ['Receive', 6.5, 'base']],
  5503: [['Serve', 280, 'flat'], ['Power', 280, 'flat'], ['Receive', 6.5, 'base'], ['Block', 280, 'flat'], ['Receive', 280, 'flat'], ['Power', 6.5, 'base']],
  5504: [['Serve', 280, 'flat'], ['Power', 280, 'flat'], ['Receive', 6.5, 'base'], ['Block', 280, 'flat'], ['Receive', 280, 'flat'], ['Power', 6.5, 'base']],
  5601: [['Serve', 280, 'flat'], ['Power', 280, 'flat'], ['Receive', 6.5, 'base'], ['Block', 280, 'flat'], ['Receive', 280, 'flat'], ['Power', 6.5, 'base']],
  5602: [['Quick', 250, 'flat'], ['Serve', 250, 'flat'], ['Set', 6.5, 'base'], ['Block', 250, 'flat'], ['Set', 250, 'flat'], ['Serve', 6.5, 'base']],
  5603: [['Quick', 280, 'flat'], ['Block', 280, 'flat'], ['Serve', 6.5, 'base'], ['Receive', 280, 'flat'], ['Serve', 280, 'flat'], ['Block', 6.5, 'base']],
  5701: [['Receive', 280, 'flat'], ['Power', 280, 'flat'], ['Serve', 6.5, 'base'], ['Block', 280, 'flat'], ['Serve', 280, 'flat'], ['Power', 6.5, 'base']],
  5702: [['Serve', 280, 'flat'], ['Block', 280, 'flat'], ['Quick', 6.5, 'base'], ['Receive', 280, 'flat'], ['Quick', 280, 'flat'], ['Block', 6.5, 'base']],
  5801: [['Save', 280, 'flat'], ['Set', 280, 'flat'], ['Receive', 6.5, 'base'], ['Block', 280, 'flat'], ['Receive', 280, 'flat'], ['Set', 6.5, 'base']],
  5802: [['Serve', 280, 'flat'], ['Block', 280, 'flat'], ['Quick', 6.5, 'base'], ['Receive', 280, 'flat'], ['Quick', 280, 'flat'], ['Block', 6.5, 'base']],
  5901: [['Save', 280, 'flat'], ['Block', 280, 'flat'], ['Quick', 6.5, 'base'], ['Receive', 280, 'flat'], ['Quick', 280, 'flat'], ['Block', 6.5, 'base']],
  5902: [['Quick', 250, 'flat'], ['Serve', 250, 'flat'], ['Set', 6.5, 'base'], ['Block', 250, 'flat'], ['Set', 250, 'flat'], ['Serve', 6.5, 'base']],
  5903: [['Save', 280, 'flat'], ['Set', 280, 'flat'], ['Receive', 6.5, 'base'], ['Reflex', 5, 'flat'], ['Receive', 280, 'flat'], ['Set', 6.5, 'base']],
  6001: [['Quick', 280, 'flat'], ['Block', 280, 'flat'], ['Receive', 6.5, 'base'], ['Serve', 280, 'flat'], ['Receive', 280, 'flat'], ['Block', 6.5, 'base']],
  6002: [['Block', 280, 'flat'], ['Receive', 280, 'flat'], ['Power', 6.5, 'base'], ['Serve', 280, 'flat'], ['Power', 280, 'flat'], ['Receive', 6.5, 'base']],
};
HFH.TRAINING = {SP: 4.4};
HFH.applyTraining = function (p, sim) {
  if (sim.cc && sim.cc.training === false) return;
  const steps = HFH.TRAIN[p.id];
  if (!steps) { const v = HFH.TRAINING[p.rarity]; if (v) sim.addBuff(p, 'train:basic', 'Basic', v, {mode: 'base'}); return; }
  if (p.rarity === 'N') return;
  // S3 unlocked = training complete (step 7 unlocks it); locked: the steps done so far, cfg.train 0 to 6 (4.63.102)
  const ch = HFH.DATA.charById[p.id], open = !ch || HFH.skillLvOf(ch, p.cfg && p.cfg.skill, 'S3') > 0;
  const done = open ? steps.length : Math.max(0, Math.min(steps.length, Math.round(+(p.cfg && p.cfg.train) || 0)));
  steps.slice(0, done).forEach(([st, v, mode], i) => sim.addBuff(p, 'train:' + i, st, v, {mode}));
};

// Player Gallery (4.63.101, game files: playergalleryrewardconf, client TeamPlayerCalculator.AddIllustrationCollectAttr):
// every 100 points of the account's Collection Value unlock one reward; every second kind is a flat basic stat for one
// position. The 100 stat rewards go round WS, MB, S, Li, OP; within a position the stats go round Serve, Quick, Power, Set,
// Receive, Block, Save (libero: Set, Receive, Save) with the values of HFH.GALLERY_VALS. At 10000: 130 Serve, 140 Quick,
// 150 Power, 160 Set, 180 Receive, 190 Block, 110 Save (libero 360 Set, 390 Receive, 310 Save).
// Checked in the game, 11.11.2026: Collection Value 8040, "Stats Overview" WS Quick +140, Power +60, Set +70, Block +90,
// Receive +80, Serve +130, Save +110, as computed. With it, Stats Info of Korai (Winter Sports) is met on all seven
// basic stats within 1 point (memory, resonance, potentials, training, gallery).
// 4.63.167: up to 20000. The JP table (cfg.ab of 12.11.2026) has 400 rewards up to 20000; its first 200 are the Global
// table (10000), the stat rewards after them fall from 100 to 50. Four OP rewards give 10 less than the other positions (11000, 13000, 17000, 19000).
HFH.GALLERY_VALS = [10, 10, 10, 10, 20, 20, 40, 40, 50, 50, 60, 60, 70, 70, 80, 80, 90, 90, 100, 100,
  100, 100, 90, 90, 90, 90, 80, 80, 80, 80, 70, 70, 70, 70, 60, 60, 60, 60, 50, 50];
HFH.GALLERY_OP_LESS = [21, 25, 33, 37];
HFH.GALLERY_MAX = 20000;
HFH.galleryBonus = function (pos, value) {
  const J = ['WS', 'MB', 'S', 'Li', 'OP'], j = J.indexOf(pos), out = {}; if (j < 0) return out;
  const v = Math.max(0, Math.min(HFH.GALLERY_MAX, value == null || value === '' || isNaN(+value) ? 10000 : +value));
  const stats = pos === 'Li' ? ['Set', 'Receive', 'Save'] : ['Serve', 'Quick', 'Power', 'Set', 'Receive', 'Block', 'Save'];
  for (let r = 0; r < HFH.GALLERY_VALS.length; r++) if ((r * 5 + j + 1) * 100 <= v) { const st = stats[r % stats.length]; out[st] = (out[st] || 0) + (HFH.GALLERY_VALS[r] - (j === 4 && HFH.GALLERY_OP_LESS.includes(r) ? 10 : 0)); }
  return out;
};
HFH.applyGallery = function (p, sim) {
  const b = HFH.galleryBonus(p.role, sim.cc ? sim.cc.gallery : null);
  for (const st in b) sim.addBuff(p, 'gallery:' + st, st, b[st], {mode: 'flat'});
};

// ------------------------------------------------------------- player rating
// Exact formula from the game client (TeamView/TeamPlayerCalculator.CalcPower, read 10.11.2026), all values x10000:
// - the six hexagon stats count 1:1; the attack stat is Quick for the Quick attackers (attackType 2), otherwise Power
// - bonus stats: Awareness/Reflex 30, Strength/Spirit 15, ATK/DEF Technique 40 per 1 % at 6 stars Lv80, below that
//   the game's curve per star and level (gP)
// - x skillpowerfactor (skf; rarity, star, level; 6 stars Lv80: SP 0.9132, SSR 0.7197): skill levels (sk / skLow),
//   resonance (skill sum 6: +410, 10: +615; R1/R3/R5 are stat % and count through the hexagon), memory effect (only
//   when the memory fits the position), 4-set 340 (not Forceful Guard, Setter Dump, Awareness EnH.)
// - training skill: flat 50..300 (N..SP) when unlocked (S3 >= 1)
// Checked on the measurements of 31.10. and 03.11.2026 (SSR Lv80: memory SR 112 / SSR 279 / UR 337, +105 per stage;
// 4-set SP 310.5 / UR 275.3 / SSR 244.7). Stars: the game's 2..6 (level caps 20/40/60/70/80), the scanned stars when
// known, otherwise what the level needs. gP and skf are packed as [Lv1 value, step, hex bits: +1 on top of the step].
HFH.RT = {gP: [[247,12,'aaaaa'],[274,16,'2010080404'],[345,20,'844221108844220'],[454,25,'810102040808102020'],[588,30,'556aab5556aab5556aaa']],
  skf: {N: [[706,7,'00080'],[721,9,'0404040202'],[761,11,'954aa954aa554aa'],[823,14,'211108884442221110'],[898,17,'89122448912244892244']], R: [[872,8,'bbbb6'],[891,11,'2224444888'],[940,14,'810408102040810'],[1017,17,'6ad6ad6ad5ad5ad5a8'],[1110,21,'49492924a492924a4928']], SR: [[1121,11,'88844'],[1146,14,'552aaaaaaa'],[1210,18,'042108210821084'],[1308,22,'5b5ad6d6b5adad6b68'],[1428,27,'2aaa5552aaa5554aaa54']], SSR: [[2244,22,'95554'],[2292,29,'0000000000'],[2420,36,'a4a529294a4a528'],[2617,45,'108888444422211110'],[2856,54,'ffffbffff7fffeffffde']], UR: [[2525,25,'22444'],[2579,32,'adadadadac'],[2723,40,'ff7fffbfffdfffe'],[2944,50,'eff7fbfdfeff7fbfd8'],[3214,61,'7defbdf7bef7defbdf7a']], SP: [[2847,28,'ad554'],[2909,36,'7bdef77bde'],[3071,46,'210410410820820'],[3320,57,'94a525294a529294a0'],[3624,69,'edddbb76eeddbb76eedc']]},
  W80: {Awareness: 30, Reflex: 30, Strength: 15, Spirit: 15, AtkTech: 40, DefTech: 40},   // per 1 % at 6 stars Lv80
  // exact propertypowerfactor of the game (client 1.1.9 tables, Emder's analysis 16.11.2026): Awareness = Reflex (the gP curve),
  // Strength = Spirit, ATK = DEF Technique; per star 2..6 and level. W80 x gP/30 was off by up to 1 for Strength and Technique.
  pfStr: [[124,6,'11110'],[137,8,'0100008000'],[173,10,'010080402010080'],[227,12,'ad5ab56ad5ab55ab50'],[294,15,'22444488891112224444']],
  pfTech: [[330,16,'6db6c'],[366,21,'52aaaaaaa8'],[460,26,'ffffffbffffffbe'],[606,33,'55aaaaaaad55555568'],[784,40,'6eddbb76eddbb76eddba']],
  sk: {S1: [0, 184, 369], S2: [0, 184, 369], S3: [276, 461, 645], S4: [0, 462, 925, 1387, 1850]},
  skLow: {S1: [0, 369], S2: [0, 369], S3: [276, 645], S4: [0, 925, 1850]},
  res: [[6, 410], [10, 615]],                      // skill sum -> points (SR and up)
  trainPts: {N: 50, R: 100, SR: 150, SSR: 200, UR: 250, SP: 300},
  trainNone: [3102, 3103, 3104, 3105, 3106, 3201, 3203, 3210, 3212, 5505, 5506, 5507, 6101, 6102],
  set4: 340, set4None: ['Forceful Guard', 'Setter Dump', 'Awareness EnH.'],
  // memory effect points per stage, by base rarity, and the memories that differ
  mem: {R: [103, 142, 181, 220, 258], SR: [155, 213, 271, 330, 388], SSR: [388, 533, 678, 824, 969], UR: [468, 644, 819, 995, 1170], SP: [538, 740, 942, 1144, 1346]},
  memX: {210002: 'SSR', 220004: 'SSR', 210004: [213, 293, 373, 453, 533], 230003: [213, 293, 373, 453, 533], 240004: [213, 293, 373, 453, 533], 250003: [213, 293, 373, 453, 533]}
};
(() => { const T = HFH.RT, N = [20, 40, 60, 70, 80];
  const un = ([v, d, h], n) => { const b = [...h].map(c => parseInt(c, 16).toString(2).padStart(4, '0')).join(''), o = [v];
    for (let i = 1; i < n; i++) o.push(v += d + +b[i - 1]); return o; };
  const tab = a => { const o = {}; a.forEach((x, i) => { o[i + 2] = un(x, N[i]); }); return o; };
  T.gP = tab(T.gP); T.pfStr = tab(T.pfStr); T.pfTech = tab(T.pfTech); for (const q of Object.keys(T.skf)) T.skf[q] = tab(T.skf[q]); T.trainNone = new Set(T.trainNone); })();
// star 2..6 (the game's star, level caps 20/40/60/70/80): at least what the level needs, otherwise the scanned stars
HFH.starOf = (lv, stars) => { lv = Math.max(1, Math.min(80, +lv || 80));
  return Math.max(2 + HFH.RANK_CAPS.filter(c => lv > c).length, Math.min(6, Math.round(+stars) || 0)); };
// the star of a configured player for the base stats: only when it is known (scan or set by hand)
HFH.cfgStar = cfg => cfg && +cfg.stars >= 2 ? HFH.starOf(cfg.lv || 80, cfg.stars) : null;
HFH.rtAt = (arr, lv) => arr[Math.max(0, Math.min(arr.length, Math.round(+lv) || 80) - 1)];
HFH.rtStatW = (lv, star) => HFH.rtAt(HFH.RT.gP[star], lv) / 3000;                    // x W80 = rating per 1 %
// rating per 1 % of a bonus stat (propertypowerfactor / 100), exact per stat, star and level
HFH.rtSecF = (k, lv, star) => { const T = HFH.RT, t = k === 'Strength' || k === 'Spirit' ? T.pfStr : k === 'AtkTech' || k === 'DefTech' ? T.pfTech : k === 'Awareness' || k === 'Reflex' ? T.gP : null;
  return t && t[star] ? HFH.rtAt(t[star], lv) / 100 : 0; };
HFH.rtSkillF = (rarity, lv, star) => HFH.rtAt((HFH.RT.skf[rarity] || HFH.RT.skf.SR)[star], lv) / 10000;
// attack stat of the rating (playerlist.attackType): Quick for the Quick attackers, otherwise Power
HFH.rtSpike = id => { const b = HFH.baseStats(id, 80) || {}; return b.Quick > b.Power ? 'Quick' : 'Power'; };
HFH.rtMemPts = m => { const x = HFH.RT.memX[m.id]; return Array.isArray(x) ? x : HFH.RT.mem[x || m.baseRarity || m.rarity] || []; };
HFH.rtTrain = ch => HFH.RT.trainNone.has(ch.id) ? 0 : HFH.RT.trainPts[ch.rarity] || 0;
// kept for older callers (potential calculator); W = rating per bonus-stat point at 6 stars Lv80
HFH.RATING = {W: HFH.RT.W80, set4None: HFH.RT.set4None};
HFH.ratingLvF = lv => HFH.rtStatW(lv, HFH.starOf(lv));
// Static stats like the in-game Stats Info: base + collection Stat Buff of the cheers + collection bonds + resonance
// + memory base stats + potentials (mains, substats, set bonuses) + the training estimate (HFH.TRAINING). Lineup effects
// (deployment bonds, schools, coach, deployed cheers) and match effects are left out.
HFH.staticStats = function (cfg, ctx) {
  const D = HFH.DATA, ch = D.charById[cfg && cfg.id]; if (!ch) return null;
  ctx = ctx || {};
  const lv = cfg.lv || 80, R = HFH.resFromSkills(ch, cfg.skill);
  const p = {cfg, id: ch.id, role: ch.pos, rarity: ch.rarity, R, level: lv, base: HFH.baseStats(ch.id, lv, false, HFH.cfgStar(cfg)), secBase: HFH.baseSec(ch.id), buffs: [], skills: [], st: {}, stamina: 100};
  const fake = {team: {collLv: ctx.collLv, collLvs: ctx.collLvs, collAuto: ctx.collAuto, collScan: ctx.collScan}, players: [p], auras: [], cc: {training: ctx.training !== false, gallery: ctx.gallery}, on() {}, aura() {}, addMorale() {}, heal() {}, isAwakened: () => false, frontRow: () => [], court: () => [], addPB() {}};
  fake.addBuff = HFH.Sim.prototype.addBuff; fake.modsFor = HFH.Sim.prototype.modsFor;
  // memory base stats (builder table at max level); the exclusive effect is not part of Stats Info
  const mc = cfg.memory, m = mc && mc.id ? D.memById[mc.id] : null;
  if (m) {
    const vals = D.memBase[m.baseRarity] || D.memBase[m.rarity], order = D.memBase[m.order];
    if (vals && order) order.forEach((st, i) => { const v = (vals[i] || 0) * HFH.memLevelF(mc.level); for (const s of st === 'PowerQuick' ? ['Power', 'Quick'] : [st]) fake.addBuff(p, 'mem:' + s, s, v, {mode: 'flat'}); });
  }
  const buff = ctx.cheerBuff || {};
  for (const st of HFH.C.STATS) if (+buff[st]) fake.addBuff(p, 'cheer:' + st, st, +buff[st], {mode: 'flat'});
  HFH.applyPotential(p, fake); HFH.applyCollection(p, fake); HFH.applyResonance(p, fake); HFH.applyTraining(p, fake); HFH.applyGallery(p, fake);
  const basic = {}, green = {}, sec = {};
  for (const st of HFH.C.STATS) { const mo = fake.modsFor(p, st); const v = p.base[st] * (1 + mo.base / 100) + mo.flat; basic[st] = v; green[st] = v - p.base[st]; }
  for (const k of HFH.POT_SEC) { const mo = fake.modsFor(p, k); sec[k] = (p.secBase[k] || 0) + mo.flat + mo.pct + mo.base; }
  return {base: p.base, basic, green, sec, secBase: p.secBase, R, lv};
};
HFH.rating = function (cfg, ctx) {
  const s = HFH.staticStats(cfg, ctx); if (!s) return null;
  const b = s.basic, T = HFH.RT, D = HFH.DATA, ch = D.charById[cfg.id];
  const star = HFH.starOf(s.lv, cfg.stars), wS = HFH.rtStatW(s.lv, star), kF = HFH.rtSkillF(ch.rarity, s.lv, star);
  const spikeStat = HFH.rtSpike(ch.id);
  const hexSt = [spikeStat, 'Set', 'Serve', 'Receive', 'Block', 'Save'];
  const hex = hexSt.reduce((a, k) => a + b[k], 0), hexW = hexSt.reduce((a, k) => a + (s.base[k] || 0), 0);
  const bonus = HFH.POT_SEC.reduce((a, k) => a + (s.sec[k] || 0), 0);
  const bonusR = HFH.POT_SEC.reduce((a, k) => a + (s.sec[k] || 0) * HFH.rtSecF(k, s.lv, star), 0);
  const low = HFH.lowCard(ch), tab = low ? T.skLow : T.sk, sk = {};
  for (const k of ['S1', 'S2', 'S3', 'S4']) sk[k] = HFH.skillLvOf(ch, cfg.skill, k);
  const slots = ['S1', 'S2', 'S3', 'S4'].filter(k => ch.skills[k]);
  const skills = slots.reduce((a, k) => a + (+sk[k] || 0), 0);
  const skPts = slots.reduce((a, k) => a + (+sk[k] >= 1 ? (tab[k][+sk[k] - 1] || 0) : 0), 0);
  const n = HFH.skillSum(ch, cfg.skill), resPts = low ? 0 : T.res.reduce((a, [t, v]) => a + (n >= t ? v : 0), 0);
  const ps = cfg.pot && cfg.pot.sets, s4 = cfg.pot ? (ps ? Object.keys(ps).find(k => +ps[k] >= 4) : cfg.pot.set4) : null;
  const set4 = s4 && !T.set4None.includes(s4) ? T.set4 : 0;
  const mc = cfg.memory, m = mc && mc.id ? D.memById[mc.id] : null;
  const memFit = !!(m && (!m.pos || m.pos === ch.pos));
  const memPts = memFit ? (HFH.rtMemPts(m)[Math.max(1, Math.min(5, +mc.lv || 5)) - 1] || 0) : 0;
  const train = +sk.S3 >= 1 ? HFH.rtTrain(ch) : 0;
  const parts = {bonus: bonusR, skills: (skPts + resPts) * kF, set4: set4 * kF, mem: memPts * kF, train};
  const extra = parts.bonus + parts.skills + parts.set4 + parts.mem + parts.train;
  return {total: Math.floor(hex + extra + 1e-6), hex: Math.floor(hex + 1e-6), extra: Math.round(extra), parts, bonus, skills, spikeStat, hexW, memFit, star, stats: s};
};

// ------------------------------------------------------------- coaches
// Seen in the game (31.10.2026, main account, only viewed): the three values of the Expert Guidance belong to the
// coach rarity (Rare/Epic/Legendary = c.lv 1/2/3); a Legendary coach on Lv1 already has the third value.
// The coach level (1..15, c.level) gives basic stats 30 + 12 per level (Lv1 42, Lv15 210) on Set, Serve, Receive,
// Block, Save and Spike (Quick and Power). In-game help: deploying a coach enhances the team's stats.
// Positional Advantages (PA): one at each of Lv3, 6, 9, 12, 15 (c.pas, up to 5), each for one position (WS, MB, S, OP, Li);
// it works for the players of that position. 4 rarities: Rare (blue), Epic (purple), Legendary (orange), Mythic (red).
HFH.COACH = {basic: L => 30 + 12 * Math.max(1, Math.min(15, +L || 15)),
  // rating of a Legendary coach: Lv1 3764 (no PA); Lv15 = 13867 + per PA tier x (main value / max):
  // Rare 0, Epic 334, Legendary 1379, Mythic 3469. Fitted on 11 Lv15 coaches (17832..23702), about +-50 (max 107).
  r1: 3764, r15: 13867, paW: {b: 0, p: 334, o: 1379, r: 3469}};
HFH.PA_POS = ['WS', 'MB', 'S', 'OP', 'Li'];
HFH.PA_TIER = {b: 'Rare', p: 'Epic', o: 'Legendary', r: 'Mythic'};
// the 32 Positional Advantages from the in-game list (Positional Advantage Details), max values per parameter
HFH.COACH_PA = [
  {id: 'r1', t: 'r', max: [20, 2], txt: 'When performing Block, increases DEF Technique by {0}%, lasting for {1} net crossings; when Block result is PERFECT, removes all debuffs from self'},
  {id: 'r2', t: 'r', max: [55, 4], txt: 'When Block result is BAD, increases your side\'s back row players\' Receive power by {0}% of their Receive stat, lasting for {1} net crossings'},
  {id: 'r3', t: 'r', max: [11, 11], txt: 'When performing Set, increases your side\'s next spiking player\'s ATK Technique by {0}% and Power/Quick ATK stat by {1}%'},
  {id: 'r4', t: 'r', max: [11], txt: 'When casting skills, recovers {0} Stamina'},
  {id: 'r5', t: 'r', max: [11, 11], txt: 'When performing Receive, increases your side\'s next spiking player\'s ATK Technique by {0}% and Strength by {1}%'},
  {id: 'r6', t: 'r', max: [11, 4, 6], txt: 'When performing Receive or Set, increases Basic Stats by {0}%, lasting for {1} net crossings, and increases your Team Morale by {2}'},
  {id: 'r7', t: 'r', max: [11, 11], txt: 'Increases Basic Stats by {0}%; when your side is behind, additionally increases Basic Stats by {1}%'},
  {id: 'r8', t: 'r', max: [55, 50], txt: 'When stamina is above {1} points, increases Spike power by {0}% of Power/Quick ATK stat', low: [1]},
  {id: 'r9', t: 'r', max: [11, 5, 2], txt: 'When the ball crosses the net, increases Power/Quick ATK stat by {0}%, up to {1} stacks, lasting {2} rounds'},
  {id: 'r10', t: 'r', max: [11, 13], txt: 'Increases ATK Technique by {0}%; when scoring with Spike or Setter Dump, recovers {1} Stamina'},
  {id: 'o1', t: 'o', max: [18, 2], txt: 'When performing Block, increases DEF Technique by {0}%, lasting for {1} net crossings'},
  {id: 'o2', t: 'o', max: [50, 2], txt: 'When Block result is BAD, increases your side\'s back row players\' Receive power by {0}% of their Receive stat, lasting for {1} net crossings'},
  {id: 'o3', t: 'o', max: [10], txt: 'When performing Set, increases your side\'s next spiking player\'s ATK Technique by {0}%'},
  {id: 'o4', t: 'o', max: [10], txt: 'When casting Ultimate skills, recovers {0} Stamina'},
  {id: 'o5', t: 'o', max: [10], txt: 'When performing Receive, increases your side\'s next spiking player\'s ATK Technique by {0}%'},
  {id: 'o6', t: 'o', max: [10, 2], txt: 'When performing Receive or Set, increases Basic Stats by {0}%, lasting for {1} net crossings'},
  {id: 'o7', t: 'o', max: [10], txt: 'When your side is behind, increases Basic Stats by {0}%'},
  {id: 'o8', t: 'o', max: [50, 90], txt: 'When stamina is above {1} points, increases Spike power by {0}% of Power/Quick ATK stat', low: [1]},
  {id: 'o9', t: 'o', max: [10, 4, 1], txt: 'When the ball crosses the net, increases Power/Quick ATK stat by {0}%, up to {1} stacks, lasting {2} rounds'},
  {id: 'o10', t: 'o', max: [10], txt: 'Increases Attack Technique by {0}%'},
  ...[['Save', 'Save'], ['Block', 'Block'], ['Set', 'Set'], ['Serve', 'Serve'], ['Receive', 'Receive'], ['PowerQuick', 'Power/Quick Attack']].map(([st, nm]) => ({id: 'p' + st, t: 'p', max: [6], stat: st, txt: `Increases ${nm} stat by {0}%`})),
  ...[['Save', 'Save'], ['Block', 'Block'], ['Set', 'Set'], ['Serve', 'Serve'], ['Receive', 'Receive'], ['PowerQuick', 'Power/Quick Attack']].map(([st, nm]) => ({id: 'b' + st, t: 'b', max: [35], stat: st, txt: `Increases ${nm} stat by {0}`}))
];
HFH.paById = id => HFH.COACH_PA.find(x => x.id === id);
HFH.paVals = pa => { const d = HFH.paById(pa && pa.t); if (!d) return []; return d.max.map((m, i) => { const v = pa.v && pa.v[i] != null && pa.v[i] !== '' ? +pa.v[i] : m; return isFinite(v) ? v : m; }); };
HFH.paText = pa => { const d = HFH.paById(pa && pa.t); if (!d) return ''; const v = HFH.paVals(pa); return d.txt.replace(/\{(\d)\}/g, (_, i) => v[+i]); };
HFH.coachLevel = c => Math.max(1, Math.min(15, Math.round(+(c && c.level) || 15)));
HFH.coachPAs = c => (c && Array.isArray(c.pas) ? c.pas : []).slice(0, Math.floor(HFH.coachLevel(c) / 3)).filter(x => x && x.t && HFH.paById(x.t) && HFH.PA_POS.includes(x.pos));
HFH.coachBasic = c => +(c && c.basic) > 0 ? +c.basic : HFH.COACH.basic(HFH.coachLevel(c));
HFH.coachRatingEst = c => {
  const K = HFH.COACH, L = HFH.coachLevel(c);
  let r = K.r1 + (K.r15 - K.r1) * (L - 1) / 14;
  for (const pa of HFH.coachPAs(c)) { const d = HFH.paById(pa.t), v = HFH.paVals(pa)[0]; r += (K.paW[d.t] || 0) * Math.max(0, Math.min(1, v / d.max[0])); }
  return Math.round(r);
};
HFH.coachRating = c => !c || !c.id ? 0 : (+c.rating > 0 ? +c.rating : HFH.coachRatingEst(c));
HFH.applyCoachPA = function (sim, pa, n) {
  const d = HFH.paById(pa.t); if (!d) return;
  const v = HFH.paVals(pa), key = 'cpa' + n + ':', pos = pa.pos;
  const mine = p => p && p.role === pos, here = p => mine(p) && p.onCourt;
  const team = sim.players.filter(mine);
  const behind = () => sim.points.us < sim.points.opp;
  const next = [];
  const nextSpike = (stat, val) => next.push({stat, val});
  if (['r3', 'o3', 'r5', 'o5'].includes(d.id)) sim.on('preAction', a => { if (HFH.isSpike(a) && next.length) { next.splice(0).forEach((x, i) => sim.addBuff(a.actor, key + 'n' + i + x.stat, x.stat, x.val, {dur: {touch: 1}, replace: true})); } });
  switch (d.id) {
    case 'r1': case 'o1':
      sim.on('action', a => { if (a.type === 'block' && here(a.actor)) sim.addBuff(a.actor, key + 'def', 'DefTech', v[0], {dur: {nc: v[1]}, replace: true}); });
      if (d.id === 'r1') sim.on('blockEnd', e => { if (e.quality === 'PERFECT') for (const p of (e.blockers || [])) if (here(p)) sim.removeDebuff(p); });
      break;
    case 'r2': case 'o2':
      sim.on('blockEnd', e => { if (e.quality === 'BAD' && (e.blockers || []).some(here)) for (const q of sim.court()) if (q.back) sim.addPB(q, key + 'rec', v[0], {filter: x => x.type === 'receive', ref: 'Receive', dur: {nc: v[1]}, replace: true}); });
      break;
    case 'r3': case 'o3':
      sim.on('action', a => { if (a.type === 'set' && here(a.actor)) { nextSpike('AtkTech', v[0]); if (d.id === 'r3') nextSpike('PowerQuick', v[1]); } });
      break;
    case 'r4': sim.on('skill', a => { if (here(a.actor)) sim.heal(a.actor, v[0], 'Coach PA'); }); break;
    case 'o4': sim.on('ult', a => { if (here(a.actor)) sim.heal(a.actor, v[0], 'Coach PA'); }); break;
    case 'r5': case 'o5':
      sim.on('action', a => { if (a.type === 'receive' && here(a.actor)) { nextSpike('AtkTech', v[0]); if (d.id === 'r5') nextSpike('Strength', v[1]); } });
      break;
    case 'r6': case 'o6':
      sim.on('action', a => { if ((a.type === 'receive' || a.type === 'set') && here(a.actor)) { sim.addBuff(a.actor, key + 'bas', 'Basic', v[0], {dur: {nc: v[1]}, replace: true}); if (d.id === 'r6') sim.addMorale(v[2]); } });
      break;
    case 'r7': sim.aura({stat: 'Basic', val: p => v[0] + (behind() ? v[1] : 0), on: here}); break;
    case 'o7': sim.aura({stat: 'Basic', val: v[0], on: p => here(p) && behind()}); break;
    case 'r8': case 'o8':
      sim.on('preAction', a => { if (HFH.isSpike(a) && here(a.actor) && a.actor.stamina > v[1]) a.bonus.push({ref: a.sub === 'quick' ? 'Quick' : 'Power', pct: v[0]}); });
      break;
    case 'r9': case 'o9':
      sim.on('nc', () => { for (const p of sim.court()) if (mine(p)) sim.addBuff(p, key + 'nc', 'PowerQuick', v[0], {max: v[1], dur: {turn: v[2]}}); });
      break;
    case 'r10': case 'o10':
      for (const p of team) sim.addBuff(p, key + 'at', 'AtkTech', v[0], {mode: 'flat'});
      if (d.id === 'r10') sim.on('score', e => { const a = e.action; if (here(e.scorer) && a && (a.type === 'spike' || a.type === 'dump')) sim.heal(e.scorer, v[1], 'Coach PA'); });
      break;
    default:
      if (d.t === 'p') for (const p of team) sim.addBuff(p, key + 'pct', d.stat, v[0], {mode: 'base'});
      else if (d.t === 'b') for (const p of team) sim.addBuff(p, key + 'flat', d.stat, v[0], {mode: 'flat'});
  }
};
HFH.applyCoach = function (sim) {
  const c = sim.team.coach; if (!c || !c.id) return;
  const co = HFH.DATA.coaches.find(x => x.id === +c.id); if (!co) return;
  const lv = c.lv || 3, P = i => pv(co.params[i], lv);
  sim.coach = co.name;
  if (sim.cc.coachBasic !== false) { const basic = HFH.coachBasic(c); for (const p of sim.players) sim.addBuff(p, 'coach:basic', 'Basic', basic, {mode: 'flat'}); }
  sim.withSrc({kind: 'coachpa'}, () => HFH.coachPAs(c).forEach((pa, i) => HFH.applyCoachPA(sim, pa, i)));
  const pbAll = (key, val, filter, ref) => { for (const p of sim.players) sim.addPB(p, key, val, {filter, ref}); };
  switch (co.id) {
    case 1: // Ukai
      pbAll('coach:ukai', P(0), a => HFH.isQuick(a), 'Quick');
      sim.on('matchStart', () => {
        // random: one of the 6 starters on positions 1-6, each 1 in 6 (a starter the libero replaces counts, the libero does not).
        // A chosen player stands for restarting until the bonus lands on him.
        const starters = sim.players.filter(p => !p.isLibero && (p.onCourt || p.replaced));
        let t = c.target && c.target !== 'random' ? sim.byId[c.target] : null;
        if (!t || !starters.includes(t)) t = sim.pick(starters);
        sim.coachRandom = !(c.target && c.target !== 'random' && t && t.id === +c.target);
        const ult = t && t.skills.find(s => s.slot === 'S4');
        if (ult) { if (sim.cc.coachPermanent) sim.addCdMod(ult, -P(2), 'Ukai'); else sim.reduceCd(ult, P(2)); sim.coachTarget = t.short; sim.L(`Coach Ukai: ${t.short} Ult-Cooldown -${P(2)}`); }
      });
      break;
    case 2: // Irihata
      pbAll('coach:iri', P(0), a => HFH.isPower(a), 'Power');
      sim.on('action', a => { if (HFH.isPower(a)) sim.addPB(a.actor, 'coach:iri2', P(1), {filter: x => HFH.isPower(x), ref: 'Power', max: P(2)}); });
      break;
    case 3: // Nekomata
      pbAll('coach:neko', P(0), a => a.type === 'receive', 'Receive');
      sim.aura({stat: 'Receive', val: P(1), on: q => q.back}); sim.aura({stat: 'PowerQuick', val: P(2), on: q => q.back});
      break;
    case 4: // Oiwake
      pbAll('coach:oiw', P(0), a => a.type === 'block', 'Block');
      sim.on('preAction', a => { if (a.type === 'block' && a.opp && a.opp.sub === 'power') a.bonus.push({ref: 'Block', pct: P(1)}); });
      sim.on('blockEnd', e => { if (e.quality === 'PERFECT') sim.addMorale(P(2)); });
      break;
    case 5: // Washijo
      pbAll('coach:wash', P(0), a => HFH.isPower(a), 'Power');
      sim.on('matchStart', () => { const t = sim.court().slice().sort((a, b) => b.stat('Power') - a.stat('Power'))[0]; if (t) sim.addBuff(t, 'coach:wash2', 'Power', P(1)); });
      break;
    case 6: // Yamiji
      sim.on('matchStart', () => sim.addMorale(P(0)));
      sim.aura({stat: 'PowerQuick', val: P(1), on: () => sim.isAwakened()});
      sim.on('awaken', () => { sim.yamijiFirst = true; });
      sim.on('preAction', a => { if (a.type === 'spike' && sim.yamijiFirst) { a.bonus.push({ref: a.stat, pct: P(2)}); sim.yamijiFirst = false; } });
      break;
    case 7: // Kurosu
      for (const p of sim.players) { sim.addBuff(p, 'coach:kur1', 'Awareness', -30); sim.addBuff(p, 'coach:kur2', 'Strength', P(0)); }
      sim.on('preAction', a => { const t = a.offense ? a.actor.sec('AtkTech') : a.actor.sec('DefTech'); if (t > 40) a.bonus.push({ref: a.stat, pct: P(1)}); });
      break;
  }
};

})(typeof window !== 'undefined' ? window : globalThis);

// ---- data_index.js
(function (root) {
'use strict';
const HFH = root.HFH;
HFH.loadData = function (D) {
  D.charById = {}; for (const c of D.characters) D.charById[c.id] = c;
  D.memById = {}; for (const m of D.memories) D.memById[m.id] = m;
  D.bondById = {}; for (const b of D.bonds) D.bondById[b.id] = b;
  HFH.DATA = D; return D;
};
// release order of SP characters (JP/TW). Global is currently up to Futakuchi (After-School) (19.11.2026; before: Aone (After-School), 12.11.2026).
HFH.SP_ORDER = [5001, 5003, 5101, 5102, 5201, 5202, 5203, 5301, 5302, 5401, 5402, 5501, 5502, 5503, 5504, 5601, 5602, 5603, 5701, 5702, 5801, 5802, 5004, 5005, 5901, 5902, 5903, 5103, 5104, 5204, 5205, 5206, 5303, 5304, 5305, 5306, 6001, 6002, 5505, 5506, 5507, 6101, 6102, 5604, 5605, 5703, 5704];
HFH.GLOBAL_LAST = 5104;
// order of the player bank on hfh-builder (all 163 cards, with 'Load Low Rarity Players' on), read on 30.10.2026
HFH.BUILDER_ORDER = [5001,5003,5101,5102,5201,5202,5203,5301,5302,5401,5402,5501,5502,5503,5504,5601,5602,5603,5701,5702,5801,5802,5004,5005,5901,5902,5903,5103,5104,5204,5205,5206,5303,5304,5305,5306,6001,6002,5505,5506,5507,6101,6102,5604,5605,5703,5704,2301,1601,1301,1201,1704,2707,2711,2605,2606,2510,2513,1109,1110,1139,1101,1103,1104,1105,1111,1605,1608,1610,1603,1604,1614,1231,1204,1216,1305,1331,1303,1311,1507,1506,1527,1503,1705,1707,1711,1702,2201,2701,2710,2704,2715,2705,1140,1131,1102,1133,1134,1135,1141,1112,1106,1234,1202,1203,1206,1207,1212,1213,1246,1335,1333,1341,1304,1302,1306,1307,1309,1537,1536,1557,1501,1502,1533,1512,1612,1703,2203,2204,2702,3202,1142,1136,1107,1108,1312,1513,1508,1511,1712,2202,2207,2205,2211,2713,2714,1404,1401,1403,1405,1409,1410,1412,2001,2021,3101,3205,3206,3106,3105,3103,3104,3102,3201,3210,3203,3212];
HFH.isGlobal = function (id) { const i = HFH.SP_ORDER.indexOf(id); if (i < 0) return true; return i <= HFH.SP_ORDER.indexOf(HFH.GLOBAL_LAST); };
})(typeof window !== 'undefined' ? window : globalThis);

// ---- changelog.js
/* HFH Simulator – update log for the page, newest first. Bigger steps are collected in one entry (05.11.2026).
   Each entry: version (or range), date, and the points in German and English (French and Spanish use English). No
   personal names here: the page is public. The detailed list per version is in the project notes. */
(function (root) {
'use strict';
const HFH = root.HFH;
HFH.VERSION = '4.63.243';
HFH.CHANGELOG = [
  {v: '4.63.243', date: '26.11.2026',
    de: ["Fehler aus 4.63.242 behoben: Die Ausdauer-Zählung war versehentlich abgeschaltet (verbrauchte Ausdauer und Ermüdungsstufe), dadurch lagen alle Scores um 1–2 % zu niedrig. Die Werte stimmen jetzt wieder mit 4.63.241 überein; ein neuer Test prüft das.","Potential-Guide: die vier neuen JP-Charaktere Sakusa (Winter Break), Komori (Winter Break), Aran (Winter Sports) und Sugawara (Winter Sports) mit ihrem besten Build und „Warum?“.","Die neuen JP-Charaktere sind jetzt auch im Wiki (eigene Seiten, Bilder, JP-Banner) und in der Peak Challenge (Engine und Daten dieser Version). Die JP-Bestteams bleiben: Keiner der vier macht eines davon besser."],
    en: ["Fixed a bug of 4.63.242: the stamina count was switched off by mistake (stamina used and fatigue level), so every score was 1–2 % too low. The values match 4.63.241 again; a new test checks it.","Potential guide: the four new JP characters Sakusa (Winter Break), Komori (Winter Break), Aran (Winter Sports) and Sugawara (Winter Sports) with their best build and “Why?”.","The new JP characters are now also in the wiki (own pages, pictures, JP banners) and in the Peak Challenge (engine and data of this version). The JP best teams stay: none of the four makes one of them better."],
    pt: ["Corrigido um erro da 4.63.242: a contagem de estamina estava desligada por engano (estamina gasta e nível de cansaço), por isso todos os scores ficavam 1–2 % abaixo. Os valores voltam a bater com a 4.63.241; um novo teste verifica isso.","Guia de potentials: os quatro novos personagens JP Sakusa (Winter Break), Komori (Winter Break), Aran (Winter Sports) e Sugawara (Winter Sports) com o melhor build e “Por quê?”.","Os novos personagens JP agora também estão na wiki (páginas próprias, imagens, banners JP) e no Peak Challenge (engine e dados desta versão). Os melhores times JP continuam: nenhum dos quatro melhora um deles."]},
  {v: '4.63.242', date: '26.11.2026',
    de: ["Neue JP-Charaktere aus dem JP-Update vom 26.11.2026: Kiyoomi Sakusa (Winter Break), Motoya Komori (Winter Break, Libero), Aran Ojiro (Winter Sports) und Koshi Sugawara (Winter Sports), mit Skills, Memories, Bonds (Winter Break, Winter Sports), Bildern und Werten aus den Spieldateien. Ihre Skills sind nach den Texten gebaut und noch nicht mit Mitschnitten geprüft.","Popup beim Öffnen: zeigt, was seit deinem letzten Besuch neu ist (höchstens 6 Versionen, „Alles anzeigen“ öffnet „Was ist neu“). Beim ersten Besuch kommt wie bisher die Tour."],
    en: ["New JP characters from the JP update of 26 Nov 2026: Kiyoomi Sakusa (Winter Break), Motoya Komori (Winter Break, libero), Aran Ojiro (Winter Sports) and Koshi Sugawara (Winter Sports), with skills, memories, bonds (Winter Break, Winter Sports), pictures and stats from the game files. Their skills are built from the texts and not yet checked against captures.","Popup on opening: shows what is new since your last visit (at most 6 versions, “Show all” opens “What’s new”). On the first visit the tour comes as before."],
    pt: ["Novos personagens JP da atualização JP de 26/11/2026: Kiyoomi Sakusa (Winter Break), Motoya Komori (Winter Break, líbero), Aran Ojiro (Winter Sports) e Koshi Sugawara (Winter Sports), com skills, memories, bonds (Winter Break, Winter Sports), imagens e atributos dos arquivos do jogo. As skills foram feitas pelos textos e ainda não foram conferidas com capturas.","Popup ao abrir: mostra o que há de novo desde a sua última visita (no máximo 6 versões, “Mostrar tudo” abre “Novidades”). Na primeira visita vem o tour como antes."]},
  {v: '4.63.241', date: '23.11.2026',
    de: ['„Bald in Global“ neu gerechnet: Die Zeitleiste stammte vom 19.11. und kannte die Regeländerungen seit 4.63.232 noch nicht (Lev und Kenma (Term-End), Bokuto (School Festival), Kuroo (School Flag), Aone (After-School)). Jedes Team der Zeitleiste hat mit den aktuellen Regeln neu gespielt (400 Matches), die acht aktuellen Bestteams sind als Kandidaten dabei, und alle „?“ sind neu gemessen. Am heutigen Global-Stand z. B. Power 292,4 → 330,2 und Receive 302,3 → 317,4, Block 306,2 → 293,9; am Ende der Zeitleiste (JP heute) Receive 471,0 → 459,5, Quick 464,3 → 439,5, Block 454,7 → 423,6, Power 459,4 → 419,4.', '„Die Nächsten“: Der Wert jedes kommenden Charakters ist gegen die neuen Global-Teams neu gemessen.', 'Nicht neu gesucht wurden die Zwischenschritte selbst: Für einen mittleren Zeitpunkt kann es unter den neuen Regeln ein besseres Team geben als das gezeigte.'],
    en: ['"Soon in Global" computed again: the timeline was from 19 Nov and did not know the rule changes since 4.63.232 (Lev and Kenma (Term-End), Bokuto (School Festival), Kuroo (School Flag), Aone (After-School)). Every team of the timeline played again under the current rules (400 matches), the eight current best teams are in as candidates, and every "?" is measured again. At today\'s Global point e.g. Power 292.4 → 330.2 and Receive 302.3 → 317.4, Block 306.2 → 293.9; at the end of the timeline (JP today) Receive 471.0 → 459.5, Quick 464.3 → 439.5, Block 454.7 → 423.6, Power 459.4 → 419.4.', '"Coming next": the value of every coming character is measured again against the new Global teams.', 'The steps in between were not searched again: for a point in the middle there may be a better team under the new rules than the one shown.'],
    pt: ['"Em breve no Global" recalculado: a linha do tempo era de 19/11 e não conhecia as mudanças de regras desde a 4.63.232 (Lev e Kenma (Term-End), Bokuto (School Festival), Kuroo (School Flag), Aone (After-School)). Cada time da linha do tempo jogou de novo com as regras atuais (400 partidas), os oito melhores times atuais entram como candidatos, e todos os "?" foram medidos de novo. No ponto atual do Global, p. ex. Power 292,4 → 330,2 e Receive 302,3 → 317,4, Block 306,2 → 293,9; no fim da linha do tempo (JP hoje) Receive 471,0 → 459,5, Quick 464,3 → 439,5, Block 454,7 → 423,6, Power 459,4 → 419,4.', '"Os próximos": o valor de cada personagem que vem foi medido de novo contra os novos times Global.', 'Os passos intermediários não foram buscados de novo: para um ponto no meio pode haver, com as novas regras, um time melhor do que o mostrado.']},
  {v: '4.63.240', date: '23.11.2026',
    de: ['Tierliste korrigiert: In 4.63.239 stammte sie aus einem abgebrochenen Lauf (pro Team nur 1 bis 2 von etwa 12 Plätzen gemessen), dadurch standen viele starke Charaktere auf F. Jetzt vollständig mit den Regeln und besten Teams von 4.63.239 gerechnet. Gegenüber 4.63.236 wechseln 13 Charaktere die Stufe, z. B. Aone (After-School) A → B: In den neuen Global-Teams spielt er nur die erste Rallye und wirkt danach von der Bank.'],
    en: ['Tier list fixed: in 4.63.239 it came from a run that was cut off (only 1 to 2 of about 12 slots measured per team), so many strong characters stood on F. Now computed completely with the rules and best teams of 4.63.239. Against 4.63.236, 13 characters change their tier, e.g. Aone (After-School) A → B: in the new Global teams he plays only the first rally and works from the bench after that.'],
    pt: ['Tier list corrigida: na 4.63.239 ela veio de uma execução interrompida (só 1 a 2 de cerca de 12 posições medidas por time), por isso muitos personagens fortes estavam em F. Agora calculada por completo com as regras e os melhores times da 4.63.239. Em relação à 4.63.236, 13 personagens mudam de nível, p. ex. Aone (After-School) A → B: nos novos times Global ele joga só o primeiro rally e depois age do banco.']},
  {v: '4.63.239', date: '23.11.2026',
    de: ['Aone (After-School), zwei weitere Regeln nach seinem Auswechseln (aus der Buff-Liste eines CC-Matches, kein Mitschnitt): Sein Block-Bonus für Spieler mit Block-Skill (Skill 1) bleibt, sobald er einmal auf dem Feld stand. Und die R2-Buffs mit 2 Netzüberquerungen („Spike Power Up“ +50 % und „Critical“), die ein Mitspieler bei Aones Wechsel gerade hält, gelten danach für den ganzen Satz: Jeder Spike dieses Spielers hat den Bonus und ist kritisch. Vorher fiel der Block-Bonus weg, und der Spike-Bonus galt nur für den nächsten Spike.', 'Alle acht Bestteams mit den drei Aone-Regeln (auch der aus 4.63.238) neu gesucht. Drei sind neu: Global · Power 294,0 → 328,3 (Futakuchi (After-School), Aone (After-School) und Tendo (Winter Break) starten und gehen nach Rallye 1 raus; dafür kommen Kenma (Term-End), Koganegawa (Sports Festival), Oikawa (School Festival) und Lev (Term-End)), Global · Block 289,7 → 293,9 und JP · Receive 456,2 → 459,5. Global · Receive (309,3 → 321,2) und Global · Quick (274,8 → 275,1) behalten ihr Team, nur der Wert steigt durch die Regeln. Die anderen drei JP-Teams ändern sich nicht.', 'Das „?“ der vier Global-Teams und von JP · Receive ist neu gerechnet, die Tierliste auch.'],
    en: ['Aone (After-School), two more rules after he is subbed out (from the buff list of a CC match, no capture): his Block bonus for players with a block skill (skill 1) stays once he has stood on the court. And the R2 buffs of 2 net crossings (“Spike Power Up” +50% and “Critical”) a teammate holds when Aone is subbed out last for the whole set from then on: every spike of that player has the bonus and is critical. Before, the Block bonus was gone and the spike bonus only counted for the next spike.', 'All eight best teams searched again with the three Aone rules (the one of 4.63.238 too). Three are new: Global · Power 294.0 → 328.3 (Futakuchi (After-School), Aone (After-School) and Tendo (Winter Break) start and leave after rally 1; Kenma (Term-End), Koganegawa (Sports Festival), Oikawa (School Festival) and Lev (Term-End) come in), Global · Block 289.7 → 293.9 and JP · Receive 456.2 → 459.5. Global · Receive (309.3 → 321.2) and Global · Quick (274.8 → 275.1) keep their team, only the value rises with the rules. The other three JP teams do not change.', 'The “?” of the four Global teams and of JP · Receive is recomputed, and so is the tier list.'],
    pt: ['Aone (After-School), mais duas regras depois que ele é substituído (da lista de buffs de uma partida de CC, sem captura): o bônus de Block para jogadores com skill de bloqueio (skill 1) continua, desde que ele tenha estado em quadra. E os buffs do R2 com 2 travessias de rede (“Spike Power Up” +50% e “Critical”) que um companheiro tem no momento da substituição de Aone passam a valer pelo set inteiro: todo ataque desse jogador tem o bônus e é crítico. Antes, o bônus de Block sumia e o bônus de ataque valia só para o próximo ataque.', 'Os oito melhores times foram buscados de novo com as três regras do Aone (inclusive a da 4.63.238). Três são novos: Global · Power 294,0 → 328,3 (Futakuchi (After-School), Aone (After-School) e Tendo (Winter Break) começam e saem após o rally 1; entram Kenma (Term-End), Koganegawa (Sports Festival), Oikawa (School Festival) e Lev (Term-End)), Global · Block 289,7 → 293,9 e JP · Receive 456,2 → 459,5. Global · Receive (309,3 → 321,2) e Global · Quick (274,8 → 275,1) mantêm o time, só o valor sobe com as regras. Os outros três times JP não mudam.', 'O “?” dos quatro times Global e do JP · Receive foi recalculado, e a tier list também.']},
  {v: '4.63.238', date: '23.11.2026',
    de: ['Aone (After-School): R2 und R4 wirken jetzt auch nach seinem Auswechseln weiter, sobald er einmal auf dem Feld stand: sichere kritische Spikes, während ein Block-Skill Cooldown hat (R2), neue AtkTech/DefTech-Stapel und der Block-Bonus pro Runde (R4). Vorher nur, solange er auf dem Feld stand. Neue Regel „Aones R2/R4 wirken von der Bank“, an.'],
    en: ['Aone (After-School): R2 and R4 now keep working after he is subbed out, once he has stood on the court: sure critical spikes while a block skill is on cooldown (R2), new AtkTech/DefTech stacks and the Block bonus per turn (R4). Before, only while he was on the court. New rule "Aone’s R2/R4 work from the bench", on.'],
    pt: ['Aone (After-School): R2 e R4 agora continuam funcionando depois que ele é substituído, desde que tenha estado em quadra: remates críticos garantidos enquanto uma skill de bloqueio está em cooldown (R2), novos acúmulos de AtkTech/DefTech e o bônus de Block por turno (R4). Antes, só enquanto ele estava em quadra. Nova regra, ligada.']},
  {v: '4.63.237', date: '23.11.2026',
    de: ['„Warum?“ bei jedem Vorschlag: Unter „Verbesserungen finden“ und in der Auswertung des AI Coach steht neben jedem Vorschlag ein Knopf „Warum?“. Der Simulator spielt dein Team und das Team mit der Änderung noch einmal in denselben 60 Matches und zeigt, was sich im Match ändert: wer vorne oder hinten startet, für wen der Libero reinkommt, welche Bonds oder welche Specialty dazukommen oder wegfallen, wie viel Score jeder Spieler vorher und nachher macht und wie oft er blockt, spikt oder sein Ultimate nutzt.', 'Dazu steht, wie sicher der Vorteil ist: Liegt der Unterschied nicht über dem Zufall, sagt die Seite das dazu.'],
    en: ['“Why?” on every suggestion: under “Find improvements” and in the AI Coach’s analysis every suggestion has a “Why?” button. The simulator plays your team and the team with the change again in the same 60 matches and shows what changes in the match: who starts in the front or back row, who the libero comes in for, which bonds or which specialty are gained or lost, how much every player scores before and after, and how often he blocks, spikes or uses his ultimate.', 'It also says how sure the gain is: when the difference is not larger than chance, the page tells you.'],
    pt: ['“Por quê?” em cada sugestão: em “Encontrar melhorias” e na análise do AI Coach, cada sugestão tem um botão “Por quê?”. O simulador joga de novo o seu time e o time com a mudança nas mesmas 60 partidas e mostra o que muda na partida: quem começa na frente ou no fundo, por quem o líbero entra, quais bonds ou qual especialidade entram ou saem, quanto cada jogador pontua antes e depois e quantas vezes ele bloqueia, ataca ou usa o ultimate.', 'Também diz o quão segura é a melhora: quando a diferença não passa do acaso, a página avisa.']},
  {v: '4.63.236', date: '22.11.2026',
    de: ['4.63.235 war falsch: Die Regel zu [Scoring Ace] von Lev Haiba (Term-End) beruhte auf einem falsch gelesenen Mitschnitt (den Ballwechsel hatte der Gegner gewonnen, deshalb wanderte das Ass dort nicht). Ein dritter JP-Mitschnitt zeigt die richtige Regel: Das Ass wandert nach jedem eigenen Punkt zum Punktemacher, auch wenn Lev direkt danach rausgeht. Sobald Lev aber nicht mehr auf dem Feld steht, verliert der Träger zu Beginn des nächsten Ballwechsels die +500 Grundwerte, die +15 % aus R2 werden nicht erneuert, und es kommen keine neuen R4-Stapel dazu; das Ass wandert von der Bank aus nicht mehr. Schon verteilte R4-Stapel bleiben. Belegt durch ein Match. Lev früh auszuwechseln, damit ein anderer das Ass behält, funktioniert also nicht; vor 4.63.235 rechnete der Simulator das zu gut. Annahme ohne Beleg: Steht der Libero für Lev auf dem Feld, pausieren die Boni ebenfalls.', 'Tetsuro Kuroo (School Flag) R4: Strength und Spirit fürs Team laufen weiter, nachdem er ausgewechselt wurde, sofern er einmal auf dem Feld stand. Quelle ist ein Screenshot aus dem Spiel, kein Mitschnitt. [Maintain] vergibt er weiterhin nur, solange er auf dem Feld steht.', 'Bestteams neu gesucht, „?“ jeweils altes Team nach richtiger Regel → neues Team: Global · Block 266,7 → 291,8 (Lev kommt nach Rallye 1 rein und bleibt, Kenma Kozume (Term-End) kommt dazu), JP · Quick 411,7 → 441,2, JP · Receive 426,8 → 455,6, JP · Block 416,1 → 424,1, JP · Power 416,6 → 420,4. In den vier JP-Teams spielt Lev (Term-End) nicht mehr. Die übrigen Bestteams wechseln Lev nicht aus und bleiben gleich. Die Tierliste ist mit den neuen Regeln und Teams neu gerechnet.'],
    en: ['4.63.235 was wrong: the rule on [Scoring Ace] of Lev Haiba (Term-End) came from a capture that was read wrongly (the opponent had won that rally, which is why the ace did not move there). A third JP capture shows the right rule: the ace moves to the scorer after every own point, also when Lev goes out right after it. But once Lev is no longer on the court, the holder loses the +500 Basic Stats at the start of the next rally, the +15 % of R2 is not renewed and no new R4 stacks are added; from the bench the ace no longer moves. R4 stacks already given stay. Evidence: one match. Subbing Lev out early so that someone else keeps the ace therefore does not work; before 4.63.235 the simulator rated that too high. Assumption without evidence: while the libero stands in for Lev the bonuses pause as well.', 'Tetsuro Kuroo (School Flag) R4: Strength and Spirit for the team go on after he is subbed out, provided he stood on the court once. The source is a screenshot from the game, not a capture. He still gives [Maintain] only while he is on the court.', 'Best teams searched again, “?” old team under the right rule → new team: Global · Block 266.7 → 291.8 (Lev comes in after rally 1 and stays, Kenma Kozume (Term-End) joins), JP · Quick 411.7 → 441.2, JP · Receive 426.8 → 455.6, JP · Block 416.1 → 424.1, JP · Power 416.6 → 420.4. Lev (Term-End) no longer plays in the four JP teams. The other best teams do not sub Lev out and stay the same. The tier list is recomputed with the new rules and teams.'],
    pt: ['A 4.63.235 estava errada: a regra do [Scoring Ace] de Lev Haiba (Term-End) veio de uma captura lida errado (o adversário tinha vencido aquele rally, por isso o ás não passou ali). Uma terceira captura do JP mostra a regra certa: o ás passa para quem pontuou depois de cada ponto próprio, mesmo quando Lev sai logo em seguida. Mas assim que Lev não está mais em quadra, o portador perde os +500 de atributos básicos no início do rally seguinte, os +15 % do R2 não são renovados e não entram novos stacks do R4; do banco o ás não passa mais. Os stacks do R4 já dados ficam. Evidência: uma partida. Tirar Lev cedo para outro ficar com o ás, portanto, não funciona; antes da 4.63.235 o simulador avaliava isso alto demais. Suposição sem evidência: enquanto o líbero está no lugar de Lev, os bônus também pausam.', 'Tetsuro Kuroo (School Flag) R4: Strength e Spirit para o time continuam depois que ele é substituído, desde que tenha estado em quadra uma vez. A fonte é uma captura de tela do jogo, não uma captura de rede. Ele continua dando [Maintain] só enquanto está em quadra.', 'Melhores times buscados de novo, “?” time antigo com a regra certa → time novo: Global · Block 266,7 → 291,8 (Lev entra após o rally 1 e fica, Kenma Kozume (Term-End) entra no time), JP · Quick 411,7 → 441,2, JP · Receive 426,8 → 455,6, JP · Block 416,1 → 424,1, JP · Power 416,6 → 420,4. Lev (Term-End) não joga mais nos quatro times do JP. Os outros melhores times não tiram Lev e ficam iguais. A tier list foi recalculada com as novas regras e times.']},
  {v: '4.63.235', date: '21.11.2026',
    de: ['Regel aus zwei JP-Mitschnitten: [Scoring Ace] von Lev Haiba (Term-End) wandert am Ende eines Ballwechsels nur dann zum Punktemacher, wenn Lev danach auf dem Feld bleibt. Wird er nach genau diesem Ballwechsel ausgewechselt, behält er das Ass selbst und nimmt es mit auf die Bank; von der Bank aus wandert es nie. Vorher bekam der Punktemacher das Ass auch dann, und das Team spielte den Rest des Matches mit einem Ass, das es im Spiel nicht hat. Lev nach Rallye 1 auszuwechseln bringt deshalb nichts mehr.', 'Bestteams neu gesucht, „?“ jeweils altes Team nach neuer Regel → neues Team: Global · Block 263,5 → 285,0 (Lev bleibt das ganze Match auf dem Feld; neu in der Startsechs Aone (After-School) und Atsumu Miya (Winter Break), Kuroo und Tsukishima (Fireworks Festival) sind raus), JP · Quick 402,3 → 445,4, JP · Block 413,7 → 457,8, JP · Power 414,2 → 436,9, JP · Receive 459,9 → 465,3. In den JP-Teams geht Lev erst nach Rallye 2 oder 3 raus oder steht auf einem anderen Platz. Die übrigen Bestteams haben Lev (Term-End) nicht oder wechseln ihn nicht aus und bleiben gleich. Die Tierliste ist noch nicht neu gerechnet.'],
    en: ['Rule from two JP captures: [Scoring Ace] of Lev Haiba (Term-End) moves to the scorer at the end of a rally only when Lev stays on the court afterwards. When he is subbed out after exactly that rally he keeps the ace himself and takes it to the bench; it never moves from the bench. Before, the scorer got the ace in that case too, and the team played the rest of the match with an ace it does not have in the game. Subbing Lev out after rally 1 therefore no longer pays off.', 'Best teams searched again, “?” each time old team under the new rule → new team: Global · Block 263.5 → 285.0 (Lev stays on the court for the whole match; new in the starting six are Aone (After-School) and Atsumu Miya (Winter Break), Kuroo and Tsukishima (Fireworks Festival) are out), JP · Quick 402.3 → 445.4, JP · Block 413.7 → 457.8, JP · Power 414.2 → 436.9, JP · Receive 459.9 → 465.3. In the JP teams Lev leaves only after rally 2 or 3 or stands on another place. The other best teams do not have Lev (Term-End) or do not sub him out and stay the same. The tier list has not been recomputed yet.'],
    pt: ['Regra de duas capturas do JP: o [Scoring Ace] de Lev Haiba (Term-End) passa para quem pontuou no fim de um rally só quando Lev continua em quadra depois. Se ele é substituído logo após esse rally, fica com o ás e o leva para o banco; do banco o ás nunca passa. Antes, quem pontuou recebia o ás também nesse caso, e o time jogava o resto da partida com um ás que não tem no jogo. Por isso tirar o Lev após o rally 1 não compensa mais.', 'Melhores times buscados de novo, “?” sempre time antigo com a regra nova → time novo: Global · Block 263,5 → 285,0 (Lev fica em quadra a partida inteira; entram no sexteto inicial Aone (After-School) e Atsumu Miya (Winter Break), saem Kuroo e Tsukishima (Fireworks Festival)), JP · Quick 402,3 → 445,4, JP · Block 413,7 → 457,8, JP · Power 414,2 → 436,9, JP · Receive 459,9 → 465,3. Nos times do JP, Lev só sai após o rally 2 ou 3 ou fica em outro lugar. Os outros melhores times não têm Lev (Term-End) ou não o substituem e ficam iguais. A tier list ainda não foi recalculada.']},
  {v: '4.63.234', date: '21.11.2026',
    de: ['Die besten Matches ansehen: Nach einer Simulation stehen unter dem Ergebnis die fünf besten Matches. Ein Klick spielt das Match in der Match-Ansicht noch einmal ab, automatisch und mit demselben Score wie in der Simulation.', 'Potential-Guide, neuer Test für gleichwertige Plätze: Jedes Match läuft mit demselben Zufallswert einmal pro Hauptwert. Ändert kein Hauptwert auch nur ein einziges der 100 Matches, steht das jetzt im „Warum?“ statt einer Reihe mit „±0 %“. Das trifft Platz II bei 30 Charakteren (u. a. 17 der 18 Liberos) und Platz IV bei einem.'],
    en: ['Watch the best matches: after a simulation the five best matches are listed under the result. One click plays the match again in the match view, on auto and with the same score as in the simulation.', 'Potential guide, new test for equal slots: every match runs with the same random seed once per main stat. When no main stat changes even one of the 100 matches, “Why?” now says so instead of a row of “±0 %”. This applies to slot II of 30 characters (among them 17 of the 18 liberos) and slot IV of one.'],
    pt: ['Ver as melhores partidas: depois de uma simulação, as cinco melhores partidas aparecem abaixo do resultado. Um clique roda a partida de novo na tela da partida, no automático e com a mesma pontuação da simulação.', 'Guia de potenciais, novo teste para slots equivalentes: cada partida roda com a mesma semente uma vez por atributo principal. Quando nenhum atributo principal muda nem uma das 100 partidas, o “Por quê?” diz isso em vez de uma fileira de “±0 %”. Vale para o slot II de 30 personagens (entre eles 17 dos 18 líberos) e o slot IV de um.']},
  {v: '4.63.233', date: '21.11.2026',
    de: ['Potential-Guide, „Warum?“: Liegen auf einem Platz alle Hauptwerte unter 0,3 % auseinander, steht dort nur noch das und kein Satz mehr über den zufällig zuerst genannten Wert. Vorher stand z. B. bei jedem Libero auf Platz II „Strength: mehr Krit-Schaden bei Aufschlag, Zuspiel und Spike“, obwohl ein Libero weder aufschlägt noch spikt.'],
    en: ['Potential guide, “Why?”: when all main stats of a slot are less than 0.3 % apart, the slot now says only that and no longer adds a sentence about the stat that happens to be listed first. Before, every libero showed “Strength: more critical damage on serve, set and spike” on slot II, although a libero neither serves nor spikes.'],
    pt: ['Guia de potenciais, “Por quê?”: quando todos os atributos principais de um slot ficam a menos de 0,3 % de diferença, o slot mostra só isso e não mais uma frase sobre o atributo que por acaso aparece primeiro. Antes, todo líbero mostrava “Strength: mais dano crítico em saque, levantamento e ataque” no slot II, embora um líbero não saque nem ataque.']},
  {v: '4.63.232', date: '20.11.2026',
    de: ['Drei Regeln aus JP-Mitschnitten (Kalibrierung 31): Lev Haiba (Term-End) kopiert 50 % seiner eigenen Werte, solange er selbst [Scoring Ace] hat (Grundwerte bis +2000; vorher 0). Kenma Kozume (Term-End) S1 zählt höchstens 20 [Maintain]-Stapel, also +20 % Set/Receive statt +25 %. Bokuto (School Festival) ist nicht mehr ab dem Anpfiff im Awakening: Sein Team erwacht im 1. Ballwechsel bei 120 Moral und bleibt es bis zum Ende.', 'Bestteams: „?“ von JP · Receive 464,7 (vorher 468,3), JP · Power 455,3 (462,5), JP · Quick 446,9 (466,9), JP · Block 459,3 (469,9); Global ändert sich um weniger als 0,1 %. Tierliste neu gerechnet: 11 Stufenwechsel, u. a. Sugawara (After-School) A → C, Koganegawa (Sports Festival) B → A.'],
    en: ['Three rules from JP captures (calibration 31): Lev Haiba (Term-End) copies 50 % of his own stats while he holds [Scoring Ace] himself (Basic Stats up to +2000; before 0). Kenma Kozume (Term-End) S1 counts at most 20 [Maintain] stacks, so +20 % Set/Receive instead of +25 %. Bokuto (School Festival) is no longer awakened from kick-off: his side awakens in rally 1 at 120 morale and stays awake to the end.', 'Best teams: “?” of JP · Receive 464.7 (before 468.3), JP · Power 455.3 (462.5), JP · Quick 446.9 (466.9), JP · Block 459.3 (469.9); Global changes by less than 0.1 %. Tier list recomputed: 11 tier changes, among them Sugawara (After-School) A → C, Koganegawa (Sports Festival) B → A.'],
    pt: ['Três regras de capturas do JP (calibração 31): Lev Haiba (Term-End) copia 50 % dos próprios atributos enquanto ele mesmo tem [Scoring Ace] (atributos básicos até +2000; antes 0). O S1 de Kenma Kozume (Term-End) conta no máximo 20 stacks de [Maintain], ou seja +20 % de Set/Receive em vez de +25 %. Bokuto (School Festival) não começa mais em Awakening: o time dele desperta no rally 1 com 120 de moral e fica assim até o fim.', 'Melhores times: “?” de JP · Receive 464,7 (antes 468,3), JP · Power 455,3 (462,5), JP · Quick 446,9 (466,9), JP · Block 459,3 (469,9); o Global muda menos de 0,1 %. Tier list recalculada: 11 mudanças de tier, entre elas Sugawara (After-School) A → C, Koganegawa (Sports Festival) B → A.']},
  {v: '4.63.231', date: '20.11.2026',
    de: ['Beste Teams, JP · Power: Kenji Futakuchi (After-School) kommt nach Rallye 1 für Koganegawa auf Pos 5, schlägt den 3. Spike des Matches (meist [ULTRA SPIKE]) und geht nach Rallye 2 für Konoha wieder raus. Solange sein [ULTRA SPIKE] abklingt, bekommen die Spikes des Teams einen Bonus, auch wenn er schon auf der Bank sitzt: +0,6 % Score (8.000 Matches), „?“ 462,5. Das Team nutzt jetzt alle 4 Wechsel und alle 6 Bankplätze.', 'Die eigene „?“-Erklärung findet die Position auch für einen Spieler, der für einen Eingewechselten kommt.'],
    en: ['Best teams, JP · Power: Kenji Futakuchi (After-School) comes in for Koganegawa on pos 5 after rally 1, takes the 3rd spike of the match (mostly [ULTRA SPIKE]) and goes out for Konoha after rally 2. While his [ULTRA SPIKE] cools down the team’s spikes get a bonus, also once he sits on the bench: +0.6 % score (8,000 matches), “?” 462.5. The team now uses all 4 subs and all 6 bench places.', 'The own “?” explanation finds the position also for a player who comes in for a sub.'],
    pt: ['Melhores times, JP · Power: Kenji Futakuchi (After-School) entra no lugar de Koganegawa na pos 5 após o rally 1, faz o 3º spike da partida (quase sempre [ULTRA SPIKE]) e sai para o Konoha após o rally 2. Enquanto o [ULTRA SPIKE] dele recarrega, os spikes do time ganham um bônus, mesmo com ele já no banco: +0,6 % de score (8.000 partidas), “?” 462,5. O time agora usa as 4 trocas e os 6 lugares do banco.', 'A explicação “?” própria encontra a posição também para um jogador que entra no lugar de quem já entrou.']},
  {v: '4.63.230', date: '20.11.2026',
    de: ['3D-Ansicht ruckelt nicht mehr: Der Ball springt nicht mehr von den Händen zurück auf seine Flugbahn (der Kontakt kam bei langen Pässen bis zu 0,37 s zu früh), Spieler drehen sich im Stand nicht mehr ruckartig um ihren Standfuß, und Blocker rutschen vor dem Sprung nicht mehr zur Seite.'],
    en: ['3D view no longer jerks: the ball no longer jumps off the hands back onto its way (on long passes the contact came up to 0.37 s early), players no longer snap round on their standing foot, and blockers no longer slide sideways before the jump.'],
    pt: ['A visão 3D não dá mais trancos: a bola não pula mais das mãos de volta para a trajetória (em passes longos o contato vinha até 0,37 s cedo demais), os jogadores não giram mais de repente sobre o pé de apoio e os bloqueadores não deslizam mais para o lado antes do salto.']},
  {v: '4.63.229', date: '20.11.2026',
    de: ['3D-Ansicht nach den Server-Daten mitgeschnittener JP-Matches: Ballflüge dauern und fallen wie im Spiel (der Pass zum Zuspieler steigt jetzt rund 4,4 m in 1,4 s statt 2,3 m). Angegriffen wird 2,4 m vor dem Netz nach einem Anlauf aus etwa 5,7 m, der Zuspieler stellt sich 1 m rechts der Mitte auf, und die vordere Reihe der aufschlagenden Seite wartet am Netz.', '3D-Ansicht: Vom Punkt bis zum nächsten Aufschlag vergeht so viel Zeit wie im Spiel, je nach Vorbereitungsanimation des Aufschlägers 4,6 bis 7,3 s, mit denselben Häufigkeiten wie im Spiel. Der nächste Aufschläger geht schon während des Jubels zur Linie. Am Spielablauf und an den Werten ändert sich nichts.'],
    en: ['3D view after the server data of captured JP matches: ball flights last and fall as in the game (the pass to the setter now rises about 4.4 m in 1.4 s instead of 2.3 m). Attacks are hit 2.4 m from the net after a run-up from about 5.7 m, the setter stands 1 m right of the middle, and the serving side’s front row waits at the net.', '3D view: from a point to the next serve takes as long as in the game, 4.6 to 7.3 s depending on the server’s ready motion, with the same shares as in the game. The next server walks to the line during the celebration. The match itself and its values do not change.'],
    pt: ['Visão 3D com os dados do servidor de partidas JP capturadas: os voos da bola duram e caem como no jogo (o passe para o levantador agora sobe cerca de 4,4 m em 1,4 s em vez de 2,3 m). O ataque é feito a 2,4 m da rede depois de uma corrida de cerca de 5,7 m, o levantador fica 1 m à direita do meio e a linha da frente do lado que saca espera na rede.', 'Visão 3D: do ponto até o próximo saque passa o mesmo tempo que no jogo, de 4,6 a 7,3 s conforme a animação de preparação do sacador, com as mesmas frequências do jogo. O próximo sacador vai para a linha durante a comemoração. A partida em si e os valores não mudam.']},
  {v: '4.63.228', date: '19.11.2026',
    de: ['Atsumu (Winter Break) R2: Jeder aktive Pass-Skill der eigenen Spieler zählt jetzt, nicht nur Pass-Ults, wie auf dem Server (mitgeschnittene JP-Matches, 7 von 7). Z. B. geben Osamus (Winter Break) S2 und Nishinoyas (Jazz) S2 einen Stapel (+10 % Set für den PGS) und verkürzen den PGS-Cooldown um 1.'],
    en: ['Atsumu (Winter Break) R2: every active Set skill of your players now counts, not only Set Ultimates, as on the server (captured JP matches, 7 of 7). E.g. Osamu (Winter Break) S2 and Nishinoya (Jazz) S2 give a stack (+10 % Set for the PGS) and cut the PGS cooldown by 1.'],
    pt: ['Atsumu (Winter Break) R2: toda habilidade ativa de levantamento dos seus jogadores agora conta, não só os Ultimates de levantamento, como no servidor (partidas JP capturadas, 7 de 7). P. ex. o S2 de Osamu (Winter Break) e o S2 de Nishinoya (Jazz) dão um acúmulo (+10 % de Set para o PGS) e reduzem o cooldown do PGS em 1.']},
  {v: '4.63.227', date: '19.11.2026',
    de: ['Beste Teams, JP · Block: Koshi Sugawara (After-School) sitzt auf dem 6. Bankplatz, der seit 4.63.225 frei war. Er kommt nie aufs Feld, sein R4 gibt dem Team aber auch von der Bank ATK- und DEF-Technique: +2,1 % Score, „?“ 469,9. Er trägt keine Memory, seine eigene trägt Oikawa.', 'Tierliste mit den Regeln bis 4.63.225 neu gerechnet (Atsumu WB S3 vor S4, Futakuchi R2/R4 nach dem Auswechseln, Daichi School Flag, neue Bestteams): 30 Charaktere wechseln die Stufe, u. a. Atsumu (Winter Break) S → A, Sakusa und Bokuto (Blazing Beach) B → A.'],
    en: ['Best teams, JP · Block: Koshi Sugawara (After-School) sits on the 6th bench place, which was free since 4.63.225. He never comes on, but his R4 gives the team ATK and DEF Technique from the bench too: +2.1 % score, “?” 469.9. He wears no memory, Oikawa wears his own.', 'Tier list recomputed with the rules up to 4.63.225 (Atsumu WB S3 before S4, Futakuchi R2/R4 after sub-out, Daichi School Flag, new best teams): 30 characters change tier, among them Atsumu (Winter Break) S → A, Sakusa and Bokuto (Blazing Beach) B → A.'],
    pt: ['Melhores times, JP · Block: Koshi Sugawara (After-School) fica no 6º lugar do banco, livre desde a 4.63.225. Ele nunca entra em quadra, mas o R4 dele dá ao time ATK e DEF Technique também do banco: +2,1 % de score, “?” 469,9. Ele não usa memory, a dele fica com o Oikawa.', 'Tier list recalculada com as regras até a 4.63.225 (Atsumu WB S3 antes do S4, Futakuchi R2/R4 depois de sair, Daichi School Flag, novos melhores times): 30 personagens mudam de tier, entre eles Atsumu (Winter Break) S → A, Sakusa e Bokuto (Blazing Beach) B → A.']},
  {v: '4.63.226', date: '19.11.2026',
    de: ['Beste Teams, Global · Block: Osamu Miya (Winter Break) mit der Memory von Daichi Sawamura (SSR) startet auf Position 6 statt Atsumu Miya (UR); Kunimi auf der Bank trägt dafür die Memory von Atsumu (Winter Break). Nachgemessen mit 2000 Matches: +1,1 % (311,0 statt 307,7).'],
    en: ['Best teams, Global · Block: Osamu Miya (Winter Break) with the memory of Daichi Sawamura (SSR) starts on position 6 instead of Atsumu Miya (UR); Kunimi on the bench carries the memory of Atsumu (Winter Break) instead. Measured with 2000 matches: +1.1 % (311.0 instead of 307.7).'],
    pt: ['Melhores times, Global · Block: Osamu Miya (Winter Break) com a memória de Daichi Sawamura (SSR) começa na posição 6 no lugar de Atsumu Miya (UR); Kunimi no banco leva a memória de Atsumu (Winter Break). Medido com 2000 partidas: +1,1 % (311,0 em vez de 307,7).']},
  {v: '4.63.225', date: '19.11.2026',
    de: ['Beste Teams, JP · Block: Der Wechsel Daichi Sawamura (SSR) für Osamu Miya (UR) nach Rallye 1 ist entfernt, Daichi steht nicht mehr auf der Bank. Er stand als OP nur hinter dem Libero und kam nie aufs Feld; der Score ist mit und ohne ihn gleich.'],
    en: ['Best teams, JP · Block: the sub Daichi Sawamura (SSR) for Osamu Miya (UR) after rally 1 is removed, Daichi is no longer on the bench. As an OP he only stood behind the libero and never came on; the score is the same with and without him.'],
    pt: ['Melhores times, JP · Block: a troca Daichi Sawamura (SSR) por Osamu Miya (UR) após o rally 1 foi removida, Daichi não está mais no banco. Como OP ele só ficava atrás do líbero e nunca entrava em quadra; o score é o mesmo com e sem ele.']},
  {v: '4.63.224', date: '19.11.2026',
    de: ['Daichi (School Flag) S1: Bei jedem Ballkontakt der eigenen Spieler gibt S1 jetzt zusätzlich zu S3 Basiswerte +1/1,5/2 % je [Fly] für 2 Netzüberquerungen, wie auf dem Server (mitgeschnittene JP-Matches). Vorher fehlte dieser Teil.', 'Daichi (School Flag) S3: Die 5 Ausdauer beim eigenen Punkt gibt es erst ab 6 [Fly], wie auf dem Server. Vorher bei jedem Punkt.'],
    en: ['Daichi (School Flag) S1: on every touch of your players S1 now gives Basic Stats +1/1.5/2 % per [Fly] for 2 net crossings in addition to S3, as on the server (captured JP matches). Before, this part was missing.', 'Daichi (School Flag) S3: the 5 Stamina on your point now only come from 6 [Fly], as on the server. Before, on every point.'],
    pt: ['Daichi (School Flag) S1: a cada toque dos seus jogadores o S1 agora dá atributos básicos +1/1,5/2 % por [Fly] por 2 travessias da rede, além do S3, como no servidor (partidas JP capturadas). Antes, essa parte faltava.', 'Daichi (School Flag) S3: as 5 de Stamina no ponto do seu time agora só vêm a partir de 6 [Fly], como no servidor. Antes, em todo ponto.']},
  {v: '4.63.223', date: '19.11.2026',
    de: ['Beste Teams: JP · Block mit Kageyama (Jazz) statt Narita auf Platz 4, Global · Power mit Kindaichi statt Kuroo (Fireworks Festival) auf Platz 3. Beide Tausche hatte das neue „?“ vorgeschlagen; nachgemessen besser, die „?“ sind neu (JP · Block 460,5 statt 452,7, Global · Power 294,0 statt 293,0).'],
    en: ['Best teams: JP · Block with Kageyama (Jazz) instead of Narita on spot 4, Global · Power with Kindaichi instead of Kuroo (Fireworks Festival) on spot 3. The new “?” had suggested both swaps; measured again they are better, the “?” are new (JP · Block 460.5 instead of 452.7, Global · Power 294.0 instead of 293.0).'],
    pt: ['Melhores times: JP · Block com Kageyama (Jazz) no lugar de Narita na posição 4, Global · Power com Kindaichi no lugar de Kuroo (Fireworks Festival) na posição 3. O novo “?” sugeriu as duas trocas; medidas de novo, são melhores, os “?” são novos (JP · Block 460,5 em vez de 452,7, Global · Power 294,0 em vez de 293,0).']},
  {v: '4.63.222', date: '19.11.2026',
    de: ['Beste Teams: In allen acht Teams ist der Hauptangreifer als „Spikt immer“ eingetragen (Bokuto in JP, Korai in Global). Das Feld war nie gesucht worden; damit sind die Teams bis zu 1 % besser. Die „?“ sind neu gerechnet, z. B. Global · Receive 309,3 statt 302,3.', 'Coach: Die Erklärung zu „Was jedes Positional Advantage bringt“ sagt jetzt, dass die Prozente vom Gesamt-Score sind und sich nicht zusammenzählen lassen.'],
    en: ['Best teams: in all eight teams the main attacker is set as “Always spikes” (Bokuto in JP, Korai in Global). The field had never been searched; the teams are up to 1 % better with it. The “?” are recomputed, e.g. Global · Receive 309.3 instead of 302.3.', 'Coach: the note of “What each Positional Advantage brings” now says that the percentages are of the total score and do not add up.'],
    pt: ['Melhores times: nos oito times o atacante principal está como “Ataca sempre” (Bokuto no JP, Korai no Global). O campo nunca tinha sido buscado; com ele os times ficam até 1 % melhores. Os “?” foram recalculados, p. ex. Global · Receive 309,3 em vez de 302,3.', 'Coach: a nota de “O que cada Positional Advantage rende” agora diz que as porcentagens são do score total e não se somam.']},
  {v: '4.63.221', date: '19.11.2026',
    de: ['Coach: „Was jedes Positional Advantage bringt“ spielt 100 Matches mit allen PAs und dieselben ohne jedes einzelne. Danach steht in jeder PA-Zeile, wie viel Prozent das Team ohne es verliert.'],
    en: ['Coach: “What each Positional Advantage brings” plays 100 matches with all PAs and the same ones without each of them. Each PA row then shows how much the team loses without it.'],
    pt: ['Coach: “O que cada Positional Advantage rende” joga 100 partidas com todos os PAs e as mesmas sem cada um. Depois cada linha de PA mostra quanto o time perde sem ele.']},
  {v: '4.63.220', date: '19.11.2026',
    de: ['Futakuchi (After-School): Die Stapel aus R2 (Basiswerte) und R4 (Strength), die er seinen Mitspielern gibt, bleiben jetzt auch nach seinem Auswechseln bis zum Matchende, wie auf dem Server (mitgeschnittenes JP-Match). Vorher endeten sie, sobald er auf der Bank saß.'],
    en: ['Futakuchi (After-School): the R2 (Basic Stats) and R4 (Strength) stacks he gives his teammates now stay after he is subbed out until the end of the match, as on the server (captured JP match). Before, they ended as soon as he sat on the bench.'],
    pt: ['Futakuchi (After-School): os acúmulos de R2 (atributos básicos) e R4 (Strength) que ele dá aos colegas agora ficam até o fim da partida mesmo depois que ele é substituído, como no servidor (partida JP capturada). Antes, terminavam assim que ele ia para o banco.']},
  {v: '4.63.219', date: '19.11.2026',
    de: ['Atsumu (Winter Break): Die +20 % ATK Technique aus S3 zählen jetzt schon, wenn S4 prüft, ob seine ATK Technique für den kritischen nächsten Pass reicht (mindestens 40 %), wie auf dem Server (mitgeschnittene JP-Matches). Vorher kam S3 erst nach der Prüfung.'],
    en: ['Atsumu (Winter Break): the +20 % ATK Technique from S3 now already counts when S4 checks whether his ATK Technique is enough for the critical next set (at least 40 %), as on the server (captured JP matches). Before, S3 came only after the check.'],
    pt: ['Atsumu (Winter Break): os +20 % de ATK Technique do S3 agora já contam quando o S4 verifica se a ATK Technique dele basta para o próximo levantamento crítico (pelo menos 40 %), como no servidor (partidas JP capturadas). Antes, o S3 vinha só depois da verificação.']},
  {v: '4.63.218', date: '19.11.2026',
    de: ['Beste Teams, JP · Quick: Kenma (Term-End) startet statt Sawamura (School Flag) auf Platz 2 (+0,4 %). Die „?“ aller vier JP-Teams sind mit der aktuellen Engine neu gerechnet (zuletzt am 17.11.): JP · Receive 468,0 statt 477,9, JP · Quick 465,6 statt 492,7, Power und Block unverändert.', 'Tierlist neu gerechnet mit den aktuellen acht Bestteams (auch den neuen Global-Teams mit Futakuchi): 26 Charaktere wechseln die Stufe, z. B. Futakuchi (After-School) C → B, Terushima (Fireworks Festival) B → A, Sakusa A → B.'],
    en: ['Best teams, JP · Quick: Kenma (Term-End) starts instead of Sawamura (School Flag) on spot 2 (+0.4 %). The “?” of all four JP teams are recomputed with the current engine (last done on 17.11.): JP · Receive 468.0 instead of 477.9, JP · Quick 465.6 instead of 492.7, Power and Block unchanged.', 'Tier list recomputed with the current eight best teams (the new Global teams with Futakuchi too): 26 characters change tier, e.g. Futakuchi (After-School) C → B, Terushima (Fireworks Festival) B → A, Sakusa A → B.'],
    pt: ['Melhores times, JP · Quick: Kenma (Term-End) começa no lugar de Sawamura (School Flag) na posição 2 (+0,4 %). Os “?” dos quatro times JP foram recalculados com a engine atual (último em 17.11.): JP · Receive 468,0 em vez de 477,9, JP · Quick 465,6 em vez de 492,7, Power e Block sem mudança.', 'Tier list recalculada com os oito melhores times atuais (também os novos times Global com Futakuchi): 26 personagens mudam de tier, p. ex. Futakuchi (After-School) C → B, Terushima (Fireworks Festival) B → A, Sakusa A → B.']},
  {v: '4.63.217', date: '19.11.2026',
    de: ['Kita (Fireworks Festival) S4: Debuffs entfernen, +15 % ATK/DEF Technique und die neuen [Defense]-Stapel wirken jetzt schon für seine eigene S4-Annahme, wie auf dem Server (mitgeschnittene JP-Matches, 4 von 4 Fällen). Vorher erst danach.'],
    en: ['Kita (Fireworks Festival) S4: removing debuffs, +15 % ATK/DEF Technique and the new [Defense] stacks now already count for his own S4 receive, as on the server (captured JP matches, 4 of 4 cases). Before, only after it.'],
    pt: ['Kita (Fireworks Festival) S4: remover debuffs, +15 % de ATK/DEF Technique e os novos acúmulos de [Defense] agora já contam para a própria recepção S4 dele, como no servidor (partidas JP capturadas, 4 de 4 casos). Antes, só depois dela.']},
  {v: '4.63.216', date: '19.11.2026',
    de: ['Am PC stehen die Beste-Teams-Tabs in zwei Zeilen: oben die vier JP-Teams, unten die vier Global-Teams.'],
    en: ['On PC the best-team tabs sit in two rows: the four JP teams on top, the four Global teams below.'],
    pt: ['No PC as abas dos melhores times ficam em duas linhas: em cima os quatro times JP, embaixo os quatro times Global.']},
  {v: '4.63.215', date: '19.11.2026',
    de: ['Am PC brechen die Team-Tabs in eine zweite Zeile um, wenn sie nicht in eine passen. Vorher war Global · Block abgeschnitten und ließ sich mit der Maus nicht erreichen.'],
    en: ['On PC the team tabs wrap into a second row when they do not fit in one. Before, Global · Block was cut off and could not be reached with the mouse.'],
    pt: ['No PC as abas de times quebram para uma segunda linha quando não cabem em uma. Antes, Global · Block ficava cortada e não dava para alcançá-la com o mouse.']},
  {v: '4.63.214', date: '19.11.2026',
    de: ['Die Seite ist wieder kleiner (etwa 1 MB): Die Skill-Beschreibungen in „? Wozu im Team“ werden aus den Spieldaten gebaut statt in jeder Erklärung gespeichert. Das soll fehlende Bilder auf dem Handy beheben.'],
    en: ['The page is smaller again (about 1 MB): the skill descriptions in “? Why in the team” are built from the game data instead of being stored in every explanation. This should fix missing pictures on phones.'],
    pt: ['A página ficou menor de novo (cerca de 1 MB): as descrições das habilidades em “? Para que no time” são geradas a partir dos dados do jogo em vez de ficarem salvas em cada explicação. Isso deve corrigir imagens que faltavam no celular.']},
  {v: '4.63.213', date: '19.11.2026',
    de: ['Futakuchi (After-School) ist jetzt in Global. Neue Global-Bestteams: Receive +10,4 % (Futakuchi schlägt den 1. Spike für sein S3, Tanaka macht den ersten Punkt), Power +3,6 % (Futakuchi beim Anpfiff, Hirugami mit Levs SSR-Memory: mit Aones Blazing-Beach-Memory spielte er in Rallye 1 zu), Block +1,5 %. „Bald in Global“ misst die kommenden Charaktere gegen diese Teams.', '„Bald in Global“: ein fester Block-Leader („Führt immer den Block“) macht 18 Teams besser, meist Kuroo (Fireworks Festival). Die „?“-Erklärungen sind neu: Sie beschrieben bei manchen Teams eine ältere Variante derselben Aufstellung, und S1 bis S4 wurden nie gemessen (nur R2/R4).', '„? Wozu im Team“: pro Skill eine Zeile mit Level und dem Verlust ohne ihn; die Beschreibung klappt mit dem Pfeil auf.', 'Bonds: Steht ein Bond-Mitglied beim Anpfiff hinter dem Libero, steht beim Bond „Gestartet, wirkt aber nicht“.'],
    en: ['Futakuchi (After-School) is in Global now. New Global best teams: Receive +10.4 % (Futakuchi hits the 1st spike for his S3, Tanaka scores the first point), Power +3.6 % (Futakuchi at kick-off, Hirugami with Lev’s SSR memory: with Aone’s Blazing Beach memory he set in rally 1), Block +1.5 %. “Soon in Global” measures the coming characters against these teams.', '“Soon in Global”: a fixed block leader (“Always leads the block”) makes 18 teams better, mostly Kuroo (Fireworks Festival). The “?” explanations are new: for some teams they described an older variant of the same lineup, and S1 to S4 were never measured (only R2/R4).', '“? Why in the team”: one line per skill with its level and the loss without it; the description opens with the arrow.', 'Bonds: when a bond member stands behind the libero at kick-off, the bond says “Started, but does not work”.'],
    pt: ['Futakuchi (After-School) já está no Global. Novos melhores times do Global: Receive +10,4 % (Futakuchi faz o 1.º remate pelo seu S3, Tanaka faz o primeiro ponto), Power +3,6 % (Futakuchi no saque inicial, Hirugami com a memória SSR do Lev: com a memória Blazing Beach do Aone ele levantava no rali 1), Block +1,5 %. “Em breve no Global” mede os próximos personagens contra esses times.', '“Em breve no Global”: um líder de bloqueio fixo (“Sempre lidera o bloqueio”) melhora 18 times, quase sempre Kuroo (Fireworks Festival). As explicações “?” são novas: em alguns times descreviam uma variante antiga da mesma escalação, e S1 a S4 nunca eram medidos (só R2/R4).', '“? Para que no time”: uma linha por habilidade com o nível e a perda sem ela; a descrição abre com a seta.', 'Vínculos: quando um membro do vínculo está atrás do líbero no saque inicial, o vínculo diz “Ativado, mas não funciona”.']},
  {v: '4.63.212', date: '19.11.2026',
    de: ['„Bald in Global“ nachgebessert: 72 von 77 Teams sind besser. Geprüft wurden Ersatzspieler, Memories (auch dieselbe Memory an zwei Spielern, z. B. Futakuchis Memory an Futakuchi und Tanaka), eine Einwechslung, die direkt startet, ein OP mit Daichis SSR-Memory, und wer den 1. und 2. Spike schlägt und den ersten Punkt macht. Beispiel Receive ab Futakuchi: Futakuchi (After-School) schlägt den 1. Spike, Tanaka macht den ersten Punkt (+8 %). Die „?“-Erklärungen sind neu.'],
    en: ['“Soon in Global” improved: 72 of 77 teams are better. Checked were subs, memories (also the same memory on two players, e.g. Futakuchi’s memory on Futakuchi and Tanaka), a sub that starts directly, an OP with Daichi’s SSR memory, and who hits the 1st and 2nd spike and scores the first point. Example Receive from Futakuchi on: Futakuchi (After-School) hits the 1st spike, Tanaka scores the first point (+8 %). The “?” explanations are new.'],
    pt: ['“Em breve no Global” melhorado: 72 de 77 times ficaram melhores. Foram testados reservas, memórias (também a mesma memória em dois jogadores, p. ex. a memória do Futakuchi no Futakuchi e no Tanaka), uma substituição que já começa jogando, um OP com a memória SSR do Daichi, e quem faz o 1.º e o 2.º remate e o primeiro ponto. Exemplo Receive a partir do Futakuchi: Futakuchi (After-School) faz o 1.º remate, Tanaka faz o primeiro ponto (+8 %). As explicações “?” são novas.']},
  {v: '4.63.211', date: '19.11.2026',
    de: ['Potential-Guide neu berechnet mit den Regeln bis 4.63.208 (163 Charaktere, geänderte mit 300 Matches nachgeprüft): bei 33 Charakteren ist ein anderer Build wirklich besser, z. B. Kita Forceful Guard statt Supreme Receive (+6,2 %), Korai (Winter Sports) Power Rise statt Status EnH. (+2,4 %).'],
    en: ['Potential guide computed again with the rules up to 4.63.208 (163 characters, the changed ones rechecked with 300 matches): for 33 characters another build is really better, e.g. Kita Forceful Guard instead of Supreme Receive (+6.2 %), Korai (Winter Sports) Power Rise instead of Status EnH. (+2.4 %).'],
    pt: ['Guia de potenciais calculado de novo com as regras até 4.63.208 (163 personagens, os alterados conferidos com 300 partidas): para 33 personagens outro build é realmente melhor, p. ex. Kita Forceful Guard em vez de Supreme Receive (+6,2 %), Korai (Winter Sports) Power Rise em vez de Status EnH. (+2,4 %).']},
  {v: '4.63.210', date: '19.11.2026',
    de: ['Spikes im Match: ein Feld „Spike Nr.“: Nummer eintippen (z. B. 8), Spieler wählen, und er schlägt den 8. Spike. Die Liste zeigt Spike 1 bis 5 und jeden belegten Spike.', 'Wechsel-Plan: Der Libero lässt sich gegen einen Libero von der Bank wechseln; der neue ist ab dann der Libero.'],
    en: ['Spikes of the match: a field “Spike no.”: type the number (e.g. 8), choose the player, and he hits the 8th spike. The list shows spikes 1 to 5 and every spike that has a player.', 'Sub plan: the libero can be subbed for a libero from the bench; the new one is the libero from then on.'],
    pt: ['Remates da partida: um campo “Remate n.º”: digite o número (p. ex. 8), escolha o jogador, e ele faz o 8.º remate. A lista mostra os remates 1 a 5 e cada remate com jogador.', 'Plano de substituições: o líbero pode ser trocado por um líbero do banco; o novo é o líbero a partir daí.']},
  {v: '4.63.209', date: '19.11.2026',
    de: ['Match-Einstellungen und Plan: Statt nur Spike 1 bis 5 lässt sich jetzt jeder Spike des Matches einem Spieler geben. Ist der letzte Platz belegt, kommt ein neuer freier dazu (bis Spike 40); freie Plätze wählt das Spiel selbst.'],
    en: ['Match settings and plan: instead of only spikes 1 to 5, any spike of the match can now go to a chosen player. When the last field is set, a new free one appears (up to spike 40); free fields are the game’s own choice.'],
    pt: ['Configurações da partida e plano: em vez de só os remates 1 a 5, qualquer remate da partida pode ir para um jogador escolhido. Quando o último campo é preenchido, aparece um novo livre (até o remate 40); os campos livres ficam com a escolha do jogo.']},
  {v: '4.63.208', date: '18.11.2026',
    de: ['„Bald in Global“ neu berechnet mit den Regeln bis 4.63.207 und den neuen besten Teams: 85 Teams im Zeitverlauf für alle vier Gegner-Specialties, jedes mit ?-Erklärung, und „Die Nächsten“ neu gemessen. Die alten Teams wurden mit den neuen Regeln wieder geprüft; an jedem Punkt steht das bessere.'],
    en: ['“Soon in Global” computed again with the rules up to 4.63.207 and the new best teams: 85 teams over time for all four opponent specialties, each with its ? explanation, and “The next ones” measured again. The old teams were checked again with the new rules; every point shows the better one.'],
    pt: ['“Em breve no Global” calculado de novo com as regras até 4.63.207 e os novos melhores times: 85 times ao longo do tempo para as quatro specialties do adversário, cada um com sua explicação ?, e “Os próximos” medidos de novo. Os times antigos foram testados de novo com as novas regras; em cada ponto fica o melhor.']},
  {v: '4.63.207', date: '18.11.2026',
    de: ['Futakuchi (After-School): Der Spike-Bonus aus Skill 3, solange [ULTRA SPIKE] Cooldown hat, läuft nach der Auswechslung weiter, und sein Cooldown steht auf der Bank still (zwei mitgeschnittene CC-Matches: Hirugamis Quick-Spike blieb nach Futakuchis Auswechslung 18 Rallyes lang bei ×1,6, ohne Futakuchi ×1,0). Neue Regel „Futakuchis S3-Spike-Bonus läuft auf der Bank weiter“, an.'],
    en: ['Futakuchi (After-School): the spike bonus of his skill 3 while [ULTRA SPIKE] is on cooldown goes on after he is subbed out, and his cooldown stands still on the bench (two recorded CC matches: Hirugami’s Quick spike stayed at x1.6 for 18 rallies after Futakuchi went out, x1.0 without Futakuchi). New rule "Futakuchi’s S3 spike bonus goes on from the bench", on.'],
    pt: ['Futakuchi (After-School): o bônus de spike da skill 3 enquanto [ULTRA SPIKE] está em cooldown continua depois da substituição, e o cooldown fica parado no banco (duas partidas de CC gravadas: o Quick spike de Hirugami ficou em x1,6 por 18 rallies depois da saída de Futakuchi, x1,0 sem ele). Nova regra, ligada.']},
  {v: '4.63.206', date: '18.11.2026',
    de: ['Tierlist neu berechnet mit den neuen besten Teams von 4.63.204. Auf Zuspieler-Plätzen zählt jetzt der bessere Wert aus automatischem und fest eingestelltem Zuspieler (sonst übernahm gegen schwache Zuspieler ein Angreifer mit mehr Set das Zuspielen, und alle Zuspieler wirkten zu stark). Mehr Spieler sind mit 120 Matches genau gemessen.'],
    en: ['Tier list computed again with the new best teams of 4.63.204. On setter slots the better of the auto setter and the setter fixed on that slot now counts (otherwise a spiker with more Set took over setting against weak setters, and every setter looked too strong). More players are measured exactly with 120 matches.'],
    pt: ['Tier list calculada de novo com os novos melhores times de 4.63.204. Nas posições de levantador conta agora o melhor valor entre levantador automático e levantador fixo nessa posição (antes um atacante com mais Set assumia o levantamento contra levantadores fracos, e todos os levantadores pareciam fortes demais). Mais jogadores medidos com precisão em 120 partidas.']},
  {v: '4.63.205', date: '18.11.2026',
    de: ['Beste Teams: die ?-Erklärung für Global Power, Japan Power und Japan Block ist da (Rolle jedes Spielers, Ersatzkarten, Memories, wichtigste Skills).'],
    en: ['Best teams: the ? explanation for Global Power, Japan Power and Japan Block is back (role of every player, replacement cards, memories, top skills).'],
    pt: ['Melhores times: a explicação ? de Global Power, Japão Power e Japão Block voltou (papel de cada jogador, cartas substitutas, memórias, skills principais).']},
  {v: '4.63.204', date: '18.11.2026',
    de: ['Beste Teams neu gesucht mit den Regeln bis 4.63.203: neue Teams für Global Power (+10 %), Global Block (+3 %), Japan Receive (+1 %), Japan Power (+5 %) und Japan Block (+2 %; das alte Team hatte 8 statt höchstens 6 Bankspieler). Global Receive, Global Quick und Japan Quick bleiben. Bei Global Power, Japan Power und Japan Block fehlt die ?-Erklärung vorerst.'],
    en: ['Best teams searched again with the rules up to 4.63.203: new teams for Global Power (+10 %), Global Block (+3 %), Japan Receive (+1 %), Japan Power (+5 %) and Japan Block (+2 %; the old team had 8 instead of at most 6 bench players). Global Receive, Global Quick and Japan Quick stay. Global Power, Japan Power and Japan Block have no ? explanation for now.'],
    pt: ['Melhores times buscados de novo com as regras até 4.63.203: novos times para Global Power (+10 %), Global Block (+3 %), Japão Receive (+1 %), Japão Power (+5 %) e Japão Block (+2 %; o time antigo tinha 8 em vez de no máximo 6 reservas). Global Receive, Global Quick e Japão Quick ficam. Global Power, Japão Power e Japão Block ficam sem a explicação ? por enquanto.']},
  {v: '4.63.203', date: '18.11.2026',
    de: ['Abgleich mit den Spieltabellen, Stapel-Limits: Bokutos S4 gibt bei einem kritischen Spike jetzt einen einzelnen Strength-Bonus für 2 Netzüberquerungen wie in der Spieltabelle (vorher bis zu 5 Stapel für das ganze Match). Nishinoyas (Jazz) S3-Strength stapelt bis 99 statt 10.'],
    en: ['Checked against the game tables, stack limits: Bokuto’s S4 now gives one Strength bonus for 2 net crossings on a critical spike, as in the game table (before up to 5 stacks for the whole match). Nishinoya’s (Jazz) S3 Strength stacks up to 99 instead of 10.'],
    pt: ['Conferido com as tabelas do jogo, limites de acúmulo: o S4 do Bokuto agora dá um único bônus de Strength por 2 travessias da rede num ataque crítico, como na tabela do jogo (antes até 5 acúmulos pela partida toda). A Strength do S3 do Nishinoya (Jazz) acumula até 99 em vez de 10.']},
  {v: '4.63.202', date: '18.11.2026',
    de: ['Abgleich aller Kits mit den Spieltabellen (neues Prüfwerkzeug): Bei zehn Effekten, deren Stapel im Spiel einzeln ablaufen, hat jetzt jeder Stapel seine eigene Uhr wie bei Sugawara (Regel „Jeder Stapel läuft einzeln ab“). Spürbar ist das, wo ein Stapel länger als einen Ballwechsel hält: Akaashi R4, Iwaizumi (School Festival) R4 und Korai (Winter Sports) S1. Außerdem Korai (Winter Sports) R4: höchstens 4 Stapel Strength/Spirit wie in der Spieltabelle und auf dem Server (vorher 5).', 'Betroffen auch: Lev (Practice) S1, Nishinoya (After-School) S3, Futakuchi (After-School) S3, Iwaizumi (School Festival) S4, Osamu (Winter Break) R2.'],
    en: ['All kits checked against the game tables (new audit tool): for ten effects whose stacks run out one by one in the game, every stack now has its own timer as for Sugawara (rule “Every stack runs out on its own”). It matters where a stack lasts longer than one rally: Akaashi R4, Iwaizumi (School Festival) R4 and Korai (Winter Sports) S1. Also Korai (Winter Sports) R4: at most 4 Strength/Spirit stacks as in the game table and on the server (before 5).', 'Also affected: Lev (Practice) S1, Nishinoya (After-School) S3, Futakuchi (After-School) S3, Iwaizumi (School Festival) S4, Osamu (Winter Break) R2.'],
    pt: ['Todos os kits conferidos com as tabelas do jogo (nova ferramenta de auditoria): em dez efeitos cujos acúmulos expiram um a um no jogo, cada acúmulo agora tem seu próprio temporizador, como no Sugawara (regra “Cada acúmulo expira separadamente”). Faz diferença onde um acúmulo dura mais de um rally: Akaashi R4, Iwaizumi (School Festival) R4 e Korai (Winter Sports) S1. Além disso, Korai (Winter Sports) R4: no máximo 4 acúmulos de Strength/Spirit como na tabela do jogo e no servidor (antes 5).', 'Também afetados: Lev (Practice) S1, Nishinoya (After-School) S3, Futakuchi (After-School) S3, Iwaizumi (School Festival) S4, Osamu (Winter Break) R2.']},
  {v: '4.63.201', date: '18.11.2026',
    de: ['Sugawaras (After-School) R4: Jeder Stapel (+4 % ATK Technique pro eigenem Punkt, +4 % DEF Technique pro Punktverlust bzw. kurzem Ballwechsel) läuft jetzt einzeln nach 8 Netzüberquerungen ab, wie auf dem Server (Kalibrierung 30). Vorher startete jeder neue Punkt die Uhr aller Stapel neu, sodass fast immer 3 Stapel aktiv waren; auf dem Server war es bei Korais Ult-Spikes immer genau 1.', 'Abgleich mit dem Server (500 Läufe): alle in der Toleranz. Gesamt +3,1 %, Korai +3,3 % (vorher +5,4 %), Hirugami +1,4 %, Oikawa +1,6 %, Kuroo +3,4 %.'],
    en: ['Sugawara’s (After-School) R4: every stack (+4 % ATK Technique per point of ours, +4 % DEF Technique per lost point or short rally) now runs out on its own after 8 net crossings, as on the server (calibration 30). Before, every new point restarted the timer of all stacks, so almost always 3 were active; on the server it was always exactly 1 at Korai’s Ult spikes.', 'Against the server (500 runs): all within tolerance. Total +3.1 %, Korai +3.3 % (before +5.4 %), Hirugami +1.4 %, Oikawa +1.6 %, Kuroo +3.4 %.'],
    pt: ['R4 do Sugawara (After-School): cada acúmulo (+4 % de ATK Technique por ponto nosso, +4 % de DEF Technique por ponto perdido ou rally curto) agora expira sozinho após 8 travessias da rede, como no servidor (calibração 30). Antes, cada novo ponto reiniciava o temporizador de todos, então quase sempre havia 3 ativos; no servidor era sempre exatamente 1 nos ataques Ult do Korai.', 'Contra o servidor (500 execuções): todos dentro da tolerância. Total +3,1 %, Korai +3,3 % (antes +5,4 %), Hirugami +1,4 %, Oikawa +1,6 %, Kuroo +3,4 %.']},
  {v: '4.63.200', date: '18.11.2026',
    de: ['Wer den Block anführt, wenn keine Block-Ult bereit ist (Kalibrierung 29): Liegen die zwei höchsten Block-Werte höchstens 10 % auseinander, führt einer von beiden zufällig an (Server: Kuroo 19-, Hirugami 13-mal bei fast gleichem Block). Normale Blocks pro Match jetzt Kuroo 3,8 / Hirugami 3,2 wie auf dem Server (vorher 4,5 / 2,3).', 'Abgleich mit dem Server (500 Läufe): Gesamt +4,9 %, Korai +5,4 %, Hirugami +1,6 %, Oikawa +4,1 %, Kuroo +3,4 % (vorher +7,1 %).'],
    en: ['Who leads the block when no block Ult is ready (calibration 29): if the two highest Block values are at most 10 % apart, one of them leads at random (server: Kuroo 19, Hirugami 13 times with nearly equal Block). Normal blocks per match now Kuroo 3.8 / Hirugami 3.2 as on the server (before 4.5 / 2.3).', 'Against the server (500 runs): total +4.9 %, Korai +5.4 %, Hirugami +1.6 %, Oikawa +4.1 %, Kuroo +3.4 % (before +7.1 %).'],
    pt: ['Quem lidera o bloqueio quando nenhum Ult de bloqueio está pronto (calibração 29): se os dois maiores valores de Block estão no máximo 10 % distantes, um deles lidera ao acaso (servidor: Kuroo 19, Hirugami 13 vezes com Block quase igual). Bloqueios normais por partida agora Kuroo 3,8 / Hirugami 3,2 como no servidor (antes 4,5 / 2,3).', 'Contra o servidor (500 execuções): total +4,9 %, Korai +5,4 %, Hirugami +1,6 %, Oikawa +4,1 %, Kuroo +3,4 % (antes +7,1 %).']},
  {v: '4.63.199', date: '18.11.2026',
    de: ['Ablauf der Ballwechsel nach den Server-Mitschnitten (6 Club-Contest-Matches, Kalibrierung 28): Unser erster Angriff punktet nur noch in 4 % der Fälle, solange der Gegner höchstens einmal angegriffen hat (vorher 30 %; Server 2 von 57). Der 1. Block eines Ballwechsels schickt den Ball in 20 % zurück, und der Gegner greift erneut an; direkte Blockpunkte 7 % beim 1. und 23 % ab dem 2. Block (vorher 0 % und 45 %). Gegnerische Angriffe sind nur noch in 5 % kritisch (vorher 30 %; Server 6 von 118), das betrifft u. a. Hirugamis R2.', 'Die Ballwechsel werden dadurch länger, mit mehr gegnerischen Angriffen und mehr normalen Blocks. Abgleich mit dem Server: Gesamt +3,4 %, Korai +3,6 %, Hirugami +0,8 %, Oikawa +3,1 % (vorher +10,3 %), Kuroo +7,2 %.'],
    en: ['Rally flow from the server captures (6 Club Contest matches, calibration 28): our first attack now scores in only 4 % of cases while the opponent has attacked at most once (before 30 %; server 2 of 57). The 1st block of a rally sends the ball back in 20 %, and the opponent attacks again; direct block points 7 % at the 1st and 23 % from the 2nd block (before 0 % and 45 %). Opponent attacks are critical in only 5 % (before 30 %; server 6 of 118), which affects Hirugami’s R2 among others.', 'Rallies get longer, with more opponent attacks and more normal blocks. Against the server: total +3.4 %, Korai +3.6 %, Hirugami +0.8 %, Oikawa +3.1 % (before +10.3 %), Kuroo +7.2 %.'],
    pt: ['Fluxo dos rallies segundo as capturas do servidor (6 partidas do Club Contest, calibração 28): nosso primeiro ataque agora pontua só em 4 % dos casos enquanto o adversário atacou no máximo uma vez (antes 30 %; servidor 2 de 57). O 1º bloqueio de um rally devolve a bola em 20 %, e o adversário ataca de novo; pontos diretos de bloqueio 7 % no 1º e 23 % a partir do 2º bloqueio (antes 0 % e 45 %). Ataques adversários são críticos em só 5 % (antes 30 %; servidor 6 de 118), o que afeta o R2 do Hirugami, entre outros.', 'Os rallies ficam mais longos, com mais ataques adversários e mais bloqueios normais. Contra o servidor: total +3,4 %, Korai +3,6 %, Hirugami +0,8 %, Oikawa +3,1 % (antes +10,3 %), Kuroo +7,2 %.']},
  {v: '4.63.198', date: '18.11.2026',
    de: ['Koganegawas (Sports Festival) High Wall nach den Server-Mitschnitten (72 Block-Ults, Kalibrierung 27): Hirugamis S1 verkürzt sie wieder, sie ist also alle 8 Netzüberquerungen bereit und geht an die erste Block-Ult eines Mitspielers. Haben Kuroo und Hirugami beide ihre Block-Ult bereit, führt einer von ihnen zufällig an (vorher immer der höhere Block-Wert). Damit kommt High Wall wie auf dem Server zu etwa zwei Dritteln zu Kuroo und einem Drittel zu Hirugami, und Kuroos Ult-Block stimmt in jedem Faktor.', 'Abgleich mit dem Server: Gesamt +1,6 %, Korai +1,7 %, Hirugami +3,3 %, Kuroo −5,1 % (ihm fehlen noch normale Blocks), Oikawa +10,3 %.'],
    en: ['Koganegawa’s (Sports Festival) High Wall from the server captures (72 block Ults, calibration 27): Hirugami’s S1 cuts it again, so it is ready every 8 net crossings and goes to the first block Ult of a teammate. When Kuroo and Hirugami both have their block Ult ready, one of them leads at random (before: always the higher Block stat). High Wall now goes about two thirds to Kuroo and one third to Hirugami, as on the server, and Kuroo’s Ult block matches in every factor.', 'Against the server: total +1.6 %, Korai +1.7 %, Hirugami +3.3 %, Kuroo −5.1 % (he still lacks normal blocks), Oikawa +10.3 %.'],
    pt: ['High Wall do Koganegawa (Sports Festival) segundo as capturas do servidor (72 Ults de bloqueio, calibração 27): o S1 do Hirugami volta a reduzi-la, então ela fica pronta a cada 8 travessias da rede e vai para a primeira Ult de bloqueio de um companheiro. Quando Kuroo e Hirugami têm a Ult de bloqueio pronta, um deles lidera ao acaso (antes: sempre o maior Block). Assim a High Wall vai cerca de dois terços para o Kuroo e um terço para o Hirugami, como no servidor, e o bloqueio Ult do Kuroo bate em todos os fatores.', 'Contra o servidor: total +1,6 %, Korai +1,7 %, Hirugami +3,3 %, Kuroo −5,1 % (ainda faltam bloqueios normais), Oikawa +10,3 %.']},
  {v: '4.63.197', date: '17.11.2026',
    de: ['Ausdauer wie auf dem Server (Kalibrierung 26): Jeder Ballkontakt beider Teams kostet alle auf dem Feld 1, auch den Spieler am Ball. Eine echte Ult kostet ihn 5 mehr, ein normaler Skill 1 mehr, eine Aktion ohne Skill nichts mehr. Am Ball also Ult −6 (vorher −7) und jede Aktion mit Skill −2 (Aufschlag, Annahme und Save mit Skill vorher −3).', 'Neu: Eine echte Ult braucht mindestens 5 Ausdauer, ein normaler Skill mindestens 1 (wie in den Spieldateien). Darunter spielt der Spieler die Aktion ohne Skill. Im Mitschnitt setzte Oikawa alle 63 Ults mit mindestens 5 Ausdauer, seine späten Zuspiele ohne Skill kamen bei 0 oder 1. Beide Werte stehen unter Regeln › Ausdauer.', 'Abgleich mit dem Server: Gesamt +1,0 %, Korai +1,3 %, Hirugami −1,0 %, Kuroo −0,3 %, Oikawa +10,2 %. Oikawa bleibt zu hoch: Im Simulator hat ein Ballwechsel etwa 13 Ballkontakte, auf dem Server 15. Seine Ausdauer sinkt dadurch langsamer, und die Sperre und die Erschöpfung greifen spät im Match zu selten.'],
    en: ['Stamina as on the server (calibration 26): every ball contact of either team costs everybody on court 1, the player on the ball too. A real Ult costs him 5 more, a normal skill 1 more, an action without a skill nothing more. On the ball that is Ult −6 (before −7) and every action with a skill −2 (serve, receive and save with a skill were −3).', 'New: a real Ult needs at least 5 stamina, a normal skill at least 1 (as in the game files). Below that the player plays the action without a skill. In the capture Oikawa used all 63 Ults with at least 5 stamina; his late sets without a skill came at 0 or 1. Both values are under Rules › Stamina.', 'Against the server: total +1.0 %, Korai +1.3 %, Hirugami −1.0 %, Kuroo −0.3 %, Oikawa +10.2 %. Oikawa stays too high: in the simulator a rally has about 13 ball contacts, on the server 15. His stamina goes down more slowly, so the lock and the fatigue come too rarely late in the match.'],
    pt: ['Stamina como no servidor (calibração 26): cada contato com a bola de qualquer time custa 1 a todos em quadra, também ao jogador na bola. Uma Ult real custa a ele 5 a mais, uma habilidade normal 1 a mais, uma ação sem habilidade nada a mais. Na bola: Ult −6 (antes −7) e cada ação com habilidade −2 (saque, recepção e defesa com habilidade eram −3).', 'Novo: uma Ult real precisa de pelo menos 5 de stamina, uma habilidade normal de pelo menos 1 (como nos arquivos do jogo). Abaixo disso o jogador faz a ação sem habilidade. Na captura, o Oikawa usou todas as 63 Ults com pelo menos 5 de stamina; os levantamentos tardios sem habilidade vieram com 0 ou 1. Os dois valores estão em Regras › Stamina.', 'Contra o servidor: total +1,0 %, Korai +1,3 %, Hirugami −1,0 %, Kuroo −0,3 %, Oikawa +10,2 %. O Oikawa continua alto demais: no simulador um rally tem uns 13 contatos com a bola, no servidor 15. A stamina dele cai mais devagar, e o bloqueio e a fadiga vêm raramente demais no fim da partida.']},
  {v: '4.63.196', date: '17.11.2026',
    de: ['Korais (Winter Sports) S1 „Dominant Player“: Der Stapel (+6 % Block, Power und Quick) kommt jetzt vor der Berührung und zählt schon für sie, wie auf dem Server. Vorher kam er erst danach; Kuroos und Hirugamis Blocks waren dadurch zu schwach.', 'Abgleich mit dem Server: Gesamt +0,1 %, Korai +0,9 %, Hirugami +0,1 %, Kuroo −0,9 % (vorher −1,9 / −1,2 / −3,5 / −4,8 %).'],
    en: ['Korai’s (Winter Sports) S1 “Dominant Player”: the stack (+6 % Block, Power and Quick) now comes before the touch and already counts for it, as on the server. Before, it came afterwards, so Kuroo’s and Hirugami’s blocks were too weak.', 'Against the server: total +0.1 %, Korai +0.9 %, Hirugami +0.1 %, Kuroo −0.9 % (before −1.9 / −1.2 / −3.5 / −4.8 %).'],
    pt: ['S1 “Dominant Player” do Korai (Winter Sports): o acúmulo (+6 % Block, Power e Quick) agora vem antes do toque e já conta para ele, como no servidor. Antes vinha depois, por isso os bloqueios do Kuroo e do Hirugami eram fracos demais.', 'Contra o servidor: total +0,1 %, Korai +0,9 %, Hirugami +0,1 %, Kuroo −0,9 % (antes −1,9 / −1,2 / −3,5 / −4,8 %).']},
  {v: '4.63.195', date: '17.11.2026',
    de: ['Regeln nach den Server-Kontakten von Kuroo, Hirugami, Oikawa und Sugawara aus 6 Club-Contest-Matches (Kalibrierung 25): Forceful Guard (4er-Set) gibt die +20 % nach einer kritischen Annahme oder einem kritischen Block auch der nächsten Aktion ohne Skill. Oikawas (School Festival) R2 verkürzt Synchronized Pass höchstens einmal pro Netzüberquerung. Kuroos (Fireworks Festival) S3-Reflex/Spirit endet mit dem Ballwechsel.', 'Vorläufig, weil alle Referenz-Matches ohne Punktverlust waren: Sugawaras (After-School) R4-Bonus für kurze Ballwechsel (DEF Technique) gilt nur bei einem verlorenen Punkt, und ein Freeball des Gegners (kein Block) kommt in 10 statt 20 % der Fälle.', 'Abgleich mit dem Server: Gesamt −1,9 %, Korai −1,2 %, Hirugami −3,5 %, Kuroo −4,8 %, Oikawa +8,9 % (vorher −2,2 / −2,6 / −5,7 / −7,4 / +16,1 %).'],
    en: ['Rules from the server contacts of Kuroo, Hirugami, Oikawa and Sugawara in 6 Club Contest matches (calibration 25): Forceful Guard (4-set) also gives its +20 % after a critical receive or block to the next action without a skill. Oikawa’s (School Festival) R2 cuts Synchronized Pass at most once per net crossing. Kuroo’s (Fireworks Festival) S3 Reflex/Spirit ends with the rally.', 'Provisional, because all reference matches had no lost point: Sugawara’s (After-School) R4 bonus for short rallies (DEF Technique) only applies after a lost point, and an opponent free ball (no block) comes in 10 instead of 20 % of cases.', 'Against the server: total −1.9 %, Korai −1.2 %, Hirugami −3.5 %, Kuroo −4.8 %, Oikawa +8.9 % (before −2.2 / −2.6 / −5.7 / −7.4 / +16.1 %).'],
    pt: ['Regras a partir dos contatos do servidor de Kuroo, Hirugami, Oikawa e Sugawara em 6 partidas do Club Contest (calibração 25): Forceful Guard (conjunto de 4) também dá os +20 % após uma recepção ou bloqueio crítico à próxima ação sem habilidade. O R2 do Oikawa (School Festival) reduz o Synchronized Pass no máximo uma vez por travessia da rede. O Reflex/Spirit do S3 do Kuroo (Fireworks Festival) termina com o rally.', 'Provisório, porque todas as partidas de referência não tiveram ponto perdido: o bônus do R4 do Sugawara (After-School) para rallies curtos (DEF Technique) só vale após um ponto perdido, e uma bola livre do adversário (sem bloqueio) vem em 10 em vez de 20 % dos casos.', 'Contra o servidor: total −1,9 %, Korai −1,2 %, Hirugami −3,5 %, Kuroo −4,8 %, Oikawa +8,9 % (antes −2,2 / −2,6 / −5,7 / −7,4 / +16,1 %).']},
  {v: '4.63.194', date: '17.11.2026',
    de: ['„Beste Teams aus meinem Inventar“ öffnet jetzt ein Fenster: Specialties auswählen (je ein Tab), Aufwand wie beim AI Coach (mit geschätzter Dauer für deine Auswahl) und Potentials/Memories je Tab.', 'Eigene Teams (auch die vom AI Coach) haben jetzt ein „?“ am aktiven Tab: Es rechnet für jeden Spieler aus, welchen Anteil der Punkte er macht, wie viel das Team ohne seine Fähigkeiten verliert und welche seiner Fähigkeiten am meisten bringen, dazu Rolle, Specialty-Tag, ersten Punkt und Memory.'],
    en: ['“Best teams from my inventory” now opens a window: choose the specialties (one tab each), the effort as in the AI Coach (with an estimated time for your choice) and potentials/memories per tab.', 'Own teams (also the AI Coach’s) now have a “?” on the active tab: for every player it computes his share of the points, how much the team loses without his skills and which of his skills matter most, plus role, specialty tag, first point and memory.'],
    pt: ['“Melhores times do meu inventário” agora abre uma janela: escolha as especialidades (uma aba cada), o esforço como no AI Coach (com o tempo estimado para a sua escolha) e potenciais/memórias por aba.', 'Times próprios (também os do AI Coach) agora têm um “?” na aba ativa: para cada jogador calcula a parte dos pontos, quanto o time perde sem as habilidades dele e quais habilidades mais contam, além de função, tag de especialidade, primeiro ponto e memória.']},
  {v: '4.63.193', date: '17.11.2026',
    de: ['„Bald in Global“: Die Wechsel zeigen jetzt die Bilder der Charaktere (Kopf im Rahmen der Seltenheit, mit Position und Name): wer rausgeht → wer reinkommt, darüber nach welcher Rallye und auf welche Position.'],
    en: ['“Soon in Global”: the subs now show the characters’ pictures (head in the rarity ring, with position and name): who goes out → who comes in, above it after which rally and on which position.'],
    pt: ['“Em breve no Global”: as substituições agora mostram as imagens dos personagens (cabeça no aro da raridade, com posição e nome): quem sai → quem entra, acima depois de qual rally e em qual posição.']},
  {v: '4.63.192', date: '17.11.2026',
    de: ['Lineup Specialty und Gegner auf einen Blick: zwei Rollen-Symbole mit Pfeil (unsere › die des Gegners), grün, wenn wir kontern, rot, wenn der Gegner uns kontert. Steht bei „Bald in Global“ über jedem Team (mit dem Konter-Kreis), auf den Tabs der Besten Teams, im „?“-Fenster, in der Liste des AI Coach und in der Ergebnis-Kachel. Der Konter-Kreis ist jetzt angeordnet wie im Spiel (Quick oben, Block rechts, Power unten, Receive links).', 'Neuer Knopf in „Mein Account“: „Beste Teams aus meinem Inventar“. Er startet den AI Coach für alle 4 Specialties und baut mit deinen Charakteren, Potentials und Memories je ein Team gegen Receive, Power, Quick und Block.'],
    en: ['Lineup specialty and opponent at a glance: two role icons with an arrow (ours › the opponent’s), green when we counter, red when the opponent counters us. Shown above every team in “Soon in Global” (with the counter circle), on the Best teams tabs, in the “?” window, in the AI Coach list and in the result tile. The counter circle is now laid out as in the game (Quick top, Block right, Power bottom, Receive left).', 'New button in “My account”: “Best teams from my inventory”. It starts the AI Coach for all 4 specialties and builds one team each against Receive, Power, Quick and Block from your characters, potentials and memories.'],
    pt: ['Especialidade da escalação e adversário num relance: dois ícones de função com uma seta (a nossa › a do adversário), verde quando contra-atacamos, vermelho quando o adversário nos contra-ataca. Aparece acima de cada time em “Em breve no Global” (com o círculo de contra), nas abas dos Melhores times, na janela “?”, na lista do AI Coach e no bloco de resultados. O círculo de contra agora está como no jogo (Quick em cima, Block à direita, Power embaixo, Receive à esquerda).', 'Novo botão em “Minha conta”: “Melhores times do meu inventário”. Ele inicia o AI Coach para as 4 especialidades e monta um time contra Receive, Power, Quick e Block com seus personagens, potenciais e memórias.']},
  {v: '4.63.191', date: '17.11.2026',
    de: ['„Beste Teams“, Global gegen Receive: Tanaka (SSR) statt Bokuto (Blazing Beach) auf Position 6. Er bringt beim Anpfiff weiterhin den fünften Power-Tag, macht den ersten Punkt (R4: +40 % Power ATK fürs Team) und geht nach Rallye 1 für Atsumu (Winter Break). Mit der After-School-Memory von Futakuchi 280 statt 274 Mio. (+2 %). Die Suche hatte Tanaka nur ohne den ersten Angriff geprüft, dann bringt er nichts.'],
    en: ['“Best teams”, Global against Receive: Tanaka (SSR) instead of Bokuto (Blazing Beach) on position 6. He still brings the fifth Power tag at kick-off, scores the first point (R4: +40 % Power ATK for the team) and leaves after rally 1 for Atsumu (Winter Break). With Futakuchi’s After-School memory 280 instead of 274 M (+2 %). The search had only tried Tanaka without the first attack, where he adds nothing.'],
    pt: ['“Melhores times”, Global contra Receive: Tanaka (SSR) no lugar do Bokuto (Blazing Beach) na posição 6. Ele continua trazendo a quinta tag de Power no início, faz o primeiro ponto (R4: +40 % de Power ATK para o time) e sai depois do rally 1 para o Atsumu (Winter Break). Com a memória After-School do Futakuchi, 280 em vez de 274 mi (+2 %). A busca só tinha testado o Tanaka sem o primeiro ataque, e assim ele não acrescenta nada.']},
  {v: '4.63.190', date: '17.11.2026',
    de: ['„Beste Teams“ mit den Regeln von 4.63.188 und dem neuen Potential-Guide neu gesucht. Alle vier Global-Teams sind neu: gegen Receive 274 Mio. (+1 %), gegen Power 277 Mio. (+1 %), gegen Quick 272 Mio. (+2 %) und gegen Block 298 Mio. (+13 %: Lev (Term-End) geht nach Rallye 1 für Koganegawa (Sports Festival), Libero Nishinoya). Bei JP ist das Block-Team neu (482 Mio., +5 %: Kuroo (Fireworks Festival) kommt nach Rallye 4); Receive, Power und Quick bleiben. Das „?“ jedes Tabs ist neu gerechnet (Ersatzspieler, Memories, Skills).', '„Bald in Global“: alle Teams der Zeitleiste mit den neuen Regeln neu bewertet, die neuen Besten Teams stehen beim heutigen Global-Stand und bei JP. „Die Nächsten“ (was kommende Charaktere den Global-Teams bringen) ist neu gerechnet.'],
    en: ['“Best teams” searched again with the rules of 4.63.188 and the new potential guide. All four Global teams are new: against Receive 274 M (+1 %), against Power 277 M (+1 %), against Quick 272 M (+2 %) and against Block 298 M (+13 %: Lev (Term-End) leaves after rally 1 for Koganegawa (Sports Festival), libero Nishinoya). In JP the Block team is new (482 M, +5 %: Kuroo (Fireworks Festival) comes in after rally 4); Receive, Power and Quick stay. The “?” of every tab is computed again (replacements, memories, skills).', '“Soon in Global”: every team of the timeline scored again with the new rules; the new best teams stand at today’s Global point and at JP. “The next ones” (what coming characters add to the Global teams) is computed again.'],
    pt: ['“Melhores times” buscados de novo com as regras da 4.63.188 e o novo guia de potenciais. Os quatro times Global são novos: contra Receive 274 mi (+1 %), contra Power 277 mi (+1 %), contra Quick 272 mi (+2 %) e contra Block 298 mi (+13 %: Lev (Term-End) sai depois do rally 1 para o Koganegawa (Sports Festival), líbero Nishinoya). No JP o time de Block é novo (482 mi, +5 %: Kuroo (Fireworks Festival) entra depois do rally 4); Receive, Power e Quick ficam. O “?” de cada aba foi recalculado (substitutos, memórias, skills).', '“Em breve no Global”: todos os times da linha do tempo avaliados de novo com as novas regras; os novos melhores times ficam no ponto Global de hoje e no JP. “Os próximos” (o que os personagens que vêm acrescentam aos times Global) foi recalculado.']},
  {v: '4.63.189', date: '17.11.2026',
    de: ['Potential-Guide für alle 163 Charaktere neu gerechnet, mit den Regeln von 4.63.188 (Krit-Formel wie auf dem Server, Ballwechsel wie in den mitgeschnittenen CC-Matches). Knappe 4er-Sets mit 300 Matches nachgerechnet. Bei 35 Charakteren ist in mindestens einem Feld eine andere Wahl klar besser (mehr als 0,3 %), am häufigsten auf Platz IV und beim 2er-Set der Annahme-Spieler; die übrigen Änderungen liegen unter 0,3 % und gelten als gleich. Der AI Coach nutzt den neuen Guide automatisch.'],
    en: ['Potential guide recomputed for all 163 characters with the rules of 4.63.188 (crit formula as on the server, rallies as in the recorded CC matches). Close 4-sets checked again with 300 matches. For 35 characters another choice is clearly better in at least one field (more than 0.3 %), most often on slot IV and in the 2-set of receivers; the other changes are under 0.3 % and count as equal. The AI Coach uses the new guide automatically.'],
    pt: ['Guia de potenciais recalculado para os 163 personagens com as regras da 4.63.188 (fórmula de crítico como no servidor, rallies como nas partidas de CC gravadas). Sets de 4 apertados conferidos de novo com 300 partidas. Para 35 personagens outra escolha é claramente melhor em pelo menos um campo (mais de 0,3 %), mais vezes no slot IV e no set de 2 dos recepcionadores; as outras mudanças ficam abaixo de 0,3 % e contam como iguais. O AI Coach usa o novo guia automaticamente.']},
  {v: '4.63.188', date: '17.11.2026',
    de: ['Wann ein eigener Spike den Punkt macht, jetzt wie in 6 mitgeschnittenen CC-Matches: Der 1. Spike eines Ballwechsels punktet zu 30 %, ein späterer fast immer, und hat der Gegner schon zweimal angegriffen, zu 92 %. Bisher punktete ein Spike erst, nachdem der Gegner zweimal angegriffen hatte. Ballwechsel sind dadurch etwas kürzer, die Hauptangreifer bekommen weniger Spikes; der Simulator trifft den Mittelwert der Matches jetzt auf etwa 1 % (Gesamt und Korai).'],
    en: ['When our spike scores now follows 6 recorded CC matches: the 1st spike of a rally scores 30 % of the time, a later one almost always, and 92 % once the opponent has attacked twice. Until now a spike only scored after the opponent had attacked twice. Rallies are a bit shorter and main attackers get fewer spikes; the simulator now hits the matches’ average within about 1 % (total and Korai).'],
    pt: ['Quando nosso ataque faz o ponto agora segue 6 partidas de CC gravadas: o 1º ataque de um rally pontua em 30 % das vezes, um posterior quase sempre, e 92 % depois que o adversário atacou duas vezes. Até agora um ataque só pontuava depois de o adversário atacar duas vezes. Os rallies ficam um pouco mais curtos e os atacantes principais recebem menos ataques; o simulador agora acerta a média das partidas em cerca de 1 % (total e Korai).']},
  {v: '4.63.187', date: '17.11.2026',
    de: ['Ults von Kuroo (Fireworks Festival) und Korai (Winter Sports) wie im mitgeschnittenen CC-Match: Kuroos S3-Spirit zählt schon für die Ballberührung, die sie auslöst, Koganegawas (Sports Festival) R4 (+45 % Strength und Spirit) zählt für die auslösende Ult, und Korais S3-Strength/Spirit (+50 % / +70 %) gilt nur jeden zweiten Ballwechsel. Kuroos Ult-Blocks treffen damit den Krit-Faktor des Servers (4,07 gegen 4,04); Kuroo bringt etwa 2 Mio. mehr, Hirugami etwa 1 Mio.'],
    en: ['Ults of Kuroo (Fireworks Festival) and Korai (Winter Sports) as in the recorded CC match: Kuroo’s S3 Spirit already counts for the touch that triggers it, Koganegawa (Sports Festival)’s R4 (+45 % Strength and Spirit) counts for the Ult that triggers it, and Korai’s S3 Strength/Spirit (+50 % / +70 %) holds only every other rally. Kuroo’s Ult blocks now match the server’s crit factor (4.07 vs 4.04); Kuroo brings about 2 M more, Hirugami about 1 M.'],
    pt: ['Ults do Kuroo (Fireworks Festival) e do Korai (Winter Sports) como na partida de CC gravada: o Spirit da S3 do Kuroo já conta para o toque que o ativa, a R4 do Koganegawa (Sports Festival) (+45 % de Strength e Spirit) conta para o Ult que a ativa, e o Strength/Spirit da S3 do Korai (+50 % / +70 %) vale só a cada dois rallies. Os bloqueios Ult do Kuroo agora batem com o fator crítico do servidor (4,07 contra 4,04); o Kuroo rende cerca de 2 mi a mais, o Hirugami cerca de 1 mi.']},
  {v: '4.63.186', date: '17.11.2026',
    de: ['Ballwechsel wie in 7 mitgeschnittenen CC-Matches: Ein freier Ball vom Gegner wird direkt zugespielt, ohne dass jemand von uns annimmt. Ist keine Spike-Ult bereit, greift ein Spieler mit bereitem Spike-Skill an (zum Beispiel Hirugami mit FOLLOW-UP SPIKE) statt immer der stärkste Angreifer ohne Skill. Teams mit einem einzelnen starken Angreifer liegen dadurch etwa 10 % niedriger und näher an den echten Matches. Beide Regeln lassen sich ausschalten.'],
    en: ['Rallies as in 7 recorded CC matches: a free ball from the opponent is set straight away without a receive of ours. When no spike Ult is ready, a player with a ready spike skill attacks (for example Hirugami with FOLLOW-UP SPIKE) instead of always the strongest attacker without a skill. Teams built around one strong attacker score about 10 % less and closer to the real matches. Both rules can be switched off.'],
    pt: ['Rallies como em 7 partidas de CC gravadas: uma bola livre do adversário é levantada direto, sem recepção nossa. Quando nenhum Ult de ataque está pronto, ataca um jogador com skill de ataque pronta (por exemplo o Hirugami com FOLLOW-UP SPIKE) em vez de sempre o atacante mais forte sem skill. Times montados em um único atacante forte ficam cerca de 10 % mais baixos e mais perto das partidas reais. As duas regras podem ser desligadas.']},
  {v: '4.63.185', date: '17.11.2026',
    de: ['Oikawa (School Festival): [Attack Tempo] hat höchstens 10 Stapel, wie im Skilltext. Bisher konnten sich bis zu 99 sammeln, sodass ein Spike nach Oikawas S3 bis +300 % statt höchstens +200 % Power bekam (im mitgeschnittenen CC-Match nie mehr als +200 %). Teams mit Oikawa (School Festival) liegen dadurch etwa 1 % niedriger.'],
    en: ['Oikawa (School Festival): [Attack Tempo] has at most 10 stacks, as in the skill text. Until now up to 99 could build up, so a spike after Oikawa’s S3 got up to +300 % instead of at most +200 % power (never more than +200 % in the recorded CC match). Teams with Oikawa (School Festival) score about 1 % less.'],
    pt: ['Oikawa (School Festival): [Attack Tempo] tem no máximo 10 acúmulos, como no texto da skill. Até agora podiam se juntar até 99, e um spike depois da S3 do Oikawa ganhava até +300 % em vez de no máximo +200 % de poder (nunca mais que +200 % na partida de CC gravada). Times com Oikawa (School Festival) ficam cerca de 1 % mais baixos.']},
  {v: '4.63.184', date: '17.11.2026',
    de: ['Score-Formel wie auf dem Server (aus einem mitgeschnittenen CC-Match): Ein kritischer Ballkontakt zählt jetzt × (1,5 + Strength bzw. Spirit) statt × 2 × (1 + Strength bzw. Spirit), und jede Aktion wird danach doppelt gezählt, auch ohne Krit. Kritische Aktionen bringen dadurch etwas mehr, nicht-kritische doppelt so viel wie bisher. Die alte Rechnung lässt sich in den Regeln wieder einschalten.'],
    en: ['Score formula as on the server (from a recorded CC match): a critical contact now counts × (1.5 + Strength or Spirit) instead of × 2 × (1 + Strength or Spirit), and every action is then counted twice, also without a crit. Critical actions bring a bit more, non-critical ones twice as much as before. The old calculation can be switched back on in the rules.'],
    pt: ['Fórmula de pontuação como no servidor (de uma partida de CC gravada): um contato crítico agora conta × (1,5 + Strength ou Spirit) em vez de × 2 × (1 + Strength ou Spirit), e toda ação conta em dobro depois, também sem crítico. Ações críticas rendem um pouco mais, as não críticas o dobro de antes. O cálculo antigo pode ser religado nas regras.']},
  {v: '4.63.183', date: '17.11.2026',
    de: ['Blocks nach der Server-Formel aus einem mitgeschnittenen CC-Match: Kuroos (Fireworks Festival) S3-Spirit zählt jetzt für seinen nächsten Block und hält 2 Ballwechsel, ein kritischer Block ohne Skill rechnet den Krit wie ein Skill-Block, und Hirugamis (Winter Sports) Ult-Cooldown-Kürzung erreicht auch eingewechselte Spieler mit Block-Ult (Kuroo hatte sie im Spiel). Kuroo blockt dadurch öfter mit Ult und stärker; mit Korai-Teams etwa +2 %. Gespeicherte Regeln werden mit umgestellt.'],
    en: ['Blocks following the server formula from a recorded CC match: Kuroo (Fireworks Festival)’s S3 Spirit now counts for his next block and lasts 2 rallies, a critical block without skill crits like a skill block, and Hirugami (Winter Sports)’s Ult cooldown cut also reaches substituted players with a block Ult (Kuroo had it in the game). Kuroo blocks with his Ult more often and harder; Korai teams about +2 %. Saved rules are switched too.'],
    pt: ['Bloqueios pela fórmula do servidor de uma partida de CC gravada: o Spirit da S3 do Kuroo (Fireworks Festival) agora conta para o próximo bloqueio dele e dura 2 rallies, um bloqueio crítico sem skill tem o crítico como um bloqueio com skill, e o corte de cooldown do Ult do Hirugami (Winter Sports) também chega a jogadores substituídos com Ult de bloqueio (o Kuroo tinha no jogo). O Kuroo bloqueia com Ult mais vezes e mais forte; times do Korai cerca de +2 %. As regras salvas também mudam.']},
  {v: '4.63.182', date: '17.11.2026',
    de: ['Ausdauer: Fatigue (−20 %) und Exhausted (−50 %) enden wieder, sobald die Ausdauer über 20 % bzw. 5 % steigt, wie in den Spieldateien und im CC-Video (Korai war bei 3:20 müde und bei 2:57 nach Heilung wieder ohne Malus). Bisher blieb der Malus bis Matchende. Teams mit Heilern holen dadurch etwa 2–4 % mehr. Gespeicherte Regeln werden mit umgestellt; die Regel „Erschöpfung bleibt bis Matchende“ lässt sich weiter einschalten.'],
    en: ['Stamina: Fatigue (−20 %) and Exhausted (−50 %) end again once stamina rises above 20 % or 5 %, as in the game files and the CC video (Korai was fatigued at 3:20 and free of it at 2:57 after a heal). Until now the malus stayed to the end of the match. Teams with healers score about 2–4 % more. Saved rules are switched too; the rule “Exhaustion stays to the end of the match” can still be turned on.'],
    pt: ['Stamina: Fatigue (−20 %) e Exhausted (−50 %) terminam de novo assim que a stamina sobe acima de 20 % ou 5 %, como nos arquivos do jogo e no vídeo de CC (o Korai estava cansado aos 3:20 e sem o malus aos 2:57 depois de uma cura). Até agora o malus ficava até o fim da partida. Times com curadores fazem cerca de 2–4 % a mais. As regras salvas também mudam; a regra “Exaustão fica até o fim da partida” ainda pode ser ligada.']},
  {v: '4.63.181', date: '17.11.2026',
    de: ['Korai (Winter Sports): [SCORING MACHINE] zählt bei Lineup-Specialty Quick ATK jetzt wie im Spiel als Quick-Spike-Skill. Dadurch bekommt Korai für seine eigene Ult Stapel von [Well-Rounded] (im Spiel nach 3 Punkten schon 10 Stapel = +25 % Basic Stats für das ganze Match), und der Quick-Specialty-Bonus wirkt auch auf diese Ult. Bisher blieb [Well-Rounded] bei Korai fast immer auf 0. Mit Korai-Teams auf Quick steigt der Score um etwa 5 %.'],
    en: ['Korai (Winter Sports): with a Quick ATK lineup specialty, [SCORING MACHINE] now counts as a Quick Spike skill, as in the game. So Korai gets [Well-Rounded] stacks for his own Ult (in the game already 10 stacks = +25 % Basic Stats for the whole match after 3 points), and the Quick specialty bonus applies to this Ult too. Until now [Well-Rounded] almost always stayed at 0 on Korai. Korai teams on Quick score about 5 % more.'],
    pt: ['Korai (Winter Sports): com a lineup specialty Quick ATK, o [SCORING MACHINE] agora conta como skill de Quick Spike, como no jogo. Assim o Korai ganha acúmulos de [Well-Rounded] pelo próprio Ult (no jogo já 10 acúmulos = +25 % Basic Stats para a partida inteira depois de 3 pontos), e o bônus da specialty Quick também vale para esse Ult. Até agora o [Well-Rounded] quase sempre ficava em 0 no Korai. Times do Korai em Quick fazem cerca de 5 % a mais.']},
  {v: '4.63.180', date: '17.11.2026',
    de: ['Sammlungs-Bonds: Eine Stufe, die der Bot in der Bond Gallery gelesen hat, gilt jetzt auch dann, wenn dem Simulator ein Mitglied des Bonds fehlt. Bisher blieb so ein Bond aus, zum Beispiel wenn der Scan nur Spieler ab Lv.40 gelesen hat, obwohl der Bond im Spiel aktiv ist.'],
    en: ['Collection bonds: a level the bot read in the Bond Gallery now also counts when the simulator is missing a member of the bond. Until now such a bond stayed off, for example when the scan only read players from Lv.40 on, although the bond is active in the game.'],
    pt: ['Bonds de coleção: um nível que o bot leu na Bond Gallery agora também conta quando falta ao simulador um membro do bond. Até agora esse bond ficava desligado, por exemplo quando o scan só lia jogadores a partir do Lv.40, embora o bond esteja ativo no jogo.']},
  {v: '4.63.179', date: '17.11.2026',
    de: ['Grundwerte: Sie hängen jetzt von den Sternen ab, nicht nur vom Level. Eine Karte auf Lv70 kann 5 oder schon 6 Sterne haben (ebenso auf Lv20, 40 und 60), und mit 5 Sternen hat sie rund 200 weniger pro Wert. Bisher rechnete der Simulator jede Lv70-Karte mit 6 Sternen; deshalb lag zum Beispiel das Rating deiner Lv70-Karten 1.300 bis 2.100 zu hoch. Geprüft an den Werten, die der Server in einem CC-Match schickt: Alle Grundwerte stimmen jetzt auf unter 1 Punkt. Beim Laden der Scan-Datei entscheidet das Rating aus dem Spiel, ob eine Karte auf so einer Stufe 5 oder 6 Sterne hat, weil der Bot die Sterne dort nicht sicher liest.'],
    en: ['Base stats: they now depend on the stars, not only on the level. A card on Lv70 can have 5 or already 6 stars (likewise on Lv20, 40 and 60), and with 5 stars it has about 200 less per stat. Until now the simulator counted every Lv70 card with 6 stars; that is why, for example, the rating of your Lv70 cards was 1,300 to 2,100 too high. Checked against the values the server sends in a CC match: all base stats now match to under 1 point. When loading the scan file, the rating from the game decides whether a card on such a level has 5 or 6 stars, because the bot does not read the stars there reliably.'],
    pt: ['Atributos base: agora dependem das estrelas, não só do nível. Uma carta no Lv70 pode ter 5 ou já 6 estrelas (o mesmo no Lv20, 40 e 60), e com 5 estrelas tem cerca de 200 a menos por atributo. Até agora o simulador contava toda carta Lv70 com 6 estrelas; por isso, por exemplo, o rating das suas cartas Lv70 ficava 1.300 a 2.100 alto demais. Conferido com os valores que o servidor envia numa partida de CC: todos os atributos base agora batem com menos de 1 ponto de diferença. Ao carregar o arquivo de scan, o rating do jogo decide se uma carta nesse nível tem 5 ou 6 estrelas, porque o bot não lê as estrelas ali com segurança.']},
  {v: '4.63.178', date: '16.11.2026',
    de: ['Rating: Die Faktoren für Strength, Spirit, ATK und DEF Technique kommen jetzt exakt aus der Spieltabelle (propertypowerfactor, Client 1.1.9), statt aus der Awareness-Kurve hochgerechnet zu werden. Alle 1.620 Werte stimmen mit dem Spiel überein; das Rating ändert sich dadurch nur um wenige Punkte. Die Skill-Faktoren stimmten schon vorher genau.'],
    en: ['Rating: the factors for Strength, Spirit, ATK and DEF Technique now come exactly from the game table (propertypowerfactor, client 1.1.9) instead of being scaled from the Awareness curve. All 1,620 values match the game; the rating only changes by a few points. The skill factors already matched before.'],
    pt: ['Rating: os fatores de Strength, Spirit, ATK e DEF Technique agora vêm exatamente da tabela do jogo (propertypowerfactor, cliente 1.1.9), em vez de serem escalados da curva de Awareness. Todos os 1.620 valores batem com o jogo; o rating muda só alguns pontos. Os fatores de skill já batiam antes.']},
  {v: '4.63.177', date: '16.11.2026',
    de: ['„Bald in Global“: Die Spielfelder sind zurück (4.63.176 hatte zu viel zurückgenommen). Nur die Karten sehen wieder aus wie vorher: kein kleines Memory-Bild, keine Raritätsfarbe am Namen und kein gelbes Wechsel-Zeichen mehr auf der Karte. Die Memory erscheint wie im HFH-Builder, wenn du mit der Maus über einen Spieler fährst. Wer wann wechselt, steht weiter unter „Wechsel“.'],
    en: ['“Soon in Global”: the courts are back (4.63.176 took back too much). Only the cards look as before again: no small memory picture, no rarity colour on the name and no yellow sub mark on the card. The memory shows like in the HFH Builder when you hover over a player. Who comes in when is still under “Subs”.'],
    pt: ['“Em breve no Global”: as quadras voltaram (a 4.63.176 desfez demais). Só os cartões voltam a ser como antes: sem a pequena imagem da memória, sem a cor de raridade no nome e sem a marca amarela de substituição no cartão. A memória aparece como no HFH Builder quando você passa o mouse sobre um jogador. Quem entra e quando continua em “Subs”.']},
  {v: '4.63.176', date: '16.11.2026',
    de: ['„Bald in Global“: Die Teams stehen wieder als Reihen mit Gesichtern wie vor 4.63.172 statt als große Spielfelder. Die Memory eines Spielers erscheint jetzt wie im HFH-Builder erst, wenn du mit der Maus über sein Gesicht fährst (am Handy: antippen), als Karte mit Bild, Rarität und Namen. Das „?“ bleibt.'],
    en: ['“Soon in Global”: the teams are rows of faces again as before 4.63.172 instead of large courts. A player’s memory now shows like in the HFH Builder only when you hover over his face (on the phone: tap it), as a card with picture, rarity and name. The "?" stays.'],
    pt: ['“Em breve no Global”: os times voltam a ser fileiras de rostos como antes da 4.63.172, em vez de quadras grandes. A memória de um jogador agora aparece como no HFH Builder só quando você passa o mouse sobre o rosto dele (no celular: toque), como um cartão com imagem, raridade e nome. O "?" continua.']},
  {v: '4.63.175', date: '16.11.2026',
    de: ['Potential-Rechner: Die gerechneten Ideal-Teile der „Beste Teams“ (und des „Bestes JP-Team“) zählten als Teile in deinem Inventar. Darum schlug er zum Beispiel für Oikawa (School Festival) sechs Teile mit je 5× Strength vor, die es im Spiel nicht gibt, und zeigte +5.784 Rating. Diese Teile zählen jetzt nicht mehr. In „Beste Teams“ ist der Rechner gesperrt und sagt, dass du oben zu „Mein Account“ wechseln musst. Trägt ein Spieler im Simulator gerade keine Potentials, obwohl du sein Rating aus dem Spiel eingetragen hast, warnt die Karte jetzt: Der Gewinn ist dann viel zu hoch, weil das Rating im Spiel seine Teile schon enthält.'],
    en: ['Potential calculator: the worked-out ideal pieces of “Best teams” (and of “Best JP team”) counted as pieces in your inventory. That is why it suggested, for example, six pieces with 5× Strength each for Oikawa (School Festival) that do not exist in the game, and showed +5,784 rating. These pieces no longer count. In “Best teams” the calculator is blocked and tells you to switch to “My account” at the top. When a player wears no potentials in the simulator although his rating from the game is entered, the card now warns: the gain is then far too high, because the rating in the game already includes his pieces.'],
    pt: ['Calculadora de potenciais: as peças ideais calculadas dos “Melhores times” (e do “Melhor time JP”) contavam como peças do seu inventário. Por isso ela sugeria, por exemplo, seis peças com 5× Strength cada para Oikawa (School Festival), que não existem no jogo, e mostrava +5.784 de rating. Essas peças não contam mais. Em “Melhores times” a calculadora fica bloqueada e avisa para mudar para “Minha conta” no topo. Quando um jogador não usa potenciais no simulador, embora o rating dele do jogo esteja preenchido, o cartão agora avisa: o ganho fica alto demais, porque o rating do jogo já inclui as peças.']},
  {v: '4.63.174', date: '16.11.2026',
    de: ['Global · Power: Korai trägt wieder seine eigene Memory statt Tanaka (Sakura). Seit Tendos [Enrage] nur 7 Netzüberquerungen hält, sind die Gegner zu selten geschwächt, als dass sich Tanakas Memory lohnt: +4,8 %, 319 statt 304 Mio. Das „?“ ist neu gerechnet.'],
    en: ['Global · Power: Korai wears his own memory again instead of Tanaka (Sakura). Since Tendo\'s [Enrage] lasts only 7 net crossings, the opponents are weakened too rarely for Tanaka\'s memory to pay off: +4.8 %, 319 instead of 304 M. The "?" is recalculated.'],
    pt: ['Global · Power: o Korai volta a usar a própria memória em vez da do Tanaka (Sakura). Como o [Enrage] do Tendo dura só 7 travessias de rede, os adversários ficam enfraquecidos raramente demais para a memória do Tanaka valer a pena: +4,8 %, 319 em vez de 304 M. O "?" foi recalculado.']},
  {v: '4.63.173', date: '16.11.2026',
    de: ['Tendo (SSR), R2: Das [Enrage] auf alle Gegner hält wie im Spiel nur noch 7 Netzüberquerungen (bisher das ganze Match). Global · Power verliert dadurch 8,5 % (304 statt 332 Mio.), vor allem weil Korais Memory Tanaka (Sakura) nur bei geschwächten Gegnern Power gibt. Das Team bleibt: Tendo (Winter Break) an seiner Stelle ist gleich gut, kein anderer Tausch bringt etwas. Das „?“ von Global · Power ist neu gerechnet.'],
    en: ['Tendo (SSR), R2: the [Enrage] on all opponents now lasts only 7 net crossings, as in the game (before: the whole match). Global · Power loses 8.5 % from it (304 instead of 332 M), mainly because Korai\'s memory Tanaka (Sakura) only gives Power against weakened opponents. The team stays: Tendo (Winter Break) in his place is just as good, no other swap gains anything. The "?" of Global · Power is recalculated.'],
    pt: ['Tendo (SSR), R2: o [Enrage] em todos os adversários agora dura só 7 travessias de rede, como no jogo (antes: a partida inteira). O Global · Power perde 8,5 % com isso (304 em vez de 332 M), principalmente porque a memória Tanaka (Sakura) do Korai só dá Power contra adversários enfraquecidos. O time fica: Tendo (Winter Break) no lugar dele é igualmente bom, nenhuma outra troca ganha algo. O "?" do Global · Power foi recalculado.']},
  {v: '4.63.172', date: '16.11.2026',
    de: ['„Bald in Global“: Jedes Team wird jetzt als Spielfeld gezeigt, mit Memories, Raritätsfarben, Rollen-Symbolen, Bank und Coach. Darunter aufklappbar: Wechsel (nach welcher Rallye wer reinkommt), Settings (Libero, ersten Punkt abgeben, Eröffnung, Blockführer), Memories und Coach. Neu ist ein „?“ wie bei den besten Teams (für die übrigen Zeitpunkte folgt es).',
      'Beste Teams, „?“: Die Bilder der Ersatz-Charaktere und Memories sind zurück, jede Rolle hat ihr Symbol, Namen haben die Farbe ihrer Rarität, der Coach-Text ist einklappbar, und oben steht neu, wie viel % das Team ohne jeden Substat verliert.',
      'JP · Receive, JP · Power und Global · Receive: Kunimi (Sports Festival) hatte im Seiten-Team keine Potentials. Er hat jetzt dieselben wie in den anderen Teams; mit ihnen war das Team auch gesucht worden.'],
    en: ['“Soon in Global”: every team is now shown as a court, with memories, rarity colours, role symbols, bench and coach. Below it, foldable: subs (after which rally who comes in), settings (libero, give away the first point, opening, block leader), memories and coach. New is a "?" like for the best teams (it follows for the remaining points).',
      'Best teams, "?": the pictures of the replacement characters and memories are back, every role has its symbol, names have the colour of their rarity, the coach text folds up, and at the top it now shows how many % the team loses without each substat.',
      'JP · Receive, JP · Power and Global · Receive: Kunimi (Sports Festival) had no potentials in the page team. He now has the same as in the other teams; the team was also searched with them.'],
    pt: ['“Em breve no Global”: cada time agora aparece como quadra, com memórias, cores de raridade, símbolos de função, banco e técnico. Abaixo, recolhível: substituições (depois de qual rally quem entra), configurações (líbero, ceder o primeiro ponto, abertura, líder de bloqueio), memórias e técnico. Novo é um "?" como nos melhores times (para os demais pontos vem depois).',
      'Melhores times, "?": as imagens dos personagens e memórias substitutos voltaram, cada função tem seu símbolo, os nomes têm a cor da raridade, o texto do técnico é recolhível e no topo aparece quantos % o time perde sem cada substat.',
      'JP · Receive, JP · Power e Global · Receive: Kunimi (Sports Festival) estava sem potenciais no time da página. Agora tem os mesmos dos outros times; o time também foi buscado com eles.']},
  {v: '4.63.171', date: '16.11.2026',
    de: ['„Bald in Global“: Die Meta im Zeitverlauf ist komplett neu gerechnet, mit den Regeln von 4.63.168 und den neuen besten Teams als Endpunkten (JP-Reiter am letzten Zeitpunkt, Global-Reiter am Stand von Global). Alle 43 Zeitpunkte gegen alle vier Gegner, dazu neu, was jeder kommende Charakter den vier Global-Teams bringt.'],
    en: ['“Soon in Global”: the meta over time is calculated again from scratch, with the rules of 4.63.168 and the new best teams as end points (JP tabs at the last point, Global tabs at the Global state). All 43 points against all four opponents, plus again what each coming character adds to the four Global teams.'],
    pt: ['“Em breve no Global”: a meta ao longo do tempo foi recalculada do zero, com as regras da 4.63.168 e os novos melhores times como pontos finais (abas JP no último ponto, abas Global no estado do Global). Os 43 pontos contra os quatro adversários, e de novo o que cada personagem que vem acrescenta aos quatro times Global.']},
  {v: '4.63.170', date: '16.11.2026',
    de: ['Beste Teams, Global-Reiter mit den Regeln von 4.63.168 neu gesucht: Global · Block mit Lev (Term-End) das ganze Match, Kunimi auf der Bank, Akagi als Libero (+4 %). Global · Quick: Aone (After-School) und Kunimi tauschen die Plätze (+2 %). Global · Receive und Global · Power bleiben. Das „?“ aller vier Global-Reiter ist neu gerechnet.',
      'Global · Quick und Global · Power: Komi und Kita trugen Memories von Charakteren, die in Global noch nicht erschienen sind (Komi School Festival, Kita Fireworks Festival). Sie tragen jetzt ihre eigenen SSR-Memories; das ändert am Score nichts.'],
    en: ['Best teams, Global tabs searched again with the rules of 4.63.168: Global · Block with Lev (Term-End) for the whole match, Kunimi on the bench, Akagi as libero (+4 %). Global · Quick: Aone (After-School) and Kunimi swap spots (+2 %). Global · Receive and Global · Power stay. The "?" of all four Global tabs is recalculated.',
      'Global · Quick and Global · Power: Komi and Kita wore memories of characters not yet out in Global (Komi School Festival, Kita Fireworks Festival). They now wear their own SSR memories; the score does not change.'],
    pt: ['Melhores times, abas Global buscadas de novo com as regras da 4.63.168: Global · Block com Lev (Term-End) a partida toda, Kunimi no banco, Akagi como líbero (+4 %). Global · Quick: Aone (After-School) e Kunimi trocam de vaga (+2 %). Global · Receive e Global · Power ficam iguais. O "?" das quatro abas Global foi recalculado.',
      'Global · Quick e Global · Power: Komi e Kita usavam memórias de personagens que ainda não saíram no Global (Komi School Festival, Kita Fireworks Festival). Agora usam as próprias memórias SSR; a pontuação não muda.']},
  {v: '4.63.169', date: '16.11.2026',
    de: ['Beste Teams, JP-Reiter mit den Regeln von 4.63.168 neu gesucht: JP · Power Block 5 mit Koganegawa (SSR) als fünftem Block-Tag, Oikawa schon nach Rallye 1, Kuroo (Fireworks Festival) nach Rallye 4 (+9 %). JP · Receive mit Akaashi und Lev (Term-End) beim Anpfiff, Sugawara (After-School) auf der Bank (+7 %). JP · Quick: Hanamaki startet, Kuroo kommt nach Rallye 1 (+1 %). JP · Block bleibt. Jeder freie Bankplatz mit allen Charakteren und 1000 Matches geprüft. Das „?“ aller vier JP-Reiter ist neu gerechnet. Die Global-Reiter folgen.'],
    en: ['Best teams, JP tabs searched again with the rules of 4.63.168: JP · Power Block 5 with Koganegawa (SSR) as fifth Block tag, Oikawa already after rally 1, Kuroo (Fireworks Festival) after rally 4 (+9 %). JP · Receive with Akaashi and Lev (Term-End) at kick-off, Sugawara (After-School) on the bench (+7 %). JP · Quick: Hanamaki starts, Kuroo comes in after rally 1 (+1 %). JP · Block stays. Every free bench spot checked with all characters and 1000 matches. The "?" of all four JP tabs is recalculated. The Global tabs follow.'],
    pt: ['Melhores times, abas JP buscadas de novo com as regras da 4.63.168: JP · Power Block 5 com Koganegawa (SSR) como quinta tag de Block, Oikawa já depois do rali 1, Kuroo (Fireworks Festival) depois do rali 4 (+9 %). JP · Receive com Akaashi e Lev (Term-End) no início, Sugawara (After-School) no banco (+7 %). JP · Quick: Hanamaki começa, Kuroo entra depois do rali 1 (+1 %). JP · Block fica igual. Toda vaga livre no banco testada com todos os personagens e 1000 partidas. O "?" das quatro abas JP foi recalculado. As abas Global vêm depois.']},
  {v: '4.63.168', date: '15.11.2026',
    de: ['Scan-Datei: Der HFH-Bot liest ab Version 1.18 den Collection Value deiner Player Gallery mit (Gallery → Player → Gallery Rewards). Beim Laden der Scan-Datei wird die Regel „Player Gallery: Collection Value“ auf diese Zahl gesetzt. Sie bleibt auch nach „Regeln zurücksetzen“ erhalten.'],
    en: ['Scan file: from version 1.18 on the HFH-Bot also reads the Collection Value of your Player Gallery (Gallery → Player → Gallery Rewards). Loading the scan file sets the rule “Player Gallery: Collection Value” to that number. It also stays after “Reset rules”.'],
    pt: ['Arquivo de scan: a partir da versão 1.18 o HFH-Bot também lê o Collection Value da sua Player Gallery (Gallery → Player → Gallery Rewards). Ao carregar o arquivo de scan, a regra “Player Gallery: Collection Value” recebe esse número. Ele também fica depois de “Redefinir regras”.']},
  {v: '4.63.167', date: '15.11.2026',
    de: ['Player Gallery: Der Collection Value geht jetzt bis 20000 (Regeln). Die Stufen von 10000 bis 20000 stammen aus den Spieldateien der JP-Version und geben pro Stufe 100 bis 50 Punkte. Bis 10000 ändert sich nichts, der Standard bleibt 10000.'],
    en: ['Player Gallery: the Collection Value now goes up to 20000 (Rules). The steps from 10000 to 20000 come from the game files of the JP version and give 100 down to 50 points each. Nothing changes up to 10000, the default stays 10000.'],
    pt: ['Player Gallery: o Collection Value agora vai até 20000 (Regras). Os degraus de 10000 a 20000 vêm dos arquivos do jogo da versão JP e dão de 100 a 50 pontos cada. Até 10000 nada muda, o padrão continua 10000.']},
  {v: '4.63.164–165', date: '15.11.2026',
    de: ['Mehrfach-Block: Ein Block zählt nicht mehr einmal pro Blocker, sondern nur mit dem Block des Anführers. Drei Blocks aus dem Spiel, bei denen die Werte des Anführers direkt davor abgelesen wurden, lagen etwa bei seinem eigenen Block (das 1,0- bis 1,1-Fache), nie beim Zwei- oder Dreifachen. Teams mit vielen Block-Punkten bekommen dadurch weniger Score. Die Regel steht unter Regeln („Mehrfach-Block zählt einmal pro Blocker“) und lässt sich dort wieder einschalten. „Beste Teams“ sind noch mit der alten Regel gesucht.'],
    en: ['Multi-player block: a block no longer counts once per blocker, only with the leader’s block. Three blocks from the game, with the leader’s values read right before them, came to about his own block (1.0 to 1.1 times), never to two or three times. Teams with many block points score less now. The rule is under Rules (“Multi-player block counts once per blocker”) and can be switched on again there. “Best teams” were still searched with the old rule.'],
    pt: ['Bloqueio múltiplo: um bloqueio não conta mais uma vez por bloqueador, só com o bloqueio do líder. Três bloqueios do jogo, com os valores do líder lidos logo antes, ficaram perto do bloqueio dele (1,0 a 1,1 vez), nunca duas ou três vezes. Times com muitos pontos de bloqueio pontuam menos agora. A regra fica em Regras e pode ser ligada de novo ali. Os “Melhores times” ainda foram buscados com a regra antiga.']},
  {v: '4.63.163', date: '15.11.2026',
    de: ['Hirugami (Winter Sports) nach der Effect Info im Spiel: Die +15 % Grundwerte aus „Stressful Block“ kommen schon in der Rallye, in der sein Ult-Cooldown gekürzt wird (bisher eine Rallye später). Die +10 % DEF Technique aus „Follow-up Spike“ zählen schon für den „Unassailable Wall“, der sie auslöst. Memory „DEF Technique & Block Boost: Takanobu Aone (Blazing Beach)“: Die eigenen +15 % Block gelten auch, wenn der Träger den Mehrfach-Block anführt.'],
    en: ['Hirugami (Winter Sports) after the Effect Info in the game: the +15% Basic Stats of “Stressful Block” already come in the rally in which his Ultimate cooldown is cut (one rally later until now). The +10% DEF Technique of “Follow-up Spike” already count for the “Unassailable Wall” that triggers them. Memory “DEF Technique & Block Boost: Takanobu Aone (Blazing Beach)”: the wearer’s own +15% Block also apply when he leads the multi-player block.'],
    pt: ['Hirugami (Winter Sports) conforme o Effect Info do jogo: os +15% de atributos básicos de “Stressful Block” já vêm no rali em que o cooldown do Ultimate dele é reduzido (até agora um rali depois). Os +10% de DEF Technique de “Follow-up Spike” já contam para o “Unassailable Wall” que os ativa. Memória “DEF Technique & Block Boost: Takanobu Aone (Blazing Beach)”: os +15% de Block do próprio jogador também valem quando ele lidera o bloqueio múltiplo.']},
  {v: '4.63.162', date: '14.11.2026',
    de: ['Memory „ATK & DEF Boost: Korai Hoshiumi (Winter Sports)“: Der erste Skill des Trägers gibt jetzt schon einen Stapel (+2 % ATK und DEF Technique). Bisher zählte erst der zweite Skill einer anderen Art. Im Spiel steht der Stapel nach dem ersten Skill in der Stats Info.'],
    en: ['Memory “ATK & DEF Boost: Korai Hoshiumi (Winter Sports)”: the wearer’s first skill already gives a stack (+2% ATK and DEF Technique). Until now only the second skill of another kind counted. In the game the stack is in the Stats Info after the first skill.'],
    pt: ['Memória “ATK & DEF Boost: Korai Hoshiumi (Winter Sports)”: a primeira habilidade de quem a usa já dá um acúmulo (+2% de ATK e DEF Technique). Até agora só contava a segunda habilidade de outro tipo. No jogo o acúmulo aparece no Stats Info depois da primeira habilidade.']},
  {v: '4.63.161', date: '14.11.2026',
    de: ['Wer annimmt, blockt oder aufschlägt, wenn das Spiel wählt: Korai (Winter Sports) steht mit „Versatile Attacks“ nicht mehr vor Spielern mit einem echten Ultimate. Seine drei Ballkontakte gelten durch R4 als Ultimates, in den Spieldateien sind sie aber normale Skills, und im Spiel nimmt bei bereitem „Divine Reflexes“ Iwaizumi (School Festival) an, obwohl Korais Receive höher ist. Hat kein anderer ein Ultimate bereit, spielt weiter Korai. Teams mit Korai und einem zweiten Spieler mit Annahme-Ultimate bekommen dadurch einen anderen Score. „Beste Teams“ sind noch mit der alten Regel gesucht.'],
    en: ['Who receives, blocks or serves when the game chooses: Korai (Winter Sports) with “Versatile Attacks” no longer comes before players with a real Ultimate. R4 treats his three ball contacts as Ultimates, but in the game files they are ordinary skills, and in the game Iwaizumi (School Festival) receives with a ready “Divine Reflexes” although Korai’s Receive is higher. When nobody else has an Ultimate ready, Korai still plays. Teams with Korai and a second player with a receive Ultimate score differently now. “Best teams” were still searched with the old rule.'],
    pt: ['Quem recebe, bloqueia ou saca quando o jogo escolhe: o Korai (Winter Sports) com “Versatile Attacks” não fica mais na frente de jogadores com um Ultimate de verdade. O R4 trata os três contatos dele como Ultimates, mas nos arquivos do jogo eles são habilidades normais, e no jogo o Iwaizumi (School Festival) recebe com “Divine Reflexes” pronto, embora o Receive do Korai seja maior. Quando ninguém mais tem um Ultimate pronto, o Korai continua jogando. Times com o Korai e um segundo jogador com Ultimate de recepção pontuam diferente agora. Os “Melhores times” ainda foram buscados com a regra antiga.']},
  {v: '4.63.160', date: '14.11.2026',
    de: ['Match-Log, Aufschlag: Das Wort hinter dem Aufschlag ist jetzt immer das gespielte Timing (PERFECT, NORMAL oder BAD). Ein kritischer Aufschlag bekommt zusätzlich die Marke „Kritisch“. Bisher stand bei einem kritischen Aufschlag mit Timing NORMAL „PERFECT“, obwohl ohne den Timing-Bonus gerechnet wurde. Die Zahlen ändern sich nicht.'],
    en: ['Match log, serve: the word after a serve is now always the timing that was played (PERFECT, NORMAL or BAD). A critical serve also gets the “Critical” mark. Until now a critical serve with NORMAL timing read “PERFECT” although it was calculated without the timing bonus. The numbers do not change.'],
    pt: ['Registro da partida, saque: a palavra depois do saque agora é sempre o timing jogado (PERFECT, NORMAL ou BAD). Um saque crítico recebe também a marca “Crítico”. Até agora um saque crítico com timing NORMAL aparecia como “PERFECT”, embora fosse calculado sem o bônus de timing. Os números não mudam.']},
  {v: '4.63.159', date: '14.11.2026',
    de: ['Specialty des Gegners: Der Standard ist jetzt „Egal: ich kontere immer“ statt Receive. Das gilt für neue Besucher und nach „Regeln zurücksetzen“. Wer schon einen Gegner gewählt hat, behält ihn.'],
    en: ['Opponent specialty: the default is now “Any: I always counter” instead of Receive. This applies to new visitors and after “Reset rules”. If you already picked an opponent, it stays.'],
    pt: ['Especialidade do adversário: o padrão agora é “Tanto faz: eu sempre tenho vantagem” em vez de Receive. Vale para novos visitantes e depois de “Redefinir regras”. Quem já escolheu um adversário continua com ele.']},
  {v: '4.63.158', date: '14.11.2026',
    de: ['Potential-Kreis: Ganz unten steht jetzt „Stats Info“ wie im Spiel, mit Basic und Bonus Attack/Defense Stats. Links der eigene Wert, grün der Zuwachs aus Potentials (mit Set-Effekten wie +10 % Awareness von 4× Setter Dump), Memory, Resonanz, Sammlung und Training.'],
    en: ['Potential circle: at the very bottom there is now “Stats Info” like in the game, with Basic and Bonus Attack/Defense Stats. The player’s own value on the left, in green what potentials (set effects included, like +10 % Awareness from 4× Setter Dump), memory, resonance, collection and training add.'],
    pt: ['Círculo de potenciais: bem embaixo agora há “Stats Info” como no jogo, com Basic e Bonus Attack/Defense Stats. À esquerda o valor próprio do jogador, em verde o que os potenciais (com efeitos de set, como +10 % de Awareness de 4× Setter Dump), a memory, a ressonância, a coleção e o treino acrescentam.']},
  {v: '4.63.157', date: '14.11.2026',
    de: ['Bond „School Festival“ (Oikawa, Iwaizumi, Ushijima): Die Ausdauer-Heilung endet jetzt wie der Rest des Bonds, sobald einer der drei ausgewechselt wird. Bisher lief sie das ganze Match weiter. Ein Testvideo aus dem Club Contest zeigt, dass sie nach dem Wechsel nicht mehr kommt. Teams, die einen der drei nur für Rallye 1 aufstellen, bekommen dadurch weniger Score; der AI Coach schlägt solche Wechsel nicht mehr wegen der Heilung vor. „Beste Teams“ sind noch mit der alten Regel gesucht.'],
    en: ['Bond “School Festival” (Oikawa, Iwaizumi, Ushijima): the stamina recovery now ends like the rest of the bond as soon as one of the three is subbed out. Until now it kept running for the whole match. A test video from the Club Contest shows it no longer comes after the substitution. Teams that field one of the three only for rally 1 score less now; the AI Coach no longer suggests such swaps because of the recovery. “Best teams” were still searched with the old rule.'],
    pt: ['Vínculo “School Festival” (Oikawa, Iwaizumi, Ushijima): a recuperação de stamina agora termina como o resto do vínculo assim que um dos três é substituído. Até agora ela continuava a partida inteira. Um vídeo de teste do Club Contest mostra que ela não aparece mais depois da substituição. Times que escalam um dos três só para o rali 1 pontuam menos agora; o AI Coach não sugere mais essas trocas por causa da recuperação. Os “Melhores times” ainda foram buscados com a regra antiga.']},
  {v: '4.63.156', date: '14.11.2026',
    de: ['Fehler behoben: Ein Potential-Teil ließ sich nicht löschen, wenn derselbe Spieler es auch in einem anderen Team-Tab trug. Es blieb dann als Teil ohne Träger in der Liste und kam nach jedem Löschen wieder. Jetzt verschwindet es aus allen Tabs.'],
    en: ['Bug fixed: a potential piece could not be deleted when the same player also wore it in another team tab. It stayed in the list as a piece nobody wears and came back after every delete. Now it is removed from all tabs.'],
    pt: ['Erro corrigido: uma peça de potencial não podia ser apagada quando o mesmo jogador também a usava em outra aba de time. Ela ficava na lista como peça sem dono e voltava depois de cada exclusão. Agora ela some de todas as abas.']},
  {v: '4.63.155', date: '13.11.2026',
    de: ['HFH-Bot: Den Bot gibt es jetzt auf GitHub (github.com/EmderBeast/hfh-bot) statt als Download in der Seite. Unter Speichern → HFH-Bot führt der Knopf „Bot auf GitHub öffnen“ dorthin; dort „Download HFH-Bot (ZIP)“. Die Seite ist dadurch etwa 350 KB kleiner.'],
    en: ['HFH-Bot: the bot is now on GitHub (github.com/EmderBeast/hfh-bot) instead of a download inside the page. Under Save → HFH-Bot the button “Open the bot on GitHub” leads there; then “Download HFH-Bot (ZIP)”. The page is about 350 KB smaller.'],
    pt: ['HFH-Bot: o bot agora está no GitHub (github.com/EmderBeast/hfh-bot) em vez de um download dentro da página. Em Salvar → HFH-Bot o botão “Abrir o bot no GitHub” leva até lá; depois “Download HFH-Bot (ZIP)”. A página ficou cerca de 350 KB menor.']},
  {v: '4.63.154', date: '13.11.2026',
    de: ['„Bald in Global“, Meta im Zeitverlauf: Nakashima (UR) ist in Global noch nicht erschienen und ist jetzt an keinem Zeitpunkt mehr im Team. Die Zeitpunkte vor Korai (Winter Sports), an denen er Hauptangreifer war, sind ohne ihn neu gesucht.'],
    en: ['“Soon in Global”, meta over time: Nakashima (UR) is not out in Global yet and is no longer in a team at any point. The points before Korai (Winter Sports), where he was the main attacker, were searched again without him.'],
    pt: ['“Em breve no Global”, meta ao longo do tempo: o Nakashima (UR) ainda não saiu no Global e não está mais em nenhum time em nenhum ponto. Os pontos antes do Korai (Winter Sports), em que ele era o atacante principal, foram buscados de novo sem ele.']},
  {v: '4.63.153', date: '13.11.2026',
    de: ['„Bald in Global“, Meta im Zeitverlauf: Jetzt sind für alle 43 Zeitpunkte der Release-Reihenfolge Teams gegen alle vier Gegner-Specialties berechnet, auch für die Vergangenheit bis zum ersten SP-Charakter.'],
    en: ['“Soon in Global”, meta over time: teams against all four opponent specialties are now calculated for all 43 points of the release order, also for the past back to the first SP character.'],
    pt: ['“Em breve no Global”, meta ao longo do tempo: agora há times calculados contra as quatro especialidades adversárias para os 43 pontos da ordem de lançamento, também para o passado até o primeiro personagem SP.']},
  {v: '4.63.152', date: '13.11.2026',
    de: ['Neu: „Bald in Global“, ein Knopf oben zwischen „Mein Account“ und „Beste Teams“. Die Ansicht zeigt die „Meta im Zeitverlauf“: Mit den Pfeilen (oder den Pfeiltasten) gehst du Charakter für Charakter durch die Release-Reihenfolge der SP-Charaktere und siehst zu jedem Zeitpunkt die besten Club-Contest-Teams gegen jede Gegner-Specialty, die mit den bis dahin erschienenen Charakteren möglich sind, mit Ø Score. Neue Teams sind markiert, der neue Charakter ist hervorgehoben. Darunter „Die Nächsten“ (was jeder kommende Charakter den besten Global-Teams bringt) und „Neue Teams für Global“ (ab welchem Charakter welches Team möglich wird).'],
    en: ['New: “Soon in Global”, a button at the top between “My account” and “Best teams”. The view shows the “Meta over time”: with the arrows (or the arrow keys) you step through the release order of the SP characters and see at every point the best Club Contest teams against each opponent specialty that are possible with the characters released until then, with their average score. New teams are marked, the new character is highlighted. Below: “Coming next” (what each coming character adds to the best Global teams) and “New teams for Global” (from which character on which team becomes possible).'],
    pt: ['Novo: “Em breve no Global”, um botão no topo entre “Minha conta” e “Melhores times”. A vista mostra a “Meta ao longo do tempo”: com as setas (ou as teclas de seta) você percorre a ordem de lançamento dos personagens SP e vê em cada ponto os melhores times do Club Contest contra cada especialidade adversária que são possíveis com os personagens lançados até ali, com a pontuação média. Times novos são marcados e o personagem novo é destacado. Abaixo: “Os próximos” (o que cada personagem que vem traz aos melhores times do Global) e “Novos times para o Global” (a partir de qual personagem cada time se torna possível).']},
  {v: '4.63.151', date: '13.11.2026',
    de: ['Aufstellung, Feld „Specialty“: neue Reiter „Club Contest“ und „Specialty Trial“. Im Specialty Trial wählst du das Trial der Woche (Block, Power, Quick, Receive); der Gegner bekommt die Specialty, die es kontert. Kontert deine Lineup Specialty, rechnet der Simulator den Wochen-Buff (+30 % aller Aktionen, +60 % für die Aktion des Trials) und spielt mit Auto x1 statt x1,2. Noch nicht mit echten Matches abgeglichen.'],
    en: ['Lineup, “Specialty” box: new tabs “Club Contest” and “Specialty Trial”. In the Specialty Trial you pick the trial of the week (Block, Power, Quick, Receive); the opponent gets the specialty it counters. If your lineup specialty counters, the simulator adds the weekly buff (+30 % on all actions, +60 % on the trial’s action) and plays with Auto x1 instead of x1.2. Not yet matched with real matches.'],
    pt: ['Formação, quadro “Specialty”: novas abas “Club Contest” e “Specialty Trial”. No Specialty Trial você escolhe o trial da semana (Block, Power, Quick, Receive); o adversário recebe a especialidade que ele contra-ataca. Se a especialidade da sua formação contra-ataca, o simulador soma o buff da semana (+30 % em todas as ações, +60 % na ação do trial) e joga com Auto x1 em vez de x1,2. Ainda não comparado com partidas reais.']},
  {v: '4.63.150', date: '12.11.2026',
    de: ['Regel „Korais Annahme und Aufschlag zählen für Aone AS als Block-Skills“ ist wieder aus: Im Testvideo vom 12.11.2026 nahm Korai direkt nach Aones Ult weiter mit Versatile Attacks an (5 von 5), seine Annahme ging also nicht in den Cooldown.',
      'Im selben Video bestätigt: Regel „Ein verkürzter oder zurückgesetzter Cooldown zählt als abgelaufen“. Aone (After-School) bekam seine Ult bei 8 von 11 Blocks, einmal gleich nach seiner eigenen.',
      'Beste Teams, Global · Power, Block und Quick neu gesucht ohne die Regel: Power 360 statt 353 Mio. (Tsukishima Fireworks Festival startet auf 3 und Aone kommt nach Rallye 1, Hinata Jazz startet auf 6 statt Kuroo: dadurch Karasuno-Schulbonus), Block 299 statt 298 Mio. (Libero Nishinoya statt Komori), Quick 328 statt 311 Mio. (Kunimi auf 3, Aone auf 4, Onagawa statt Hinata Sakura auf 5). Global · Receive bleibt.'],
    en: ['The rule “Korai’s receive and serve count as block skills for Aone AS” is off again: in the test video of 12.11.2026 Korai kept receiving with Versatile Attacks right after Aone’s Ult (5 of 5), so his receive did not go on cooldown.',
      'Confirmed in the same video: the rule “A cooldown that is cut or reset counts as finished”. Aone (After-School) got his Ult on 8 of 11 blocks, once right after his own.',
      'Best teams, Global · Power, Block and Quick searched again without the rule: Power 360 instead of 353 M (Tsukishima Fireworks Festival starts on 3 and Aone comes in after rally 1, Hinata Jazz starts on 6 instead of Kuroo: this gives the Karasuno school bonus), Block 299 instead of 298 M (libero Nishinoya instead of Komori), Quick 328 instead of 311 M (Kunimi on 3, Aone on 4, Onagawa instead of Hinata Sakura on 5). Global · Receive stays.'],
    pt: ['A regra “A recepção e o saque do Korai contam como habilidades de bloqueio para o Aone AS” está desligada de novo: no vídeo de teste de 12.11.2026 o Korai continuou recebendo com Versatile Attacks logo depois da Ult do Aone (5 de 5), então a recepção dele não entrou em recarga.',
      'Confirmada no mesmo vídeo: a regra “Uma recarga cortada ou zerada conta como terminada”. O Aone (After-School) ganhou a Ult em 8 de 11 bloqueios, uma vez logo depois da própria.',
      'Melhores times, Global · Power, Block e Quick buscados de novo sem a regra: Power 360 em vez de 353 M (Tsukishima Fireworks Festival começa na 3 e o Aone entra depois do rally 1, Hinata Jazz começa na 6 no lugar do Kuroo: isso dá o bônus de escola Karasuno), Block 299 em vez de 298 M (líbero Nishinoya em vez do Komori), Quick 328 em vez de 311 M (Kunimi na 3, Aone na 4, Onagawa em vez do Hinata Sakura na 5). Global · Receive fica.']},
  {v: '4.63.149', date: '12.11.2026',
    de: ['Beste Teams: Die Memorys im „?“ stehen jetzt als Bilder wie die Ersatzspieler: zuerst die getragene mit dem Verlust ohne sie, daneben die anderen guten mit ihrem Abstand.'],
    en: ['Best teams: the memories in the “?” are now shown as pictures like the replacements: first the one worn with the loss without it, next to it the other good ones with how far behind they are.'],
    pt: ['Melhores times: as memories no “?” agora aparecem como imagens, como os substitutos: primeiro a usada com a perda sem ela, ao lado as outras boas com a diferença.']},
  {v: '4.63.148', date: '12.11.2026',
    de: ['Beste Teams: Im „?“ steht bei jeder Memory jetzt, was sie macht, wie viel das Team ohne sie verlieren würde (gleiche Matches, der Spieler ohne Memory) und welche anderen Memorys für ihn gut sind (bis −3 %).'],
    en: ['Best teams: in the “?” every memory now says what it does and how much the team would lose without it (same matches, that player without a memory) and which other memories are good for him (down to −3 %).'],
    pt: ['Melhores times: no “?” cada memory agora diz o que faz e quanto o time perderia sem ela (mesmas partidas, esse jogador sem memory) e quais outras memories são boas para ele (até −3 %).']},
  {v: '4.63.147', date: '12.11.2026',
    de: ['Standard sind jetzt 100 Simulationen statt 300, und der erste Lauf beim Laden der Seite rechnet höchstens 100 Matches. Die Seite ist dadurch beim Laden schneller bedienbar. Wer 1000 oder 2000 eingestellt hat, behält das.'],
    en: ['The default is now 100 simulations instead of 300, and the first run when the page loads calculates at most 100 matches. The page is usable sooner while loading. Whoever set 1000 or 2000 keeps it.'],
    pt: ['O padrão agora é 100 simulações em vez de 300, e a primeira rodada ao carregar a página calcula no máximo 100 partidas. A página fica utilizável mais cedo ao carregar. Quem escolheu 1000 ou 2000 continua com isso.']},
  {v: '4.63.146', date: '12.11.2026',
    de: ['Beste Teams, Global · Power, Block und Quick: Im „?“ stehen wieder die Ersatzspieler mit Bild und wie viel schlechter das Team mit ihnen wäre (seit 4.63.144 fehlten sie, neu gerechnet für die Teams mit Aone After-School). Global · Power: Tsukishima und Tanaka für den Karasuno-Schulbonus geprüft (−10 %).'],
    en: ['Best teams, Global · Power, Block and Quick: the “?” shows the replacements with their pictures again and how much worse the team would be with them (missing since 4.63.144, worked out again for the teams with Aone After-School). Global · Power: Tsukishima and Tanaka for the Karasuno school bonus checked (−10 %).'],
    pt: ['Melhores times, Global · Power, Block e Quick: o “?” mostra de novo os substitutos com imagem e quanto pior o time ficaria com eles (faltavam desde a 4.63.144, calculados de novo para os times com o Aone After-School). Global · Power: Tsukishima e Tanaka para o bônus de escola Karasuno testados (−10 %).']},
  {v: '4.63.145', date: '12.11.2026',
    de: ['Tutorial: Jede Seite hat jetzt ihre eigene Tour (Aufstellung, Inventar, AI Coach, Tierlist, Potential-Guide, Potential-Rechner, Regeln, Speichern, Was ist neu). Die Tour einer Seite öffnet sich beim ersten Besuch von selbst; „Tutorial“ im Menü startet die Tour der Seite, auf der du gerade bist. Die Tour der Aufstellung ist länger geworden: Konten, Rating, Specialty, Bank, Rotation, Match-Einstellungen, Simulieren, Ergebnis.'],
    en: ['Tutorial: every page now has its own tour (Lineup, Inventory, AI Coach, Tier List, Potential guide, Potential calculator, Rules, Save, What’s new). A page’s tour opens by itself on the first visit; “Tutorial” in the menu starts the tour of the page you are on. The Lineup tour got longer: accounts, rating, specialty, bench, rotation, match settings, simulate, result.'],
    pt: ['Tutorial: cada página agora tem seu próprio tour (Escalação, Inventário, AI Coach, Tier List, Guia de potenciais, Calculadora de potenciais, Regras, Salvar, Novidades). O tour de uma página abre sozinho na primeira visita; “Tutorial” no menu inicia o tour da página em que você está. O tour da Escalação ficou mais longo: contas, rating, specialty, banco, rotação, configurações da partida, simular, resultado.']},
  {v: '4.63.144', date: '12.11.2026',
    de: ['Aone (After-School) ist jetzt ein Global-Charakter (Release am 12.11.2026): Er zählt für „Nur Global“, den AI Coach und die Global-Teams, seine Memory ebenfalls.',
      'Regel „Korais Annahme und Aufschlag zählen für Aone AS als Block-Skills“ ist jetzt Standard: Im Spiel zählt Korai für Koganegawas R4 als Spieler mit Block-Skill.',
      'Beste Teams, Global · Power, Block und Quick neu gesucht mit Aone (After-School): Power 342 statt 322 Mio. (Aone spielt auf 3 das ganze Match statt Kuroo Fireworks Festival), Block 301 statt 289 Mio. (Aone startet auf 4, Tendo Winter Break auf 5), Quick 326 statt 317 Mio. (Aone startet auf 3). Global · Receive bleibt, dort ist Aone überall schlechter.'],
    en: ['Aone (After-School) is now a Global character (released on 12.11.2026): he counts for “Global only”, the AI Coach and the Global teams, and so does his memory.',
      'The rule “Korai’s receive and serve count as block skills for Aone AS” is now on by default: in the game Korai counts as a player with a block skill for Koganegawa’s R4.',
      'Best teams, Global · Power, Block and Quick searched again with Aone (After-School): Power 342 instead of 322 M (Aone plays the whole match on 3 instead of Kuroo Fireworks Festival), Block 301 instead of 289 M (Aone starts on 4, Tendo Winter Break on 5), Quick 326 instead of 317 M (Aone starts on 3). Global · Receive stays; Aone is worse on every spot there.'],
    pt: ['Aone (After-School) agora é um personagem Global (lançado em 12.11.2026): ele conta para “Só Global”, o AI Coach e os times Global, e a memory dele também.',
      'A regra “Recepção e saque do Korai contam como skills de bloqueio para o Aone AS” agora vem ligada: no jogo o Korai conta como jogador com skill de bloqueio para o R4 do Koganegawa.',
      'Melhores times, Global · Power, Block e Quick buscados de novo com o Aone (After-School): Power 342 em vez de 322 M (Aone joga a partida toda na 3 no lugar do Kuroo Fireworks Festival), Block 301 em vez de 289 M (Aone começa na 4, Tendo Winter Break na 5), Quick 326 em vez de 317 M (Aone começa na 3). Global · Receive fica; lá o Aone é pior em qualquer posição.']},
  {v: '4.63.143', date: '12.11.2026',
    de: ['Neu unter dem Ergebnis: „Was die Fähigkeiten bringen“. Nach jeder Simulation spielt die Seite dieselben Matches noch einmal, je einmal ohne jede Fähigkeit jedes Spielers (S1 bis S4, R2, R4), und zeigt, wie viele Punkte das Team ohne sie am Ende weniger hätte. Gezeigt werden die zehn wichtigsten, „Alle zeigen“ listet jede, auch solche, die im Team schaden.',
      'Beste Teams: Im „?“ jedes Teams stehen jetzt oben die Fähigkeiten, die am meisten bringen, mit den Punkten, die ohne sie fehlen.'],
    en: ['New under the result: “What the skills bring”. After every simulation the page plays the same matches again, once without each skill of each player (S1 to S4, R2, R4), and shows how many points the team would have less without it. The ten most important are shown; “Show all” lists every one, including those that hurt the team.',
      'Best teams: the “?” of every team now starts with the skills that bring the most and the points the team loses without them.'],
    pt: ['Novo abaixo do resultado: “O que as habilidades trazem”. Depois de cada simulação a página joga as mesmas partidas de novo, uma vez sem cada habilidade de cada jogador (S1 a S4, R2, R4), e mostra quantos pontos o time teria a menos sem ela. Aparecem as dez mais importantes; “Mostrar todas” lista cada uma, também as que prejudicam o time.',
      'Melhores times: o “?” de cada time agora começa com as habilidades que mais trazem e os pontos que o time perde sem elas.']},
  {v: '4.63.142', date: '12.11.2026',
    de: ['Potential-Rechner, „Ganzes Team“: Unter „Wer zuerst wählt“ gibt es jetzt „Nach Vorrang“. Der Erste in der Liste bekommt seine besten Teile, der Nächste das Beste vom Rest und so weiter. Die Reihenfolge stellst du mit Pfeilen ein, oder „Nach Ballkontakten ordnen“ ordnet sie nach den Ballkontakten in deinem Team (30 Matches).'],
    en: ['Potential calculator, “Whole team”: under “Who chooses first” there is now “By priority”. The first in the list gets his best pieces, the next the best of the rest, and so on. You set the order with arrows, or “Order by ball contacts” orders it by the ball contacts in your team (30 matches).'],
    pt: ['Calculadora de potenciais, “Time inteiro”: em “Quem escolhe primeiro” agora existe “Por prioridade”. O primeiro da lista recebe as melhores peças, o próximo o melhor do resto, e assim por diante. Você define a ordem com as setas, ou “Ordenar por toques na bola” ordena pelos toques na bola no seu time (30 partidas).']},
  {v: '4.63.141', date: '12.11.2026',
    de: ['3D-Modus: Die Spieler gleiten nicht mehr über den Boden. Die Bewegungen aus dem Spiel laufen auf der Stelle, die Seite schob die Spieler aber trotzdem zum Ball, oft während ihre Bewegung noch auf dem ersten Bild stand (am deutlichsten beim Zuspieler aus der hinteren Reihe). Außerdem lief der Lauf mit zu kurzen Schritten. Jetzt bewegt sich ein Spieler nur so weit, wie ihn der Fuß auf dem Boden schiebt: Er läuft oder geht zuerst dorthin, wo seine Bewegung beginnt, dann tragen ihn ihre eigenen Schritte zum Ball.',
      'Wie im Spiel startet der Zuspieler, sobald der Ball zur Annahme fliegt, und der Angreifer, sobald das Zuspiel hochgeht. Kurze Wege werden gegangen (auch rückwärts), lange gelaufen. Zum Drehen dreht sich ein Spieler auf dem Standbein. Reicht die Zeit nicht, fliegt der Ball etwas länger (höchstens 0,7 s mehr).',
      'Die Blocker laufen zur Angriffsstelle und drehen sich dort wieder zum Netz, statt seitlich zu gleiten. Jubel mit Schritten trägt den Spieler mit.'],
    en: ['3D mode: the players no longer glide over the floor. The game\'s motions run on the spot, but the page still pushed the players to the ball, often while their motion was still on its first frame (most visible with a setter coming from the back row). The run also took steps that were too short. Now a player moves only as far as the foot on the floor pushes him: he first runs or walks to where his motion begins, then its own steps carry him to the ball.',
      'Like in the game, the setter starts as soon as the ball flies to the receive, and the attacker as soon as the set goes up. Short ways are walked (also backwards), long ones run. To turn, a player turns on his standing foot. When there is not enough time, the ball flies a little longer (at most 0.7 s more).',
      'Blockers run to the attack and turn back to the net there instead of gliding sideways. A celebration with steps carries the player along.'],
    pt: ['Modo 3D: os jogadores não deslizam mais pelo chão. Os movimentos do jogo acontecem no lugar, mas a página empurrava os jogadores até a bola, muitas vezes enquanto o movimento ainda estava no primeiro quadro (mais visível com o levantador vindo do fundo). Além disso, a corrida dava passos curtos demais. Agora o jogador só se move o quanto o pé no chão o empurra: primeiro ele corre ou anda até onde o movimento começa, e então os próprios passos do movimento o levam até a bola.',
      'Como no jogo, o levantador sai assim que a bola vai para a recepção, e o atacante assim que o levantamento sobe. Caminhos curtos são andados (também de costas), longos são corridos. Para virar, o jogador gira sobre o pé de apoio. Se não houver tempo suficiente, a bola voa um pouco mais (no máximo 0,7 s a mais).',
      'Os bloqueadores correm até o ataque e se viram de novo para a rede lá, em vez de deslizar de lado. Uma comemoração com passos leva o jogador junto.']},
  {v: '4.63.140', date: '12.11.2026',
    de: ['3D-Modus: Die Zuschauer oben auf den Galerien sind weg.'],
    en: ['3D mode: the spectators up on the galleries are gone.'],
    pt: ['Modo 3D: os espectadores lá em cima nas galerias foram removidos.']},
  {v: '4.63.139', date: '12.11.2026',
    de: ['3D-Kamera wieder mit Abstand: Seit 4.63.138 wurden die Kameras auf der nahen Seite in die Halle gezogen. Die Spielkameras stehen dort aber weit draußen mit langem Objektiv, hineingezogen kamen sie viel zu nah. Jetzt stehen sie wieder, wo das Spiel sie hat; von dort sieht man die Halle wie sie ist.'],
    en: ['3D camera at its distance again: since 4.63.138 the cameras on the near side were pulled into the hall. The game\u2019s cameras stand far out there with long lenses; pulled in they came much too close. Now they stand where the game has them again; from there the hall is seen as it is.'],
    pt: ['Câmera 3D de novo à distância: desde a 4.63.138 as câmeras do lado próximo eram puxadas para dentro do ginásio. As câmeras do jogo ficam bem longe ali, com lentes longas; puxadas para dentro ficavam perto demais. Agora estão de novo onde o jogo as coloca; de lá o ginásio é visto como é.']},
  {v: '4.63.138', date: '12.11.2026',
    de: ['3D-Modus: Die Halle ist jetzt auch auf der nahen Seite zu. Die Halle aus dem Spiel hat dort keine Wand (die Kamera des Spiels schaut nie dorthin), beim Flug zum Start sah man links ins Leere. Jetzt steht dort das Spiegelbild der fernen Seite mit Wand und Galerie, und keine Kamera steht mehr hinter dieser Wand.'],
    en: ['3D mode: the hall is now closed on the near side too. The game’s hall has no wall there (the game’s camera never looks that way); during the flight at the start you looked into nothing on the left. Now the mirror picture of the far side stands there, with wall and gallery, and no camera stands behind that wall any more.'],
    pt: ['Modo 3D: o ginásio agora também está fechado no lado próximo. O ginásio do jogo não tem parede ali (a câmera do jogo nunca olha para lá); no voo do início via-se o vazio à esquerda. Agora ali fica a imagem espelhada do lado distante, com parede e galeria, e nenhuma câmera fica mais atrás dessa parede.']},
  {v: '4.63.137', date: '12.11.2026',
    de: ['Beste Teams, „?“: Statt der Namen stehen jetzt die Bilder der Spieler da. Für jeden Spieler zeigt die Liste bis zu sechs Alternativen auf genau seinem Platz, als Bilder mit dem Verlust des Teams (z. B. Bokuto: Korai −46,9 %, Terushima −61,9 %). Alle Charaktere neu gerechnet mit den Regeln von heute: 16 Matches zum Vorsortieren, die besten acht mit 200 Matches gegen das Team selbst.'],
    en: ['Best teams, “?”: the players’ pictures now stand there instead of their names. For each player the list shows up to six replacements on exactly his spot, as pictures with what the team loses (e.g. Bokuto: Korai −46.9 %, Terushima −61.9 %). All characters calculated again with today’s rules: 16 matches to screen, the best eight with 200 matches against the team itself.'],
    pt: ['Melhores times, “?”: agora aparecem as imagens dos jogadores no lugar dos nomes. Para cada jogador a lista mostra até seis alternativas exatamente na posição dele, como imagens com o quanto o time perde (ex.: Bokuto: Korai −46,9 %, Terushima −61,9 %). Todos os personagens calculados de novo com as regras de hoje: 16 partidas para pré-selecionar, os oito melhores com 200 partidas contra o próprio time.']},
  {v: '4.63.136', date: '12.11.2026',
    de: ['HFH-Bot: Fehlt ein Set in der Set-Auswahl des Filters (es gibt gerade kein Teil davon), schließt der Bot beide Fenster und sucht das Teil normal weiter. Vorher tippte er auf das verdeckte X des Filters und blieb hängen; danach gingen auch die Memories nicht mehr.'],
    en: ['HFH-Bot: if a set is missing from the filter\u2019s set selection (there is no piece of it right now), the bot closes both windows and keeps looking for the piece as usual. Before, it tapped the hidden X of the filter and got stuck; the memories then failed too.'],
    pt: ['HFH-Bot: se um set falta na seleção de sets do filtro (não há nenhuma peça dele agora), o bot fecha as duas janelas e continua procurando a peça normalmente. Antes tocava no X escondido do filtro e travava; depois as memórias também falhavam.']},
  {v: '4.63.135', date: '12.11.2026',
    de: ['Korai (Hoshiumi), 3D: Die Schuhe sitzen jetzt unter dem Bein. Nach dem Umdrehen standen sie etwa 6 cm zu weit hinten; jetzt steckt das Schienbein im Schaft des Schuhs.'],
    en: ['Korai (Hoshiumi), 3D: the shoes now sit under the legs. After the flip they stood about 6 cm too far back; now the shin goes into the shoe\u2019s collar.'],
    pt: ['Korai (Hoshiumi), 3D: os tênis agora ficam sob as pernas. Depois de virados estavam cerca de 6 cm para trás; agora a canela entra no cano do tênis.']},
  {v: '4.63.134', date: '12.11.2026',
    de: ['Korai (Hoshiumi), 3D: Die Schuhe standen im Modell aus dem Spiel auf dem Kopf (Sohle oben, Spitze hinten), die Drehung in 4.63.132 hatte nur die Spitze nach vorn geholt. Jetzt stehen sie richtig: Sohle unten, Schnürung oben, Spitze vorn.'],
    en: ['Korai (Hoshiumi), 3D: in the model from the game the shoes stood upside down (sole on top, toes at the back); the turn in 4.63.132 only brought the toes forward. Now they stand right: sole down, laces up, toes forward.'],
    pt: ['Korai (Hoshiumi), 3D: no modelo do jogo os tênis estavam de cabeça para baixo (sola em cima, bico para trás); a rotação da 4.63.132 só trouxe o bico para a frente. Agora estão certos: sola embaixo, cadarço em cima, bico para a frente.']},
  {v: '4.63.133', date: '12.11.2026',
    de: ['3D-Modelle: Ein geändertes Modell wird jetzt neu geladen. Vorher zeigte der Browser weiter seine alte Kopie, so standen Korais Schuhe trotz Korrektur noch verkehrt herum.'],
    en: ['3D models: a changed model is now loaded again. Before, the browser kept showing its old copy, so Korai\u2019s shoes still stood backwards despite the fix.'],
    pt: ['Modelos 3D: um modelo alterado agora é carregado de novo. Antes o navegador continuava mostrando a cópia antiga, então os tênis do Korai ainda ficavam ao contrário apesar da correção.']},
  {v: '4.63.132', date: '12.11.2026',
    de: ['Korai (Hoshiumi), 3D: Die Schuhe zeigen jetzt nach vorn. Im Modell aus dem Spiel waren sie verkehrt herum angesetzt (Spitze hinten).'],
    en: ['Korai (Hoshiumi), 3D: the shoes now point forward. In the model from the game they were put on backwards (toes at the back).'],
    pt: ['Korai (Hoshiumi), 3D: os tênis agora apontam para a frente. No modelo do jogo eles estavam virados ao contrário (bico para trás).']},
  {v: '4.63.131', date: '12.11.2026',
    de: ['3D-Modus: Die Gelenke sitzen jetzt bei jedem Spieler dort, wo sein Körper sie hat. Das Spiel hängt ein Standard-Skelett an alle Figuren; bei kleinen Spielern wie Nishinoya oder Hinata lag die Schulter im Hals und das Knie am Oberschenkel, bei großen wie Aone zu tief. Die Arme drehten sich dadurch um den Hals, die Schultern zogen hoch und der Kopf sank ein. Jetzt bewegen sich Schultern, Arme und Kopf natürlich.', 'Korai (Hoshiumi): Die Schuhe schweben nicht mehr unter den Beinen, das Schienbein reicht wieder bis zum Schuh.'],
    en: ['3D mode: the joints now sit where each player\u2019s body has them. The game hangs one standard skeleton on every figure; for small players such as Nishinoya or Hinata the shoulder sat in the neck and the knee on the thigh, for tall ones such as Aone too low. The arms turned about the neck, the shoulders shrugged and the head sank. Now shoulders, arms and head move naturally.', 'Korai (Hoshiumi): the shoes no longer float under the legs, the shins reach the shoes again.'],
    pt: ['Modo 3D: as articulações agora ficam onde o corpo de cada jogador as tem. O jogo usa um esqueleto padrão para todas as figuras; em jogadores pequenos como Nishinoya ou Hinata o ombro ficava no pescoço e o joelho na coxa, nos altos como Aone baixo demais. Os braços giravam em volta do pescoço, os ombros subiam e a cabeça afundava. Agora ombros, braços e cabeça se movem naturalmente.', 'Korai (Hoshiumi): os tênis não flutuam mais sob as pernas, as canelas chegam de novo aos tênis.']},
  {v: '4.63.130', date: '12.11.2026',
    de: ['Beste Teams, JP · Power: Aone (Blazing Beach) sitzt jetzt auf der Bank (+1,4 %, sein R4 gibt der vorderen Reihe Block). Die übrigen freien Bankplätze aller Reiter mit 1000 Matches geprüft: Niemand sonst bringt dort etwas.'],
    en: ['Best teams, JP · Power: Aone (Blazing Beach) now sits on the bench (+1.4 %, his R4 gives the front row Block). The other free bench spots of all tabs checked with 1000 matches: nobody else gains anything there.'],
    pt: ['Melhores times, JP · Power: Aone (Blazing Beach) agora fica no banco (+1,4 %, o R4 dele dá Block à linha da frente). As outras vagas livres no banco de todas as abas foram testadas com 1000 partidas: ninguém mais rende nada lá.']},
  {v: '4.63.129', date: '12.11.2026',
    de: ['3D-Modus: Jeder Spieler hat jetzt seine Größe aus dem Spiel. Vorher waren alle gleich groß, so stand Nishinoya (159 cm) so hoch wie Asahi (185 cm), mit aufgeblasenem Kopf. Bei der Annahme hängt der Kopf nicht mehr zwischen den Schultern: Wie im Spiel hebt er sich und schaut zum Ball.'],
    en: ['3D mode: every player now has his height from the game. Before, all were the same size, so Nishinoya (159 cm) stood as tall as Asahi (185 cm), with a blown-up head. On a receive the head no longer hangs between the shoulders: as in the game it lifts and looks at the ball.'],
    pt: ['Modo 3D: cada jogador agora tem a altura do jogo. Antes todos tinham o mesmo tamanho, então Nishinoya (159 cm) era tão alto quanto Asahi (185 cm), com a cabeça aumentada. Na recepção a cabeça não fica mais caída entre os ombros: como no jogo, ela se levanta e olha para a bola.']},
  {v: '4.63.128', date: '11.11.2026',
    de: ['Match-Einstellungen (Zahnrad unter dem Feld): Hier wählst du jetzt auch, wer den 1. bis 5. Spike des Matches schlägt, mit Bildern wie im Wechsel-Plan. Es ist dasselbe Feld wie dort und im AI Coach; was du an einer Stelle einstellst, steht auch an der anderen.'],
    en: ['Match settings (gear under the court): you now also choose who hits the 1st to 5th spike of the match here, with pictures like in the Sub plan. It is the same field as there and in the AI Coach; what you set in one place shows in the other.'],
    pt: ['Configurações da partida (engrenagem sob a quadra): agora você também escolhe aqui quem faz o 1º ao 5º ataque da partida, com imagens como no Plano de substituições. É o mesmo campo de lá e do AI Coach; o que você ajusta num lugar aparece no outro.']},
  {v: '4.63.127', date: '11.11.2026',
    de: ['Tierlist: Begründung von Hirugami (Winter Sports) berichtigt. Sein S1 senkt den Ult-Cooldown nur bei Spielern mit Block-Ultimate (z. B. Korai (Winter Sports)), nicht bei Bokuto (School Festival). Die Rechnung selbst hatte das schon richtig, nur der Text war falsch.'],
    en: ['Tier list: reason for Hirugami (Winter Sports) corrected. His S1 only cuts the Ult cooldown of players with a Block Ultimate (e.g. Korai (Winter Sports)), not Bokuto (School Festival). The computation already had it right, only the text was wrong.'],
    pt: ['Tier list: motivo do Hirugami (Winter Sports) corrigido. A S1 dele só reduz o cooldown do Ultimate de jogadores com Ultimate de Bloqueio (ex. Korai (Winter Sports)), não do Bokuto (School Festival). O cálculo já estava certo, só o texto estava errado.']},
  {v: '4.63.126', date: '11.11.2026',
    de: ['Neuer Reiter „Tierlist“: alle 163 Charaktere in den Rängen S bis F, im Aussehen der Tier List von hfh-builder. In jeder Reihe steht links der Beste. Gerechnet mit dem Simulator: jeder Charakter auf jedem Platz seiner Position in den acht besten Teams, verglichen mit der besten freien N- oder R-Karte auf diesem Platz. Ein Tipp auf eine Karte zeigt die Begründung, unter jeder Reihe stehen alle Begründungen. Filter nach Seltenheit, Position und „Nur Global“.'],
    en: ['New tab “Tierlist”: all 163 characters in the ranks S to F, in the look of hfh-builder’s tier list. In each row the best stands on the left. Computed with the simulator: every character on every slot of his position in the eight best teams, compared with the best free N or R card on that slot. A tap on a card shows its reason, under each row all reasons are listed. Filters for rarity, position and “Global only”.'],
    pt: ['Nova aba “Tierlist”: todos os 163 personagens nos ranks S a F, no visual da tier list do hfh-builder. Em cada linha o melhor fica à esquerda. Calculado com o simulador: cada personagem em cada vaga da sua posição nos oito melhores times, comparado com a melhor carta N ou R livre nessa vaga. Um toque numa carta mostra o motivo; embaixo de cada linha estão todos os motivos. Filtros por raridade, posição e “Só Global”.']},
  {v: '4.63.125', date: '11.11.2026',
    de: ['Rallys pro Match: Im Spiel hat ein CC-Match 9 bis 12 Rallys, der Simulator spielte je nach Team 11 bis 14. Teams mit wenigen Ultimates waren zu schnell, weil jede Ultimate 0,6 s extra kostete und damit zu viel der Zeit trug. Neu: 1,05 s pro Ballkontakt, +0,2 s pro Ultimate, Pause nach dem Punkt 12 s ± 2 s (im Spiel 10 bis 14 s, je nach Animation; vorher fest 9 s). Alle Testteams spielen jetzt 10 bis 12 Rallys, die Aufstellung aus deinem CC-Video 11 (Video: 10. Punkt bei 0:23). Gespeicherte Regeln mit den alten Standardwerten bekommen die neuen. Weil weniger Rallys gespielt werden, sinkt der Score vor allem bei Teams mit wenigen Ultimates.',
      'Punktetafel wie im Spiel: Sie ist jetzt etwa vier Fünftel des Bildes hoch. Der Ball füllt das Bild am Anfang als Übergang, am Ende fliegt die Tafel auf die Kamera zu. Vorher füllte die orange Scheibe am Ende kurz das ganze Bild.',
      '3D-Kamera: Vor dem ersten Aufschlag fliegt die Kamera wie im Spiel durch die Halle (StageStartLens1 aus den Spieldateien, 3,5 s). Der Aufschläger steht in der Nahaufnahme in der Mitte und ganz im Bild. Namensschilder von Spielern außerhalb des Bildes werden ausgeblendet, statt am Rand zu kleben.'],
    en: ['Rallies per match: in the game a CC match has 9 to 12 rallies, the simulator played 11 to 14 depending on the team. Teams with few Ultimates were too fast, because every Ultimate cost 0.6 s extra and so carried too much of the time. New: 1.05 s per touch, +0.2 s per Ultimate, pause after a point 12 s ± 2 s (the game: 10 to 14 s depending on the animation; before a fixed 9 s). All test teams now play 10 to 12 rallies, the line-up from your CC video 11 (video: 10th point at 0:23). Saved rules with the old default values get the new ones. Because fewer rallies are played, the score drops, above all for teams with few Ultimates.',
      'Point board as in the game: it is now about four fifths of the picture high. The ball fills the picture at the start as the transition, at the end the board flies at the camera. Before, the orange disc briefly filled the whole picture at the end.',
      '3D camera: before the first serve the camera flies through the hall as in the game (StageStartLens1 from the game files, 3.5 s). The server stands in the middle of the close-up and fully in the picture. Name tags of players outside the picture are hidden instead of sticking to its edge.'],
    pt: ['Ralis por partida: no jogo uma partida de CC tem 9 a 12 ralis, o simulador jogava 11 a 14, dependendo do time. Times com poucos Ultimates eram rápidos demais, porque cada Ultimate custava 0,6 s a mais e carregava tempo demais. Novo: 1,05 s por toque, +0,2 s por Ultimate, pausa depois do ponto 12 s ± 2 s (no jogo 10 a 14 s, conforme a animação; antes 9 s fixos). Todos os times de teste agora jogam 10 a 12 ralis, a formação do seu vídeo de CC 11 (vídeo: 10º ponto em 0:23). Regras salvas com os valores padrão antigos recebem os novos. Como menos ralis são jogados, o score cai, principalmente em times com poucos Ultimates.',
      'Placar como no jogo: agora ele ocupa cerca de quatro quintos da altura da imagem. A bola preenche a imagem no começo, como transição, e no fim o placar voa em direção à câmera. Antes, o disco laranja preenchia a imagem toda no fim.',
      'Câmera 3D: antes do primeiro saque a câmera voa pelo ginásio como no jogo (StageStartLens1 dos arquivos do jogo, 3,5 s). O sacador fica no meio do close e inteiro na imagem. Os nomes de jogadores fora da imagem são escondidos, em vez de ficarem presos na borda.']},
  {v: '4.63.124', date: '11.11.2026',
    de: ['Winter Break nach den Skill-Texten: Atsumus PRECISELY GUIDED SET macht jetzt seinen nächsten Pass kritisch statt sich selbst. Der Bond Winter Break senkt am Ende jedes Zuges Tendos Awareness auf 0 %, gibt ihm dafür +10 % DEF Technique (bis 3 Stapel), und sein erster Ballkontakt jedes Zuges ist kritisch. Strongest High School Twins gibt Osamu zum Anpfiff [Flexible Adaptation]. Osamus S1 rechnet die Awareness seiner Memory nicht mit um. Vier neue Schalter unter „Regeln → Weitere Annahmen“ stellen die alte Lesart wieder her.',
      'Bonds, die bisher nur zum Teil gerechnet wurden: Sakura (Kenmas [Fortified]-Stapel zum Start und Hinatas Quick-Bonus bei kritischen Spikes), The Freak Quick (Sakura) (verbraucht Kageyamas Stapel), Karasuno’s Prodigies (Stapel für Kageyama, Bonus auf den nächsten Spike), Grit and Competitive ([Gritty Spirit] auch für Kenma Term-End), Long-standing Rivals (Attack Tempo bis 10), Halloween (Schwächung des Annehmenden).',
      'Potential-Rechner: Ein Spieler, dessen Kreis im Reiter von Hand eingetragen ist, behält diese Teile als „jetzt“. Vorher zählte er 0, und der Gewinn war zu groß.',
      'Sammlungs-Bonds: Eine aus deinen Spielern berechnete Stufe lässt sich jetzt höher stellen (direkt nach einem Rang-Up ist sie oft eine Stufe zu niedrig).',
      'Handy: Die Leiste unter dem Feld steht in drei ordentlichen Reihen; das Zahnrad ist nicht mehr allein in einer Zeile, und „Simulieren“ wird nicht mehr abgeschnitten.',
      'Die acht besten Teams wurden mit der neuen Rechnung nachgerechnet: höchstens 0,4 % Unterschied, sie bleiben.'],
    en: ['Winter Break by the skill texts: Atsumu’s PRECISELY GUIDED SET now makes his next set critical instead of itself. The Winter Break bond drops Tendo’s Awareness to 0 % at the end of each turn, gives him +10 % DEF Technique for it (up to 3 stacks), and his first ball touch of each turn is critical. Strongest High School Twins gives Osamu [Flexible Adaptation] at kick-off. Osamu’s S1 does not convert his memory’s Awareness. Four new switches under “Rules → Further assumptions” bring back the old reading.',
      'Bonds that were only partly computed: Sakura (Kenma’s [Fortified] stacks at the start and Hinata’s Quick bonus on critical spikes), The Freak Quick (Sakura) (uses Kageyama’s stacks), Karasuno’s Prodigies (stacks for Kageyama, bonus on the next spike), Grit and Competitive ([Gritty Spirit] for Kenma Term-End too), Long-standing Rivals (Attack Tempo up to 10), Halloween (weakens the receiver).',
      'Potential calculator: a player whose circle in the tab was entered by hand keeps those pieces as “now”. Before, he counted 0 and the gain was too big.',
      'Collection bonds: a level computed from your players can now be set higher (right after a rank-up it is often one level too low).',
      'Phone: the bar under the court stands in three tidy rows; the gear is no longer alone in a row, and “Simulate” is no longer cut off.',
      'The eight best teams were checked with the new calculation: at most 0.4 % difference, they stay.'],
    pt: ['Winter Break pelos textos das habilidades: o PRECISELY GUIDED SET do Atsumu agora torna crítico o próximo levantamento dele, não ele mesmo. O bond Winter Break reduz a Awareness do Tendo a 0 % no fim de cada turno, dá a ele +10 % de DEF Technique (até 3 acúmulos), e o primeiro toque dele em cada turno é crítico. Strongest High School Twins dá [Flexible Adaptation] ao Osamu no início. A S1 do Osamu não converte a Awareness da memória dele. Quatro novas opções em “Regras → Outras suposições” trazem de volta a leitura antiga.',
      'Bonds que eram calculados só em parte: Sakura (acúmulos de [Fortified] do Kenma no início e bônus de Quick do Hinata em spikes críticos), The Freak Quick (Sakura) (usa os acúmulos do Kageyama), Karasuno’s Prodigies (acúmulos para o Kageyama, bônus no próximo spike), Grit and Competitive ([Gritty Spirit] também para o Kenma Term-End), Long-standing Rivals (Attack Tempo até 10), Halloween (enfraquece quem recebe).',
      'Calculadora de potenciais: um jogador cujo círculo na aba foi preenchido à mão mantém essas peças como “agora”. Antes ele contava 0 e o ganho ficava grande demais.',
      'Bonds de coleção: um nível calculado a partir dos seus jogadores agora pode ser aumentado (logo depois de subir de rank ele costuma estar um nível abaixo).',
      'Celular: a barra sob a quadra fica em três fileiras organizadas; a engrenagem não fica mais sozinha numa linha, e “Simular” não é mais cortado.',
      'Os oito melhores times foram recalculados com o novo cálculo: no máximo 0,4 % de diferença, eles continuam.']},
  {v: '4.63.123', date: '11.11.2026',
    de: ['HFH-Bot 1.15, neuer Stand: Er sortiert „Manage Players“ für seinen Lauf nach Level und stellt danach wieder „Deploy“ ein, so erreicht er auch SR-Karten wie Watari mit den Pfeilen (vorher bis zu 14 Minuten Suche). Der Set-Filter im Inventar braucht 16 bis 21 statt bis zu 33 Sekunden, und im Inventar wird die letzte Ziffer eines Werts nicht mehr abgeschnitten.'],
    en: ['HFH-Bot 1.15, new build: it sorts “Manage Players” by level for its run and sets “Deploy” again afterwards, so the arrows reach SR cards like Watari too (before: up to 14 minutes of searching). The set filter in the inventory takes 16 to 21 instead of up to 33 seconds, and the last digit of a value in the inventory is no longer cut off.'],
    pt: ['HFH-Bot 1.15, nova versão: ordena “Manage Players” por nível durante a execução e depois volta para “Deploy”, assim as setas alcançam também cartas SR como Watari (antes: até 14 minutos de busca). O filtro de conjunto no inventário leva de 16 a 21 em vez de até 33 segundos, e o último dígito de um valor no inventário não é mais cortado.']},
  {v: '4.63.122', date: '11.11.2026',
    de: ['HFH-Bot 1.15 zum Herunterladen (Speichern → HFH-Bot): etwa doppelt so schnell (Bildschirmfoto und Texterkennung), Memories ohne Suche über die Laufschrift, Account-Scan mit Mindeststufe statt Seltenheit (alle Spieler ab einer Stufe, Schluss bei der ersten Karte darunter), die Memory jedes Spielers gleich beim Scan, Anzahl jeder Memory in der Scan-Datei, mehrere Lesefehler und Abbrüche behoben. Die Anleitung auf der Seite ist angepasst.'],
    en: ['HFH-Bot 1.15 to download (Save → HFH-Bot): about twice as fast (screenshot and text recognition), memories without searching the scrolling names, account scan with a minimum level instead of rarity (every player from a level on, stop at the first card below it), each player’s memory read during the scan, the count of every memory in the scan file, several read errors and stops fixed. The instructions on the page are updated.'],
    pt: ['HFH-Bot 1.15 para baixar (Salvar → HFH-Bot): cerca de duas vezes mais rápido (captura de tela e reconhecimento de texto), memórias sem procurar pelos nomes rolando, scan da conta com nível mínimo em vez de raridade (todos os jogadores a partir de um nível, para na primeira carta abaixo), a memória de cada jogador lida durante o scan, a quantidade de cada memória no arquivo de scan, vários erros de leitura e interrupções corrigidos. As instruções na página foram atualizadas.']},
  {v: '4.63.121', date: '11.11.2026',
    de: ['Speichern: Der HFH-Bot steht jetzt ganz oben, darunter „Export / Import“, danach wie bisher Account, Teams, Vorlagen, Besitzer-Daten und „Alles zurücksetzen“.'],
    en: ['Save: the HFH-Bot is now at the very top, “Export / import” below it, then as before account, teams, templates, owner data and “Reset everything”.'],
    pt: ['Salvar: o HFH-Bot agora fica no topo, “Exportar / importar” logo abaixo, e depois, como antes, conta, times, modelos, dados do dono e “Redefinir tudo”.']},
  {v: '4.63.120', date: '11.11.2026',
    de: ['Gegner bei Quick: Steht die Specialty des Gegners auf Quick, ist der Gegner jetzt automatisch Karasuno. Stehen bei dir selbst Karasuno-Spieler, ist es Inarizaki, damit nicht dieselben Spieler auf beiden Seiten stehen. Vorher war es der Trial-Gegner ohne Schule.'],
    en: ['Opponent for Quick: when the opponent’s specialty is Quick, the opponent is now Karasuno automatically. If you field Karasuno players yourself it is Inarizaki, so that the same players do not stand on both sides. Before, it was the trial opponent without a school.'],
    pt: ['Adversário em Quick: quando a especialidade do adversário é Quick, o adversário agora é a Karasuno automaticamente. Se você mesmo escalar jogadores da Karasuno, é a Inarizaki, para os mesmos jogadores não ficarem dos dois lados. Antes era o adversário de teste sem escola.']},
  {v: '4.63.119', date: '11.11.2026',
    de: ['Jede Schule des Club Contest als Gegner: In den Einstellungen im Match gibt es jetzt „Gegner“ mit den acht Schulen aus den Spieldateien (Karasuno, Aoba Johsai, Nekoma, Date Kogyo, Shiratorizawa, Fukurodani, Johzenji, Inarizaki). Gewählt werden der Name und, in 3D, die sechs Spieler der Schule aus ihrer stärksten CC-Aufstellung. So kannst du zum Beispiel Nekoma gegen ein Receive-Team stellen.',
      'Automatisch (wie bisher nach der Specialty des Gegners): Receive Aoba Johsai, Power Johzenji, neu Block Date Kogyo. Die Stärke des Gegners ändert sich durch die Schule nicht.'],
    en: ['Every school of the Club Contest as the opponent: the settings in the match now have “Opponent” with the eight schools from the game files (Karasuno, Aoba Johsai, Nekoma, Date Kogyo, Shiratorizawa, Fukurodani, Johzenji, Inarizaki). It sets the name and, in 3D, the school’s six players from its strongest CC line-up. So you can, for example, put Nekoma there as the Receive team.',
      'Automatic (as before, by the opponent’s specialty): Receive Aoba Johsai, Power Johzenji, new Block Date Kogyo. The school does not change how strong the opponent is.'],
    pt: ['Todas as escolas do Club Contest como adversário: as configurações na partida agora têm “Adversário” com as oito escolas dos arquivos do jogo (Karasuno, Aoba Johsai, Nekoma, Date Kogyo, Shiratorizawa, Fukurodani, Johzenji, Inarizaki). Isso define o nome e, em 3D, os seis jogadores da escola na formação mais forte dela no CC. Assim você pode, por exemplo, colocar a Nekoma como time de Receive.',
      'Automático (como antes, pela especialidade do adversário): Receive Aoba Johsai, Power Johzenji, novo Block Date Kogyo. A escola não muda a força do adversário.']},
  {v: '4.63.118', date: '11.11.2026',
    de: ['3D-Kamera, aus deiner Aufnahme „Kameratest“: Beim Aufschlag von Hand war das Bild manchmal nur braun. Die Kamera stand dann auf der Bühne hinter unserem Feldende und sah die Wand über der Bühnenöffnung von hinten. Sie bleibt jetzt über dem Hallenboden.',
      'Nach dem Punkt zeigte die Kamera mehr Wand als Feld. Weite Kameras auf einen Spieler stehen jetzt dort, wo die Spieldaten sie hinstellen; nur Nahaufnahmen rücken wegen der größeren Figuren weiter weg.',
      'Die Nahaufnahme des Aufschlägers steht weiter weg, sodass er etwa die halbe Bildhöhe füllt wie in der Aufnahme aus dem Spiel.'],
    en: ['3D camera, from your recording “Kameratest”: when serving by hand the picture was sometimes only brown. The camera then stood on the stage behind our end of the court and saw the wall above the stage opening from behind. It now stays over the hall floor.',
      'After the point the camera showed more wall than court. Wide cameras on a player now stand where the game data puts them; only close shots move further away because of the larger figures.',
      'The close shot of the server stands further away, so that he fills about half the picture’s height as in the recording from the game.'],
    pt: ['Câmera 3D, a partir da sua gravação “Kameratest”: no saque manual a imagem às vezes ficava só marrom. A câmera estava no palco atrás do nosso fundo de quadra e via por trás a parede acima da abertura do palco. Agora ela fica sobre o piso do ginásio.',
      'Depois do ponto a câmera mostrava mais parede do que quadra. As câmeras abertas em um jogador agora ficam onde os dados do jogo as colocam; só os closes se afastam por causa das figuras maiores.',
      'O close do sacador fica mais afastado, de modo que ele ocupa cerca de metade da altura da imagem, como na gravação do jogo.']},
  {v: '4.63.117', date: '11.11.2026',
    de: ['3D-Kamera mit einer Aufnahme aus dem Spiel abgeglichen (CC-Match gegen Aoba Johsai): Dort bleibt die Kamera in Ballwechseln voller Ultimates auf der weiten Hauptkamera. Das steht auch so in den Regeln der Spieldateien (die Nahaufnahmen beim Angriff gelten nur, solange kein Ultimate aktiv ist), ich hatte die Bedingung zu locker gelesen. Jetzt gilt: Sobald in einem Ballwechsel ein Ultimate fällt, gibt es keine Nahaufnahme beim Angriff mehr, und Ultimates selbst wechseln die Kamera nicht. Das Bild ist dadurch deutlich ruhiger.'],
    en: ['3D camera checked against a recording from the game (a CC match against Aoba Johsai): there the camera stays on the wide main camera through rallies full of Ultimates. The rules in the game files say the same (the close shots of an attack only apply while no Ultimate is active); I had read that condition too loosely. Now: once an Ultimate is used in a rally there are no more close shots of attacks, and Ultimates themselves do not change the camera. The picture is much calmer.'],
    pt: ['Câmera 3D comparada com uma gravação do jogo (partida de CC contra a Aoba Johsai): lá a câmera fica na câmera principal aberta durante ralis cheios de Ultimates. As regras dos arquivos do jogo dizem o mesmo (os closes do ataque só valem enquanto nenhum Ultimate está ativo); eu tinha lido essa condição de forma frouxa demais. Agora: depois que um Ultimate é usado num rali, não há mais closes de ataque, e os próprios Ultimates não trocam a câmera. A imagem fica bem mais calma.']},
  {v: '4.63.116', date: '11.11.2026',
    de: ['3D-Modus, Ballablauf zweiter Teil (Angriff und Block): Greift der Gegner an, springen unsere Blocker jetzt zusammen mit dem Angreifer und sind in der Luft, wenn er schlägt. Der Ball braucht vom Schlag zum Block 0,18 s statt 0,66 s. Der Angriff des Gegners wartet dafür auf deine Wahl der Blocker und läuft dann mit dem Block zusammen ab; bei „Choose Blocker“ und „Choose Spiker“ steht das Bild wie im Spiel.',
      'Aufschlag: Der Aufschläger geht erst an seinen Platz hinter der Linie, dann beginnen Aufschlag und Nahaufnahme. Vorher lief er während des Aufschlags dorthin, und die Nahaufnahme stand deshalb falsch (zu nah, Kopf und Beine abgeschnitten).',
      'Kamera: Bei unseren Ultimate-Angriffen kommt nicht mehr die sehr enge Kamera, vor der die Mitspieler im Bild standen, sondern die Kameras eines normalen Angriffs. Nahaufnahmen zielen etwas höher, damit der Kopf nicht unter der oberen Leiste liegt.'],
    en: ['3D mode, ball flow second part (attack and block): when the other side attacks, our blockers now jump together with the attacker and are in the air when he hits. The ball takes 0.18 s from the hit to the block instead of 0.66 s. For that, the other side’s attack waits for your choice of blockers and then runs together with the block; at “Choose Blocker” and “Choose Spiker” the picture stands still as in the game.',
      'Serve: the server first walks to his place behind the line, then the serve and its close-up begin. Before, he walked there during the serve, which put the close-up in the wrong place (too near, head and legs cut off).',
      'Camera: our Ultimate attacks no longer get the very tight camera that had the team-mates standing in front of it, but the cameras of a usual attack. Close shots aim a little higher, so the head is not under the top bar.'],
    pt: ['Modo 3D, percurso da bola, segunda parte (ataque e bloqueio): quando o adversário ataca, nossos bloqueadores agora saltam junto com o atacante e estão no ar quando ele bate. A bola leva 0,18 s do golpe ao bloqueio, em vez de 0,66 s. Para isso, o ataque do adversário espera a sua escolha dos bloqueadores e depois acontece junto com o bloqueio; em “Choose Blocker” e “Choose Spiker” a imagem fica parada, como no jogo.',
      'Saque: o sacador primeiro vai até o lugar dele atrás da linha, e só então começam o saque e o close. Antes ele andava até lá durante o saque, e por isso o close ficava no lugar errado (perto demais, cabeça e pernas cortadas).',
      'Câmera: nossos ataques com Ultimate não usam mais a câmera muito fechada, que ficava com os colegas na frente, e sim as câmeras de um ataque normal. Os closes miram um pouco mais alto, para a cabeça não ficar sob a barra de cima.']},
  {v: '4.63.115', date: '11.11.2026',
    de: ['3D-Modus, Ballablauf neu (erster Teil: Aufschlag, Annahme, Zuspiel): Der Ball fliegt jetzt in einem Zug vom letzten Ballkontakt zum nächsten Spieler und kommt genau in dem Moment an, in dem dessen Bewegung ihn trifft. Vorher flog er erst zu einem Punkt (z. B. dorthin, wo der Aufschlag landet) und machte dann an Ort und Stelle einen zweiten Bogen, während der Spieler noch in Grundstellung stand.',
      'Eine Uhr für alles: Ball, Bewegungen und Anzeigen laufen im 3D-Modus auf derselben Uhr. Sie steht still, während du entscheidest, und läuft in der Zeitlupe langsamer. Vorher konnten Ball und Ablauf auseinanderlaufen, vor allem mit Zeitlupe oder bei langsamem Bild.',
      'Aufschlag: Der Ball verlässt die Hand dort, wo der Aufschläger ihn trifft, und springt nicht mehr zurück. Ein Ass fliegt über das ganze Feld statt in 0,3 s zu Boden.',
      'Kamera: Nahaufnahmen auf einen Spieler stehen weiter weg, damit keine Köpfe mehr abgeschnitten werden.',
      'Noch alt: Angriff und Block (der Ball braucht vom Angreifer zum Block noch zu lange). Das ist der nächste Teil.'],
    en: ['3D mode, new ball flow (first part: serve, receive, set): the ball now flies in one go from the last contact to the next player and arrives exactly when his motion meets it. Before, it first flew to a spot (for example where the serve lands) and then made a second arc in place while the player was still standing in his ready stance.',
      'One clock for everything: in 3D mode the ball, the motions and the displays run on the same clock. It stands still while you decide and runs slower in slow motion. Before, ball and sequence could drift apart, above all with slow motion or a slow picture.',
      'Serve: the ball leaves the hand where the server hits it and no longer jumps back. An ace flies across the whole court instead of dropping in 0.3 s.',
      'Camera: close shots of a player stand further away, so heads are no longer cut off.',
      'Still old: attack and block (the ball still takes too long from the attacker to the block). That is the next part.'],
    pt: ['Modo 3D, novo percurso da bola (primeira parte: saque, recepção, levantamento): a bola agora voa de uma vez do último contato até o próximo jogador e chega exatamente quando o movimento dele a encontra. Antes ela voava primeiro até um ponto (por exemplo, onde o saque cai) e depois fazia um segundo arco no lugar, enquanto o jogador ainda estava parado.',
      'Um relógio para tudo: no modo 3D, bola, movimentos e indicadores usam o mesmo relógio. Ele para enquanto você decide e anda mais devagar na câmera lenta. Antes, bola e sequência podiam se separar, principalmente com câmera lenta ou imagem lenta.',
      'Saque: a bola sai da mão onde o sacador a acerta e não pula mais para trás. Um ace atravessa a quadra inteira em vez de cair em 0,3 s.',
      'Câmera: os closes de um jogador ficam mais afastados, para não cortar cabeças.',
      'Ainda antigo: ataque e bloqueio (a bola ainda demora do atacante até o bloqueio). É a próxima parte.']},
  {v: '4.63.114', date: '11.11.2026',
    de: ['Einstellungen im Match: Der 3D-Modus hat jetzt einen eigenen Knopf (An/Aus). Direkt darunter stehen die Dinge, die dazugehören: „Kamera wie im Spiel“ zum Abschalten der Kameraführung und die neuen 3D-Modelle. Ohne 3D sind sie ausgegraut.'],
    en: ['Settings in the match: the 3D mode now has a button of its own (On/Off). Right under it are the things that belong to it: “Camera like in the game” to switch the camera work off, and the new 3D models. Without 3D they are greyed out.'],
    pt: ['Configurações na partida: o modo 3D agora tem um botão próprio (Ligado/Desligado). Logo abaixo ficam as opções dele: “Câmera como no jogo”, para desligar a câmera do jogo, e os novos modelos 3D. Sem 3D elas ficam esmaecidas.']},
  {v: '4.63.113', date: '11.11.2026',
    de: ['Beste Teams: Das „?“ ist jetzt bei allen acht Reitern neu gerechnet, auch für JP · Receive, JP · Power, JP · Block und Global · Receive: Anteil am Score, bester Ersatz auf jedem Platz, Memories, kleinste Resonance und was jeder Skill bringt.'],
    en: ['Best teams: the "?" is now recalculated for all eight tabs, including JP · Receive, JP · Power, JP · Block and Global · Receive: share of the score, best replacement on every spot, memories, lowest resonance and what each skill gives.'],
    pt: ['Melhores times: o "?" agora está recalculado nas oito abas, também em JP · Receive, JP · Power, JP · Block e Global · Receive: parte da pontuação, melhor substituto em cada vaga, memórias, menor ressonância e quanto cada habilidade rende.']},
  {v: '4.63.112', date: '11.11.2026',
    de: ['Beste Teams: JP · Block mit Aone (Blazing Beach) auf der Bank (+1 %); Osamu wird nicht mehr für Kunimi ausgewechselt, Kunimi sitzt nur auf der Bank (sein R4 wirkt von dort, der Wechsel brachte nichts). Das „?“ für JP · Block folgt mit der nächsten Version.',
      'Das „?“ für Global · Power, Global · Quick und Global · Block ist neu geschrieben.'],
    en: ['Best teams: JP · Block with Aone (Blazing Beach) on the bench (+1 %); Osamu is no longer subbed out for Kunimi, Kunimi only sits on the bench (his R4 works from there, the sub gained nothing). The "?" for JP · Block follows with the next version.',
      'The "?" for Global · Power, Global · Quick and Global · Block is rewritten.'],
    pt: ['Melhores times: JP · Block com Aone (Blazing Beach) no banco (+1 %); Osamu não sai mais para Kunimi, Kunimi fica só no banco (o R4 dele vale de lá, a troca não rendia nada). O "?" de JP · Block vem na próxima versão.',
      'O "?" de Global · Power, Global · Quick e Global · Block foi reescrito.']},
  {v: '4.63.111', date: '11.11.2026',
    de: ['Beste Teams, zweiter Teil: Global · Block ist neu (+4 %): kein Aufschlag-Trick mehr, Quick 5 mit Hirugami, Tendo (Winter Break), Kageyama (Jazz) und Narita, Bank Sugawara (After-School) und Aone (Blazing Beach). Global · Quick: Hanamaki startet, Oikawa kommt nach Rallye 1, neue Memories (+1 %).',
      'Das „?“ für JP · Block ist neu geschrieben; für Global · Power, Global · Quick und Global · Block folgt es.'],
    en: ['Best teams, second part: Global · Block is new (+4 %): no serve trick any more, Quick 5 with Hirugami, Tendo (Winter Break), Kageyama (Jazz) and Narita, bench Sugawara (After-School) and Aone (Blazing Beach). Global · Quick: Hanamaki starts, Oikawa comes in after rally 1, new memories (+1 %).',
      'The "?" for JP · Block is rewritten; Global · Power, Global · Quick and Global · Block follow.'],
    pt: ['Melhores times, segunda parte: Global · Block é novo (+4 %): sem o truque do saque, Quick 5 com Hirugami, Tendo (Winter Break), Kageyama (Jazz) e Narita, banco com Sugawara (After-School) e Aone (Blazing Beach). Global · Quick: Hanamaki começa, Oikawa entra depois do rali 1, novas memórias (+1 %).',
      'O "?" de JP · Block foi reescrito; os de Global · Power, Global · Quick e Global · Block vêm depois.']},
  {v: '4.63.110', date: '11.11.2026',
    de: ['Aufstellung: neues Zahnrad in der Leiste unter dem Feld (links neben „Wechsel“). Es öffnet die „Match-Einstellungen“: ersten Punkt immer abgeben, wer den ersten Punkt macht, wer den Block immer anführt und wer immer spikt. Es sind dieselben Einstellungen wie unter „Wechsel“ → „Wechsel-Plan“ → „Angriff“; die Zahl am Zahnrad zeigt, wie viele davon gesetzt sind.'],
    en: ['Lineup: a new gear in the bar under the court (left of “Subs”). It opens the “Match settings”: always give the first point away, who scores the first point, who always leads the block and who always spikes. They are the same settings as under “Subs” → “Sub plan” → “Attack”; the number on the gear shows how many of them are set.'],
    pt: ['Escalação: nova engrenagem na barra abaixo da quadra (à esquerda de “Substituições”). Ela abre as “Configurações da partida”: sempre ceder o primeiro ponto, quem faz o primeiro ponto, quem sempre lidera o bloqueio e quem sempre ataca. São as mesmas configurações de “Substituições” → “Plano de substituições” → “Ataque”; o número na engrenagem mostra quantas estão definidas.']},
  {v: '4.63.109', date: '11.11.2026',
    de: ['3D-Modus: Kameraführung aus den Spieldateien. Die 44 Kameras des Spiels (Standort, Blickrichtung, Bildwinkel, Fahrzeiten) und die Regeln, wann welche kommt, stammen aus den Dateien: Nahaufnahme des Aufschlägers mit Fahrt, die Hauptkamera folgt dem Ball, eigene Einstellungen beim Angriff, beim Block, bei Ultimates und nach dem Punkt, beim Aufschlag von Hand die Kamera hinter dem Aufschläger. Dazu Zeitlupe und Wackeln bei harten Bällen mit den Werten des Spiels. Namensschilder und Zahlen wandern mit dem Bild. Abschaltbar unter Einstellungen → „Kamera wie im Spiel (3D)“.',
      'Nicht aus den Dateien, sondern nachgebaut oder ausgelost: wie das Spiel aus den Kameradaten den Standort rechnet, welches Ergebnis ein Schlag hatte (entscheidet an zwei Stellen zwischen zwei Kameras) und die Stärke des Wackelns. Skills mit eigener Zwischensequenz und die Regeln einzelner Stages fehlen.',
      'Behoben: Das Ultimate-Band kam bei jeder eigenen Aktion, nicht nur bei Ultimates. Dadurch spielte der 3D-Modus auch bei jedem Angriff die große Ultimate-Bewegung.'],
    en: ['3D mode: camera work from the game files. The game’s 44 cameras (position, direction, field of view, travel times) and the rules for when each one comes are taken from the files: a close-up of the server with a move, the main camera follows the ball, shots of their own for attacks, blocks, Ultimates and after the point, and the camera behind the server when you serve by hand. Plus slow motion and shake on hard balls with the game’s values. Name tags and numbers move with the picture. Can be switched off under Settings → “Camera like in the game (3D)”.',
      'Not from the files but rebuilt or drawn by lot: how the game works out the position from the camera data, which result a hit had (decides between two cameras in two places) and how strong the shake is. Skills with a cut scene of their own and the rules of single stages are missing.',
      'Fixed: the Ultimate band came with every action of your team, not only with Ultimates. Because of that the 3D mode also played the big Ultimate motion on every attack.'],
    pt: ['Modo 3D: câmera a partir dos arquivos do jogo. As 44 câmeras do jogo (posição, direção, ângulo, tempos de movimento) e as regras de quando cada uma entra vêm dos arquivos: close do sacador com movimento, a câmera principal segue a bola, tomadas próprias em ataques, bloqueios, Ultimates e depois do ponto, e a câmera atrás do sacador no saque manual. Mais câmera lenta e tremor nas bolas fortes com os valores do jogo. Nomes e números acompanham a imagem. Dá para desligar em Configurações → “Câmera como no jogo (3D)”.',
      'Não vem dos arquivos, foi reconstruído ou sorteado: como o jogo calcula a posição a partir dos dados da câmera, qual foi o resultado de um golpe (decide entre duas câmeras em dois pontos) e a força do tremor. Faltam skills com cena própria e as regras de stages específicos.',
      'Corrigido: a faixa de Ultimate aparecia em toda ação do seu time, não só em Ultimates. Por isso o modo 3D também tocava o movimento grande de Ultimate em todo ataque.']},
  {v: '4.63.108', date: '11.11.2026',
    de: ['Scan-Datei laden (mit Spielern und Inventar): Die Teams werden mit dem Scan abgeglichen. Ein Teil, das der Scan wiedergefunden hat, ist danach dasselbe Teil wie im Inventar. Ein Teil auf +12, das der Scan nirgends gefunden hat, gibt es im Account nicht und kommt aus dem Team; der HFH-Bot suchte solche Teile vergeblich. Teile unter +12 bleiben, weil der Scan sie nicht liest.'],
    en: ['Load scan file (with players and inventory): the teams are matched against the scan. A piece the scan found again is then the same piece as in the inventory. A piece on +12 that the scan found nowhere does not exist in the account and leaves the team; the HFH-Bot looked for such pieces in vain. Pieces below +12 stay, because the scan does not read them.'],
    pt: ['Carregar arquivo de scan (com jogadores e inventário): os times são comparados com o scan. Uma peça que o scan encontrou de novo passa a ser a mesma peça do inventário. Uma peça em +12 que o scan não encontrou em lugar nenhum não existe na conta e sai do time; o HFH-Bot procurava essas peças em vão. Peças abaixo de +12 ficam, porque o scan não as lê.']},
  {v: '4.63.107', date: '11.11.2026',
    de: ['Beste Teams neu gesucht (erster Teil, sechs von acht Reitern): nicht mehr nur einzelne Plätze getauscht, sondern Specialty-Stufe und Schulbonus gezielt durchprobiert, jeder andere Hauptangreifer getestet, freie Bankplätze mit Spielern gefüllt, die von der Bank helfen, Memories neu gewählt. JP · Quick: Receive 5 mit Daichi (School Flag), Kita und Lev, +12 %. JP · Block: Quick 5 mit Tendo und Hirugami ab Anpfiff, +6 %. Global · Power: neues Block-Team, +1 %. JP · Receive und Global · Receive: gleiche Spieler, neue Memories, +1 %. JP · Power bleibt. Global · Quick und Global · Block folgen.',
      'Memories: Bereits gesammelte Stapel von Daichi (SSR, Grit) und Futakuchi (After-School, Offense and Defense) wirken weiter, nachdem der Träger ausgewechselt wurde; neue kommen von der Bank keine dazu. Bokuto (UR): Die +2 Ballkontakte Awakening gelten, sobald der Träger einmal auf dem Feld stand, und bleiben nach seiner Auswechslung. Behoben: Bisher zählten sie auch, wenn der Träger nie auf dem Feld war.',
      'Das „?“ ist für JP · Quick neu geschrieben; bei JP · Block und Global · Power fehlt es, bis die Auswertung fertig ist.'],
    en: ['Best teams searched again (first part, six of eight tabs): not just single spots swapped, but specialty level and school bonus tried on purpose, every other main attacker tested, free bench spots filled with players who help from the bench, memories chosen again. JP · Quick: Receive 5 with Daichi (School Flag), Kita and Lev, +12 %. JP · Block: Quick 5 with Tendo and Hirugami from kick-off, +6 %. Global · Power: a new Block team, +1 %. JP · Receive and Global · Receive: same players, new memories, +1 %. JP · Power stays. Global · Quick and Global · Block follow.',
      'Memories: stacks already gained from Daichi (SSR, Grit) and Futakuchi (After-School, Offense and Defense) go on working after the wearer is subbed out; no new ones are gained from the bench. Bokuto (UR): the +2 touches of Awakening count once the wearer has been on the court and stay after he is subbed out. Fixed: they used to count even when the wearer never entered the court.',
      'The "?" is rewritten for JP · Quick; JP · Block and Global · Power have none until the analysis is done.'],
    pt: ['Melhores times buscados de novo (primeira parte, seis de oito abas): não só trocas de uma vaga, mas nível da especialidade e bônus de escola testados de propósito, todos os outros atacantes principais testados, vagas livres no banco preenchidas com jogadores que ajudam do banco, memórias escolhidas de novo. JP · Quick: Receive 5 com Daichi (School Flag), Kita e Lev, +12 %. JP · Block: Quick 5 com Tendo e Hirugami desde o início, +6 %. Global · Power: novo time de Block, +1 %. JP · Receive e Global · Receive: mesmos jogadores, novas memórias, +1 %. JP · Power fica igual. Global · Quick e Global · Block vêm depois.',
      'Memórias: os acúmulos já ganhos de Daichi (SSR, Grit) e Futakuchi (After-School, Offense and Defense) continuam valendo depois que o portador é substituído; do banco não entram novos. Bokuto (UR): os +2 toques de Awakening valem assim que o portador esteve em quadra e continuam depois da substituição. Corrigido: antes valiam mesmo se o portador nunca entrasse em quadra.',
      'O "?" foi reescrito para JP · Quick; JP · Block e Global · Power ficam sem ele até a análise terminar.']},
  {v: '4.63.106', date: '11.11.2026',
    de: ['Behoben: Mit 4.63.105 blieb die Seite beim Laden stehen, wenn in einem gespeicherten Team ein Potential-Teil bei zwei Spielern saß. Die Bereinigung läuft jetzt erst, wenn die Seite fertig geladen ist.'],
    en: ['Fixed: with 4.63.105 the page stopped while loading when a saved team had a potential piece on two players. The clean-up now runs once the page has loaded.'],
    pt: ['Corrigido: com a 4.63.105 a página parava ao carregar quando um time salvo tinha uma peça de potencial em dois jogadores. A limpeza agora só roda depois que a página carregou.']},
  {v: '4.63.105', date: '11.11.2026',
    de: ['AI Coach und „Alle 4 Specialties“: Kein Potential-Teil mehr bei zwei Spielern desselben Teams. Vorher kam ein eingewechselter Spieler mit den Teilen aus seinem Kader ins Team, auch wenn ein Mitspieler sie schon trug; der HFH-Bot kann so etwas nicht anziehen. Jetzt behält der erste Träger (Feld, Libero, Bank) das Teil, der andere bekommt beim nächsten Lauf ein freies. Teams, in denen ein Teil doppelt saß, werden beim Öffnen bereinigt.',
      'AI Coach, Memories: Er schlägt keine Memory mehr vor, die ein Mitspieler schon trägt, und bringt keinen Spieler mit einer schon getragenen Memory ins Team. Eine Scan-Datei des HFH-Bots (ab 1.12) sagt, wie oft du jede Memory hast; so oft darf sie in einem Team sitzen, sonst einmal.'],
    en: ['AI Coach and “All 4 specialties”: no potential piece on two players of the same team any more. Before, a player swapped in came with the pieces of his roster copy even when a teammate already wore them; the HFH-Bot cannot equip that. Now the first wearer (court, libero, bench) keeps the piece and the other gets a free one on the next run. Teams that had a piece twice are cleaned when opened.',
      'AI Coach, memories: it no longer suggests a memory a teammate already wears and brings no player into the team with a memory already worn. A scan file of the HFH-Bot (1.12 or later) says how many copies of each memory you own; a team may use that many, otherwise one.'],
    pt: ['AI Coach e “Todas as 4 especialidades”: nenhuma peça de potencial em dois jogadores do mesmo time. Antes, um jogador que entrava vinha com as peças da sua cópia do elenco, mesmo quando um colega já as usava; o HFH-Bot não consegue equipar isso. Agora o primeiro que usa (quadra, líbero, banco) fica com a peça e o outro recebe uma livre na próxima execução. Times com uma peça em dobro são corrigidos ao abrir.',
      'AI Coach, memórias: não sugere mais uma memória que um colega já usa e não traz um jogador com uma memória já usada. Um arquivo de scan do HFH-Bot (1.12 ou mais novo) diz quantas cópias de cada memória você tem; um time pode usar essa quantidade, senão uma.']},
  {v: '4.63.104', date: '11.11.2026',
    de: ['Alle Skill-Zahlen mit den Spieldateien verglichen: 828 Skills und Resonance-Skills von 157 Charakteren, jede Stufe. Eine Abweichung: Korai Hoshiumi (UR), Resonance IV. Im Spiel werden Awareness und Reflex beim Anpfiff beide auf 85 % ihrer Summe gesetzt, und ein kritisches [OMNI MOTION] stellt zusätzlich 10 Ausdauer wieder her. Die Seite gab bisher +10 % auf beide Werte und keine Ausdauer. Alle anderen Zahlen und alle Cooldowns stimmen.',
      'R-Karten: Die +4 % Grundwerte je Resonance-Stufe sind durch die Spieldateien bestätigt (stand als geschätzt da).'],
    en: ['All skill numbers compared with the game files: 828 skills and resonance skills of 157 characters, every level. One difference: Korai Hoshiumi (UR), Resonance IV. In the game Awareness and Reflex are both set to 85 % of their sum at the start of the match, and a critical [OMNI MOTION] also restores 10 Stamina. The page gave +10 % on both and no Stamina. All other numbers and all cooldowns match.',
      'R cards: the +4 % basic stats per resonance level are confirmed by the game files (it was marked as an estimate).'],
    pt: ['Todos os números de skills comparados com os arquivos do jogo: 828 skills e skills de ressonância de 157 personagens, em cada nível. Uma diferença: Korai Hoshiumi (UR), Ressonância IV. No jogo, Awareness e Reflex passam ambos a 85 % da soma deles no início da partida, e um [OMNI MOTION] crítico também recupera 10 de Stamina. A página dava +10 % nos dois e nenhuma Stamina. Todos os outros números e todos os cooldowns conferem.',
      'Cartas R: os +4 % de atributos básicos por nível de ressonância estão confirmados pelos arquivos do jogo (estava como estimativa).']},
  {v: '4.63.103', date: '11.11.2026',
    de: ['Player Rating war zu hoch: Die Seite hat den Stat Buff der Cheer-Sammlung in die Werte und das Rating jedes Spielers eingerechnet. Im Spiel steht er dort nicht, die Cheers sind eine eigene Zeile im Team-Rating. Dadurch zählten sie im Team-Rating doppelt. Jetzt wie im Spiel. Geprüft an einem Spieler: Spiel 31.621, Seite 31.612 (vorher 32.943). Im Match zählt der Stat Buff der Cheers weiter mit.'],
    en: ['Player Rating was too high: the page counted the Stat Buff of the cheer collection into every player’s stats and rating. In the game it is not there; the cheers are their own line in the Team Rating. So they counted twice in the Team Rating. Now as in the game. Checked on one player: game 31,621, page 31,612 (before 32,943). In the match the cheers’ Stat Buff still counts.'],
    pt: ['O Player Rating estava alto demais: a página somava o Stat Buff da coleção de cheers aos atributos e ao rating de cada jogador. No jogo ele não está ali; os cheers são uma linha própria no Team Rating. Por isso contavam em dobro no Team Rating. Agora como no jogo. Conferido em um jogador: jogo 31.621, página 31.612 (antes 32.943). Na partida o Stat Buff dos cheers continua valendo.']},
  {v: '4.63.102', date: '11.11.2026',
    de: ['Memory-Level: Beim Spieler gibt es jetzt neben dem Tier (I bis V, der Effekt) auch das Level der Memory (1 bis 80). Es bestimmt ihre Grundwerte wie im Spiel: auf Lv. 60 sind es 65 % der Werte von Lv. 80, auf Lv. 40 noch 38 %. Bisher rechnete die Seite immer mit Lv. 80. Das alte Feld „Memory-Level“ heißt jetzt „Memory-Tier“.',
      'Training in Schritten: Ist Skill 3 gesperrt, kannst du beim Spieler eintragen, wie viele der sechs Trainingsschritte schon gemacht sind (0 bis 6); sie zählen in der Reihenfolge des Spiels. Mit freiem Skill 3 zählen weiter alle sechs.',
      'R-Karten haben wie im Spiel einen Skill 3, der Training braucht: Er lässt sich jetzt auf „gesperrt“ stellen, neue R-Karten starten gesperrt, und R-Karten bekommen ihr Training (+158 je festem Schritt). R-Karten, bei denen Skill 3 schon eine Stufe hatte, zählen als fertig trainiert; stell Skill 3 auf „gesperrt“, wenn das im Spiel nicht stimmt.'],
    en: ['Memory level: next to the tier (I to V, the effect) a player’s memory now also has its level (1 to 80). It sets the base stats as in the game: Lv. 60 gives 65 % of the Lv. 80 values, Lv. 40 gives 38 %. Before, the page always used Lv. 80. The old field “Memory level” is now “Memory tier”.',
      'Training in steps: while skill 3 is locked you can enter on the player how many of the six training steps are done (0 to 6); they count in the game’s order. With skill 3 unlocked all six still count.',
      'R cards have a skill 3 that needs training, as in the game: it can now be set to “locked”, new R cards start locked, and R cards get their training (+158 per flat step). R cards whose skill 3 already had a level count as fully trained; set skill 3 to “locked” if that is not so in the game.'],
    pt: ['Nível da memory: além do tier (I a V, o efeito), a memory do jogador agora também tem nível (1 a 80). Ele define os atributos base como no jogo: no Lv. 60 são 65 % dos valores do Lv. 80, no Lv. 40 são 38 %. Antes a página sempre usava Lv. 80. O campo antigo “Nível da memory” agora se chama “Tier da memory”.',
      'Treino em passos: com o skill 3 bloqueado você pode informar no jogador quantos dos seis passos de treino já foram feitos (0 a 6); eles contam na ordem do jogo. Com o skill 3 liberado os seis continuam contando.',
      'Cartas R têm um skill 3 que precisa de treino, como no jogo: agora ele pode ficar “bloqueado”, novas cartas R começam bloqueadas, e cartas R recebem seu treino (+158 por passo fixo). Cartas R cujo skill 3 já tinha nível contam como totalmente treinadas; coloque o skill 3 em “bloqueado” se não for assim no jogo.']},
  {v: '4.63.101', date: '11.11.2026',
    de: ['Neu: Player Gallery. Die Belohnungsstufen der Player Gallery geben im Spiel jedem Spieler feste Grundwerte nach Position; die Seite kannte diese Quelle bisher nicht. Unter Regeln steht jetzt „Player Gallery: Collection Value“. Standard ist 10000 (alles gesammelt: +130 Serve, +140 Quick, +150 Power, +160 Set, +180 Receive, +190 Block, +110 Save; Libero +360 Set, +390 Receive, +310 Save). Trag dort die Zahl aus „Gallery Rewards“ im Spiel ein. Mit Training und Gallery trifft die Seite die Stats Info eines geprüften Spielers bei allen sieben Grundwerten auf 1 Punkt genau.'],
    en: ['New: Player Gallery. In the game the reward steps of the Player Gallery give every player flat basic stats by position; the page did not know this source. Rules now has “Player Gallery: Collection Value”. The default is 10000 (everything collected: +130 Serve, +140 Quick, +150 Power, +160 Set, +180 Receive, +190 Block, +110 Save; libero +360 Set, +390 Receive, +310 Save). Enter the number from “Gallery Rewards” in the game there. With training and gallery the page meets the Stats Info of a checked player on all seven basic stats within 1 point.'],
    pt: ['Novo: Player Gallery. No jogo, os níveis de recompensa da Player Gallery dão a cada jogador atributos básicos fixos por posição; a página não conhecia essa fonte. Em Regras há agora “Player Gallery: Collection Value”. O padrão é 10000 (tudo coletado: +130 Serve, +140 Quick, +150 Power, +160 Set, +180 Receive, +190 Block, +110 Save; líbero +360 Set, +390 Receive, +310 Save). Digite ali o número de “Gallery Rewards” do jogo. Com treino e gallery a página acerta o Stats Info de um jogador conferido nos sete atributos básicos com 1 ponto de diferença.']},
  {v: '4.63.100', date: '11.11.2026',
    de: ['Training wie im Spiel: Jede Karte ab SR bekommt jetzt ihre eigenen Trainingswerte aus den Spieldateien, sobald Skill 3 freigeschaltet ist: meist vier feste Boni (SP 280, UR 250, SSR 220, SR 186) und zweimal +6,5 % auf je einen Grundwert, bei einigen Karten statt eines festen Bonus +5 % auf einen Bonuswert. Beispiel Korai (Winter Sports): Receive, Power, Block und Serve je +280, Serve und Power je +6,5 %. Bisher gab es nur für SP-Karten pauschal +4,4 % auf alle Grundwerte. Geprüft an der Stats Info im Spiel. Ist Skill 3 noch gesperrt, zählt kein Training (der Trainingsstand ist dann unbekannt). Karten, die in den Spieldateien fehlen, behalten die alte Schätzung.'],
    en: ['Training as in the game: every card from SR up now gets its own training values from the game files once skill 3 is unlocked: mostly four flat bonuses (SP 280, UR 250, SSR 220, SR 186) and twice +6.5 % on one basic stat each, for some cards +5 % on a bonus stat instead of one flat bonus. Example Korai (Winter Sports): Receive, Power, Block and Serve +280 each, Serve and Power +6.5 % each. Before, only SP cards got a flat +4.4 % on every basic stat. Checked against Stats Info in the game. While skill 3 is locked no training counts (the training level is unknown then). Cards missing in the game files keep the old estimate.'],
    pt: ['Treino como no jogo: toda carta a partir de SR agora recebe seus próprios valores de treino dos arquivos do jogo assim que o skill 3 estiver liberado: em geral quatro bônus fixos (SP 280, UR 250, SSR 220, SR 186) e duas vezes +6,5 % em um atributo básico cada, em algumas cartas +5 % em um atributo bônus no lugar de um bônus fixo. Exemplo Korai (Winter Sports): Receive, Power, Block e Serve +280 cada, Serve e Power +6,5 % cada. Antes, só cartas SP recebiam +4,4 % fixos em todos os atributos básicos. Conferido com o Stats Info do jogo. Com o skill 3 bloqueado nenhum treino conta (o nível de treino é desconhecido). Cartas ausentes nos arquivos do jogo mantêm a estimativa antiga.']},
  {v: '4.63.99', date: '11.11.2026',
    de: ['AI Coach, Upgrade „Teile auf +12“: Neue Nebenwerte kommen jetzt mit den Chancen aus den Spieldateien. Ein Grundwert (fest oder in %) kommt doppelt so oft wie ein Bonuswert (Awareness, Strength, Reflex, Spirit, ATK und DEF Technique): 5,9 % gegen 2,9 % beim ersten Wurf. Bisher galten alle 20 Nebenwerte als gleich wahrscheinlich, der erwartete Gewinn durch Bonuswerte war dadurch zu hoch.'],
    en: ['AI Coach, upgrade “pieces to +12”: new substats now come with the odds from the game files. A basic stat (flat or %) comes twice as often as a bonus stat (Awareness, Strength, Reflex, Spirit, ATK and DEF Technique): 5.9 % against 2.9 % on the first roll. Before, all 20 substats counted as equally likely, so the expected gain from bonus stats was too high.'],
    pt: ['AI Coach, upgrade “peças para +12”: os novos atributos secundários agora vêm com as chances dos arquivos do jogo. Um atributo básico (fixo ou em %) vem duas vezes mais que um atributo bônus (Awareness, Strength, Reflex, Spirit, ATK e DEF Technique): 5,9 % contra 2,9 % na primeira rolagem. Antes, os 20 atributos secundários contavam como igualmente prováveis, e o ganho esperado com atributos bônus ficava alto demais.']},
  {v: '4.63.98', date: '10.11.2026',
    de: ['Club Contest: Vorzeitiges Ende wie im Spiel. Liegt der Gegner 3 Punkte vorne, endet das Match sofort und der Score bis dahin zählt (Wert aus den Spieldateien; einstellbar unter Regeln → Match, 0 = aus). Die übrigen Werte aus den Spieldateien – +100 pro eigenem Punkt, 5 Minuten, Konter-Bonus 15/20/25 % auf alle Aktionen – stimmten schon.'],
    en: ['Club Contest: early end as in the game. If the opponent leads by 3 points, the match ends at once and the score so far counts (value from the game files; adjustable under Rules → Match, 0 = off). The other values from the game files – +100 per own point, 5 minutes, counter bonus 15/20/25 % on all actions – were already right.'],
    pt: ['Club Contest: fim antecipado como no jogo. Se o adversário abrir 3 pontos de vantagem, a partida termina na hora e vale a pontuação até ali (valor dos arquivos do jogo; ajustável em Regras → Partida, 0 = desligado). Os outros valores dos arquivos do jogo – +100 por ponto próprio, 5 minutos, bônus de counter 15/20/25 % em todas as ações – já estavam certos.']},
  {v: '4.63.97', date: '10.11.2026',
    de: ['Coach Ukai: Die Auswahl „Ukai-Bonus auf“ im Coach-Fenster bricht jetzt um. Vorher schoben die Bilder der 6 Starter das ganze Fenster nach rechts, Grundwerte und Texte waren abgeschnitten. Wähle dort den Spieler auf dem Feld, der beim Anpfiff −2 Ult-Cooldown bekommt, oder „Zufälliger Starter“ (Bank und Libero stehen nicht zur Wahl).'],
    en: ['Coach Ukai: the "Ukai bonus on" picker in the coach window now wraps. Before, the pictures of the 6 starters pushed the whole window to the right and cut off the basic stats and texts. Pick the player on court who gets −2 Ult cooldown at kick-off there, or "Random starter" (bench and libero are not offered).'],
    pt: ['Coach Ukai: a escolha "Bônus do Ukai em" na janela do coach agora quebra a linha. Antes, as imagens dos 6 titulares empurravam a janela inteira para a direita e cortavam os atributos básicos e os textos. Escolha ali o jogador em quadra que recebe −2 de recarga do Ult no início, ou "Titular aleatório" (banco e líbero não aparecem).']},
  {v: '4.63.96', date: '10.11.2026',
    de: ['Rating nach der genauen Spielformel aus den Spieldateien: Bonuswerte, Skill-Stufen, Resonance, Memory-Effekt, 4er-Set und Trainings-Skill werden jetzt wie im Spiel nach Seltenheit, Sternen und Level gerechnet, nicht mehr nur für Lv80-Spieler geschätzt. Neu bzw. korrigiert: S2 zählt wie S1, das 4er-Set bei SR/R/N (vorher zu hoch), Awareness EnH. gibt beim 4er-Set kein Rating, der Trainings-Skill gibt 50–300, und der Angriffswert im Rating ist Power oder Quick je nach Spieler (nicht mehr der größere). Stimmt mit deinen Messungen überein (z. B. Memory SSR 279 statt gemessen 281, 4er-Set SP 310,5 statt 311). Gilt auch im Potential-Rechner.'],
    en: ['Rating by the exact game formula from the game files: bonus stats, skill levels, resonance, memory effect, 4-set and training skill are now worked out by rarity, stars and level like in the game, no longer only estimated for Lv80 players. New or fixed: S2 counts like S1, the 4-set on SR/R/N (too high before), Awareness EnH. gives no rating as a 4-set, the training skill gives 50–300, and the attack stat of the rating is Power or Quick by player (no longer the higher one). Matches your measurements (e.g. memory SSR 279 vs. 281 measured, 4-set SP 310.5 vs. 311). Also in the potential calculator.'],
    pt: ['Rating pela fórmula exata dos arquivos do jogo: atributos bônus, níveis de habilidade, Resonance, efeito da Memory, set de 4 e habilidade de treino agora são calculados por raridade, estrelas e nível como no jogo, não mais só estimados para jogadores Lv80. Novo ou corrigido: S2 conta como S1, o set de 4 em SR/R/N (antes alto demais), Awareness EnH. não dá rating como set de 4, a habilidade de treino dá 50–300, e o atributo de ataque do rating é Power ou Quick conforme o jogador (não mais o maior). Bate com as tuas medições (ex.: Memory SSR 279 vs. 281 medido, set de 4 SP 310,5 vs. 311). Vale também na calculadora de Potential.']},
  {v: '4.63.95', date: '10.11.2026',
    de: ['Ausdauer: Ein Zuspiel mit normalem Skill kostet den Zuspieler jetzt insgesamt 2 statt 3 (die 1 für den Ballkontakt plus 1 für den Skill). So in deinem Block-Video (Koganegawas Short Set „Stamina −2“), in deinem Video vom 01.11.2026 und laut Spieldateien (jeder normale Skill kostet 1 extra). Ultimates bleiben bei 7, Sugawaras Confirmed Signal bei 22 (Ult 7 + 15 laut Skilltext), wie im Stamina-Video. Gespeicherte Regeln mit dem alten Wert 3 bekommen die 2.'],
    en: ['Stamina: a set with a normal skill now costs the setter 2 in total instead of 3 (the 1 of the ball contact plus 1 for the skill). So in your block video (Koganegawa’s Short Set “Stamina −2”), in your video of 01.11.2026 and by the game files (every normal skill costs 1 extra). Ultimates stay at 7, Sugawara’s Confirmed Signal at 22 (Ult 7 + 15 by the skill text), as in the stamina video. Saved rules with the old value 3 get the 2.'],
    pt: ['Stamina: um levantamento com habilidade normal agora custa ao levantador 2 no total em vez de 3 (o 1 do toque na bola mais 1 pela habilidade). Assim no teu vídeo de bloqueio (Short Set de Koganegawa “Stamina −2”), no teu vídeo de 01.11.2026 e nos arquivos do jogo (cada habilidade normal custa 1 a mais). Ultimates continuam em 7, o Confirmed Signal de Sugawara em 22 (Ult 7 + 15 pelo texto da habilidade), como no vídeo de stamina. Regras salvas com o valor antigo 3 recebem o 2.']},
  {v: '4.63.94', date: '10.11.2026',
    de: ['Neue Sprache: Português (Brasilien). Im Sprachmenü unter Français. Die ganze Oberfläche ist übersetzt; Namen von Charakteren, Skills, Memories und Cheers, die Werte-Namen und die Tags des Spiels bleiben wie in der Global-Version (Englisch). Die Versionsliste bleibt auf Englisch.'],
    en: ['New language: Português (Brazil), in the language menu under Français. The whole interface is translated; names of characters, skills, memories and cheers, the stat names and the game’s tags stay as in the Global version (English). The list of versions stays in English.'],
    pt: ['Novo idioma: Português (Brasil), no menu de idiomas abaixo de Français. A interface inteira está traduzida; nomes de personagens, habilidades, memories e cheers, os nomes dos atributos e as tags do jogo ficam como na versão Global (inglês). A lista de versões fica em inglês.']},
  {v: '4.63.93', date: '10.11.2026',
    de: ['Beste Teams mit allen Cheers auf Maximum: Dort sind jetzt immer alle 27 Cheers gesammelt, alle mit 6 Sternen, und drei goldene eingesetzt (Kiyoko Shimizu (Sportswear), Shiratorizawa und Date Kogyo Cheer Squad). Bisher hatte „Beste Teams“ in vielen Browsern gar keine Cheers, die Simulation lief dann ohne Cheer-Werte. Die Cheers werden bei jedem Start neu gesetzt. Außerdem zeigt die Leiste unter dem Feld „Cheer“ jetzt auch im einfachen Modus, sobald Cheers eingesetzt sind.'],
    en: ['Best teams with all cheers at maximum: there all 27 cheers are now always collected, all at 6 stars, with three gold ones deployed (Kiyoko Shimizu (Sportswear), Shiratorizawa and Date Kogyo Cheer Squad). Until now “Best teams” had no cheers at all in many browsers, so the simulation ran without cheer values. The cheers are set again on every start. The bar under the court now also shows “Cheer” in the simple mode as soon as cheers are deployed.']},
  {v: '4.63.92', date: '10.11.2026',
    de: ['Erschöpfung wie im Spiel: Fatigue (−20 %) ab 24 Ausdauer statt unter 30, Exhausted (−50 %) ab 6 statt unter 10 (20 % bzw. 5 % laut Spieldateien), und beides bleibt bis zum Matchende, auch wenn der Spieler wieder geheilt wird (deine Block-Videos: Kuroo behielt das rote Symbol bei 29–32). Neue Regel „Erschöpfung bleibt bis Matchende“. Gespeicherte Regeln mit den alten Standardwerten bekommen die neuen.'],
    en: ['Fatigue like in the game: Fatigue (−20 %) from 24 stamina instead of below 30, Exhausted (−50 %) from 6 instead of below 10 (20 % and 5 % by the game files), and both stay until the end of the match even when the player is healed again (your block videos: Kuroo kept the red icon at 29–32). New rule “Fatigue stays until the end of the match”. Saved rules with the old defaults get the new ones.']},
  {v: '4.63.91', date: '10.11.2026',
    de: ['Ausdauer wie im Spiel: Auch der Spieler am Ball verliert bei einer Aktion ohne Skill 1 Ausdauer, wie alle anderen auf dem Feld (bisher 0). Jede Aktion beider Teams kostet also jeden Spieler auf dem Feld 1; Skills kosten den Spieler am Ball mehr (Spike oder Block mit Skill insgesamt 2, echte Ult 7). Geprüft Bild für Bild an deinem Stamina-Video und an den Spieldateien. Gespeicherte Regeln mit dem alten Wert 0 bekommen die 1.'],
    en: ['Stamina like in the game: the player at the ball now also loses 1 stamina on an action without a skill, like everyone else on court (was 0). So every action of either team costs every player on court 1; skills cost the player at the ball more (spike or block with a skill 2 in total, a real Ult 7). Checked frame by frame in your stamina video and in the game files. Saved rules with the old value 0 get the 1.']},
  {v: '4.63.90', date: '10.11.2026',
    de: ['HFH-Bot 1.9: zieht jetzt auch die Memories an, die hier auf deinen Spielern liegen (nach den Potentials). In der Memory-Auswahl erkennt er, welche Kopien schon jemand trägt, und nimmt zuerst eine freie; sollen zwei Spieler dieselbe tragen, bekommen beide eine, wenn du sie zweimal hast. Die Kontrolle nach „Equip“ wartet jetzt die Animation ab und bricht nicht mehr ab, obwohl das Teil richtig sitzt. Stoppt der Potential-Teil doch, steht das ehrlich im Ergebnis. Anleitung im Bot-Kasten angepasst.'],
    en: ['HFH-Bot 1.9: now also equips the memories your players have here (after the potentials). In the memory selection it sees which copies someone already wears and takes a free one first; if two players should wear the same one, both get one when you own it twice. The check after “Equip” now waits for the animation and no longer stops although the piece sits right. If the potential part does stop, the result says so. Bot box instructions updated.']},
  {v: '4.63.89', date: '09.11.2026',
    de: ['Sammlungs-Bonds wie im Spiel: Ihre Stufe kommt jetzt von selbst aus deinen Spielern, wie die Resonance. Ein Bond zählt, wenn dir alle Mitglieder gehören, und seine Stufe ist der niedrigste Rang (Sterne) unter ihnen (2 Sterne Lv 1 bis 6 Sterne Lv 5). Die Sterne liest der HFH-Bot beim Spieler-Scan; ohne sie schätzt die Seite sie aus dem Level. Gilt in „Mein Account“.'],
    en: ['Collection bonds like in the game: their level now comes from your players by itself, like the resonance. A bond counts when you own all its members, and its level is the lowest rank (stars) among them (2 stars Lv 1 to 6 stars Lv 5). The HFH-Bot reads the stars in the player scan; without them the page estimates them from the level. Applies in “My account”.']},
  {v: '4.63.88', date: '08.11.2026',
    de: ['HFH-Bot-Anleitung: Hinweis, dass man den kopierten Text nirgends einfügen muss; der Bot liest ihn selbst aus der Zwischenablage.'],
    en: ['HFH-Bot guide: note that you don’t paste the copied text anywhere; the bot reads it from the clipboard by itself.']},
  {v: '4.63.87', date: '08.11.2026',
    de: ["AI Coach, Aufwand: Jede Stufe zeigt ihre Laufzeit, im Dropdown und darunter für einen Lauf und für „Alle 4 Specialties“ (Niedrig ca. 1 Min., Mittel 2–3 Min., Hoch ca. 15 Min., Extra hoch 45–60 Min., Maximal 1–5 Std. pro Lauf)."],
    en: ["AI Coach, effort: every level shows its run time, in the dropdown and below it for one run and for “All 4 specialties” (Low about 1 min, Medium 2–3 min, High about 15 min, Extra high 45–60 min, Maximum 1–5 h per run)."]},
  {v: '4.63.86', date: '08.11.2026',
    de: ["AI Coach: Neues Dropdown „Aufwand“ unter dem Start-Knopf: Niedrig (nur einzelne Änderungen wie früher), Mittel (empfohlen, Standard: dazu die besten 20 Änderungen paarweise, auch die knapp bei null, so findet er zwei, die nur zusammen helfen), Hoch (Paare aus den besten 60, jede Änderung mit 30 Matches), Extra hoch (Paare aus den besten 120, bis zu 6 Täusche im Lineup, Kombination aus den besten 30) und Maximal (Paare aus allen Änderungen, viele Stunden). Gilt auch für „Alle 4 Specialties“."],
    en: ["AI Coach: new dropdown “Effort” under the start button: Low (single changes only, as before), Medium (recommended, standard: plus the best 20 changes in pairs, also those near zero, so it finds two that only help together), High (pairs from the best 60, every change with 30 matches), Extra high (pairs from the best 120, up to 6 swaps in the lineup, combination from the best 30) and Maximum (pairs from all changes, many hours). Also for “All 4 specialties”."]},
  {v: '4.63.85', date: '08.11.2026',
    de: ["AI Coach: Spielertausch auch über Positionen hinweg. Ein Starter auf dem Feld (nicht der Libero) kann jetzt auch durch einen Spieler einer anderen Position ersetzt werden, wenn beide dieselbe Schule oder einen Specialty-Tag teilen (z. B. Onagawa (OP) für Kamasaki (MB), beide Date Kogyo mit Block-Tag). Der Neue wird dabei mit seiner Memory und mit den zwei besten Memories seiner Position aus deinem Inventar probiert (z. B. Daichis OP-Memory). Außerdem darf eine Memory im selben Team mehrfach getragen werden, wie im Spiel."],
    en: ["AI Coach: player swaps across positions. A starter on the court (not the libero) can now also be replaced by a player of another position when both share the school or a specialty tag (e.g. Onagawa (OP) for Kamasaki (MB), both Date Kogyo with the Block tag). The newcomer is tried with his memory and with the two best memories of his position from your inventory (e.g. Daichi's OP memory). Also, a memory may be worn several times in the same team, like in the game."]},
  {v: '4.63.84', date: '08.11.2026',
    de: ["„Alle 4 Specialties“ sagt jetzt, was er gemacht hat und warum: Unter jedem Tab steht der Score vom Start-Team bis zum Ende und ein Dropdown mit jedem Schritt (Spieler-Tausch für den Specialty-Tag oder den Schulbonus, jeder übernommene Vorschlag des AI Coach mit Kategorie und Gewinn in %). Ein zweites Dropdown zeigt die andere Variante zum Vergleich. Die Liste bleibt nach dem Neuladen."],
    en: ["“All 4 specialties” now says what it did and why: under every tab the score from the start team to the end, and a dropdown with every step (player swap for the specialty tag or the school bonus, every taken AI Coach suggestion with category and gain in %). A second dropdown shows the other variant for comparison. The list stays after a reload."]},
  {v: '4.63.83', date: '08.11.2026',
    de: ["„Tab für den Bot kopieren“ gibt jetzt den ganzen Tab (alle Spieler mit ihren Teilen). Der Bot prüft selbst jeden Platz und baut nur um, was anders ist; so speicherst du jeden Specialty-Tab einmal im Bot („n“) und wählst jede Woche nur noch seine Nummer."],
    en: ["“Copy tab for the bot” now gives the whole tab (every player with his pieces). The bot checks every slot itself and only changes what is different; so you save every specialty tab once in the bot (“n”) and every week just pick its number."]},
  {v: '4.63.82', date: '08.11.2026',
    de: ["Potentials je Tab und der HFH-Bot: Das Inventar merkt sich weiter, wer welches Teil im Spiel trägt (Scan oder zuletzt an den Bot gegeben). Die Tabs sind nur Pläne und ändern das nicht. Neu: „Tab für den Bot kopieren“ gibt dem Bot nur die Spieler des offenen Tabs, deren Teile anders sind als im Spiel, mit „from“, wenn ein anderer das Teil gerade trägt. Danach zählt der Tab als angezogen. Der Potential-Rechner geht mit dem Haken auch nach dem Stand im Spiel."],
    en: ["Potentials per tab and the HFH-Bot: the inventory still knows who wears which piece in the game (scan or last given to the bot). The tabs are only plans and do not change that. New: “Copy tab for the bot” gives the bot only the players of the open tab whose pieces differ from the game, with “from” when another player wears the piece now. After that the tab counts as equipped. With the box on, the potential calculator also goes by the state in the game."]},
  {v: '4.63.81', date: '08.11.2026',
    de: ["Potentials und Memories je Tab (Standard): Jeder Tab behält seine eigenen. Ein Teil darf in verschiedenen Tabs bei verschiedenen Spielern sein, im selben Team nur einmal. Der AI Coach (auch „Alle 4 Specialties“) nutzt so in jedem Tab dein ganzes Inventar und zeigt, wie stark dein Team in jeder Woche sein kann. Level, Skills und Resonance bleiben in allen Tabs gleich. Ausschalten mit dem Haken neben „Alle 4 Specialties“, dann wie im Spiel."],
    en: ["Potentials and memories per tab (standard): every tab keeps its own. A piece may be worn by different players in different tabs, only once in the same team. The AI Coach (also “All 4 specialties”) thus uses your whole inventory in every tab and shows how strong your team can be in every week. Level, skills and resonance stay the same in all tabs. Switch it off with the box next to “All 4 specialties” to get the game's behaviour."]},
  {v: '4.63.80', date: '08.11.2026',
    de: ["Beste Teams, JP · Power: neues Team mit Block 4 beim Anpfiff (Hirugami, Tendo (Winter Break), Lev (Term-End), Sugawara (After-School)). Es kontert Power (+15 %), Oikawa kommt nach Rallye 2. 514,5 statt 448,8 Mio. (+14,6 %).", "Beste Teams, JP · Block: neues Team mit Quick 5 beim Anpfiff (Hirugami, Washio, Lev, Kamasaki, Atsumu (Winter Break)). Es kontert Block (+20 %), Bokutos Helfer kommen nach Rallye 1–3. 501,4 statt 448,8 Mio. (+11,7 %). Beide mit neuer Erklärung (?)."],
    en: ["Best teams, JP · Power: new team with Block 4 at kick-off (Hirugami, Tendo (Winter Break), Lev (Term-End), Sugawara (After-School)). It counters Power (+15 %); Oikawa comes in after rally 2. 514.5 instead of 448.8 M (+14.6 %).", "Best teams, JP · Block: new team with Quick 5 at kick-off (Hirugami, Washio, Lev, Kamasaki, Atsumu (Winter Break)). It counters Block (+20 %); Bokuto's helpers come in after rallies 1–3. 501.4 instead of 448.8 M (+11.7 %). Both with a new explanation (?)."]},
  {v: '4.63.79', date: '08.11.2026',
    de: ["AI Coach: Er probiert jetzt auch die Auswechslungseinstellungen: Aufschlag-Voreinstellung aus oder jedes Paar derselben Position (Startspieler und Bank) und Auto-Wechsel an/aus. Vorher blieben sie, wie sie im Team standen; mit „Alle 4 Specialties“ bekamen leere Tabs so z. B. Aone als Aufschläger aus dem Start-Team mit."],
    en: ["AI Coach: it now also tries the substitution settings: server pre-setting off or any pair of the same position (starter and bench), and auto switch on/off. Before, they stayed as they were in the team; with “All 4 specialties”, empty tabs therefore got e.g. Aone as server from the start team."]},
  {v: '4.63.78', date: '08.11.2026',
    de: ["AI Coach, „Alle 4 Specialties“: Die Tab-Namen sind jetzt die eigene Lineup Specialty. Jeder Tab (Receive, Power Attack, Quick Attack, Block) bekommt ein Team mit genau dieser Specialty – fehlende Tags holt der Coach zuerst aus deinem Inventar – und wird gegen den Gegner verbessert, den sie kontert. Dazu probiert er Schulboni (4 Starter einer Schule). Die Specialty bleibt im Tab fest eingestellt, und der Tab stellt beim Öffnen seinen Gegner ein. Daneben rechnet er ein Team ohne diese Pflicht; ist das besser, nimmt er es und zeigt, dass sich die Specialty nicht lohnt, mit dem Unterschied im Score."],
    en: ["AI Coach, “All 4 specialties”: the tab names are now the team's own lineup specialty. Each tab (Receive, Power Attack, Quick Attack, Block) gets a team with exactly that specialty – the coach first gets missing tags from your inventory – and is improved against the opponent it counters. He also tries school bonuses (4 starters of one school). The specialty stays locked in the tab, and the tab sets its opponent when you open it. Next to it he calculates a team without that rule; if that one is better, he takes it and shows that the specialty does not pay, with the score difference."]},
  {v: '4.63.77', date: '08.11.2026',
    de: ["Beste Teams, Erklärung (?): Jeder Spieler hat jetzt „? Wozu im Team“. Es klappt auf und zeigt, wofür er in der Aufstellung ist und welche seiner Skills (S1–S4, R2/R4) wichtig sind, mit dem Verlust ohne den Skill und dem Skilltext."],
    en: ["Best teams, explanation (?): every player now has “? Why in the team”. It opens and shows what he is there for and which of his skills (S1–S4, R2/R4) matter, with the loss without the skill and the skill text."]},
  {v: '4.63.76', date: '08.11.2026',
    de: ["Beste Teams, Erklärung (?): Mindest-Resonance und gleich gute Memories jetzt auch für die Global-Teams gegen Power, Quick und Block."],
    en: ["Best teams, explanation (?): minimum resonance and memories that are about as good now also for the Global teams against Power, Quick and Block."]},
  {v: '4.63.75', date: '08.11.2026',
    de: ["AI Coach: Neuer Knopf „Alle 4 Specialties“. Er verbessert nacheinander die Tabs Receive, Power Attack, Quick Attack und Block, jeden gegen seine Gegner-Specialty, mit deinem Inventar (bis zu 3 Runden je Tab, jeweils die beste Kombination). Fehlende oder leere Tabs bekommen zuerst das offene Team. Potentials und Memories gelten in allen Tabs gleich, der zuletzt gerechnete Tab gewinnt."],
    en: ["AI Coach: new button “All 4 specialties”. It improves the tabs Receive, Power Attack, Quick Attack and Block one after another, each against its opponent specialty, with your inventory (up to 3 rounds per tab, the best combination each time). Missing or empty tabs get the open team first. Potentials and memories are the same in all tabs; the tab calculated last wins."]},
  {v: '4.63.73', date: '08.11.2026',
    de: ["Beste Teams, Erklärung (?): Bei jedem Spieler stehen jetzt die mindestens nötige Resonance und Memories, die gleich gut sind (höchstens 0,5 % schlechter), und bei wem die Memory kaum eine Rolle spielt. Memories stehen im ?-Fenster und im AI Coach mit ihrer Seltenheit, z. B. „Block Boost: Satori Tendo (SSR)“.", "Mehrere Accounts: Neben „Mein Account“ öffnet ein Pfeil ein Menü. Dort wechselst du zwischen deinen Accounts, gibst dem offenen Account einen Namen, legst neue an und löschst alte. Jeder Account hat eigene Teams, Spieler, Potentials, Memories, Cheers, Coaches und Sammlungs-Bonds; die Scan-Datei des Bots kommt in den offenen Account."],
    en: ["Best teams, explanation (?): every player now shows the minimum resonance needed and lists memories that are about as good (at most 0.5 % worse), and says when the memory barely matters. Memories show their rarity in the ? window and in the AI Coach, e.g. “Block Boost: Satori Tendo (SSR)”.", "Several accounts: an arrow next to “My account” opens a menu. There you switch between your accounts, name the open one, add new ones and delete old ones. Each account has its own teams, players, potentials, memories, cheers, coaches and collection bonds; the bot's scan file goes into the open account."]},
  {v: '4.63.72', date: '08.11.2026',
    de: ['„Den Block führt immer an“ und der Vorschlag im AI Coach („Immer X den Block anführen lassen“) bieten nur noch Spieler an, die im Match einmal vorne stehen: Start auf 2, 3 oder 4, oder auf 3, 4 oder 5, von wo er nach der einen Rotation nach vorne kommt (Einwechselspieler mit dem Platz dessen, für den sie kommen). Ein Spieler auf 1 oder 6 (z. B. Aone auf 1, nach der Rotation auf 6) kommt nie in die vordere Reihe, die Einstellung wirkte bei ihm nicht.'],
    en: ['“Always leads the block” and the AI Coach suggestion (“Always let X lead the block”) only offer players who stand at the front at some point of the match: starting on 2, 3 or 4, or on 3, 4 or 5, from where the one rotation brings them forward (subs with the spot of the one they replace). A player on 1 or 6 (e.g. Aone on 1, on 6 after the rotation) never gets to the front row, so the setting had no effect for him.']},
  {v: '4.63.71', date: '08.11.2026',
    de: ['HFH-Bot-Kasten: „So gehst du vor“ ausführlicher, in fünf Abschnitten: einmal einrichten, Account auf die Seite holen, Team verbessern, Potentials ins Spiel übertragen, den Rest von Hand einstellen.'],
    en: ['HFH-Bot box: “How it works” in more detail, in five parts: set up once, bring your account to this page, improve your team, transfer the potentials into the game, set the rest by hand.']},
  {v: '4.63.70', date: '08.11.2026',
    de: ['AI Coach, Coaches: Der Coach mit der Auswahl „Ukai-Bonus auf“ nimmt die ganze Breite ein; die Bilder ragen nicht mehr aus der Karte.'],
    en: ['AI Coach, coaches: the coach with the “Ukai bonus on” picker takes the whole width; the pictures no longer stick out of the card.']},
  {v: '4.63.69', date: '08.11.2026',
    de: ['HFH-Bot-Kasten: Der Hinweis zu „Mein Account“ steht jetzt sichtbar in einem gelben Kasten (vorher war er hinter dem „?“ versteckt).'],
    en: ['HFH-Bot box: the note about “My account” is now visible in a yellow box (before, it was hidden behind the “?”).']},
  {v: '4.63.68', date: '08.11.2026',
    de: ['HFH-Bot-Kasten: gelbes Warnzeichen vor dem Hinweis zu „Mein Account“.'],
    en: ['HFH-Bot box: yellow warning sign in front of the note about “My account”.']},
  {v: '4.63.67', date: '08.11.2026',
    de: ['HFH-Bot-Kasten: Hinweis, dass oben „Mein Account“ gewählt sein muss, damit Inventar, AI Coach und Potential-Rechner die geladenen Sachen zeigen.'],
    en: ['HFH-Bot box: note that “My account” must be selected at the top so that the inventory, the AI Coach and the potential calculator show what was loaded.']},
  {v: '4.63.66', date: '08.11.2026',
    de: ['Scan-Datei laden: Die Meldung „… Spieler (SR, R, N) unverändert“ ist jetzt auch auf Englisch, Französisch und Spanisch übersetzt.'],
    en: ['Load scan file: the message “… players (SR, R, N) unchanged” is now translated into English, French and Spanish as well.']},
  {v: '4.63.65', date: '08.11.2026',
    de: ['HFH-Bot 1.7, letzter Stand: Beim Lesen der Spieler-Memories findet er jetzt auch lange Namen ohne Zusatz, macht für fehlende Spieler einen zweiten Durchgang und verwechselt einen Spieler nicht mehr mit seiner Version in Klammern (z. B. Toru Oikawa und Toru Oikawa (School Festival)). Im Test mit Emders Account: 45 von 46 Spielern gefunden.'],
    en: ['HFH-Bot 1.7, latest state: when reading the players’ memories it now also finds long names without a suffix, makes a second pass for missing players and no longer mixes up a player with his version in brackets (e.g. Toru Oikawa and Toru Oikawa (School Festival)). Tested with Emder’s account: 45 of 46 players found.']},
  {v: '4.63.64', date: '08.11.2026',
    de: ['HFH-Bot 1.7 (mit Emder am Spiel geprüft): Der Account-Scan liest jetzt die Memories der Spieler zuverlässig. Er geht die Featured-Memory-Liste Kachel für Kachel durch, prüft, dass wirklich die nächste Karte ausgewählt ist, und unterscheidet die Versionen am Zusatz in Klammern. Spieler auf Lv.1 überspringt er.'],
    en: ['HFH-Bot 1.7 (checked in the game with Emder): the account scan now reads the players’ memories reliably. It walks the Featured Memory list tile by tile, checks that the next card really is selected and tells the versions apart by the part in brackets. It skips players at Lv.1.']},
  {v: '4.63.63', date: '08.11.2026',
    de: ["Beste Teams: Jeder Reiter hat jetzt ein „?“. Ein Klick öffnet die Erklärung für genau dieses Team: warum es so aussieht und für jeden Spieler Rolle, Anteil am Score, beste Alternative und was sie kostet."],
    en: ["Best teams: every tab now has a “?”. A click opens the explanation for exactly that team: why it looks like this and, for every player, role, share of the score, best replacement and what it costs."]},
  {v: '4.63.62', date: '08.11.2026',
    de: ["Futakuchi (After-School): Seine R2/R4-Buffs für alle Spieler enden jetzt, sobald er nicht mehr auf dem Feld steht (bis es im Spiel getestet ist). Die JP-Reiter unter „Beste Teams“ sind dafür neu gerechnet: gegen Receive startet Hanamaki (Blazing Beach) statt Futakuchi, gegen Power und Block Lev (Term-End)."],
    en: ["Futakuchi (After-School): his R2/R4 buffs for all players now end as soon as he is off the court (until it is tested in the game). The JP tabs under “Best teams” are recalculated for it: against Receive Hanamaki (Blazing Beach) starts instead of Futakuchi, against Power and Block Lev (Term-End)."]},
  {v: '4.63.61', date: '08.11.2026',
    de: ['Aufstellung: „Libero rein“ steht jetzt beim Spieler, den die Simulation wirklich durch den Libero ersetzt. Stehen auf 5 und 6 zwei Spieler seiner Rolle, nimmt sie den mit dem niedrigeren Receive (Regel „Libero vertritt“); die Anzeige markierte bisher immer Position 5.'],
    en: ['Lineup: “Libero in” now marks the player the simulation really replaces with the libero. With two players of his role on 5 and 6 it takes the one with the lower Receive (rule “libero replaces”); the label always marked position 5.']},
  {v: '4.63.60', date: '08.11.2026',
    de: ['Nach dem Testvideo: Die Knöpfe oben im Match (Buffs, Auto, Einstellungen, Verlassen) sind die Grafiken aus dem Spiel (UI_Match_Match_08/09/18/65) statt gelb umrandeter Ausschnitte aus dem Video. 3D: Ein Angriff wird am Netz geschlagen (Hinterspieler an der 3-m-Linie), nicht mehr von der Grundlinie aus; beim Ballkontakt zieht der Ball zur Stelle, an der die Hände ihn treffen, nicht zum Ball in den Händen beim Anlauf; nach einem verlorenen Punkt legen sich die Spieler nicht mehr auf den Boden; die Kamera fährt nur noch beim Aufschlag und bei eigenen Ultimate-Angriffen heran, höchstens alle 6 Sekunden.'],
    en: ['After the test video: the buttons at the top of the match (buffs, auto, settings, leave) are the game\'s pictures (UI_Match_Match_08/09/18/65) instead of yellow-ringed cut-outs from the video. 3D: an attack is hit at the net (back-row players at the 3 m line), no longer from the back line; at the contact the ball goes to where the hands meet it, not to the ball held in the run-up; after a lost point players no longer lie down on the floor; the camera only flies in at serves and our own Ultimate spikes, at most every 6 seconds.']},
  {v: '4.63.59', date: '08.11.2026',
    de: ['HFH-Bot-Kasten: Die Anleitung zählt nicht mehr doppelt („1. 1.“), und das Übertragen ins Spiel ist in vier genaue Schritte aufgeteilt (hier kopieren, im Bot speichern, im Spiel die Potential-Seite öffnen, im Bot Probelauf und Anziehen).'],
    en: ['HFH-Bot box: the guide no longer numbers twice (“1. 1.”), and transferring into the game is split into four exact steps (copy here, save in the bot, open the potential page in the game, dry run and equip in the bot).']},
  {v: '4.63.58', date: '08.11.2026',
    de: ['HFH-Bot-Kasten (Speichern): kurze Anleitung „So gehst du vor“: Account scannen, Scan-Datei laden, im AI Coach verbessern, Potentials mit dem Bot ins Spiel übertragen.'],
    en: ['HFH-Bot box (Save): a short guide “How it works”: scan the account, load the scan file, improve in the AI Coach, transfer the potentials into the game with the bot.']},
  {v: '4.63.57', date: '08.11.2026',
    de: ["„Beste Teams“ neu gerechnet (Zuspieler wie im Spiel automatisch, Engine 4.63.43): jetzt ein Reiter je Gegner-Specialty, JP und Global (8 Reiter). Der Bond „Winter Sports“ (Korai und Hirugami) wirkt nur noch, wenn beide beim Anpfiff auf dem Feld stehen, nicht mehr, wenn einer später eingewechselt wird. In den Global-Teams gegen Receive und Quick startet Hirugami deshalb jetzt."],
    en: ["“Best teams” recalculated (setter picked automatically as in the game): now one tab per opponent specialty for JP and Global (8 tabs). The bond “Winter Sports” (Korai and Hirugami) now only works when both are on the court at kick-off, no longer when one of them is subbed in later. So Hirugami now starts in the Global teams against Receive and Quick."]},
  {v: '4.63.56', date: '08.11.2026',
    de: ['3D-Ansicht: Der Ball dreht sich jetzt um die Achse quer zu seiner Flugrichtung, so schnell wie er fliegt (vorher um eine feste schräge Achse). Am Ende eines Flugs bleibt er nicht mehr in der Luft stehen, sondern fliegt mit Schwung und Schwerkraft weiter, springt am Boden auf und rollt aus, bis der nächste Spieler ihn spielt.'],
    en: ['3D view: the ball now turns about the axis across its flight, as fast as it flies (before about a fixed slanted axis). At the end of a flight it no longer stops in the air but flies on with its speed and gravity, bounces on the floor and rolls out until the next player plays it.']},
  {v: '4.63.55', date: '08.11.2026',
    de: ['3D-Ansicht: Annahmen (und Zuspiel, Angriff, Block) treffen den Ball. Der Spieler stellt sich jetzt so hin, dass die Unterarme bzw. Hände seiner Bewegung aus dem Spiel genau dort sind, wo der Ball ankommt, und der Ball fliegt auf die Höhe, auf der die Bewegung ihn trifft (bei der Annahme zwischen Hüfte und Brust, 0,8 bis 0,9 vor dem Körper). Bisher stand er pauschal 0,35 hinter dem Ball, und der Ball kam immer auf 0,9 Höhe. Annahme und Abwehr nur noch mit den fünf Bewegungen, bei denen der Ball von vorne kommt (keine seitlichen Ausfallschritte mehr).'],
    en: ['3D view: receives (and sets, spikes, blocks) meet the ball. The player now stands so that the forearms or hands of his game motion are exactly where the ball comes, and the ball flies to the height at which the motion meets it (for a receive between hip and chest, 0.8 to 0.9 in front of the body). Before he always stood 0.35 behind the ball and the ball always came at a height of 0.9.']},
  {v: '4.63.54', date: '08.11.2026',
    de: ['3D-Ansicht: Beim Block fliegt der Ball jetzt zu den Händen der Blocker. Bisher flog er zur Grundposition des Blockers (er steht nach dem Seitschritt aber woanders am Netz), beim Gegner an eine zufällige Stelle, und zu tief (Brusthöhe statt Hände im Sprung).'],
    en: ['3D view: on a block the ball now flies to the blockers\' hands. Before it flew to the blocker\'s base spot (after the side step he stands elsewhere at the net), on the other side to a random spot, and too low (chest height instead of the hands in the jump).']},
  {v: '4.63.53', date: '08.11.2026',
    de: ['3D-Ansicht: Vor dem Laden der Modelle aus dem Spiel sind die alten, selbst gebauten Figuren nicht mehr kurz zu sehen. Der Ball springt nicht mehr hin und her. Seit 4.63.51 zog jeder Spieler kurz vor seinem Ballkontakt am Ball, bei Angreifer und Blockern gleichzeitig; jetzt nur der Spieler, zu dem der Ball gerade fliegt, wenn seine Hand nah am Ziel ist, und sanft über den Flug verteilt.'],
    en: ['3D view: the built stand-in figures no longer show for a moment before the game\'s models have loaded. The ball no longer jumps back and forth. Since 4.63.51 every player pulled the ball just before his contact, spiker and blockers at once; now only the player the ball flies to, when his hand is near its target, and softly over the flight.']},
  {v: '4.63.52', date: '08.11.2026',
    de: ['Match: Das Team-Wappen oben springt nach einem Punkt nicht mehr nach oben (der Aufleucht-Effekt verschob es um die halbe Höhe). Die Wappen beider Teams und das Score-Abzeichen sind jetzt die Grafiken aus dem Spiel (UI_Match_Match_173/175, UI_System_battlemessage_16) statt aus dem Video ausgeschnitten. Beim Aufschlag bleibt kein zweiter Zielring mehr in der Mitte stehen, wenn man links oder rechts wählt.'],
    en: ['Match: the team crest at the top no longer jumps up after a point (the flash moved it by half its height). Both teams\' crests and the score badge are now the game\'s pictures (UI_Match_Match_173/175, UI_System_battlemessage_16) instead of cut from the video.']},
  {v: '4.63.51', date: '08.11.2026',
    de: ['3D-Ansicht: Kurze Kamerafahrten wie im Spiel: Beim Aufschlag fährt die Kamera nah an den Aufschläger und folgt dem Wurf, bei einem Ultimate-Angriff oder -Block an den Spieler im Sprung, danach zurück zur Feldansicht (die Namensschilder sind solange ausgeblendet). Beim Angriff, Zuspiel, Block und bei der Annahme trifft die Hand jetzt den Ball: Kurz vor dem Kontakt wird der Ball auf den Ballpunkt der Bewegung aus dem Spiel geführt, statt dass die Hand durch ihn hindurchgeht.'],
    en: ['3D view: short camera moves like the game: at a serve the camera flies close to the server and follows the toss, at an Ultimate spike or block to the player in the air, then back to the court view (the name tags hide meanwhile). On spikes, sets, blocks and receives the hand now meets the ball: just before the contact the ball is led onto the ball point of the game\'s motion instead of the hand passing through it.']},
  {v: '4.63.50', date: '08.11.2026',
    de: ['3D-Ansicht: Der Ball liegt beim Aufschlag jetzt in der Hand des Aufschlägers (er lag auf Kniehöhe vor ihm, weil die Figuren 1,42-mal so groß gezeichnet werden wie ihr Modell).'],
    en: ['3D view: at the serve the ball is now in the server\'s hand (it was in front of his knees because the figures are drawn 1.42 times as large as their model).']},
  {v: '4.63.49', date: '08.11.2026',
    de: ['3D-Ansicht: Der Aufschläger hält den Ball und wirft ihn hoch wie im Spiel (der Ball folgt der Ballspur der Aufschlag-Bewegung, beim Warten der Bewegung „serve_ready“). Der Annahmespieler läuft gleich beim Aufschlag dorthin, wo der Ball herunterkommt, und nimmt ihn dort an. Beim Zuspiel fliegt der Ball sofort hoch, statt beim Zuspieler hängen zu bleiben; während der Ultimate-Einblendung halten Spieler und Ball an. Alle Blocker am Netz springen gleichzeitig mit dem Hauptblocker. Annahme und Abwehr nur noch mit Bewegungen, bei denen der Spieler sicher auf den Beinen bleibt.'],
    en: ['3D view: the server holds the ball and tosses it like in the game (the ball follows the serve motion\'s ball track, while waiting the motion "serve_ready"). The receiver runs at once to where the serve comes down and receives it there. On a set the ball flies up at once instead of hanging at the setter; during an Ultimate cut-in players and ball stand still. All blockers at the net jump together with the lead blocker. Receive and save only with motions in which the player stays on his feet.']},
  {v: '4.63.48', date: '08.11.2026',
    de: ['3D-Ansicht: Annahme und Abwehr ohne die Bewegungen für hohe Bälle (Arme über dem Kopf) und die Brustannahme; der Ball kommt dort immer auf Hüfthöhe an.'],
    en: ['3D view: receive and save without the motions for high balls (arms above the head) and the chest catch; the ball always arrives at hip height there.']},
  {v: '4.63.47', date: '08.11.2026',
    de: ['3D-Ansicht: Annahmen und Abwehr ohne die Hechtbewegungen, bei denen der Spieler 1 bis 2 Sekunden flach am Boden liegt; im Spiel rutscht er dabei über das Feld, hier sackte er auf der Stelle zu einem Knäuel zusammen. Es bleiben 23 Annahmen und 28 Abwehrbewegungen, bei denen er auf den Beinen bleibt oder nur kurz in die Knie geht.'],
    en: ['3D view: receives and saves without the dives in which the player lies flat on the floor for 1 to 2 seconds; in the game he slides across the court, here he collapsed into a heap on the spot. 23 receives and 28 saves remain in which he stays on his feet or only drops to his knees briefly.']},
  {v: '4.63.46', date: '08.11.2026',
    de: ['3D-Ansicht: Vor dem Aufschlag liegt der Ball nicht mehr auf dem Kopf des Aufschlägers, er hält ihn vor sich auf Hüfthöhe und wirft ihn beim Aufschlag hoch. Solange das Fenster für eine Entscheidung offen ist (Angreifer oder Blocker wählen), halten Spieler und Ball an wie im Spiel.'],
    en: ['3D view: before the serve the ball no longer sits on the server\'s head; he holds it in front of him at hip height and tosses it up for the serve. While the window for a decision is open (choose spiker or blocker), players and ball stand still like in the game.']},
  {v: '4.63.45', date: '08.11.2026',
    de: ['3D-Ansicht flüssiger: Die Aktionen bekommen so viel Zeit bis zum Ballkontakt, wie die Bewegung im Spiel braucht (Aufschlag 1,45 s statt 0,16 s, Angriff 0,96 s statt 0,42 s, Block 0,66 s, Zuspiel 0,64 s, Annahme 0,5 s); die Bewegungen liefen vorher bis doppelt so schnell oder begannen in der Mitte. Fehlt trotzdem Zeit, läuft eine Bewegung höchstens 1,35-mal so schnell ab. Der Weg zum Ball folgt jetzt den Schritten der Bewegung (Ankunft beim Absprung), die Füße rutschen nicht mehr. Übergänge zwischen zwei Bewegungen weicher (0,26 s). Ohne 3D bleibt alles wie bisher.'],
    en: ['Smoother 3D view: each action gets as much time up to the ball contact as the game\'s motion needs (serve 1.45 s instead of 0.16 s, spike 0.96 s instead of 0.42 s, block 0.66 s, set 0.64 s, receive 0.5 s); before, motions ran up to twice as fast or started in their middle. If time is still short, a motion plays at most 1.35x. The way to the ball now follows the motion\'s steps (arriving at take-off), so the feet no longer slide. Softer blends between two motions (0.26 s). Without 3D nothing changes.']},
  {v: '4.63.44', date: '08.11.2026',
    de: ['3D-Ansicht wie in den CC-Videos: Längere Wege laufen die Spieler mit dem Lauf aus dem Spiel und drehen sich dabei in Laufrichtung, am Ziel wieder zum Netz; kurze Wege in Bereitschaftshaltung. Beim Block rücken die drei vorne mit Seitschritten zur Angriffsstelle zusammen, stehen nebeneinander am Netz und springen gemeinsam (auch beim Gegner). Statt 13 jetzt rund 210 Bewegungen aus der Animationsdatei des Spiels: viele Annahmen und Hechtsprünge, Zuspiele, eigene Bewegungen für Quick-, Power- und Ultimate-Angriffe, der Aufschlag passend zur Aufschlagart, Blocks, Jubel und Enttäuschung. Sie liegen in anim/clips.json und werden beim ersten Match in 3D geladen.'],
    en: ['3D view like the CC videos: on longer ways players use the game\'s run and turn the way they run, back to the net at the end; short ways in the ready stance. On a block the three at the front side-step to the attack, stand side by side at the net and jump together (the opponents too). About 210 motions from the game\'s animation file instead of 13: many receives and dives, sets, own motions for Quick, Power and Ultimate spikes, the serve that fits the serve type, blocks, cheering and disappointment. They are in anim/clips.json and load with the first match in 3D.']},
  {v: '4.63.43', date: '08.11.2026',
    de: ['3D-Ansicht: Die Spieler ziehen nicht mehr ständig ein Bein nach hinten. Die Bereitschafts-Animation aus dem Spiel enthält in der Mitte einen Schritt (Knie bis 131° angewinkelt, Fuß hinter dem Körper), der in Dauerschleife lief; jetzt wiegen sich die Spieler nur im ruhigen Teil davon, wie in den CC-Videos. Kurze Wege gehen sie in Bereitschaftshaltung, statt mit hochgezogenen Fersen zu rennen.'],
    en: ['3D view: players no longer keep kicking one leg back. The game\'s ready animation has a step in its middle (knee bent up to 131°, foot behind the body) that played in a loop; now players only sway in its calm part, as in the CC videos. Short ways are a shuffle in the ready stance instead of a run with the heels pulled up.']},
  {v: '4.63.42', date: '08.11.2026',
    de: ['HFH-Bot 1.6 (mit Emder am Spiel geprüft): Der Account-Scan zählt die Potentials im Inventar jetzt genau, alle sechs Plätze stimmen mit dem Spiel überein. Er wischt nur noch auf einer Kachel, lädt die ganze Liste, zieht gleichmäßig ohne Nachlaufen und zählt zwei gleiche Teile als zwei.'],
    en: ['HFH-Bot 1.6 (checked in the game with Emder): the account scan now counts the potentials in the inventory exactly; all six slots match the game. It only swipes on a tile, loads the whole list, drags evenly without coasting and counts two identical pieces as two.']},
  {v: '4.63.41', date: '07.11.2026',
    de: ['Korrekturen nach einer Prüfung am Handy und am PC: Position 1 und 6 lassen sich am Handy wieder überall antippen (der Kasten mit Team Rating und Specialty fing die Tipps ab). Die Tempo-Auswahl im Match steht wieder unter „Tempo“ statt als Leiste unten. Beim Öffnen der Spielerauswahl springt die Seite nicht mehr nach oben. Team Rating und Specialty liegen bei 1280 bis 1366 px nicht mehr über den Karten. Silberne Knöpfe mit dunkler Schrift, „Alles zurücksetzen“ dunkelrot. Lange Namen in der Spielerauswahl in zwei Zeilen statt mit „…“. „Suche“ und „Erklärung anzeigen“ sind übersetzt. Ein „?“ ohne Beschriftung daneben gibt es nicht mehr, solche Hinweise bleiben sichtbar. Schrift auf den Feldkarten mindestens etwa 10 px.'],
    en: ['Fixes after a check on phones and PCs: positions 1 and 6 can be tapped anywhere again on phones (the Team Rating and specialty box caught the taps). The speed picker in the match sits under “Speed” again instead of as a bar at the bottom. Opening the player selection no longer jumps to the top. Team Rating and specialty no longer cover the cards at 1280 to 1366 px. Silver buttons with dark text, “Reset everything” dark red. Long names in the player selection on two lines instead of “…”. “Search” and “Show explanation” are translated. No “?” without a label next to it any more; such hints stay visible. Card text at least about 10 px.']},
  {v: '4.63.40', date: '07.11.2026',
    de: ["Neuer Bereich „Beste Teams“ neben „Mein Account“ und „Testlabor“: feste Reiter mit den besten Teams aus „Bestes CC-Team v7“ für JP (alle Charaktere) und Global, jeweils gegen die Gegner-Specialty, gegen die sie gesucht wurden; ein Reiter stellt diese Specialty beim Öffnen ein. Das „Bestes JP-Team“ im Testlabor ist jetzt das v7-Team gegen Receive."],
    en: ["New area “Best teams” next to “My account” and “Test lab”: fixed tabs with the best teams from “Best CC team v7” for JP (all characters) and Global, each against the opponent specialty it was searched for; opening a tab sets that specialty. The lab's “Best JP team” is now the v7 team against Receive."]},
  {v: '4.63.39', date: '07.11.2026',
    de: ['Scan-Datei laden: Ein Spieler, der im Spiel keine Potentials trägt, behält die hier eingetragenen Potentials (vorher wurden sie geleert).'],
    en: ['Loading a scan file: a player who wears no potentials in the game keeps the potentials entered here (before, they were cleared).']},
  {v: '4.63.38', date: '07.11.2026',
    de: ['HFH-Bot 1.5 (mit Emder am Spiel getestet): Der Account-Scan kann nur SP-, UR- und SSR-Spieler und -Memories lesen (viel schneller; Manage Players wird dafür nach Seltenheit sortiert). Beim Laden der Scan-Datei bleiben dann SR, R und N so, wie du sie eingestellt hast, ebenso jede Seltenheit, die eine Scan-Datei gar nicht enthält. Potentials im Inventar: ganze Liste, auch gesperrte Teile, nur +12. Skills mit „Training Required“ zählen als 0, die Stufe am Level-Cap wird gelesen, die Memories der Spieler werden über die Namen gefunden.'],
    en: ['HFH-Bot 1.5 (tested in the game with Emder): the account scan can read only SP, UR and SSR players and memories (much faster; Manage Players is sorted by rarity for it). Loading the scan file then keeps SR, R and N as you set them, as well as any rarity a scan file does not contain at all. Potentials in the inventory: the whole list, locked pieces too, only +12. Skills with “Training Required” count as 0, the level at the level cap is read, the players’ memories are found by their names.']},
  {v: '4.63.37', date: '07.11.2026',
    de: ['Aufstellung am PC wie im Spiel: Das Feld nutzt die ganze Breite, nur seine Höhe richtet sich nach dem Fenster; mindestens so hoch wie im Spiel (etwa 2,15 : 1), damit nichts gestreckt aussieht (die Seite scrollt dann etwas); Karten, Schrift, Team Rating, Specialty, Bank, Rotation und die Leiste wachsen mit dem Feld; Simulate und die Zahl der Simulationen stehen wie im Spiel in der Mitte der Leiste auf einer Höhe mit den Symbolen, die Bank ist so groß, wie sechs Plätze erlauben, die Spielerauswahl fährt langsam von unten herein, ohne dass sich das Feld verschiebt, die Knöpfe unten sind auf breiten Bildschirmen größer; die Leiste unten steht auf breiten Bildschirmen in einer Zeile. In der Bond-Leiste steht wie im Spiel das Schul-Symbol (leuchtet beim Schul-Bond). Die Karten in der Spielerauswahl haben die Farbe ihrer Seltenheit, wie auf der Bank. Auf den anderen Seiten stehen die grauen Erklärtexte hinter einem „?“ neben der Beschriftung und klappen erst beim Antippen auf.'],
    en: ['Lineup on desktop like the game: the court uses the full width, only its height follows the window; the bar below stays on one line on wide screens. The Bond bar shows the school icon like the game (lit with a school bond). Cards in the player selection have the colour of their rarity, like on the bench. On the other pages the grey explanations sit behind a “?” next to the label and open on tap.']},
  {v: '4.63.36', date: '07.11.2026',
    de: ['HFH-Bot 1.4: Doppelte Karten in „Manage Players“ (mehrere Karten desselben Spielers) beenden den Account-Scan nicht mehr; er überspringt sie und liest alle Spieler, so viele wie die Gallery zählt (vorher war nach dem ersten Doppel Schluss, z. B. nach 62 von 136). Die Stufe der Memories im Inventar und die Memories der Spieler (Featured Memory) werden jetzt gelesen.'],
    en: ['HFH-Bot 1.4: duplicate cards in “Manage Players” (several cards of the same player) no longer end the account scan; it skips them and reads every player, as many as the Gallery counts (before, it stopped at the first duplicate, e.g. after 62 of 136). The tier of the memories in the inventory and the memories of the players (Featured Memory) are now read.']},
  {v: '4.63.35', date: '07.11.2026',
    de: ['Testlabor, „Bestes JP-Team“: das Team nach einer neuen Suche, 6 % mehr Score gegen Receive (524,5 Mio. statt 494,2 Mio.). Futakuchi (After-School) kommt auf Position 4 und Konoha rückt auf 5, dafür fällt Hanamaki (Blazing Beach) raus: Konoha auf 5 bringt allein gut 4 %. Kuroo (Fireworks Festival) kommt nach Ballwechsel 3 für Sugawara statt Tendo nach Ballwechsel 4, Oikawa nach Ballwechsel 2 für Futakuchi; Atsumu wird nicht mehr gebraucht. Den Block-Anführer wählt jetzt das Spiel selbst (+1 %). Auf der Bank sitzen zusätzlich Yamaguchi (Halloween) und Aone (Blazing Beach), weil ihre Bank-Effekte zusammen gut 5 % bringen. Ein offener alter Reiter bekommt das neue Team.'],
    en: ['Test lab, “Best JP team”: the team after a new search, 6 % more score against Receive (524.5M instead of 494.2M). Futakuchi (After-School) goes to position 4 and Konoha moves to 5, Hanamaki (Blazing Beach) leaves: Konoha on 5 alone brings over 4 %. Kuroo (Fireworks Festival) comes in for Sugawara after rally 3 instead of Tendo after rally 4, Oikawa after rally 2 for Futakuchi; Atsumu is no longer needed. The game now chooses the block leader itself (+1 %). Yamaguchi (Halloween) and Aone (Blazing Beach) also sit on the bench, because their bench effects together bring over 5 %. An open old tab gets the new team.']},
  {v: '4.63.34', date: '07.11.2026',
    de: ['Die Aufstellung passt ganz ins Fenster, die Bank steht enger. Auf schmalen Handys bleiben Bond, Cheer, Coach und Wechsel in einer Reihe.',
      'Bei zwei Specialties zählt automatisch die, die den Gegner kontert.',
      'Das Match sieht mehr aus wie im Spiel: Namensschild nur am Spieler am Ball, PERFECT und Punkte wie im Spiel, Buffs auf den Karten, Stand-Aufschlag (Overhand, Underhand) ohne BAD.'],
    en: ['The lineup fits the window completely, the bench stands closer together. On narrow phones Bond, Cheer, Coach and Subs stay in one row.',
      'With two specialties the one that counters the opponent counts automatically.',
      'The match looks more like the game: a name tag only on the player at the ball, PERFECT and points like the game, buffs on the cards, standing serves (overhand, underhand) without BAD.']},
  {v: '4.63.33', date: '07.11.2026',
    de: ['Aufstellung wie im Spiel: Fenster für Team Cheer, Team-Rating, Auswechslungseinstellungen (Aufschlag-Voreinstellung mit Auto, Libero einwechseln, Auto-Wechsel), Lineup Specialty und Bonds; Rotation; Bank mit Bildern; vier Standard-Teams. Neu im Match: Aufschlagspezialist von der Bank und Auto-Wechsel. Der Menüpunkt Cheer ist weg (Cheer unten in der Leiste). Dazu ein Tutorial beim ersten Start und die Menüleiste unter dem Feld wie im Spiel.',
      'HFH-Bot: Unter „Speichern & Laden“ gibt es jetzt den Kasten „HFH-Bot“ mit „Bot herunterladen“ (HFH-Bot.zip, Version 1.3). Das Programm für Windows und den LDPlayer zieht im Spiel die Potentials an, die im Simulator auf deinen Spielern liegen, und liest deinen Account aus (Spieler, Potentials, Memories, Bonds, Cheers, Coaches). Es tippt nie auf Kaufen, MAX, Enhance oder Dismantle. Der Download startet in der Sprache der Seite (Deutsch, sonst Englisch), im Menü des Bots lässt sie sich umstellen. Die Anleitung steht in der LIESMICH.txt im Download.',
      '„Scan-Datei laden“ im selben Kasten übernimmt die Datei aus dem Scan des Bots in „Mein Account“: Spieler mit Stufe, Skills, Memory und Potentials, deine übrigen Potentials, Memories, Sammlungs-Bonds, Bond-Sterne, Cheers und Coaches. Was die Datei nicht enthält, bleibt, wie es ist; deine Teams bleiben.',
      'Potential-Rechner: „Für den Bot kopieren“ kopiert die berechneten Teile im Format des Bots, der sie dann im Spiel anzieht.',
      'Match, 3D-Ansicht: Der Ball ist jetzt der Ball aus dem Spiel (weiß, rot und grün wie im CC) und passt in der Größe zu den Spielern. Vorher war er eine gebaute Kugel mit 60 cm Durchmesser, fast dreimal so groß wie ein echter Ball. Jetzt ist er so viel größer als echt wie die Figuren (1,42-mal).'],
    en: ['Lineup like the game: windows for Team Cheer, Team Rating, substitution settings (Server Pre-Setting with Auto, Switch Libero, Auto Switch), Lineup Specialty and Bonds; Rotation; a bench with pictures; four standard teams. New in the match: a pinch server from the bench and Auto Switch. The menu page Cheer is gone (Cheer is in the bar at the bottom). Also a tutorial at the first start and the menu bar under the court like the game.',
      'HFH-Bot: “Save & load” now has the box “HFH-Bot” with “Download the bot” (HFH-Bot.zip, version 1.3). The program for Windows and the LDPlayer equips in the game the potentials the simulator shows on your players and reads your account (players, potentials, memories, bonds, cheers, coaches). It never taps buy, MAX, Enhance or Dismantle. The download starts in the page’s language (German, otherwise English); the bot’s menu switches it. The guide is README.txt in the download.',
      '“Load scan file” in the same box takes the file from the bot’s scan into “My account”: players with level, skills, memory and potentials, your other potentials, memories, collection bonds, bond stars, cheers and coaches. What the file does not contain stays as it is; your teams stay.',
      'Potential calculator: “Copy for the bot” copies the computed pieces in the bot’s format; the bot then equips them in the game.',
      'Match, 3D view: the ball is now the game’s ball (white, red and green like in the CC) and fits the players in size. Before it was a built ball 60 cm across, almost three times a real one. Now it is as much larger than life as the figures (1.42 times).']},
  {v: '4.63.32', date: '06.11.2026',
    de: ['Match, 3D-Ansicht: Die Sonderversionen ohne eigenes Modell aus dem Spiel (alle SP-Versionen und die Practice-Versionen, 63 von 64) spielen jetzt mit dem Spielmodell ihrer Grundversion, also im Trikot ihrer Schule, so wie im Spiel (im CC-Video spielt Kuroo (Fireworks Festival) in Nekomas Rot). Die Figuren 9001 bis 9304 des Spiels sind keine SP-Outfits, sondern andere Trikots und Leibchen von Karasuno, Aoba Johsai, Nekoma und Date Tech. Ohne Modell bleibt nur Izaka.'],
    en: ['Match, 3D view: the special versions without their own model from the game (every SP version and the Practice versions, 63 of 64) now play with the game model of their base version, so in their school\'s jersey, like in the game (in the CC video Kuroo (Fireworks Festival) plays in Nekoma red). The game\'s figures 9001 to 9304 are no SP outfits but other jerseys and bibs of Karasuno, Aoba Johsai, Nekoma and Date Tech. Only Izaka stays without a model.']},
  {v: '4.63.31', date: '06.11.2026',
    de: ['Cheer: Jeder Cheer hat jetzt sein Bild aus dem Spiel, auf der Karte seiner Seltenheit (Gold oder Lila), in der Sammlung und auf den drei Einsatzplätzen. Nicht gesammelte Cheers sind grau.'],
    en: ['Cheer: every cheer now has its picture from the game, on the card of its rarity (gold or purple), in the collection and on the three deployment slots. Cheers not collected are gray.']},
  {v: '4.63.30', date: '06.11.2026',
    de: ['Die Seite im Look des Spiels: hinter allem die Treppe der Schule aus dem Club Contest, Seitenleiste und Kopfzeile in seinem Türkis, die Knöpfe des Spiels (Orange für die Hauptaktion wie „Match starten“, Türkis für „Simulieren“ und Bestätigen, Grau für den Rest, Rot zum Löschen), sein runder Schließen-Knopf mit dem goldenen Ring in jedem Fenster, Titel in weißer fetter Schrägschrift mit orangem Balken. Die geöffnete Seite steht in der Leiste auf dem türkisen Knopf des Club Contest.'],
    en: ['The page in the look of the game: behind everything the school staircase from the Club Contest, side bar and head bar in its teal, the game\'s buttons (orange for the main action like “Start match”, teal for “Simulate” and confirming, gray for the rest, red for deleting), its round close button with the golden ring in every window, titles in white bold italics with an orange bar. The open page sits on the Club Contest\'s teal button in the side bar.']},
  {v: '4.63.29', date: '06.11.2026',
    de: ['Match, 3D-Ansicht: Gespielt wird jetzt in der Halle aus dem Spiel, der Turnhalle des Club Contest: Holzboden mit seinem Licht, Bühne mit Vorhang, Wände mit Türen und Hydrantenkasten, Fenster, Galerie, Dach mit Lampen, Schiri-Stuhl, Netzpfosten, Punktetafel und Ballkorb. Die Zuschauer stehen auf der Galerie, der Schiri auf seinem Stuhl. Die nahe Wand fehlt, damit nichts das Feld verdeckt. Lädt die Halle nicht, bleibt die gebaute.',
      'Match, 3D-Ansicht: Die Gegner sind die Modelle ihrer Schule aus dem Spiel, gegen Receive Aoba Johsai (Oikawa, Iwaizumi, Kyotani, Hanamaki, Matsukawa, Watari), gegen Power Johzenji (Terushima, Futamata, Higashiyama, Numajiri, Bobata, Tsuchiyu). Die Gegner gegen Quick und Block haben keine Schule und bleiben wie bisher.'],
    en: ['Match, 3D view: the match is now played in the hall from the game, the gym of the Club Contest: wooden floor with its light, stage with a curtain, walls with doors and a hydrant box, windows, gallery, roof with lamps, referee stand, net posts, score board and ball basket. The spectators stand on the gallery, the referee on his stand. The near wall is left out so nothing hides the court. If the hall does not load, the built one stays.',
      'Match, 3D view: the opponents are their school\'s models from the game, against Receive Aoba Johsai (Oikawa, Iwaizumi, Kyotani, Hanamaki, Matsukawa, Watari), against Power Johzenji (Terushima, Futamata, Higashiyama, Numajiri, Bobata, Tsuchiyu). The opponents against Quick and Block have no school and stay as before.']},
  {v: '4.63.28', date: '06.11.2026',
    de: ['Match, 3D-Ansicht: 100 Charakterversionen (99 Spieler und der Schiri) haben jetzt ihr Modell aus dem Spiel und spielen die Bewegungen des Spiels: Annahme, Save, Zuspiel, Dump, Spike, Aufschlag, Block, Jubel und die Bereitschaftsstellung. Der Ballkontakt fällt auf den Moment, in dem die Seite den Ball spielt, bei Sprüngen hebt sich die ganze Figur, zwischen zwei Bewegungen wird kurz überblendet. Die übrigen Figuren haben weiter ihr bisheriges Modell.',
      'Match: Ein geblockter Ball fliegt nicht mehr erst hinter die Blocker. Ein Spike fliegt bis ans Netz und von dort zum Block, schnell und flach zur Annahme oder zum Punkt; ein Blockpunkt fällt nah am Netz auf der Seite des Angreifers.'],
    en: ['Match, 3D view: 100 character versions (99 players and the referee) now have their model from the game and play the game\'s motions: receive, save, set, dump, spike, serve, block, cheer and the ready stance. The ball contact falls on the moment the page plays the ball, jumps lift the whole figure, and two motions blend briefly. The other figures keep their model.',
      'Match: a blocked ball no longer flies behind the blockers first. A spike flies to the net and from there to the block, fast and low to the receiver or to the point; a block point drops close to the net on the attacker\'s side.']},
  {v: '4.63.27', date: '06.11.2026',
    de: ['Potential-Rechner (vorher „Rating-Rechner“): Ziel „Für den Score“ (Standard) oder „Fürs Rating“ in „Jeder für sich“ und „Ganzes Team“. Für den Score wählt der Rechner die Teile wie der AI Coach nach dem Potential-Guide; im Team wählt zuerst, wer am meisten gewinnt, kein Teil doppelt. Charaktere ohne Guide-Eintrag gehen weiter nach Rating. Anlass: Für Korai (Winter Sports) nahm das Rating ein Teil mit 4 Rating mehr, das im Match 1,8 % kostet. Höchster Score und Schnitt brauchen dieselben Teile (4 Varianten mit je 1.500 Matches), darum gibt es nur ein Score-Ziel.',
      '„Spieler sperren“: Gesperrte Spieler behalten ihre Teile, und kein anderer bekommt sie, in allen Modi und bei jeder weiteren Berechnung. Kein Tausch für fast nichts: Hat das neue Teil auf einem Platz dasselbe Set und ist kaum besser (unter 10 Rating bzw. 0,1 % Score), behält der Spieler sein eigenes.',
      '„Teams nach Rating“: Jedes Team ist eine volle Aufstellung, 6 auf dem Feld und ein Libero; die Bank zählt nicht. Jedes Team zeigt „6 auf dem Feld + Libero“ oder gelb, was fehlt.',
      'In allen Modi: „N Teile davon liegen ungesperrt im Inventar“ mit „Hier auch sperren“, damit ein Aussortier-Filter im Spiel kein eingeplantes Teil löscht.'],
    en: ['Potential calculator (formerly “Rating calculator”): goal “For the score” (default) or “For the rating” in “Each on his own” and “Whole team”. For the score the calculator picks the pieces like the AI Coach from the potential guide; in a team whoever gains most chooses first, no piece twice. Characters without a guide entry still go by the rating. The reason: for Korai (Winter Sports) the rating took a piece worth 4 rating more that costs 1.8 % in the match. The highest score and the average need the same pieces (4 variants with 1,500 matches each), so there is one score goal.',
      '“Lock players”: locked players keep their pieces and nobody else gets them, in every mode and every following calculation. No swap for almost nothing: if the new piece on a slot has the same set and is hardly better (under 10 rating or 0.1 % score), the player keeps his own.',
      '“Teams by rating”: every team is a full lineup, 6 on the court and a libero; the bench does not count. Each team shows “6 on the court + libero” or, in yellow, what is missing.',
      'In every mode: “N of these pieces lie unlocked in the inventory” with “Lock them here too”, so a sorting-out filter in the game does not delete a planned piece.']},
  {v: '4.63.26', date: '06.11.2026',
    de: ['Testlabor, „Bestes JP-Team“: Hinweis zum Coach. Kurosu (Legendary, Lv. 15) mit fünf Mythic-PAs ist für dieses Team der beste Coach (Yamiji −2 %, Ukai −9 %, alle mit denselben PAs, 400 Matches); am wichtigsten sind die beiden WS-PAs. Grund: Strength +30 % für alle macht jeden Krit größer, und fast jede Aktion hat über 40 % Technique und bekommt dadurch +50 % ihres Werts. Sein Rating ist jetzt geschätzt (31.212) statt das eines anderen Coaches.'],
    en: ['Test lab, “Best JP team”: a note on the coach. Kurosu (Legendary, Lv 15) with five Mythic PAs is the best coach for this team (Yamiji −2 %, Ukai −9 %, all with the same PAs, 400 matches); the two WS PAs matter most. The reason: Strength +30 % for everybody makes every crit bigger, and almost every action has over 40 % Technique and so gets +50 % of its stat. His rating is now estimated (31,212) instead of being another coach’s rating.']},
  {v: '4.63.25', date: '06.11.2026',
    de: ['Rating-Rechner: dritter Modus „Teams nach Rating“ für den Spielmodus, in dem nur das Rating zählt. Du wählst 3 Teams oder 2 Teams (wenn 2 Siege reichen) mit je 1 bis 6 Spielern; „Alle mit Rating“ wählt alle Spieler, deren Rating im Spiel bekannt ist. Der Rechner nimmt die Spieler mit dem höchsten Rating (mit ihren besten Potentials), verteilt die Teile ohne Doppelte und teilt die Spieler so auf, dass das schwächste Team möglichst stark ist. Kein Charakter steht in zwei Teams, und in einem Team stehen nie zwei Versionen desselben Spielers. „Alle anziehen“ zieht die Teile an wie in den anderen Modi.'],
    en: ['Rating-Rechner: a third mode, “Teams by rating”, for the game mode where only the rating counts. Choose 3 teams or 2 teams (when two wins are enough) with 1 to 6 players each; “All with a rating” selects every player whose rating in the game is known. The calculator takes the players with the highest rating (with their best potentials), shares out the pieces without duplicates and splits the players so that the weakest team is as strong as possible. No character is in two teams, and a team never has two versions of the same player. “Equip all” equips the pieces as in the other modes.']},
  {v: '4.63.24', date: '06.11.2026',
    de: ['Match: Skills tragen jetzt ihr Symbol wie im Spiel (Quick oder Power beim Spike, Set auch beim Dump, Serve, Receive auch beim Save, Block). Du siehst es auf den Karten beim Wählen von Block und Angriff, kurz auf der Karte des Spielers, wenn er einen Skill einsetzt (Ultimate in Gold), bei „Skill von …“, in der Zeile unten, im Log und im Ultimate-Einspieler.'],
    en: ['Match: skills now carry their symbol like in the game (Quick or Power for a spike, Set also for a dump, Serve, Receive also for a save, Block). You see it on the cards when you choose a block or an attack, briefly on the player’s card when he uses a skill (Ultimate in gold), at “Skill of …”, in the line at the bottom, in the log and in the Ultimate cut-in.']},
  {v: '4.63.23', date: '06.11.2026',
    de: ['Rating-Rechner: „Anziehen“ an jeder Spielerkarte und „Alle anziehen“ im Team-Modus. Die berechneten Teile werden wie im Inventar ausgerüstet und dabei nur verschoben: Was ein Spieler nicht behält, geht zurück ins Inventar, und ein Teil, das ein anderer trägt, wird ihm abgenommen. Wer weder im Team noch im Kader ist, behält die Teile in der Inventar-Liste mit sich als Träger.',
      'AI Coach, Upgrade „Potential-Teile auf +12“: Gerechnet wird jetzt auch mit den Nebenwerten, die ein Level-up im Schnitt bringt. Bei +3, +6, +9 und +12 gibt es je einen Wurf: Solange ein Teil weniger als 4 Nebenwerte hat, kommt ein neuer dazu, danach bekommt einer davon einen Wurf mehr. „Im Spiel gemacht“ setzt nur die Stufe, die echten Würfe kommen aus dem Spiel.',
      'Rating-Rechner, ganzes Team: Dieselben Spieler bekommen jetzt immer dieselben Teile, egal in welcher Reihenfolge sie ausgewählt sind, und bei gleich guten Teilen behält ein Spieler seins. Nach „Alle anziehen“ zeigt eine neue Berechnung darum „alle sechs Teile wie jetzt“. Bisher konnte eine neue Auswahl derselben Spieler vorschlagen, fast alles umzustecken, für etwa 0,1 % Rating.'],
    en: ['Rating-Rechner: “Equip” on every player card and “Equip all” in team mode. The calculated pieces are equipped like in the inventory and only moved: what a player does not keep goes back into the inventory, and a piece another player wears is taken from him. A player who is neither in the team nor in the roster keeps the pieces in the inventory list with himself as the wearer.',
      'AI Coach, upgrade “potential pieces to +12”: now also counted with the substats a level-up gives on average. There is one roll each on +3, +6, +9 and +12: while a piece has fewer than 4 substats it gets a new one, after that one of them gets one more roll. “Done in the game” only sets the level, the real rolls come from the game.',
      'Rating-Rechner, whole team: the same players now always get the same pieces, in whatever order they are selected, and with equally good pieces a player keeps his own. After “Equip all” a new calculation therefore shows “all six pieces as now”. Before, selecting the same players again could suggest moving almost everything, for about 0.1% rating.']},
  {v: '4.63.22', date: '06.11.2026',
    de: ['AI Coach, Auswertung: Die Potentials werden jetzt in deinem eigenen Team getestet (je Variante 100 Matches, jedes Teil nur einmal), in der Reihenfolge des Rating-Rechners: zuerst wer bis zum Schluss auf dem Feld steht, nach Anteil am Score. Dazu Memories für alle, die spielen, Tausch gegen andere Versionen eines Charakters, ein besseres Lineup mit bis zu 4 Wechseln, Upgrades fürs Spiel als eigener Block und der Vergleich mit dem „Bestes JP-Team“.',
      'AI Coach: Den Coach wechselst du im Schritt „Coaches“ per Bild (auch „Kein Coach“). Am Ende ziehst du die vorgeschlagenen Potentials aus deinem Inventar direkt an oder tauschst sie.',
      'Sauberer Start: Für neue Besucher sind die Sammlungs-Bonds aus, und unberührte Spieler starten ohne Memory mit Skills auf Stufe 1 (S3 gesperrt). Einmalig gilt das auch für gespeicherte Profile ohne eigene Einstellung. Das „Bestes JP-Team“ rechnet weiter mit Sammlungs-Bonds Stufe 5.',
      'Inventar: Mit den Pfeilen ‹ › (oder den Pfeiltasten) springst du im Spieler-Fenster und bei den Potentials zum vorigen oder nächsten Charakter.'],
    en: ['AI Coach, analysis: potentials are now tested in your own team (100 matches per variant, every piece only once), in the Rating-Rechner\'s order: first who stays on the court to the end, by share of the score. Also memories for everybody who plays, swaps for other versions of a character, a better lineup with up to 4 subs, upgrades for the game as a block of their own and the comparison with the “Best JP team”.',
      'AI Coach: you change the coach in the step “Coaches” by picture (also “No coach”). At the end you equip the suggested potentials from your inventory directly or swap them.',
      'Clean start: for new visitors the collection bonds are off, and untouched players start without a memory with skills on level 1 (S3 locked). Once, this also applies to saved profiles without own settings. The “Best JP team” keeps collection bonds at level 5.',
      'Inventory: with the arrows ‹ › (or the arrow keys) you jump to the previous or next character in the player window and at the potentials.']},
  {v: '4.63.21', date: '06.11.2026',
    de: ['Coach Ukai: Wer die −2 Cooldown bekommt, wählst du jetzt per Bild (im Coach-Fenster und im AI Coach).',
      'AI Coach, Potentials: Nach bis zu 4 Nebenwerten filtern, wie im Spiel („Enthält mindestens N davon“).'],
    en: ['Coach Ukai: you now pick who gets the −2 cooldown by picture (in the coach window and in the AI Coach).',
      'AI Coach, potentials: filter by up to 4 substats, like the game (“contains at least N of them”).']},
  {v: '4.63.20', date: '06.11.2026',
    de: ['Testlabor: „Bestes JP-Team“ ist jetzt das v6-Team (im Simulator etwa 494 Mio. gegen Receive, +29 % gegenüber v5 unter denselben Regeln): Coach Kurosu mit den besten Positional Advantages für das Team (zwei für WS, zwei für S, einer für den Libero, je auf Höchstwert). Hanamaki (Blazing Beach) startet auf Position 5, damit die Startaufstellung Power 5 hat (+20 % gegen Receive), und Atsumu (Winter Break) kommt nach Rallye 1 für ihn; Oikawa (School Festival) kommt schon nach Rallye 2 für Konoha, und Tendo (Winter Break) führt jeden Block an. Tanaka (SSR) bleibt Punktmacher, der Libero ersetzt weiter den OP. Es ersetzt das v5-Team an derselben Stelle.'],
    en: ['Test lab: “Best JP team” is now the v6 team (about 494M against Receive in the simulator, +29% over v5 under the same rules): coach Kurosu with the best Positional Advantages for the team (two for WS, two for S, one for the libero, each at its best value). Hanamaki (Blazing Beach) starts on position 5 so the starting lineup has Power 5 (+20% against Receive), and Atsumu (Winter Break) comes in for him after rally 1; Oikawa (School Festival) comes in for Konoha already after rally 2, and Tendo (Winter Break) leads every block. Tanaka (SSR) stays the point maker, the libero still replaces the OP. It replaces the v5 team in the same place.']},
  {v: '4.63.19', date: '06.11.2026',
    de: ['Spielerkarten im Feld: keine Symbole mehr rechts in der Mitte (JP-Hinweis und Memory-Art), beides steht weiter im Spieler-Fenster.',
      'Wechsel & Angriff und AI Coach: Wechsel und Angriff wählst du jetzt per Bild (erste Spikes, wer danach immer angreift, wer den Block anführt, Punktmacher). Die Rallye-Zahl lässt sich auch eintippen. Die langen Erklärtexte sind weg.'],
    en: ['Player cards on the court: no more symbols on the right in the middle (JP tag and memory type); both are still in the player window.',
      'Subs & attack and AI Coach: you now pick subs and attack by picture (first spikes, who always attacks after that, who leads the block, point maker). The rally number can also be typed in. The long explanation texts are gone.']},
  {v: '4.63.18', date: '06.11.2026',
    de: ['Konoha (School Festival) R2: Die +30 % Strength und Spirit für alle (bis 3 Stapel) enden jetzt, wenn Konoha ausgewechselt wird, wie im Skilltext („bis Konoha das Feld verlässt“). Bisher blieben sie bis zum Ende des Matches. Teams, in denen Konoha nach einigen Rallyes geht, rechnen dadurch niedriger, das „Bestes JP-Team“ (v5) etwa 9 % (384 statt 420 Mio. gegen Receive).'],
    en: ['Konoha (School Festival) R2: the +30% Strength and Spirit for everyone (up to 3 stacks) now end when Konoha is substituted out, as the skill text says (“until Konoha leaves the court”). Before, they stayed until the end of the match. Teams in which Konoha leaves after a few rallies score lower, the “Best JP team” (v5) about 9% (384 instead of 420M against Receive).']},
  {v: '4.63.17', date: '06.11.2026',
    de: ['Wechsel-Plan: Alle Wechsel sind ohne Scrollen zu sehen, in der Liste und mit Bildern. Am Rechner stehen mit Bildern zwei nebeneinander, am Handy sind es 2 × 2 Kacheln. Das gilt auch im AI Coach, Schritt „Wechsel“.'],
    en: ['Subs plan: all subs are visible without scrolling, in the list and with pictures. On a computer two stand side by side with pictures, on a phone they are 2 × 2 tiles. The same goes for the AI Coach, step “Subs”.']},
  {v: '4.63.16', date: '06.11.2026',
    de: ['Testlabor: „Bestes JP-Team“ ist jetzt das v5-Team (im Simulator etwa 420 Mio. gegen Receive, +2,7 % gegenüber v4): Tanaka (SSR) startet auf Position 2 und macht als Punktmacher unseren ersten Punkt (sein R4 gibt dem Team +40 % Power ATK), Kunimi (Sports Festival) bleibt auf Position 6, und der Libero Komi (School Festival) ersetzt den OP, also ein Wechsel weniger. Die Potentials kommen aus dem Potential-Guide vom 06.11., nur Bokuto, Konoha, Atsumu und Komi behalten ihre Builds aus v4, die in diesem Team besser sind. Bokuto trägt seine eigene Memory (School Festival). Es ersetzt das v4-Team an derselben Stelle.',
      'Die Sprachen im Menü stehen nach dem Alphabet.'],
    en: ['Test lab: “Best JP team” is now the v5 team (about 420M against Receive in the simulator, +2.7% over v4): Tanaka (SSR) starts on position 2 and makes our first point as the point maker (his R4 gives the team +40% Power ATK), Kunimi (Sports Festival) stays on position 6, and the libero Komi (School Festival) replaces the OP, so one sub fewer. The potentials come from the potential guide of 06.11; only Bokuto, Konoha, Atsumu and Komi keep their v4 builds, which are better in this team. Bokuto wears his own memory (School Festival). It replaces the v4 team in the same place.',
      'The languages in the menu are in alphabetical order.']},
  {v: '4.63.15', date: '06.11.2026',
    de: ['AI Coach, Potentials: Die Teile zeigen keinen Ort und keine Sperre mehr, die Filter „Ort“ und „Spieler“ sind entfernt.'],
    en: ['AI Coach, potentials: the pieces no longer show a place or a lock, and the filters “Where” and “Player” are gone.']},
  {v: '4.63.14', date: '06.11.2026',
    de: ['AI Coach: eigener Schritt „Angriff“ (Schritt 3 von 9). Dort stellst du ein, wer die ersten Spikes schlägt, wer danach immer angreift, wer den Block anführt und wer den Punkt macht, jetzt auch im einfachen Modus.',
      'Potential-Guide neu gerechnet mit allen Regeln bis 4.63.11 und den Cheers: Power Rise ist jetzt bei 10 Power-Angreifern vorn (vorher 3), bei Korai (Winter Sports) gleich gut wie Status EnH.; Daichi (SSR) und Yaku (Fireworks Festival) nehmen Assist Receive. Knappe Fälle mit 300 Matches nachgerechnet.',
      'Die Spielerbank zeigt keinen Hinweistext mehr unter der Überschrift.'],
    en: ['AI Coach: its own step “Attack” (step 3 of 9). There you set who takes the first spikes, who always attacks after that, who leads the block and who makes the point, now also in the simple mode.',
      'Potential guide recalculated with all rules up to 4.63.11 and the cheers: Power Rise now leads for 10 power attackers (before 3), for Korai (Winter Sports) it is as good as Status EnH.; Daichi (SSR) and Yaku (Fireworks Festival) take Assist Receive. Close cases recalculated with 300 matches.',
      'The player bank no longer shows a hint text under its heading.']},
  {v: '4.63.13', date: '06.11.2026',
    de: ['Testlabor: „Bestes JP-Team“ ist das neue v4-Team nach der Aone-Regel von 4.63.11 (im Simulator etwa 409 Mio. gegen Receive): Bokuto, Konoha und Komi (School Festival) mit Hanamaki (Blazing Beach), Sugawara (After-School), Atsumu (Winter Break) und Kunimi (Sports Festival), später Hirugami (Winter Sports), Tsukishima (Halloween), Tendo (Winter Break) und Oikawa (School Festival). Es ersetzt das bisherige v4-Team an derselben Stelle.'],
    en: ['Test lab: “Best JP team” is the new v4 team after the Aone rule of 4.63.11 (about 409M against Receive in the simulator): Bokuto, Konoha and Komi (School Festival) with Hanamaki (Blazing Beach), Sugawara (After-School), Atsumu (Winter Break) and Kunimi (Sports Festival), later Hirugami (Winter Sports), Tsukishima (Halloween), Tendo (Winter Break) and Oikawa (School Festival). It replaces the earlier v4 team in the same place.']},
  {v: '4.63.12', date: '06.11.2026',
    de: ['Potentials per Bild direkt im Spieler-Fenster: „Bilder einfügen“, Strg+V oder Screenshots aufs Fenster ziehen. Jedes Teil kommt gleich auf seinen Platz, unklare Bilder gehen zum Prüfen ins Inventar.',
      'Der Potential-Leser erkennt auch kleine oder unten abgeschnittene Screenshots des Teil-Fensters. Ist das Set unklar, fragt er nach.',
      'Aufstellung so groß wie beim hfh-builder. „Simulationen“ steht neben „Simulieren“, die Sprache im Menü unter „Was ist neu“.'],
    en: ['Potentials from pictures right in the player window: “Insert pictures”, Ctrl+V or drag screenshots onto the window. Every piece goes straight to its place, unclear pictures go to the inventory to check.',
      'The potential reader also reads small screenshots of the piece window, or ones cut off at the bottom. If the set is unclear, it asks.',
      'The lineup is as large as on the hfh-builder. “Simulations” sits next to “Simulate”, the language in the menu under “What’s new”.']},
  {v: '4.63.11', date: '06.11.2026',
    de: ['Aone (After-School): Nur Spieler auf dem Feld zählen. Sein Block-Ultimate schickt nur die Block-Skills der Spieler auf dem Feld in den Cooldown (je Skill +50 % Block-Stärke, höchstens 250 %), und nur deren Ende des Cooldowns setzt sein Ultimate zurück (S3). Auch seine Buffs für Spieler mit Block-Skill (S3, R2, R4) gehen nur an Spieler auf dem Feld. Bisher zählte die Bank mit.'],
    en: ['Aone (After-School): only players on the court count. His Block Ultimate only sends the block skills of players on the court into cooldown (+50% block power each, at most 250%), and only their end of cooldown resets his Ultimate (S3). His buffs for players with a block skill (S3, R2, R4) also only go to players on the court. Before, the bench counted too.']},
  {v: '4.63.10', date: '06.11.2026',
    de: ['Kita (SSR) mit R2 wirkt auch von der Bank: Jede Annahme ohne Krit eines eigenen Spielers zählt für „Reliable Action“, bei 3 Stapeln bekommt die vordere Reihe +10 % Attack Technique für 8 Netzwechsel. Bisher zählten die Annahmen der anderen nur, solange Kita auf dem Feld stand.'],
    en: ['Kita (SSR) with R2 also works from the bench: every non-critical receive of your players counts for “Reliable Action”, and at 3 stacks the front row gets +10% Attack Technique for 8 net crossings. Before, the other players’ receives only counted while Kita was on the court.']},
  {v: '4.63.9', date: '06.11.2026',
    de: ['Testlabor: „Bestes JP-Team“ ist jetzt das Team aus „Bestes CC-Team v4“ (alle Charaktere, gesucht gegen Receive, im Simulator etwa 430 Mio.). Es ersetzt das v3-Team an derselben Stelle. Kuroo (School Flag) und Daichi (School Flag) kommen darin nicht mehr vor: Ohne die beiden ist das Team am stärksten.'],
    en: ['Test lab: “Best JP team” is now the team from “Best CC team v4” (all characters, searched against Receive, about 430M in the simulator). It replaces the v3 team in the same place. Kuroo (School Flag) and Daichi (School Flag) are no longer in it: the team is strongest without them.']},
  {v: '4.63.8', date: '06.11.2026',
    de: ['Selbst spielen, manuell: Ein Tipp auf einen Spieler der vorderen Reihe blockt sofort mit ihm, sein Skill zählt. Wie viele mitspringen, entscheidet wie im Spiel der Zufall. „Blocken“ nimmt die automatische Wahl. Bisher wählte man 1 bis 3 Blocker selbst.',
      'Aufschlag: Die Timing-Leiste steht ohne Text in der Bildschirmmitte, die drei Knöpfe bleiben unten rechts.',
      'Anzeigetafel: Beide Ringe sind gleich dünn, das Awakening ist ein goldenes Leuchten des Bilds, Namen gehen über bis zu zwei Zeilen. Der Gegner heißt nach seiner Specialty: Receive Aoba Johsai, Power Johzenji, sonst „Gegner“.',
      'AI Coach: Schlägt er eine andere Kopie desselben Coaches vor, nennt er beide mit Seltenheit, Level und Rating.'],
    en: ['Playing yourself, manual: a tap on a front-row player blocks with him right away, and his skill counts. How many jump with him is random, like the game. “Block” takes the automatic choice. Before, you picked 1 to 3 blockers yourself.',
      'Serve: the timing bar sits in the middle of the screen without text, the three buttons stay at the bottom right.',
      'Scoreboard: both rings are equally thin, the Awakening is a golden glow of the picture, names run over up to two lines. The opponent is named after its specialty: Receive Aoba Johsai, Power Johzenji, otherwise “Opponent”.',
      'AI Coach: when it suggests another copy of the same coach, it names both with rarity, level and rating.']},
  {v: '4.63.7', date: '06.11.2026',
    de: ['Konoha (School Festival) S3: Die +150 % Reflex und Spirit für einen Spieler mit Abwehr-Skill gibt es wieder nur, solange Konoha auf dem Feld steht. Von der Bank wirkt das nicht (4.63.5 und 4.63.6 gaben sie auch von der Bank).'],
    en: ['Konoha (School Festival) S3: the +150% Reflex and Spirit for a player with a defensive skill again only come while Konoha is on the court. It does not work from the bench (4.63.5 and 4.63.6 also gave them from the bench).']},
  {v: '4.63.6', date: '06.11.2026',
    de: ['Selbst spielen, manuell: Bei „Choose Spiker“ greift ein Tipp auf einen möglichen Angreifer sofort mit ihm an, wie im Spiel, auf die Karte, die Figur, den Namen in der neuen Zeile „Angreifer“ oder aufs Feld neben die Figur. „Angreifen“ nimmt weiter den automatisch gewählten.',
      'Das Block-Fenster zeigt die möglichen Blocker als Namen zum An- und Abwählen. Zuspiel, Annahme und Rettung bleiben im manuellen Modus automatisch, wie im Spiel.',
      'AI Coach, Schritt 7 „Bonds“: „Mit deinem Team“ nimmt das Team des Inventars, nicht mehr das offene Team im Testlabor. Unter „Alle“ stehen nur noch Team-Bonds, die es in Global gibt.'],
    en: ['Playing yourself, manual: at “Choose Spiker” a tap on a possible attacker attacks with him right away, like the game, on the card, the figure, the name in the new row “Attacker” or on the court next to the figure. “Attack” still takes the automatic choice.',
      'The block window shows the possible blockers as names to pick and unpick. Set, receive and save stay automatic in the manual mode, like the game.',
      'AI Coach, step 7 “Bonds”: “With your team” takes the inventory’s team, no longer the team open in the test lab. “All” only lists team bonds that exist in Global.']},
  {v: '4.63.5', date: '06.11.2026',
    de: ['Konoha (School Festival) S3: Die +150 % Reflex und Spirit für einen Spieler mit Abwehr-Skill wirken auch, wenn Konoha auf der Bank sitzt. „Solange er auf dem Feld steht“ gilt nur für den ersten Teil (nach einem Testvideo vom JP-Server). Der Cooldown von ADAPTIVE SPIKE läuft dabei auch auf der Bank.'],
    en: ['Konoha (School Festival) S3: the +150% Reflex and Spirit for a player with a defensive skill also come while Konoha sits on the bench. “While on the court” only belongs to the first part (from a test video of the JP server). The cooldown of ADAPTIVE SPIKE runs on the bench too.']},
  {v: '4.63.4', date: '06.11.2026',
    de: ['Nishinoya (Jazz): R4 wirkt nur noch, solange er auf dem Feld steht, nicht mehr von der Bank (im Spiel geprüft).',
      'Bond School Festival von Bokuto, Konoha und Komi: „andere School-Festival-Spieler“ sind alle School-Festival-Versionen, auch Oikawa, Iwaizumi und Ushijima. Bisher zählten nur Konoha und Komi.',
      'Bond School Festival von Iwaizumi, Oikawa und Ushijima: Die Ausdauer-Erholung wirkt weiter, wenn einer der drei das Feld verlässt; die Strength- und Spirit-Erhöhung endet wie bisher.',
      'Komi (School Festival) R2: Nach seiner PERFECT-Rettung hat der nächste Angreifer für die Runde +2000 Power Attack.'],
    en: ['Nishinoya (Jazz): R4 only works while he is on the court, no longer from the bench (checked in the game).',
      'School Festival bond of Bokuto, Konoha and Komi: “other School Festival players” are all School Festival versions, also Oikawa, Iwaizumi and Ushijima. Before, only Konoha and Komi counted.',
      'School Festival bond of Iwaizumi, Oikawa and Ushijima: the stamina recovery keeps working when one of the three leaves the court; the Strength and Spirit increase ends as before.',
      'Komi (School Festival) R2: after his PERFECT save, the next spiker has +2000 Power Attack for the round.']},
  {v: '4.63.3', date: '06.11.2026',
    de: ['Ein neuer Charakter ist eine frische Karte wie im Spiel: Level 80, Skills auf 1, Skill 3 gesperrt (bei N und R auf 1), ohne Memory und ohne Potentials. Das gilt im Lineup, im AI Coach, im Kader und bei „Zurücksetzen“. Bisher bekam er seine eigene Memory (Stufe 5) und Skill 3 auf 1.',
      'Gespeicherte Teams: Unveränderte neue Spieler mit den alten Standardwerten bekommen beim Laden die neuen, das Level bleibt. Feste Teams und der Kader bleiben, wie sie sind.',
      'Weil das gesperrte Skill 3 nicht zur Skill-Summe zählt, hat eine frische SP-, UR-, SSR- oder SR-Karte noch keine Resonance.'],
    en: ['A new character is a fresh card like the game: level 80, skills at 1, skill 3 locked (at 1 for N and R), no memory and no potentials. This applies in the lineup, the AI Coach, the roster and “Reset”. Before, he got his own memory (level 5) and skill 3 at 1.',
      'Saved teams: unchanged new players with the old defaults get the new ones when loading, the level stays. Fixed teams and the roster stay as they are.',
      'As the locked skill 3 does not count for the skill total, a fresh SP, UR, SSR or SR card has no Resonance yet.']},
  {v: '4.63.2', date: '05.11.2026',
    de: ['Daichi (School Flag) und Kuroo (School Flag) wie im Spiel (nach Videos vom JP-Server): Fly und MAINTAIN werden zu Beginn jeder Rallye neu gezählt, ein Stack pro Karasuno- bzw. Nekoma-Spieler auf dem Feld (die beiden zählen sich mit), mit R2 ab fünf einer mehr. Sie wachsen nicht mehr über die Rallyes. MAINTAIN haben alle Spieler der Seite gleich oft.',
      'Der Bond School Flag hebt den mit weniger Stacks auf 4. Diese Stacks wirken für alles außer Daichis +500 Power Attack und Receive pro Stack: die kommen nur von den Karasuno-Spielern auf dem Feld.',
      'Daichis kürzerer Ult-Cooldown ab 6 Fly gilt nur, solange er 6 Fly hat und auf dem Feld steht.',
      'Teams mit den beiden rechnen dadurch anders: ohne Schulkameraden auf dem Feld deutlich schwächer, mit vier Nekoma- oder fünf Karasuno-Spielern wie im Spiel.'],
    en: ['Daichi (School Flag) and Kuroo (School Flag) like the game (from videos of the JP server): Fly and MAINTAIN are counted again at the start of every rally, one stack per Karasuno or Nekoma player on the court (the two count themselves), one more with R2 from five. They no longer grow over the rallies. Every player of the side has the same MAINTAIN.',
      'The School Flag bond raises the one with fewer stacks to 4. These stacks work for everything except Daichi’s +500 Power Attack and Receive per stack, which only come from the Karasuno players on the court.',
      'Daichi’s shorter Ult cooldown from 6 Fly only applies while he has 6 Fly and stands on the court.',
      'Teams with the two score differently: much weaker without schoolmates on the court, with four Nekoma or five Karasuno players like the game.']},
  {v: '4.63.1', date: '05.11.2026',
    de: ['Ergebnis „Werte pro Aktion“: Kacheln fürs Team mit jeder Aktion (Aufschlag, Annahme, Zuspiel, Spike, Setter Dump, Block, Save), jeweils Durchschnitt, größter und kleinster Einzelwert und wie oft pro Match. Die Tabelle „Aktionen pro Spieler“ zeigt dasselbe je Spieler, auch im einfachen Modus. Sie ersetzen die Kachel „Spike-Werte“ und die Spalte „Ø Spike“.',
      'Setter Dumps stehen jetzt auch im Balken „nach Aktion“.',
      'Bond-Sterne wie im Spiel: Jeder Bond hat seine eigenen Sterne (1 bis 5), gespeichert pro Profil und gültig in allen Teams, und der Simulator rechnet im Match damit. Einstellbar unter dem Feld, im Spieler-Fenster bei den Bonds und im AI Coach (Schritt 1 bei den aktiven Bonds, Schritt 7 „Bonds“ mit Team-Bonds und Sammlungs-Bonds). „Bond-Sterne“ im erweiterten Modus heißt jetzt „Standard-Sterne“ und gilt für Bonds ohne eigene Sterne.'],
    en: ['Result “Values per action”: team tiles with every action (serve, receive, set, spike, setter dump, block, save), each with the average, the largest and the smallest single value and how often per match. The table “Actions per player” shows the same per player, also in the basic mode. They replace the tile “Spike values” and the column “Avg. spike”.',
      'Setter dumps now also show in the bar “by action”.',
      'Bond stars like the game: every bond has its own stars (1 to 5), saved per profile and valid in every team, and the simulator uses them in the match. Set them under the court, in the player window under Bonds and in the AI Coach (step 1 with the active bonds, step 7 “Bonds” with team bonds and collection bonds). “Bond stars” in the advanced mode is now called “Standard stars” and applies to bonds without stars of their own.']},
  {v: '4.63', date: '05.11.2026',
    de: ['3D-Ansicht: Der Schiedsrichter ist ein eigenes Modell im Stil der Spieler, mit Skelett. Er steht auf seinem Stuhl am Netz und hebt nach jedem Punkt den Arm zur Seite des Teams, das ihn gewonnen hat.',
      'Neue Modelle für Hanamaki (Blazing Beach), Kunimi (Sports Festival) und Daichi (School Flag): Gesicht und Haare passen jetzt zu ihren Bildern. Ihre Bilder sind neu gezeichnet, ohne Verzerrung und mit ausgestreckten Armen (T-Pose), damit beim Bewegen nichts mehr am Körper klebt.',
      'Match-Ansicht wie im Spiel: Teambalken, Countdown, Wappen, runde Knöpfe und die Spielerleiste (blaues Band, Ausdauerbalken mit Blitz) sind Bilder aus dem CC-Video, doppelt so scharf. Die Spielerleiste zeigt wie im Spiel keine Namen und Rollen mehr.',
      'Behoben: „Uhr läuft“ beim Aufschlag war in anderen Sprachen deutsch; das Buff-Fenster war höher als der Bildschirm; am Handy hochkant war die Anzeige zu breit; Vorschläge im AI Coach blieben nach einem Profilwechsel stehen; die Frage „Vom Account übernehmen“ blieb auf anderen Seiten offen.'],
    en: ['3D view: the referee is a model of his own in the players’ style, with a skeleton. He stands on his chair at the net and after every point raises the arm on the side of the team that won it.',
      'New models for Hanamaki (Blazing Beach), Kunimi (Sports Festival) and Daichi (School Flag): face and hair now match their pictures. Their pictures were redrawn without distortion and with the arms stretched out (T-pose), so nothing sticks to the body when they move.',
      'Match view like the game: team bars, countdown, emblems, round buttons and the player strip (blue band, stamina bar with bolt) are pictures from the CC video, twice as sharp. Like the game, the player strip shows no names and roles any more.',
      'Fixed: “Uhr läuft” at the serve stayed German in other languages; the buff window was taller than the screen; upright phones showed the view too wide; AI Coach suggestions stayed after a profile switch; the question “Copy from account” stayed open on other pages.']},
  {v: '4.62.2', date: '05.11.2026',
    de: ['Match-Ansicht wie im Spiel: Team-Wappen, Score-Wappen und der Wechsel-Knopf sind Bilder aus dem CC-Video.',
      'Aufschlag selbst spielen: Der Aufschläger steht links mit seinem Skill, unten rechts sind die Knöpfe Links, Mitte und Rechts, und ein lila Ziel zeigt das Drittel des gegnerischen Felds. Die Timing-Leiste bleibt (PERFECT × 1,2). Der Ball landet im gewählten Drittel; auf den Score wirkt die Richtung nicht.',
      'Die Spielerleiste hat keine Kartenrahmen mehr und steht auf einem hellblauen Band; die Fenster für Angriff und Block sind hell.'],
    en: ['Match view like the game: the team emblems, the score crest and the substitute button are pictures from the CC video.',
      'Serving yourself: the server stands on the left with his skill, the buttons Left, Center and Right are at the bottom right, and a purple target shows the third of the opponent’s court. The timing bar stays (PERFECT × 1.2). The ball lands in the chosen third; the direction does not change the score.',
      'The player strip has no card frames any more and stands on a light blue band; the attack and block windows are light.']},
  {v: '4.62.1', date: '05.11.2026',
    de: ['Testlabor: Teams im Testlabor, auch „Bestes JP-Team“, zählen nicht mehr fürs Inventar und den AI Coach. Normal nutzt das Testlabor das Inventar von „Mein Account“; was du dort änderst, gilt für den Account.',
      'Neuer Schalter „Eigenes Inventar“ (Inventar-Seite und AI Coach, nur im Testlabor): Das Testlabor bekommt ein eigenes Inventar, zuerst eine Kopie des Accounts. „Vom Account übernehmen“ kopiert es neu.',
      'AI Coach: „Übernehmen“ verschiebt keine Teile, wenn das Team nicht zum Inventar gehört (Testlabor mit dem Inventar des Accounts oder „Bestes JP-Team“). Die Spieler bekommen Kopien.',
      'Teams: Jedes Team lässt sich löschen, auch das letzte. Im Testlabor darf „Bestes JP-Team“ allein übrig bleiben, in „Mein Account“ wird das letzte Team ein leeres neues.',
      '3D-Ansicht: Der Ball sieht aus wie ein echter Volleyball, mit 18 Feldern in Gelb und Blau und Nähten dazwischen.'],
    en: ['Test lab: teams in the test lab, also “Best JP team”, no longer count for the inventory and the AI Coach. By default the test lab uses the inventory of “My account”; what you change there applies to the account.',
      'New switch “Own inventory” (inventory page and AI Coach, only in the test lab): the test lab gets its own inventory, at first a copy of the account’s. “Copy from account” copies it again.',
      'AI Coach: “Apply” moves no pieces when the team is not the inventory’s (test lab on the account’s inventory, or “Best JP team”). The players get copies.',
      'Teams: every team can be deleted, also the last one. In the test lab “Best JP team” may be the only team left, in “My account” the last team becomes a new empty one.',
      '3D view: the ball looks like a real volleyball, with 18 panels in yellow and blue and seams between them.']},
  {v: '4.62', date: '05.11.2026',
    de: ['3D-Ansicht: Die Modelle aus den Ganzkörperbildern haben jetzt ein Skelett. Arme, Beine und Rücken bewegen sich bei Annahme, Zuspiel, Angriff, Block, Aufschlag und Jubel wie bei den gebauten Figuren, die Füße bleiben am Boden.',
      'Alle 163 Modelle sind neu, aus den Bildern ohne Requisiten und im Stehen. Hände, die am Körper lagen, lösen sich sauber, und der Körper darunter ist geschlossen.',
      'Die Modelle werden gepackt geladen, pro Match nur die Dateien der eigenen Spieler.',
      'Am Computer steht „CC-Simulator“ nur noch einmal, links im Menü.'],
    en: ['3D view: the models from the full-body pictures now have a skeleton. Arms, legs and back move in receive, set, attack, block, serve and cheer like the built figures, the feet stay on the floor.',
      'All 163 models are new, made from the pictures without props and standing. Hands that lay on the body come off cleanly, and the body below is closed.',
      'The models load packed, per match only the files of your own players.',
      'On a computer “CC-Simulator” appears only once, on the left in the menu.']},
  {v: '4.61.4', date: '05.11.2026',
    de: ['Der Zuspieler ist immer der, den das Spiel selbst wählt: zuerst einer mit bereiter Set-Ult, sonst der mit dem höchsten Set. Gespeicherte und importierte Teams stellen einen festen Zuspieler auf automatisch um. Teams mit bisher festem Zuspieler rechnen dadurch anders.',
      '„Wechsel & Angriff“ hat nur noch die Tabs Wechsel und Angriff. Die Bond-Sterne stehen im Bonds-Feld unter dem Spielfeld (erweiterter Modus), die Standard-Stufe der Sammlungs-Bonds im Spielerfenster bei „Sammlung“.'],
    en: ['The setter is always the one the game picks itself: first one with a ready Set Ult, otherwise the one with the highest Set. Saved and imported teams switch a fixed setter to automatic. Teams that had a fixed setter so far score differently.',
      '“Subs & attack” only has the tabs Subs and Attack. The bond stars are in the bonds box under the court (advanced mode), the default level of the collection bonds in the player window under “Collection”.']},
  {v: '4.61.3', date: '05.11.2026',
    de: ['„Plan & Wechsel“ ist keine Menüseite mehr: Der Knopf „Wechsel“ unter dem Feld öffnet das Fenster „Wechsel & Angriff“ mit den Tabs Wechsel, Angriff (oben „Erster Punkt“) und Team (Libero, Zuspieler, Specialty, Bond-Sterne, Sammlungs-Bonds).',
      'Wechsel folgen der zeitlichen Reihenfolge wie im Match: Ein schon eingewechselter Spieler wird erst wieder angeboten, wenn er raus ist, und raus kann nur, wer zu dem Zeitpunkt auf dem Feld steht. Ein alter Plan, der so nicht gehen kann, bekommt eine Warnung. Das gilt auch im AI Coach.',
      'Menü: Inventar steht direkt unter Aufstellung.'],
    en: ['“Plan & subs” is no longer a menu page: the “Subs” button under the court opens the window “Subs & attack” with the tabs Subs, Attack (with “First point” on top) and Team (libero, setter, specialty, bond stars, collection bonds).',
      'Subs follow the time order like in the match: a player already brought in is only offered again once he went out, and only who is on the court at that time can go out. An old plan that cannot work this way gets a warning. This also applies in the AI Coach.',
      'Menu: Inventory comes right under Lineup.']},
  {v: '4.61.2', date: '05.11.2026',
    de: ['Am Computer ist jede Menüseite außer „Aufstellung“ eine eigene Seite wie am Handy: ohne Feld und Ergebnisse daneben, höchstens 980 px breit, das Inventar in voller Breite.',
      'Ein Wechsel der Seite beginnt oben.'],
    en: ['On a computer every menu page except “Lineup” is a page of its own like on a phone: no court or results next to it, at most 980 px wide, the inventory at full width.',
      'Changing the page starts at the top.']},
  {v: '4.61.1', date: '05.11.2026',
    de: ['Inventar, Potentials: Am Computer füllt die Seite das Fenster wie im Spiel. Die Spielerliste bleibt stehen und scrollt in sich, die Teile scrollen in ihrer Spalte, die Platz-Tabs bleiben oben und die Leiste unten.',
      'Die Scrollposition bleibt bei jedem Klick erhalten. Ein neuer Platz, eine neue Sortierung oder ein neuer Filter beginnt direkt unter den Platz-Tabs.',
      'Behoben: Die Fläche zum Ablegen von Screenshots deckt wieder das ganze Fenster ab. In den Tabs Spieler und Memories wächst die Seitenleiste wieder mit ihrem Inhalt.'],
    en: ['Inventory, Potentials: on a computer the page fills the window like the game. The player list stays in place and scrolls on its own, the pieces scroll in their column, the slot tabs stay on top and the bar at the bottom.',
      'The scroll position stays with every click. A new slot, sorting or filter starts right below the slot tabs.',
      'Fixed: the area for dropping screenshots covers the whole window again. In the Players and Memories tabs the side panel grows with its content again.']},
  {v: '4.61', date: '05.11.2026',
    de: ['Neue Menüseite „Inventar“ mit den Tabs Spieler, Memories und Potentials. Sie nutzt dieselben Listen wie der AI Coach, jede Änderung gilt dort sofort.',
      'Potentials wie das Potential-Inventar im Spiel: Spielerliste mit Potential-Kreis, Plätze I bis VI, Sortieren und Filter (Set, Hauptwerte, Nebenwerte „mindestens N“, Status, Ort, Träger), Filter lassen sich speichern. Das Teil-Fenster vergleicht mit dem getragenen Teil; dort kannst du ausrüsten, ablegen, sperren, bearbeiten und löschen.',
      'Screenshots der Teil-Fenster auf die Seite ziehen, einfügen oder auswählen: Sauber gelesene Teile werden sofort gespeichert, der Rest kommt in eine Liste zum Prüfen.',
      'Regeln: Schalter „Memories wirken auch von der Bank“ (Standard aus). Plan: „Eigene Spikes in Rallye 1“ erscheint nur mit „Ersten Punkt abgeben“, „Er macht unseren … Punkt“ ist erst mit einem Punktmacher wählbar.',
      'Behoben: Ein verschobenes oder gelöschtes Teil konnte doppelt wieder auftauchen, und beim Ausrüsten und Ablegen ging das Schloss verloren.'],
    en: ['New menu page “Inventory” with the tabs Players, Memories and Potentials. It uses the same lists as the AI Coach, every change counts there right away.',
      'Potentials like the game’s Potential Inventory: player list with the potential circle, slots I to VI, sorting and filters (set, main stats, substats “at least N”, status, place, wearer), filters can be saved. The piece window compares with the piece being worn; there you can equip, unequip, lock, edit and delete.',
      'Drag, paste or choose screenshots of the piece windows: pieces read cleanly are saved right away, the rest goes into a list to check.',
      'Rules: switch “Memories also work from the bench” (off by default). Plan: “Own spikes in rally 1” only shows with “Give the first point away”, “He makes our … point” can only be chosen with a point maker.',
      'Fixed: a moved or deleted piece could turn up again as a second copy, and equipping or unequipping lost the lock.']},
  {v: '4.60', date: '05.11.2026',
    de: ['Memories wirken nur noch, solange ihr Träger auf dem Feld steht, nicht von der Bank.',
      'Ersten Punkt abgeben wie im Spiel: In Rallye 1 kommen 0, 1 oder 2 eigene Spikes (zufällig, im Plan fest einstellbar). Nach dem Aufschlag des Gegners nimmt die KI deine ersten zwei Spikes an, der dritte macht den Punkt.',
      'Plan: ein Punktmacher, etwa „Tanaka macht unseren 1. Punkt“. Er nimmt genau den Spike, der punkten wird, egal wie viele davor kamen.'],
    en: ['Memories only work while their wearer is on the court, no longer from the bench.',
      'Giving the first point away like in the game: rally 1 has 0, 1 or 2 of your own spikes (at random, or fixed in the plan). After the opponent’s serve the AI returns your first two spikes, the third scores.',
      'Plan: a point maker, e.g. “Tanaka makes our 1st point”. He takes exactly the spike that is going to score, however many came before.']},
  {v: '4.59 – 4.59.1', date: '05.11.2026',
    de: ['Potentials aus Screenshots: Im AI Coach unter „Potentials“ Bilder des Teil-Fensters aus dem Spiel ablegen, auswählen oder einfügen. Der Simulator liest Set, Platz, Stufe, Hauptwert und Nebenwerte selbst (im Browser, nichts wird hochgeladen), du prüfst die Liste und fügst die Teile ins Inventar.',
      'Behoben: das Spielerfenster von Bokuto, Konoha und Komi (School Festival), Verlassen oder Neustarten während einer Animation, Übersetzungen im Wechsel-Fenster und im Beispiel-Match.'],
    en: ['Potentials from screenshots: in AI Coach under “Potentials”, drop, choose or paste pictures of the game’s piece window. The simulator reads set, slot, level, main stat and substats itself (in the browser, nothing is uploaded); you check the list and add the pieces to the inventory.',
      'Fixed: the player window of Bokuto, Konoha and Komi (School Festival), leaving or restarting during an animation, translations in the substitution window and the example match.']},
  {v: '4.58 – 4.58.3', date: '05.11.2026',
    de: ['Match-Ansicht mit den Animationen aus dem Spiel: Punktetafel mit Klappziffern und der Karte des Schützen, Team Morale Awakening, „Choose Spiker“ und „Choose Blocker“ mit dunklem Feld, Zahlen über den Spielern mit PERFECT, NORMAL oder BAD. Abschalten mit „Animationen wie im Spiel“; ein Neustart mitten in einer Animation stört das neue Match nicht mehr.',
      '„Was ist neu“ im Menü mit diesem Update-Log, die Versionsnummer steht unten im Menü.',
      'Im Ergebnis: durchschnittlicher, größter und kleinster Spike, auch je Spieler.',
      'Im Regeln-Tab: Awakening ab Team Morale, wer für den Libero rausgeht als Bankspieler, Korais Annahme und Aufschlag als Block-Skills für Aone AS. Resonance im Charakterfenster bis Stufe VI.',
      'Coach-Listen ohne Level-Zahl auf den Bildern, ein neu hinzugefügter Coach startet auf Lv 1.',
      'PERFECT, NORMAL und BAD in den Farben aus dem Spiel (Gold, Blau, Grau), auch in der Zeile unten im Match.',
      'Plan: Angreifer für den 1. bis 5. Spike im Match (vorher bis zum 3.), etwa Tanaka auf dem 4. Spike, damit er den 2. Punkt macht.'],
    en: ['Match view with the animations from the game: score board with flip digits and the scorer’s card, Team Morale Awakening, “Choose Spiker” and “Choose Blocker” with a dark court, numbers above the players with PERFECT, NORMAL or BAD. Turn them off with “Animations like in the game”; a restart in the middle of an animation no longer disturbs the new match.',
      '“What’s new” in the menu with this update log, the version number at the bottom of the menu.',
      'In the result: average, biggest and smallest spike, also per player.',
      'In the rules tab: Awakening at Team Morale, the player who goes out for the libero as a bench player, Korai’s receive and serve as block skills for Aone AS. Resonance up to level VI in the character window.',
      'Coach lists without the level number on the pictures, a newly added coach starts at Lv 1.',
      'PERFECT, NORMAL and BAD in the colours of the game (gold, blue, grey), also in the line at the bottom of the match.',
      'Plan: attackers for spikes 1 to 5 of the match (before: up to 3), e.g. Tanaka on spike 4 so that he makes the 2nd point.']},
  {v: '4.57', date: '05.11.2026',
    de: ['Jede Aktion zeigt, wie sie ausging: PERFECT, NORMAL oder BAD, im Protokoll und im Match.',
      'Alle 68 Bonds mit ihren Texten verglichen: 2 hatten falsche Spieler, 19 taten nichts, 14 hatten fehlende Teile. Ein Bond, der erst im Match startet, wirkt schon im ersten Ballwechsel.',
      'Wer für den Libero rausgeht, zählt als Bankspieler.',
      'Match-Ansicht mit den Symbolen aus dem Spiel, eigener Einstellungs-Knopf, Bestätigung beim Verlassen.'],
    en: ['Every action shows how it went: PERFECT, NORMAL or BAD, in the log and in the match.',
      'All 68 bonds checked against their texts: 2 had the wrong players, 19 did nothing, 14 missed parts. A bond that starts during the match works from its first rally.',
      'A player who goes out for the libero counts as a bench player.',
      'Match view with the icons from the game, its own settings button, a confirmation when leaving.']},
  {v: '4.56', date: '05.11.2026',
    de: ['Team Morale Awakening beginnt bei 120.',
      'Stehen hinten zwei Spieler der Libero-Rolle, geht der mit dem kleineren Receive-Wert raus.',
      'Resonance R6 bei einer Skill-Summe von 14 (ohne Wirkung).',
      'Suche nach Skill-Tags, Charakter-Vorlagen, Skills wie im hfh-builder, Buff-Fenster mit Suche, Filtern und Stapelzahlen.'],
    en: ['Team Morale Awakening starts at 120.',
      'With two players of the libero’s role at the back, the one with the lower Receive goes out.',
      'Resonance R6 at a skill total of 14 (no effect).',
      'Search by skill tags, character presets, skills like on hfh-builder, buff window with search, filters and stack counts.']},
  {v: '4.53 – 4.55', date: '05.11.2026',
    de: ['Blocks wie im Spiel, Block für Block mit Testvideos abgeglichen: Ein Mehrfach-Block zählt einmal pro Blocker, kritische Blocks ohne Skill × (1 + 2 × Spirit).',
      'Cooldowns, die auf 0 verkürzt oder zurückgesetzt werden, zählen als abgelaufen (Aone After-School nutzt seine Ult öfter).',
      '„% eines Werts, bis zu N Punkte“ rechnet vom ganzen Wert.',
      'Neue Bedienung: ein Knopf „Simulieren“, AI Coach, Testlabor mit dem besten JP-Team.'],
    en: ['Blocks like in the game, matched block by block with test videos: a multi-player block counts once per blocker, critical blocks without a skill × (1 + 2 × Spirit).',
      'Cooldowns cut to 0 or reset count as finished (Aone After-School uses his Ultimate more often).',
      '“% of a stat, up to N points” uses the whole stat.',
      'New controls: one “Simulate” button, AI Coach, test lab with the best JP team.']},
  {v: '4.44 – 4.52', date: '03.11.2026',
    de: ['„Verbesserungen finden“: Der Simulator probiert Potentials, Memories und Wechsel aus und zeigt die besten.',
      'Bonds wirken nur, solange alle Mitglieder auf dem Feld stehen.',
      'Ausdauer und Mehrfach-Block nach Videos aus dem Club Contest, Rotation erst beim Side-out.',
      'Rating-Rechner für Potential-Teile, „Libero: Aus“, 3D-Modelle aller Charaktere beim Selberspielen, Basis-Modus als Start.'],
    en: ['“Find improvements”: the simulator tries potentials, memories and subs and shows the best ones.',
      'Bonds only work while all their members are on the court.',
      'Stamina and multi-player blocks from Club Contest videos, the rotation comes with the side-out.',
      'Rating calculator for potential pieces, “Libero: off”, 3D models of every character when playing yourself, basic mode as the start.']},
  {v: '4.36 – 4.43', date: '01.–02.11.2026',
    de: ['Libero wie im Spiel: Wer für den Spieler hinter dem Libero kommt, bleibt hinter ihm.',
      'Ausdauer-Kosten aus dem Spiel, höchstens drei Ballkontakte pro Seite.',
      'Der erste Spike jedes Ballwechsels wird angenommen, der zweite punktet; Aufschlag-Trick „Ersten Punkt abgeben“.',
      'Selberspielen sieht aus wie das Match im Spiel, mit Halle in 2D und 3D, Tempo-Menü und Schritt-Modus.',
      'Plan: wer immer angreift und wer immer den Block anführt; Favoriten; perfekte Potential-Vorlagen.'],
    en: ['Libero like in the game: a player who comes on for the one behind the libero stays behind him.',
      'Stamina costs from the game, at most three touches per side.',
      'The first spike of every rally is received, the second one scores; serve trick “give the first point away”.',
      'Playing yourself looks like the match in the game, with the gym in 2D and 3D, a speed menu and a step mode.',
      'Plan: who always attacks and who always leads the block; favourites; perfect potential presets.']},
  {v: '4.29 – 4.35', date: '01.11.2026',
    de: ['Abgeglichen mit einem ganzen CC-Video: Vorher lag der Simulator etwa um den Faktor 3 darunter.',
      'Mehrfach-Block, Ausdauer und Ballwechsel nach dem Video, Team Morale pro Match.',
      'Ratings korrigiert, Potentials als Kreis wie im Spiel.'],
    en: ['Matched with a whole CC video: before, the simulator was about a factor of 3 too low.',
      'Multi-player blocks, stamina and rallies from the video, Team Morale per match.',
      'Ratings fixed, potentials as a circle like in the game.']},
  {v: '4.20 – 4.28', date: '31.10.2026',
    de: ['Neuer Potential-Guide mit „Warum?“ je Charakter.',
      'Wer was macht, wählt der Simulator wie das Spiel auf Auto: zuerst Spieler mit bereiter Ult, dann der höchste Wert.',
      'Buff-Fenster im Match wie im Spiel, Positions-Symbole wie im hfh-builder.'],
    en: ['New potential guide with a “Why?” per character.',
      'Who does what is chosen like the game on auto: players with a ready Ultimate first, then the highest stat.',
      'Buff window in the match like in the game, position icons like on hfh-builder.']},
  {v: '4.13 – 4.19', date: '31.10.2026',
    de: ['Alle 163 Charaktere voll simuliert (S1 bis S4 mit R2 und R4).',
      'Potentials trägt man ein wie im Spiel unter Stat Buff.',
      'Resonance folgt den Skill-Leveln, mit den Werten je Seltenheit aus dem Spiel.',
      'Block-Chancen als Regler, Ukai-Bonus auf einen festen Starter.'],
    en: ['All 163 characters fully simulated (S1 to S4 with R2 and R4).',
      'Potentials are entered like the game lists them under Stat Buff.',
      'Resonance follows the skill levels, with the values per rarity from the game.',
      'Block chances as sliders, Ukai’s bonus on a fixed starter.']},
  {v: '4.2 – 4.12', date: '31.10.2026',
    de: ['Bilder und Karten wie im hfh-builder.',
      'Mehrere Teams, die Profile „Mein Account“ und „Testlabor“ und ein Kader, der jeden Charakter mit seinen Werten speichert.',
      'Coaches wie im Spiel speichern, Drag & Drop aus der Spielerbank.'],
    en: ['Pictures and cards like on hfh-builder.',
      'Several teams, the profiles “My account” and “Test lab” and a roster that keeps every character with his values.',
      'Coaches saved like in the game, drag and drop from the player bank.']},
  {v: '4.0 – 4.1', date: '31.10.2026',
    de: ['Rating wie im Spiel, für jeden Spieler und das Team.',
      'Potentials mit den Werten aus dem Spiel, Sammlungs-Bonds für alle Charaktere.',
      'Coaches vollständig: Seltenheit, Level und Positional Advantages.'],
    en: ['Rating like in the game, for every player and the team.',
      'Potentials with the values from the game, collection bonds for every character.',
      'Coaches complete: rarity, level and Positional Advantages.']},
  {v: '3.0 – 3.9', date: '30.10.2026',
    de: ['Club Contest selbst spielen, Aufstellung wie im Spiel, Team Cheer.',
      'Specialty-Rad mit Gegner-Specialty und Konter-Bonus 15 / 20 / 25 %.',
      'Look wie im hfh-builder, alle 163 Karten, Englisch, Französisch und Spanisch, Handy-Ansicht, Drag & Drop im Feld.'],
    en: ['Play the Club Contest yourself, lineup like in the game, Team Cheer.',
      'Specialty wheel with the opponent’s specialty and a counter bonus of 15 / 20 / 25 %.',
      'Look like hfh-builder, all 163 cards, English, French and Spanish, phone view, drag and drop on the court.']},
  {v: '2.0', date: '30.10.2026',
    de: ['Alle 43 SP- und 12 UR-Charaktere einzeln nachgebaut.', 'Setter Dumps, +100 pro Punkt, 5 Minuten Matchdauer.'],
    en: ['All 43 SP and 12 UR characters built one by one.', 'Setter dumps, +100 per point, 5 minutes per match.']},
  {v: '1.0', date: '30.10.2026',
    de: ['Erste Version: Korai-Team, 16 SP-Charaktere aus Japan, Memories, Potentials, Coaches und Bonds.'],
    en: ['First version: Korai team, 16 SP characters from Japan, memories, potentials, coaches and bonds.']}
];
HFH.changelog = lang => HFH.CHANGELOG.map(e => ({v: e.v, date: e.date, items: e[lang] || e.en}));
})(typeof window !== 'undefined' ? window : globalThis);

// ---- kits_core.js
/* HFH Simulator – hand-written kits (core team, part 1). */
(function (root) {
'use strict';
const HFH = root.HFH, K = HFH.KITS;
const isSpike = HFH.isSpike, isPower = HFH.isPower, isQuick = HFH.isQuick;
const spec = sim => sim.specialty;
const ultSkills = p => p.skills.filter(s => s.isUlt());

// ---------------------------------------------------------------- Korai Hoshiumi (Winter Sports)
K[5701] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S1 Dominant Player. 4.63.196: the stack comes before the touch and already counts for it (server, match team2b, 17.11.2026:
  // the buff 57011123/57011133 arrives 17-22 frames before the player's block or spike; Kuroo's Block W was 12 % of his base
  // value too low when it came after the action)
  k.on('preAction', a => {
    if (!p.onCourt) return; const q = a.actor; if (!HFH.hasBlockSkill(q)) return;
    k.buff(q, 'korS1', 'BlockPowerQuick', P('S1', 1), {max: P('S1', 2), dur: {turn: P('S1', 3)}, own: k.sim.cc.stackTimers !== false});
    if (q.hasBlockUlt()) k.buff(q, 'korS1u', 'BlockPowerQuick', P('S1', 4), {max: P('S1', 5), dur: {turn: P('S1', 6)}, own: k.sim.cc.stackTimers !== false});
  });
  // The stacks go when we win the rally (rule korS1Won, 4.55). Kuroo-Blocks video 03.11.2026: on Kuroo they stood at his 2nd
  // block of a rally ("2 Scoring Turn(s)") and were gone at the 1st block of the next rally after each of the 7 won rallies;
  // after the lost 1st rally they still stood there with "1 Scoring Turn(s)". Up to 4.54 they lasted 2 rallies after each touch.
  k.on('turnEnd', e => { if (e.winner === 'us' && !sim.cc.korS1Won) for (const q of sim.players) { sim.removeBuff(q, 'korS1'); sim.removeBuff(q, 'korS1u'); } });
  // S2 Versatile Attacks: three ball contact skills
  const r4 = k.has('R4');
  const vs = {ultIf: () => r4, ctype: null, pickAsSkill: true};
  k.replace('S2', Object.assign({}, vs, {name: 'Versatile: Jump Serve', type: 'serve', ctype: 'serve', pct: () => P('S2', 1), cd: P('S2', 2),
    after: () => k.self('korJS', 'PowerQuick', P('S2', 3), {mode: 'flat', dur: {turn: P('S2', 4)}, stackless: true})}));
  k.skill(Object.assign({}, vs, {slot: 'S2', name: 'Versatile: Receive', type: 'receive', ctype: 'receive', pct: () => P('S2', 5), cd: P('S2', 6)}));
  k.skill(Object.assign({}, vs, {slot: 'S2', name: 'Versatile: Block', type: 'block', ctype: 'block', pct: () => P('S2', 7), cd: P('S2', 8)}));
  k.on('matchStart', () => {
    const bq = sim.specActive('block') || sim.specActive('quick'), pr = sim.specActive('power') || sim.specActive('receive');
    if (bq) { k.self('korS2b', 'Block', P('S2', 9), {mode: 'flat'}); sim.addPB(p, 'korS3b', P('S3', 14), {filter: a => a.type === 'block', ref: 'Block'}); }
    if (pr) { k.self('korS2r', 'Receive', P('S2', 10), {mode: 'flat'}); sim.addPB(p, 'korS3r', P('S3', 15), {filter: a => a.type === 'receive', ref: 'Receive'}); }
    // R2: counter bonus
    if (k.has('R2') && sim.counter) {
      k.self('korR2c', 'Power', P('R2', 6));
      // "matching specialty stats": the stat of the specialty that is countered (in the game: Power 5 against a Receive
      // opponent gives Power ATK +20 % and Receive +20 %, buff window 31.10.2026)
      const m = {power: 'Power', quick: 'Quick', block: 'Block', receive: 'Receive'}[HFH.COUNTERS[sim.counterSpec]];
      if (m) k.self('korR2c2', m, P('R2', 7));
    }
  });
  // S3 All-Rounder
  const WR = 'korWR';
  const addWR = n => k.self(WR, 'Basic', P('S3', 2), {max: P('S3', 3), add: n});
  k.on('skillStart', a => {
    if (!sim.specialty) return;
    const mt = HFH.specMatch(sim.specialty, a);
    if (mt) addWR(P('S3', 1));
    if (a.actor === p && a.isUlt && mt) addWR(P('S3', 4));
  });
  const strCheck = () => {
    if (p.sec('Awareness') > P('S3', 8)) k.self('korS3s', 'Strength', P('S3', 9), {dur: {turn: P('S3', 10)}, stackless: true});
    if (p.sec('Reflex') > P('S3', 11)) k.self('korS3p', 'Spirit', P('S3', 12), {dur: {turn: P('S3', 13)}, stackless: true});
  };
  // 4.63.187 (rule korS3Round): the Strength/Spirit check runs at the end of a rally (skill table: once per round) and the buff
  // holds for the next rally; an active one runs out at that moment instead, so it is there every other rally (CC capture
  // 17.11.2026, all 12 rallies). Up to 4.63.186 it was checked at every skill.
  let s3Next = null, s3Had = {s: false, p: false};
  k.on('turnEnd', () => { if (sim.cc.korS3Round === false) return; s3Next = {s: !s3Had.s && p.sec('Awareness') > P('S3', 8), p: !s3Had.p && p.sec('Reflex') > P('S3', 11)}; });
  k.on('turnStart', () => { if (sim.cc.korS3Round === false || !s3Next) return; sim.removeBuff(p, 'korS3s'); sim.removeBuff(p, 'korS3p'); if (s3Next.s) k.self('korS3s', 'Strength', P('S3', 9), {stackless: true}); if (s3Next.p) k.self('korS3p', 'Spirit', P('S3', 12), {stackless: true}); s3Had = {s: s3Next.s, p: s3Next.p}; s3Next = null; });
  k.on('skillStart', a => {
    if (a.actor !== p) return;
    const v = P('S3', 5) + P('S3', 6) * sim.stacks(p, WR);
    k.self('korS3a', ['Awareness', 'Reflex'], v, {dur: {nc: P('S3', 7)}, replace: true});
    // R2 spike power stacks
    if (k.has('R2')) {
      sim.addPB(p, 'korR2s', P('R2', 0), {filter: isSpike, ref: 'Power', max: P('R2', 1) / P('R2', 0), dur: {turn: P('R2', 2)}});
      if (a.isUlt) sim.addPB(p, 'korR2u', P('R2', 3), {filter: isSpike, ref: 'Power', max: P('R2', 4) / P('R2', 3), dur: {turn: P('R2', 5)}});
    }
    // R4: Versatile always critical; Strength/Spirit per Ultimate
    if (r4 && a.skill && a.skill.slot === 'S2') a.forceCrit = true;
    // 4.63.202: at most 4 stacks (buff 57018131 OverlayLimit 4; server, match team2b: never more than 4 at once), the text says 200 % = 5
    if (r4 && a.isUlt) k.self('korR4', ['Strength', 'Spirit'], P('R4', 0), {max: Math.min(4, P('R4', 1) / P('R4', 0)), dur: {turn: P('R4', 2)}, own: k.sim.cc.stackTimers !== false});
    if (sim.cc.korS3Round === false) strCheck();
  });
  k.on('preAction', a => { if (a.actor === p && !a.isSkill && sim.cc.korS3Round === false) strCheck(); });
  // S4 Scoring Machine
  const sm = k.sk('S4');
  if (sm) sm.before = (a) => {
    const bq = sim.specActive('block') || sim.specActive('quick'), pr = sim.specActive('power') || sim.specActive('receive');
    if (bq) { const v = Math.min(P('S4', 4), Math.floor(p.stat('Quick') / P('S4', 2)) * P('S4', 3)); k.self('korSMq', 'Power', v, {dur: {nc: P('S4', 5)}, replace: true}); }
    if (pr) { a.bonus.push({ref: 'Power', pct: P('S4', 6)}); (a.critBonus = a.critBonus || []).push({ref: 'Power', pct: P('S4', 7)}); }
  };
  if (sm) sm.alsoSub = 'quick';
};

// ---------------------------------------------------------------- Sachiro Hirugami (Winter Sports)
K[5702] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  const uw = k.sk('S4'), fus = k.sk('S2');
  // S1: only while he is on the court, the +15 % Basic Stats branch after the ';' too (a test in the game, 02.11.2026)
  k.on('turnStart', () => {
    if (!p.onCourt) return;
    sim.addPB(p, 'hiruS1', P('S1', 1), {filter: a => a.type === 'block', ref: 'Block', max: P('S1', 2)});
    for (const q of sim.players) {
      const bu = q.skills.find(s => s.type === 'block' && s.isUlt()); if (!bu) continue;
      const cdv = sim.cc.cdIsMax ? bu.maxCd() : bu.cdLeft;
      // the cooldown cut only reaches players who started the match on the court with him (test, 02.11.2026: Korai has to start
      // with Hirugami, or he never gets it; the other buffs still work)
      if (cdv > P('S1', 3)) { if (q.startCourt || (sim.cc.hiruCutSubs !== false && bu.ultBase)) for (const u of q.skills.filter(s => s.isUlt() && !(s.noHiruCut && !sim.cc.hwCdCut))) { if (sim.cc.cdIsMax) sim.addCdMod(u, -P('S1', 4), 'Hirugami S1'); else sim.reduceCd(u, P('S1', 4)); } }
      // lasts the whole set ("1 Set(s)" in the game's buff window, 31.10.2026)
      // 4.63.163: the same turn start checks the cooldown again after the cut (Effect Info in the game, 15.11.2026: in rally 1
      // Hirugami had "Ultimate Cooldown Reduced by 4" and "Basic Stats Up 15 %" together; before, the 15 % came one rally later)
      const cd2 = sim.cc.cdIsMax ? bu.maxCd() : bu.cdLeft;
      if (cd2 < P('S1', 5)) k.buff(q, 'hiruS1b', 'Basic', P('S1', 6), {stackless: true});
    }
  });
  // S2 follow-up: when using UW while FUS ready -> DEF tech, FUS on cooldown
  // the DEF Technique counts for this [UNASSAILABLE WALL] already (4.63.163; Stats Info at "Choose Blocker", 15.11.2026: DEF
  // Technique 45 % with the buff in the list, and his block of 377,854 fits 45 %, not 35 %); before, it came after the block
  if (uw) uw.before = a => { if (fus && fus.cdLeft <= 0) { k.self('hiruFUS', 'DefTech', P('S2', 2), {dur: {nc: P('S2', 3)}, stackless: true}); fus.cdLeft = fus.maxCd(); } if (sim.lastOppSpike && sim.lastOppSpike.crit) k.self('hiruUWr', 'Reflex', P('S4', 2), {dur: {touch: 1}, stackless: true}); };
  // S3 Role Swap. In the game's buff window (video 01.11.2026) the consumed stacks give "Role Swap" for the next scoring
  // turn only, and its value follows the stacks of the last turn (40 % after 8 touches, 30 % after 6), it does not
  // add up over the match. A double or triple block counts as one touch.
  sim.hiruTech = sim.hiruTech || 0;
  k.on('action', a => { if (p.onCourt && !(a.type === 'block' && a.blockers && a.blockers[0] !== a.actor)) k.self('hiruRS', 'Block', P('S3', 2), {max: 99}); });
  // Only the players on the court when the stacks are consumed get the buffs: in the video the four players who came in
  // after rally 1 had none of them in rally 2 (Oikawa at 4:05: Reflex 4.8 %, Spirit 43.2 %, DEF Technique 6 %; Kuroo no
  // Role Swap in his buff list), Korai had "Role Swap" +40 % ATK/DEF Technique.
  sim.hiruTechOn = sim.hiruTechOn || new Set();
  k.on('turnEnd', () => {
    const n = sim.stacks(p, 'hiruRS'); sim.hiruTech = 0; sim.hiruTechOn = new Set(); if (!n) return; sim.removeBuff(p, 'hiruRS');
    sim.hiruTech = Math.min(P('S3', 5), Math.floor(n / P('S3', 3)) * P('S3', 4)); sim.hiruTechOn = new Set(sim.court());
    if (k.has('R4')) for (const q of sim.court()) { k.buff(q, 'hiruR4r', 'Reflex', P('R4', 4) * n, {dur: {turn: 2}, replace: true}); k.buff(q, 'hiruR4s', 'Spirit', P('R4', 5) * n, {dur: {turn: 2}, replace: true}); }
  });
  if (!sim.hiruTechAura) { sim.hiruTechAura = true; sim.aura({stat: 'AtkTech', val: () => sim.hiruTech, on: q => sim.hiruTechOn.has(q)}); sim.aura({stat: 'DefTech', val: () => sim.hiruTech, on: q => sim.hiruTechOn.has(q)}); }
  k.on('matchStart', () => { if (uw) { if (sim.cc.cdIsMax) sim.addCdMod(uw, -P('S3', 6), 'Hirugami S3'); else sim.reduceCd(uw, P('S3', 6)); } });
  // R2
  if (k.has('R2')) {
    k.on('oppSpike', e => { if (e.crit && p.onCourt) { if (uw) sim.reduceCd(uw, P('R2', 0)); k.self('hiruR2', 'Spirit', P('R2', 1), {dur: {nc: P('R2', 2)}, stackless: true}); } });
    k.skill({slot: 'R2', name: 'Jump Float Serve', type: 'serve', pct: () => P('R2', 3), cd: 6, after: () => { sim.opp.noMoraleTurns = P('R2', 5); }});
  }
  // R4 multi-block: counts for the block he takes part in, not only for the next ones (test videos 03.11.2026: Kuroo's first
  // block of a rally with Hirugami and a Lv1 partner gave exactly the 289,922 of a replay in which the buffs were already in
  // the buff window, 10,010 against 13,440 Block; with strong partners +36 % against weak ones). Up to 4.47 after the block.
  if (k.has('R4')) k.on('blockStart', e => {
    if (e.multi < 2 || !e.blockers.includes(p)) return;
    for (const q of sim.players) if (HFH.hasBlockSkill(q)) k.buff(q, 'hiruR4b', 'Basic', P('R4', 0), {dur: {turn: P('R4', 2)}, stackless: true});
    for (const q of sim.frontRow()) k.buff(q, 'hiruR4f', 'BlockQuick', P('R4', 1), {mode: 'flat', dur: {turn: P('R4', 2)}, stackless: true});
  });
};

// ---------------------------------------------------------------- Toru Oikawa (School Festival)
K[5501] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  sim.attackTempo = 0; sim.tempoGained = 0;
  const gainTempo = n => { const before = sim.attackTempo; sim.attackTempo = Math.min(sim.cc.tempoCap !== false ? P('S1', 7) : 99, sim.attackTempo + n); sim.tempoGained += n; if (k.has('R2')) for (const q of sim.court().filter(q => q.role === 'S')) k.buff(q, 'oiR2t', ['Set', 'Serve'], P('R2', 3), {max: P('R2', 4) / P('R2', 3), add: n, dur: {nc: P('R2', 5)}}); };
  k.self('oiS1', 'Set', P('S1', 1));
  // Inspired
  k.on('turnStart', () => {
    if (!p.onCourt) return;
    const d = sim.atSlot(HFH.C.DIAG[p.slot]);
    if (d && !d.isLibero) d.st.inspired = true;
  });
  // [Inspired] ends when the inspired player leaves the court, and also when Oikawa himself is substituted out
  // (a test in the game, 02.11.2026: the diagonal player lost the buff when Oikawa went to the bench)
  k.on('subOut', e => { if (e.p === p) { for (const q of sim.players) q.st.inspired = false; } else e.p.st.inspired = false; });
  const insp = q => q.onCourt && q.st.inspired;
  k.aura({stat: 'Awareness', val: P('S1', 2), who: insp}); k.aura({stat: 'Reflex', val: P('S1', 3), who: insp}); k.aura({stat: 'Basic', val: P('S1', 4), who: insp});
  k.aura({stat: 'Awareness', val: () => Math.min(P('S1', 7), sim.attackTempo) * P('S1', 6), who: q => q.onCourt});
  k.on('action', a => {
    if (insp(a.actor)) gainTempo(P('S1', 5));
    if (p.onCourt && a.isUlt) gainTempo(P('S1', 8));
    // R2 "when your side's players perform exceptionally, Synchronized Pass's cooldown decreases by 1 net crossing". Rule oiR2:
    // 'act' = every critical action of a teammate (up to 4.63.194), 'nc' = at most once per net crossing (TEST)
    if (k.has('R2') && a.crit && a.actor !== p) { const sp = k.sk('S4'); const mode = sim.cc.oiR2 || 'act';
      if (sp && (mode !== 'nc' || sim.oiR2nc !== sim.ncTotal)) { sim.oiR2nc = sim.ncTotal; sim.reduceCd(sp, P('R2', 1)); } }
  });
  // S3 Control Tower
  sim.leading = 0;
  const leadAw = [0, P('S3', 7), P('S3', 7) + P('S3', 9), P('S3', 7) + P('S3', 9) + P('S3', 11), P('S3', 7) + P('S3', 9) + P('S3', 11) + P('S3', 13)];
  k.aura({stat: 'Awareness', val: () => leadAw[Math.min(4, sim.leading)], who: q => true});
  k.aura({stat: 'Strength', val: () => Math.min(P('S3', 15), sim.leading * P('S3', 14)), who: q => q === p});
  k.on('preAction', a => {
    if (!p.onCourt || a.type !== 'spike') return;
    if (sim.attackTempo >= P('S3', 1)) {
      const n = sim.attackTempo; sim.attackTempo = 0;
      sim.leading = Math.min(P('S3', 3), sim.leading + P('S3', 2));
      a.bonus.push({ref: a.stat, pct: P('S3', 5) * n / P('S3', 4)});
    }
  });
  k.on('score', e => { if (sim.leading >= P('S3', 16) && e.scorer && insp(e.scorer)) for (const s of p.skills) sim.resetCd(s); });
  // S2 serve bonus at 4 Leading
  const ps = k.sk('S2'); if (ps) ps.before = a => { if (sim.leading >= P('S2', 2)) a.bonus.push({ref: 'Serve', pct: P('S2', 3)}); };
  // S4 Synchronized Pass
  let firstSP = true;
  const sp = k.sk('S4'); if (sp) sp.after = a => {
    sim.oppDebuff('back', 'oiRecv', P('S4', 3));
    if (a.extra.target && insp(a.extra.target)) sim.oppDebuff('front', 'oiBlock', P('S4', 5));
    if (firstSP) { firstSP = false; gainTempo(P('S4', 6)); }
  };
  // R2 / R4
  if (k.has('R2')) { k.self('oiR2', 'Strength', P('R2', 0)); k.on('preAction', a => { if (a.actor === p) a.forceCrit = true; }); }
  if (k.has('R4')) {
    k.self('oiR4', 'Strength', P('R4', 0));
    const f = P('R4', 1) / 100, cap = P('R4', 2);
    for (const st of ['Power', 'Quick', 'Set', 'Serve']) k.aura({stat: st, mode: 'flat', val: () => Math.min(cap, f * p.stat(st)), who: q => insp(q) && q !== p});
    k.aura({stat: 'Awareness', val: () => f * p.sec('Awareness'), who: q => insp(q) && q !== p});
    k.aura({stat: 'Strength', val: () => Math.min(P('R4', 3), f * p.sec('Strength')), who: q => insp(q) && q !== p});
    k.aura({stat: 'AtkTech', val: () => Math.min(P('R4', 4), f * p.sec('AtkTech')), who: q => insp(q) && q !== p});
  }
};

// ---------------------------------------------------------------- Hajime Iwaizumi (School Festival)
K[5502] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('iwS1p', 'Power', P('S1', 1)); k.self('iwS1r', 'Receive', P('S1', 2));
  k.on('turnStart', () => { if (p.sec('Awareness') > P('S1', 3)) k.self('iwS1x', 'Receive', P('S1', 4), {dur: {turn: P('S1', 5)}, stackless: true}); });
  const bb = k.sk('S2'); if (bb) bb.before = a => { if (sim.rng() < 0.5) a.bonus.push({ref: 'Power', pct: P('S2', 2)}); };
  k.aura({stat: 'Strength', val: P('S3', 1), who: q => q.onCourt, when: () => p.onCourt});
  if (k.has('R2')) k.aura({stat: 'Strength', val: P('R2', 0), who: q => q.onCourt, when: () => p.onCourt});
  k.on('skillStart', a => { if (a.actor === p) k.self('iwS3a', 'Awareness', P('S3', 2), {max: P('S3', 3)}); });
  const dr = k.sk('S4');
  if (dr) dr.after = a => {
    k.self('iwS3dr', 'Receive', 0, {dur: {turn: P('S3', 5)}, stackless: true});
    sim.addPB(p, 'iwS3pen', -P('S3', 4), {filter: x => x.type === 'receive', ref: 'Receive', dur: {turn: P('S3', 5)}, stackless: true});
    sim.resetCd(dr);
    k.self('iwS4r', 'Reflex', P('S4', 2) / 100 * p.sec('Awareness'), {dur: {nc: P('S4', 3)}, replace: true});
    k.self('iwS4s', 'Spirit', P('S4', 4), {max: P('S4', 5), dur: {turn: P('S4', 6)}, own: k.sim.cc.stackTimers !== false});
    if (k.has('R2')) { for (const q of sim.court()) sim.heal(q, P('R2', 1), 'Iwaizumi'); sim.addMorale(P('R2', 2)); }
    if (k.has('R4')) k.self('iwR4', 'Receive', P('R4', 0), {max: P('R4', 1), dur: {turn: P('R4', 2)}, own: k.sim.cc.stackTimers !== false});
  };
  if (k.has('R4')) k.aura({stat: 'Spirit', val: () => Math.min(P('R4', 6), Math.max(0, p.sec('Awareness') - P('R4', 3)) * P('R4', 5) / P('R4', 4)), who: q => q === p});
};

// ---------------------------------------------------------------- Akira Kunimi (Sports Festival)
K[5401] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('kuS1', 'Power', P('S1', 1));
  k.aura({stat: 'Power', val: P('S1', 3), who: q => q === p && q.stamina < P('S1', 2)});
  k.on('turnEnd', () => {
    if (p.onCourt && p.maxStamina > P('S1', 4)) { p.maxStamina -= P('S1', 5); sim.heal(p, P('S1', 6), 'Kunimi S1'); }
    if (k.has('R4')) { sim.heal(p, P('R4', 5), 'Kunimi R4'); if (p.stamina < P('R4', 6)) sim.heal(p, P('R4', 7), 'Kunimi R4'); }
    // R2 from the bench; behind the libero too with rule liberoBench (up to 4.56 not)
    if (k.has('R2') && !p.onCourt && (!p.replaced || sim.cc.liberoBench)) for (const q of sim.court()) sim.heal(q, P('R2', 2), 'Kunimi R2');
  });
  // Conserving Strength
  let lastDrain = 0, gainedThisRound = 0;
  k.on('turnStart', () => { gainedThisRound = 0; });
  k.on('action', () => {
    if (!p.onCourt) { lastDrain = sim.drainTotal || 0; return; }
    const d = (sim.drainTotal || 0) - lastDrain; const n = Math.floor(d / P('S1', 7));
    if (n > 0) { lastDrain += n * P('S1', 7); const g = Math.min(n, P('S1', 11) - gainedThisRound); if (g > 0) { gainedThisRound += g; k.self('kuCS', 'Awareness', P('S1', 9), {max: P('S1', 10), add: g}); } }
  });
  // S3 Full Potential
  k.on('heal', e => {
    const ok = k.has('R2') ? (p.onCourt && sim.court().includes(e.p)) : e.p === p;
    if (ok && e.n > 0) k.self('kuS3', 'Power', P('S3', 1), {max: Math.round(P('S3', 2) / P('S3', 1))});
  });
  const bs = k.sk('S4');
  let dm = false, resets = 0;
  k.on('turnStart', () => {
    if (p.maxStamina <= P('S3', 3) && !dm) { dm = true; resets = 0; if (bs) bs.baseCd = P('S3', 4); }
  });
  k.aura({stat: 'Strength', val: () => dm ? Math.min(P('S3', 8), Math.max(0, p.sec('Awareness') - P('S3', 5)) * P('S3', 7) / P('S3', 6)) : 0, who: q => q === p});
  if (bs) {
    bs.before = a => { if (p.stamina > P('S4', 3)) a.bonus.push({ref: 'Power', pct: P('S4', 4)}); };
    bs.after = () => {
      if (dm && resets < P('S3', 9)) { resets++; sim.resetCd(bs); }
      if (dm && k.has('R2')) { for (const q of sim.court()) sim.heal(q, P('R2', 0), 'Kunimi R2'); const low = sim.court().slice().sort((a, b) => a.stamina - b.stamina)[0]; if (low) sim.heal(low, P('R2', 1), 'Kunimi R2'); }
    };
  }
  // S2 Targeted Defense
  const td = k.sk('S2'); if (td) td.after = () => { for (const q of sim.court()) k.buff(q, 'kuTD', 'Basic', P('S2', 2), {dur: {nc: P('S2', 3)}, stackless: true}); };
  // R4
  if (k.has('R4')) {
    // "in the formation": also from the bench after his substitution (a test in the game, 02.11.2026)
    k.aura({stat: 'Basic', val: P('R4', 0), who: () => true, bench: true});
    k.on('matchStart', () => { if (p.onCourt && p.maxStamina > P('R4', 1)) { const red = p.maxStamina - P('R4', 1); p.maxStamina = P('R4', 1); p.stamina = Math.min(p.stamina, p.maxStamina); k.self('kuR4s', 'Strength', Math.min(P('R4', 4), red / P('R4', 2) * P('R4', 3))); } });
  }
};

// ---------------------------------------------------------------- Ryunosuke Tanaka (SSR)
K[1105] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  let powerSpikes = 0, spikes = 0, r4done = false;
  const firstN = k.has('R2') ? P('R2', 1) : P('S1', 1);
  k.on('preAction', a => {
    if (a.actor !== p || !isPower(a)) return;
    if (powerSpikes < firstN) a.bonus.push({ref: 'Power', pct: P('S1', 2)});
    a.bonus.push({ref: 'Power', pct: P('S3', 1)});
  });
  k.on('action', a => { if (a.actor === p && isSpike(a)) { spikes++; if (isPower(a)) powerSpikes++; } });
  const sic = k.sk('S4');
  if (sic) sic.before = a => { if (spikes === 0) a.bonus.push({ref: 'Power', pct: P('S4', 4)}); };
  const ts = k.sk('S2'); if (ts) ts.before = () => k.self('taS2', 'Reflex', P('S2', 2), {dur: {touch: 1}, stackless: true});
  if (k.has('R4')) k.on('score', e => {
    if (r4done || e.scorer !== p || !e.action || !e.action.skill || e.action.skill.slot !== 'S4') return;
    r4done = true; for (const q of sim.players) k.buff(q, 'taR4', 'Power', P('R4', 0));
    sim.L('Tanaka R4: +40 % Power ATK fürs Team');
  });
};

// ---------------------------------------------------------------- Shinji Watari (SR libero)
K[1207] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('waS1', ['Save', 'Receive'], P('S1', 1));
  k.on('preAction', a => { if (a.actor === p && a.type === 'receive' && a.opp && a.opp.sub === 'quick') a.bonus.push({ref: 'Receive', pct: P('S3', 1)}); });
  const cr = k.sk('S4');
  const str = () => (P('S4', 2) || 10) + (k.has('R4') ? P('R4', 0) : 0);
  if (cr) cr.after = a => {
    const v = k.has('R4') ? P('R4', 0) : 0;
    if (v) for (const q of sim.players) sim.addBuff(q, 'waR4', 'Strength', v, {dur: {turn: 1}, stackless: true});
  };
  k.on('receiveEnd', e => { if (e.a.actor === p && e.a.isUlt && e.quality === 'PERFECT') for (const q of sim.players) sim.addBuff(q, 'waS4', 'Strength', 10, {dur: {turn: 1}, stackless: true}); });
  if (k.has('R2')) k.on('preAction', a => { if (p.onCourt && a.type === 'receive' && a.actor.back) a.bonus.push({ref: 'Receive', pct: P('R2', 0)}); });
};

})(typeof window !== 'undefined' ? window : globalThis);

// ---- kits_core2.js
/* HFH Simulator – hand-written kits (core team, part 2). */
(function (root) {
'use strict';
const HFH = root.HFH, K = HFH.KITS;
const isSpike = HFH.isSpike, isPower = HFH.isPower, isQuick = HFH.isQuick;

// ---------------------------------------------------------------- Kanji Koganegawa (Sports Festival)
K[5402] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('koS1', 'Set', P('S1', 1));
  sim.fiw = sim.fiw || 0;
  const addFIW = n => { sim.fiw = Math.min(P('S3', 4), sim.fiw + n); };
  k.on('action', a => {
    if (!p.onCourt) return;
    if (a.type === 'serve') { k.buff(a.actor, 'koS1aw', 'Awareness', P('S1', 2), {stackless: true}); addFIW(P('S1', 5) + (a.isSkill ? P('S1', 6) : 0)); }
    if (a.type === 'block' && a.isSkill) addFIW(P('S3', 3));
  });
  k.on('blockEnd', e => { if (!p.onCourt || e.multi < 2) return; addFIW(P('S3', 3)); sim.koNextSet = true; });
  k.on('preAction', a => { if (a.type === 'set' && sim.koNextSet) { sim.koNextSet = false; k.buff(a.actor, 'koS1set', 'Awareness', P('S1', 7), {dur: {touch: 1}, stackless: true}); k.buff(a.actor, 'koS1set2', 'Set', P('S1', 8), {dur: {touch: 1}, stackless: true}); } });
  // S2 Short Set
  const ss = k.sk('S2');
  if (ss) ss.after = a => { const t = a.extra.target; if (t) { k.buff(t, 'koSS', 'Awareness', P('S2', 2), {dur: {nc: P('S2', 4)}, stackless: true}); k.buff(t, 'koSS2', 'PowerQuick', P('S2', 3), {dur: {nc: P('S2', 4)}, stackless: true}); } sim.addMorale(P('S2', 5)); };
  // S3 thresholds
  k.on('turnStart', () => {
    if (!p.onCourt) return;
    for (const q of sim.court()) if (q.sec('Reflex') > P('S3', 1)) k.buff(q, 'koS3t', ['AtkTech', 'DefTech'], P('S3', 2), {dur: {turn: 1}, stackless: true});
    if (sim.fiw > P('S3', 8)) for (const q of sim.frontRow()) k.buff(q, 'koS3b', 'Block', Math.min(P('S3', 10), P('S3', 9) / 100 * p.stat('Block')), {mode: 'flat', dur: {turn: 1}, stackless: true});
  });
  k.aura({stat: 'Awareness', val: P('S3', 6), who: q => q.onCourt, when: () => p.onCourt && sim.fiw > P('S3', 5)});
  k.aura({stat: 'Reflex', val: P('S3', 6), who: q => q.onCourt, when: () => p.onCourt && sim.fiw > P('S3', 5)});
  k.aura({stat: 'Awareness', val: P('S3', 7), who: q => q === p, when: () => sim.fiw > P('S3', 5)});
  k.aura({stat: 'Reflex', val: P('S3', 7), who: q => q === p, when: () => sim.fiw > P('S3', 5)});
  k.on('action', () => {
    if (!p.onCourt || sim.fiw <= P('S3', 11)) return;
    for (const q of sim.players) {
      if (q.sec('Awareness') > P('S3', 12)) k.buff(q, 'koS3str', 'Strength', P('S3', 13), {stackless: true});
      if (q.sec('Reflex') > P('S3', 15)) k.buff(q, 'koS3spi', 'Spirit', P('S3', 16), {stackless: true});
    }
  });
  // S4 High Wall
  const hw = k.sk('S4');
  // Hirugami S1's cooldown cut reaches High Wall unless rule hwCdCut is off (4.63.198: server captures, High Wall every 8 net
  // crossings at the first teammate block Ult). From 4.55 to 4.63.197 it was off after the Kuroo-Blocks video (03.11.2026), where
  // only about every 2nd Ult of Kuroo had it: the rest went to Hirugami's Ults (rule blockUltRand).
  if (hw) hw.noHiruCut = true;
  if (hw) {
    hw.before = a => { if (a.multi >= 2) k.self('koHWr', 'Reflex', P('S4', 2), {dur: {touch: 1}, stackless: true}); };
    k.on('skillStart', a => { if (a.actor !== p && a.type === 'block' && a.isUlt && p.onCourt && hw.cdLeft <= 0) { a.bonus.push({ref: 'Block', pct: P('S4', 3)}); hw.cdLeft = hw.maxCd(); onHWcd(); } });
    if (k.has('R4')) hw.cond = () => true;
  }
  const onHWcd = () => { if (k.has('R2')) { if (ss) sim.reduceCd(ss, P('R2', 2)); sim.heal(p, P('R2', 3), 'Koganegawa R2'); } };
  if (hw) { const prev = hw.after; hw.after = (a, s) => { if (prev) prev(a, s); onHWcd(); }; }
  if (k.has('R4') && hw) k.on('turnStart', () => { hw.baseCd = p.front ? P('R4', 0) : 12; });
  // R2
  if (k.has('R2')) {
    k.on('oppReceive', e => { if (p.onCourt && !e.perfect) sim.oppDebuff('all', 'koR2', P('R2', 1)); });
    k.skill({slot: 'R2', name: 'Jump Serve (R2)', type: 'serve', pct: () => P('R2', 4), cd: 6, after: () => { for (const q of sim.players) k.buff(q, 'koR2d', 'DefTech', P('R2', 5), {stackless: true}); }});
  }
  // R4 Ultimate users
  // R4 works only while he is on the court (a player waiting on the bench gives nothing; a test in the game, 02.11.2026)
  // The Strength/Spirit do not count for the Ultimate that triggers them (rule koR4Ult, 4.55): Kuroo's crit Ults with
  // Koganegawa on the court (Kuroo-Blocks video and "1 bad blocker, Kuroo and Hirugami", 03.11.2026) fit without them, with
  // +45 % Spirit they would be ~18 % higher; the replicas of the CC videos 01.11 and 02.11.2026 come closer to the scores too
  if (k.has('R4')) k.on('skillStart', a => {
    if (!a.isUlt || !p.onCourt || !sim.cc.koR4Ult) return;
    const v = Math.min(P('R4', 2), sim.fiw * P('R4', 1)) + (HFH.hasBlockSkill(a.actor) ? P('R4', 3) : 0);
    k.buff(a.actor, 'koR4', ['Strength', 'Spirit'], v, {dur: {touch: 1}, replace: true});
  });
};

// ---------------------------------------------------------------- Koshi Sugawara (After-School)
K[5102] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('suS3', 'Set', P('S3', 1));
  // S1 support: only while he is on the court, the Receive part after the ';' too (a test in the game, 02.11.2026)
  k.on('preAction', a => {
    if (!p.onCourt) return;
    const q = a.actor;
    if (a.type === 'block' && a.isSkill && q.front) { const tot = sim.frontRow().filter(x => x !== q).reduce((s, x) => s + x.stat('Block'), 0); k.buff(q, 'suS1b', 'Block', Math.min(P('S1', 2), P('S1', 1) / 100 * tot), {mode: 'flat', dur: {nc: P('S1', 3)}, replace: true}); }
    if (a.type === 'receive' && q.back) { const tot = sim.backRow().filter(x => x !== q).reduce((s, x) => s + x.stat('Receive'), 0); k.buff(q, 'suS1r', 'Receive', Math.min(P('S1', 5), P('S1', 4) / 100 * tot), {mode: 'flat', dur: {nc: P('S1', 6)}, replace: true}); }
  });
  // S2 Ambush Serve
  const as = k.sk('S2'); if (as) as.after = () => { sim.addMorale(P('S2', 2)); for (const q of sim.court()) k.buff(q, 'suAS', 'Basic', P('S2', 3), {dur: {turn: P('S2', 4)}, stackless: true}); };
  // S3 first entry: "your side's players" means the bench too (Video2, 03.11.2026: Oikawa ScF came in for rally 3 with 75
  // stamina and Basic Stats +16 %, halved on the bench when Sugawara came in after rally 1, then the heals)
  let healTurns = 0;
  const enter = () => {
    for (const q of sim.players) {
      const lost = Math.floor(q.stamina * P('S3', 2) / 100);
      sim.drain(q, lost);
      k.buff(q, 'suS3b', 'Basic', Math.floor(lost / P('S3', 3)) * P('S3', 4), {stackless: true, replace: true});
    }
    healTurns = P('S3', 6);
    sim.L(`Sugawara S3: Ausdauer halbiert, Grundwerte-Bonus vergeben`);
  };
  k.on('matchStart', () => { if (p.onCourt) enter(); });
  k.on('subIn', e => { if (e.p === p && e.first) enter(); });
  // the 4 rounds of healing only while he is on the court: after he went to the bench after rally 1 there was no more
  // healing in rounds 2 to 4 (a test in the game, 02.11.2026); while he is on the court the bench gets them too (Video2)
  k.on('turnEnd', () => { if (healTurns > 0) { healTurns--; if (p.onCourt) for (const q of sim.players) sim.heal(q, P('S3', 5), 'Sugawara S3'); } });
  // S4 Confirmed Signal
  const cs = k.sk('S4'); if (cs) cs.after = a => { const t = a.extra.target; if (t) k.buff(t, 'suCS', 'AtkTech', P('S4', 3), {dur: {nc: P('S4', 4)}, stackless: true}); };
  // R2
  if (k.has('R2')) {
    k.on('action', a => { if (a.actor === p && p.stamina < P('R2', 0)) sim.heal(p, P('R2', 1), 'Sugawara R2'); });
    k.on('score', e => { if (p.onCourt && e.scorer) { sim.heal(e.scorer, P('R2', 2), 'Sugawara R2'); k.buff(e.scorer, 'suR2', ['Awareness', 'Reflex'], P('R2', 3), {max: P('R2', 5)}); } });
  }
  // R4
  if (k.has('R4')) {
    k.aura({stat: 'Basic', val: P('R4', 0), who: () => true, when: () => p.onCourt});
    // ATK Technique on our points and the DEF Technique parts also come while he sits on the bench (test, 02.11.2026: "Suga buffs
    // from bench Attack tech", "ja die def tech"); only the Basic Stats need him on the court
    // 4.63.201: every stack runs out on its own after 8 net crossings (rule stackTimers; server, match team2b: buff 51025421
    // +4 % at the end of a won rally, -4 % 8 crossings later; at Korai's Ult spikes always exactly 1 stack, the simulator
    // had 3 because each new point restarted the timer of all of them)
    const own = sim.cc.stackTimers !== false;
    k.on('score', () => { for (const q of sim.players) k.buff(q, 'suR4a', 'AtkTech', P('R4', 1), {max: P('R4', 3), dur: {nc: P('R4', 2)}, own}); });
    k.on('concede', () => { for (const q of sim.players) k.buff(q, 'suR4d', 'DefTech', P('R4', 4), {max: P('R4', 6), dur: {nc: P('R4', 5)}, own}); });
    // rule suR4eLoss (TEST 17.11.2026): the extra DEF Technique for a short rally belongs to the "lose a point" clause
    // (server: no such DEF Technique on Kuroo's and Hirugami's blocks in six won matches)
    k.on('turnEnd', e => { if (sim.cc.suR4eLoss && e && e.winner === 'us') return; if (sim.ncRally <= P('R4', 7)) for (const q of sim.players) k.buff(q, 'suR4e', 'DefTech', P('R4', 8), {max: P('R4', 10), dur: {nc: P('R4', 9)}, own}); });
  }
};

// ---------------------------------------------------------------- Tetsuro Kuroo (Fireworks Festival)
K[5302] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  const sameRow = q => q.onCourt && p.onCourt && q !== p && (q.front === p.front);
  // S1 "players in the same row gain 30% Spirit": Kuroo himself too (the Kuroo-Blocks test video 03.11.2026: "Spirit Up – TETSURO
  // KUROO (Fireworks Festival) – Increases your front row players' Spirit by 30%" in Kuroo's own buff list, Spirit +122.2 %)
  k.aura({stat: 'Spirit', val: P('S1', 1), who: q => q.onCourt && p.onCourt && q.front === p.front});
  k.on('preAction', a => { if (sim.kuNext && sim.kuNext.type === a.type && a.actor !== p) { a.bonus.push({ref: a.stat, pct: P('S1', 2)}); sim.kuNext = null; } });
  // S3 Spirit from his last touch does not count for his own next touch (rule kuS3Spirit, 4.55). Multiblock videos 03.11.2026,
  // Kuroo leads every block: the 2nd block of a rally shows "Spirit +100 %" from his 1st block in the Stats Info, but its number
  // fits only with the Spirit of the 1st block (strong partners 6 blocks, Aone + Lv1 7, Hirugami + Lv1 5, Kuroo-Blocks video 4;
  // typical error x1.06-1.10 instead of x1.2-1.35). The buff is taken off before his touch and set again after it (action).
  // Reflex (crit chance): no test, so it still counts.
  k.on('preAction', a => { if (a.actor === p && !sim.cc.kuS3Spirit) sim.removeBuff(p, 'kuS3s'); });
  // 4.63.187 (rule kuS3Pre): the S3 Reflex/Spirit is set when he touches the ball and counts for that touch already (CC capture
  // 17.11.2026: crit = 1.5 + Spirit with his +100 % at all 17 blocks, also at the first block of a rally)
  const kuS3Set = () => {
    const others = sim.court().filter(sameRow);
    k.self('kuS3r', 'Reflex', Math.min(P('S3', 2), others.reduce((s, q) => s + q.sec('Reflex') * P('S3', 1) / 100, 0)), {replace: true, stackless: true, dur: {turn: sim.cc.kuS3Turns || 1}});
    k.self('kuS3s', 'Spirit', Math.min(P('S3', 4), others.reduce((s, q) => s + q.sec('Spirit') * P('S3', 3) / 100, 0)), {replace: true, stackless: true, dur: {turn: sim.cc.kuS3Turns || 1}});
  };
  k.on('preAction', a => { if (a.actor === p && sim.cc.kuS3Pre !== false && sim.cc.kuS3Spirit) kuS3Set(); });
  k.on('action', a => {
    if (a.actor !== p) return;
    sim.kuNext = {type: a.type};
    if (a.crit) sim.oppDebuff(sim.rng() < 0.5 ? 'front' : 'back', 'kuEnrage', 8);
    // S3 Reflex/Spirit from same row
    const others = sim.court().filter(sameRow);
    // they last until the end of the scoring turn: the buff window of the Kuroo-Blocks video (03.11.2026, first block) lists
    // "Spirit Up - TETSURO KUROO (Fireworks Festival) - Increases Spirit by 54% - 1 Scoring Turn(s)" (4.55; up to 4.54 they
    // stayed until his next touch, so late in a match he carried the 100 % cap from rally to rally)
    k.self('kuS3r', 'Reflex', Math.min(P('S3', 2), others.reduce((s, q) => s + q.sec('Reflex') * P('S3', 1) / 100, 0)), {replace: true, stackless: true, dur: {turn: sim.cc.kuS3Turns || 1}});
    k.self('kuS3s', 'Spirit', Math.min(P('S3', 4), others.reduce((s, q) => s + q.sec('Spirit') * P('S3', 3) / 100, 0)), {replace: true, stackless: true, dur: {turn: sim.cc.kuS3Turns || 1}});
    if (k.has('R2')) sim.kuSpike = {flat: Math.min(P('R2', 1), P('R2', 0) / 100 * p.stat('Block'))};
  });
  k.on('preAction', a => {
    if (a.type === 'spike' && sim.kuSpike && a.actor !== p) {
      k.buff(a.actor, 'kuR2', 'PowerQuick', sim.kuSpike.flat, {mode: 'flat', dur: {touch: 1}, replace: true});
      if (a.actor.back) k.buff(a.actor, 'kuR2t', 'AtkTech', P('R2', 2), {dur: {nc: P('R2', 3)}, stackless: true});
      sim.kuSpike = null;
    }
  });
  k.aura({stat: 'AtkTech', val: P('S3', 5), who: q => true, when: () => p.front});
  k.aura({stat: 'DefTech', val: P('S3', 7), who: q => true, when: () => p.back});
  sim.addPB(p, 'kuS3b', P('S3', 6), {filter: a => a.type === 'block' && p.front, ref: 'Block'});
  sim.addPB(p, 'kuS3rc', P('S3', 8), {filter: a => a.type === 'receive' && p.back, ref: 'Receive'});
  const pr = k.sk('S2'); if (pr) pr.critBonus = null, pr.before = a => { (a.critBonus = a.critBonus || []).push({ref: 'Receive', pct: P('S2', 2)}); };
  const db = k.sk('S4');
  k.on('blockEnd', e => {
    if (!e.acts.some(a => a.actor === p && a.skill === db)) return;
    if (e.quality === 'PERFECT') for (const q of sim.players) k.buff(q, 'kuDB', 'Basic', P('S4', 2), {dur: {nc: P('S4', 3)}, stackless: true});
    else if (e.res === 'touch') sim.nextReceiveSafe = true;
  });
  if (k.has('R4')) {
    k.self('kuR4', 'DefTech', P('R4', 3)); k.aura({stat: 'DefTech', val: P('R4', 4), who: q => q === p && p.back});
    k.on('action', a => { if (a.actor === p && a.type === 'serve') { for (const q of sim.players) k.buff(q, 'kuR4s', 'PowerQuick', P('R4', 0), {dur: {turn: P('R4', 2)}, stackless: true}); for (const q of sim.backRow()) k.buff(q, 'kuR4r', 'Receive', P('R4', 1), {dur: {turn: P('R4', 2)}, stackless: true}); } });
  }
};

// ---------------------------------------------------------------- Takanobu Aone (Blazing Beach)
K[5203] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('aoS1', 'Reflex', P('S1', 1));
  k.aura({stat: 'Block', val: P('S1', 3), who: q => q === p && p.stamina < P('S1', 2)});
  k.aura({stat: 'Serve', val: P('S1', 3), who: q => q === p && p.stamina < P('S1', 2)});
  // S1 multi-block bonus: also when he only jumps with another leader, the bonus (his Block x 20 % per teammate with a Block
  // skill in the block) goes into that block (test video 03.11.2026, Kuroo with Aone BB and a Lv1 partner against two Lv1
  // partners: Ult with crit +11.6 % per point of Kuroo's Block, normal block with crit +24 %; this rule gives +11 % and +28 %)
  k.on('preAction', a => {
    if (a.type !== 'block' || !(a.multi >= 2) || !a.blockers || !a.blockers.includes(p)) return;
    const n = a.blockers.filter(q => q !== p && HFH.hasBlockSkill(q)).length; if (!n) return;
    if (a.actor === p) a.bonus.push({ref: 'Block', pct: P('S1', 5) * n / P('S1', 4)});
    else a.bonus.push({flat: p.stat('Block') * P('S1', 5) * n / P('S1', 4) / 100});
  });
  // S2 leave-court team buff
  let usedRJS = false;
  const rjs = k.sk('S2'); if (rjs) rjs.after = () => { usedRJS = true; };
  k.aura({stat: 'AtkTech', val: () => P('S2', 3) + (sim.stacks(p, 'aoRB') >= P('S2', 4) ? P('S2', 5) : 0), who: () => true, when: () => usedRJS && !p.onCourt});
  k.aura({stat: 'DefTech', val: () => P('S2', 3) + (sim.stacks(p, 'aoRB') >= P('S2', 4) ? P('S2', 5) : 0), who: () => true, when: () => usedRJS && !p.onCourt});
  // S3 Lock Down -> Resilient Block. Every opponent counts his own stacks (4.41; up to 4.40 one pool): the six opponents
  // start with 1 each when Aone starts on the court, so the first spike of each of the five attackers gives a stack. That
  // is how a friend's run (video 02.11.2026) had the full +15 % ATK/DEF Technique after Aone left in the 3rd rally.
  let r2reset = false, lastAtk = -1;
  const locks = [0, 0, 0, 0, 0, 0];
  const sab = k.sk('S4');
  const gainRB = () => {
    k.self('aoRB', 'Reflex', P('S3', 5), {max: P('S3', 6)});
    const n = sim.stacks(p, 'aoRB');
    if (sab) { if (n >= P('S3', 13)) sab.baseCd = P('S3', 14); else if (n >= P('S3', 9)) sab.baseCd = P('S3', 10); }
    if (k.has('R2') && !r2reset && n >= P('R2', 2) && sab) { r2reset = true; sim.resetCd(sab); }
  };
  const addLock = i => { if (i < 0) return; locks[i]++; if (locks[i] >= P('S3', 3)) { locks[i] = 0; gainRB(); } };
  k.on('matchStart', () => { if (p.onCourt) locks.fill(P('S3', 2)); });
  // the opponent's attacker: one of five (setter and libero do not spike), drawn with the match's random numbers
  k.on('oppSpike', () => { lastAtk = Math.floor(sim.rng() * 5); if (p.onCourt) addLock(lastAtk); });
  if (k.has('R2')) k.on('concede', () => { if (p.onCourt) addLock(lastAtk >= 0 ? lastAtk : 0); });
  sim.addPB(p, 'aoS3b', P('S3', 8), {filter: a => a.type === 'block' && sim.stacks(p, 'aoRB') > P('S3', 7), ref: 'Block'});
  k.aura({stat: 'Spirit', val: P('S3', 12), who: q => q === p && sim.stacks(p, 'aoRB') >= P('S3', 11)});
  if (sab) sab.after = () => sim.addMorale(P('S4', 2));
  if (k.has('R4')) {
    k.aura({stat: 'Block', val: P('R4', 0), who: q => q.front, when: () => !p.onCourt});
    k.aura({stat: 'Spirit', val: () => Math.min(P('R4', 4), Math.max(0, p.sec('Reflex') - P('R4', 1)) * P('R4', 3) / P('R4', 2)), who: q => q === p});
  }
};

// ---------------------------------------------------------------- Kei Tsukishima (Fireworks Festival)
K[5301] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.on('turnStart', () => {
    if (!sim.oppHasDebuff('any') || !p.onCourt) return;
    k.self('tsS1', ['Awareness', 'Reflex'], P('S1', 1), {dur: {turn: P('S1', 3)}, stackless: true});
    for (const q of sim.players) k.buff(q, 'tsS1t', ['AtkTech', 'DefTech'], P('S1', 2), {dur: {turn: P('S1', 3)}, stackless: true});
  });
  k.on('action', a => {
    const r2 = k.has('R2') && a.actor === p;
    if ((a.type === 'block' && a.isSkill) || r2) k.self('tsS1q', 'Quick', P('S1', 4), {max: P('S1', 5)});
    if ((isQuick(a) && a.isSkill) || r2) k.self('tsS1b', 'Block', P('S1', 6), {max: P('S1', 7)});
  });
  const bs = k.sk('S2'), tw = k.sk('S4');
  if (bs) bs.after = () => { for (const q of sim.backRow()) { k.buff(q, 'tsBS', 'Reflex', P('S2', 2), {dur: {nc: P('S2', 4)}, stackless: true}); k.buff(q, 'tsBS2', 'Spirit', P('S2', 3), {dur: {nc: P('S2', 4)}, stackless: true}); } };
  let mode = null;
  k.on('matchStart', () => {
    mode = p.sec('AtkTech') >= p.sec('DefTech') ? 'atk' : 'def';
    if (mode === 'atk') { if (bs) sim.addCdMod(bs, -P('S3', 1), 'Rational'); k.self('tsS3q', 'Quick', P('S3', 3)); if (k.has('R2')) { k.self('tsR2a', 'AtkTech', P('R2', 0)); k.self('tsR2b', 'DefTech', P('R2', 1)); } }
    else { if (tw) sim.addCdMod(tw, -P('S3', 7), 'Rational'); k.self('tsS3b', 'Block', P('S3', 9)); if (k.has('R2')) { k.self('tsR2a', 'DefTech', P('R2', 2)); k.self('tsR2b', 'AtkTech', P('R2', 3)); } }
  });
  if (bs) bs.before = a => { if (mode === 'atk') a.bonus.push({ref: 'Block', pct: -P('S3', 2)}); };
  if (tw) tw.before = a => { if (mode === 'def') a.bonus.push({ref: 'Quick', pct: -P('S3', 8)}); if (sim.oppHasDebuff('any')) a.bonus.push({ref: 'Quick', pct: P('S4', 2)}); };
  k.on('preAction', a => {
    if (a.actor !== p) return;
    if (mode === 'atk' && isQuick(a)) k.self('tsS3aw', 'Awareness', Math.min(P('S3', 5), P('S3', 4) / 100 * p.sec('Reflex')), {dur: {nc: P('S3', 6)}, replace: true});
    if (mode === 'def' && a.type === 'block') k.self('tsS3rf', 'Reflex', Math.min(P('S3', 11), P('S3', 10) / 100 * p.sec('Awareness')), {dur: {nc: P('S3', 12)}, replace: true});
  });
  if (k.has('R4')) {
    k.self('tsR4', ['Strength', 'Spirit'], P('R4', 0));
    k.on('action', a => {
      if (a.actor !== p || !a.crit) return;
      if (a.type === 'block') sim.oppDebuff('front', 'tsEnrage', 8);
    });
    k.on('preAction', a => { if (a.actor === p) { (a.critBonus = a.critBonus || []).push({ref: a.type === 'block' ? 'Block' : 'Quick', pct: a.type === 'block' ? P('R4', 1) : (isSpike(a) ? P('R4', 3) : 0)}); } });
  }
};

// ---------------------------------------------------------------- Wakatoshi Ushijima (School Festival)
K[5503] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.on('action', a => { if (p.onCourt && a.crit && a.actor !== p) k.self('usS1', 'Awareness', P('S1', 3), {max: P('S1', 4)}); });
  k.self('usS3', 'Awareness', 2, {mode: 'mul'});
  const bg = k.sk('S4');
  let cutA = false, firstThisTurn = true;
  k.on('turnStart', () => { firstThisTurn = true; });
  k.on('preAction', a => {
    const aw = p.sec('Awareness');
    if (bg && !cutA && aw >= P('S3', 1)) { cutA = true; sim.addCdMod(bg, -P('S3', 2), 'Utter Defeat'); }
  });
  k.aura({stat: 'Strength', val: () => { const aw = p.sec('Awareness'); return aw > P('S3', 6) ? Math.min(P('S3', 9), (aw - P('S3', 6)) * P('S3', 8) / P('S3', 7)) : 0; }, who: q => q === p});
  if (bg) bg.before = a => {
    if (firstThisTurn && p.sec('Awareness') >= P('S3', 3)) a.bonus.push({ref: 'Power', pct: P('S3', 4)});
    firstThisTurn = false;
    if (sim.rng() < 0.5) sim.oppDebuff('back', 'usBG', P('S4', 3));
  };
  const ds = k.sk('S2'); if (ds) ds.after = () => sim.oppDebuff('back', 'usDS', P('S2', 3));
  if (k.has('R2')) {
    if (bg) k.on('matchStart', () => sim.addCdMod(bg, -P('R2', 0), 'Ushijima R2'));
    k.on('preAction', a => { if (a.actor === p && isSpike(a)) { const tot = a.pct + a.bonus.reduce((s, b) => s + b.pct, 0); if (tot > P('R2', 1)) a.mult *= 1 + P('R2', 2) / 100; } });
  }
  if (k.has('R4')) {
    k.self('usR4', 'Awareness', P('R4', 0));
    k.on('turnEnd', () => { k.self('usR4d', 'Awareness', -P('R4', 1), {max: 99}); k.self('usR4p', 'Power', P('R4', 2), {max: P('R4', 3)}); });
  }
};

})(typeof window !== 'undefined' ? window : globalThis);

// ---- kits_jp1.js
/* HFH Simulator – kits for JP-only SP characters (part 1). */
(function (root) {
'use strict';
const HFH = root.HFH, K = HFH.KITS;
const isSpike = HFH.isSpike, isPower = HFH.isPower, isQuick = HFH.isQuick;
const blockers = sim => sim.players.filter(q => HFH.hasBlockSkill(q));

// ---------------------------------------------------------------- Takanobu Aone (After-School)
K[5103] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // rule aoS1Bench (4.63.239, screenshot of a CC match, 23.11.2026): after Aone was subbed out a teammate with a block skill still has
  // "Block Stat Up" from him for the set (next to the R2 and R4 stacks), so the S1 aura stays once he has stood on the court
  k.aura({stat: 'Block', val: P('S1', 1), who: q => HFH.hasBlockSkill(q), when: () => p.onCourt || (sim.cc.aoS1Bench !== false && p.everOnCourt && !p.behindLibero)});
  k.on('turnStart', () => {
    if (!p.onCourt) return;
    // "% of the Block stat ... up to 1000 points per player": the whole Block stat, like every other "% of a stat" in the kits (4.53.1;
    // up to 4.53 the white value, which never came near the cap)
    const v = blockers(sim).filter(q => q !== p && q.onCourt).reduce((s, q) => s + Math.min(P('S1', 3), P('S1', 2) / 100 * q.stat('Block')), 0);
    k.self('aaS1', 'Block', v, {mode: 'flat', dur: {turn: P('S1', 4)}, replace: true});
  });
  // only the players on the court count and get his team effects, never the bench (the user, 06.11.2026: the skill text names
  // neither; CYCLE and Scorpion read S1 as the block skills on the court, up to 250 %). Up to 4.63.10 his ultimate also sent the
  // block skills of bench players into cooldown, and their end of cooldown reset it again (S3).
  const court = () => sim.court().filter(q => HFH.hasBlockSkill(q));
  // rule aoR24Bench (4.63.238, the user 23.11.2026): his R2 and R4 keep working after he is subbed out, once he has stood on the
  // court (sure crit, new R4 stacks and the Block bonus per turn); the R2 stacks come from his Ult and so only from the court
  const r24 = () => p.onCourt || (sim.cc.aoR24Bench !== false && p.everOnCourt && !p.behindLibero);
  const fb = k.sk('S4');
  if (fb) fb.before = a => {
    let n = 0;
    for (const q of sim.court()) for (const s of q.skills) if (HFH.isBlockSkill(s, sim) && s !== fb) { if (s.cdLeft <= 0) { s.cdLeft = s.maxCd(); n++; sim.emit('cdStart', {skill: s, p: q}); } else sim.reduceCd(s, P('S1', 6)); }
    a.bonus.push({ref: 'Block', pct: P('S1', 5) * n});
    if (a.multi >= 2) k.self('aaFBr', 'Reflex', P('S4', 2), {dur: {nc: P('S4', 3)}, stackless: true});
    for (const q of court()) k.buff(q, 'aaS3', ['Spirit', 'Reflex'], P('S3', 2), {max: P('S3', 3) / P('S3', 2)});
    k.self('aaS3s', 'Spirit', P('S3', 4), {max: P('S3', 5)});
    if (k.has('R2')) for (const q of court()) { k.buff(q, 'aaR2', 'PowerQuick', P('R2', 0), {max: P('R2', 1) / P('R2', 0)}); q.st.aaNext = true; }
  };
  k.on('blockEnd', e => { if (fb && e.acts.some(a => a.skill === fb) && e.res !== 'miss') sim.addMorale(P('S4', 4)); });
  k.on('cdReady', e => { if (p.onCourt && e.p && e.p.onCourt && HFH.isBlockSkill(e.skill, sim) && fb && e.skill !== fb) { sim.resetCd(fb); sim.heal(p, P('S3', 1), 'Aone S3'); } });
  if (k.has('R2')) k.on('subOut', e => { if (e.p === p && !e.libero && !e.pinch && sim.cc.aoR2Set !== false) for (const q of sim.players) if (q !== p && q.st.aaNext) q.st.aaSet = true; });
  if (k.has('R2')) k.on('preAction', a => {
    if (!isSpike(a) || !HFH.hasBlockSkill(a.actor)) return;
    // rule aoR2Set (4.63.239, a player's CC match, 23.11.2026): the R2 buffs of 2 net crossings ("Spike Power Up" +50 % and "Critical") a
    // teammate holds when Aone is subbed out turn into buffs for the set ("1 Set(s)" in the buff list from the round after the sub):
    // from then on every spike of that player has the bonus and is critical
    if (a.actor.st.aaSet) { a.bonus.push({ref: a.stat, pct: P('R2', 2)}); a.forceCrit = true; }
    else if (a.actor.st.aaNext) { a.bonus.push({ref: a.stat, pct: P('R2', 2)}); a.actor.st.aaNext = false; }
    if (r24() && a.actor.skills.some(s => HFH.isBlockSkill(s, sim) && s.cdLeft > 0)) a.forceCrit = true;
  });
  if (k.has('R4')) {
    const onCd = e => { if (r24() && e.skill && (!e.skill.p || e.skill.p.onCourt) && HFH.isBlockSkill(e.skill, sim)) for (const q of court()) k.buff(q, 'aaR4', ['AtkTech', 'DefTech'], P('R4', 0), {max: P('R4', 1) / P('R4', 0)}); };
    k.on('skill', a => onCd({skill: a.skill})); k.on('cdStart', onCd);
    k.on('turnStart', () => { if (r24() && sim.court().filter(q => HFH.hasBlockSkill(q)).length > P('R4', 2)) for (const q of sim.court()) k.buff(q, 'aaR4b', 'Block', P('R4', 3), {dur: {turn: P('R4', 4)}, stackless: true}); });
  }
  const rs = k.sk('S2'); if (rs) rs.after = () => sim.oppDebuff('back', 'aaRJS', 2);
};

// ---------------------------------------------------------------- Kenji Futakuchi (After-School)
K[5104] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  const eeb = k.sk('S2'), us = k.sk('S4');
  // rule fuS3Bench (4.63.207, CC captures 18.11.2026): his S3 spike bonus while [ULTRA SPIKE] is on cooldown goes on after he is
  // subbed out, and his cooldowns stand still on the bench (Ultra Spike in rallies 3 and 4, out from rally 5: Hirugami's Quick spike
  // x1.6 instead of x1.0 in all 9 spikes of the 18 rallies after; the same team without him x1.0)
  const bench = () => sim.cc.fuS3Bench !== false && !p.onCourt && p.everOnCourt;
  k.on('preAction', a => {
    if (!isSpike(a)) return;
    if (us && us.cdLeft > 0 && (p.onCourt || bench())) a.bonus.push({ref: a.stat, pct: P('S3', 4)});
    if (!p.onCourt) return;
    if (eeb && eeb.cdLeft > 0) a.bonus.push({ref: a.stat, pct: P('S1', 1)});
  });
  const held = new Map(); k.on('nc', () => { for (const s of p.skills) { if (bench() && held.has(s)) s.cdLeft = held.get(s); else held.set(s, s.cdLeft); } });
  const onEEBcd = () => k.self('fuS1', ['Awareness', 'Reflex'], P('S1', 2), {dur: {turn: P('S1', 3)}, stackless: true});
  if (eeb) eeb.after = () => onEEBcd();
  k.on('cdStart', e => { if (e.skill === eeb) onEEBcd(); });
  k.on('skillStart', a => {
    if (!p.onCourt) return;
    if (a.type === 'block' && a.isUlt) k.self('fuS1s', 'Strength', P('S1', 4), {dur: {nc: P('S1', 5)}, stackless: true});
    if (a.type === 'block' && a.actor !== p) k.self('fuS2', ['Awareness', 'Reflex'], P('S2', 2), {dur: {turn: P('S2', 3)}, stackless: true});
  });
  k.on('cdReady', e => {
    if (e.skill !== eeb) return;
    if (us && us.cdLeft > 0) sim.reduceCd(us, P('S2', 4));
    if (!p.onCourt) return;
    if (k.has('R2')) { for (const q of sim.players) k.buff(q, 'fuR2', 'Basic', P('R2', 0), {max: P('R2', 1) / P('R2', 0)}); k.self('fuR2c', 'Power', P('R2', 3), {max: P('R2', 4), add: P('R2', 2)}); }
    if (k.has('R4')) { for (const q of sim.players) k.buff(q, 'fuR4', 'Strength', P('R4', 0), {max: P('R4', 1) / P('R4', 0)}); sim.addPB(p, 'fuR4p', P('R4', 2), {filter: isPower, ref: 'Power', max: P('R4', 3)}); }
  });
  // rule fuR2Keep (4.63.220, JP capture 19.11.2026): his R2/R4 stacks stay on the players after he is subbed out (2+2 stacks,
  // unchanged in the 2 rallies after, no revert of the stats); false: they end as soon as he is not on the court (up to 4.63.219)
  k.on('turnStart', () => { if (!p.onCourt && sim.cc.fuR2Keep === false) for (const q of sim.players) q.buffs = q.buffs.filter(b => !/^fuR[24]/.test(String(b.key))); });
  k.on('turnStart', () => {
    if (!p.onCourt) return;
    // the whole Block stat of the block players, capped at 1000 each (4.53.1; up to 4.53 the white value)
    const v = blockers(sim).filter(q => q.onCourt && q !== p).reduce((s, q) => s + Math.min(P('S3', 6), P('S3', 5) / 100 * q.stat('Block')), 0);
    k.self('fuS3', 'Power', v, {mode: 'flat', dur: {turn: P('S3', 7)}, replace: true});
  });
  if (us) {
    us.before = a => { if (eeb && eeb.cdLeft > P('S4', 2)) a.bonus.push({ref: 'Power', pct: P('S4', 3)}); };
    us.after = () => { for (const q of sim.players) k.buff(q, 'fuS3u', 'PowerQuick', P('S3', 1), {max: P('S3', 2) / P('S3', 1), dur: {turn: P('S3', 3)}, own: k.sim.cc.stackTimers !== false}); if (eeb) sim.resetCd(eeb); };
  }
};

// ---------------------------------------------------------------- Wakatoshi Ushijima (Blazing Beach)
K[5204] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('ubS1', 'Power', P('S1', 1));
  k.aura({stat: 'Power', val: P('S1', 3), who: q => q === p && (sim.moraleGained || 0) >= P('S1', 2)});
  k.aura({stat: 'Power', mode: 'flat', val: P('S1', 5), who: q => q === p && (sim.moraleGained || 0) >= P('S1', 4)});
  const dp = k.sk('S4'), cs = k.sk('S2');
  if (dp) { dp.after = () => { if (!sim.isAwakened()) dp.cdLeft = 0; }; dp.before = a => { if (!sim.isAwakened()) a.forceCrit = true; }; }
  let nextServeBonus = false;
  k.on('awaken', () => { nextServeBonus = true; if (k.has('R2')) k.self('ubR2', 'AtkTech', P('R2', 0), {stackless: true}); });
  k.on('awakenEnd', () => { sim.removeBuff(p, 'ubR2'); if (k.has('R2')) { if (cs) sim.resetCd(cs); if (dp) sim.resetCd(dp); } });
  if (cs) { cs.before = a => { if (nextServeBonus) { a.bonus.push({ref: 'Serve', pct: P('S2', 3)}); nextServeBonus = false; } }; cs.after = () => sim.addMorale(P('S2', 2)); }
  k.aura({stat: 'Power', val: () => sim.isAwakened() ? -P('S3', 2) : P('S3', 1), who: q => q === p});
  const assist = () => Math.min(P('S3', 6), Math.floor((sim.moraleGained || 0) / P('S3', 3)) * P('S3', 4));
  k.on('preAction', a => {
    if (a.actor !== p || !isPower(a)) return;
    a.bonus.push({ref: 'Power', pct: P('S3', 5) * assist()});
    if (k.has('R4') && !sim.isAwakened()) k.self('ubR4s', 'Strength', Math.min(P('R4', 4), P('R4', 3) * assist()), {dur: {nc: P('R4', 5)}, replace: true});
  });
  if (k.has('R4')) k.on('turnStart', () => { if (!sim.isAwakened()) k.self('ubR4', 'Power', P('R4', 0), {dur: {turn: P('R4', 1)}, stackless: true}); });
};

// ---------------------------------------------------------------- Kenjiro Shirabu (Blazing Beach)
K[5205] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  const mg = () => sim.moraleGained || 0;
  k.aura({stat: 'Set', val: () => Math.min(P('S1', 3), Math.floor(mg() / P('S1', 1)) * P('S1', 2)), who: q => q === p});
  k.aura({stat: 'Awareness', val: () => Math.min(P('S1', 5), Math.floor(mg() / P('S1', 1)) * P('S1', 4)), who: q => q === p});
  k.on('skillStart', a => { if (p.onCourt && a.isUlt) k.buff(a.actor, 'shS1', 'Power', P('S1', 6), {max: P('S1', 7) / P('S1', 6)}); });
  const td = k.sk('S2'); if (td) td.after = () => { for (const q of sim.players) for (const s of q.skills) if (s.type === 'spike') sim.resetCd(s); };
  k.aura({stat: 'Strength', val: () => P('S3', 4) + (mg() >= P('S3', 5) ? P('S3', 6) : 0) + (mg() >= P('S3', 7) ? P('S3', 8) : 0), who: () => true, when: () => p.onCourt && !sim.isAwakened()});
  const fs = k.sk('S4');
  let exitBuff = false;
  if (fs) {
    fs.after = a => {
      if (sim.isAwakened()) {
        sim.nextPowerSpikeBonus = P('S4', 2);
        for (const q of sim.players) { k.buff(q, 'shS3a', 'Awareness', P('S3', 1), {dur: {nc: P('S3', 3)}, stackless: true}); k.buff(q, 'shS3s', 'Strength', P('S3', 2), {dur: {nc: P('S3', 3)}, stackless: true}); }
        sim.shExitAfterSpike = true;
      } else sim.reduceCd(fs, P('S4', 3));
      if (k.has('R2')) for (const q of sim.players) k.buff(q, 'shR2', 'Power', P('R2', 0), {dur: {nc: P('R2', 1)}, stackless: true});
    };
    k.on('awaken', () => { exitBuff = false; if (k.has('R2')) { sim.resetCd(fs); k.self('shR2s', 'Set', P('R2', 2), {dur: {nc: P('R2', 3)}, stackless: true}); } });
  }
  k.on('preAction', a => { if (isPower(a) && sim.nextPowerSpikeBonus) { a.bonus.push({ref: 'Power', pct: sim.nextPowerSpikeBonus}); sim.nextPowerSpikeBonus = 0; } });
  k.on('action', a => { if (isSpike(a) && sim.shExitAfterSpike) { sim.shExitAfterSpike = false; sim.exitAwakening(); if (k.has('R4')) exitBuff = true; } });
  if (k.has('R4')) {
    k.aura({stat: 'Strength', val: P('R4', 1), who: q => q === p, when: () => mg() >= P('R4', 0)});
    k.aura({stat: 'Strength', val: P('R4', 2), who: () => true, when: () => exitBuff});
    k.aura({stat: 'Spirit', val: P('R4', 3), who: () => true, when: () => exitBuff});
  }
};

// ---------------------------------------------------------------- Takahiro Hanamaki (Blazing Beach)
K[5206] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('haS1', 'DefTech', P('S1', 1));
  k.on('awaken', () => { k.self('haS1a', 'Set', P('S1', 2), {dur: {turn: P('S1', 4)}, stackless: true}); k.self('haS1b', 'Receive', P('S1', 3), {dur: {turn: P('S1', 4)}, stackless: true}); });
  k.on('awakenEnd', () => { k.self('haS1c', 'Receive', P('S1', 5), {dur: {turn: P('S1', 7)}, stackless: true}); k.self('haS1d', 'Set', P('S1', 6), {dur: {turn: P('S1', 7)}, stackless: true}); });
  const st = k.sk('S2');
  if (st) st.after = () => { if (!sim.isAwakened()) sim.addMorale(P('S2', 2)); else for (const q of sim.players) k.buff(q, 'haSS', 'PowerQuick', P('S2', 3), {dur: {nc: P('S2', 4)}, stackless: true}); };
  if (st && k.has('R2')) st.ultIf = () => (sim.moraleGained || 0) >= P('R2', 3);
  k.on('turnEnd', () => { if (p.onCourt && !sim.isAwakened()) { sim.addMorale(P('S3', 1)); for (const q of sim.players) k.buff(q, 'haS3', ['AtkTech', 'DefTech'], P('S3', 2), {dur: {turn: P('S3', 4) + 1}, stackless: true}); } });
  const ad = k.sk('S4');
  let cut = 0;
  const steps = () => Math.floor((sim.moraleGained || 0) / P('S3', 5));
  k.on('action', () => { const n = steps(); if (ad && n > cut) { sim.addCdMod(ad, -(n - cut) * P('S3', 6), 'Hanamaki'); cut = n; } });
  k.aura({stat: 'Receive', val: () => Math.min(P('S3', 8), steps() * P('S3', 7)), who: q => q === p});
  k.aura({stat: 'Reflex', val: () => Math.min(P('S3', 10), steps() * P('S3', 9)), who: q => q === p});
  if (ad) { ad.before = a => { if (!sim.awakenedOnce) sim.addMorale(P('S4', 2)); else { a.bonus.push({ref: 'Receive', pct: P('S4', 3)}); sim.addMorale(P('S4', 4)); } }; }
  if (k.has('R2')) {
    k.on('preAction', a => { if (a.actor === p && a.type === 'set') a.bonus.push({ref: 'Set', pct: Math.min(P('R2', 2), Math.floor((sim.moraleGained || 0) / P('R2', 0)) * P('R2', 1))}); });
    k.aura({stat: 'Set', mode: 'flat', val: P('R2', 4), who: q => q === p && (sim.moraleGained || 0) >= P('R2', 3)});
  }
  if (k.has('R4')) {
    let pending = false;
    const enter = () => { pending = true; };
    k.on('matchStart', () => { if (p.onCourt) enter(); }); k.on('subIn', e => { if (e.p === p) enter(); });
    k.on('turnEnd', () => { if (pending) { pending = false; if (ad) sim.resetCd(ad); sim.addMorale(P('R4', 0)); } });
    k.on('skillStart', a => { if (a.actor === p && a.isUlt) for (const q of sim.players) k.buff(q, 'haR4', 'AtkTech', P('R4', 1), {dur: {nc: P('R4', 2)}, stackless: true}); });
  }
};

// ---------------------------------------------------------------- Morisuke Yaku (Fireworks Festival, libero)
K[5303] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('yaS1', 'Receive', P('S1', 1));
  let analysis = 0, gained = 0;
  const addA = n => { analysis += n; gained += n; k.self('yaAn', ['Receive', 'Save'], P('S1', 3), {max: 999, add: n}); if (k.has('R2') && Math.floor(gained / P('R2', 0)) > Math.floor((gained - n) / P('R2', 0))) p.st.yaCrit = true; };
  k.on('matchStart', () => { if (k.has('R4')) addA(P('R4', 0)); });
  k.on('action', a => { if (p.onCourt && a.crit) addA(P('S1', 2)); });
  const as = k.sk('S2');
  if (as) as.before = a => { if (sim.lastReceiveQuality === 'PERFECT') a.forceCrit = true; };
  k.on('turnStart', () => { if (as && as.cdLeft <= 0 && p.onCourt) for (const q of sim.players) k.buff(q, 'yaAS', 'Spirit', P('S2', 2), {dur: {turn: P('S2', 3)}, stackless: true}); });
  const dc = k.sk('S4');
  k.on('skillStart', a => { if (p.onCourt && a.actor !== p && a.type === 'receive') { if (dc) sim.resetCd(dc); sim.yaRecv = P('S3', 1); } });
  k.on('preAction', a => {
    if (a.type === 'receive' && sim.yaRecv) a.bonus.push({ref: 'Receive', pct: sim.yaRecv});
    if (a.actor === p && a.type === 'receive') { if (p.st.yaCrit) { a.forceCrit = true; p.st.yaCrit = false; } }
  });
  k.on('action', a => { if (a.actor === p && a.type === 'receive') sim.yaRecv = 0; });
  k.on('receiveEnd', e => { if (p.onCourt && e.quality === 'GOOD') e.quality = 'PERFECT'; sim.lastReceiveQuality = e.quality; });
  if (dc) dc.after = () => { if (analysis > P('S4', 2)) { analysis = 0; sim.removeBuff(p, 'yaAn'); for (const q of sim.court()) sim.heal(q, P('S4', 3), 'Yaku'); for (const q of sim.players) if (q !== p) k.buff(q, 'yaDC', 'Receive', P('S4', 4), {mode: 'flat', dur: {touch: 99}, stackless: true}); } };
  if (k.has('R2')) k.skill({slot: 'R2', name: 'Save (R2)', type: 'save', pct: () => P('R2', 1), cd: P('R2', 4), before: a => { a.forceCrit = true; k.self('yaR2', 'Spirit', P('R2', 2), {dur: {turn: P('R2', 3)}, stackless: true}); }});
  if (k.has('R4')) {
    k.aura({stat: 'DefTech', val: P('R4', 3), who: () => true, when: () => p.onCourt && gained >= P('R4', 2)});
    k.aura({stat: 'AtkTech', val: P('R4', 5), who: () => true, when: () => p.onCourt && gained >= P('R4', 4)});
  }
};

// ---------------------------------------------------------------- Shinsuke Kita (Fireworks Festival)
K[5304] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.on('preAction', a => {
    if (a.actor === p) {
      a.noCrit = true;
      const v = Math.min(P('S1', 4), p.sec('DefTech') / P('S1', 1) * P('S1', 2));
      k.self('kiS1r', 'Receive', v, {replace: true, stackless: true}); k.self('kiS1s', 'Save', Math.min(P('S1', 4), p.sec('DefTech') / P('S1', 1) * P('S1', 3)), {replace: true, stackless: true});
    }
  });
  const tranq = n => { for (const q of sim.players) sim.addDebuff(q, 'kiTr', ['Awareness', 'Reflex'], -P('S1', 6), {max: P('S1', 7), add: n}); };
  k.on('matchStart', () => { if (p.onCourt) tranq(P('S1', 5)); });
  k.on('subIn', e => { if (e.p === p) tranq(P('S1', 5)); });
  const ss = k.sk('S2'); if (ss) ss.after = () => { tranq(P('S2', 2)); for (const q of sim.court()) if (sim.hasDebuff(q)) k.buff(q, 'kiSS', ['AtkTech', 'DefTech'], P('S2', 5), {dur: {turn: P('S2', 6)}, stackless: true}); };
  let def = 0;
  k.on('debuffLost', e => { if (p.onCourt) def = Math.min(P('S3', 3), def + P('S3', 1) * e.n); });
  k.on('preAction', a => { if (!p.onCourt) return; if (a.type === 'receive' || a.type === 'save') a.bonus.push({ref: a.stat, pct: P('S3', 2) * def}); k.buff(a.actor, 'kiS3', 'Strength', Math.min(P('S3', 5), P('S3', 4) * def), {replace: true, stackless: true}); });
  // rule kiS4Before (4.63.217, JP captures 19.11.2026, 4 of 4): RALLY THE TROOPS removes the debuffs, gives +15 % ATK/DEF
  // Technique and the S3 [Defense] stacks when it starts, before his own receive; the receive counts with all of it
  const rally = a => {
    const d0 = def;
    for (const q of sim.court()) { const n = sim.removeDebuff(q, null, P('S4', 2)); if (n) k.buff(q, 'kiRT', ['AtkTech', 'DefTech'], P('S4', 3), {dur: {turn: P('S4', 4)}, stackless: true}); }
    if (a && def > d0 && p.onCourt) { a.bonus.push({ref: a.stat, pct: P('S3', 2) * (def - d0)}); k.buff(p, 'kiS3', 'Strength', Math.min(P('S3', 5), P('S3', 4) * def), {replace: true, stackless: true}); }
  };
  const rt = k.sk('S4');
  if (rt) { rt.before = a => { if (sim.cc.kiS4Before !== false) rally(a); }; rt.after = () => { if (sim.cc.kiS4Before === false) rally(null); }; }
  if (k.has('R2')) k.on('turnEnd', () => { if (!p.onCourt) return; for (const q of sim.court()) { if (q.sec('Awareness') <= P('R2', 0)) k.buff(q, 'kiR2s', 'Strength', P('R2', 1), {dur: {turn: P('R2', 2) + 1}, stackless: true}); if (sim.hasDebuff(q)) k.buff(q, 'kiR2p', 'Spirit', P('R2', 3), {dur: {turn: P('R2', 4) + 1}, stackless: true}); } });
  if (k.has('R4')) {
    let first = true;
    if (rt) sim.addCdMod(rt, -P('R4', 5), 'Kita R4');
    k.on('turnEnd', () => {
      if (!p.onCourt) return;
      if (first) { first = false; for (const q of sim.court()) { sim.removeDebuff(q, null); k.buff(q, 'kiR4a', 'Awareness', -P('R4', 0), {stackless: true}); k.buff(q, 'kiR4s', 'Strength', P('R4', 1), {stackless: true}); } }
      for (const q of sim.players) sim.addDebuff(q, 'kiTr', ['Awareness', 'Reflex'], -P('R4', 3), {max: P('R4', 4), add: P('R4', 2)});
    });
    k.on('subOut', e => { if (e.p === p) for (const q of sim.players) { sim.removeBuff(q, 'kiR4a'); sim.removeBuff(q, 'kiR4s'); } });
  }
};

// ---------------------------------------------------------------- Rintaro Suna (Fireworks Festival)
K[5305] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  const SO = 'suSO';
  const so = () => sim.stacks(p, SO);
  k.on('matchStart', () => { sim.addDebuff(p, SO, 'Quick', -P('S1', 4), {max: P('S1', 5), add: P('S1', 3)}); });
  let quickFlat = 0;
  k.aura({stat: 'Quick', mode: 'flat', val: () => quickFlat, who: q => q === p});
  let below5 = false, below3 = false, below7 = false, spikeBonus = 0;
  k.on('debuffLost', e => {
    if (e.p !== p) return;
    quickFlat = Math.min(P('S1', 2), quickFlat + P('S1', 1) * e.n);
    if (k.has('R2')) spikeBonus = Math.min(P('R2', 3), spikeBonus + P('R2', 2) * e.n);
    const n = so(); const us = k.sk('S4');
    if (!below5 && n < P('S3', 4)) { below5 = true; if (us) sim.addCdMod(us, -P('S3', 5), 'Suna'); }
    if (!below3 && n < P('S4', 2)) below3 = true;
    if (!below7 && k.has('R2') && n < P('R2', 0)) below7 = true;
  });
  k.self('suS3', 'Quick', P('S3', 1)); k.self('suS3b', 'Block', P('S3', 2), {mode: 'flat'});
  k.on('preAction', a => {
    if (a.actor !== p) return;
    if (a.type === 'block' && sim.hasDebuff(p)) a.forceCrit = true;
    if (isSpike(a) && spikeBonus) { a.bonus.push({ref: 'Quick', pct: spikeBonus}); spikeBonus = 0; }
    if (k.has('R4') && sim.hasDebuff(p)) k.self('suR4', 'Strength', P('R4', 4), {dur: {nc: P('R4', 5)}, stackless: true});
  });
  k.on('turnStart', () => { if (p.onCourt) sim.removeDebuff(p, SO, P('S3', 3)); });
  const pb = k.sk('S2'); if (pb) pb.before = a => a.bonus.push({ref: 'Block', pct: P('S2', 2) * so()});
  const us = k.sk('S4'); if (us) us.before = a => { if (below3) { a.extra.ignoreBlock = true; a.bonus.push({ref: 'Quick', pct: P('S4', 3)}); } if (below7) a.forceCrit = true; };
  if (k.has('R4')) k.on('turnEnd', () => { if (so() < P('R4', 0)) sim.addDebuff(p, SO, 'Quick', -P('R4', 2), {max: P('R4', 3), add: P('R4', 1)}); });
};

})(typeof window !== 'undefined' ? window : globalThis);

// ---- kits_jp2.js
/* HFH Simulator – kits for JP-only SP characters (part 2). */
(function (root) {
'use strict';
const HFH = root.HFH, K = HFH.KITS;
const isSpike = HFH.isSpike, isPower = HFH.isPower, isQuick = HFH.isQuick;
const DEF = {block: true, receive: true, save: true};

// ---------------------------------------------------------------- Yuji Terushima (Fireworks Festival)
K[5306] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.on('action', a => {
    if ((a.type === 'receive' || a.type === 'save') && a.crit && a.actor !== p) k.self('teS1', ['Power', 'Save'], P('S1', 1), {max: P('S1', 2) / P('S1', 1)});
    if (a.actor !== p && p.onCourt) k.self('teFun', 'Power', P('S1', 4), {max: P('S1', 5), add: P('S1', 3)});
    if (a.type === 'save' && a.crit) p.st.teAw = true;
    if (k.has('R2') && a.crit) k.self('teR2', 'Power', P('R2', 1), {max: P('R2', 2) / P('R2', 1)});
    if (k.has('R4') && a.type === 'set' && a.crit) k.self('teR4', 'Strength', P('R4', 0), {dur: {nc: P('R4', 1)}, stackless: true});
    if (a.actor === p && isSpike(a)) sim.removeBuff(p, 'teR2');
  });
  const ar = k.sk('S2'); if (ar) ar.after = () => sim.addPB(p, 'teAR', P('S2', 2), {filter: isSpike, ref: 'Power', dur: {touch: 99}, stackless: true});
  k.on('action', a => { if (a.actor === p && isSpike(a)) { sim.removeBuff(p, 'teAR'); } });
  k.on('preAction', a => { if (a.actor === p && isSpike(a) && p.st.teAw) { p.st.teAw = false; k.self('teS3a', 'Awareness', P('S3', 1), {dur: {touch: 1}, stackless: true}); } });
  k.on('turnEnd', () => { const n = sim.stacks(p, 'teFun'); sim.removeBuff(p, 'teFun'); if (n) sim.addPB(p, 'teS3', Math.min(P('S3', 4), n / P('S3', 2) * P('S3', 3)), {ref: null, dur: {turn: P('S3', 5) + 1}, replace: true, stackless: true}); });
  const ij = k.sk('S4');
  if (!ij) {
    k.skill({slot: 'S4', name: 'INSTANT JUDGMENT SPIKE', type: 'spike', sub: 'power', ult: true, cd: 8, pct: () => P('S4', 1)});
  }
  if (k.has('R2')) k.self('teR2a', 'Awareness', P('R2', 0));
};

// ---------------------------------------------------------------- Tetsuro Kuroo (School Flag)
K[6001] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  const M = 'kfMAINTAIN';
  const maint = q => sim.stacks(q, M);
  // 4.63.293 rule kfS1One (default): S1 60011111 gives the MAINTAIN buff to Kuroo (target 1) and to target 34, and the JP
  // captures ch1911 + runs4 (70 rallies in 14 matches) show exactly two holders every rally: Kuroo and one teammate on the
  // court that changes from rally to rally. Only holders get the power per stack on a touch (60011131 needs BuffNumber
  // 60011111); the team counter 60011112 (target 106) sets the value, and S3 60013121 and the School Flag bond read that
  // team counter. false: every player of the side holds the stacks, up to 4.63.292
  const one = () => sim.cc.kfS1One !== false;
  let mate = null;
  const holders = () => one() ? [p, mate].filter(Boolean) : sim.players;
  const giveAll = n => { for (const q of holders()) sim.addPB(q, M, P('S1', 3), {ref: null, max: P('S1', 4), add: n}); };
  p.st.giveMaintain = giveAll;   // for the School Flag bond (112511121/22: target 22, the holders of 60011111)
  // MAINTAIN is counted again at the start of every round and does not pile up: one stack per Nekoma player on the court
  // (Kuroo too), one more with R2 from five (videos by CYCLE, 06.09.2026, and Python, 14.09.2026: the buff lasts one rally,
  // four Nekoma players on the court give four stacks)
  k.on('turnStart', () => {
    for (const q of sim.players) sim.removeBuff(q, M);
    mate = null;
    if (!p.onCourt) return;
    if (one()) { const pool = sim.court().filter(q => q !== p); mate = pool.length ? pool[Math.floor(sim.rng() * pool.length)] : null; }
    const nek = sim.court().filter(q => q.school === 'Nekoma').length;
    let n = Math.floor(nek / P('S1', 1)) * P('S1', 2);
    if (k.has('R2') && nek >= P('R2', 2)) n += P('R2', 3);
    if (n) giveAll(n);
  });
  const sr = k.sk('S2');
  k.on('action', a => {
    // 4.63.247: no court condition, the court players get it (60012141-43 AfterCast, target 100)
    if (sim.players.includes(a.actor) && (a.type === 'receive' || a.type === 'save') && a.crit) for (const q of sim.court()) k.buff(q, 'kfSR', 'Set', P('S2', 2), {mode: 'flat', dur: {turn: P('S2', 3)}, stackless: true});
    if (p.onCourt && a.actor.onCourt && a.actor.skills.some(s => s.type === 'receive' || (s.type === 'spike' && s.sub === 'quick'))) k.buff(a.actor, 'kfS3', ['AtkTech', 'DefTech'], P('S3', 1) * (one() ? maint(p) : maint(a.actor)), {dur: {nc: P('S3', 2)}, replace: true, stackless: true});
    if (maint(p) >= P('S3', 5) && a.type === 'save' && a.crit) for (const q of sim.players) k.buff(q, 'kfS3b', ['AtkTech', 'DefTech'], P('S3', 6), {dur: {turn: P('S3', 7)}, stackless: true});
  });
  k.on('preAction', a => {
    if (a.actor !== p) return;
    if (DEF[a.type] && maint(p) >= P('S3', 3)) { a.forceCrit = true; }
    if (k.has('R4') && !DEF[a.type] && maint(p) > P('R4', 2)) a.forceCrit = true;   // 4.63.247: G 2 (60015421)
  });
  k.aura({stat: 'Spirit', val: P('S3', 4), who: q => q === p && maint(p) >= P('S3', 3)});
  // 4.63.247: R2 first part (60015212 UseEffectTypeSkill(2): a skill tagged 'Modify Results'), missing up to 4.63.246
  if (k.has('R2')) k.on('skillStart', a => { const s = a.actor && a.skill && a.actor.ch.skills[a.skill.slot]; if (p.onCourt && sim.players.includes(a.actor) && s && (s.tags || []).includes('Modify Results')) k.self('kfR2', ['Strength', 'Spirit'], P('R2', 0), {max: P('R2', 1) / P('R2', 0)}); });
  { const ls = k.skill({slot: 'S3', name: 'Save (Leadership)', type: 'save', pct: () => P('S3', 8), cd: P('S3', 9)}); if (ls) ls.cond = () => maint(p) >= P('S3', 5); }   // 4.63.247: 60013151 BuffNumber G 5
  const sb = k.sk('S4');
  k.on('blockEnd', e => { if (sb && e.acts.some(a => a.skill === sb) && e.quality !== 'PERFECT') { sim.resetCd(sb); sim.addPB(p, 'kfSB', P('S4', 2), {filter: a => a.type === 'block', ref: 'Block', dur: {touch: 99}, stackless: true}); } });
  k.on('action', a => { if (a.actor === p && a.type === 'block' && a.skill !== sb) sim.removeBuff(p, 'kfSB'); });
  // R4 only while he is on the court: from the bench or behind the libero he gives nothing (up to 4.36.2 it worked from
  // the bench too, which did not show while he always came in after rally 2)
  // rule kfR4AfterSub (4.63.236): once he has stood on the court it goes on after he is subbed out (screenshot, no capture yet);
  // a Kuroo who never came in still gives nothing
  // 4.63.247: game data 60015411 has no trigger (no ComeOnPlayer): it works from the bench as well (rule kfR4AfterSub kept for the old behaviour)
  const r4on = () => sim.cc.kfR4AfterSub === 'court' ? (p.onCourt || (p.everOnCourt && !p.behindLibero)) : true;
  if (k.has('R4')) {
    k.aura({stat: 'Strength', val: () => Math.min(P('R4', 1), P('R4', 0) / 100 * p.sec('Strength')), who: q => q !== p, when: r4on});
    k.aura({stat: 'Spirit', val: () => Math.min(P('R4', 1), P('R4', 0) / 100 * p.sec('Spirit')), who: q => q !== p, when: r4on});
    k.aura({stat: 'Strength', val: P('R4', 3), who: q => q === p && maint(p) > P('R4', 2)});
  }
};

// ---------------------------------------------------------------- Daichi Sawamura (School Flag)
K[6002] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  const F = 'dfFly';
  // Fly is counted again at the start of every round and does not pile up: one stack per Karasuno player on the court
  // (Daichi too), one more with R2 from five (videos by CYCLE, 06.09.2026, and Python, 14.09.2026: the buff lasts one
  // rally). Only these stacks give the +500 Power Attack and Receive (the buffs dfFly and dfFlyr): raised to 4 by the
  // School Flag bond, Daichi had +500 with one Karasuno player on the court and +1,000 with two. The stacks the bond adds
  // (bond) count as Fly for everything else (CYCLE: the +20 % ATK and DEF Technique from four stacks worked).
  let bond = 0;
  const fly = () => sim.stacks(p, F) + bond;
  p.st.fly = fly;
  p.st.addFly = n => { if (n > 0) bond += Math.max(0, Math.min(n, P('S1', 5) - fly())); };
  k.on('turnStart', () => {
    bond = 0; sim.removeBuff(p, F); sim.removeBuff(p, F + 'r');
    if (!p.onCourt) return;
    const kar = sim.court().filter(q => q.school === 'Karasuno').length;
    let n = Math.floor(kar / P('S1', 1)) * P('S1', 2);
    if (k.has('R2') && kar >= P('R2', 2)) n += P('R2', 3);
    if (n) { k.self(F, 'Power', P('S1', 3), {mode: 'flat', max: P('S1', 5), add: n}); k.self(F + 'r', 'Receive', P('S1', 4), {mode: 'flat', max: P('S1', 5), add: n}); }
  });
  k.on('action', a => {
    if (!p.onCourt) return;
    const f = fly(); if (!f) return;
    for (const q of sim.players) k.buff(q, 'dfS3', 'Basic', P('S3', 1) * f, {dur: {nc: P('S3', 2)}, replace: true, stackless: true});
    // rule dfS1Touch (4.63.224, JP captures 19.11.2026): S1 gives its own Basic +1/1.5/2 % per Fly on every touch of your
    // players, for 2 net crossings, next to the S3 buff (server buff 6002112x: 9 % beside 12 % and 8 % beside 6 %)
    if (sim.cc.dfS1Touch !== false && k.has('S1')) for (const q of sim.players) k.buff(q, 'dfS1', 'Basic', P('S1', 6) * f, {dur: {nc: P('S1', 7)}, replace: true, stackless: true});
    if (f >= P('S3', 5) && a.crit) sim.heal(a.actor, P('S3', 7), 'Daichi S3');
    if (k.has('R4') && a.actor === p && a.crit) sim.dfNextStr = P('R4', 2);
  });
  k.on('preAction', a => { if (isSpike(a) && sim.dfNextStr) { a.critStr = (a.critStr || 0) + sim.dfNextStr; sim.dfNextStr = 0; } });
  k.aura({stat: 'AtkTech', val: () => (fly() >= P('S3', 3) ? P('S3', 4) : 0) + (k.has('R2') && fly() >= P('R2', 0) ? P('R2', 1) : 0), who: () => true, when: () => p.onCourt});
  k.aura({stat: 'DefTech', val: () => (fly() >= P('S3', 3) ? P('S3', 4) : 0) + (k.has('R2') && fly() >= P('R2', 0) ? P('R2', 1) : 0), who: () => true, when: () => p.onCourt});
  // S3 from six Fly: the Ultimates' maximum cooldown is shorter while Daichi has six stacks and stands on the court (with
  // Fly counted every round it is no longer for good once reached)
  let cdSet = false;
  k.on('turnStart', () => { if (cdSet) return; cdSet = true; for (const q of sim.players) for (const s of q.skills) if (s.isUlt()) s.cdMods.push({get v() { return p.onCourt && fly() >= P('S3', 5) ? -P('S3', 6) : 0; }, src: 'Daichi S3'}); });
  // rule dfHeal6 (4.63.224, JP captures 19.11.2026): the 5 Stamina on your team's point only come from six Fly (6 Fly: after
  // every point, 4 Fly: never, in matches the team won every rally)
  k.on('score', () => { if (p.onCourt && (sim.cc.dfHeal6 === false || fly() >= P('S3', 5))) for (const q of sim.court()) sim.heal(q, P('S3', 8), 'Daichi S3'); });
  const es = k.sk('S2'); if (es) { es.before = a => a.bonus.push({ref: 'Power', pct: P('S2', 2) * fly()}); es.after = a => { if (a.crit) sim.nextSpikeBonus = (sim.nextSpikeBonus || 0) + P('S2', 3); }; }
  const sr = k.sk('S4'); if (sr) sr.before = a => { a.bonus.push({ref: 'Receive', pct: P('S4', 2) * fly()}); if (fly() > P('S4', 3)) a.forceCrit = true; };
};

// ---------------------------------------------------------------- Kotaro Bokuto (School Festival)
K[5505] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.aura({stat: 'Power', mode: 'flat', val: () => Math.min(P('S1', 3), Math.floor((sim.moraleGained || 0) / P('S1', 1)) * P('S1', 2)), who: q => q === p, when: () => p.onCourt});
  k.aura({stat: 'Awareness', val: P('S1', 4), who: q => q === p && sim.isAwakened()});
  // awakening is modified while he is on court: Basic +30% until he leaves
  k.on('awaken', () => { if (p.onCourt) { sim.permanentAwakening = true; sim.awakenPctOverride = P('S1', 5); } });
  let r2Morale = false; // R2: after your side exits the awakening, +120 morale at the start of the next round
  k.on('subOut', e => { if (e.p === p) { sim.permanentAwakening = false; sim.awakenPctOverride = null; sim.awakening = 0; sim.emit('awakenEnd', {}); r2Morale = false; } });
  // bokutoAlwaysAwake (off since 4.63.232, JP captures): awake from kick-off; the server awakens his side in rally 1 at 120 morale (awaken above)
  if (sim.cc.bokutoAlwaysAwake === true) k.on('matchStart', () => { if (p.onCourt) { sim.morale = 0; sim.awakenedOnce = true; sim.permanentAwakening = true; sim.awakenPctOverride = P('S1', 5); sim.emit('awaken', {}); } });
  const os = k.sk('S2'); if (os) os.before = a => { if (sim.isAwakened() && sim.opp.awakened) { a.bonus.push({ref: 'Serve', pct: P('S2', 2)}); for (const q of sim.players) for (const s of q.skills) if (s.isUlt()) sim.reduceCd(s, P('S2', 3)); } };
  k.on('turnStart', () => { if (p.onCourt) { if (r2Morale) { r2Morale = false; sim.addMorale(P('R2', 2)); } sim.addMorale(P('S3', 1)); sim.opp.awakened = sim.isAwakened(); } });
  k.on('turnEnd', () => { if (p.onCourt && sim.isAwakened()) k.self('boS3', 'Strength', P('S3', 2), {max: P('S3', 3) / P('S3', 2)}); });
  // S3 Strength and R4 spike stacks last until your side exits the awakening (video by CYCLE, 19.09.2026: Shirabu BB's Focused Set removes them)
  k.on('awakenEnd', () => { sim.removeBuff(p, 'boS3'); sim.removeBuff(p, 'boR4'); if (k.has('R2') && p.onCourt) r2Morale = true; });
  const fe = k.sk('S4'); if (fe) fe.before = a => { if (sim.isAwakened()) a.bonus.push({ref: 'Power', pct: P('S4', 2)}); };
  if (k.has('R2')) {
    k.aura({stat: 'Basic', val: P('R2', 0), who: q => q.onCourt, when: () => p.onCourt && sim.isAwakened()});
    k.aura({stat: 'Strength', val: P('R2', 1), who: q => q === p, when: () => sim.isAwakened()});
    k.on('skill', a => { if (a.actor === p && sim.isAwakened()) a.skill.cdLeft = 0; });
  }
  if (k.has('R4')) k.on('action', a => { if (a.actor === p && isSpike(a) && sim.isAwakened()) sim.addPB(p, 'boR4', P('R4', 0), {filter: isSpike, ref: 'Power', max: P('R4', 1) / P('R4', 0)}); });
};

// ---------------------------------------------------------------- Akinori Konoha (School Festival)
K[5506] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  const S = 'koSpirited';
  const sp = () => sim.stacks(p, S);
  let gainedThisRound = false;
  const addSp = n => { k.self(S, 'Power', P('S1', 2), {mode: 'flat', max: 99, add: n}); };
  k.on('turnStart', () => { gainedThisRound = false; });
  k.on('awaken', () => { if (p.onCourt && !gainedThisRound) { gainedThisRound = true; addSp(P('S1', 1)); } });
  k.on('turnEnd', () => { if (p.onCourt && sim.isAwakened() && !gainedThisRound) { gainedThisRound = true; addSp(P('S1', 1)); } });
  k.aura({stat: 'DefTech', val: () => Math.min(P('S1', 7), Math.floor((sim.moraleGained || 0) / P('S1', 5)) * P('S1', 6)), who: () => true, when: () => p.onCourt});
  const rr = k.sk('S2'); if (rr) { rr.ultIf = () => sim.isAwakened(); rr.before = a => { if (sim.isAwakened()) a.bonus.push({ref: 'Receive', pct: P('S2', 2)}); }; }
  const as = k.sk('S4');
  if (as) sim.addCdMod(as, -P('S3', 5), 'Konoha S3');
  k.on('preAction', a => {
    if (a.actor === p && DEF[a.type] && sp() < P('S3', 1)) { a.forceCrit = true; a.bonus.push({ref: a.stat, pct: P('S3', 2)}); }
    if (a.actor === p && k.has('R2')) a.bonus.push({ref: a.stat, pct: P('R2', 0) * sp()});
  });
  // the +150 % Reflex and Spirit for a defensive skill only while Konoha is on the court, like the whole skill text
  // ("While ... on the court"). 4.63.5 and 4.63.6 also gave it from the bench (after CYCLE's test video of 25.10.2026,
  // where Komi seemed to get it with Konoha on the bench); corrected on 06.11.2026: it does not work from the bench.
  k.on('skillStart', a => { if (p.onCourt && DEF[a.type] && as && as.cdLeft <= 0 && a.actor !== p) { as.cdLeft = as.maxCd(); k.buff(a.actor, 'koS3', ['Reflex', 'Spirit'], P('S3', 3), {dur: {nc: P('S3', 4)}, stackless: true}); } });
  k.aura({stat: 'Strength', val: P('S3', 7), who: q => q === p && sp() >= P('S3', 6)});
  k.aura({stat: 'Power', mode: 'flat', val: () => sp() >= P('S3', 6) ? P('S3', 8) * sp() : 0, who: q => q === p});
  if (as) {
    as.before = a => { if (sp() >= P('S4', 2)) a.forceCrit = true; };
    as.after = a => {
      if (sp() >= P('S4', 2)) {
        as.cdLeft = 0;
        if (k.has('R2') && sp() >= P('R2', 1)) { if (!sim.isAwakened()) sim.addMorale(P('R2', 2)); else for (const q of sim.players) k.buff(q, 'koR2', ['Strength', 'Spirit'], P('R2', 3), {max: P('R2', 4)}); }
        const b = p.buffs.find(x => x.key === S); if (b) { b.stacks -= P('S4', 3); if (b.stacks <= 0) sim.removeBuff(p, S); }
      }
    };
  }
  if (k.has('R4')) { k.on('matchStart', () => addSp(P('R4', 0))); k.on('turnStart', () => { if (as) as.baseCd = sim.isAwakened() ? 8 - P('R4', 1) : 8; }); }
  // R2's +30 % Strength and Spirit last "until AKINORI KONOHA (School Festival) leaves the court" (skill text): they end
  // when he is substituted out (06.11.2026; up to 4.63.17 they stayed for the rest of the match)
  k.on('subOut', e => { if (e.p === p) for (const q of sim.players) sim.removeBuff(q, 'koR2'); });
};

// ---------------------------------------------------------------- Haruki Komi (School Festival, libero)
K[5507] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  const moraleTag = q => Object.values(q.ch.skills).some(s => (s.tags || []).includes('Team Morale'));
  k.on('turnStart', () => {
    const n = sim.court().filter(moraleTag).length;
    if (n) { sim.addMorale(P('S1', 2) * n); k.self('kmS1', ['Receive', 'Save'], Math.min(P('S1', 4), P('S1', 3) * n), {dur: {turn: P('S1', 5)}, replace: true, stackless: true}); }
    p.st.kmCrit = n > P('S1', 6);
  });
  k.on('preAction', a => {
    if (a.actor !== p) return;
    if (a.type === 'receive' && p.st.kmCrit) a.forceCrit = true;
    if (k.has('R4') && (sim.isAwakened() || p.st.kmAwThisRound)) a.bonus.push({ref: a.stat, pct: P('R4', 2)});
  });
  // S2's "the first Save resulting from the opponent's block in each round is guaranteed to be PERFECT" has no trigger here:
  // the engine has no save after the opponent's block (that block only costs stamina), saves follow a BAD receive
  const sr = k.sk('S2'); if (sr) sr.before = a => { if (sim.isAwakened()) a.forceCrit = true; };
  // R2: after a PERFECT save of his, the next spiker has +2000 Power Attack for the round (up to 4.63.3 missing)
  if (k.has('R2')) {
    let next = false;
    k.on('action', a => { if (a.actor === p && a.type === 'save' && a.quality === 'PERFECT') next = true; });
    k.on('preAction', a => { if (next && isSpike(a)) { next = false; k.buff(a.actor, 'kmR2', 'Power', P('R2', 2), {mode: 'flat', dur: {turn: P('R2', 3)}, stackless: true}); } });
  }
  const de = k.sk('S4');
  k.on('awakenEnd', () => { if (p.onCourt && de) { sim.resetCd(de); k.self('kmS3', 'Receive', P('S3', 1), {dur: {touch: 99}, stackless: true}); } });
  k.on('action', a => { if (a.actor === p && a.type === 'receive') sim.removeBuff(p, 'kmS3'); if (a.actor === p && k.has('R4')) sim.nextSpikeBonus = (sim.nextSpikeBonus || 0) + P('R4', 0); });
  if (de) {
    de.after = () => { if (sim.isAwakened() && p.onCourt) de.cdLeft = 0; };
    de.before = a => { const s = sim.lastOppSpike || {}; a.bonus.push({ref: 'Receive', pct: s.sub === 'quick' ? P('S4', 3) : P('S4', 2)}); };
  }
  k.aura({stat: 'DefTech', val: P('S3', 2), who: q => q === p && sim.isAwakened()});
  k.on('awaken', () => { p.st.kmAwThisRound = true; });
  k.on('turnEnd', () => { if (p.onCourt && (sim.isAwakened() || p.st.kmAwThisRound)) k.self('kmS3s', 'Spirit', P('S3', 3), {max: P('S3', 4) / P('S3', 3)}); p.st.kmAwThisRound = false; });
  if (k.has('R2')) k.aura({stat: 'Receive', mode: 'flat', val: () => P('R2', 0) + (sim.opp.awakened ? P('R2', 1) : 0), who: q => q === p && sim.isAwakened()});
};

// ---------------------------------------------------------------- Kei Tsukishima (Halloween)
K[6101] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.on('action', a => {
    if (a.actor === p) k.self('thIntel', ['Quick', 'Block'], P('S1', 2), {max: P('S1', 3)});
    if (p.onCourt && a.crit && (isSpike(a) || a.type === 'block')) sim.oppDebuff(isSpike(a) ? 'front' : 'all', 'thImp', 8);
  });
  const hh = k.sk('S2'), rib = k.sk('S4');
  if (hh) hh.after = () => { if (sim.servingSide === 'opp') k.self('thHH', 'Quick', P('S2', 2), {mode: 'flat', dur: {nc: P('S2', 3)}, stackless: true}); };
  k.on('turnEnd', () => { const n = sim.stacks(p, 'thIntel'); sim.removeBuff(p, 'thIntel'); if (n) sim.addPB(p, 'thS3', P('S3', 2) * n / P('S3', 1), {ref: null, max: 999, add: 1}); const b = p.buffs.find(x => x.key === 'thS3'); if (b) b.val = Math.min(P('S3', 3), b.val); });
  k.on('oppSpike', () => { if (sim.oppHasDebuff('any')) p.st.thBlockCrit = Math.min(P('S3', 4), (p.st.thBlockCrit || 0) + 1); });
  k.on('preAction', a => { if (a.actor === p && a.type === 'block' && p.st.thBlockCrit) { a.forceCrit = true; p.st.thBlockCrit--; } });
  if (rib) {
    rib.after = () => { if (sim.serveSkillThisRally) { rib.cdLeft = 0; k.self('thS3b', 'Block', P('S3', 5), {mode: 'flat', dur: {turn: 1}, stackless: true}); } };
    k.on('skillStart', a => { if (a.actor !== p && a.type === 'block' && a.isUlt) { sim.resetCd(rib); k.self('thRIB', 'Block', P('S4', 2), {mode: 'flat', dur: {turn: P('S4', 3)}, stackless: true}); if (k.has('R2')) p.st.thNextBlock = P('R2', 5); } if (k.has('R2') && a.actor !== p && isSpike(a) && a.isUlt) p.st.thNextSpike = P('R2', 4); });
  }
  k.on('preAction', a => {
    if (a.actor !== p) return;
    if (isSpike(a) && p.st.thNextSpike) { a.bonus.push({ref: 'Quick', pct: p.st.thNextSpike}); p.st.thNextSpike = 0; }
    if (a.type === 'block' && p.st.thNextBlock) { a.bonus.push({ref: 'Block', pct: p.st.thNextBlock}); p.st.thNextBlock = 0; }
  });
  k.on('action', a => { if (a.type === 'serve' && a.isSkill) sim.serveSkillThisRally = true; });
  k.on('turnStart', () => { sim.serveSkillThisRally = false; });
  if (k.has('R4')) {
    k.aura({stat: 'Spirit', val: P('R4', 1), who: q => q === p && rib && rib.maxCd() !== P('R4', 0)});
    k.aura({stat: 'Strength', val: P('R4', 3), who: q => q === p && hh && hh.maxCd() !== P('R4', 2)});
  }
};

// ---------------------------------------------------------------- Tadashi Yamaguchi (Halloween)
K[6102] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('yaS1', ['Serve', 'Receive'], P('S1', 1));
  let effort = 0, consumed = 0;
  k.on('skillStart', a => { if (!p.onCourt && a.isUlt) effort += P('S1', 2); });
  k.on('ult', () => {});
  k.on('turnEnd', () => {
    const n = Math.min(P('S3', 1), effort); if (!n) return; effort -= n; consumed += n;
    k.self('yaS3', 'Serve', P('S3', 3) * n, {mode: 'flat', max: 1, replace: true, stackless: true});
    sim.addPB(p, 'yaS3p', P('S3', 4) * n, {filter: a => a.type === 'serve', ref: 'Serve', replace: true, stackless: true});
    if (k.has('R2') && consumed > P('R2', 1)) k.self('yaR2s', 'Strength', P('R2', 2), {stackless: true});
  });
  k.aura({stat: 'Serve', val: () => effort * P('S1', 3), who: q => q === p});
  k.on('score', () => { if (sim.servingSide === 'us' && sim.atSlot(1) === p) for (const q of sim.players) k.buff(q, 'yaS3t', ['AtkTech', 'DefTech'], P('S3', 5), {max: P('S3', 6)}); });
  const uw = k.sk('S4'); if (uw) uw.before = a => { a.forceCrit = true; };
  if (k.has('R2')) {
    const ready = () => p.skills.some(s => s.type === 'serve' && s.cdLeft <= 0);
    k.aura({stat: 'AtkTech', val: P('R2', 0), who: () => true, when: ready}); k.aura({stat: 'DefTech', val: P('R2', 0), who: () => true, when: ready});
  }
  if (k.has('R4')) {
    k.on('turnStart', () => { if (!p.onCourt || !uw) return; if (uw.cdLeft <= 0) k.self('yaR4', 'Serve', P('R4', 0), {mode: 'flat', dur: {turn: 1}, stackless: true}); else sim.resetCd(uw); });
    k.on('subIn', e => { if (e.p === p) { const v = Math.min(P('R4', 3), effort * P('R4', 2)); for (const q of sim.players) k.buff(q, 'yaR4t', ['AtkTech', 'DefTech'], v, {stackless: true}); } });
  }
};

})(typeof window !== 'undefined' ? window : globalThis);

// ---- kits_jp3.js
/* HFH Simulator – kits for JP-only SP characters (part 3): the JP update of 26.11.2026 (hfh-builder texts, JP client stats).
 * Kiyoomi Sakusa (Winter Break) 5604, Motoya Komori (Winter Break) 5605, Aran Ojiro (Winter Sports) 5703, Koshi Sugawara
 * (Winter Sports) 5704, their bonds 1264 / 1265 and memories 215604 / 245605 / 215703 / 235704.
 * Not checked against the server yet (no captures): built from the skill texts. Where a text cannot be followed exactly, the
 * comment says what the simulator does instead. [Germaphobe] is one debuff (key 'germ') for every source, so the stacks of
 * Sakusa, Komori and the memory share the limit of 10. */
(function (root) {
'use strict';
const HFH = root.HFH, K = HFH.KITS, B = HFH.BONDS, M = HFH.MEMS;
const isSpike = HFH.isSpike, isPower = HFH.isPower, isQuick = HFH.isQuick;
const TOUCH = {serve: 1, receive: 1, set: 1, spike: 1, block: 1, save: 1, dump: 1};
const GERM = 'germ';
const germ = (sim, q, n, pct, max) => sim.addDebuff(q, GERM, 'Basic', -pct, {max, add: n});
const own = (sim, a) => a && a.actor && sim.players.includes(a.actor);

// ---------------------------------------------------------------- Kiyoomi Sakusa (Winter Break)
K[5604] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  const SD = 'sakSD', sd = () => sim.stacks(p, SD);
  // S1 PERFECTIONIST: Power and Receive +%; a touch that is not PERFECT (either side) gives every player on the court a stack of
  // [Germaphobe] (Basic -2 % each, up to 10, for the match). The opponent's touches are not simulated one by one: each of its
  // touches (oppTouch) counts as not PERFECT, and the opponent gets the debuff as a marker.
  k.self('sakS1', ['Power', 'Receive'], P('S1', 1));
  const spread = () => { if (!p.onCourt) return; for (const q of sim.court()) germ(sim, q, P('S1', 2), P('S1', 3), P('S1', 4)); sim.oppDebuff('all', 'sakGerm', 99); };
  k.on('action', a => { if (own(sim, a) && TOUCH[a.type] && !a.crit) spread(); });
  k.on('oppTouch', () => spread());
  // S3 NO REGRETS: every debuff stack he loses gives him a [Self-Discipline] stack (Receive +2 % each, up to 50, for the match);
  // over 10 stacks [ADVANTAGEOUS SPIKE] counts as an Ultimate with 4 net crossings more cooldown, and his spikes get +300 % of
  // Power ATK; over 20 stacks Power ATK +2400/4200/6000 for the match
  k.on('debuffLost', e => { if (e.p === p && k.has('S3')) k.self(SD, 'Receive', P('S3', 3), {max: P('S3', 4), add: e.n * P('S3', 2) / P('S3', 1)}); });
  const as = k.sk('S2');
  if (as) {
    as.ultIf = () => k.has('S3') && sd() > P('S3', 6);
    let longer = false;
    k.on('debuffLost', () => { if (!longer && as.ultIf()) { longer = true; as.cdMods.push({v: P('S3', 7), src: 'sakS3'}); } });
    // S2: each [Self-Discipline] stack Power ATK +10 %, up to 150 %, for 2 net crossings
    as.before = () => k.self('sakS2', 'Power', Math.min(P('S2', 3), sd() * P('S2', 2)), {dur: {nc: P('S2', 4)}, stackless: true, replace: true});
  }
  k.on('preAction', a => {
    if (a.actor !== p) return;
    if (isSpike(a) && k.has('S3') && sd() > P('S3', 6)) a.bonus.push({ref: 'Power', pct: P('S3', 8)});
    // R4: receive power +20 % of Receive per stack (up to 600 %); a spike gives Strength +7.5 % per stack (up to 150 %) for 2 nc
    if (k.has('R4') && a.type === 'receive') a.bonus.push({ref: 'Receive', pct: Math.min(P('R4', 1), sd() * P('R4', 0))});
    if (k.has('R4') && isSpike(a)) k.self('sakR4', 'Strength', Math.min(P('R4', 3), sd() * P('R4', 2)), {dur: {nc: P('R4', 4)}, stackless: true, replace: true});
  });
  k.aura({stat: 'Power', mode: 'flat', val: () => P('S3', 10), who: q => q === p, when: () => k.has('S3') && sd() > P('S3', 9)});
  // S4 POWERFUL RECEIVE: critical with +60 % of Receive when he got a debuff in this rally
  const pr = k.sk('S4');
  if (pr) pr.before = a => { if (p.debuffRally === sim.rally) { a.forceCrit = true; a.bonus.push({ref: 'Receive', pct: P('S4', 2)}); } };
  // R2: a debuff he gets: Spirit +20 %, up to 100 %, for 1 round; a debuff he loses resets [POWERFUL RECEIVE]
  if (k.has('R2')) {
    k.on('debuffGained', e => { if (e.p === p) k.self('sakR2', 'Spirit', P('R2', 0), {max: P('R2', 1) / P('R2', 0), dur: {turn: P('R2', 2)}}); });
    k.on('debuffLost', e => { if (e.p === p && pr) sim.resetCd(pr); });
  }
};

// ---------------------------------------------------------------- Motoya Komori (Winter Break, libero)
K[5605] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S1 KEY TO THE TEAM: Set and Receive +1200/2100/3000; after his set the next spike is critical if its spiker has a debuff;
  // a critical touch of a teammate with a debuff makes his next set critical
  k.self('koS1', ['Set', 'Receive'], P('S1', 1), {mode: 'flat'});
  let setCrit = false, spikeCrit = false;
  k.on('action', a => {
    if (a.actor === p && a.type === 'set') spikeCrit = true;
    else if (isSpike(a)) spikeCrit = false;
    if (p.onCourt && own(sim, a) && a.actor !== p && a.crit && sim.hasDebuff(a.actor)) setCrit = true;
  });
  k.on('preAction', a => {
    if (a.actor === p && a.type === 'set' && setCrit) { setCrit = false; a.forceCrit = true; }
    if (isSpike(a) && own(sim, a) && spikeCrit && sim.hasDebuff(a.actor)) a.forceCrit = true;
  });
  // S2 ALL-AROUND DEFENSIVE GUARDIAN: after the receive every player on our court loses 1 debuff stack and gets 1 [Germaphobe]
  const dg = k.sk('S2');
  if (dg) dg.after = () => { for (const q of sim.court()) { sim.removeDebuff(q, null, P('S2', 2)); germ(sim, q, P('S2', 3), P('S2', 4), P('S2', 5)); } };
  // S3 TEAM SUPPORT: Set +2000/3500/5000; a teammate with a debuff who touches the ball: Strength and Spirit +12/21/30 %, up to
  // 60 %, for 1 round, then 1 of his debuff stacks goes; after [GAME-CHANGING SET]: Set -7000 (1 stack, 2 rounds) and his set power
  // +50 % of Set, up to 150 %, for the match
  k.self('koS3', 'Set', P('S3', 1), {mode: 'flat'});
  k.on('action', a => {
    if (!p.onCourt || !own(sim, a) || !TOUCH[a.type] || !sim.hasDebuff(a.actor)) return;
    k.buff(a.actor, 'koS3', ['Strength', 'Spirit'], P('S3', 2), {max: P('S3', 3) / P('S3', 2), dur: {turn: P('S3', 4)}});
    sim.removeDebuff(a.actor, null, P('S3', 5));
  });
  // S4 GAME-CHANGING SET: with a debuff on him all his debuffs go, its cooldown is reset and the set gets +80 % of Set
  const gc = k.sk('S4');
  if (gc) {
    let reset = false;
    gc.before = a => { reset = false; if (sim.hasDebuff(p)) { sim.removeDebuff(p, null); reset = true; a.bonus.push({ref: 'Set', pct: P('S4', 2)}); } };
    gc.after = () => {
      if (reset) sim.resetCd(gc);
      if (k.has('S3')) { k.self('koS3d', 'Set', -P('S3', 6), {mode: 'flat', max: P('S3', 7), dur: {turn: P('S3', 8)}}); sim.addPB(p, 'koS3p', P('S3', 9), {filter: a => a.type === 'set', ref: 'Set', max: P('S3', 10) / P('S3', 9)}); }
    };
  }
  // R2: Strength +60 % on the court; a teammate's Power spike: +20 % of Power ATK for every debuff stack he got this match (up to
  // 200 %); a Quick spike: Quick ATK +10 % per stack (up to 60 %) for 2 nc
  if (k.has('R2')) {
    k.aura({stat: 'Strength', val: P('R2', 0), who: q => q === p, when: () => p.onCourt});
    k.on('preAction', a => {
      if (!p.onCourt || !own(sim, a) || !isSpike(a)) return;
      const n = a.actor.debuffsGot || 0;
      if (isPower(a)) a.bonus.push({ref: 'Power', pct: Math.min(P('R2', 3), Math.floor(n / P('R2', 1)) * P('R2', 2))});
      else k.buff(a.actor, 'koR2q', 'Quick', Math.min(P('R2', 7), Math.floor(n / P('R2', 5)) * P('R2', 6)), {dur: {nc: P('R2', 8)}, stackless: true, replace: true});
    });
  }
  // R4: at the start of each round our players Spirit +60 % (1 round) and 1 [Germaphobe]; at the end 1 [Germaphobe] goes and
  // Strength +60 % (1 round)
  if (k.has('R4')) {
    k.on('turnStart', () => { if (!p.onCourt) return; for (const q of sim.court()) { k.buff(q, 'koR4s', 'Spirit', P('R4', 0), {dur: {turn: P('R4', 1)}, stackless: true}); germ(sim, q, P('R4', 2), 2, 10); } });
    k.on('turnEnd', () => { if (!p.onCourt) return; for (const q of sim.court()) { sim.removeDebuff(q, GERM, P('R4', 3)); k.buff(q, 'koR4t', 'Strength', P('R4', 4), {dur: {turn: P('R4', 5)}, stackless: true}); } });
  }
};

// ---------------------------------------------------------------- Aran Ojiro (Winter Sports)
K[5703] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  const BC = 'arBC';
  // S1 ULTIMATE OFFENSE: Power +%; each round on the court +4 [Bold and Carefree] (Awareness -5 % each, up to 10); every stack
  // gained costs 12 Stamina, every stack lost gives 10 back
  k.self('arS1', 'Power', P('S1', 1));
  const gain = n => { if (n <= 0) return; const b = sim.stacks(p, BC); sim.addDebuff(p, BC, 'Awareness', -P('S1', 3), {max: P('S1', 4), add: n}); const got = sim.stacks(p, BC) - b; if (got > 0) sim.drain(p, Math.floor(got / P('S1', 5)) * P('S1', 6)); };
  k.on('turnStart', () => { if (p.onCourt) gain(P('S1', 2)); });
  k.on('debuffLost', e => { if (e.p === p && (e.key === BC || e.key == null)) sim.heal(p, Math.floor(e.n / P('S1', 7)) * P('S1', 8), 'Aran WS S1'); });
  // S2 EXPERT SERVE: Strength +10 % for 1 round; critical below 60 Stamina
  const es = k.sk('S2');
  if (es) { es.before = a => { if (p.stamina < P('S2', 4)) a.forceCrit = true; }; es.after = () => k.self('arS2', 'Strength', P('S2', 2), {dur: {turn: P('S2', 3)}, stackless: true}); }
  // S3 EXCEPTIONAL STRENGTH: a serve skill of our side gives him 2 [Bold and Carefree]; every 20 Stamina he recovers Power +%
  let healed = 0;
  k.on('skillStart', a => { if (p.onCourt && own(sim, a) && a.type === 'serve' && k.has('S3')) gain(P('S3', 1)); });
  k.on('heal', e => { if (e.p === p && e.n > 0) healed += e.n; });
  k.aura({stat: 'Power', val: () => k.has('S3') ? Math.min(P('S3', 4), Math.floor(healed / P('S3', 2)) * P('S3', 3)) : 0, who: q => q === p});
  // S4 BOLD SPIKE: below 40 Stamina Strength +100 % for 2 nc
  const bs = k.sk('S4');
  if (bs) bs.before = () => { if (p.stamina < P('S4', 2)) k.self('arS4', 'Strength', P('S4', 3), {dur: {nc: P('S4', 4)}, stackless: true}); };
  // R2: his Stamina does not fall below 25; at the end of each round our players +5 Stamina and one stack goes
  if (k.has('R2')) {
    p.stFloor = P('R2', 0);
    k.on('turnEnd', () => { if (!p.onCourt) return; for (const q of sim.court()) sim.heal(q, P('R2', 1), 'Aran WS R2'); sim.removeDebuff(p, BC, P('R2', 2)); });
  }
  // R4: a teammate losing a debuff gives him 2 Stamina; his spike costs 20 Stamina and gets +300 % of Power ATK; below 40 Stamina
  // Power ATK +4000
  if (k.has('R4')) {
    k.on('debuffLost', e => { if (p.onCourt && e.p !== p && sim.players.includes(e.p)) sim.heal(p, P('R4', 0), 'Aran WS R4'); });
    k.on('preAction', a => { if (a.actor === p && isSpike(a)) { sim.drain(p, P('R4', 1)); a.bonus.push({ref: 'Power', pct: P('R4', 2)}); } });
    k.aura({stat: 'Power', mode: 'flat', val: P('R4', 5), who: q => q === p && q.stamina < P('R4', 4)});
  }
};

// ---------------------------------------------------------------- Koshi Sugawara (Winter Sports, setter)
K[5704] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  const CO = 'suwCo';
  const coop = n => { if (n > 0) k.self(CO, ['Set', 'Serve'], P('S1', 4), {max: P('S1', 5), add: n}); };
  const coN = () => sim.stacks(p, CO + ':Set');
  // S1 COURT AWARENESS: at the start of each round our players lose 20 % of their current Stamina; every 10 lost gives him a
  // [Cooperation] stack (Set and Serve +0.5/1/1.5 % each, up to 20)
  let lostAcc = 0;
  const drainAll = pct => { let lost = 0; for (const q of sim.court()) { const b = q.stamina; sim.drain(q, b * pct / 100); lost += b - q.stamina; } return lost; };
  k.on('turnStart', () => {
    if (!p.onCourt) return;
    lostAcc += drainAll(P('S1', 1));
    const n = Math.floor(lostAcc / P('S1', 2)); lostAcc -= n * P('S1', 2); coop(n * P('S1', 3));
    // R2: below 80 Stamina Set +1500 (1 round) and 4 stacks, below 60 two more; total court Stamina below 540: ATK/DEF Tech +20 %
    if (k.has('R2')) {
      if (p.stamina < P('R2', 0)) { k.self('suwR2s', 'Set', P('R2', 1), {mode: 'flat', dur: {turn: P('R2', 2)}, stackless: true}); coop(P('R2', 3)); }
      if (p.stamina < P('R2', 4)) coop(P('R2', 5));
      if (sim.court().reduce((s, q) => s + q.stamina, 0) < P('R2', 6)) for (const q of sim.court()) k.buff(q, 'suwR2t', ['AtkTech', 'DefTech'], P('R2', 7), {dur: {turn: P('R2', 8)}, stackless: true});
    }
    // R4: every point of Stamina below the maximum Basic +0.5 %, up to 30 %, for 1 round
    if (k.has('R4')) for (const q of sim.court()) k.buff(q, 'suwR4', 'Basic', Math.min(P('R4', 2), Math.floor((q.maxStamina - q.stamina) / P('R4', 0)) * P('R4', 1)), {dur: {turn: P('R4', 3)}, stackless: true, replace: true});
  });
  // S2 DISRUPTIVE SERVE: the receiver's Basic -20 % (1 round; the opponent is a marker); over 10 stacks our players Basic +10 %
  // for 1 round. R2: always critical, the debuff lasts 1 round.
  const ds = k.sk('S2');
  if (ds) {
    ds.before = a => { if (k.has('R2')) a.forceCrit = true; };
    ds.after = () => { sim.oppDebuff('back', 'suwDS', 2 * P('S2', 3)); if (coN() > P('S2', 4)) for (const q of sim.court()) k.buff(q, 'suwS2', 'Basic', P('S2', 5), {dur: {turn: P('S2', 6)}, stackless: true}); };
  }
  // S3 STRONG-WILLED: a ball-touching skill of our side takes 2 stacks and gives that player ATK/DEF Tech +1/2/4 %, up to 40 %;
  // at the end of the round every stack taken gives our players 1 Stamina and Basic +3 % (1 round)
  let used = 0;
  k.on('skillStart', a => {
    if (!p.onCourt || !own(sim, a) || !k.has('S3') || !TOUCH[a.type] || coN() < 1) return;
    const n = Math.min(P('S3', 1), coN()); for (const st of ['Set', 'Serve']) { const b = p.buffs.find(x => x.key === CO + ':' + st); if (b) b.stacks -= n; }
    p.buffs = p.buffs.filter(x => !(x.key.startsWith(CO + ':') && x.stacks <= 0)); used += n;
    k.buff(a.actor, 'suwS3', ['AtkTech', 'DefTech'], P('S3', 2), {max: P('S3', 3) / P('S3', 2)});
  });
  k.on('turnEnd', () => {
    if (used > 0 && p.onCourt) { const m = Math.floor(used / P('S3', 4)); for (const q of sim.court()) { sim.heal(q, m * P('S3', 5), 'Sugawara WS S3'); k.buff(q, 'suwS3e', 'Basic', m * P('S3', 6), {dur: {turn: P('S3', 7)}, stackless: true, replace: true}); } }
    used = 0;
    // R4: players below 40 Stamina +10 at the end of the round
    if (k.has('R4') && p.onCourt) for (const q of sim.court()) if (q.stamina < P('R4', 6)) sim.heal(q, P('R4', 7), 'Sugawara WS R4');
  });
  // S4 CAREFUL SET: our players lose 10 % of their current Stamina; the spiker gets ATK Tech +2 % per Stamina point he lost, for
  // 2 nc; below 80 Stamina the set and the spike are critical; a spiker below 40 Stamina gets +150 % of his stat on the spike
  const cs = k.sk('S4');
  if (cs) {
    cs.before = a => {
      const t = a.extra && a.extra.target, b = t ? t.stamina : 0;
      drainAll(P('S4', 2));
      if (t) { k.buff(t, 'suwS4', 'AtkTech', Math.floor((b - t.stamina) / P('S4', 3)) * P('S4', 4), {dur: {nc: P('S4', 5)}, stackless: true, replace: true}); if (t.stamina < P('S4', 7)) sim.nextSpikeBonus = (sim.nextSpikeBonus || 0) + P('S4', 8); }
      if (p.stamina < P('S4', 6)) { a.forceCrit = true; sim.suwSpikeCrit = true; }
    };
  }
  k.on('preAction', a => { if (isSpike(a) && own(sim, a) && sim.suwSpikeCrit) { sim.suwSpikeCrit = false; a.forceCrit = true; } });
  // R4: when he first enters the game, his Stamina -24 and Serve/Set +2000 for the match
  if (k.has('R4')) {
    const enter = () => { sim.drain(p, P('R4', 4)); k.self('suwR4e', ['Serve', 'Set'], P('R4', 5), {mode: 'flat', stackless: true}); };
    k.on('matchStart', () => { if (p.onCourt) enter(); });
    k.on('subIn', e => { if (e.p === p && e.first) enter(); });
  }
};

// ---------------------------------------------------------------- bonds
B[1264] = (sim, P) => { // Winter Break: Sakusa's touch gives Komori ATK Tech, Komori's touch gives Sakusa DEF Tech (1 round)
  const sa = sim.byId[5604], ko = sim.byId[5605]; if (!sa || !ko) return;
  sim.on('action', a => {
    if (a.actor === sa) sim.addBuff(ko, 'bWBa', 'AtkTech', Math.min(P(1), P(0) / 100 * sa.sec('AtkTech')), {dur: {turn: P(2)}, stackless: true, replace: true});
    if (a.actor === ko) sim.addBuff(sa, 'bWBd', 'DefTech', Math.min(P(4), P(3) / 100 * ko.sec('DefTech')), {dur: {turn: P(5)}, stackless: true, replace: true});
  });
};
B[1265] = (sim, P) => { // Winter Sports: [CAREFUL SET] -8 cooldown, 2 [Bold and Carefree] off each round end, Strength/Spirit when we counter
  const ar = sim.byId[5703], su = sim.byId[5704];
  const cs = su && su.skills.find(s => s.slot === 'S4'); if (cs) cs.cdMods.push({v: -P(0), src: 'bWS'});
  if (ar) sim.on('turnEnd', () => sim.removeDebuff(ar, 'arBC', P(1)));
  if (sim.counter) for (const q of sim.players) sim.addBuff(q, 'bWSc', ['Strength', 'Spirit'], P(2) + (/\(Winter Sports\)/.test(q.name) ? P(3) : 0));
};

// ---------------------------------------------------------------- memories
const me = (k, a) => a.actor === k.p;
M[215604] = (k, P) => { // Sakusa WB: Receive +% at the start of a round with a debuff; a debuff he gets: Power +%, up to 15 stacks
  k.on('turnStart', () => { if (k.sim.hasDebuff(k.p)) k.self('mSa1', 'Receive', P(0), {dur: {turn: 1}, stackless: true}); });
  k.on('debuffGained', e => { if (e.p === k.p) k.self('mSa2', 'Power', P(1), {max: P(2)}); });
};
M[245605] = (k, P) => { // Komori WB: Set +%; a touch without a debuff: 1 [Germaphobe] and touch power +60..120 % for 2 nc
  k.self('m1', 'Set', P(0));
  k.on('preAction', a => { if (me(k, a) && TOUCH[a.type] && !k.sim.hasDebuff(k.p)) { germ(k.sim, k.p, P(1), P(2), P(3)); k.sim.addPB(k.p, 'mKo2', P(4), {ref: null, dur: {nc: P(5)}, stackless: true}); } });
};
M[215703] = (k, P) => { // Aran WS: Power +%; a Power skill below 40 Stamina: spike power +60..120 % for 2 nc
  k.self('m1', 'Power', P(0));
  k.on('preAction', a => { if (me(k, a) && isPower(a) && a.isSkill && k.p.stamina < P(1)) k.sim.addPB(k.p, 'mAr2', P(2), {filter: isSpike, ref: 'Power', dur: {nc: P(3)}, stackless: true}); });
};
M[235704] = (k, P) => { // Sugawara WS: Set +%; his set skill: Strength for everyone by his missing Stamina; his serve skill: morale +20
  k.self('m1', 'Set', P(0));
  k.on('skillStart', a => {
    if (!me(k, a)) return;
    if (a.type === 'set') { const v = Math.min(P(3), Math.floor((k.p.maxStamina - k.p.stamina) / P(1)) * P(2)); for (const q of k.sim.court()) k.buff(q, 'mSu2', 'Strength', v, {dur: {nc: P(4)}, stackless: true, replace: true}); }
    if (a.type === 'serve') k.sim.addMorale(P(5));
  });
};

})(typeof window !== 'undefined' ? window : globalThis);

// ---- kits_global.js
/* HFH Simulator – kits for Global SP characters. */
(function (root) {
'use strict';
const HFH = root.HFH, K = HFH.KITS;
const isSpike = HFH.isSpike, isPower = HFH.isPower, isQuick = HFH.isQuick;
const DEF = {block: true, receive: true, save: true};

// ---------------------------------------------------------------- Shoyo Hinata (Sakura)
K[5001] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.aura({stat: 'DefTech', val: P('S1', 1), who: q => q.front, when: () => p.onCourt});
  k.on('action', a => { if (a.actor === p && a.crit) k.self('hsS1', 'AtkTech', P('S1', 2), {max: P('S1', 3)}); });
  const sl = k.sk('S2'); if (sl) sl.after = () => { for (const q of sim.players) k.buff(q, 'hsSL', 'Basic', P('S2', 2), {dur: {nc: P('S2', 3)}, stackless: true}); };
  k.aura({stat: 'DefTech', val: P('S3', 1), who: q => q.back, when: () => p.back});
  k.on('receiveEnd', e => { if (e.quality !== 'BAD') k.self('hsS3q', 'Quick', P('S3', 2), {dur: {nc: P('S3', 3)}, stackless: true}); if (e.a.crit) p.st.hsAw = true; });
  k.on('preAction', a => { if (a.actor === p && isQuick(a) && p.st.hsAw) { p.st.hsAw = false; k.self('hsS3a', 'Awareness', P('S3', 4), {dur: {touch: 1}, stackless: true}); } });
  const ss = k.sk('S4'); if (ss) ss.before = a => { (a.critBonus = a.critBonus || []).push({ref: 'Quick', pct: P('S4', 2)}); };
  if (k.has('R2')) { k.self('hsR2', 'AtkTech', P('R2', 0)); k.on('action', a => { if (a.actor === p && isQuick(a) && a.crit) { a.extra.ignoreBlock = true; sim.oppDebuff('all', 'hsR2', P('R2', 2)); } }); }
  if (k.has('R4')) {
    k.self('hsR4', 'Strength', P('R4', 0));
    k.on('matchStart', () => { const aw = p.sec('Awareness'); if (aw > 0) { k.self('hsR4a', 'Awareness', -aw); k.self('hsR4s', 'Strength', aw / P('R4', 2) * P('R4', 3)); } });
    k.on('preAction', a => { if (a.actor === p && isQuick(a)) a.critStr = (a.critStr || 0) + Math.min(P('R4', 5), P('R4', 4) / 100 * Math.max(0, p.sec('Awareness'))); });
  }
};

// ---------------------------------------------------------------- Kenma Kozume (Sakura)
K[5003] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.aura({stat: 'Reflex', val: P('S1', 1), who: () => true, when: () => p.onCourt});
  k.aura({stat: 'Reflex', val: () => Math.min(sim.keFortMax || P('S1', 4), sim.keFort || 0) * P('S1', 3), who: () => true});
  const fort = n => { sim.keFort = Math.min(sim.keFortMax || P('S1', 4), (sim.keFort || 0) + n); }; // keFortMax: bond Sakura
  p.st.fort = fort;
  k.on('receiveEnd', e => { if (p.onCourt) fort(P('S1', 2) + (e.quality !== 'BAD' ? P('S1', 5) : 0)); });
  k.on('action', a => { if (p.onCourt && a.type === 'save') fort(P('S1', 2) + P('S1', 5)); });
  const ht = k.sk('S2'); if (ht) ht.after = a => { const t = a.extra.target; if (t && t.back) sim.addPB(t, 'keHT', P('S2', 2), {filter: isSpike, ref: null, dur: {touch: 1}, stackless: true}); };
  k.on('preAction', a => { if (a.actor === p && (a.type === 'set' || a.type === 'dump')) k.self('keS3', 'Awareness', P('S3', 1) / 100 * p.sec('Reflex'), {dur: {touch: 1}, replace: true}); });
  if (k.has('R2')) k.on('action', a => { if (a.actor === p && (a.type === 'set' || a.type === 'dump')) sim.keNextStr = Math.min(P('R2', 1), P('R2', 0) / 100 * p.sec('Reflex')); });
  k.on('preAction', a => { if ((isSpike(a) || a.type === 'dump') && a.actor !== p && sim.keNextStr) { a.critStr = (a.critStr || 0) + sim.keNextStr; sim.keNextStr = 0; } });
  if (k.has('R4')) k.on('concede', () => { if (p.onCourt) fort(P('R4', 5)); });
};

// ---------------------------------------------------------------- Ryunosuke Tanaka (Sakura)
K[5004] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('tsaS1', ['Receive', 'Power'], P('S1', 1));
  let tense = false, reduces = 0, rpUsed = 0, firstSpikeRound = true;
  const tenseHit = () => { if (tense) { reduces++; sim.oppDebuff('front', 'taTense', 4); } };
  k.on('turnStart', () => { firstSpikeRound = true; });
  k.on('action', a => {
    if (a.crit && a.actor.side !== 'opp') tenseHit();
    if (k.has('R4') && a.crit) k.self('tsaR4', 'Strength', P('R4', 1), {max: P('R4', 2) / P('R4', 1)});
  });
  if (k.has('R2')) {
    k.on('oppReceive', e => { if (!e.perfect && (p.onCourt || k.has('R4'))) tenseHit(); });
    let dbs = 0; const orig = sim.oppDebuff.bind(sim);
    sim.oppDebuff = (row, key, nc) => { orig(row, key, nc); dbs = Math.min(P('R2', 4) / P('R2', 3), dbs + 1); };
    k.aura({stat: 'Awareness', val: () => dbs * P('R2', 3), who: q => q === p}); k.aura({stat: 'Reflex', val: () => dbs * P('R2', 3), who: q => q === p});
  }
  const rp = k.sk('S2'); if (rp) rp.before = a => { if (tense) { a.bonus.push({ref: 'Receive', pct: P('S2', 2)}); if (rpUsed < P('S2', 3)) { rpUsed++; a.forceCrit = true; } } };
  k.on('preAction', a => { if (a.actor === p && isSpike(a) && sim.pendingSet && sim.pendingSet.crit) { a.bonus.push({ref: 'Power', pct: P('S3', 1)}); a.forceCrit = true; } });
  const us = k.sk('S4');
  if (us) {
    us.before = a => { if (firstSpikeRound) a.bonus.push({ref: 'Power', pct: P('S4', 2)}); if (reduces > P('S4', 3)) a.bonus.push({ref: 'Power', pct: P('S4', 4)}); };
    us.after = () => { tense = true; tenseHit(); };
  }
  k.on('action', a => { if (a.actor === p && isSpike(a)) firstSpikeRound = false; });
};

// ---------------------------------------------------------------- Taketora Yamamoto (Sakura)
K[5005] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('yaS1', ['Receive', 'Power'], P('S1', 1));
  const G = 'yaGrit'; const grit = () => sim.stacks(p, G);
  const addG = n => { k.self(G, 'Basic', P('S1', 3), {max: P('S1', 4), add: n}); if (n > 0 && p.st.onGrit) p.st.onGrit(n); }; // onGrit: bond Grit and Competitive
  let perfectThisRound = 0, nextCrit = false;
  k.on('turnStart', () => { perfectThisRound = 0; });
  k.on('action', a => {
    if (!p.onCourt) return;
    addG(P('S1', 2) + (k.has('R2') && a.crit ? P('R2', 1) : 0));
    if (a.crit) { perfectThisRound++; k.self('yaS1a', 'Awareness', P('S1', 5), {max: P('S1', 6)}); }
    if (k.has('R2') && isSpike(a) && a.isSkill && a.crit) p.st.yaNext = P('R2', 0);
    if (k.has('R4') && a.crit) { sim.addPB(p, 'yaR4r', P('R4', 0), {filter: x => x.type === 'receive', ref: 'Receive', max: P('R4', 2) / P('R4', 0), dur: {turn: P('R4', 3)}}); sim.addPB(p, 'yaR4s', P('R4', 1), {filter: isSpike, ref: 'Power', max: P('R4', 2) / P('R4', 1), dur: {turn: P('R4', 3)}}); }
  });
  const ir = k.sk('S2'); if (ir) ir.before = a => { a.bonus.push({ref: 'Receive', pct: P('S2', 2) * grit()}); if (grit() >= P('S2', 3)) a.forceCrit = true; };
  k.on('preAction', a => {
    if (a.actor !== p) return;
    if ((isSpike(a) || a.type === 'receive') && nextCrit) { a.forceCrit = true; if (isSpike(a)) nextCrit = false; }
    if (isSpike(a)) {
      const g = grit();
      if (g >= P('S3', 3)) sim.oppDebuff('all', 'yaS3', P('S3', 5));
      if (g >= P('S3', 6)) nextCrit = true;
      if (g >= P('S3', 7)) k.self('yaS3s', 'Strength', P('S3', 8), {dur: {turn: P('S3', 9)}, stackless: true});
      if (p.st.yaNext) { a.bonus.push({ref: 'Power', pct: p.st.yaNext}); p.st.yaNext = 0; }
    }
  });
  const ns = k.sk('S4');
  if (ns) {
    ns.before = a => {
      const g = grit();
      k.self('yaS3p', 'Power', Math.min(P('S3', 2), P('S3', 1) * g), {dur: {touch: 1}, replace: true});
      if (perfectThisRound >= P('S4', 5)) a.bonus.push({ref: 'Power', pct: P('S4', 6)});
    };
    ns.after = () => { const g = grit(); sim.removeBuff(p, G); k.self('yaNS', ['AtkTech', 'DefTech'], Math.min(P('S4', 3), P('S4', 2) * g), {dur: {turn: P('S4', 4)}, replace: true}); if (k.has('R4')) addG(P('R4', 4)); };
  }
};

// ---------------------------------------------------------------- Yu Nishinoya (After-School)
K[5101] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('noS1r', 'Reflex', P('S1', 1)); k.self('noS1v', 'Receive', P('S1', 2));
  const both = k.has('R2');
  k.on('oppSpike', e => { if (e.crit) k.self('noS1x', 'Reflex', P('S1', 3), {max: P('S1', 4), dur: {nc: P('S1', 5)}}); });
  if (both) k.on('action', a => { if (a.crit) k.self('noS1x', 'Reflex', P('S1', 3), {max: P('S1', 4), dur: {nc: P('S1', 5)}}); });
  const as = k.sk('S2'); if (as) as.after = () => { k.self('noAS', 'Awareness', P('S2', 2) / 100 * p.sec('Reflex'), {dur: {nc: P('S2', 3)}, replace: true}); for (const q of sim.players) for (const s of q.skills) if (s.type === 'set') sim.reduceCd(s, P('S2', 4)); };
  k.self('noS3', 'Spirit', P('S3', 1));
  const ks = k.sk('S4');
  if (ks && both) ks.baseCd = P('R2', 0);
  k.on('action', a => { if (a.crit && ks) sim.reduceCd(ks, P('S3', 2)); });
  if (both) k.on('oppSpike', e => { if (e.crit && ks) sim.reduceCd(ks, P('S3', 2)); });
  let ultsThisRound = 0;
  k.on('turnStart', () => { ultsThisRound = 0; });
  k.on('skillStart', a => { if (!a.isUlt) return; if (a.actor === p && ultsThisRound > 0) k.self('noS3s', 'Spirit', P('S3', 3), {max: P('S3', 4), dur: {turn: P('S3', 5)}, own: k.sim.cc.stackTimers !== false}); ultsThisRound++; });
  if (ks) ks.after = () => { k.self('noKS', 'Receive', P('S4', 2), {dur: {nc: P('S4', 4)}, stackless: true}); k.self('noKS2', 'Reflex', P('S4', 3), {dur: {nc: P('S4', 4)}, stackless: true}); };
  if (k.has('R4')) {
    k.aura({stat: 'Reflex', val: P('R4', 0), who: () => true, when: () => p.onCourt});
    k.on('preAction', a => { if (a.actor === p && a.type === 'receive' && a.opp && a.opp.sub === 'power') a.bonus.push({ref: 'Receive', pct: P('R4', 1)}); });
    k.on('receiveEnd', e => { if (e.a.actor === p && e.quality !== 'BAD') sim.noNextSpikeCd = P('R4', 2); });
    k.on('skill', a => { if (isSpike(a) && sim.noNextSpikeCd) { sim.reduceCd(a.skill, sim.noNextSpikeCd); sim.noNextSpikeCd = 0; } });
  }
};

// ---------------------------------------------------------------- Kotaro Bokuto (Blazing Beach)
K[5201] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('bbS1', 'Power', P('S1', 1));
  const U = 'bbUWS';
  let uws = 0; const addU = n => { uws = Math.min(P('S1', 6), uws + n); };
  k.aura({stat: 'Basic', val: () => uws * P('S1', 5), who: () => true});
  // morale conversion while on court
  const origAdd = sim.addMorale.bind(sim); let own = false, carry = 0;
  sim.addMorale = n => {
    if (p.onCourt && !own && n > 0) { carry += n * P('S1', 2) / 100; while (P('S1', 3) > 0 && carry >= P('S1', 3)) { carry -= P('S1', 3); addU(P('S1', 4)); } const left = n * (1 - P('S1', 2) / 100); if (left > 0) origAdd(left); return; }
    origAdd(n);
  };
  k.on('turnEnd', () => { if (p.onCourt) { own = true; sim.addMorale(P('S1', 7)); own = false; addU(P('S1', 8)); } });
  k.on('awaken', () => { if (p.onCourt) { sim.awakenPctOverride = P('S1', 9); sim.awakening = P('S1', 10); } });
  k.on('awakenEnd', () => { sim.awakenPctOverride = null; if (p.onCourt) { own = true; sim.addMorale(P('S3', 9)); own = false; if (k.has('R4')) addU(P('R4', 0)); } fired = false; });
  const jd = k.sk('S2'); if (jd) jd.after = () => addU(P('S2', 2));
  // S3 states
  let fired = false, unstable = true;
  k.on('awaken', () => { fired = true; unstable = false; });
  const ms = k.sk('S4');
  if (ms) ms.cond = () => !unstable;
  k.on('skillStart', a => {
    if (a.actor !== p || !a.isUlt) return;
    if (fired) { k.self('bbS3p', 'Power', Math.min(P('S3', 2), uws * P('S3', 1)), {dur: {nc: P('S3', 3)}, replace: true}); sim.addPB(p, 'bbS3s', Math.min(P('S3', 5), uws * P('S3', 4)), {filter: isSpike, ref: 'Power', dur: {nc: P('S3', 6)}, replace: true, stackless: true}); unstable = true; }
    if (k.has('R2')) a.critStr = (a.critStr || 0) + Math.min(P('R2', 3), P('R2', 2) / 100 * p.sec('Awareness'));
  });
  k.on('preAction', a => { if (a.actor === p && isSpike(a) && unstable) a.bonus.push({ref: 'Power', pct: P('S3', 7)}); });
  k.on('action', a => { if (a.actor === p && isSpike(a) && unstable) addU(P('S3', 8)); });
  if (ms) ms.after = () => k.self('bbMS', 'AtkTech', Math.min(P('S4', 3), uws * P('S4', 2)), {dur: {nc: P('S4', 4)}, replace: true});
  if (k.has('R2')) k.aura({stat: 'Awareness', val: () => Math.min(P('R2', 1), uws * P('R2', 0)), who: q => q === p});
  if (k.has('R4')) k.aura({stat: 'Strength', val: () => fired ? Math.min(P('R4', 2), uws * P('R4', 1)) : 0, who: q => q === p});
};

// ---------------------------------------------------------------- Keiji Akaashi (Blazing Beach)
K[5202] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('akS1', 'Set', P('S1', 1));
  let ca = 0, lastMg = 0, caGained = 0;
  const syncCA = () => { const mg = sim.moraleGained || 0; const n = Math.floor((mg - lastMg) / P('S1', 2)); if (n > 0) { lastMg += n * P('S1', 2); ca = Math.min(P('S1', 5), ca + n * P('S1', 3)); caGained += n * P('S1', 3); } };
  k.aura({stat: 'Set', val: () => ca * P('S1', 4), who: q => q === p});
  k.on('preAction', a => {
    syncCA();
    if (a.actor !== p) return;
    if (!sim.isAwakened() && ca > 0) { k.self('akS1a', 'Awareness', Math.min(P('S1', 8), Math.floor(ca / P('S1', 6)) * P('S1', 7)), {dur: {nc: P('S1', 9)}, replace: true}); ca = 0; }
    if (sim.isAwakened() && ca >= P('S3', 1)) { ca -= P('S3', 1); k.self('akS3a', 'Awareness', P('S3', 2), {dur: {nc: P('S3', 3)}, stackless: true}); }
  });
  k.on('action', a => {
    if (a.actor !== p) return;
    if (a.type === 'set' && a.crit && a.extra.target) { const t = a.extra.target; const v = Math.min(P('S3', 5), P('S3', 4) / 100 * p.sec('Awareness')) + (t.spikeSub === 'power' ? Math.min(P('S3', 7), P('S3', 6) / 100 * p.sec('Awareness')) : 0); k.buff(t, 'akS3t', 'Awareness', v, {dur: {touch: 1}, replace: true}); }
  });
  const rt = k.sk('S2');
  if (rt) rt.after = a => {
    p.st.akNextUlt = true;
    const t = a.extra.target; if (t) { k.buff(t, 'akS3p', 'Power', Math.min(P('S3', 10), ca * P('S3', 9)), {dur: {touch: 1}, replace: true}); if (k.has('R4')) k.buff(t, 'akR4s', 'Strength', Math.min(P('R4', 3), ca * P('R4', 2)) + (t.spikeSub === 'power' ? Math.min(P('R4', 6), ca * P('R4', 5)) : 0), {dur: {nc: P('R4', 4)}, replace: true}); }
  };
  k.on('skillStart', a => { if (a.actor === p && a.isUlt && p.st.akNextUlt) { p.st.akNextUlt = false; k.self('akRT', 'Set', P('S2', 2), {dur: {nc: P('S2', 3)}, stackless: true}); } });
  const db = k.sk('S4');
  if (db) {
    db.before = a => { if (k.has('R4')) a.bonus.push({ref: 'Set', pct: Math.min(P('R4', 10), caGained * P('R4', 9))}); };
    db.after = a => { if (a.crit) { if (rt) sim.reduceCd(rt, P('S4', 3)); ca = Math.min(P('S1', 5), ca + P('S4', 4)); caGained += P('S4', 4); } };
  }
  if (k.has('R2')) {
    k.self('akR2', 'Strength', P('R2', 0));
    k.on('turnEnd', () => { if (p.onCourt) sim.addMorale(P('R2', 1)); });
    k.aura({stat: 'Receive', val: P('R2', 2), who: () => true, when: () => p.onCourt && !sim.isAwakened()});
    k.aura({stat: 'Block', val: P('R2', 2), who: () => true, when: () => p.onCourt && !sim.isAwakened()});
  }
};


// ---------------------------------------------------------------- Hitoshi Ginjima (Cleanup)
K[5504] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('giS1', 'Power', P('S1', 1));
  k.on('oppReceive', () => { if (p.onCourt) sim.addPB(p, 'giS1pb', P('S1', 2), {filter: isSpike, ref: 'Power', max: P('S1', 3)}); });
  const pd = k.sk('S2'); if (pd) pd.after = () => { p.st.giNext = true; };
  const nFirst = k.has('R4') ? P('R4', 2) : P('S3', 3);
  let spikes = 0, sideSpikeUlts = 0;
  k.on('preAction', a => {
    if (a.actor !== p || !isSpike(a)) return;
    k.self('giS3q', 'Power', Math.min(P('S3', 2), P('S3', 1) / 100 * p.stat('Quick')), {mode: 'flat', dur: {touch: 1}, replace: true});
    if (spikes < nFirst) {
      sim.removeBuff(p, 'giS3a'); const aw = p.sec('Awareness');
      k.self('giS3a', 'Awareness', Math.max(0, P('S3', 4) - aw), {dur: {nc: P('S3', 6)}, replace: true});
      k.self('giS3s', 'Strength', P('S3', 5), {dur: {nc: P('S3', 6)}, stackless: true});
    }
    if (a.isUlt && sideSpikeUlts === P('S3', 7) - 1) k.self('giS3u', 'Power', P('S3', 8), {dur: {nc: P('S3', 9)}, stackless: true});
    if (p.st.giNext) { a.bonus.push({ref: 'Power', pct: P('S2', 2)}); p.st.giNext = false; }
    if (k.has('R2')) (a.critBonus = a.critBonus || []).push({ref: 'Power', pct: P('R2', 0)});
  });
  k.on('action', a => { if (a.actor === p && isSpike(a)) { spikes++; if (k.has('R4')) sim.nextSpikeBonus = (sim.nextSpikeBonus || 0) + P('R4', 3); } });
  k.on('ult', a => { if (isSpike(a)) sideSpikeUlts++; });
  const tts = k.sk('S4');
  if (tts) { if (k.has('R4')) tts.baseCd = P('R4', 0); tts.before = a => { if (sim.counter) a.techAdd = (a.techAdd || 0) + P('S4', 3); }; }
};

// ---------------------------------------------------------------- Satori Tendo (Winter Break)
K[5601] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('teS1', 'Block', P('S1', 1));
  p.st.defAw = true; // uses Awareness for defensive crits
  k.on('matchStart', () => {
    const r = p.sec('Reflex'), cut = r - P('S1', 2);
    if (cut > 0) { k.self('teS1r', 'Reflex', -cut); k.self('teS1s', 'Spirit', cut / P('S1', 3) * P('S1', 4)); }
    k.self('teS3a', 'Awareness', P('S3', 1));
  });
  const so = k.sk('S2'); if (so) so.after = a => { if (a.power > P('S2', 2) / 100 * p.stat('Quick')) k.self('teS2', 'Quick', P('S2', 3), {dur: {nc: P('S2', 4)}, stackless: true}); };
  k.on('preAction', a => {
    if (a.actor !== p) return;
    (a.critBonus = a.critBonus || []).push({pct: P('S3', 5)});
    (a.nonCritBonus = a.nonCritBonus || []).push({pct: -P('S3', 6)});
  });
  k.on('action', a => { if (a.actor === p && a.crit) { k.self('teS3c', 'Awareness', -P('S3', 2), {max: P('S3', 4)}); k.self('teS3b', 'Block', P('S3', 3), {max: P('S3', 4)}); } });
  // S3 [Multiplicative Effect]: only while he is on the court, although the text names no condition (a test in the game, 02.11.2026)
  k.on('ult', a => {
    if (!p.onCourt) return;
    const q = a.actor;
    k.buff(q, 'teME', 'Basic', 0, {max: 99, add: P('S3', 7)});
    if (sim.stacks(q, 'teME') >= P('S3', 8)) { sim.removeBuff(q, 'teME'); k.buff(q, 'teMEx', ['AtkTech', 'DefTech'], P('S3', 9), {dur: {turn: P('S3', 10)}, stackless: true}); sim.addMorale(P('S3', 11)); }
    if (k.has('R4')) sim.teR4 = Math.min(P('R4', 1), (sim.teR4 || 0) + P('R4', 0));
  });
  const tb = k.sk('S4'); let casts = 0;
  if (tb) { tb.before = a => { if (casts) a.bonus.push({ref: 'Block', pct: P('S4', 2) * casts}); }; tb.after = () => { casts++; sim.addCdMod(tb, P('S4', 3), 'teS4'); }; }
  if (k.has('R2')) { k.self('teR2', 'Awareness', P('R2', 0)); k.aura({stat: 'Spirit', val: () => Math.min(P('R2', 2), P('R2', 1) / 100 * p.sec('Strength')), who: q => q === p}); }
  if (k.has('R4')) {
    k.aura({stat: 'Basic', val: () => sim.teR4 || 0, who: q => q.onCourt});
    let left = false;
    k.on('subOut', e => { if (e.p === p && !left) { left = true; k.buff(e.by, 'teR4d', 'DefTech', P('R4', 3), {dur: {turn: P('R4', 4)}, stackless: true}); sim.teSafe = P('R4', 5); } });
    k.on('preAction', a => { if (a.type === 'receive' && sim.teSafe > 0) { sim.teSafe--; a.forceCrit = true; a.extra.noLoss = true; } });
  }
};

// ---------------------------------------------------------------- Atsumu Miya (Winter Break)
K[5602] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('amS1', ['Set', 'Serve'], P('S1', 1));
  const hasFA = q => sim.stacks(q, 'amFA') > 0;
  k.on('turnStart', () => {
    if (!p.onCourt) return;
    for (const q of sim.court()) {
      const aw = q.sec('Awareness');
      if (aw <= P('S1', 2)) { k.buff(q, 'amFA', 'AtkTech', P('S1', 3), {dur: {turn: P('S1', 5)}, stackless: true}); k.buff(q, 'amFA2', 'DefTech', P('S1', 4), {dur: {turn: P('S1', 5)}, stackless: true}); }
      if (k.has('R2') && aw <= P('R2', 0)) for (const s of q.skills) if (s.isUlt()) sim.reduceCd(s, P('R2', 1));
    }
    k.self('amS3', 'Set', P('S3', 1), {stackless: true});
  });
  k.on('action', a => { if (a.actor === p) sim.removeBuff(p, 'amS3'); });
  const us = k.sk('S2'); let jump = false, serves = 0;
  if (us) { us.pct = () => (jump ? P('S2', 3) : P('S2', 1)); us.before = a => { if (k.has('R4') && serves < P('R4', 3)) a.forceCrit = true; }; us.after = () => { jump = !jump; }; }
  k.on('action', a => { if (a.actor === p && a.type === 'serve') serves++; });
  const pgs = k.sk('S4'); let r2n = 0;
  if (pgs) {
    // S4 "guarantees the next set is Critical" (4.63.124): the PGS arms his next set (sim.amNextSet); rule amS4This: the PGS
    // itself is critical (up to 4.63.27 and until 4.63.123). R2: every Set Ultimate of your players, his own PGS included,
    // adds {3} % of Set to the PGS for the rest of the match; rule amR2Others: only the Set Ultimates of other players;
    // rule amR2Once: the bonus goes to the next PGS only and starts again from 0.
    // rule amS3First (4.63.219, JP captures 19.11.2026, 7 PGS): the server gives S3's ATK/DEF Technique to the [Flexible
    // Adaptation] players when the PGS is cast, before S4 checks his ATK Technique (21.1 % -> 41.1 % and 39.8 % -> 59.8 %,
    // both armed); false: after the PGS and after the check (up to 4.63.218)
    const s3 = () => { for (const q of sim.players) if (hasFA(q)) { k.buff(q, 'amS3fa', 'AtkTech', P('S3', 2), {dur: {turn: P('S3', 4)}, stackless: true}); k.buff(q, 'amS3fd', 'DefTech', P('S3', 3), {dur: {turn: P('S3', 4)}, stackless: true}); } };
    pgs.before = a => {
      if (sim.cc.amS3First !== false) s3();
      if (sim.cc.amS4This && p.sec('AtkTech') >= P('S4', 2)) a.forceCrit = true;
      if (r2n) { a.bonus.push({ref: 'Set', pct: P('R2', 3) * r2n}); if (sim.cc.amR2Once) r2n = 0; }
    };
    pgs.after = () => {
      if (!sim.cc.amS4This && p.sec('AtkTech') >= P('S4', 2)) sim.amNextSet = true;
      if (sim.cc.amS3First === false) s3();
      sim.amPGS = true;
    };
  }
  const pgsCrit = a => { if (isSpike(a) && sim.amPGS) { sim.amPGS = false; if (a.actor.sec('AtkTech') + (a.techAdd || 0) >= P('S3', 5)) a.forceCrit = true; } };
  k.on('preAction', a => { if (!a.isSkill) pgsCrit(a); });
  k.on('skillStart', pgsCrit);
  // the next set of his after an armed PGS (normal set or skill) is critical
  k.on('preAction', a => { if (sim.amNextSet && a.actor === p && a.type === 'set') { sim.amNextSet = false; a.forceCrit = true; } });
  // rule amR2Skills (4.63.228, JP capture 19.11.2026, 7 of 7): every active Set skill of your players counts, not only the
  // Ultimates (Osamu (Winter Break) S2 MASTERFUL SET and Nishinoya (Jazz) S2 LIBERO'S SET gave a stack and PGS cooldown −1);
  // false: only Set Ultimates (up to 4.63.227)
  if (k.has('R2')) k.on(sim.cc.amR2Skills !== false ? 'skill' : 'ult', a => { if (!p.onCourt || a.type !== 'set' || !pgs) return; if (sim.cc.amR2Others && a.actor === p) return; sim.reduceCd(pgs, P('R2', 2)); r2n++; });
  if (k.has('R4')) {
    let g = false;
    const tech = q => { g = true; const v = q.sec('AtkTech'); g = false; return v; };
    k.aura({stat: 'AtkTech', val: q => (g ? 0 : (tech(q) > P('R4', 0) ? P('R4', 1) : 0)), who: q => q.onCourt, when: () => p.onCourt});
    k.aura({stat: 'DefTech', val: q => (g ? 0 : (tech(q) > P('R4', 0) ? P('R4', 2) : 0)), who: q => q.onCourt, when: () => p.onCourt});
  }
};

// ---------------------------------------------------------------- Osamu Miya (Winter Break)
K[5603] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.aura({stat: 'Quick', mode: 'flat', val: () => Math.min(P('S1', 2), P('S1', 1) / 100 * p.stat('Set')), who: q => q === p});
  const zeroAw = key => { sim.removeBuff(p, key); const aw = p.sec('Awareness'); if (aw > P('S1', 7)) k.self(key, 'Awareness', -(aw - P('S1', 7)), {replace: true}); return aw; };
  // the Awareness of his memory (e.g. Ushijima UR) is not part of the conversion (4.64.0 report); rule osS1MemAw: it is
  const memAw = () => p.buffs.filter(b => b.stat === 'Awareness' && b.mode === 'pct' && !b.debuff && b.from && b.from.kind === 'mem').reduce((t, b) => t + b.val * (b.stacks || 1), 0);
  k.on('matchStart', () => { const aw = zeroAw('osS1a') - (sim.cc.osS1MemAw ? 0 : memAw()); const red = Math.max(0, aw - P('S1', 3)); if (red > 0) sim.addPB(p, 'osS1pb', Math.min(P('S1', 6), red / P('S1', 4) * P('S1', 5)), {filter: isQuick, ref: 'Quick'}); });
  k.on('turnEnd', () => { zeroAw('osS1b'); });
  let ms = 0; const msPct = () => P('S2', 1) + ms + (k.has('R4') ? P('R4', 0) : 0);
  const mset = k.sk('S2');
  if (mset) { mset.pct = msPct; mset.ultIf = () => msPct() >= P('S3', 7); }
  k.aura({stat: 'Set', val: () => (mset && msPct() >= P('S3', 7) ? P('S3', 8) : 0), who: q => q === p});
  k.on('skill', a => {
    if (a.type !== 'set' || !p.onCourt) return;
    ms = Math.min(P('S2', 3), ms + P('S2', 2));
    for (const q of sim.players) if (q.skills.some(s => s.type === 'set')) k.buff(q, 'osS3', ['AtkTech', 'DefTech'], P('S3', 1), {max: P('S3', 3)});
    if (k.has('R2')) { for (const q of sim.players) k.buff(q, 'osR2', 'Quick', P('R2', 0), {max: P('R2', 1) / P('R2', 0), dur: {turn: P('R2', 2)}, own: k.sim.cc.stackTimers !== false}); k.self('osR2b', 'Quick', P('R2', 3), {max: P('R2', 4) / P('R2', 3), dur: {turn: P('R2', 2)}, own: k.sim.cc.stackTimers !== false}); }
  });
  k.on('preAction', a => { if (a.actor === p && a.isUlt) k.self('osS3u', 'AtkTech', Math.min(P('S3', 5), P('S3', 4) / 100 * p.sec('AtkTech')), {dur: {nc: P('S3', 6)}, replace: true}); });
  const dq = k.sk('S4'); if (dq) dq.before = a => { if (p.sec('AtkTech') >= P('S4', 2)) { a.bonus.push({ref: 'Quick', pct: P('S4', 3)}); a.extra.ignoreBlock = true; } };
  if (k.has('R4')) k.on('action', a => { if (a.actor === p && a.type === 'set' && a.extra.target) k.buff(a.extra.target, 'osR4', 'AtkTech', Math.min(P('R4', 2), P('R4', 1) / 100 * p.sec('AtkTech')), {dur: {nc: P('R4', 3)}, replace: true}); });
};

// ---------------------------------------------------------------- Kenma Kozume (Term-End)
K[5801] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  const hasRec = q => q.skills.some(s => s.type === 'receive');
  let maint = 0, gained = 0, gainedTotal = 0, lastConsumed = 0, rescueRound = -1;
  const gain = n => { if (n <= 0) return; maint += n; gained += n; gainedTotal += n; };
  k.aura({stat: 'Awareness', val: () => Math.min(P('S1', 4), maint * P('S1', 3)), who: q => q.onCourt, when: () => p.onCourt});
  k.aura({stat: 'Reflex', val: () => Math.min(P('S1', 4), maint * P('S1', 3)), who: q => q.onCourt, when: () => p.onCourt});
  // rule kmS1Cap (4.63.232, JP captures 19.11.2026: atsumu m1/m2, ch1911 m2): the S1 Set/Receive bonus counts at most 20 gained
  // [Maintain] stacks (server counter 58011123, OverlayLimit 20: +20 % at Lv 3, never reset); false: up to the skill's 25 %, up to 4.63.231
  const kmN = () => sim.cc.kmS1Cap === false ? gained : Math.min(20, gained);
  k.aura({stat: 'Set', val: () => Math.min(P('S1', 6), kmN() * P('S1', 5)), who: q => q === p});
  k.aura({stat: 'Receive', val: () => Math.min(P('S1', 6), kmN() * P('S1', 5)), who: q => q === p});
  k.on('preAction', a => {
    if (!p.onCourt || !hasRec(a.actor)) return;
    const last = sim.lastAction; if (!last) return;
    if (last.quality !== 'BAD') { k.buff(a.actor, 'kmS1', 'Basic', P('S1', 1), {dur: {touch: 1}, replace: true}); gain(P('S1', 2)); }
    if (last.quality === 'PERFECT') { k.buff(a.actor, 'kmS3', 'Basic', P('S3', 1), {dur: {touch: 1}, replace: true}); gain(P('S3', 2)); }
  });
  k.on('turnEnd', () => { if (p.onCourt) { lastConsumed = maint; maint = 0; } });
  k.on('receiveBad', e => { if (p.onCourt && rescueRound !== sim.rally && maint > 0) { rescueRound = sim.rally; lastConsumed += maint; maint = 0; e.rescue = true; } });
  k.on('turnStart', () => {
    if (!p.onCourt) return;
    if (lastConsumed > 0) for (const q of sim.players) if (hasRec(q)) k.buff(q, 'kmS3b', ['Strength', 'Spirit'], Math.min(P('S3', 7), Math.floor(lastConsumed / P('S3', 5)) * P('S3', 6)), {dur: {turn: P('S3', 8)}, replace: true});
    lastConsumed = 0;
    if (k.has('R2')) {
      if (sim.points.us > sim.points.opp) gain(P('R2', 0));
      else if (sim.points.us < sim.points.opp) { gain(P('R2', 1)); for (const q of sim.players) k.buff(q, 'kmR2r', 'Receive', P('R2', 2), {dur: {turn: 1}, stackless: true}); }
    }
  });
  if (k.has('R2')) k.aura({stat: 'Spirit', val: () => Math.min(P('R2', 5), Math.floor(gainedTotal / P('R2', 3)) * P('R2', 4)), who: () => true});
  const dt = k.sk('S2');
  if (dt) dt.after = () => { for (const q of sim.players) k.buff(q, 'kmS2', 'Set', P('S2', 2), {dur: {nc: P('S2', 4)}, stackless: true}); sim.kmHealUntil = sim.ncTotal + P('S2', 4); };
  k.on('action', a => { if (a.type === 'set' && sim.kmHealUntil != null && sim.ncTotal < sim.kmHealUntil) sim.heal(a.actor, P('S2', 3), 'Kenma TE'); });
  const et = k.sk('S4');
  if (et) {
    et.before = a => { if (sim.lastReceiveQ === 'PERFECT') { a.forceCrit = true; a.extra.kmFree = true; } else { a.bonus.push({ref: 'Set', pct: P('S4', 2)}); gain(P('S4', 3)); } };
    et.after = a => { if (a.extra.kmFree) et.cdLeft = 0; };
  }
  if (k.has('R4')) {
    k.on('action', a => {
      if (!p.onCourt) return;
      if (a.type === 'set' && a.crit) for (const q of sim.players) if (hasRec(q)) k.buff(q, 'kmR4', 'PowerQuick', P('R4', 0), {dur: {nc: P('R4', 1)}, stackless: true});
      if (a.actor === p && a.type === 'receive') sim.kmR4Next = true;
    });
    k.on('preAction', a => { if (a.type === 'receive' && sim.kmR4Next) { sim.kmR4Next = false; a.bonus.push({ref: 'Receive', pct: P('R4', 2)}); } });
  }
};

// ---------------------------------------------------------------- Lev Haiba (Term-End)
K[5802] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  let perfectRound = 0, aceTouches = 0;
  const setAce = q => { sim.leAce = q; aceTouches = P('S3', 1); };
  // rule leAceNeedsLev (4.63.236, JP capture 22.11.2026, lev2211: Lev out after rally 4, the ace moves to the scorer at the end of rally 4,
  // at frame 1 of rally 5 buff 58021121 is taken from him and 58025221 is not set again, no ace buff in rallies 5-8): the ace bonuses of
  // S1, R2 and R4 need Lev on the court. The R4 stacks stop growing (the stacks already given stay: 58025222 has no end). The two
  // stronger touches of S3 are kept (58023161 was still used up by a former holder in rally 5).
  const live = () => sim.cc.leAceNeedsLev === false || p.onCourt; let r4pts = 0;
  k.on('turnEnd', () => { if (p.onCourt) r4pts = sim.points.us; });
  k.on('matchStart', () => setAce(p));
  k.on('turnStart', () => { perfectRound = 0; });
  k.on('action', a => {
    if (a.crit) { perfectRound++; if (p.onCourt) k.self('leS1', ['Block', 'Quick'], P('S1', 1), {max: P('S1', 2)}); }
  });
  k.on('score', e => { if (p.onCourt && e.scorer && e.scorer !== sim.leAce) setAce(e.scorer); });
  k.aura({stat: 'Basic', mode: 'flat', val: P('S1', 3), who: q => q === sim.leAce && q.onCourt && live()});
  k.on('preAction', a => {
    if (a.actor !== sim.leAce) return;
    if (aceTouches > 0) { aceTouches--; a.bonus.push({pct: P('S3', 2)}); }
    if (k.has('R4') && perfectRound && live()) a.bonus.push({pct: Math.min(P('R4', 1), P('R4', 0) * perfectRound)});
  });
  // copy 50 % of the ace's stats
  // rule leSelfAce (4.63.232, JP captures 19.11.2026: ch1911 m11, atsumu m1): while Lev holds [Scoring Ace] himself he copies 50 % of his
  // OWN stats (Basic +min(50 %, 2000), the secondary stats +50 % up to their caps), recomputed at every touch; false: 0 while he is
  // the ace, up to 4.63.231. The guard leaves this copy out of the stat it is taken from.
  const inCopy = {}, src = (q, st, get) => { if (q !== p) return get(); if (sim.cc.leSelfAce === false || inCopy[st]) return 0; inCopy[st] = true; try { return get(); } finally { inCopy[st] = false; } };
  for (const st of HFH.C.STATS) k.aura({stat: st, mode: 'flat', val: () => { const q = sim.leAce; return q ? Math.min(P('S3', 4), P('S3', 3) / 100 * src(q, st, () => q.stat(st))) : 0; }, who: q => q === p});
  for (const st of ['Awareness', 'Reflex', 'Strength', 'Spirit']) k.aura({stat: st, val: () => { const q = sim.leAce; return q ? Math.min(P('S3', 5), P('S3', 3) / 100 * src(q, 's' + st, () => q.sec(st))) : 0; }, who: q => q === p});
  for (const st of ['AtkTech', 'DefTech']) k.aura({stat: st, val: () => { const q = sim.leAce; return q ? Math.min(P('S3', 6), P('S3', 3) / 100 * src(q, 's' + st, () => q.sec(st))) : 0; }, who: q => q === p});
  const sb = k.sk('S2');
  if (sb) sb.before = a => {
    if (sim.backRow().some(q => q.skills.some(s => s.type === 'receive'))) k.self('leS2r', 'Reflex', P('S2', 2), {dur: {touch: 1}, replace: true});
    if (sim.frontRow().some(q => q !== p && q.skills.some(s => s.type === 'block'))) a.bonus.push({ref: 'Block', pct: P('S2', 3)});
  };
  const eo = k.sk('S4');
  if (eo) eo.before = a => {
    const setP = sim.pendingSet && sim.pendingSet.crit;
    if (setP) a.bonus.push({ref: 'Quick', pct: P('S4', 2)});
    if (setP && sim.lastReceiveQ === 'PERFECT') { a.extra.ignoreBlock = true; a.bonus.push({ref: 'Quick', pct: P('S4', 3)}); }
  };
  if (k.has('R2')) {
    k.aura({stat: 'Basic', val: () => P('R2', 0) + (sim.leAce === p ? P('R2', 1) : 0), who: q => q === sim.leAce && live()});
    k.on('turnEnd', () => { if (sim.leAce && live()) sim.heal(sim.leAce, P('R2', 2), 'Lev TE'); });
  }
  if (k.has('R4')) for (const st of ['Strength', 'Spirit']) k.aura({stat: st, val: () => Math.min(P('R4', 5), Math.floor((live() ? sim.points.us : r4pts) / P('R4', 3)) * P('R4', 4)), who: q => q === sim.leAce});
};

// ---------------------------------------------------------------- Shoyo Hinata (Jazz)
K[5901] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('hjS1', 'Quick', P('S1', 1)); k.self('hjS1b', 'Block', P('S1', 2));
  let yearn = 0, benchGained = 0, consumed = 0;
  p.st.addYearning = n => { yearn += n; };
  k.on('score', () => { if (!p.onCourt && benchGained < P('S3', 3)) { const n = Math.min(P('S3', 1), P('S3', 3) - benchGained); yearn += n; benchGained += n; } });
  k.on('concede', () => { if (!p.onCourt && benchGained < P('S3', 3)) { const n = Math.min(P('S3', 2), P('S3', 3) - benchGained); yearn += n; benchGained += n; } });
  k.aura({stat: 'Quick', val: () => yearn * P('S3', 5) + Math.min(P('S3', 10), consumed * P('S3', 9)), who: q => q === p});
  k.on('preAction', a => {
    if (a.actor !== p || !isSpike(a)) return;
    a.bonus.push({ref: 'Quick', pct: yearn * P('S3', 4) + Math.min(P('S3', 8), consumed * P('S3', 7))});
    if (k.has('R4') && yearn > 0) { k.self('hjR4a', 'Awareness', -P('R4', 1) * yearn, {dur: {touch: 1}, replace: true}); a.critStr = (a.critStr || 0) + Math.min(P('R4', 3), P('R4', 2) * yearn); }
  });
  k.on('action', a => {
    if (isSpike(a)) { if (a.actor === p) { for (const q of sim.players) sim.removeBuff(q, 'hjEQA'); } else sim.removeBuff(a.actor, 'hjEQA'); }
    if (a.actor !== p || !isSpike(a)) return;
    sim.removeBuff(p, 'hjR2t');
    if (yearn > 0) {
      const n = yearn; consumed += n; yearn = 0;
      if (k.has('R2') && p.onCourt) for (const q of sim.players) if (q.specialty.includes('quick')) { k.buff(q, 'hjR2q', 'Quick', Math.min(P('R2', 1), n * P('R2', 0)), {replace: true}); sim.addPB(q, 'hjR2p', Math.min(P('R2', 3), n * P('R2', 2)), {filter: isSpike, ref: 'Quick', replace: true}); }
    }
  });
  const ub = k.sk('S2'); let first = true;
  if (ub) {
    ub.before = a => { if (first) { a.forceCrit = true; a.bonus.push({ref: 'Block', pct: P('S2', 2)}); } };
    ub.after = () => { if (!first) return; first = false; ub.ultBase = false; sim.addCdMod(ub, -P('S2', 3), 'hjS2'); k.self('hjS2b', 'Block', -P('S2', 4), {mode: 'flat'}); k.self('hjS2q', 'Quick', P('S2', 5), {mode: 'flat'}); };
  }
  const eqa = k.sk('S4');
  if (eqa) {
    eqa.before = a => { a.extra.ignoreBlock = true; if (p.sec('AtkTech') > P('S4', 2)) a.bonus.push({ref: 'Quick', pct: P('S4', 3)}); };
    eqa.after = () => { for (const q of sim.court()) k.buff(q, 'hjEQA', 'Quick', P('S1', 3), {stackless: true}); };
  }
  if (k.has('R2')) k.on('skill', a => { if (a.type === 'set' && p.onCourt) k.self('hjR2t', 'AtkTech', P('R2', 4), {max: P('R2', 5) / P('R2', 4)}); });
  if (k.has('R4')) k.on('skill', a => { if (p.onCourt && a.actor !== p && isSpike(a)) yearn += P('R4', 0); });
  p.spikeSub = 'quick';
};

// ---------------------------------------------------------------- Tobio Kageyama (Jazz)
K[5902] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  const DOM = 'kjDom';
  const addDom = (q, n) => k.buff(q, DOM, 'Set', P('S3', 2), {mode: 'flat', max: 999, add: n});
  let consumed = 0, serveSkillBy = null;
  k.on('matchStart', () => { if (k.has('R2')) addDom(p, P('R2', 0)); });
  k.on('turnStart', () => { serveSkillBy = null; });
  k.on('preAction', a => {
    if (!p.onCourt) return;
    if (a.type === 'set') a.bonus.push({ref: 'Set', pct: P('S1', 1)});
    if (a.type === 'set' && a.isSkill && sim.stacks(a.actor, DOM) > 0) { a.forceCrit = true; a.extra.kjClear = true; }
    if (isSpike(a) && sim.kjSpikeCrit) { sim.kjSpikeCrit = false; a.forceCrit = true; }
  });
  k.on('skillStart', a => {
    if (!p.onCourt) return;
    if (k.has('R2') && a.isUlt && a.actor.skills.some(s => s.type === 'set')) k.buff(a.actor, 'kjR2', 'Strength', P('R2', 1), {dur: {nc: P('R2', 2)}, stackless: true});
    if (k.has('R4') && isQuick(a)) a.critStr = (a.critStr || 0) + P('R4', 0) + (a.extra.ignoreBlock ? P('R4', 1) : 0);
  });
  k.on('skill', a => {
    if (a.type === 'serve') serveSkillBy = a;
    if (!p.onCourt || a.type !== 'set') return;
    if (a.extra.kjClear) {
      let n = 0; for (const q of sim.players) { n += sim.stacks(q, DOM); sim.removeBuff(q, DOM); }
      consumed += n; sim.kjSpikeCrit = true;
      for (const q of sim.players) { k.buff(q, 'kjS3s', 'Set', Math.min(P('S3', 5), Math.floor(n / P('S3', 3)) * P('S3', 4)), {dur: {nc: P('S3', 8)}, replace: true}); k.buff(q, 'kjS3q', 'Quick', Math.min(P('S3', 7), Math.floor(n / P('S3', 3)) * P('S3', 6)), {dur: {nc: P('S3', 8)}, replace: true}); }
    }
    for (const q of sim.players) if (q !== a.actor) addDom(q, P('S3', 1));
  });
  k.on('score', () => {
    if (!p.onCourt || !serveSkillBy) return;
    if (serveSkillBy.skill) sim.resetCd(serveSkillBy.skill);
    for (const q of sim.court()) k.buff(q, 'kjS1', 'Strength', P('S1', 2), {dur: {turn: P('S1', 3) + 1}, stackless: true});
  });
  const ss = k.sk('S2');
  if (ss) { ss.before = a => { a.forceCrit = true; }; ss.after = () => { for (const q of sim.players) sim.addPB(q, 'kjS2', P('S2', 2), {filter: isQuick, ref: 'Quick', dur: {turn: P('S2', 3)}, stackless: true}); }; }
  const os = k.sk('S4');
  if (os) os.after = () => { const v = Math.min(P('S4', 4), Math.floor(consumed / P('S4', 2)) * P('S4', 3)); if (v > 0) for (const q of sim.players) k.buff(q, 'kjS4', 'Strength', v, {dur: {nc: P('S4', 5)}, replace: true}); };
};

// ---------------------------------------------------------------- Yu Nishinoya (Jazz)
K[5903] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('njS1', 'Receive', P('S1', 1)); k.self('njS1s', 'Set', P('S1', 2));
  const SF = 'njSF';
  let focus = 0, setPlayers = 0;
  const sf = () => sim.stacks(p, SF);
  k.on('oppTouch', () => { focus += P('S1', 6); });
  k.on('action', a => { if (a.actor === p && a.type === 'receive') { k.self(SF, 'Receive', P('S1', 4), {mode: 'flat', max: 999, add: P('S1', 3)}); sim.addPB(p, SF + 'pb', P('S1', 5), {filter: x => x.type === 'receive', ref: 'Receive', max: 999, add: P('S1', 3)}); } });
  const clearSF = () => { sim.removeBuff(p, SF); sim.removeBuff(p, SF + 'pb'); for (const q of sim.players) k.buff(q, 'njS3', 'Strength', P('S3', 3), {max: 99});   /* 4.63.203: 99 as buff 59033121 (was 10) */ sim.addMorale(P('S3', 4)); };
  k.on('preAction', a => {
    if (a.actor !== p || a.type !== 'receive' || !(a.opp && a.opp.sub)) return;
    if (sf() > P('S3', 1)) { a.bonus.push({ref: 'Receive', pct: P('S3', 2)}); a.extra.noLoss = true; a.extra.njClear = true; }
  });
  k.on('action', a => { if (a.extra.njClear) clearSF(); });
  const ls = k.sk('S2');
  k.on('turnStart', () => { setPlayers = sim.court().filter(q => q.skills.some(s => s.type === 'set')).length; });
  if (ls) { ls.before = a => { a.bonus.push({ref: 'Set', pct: P('S2', 2) * setPlayers}); }; ls.ultIf = () => setPlayers > P('S2', 3); }
  const da = k.sk('S4');
  k.on('skill', a => { if (a.type === 'set' && da) sim.resetCd(da); });
  if (da) da.before = a => { const add = P('S4', 3) * Math.floor(focus / 3 / P('S4', 2)); a.techAdd = (a.techAdd || 0) + add; if (p.sec('DefTech') + add > P('S4', 4)) a.forceCrit = true; };
  if (k.has('R2')) {
    k.self('njR2', 'Save', P('R2', 0), {mode: 'flat'}); k.self('njR2s', 'Spirit', P('R2', 1));
    k.skill({slot: 'R2', name: 'Save (R2)', type: 'save', pct: () => P('R2', 2), cd: P('R2', 4), before: a => { a.forceCrit = true; }, after: () => sim.addMorale(P('R2', 3))});
  }
  // R4 only while he is on the court: from the bench or behind another player it gives nothing (the user, 06.11.2026; up to
  // 4.63.3 it also worked from the bench and gave the best CC team about 12 % through Atsumu Winter Break's sets)
  if (k.has('R4')) k.on('skill', a => {
    if (!p.onCourt || a.type !== 'set' || !(a.actor === p || a.actor.specialty.includes('quick'))) return;
    const t = a.extra.target; if (!t) return;
    k.buff(t, 'njR4s', 'Strength', Math.min(P('R4', 1), P('R4', 0) / 100 * t.sec('Strength')), {dur: {touch: 1}, replace: true});
    k.buff(t, 'njR4t', 'AtkTech', Math.min(P('R4', 3), P('R4', 2) / 100 * t.sec('AtkTech')), {dur: {touch: 1}, replace: true});
  });
};

})(typeof window !== 'undefined' ? window : globalThis);

// ---- kits_rest.js
/* HFH Simulator – kits for UR characters. */
(function (root) {
'use strict';
const HFH = root.HFH, K = HFH.KITS;
const isSpike = HFH.isSpike, isPower = HFH.isPower, isQuick = HFH.isQuick;
const DEF = {block: true, receive: true, save: true};
const hasOppDebuff = (sim, key) => sim.opp.debuffs.some(d => d.key === key);

// ---------------------------------------------------------------- Tobio Kageyama (UR)
K[1109] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.on('action', a => { if (a.actor === p && a.type === 'set' && a.skill && a.skill.slot === 'S1' && a.extra.target) k.buff(a.extra.target, 'kgS1', 'Quick', P('S1', 2) / 100 * p.stat('Set'), {mode: 'flat', dur: {nc: P('S1', 3)}, replace: true}); });
  const ps = k.sk('S2'); if (ps) ps.after = a => { if (a.crit) for (const q of sim.players) k.buff(q, 'kgS2', 'AtkTech', P('S2', 2), {dur: {nc: P('S2', 3)}, stackless: true}); };
  k.self('kgS3', 'AtkTech', P('S3', 1));
  let cs = 0; const addCS = n => { cs = Math.min(P('S3', 3), cs + n); };
  p.st.addCS = addCS;   // for bonds that give [Competitive Spirit]
  p.st.useCS = n => { if (cs < n) return false; cs -= n; return true; }; // bond The Freak Quick (Sakura) consumes stacks
  k.on('oppSpike', e => { if (p.onCourt && e.crit) addCS(P('S3', 2)); });
  k.on('turnStart', () => { if (p.onCourt) addCS(P('S3', 8)); });
  k.on('preAction', a => {
    if (!p.onCourt || !(a.type === 'serve' || a.type === 'dump' || isSpike(a)) || cs < P('S3', 4)) return;
    const big = k.has('R2') && cs >= P('R2', 7);
    cs -= P('S3', 4);
    const q = a.actor;
    k.buff(q, 'kgCS', 'Awareness', P('S3', 5) + (k.has('R2') ? P('R2', 1) : 0), {dur: {nc: P('S3', 7)}, replace: true});
    k.buff(q, 'kgCS2', 'Strength', P('S3', 6), {dur: {nc: P('S3', 7)}, replace: true});
    if (k.has('R2') && q === p) { addCS(P('R2', 3)); a.bonus.push({pct: P('R2', 4)}); k.self('kgR2a', 'Awareness', P('R2', 5), {dur: {nc: P('R2', 6)}, replace: true}); }
    if (big) k.buff(q, 'kgR2t', 'AtkTech', P('R2', 8), {dur: {nc: P('R2', 9)}, replace: true});
  });
  if (k.has('R2')) k.self('kgR2', 'Strength', P('R2', 0));
  if (k.has('R4')) {
    k.self('kgR4', 'Set', P('R4', 0));
    k.on('preAction', a => { if (p.onCourt && (isQuick(a) || a.type === 'dump')) a.critStr = (a.critStr || 0) + Math.min(P('R4', 3), Math.floor(p.stat('Set') / P('R4', 1)) * P('R4', 2)); });
    k.on('skill', a => { if (a.actor === p) for (const s of p.skills) if (s !== a.skill) sim.reduceCd(s, P('R4', 4)); });
  }
};

// ---------------------------------------------------------------- Toru Oikawa (UR)
K[1201] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  let at = 0, r2 = 0;
  k.aura({stat: 'Awareness', val: () => at * P('S1', 3), who: () => true});
  // Attack Tempo only comes and goes while he is on the court (up to 4.36.2 also from the bench)
  k.on('action', a => { if (p.onCourt && isSpike(a) && a.crit) at = Math.min(P('S1', 4), at + P('S1', 2)); });
  k.aura({stat: 'Strength', val: P('S2', 2), who: q => q.specialty.includes('power'), when: () => p.onCourt});
  k.aura({stat: 'Awareness', val: P('S3', 1), who: () => true, when: () => p.onCourt});
  k.on('preAction', a => { if (p.onCourt && isPower(a) && a.isSkill && at >= P('S3', 2)) { at -= P('S3', 2); a.forceCrit = true; if (k.has('R2')) r2 = Math.min(P('R2', 2), r2 + P('S3', 2)); } });
  if (k.has('R2')) { k.self('oiR2', 'Serve', P('R2', 0)); k.aura({stat: 'Power', val: () => r2 * P('R2', 1), who: () => true}); }
  const js = k.sk('S4');
  if (js) js.before = a => { k.self('oiS4', 'Awareness', P('S4', 2), {dur: {touch: 1}, replace: true}); a.critStr = (a.critStr || 0) + P('S4', 3); };
  if (k.has('R4')) {
    let servedAt = -99;
    k.on('preAction', a => { if (a.actor === p && a.type === 'serve') servedAt = sim.ncTotal; });
    k.on('action', a => { if (a.actor === p && a.type === 'serve') for (const q of sim.players) { k.buff(q, 'oiR4a', 'Awareness', P('R4', 0), {dur: {nc: P('R4', 2)}, stackless: true}); k.buff(q, 'oiR4s', 'Strength', P('R4', 1), {dur: {nc: P('R4', 2)}, stackless: true}); } });
    k.on('score', () => { if (js && sim.ncTotal - servedAt <= P('R4', 3) + 1) sim.resetCd(js); });
  }
};

// ---------------------------------------------------------------- Tetsuro Kuroo (UR)
K[1301] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('kuS1', 'Quick', P('S1', 1));
  k.on('nc', () => { if (p.onCourt) k.self('kuS1s', ['Block', 'Quick'], P('S1', 2), {max: P('S1', 3)}); });
  const aq = k.sk('S2'); let charge = 0;
  if (aq) {
    if (k.has('R2')) aq.baseCd = P('R2', 0);
    aq.before = a => { if (charge) a.bonus.push({ref: 'Quick', pct: P('S2', 3) * charge}); };
    aq.after = () => { charge = Math.min(P('S2', 4), charge + P('S2', 2)); };
  }
  k.self('kuS3', 'Block', P('S3', 1));
  k.on('preAction', a => { if (a.actor === p && a.type === 'block' && k.has('R4')) a.bonus.push({ref: 'Block', pct: P('R4', 0)}); });
  k.on('action', a => { if (a.actor === p && a.type === 'block' && (a.crit || k.has('R4'))) sim.oppDebuff('front', 'kuEnrage', 2); });
  const rb = k.sk('S4'); if (rb) rb.before = a => { if (sim.oppHasDebuff('front')) a.bonus.push({ref: 'Block', pct: P('S4', 2)}); };
  p.spikeSub = 'quick';
};

// ---------------------------------------------------------------- Wakatoshi Ushijima (UR)
K[1601] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('usS1', 'Awareness', P('S1', 1));
  k.on('turnEnd', () => { if (p.onCourt) k.self('usS1t', 'Awareness', P('S1', 2), {max: 99}); });
  k.on('action', a => { if (isSpike(a) && a.crit) k.self('usS3', 'Basic', P('S3', 1), {max: P('S3', 2)}); });
  const ua = k.sk('S4');
  if (ua) { if (k.has('R2')) ua.baseCd = P('R2', 0); ua.after = a => { if (a.crit) sim.reduceCd(ua, P('S4', 2)); }; }
  if (k.has('R2')) k.on('action', a => { if (a.crit && ua && a.skill !== ua) sim.reduceCd(ua, P('R2', 1)); });
  if (k.has('R4')) { k.self('usR4', 'Awareness', 2, {mode: 'mul'}); k.on('action', a => { if (a.actor === p && a.crit) sim.heal(p, P('R4', 0), 'Ushijima UR'); }); }
};

// ---------------------------------------------------------------- Kotaro Bokuto (UR)
K[1704] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  let down = false, fired = false;
  p.st.exitDown = () => { down = false; };   // the Miracle Ace bond ends Down Mode
  k.on('matchStart', () => { if (p.onCourt) sim.addMorale(P('S1', 1)); });
  k.on('subIn', e => { if (e.p === p) sim.addMorale(P('S1', 1)); });
  k.on('action', () => { if (p.onCourt) sim.addMorale(P('S1', 2)); });
  // Fired Up and Down Mode only while he is on the court (otherwise his R2 would buff the team from the bench)
  k.on('awaken', () => { if (!p.onCourt) return; sim.awakenPctOverride = P('S1', 3); sim.awakening = P('S1', 4); fired = true; down = false; });
  k.on('awakenEnd', () => { sim.awakenPctOverride = null; if (fired) { fired = false; down = true; } });
  k.on('turnEnd', () => { down = false; });
  k.aura({stat: 'Power', val: () => (fired ? P('S3', 1) : 0), who: q => q === p});
  k.aura({stat: 'Strength', val: () => (fired ? P('S3', 2) : 0), who: q => q === p});
  for (const s of p.skills) if (s.type === 'spike') s.cond = () => !down;
  const tba = k.sk('S4');
  // 4.63.203: one buff for 2 net crossings (buff 17044116-120: OverlayType 3, OverlayLimit 1, Time 6 / 2); up to 4.63.202 it
  // stacked up to 5 times for the whole match
  if (tba) tba.after = a => { if (a.crit) { k.self('boS4', 'Strength', P('S4', 2), {dur: {nc: 2}, stackless: true}); sim.addMorale(P('S4', 3)); } };
  if (k.has('R2')) k.aura({stat: 'Basic', val: () => (down && p.onCourt ? P('R2', 0) : 0), who: q => q !== p});
  if (k.has('R4')) { k.self('boR4', 'Power', P('R4', 0)); k.on('spikeResult', e => { if (e.a.actor === p && tba) sim.resetCd(tba); }); }
  k.note('Annahme: Der Strength-Bonus der Ult stapelt bis zu 5-mal.');
};

// ---------------------------------------------------------------- Takeru Nakashima (UR)
K[2301] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  const AG = 'naAg'; const ag = () => sim.stacks(p, AG + ':Power');
  const addAg = n => { if (k.has('R4')) n += P('R4', 0); k.self(AG, ['Power', 'Receive'], P('S1', 2), {max: P('S1', 3), add: n}); };
  k.on('action', a => { if (p.onCourt && a.crit) addAg(P('S1', 1)); });
  if (k.has('R2')) k.aura({stat: 'Strength', val: () => P('R2', 0) * ag(), who: q => q === p});
  const hr = k.sk('S2');
  if (hr) hr.before = a => { a.bonus.push({ref: 'Receive', pct: P('S2', 2) * ag()}); if (sim.lastReceiveQ === 'PERFECT') a.forceCrit = true; };
  k.on('preAction', a => {
    if (a.actor !== p) return;
    const n = ag();
    if ((a.type === 'receive' || isSpike(a)) && n > P('S3', 1)) a.forceCrit = true;
    if (isSpike(a) && n > P('S3', 3)) { a.extra.ignoreBlock = true; a.bonus.push({ref: 'Power', pct: P('S3', 4)}); }
    if (k.has('R4') && isSpike(a) && sim.pendingSet && sim.pendingSet.crit) a.critStr = (a.critStr || 0) + P('R4', 1);
  });
  const vam = k.sk('S4');
  if (vam) {
    vam.before = a => { const n = ag(); a.extra.naN = n; a.bonus.push({ref: 'Power', pct: P('S4', 3) * Math.floor(n / P('S4', 2))}); };
    vam.after = a => { sim.removeBuff(p, AG); if (a.extra.naN > P('S4', 4)) sim.reduceCd(vam, P('S4', 5)); if (k.has('R2')) addAg(P('R2', 2)); };
  }
  k.note('Gegner-Specialty Block wird nicht simuliert.');
};

// ---------------------------------------------------------------- Kiyoomi Sakusa (UR)
K[2510] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('saS1', 'Power', P('S1', 1)); k.self('saS1r', 'Receive', P('S1', 2));
  let pf = 0, consumed = 0, bt = 0, scoredRound = false;
  const cap = k.has('R2') ? Math.max(P('S3', 4), P('R2', 3)) : P('S3', 4);
  const addPf = n => { pf = Math.min(cap, pf + n); };
  k.on('matchStart', () => { if (k.has('R2')) addPf(P('R2', 0)); });
  k.on('preAction', a => {
    if (a.actor !== p) return;
    if (a.type === 'receive') a.bonus.push({ref: 'Receive', pct: pf * P('S3', 2)});
    if (isSpike(a)) {
      a.bonus.push({ref: 'Power', pct: pf * P('S3', 3)});
      if (pf) k.self('saS3a', 'Awareness', pf * P('S3', 5), {dur: {nc: P('S3', 6)}, replace: true});
      if (bt) a.critStr = (a.critStr || 0) + bt * P('R4', 2);
    }
  });
  k.on('action', a => {
    if (a.actor === p) {
      if (a.type === 'receive') { k.self('saS1p', 'Power', P('S1', 3), {max: P('S1', 4)}); sim.removeBuff(p, 'saS1q'); }
      if (isSpike(a)) { sim.removeBuff(p, 'saS1p'); k.self('saS1q', 'Receive', P('S1', 5), {stackless: true}); bt = 0; }
    }
    if (p.onCourt && a.crit && DEF[a.type]) {
      addPf(P('S3', 1));
      if (k.has('R4')) bt = Math.min(P('R4', 3), bt + Math.floor(a.actor.sec('Reflex') / P('R4', 0)) * P('R4', 1));
    }
  });
  k.on('score', e => {
    if (e.scorer !== p) return;
    consumed += pf; pf = 0; scoredRound = true;
    k.self('saS3r', 'Reflex', Math.min(P('S3', 9), consumed / P('S3', 7)) * P('S3', 8), {replace: true});
    if (k.has('R2')) for (const q of sim.players) k.buff(q, 'saR2r', 'Reflex', Math.min(P('R2', 9), consumed / P('R2', 7)) * P('R2', 8), {replace: true});
  });
  k.on('turnEnd', () => { if (scoredRound) addPf(P('S3', 10)); scoredRound = false; });
  const fl = k.sk('S2'); let fl1 = false, fl2 = false;
  if (fl) fl.after = a => {
    const r = p.stat('Receive');
    if (!fl1 && a.power > P('S2', 2) / 100 * r) { fl1 = true; k.self('saS2r', 'Reflex', P('S2', 3)); sim.addCdMod(fl, -P('S2', 4), 'saS2'); }
    if (!fl2 && a.power > P('S2', 6) / 100 * r) { fl2 = true; k.self('saS2d', 'DefTech', P('S2', 7)); }
  };
  const sp = k.sk('S4'); if (sp) sp.before = a => { if (p.back) a.bonus.push({ref: 'Power', pct: P('S4', 2)}); };
};

// ---------------------------------------------------------------- Motoya Komori (UR)
K[2513] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  let rtn = 0; const addR = n => { rtn = Math.min(P('S1', 5), rtn + n); };
  k.aura({stat: 'DefTech', val: P('S1', 1), who: q => q.back, when: () => p.onCourt});
  k.aura({stat: 'Set', val: () => rtn * P('S1', 3), who: q => q === p});
  k.aura({stat: 'Reflex', val: () => rtn * P('S1', 4), who: q => q === p});
  k.self('koS3', 'Receive', P('S3', 1));
  k.on('turnStart', () => { if (p.onCourt) addR(P('S1', 2)); });
  const next = [];
  const nextSpike = (key, stat, val, nc) => next.push({key, stat, val, nc});
  k.on('preAction', a => {
    if (isSpike(a) && next.length) { for (const n of next) k.buff(a.actor, n.key, n.stat, n.val, {dur: n.nc ? {nc: n.nc} : {touch: 1}, replace: true}); next.length = 0; }
    if (a.actor === p && a.type === 'set' && k.has('R2') && rtn >= P('R2', 0)) a.bonus.push({ref: 'Set', pct: rtn * P('R2', 2)});
    if (!p.onCourt || a.type !== 'receive') return;
    if (k.has('R2') && rtn >= P('R2', 0) && !a.isUlt) a.bonus.push({ref: 'Receive', pct: rtn * P('R2', 1)});
    const consume = (a.actor !== p && !a.isSkill) || (a.actor === p && a.isSkill);
    if (consume && rtn >= P('S3', 2)) { rtn -= P('S3', 2); a.bonus.push({ref: 'Receive', pct: P('S3', 3)}); nextSpike('koS3n', 'PowerQuick', P('S3', 4), 0); a.extra.koUsed = true; }
    if (k.has('R4')) k.buff(a.actor, 'koR4', 'Strength', Math.min(P('R4', 2), P('R4', 1) / 100 * a.actor.sec('Reflex')), {dur: {nc: P('R4', 3)}, replace: true});
  });
  k.on('action', a => { if (a.extra.koUsed && a.actor !== p && a.crit) addR(P('S3', 5)); });
  const ps = k.sk('S2'); if (ps) ps.after = () => { sim.addMorale(P('S2', 2)); nextSpike('koS2n', 'Awareness', P('S2', 3), P('S2', 4)); };
  const ri = k.sk('S4'); if (ri) ri.after = () => nextSpike('koS4n', 'AtkTech', P('S4', 2), P('S4', 3));
  if (k.has('R2')) k.on('score', e => { if (e.scorer && ps && rtn >= P('R2', 3)) sim.reduceCd(ps, P('R2', 4)); });
  if (k.has('R4')) k.aura({stat: 'Reflex', val: P('R4', 0), who: q => q.back, when: () => p.onCourt});
};

// ---------------------------------------------------------------- Korai Hoshiumi (UR)
K[2605] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  const old = k.sk('S2'); const cd = (old && old.baseCd) || 6;
  const omni = [
    k.replace('S2', {name: 'Omni: Jump Serve', type: 'serve', ctype: 'serve', pct: () => P('S2', 1), cd}),
    k.skill({slot: 'S2', name: 'Omni: Receive', type: 'receive', ctype: 'receive', pct: () => P('S2', 2), cd}),
    k.skill({slot: 'S2', name: 'Omni: Block', type: 'block', ctype: 'block', pct: () => P('S2', 3), cd})
  ];
  k.self('kuS3p', 'Power', P('S3', 1));
  let ar = 0, cbNext = 0;
  k.on('blockStart', ctx => {
    if (!p.onCourt) return;
    const sum = ctx.blockers.reduce((s, b) => s + b.stat('Block'), 0);
    const red = Math.min(P('S1', 3), Math.floor(sum / P('S1', 1)) * P('S1', 2));
    cbNext = red / P('S1', 4) * P('S1', 5);
    sim.oppDebuff('front', 'kuCB', 2);
  });
  k.on('preAction', a => {
    if (a.actor !== p) return;
    if (a.isSkill && cbNext) { a.bonus.push({pct: cbNext}); cbNext = 0; }
    if (isSpike(a) && k.has('R2')) k.self('kuR2q', 'Power', P('R2', 0) / 100 * p.stat('Quick'), {mode: 'flat', dur: {touch: 1}, replace: true});
  });
  k.on('skillStart', a => {
    if (a.actor !== p || ar <= 0) return;
    ar--;
    if (isPower(a)) k.self('kuS3a', 'Awareness', P('S3', 3), {dur: {nc: P('S3', 4)}, replace: true});
    else if (a.type === 'serve') sim.oppDebuff('back', 'kuS3s', P('S3', 6));
    else if (a.type === 'receive') k.self('kuS3r', 'Reflex', P('S3', 7), {dur: {nc: P('S3', 8)}, replace: true});
    else if (a.type === 'block') sim.oppDebuff('front', 'kuS3b', 2);
  });
  k.on('skill', a => {
    if (a.actor !== p || !omni.includes(a.skill)) return;
    const v = (k.has('R4') && a.crit) ? 0 : a.skill.cdLeft;
    for (const o of omni) o.cdLeft = v;
    if (k.has('R4') && a.crit && P('R4', 1)) sim.heal(p, P('R4', 1), 'Korai UR');
    ar += P('S3', 2);
  });
  const fs = k.sk('S4'); if (fs) fs.before = a => { if (p.front) a.bonus.push({ref: 'Power', pct: P('S4', 2)}); };
  if (k.has('R2')) k.on('action', a => { if (p.onCourt && (a.type === 'serve' || a.type === 'block')) k.self('kuR2s', ['Strength', 'Spirit'], P('R2', 1), {max: P('R2', 2)}); });
  // R4 (4.63.104, game files): the numbers are 85 and 10, the builder data had only "10". Awareness and Reflex both become
  // 85 % of their sum at the start of the match (zh: raised to 85 % of the sum of Awareness and Reflex; buff 26055411 sets
  // Awareness to 85 % Awareness + 85 % Reflex, buff 26055415 sets Reflex to that Awareness), and a critical OMNI MOTION
  // restores 10 Stamina besides resetting its cooldown (buff 26055414). Before: +10 on both, no Stamina.
  if (k.has('R4')) k.on('matchStart', () => { const A = p.sec('Awareness'), R = p.sec('Reflex'), t = P('R4', 0) / 100 * (A + R);
    k.self('kuR4a', 'Awareness', t - A); k.self('kuR4r', 'Reflex', t - R); });
};

// ---------------------------------------------------------------- Sachiro Hirugami (UR)
K[2606] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.on('preAction', a => { if (a.actor === p && a.type === 'serve') k.self('hgS1a', 'Awareness', P('S1', 1), {dur: {touch: 1}, replace: true}); });
  k.on('action', a => { if (p.onCourt && a.type === 'block') k.buff(a.actor, 'hgSys', 'Basic', P('S1', 3) + (a.actor === p ? P('S1', 5) : 0), {max: P('S1', 4), add: P('S1', 2)}); });
  k.on('score', () => { for (const q of sim.players) sim.removeBuff(q, 'hgSys'); });
  let ib = 0;
  k.on('nc', () => { if (p.onCourt) ib += P('S3', 1); });
  k.on('blockStart', ctx => {
    if (!p.onCourt) return;
    if (ib >= P('S3', 2)) for (const b of ctx.blockers) sim.addPB(b, 'hgS3b', P('S3', 3), {filter: x => x.type === 'block', ref: 'Block', dur: {nc: P('S3', 4)}, stackless: true});
    if (ib >= P('S3', 5)) for (const q of sim.players) k.buff(q, 'hgS3r', 'Receive', P('S3', 6), {dur: {nc: P('S3', 7)}, stackless: true});
    if (ib >= P('S3', 8)) sim.nextSpikeBonus = Math.max(sim.nextSpikeBonus || 0, P('S3', 9));
  });
  k.on('turnEnd', () => {
    const n = p.onCourt ? Math.floor(ib / P('S3', 11)) : 0; ib = 0;
    if (n > 0) for (const q of sim.players) { k.buff(q, 'hgS3t', 'AtkTech', n * P('S3', 12), {dur: {turn: P('S3', 14) + 1}, replace: true}); k.buff(q, 'hgS3d', 'DefTech', n * P('S3', 13), {dur: {turn: P('S3', 14) + 1}, replace: true}); }
  });
  const ih = k.sk('S4'); if (ih) ih.before = a => { if (a.opp && a.opp.sub === 'power') a.bonus.push({ref: 'Block', pct: P('S4', 2)}); };
  if (k.has('R2')) {
    k.on('concede', () => { if (p.onCourt) { ib += P('R2', 2); k.self('hgR2', 'Basic', P('R2', 3), {dur: {nc: P('R2', 4)}, stackless: true}); } });
    k.on('score', () => { if (ih) sim.reduceCd(ih, P('R2', 5)); });
  }
  if (k.has('R4')) {
    k.self('hgR4', 'DefTech', P('R4', 0));
    k.on('oppSpike', () => {
      if (!p.onCourt) return;
      if (hasOppDebuff(sim, 'hgDis')) { if (ih) sim.reduceCd(ih, P('R4', 4)); for (const q of sim.players) k.buff(q, 'hgR4d', 'DefTech', P('R4', 5), {dur: {nc: P('R4', 6)}, stackless: true}); }
      sim.oppDebuff('front', 'hgDis', P('R4', 3));
    });
  }
};

// ---------------------------------------------------------------- Atsumu Miya (UR)
K[2707] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('auS3', 'Set', P('S3', 1));
  let pr = 0; const addPr = n => { pr = Math.min(P('S3', 4), pr + n); };
  k.aura({stat: 'Set', val: () => pr * (P('S3', 3) + (k.has('R4') ? P('R4', 0) : 0)), who: q => q === p});
  k.on('action', a => {
    if (a.actor !== p) { if (!a.crit && p.onCourt) addPr(P('S3', 2)); return; }
    if (a.type !== 'set' || !pr) return;
    const n = pr; pr = 0; const t = a.extra.target;
    if (t) { k.buff(t, 'auS3t', 'AtkTech', n / P('S3', 5) * P('S3', 6), {dur: {nc: P('S3', 8)}, replace: true}); k.buff(t, 'auS3q', 'Quick', n / P('S3', 5) * P('S3', 7), {dur: {nc: P('S3', 8)}, replace: true}); }
    if (k.has('R4')) addPr(P('R4', 1));
  });
  k.on('preAction', a => {
    if (a.actor !== p || a.type !== 'serve') return;
    if (sim.chance(0.5)) a.bonus.push({ref: 'Serve', pct: P('S1', 1)});
    else for (const q of sim.backRow()) k.buff(q, 'auS1', 'Receive', P('S1', 2), {dur: {turn: P('S1', 3)}, stackless: true});
  });
  const dw = k.sk('S4'); let jp = false;
  if (dw) {
    dw.pct = () => (jp ? P('S4', 3) : P('S4', 1));
    dw.before = () => { if (jp) k.self('auS4a', 'Awareness', Math.floor(sim.morale / P('S4', 4)) * P('S4', 5), {dur: {nc: P('S4', 6)}, replace: true}); };
    dw.after = () => { jp = !jp; };
  }
  if (k.has('R2')) {
    k.self('auR2', 'Strength', P('R2', 0));
    k.on('matchStart', () => { if (p.onCourt) addPr(P('R2', 1)); });
    k.on('subIn', e => { if (e.p === p) addPr(P('R2', 1)); });
  }
  k.note('Annahme: Der Aufschlag trifft in 50 % der Fälle die Schwachstelle.');
};

// ---------------------------------------------------------------- Osamu Miya (UR)
K[2711] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('omS1', 'Quick', P('S1', 1)); k.self('omS3', 'AtkTech', P('S3', 1));
  k.on('matchStart', () => { const cut = p.sec('Awareness') - P('S1', 2); if (cut > 0) { k.self('omS1a', 'Awareness', -cut); k.self('omS1t', 'AtkTech', cut / P('S1', 3) * P('S1', 4)); } });
  const sup = () => hasOppDebuff(sim, 'omSup');
  const ss = k.sk('S2'); if (ss) ss.before = () => { if (sup()) k.self('omS2', 'AtkTech', P('S2', 2), {dur: {nc: P('S2', 3)}, stackless: true}); };
  const fq = k.sk('S4'); if (fq) fq.before = () => { k.self('omS4', 'Quick', P('S4', 2) / 100 * p.sec('AtkTech'), {dur: {nc: P('S4', 3)}, replace: true}); };
  if (k.has('R2')) k.on('preAction', a => { if (a.actor === p && isSpike(a) && sup()) a.bonus.push({ref: 'Quick', pct: P('R2', 0)}); });
  k.on('action', a => { if (a.actor === p && (isQuick(a) || a.type === 'serve')) sim.oppDebuff('back', 'omSup', P('S3', 4)); });
  if (k.has('R4')) {
    let left = 0;
    k.on('score', e => { if (e.scorer === p) left = P('R4', 0); });
    k.on('skillStart', a => { if (a.isUlt && left > 0) { left--; k.buff(a.actor, 'omR4', ['AtkTech', 'DefTech'], P('R4', 1), {dur: {touch: 1}, replace: true}); } });
  }
  p.spikeSub = 'quick';
};

})(typeof window !== 'undefined' ? window : globalThis);

// ---- kits_ssr_a.js
/* HFH Simulator – kits for SSR characters (part A). */
(function (root) {
'use strict';
const HFH = root.HFH, K = HFH.KITS;
const isSpike = HFH.isSpike, isPower = HFH.isPower, isQuick = HFH.isQuick;
const typed = (q, t) => q.specialty.includes(t);
const behind = sim => sim.points.us < sim.points.opp;
// "Enrage" and other marks on the opposing spiker (no duration in the text): kept through the opponent's next attack
const MARK = 3;
// CC has no point limit: "match point for the opponent" = opponent has 24+ points and leads (25-point set)
const MATCH_POINT = 24;
// stamina an action does not consume after all (given back without a heal event)
const refund = (q, n) => { if (n > 0) q.stamina = Math.min(q.maxStamina, q.stamina + n); };
// opponent stamina is not simulated: estimated as the average stamina of our court (same natural drain)
const oppStamina = sim => { const c = sim.court(); return c.length ? c.reduce((s, q) => s + q.stamina, 0) / c.length : sim.cc.stamina.max; };
const allBlockFront = (sim, n) => { const fr = sim.frontRow(); return fr.length > 0 && (n == null || fr.length === n) && fr.every(q => typed(q, 'block')); };

// ---------------------------------------------------------------- Daichi Sawamura (SSR)
K[1101] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.on('action', a => { if (a.actor === p && a.type === 'receive') { const t = sim.court().filter(q => q !== p).sort((x, y) => x.stamina - y.stamina)[0]; if (t) sim.heal(t, P('S1', 1), 'Daichi S1'); } });
  k.on('preAction', a => { if (p.onCourt && a.type === 'receive' && a.actor.back) a.bonus.push({ref: 'Receive', pct: P('S3', 1)}); });
  const rd = k.sk('S4');
  if (rd) rd.after = () => { sim.dsRD = true; if (k.has('R4')) sim.dsRD4 = true; };
  k.on('preAction', a => {
    if (!isSpike(a)) return;
    if (sim.dsRD) { sim.dsRD = false; if (isPower(a)) a.bonus.push({ref: 'Power', pct: P('S4', 2)}); }
    if (sim.dsRD4 && isPower(a) && a.isSkill) { sim.dsRD4 = false; a.bonus.push({ref: 'Power', pct: P('R4', 0)}); a.extra.dsCut = true; }
  });
  // R4: the spike's own Stamina use (extra touch drain + skill cost) is cut by {1} %
  k.on('action', a => { if (a.extra.dsCut) refund(a.actor, (sim.touchTotal(a.type, a.skill) + (a.skill.stamina || 0)) * P('R4', 1) / 100); });
  // R2: checked at the start of every turn; a running cooldown is cut to the new maximum
  if (k.has('R2') && rd) { const cd = rd.baseCd; k.on('turnStart', () => { rd.baseCd = behind(sim) ? P('R2', 0) : cd; rd.cdLeft = Math.min(rd.cdLeft, rd.maxCd()); }); }
};

// ---------------------------------------------------------------- Asahi Azumane (SSR)
K[1103] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.on('preAction', a => { if (a.actor === p && isPower(a) && p.stamina > P('S3', 1)) a.bonus.push({ref: 'Power', pct: P('S3', 2)}); });
  const cs = k.sk('S4'); let charge = 0;
  if (cs) {
    if (k.has('R2')) cs.stamina = P('R2', 1);
    cs.before = a => { if (charge) a.bonus.push({ref: 'Power', pct: charge * (P('S4', 4) + (k.has('R4') ? P('R4', 0) : 0))}); };
    cs.after = () => { charge += P('S4', 3); };
  }
  // R2: the receive skill's own Stamina use (extra touch drain) drops to {0}
  const pd = k.sk('S1'); if (pd && k.has('R2')) pd.after = () => refund(p, sim.touchTotal(pd.type || 'receive', pd) + (pd.stamina || 0) - P('R2', 0));
};

// ---------------------------------------------------------------- Yu Nishinoya (SSR)
K[1104] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.on('action', a => { if (a.actor === p && a.type === 'save' && a.quality !== 'BAD') sim.nyGD = P('S1', 1); });
  k.on('preAction', a => { if (sim.nyGD && isPower(a) && a.isSkill && typed(a.actor, 'power')) { a.bonus.push({ref: 'Power', pct: sim.nyGD}); sim.nyGD = 0; } });
  let was = false;
  const enter = () => { if (p.onCourt && !was) sim.addMorale(P('S3', 1)); was = p.onCourt; };
  k.on('matchStart', enter); k.on('lineup', enter);
  const rt = k.sk('S4');
  if (rt && k.has('R2')) { rt.stamina = P('R2', 0); rt.before = a => a.bonus.push({ref: 'Receive', pct: P('R2', 1)}); }
  k.on('receiveEnd', e => { if (rt && e.a.skill === rt && e.quality !== 'BAD') sim.nyRT = P('S4', 3); });
  k.on('skill', a => { if (sim.nyRT && isPower(a)) { sim.reduceCd(a.skill, sim.nyRT); sim.nyRT = 0; } });
  if (k.has('R4')) {
    let n = 0;
    k.on('preAction', a => { if (a.actor === p && (a.type === 'receive' || a.type === 'save') && ++n === P('R4', 0)) { a.bonus.push({ref: a.stat, pct: a.type === 'receive' ? P('R4', 1) : P('R4', 2)}); a.extra.noLoss = true; } });
  }
};

// ---------------------------------------------------------------- Shoyo Hinata (SSR)
K[1110] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.aura({stat: 'PowerQuick', val: P('S1', 1), who: q => q.onCourt, when: () => p.onCourt});
  // S2: the setter's Quick Attack is converted into a share of Hinata's own Quick Attack
  k.on('preAction', a => { const s = a.extra.set && a.extra.set.actor; if (a.actor === p && isQuick(a) && s && typed(s, 'quick')) a.bonus.push({ref: 'Quick', pct: P('S2', 1) * s.stat('Quick') / Math.max(1, p.stat('Quick'))}); });
  k.self('h1110s3', 'Awareness', P('S3', 1));
  const st = k.sk('S4');
  if (st) st.before = a => { (a.critBonus = a.critBonus || []).push({ref: 'Quick', pct: P('S4', 2)}); };
  k.on('action', a => {
    if (a.actor !== p || !a.crit) return;
    k.self('h1110s3c', 'Awareness', P('S3', 2), {max: k.has('R2') ? P('R2', 1) : P('S3', 3)});
    if (k.has('R4') && isQuick(a) && st) sim.resetCd(st);
  });
  p.spikeSub = 'quick';
};

// ---------------------------------------------------------------- Kei Tsukishima (SSR)
K[1111] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.aura({stat: 'Strength', val: P('S1', 1), who: q => q.onCourt && typed(q, 'quick'), when: () => p.onCourt});
  const tq = k.sk('S2'); if (tq) tq.after = () => { sim.tkTQ = P('S2', 2); };
  k.on('skillStart', a => { if (sim.tkTQ && isSpike(a) && a.actor !== p) { k.buff(a.actor, 't1111s2', 'Awareness', sim.tkTQ, {dur: {touch: 1}, stackless: true}); sim.tkTQ = 0; } });
  k.on('preAction', a => { if (p.onCourt && a.type === 'block' && a.actor.front) a.bonus.push({ref: 'Block', pct: P('S3', 1)}); });
  // S4/R4: Enrage lowers opponent stats, which do not affect our score: recorded as debuffs on their front row
  const kr = k.sk('S4'); if (kr) kr.after = () => { sim.oppDebuff('front', 't1111s4', MARK); if (k.has('R4')) sim.oppDebuff('front', 't1111r4', MARK); };
  if (k.has('R2')) k.on('action', a => { if (a.actor === p && a.type === 'block') for (const q of sim.players) k.buff(q, 't1111r2', 'Receive', P('R2', 0), {max: P('R2', 1)}); });
  p.spikeSub = 'quick';
};

// ---------------------------------------------------------------- Tobio Kageyama (Practice, SSR)
K[1139] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  const so = k.sk('S2'); if (so) so.after = a => { const t = a.extra.target; if (t) k.buff(t, 'k1139s2', 'Strength', P('S2', 2), {dur: {touch: 1}, stackless: true}); };
  k.aura({stat: 'Awareness', val: P('S3', 1), who: q => q.onCourt, when: () => p.onCourt});
  k.on('preAction', a => { if (p.onCourt && isSpike(a)) a.bonus.push({pct: P('S3', 2)}); });
  const sd = k.sk('S4');
  if (sd) {
    sd.before = a => { a.extra.ignoreBlock = true; if (k.has('R2')) k.self('k1139r2', ['Awareness', 'Strength'], P('R2', 0), {dur: {touch: 1}, stackless: true}); };
    if (k.has('R2')) sd.after = () => { for (const q of sim.players) k.buff(q, 'k1139r2t', ['Awareness', 'Strength'], P('R2', 2), {dur: {turn: P('R2', 1)}, stackless: true}); };
  }
  if (k.has('R4')) k.on('action', a => { if (sd && isSpike(a) && a.crit) sim.reduceCd(sd, P('R4', 0)); });
};

// ---------------------------------------------------------------- Hajime Iwaizumi (SSR)
K[1204] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('i1204s1a', 'Awareness', P('S1', 1)); k.self('i1204s1s', 'Strength', P('S1', 2));
  k.aura({stat: 'Strength', val: P('S3', 1) + (k.has('R2') ? P('R2', 0) : 0), who: q => q.onCourt, when: () => p.onCourt});
  const hh = k.sk('S4');
  if (hh) hh.before = a => {
    (a.critBonus = a.critBonus || []).push({ref: 'Power', pct: P('S4', 2)});
    // R4: the opponent's block is not simulated: recorded as a debuff on their front row for this spike
    if (k.has('R4')) sim.oppDebuff('front', 'i1204r4', 1);
  };
};

// ---------------------------------------------------------------- Kentaro Kyotani (SSR)
K[1216] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('k1216s1a', 'Awareness', P('S1', 1)); k.self('k1216s1p', 'Power', P('S1', 2)); k.self('k1216s3', 'Strength', P('S3', 1));
  // S2: a failed serve is a fault: no power and the point goes to the opponent
  const md = k.sk('S2');
  if (md) md.before = a => { k.self('k1216s2', 'Awareness', P('S2', 2), {dur: {touch: 1}, stackless: true}); if (sim.chance(P('S2', 3) / 100)) { a.mult = 0; a.noCrit = true; a.extra.fault = true; } };
  // S4/R2: the opponent Stamina they take only counts for R4 (a low-Stamina receiver loses Receive: recorded as a back-row debuff)
  let took = 0;
  const fang = k.sk('S4');
  if (fang) fang.before = () => { took += P('S4', 2); if (k.has('R4') && oppStamina(sim) - took < P('R4', 0) / 100 * sim.cc.stamina.max) sim.oppDebuff('back', 'k1216r4', 2); };
  if (k.has('R2')) k.on('action', a => { if (a.actor === p && isPower(a) && a.crit) took += P('R2', 0); });
};

// ---------------------------------------------------------------- Toru Oikawa (Practice, SSR)
K[1231] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('o1231s1', 'Set', P('S1', 1));
  const tempo = () => Math.min(P('S1', 4), sim.attackTempo || 0);
  const gain = n => { sim.attackTempo = Math.min(99, (sim.attackTempo || 0) + n); };
  k.on('skillStart', a => { if (p.onCourt && isSpike(a)) gain(P('S1', 2)); });
  k.aura({stat: 'Awareness', val: () => tempo() * P('S1', 3) + P('S3', 1) + tempo() * P('S3', 2), who: q => q.onCourt, when: () => p.onCourt});
  k.on('turnStart', () => { if (p.onCourt && behind(sim)) for (const q of sim.players) k.buff(q, 'o1231s2', 'Basic', P('S2', 1), {dur: {nc: P('S2', 2)}, stackless: true}); });
  // S4: a failed serve is a fault: no power and the point goes to the opponent (never with R2)
  const de = k.sk('S4');
  if (de) {
    de.before = a => {
      k.self('o1231s4', 'Awareness', P('S4', 2), {dur: {touch: 1}, stackless: true});
      if (k.has('R4')) gain(P('R4', 0));
      if (!k.has('R2') && sim.chance(P('S4', 3) / 100)) { a.mult = 0; a.noCrit = true; a.extra.fault = true; }
    };
  }
  if (k.has('R2')) k.on('preAction', a => { if (a.actor === p && a.type === 'serve') { k.self('o1231r2a', 'Awareness', P('R2', 0), {dur: {touch: 1}, stackless: true}); k.self('o1231r2s', 'Strength', P('R2', 1), {dur: {touch: 1}, stackless: true}); } });
  // R4 cooldown reset when scoring with the serve: a serve never wins the rally in the simulation (no aces in CC), so it never fires
};

// ---------------------------------------------------------------- Morisuke Yaku (SSR)
K[1303] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.on('receiveEnd', e => { if (p.onCourt && e.quality !== 'BAD') k.self('y1303s1', ['Receive', 'Save'], P('S1', 1), {max: P('S1', 2)}); });
  k.on('preAction', a => { if (p.onCourt && isQuick(a) && typed(a.actor, 'quick')) a.bonus.push({ref: 'Quick', pct: P('S2', 1)}); });
  k.self('y1303s3', 'Receive', P('S3', 1));
  // S3: NORMAL -> PERFECT; this handler runs first so every other receiveEnd handler sees PERFECT
  (sim.handlers.receiveEnd = sim.handlers.receiveEnd || []).unshift({owner: p, fn: e => { if (e.a.actor === p && e.quality === 'GOOD') e.quality = e.a.quality = sim.lastReceiveQ = 'PERFECT'; }});
  const rr = k.sk('S4'); if (rr && k.has('R2')) rr.before = a => a.bonus.push({ref: 'Receive', pct: P('R2', 0)});
  if (k.has('R4')) for (const st of ['Receive', 'Save']) k.aura({stat: st, val: P('R4', 0), who: q => q === p, when: () => sim.points.opp >= MATCH_POINT && sim.points.opp > sim.points.us});
};

// ---------------------------------------------------------------- Kenma Kozume (SSR)
K[1305] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  let kia = 0; const addKia = n => { kia = Math.min(P('S1', 4), kia + n); };
  k.on('preAction', a => {
    if (!p.onCourt) return;
    const big = kia > P('S3', 2);
    if (a.type === 'receive') a.bonus.push({ref: 'Receive', pct: P('S1', 1) + kia * P('S1', 3) + P('S3', 1) + (big ? P('S3', 3) : 0)});
    if (a.type === 'save' && big) a.bonus.push({ref: 'Save', pct: P('S3', 4)});
  });
  k.on('action', a => { if (a.actor === p && a.type === 'set' && a.crit) addKia(P('S1', 2)); });
  k.on('receiveEnd', e => { if (p.onCourt && e.quality === 'PERFECT') addKia(P('S1', 2)); });
  // S3: a Save never fails in the simulation, so only failed receives are converted
  k.on('receiveBad', e => { if (p.onCourt && !e.rescue && kia >= P('S3', 5)) { kia -= P('S3', 5); e.rescue = true; } });
  const dd = k.sk('S4'); if (dd) { dd.before = a => { a.extra.ignoreBlock = true; }; if (k.has('R2')) dd.after = () => addKia(P('R2', 0)); }
  if (k.has('R4')) k.on('matchStart', () => { if (p.onCourt) addKia(P('R4', 0)); });
};

// ---------------------------------------------------------------- Lev Haiba (SSR)
K[1311] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.on('receiveEnd', e => { if (p.onCourt && e.quality === 'PERFECT') p.st.lvTB = true; });
  k.on('preAction', a => {
    if (a.actor !== p) return;
    if (isQuick(a) && p.st.lvTB) { p.st.lvTB = false; a.bonus.push({ref: 'Quick', pct: P('S1', 1)}); }
    // S3: the opposing blocker's Block power is not simulated: recorded as a debuff on their front row
    if (k.has('S3') && isQuick(a) && sim.oppHasDebuff('front')) sim.oppDebuff('front', 'l1311s3', 1);
    if (k.has('R2') && a.type === 'block' && sim.oppHasDebuff('front')) k.self('l1311r2', 'Block', P('R2', 0), {dur: {touch: 1}, stackless: true});
  });
  const ts = k.sk('S4'); if (ts && k.has('R4')) ts.before = a => { if (a.extra.set && a.extra.set.crit) a.bonus.push({ref: 'Quick', pct: P('R4', 0)}); };
  p.spikeSub = 'quick';
};

// ---------------------------------------------------------------- Tetsuro Kuroo (Practice, SSR)
K[1331] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.aura({stat: 'Strength', val: P('S1', 1), who: q => q.onCourt && typed(q, 'quick'), when: () => p.onCourt});
  const so = k.sk('S2'); let charge = 0;
  if (so) {
    so.before = a => { if (charge) a.bonus.push({ref: 'Quick', pct: charge * P('S2', 3)}); };
    so.after = () => { charge = k.has('R2') ? charge + P('S2', 2) : Math.min(P('S2', 4), charge + P('S2', 2)); };
  }
  k.aura({stat: 'Block', val: P('S3', 1), who: q => q.onCourt, when: () => p.onCourt});
  const ld = k.sk('S4');
  if (ld) {
    ld.before = a => { if (sim.frontRow().some(q => q !== p && typed(q, 'block'))) a.bonus.push({ref: 'Block', pct: P('S4', 2)}); };
    // R4: Enrage only lowers opponent stats: recorded as a debuff on their front row
    if (k.has('R4')) ld.after = () => sim.oppDebuff('front', 'k1331r4', MARK);
  }
  p.spikeSub = 'quick';
};

// ---------------------------------------------------------------- Takehito Sasaya (SSR)
K[1503] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('s1503s1', 'Awareness', P('S1', 1));
  k.aura({stat: 'Reflex', val: P('S1', 2), who: q => q.onCourt, when: () => p.onCourt});
  k.on('preAction', a => {
    if (!p.onCourt || a.type !== 'block' || !behind(sim)) return;
    if (a.isSkill) a.bonus.push({ref: 'Block', pct: P('S3', 1)});
    k.buff(a.actor, 's1503s3', 'Reflex', P('S3', 2), {dur: {touch: 1}, stackless: true});
  });
  if (k.has('R2')) {
    // immune to debuffs: debuffs aimed at him are dropped
    const add = sim.addBuff.bind(sim);
    sim.addBuff = (q, key, stat, val, o) => { if (q === p && o && o.debuff) return; add(q, key, stat, val, o); };
    for (const st of ['Block', 'Power']) k.aura({stat: st, val: P('R2', 0), who: q => q === p, when: () => behind(sim)});
  }
  if (k.has('R4')) for (const sl of ['S2', 'S4']) { const s = k.sk(sl); if (s) sim.addCdMod(s, -P('R4', 0), 'Sasaya R4'); }
};

// ---------------------------------------------------------------- Kenji Futakuchi (SSR)
K[1506] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.on('preAction', a => {
    if (!p.onCourt || a.type !== 'block') return;
    const n = sim.court().filter(q => typed(q, 'block')).length;
    a.bonus.push({ref: 'Block', pct: P('S1', 1) + Math.floor(n / P('S3', 1)) * P('S3', 2)});
  });
  const ui = k.sk('S4'); if (ui) ui.before = a => { if (sim.oppHasDebuff('front')) a.bonus.push({ref: 'Block', pct: P('S4', 2)}); };
  if (k.has('R2')) k.self('f1506r2', 'Serve', P('R2', 0));
  // R4: Enrage only lowers opponent stats: recorded as a debuff on their front row (after the block)
  if (k.has('R4')) k.on('action', a => { if (a.actor === p && a.type === 'block') sim.oppDebuff('front', 'f1506r4', MARK); });
};

// ---------------------------------------------------------------- Takanobu Aone (SSR)
K[1507] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S1/R2: the mark (weaker next spike, +{2} % Stamina use) only affects the opponent: recorded as a debuff on their front row
  k.on('blockEnd', e => { if (k.has('S1') && e.blockers.includes(p) && (k.has('R2') || e.quality === 'PERFECT')) sim.oppDebuff('front', 'a1507s1', MARK); });
  k.on('preAction', a => {
    if (a.actor !== p || a.type !== 'block') return;
    const n = sim.court().filter(q => typed(q, 'block')).length;
    a.bonus.push({ref: 'Block', pct: Math.floor(n / P('S3', 1)) * P('S3', 2) + (allBlockFront(sim, P('S3', 3)) ? P('S3', 4) : 0)});
  });
  const ip = k.sk('S4'); if (ip) ip.before = a => { if (a.opp && a.opp.sub === 'power') a.bonus.push({ref: 'Block', pct: P('S4', 2)}); };
  // R4: the opposing spiker's Stamina is estimated (see oppStamina)
  if (k.has('R4')) k.on('blockStart', ctx => { if (ctx.blockers.includes(p) && oppStamina(sim) < P('R4', 0) / 100 * sim.cc.stamina.max) ctx.forceNoLoss = true; });
};

// ---------------------------------------------------------------- Kanji Koganegawa (SSR)
K[1527] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.on('preAction', a => {
    if (!p.onCourt || a.type !== 'block') return;
    if (a.opp && a.opp.sub === 'power') a.bonus.push({ref: 'Block', pct: P('S2', 2)});
    if (a.isSkill && a.actor !== p) a.bonus.push({ref: 'Block', pct: P('S3', 1)});
  });
  const fd = k.sk('S4'); if (fd) fd.before = a => { a.extra.ignoreBlock = true; if (k.has('R4') && allBlockFront(sim)) a.bonus.push({ref: 'Set', pct: P('R4', 0)}); };
  // R2: lower opponent Power Attack does not affect our score: recorded as a debuff on their whole court while he is in the front row
  if (k.has('R2')) { const r2 = () => { if (p.front) sim.oppDebuff('all', 'k1527r2', 2); }; k.on('matchStart', r2); k.on('nc', r2); }
};

})(typeof window !== 'undefined' ? window : globalThis);

// ---- kits_ssr_b.js
/* HFH Simulator – kits for SSR characters (part B: Shiratorizawa, Fukurodani, Johzenji, Inarizaki). */
(function (root) {
'use strict';
const HFH = root.HFH, K = HFH.KITS;
const isSpike = HFH.isSpike, isPower = HFH.isPower, isQuick = HFH.isQuick;
const recTagged = sim => sim.court().filter(q => q.specialty.includes('receive')).length;   // Receive-tagged players on court
const oppHas = (sim, key) => sim.opp.debuffs.some(d => d.key === key);
const useStacks = (sim, q, key, n) => { const b = q.buffs.find(x => x.key === key); if (!b) return; b.stacks = (b.stacks || 1) - n; if (b.stacks <= 0) sim.removeBuff(q, key); };

// ---------------------------------------------------------------- Eita Semi (SSR)
K[1603] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S1: opponent back row Receive down while it lasts (opponent stats do not change our score)
  k.on('action', a => { if (a.actor === p && a.type === 'serve') sim.oppDebuff('back', 'semiS1', P('S1', 2)); });
  // S3: Awareness and Strength for each of his serves
  k.on('preAction', a => { if (a.actor === p && a.type === 'serve') { k.self('semiS3a', 'Awareness', P('S3', 1), {dur: {touch: 1}, replace: true}); k.self('semiS3s', 'Strength', P('S3', 2), {dur: {touch: 1}, replace: true}); } });
  // S4 bonus / R2 need a serve that scores itself (Service Ace): no aces in Club Contest, so inert unless a score event carries his serve; S4 buff has no duration: kept, not stacked
  const is = k.sk('S4');
  k.on('score', e => {
    const a = e.action; if (!a || a.actor !== p || a.type !== 'serve') return;
    if (is && a.skill === is) for (const q of sim.players) { k.buff(q, 'semiS4a', 'Awareness', P('S4', 2), {stackless: true}); k.buff(q, 'semiS4r', 'Reflex', P('S4', 3), {stackless: true}); }
    if (k.has('R2') && is) sim.resetCd(is);
  });
  // R4: Serve +{0}% of his Awareness (percentage points)
  if (k.has('R4')) k.aura({stat: 'Serve', val: () => P('R4', 0) / 100 * Math.max(0, p.sec('Awareness')), who: q => q === p});
};

// ---------------------------------------------------------------- Reon Ohira (SSR)
K[1604] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.on('preAction', a => { if (a.actor === p && a.type === 'receive' && a.opp && a.opp.crit && a.opp.sub === 'quick') a.bonus.push({ref: 'Receive', pct: P('S1', 1)}); });
  k.self('ohiraS3a', 'Awareness', P('S3', 1)); k.self('ohiraS3r', 'Reflex', P('S3', 2));
  let setBoost = false;
  k.on('action', a => {
    if (a.actor !== p || !a.crit || !(a.type === 'receive' || isSpike(a))) return;
    if (k.has('R2')) setBoost = true;
    if (k.has('R4')) for (const q of sim.players) for (const s of q.skills) if (s.isUlt()) sim.reduceCd(s, P('R4', 0));
  });
  // R2: the next Set of our side (whoever sets) gets Awareness and Strength
  if (k.has('R2')) k.on('preAction', a => { if (a.type === 'set' && setBoost) { setBoost = false; k.buff(a.actor, 'ohiraR2a', 'Awareness', P('R2', 0), {dur: {touch: 1}, replace: true}); k.buff(a.actor, 'ohiraR2s', 'Strength', P('R2', 1), {dur: {touch: 1}, replace: true}); } });
};

// ---------------------------------------------------------------- Satori Tendo (SSR)
K[1605] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('tendoS1', 'Reflex', P('S1', 1));
  const wi = k.sk('S4');
  k.on('action', a => { if (a.actor === p && a.type === 'block' && a.crit && wi) sim.reduceCd(wi, P('S3', 1)); });
  if (wi) wi.before = a => { if (a.opp && a.opp.crit) k.self('tendoS4', 'Reflex', P('S4', 2), {dur: {touch: 1}, replace: true}); };
  // R2: the [Enrage] on all opponents lasts 7 net crossings (16.11.2026, the user tested it in the game; before: the whole match)
  if (k.has('R2')) k.on('matchStart', () => { if (p.onCourt) sim.oppDebuff('all', 'tendoEnrage', 7); });
  if (k.has('R4')) {
    k.self('tendoR4', 'Block', P('R4', 0));
    // the opponent spiker is one of their front-row players: a debuff on their front row (or on all) counts
    k.on('preAction', a => { if (a.actor === p && a.type === 'block' && sim.oppHasDebuff('front')) k.self('tendoR4r', 'Reflex', P('R4', 1), {dur: {touch: 1}, replace: true}); });
  }
};

// ---------------------------------------------------------------- Tsutomu Goshiki (SSR)
K[1608] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S1: his points = his scoring spikes and block kills he took part in
  let blockPt = false;
  k.on('turnStart', () => { blockPt = false; });
  k.on('blockEnd', e => { blockPt = e.res === 'kill' && e.blockers.includes(p); });
  k.on('score', e => { if (e.scorer === p || blockPt) sim.addMorale(P('S1', 1)); });
  const SH = 'goshSharp';
  k.on('turnEnd', () => { if (p.onCourt) k.self(SH, 'Power', P('S3', 2), {max: P('S3', 3), add: P('S3', 1)}); });
  const mm = k.sk('S4');
  if (mm) mm.before = () => k.self('goshS4', 'Awareness', P('S4', 2), {dur: {touch: 1}, replace: true});
  if (k.has('R2')) k.aura({stat: 'Awareness', val: () => sim.stacks(p, SH) * P('R2', 0), who: q => q === p});
  if (k.has('R4') && mm) { k.on('awaken', () => sim.resetCd(mm)); mm.after = () => { if (sim.isAwakened()) mm.cdLeft = 0; }; }
};

// ---------------------------------------------------------------- Kenjiro Shirabu (SSR)
K[1610] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('shirS1', 'Set', P('S1', 1));
  k.on('preAction', a => { const s = sim.pendingSet; if (isPower(a) && s && s.actor === p && a.actor.specialty.includes('power')) a.bonus.push({ref: 'Power', pct: P('S1', 2)}); });
  // S2: unblockable is only marked (the engine has no opponent block on our attacks)
  const cd = k.sk('S2'); if (cd) cd.before = a => { a.extra.ignoreBlock = true; };
  k.self('shirS3', 'Awareness', P('S3', 1));
  const aa = k.sk('S4'); let first = true;
  if (aa) {
    aa.before = a => { k.self('shirS4', 'Awareness', P('S4', 2), {dur: {touch: 1}, replace: true}); if (k.has('R4') && first) a.forceCrit = true; };
    aa.after = () => { if (k.has('R4') && first) aa.cdLeft = 0; first = false; };
  }
  if (k.has('R2')) k.on('skill', a => { if (p.onCourt && isPower(a)) for (const q of sim.players) { k.buff(q, 'shirR2a', 'Awareness', P('R2', 0), {max: P('R2', 2)}); k.buff(q, 'shirR2r', 'Reflex', P('R2', 1), {max: P('R2', 2)}); } });
};

// ---------------------------------------------------------------- Hayato Yamagata (SSR)
K[1614] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('yamaS1', 'Reflex', P('S1', 1));
  // S3: opponent blocks are not modelled: a spike of ours that does not score counts as their PERFECT block, his next Save in that rally gets the bonus
  let blocked = false;
  k.on('turnStart', () => { blocked = false; });
  k.on('spikeResult', e => { if (!e.scored) blocked = true; });
  k.on('preAction', a => { if (a.actor === p && a.type === 'save' && blocked) { blocked = false; a.bonus.push({ref: 'Save', pct: P('S3', 1)}); } });
  if (k.has('R2')) k.on('matchStart', () => { if (p.onCourt) for (const q of sim.backRow()) k.buff(q, 'yamaR2', 'Receive', P('R2', 0), {dur: {turn: P('R2', 1)}, stackless: true}); });
  const sr = k.sk('S4');
  if (k.has('R4')) k.on('action', a => { if (a.crit && sr) sim.reduceCd(sr, P('R4', 0)); });
};

// ---------------------------------------------------------------- Tatsuki Washio (SSR)
K[1702] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('washS1', 'Block', P('S1', 1));
  let nextRecv = false, nextOwn = false, nextBlocker = false;
  k.on('action', a => { if (a.actor === p && a.type === 'block') nextRecv = true; });
  k.on('blockEnd', e => { if (e.blockers.includes(p) && e.quality !== 'BAD') { nextOwn = true; if (k.has('R4')) nextBlocker = true; } });
  k.on('preAction', a => {
    if (a.type === 'receive' && nextRecv) { nextRecv = false; a.bonus.push({ref: 'Receive', pct: P('S1', 2)}); }
    if (a.type !== 'block') return;
    if (a.actor === p && nextOwn) { nextOwn = false; k.self('washS1n', 'Block', P('S1', 3), {dur: {touch: 1}, replace: true}); }
    if (nextBlocker) { nextBlocker = false; k.buff(a.actor, 'washR4', 'Block', P('R4', 0), {dur: {touch: 1}, replace: true}); }
  });
  // S3: the opponent's critical actions we see are critical spikes and PERFECT receives
  const silent = () => { if (p.onCourt) k.self('washS3', 'BlockQuick', P('S3', 1), {max: P('S3', 2)}); };
  k.on('oppSpike', e => { if (e.crit) silent(); });
  k.on('oppReceive', e => { if (e.perfect) silent(); });
  if (k.has('R2')) k.on('score', () => { if (!p.onCourt) return; if (sim.isAwakened()) k.self('washR2', 'Block', P('R2', 1), {max: P('R2', 2)}); sim.addMorale(P('R2', 0)); });
};

// ---------------------------------------------------------------- Keiji Akaashi (SSR)
K[1705] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S1: a teammate's PERFECT Receive or PERFECT (kill) Block; his Awareness has no duration or stacking given: kept, not stacked
  const clarity = q => { if (!p.onCourt || q === p) return; sim.removeDebuff(q, null); k.self('akaS1', 'Awareness', P('S1', 1), {stackless: true}); sim.addMorale(P('S1', 2)); };
  k.on('receiveEnd', e => { if (e.quality === 'PERFECT') clarity(e.a.actor); });
  k.on('blockEnd', e => { if (e.quality === 'PERFECT') for (const q of e.blockers) clarity(q); });
  // S2: unblockable is only marked; if the dump scores, the next serve gains power
  const tc = k.sk('S2'); let nextServe = false, nextCrit = false, mg0 = 0;
  if (tc) tc.before = a => { a.extra.ignoreBlock = true; };
  k.on('spikeResult', e => { if (tc && e.a.skill === tc && e.scored) nextServe = true; });
  k.on('preAction', a => {
    if (a.type === 'serve' && nextServe) { nextServe = false; a.bonus.push({ref: 'Serve', pct: P('S2', 2)}); }
    if (isSpike(a) && nextCrit) { nextCrit = false; a.forceCrit = true; }
  });
  // S3: Awareness per {2} Morale gained during the current awakening (lost when it ends)
  k.self('akaS3', 'Set', P('S3', 1));
  k.on('awaken', () => { mg0 = sim.moraleGained || 0; });
  k.aura({stat: 'Awareness', val: () => sim.isAwakened() ? Math.floor(Math.max(0, (sim.moraleGained || 0) - mg0) / P('S3', 2)) * P('S3', 3) : 0, who: q => q === p});
  k.on('action', a => { if (a.actor === p && a.type === 'set' && a.crit) nextCrit = true; });
  const cs = k.sk('S4');
  if (k.has('R2')) { k.on('nc', () => { if (p.onCourt) sim.addMorale(P('R2', 0)); }); k.on('awaken', () => { if (cs) sim.resetCd(cs); }); }
  // R4: sets are never BAD in the engine; the buff is given before that spike
  if (k.has('R4')) k.on('action', a => {
    const t = a.extra.target; if (a.actor !== p || a.type !== 'set' || !t) return;
    sim.removeDebuff(t, null);
    k.buff(t, 'akaR4', 'PowerQuick', P('R4', 0), {max: P('R4', 1), dur: {turn: P('R4', 2)}, own: k.sim.cc.stackTimers !== false});
  });
};

// ---------------------------------------------------------------- Akinori Konoha (SSR)
K[1707] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('konoS1', 'Receive', P('S1', 1));
  for (const st of ['Receive', 'Save']) k.aura({stat: st, val: P('S1', 2), who: q => q === p, when: () => sim.isAwakened()});
  k.aura({stat: 'Block', val: P('S3', 1), who: q => q.front, when: () => p.front});
  k.aura({stat: 'PowerQuick', val: P('S3', 2), who: q => q.front, when: () => p.front});
  for (const st of ['Receive', 'Save']) k.aura({stat: st, val: P('S3', 3), who: q => q.back, when: () => p.back});
  const ja = k.sk('S4'); let nextSet = false;
  k.on('receiveEnd', e => {
    if (e.a.actor !== p || e.quality === 'BAD') return;
    if (ja && e.a.skill === ja) sim.addMorale(P('S4', 2));
    if (k.has('R2')) nextSet = true;
  });
  if (k.has('R2')) k.on('preAction', a => { if (a.type === 'set' && nextSet) { nextSet = false; k.buff(a.actor, 'konoR2s', 'Set', P('R2', 0), {dur: {touch: 1}, replace: true}); k.buff(a.actor, 'konoR2a', 'Awareness', P('R2', 1), {dur: {touch: 1}, replace: true}); } });
  // R4: a receive during the awakening gives its touch back; a BAD one takes it again
  if (k.has('R4')) {
    k.on('preAction', a => { if (a.type === 'receive' && p.onCourt && sim.awakening > 0 && !sim.permanentAwakening) { sim.awakening++; a.extra.konoR4 = true; } });
    k.on('receiveEnd', e => { if (e.a.extra.konoR4 && e.quality === 'BAD' && sim.awakening > 0) { if (sim.awakening > 1) sim.awakening--; else sim.exitAwakening(); } });
  }
};

// ---------------------------------------------------------------- Haruki Komi (SSR)
K[1711] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('komiS1', 'Receive', P('S1', 1));
  // S1: opponent Team Morale is not modelled, it is only recorded
  k.on('receiveEnd', e => { if (e.a.actor === p && e.quality !== 'BAD') sim.opp.morale = Math.max(0, (sim.opp.morale || 0) - P('S1', 2)); });
  // S2: saves are never BAD in the engine
  const te = k.sk('S2'); if (te) te.after = () => { for (const q of sim.players) k.buff(q, 'komiS2', 'Basic', P('S2', 2), {dur: {turn: P('S2', 3)}, stackless: true}); };
  k.on('preAction', a => { if (a.actor === p && a.type === 'receive' && a.opp && a.opp.sub === 'power') a.bonus.push({ref: 'Receive', pct: P('S3', 1)}); });
  const sr = k.sk('S4');
  if (k.has('R2') && sr) { sr.baseCd = P('R2', 0); sr.after = () => { for (const q of sim.players) k.buff(q, 'komiR2', 'Power', P('R2', 1), {max: P('R2', 2)}); }; }
  if (k.has('R4')) {
    let next = false;
    k.on('concede', () => { if (p.onCourt) next = true; });
    k.on('preAction', a => { if (next && a.type === 'receive' && a.actor.back) { next = false; a.bonus.push({ref: 'Receive', pct: P('R4', 0)}); } });
  }
};

// ---------------------------------------------------------------- Yuji Terushima (SSR)
K[2201] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('teruS1', 'Power', P('S1', 1));
  // S1 "Play Hard" (R4 restates the per-stack value {3} and cap {4})
  const PH = 'teruPH', ph = () => sim.stacks(p, PH), r4 = k.has('R4');
  const su = k.sk('S4');
  const addPH = () => {
    const before = ph();
    k.self(PH, 'PowerQuick', r4 ? P('R4', 3) : P('S1', 3), {max: r4 ? P('R4', 4) : P('S1', 4), add: P('S1', 2)});
    if (r4 && su && before < P('R4', 0) && ph() >= P('R4', 0)) sim.resetCd(su);
  };
  k.on('receiveEnd', e => { if (p.onCourt && e.a.actor !== p && e.quality !== 'BAD') addPH(); });
  k.on('action', a => { if (p.onCourt && a.actor !== p && (a.type === 'save' || a.type === 'set')) addPH(); });
  // S3: a failed (BAD) receive is rescued (the engine turns it into PERFECT), then {3} net crossings of cooldown
  k.aura({stat: 'Receive', val: () => Math.floor(recTagged(sim) / P('S3', 1)) * P('S3', 2), who: q => q === p});
  let guardAt = -1e9;
  k.on('receiveBad', e => { if (e.a.actor === p && !e.rescue && sim.ncTotal - guardAt >= P('S3', 3)) { guardAt = sim.ncTotal; e.rescue = true; } });
  k.on('spikeResult', e => { if (su && e.a.skill === su && e.scored) for (const q of sim.players) k.buff(q, 'teruS4', 'Receive', P('S4', 2), {dur: {nc: P('S4', 3)}, stackless: true}); });
  if (k.has('R2')) for (const st of ['Receive', 'Save']) k.aura({stat: st, val: () => Math.floor(recTagged(sim) / P('R2', 0)) * P('R2', 1), who: q => q.back, when: () => p.onCourt});
  // R4: a spike with {1} stacks uses them up front (they do not count for it) and gains {2}% of Power
  if (r4) k.on('preAction', a => { if (a.actor === p && isSpike(a) && ph() >= P('R4', 1)) { useStacks(sim, p, PH, P('R4', 1)); a.bonus.push({ref: 'Power', pct: P('R4', 2)}); } });
};

// ---------------------------------------------------------------- Shinsuke Kita (SSR)
K[2701] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('kitaS1', 'Basic', P('S1', 1));
  k.on('preAction', a => { if (a.actor === p) a.noCrit = true; });
  k.aura({stat: 'DefTech', val: () => P('S1', 2) / 100 * Math.max(0, p.sec('Reflex')), who: q => q === p});
  k.self('kitaS3', 'Receive', P('S3', 1));
  const RA = 'kitaRA';
  // R2: every non-critical receive of your players counts, also while Kita sits on the bench, and the +10 % ATK Technique
  // then still goes to the front row (the user is sure it works from the bench, 06.11.2026; neither S3 nor R2 names the
  // court; up to 4.63.9 the other players' receives only counted while he was on the court)
  k.on('action', a => {
    if (a.type !== 'receive' || a.crit || !(a.actor === p || k.has('R2'))) return;
    k.self(RA, 'Receive', P('S3', 3), {max: P('S3', 4), add: P('S3', 2)});
    if (sim.stacks(p, RA) < P('S3', 5)) return;
    useStacks(sim, p, RA, P('S3', 6));
    for (const q of sim.frontRow()) k.buff(q, 'kitaS3t', 'AtkTech', P('S3', 7), {dur: {nc: P('S3', 8)}, stackless: true});
  });
  if (k.has('R4')) {
    // "without conceding a point" = his receive is not BAD
    k.on('receiveEnd', e => { if (e.a.actor === p && e.quality !== 'BAD') sim.addMorale(P('R4', 0)); });
    k.on('ult', a => { if (p.onCourt && a.actor !== p) sim.heal(a.actor, P('R4', 1), 'Kita R4'); });
  }
};

// ---------------------------------------------------------------- Aran Ojiro (SSR)
K[2704] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  const SW = 'aranSW';
  const gain = n => { if (n > 0) k.self(SW, 'AtkTech', P('S1', 3), {max: 999, add: n}); };
  // S1: count the stamina he loses (touches, skill costs, S3)
  let used = 0; const drain0 = sim.drain.bind(sim);
  sim.drain = (q, n) => { const b = q.stamina; drain0(q, n); if (q !== p) return; used += b - q.stamina; const st = Math.floor(used / P('S1', 1)); if (st > 0) { used -= st * P('S1', 1); gain(st * P('S1', 2)); } };
  k.on('turnEnd', () => { const n = sim.stacks(p, SW); if (!n) return; sim.removeBuff(p, SW); sim.heal(p, Math.floor(n / P('S1', 4)) * P('S1', 5), 'Aran S1'); });
  // S2: opponent receivers' Receive down (no score effect)
  const ps = k.sk('S2'); if (ps) ps.after = () => sim.oppDebuff('back', 'aranS2', P('S2', 3));
  k.self('aranS3p', 'Power', P('S3', 1)); k.self('aranS3s', 'Serve', P('S3', 2));
  // S3: "consumes {3}% Stamina" read as that share of his current stamina, paid when the spike starts
  k.on('preAction', a => { if (a.actor === p && isPower(a)) { sim.drain(p, p.stamina * P('S3', 3) / 100); a.bonus.push({ref: 'Power', pct: P('S3', 4)}); } });
  if (k.has('R2')) k.on('turnStart', () => { if (p.onCourt) gain(P('R2', 0)); });
  if (k.has('R4')) {
    let n = 0;
    k.on('turnStart', () => { n = 0; });
    k.on('heal', e => { if (p.onCourt && e.n > 0 && e.src !== 'Aran R4' && n < P('R4', 0)) { n++; sim.heal(p, P('R4', 1), 'Aran R4'); } });
  }
};

// ---------------------------------------------------------------- Hitoshi Ginjima (SSR)
K[2705] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('ginS1p', 'Power', P('S1', 1)); k.self('ginS1r', 'Receive', P('S1', 2));
  k.on('preAction', a => { if (a.actor === p && a.type === 'receive' && a.opp && a.opp.sub === 'power') a.bonus.push({ref: 'Receive', pct: P('S1', 3)}); });
  k.aura({stat: 'AtkTech', val: () => Math.floor(recTagged(sim) / P('S3', 1)) * P('S3', 2), who: q => q === p});
  k.on('receiveEnd', e => {
    if (!p.onCourt || e.quality === 'BAD') return;
    if (e.a.actor !== p) k.self('ginS3', 'Power', P('S3', 3), {dur: {nc: P('S3', 4)}, stackless: true});
    if (k.has('R4')) k.self('ginR4', 'Awareness', P('R4', 0), {dur: {turn: P('R4', 1)}, stackless: true});
  });
  const bb = k.sk('S4'); if (bb) bb.before = a => { if (p.back) a.bonus.push({ref: 'Power', pct: P('S4', 2)}); };
  if (k.has('R2')) {
    k.self('ginR2', 'Receive', P('R2', 0));
    let first = true;
    k.on('preAction', a => { if (a.actor === p && a.type === 'receive' && first) { first = false; a.extra.noLoss = true; } });
  }
};

// ---------------------------------------------------------------- Rintaro Suna (SSR)
K[2710] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // [MISREAD] lowers the opponent front row's Block (no score effect); stacks are not counted, only its presence matters
  const misread = () => sim.opp.debuffs.some(d => d.key.startsWith('sunaMisread'));
  k.self('sunaS1', 'Block', P('S1', 1));
  // S1: the opponent spiker is a front-row player, so [MISREAD] on their front row counts
  k.on('preAction', a => { if (p.onCourt && a.type === 'block' && misread()) a.bonus.push({ref: 'Block', pct: P('S1', 2)}); });
  k.self('sunaS3', 'Quick', P('S3', 1));
  k.on('action', a => { if (a.actor === p && isQuick(a)) sim.oppDebuff('front', 'sunaMisread', P('S3', 4)); });
  if (k.has('R2')) k.on('skill', a => { if (a.actor === p && a.isUlt) sim.oppDebuff('front', 'sunaMisreadR2', P('R2', 2)); });
  if (k.has('R4')) k.on('score', e => { if (e.scorer === p && e.action && isSpike(e.action)) k.self('sunaR4', 'AtkTech', P('R4', 0), {max: P('R4', 1)}); });
};

// ---------------------------------------------------------------- Michinari Akagi (SSR)
K[2715] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('akagS1', ['Receive', 'Save'], P('S1', 1));
  k.on('action', a => { if (a.actor === p && (a.type === 'receive' || a.type === 'save')) sim.addMorale(P('S1', 2)); });
  const rl = k.sk('S2'); if (rl) rl.after = () => { for (const q of sim.players) k.buff(q, 'akagS2', 'DefTech', P('S2', 2), {dur: {nc: P('S2', 3)}, stackless: true}); };
  k.self('akagS3', 'Receive', P('S3', 1));
  // S3: [Pressure] lowers the opponent's Power (no score effect); an opponent spike while a [Pressure] from an earlier Power Spike lasts counts as a pressured spiker
  k.on('oppSpike', e => {
    if (!p.onCourt) return;
    if (oppHas(sim, 'akagPressure')) for (const q of sim.players) k.buff(q, 'akagS3d', 'DefTech', P('S3', 5), {dur: {nc: P('S3', 6)}, stackless: true});
    if (e.sub === 'power') sim.oppDebuff('front', 'akagPressure', P('S3', 4));
  });
  if (k.has('R2')) {
    k.self('akagR2', 'Receive', P('R2', 0));
    k.on('action', a => { if (p.onCourt && a.actor.back && !a.crit) for (const s of a.actor.skills) if (s.type === 'receive') sim.reduceCd(s, P('R2', 1)); });
  }
  if (k.has('R4')) {
    k.self('akagR4', 'DefTech', P('R4', 0));
    let next = false;
    k.on('receiveEnd', e => { if (e.a.actor === p && e.quality !== 'BAD') next = true; });
    k.on('action', a => { if (a.actor === p && a.type === 'save') next = true; });
    k.on('preAction', a => { if (next && isSpike(a)) { next = false; k.buff(a.actor, 'akagR4t', 'AtkTech', P('R4', 1), {dur: {nc: P('R4', 2)}, stackless: true}); } });
  }
};

})(typeof window !== 'undefined' ? window : globalThis);

// ---- kits_sr_a.js
/* HFH Simulator – kits for SR characters (part A: Karasuno, Aoba Johsai, Nekoma). */
(function (root) {
'use strict';
const HFH = root.HFH, K = HFH.KITS;
const isSpike = HFH.isSpike, isPower = HFH.isPower, isQuick = HFH.isQuick;
const quickOpp = a => !!(a.opp && a.opp.sub === 'quick');
const powerOpp = a => !!(a.opp && a.opp.sub === 'power');
const lowest = qs => qs.slice().sort((x, y) => x.stamina - y.stamina)[0];
const avgStamina = sim => { const c = sim.court(); return c.length ? c.reduce((s, q) => s + q.stamina, 0) / c.length : 0; };
// stamina a touch costs its actor: the drain every court player pays per touch, the actor's own cost and the skill's own cost
const touchCost = (sim, a) => sim.touchTotal(a.type, a.skill) + ((a.skill && a.skill.stamina) || 0);
// a stamina cost reduction gives back the saved part after the touch (not a recovery: no heal event)
const refund = (sim, q, n) => { const g = Math.min(n, q.maxStamina - q.stamina); if (g > 0) { q.stamina += g; if (q.onCourt) sim.drainTotal = Math.max(0, (sim.drainTotal || 0) - g); } };
// opponent stats are not simulated: an opponent debuff is only recorded (with its value) for effects that check it
const oppDeb = (sim, row, key, nc, val) => { sim.oppDebuff(row, key, nc); const d = sim.opp.debuffs.find(x => x.key === key); if (d) d.val = val; };
// removes n whole debuffs (every stack of one debuff) from q; multi-stat debuffs are stored as key:Stat
const STATKEYS = new Set([...HFH.C.STATS, ...HFH.C.SEC, ...Object.keys(HFH.C.GROUP), 'PB']);
const debuffBase = key => { const i = key.lastIndexOf(':'); return i > 0 && STATKEYS.has(key.slice(i + 1)) ? key.slice(0, i) : key; };
const cleanse = (sim, q, n) => { for (let i = 0; i < n; i++) { const b = q.buffs.find(x => x.debuff); if (!b) return; sim.removeDebuff(q, debuffBase(b.key)); } };
// "when X scores": a point from X's spike, or a block kill X took part in (the engine names the block leader as the
// scorer of a block point since 4.50; the other blockers count too)
const pointsOf = (k, p) => { let pt = false; k.on('turnStart', () => { pt = false; }); k.on('blockEnd', e => { pt = e.res === 'kill' && e.blockers.includes(p); }); return e => e.scorer === p || (pt && !!e.blockers); };

// ---------------------------------------------------------------- Koshi Sugawara (SR)
K[1102] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S1: Overhand Serve, auto-built
  // S2: the Set is auto-built; while he is on court, Power-type players' Power Spike skills gain {2}% of their Power ATK
  k.on('preAction', a => { if (p.onCourt && isPower(a) && a.isSkill && a.actor.specialty.includes('power')) a.bonus.push({ref: 'Power', pct: P('S2', 2)}); });
  // S3: while he is on court, Power Spike skills cost {1}% less stamina
  k.on('action', a => { if (p.onCourt && isPower(a) && a.isSkill) refund(sim, a.actor, touchCost(sim, a) * P('S3', 1) / 100); });
  // S4: the Set's own power is not given (100% of Set like a plain set); "his" stat read as the spiker's (Power/Quick by spike type)
  const sw = k.sk('S4');
  k.replace('S4', {name: sw.name, type: 'set', cd: sw.baseCd, ult: true, pct: () => 100, after: () => { sim.k1102next = true; }});
  k.on('preAction', a => {
    if (!isSpike(a) || !sim.k1102next) return;
    sim.k1102next = false;
    a.bonus.push({ref: a.stat, pct: P('S4', 1)});
    if (isPower(a)) a.bonus.push({ref: 'Power', pct: P('S4', 2)});
  });
  // R2: his sets gain another {0}% of Set
  if (k.has('R2')) k.on('preAction', a => { if (a.actor === p && a.type === 'set') a.bonus.push({ref: 'Set', pct: P('R2', 0)}); });
  // R4: {0} time(s) per match, while he is on court a court player below {1} stamina recovers {2}
  if (k.has('R4')) {
    let used = 0;
    const check = () => { if (!p.onCourt || used >= P('R4', 0)) return; const q = lowest(sim.court()); if (q && q.stamina < P('R4', 1)) { used++; sim.heal(q, P('R4', 2), 'Sugawara R4'); } };
    k.on('action', check); k.on('oppTouch', check);
  }
};

// ---------------------------------------------------------------- Chikara Ennoshita (SR)
K[1106] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S1: Power Spike, auto-built
  // S2: at each turn start while he is on court, {1}% chance that every court player loses {2} debuff(s) (rolled only when there is one)
  k.on('turnStart', () => { if (p.onCourt && sim.court().some(q => sim.hasDebuff(q)) && sim.chance(P('S2', 1) / 100)) for (const q of sim.court()) cleanse(sim, q, P('S2', 2)); });
  // S3: a point lost while he is on court gives the next spike {1}% of its Power/Quick ATK, +{2}% of Power ATK if it is a Power Spike skill (not stacking)
  const rising = () => { sim.k1106next = true; if (k.has('R2')) sim.k1106ps = true; };
  k.on('concede', () => { if (p.onCourt) rising(); });
  k.on('preAction', a => {
    if (isSpike(a) && sim.k1106next) { sim.k1106next = false; a.bonus.push({ref: a.stat, pct: P('S3', 1)}); if (isPower(a) && a.isSkill) a.bonus.push({ref: 'Power', pct: P('S3', 2)}); }
    if (isPower(a) && a.isSkill && sim.k1106ps) { sim.k1106ps = false; a.extra.k1106 = true; }
  });
  // R2: Rising Leader also makes the next Power Spike skill cost {0}% less stamina and cuts its cooldown by {1} net crossings
  if (k.has('R2')) {
    k.on('action', a => { if (a.extra.k1106) refund(sim, a.actor, touchCost(sim, a) * P('R2', 0) / 100); });
    k.on('skill', a => { if (a.extra.k1106) sim.reduceCd(a.skill, P('R2', 1)); });
  }
  // S4: Receive, auto-built; R4: casting it triggers Rising Leader {0} time(s)
  const fs = k.sk('S4');
  if (fs && k.has('R4')) fs.after = () => { for (let i = 0; i < P('R4', 0); i++) rising(); };
};

// ---------------------------------------------------------------- Tadashi Yamaguchi (SR)
K[1112] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  let serves = 0;
  k.on('preAction', a => {
    if (a.actor !== p || a.type !== 'serve') return;
    // S1: manual serve timing (play mode): PERFECT +{1}% of Serve, BAD -{2}%; the automatic driver serves NORMAL
    if (a.timing === 'PERFECT') a.bonus.push({ref: 'Serve', pct: P('S1', 1)});
    else if (a.timing === 'BAD') a.bonus.push({ref: 'Serve', pct: -P('S1', 2)});
    // S2: his {1}st serve of the match (R2: his first {1} serves) +{2}% of Serve and +{3}% Awareness
    if (k.has('R2') ? serves < P('R2', 1) : serves === P('S2', 1) - 1) { a.bonus.push({ref: 'Serve', pct: P('S2', 2)}); k.self('k1112s2', 'Awareness', P('S2', 3), {dur: {touch: 1}, stackless: true}); }
  });
  k.on('action', a => { if (a.actor === p && a.type === 'serve') serves++; });
  // S3
  k.self('k1112s3', 'Serve', P('S3', 1));
  // S4: Jump Float Serve, auto-built; +{2}% of Serve while your side is behind
  const df = k.sk('S4');
  if (df) df.before = a => { if (sim.points.us < sim.points.opp) a.bonus.push({ref: 'Serve', pct: P('S4', 2)}); };
  // R4 (cooldown reset and "Supporting Hand" stacks when scoring with DEFIANT FLOAT): a serve never scores in Club Contest
  // (no service aces; the engine always lets the opponent receive it), so this effect never triggers
};

// ---------------------------------------------------------------- Daichi Sawamura (Practice, SR)
K[1131] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('k1131s1', ['Save', 'Receive'], P('S1', 1));
  // S2: Power Spike, auto-built
  // S3: each touch of his costs {1} more stamina; when your side scores he recovers {2} ("that player" read as him);
  // while he is on court every receive gains {3}% of the receiver's Receive
  k.on('action', a => { if (a.actor === p) sim.drain(p, P('S3', 1)); });
  k.on('score', () => { if (p.onCourt) sim.heal(p, P('S3', 2), 'Daichi Pr S3'); });
  k.on('preAction', a => { if (p.onCourt && a.type === 'receive') a.bonus.push({ref: 'Receive', pct: P('S3', 3)}); });
  // S4: Receive, auto-built; your side's next attack skill (spike or setter dump) gains {2}% of its stat
  // R4: casting it restores {0} stamina to the court player with the lowest stamina
  const pr = k.sk('S4');
  if (pr) pr.after = () => { sim.k1131next = true; if (k.has('R4')) { const q = lowest(sim.court()); if (q) sim.heal(q, P('R4', 0), 'Daichi Pr R4'); } };
  k.on('preAction', a => { if (sim.k1131next && a.isSkill && (isSpike(a) || a.type === 'dump')) { sim.k1131next = false; a.bonus.push({ref: a.stat, pct: P('S4', 2)}); } });
  // R2: while he is on court, every skill cast costs up to {0} stamina less
  if (k.has('R2')) k.on('action', a => { if (p.onCourt && a.isSkill) refund(sim, a.actor, Math.min(P('R2', 0), touchCost(sim, a))); });
};

// ---------------------------------------------------------------- Asahi Azumane (Practice, SR)
K[1133] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  const es = k.sk('S4');
  k.self('k1133s1', 'Power', P('S1', 1));
  k.on('score', e => {
    if (e.scorer !== p || !e.action) return;
    // S2: a point with a Power Spike lowers the opponent receivers' Receive by {1}% for {2} net crossings (recorded only)
    if (isPower(e.action)) oppDeb(sim, 'back', 'k1133s2', P('S2', 2), P('S2', 1));
    // R2: a point with EXHAUST SPIKE cuts its cooldown by {0} net crossings
    if (k.has('R2') && es && e.action.skill === es) sim.reduceCd(es, P('R2', 0));
  });
  // S3: while your side leads, his Power Spikes gain {1}% of Power ATK
  k.on('preAction', a => { if (a.actor === p && isPower(a) && sim.points.us > sim.points.opp) a.bonus.push({ref: 'Power', pct: P('S3', 1)}); });
  // S4: Power Spike with {1} extra stamina, auto-built; R4: lowers a debuffed opponent receiver's Receive power by {0}% (recorded only)
  if (es && k.has('R4')) es.after = () => { if (sim.oppHasDebuff('back')) oppDeb(sim, 'back', 'k1133r4', 1, P('R4', 0)); };
};

// ---------------------------------------------------------------- Yu Nishinoya (Practice, SR libero)
K[1134] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S1: a save of his that is not BAD gives your side's next spike {1}% of the spiker's Power/Quick ATK (no duration given: next spike)
  k.on('action', a => { if (a.actor === p && a.type === 'save' && a.quality !== 'BAD') sim.k1134next = true; });
  k.on('preAction', a => { if (isSpike(a) && sim.k1134next) { sim.k1134next = false; a.bonus.push({ref: a.stat, pct: P('S1', 1)}); } });
  // S2: Save, auto-built
  // S3: +{1}% Receive; +{2} Team Morale for each receive of his that is not BAD
  k.self('k1134s3', 'Receive', P('S3', 1));
  k.on('receiveEnd', e => { if (e.a.actor === p && e.quality !== 'BAD') sim.addMorale(P('S3', 2)); });
  // S4: Receive, auto-built; +{2}% of Receive against a Quick Spike (R4: {0}% more)
  const gd = k.sk('S4');
  if (gd) gd.before = a => { if (quickOpp(a)) a.bonus.push({ref: 'Receive', pct: P('S4', 2) + (k.has('R4') ? P('R4', 0) : 0)}); };
  // R2: +{0} Team Morale when he casts a Receive skill
  if (k.has('R2')) k.on('skill', a => { if (a.actor === p && a.type === 'receive') sim.addMorale(P('R2', 0)); });
};

// ---------------------------------------------------------------- Ryunosuke Tanaka (Practice, SR)
K[1135] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('k1135s1', 'Save', P('S1', 1));
  // S2: Power Spike, auto-built; [Taunt] on the opponent receiver for {2} net crossings, Receive power -{3}% (recorded only)
  const pn = k.sk('S2');
  if (pn) pn.after = () => oppDeb(sim, 'back', 'k1135taunt', P('S2', 2), P('S2', 3));
  // S3: {1} "Progress" stack(s) after each of his receives, +{2}% Receive each (R2: Power ATK too), up to {3}
  k.on('action', a => { if (a.actor === p && a.type === 'receive') k.self('k1135prog', k.has('R2') ? ['Receive', 'Power'] : 'Receive', P('S3', 2), {max: P('S3', 3), add: P('S3', 1)}); });
  // S4: Receive, auto-built; +{2}% Reflex against a Quick Attack; R4: +{0}% Spirit
  const sr = k.sk('S4');
  if (sr) sr.before = a => { if (quickOpp(a)) k.self('k1135s4', 'Reflex', P('S4', 2), {dur: {touch: 1}, stackless: true}); if (k.has('R4')) a.critStr = (a.critStr || 0) + P('R4', 0); };
};

// ---------------------------------------------------------------- Shoyo Hinata (Practice, SR)
K[1140] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('k1140s1', 'Quick', P('S1', 1));
  const mine = pointsOf(k, p);
  k.on('score', e => {
    if (!mine(e)) return;
    // S2: his points give court players "Spike Intuition" for {1} net crossings: spikes +{2}% of their Power/Quick ATK
    for (const q of sim.court()) k.pb(q, 'k1140si', P('S2', 2), {filter: isSpike, dur: {nc: P('S2', 1)}, stackless: true});
    // R2: +{0} Team Morale for a point with a Quick Spike
    if (k.has('R2') && e.scorer === p && e.action && isQuick(e.action)) sim.addMorale(P('R2', 0));
  });
  // S3: his Quick Spikes lower the opponent blockers' blocking power by {1}% of Block (recorded only)
  k.on('action', a => { if (a.actor === p && isQuick(a)) oppDeb(sim, 'front', 'k1140s3', 1, P('S3', 1)); });
  // S4: Quick Spike, auto-built, with +{2}% Strength (R4: {0}% more)
  const sq = k.sk('S4');
  if (sq) sq.before = a => { a.critStr = (a.critStr || 0) + P('S4', 2) + (k.has('R4') ? P('R4', 0) : 0); };
};

// ---------------------------------------------------------------- Kei Tsukishima (Practice, SR)
K[1141] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S1: Quick Spike, auto-built
  // S2 / S3: +{1}% Block / Quick; +{2}% Reflex on his blocks / Awareness on his Quick Spikes
  k.self('k1141s2', 'Block', P('S2', 1)); k.self('k1141s3', 'Quick', P('S3', 1));
  k.on('preAction', a => {
    if (a.actor !== p) return;
    if (a.type === 'block') k.self('k1141s2r', 'Reflex', P('S2', 2), {dur: {touch: 1}, stackless: true});
    if (isQuick(a)) k.self('k1141s3a', 'Awareness', P('S3', 2), {dur: {touch: 1}, stackless: true});
  });
  // R2: while he is on court, front row players +{0}% Block
  if (k.has('R2')) k.aura({stat: 'Block', val: P('R2', 0), who: q => q.front, when: () => p.onCourt});
  // S4: Block, auto-built; R4: {0} time(s) per match against a Power Spike it is at least NORMAL (a miss becomes a touch)
  // and puts [Enrage] (-{1}% Power/Quick ATK, recorded only; no duration given: 2 net crossings) on the spiker
  const db = k.sk('S4');
  if (db && k.has('R4')) {
    let used = 0;
    db.before = a => { if (used >= P('R4', 0) || !powerOpp(a)) return; used++; if (sim.blockCtx) sim.blockCtx.forceNoLoss = true; oppDeb(sim, 'front', 'k1141enrage', 2, P('R4', 1)); };
  }
};

// ---------------------------------------------------------------- Issei Matsukawa (SR)
K[1202] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S1: blocking a Quick Spike +{1}% of Block (R2: every block)
  k.on('preAction', a => { if (a.actor === p && a.type === 'block' && (k.has('R2') || quickOpp(a))) a.bonus.push({ref: 'Block', pct: P('S1', 1)}); });
  // S2: Quick Spike, auto-built
  // S3: +{1}% Block; a PERFECT block (block result, as in the other PERFECT-block kits) he takes part in gives your side's next spiker +{2}% Awareness
  k.self('k1202s3', 'Block', P('S3', 1));
  k.on('blockEnd', e => { if (e.quality === 'PERFECT' && e.blockers.includes(p)) sim.k1202aw = true; });
  k.on('preAction', a => { if (isSpike(a) && sim.k1202aw) { sim.k1202aw = false; k.buff(a.actor, 'k1202s3a', 'Awareness', P('S3', 2), {dur: {touch: 1}, stackless: true}); } });
  // S4: Block, auto-built; R4: +{0}% Reflex for it
  const ub = k.sk('S4');
  if (ub && k.has('R4')) ub.before = () => k.self('k1202r4', 'Reflex', P('R4', 0), {dur: {touch: 1}, stackless: true});
};

// ---------------------------------------------------------------- Takahiro Hanamaki (SR)
K[1203] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S1: +{1}% Awareness; his critical Power Spikes lower the blockers' Block by {2}% (recorded only)
  k.self('k1203s1', 'Awareness', P('S1', 1));
  k.on('action', a => { if (a.actor === p && isPower(a) && a.crit) oppDeb(sim, 'front', 'k1203s1', 1, P('S1', 2)); });
  // S2: Power Spike, auto-built, then your side gains {2} "Attack Tempo" stack(s) (shared sim.attackTempo);
  // each stack gives court players +{3}% Awareness, up to {4}: one aura per match, none when Oikawa (School Festival) is on the team
  // and paused while Oikawa (Practice) is on court (their kits give the same Attack Tempo Awareness)
  const ps = k.sk('S2');
  if (ps) ps.after = () => { sim.attackTempo = (sim.attackTempo || 0) + P('S2', 2); };
  if (!sim.attackTempoAura && !sim.players.some(q => q.id === 5501)) {
    sim.attackTempoAura = true;
    const oiPr = sim.players.find(q => q.id === 1231);
    k.aura({stat: 'Awareness', val: () => (oiPr && oiPr.onCourt ? 0 : Math.min(P('S2', 4), sim.attackTempo || 0) * P('S2', 3)), who: q => q.onCourt});
  }
  // S3: +{1}% Receive; receiving a Quick Spike +{2}% of Receive
  k.self('k1203s3', 'Receive', P('S3', 1));
  k.on('preAction', a => { if (a.actor === p && a.type === 'receive' && quickOpp(a)) a.bonus.push({ref: 'Receive', pct: P('S3', 2)}); });
  // S4: Receive, auto-built; R4: casting it gives court players +{0}% Reflex for {1} net crossings
  const pr = k.sk('S4');
  if (pr && k.has('R4')) pr.after = () => { for (const q of sim.court()) k.buff(q, 'k1203r4', 'Reflex', P('R4', 0), {dur: {nc: P('R4', 1)}, stackless: true}); };
  // R2: {0} "Attack Tempo" stack(s) at match start (if he starts on court)
  if (k.has('R2')) k.on('matchStart', () => { if (p.onCourt) sim.attackTempo = (sim.attackTempo || 0) + P('R2', 0); });
};

// ---------------------------------------------------------------- Shigeru Yahaba (SR)
K[1206] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S1: Set and S4: Jump Serve, auto-built
  // S2 / S3: +{1}% Serve and Set / +{1}% Set; while he is on court, court players +{2}% Awareness and Reflex
  k.self('k1206s2', ['Serve', 'Set'], P('S2', 1)); k.self('k1206s3', 'Set', P('S3', 1));
  k.aura({stat: 'Awareness', val: P('S3', 2), who: q => q.onCourt, when: () => p.onCourt});
  k.aura({stat: 'Reflex', val: P('S3', 2), who: q => q.onCourt, when: () => p.onCourt});
  // R2: his {0}st serve of the match +{1}% of Serve
  if (k.has('R2')) { let serves = 0; k.on('preAction', a => { if (a.actor === p && a.type === 'serve' && serves++ === P('R2', 0) - 1) a.bonus.push({ref: 'Serve', pct: P('R2', 1)}); }); }
  // R4: while he is on court, your side's first {0} Power Spikes of the match +{1}% of the spiker's Power ATK and +{2}% Awareness
  if (k.has('R4')) {
    let n = 0;
    k.on('preAction', a => {
      if (!isPower(a) || n++ >= P('R4', 0) || !p.onCourt) return;
      a.bonus.push({ref: 'Power', pct: P('R4', 1)}); k.buff(a.actor, 'k1206r4', 'Awareness', P('R4', 2), {dur: {touch: 1}, stackless: true});
    });
  }
};

// ---------------------------------------------------------------- Yutaro Kindaichi (SR)
K[1212] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S1: his Quick Spikes lower the opponent blocker's Block by {1}%; R4: critical ones lower their blocking power by {0}% (recorded only)
  k.on('action', a => {
    if (a.actor !== p || !isQuick(a)) return;
    oppDeb(sim, 'front', 'k1212s1', 1, P('S1', 1));
    if (k.has('R4') && a.crit) oppDeb(sim, 'front', 'k1212r4', 1, P('R4', 0));
  });
  // S2: Block, auto-built
  // S3
  k.self('k1212s3a', 'Awareness', P('S3', 1)); k.self('k1212s3s', 'Strength', P('S3', 2));
  // S4: Quick Spike, auto-built; R2: after it, your side's next Spike skill gets +{0}% Strength
  const cq = k.sk('S4');
  if (cq && k.has('R2')) cq.after = () => { sim.k1212str = P('R2', 0); };
  k.on('preAction', a => { if (isSpike(a) && a.isSkill && sim.k1212str) { a.critStr = (a.critStr || 0) + sim.k1212str; sim.k1212str = 0; } });
};

// ---------------------------------------------------------------- Akira Kunimi (SR)
K[1213] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('k1213s1', 'Power', P('S1', 1));
  // S2: Receive, auto-built
  // S3: all of his stamina consumption is {1}% lower (sim.drain is wrapped for him)
  const drain0 = sim.drain.bind(sim);
  sim.drain = (q, n) => drain0(q, q === p ? n * (1 - P('S3', 1) / 100) : n);
  // S4: Power Spike, auto-built; R4: it becomes a tip attack (still simulated as a Power Spike) with +{0}% of Power ATK and +{1}% Strength
  const fm = k.sk('S4');
  if (fm && k.has('R4')) fm.before = a => { a.bonus.push({ref: 'Power', pct: P('R4', 0)}); a.critStr = (a.critStr || 0) + P('R4', 1); };
  // R2: once the turn count exceeds {0}, +{1}% Awareness when he spikes
  if (k.has('R2')) k.on('preAction', a => { if (a.actor === p && isSpike(a) && sim.rally > P('R2', 0)) k.self('k1213r2', 'Awareness', P('R2', 1), {dur: {touch: 1}, stackless: true}); });
};

// ---------------------------------------------------------------- Hajime Iwaizumi (Practice, SR)
K[1234] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('k1234s1', 'Power', P('S1', 1));
  // S2: Receive, auto-built, with +{2}% Spirit
  const cr = k.sk('S2');
  if (cr) cr.before = a => { a.critStr = (a.critStr || 0) + P('S2', 2); };
  // S3
  k.self('k1234s3', ['Awareness', 'Reflex'], P('S3', 1));
  // S4: Power Spike, auto-built; R2: +{0}% Awareness and R4: +{0}% Strength for it
  const us = k.sk('S4');
  if (us) us.before = a => { if (k.has('R2')) k.self('k1234r2', 'Awareness', P('R2', 0), {dur: {touch: 1}, stackless: true}); if (k.has('R4')) a.critStr = (a.critStr || 0) + P('R4', 0); };
};

// ---------------------------------------------------------------- Kentaro Kyotani (Practice, SR)
K[1246] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S1: Jump Serve, auto-built
  // S2: +{1}% Strength on his Power Spikes
  k.on('preAction', a => { if (a.actor === p && isPower(a)) a.critStr = (a.critStr || 0) + P('S2', 1); });
  // S3: +{1}% Power ATK; {2} "Heat Up" stack(s) after each of his Power Spikes (R4: after each of his touches), +{3}% Power ATK each, up to {4}
  k.self('k1246s3', 'Power', P('S3', 1));
  k.on('action', a => { if (a.actor === p && (k.has('R4') || isPower(a))) k.self('k1246heat', 'Power', P('S3', 3), {max: P('S3', 4), add: P('S3', 2)}); });
  // S4: Power Spike, auto-built; R2: +{0}% Awareness for it
  const ro = k.sk('S4');
  if (ro && k.has('R2')) ro.before = () => k.self('k1246r2', 'Awareness', P('R2', 0), {dur: {touch: 1}, stackless: true});
};

// ---------------------------------------------------------------- Nobuyuki Kai (SR)
K[1302] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.on('preAction', a => {
    if (a.actor !== p || a.type !== 'receive') return;
    // S1: opponent serve types are not simulated: half of the serves he receives are taken as Jump Serves (+{1}% of Receive)
    if (!(a.opp && a.opp.sub) && sim.chance(0.5)) a.bonus.push({ref: 'Receive', pct: P('S1', 1)});
    // S3: his receives +{1}% of Receive
    a.bonus.push({ref: 'Receive', pct: P('S3', 1)});
  });
  // S2: Power Spike, auto-built
  // S4: Receive, auto-built; a NORMAL result becomes PERFECT (result only, no crit power; BAD stays possible);
  // this receiveEnd handler runs first so every other one sees PERFECT
  // R2: against a Quick Spike it is always PERFECT while the spiker has < {0} stamina (opponent stamina taken as our court's average)
  const pr = k.sk('S4');
  if (pr && k.has('R2')) pr.before = a => { if (quickOpp(a) && avgStamina(sim) < P('R2', 0)) a.extra.noLoss = true; };
  if (pr) (sim.handlers.receiveEnd = sim.handlers.receiveEnd || []).unshift({owner: p, fn: e => { if (e.a.skill === pr && e.quality === 'GOOD') e.quality = e.a.quality = sim.lastReceiveQ = 'PERFECT'; }});
  // S3: +{2} Team Morale for each PERFECT receive of his
  k.on('receiveEnd', e => { if (e.a.actor === p && e.quality === 'PERFECT') sim.addMorale(P('S3', 2)); });
  // R4: while he is on court and your side is behind, back row players +{0}% Receive
  if (k.has('R4')) k.aura({stat: 'Receive', val: P('R4', 0), who: q => q.back, when: () => p.onCourt && sim.points.us < sim.points.opp});
};

// ---------------------------------------------------------------- Taketora Yamamoto (SR)
K[1304] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S1: his Power Spikes +{1}% of Power ATK
  k.on('preAction', a => { if (a.actor === p && isPower(a)) a.bonus.push({ref: 'Power', pct: P('S1', 1)}); });
  const es = k.sk('S4'), mine = pointsOf(k, p);
  k.on('score', e => {
    // S1: while he is on court +{2} Team Morale per point; S3: the teammate with the lowest stamina recovers {1}
    if (p.onCourt) { sim.addMorale(P('S1', 2)); const q = lowest(sim.court().filter(x => x !== p)); if (q) sim.heal(q, P('S3', 1), 'Yamamoto S3'); }
    if (!mine(e)) return;
    // S4: +{2} Team Morale when EXHAUST SPIKE scores
    if (es && e.scorer === p && e.action && e.action.skill === es) sim.addMorale(P('S4', 2));
    // R2: his points clear every debuff of the back row players
    if (k.has('R2')) for (const q of sim.backRow()) sim.removeDebuff(q, null);
  });
  // S2: Receive, auto-built
  // R4: EXHAUST SPIKE +{0}% of Power ATK
  if (es && k.has('R4')) es.before = a => { a.bonus.push({ref: 'Power', pct: P('R4', 0)}); };
};

})(typeof window !== 'undefined' ? window : globalThis);

// ---- kits_sr_b.js
/* HFH Simulator – kits for SR characters (part B: Nekoma, Date Kogyo, Shiratorizawa, Fukurodani, Johzenji, Inarizaki, Kitagawa Daiichi). */
(function (root) {
'use strict';
const HFH = root.HFH, K = HFH.KITS;
const isSpike = HFH.isSpike, isPower = HFH.isPower, isQuick = HFH.isQuick;
const behind = sim => sim.points.us < sim.points.opp;
const blockType = q => HFH.blockTypes(q);
// "when the other front row players are of Block-type": every other front row player (at least one) is Block-type
const othersBlockType = (sim, p) => { const o = sim.frontRow().filter(q => q !== p); return o.length > 0 && o.every(blockType); };
// bonus power equal to pct % of q's stat st, also when another player performs the action
const powerOf = (a, q, st, pct) => {
  if (a.actor === q) { a.bonus.push({ref: st, pct}); return; }
  const own = a.actor.stat(a.stat); if (own > 0) a.bonus.push({ref: a.stat, pct: pct * q.stat(st) / own});
};

// ---------------------------------------------------------------- Shohei Fukunaga (SR)
K[1306] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S1 (receive) and S4 (power spike): auto-built
  const allRec = () => { const b = sim.backRow(); return b.length > 0 && b.every(q => q.specialty.includes('receive')); };
  k.on('preAction', a => { if (a.actor === p && a.type === 'receive' && allRec()) a.bonus.push({ref: 'Receive', pct: P('S2', 1)}); });
  // S2: the back-row condition is assumed to cover the NORMAL -> PERFECT clause too; this handler runs first so every other kit sees PERFECT
  (sim.handlers.receiveEnd = sim.handlers.receiveEnd || []).unshift({owner: p, fn: e => { if (e.a.actor === p && e.quality === 'GOOD' && allRec()) e.quality = e.a.quality = sim.lastReceiveQ = 'PERFECT'; }});
  k.self('fkuS3', 'Receive', P('S3', 1));
  // R2: opponent receive power is not simulated, recorded as an opponent debuff for that receive
  if (k.has('R2')) k.on('action', a => { if (a.actor === p && isPower(a)) sim.oppDebuff('back', 'fkuR2', 2); });
  if (k.has('R4')) k.on('receiveEnd', e => { if (p.onCourt && e.quality === 'PERFECT') sim.addPB(p, 'fkuR4', P('R4', 0), {filter: isPower, ref: 'Power', dur: {turn: P('R4', 1)}, stackless: true}); });
};

// ---------------------------------------------------------------- So Inuoka (SR)
K[1307] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S1 (quick spike) and S4 (block): auto-built
  k.self('inuS2', 'Block', P('S2', 1));
  k.on('preAction', a => {
    if (!p.onCourt || !behind(sim)) return;
    if (a.type === 'block') a.bonus.push({ref: 'Block', pct: P('S3', 1)});
    if (a.type === 'receive' && a.actor.back) a.bonus.push({ref: 'Receive', pct: P('S3', 2)});
  });
  if (k.has('R2')) k.on('turnStart', () => sim.removeDebuff(p, null));
  const cb = k.sk('S4');
  if (k.has('R4') && cb) {
    // PERFECT touch = critical play, a receive turned PERFECT, or a PERFECT block result without a critical blocker
    const cut = () => sim.reduceCd(cb, P('R4', 0));
    k.on('action', a => { if (a.crit) cut(); });
    k.on('receiveEnd', e => { if (e.quality === 'PERFECT' && !e.a.crit) cut(); });
    k.on('blockEnd', e => { if (e.quality === 'PERFECT' && !e.acts.some(x => x.crit)) cut(); });
  }
};

// ---------------------------------------------------------------- Tamahiko Teshiro (SR)
K[1309] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S1 (set): auto-built
  k.self('tshS2', 'Serve', P('S2', 1));
  k.aura({stat: 'Receive', val: P('S3', 1), who: q => q.back, when: () => p.onCourt});
  const cs = k.sk('S4'); if (cs) cs.before = () => k.self('tshS4', 'Awareness', P('S4', 2), {dur: {touch: 1}, replace: true});
  if (k.has('R2')) k.on('preAction', a => { if (a.actor === p && a.type === 'serve' && behind(sim)) a.bonus.push({ref: 'Serve', pct: P('R2', 0)}); });
  if (k.has('R4')) k.on('nc', () => { if (p.onCourt) for (const q of sim.backRow()) k.buff(q, 'tshR4', 'Receive', P('R4', 0), {max: P('R4', 1), dur: {turn: P('R4', 2)}}); });
};

// ---------------------------------------------------------------- Morisuke Yaku (Practice, SR libero)
K[1333] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S4 (receive): auto-built
  k.self('ykpS1', ['Receive', 'Save'], P('S1', 1));
  k.aura({stat: 'Receive', val: P('S2', 1), who: q => q.back, when: () => p.onCourt});
  k.on('preAction', a => {
    if (a.actor !== p) return;
    if (a.type === 'receive' && a.opp && a.opp.sub === 'quick') a.bonus.push({ref: 'Receive', pct: P('S3', 1)});
    if (k.has('R2') && behind(sim)) { if (a.type === 'receive') a.bonus.push({ref: 'Receive', pct: P('R2', 0)}); if (a.type === 'save') a.bonus.push({ref: 'Save', pct: P('R2', 1)}); }
  });
  if (k.has('R4')) {
    // R4: once per turn his BAD receive that would lose the point is kept alive (the teammate's save always succeeds) instead of an opponent free ball; a lost Save is not separate (the engine decides the point before the save)
    let used = -1, keep = null;
    const restore = () => { if (keep != null) { sim.cc.pConcedeOnBad = keep; keep = null; } };
    k.on('receiveBad', e => { if (e.a.actor !== p || e.rescue || used === sim.rally) return; keep = sim.cc.pConcedeOnBad; if (sim.chance(keep)) used = sim.rally; sim.cc.pConcedeOnBad = 0; });
    k.on('preAction', restore); k.on('turnEnd', restore);
  }
};

// ---------------------------------------------------------------- Kenma Kozume (Practice, SR)
K[1335] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S4 (set): auto-built
  k.aura({stat: 'Receive', val: P('S1', 1), who: q => q.back, when: () => p.onCourt});
  k.self('kzpS3', 'Set', P('S3', 1));
  let kia = 0;
  const cap = () => (k.has('R2') && p.onCourt ? P('R2', 0) : P('S3', 4));
  // Keep It Alive stays for the match (no duration given), above the normal cap only while he is on court with R2
  k.aura({stat: 'Receive', val: () => Math.min(kia, cap()) * P('S3', 3), who: q => q.onCourt});
  k.on('receiveEnd', e => {
    if (!p.onCourt) return;
    if (k.has('R4') ? e.quality !== 'BAD' : e.quality === 'PERFECT') sim.kzpNext = P('S2', 1);
    if (e.quality === 'PERFECT') kia = Math.min(cap(), kia + P('S3', 2));
  });
  k.on('preAction', a => { if (isSpike(a) && sim.kzpNext) { a.bonus.push({ref: a.stat, pct: sim.kzpNext}); sim.kzpNext = 0; } });
};

// ---------------------------------------------------------------- Lev Haiba (Practice, SR)
K[1341] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S4 (quick spike): auto-built
  k.self('lvpS1', 'Quick', P('S1', 1));
  k.on('nc', () => { if (p.onCourt) k.self('lvpExp', 'Quick', P('S1', 4), {max: P('S1', 5), add: P('S1', 2) + (k.has('R4') ? P('R4', 0) : 0), dur: {turn: P('S1', 3)}, own: k.sim.cc.stackTimers !== false}); });
  const eb = k.sk('S2'); let growth = 0;
  if (eb) { eb.before = a => { if (growth) a.bonus.push({ref: 'Block', pct: P('S2', 3) * growth}); }; eb.after = () => { growth = Math.min(P('S2', 4), growth + P('S2', 2)); }; }
  k.aura({stat: 'Quick', val: P('S3', 1), who: q => q === p && p.front});
  // R2: Enrage only marks the opponent (duration not given: 8 net crossings as in the other Enrage kits)
  if (k.has('R2')) k.on('blockEnd', e => { if (e.res === 'kill' && e.blockers.includes(p)) sim.oppDebuff('front', 'lvpEnrage', 8); });
};

// ---------------------------------------------------------------- Yasushi Kamasaki (SR)
K[1501] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S1 is tagged Active (cd 6) but has no action and passive-like values: modelled as a permanent Quick bonus
  k.self('kmsS1', 'Quick', P('S1', 1));
  // S2 (block): auto-built
  k.on('preAction', a => {
    if (a.type !== 'block') return;
    if (p.front) a.bonus.push({ref: 'Block', pct: P('S3', 1)});
    if (k.has('R4') && p.onCourt) k.buff(a.actor, 'kmsR4', 'Reflex', P('R4', 0), {dur: {touch: 1}, replace: true});
  });
  const ss = k.sk('S4'); if (ss) ss.before = () => k.self('kmsS4', 'Awareness', P('S4', 2), {dur: {touch: 1}, replace: true});
  if (k.has('R2')) k.on('action', a => { if (p.onCourt && a.crit) sim.addMorale(P('R2', 0)); });
};

// ---------------------------------------------------------------- Kaname Moniwa (SR)
K[1502] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S1 (set): auto-built
  k.self('mnwS2', 'Set', P('S2', 1));
  k.on('preAction', a => {
    if (!p.onCourt || a.type !== 'block') return;
    k.buff(a.actor, 'mnwS2r', 'Reflex', P('S2', 2), {dur: {touch: 1}, replace: true});
    a.bonus.push({ref: 'Block', pct: P('S3', 1)});
  });
  const iw = k.sk('S4'); if (iw) iw.before = a => { if (a.opp && a.opp.sub === 'power') a.bonus.push({ref: 'Block', pct: P('S4', 2)}); };
  if (k.has('R2')) k.on('blockEnd', e => { if (p.onCourt && e.quality === 'PERFECT') sim.addMorale(P('R2', 0)); });
  if (k.has('R4')) k.aura({stat: 'Block', val: P('R4', 0), who: q => q.onCourt && blockType(q), when: () => p.onCourt});
};

// ---------------------------------------------------------------- Yutaka Obara (SR)
K[1512] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S2 (receive): auto-built
  k.on('preAction', a => {
    if (a.type !== 'block') return;
    if (p.onCourt) a.bonus.push({ref: 'Block', pct: P('S1', 1)});
    // R4: the Reflex bonus is assumed to last for that block
    if (k.has('R4') && p.front) k.buff(a.actor, 'obrR4', 'Reflex', P('R4', 0), {dur: {touch: 1}, replace: true});
  });
  k.on('blockEnd', e => { if (p.onCourt && e.quality === 'PERFECT') sim.addMorale(P('S3', 1)); });
  const bm = k.sk('S4'); if (bm) bm.before = a => { if (a.opp && a.opp.sub === 'power') a.bonus.push({ref: 'Block', pct: P('S4', 2)}); };
  if (k.has('R2')) k.on('action', a => { if (a.actor === p && a.type === 'block') sim.addMorale(P('R2', 0)); });
};

// ---------------------------------------------------------------- Takehito Sasaya (Practice, SR)
K[1533] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S2 (block) and S4 (power spike): auto-built
  k.self('ssyS1', 'Power', P('S1', 1)); k.self('ssyS1a', 'Awareness', P('S1', 2));
  k.on('preAction', a => {
    if (p.onCourt && a.type === 'block' && a.isSkill) a.bonus.push({ref: 'Block', pct: P('S3', 1)});
    if (k.has('R2') && a.actor === p) sim.removeDebuff(p, null);
  });
  if (k.has('R4')) k.aura({stat: 'Reflex', val: P('R4', 0), who: q => q.onCourt, when: () => p.onCourt});
};

// ---------------------------------------------------------------- Kenji Futakuchi (Practice, SR)
K[1536] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S2 (block): auto-built; S4 (power spike) costs its extra stamina through the auto-built skill
  k.on('preAction', a => {
    if (a.type !== 'block') return;
    if (p.front) a.bonus.push({ref: 'Block', pct: P('S1', 1)});
    if (a.actor !== p) return;
    if (!k.has('R2')) sim.drain(p, P('S3', 1));
    a.bonus.push({ref: 'Block', pct: P('S3', 2)});
    if (k.has('R4') && othersBlockType(sim, p)) a.bonus.push({ref: 'Block', pct: P('R4', 0)});
  });
  const ap = k.sk('S4'); if (ap && k.has('R2')) ap.stamina = 0;
};

// ---------------------------------------------------------------- Takanobu Aone (Practice, SR)
K[1537] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S2 (quick spike): auto-built. Opponent stamina is not simulated: the reductions are only recorded
  const oppStam = n => { sim.opp.staminaLost = (sim.opp.staminaLost || 0) + n; };
  k.self('aopS1', 'Block', P('S1', 1));
  k.on('blockEnd', e => { if (e.quality === 'PERFECT' && e.blockers.includes(p)) oppStam(P('S1', 2)); });
  k.aura({stat: 'Block', val: P('S3', 1), who: q => q === p && p.onCourt && sim.frontRow().some(x => x !== p && blockType(x))});
  const vw = k.sk('S4'); if (vw && k.has('R4')) vw.before = a => { if (a.opp && a.opp.sub === 'power') a.bonus.push({ref: 'Block', pct: P('R4', 0)}); };
  if (k.has('R2')) k.on('action', a => { if (a.actor === p && a.type === 'block') oppStam(P('R2', 0)); });
};

// ---------------------------------------------------------------- Kanji Koganegawa (Practice, SR)
K[1557] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.on('blockEnd', e => { if (e.quality === 'PERFECT' && e.blockers.includes(p)) sim.kgpNextBlock = P('S1', 1); });
  k.on('preAction', a => {
    if (a.type === 'block' && sim.kgpNextBlock) { a.bonus.push({ref: 'Block', pct: sim.kgpNextBlock}); sim.kgpNextBlock = 0; }
    if (isSpike(a) && sim.kgpNextSpike) { a.bonus.push({ref: a.stat, pct: sim.kgpNextSpike}); sim.kgpNextSpike = 0; }
    if (k.has('R4') && p.onCourt && a.type === 'block' && blockType(a.actor) && a.opp && a.opp.sub === 'power') a.bonus.push({ref: 'Block', pct: P('R4', 0)});
  });
  // S2: the Set bonus is gained when SHORT SET is cast and kept for the match (no duration given, not stacking)
  const ss = k.sk('S2');
  if (ss) { ss.before = () => k.self('kgpS2', 'Set', P('S2', 1), {stackless: true}); if (k.has('R2')) ss.after = () => { sim.kgpNextSpike = P('R2', 0); }; }
  k.aura({stat: 'Block', val: P('S3', 1), who: q => q !== p && q.front && blockType(q), when: () => p.front});
  const ab = k.sk('S4'); if (ab) ab.before = a => { if (othersBlockType(sim, p)) a.bonus.push({ref: 'Block', pct: P('S4', 2)}); };
};

// ---------------------------------------------------------------- Taichi Kawanishi (SR)
K[1612] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S2 (quick spike): auto-built
  k.self('kwnS1', 'Block', P('S1', 1));
  k.on('preAction', a => {
    if (a.actor !== p || a.type !== 'block') return;
    if (a.opp && a.opp.sub === 'quick') k.self('kwnS3', 'Reflex', P('S3', 1), {dur: {touch: 1}, replace: true});
    if (k.has('R4')) k.self('kwnR4', 'Reflex', P('R4', 0), {dur: {touch: 1}, replace: true});
  });
  const am = k.sk('S4'); if (am && k.has('R2')) sim.addCdMod(am, -P('R2', 0), 'Kawanishi R2');
};

// ---------------------------------------------------------------- Yamato Sarukui (SR)
K[1703] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S2 (receive) and S4 (power spike): auto-built
  k.self('srkS1', 'Receive', P('S1', 1));
  k.on('preAction', a => { if (a.actor === p && a.type === 'receive' && a.opp && a.opp.sub === 'power') a.bonus.push({ref: 'Receive', pct: P('S1', 2)}); });
  k.aura({stat: 'Receive', val: P('S3', 1), who: q => q === p && behind(sim)});
  k.aura({stat: 'Power', val: P('S3', 1), who: q => q === p && behind(sim)});
  if (k.has('R2')) {
    k.self('srkR2', 'Power', P('R2', 0));
    // the engine takes one awakening touch after the action: add it back beforehand
    const us = k.sk('S4'); if (us) us.before = () => { if (sim.awakening > 0 && !sim.permanentAwakening) sim.awakening++; };
  }
  if (k.has('R4')) k.on('action', a => { if (a.actor === p && isSpike(a)) for (const q of sim.players) k.buff(q, 'srkR4', 'Reflex', P('R4', 0), {dur: {nc: P('R4', 1)}, stackless: true}); });
};

// ---------------------------------------------------------------- Takeharu Futamata (SR)
K[2203] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S2 (serve) and S4 (set): auto-built
  k.self('fmtS1', 'Set', P('S1', 1));
  k.on('receiveEnd', e => {
    if (e.quality === 'BAD') return;
    if (p.onCourt) sim.fmtNextSet = true;
    if (k.has('R4')) sim.fmtCrit = true;
  });
  k.on('preAction', a => {
    if (a.type === 'set' && sim.fmtNextSet) { sim.fmtNextSet = false; powerOf(a, p, 'Set', P('S3', 1)); }
    // R4: the next setter after the receive (a dump also uses the chance up)
    if ((a.type === 'set' || a.type === 'dump') && sim.fmtCrit) { sim.fmtCrit = false; if (a.actor === p && a.type === 'set') a.forceCrit = true; }
    if (isPower(a) && sim.fmtNextPow) { a.bonus.push({ref: 'Power', pct: sim.fmtNextPow}); sim.fmtNextPow = 0; }
  });
  if (k.has('R2')) k.on('action', a => { if (a.actor === p && a.type === 'set') sim.fmtNextPow = P('R2', 0); });
};

// ---------------------------------------------------------------- Katsumichi Higashiyama (SR)
K[2204] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S2 (receive) and S4 (power spike): auto-built
  k.on('receiveEnd', e => { if (p.onCourt && e.quality !== 'BAD') for (const q of sim.frontRow()) k.buff(q, 'hgyS1', 'Power', P('S1', 1), {dur: {turn: P('S1', 2)}, stackless: true}); });
  k.on('action', a => { if (a.actor === p && isSpike(a)) for (const q of sim.backRow()) k.buff(q, 'hgyS3', ['Receive', 'Save'], P('S3', 1), {dur: {nc: P('S3', 2)}, stackless: true}); });
  if (k.has('R2')) {
    k.on('skill', a => { if (a.actor === p && isSpike(a)) sim.addMorale(P('R2', 0)); });
    k.on('spikeResult', e => { if (e.scored && e.a.actor === p && e.a.isSkill) sim.addMorale(P('R2', 1)); });
  }
  if (k.has('R4')) {
    k.on('matchStart', () => { if (p.starter) sim.hgyNoLoss = P('R4', 0); });
    k.on('preAction', a => { if (a.type === 'receive' && sim.hgyNoLoss > 0) { sim.hgyNoLoss--; a.extra.noLoss = true; } });
  }
};

// ---------------------------------------------------------------- Ren Omimi (SR)
K[2702] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S4 (block): auto-built
  k.self('ommS1', 'Block', P('S1', 1));
  k.on('action', a => {
    if (a.actor !== p || a.type !== 'block') return;
    sim.heal(p, P('S2', 1), 'Omimi S2'); k.self('ommS2', 'Block', P('S2', 2), {max: P('S2', 3)});
    if (k.has('R4')) sim.addMorale(P('R4', 0));
  });
  k.self('ommS3', 'Reflex', P('S3', 1));
  // S3: registered at match start so the cut also removes the Reflex that other kits give to blockers
  k.on('matchStart', () => k.on('preAction', a => {
    if (a.actor !== p || a.type !== 'block') return;
    const cut = p.sec('Reflex') - P('S3', 2); if (cut <= 0) return;
    k.self('ommS3r', 'Reflex', -cut, {dur: {touch: 1}, replace: true});
    k.self('ommS3d', 'DefTech', cut / P('S3', 3) * P('S3', 4), {dur: {nc: P('S3', 5)}, replace: true});
  }));
  if (k.has('R2')) k.self('ommR2', 'Reflex', P('R2', 0));
};

// ---------------------------------------------------------------- Tobio Kageyama (Kitagawa Daiichi, SR)
K[3202] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S4 (jump serve): auto-built
  k.aura({stat: 'PowerQuick', val: P('S1', 1), who: q => q.onCourt, when: () => p.onCourt});
  // S2: the extra stamina is paid by the spiker, not by Kageyama
  const gs = k.sk('S2'); if (gs) gs.stamina = 0;
  k.self('kkdS3', 'Set', P('S3', 1));
  k.on('preAction', a => {
    if (!isSpike(a)) return;
    if (gs && sim.pendingSet && sim.pendingSet.skill === gs) { if (!k.has('R4')) sim.drain(a.actor, P('S2', 2)); a.bonus.push({ref: a.stat, pct: P('S2', 3)}); }
    if (p.onCourt && isQuick(a)) a.bonus.push({ref: 'Quick', pct: P('S3', 2)});
  });
  if (k.has('R2')) k.aura({stat: 'Awareness', val: P('R2', 0), who: q => q.onCourt && q.specialty.includes('quick'), when: () => p.onCourt});
};

})(typeof window !== 'undefined' ? window : globalThis);

// ---- kits_r_a.js
/* HFH Simulator – kits for R characters (part A). */
(function (root) {
'use strict';
const HFH = root.HFH, K = HFH.KITS;
const isSpike = HFH.isSpike, isPower = HFH.isPower, isQuick = HFH.isQuick;
const behind = sim => sim.points.us < sim.points.opp;
// R skills have no tags and no cooldown in the data, so only S4 is auto-built. The "performs a ..." skills in S1-S3 are
// added with k.replace and the engine's default cooldown for actives without one (6 net crossings, as in buildSkills).
const CD = 6;

// ---------------------------------------------------------------- Hisashi Kinoshita (R)
K[1107] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r1107S1', 'Serve', P('S1', 1)); k.self('r1107S2', 'Receive', P('S2', 1));
  // S3: entering = on court at kick-off or coming on later (sub, rotation past the libero); only the {1}st entry counts
  let entries = 0, was = false;
  const enter = () => { if (p.onCourt && !was && ++entries === P('S3', 1)) sim.addMorale(P('S3', 2)); was = p.onCourt; };
  k.on('matchStart', enter); k.on('lineup', enter);
  // S4 Tension Serve: auto-built Jump Float Serve ult with {1} % Serve
};

// ---------------------------------------------------------------- Kazuhito Narita (R)
K[1108] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r1108S1', 'Serve', P('S1', 1)); k.self('r1108S2', 'Receive', P('S2', 1)); k.self('r1108S3', 'Block', P('S3', 1));
  // S4 Hearty Spike: auto-built Quick Spike ult with {1} % Quick
};

// ---------------------------------------------------------------- Chikara Ennoshita (Practice, R)
K[1136] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r1136S1', 'Power', P('S1', 1)); k.self('r1136S3', 'Receive', P('S3', 1));
  k.replace('S2', {name: 'SKILLED SPIKE', type: 'spike', sub: 'power', cd: CD, pct: () => P('S2', 1)});
  // S4 Tenacious Successor: auto-built Receive ult with {1} % Receive
};

// ---------------------------------------------------------------- Tadashi Yamaguchi (Practice, R)
K[1142] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r1142S1', 'Serve', P('S1', 1)); k.self('r1142S2', 'Receive', P('S2', 1));
  k.replace('S3', {name: 'WILL AND POWER', type: 'receive', cd: CD, pct: () => P('S3', 1)});
  // S4 Signature Serve: auto-built Jump Float Serve ult with {1} % Serve
  p.spikeSub = 'quick';
};

// ---------------------------------------------------------------- Yuki Shibayama (R libero)
K[1312] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r1312S1', 'Receive', P('S1', 1)); k.self('r1312S2', 'Save', P('S2', 1));
  k.replace('S3', {name: 'HEARTY SAVE', type: 'save', cd: CD, pct: () => P('S3', 1)});
  // S4 Hearty Receive: auto-built Receive ult with {1} % Receive
};

// ---------------------------------------------------------------- Hikaru Komaki (R)
K[1401] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r1401S1', 'Power', P('S1', 1)); k.self('r1401S3', 'Receive', P('S3', 1));
  k.replace('S2', {name: 'HEARTY SPIKE', type: 'spike', sub: 'power', cd: CD, pct: () => P('S2', 1)});
  // S4 Hearty Receive: auto-built Receive ult with {1} % Receive
};

// ---------------------------------------------------------------- Kazuma Chaya (R)
K[1403] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r1403S1', 'Quick', P('S1', 1)); k.self('r1403S3', 'Block', P('S3', 1));
  k.replace('S2', {name: 'HEARTY SPIKE', type: 'spike', sub: 'quick', cd: CD, pct: () => P('S2', 1)});
  // S4 Hearty Block: auto-built Block ult with {1} % Block
};

// ---------------------------------------------------------------- Hayato Ikejiri (R)
K[1404] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r1404S1', 'Power', P('S1', 1));
  k.replace('S2', {name: 'HEARTY RECEIVE', type: 'receive', cd: CD, pct: () => P('S2', 1)});
  k.aura({stat: 'Basic', val: P('S3', 1), who: q => q === p, when: () => behind(sim)});
  // S4 Hearty Spike: auto-built Power Spike ult with {1} % Power
};

// ---------------------------------------------------------------- Hiroki Tamagawa (R)
K[1405] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r1405S1', 'Power', P('S1', 1));
  k.replace('S2', {name: 'HEARTY RECEIVE', type: 'receive', cd: CD, pct: () => P('S2', 1)});
  k.on('matchStart', () => { if (p.onCourt) sim.addMorale(P('S3', 1)); });
  // S4 Hearty Spike: auto-built Power Spike ult with {1} % Power
};

// ---------------------------------------------------------------- Yoshiharu Haga (R)
K[1409] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r1409S1', 'Serve', P('S1', 1)); k.self('r1409S3', 'Set', P('S3', 1));
  k.replace('S2', {name: 'HEARTY SERVE', type: 'serve', cd: CD, pct: () => P('S2', 1)});
  // S4 Hearty Setting: auto-built Set ult with {1} % Set
};

// ---------------------------------------------------------------- Rikuto Shibuya (R)
K[1410] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r1410S1', 'Quick', P('S1', 1)); k.self('r1410S3', 'Block', P('S3', 1));
  k.replace('S2', {name: 'HEARTY SPIKE', type: 'spike', sub: 'quick', cd: CD, pct: () => P('S2', 1)});
  // S4 Hearty Block: auto-built Block ult with {1} % Block
};

// ---------------------------------------------------------------- Taiga Sakurai (R libero)
K[1412] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r1412S1', 'Save', P('S1', 1)); k.self('r1412S3', 'Receive', P('S3', 1));
  k.replace('S2', {name: 'HEARTY SAVE', type: 'save', cd: CD, pct: () => P('S2', 1)});
  // S4 Hearty Receive: auto-built Receive ult with {1} % Receive
};

// ---------------------------------------------------------------- Taro Onagawa (R)
K[1508] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r1508S1', 'Block', P('S1', 1)); k.self('r1508S2', 'Receive', P('S2', 1)); k.self('r1508S3', 'Serve', P('S3', 1));
  // S4 Hearty Block: auto-built Block ult with {1} % Block
};

// ---------------------------------------------------------------- Jingo Fukiage (R)
K[1511] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r1511S1', 'Block', P('S1', 1)); k.self('r1511S2', 'Quick', P('S2', 1)); k.self('r1511S3', 'Serve', P('S3', 1));
  // S4 Hearty Block: auto-built Block ult with {1} % Block
  p.spikeSub = 'quick';
};

// ---------------------------------------------------------------- Kosuke Sakunami (R libero)
K[1513] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r1513S1', 'Receive', P('S1', 1)); k.self('r1513S2', 'Save', P('S2', 1));
  k.replace('S3', {name: 'HEARTY SAVE', type: 'save', cd: CD, pct: () => P('S3', 1)});
  // S4 Hearty Receive: auto-built Receive ult with {1} % Receive
};

// ---------------------------------------------------------------- Wataru Onaga (R)
K[1712] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r1712S1', 'Block', P('S1', 1)); k.self('r1712S3', 'Quick', P('S3', 1));
  k.replace('S2', {name: 'HEARTY BLOCK', type: 'block', cd: CD, pct: () => P('S2', 1)});
  // S4 Hearty Spike: auto-built Quick Spike ult with {1} % Quick
};

// ---------------------------------------------------------------- Yoshiki Towada (R)
K[2001] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r2001S1', 'Power', P('S1', 1)); k.self('r2001S3', 'Save', P('S3', 1));
  k.replace('S2', {name: 'HEARTY RECEIVE', type: 'receive', cd: CD, pct: () => P('S2', 1)});
  // S4 Hearty Spike: auto-built Power Spike ult with {1} % Power
};

// ---------------------------------------------------------------- Noboru Akimiya (R)
K[2021] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S1/S2: the data swaps their params (7/9 % spike, +120/130 % Receive); spike uses S2's {1}, Receive buff uses S1's {1}
  k.replace('S1', {name: 'HEARTY SPIKE', type: 'spike', sub: 'power', cd: CD, pct: () => P('S2', 1)});
  k.self('r2021S2', 'Receive', P('S1', 1));
  k.aura({stat: 'Receive', val: P('S3', 1), who: () => true, when: () => p.onCourt && behind(sim)});
  // S4 Hearty Receive: auto-built Receive ult with {1} % Receive
};

})(typeof window !== 'undefined' ? window : globalThis);

// ---- kits_rn_b.js
/* HFH Simulator – kits for R and N characters (part B: Johzenji, Inarizaki, Yukigaoka, Kitagawa Daiichi). */
(function (root) {
'use strict';
const HFH = root.HFH, K = HFH.KITS;
// R/N skills have no tags and no cooldown in the data, so only S4 is auto-built (Ultimate, engine default cd 8, block
// ultimates 12 as on all higher rarities; it covers the whole S4 text). The "performs a ..." skills in S2/S3 are added with k.replace and the engine's default
// cooldown for actives without one (6 net crossings, as in buildSkills). "Quick/Power Spike stat" = Quick/Power Attack.
const CD = 6;

// ---------------------------------------------------------------- Kazuma Bobata (R)
K[2202] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r2202S1', 'Block', P('S1', 1)); k.self('r2202S3', 'Quick', P('S3', 1));
  k.replace('S2', {name: 'HEARTY SPIKE', type: 'spike', sub: 'quick', cd: CD, pct: () => P('S2', 1)});
  // S4 Hearty Block: auto-built Block ult with {1} % Block
};

// ---------------------------------------------------------------- Nobuyoshi Izaka (R)
K[2205] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r2205S1', 'Block', P('S1', 1)); k.self('r2205S3', 'Quick', P('S3', 1));
  k.replace('S2', {name: 'HEARTY BLOCK', type: 'block', cd: CD, pct: () => P('S2', 1)});
  // S4 Hearty Spike: auto-built Quick Spike ult with {1} % Quick
};

// ---------------------------------------------------------------- Rintaro Numajiri (R)
K[2207] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r2207S1', 'Serve', P('S1', 1)); k.self('r2207S3', 'Receive', P('S3', 1));
  // named Hearty Receive, but the text says a Save with the Receive stat: implemented as written
  k.replace('S2', {name: 'HEARTY RECEIVE', type: 'save', stat: 'Receive', cd: CD, pct: () => P('S2', 1)});
  // S4 Hearty Serve: auto-built Overhand Serve ult with {1} % Serve
};

// ---------------------------------------------------------------- Arata Tsuchiyu (R)
K[2211] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r2211S1', 'Save', P('S1', 1)); k.self('r2211S3', 'Receive', P('S3', 1));
  k.replace('S2', {name: 'HEARTY SAVE', type: 'save', stat: 'Receive', cd: CD, pct: () => P('S2', 1)});
  // S4 Hearty Receive: auto-built Receive ult with {1} % Receive
};

// ---------------------------------------------------------------- Yuto Kosaku (R)
K[2713] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r2713S1', 'Receive', P('S1', 1)); k.self('r2713S3', 'Serve', P('S3', 1));
  k.replace('S2', {name: 'HEARTY RECEIVE', type: 'receive', cd: CD, pct: () => P('S2', 1)});
  // S4 Hearty Serve: auto-built Serve ult with {1} % Serve
};

// ---------------------------------------------------------------- Heisuke Riseki (R)
K[2714] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r2714S1', 'Power', P('S1', 1)); k.self('r2714S3', 'Serve', P('S3', 1));
  k.replace('S2', {name: 'HEARTY SPIKE', type: 'spike', sub: 'power', cd: CD, pct: () => P('S2', 1)});
  // S4 Hearty Serve: auto-built Serve ult with {1} % Serve
};

// ---------------------------------------------------------------- Shoyo Hinata (Yukigaoka) (R)
K[3101] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r3101S1', 'Quick', P('S1', 1)); k.self('r3101S2', 'Save', P('S2', 1)); k.self('r3101S3', 'Receive', P('S3', 1));
  // S4 Thirst for Victory: auto-built Quick Spike ult with {1} % Quick
};

// ---------------------------------------------------------------- Yutaro Kindaichi (Kitagawa Daiichi) (R)
K[3205] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r3205S1', 'Quick', P('S1', 1)); k.self('r3205S2', 'Block', P('S2', 1));
  k.replace('S3', {name: 'HEARTY BLOCK', type: 'block', cd: CD, pct: () => P('S3', 1)});
  // S4 Hearty Spike: auto-built Quick Spike ult with {1} % Quick
};

// ---------------------------------------------------------------- Akira Kunimi (Kitagawa Daiichi) (R)
K[3206] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r3206S1', 'Power', P('S1', 1)); k.self('r3206S2', 'Receive', P('S2', 1));
  k.replace('S3', {name: 'HEARTY RECEIVE', type: 'receive', cd: CD, pct: () => P('S3', 1)});
  // S4 Hearty Spike: auto-built Power Spike ult with {1} % Power
};

// ---------------------------------------------------------------- Saiya Suzuki (N)
K[3102] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('n3102S1', 'Serve', P('S1', 1)); k.self('n3102S2', 'Receive', P('S2', 1)); k.self('n3102S3', 'Power', P('S3', 1));
  // S4 Hearty Receive: auto-built Receive ult with {1} % Receive
};

// ---------------------------------------------------------------- Yuki Kawashima (N)
K[3103] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('n3103S1', 'Receive', P('S1', 1)); k.self('n3103S2', 'Quick', P('S2', 1)); k.self('n3103S3', 'Block', P('S3', 1));
  // S4 Hearty Block: auto-built Block ult with {1} % Block
};

// ---------------------------------------------------------------- Tatsuya Mori (N)
K[3104] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('n3104S1', 'Power', P('S1', 1)); k.self('n3104S2', 'Receive', P('S2', 1)); k.self('n3104S3', 'Block', P('S3', 1));
  // S4 Hearty Spike: auto-built Power Spike ult with {1} % Power
};

// ---------------------------------------------------------------- Koji Sekimukai (N)
K[3105] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('n3105S1', 'Power', P('S1', 1)); k.self('n3105S3', 'Receive', P('S3', 1));
  k.replace('S2', {name: 'HEARTY SAVE', type: 'save', cd: CD, pct: () => P('S2', 1)});
  // S4 Hearty Receive: auto-built Receive ult with {1} % Receive
};

// ---------------------------------------------------------------- Yukitaka Izumi (N)
K[3106] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('n3106S1', 'Serve', P('S1', 1)); k.self('n3106S2', 'Set', P('S2', 1)); k.self('n3106S3', 'Block', P('S3', 1));
  // S4 Hearty Setting: auto-built Set ult with {1} % Set
};

// ---------------------------------------------------------------- Kaito Hashikami (N)
K[3201] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('n3201S1', 'Power', P('S1', 1)); k.self('n3201S2', 'Receive', P('S2', 1)); k.self('n3201S3', 'Serve', P('S3', 1));
  // S4 Hearty Spike: auto-built Power Spike ult with {1} % Power
};

// ---------------------------------------------------------------- Raimu Oritsume (N)
K[3203] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('n3203S1', 'Power', P('S1', 1)); k.self('n3203S2', 'Save', P('S2', 1)); k.self('n3203S3', 'Receive', P('S3', 1));
  // S4 Hearty Receive: auto-built Receive ult with {1} % Receive
};

// ---------------------------------------------------------------- Kosuke Tashiro (N)
K[3210] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('n3210S1', 'Quick', P('S1', 1)); k.self('n3210S2', 'Receive', P('S2', 1)); k.self('n3210S3', 'Block', P('S3', 1));
  // S4 Hearty Block: auto-built Block ult with {1} % Block
};

// ---------------------------------------------------------------- Keigo Toobetsu (N)
K[3212] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('n3212S1', 'Save', P('S1', 1)); k.self('n3212S2', 'Receive', P('S2', 1));
  k.replace('S3', {name: 'HEARTY SAVE', type: 'save', cd: CD, pct: () => P('S3', 1)});
  // S4 Hearty Receive: auto-built Receive ult with {1} % Receive
};

})(typeof window !== 'undefined' ? window : globalThis);

// ---- mems.js
/* HFH Simulator – memory special effects (only active when memory position = player position). */
(function (root) {
'use strict';
const HFH = root.HFH, M = HFH.MEMS;
const isSpike = HFH.isSpike, isPower = HFH.isPower, isQuick = HFH.isQuick;
const me = (k, a) => a.actor === k.p;

// ---------------- WS
M[210001] = (k, P) => { k.self('m1', 'Power', P(0)); k.on('action', a => { if (me(k, a) && isPower(a)) k.sim.oppDebuff('front', 'mWSblk', P(2)); }); };
M[211103] = (k, P) => { k.aura({stat: 'Power', val: P(1), who: q => q === k.p && q.stamina > P(0)}); k.on('preAction', a => { if (me(k, a) && isPower(a) && a.skill && (a.skill.stamina || 0) > P(2)) a.bonus.push({ref: 'Power', pct: P(3)}); }); };
M[211105] = (k, P) => { k.self('m1', 'Power', P(0)); let n = 0; k.on('preAction', a => { if (me(k, a) && isPower(a) && a.isUlt && n < P(1)) { n++; a.bonus.push({ref: 'Power', pct: P(2)}); } }); };
M[211204] = (k, P) => { k.self('m1', 'Receive', P(0)); k.on('action', a => { if (me(k, a) && isPower(a) && a.isUlt && a.crit) k.self('m2', 'Power', P(1) / 100 * k.p.stat('Receive'), {mode: 'flat', dur: {nc: P(2)}, replace: true}); }); };
M[211506] = (k, P) => { k.self('m1', 'Block', P(0)); k.on('preAction', a => { if (me(k, a) && a.isUlt) { const n = k.sim.court().filter(q => HFH.blockTypes(q)).length; a.bonus.push({ref: a.stat, pct: P(2) * n}); } }); };
M[211604] = (k, P) => { k.on('skillStart', a => { if (me(k, a)) { k.self('m1', 'Awareness', P(0), {max: P(2)}); k.self('m2', 'Reflex', P(1), {max: P(2)}); } }); };
M[211608] = (k, P) => { k.self('m1', 'Power', P(0)); k.aura({stat: 'Power', val: P(1), who: q => q === k.p && k.sim.isAwakened()}); };
M[211704] = (k, P) => { k.self('m1', 'Power', P(0)); k.on('awaken', () => k.self('m2', 'Power', P(1), {max: P(2)})); (k.sim.awakenBonusSrc = k.sim.awakenBonusSrc || []).push({p: k.p, n: P(3)}); };
M[212201] = (k, P) => { k.self('m1', 'Power', P(0)); k.self('m2', 'PowerQuick', P(2) * P(1)); };
M[212301] = (k, P) => { k.self('m1', 'Power', P(0)); k.on('action', a => { if (me(k, a) && isSpike(a) && a.extra.ignoreBlock) k.self('m2', ['AtkTech', 'DefTech'], P(1), {dur: {turn: P(2)}, stackless: true}); }); };
M[212510] = (k, P) => { k.self('m1', 'Power', P(0)); k.on('action', a => { if (me(k, a) && a.type === 'receive') { k.self('m2', 'AtkTech', P(1), {dur: {nc: P(2)}, stackless: true}); k.self('m3', 'Spirit', P(3), {max: P(4)}); } }); };
M[212605] = (k, P) => { k.self('m1', ['AtkTech', 'DefTech'], P(0)); k.on('action', a => { if (me(k, a) && a.isSkill) k.self('m2', 'Basic', P(1), {max: P(2), add: a.crit ? 2 : 1}); }); };
M[212701] = (k, P) => { k.self('m1', 'Receive', P(0)); k.on('action', a => { if (me(k, a) && a.type === 'receive' && !a.crit) k.sim.mKitaNext = P(1); }); k.on('preAction', a => { if (a.type === 'receive' && k.sim.mKitaNext && !me(k, a)) { a.bonus.push({ref: 'Receive', pct: k.sim.mKitaNext}); k.sim.mKitaNext = 0; } }); };
M[212704] = (k, P) => { k.self('m1', 'Power', P(0)); k.on('heal', e => { if (e.p === k.p && e.n >= P(1)) { k.self('m2', 'Power', P(2), {dur: {nc: P(3)}, stackless: true}); if (e.n > P(4)) k.self('m3', 'AtkTech', P(5), {dur: {nc: P(6)}, stackless: true}); } }); };
M[212705] = (k, P) => { k.self('m1', 'Receive', P(0)); k.on('action', a => { if (me(k, a) && a.type === 'receive') { k.self('m2', 'Power', P(1), {dur: {nc: P(2)}, stackless: true}); if (a.crit) k.p.st.mGinCrit = true; } }); k.on('preAction', a => { if (me(k, a) && isSpike(a) && k.p.st.mGinCrit) { a.forceCrit = true; k.p.st.mGinCrit = false; } }); };
M[215004] = (k, P) => { k.self('m1', 'Power', P(0)); k.on('preAction', a => { if (me(k, a) && isSpike(a) && k.sim.oppHasDebuff('front')) a.bonus.push({ref: 'Power', pct: P(1)}); }); };
M[215005] = (k, P) => { k.self('m1', 'Power', P(0)); k.on('action', a => { if (isPower(a) && a.crit) k.self('m2', 'Strength', P(1), {max: P(2)}); }); };
// Futakuchi AS memory: one [Offense and Defense] counter for the whole team, so two wearers give one stack each (tested in the game,
// 19.11.2026, the user: Futakuchi and Tanaka both wearing it, each spiking once with a Power Ult = 2 stacks)
M[215104] = (k, P) => { k.self('m1', 'Power', P(0)); if (!k.sim.mFutaAura) { k.sim.mFutaAura = true; k.aura({stat: 'BlockPowerQuick', val: () => P(1) * Math.min(P(2), k.sim.mFutaOD || 0), who: q => q.onCourt, bench: true}); } k.on('action', a => { if (me(k, a) && isPower(a) && a.isUlt) k.sim.mFutaOD = Math.min(P(2), (k.sim.mFutaOD || 0) + 1); }); };
M[215201] = (k, P) => { k.self('m1', 'Strength', P(0)); k.on('preAction', a => { if (me(k, a) && isSpike(a)) a.techAdd = (a.techAdd || 0) + P(1) + (k.sim.isAwakened() ? P(3) : 0); }); };
M[215206] = (k, P) => { k.self('m1', 'Receive', P(0)); k.on('preAction', a => { if (me(k, a) && a.type === 'receive' && !k.sim.isAwakened()) a.bonus.push({ref: 'Receive', pct: P(1)}); }); };
M[215304] = (k, P) => { k.self('m1', 'Receive', P(0)); };
M[215306] = (k, P) => { k.self('m1', 'Power', P(0)); k.on('action', a => { if (a.type === 'save') k.p.st.mTeruSave = true; }); k.on('preAction', a => { if (me(k, a) && isSpike(a) && k.p.st.mTeruSave) { a.bonus.push({ref: a.stat, pct: P(1)}); k.p.st.mTeruSave = false; } }); };
M[215502] = (k, P) => { k.self('m1', 'Receive', P(0)); k.on('preAction', a => { if (me(k, a) && a.type === 'receive' && a.isUlt) a.bonus.push({ref: 'Receive', pct: P(1)}); }); k.on('action', a => { if (me(k, a) && a.type === 'receive' && a.isUlt) k.self('m2', 'Power', P(2), {max: P(3)}); if (me(k, a) && isSpike(a)) k.sim.removeBuff(k.p, 'm2'); }); };
M[215504] = (k, P) => { k.self('m1', 'Power', P(0)); let n = 0; k.on('preAction', a => { if (me(k, a) && isSpike(a) && n < P(1)) { n++; k.self('m2', 'PowerQuick', P(2), {dur: {touch: 1}, stackless: true}); } }); k.on('score', e => { if (e.scorer === k.p && e.action && isSpike(e.action)) { k.sim.mGinBasic = Math.min(P(4), (k.sim.mGinBasic || 0) + 1); } }); k.aura({stat: 'Basic', val: () => P(3) * (k.sim.mGinBasic || 0), who: () => true}); };
M[215505] = (k, P) => { k.self('m1', 'AtkTech', P(0)); k.on('turnEnd', () => { if (k.sim.isAwakened()) k.self('m2', 'Strength', P(1), {max: Math.round(P(2) / P(1))}); else k.sim.removeBuff(k.p, 'm2'); }); };
M[215701] = (k, P) => { k.self('m1', 'Basic', P(0)); let last = null; k.on('skillStart', a => { if (!me(k, a)) return; const t = a.skill.ctype || a.type; if (last !== t) k.self('m2', ['AtkTech', 'DefTech'], P(1), {max: P(2)}); last = t; }); };   // the first skill counts too (4.63.162: Stats Info in the game, 14.11.2026, Iwaizumi (School Festival) after his first skill: ATK Technique 12 %, DEF Technique 11.6 %, 2 % more than before)
// ---------------- MB
M[220001] = (k, P) => { k.self('m1', 'Quick', P(0) + P(2) * 1); };
M[221110] = (k, P) => { k.self('m1', 'Awareness', P(0)); k.aura({stat: 'Awareness', val: P(2), who: q => q === k.p && (q.secBase.Awareness + P(0)) > P(1)}); };
M[221111] = (k, P) => { k.self('m1', 'Block', P(0)); k.on('preAction', a => { if (me(k, a) && a.type === 'block' && a.isUlt && k.sim.oppHasDebuff('front')) a.bonus.push({ref: 'Block', pct: P(1)}); }); };
M[221301] = (k, P) => { k.self('m1', 'Block', P(0)); let lock = 0; k.on('action', a => { if (me(k, a) && k.p.buffs.some(b => (b.stat === 'Quick' || b.stat === 'PowerQuick' || b.stat === 'BlockQuick' || b.stat === 'BlockPowerQuick') && b.src !== 'mem')) lock = Math.min(P(3), lock + P(1)); if (me(k, a) && a.type === 'block' && a.isUlt && lock >= P(4)) { lock -= P(4); k.sim.reduceCd(a.skill, P(5)); } }); k.aura({stat: 'Block', val: () => lock * P(2), who: q => q === k.p}); };
M[221311] = (k, P) => { k.aura({stat: 'Receive', val: P(0), who: q => q.back, when: () => k.p.onCourt}); };
M[221331] = (k, P) => { k.self('m1', 'Awareness', P(0)); k.on('preAction', a => { if (me(k, a) && a.type === 'block') a.techAdd = (a.techAdd || 0) + P(1) / 100 * k.p.sec('Strength'); }); };
M[221507] = (k, P) => { k.self('m1', 'DefTech', P(0)); };
M[221605] = (k, P) => { k.self('m1', 'Block', P(0)); k.on('action', a => { if (me(k, a) && a.crit) { const bu = k.p.skills.find(s => s.type === 'block' && s.isUlt()); if (bu) k.sim.reduceCd(bu, P(1)); } }); };
M[221702] = (k, P) => { k.self('m1', 'Block', P(0)); k.on('preAction', a => { if (me(k, a) && a.type === 'block' && a.opp && a.opp.crit) a.forceCrit = true; }); k.on('blockEnd', e => { if (e.blockers.includes(k.p) && e.quality !== 'BAD') k.self('m2', 'Block', P(1), {max: P(2)}); }); };
M[222606] = (k, P) => { k.self('m1', 'Block', P(0)); k.on('score', () => k.self('m2', 'Block', P(1), {max: P(2)})); };
M[222710] = (k, P) => { k.self('m1', 'Quick', P(0)); k.on('preAction', a => { if (me(k, a) && isSpike(a) && k.sim.oppHasDebuff('front')) a.bonus.push({ref: 'Quick', pct: P(1)}); }); };
M[225001] = (k, P) => { k.self('m1', 'Strength', P(0)); k.on('action', a => { if (me(k, a) && isQuick(a) && a.crit) k.self('m2', 'Strength', P(1), {max: P(2)}); }); };
M[225103] = (k, P) => { k.self('m1', 'Block', P(0)); k.on('action', a => { if (!me(k, a) || a.type !== 'block') return; if (a.isUlt) k.self('m2', ['AtkTech', 'DefTech'], P(1), {max: P(2)}); if (a.isSkill && a.crit) k.self('m3', 'Block', P(3), {dur: {turn: P(4)}, stackless: true}); }); };
// in a multi-player block, also when the equipper only jumps with the leader (his Block counts for the block since 4.36)
// DEF Technique & Block Boost: Aone BB. The multi-block bonuses do not come when the holder leads the block (rule aoneMemLead,
// 4.55): Kuroo FF with this memory led ~50 multi-blocks in the videos of 03.11.2026; no buff window showed them (other memory
// buffs are listed there), and his blocks fit 3 blockers x 1.25 counter with no room for +15 % / +12 %.
M[225203] = (k, P) => { k.self('m1', 'DefTech', P(0)); k.on('blockStart', c => { /* 4.63.163: his own +15 % Block also when he leads the block (Effect Info of Hirugami leading a triple block, 15.11.2026) */ if (c.multi >= 2 && c.blockers.includes(k.p)) k.self('m3', 'Block', P(3), {stackless: true}); if (c.blockers[0] === k.p && !k.sim.cc.aoneMemLead) return; if (c.multi >= 2 && c.blockers.includes(k.p)) { for (const q of k.sim.frontRow()) k.buff(q, 'mAoneBB', 'Block', P(1), {dur: {nc: P(2)}, stackless: true}); } }); k.on('blockEnd', () => k.sim.removeBuff(k.p, 'm3')); };
M[225301] = (k, P) => { k.self('m1', 'Quick', P(0)); k.on('action', a => { if (me(k, a) && a.crit) { k.self('m2', 'Block', P(1), {max: P(2)}); k.sim.oppDebuff(k.sim.rng() < 0.5 ? 'front' : 'back', 'mWeaken', P(5)); } }); };
M[225302] = (k, P) => { k.self('m1', 'Block', P(0)); k.on('preAction', a => { if (me(k, a) && (a.type === 'block' || a.type === 'receive') && k.sim.oppHasDebuff('any')) k.self('m2', 'DefTech', P(1), {dur: {nc: P(2)}, stackless: true}); }); };
M[225305] = (k, P) => {};
M[225601] = (k, P) => { k.self('m1', 'Awareness', P(0)); k.on('skillStart', a => { if (me(k, a) && a.isUlt) { k.self('m2', 'BlockQuick', P(1), {max: P(3), dur: {nc: P(4)}}); k.self('m3', 'DefTech', P(2), {max: P(3), dur: {nc: P(4)}}); } }); };
M[225702] = (k, P) => { k.self('m1', 'Block', P(0)); k.aura({stat: 'BlockQuick', val: P(2), who: () => true, when: () => k.p.onCourt && k.sim.court().filter(q => HFH.blockTypes(q)).length >= P(1)}); };
M[225802] = (k, P) => { k.self('m1', 'Quick', P(0)); k.on('action', a => { if (a.crit && a.type === 'set') k.self('m2', 'AtkTech', P(1), {dur: {nc: P(2)}, stackless: true}); if (a.crit && a.type === 'receive') k.self('m3', 'AtkTech', P(3), {dur: {nc: P(4)}, stackless: true}); }); };
M[225901] = (k, P) => { k.self('m1', 'Quick', P(0)); k.on('preAction', a => { if (me(k, a) && isSpike(a) && a.extra.ignoreBlock) a.critStr = (a.critStr || 0) + P(1); }); };
M[226001] = (k, P) => { k.self('m1', 'Receive', P(0)); k.aura({stat: 'Block', val: () => P(2) * k.sim.court().filter(q => q !== k.p && q.school === k.p.school).length / P(1), who: q => q === k.p}); };
M[226101] = (k, P) => { k.self('m1', 'Block', P(0)); k.on('action', a => { if (me(k, a) && isSpike(a) && k.sim.oppHasDebuff('front')) k.self('m2', 'Quick', P(1), {max: Math.round(P(2) / P(1))}); }); };
M[226102] = (k, P) => { k.self('m1', 'Serve', P(0)); k.on('preAction', a => { if (me(k, a) && a.type === 'serve') (a.critBonus = a.critBonus || []).push({ref: 'Serve', pct: P(1)}); }); };
// ---------------- S
M[230001] = (k, P) => { k.aura({stat: 'Set', val: P(0), who: q => q.onCourt, when: () => k.p.onCourt}); let used = 0; k.on('action', a => { if (me(k, a) && used < P(1) && k.p.stamina < P(2)) { used++; k.sim.heal(k.p, P(3), 'Memory'); } }); };
M[231109] = (k, P) => { k.self('m1', 'Set', P(0)); k.on('preAction', a => { if (me(k, a) && a.type === 'dump') { a.critStr = (a.critStr || 0) + Math.min(P(2), P(1) / 100 * k.p.sec('Awareness')); k.sim.nextSpikeBonus = (k.sim.nextSpikeBonus || 0) + P(3); } }); };
M[231139] = (k, P) => { k.self('m1', 'Serve', P(0)); };
M[231201] = (k, P) => { k.self('m1', 'Serve', P(0)); };
M[231231] = (k, P) => { k.self('m1', 'Set', P(0)); };
M[231305] = (k, P) => { k.self('m1', 'Set', P(0)); k.aura({stat: 'Receive', val: P(1), who: q => q.back, when: () => k.p.onCourt}); };
M[231527] = (k, P) => { k.self('m1', 'Set', P(0)); };
M[231603] = (k, P) => { k.on('preAction', a => { if (me(k, a) && a.type === 'serve') k.self('m1', 'Awareness', P(0), {dur: {touch: 1}, stackless: true}); }); };
M[231610] = (k, P) => { k.self('m1', 'Set', P(0)); k.on('action', a => { if (me(k, a) && a.type === 'set' && a.crit) k.sim.mShirabu = P(1); }); k.on('preAction', a => { if (isPower(a) && k.sim.mShirabu) { a.critStr = (a.critStr || 0) + k.sim.mShirabu; k.sim.mShirabu = 0; } }); };
M[231705] = (k, P) => { k.self('m1', 'Set', P(0)); k.on('action', a => { if (me(k, a) && a.type === 'set' && k.sim.isAwakened() && a.extra.target) { k.sim.heal(a.extra.target, P(1), 'Memory'); k.buff(a.extra.target, 'mAkaashi', 'AtkTech', P(2), {dur: {touch: 1}, stackless: true}); } }); };
M[232707] = (k, P) => { k.self('m1', 'Set', P(0)); k.on('action', a => { if (!a.crit && k.p.onCourt && a.actor !== k.p) k.self('m2', ['AtkTech', 'DefTech'], P(3), {max: P(4), dur: {turn: P(5)}}); }); };
M[235003] = (k, P) => { k.self('m1', 'Reflex', P(0)); };
M[235102] = (k, P) => { k.self('m1', 'Basic', P(0)); k.on('action', a => { if (me(k, a) && a.type === 'set' && a.extra.target) k.buff(a.extra.target, 'mSuga', 'PowerQuick', Math.min(P(3), Math.floor(k.p.stamina / P(1)) * P(2)), {dur: {nc: P(4)}, replace: true}); if (me(k, a) && a.skill && a.skill.stamina) { const low = k.sim.court().slice().sort((x, y) => x.stamina - y.stamina)[0]; if (low) k.sim.heal(low, P(5), 'Memory'); } }); };
M[235202] = (k, P) => { k.self('m1', 'Set', P(0)); k.aura({stat: 'Awareness', val: P(1), who: q => q === k.p && k.sim.isAwakened()}); };
M[235205] = (k, P) => { k.self('m1', 'Set', P(0)); k.on('preAction', a => { if (k.p.onCourt && !k.sim.isAwakened()) k.buff(a.actor, 'mShirabuBB', 'Strength', P(1), {dur: {nc: P(2)}, stackless: true}); }); };
M[235402] = (k, P) => { k.self('m1', 'Block', P(0)); k.on('blockEnd', e => { if (e.multi >= 2 && e.blockers.includes(k.p)) k.self('m2', 'Set', P(1), {max: P(2)}); }); k.on('action', a => { if (a.type === 'serve' && k.p.onCourt) for (const q of k.sim.frontRow()) k.buff(q, 'mKoga', 'DefTech', P(3), {dur: {turn: P(4)}, stackless: true}); }); };
M[235501] = (k, P) => { k.self('m1', 'Set', P(0)); k.on('turnStart', () => { if ((k.sim.attackTempo || 0) > P(1)) k.self('m2', 'Offense', P(2), {dur: {turn: P(3)}, stackless: true}); }); };
M[235602] = (k, P) => { k.self('m1', 'Set', P(0)); k.on('turnStart', () => { for (const q of k.sim.court()) { const aw = q.sec('Awareness'); if (aw <= P(1)) k.buff(q, 'mAtsu1', 'Basic', P(2), {dur: {turn: 1}, stackless: true}); if (aw <= P(3)) k.buff(q, 'mAtsu2', 'PowerQuick', P(4), {dur: {turn: 1}, stackless: true}); } }); };
M[235801] = (k, P) => { k.self('m1', 'Set', P(0)); };
M[235902] = (k, P) => { k.on('preAction', a => { if (me(k, a) && a.type === 'set') a.techAdd = (a.techAdd || 0) + P(0); }); };
// ---------------- Li
M[240001] = (k, P) => { k.self('m1', 'Basic', P(0)); k.on('receiveEnd', e => { if (e.a.actor === k.p && e.quality !== 'BAD') k.sim.nextPowerBonus = P(1); }); k.on('preAction', a => { if (isPower(a) && k.sim.nextPowerBonus) { a.bonus.push({ref: 'Power', pct: k.sim.nextPowerBonus}); k.sim.nextPowerBonus = 0; } }); };
M[241104] = (k, P) => { k.aura({stat: 'Save', val: P(0), who: q => q.back, when: () => k.p.onCourt}); };
M[241303] = (k, P) => { k.on('action', a => { if (me(k, a) && a.type === 'receive') k.self('m1', 'Receive', P(0), {max: P(1)}); }); };
M[241614] = (k, P) => { k.self('m1', 'Receive', P(0)); };
M[241711] = (k, P) => { k.self('m1', ['Receive', 'Save'], P(0)); k.on('receiveEnd', e => { if (e.a.actor === k.p && e.quality !== 'BAD') { k.sim.addMorale(P(1)); k.sim.nextPowerBonus = P(2); } }); k.on('preAction', a => { if (isPower(a) && k.sim.nextPowerBonus) { a.bonus.push({ref: 'Power', pct: k.sim.nextPowerBonus}); k.sim.nextPowerBonus = 0; } }); };
M[242513] = (k, P) => { k.self('m1', 'Receive', P(0)); k.on('action', a => { if (me(k, a) && a.type === 'receive') for (const q of k.sim.backRow()) k.buff(q, 'mKomori', 'DefTech', P(1), {max: P(2)}); if (k.p.onCourt && a.type === 'receive' && a.isSkill) { k.sim.heal(a.actor, P(3), 'Memory'); k.buff(a.actor, 'mKomori2', 'PowerQuick', P(4), {dur: {nc: P(5)}, stackless: true}); } }); };
M[242715] = (k, P) => { k.self('m1', 'Receive', P(0)); k.on('receiveEnd', e => { if (e.a.actor === k.p && e.quality !== 'BAD') for (const q of k.sim.players) k.buff(q, 'mAkagi', 'DefTech', P(1), {max: P(2), dur: {turn: P(3)}}); }); };
M[245101] = (k, P) => { k.self('m1', 'Receive', P(0)); k.on('skillStart', a => { if (me(k, a) && a.isUlt) { k.self('m2', 'Reflex', P(1), {max: P(3)}); k.self('m3', 'Spirit', P(2), {max: P(3)}); } }); };
M[245303] = (k, P) => { k.self('m1', 'Receive', P(0)); k.on('action', a => { if (me(k, a) && a.crit) k.self('m2', 'Spirit', P(1), {max: P(2)}); }); };
M[245507] = (k, P) => { k.self('m1', 'Receive', P(0)); k.on('preAction', a => { if (me(k, a) && (k.sim.morale > P(1) || k.sim.isAwakened())) a.bonus.push({ref: a.stat, pct: P(2)}); }); };
M[245903] = (k, P) => { k.self('m1', 'Receive', P(0)); k.on('action', a => { if (me(k, a)) k.self('m2', 'Spirit', P(1), {max: P(2)}); }); k.aura({stat: 'Receive', mode: 'flat', val: () => Math.min(P(4), P(3) / 100 * k.p.stat('Save')), who: q => q === k.p}); }; // whole Save stat, capped at 2000 (4.53.1; up to 4.53 the white value)
// ---------------- OP
M[250001] = (k, P) => { k.on('subIn', e => { if (e.p === k.p && e.first) k.self('m1', 'Receive', P(0), {dur: {turn: P(1)}, stackless: true}); }); k.on('matchStart', () => { if (k.p.onCourt) k.self('m1', 'Receive', P(0), {dur: {turn: P(1)}, stackless: true}); }); };
M[251101] = (k, P) => { k.self('m1', 'Receive', P(0)); let last = 0; k.on('action', () => { if (!k.p.onCourt) return; const d = (k.sim.drainTotal || 0) - last; const n = Math.floor(d / P(1)); if (n > 0) { last += n * P(1); k.sim.mGrit = Math.min(P(4), (k.sim.mGrit || 0) + n * P(2)); } }); const grit = a => { if (!a.mGritDone && isPower(a) && a.actor.specialty.includes('power') && k.sim.mGrit) { a.mGritDone = true; a.bonus.push({ref: 'Power', pct: P(3) * k.sim.mGrit}); } }; grit.memStay = true; k.on('preAction', grit); };
M[251216] = (k, P) => { k.aura({stat: 'Strength', val: P(0), who: q => q.onCourt && q.specialty.includes('power'), when: () => k.p.onCourt}); };
M[251503] = (k, P) => { k.self('m1', ['Power', 'Block'], P(0)); k.on('preAction', a => { if (me(k, a) && isPower(a) && k.sim.points.us < k.sim.points.opp) a.bonus.push({ref: 'Power', pct: P(1)}); }); };
M[251601] = (k, P) => { k.self('m1', 'Awareness', P(0)); k.aura({stat: 'Strength', val: () => Math.min(P(4), Math.max(0, k.p.sec('Awareness') - P(1)) * P(3) / P(2)), who: q => q === k.p}); };
M[251707] = (k, P) => { k.self('m1', 'Basic', P(0)); k.aura({stat: 'Reflex', val: () => P(1) / 100 * k.sim.morale + (k.sim.isAwakened() ? P(2) : 0), who: q => q === k.p}); };
M[252711] = (k, P) => { k.self('m1', 'Quick', P(0)); k.on('preAction', a => { if (me(k, a) && isSpike(a) && k.p.sec('AtkTech') > P(1)) a.bonus.push({ref: 'Quick', pct: P(2)}); }); };
M[255204] = (k, P) => { k.self('m1', 'Strength', P(0)); k.on('action', a => { if (me(k, a) && isSpike(a) && !k.sim.isAwakened()) k.self('m2', 'Power', P(1), {dur: {nc: P(2)}, stackless: true}); }); };
M[255401] = (k, P) => { k.self('m1', 'Power', P(0)); k.aura({stat: 'AtkTech', val: P(2), who: q => q === k.p && q.stamina < P(1)}); k.on('heal', e => { if (e.p === k.p && e.n > 0) k.self('m2', 'Strength', P(3), {max: P(4)}); }); };
M[255503] = (k, P) => { k.self('m1', 'Strength', P(0)); k.self('m2', 'Awareness', P(1)); k.on('action', a => { if (me(k, a) && isSpike(a)) { k.self('m3', 'Awareness', -P(2), {max: P(4)}); k.self('m4', 'Strength', P(3), {max: P(4)}); } }); };
M[255506] = (k, P) => { k.self('m1', 'Receive', P(0)); k.on('action', a => { if (me(k, a) && a.isUlt) k.self('m2', 'Power', P(1), {max: Math.round(P(2) / P(1))}); if (me(k, a) && isSpike(a) && !a.isUlt) k.sim.removeBuff(k.p, 'm2'); }); };
M[255603] = (k, P) => { k.self('m1', 'Quick', P(0)); k.on('action', a => { if (a.type === 'set') k.self('m2', 'Strength', P(1), {max: P(2), add: me(k, a) ? 1 + P(3) : 1}); }); };
M[256002] = (k, P) => { k.self('m1', 'Power', P(0)); k.aura({stat: 'Receive', val: () => P(2) * k.sim.court().filter(q => q !== k.p && q.school === k.p.school).length / P(1), who: q => q === k.p}); };

})(typeof window !== 'undefined' ? window : globalThis);

// ---- bonds.js
/* HFH Simulator – bond effects. A bond starts when all members are in the starting line-up (7 incl. libero) or later stand on the
   court together, and it works only while all of them are on the court (support.js, HFH.applyBonds). */
(function (root) {
'use strict';
const HFH = root.HFH, B = HFH.BONDS;
const isSpike = HFH.isSpike, isPower = HFH.isPower, isQuick = HFH.isQuick;
const by = (sim, id) => sim.byId[id];
const allOn = (sim, ids) => ids.every(id => by(sim, id) && by(sim, id).onCourt);
// a member of bond b by a part of his name ("YAKU"), so the code needs no ids
const mem = (sim, b, frag) => { const id = b.chars.find(i => { const c = HFH.DATA.charById[i]; return c && c.name.includes(frag); }); return id ? by(sim, id) : null; };
const statUp = (sim, q, key, stat, v) => { if (q) sim.addBuff(q, key, stat, v); };

// generic combo: setter X sets, spiker Y performs a special spike
function combo(sim, setterId, spikerId, pct, sub, extra) {
  const y = by(sim, spikerId), x = by(sim, setterId); if (!x || !y) return;
  const s = new HFH.Skill(y, Object.assign({slot: 'BOND', name: extra && extra.name || 'Kombo', type: 'spike', sub: sub || 'power', pct: () => pct, cd: (extra && extra.cd) || 12, ult: true,
    cond: () => sim.curSetter === x && x.onCourt, prio: 5}, extra || {}));
  y.skills.push(s); return s;
}
HFH.combo = combo;
function comboB(sim, b, pct, sub, extra) {
  const mem = b.chars.map(id => by(sim, id)).filter(Boolean); if (mem.length < 2) return null;
  const setter = mem.find(q => q.role === 'S') || mem[0]; const spiker = mem.find(q => q !== setter);
  return combo(sim, setter.id, spiker.id, pct, sub, extra);
}

B[1213] = (sim, P) => { // Winter Sports
  sim.aura({stat: 'Basic', val: P(1), on: q => sim.counter});
  sim.aura({stat: 'Basic', val: P(2), on: q => sim.counter && (q.id === 5701 || q.id === 5702)});
};
B[1184] = (sim, P) => { // School Festival (Iwaizumi/Oikawa/Ushijima)
  const oi = by(sim, 5501);
  // "Oikawa and all players in the [Inspired] state recover" (up to 4.56 only the player at the ball and Oikawa). Like the
  // rest of the bond it works only while all three stand on the court. From 4.57 to 4.63.156 the stamina part kept working
  // after one of them left (a showcase on the JP server, 06.11.2026). The test video "Uhsijima or Tanaka" (14.11.2026, two CC
  // matches, Ushijima or Tanaka (SSR) on position 2, subbed out after rally 1) shows it does not: in rally 1 Korai got an
  // extra "Stamina +5" and "+2" with Ushijima on the court, after the substitution the green numbers were the same in both
  // matches and Korai's stamina only fell inside a rally
  sim.on('action', a => { if (!a.actor.st.inspired) return; for (const q of sim.court()) if (q.st.inspired || q === oi) sim.heal(q, P(0), 'School Festival'); });
  // at the start of each rally: +P(2) % Strength and Spirit for everybody per [School Festival] player on the court (all
  // School Festival versions), up to P(3) %, for that rally. the test video 03.11.2026: "Strength&Spirit Stat Up – Source: Player
  // Bond – Increases Strength and Spirit by 12% – 1 Scoring Turn(s)" with the three on the court (5 stars: 3 x 4 %); up to 4.44
  // the simulator stacked it every rally up to 24 % for the whole match
  const SF = [5501, 5502, 5503, 5505, 5506, 5507];
  sim.on('turnStart', () => {
    const v = Math.min(P(3), P(2) * sim.court().filter(q => SF.includes(q.id)).length);
    for (const q of sim.players) sim.addBuff(q, 'bSF', ['Strength', 'Spirit'], v, {dur: {turn: 1}, replace: true});
  });
};
B[1185] = (sim, P) => { // Perfect Chemistry (SF)
  const s = combo(sim, 5501, 5502, P(0), 'power', {name: 'Perfect Chemistry'});
  if (s) s.after = () => { by(sim, 5502).st.inspired = true; };
};
B[1019] = (sim, P, b) => {
  const s = comboB(sim, b, P(0), 'power', {name: 'Perfect Chemistry'}); if (s) s.after = () => { sim.attackTempo = Math.min(99, (sim.attackTempo || 0) + P(1)); };
  // each stack +P(2) % Awareness for your side, up to P(3) stacks (Oikawa (School Festival)'s kit has its own; this Oikawa has none)
  if (!by(sim, 5501)) sim.aura({stat: 'Awareness', val: () => Math.min(P(3), sim.attackTempo || 0) * P(2), on: q => q.onCourt});
};
B[1197] = (sim, P) => { // Long-standing Rivals
  const oi = by(sim, 5501), us = by(sim, 5503);
  sim.aura({stat: 'Set', val: P(0), on: q => q === oi && us.st.inspired}); sim.aura({stat: 'Serve', val: P(0), on: q => q === oi && us.st.inspired});
  sim.on('action', a => { if (a.actor === us && isSpike(a) && sim.curSetter === oi && (sim.attackTempo || 0) < P(3)) sim.attackTempo = Math.min(P(3), (sim.attackTempo || 0) + P(1)); }); // up to {3} stacks from this bond
};
B[1177] = (sim, P) => { // Fireworks Festival (Tsukishima/Kuroo)
  sim.aura({stat: 'Basic', val: P(0), on: () => true});
  sim.on('turnEnd', () => { if (sim.opp.debuffs.some(d => d.key === 'bFFen')) sim.oppDebuff('front', 'bFFen2', P(4) + 1); sim.oppDebuff('front', 'bFFen', P(2) + 1); });
};
B[1182] = (sim, P) => { // Simulated Junior Training Teammate
  sim.aura({stat: 'Block', val: P(0), on: q => q.onCourt && HFH.hasBlockSkill(q)});
  const ts = by(sim, 5301); const bs = ts && ts.skills.find(s => s.slot === 'S2'); if (bs) sim.addCdMod(bs, -P(1), 'Bond');
  sim.on('action', a => { if (a.type === 'serve' && a.isSkill) sim.oppDebuff('back', 'bSJen', P(3)); });
};
B[1178] = (sim, P) => { // Sports Festival
  sim.on('action', a => { sim.drain(a.actor, P(0)); sim.addBuff(a.actor, 'bSpF', 'Basic', P(1), {dur: {nc: P(2)}, stackless: true}); if (a.type === 'block') sim.addBuff(a.actor, 'bSpFb', 'Block', P(3), {dur: {nc: P(4)}, stackless: true}); });
};
B[1183] = (sim, P) => { // New Iron Wall (Blazing Beach version)
  sim.on('blockEnd', e => { if (e.multi >= 2) for (const q of sim.frontRow()) sim.addBuff(q, 'bNIW', 'DefTech', P(1), {dur: {turn: P(2)}, stackless: true}); });
};
B[1239] = (sim, P) => { // New Iron Wall (After-School version)
  const ids = [5103, 5104, 5402]; let used = false;
  for (const id of ids) { const q = by(sim, id); if (q) sim.addPB(q, 'bNIW2', P(0), {filter: a => a.type === 'block', ref: 'Block'}); }
  sim.on('action', () => {
    if (used) return; const sk = ids.map(id => by(sim, id)).filter(Boolean).flatMap(q => q.skills.filter(s => s.type === 'block'));
    if (sk.length && sk.every(s => s.cdLeft > 0)) { used = true; for (const s of sk) sim.reduceCd(s, P(2)); }
  });
};
B[1238] = (sim, P) => { // After-School (Aone AS + Futakuchi AS)
  const ao = by(sim, 5103), fu = by(sim, 5104);
  sim.on('skillStart', a => {
    if (!a.isUlt) return;
    if (a.actor === ao) for (const q of [ao, fu]) sim.addBuff(q, 'bASd', 'Block', P(1), {max: P(2)});
    if (a.actor === fu) for (const q of [ao, fu]) sim.addBuff(q, 'bASa', ['Strength', 'Spirit'], P(4), {max: P(5)});
  });
};
B[1153] = (sim, P) => { // After-School (Nishinoya AS + Sugawara AS)
  const no = by(sim, 5101), su = by(sim, 5102);
  sim.addBuff(no, 'bAS1', 'Reflex', P(0));
  sim.aura({stat: 'Reflex', val: P(2), on: q => q === no && su.onCourt && no.stamina < P(1)});
};
B[1143] = (sim, P) => { // Junior High Friends (UR Hirugami + UR Korai)
  const ko = by(sim, 2605); if (ko) sim.addBuff(ko, 'bJHF', 'Basic', P(0));
  sim.aura({stat: 'Block', val: P(1), on: q => q.front});
};
B[1171] = (sim, P) => { // Brain and Control Tower (Kenma Sakura + Kuroo FF)
  const s = combo(sim, 5003, 5302, P(0), 'quick', {name: 'Brain & Control Tower'});
  if (s) { s.before = a => { a.forceCrit = true; }; s.after = () => { for (const q of sim.players) sim.addBuff(q, 'bBCT', 'AtkTech', P(1), {stackless: true}); }; }
};
B[1031] = (sim, P, b) => { comboB(sim, b, P(0), 'quick', {name: 'Brain & Control Tower'}); };
B[1176] = (sim, P) => { // Sun and Moon (Hinata Sakura + Tsukishima FF)
  sim.on('action', a => { if (a.type === 'set') for (const q of sim.court()) sim.addBuff(q, 'bSM', 'Awareness', P(0), {dur: {nc: P(1)}, stackless: true}); });
  const hi = by(sim, 5001), ts = by(sim, 5301), ss = hi && hi.skills.find(x => x.slot === 'S4');
  sim.on('action', a => { if (a.actor !== hi || !isSpike(a) || !a.crit) return; if (ss) sim.reduceCd(ss, P(2)); if (ts) sim.addBuff(ts, 'bSMt', 'Awareness', Math.min(P(4), P(3) / 100 * hi.sec('Awareness')), {dur: {nc: P(5)}, replace: true, stackless: true}); });
};
B[1225] = (sim, P) => { // Sakura (Yamamoto + Tanaka)
  for (const id of [5004, 5005]) { const q = by(sim, id); if (q) { sim.addBuff(q, 'bSak', 'Power', P(0), {mode: 'flat'}); sim.addBuff(q, 'bSak2', 'Receive', P(0), {mode: 'flat'}); } }
  sim.on('action', a => { if (sim.oppHasDebuff('any')) for (const id of [5004, 5005]) { const q = by(sim, id); if (q) sim.addBuff(q, 'bSak3', ['AtkTech', 'DefTech'], P(1), {max: P(2) / P(1)}); } });
};
B[1228] = (sim, P) => { // Jazz
  sim.on('turnStart', () => {
    const n = sim.court().filter(q => [5901, 5902, 5903].includes(q.id)).length;
    for (const q of sim.players) sim.addBuff(q, 'bJazz', ['Quick', 'Set'], P(1) * n, {replace: true, stackless: true});
    // "Quick Attack-tagged players plus YU NISHINOYA (Jazz) gain an additional P(2) % Set stat" (per Jazz player, like the first part)
    for (const q of sim.players) if (q.specialty.includes('quick') || q.id === 5903) sim.addBuff(q, 'bJazz2', 'Set', P(2) * n, {replace: true, stackless: true});
  });
};
B[1233] = (sim, P) => { const s = combo(sim, 5902, 5901, P(0), 'quick', {name: 'Freak Quick (Jazz)'}); if (s) { s.before = a => { a.forceCrit = true; a.extra.ignoreBlock = true; }; } };
B[1001] = (sim, P, b) => { const s = comboB(sim, b, P(0), 'quick', {name: 'Freak Quick'}); if (s) s.before = a => { sim.addBuff(a.actor, 'bFQ', 'Awareness', P(1), {dur: {touch: 1}, stackless: true}); a.extra.ignoreBlock = true; a.critStr = (a.critStr || 0) + Math.min(P(3), P(2) / 100 * a.actor.sec('Awareness')); }; };
B[1215] = (sim, P) => { // Term-End
  sim.aura({stat: 'Awareness', val: P(0), on: () => true}); sim.aura({stat: 'Reflex', val: P(0), on: () => true});
  let st = 0; sim.on('receiveEnd', e => { if (e.quality === 'PERFECT') st = Math.min(P(3), st + 1); });
  sim.on('preAction', a => { if (a.type === 'receive') a.bonus.push({ref: 'Receive', pct: P(1) * st}); if (isSpike(a)) a.bonus.push({ref: a.stat, pct: P(2) * st}); });
};
B[1216] = (sim, P) => { // Grit and Competitive: when Yamamoto gains [Gritty Spirit], Kenma (Term-End) gains {1} stack(s), each +{2} % Basic Stats, up to {3}
  const y = by(sim, 5005), ke = by(sim, 5801); if (y) sim.addBuff(y, 'bGC', 'Receive', P(0), {mode: 'flat'});
  if (y && ke) y.st.onGrit = () => sim.addBuff(ke, 'bGCke', 'Basic', P(2), {max: P(3), add: P(1)});
};
B[1210] = (sim, P) => { // Winter Break
  const at = by(sim, 5602), os = by(sim, 5603);
  sim.aura({stat: 'Strength', val: P(0), on: q => (q === at || q === os) && at.onCourt && os.onCourt && at.front !== os.front});
  sim.on('turnStart', () => { const n = sim.court().filter(q => [5601, 5602, 5603].includes(q.id)).length; for (const q of sim.players) { sim.addBuff(q, 'bWB:AtkTech', 'AtkTech', Math.min(P(7), P(5) * Math.floor(n / P(4))), {replace: true, stackless: true}); sim.addBuff(q, 'bWB:DefTech', 'DefTech', Math.min(P(7), P(6) * Math.floor(n / P(4))), {replace: true, stackless: true}); } });
  // Tendo (4.63.124, from the 4.64.0 report): at the end of each turn his Awareness drops to {1} % and he gains {2} % DEF
  // Technique (up to {3} stacks); his first ball touch of each turn is always critical
  const te = by(sim, 5601); if (!te) return;
  sim.on('turnEnd', () => {
    sim.removeBuff(te, 'bWBaw'); const aw = te.sec('Awareness');
    if (aw > P(1)) sim.addBuff(te, 'bWBaw', 'Awareness', -(aw - P(1)), {replace: true, stackless: true});
    sim.addBuff(te, 'bWBdt', 'DefTech', P(2), {max: P(3)});
  });
  let touched = -1;
  sim.on('preAction', a => { if (a.actor === te && touched !== sim.rally) { touched = sim.rally; a.forceCrit = true; } });
};
B[1204] = (sim, P) => { // Strongest Twins (Winter Break)
  const at = by(sim, 5602), os = by(sim, 5603); let sa = 0, so = 0;
  // at kick-off Osamu has {0} stack(s) of [Flexible Adaptation] (Atsumu WB S1: ATK/DEF Technique, lasting its turns)
  sim.on('matchStart', () => { if (!os || !at) return; sim.addBuff(os, 'amFA', 'AtkTech', at.P('S1', 3), {dur: {turn: at.P('S1', 5)}, max: P(0), add: P(0)}); sim.addBuff(os, 'amFA2', 'DefTech', at.P('S1', 4), {dur: {turn: at.P('S1', 5)}, max: P(0), add: P(0)}); });
  sim.on('action', a => { if (a.type === 'set') { if (a.actor === at) sa++; if (a.actor === os) so++; if (sa >= P(1) && so >= P(1)) { for (const q of sim.players) { sim.addBuff(q, 'bSHT:AtkTech', 'AtkTech', P(2), {dur: {turn: P(4)}, stackless: true}); sim.addBuff(q, 'bSHT:DefTech', 'DefTech', P(3), {dur: {turn: P(4)}, stackless: true}); } } } });
};
B[1131] = (sim, P, b) => {
  const s = comboB(sim, b, P(0), 'quick', {name: 'Twin Quick'}); if (!s) return;
  const tw = b.chars.map(id => by(sim, id)).filter(Boolean);
  s.before = a => { a.extra.ignoreBlock = true; };
  s.after = () => { for (const q of tw) sim.addBuff(q, 'bTwin', 'AtkTech', P(1), {stackless: true}); };
  sim.on('subOut', e => { if (tw.includes(e.p)) for (const q of tw) sim.removeBuff(q, 'bTwin'); });
};
B[1135] = (sim, P) => {
  const os = by(sim, 2711), at = by(sim, 2707), ki = by(sim, 2701);
  if (os) sim.addBuff(os, 'bCC', 'AtkTech', P(0)); if (ki) sim.addBuff(ki, 'bCC2', 'Basic', P(1));
  // the stacks have no other source in the simulator, so they stay at their start value
  if (at) sim.addBuff(at, 'bCCp', 'Set', Math.min(P(4), P(2)) * P(3)); if (ki) sim.addBuff(ki, 'bCCr', 'Receive', Math.min(P(7), P(5)) * P(6));
  let first = true; sim.on('preAction', a => { if (first && a.actor === os && isSpike(a)) { first = false; a.bonus.push({ref: 'Quick', pct: P(8)}); } });
};
B[1144] = (sim, P) => { // Sakura: Kenma starts with {0} stacks of [Fortified], up to {1}; each stack: Kenma +{2} % Awareness, Hinata (Sakura) +{3} % Quick ATK on a critical spike
  const ke = by(sim, 5003), hi = by(sim, 5001); if (!ke) return;
  sim.keFortMax = P(1);
  sim.on('matchStart', () => { if (ke.st.fort) ke.st.fort(P(0)); else sim.keFort = Math.min(P(1), (sim.keFort || 0) + P(0)); });
  sim.aura({stat: 'Awareness', val: () => (sim.keFort || 0) * P(2), on: q => q === ke});
  if (hi) sim.on('preAction', a => { if (a.actor === hi && isSpike(a) && sim.keFort) (a.critBonus = a.critBonus || []).push({ref: 'Quick', pct: sim.keFort * P(3) * a.pct / 100}); });
};
B[1145] = (sim, P) => { // The Freak Quick (Sakura): a Receive skill uses {0} of Kageyama's [Competitive Spirit] stacks for +{1} % Reflex;
  // Hinata (Sakura) gets +{2} % more and gives Kageyama {3} stack(s) back; Hinata's Ultimate gives Kageyama {4} stack(s)
  const hi = by(sim, 5001), kg = by(sim, 1109); if (!kg) return;
  const use = n => (kg.st.useCS ? kg.st.useCS(n) : true), add = n => { if (kg.st.addCS) kg.st.addCS(n); };
  sim.on('preAction', a => {
    if (a.type !== 'receive' || !a.isSkill || !use(P(0))) return;
    sim.addBuff(a.actor, 'bFQS', 'Reflex', P(1) + (a.actor === hi ? P(2) : 0), {dur: {touch: 1}, stackless: true, replace: true});
    if (a.actor === hi) add(P(3));
  });
  if (hi) sim.on('ult', a => { if (a.actor === hi) add(P(4)); });
};
B[1157] = (sim, P) => { // Karasuno's Prodigies: Noya's Ultimate gives Kageyama {2} [Competitive Spirit]; a PERFECT one: next spike +{3} %
  const no = by(sim, 5101), kg = by(sim, 1109); if (!no) return;
  sim.addBuff(no, 'bKP', 'Receive', P(0)); sim.addBuff(no, 'bKP2', 'Reflex', P(1));
  sim.on('ult', a => { if (a.actor === no && kg && kg.st.addCS) kg.st.addCS(P(2)); });
  sim.on('receiveEnd', e => { if (e.a && e.a.actor === no && e.a.isUlt && e.quality === 'PERFECT') sim.nextSpikeBonus = (sim.nextSpikeBonus || 0) + P(3); });
};
B[1160] = (sim, P) => {
  sim.on('turnStart', () => sim.addMorale(P(2)));
  sim.on('blockStart', c => { if (sim.isAwakened() && c.multi >= 2) for (const q of c.blockers) sim.addBuff(q, 'bBB1', 'Reflex', P(0), {dur: {nc: P(1)}, replace: true, stackless: true}); });
};
B[1163] = (sim, P) => { const ak = by(sim, 5202), bo = by(sim, 5201); if (ak) sim.addBuff(ak, 'bMA', 'Set', P(0)); sim.aura({stat: 'Power', val: P(1), on: q => q === bo && sim.isAwakened()}); sim.aura({stat: 'Set', val: P(2), on: q => q === ak && sim.isAwakened()}); };
B[1122] = (sim, P, b) => {
  const s = comboB(sim, b, P(0), 'power', {name: 'Miracle Ace'}); if (!s) return;
  s.before = a => { if (a.actor.st.exitDown) a.actor.st.exitDown(); sim.addBuff(a.actor, 'bMA2', 'Power', P(1), {dur: {touch: 1}, stackless: true}); };
  s.after = () => sim.addMorale(P(2));
};
B[1166] = (sim, P) => { const sa = by(sim, 2510), ko = by(sim, 2513); if (sa) sim.addBuff(sa, 'bTS', 'Power', P(0)); if (ko) sim.addBuff(ko, 'bTL', 'Receive', P(1)); sim.on('preAction', a => { if (a.type === 'receive') a.bonus.push({ref: 'Receive', pct: P(2)}); }); };
B[1242] = (sim, P, b) => {
  const s = comboB(sim, b, P(0), 'power', {name: 'Undisputed Ace'}); if (!s) return;
  let aw = false; s.before = a => { aw = sim.isAwakened(); if (aw) sim.addBuff(a.actor, 'bUA', 'Power', P(1), {dur: {nc: P(2)}, replace: true, stackless: true}); };
  s.after = () => { if (aw) sim.exitAwakening(); };
};
B[1104] = (sim, P, b) => { const s = comboB(sim, b, P(0), 'power', {name: 'Undisputed Ace'}); if (s) s.before = a => { a.critStr = (a.critStr || 0) + P(1); }; };
B[1241] = (sim, P) => { sim.on('turnEnd', () => sim.addMorale(Math.min(P(2), P(1) * sim.court().filter(q => [5204, 5205, 5206].includes(q.id)).length))); sim.on('awaken', () => { for (const q of sim.players) sim.addBuff(q, 'bBB2', ['AtkTech', 'DefTech'], P(3), {dur: {turn: P(4) + 1}, stackless: true}); }); };
B[1244] = (sim, P) => {
  const ki = by(sim, 5304), su = by(sim, 5305); if (ki) sim.addBuff(ki, 'bFF1', 'Receive', P(0), {mode: 'flat'}); if (su) sim.addBuff(su, 'bFF2', 'Quick', P(1), {mode: 'flat'});
  let done = false; sim.on('turnStart', () => { done = false; });
  sim.on('skillStart', a => { if (!done && a.isUlt) { done = true; sim.addDebuff(a.actor, 'kiTr', ['Awareness', 'Reflex'], -P(3), {max: P(4), add: P(2)}); } });
};
B[1250] = (sim, P) => { const ya = by(sim, 5303), te = by(sim, 5306); if (ya) sim.addBuff(ya, 'bFF3', 'Save', P(0), {mode: 'flat'}); if (te) te.skills.push(new HFH.Skill(te, {slot: 'BOND', name: 'Bond Receive', type: 'receive', pct: () => P(1), cd: P(2)})); };
B[1254] = (sim, P) => { // School Festival (Bokuto/Konoha/Komi)
  const bo = by(sim, 5505);
  // "other [School Festival] players" are all School Festival versions, the old trio too (Oikawa, Iwaizumi, Ushijima; up to
  // 4.63.3 only Konoha and Komi)
  const SF = [5501, 5502, 5503, 5506, 5507];
  sim.on('action', a => {
    if (a.actor === bo && isSpike(a) && sim.isAwakened()) for (const q of sim.players) if (SF.includes(q.id)) sim.addBuff(q, 'bSF2', 'Basic', P(0), {dur: {turn: 1}, stackless: true});
    if (SF.includes(a.actor.id) && a.isUlt && bo) { sim.heal(bo, P(2), 'Bond'); sim.addBuff(bo, 'bSF3', 'Power', P(3), {max: P(4) / P(3)}); }
  });
};
B[1259] = (sim, P) => { // Halloween (Tsukishima + Yamaguchi): in the round of UNIQUE WEAPON Tsukishima's Block +P(0) and his first block keeps the point
  const ts = by(sim, 6101), ya = by(sim, 6102), uw = ya && ya.skills.find(x => x.slot === 'S4'); if (!ts || !uw) return;
  sim.on('action', a => { if (a.skill === uw) { sim.addBuff(ts, 'bHw', 'Block', P(0), {mode: 'flat', dur: {turn: 1}, stackless: true}); ts.st.hwSafe = true; sim.oppDebuff('back', 'bHwRecv', P(2) * 2 + 1); } }); // the receiver's Basic Stats -{1} % (the opponent has no stats: a debuff marker)
  sim.on('turnEnd', () => { ts.st.hwSafe = false; });
};
B[1263] = (sim, P) => {
  const hi = by(sim, 5901), ts = by(sim, 6101);
  const eq = hi && hi.skills.find(s => s.slot === 'S4'); if (eq) sim.addCdMod(eq, -P(0), 'Bond');
  if (hi) sim.on('turnEnd', () => { if (hi.st.addYearning) hi.st.addYearning(P(1)); });
  if (ts) { sim.addBuff(ts, 'bSM2', 'Block', P(2), {mode: 'flat'}); const rib = ts.skills.find(s => s.slot === 'S4'); if (rib) sim.addCdMod(rib, -P(4), 'Bond'); const hh = ts.skills.find(s => s.slot === 'S2'); if (hh) sim.addCdMod(hh, P(3), 'Bond'); }
};
B[1251] = (sim, P) => { // School Flag (Kuroo + Daichi): the smaller of Fly and MAINTAIN is raised to P(0) / P(1) stacks
  const ku = by(sim, 6001), da = by(sim, 6002); if (!ku || !da) return;
  sim.on('turnStart', () => {
    // both are counted again at the start of every round (kits_jp2.js); the one with fewer stacks goes up to four
    const f = da.st.fly ? da.st.fly() : sim.stacks(da, 'dfFly'), m = sim.stacks(ku, 'kfMAINTAIN');
    if (m > f && f < P(0) && da.st.addFly) da.st.addFly(P(0) - f);
    else if (f > m && m < P(1) && ku.st.giveMaintain) ku.st.giveMaintain(P(1) - m);
  });
};
B[1187] = (sim, P) => { // The King and The Great King: who uses a Serve skill first wins the serve rights
  const kg = by(sim, 1109), oi = by(sim, 5501); let won = null;
  sim.on('action', a => {
    if (!won && a.type === 'serve' && a.isSkill && (a.actor === kg || a.actor === oi)) { won = a.actor; if (won === oi) kg.st.inspired = true; return; }
    // Kageyama won: Oikawa's touches give him P(1) [Competitive Spirit], Oikawa's skills P(2) more
    if (won === kg && a.actor === oi && kg.st.addCS) kg.st.addCS(P(1) + (a.isSkill ? P(2) : 0));
  });
};
B[1192] = (sim, P) => { // Lifelong Best Friends (Ushijima ScF + Tendo WB)
  const us = by(sim, 5503), te = by(sim, 5601); let left = 0;
  // Tendo's critical block: Ushijima's spikes +P(2) % of his Power ATK for P(3) rally (the debuff part needs debuffs from the
  // opponent on our players, which the simulator does not have)
  sim.on('blockEnd', e => { if (e.acts.some(a => a.actor === te && a.crit)) left = P(3); });
  sim.on('preAction', a => { if (left > 0 && a.actor === us && isSpike(a)) a.bonus.push({ref: 'Power', pct: P(2)}); });
  sim.on('turnEnd', () => { if (left > 0) left--; });
};
// simple stat bonds of older characters
const simple = {
  1010: (sim, P) => sim.on('score', () => sim.addMorale(P(0))),
  1007: (sim, P) => sim.on('preAction', a => { if (isPower(a)) sim.addBuff(a.actor, 'bKS', 'AtkTech', P(1), {dur: {touch: 1}, stackless: true}); }),
  1013: (sim, P, b) => { statUp(sim, mem(sim, b, 'TSUKISHIMA'), 'b' + b.id, 'Block', P(0)); statUp(sim, mem(sim, b, 'YAMAGUCHI'), 'b' + b.id, 'Serve', P(1)); },
  1016: (sim, P) => sim.on('preAction', a => { if ([1103, 1104].includes(a.actor.id) && a.isSkill) sim.addBuff(a.actor, 'bGD', ['AtkTech', 'DefTech'], P(0), {dur: {touch: 1}, stackless: true}); }),
  1022: (sim, P, b) => { for (const id of b.chars) statUp(sim, by(sim, id), 'b' + b.id, 'Power', P(0)); },
  1023: (sim, P, b) => { statUp(sim, mem(sim, b, 'KINDAICHI'), 'b' + b.id, 'Quick', P(0)); statUp(sim, mem(sim, b, 'KUNIMI'), 'b' + b.id, 'Power', P(1)); },
  1024: (sim, P, b) => { statUp(sim, mem(sim, b, 'MATSUKAWA'), 'b' + b.id, 'Block', P(0)); statUp(sim, mem(sim, b, 'HANAMAKI'), 'b' + b.id, 'Receive', P(1)); },
  1026: (sim, P, b) => { // double block of Aone and Futakuchi with P(0) % of Aone's Block, Enrage on the spiker
    const ao = mem(sim, b, 'AONE'), fu = mem(sim, b, 'FUTAKUCHI'); if (!ao || !fu) return;
    ao.skills.push(new HFH.Skill(ao, {slot: 'BOND', name: 'The Silent and the Snarky', type: 'block', pct: () => P(0), cd: 12, ult: true, prio: 5,
      cond: () => !!(sim.blockCtx && sim.blockCtx.blockers.includes(fu)), after: () => sim.oppDebuff('front', 'bSSen', 2)}));
  },
  1033: (sim, P, b) => { statUp(sim, mem(sim, b, 'YAKU'), 'b' + b.id, 'Receive', P(0)); statUp(sim, mem(sim, b, 'LEV'), 'b' + b.id, 'Quick', P(1)); },
  1037: (sim, P, b) => { for (const id of b.chars) statUp(sim, by(sim, id), 'b' + b.id, ['Receive', 'Power'], P(0)); },
  1039: (sim, P) => sim.aura({stat: 'Block', val: P(0), on: q => q.front}),
  1041: (sim, P, b) => { statUp(sim, mem(sim, b, 'OBARA'), 'b' + b.id, 'Block', P(0)); statUp(sim, mem(sim, b, 'SASAYA'), 'b' + b.id, 'Power', P(1)); }, 1042: (sim, P) => sim.on('skillStart', a => { if (a.type === 'block') sim.addMorale(P(0)); }), 1053: (sim, P, b) => sim.on('preAction', a => { if (b.chars.includes(a.actor.id) && isQuick(a) && a.isSkill) sim.addBuff(a.actor, 'bTC', 'Awareness', P(0), {dur: {touch: 1}, stackless: true}); }), 1054: (sim, P, b) => sim.on('preAction', a => { if (b.chars.includes(a.actor.id) && a.isSkill) sim.addBuff(a.actor, 'bGD', ['AtkTech', 'DefTech'], P(0), {dur: {touch: 1}, stackless: true}); }), 1056: (sim, P, b) => { statUp(sim, mem(sim, b, 'TSUKISHIMA'), 'b' + b.id, 'Block', P(0)); statUp(sim, mem(sim, b, 'YAMAGUCHI'), 'b' + b.id, 'Serve', P(1)); }, 1059: (sim, P, b) => { for (const id of b.chars) statUp(sim, by(sim, id), 'b' + b.id, 'Awareness', P(0)); }, 1060: (sim, P, b) => { for (const id of b.chars) statUp(sim, by(sim, id), 'b' + b.id, 'Awareness', P(0)); }, 1061: (sim, P, b) => { statUp(sim, mem(sim, b, 'KENMA'), 'b' + b.id, 'Set', P(0)); statUp(sim, mem(sim, b, 'KUROO'), 'b' + b.id, 'Block', P(1)); }, 1070: (sim, P) => sim.aura({stat: 'Receive', val: P(0), on: q => q.back}),
  1008: (sim, P) => sim.on('receiveEnd', e => { if (e.quality === 'PERFECT') sim.addMorale(P(0)); }), 1109: (sim, P, b) => { statUp(sim, mem(sim, b, 'USHIJIMA'), 'b' + b.id, 'AtkTech', P(0)); statUp(sim, mem(sim, b, 'TENDO'), 'b' + b.id, 'DefTech', P(1)); }, 1118: (sim, P) => sim.aura({stat: 'Power', val: P(0), on: () => true}), 1119: (sim, P) => sim.aura({stat: 'Block', val: P(0), on: q => q.front})
};
for (const [id, fn] of Object.entries(simple)) if (!B[id]) B[id] = fn;

})(typeof window !== 'undefined' ? window : globalThis);

// ---- cheers.js
/* Team Cheer: the cheers of the Global version with values seen in the game (stars = the level the values belong to) and helpers for the UI.
 * a = Active Stats (count towards the collection "Stat Buff" for every player),
 * d = [basic stats, Team Morale] given when the cheer is deployed ("when entering a match").
 * The engine part (HFH.applyCheer) lives in support.js.
 */
(function (root) {
'use strict';
const HFH = root.HFH = root.HFH || {};
const C = (id, name, r, stars, a, d, own) => ({id, name, r, stars, a, d, own: own !== false});
HFH.CHEERS = [
  C('kiyoko-sport', 'Kiyoko Shimizu (Sportswear)', 'gold', 6, {Power: 39, Serve: 38}, [53, 6]),
  C('yachi-uni', 'Hitoka Yachi (Uniform)', 'gold', 6, {Receive: 39, Save: 38}, [53, 6]),
  C('aoba', 'Aoba Johsai Cheer Squad', 'gold', 6, {Set: 39, Serve: 38}, [53, 6]),
  C('shira', 'Shiratorizawa Cheer Squad', 'gold', 6, {Power: 39, Block: 38}, [53, 6]),
  C('date', 'Date Kogyo Cheer Squad', 'gold', 6, {Power: 39, Block: 38}, [53, 6]),
  C('takinoue', 'Yusuke Takinoue', 'gold', 6, {Quick: 39, Set: 38}, [53, 6]),
  C('shimada', 'Makoto Shimada', 'gold', 6, {Set: 39, Save: 38}, [53, 6]),
  C('yachi-cheer', 'Hitoka Yachi (Cheerleader)', 'gold', 6, {Quick: 39, Receive: 38}, [53, 6]),
  C('saeko-cap', 'Saeko Tanaka (Cheer Captain)', 'gold', 4, {Power: 34, Receive: 34}, [47, 5]),
  C('karasuno', 'Karasuno Cheer Squad', 'gold', 4, {Quick: 34, Save: 34}, [47, 5]),
  C('inarizaki', 'Inarizaki Cheer Squad', 'gold', 4, {Set: 34, Serve: 34}, [47, 5]),
  C('fukurodani', 'Fukurodani Cheer Squad', 'gold', 4, {Quick: 34, Block: 34}, [47, 5]),
  C('yachi-winter', 'Hitoka Yachi (Winterwear)', 'gold', 4, {Quick: 34, Receive: 34}, [47, 5]),
  C('saeko-spring', 'Saeko Tanaka (Springwear)', 'gold', 4, {Power: 35, Set: 35}, [47, 5]),
  C('kiyoko-cap', 'Kiyoko Shimizu (Cheer Captain)', 'gold', 4, {Quick: 35, Receive: 35}, [47, 5]),
  C('kiyoko-uni', 'Kiyoko Shimizu (Uniform)', 'gold', 3, {Quick: 30, Serve: 30}, [42, 4.5]),
  C('yachi-sport', 'Hitoka Yachi (Sportswear)', 'gold', 2, {Receive: 26, Serve: 26}, [36, 4]),
  C('johzenji', 'Johzenji Cheer Squad', 'gold', 2, {Quick: 26, Save: 26}, [36, 4]),
  C('akiteru', 'Akiteru Tsukishima', 'purple', 6, {Block: 29, Receive: 29}, [39, 5]),
  C('amanai', 'Kanoka Amanai', 'purple', 6, {Quick: 29, Set: 29}, [39, 5]),
  C('michimiya', 'Yui Michimiya', 'purple', 6, {Power: 29, Serve: 29}, [39, 5]),
  C('tashiro', 'Hidemi Tashiro', 'purple', 6, {Quick: 29, Block: 29}, [39, 5]),
  C('uchizawa', 'Hidenori Uchizawa', 'purple', 6, {Save: 29, Receive: 29}, [39, 5]),
  C('mori', 'Yukinari Mori', 'purple', 6, {Quick: 29, Save: 29}, [39, 5]),
  C('akane', 'Akane Yamamoto', 'purple', 6, {Quick: 29, Receive: 29}, [39, 5]),
  C('alisa', 'Alisa Haiba', 'purple', 6, {Power: 29, Save: 29}, [39, 5]),
  C('nekoma', 'Nekoma Cheer Squad', 'gold', 1, {Block: 11, Receive: 10}, [15, 3], false)
];
// values per star [[active 1, active 2], [deploy basic, deploy morale]]; est = estimated, not seen in the game yet
HFH.CHEER_STARS = {
  gold: {1: [[11, 10], [15, 3]], 2: [[26, 26], [36, 4]], 3: [[30, 30], [42, 4.5]], 4: [[34, 34], [47, 5]], 5: [[37, 36], [50, 5.5]], 6: [[39, 38], [53, 6]], est: [1, 5]},
  purple: {1: [[8, 8], [11, 2.5]], 2: [[20, 20], [27, 3.5]], 3: [[23, 23], [31, 4]], 4: [[26, 26], [35, 4]], 5: [[28, 27], [37, 4.5]], 6: [[29, 29], [39, 5]], est: [1, 2, 3, 4, 5]}
};
HFH.cheerInfo = id => HFH.CHEERS.find(c => c.id === id);
// a fresh start: no cheer owned, every cheer at 1 star, nothing deployed
HFH.cheerDefault = () => ({on: true, list: HFH.CHEERS.map(c => { const t = HFH.CHEER_STARS[c.r][1], k = Object.keys(c.a), a = {}; a[k[0]] = t[0][0]; if (k[1]) a[k[1]] = t[0][1]; return {id: c.id, own: false, stars: 1, a, d: t[1].slice()}; }), slots: [null, null, null]});
// a player's state of 30.10.2026: 26 of 27 cheers owned with the stars and values above, Kiyoko Shimizu (Sportswear),
// Shiratorizawa and Date Kogyo Cheer Squad deployed, Rating Bonus 16180 (read in game)
HFH.CHEER_MINE = {slots: ['kiyoko-sport', 'shira', 'date'], rb: 16180};
HFH.cheerMine = () => ({on: true, rb: HFH.CHEER_MINE.rb, list: HFH.CHEERS.map(c => ({id: c.id, own: !!c.own, stars: c.stars, a: Object.assign({}, c.a), d: c.d.slice()})), slots: HFH.CHEER_MINE.slots.slice()});
// a stored state without any owned cheer (the old "fresh start" default, also what "Mein Stand" loaded up to 4.31)
// 4.63.93: the cheers of "Beste Teams" (the user, 10.11.2026: "alle cheers auf maximum da es ja das beste team ist"): every cheer
// collected at 6 stars, three gold ones deployed (all gold give the same at 6 stars: +53 basic stats, +6 morale)
HFH.cheerMax = () => { const st = HFH.cheerDefault(); for (const c of st.list) { c.own = true; HFH.cheerSetStars(c, 6); } st.slots = HFH.CHEER_MINE.slots.slice(); return st; };
HFH.cheerEmpty = st => !st || !Array.isArray(st.list) || !st.list.some(c => c && c.own);
HFH.cheerNormalize = function (st) {
  const def = HFH.cheerDefault();
  if (!st || !Array.isArray(st.list)) return def;
  const by = {}; for (const c of st.list) if (c && c.id) by[c.id] = c;
  def.on = st.on !== false; def.rb = +st.rb > 0 ? Math.round(+st.rb) : 0;
  for (const c of def.list) {
    const o = by[c.id]; if (!o) continue;
    c.own = !!o.own; c.stars = +o.stars || c.stars;
    for (const k of Object.keys(c.a)) if (o.a && o.a[k] != null) c.a[k] = +o.a[k] || 0;
    if (Array.isArray(o.d)) c.d = [+o.d[0] || 0, +o.d[1] || 0];
  }
  def.slots = [0, 1, 2].map(i => { const id = (st.slots || [])[i]; return id && def.list.some(c => c.id === id && c.own) ? id : null; });
  return def;
};
HFH.cheerSetStars = function (c, n) {
  const inf = HFH.cheerInfo(c.id); c.stars = n;
  const keys = Object.keys(c.a);
  if (inf && n === inf.stars) { for (const k of keys) c.a[k] = inf.a[k]; c.d = inf.d.slice(); return; }
  const t = inf && HFH.CHEER_STARS[inf.r][n]; if (!t) return;
  c.a[keys[0]] = t[0][0]; if (keys[1]) c.a[keys[1]] = t[0][1];
  c.d = [t[1][0], t[1][1]];
};
// what the engine needs: {buff: {Stat: n}, deploy: [{id, basic, morale}]}
HFH.cheerTeam = function (st) {
  if (!st || st.on === false) return null;
  const buff = {}; for (const s of HFH.C.STATS) buff[s] = 0;
  for (const c of st.list) if (c.own) for (const [k, v] of Object.entries(c.a)) buff[k] = (buff[k] || 0) + (+v || 0);
  const deploy = (st.slots || []).map(id => st.list.find(c => c.id === id && c.own)).filter(Boolean).map(c => ({id: c.id, basic: +c.d[0] || 0, morale: +c.d[1] || 0}));
  return {buff, deploy};
};
})(typeof window !== 'undefined' ? window : globalThis);
