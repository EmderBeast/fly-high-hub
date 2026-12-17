// "Rating your teams" Folge 2: node tools/video/gen/viewer2.cjs [YYYY-MM-DD] > tools/video/videos/viewer-2-<date>.json
// CC-Team eines Discord-Mitglieds (14.12.2026, Global, Gegner Quick, CC-Sim 4.63.301, Builds Lv 80, Average-Potentials + Average-Coach Ukai per HFH.avgTeam/avgCoachOf).
// Zahlen: 400 Spiele je Variante (Emder: average, nicht perfekt), Score in % des besten Plans aus seinen 13 Karten (Doku /mnt/project-files/peak-illg3/illg3-cc-analysis-en.md).
// Bild: wiki/img/vidx/cc-viewer2-subs.webp = CC-Sim "Team herunterladen" + Wechsel-Pfeile (Emder 14.12.: Wechsel immer mit Pfeilen + Ballwechsel).
const date = process.argv[2] || new Date().toISOString().slice(0, 10);
const T = (pos, id, name, hl) => ({ side: "L", pos, id, name, hl: !!hl });
const ID = { korai: 5701, hiru: 5702, kuroo: 5302, tanaka: 1105, kai: 1302, kenma: 5801, aone: 5103, oikawa: 5501, lev: 5802, suga: 5102, futa: 5104, kunimi: 5401 };
const NM = { korai: "HOSHIUMI", hiru: "HIRUGAMI", kuroo: "KUROO", tanaka: "TANAKA", kai: "KAI", kenma: "KENMA", aone: "AONE", oikawa: "OIKAWA", lev: "LEV", suga: "SUGAWARA", futa: "FUTAKUCHI", kunimi: "KUNIMI" };
const L = (o, hl = []) => Object.entries(o).map(([p, k]) => T(+p, ID[k], NM[k], hl.includes(k)));
const HIS = { 1: "korai", 2: "hiru", 3: "kuroo", 4: "tanaka", 5: "kai", 6: "kenma" };
const NEW0 = { 1: "korai", 2: "hiru", 3: "kuroo", 4: "aone", 5: "kai", 6: "kenma" };
const NEW1 = { 1: "korai", 2: "hiru", 3: "lev", 4: "oikawa", 5: "suga", 6: "kenma" };
const scenes = [];

scenes.push({ say: "Rating your teams, episode two. A member of our Discord sent us their Club Contest team for Global, with four planned subs. We tested it in our simulator against a quick boss, four hundred matches per version, with average potentials and an average coach. Their subs reach about seventy-five percent of what their own cards can do. Three changes take it to ninety-nine.", els: [
  { kind: "big", x: 120, y: 230, lines: ["Rating your", "teams #2"], size: 120, at: 0.1 },
  { kind: "tag", x: 126, y: 520, text: "Global · vs Quick · average builds · CC sim 4.63.301", cue: "against a quick boss" },
  { kind: "chip", x: 126, y: 640, head: "Their subs", text: "~75 % of their best", color: "r", cue: "seventy-five percent", anim: "up" },
  { kind: "chip", x: 126, y: 780, head: "Fixed", text: "99 % · same 13 cards", color: "g", cue: "ninety-nine", anim: "up" }] });

scenes.push({ say: "Here is the team. Hoshiumi and Hirugami from Winter Sports, Kuroo from Fireworks Festival, Tanaka and Kai, and Kenma from Term-End. Yaku is the libero for the middle blocker. On the bench: Futakuchi, Aone, Lev, Oikawa, Kunimi and Sugawara. Their plan: Futakuchi and Aone after the first rally, Oikawa and Lev after the second.", els: [
  { kind: "tag", x: 120, y: 110, text: "The team" },
  { kind: "court", x: 110, y: 260, left: "DISCORD TEAM", right: " ", tokens: L(HIS), at: 0.2 },
  { kind: "chip", x: 1080, y: 240, head: "Libero", text: "Yaku SSR · for the middle", color: "p", w: 700, cue: "Yaku is the libero" },
  { kind: "chip", x: 1080, y: 370, head: "Bench", text: "Futakuchi · Aone · Lev · Oikawa · Kunimi · Sugawara", color: "k", w: 700, cue: "On the bench" },
  { kind: "chip", x: 1080, y: 530, head: "After rally 1", text: "Futakuchi AS · Aone AS", color: "b", w: 700, cue: "after the first rally" },
  { kind: "chip", x: 1080, y: 660, head: "After rally 2", text: "Oikawa ScF · Lev TE", color: "b", w: 700, cue: "after the second" }] });

scenes.push({ say: "The key number first. In the best version of this team, Hoshiumi scores eighty-six percent of all points. Every ball that goes to another spiker is a ball Hoshiumi does not hit. In their plan, Futakuchi stays on the court all match and takes those balls. If we keep Futakuchi on the court in the fixed team, the score drops by two thirds.", els: [
  { kind: "tag", x: 120, y: 110, text: "The problem · too many spikers" },
  { kind: "card", x: 1250, y: 200, id: ID.korai, name: "HOSHIUMI", sub: "SP · WINTER SPORTS", rot: 3, at: 0.2 },
  { kind: "chip", x: 140, y: 260, head: "Share of the score", text: "Hoshiumi 86 %", color: "g", w: 760, cue: "eighty-six percent" },
  { kind: "chip", x: 140, y: 400, head: "Extra spikers", text: "Kai · Tanaka · Futakuchi take his balls", color: "r", w: 760, cue: "another spiker" },
  { kind: "stamp", x: 160, y: 600, text: "Futakuchi stays: −67 %", red: true, cue: "drops by two thirds" }] });

scenes.push({ say: "So here is the fix. Start Aone on spot four instead of Tanaka. After the first rally, make three subs at once. Oikawa comes in for Aone. Lev comes in for Kuroo. And Sugawara comes in for Kai. Tanaka, Kunimi and Futakuchi stay on the bench. That is ninety-nine percent of the best plan we found, with one sub left over.", els: [
  { kind: "tag", x: 120, y: 110, text: "The fix · 3 subs after rally 1" },
  { kind: "photo", x: 100, y: 200, w: 1150, h: 720, src: "vidx/cc-viewer2-subs.webp", label: "CC SIMULATOR · SUBS", rot: -1, at: 0.2 },
  { kind: "chip", x: 1320, y: 220, head: "Start", text: "Aone on spot 4", color: "k", w: 520, cue: "Start Aone" },
  { kind: "chip", x: 1320, y: 350, head: "After rally 1", text: "Oikawa for Aone", w: 520, cue: "Oikawa comes in" },
  { kind: "chip", x: 1320, y: 480, head: "After rally 1", text: "Lev for Kuroo", color: "b", w: 520, cue: "Lev comes in" },
  { kind: "chip", x: 1320, y: 610, head: "After rally 1", text: "Sugawara for Kai", color: "g", w: 520, cue: "Sugawara comes in" },
  { kind: "stamp", x: 1330, y: 790, text: "99 %", cue: "ninety-nine percent" }] });

scenes.push({ say: "Why Oikawa goes on spot four. His first skill makes the player diagonal to him Inspired, with more awareness, reflex and basic stats. Hoshiumi stands on one, and one and four are diagonal. Put Oikawa on spot two instead, and the team loses forty-five percent.", els: [
  { kind: "tag", x: 120, y: 110, text: "Oikawa · spot 4 is diagonal" },
  { kind: "court", x: 110, y: 260, left: "AFTER RALLY 1", right: " ", tokens: L(NEW1, ["korai", "oikawa"]), at: 0.2 },
  { kind: "chip", x: 1080, y: 250, head: "Oikawa ScF · Skill 1", text: "Diagonal player gets Inspired", w: 720, cue: "His first skill" },
  { kind: "chip", x: 1080, y: 390, head: "Spot 1 ↔ spot 4", text: "Hoshiumi Inspired every rally", color: "g", w: 720, cue: "one and four are diagonal" },
  { kind: "stamp", x: 1100, y: 580, text: "Spot 2: −45 %", red: true, cue: "forty-five percent" }] });

scenes.push({ say: "Why Aone starts at all. He is only there for one rally. His first skill raises block for every player with a block skill at the start of a round, and buffs he already gave stay after he leaves. Then Oikawa takes his spot, so Aone never takes a ball from Hoshiumi. Starting Tanaka there instead costs twelve percent, even when Tanaka gets the ball.", els: [
  { kind: "tag", x: 120, y: 110, text: "Aone · one rally, then out" },
  { kind: "court", x: 110, y: 260, left: "START", right: " ", tokens: L(NEW0, ["aone"]), at: 0.2 },
  { kind: "chip", x: 1080, y: 250, head: "Aone AS · Skill 1", text: "Block up for the block players", color: "b", w: 720, cue: "His first skill" },
  { kind: "chip", x: 1080, y: 390, head: "After he leaves", text: "Given buffs stay", color: "g", w: 720, cue: "stay after he leaves" },
  { kind: "stamp", x: 1100, y: 580, text: "Tanaka instead: −12 %", red: true, cue: "twelve percent" }] });

scenes.push({ say: "Lev and Sugawara. Lev from Term-End starts with Scoring Ace, and whoever scores, almost always Hoshiumi, gets Scoring Ace and its basic stats. His second resonance adds even more for Scoring Ace players. Keeping Kuroo instead costs eleven percent. Sugawara from After-School is a setter: his third skill and fourth resonance give the whole team basic stats and stamina, and he never takes a spike.", els: [
  { kind: "tag", x: 120, y: 110, text: "Lev and Sugawara" },
  { kind: "card", x: 1080, y: 200, id: ID.lev, name: "LEV", sub: "SP · TERM-END", rot: -3, cue: "Lev from Term-End" },
  { kind: "card", x: 1440, y: 260, id: ID.suga, name: "SUGAWARA", sub: "SP · AFTER-SCHOOL", rot: 4, cue: "Sugawara from After-School" },
  { kind: "chip", x: 140, y: 250, head: "Lev · Skill 3 + Resonance 2", text: "Scoring Ace for the scorer", color: "b", w: 820, cue: "starts with Scoring Ace" },
  { kind: "stamp", x: 160, y: 420, text: "Kuroo stays: −11 %", red: true, cue: "eleven percent" },
  { kind: "chip", x: 140, y: 580, head: "Sugawara · Skill 3 + Resonance 4", text: "Team basic stats + stamina · no spikes", color: "g", w: 820, cue: "his third skill" }] });

scenes.push({ say: "What not to touch. Hirugami must start: Hoshiumi and Hirugami share the Winter Sports bond, and Hirugami's Role Swap gives the team attack and defense technique. And what about Kunimi for receive six? A bigger counter bonus, but he only gets there by taking Hirugami's spot, minus sixty-six percent, or Aone's, minus ten.", els: [
  { kind: "tag", x: 120, y: 110, text: "Keep · Hirugami" },
  { kind: "card", x: 1250, y: 200, id: ID.hiru, name: "HIRUGAMI", sub: "SP · WINTER SPORTS", rot: 3, at: 0.2 },
  { kind: "chip", x: 140, y: 250, head: "Bond Winter Sports", text: "Hoshiumi + Hirugami at the start", color: "b", w: 820, cue: "Winter Sports bond" },
  { kind: "chip", x: 140, y: 390, head: "Hirugami · Role Swap", text: "Team ATK + DEF Technique", color: "g", w: 820, cue: "Role Swap" },
  { kind: "chip", x: 140, y: 560, head: "Kunimi · Receive 6/7", text: "For Hirugami −66 % · for Aone −10 %", color: "r", w: 820, cue: "What about Kunimi" }] });

// Discord-Fragen nach dem ersten Post (14.12.2026), alle mit Average-Builds, 400 Spiele, % von "mein Plan" (251,5 M); Oikawa für Aone nach Rally 1 überall
scenes.push({ say: "Our Discord had questions, so we tested them all. Every number from here is against our plan as one hundred percent, with average potentials and an average coach. First: why not keep Kuroo and Lev both? Put Lev in for Kai, keep Kuroo, and Sugawara never comes in. That is seventy-five percent. Lev for Kai and Sugawara for Kuroo is even lower, seventy-two. Sugawara on spot three stands at the net, where you lose a front-row player.", els: [
  { kind: "tag", x: 120, y: 110, text: "Your questions · Kuroo and Lev both?" },
  { kind: "chip", x: 140, y: 240, head: "Our plan", text: "Lev for Kuroo · Sugawara for Kai = 100 %", color: "g", w: 1000, cue: "one hundred percent" },
  { kind: "chip", x: 140, y: 380, head: "Lev for Kai · Kuroo stays", text: "Sugawara never comes in = 75 %", color: "r", w: 1000, cue: "keep Kuroo and Lev both" },
  { kind: "chip", x: 140, y: 520, head: "Lev for Kai · Sugawara for Kuroo", text: "72 %", color: "r", w: 1000, cue: "even lower" },
  { kind: "card", x: 1300, y: 230, id: ID.kuroo, name: "KUROO", sub: "SP · FIREWORKS FESTIVAL", rot: 3, at: 0.3 }] });

scenes.push({ say: "Second: Sugawara's fourth resonance works from the bench too. Attack technique on every point, up to twelve percent, and defense technique. That is true, and the simulator already counts it in every version. But his plus ten percent basic stats, his second resonance, his set skill and his memory only work on the court. Leave him on the bench all match and the best you get is ninety-one percent, with Futakuchi or Tanaka for Kai.", els: [
  { kind: "tag", x: 120, y: 110, text: "Your questions · Sugawara only on the bench?" },
  { kind: "card", x: 1300, y: 230, id: ID.suga, name: "SUGAWARA", sub: "SP · AFTER-SCHOOL", rot: 3, at: 0.3 },
  { kind: "chip", x: 140, y: 240, head: "Resonance 4 · also from the bench", text: "ATK Technique up to 12 % · DEF Technique", color: "b", w: 1000, cue: "works from the bench too" },
  { kind: "chip", x: 140, y: 380, head: "Only on the court", text: "Basic Stats +10 % · Resonance 2 · set skill · memory", color: "k", w: 1000, cue: "only work on the court" },
  { kind: "chip", x: 140, y: 540, head: "Sugawara stays on the bench", text: "Futakuchi or Tanaka for Kai 91 % · Kai stays 86 %", color: "r", w: 1000, cue: "Leave him on the bench" }] });

scenes.push({ say: "Third: his first skill halves the team's stamina when he comes in. Does that hurt? No. The lost stamina turns into basic stats, he heals the team for four rounds, and the coach still recovers stamina. And what if Lev comes in for Sugawara later, with Kuroo staying? After rally two, sixty-nine percent. After rally three, seventy-five. After rally four, seventy-nine. The longer Sugawara stays, the better.", els: [
  { kind: "tag", x: 120, y: 110, text: "Your questions · stamina and Lev for Sugawara" },
  { kind: "chip", x: 140, y: 240, head: "Sugawara · Skill 3", text: "Stamina halved → Basic Stats · then 4 rounds of healing", color: "g", w: 1000, cue: "halves the team's stamina" },
  { kind: "chip", x: 140, y: 400, head: "Lev for Sugawara after rally 2", text: "69 %", color: "r", w: 640, cue: "After rally two" },
  { kind: "chip", x: 140, y: 530, head: "after rally 3", text: "75 %", color: "r", w: 640, cue: "After rally three" },
  { kind: "chip", x: 140, y: 660, head: "after rally 4", text: "79 %", color: "r", w: 640, cue: "After rally four" },
  { kind: "stamp", x: 900, y: 560, text: "Let Sugawara stay", cue: "The longer Sugawara stays" }] });

scenes.push({ say: "Last: Futakuchi's second resonance. When his block comes off cooldown, the whole team gets basic stats, and that buff stays after he leaves. Aone's ultimate puts every block on cooldown, so the idea is to keep both on the court. The simulator has that combo. It reaches sixty-three percent, because Futakuchi spikes and both take spots that Oikawa, Lev and Sugawara use better. And subbing Kenma out for Lev, with Kuroo staying, is sixty-nine to seventy-three percent.", els: [
  { kind: "tag", x: 120, y: 110, text: "Your questions · Futakuchi + Aone combo" },
  { kind: "card", x: 1300, y: 230, id: ID.futa, name: "FUTAKUCHI", sub: "SP · AFTER-SCHOOL", rot: 3, at: 0.3 },
  { kind: "chip", x: 140, y: 240, head: "Futakuchi · Resonance 2", text: "Block off cooldown → team Basic Stats (stays)", color: "b", w: 1000, cue: "second resonance" },
  { kind: "chip", x: 140, y: 380, head: "Futakuchi + Aone stay on court", text: "63 %", color: "r", w: 1000, cue: "sixty-three percent" },
  { kind: "chip", x: 140, y: 520, head: "Lev for Kenma · Kuroo stays", text: "69–73 %", color: "r", w: 1000, cue: "subbing Kenma out" }] });

scenes.push({ say: "Final rating: a strong roster, and the four sub slots were there. The fix is to bring in players who power Hoshiumi instead of spikers who share his balls. Want your team rated? Post it in our Discord, or test it yourself in the Club Contest simulator on Fly High Hub. See you on the court!", els: [
  { kind: "big", x: 120, y: 250, lines: ["Send us your", "team!"], size: 120, at: 0.1 },
  { kind: "chip", x: 126, y: 530, head: "Rating", text: "Roster A · subs: power Hoshiumi", color: "g", w: 760, cue: "Final rating", anim: "up" },
  { kind: "tag", x: 126, y: 680, text: "fly-high-hub.pages.dev/cc/best-team", white: true, cue: "Club Contest simulator" },
  { kind: "logo", x: 1300, y: 260, at: 0.4, rot: 4 }] });

process.stdout.write(JSON.stringify({ id: `viewer-2-${date}`, title: "Rating viewer teams #2", poster: 4, scenes }, null, 1));
