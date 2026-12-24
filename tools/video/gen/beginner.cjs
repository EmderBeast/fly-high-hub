// "Beginner start guide": node tools/video/gen/beginner.cjs [YYYY-MM-DD] > tools/video/videos/beginner-<date>.json
// Inhalt aus den anderen Hub-Videos/Werkzeugen (Seltenheiten, Positionen, Konter-Regel, Diamanten/Gacha, Modi). Keine neuen Behauptungen ohne Quelle.
const fs = require("fs"), path = require("path"); const HUB = path.resolve(__dirname, "../../..");
const src = fs.readFileSync(path.join(HUB, "wiki/lib/rechner.js"), "utf8");
const pre = src.match(/function preset\(\)\{[\s\S]*?return (\[[\s\S]*?\]);\n/)[1], FREQ = { D: 1, W: 7, B: 14, M: 365.25 / 12 };
let perDay = 0; pre.replace(/([DWBM])\('([^']+)',(\d+)(,1)?\)/g, (_, f, n, a) => (perDay += +a / FREQ[f]));
const date = process.argv[2] || new Date().toISOString().slice(0, 10);
const scenes = [];
scenes.push({ say: "New to Haikyu Fly High? This is everything you need in your first weeks: what the cards mean, how a lineup works, which modes matter, and how not to waste your diamonds.", els: [
  { kind: "big", x: 120, y: 230, lines: ["Beginner", "start guide"], size: 130, at: 0.1 },
  { kind: "tag", x: 126, y: 540, text: "Haikyu Fly High · Global + Japan", at: 0.9 },
  { kind: "chip", x: 126, y: 660, head: "In this video", text: "Cards · lineup · modes · diamonds", color: "k", at: 1.8, anim: "up" },
  { kind: "card", x: 1250, y: 230, id: 1201, name: "OIKAWA", sub: "UR · AOBA JOHSAI", at: 0.4, rot: 3 }] });
scenes.push({ say: "The cards. From weakest to strongest: R, SR, SSR, UR and SP. SP cards are the limited event versions, like Oikawa from School Festival, and they decide the top teams. Every extra copy of a card raises one skill by one level, two extra copies are one resonance step, up to resonance six, and resonance levels unlock extra effects.", els: [
  { kind: "tag", x: 120, y: 110, text: "1 · Cards" },
  { kind: "chip", x: 140, y: 260, head: "Rarity", text: "R → SR → SSR → UR → SP", atF: 0.05 },
  { kind: "chip", x: 140, y: 390, head: "SP", text: "limited event versions · top teams", color: "p", atF: 0.25 },
  { kind: "chip", x: 140, y: 520, head: "Copies", text: "resonance up to R6 · extra effects", color: "b", atF: 0.6 },
  { kind: "card", x: 1250, y: 230, id: 5501, name: "OIKAWA", sub: "SP · SCHOOL FESTIVAL · ScF", atF: 0.25, rot: 3 }] });
scenes.push({ say: "The lineup. Six players on court: setter, wing spikers, middle blockers and an opposite, plus a libero who replaces one back row player. Positions one and four, two and five, three and six are diagonal pairs, and some skills only work on the diagonal partner. Substitutes can come in after any rally.", els: [
  { kind: "tag", x: 120, y: 110, text: "2 · Lineup" },
  { kind: "court", x: 110, y: 260, left: "YOUR TEAM", right: " ", tokens: [], atF: 0.05 },
  { kind: "chip", x: 1080, y: 260, head: "On court", text: "6 players + libero", atF: 0.1 },
  { kind: "chip", x: 1080, y: 390, head: "Diagonal", text: "1 ↔ 4 · 2 ↔ 5 · 3 ↔ 6", color: "b", atF: 0.45 },
  { kind: "chip", x: 1080, y: 520, head: "Subs", text: "after any rally", color: "p", atF: 0.8 }] });
scenes.push({ say: "Specialties. Every team has one: Power, Receive, Quick or Block. Power beats Receive, Receive beats Quick, Quick beats Block, and Block beats Power. Countering the other team is one of the biggest boosts in the game, so check the opponent before every big match.", els: [
  { kind: "tag", x: 120, y: 110, text: "3 · Specialty counter" },
  { kind: "chip", x: 140, y: 280, head: "Counter", text: "Power > Receive > Quick > Block > Power", color: "g", atF: 0.25 },
  { kind: "stamp", x: 160, y: 450, text: "Check the opponent first", atF: 0.75 }] });
scenes.push({ say: "The modes that matter. Club Contest every week against a rotating school boss. Peak Challenge, where your attack and defense teams face other players. Match Guess, one free pick every day. And the events, which give the most diamonds.", els: [
  { kind: "tag", x: 120, y: 110, text: "4 · Modes" },
  { kind: "chip", x: 140, y: 240, head: "Weekly", text: "Club Contest · school boss", atF: 0.05 },
  { kind: "chip", x: 140, y: 370, head: "Ranked", text: "Peak Challenge · attack + defense", color: "p", atF: 0.3 },
  { kind: "chip", x: 140, y: 500, head: "Daily", text: "Match Guess · one pick", color: "b", atF: 0.55 },
  { kind: "chip", x: 140, y: 630, head: "Every 2 weeks", text: "Events · most diamonds", color: "g", atF: 0.75 }] });
scenes.push({ say: `Diamonds. An active free player gets about ${Math.round(perDay / 10) * 10} a day. A new SP needs well over a hundred pulls, because the real chance is tiny until the pity starts. So don't spread your pulls: save, and only pull when you can reach the guarantee on a card that is in the best teams.`, els: [
  { kind: "tag", x: 120, y: 110, text: "5 · Diamonds" },
  { kind: "chip", x: 140, y: 260, head: "Free income", text: `≈ ${Math.round(perDay / 10) * 10} a day`, atF: 0.08 },
  { kind: "chip", x: 140, y: 390, head: "One SP", text: "100+ pulls is normal", color: "r", atF: 0.35 },
  { kind: "stamp", x: 160, y: 560, text: "Save → pity → best-team cards", atF: 0.7 }] });
scenes.push({ say: "Fly High Hub has the tools for all of this: a team builder, the Club Contest and Peak simulators, the release plan and diamond and gacha calculators. Our other videos go deeper on every topic. See you on the court!", els: [
  { kind: "big", x: 120, y: 250, lines: ["Start here:", "Fly High Hub"], size: 120, at: 0.1 },
  { kind: "tag", x: 126, y: 530, text: "fly-high-hub.pages.dev", white: true, at: 1.4 },
  { kind: "logo", x: 1300, y: 260, at: 0.4, rot: 4 }] });
process.stdout.write(JSON.stringify({ id: `beginner-${date}`, title: "Beginner start guide", poster: 30, scenes }, null, 1));
