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
  { const t = HFH.CD_TABLE && HFH.CD_TABLE[p.id]; if (t && sim.cc[t.rule]) for (const s of p.skills) if (s.slot === t.slot) s.baseCd = t.cd; }   // 4.63.300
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
const slotsIn = f => typeof f === 'function' ? (String(f).match(/\b(?:P|has)\('[SR]\d'/g) || []).map(x => x.slice(-3, -1)) : [];
HFH.kitApi = function (p, sim) {
  // which skill a buff or aura belongs to (4.63.288, the user: "bei sowas soll auch immer der skill oder wie auch immer ob bond oder
  // resonance angegeben werden"): only for the match window and the sub lists (opts.explain / opts.slotTrack), the slots whose
  // numbers (P) an aura reads when it is worked out, else the ones read while it was set up; a buff gets the slot of the last
  // number its player read before it is given (its value; Sim.addBuff). The search runs without it.
  // Rule exhNoPassive needs the slots only for the cards that keep some of them while exhausted (HFH.EXH_TAB.frei).
  const exT = sim.cc && sim.cc.exhNoPassive ? HFH.exhTabOf(sim.cc) : null;
  const track = !!(sim.opts && (sim.opts.slotTrack || sim.opts.explain)) || !!(exT && exT.frei[p.id]);
  let pend = new Set(), live = null;
  const k = {
    p, sim,
    P: (slot, i) => { if (track) { const s = live || pend; if (s.last !== slot) { s.add(slot); s.last = slot; } p._lastSlot = slot; } return p.P(slot, i); },
    has: slot => { const h = p.has(slot); if (h && track) (live || pend).add(slot); return h; },
    sk: slot => p.skills.find(s => s.slot === slot),
    on: (evt, fn) => sim.on(evt, fn, p),
    buff: (t, key, stat, val, o) => sim.addBuff(t, key, stat, val, o),
    self: (key, stat, val, o) => sim.addBuff(p, key, stat, val, o),
    pb: (t, key, val, o) => sim.addPB(t, key, val, o),
    aura: (def) => {
      const a = sim.aura({stat: def.stat, val: def.val, mode: def.mode || 'pct', on: q => (!def.when || def.when(q)) && (!def.who || def.who(q)), bench: def.bench});
      // the slots named in the aura's own functions count from the start (4.63.323): before, a slot behind a condition (Bokuto UR:
      // "fired ? P('S3', 1) : 0") was only known after the first reading, so rule exhNoPassive judged the same aura differently
      // depending on which stats had been read before, and the breakdown (opts.explain) could change the result
      if (track) { const reg = pend, ev = new Set([...slotsIn(def.val), ...slotsIn(def.who), ...slotsIn(def.when)].filter(x => p.has(x))); pend = new Set(); const val = a.val;
        if (typeof val === 'function') a.val = q => { const o = live; live = ev; try { return val(q); } finally { live = o; } };
        a.on = q => { const o = live; live = ev; try { return (!def.when || def.when(q)) && (!def.who || def.who(q)); } finally { live = o; } };
        Object.defineProperty(a, 'src', {get: () => [...(ev.size ? ev : reg)].join('/'), configurable: true}); }
      return a; },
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
// Memory base stats of the game, per memory (22.12.2026, game table recallingarrt via recalling.AttrGroupId): value = start + level x
// growth, with start and growth from the row of Lv. 1, 20, 40, 60 or 70 (client BuildRecallingAttr). MEM_ATTR: one entry per
// stat ladder [[starts], [growth]] x 5 rows, in thousandths; MEM_OF: memory -> 'ladder:rung of Quick, Power, Set, Block, Receive,
// Serve, Save'. A memory missing here is newer than the table and keeps the rounded values per rarity (memBase, MEM_BANDS).
HFH.MEM_ATTR = [[[[54668,49914,42784,40407,38030],[2760,2520,2160,2040,1920]],[[57037,52077,44637,42157,39678],[3561,3252,2787,2632,2478]],[[71853,65605,56233,53109,49985],[4470,4081,3498,3304,3109]],[[94876,86626,74251,70126,66001],[5556,5073,4348,4107,3865]],[[123137,112429,96368,91014,85661],[6749,6162,5282,4988,4695]]],[[[46329,42300,36257,34243,32229],[2339,2136,1831,1729,1627]],[[48336,44133,37828,35727,33625],[3018,2756,2362,2231,2100]],[[60893,55598,47655,45008,42360],[3788,3458,2964,2800,2635]],[[80404,73412,62925,59429,55933],[4708,4299,3685,3480,3275]],[[104353,95279,81668,77131,72594],[5719,5222,4476,4227,3979]]],[[[39262,35848,30727,29020,27313],[1982,1810,1551,1465,1379]],[[40963,37401,32058,30277,28496],[2558,2335,2002,1891,1779]],[[51604,47117,40386,38142,35898],[3210,2931,2512,2373,2233]],[[68139,62214,53326,50363,47401],[3990,3643,3123,2949,2776]],[[88435,80745,69210,65365,61520],[4847,4426,3793,3583,3372]]],[[[60135,54906,47062,44448,41833],[3036,2772,2376,2244,2112]],[[62740,57285,49101,46373,43645],[3918,3577,3066,2896,2725]],[[79039,72166,61856,58420,54983],[4917,4489,3848,3634,3420]],[[104364,95289,81676,77139,72601],[6111,5580,4783,4517,4251]],[[135451,123672,106005,100116,94227],[7424,6778,5810,5487,5164]]],[[[69155,63142,54122,51115,48108],[3492,3188,2733,2581,2429]],[[72151,65877,56466,53329,50192],[4505,4113,3526,3330,3134]],[[90895,82991,71135,67183,63231],[5654,5162,4425,4179,3933]],[[120019,109582,93928,88709,83491],[7028,6417,5500,5195,4889]],[[155768,142223,121906,115133,108361],[8537,7795,6681,6310,5939]]],[[[60135,54906,54906,47062,44448,41833],[3036,3036,2772,2376,2244,2112]],[[62740,57285,57285,49101,46373,43645],[3918,3918,3577,3066,2896,2725]],[[79039,72166,72166,61856,58420,54983],[4917,4917,4489,3848,3634,3420]],[[104364,95289,95289,81676,77139,72601],[6111,6111,5580,4783,4517,4251]],[[135451,123672,123672,106005,100116,94227],[7424,7424,6778,5810,5487,5164]]]];
HFH.MEM_OF = {210001:'0:0042013',210002:'1:0042013',210003:'1:0042013',210004:'1:0042013',210005:'2:0042013',210006:'2:0042013',211103:'0:0042013',211105:'0:0042013',211204:'0:0042013',211506:'0:0042013',211604:'0:0042013',211608:'0:0042013',211704:'3:0042013',212201:'0:0042013',212301:'4:0042013',212510:'4:0042013',212605:'3:0042013',212701:'0:0042013',212704:'0:0042103',212705:'0:0042013',215004:'4:0042013',215005:'4:0042013',215104:'4:0040213',215201:'4:0042013',215206:'4:0023041',215304:'4:0023041',215306:'4:0023041',215502:'4:0023041',215504:'4:0042013',215505:'4:0021403',215604:'4:0042013',215701:'4:0042013',215703:'4:0021403',220001:'0:0040213',220002:'1:0040213',220003:'1:0040213',220004:'1:0040213',220005:'2:0040213',220006:'2:0040213',221110:'0:0040213',221111:'0:0040213',221301:'3:0040213',221311:'0:0040213',221331:'0:0040213',221507:'0:0040213',221605:'0:0040213',221702:'0:0040213',222606:'5:1250304',222710:'0:0040213',225001:'4:0021034',225103:'4:1120304',225203:'4:1120304',225301:'4:0020134',225302:'4:2230014',225305:'4:0040132',225601:'4:0040213',225702:'4:1120304',225802:'4:0020134',225901:'4:0040132',226001:'4:2230014',226101:'4:0020134',226102:'4:1321004',230001:'0:2201304',230002:'1:2201304',230003:'1:2201304',230004:'1:2201304',230005:'2:2201304',230006:'2:2201304',231109:'3:2201304',231139:'0:2201304',231201:'3:2201304',231231:'0:2201304',231305:'0:2201304',231527:'0:2201304',231603:'0:2201304',231610:'0:2201304',231705:'0:2201304',232707:'3:2201304',235003:'4:2203014',235102:'4:2201304',235202:'4:2201304',235205:'4:1203204',235402:'4:2200314',235501:'4:2201304',235602:'4:2201304',235704:'4:2201304',235801:'4:2203014',235902:'4:1203204',240001:'0:2214030',240002:'1:2214030',240003:'1:2214030',240004:'1:2214030',240005:'2:2214030',240006:'2:2214030',241104:'0:2214030',241303:'0:2214030',241614:'0:2214030',241711:'0:2214030',242513:'4:2204031',242715:'0:2214030',245101:'4:2214030',245303:'4:2204031',245507:'4:2214030',245605:'4:2204031',245903:'4:2204031',250001:'0:0041023',250002:'1:0041023',250003:'1:0041023',250004:'1:0041023',250005:'2:0041023',250006:'2:0041023',251101:'0:0041023',251216:'0:0041023',251503:'0:0041023',251601:'3:0041023',251707:'0:0041023',252711:'3:0041023',255204:'4:0021403',255401:'4:0042013',255503:'4:0021403',255506:'4:0041023',255603:'4:0001423',256002:'4:0023041'};
// the base stats of one memory on one level: exact from the table, else the rounded values per rarity
HFH.MEM_STATS = ['Quick', 'Power', 'Set', 'Block', 'Receive', 'Serve', 'Save'];
HFH.memStats = function (m, level, D, unbroken) {
  const out = {}; if (!m) return out;
  const L = level == null || level === '' || isNaN(+level) ? 80 : Math.max(1, Math.min(80, Math.round(+level)));
  const of = HFH.MEM_OF[m.id];
  if (of) {
    const [t, rung] = of.split(':'), [start, growth] = HFH.MEM_ATTR[+t][[20, 40, 60, 70].filter(x => L > x || (L === x && !unbroken)).length];
    HFH.MEM_STATS.forEach((st, i) => { const r = +rung[i]; out[st] = (start[r] + L * growth[r]) / 1000; });
    return out;
  }
  D = D || HFH.DATA;
  const vals = D.memBase[m.baseRarity] || D.memBase[m.rarity], order = D.memBase[m.order], mf = HFH.memLevelF(L);
  if (vals && order) order.forEach((st, i) => { for (const k of st === 'PowerQuick' ? ['Power', 'Quick'] : [st]) out[k] = (vals[i] || 0) * mf; });
  return out;
};
HFH.applyMemory = function (p, sim) {
  const mc = p.cfg.memory; if (!mc || !mc.id) return;
  const m = ((sim && sim.D) || HFH.DATA).memById[mc.id]; if (!m) return;   // 4.63.291: region data (Global values of a memory)
  const lv = mc.lv || 5;
  p.memory = m; p.memLv = lv;
  // base stats: the memory on its level (memory.level, without it Lv. 80)
  for (const [st, v] of Object.entries(HFH.memStats(m, mc.level, null, mc.unbroken))) sim.addBuff(p, 'mem:base:' + st, st, v, {mode: 'flat'});
  if (m.pos !== p.role) { p.memNote = 'Position passt nicht – nur Grundwerte'; return; }
  const P = i => pv(m.params[i], lv);
  const custom = HFH.MEMS[m.id] || (sim.cc['m' + m.id] && (HFH.MEMS_SR || {})[m.id]);   // SR memories: each with its own switch (proposal, off)
  if (custom) { p.memKind = 'full'; custom(HFH.kitApi(p, sim), P); return; }
  p.memKind = 'generic';
  const clauses = m.desc.replace(/\\n/g, ';').split(/;|\. /);
  for (const c of clauses) {
    if (/\bwhen|\bif\b|while|for every|each time|after|during|chance|until|lasting|stack|opponent|your side|your players|teammate/i.test(c)) continue;
    const mm = c.match(/increases? (?:the )?equipper'?s? ([A-Za-z\/ &]+?)(?: stat| stats)?(?: on sets)? by \{(\d+)\}%/i);
    if (!mm) continue;
    // 4.63.323: Global gives Reflex where the text of memory 240003 says Defense Technique (rule glNoyaMem)
    for (const w of mm[1].split(/ and |\/|, | & /)) { let st = HFH.statWord(w); if (st === 'DefTech' && m.id === 240003 && sim.cc.glNoyaMem && !sim.debJp) st = 'Reflex'; if (st) sim.addBuff(p, 'mem:' + st, st, P(+mm[2])); }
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
// set -> number of pieces (2 and more): from the circle or the 4-set and 2-set of the list, plus the pieces below Legendary
// that an account import keeps apart (pot.low: the circle holds Legendary pieces only)
HFH.potSetsOf = c => {
  const n = {}, add = (s, k) => { if (s) n[s] = (n[s] || 0) + (+k || 0); };
  if (c && c.sets) for (const [s, k] of Object.entries(c.sets)) add(s, k);
  else if (c) { add(c.set4, 4); add(c.set2, 2); }
  for (const [s, k] of Object.entries((c && c.low && c.low.sets) || {})) add(s, k);
  for (const s of Object.keys(n)) if (n[s] < 2) delete n[s];
  return n;
};
// Percent values of potentials count on the base value only (mode 'base'), like the Stats Info screen in game.
HFH.applyPotential = function (p, sim) {
  const c = p.cfg.pot; if (!c) return;
  let n = 0;
  const buffs = Object.entries(HFH.potBuff(c)).concat(Object.entries((c.low && c.low.buff) || {}));
  for (const [k, v0] of buffs) {
    const v = +v0 || 0; if (!v) continue; n++;
    const m = String(k).match(SUBRX);
    if (m) sim.addBuff(p, 'pot:' + m[1] + ':' + n, m[1], v, {mode: m[2] === 'Pct' ? 'base' : 'flat'});
    else if (HFH.POT_SEC.includes(k)) sim.addBuff(p, 'pot:' + k + ':' + n, k, v);
  }
  // set bonuses: from the six pieces of the potential circle (also 2 + 2 + 2), otherwise from the 4-set and the 2-set of the list
  for (const [s, k] of Object.entries(HFH.potSetsOf(c))) HFH.potSet(p, sim, s, k);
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
    case 'Precise Set': on('preAction', a => { if (me(a) && (a.type === 'set' || (sim.cc.psDump && a.type === 'dump'))) a.bonus.push({ref: 'Set', pct: 15}); }); break;
    case 'Power Vibe': sim.addBuff(p, 'pv4', 'Awareness', 15); on('preAction', a => { if (me(a) && HFH.isPower(a)) (a.critStr = (a.critStr || 0) + 10); }); break;
    case 'Power Rise': on('preAction', a => { if (me(a) && HFH.isPower(a)) sim.addBuff(p, 'pr4', 'AtkTech', 10, {dur: {nc: 1}}); }); on('score', e => { if (e.scorer === p && e.action && HFH.isPower(e.action)) sim.heal(p, 5, 'Power Rise'); }); break;
    case 'Rapid Quick Attack':
      on('preAction', a => { if (sim.flow('rq4Now') && me(a) && HFH.isQuick(a) && a.skill) sim.addBuff(p, 'rq4', 'Quick', 5, {max: 5}); });   // rule rq4Now
      on('action', a => { if (!sim.flow('rq4Now') && me(a) && HFH.isQuick(a)) sim.addBuff(p, 'rq4', 'Quick', 5, {max: 5}); }); break;
    case 'Sharp Sense': sim.addBuff(p, 'ss4', 'Awareness', 15); on('preAction', a => { if (me(a) && HFH.isQuick(a)) (a.critStr = (a.critStr || 0) + 10); }); break;
    case 'Precise Block': on('preAction', a => { if (me(a) && a.type === 'block' && a.opp && a.opp.sub === 'power') a.bonus.push({ref: 'Block', pct: 20}); }); break;
    case 'Block Movement': on('preAction', a => { if (me(a) && a.type === 'block' && sim.frontRow().some(q => q !== p && HFH.blockTypes(q))) a.bonus.push({ref: 'Block', pct: 20}); }); break;
    case 'Assist Receive': on('receiveEnd', e => { if (e.a.actor === p && !e.free && e.quality === 'PERFECT') sim.nextSpikeBonus = (sim.nextSpikeBonus || 0) + 30; }); break;   // 5052412 SelfFormulaIsCatch: not a free ball
    case 'Supreme Receive': on('preAction', a => { if (me(a) && a.type === 'receive' && a.opp && a.opp.sub === 'quick') a.bonus.push({ref: 'Receive', pct: 30}); }); break;
    case 'Morale Surge': on('action', a => { if (me(a) && a.type === 'spike') sim.addMorale(5); }); sim.aura({stat: 'Awareness', val: 10, on: q => q === p && sim.isAwakened()}); sim.aura({stat: 'Strength', val: 20, on: q => q === p && sim.isAwakened()}); break;
    case 'Awareness EnH.': sim.addBuff(p, 'ae4', 'Awareness', 22.5); on('action', a => { if (me(a) && a.crit) { sim.addBuff(p, 'ae4a', 'Awareness', -10, {max: 3}); sim.addBuff(p, 'ae4q', 'Quick', 5, {max: 3}); } }); break;
    case 'Setter Dump': sim.addBuff(p, 'sd4', 'Awareness', 10); on('preAction', a => { if (me(a) && a.type === 'dump') a.critStr = (a.critStr || 0) + 30; }); break;
    case 'Forceful Guard': sim.addBuff(p, 'fg4', 'Spirit', 15); on('action', a => { if (me(a) && a.crit && (a.type === 'receive' || a.type === 'block')) { p.st.fgNext = a.type; (p.st.fgW = p.st.fgW || {})[a.type] = true; } }); on('preAction', a => { if (me(a) && (a.isSkill || sim.cc.fgAll) && (sim.cc.fgOwn ? p.st.fgW && p.st.fgW[a.type] : p.st.fgNext)) { a.bonus.push({pct: 20}); p.st.fgNext = false; if (p.st.fgW) p.st.fgW[a.type] = false; } }); break;
    case 'Status EnH.': sim.aura({stat: 'Awareness', val: 10, on: q => q === p && q.stamina < 70}); on('heal', e => {
      if (e.p !== p) return;
      if (sim.cc.seHeal) { if (e.own || p.st.seAt === sim.actNo) return; p.st.seAt = sim.actNo; } else if (!(e.n > 0)) return;
      sim.addBuff(p, 'se4', 'Strength', 10, {max: 3}); }); break;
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
    const mem = b.chars.map(id => sim.players.filter(q => q.id === id)), onc = l => { for (const q of l) if (q.onCourt) return true; return false; };
    const live = b.id === 1183 ? () => !ends || meets(b, id => sim.players.some(q => q.id === id && q.onCourt)) : () => { if (!ends) return true; for (const l of mem) if (!onc(l)) return false; return true; };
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
    sim.withSrc({kind: 'bond', name: b.name, id: b.id}, () => fn(w, i => pv(b.params[i], star), b));
    inAct = false;
    for (const q of sim.players) for (const sk of q.skills.slice(before.get(q))) { const c = sk.cond; sk.cond = (...a) => live() && (!c || c(...a)); }
    // 4.63.250: buffs a bond gave once stay when a member leaves (Garena sends no removal for them: captures garena2, hfa_1, hfa_3,
    // hfa_series1, private server docs/garena-abgleich.md); its handlers, auras and combos still stop. bondBuffsStay: false = old way
    if (ends && statics.length && sim.cc.bondBuffsStay === false) {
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
  // rule schoolStart (captures 11/12 2026, 107 matches with the bonus): the game gives the bonus to the players who start the match
  // (the libero too, nobody on the bench) as a share of the card's bare base value, once in the start value and once more at the
  // beginning of the match (Korai Power 7,391.4 -> 7,684.2 -> 7,977.0 = twice 15 % of 1,952). schuleImStartwert: start values out of a
  // capture already hold the first of the two.
  const twice = sim.cc.schoolStart && ['Karasuno', 'Aoba Johsai', 'Nekoma', 'Date Kogyo', 'Johzenji'].includes(s),
    // the second one does not count Futakuchi (After-School) and Kenma (Term-End): with them as the fourth player it never came (51 and 3 matches)
    inUp = q => q.onCourt || q.isLibero || q.replaced,
    four = () => { let c = 0; for (const p of sim.players) if (p.school === s && p.id !== 5104 && p.id !== 5801 && inUp(p)) c++; return c >= 4; }, inStart = !!(sim.team && sim.team.schuleImStartwert);
  const A = (stat, v) => { if (!twice) { sim.aura({stat, val: v, on: all}); return; }
    // first: part of the start value, the percentages of the match count on it; second: a fixed value on top, they do not (Korai: every 5 % stack is 307.2 = 5 % of 6,144.25, not of 6,437)
    if (!inStart) for (const q of sim.players) if (q.starter) sim.addBuff(q, 'school:' + s, stat, v, {mode: 'base'});
    // second: for the same starters, only while four of the school are in the line-up (a player replaced by the libero and the libero count, a player who was subbed out does not)
    for (const t of stat === 'PowerQuick' ? ['Power', 'Quick'] : [stat]) sim.aura({stat: t, mode: 'flat', val: q => q.base[t] * v / 100, on: q => q.starter && inUp(q) && four()}); };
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
// Which of them can be active (rule collOut, 4.63.323): a bond works once the account holds all its members. So in a Global match a bond
// with a member Global does not have yet stays off, and the bonds only Japan's gallery has (b.jp) count with Japan's newest cards only. A
// level computed from the cards you own counts everywhere. false: every bond of the common list, as up to 4.63.322
HFH.collOut = (b, sim) => {
  if (sim.cc && sim.cc.collOut === false) return !b.jp;
  if (sim.debJp || (sim.team && sim.team.collAuto && +sim.team.collAuto[b.id] > 0)) return true;
  return !b.jp && (!!(sim.D && sim.D.glf) || Object.keys(b.chars).every(id => HFH.isGlobal(+id)));
};
HFH.applyCollection = function (p, sim) {
  const t = HFH.DATA.collLevels; if (!t) return;
  for (const {b, stat} of HFH.collOf(p.id)) {
    const L = HFH.collOut(b, sim) ? HFH.collLevel(sim.team, b.id) : 0; if (!L) continue;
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
  5902: [['Quick', 250, 'flat'], ['Serve', 250, 'flat'], ['Set', 6.5, 'base'], ['Block', 250, 'flat'], ['Set', 250, 'flat'], ['Serve', 6.5, 'base']],   // Global table 250, JP +280 (HFH.JP_VALUES.train, 28.11.2026)
  5903: [['Save', 280, 'flat'], ['Set', 280, 'flat'], ['Receive', 6.5, 'base'], ['Reflex', 5, 'flat'], ['Receive', 280, 'flat'], ['Set', 6.5, 'base']],
  // 28.11.2026: rows missing until now, from the game table train (Global = JP; 6102 Global 250, JP 280)
  2301: [['Block', 280, 'flat'], ['Receive', 280, 'flat'], ['Power', 6.5, 'base'], ['Serve', 280, 'flat'], ['Power', 280, 'flat'], ['Receive', 6.5, 'base']],
  5505: [['Serve', 280, 'flat'], ['Power', 280, 'flat'], ['Receive', 6.5, 'base'], ['Block', 280, 'flat'], ['Receive', 280, 'flat'], ['Power', 6.5, 'base']],
  5506: [['Block', 280, 'flat'], ['Receive', 280, 'flat'], ['Power', 6.5, 'base'], ['Serve', 280, 'flat'], ['Power', 280, 'flat'], ['Receive', 6.5, 'base']],
  5507: [['Save', 280, 'flat'], ['Set', 280, 'flat'], ['Receive', 6.5, 'base'], ['Reflex', 5, 'flat'], ['Receive', 280, 'flat'], ['Set', 6.5, 'base']],
  5604: [['Serve', 280, 'flat'], ['Power', 280, 'flat'], ['Receive', 6.5, 'base'], ['Block', 280, 'flat'], ['Receive', 280, 'flat'], ['Power', 6.5, 'base']],
  5605: [['Save', 280, 'flat'], ['Receive', 280, 'flat'], ['Set', 6.5, 'base'], ['Reflex', 5, 'flat'], ['Set', 280, 'flat'], ['Receive', 6.5, 'base']],
  5703: [['Receive', 280, 'flat'], ['Power', 280, 'flat'], ['Serve', 6.5, 'base'], ['Block', 280, 'flat'], ['Serve', 280, 'flat'], ['Power', 6.5, 'base']],
  5704: [['Power', 280, 'flat'], ['Set', 280, 'flat'], ['Serve', 6.5, 'base'], ['Block', 280, 'flat'], ['Serve', 280, 'flat'], ['Set', 6.5, 'base']],
  6101: [['Receive', 280, 'flat'], ['Quick', 280, 'flat'], ['Block', 6.5, 'base'], ['Serve', 280, 'flat'], ['Block', 280, 'flat'], ['Quick', 6.5, 'base']],
  6102: [['Quick', 250, 'flat'], ['Serve', 250, 'flat'], ['Block', 6.5, 'base'], ['Block', 250, 'flat'], ['Set', 250, 'flat'], ['Serve', 6.5, 'base']],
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
  const jpFlat = sim.jp && HFH.JP_VALUES && HFH.JP_VALUES.train[p.id];   // 4.63.245: JP gives +280 where Global still gives +250
  steps.slice(0, done).forEach(([st, v, mode], i) => sim.addBuff(p, 'train:' + i, st, jpFlat && mode === 'flat' ? jpFlat : v, {mode}));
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
  // N cards: their S3 is no training skill (skilllist unlockcondition "1,2"); all others have one ("2,7", 28.11.2026)
  trainNone: [3102, 3103, 3104, 3105, 3106, 3201, 3203, 3210, 3212],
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
  const p = {cfg, id: ch.id, role: ch.pos, rarity: ch.rarity, R, level: lv, base: HFH.baseStats(ch.id, lv, true, HFH.cfgStar(cfg)), secBase: HFH.baseSec(ch.id), buffs: [], skills: [], st: {}, stamina: 100};
  const fake = {team: {collLv: ctx.collLv, collLvs: ctx.collLvs, collAuto: ctx.collAuto, collScan: ctx.collScan}, players: [p], auras: [], cc: {training: ctx.training !== false, gallery: ctx.gallery, collOut: ctx.collOut}, debJp: ctx.jp != null ? !!ctx.jp : !HFH.isGlobal(ch.id), on() {}, aura() {}, addMorale() {}, heal() {}, isAwakened: () => false, frontRow: () => [], court: () => [], addPB() {}};
  fake.addBuff = HFH.Sim.prototype.addBuff; fake.modsFor = HFH.Sim.prototype.modsFor;
  // memory base stats on its level; the exclusive effect is not part of Stats Info
  const mc = cfg.memory, m = mc && mc.id ? D.memById[mc.id] : null;
  if (m) for (const [st, v] of Object.entries(HFH.memStats(m, mc.level, D, mc.unbroken))) fake.addBuff(p, 'mem:' + st, st, v, {mode: 'flat'});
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
  const ps = cfg.pot ? HFH.potSetsOf(cfg.pot) : {}, s4 = Object.keys(ps).find(k => ps[k] >= 4) || null;
  const set4 = s4 && !T.set4None.includes(s4) ? T.set4 : 0;
  const mc = cfg.memory, m = mc && mc.id ? D.memById[mc.id] : null;
  const memFit = !!(m && (!m.pos || m.pos === ch.pos));
  const memPts = memFit ? (HFH.rtMemPts(m)[Math.max(1, Math.min(5, +mc.lv || 5)) - 1] || 0) : 0;
  const train = +sk.S3 >= 1 ? HFH.rtTrain(ch) : 0;
  const parts = {bonus: bonusR, skills: (skPts + resPts) * kF, set4: set4 * kF, mem: memPts * kF, train};
  const extra = parts.bonus + parts.skills + parts.set4 + parts.mem + parts.train;
  return {total: Math.floor(hex + extra + 1e-6), hex: Math.floor(hex + 1e-6), extra: Math.round(extra), parts, bonus, skills, spikeStat, hexW, memFit, star, stats: s};
};

// ------------------------------------------------------------- bond rating
// Deployment bonds in the team rating (client TeamCalculator.GetFetterPlayerPower + GetTeamFetterIdLevelsByPlayersAndType,
// 28.11. / 08.12.2026): a bond counts when at least trammel.CharacterNumber of its members stand in the lineup (6 on the court
// + libero; all members, only 1183 needs 2 of 3). Its level is the lowest card star of those members - 1. Power =
// floor(sum of the members' skillpowerfactor / number of members) x TrammeIsStrength[level - 1], summed and / 10000; the sum
// takes every member of the team, the bench too (a missing member counts 0). TrammeIsStrength: 438..1236 for 10 bonds,
// 62..238 for all others (1264 / 1265 are not in the tables yet: like the others).
HFH.BOND_STR = {big: [1001, 1019, 1026, 1031, 1104, 1131, 1171, 1185, 1233, 1242], hi: [438, 549, 714, 941, 1236], lo: [62, 86, 121, 171, 238]};
HFH.rtLineup = team => { const D = HFH.DATA; return team && D ? [...Object.values(team.slots || {}), team.libero].filter(p => p && D.charById[p.id]) : []; };
HFH.rtSkf = p => { const ch = HFH.DATA.charById[p.id], lvl = p.lv || 80; return HFH.rtAt((HFH.RT.skf[ch.rarity] || HFH.RT.skf.SR)[HFH.starOf(lvl, p.stars)], lvl); };
HFH.bondRating = function (team) {
  const D = HFH.DATA, out = {total: 0, list: []}; if (!team || !D) return out;
  const cfgs = HFH.rtLineup(team), by = new Map(cfgs.map(p => [p.id, p]));
  const all = new Map(cfgs.map(p => [p.id, p])); for (const p of team.bench || []) if (p && D.charById[p.id] && !all.has(p.id)) all.set(p.id, p);
  const need = b => b.id === 1183 ? 2 : b.chars.length;
  let sum = 0;
  for (const b of D.bonds || []) {
    const here = b.chars.filter(id => by.has(id)); if (here.length < need(b)) continue;
    const set = (team.bondStars && team.bondStars[b.id]) || team.bondStar;
    const lv = Math.max(1, Math.min(5, Math.round(+set || Math.min(...here.map(id => HFH.starOf(by.get(id).lv || 80, by.get(id).stars))) - 1)));
    const str = (HFH.BOND_STR.big.includes(b.id) ? HFH.BOND_STR.hi : HFH.BOND_STR.lo)[lv - 1];
    const f = b.chars.reduce((a, id) => a + (all.has(id) ? HFH.rtSkf(all.get(id)) : 0), 0);
    const v = Math.floor(f / b.chars.length) * str; sum += v;
    out.list.push({id: b.id, name: b.name, lv, pts: v / 10000});
  }
  out.total = Math.floor(sum / 10000);
  return out;
};

// School bond in the team rating (client TeamCalculator.CalcPower: fetterSchoolAttrPower + GetFetterSchoolSkillPower, 08.12.2026).
// Active with 4 or more players of one school in the lineup (6 + libero). Its stats count on ALL 7 players: percent of the white
// base value (trammelproperty 2xx) on the rated stats (own attack stat, Set, Serve, Receive, Block, Save), flat bonus stats
// x propertypowerfactor; Fukurodani and Johzenji (no stats) count floor(1380 x sum of the 7 skillpowerfactors / 7) x 7 / 10000.
// Checked on the captured Garena rooms: the rooms that were +1 077 / +1 188 / +1 518 above the formula without it come out
// exact (1 077) or on the -43 / +43 rest the other rooms show.
HFH.SCHOOL_RT = {Karasuno: {pct: {Quick: 1000, Power: 1000}}, 'Aoba Johsai': {pct: {Power: 1500}}, Nekoma: {pct: {Receive: 1500}},
  'Date Kogyo': {pct: {Block: 1500}}, Shiratorizawa: {flat: {Awareness: 1000, Strength: 1000}}, Inarizaki: {flat: {AtkTech: 500, DefTech: 500}},
  Fukurodani: {str: 1380}, Johzenji: {str: 1380}};
HFH.schoolRating = function (team) {
  const D = HFH.DATA, out = {total: 0, school: null}; if (!team || !D) return out;
  const cfgs = HFH.rtLineup(team), cnt = {};
  for (const p of cfgs) { const s = D.charById[p.id].school; if (s) cnt[s] = (cnt[s] || 0) + 1; }
  const school = Object.keys(cnt).find(k => cnt[k] >= 4 && HFH.SCHOOL_RT[k]); if (!school) return out;
  const R = HFH.SCHOOL_RT[school]; out.school = school;
  let attr = 0;
  for (const p of cfgs) {
    const lvl = p.lv || 80, star = HFH.starOf(lvl, p.stars), base = HFH.baseStats(p.id, lvl, true, HFH.cfgStar(p)) || {};
    const rated = [HFH.rtSpike(p.id), 'Set', 'Serve', 'Receive', 'Block', 'Save'];
    for (const [k, x] of Object.entries(R.pct || {})) if (rated.includes(k)) attr += (base[k] || 0) * x;
    for (const [k, x] of Object.entries(R.flat || {})) attr += x * Math.round(HFH.rtSecF(k, lvl, star) * 100);
  }
  let skill = 0;
  if (R.str) { const f = cfgs.reduce((a, p) => a + HFH.rtSkf(p), 0); skill = Math.floor(R.str * f / 7) * cfgs.length; }
  out.total = Math.floor(attr / 10000) + Math.floor(skill / 10000);
  return out;
};

// Cheers in the team rating (client TeamCalculator.CalcPower, 28.11.2026): the stats of all collected cheers plus the basic
// stats of the deployed ones, on the 6 rated stats (own attack stat, Set, Serve, Receive, Block, Save) of each of the 7 players.
// ct = HFH.cheerTeam(state). Checked: the cheer state of 30.10.2026 gives the Rating Bonus read in the game (16180) exactly.
HFH.cheerRating = function (ct, team) {
  if (!ct || !ct.buff || !team || !HFH.DATA) return 0;
  const b = ct.buff, dep = (ct.deploy || []).reduce((a, d) => a + (+d.basic || 0), 0), rest = ['Set', 'Serve', 'Receive', 'Block', 'Save'].reduce((a, k) => a + (+b[k] || 0), 0);
  return [...Object.values(team.slots || {}), team.libero].filter(p => p && HFH.DATA.charById[p.id]).reduce((a, p) => a + rest + (+b[HFH.rtSpike(p.id)] || 0) + 6 * dep, 0);
};

// ------------------------------------------------------------- coaches
// Seen in the game (31.10.2026, main account, only viewed): the three values of the Expert Guidance belong to the
// coach rarity (Rare/Epic/Legendary = c.lv 1/2/3); a Legendary coach on Lv1 already has the third value.
// The coach level (1..15, c.level) gives basic stats on Set, Serve, Receive, Block, Save and Spike (Quick and Power):
// coachlist.PropertyNumber of the rarity + coachlevel.Property of the level (game tables, 28.11.2026): Legendary 42 + 12 per
// level (Lv15 210), Epic 36 + 10..11 per level (Lv15 179), Rare 29 + 8..9 per level (Lv15 147). In-game help: deploying a coach
// enhances the team's stats.
// Positional Advantages (PA): one at each of Lv3, 6, 9, 12, 15 (c.pas, up to 5), each for one position (WS, MB, S, OP, Li);
// it works for the players of that position. 4 rarities: Rare (blue), Epic (purple), Legendary (orange), Mythic (red).
// Rating (client TeamCalculator.CalcPower, 28.11.2026): the coach's basic stats on the 6 rated stats of the 7 players (42 x basic)
// + coachlist.ForceNumber of the rarity (600 / 1000 / 2000) + coachbuff.ForceNumber of every PA: Rare 600, Epic 700..1000,
// Legendary 1000..2000, Mythic 2000..4000 by its value. Exact on all 12 coaches seen in the game (test/coach_check.js).
HFH.COACH = {
  base: {1: 29, 2: 36, 3: 42},
  lvAdd: {1: [0, 9, 17, 26, 34, 42, 51, 59, 68, 76, 84, 93, 101, 110, 118], 2: [0, 10, 20, 30, 41, 51, 61, 71, 81, 92, 102, 112, 122, 132, 143]},
  basic: (L, r) => { L = Math.max(1, Math.min(15, Math.round(+L) || 15)); r = [1, 2, 3].includes(+r) ? +r : 3;
    return HFH.COACH.base[r] + (r === 3 ? 12 * (L - 1) : HFH.COACH.lvAdd[r][L - 1]); },
  force: {1: 600, 2: 1000, 3: 2000},
  // PA force: [lowest value of the first parameter, step, force per step]; by tier, with the PAs that differ
  paF: (() => { const M = [2000, 2284, 2570, 2856, 3142, 3428, 3714, 4000], O = [1000, 1142, 1285, 1428, 1571, 1714, 1857, 2000];
    return {r: [4, 1, M], o: [3, 1, O], p: [3, 1, [700, 800, 900, 1000]], b: [35, 1, [600]],
      r1: [6, 2, [2000, 2284, 2570, 2856, 3142, 3714, 4000, 4000]], r2: [20, 5, M], r8: [20, 5, M], o1: [4, 2, O], o2: [15, 5, O], o8: [15, 5, O]}; })()};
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
HFH.coachRarity = c => [1, 2, 3].includes(+(c && c.lv)) ? +c.lv : 3;
HFH.coachBasic = c => +(c && c.basic) > 0 ? +c.basic : HFH.COACH.basic(HFH.coachLevel(c), HFH.coachRarity(c));
HFH.paForce = pa => { const d = HFH.paById(pa && pa.t); if (!d) return 0;
  const [lo, st, f] = HFH.COACH.paF[d.id] || HFH.COACH.paF[d.t], v = HFH.paVals(pa)[0];
  return f[Math.max(0, Math.min(f.length - 1, Math.floor((v - lo) / st + 1e-6)))]; };
// the coach's rating from the tables (name kept for older callers; exact, no longer an estimate)
HFH.coachRatingEst = c => !c || !c.id ? 0 : 42 * HFH.coachBasic(c) + HFH.COACH.force[HFH.coachRarity(c)] + HFH.coachPAs(c).reduce((a, pa) => a + HFH.paForce(pa), 0);
HFH.coachRating = c => !c || !c.id ? 0 : (+c.rating > 0 ? +c.rating : HFH.coachRatingEst(c));
// Skills of the Club Contest opponent that lower our players' stats (rule oppSchoolSkills, 4.63.336; needs cc.oppSchool, the school of the
// week). Inarizaki, 21 captured matches of 12/2026:
//   Akagi S3 [Pressure] (27153211): our player who starts a power spike has -8 % Power for 3 net crossings, one stack more for every
//     further power spike in that time; it already counts for the same spike. It comes after the kits' own checks at the spike's start: whether a
//     card that asks for a debuff sees it on that same spike is open, no capture shows it
//   Suna S3 [Misread] (27103211): his quick spike gives our front row -10 % Block for 8 net crossings (72 of 76)
//     a further one only renews it (one stack in 1,500 of 1,521 reports, though the table allows 10)
HFH.applyOppSchool = function (sim) {
  // rule oppOsamu (off): Osamu Miya S3 lowers the Receive of our back row by 10 % for 10 net crossings (27113131, buff 1511). Captures
  // 31.12.2026: 53 of 53 of his Ults and 16 of 24 of his spikes without a set; together 29 % of Inarizaki's Power Spikes. A replay names him (e.osamu)
  if (sim.cc.oppOsamu && HFH.oppSchoolOf(sim.cc) === 'Inarizaki') sim.on('oppSpike', e => { if (e.osamu != null ? e.osamu : e.sub !== 'quick' && sim.chance(0.29)) for (const q of sim.backRow()) sim.addDebuff(q, 'oppOsamu', 'Receive', -10, {dur: {nc: 10}, replace: true}); });
  // rule oppKinBlock (4.63.342): the quick spike skill of Aoba Johsai's Kindaichi (12124111, buff 12121111) gives our front row -10 % Block for 2 net
  // crossings (26 of 27). A replay names the skill (e.sk); in free play it is 14 % of the spikes (35 of 244)
  if (HFH.oppSchoolOf(sim.cc) === 'Aoba Johsai' && sim.cc.oppKinBlock) {
    let until = 0; sim.on('oppSpike', e => { if (sim.flow('oppKinBlock') && (e.sk != null ? Math.floor(e.sk / 1e4) === 1212 : sim.chance(0.14))) until = sim.ncTotal + 2; });
    sim.on('preAction', x => { if (x.type === 'block' && sim.ncTotal < until) x.bonus.push({ref: 'Block', pct: -10}); });
  }
  if (!sim.cc.oppSchoolSkills || HFH.oppSchoolOf(sim.cc) !== 'Inarizaki') return;
  sim.on('preAction', a => { if (HFH.isSpike(a) && a.sub !== 'quick') sim.addDebuff(a.actor, 'oppPress', 'Power', -8, {max: 99, dur: {nc: 3}}); });
  sim.on('oppSpike', e => { if (e.sub === 'quick') for (const q of sim.frontRow()) sim.addDebuff(q, 'oppMisread', 'Block', -10, {dur: {nc: 8}, replace: true}); });
};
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
      // rule coachPaBlock: it already counts for the block that starts it (6112151-158 TimePoint 2, before the formula)
      sim.on(sim.cc.coachPaBlock ? 'preAction' : 'action', a => { if (a.type === 'block' && here(a.actor)) sim.addBuff(a.actor, key + 'def', 'DefTech', v[0], {dur: {nc: v[1]}, replace: true}); });
      if (d.id === 'r1') sim.on('blockEnd', e => { if (e.quality === 'PERFECT') for (const p of (e.blockers || [])) if (here(p)) sim.removeDebuff(p); });
      break;
    case 'r2': case 'o2':
      // rule coachPaLead: only the player who blocks counts, not those who jump along (Iwaizumi beside the blocker: 0 of 41 receives with the bonus, captures 31.12.2026)
      sim.on('blockEnd', e => { if (e.quality === 'BAD' && (sim.cc.coachPaLead ? (e.blockers || []).slice(0, 1) : e.blockers || []).some(here)) for (const q of sim.court()) if (q.back) sim.addPB(q, key + 'rec', v[0], {filter: x => x.type === 'receive', ref: 'Receive', dur: {nc: v[1]}, replace: true}); });
      break;
    case 'r3': case 'o3':
      sim.on('action', a => { if (a.type === 'set' && here(a.actor)) { nextSpike('AtkTech', v[0]); if (d.id === 'r3') nextSpike('PowerQuick', v[1]); } });
      break;
    case 'r4': sim.on(sim.cc.paHealFirst ? 'midDrain' : 'skill', a => { if ((a.skill || !sim.cc.paHealFirst) && here(a.actor)) sim.heal(a.actor, v[0], 'Coach PA', true); }); break;
    case 'o4': sim.on(sim.cc.paHealFirst ? 'midDrain' : 'ult', a => {
      // rule paO4Once: a second Ultimate of the same player before the ball crosses the net gives nothing (the crossing before a block is already counted here)
      const nc = sim.ncTotal - (a.type === 'block' ? 0.5 : 0);
      if ((sim.cc.paHealFirst && !a.isUlt) || !here(a.actor) || (sim.cc.paO4Once && a.actor.st.o4nc === nc)) return;
      a.actor.st.o4nc = nc; sim.heal(a.actor, v[0], 'Coach PA', true);
    }); break;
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
      if (d.t === 'p') for (const p of team) { sim.addBuff(p, key + 'pct', d.stat, v[0], {mode: 'base'});
        // rule coachPaPct: the start value already holds the percentage of the base value; in the match the same percentage comes once more
        // on the whole start value (captures 12/2026: buffs 6111001-6111064, e.g. Kuroo Block 5,001.5 with it, then +300.1 = 6 %)
        if (sim.cc.coachPaPct) sim.addBuff(p, key + 'pctM', d.stat, v[0]); }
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
        // rule ukaiAllUlts (4.63.313): the cut reaches every Ult of the target, not only S4. With Korai
        // (Winter Sports) R4 the three Versatile contacts are Ults too (captures: Ukai on Korai with R4, 24 Versatile receives 2 net
        // crossings apart in 9 matches; another coach 0 in 14 matches)
        const ults = t ? t.skills.filter(s => s === ult || (sim.cc.ukaiAllUlts && s.isUlt())) : [];
        for (const u of ults) { if (sim.cc.coachPermanent) sim.addCdMod(u, -P(2), 'Ukai'); else sim.reduceCd(u, P(2)); }
        if (ult) { sim.coachTarget = t.short; sim.L(`Coach Ukai: ${t.short} Ult-Cooldown -${P(2)}`); }
      });
      break;
    case 2: // Irihata
      pbAll('coach:iri', P(0), a => HFH.isPower(a), 'Power');
      // rule iriNow: the stack comes at the start of the Power Spike and counts for it (buff 6100123)
      sim.on(sim.cc.iriNow ? 'preAction' : 'action', a => { if (HFH.isPower(a)) sim.addPB(a.actor, 'coach:iri2', P(1), {filter: x => HFH.isPower(x), ref: 'Power', max: P(2)}); });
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
      // rule kurDebuff (4.63.321): the Awareness cut is a debuff where the buff table marks it (6100601/611/621: JP since 26.11.2026,
      // not Global). Set once at the start; what removes debuffs can take it for the rest of the match, the Strength stays
      for (const p of sim.players) { if (sim.cc.kurDebuff && sim.debJp) sim.addDebuff(p, 'coach:kur1', 'Awareness', -30); else sim.addBuff(p, 'coach:kur1', 'Awareness', -30); sim.addBuff(p, 'coach:kur2', 'Strength', P(0)); }
      sim.on('preAction', a => { const t = a.offense ? a.actor.sec('AtkTech') : a.actor.sec('DefTech'); if (t > 40) a.bonus.push({ref: a.stat, pct: P(1)}); });
      break;
    case 8: // Takeda (JP update of 26.11.2026; coachlist 22-24, buffs 61007xx, text FID 1933471341; not tested in the game)
      // after an own Power Spike the next own Quick Spike gets ATK Technique +P(0) for its spiker, after an own Quick Spike the
      // next own Power Spike gets Strength +P(1) (crit factor); 1 stack each, used up by that spike
      sim.takedaQ = false; sim.takedaP = false;
      sim.on('preAction', a => {
        if (HFH.isQuick(a) && sim.takedaQ) { a.techAdd = (a.techAdd || 0) + P(0); sim.takedaQ = false; sim.L(`Coach Takeda: ${a.actor.short} ATK Technique +${P(0)} %`); }
        else if (HFH.isPower(a) && sim.takedaP) { a.critStr = (a.critStr || 0) + P(1); sim.takedaP = false; sim.L(`Coach Takeda: ${a.actor.short} Strength +${P(1)} %`); }
      });
      sim.on('action', a => { if (HFH.isPower(a)) sim.takedaQ = true; else if (HFH.isQuick(a)) sim.takedaP = true; });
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
// release order of SP characters (JP/TW). Global data state: up to Yaku (Fireworks Festival) (23.12.2026); on the page it moves on by date (below).
HFH.SP_ORDER = [5001, 5003, 5101, 5102, 5201, 5202, 5203, 5301, 5302, 5401, 5402, 5501, 5502, 5503, 5504, 5601, 5602, 5603, 5701, 5702, 5801, 5802, 5004, 5005, 5901, 5902, 5903, 5103, 5104, 5204, 5205, 5206, 5303, 5304, 5305, 5306, 6001, 6002, 5505, 5506, 5507, 6101, 6102, 5604, 5605, 5703, 5704];
HFH.GLOBAL_LAST = 5303;
// 4.63.294 (10.12.2026): on the page, Global moves forward on its own along the release plan of the wiki. The hub loads
// wiki/lib/release.js (window.HFH_REL, made from the game tables cardlotteryconfig/lotterypoolconfig) before this script; every SP
// character whose first Global banner has started counts as released, and HFH.GLOBAL_LAST becomes the last of them in
// HFH.SP_ORDER. Banner times are in UTC (the tables' clock, Berlin = +1 h). Without the wiki file (the CC page on its own) the dates
// below are used, as known from the release plan of 26.11.2026. HFH.GLOBAL_LAST never goes below the value above (the state the
// team search and the "Soon in Global" data were computed for: HFH.GLOBAL_LAST_DATA). Node (tools, team search) keeps that value,
// so their results do not depend on the day they run.
HFH.GLOBAL_LAST_DATA = HFH.GLOBAL_LAST;
// 24.12.2026: a card without SP can be missing in Global as well. Takeru Nakashima (UR, 2301) never had a Global banner (wiki/lib/release.js: five in Japan, and Global's "Ultra Select Recruit"
// has the other eleven UR), so he, his memory and the collection bond he shares with Hinata (Jazz) count as Japan only until the plan has a Global banner with him that has started.
// The same for the two coaches Global's tables do not have (Norimune Kurosu 7, Ittetsu Takeda 8, as HFH_COACH_JP in the wiki); nothing moves them on, take them off by hand.
HFH.GL_MISSING = {2301: 1};
HFH.GL_MISSING_COACH = {7: 1, 8: 1};
HFH.GL_RELEASE = {5205: '2026-12-09T06:00', 5206: '2026-12-23T06:00', 5303: '2026-12-23T06:00', 5304: '2027-01-06T06:00'};
// start of the first Global banner of every SP character: from the wiki's release plan when there is one, else HFH.GL_RELEASE
HFH.glReleaseDates = function (rel) {
  const out = Object.assign({}, HFH.GL_RELEASE);
  if (rel && Array.isArray(rel.gl)) {
    const sp = new Set(HFH.SP_ORDER), first = {};
    for (const b of rel.gl) for (const id of b.c || []) if (sp.has(id) && b.s && (!first[id] || b.s < first[id])) first[id] = b.s;
    for (const c of rel.chars || []) if (sp.has(c.id) && c.gl && !first[c.id]) first[c.id] = c.gl + 'T06:00';
    Object.assign(out, first);
  }
  return out;
};
const started = (s, t) => !!s && Date.parse(s.length <= 10 ? s + 'T06:00Z' : s + 'Z') <= t;
// the last SP character (in HFH.SP_ORDER) that is out in Global at the time t (ms), never before HFH.GLOBAL_LAST_DATA
HFH.globalLastAt = function (t, rel) {
  const dates = HFH.glReleaseDates(rel), ORDER = HFH.SP_ORDER;
  let k = ORDER.indexOf(HFH.GLOBAL_LAST_DATA);
  ORDER.forEach((id, i) => { if (i > k && started(dates[id], t)) k = i; });
  return ORDER[Math.max(0, k)];
};
// the cards Global still misses at the time t (ms) although HFH.GLOBAL_LAST is further on: those of HFH.GL_MISSING, and every SP character
// a later one has overtaken. Global does not always keep to the order of Japan (Kageyama (Jazz) came two weeks before Hinata (Jazz)).
// Up to the data state (HFH.GLOBAL_LAST_DATA) only a card counts as overtaken whose first Global banner is known and still ahead
HFH.glMissingAt = function (t, rel) {
  const out = Object.assign({}, HFH.GL_MISSING), dates = HFH.glReleaseDates(rel), ORDER = HFH.SP_ORDER;
  for (const b of (rel && rel.gl) || []) if (b.s && Date.parse(b.s + 'Z') <= t) for (const id of b.c || []) delete out[id];
  const k = ORDER.indexOf(HFH.GLOBAL_LAST_DATA), on = ORDER.map(id => started(dates[id], t)), n = on.lastIndexOf(true);
  ORDER.forEach((id, i) => { if (i < n && !on[i] && (dates[id] || i > k)) out[id] = 1; });
  return out;
};
if (typeof document !== 'undefined') {
  // ?gldate=2027-01-10 shows the page as on that day (to check the step ahead of time)
  let t = Date.now();
  try { const q = new URLSearchParams(location.search).get('gldate'); if (q && !isNaN(Date.parse(q))) t = Date.parse(q); } catch (e) {}
  try { HFH.GLOBAL_LAST = HFH.globalLastAt(t, root.HFH_REL); HFH.GL_MISSING = HFH.glMissingAt(t, root.HFH_REL); } catch (e) {}
  HFH.GLOBAL_FROM_PLAN = !!(root.HFH_REL && root.HFH_REL.gl);
}
// order of the player bank on hfh-builder (all 163 cards, with 'Load Low Rarity Players' on), read on 30.10.2026
HFH.BUILDER_ORDER = [5001,5003,5101,5102,5201,5202,5203,5301,5302,5401,5402,5501,5502,5503,5504,5601,5602,5603,5701,5702,5801,5802,5004,5005,5901,5902,5903,5103,5104,5204,5205,5206,5303,5304,5305,5306,6001,6002,5505,5506,5507,6101,6102,5604,5605,5703,5704,2301,1601,1301,1201,1704,2707,2711,2605,2606,2510,2513,1109,1110,1139,1101,1103,1104,1105,1111,1605,1608,1610,1603,1604,1614,1231,1204,1216,1305,1331,1303,1311,1507,1506,1527,1503,1705,1707,1711,1702,2201,2701,2710,2704,2715,2705,1140,1131,1102,1133,1134,1135,1141,1112,1106,1234,1202,1203,1206,1207,1212,1213,1246,1335,1333,1341,1304,1302,1306,1307,1309,1537,1536,1557,1501,1502,1533,1512,1612,1703,2203,2204,2702,3202,1142,1136,1107,1108,1312,1513,1508,1511,1712,2202,2207,2205,2211,2713,2714,1404,1401,1403,1405,1409,1410,1412,2001,2021,3101,3205,3206,3106,3105,3103,3104,3102,3201,3210,3203,3212];
// 17.12.2026: characters with a banner date re-sorted by release (Global first by Global date, then JP-only by JP date), wiki/lib/relorder.js
if (typeof window !== 'undefined' && window.hfhRelOrder) HFH.BUILDER_ORDER = window.hfhRelOrder(HFH.BUILDER_ORDER);
HFH.isGlobal = function (id) { return !(HFH.GL_MISSING && HFH.GL_MISSING[id]) && HFH.SP_ORDER.indexOf(id) <= HFH.SP_ORDER.indexOf(HFH.GLOBAL_LAST); };
// 4.63.245 (26.11.2026): values per game version. The JP update of 26.11.2026 changed cards that Global already has; Global
// (1.1.9) still has the old values. data/hfh_data.json carries the Global values of those cards, HFH.JP_VALUES the JP ones
// (skill params per slot, training steps of +280 instead of +250). Cards Global does not have yet carry their JP values in the data.
// Source: JP tables before/after the update (skilllist.SkillIntroNumber, train), not tested in the game.
HFH.JP_VALUES = {
  chars: {
    5201: {S3: ["1/2/3", "1.5", "84", "2", "2.25", "180", "2", "30/50/70", "3", "20"], S4: ["1/2/3/4/5", "280/300/320/340/360", "0.75", "30", "2"]},
    5204: {S3: ["1/2/3", "50/55/60", "50", "8", "1", "3.5", "120"], S4: ["1/2/3/4/5", "300/315/330/345/360"]}
  },
  train: {5103: 280, 5602: 280, 5902: 280, 6102: 280}
};
// 4.63.264: what the Global tables (dump of 29.11.2026) hold for cards whose data entry carries the JP values; used for every
// team that plays in Global (regionData below). Shirabu (Blazing Beach): skilllist 5205101/301/401; his S1 counter stops at 99 stacks
// (99 x 0.5 = 49.5 % Set), his S2 has 8 net crossings of cooldown. Kita (Fireworks) and Kageyama (Jazz) have no Power specialty.
HFH.GL_VALUES = {
  chars: {5205: {S1: ["1/2/3", "10", "0.5", "40/49.5/49.5", "10", "200", "3", "15"], S3: ["1/2/3", "110", "150", "2", "5/7/10", "600", "25", "1200", "40"], S4: ["1/2/3/4/5", "250/265/280/295/310", "150", "4"]}},
  cd: {5205: {S2: 8}}, noSpec: {5304: 'Power', 5902: 'Power'}
};
// a team plays with the JP values when the rule region says 'jp', or (region 'auto') when one of its players is not in Global yet. Every other team plays with
// the Global values, also with 'auto' (4.63.325): up to 4.63.324 'auto' left the data as they are, so Shirabu (Blazing Beach), in Global since 09.12.2026, had his
// JP values and Kageyama (Jazz) the Power specialty Global does not give him. The pages always name the server; the Discord bot and the tools do not.
HFH.isJpTeam = function (team) {
  if (!team) return false; const ps = [...Object.values(team.slots || {}), team.libero, ...(team.bench || [])];
  return ps.some(q => q && q.id && !HFH.isGlobal(q.id));
};
// region 'gl' with cc.jpUS: Global, but Ushijima and Shirabu (Blazing Beach) and their bond 1242 play with the JP values
const JPD = new WeakMap();
// 4.63.291 (09.12.2026): region 'glf' ("Global Zukunft"): every card with the values of the Global tables (dump of 02.12.2026, they
// already hold all SP cards up to Yamaguchi (Halloween) 6102), only the cards Global's tables do not have yet (5604, 5605, 5703,
// 5704) with their JP values. Like 'gl', plus what the Global tables hold for cards whose data entry carries the JP values.
// 4.63.323: memory 226102 (Yamaguchi, Halloween) left the list, its serve power was 90/105/120/135/150 % all along (only the text said
// 80/110/140/170/200)
HFH.GLF_VALUES = {mems: {}};
HFH.regionData = function (D, team, cc) {
  const r = cc && cc.region, glf = r === 'glf', named = glf || r === 'gl' || r === 'global', jp = r === 'jp' || (!named && HFH.isJpTeam(team));
  if ((!jp && !named && !team) || !D || !D.charById) return D; // no server named and no team to tell it from
  const us = !!(cc && cc.jpUS), key = jp ? 'jp' : glf ? 'glf' : us ? 'glUS' : 'gl';
  let by = JPD.get(D); if (!by) JPD.set(D, by = {});
  if (by[key]) return by[key];
  const J = by[key] = Object.create(D); Object.defineProperty(J, 'characters', {get: () => D.characters.map(c => J.charById[c.id] || c)}); J.jp = jp; J.oldUS = key === 'gl' || key === 'glf'; J.glTab = !jp; J.glf = glf; J.charById = Object.assign({}, D.charById);
  const own = id => { const c = J.charById[id]; return c && (c === D.charById[id] ? J.charById[id] = Object.assign({}, c, {skills: Object.assign({}, c.skills)}) : c); };
  const put = (id, sl, o) => { const n = own(id); if (n && n.skills[sl]) n.skills[sl] = Object.assign({}, n.skills[sl], o); };
  const vals = (id, v) => { for (const sl of Object.keys(v)) put(id, sl, {params: v[sl]}); };
  if (jp) { for (const id of Object.keys(HFH.JP_VALUES.chars)) vals(id, HFH.JP_VALUES.chars[id]); return J; }
  const G = HFH.GL_VALUES;
  if (glf) { J.memById = Object.assign({}, D.memById); for (const id of Object.keys(HFH.GLF_VALUES.mems)) if (J.memById[id]) J.memById[id] = Object.assign({}, J.memById[id], {params: HFH.GLF_VALUES.mems[id]}); }
  if (us && !glf) vals(5204, HFH.JP_VALUES.chars[5204]);
  else {
    for (const id of Object.keys(G.chars)) vals(id, G.chars[id]);
    for (const id of Object.keys(G.cd)) for (const sl of Object.keys(G.cd[id])) put(id, sl, {cd: G.cd[id][sl]});
  }
  for (const id of Object.keys(G.noSpec)) { const n = own(id); if (n) n.specialty = n.specialty.filter(x => x !== G.noSpec[id]); }
  return J;
};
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
  let own = 0, ownAt = -1, sk1 = false;
  const s1Touch = a => {
    if (!p.onCourt) return; const q = a.actor; if (!HFH.hasBlockSkill(q)) return;
    if (q === p && sim.flow('korS1Full')) { if (ownAt !== sim.rally) { ownAt = sim.rally; own = 0; } if (++own === 1) sk1 = !!a.isSkill; if (own > (sim.rally === 1 && sim.flow('korS1Third') && !(k.has('R4') && sk1) ? 3 : 2)) return; }   // rule korS1Full: Korai himself gains at most 2 stacks a rally (27 of 27; in rally 1 of one account 3; korS1Third)
    k.buff(q, 'korS1', 'BlockPowerQuick', P('S1', 1), {max: P('S1', 2), dur: {turn: P('S1', 3)}, own: k.sim.cc.stackTimers !== false});
    if (q.hasBlockUlt()) k.buff(q, 'korS1u', 'BlockPowerQuick', P('S1', 4), {max: P('S1', 5), dur: {turn: P('S1', 6)}, own: k.sim.cc.stackTimers !== false});
  };
  // rule korS1Block: a block is calculated before the stack it gives (609 of 609 blocks where one can tell), a spike after it (all others)
  k.on('preAction', a => { if (!(sim.cc.korS1Block && a.type === 'block')) s1Touch(a); });
  k.on('action', a => { if (sim.cc.korS1Block && a.type === 'block') s1Touch(a); });
  k.on('freeRecv', a => { if (sim.cc.korS1Free) s1Touch(a); });   // rule korS1Free: a received free ball is a touch as well (166 of 169)
  // rule korS1Won (raw captures 31.12.2026): each stack runs 2 rallies on its own, won or lost, and a full stack takes no new one: 5,688 of
  // 5,688 gains and 4,786 of 4,786 rally ends in 94 matches
  // The stacks go when we win the rally (rule korS1Won, 4.55). Kuroo-Blocks video 03.11.2026: on Kuroo they stood at his 2nd
  // block of a rally ("2 Scoring Turn(s)") and were gone at the 1st block of the next rally after each of the 7 won rallies;
  // after the lost 1st rally they still stood there with "1 Scoring Turn(s)". Up to 4.54 they lasted 2 rallies after each touch.
  k.on('turnEnd', e => { if (e.winner === 'us' && !sim.cc.korS1Won) for (const q of sim.players) { sim.removeBuff(q, 'korS1'); sim.removeBuff(q, 'korS1u'); } });
  // S2 Versatile Attacks: three ball contact skills
  const r4 = k.has('R4');
  const vs = {ultIf: () => r4, ctype: null, pickAsSkill: true};
  k.replace('S2', Object.assign({}, vs, {name: 'Versatile: Jump Serve', type: 'serve', ctype: 'serve', pct: () => P('S2', 1), cd: P('S2', 2),
    after: () => k.self('korJS', 'PowerQuick', P('S2', 3), {mode: 'flat', dur: {turn: P('S2', 4)}, stackless: true})}));
  const vr = k.skill(Object.assign({}, vs, {slot: 'S2', name: 'Versatile: Receive', type: 'receive', ctype: 'receive', pct: () => P('S2', 5), cd: P('S2', 6)}));
  // 4.63.250: at least cc.korRecvMinCd net crossings (Garena captures: never a second Versatile Receive in one rally, see engine.js)
  // rule ukaiAllUlts: Coach Ukai's cut on this skill lowers the floor too (3 - 2 = 1, the captures show receives 2 net crossings apart)
  vr.minCd = () => Math.max(0, (+sim.cc.korRecvMinCd || 0) + (sim.cc.ukaiAllUlts ? vr.cdMods.reduce((x, m) => m.src === 'Ukai' ? x + m.v : x, 0) : 0));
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
      // rule korR2Own: it is the stat of our own specialty (skills 57017121-24 TeamSpecific 0-3; 431 of 431 captures with the bonus,
      // 17.11.-24.12.2026: Power team buff 57017121 Power, Quick 57017122, Block 57017123, Receive 57017124), so a Power team gets Power twice
      const m = {power: 'Power', quick: 'Quick', block: 'Block', receive: 'Receive'}[sim.cc.korR2Own ? sim.counterSpec : HFH.COUNTERS[sim.counterSpec]];
      if (m) k.self('korR2c2', m, P('R2', 7));
    }
  });
  // S3 All-Rounder
  const WR = 'korWR';
  const addWR = n => k.self(WR, 'Basic', P('S3', 2), {max: P('S3', 3), add: n});
  k.on('skillStart', a => {
    if (!sim.specialty || !p.onCourt) return;   // 4.63.247: only on the court (57013111-41 ComeOnPlayer)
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
  // 4.63.302 (rule korS3R4): with R4 the check finds no alternation: in 22 of 22 rallies after the first the buff was renewed at
  // the end of the rally whenever Awareness/Reflex were still above the limit (Global CC captures 08./09.12.2026, Korai S3 Lv3 R4:
  // buff 57013165 "-+" at every rally end, off only after a rally ending with Awareness 0.33 / 0.15). Without R4 (S3 Lv1, R2) it
  // stays every other rally (10 Global CC captures 06./07.12.2026). Rule korS3R1: in both cases Korai gets it in the middle of
  // rally 1 at the first touch with Awareness/Reflex over the limit (10 of 10 captures, frames 31-58), not only from rally 2.
  // 4.63.305 (rule korS3Pos1): it is not R4 but his place in the lineup. 303 Global captures with Korai (06.-09.12.2026): on
  // Platz 1 (first entry of the formation, the first server) the renewed buff is taken off again at every second rally end
  // (372 of 386 rally ends with the buff on and Awareness/Reflex over the limit), on any other place it stays (946 of 948), with
  // or without R4. Tables (Global = JP): 57013162/63 GetProperty 12/9 > 10000, TimePoint 7, CDType 3 (rallies) CDValue 1; buffs
  // 57013164/65 Time 3/1, OverlayLimit 1; no R4 row touches them. korS3Pos1: false = the rule of 4.63.302 (korS3R4: R4 = every rally).
  const every = () => sim.cc.korS3Pos1 !== false ? !(p.starter && p.homeSlot === 1) : (sim.cc.korS3R4 !== false && k.has('R4'));
  let s3Next = null, s3Had = {s: false, p: false};
  // rule korS3Cd (captures 18.11.-16.12.2026): the check runs whenever Awareness/Reflex are over the limit and is free again after each rally end
  // (57013162/63 CDType 3). If it finds the buff at a rally end, it only renews it: on Platz 1 the buff then goes all the same (entry
  // count 0, time 1), so the next one can come at the following rally end; on any other place it stays. If the values are too low at the
  // rally end, the buff ends and the check stays free: it comes in the next rally as soon as a value is over the limit, for the serve too.
  const pos1 = p.starter && p.homeSlot === 1, s3St = {s: {on: false, free: true}, p: {on: false, free: true}};
  // rule korS3Stay: on slot 1 the renewed bonus stays when it stands since the last rally end and his own S1 stack was empty after that end; with both bonuses
  // standing only Spirit stays (355 of 355 rally ends in 49 matches). Needs korS1Full and korS1Third, else the stack never runs empty in time
  let s1Left = 0; k.on('turnStart', () => { s1Left = sim.stacks(p, 'korS1'); });
  const s3Of = {s: ['korS3s', 'Strength', 9, 'Awareness', 8], p: ['korS3p', 'Spirit', 12, 'Reflex', 11]};
  const s3Run = end => { const spiOld = end && s3St.p.on && s3St.p.since; for (const x of ['s', 'p']) {
    const st = s3St[x], [key, stat, val, prop, lim] = s3Of[x], high = p.sec(prop) > Math.min(100, P('S3', lim));   // the table has 100 % for both, the text 105 % for Awareness
    if (end) { const was = st.on; st.free = !high; st.on = high && !(was && pos1 && !(sim.flow('korS3Stay') && sim.flow('korS1Full') && sim.flow('korS1Third') && st.since && !s1Left && !(x === 's' && spiOld))); if (was && !st.on) sim.removeBuff(p, key); if (st.on && !was) { k.self(key, stat, P('S3', val), {stackless: true}); if (!(st.on = sim.stacks(p, key) > 0)) st.free = true; } st.since = st.on; }
    else if (high && st.free) { st.free = false; if (!st.on) { st.since = false; k.self(key, stat, P('S3', val), {stackless: true}); st.on = sim.stacks(p, key) > 0; if (!st.on) st.free = true; } }
  } };
  const liveCheck = () => {
    if (sim.cc.korS3Round === false) return;
    if (sim.cc.korS3Cd) { s3Run(false); return; }
    if (!every() && !(sim.cc.korS3R1 !== false && sim.rally === 1)) return;
    if (!sim.stacks(p, 'korS3s') && p.sec('Awareness') > P('S3', 8)) { k.self('korS3s', 'Strength', P('S3', 9), {stackless: true}); s3Had.s = true; }
    if (!sim.stacks(p, 'korS3p') && p.sec('Reflex') > P('S3', 11)) { k.self('korS3p', 'Spirit', P('S3', 12), {stackless: true}); s3Had.p = true; }
  };
  k.on('turnEnd', () => {
    if (sim.cc.korS3Round === false) return;
    if (sim.cc.korS3Cd) return;   // endCheck
    const e = every();
    s3Next = {s: (e || !s3Had.s) && p.sec('Awareness') > P('S3', 8), p: (e || !s3Had.p) && p.sec('Reflex') > P('S3', 11)};
  });
  // the end check comes behind the other effects of the rally end: Hirugami's R4 (57025421, +50 to +120 % Reflex) already counts,
  // and what ends with the rally (Kenma's [Maintain], 58011124) still counts (captures)
  k.on('endCheck', () => { if (sim.cc.korS3Cd && sim.cc.korS3Round !== false) s3Run(true); });
  k.on('turnStart', () => { if (sim.cc.korS3Round === false || !s3Next) return; sim.removeBuff(p, 'korS3s'); sim.removeBuff(p, 'korS3p'); if (s3Next.s) k.self('korS3s', 'Strength', P('S3', 9), {stackless: true}); if (s3Next.p) k.self('korS3p', 'Spirit', P('S3', 12), {stackless: true}); s3Had = {s: s3Next.s, p: s3Next.p}; s3Next = null; });
  // 4.63.247: R4 makes every serve, receive and block of his critical (57018111-13, formulas 1, 2, 6, 7), skill or not
  if (k.has('R4')) k.on('preAction', a => { if (a.actor === p && ['serve', 'receive', 'block'].includes(a.type)) a.forceCrit = true; });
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
    if (sim.cc.korS3Round === false) strCheck(); else liveCheck();
  });
  k.on('preAction', a => { if (a.actor !== p || a.isSkill) return; if (sim.cc.korS3Round === false) strCheck(); else liveCheck(); });
  // rule korS3Cd: every change of the values counts, a teammate's buff too (55013132 of Oikawa raises it in the middle of a rally)
  for (const ev of ['preAction', 'skill', 'action', 'ballCross']) k.on(ev, () => { if (sim.cc.korS3Cd && sim.cc.korS3Round !== false) s3Run(false); });
  // S4 Scoring Machine
  const sm = k.sk('S4');
  if (sm) sm.before = (a) => {
    const bq = sim.specActive('block') || sim.specActive('quick'), pr = sim.specActive('power') || sim.specActive('receive');
    if (bq) { const n = p.stat('Quick') / P('S4', 2), v = Math.min(P('S4', 4), (sim.flow('korS4Exact') ? n : Math.floor(n)) * P('S4', 3)); k.self('korSMq', 'Power', v, {dur: {nc: P('S4', 5)}, replace: true}); }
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
      // rule ukaiAllUlts: the check "block Ult with a cooldown over 8" looks at the cooldown without Coach Ukai's cut, so both cuts
      // work together as in the game (Korai's Ult 8 - 4 - 2 = 2 in 138 of 138 uses; his Versatile: Block would fall from 10 to 8)
      const ukai = sim.cc.ukaiAllUlts && sim.cc.cdIsMax ? bu.cdMods.reduce((x, m) => m.src === 'Ukai' ? x - m.v : x, 0) : 0;
      const cdv = sim.cc.cdIsMax ? bu.maxCd() + ukai : bu.cdLeft;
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
  // rule hiS3Exh: with no stamina left he neither gains stacks nor uses them at the rally end, they wait (57023111/121 RemainEnergy 10000; captures
  // 31.12.2026: no stack in 569 of 569 actions at 0 stamina, one in 3,824 of 3,833 above; not used up in 156 of 156 rally ends at 0, used up in 427 of 427 above)
  let live = true; k.on('preAction', () => { live = !sim.cc.hiS3Exh || p.stamina > 0; });
  k.on('action', a => { if (live && p.onCourt && !(a.type === 'block' && a.blockers && a.blockers[0] !== a.actor)) k.self('hiruRS', 'Block', P('S3', 2), {max: 99}); });
  // rule hiS3Free: a received free ball counts like any receive (57023112: 63 of 63, captures 31.12.2026)
  k.on('freeRecv', () => { if (sim.cc.hiS3Free && p.onCourt && (!sim.cc.hiS3Exh || p.stamina > 0)) k.self('hiruRS', 'Block', P('S3', 2), {max: 99}); });
  // Only the players on the court when the stacks are consumed get the buffs: in the video the four players who came in
  // after rally 1 had none of them in rally 2 (Oikawa at 4:05: Reflex 4.8 %, Spirit 43.2 %, DEF Technique 6 %; Kuroo no
  // Role Swap in his buff list), Korai had "Role Swap" +40 % ATK/DEF Technique.
  sim.hiruTechOn = sim.hiruTechOn || new Set();
  k.on('turnEnd', () => {
    const n = sim.stacks(p, 'hiruRS'); sim.hiruTech = 0; sim.hiruTechOn = new Set(); if (!n || (sim.cc.hiS3Exh && p.stamina <= 0)) return; sim.removeBuff(p, 'hiruRS');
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
    for (const q of sim.frontRow()) k.buff(q, 'hiruR4f', 'BlockPowerQuick', P('R4', 1),   /* 4.63.247: Power too (57025412 [3, 0, 1]) */ {mode: 'flat', dur: {turn: P('R4', 2)}, stackless: true});
  });
};

// ---------------------------------------------------------------- Toru Oikawa (School Festival)
K[5501] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  sim.attackTempo = 0; sim.tempoGained = 0;
  const gainTempo = n => { const before = sim.attackTempo; sim.attackTempo = Math.min(sim.cc.tempoCap !== false ? P('S1', 7) : 99, sim.attackTempo + n); sim.tempoGained += n; if (k.has('R2') && sim.cc.oiR2Touch === false) for (const q of sim.court().filter(q => q.role === 'S')) k.buff(q, 'oiR2t', ['Set', 'Serve'], P('R2', 3), {max: P('R2', 4) / P('R2', 3), add: n, dur: {nc: P('R2', 5)}}); };
  k.self('oiS1', 'Set', P('S1', 1));
  // R2 Set/Serve (rule oiR2Touch, 4.63.252): game data 55015231 = Set and Serve +2 % x counter 55011171 (one stack per [Attack Tempo]
  // gained, up to 10, the whole match), set when one of our setters touches the ball, for 2 net crossings (lent by 55015251).
  // Garena (7 CC matches): every one of ~430 such buffs on Oikawa was exactly +20 %. Up to 4.63.251 it held only the stacks of the
  // last gain (about 4 % at his Ults).
  k.on('preAction', a => {
    if (!k.has('R2') || sim.cc.oiR2Touch === false) return;
    const q = a.actor; if (!q || q.role !== 'S' || !q.onCourt || !sim.players.includes(q)) return;
    const v = Math.min(P('R2', 4), P('R2', 3) * Math.floor(sim.tempoGained / P('R2', 2)));
    if (v > 0) k.buff(q, 'oiR2t', ['Set', 'Serve'], v, {replace: true, stackless: true, dur: {nc: P('R2', 5)}});
  });
  // Inspired
  k.on('turnStart', () => {
    if (!p.onCourt) return;
    const d = sim.atSlot(HFH.C.DIAG[p.slot]);
    if (d && !d.isLibero) d.st.inspired = true;
  });
  // [Inspired] ends when the inspired player leaves the court, and also when Oikawa himself is substituted out
  // (a test in the game, 02.11.2026: the diagonal player lost the buff when Oikawa went to the bench)
  // (rule pcInspStay: the [Inspired] of the bond 1185 has no end)
  k.on('subOut', e => { if (e.p === p) { for (const q of sim.players) if (!q.st.inspBond) q.st.inspired = false; } else if (!e.p.st.inspBond) e.p.st.inspired = false; });
  const insp = q => q.onCourt && q.st.inspired && !(sim.cc.exhNoPassive && p.exh0);
  k.aura({stat: 'Awareness', val: P('S1', 2), who: insp}); k.aura({stat: 'Reflex', val: P('S1', 3), who: insp}); k.aura({stat: 'Basic', val: P('S1', 4), who: insp});
  k.aura({stat: 'Awareness', val: () => Math.min(P('S1', 7), sim.attackTempo) * P('S1', 6), who: q => q.onCourt});
  // rule tsNoTempo: Tsukishima's (FF) spike Ult gives no stack, every other Ult does (4 matches, 8 of 8 counts)
  k.on('action', a => {
    sim.oiLeadNew = 0;
    if (!sim.cc.oiTempoStart && insp(a.actor)) gainTempo(P('S1', 5));
    if (sim.cc.oiTempoStart !== 2 && p.onCourt && a.isUlt && !(sim.cc.tsNoTempo && a.actor.id === 5301 && a.type === 'spike')) gainTempo(P('S1', 8));
    // R2 "when your side's players perform exceptionally, Synchronized Pass's cooldown decreases by 1 net crossing". Rule oiR2:
    // 'act' = every critical action of a teammate (up to 4.63.194), 'nc' = at most once per net crossing (TEST)
    if (k.has('R2') && a.crit && a.actor !== p) { const sp = k.sk('S4'); const mode = sim.cc.oiR2 || 'act';
      if (sp && (mode !== 'nc' || sim.oiR2nc !== sim.ncTotal)) { sim.oiR2nc = sim.ncTotal; sim.reduceCd(sp, P('R2', 1)); } }
  });
  // S3 Control Tower
  sim.leading = 0;
  const leadAw = [0, P('S3', 7), P('S3', 7) + P('S3', 9), P('S3', 7) + P('S3', 9) + P('S3', 11), P('S3', 7) + P('S3', 9) + P('S3', 11) + P('S3', 13)];
  k.aura({stat: 'Awareness', val: () => leadAw[Math.min(4, sim.leading)], who: q => true});
  sim.oiAware = () => leadAw[Math.min(4, sim.leading)] + Math.min(P('S1', 7), sim.attackTempo) * P('S1', 6);   // for Osamu WB S1 (rule omS1Enter)
  k.aura({stat: 'Strength', val: () => Math.min(P('S3', 15), sim.leading * P('S3', 14)), who: q => q === p});
  // rule oiTempoStart: the touch of an [Inspired] player gives its stack when it starts, so his own spike already counts it
  k.on('freeRecv', a => { if (sim.flow('oiFreeTempo') && a.actor && sim.players.includes(a.actor) && insp(a.actor)) gainTempo(P('S1', 5)); });   // rule oiFreeTempo: a received free ball is a touch as well (29 of 32)
  const tempoAt = a => { if (sim.cc.oiTempoStart && a.actor && sim.players.includes(a.actor)) { if (insp(a.actor)) gainTempo(P('S1', 5)); if (sim.cc.oiTempoStart === 2 && p.onCourt && a.isUlt) gainTempo(P('S1', 8)); } };
  k.on('preAction', a => { if (!sim.flow('oiTempoServe')) tempoAt(a); });
  // rule oiTempoServe: the stack comes before all other checks of the touch (Korai's S3 already sees its +1 % Awareness)
  k.on('preAction', a => { if (sim.flow('oiTempoServe')) tempoAt(a); }); { const hs = sim.handlers.preAction; hs.unshift(hs.pop()); }
  // 4.63.247: the evaluation of [Attack Tempo] is lent to the court players every round (55013111, no trigger), Oikawa may sit on the bench
  k.on('preAction', a => {
    if (a.type !== 'spike' || !a.actor || !a.actor.onCourt || !sim.players.includes(a.actor)) return;
    if (sim.attackTempo >= P('S3', 1)) {
      const n = sim.attackTempo; sim.attackTempo = 0;
      // rule oiSetCrit: Garena works the set out when the spike is announced, so the +15 % Strength of this spike's [Leading] stack
      // (55013133) is already in Oikawa's critical set before it (first set 2.97 = 1.5 + 1.32 + 0.15; 242 of 284 sets with a new stack)
      const ls = sim.lastAction, str0 = p.sec('Strength');
      const lead0 = sim.leading;
      sim.leading = Math.min(P('S3', 3), sim.leading + P('S3', 2));
      // rule oiLeadLate: the [Inspired] spiker's share of his Strength (R4) does not yet know the stack of this very spike
      if (sim.cc.oiLeadLate) sim.oiLeadNew = P('S3', 14) * (sim.leading - lead0);
      if (sim.cc.oiSetCrit !== false && ls && ls.type === 'set' && ls.actor === p && ls.crit) sim.raiseCrit(ls, p.sec('Strength') - str0);
      a.bonus.push({ref: a.stat, pct: P('S3', 5) * n / P('S3', 4)});
    }
  });
  // 4.63.247: any court player who scores at 4 [Leading] resets his cooldowns (55013141 OwnLastTouchBallManIsSelf, no [Inspired] condition)
  k.on('score', e => { if (sim.leading >= P('S3', 16) && e.scorer && e.scorer.onCourt && sim.players.includes(e.scorer)) for (const s of p.skills) sim.resetCd(s); });
  // S2 serve bonus at 4 Leading
  const ps = k.sk('S2'); if (ps) ps.before = a => { if (sim.leading >= P('S2', 2)) a.bonus.push({ref: 'Serve', pct: P('S2', 3)}); };
  // S4 Synchronized Pass
  let firstSP = true;
  // rule oiDebuffPre: 55014116 is on the opponent's back row before the set is worked out (Garena frames: debuff, then the set)
  const sp = k.sk('S4'); if (sp && sim.cc.oiDebuffPre !== false) sp.before = () => { sim.oppDebuff('back', 'oiRecv', P('S4', 3)); };
  if (sp) sp.after = a => {
    if (sim.cc.oiDebuffPre === false) sim.oppDebuff('back', 'oiRecv', P('S4', 3));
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
    k.aura({stat: 'Strength', val: () => Math.min(P('R4', 3), f * (p.sec('Strength') - (sim.oiLeadNew || 0))), who: q => insp(q) && q !== p});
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
  // 4.63.247: 55025231/41 take the R2 morale back at the round end if Bokuto (Blazing Beach) is not in the team
  k.on('turnEnd', () => { if (p.st.iwR2back) { if (!sim.isAwakened()) sim.morale = Math.max(0, sim.morale - p.st.iwR2back); p.st.iwR2back = 0; } });
  k.on('skillStart', a => { if (a.actor === p) k.self('iwS3a', 'Awareness', P('S3', 2), {max: P('S3', 3)}); });
  const dr = k.sk('S4');
  const iwHeal = () => { for (const q of sim.cc.iwR2All ? sim.players : sim.court()) sim.heal(q, P('R2', 1), 'Iwaizumi', true); };
  if (dr && k.has('R2') && sim.cc.paHealFirst) k.on('midDrain', a => { if (a.skill === dr) iwHeal(); });
  // 4.63.311 (rule iwS4Now, 22.12.2026): in the game the ult's buffs already count for the receive that casts them. Game table:
  // skill 55024111 first casts 55023121 (the Awareness stack) and 55023131 (the S3 penalty, -50 % Receive power), its own buffs
  // are Reflex (55024121) and Spirit (55024131); R2 (55025221) and R4 (55025411) are in its second list and come after it.
  // Captures: 104 of 104 ult receives of 10 CC matches have penalty, Reflex and Spirit at the receive (formula visible in 30,
  // the multiplier is equal in 29). The cooldown reset, the R2 heal and morale and the R4 Receive stay after the receive
  // (R2 seen so in the captures; R4 as its place in the table, no capture shows it yet). Off: everything after the receive.
  const iwPen = () => {
    k.self('iwS3dr', 'Receive', 0, {dur: {turn: P('S3', 5)}, stackless: true});
    sim.addPB(p, 'iwS3pen', -P('S3', 4), {filter: x => x.type === 'receive', ref: 'Receive', dur: {turn: P('S3', 5)}, max: 99, add: 1});   // 4.63.247: stacks (55023131)
  };
  const iwBuffs = () => {
    k.self('iwS4r', 'Reflex', P('S4', 2) / 100 * p.sec('Awareness'), {dur: {nc: P('S4', 3)}, replace: true});
    k.self('iwS4s', 'Spirit', P('S4', 4), {max: P('S4', 5), dur: {turn: P('S4', 6)}, own: k.sim.cc.stackTimers !== false});
  };
  // registered after the Awareness stack of S3 above, so the Reflex of this receive counts the new stack like the game
  if (dr) k.on('skillStart', a => { if (a.skill === dr && sim.cc.iwS4Now) { iwPen(); iwBuffs(); } });
  // rule iwR2Start: the Team Morale of R2 comes when his receive starts, so a full bar awakens at once and not at the next set. In the game his receive starts
  // before our block touches the ball; the sim plays the block first, so that block is not boosted here. Giving it after the receive was measured and is worse
  if (dr && k.has('R2')) k.on('skillStart', a => { if (a.skill === dr && sim.cc.iwR2Start) { sim.awakenHold = null; sim.addMorale(P('R2', 2)); } });
  if (dr) dr.after = a => {
    if (!sim.cc.iwS4Now) iwPen();
    sim.resetCd(dr);
    if (!sim.cc.iwS4Now) iwBuffs();
    if (k.has('R2')) { if (!sim.cc.paHealFirst) iwHeal(); if (!sim.cc.iwR2Start) sim.addMorale(P('R2', 2)); if (!sim.players.some(q => q.id === 5201)) p.st.iwR2back = (p.st.iwR2back || 0) + P('R2', 2); }
    if (k.has('R4')) k.self('iwR4', 'Receive', P('R4', 0), {max: P('R4', 1), dur: {turn: P('R4', 2)}, own: k.sim.cc.stackTimers !== false});
  };
  if (k.has('R4')) k.aura({stat: 'Spirit', val: () => Math.min(P('R4', 6), Math.max(0, p.sec('Awareness') - P('R4', 3)) * P('R4', 5) / P('R4', 4)), who: q => q === p});
};

// ---------------------------------------------------------------- Akira Kunimi (Sports Festival)
K[5401] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // rule debuffSrv (4.63.321): in a match with the JP debuff marks the cut of his maximum stamina is a debuff on him (buff 54011131,
  // property 100, up to 10 stacks); what removes debuffs takes stacks of it and gives the maximum back
  const stJp = sim.debJp && sim.cc.debuffSrv && !!HFH.DEBUFF_JP.kuS1d; let stSt = 0;
  if (stJp) k.on('debuffLost', e => { if (e.p !== p) return; const now = sim.stacks(p, 'kuS1d'); if (now < stSt) p.maxStamina += (stSt - now) * P('S1', 5); stSt = now; });
  k.self('kuS1', 'Power', P('S1', 1));
  k.aura({stat: 'Power', val: P('S1', 3), who: q => q === p && q.stamina < P('S1', 2)});
  k.on('turnEnd', () => {
    if (p.maxStamina > P('S1', 4)) { p.maxStamina -= P('S1', 5); p.stamina = Math.min(p.stamina, p.maxStamina); if (stJp) { sim.addDebuff(p, 'kuS1d', 'Basic', 0, {max: 10, add: 1}); stSt = sim.stacks(p, 'kuS1d'); } sim.heal(p, P('S1', 6), 'Kunimi S1'); }   // 4.63.247: also on the bench (54011131, no ComeOnPlayer)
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
    // 4.63.247 (54015412 no trigger, 54015411 RoundStart & ComeOnPlayer once per set): max Stamina 80 from the start, on the bench too;
    // the Strength at his first round start on the court
    let red = 0, given = false;
    k.on('matchStart', () => { if (p.maxStamina > P('R4', 1)) { red = p.maxStamina - P('R4', 1); p.maxStamina = P('R4', 1); p.stamina = Math.min(p.stamina, p.maxStamina); } });
    k.on('turnStart', () => { if (!given && p.onCourt && red > 0) { given = true; k.self('kuR4s', 'Strength', Math.min(P('R4', 4), red / P('R4', 2) * P('R4', 3))); } });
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
    // 4.63.247: once S4 was used in the set, any spike point of his counts (11055411 + marker 11054116)
    if (r4done || e.scorer !== p || !e.action || !isSpike(e.action) || !sic || sic.uses < 1) return;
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
    const v = k.has('R4') ? P('R4', 1) : 0;   // 4.63.247: {1} is the value (12075411 +10), {0} the duration
    if (v) for (const q of sim.players) sim.addBuff(q, 'waR4', 'Strength', v, {dur: {turn: 1}, stackless: true});
  };
  k.on('receiveEnd', e => { if (e.a.actor === p && e.a.isUlt && e.quality === 'PERFECT') for (const q of sim.players) sim.addBuff(q, 'waS4', 'Strength', P('S4', 3) || 10, {dur: {turn: 1}, stackless: true}); });   // 4.63.247: {3}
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
  // rule kgFiwStart: the stacks come at the start of the serve or block (captures: every rise of 54023111 in the frame the action starts)
  k.on('preAction', a => {
    if (!sim.cc.kgFiwStart || !p.onCourt) return;
    if (a.type === 'serve') addFIW(P('S1', 5) + (a.isSkill ? P('S1', 6) : 0));
    if (a.type === 'block' && a.isSkill) addFIW(P('S3', 3));
  });
  // the stack for the multi-player block comes after R4 has counted (16 of 20 block Ults)
  const fiwMulti = a => { if (sim.cc.kgFiwStart && p.onCourt && a.type === 'block' && a.multi > 1) addFIW(P('S3', 3)); };
  k.on('action', fiwMulti);
  // rule kgS3Round: the limits of S3 (more than 3 / 10 stacks) are read once at the start of a rally (buffs 54023131/133/142: 1,777 of 1,777 there)
  let fiwR = 0; const fiwS3 = () => sim.cc.kgS3Round ? fiwR : sim.fiw;
  k.on('action', a => {
    if (!p.onCourt) return;
    if (a.type === 'serve') { k.buff(a.actor, 'koS1aw', 'Awareness', P('S1', 2), {stackless: true}); if (!sim.cc.kgFiwStart) addFIW(P('S1', 5) + (a.isSkill ? P('S1', 6) : 0)); }
    if (a.type === 'block' && a.isSkill && !sim.cc.kgFiwStart) addFIW(P('S3', 3));
  });
  k.on('blockEnd', e => { if (!p.onCourt || e.multi < 2) return; if (!sim.cc.kgFiwStart) addFIW(P('S3', 3)); sim.koNextSet = true; });
  // 4.63.252 (rule koS1Self): "the next set" is Koganegawa's own next set. Game data 54021161 is his own skill (not lent), target
  // self, condition own formula type set and counter 54021151 > 0; Garena (7 CC matches): 54021162 (+10 % Set) only ever on him
  k.on('preAction', a => { if (a.type === 'set' && sim.koNextSet && (a.actor === p || sim.cc.koS1Self === false)) { sim.koNextSet = false; k.buff(a.actor, 'koS1set', 'Awareness', P('S1', 7), {dur: {touch: 1}, stackless: true}); k.buff(a.actor, 'koS1set2', 'Set', P('S1', 8), {dur: {touch: 1}, stackless: true}); } });
  // S2 Short Set
  const ss = k.sk('S2');
  // rule kgS2Start: the +6 Team Morale comes when the set starts; if it fills the bar, this set already uses up one of the 8 touches
  if (ss) k.on('skillStart', a => { if (a.skill === ss && sim.cc.kgS2Start && sim.awakenFree && sim.awakenSelf) sim.awakenFree = false; });
  if (ss) ss.after = a => { const t = a.extra.target; if (t) { k.buff(t, 'koSS', 'Awareness', P('S2', 2), {dur: {nc: P('S2', 4)}, stackless: true}); k.buff(t, 'koSS2', 'PowerQuick', P('S2', 3), {dur: {nc: P('S2', 4)}, stackless: true}); } sim.addMorale(P('S2', 5)); };
  // S3 thresholds
  k.on('turnStart', () => {
    fiwR = sim.fiw;
    if (!p.onCourt) return;
    for (const q of sim.court()) if (q.sec('Reflex') > P('S3', 1)) k.buff(q, 'koS3t', ['AtkTech', 'DefTech'], P('S3', 2), {dur: {turn: 1}, stackless: true});
    if (sim.fiw > P('S3', 8)) for (const q of sim.frontRow()) k.buff(q, 'koS3b', 'Block', Math.min(P('S3', 10), P('S3', 9) / 100 * p.stat('Block')), {mode: 'flat', dur: {turn: 1}, stackless: true});
  });
  k.aura({stat: 'Awareness', val: P('S3', 6), who: q => q.onCourt, when: () => p.onCourt && fiwS3() > P('S3', 5)});
  k.aura({stat: 'Reflex', val: P('S3', 6), who: q => q.onCourt, when: () => p.onCourt && fiwS3() > P('S3', 5)});
  k.aura({stat: 'Awareness', val: P('S3', 7), who: q => q === p, when: () => fiwS3() > P('S3', 5)});
  k.aura({stat: 'Reflex', val: P('S3', 7), who: q => q === p, when: () => fiwS3() > P('S3', 5)});
  const koS3Last = () => {
    if (!p.onCourt || fiwS3() <= P('S3', 11)) return;
    for (const q of sim.players) {
      // whoever has them keeps them to the end of the match: no need to look again after every action
      if (!sim.stacks(q, 'koS3str') && q.sec('Awareness') > P('S3', 12)) k.buff(q, 'koS3str', 'Strength', P('S3', 13), {stackless: true});
      if (!sim.stacks(q, 'koS3spi') && q.sec('Reflex') > P('S3', 15)) k.buff(q, 'koS3spi', 'Spirit', P('S3', 16), {stackless: true});
    }
  };
  k.on('action', () => { if (!sim.cc.kgS3Round) koS3Last(); });
  k.on('startDone', () => { if (sim.cc.kgS3Round) koS3Last(); });
  // S4 High Wall
  const hw = k.sk('S4');
  // Hirugami S1's cooldown cut reaches High Wall unless rule hwCdCut is off (4.63.198: server captures, High Wall every 8 net
  // crossings at the first teammate block Ult). From 4.55 to 4.63.197 it was off after the Kuroo-Blocks video (03.11.2026), where
  // only about every 2nd Ult of Kuroo had it: the rest went to Hirugami's Ults (rule blockUltRand).
  if (hw) hw.noHiruCut = true;
  if (hw) {
    hw.before = a => { if (a.multi >= 2) k.self('koHWr', 'Reflex', P('S4', 2), {dur: {touch: 1}, stackless: true}); };
    k.on('skillStart', a => { if (a.actor !== p && a.type === 'block' && a.isUlt && p.onCourt && hw.cdLeft <= 0) { a.bonus.push({ref: 'Block', pct: P('S4', 3)}); a.hwPct = P('S4', 3); hw.cdLeft = hw.maxCd(); onHWcd(); } });
    if (k.has('R4')) hw.cond = () => true;
  }
  let r2Healed = false;   // rule kgR2Once: the 2 stamina come only the first time in a match
  const onHWcd = () => { if (k.has('R2')) { if (ss) sim.reduceCd(ss, P('R2', 2)); if (!(sim.cc.kgR2Once && r2Healed)) sim.heal(p, P('R2', 3), 'Koganegawa R2'); r2Healed = true; } };
  if (hw) { const prev = hw.after; hw.after = (a, s) => { if (prev) prev(a, s); onHWcd(); }; }
  if (k.has('R4') && hw) k.on('turnStart', () => { hw.baseCd = p.front ? P('R4', 0) : 12; });
  // R2
  if (k.has('R2')) {
    k.on('oppReceive', e => { if (p.onCourt && !e.perfect) sim.oppDebuff('all', 'koR2', P('R2', 1)); });
    // 4.63.247: cooldown 1 (54025231), DEF Technique for 2 net crossings (54025232); before cd 6 and for the whole match
    k.skill({slot: 'R2', name: 'Jump Serve (R2)', type: 'serve', pct: () => P('R2', 4), cd: 1, after: () => { for (const q of sim.players) k.buff(q, 'koR2d', 'DefTech', P('R2', 5), {dur: {nc: 2}, stackless: true}); }});
  }
  // R4 Ultimate users
  // R4 works only while he is on the court (a player waiting on the bench gives nothing; a test in the game, 02.11.2026)
  // The Strength/Spirit do not count for the Ultimate that triggers them (rule koR4Ult, 4.55): Kuroo's crit Ults with
  // Koganegawa on the court (Kuroo-Blocks video and "1 bad blocker, Kuroo and Hirugami", 03.11.2026) fit without them, with
  // +45 % Spirit they would be ~18 % higher; the replicas of the CC videos 01.11 and 02.11.2026 come closer to the scores too
  if (k.has('R4')) k.on('skillStart', a => {
    if (!a.isUlt || !p.onCourt || !sim.cc.koR4Ult) return;
    // rule kgR4Nc: buffs 54025421 (per stack; a second one in the same net crossing does nothing, a later one adds up) and 54025431 (block
    // skills, not renewed while it runs), each 2 net crossings. The crossing of our serve is counted before the serve here (rule serveNcFirst),
    // in the game it comes at the hit: one crossing less is left, and a part that ends at that crossing was still there at the start. Before
    // a block the crossing of the spike is counted here too, in the game it comes after the block starts (-0.5)
    if (sim.cc.kgR4Nc) {
      const q = a.actor, srv = a.type === 'serve' && sim.cc.serveNcFirst ? 1 : 0, now = sim.ncTotal - (a.type === 'block' ? 0.5 : srv), w = Math.min(P('R4', 2), sim.fiw * P('R4', 1)), dur = {nc: 2 - srv};
      if (w > 0 && q.st.koR4At !== now) { q.st.koR4At = now; k.buff(q, 'koR4' + (q.st.koR4n = (q.st.koR4n || 0) % 2 + 1), ['Strength', 'Spirit'], w, {dur, replace: true}); }
      if (HFH.hasBlockSkill(q) && !(q.st.koR4bAt + 2 > now)) { q.st.koR4bAt = now; k.buff(q, 'koR4b', ['Strength', 'Spirit'], P('R4', 3), {dur, stackless: true}); }
      return;
    }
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
  // rule freeForm8 (4.63.334): a received free ball counts for S1 too (50 of 51 in Global CC captures)
  k.on('freeRecv', a => { const q = a.actor; if (p.onCourt && q.back) { const tot = sim.backRow().filter(x => x !== q).reduce((t, x) => t + x.stat('Receive'), 0); k.buff(q, 'suS1r', 'Receive', Math.min(P('S1', 5), P('S1', 4) / 100 * tot), {mode: 'flat', dur: {nc: P('S1', 6)}, replace: true}); } });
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
    k.on(sim.cc.paHealFirst ? 'midDrain' : 'action', a => { if (a.actor === p && p.stamina < P('R2', 0)) sim.heal(p, P('R2', 1), 'Sugawara R2'); });
    k.on('freeRecv', a => { if (sim.cc.suR2Free && a.actor === p && p.stamina < P('R2', 0)) sim.heal(p, P('R2', 1), 'Sugawara R2'); });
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
    // 4.63.247 (game data 51025441/51025451): from the bench the counter stays 0, so the condition always holds
    k.on('turnEnd', e => { if (sim.cc.suR4eLoss && e && e.winner === 'us') return; if (!p.onCourt || sim.ncRally <= P('R4', 7)) for (const q of sim.players) k.buff(q, 'suR4e', 'DefTech', P('R4', 8), {max: P('R4', 10), dur: {nc: P('R4', 9)}, own}); });
  }
};

// ---------------------------------------------------------------- Tetsuro Kuroo (Fireworks Festival)
K[5302] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  const sameRow = q => q.onCourt && p.onCourt && q !== p && (q.front === p.front);
  // S1 "players in the same row gain 30% Spirit": Kuroo himself too (the Kuroo-Blocks test video 03.11.2026: "Spirit Up – TETSURO
  // KUROO (Fireworks Festival) – Increases your front row players' Spirit by 30%" in Kuroo's own buff list, Spirit +122.2 %)
  k.aura({stat: 'Spirit', val: P('S1', 1), who: q => q.onCourt && p.onCourt && q.front === p.front});
  k.on('preAction', a => { if (sim.cc.kuS1Power && sim.kuNext && sim.kuNext.type === a.type && a.actor !== p) { a.bonus.push({ref: a.stat, pct: P('S1', 2)}); sim.kuNext = null; } });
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
  let blk0 = null; k.on('actBegin', a => { if (a.actor === p) blk0 = sim.cc.kuR2Early ? p.stat('Block') : null; });
  k.on('preAction', a => { if (a.actor === p && sim.cc.kuS3Pre !== false && sim.cc.kuS3Spirit) kuS3Set(); });
  k.on('freeRecv', a => { if (a.actor === p && sim.cc.kuS3Spirit) kuS3Set(); });   // rule freeForm8 (18 of 19)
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
    if (k.has('R2') && !(sim.cc.kuR2Mark && sim.exhLeer(p, true))) sim.kuSpike = {flat: Math.min(P('R2', 1), P('R2', 0) / 100 * (blk0 == null ? p.stat('Block') : blk0))};
  });
  // rule kuR2Rally: the mark (53025432, one round) is gone when the next rally starts
  k.on('turnStart', () => { if (sim.cc.kuR2Rally) sim.kuSpike = null; });
  k.on('preAction', a => {
    if (a.type === 'spike' && sim.kuSpike && a.actor !== p) {
      k.buff(a.actor, 'kuR2', 'PowerQuick', sim.kuSpike.flat, {mode: 'flat', dur: {touch: 1}, replace: true, mark: !!sim.cc.kuR2Mark});
      // 4.63.250: to the spiker when he is in the back row (4.63.247 gave it to Kuroo). 53025422 is the BeforeSkill of 53025421,
      // the part Kuroo lends to every team-mate (buff 53025411, type 7, target 102): it runs on the spiker, so PlayerPosition(8)
      // and target 1 are the spiker's; skill text "When the spiker is in the back row". Garena check (6 CC matches): total -8.6 % -> -5.4 %
      if (a.actor.back) k.buff(a.actor, 'kuR2t', 'AtkTech', P('R2', 2), {dur: {nc: P('R2', 3)}, stackless: true, mark: !!sim.cc.kuR2Mark});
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
    if (e.quality === 'PERFECT') for (const q of sim.players) k.buff(q, 'kuDB', 'Basic', P('S4', 2), {dur: {nc: P('S4', 3) - (sim.cc.kuS4Nc ? 1 : 0)}, stackless: true});   // rule kuS4Nc: it starts with the jump, the crossing of the blocked spike is the first of the 8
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
  // rule aoS2OppSetCd (4.63.319): the serve raises the cooldown of the opponents' Set skills by {2} net crossings, also of a ready one
  // (52032111 -> buff 52032121 on all opponents; Peak only, the CC opponent has no skills)
  const rjs = k.sk('S2'); if (rjs) rjs.after = () => { usedRJS = true; if (sim.cc.aoS2OppSetCd) sim.oppCdUp('set', P('S2', 2)); };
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
  k.on('matchStart', () => { locks.fill(P('S3', 2)); });   // 4.63.247: from the bench too (52033211)
  // rule aoS3Round (4.63.308, Garena captures 06.-09.12.2026, 63 CC and Specialty Trial matches with Aone on the court): the start
  // stack comes at the start of EVERY rally while he is on the court (52033211, cast once per rally), and [Lock Down] (52033111,
  // Time 2 = 1 round) ends with the rally, so every opponent starts each rally with 1 stack. R2 (52035211, rally end when the
  // opponent scores, target 200) gives the stack to ALL six opponents, so every one still at 1 stack turns into [Resilient Block]
  // (bursts of 5-6 in the captures). Game: 4.0 [Resilient Block] per rally (389 in 98 rallies). false: start stack once per match,
  // stacks kept for the match, R2 only for the last attacker (up to 4.63.307)
  const perRally = () => sim.cc.aoS3Round !== false;
  k.on('turnStart', () => { if (perRally() && p.onCourt) locks.fill(P('S3', 2)); });
  // the opponent's attacker: one of five (setter and libero do not spike), drawn with the match's random numbers
  k.on('oppSpike', () => { lastAtk = Math.floor(sim.rng() * 5); if (p.onCourt) addLock(lastAtk); });
  if (k.has('R2')) k.on('concede', () => { if (!p.onCourt) return; if (perRally()) for (let i = 0; i < locks.length; i++) addLock(i); else addLock(lastAtk >= 0 ? lastAtk : 0); });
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
  // 4.63.247: checked after every touch (53011111 AfterCast), before only at the round start
  const s1 = () => {
    if (!sim.oppHasDebuff('any') || !p.onCourt || sim.stacks(p, 'tsS1') > 0) return;
    k.self('tsS1', ['Awareness', 'Reflex'], P('S1', 1), {dur: {turn: P('S1', 3)}, stackless: true});
    for (const q of sim.players) k.buff(q, 'tsS1t', ['AtkTech', 'DefTech'], P('S1', 2), {dur: {turn: P('S1', 3)}, stackless: true});
  };
  k.on('action', s1);
  // rule tsS1Start: the check runs at the start of every touch too, so it is already there for the serve (53011114 in the frame of the serve)
  k.on('actBegin', () => { if (sim.cc.tsS1Start) s1(); });
  // a debuff the set skill itself puts on the opponent before the set (Oikawa SF S4) already counts for that set (53011114, same frame)
  k.on('skillStart', a => { if (a.type === 'set' && sim.cc.oiDebuffPre !== false) s1(); });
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
  // rule tsDefFull: the [Defense] state does not take the 100 % off his [TOWERING SPIKE] (captures: 18 of 18 attacks without it;
  // the table has the cut, 53013231, but asks for TouchBallSkillUnique, and this buff never shows up in the captures)
  if (tw) tw.before = a => { if (mode === 'def' && !sim.cc.tsDefFull) a.bonus.push({ref: 'Quick', pct: -P('S3', 8)}); if (sim.oppHasDebuff('any')) a.bonus.push({ref: 'Quick', pct: P('S4', 2)}); };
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
  k.on('action', a => { if (p.onCourt && a.crit && sim.players.includes(a.actor)) k.self('usS1', 'Awareness', P('S1', 3), {max: P('S1', 4)}); });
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
    k.on('turnEnd', () => { k.self('usR4d', 'Awareness', -P('R4', 1), {max: 5});   /* 4.63.247: up to 5 (55035431) */ k.self('usR4p', 'Power', P('R4', 2), {max: P('R4', 3)}); });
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
  // rule aoS1Table (strict table, 51031111: RoundStart & ComeOnPlayer, cooldown 1 set, buff of 1 set, target 28): at his first round
  // on the court every player with a block skill gets it for the set. Garena captures (peak 21.11.) show target 28 also reaches the
  // bench, so later subs with a block skill have it too
  const aoS1 = new Set();
  k.on('turnStart', () => { if (sim.cc.aoS1Table && p.onCourt && !aoS1.size) for (const q of sim.players) if (HFH.hasBlockSkill(q)) aoS1.add(q); });
  k.aura({stat: 'Block', val: P('S1', 1), who: q => HFH.hasBlockSkill(q) && (!sim.cc.aoS1Table || aoS1.has(q)), when: () => sim.cc.aoS1Table ? aoS1.size > 0 : (p.onCourt || (sim.cc.aoS1Bench !== false && p.everOnCourt && !p.behindLibero))});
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
    for (const q of sim.court()) for (const s of q.skills) if (HFH.isBlockSkill(s, sim) && s !== fb) { if (s.cdLeft <= 0) { s.cdLeft = s.maxCd(); s.wasUlt = s.isUlt(); n++; sim.emit('cdStart', {skill: s, p: q}); } else sim.reduceCd(s, P('S1', 6)); }
    a.bonus.push({ref: 'Block', pct: P('S1', 5) * n});
    if (a.multi >= 2) k.self('aaFBr', 'Reflex', P('S4', 2), {dur: {nc: P('S4', 3)}, stackless: true});
    for (const q of court()) k.buff(q, 'aaS3', ['Spirit', 'Reflex'], P('S3', 2), {max: P('S3', 3) / P('S3', 2)});
    k.self('aaS3s', 'Spirit', P('S3', 4), {max: P('S3', 5)});
    if (k.has('R2')) for (const q of (sim.cc.aoR2Table ? sim.players.filter(x => HFH.hasBlockSkill(x)) : court())) { k.buff(q, 'aaR2', 'PowerQuick', P('R2', 0), {max: P('R2', 1) / P('R2', 0)}); if (sim.cc.aoR2Table) q.st.aaT50 = true; else q.st.aaNext = true; }
  };
  k.on('blockEnd', e => { if (fb && e.acts.some(a => a.skill === fb) && e.res !== 'miss') sim.addMorale(P('S4', 4)); });
  k.on('cdReady', e => { if (p.onCourt && e.p && e.p.onCourt && HFH.isBlockSkill(e.skill, sim) && fb && e.skill !== fb) { sim.resetCd(fb); sim.heal(p, P('S3', 1), 'Aone S3'); } });
  if (k.has('R2')) k.on('turnStart', () => { if (sim.cc.aoR2Table && p.onCourt) for (const q of sim.players) if (HFH.hasBlockSkill(q)) q.st.aaCritT = true; });
  if (k.has('R2')) k.on('subOut', e => { if (e.p === p && !e.libero && !e.pinch && sim.cc.aoR2Set !== false) for (const q of sim.players) if (q !== p && q.st.aaNext) q.st.aaSet = true; });
  if (k.has('R2')) k.on('preAction', a => {
    if (!isSpike(a) || !HFH.hasBlockSkill(a.actor)) return;
    // rule aoR2Set (4.63.239, a player's CC match, 23.11.2026): the R2 buffs of 2 net crossings ("Spike Power Up" +50 % and "Critical") a
    // teammate holds when Aone is subbed out turn into buffs for the set ("1 Set(s)" in the buff list from the round after the sub):
    // from then on every spike of that player has the bonus and is critical
    // rule aoR2Table (strict table): 51035221 is an armed buff of 1 set that gives +50 % at every spike (it is not used up), and the
    // sure crit (51035231 -> 51035232) is an armed buff of 1 set for the block players at a round start with him on the court; both go
  // to bench players with a block skill too (target 28 in Garena captures, peak 21.11.)
    if (sim.cc.aoR2Table) { if (a.actor.st.aaT50) a.bonus.push({ref: a.stat, pct: P('R2', 2)}); if (a.actor.st.aaCritT && a.actor.skills.some(s => HFH.isBlockSkill(s, sim) && s.cdLeft > 0)) a.forceCrit = true; return; }
    if (a.actor.st.aaSet) { a.bonus.push({ref: a.stat, pct: P('R2', 2)}); a.forceCrit = true; }
    else if (a.actor.st.aaNext) { a.bonus.push({ref: a.stat, pct: P('R2', 2)}); a.actor.st.aaNext = false; }
    if (r24() && a.actor.skills.some(s => HFH.isBlockSkill(s, sim) && s.cdLeft > 0)) a.forceCrit = true;
  });
  if (k.has('R4')) {
    // 4.63.246: R4 only while he is on the court (51035411 / 51035421 RoundStart & ComeOnPlayer IF); rule aoR24Bench keeps R2 only
    const onCd = e => { if (p.onCourt && e.skill && (!e.skill.p || e.skill.p.onCourt) && HFH.isBlockSkill(e.skill, sim)) for (const q of court()) k.buff(q, 'aaR4', ['AtkTech', 'DefTech'], P('R4', 0), {max: P('R4', 1) / P('R4', 0)}); };
    k.on('skill', a => onCd({skill: a.skill})); k.on('cdStart', onCd);
    k.on('turnStart', () => { if (p.onCourt && sim.court().filter(q => HFH.hasBlockSkill(q)).length > P('R4', 2)) for (const q of sim.court()) k.buff(q, 'aaR4b', 'Block', P('R4', 3), {dur: {turn: P('R4', 4)}, stackless: true}); });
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
    if (sim.cc.fuS3Table ? a.actor.st.fuS3T : (us && us.cdLeft > 0 && (p.onCourt || bench()))) a.bonus.push({ref: a.stat, pct: P('S3', 4)});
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
  let fuNc = -1;
  k.on('cdReady', e => {
    // rule fuAnyBlock: the end of the cooldown of any block Ult of ours counts, not only of (the table row, TagTypeSkillCDComplete 2, names no
    // skill id and may mean normal block skills too, no capture shows one yet)
    // [EVER-EVOLVING BLOCK]: in the captures the stacks come in the frame in which the block Ult of Hirugami or Kuroo is ready again
    if (sim.cc.fuAnyBlock ? !(e.skill && e.skill.type === 'block' && (e.skill === eeb || (e.skill.wasUlt != null ? e.skill.wasUlt : e.skill.isUlt())) && p.onCourt) : e.skill !== eeb) return;
    // once per net crossing (51045211-421 and 51042131 CDType 6, CDValue 1): two cooldowns that end together give one stack
    if (sim.cc.fuAnyBlock) { if (fuNc === sim.ncTotal) return; fuNc = sim.ncTotal; }
    if (us && us.cdLeft > 0) sim.reduceCd(us, P('S2', 4));
    if (!p.onCourt) return;
    // 4.63.246: only the players on the court (51045211 / 51045411 target 100); before: the bench too
    if (k.has('R2')) { for (const q of sim.court()) k.buff(q, 'fuR2', 'Basic', P('R2', 0), {max: P('R2', 1) / P('R2', 0)}); k.self('fuR2c', 'Power', P('R2', 3), {max: P('R2', 4), add: P('R2', 2)}); }
    if (k.has('R4')) { for (const q of sim.court()) k.buff(q, 'fuR4', 'Strength', P('R4', 0), {max: P('R4', 1) / P('R4', 0)}); sim.addPB(p, 'fuR4p', P('R4', 2), {filter: isPower, ref: 'Power', max: P('R4', 3)}); }
  });
  // rule fuR2Keep (4.63.220, JP capture 19.11.2026): his R2/R4 stacks stay on the players after he is subbed out (2+2 stacks,
  // unchanged in the 2 rallies after, no revert of the stats); false: they end as soon as he is not on the court (up to 4.63.219)
  k.on('turnStart', () => { if (!p.onCourt && sim.cc.fuR2Keep === false) for (const q of sim.players) q.buffs = q.buffs.filter(b => !/^fuR[24]/.test(String(b.key))); });
  k.on('turnStart', () => {
    if (!p.onCourt) return;
    // the whole Block stat of the block players, capped at 1000 each (4.53.1; up to 4.53 the white value)
    // rule fuAsS3Tab: 6.5 % as the table (buff 51043132), the text says P('S3', 5) = 6 %
    const pct = sim.cc.fuAsS3Tab !== false ? 6.5 : P('S3', 5);
    // rule fuS3Team: every player of ours with a block skill counts, he himself and the bench too (51043131 target 28 with tag 2; the
    // buff sits on 7 of 13 players in every capture, 3 of them on the bench)
    // rule fuS3Order (with fuS3Team): since the update of 12/2026 the sum starts again when his own turn comes, so only he himself and the
    // players after him in the line-up (positions 1-6, libero, bench) count: 53 of 53 first rallies (Global), before the update 42 of 42 full
    const me = sim.players.indexOf(p);
    const v = blockers(sim).filter(q => sim.cc.fuS3Team ? !sim.cc.fuS3Order || sim.players.indexOf(q) >= me : q.onCourt && q !== p).reduce((s, q) => s + Math.min(P('S3', 6), pct / 100 * q.stat('Block')), 0);
    k.self('fuS3', 'Power', v, {mode: 'flat', dur: {turn: P('S3', 7)}, replace: true});
  });
  if (us) {
    us.before = a => { if (eeb && eeb.cdLeft > P('S4', 2) || sim.cc.fuAnyBlock && sim.players.some(q => q.skills.some(s => s.type === 'block' && s.cdLeft > P('S4', 2)))) a.bonus.push({ref: 'Power', pct: P('S4', 3)}); };
    // rule fuS3Table (strict table, 51043121: SkillEnterCD of Ultra Spike -> +100 % spike power as a buff of 1 set for the players on
    // the court at that moment): it does not end with the cooldown, and players who come on later do not get it
    us.after = () => { if (sim.cc.fuS3Table) for (const q of sim.court()) q.st.fuS3T = true; for (const q of sim.players) k.buff(q, 'fuS3u', 'PowerQuick', P('S3', 1), {max: P('S3', 2) / P('S3', 1), dur: {turn: P('S3', 3)}, own: k.sim.cc.stackTimers !== false}); if (eeb) sim.resetCd(eeb); };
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
  // 4.63.247: the R2 ATK Technique stays after the awakening (52045211 lasts 1 set, no part removes it)
  k.on('awakenEnd', () => { if (k.has('R2')) { if (cs) sim.resetCd(cs); if (dp) sim.resetCd(dp); } });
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
  k.on('turnStart', () => { if (!p.onCourt) for (const q of sim.players) sim.removeBuff(q, 'shS1'); });   // 4.63.247: 52051151 RoundStart & ComeOnPlayer NIF
  const td = k.sk('S2'); if (td && sim.cc.shS2Ult) td.ultBase = true; if (td) td.after = () => { for (const q of sim.players) for (const s of q.skills) if (s.type === 'spike') sim.resetCd(s); };
  // 4.63.247 (game data 52053131 / 52053141 / 52053161-191): set buffs; the base part once he stood on the court; the awakening removes
  // them only while he is on the court.
  // 4.63.286 (rule shMorCourt, the user 09.12.2026: in the game the 600/1200 morale parts only come while he is on the court): the
  // morale parts are given at a round start (52053131 -> 52053171/172) or when the awakening ends (52053151 -> 52053161/162), both
  // with ComeOnPlayer, so only while he stands on the court; once given they last for the set until an awakening that starts while
  // he is on the court (52053141). The bench path 52053181 (600 part, no ComeOnPlayer) does not show in the game. Off: the morale
  // parts count from the bench too, as up to 4.63.285.
  const morCourt = sim.cc.shMorCourt !== false;
  const mor = {600: false, 1200: false};
  // shMorCourt 'table' (strict table): 600/1200 at a round start or the end of an awakening while he is on the court (ComeOnPlayer),
  // the 600 part also from the bench (52053181), and once given they stay for the set until an awakening starts with him on the court
  const morTab = sim.cc.shMorCourt === 'table';
  const grant = () => { if (!sim.isAwakened() && (p.onCourt || (morTab && mg() >= P('S3', 5)))) { if (mg() >= P('S3', 5)) mor[600] = true; if (p.onCourt && mg() >= P('S3', 7)) mor[1200] = true; } };
  if (morCourt) {
    k.on('turnStart', grant);
    k.on('awakenEnd', () => { if (p.onCourt) { mor[600] = mg() >= P('S3', 5); mor[1200] = mg() >= P('S3', 7); } });
    k.on('awaken', () => { if (p.onCourt) mor[600] = mor[1200] = false; });
  }
  // 4.63.286 (the user 09.12.2026, game): the 600 / 1200 parts are lost as soon as he is no longer on the court (the table would keep
  // them for the set); with shMorCourt off they count from the bench as up to 4.63.285
  const m6 = () => morCourt ? mor[600] && (morTab || p.onCourt) : mg() >= P('S3', 5), m12 = () => morCourt ? mor[1200] && (morTab || p.onCourt) : mg() >= P('S3', 7);
  k.aura({stat: 'Strength', val: () => (p.onCourt && sim.isAwakened()) ? 0 : ((sim.cc.shBaseCourt ? p.onCourt : p.everOnCourt) ? P('S3', 4) : 0) + (m6() ? P('S3', 6) : 0) + (m12() ? P('S3', 8) : 0), who: q => q.onCourt});
  const fs = k.sk('S4');
  let exitBuff = false;
  // 4.63.296 (rule shR4From): the exit buff 52055421 is an AfterSkill of the S3 part 52053121. Up to 11.12.2026 it ran in the game
  // at every resonance step (a player's screenshot 09.12.2026: skills 1/1/1/1 gave "Strength&Spirit Stat Up +40 %, 1 Set(s)"; sim
  // 4.63.286-295, rule shR4Any); on 12.12.2026 players reported it only from R2 (sim 4.63.296-331); two captures of 29.12.2026
  // show it at R1 again on all six players (4.63.332). The table's own check is
  // SkillResonanceNumber >= 10 (= R4), value 4. The removal at the next awakening (52055431) is only in the R4 step, so below R4 the
  // buff stays for the set. Older saves with shR4Any false read as 4.
  const r4From = sim.cc.shR4Any === false ? 4 : (+sim.cc.shR4From || 1);
  const r4Any = (p.R || 0) >= Math.min(4, Math.max(1, Math.round(r4From)));
  // rule shR4First (4.63.339): the exit skill 52053121 runs on the first player of the team list who is on the court (64 of 64 captured exits:
  // the lowest seat), and the table's check SkillResonanceNumber >= 10 looks at that player. So the buff comes when he has R4 (Club
  // Contest: 41 with it, 8 without it, no exception); Shirabu's own step does not matter. This also explains the older reports about R1 and R2
  const first = () => sim.players.filter(q => q.onCourt).sort((a, b) => (a.starter ? a.homeSlot : 9) - (b.starter ? b.homeSlot : 9))[0];
  const exitOk = () => { if (!sim.cc.shR4First) return k.has('R4') || r4Any; const q = first(); return !!q && (q.R || 0) >= 4; };
  if (fs) {
    // rule shS4Now (4.63.313): in an awakening the +Strength and +Awareness of S3 already count for the
    // FOCUSED SET that casts them, like Iwaizumi's iwS4Now (captures: 43 awakening sets of 15 matches carry the +150 % themselves, their
    // power in the sim -35.8 % against the game, with the rule -2.3 %). The duration stays 2 net crossings
    const s3Buffs = () => { for (const q of sim.players) { k.buff(q, 'shS3a', 'Awareness', P('S3', 1), {dur: {nc: P('S3', 3)}, stackless: true}); k.buff(q, 'shS3s', 'Strength', P('S3', 2), {dur: {nc: P('S3', 3)}, stackless: true}); } };
    let s3Now = false;
    let fill = false;   // rule shFillSet: this set starts the awakening, also when the bar was already full before it (counted in the captures: leaving that case out makes them worse)
    k.on('skillStart', a => { if (a.skill !== fs) return; fill = !!(sim.cc.shFillSet && sim.awakenFree); if (sim.cc.shS4Now && sim.isAwakened() && !fill) { s3Buffs(); s3Now = true; } });
    fs.after = a => {
      const now = s3Now; s3Now = false;
      if (sim.isAwakened() && !fill) {
        sim.nextPowerSpikeBonus = P('S4', 2);
        if (!now) s3Buffs();
        sim.shExitAfterSpike = true;
      } else sim.reduceCd(fs, P('S4', 3));
      if (k.has('R2')) for (const q of sim.players) k.buff(q, 'shR2', 'Power', P('R2', 0), {dur: {nc: P('R2', 1)}, stackless: true});
    };
    // 4.63.286 (rule shR4Bench, game data 52055431: ComeOnPlayer + awakening starts -> RemoveBuff 52055421): the R4 exit buff only
    // ends at an awakening that starts while he is on the court; while he sits on the bench it goes on. Off: it ends at the next
    // awakening wherever he is, as up to 4.63.285.
    k.on('awaken', () => { if (k.has('R4') && (p.onCourt || sim.cc.shR4Bench === false)) exitBuff = false; if (k.has('R2')) { sim.resetCd(fs); k.self('shR2s', 'Set', P('R2', 2), {dur: {nc: P('R2', 3)}, stackless: true}); } });
  }
  k.on('preAction', a => { if (isPower(a) && sim.nextPowerSpikeBonus) { a.bonus.push({ref: 'Power', pct: sim.nextPowerSpikeBonus}); sim.nextPowerSpikeBonus = 0; } });
  // rule shExitPre: the exit runs with the spike after his FOCUSED SET, not after it (52053121 TimePoint 5): [Awakening] 300 and 52053113 go,
  // the S3 base part 52053131-33 and the exit buff 52055421 come before the spike, so it already has them
  const shExit = a => { if (isSpike(a) && sim.shExitAfterSpike) { sim.shExitAfterSpike = false; sim.exitAwakening(); if (exitOk()) exitBuff = true; } };
  k.on('preAction', a => { if (sim.cc.shExitPre) shExit(a); });
  k.on('action', shExit);
  // 4.63.286 (rule shR2R4): the game data put the R4 text's first part (+100 % Strength for him once 600 morale are gathered,
  // 52055411) into the R2 step (resonanceskilldetail 5205502 AddSkill 52055221, 52055411); R4 (5205504) only holds the exit buff
  // 52055421/431. So it already works at R2, as players see in the game. Off: only from R4, as up to 4.63.285.
  if (sim.cc.shR2R4 !== false ? k.has('R2') : k.has('R4')) k.aura({stat: 'Strength', val: P('R4', 1), who: q => q === p, when: () => mg() >= P('R4', 0)});
  if (k.has('R4') || r4Any || sim.cc.shR4First) {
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
    let pending = false, once = false;   // 4.63.247: once per set (52065411 cd 1 set)
    const enter = () => { if (!once) { once = true; pending = true; } };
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
  k.on(HFH.touchEvt(sim), a => { if (p.onCourt && HFH.isPerfect(sim, a)) addA(P('S1', 2)); });
  const as = k.sk('S2');
  if (as) as.before = a => { if (sim.lastReceiveQuality === 'PERFECT') a.forceCrit = true; };
  k.on('turnStart', () => { if (as && as.cdLeft <= 0 && p.onCourt) for (const q of sim.players) k.buff(q, 'yaAS', 'Spirit', P('S2', 2), {dur: {turn: P('S2', 3)}, stackless: true}); });
  const dc = k.sk('S4');
  // rule yaRecvNow: the teammate's receive skill that starts S3 has the bonus itself (53033115, 53 of 53), then every receive up to Yaku's next one (53033118)
  const now = () => sim.flow('yaRecvNow');
  k.on('skillStart', a => { if (p.onCourt && a.actor !== p && a.type === 'receive') { if (dc) sim.resetCd(dc); const had = sim.yaRecv; sim.yaRecv = P('S3', 1); if (now() && !had) a.bonus.push({ref: 'Receive', pct: sim.yaRecv}); } });
  k.on('preAction', a => {
    if (a.type === 'receive' && sim.yaRecv) a.bonus.push({ref: 'Receive', pct: sim.yaRecv});
    if (a.actor === p && a.type === 'receive') { if (p.st.yaCrit) { a.forceCrit = true; p.st.yaCrit = false; } }
  });
  k.on('action', a => { if (a.actor === p && a.type === 'receive') sim.yaRecv = 0; });
  // 4.63.247: S3 part 53033141/53033151 (missing up to 4.63.246): the first save of each round is PERFECT while he is on the court
  let yaSave = false; k.on('turnStart', () => { yaSave = p.onCourt; });
  k.on('preAction', a => { if (yaSave && a.type === 'save' && sim.players.includes(a.actor)) { yaSave = false; HFH.forcePerfect(sim, a); } });
  const lift = e => { if (p.onCourt && e.quality === 'GOOD') e.quality = 'PERFECT'; sim.lastReceiveQuality = e.quality; };
  if (sim.cc.perfectReal) {   // before every other effect, also for a free ball (game data 53033131-33 change the result itself)
    (sim.handlers.receiveEnd = sim.handlers.receiveEnd || []).unshift({owner: p, fn: lift});
  } else k.on('receiveEnd', lift);
  if (dc) dc.after = () => { if (analysis > P('S4', 2)) { analysis = 0; sim.removeBuff(p, 'yaAn'); for (const q of sim.court()) sim.heal(q, P('S4', 3), 'Yaku'); for (const q of sim.players) if (q !== p) k.buff(q, 'yaDC', 'Receive', P('S4', 4), {mode: 'flat', stackless: true}); } };
  k.on('action', a => { if (a.actor === p && a.type === 'receive') for (const q of sim.players) sim.removeBuff(q, 'yaDC'); });   // 4.63.247: 53034141
  if (k.has('R2')) k.skill({slot: 'R2', name: 'Save (R2)', type: 'save', ult: true, pct: () => P('R2', 1), cd: P('R2', 4), before: a => { a.forceCrit = true; k.self('yaR2', 'Spirit', P('R2', 2), {dur: {turn: P('R2', 3)}, stackless: true}); }});
  if (k.has('R4')) {
    // 4.63.284: game data 53035411/21 check only the [Analysis] stacks, no ComeOnPlayer (Global and JP alike): the team buffs go on
    // after he is subbed out (rule yaR4Bench)
    const yaR4on = () => p.onCourt || sim.cc.yaR4Bench !== false;
    k.aura({stat: 'DefTech', val: P('R4', 3), who: () => true, when: () => yaR4on() && gained >= P('R4', 2)});
    k.aura({stat: 'AtkTech', val: P('R4', 5), who: () => true, when: () => yaR4on() && gained >= P('R4', 4)});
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
  let kiOnce = false;   // 4.63.247: once per set (53041121 cd 1 set)
  k.on('matchStart', () => { if (p.onCourt && !kiOnce) { kiOnce = true; tranq(P('S1', 5)); } });
  k.on('subIn', e => { if (e.p === p && !kiOnce) { kiOnce = true; tranq(P('S1', 5)); } });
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
  // 4.63.247: on the bench too (53053131); R4 refills at the round start (53055411), before the removal of this round
  k.on('turnStart', () => { if (k.has('R4') && so() < P('R4', 0)) sim.addDebuff(p, SO, 'Quick', -P('R4', 2), {max: P('R4', 3), add: P('R4', 1)}); sim.removeDebuff(p, SO, P('S3', 3)); });
  const pb = k.sk('S2'); if (pb) pb.before = a => a.bonus.push({ref: 'Block', pct: P('S2', 2) * so()});
  const us = k.sk('S4'); if (us) us.before = a => { if (below3) { a.extra.ignoreBlock = true; a.bonus.push({ref: 'Quick', pct: P('S4', 3)}); } if (below7) a.forceCrit = true; };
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
  k.on(HFH.touchEvt(sim), a => {
    const perfect = HFH.isPerfect(sim, a);
    if ((a.type === 'receive' || a.type === 'save') && perfect && sim.players.includes(a.actor)) k.self('teS1', ['Power', 'Save'], P('S1', 1), {max: P('S1', 2) / P('S1', 1)});
    if (a.actor !== p && p.onCourt) k.self('teFun', 'Power', P('S1', 4), {max: P('S1', 5), add: P('S1', 3)});
    if (a.type === 'save' && perfect) p.st.teAw = true;
    if (k.has('R2') && perfect) k.self('teR2', 'Power', P('R2', 1), {max: P('R2', 2) / P('R2', 1)});
    if (k.has('R4') && a.type === 'set' && perfect) k.self('teR4', 'Strength', P('R4', 0), {dur: {nc: P('R4', 1)}, stackless: true});
    if (a.actor === p && isSpike(a)) sim.removeBuff(p, 'teR2');
  });
  const ar = k.sk('S2'); if (ar) ar.after = () => sim.addPB(p, 'teAR', P('S2', 2), {filter: isSpike, ref: 'Power', dur: {touch: 99}, stackless: true});
  k.on('action', a => { if (a.actor === p && isSpike(a)) { sim.removeBuff(p, 'teAR'); } });
  k.on('preAction', a => { if (a.actor === p && isSpike(a) && p.st.teAw) { p.st.teAw = false; k.self('teS3a', 'Awareness', P('S3', 1), {dur: {touch: 1}, stackless: true}); } });
  k.on('turnEnd', () => { const n = sim.stacks(p, 'teFun'); sim.removeBuff(p, 'teFun'); if (n) sim.addPB(p, 'teS3', Math.min(P('S3', 4), n / P('S3', 2) * P('S3', 3)), {ref: null, dur: {turn: P('S3', 5) + 1}, replace: true, stackless: true}); });
  // 4.63.247: S3 part 53063111/12 and R4 part 53065421/31, missing up to 4.63.246
  let teSave = false, teNext = false;
  k.on(HFH.touchEvt(sim), a => { if (!sim.players.includes(a.actor)) return; if (isSpike(a) && a.isSkill) teSave = true; if (k.has('R4') && a.type === 'save' && HFH.isPerfect(sim, a)) teNext = true; });
  k.on('preAction', a => { if (!sim.players.includes(a.actor) || !a.actor.onCourt) return; if (teSave && a.type === 'save') { teSave = false; HFH.forcePerfect(sim, a); } else if (teNext && a.type !== 'save') { teNext = false; HFH.forcePerfect(sim, a); } });
  const ij = k.sk('S4');
  if (!ij) {
    k.skill({slot: 'S4', name: 'SNAP SPIKE', type: 'spike', sub: 'power', ult: true, cd: 8, pct: () => P('S4', 1)});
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
  // rule perfectReal: the result of the touch counts, not of a free ball (game data 60012141-43 and 60013171: receive and save)
  const kfPerf = a => sim.players.includes(a.actor) && !a.free && HFH.isPerfect(sim, a);
  if (sim.cc.perfectReal) k.on('touchEnd', a => {
    if ((a.type === 'receive' || a.type === 'save') && kfPerf(a)) for (const q of sim.court()) k.buff(q, 'kfSR', 'Set', P('S2', 2), {mode: 'flat', dur: {turn: P('S2', 3)}, stackless: true});
    if (maint(p) >= P('S3', 5) && a.type === 'save' && kfPerf(a)) for (const q of sim.players) k.buff(q, 'kfS3b', ['AtkTech', 'DefTech'], P('S3', 6), {dur: {turn: P('S3', 7)}, stackless: true});
  });
  k.on('action', a => {
    // 4.63.247: no court condition, the court players get it (60012141-43 AfterCast, target 100)
    if (!sim.cc.perfectReal && sim.players.includes(a.actor) && (a.type === 'receive' || a.type === 'save') && a.crit) for (const q of sim.court()) k.buff(q, 'kfSR', 'Set', P('S2', 2), {mode: 'flat', dur: {turn: P('S2', 3)}, stackless: true});
    if (p.onCourt && a.actor.onCourt && a.actor.skills.some(s => s.type === 'receive' || (s.type === 'spike' && s.sub === 'quick'))) k.buff(a.actor, 'kfS3', ['AtkTech', 'DefTech'], P('S3', 1) * (one() ? maint(p) : maint(a.actor)), {dur: {nc: P('S3', 2)}, replace: true, stackless: true});
    if (!sim.cc.perfectReal && maint(p) >= P('S3', 5) && a.type === 'save' && a.crit) for (const q of sim.players) k.buff(q, 'kfS3b', ['AtkTech', 'DefTech'], P('S3', 6), {dur: {turn: P('S3', 7)}, stackless: true});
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
    const kar = sim.court().filter(q => q.school === 'Karasuno').length;
    // 4.63.247: from the bench only the R2 stack (60025221 has no court condition)
    if (!p.onCourt) { if (k.has('R2') && kar >= P('R2', 2)) k.self(F, 'Power', P('S1', 3), {mode: 'flat', max: P('S1', 5), add: P('R2', 3)}); return; }
    let n = Math.floor(kar / P('S1', 1)) * P('S1', 2);
    if (k.has('R2') && kar >= P('R2', 2)) n += P('R2', 3);
    if (n) { k.self(F, 'Power', P('S1', 3), {mode: 'flat', max: P('S1', 5), add: n}); k.self(F + 'r', 'Receive', P('S1', 4), {mode: 'flat', max: P('S1', 5), add: n}); }
  });
  k.on('action', a => {
    const f = fly(); if (!f || !sim.players.includes(a.actor)) return;
    // 4.63.247: the S3 part has no court condition (60023111), it goes to the court (target 100)
    for (const q of sim.court()) k.buff(q, 'dfS3', 'Basic', P('S3', 1) * f, {dur: {nc: P('S3', 2)}, replace: true, stackless: true});
    // rule dfS1Touch (4.63.224, JP captures 19.11.2026): S1 gives its own Basic +1/1.5/2 % per Fly on every touch of your
    // players, for 2 net crossings, next to the S3 buff (server buff 6002112x: 9 % beside 12 % and 8 % beside 6 %)
    if (!p.onCourt) return;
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
    // rule boR2Start (4.63.334, JP captures 16 of 16): the players on the court when the awakening starts get it, on both sides; a
    // player who comes in later does not (1 case). Off: everyone of our side who stands on the court at the moment
    // As in the game (55055211 our side, 55055212 the opponent) it is a buff on both sides, so an exhausted Bokuto starts it for nobody,
    // and one that is already there stays
    const both = () => [sim, sim.other].filter(S => S && S.players), off = () => { for (const S of both()) for (const q of S.players) S.removeBuff(q, S === sim ? 'boR2own' : 'boR2opp'); };
    k.aura({stat: 'Basic', val: P('R2', 0), who: q => q.onCourt, when: () => !sim.cc.boR2Start && p.onCourt && sim.isAwakened()});
    k.on('awaken', () => { if (!sim.cc.boR2Start) return; off(); const from = {kind: 'kit', p}; if (!p.onCourt || sim.rally > 0 && sim.exhAus({from, src: 'R2'}, p, true)) return;
      for (const S of both()) for (const q of S.court()) S.addBuff(q, S === sim ? 'boR2own' : 'boR2opp', 'Basic', P('R2', 0), {stackless: true, from, src: 'R2'}); });
    k.on('awakenEnd', () => { if (sim.cc.boR2Start) off(); });
    k.on('subOut', e => { if (e.p === p && sim.cc.boR2Start) off(); });
    k.aura({stat: 'Strength', val: P('R2', 1), who: q => q === p, when: () => sim.isAwakened()});
    k.on('skill', a => { if (a.actor === p && sim.isAwakened()) a.skill.cdLeft = 0; });
  }
  // rule boR4Debuff (4.63.334): at the rally start each player on the court loses one debuff, on both sides (55055413 our side, 55055414
  // the opponent; JP captures: the opponent 66 of 66, our side had none on the court). What a team puts on the opponent is a mark on a row
  // in its own sim (opp.debuffs), what a card puts on its own players is a real debuff; one of the two goes. TriggerOrder 1 in the table:
  // after the effects without an order, e.g. Komori (Winter Break) R4, whichever team serves
  if (k.has('R4')) k.on('startDone', () => {
    if (!sim.cc.boR4Debuff || !p.onCourt || !sim.isAwakened() || sim.exhAus({from: {kind: 'kit', p}, src: 'R4'}, p)) return;   // both rows need stamina
    const drop = (S, by) => { const rows = by ? by.oppLoseMark() : [], fr = S && S.court ? S.frontRow() : []; if (S && S.court) for (const q of S.court()) if (!rows.includes(fr.includes(q) ? 'front' : 'back')) S.removeRandomDebuff(q, P('R4', 2)); };
    drop(sim, sim.other); drop(sim.other, sim);
  });
  // 4.63.246: the stack comes before the spike and counts for it (55055411 BeforeSelectSkill); before: after the spike
  if (k.has('R4')) k.on('preAction', a => { if (a.actor === p && isSpike(a) && sim.isAwakened()) sim.addPB(p, 'boR4', P('R4', 0), {filter: isSpike, ref: 'Power', max: P('R4', 1) / P('R4', 0)}); });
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
  // rule koS1Keep (strict table: 55061111 counts the morale only while he is on the court, 55061112 gives the DEF Technique as a
  // buff of 1 set to all own players): the DEF Technique he built up stays after he is subbed out; off: only while he is on the court
  let koMg = 0, koOn = null;
  k.on('turnStart', () => { if (p.onCourt && koOn == null) koOn = sim.moraleGained || 0; });
  k.on('subOut', e => { if (e.p === p && koOn != null) { koMg += (sim.moraleGained || 0) - koOn; koOn = null; } });
  k.on('subIn', e => { if (e.p === p) koOn = sim.moraleGained || 0; });
  const koDef = () => sim.cc.koS1Keep ? koMg + (p.onCourt && koOn != null ? (sim.moraleGained || 0) - koOn : 0) : (sim.moraleGained || 0);
  k.aura({stat: 'DefTech', val: () => Math.min(P('S1', 7), Math.floor(koDef() / P('S1', 5)) * P('S1', 6)), who: () => true, when: () => p.onCourt || (sim.cc.koS1Keep && p.everOnCourt)});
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
  // 4.63.246: only with fewer than {1} = 4 [Spirited] stacks (55063121-23 BuffNumber(55061121) L 4)
  // 4.63.247: also from the bench (no ComeOnPlayer in 55063121-23); there once, as his cooldown does not run on the bench
  let koBench = false;
  k.on('subIn', e => { if (e.p === p) koBench = true; });
  // rule koS3Bench 'cd' (strict table, 55063121-23 without ComeOnPlayer): from the bench every time his S4 is ready, also after he
  // was subbed in or out; the cooldown that the part sets (LetSkillCD 55064111) runs on the bench like every other cooldown
  k.on('skillStart', a => { if ((p.onCourt || !koBench || sim.cc.koS3Bench === 'cd') && sim.players.includes(a.actor) && DEF[a.type] && sp() < P('S3', 1) && as && as.cdLeft <= 0 && a.actor !== p) { if (!p.onCourt) koBench = true; as.cdLeft = as.maxCd(); k.buff(a.actor, 'koS3', ['Reflex', 'Spirit'], P('S3', 3), {dur: {nc: P('S3', 4)}, stackless: true}); } });
  k.aura({stat: 'Strength', val: P('S3', 7), who: q => q === p && sp() >= P('S3', 6)});
  // 4.63.247: table part 55063124 (not in the skill text): his spike skill with 4 or more [Spirited] gives him Power ATK +12400 for 2 nc
  k.on('preAction', a => { if (a.actor === p && isSpike(a) && a.isSkill && sp() >= P('S3', 1)) k.self('koS3x', 'Power', 12400, {mode: 'flat', dur: {nc: 2}, stackless: true}); });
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
  // S1 needs him on the court (game data: skills 55071111 / 55071132 trigger with ComeOnPlayer), before 4.63.246 it also worked from the bench
  k.on('turnStart', () => {
    if (!p.onCourt) { p.st.kmCrit = false; return; }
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
    k.on(HFH.touchEvt(sim), a => { if (a.actor === p && a.type === 'save' && a.quality === 'PERFECT') next = true; });
    k.on('preAction', a => { if (next && isSpike(a)) { next = false; k.buff(a.actor, 'kmR2', 'Power', P('R2', 2), {mode: 'flat', dur: {turn: P('R2', 3)}, stackless: true}); } });
  }
  const de = k.sk('S4');
  k.on('awakenEnd', () => { if (p.onCourt && de) { sim.resetCd(de); k.self('kmS3', 'Receive', P('S3', 1), {dur: {touch: 99}, stackless: true}); } });
  k.on('action', a => { if (a.actor === p && a.type === 'receive') sim.removeBuff(p, 'kmS3'); if (a.actor === p && k.has('R4')) sim.nextSpikeBonus = Math.max(sim.nextSpikeBonus || 0, P('R4', 0)); });   // 4.63.247: replaces, does not add up (55075412)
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
  // 4.63.247 (61012121/22): every spike of his in a round without a serve of ours, this spike included, at most every 2 nc
  let thHHnc = -99; k.on('preAction', a => { if (a.actor === p && isSpike(a) && sim.servingSide === 'opp' && sim.ncTotal - thHHnc >= 2) { thHHnc = sim.ncTotal; k.self('thHH', 'Quick', P('S2', 2), {mode: 'flat', dur: {nc: P('S2', 3)}, stackless: true}); } });
  // 4.63.247 (61013111 counts every gained [Intel] for the match, 61013121 at the round end: +{2} % per stack up to {3} % on Quick, Set,
  // Block, Receive, Serve and Save, not Power)
  let thTot = 0; k.on('action', a => { if (a.actor === p) thTot = Math.min(99, thTot + 1); });
  k.on('turnEnd', () => { sim.removeBuff(p, 'thIntel'); if (thTot) sim.addPB(p, 'thS3', Math.min(P('S3', 3), P('S3', 2) * thTot / P('S3', 1)), {ref: null, filter: a => !isPower(a), replace: true, stackless: true}); });
  if (k.has('R2')) k.on('oppTouch', () => { if (p.onCourt) sim.oppDebuff('all', 'thImp', 4); });   // 4.63.247: 61015211, missing before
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
  k.on('oppUlt', () => { if (sim.cc.yaEffOpp && !p.onCourt) effort += P('S1', 2); });   // rule yaEffOpp: "a player on either side casts an Ultimate"
  k.on('ult', () => {});
  k.on('turnEnd', () => {
    // rule yaS3Keep (4.63.291 for Global, 4.63.326 also for JP): below 5 stacks 61023112 counts the stacks but does not remove them;
    // JP captures: 9 of 9 rallies that ended with fewer than 5 stacks kept them, and the used-up counter grew all the same
    const keep = sim.cc.yaS3Keep !== false;
    const n = Math.min(P('S3', 1), effort); if (!n) return; if (!(keep && n < P('S3', 1))) effort -= n; consumed += n;
    // 4.63.247: the total used up in the match counts (61023111 match counter), not only this round
    k.self('yaS3', 'Serve', P('S3', 3) * consumed, {mode: 'flat', max: 1, replace: true, stackless: true});
    sim.addPB(p, 'yaS3p', P('S3', 4) * consumed, {filter: a => a.type === 'serve', ref: 'Serve', replace: true, stackless: true});
    if (k.has('R2') && consumed > P('R2', 1)) k.self('yaR2s', 'Strength', P('R2', 2), {stackless: true});
  });
  k.aura({stat: 'Serve', val: () => effort * P('S1', 3), who: q => q === p});
  k.on('score', () => { if (sim.servingSide === 'us' && sim.atSlot(1) === p && sim.points.us - 1 < sim.points.opp && !sim.isAwakened()) sim.addMorale((sim.cc.awakening && sim.cc.awakening.at) || 120); });   // 4.63.247: 61021131
  k.on('score', () => { if (sim.servingSide === 'us' && sim.atSlot(1) === p) for (const q of sim.players) k.buff(q, 'yaS3t', ['AtkTech', 'DefTech'], P('S3', 5), {max: P('S3', 6)}); });
  const uw = k.sk('S4'); if (uw) uw.before = a => { a.forceCrit = true; };
  if (k.has('R2')) {
    const ready = () => p.skills.some(s => s.type === 'serve' && s.cdLeft <= 0);
    k.aura({stat: 'AtkTech', val: P('R2', 0), who: () => true, when: ready}); k.aura({stat: 'DefTech', val: P('R2', 0), who: () => true, when: ready});
  }
  if (k.has('R4')) {
    k.on('turnStart', () => { if (!p.onCourt || !uw) return; if (uw.cdLeft <= 0) k.self('yaR4', 'Serve', P('R4', 0), {mode: 'flat', dur: {turn: 1}, stackless: true}); else sim.resetCd(uw); });
    // 4.63.247 (61025431 RoundStart & ComeOnPlayer, scaled by the used-up stacks 61023111): every round on the court, not only at the sub-in
    k.on('turnStart', () => { if (!p.onCourt || !consumed) return; const v = Math.min(P('R4', 3), consumed * P('R4', 2)); for (const q of sim.court()) k.buff(q, 'yaR4t', ['AtkTech', 'DefTech'], v, {stackless: true, replace: true}); });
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
// [Germaphobe]: all seven Basic stats -2 % each stack, up to 10 (buff 56041121 ModifyTarget [0..6], tag 9; 4.63.243-245 had Save only,
// read from the first ModifyTarget entry)
const germ = (sim, q, n, pct, max) => sim.addDebuff(q, GERM, 'Basic', -pct, {max, add: n});
const own = (sim, a) => a && a.actor && sim.players.includes(a.actor);

// ---------------------------------------------------------------- Kiyoomi Sakusa (Winter Break)
K[5604] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  const SD = 'sakSD', sd = () => sim.stacks(p, SD);
  // S1 PERFECTIONIST: Power and Receive +%; a touch that is not PERFECT (either side) gives every player on the court a stack of
  // [Germaphobe] (Basic -2 % each, up to 10, for the match). The opponent's touches are not simulated one by one: each of its
  // touches (oppTouch) counts as not PERFECT, and the opponent gets the debuff as a marker.
  k.self('sakS1', ['Power', 'Receive'], P('S1', 1));   // buff 56041113 ModifyTarget [1, 4]: Power ATK and Receive, as the text
  const spread = () => { if (!p.onCourt) return; for (const q of sim.court()) germ(sim, q, P('S1', 2), P('S1', 3), P('S1', 4)); sim.oppDebuff('all', 'sakGerm', 99, P('S1', 2), P('S1', 4)); };
  k.on(HFH.touchEvt(sim), a => { if (own(sim, a) && TOUCH[a.type] && !HFH.isPerfect(sim, a)) spread(); });
  k.on('oppTouch', () => spread());
  // S3 NO REGRETS: every debuff stack he loses gives him a [Self-Discipline] stack (Receive +2 % each, up to 50, for the match);
  // over 10 stacks [ADVANTAGEOUS SPIKE] counts as an Ultimate with 4 net crossings more cooldown, and his spikes get +300 % of
  // Power ATK; over 20 stacks Power ATK +2400/4200/6000 for the match
  // 4.63.307 (rule sakSdOnce): e.m = the stacks with a debuff on two stats ([Tranquil]) counted once; skill 56043111 (ILoseDeBuff,
  // no cooldown) adds one stack of buff 56043111 (limit 50)
  k.on('debuffLost', e => { if (e.p === p && k.has('S3')) k.self(SD, 'Receive', P('S3', 3), {max: P('S3', 4), add: (sim.cc.sakSdOnce !== false && e.m != null ? e.m : e.n) * P('S3', 2) / P('S3', 1)}); });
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
  k.self('koS1', ['Set', 'Receive'], P('S1', 1), {mode: 'flat'});   // buff 56051113 ModifyTarget [2, 4]: Set and Receive, as the text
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
  // 4.63.307 (rule koRandomType): S2 and S3 take the stack from ONE debuff of the player, picked at random, not from each of his
  // debuffs. Text: "randomly have 1 Debuff stack(s) removed" / "1 Debuff stack(s) are randomly removed from that player". JP
  // table 167475: skills 56052131 (S2) and 56053141 (S3) use RemoveRandomTypeBuff (1 = debuff, 1 stack, target 100 = our players
  // on the court / 1 = the player); Kita FF S4 53044131 has RemoveAllTypeBuff 1, 1 = a stack of every debuff, his own S4
  // 56054121 RemoveAllTypeBuff with all stacks. A CC video with Sakusa WB and Komori WB (all R1): Sakusa's [Self-Discipline]
  // over 10 after about 140 s and 27 at the end; with a stack of every debuff the simulator had over 10 after 66 s.
  const rmRandom = (q, n) => sim.cc.koRandomType !== false ? sim.removeRandomDebuff(q, n) : sim.removeDebuff(q, null, n);
  // S2 ALL-AROUND DEFENSIVE GUARDIAN: after the receive every player on our court loses 1 debuff stack and gets 1 [Germaphobe]
  const dg = k.sk('S2');
  if (dg) dg.after = () => { for (const q of sim.court()) { rmRandom(q, P('S2', 2)); germ(sim, q, P('S2', 3), P('S2', 4), P('S2', 5)); } };
  // S3 TEAM SUPPORT: Set +2000/3500/5000; a teammate with a debuff who touches the ball: Strength and Spirit +12/21/30 %, up to
  // 60 %, for 1 round, then 1 of his debuff stacks goes; after [GAME-CHANGING SET]: Set -7000 (1 stack, 2 rounds) and his set power
  // +50 % of Set, up to 150 %, for the match
  k.self('koS3', 'Set', P('S3', 1), {mode: 'flat'});
  k.on('action', a => {
    if (!p.onCourt || !own(sim, a) || !TOUCH[a.type] || !sim.hasDebuff(a.actor)) return;
    k.buff(a.actor, 'koS3', ['Strength', 'Spirit'], P('S3', 2), {max: P('S3', 3) / P('S3', 2), dur: {turn: P('S3', 4)}});
    rmRandom(a.actor, P('S3', 5));
  });
  // S4 GAME-CHANGING SET: with a debuff on him all his debuffs go, its cooldown is reset and the set gets +80 % of Set
  const gc = k.sk('S4');
  if (gc) {
    let reset = false;
    gc.before = a => { reset = false; if (sim.hasDebuff(p)) { sim.removeDebuff(p, null); reset = true; a.bonus.push({ref: 'Set', pct: P('S4', 2)}); } };
    gc.after = () => {
      if (reset) sim.resetCd(gc);
      if (k.has('S3')) { sim.addDebuff(p, 'koS3d', 'Set', -P('S3', 6), {mode: 'flat', stackless: true, dur: {turn: P('S3', 8)}}); k.self('koS3u', 'Set', P('S3', 6), {mode: 'flat', stackless: true, dur: {nc: 2}});   /* game data: one stack (tag 9), and Set +7000 for 2 nc (buffs 56053151/56053161) */ sim.addPB(p, 'koS3p', P('S3', 9), {filter: a => a.type === 'set', ref: 'Set', max: P('S3', 10) / P('S3', 9)}); }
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
  // [Cooperation] raises Set and Serve (buff 57041124 ModifyTarget [2, 5]), up to 20 stacks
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
    ds.before = () => {};
    ds.after = () => { sim.oppDebuff('back', 'suwDS', 2 * P('S2', 3)); if (coN() > P('S2', 4)) for (const q of sim.court()) k.buff(q, 'suwS2', 'Basic', P('S2', 5), {dur: {turn: P('S2', 6)}, stackless: true}); };
  }
  // S3 STRONG-WILLED: a ball-touching skill of our side takes 2 stacks and gives that player ATK/DEF Tech +1/2/4 %, up to 40 %;
  // at the end of the round every stack taken gives our players 1 Stamina and Basic +3 % (1 round)
  let used = 0;
  k.on('skillStart', a => {
    if (!p.onCourt || !own(sim, a) || !k.has('S3') || !TOUCH[a.type] || coN() < 1) return;
    const n = Math.min(P('S3', 1), coN()); for (const st of ['Set', 'Serve']) { const b = p.buffs.find(x => x.key === CO + ':' + st); if (b) b.stacks -= n; }
    p.buffs = p.buffs.filter(x => !(x.key.startsWith(CO + ':') && x.stacks <= 0)); used += n;
    k.buff(a.actor, 'suwS3', ['AtkTech', 'DefTech'], P('S3', 2), {max: P('S3', 3) / P('S3', 2)});   // buff 57043113 ModifyTarget [11, 14]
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
  // R2 (game data, buff 57045241 Type 19 on Serve): every serve of his is critical, not only [DISRUPTIVE SERVE]
  if (k.has('R2')) k.on('preAction', a => { if (a.actor === p && a.type === 'serve') a.forceCrit = true; });
  // R4: when he first enters the game, his Stamina -24 and Serve/Set +2000 for the match
  if (k.has('R4')) {
    const enter = () => { sim.drain(p, P('R4', 4)); k.self('suwR4e', ['Serve', 'Set'], P('R4', 5), {mode: 'flat', stackless: true});   /* buff 57045421 ModifyTarget [2, 5] */ };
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
  // 4.63.250: skill 215604111 (RoundStart + IHaveDebuff) gives buff 215604111 with Time 2 = for the match (the same time type as
  // his S1 56041113 and [Germaphobe]), OverlayType 2 / limit 1: once given it stays (up to 4.63.249 only for 1 round)
  k.on('turnStart', () => { if (k.sim.hasDebuff(k.p)) k.self('mSa1', 'Receive', P(0), {stackless: true}); });
  k.on('debuffGained', e => { if (e.p === k.p) k.self('mSa2', 'Power', P(1), {max: P(2)}); });
};
M[245605] = (k, P) => { // Komori WB: Set +%; a touch without a debuff: 1 [Germaphobe] and touch power +60..120 % for 2 nc
  k.self('m1', 'Set', P(0));
  k.on('preAction', a => { if (me(k, a) && TOUCH[a.type] && !k.sim.hasDebuff(k.p)) { germ(k.sim, k.p, P(1), P(2), P(3)); k.sim.addPB(k.p, 'mKo2', P(4), {ref: null, dur: {nc: P(5)}, stackless: true}); } });
};
M[215703] = (k, P) => { // Aran WS: Power +%; a Power skill below 40 Stamina: spike power +60..120 % for 2 nc
  k.self('m1', 'Power', P(0));
  // 4.63.250: skill 215703121 triggers on BattleEnergy < 40 and SelfFormulaType 5 (any spike of his, also without a skill), CDType 6 /
  // CDValue 2 (2 net crossings); up to 4.63.249 only on a Power skill and without a cooldown
  let ready = -1e9;
  k.on('preAction', a => { if (me(k, a) && isSpike(a) && k.p.stamina < P(1) && k.sim.ncTotal >= ready) { ready = k.sim.ncTotal + 2; k.sim.addPB(k.p, 'mAr2', P(2), {filter: isSpike, ref: 'Power', dur: {nc: P(3)}, stackless: true}); } });
};
M[235704] = (k, P) => { // Sugawara WS: Set +%; his set skill: Strength for everyone by his missing Stamina; his serve skill: morale +20
  k.self('m1', 'Set', P(0));
  k.on('skillStart', a => {
    if (!me(k, a)) return;
    if (a.type === 'set') { const v = Math.min(P(3), Math.floor((k.p.maxStamina - k.p.stamina) / P(1)) * P(2)); for (const q of k.sim.court()) k.buff(q, 'mSu2', 'Strength', v, {dur: {nc: P(4)}, stackless: true, replace: true}); }
  });
  // 4.63.250: skill 235704131 triggers on SelfFormulaType 1 (every serve of his, no TouchBallSkillUnique as for the set part),
  // CDType 6 / CDValue 2; up to 4.63.249 only on a serve skill
  let ready = -1e9;
  k.on('preAction', a => { if (me(k, a) && a.type === 'serve' && k.sim.ncTotal >= ready) { ready = k.sim.ncTotal + 2; k.sim.addMorale(P(5)); } });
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
  k.on('receiveEnd', e => { if (e.quality !== 'BAD') k.self('hsS3q', 'Quick', P('S3', 2), {dur: {nc: P('S3', 3)}, stackless: true}); if (e.a.crit && !e.free) p.st.hsAw = true; });   // the crit part not with a free ball (50013151/161, 0 of 67), but with a lost receive too (45 of 98, after a PERFECT one 102 of 284)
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
  k.on(HFH.touchEvt(sim), a => {
    if (HFH.isPerfect(sim, a) && a.actor.side !== 'opp') tenseHit();
    if (k.has('R4') && HFH.isPerfect(sim, a)) k.self('tsaR4', 'Strength', P('R4', 1), {max: P('R4', 2) / P('R4', 1)});
  });
  if (k.has('R2')) {
    k.on('oppReceive', e => { if (!e.perfect && (p.onCourt || k.has('R4'))) tenseHit(); });
    let dbs = 0; const orig = sim.oppDebuff.bind(sim);
    sim.oppDebuff = (...a) => { orig(...a); dbs = Math.min(P('R2', 4) / P('R2', 3), dbs + 1); };
    k.aura({stat: 'Awareness', val: () => dbs * P('R2', 3), who: q => q === p}); k.aura({stat: 'Reflex', val: () => dbs * P('R2', 3), who: q => q === p});
  }
  const rp = k.sk('S2'); if (rp) rp.before = a => { if (tense) { a.bonus.push({ref: 'Receive', pct: P('S2', 2)}); if (rpUsed < P('S2', 3)) { rpUsed++; HFH.forcePerfect(sim, a); } } };
  k.on('preAction', a => { if (a.actor === p && isSpike(a) && HFH.isPerfect(sim, sim.pendingSet)) { a.bonus.push({ref: 'Power', pct: P('S3', 1)}); a.forceCrit = true; } });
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
  k.on(HFH.touchEvt(sim), a => {
    if (!p.onCourt) return;
    const perfect = HFH.isPerfect(sim, a);
    // rule perfectReal: a BAD touch gives no stack (game data 50051211 TouchBallEvaluate not 0)
    if (!sim.cc.perfectReal || a.quality !== 'BAD') addG(P('S1', 2) + (k.has('R2') && perfect ? P('R2', 1) : 0));
    if (perfect) { perfectThisRound++; k.self('yaS1a', 'Awareness', P('S1', 5), {max: P('S1', 6)}); }
    if (k.has('R2') && isSpike(a) && a.isSkill && perfect) p.st.yaNext = P('R2', 0);
    if (k.has('R4') && perfect) { sim.addPB(p, 'yaR4r', P('R4', 0), {filter: x => x.type === 'receive', ref: 'Receive', max: P('R4', 2) / P('R4', 0), dur: {turn: P('R4', 3)}}); sim.addPB(p, 'yaR4s', P('R4', 1), {filter: isSpike, ref: 'Power', max: P('R4', 2) / P('R4', 1), dur: {turn: P('R4', 3)}}); }
  });
  const ir = k.sk('S2'); if (ir) ir.before = a => { a.bonus.push({ref: 'Receive', pct: P('S2', 2) * grit()}); if (grit() >= P('S2', 3)) HFH.forcePerfect(sim, a); };
  k.on('preAction', a => {
    if (a.actor !== p) return;
    // 4.63.323: in Global the sure critical receive only comes when he receives an attack (buff 50053311, action 7), not a serve
    if ((isSpike(a) || (a.type === 'receive' && !(a.serveReceive && sim.cc.glYamS3 && !sim.debJp))) && nextCrit) { a.forceCrit = true; if (isSpike(a)) nextCrit = false; }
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
    k.on('receiveEnd', e => { if (e.a.actor === p && !e.free && e.quality !== 'BAD') sim.noNextSpikeCd = P('R4', 2); });   // 51015431 SelfFormulaIsCatch: not a free ball (0 of 6)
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
  // [Fired Up] ends with his next attack Ult or with the awakening (p.st.firedUp for the memory of Akaashi BB, rule m235202Fire)
  k.on('awaken', () => { fired = true; unstable = false; p.st.firedUp = true; });
  k.on('action', a => { if (a.actor === p && a.isUlt && isSpike(a)) p.st.firedUp = false; });
  k.on('awakenEnd', () => { p.st.firedUp = false; });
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
  // rule debuffSrv (4.63.321): in a match with the JP debuff marks the longer cooldown is a debuff on him (buff 56014122, type 5, up
  // to 20 stacks); what removes debuffs takes stacks of it and the cooldown gets shorter again. The Block bonus per use stays
  const cdJp = sim.debJp && sim.cc.debuffSrv && !!HFH.DEBUFF_JP.teS4d; let cdSt = 0;
  if (tb) { tb.before = a => { if (casts) a.bonus.push({ref: 'Block', pct: P('S4', 2) * casts}); }; tb.after = () => { casts++; sim.addCdMod(tb, P('S4', 3), 'teS4'); if (cdJp) { sim.addDebuff(p, 'teS4d', 'Basic', 0, {max: 20, add: 1}); cdSt = sim.stacks(p, 'teS4d'); } }; }
  if (tb && cdJp) k.on('debuffLost', e => {
    if (e.p !== p) return; const now = sim.stacks(p, 'teS4d');
    for (let i = now; i < cdSt; i++) { const j = tb.cdMods.findIndex(m => m.src === 'teS4'); if (j >= 0) tb.cdMods.splice(j, 1); }
    cdSt = now;
  });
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
  // 4.63.247: every kind of serve counts (56025431 BeforeSelectSkill, GetSelfFormulaType E 1)
  if (k.has('R4')) k.on('preAction', a => { if (a.actor === p && a.type === 'serve' && serves < P('R4', 3)) a.forceCrit = true; });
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
  // 4.63.246: HaveSkillTag(3) also holds for players with a quick attack skill (server skills.py QUICK_COUNTS_AS_RECEIVE, 78 casts
  // of 58011131 on 5702/5802/5601/1109 in captures, never on a player with neither)
  const hasRec = q => q.skills.some(s => s.type === 'receive' || (s.type === 'spike' && s.sub === 'quick'));
  let maint = 0, gained = 0, gainedTotal = 0, lastConsumed = 0, rescueRound = -1;
  const kmUntil = new Map(); let kmWasOn = false, kmSrvBlock = new Set();
  k.on('turnEnd', () => { kmWasOn = p.onCourt; kmSrvBlock = new Set(sim.players.filter(q => (kmUntil.get(q) || 0) > sim.ncTotal)); });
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
    if (sim.flow('kmServeOnce') && a.type === 'serve' && (!kmWasOn || kmSrvBlock.has(a.actor))) return; if (last.quality !== 'BAD') kmUntil.set(a.actor, sim.ncTotal + 2);   // carried only when the bonus is really given
    if (last.quality !== 'BAD') k.buff(a.actor, 'kmS1', 'Basic', P('S1', 1), {dur: {touch: 1}, replace: true});
    if (last.quality === 'PERFECT') k.buff(a.actor, 'kmS3', 'Basic', P('S3', 1), {dur: {touch: 1}, replace: true});
  });
  // 4.63.246: the [Maintain] stacks come with every non-BAD touch of ours (58011121 / 58013121 AfterCast), whoever plays next
  // (before: only when the next player had a receive skill, never for the last touch of a rally)
  k.on(HFH.touchEvt(sim), a => {
    if (!p.onCourt || !a.actor || !sim.players.includes(a.actor)) return;
    if (a.quality !== 'BAD') gain(P('S1', 2));
    if (a.quality === 'PERFECT') gain(P('S3', 2));
  });
  // rule korS3Cd: the S1 bonus (58011124) ends behind the checks of the rally end
  // rule kmS3Exh (4.63.336): with 0 stamina at the rally end the stacks are not turned into the Strength / Spirit of the next rally (58013141 / 58013131
  // need 1 stamina; captures 31.12.2026: 25 of 26 rallies without it)
  let leer = false;
  const reset = () => { if (p.onCourt) { lastConsumed = leer ? 0 : maint; maint = 0; } };
  k.on('turnEnd', () => { leer = !!sim.cc.kmS3Exh && p.stamina <= 0; if (!sim.cc.korS3Cd) reset(); });
  k.on('endDone', () => { if (sim.cc.korS3Cd) reset(); });
  k.on('receiveBad', e => { if (p.onCourt && rescueRound !== sim.rally && maint > 0) { rescueRound = sim.rally; lastConsumed += maint; maint = 0; e.rescue = true; } });
  k.on('turnStart', () => {
    if (!p.onCourt) return;
    if (lastConsumed > 0) for (const q of sim.players) if (sim.flow('kmS3Rec') ? q.skills.some(x => x.type === 'receive') : hasRec(q)) k.buff(q, 'kmS3b', ['Strength', 'Spirit'], Math.min(P('S3', 7), Math.floor(lastConsumed / P('S3', 5)) * P('S3', 6)), {dur: {turn: P('S3', 8)}, replace: true});
    lastConsumed = 0;
    if (k.has('R2')) {
      if (sim.points.us > sim.points.opp) gain(P('R2', 0));
      else if (sim.points.us < sim.points.opp) { gain(P('R2', 1)); for (const q of sim.players) k.buff(q, 'kmR2r', 'Receive', P('R2', 2), {dur: {turn: 1}, stackless: true}); }
    }
  });
  if (k.has('R2')) k.aura({stat: 'Spirit', val: () => Math.min(P('R2', 5), Math.floor(gainedTotal / P('R2', 3)) * P('R2', 4)), who: () => true, when: () => !sim.cc.kmR2Court || p.onCourt});   // rule kmR2Court (4.63.334): gone for the whole team once he leaves the court (5 of 5)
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
      if (a.type === 'set' && HFH.isPerfect(sim, a)) for (const q of sim.players) if (hasRec(q)) k.buff(q, 'kmR4', 'PowerQuick', P('R4', 0), {dur: {nc: P('R4', 1)}, stackless: true});
      if (a.actor === p && a.type === 'receive') sim.kmR4Next = true;
    });
    k.on('preAction', a => { if (a.type === 'receive' && sim.kmR4Next) { sim.kmR4Next = false; a.bonus.push({ref: 'Receive', pct: P('R4', 2)}); } });
  }
};

// ---------------------------------------------------------------- Lev Haiba (Term-End)
K[5802] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  let perfectRound = 0, aceTouches = 0;
  const setAce = q => { sim.leAce = q; aceTouches = P('S3', 1); q.st.leT = P('S3', 1); };
  // rule leAceNeedsLev (4.63.236, JP capture 22.11.2026, lev2211: Lev out after rally 4, the ace moves to the scorer at the end of rally 4,
  // at frame 1 of rally 5 buff 58021121 is taken from him and 58025221 is not set again, no ace buff in rallies 5-8): the ace bonuses of
  // S1, R2 and R4 need Lev on the court. The R4 stacks stop growing (the stacks already given stay: 58025222 has no end). The two
  // stronger touches of S3 are kept (58023161 was still used up by a former holder in rally 5).
  const live = () => sim.cc.leAceNeedsLev === false || p.onCourt; let r4pts = 0;
  k.on('turnEnd', () => { if (p.onCourt) r4pts = sim.points.us; });
  k.on('matchStart', () => setAce(p));
  k.on('turnStart', () => { perfectRound = 0; });
  k.on(HFH.touchEvt(sim), a => {
    if (HFH.isPerfect(sim, a)) { perfectRound++; if (p.onCourt) k.self('leS1', ['Block', 'Quick'], P('S1', 1), {max: P('S1', 2)}); }
  });
  // rule leAceEach: every point renews the 2 stronger touches of the player who made it, also of the one who already is the ace
  // (58023151: RoundEnd, Score, OwnLastTouchBallManIsSelf -> 58023161 twice, no other condition; captures 11/12 2026)
  k.on('score', e => { if (sim.cc.leAceEach && p.onCourt && e.scorer && e.scorer === sim.leAce) setAce(e.scorer); });
  k.on('score', e => { if (p.onCourt && e.scorer && e.scorer !== sim.leAce) setAce(e.scorer); });
  // 4.63.246: [Scoring Ace] gives +1000 Basic (game data buff 58021121 Args 10000000, JP capture match_4: delta 1000); the text says {3} = 500
  k.aura({stat: 'Basic', mode: 'flat', val: 1000, who: q => q === sim.leAce && q.onCourt && live()});
  // 4.63.246: R4 goes to every player on the court (58025411 gives 58025421 to target 100; JP capture match_4: cast by players
  // without the ace), not only to the ace holder
  k.on('preAction', a => {
    if (k.has('R4') && perfectRound && live() && a.actor && a.actor.onCourt && sim.players.includes(a.actor)) a.bonus.push({pct: Math.min(P('R4', 1), P('R4', 0) * perfectRound)});
    // rule leAceNc: each of the 2 touches starts a buff of 2 net crossings (58023131-33), so a further touch within them is stronger too, and a
    // former holder keeps the touches he has left. The crossing of a serve and of a block is already counted here, in the game it comes after
    if (sim.cc.leAceNc) {
      const q = a.actor; if (!q || !sim.players.includes(q)) return;
      if (q.st.leT > 0) { q.st.leT--; q.st.leTo = sim.ncTotal + (a.type === 'serve' && sim.cc.serveNcFirst || a.type === 'block' ? 1 : 2); }
      if (q.st.leTo > sim.ncTotal) a.bonus.push({pct: P('S3', 2)});
      return;
    }
    if (a.actor !== sim.leAce) return;
    if (aceTouches > 0) { aceTouches--; if (a.actor.st.leT > 0) a.actor.st.leT--; a.bonus.push({pct: P('S3', 2)}); }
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
    const setP = HFH.isPerfect(sim, sim.pendingSet);
    if (setP) a.bonus.push({ref: 'Quick', pct: P('S4', 2)});
    if (setP && sim.lastReceiveQ === 'PERFECT') { a.extra.ignoreBlock = true; a.bonus.push({ref: 'Quick', pct: P('S4', 3)}); }
  };
  if (k.has('R2')) {
    k.aura({stat: 'Basic', val: () => P('R2', 0) + (sim.leAce === p ? P('R2', 1) : 0), who: q => q === sim.leAce && (live() || !!sim.cc.leR2Stay)});   // rule leR2Stay
    // rule leR2Both: the ace of this rally who has used up his stronger touches recovers too, also when a new one takes over at its end
    let aceStart = null; k.on('turnStart', () => { aceStart = sim.leAce || null; });
    k.on('turnEnd', () => { if (!live()) return; for (const q of new Set(sim.cc.leR2Both ? [aceStart && !(aceStart.st.leT > 0) ? aceStart : null, sim.leAce] : [sim.leAce])) if (q) sim.heal(q, P('R2', 2), 'Lev TE'); });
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
  // 4.63.310 rule hjS1Nc: a spike turns the waiting bonus (59011121) into the same bonus for 2 net crossings (59011131)
  k.on('preAction', a => { if (sim.cc.hjS1Nc !== false && isSpike(a) && sim.stacks(a.actor, 'hjEQA')) { sim.removeBuff(a.actor, 'hjEQA'); k.buff(a.actor, 'hjEQA2', 'Quick', P('S1', 3), {dur: {nc: 2}, stackless: true}); } });
  k.on('preAction', a => {
    if (a.actor !== p || !isSpike(a)) return;
    // 4.63.310 rule hjR2Table: at his spike the stacks (59015221, up to 8) become one buff of at most {5} % for 2 net crossings (59015231)
    const tn = sim.cc.hjR2Table !== false ? sim.stacks(p, 'hjR2t') : 0;
    if (tn) { sim.removeBuff(p, 'hjR2t'); k.self('hjR2u', 'AtkTech', Math.min(P('R2', 5), tn * P('R2', 4)), {dur: {nc: 2}, replace: true}); }
    a.bonus.push({ref: 'Quick', pct: yearn * P('S3', 4) + Math.min(P('S3', 8), consumed * P('S3', 7))});
    if (k.has('R4') && yearn > 0) { k.self('hjR4a', 'Awareness', -(k.sim.cc.hjR4Tab ? 60 : P('R4', 1)) * yearn, {dur: k.sim.cc.hjR4Tab ? {nc: 2} : {touch: 1}, replace: true}); a.critStr = (a.critStr || 0) + Math.min(P('R4', 3), P('R4', 2) * yearn); }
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
  if (k.has('R2')) k.on('skill', a => { if (a.type === 'set' && p.onCourt) k.self('hjR2t', 'AtkTech', P('R2', 4), {max: sim.cc.hjR2Table !== false ? 8 : P('R2', 5) / P('R2', 4)}); });
  if (k.has('R4')) k.on('skill', a => { if (p.onCourt && a.actor !== p && isSpike(a)) yearn += P('R4', 0); });
  p.spikeSub = 'quick';
};

// ---------------------------------------------------------------- Tobio Kageyama (Jazz)
K[5902] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  const DOM = 'kjDom';
  const addDom = (q, n) => k.buff(q, DOM, 'Set', P('S3', 2), {mode: 'flat', max: 999, add: n});
  let consumed = 0, serveSkillBy = null;
  const clearDom = a => {
    const n = sim.stacks(a.actor, DOM); sim.removeBuff(a.actor, DOM);
    consumed += n; sim.kjSpikeCrit = true;
    for (const q of sim.court()) { k.buff(q, 'kjS3s', 'Set', Math.min(P('S3', 5), Math.floor(n / P('S3', 3)) * P('S3', 4)), {dur: {nc: P('S3', 8)}, replace: true}); k.buff(q, 'kjS3q', 'Quick', Math.min(P('S3', 7), Math.floor(n / P('S3', 3)) * P('S3', 6)), {dur: {nc: P('S3', 8)}, replace: true}); }
    return n;
  };
  const s4Strength = () => { const v = Math.min(P('S4', 4), Math.floor(consumed / P('S4', 2)) * P('S4', 3)); if (v > 0) for (const q of sim.players) k.buff(q, 'kjS4', 'Strength', v, {dur: {nc: P('S4', 5)}, replace: true}); };
  k.on('matchStart', () => { if (k.has('R2')) addDom(p, P('R2', 0)); });
  k.on('turnStart', () => { serveSkillBy = null; });
  k.on('preAction', a => {
    if (!p.onCourt) return;
    if (a.type === 'set' || (sim.cc.kjDump && a.type === 'dump')) a.bonus.push({ref: 'Set', pct: P('S1', 1)});   // rule kjDump: setter dumps too (captures: 7 of 7 of Koganegawa's)
    // at 0 stamina S3 does not go off (exhNow): no critical, and the stacks stay
    const s3Off = (sim.cc.exhNow || sim.cc.kjDomHalf) && sim.exhAus({from: {kind: 'kit', p}, src: 'S3'}, a.actor, true);
    if (a.type === 'set' && a.isSkill && !s3Off && sim.stacks(a.actor, DOM) > 0) { a.forceCrit = true; a.extra.kjClear = true; }
    // rule kjDomHalf: the stacks go before the set is calculated and count 1,000 Set each (59023141), with the +% for the court and S4 already for this set
    if (sim.cc.kjDomHalf && a.extra.kjClear) { const n = clearDom(a); k.buff(a.actor, 'kjS3v', 'Set', Math.min(20000, 1000 * n), {mode: 'flat', dur: {nc: P('S3', 8)}, replace: true}); }
    if (sim.cc.kjDomHalf && k.sk('S4') && a.skill === k.sk('S4')) s4Strength();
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
      // 4.63.246: the setter uses up only his own stacks (59023131 AddBuffBySelfBuffValue, 59023132 removes his), the bonus goes to the
      // court (target 100); [Domination] stacks only for the court players (59023121 target 100)
      if (!sim.cc.kjDomHalf) clearDom(a);
    }
    for (const q of sim.court()) if (q !== a.actor) addDom(q, P('S3', 1));
  });
  k.on('score', () => {
    if (!p.onCourt || !serveSkillBy) return;
    if (serveSkillBy.skill) sim.resetCd(serveSkillBy.skill);
    for (const q of sim.court()) k.buff(q, 'kjS1', 'Strength', P('S1', 2), {dur: {turn: P('S1', 3) + 1}, stackless: true});
  });
  const ss = k.sk('S2');
  // 4.63.297 (rule kjS2Table, the user 12.12.2026: per game version as in the tables): the +60/80/100 % of SHARP SERVE are buff
  // 59022111-13 (Type 6 action power, on him, 2 net crossings). JP: ModifyTarget 5 = Serve, so the serve has 160/180/200 % as the text.
  // Global (tables 02.12.2026 and CDN 166317): ModifyTarget 4 = Receive, so the serve stays at 100 % and his Receive gets the bonus.
  const kjGl = !sim.jp && sim.cc.kjS2Table !== false;
  if (ss) {
    ss.before = a => { a.forceCrit = true; if (kjGl) a.pct = 100; };
    ss.after = () => {
      for (const q of sim.players) sim.addPB(q, 'kjS2', P('S2', 2), {filter: isQuick, ref: 'Quick', dur: {turn: P('S2', 3)}, stackless: true});
      if (kjGl) sim.addPB(p, 'kjS2r', P('S2', 1) - 100, {filter: a => a.type === 'receive' && a.actor === p, ref: 'Receive', dur: {nc: 2}, stackless: true});
    };
  }
  const os = k.sk('S4');
  if (os) os.after = () => { if (!sim.cc.kjDomHalf) s4Strength(); };
};

// ---------------------------------------------------------------- Yu Nishinoya (Jazz)
K[5903] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('njS1', 'Receive', P('S1', 1)); k.self('njS1s', 'Set', P('S1', 2));
  const SF = 'njSF';
  let focus = 0, setPlayers = 0;
  const sf = () => sim.stacks(p, SF);
  k.on('oppTouch', () => { focus += P('S1', 6); });
  k.on('action', a => { if (a.actor === p && a.type === 'receive') { const max = sim.cc.njS1Max !== false ? 3 : 999;   /* rule njS1Max: 59031121 OverlayLimit 3 */ k.self(SF, 'Receive', P('S1', 4), {mode: 'flat', max, add: P('S1', 3)}); sim.addPB(p, SF + 'pb', P('S1', 5), {filter: x => x.type === 'receive', ref: 'Receive', max, add: P('S1', 3)}); } });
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
    k.skill({slot: 'R2', name: 'Save (R2)', type: 'save', pct: () => P('R2', 2), cd: P('R2', 4), before: a => HFH.forcePerfect(sim, a), after: () => sim.addMorale(P('R2', 3))});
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
  // 4.63.247: every set of his, 15 % (11091121); before only the S1 skill with {2} = 18 %
  k.on('action', a => { if (a.actor === p && a.type === 'set' && a.extra.target) k.buff(a.extra.target, 'kgS1', 'Quick', 15 / 100 * p.stat('Set'), {mode: 'flat', dur: {nc: P('S1', 3)}, replace: true}); });
  const ps = k.sk('S2'); if (ps) ps.after = a => { if (a.crit) for (const q of sim.players) k.buff(q, 'kgS2', 'AtkTech', P('S2', 2), {dur: {nc: P('S2', 3)}, stackless: true}); };
  // rule kgS4OppBlockCd (4.63.320): [DUMP AND DOMINATE] raises the running cooldowns of the Block skills of the opponent's front row
  // by {2} net crossings; a ready Block skill stays ready (buff 11094121; captures 19 of 19 and 10 of 10; Peak only, the CC opponent
  // has no skills)
  const dd = k.sk('S4'); if (dd) dd.after = () => { if (sim.cc.kgS4OppBlockCd) sim.oppCdUp('block', P('S4', 2), q => q.front, true); };
  k.self('kgS3', 'AtkTech', P('S3', 1));
  let cs = 0; const addCS = n => { cs = Math.min(P('S3', 3), cs + n); };
  p.st.addCS = addCS;   // for bonds that give [Competitive Spirit]
  p.st.useCS = n => { if (cs < n) return false; cs -= n; return true; }; // bond The Freak Quick (Sakura) consumes stacks
  // 4.63.284: game data 11093131 (opponent's critical serve / dump / spike) has no ComeOnPlayer, Global and JP alike: the stacks
  // also come while he sits on the bench (rule kgS3Bench; spending them still needs him on the court, 11093121/41)
  k.on('oppSpike', e => { if ((p.onCourt || sim.cc.kgS3Bench !== false) && e.crit) addCS(P('S3', 2)); });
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
  // [Attack Tempo] is ONE counter of the team in the game (buff 121, one Awareness aura): this S1, his memory and the bond with Iwaizumi add to
  // it, his S3 takes from it (captures: the bonus of the memory comes at 6 stacks, S3 takes 6 of them, the bond gives its 2 to the same
  // counter 11 of 11 times). With the second half of his memory (rule m231201Tempo) all of them use sim.attackTempo and this aura
  // counts it for everybody (sim.tempoOne). Without that memory his stacks stay his own as before
  let own = 0, r2 = 0;
  const one = sim.tempoOne = !!sim.cc.m231201Tempo && sim.players.some(q => q.cfg.memory && q.cfg.memory.id === 231201);
  const tempo = () => one ? Math.min(P('S1', 4), sim.attackTempo || 0) : own, setTempo = n => { if (one) sim.attackTempo = n; else own = n; };
  k.aura({stat: 'Awareness', val: () => tempo() * P('S1', 3), who: () => true});
  // Attack Tempo only comes and goes while he is on the court (up to 4.36.2 also from the bench)
  k.on('action', a => { if (p.onCourt && (isSpike(a) || sim.cc.oiS1All) && a.crit) setTempo(Math.min(P('S1', 4), tempo() + P('S1', 2))); });
  k.aura({stat: 'Strength', val: P('S2', 2), who: q => q.specialty.includes('power'), when: () => p.onCourt});
  k.aura({stat: 'Awareness', val: P('S3', 1), who: () => true, when: () => p.onCourt || p.everOnCourt});   // 4.63.247: a set buff (12013113) that stays after he is subbed out
  k.on('preAction', a => { if (p.onCourt && isPower(a) && a.isSkill && tempo() >= P('S3', 2)) { setTempo(tempo() - P('S3', 2)); sim.tempoUsed = true; a.forceCrit = true; if (k.has('R2')) r2 = Math.min(P('R2', 2), r2 + 1); } });   // 4.63.246: one stack per consumption (12015211, Limit 5); before +6 at once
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
    // 4.63.247: the stack first, then the power buff (13012131 before 13012121): 1/2/3/3 instead of 0/1/2/3
    aq.before = a => { charge = Math.min(P('S2', 4), charge + P('S2', 2)); a.bonus.push({ref: 'Quick', pct: P('S2', 3) * charge}); };
  }
  k.self('kuS3', 'Block', P('S3', 1));
  k.on('preAction', a => { if (a.actor === p && a.type === 'block' && k.has('R4')) a.bonus.push({ref: 'Block', pct: P('R4', 0)}); });
  // S3: [Enrage] when his block is PERFECT = sends the ball back (13013121 OwnFormulaResult 6 = 3; captures: a critical block that was only touched gave
  // none, a block without a critical hit that went back gave it), with R4 at every block of his. 4.63.246: it lasts 8 net crossings (buff 1111); before 2
  k.on(HFH.touchEvt(sim), a => { if (a.actor === p && a.type === 'block' && (HFH.isPerfect(sim, a) || k.has('R4'))) sim.oppDebuff('front', 'kuEnrage', 8); });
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
  if (ua) { if (k.has('R2')) ua.baseCd = ua.baseCd - 1;   /* 4.63.246: 16015211 lowers the base cooldown by 1 (Args -10000), the text says to {0} = 4 */ ua.after = a => { if (a.crit) sim.reduceCd(ua, P('S4', 2)); }; }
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
  k.on('awaken', () => { if (!p.onCourt) return; sim.awakenPctOverride = P('S1', 3); sim.awakening = P('S1', 4) + (sim.cc.boShortBonus ? sim.awakenMore() : 0); fired = true; down = false; p.st.firedUp = true; });
  k.on('awakenEnd', () => { sim.awakenPctOverride = null; p.st.firedUp = false; if (fired) { fired = false; down = true; } });
  k.on('turnEnd', () => { down = false; });
  k.aura({stat: 'Power', val: () => (fired ? P('S3', 1) : 0), who: q => q === p});
  k.aura({stat: 'Strength', val: () => (fired ? P('S3', 2) : 0), who: q => q === p});
  for (const s of p.skills) if (s.type === 'spike') s.cond = () => !down;
  const tba = k.sk('S4');
  // 4.63.203: one buff for 2 net crossings (buff 17044116-120: OverlayType 3, OverlayLimit 1, Time 6 / 2); up to 4.63.202 it
  // stacked up to 5 times for the whole match
  // 4.63.246: the Strength comes with every use and counts for this spike (17044111 gives 17044116..120 before SkillBehaviour);
  // only the morale +{3} needs the critical (CritSkillEffect). Before: Strength only after a critical Ult
  if (tba) { tba.before = () => k.self('boS4', 'Strength', P('S4', 2), {dur: {nc: 2}, stackless: true}); tba.after = a => { if (a.crit) sim.addMorale(P('S4', 3)); }; }
  if (k.has('R2')) k.aura({stat: 'Basic', val: () => (down && p.onCourt ? P('R2', 0) : 0), who: q => q !== p});
  if (k.has('R4')) { k.self('boR4', 'Power', P('R4', 0)); k.on('spikeResult', e => { if (e.a.actor === p && tba) sim.resetCd(tba); }); }
  k.note('Annahme: Der Strength-Bonus der Ult stapelt bis zu 5-mal.');
};

// ---------------------------------------------------------------- Takeru Nakashima (UR)
K[2301] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  const AG = 'naAg'; const ag = () => sim.stacks(p, AG + ':Power');
  const addAg = n => { if (k.has('R4')) n += P('R4', 0); k.self(AG, ['Power', 'Receive'], P('S1', 2), {max: P('S1', 3), add: n}); };
  k.on(HFH.touchEvt(sim), a => { if (p.onCourt && HFH.isPerfect(sim, a)) addAg(P('S1', 1)); });
  if (k.has('R2')) k.aura({stat: 'Strength', val: () => P('R2', 0) * ag(), who: q => q === p});
  const hr = k.sk('S2');
  if (hr) hr.before = a => { a.bonus.push({ref: 'Receive', pct: P('S2', 2) * ag()}); if (sim.lastReceiveQ === 'PERFECT') HFH.forcePerfect(sim, a); };
  k.on('preAction', a => {
    if (a.actor !== p) return;
    const n = ag();
    if ((a.type === 'receive' || isSpike(a)) && n > P('S3', 1)) a.forceCrit = true;
    if (isSpike(a) && n > P('S3', 3)) { a.extra.ignoreBlock = true; a.bonus.push({ref: 'Power', pct: P('S3', 4)}); }
    if (k.has('R4') && isSpike(a) && HFH.isPerfect(sim, sim.pendingSet)) a.critStr = (a.critStr || 0) + P('R4', 1);
  });
  const vam = k.sk('S4');
  if (vam) {
    vam.before = a => { const n = ag(); a.extra.naN = n; a.bonus.push({ref: 'Power', pct: P('S4', 3) * Math.floor(n / P('S4', 2))}); };
    vam.after = a => { sim.removeBuff(p, AG); if (a.extra.naN > P('S4', 4)) sim.reduceCd(vam, P('S4', 5)); };
  }
  // 4.63.247: R2 after every spike of his, at most every 2 net crossings (23015231/41)
  if (k.has('R2')) { let naR2 = -99; k.on('action', a => { if (a.actor === p && isSpike(a) && sim.ncTotal - naR2 >= 2) { naR2 = sim.ncTotal; addAg(P('R2', 2)); } });
  }
  k.note('Gegner-Specialty Block wird nicht simuliert.');
};

// ---------------------------------------------------------------- Kiyoomi Sakusa (UR)
K[2510] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('saS1', 'Power', P('S1', 1)); k.self('saS1r', 'Receive', P('S1', 2));
  let pf = 0, consumed = 0, bt = 0, scoredRound = false;
  // 4.63.310 rule saS1Nc: the spike only leaves a mark (25101141), his next receive gets the bonus for 1 net crossing (25101142)
  k.on('freeRecv', a => { if (a.actor === p) k.self('saS1p', 'Power', P('S1', 3), {max: P('S1', 4)}); });   // rule freeForm8 (14 of 14); the Receive below stays: 25101142 asks for a real receive, it has no row for free balls (form 8)
  let saMark = false; k.on('preAction', a => { if (saMark && a.actor === p && a.type === 'receive') { saMark = false; k.self('saS1q', 'Receive', P('S1', 5), {dur: {nc: 1}, stackless: true}); } });
  const cap = k.has('R2') ? Math.max(P('S3', 4), P('R2', 3)) : P('S3', 4);
  const addPf = n => { pf = Math.min(cap, pf + n); };
  let saR2 = false; k.on('turnStart', () => { if (k.has('R2') && !saR2 && p.onCourt) { saR2 = true; addPf(P('R2', 0)); } });   // 4.63.247: 25105211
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
      if (a.type === 'receive') { k.self('saS1p', 'Power', P('S1', 3), {max: P('S1', 4)}); if (sim.cc.saS1Nc === false) sim.removeBuff(p, 'saS1q'); }
      if (isSpike(a)) { sim.removeBuff(p, 'saS1p'); if (sim.cc.saS1Nc !== false) saMark = true; else k.self('saS1q', 'Receive', P('S1', 5), {stackless: true}); bt = 0; }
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
    const consume = (a.actor !== p && !a.isSkill) || a.actor === p;   // 4.63.247: every receive of his (25133131)
    if (consume && k.has('R2') && rtn >= P('R2', 0) && rtn >= P('S3', 2) && !a.isUlt) a.bonus.push({ref: 'Receive', pct: rtn * P('R2', 1)});   // only when it uses stacks (25135221/22)
    if (consume && rtn >= P('S3', 2)) { rtn -= P('S3', 2); a.bonus.push({ref: 'Receive', pct: P('S3', 3)}); nextSpike('koS3n', 'PowerQuick', P('S3', 4), 0); a.extra.koUsed = true; }
    if (k.has('R4')) k.buff(a.actor, 'koR4', 'Strength', Math.min(P('R4', 2), P('R4', 1) / 100 * a.actor.sec('Reflex')), {dur: {nc: P('R4', 3)}, replace: true});
  });
  // rule freeForm8 (4.63.334): a received free ball uses [Receive the Next] up as well (70 of 70)
  k.on('freeRecv', () => { if (p.onCourt && rtn >= P('S3', 2)) { rtn -= P('S3', 2); nextSpike('koS3n', 'PowerQuick', P('S3', 4), 0); } });
  // rule koR4Free: R4 also comes on a received free ball (25135414, GetSelfFormulaType 8), for the players who were on the court with him
  // when the rally began (they carry the part 25135414): 19 of 19 with the part, 0 of 267 without it
  let r4Court = [];
  k.on('turnStart', () => { r4Court = p.onCourt ? sim.court().slice() : []; });
  k.on('freeRecv', a => { if (sim.cc.koR4Free && k.has('R4') && r4Court.includes(a.actor)) k.buff(a.actor, 'koR4', 'Strength', Math.min(P('R4', 2), P('R4', 1) / 100 * a.actor.sec('Reflex')), {dur: {nc: P('R4', 3)}, replace: true}); });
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
    else if (a.type === 'receive') k.self('kuS3r', 'Reflex', P('S3', 7), {dur: {nc: sim.cc.hoS3Nc !== false ? 1 : P('S3', 8)}, replace: true});   // rule hoS3Nc: 26053141-43 last 1 net crossing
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
  // 4.63.284: game data 26055212 lends the counting parts (26055213/14) to the court players every round without ComeOnPlayer,
  // Global and JP alike: Hoshiumi also gains the stacks while he sits on the bench (rule kuR2Bench)
  if (k.has('R2')) k.on('action', a => { if ((p.onCourt || sim.cc.kuR2Bench !== false) && (a.type === 'serve' || a.type === 'block')) k.self('kuR2s', ['Strength', 'Spirit'], P('R2', 1), {max: P('R2', 2)}); });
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
  let ib = 0; sim.immovable = () => ib;   // for his own memory (rule m222606Wall)
  k.on('nc', () => { if (p.onCourt) ib += P('S3', 1); });
  k.on('blockStart', ctx => {
    if (!p.onCourt) return;
    if (ib >= 1) for (const b of ctx.blockers) sim.addPB(b, 'hgS3b', P('S3', 3), {filter: x => x.type === 'block', ref: 'Block', dur: {nc: P('S3', 4)}, stackless: true});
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
  // rule auR4From (4.63.333): the extra Set per stack hangs on S3 as a BeforeSkill, the game gives it at every resonance step (one capture)
  const r4Set = k.has('R4') || (p.R || 0) >= (+sim.cc.auR4From || 4);
  k.aura({stat: 'Set', val: () => pr * (P('S3', 3) + (r4Set ? P('R4', 0) : 0)), who: q => q === p});
  k.on('action', a => {
    if (!a.crit && p.onCourt && sim.players.includes(a.actor) && !(a.actor === p && a.type === 'set')) addPr(P('S3', 2));   // 4.63.247: his own touches too
    if (a.actor !== p) return;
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
    // 4.63.247: every serve of his switches between float and power (27074211/31), not only the Ultimate
    k.on('action', a => { if (a.actor === p && a.type === 'serve') jp = !jp; });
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
  // rule omS1Enter: S1 reads his Awareness when his first round on the court starts (27111122 = 124.26 and 123.26 at his entry in rally 7
  // and 6): his own value plus the running [Attack Tempo] and [Leading] of Oikawa (SF); only his own value is taken away (27111131)
  let s1Own = 0, s1Off = false;
  const s1 = more => { s1Off = true; if (s1Own > 0) { k.self('omS1a', 'Awareness', -s1Own); k.self('omS1t', 'AtkTech', (s1Own + more) / P('S1', 3) * P('S1', 4)); } };
  k.on('matchStart', () => { s1Own = p.sec('Awareness') - P('S1', 2); if (!sim.cc.omS1Enter || p.onCourt) s1(0); });
  k.on('turnStart', () => { if (sim.cc.omS1Enter && !s1Off && p.onCourt) s1(sim.oiAware ? sim.oiAware() : 0); });
  k.on('subIn', e => { if (sim.cc.omS1Enter && !s1Off && e.p === p && e.pinch) s1(sim.oiAware ? sim.oiAware() : 0); });   // a substitute for the serve comes after turnStart
  const sup = () => hasOppDebuff(sim, 'omSup');
  const ss = k.sk('S2'); if (ss) ss.before = () => { if (sup()) k.self('omS2', 'AtkTech', P('S2', 2), {dur: {nc: P('S2', 3)}, stackless: true}); };
  const fq = k.sk('S4'); if (fq) fq.before = () => { k.self('omS4', 'Quick', P('S4', 2) / 100 * p.sec('AtkTech'), {dur: {nc: P('S4', 3)}, replace: true}); };
  // rule omR2Late: the game adds R2 (27115212) one frame after the power of the spike is worked out, so it is never in it (5 of 5 spikes)
  if (k.has('R2') && !sim.cc.omR2Late) k.on('preAction', a => { if (a.actor === p && isSpike(a) && sup()) a.bonus.push({ref: 'Quick', pct: P('R2', 0)}); });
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
const refund = (sim, q, n) => { const g = Math.min(n, q.maxStamina - q.stamina, (q.drained || 0) - (q.drained0 || 0)); if (g > 0) { q.stamina += g; q.drained -= g; if (q.onCourt) sim.drainTotal = Math.max(0, (sim.drainTotal || 0) - g); } };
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
  k.on('action', a => { if (a.extra.dsCut) refund(sim, a.actor, (sim.touchTotal(a.type, a.skill) + (a.skill.stamina || 0)) * P('R4', 1) / 100); });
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
  const pd = k.sk('S1'); if (pd && k.has('R2')) pd.after = () => refund(sim, p, sim.touchTotal(pd.type || 'receive', pd) + (pd.stamina || 0) - P('R2', 0));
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
  k.on('preAction', a => { const s = a.extra.set && a.extra.set.actor; if (a.actor === p && isQuick(a) && s && typed(s, 'quick')) a.bonus.push({ref: 'Quick', pct: P('S2', 1)}); });   // 4.63.247: +{1} % of his own Quick ATK (11102113)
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
  // 4.63.247: critical damage of quick attacks only (11111113 fastAtkCritDmg), not general Strength
  k.on('preAction', a => { if (p.onCourt && a.actor && a.actor.onCourt && typed(a.actor, 'quick') && isQuick(a)) a.critStr = (a.critStr || 0) + P('S1', 1); });
  const tq = k.sk('S2'); if (tq) tq.after = () => { sim.tkTQ = P('S2', 2); };
  k.on('skillStart', a => { if (sim.tkTQ && isSpike(a) && a.actor !== p) { k.buff(a.actor, 't1111s2', 'Awareness', sim.tkTQ, {dur: {touch: 1}, stackless: true}); sim.tkTQ = 0; } });
  k.on('preAction', a => { if (p.onCourt && a.type === 'block' && a.actor.front) a.bonus.push({ref: 'Block', pct: P('S3', 1)}); });
  // S4/R4: Enrage lowers opponent stats, which do not affect our score: recorded as debuffs on their front row
  const kr = k.sk('S4'); if (kr) kr.after = () => { sim.oppDebuff('front', 't1111s4', MARK); if (k.has('R4')) sim.oppDebuff('front', 't1111r4', MARK); };
  if (k.has('R2')) k.on('action', a => { if (a.actor === p && a.type === 'block') for (const q of sim.backRow()) k.buff(q, 't1111r2', 'Receive', P('R2', 0), {max: P('R2', 1)}); });   // 4.63.247: back row (11115211)
  p.spikeSub = 'quick';
};

// ---------------------------------------------------------------- Tobio Kageyama (Practice, SSR)
K[1139] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  const so = k.sk('S2'); if (so) so.after = () => { for (const q of sim.court()) k.buff(q, 'k1139s2', 'Strength', P('S2', 2), {dur: {nc: 2}, stackless: true}); };   // 4.63.247: 11392123
  const gl = sim.cc.glKagS3 && !sim.debJp;   // 4.63.323: Global gives the Awareness to him alone (11393111, target 1)
  k.aura({stat: 'Awareness', val: P('S3', 1), who: q => gl ? q === p : q.onCourt, when: () => p.onCourt});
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
  k.on('turnStart', () => { if (p.onCourt && behind(sim)) for (const q of sim.players) k.buff(q, 'o1231s2', 'Basic', P('S2', 1), {dur: {nc: sim.cc.oiS2Nc !== false ? 9 : P('S2', 2)}, stackless: true}); });   // rule oiS2Nc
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
  // (of a free ball too, rule perfectReal: game table 13033121, targets 2, 7 and 8)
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
  k.on(HFH.touchEvt(sim), a => { if (a.actor === p && a.type === 'set' && HFH.isPerfect(sim, a)) addKia(P('S1', 2)); });
  k.on('receiveEnd', e => { if (p.onCourt && e.quality === 'PERFECT') addKia(P('S1', 2)); });
  // S3: a Save never fails in the simulation, so only failed receives are converted
  k.on('receiveBad', e => { if (p.onCourt && !e.rescue && kia >= P('S3', 5)) { kia -= P('S3', 5); e.rescue = true; } });
  const dd = k.sk('S4'); if (dd) { dd.before = a => { a.extra.ignoreBlock = true; }; if (k.has('R2')) dd.after = () => addKia(P('R2', 0)); }
  if (k.has('R4')) { let r4 = false; k.on('turnStart', () => { if (!r4 && p.onCourt) { r4 = true; addKia(P('R4', 0)); } }); }   // 4.63.247: 13055411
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
  const ts = k.sk('S4'); if (ts && k.has('R4')) ts.before = a => { if (HFH.isPerfect(sim, a.extra.set)) a.bonus.push({ref: 'Quick', pct: P('R4', 0)}); };
  p.spikeSub = 'quick';
};

// ---------------------------------------------------------------- Tetsuro Kuroo (Practice, SSR)
K[1331] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // 4.63.247: critical damage of quick attacks only (13311113 fastAtkCritDmg), not general Strength
  k.on('preAction', a => { if (p.onCourt && a.actor && a.actor.onCourt && typed(a.actor, 'quick') && isQuick(a)) a.critStr = (a.critStr || 0) + P('S1', 1); });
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
  // 4.63.285: the game data (Global and JP alike) swaps S1 and S2: slot 1 holds the Jump Serve (15061111/12), slot 2 the Block
  // power part (15062111). The texts stay where they are, so with rule fuSlotSwap the serve takes S2's numbers at S1's level and
  // the block bonus S1's numbers at S2's level (both at level 3 nothing changes)
  const swap = sim.cc.fuSlotSwap !== false;
  const lvOf = slot => { const v = p.skillLv[slot]; return v == null ? 3 : Math.max(1, +v || 1); };
  const at = (txt, lvSlot) => (p.ch.skills[txt] && p.has(lvSlot)) ? HFH.pval(p.ch.skills[txt].params[1], lvOf(lvSlot)) : 0;
  const blockPct = () => swap ? at('S1', 'S2') : P('S1', 1);
  const sv = k.sk('S2'); if (sv && swap) sv.pct = () => at('S2', 'S1');
  k.on('preAction', a => {
    if (!p.onCourt || a.type !== 'block') return;
    const n = sim.court().filter(q => typed(q, 'block')).length;
    a.bonus.push({ref: 'Block', pct: blockPct() + Math.floor(n / P('S3', 1)) * P('S3', 2)});
  });
  const ui = k.sk('S4'); if (ui) ui.before = a => { if (sim.oppHasDebuff('front')) a.bonus.push({ref: 'Block', pct: P('S4', 2)}); };
  // R2, rule fuR2Serve (4.63.315): the Serve +10 % (buff 15065211) is no lasting bonus. It comes with the serve of his Jump Serve skill
  // and lasts 2 net crossings without stacking (game table: Time 6, TimeValue 2; 4 checked Global matches). Off: lasting, up to 4.63.314
  if (k.has('R2')) {
    if (sim.cc.fuR2Serve === false) k.self('f1506r2', 'Serve', P('R2', 0));
    else if (sv) { const b0 = sv.before; sv.before = a => { k.buff(p, 'f1506r2', 'Serve', P('R2', 0), {dur: {nc: 2}, stackless: true, src: 'R2'}); if (b0) b0(a, sim); }; }
  }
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
  k.on('preAction', a => { if (a.actor === p && a.type === 'receive' && a.opp && a.opp.crit) a.bonus.push({ref: 'Receive', pct: P('S1', 1)}); });
  k.self('ohiraS3a', 'Awareness', P('S3', 1)); k.self('ohiraS3r', 'Reflex', P('S3', 2));
  let setBoost = false;
  k.on('action', a => {
    if (a.actor !== p || !a.crit || !(a.type === 'receive' || isSpike(a))) return;
    if (k.has('R2')) setBoost = true;
    if (k.has('R4')) for (const q of sim.players) for (const s of q.skills) if (s.isUlt()) sim.reduceCd(s, P('R4', 0));
  });
  // R2: the next Set of our side (whoever sets) gets Awareness and Strength
  if (k.has('R2')) k.on('preAction', a => { if (a.type === 'set' && setBoost && a.actor.role === 'S') { setBoost = false; k.buff(a.actor, 'ohiraR2a', 'Awareness', P('R2', 0), {dur: {touch: 1}, replace: true}); k.buff(a.actor, 'ohiraR2s', 'Strength', P('R2', 1), {dur: {touch: 1}, replace: true}); } });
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
  // 4.63.247: R4 gives nothing - the node 160504 has no skill; its parts 16055411/21 sit at Shirabu (SSR)'s node 161004 (JP and Global):
  // so in the game data, probably a data error of the game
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
  k.on('turnEnd', () => { k.self(SH, 'Power', P('S3', 2), {max: P('S3', 3), add: P('S3', 1)}); });   // 4.63.247: on the bench too (16083121/31)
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
  // 4.63.247: his R4 node 161004 also adds Tendo (UR)'s R4 parts 16055411/21 (Block +10 %, Reflex +10 % blocking a spiker with a debuff):
  // so in the game data, probably a data error of the game
  if (k.has('R4')) { k.self('tendoR4', 'Block', 10); k.on('preAction', a => { if (a.actor === p && a.type === 'block' && sim.oppHasDebuff('front')) k.self('tendoR4r', 'Reflex', 10, {dur: {touch: 1}, replace: true}); }); }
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
  // (17051118 SelfCatchResult: after a free ball the receiver keeps his debuffs, the rest comes: 17051151)
  const clarity = (q, free) => { if (!p.onCourt || q === p) return; if (!free) sim.removeDebuff(q, null); k.self('akaS1', 'Awareness', P('S1', 1), {stackless: true}); sim.addMorale(P('S1', 2)); };
  k.on('receiveEnd', e => { if (e.quality === 'PERFECT') clarity(e.a.actor, e.free); });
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
  k.self('akaS3', 'Set', 10);   // 4.63.247: 10 % at every level (17053111-13), the text says {1}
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
  // 4.63.247: the whole court for 1 net crossing (17075211 / 17075221 target 100)
  if (k.has('R2')) k.on('receiveEnd', e => { if (e.a.actor === p && e.quality !== 'BAD') { nextSet = false; for (const q of sim.court()) { k.buff(q, 'konoR2s', 'Set', P('R2', 0), {dur: {nc: 1}, replace: true}); k.buff(q, 'konoR2a', 'Awareness', P('R2', 1), {dur: {nc: 1}, replace: true}); } } });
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
  // 4.63.247: no table part for the permanent Power ATK of the text (2201101-03), so none here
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
  k.on('spikeResult', e => { if (su && e.a.skill === su && e.scored) for (const q of sim.players) sim.addPB(q, 'teruS4', P('S4', 2), {filter: x => x.type === 'receive', ref: 'Receive', dur: {nc: P('S4', 3)}, stackless: true}); });   // 4.63.247: receive power (Type 6)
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
  // rule freeForm8 (4.63.334): received free balls count too (310 of 310)
  const kitaRec = a => {
    if (a.type !== 'receive' || a.crit || !(a.actor === p || k.has('R2'))) return;
    // rule kiFreeCrit: a free ball can be received critically too and then gives no stack (0 of 35, without crit 82 of 82); Kita himself never crits (0 of 4)
    if (sim.cc.kiFreeCrit && a.free && a.actor !== p && (a.freeCrit == null ? (a.freeCrit = sim.freeCrit(a.actor)) : a.freeCrit)) return;
    k.self(RA, 'Receive', P('S3', 3), {max: P('S3', 4), add: P('S3', 2)});
    if (sim.stacks(p, RA) < P('S3', 5)) return;
    useStacks(sim, p, RA, P('S3', 6));
    for (const q of sim.frontRow()) k.buff(q, 'kitaS3t', 'AtkTech', P('S3', 7), {dur: {nc: P('S3', 8)}, stackless: true});
  };
  k.on('action', kitaRec); k.on('freeRecv', kitaRec);
  if (k.has('R4')) {
    // "without conceding a point" = his receive is not BAD
    k.on('receiveEnd', e => { if (e.a.actor === p && e.quality !== 'BAD') sim.addMorale(P('R4', 0)); });
    k.on(sim.cc.paHealFirst ? 'midDrain' : 'ult', a => { if ((a.isUlt || !sim.cc.paHealFirst) && p.onCourt && a.actor && !(sim.cc.kiR4Bond && a.skill && a.skill.slot === 'BOND')) sim.heal(a.actor, P('R4', 1), 'Kita R4'); });   // 4.63.247: Kita too (27015413)
  }
};

// ---------------------------------------------------------------- Aran Ojiro (SSR)
K[2704] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  const SW = 'aranSW';
  const gain = n => { if (n > 0) k.self(SW, 'AtkTech', P('S1', 3), {max: 999, add: n}); };
  // S1: count the stamina he loses (touches, skill costs, S3)
  // rule arS1Cost: the cost of his own touch is paid in the frame of the announcement, so its stacks count for the power of that very touch.
  // pre = what was counted ahead and comes off the real costs later
  let used = 0, pre = 0; const drain0 = sim.drain.bind(sim);
  sim.drain = (q, n) => { const b = q.stamina; drain0(q, n); if (q !== p) return; let l = b - q.stamina; const v = Math.min(pre, l); pre -= v; l -= v; used += l; const st = Math.floor(used / P('S1', 1)); if (st > 0) { used -= st * P('S1', 1); gain(st * P('S1', 2)); } };
  k.on('turnEnd', () => { const n = sim.stacks(p, SW); if (!n) return; sim.removeBuff(p, SW); sim.heal(p, Math.floor(n / P('S1', 4)) * P('S1', 5), 'Aran S1'); });
  // S2: opponent receivers' Receive down (no score effect)
  const ps = k.sk('S2'); if (ps) ps.after = () => sim.oppDebuff('back', 'aranS2', P('S2', 3));
  k.self('aranS3p', 'Power', P('S3', 1)); k.self('aranS3s', 'Serve', P('S3', 2));
  // S3: "consumes {3}% Stamina" read as that share of his current stamina, paid when the spike starts
  k.on('preAction', a => { if (a.actor === p && isPower(a)) { sim.drain(p, p.stamina * P('S3', 3) / 100); a.bonus.push({ref: 'Power', pct: P('S3', 4)}); } });
  k.on('preAction', a => {
    if (!sim.cc.arS1Cost || a.actor !== p) return;
    pre = Math.min(Math.max(0, p.stamina), sim.touchTotal(a.type, a.skill)); used += pre;
    const st = Math.floor(used / P('S1', 1)); if (st > 0) { used -= st * P('S1', 1); gain(st * P('S1', 2)); }
  });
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
    k.self('ginS3', 'Power', P('S3', 3), {dur: {nc: P('S3', 4)}, stackless: true});   // 4.63.247: his own receive too (27053211)
    if (k.has('R4')) k.self('ginR4', 'Awareness', P('R4', 0) / 100 * p.sec('Awareness'), {dur: {turn: P('R4', 1)}, stackless: true, replace: true});   // relative (27055411)
  });
  // 4.63.247: every spike of his from the back row (27054211 GetSelfFormulaType E 5 & PlayerPosition(8))
  k.on('preAction', a => { if (a.actor === p && isSpike(a) && p.back) a.bonus.push({ref: 'Power', pct: P('S4', 2)}); });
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
  // 4.63.247: Block stat +15 % (27101221, the same at every level), not +{2} % power
  k.on('preAction', a => { if (p.onCourt && a.type === 'block' && misread() && a.actor === p) k.self('sunaS1m', 'Block', 15, {dur: {touch: 1}, replace: true}); });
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
  k.self('akagS3', sim.cc.glAkaS3 && !sim.debJp ? 'Save' : 'Receive', P('S3', 1));   // 4.63.323: Global raises Save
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
const refund = (sim, q, n) => { const g = Math.min(n, q.maxStamina - q.stamina, (q.drained || 0) - (q.drained0 || 0)); if (g > 0) { q.stamina += g; q.drained -= g; if (q.onCourt) sim.drainTotal = Math.max(0, (sim.drainTotal || 0) - g); } };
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
  // 4.63.246 (game data 11062111): at the END of each round, {1}% chance, ALL debuffs of ONE random court player who has one
  // (RemoveRandomTypeBuff [1, 99, 14]); before: at the start of the round, one debuff of every court player
  k.on('turnEnd', () => { if (!p.onCourt) return; const w = sim.court().filter(q => sim.hasDebuff(q)); if (w.length && sim.chance(P('S2', 1) / 100)) cleanse(sim, w[Math.floor(sim.rng() * w.length)], 99); });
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
  k.on('score', e => { if (p.onCourt && e.scorer && e.scorer !== p && sim.players.includes(e.scorer) && e.action && isSpike(e.action)) sim.heal(e.scorer, P('S3', 2), 'Daichi Pr S3'); });   // 4.63.247: 11313131
  k.on('preAction', a => { if (p.onCourt && a.type === 'receive') a.bonus.push({ref: 'Receive', pct: P('S3', 3)}); });
  // S4: Receive, auto-built; your side's next attack skill (spike or setter dump) gains {2}% of its stat
  // R4: casting it restores {0} stamina to the court player with the lowest stamina
  const pr = k.sk('S4');
  if (pr) pr.after = () => { sim.k1131next = true; if (k.has('R4')) { const q = lowest(sim.court()); if (q) sim.heal(q, P('R4', 0), 'Daichi Pr R4'); } };
  k.on('preAction', a => { if (sim.k1131next && a.isSkill && isSpike(a)) {   /* 4.63.247: spike skills only (11314141) */ sim.k1131next = false; a.bonus.push({ref: a.stat, pct: P('S4', 2)}); } });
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
  // S3: +{1}% Receive; +{2} Team Morale for each receive of his that is not BAD (SelfCatchResult: not a free ball)
  k.self('k1134s3', 'Receive', P('S3', 1));
  k.on('receiveEnd', e => { if (e.a.actor === p && !e.free && e.quality !== 'BAD') sim.addMorale(P('S3', 2)); });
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
    for (const q of sim.court()) if (q !== p) k.pb(q, 'k1140si', P('S2', 2), {filter: isSpike, dur: {nc: P('S2', 1)}, stackless: true});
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
  // S4: Block, auto-built; R4: against a Power Spike it is at least NORMAL (a miss becomes a touch) and puts [Enrage]
  // (-{1}% Power/Quick ATK, recorded only) on the spiker. Rule ts41R4Every (4.63.324), from 8 captured friend matches with him on R4:
  // it comes with every DELAYED BLOCK against a Power Spike (7 of 7, twice in one match; skill 11415411 CDType 2, CDValue 1) and never
  // against a Quick Spike (0 of 4), and [Enrage] lasts 8 net crossings (buff 1111, TimeValue 8). Off: {0} time(s) per match as the
  // text says and 2 net crossings (up to 4.63.323)
  const db = k.sk('S4');
  if (db && k.has('R4')) {
    let used = 0;
    db.before = a => {
      const every = sim.cc.ts41R4Every !== false;
      if ((!every && used >= P('R4', 0)) || !powerOpp(a)) return;
      used++; if (sim.blockCtx) sim.blockCtx.forceNoLoss = true; oppDeb(sim, 'front', 'k1141enrage', every ? 8 : 2, P('R4', 1));
    };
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
  // and paused while Oikawa (Practice) is on court (their kits give the same Attack Tempo Awareness), nor when Oikawa (UR) counts the
  // stacks of the whole team himself (sim.tempoOne, K[1201])
  const ps = k.sk('S2');
  if (ps) ps.after = () => { sim.attackTempo = (sim.attackTempo || 0) + P('S2', 2); };
  if (!sim.attackTempoAura && !sim.players.some(q => q.id === 5501)) {
    sim.attackTempoAura = true;
    const oiPr = sim.players.find(q => q.id === 1231);
    k.aura({stat: 'Awareness', val: () => (sim.tempoOne || (oiPr && oiPr.onCourt) ? 0 : Math.min(P('S2', 4), sim.attackTempo || 0) * P('S2', 3)), who: q => q.onCourt});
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
  if (k.has('R2')) k.on('preAction', a => { if (a.actor === p && isPower(a) && sim.rally > P('R2', 0))   /* 4.63.247: power spikes only (12135211) */ k.self('k1213r2', 'Awareness', P('R2', 1), {dur: {touch: 1}, stackless: true}); });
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
  k.self('k1302s3', 'Receive', P('S3', 1));
  k.on('preAction', a => {
    if (a.actor !== p || a.type !== 'receive') return;
    // S1: opponent serve types are not simulated: half of the serves he receives are taken as Jump Serves (+{1}% of Receive)
    if (!(a.opp && a.opp.sub) && sim.chance(0.5)) a.bonus.push({ref: 'Receive', pct: P('S1', 1)});
    // S3 (4.63.247): Receive stat +{1} % (Type 2 buff), given at the start below, not receive power
  });
  // S2: Power Spike, auto-built
  // S4: Receive, auto-built; a NORMAL result becomes PERFECT (result only, no crit power; BAD stays possible);
  // this receiveEnd handler runs first so every other one sees PERFECT
  // R2: against a Quick Spike it is always PERFECT while the spiker has < {0} stamina (opponent stamina taken as our court's average)
  const pr = k.sk('S4');
  if (pr && k.has('R2')) pr.before = a => { if (quickOpp(a) && avgStamina(sim) < P('R2', 0)) a.extra.noLoss = true; };
  if (pr) (sim.handlers.receiveEnd = sim.handlers.receiveEnd || []).unshift({owner: p, fn: e => { if (e.a.skill === pr && e.quality === 'GOOD') e.quality = e.a.quality = sim.lastReceiveQ = 'PERFECT'; }});
  // S3: +{2} Team Morale for each PERFECT receive of his (13023121 SelfFormulaIsCatch: not a free ball)
  k.on('receiveEnd', e => { if (e.a.actor === p && !e.free && e.quality === 'PERFECT') sim.addMorale(P('S3', 2)); });
  // R4: while he is on court and your side is behind, back row players +{0}% Receive
  if (k.has('R4')) k.aura({stat: 'Receive', val: P('R4', 0), who: q => q.back, when: () => p.onCourt && sim.points.us < sim.points.opp});
};

// ---------------------------------------------------------------- Taketora Yamamoto (SR)
K[1304] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // S1: his Power Spikes +{1}% of Power ATK
  k.on('preAction', a => { if (a.actor === p && isPower(a)) a.bonus.push({ref: 'Power', pct: P('S1', 1)}); });
  const es = k.sk('S4'), mine = pointsOf(k, p);
  const yaHeal = () => { const q = lowest(sim.court().filter(x => x !== p)); if (q) sim.heal(q, P('S3', 1), 'Yamamoto S3'); };
  let yaWon = false;
  k.on('endCheck', () => { if (yaWon && p.onCourt) yaHeal(); yaWon = false; });   // rule yaS3End
  k.on('score', e => {
    // S1: while he is on court +{2} Team Morale per point; S3: the teammate with the lowest stamina recovers {1}
    if (p.onCourt) { sim.addMorale(P('S1', 2)); if (sim.cc.yaS3End) yaWon = true; else yaHeal(); }
    if (!mine(e)) return;
    // S4: +{2} Team Morale when EXHAUST SPIKE scores
    // R2: his points clear every debuff of the back row players
    if (k.has('R2')) for (const q of sim.backRow()) sim.removeDebuff(q, null);
  });
  // S2: Receive, auto-built
  // R4: EXHAUST SPIKE +{0}% of Power ATK
  if (es) es.before = a => { sim.addMorale(P('S4', 2)); if (k.has('R4')) a.bonus.push({ref: 'Power', pct: P('R4', 0)}); };   // 4.63.247: morale on the cast (13044116)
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
    if (sim.cc.perfectReal) k.on('touchEnd', a => { if (a.quality === 'PERFECT') cut(); });
    else {
      k.on('action', a => { if (a.crit) cut(); });
      k.on('receiveEnd', e => { if (e.quality === 'PERFECT' && !e.a.crit) cut(); });
      k.on('blockEnd', e => { if (e.quality === 'PERFECT' && !e.acts.some(x => x.crit)) cut(); });
    }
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
  // 4.63.247 (13351111 / 13351121): once, for the players in the back row at that moment, until Kenma goes to the front or leaves
  let kzpGot = null, kzpDone = false;
  k.on('turnStart', () => { if (!kzpDone && p.onCourt && p.back) { kzpDone = true; kzpGot = new Set(sim.court().filter(q => q.back)); } if (kzpGot && (!p.onCourt || !p.back)) kzpGot = new Set(); });
  k.aura({stat: 'Receive', val: P('S1', 1), who: q => !!kzpGot && kzpGot.has(q)});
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
    if (k.has('R4') && a.type === 'block' && sim.players.includes(a.actor) && blockType(a.actor) && a.opp && a.opp.sub === 'power')   /* 4.63.247: from the bench too (15575411) */ a.bonus.push({ref: 'Block', pct: P('R4', 0)});
  });
  // S2: the Set bonus is gained when SHORT SET is cast and kept for the match (no duration given, not stacking)
  const ss = k.sk('S2');
  k.on('turnStart', () => { if (p.onCourt) k.self('kgpS2', 'Set', P('S2', 1), {stackless: true}); });   // 4.63.247: 15571111 RoundStart & ComeOnPlayer
  if (ss) { ss.before = () => {}; if (k.has('R2')) ss.after = () => { sim.kgpNextSpike = P('R2', 0); }; }
  k.aura({stat: 'Block', val: P('S3', 1), who: q => q.front, when: () => p.front});   // 4.63.247: whole front row (15573111)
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
  // 4.63.247: receive and save power (Type 6), not the stat
  k.on('action', a => { if (a.actor === p && isSpike(a)) for (const q of sim.backRow()) sim.addPB(q, 'hgyS3', P('S3', 1), {filter: x => x.type === 'receive' || x.type === 'save', ref: null, dur: {nc: P('S3', 2)}, stackless: true}); });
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
    if (k.has('R4') && !p.st.omR4) { p.st.omR4 = true; sim.addMorale(P('R4', 0)); }   // 4.63.247: once per set (27025411)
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
  let tmS3 = false; k.on('turnStart', () => { if (!tmS3 && p.onCourt) { tmS3 = true; sim.addMorale(P('S3', 1)); } });   // 4.63.247: also when he comes in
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
  k.replace('S2', {name: 'HEARTY BLOCK', type: 'block', cd: 8 /* 4.63.247: table cooldown 8 */, pct: () => P('S2', 1)});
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
  k.replace('S2', {name: 'HEARTY SPIKE', type: 'spike', sub: 'quick', cd: 8 /* 4.63.247: table cooldown 8 */, pct: () => P('S2', 1)});
  // S4 Hearty Block: auto-built Block ult with {1} % Block
};

// ---------------------------------------------------------------- Nobuyoshi Izaka (R)
K[2205] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  // 4.63.323: Global gives Quick Attack on level 1 of S1 (rule glIzaS1)
  k.self('r2205S1', sim.cc.glIzaS1 && !sim.debJp && p.skillLv.S1 === 1 ? 'Quick' : 'Block', P('S1', 1)); k.self('r2205S3', 'Quick', P('S3', 1));
  k.replace('S2', {name: 'HEARTY BLOCK', type: 'block', cd: 8 /* 4.63.247: table cooldown 8 */, pct: () => P('S2', 1)});
  // S4 Hearty Spike: auto-built Quick Spike ult with {1} % Quick
};

// ---------------------------------------------------------------- Rintaro Numajiri (R)
K[2207] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r2207S1', 'Serve', P('S1', 1)); k.self('r2207S3', 'Receive', P('S3', 1));
  // 4.63.247: as the table does it (22072111/21: a Receive with buff 22074101..102 = 200/210 %, cooldown 8). The skill uses the buffs
  // of Tsuchiyu's S4: so in the game data, probably a data error of the game
  k.replace('S2', {name: 'HEARTY RECEIVE', type: 'receive', stat: 'Receive', cd: 8, pct: () => (p.skillLv.S2 >= 2 ? 210 : 200)});
  // S4 Hearty Serve: auto-built Overhand Serve ult with {1} % Serve
};

// ---------------------------------------------------------------- Arata Tsuchiyu (R)
K[2211] = k => {
  const p = k.p, sim = k.sim, P = k.P;
  k.self('r2211S1', 'Save', P('S1', 1)); k.self('r2211S3', 'Receive', P('S3', 1));
  k.replace('S2', {name: 'HEARTY SAVE', type: 'save', stat: 'Save', cd: CD, pct: () => P('S2', 1)});   // 4.63.247: the Save stat (buff 22073101 target 6)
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
  k.replace('S3', {name: 'HEARTY BLOCK', type: 'block', cd: 8 /* 4.63.247: table cooldown 8 */, pct: () => P('S3', 1)});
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
// 4.63.300 rule ennoMem: Ennoshita memory 210002 as the table (210002111-15 DEF Technique, 210002121-25 back-row Receive for 3 net crossings after
// his scoring Power Spike; the text says 2); without the rule only its DEF Technique part counts, as before (the generic text reading)
M[210002] = (k, P) => { k.sim.addBuff(k.p, 'mem:DefTech', 'DefTech', P(0)); if (!k.sim.cc.ennoMem) return; k.on('spikeResult', e => { if (e.a.actor === k.p && isPower(e.a) && e.scored) for (const q of k.sim.backRow()) k.buff(q, 'mEnno', 'Receive', P(1), {dur: {nc: 3}, replace: true}); }); };
M[211103] = (k, P) => { k.aura({stat: 'Power', val: P(1), who: q => q === k.p && q.stamina > P(0)}); k.on('preAction', a => { if (me(k, a) && isPower(a) && a.skill && (a.skill.stamina || 0) > P(2)) a.bonus.push({ref: 'Power', pct: P(3)}); }); };
M[211105] = (k, P) => { k.self('m1', 'Power', P(0)); let n = 0; k.on('preAction', a => { if (me(k, a) && isPower(a) && a.isUlt && n < P(1)) { n++; a.bonus.push({ref: 'Power', pct: P(2)}); } }); };
M[211204] = (k, P) => { k.self('m1', 'Receive', P(0)); k.on('action', a => { if (me(k, a) && isPower(a) && a.isUlt && a.crit) k.self('m2', 'Power', P(1) / 100 * k.p.stat('Receive'), {mode: 'flat', dur: {nc: P(2)}, replace: true}); }); };
M[211506] = (k, P) => { k.self('m1', 'Block', P(0)); k.on('preAction', a => { if (me(k, a) && a.isUlt) { const n = k.sim.court().filter(q => HFH.blockTypes(q)).length; a.bonus.push({ref: a.stat, pct: P(2) * n}); } }); };
M[211604] = (k, P) => { k.on('skillStart', a => { if (me(k, a)) { k.self('m1', 'Awareness', P(0), {max: P(2)}); k.self('m2', 'Reflex', P(1), {max: P(2)}); } }); };
M[211608] = (k, P) => { k.self('m1', 'Power', P(0)); k.aura({stat: 'Power', val: P(1), who: q => q === k.p && k.sim.isAwakened()}); };
M[211704] = (k, P) => { k.self('m1', 'Power', P(0)); k.on('awaken', () => k.self('m2', 'Power', P(1), {max: P(2)})); (k.sim.awakenBonusSrc = k.sim.awakenBonusSrc || []).push({p: k.p, n: P(3)}); };
M[212201] = (k, P) => { k.self('m1', 'Power', P(0)); k.self('m2', 'PowerQuick', P(2) * P(1)); };
M[212301] = (k, P) => { k.self('m1', 'Power', P(0)); k.on('action', a => { if (me(k, a) && isSpike(a) && a.extra.ignoreBlock) k.self('m2', ['AtkTech', 'DefTech'], P(1), {dur: {turn: P(2)}, stackless: true}); }); };
M[212510] = (k, P) => { k.self('m1', 'Power', P(0)); k.on('freeRecv', a => { if (k.sim.cc.m212510Free && me(k, a)) { k.self('m2', 'AtkTech', P(1), {dur: {nc: P(2)}, stackless: true}); k.self('m3', 'Spirit', P(3), {max: P(4)}); } }); k.on('action', a => { if (me(k, a) && a.type === 'receive') { k.self('m2', 'AtkTech', P(1), {dur: {nc: P(2)}, stackless: true}); k.self('m3', 'Spirit', P(3), {max: P(4)}); } }); };
M[212605] = (k, P) => { k.self('m1', ['AtkTech', 'DefTech'], P(0)); k.on('action', a => { if (me(k, a) && a.isSkill) k.self('m2', 'Basic', P(1), {max: P(2), add: a.crit ? 2 : 1}); }); };
M[212701] = (k, P) => { k.self('m1', 'Receive', P(0)); k.on('action', a => { if (me(k, a) && a.type === 'receive' && !a.crit) k.sim.mKitaNext = P(1); }); k.on('preAction', a => { if (a.type === 'receive' && k.sim.mKitaNext && !me(k, a)) { a.bonus.push({ref: 'Receive', pct: k.sim.mKitaNext}); k.sim.mKitaNext = 0; } }); };
// 4.63.310 rule m2704Stack: one Power stack for every {1} stamina he gets back (212704121-25: the rest is kept for the next recovery), every
// stack with its own {3} net crossings, at most 99 (Garena captures: up to 22 at once); false: one stack per recovery of {1} or more
M[212704] = (k, P) => {
  k.self('m1', 'Power', P(0)); let rest = 0;
  k.on('heal', e => {
    if (e.p !== k.p) return;
    if (k.sim.cc.m2704Stack !== false) { rest += e.n; const n = Math.floor(rest / P(1)); rest -= n * P(1); if (n > 0) k.self('m2', 'Power', P(2), {max: 99, add: n, own: true, dur: {nc: P(3)}}); }
    else if (e.n >= P(1)) k.self('m2', 'Power', P(2), {dur: {nc: P(3)}, stackless: true});
    if (e.n > P(4)) k.self('m3', 'AtkTech', P(5), k.sim.cc.m2704Tech !== false ? {max: 99, own: true, dur: {nc: P(6)}} : {dur: {nc: P(6)}, stackless: true});   // rule m2704Tech (212704131-35)
  });
};
M[212705] = (k, P) => { k.self('m1', 'Receive', P(0)); k.on('action', a => { if (me(k, a) && a.type === 'receive') { k.self('m2', 'Power', P(1), {dur: {nc: P(2)}, stackless: true}); if (a.crit) k.p.st.mGinCrit = true; } }); k.on('preAction', a => { if (me(k, a) && isSpike(a) && k.p.st.mGinCrit) { a.forceCrit = true; k.p.st.mGinCrit = false; } }); };
M[215004] = (k, P) => { k.self('m1', 'Power', P(0)); k.on('preAction', a => { if (me(k, a) && isSpike(a) && k.sim.oppHasDebuff('front')) a.bonus.push({ref: 'Power', pct: P(1)}); }); };
M[215005] = (k, P) => { k.self('m1', 'Power', P(0)); k.on(HFH.touchEvt(k.sim), a => { if (isPower(a) && (k.sim.cc.perfectReal ? a.lvl >= 4 : a.crit)) k.self('m2', 'Strength', P(1), {max: P(2)}); }); };   // game data 215005121: attack result above 3, so NORMAL counts too
// Futakuchi AS memory: one [Offense and Defense] counter for the whole team, so two wearers give one stack each (tested in the game,
// 19.11.2026, the user: Futakuchi and Tanaka both wearing it, each spiking once with a Power Ult = 2 stacks)
M[215104] = (k, P) => { k.self('m1', 'Power', P(0)); if (!k.sim.mFutaAura) { k.sim.mFutaAura = true; k.aura({stat: 'BlockPowerQuick', val: () => P(1) * Math.min(P(2), k.sim.mFutaOD || 0), who: q => q.onCourt, bench: true}); } k.on('action', a => { if (me(k, a) && isPower(a) && a.isUlt) k.sim.mFutaOD = Math.min(P(2), (k.sim.mFutaOD || 0) + 1); }); };
// rule m215201Left: the {3} % only while the awakening has at least {2} ball touches left after this one (text and captures); the lasting
// awakening of Bokuto (School Festival) counts no touches (rule m215201Perm, off: not enough; an assumption, no capture yet)
M[215201] = (k, P) => {
  k.self('m1', 'Strength', P(0)); const sim = k.sim;
  const more = () => sim.isAwakened() && (!sim.cc.m215201Left || (sim.permanentAwakening ? !!sim.cc.m215201Perm : sim.awakening - (sim.awakenFree ? 0 : 1) >= P(2)));
  k.on('preAction', a => { if (me(k, a) && isSpike(a)) a.techAdd = (a.techAdd || 0) + P(1) + (more() ? P(3) : 0); });
};
M[215206] = (k, P) => { k.self('m1', 'Receive', P(0)); k.on('preAction', a => { if (me(k, a) && a.type === 'receive' && !k.sim.isAwakened()) a.bonus.push({ref: 'Receive', pct: P(1)}); }); };
M[215304] = (k, P) => { k.self('m1', 'Receive', P(0)); };
M[215306] = (k, P) => { k.self('m1', 'Power', P(0)); k.on('action', a => { if (a.type === 'save') k.p.st.mTeruSave = true; }); k.on('preAction', a => { if (me(k, a) && isSpike(a) && k.p.st.mTeruSave) { a.bonus.push({ref: a.stat, pct: P(1)}); k.p.st.mTeruSave = false; } }); };
M[215502] = (k, P) => { k.self('m1', 'Receive', P(0)); k.on('preAction', a => { if (me(k, a) && a.type === 'receive' && a.isUlt) a.bonus.push({ref: 'Receive', pct: P(1)}); }); k.on('action', a => { if (me(k, a) && a.type === 'receive' && a.isUlt) k.self('m2', 'Power', P(2), {max: P(3)}); if (me(k, a) && isSpike(a)) k.sim.removeBuff(k.p, 'm2'); }); };
M[215504] = (k, P) => { k.self('m1', 'Power', P(0)); let n = 0; k.on('preAction', a => { if (me(k, a) && isSpike(a) && n < P(1)) { n++; k.self('m2', 'PowerQuick', P(2), {dur: {touch: 1}, stackless: true}); } }); k.on('score', e => { if (e.scorer === k.p && e.action && isSpike(e.action)) { k.sim.mGinBasic = Math.min(P(4), (k.sim.mGinBasic || 0) + 1); } }); k.aura({stat: 'Basic', val: () => P(3) * (k.sim.mGinBasic || 0), who: () => true}); };
M[215505] = (k, P) => { k.self('m1', 'AtkTech', P(0)); k.on('turnEnd', () => { if (k.sim.isAwakened()) k.self('m2', 'Strength', P(1), {max: Math.round(P(2) / P(1))}); else k.sim.removeBuff(k.p, 'm2'); }); };
M[215701] = (k, P) => { k.self('m1', 'Basic', P(0)); let last = null, at = null, late = false, on = false; k.on('preAction', a => { const sim = k.sim; if (!sim.cc.m215701Side || !me(k, a) || at === sim.ncTotal) return; if (a.skill) on = true; if (!on && sim.flow('m215701First')) return; at = sim.ncTotal - (a.type === 'block' ? 0.5 : 0); if (a.type === 'receive' || a.type === 'block') late = true; else k.self('m2', ['AtkTech', 'DefTech'], P(1), {max: P(2)}); }); k.on('freeRecv', a => { const sim = k.sim; if (sim.cc.m215701Side && me(k, a) && at !== sim.ncTotal && (on || !sim.flow('m215701First'))) { at = sim.ncTotal; late = false; k.self('m2', ['AtkTech', 'DefTech'], P(1), {max: P(2)}); } }); k.on('action', a => { if (late && me(k, a)) { late = false; k.self('m2', ['AtkTech', 'DefTech'], P(1), {max: P(2)}); } }); k.on('skillStart', a => { if (k.sim.cc.m215701Side || !me(k, a)) return; const t = a.skill.ctype || a.type; if (last !== t) k.self('m2', ['AtkTech', 'DefTech'], P(1), {max: P(2)}); last = t; }); };   // the first skill counts too (4.63.162: Stats Info in the game, 14.11.2026, Iwaizumi (School Festival) after his first skill: ATK Technique 12 %, DEF Technique 11.6 %, 2 % more than before)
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
M[225802] = (k, P) => { k.self('m1', 'Quick', P(0)); k.on(HFH.touchEvt(k.sim), a => { const pf = HFH.isPerfect(k.sim, a); if (pf && a.type === 'set') k.self('m2', 'AtkTech', P(1), {dur: {nc: P(2)}, stackless: true}); if (pf && a.type === 'receive') k.self('m3', 'AtkTech', P(3), {dur: {nc: P(4)}, stackless: true}); }); };
M[225901] = (k, P) => { k.self('m1', 'Quick', P(0)); k.on('preAction', a => { if (me(k, a) && isSpike(a) && a.extra.ignoreBlock) a.critStr = (a.critStr || 0) + P(1); }); };
// rule sfMemSelf (226001 and 256002): the equipper counts himself while he is on the court, capped at the stack limit of the
// mark (226001131: 6, 256002121: 7). Off: only his teammates and no cap, as up to 4.63.325.
const sameSchool = (k, cap) => { const on = k.sim.cc.sfMemSelf !== false, n = k.sim.court().filter(q => (on || q !== k.p) && q.school === k.p.school).length; return on ? Math.min(cap, n) : n; };
M[226001] = (k, P) => { k.self('m1', 'Receive', P(0)); k.aura({stat: 'Block', val: () => P(2) * sameSchool(k, 6) / P(1), who: q => q === k.p}); };
M[226101] = (k, P) => { k.self('m1', 'Block', k.sim.cc.tsMemTable ? [12, 15, 18, 21, 24][(k.p.memLv || 5) - 1] : P(0));   /* 4.63.300 rule tsMemTable: buff 226101111-15 */ k.on('action', a => { if (me(k, a) && isSpike(a) && k.sim.oppHasDebuff('front')) k.self('m2', 'Quick', P(1), {max: Math.round(P(2) / P(1))}); }); };
M[226102] = (k, P) => { k.self('m1', 'Serve', P(0)); k.on('preAction', a => { if (me(k, a) && a.type === 'serve') (a.critBonus = a.critBonus || []).push({ref: 'Serve', pct: P(1)}); }); };
// ---------------- S
M[230001] = (k, P) => { k.aura({stat: 'Set', val: P(0), who: q => q.onCourt, when: () => k.p.onCourt}); let used = 0; k.on('action', a => { if (me(k, a) && used < P(1) && k.p.stamina < P(2)) { used++; k.sim.heal(k.p, P(3), 'Memory'); } }); };
M[231109] = (k, P) => { k.self('m1', 'Set', P(0)); k.on('preAction', a => { if (me(k, a) && a.type === 'dump') { a.critStr = (a.critStr || 0) + Math.min(P(2), P(1) / 100 * k.p.sec('Awareness')); k.sim.nextSpikeBonus = (k.sim.nextSpikeBonus || 0) + P(3); } }); };
M[231139] = (k, P) => { k.self('m1', 'Serve', P(0)); };
M[231201] = (k, P) => { k.self('m1', 'Serve', P(0)); };
M[231231] = (k, P) => { k.self('m1', 'Set', P(0)); };
// 4.63.300 rule keMemTable: skill 231305111 gives buff 231231111+level (Set +10..20 %) to the back row instead of the Receive buff of the text
M[231305] = (k, P) => { k.self('m1', 'Set', P(0)); const t = k.sim.cc.keMemTable; k.aura({stat: t ? 'Set' : 'Receive', val: t ? [10, 12.5, 15, 17.5, 20][(k.p.memLv || 5) - 1] : P(1), who: q => q.back, when: () => k.p.onCourt}); };
M[231527] = (k, P) => { k.self('m1', 'Set', P(0)); };
M[231603] = (k, P) => { k.on('preAction', a => { if (me(k, a) && a.type === 'serve') k.self('m1', 'Awareness', P(0), {dur: {touch: 1}, stackless: true}); }); };
M[231610] = (k, P) => { k.self('m1', 'Set', P(0)); k.on('nc', () => { if (k.sim.cc.m231610Nc) k.sim.mShirabu = 0; }); k.on('action', a => { if (me(k, a) && a.type === 'set' && a.crit) k.sim.mShirabu = P(1); }); k.on('preAction', a => { if (isPower(a) && k.sim.mShirabu) { a.critStr = (a.critStr || 0) + k.sim.mShirabu; k.sim.mShirabu = 0; } }); };
M[231705] = (k, P) => { k.self('m1', 'Set', P(0)); k.on('action', a => { if (me(k, a) && a.type === 'set' && k.sim.isAwakened() && a.extra.target) { k.sim.heal(a.extra.target, P(1), 'Memory'); k.buff(a.extra.target, 'mAkaashi', 'AtkTech', P(2), {dur: {touch: 1}, stackless: true}); } }); };
M[232707] = (k, P) => { k.self('m1', 'Set', P(0)); k.on('action', a => { if (!a.crit && k.p.onCourt && a.actor !== k.p) k.self('m2', ['AtkTech', 'DefTech'], P(3), {max: P(4), dur: {turn: P(5)}}); }); };
M[235003] = (k, P) => { k.self('m1', 'Reflex', P(0)); };
M[235102] = (k, P) => { k.self('m1', 'Basic', P(0)); k.on('action', a => { if (me(k, a) && a.type === 'set' && a.extra.target) k.buff(a.extra.target, 'mSuga', 'PowerQuick', Math.min(P(3), Math.floor(k.p.stamina / P(1)) * P(2)), {dur: {nc: P(4)}, replace: true}); if (me(k, a) && a.skill && a.skill.stamina) { const low = k.sim.court().slice().sort((x, y) => x.stamina - y.stamina)[0]; if (low) k.sim.heal(low, P(5), 'Memory'); } }); };
M[235202] = (k, P) => { k.self('m1', 'Set', P(0)); k.aura({stat: 'Awareness', val: P(1), who: q => q === k.p && k.sim.isAwakened()}); };
M[235205] = (k, P) => { k.self('m1', 'Set', P(0)); k.on('preAction', a => { if (k.p.onCourt && !k.sim.isAwakened()) k.buff(a.actor, 'mShirabuBB', 'Strength', P(1), {dur: {nc: P(2)}, stackless: true}); }); };
M[235402] = (k, P) => { k.self('m1', 'Block', P(0)); k.on('blockEnd', e => { if (e.multi >= 2 && e.blockers.includes(k.p)) k.self('m2', 'Set', P(1), {max: P(2)}); }); k.on('action', a => { if (a.type === 'serve' && k.p.onCourt) for (const q of k.sim.frontRow()) k.buff(q, 'mKoga', 'DefTech', P(3), {dur: {turn: P(4)}, stackless: true}); }); };
M[235501] = (k, P) => { k.self('m1', 'Set', P(0)); k.on('turnStart', () => { if ((k.sim.attackTempo || 0) > P(1)) k.self('m2', k.sim.cc.m235501Sec ? ['Offense', 'Awareness', 'Strength', 'AtkTech'] : 'Offense', P(2), {dur: {turn: P(3)}, stackless: true}); }); };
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
M[245303] = (k, P) => { k.self('m1', 'Receive', P(0)); k.on(HFH.touchEvt(k.sim), a => { if (me(k, a) && HFH.isPerfect(k.sim, a)) k.self('m2', 'Spirit', P(1), {max: P(2)}); }); };
M[245507] = (k, P) => { k.self('m1', 'Receive', P(0)); k.on('preAction', a => { if (me(k, a) && (k.sim.morale > P(1) || k.sim.isAwakened())) a.bonus.push({ref: a.stat, pct: P(2)}); }); };
M[245903] = (k, P) => { k.self('m1', 'Receive', P(0)); k.on('action', a => { if (me(k, a)) k.self('m2', 'Spirit', P(1), {max: P(2)}); }); k.aura({stat: 'Receive', mode: 'flat', val: () => Math.min(P(4), P(3) / 100 * k.p.stat('Save')), who: q => q === k.p}); }; // whole Save stat, capped at 2000 (4.53.1; up to 4.53 the white value)
// ---------------- OP
// 4.63.300 rule opMemTable: buff 250001111-15 lasts 2 rallies (text {1} = 3)
M[250001] = (k, P) => { const T = () => k.sim.cc.opMemTable ? 2 : P(1); k.on('subIn', e => { if (e.p === k.p && e.first) k.self('m1', 'Receive', P(0), {dur: {turn: T()}, stackless: true}); }); k.on('matchStart', () => { if (k.p.onCourt) k.self('m1', 'Receive', P(0), {dur: {turn: T()}, stackless: true}); }); };
// rule m251101Own: every player gets [Grit] for the stamina HE spent himself, not for the sum of the team (buff 251101131-135 and stat 135
// of the captures 12/2026: 54 of 55 stacks come exactly at 20, 40, 60 ... of his own)
M[251101] = (k, P) => { k.self('m1', 'Receive', P(0)); if (k.sim.cc.m251101Own) { const n = q => Math.min(P(4), q.mGritN || 0); k.on('action', () => { if (k.p.onCourt) for (const q of k.sim.players) if (q.onCourt) q.mGritN = Math.floor((q.drained || 0) / P(1)) * P(2); });
  const g = a => { if (!a.mGritDone && isPower(a) && a.actor.specialty.includes('power') && n(a.actor)) { a.mGritDone = true; a.bonus.push({ref: 'Power', pct: P(3) * n(a.actor)}); } }; g.memStay = true; k.on('preAction', g); return; }
  let last = 0; k.on('action', () => { if (!k.p.onCourt) return; const d = (k.sim.drainTotal || 0) - last; const n = Math.floor(d / P(1)); if (n > 0) { last += n * P(1); k.sim.mGrit = Math.min(P(4), (k.sim.mGrit || 0) + n * P(2)); } }); const grit = a => { if (!a.mGritDone && isPower(a) && a.actor.specialty.includes('power') && k.sim.mGrit) { a.mGritDone = true; a.bonus.push({ref: 'Power', pct: P(3) * k.sim.mGrit}); } }; grit.memStay = true; k.on('preAction', grit); };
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
M[256002] = (k, P) => { k.self('m1', 'Power', P(0)); k.aura({stat: 'Receive', val: () => P(2) * sameSchool(k, 7) / P(1), who: q => q === k.p}); };

// ------------- second halves of memories (24.12.2026, seen in captures, all off until the user says yes). The first half stands
// above; each second half has its own switch in HFH.defaultCC. The row numbers are those of the game table (Global and JP alike)
const half = (id, rule, f) => { const first = M[id]; M[id] = (k, P) => { if (first) first(k, P); if (k.sim.cc[rule]) f(k, P, k.sim); }; };
const lasting = f => { f.memStay = true; return f; };   // goes on when the wearer has left the court
const everyTouch = (k, f) => { k.on('action', f); k.on('oppTouch', f); };   // the touches of both sides
const afterPerfect = (k, f) => k.on('receiveEnd', e => { if (e.quality === 'PERFECT') f(e); });   // the free ball too (e.free)
// Kenma (Term-End): after a PERFECT receive his set is PERFECT and gets +{1} % of Set, as often in a rally as it happens (235802121-141)
half(235801, 'm235801Set', (k, P, sim) => {
  let at = -1; afterPerfect(k, () => { at = sim.ncTotal; });
  k.on('preAction', a => { if (me(k, a) && a.type === 'set' && at === sim.ncTotal) { at = -1; HFH.forcePerfect(sim, a); a.bonus.push({ref: 'Set', pct: P(1)}); } });
});
// Lev (SSR): a PERFECT receive adds +{1} % of Quick to his next attack Ult, however late it comes (221311121-131)
half(221311, 'm221311Ult', (k, P, sim) => {
  let ready = false; afterPerfect(k, () => { ready = true; });
  k.on('preAction', a => { if (ready && me(k, a) && isSpike(a) && a.isUlt) { ready = false; a.bonus.push({ref: 'Quick', pct: P(1)}); } });
});
// Yaku (SSR): his own PERFECT receive adds +{2} % of Quick to the next quick attack of the team (241303121-131)
half(241303, 'm241303Quick', (k, P, sim) => {
  let ready = false; afterPerfect(k, e => { if (e.a.actor === k.p) ready = true; });
  k.on('preAction', lasting(a => { if (ready && isQuick(a) && sim.players.includes(a.actor)) { ready = false; a.bonus.push({ref: 'Quick', pct: P(2)}); } }));
});
// Kageyama (Jazz): every player who casts a set Ult gets +{1} % Strength, up to {2} stacks, already for this set (235902131)
half(235902, 'm235902Str', (k, P, sim) => { k.on('preAction', a => { if (a.type === 'set' && a.isUlt && sim.players.includes(a.actor)) k.buff(a.actor, 'mKjStr', 'Strength', P(1), {max: P(2)}); }); });
// Oikawa (UR): a critical serve gives {1} [Attack Tempo], a scoring one {4} more (231201121-131); at {5} stacks everybody on the court
// gets +{6} % Strength and Spirit, up to {7} times. It is ready again only after the S3 of Oikawa (UR) has used stacks up: only that sets the
// mark 12013140 (231201141-151). So without him it comes once a match (captures: 27 bonuses, all 9 later ones of a team after such an S3)
half(231201, 'm231201Tempo', (k, P, sim) => {
  const gain = n => { sim.attackTempo = Math.min(10, (sim.attackTempo || 0) + n); };
  // +{2} % Awareness per stack, one aura for the team: the kits of Oikawa (UR) and (School Festival) have it, Oikawa (Practice) while he is on the court
  if (!sim.attackTempoAura && !sim.players.some(q => q.id === 1201 || q.id === 5501)) {
    sim.attackTempoAura = true; const oiPr = sim.players.find(q => q.id === 1231);
    sim.aura({stat: 'Awareness', val: () => (oiPr && oiPr.onCourt ? 0 : Math.min(P(3), sim.attackTempo || 0) * P(2)), on: q => q.onCourt});
  }
  let armed = true;
  k.on('action', a => { if (me(k, a) && a.type === 'serve' && a.crit) gain(P(1)); });
  k.on('score', e => { if (e.scorer === k.p && e.action && e.action.type === 'serve') gain(P(4)); });
  everyTouch(k, () => { const n = sim.attackTempo || 0; if (!armed && sim.tempoUsed) { armed = true; sim.tempoUsed = false; } if (armed && n >= P(5)) { armed = false; sim.tempoUsed = false; for (const q of sim.court()) k.buff(q, 'mOiUR', ['Strength', 'Spirit'], P(6), {max: P(7)}); } });
});
// Nishinoya (After-School): from his {5}nd Ult of a rally on every touch gives him {6} stamina and his next Ult +{7} % DEF Technique (245101126-141).
// It ends at the first net crossing (buff Time 6, TimeValue 1, captures 4 of 4); the skill text says two
half(245101, 'm245101Two', (k, P, sim) => {
  let n = 0, next = false; k.on('turnStart', () => { n = 0; });
  k.on('skillStart', a => { if (!me(k, a) || !a.isUlt) return; n++; if (next) { next = false; k.self('mNoTech', 'DefTech', P(7), {dur: {nc: 1}, replace: true}); } });
  everyTouch(k, () => { if (n >= P(5)) { sim.heal(k.p, P(6), 'Memory'); next = true; } });
});
// Kenma (Sakura): a block or receive skill against a critical touch gives that player a stack, +{2} % Reflex each, up to {3}; the third
// is used up at once for +{6} % Reflex on this touch (235003320-421). Lent for the whole match
half(235003, 'm235003Pers', (k, P, sim) => {
  let lent = false; k.on('turnStart', () => { lent = true; });
  k.on('preAction', lasting(a => {
    if (!lent || (a.type !== 'block' && a.type !== 'receive') || !a.isSkill || !(a.opp && a.opp.crit) || !sim.players.includes(a.actor)) return;
    const q = a.actor, s = Math.min(P(3), (q.st.mPers || 0) + P(1));   // 10 of 10: two stacks before the touch that uses them up
    if (s >= P(4)) { q.st.mPers = 0; sim.removeBuff(q, 'mPers'); k.buff(q, 'mPersNow', 'Reflex', P(6), {dur: {nc: P(7)}, replace: true}); }
    else { q.st.mPers = s; k.buff(q, 'mPers', 'Reflex', P(2) * s, {replace: true}); }
  }));
});
// Akaashi (Blazing Beach): Bokuto in his [Fired Up] state has +{2} % base stats; when it ends everybody gets +{3} % Reflex for {4} net crossings (235202211-226)
half(235202, 'm235202Fire', (k, P, sim) => {
  const hot = q => (q.id === 5201 || q.id === 1704) && q.onCourt && q.st.firedUp === true; let was = false;
  k.aura({stat: 'Basic', val: P(2), who: hot, when: () => k.p.onCourt && sim.isAwakened()});
  const end = () => { if (was) { was = false; for (const q of sim.players) k.buff(q, 'mAkReflex', 'Reflex', P(3), {dur: {nc: P(4)}, replace: true}); } };
  everyTouch(k, () => { const on = sim.isAwakened() && sim.players.some(hot); if (on) was = true; else end(); });
});
// Atsumu (UR): players with Awareness and Reflex both below {1} % have +{2} % ATK and DEF Technique (232707126-131; the text says "or")
half(232707, 'm232707Low', (k, P, sim) => { for (const stat of ['AtkTech', 'DefTech']) k.aura({stat, val: P(2), who: q => q.onCourt && q.sec('Awareness') < P(1) && q.sec('Reflex') < P(1), when: () => k.p.onCourt}); });
// Hirugami (UR): a block of the team with [Immovable Block] gives everybody +{3} % DEF Technique and him another {4} %, {5} net crossings, up to {6} times (222606131-161)
half(222606, 'm222606Wall', (k, P, sim) => {
  let at = -1;
  k.on('preAction', a => { if (a.type !== 'block' || at === sim.ncTotal || !sim.immovable || !(sim.immovable() >= 1)) return; at = sim.ncTotal;
    for (const q of sim.court()) k.buff(q, 'mHiWall', 'DefTech', P(3), {max: P(6), dur: {nc: P(5)}}); k.self('mHiWall2', 'DefTech', P(4), {max: P(6), dur: {nc: P(5)}}); });
});
// Kita (Fireworks Festival): at the team's serve every player with a debuff gets a mark for this rally; his next touch after the serve turns
// it into +{1} % of the matching stat, which lasts two net crossings (215304121-131; captures: 0 of 4 on the serve itself, 15 of 15 on the next touch)
half(215304, 'm215304Next', (k, P, sim) => {
  k.on('preAction', a => { if (a.type === 'serve' && sim.players.includes(a.actor)) for (const q of sim.court()) if (sim.hasDebuff(q)) q.st.mKita = sim.rally; });
  k.on('preAction', lasting(a => { const q = a.actor; if (a.type !== 'serve' && q && q.st && q.st.mKita === sim.rally) { q.st.mKita = -1; k.pb(q, 'mKita', P(1), {dur: {nc: 2}, stackless: true}); } }));
});
// Suna (Fireworks Festival): starting a rally with a debuff gives +{0} % Block for the match, every debuff stack lost +{1} % Quick, up to {2} (225305111-121).
// A debuff on two stats is one debuff (e.m; captures: 9 of 9)
half(225305, 'm225305Debuff', (k, P, sim) => {
  k.on('turnStart', () => { if (sim.hasDebuff(k.p)) k.self('m1', 'Block', P(0), {replace: true}); });
  k.on('debuffLost', e => { if (e.p === k.p) k.self('m2', 'Quick', P(1), {max: P(2), add: e.m}); });
});

// ---------------- SR memories with a condition, so far read only from their text without it. Each has its own rule m<id> (cc), all seen in captures.
const SR = HFH.MEMS_SR = {};
const nextSpike = (k, pct) => { let on = false; return {set() { on = true; }, init() { k.on('preAction', a => { if (on && isSpike(a) && k.sim.players.includes(a.actor)) { on = false; a.bonus.push({ref: a.stat, pct}); } }); k.on('turnStart', () => { on = false; }); }}; };
SR[210004] = (k, P) => { k.self('m1', 'Awareness', P(0)); k.on('action', a => { if (me(k, a) && a.crit) k.self('m2', 'Strength', P(1), {max: P(2)}); }); };
SR[230002] = (k, P) => { k.self('m1', 'Serve', P(0)); if (k.p.specialty.includes('quick')) k.self('m2', 'Serve', P(1)); };
SR[240004] = (k, P) => { const n = nextSpike(k, P(0)); n.init(); k.on('receiveEnd', e => { if (me(k, e.a) && e.quality !== 'BAD') n.set(); }); };
SR[250002] = (k, P) => { k.self('m1', 'Serve', P(0)); k.on('preAction', a => { if (me(k, a) && a.type === 'serve') (a.critBonus = a.critBonus || []).push({ref: 'Serve', pct: P(1)}); }); };
SR[250004] = (k, P) => { const n = nextSpike(k, P(0)); n.init(); k.on('receiveEnd', e => { if (me(k, e.a)) n.set(); }); };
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
  // rule wsBondStay: once started it works on with a member behind the libero or on the bench (table skill 112131111 has no
  // ComeOnPlayer condition; captures 31 of 31 and 8 of 8)
  const s = sim.cc.wsBondStay ? sim.always : sim;
  s.aura({stat: 'Basic', val: P(1), on: q => sim.counter});
  // JP update of 26.11.2026: also Aran and Sugawara (Winter Sports); 4.63.323: in Global only Korai and Hirugami (row 112131121)
  const more = sim.cc.glWinterBond && !sim.debJp ? [5701, 5702] : [5701, 5702, 5703, 5704];
  s.aura({stat: 'Basic', val: P(2), on: q => sim.counter && more.includes(q.id)});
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
  if (s) s.after = () => { const iw = by(sim, 5502); iw.st.inspired = true; iw.st.inspBond = !!sim.cc.pcInspStay; };   // rule pcInspStay: buff 111851121 has no end
};
B[1019] = (sim, P, b) => {
  const s = comboB(sim, b, P(0), 'power', {name: 'Perfect Chemistry'}); if (s) s.after = () => { sim.attackTempo = Math.min(99, (sim.attackTempo || 0) + P(1)); };
  // each stack +P(2) % Awareness for your side, up to P(3) stacks (Oikawa (School Festival)'s kit has its own; this Oikawa has none, unless
  // he counts the stacks of the whole team: sim.tempoOne, K[1201])
  if (!by(sim, 5501)) sim.aura({stat: 'Awareness', val: () => (sim.tempoOne ? 0 : Math.min(P(3), sim.attackTempo || 0) * P(2)), on: q => q.onCourt});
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
  // 4.63.250 (skill 111821111 of the JP tables): the Block bonus is a round buff (111821111, Time 3) and ends with the bond; the
  // [BLOCK SYSTEM] cooldown cut (111821116) and the waiting buff for the serve [Enrage] (111821117) are match buffs (Time 2), which
  // Garena does not take away when a member leaves -> sim.always
  const ts = by(sim, 5301); const bs = ts && ts.skills.find(s => s.slot === 'S2'); if (bs) sim.always.addCdMod(bs, -P(1), 'Bond');
  sim.always.on('action', a => { if (a.type === 'serve' && a.isSkill) sim.oppDebuff('back', 'bSJen', P(3)); });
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
  const give = n => {
    for (const q of sim.players) sim.addBuff(q, 'bJazz', ['Quick', 'Set'], P(1) * n, {replace: true, stackless: true});
    // "Quick Attack-tagged players plus YU NISHINOYA (Jazz) gain an additional P(2) % Set stat" (per Jazz player, like the first part)
    for (const q of sim.players) if (q.specialty.includes('quick') || q.id === 5903) sim.addBuff(q, 'bJazz2', 'Set', P(2) * n, {replace: true, stackless: true});
  };
  const count = () => sim.court().filter(q => [5901, 5902, 5903].includes(q.id)).length;
  // rule jazzHinata: the mark 112281131 lasts one rally and is set by every Jazz player on the court; the bonus for the team is
  // only in Hinata's bond list (round start, on the court). So it follows Hinata: counted anew at every round start while he is
  // on the court, also when Kageyama or Nishinoya is not, and gone in a round he starts off the court or behind the libero.
  // Nishinoya's own list gives him the extra Set: he keeps it for the Jazz players on the court while he is on the court himself
  // (captures: 10 % with two players in 111 of 111 rallies with Hinata behind the libero).
  // With bonds that work from the bench (benchBonds) and with the rule off: as up to 4.63.325.
  if (sim.cc.jazzHinata === false || sim.cc.benchBonds) { sim.on('turnStart', () => give(count())); return; }
  const hi = by(sim, 5901), ny = by(sim, 5903);
  sim.always.on('turnStart', () => {
    if (hi && hi.onCourt) { give(count()); return; }
    for (const q of sim.players) { sim.removeBuff(q, 'bJazz'); sim.removeBuff(q, 'bJazz2'); }
    if (ny && ny.onCourt) sim.addBuff(ny, 'bJazz2', 'Set', P(2) * count(), {replace: true, stackless: true});
  });
};
B[1233] = (sim, P) => { const s = combo(sim, 5902, 5901, P(0), 'quick', {name: 'Freak Quick (Jazz)'}); if (s) { s.before = a => { a.forceCrit = true; a.extra.ignoreBlock = true; }; } };
B[1001] = (sim, P, b) => { const s = comboB(sim, b, P(0), 'quick', {name: 'Freak Quick'}); if (s) s.before = a => { sim.addBuff(a.actor, 'bFQ', 'Awareness', P(1), {dur: {touch: 1}, stackless: true}); a.extra.ignoreBlock = true; a.critStr = (a.critStr || 0) + Math.min(P(3), P(2) / 100 * a.actor.sec('Awareness')); }; };
B[1215] = (sim, P) => { // Term-End
  sim.aura({stat: 'Awareness', val: P(0), on: () => true}); sim.aura({stat: 'Reflex', val: P(0), on: () => true});
  let st = 0; sim.on('receiveEnd', e => { if (e.quality === 'PERFECT') st = Math.min(P(3), st + 1); });
  // rule teStay: the stacks are team buffs 111215121/122, and the table takes them away only when a
  // member COMES ONTO the court (skill 111215131, ToPosition 4), not when one leaves; new stacks need both on the court
  const s = sim.cc.teStay ? sim.always : sim;
  s.on('preAction', a => { if (a.type === 'receive') a.bonus.push({ref: 'Receive', pct: P(1) * st}); if (isSpike(a)) a.bonus.push({ref: a.stat, pct: P(2) * st}); });
  sim.always.on('preAction', a => { if (!sim.flow('teLevRec') || a.type !== 'receive' || !a.actor || !sim.players.includes(a.actor)) return; if (![5801, 5802].every(id => sim.players.some(q => q.id === id && q.onCourt))) return; const bq = sim.specActive('block') || sim.specActive('quick'); if (a.actor.skills.some(x => x.type === 'spike' && (x.sub === 'quick' || (x.alsoSub === 'quick' && bq)))) a.bonus.push({ref: 'Receive', pct: P(4) - 100}); });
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
  // 4.63.250: the [Fortified] stacks are buff 111441131 (Time 2, for the match), given at the start; Garena does not take them away
  // when a bond member leaves, so their Awareness keeps counting (sim.always: not switched off with the bond)
  sim.always.aura({stat: 'Awareness', val: () => (sim.keFort || 0) * P(2), on: q => q === ke});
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
  let aw = false; s.before = a => { if (!(sim.D && sim.D.oldUS)) a.forceCrit = true;   /* JP update of 26.11.2026: the bond spike is always critical (not in Global) */ aw = sim.isAwakened(); if (aw) sim.addBuff(a.actor, 'bUA', 'Power', P(1), {dur: {nc: P(2)}, replace: true, stackless: true}); };
  s.after = () => { if (aw) sim.exitAwakening(); };
};
// 4.63.300 rule uaBondGl: with the Global tables (sim.D.glTab) the bond's buff 111041121 raises Awareness (ModifyTarget 9) for 2 net crossings; JP: Strength
B[1104] = (sim, P, b) => { const s = comboB(sim, b, P(0), 'power', {name: 'Undisputed Ace'}); if (s) s.before = a => { if (sim.cc.uaBondGl && sim.D && sim.D.glTab) sim.addBuff(a.actor, 'bUAaw', 'Awareness', P(1), {dur: {nc: 2}, replace: true, stackless: true}); else a.critStr = (a.critStr || 0) + P(1); }; };
B[1241] = (sim, P) => { // Blazing Beach
  // rule bbBondOne: the round end counts the stacks of the team mark 112411131, which every Blazing Beach player sets but which does
  // not stack: {1} morale, not {1} per player. The skill belongs to Ushijima, who has to be on the court; the others do not matter.
  const us = by(sim, 5204);
  if (sim.cc.bbBondOne) sim.always.on('turnEnd', () => { if (us && us.onCourt) sim.addMorale(Math.min(P(2), P(1))); });
  else sim.on('turnEnd', () => sim.addMorale(Math.min(P(2), P(1) * sim.court().filter(q => [5204, 5205, 5206].includes(q.id)).length)));
  sim.on('awaken', () => { for (const q of sim.players) sim.addBuff(q, 'bBB2', ['AtkTech', 'DefTech'], P(3), {dur: {turn: P(4) + (sim.cc.bbBondTurns ? 0 : 1)}, stackless: true}); });   // 4.63.300 rule bbBondTurns: 3 rallies as buff 112411121-25
};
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
    // rule sfBondNext: "during his next spike": that spike still counts with all stacks, then all of them are gone (skill 112541123)
    if (sim.cc.sfBondNext && a.actor === bo && isSpike(a)) sim.removeBuff(bo, 'bSF3');
    if (SF.includes(a.actor.id) && a.isUlt && bo) { sim.heal(bo, P(2), 'Bond'); sim.addBuff(bo, 'bSF3', 'Power', P(3), {max: P(4) / P(3)}); }
  });
};
B[1259] = (sim, P) => { // Halloween (Tsukishima + Yamaguchi): in the round of SIGNATURE WEAPON Tsukishima's Block +P(0) and his first block keeps the point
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
// Exact values per star step from the game table supportstarupconf (19.12.2026, Emder: hub Team Rating 9 895 below the game).
// The game sends each cheer as star_id = cheer * 100 + star * 10 + step (0x2501; steps 0..5 per star, top x60). Row = step
// (00..05, 10..15, ..., 50..55, 60): [active 1, active 2, deployed basic stats, deployed Team Morale]; the active stats in the
// order of HFH.CHEERS (same stat ids as the table). Cheers with the same numbers share one list (of: cheer -> list).
HFH.CHEER_STEPS = [0, 1, 2, 3, 4, 5, 10, 11, 12, 13, 14, 15, 20, 21, 22, 23, 24, 25, 30, 31, 32, 33, 34, 35, 40, 41, 42, 43, 44, 45, 50, 51, 52, 53, 54, 55, 60];
HFH.CHEER_SID = {rows: [[[11,10,15,3],[12,11,17,3],[14,12,18,3],[15,14,20,3],[16,15,22,3],[18,16,23,3],[19,18,25,3.5],[20,19,26,3.5],[20,20,27,3.5],[21,20,29,3.5],[22,21,30,3.5],[22,22,31,3.5],[23,22,32,4],[24,23,33,4],[24,24,34,4],[25,24,35,4],[26,25,35,4],[26,26,36,4],[27,26,37,4.5],[28,27,38,4.5],[28,28,39,4.5],[29,28,40,4.5],[30,29,41,4.5],[30,30,42,4.5],[31,30,43,5],[32,31,44,5],[32,32,45,5],[33,32,46,5],[34,33,46,5],[34,34,47,5],[35,34,48,5.5],[36,35,49,5.5],[36,36,50,5.5],[37,36,51,5.5],[38,37,51,5.5],[38,38,52,5.5],[39,38,53,6]],[[11,10,15,3],[12,11,17,3],[14,12,18,3],[15,14,20,3],[16,15,22,3],[18,16,23,3],[19,18,25,3.5],[20,19,26,3.5],[20,20,27,3.5],[21,20,29,3.5],[22,21,30,3.5],[22,22,31,3.5],[23,22,32,4],[24,23,33,4],[24,24,35,4],[25,24,35,4],[26,25,35,4],[26,26,36,4],[27,26,37,4.5],[28,27,38,4.5],[28,28,39,4.5],[29,28,40,4.5],[30,29,41,4.5],[30,30,42,4.5],[31,30,43,5],[32,31,44,5],[32,32,45,5],[33,32,46,5],[35,33,46,5],[35,35,47,5],[35,35,48,5.5],[36,35,49,5.5],[36,36,50,5.5],[37,36,51,5.5],[38,37,51,5.5],[38,38,52,5.5],[39,38,53,6]],[[11,10,15,2],[12,11,17,3],[14,12,18,3],[15,14,20,3],[16,15,22,3],[18,16,23,3],[19,18,25,3.5],[20,19,26,3.5],[20,20,27,3.5],[21,20,29,3.5],[22,21,30,3.5],[22,22,31,3.5],[23,22,32,4],[24,23,33,4],[24,24,34,4],[25,24,35,4],[26,25,35,4],[26,26,36,4],[27,26,37,4.5],[28,27,38,4.5],[28,28,39,4.5],[29,28,40,4.5],[30,29,41,4.5],[30,30,42,4.5],[31,30,43,5],[32,31,44,5],[32,32,45,5],[33,32,46,5],[34,33,46,5],[34,34,47,5],[35,34,48,5.5],[36,35,49,5.5],[36,36,50,5.5],[37,36,51,5.5],[38,37,51,5.5],[38,38,52,5.5],[39,38,53,6]],[[8,7,11,2],[9,8,12,2],[10,9,14,2],[11,10,15,2],[12,11,16,2],[13,12,18,2],[14,13,19,2.5],[15,14,20,2.5],[15,15,20,2.5],[16,15,21,2.5],[16,16,22,2.5],[17,16,22,2.5],[17,17,23,3],[18,17,24,3],[18,18,24,3],[19,18,25,3],[19,19,26,3],[20,19,26,3],[20,20,27,3.5],[21,20,28,3.5],[21,21,28,3.5],[22,21,29,3.5],[22,22,30,3.5],[23,22,30,3.5],[23,23,31,4],[24,23,32,4],[24,24,32,4],[25,24,33,4],[25,25,34,4],[26,25,34,4],[26,26,35,4.5],[27,26,36,4.5],[27,27,36,4.5],[28,27,37,4.5],[28,28,38,4.5],[29,28,38,4.5],[29,29,39,5]]],
  of: {'kiyoko-sport': 0, 'yachi-uni': 0, 'aoba': 0, 'shira': 0, 'date': 0, 'takinoue': 0, 'shimada': 0, 'yachi-cheer': 1, 'saeko-cap': 0, 'karasuno': 0, 'inarizaki': 0, 'fukurodani': 0, 'yachi-winter': 0, 'saeko-spring': 1, 'kiyoko-cap': 1, 'kiyoko-uni': 2, 'yachi-sport': 0, 'johzenji': 0, 'akiteru': 3, 'amanai': 3, 'michimiya': 3, 'tashiro': 3, 'uchizawa': 3, 'mori': 3, 'akane': 3, 'alisa': 3, 'nekoma': 0}};
// a cheer's values from the game's star_id (false when the table does not know it)
HFH.cheerSetSid = function (c, sid) {
  const T = HFH.CHEER_SID, g = T.of[c.id], i = HFH.CHEER_STEPS.indexOf(+sid % 100), e = g != null && i >= 0 ? T.rows[g][i] : null;
  if (!e) return false;
  const inf = HFH.cheerInfo(c.id), keys = Object.keys((inf && inf.a) || c.a), a = {};
  a[keys[0]] = e[0]; if (keys[1]) a[keys[1]] = e[1];
  c.a = a; c.d = [e[2], e[3]]; c.sid = +sid; c.stars = Math.max(1, Math.floor((+sid % 100) / 10));
  return true;
};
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
    if (+o.sid > 0 && HFH.cheerSetSid(c, +o.sid)) continue;
    // 19.12.2026: the account import up to 4.63.308 set the stars of the game but kept the 1-star values (Rating Bonus about
    // 11 900 too low on a fully built account): such a cheer gets the values of its stars again
    const one = HFH.CHEER_STARS[(HFH.cheerInfo(c.id) || {}).r], t1 = one && one[1];
    if (t1 && c.stars > 1 && c.d[0] === t1[1][0] && c.d[1] === t1[1][1] && Object.values(c.a).every((v, i) => v === t1[0][i])) HFH.cheerSetStars(c, c.stars);
  }
  def.slots = [0, 1, 2].map(i => { const id = (st.slots || [])[i]; return id && def.list.some(c => c.id === id && c.own) ? id : null; });
  return def;
};
HFH.cheerSetStars = function (c, n) {
  const inf = HFH.cheerInfo(c.id); c.stars = n; delete c.sid;   // stars set by hand: the game's star step no longer holds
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

