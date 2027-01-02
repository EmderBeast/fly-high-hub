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
// one bit per stat name: BITS_OF(buff stat) = its own bit and the bits of the stats its group touches, so modsFor needs one test per buff
const BIT = new Map(), bitOf = st => { let b = BIT.get(st); if (b === undefined) { if (BIT.size > 30) throw new Error('stat bits'); BIT.set(st, b = 1 << BIT.size); } return b; };
const BITS = new Map(), bitsOf = st => { let m = BITS.get(st); if (m === undefined) { m = bitOf(st); if (GROUP[st]) for (const x of GROUP[st]) if (x !== st) m |= bitOf(x); BITS.set(st, m); } return m; };
const PB_BIT = bitOf('PB');
// one number per buff key (and per key:stat of a buff on several stats): comparing numbers instead of strings
const KID = new Map(), KIDS = new Map(); let kidN = 0;
const kidOf = k => { let i = KID.get(k); if (i === undefined) KID.set(k, i = ++kidN); return i; };
const kidOf2 = (key, st) => { let m = KIDS.get(key); if (m === undefined) KIDS.set(key, m = new Map()); let r = m.get(st); if (r === undefined) { const k = key + ':' + st; m.set(st, r = {k, i: kidOf(k)}); } return r; };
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
// CALIB 32 (29.11.2026, version 4.63.250): the clock after the Garena captures. Every rally request of a CC match carries the
//   server's start_time (PVPMatchDataS2C field 5), the client runs the 300 s countdown (room time_end 300) from it. 107 rallies of
//   11 CC matches (series1, team2b, 1, 3, 1811, 1811b): start to next start = 8.3 s + 1.24 s per ball contact (distinct hit frames
//   of both sides, least squares; Ults and skills add nothing, -0.001 s), residual sd 2.4 s; the first rally 5.5 s longer (intro).
//   The captures count two contacts the simulator did not time: the opponent's block against each attack of ours (1.52 per rally,
//   also jumps without a touch) and the failed dig when our attack scores (0.89 per rally); with them the simulator has about 15
//   contacts per rally (Garena 15.3). Old clock: 1.05 s per touch, +0.3 per skill, +0.2 per Ult, 12 +- 2 s pause, 6 s start
//   -> 28.3 s per rally and 11.3 rallies for the Korai team (Garena 27.8 s, 11.7). The end check at the end of a rally stays: the
//   last rally started between 283 and 308 s after the first in 10 of the 11 matches, which fits 300 + pause.
// CALIB 33 (30.11.2026, version 4.63.252): Oikawa after the Garena captures (7 CC matches, team2b + series1). The set after
//   his Ult in the same rally went to a setter with a ready set skill 25 of 29 times (rule setSkillFirst); the simulator gave
//   it to Oikawa without skill (3.3 sets per match at full stamina, Garena 2.0, all at stamina 0-1). The opponent's failed dig
//   on our scoring attack costs stamina like every contact (stamina.digDrain; Garena: Oikawa -1 for 14.7 of 15.0 contacts per
//   rally). The choice looks at cooldowns only (setterCdOnly): his late sets without skill came at stamina 0-1. Oikawa R2 holds
//   +2 % per [Attack Tempo] gained up to 20 % (oiR2Touch, buff 55015231, 84 of 128 Ult sets at 20 %), Koganegawa's S1 next-set
//   bonus is his own (koS1Self, 54021162 only ever on him). The net crossing of our serve counts before the serve (serveNcFirst):
//   the short ATK Technique buffs on Korai end in the serve's own frame (72 times), his serve T 1.95 (simulator 2.15, now 1.97). simcheck Korai team: Oikawa +5.3 % -> see SIMULATOR-PRUEFUNG.md.
// CALIB 34 (04.12.2026, version 4.63.274): Team Morale as in the game: +6 per own touch (skill or not), +10 for a point won, +30 for
//   a point lost (battleconstant, morale log of the video of 07.11.2026, captures). The awakening lasts 8 boosted touches: the touch
//   that fills the bar no longer uses one of them up (up to 4.63.273 an awakening from a touch boosted only 7, from a point 8).
// CALIB 37 (15.12.2026, version 4.63.305): Korai S3 Strength/Spirit alternates only when he starts on Platz 1 (rule korS3Pos1,
//   303 Global captures), not without R4 as in 4.63.302.
// CALIB 38 (17.12.2026, version 4.63.307): Komori WB S2/S3 take 1 stack of one random debuff, not of each (rule koRandomType),
//   and Sakusa WB's [Self-Discipline] counts a debuff on two stats once (rule sakSdOnce). Skill text, JP tables 167475 and a
//   CC video with both (20.0 Mio., all R1): over 10 stacks after about 140 s, over 20 after about 260 s, 27 at the end; the
//   simulator before: 66 s, 132 s, 32.5.
// CALIB 39 (17.12.2026, version 4.63.308): Aone (Blazing Beach) S3 [Lock Down] start stack every rally on the court, stacks end
//   with the rally, R2 gives a stack to all six opponents (rule aoS3Round). Garena captures 06.-09.12.2026, 63 matches with Aone on
//   the court: 52033211 once per rally, 1.77 [Resilient Block] per rally without an opponent point (sim before about 0.9, now 1.5).
// CALIB 40 (20.12.2026, version 4.63.310): the game table is the standard for numbers, a capture decides where they differ (the user
//   20.12.2026). Eight rules, each can be switched off alone: m2704Stack, m2704Tech, hoS3Nc, hjR2Table, hjS1Nc, njS1Max, saS1Nc, oiS2Nc.
// CALIB 41 (22.12.2026): Hinata (Jazz) R4 as the game table (rule hjR4Tab).
// CALIB 42 (22.12.2026, version 4.63.311): Iwaizumi (School Festival) S4: the S3 penalty, Reflex and Spirit count for the receive that
//   casts them (rule iwS4Now). Game table skill 55024111 and 104 of 104 ult receives of 10 captured CC matches.
// CALIB 43 (22.12.2026, version 4.63.312): who plays the ball at block and receive on auto, as the game's order (game code
//   FilterReleasableSkills / GetAutoReleaseSkill, CC captures with auto on: attack 142 of 142, receive 138 of 138, block 175 of 175):
//   a real Ult for the action, then any other ready skill for it, then the highest current value, no coin flips. Three rules, each
//   can be switched alone: pickSkillFirst on, blockUltRand off, blockLeadNear 0. The attack already worked like this.
// CALIB 44 (22.12.2026, version 4.63.313): two rules from the replay of 48 captured CC matches. ukaiAllUlts: Coach Ukai's -2 reaches
//   every Ult of his target, with Korai (Winter Sports) R4 also the Versatile contacts. shS4Now: Shirabu (Blazing Beach) S4 in an
//   awakening, the S3 buffs count for the set that casts them.
// CALIB 45 (22.12.2026, version 4.63.314): from the replay of 48 captured CC matches of normal length (792 own blocks, 113 awakenings).
//   Block: our block only gets the ball in 44 % at the 1st opponent attack of a rally (199 of 453) and in 34 % afterwards (114 of 339),
//   not in 95 %. The shares per touched ball follow so that points and balls back per block stay as measured: blockKill1 0.146
//   (29 of 199), blockBack1 0.435 (74 of 170), blockKill 0.82 (94 of 114), blockBack 0 (1 of 20).
//   Awakening, two rules, each can be switched alone: awakenWait (a full bar after our receive or save waits for our set, after our
//   point for our serve; that contact awakens, is boosted and free; a serve as the last of the 8 touches is not boosted) and
//   awakenTouchOnly (a block that does not touch the ball does not use up one of the 8 touches: 126 of 126).
// CALIB 46 (22.12.2026, version 4.63.315): Futakuchi (1506) R2 as the game table (rule fuR2Serve).
// CALIB 47 (22.12.2026, version 4.63.316): rule exhNoPassive on (the user's yes 22.12.2026): a card that starts a rally with 0 stamina
//   triggers none of its skills that need stamina. Measured before: the 8 best CC teams 0 of 800 matches differ, Peak mean -0.02 points.
// CALIB 48 (22.12.2026, version 4.63.318): the pause after a point, time.rallyBreak, 8.85 -> 10.6 s (the user's yes 22.12.2026). 36 complete
//   CC matches with time: a rally lasts base + 1.27 s per ball contact. The base is 8.1 s on the PC of the old captures (13 matches,
//   11.62 rallies per match), but 9.9 s in the uploads of other players (16 matches, 10.75 rallies; 13 of them 10.4 s). The simulator
//   played 11.7 rallies against 10.8. With 10.6 it plays about 11.1 and shows 5.5 to 8.3 % fewer points for the best teams. 8.85 stays a valid setting
//   for a fast device; a saved rule set that still has 8.85 gets the new default, an own value stays.
// CALIB 49 (22.12.2026, version 4.63.319): a skill can raise the running cooldown of the OPPONENT's skills, also of a ready one. Rule
//   aoS2OppSetCd (Aone, Blazing Beach, S2) is on; kgS4OppBlockCd (Kageyama UR S4, same build) is prepared and off until a capture shows
//   it. Only where the opponent is a real team with skills: the Peak match. The Club Contest plays as before.
// CALIB 50 (22.12.2026, version 4.63.320): rule kgS4OppBlockCd on, as the captures show it: only running cooldowns of the Block skills
//   of the opponent's front row grow by 4, a ready Block skill stays ready.
// CALIB 51 (22.12.2026, version 4.63.321, the user's choice "only the proven rules"): which buffs count as debuffs follows the buff
//   table of the game version the match plays in (rule debuffSrv, table HFH.DEBUFF_JP), and Coach Kurosu's Awareness -30 % is a debuff
//   there (rule kurDebuff). Global matches count as before.
// CALIB 52 (23.12.2026, version 4.63.323): parts that Global plays differently than their text says, each behind its own rule, only in
//   Global matches (glKagS3, glIzaS1, glAkaS3, glYamS3, glNoyaMem, glWinterBond), and collection bonds only where all their members
//   are out (collOut).
// CALIB 53 (24.12.2026, version 4.63.324, the user's yes 24.12.2026): "block at least NORMAL" as 8 captured friend matches with
//   Tsukishima (Practice) SR on R4 show it (11 Ult blocks). noLossTouch: the forced touch stays a touch (7 of 7, none went back; the
//   roll with blockBack1 would have sent back about 3). ts41R4Every: his R4 comes with every DELAYED BLOCK against a Power Spike, not
//   once per match (twice in one match; table CDType 2, CDValue 1; 0 of 4 against a Quick Ult), and its [Enrage] lasts 8 net crossings
//   (table buff 1111 TimeValue 8, seen in every case). Aone (SSR) R4 has the same buff values in the table and follows noLossTouch.
// CALIB 54 (24.12.2026, version 4.63.326, the user's yes 24.12.2026 for the first three): fuAsS3Tab (Futakuchi After-School S3 6.5 %
//   instead of 6 %), sfMemSelf (the memories of Kuroo and Daichi School Flag count the equipper himself while he is on the court),
//   jazzHinata (bond Jazz: the team bonus only with Hinata Jazz on the court); yaS3Keep now also in JP: fewer than 5 [Effort] stacks
//   of Yamaguchi (Halloween) are counted after a rally but stay (9 of 9 captured rallies).
// CALIB 55 (24.12.2026, version 4.63.327, the user's yes 24.12.2026 to "switch on all"): what the captures of Global and Japan show and
//   the simulator left out so far. Ten rules: perfectReal (PERFECT is a result of its own, not the critical hit) with freeNoCatch,
//   rotateAll, sfBondNext, wsBondStay, m215201Left, yaEffOpp (with oppUlts), bbBondOne, pcInspStay, leR2Stay. Eleven second halves of memories:
//   m235801Set, m221311Ult, m235902Str, m231201Tempo, m245101Two, m235003Pers, m235202Fire, m232707Low, m222606Wall, m215304Next,
//   m225305Debuff. m241303Quick stays off, it is only in the game table. What each one says stands at its switch in HFH.defaultCC.
HFH.CALIB = 71;
HFH.RALLY_BREAK_OLD = 8.85; // the pause up to 4.63.317 (fast device, the PC of the old captures)
HFH.calibCC = () => ({
  time: {touch: 1.24, skill: 0, ult: 0, rallyBreak: 10.6, breakSpread: 4, start: 5.5, oppBlock: true, lastDig: true},
  finishLastRally: true, blockTimeOnce: true, pSpikePoint: 1, firstSpikeReceived: 'prob', memBench: false,
  blockHit1: 0.44, blockHit2: 0.34, blockKill: 0.82, blockKill1: 0.146, blockKillCrit: 1, blockBack: 0, blockBack1: 0.435, blockStreak: false, pOppFreeBall: 0.088, pOppFreeBall1: 0.225,
  pSpikeScore: {first: 0.04, later: 1, opp2: 0.92}, pOppCrit: 0.05,
  fgAll: true, kuS3Turns: 1, oiR2: 'nc', suR4eLoss: true,
  lateFlat: true, critAdd: false, critMult: 2, kAll: true, freeNoReceive: true, spikeSkillFirst: true, setSkillFirst: true, setterCdOnly: true, oiR2Touch: true, koS1Self: true, serveNcFirst: true, kuS3Pre: true, koR4Ult: true, korS3Round: true, blockers: [0, 0.06, 0.94], blockScore: 'lead', blockFollowTouch: false, oppBlockTouch: true,
  oppDrain: {p: 0.16, n: 10, crit: 5},
  stamina: {max: 120, all: 1, extra: 2, basic: 1, byType: {spike: 2, dump: 2, set: 2, serve: 2, receive: 2, block: 2, save: 2}, ult: 6, ultMin: 5, skillMin: 1, actorTotal: true, countOpp: true, digDrain: true, low: 25, lowPct: 20, exh: 7, zeroPct: 50, sticky: false}
});
// 4.63.300: skill cooldowns of the skill table (skill.CDValue) where the skill list/text says another number, each behind its rule
HFH.CD_TABLE = {5603: {slot: 'S2', cd: 6, rule: 'osS2Cd'}, 5702: {slot: 'S2', cd: 6, rule: 'hiS2Cd'}, 5802: {slot: 'S2', cd: 6, rule: 'lvS2Cd'}, 5504: {slot: 'S2', cd: 8, rule: 'giS2Cd'}};
HFH.defaultCC = () => ({
  calib: HFH.CALIB,
  duration: 300,              // seconds of match clock (JP guide: 5 minutes)
  // time per touch, extra per skill and Ultimate, pause after a point, clock before the first serve (video: about 27 s per point)
  time: {touch: 1.24, skill: 0, ult: 0, rallyBreak: 10.6, breakSpread: 4, start: 5.5, oppBlock: true, lastDig: true},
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
  blockHit1: 0.44,            // chance our block gets the ball at the 1st opponent attack of a rally (null = from pKillBlock/pBlockTouch).
                              // 4.63.314, 48 CC captures: 199 of 453; 0.95 before, which turned nearly every block into the air into a touch
  blockHit2: 0.34,            // same from the 2nd opponent attack of a rally on (4.63.314: 114 of 339; 0.95 before)
  blockKill: 0.82,            // share of blocked balls that end the rally from the 2nd opponent attack on (4.63.314: 94 of 114, that is 28 % of
                              // these blocks; 0.24 of 95 % = 23 % before, 4.63.199 server: 11 of 48; 0.47 before, video: 4 of 8)
  blockKill1: 0.146,          // the same for the 1st opponent attack of a rally (4.63.314: 29 of 199, that is 6 % of these blocks; 0.074 of 95 % = 7 %
                              // before, 4.63.199 server: 5 of 70; 0 before, video: 0 of 9; null = blockKill)
  blockStreak: false,         // if the 1st block of a rally gets the ball, the 2nd one does too
  blockKillCrit: 1,           // a critical block raises the share of direct points by this factor (1 = no effect)
  blockBack: 0,               // share of the other blocked balls that go back over the net (the opponent receives and attacks again),
                              // from the 2nd opponent attack on (4.63.314: 1 of 20; 4.63.199 server: 0 of 48; 0.06 before)
  blockBack1: 0.435,          // the same at the 1st opponent attack of a rally (4.63.314: 74 of 170, that is 16 % of these blocks; 0.227 before,
                              // 4.63.199 server: 14 of 70 = 20 % of blocks; null = blockBack)
  pSpikeScore: {first: 0.04, later: 1, opp2: 0.92}, // rule firstSpikeReceived 'prob': our spike scores (4.63.199 server, 111 spikes in 6 matches:
                              // 1st spike of a rally while the opponent attacked at most once 2 of 57 (0.30 before), a later one 14 of 14,
                              // after 2 real opponent attacks 37 of 40)
  // 4.63.250 (Garena captures, 129 CC rallies of 6 matches, 235 opponent possessions): the opponent's 1st possession of a rally
  // (after our serve) came back without an attack 29 of 129 times (22.5 %), a later one 9 of 102 (8.8 %); null = pOppFreeBall
  pOppFreeBall1: 0.225,
  pOppFreeBall: 0.088,        // 4.63.250 from the Garena captures (later possessions, see pOppFreeBall1); 4.63.195 PROVISIONAL (0.2 before): fitted to 6 one-sided server matches (normal blocks of Kuroo/Hirugami); check against matches with lost points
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
  // 4.63.250 (Garena captures, 6 CC matches, 82 receives of Korai): Korai (Winter Sports)'s Versatile: Receive takes at least this
  // many net crossings to come back, whatever cuts its cooldown (Hirugami S1 -4 makes it 2 in the table). On Garena the first
  // receive of a rally was a Versatile Receive 58 of 60 times, a second receive in the same rally (2 net crossings later) never
  // (22 of 22); 3 gives the same (simulator: first 100 %, second 0 %), 2 gave every receive the skill, no cut ('off') 54 % first.
  korRecvMinCd: 3,
  counter: true,
  counterPct: [15, 20, 25],   // counter bonus at 4/5/6 tags (Receive 5/6/7), game text 30.10.2026
  counterAll: true,           // the bonus applies to the action power of all own actions
  region: 'auto',             // game version of the values (4.63.245): 'auto' = JP when a player of the team is not in Global yet, 'jp', 'gl'; 'glf' (4.63.291) = Global tables for every card they hold, JP only for 5604/5605/5703/5704
  yaS3Keep: true,             // Yamaguchi (Halloween) S3 below 5 [Effort] stacks counts them without removing them (61023112): Global since 4.63.291, JP since 4.63.326 (captures: 9 of 9 rallies); false: they go after every rally
  jpUS: false,                // with region 'gl': Ushijima and Shirabu (Blazing Beach) with their JP values (4.63.264)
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
  setSkillFirst: true,        // 4.63.252: auto setter: a ready set Ult first, then a setter with a ready set skill, then the highest Set
  setterCdOnly: true,         // 4.63.252: that choice looks at cooldowns only, not at the stamina a skill needs (Oikawa's late sets at stamina 0-1)
  oiR2Touch: true,            // 4.63.252: Oikawa (School Festival) R2: setters' Set/Serve +2 % per [Attack Tempo] gained (max 20 %) at their touch
  koS1Self: true,             // 4.63.252: Koganegawa (Sports Festival) S1: the set after a multi-block is his own next set
  serveNcFirst: true,         // 4.63.252: the net crossing of our serve is counted before the serve (short buffs end at the serve)
  oiSetCrit: true,            // Garena: the Strength a spike's [Leading] stack gives Oikawa (School Festival) already counts for the critical set before it
  oiDebuffPre: true,          // Garena: Oikawa (School Festival) S4's debuff stands before the set; Tsukishima (Fireworks Festival) S1 already counts for that set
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
  korS3R4: true,              // 4.63.302: with Korai's R4 his S3 Strength/Spirit is renewed at every rally end while Awareness/Reflex are over the limit (Global CC captures 08./09.12.2026, 22 of 22 rallies); false: every other rally as without R4
  m2704Stack: true,            // 4.63.310: memory 212704 (Power per 6 stamina regained) stacks: one stack per 6 stamina, 5 net crossings each, at most 99 (table 212704121-25, Garena captures up to 22); false: one stack in all
  m2704Tech: true,             // 4.63.310: memory 212704: Attack Technique after a recovery of more than 10 stamina stacks, 5 net crossings each, at most 99 (table 212704131-35, Garena captures up to 3); false: once
  hoS3Nc: true,                // 4.63.310: Hoshiumi S3: Reflex after a receive for 1 net crossing (table 26053141-43, Garena captures 9 of 9); false: 2 as the text
  hjR2Table: true,             // 4.63.310: Hinata (Jazz) R2 Attack Technique: up to 8 stacks before his spike (table 59015221, captures up to 6); the spike turns them into at most 20 % for 2 net crossings (59015231); false: at most 4 stacks, gone after the spike
  hjS1Nc: true,                // 4.63.310: Hinata (Jazz) S1: the +20 % Quick of a player lasts 2 net crossings from his spike on (table 59011131, captures 27 of 27); false: gone right after the spike
  njS1Max: true,               // 4.63.310: Nishinoya (Jazz) S1: at most 3 stacks of [Steadfast] (table 59031121, captures up to 3); false: no limit
  saS1Nc: true,                // 4.63.310: Sakusa (2510) S1: Receive +15 % comes with his next receive and lasts 1 net crossing (table 25101142, captures 15 of 15); false: from the spike until that receive
  oiS2Nc: true,                // 4.63.310: Oikawa (Practice) S2: 9 net crossings (table 12312111-13, JP captures 13 of 13); false: 8 as the text
  aoS3Round: true,            // 4.63.308: Aone (Blazing Beach) S3 start stack of [Lock Down] every rally on the court, stacks end with the rally, R2 gives a stack to all six opponents (Garena captures: 4.0 [Resilient Block] per rally); false: once per match (up to 4.63.307)
  korS3Pos1: true,            // 4.63.305: Korai's S3 Strength/Spirit every other rally only when he starts on Platz 1 (first entry of the lineup, first server), every rally on any other place, with or without R4 (303 Global CC captures 06.-09.12.2026: 372 of 386 vs 946 of 948); false: korS3R4 decides
  koRandomType: true,         // 4.63.307: Komori WB S2 and S3 take 1 stack of ONE random debuff of the player (text "1 Debuff stack(s) are randomly removed"; JP table: skills 56052131/56053141 RemoveRandomTypeBuff 1, 1 stack, while Kita FF S4 53044131 has RemoveAllTypeBuff = a stack of every debuff); false: 1 stack of every debuff (up to 4.63.306)
  sakSdOnce: true,            // 4.63.307: Sakusa WB S3 [Self-Discipline] +1 for each debuff stack he loses, a debuff on two stats ([Tranquil]: Awareness and Reflex, one buff 53041121 in the game) counted once; false: once per stat (up to 4.63.306)
  korS3R1: true,              // 4.63.302: Korai's S3 Strength/Spirit already in rally 1, from his first touch with Awareness/Reflex over the limit (10 of 10 Global CC captures, 06.-09.12.2026); false: from rally 2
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
  shMorCourt: true,           // 'table' (4.63.292): as the table, 600 also from the bench, both kept for the set after he leaves. 4.63.286: Shirabu BB S3 morale parts (+Strength from 600 / 1200 gathered morale) only count while he stands on the court and are lost when he leaves it (the user 09.12.2026, game; data 52053131/151 -> 171/172/161/162 with ComeOnPlayer); false: also from the bench (bench path 52053181), up to 4.63.285
  shBaseCourt: false,         // 4.63.290: true = Shirabu BB S3 base part (+Strength for everyone) only while he stands on the court (one player's statement); false (default, the user 09.12.2026): stays with the teammates for the set after his sub, as in the data (set duration, removal only at an awakening start with him on court) and a player's test ("works from the bench, only the base, it doesn't scale")
  shR4Bench: true,            // 4.63.286: Shirabu BB R4 +Strength/+Spirit after his S3 ends an awakening only ends at an awakening that starts while he is on the court (game data 52055431 with ComeOnPlayer; the user 09.12.2026: as the table); false: ends at the next awakening wherever he is, up to 4.63.285
  shR4From: 1,                // 4.63.332: from which resonance step Shirabu BB's R4 exit buff (+40 % Strength/Spirit when his S3 ends the awakening, AfterSkill 52055421 of 52053121) works. 1 (default): every step, two Global CC captures of 29.12.2026 with him at skill level sum 4 (R1) show it on all six players on court (the user, 31.12.2026; Japan has no capture, the same rule); 2: from R2, the sim 4.63.296-331 after a report of 12.12.2026; 4: only from R4, as the table (SkillResonanceNumber >= 10). Below R4 it is never removed (52055431 is in the R4 step)
  auR4From: 1,                // 4.63.333: from which resonance step Atsumu's (UR, 2707) first R4 part works: +3 % Set for every stack of [Precision] in his set (buff 27075414, BeforeSkill of the S3 part 27073141). 1 (default): every step, one Global capture (friendly match, skill level sum 4 = R1) shows it twice (the user, 31.12.2026; Japan has no capture, the same rule); 4: only from R4, as the text and the table's SkillResonanceNumber >= 10 (up to 4.63.332). The 5 new stacks (27075411/412) have their own trigger and stay at R4
  shR2R4: true,               // 4.63.286: Shirabu BB +100 % own Strength from 600 morale (R4 text) already at R2: game data resonance step 5205502 (R2) holds 52055411 (the user 09.12.2026: the game gives it at R2); false: only from R4, up to 4.63.285
  // 4.63.292 (the user 09.12.2026: "genau aus den Tabellen"): strict-table variants of rules that follow the game text, a capture or the
  // user. Off up to 4.63.291. 4.63.292 (the user 09.12.2026 "ok"): koS3Bench 'cd', koS1Keep, aoR2Table, fuS3Table on (Global and JP
  // alike; fuS3 and aoR2 also seen in Garena captures). aoS1Table stays off: the captures show it equals the old rule. shMorCourt stays
  // 'court' (the user's decision from the game):
  koS3Bench: 'cd',            // Konoha ScF S3 (+150 % Reflex/Spirit) from the bench: 'once' (one time, never after he was subbed in) or 'cd' (table: whenever his S4 is ready, also after a sub; the cooldown it sets runs on the bench)
  koS1Keep: true,             // Konoha ScF S1 team DEF Technique (morale counted while he is on the court) stays after he is subbed out (table 55061111/55061112: a buff of 1 set); false: only while he is on the court
  aoS1Table: false,           // Aone AS S1 +Block only for the block players on the court at his first round on the court, for the set (table 51031111, cooldown 1 set); false: every block player, also later subs
  aoR2Table: true,            // Aone AS R2 as armed buffs of 1 set (table 51035221/51035231): after his block Ult every spike of those players +50 %, sure crit for the block players who stood on the court with him at a round start; false: next spike only (aoR2Set after his sub)
  fuS3Table: true,            // Futakuchi AS S3 +100 % spike power as a buff of 1 set for the players on the court when Ultra Spike enters cooldown (table 51043121); false: while Ultra Spike cools down, for every spiker (fuS3Bench)
  // 4.63.300 (13.12.2026, full check of every skill, resonance, bond and memory against the Global (166317) and JP (167475) tables):
  // each remaining difference is a switch of its own, off in 4.63.300, all on since 4.63.301 (the user 13.12.2026: "Alle 10 an"). Captures noted where there are any.
  osS2Cd: true,               // Osamu Miya (Winter Break) S2 MASTERFUL SET cooldown 6 net crossings as skill 56032111 (CDValue 6); false: 8 as the skill text/list (JP captures: casts 7 crossings apart)
  hiS2Cd: true,               // Hirugami (Winter Sports) S2 FOLLOW-UP SPIKE cooldown 6 as skill 57022111; false: 8 as the text (JP + Global captures: casts 7 apart, cooldown counter 5..0)
  lvS2Cd: true,               // Lev Haiba (Term-End) S2 SPIRITED BLOCK cooldown 6 as skill 58022111; false: 8 as the text (JP captures: casts 6 apart)
  giS2Cd: true,               // Ginjima (Cleanup) S2 POWERFUL DEFENSE cooldown 8 as skills 55042111/21; false: 6 as the text (JP capture: cooldown counter 7..1)
  keMemTable: true,           // Kenma memory 231305: the back-row part is buff 231231111-15 of the table (+10..20 % Set for the back row), not +6..12 % Receive (buffs 231305111-15 are never given); false: as the text
  tsMemTable: true,           // Tsukishima (Halloween) memory 226101: Block +12/15/18/21/24 % as buff 226101111-15; false: 11/15/19/23/27 % as the text
  hjR4Tab: true,              // on since 22.12.2026 (the user): Hinata Jazz R4 as table buff 59015421: Awareness -60 % per stack for 2 net crossings; false: -100 % (text) for the one touch
  iwS4Now: true,              // 4.63.311 (22.12.2026): Iwaizumi (School Festival) S4 DIVINE REFLEXES: the S3 penalty (-50 % Receive power), Reflex and Spirit already count for the receive that casts them (table: skill 55024111 casts 55023121/55023131 first, own buffs 55024121/55024131; 104 of 104 ult receives of 10 CC captures); false: all of them after the receive. R2 and R4 stay after it
  opMemTable: true,           // OP memory 250001 (Receive on the first entry): 2 rallies as buff 250001111-15 (Time 3, 2); false: 3 as the text
  ennoMem: true,              // Ennoshita memory 210002: its effects as the table (DEF Technique +3.2..6.4 %, after his scoring Power Spike the back row +4..8 % Receive for 3 net crossings, buffs 210002111-25; seen in JP captures); false: only its base stats as before
  uaBondGl: true,             // bond 1104 (Shirabu + Ushijima UR) with the Global tables: the spike gets +10 % Awareness for 2 net crossings (buff 111041121 ModifyTarget 9); JP: Strength (10); false: Strength in both
  fuAsS3Tab: true,            // Futakuchi (After-School) S3: his Power Attack rises by 6.5 % of the Block stat of each teammate with a block skill, as buff 51043132 (Args [3, 10000, 650, ..]; 1,228 of 1,228 values in the captures); false: 6 % as the text
  sfMemSelf: true,            // memories 226001 (Kuroo School Flag) and 256002 (Daichi School Flag): the equipper counts himself while he is on the court, at most 6 / 7 stacks (marks 226001131 / 256002121; JP captures: 4 stacks with 4 Nekoma players incl. him, 5 with 5 Karasuno players incl. him); false: only his teammates, no cap
  jazzHinata: true,           // bond 1228 Jazz: the bonus is given at each round start by Hinata (Jazz) alone while he is on the court, for each Jazz player on the court (mark 112281131, buff 112281121 only in his bond list; Global captures: there in 57 of 57 rallies with him on the court, gone in 113 of 113 without); false: only counted anew while all three are on the court, the last value stays
  // on since 4.63.327 (24.12.2026, the user's yes): seen in captures (Global and JP). Off = as up to 4.63.326; each can be switched alone
  rotateAll: true,            // the team moves on one spot at every side-out, as in volleyball; off: only at the first one after a lost first
                              // point. Captures: our 3rd to 5th serve run is served by the 3rd to 5th spot in 110 of 110 cases (matches
                              // against players, Peak, others; a Club Contest boss never won a second point in the captures)
  sfBondNext: true,           // bond 1254 School Festival: Bokuto's Power stacks are used up by his next spike, all at once (skill 112541123
                              // removes buff 112541122; 6 of 6 spikes in JP captures); off: they stay for the match
  wsBondStay: true,           // bond 1213 Winter Sports: works on with a member behind the libero (31 of 31) or on the bench (8 of 8 rallies):
                              // skill 112131111 has no ComeOnPlayer condition; off: only while Korai and Hirugami are both on the court
  m215201Left: true,          // memory 215201 (Bokuto Blazing Beach): the extra {3} % ATK Technique only while the awakening has at least {2} ball
                              // touches left after this one (skill text; 45 of 45 with 6 or more, 0 of 5 with fewer); off: all awakening long
  m215201Perm: false,         // the same memory in the lasting awakening of Bokuto (School Festival), which counts no touches. Off = the extra {3} %
                              // does not work there: an assumption of the user (31.12.2026), no capture yet
  yaEffOpp: true,             // Yamaguchi (Halloween) S1: the Ults of the OPPONENT give [Effort] too while he is on the bench ("a player on either
                              // side", 10 of 10 in JP captures). The Club Contest boss casts oppUlts Ults in rally 1, 2, ... (Club Contest captures)
  oppUlts: [3.15, 1.36, 2.58, 1.69, 1.8, 1.45, 0.25, 0.02],
  bbBondOne: true,            // bond 1241 Blazing Beach: the round end gives {1} morale once, not per player: the mark 112411131 does not stack
                              // (1,106 of 1,106 rallies, also with 2 and 3 of them on the court) and Ushijima has to be on the court
  pcInspStay: true,           // bond 1185: the [Inspired] of Iwaizumi (School Festival) after the bond spike (buff 111851121) lasts for the match, also
                              // after he was off the court (6 of 6 rallies); off: it ends when he leaves
  perfectReal: true,          // PERFECT is a result of its own, not the critical hit (game data: the conditions TouchBallEvaluate and IsFormulaCrit, table
                              // standardresult; captures: Kenma's and Lev's stacks follow the result, never the crit). The set follows the receive, the attack
                              // takes over the result of the set (HFH.TOUCH_LEVEL); the receive of a free ball is a touch too. Off: every critical touch is PERFECT
  freeNoCatch: true,          // a free ball is no receive for the skills that ask for one of an attack or a serve (rows with SelfFormulaIsCatch or
                              // SelfCatchResult), captures: Hinata (Sakura) S3 after a critical one 0 of 67, Nishinoya (After-School) R4 0 of 6. It
                              // goes with perfectReal. Off: it counts for them too, as in the Peak match up to 4.63.326
  freeForm8: true,            // 4.63.334: a received free ball counts for skills that react to every receive: Kita (SSR) S3/R2 310 of 310, Komori (UR) S3 70 of 70, Sugawara (After-School) S1 50 of 51, Kuroo (Fireworks Festival) S3 18 of 19, Sakusa (UR) S1 14 of 14 (Global CC captures)
  oiS1All: true,              // 4.63.334: Oikawa (UR) S1 gives [Attack Tempo] for every critical touch of our side, not only for spikes (about 200 cases, Global)
  boR2Start: true,            // 4.63.334: Bokuto (School Festival) R2 goes to the players on the court when the awakening starts, on both sides (JP, 16 of 16)
  boR4Debuff: true,           // 4.63.334: Bokuto (School Festival) R4 takes one debuff from each player on the court at the rally start, on both sides (JP, 66 of 66 opponents)
  kmR2Court: true,            // 4.63.334: Kenma (Term-End) R2 Spirit ends for the whole team when he leaves the court (captures, 5 of 5)
  kjDomHalf: true,            // 4.63.336: Kageyama (Jazz) S3: a cleared [Domination] stack counts 1,000 Set instead of 2,000 for that set (row 59023141, captures)
  // 4.63.336 (the user's yes 31.12.2026, Club Contest only: HFH.PEAK_RULES_OFF names them all): rules from the replay of 54 captured matches,
  // what each one says stands where it is used. Error per contact 8.55 -> 5.94 %. With kjDomHalf, korS1Won and aoneMemLead below
  korS3Cd: true, korR2Own: true, freeTouch: true, koR4Free: true, fuAnyBlock: true, fuS3Team: true, fuS3Order: true, korS1Free: true, korS1Block: true, coachPaPct: true, coachPaBlock: true, leAceEach: true, m251101Own: true, schoolStart: true, oppSchoolSkills: true, hiS3Free: true, hiS3Exh: true, coachPaLead: true, exhNow: true, kmS3Exh: true, oppQuickSchool: true,
  stActor: true,              // 4.63.336: the player at the ball loses the 1 of every action on top of his own cost: 2 without a skill, 3 with one, 7 with an Ult
                              // (captures: 1,185 of 1,297, 767 of 812, 1,433 of 1,545; Japan 485 of 490, 194 of 212, 348 of 400); false: 1 / 2 / 6
  // 4.63.337 (the user's yes 01.01.2027, Club Contest only: HFH.PEAK_RULES_OFF names them all): 31 rules of the error search in 43 captured matches, ten more
  // kept apart. Error per contact 5.79 -> 2.77 %, the ten 5.63 -> 3.59 %. Still off: shS2Ult (makes one of the ten much worse, reason open)
  kuR2Rally: true,           // Kuroo (Fireworks Festival) R2: the mark ends with the rally, the first spike of a later rally gets nothing (0 of 16)
  kuR2Mark: true,            // Kuroo R2: once the mark is set, it no longer depends on his stamina when the spike comes
  blockDig: true,            // the opponent's failed dig after our block point costs our court players 1 stamina, like the one after a spike (112 of 113 block points have this contact)
  blockCarry: true,          // a block Ult sends the ball back and the opponent attacks again without a touch of ours between: the next block of the same leader has the Ult's power again (13 of 13; other leader 0 of 10)
  fgOwn: true,               // Forceful Guard (4-set): the +20 % after a critical block waits for his next block, after a critical receive for his next receive; no other action uses it up (87 of 87 blocks, 0 of 10 other actions)
  kgFiwStart: true,          // Koganegawa (School Festival) [Forged Iron Wall]: the stacks of a serve or block come at its start, so his R4 and S3 already count them for that action
  seHeal: true,              // Status EnH. (4-set): one Strength stack per moment, however many sources give stamina then, also with full stamina (146 of 146 rally ends);
                              // none for stamina that comes with an action itself (coach passives r4 / o4, Iwaizumi R2: 0 of 93)
  m215701Side: true,         // Memory Korai (Winter Sports): one stack for the wearer's first action, skill or not, each time the ball is on our side (158 of 158, second action 0 of 36); a receive does not yet count its own stack
  m212510Free: true,         // Memory Sakusa (212510): a received free ball gives its stacks too (8 of 8)
  oiTempoStart: true,        // Oikawa (School Festival) S1: an [Inspired] player's touch gives its [Attack Tempo] at the start, his own spike counts it
  leAceNc: true,             // Lev (Term-End) S3: the stronger touches of [Scoring Ace] last 2 net crossings each, every touch in them counts
  oiLeadLate: true,          // Oikawa (School Festival) R4: the [Inspired] spiker's copy of his Strength comes before the new [Leading] stack
  kuS4Nc: true,              // Kuroo (Fireworks Festival) S4: the 8 net crossings start before the spike he blocks (53024131: 8 at the jump, 36 of 36)
  kuR2Early: true,           // Kuroo (Fireworks Festival) R2: his Block stat is read at the very start of his touch, before all that the touch itself gives (184 of 184)
  m231610Nc: true,           // Memory Shirabu (231610): the mark for the next Power Spike is gone with the next net crossing (buff 231610115, 1 crossing)
  paHealFirst: true,         // stamina an own touch gives back (coach passives r4 / o4, Kita R4, Iwaizumi ScF R2, Sugawara AS R2) comes between the skill's own cost and the 1 that every touch costs, so the maximum cuts it earlier
  paO4Once: true,            // coach passive o4: only the first Ultimate of a player per net crossing (none after his own receive Ult 85 of 85, else 47 of 47)
  tiredNow: true,            // fatigue counts as it stands at the very start of a touch, before its skill takes stamina (67 of 76 touches that cross a limit)
  leR2Both: true,            // Lev (Term-End) R2: at the rally end the 5 stamina also go to the old [Scoring Ace] whose stronger touches are used up (36 of 41 rally ends right)
  yaS3End: true,             // Yamamoto S3: the teammate with the lowest stamina is picked at the rally end, after the other recoveries (11 of 11)
  kiR4Bond: true,            // Kita (SSR) R4: a bond's Ultimate gives no stamina (0 of 5, own Ultimates 223 of 223)
  iwR2All: true,             // Iwaizumi (School Festival) R2: the 5 stamina also for the players on the bench (73 of 73 below the maximum)
  suR2Free: true,            // Sugawara (After-School) R2: a received free ball counts as a ball contact (9 of 9 below 80 stamina, 0 of 1 above)
  shS2Ult: false,             // Shirabu (Blazing Beach) S2: the setter dump is an Ultimate: 5 more stamina (8 of 8)
  kgR2Once: true,            // Koganegawa (Sports Festival) R2: the 2 stamina come only at the first [HIGH WALL] cooldown of a match (16 of 16, later ones 0 of 48)
  iriNow: true,              // Coach Irihata: a Power Spike already counts the stack it gives
  shFillSet: true,           // Shirabu (Blazing Beach): a [FOCUSED SET] that fills the bar itself is no set in the awakening: no S3 / S4 awakening part, no exit after the spike (2 of 2, 30 of 30 exits belong to sets cast in a running awakening)
  boShortBonus: true,        // Bokuto (UR) S1's short awakening (4 touches) is made longer by his memory too (4 + 2, 3 of 3)
  kgS2Start: true,           // Koganegawa S2: its Team Morale comes at the start of the set, the awakening it fills already counts this set (3 of 3)
  iwR2Start: true,            // 4.63.338: Iwaizumi (School Festival) R2: its Team Morale comes at the start of his receive, before our block (the bar fills at the block, 7 of 7)
  kgS3Round: true,           // Koganegawa S3: how many [Forged Iron Wall] the team has is read once at the start of a rally (1,777 of 1,777 buffs)
  kgR4Nc: true,              // Koganegawa R4: Strength/Spirit last 2 net crossings; the part per stack adds up, the part for block skills is not renewed while it runs
  oppSchool: '',              // school of the Club Contest opponent, '' = not named (rules oppSchoolSkills, oppQuickSchool)
  shExitPre: true,            // Shirabu (Blazing Beach) S3: the awakening ends with the spike after his FOCUSED SET, not after it (table 52053121; the moment is not counted in captures; only right together with shFillSet)
  ownFull: false, oppOsamu: false,   // candidates of the same replay, not better or not clear yet
  kuS1Power: false,           // 4.63.335: Kuroo (Fireworks Festival) S1, power +40 % for the next action of the same type. false: as in the game, where the bonus never arrives
                              // (rows 53021231-91 name no receiver; 1,748 casts in 383 matches, no buff, same power factor in 137 of 162 pairs); true: as the text, up to 4.63.334
  teStay: true,               // 4.63.330, bond 1215 Term-End: the PERFECT-receive stacks (team buffs 111215121/122, max 5) stay after Kenma or Lev has left the court. Game table only (the user 31.12.2026), no capture of such a sub yet
  leR2Stay: true,             // Lev (Term-End) R2: the Basic Stats of the first [Scoring Ace] stay after Lev has left the court (31 of 31 rallies)
  // second halves of memories, left out so far (src/mems.js; the text of the memory names both halves; all row numbers in the game table)
  m235801Set: true,           // Kenma (Term-End): his set after a PERFECT receive is PERFECT and stronger (340 of 340 uses, all on his own set)
  m221311Ult: true,           // Lev (SSR): his next attack Ult after a PERFECT receive is stronger (mark 64 of 64 after a PERFECT receive, use 10 of 10)
  m235902Str: true,           // Kageyama (Jazz): Strength for every player who casts a set Ult (145 of 145)
  m231201Tempo: true,         // Oikawa (UR): critical serves give [Attack Tempo], 6 stacks give Strength and Spirit (27 times, always 6 players)
  m245101Two: true,           // Nishinoya (After-School): stamina and DEF Technique from his second Ult of a rally on (62 and 15 times)
  m235003Pers: true,          // Kenma (Sakura): Reflex stacks against critical touches (138 of 138), the third is used up at once (10 of 10)
  m235202Fire: true,          // Akaashi (Blazing Beach): base stats for Bokuto in [Fired Up], Reflex for everybody when it ends (248 and 217 times)
  m232707Low: true,           // Atsumu (UR): ATK and DEF Technique for players with little Awareness and Reflex (437 times)
  m222606Wall: true,          // Hirugami (UR): DEF Technique at blocks with [Immovable Block] (91 times, always 6 players)
  m215304Next: true,          // Kita (Fireworks Festival): the next touch of players with a debuff after our serve (44 of 44)
  m225305Debuff: true,        // Suna (Fireworks Festival): Block with a debuff, Quick for every lost one (2 matches, all rallies)
  m241303Quick: false,        // Yaku (SSR): the next quick attack after his PERFECT receive; built like the one of Lev, in no capture yet
  bbBondTurns: true,          // bond 1241 Blazing Beach: ATK/DEF Technique after the awakening starts for 3 rallies counted from the current one (buff 112411121-25 Time 3, 3); false: 3 + 1
  fuSlotSwap: true,           // 4.63.285: Futakuchi (1506) S1/S2 as in the game data: the serve at S1's level, the block bonus at S2's level (skill lists 1506101-03 / 1506201-03 swapped against their texts); false: as the texts, up to 4.63.284
  kjS2Table: true,            // 4.63.297: Kageyama (Jazz) S2 per game version as in the tables (buff 59022111-13 ModifyTarget): JP +60/80/100 % on the serve itself (160/180/200 %), Global on his Receive for 2 net crossings and the serve at 100 %; false: everywhere like JP and the text, up to 4.63.296
  kgS3Bench: true,            // 4.63.284: Kageyama S3 [Competitive Spirit] stacks from opponent crits also while he is on the bench (game data 11093131, no ComeOnPlayer); false: only on the court, up to 4.63.283
  yaR4Bench: true,            // 4.63.284: Yaku FF R4 team DEF/ATK Technique go on after he is subbed out (game data 53035411/21, no ComeOnPlayer); false: only on the court, up to 4.63.283
  kuR2Bench: true,            // 4.63.284: Hoshiumi R2 Strength/Spirit stacks from our serves and blocks also while he is on the bench (game data 26055212, no ComeOnPlayer); false: only on the court, up to 4.63.283
  fuS3Bench: true,            // 4.63.207: Futakuchi AS S3 spike bonus (Ultra Spike on cooldown) goes on from the bench, his cooldowns stand still there (CC captures 18.11.2026)
  koR4Ult: true,              // 4.63.187: on (CC capture 17.11.2026: Koganegawa's +45 % Strength/Spirit are active at every Ult of Kuroo and Korai). Koganegawa SpF R4 Strength/Spirit count for the Ultimate that triggers them (false: not, as in the
                              // videos 03.11.2026; true: up to 4.54)
  korS1Won: true,             // Korai WS S1 stacks stay after a won rally too, each for two rallies (4.63.336: 4,786 of 4,786 ends in captures; false: they go, 4.55 to 4.63.335)
  aoneMemLead: true,          // Aone BB's memory gives its multi-block bonuses also when its holder leads (4.63.336: 318 of 318 in captures; false: not, 4.55 to 4.63.335)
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
  blockLeadNear: 0,           // 4.63.312: 0 = the higher Block leads, as the game's auto order (175 of 175 blocks with auto on). 10 (4.63.200 to
                              // 4.63.311): no block Ult ready and the two highest Block values within 10 % -> one of them leads at random (server:
                              // Kuroo 19, Hirugami 13 times)
  blockUltRand: false,        // 4.63.312: false = of two or more players with a ready block Ult the higher Block leads, as the game's auto order.
                              // true (4.63.198 to 4.63.311): one of them at random (server: Hirugami 11, Kuroo 9 of 20 such blocks)
  ukaiAllUlts: true,          // 4.63.313 (the user 22.12.2026): Coach Ukai's -2 reaches every Ult of his target, not only S4; with Korai
                              // (Winter Sports) R4 also the Versatile contacts (his receive skill 2 net crossings apart: 24 times in 9 matches with
                              // Ukai on him, 0 in 14 matches with another coach). Korai's korRecvMinCd floor sinks by the cut, and Hirugami S1's
                              // check "block Ult over 8" ignores the cut
  shS4Now: true,              // 4.63.313 (the user 22.12.2026): Shirabu (Blazing Beach) S4 in an awakening: the +Strength / +Awareness
                              // of S3 already count for the set that casts them (43 sets of 15 captured matches); false: only after the set
  awakenWait: true,           // 4.63.314 (the user's yes 22.12.2026): when the bar is full the game does not awaken in every phase. After our
                              // receive (or save) it waits for the set, after a point of ours for our serve; that set or serve awakens, is already
                              // boosted and does not use up one of the 8 touches. The same when the set or serve fills the bar itself. A block or
                              // attack that fills the bar awakens at once and is not boosted (as before). A serve as the last of the 8 touches is
                              // no longer boosted. Replay of 48 captured CC matches: fits 99 of 113 starts
  awakenFirst: false,         // only on in 4.63.338 (misread: the player decides when the awakening starts, 102 of 102): the first awakening waits for the next rally
  taR4Auto: true,             // 4.63.340: Tanaka (SSR) with R4 makes his first point by himself when no point maker is chosen (captures: R4 in 20 of 24 matches)
  // 4.63.341 (the user's yes 02.01.2027, Club Contest only): how a rally runs, from 53 captured matches, checked on 67 new ones. blk2Opp and oppBlkBack are off
  spNc4: true,                // our spike before the 4th crossing never scores (0 of 339), from it on 92 % (245 of 267)
  blkNc4: true,               // a perfect block before the 4th crossing sends the ball back instead (64 of 65)
  lvlPoint: true,             // from the 4th crossing on the result of the set decides, not the power: HFH.LVL_POINT (434 spikes); needs spNc4
  r1Level: true,              // rally 1: receives and sets end worse than later: HFH.TOUCH_LEVEL.cc1
  oppBlkBack: false,          // a PERFECT block of the opponent sends our weak spike back to us: after a set of level 3 or 4 only (HFH.OPP_BLOCK, 53 of 53)
  // 4.63.342 (the user's yes 02.01.2027, Club Contest only): nine rules found in 11 captured matches of 01.01.2027; korS1Full and the four below since 4.63.343 (the user's yes 02.01.2027)
  teLevRec: true,             // Term-End bond (buff 111215131): while Kenma and Lev (Term-End) both stand on the court, players with a Quick Spike skill receive with +100 % (176 of 176)
  leCopyFull: true,           // Lev (Term-End) S3 copies half of the ace holder's whole Strength, also the part the holder has from another copy (buff 58023149)
  rq4Now: true,               // Rapid Quick Attack (4 pieces): the stack already counts for the spike that gives it, spikes without a skill give none (63 of 63)
  kmServeOnce: true,          // Kenma (Term-End): no bonus for the server who still carries it from the rally before, or when Kenma was not on the court then
  kmS3Rec: true,              // Kenma (Term-End) S3: Strength and Spirit at the round start only for players with a Receive skill of their own (belongs to leCopyFull)
  korS1Full: true,            // Korai (Winter Sports) S1: a full stack takes no new one (171 of 171), and Korai himself gains at most 2 a rally (27 of 27)
  m215701First: true,         // Memory Korai (Winter Sports, 215701): the stacks begin with the wearer's first skill of the match (979 of 979 touches, before 758)
  oiTempoServe: true,         // Oikawa (School Festival) S1: the [Attack Tempo] of an [Inspired] player's touch comes before all other checks of that touch (120 of 120 serves on 01.01.2027)
  korS4Exact: true,           // Korai (Winter Sports) S4: Power from Quick without rounding down to steps of 500 (57014121)
  oppKinBlock: true,          // opponent Aoba Johsai: Kindaichi's quick spike gives our front row -10 % Block for 2 net crossings (26 of 27)
  // 4.63.343 (the user's yes 02.01.2027, Club Contest only), together with korS1Full above
  korS1Third: true,           // Korai (Winter Sports) S1: in rally 1 he can gain 3 stacks himself, with R4 and a skill at his first touch of the match only 2 (61 of 61); needs korS1Full
  korS3Stay: true,            // Korai (Winter Sports) S3 on slot 1: when the renewed bonus stays at the rally end (355 of 355); needs korS1Full and korS1Third
  oiFreeTempo: true,          // Oikawa (School Festival) S1: a free ball received by an [Inspired] player gives [Attack Tempo] as well (29 of 32)
  // 4.63.344 (the user's yes 02.01.2027, Club Contest only): the seven up to setterS
  blkLate: true,              // our block from the 4th crossing on: point 29 % (Aoba Johsai 24, Inarizaki 40), touched 4 % (503 blocks), in rally 1 point 3 %, touched 32 % (100), never back over the net, a crit does not help: HFH.BLOCK_LATE
  lvlNew: true,               // results of our receives and sets counted again in 110 captures, far fewer weak sets: HFH.TOUCH_LEVEL.new1 and .new2
  recLoss1: true,             // rally 1: some receives of a spike are lost and end the rally at once (HFH.REC_LOSS1), later never; not while the first point is given away by plan
  yaRecvNow: true,            // Yaku (Fireworks Festival) S3: the teammate's receive skill that starts it has the bonus itself, not only the receives after it
  serveRec: true,             // who takes the opponent's serve: anybody on the court by slot (HFH.SERVE_SLOT, 28 captured ones, front row 16), not the best receiver of the back row
  drainSchool: true,          // stamina the opponent's spikes take: only two schools have such a skill (HFH.OPP_DRAIN), 0 of 592 spikes of all others; replaces oppDrain in the Club Contest
  setterS: true,              // who sets: a free setter (position S) always; without one the highest Set apart from who received and who will attack (52 of 53, before 31)
  freeBack: true,             // a free ball goes to the back row by slot: 1 19 %, 5 42 %, 6 39 % (160 of 160), before nearly always to the best receiver
  blk2Opp: false,             // our 2nd block of a rally the opponent serves is perfect in 10 of 13
  taR4Stay: false,            // his planned substitution waits for that point (off: the free play hits the captures a little worse)
  iwR2Point: true,            // 4.63.340: Iwaizumi (SF) R2: the lent morale goes back at the point; a bar only that point filled is not full any more (3 of 3)
  awBlockRec: true,           // 4.63.340: no awakening yet for the receive right after the block that starts it, but it uses up a touch (26 of 26)
  tsDefFull: true,           // Tsukishima (FF) S3 [Defense]: his [TOWERING SPIKE] keeps its whole power, against the text (captures 18 of 18) (4.63.339)
  exhBonus: true,            // extra power for a teammate's touch: not from a card that started the rally with 0 stamina (4.63.339)
  omS1Enter: true,           // Osamu (UR) S1 when his first round on the court starts, with the running Awareness of Oikawa (SF) (4.63.339)
  omR2Late: true,            // Osamu (UR) R2 comes after the power of his spike is worked out (4.63.339)
  tsNoTempo: true,           // the spike Ult of Tsukishima (FF) gives no [Attack Tempo] (4.63.339)
  tsS1Start: true,           // Tsukishima (FF) S1 is also checked at the start of every touch, so it counts for the serve (4.63.339)
  m210004: true, m230002: true, m240004: true, m250002: true, m250004: true,   // SR memories with their whole effect (4.63.339)
  psDump: true,              // potential set [Precise Set]: the +15 % of Set also for setter dumps (4.63.339)
  m235501Sec: true,          // memory 235501 (Oikawa SF): its +10 % also on Awareness, Strength and ATK Technique, as the text says (4.63.339)
  kiFreeCrit: true,          // Kita S3: a critically received free ball gives no [Reliable Action] (4.63.339)
  arS1Cost: true,            // Aran (SSR) S1: the stamina of his own touch already counts for its power (4.63.339)
  kjDump: true,              // Kageyama (Jazz) S1: the + % of Set also for setter dumps while he is on the court (4.63.339)
  shR4First: true,           // Shirabu (Blazing Beach) R4 exit buff only when the first player of the team list on the court has R4, see kits_jp1.js (4.63.339)
  awakenTouchOnly: true,      // 4.63.314 (the user's yes 22.12.2026): a block that does not touch the ball does not use up one of the 8
                              // touches of the awakening (game: 126 of 126; a block with a touch counts, 86 of 90)
  exhNoPassive: true,         // 4.63.316 (the user's yes 22.12.2026): a card that starts a rally with 0 stamina triggers none of its skills that need
                              // stamina, passive ones too (table HFH.EXH_TAB; exhTab false = every slot of the card). What is already set stays
  noLossTouch: true,          // 4.63.324 (the user's yes 24.12.2026): a block that a skill forces to "at least NORMAL" (Aone SSR R4, Tsukishima
                              // Practice SR R4) stays a touch on our side; off: it is rolled on to a ball back like any touch (up to 4.63.323)
  ts41R4Every: true,          // 4.63.324: Tsukishima (Practice, 1141) R4 with every DELAYED BLOCK against a Power Spike and [Enrage] for 8 net
                              // crossings; off: {0} time(s) per match as the text says and 2 net crossings (up to 4.63.323)
  fuR2Serve: true,            // 4.63.315: Futakuchi (1506) R2, the Serve +10 % only comes with his Jump Serve skill and lasts 2 net crossings
  aoS2OppSetCd: true,         // 4.63.319: Aone (Blazing Beach, 5203) S2 [RALLYING JUMP SERVE] raises the cooldown of every Set skill of the opponents on
                              // the court by {2} = 4 net crossings, also of a ready one (skill text; game table: skill 52032111 gives all opponents
                              // the buff 52032121, type 5 = cooldown, target tag 5 = Set skills, +4, no condition that a cooldown runs; captures:
                              // the first set after this serve is a Set skill in 0 of 22 cases, after other serves in 66 to 74 %). Acts only where
                              // the opponent is a real team (the Peak match: sim.other); false: the serve leaves the opponent's skills alone
  kgS4OppBlockCd: true,       // 4.63.320 (prepared in 4.63.319): Kageyama (UR, 1109) S4 [DUMP AND DOMINATE] raises the RUNNING cooldowns of the
                              // Block skills of the opponent's front row by {2} = 4 net crossings; a ready Block skill stays ready (skill text; game
                              // table: buff 11094121; captures: 19 of 19 running cooldowns +4, 10 of 10 ready skills stay ready). Peak only
                              // (game table and 4 checked Global matches); off: a lasting bonus, up to 4.63.314
  debuffSrv: true,            // 4.63.321 (the user 22.12.2026): which buffs count as debuffs follows the buff table of the game version the match
                              // plays in (column BuffType2 = 1). Japan marks 235 buffs since its update of 26.11.2026 (Sakusa and Komori, Winter
                              // Break), Global still 123 (tables of 18.12.2026). A JP match (and "Global Zukunft" once the team holds a card of
                              // that update: 5604, 5605, 5703, 5704) counts the buffs of HFH.DEBUFF_JP as debuffs too: they can be removed, and
                              // skills that look for a debuff see them. Global matches count as before. false: the marks of up to 4.63.320 everywhere
  kurDebuff: true,            // 4.63.321 (the user 22.12.2026): Coach Kurosu's Awareness -30 % is a debuff where the table marks it (buffs 6100601,
                              // 6100611, 6100621: JP since 26.11.2026, not Global). Set once at the start; once removed it is gone for the match,
                              // the Strength bonus stays (JP screenshots of 22.12.2026: Komori, Winter Break, removes it). false: never a debuff
  // 4.63.323: where Global plays a part differently than its text says (Global table 167577 and captured Global matches; Japan plays
  // them as written since its update of 26.11.2026). They act in a Global match only (sim.debJp off). false: as the text, up to 4.63.322
  glKagS3: true,              // Kageyama (Practice, 1139) S3: the Awareness goes to himself only (69 of 69 captured cases), the spike power to all
  glIzaS1: true,              // Izaka (2205) S1: level 1 gives Quick Attack instead of Block (3 of 3), level 2 gives Block as written
  glAkaS3: true,              // Akagi (2715) S3: the increase goes to Save instead of Receive (13 of 13)
  glYamS3: true,              // Yamamoto (Sakura, 5005) S3: the sure critical receive only for an attack (15 of 17 critical), not for a serve (22 of 36)
  glNoyaMem: true,            // memory 240003 (Nishinoya, Practice): Reflex instead of Defense Technique (16 of 16)
  glWinterBond: true,         // bond 1213 Winter Sports: the extra Basic Stats go to Korai and Hirugami only (2,200 of 2,202)
  collOut: true,              // 4.63.323: a collection bond with a member Global does not have yet is off in a Global match (it needs all members on
                              // the account), and bonds only Japan has count there only; false: all of them count, up to 4.63.322
  pickSkillFirst: true,       // 4.63.312 (the user 22.12.2026): block and receive on auto like the attack (spikeSkillFirst): nobody has a real Ult
                              // for the action ready -> a player with a ready skill for it goes first, even if a player without one has the
                              // higher Block/Receive; among them the higher value. Game code (FilterReleasableSkills, GetAutoReleaseSkill) and
                              // CC captures with auto on: receive 2 of 2 such cases, block none (code only). Korai (Winter Sports)'s Versatile
                              // block/receive counts here (behind real Ults, before players without a skill). false: only the value counts
  liberoBench: true,          // a player who goes out for the libero counts as a bench player: bench effects work, going out and coming back count as
                              // leaving and entering the court (05.11.2026; false: up to 4.56, he was only off the court)
  blockTagSkills: false,      // Korai's Versatile/Omni serve and receive count as block skills for Aone AS (in the game one skill with the Block tag):
                              // his Ult sends them into cooldown, their end of cooldown resets it. On from 4.63.144 to 4.63.149; off again from 4.63.150:
                              // in Wiz's test video (12.11.2026) Korai still received with Versatile Attacks right after Aone's Ult (5 of 5). Off: only the block part
  // Team Morale Awakening at 120 (seen in the game, 05.11.2026; up to 4.55 100). 4.63.274 (CALIB 34): the morale per action from the
  // game's table battleconstant (TouchUpMorale 6, ScoreUPMorale [10, 30], MoraleTime 8), the in-match morale log (video 07.11.2026:
  // Touch Ball +6, Score +10, Points Lost +30, no extra for skills) and the JP/Garena captures (sources -2000 / -2001 / -2002).
  // Up to 4.63.273 a fit to the video of 01.11.2026: 2.4 per touch, 3.6 extra per skill, 9.6 per point, nothing for a lost point
  awakening: {at: 120, gainTouch: 6, gainSkill: 0, gainPoint: 10, gainLose: 30, touches: 8, statPct: 20},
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
  stamina: {max: 120, all: 1, extra: 2, basic: 1, byType: {spike: 2, dump: 2, set: 2, serve: 2, receive: 2, block: 2, save: 2}, ult: 6, ultMin: 5, skillMin: 1, actorTotal: true, countOpp: true, digDrain: true, low: 25, lowPct: 20, exh: 7, zeroPct: 50, sticky: false},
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
  bondBuffsStay: true,        // 4.63.250: one-off buffs of a bond stay after a member left (Garena captures, no removal message)
  bondsEndOnExit: true,       // a bond stops while one of its members is off the court (the test video 03.11.2026, School Festival)
  gallery: 10000,             // Player Gallery: the account's Collection Value (0 to 10000); its reward steps give flat basic stats by position (HFH.applyGallery, 4.63.101)
  training: true,             // training stats from the game files (HFH.TRAIN, 4.63.100); SP cards without data keep the estimate HFH.TRAINING
  maxSubs: 4,
  autoSwitchPct: 30,          // Auto-Wechsel (the game's Auto Switch): a player on the court is replaced below this share of his max stamina (%)
  rotateOnSideOut: true,      // legacy mode without rotateAll: rotate on regaining service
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
  // 4.63.250 (CALIB 32): the clock after the Garena captures (oppBlock / lastDig: the opponent's block against our attacks and
  // its failed dig on our scoring attack take time too); saved rules with the old clock defaults get the new ones
  if (v < 32 && cc.korRecvMinCd == null) cc.korRecvMinCd = 3;
  if (v < 32) { if (cc.pOppFreeBall == null || +cc.pOppFreeBall === 0.1) cc.pOppFreeBall = C.pOppFreeBall; if (cc.pOppFreeBall1 === undefined) cc.pOppFreeBall1 = C.pOppFreeBall1; }
  if (v < 32 && cc.time && (+cc.time.touch === 1.05 || +cc.time.touch === C.time.touch) && +cc.time.skill === 0.3 && +cc.time.start === 6) cc.time = Object.assign({}, cc.time, C.time);
  // 4.63.252 (CALIB 33): setter with a ready set skill before the highest Set; the opponent's failed dig costs stamina
  if (v < 33) { for (const k of ['setSkillFirst', 'setterCdOnly', 'oiR2Touch', 'koS1Self', 'serveNcFirst']) if (cc[k] == null) cc[k] = true; if (cc.stamina && cc.stamina.digDrain == null) cc.stamina = Object.assign({}, cc.stamina, {digDrain: true}); }
  // 4.63.274 (CALIB 34): morale per touch / point from the game; saved rules with the old fitted defaults get the new ones
  if (v < 34 && cc.awakening) {
    const a = Object.assign({}, cc.awakening), d = HFH.defaultCC().awakening;
    if (+a.gainTouch === 2.4 && +a.gainSkill === 3.6 && +a.gainPoint === 9.6) Object.assign(a, {gainTouch: d.gainTouch, gainSkill: d.gainSkill, gainPoint: d.gainPoint});
    if (a.gainLose == null) a.gainLose = d.gainLose;
    cc.awakening = a;
  }
  // 4.63.301 (CALIB 35): the 10 table rules of 4.63.300 are on (the user 13.12.2026); rules saved while they were off get them on
  if (v < 35) for (const k of ['osS2Cd', 'hiS2Cd', 'lvS2Cd', 'giS2Cd', 'keMemTable', 'tsMemTable', 'opMemTable', 'ennoMem', 'uaBondGl', 'bbBondTurns']) cc[k] = true;
  // 4.63.302 (CALIB 36): Korai S3 as in the December Global CC captures (rules korS3R4, korS3R1)
  if (v < 36) for (const k of ['korS3R4', 'korS3R1']) if (cc[k] == null) cc[k] = true;
  // 4.63.305 (CALIB 37): Korai S3 by his place in the lineup (rule korS3Pos1)
  if (v < 37 && cc.korS3Pos1 == null) cc.korS3Pos1 = true;
  // 4.63.307 (CALIB 38): Komori WB S2/S3 one random debuff, Sakusa WB [Self-Discipline] once per debuff (rules koRandomType, sakSdOnce)
  if (v < 38) for (const k of ['koRandomType', 'sakSdOnce']) if (cc[k] == null) cc[k] = true;
  // 4.63.308 (CALIB 39): Aone (Blazing Beach) S3 [Lock Down] every rally (rule aoS3Round)
  if (v < 39 && cc.aoS3Round == null) cc.aoS3Round = true;
  // 4.63.310 (CALIB 40): numbers as in the game table, checked with captures
  if (v < 40) for (const k of ['m2704Stack', 'm2704Tech', 'hoS3Nc', 'hjR2Table', 'hjS1Nc', 'njS1Max', 'saS1Nc', 'oiS2Nc']) if (cc[k] == null) cc[k] = true;
  // CALIB 41: Hinata (Jazz) R4 as the game table (rule hjR4Tab); rules saved while it was off get it on
  if (v < 41) cc.hjR4Tab = true;
  // CALIB 42 (4.63.311): Iwaizumi (School Festival) S4 buffs count for the same receive (rule iwS4Now)
  if (v < 42) cc.iwS4Now = true;
  // CALIB 43 (4.63.312): block and receive on auto as the game's order; saved rules follow (older steps above set the coin flips)
  if (v < 43) { cc.pickSkillFirst = true; cc.blockUltRand = false; cc.blockLeadNear = 0; }
  // CALIB 44 (4.63.313): Coach Ukai cuts every Ult of his target, Shirabu (Blazing Beach) S4 buffs count for the same set
  if (v < 44) { cc.ukaiAllUlts = true; cc.shS4Now = true; }
  // CALIB 45 (4.63.314): the two awakening rules, and the block values of the captures unless somebody had set his own
  if (v < 45) {
    cc.awakenWait = true; cc.awakenTouchOnly = true;
    const old = {blockHit1: 0.95, blockHit2: 0.95, blockKill: 0.24, blockKill1: 0.074, blockBack: 0, blockBack1: 0.227};
    for (const k in old) if (cc[k] == null || +cc[k] === old[k]) cc[k] = C[k];
  }
  // CALIB 46 (4.63.315): Futakuchi R2 only with his Jump Serve skill
  if (v < 46) cc.fuR2Serve = true;
  // CALIB 47 (4.63.316): skills need stamina
  if (v < 47) cc.exhNoPassive = true;
  // CALIB 48 (4.63.318): the pause after a point after the uploads of other players; an own value stays
  if (v < 48 && cc.time && +cc.time.rallyBreak === HFH.RALLY_BREAK_OLD) cc.time = Object.assign({}, cc.time, {rallyBreak: C.time.rallyBreak});
  // CALIB 49 (4.63.319): Aone (Blazing Beach) S2 raises the cooldown of the opponent's Set skills (Peak)
  if (v < 49) cc.aoS2OppSetCd = true;
  // CALIB 50 (4.63.320): Kageyama (UR) S4 raises the running cooldowns of the opponent's front-row Block skills (Peak)
  if (v < 50) cc.kgS4OppBlockCd = true;
  // CALIB 51 (4.63.321): the debuff marks follow the game version, Kurosu's Awareness cut is a debuff in JP
  if (v < 51) { cc.debuffSrv = true; cc.kurDebuff = true; }
  // CALIB 52 (4.63.323): the proven differences between Global and the texts, collection bonds by game version
  if (v < 52) for (const k of ['glKagS3', 'glIzaS1', 'glAkaS3', 'glYamS3', 'glNoyaMem', 'glWinterBond', 'collOut']) cc[k] = true;
  // CALIB 53 (4.63.324): a forced block touch stays a touch, Tsukishima (Practice) R4 with every Ult block
  if (v < 53) { cc.noLossTouch = true; cc.ts41R4Every = true; }
  // CALIB 54 (4.63.326): three proven counting rules and Yamaguchi's (Halloween) left-over [Effort] stacks in JP
  if (v < 54) for (const k of ['fuAsS3Tab', 'sfMemSelf', 'jazzHinata', 'yaS3Keep']) cc[k] = true;
  // CALIB 55 (4.63.327): ten rules and eleven second halves of memories that the captures of Global and Japan show
  if (v < 55) for (const k of ['perfectReal', 'freeNoCatch', 'rotateAll', 'sfBondNext', 'wsBondStay', 'm215201Left', 'yaEffOpp', 'bbBondOne', 'pcInspStay', 'leR2Stay',
    'm235801Set', 'm221311Ult', 'm235902Str', 'm231201Tempo', 'm245101Two', 'm235003Pers', 'm235202Fire', 'm232707Low', 'm222606Wall', 'm215304Next', 'm225305Debuff']) cc[k] = true;
  // CALIB 56: a substitution behind the libero no longer depends on the incoming role.
  delete cc.subBehindLiberoOtherRole; delete cc.subBehindLibero;
  // CALIB 57 (4.63.330): the Term-End stacks stay after a member has left the court
  if (v < 57) cc.teStay = true;
  // CALIB 58 (4.63.331): memory 215201 gives no extra ATK Technique in the lasting awakening until a capture shows it
  if (v < 58) cc.m215201Perm = false;
  // CALIB 59 (4.63.332): Shirabu BB's exit buff from R1 again (captures of 29.12.2026). A step set by hand (4) stays
  if (v < 59 && cc.shR4From === 2) cc.shR4From = 1;
  // CALIB 60 (4.63.333): Atsumu's (UR) +3 % Set per [Precision] from R1 (one Global capture)
  if (v < 60) cc.auR4From = 1;
  // CALIB 61 (4.63.334): four more proven rules (the user, 31.12.2026)
  if (v < 61) for (const k of ['freeForm8', 'oiS1All', 'boR2Start', 'boR4Debuff', 'kmR2Court']) cc[k] = true;
  // CALIB 62 (4.63.335): Kuroo (Fireworks Festival) S1 without the power bonus that never arrives in the game
  if (v < 62) cc.kuS1Power = false;
  // CALIB 63 (4.63.336): 25 rules from the replay of captured matches, Club Contest only (the user, 31.12.2026)
  if (v < 63) for (const k of ['kjDomHalf', 'korS1Won', 'aoneMemLead', 'stActor', 'korS3Cd', 'korR2Own', 'freeTouch', 'koR4Free', 'fuAnyBlock', 'fuS3Team', 'fuS3Order', 'korS1Free', 'korS1Block', 'coachPaPct', 'coachPaBlock', 'leAceEach', 'm251101Own', 'schoolStart', 'oppSchoolSkills', 'hiS3Free', 'hiS3Exh', 'coachPaLead', 'exhNow', 'kmS3Exh', 'oppQuickSchool']) cc[k] = true;
  // CALIB 64 (4.63.337): 31 rules of the error search, Club Contest only (the user, 01.01.2027)
  if (v < 64) for (const k of ['kuR2Rally', 'kuR2Mark', 'blockDig', 'blockCarry', 'fgOwn', 'kgFiwStart', 'kgR4Nc', 'kgS3Round', 'seHeal', 'kgS2Start', 'shExitPre', 'boShortBonus', 'shFillSet', 'm215701Side', 'm212510Free', 'iriNow', 'oiTempoStart', 'leAceNc', 'oiLeadLate', 'kuS4Nc', 'kuR2Early', 'm231610Nc', 'kgR2Once', 'paHealFirst', 'iwR2All', 'suR2Free', 'paO4Once', 'yaS3End', 'kiR4Bond', 'tiredNow', 'leR2Both']) cc[k] = true;
  // CALIB 65 (4.63.338): two rules about the start of the awakening, Club Contest only (the user, 01.01.2027)
  if (v < 65) for (const k of ['iwR2Start', 'awakenFirst']) cc[k] = true;
  // CALIB 66 (4.63.339): 17 rules from the worst captured matches on, awakenFirst off again, Club Contest only (the user, 01.01.2027)
  if (v < 66) { for (const k of ['shR4First', 'tsDefFull', 'tsS1Start', 'tsNoTempo', 'kjDump', 'exhBonus', 'psDump', 'omS1Enter', 'omR2Late', 'm235501Sec', 'm210004', 'm230002', 'm240004', 'm250002', 'm250004', 'kiFreeCrit', 'arS1Cost']) cc[k] = true; cc.awakenFirst = false; }
  // CALIB 67 (4.63.340): Tanaka (SSR) makes his first point by himself, two rules around the start of the awakening, Club Contest only (the user, 01.01.2027)
  if (v < 67) for (const k of ['taR4Auto', 'awBlockRec', 'iwR2Point']) cc[k] = true;
  // CALIB 68 (4.63.341): no point before the 4th net crossing, then the result of the set decides, weaker receives and sets in rally 1; Club Contest only (the user, 02.01.2027)
  if (v < 68) for (const k of ['spNc4', 'blkNc4', 'lvlPoint', 'r1Level']) cc[k] = true;
  // CALIB 69 (4.63.342): nine rules found in the captures of 01.01.2027; Club Contest only (the user, 02.01.2027)
  if (v < 69) for (const k of ['teLevRec', 'leCopyFull', 'kmS3Rec', 'rq4Now', 'kmServeOnce', 'korS4Exact', 'oppKinBlock', 'm215701First', 'oiTempoServe']) cc[k] = true;
  // CALIB 70 (4.63.343): Korai's S1 and S3, Oikawa's S1 at a free ball, free balls to the back row; Club Contest only (the user, 02.01.2027)
  if (v < 70) for (const k of ['korS1Full', 'korS1Third', 'korS3Stay', 'oiFreeTempo', 'freeBack']) cc[k] = true;
  if (v < 71) for (const k of ['setterS', 'blkLate', 'lvlNew', 'drainSchool', 'serveRec', 'yaRecvNow', 'recLoss1']) cc[k] = true;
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
// Rule perfectReal: how our touches end. Shares of the levels 3, 4 and 5: a receive at 3 or 4 is NORMAL, at 5 PERFECT; a set at 3 is BAD, at 4 NORMAL, at 5
// (5 and 6 of the game) PERFECT. serve = receive of a serve, thru / touch = receive of an attack that our block missed / touched, free = receive of a free
// ball, set3 set4 set5 = the set after a receive of that level, save = what follows a save. cc: 149 Club Contest captures of teams with a mean set
// from 100,000 on (receives of the teams from 212,000 on); duel: 417 matches against players and 44 Peak matches (receives come from the match script)
HFH.TOUCH_LEVEL = {
  cc: {serve: [0.11, 0.32, 0.57], thru: [0.05, 0.12, 0.83], touch: [0.13, 0.40, 0.47], free: [0.18, 0.06, 0.76],
    set3: [0.74, 0.26, 0], set4: [0.09, 0.14, 0.77], set5: [0, 0.03, 0.97], save: [0.11, 0.89, 0]},
  cc1: {serve: [0.11, 0.32, 0.57], thru: [0.41, 0.13, 0.46], touch: [0.35, 0.31, 0.34], free: [0.04, 0.09, 0.87],
    set3: [0.49, 0.51, 0], set4: [0.09, 0.18, 0.73], set5: [0, 0.09, 0.91], save: [0.67, 0.33, 0]},
  // rule lvlNew: 110 Club Contest captures (43 older, 67 of 01.01.2027), rally 1 and from rally 2 on; what is not listed stays (serve and save: under 21 cases)
  new1: {set4: [0.21, 0.15, 0.64]},
  // late: the receive of an opponent's attack from the 4th crossing on (272 and 15 cases), before that 213 and 76
  new2: {thru: [0.08, 0.26, 0.66], touch: [0.08, 0.41, 0.51], thruLate: [0.01, 0.03, 0.96], touchLate: [0, 0.87, 0.13], free: [0.03, 0.14, 0.83], set3: [0.41, 0.59, 0], set4: [0.05, 0.13, 0.82], set5: [0, 0.03, 0.97]},
  duel: {free: [0.43, 0.07, 0.50], set3: [0.55, 0.45, 0], set4: [0.06, 0.16, 0.78], set5: [0, 0.10, 0.90], save: [0.11, 0.89, 0]}
};
// rule oppBlkBack: share of our held spikes of level 3 and 4 that the opponent's block stops (27 of 82, 26 of 123; level 5 and 6: 0 of 892), and what our
// save does with the ball in rally 1 and later: lost, back over the net, kept for a set (24 and 22 cases in captures of teams with a mean set from 100,000 on)
HFH.OPP_BLOCK = {share: [0.33, 0.21], first: [0.58, 0.13, 0.29], later: [0, 0.27, 0.73]};
// rule lvlPoint: how often a spike of level 3, 4, 5 scores from the 4th crossing on, in rally 1 and later (53 captures)
HFH.LVL_POINT = {first: [0, 0.36, 0.91], later: [0, 0.78, 0.987]};
// Did this touch end PERFECT? With the rule by its result, without it when it is critical. Effects that count results listen to touchEvt: the result
// of a receive and of a block is only known at the end of the touch
HFH.isPerfect = (sim, a) => a ? (sim.cc.perfectReal ? a.quality === 'PERFECT' : !!a.crit) : false;
HFH.touchEvt = sim => sim.cc.perfectReal ? 'touchEnd' : 'action';
// "is guaranteed to be PERFECT" (game data: buff type 3 changes the result, type 19 makes the hit critical)
HFH.forcePerfect = (sim, a) => { if (sim.cc.perfectReal) a.perfect = true; else a.forceCrit = true; };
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

// Rule exhNoPassive (on since 4.63.316). Game table `skill`, column RemainEnergy (Global tables of 18.12.2026): the stamina the
// owner needs for a skill to trigger, passive skills too. With less the skill does not trigger; what is already set stays. Replay of
// 48 CC captures: 0 of 320 counter cases. The core does not know its effects by skill number, so this is an approximation per card and
// slot: `frei` lists the slots of a card whose rows all need no stamina (they keep working at 0), every other slot of a card that
// starts the rally at 0 is off. `mem`: memories with a need (follow their wearer). `bond`: bonds with a need (each member counts for
// himself). Coaches and potential sets are not touched.
// Rule debuffSrv (4.63.321). Game table `buff`, column BuffType2 = 1: the buff is a debuff (what removes debuffs takes it, what looks
// for a debuff sees it). Japan raised the marks from 123 to 235 with its update of 26.11.2026; Global (tables of 18.12.2026) still has
// the 123 (list of both: the project's DEBUFF-MARKEN-JP-GLOBAL of 22.12.2026; target and effect of each buff read from the skill
// rows of the JP tables). HFH.DEBUFF_JP: the buffs a kit puts on its OWN players that only the JP table marks, by their key in the
// core -> buff number in the game. All of them are cuts a card takes for a bonus; the bonus is never a debuff and stays.
//   Not in the table, because the core holds them as a state and not as a buff: Bokuto (UR) Down Mode 17043121 and Bokuto (Blazing
//   Beach) [Unstable] 52013111 (type 16, no skills), Ushijima (Blazing Beach) Power -50 % in the Awakening 52043121 (his passive
//   52045411 would take it at the next rally start), Kita (Fireworks Festival) 53041131 (type 30, meaning unknown).
//   Marks on the opponent: the core's marks on the opponent (sim.oppDebuff) all count as debuffs as before; none of them belongs to a
//   buff that only Global marks (Tanaka 1105 S3, Kyotani 1216 S4/R2, Aone Practice 1537 S1, Komi 1711 S1 set no mark in the core).
HFH.DEBUFF_JP = Object.assign(Object.create(null), {
  omS1a: 27111131,   // Osamu Miya (UR) S1: Awareness cut for ATK Technique
  hsR4a: 50015413,   // Shoyo Hinata (Sakura) R4: Awareness cut for Strength
  kiR4a: 53045411,   // Shinsuke Kita (Fireworks Festival) R4: Awareness cut of the players on the court for Strength
  teS1r: 56011123,   // Satori Tendo (Winter Break) S1: Reflex cut for Spirit
  teS3c: 56013121,   // Satori Tendo (Winter Break) S3: Awareness -10 per critical, up to 6 stacks
  teS4d: 56014122,   // Satori Tendo (Winter Break) S4: his Block Ultimate's cooldown +2 per use (the kit sets this mark itself)
  kuS1d: 54011131    // Akira Kunimi (Sports Festival) S1: maximum stamina -10 per rally end (the kit sets this mark itself)
});
HFH.DEBUFF_JP_CARDS = {5604: 1, 5605: 1, 5703: 1, 5704: 1};   // the cards of the JP update of 26.11.2026 that Global does not have yet
HFH.debuffJpTeam = function (team) {
  if (!team) return false; const ps = [...Object.values(team.slots || {}), team.libero, ...(team.bench || [])];
  return ps.some(q => q && HFH.DEBUFF_JP_CARDS[q.id]);
};
// Rule exhNow (4.63.336): the stamina is asked when a skill goes off, not at the start of the rally (captures 31.12.2026: with 0 stamina at that
// moment 158 effects with a condition are missing, 20 are rarer, 10 go on). What is already set stays. The stamina before the costs of
// the contact counts. EXH_ROW = effects whose own row has no such condition (RemainEnergy 0) although the slot has one.
HFH.EXH_BONUS = new Set([5902, 1527]);
HFH.EXH_ROW = new Set(['5501oiR2t', '5702hiruR4b', '5801kmS1', '5801kmS3', '5102suS1r', '5102suS1b', '5701korS1', '5701korS1u', '5402koS1set', '5402koS1set2']);
HFH.BLOCK_LATE = {first: {kill: 0.03, touch: 0.33}, later: {kill: 0.29, touch: 0.052}, school: {'Aoba Johsai': 0.24, Inarizaki: 0.4}};   // rally 1 and later; touch: share of what is no point; school: points from rally 2 on against that school (50 of 207, 48 of 120; all others 51 of 176)
HFH.REC_LOSS1 = {skill: 3 / 48, early: 1 / 15, late: 10 / 30};   // rule recLoss1: lost receives in rally 1 with a receive skill, without one before and from the 4th net crossing on (61 captures that went on); critical receives are lost as well (5 of 47)
HFH.SERVE_SLOT = {1: 7, 2: 12, 3: 1, 4: 3, 5: 4, 6: 1};   // rule serveRec: receives of the opponent's serve in rally 2 by slot
HFH.FREE_SLOT = {1: 30, 5: 67, 6: 63};
// rule drainSchool: share of the school's spikes, first = its first real attack in rally 1 and 2 (60 of 89; others 38 of 268); Karasuno 5 of 25 in 2 matches
HFH.OPP_DRAIN = {'Aoba Johsai': {first: 0.67, p: 0.14, n: 10}, Karasuno: {first: 0.2, p: 0.2, n: 5}};
HFH.OPP_QUICK = {'Aoba Johsai': 0.03, Fukurodani: 0.12, 'Date Kogyo': 0.2, Inarizaki: 0.27};
// the school of the Club Contest opponent (cc.oppSchool) counts only when it fits the chosen specialty and not in a Specialty Trial
HFH.SCHOOL_SPEC = {Karasuno: 'quick', 'Aoba Johsai': 'power', Nekoma: 'receive', 'Date Kogyo': 'block', Shiratorizawa: 'power', Fukurodani: 'power', Johzenji: 'power', Inarizaki: 'quick'};
HFH.oppSchoolOf = cc => { const s = cc.oppSchool || '', w = cc.oppSpecialty; return s && cc.mode !== 'st' && (!w || w === 'always' || w === 'none' || w === HFH.SCHOOL_SPEC[s]) ? s : ''; };
HFH.EXH_TAB = (() => {
  const G = {S3: [5301], 'S1/S3': [1512], 'S1/S3/R2/R4': [1101, 1204, 1507, 2606, 2701, 5003], 'R2/R4': [1103, 1134, 1135, 1201, 1216, 1234, 1311, 1536, 1603, 1610, 1612, 1614, 1702, 1703, 1705, 1707, 1711, 2605, 2707, 2711, 5101, 5102, 5601],
    'S3/R2/R4': [1104, 1704, 2202, 2203, 5201, 5203, 5401, 5503], R4: [1105, 1106, 1111, 1133, 1140, 1141, 1202, 1203, 1207, 1331, 1537, 3202], 'S1/S2/S3/R4': [1110], 'S3/R4': [1131, 1304, 1608, 2510, 5202],
    R2: [1139, 1212, 1246, 1301, 1302, 1303, 1305, 1557, 2201, 2513], 'S2/S3/R2': [1506], 'S1/R4': [1527, 1604], 'S1/R2/R4': [2704]};
  const frei = {}, mem = {}, bond = {};
  for (const k in G) for (const id of G[k]) frei[id] = k.split('/');
  for (const id of [212301, 215206, 215304, 215306, 215505, 225103, 225305, 225702, 225802, 225901, 226001, 226101, 226102, 235205, 235402, 235802, 235902, 245303, 245903, 255204, 255603, 256002]) mem[id] = true;
  for (const id of [1121, 1184, 1187, 1204, 1210, 1228, 1241, 1244, 1250, 1251, 1254, 2451, 2471]) bond[id] = true;
  return {frei, mem, bond};
})();

// the table a match plays with (rule exhTab: false = every slot of an exhausted card is off, an object = that table)
HFH.exhTabOf = cc => cc.exhTab === false ? null : (cc.exhTab && typeof cc.exhTab === 'object' ? cc.exhTab : HFH.EXH_TAB);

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
HFH.skillLvOf = (ch, sk, k) => { const mx = HFH.skillMaxOf(ch)[k]; const v = sk && sk[k] != null ? Math.round(+sk[k]) : mx; return Math.max(0, Math.min(mx, v || 0)); };
HFH.skillSum = (ch, sk) => ['S1', 'S2', 'S3', 'S4'].reduce((a, k) => a + (ch && ch.skills && ch.skills[k] ? HFH.skillLvOf(ch, sk, k) : 0), 0);
HFH.resFromSkills = (ch, sk) => { const n = HFH.skillSum(ch, sk); return HFH.resRule(ch && ch.rarity).need.filter(t => n >= t).length; };

// A team from outside (text import, short link, team link, community, an older version) can lack a part or hold a card this version does
// not know yet, or a text where a number belongs. Up to 4.63.322 the pages drew and saved it as it came: the page failed while drawing and
// stayed empty on every later start. Cleans the team in place and returns it (null when it is no team at all); a valid team stays exactly
// as it is. Test: test/clean_team.js
HFH.cleanTeam = (D, T) => {
  const obj = x => !!x && typeof x === 'object' && !Array.isArray(x);
  if (!obj(T)) return null;
  const text = (o, d) => { for (const k of Object.keys(o)) { const v = o[k];
    if (/[<>"`]/.test(k)) delete o[k];
    else if (typeof v === 'string') { if (/[<>"`]/.test(v)) o[k] = v.replace(/[<>"`]/g, ''); }
    else if (v && typeof v === 'object') { if (d > 10) o[k] = null; else text(v, d + 1); } } };
  text(T, 0);
  const on = p => obj(p) && !!D.charById[p.id];
  const whole = (o, k, lo, hi) => { const v = o[k]; if (v == null || (Number.isInteger(v) && v >= lo && v <= hi)) return; const n = Math.round(+v); if (n === n) o[k] = Math.max(lo, Math.min(hi, n)); else delete o[k]; };
  if (!obj(T.slots)) T.slots = {};
  for (const k of Object.keys(T.slots)) if (T.slots[k] && !on(T.slots[k])) delete T.slots[k];
  if (T.libero && !on(T.libero)) T.libero = null;
  if (!Array.isArray(T.bench)) T.bench = []; else if (!T.bench.every(on)) T.bench = T.bench.filter(on);
  if (T.subs != null) { if (!Array.isArray(T.subs)) T.subs = []; else if (!T.subs.every(obj)) T.subs = T.subs.filter(obj);
    for (const s of T.subs) { whole(s, 'afterRally', 0, 99); for (const k of ['out', 'in']) if (s[k] != null && typeof s[k] !== 'number') s[k] = +s[k] || null; } }
  for (const k of ['priority', 'opening']) if (T[k] != null && !Array.isArray(T[k])) T[k] = [];
  for (const k of ['coach', 'serveSub']) if (T[k] != null && !obj(T[k])) T[k] = null;
  if (T.coach && T.coach.pas != null && !Array.isArray(T.coach.pas)) T.coach.pas = [];
  for (const p of [...Object.values(T.slots), T.libero, ...T.bench]) if (p) {
    whole(p, 'lv', 1, 80);
    for (const k of ['skill', 'memory', 'pot']) if (p[k] != null && !obj(p[k])) p[k] = null;
    if (p.skill) for (const k of ['S1', 'S2', 'S3', 'S4']) whole(p.skill, k, 0, 5);
    if (p.memory) { whole(p.memory, 'lv', 1, 5); whole(p.memory, 'level', 1, 80); }
  }
  return T;
};

// lineup specialty from the 7 starters (libero counts for receive only). Without a match, so the Peak match can ask for both
// teams' specialties before kick-off (it built a whole match for each up to 4.63.322)
HFH.lineupSpec = (D, T, cc) => {
  const cnt = {power: 0, block: 0, quick: 0, receive: 0}, S = T.slots || {};
  for (const cfg of [S[1], S[2], S[3], S[4], S[5], S[6], T.libero]) {
    const ch = cfg && cfg.id ? D.charById[cfg.id] : null;
    if (ch) for (const x of ch.specialty) { const s = x.toLowerCase(); if (cnt[s] != null) cnt[s]++; }
  }
  // Specialties that reach their tag count are candidates. Only one is used: by default the most numerous,
  // and before kick-off the team can switch to another candidate (game screens 30.10.2026).
  const need = k => k === 'receive' ? 5 : 4;
  const active = ['power', 'quick', 'block', 'receive'].filter(k => cnt[k] >= need(k));
  const opp = cc.oppSpecialty || 'always';
  const counters = k => opp === 'always' || HFH.COUNTERS[k] === opp;
  let best = null;
  if (T.specialty && T.specialty !== 'auto' && active.includes(T.specialty)) best = T.specialty;
  else {
    // "auto" = the sensible choice: a candidate that counters the opponent, otherwise the most numerous one
    const pool = cc.counter !== false && active.some(counters) ? active.filter(counters) : active;
    for (const k of pool) if (!best || cnt[k] > cnt[best]) best = k;
  }
  return {cnt, need, active, opp, counters, best};
};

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
  P(slot, i) { const c = this._P || (this._P = {}), a = c[slot] || (c[slot] = []); const v = a[i]; return v !== undefined ? v : (a[i] = this.P0(slot, i)); }   // the levels are fixed in a match
  P0(slot, i) {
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
  maxCd() { let v = this.baseCd; for (const m of this.cdMods) v += m.v; return Math.max(this.minCd ? this.minCd() : 0, v); }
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
    this.cc = Object.assign(HFH.defaultCC(), cc || {});
    for (const k of ['time', 'awakening']) if (!this.cc[k]) this.cc[k] = HFH.defaultCC()[k];   // an imported rule set can hold null
    // 4.63.245: the data of the game version the team plays in (HFH.regionData: Global or JP values)
    this.D = HFH.regionData ? HFH.regionData(data, team, this.cc) : data; this.jp = !!(this.D && this.D.jp);
    // 4.63.321: the match plays with the debuff marks of the JP buff table (rules debuffSrv, kurDebuff): a JP match, or "Global
    // Zukunft" with a card of the JP update of 26.11.2026 in the team (the marks came as one package with those cards)
    this.debJp = this.jp || (!!(this.D && this.D.glf) && HFH.debuffJpTeam(team));
    if (this.cc.mode === 'st') { this.cc.oppSpecialty = HFH.COUNTERS[this.cc.stTrial] || 'power'; this.cc.speed = 1; }
    this.timeScale = 1.2 / (+this.cc.speed || 1.2);
    this.rng = mulberry32(seed || 1); this.seed0 = seed || 1; this.opts = opts || {};
    this.log = []; this.logOn = !!(opts && opts.log);
    // where a buff comes from (for the buff list in the match): set while the kits, memories, sets, bonds and the coach
    // are applied and while their event handlers and skill callbacks run
    this.regSrc = null; this.curSrc = null;
    this.handlers = {}; this.auras = []; this.time = 0; this.score = 0; this.rally = 0; this.ncTotal = 0; this.ncRally = 0;
    this.blockStats = {n: 0, kill: 0, back: 0, touch: 0, miss: 0, first: 0, firstHit: 0, later: 0, laterHit: 0}; this.blocksThisRally = 0; this.firstBlockHit = false;
    this.points = {us: 0, opp: 0}; this.subsUsed = 0; this.subsDone = new Set();   // the plan's subs already made (kept here, the caller's team stays as it is)
    this.rotated = false; this.rotatePending = false; this.firstPointDone = false; this.finisherScored = false; this.spikesThisMatch = 0; this.spikesThisRally = 0; this.oppAtkRally = 0;
    this.morale = 0; this.awakening = 0; this.permanentAwakening = false; this.bossUltSum = 0;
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
    if (evt === 'turnStart') this.exhStart();   // CC and Peak: a rally begins with this event
    // the end of a receive, block or touch belongs to that touch: the stamina before its costs counts there too (exhNow)
    if (this.cc.exhNow && ev && !this._exhVor && (evt === 'receiveEnd' || evt === 'touchEnd' || evt === 'blockEnd')) { const x = evt === 'touchEnd' ? ev : evt === 'receiveEnd' ? ev.a : (ev.acts || [])[0]; if (x && x.exhVor) { this._exhVor = x.exhVor; try { return this.emit(evt, ev); } finally { this._exhVor = null; } } }
    const hs = this.handlers[evt]; if (!hs) { if (evt === 'turnStart') this.startDone(); if (evt === 'turnEnd') { this.emit('endCheck', ev); this.emit('endDone', ev); } return; }
    const prev = this.curSrc;
    const mb = !!this.cc.memBench;
    for (let i = 0, n = hs.length; i < n; i++) { const h = hs[i];   // handlers added meanwhile do not run in this event
      // a memory works only while its wearer is on the court (rule memBench off, 05.11.2026)
      // (11.11.2026, the tester: stacks already gained from the memories of Daichi (SSR), Futakuchi (After-School) and Bokuto (UR)
      // stay after their wearer leaves the court: handlers marked memStay go on, they only use the stacks and gain none)
      if (!mb && h.src && h.src.kind === 'mem' && h.src.p && !h.src.p.onCourt && !h.fn.memStay) continue;
      this.curSrc = h.src || prev; h.fn(ev || {}, this);
    }
    this.curSrc = prev;
    if (evt === 'turnStart') this.startDone();
    if (evt === 'turnEnd') { this.emit('endCheck', ev); this.emit('endDone', ev); }   // behind the 'turnEnd' of every card: first the checks of the values (TimePoint 7), then what ends with the rally
  }
  // 'startDone' comes when the 'turnStart' of every team is through: in the Club Contest right after it, in Peak after the second team's
  // (both teams count the same rallies). For what the game's table puts behind the other effects of the rally start (TriggerOrder 1)
  startDone() { const o = this.other; if (!o || !o.handlers) this.emit('startDone', {}); else if (o.rally === this.rally) { o.emit('startDone', {}); this.emit('startDone', {}); } }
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
    const {cnt, need, active, opp, counters, best} = HFH.lineupSpec(D, T, this.cc);
    this.specCount = cnt;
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
    this.withSrc({kind: 'coach'}, () => HFH.applyCoach(this)); HFH.applyOppSchool(this); if (HFH.applyCheer) this.withSrc({kind: 'static'}, () => HFH.applyCheer(this));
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
      const ok = rep && [5, 6].includes(li.slot);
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
  // rule exhNoPassive: who STARTS the rally with 0 stamina. Taken at the start of the rally, not when a stat is first read in it
  // (up to 4.63.322: then a card that ran dry during the rally could count as empty, and the breakdown, which reads more stats,
  // changed the result of the match)
  exhStart() { this._exhR = this.rally; for (const q of this.players) q.exh0 = q.stamina <= 0; }
  exhLeer(q, jetzt) { return jetzt && this.cc.exhNow ? (this._exhVor ? this._exhVor.has(q) : q.stamina <= 0) : q.exh0; }
  exhAus(x, ziel, jetzt, key) { if (jetzt && this.cc.exhNow && key && HFH.EXH_ROW.has(key)) return false; const f = x && x.from; if (!f || !this.cc.exhNoPassive) return false; const E = HFH.exhTabOf(this.cc);
    if (this._exhR !== this.rally) this.exhStart();
    if (f.kind === 'kit') { if (!f.p || !this.exhLeer(f.p, jetzt)) return false; if (!E) return true; const fr = E.frei[f.p.id]; if (!fr) return true; const sl = x.src || (f.skill && f.skill.slot) || ''; return !(sl && String(sl).split('/').every(s => fr.includes(s))); }
    if (!E) return false;
    if (f.kind === 'mem') return !!(f.p && this.exhLeer(f.p, jetzt) && f.p.cfg && f.p.cfg.memory && E.mem[f.p.cfg.memory.id]);
    if (f.kind === 'bond') return !!(ziel && this.exhLeer(ziel, jetzt) && E.bond[f.id]);
    return false; }
  modsFor(p, stat) {
    // base: percent of the base value only (static sources such as potentials, collection bonds, resonance, like the in-game Stats Info)
    // flat: fixed values that the match percentages multiply (memory and potential values, cheers, collection, coach);
    // late: fixed values from skills, bonds and other effects in the match, added after the percentages (see statOf)
    let flat = 0, late = 0, pct = 0, mul = 1, base = 0;
    const groups = groupsOf(stat);
    const bit = bitOf(stat), bl = p.buffs;
    for (let i = 0; i < bl.length; i++) { const b = bl[i]; if ((b.sm & bit) === 0) continue; const v = b.val * (b.stacks || 1); if (b.mode === 'flat') { if (b.sf) flat += v; else late += v; } else if (b.mode === 'mul') mul *= v; else if (b.mode === 'base') base += v; else pct += v; }
    const mb = !!this.cc.memBench;
    // 4.63.250: an aura that gives a share of a player's stat (Oikawa (School Festival) R4, Kuroo (School Flag) R4 ...) reads that
    // stat without the other auras of that kind, as the private server does after the Garena captures (skills.py, _copying; ArgsType
    // 13 / 15). Before, two of them in one team read each other without end (stack overflow). An aura is such a copy when the
    // stats are read while it is being worked out (modsFor called with it on top of the stack).
    // 4.63.298: a copy found only inside another copy's reading (its first reading ever) counts 0 there too. Before, it counted the
    // first time only, so the order of the readings changed the result: the match window's breakdown (opts.explain) reads more
    // stats than a plain match and changed its score (Kuroo (School Flag) R4, test/why_explain.js).
    const st = this._aStack || (this._aStack = []);
    if (st.length) st[st.length - 1].copies = true;
    const exhOn = !!this.cc.exhNoPassive, al = aurasOf(this, stat, groups);
    for (let i = 0; i < al.length; i++) { const a = al[i], fr = a.from; if (!(mb || a.bench || !fr || fr.kind !== 'mem' || !fr.p || fr.p.onCourt)) continue;
      if (exhOn && fr) { if (this._exhR !== this.rally) this.exhStart();   // as at the start of exhAus
if (((fr.p && fr.p.exh0) || p.exh0) && this.exhAus(a, p)) continue; }
      if (!a.on(p)) continue; let v;
      if (typeof a.val !== 'function') v = a.val;
      else if (st.length && (a.copies || st.includes(a)) && !(this.flow('leCopyFull') && st.length === 1 && st[0].from && st[0].from.p && st[0].from.p.id === 5802 && !st.includes(a))) v = a.mode === 'mul' ? 1 : 0;
      else { st.push(a); try { v = a.val(p); } finally { st.pop(); } if (st.length && a.copies && !(this.flow('leCopyFull') && st.length === 1 && st[0].from && st[0].from.p && st[0].from.p.id === 5802 && !st.includes(a))) v = a.mode === 'mul' ? 1 : 0; } if (v !== v) v = a.mode === 'mul' ? 1 : 0; if (a.mode === 'flat') late += v; else if (a.mode === 'mul') mul *= v; else if (a.mode === 'base') base += v; else pct += v; }
    if (!this.cc.lateFlat) { flat += late; late = 0; }
    const M = this._mods || (this._mods = {flat: 0, late: 0, pct: 0, mul: 1, base: 0}); M.flat = flat; M.late = late; M.pct = pct; M.mul = mul; M.base = base; return M;   // one object, read at once by the caller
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
    const pS = p.tiredAt != null ? p.tiredAt : p.stamina; let lvl = (exh > 0 ? pS < exh : pS <= 0) ? 2 : pS < S.low ? 1 : 0;
    if (S.sticky !== false) { if (lvl > (p.tiredLvl || 0)) p.tiredLvl = lvl; lvl = p.tiredLvl || 0; }
    const tired = lvl === 2 ? S.zeroPct : lvl === 1 ? S.lowPct : 0;
    // fitted to the game's Stats Info (video 01.11.2026): fixed values from skills come on top after the percentages,
    // and fatigue counts as -20 % (-50 % when exhausted) in the sum of the percentages
    if (this.cc.lateFlat) return Math.max(0, (p.base[stat] * (1 + m.base / 100) + m.flat) * Math.max(0, 1 + (pct - tired) / 100) * m.mul + m.late);
    let v = (p.base[stat] * (1 + m.base / 100) + m.flat) * (1 + pct / 100) * m.mul;
    if (tired) v *= 1 - tired / 100;
    return Math.max(0, v);
  }
  // 4.63.253 (the user: "bei jedem Log-Eintrag ein Pfeil, der aufklappt, welche Buffs auf dem Charakter waren und welche Stats er
  // hatte"): every part of one stat with its source, read like modsFor/statOf (only with opts.explain, the match window). It
  // reads only; the value itself comes from statOf/secOf, so the breakdown can never change a score.
  explainStat(p, stat, sec) {
    const items = [], match = (s) => s === stat || (GROUP[s] && GROUP[s].includes(stat));
    for (const b of p.buffs) if (match(b.stat)) { const v = b.val * (b.stacks || 1); if (!v && b.mode !== 'mul') continue;
      items.push({key: b.key, src: b.src, from: b.from, mode: b.mode === 'flat' ? (HFH.staticFlat(b) ? 'flat' : 'late') : b.mode || 'pct', v, stacks: b.stacks || 1, max: b.max || 0, debuff: !!b.debuff}); }
    const mb = !!this.cc.memBench, st = this._aStack || (this._aStack = []);
    for (const a of this.auras) if (match(a.stat) && (mb || a.bench || !a.from || a.from.kind !== 'mem' || !a.from.p || a.from.p.onCourt) && !this.exhAus(a, p) && a.on(p)) {   // exhAus like modsFor
      let v; if (typeof a.val !== 'function') v = a.val; else if (st.length && (a.copies || st.includes(a)) && !(this.flow('leCopyFull') && st.length === 1 && st[0].from && st[0].from.p && st[0].from.p.id === 5802 && !st.includes(a))) v = a.mode === 'mul' ? 1 : 0; else { st.push(a); try { v = a.val(p); } finally { st.pop(); } if (st.length && a.copies && !(this.flow('leCopyFull') && st.length === 1 && st[0].from && st[0].from.p && st[0].from.p.id === 5802 && !st.includes(a))) v = a.mode === 'mul' ? 1 : 0; }
      if (v !== v || (!v && a.mode !== 'mul') || (a.mode === 'mul' && v === 1)) continue;
      items.push({key: a.key || '', src: a.src || '', from: a.from, mode: a.mode === 'flat' ? (this.cc.lateFlat ? 'late' : 'flat') : a.mode || 'pct', v, aura: true});
    }
    const out = {stat, items, base: sec ? (p.secBase[stat] || 0) : p.base[stat], value: sec ? this.secOf(p, stat) : this.statOf(p, stat)};
    if (!sec) {
      if (this.isAwakened() && (p.onCourt || !this.awakenPctOverride)) out.awaken = this.awakenPctOverride != null ? this.awakenPctOverride : this.cc.awakening.statPct;
      // 4.63.313: the same level as statOf counts with (up to 4.63.312 the explanation only named the malus with the old rule sticky)
      const S = this.cc.stamina, exh = S.exh != null ? +S.exh : 0;
      const pS = p.tiredAt != null ? p.tiredAt : p.stamina; let lvl = (exh > 0 ? pS < exh : pS <= 0) ? 2 : pS < S.low ? 1 : 0;
      if (S.sticky !== false) lvl = Math.max(lvl, p.tiredLvl || 0);
      if (lvl) out.tired = lvl === 2 ? S.zeroPct : S.lowPct;
    }
    return out;
  }
  // one action's value step by step (opts.explain): stat, skill %, extra power with sources, crit, technique, x2, counter,
  // specialty, blockers, other factors and the end value; plus the stamina and the other stats of the player at that moment
  explainAct(a, p, o, x) {
    const sec = n => this.explainStat(p, n, true), srcAt = (arr, i) => arr && arr._src ? arr._src[i] : null;
    const extra = [];
    for (const b of p.buffs) if (b.stat === 'PB' && (!b.filter || b.filter(a))) extra.push({key: b.key, src: b.src, from: b.from, ref: b.ref || a.stat, pct: b.val * (b.stacks || 1), stacks: b.stacks || 1, v: p.stat(b.ref || a.stat) * b.val * (b.stacks || 1) / 100});
    a.bonus.forEach((bo, i) => { const v = bo.flat != null ? +bo.flat : p.stat(bo.ref || a.stat) * bo.pct / 100; if (v === v) extra.push({from: srcAt(a.bonus, i), ref: bo.ref || a.stat, pct: bo.flat != null ? null : bo.pct, v}); });
    const cb = a.crit ? a.critBonus : a.nonCritBonus;
    (cb || []).forEach((bo, i) => extra.push({from: srcAt(cb, i), ref: bo.ref || a.stat, pct: bo.pct, v: p.stat(bo.ref || a.stat) * bo.pct / 100, crit: !!a.crit, nonCrit: !a.crit}));
    const off = a.offense || p.st.defAw, w = {stat: a.stat, st: this.explainStat(p, a.stat), pct: a.pct, extra, crit: a.crit, forceCrit: !!a.forceCrit, noCrit: !!a.noCrit,
      chance: {name: off ? 'Awareness' : 'Reflex', ...sec(off ? 'Awareness' : 'Reflex')},
      critS: {name: a.offense ? 'Strength' : 'Spirit', ...sec(a.offense ? 'Strength' : 'Spirit'), add: a.critStr || 0}, critF: x.critF,
      tech: {name: a.offense ? 'AtkTech' : 'DefTech', ...sec(a.offense ? 'AtkTech' : 'DefTech'), add: a.techAdd || 0},
      pool: a.pool || 0, x2: this.cc.kAll !== false ? 2 : 1, counter: x.counter, spec: x.spec, blockers: x.blockers, mult: a.mult, power: a.power,
      stamina: p.tiredAt != null ? p.tiredAt : Math.round(p.stamina), maxStamina: p.maxStamina, awake: this.isAwakened(), morale: Math.round(this.morale)};
    return HFH.whyPlain ? HFH.whyPlain(this, p, w) : w;
  }
  secOf(p, name) {
    const m = this.modsFor(p, name);
    return ((p.secBase[name] || 0) + m.flat + m.late + m.pct + m.base) * m.mul;
  }
  // rule awBlockRec: the receive after the block that started the awakening (awNew: net crossings at that start)
  awRecvLate() { return (this.actType === 'receive' || !!this.awPick) && this.awNew === this.ncTotal && !!this.cc.awBlockRec; }
  isAwakened() { return !this.awRecvLate() && this.awakeNow(); }
  awakeNow() { return this.permanentAwakening || (this.awakening > 0 && !this.awakenPause); }

  // ------------- buffs
  addBuff(p, key, stat, val, o) {
    o = o || {};
    // a skill switched off (cfg.off) has all its numbers at 0; a value or limit made from 0 / 0 must not reach the stats
    if (typeof val === 'number' && val !== val) val = 0; if (o.max !== undefined && o.max !== o.max) o = Object.assign({}, o, {max: 1});
    const stats = Array.isArray(stat) ? stat : [stat];
    const slot = o.src || !this.slotSrc ? '' : this.slotSrc(o.from || this.curSrc);
    if (this.cc.exhNoPassive && !o.debuff && !o.mark && this.rally > 0 && this.exhAus({from: o.from || this.curSrc, src: o.src || slot}, p, true, ((o.from || this.curSrc || {}).p || {}).id + key)) return;
    // rule debuffSrv (4.63.321): a buff the JP table marks as a debuff counts as one in a match with those marks
    if (!o.debuff && this.debJp && this.cc.debuffSrv && HFH.DEBUFF_JP[key]) return this.addDebuff(p, key, stat, val, o);
    for (const st of stats) {
      let k = key, ki; if (stats.length > 1) { const r = kidOf2(key, st); k = r.k; ki = r.i; } else ki = kidOf(key);
      let b; { const bl = p.buffs; for (let i = 0; i < bl.length; i++) if (bl[i].ki === ki) { b = bl[i]; break; } }
      if (b && b.timers && o.dur) {
        // own: every stack has its own timer (4.63.201); at the limit the oldest stack goes
        for (let i = 0; i < (o.add || 1); i++) if (!(this.cc.ownFull || (/^korS1/.test(key) && this.flow('korS1Full'))) || b.timers.length < (o.max || 1)) b.timers.push(Object.assign({}, o.dur));   // rule ownFull: a full stack takes no new one, the old timers run on
        while (b.timers.length > (o.max || 1)) b.timers.shift();
        b.stacks = b.timers.length; if (o.replace) b.val = val;
      } else if (b) {
        if (o.max) b.stacks = Math.min(o.max, (b.stacks || 1) + (o.add || 1)); else if (o.stackless) b.stacks = 1; else if (o.replace) { b.val = val; }
        if (o.replace) b.val = val;
        if (o.dur) b.exp = Object.assign({}, o.dur);
      } else {
        b = {key: k, stat: st, val, mode: o.mode || 'pct', stacks: o.max ? Math.min(o.max, o.add || 1) : 1, max: o.max || 0, exp: o.dur && !o.own ? Object.assign({}, o.dur) : null,
          timers: o.own && o.dur ? Array.from({length: o.max ? Math.min(o.max, o.add || 1) : 1}, () => Object.assign({}, o.dur)) : null, src: o.src || slot || '', from: o.from || this.curSrc || null, filter: o.filter, ref: o.ref, onExpire: o.onExpire, debuff: !!o.debuff, ki, sm: bitsOf(st), sf: false}; b.sf = HFH.staticFlat(b);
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
  // n of the event: the stacks taken, summed over the entries. A debuff on several stats is kept as one entry per stat
  // (Kita's [Tranquil]: kiTr:Awareness and kiTr:Reflex), so one of its stacks counts once per stat there. m (4.63.307): the same
  // with every debuff counted once, as the game counts it (one buff id, e.g. 53041121 with ModifyTarget [9, 12]).
  debuffBase(b) { const i = b.key.lastIndexOf(':'); return i > 0 && b.key.slice(i + 1) === b.stat ? b.key.slice(0, i) : b.key; }
  removeDebuff(p, key, n) {
    const bs = p.buffs.filter(b => b.debuff && (!key || b.key === key || b.key.startsWith(key + ':')));
    let lost = 0; const per = {};
    for (const b of bs) { const take = n == null ? (b.stacks || 1) : Math.min(n, b.stacks || 1); b.stacks = (b.stacks || 1) - take; lost += take; const base = this.debuffBase(b); per[base] = Math.max(per[base] || 0, take); }
    p.buffs = p.buffs.filter(b => !(b.debuff && b.stacks <= 0));
    if (lost > 0) this.emit('debuffLost', {p, key, n: lost, m: Object.values(per).reduce((a, b) => a + b, 0)});
    return lost;
  }
  // n stacks of ONE of the player's debuffs, picked at random (game: RemoveRandomTypeBuff; RemoveAllTypeBuff = removeDebuff with
  // no key). Without a debuff nothing happens and no random number is drawn.
  removeRandomDebuff(p, n) {
    const bases = [...new Set(p.buffs.filter(b => b.debuff && (b.stacks || 1) > 0).map(b => this.debuffBase(b)))];
    return bases.length ? this.removeDebuff(p, bases.length > 1 ? this.pick(bases) : bases[0], n) : 0;
  }
  hasDebuff(p) { return p.buffs.some(b => b.debuff && (b.stacks || 1) > 0); }
  stacks(p, key) { const ki = kidOf(key), bl = p.buffs; for (let i = 0; i < bl.length; i++) if (bl[i].ki === ki) return bl[i].stacks || 1; return 0; }
  removeBuff(p, key) { const L = p.buffs, k = key + ':'; for (let i = 0; i < L.length; i++) if (L[i].key === key || L[i].key.startsWith(k)) { p.buffs = L.filter(b => b.key !== key && !b.key.startsWith(k)); return; } }
  // power bonus: +val% of `ref` stat to matching actions
  addPB(p, key, val, o) { this.addBuff(p, key, 'PB', val, Object.assign({ref: o && o.ref}, o)); }
  // the slot a kit's player read last (kits_base.js, only with opts.slotTrack / opts.explain): the source label of a new buff
  slotSrc(f) { if (!f || f.kind !== 'kit' || !f.p || !f.p._lastSlot) return ''; const s = f.p._lastSlot; f.p._lastSlot = ''; return s; }
  aura(def) { if (!def.from) def.from = this.curSrc || this.regSrc || null; this.auras.push(def); return def; }
  tick(kind) {
    for (const p of this.players) {
      const arr = p.buffs, n = arr.length; let out = null;   // a new list only when a buff ran out
      for (let i = 0; i < n; i++) { const b = arr[i]; let keep = true;
        if (b.timers) { let any = false; for (const t of b.timers) if (t[kind] != null) { t[kind] -= 1; if (t[kind] <= 0) any = true; } if (any) b.timers = b.timers.filter(t => !(t[kind] != null && t[kind] <= 0)); b.stacks = b.timers.length; if (!b.stacks) { if (b.onExpire) b.onExpire(p); keep = false; } }
        else if (b.exp !== null && b.exp[kind] != null) { b.exp[kind] -= 1; if (b.exp[kind] <= 0) { if (b.onExpire) b.onExpire(p); keep = false; } }
        if (!keep) { if (out === null) out = arr.slice(0, i); } else if (out !== null) out.push(b); }
      if (out !== null) p.buffs = out;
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
  // 4.63.319 (rules aoS2OppSetCd, kgS4OppBlockCd): a skill of this side raises the running cooldown of the opponent's skills of one
  // type by n net crossings, also of a ready skill (game table: a buff of type 5 on the opponents, without the condition that a
  // cooldown runs: a ready skill stands at n afterwards). Needs a real opponent team: the Peak match gives each side the other one
  // (sim.other). The Club Contest's opponent has no skills, there nothing happens. who: which of the opponent's players on the court
  // running (4.63.320): only skills whose cooldown runs; a ready skill stays ready (Kageyama UR S4 in the captures: 19 of 19 running
  // cooldowns +4, 10 of 10 ready Block skills stay ready). Aone's serve also hits ready Set skills (0 of 22 Set skills right after it).
  oppCdUp(type, n, who, running) {
    const o = this.other; if (!o || typeof o.court !== 'function' || !(n > 0)) return 0;
    let c = 0;
    for (const q of o.court()) { if (who && !who(q)) continue; for (const s of q.skills) if (s.type === type && (!running || s.cdLeft > 0)) { s.cdLeft += n; c++; } }
    return c;
  }
  cdEnded(skill) { if (this.cc.cdEarlyReady !== false) this.emit('cdReady', {skill, p: skill.p}); }
  // ------------- stamina
  drain(p, n) {
    // stFloor: the stamina does not fall below it (Aran WS R2, 4.63.242)
    if (n <= 0) return; const b = p.stamina; p.stamina = Math.max(Math.min(b, p.stFloor || 0), p.stamina - n); p.drained = (p.drained || 0) + (b - p.stamina); if (p.onCourt) this.drainTotal = (this.drainTotal || 0) + (b - p.stamina);
    // 4.63.92: remember the lowest fatigue level reached in this match (rule stamina.sticky)
    const S = this.cc.stamina; if (S && S.sticky !== false) { const exh = S.exh != null ? +S.exh : 0; const lvl = (exh > 0 ? p.stamina < exh : p.stamina <= 0) ? 2 : p.stamina < +S.low ? 1 : 0; if (lvl > (p.tiredLvl || 0)) p.tiredLvl = lvl; }
  }
  // own: the stamina comes with the action itself (coach passives r4 / o4, Iwaizumi R2); rule seHeal: no stack of Status EnH. for it
  heal(p, n, src, own) {
    if (n <= 0 || p.stamina >= p.maxStamina) { if (n > 0) this.emit('heal', {p, n: 0, src, own: !!own}); return; }
    const before = p.stamina; p.stamina = Math.min(p.maxStamina, p.stamina + n);
    if (this._exhVor && p.stamina > 0) this._exhVor.delete(p);   // healed within the touch: his later effects come
    this.emit('heal', {p, n: p.stamina - before, raw: n, src, own: !!own});
  }
  // every action of either team costs the players on court S.all (the bars of the video 01.11.2026: about 0.8 per second
  // during rallies); the player at the ball pays his action's cost instead (the list from the game, 02.11.2026: the 1 is included),
  // or on top of S.all without actorTotal (4.37)
  // rule paHealFirst: the skill's own cost first, then the coach passive's stamina (never above the maximum), then the 1 of every touch
  touchDrain(actor, type, skill, a) {
    const S = this.cc.stamina, total = S.actorTotal && !this.cc.stActor;
    let cost = actor ? this.actorCost(type, skill) : 0;
    if (a && this.cc.paHealFirst) {
      const own = skill ? Math.max(0, cost - (total ? +S.all : +S.basic || 0)) : 0;
      this.drain(actor, own); cost -= own; this.emit('midDrain', a);
    }
    for (const q of this.players) if (q.onCourt && !(total && q === actor)) this.drain(q, S.all);
    if (actor) this.drain(actor, cost);
  }
  // the whole stamina an action costs the player at the ball, without the skill text's own cost (kits that cut it)
  touchTotal(type, skill) { return this.actorCost(type, skill) + (this.cc.stamina.actorTotal && !this.cc.stActor ? 0 : +this.cc.stamina.all); }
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
    if (this.morale >= (this.cc.awakening.at != null ? +this.cc.awakening.at : 120)) { if (this.cc.awakenWait !== false && this.awakenHold) { this.awakenReady = true; return; } if (this.awakenTooLate()) { this.awakenReady = true; this.awakenHold = 'serve'; this.awLate = this.rally; return; } if (this.awBlk) this.awNew = this.ncTotal; this.awakenReady = false; this.morale = 0; this.awakenedOnce = true; /* Bokuto (UR)'s memory: +touches once its wearer stands or has stood on the court; it goes on after he is subbed out (the tester, 11.11.2026) */ this.awakening = this.cc.awakening.touches + this.awakenMore(); this.L('Team-Morale-Awakening!'); this.emit('awaken', {}); }
  }
  // a forced exit (e.g. Shirabu BB's Focused Set) also ends a lasting awakening such as Bokuto (School Festival)'s; it is entered again from morale
  // extra touches of the awakening (memories)
  awakenMore() { return (this.awakenBonusTouches || 0) + (this.awakenBonusSrc || []).reduce((t, x) => t + (this.cc.memBench || x.p.onCourt || x.p.everOnCourt ? x.n : 0), 0); }
  // rule awakenFirst: the first awakening of a match does not start any more when a receive, block or attack fills the bar from the 4th net crossing
  // of the rally on; it waits for the next rally (there it also starts when the bar was lowered meanwhile, one capture). Sets and morale for a point are not meant
  awakenTooLate() { return !!this.cc.awakenFirst && this.cc.awakenWait !== false && !this.awakenedOnce && (this.actType && this.awLate === this.rally || this.ncRally >= 4 && (this.actType === 'receive' || this.actType === 'block' || this.actType === 'spike' || this.actType === 'dump')); }
  // rule iwR2Point: full0 = the bar was full before this point
  lentBack(full0) {
    if (!this.cc.iwR2Point || this.isAwakened()) return;
    const at = this.cc.awakening.at != null ? +this.cc.awakening.at : 120;
    for (const p of this.players) if (p.st.iwR2back) { this.morale = Math.max(0, Math.min(at, this.morale) - p.st.iwR2back); p.st.iwR2back = 0; }
    if (!full0 && this.morale < at) this.awakenReady = false;
  }
  awakenRelease() { this.awakenHold = null; if (this.awakenReady) this.addMorale(0); }
  awakenBlockTouch(a) { if (a && a.awakeTouch) { a.awakeTouch = false; if (this.awakening > 0 && !this.permanentAwakening) { this.awakening--; if (this.awakening === 0) this.emit('awakenEnd', {}); } } }
  exitAwakening() { if (this.awakening > 0 || this.permanentAwakening) { this.awakening = 0; this.permanentAwakening = false; this.emit('awakenEnd', {}); } }
  // add, max: a debuff that stacks and lasts (Sakusa (Winter Break)'s [Germaphobe]) counts its stacks in st, only oppLoseMark reads them
  oppDebuff(row, key, nc, add, max) { const o = add ? this.opp.debuffs.find(d => d.key === key) : null; this.opp.debuffs = this.opp.debuffs.filter(d => d.key !== key); const d = {row, key, nc, from: this.curSrc}; if (add) d.st = Math.min(max || add, (o && o.st || 0) + add); this.opp.debuffs.push(d); }
  // one mark less for each opponent (rule boR4Debuff): the marks hang on a row, so each row loses one at random; a mark on both rows
  // stays on the other row, one with stacks loses one stack (half of it for each row). Gives back the rows that lost one.
  oppLoseMark() {
    const L = this.opp.debuffs, hit = new Map(), rows = [];
    for (const row of ['front', 'back']) { const c = L.filter(d => d.row === row || d.row === 'all'); if (!c.length) continue; const d = c.length > 1 ? this.pick(c) : c[0]; hit.set(d, (hit.get(d) || []).concat(row)); rows.push(row); }
    if (rows.length) this.opp.debuffs = L.filter(d => { const h = hit.get(d); if (!h) return true; if (d.st) { d.st -= h.length / (d.row === 'all' ? 2 : 1); return d.st > 0; } if (d.row !== 'all' || h.length > 1) return false; d.row = h[0] === 'front' ? 'back' : 'front'; return true; });
    return rows;
  }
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
    o = o || {}; this.actNo = (this.actNo || 0) + 1; this.actType = type; if (type === 'block') this.awBlk = true; else if (type !== 'receive') this.awBlk = false; if (!this.awBlk) this.awNew = null; const wasFull = !!this.awakenReady;
    if (this.cc.awakenWait !== false && (type === 'set' || type === 'serve') && !this.isAwakened()) { const at = this.cc.awakening.at != null ? +this.cc.awakening.at : 120; if ((this.awakenReady || this.morale + this.cc.awakening.gainTouch >= at) && !(this.cc.awakenFirst && this.awLate === this.rally)) { this.awakenHold = null; this.morale = Math.max(this.morale, at); this.addMorale(0); this.awakenFree = true; this.awakenSelf = !wasFull; } }
    if (this.cc.awakenWait !== false && type === 'serve' && this.awakening === 1 && !this.permanentAwakening && !this.awakenFree) this.awakenPause = true;
    const sub = o.sub || (type === 'spike' ? p.spikeSub || 'power' : null);
    let skill = o.noSkill ? null : (o.skill || this.pickSkill(p, type, sub));
    const a = {actor: p, type, sub, skill, isSkill: !!skill, isUlt: !!(skill && skill.isUlt()), bonus: [], mult: o.mult || 1, forceCrit: false, noCrit: false,
      pct: skill ? skill.pct() : 100, opp: o.opp || {}, multi: o.multi || 0, blockers: o.blockers || null, first: o.first, extra: o.extra || {}, timing: o.timing || null, serveReceive: !!o.serveReceive};
    // the match window's breakdown (opts.explain): remember who added each extra power (the kit, memory, bond ... running then)
    if (this.opts.explain) { const sim = this, tag = arr => { arr._src = []; arr.push = function (...xs) { for (const _ of xs) this._src.push(sim.curSrc); return Array.prototype.push.apply(this, xs); }; return arr; };
      tag(a.bonus); a.critBonus = tag([]); a.nonCritBonus = tag([]); }
    // rule exhBonus: the extra power Kageyama (Jazz, S1) and Koganegawa lend to teammates is not given when the lender started the rally with 0
    // stamina (captures: sets 11 of 11, blocks 7 of 7; cards outside EXH_BONUS: no proof, Oikawa SF S3 and Shirabu BB keep theirs)
    if (this.cc.exhBonus) { const sim = this, alt = a.bonus.push; a.bonus.push = function (...xs) { const c = sim.curSrc; return c && c.kind === 'kit' && c.p && c.p !== p && HFH.EXH_BONUS.has(c.p.id) && sim.exhAus({from: c}, p, false) ? this.length : alt.apply(this, xs); }; }
    // rule tiredNow: fatigue as it stands at the very start of the touch 
    if (this.cc.tiredNow) p.tiredAt = p.stamina;
    this.emit('actBegin', a);   // before anything of this touch: stamina, buffs at its start
    p.drained0 = p.drained || 0;   // a refund gives back at most what this touch took
    const exhVor0 = this._exhVor || null; if (this.cc.exhNow) this._exhVor = new Set(this.players.filter(q => q.stamina <= 0));
    if (skill) {
      a.stat = skill.stat || this.statFor(type, skill.sub || sub);
      if (skill.sub) a.sub = skill.sub;
      skill.cdLeft = skill.maxCd(); skill.uses++; skill.wasUlt = a.isUlt;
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
    // rule blockCarry: the power of his block Ult stays for his next block as long as no other action of ours comes between
    if (this.cc.blockCarry) {
      const c = this.ultCarry; this.ultCarry = null;
      if (type === 'block' && !skill && c && c.p === p && c.rally === this.rally) { a.bonus.push({pct: c.pct}); a.carry = c.pct; if (c.hw) a.bonus.push({ref: 'Block', pct: c.hw}); this.ultCarry = c; }
      if (type === 'block' && a.isUlt) this.ultCarry = {p, pct: a.pct - 100, hw: a.hwPct || 0, rally: this.rally};
    }
    // crit
    const chance = (a.offense || p.st.defAw) ? p.sec('Awareness') : p.sec('Reflex');
    a.crit = !a.noCrit && (a.forceCrit || this.rng() * 100 < chance);
    // power
    // his stats at this moment, each worked out once: up to the end value nothing changes any more
    const sv = {}, S = n => { const v = sv[n]; return v !== undefined ? v : (sv[n] = p.stat(n)); };
    const stat = S(a.stat);
    let pw = stat * a.pct / 100;
    for (const b of p.buffs) if ((b.sm & PB_BIT) !== 0 && (!b.filter || b.filter(a))) pw += S(b.ref || a.stat) * b.val * (b.stacks || 1) / 100;
    for (const bo of a.bonus) { const v = bo.flat != null ? +bo.flat : S(bo.ref || a.stat) * bo.pct / 100; if (v === v) pw += v; }
    const pre = pw;   // value x skill % + extra power, before crit (for the breakdown below)
    if (a.crit) {
      const s = a.critAt = (a.offense ? p.sec('Strength') : p.sec('Spirit')) + (a.critStr || 0);
      if (this.cc.critAdd) {
        pw *= 1 + this.cc.critBase + s / 100;
        for (const bo of (a.critBonus || [])) pw += S(bo.ref || a.stat) * bo.pct / 100;
      } else {
        // fitted to the game (video 01.11.2026): extra power on a critical play counts like the skill power, then
        // x critMult x (1 + Strength) (Spirit for receive, block, save)
        for (const bo of (a.critBonus || [])) pw += S(bo.ref || a.stat) * bo.pct / 100;
        pw *= HFH.critFactor(this.cc, type, skill, s);
      }
    } else for (const bo of (a.nonCritBonus || [])) pw += S(bo.ref || a.stat) * bo.pct / 100;
    pw = Math.max(0, pw);
    const tech = (a.offense ? p.sec('AtkTech') : p.sec('DefTech')) + (a.techAdd || 0);
    pw *= 1 + tech / 100;
    // multi-player block like the game (blockScore 'pool', video 01.11.2026): every player who jumps with the leader blocks
    // with the leader's skill %, on the leader's crit with his own Spirit, and with his own DEF Technique. His extra power
    // (skills, potentials) does not count, only the leader's.
    if (o.pool && o.pool.length) {
      a.pool = 0;
      for (const q of o.pool) a.pool += q.stat('Block') * (a.pct + (a.carry || 0)) / 100 * (a.crit ? (this.cc.kAll !== false ? 1.5 + q.sec('Spirit') / 100 : (this.cc.critMult != null ? +this.cc.critMult : 2) * (1 + q.sec('Spirit') / 100)) : 1) * (1 + q.sec('DefTech') / 100);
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
    if (this.opts.explain) a.why = this.explainAct(a, p, o, {critF: a.crit ? (cs => this.cc.critAdd ? 1 + this.cc.critBase + cs / 100 : HFH.critFactor(this.cc, type, skill, cs))((a.offense ? p.sec('Strength') : p.sec('Spirit')) + (a.critStr || 0)) : 1,
      counter: this.counter && (skill || this.cc.counterAll !== false) ? this.counterPct : 0, spec: skill && this.specialty && HFH.specMatch(this.specialty, a) ? (this.cc.specialtyPct[this.specLevel] || 0) : 0, blockers: perBlocker});
    p.tiredAt = null;
    a.quality = a.crit ? 'PERFECT' : 'GOOD';
    if (this.cc.perfectReal) this.setLevel(a);
    // bookkeeping
    this.score += pw; p.stats.power += pw; p.stats.touches++; if (a.crit) p.stats.crits++;
    const key = type + (a.isUlt ? '*' : a.isSkill ? '+' : '');
    p.stats.byType[key] = (p.stats.byType[key] || 0) + pw;
    // every single value per action type (05.11.2026: largest, smallest and average spike): count, sum, smallest, largest
    const st = p.stats.acts[type] = p.stats.acts[type] || {n: 0, sum: 0, min: pw, max: pw}; st.n++; st.sum += pw; if (pw < st.min) st.min = pw; if (pw > st.max) st.max = pw;
    this.actions.push(a.entry = {r: this.rally, t: this.time, who: p.short, type, skill: skill ? skill.name : '', ult: a.isUlt, crit: a.crit, power: Math.round(pw), q: 'NORMAL'});
    if (this.logOn) this.L(`${p.short}: ${type}${skill ? ' [' + skill.name + (a.isUlt ? ', Ult' : '') + ']' : ''}${a.crit ? ' KRIT' : ''}${o.pool && o.pool.length ? ' (Mehrfach-Block)' : ''} = ${Math.round(pw)}`);
    a.logAt = this.logOn ? this.log.length - 1 : -1; this.markQ(a, a.quality);
    if (a.why && a.logAt >= 0) (this.whyLog || (this.whyLog = {}))[a.logAt] = a.why;
    // stamina & time & morale
    this.touchDrain(p, type, skill, a);
    // a multi-block is one jump: with blockTimeOnce only the leading blocker costs touch time ('sum' mode)
    const sameJump = type === 'block' && this.cc.blockTimeOnce && o.blockers && o.blockers[0] !== p;
    this.spend((sameJump ? 0 : this.cc.time.touch) + (skill ? this.cc.time.skill : 0) + (a.isUlt ? this.cc.time.ult : 0));
    // 4.63.274: only a touch made in the awakening counts down its 8 touches; the touch that fills the bar was not boosted
    if (type === 'receive') { this.awBlk = false; this.awNew = null; }
    const wasAwake = this.isAwakened();
    if (this.cc.awakenWait !== false && (type === 'receive' || type === 'save')) this.awakenHold = 'set';
    this.addMorale(this.cc.awakening.gainTouch + (skill ? this.cc.awakening.gainSkill : 0));
    if (this.awakenPause) { this.awakenPause = false; this.awakening = 0; this.emit('awakenEnd', {}); }
    else if (this.awakenFree) this.awakenFree = false;
    else if (this.cc.awakenTouchOnly !== false && type === 'block') a.awakeTouch = wasAwake;
    else if (wasAwake && this.awakening > 0 && !this.permanentAwakening) { this.awakening--; if (this.awakening === 0) this.emit('awakenEnd', {}); }
    if (type !== 'receive' && type !== 'save') this.awakenRelease();
    p.lastSkillType = skill ? (skill.ctype || type) : p.lastSkillType;
    this.tick('touch');
    this.emit('action', a);
    if (this.cc.perfectReal && type !== 'receive' && type !== 'block') this.touchEnd(a);
    if (skill) { this.emit('skill', a); if (a.isUlt) this.emit('ult', a); if (skill.after) this.withCur({kind: 'kit', p: skill.p, skill}, () => skill.after(a, this)); }
    a.exhVor = this._exhVor; this._exhVor = exhVor0;   // everything this touch starts counts the stamina before its costs
    this.lastAction = a;
    return a;
  }
  // ------------- results of our touches (rule perfectReal, HFH.TOUCH_LEVEL); own random numbers, so the rest of the match stays the same
  rollLevel(kind) {
    if (!this.levelRng) this.levelRng = mulberry32((this.seed0 * 2654435761 + (this.side === 'opp' ? 977 : 0)) >>> 0);
    const T = HFH.TOUCH_LEVEL, N = T[this.rally === 1 ? 'new1' : 'new2'], d = (this.other && T.duel[kind]) || (this.flow('lvlNew') && ((this.ncRally >= 4 && N[kind + 'Late']) || N[kind])) || (this.flow('r1Level') && this.rally === 1 && T.cc1[kind]) || T.cc[kind], u = this.levelRng();
    return u < d[0] ? 3 : u < d[0] + d[1] ? 4 : 5;
  }
  // serve, set, dump, attack and save know their result at once: ballLvl is the level of our last receive or save (ballSaved).
  // A serve is NORMAL (about 3,650 serves in captures have the result 1 or 0, never one that counts as PERFECT)
  setLevel(a) {
    const t = a.type; if (t === 'receive' || t === 'block') return;
    const b = this.ballLvl || 4;
    let l = 4;
    if (t === 'set') l = this.rollLevel(b >= 5 ? 'set5' : this.ballSaved ? 'save' : b === 4 ? 'set4' : 'set3');
    else if (t === 'spike') l = this.pendingSet ? this.pendingSet.lvl : this.spikeLvl || this.looseLevel(b);
    else if (t === 'dump') l = b;
    if (a.perfect) l = 5;
    a.lvl = l; a.quality = l >= 5 ? 'PERFECT' : l === 4 ? 'GOOD' : 'BAD';
    if (t === 'save') { this.ballSaved = true; this.ballLvl = l; }
  }
  // a spike without a set: after a save its level is rolled like the one of a set
  looseLevel(b) { return this.ballSaved && b < 5 ? this.rollLevel('save') : b; }
  // the rules of the rally flow count in the Club Contest only, not in Peak and not in the Specialty Trial
  flow(k) { return !!this.cc[k] && !this.other && this.cc.mode !== 'st'; }
  // a receive ends: level 2 is BAD. Skills can still lift the result at receiveEnd (NORMAL becomes PERFECT).
  // A free ball ends the same way (e.free): a skill that waits for the result of our receive hears it too. Captures, PERFECT free
  // balls: Lev (SSR) S1 17 of 17, Kenma (SSR) S1 13 of 13, Kenma (Term-End) S4 51 of 51; NORMAL ones: 0 of 75 with the three.
  // Only a row that asks for a receive of an attack or a serve (SelfFormulaIsCatch, SelfCatchResult) leaves it out: Nishinoya
  // (After-School) R4 0 of 6. Those kits check !e.free (rule freeNoCatch)
  endReceive(a, lvl, more) {
    if (a.perfect) lvl = 5;
    a.lvl = lvl; a.quality = this.lastReceiveQ = lvl >= 5 ? 'PERFECT' : lvl >= 3 ? 'GOOD' : 'BAD';
    const ev = Object.assign({a, quality: a.quality, free: !!(a.free && this.cc.freeNoCatch)}, more); this.emit('receiveEnd', ev);
    if (ev.quality === 'PERFECT') a.lvl = 5;
    a.quality = this.lastReceiveQ = ev.quality; this.ballLvl = a.lvl; this.ballSaved = false;
    this.touchEnd(a);
    return ev;
  }
  // rule kiFreeCrit: whether a received free ball is critical, by the Reflex like every receive (Korai 14 of 15, cards with little Reflex 0 of 60)
  freeCrit(q) { return this.rng() * 100 < (q.st.defAw ? q.sec('Awareness') : q.sec('Reflex')); }
  // a free ball: the receive has no value and no skill, but it is a touch with a result (228 of 1,334 receives in Club Contest captures)
  freeReceive() {
    const rec = this.flow('freeBack') ? this.freeReceiver() : this.chooseReceiver(null); if (!rec) { this.ballLvl = 4; this.ballSaved = false; return; }
    const a = {actor: rec, type: 'receive', free: true, power: 0, crit: false, isUlt: false, isSkill: false, bonus: [], extra: {}};
    this.lastAction = a; if (this.cc.freeForm8) this.emit('freeRecv', a);   // rule freeForm8: skills that react to every receive
    this.freeTouched(rec);
    this.endReceive(a, this.rollLevel('free')); return rec;
  }
  // rule freeTouch: it is one of our touches like any receive: +6 morale (captures: 161 of 168 outside an awakening), 1 stamina, and it
  // uses up one of the 8 touches of the awakening
  freeTouched(rec) {
    this.awBlk = false; this.awNew = null;
    if (!this.cc.freeTouch) return;
    this.touchDrain(rec, 'receive', null);
    const wasAwake = this.isAwakened();
    if (this.cc.awakenWait !== false) this.awakenHold = 'set';
    this.addMorale(this.cc.awakening.gainTouch);
    if (wasAwake && this.awakening > 0 && !this.permanentAwakening) { this.awakening--; if (this.awakening === 0) this.emit('awakenEnd', {}); }
    this.tick('touch');
  }
  touchEnd(a) { this.markQ(a, a.quality); this.emit('touchEnd', a); }
  // a critical touch already counted gets a higher crit damage afterwards (rule oiSetCrit): score, statistics and log follow
  raiseCrit(a, gain) {
    if (!a || !a.crit || !(gain > 0) || a.critAt == null || this.cc.critAdd) return;
    const f0 = HFH.critFactor(this.cc, a.type, a.skill, a.critAt), f1 = HFH.critFactor(this.cc, a.type, a.skill, a.critAt + gain), old = a.power, pw = old * f1 / f0, d = pw - old;
    if (!(d > 0)) return;
    a.power = pw; this.score += d; const st = a.actor.stats, key = a.type + (a.isUlt ? '*' : a.isSkill ? '+' : ''); st.power += d;
    st.byType[key] = (st.byType[key] || 0) + d;
    const ac = st.acts[a.type]; if (ac) { ac.sum += d; if (pw > ac.max) ac.max = pw; if (ac.n === 1) ac.min = pw; }
    if (a.entry) a.entry.power = Math.round(pw);
    if (a.parts) { a.parts.critF = f1; a.parts.power = pw; }
    if (a.logAt >= 0 && this.log[a.logAt]) this.log[a.logAt] = this.log[a.logAt].replace('= ' + Math.round(old), '= ' + Math.round(pw));
    if (a.why) { a.why.critF = f1; a.why.critS.add = (a.why.critS.add || 0) + gain; a.why.power = pw; }
    a.critAt += gain;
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
    // rule pickSkillFirst (4.63.312): nobody has a real Ult for a block or receive ready -> only the players with a ready skill for it
    if (this.cc.pickSkillFirst && (type === 'block' || type === 'receive') && !ult.length) { const sk = cands.filter(p => this.readySkills(p, type).length); if (sk.length) cands = sk; }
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
    let nl = c.filter(p => !p.isLibero || p.hasSkillType('set'));
    // rule setterS: with a setter (S) free one of them sets, also when another card has the higher Set (50 of 54); without one the attacker is chosen first
    // and the highest Set of the others plays the ball, whatever skills are ready
    if (this.flow('setterS')) {
      const ss = nl.filter(p => p.role === 'S');
      if (ss.length) { const u = nl.filter(p => p.role !== 'S' && this.hasUltReady(p, 'set')); nl = [...ss, ...u]; }   // another position with a ready set Ult (Osamu (Winter Break), Japan only): no capture, so as before
      else { const at = this.chooseAttacker(null, null), l = nl.filter(p => p !== at); if (l.length) return l.reduce((b, p) => (p.stat('Set') > b.stat('Set') ? p : b)); }
    }
    // rule setterNoUlt 'rand' (TEST 17.11.2026, server: without a ready set Ult Oikawa set 2.0 and Sugawara 1.7 times per match,
    // not always the higher Set): without a ready set Ult a random one of the setters (position S) on the court
    if (this.cc.setterNoUlt === 'rand' && !nl.some(p => this.hasUltReady(p, 'set'))) { const ss = nl.filter(p => p.role === 'S'); if (ss.length > 1) return ss[Math.floor(this.rng() * ss.length)]; }
    // rule setSkillFirst (4.63.252, 7 Garena CC matches): without a ready set Ult a setter with a ready set skill sets. After
    // Oikawa's Ult in the same rally the next set was Sugawara S4 15, Koganegawa S2 7, a third setter's S1 3 times, Oikawa
    // without skill only 4 times; otherwise the highest Set
    // rule setterCdOnly (4.63.252): the choice looks at the cooldowns only, not at the stamina the skill needs (Garena: Oikawa's
    // late sets without skill came at stamina 0-1 with Synchronized Pass off cooldown, Sugawara with a ready S4 on the court)
    if (this.cc.setterCdOnly) {
      const rd = s => s.enabled && s.cdLeft <= 0 && (!s.cond || s.cond());
      const best = l => l.reduce((b, p) => (!b || p.stat('Set') > b.stat('Set')) ? p : b, null);
      const u = nl.filter(p => p.skills.some(s => s.type === 'set' && s.isUlt() && !(s.pickAsSkill && this.cc.ultPickReal !== false) && rd(s)));
      if (u.length) return best(u);
      if (this.cc.setSkillFirst !== false) { const sk = nl.filter(p => p.skills.some(s => s.type === 'set' && rd(s))); if (sk.length) return best(sk); }
    }
    if (this.cc.setSkillFirst !== false && !nl.some(p => this.hasUltReady(p, 'set'))) { const sk = nl.filter(p => this.readySkills(p, 'set').length); if (sk.length) return this.autoPick(sk, 'set', p => p.stat('Set')); }
    return this.autoPick(nl, 'set', p => p.stat('Set')) || c[0];
  }
  chooseAttacker(setter, also) {
    const c = this.attackCands(setter, also);
    if (!c.length) return null;
    const T = this.team;
    const special = this.spikePlanId();
    if (special && !this.planScored) {
      const target = this.finisherNow();
      if (target && c.some(p => p.id === target)) return c.find(p => p.id === target);
      const main = [+T.attackRest, +(T.opening || [])[0], ...(T.priority || [])].find(id => id && id !== special && c.some(p => p.id === id));
      if (main) return c.find(p => p.id === main);
      const others = c.filter(p => p.id !== special);
      if (others.length) return this.autoPick(others, 'spike', p => this.spikeVal(p));
    }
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
  // rule freeBack: a free ball goes to the back row by slot (160 of 160 captured ones: slot 1 30, slot 5 67, slot 6 63), not to the best receiver
  freeReceiver(serve) {
    const b = serve ? this.court() : this.backRow(), w = q => (serve ? HFH.SERVE_SLOT : HFH.FREE_SLOT)[q.slot] || 0, tot = b.reduce((t, q) => t + w(q), 0); if (!tot) return this.chooseReceiver(null);
    let u = this.rng() * tot; for (const q of b) if ((u -= w(q)) < 0) return q; return b[b.length - 1];
  }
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
    // rule serveNcFirst (4.63.252): the net crossing of our serve is counted before the serve (Garena, Korai's serves: the short
    // ATK Technique buffs 212510121 / 53025422 / 51024133 end in the serve's own frame, 72 times; his serve T 1.95, with them 2.15)
    const ncFirst = !!this.cc.serveNcFirst;
    if (ncFirst) this.nc();
    const server = this.atSlot(1) || this.court()[0];
    const ans = yield {kind: 'serve', actor: server, skills: this.readySkills(server, 'serve'), def: {skill: 'auto', timing: 'NORMAL'}};
    const o = this.skillOpt(ans && ans.skill, server, 'serve');
    const timing = (ans && ans.timing) || 'NORMAL';
    o.mult = (this.cc.qualityMult && this.cc.qualityMult[timing]) || 1; o.timing = timing;
    const a = this.act(server, 'serve', o);
    // a serve fault (some serve skills have a chance to fail, kits set a.extra.fault) gives the opponent the point
    if (a.extra.fault) { this.L('Aufschlagfehler'); return 'opp'; }
    if (!ncFirst) this.nc();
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
    // In the planned 0:1 exchange the first two opportunities come back. A perfect return uses one.
    if (this.spikePlanId() && this.planOpening() && this.planTouches() < 2) return true;
    if (f === 'prob' && this.flow('spNc4')) {
      if (this.ncRally < 4) return true;
      if (!this.cc.lvlPoint || !this.cc.perfectReal) return !this.chance((this.cc.pSpikeScore || {opp2: 0.92}).opp2);   // without perfectReal a set has no level
      const l = this.pendingSet ? this.pendingSet.lvl : this.spikeLvl || this.ballLvl || 4;
      return !this.chance(HFH.LVL_POINT[this.rally === 1 ? 'first' : 'later'][Math.max(0, Math.min(2, l - 3))]);
    }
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
  // is our next spike expected to score (no roll)? Under the rule firstSpikeReceived the first spike of a rally is returned
  // (rule 'prob': it scores 4 %), a later one scores (100 %, or 92 % once the opponent has attacked twice)
  spikeLikely() {
    const f = this.cc.firstSpikeReceived;
    if (f === 'prob' && this.flow('spNc4')) return this.ncRally >= 4;
    if (f === 'prob') { const ps = this.cc.pSpikeScore || {first: 0.04, later: 1, opp2: 0.92}; return ((this.oppRealAtk || 0) >= 2 ? ps.opp2 : this.spikesThisRally === 0 ? ps.first : ps.later) >= 0.5; }
    if (f === 'opp2') return this.oppAtkRally >= 2;
    if (f === 'rally') return this.spikesThisRally > 0;
    return !((f === true || f === 'match') && this.spikesThisMatch === 0);
  }
  // the point maker of the plan (e.g. Tanaka makes our 1st or 2nd point): he takes the spike that is going to score
  // 4.63.306 (the user: Tanaka scores whenever he is on the court, so that his R4 comes): finishPoint 'first' = his first
  // spike point, whichever of our points that is (he just has to be on the court), 'court' = every point while he is on the
  // court. Both leave the first spike of a rally to the others and take the one that is expected to score (spikeLikely, no
  // roll: in the match nobody knows the roll either). Who is not on the court is no attack candidate, so nothing happens then
  spikePlanId() {
    const id = this.team.spikePlan && +this.team.spikePlan.id;
    return !this.other && this.team.concedeFirst && (id === 1105 || id === 2201 || id === 2510) && this.byId[id] ? id : 0;
  }
  planOpening() { return this.points.us === 0 && this.points.opp === 1 && this.rally === 2; }
  planTouches() { return this.spikesThisRally + (this.planBacks || 0); }
  // rule taR4Auto: like a chosen point maker he comes before the planned spikes (T.opening, attackRest). The point maker of the team, or Tanaka (SSR) with R4 when none is chosen (Club Contest only)
  autoFin() { if (+this.team.finisher || this.other || !this.cc.taR4Auto) return false; const p = this.byId[1105]; return !!(p && p.R >= 4); }
  // rule taR4Stay: his replacement comes in later, so the planned substitutions that follow on that player (one after the other) wait too
  taWaits(s) {
    if (!this.cc.taR4Stay || this.spikePlanId() || !this.autoFin()) return false;
    const L = (this.team.subs || []).filter(x => x.afterRally > 0); let t = L.find(x => +x.out === 1105); const seen = new Set();
    while (t && !seen.has(t)) { seen.add(t); const p = t; t = L.find(x => +x.out === +p.in && x.afterRally >= p.afterRally && !seen.has(x)); if (t === s) return true; }
    return false;
  }
  planSubDue(s) {
    if (!s || this.subsDone.has(s)) return false;
    if (this.cc.taR4Stay && +s.out === 1105 && s.afterRally > 0 && !this.spikePlanId() && this.autoFin()) return this.rally >= s.afterRally && !!this.finisherScored;
    if (s.afterRally > 0 && this.taWaits(s)) { const q = this.byId[+s.out]; return this.rally >= s.afterRally && !!(q && (q.onCourt || q.replaced)); }
    const id = this.spikePlanId();
    if (id && +s.out === id && s.afterRally > 0) {
      if (this.rally < Math.max(2, s.afterRally)) return false;
      if (this.team.spikePlan.wait) return !!this.planScored;
      return this.rally === Math.max(2, s.afterRally);
    }
    return s.afterRally === this.rally;
  }
  finisherNow() {
    const plan = this.spikePlanId();
    if (plan) {
      if (this.planScored || this.conceding()) return 0;
      if (this.planOpening()) return this.planTouches() === 2 ? plan : 0;
      return this.team.spikePlan.wait && this.rally > 2 && this.spikesThisRally >= 1 ? plan : 0;
    }
    const T = this.team, auto = this.autoFin(), id = auto ? 1105 : +T.finisher; if (!id) return 0;
    const fp = auto ? 'first' : T.finishPoint;
    if (fp === 'first' || fp === 'court') return this.conceding() || (fp === 'first' && this.finisherScored) || !this.spikeLikely() ? 0 : id;
    if (this.points.us + 1 !== (+fp || 1) || this.conceding() || (this.flow('spNc4') ? !this.spikeLikely() : this.spikeReturned(this.spikesThisMatch === 0))) return 0;
    return id;
  }
  oppAttack() {
    this.oppAtkRally++;
    // bad opponent receive: the ball flies straight back over the blockers (free ball). Block skills are not used.
    const pf = this.oppAtkRally === 1 && this.cc.pOppFreeBall1 != null ? +this.cc.pOppFreeBall1 : +this.cc.pOppFreeBall;
    if (pf > 0 && this.chance(pf)) {
      this.lastOppSpike = null; this.freeBall = true; this.freeBalls = (this.freeBalls || 0) + 1;
      this.L('Gegner nimmt schlecht an, der Ball kommt direkt zurück');
      this.emit('oppFreeBall', {});
      this.nc(); return;
    }
    this.oppRealAtk = (this.oppRealAtk || 0) + 1;
    this.oppTouch('set');
    const crit = this.chance(this.cc.pOppCrit);
    // rule oppQuickSchool (4.63.336): share of Quick Spikes per school, 168 of 881 captured spikes (31.12.2026), other schools the mean 0.19
    const sub = this.chance(this.cc.oppQuickSchool && this.cc.mode !== 'st' ? HFH.OPP_QUICK[HFH.oppSchoolOf(this.cc)] || 0.19 : this.cc.pOppQuick) ? 'quick' : 'power';
    this.oppTouch('spike');
    // a spike that costs our leading blocker and our receiver stamina (rule oppDrain, Kyotani of Aoba Johsai)
    const ds = this.flow('drainSchool') ? HFH.OPP_DRAIN[HFH.oppSchoolOf(this.cc)] || {p: 0} : null, dr = ds ? {p: this.rally <= 2 && this.oppRealAtk === 1 ? ds.first : ds.p, n: ds.n} : this.cc.oppDrain;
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
    let leadChoice = 'auto', touched = false;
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
      if (spike.drain) this.oppDrainHit(order[0], spike.drain, 'block', acts[0]);
      const anyCrit = acts.some(a => a.crit);
      const idx = this.blocksThisRally++;
      const pr = HFH.blockProbs(this.cc, idx, anyCrit);
      if (this.flow('blk2Opp') && idx === 1 && this.ncRally === 5) Object.assign(pr, {kill: 10 / 13, touch: 0});
      const late = this.flow('blkLate') && this.ncRally >= 4; if (late) { const sk = HFH.BLOCK_LATE.school[HFH.oppSchoolOf(this.cc)]; Object.assign(pr, HFH.BLOCK_LATE[this.rally === 1 ? 'first' : 'later'], this.rally > 1 && sk ? {kill: sk} : {}); }   // rule blkLate
      let res = this.chance(pr.kill) ? 'kill' : this.chance(pr.touch) ? 'touch' : 'miss';
      // a block that "will not lose the point" (bond Halloween: Tsukishima's first block in the round of SIGNATURE WEAPON)
      const safe = order.find(q => q.st.hwSafe); if (safe) { safe.st.hwSafe = false; if (res === 'miss') res = 'touch'; }
      // "the block result will be at least NORMAL" (Aone SSR R4, Tsukishima Practice SR R4): a miss becomes a touch. Rule noLossTouch
      // (4.63.324): this forced touch stays a touch on our side and is not rolled on to a ball back to the opponent. Game table: buff
      // type 4 with Args [0,2,1,2], the results 0 and 1 become 2 = touched; captures: 7 of 7 forced blocks ended as touched
      let forced = false;
      if (this.blockCtx.forceNoLoss && res === 'miss') { res = 'touch'; forced = this.cc.noLossTouch !== false; }
      const early = res === 'kill' && this.flow('blkNc4') && this.ncRally < 4;   // rule blkNc4
      if (early) res = 'back';
      if (this.conceding() && (res === 'kill' || res === 'back')) res = 'touch';
      // block streak (option): the 2nd block of a rally gets the ball when the 1st one did
      if (this.cc.blockStreak && idx === 1 && this.firstBlockHit && res === 'miss') res = 'touch';
      if (idx === 0) this.firstBlockHit = res !== 'miss';
      // a blocked ball can also go back over the net: the opponent receives it and attacks again
      const bb = idx === 0 && this.cc.blockBack1 != null ? +this.cc.blockBack1 : this.cc.blockBack;   // 4.63.199: own value for the 1st block
      if (res === 'touch' && !forced && !late && bb > 0 && this.chance(bb)) res = 'back';
      this.blockStats.n++; this.blockStats[res]++; if (idx === 0) { this.blockStats.first++; if (res !== 'miss') this.blockStats.firstHit++; } else { this.blockStats.later++; if (res !== 'miss') this.blockStats.laterHit++; }
      // a block that wins the point or sends the ball back is PERFECT (seen in the game)
      const quality = res === 'kill' || res === 'back' ? 'PERFECT' : res === 'touch' ? 'GOOD' : 'BAD';
      if (res !== 'miss') this.awakenBlockTouch(acts[0]);
      for (const x of acts) this.markQ(x, quality);
      this.emit('blockEnd', {acts, multi, res, quality, total, blockers: order, spike});
      if (this.cc.perfectReal && acts[0]) { acts[0].quality = quality; this.touchEnd(acts[0]); }
      touched = res === 'touch';
      this.blockCtx = null;
      this.lastBlockers = order;
      // a block kill is the block leader's point (in the game Lev TE's Scoring Ace goes to the blocker, feedback
      // 03.11.2026); up to 4.49 a block point had no scorer, so effects for "the player who scores" skipped it
      if (res === 'kill') { if (this.cc.blockScorer !== false) { this.lastScorer = order[0]; this.lastScoreAction = acts[0]; this.lastScoreBlockers = order; } this.blockDig(); this.nc(); return 'us'; }
      if (res === 'back') { this.planBacks = (this.planBacks || 0) + 1; this.nc(); return this.oppReturn(); }
    }
    // free ball: our setter plays it straight away, nobody receives (rule freeNoReceive, CC captures 17.11.2026: 19 of 111 sets
    // came without a receive of ours)
    if (free && this.cc.freeNoReceive !== false) { this.lastBlockers = null; const rec = this.cc.perfectReal ? this.freeReceive() : null; return yield* this.attackG(this.flow('freeBack') ? rec : null, false); }   // rule freeBack: who took the free ball does not set it as well
    // receive
    this.awPick = true;   // rule awBlockRec: who receives and with what is chosen in the same state as the receive itself
    const rec = this.chooseReceiver(this.lastBlockers), rs = rec ? this.readySkills(rec, 'receive') : [];
    this.awPick = false; this.lastBlockers = null;
    if (!rec) return 'opp';
    const ro = {opp: spike};
    if (rs.length) { const ans = yield {kind: 'receive', actor: rec, skills: rs, spike, free, def: {skill: 'auto'}}; Object.assign(ro, this.skillOpt(ans && ans.skill, rec, 'receive')); }
    const ra = this.act(rec, 'receive', ro); ra.free = free;   // only with freeNoReceive off a free ball gets here
    if (spike.drain) this.oppDrainHit(rec, spike.drain, 'receive', ra);
    let bad = !free && !ra.crit && this.chance(this.cc.pReceiveBad) && !ra.extra.noLoss && !this.nextReceiveSafe;
    const safe = this.nextReceiveSafe; this.nextReceiveSafe = false;
    // giving the first point away: the receive after the opponent's 2nd attack is let drop (no save)
    const r1 = this.rally === 1 && !free && !this.conceding() && this.flow('recLoss1') ? HFH.REC_LOSS1 : null;
    if (r1) bad = !ra.extra.noLoss && !safe && this.chance(ra.skill ? r1.skill : this.ncRally >= 4 ? r1.late : r1.early);
    const giveUp = this.conceding() && this.oppAtkRally >= this.concedeAfter() + 1;
    // a lost receive is a touch with the result BAD for the skills too (captures: Kenma (Term-End) S4 16 of 16, Kenma (Sakura) S1 69 of 69)
    if (giveUp) { ra.quality = 'BAD'; ra.lvl = 1; this.lastReceiveQ = 'BAD'; this.emit('receiveEnd', {a: ra, quality: 'BAD', giveUp: true}); if (this.cc.perfectReal) this.touchEnd(ra); else this.markQ(ra, 'BAD'); this.L('Ball fallen gelassen: erster Punkt wird abgegeben (Plan)'); return 'opp'; }
    let rescued = false;
    if (ra.perfect) bad = false;
    if (bad) { const ev = {a: ra, rescue: false}; this.emit('receiveBad', ev); if (ev.rescue) { bad = false; rescued = true; } }
    if (this.cc.perfectReal) this.endReceive(ra, rescued ? 5 : bad ? 2 : this.rollLevel(free ? 'free' : touched ? 'touch' : 'thru'));
    else {
      ra.quality = ra.crit || rescued ? 'PERFECT' : bad ? 'BAD' : 'GOOD';
      this.lastReceiveQ = ra.quality;
      const rev = {a: ra, quality: ra.quality}; this.emit('receiveEnd', rev); this.markQ(ra, rev.quality);
    }
    let setterExclude = rec;
    if (bad) {
      // save like the game: a ready save Ult first, then the highest Save
      if (r1 && +this.cc.pConcedeOnBad !== 0) return 'opp';   // 0: Yaku (Practice) R4 keeps the ball alive, so a teammate saves it
      const savers = this.court().filter(p => p !== rec);
      const sv = this.autoPick(savers, 'save', p => p.stat('Save'));
      if (!sv || this.chance(this.cc.pConcedeOnBad) && !this.flow('recLoss1')) return 'opp';   // rule recLoss1: after rally 1 the opponent never scored (0 of 731)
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
    this.spikeLvl = !sa && this.cc.perfectReal && this.flow('lvlPoint') ? this.looseLevel(this.ballLvl || 4) : 0;   // rolled once: for the point and for the spike itself
    const first = this.spikesThisMatch === 0;
    const returned = this.spikeReturned(first);
    const a = this.act(atk, 'spike', Object.assign({first, extra: {set: sa}}, this.skillOpt(ans && ans.spike, atk, 'spike')));
    this.spikesThisMatch++; this.spikesThisRally++;
    this.pendingSet = null; this.spikeLvl = 0;
    this.nc(); this.oppBlockContact();
    if (returned && this.cc.perfectReal && this.flow('oppBlkBack') && !this.conceding()) {
      const B = HFH.OPP_BLOCK, l = a.lvl || 4;
      if (l <= 4 && this.levelRng() < B.share[Math.max(0, l - 3)]) {
        this.emit('spikeResult', {a, scored: false}); this.nc(); this.L('Gegner blockt perfekt, der Ball kommt direkt zurück');
        const w = B[this.rally === 1 ? 'first' : 'later'], u = this.levelRng(), sv = this.autoPick(this.court().filter(p => p !== atk), 'save', p => p.stat('Save'));
        if (!sv || u < w[0]) return 'opp';
        this.act(sv, 'save'); if (this.ended) return null;
        return u < w[0] + w[1] ? (this.nc(), this.oppReturn()) : yield* this.attackG(sv, false);
      }
    }
    if (returned || this.conceding()) { this.emit('spikeResult', {a, scored: false}); return this.oppReturn(); }
    let scored = this.chance(clamp(this.cc.pSpikePoint * (a.extra.pointMult || 1), 0, 1));
    this.emit('spikeResult', {a, scored});
    if (scored) { if (atk.id === this.spikePlanId()) this.planScored = true; this.lastScorer = atk; this.lastScoreAction = a; if (atk.id === (this.autoFin() ? 1105 : +this.team.finisher)) this.finisherScored = true; this.lastDig(); return 'us'; }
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
    if (scored) { this.lastScorer = setter; this.lastScoreAction = a; this.lastDig(); return 'us'; }
    return this.oppReturn();
  }
  // the opponent's block goes up against each attack of ours: one more ball contact for the stamina (video 01.11.2026:
  // right after each of Korai's spikes all six bars lost 1 more, also when the spike scored); no time, no other effects
  oppBlockContact() { if (this.cc.oppBlockTouch && this.cc.stamina.countOpp) this.touchDrain(null); if (this.cc.time.oppBlock) this.spend(this.cc.time.touch); }
  // 4.63.250: the opponent's failed dig on our scoring attack (Garena captures: a 'catchfail' touch of the opponent, 0.89 per rally); time only
  // 4.63.252 (rule stamina.digDrain): it costs our court players 1 like every other contact (Garena: Oikawa -1 for 14.7 of 15.0 contacts per rally)
  lastDig() { if (this.cc.stamina.digDrain && this.cc.stamina.countOpp) this.touchDrain(null); if (this.cc.time.lastDig) this.spend(this.cc.time.touch); }
  // rule blockDig: the same failed dig after a point of our block (stamina only, the clock is measured as a whole)
  blockDig() { if (this.cc.blockDig && this.cc.stamina.digDrain && this.cc.stamina.countOpp) this.touchDrain(null); }
  // a player who only jumps with the leading blocker: no ball contact of his own (video 01.11.2026: no stamina loss at his
  // portrait, the bars only lose the 1 of the block itself); with blockFollowTouch he counts as one, as up to 4.35
  blockFollow(q, lead) {
    q.stats.follows = (q.stats.follows || 0) + 1;
    this.L(`${q.short}: springt beim Block mit`);
    if (this.cc.blockFollowTouch) {
      this.touchDrain(null);
      const wasAwake = this.isAwakened();
      this.addMorale(this.cc.awakening.gainTouch);
      if (wasAwake && this.awakening > 0 && !this.permanentAwakening) { this.awakening--; if (this.awakening === 0) this.emit('awakenEnd', {}); }
      this.tick('touch');
    }
    this.emit('blockFollow', {p: q, lead});
  }
  // the opponent's spike takes stamina from our leading blocker or our receiver (rule oppDrain; Video2: "Stamina -10"
  // at Kuroo's and Korai's portraits after Kyotani's Ult)
  oppDrainHit(p, n, role, a) {
    if (!p || !(n > 0)) return;
    const b = p.stamina; this.drain(p, n);
    if (a && a.exhVor && b > 0 && p.stamina <= 0) a.exhVor = new Set(a.exhVor).add(p);   // not a cost of his own touch (exhNow)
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
    this.rally++; this.planBacks = 0; this.ncRally = 0; this.lastScorer = null; this.lastScoreAction = null; this.lastScoreBlockers = null; this.servingSide = serving;
    this.blocksThisRally = 0; this.firstBlockHit = false; this.freeBall = false; this.spikesThisRally = 0; this.oppAtkRally = 0; this.oppRealAtk = 0;
    for (const p of this.court()) p.stats.court++; // rallies on the court (06.11.2026, for the Rating-Rechner's order)
    this.emit('turnStart', {rally: this.rally, serving});
    let winner = null;
    if (serving === 'us') { this.pinchServe(); winner = (yield* this.serveG()) || null; if (!winner && !this.ended) this.oppAttack(); }
    else {
      this.oppTouch('serve'); this.nc();
      const rec = this.flow('serveRec') ? this.freeReceiver(true) : this.chooseReceiver();
      let ra = null;
      if (rec) {
        const ro = {serveReceive: true};
        const rs = this.readySkills(rec, 'receive');
        if (rs.length) { const ans = yield {kind: 'receive', actor: rec, skills: rs, serveReceive: true, def: {skill: 'auto'}}; Object.assign(ro, this.skillOpt(ans && ans.skill, rec, 'receive')); }
        ra = this.act(rec, 'receive', ro);
      }
      if (ra && this.cc.perfectReal) this.endReceive(ra, this.rollLevel('serve'), {serveReceive: true});
      else if (ra) { this.lastReceiveQ = ra.crit ? 'PERFECT' : 'GOOD'; const rev = {a: ra, quality: this.lastReceiveQ, serveReceive: true}; this.emit('receiveEnd', rev); this.markQ(ra, rev.quality); }
      winner = this.ended ? null : yield* this.attackG(rec);
    }
    let guard = 0;
    while (!winner && !this.ended && guard++ < 30) winner = yield* this.defenseG();
    this.finishRally(winner);
  }
  finishRally(winner) {
    this.actType = null;   // rule awakenFirst: morale for the point belongs to no touch
    if (!winner) winner = this.ended ? null : 'us';
    const full0 = !!this.awakenReady;
    if (winner === 'us') { this.points.us++; this.score += this.cc.pointBonus || 0; if (this.cc.awakenWait !== false) this.awakenHold = 'serve'; this.addMorale(this.cc.awakening.gainPoint); this.lentBack(full0); this.L(`Punkt für uns (${this.points.us}:${this.points.opp})`); this.emit('score', {scorer: this.lastScorer, action: this.lastScoreAction, blockers: this.lastScoreBlockers || null}); }
    else if (winner === 'opp') { this.points.opp++; const lent = !!this.cc.iwR2Point && !this.isAwakened() && this.players.some(p => p.st.iwR2back); this.awakenHold = lent ? 'serve' : null; this.addMorale(+this.cc.awakening.gainLose || 0); if (lent) { this.lentBack(full0); if (full0) this.morale = Math.max(this.morale, this.cc.awakening.at != null ? +this.cc.awakening.at : 120); this.awakenRelease(); } this.L(`Punkt für Gegner (${this.points.us}:${this.points.opp})`); this.emit('concede', {}); }
    this.bossUlts();
    this.emit('turnEnd', {rally: this.rally, winner});
    this.tick('turn');
    if (this.opp.noMoraleTurns > 0) this.opp.noMoraleTurns--;
    // first point lost -> the team rotates once. Like in volleyball the rotation comes with the side-out, when the team wins the
    // serve back: at 0:1 the kick-off lineup is still on the court (a friend, 03.11.2026: "when they score your rotation doesn't
    // change yet, Korai should still be on front for 0-1"). rotateOnSideOut false: right after the lost point (up to 4.50).
    // (rule rotateAll; in Peak, where a second team stands in this.other, the match script rotates both teams itself)
    if (this.cc.rotateAll && !this.other) { if (winner) this.firstPointDone = true; if (winner === 'us' && this.servingSide === 'opp') this.rotate(); }
    else if (!this.firstPointDone && winner) {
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
  // rule yaEffOpp: the boss of the Club Contest casts cc.oppUlts[rally - 1] Ults on average; parts of an Ult are carried over to the
  // next rally, so no random number is used and all other teams play exactly the same match
  bossUlts() {
    if (!this.cc.yaEffOpp || this.other) return;   // in Peak the other team's real Ults count (peak/index.html, act)
    this.bossUltSum = (this.bossUltSum || 0) + (+(this.cc.oppUlts || [])[this.rally - 1] || 0);
    const n = Math.floor(this.bossUltSum + 1e-9); this.bossUltSum -= n;
    for (let i = 0; i < n; i++) this.emit('oppUlt', {});
  }
  playRally(serving) { this.drive(this.playRallyG(serving)); }
  rotate() {
    if (this.rotated && !this.cc.rotateAll) return; this.rotated = true;
    const li = this.libero && this.libero.onCourt ? this.libero : null;
    const rep = li ? this.players.find(p => p.replaced) : null;
    // everybody moves one spot on (the libero too); the player behind the libero moves with him
    for (const p of this.court()) p.slot = p.slot === 1 ? 6 : p.slot - 1;
    if (rep) rep.slot = li.slot;
    this.L(this.cc.rotateAll ? 'Rotation (Side-out)' : this.cc.rotateOnSideOut === false ? 'Rotation (erster Punkt verloren)' : 'Rotation (Side-out nach dem verlorenen ersten Punkt)');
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
    if (out.stats.court) out.stats.court--; inn.stats.court++;   // this rally is his, not the starter's (counted at its start)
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
    let n = this.subsUsed + (this.team.subs || []).filter(x => this.planSubDue(x)).length + (this.manualSubs || []).length;
    const taken = new Set();
    for (const p of this.court()) {
      if (n >= this.cc.maxSubs) break;
      if (p.id === this.spikePlanId() && (this.rally < 2 || (this.team.spikePlan.wait && !this.planScored))) continue;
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
    const plan = (manualOnly ? [] : (this.team.subs || []).filter(s => this.planSubDue(s))).concat((this.manualSubs || []).splice(0));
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
      // 4.63.323: a libero only comes on for a libero, and a starter who is being served for (pinchServe) comes back by himself at
      // the next rotation: both were taken before (the match window offers them), and then five players stood on the court
      if (inn.pinchOut || (inn.role === 'Li' && out !== this.libero)) continue;
      // 19.11.2026 (the user): the libero for a libero from the bench; the new one takes his place (on the court or not) and is the
      // libero from now on (applyLibero below puts him in when the old one was not on the court)
      if (out === this.libero) {
        if (inn.role !== 'Li') continue;
        const was = out.onCourt, sl = out.slot;
        out.onCourt = false; out.slot = null; out.subbedOut = true; out.isLibero = false;
        inn.isLibero = true; this.libero = inn; inn.firstEntry = !inn.wasIn; inn.wasIn = true;
        if (was) { inn.onCourt = true; inn.slot = sl; inn.everOnCourt = true; }
        this.subsUsed++; this.subsDone.add(s); ins.push({inn, out});
        this.L(`Wechsel: Libero ${inn.short} für Libero ${out.short}`);
        continue;
      }
      // The substitute inherits the covered place, not the libero's place on court.
      // Even a different role waits for liberoOut at the next front-row rotation.
      if (out.replaced) {
        const li = this.libero;
        out.replaced = false; out.onCourt = false; out.slot = null; out.subbedOut = true;
        inn.replaced = true; inn.onCourt = false; inn.slot = li.slot; inn.behindLibero = true; inn.subFor = out; inn.homeSlot = out.homeSlot;
        this.subsUsed++; this.subsDone.add(s); ins.push({inn, out, behind: true});
        this.L(`Wechsel: ${inn.short} für ${out.short}, bleibt aber hinter Libero ${li.short} (Position ${li.slot})`);
        continue;
      }
      if (!out.onCourt) continue;
      const slot = out.slot;
      out.onCourt = false; out.slot = null; out.subbedOut = true;
      inn.slot = slot; inn.homeSlot = out.homeSlot; inn.onCourt = true; inn.everOnCourt = true; inn.firstEntry = !inn.wasIn; inn.wasIn = true;
      this.subsUsed++; this.subsDone.add(s); ins.push({inn, out});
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
    return {score: this.score, rallies: this.rally, points: this.points, time: this.time, per, spikes: sp, morale: {total: this.moraleGained || 0, awake: this.moraleAwake || 0, awakenings: this.awakenCount || 0}, blocks: Object.assign({free: this.freeBalls || 0}, this.blockStats), specialty: this.specialty, specLevel: this.specLevel, specialties: this.specialties, specLevels: this.specLevels, counterSpec: this.counterSpec, counterPct: this.counterPct, countered: this.countered, specCount: this.specCount, log: this.log, why: this.whyLog || null, actions: this.logOn ? this.actions : null, bonds: this.activeBonds || [], school: this.activeSchool || null, notes: this.notes || []};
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
  if (!m || /^(WS|MB|OP)$/.test(n)) return n;   // a position stays as it is ("Power Attack Boost: WS")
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
// worked out once per card table, level and stars (a match asks for up to 28 players); every caller gets his own copy
const BASE_MEMO = new WeakMap();
HFH.baseStats = function (id, lv, raw, star) {
  const t = HFH.DATA.stages[id]; if (!t) return baseStatsOf(t, lv, raw, star);
  let m = BASE_MEMO.get(t); if (!m) BASE_MEMO.set(t, m = new Map());
  const k = lv + '|' + !!raw + '|' + star; let o = m.get(k); if (!o) m.set(k, o = baseStatsOf(t, lv, raw, star));
  return Object.assign({}, o);
};
const baseStatsOf = function (t, lv, raw, star) {
  const out = {};
  if (!t) { for (const s of STATS) out[s] = 1000; return out; }
  const w = [20, 40, 60, 70, 80];
  const map = {Serve: [3, 18], Block: [6, 21], Set: [7, 22], Quick: [4, 19], Power: [5, 20], Save: [9, 24], Receive: [8, 23]};
  lv = Math.max(1, Math.min(80, Math.round(+lv) || 80));   // Lv. 1 to 80, also without stars (an imported team can hold anything)
  if (star != null && +star >= 2) {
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
  if (l[10]) o.Awareness += l[10] / 100; if (l[11]) o.Strength += l[11] / 100; if (l[12]) o.AtkTech += l[12] / 100; if (l[13]) o.Reflex += l[13] / 100;
  return o;
};

})(typeof window !== 'undefined' ? window : globalThis);
