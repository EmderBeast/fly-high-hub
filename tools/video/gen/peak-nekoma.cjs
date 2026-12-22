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
// Aufruf: node tools/video/gen/peak-nekoma.cjs > tools/video/videos/peak-team-nekoma-2026-12-22.json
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
const yakuGl = REL(K.yaku).gl, kurooGl = REL(K.kuroo).gl, now = new Date("2026-12-22T00:00Z");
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

// 2) Die sieben Karten (Bild aus dem Simulator)
scenes.push({ say: "Here is the lineup as our Peak simulator shows it. Kenma from Term-End sets. Lev from Term-End, Kuroo and Hirugami from Winter Sports play in the middle. Korai and Yamamoto from Sakura hit from the wings. Yaku is the libero, and the coach is Kurosu. No planned subs: these seven do everything. Every number in this video comes from our Peak simulator: this lineup as a defense against the eight strongest attacks in Japan, twelve hundred matches per test.", els: [
  { kind: "tag", x: 120, y: 110, text: "The lineup · Peak simulator" },
  { kind: "photo", x: 110, y: 200, w: 1060, h: 800, src: "vidx/peak-nekoma-lineup.webp", label: "PEAK SIMULATOR · LINEUP", rot: -1, at: 0.2 },
  { kind: "chip", x: 1250, y: 230, head: "Setter", text: "Kenma TE", cue: "Kenma from Term-End" },
  { kind: "chip", x: 1250, y: 360, head: "Middle", text: "Lev TE · Kuroo Flag · Hirugami WS", color: "b", w: 560, cue: "in the middle" },
  { kind: "chip", x: 1250, y: 540, head: "Wings", text: "Korai WS · Yamamoto Sakura", color: "g", w: 560, cue: "from the wings" },
  { kind: "chip", x: 1250, y: 700, head: "Libero · Coach", text: "Yaku FF · Kurosu", color: "p", w: 560, cue: "Yaku is the libero" },
  { kind: "stamp", x: 1250, y: 110, text: "No planned subs", cue: "No planned subs" },
  { kind: "chip", x: 1250, y: 850, w: 560, head: "Sim numbers", text: "Defense vs top 8 JP · 1,200 matches", color: "k", cue: "Every number" }] });

// 3) Startpositionen
const START = { 1: "kenma", 2: "korai", 3: "lev", 4: "yama", 5: "hiru", 6: "kuroo" };
scenes.push({ say: "Why everyone starts where he does. Kenma starts on position one, in the back row. So at the start three attackers stand at the net: Korai, Lev and Yamamoto. Each player has a partner on the diagonal: Kenma and Yamamoto, Korai and Hirugami, Lev and Kuroo. Diagonal partners are never in the front row together, so one Nekoma middle, Lev or Kuroo, is always at the net, and the two Winter Sports players are split as well.", els: [
  { kind: "tag", x: 120, y: 110, text: "Starting positions" },
  { kind: "court", x: 110, y: 260, left: "NEKOMA", right: " ", tokens: lineup(START), steps: [
    { cue: "three attackers", tokens: lineup(START, ["korai", "lev", "yama"]) },
    { cue: "Kenma and Yamamoto", tokens: lineup(START, ["kenma", "yama"]) },
    { cue: "Korai and Hirugami", tokens: lineup(START, ["korai", "hiru"]) },
    { cue: "Lev and Kuroo", tokens: lineup(START, ["lev", "kuroo"]) }], at: 0.2 },
  { kind: "chip", x: 1170, y: 240, head: "Position 1", text: "Kenma sets from the back row", cue: "Kenma starts on position one" },
  { kind: "chip", x: 1170, y: 380, head: "Front row at the start", text: "Korai · Lev · Yamamoto", color: "g", cue: "three attackers" },
  { kind: "chip", x: 1170, y: 520, head: "Diagonals", text: "Kenma–Yamamoto · Korai–Hirugami · Lev–Kuroo", color: "b", w: 640, cue: "on the diagonal" },
  { kind: "stamp", x: 1180, y: 700, text: "Always a Nekoma middle at the net", cue: "always at the net" }] });

// 4) Wann kommt Yaku rein? (Sim: applyLibero, Receive beim Anpfiff: Kuroo 5.973, Hirugami 5.449)
const S0 = { 1: "kenma", 2: "korai", 3: "lev", 4: "yama", 5: "yaku", 6: "kuroo" };
const S0c = { 1: "kenma", 2: "korai", 3: "lev", 4: "yama", 5: "hiru", 6: "yaku" };
scenes.push({ say: "Now the libero. Yaku may only stand on position five or six, in the back row, and he always comes in for a middle blocker. At the start, two middles are back there: Hirugami on five and Kuroo on six. The game takes the one with the lower receive, and normally that is Hirugami. At kick-off Kuroo has about five thousand nine hundred seventy receive, Hirugami only about five thousand four hundred fifty. So Yaku comes in for Hirugami. An earlier version of this video said Kuroo. That was wrong.", els: [
  { kind: "tag", x: 120, y: 110, text: "When does Yaku come in?" },
  { kind: "court", x: 110, y: 260, left: "NEKOMA", right: " ", tokens: lineup(START), steps: [
    { cue: "two middles are back there", tokens: lineup(START, ["hiru", "kuroo"]) },
    { cue: "So Yaku comes in for Hirugami", tokens: lineup(S0, ["yaku"]) }], at: 0.2 },
  { kind: "chip", x: 1170, y: 240, head: "Libero rule", text: "Only on 5 or 6 · always for a middle", color: "p", w: 640, cue: "position five or six" },
  { kind: "chip", x: 1170, y: 380, head: "Who goes out", text: "The middle with the lower receive", w: 640, cue: "lower receive" },
  { kind: "chip", x: 1170, y: 520, head: "Receive at kick-off", text: "Kuroo 5,973 · Hirugami 5,449", color: "b", w: 640, cue: "At kick-off" },
  { kind: "stamp", x: 1180, y: 700, text: "Yaku replaces Hirugami", cue: "So Yaku comes in for Hirugami" }] });

// 4b) Ausnahme: Bond Winter Sports (1213): kontert die eigene Lineup Specialty, +15 % Basic Stats für alle (5 Sterne), Winter Sports +20 % dazu.
scenes.push({ say: "There is one exception, and it comes from the Winter Sports bond of Korai and Hirugami. When your lineup specialty counters the opponent's, all your players get fifteen percent more basic stats, with the bond at five stars. Winter Sports players get another twenty percent on top, and receive is a basic stat. So Hirugami gets thirty-five percent, Kuroo only fifteen. Now Hirugami has about six thousand nine hundred fifty receive, Kuroo only six thousand six hundred eighty, and Yaku takes Kuroo instead. With Receive as your specialty, that happens against Quick teams. Even a one-star bond is enough to flip it.", els: [
  { kind: "tag", x: 120, y: 110, text: "Exception: the Winter Sports bond" },
  { kind: "court", x: 110, y: 260, left: "NEKOMA", right: " ", tokens: lineup(S0), steps: [
    { cue: "Yaku takes Kuroo instead", tokens: lineup(S0c, ["yaku", "hiru"]) }], at: 0.2 },
  { kind: "chip", x: 1170, y: 230, head: "Winter Sports · 5 stars", text: "You counter: everyone +15 % basic stats", color: "g", w: 660, cue: "When your lineup specialty counters" },
  { kind: "chip", x: 1170, y: 370, head: "Winter Sports players", text: "+20 % on top: Hirugami +35 %, Kuroo +15 %", color: "b", w: 660, cue: "another twenty percent" },
  { kind: "chip", x: 1170, y: 510, head: "Receive when you counter", text: "Hirugami 6,950 · Kuroo 6,679", w: 660, cue: "Now Hirugami has" },
  { kind: "stamp", x: 1180, y: 690, text: "Then Kuroo goes out", cue: "Yaku takes Kuroo instead" }] });

// 5) Rotation (Normalfall, im Sim nachgesehen)
const R1 = { 1: "korai", 2: "lev", 3: "yama", 4: "hiru", 5: "yaku", 6: "kenma" };
const R2 = { 1: "lev", 2: "yama", 3: "hiru", 4: "kuroo", 5: "kenma", 6: "korai" };
const R3 = { 1: "yama", 2: "hiru", 3: "kuroo", 4: "kenma", 5: "korai", 6: "yaku" };
scenes.push({ say: "How the team moves in the normal case. Yaku starts for Hirugami on five. Every time you win the serve back, everyone moves one spot. After the first rotation, Hirugami's spot is at the front, so Yaku leaves and Hirugami is at the net on four. At the same moment Kuroo reaches five, and Yaku comes right back in for him. After the second rotation, Yaku would have to go to the front row. He leaves, and Kuroo is back at the net on four, next to Hirugami: two big blockers side by side. Now Kenma and Korai are on five and six, so Yaku waits. One rotation later Lev reaches six, and Yaku comes in for Lev. A Peak set only goes to five points, so most sets end after one or two rotations.", els: [
  { kind: "tag", x: 120, y: 110, text: "Rotation and the libero" },
  { kind: "court", x: 110, y: 260, left: "NEKOMA", right: " ", tokens: lineup(S0, ["yaku"]), steps: [
    { cue: "After the first rotation", tokens: lineup(R1, ["hiru", "yaku"]) },
    { cue: "After the second rotation", tokens: lineup(R2, ["kuroo", "hiru"]) },
    { cue: "One rotation later", tokens: lineup(R3, ["yaku"]) }], at: 0.2 },
  { kind: "chip", x: 1170, y: 230, head: "Rotation 1", text: "Hirugami to the net · Yaku now covers Kuroo", w: 660, cue: "After the first rotation" },
  { kind: "chip", x: 1170, y: 370, head: "Rotation 2", text: "Yaku out · Kuroo on 4 next to Hirugami", color: "b", w: 660, cue: "After the second rotation" },
  { kind: "chip", x: 1170, y: 510, head: "Rotation 3", text: "Yaku in for Lev on 6", color: "p", w: 660, cue: "One rotation later" },
  { kind: "stamp", x: 1180, y: 690, text: "A set goes to 5 points", cue: "only goes to five points" }] });

// 5b) Kuroo MAINTAIN hinter Yaku (Discord-Frage 16.12.): S1 60011111 RoundStart + ComeOnPlayer, Buff gilt einen Ballwechsel.
scenes.push({ say: "A question from our Discord: when Yaku comes in for Kuroo, do you lose Kuroo's Maintain stacks? No, because there is nothing saved up. Maintain is handed out fresh at the start of every rally, one stack for every Nekoma player on the court, and it only lasts that rally. So while Yaku stands in for Kuroo there is no Maintain, and his memory and second skill pause too. His resonance four keeps working, it has no on-court condition in its skill text. The moment Kuroo is back, he gets the full stacks again in the next rally. In our sim the team even does a bit better when Kuroo is the one who goes out. But the game picks by receive on its own.", els: [
  { kind: "tag", x: 120, y: 110, text: "Yaku in for Kuroo: what happens to Maintain?" },
  { kind: "card", x: 1420, y: 150, id: K.kuroo, name: "KUROO", sub: "SP · SCHOOL FLAG", rot: 3, at: 0.2 },
  { kind: "chip", x: 110, y: 230, w: 1150, head: "Maintain is not saved up", text: "Fresh every rally: 1 stack per Nekoma player on court · lasts 1 rally", color: "b", cue: "handed out fresh" },
  { kind: "chip", x: 110, y: 400, w: 1150, head: "Kuroo behind Yaku", text: "No Maintain that rally · memory + skill 2 pause · resonance 4 keeps working", color: "r", cue: "there is no Maintain" },
  { kind: "chip", x: 110, y: 570, w: 1150, head: "Kuroo back on court", text: "Full stacks again in the next rally · nothing is lost", color: "g", cue: "The moment Kuroo is back" },
  { kind: "chip", x: 110, y: 740, w: 1150, head: "Sim · who goes out?", text: "Kuroo out: about +2.5 points vs the game's choice (defense)", color: "k", cue: "even does a bit better" },
  { kind: "stamp", x: 1350, y: 800, text: "Receive decides", cue: "picks by receive" }] });

// 6–12) Memory + Potentials je Spieler
const P = (k, mem, s4, s2, main, say, extra, mt) => ({ say: mt ? say + " " + mt[0] : say, els: [
  { kind: "tag", x: 120, y: 110, text: `${N[k]} · memory and potentials` },
  { kind: "card", x: 1400, y: 150, id: K[k], name: N[k].toUpperCase(), sub: "SP", rot: 3, at: 0.2 },
  { kind: "photo", x: 1330, y: 640, w: 480, h: 300, src: `mem/${mem[0]}.webp`, label: "MEMORY", rot: -2, cue: mem[2] },
  { kind: "chip", x: 110, y: 230, w: 1100, head: `Memory · ${mem[1]}`, text: mem[3], color: "p", cue: mem[2] },
  { kind: "chip", x: 110, y: 450, w: 1100, head: `Potentials · 4× ${s4[0]}`, text: s4[1], color: "g", cue: s4[2] },
  { kind: "chip", x: 110, y: 640, w: 1100, head: `2× ${s2[0]} · main stats`, text: `${s2[1]} · ${main}`, color: "b", cue: s2[2] },
  ...(mt ? [{ kind: "chip", x: 110, y: 830, w: 1100, head: "Memory test · Tier 1 vs Tier 5", text: mt[1], color: "k", cue: mt[2] }] : []),
  ...(extra || [])] });
scenes.push(P("yaku", [245303, "his own (Fireworks Festival)", "own memory", "Receive +24 % · Spirit up with every PERFECT touch"], ["Assist Receive", "PERFECT receive → next spike +30 % of the spiker's attack", "Assist Receive"], ["Supreme Receive", "Receive +15 %", "Supreme Receive"], "Receive, Strength, Spirit, Receive",
  "Yaku first, because everything starts with him. His third skill turns every normal receive into a perfect one while he is on the court. He wears his own memory: more receive, and more spirit with every perfect touch, which he gets all the time. On the potentials, four pieces of Assist Receive: after a perfect receive, the next spike gets extra power from the spiker's attack. Since Yaku makes almost every receive perfect, Korai, Lev and Yamamoto hit harder nearly every rally. Two pieces of Supreme Receive add plain receive.", null, ["Memory test in the sim: at tier one and at tier five every libero memory lands within about a point and a half of the others, and even no memory at all. That is basically noise. Yaku's third skill already makes the receive perfect, so more receive barely changes anything.", "All libero memories within ~1.5 points (even none) \u00b7 noise", "Memory test in the sim"]));
scenes.push(P("kenma", [235801, "his own (Term-End)", "own memory", "Set +24 % · first set each turn PERFECT after a PERFECT receive"], ["Precise Set", "Setting power +15 % of Set", "four pieces of Precise Set"], ["Precise Serve", "more Set", "Precise Serve"], "Set, Strength, Block, Set",
  "Kenma. His own memory gives more set, and his first set each turn is guaranteed perfect after a perfect receive. That is exactly what Yaku delivers, so Kenma's sets are perfect almost every time. A perfect set is the key for the whole team: Kenma's resonance four then gives the receivers more attack, and Lev's ultimate gets stronger. The potentials, four pieces of Precise Set with Precise Serve and set as main stat, all push his set, because every skill of his scales with set.", null, ["Memory test: Sugawara's After-School memory is the best at both tiers, about one and a half points ahead of his own at tier one and two and a half at tier five.", "Sugawara After-School \u00b7 Tier 1: +1.5 \u00b7 Tier 5: +2.5 points", "Memory test"]));
scenes.push(P("lev", [225802, "his own (Term-End)", "own memory", "Quick ATK +24 % · ATK Technique up after PERFECT set and PERFECT receive"], ["Rapid Quick Attack", "Quick ATK +5 % with every quick spike (up to 5×)", "Rapid Quick Attack"], ["Sharp Sense", "Quick ATK +15 %", "Sharp Sense"], "Quick, Strength, Spirit, Quick",
  "Lev. His own memory gives more quick attack, plus attack technique after a perfect set and again after a perfect receive. With Yaku and Kenma both pieces trigger almost every rally. His ultimate even ignores blocks when receive and set are both perfect. On the potentials, Rapid Quick Attack grows with every quick spike, and Sharp Sense adds quick attack. Lev is the main quick hitter, so everything goes into quick.", null, ["Memory test: Tsukishima's Fireworks Festival memory wins at both tiers, about one and a half points ahead at tier one and three and a half at tier five.", "Tsukishima Fireworks \u00b7 Tier 1: +1.5 \u00b7 Tier 5: +3.5 points", "Memory test"]));
scenes.push(P("korai", [215701, "his own (Winter Sports)", "own memory", "Basic Stats +12 % · ATK and DEF Technique up when he switches skill type"], ["Status EnH.", "Strength up when recovering stamina", "Status Enhancement"], ["Morale Surge", "Power ATK +15 %", "Morale Surge"], "Power, Power, Receive, Power",
  "Korai. His own memory gives more basic stats and adds attack and defense technique whenever he uses a different kind of skill than before. Korai serves, receives and spikes with one skill set, so these stacks fill quickly. High attack technique also unlocks the coach: Kurosu adds touch power when a player's attack technique is above forty percent. For potentials he takes Status Enhancement: strength whenever he recovers stamina, and Yaku's ultimate heals the whole court. Morale Surge and power main stats feed his power spike ultimate.", null, ["Memory test: nothing beats his own by more than a point, at tier one or at tier five. Just do not leave the slot empty, that costs about two and a half points.", "Tier 1 + Tier 5: his own is fine (all within 1 point) \u00b7 none: \u22122.5", "Memory test"]));
scenes.push(P("yama", [215005, "his own (Sakura)", "own memory", "Power ATK +24 % · Strength up with every PERFECT power spike"], ["Status EnH.", "Strength up when recovering stamina", "Status Enhancement"], ["Morale Surge", "Power ATK +15 %", "Morale Surge"], "Power, Strength, Spirit, Power",
  "Yamamoto. His own memory gives more power attack and strength for every perfect power spike of the team, and Korai and Yamamoto land those often. His skills stack Gritty Spirit with every good touch, and the bond Grit and Competitive shares those stacks with Kenma and gives Yamamoto extra receive. Like Korai he uses Status Enhancement, so Yaku's stamina heal turns into strength, and Morale Surge plus power main stats make his ultimate hit hard.", null, ["Memory test: at tier one Bokuto's Blazing Beach memory is the best, about two and a half points ahead of his own. At tier five Bokuto's two memories and Tanaka's are all only about a point ahead.", "Tier 1: Bokuto Blazing Beach +2.5 \u00b7 Tier 5: Bokuto or Tanaka +1", "Memory test"]));
scenes.push(P("hiru", [225203, "Aone (Blazing Beach)", "Aone's from Blazing Beach", "DEF Technique +12.8 % · in multi-player blocks: front row Block +12 %, himself +15 %"], ["Forceful Guard", "Spirit +15 % · after a Critical block, next skill stronger", "Forceful Guard"], ["Precise Block", "Block +15 %", "Precise Block"], "Block, Strength, Spirit, DEF Technique",
  "Hirugami does not wear his own memory, but Aone's from Blazing Beach. It boosts the whole front row's block whenever he blocks together with someone, and his own resonance four also triggers on multi-player blocks. With Lev or Kuroo always next to him at the net, he blocks in pairs most of the time. Forceful Guard and Precise Block with block main stats make every block count.", null, ["Memory test: Kuroo School Flag's memory and Tendo's are about a point ahead of Aone's at both tiers. That is basically equal.", "Tier 1 + Tier 5: Kuroo Flag or Tendo \u00b7 about +1 point \u00b7 Aone is fine", "Memory test"]));
scenes.push(P("kuroo", [221311, "Lev's normal memory", "memory of Lev", "Back row Receive +12 % while he is on the court"], ["Forceful Guard", "Spirit +15 % · after a Critical play, next skill stronger", "Forceful Guard"], ["Precise Block", "Block +15 %", "Precise Block"], "Block, Strength, Spirit, Block",
  "Kuroo from School Flag. He wears the memory of Lev's normal card: while Kuroo is on the court, the back row receives better, and this team lives on perfect receives. His skill Maintain gives stacks to him and one random teammate each round, more with more Nekoma players, and from four stacks his defensive plays are always critical. That is why Forceful Guard fits: after a critical block or receive, his next skill gets stronger. Precise Block and block main stats power his reset block ultimate.", null, ["Memory test: all middle blocker memories are within a point of each other at tier one and tier five. And here is a trick: with no memory at all, his receive drops just below Hirugami's, so Yaku takes Kuroo instead of Hirugami. In our sim that is about two points better as a defense.", "All within 1 point \u00b7 no memory: Yaku takes Kuroo, about +2 points", "Memory test"]));

// 13) Wie alles zusammenpasst
scenes.push({ say: "How it all fits together. Yaku makes the receive perfect. That makes Kenma's first set perfect through his memory. A perfect set and receive charge Lev's memory, make his ultimate ignore blocks, and Kenma's resonance four gives the attackers more power. Assist Receive on Yaku adds spike power on top. Attack technique keeps climbing from Korai's memory, Hirugami's third skill and Kuroo's Maintain, and above forty percent coach Kurosu adds even more touch power. Kurosu lowers awareness, but the Term-End bond of Kenma and Lev gives it back. The Winter Sports bond of Korai and Hirugami gives extra stats when the specialty counters the opponent.", els: [
  { kind: "tag", x: 120, y: 110, text: "How it all fits together" },
  { kind: "chip", x: 110, y: 220, head: "1 · Yaku (Skill 3)", text: "Normal receive → PERFECT", color: "p", w: 840, cue: "Yaku makes the receive perfect" },
  { kind: "chip", x: 110, y: 350, head: "2 · Kenma (Memory)", text: "First set PERFECT after a PERFECT receive", w: 840, cue: "Kenma's first set perfect" },
  { kind: "chip", x: 110, y: 480, head: "3 · Lev (Memory, Ultimate) · Kenma (Resonance 4)", text: "More ATK Technique · ultimate ignores blocks · attackers stronger", color: "b", w: 840, cue: "charge Lev's memory" },
  { kind: "chip", x: 110, y: 640, head: "4 · Yaku (Potential Assist Receive)", text: "Next spike +30 % of the spiker's attack", color: "g", w: 840, cue: "Assist Receive on Yaku" },
  { kind: "chip", x: 1010, y: 220, head: "5 · ATK Technique", text: "Korai (Memory) · Hirugami (Skill 3) · Kuroo (Maintain)", color: "k", w: 820, cue: "Attack technique keeps climbing" },
  { kind: "chip", x: 1010, y: 380, head: "6 · Coach Kurosu", text: "Touch power up above 40 % ATK Technique · Awareness −30 %", color: "r", w: 820, cue: "coach Kurosu" },
  { kind: "chip", x: 1010, y: 540, head: "Bond · Term-End", text: "Kenma + Lev: Awareness and Reflex +20 %", color: "b", w: 820, cue: "Term-End bond" },
  { kind: "chip", x: 1010, y: 690, head: "Bond · Winter Sports", text: "You counter: more stats, and Yaku takes Kuroo", color: "g", w: 820, cue: "Winter Sports bond" }] });

// 13b–13h) Pflichtteile Team-Video (Emder 16.12.2026), Zahlen tools/peak/teamvid/out (Abwehr, Basis 29,2 %, 1.200 Matches je Test)
const C = (x, y, head, text, color, cue, w) => ({ kind: "chip", x, y, w: w || 840, head, text, color, cue });
// Resonanz-Skala (Emder 22.12.2026): je Stufe Gewinn Abwehr/Angriff in Punkten + Grund. Zahlen: teamvid/reso.js (ladder),
// out/ladder.json (2.400 Matches je Seite), Kuroo/Yamamoto R2 nachgemessen mit 4.800 je Seite. Einstufung nach Mittel
// Abwehr/Angriff: ab 2,5 Must (grün), 1,2-2,5 Worth it (orange), darunter Can wait (grau).
const G = { korai: [[1.9, 1.6], [0.5, 0.7], [8.8, 6.4], [0.3, 1.9], [0, 0.1]], yaku: [[0.2, 0.2], [0.5, 0.2], [5.9, 5.2], [-0.5, -0.5], [0.5, 0.4]],
  kuroo: [[0, 0], [-2.1, -0.8], [3.2, 3.8], [-0.1, -0.1], [0.2, 0.2]], lev: [[1.9, 1.0], [0, 0.4], [3.2, 3.7], [-0.3, 0.3], [0.4, 0.2]],
  kenma: [[1.6, 1.1], [0, 0], [2.2, 3.0], [0.1, 0.7], [0.4, 0.7]], yama: [[1.5, 1.3], [1.1, 0.2], [0.2, 0.5], [-0.6, 0.5], [0.9, 0.7]],
  hiru: [[-0.2, 0.4], [0.5, 0.3], [1.6, 1.9], [1.2, 2.3], [0.9, 1.2]] };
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
R("korai", "Korai. Resonance two is worth it: his spikes get stronger every time he uses a skill. Resonance four is the biggest step of the whole team, about nine points as a defense. His jump serve, receive and block now always play critical and count as ultimates, and every ultimate raises his strength and spirit. After four, you can stop.",
  ["R2 · worth it", "Spike power +50 % of Power ATK per skill used (up to +150 %) · more when you counter", "", "Resonance two is worth it"],
  ["R4 · a must", "Serve, receive and block always critical and count as Ultimates · Strength and Spirit up", "g", "Resonance four is the biggest step"]);
R("yaku", "Yaku. Resonance two can wait: it makes some of his receives critical, but his third skill already makes them perfect. Resonance four is a must. He starts the match with five Analysis stacks, and as they grow, the whole team gets more defense technique and then more attack technique. About six points.",
  ["R2 · can wait", "Critical receive every 5 Analysis stacks + a critical save · receives are already PERFECT", "k", "Resonance two can wait"],
  ["R4 · a must", "Starts with 5 Analysis stacks · from 10: team DEF Technique +30 % · from 20: ATK Technique +30 %", "g", "Resonance four is a must"]);
R("kuroo", "Kuroo. You do not need resonance two, we measured nothing at all. Its extra Maintain stack needs five Nekoma players on court, and with less than resonance three his receive is below Hirugami's, so Yaku takes Kuroo himself out. Resonance three lifts him above Hirugami, which even costs a little on its own. Resonance four is the step: the whole team gets part of his strength and spirit, even while he is out, and his attacks become critical.",
  ["R2 · can wait · R3 alone costs a little", "R2: extra MAINTAIN stack needs 5 Nekoma on court · R3: receive passes Hirugami, Yaku swaps him instead", "k", "You do not need resonance two"],
  ["R4 · a must", "Team Strength and Spirit up (works from the bench) · from 2 MAINTAIN stacks: attacks always critical", "g", "Resonance four is the step"]);
R("lev", "Lev. Resonance two is worth it: players with Scoring Ace get more basic stats and recover stamina, and Lev starts the match with Scoring Ace. Resonance four is a must: every perfect touch of the team then makes the Scoring Ace's touches stronger. Three, five and six add next to nothing.",
  ["R2 · worth it", "Players with [Scoring Ace]: Basic Stats +15 %, Lev +15 % more · stamina back each round", "", "Resonance two is worth it"],
  ["R4 · a must", "Each PERFECT team touch: +20 % power for the Scoring Ace's touches this round", "g", "Resonance four is a must"]);
R("kenma", "Kenma. Resonance two is worth it: at the start of every round the team gets Maintain stacks, which raise spirit, and extra receive when you are behind. Resonance four is a must: after every perfect set, your attackers with receive skills get forty percent more attack.",
  ["R2 · worth it", "[Maintain] stacks every round · behind: team Receive +20 % · Spirit up", "", "Resonance two is worth it"],
  ["R4 · a must", "PERFECT set: Power and Quick ATK +40 % for players with receive skills · stronger back row receive", "g", "Resonance four is a must"]);
R("yama", "Yamamoto. Resonance two is a small but real gain, about one and a half points. After a perfect spike of your team, his next spike gets one hundred percent of his power attack on top. It triggers on almost every spike, but he already hits critical almost every time, so it does not change much. Nothing after resonance two is a big step.",
  ["R2 · worth it", "After a PERFECT team spike: next spike +100 % of Power ATK · he is already critical about 96 % of the time", "", "Resonance two is a small"],
  ["R3 to R6 · can wait", "R4 adds power on PERFECT touches, but measured under 1 point per step", "k", "Nothing after resonance two"]);
R("hiru", "Hirugami. Resonance two can wait, it only reacts to critical spikes of the opponent. Resonance four and five are worth it: in blocks with a partner the players with block skills get more basic stats, and five adds thirteen percent basic stats to him.",
  ["R2 · can wait", "Reacts to the opponent's critical spikes: shorter block cooldown, Spirit, a morale-breaking serve", "k", "Resonance two can wait"],
  ["R4 + R5 · worth it", "R4: multi blocks give Block players +20 % basic stats · R5: +13 % basic stats", "", "Resonance four and five"]);
scenes.push({ say: "All seven at a glance. Get resonance four on Korai first, then Yaku, then Kuroo and Lev, then Kenma. Those are the green fields. Hirugami and Yamamoto can wait the longest. Resonance six gives nothing on its own, it is only the max skill levels.", els: [
  { kind: "tag", x: 120, y: 90, text: "Resonance scale · defense / attack" },
  ...["korai", "yaku", "kuroo", "lev", "kenma", "hiru", "yama"].map((k, i) => scale(k, 110, 202 + i * 103, 1700, 92, false, ""))] });

scenes.push({ say: "Potentials, in order of importance. Without potentials Korai drops the team by twelve points and Yamamoto by seven, so the two power spikers come first. Hirugami and Lev follow with about four points, Yaku with two, Kuroo with one. Kenma's potentials do not show up in the sim at all. And you do not need level twelve everywhere: potentials at level six are almost as good.", els: [
  { kind: "tag", x: 120, y: 110, text: "Potentials by importance" },
  C(110, 220, "1 · Korai", "No potentials: −12 points", "r", "Korai drops"),
  C(110, 350, "2 · Yamamoto", "No potentials: −7 points", "r", "Yamamoto by seven"),
  C(110, 480, "3 · Hirugami · Lev", "about −4 points each", "", "Hirugami and Lev"),
  C(110, 610, "4 · Yaku · Kuroo", "−2 / −1 points", "b", "Yaku with two"),
  C(110, 740, "5 · Kenma", "no measurable loss", "g", "Kenma's potentials"),
  { kind: "stamp", x: 1100, y: 420, text: "Level 6 ≈ level 12", cue: "level six" }] });

scenes.push({ say: "Bonds. This team runs three bonds: Term-End for Kenma and Lev, Winter Sports for Korai and Hirugami, and Grit and Competitive for Yamamoto and Kenma. With all bonds at one star instead of five the team loses about two points, at three stars about one. Worth it, but after resonance and potentials.", els: [
  { kind: "tag", x: 120, y: 110, text: "Bond levels" },
  C(110, 220, "Term-End", "Kenma + Lev", "b", "Term-End"),
  C(110, 350, "Winter Sports", "Korai + Hirugami", "g", "Winter Sports"),
  C(110, 480, "Grit and Competitive", "Yamamoto + Kenma", "", "Grit and Competitive"),
  C(1010, 220, "1 star", "−2 points", "r", "at one star", 700),
  C(1010, 350, "3 stars", "−1 point", "", "three stars", 700),
  C(1010, 480, "5 stars", "full value", "g", "after resonance", 700)] });

scenes.push({ say: "The libero. Yaku is the best by far: every other libero is at least five points behind him, even at full resonance. A fresh Yaku at resonance one is about as good as the best of them, Nishinoya's After-School or Jazz version. Komori from Winter Break and Komi from School Festival are about eight to nine points behind full Yaku. Yaku always comes in for a middle, and as we saw, usually for Hirugami. And his memory? As shown, it barely matters, so do not spend on it.", els: [
  { kind: "tag", x: 120, y: 110, text: "Libero: low and high investment" },
  { kind: "card", x: 1420, y: 150, id: K.yaku, name: "YAKU", sub: "SP · FIREWORKS FESTIVAL", rot: 3, at: 0.2 },
  C(110, 220, "Yaku FF", "R6: best by far · R1: −7.5 points", "p", "Yaku is the best", 1100),
  C(110, 370, "Nishinoya After-School · Jazz", "R6: about −6, same level as Yaku R1", "", "Nishinoya's After-School", 1100),
  C(110, 520, "Komori Winter Break · Komi School Festival", "R6: about −8 to −9", "b", "Komori from Winter Break", 1100),
  C(110, 670, "Yaku's memory", "barely matters · spend elsewhere", "k", "his memory", 1100)] });

scenes.push({ say: "Budget version: what if one card is missing? Kenma cannot be replaced: every other setter drops the team by fourteen points or more. Without Kuroo School Flag, which is still Japan only, Kuroo from Fireworks Festival is the best middle, about five points behind. Without Lev or Hirugami, again Kuroo Fireworks, seven to nine behind. Without Yamamoto, Tanaka from Sakura is nearly as good. Without Korai, Tanaka loses ten. One surprise: Bokuto from School Festival in Korai's spot is four points better, if you have him, even though the Winter Sports bond is gone.", els: [
  { kind: "tag", x: 120, y: 110, text: "Budget: one SP missing" },
  C(110, 220, "No Kenma TE", "every other setter −14 points or worse", "r", "Kenma cannot be replaced"),
  C(110, 350, "No Kuroo Flag (Global)", "Kuroo Fireworks Festival · −5", "b", "Without Kuroo School Flag"),
  C(110, 480, "No Lev / no Hirugami", "Kuroo Fireworks Festival · −9 / −7", "b", "Without Lev or Hirugami"),
  C(1010, 220, "No Yamamoto", "Tanaka Sakura · about −2", "g", "Without Yamamoto", 820),
  C(1010, 350, "No Korai", "Tanaka Sakura · −10", "r", "Without Korai", 820),
  C(1010, 500, "Bonus: Bokuto School Festival", "in Korai's spot · +4 points", "", "Bokuto from School Festival", 820)] });

scenes.push({ say: "Counters. As a defense you cannot change the specialty during the match, so pick it once. All numbers in this video were measured with Receive. In today's sim, Power Attack does even better, about two and a half points, so that is the one to try first. Quick would cost ten points and block six. With Receive, the team is strongest against quick teams with Atsumu and Hinata, up to thirty-seven percent. It struggles against power attacks with Bokuto from School Festival, and with Power as your specialty that match-up gets clearly better.", els: [
  { kind: "tag", x: 120, y: 110, text: "Counters · lineup specialty" },
  C(110, 220, "Power Attack (try first)", "about +2.5 points vs Receive · Quick −10 · Block −6", "g", "Power Attack does even better", 1000),
  C(110, 370, "Receive: strong against", "Quick teams (Atsumu, Hinata Sakura) · up to 37 %", "b", "strongest against quick teams", 1000),
  C(110, 520, "Receive: weak against", "Power with Bokuto ScF · 12–16 % (with Power: 25 %)", "r", "It struggles", 1000)] });

scenes.push({ say: "So where do your resources go? First, get Kenma and Yaku, because nobody replaces them. Second, Korai to resonance four with full potentials. Third, Yaku to resonance four. Fourth, Kuroo and Lev to resonance four. Fifth, Kenma to resonance four and Yamamoto's potentials. Sixth, bonds and Hirugami. Memories come last: they move the team by three and a half points at most, and on Yaku barely at all.", els: [
  { kind: "tag", x: 120, y: 110, text: "Upgrade order" },
  C(110, 210, "1", "Get Kenma TE + Yaku FF", "r", "First"),
  C(110, 330, "2", "Korai: R4 + full potentials", "", "Second"),
  C(110, 450, "3", "Yaku: R4", "", "Third"),
  C(110, 570, "4", "Kuroo + Lev: R4", "b", "Fourth"),
  C(1010, 210, "5", "Kenma: R4 · Yamamoto: potentials", "b", "Fifth", 820),
  C(1010, 330, "6", "Bonds to 5 stars · Hirugami R4 to R5", "g", "Sixth", 820),
  C(1010, 450, "7", "Memories (≤ 3.5 points, Yaku: ~0)", "k", "Memories come last", 820)] });

// 14) Stärken, Schwächen, Fazit
scenes.push({ say: "What to watch out for. Use Power or Receive as your lineup specialty. A strong power team with Bokuto is the hardest match-up. And everything depends on perfect receives and on Korai's power: Kenma, Yaku and Korai come first. Until Kuroo School Flag reaches Global, you can test the team in our Peak simulator with the Japan pool. All lineups, potentials and memories are on Fly High Hub. See you on the court!", els: [
  { kind: "big", x: 120, y: 200, lines: ["Nekoma", "in Peak"], size: 118, at: 0.1 },
  { kind: "chip", x: 126, y: 470, head: "Lineup specialty", text: "Power (a bit ahead) or Receive", color: "r", w: 900, cue: "Use Power or Receive" },
  { kind: "chip", x: 126, y: 610, head: "Build first", text: "Kenma TE · Yaku FF · Korai WS", color: "g", w: 900, cue: "Kenma, Yaku and Korai" },
  { kind: "tag", x: 126, y: 760, text: "fly-high-hub.pages.dev · Peak simulator", white: true, cue: "Peak simulator" },
  { kind: "logo", x: 1350, y: 260, at: 0.4, rot: 4 }] });

process.stdout.write(JSON.stringify({ id: "peak-team-nekoma-2026-12-22", title: "Peak team: Nekoma with SP Yaku and SP Kuroo School Flag (v3)", poster: 6, scenes }, null, 1));
