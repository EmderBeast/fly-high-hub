// Peak-Meta-Team-Video "Nekoma mit SP Yaku und SP Kuroo School Flag" (Emre 14.12.2026).
// Wünsche: keine Sim-Zahlen; Aufstellung wie im Simulator; warum jeder wo startet, Rotation, wann Yaku reinkommt;
// je Spieler Memory + Potentials einfach erklärt (mit Quelle) und wie alles zusammenpasst.
// Team: Peak-Sim-Teamsuche (tools/peak/gsearch4.js a jp, KEEP = die 7 Karten, Start /tmp/nek-start.json) -> tools/peak/out/nek_atk.json,
// Builds (Memories/Potentials) = Meta-Builds der Peak-Seite (Yaku: Libero-Build wie Komi ScF). Bild der Aufstellung: Peak-Seite, Tab Lineup
// (wiki/img/vidx/peak-nekoma-lineup.webp). Libero-Regel aus wiki/lib/engine.js applyLibero (nur Pos 5/6, Rolle MB, schwächster Receive zuerst).
// Aufruf: node tools/video/gen/peak-nekoma.cjs > tools/video/videos/peak-team-nekoma-2026-12-14.json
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
scenes.push({ say: "Here is the lineup as our Peak simulator shows it. Kenma from Term-End sets. Lev from Term-End, Kuroo and Hirugami from Winter Sports play in the middle. Korai and Yamamoto from Sakura hit from the wings. Yaku is the libero, and the coach is Kurosu. No planned subs: these seven do everything.", els: [
  { kind: "tag", x: 120, y: 110, text: "The lineup · Peak simulator" },
  { kind: "photo", x: 110, y: 200, w: 1060, h: 800, src: "vidx/peak-nekoma-lineup.webp", label: "PEAK SIMULATOR · LINEUP", rot: -1, at: 0.2 },
  { kind: "chip", x: 1250, y: 230, head: "Setter", text: "Kenma TE", cue: "Kenma from Term-End" },
  { kind: "chip", x: 1250, y: 360, head: "Middle", text: "Lev TE · Kuroo Flag · Hirugami WS", color: "b", w: 560, cue: "in the middle" },
  { kind: "chip", x: 1250, y: 540, head: "Wings", text: "Korai WS · Yamamoto Sakura", color: "g", w: 560, cue: "from the wings" },
  { kind: "chip", x: 1250, y: 700, head: "Libero · Coach", text: "Yaku FF · Kurosu", color: "p", w: 560, cue: "Yaku is the libero" },
  { kind: "stamp", x: 1260, y: 860, text: "No planned subs", cue: "No planned subs" }] });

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
scenes.push({ say: "Now the libero. Yaku may only stand on position five or six, in the back row, and he always comes in for a middle blocker. At the start, two middles are in the back row: Hirugami on five and Kuroo on six. Yaku takes the one with the weaker receive, and that is Kuroo. Kuroo is not wasted on the bench: his resonance four, which gives the whole team strength and spirit, has no on-court condition in its skill text.", els: [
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

// 6–12) Memory + Potentials je Spieler
const P = (k, mem, s4, s2, main, say, extra) => ({ say, els: [
  { kind: "tag", x: 120, y: 110, text: `${N[k]} · memory and potentials` },
  { kind: "card", x: 1400, y: 150, id: K[k], name: N[k].toUpperCase(), sub: "SP", rot: 3, at: 0.2 },
  { kind: "photo", x: 1330, y: 640, w: 480, h: 300, src: `mem/${mem[0]}.webp`, label: "MEMORY", rot: -2, cue: mem[2] },
  { kind: "chip", x: 110, y: 230, w: 1100, head: `Memory · ${mem[1]}`, text: mem[3], color: "p", cue: mem[2] },
  { kind: "chip", x: 110, y: 450, w: 1100, head: `Potentials · 4× ${s4[0]}`, text: s4[1], color: "g", cue: s4[2] },
  { kind: "chip", x: 110, y: 640, w: 1100, head: `2× ${s2[0]} · main stats`, text: `${s2[1]} · ${main}`, color: "b", cue: s2[2] },
  ...(extra || [])] });
scenes.push(P("yaku", [245303, "his own (Fireworks Festival)", "own memory", "Receive +24 % · Spirit up with every PERFECT touch"], ["Assist Receive", "PERFECT receive → next spike +30 % of the spiker's attack", "Assist Receive"], ["Supreme Receive", "Receive +15 %", "Supreme Receive"], "Receive, Strength, Spirit, Receive",
  "Yaku first, because everything starts with him. His third skill turns every normal receive into a perfect one while he is on the court. He wears his own memory: more receive, and more spirit with every perfect touch, which he gets all the time. On the potentials, four pieces of Assist Receive: after a perfect receive, the next spike gets extra power from the spiker's attack. Since Yaku makes almost every receive perfect, Korai, Lev and Yamamoto hit harder nearly every rally. Two pieces of Supreme Receive add plain receive."));
scenes.push(P("kenma", [235801, "his own (Term-End)", "own memory", "Set +24 % · first set each turn PERFECT after a PERFECT receive"], ["Precise Set", "Setting power +15 % of Set", "four pieces of Precise Set"], ["Precise Serve", "more Set", "Precise Serve"], "Set, Strength, Block, Set",
  "Kenma. His own memory gives more set, and his first set each turn is guaranteed perfect after a perfect receive. That is exactly what Yaku delivers, so Kenma's sets are perfect almost every time. A perfect set is the key for the whole team: Kenma's resonance four then gives the receivers more attack, and Lev's ultimate gets stronger. The potentials, four pieces of Precise Set with Precise Serve and set as main stat, all push his set, because every skill of his scales with set."));
scenes.push(P("lev", [225802, "his own (Term-End)", "own memory", "Quick ATK +24 % · ATK Technique up after PERFECT set and PERFECT receive"], ["Rapid Quick Attack", "Quick ATK +5 % with every quick spike (up to 5×)", "Rapid Quick Attack"], ["Sharp Sense", "Quick ATK +15 %", "Sharp Sense"], "Quick, Strength, Spirit, Quick",
  "Lev. His own memory gives more quick attack, plus attack technique after a perfect set and again after a perfect receive. With Yaku and Kenma both pieces trigger almost every rally. His ultimate even ignores blocks when receive and set are both perfect. On the potentials, Rapid Quick Attack grows with every quick spike, and Sharp Sense adds quick attack. Lev is the main quick hitter, so everything goes into quick."));
scenes.push(P("korai", [215701, "his own (Winter Sports)", "own memory", "Basic Stats +12 % · ATK and DEF Technique up when he switches skill type"], ["Status EnH.", "Strength up when recovering stamina", "Status Enhancement"], ["Morale Surge", "Power ATK +15 %", "Morale Surge"], "Power, Power, Receive, Power",
  "Korai. His own memory gives more basic stats and adds attack and defense technique whenever he uses a different kind of skill than before. Korai serves, receives and spikes with one skill set, so these stacks fill quickly. High attack technique also unlocks the coach: Kurosu adds touch power when a player's attack technique is above forty percent. For potentials he takes Status Enhancement: strength whenever he recovers stamina, and Yaku's ultimate heals the whole court. Morale Surge and power main stats feed his power spike ultimate."));
scenes.push(P("yama", [215005, "his own (Sakura)", "own memory", "Power ATK +24 % · Strength up with every PERFECT power spike"], ["Status EnH.", "Strength up when recovering stamina", "Status Enhancement"], ["Morale Surge", "Power ATK +15 %", "Morale Surge"], "Power, Strength, Spirit, Power",
  "Yamamoto. His own memory gives more power attack and strength for every perfect power spike of the team, and Korai and Yamamoto land those often. His skills stack Gritty Spirit with every good touch, and the bond Grit and Competitive shares those stacks with Kenma and gives Yamamoto extra receive. Like Korai he uses Status Enhancement, so Yaku's stamina heal turns into strength, and Morale Surge plus power main stats make his ultimate hit hard."));
scenes.push(P("hiru", [225203, "Aone (Blazing Beach)", "Aone from Blazing Beach", "DEF Technique +12.8 % · in multi-player blocks: front row Block +12 %, himself +15 %"], ["Forceful Guard", "Spirit +15 % · after a Critical block, next skill stronger", "Forceful Guard"], ["Precise Block", "Block +15 %", "Precise Block"], "Block, Strength, Spirit, DEF Technique",
  "Hirugami does not wear his own memory, but Aone's from Blazing Beach. It boosts the whole front row's block whenever he blocks together with someone, and his own resonance four also triggers on multi-player blocks. With Lev or Kuroo always next to him at the net, he blocks in pairs most of the time. Other block memories, like Washio's, are almost as good. Forceful Guard and Precise Block with block main stats make every block count."));
scenes.push(P("kuroo", [221311, "Lev's normal memory", "memory of Lev", "Back row Receive +12 % while he is on the court"], ["Forceful Guard", "Spirit +15 % · after a Critical play, next skill stronger", "Forceful Guard"], ["Precise Block", "Block +15 %", "Precise Block"], "Block, Strength, Spirit, Block",
  "Kuroo from School Flag. He wears the memory of Lev's normal card: while Kuroo is on the court, the back row receives better, and this team lives on perfect receives. His skill Maintain gives stacks to him and one random teammate each round, more with more Nekoma players, and from four stacks his defensive plays are always critical. That is why Forceful Guard fits: after a critical block or receive, his next skill gets stronger. Precise Block and block main stats power his reset block ultimate."));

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

// 14) Stärken, Schwächen, Fazit
scenes.push({ say: "What to watch out for. The lineup specialty is receive. Receive counters quick teams, but power counters receive, so a strong power defense is the hardest match-up. And everything depends on perfect receives: keep Yaku and Kenma fully built first. Until Kuroo School Flag reaches Global, you can test the team in our Peak simulator with the Japan pool. All lineups, potentials and memories are on Fly High Hub. See you on the court!", els: [
  { kind: "big", x: 120, y: 200, lines: ["Nekoma", "in Peak"], size: 118, at: 0.1 },
  { kind: "chip", x: 126, y: 470, head: "Lineup specialty", text: "Receive · beats Quick · weak vs Power", color: "r", w: 900, cue: "The lineup specialty is receive" },
  { kind: "chip", x: 126, y: 610, head: "Build first", text: "Yaku FF and Kenma TE", color: "g", w: 900, cue: "keep Yaku and Kenma" },
  { kind: "tag", x: 126, y: 760, text: "fly-high-hub.pages.dev · Peak simulator", white: true, cue: "Peak simulator" },
  { kind: "logo", x: 1350, y: 260, at: 0.4, rot: 4 }] });

process.stdout.write(JSON.stringify({ id: "peak-team-nekoma-2026-12-14", title: "Peak meta team: Nekoma with SP Yaku and SP Kuroo School Flag", poster: 6, scenes }, null, 1));
