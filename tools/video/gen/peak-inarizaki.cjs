// Peak-Team-Video "Inarizaki + Itachiyama: das Winter-Break-Debuff-Team" (Emder 17.12.2026, Builder-Screenshot + YouTube-Video
// eZWOMxTxh6g von Python, der das Team geplant, aber nicht getestet hat).
// Team: Peak-Sim-Teamsuche (tools/peak/gsearch4.js d jp, KEEP = die 7 Karten, Gruppen pot, coachpa, place mit PLACEALL=1, settings, memory,
// libero, spec, bench) -> tools/peak/teamvid/inz/out/def.json. Bild der Aufstellung: Peak-Seite (wiki/img/vidx/peak-inarizaki-lineup.webp).
// Zahlen: tools/peak/teamvid/inz (Abwehr gegen die 8 stärksten JP-Angriffe; out/oA_d.json Pflichtteile, oB_d.json Memories Tier 1/5,
// oC.json Budget/Libero/Fokus/Angriff; probe.js = Stapel, Ballkontakte, Feldzeit). 1.200 Matches je Test, unter 2 Punkten = Rauschen.
// Motor: Peak-Seite mit dem Stand 4.63.307 (Komori WB S2/S3 nehmen 1 Stapel eines zufälligen Debuffs, Sakusa zählt [Tranquil] einmal).
// Die erste Rechnung mit dem Stand davor (25,3 %) ist überholt: jetzt 22,2 % (2.400 Matches) bzw. 21,6 % (4.800 frische Matches).
// Spieltabelle (JP 12.12.): Bond 1210 "Winter Break" zählt nur Tendo, Atsumu und Osamu (Marker 112101161 nur in deren Skill-Listen) = 6 %.
// Aufruf: node tools/video/gen/peak-inarizaki.cjs > tools/video/videos/peak-team-inarizaki-2026-12-17.json
const path = require("path");
const HUB = path.resolve(__dirname, "../../..");
global.window = global; require(path.join(HUB, "wiki/lib/hfh-data.js")); require(path.join(HUB, "wiki/lib/release.js"));
const K = { sak: 5604, kom: 5605, ats: 5602, osa: 5603, kita: 5304, suna: 5305, ten: 5601, kun: 5401, aone: 5203, yam: 6102 };
const N = { sak: "Sakusa", kom: "Komori", ats: "Atsumu", osa: "Osamu", kita: "Kita", suna: "Suna", ten: "Tendo", kun: "Kunimi", aone: "Aone", yam: "Yamaguchi" };
const SUB = { sak: "SP · WINTER BREAK", kom: "SP · WINTER BREAK", ats: "SP · WINTER BREAK", osa: "SP · WINTER BREAK", kita: "SP · FIREWORKS FESTIVAL", suna: "SP · FIREWORKS FESTIVAL", ten: "SP · WINTER BREAK" };
const tok = (k, pos, hl) => ({ side: "L", pos, id: K[k], name: N[k].toUpperCase(), hl: !!hl });
const lineup = (o, hl) => Object.entries(o).map(([pos, k]) => tok(k, +pos, hl && hl.includes(k)));
const C = (x, y, head, text, color, cue, w, extra) => Object.assign({ kind: "chip", x, y, w: w || 840, head, text, color, cue }, extra || {});
const kitaGl = HFH_REL.gl.filter((x) => x.c.includes(K.kita)).sort((a, b) => (a.s < b.s ? -1 : 1))[0];
if (!kitaGl || kitaGl.s.slice(0, 10) !== "2027-01-06") throw new Error("Global-Termin von Kita FF hat sich geändert: Text in Szene 1 anpassen");
for (const k of ["sak", "kom", "suna"]) if (HFH_REL.gl.some((x) => x.c.includes(K[k]))) throw new Error(N[k] + " hat jetzt einen Global-Termin: Text in Szene 1 anpassen");
const scenes = [];
const S = (s) => { scenes.push(s); return s; };

// 1) Titel
S({ say: "Peak Challenge team check: the Winter Break debuff team. SP Sakusa and SP Komori from Itachiyama, together with Inarizaki: Atsumu, Osamu, Kita and Suna, plus Tendo. Sakusa, Komori and Suna are only in Japan so far. Kita from Fireworks Festival comes to Global on January 6. Atsumu, Osamu and Tendo are already on Global.", els: [
  { kind: "big", x: 120, y: 150, lines: ["Peak team check", "Inarizaki", "+ Itachiyama"], size: 88, at: 0.1 },
  { kind: "tag", x: 126, y: 500, text: "The Winter Break debuff team", cue: "the Winter Break debuff team" },
  C(126, 610, "Japan only so far", "Sakusa WB · Komori WB · Suna FF", "r", "Sakusa, Komori and Suna are only", 760, { anim: "up" }),
  C(126, 735, "Global from January 6", "Kita Fireworks Festival", "", "Kita from Fireworks Festival comes", 760, { anim: "up" }),
  C(126, 860, "Already on Global", "Atsumu WB · Osamu WB · Tendo WB", "g", "Atsumu, Osamu and Tendo are already", 760, { anim: "up" }),
  { kind: "card", x: 1150, y: 190, id: K.sak, name: "SAKUSA", sub: SUB.sak, rot: -3, cue: "SP Sakusa" },
  { kind: "card", x: 1480, y: 270, id: K.kom, name: "KOMORI", sub: SUB.kom, rot: 4, cue: "SP Komori" }] });

// 2) Woher die Idee kommt, wie getestet wurde (Motor-Stand 4.63.307: Komori WB S2/S3 + Sakusa-Zählung, Hub PR 206)
S({ focus: true, say: "The idea comes from a video by the YouTuber Python. He planned this team, but he could not test it, because his cards are spread over different accounts. So we tested it. We rebuilt the lineup from the builder in our Peak simulator, as a defense team against the eight strongest attack teams in Japan. Everyone is level eighty, resonance six, with full potentials. Every number in this video is a win rate from twelve hundred matches per test, more than a million matches in total. Differences below two points are noise. One note: Sakusa and Komori are brand new. Our simulator follows the Japanese game tables, including today's fix for how Komori removes debuffs, and a few details are still being checked against real matches.", els: [
  { kind: "tag", x: 120, y: 110, text: "Where the idea comes from · how we tested" },
  C(110, 220, "The idea", "A team plan by the YouTuber Python · planned, never tested", "p", "The idea comes from", 1000),
  C(110, 370, "Our test", "Peak simulator · defense vs the 8 strongest JP attack teams", "b", "So we tested it", 1000),
  C(110, 520, "Builds", "Level 80 · Resonance 6 · full potentials", "", "Everyone is level eighty", 1000),
  C(110, 650, "Numbers", "Win rate · 1,200 matches per test · over 1 million in total", "k", "Every number in this video", 1000),
  C(110, 800, "New cards", "Sim follows the JP game tables · fix of December 17 included · details still open", "r", "One note", 1000),
  { kind: "stamp", x: 1230, y: 420, text: "Under 2 points = noise", cue: "Differences below two points" }] });

// 3) Die drei Ideen des Teams (Quellen: Sakusa S1/S3, Komori S1/S3, Kita S1, Coach Kurosu, Atsumu S1/S3)
S({ focus: true, say: "The plan rests on three ideas, and all three are real. One: debuffs that go on and come off again. Sakusa's first skill puts Germaphobe on everyone whenever a touch is not perfect. Komori's third skill removes one debuff after each touch of a debuffed teammate. And every debuff Sakusa loses gives him one stack of Self-Discipline. Above ten stacks his spike counts as an ultimate and hits with three hundred percent extra power. Two: low awareness, high technique. Coach Kurosu and Kita's Tranquil push awareness down, and Atsumu rewards exactly that: players at thirty percent awareness or less get attack and defense technique. Three: guaranteed criticals. After a set from Komori, a spiker with a debuff always lands a critical. Atsumu's ultimate set does the same for a spiker above sixty percent attack technique.", els: [
  { kind: "tag", x: 120, y: 110, text: "The three ideas behind the team" },
  C(110, 220, "1 · Debuffs on and off", "Sakusa (Skill 1): Germaphobe on everyone after a touch that is not PERFECT", "r", "One: debuffs", 1060),
  C(110, 390, "Komori (Skill 3) · Sakusa (Skill 3)", "Komori removes debuffs · each one lost = 1 Self-Discipline · over 10: spike +300 % Power", "g", "Komori's third skill removes", 1060),
  C(110, 580, "2 · Low Awareness, high Technique", "Kurosu −30 % · Kita Tranquil −10 % per stack · Atsumu (Skill 1): ≤ 30 % Awareness → ATK/DEF Technique", "b", "Two: low awareness", 1060, { icon: "5602_1" }),
  C(110, 790, "3 · Guaranteed criticals", "Komori (Skill 1): spiker with a debuff · Atsumu (Skill 3): spiker over 60 % ATK Technique", "p", "Three: guaranteed criticals", 1060, { icon: "5602_3" }),
  { kind: "card", x: 1250, y: 200, id: K.ats, name: "ATSUMU", sub: SUB.ats, rot: -3, cue: "Atsumu rewards" },
  { kind: "card", x: 1570, y: 260, id: K.kita, name: "KITA", sub: SUB.kita, rot: 3, cue: "Kita's Tranquil" }] });

// 4) Die Aufstellung (Bild aus dem Simulator)
S({ say: "Here is the lineup our team search found, as the Peak simulator shows it. Atsumu sets. Sakusa and Kita are the wing spikers, Tendo and Suna the middles, Osamu is the opposite. Komori is the libero, and the coach is Kurosu. On the bench sit Kunimi from Sports Festival, Aone from Blazing Beach and Yamaguchi from Halloween. Nobody is subbed in: they are there for their bench effects. The lineup specialty is quick.", els: [
  { kind: "tag", x: 120, y: 110, text: "The lineup · Peak simulator" },
  { kind: "photo", x: 110, y: 210, w: 1090, h: 700, src: "vidx/peak-inarizaki-lineup.webp", label: "PEAK SIMULATOR · LINEUP", rot: -1, at: 0.2 },
  C(1270, 210, "Setter", "Atsumu WB", "", "Atsumu sets", 560),
  C(1270, 330, "Wings · Middles · Opposite", "Sakusa, Kita · Tendo, Suna · Osamu", "b", "Sakusa and Kita are the wing spikers", 560),
  C(1270, 490, "Libero · Coach", "Komori WB · Kurosu", "p", "Komori is the libero", 560),
  C(1270, 620, "Bench (never subbed in)", "Kunimi SpF · Aone BB · Yamaguchi Halloween", "g", "On the bench", 560),
  { kind: "stamp", x: 1290, y: 850, text: "Specialty: Quick", cue: "The lineup specialty is quick" }] });
const START = { 1: "sak", 2: "ten", 3: "ats", 4: "kita", 5: "osa", 6: "suna" };
const S0 = { 1: "sak", 2: "ten", 3: "ats", 4: "kita", 5: "osa", 6: "kom" };
const R1 = { 1: "ten", 2: "ats", 3: "kita", 4: "osa", 5: "kom", 6: "sak" };
const R2 = { 1: "ats", 2: "kita", 3: "osa", 4: "suna", 5: "sak", 6: "kom" };
const R3 = { 1: "kita", 2: "osa", 3: "suna", 4: "sak", 5: "kom", 6: "ats" };

// 5) Reihenfolge aus dem Screenshot gegen die gefundene (oC.json team:start 9,7 % / base 22,2 %, je 2.400 Matches, gleiche Seeds;
//    nur Reihenfolge 10,8 %, nur Builds 14,4 %; probe.js: Komori auf dem Feld 80 -> 99 %, Sakusa 12,5 -> 22,1 Kontakte, kritisch 76 -> 96 %)
const SHOT = { 1: "sak", 2: "ats", 3: "suna", 4: "osa", 5: "kita", 6: "ten" };
S({ say: "The seven cards are the ones from the builder screenshot, but the order is new. In the screenshot, Atsumu starts on two, Suna on three, Osamu on four, Kita on five and Tendo on six. As a defense, that lineup wins ten percent. Our search tried all seven hundred and twenty orders together with the builds. The best one keeps Sakusa on one, then Tendo, Atsumu, Kita, Osamu, and Suna on six. It wins twenty-two percent. The new order alone is worth one point, the build changes alone five, both together twelve. Why? In the old order Komori is on the court in only eighty percent of the rallies, and many balls go to Suna and to Kita, who can never land a critical. In the new order Komori plays practically every rally. Sakusa gets twenty-two touches per match instead of twelve, and ninety-six percent of them are critical instead of seventy-six.", els: [
  { kind: "tag", x: 120, y: 110, text: "Screenshot order vs. the order we found" },
  { kind: "court", x: 110, y: 260, left: "SCREENSHOT", right: " ", tokens: lineup(SHOT), steps: [
    { cue: "The best one keeps", tokens: lineup(START, ["ten", "ats", "kita", "osa", "suna"]) },
    { cue: "In the new order Komori plays", tokens: lineup(S0, ["kom", "sak"]) }], at: 0.2 },
  C(1170, 220, "Screenshot order", "10 % wins as a defense", "r", "that lineup wins ten percent", 660),
  C(1170, 350, "Our order + builds", "22 % · order alone +1 · builds alone +5", "g", "It wins twenty-two percent", 660),
  C(1170, 520, "Komori on the court", "80 % → 99 % of the rallies", "p", "In the old order Komori", 660),
  C(1170, 650, "Sakusa per match", "12 → 22 touches · critical 76 % → 96 %", "b", "Sakusa gets twenty-two touches", 660),
  { kind: "stamp", x: 1200, y: 850, text: "720 orders tested", cue: "all seven hundred and twenty orders" }] });

// 6) Start: wer wo steht und was im ersten Ballwechsel passiert (Bond 1210, Kita S1 + R4; probe.js: Kita R4 13,4 Stapel, Kita R2 4,6)
S({ say: "What happens at the start. A defense receives first. In the back row stand Sakusa on one, Osamu on five, and Komori, who comes in for Suna on six. In front: Tendo, Atsumu and Kita. The twins start in different rows, and for that the Winter Break bond gives both of them thirty percent strength. Kita enters with five stacks of Tranquil for everyone, Sakusa adds Germaphobe, and Komori starts removing debuffs, one stack at a time. When the first rally ends, Kita's resonance four clears every debuff on your side at once. Each debuff stack Sakusa loses is one stack of Self-Discipline. With Kita at resonance four he ends the first rally with thirteen stacks, without it with five.", els: [
  { kind: "tag", x: 120, y: 110, text: "The start · first rally", icon: "5304_1" },
  { kind: "court", x: 110, y: 260, left: "DEFENSE", right: " ", tokens: lineup(START), steps: [
    { cue: "In the back row stand", tokens: lineup(S0, ["sak", "osa", "kom"]) },
    { cue: "In front: Tendo", tokens: lineup(S0, ["ten", "ats", "kita"]) },
    { cue: "The twins start", tokens: lineup(S0, ["ats", "osa"]) },
    { cue: "Kita enters", tokens: lineup(S0, ["kita", "sak", "kom"]) }], at: 0.2 },
  C(1170, 220, "Back row", "Sakusa 1 · Komori (for Suna) 6 · Osamu 5", "", "In the back row stand", 660),
  C(1170, 370, "Bond · Winter Break", "Twins in different rows: Strength +30 % each", "b", "The twins start", 660),
  C(1170, 520, "Kita (Skill 1) · Sakusa (Skill 1)", "5 stacks of Tranquil + Germaphobe on everyone", "r", "Kita enters", 660),
  C(1170, 670, "Kita (Resonance 4)", "End of rally 1: all debuffs cleared", "g", "Kita's resonance four clears", 660),
  { kind: "stamp", x: 1200, y: 850, text: "13 stacks after rally 1", cue: "thirteen stacks" }] });

// 7) Libero + Rotation (wiki/lib/engine.js applyLibero: nur Pos 5/6, Rolle MB; probe.js Feldzeit Komori 99 %, Tendo 75 %, Suna 26 %)
S({ say: "Now the libero and the rotation. Komori may only stand on five or six, and he always comes in for a middle blocker. At the start that is Suna on six. Every time you win the serve back, everyone moves one spot. After the first rotation Komori slides to five and stays. After the second, Suna comes back in at the net on four, and Komori goes straight back in for Tendo on six. One more rotation and he is on five again. A Peak set only goes to five points, about seven rallies. So Komori is on the court in practically every rally, Tendo in three of four, and Suna in only one of four. Remember that for later.", els: [
  { kind: "tag", x: 120, y: 110, text: "Rotation and the libero" },
  { kind: "court", x: 110, y: 260, left: "DEFENSE", right: " ", tokens: lineup(START), steps: [
    { cue: "At the start that is Suna", tokens: lineup(S0, ["kom"]) },
    { cue: "After the first rotation", tokens: lineup(R1, ["kom"]) },
    { cue: "After the second", tokens: lineup(R2, ["suna", "kom"]) },
    { cue: "One more rotation", tokens: lineup(R3, ["kom"]) }], at: 0.2 },
  C(1170, 220, "Libero rule", "Only on 5 or 6 · always for a middle", "p", "Komori may only stand", 660),
  C(1170, 370, "Rotation 1", "Komori slides 6 → 5 and stays", "", "After the first rotation", 660),
  C(1170, 490, "Rotation 2", "Suna back on 4 · Komori in for Tendo on 6", "b", "After the second", 660),
  C(1170, 640, "On the court", "Komori 99 % · Tendo 75 % · Suna 26 % of rallies", "k", "So Komori is on the court", 660),
  { kind: "stamp", x: 1200, y: 850, text: "A set = about 7 rallies", cue: "about seven rallies" }] });

// 8) Reicht ein Satz bis 5? (probe.js, 320 Matches: Stapel nach Ballwechsel 1/2/3 = 13,4/17,6/22,0, Höchstwert im Mittel 38; Kontakte, Anteil kritisch)
S({ focus: true, say: "Is a set to five long enough for a stacking team? Yes. After the first rally Sakusa holds thirteen stacks of Self-Discipline, after the second eighteen, after the third twenty-two, and by the end of the set thirty-eight on average. He passed ten and twenty stacks in every single match we tracked. Above ten, his spike counts as an ultimate with three hundred percent extra power. Above twenty, his third skill adds six thousand power attack. The guaranteed criticals work too: ninety-six percent of Sakusa's touches are critical, ninety-seven for Komori, ninety-nine for Suna, eighty-nine for Osamu. Kita never crits: his first skill forbids it. And the ball goes where it should: Sakusa takes twenty-two of the team's forty-eight touches per match. So the engine runs. The open question is how much it wins.", els: [
  { kind: "tag", x: 120, y: 110, text: "Is a set to 5 long enough?" },
  { kind: "card", x: 1420, y: 150, id: K.sak, name: "SAKUSA", sub: SUB.sak, rot: 3, at: 0.2 },
  C(110, 230, "Self-Discipline (Sakusa, Skill 3)", "Rally 1: 13 stacks · Rally 2: 18 · Rally 3: 22 · end of the set: 38", "g", "After the first rally Sakusa holds", 1150),
  C(110, 400, "Over 10 and over 20 stacks", "In 100 % of 320 tracked matches · over 10: spike +300 % · over 20: Power ATK +6,000", "", "He passed ten and twenty", 1150),
  C(110, 570, "Critical touches", "Sakusa 96 % · Komori 97 % · Suna 99 % · Osamu 89 % · Kita 0 %", "p", "The guaranteed criticals work", 1150),
  C(110, 740, "Touches per match", "Sakusa 22 of 48 · Komori 8 · Atsumu 7 · Osamu 4 · Tendo 3 · Suna 3 · Kita 1", "b", "And the ball goes where it should", 1150),
  { kind: "stamp", x: 1330, y: 880, text: "The engine runs", cue: "So the engine runs" }] });

// 9–15) Je Spieler: Memory + Potentials + Test Tier 1 / Tier 5 (oB_d.json, 1.200 Matches je Zeile, Basis 22,2 %)
const P = (k, mem, s4, s2, main, say, test, extra) => S({ focus: true, say, els: [
  { kind: "tag", x: 120, y: 110, text: `${N[k]} · his build` },
  { kind: "card", x: 1400, y: 150, id: K[k], name: N[k].toUpperCase(), sub: SUB[k], rot: 3, at: 0.2 },
  { kind: "photo", x: 1340, y: 705, w: 440, h: 265, src: `mem/${mem[0]}.webp`, label: "MEMORY", rot: -2, cue: mem[2] },
  C(110, 230, `Memory · ${mem[1]}`, mem[3], "p", mem[2], 1100),
  C(110, 440, `Potentials · 4× ${s4[0]}`, s4[1], "g", s4[2], 1100),
  C(110, 620, `2× ${s2[0]} · main stats`, `${s2[1]} · ${main}`, "b", s2[2], 1100),
  C(110, 810, test[0], test[1], "k", test[2], 1100, { keep: true }),
  ...(extra || [])] });
P("sak", [215604, "his own (Winter Break)", "his own memory", "With a debuff: Receive +30 % · each debuff received: Power ATK +3 %, up to 15×"],
  ["Forceful Guard", "Spirit +15 % · after a critical receive: next action +20 %", "four pieces of Forceful Guard"], ["Assist Receive", "Receive +15 %", "two pieces of Assist Receive"], "Block, Strength, Reflex, Power",
  "Player by player, starting with Sakusa. He is the whole attack: almost every second touch of the team is his. He wears his own memory: more receive while he has a debuff, and three percent power attack every time he receives a debuff, up to fifteen times. In this team that is full after the first rally. Potentials: four pieces of Forceful Guard. That gives spirit, and after every critical receive his next action is twenty percent stronger. Add two pieces of Assist Receive, and power on slot six. Power Rise or Power Vibe as the four-piece set are just as good. Without potentials the team loses eight points. The memory test: without any memory the team loses eight and a half points, the biggest memory effect in this team. His own memory and Tanaka's from Sakura are equally good. Tier one instead of tier five costs almost two points. Kita's memory on Sakusa, an idea from the original video, is four points worse.",
  ["Memory test · Tier 1 vs Tier 5", "No memory −8.5 · own = Tanaka Sakura · Tier 1: −2 · Kita's memory −4", "The memory test"]);
P("kom", [242513, "normal Komori (UR card)", "the memory of the normal Komori card", "Receive +24 % · receive skill used → that player +2 stamina, +15 % Power/Quick ATK"],
  ["Precise Set", "Set power +15 % of Set", "four pieces of Precise Set"], ["Precise Serve", "Set +15 %", "two of Precise Serve"], "Set, Strength, Block, ATK Technique",
  "Komori is the second half of the engine. The search gave him the memory of the normal Komori card: every teammate who uses a receive skill gets stamina back and fifteen percent power or quick attack. But the closer test shows that the choice hardly matters. His own SP memory and even an SR libero memory are only about one point behind, and tier one is exactly as good as tier five. What matters is that he has one at all: no memory costs six points. Potentials: Komori sets a lot in this team, his first and fourth skill are sets. So he takes four pieces of Precise Set and two of Precise Serve, with set as the main stat. Without potentials the team loses two and a half points.",
  ["Memory test · Tier 1 vs Tier 5", "Tier 1 = Tier 5 · own SP memory −1 · SR memory −1 · no memory −6", "But the closer test"]);
P("kita", [215304, "his own (Fireworks Festival)", "his own memory", "Receive +24 % · your serve: debuffed players' next touch +60 % power"],
  ["Supreme Receive", "Receive vs quick spikes +30 % of Receive", "Supreme Receive"], ["Assist Receive", "Receive +15 %", "Assist Receive"], "Receive (I, IV, VI), Strength",
  "Kita touches the ball about once per match, and he can never crit. He is here for his resonance four: it clears all debuffs after the first rally, which hands Sakusa his first big batch of stacks. It also drops your team's awareness to zero and adds sixty percent strength while he is on the court. He wears his own memory, with Supreme Receive and Assist Receive and receive main stats. But the memory test is flat: every wing spiker memory we tried, at tier one or tier five, lands within one point, and so does no memory at all. Potentials are worth less than one point. So put nothing rare on Kita. Just get him to resonance four: below that the team loses eight to ten points.",
  ["Memory test · Tier 1 vs Tier 5", "All within 1 point, even no memory · noise", "the memory test is flat"],
  [{ kind: "stamp", x: 820, y: 85, text: "Resonance 4 is his job", cue: "He is here for his resonance four" }]);
P("ats", [235602, "his own (Winter Break)", "his own Winter Break memory", "Set +24 % · Awareness ≤ 50 %: base stats +7 % · ≤ 30 %: Power/Quick ATK +10 %"],
  ["Precise Set", "Set power +15 % of Set", "Precise Set"], ["Precise Serve", "Set +15 %", "Precise Serve"], "Set, Strength, Block, ATK Technique",
  "Atsumu sets, and his resonance four is the big technique buff: players above forty percent attack technique get thirty-five percent more attack technique and twenty-five defense technique. For the memory, the search took Sugawara's from After-School. In the closer test his own Winter Break memory comes out two points ahead, at tier one and at tier five alike. It rewards low awareness, and this whole team plays at low awareness. Two points is right at the noise line, so take his own, and tier one is enough. Without any memory the team loses one point. Potentials are the same story: Precise Set and Precise Serve, but without them the team loses only one point. What counts is the resonance: at resonance two the team loses five points, at resonance one seven. Resonance four is enough.",
  ["Memory test · Tier 1 vs Tier 5", "His own +2 (Tier 1 = Tier 5) · Sugawara AS 0 · none −1 · Akaashi −1", "In the closer test"],
  [{ kind: "stamp", x: 820, y: 85, text: "R4: ATK Technique +35 %", cue: "thirty-five percent more attack technique" }]);
P("osa", [255603, "his own (Winter Break)", "His own memory", "Quick ATK +24 % · Strength +2 % per set of your team, up to 15×"],
  ["Sharp Sense", "Awareness +15 % · stronger quick criticals", "Sharp Sense"], ["Rapid Quick Attack", "Quick ATK +15 %", "Rapid Quick Attack"], "Quick, Strength, Spirit, ATK Technique",
  "Osamu is the quiet one. As a defense in a set to five he touches the ball only four times per match. His own memory, any other memory, no memory at all: the sim cannot tell them apart. His potentials do count: Sharp Sense and Rapid Quick Attack are worth three and a half points, and resonance one instead of six costs four. And replacing him with Suzuki, a normal N card, costs four points. So Osamu is worth about four points to this team. He is the last card in line for resources, but not a free one.",
  ["Memory test · Tier 1 vs Tier 5", "Every memory and no memory within about 1 point · noise", "any other memory"],
  [{ kind: "stamp", x: 820, y: 85, text: "4 touches per match", cue: "only four times per match" }]);
P("ten", [225103, "Aone (After-School)", "Aone's After-School block memory", "Block +24 % · Block ultimate: ATK/DEF Technique +10 %, up to 2×"],
  ["Forceful Guard", "Spirit +15 % · after a critical block, next action +20 %", "Forceful Guard"], ["Precise Block", "Block +15 %", "Precise Block"], "Block, Strength, Spirit, DEF Technique",
  "Tendo is on the court in three of four rallies, and the Winter Break bond makes his first touch each turn critical. He wears Aone's After-School block memory. But everything is within half a point: his own memory, SR memories, tier one or five, even none. His potentials, Forceful Guard and Precise Block, show no measurable effect either. The resonance does: below resonance four the team loses four points. Kuroo from Fireworks Festival in his place is only one point behind.",
  ["Memory test · Tier 1 vs Tier 5", "Aone AS = his own = SR memories = none · within 0.5 points", "But everything is within half a point"]);
P("suna", [225305, "his own (Fireworks Festival)", "His own memory", "With a debuff: Block +30 % · each debuff lost: Quick ATK +4 %, up to 10×"],
  ["Sharp Sense", "Awareness +15 % · stronger quick criticals", "Potentials are worth three points"], ["Rapid Quick Attack", "Quick ATK +15 %", "Potentials are worth three points"], "Quick, Strength, Spirit, ATK Technique",
  "Suna is the weakest piece. Komori replaces him first, so he plays only one rally in four, with fewer than three touches per match. His own memory, other memories, no memory: no difference. Potentials are worth three points, and resonance below four costs two to four. And here is the uncomfortable result: Kuroo from Fireworks Festival in Suna's spot is three and a half points better, and the normal UR Hirugami almost three. Suna is not on Global yet anyway, so that is the easiest swap in the team.",
  ["Memory test · Tier 1 vs Tier 5", "Every memory and no memory within 1 point · noise", "other memories"],
  [{ kind: "stamp", x: 820, y: 85, text: "Kuroo FF: +3.5 points", cue: "Kuroo from Fireworks Festival in Suna's spot" }]);

// 16) Coach (oA_d.json coach:*, je 1.200 Matches; Washijo mit 2.400: −3,0) + Positional Advantages aus der Suche
S({ focus: true, say: "The coach. The original video calls Kurosu massive for this team, and the sim agrees that he is the best choice. He fits the theme: thirty percent less awareness, which is exactly what Atsumu wants, thirty percent strength, and extra touch power above forty percent attack technique. Yamiji, Nekomata and Washijo land two and a half to three points behind, Irihata almost four, and Ukai six. So Kurosu helps, but a different coach does not break the team. The search also set his positional advantages. Three of the five go to the wing spikers, which means Sakusa: attack technique, more attack every time the ball crosses the net, and strength for the next spiker after a receive.", els: [
  { kind: "tag", x: 120, y: 110, text: "Coach and positional advantages" },
  { kind: "img", x: 1480, y: 170, src: "coach/7.webp", size: 300, at: 0.2 },
  C(110, 220, "Kurosu · best coach here", "Awareness −30 % · Strength +30 % · touch power +50 % above 40 % ATK Technique", "g", "He fits the theme", 1200),
  C(110, 390, "2.5 to 3 points behind", "Yamiji · Nekomata · Washijo · Oiwake", "b", "Yamiji, Nekomata and Washijo", 1200),
  C(110, 520, "Worse", "Irihata −4 · Takeda −4 · Ukai −6", "r", "Irihata almost four", 1200),
  C(110, 650, "Positional advantages · 3× Wing Spiker", "ATK Technique +11 % · Power ATK +11 % per net crossing · after a receive: spiker Strength +11 %", "", "Three of the five", 1200),
  C(110, 820, "2× Setter", "Set → spiker ATK Technique and attack +11 % · stamina", "k", "strength for the next spiker", 1200)] });

// 17) Bank (oA_d.json bench:*; Kunimi SpF R4 "in the formation" + R2 "on the bench"; Yamaguchi Halloween R2 "can be from the bench")
S({ focus: true, say: "The bench. Nobody gets subbed in, but two bench players matter. Kunimi from Sports Festival: his resonance four gives the whole team five percent base stats just for being in the formation, and from the bench his resonance two gives everyone eight stamina back at the end of every rally. Without Kunimi the team loses four points. Yamaguchi from Halloween: while his serve skill is ready, even on the bench, everyone gets ten percent attack and defense technique. Without him the team loses almost three points. Aone from Blazing Beach shows nothing measurable. With an empty bench the team loses six points.", els: [
  { kind: "tag", x: 120, y: 110, text: "The bench" },
  { kind: "card", x: 1420, y: 150, id: K.kun, name: "KUNIMI", sub: "SP · SPORTS FESTIVAL", rot: 3, at: 0.2 },
  C(110, 220, "Kunimi SpF · Resonance 4 and 2", "In the formation: base stats +5 % · on the bench: +8 stamina after every rally", "g", "Kunimi from Sports Festival", 1150),
  C(110, 390, "Without Kunimi", "−4 points", "r", "Without Kunimi", 1150),
  C(110, 520, "Yamaguchi Halloween · Resonance 2", "Serve skill ready (also on the bench): team ATK/DEF Technique +10 %", "g", "Yamaguchi from Halloween", 1150),
  C(110, 690, "Without Yamaguchi · without Aone BB", "−3 points · nothing measurable", "k", "Without him the team loses", 1150),
  C(110, 820, "Empty bench", "−6 points", "r", "With an empty bench", 1150)] });

// 18) Resonanz-Fokus (oA_d.json r:<id>:R1/R2/R4, rall:*; oC.json core6:restR4 −1,8 / coreR4:rest6 −6,5)
S({ focus: true, say: "Resonance: who first? We dropped one player at a time and left everyone else at six. Sakusa is the big one: resonance one costs seventeen points, resonance two twelve, and even resonance four still four. Komori: twelve points at resonance one, six at two, two at four. Then Kita: almost ten points at resonance one and eight at two, because without his resonance four Sakusa starts with five stacks instead of thirteen. Atsumu: seven points at one, five at two. For Kita and Atsumu, resonance four is the same as six. Tendo, Osamu and Suna lose three to four points at resonance one. The check: Sakusa and Komori at six with everyone else at four is two points behind the full team, which is inside the noise. Everyone at four loses seven points, and with everyone at two the team wins almost nothing.", els: [
  { kind: "tag", x: 120, y: 110, text: "Resonance: who first?" },
  C(110, 220, "1 · Sakusa WB", "R1 −17 · R2 −12 · R4 −4 · wants R6", "r", "Sakusa is the big one"),
  C(110, 370, "2 · Komori WB", "R1 −12 · R2 −6 · R4 −2", "r", "Komori: twelve points"),
  C(110, 520, "3 · Kita FF", "R1 −10 · R2 −8 · R4 = full", "", "Then Kita"),
  C(110, 670, "4 · Atsumu WB", "R1 −7 · R2 −5 · R4 = full", "", "Atsumu: seven points"),
  C(110, 820, "5 · Tendo · Osamu · Suna", "R1 −3 to −4 · R4 about full", "b", "Tendo, Osamu and Suna"),
  C(1010, 220, "Sakusa + Komori R6 · rest R4", "−2 points (noise)", "g", "The check", 820),
  C(1010, 370, "Everyone R4", "−7 points", "r", "Everyone at four", 820),
  { kind: "stamp", x: 1060, y: 600, text: "Two at R6, the rest at R4", cue: "inside the noise" }] });

// 19) Potentials nach Wichtigkeit (oA_d.json p:<id>:none/lvl6; oC.json pot:onlycore −7,3, pot:all6 −3,5)
S({ focus: true, say: "Potentials, by importance. Without potentials on Sakusa the team loses eight points. Osamu and Suna, the two quick spikers, cost three to four points each, Komori two and a half. Atsumu and Kita about one point, Tendo nothing. Is level six enough? Almost: with every potential at level six the team loses three and a half points, and most of that comes from Sakusa and Osamu, about two points each. Everyone else is fine at level six. And do not skip the small ones: if only Sakusa and Komori have potentials, the team is seven points down.", els: [
  { kind: "tag", x: 120, y: 110, text: "Potentials by importance" },
  C(110, 220, "1 · Sakusa", "No potentials: −8 points · level 6: −2", "r", "Without potentials on Sakusa"),
  C(110, 350, "2 · Osamu · Suna", "−3.5 / −3 points · Osamu level 6: −2", "", "Osamu and Suna"),
  C(110, 480, "3 · Komori", "−2.5 points", "", "Komori two and a half"),
  C(110, 610, "4 · Atsumu · Kita", "about −1 point", "b", "Atsumu and Kita about one"),
  C(110, 740, "5 · Tendo", "no measurable loss", "k", "Tendo nothing"),
  C(1010, 220, "Everything at level 6", "−3.5 points", "", "with every potential at level six", 820),
  C(1010, 350, "Only Sakusa + Komori have potentials", "−7 points", "r", "if only Sakusa and Komori", 820),
  { kind: "stamp", x: 1080, y: 560, text: "Level 12: Sakusa first", cue: "Everyone else is fine at level six" }] });

// 20) Bonds (oA_d.json b:star1 −1,6 / b:star3 +0,2) + Korrektur Winter-Break-Bond (JP-Tabelle trammel 1210 -> Marker 112101161)
S({ focus: true, say: "Bonds. The team runs four: Winter Break for Tendo and the twins, Strongest High School Twins, Fireworks Festival for Kita and Suna, and the second Winter Break bond of Sakusa and Komori. With all bonds at three stars instead of five the sim shows no difference, and at one star less than two points. So bonds come last. One correction to the original video. The Winter Break bond gives two percent attack and defense technique for every Winter Break player on your court, and the video counts five players for ten percent. In the Japanese game tables only Tendo, Atsumu and Osamu carry that marker. Sakusa and Komori have their own bond. So it is six percent, not ten.", els: [
  { kind: "tag", x: 120, y: 110, text: "Bond levels" },
  C(110, 220, "Winter Break", "Tendo + Atsumu + Osamu", "b", "Winter Break for Tendo"),
  C(110, 350, "Strongest High School Twins", "Atsumu + Osamu", "", "Strongest High School Twins"),
  C(110, 480, "Fireworks Festival", "Kita + Suna", "p", "Fireworks Festival for Kita"),
  C(110, 610, "Winter Break (Itachiyama)", "Sakusa + Komori", "b", "the second Winter Break bond"),
  C(1010, 220, "3 stars / 1 star", "no difference / under 2 points", "k", "With all bonds at three stars", 820),
  C(1010, 400, "Winter Break bond · game table", "Counts Tendo, Atsumu, Osamu only: 3 × 2 % = 6 %", "g", "In the Japanese game tables", 820),
  { kind: "stamp", x: 1080, y: 640, text: "6 %, not 10 %", cue: "So it is six percent" }] });

// 21) Libero (oC.json li:*; oA_d.json lifor:*; probe.js mit Komi ScF: Stapel bleiben bei 13, Sakusa 8,3 Kontakte, 36 % kritisch)
S({ focus: true, say: "The libero is not a choice in this team: it has to be SP Komori. With Komi from School Festival, Nishinoya from Jazz or Yaku from Fireworks Festival the team wins between two and four percent, the same as with no libero at all. The reason: without Komori, Sakusa's stacks freeze at thirteen after the first rally, so he almost never passes twenty. He gets eight touches per match instead of twenty-two, and only a third of them are critical. Komori's own resonance matters too: resonance one costs twelve points, resonance two six, resonance four two. And he has to come in for the middles. Set him to replace the opposite, and the team loses seventeen points.", els: [
  { kind: "tag", x: 120, y: 110, text: "Libero: low and high investment" },
  { kind: "card", x: 1420, y: 150, id: K.kom, name: "KOMORI", sub: SUB.kom, rot: 3, at: 0.2 },
  C(110, 230, "Komori WB", "R6: 22 % · R4 −2 · R2 −6 · R1 −12", "g", "it has to be SP Komori", 1150),
  C(110, 380, "Komi ScF · Nishinoya Jazz · Yaku FF", "2 to 4 % wins · same as no libero", "r", "With Komi from School Festival", 1150),
  C(110, 530, "Without Komori", "Sakusa: stacks stop at 13 · 8 touches instead of 22 · 36 % critical", "k", "The reason", 1150),
  C(110, 700, "Who he replaces", "The middles (Suna first, then Tendo) · for the opposite: −17", "p", "he has to come in for the middles", 1150)] });

// 22) Budget (oC.json bud:*, je 1.200 Matches; oCombo.json Suna>Hirugami UR + Kita>Bokuto ScF 36,6 %, Suna>Kuroo FF + Kita>Bokuto ScF 36,3 %)
S({ focus: true, say: "Budget: what if a card is missing? Sakusa and Komori cannot be replaced: the best substitutes for Sakusa lose twelve points. For Atsumu, Sugawara from Winter Sports is almost as good, less than two points behind, but Kenma from Term-End loses ten. For Tendo, Kuroo from Fireworks Festival is one point behind. For Osamu, the best replacement is Suzuki, a normal N card, four points behind. Suna is the weak spot: Kuroo from Fireworks Festival in his place is three and a half points better, and the normal UR Hirugami almost three. And Kita? Bokuto from School Festival in his spot is seven points better. With both swaps, Hirugami for Suna and Bokuto for Kita, the team jumps to thirty-six percent.", els: [
  { kind: "tag", x: 120, y: 110, text: "Budget: one card missing" },
  C(110, 220, "No Sakusa WB / no Komori WB", "no replacement · −12 points or worse", "r", "Sakusa and Komori cannot be replaced"),
  C(110, 370, "No Atsumu WB", "Sugawara Winter Sports −1.6 · Kenma TE −10", "", "For Atsumu"),
  C(110, 500, "No Tendo WB", "Kuroo FF −1 · Hirugami Winter Sports −2", "b", "For Tendo"),
  C(110, 630, "No Osamu WB", "Suzuki (N) −4 · Daichi School Flag −5", "b", "For Osamu"),
  C(1010, 220, "No Suna FF", "Kuroo FF +3.5 · Hirugami (UR) +3", "g", "Suna is the weak spot", 820),
  C(1010, 350, "No Kita FF", "Bokuto ScF +7 · Aran Winter Sports −5", "g", "And Kita?", 820),
  C(1010, 500, "Both swaps", "Hirugami for Suna + Bokuto ScF for Kita: 36 %", "", "With both swaps", 820),
  { kind: "stamp", x: 1080, y: 700, text: "22 % → 36 %", cue: "thirty-six percent" }] });

// 23) Konter / Specialty (oA_d.json spec:*, base po 15 25 17 41 16 20 22 22; Tags Quick 4, Receive 3, Power 2, Block 2)
S({ focus: true, say: "Counters. A lineup specialty needs four matching tags. This team has four quick tags, three receive, two power and two block. So quick is the only specialty it can run. Every other setting falls back to the same result, and auto switch does not help. Quick beats block lineups, but receive lineups beat quick. Against the eight strongest attacks in Japan, the best match-up is the Atsumu quick attack with Kuroo from Fireworks Festival: forty-one percent. The worst are the Atsumu and Hinata quick attack, the quick attack with Konoha and Kuroo School Flag, and the Bokuto and Oikawa School Festival attack: fifteen to seventeen percent.", els: [
  { kind: "tag", x: 120, y: 110, text: "Counters · lineup specialty" },
  C(110, 220, "Tags in this lineup", "Quick 4 · Receive 3 · Power 2 · Block 2", "", "This team has four quick tags", 1000),
  C(110, 370, "Specialty", "Quick is the only one possible · auto switch: no gain", "b", "So quick is the only specialty", 1000),
  C(110, 530, "Best match-up", "Atsumu WB quick attack with Kuroo FF · 41 %", "g", "the best match-up", 1000),
  C(110, 680, "Worst match-ups · 15 to 17 %", "Atsumu WB + Hinata Sakura · Konoha ScF + Kuroo Flag · Bokuto ScF + Oikawa ScF", "r", "The worst are", 1000),
  { kind: "stamp", x: 1250, y: 420, text: "Quick < Receive", cue: "receive lineups beat quick" }] });

// 24) Dieselben Karten als Angriff (gsearch4 a jp, GRP place mit PLACEALL, settings, spec, libero -> out/atk.json, search_atk.log;
//     oAtk.json: Angriffs-Reihenfolge 31,0 / 30,5 % (je 2.400 Matches, zwei Seed-Sätze), Abwehr-Reihenfolge als Angriff 28,2 / 28,4 %;
//     oC.json atk:start 22,5 %; je Gegner 16 % (Bokuto-ScF-Block-Abwehr) bis 40 %)
const ATK = { 1: "ten", 2: "sak", 3: "osa", 4: "suna", 5: "kita", 6: "ats" };
S({ say: "And as an attack? An attacker serves first, so the best order is a different one. Our attack search moved Tendo to one, Sakusa to two, Osamu to three, Suna to four, Kita to five and Atsumu to six. Against the eight strongest defenses in Japan, that order wins thirty-one percent. The defense order from before wins twenty-eight as an attack, and the screenshot order twenty-two. The hardest opponent is the block defense around Bokuto from School Festival: sixteen percent. The best match-ups reach forty. An attacker may switch the specialty before the match to counter the defense, but with only quick available, this team cannot use that.", els: [
  { kind: "tag", x: 120, y: 110, text: "The same cards as an attack" },
  { kind: "court", x: 110, y: 260, left: "ATTACK", right: " ", tokens: lineup(S0), steps: [
    { cue: "Our attack search moved", tokens: lineup(ATK, ["ten", "sak", "osa", "suna", "kita", "ats"]) },
    { cue: "that order wins thirty-one", tokens: lineup(ATK) }], at: 0.2 },
  C(1170, 220, "Attack order", "31 % vs the 8 strongest JP defenses", "g", "that order wins thirty-one", 660),
  C(1170, 370, "Defense order as an attack", "28 % · screenshot order 22 %", "r", "The defense order from before", 660),
  C(1170, 490, "Match-ups", "16 % (Bokuto ScF block defense) up to 40 %", "", "The hardest opponent", 660),
  C(1170, 640, "Specialty", "Only Quick · no counter pick as an attacker", "k", "An attacker may switch", 660),
  { kind: "stamp", x: 1200, y: 850, text: "Attacker serves first", cue: "An attacker serves first" }] });

// 25) Upgrade-Reihenfolge
S({ focus: true, say: "So where do your resources go? First, get SP Sakusa and SP Komori: nobody replaces them. Second, Sakusa to resonance six, with level twelve potentials and his own memory. Third, Komori to resonance six, with potentials and any libero memory, tier one is fine. Fourth, Kita and Atsumu to resonance four. Fifth, the bench: Kunimi from Sports Festival and Yamaguchi from Halloween. Sixth, Tendo, Osamu and Suna to resonance four, and potentials at level six for everyone. Last, and only with spare resources: memories for the other five and bond stars.", els: [
  { kind: "tag", x: 120, y: 110, text: "Upgrade order" },
  C(110, 210, "1", "Get Sakusa WB + Komori WB", "r", "First"),
  C(110, 330, "2", "Sakusa: R6 · potentials level 12 · own memory", "", "Second"),
  C(110, 480, "3", "Komori: R6 · potentials · any libero memory (Tier 1 is fine)", "", "Third"),
  C(110, 630, "4", "Kita + Atsumu: R4", "b", "Fourth"),
  C(1010, 210, "5", "Bench: Kunimi SpF + Yamaguchi Halloween", "b", "Fifth", 820),
  C(1010, 330, "6", "Tendo, Osamu, Suna: R4 · potentials level 6 for all", "g", "Sixth", 820),
  C(1010, 480, "7", "Other memories · bond stars", "k", "Last", 820)] });

// 26) Urteil (Vergleich gleiche Methode: Nekoma 29 % am 16.12., Bokuto-ScF-Trio 61 %, beste Abwehr ohne Trio 47 %)
S({ focus: true, say: "Is it worth it? The original video says: really good, but not really worth it. Our numbers agree with the second half. The engine is real: Sakusa is stacked after three rallies and nearly every touch is critical. But as a defense the team wins twenty-two percent. In the same kind of test, Nekoma with Yaku and Kuroo School Flag wins twenty-nine, the best defense without the Bokuto trio forty-seven, and the Bokuto School Festival trio sixty-one. Three things hold it back. One specialty only. A whole attack that runs through one player. And no plan B: without SP Sakusa or SP Komori nothing is left. If you love Inarizaki, it works. If you want wins, keep Sakusa and Komori and put stronger cards around them, starting with Bokuto for Kita.", els: [
  { kind: "tag", x: 120, y: 110, text: "Is it worth it?" },
  C(110, 220, "This team · defense", "22 %", "", "the team wins twenty-two percent", 800),
  C(110, 350, "Nekoma (Yaku FF + Kuroo Flag)", "29 %", "b", "Nekoma with Yaku", 800),
  C(110, 480, "Best defense without the Bokuto trio", "47 %", "b", "the best defense without", 800),
  C(110, 610, "Bokuto School Festival trio", "61 %", "g", "the Bokuto School Festival trio sixty-one", 800),
  C(1010, 220, "1 · One specialty", "Quick only · no counter pick", "r", "One specialty only", 820),
  C(1010, 350, "2 · One attacker", "Sakusa takes almost half of all touches", "r", "A whole attack", 820),
  C(1010, 480, "3 · No plan B", "Without Sakusa WB or Komori WB: 2 to 10 %", "r", "And no plan B", 820),
  { kind: "stamp", x: 1060, y: 700, text: "Keep Sakusa + Komori", cue: "keep Sakusa and Komori" }] });

// 27) Outro
S({ say: "Sakusa, Komori and Suna are not on Global yet. Until then you can load this lineup in our Peak simulator with the Japan pool and try your own version. Thanks to Python for the idea. All lineups, potentials and memories are on Fly High Hub. See you on the court!", els: [
  { kind: "big", x: 120, y: 200, lines: ["Inarizaki", "in Peak"], size: 118, at: 0.1 },
  C(126, 470, "Build first", "Sakusa WB · Komori WB · both to Resonance 6", "g", "Sakusa, Komori and Suna are not", 900),
  C(126, 610, "Note", "Simulator numbers · Japan pool · defense vs the top 8 attacks", "r", "Until then", 900),
  { kind: "tag", x: 126, y: 780, text: "fly-high-hub.pages.dev · Peak simulator", white: true, cue: "Peak simulator" },
  { kind: "logo", x: 1350, y: 260, at: 0.4, rot: 4 }] });

// Regeln wie tools/video/to-v3.cjs: Fokus in Szenen mit mehreren Chips ohne Feld, Wischblende nur bei Titel/Outro; jedes cue muss im Text stehen
scenes.forEach((s, i) => { if (i > 0 && s.els.some((e) => e.kind === "big")) s.chapter = true;
  if (s.focus && s.els.some((e) => e.kind === "court")) delete s.focus;
  const chk = (e) => { if (e.cue && !s.say.toLowerCase().includes(String(e.cue).toLowerCase())) throw new Error(`Szene ${i + 1}: cue "${e.cue}" steht nicht im Text`); };
  s.els.forEach((e) => { chk(e); (e.steps || []).forEach(chk); }); });
process.stdout.write(JSON.stringify({ id: "peak-team-inarizaki-2026-12-17", title: "Peak team check: Inarizaki + Itachiyama, the Winter Break debuff team", style: "v3", poster: 6, scenes }, null, 1));
