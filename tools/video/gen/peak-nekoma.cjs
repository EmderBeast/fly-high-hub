// Peak-Meta-Team-Video "Nekoma mit SP Yaku und SP Kuroo School Flag" (Emder 14.12.2026).
// Wünsche: keine Sim-Zahlen; Aufstellung wie im Simulator; warum jeder wo startet, Rotation, wann Yaku reinkommt;
// je Spieler Memory + Potentials einfach erklärt (mit Quelle) und wie alles zusammenpasst.
// Team: Peak-Sim-Teamsuche (tools/peak/gsearch4.js a jp, KEEP = die 7 Karten, Start /tmp/nek-start.json) -> tools/peak/out/nek_atk.json,
// Builds (Memories/Potentials) = Meta-Builds der Peak-Seite (Yaku: Libero-Build wie Komi ScF). Bild der Aufstellung: Peak-Seite, Tab Lineup
// (wiki/img/vidx/peak-nekoma-lineup.webp). Libero-Regel aus wiki/lib/engine.js applyLibero (nur Pos 5/6, Rolle MB, schwächster Receive zuerst).
// v2 (Emder 16.12.2026, Discord-Frage NoN4me1234): Kuroo-MAINTAIN hinter Yaku erklärt, je Spieler beste Memory Tier 1 + Tier 5,
// Resonanz-Fokus, Potentials nach Wichtigkeit, Bond-Stufen, Libero-Wahl, Budget, Konter, Upgrade-Reihenfolge (Pflichtteile aller
// Team-Videos, siehe tools/video/README.md). Zahlen: tools/peak/teamvid (Abwehr gegen die 8 stärksten JP-Angriffe, out/oA|oB|oC.json).
// Aufruf: node tools/video/gen/peak-nekoma.cjs > tools/video/videos/peak-team-nekoma-2026-12-16.json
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
const yakuGl = REL(K.yaku).gl, kurooGl = REL(K.kuroo).gl, now = new Date("2026-12-14T00:00Z");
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

// 4) Wann kommt Yaku rein?
const S0 = { 1: "kenma", 2: "korai", 3: "lev", 4: "yama", 5: "hiru", 6: "yaku" };
scenes.push({ say: "Now the libero. Yaku may only stand on position five or six, in the back row, and he always comes in for a middle blocker. At the start, two middles are in the back row: Hirugami on five and Kuroo on six. Yaku takes the one with the weaker receive, and that is Kuroo. Kuroo is not wasted on the bench: his resonance four, which gives the whole team strength and spirit, has no on-court condition in its skill text. His Maintain is a different story, more on that after the rotation.", els: [
  { kind: "tag", x: 120, y: 110, text: "When does Yaku come in?" },
  { kind: "court", x: 110, y: 260, left: "NEKOMA", right: " ", tokens: lineup(START), steps: [
    { cue: "two middles are in the back row", tokens: lineup(START, ["hiru", "kuroo"]) },
    { cue: "that is Kuroo", tokens: lineup(S0, ["yaku"]) }], at: 0.2 },
  { kind: "chip", x: 1170, y: 240, head: "Libero rule", text: "Only on 5 or 6 · always for a middle", color: "p", w: 640, cue: "position five or six" },
  { kind: "chip", x: 1170, y: 400, head: "Who goes out", text: "The middle with the weaker receive", w: 640, cue: "weaker receive" },
  { kind: "chip", x: 1170, y: 560, head: "Kuroo · Resonance 4", text: "Team Strength and Spirit up · no on-court condition", color: "b", w: 640, cue: "resonance four" }] });

// 5) Rotation
const R1 = { 1: "korai", 2: "lev", 3: "yama", 4: "hiru", 5: "yaku", 6: "kenma" };
const R2 = { 1: "lev", 2: "yama", 3: "hiru", 4: "kuroo", 5: "kenma", 6: "korai" };
const R3 = { 1: "yama", 2: "hiru", 3: "kuroo", 4: "kenma", 5: "korai", 6: "yaku" };
scenes.push({ say: "How the team moves. Every time you win the serve back, everyone moves one spot. After the first rotation, Hirugami comes to the net on four, and Yaku slides from six to five, so he stays. After the second rotation, Yaku would have to go to the front row. He leaves, and Kuroo comes back right at the net on four, next to Hirugami: two big blockers side by side. Now Kenma and Korai are on five and six, so Yaku waits. One rotation later Lev reaches six, and Yaku comes in for Lev. A Peak set only goes to five points, so most sets end after one or two rotations.", els: [
  { kind: "tag", x: 120, y: 110, text: "Rotation and the libero" },
  { kind: "court", x: 110, y: 260, left: "NEKOMA", right: " ", tokens: lineup(S0), steps: [
    { cue: "After the first rotation", tokens: lineup(R1, ["hiru", "yaku"]) },
    { cue: "After the second rotation", tokens: lineup(R2, ["kuroo", "hiru"]) },
    { cue: "One rotation later", tokens: lineup(R3, ["yaku"]) }], at: 0.2 },
  { kind: "chip", x: 1170, y: 230, head: "Rotation 1", text: "Hirugami to the net · Yaku stays (6 → 5)", w: 660, cue: "After the first rotation" },
  { kind: "chip", x: 1170, y: 370, head: "Rotation 2", text: "Yaku out · Kuroo back on 4 next to Hirugami", color: "b", w: 660, cue: "After the second rotation" },
  { kind: "chip", x: 1170, y: 510, head: "Rotation 3", text: "Yaku in for Lev on 6", color: "p", w: 660, cue: "One rotation later" },
  { kind: "stamp", x: 1180, y: 690, text: "A set goes to 5 points", cue: "only goes to five points" }] });

// 5b) Kuroo MAINTAIN hinter Yaku (Discord-Frage 16.12.): S1 60011111 RoundStart + ComeOnPlayer, Buff gilt einen Ballwechsel (Sim K[6001],
// JP-Mitschnitte ch1911/runs4: Träger wechselt jeden Ballwechsel). Sim: Kuroo 53 % der Ballwechsel auf dem Feld; Yaku für Hirugami -2,2 (Abwehr) / -4,7 (Angriff), je 2.400 Matches.
scenes.push({ say: "A question from our Discord: when Yaku comes in for Kuroo, do you lose all of Kuroo's Maintain stacks? No, because there is nothing saved up. Maintain is handed out fresh at the start of every rally, one stack for every Nekoma player on the court, and it only lasts that rally. Kuroo just has to be on the court when the rally starts. So while Yaku stands in for him there is no Maintain at all, and his memory and second skill pause too. The moment Kuroo is back, he gets the full stacks again in the very next rally. In our sim Kuroo is on the court in about half of all rallies. Should Yaku take Hirugami instead? No: that costs two points of win rate as a defense and almost five as an attack. Yaku for Kuroo stays the best choice.", els: [
  { kind: "tag", x: 120, y: 110, text: "Yaku in for Kuroo: what happens to Maintain?" },
  { kind: "card", x: 1420, y: 150, id: K.kuroo, name: "KUROO", sub: "SP · SCHOOL FLAG", rot: 3, at: 0.2 },
  { kind: "chip", x: 110, y: 230, w: 1150, head: "Maintain is not saved up", text: "Fresh every rally: 1 stack per Nekoma player on court · lasts 1 rally", color: "b", cue: "handed out fresh" },
  { kind: "chip", x: 110, y: 400, w: 1150, head: "Kuroo behind Yaku", text: "No Maintain that rally · memory + skill 2 pause · resonance 4 keeps working", color: "r", cue: "no Maintain at all" },
  { kind: "chip", x: 110, y: 570, w: 1150, head: "Kuroo back on court", text: "Full stacks again in the next rally · nothing is lost", color: "g", cue: "The moment Kuroo is back" },
  { kind: "chip", x: 110, y: 740, w: 1150, head: "Sim · who does Yaku replace?", text: "Kuroo: best · Hirugami: −2 points (defense), −5 (attack)", color: "k", cue: "Should Yaku take Hirugami" },
  { kind: "stamp", x: 1350, y: 800, text: "Yaku for Kuroo stays", cue: "stays the best choice" }] });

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
  "Yaku first, because everything starts with him. His third skill turns every normal receive into a perfect one while he is on the court. He wears his own memory: more receive, and more spirit with every perfect touch, which he gets all the time. On the potentials, four pieces of Assist Receive: after a perfect receive, the next spike gets extra power from the spiker's attack. Since Yaku makes almost every receive perfect, Korai, Lev and Yamamoto hit harder nearly every rally. Two pieces of Supreme Receive add plain receive.", null, ["Memory test in the sim: at tier one and at tier five every libero memory lands within about one point of the others, Nishinoya's from Jazz included, and even no memory at all. That is just noise. Yaku's third skill already makes the receive perfect, so more receive barely changes anything.", "All libero memories within ~1 point (incl. Nishinoya Jazz, even none) \u00b7 noise", "Memory test in the sim"]));
scenes.push(P("kenma", [235801, "his own (Term-End)", "own memory", "Set +24 % · first set each turn PERFECT after a PERFECT receive"], ["Precise Set", "Setting power +15 % of Set", "four pieces of Precise Set"], ["Precise Serve", "more Set", "Precise Serve"], "Set, Strength, Block, Set",
  "Kenma. His own memory gives more set, and his first set each turn is guaranteed perfect after a perfect receive. That is exactly what Yaku delivers, so Kenma's sets are perfect almost every time. A perfect set is the key for the whole team: Kenma's resonance four then gives the receivers more attack, and Lev's ultimate gets stronger. The potentials, four pieces of Precise Set with Precise Serve and set as main stat, all push his set, because every skill of his scales with set.", null, ["Memory test: Sugawara's After-School memory is the best at tier one and at tier five, about two to three points ahead of his own.", "Tier 1 + Tier 5: Sugawara After-School \u00b7 +2 to +3 points vs his own", "Memory test"]));
scenes.push(P("lev", [225802, "his own (Term-End)", "own memory", "Quick ATK +24 % · ATK Technique up after PERFECT set and PERFECT receive"], ["Rapid Quick Attack", "Quick ATK +5 % with every quick spike (up to 5×)", "Rapid Quick Attack"], ["Sharp Sense", "Quick ATK +15 %", "Sharp Sense"], "Quick, Strength, Spirit, Quick",
  "Lev. His own memory gives more quick attack, plus attack technique after a perfect set and again after a perfect receive. With Yaku and Kenma both pieces trigger almost every rally. His ultimate even ignores blocks when receive and set are both perfect. On the potentials, Rapid Quick Attack grows with every quick spike, and Sharp Sense adds quick attack. Lev is the main quick hitter, so everything goes into quick.", null, ["Memory test: Tendo's Winter Break memory wins at both tiers, about two points ahead of his own.", "Tier 1 + Tier 5: Tendo Winter Break \u00b7 about +2 points vs his own", "Memory test"]));
scenes.push(P("korai", [215701, "his own (Winter Sports)", "own memory", "Basic Stats +12 % · ATK and DEF Technique up when he switches skill type"], ["Status EnH.", "Strength up when recovering stamina", "Status Enhancement"], ["Morale Surge", "Power ATK +15 %", "Morale Surge"], "Power, Power, Receive, Power",
  "Korai. His own memory gives more basic stats and adds attack and defense technique whenever he uses a different kind of skill than before. Korai serves, receives and spikes with one skill set, so these stacks fill quickly. High attack technique also unlocks the coach: Kurosu adds touch power when a player's attack technique is above forty percent. For potentials he takes Status Enhancement: strength whenever he recovers stamina, and Yaku's ultimate heals the whole court. Morale Surge and power main stats feed his power spike ultimate.", null, ["Memory test: at tier one his own memory is the best. At tier five Futakuchi's After-School memory takes over, about two points ahead.", "Tier 1: his own \u00b7 Tier 5: Futakuchi After-School (about +2 points)", "Memory test"]));
scenes.push(P("yama", [215005, "his own (Sakura)", "own memory", "Power ATK +24 % · Strength up with every PERFECT power spike"], ["Status EnH.", "Strength up when recovering stamina", "Status Enhancement"], ["Morale Surge", "Power ATK +15 %", "Morale Surge"], "Power, Strength, Spirit, Power",
  "Yamamoto. His own memory gives more power attack and strength for every perfect power spike of the team, and Korai and Yamamoto land those often. His skills stack Gritty Spirit with every good touch, and the bond Grit and Competitive shares those stacks with Kenma and gives Yamamoto extra receive. Like Korai he uses Status Enhancement, so Yaku's stamina heal turns into strength, and Morale Surge plus power main stats make his ultimate hit hard.", null, ["Memory test: Futakuchi's After-School memory is the best at both tiers, one to two points ahead. You only have one copy, so give it to Korai or to Yamamoto.", "Tier 1 + Tier 5: Futakuchi After-School \u00b7 +1 to +2 \u00b7 only one copy", "Memory test"]));
scenes.push(P("hiru", [225203, "Aone (Blazing Beach)", "Aone's from Blazing Beach", "DEF Technique +12.8 % · in multi-player blocks: front row Block +12 %, himself +15 %"], ["Forceful Guard", "Spirit +15 % · after a Critical block, next skill stronger", "Forceful Guard"], ["Precise Block", "Block +15 %", "Precise Block"], "Block, Strength, Spirit, DEF Technique",
  "Hirugami does not wear his own memory, but Aone's from Blazing Beach. It boosts the whole front row's block whenever he blocks together with someone, and his own resonance four also triggers on multi-player blocks. With Lev or Kuroo always next to him at the net, he blocks in pairs most of the time. Forceful Guard and Precise Block with block main stats make every block count.", null, ["Memory test: at both tiers the best one is Kuroo School Flag's own memory, about three points ahead of Aone's.", "Tier 1 + Tier 5: Kuroo School Flag memory \u00b7 about +3 points vs Aone BB", "Memory test"]));
scenes.push(P("kuroo", [221311, "Lev's normal memory", "memory of Lev", "Back row Receive +12 % while he is on the court"], ["Forceful Guard", "Spirit +15 % · after a Critical play, next skill stronger", "Forceful Guard"], ["Precise Block", "Block +15 %", "Precise Block"], "Block, Strength, Spirit, Block",
  "Kuroo from School Flag. He wears the memory of Lev's normal card: while Kuroo is on the court, the back row receives better, and this team lives on perfect receives. His skill Maintain gives stacks to him and one random teammate each round, more with more Nekoma players, and from four stacks his defensive plays are always critical. That is why Forceful Guard fits: after a critical block or receive, his next skill gets stronger. Precise Block and block main stats power his reset block ultimate.", null, ["Memory test: Lev's memory stays on top at tier five. At tier one block memories like Tsukishima's are just as good, all within one point.", "Tier 5: Lev (normal) \u00b7 Tier 1: Lev, Tsukishima, Kuroo all equal", "Memory test"]));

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
  { kind: "chip", x: 1010, y: 690, head: "Bond · Winter Sports", text: "Korai + Hirugami: more stats when the specialty counters", color: "g", w: 820, cue: "Winter Sports bond" }] });

// 13b–13h) Pflichtteile Team-Video (Emder 16.12.2026), Zahlen tools/peak/teamvid/out (Abwehr, Basis 29,2 %, 1.200 Matches je Test)
const C = (x, y, head, text, color, cue, w) => ({ kind: "chip", x, y, w: w || 840, head, text, color, cue });
scenes.push({ say: "Which resonance matters most? We dropped one player at a time to resonance one, two or four and kept everyone else full. Korai is the big one: at resonance one or two the team loses about sixteen points, and only resonance four brings it back. Next come Yaku, Yamamoto and Lev, about eight points each at resonance one. Kuroo, Kenma and Hirugami cost about six. The good news: resonance four is enough for everyone. From four to six the sim shows no real gain.", els: [
  { kind: "tag", x: 120, y: 110, text: "Resonance: who first?" },
  C(110, 220, "1 · Korai WS", "R1 −17 · R2 −15 · R4 ≈ full", "r", "Korai is the big one"),
  C(110, 370, "2 · Yaku FF", "R1 −8.5 · R4 ≈ full", "p", "Next come Yaku"),
  C(110, 500, "3 · Yamamoto Sakura", "R1 −8.4 · R2 −3 · R4 ≈ full", "g", "Yamamoto"),
  C(110, 630, "4 · Lev TE", "R1 −8 · R4 ≈ full", "b", "and Lev"),
  C(1010, 220, "5 · Kuroo Flag · Kenma TE · Hirugami WS", "R1 about −6 each · R4 ≈ full", "k", "Kuroo, Kenma and Hirugami", 820),
  { kind: "stamp", x: 1050, y: 450, text: "R4 is enough for all", cue: "resonance four is enough" },
  C(1010, 640, "Points of win rate", "Defense vs top 8 JP attacks · 1,200 matches", "k", "From four to six", 820)] });

scenes.push({ say: "Potentials, in order of importance. Without potentials Korai drops the team by seventeen points and Yamamoto by nine, so the two power spikers come first. Lev and Yaku follow with about three points, Hirugami and Kuroo two or less. Kenma's potentials barely show up in the sim. And you do not need level twelve everywhere: potentials at level six are almost as good.", els: [
  { kind: "tag", x: 120, y: 110, text: "Potentials by importance" },
  C(110, 220, "1 · Korai", "No potentials: −17 points", "r", "Korai drops"),
  C(110, 350, "2 · Yamamoto", "No potentials: −9 points", "r", "Yamamoto by nine"),
  C(110, 480, "3 · Lev · Yaku", "about −3 points each", "", "Lev and Yaku"),
  C(110, 610, "4 · Hirugami · Kuroo", "−2.6 / −1.7 points", "b", "Hirugami and Kuroo"),
  C(110, 740, "5 · Kenma", "no measurable loss", "g", "Kenma's potentials"),
  { kind: "stamp", x: 1100, y: 420, text: "Level 6 ≈ level 12", cue: "level six" }] });

scenes.push({ say: "Bonds. This team runs three bonds: Term-End for Kenma and Lev, Winter Sports for Korai and Hirugami, and Grit and Competitive for Yamamoto and Kenma. With all bonds at one star instead of five the team loses almost four points, at three stars about two and a half. Worth it, but after resonance and potentials.", els: [
  { kind: "tag", x: 120, y: 110, text: "Bond levels" },
  C(110, 220, "Term-End", "Kenma + Lev", "b", "Term-End"),
  C(110, 350, "Winter Sports", "Korai + Hirugami", "g", "Winter Sports"),
  C(110, 480, "Grit and Competitive", "Yamamoto + Kenma", "", "Grit and Competitive"),
  C(1010, 220, "1 star", "−3.7 points", "r", "at one star", 700),
  C(1010, 350, "3 stars", "−2.4 points", "", "three stars", 700),
  C(1010, 480, "5 stars", "full value", "g", "after resonance", 700)] });

scenes.push({ say: "The libero. Yaku is the best by far. Even a fresh Yaku at resonance one still beats every other libero at full resonance except Komi from School Festival. Komi is the best backup at about six points behind, then Komori from Winter Break and Nishinoya from Jazz, about nine behind. Yaku always comes in for a middle, and as we saw, for Kuroo. And his memory? As shown, it does not matter, so do not spend on it.", els: [
  { kind: "tag", x: 120, y: 110, text: "Libero: low and high investment" },
  { kind: "card", x: 1420, y: 150, id: K.yaku, name: "YAKU", sub: "SP · FIREWORKS FESTIVAL", rot: 3, at: 0.2 },
  C(110, 220, "Yaku FF", "R6: best · R1: −8.5 points, still ahead of most", "p", "Yaku is the best", 1100),
  C(110, 370, "Komi School Festival", "R6: −6.5 · R1: −15", "", "Komi from School Festival", 1100),
  C(110, 520, "Komori Winter Break · Nishinoya Jazz", "R6: about −9", "b", "Komori from Winter Break", 1100),
  C(110, 670, "Yaku's memory", "does not matter · spend elsewhere", "k", "his memory", 1100)] });

scenes.push({ say: "Budget version: what if one card is missing? Kenma cannot be replaced: every other setter drops the team by more than twenty points. Without Kuroo School Flag, which is still Japan only, Kuroo from Fireworks Festival is the best middle, six points behind. Without Lev or Hirugami, again Kuroo Fireworks, eight to ten behind. Without Yamamoto, Tanaka from Sakura is nearly as good, only two points behind. Without Korai, Tanaka loses fifteen. One surprise: Bokuto from School Festival in Korai's spot is five points better, if you have him, even though the Winter Sports bond is gone.", els: [
  { kind: "tag", x: 120, y: 110, text: "Budget: one SP missing" },
  C(110, 220, "No Kenma TE", "every other setter −21 points or worse", "r", "Kenma cannot be replaced"),
  C(110, 350, "No Kuroo Flag (Global)", "Kuroo Fireworks Festival · −6", "b", "Without Kuroo School Flag"),
  C(110, 480, "No Lev / no Hirugami", "Kuroo Fireworks Festival · −8 / −10", "b", "Without Lev or Hirugami"),
  C(1010, 220, "No Yamamoto", "Tanaka Sakura · −2", "g", "Without Yamamoto", 820),
  C(1010, 350, "No Korai", "Tanaka Sakura · −15", "r", "Without Korai", 820),
  C(1010, 500, "Bonus: Bokuto School Festival", "in Korai's spot · +5 points", "", "Bokuto from School Festival", 820)] });

scenes.push({ say: "Counters. As a defense you cannot change the specialty during the match, so pick it once. Receive is right: quick would cost fourteen points and block ten. Receive beats the quick teams, and against them this lineup wins up to forty-four percent. It struggles against power attacks with Bokuto from School Festival and against the Konoha and Kuroo School Flag receive team, both below twenty percent.", els: [
  { kind: "tag", x: 120, y: 110, text: "Counters · lineup specialty" },
  C(110, 220, "Receive (keep it)", "best choice · quick −14 · block −10", "g", "Receive is right", 1000),
  C(110, 370, "Strong against", "Quick attacks (Atsumu WB, Hinata Sakura) · up to 44 %", "b", "beats the quick teams", 1000),
  C(110, 520, "Weak against", "Power with Bokuto ScF · Konoha ScF + Kuroo Flag · under 20 %", "r", "It struggles", 1000)] });

scenes.push({ say: "So where do your resources go? First, get Kenma and Yaku, because nobody replaces them. Second, Korai to resonance four with full potentials. Third, Yamamoto's potentials and resonance two. Fourth, Yaku and Lev to resonance four. Fifth, Kuroo, Kenma and Hirugami to resonance four. Sixth, bonds to five stars. Memories come last: they move the team by three points at most, and on Yaku not at all.", els: [
  { kind: "tag", x: 120, y: 110, text: "Upgrade order" },
  C(110, 210, "1", "Get Kenma TE + Yaku FF", "r", "First"),
  C(110, 330, "2", "Korai: R4 + full potentials", "", "Second"),
  C(110, 450, "3", "Yamamoto: potentials + R2", "", "Third"),
  C(110, 570, "4", "Yaku + Lev: R4", "b", "Fourth"),
  C(1010, 210, "5", "Kuroo, Kenma, Hirugami: R4", "b", "Fifth", 820),
  C(1010, 330, "6", "Bonds to 5 stars", "g", "Sixth", 820),
  C(1010, 450, "7", "Memories (≤ 3 points, Yaku: 0)", "k", "Memories come last", 820)] });

// 14) Stärken, Schwächen, Fazit
scenes.push({ say: "What to watch out for. The lineup specialty is receive. Receive counters quick teams, but power counters receive, so a strong power defense is the hardest match-up. And everything depends on perfect receives and on Korai's power: Kenma, Yaku and Korai come first. Until Kuroo School Flag reaches Global, you can test the team in our Peak simulator with the Japan pool. All lineups, potentials and memories are on Fly High Hub. See you on the court!", els: [
  { kind: "big", x: 120, y: 200, lines: ["Nekoma", "in Peak"], size: 118, at: 0.1 },
  { kind: "chip", x: 126, y: 470, head: "Lineup specialty", text: "Receive · beats Quick · weak vs Power", color: "r", w: 900, cue: "The lineup specialty is receive" },
  { kind: "chip", x: 126, y: 610, head: "Build first", text: "Kenma TE · Yaku FF · Korai WS", color: "g", w: 900, cue: "Kenma, Yaku and Korai" },
  { kind: "tag", x: 126, y: 760, text: "fly-high-hub.pages.dev · Peak simulator", white: true, cue: "Peak simulator" },
  { kind: "logo", x: 1350, y: 260, at: 0.4, rot: 4 }] });

process.stdout.write(JSON.stringify({ id: "peak-team-nekoma-2026-12-16", title: "Peak team: Nekoma with SP Yaku and SP Kuroo School Flag (v2)", poster: 6, scenes }, null, 1));
