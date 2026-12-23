// Peak-Meta-Team-Video "Nekoma mit SP Yaku und SP Kuroo School Flag" (Emder 14.12.2026).
// Wünsche: keine Sim-Zahlen; Aufstellung wie im Simulator; warum jeder wo startet, Rotation, wann Yaku reinkommt;
// je Spieler Memory + Potentials einfach erklärt (mit Quelle) und wie alles zusammenpasst.
// Team: Peak-Sim-Teamsuche (tools/peak/gsearch4.js a jp, KEEP = die 7 Karten, Start /tmp/nek-start.json) -> tools/peak/out/nek_atk.json,
// Builds (Memories/Potentials) = Meta-Builds der Peak-Seite (Yaku: Libero-Build wie Komi ScF). Bild der Aufstellung: Peak-Seite, Tab Lineup
// (wiki/img/vidx/peak-nekoma-lineup.webp). Libero-Regel aus wiki/lib/engine.js applyLibero (nur Pos 5/6, Rolle MB, schwächster Receive zuerst).
// v2 (Emder 16.12.2026, Discord-Frage NoN4me1234): Kuroo-MAINTAIN hinter Yaku erklärt, je Spieler beste Memory Tier 1 + Tier 5,
// Resonanz-Fokus, Potentials nach Wichtigkeit, Bond-Stufen, Libero-Wahl, Budget, Konter, Upgrade-Reihenfolge (Pflichtteile aller
// Team-Videos, siehe tools/video/README.md). Zahlen: tools/peak/teamvid (Abwehr gegen die 8 stärksten JP-Angriffe, out/oA|oB|oC.json).
// v3 (Emder 22.12.2026): Libero-Fehler korrigiert (Yaku ersetzt meist HIRUGAMI, nur bei eigenem Konter Kuroo, Bond Winter Sports),
// alle Zahlen neu mit Sim 4.63.320 (out/oA|oB|oC.json; Yaku-Ziel und Kuroo ohne Memory je 2.400 Matches).
// v4 (Emder 23.12.2026, Discord-Vorschlag Scorpion): neue Startreihenfolge Korai, Yamamoto, Hirugami, Kenma, Lev, Kuroo (Yaku ersetzt
// zuerst Lev). Zahlen Sim 4.63.322, 14.400 Matches je Seite, Power Specialty: Abwehr 27,2 statt 24,7 %, Angriff 26,5 / 27,1 %.
// Kuroo ohne Memory (29,2 / 30,9 %) ist ein Tipp; die Libero-Regel stützen Mitschnitte (wenige Aufstellungen).
// Aufruf: node tools/video/gen/peak-nekoma.cjs > tools/video/videos/peak-team-nekoma-2026-12-23-v3.json
const fs = require("fs"), path = require("path");
const HUB = path.resolve(__dirname, "../../..");
global.window = global; require(path.join(HUB, "wiki/lib/hfh-data.js")); require(path.join(HUB, "wiki/lib/release.js"));
const CH = Object.values(HFH_RAW.characters), byId = (id) => CH.find((c) => c.id === id);
const REL = (id) => { const b = HFH_REL.gl.filter((x) => x.c.includes(id)).sort((a, b) => a.s < b.s ? -1 : 1)[0]; return b ? { gl: b.s } : {}; };
const MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const md = (s) => { const d = new Date(s.slice(0, 10) + "T00:00Z"); return `${MON[d.getUTCMonth()]} ${d.getUTCDate()}`; };
const K = { kenma: 5801, korai: 5701, lev: 5802, yama: 5005, hiru: 5702, kuroo: 6001, yaku: 5303 };
const N = { kenma: "Kenma", korai: "Korai", lev: "Lev", yama: "Yamamoto", hiru: "Hirugami", kuroo: "Kuroo", yaku: "Yaku" };
const tok = (k, pos, hl) => ({ side: "L", pos, id: K[k], name: N[k].toUpperCase(), hl: !!hl });
const lineup = (o, hl) => Object.entries(o).map(([pos, k]) => tok(k, +pos, hl && hl.includes(k)));
const yakuGl = REL(K.yaku).gl, kurooGl = REL(K.kuroo).gl, now = new Date("2026-12-23T00:00Z");
const glSay = (id) => { const r = REL(id); return r.gl && new Date(r.gl) <= now ? "already on Global" : r.gl ? `on Global from ${md(r.gl)}` : "only in Japan so far"; };
const scenes = [];

// 1) Titel
scenes.push({ say: `Peak Challenge meta team: Nekoma, built around SP Yaku from Fireworks Festival and the second SP Kuroo, School Flag. Yaku is ${glSay(K.yaku)}. Kuroo School Flag is ${glSay(K.kuroo)}. The other five cards are already on Global.`, els: [
  { kind: "big", x: 120, y: 200, lines: ["Peak meta team", "Nekoma"], size: 124, at: 0.1 },
  { kind: "tag", x: 126, y: 500, text: "Yaku FF · Kuroo School Flag · Kenma TE · Lev TE", cue: "built around" },
  { kind: "chip", x: 126, y: 620, head: "Yaku FF", text: yakuGl && new Date(yakuGl) > now ? `Global from ${md(yakuGl)}` : "Global", color: "g", cue: "Yaku is", anim: "up" },
  { kind: "chip", x: 126, y: 750, head: "Kuroo School Flag", text: kurooGl ? `Global from ${md(kurooGl)}` : "Japan only so far", color: "r", cue: "Kuroo School Flag is", anim: "up" },
  { kind: "card", x: 1150, y: 170, id: K.kuroo, name: "KUROO", sub: "SP · SCHOOL FLAG", rot: -3, cue: "the second SP Kuroo" },
  { kind: "card", x: 1480, y: 260, id: K.yaku, name: "YAKU", sub: "SP · FIREWORKS FESTIVAL", rot: 4, cue: "SP Yaku" }] });

// 2) Die sieben Karten
scenes.push({ say: "Here is the lineup. Kenma from Term-End sets. Lev from Term-End, Kuroo and Hirugami from Winter Sports play in the middle. Korai and Yamamoto from Sakura hit from the wings. Yaku is the libero, and the coach is Kurosu. No planned subs: these seven do everything. Every number in this video comes from our Peak simulator, as a defense or an attack against the eight strongest teams in Japan.", els: [
  { kind: "tag", x: 120, y: 110, text: "The lineup" },
  { kind: "court", x: 110, y: 260, left: "NEKOMA", right: " ", tokens: lineup({ 1: "korai", 2: "yama", 3: "hiru", 4: "kenma", 5: "lev", 6: "kuroo" }), at: 0.2 },
  { kind: "chip", x: 1170, y: 230, head: "Setter", text: "Kenma TE", cue: "Kenma from Term-End" },
  { kind: "chip", x: 1170, y: 360, head: "Middle", text: "Lev TE · Kuroo Flag · Hirugami WS", color: "b", w: 640, cue: "in the middle" },
  { kind: "chip", x: 1170, y: 500, head: "Wings", text: "Korai WS · Yamamoto Sakura", color: "g", w: 640, cue: "from the wings" },
  { kind: "chip", x: 1170, y: 640, head: "Libero · Coach", text: "Yaku FF · Kurosu", color: "p", w: 640, cue: "Yaku is the libero" },
  { kind: "stamp", x: 1250, y: 110, text: "No planned subs", cue: "No planned subs" },
  { kind: "chip", x: 1170, y: 790, w: 640, head: "Sim numbers", text: "Peak simulator · vs top 8 JP", color: "k", cue: "Every number" }] });

// 3) Startpositionen (im Sim nachgesehen, 23.12.)
const START = { 1: "korai", 2: "yama", 3: "hiru", 4: "kenma", 5: "lev", 6: "kuroo" };
scenes.push({ say: "Why everyone starts where he does. This order is new. A player on our Discord asked about the rotation, we tested it, and a version of the idea came out ahead. Korai starts on position one, so he serves first. At the net you have Yamamoto, Hirugami and Kenma. Diagonal partners are never in the front row together: Korai and Kenma, Yamamoto and Lev, Hirugami and Kuroo. So one middle from Hirugami and Kuroo is always at the net. In our sim this order wins twenty-seven percent as a defense, the old one about twenty-five. As an attack both are about equal.", els: [
  { kind: "tag", x: 120, y: 110, text: "New starting positions" },
  { kind: "court", x: 110, y: 260, left: "NEKOMA", right: " ", tokens: lineup(START), steps: [
    { cue: "Korai starts on position one", tokens: lineup(START, ["korai"]) },
    { cue: "At the net you have", tokens: lineup(START, ["yama", "hiru", "kenma"]) },
    { cue: "Korai and Kenma", tokens: lineup(START, ["korai", "kenma"]) },
    { cue: "Yamamoto and Lev", tokens: lineup(START, ["yama", "lev"]) },
    { cue: "Hirugami and Kuroo", tokens: lineup(START, ["hiru", "kuroo"]) }], at: 0.2 },
  { kind: "chip", x: 1170, y: 240, head: "Position 1", text: "Korai serves first", cue: "Korai starts on position one" },
  { kind: "chip", x: 1170, y: 380, head: "Front row at the start", text: "Yamamoto · Hirugami · Kenma", color: "g", cue: "At the net you have" },
  { kind: "chip", x: 1170, y: 520, head: "Diagonals", text: "Korai–Kenma · Yamamoto–Lev · Hirugami–Kuroo", color: "b", w: 640, cue: "Diagonal partners" },
  { kind: "chip", x: 1170, y: 700, head: "Sim · new vs old order", text: "Defense 27 % vs 25 % · attack about equal", color: "k", w: 640, cue: "In our sim" }] });

// 3b) Hirugami S1: Korais Spike-Ult 8 -> 4
scenes.push({ say: "There is a second reason. If Korai has resonance four and Hirugami is on court at the start of a turn, Hirugami's first skill cuts the cooldown of Korai's spike ultimate from eight to four. In the new order Hirugami is on court from the first rally. The in-game buff info says the cut lasts the whole set, so it should stay when Hirugami leaves for the libero. We have not confirmed that in a real match yet.", els: [
  { kind: "tag", x: 120, y: 110, text: "Hirugami helps Korai" },
  { kind: "card", x: 1420, y: 150, id: K.hiru, name: "HIRUGAMI", sub: "SP · WINTER SPORTS", rot: 3, at: 0.2 },
  { kind: "chip", x: 110, y: 240, w: 1150, head: "Needs", text: "Korai resonance 4 · Hirugami on court at the start of the turn", color: "b", cue: "If Korai has resonance four" },
  { kind: "chip", x: 110, y: 420, w: 1150, head: "Effect", text: "Korai's spike ultimate: cooldown 8 → 4", color: "g", cue: "cuts the cooldown" },
  { kind: "chip", x: 110, y: 600, w: 1150, head: "After Hirugami leaves", text: "Buff info: lasts 1 set · not yet confirmed in a match", color: "k", cue: "lasts the whole set" }] });

// 4) Wann kommt Yaku rein?
const S0 = { 1: "korai", 2: "yama", 3: "hiru", 4: "kenma", 5: "yaku", 6: "kuroo" };
scenes.push({ say: "Now the libero. Yaku may only stand on position five or six, in the back row, and he always comes in for a middle blocker. At the start, two middles are back there: Lev on five and Kuroo on six. Our sim takes the one with the lower receive, and that is Lev. At kick-off Lev has about four thousand seven hundred receive, Kuroo about six thousand. So Yaku comes in for Lev. Recorded matches point to this rule, although with only a few different lineups.", els: [
  { kind: "tag", x: 120, y: 110, text: "When does Yaku come in?" },
  { kind: "court", x: 110, y: 260, left: "NEKOMA", right: " ", tokens: lineup(START), steps: [
    { cue: "two middles are back there", tokens: lineup(START, ["lev", "kuroo"]) },
    { cue: "So Yaku comes in for Lev", tokens: lineup(S0, ["yaku"]) }], at: 0.2 },
  { kind: "chip", x: 1170, y: 240, head: "Libero rule", text: "Only on 5 or 6 · always for a middle", color: "p", w: 640, cue: "position five or six" },
  { kind: "chip", x: 1170, y: 380, head: "Who goes out (sim)", text: "The middle with the lower receive", w: 640, cue: "lower receive" },
  { kind: "chip", x: 1170, y: 520, head: "Receive at kick-off", text: "Lev about 4,700 · Kuroo about 6,000", color: "b", w: 640, cue: "At kick-off" },
  { kind: "stamp", x: 1180, y: 700, text: "Yaku replaces Lev", cue: "So Yaku comes in for Lev" }] });

// 5) Rotation (im Sim nachgesehen)
const R1 = { 1: "yama", 2: "hiru", 3: "kenma", 4: "lev", 5: "yaku", 6: "korai" };
const R2 = { 1: "hiru", 2: "kenma", 3: "lev", 4: "kuroo", 5: "korai", 6: "yama" };
const R3 = { 1: "kenma", 2: "lev", 3: "kuroo", 4: "korai", 5: "yama", 6: "yaku" };
scenes.push({ say: "How the team moves. Yaku starts for Lev on five. Every time you win the serve back, everyone moves one spot. After the first rotation, Lev goes to the net on four, and Yaku comes right back in for Kuroo. After the second rotation, Kuroo goes to the net, and Yaku waits, because Hirugami is on position one. One rotation later, Hirugami reaches six, and Yaku comes in for him. A Peak set only goes to five points, so most sets end after one or two rotations.", els: [
  { kind: "tag", x: 120, y: 110, text: "Rotation and the libero" },
  { kind: "court", x: 110, y: 260, left: "NEKOMA", right: " ", tokens: lineup(S0, ["yaku"]), steps: [
    { cue: "After the first rotation", tokens: lineup(R1, ["lev", "yaku"]) },
    { cue: "After the second rotation", tokens: lineup(R2, ["kuroo", "hiru"]) },
    { cue: "One rotation later", tokens: lineup(R3, ["yaku"]) }], at: 0.2 },
  { kind: "chip", x: 1170, y: 230, head: "Rotation 1", text: "Lev to the net · Yaku now covers Kuroo", w: 660, cue: "After the first rotation" },
  { kind: "chip", x: 1170, y: 370, head: "Rotation 2", text: "Kuroo to the net · Yaku waits", color: "b", w: 660, cue: "After the second rotation" },
  { kind: "chip", x: 1170, y: 510, head: "Rotation 3", text: "Yaku in for Hirugami on 6", color: "p", w: 660, cue: "One rotation later" },
  { kind: "stamp", x: 1180, y: 690, text: "A set goes to 5 points", cue: "only goes to five points" }] });

// 5b) Kuroo MAINTAIN hinter Yaku (Discord-Frage 16.12.) + Tipp ohne Memory (Annahme)
scenes.push({ say: "A question from our Discord: when Yaku comes in for Kuroo, do you lose Kuroo's Maintain stacks? No, because there is nothing saved up. Maintain is handed out fresh at the start of every rally, one stack for every Nekoma player on the court, and it only lasts that rally. So while Yaku stands in for Kuroo there is no Maintain, and his memory and second skill pause too. His resonance four keeps working. And here is a tip to try: without a memory, Kuroo's receive drops below Lev's, so Yaku takes Kuroo from the start. In our sim that adds about two points as a defense and four as an attack. It rests on the lower receive rule, which recorded matches support, but not yet with many different lineups.", els: [
  { kind: "tag", x: 120, y: 110, text: "Kuroo behind Yaku" },
  { kind: "card", x: 1420, y: 150, id: K.kuroo, name: "KUROO", sub: "SP · SCHOOL FLAG", rot: 3, at: 0.2 },
  { kind: "chip", x: 110, y: 230, w: 1150, head: "Maintain is not saved up", text: "Fresh every rally: 1 stack per Nekoma player on court · lasts 1 rally", color: "b", cue: "handed out fresh" },
  { kind: "chip", x: 110, y: 400, w: 1150, head: "While Yaku stands in", text: "No Maintain · memory + skill 2 pause · resonance 4 keeps working", color: "r", cue: "there is no Maintain" },
  { kind: "chip", x: 110, y: 570, w: 1150, head: "Tip to try: Kuroo without memory", text: "Yaku takes Kuroo from the start · sim: defense +2, attack +4 points", color: "g", cue: "tip to try" },
  { kind: "chip", x: 110, y: 740, w: 1150, head: "Libero rule", text: "Lower receive goes out: recorded matches support it (few lineups)", color: "k", cue: "recorded matches support" }] });

// 6–12) Memory + Potentials je Spieler
const P = (k, mem, s4, s2, main, say, extra, mt) => ({ say: mt ? say + " " + mt[0] : say, els: [
  { kind: "tag", x: 120, y: 110, text: `${N[k]} · memory and potentials` },
  { kind: "card", x: 1400, y: 150, id: K[k], name: N[k].toUpperCase(), sub: "SP", rot: 3, at: 0.2 },
  { kind: "photo", x: 1330, y: 640, w: 480, h: 300, src: `mem/${mem[0]}.webp`, label: "MEMORY", rot: -2, cue: mem[2] },
  { kind: "chip", x: 110, y: 230, w: 1100, head: `Memory · ${mem[1]}`, text: mem[3], color: "p", cue: mem[2] },
  { kind: "chip", x: 110, y: 450, w: 1100, head: `Potentials · 4× ${s4[0]}`, text: s4[1], color: "g", cue: s4[2] },
  { kind: "chip", x: 110, y: 640, w: 1100, head: `2× ${s2[0]} · main stats`, text: `${s2[1]} · ${main}`, color: "b", cue: s2[2] },
  ...(mt ? [{ kind: "chip", x: 110, y: 830, w: 1100, head: mt[3], text: mt[1], color: "k", cue: mt[2] }] : []),
  ...(extra || [])] });
scenes.push(P("yaku", [245303, "his own (Fireworks Festival)", "own memory", "Receive +24 % · Spirit up with every PERFECT touch"], ["Assist Receive", "PERFECT receive → next spike +30 % of the spiker's attack", "Assist Receive"], ["Supreme Receive", "Receive +15 %", "Supreme Receive"], "Receive, Strength, Spirit, Receive",
  "Yaku first, because everything starts with him. His third skill turns every normal receive into a perfect one while he is on the court. He wears his own memory: more receive, and more spirit with every perfect touch, which he gets all the time. On the potentials, four pieces of Assist Receive: after a perfect receive, the next spike gets extra power from the spiker's attack. Since Yaku makes almost every receive perfect, Korai, Lev and Yamamoto hit harder nearly every rally. Two pieces of Supreme Receive add plain receive.", null, ["Now the memory test. Both memories are always on the same tier: tier one against tier one, and tier five against tier five. For Yaku, the good libero memories land within about one and a half points of his own. Only an empty slot costs one to two points.", "Other good libero memories: within ~1.5 \u00b7 no memory: \u22121 to \u22122", "Now the memory test", "Memory test · same result on Tier 1 and Tier 5"]));
scenes.push(P("kenma", [235801, "his own (Term-End)", "own memory", "Set +24 % · first set each turn PERFECT after a PERFECT receive"], ["Precise Set", "Setting power +15 % of Set", "four pieces of Precise Set"], ["Precise Serve", "more Set", "Precise Serve"], "Set, Strength, Block, Set",
  "Kenma. His own memory gives more set, and his first set each turn is guaranteed perfect after a perfect receive. That is exactly what Yaku delivers, so Kenma's sets are perfect almost every time. A perfect set is the key for the whole team: Kenma's resonance four then gives the receivers more attack, and Lev's ultimate gets stronger. The potentials, four pieces of Precise Set with Precise Serve and set as main stat, all push his set, because every skill of his scales with set.", null, ["Memory test against Sugawara's After-School memory, same tier on both. At tier one it is about one point ahead of his own, at tier five about two. So take it if you have it levelled.", "Tier 1: DEF +1 \u00b7 ATK +1   |   Tier 5: DEF +2.5 \u00b7 ATK +2", "Memory test", "Sugawara After-School instead of his own · same tier"]));
scenes.push(P("lev", [225802, "his own (Term-End)", "own memory", "Quick ATK +24 % · ATK Technique up after PERFECT set and PERFECT receive"], ["Rapid Quick Attack", "Quick ATK +5 % with every quick spike (up to 5×)", "Rapid Quick Attack"], ["Sharp Sense", "Quick ATK +15 %", "Sharp Sense"], "Quick, Strength, Spirit, Quick",
  "Lev. His own memory gives more quick attack, plus attack technique after a perfect set and again after a perfect receive. With Yaku and Kenma both pieces trigger almost every rally. His ultimate even ignores blocks when receive and set are both perfect. On the potentials, Rapid Quick Attack grows with every quick spike, and Sharp Sense adds quick attack. Lev is the main quick hitter, so everything goes into quick.", null, ["Memory test, same tier on both. Hinata's Sakura memory beats his own at tier one and at tier five, by about two points as a defense and four as an attack. So if you have it, give it to Lev, even at tier one.", "Tier 1: DEF +2 \u00b7 ATK +4   |   Tier 5: DEF +2 \u00b7 ATK +4", "Memory test", "Hinata Sakura instead of his own · same tier"]));
scenes.push(P("korai", [215701, "his own (Winter Sports)", "own memory", "Basic Stats +12 % · ATK and DEF Technique up when he switches skill type"], ["Status EnH.", "Strength up when recovering stamina", "Status Enhancement"], ["Morale Surge", "Power ATK +15 %", "Morale Surge"], "Power, Power, Receive, Power",
  "Korai. His own memory gives more basic stats and adds attack and defense technique whenever he uses a different kind of skill than before. Korai serves, receives and spikes with one skill set, so these stacks fill quickly. High attack technique also unlocks the coach: Kurosu adds touch power when a player's attack technique is above forty percent. For potentials he takes Status Enhancement: strength whenever he recovers stamina, and Yaku's ultimate heals the whole court. Morale Surge and power main stats feed his power spike ultimate.", null, ["Memory test: at tier one and at tier five, nothing beats his own by a clear margin. Do not leave the slot empty, that costs five to six points.", "His own is best or equal \u00b7 no memory: \u22125 to \u22126", "Memory test", "Memory test · same result on Tier 1 and Tier 5"]));
scenes.push(P("yama", [215005, "his own (Sakura)", "own memory", "Power ATK +24 % · Strength up with every PERFECT power spike"], ["Status EnH.", "Strength up when recovering stamina", "Status Enhancement"], ["Morale Surge", "Power ATK +15 %", "Morale Surge"], "Power, Strength, Spirit, Power",
  "Yamamoto. His own memory gives more power attack and strength for every perfect power spike of the team, and Korai and Yamamoto land those often. His skills stack Gritty Spirit with every good touch, and the bond Grit and Competitive shares those stacks with Kenma and gives Yamamoto extra receive. Like Korai he uses Status Enhancement, so Yaku's stamina heal turns into strength, and Morale Surge plus power main stats make his ultimate hit hard.", null, ["Memory test: his own is the best at tier one and at tier five. An empty slot costs two to four points.", "His own is best \u00b7 no memory: \u22122 to \u22124", "Memory test", "Memory test · same result on Tier 1 and Tier 5"]));
scenes.push(P("hiru", [225203, "Aone (Blazing Beach)", "Aone's from Blazing Beach", "DEF Technique +12.8 % · in multi-player blocks: front row Block +12 %, himself +15 %"], ["Forceful Guard", "Spirit +15 % · after a Critical block, next skill stronger", "Forceful Guard"], ["Precise Block", "Block +15 %", "Precise Block"], "Block, Strength, Spirit, DEF Technique",
  "Hirugami does not wear his own memory, but Aone's from Blazing Beach. It boosts the whole front row's block whenever he blocks together with someone, and his own resonance four also triggers on multi-player blocks. Whenever a teammate jumps with him at the net, both pieces count. Forceful Guard and Precise Block with block main stats make every block count.", null, ["Memory test against Tendo's memory, same tier on both. At tier one the two are equal. At tier five Tendo's is about one and a half points ahead as a defense and two and a half as an attack.", "Tier 1: equal   |   Tier 5: DEF +1.5 \u00b7 ATK +2.5", "Memory test", "Tendo instead of Aone · same tier"]));
scenes.push(P("kuroo", [221311, "Lev's normal memory", "memory of Lev", "Back row Receive +12 % while he is on the court"], ["Forceful Guard", "Spirit +15 % · after a Critical play, next skill stronger", "Forceful Guard"], ["Precise Block", "Block +15 %", "Precise Block"], "Block, Strength, Spirit, Block",
  "Kuroo from School Flag. He wears the memory of Lev's normal card: while Kuroo is on the court, the back row receives better, and this team lives on perfect receives. His skill Maintain gives stacks to him and one random teammate each round, more with more Nekoma players, and from four stacks his defensive plays are always critical. That is why Forceful Guard fits: after a critical block or receive, his next skill gets stronger. Precise Block and block main stats power his reset block ultimate.", null, ["Memory test. Here the tier does not matter. With no memory, or one without receive, his receive drops below Lev's and Yaku takes him instead. In our sim that is about two points better as a defense and four as an attack, as long as the libero rule holds.", "No memory or one without receive: DEF +2 \u00b7 ATK +4 (Yaku takes Kuroo)", "Memory test", "Memory test · tier does not matter here"]));

// 13) Wie alles zusammenpasst
scenes.push({ say: "How it all fits together. Yaku makes the receive perfect. That makes Kenma's first set perfect through his memory. A perfect set and receive charge Lev's memory, make his ultimate ignore blocks, and Kenma's resonance four gives the attackers more power. Assist Receive on Yaku adds spike power on top. Attack technique keeps climbing from Korai's memory, Hirugami's third skill and Kuroo's Maintain, and above forty percent coach Kurosu adds even more touch power. Kurosu lowers awareness, but the Term-End bond of Kenma and Lev gives it back. And Hirugami cuts the cooldown of Korai's spike ultimate, while their Winter Sports bond adds stats when your specialty counters the opponent.", els: [
  { kind: "tag", x: 120, y: 110, text: "How it all fits together" },
  { kind: "chip", x: 110, y: 220, head: "1 · Yaku (Skill 3)", text: "Normal receive → PERFECT", color: "p", w: 840, cue: "Yaku makes the receive perfect" },
  { kind: "chip", x: 110, y: 350, head: "2 · Kenma (Memory)", text: "First set PERFECT after a PERFECT receive", w: 840, cue: "Kenma's first set perfect" },
  { kind: "chip", x: 110, y: 480, head: "3 · Lev (Memory, Ultimate) · Kenma (Resonance 4)", text: "More ATK Technique · ultimate ignores blocks · attackers stronger", color: "b", w: 840, cue: "charge Lev's memory" },
  { kind: "chip", x: 110, y: 640, head: "4 · Yaku (Potential Assist Receive)", text: "Next spike +30 % of the spiker's attack", color: "g", w: 840, cue: "Assist Receive on Yaku" },
  { kind: "chip", x: 1010, y: 220, head: "5 · ATK Technique", text: "Korai (Memory) · Hirugami (Skill 3) · Kuroo (Maintain)", color: "k", w: 820, cue: "Attack technique keeps climbing" },
  { kind: "chip", x: 1010, y: 380, head: "6 · Coach Kurosu", text: "Touch power up above 40 % ATK Technique · Awareness −30 %", color: "r", w: 820, cue: "coach Kurosu" },
  { kind: "chip", x: 1010, y: 540, head: "Bond · Term-End", text: "Kenma + Lev: Awareness and Reflex +20 %", color: "b", w: 820, cue: "Term-End bond" },
  { kind: "chip", x: 1010, y: 690, head: "Bond · Winter Sports", text: "Hirugami: Korai spike CD 8 → 4 · more stats when you counter", color: "g", w: 820, cue: "Winter Sports bond" }] });

// 13b–13h) Pflichtteile Team-Video (Emder 16.12.2026), Zahlen tools/peak/teamvid/out (Abwehr, Basis 29,2 %, 1.200 Matches je Test)
const C = (x, y, head, text, color, cue, w) => ({ kind: "chip", x, y, w: w || 840, head, text, color, cue });
// Resonanz-Skala (Emder 22.12.2026): je Stufe Gewinn Abwehr/Angriff in Punkten + Grund. Zahlen: teamvid/reso.js (ladder),
// out/ladder.json (2.400 Matches je Seite), Kuroo/Yamamoto R2 nachgemessen mit 4.800 je Seite. Einstufung nach Mittel
// Abwehr/Angriff: ab 2,5 Must (grün), 1,2-2,5 Worth it (orange), darunter Can wait (grau).
const G = { korai: [[1.5, 3.0], [0, 0], [11.0, 9.7], [1.9, 1.4], [-0.2, 0]], yaku: [[1.7, 0.7], [0.1, 0], [4.6, 4.0], [0.4, 0], [-0.2, 0.7]],
  kuroo: [[-0.2, -0.3], [0.5, 0.1], [6.1, 4.3], [-2.3, -4.7], [0.2, 0.1]], lev: [[0.2, -0.1], [-0.3, 0.5], [2.4, 2.2], [0.3, -0.5], [0.5, 0.5]],
  kenma: [[3.8, 1.2], [0, 0], [1.6, 2.1], [0.1, 0], [0.4, 0.7]], yama: [[1.6, 1.5], [1.5, 1.0], [1.3, 0.7], [0.2, 0.3], [0.8, 0.7]],
  hiru: [[0.3, 0], [0.5, 0.4], [2.1, 2.7], [0.2, 0.1], [0.6, 0.8]] };
const fmt = (v) => (v > 0.04 ? "+" : v < -0.04 ? "\u2212" : "\u00b1") + Math.abs(v).toFixed(1);
const scale = (k, x, y, w, h, big, cue) => ({ kind: "scale", x, y, w, h, big, cue, id: K[k], name: N[k], steps: G[k].map(([d, a], i) => {
  const m = (d + a) / 2; return { r: "R" + (i + 2), level: m >= 2.45 ? "must" : m >= 1.15 ? "good" : "wait", lines: big ? [`DEF ${fmt(d)}`, `ATK ${fmt(a)}`] : [`${fmt(d)} / ${fmt(a)}`] }; }) });
scenes.push({ say: "How much is every resonance step worth? We lowered one player at a time, with skill levels that just reach each step, skill four first. The other six stay maxed. Then we played twenty-four hundred matches as a defense and as many as an attack. Green means a must, orange is worth it, grey can wait. Anything around one point or less is noise.", els: [
  { kind: "tag", x: 120, y: 110, text: "Resonance scale: what each step is worth" },
  C(110, 230, "Green · must", "about +2.5 points or more", "g", "Green means a must", 900),
  C(110, 370, "Orange · worth it", "about +1.2 to +2.5 points", "", "orange is worth it", 900),
  C(110, 510, "Grey · can wait", "around one point or less is noise", "k", "grey can wait", 900),
  C(110, 690, "How it is measured", "points of win rate · vs the top 8 JP teams · defense and attack · 2,400 matches each", "b", "We lowered one player", 1500)] });
const R = (k, say, a, b) => scenes.push({ say, els: [
  { kind: "tag", x: 120, y: 110, text: `Resonance · ${N[k]}` },
  scale(k, 110, 220, 1700, 250, true, ""),
  C(110, 540, a[0], a[1], a[2], a[3], 1700),
  C(110, 720, b[0], b[1], b[2], b[3], 1700)] });
R("korai", "Korai. Resonance two is worth it: his spikes get stronger every time he uses a skill. Resonance four is the biggest step of the whole team, about eleven points as a defense. His jump serve, receive and block now always play critical and count as ultimates, and every ultimate raises his strength and spirit. It is also what Hirugami's cooldown cut needs. After four, you can stop.",
  ["R2 · worth it", "Spike power +50 % of Power ATK per skill used (up to +150 %) · more when you counter", "", "Resonance two is worth it"],
  ["R4 · a must", "Serve, receive and block always critical and count as Ultimates · Strength and Spirit up", "g", "Resonance four is the biggest step"]);
R("yaku", "Yaku. Resonance two is a small gain: it makes some of his receives critical. Resonance four is a must. He starts the match with five Analysis stacks, and as they grow, the whole team gets more defense technique and then more attack technique. About four points.",
  ["R2 · small gain", "Critical receive every 5 Analysis stacks + a critical save", "", "Resonance two is a small gain"],
  ["R4 · a must", "Starts with 5 Analysis stacks · from 10: team DEF Technique +30 % · from 20: ATK Technique +30 %", "g", "Resonance four is a must"]);
R("kuroo", "Kuroo. Resonance two and three add nothing we could measure. Resonance four is the step: the whole team gets part of his strength and spirit, even while he is out, and his attacks become critical. Be careful with five: the higher skill levels push his receive above Lev's, so Yaku swaps Lev instead, and in our sim that costs a few points. That follows from the libero rule, which recorded matches support.",
  ["R4 · a must", "Team Strength and Spirit up (works from the bench) · from 2 MAINTAIN stacks: attacks always critical", "g", "Resonance four is the step"],
  ["R5 · careful", "His receive passes Lev's, Yaku swaps Lev instead · sim: −2 to −5 points", "k", "Be careful with five"]);
R("lev", "Lev. Resonance two can wait. Resonance four is worth it: every perfect touch of the team then makes the touches of all your players on the court stronger, and Lev starts the match with Scoring Ace. Three, five and six add next to nothing.",
  ["R2 · can wait", "Players with [Scoring Ace]: more Basic Stats · stamina back · not measurable here", "k", "Resonance two can wait"],
  ["R4 · worth it", "Each PERFECT team touch: +20 % power for all your players on the court this round", "", "Resonance four is worth it"]);
R("kenma", "Kenma. Resonance two is worth it: at the start of every round the team gets Maintain stacks, which raise spirit, and extra receive when you are behind. Resonance four is worth it too: after every perfect set, your attackers with receive skills get forty percent more attack.",
  ["R2 · worth it", "[Maintain] stacks every round · behind: team Receive +20 % · Spirit up", "g", "Resonance two is worth it"],
  ["R4 · worth it", "PERFECT set: Power and Quick ATK +40 % for players with receive skills · stronger back row receive", "", "Resonance four is worth it too"]);
R("yama", "Yamamoto. Every step up to resonance four is a small gain of around one to one and a half points. Resonance two gives his next spike after a perfect team spike one hundred percent of his power attack on top, but he already hits critical almost every time.",
  ["R2 to R4 · small gains", "R2: after a PERFECT team spike, next spike +100 % of Power ATK · about +1 to +1.5 per step", "", "Every step up to resonance four"],
  ["R5 and R6 · can wait", "Under 1 point each", "k", "he already hits critical"]);
R("hiru", "Hirugami. Resonance two can wait, it only reacts to critical spikes of the opponent. Resonance four is worth it: in blocks with a partner the players with block skills get more basic stats. About two points. His first skill, the one that helps Korai, works without any resonance.",
  ["R2 · can wait", "Reacts to the opponent's critical spikes: shorter block cooldown, Spirit, a morale-breaking serve", "k", "Resonance two can wait"],
  ["R4 · worth it", "Multi blocks give Block players +20 % basic stats", "", "Resonance four is worth it"]);
scenes.push({ say: "All seven at a glance. Get resonance four on Korai first, then Kuroo and Yaku. Those are the big green fields. After that come Kenma, Lev and Hirugami. Yamamoto can wait the longest. Resonance six gives nothing on its own, it is only the max skill levels.", els: [
  { kind: "tag", x: 120, y: 90, text: "Resonance scale · defense / attack" },
  ...["korai", "kuroo", "yaku", "kenma", "lev", "hiru", "yama"].map((k, i) => scale(k, 110, 202 + i * 103, 1700, 92, false, ""))] });

scenes.push({ say: "Potentials, in order of importance. Without potentials Korai drops the team by about fifteen points and Yamamoto by seven, so the two power spikers come first. Yaku and Lev follow with about three points, Hirugami and Kenma with about two. Kuroo's come last. One player with potentials at level six costs little. But with all seven at level six the team loses about four to five points. Level and memory rarity also change your team rating. It only counts for the Quick Win: an attacker with fifteen percent more rating wins without a match. With everything maxed this team has about two hundred and sixty eight thousand, at level six about two hundred and sixty thousand.", els: [
  { kind: "tag", x: 120, y: 110, text: "Potentials by importance" },
  C(110, 220, "1 · Korai", "No potentials: −15 points", "r", "Korai drops"),
  C(110, 350, "2 · Yamamoto", "No potentials: −7 points", "r", "Yamamoto by seven"),
  C(110, 480, "3 · Yaku · Lev", "about −3 points each", "", "Yaku and Lev"),
  C(110, 610, "4 · Hirugami · Kenma", "about −2 points each", "b", "Hirugami and Kenma"),
  C(110, 740, "5 · Kuroo", "last", "k", "come last"),
  C(1010, 220, "All seven at level 6", "about −5 defense · −4 attack", "r", "all seven at level six", 820),
  C(1010, 370, "Team rating", "268k maxed · 260k at level 6", "b", "change your team rating", 820),
  C(1010, 520, "Rating = Quick Win only", "attacker with +15 % wins without a match", "k", "only counts for the Quick Win", 820)] });

scenes.push({ say: "Bonds. This team runs three bonds: Term-End for Kenma and Lev, Winter Sports for Korai and Hirugami, and Grit and Competitive for Yamamoto and Kenma. With all bonds at one star instead of five the team loses about four points, at three stars about two. Worth it, but after resonance and potentials.", els: [
  { kind: "tag", x: 120, y: 110, text: "Bond levels" },
  C(110, 220, "Term-End", "Kenma + Lev", "b", "Term-End"),
  C(110, 350, "Winter Sports", "Korai + Hirugami", "g", "Winter Sports"),
  C(110, 480, "Grit and Competitive", "Yamamoto + Kenma", "", "Grit and Competitive"),
  C(1010, 220, "1 star", "−4 points", "r", "at one star", 700),
  C(1010, 350, "3 stars", "−2 points", "", "three stars", 700),
  C(1010, 480, "5 stars", "full value", "g", "after resonance", 700)] });

scenes.push({ say: "The libero. Yaku is the best by far: every other libero is at least seven points behind him, even at full resonance. A fresh Yaku at resonance one is about as good as the best of them, Komori from Winter Break or Komi from School Festival. Nishinoya's versions are about nine points behind full Yaku. And his memory? As shown, any good libero memory does, so do not spend on it.", els: [
  { kind: "tag", x: 120, y: 110, text: "Libero: low and high investment" },
  { kind: "card", x: 1420, y: 150, id: K.yaku, name: "YAKU", sub: "SP · FIREWORKS FESTIVAL", rot: 3, at: 0.2 },
  C(110, 220, "Yaku FF", "R6: best by far · R1: −7 points", "p", "Yaku is the best", 1100),
  C(110, 370, "Komori Winter Break · Komi School Festival", "R6: about −7, same level as Yaku R1", "", "Komori from Winter Break", 1100),
  C(110, 520, "Nishinoya (After-School, Jazz)", "R6: about −9", "b", "Nishinoya's versions", 1100),
  C(110, 670, "Yaku's memory", "any good one does · spend elsewhere", "k", "his memory", 1100)] });

scenes.push({ say: "Budget version: what if one card is missing? Kenma cannot be replaced: every other setter drops the team by sixteen points or more. Kuroo School Flag is still Japan only, and Kuroo from Fireworks Festival is only about a point behind him. Without Lev, Kuroo Fireworks costs about six points, without Hirugami about eight. Without Yamamoto, Tanaka from Sakura is nearly as good. Without Korai, Tanaka loses ten, but Bokuto from School Festival only about two. And Bokuto in Yamamoto's spot is even three points better, if you have him.", els: [
  { kind: "tag", x: 120, y: 110, text: "Budget: one SP missing" },
  C(110, 220, "No Kenma TE", "every other setter −16 points or worse", "r", "Kenma cannot be replaced"),
  C(110, 350, "No Kuroo Flag (Global)", "Kuroo Fireworks Festival · −1", "g", "Kuroo School Flag is still"),
  C(110, 480, "No Lev / no Hirugami", "Kuroo Fireworks Festival · −6 / −8", "b", "Without Lev"),
  C(1010, 220, "No Yamamoto", "Tanaka Sakura · about −1", "g", "Without Yamamoto", 820),
  C(1010, 350, "No Korai", "Bokuto ScF −2 · Tanaka Sakura −10", "r", "Without Korai", 820),
  C(1010, 500, "Bonus: Bokuto School Festival", "in Yamamoto's spot · +3 points", "", "Bokuto in Yamamoto's spot", 820)] });

scenes.push({ say: "Counters. As a defense you cannot change the specialty during the match, so pick it once. Power Attack is our pick. Receive comes in about two points behind. Quick costs about thirteen points and block about eleven. With Power, the team does best against quick teams with Atsumu and Hinata, up to forty percent. The hardest match-ups are around one win in five.", els: [
  { kind: "tag", x: 120, y: 110, text: "Counters · lineup specialty" },
  C(110, 220, "Power Attack (our pick)", "27 % as a defense", "g", "Power Attack is our pick", 1000),
  C(110, 370, "Receive", "about −2 points", "", "Receive comes in", 1000),
  C(110, 520, "Quick · Block", "about −13 · −11 points", "r", "Quick costs", 1000),
  C(110, 670, "With Power: best and worst", "quick teams up to 40 % · hardest about 20 %", "b", "does best against", 1000)] });

scenes.push({ say: "So where do your resources go? First, get Kenma and Yaku, because nobody replaces them. Second, Korai to resonance four with full potentials. Third, Kuroo to resonance four. Fourth, Yaku to resonance four. Fifth, Kenma, Lev and Hirugami to resonance four, and Yamamoto's potentials. Sixth, bonds. Memories come last, as long as no slot stays empty.", els: [
  { kind: "tag", x: 120, y: 110, text: "Upgrade order" },
  C(110, 210, "1", "Get Kenma TE + Yaku FF", "r", "First"),
  C(110, 330, "2", "Korai: R4 + full potentials", "", "Second"),
  C(110, 450, "3", "Kuroo: R4", "", "Third"),
  C(110, 570, "4", "Yaku: R4", "b", "Fourth"),
  C(1010, 210, "5", "Kenma · Lev · Hirugami: R4 · Yamamoto: potentials", "b", "Fifth", 820),
  C(1010, 330, "6", "Bonds to 5 stars", "g", "Sixth", 820),
  C(1010, 450, "7", "Memories (no empty slot)", "k", "Memories come last", 820)] });

// 14) Stärken, Schwächen, Fazit
scenes.push({ say: "What to watch out for. Use Power as your lineup specialty. And everything depends on perfect receives and on Korai's power: Kenma, Yaku and Korai come first. Until Kuroo School Flag reaches Global, you can test the team in our Peak simulator with the Japan pool. All lineups, potentials and memories are on Fly High Hub. See you on the court!", els: [
  { kind: "big", x: 120, y: 200, lines: ["Nekoma", "in Peak"], size: 118, at: 0.1 },
  { kind: "chip", x: 126, y: 470, head: "Lineup specialty", text: "Power (Receive about 2 points behind)", color: "r", w: 900, cue: "Use Power as" },
  { kind: "chip", x: 126, y: 610, head: "Build first", text: "Kenma TE · Yaku FF · Korai WS", color: "g", w: 900, cue: "Kenma, Yaku and Korai" },
  { kind: "tag", x: 126, y: 760, text: "fly-high-hub.pages.dev · Peak simulator", white: true, cue: "Peak simulator" },
  { kind: "logo", x: 1350, y: 260, at: 0.4, rot: 4 }] });

process.stdout.write(JSON.stringify({ id: "peak-team-nekoma-2026-12-23-v4", title: "Peak team: Nekoma with SP Yaku and SP Kuroo School Flag (v5)", poster: 6, scenes }, null, 1));
