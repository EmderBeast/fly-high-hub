// "Lineup mistakes everyone makes": node tools/video/gen/lineup.cjs [YYYY-MM-DD] > tools/video/videos/lineup-<date>.json
// Quellen: cc/index.html (BEST_B_G_R Aufstellung + Wechsel), Sim-Tests 12.12.2026 (Oikawa ScF Inspired diagonal, Discord-Team mit Libero auf MB, Kunimi SpF), Streuung Einzelmatch (SD ~11 %, 07.12.).
const fs = require("fs"), path = require("path"); const HUB = path.resolve(__dirname, "../../..");
const html = fs.readFileSync(path.join(HUB, "cc/index.html"), "utf8");
const grab = (k) => { const i = html.indexOf(k + " = ") + k.length + 3; let d = 0, j = i, str = false, esc = false;
  for (; j < html.length; j++) { const c = html[j]; if (str) { if (esc) esc = false; else if (c === "\\") esc = true; else if (c === '"') str = false; continue; }
    if (c === '"') str = true; else if (c === "{") d++; else if (c === "}") { d--; if (!d) break; } } return JSON.parse(html.slice(i, j + 1)); };
global.window = global; require(path.join(HUB, "wiki/lib/hfh-data.js"));
const CH = Object.values(HFH_RAW.characters), byId = (id) => CH.find((c) => c.id == id);
const short = (id) => { const w = byId(id).name.replace(/ \(.+\)$/, "").split(" "), l = w[w.length - 1]; return l === "OJIRO" ? "ARAN" : l === "KOZUME" ? "KENMA" : l === "HAIBA" ? "LEV" : l; };
const date = process.argv[2] || new Date().toISOString().slice(0, 10);
const B = grab("BEST_B_G_R"), slots = Object.fromEntries(Object.entries(B.slots).map(([p, v]) => [p, v.id]));
for (const s of B.subs || []) for (const p in slots) if (slots[p] === s.out) slots[p] = s.in;
const pO = +Object.keys(slots).find((p) => slots[p] === 5501), dia = { 1: 4, 4: 1, 2: 5, 5: 2, 3: 6, 6: 3 }[pO], ace = slots[dia];
const toks = Object.entries(slots).map(([p, id]) => ({ side: "L", pos: +p, id, name: short(id), hl: +p === pO || +p === dia }));
const allSubs = ["P", "R", "B", "Q"].map((k) => grab("BEST_B_G_" + k)).filter((t) => (t.subs || []).length >= 3).length;
const scenes = [];
scenes.push({ say: "Five lineup mistakes almost everyone makes. Each one can cost your team between ten and thirty percent of its score, and every number here comes from our simulator.", els: [
  { kind: "big", x: 120, y: 230, lines: ["5 lineup", "mistakes"], size: 130, at: 0.1 },
  { kind: "tag", x: 126, y: 540, text: "Club Contest simulator", at: 0.9 },
  { kind: "chip", x: 126, y: 660, head: "Each one costs", text: "10 to 30 % of your score", color: "r", at: 1.8, anim: "up" },
  { kind: "card", x: 1250, y: 230, id: 5501, name: "OIKAWA", sub: "SP · SCHOOL FESTIVAL · ScF", at: 0.4, rot: 3 }] });
scenes.push({ say: `Mistake one: Oikawa from School Festival in the wrong spot. His skill one makes one teammate Inspired at the start of every rally, and that teammate is always the player diagonal to him: position one and four, two and five, or three and six. He does not even need to set that player. In a test with a team from our Discord, putting Oikawa anywhere else cost twenty-four to twenty-nine percent. All our Global best teams put him diagonal to the main spiker, here ${short(ace).toLowerCase().replace(/^./, (x) => x.toUpperCase())}.`, els: [
  { kind: "tag", x: 120, y: 110, text: "1 · Oikawa not diagonal" },
  { kind: "court", x: 110, y: 260, left: "BEST GLOBAL TEAM", right: " ", tokens: toks, atF: 0.05 },
  { kind: "chip", x: 1080, y: 260, head: "Inspired", text: "always the diagonal player", color: "g", atF: 0.15 },
  { kind: "chip", x: 1080, y: 400, head: "Pairs", text: "1 ↔ 4 · 2 ↔ 5 · 3 ↔ 6", color: "b", atF: 0.3 },
  { kind: "stamp", x: 1100, y: 580, text: "Elsewhere: −24 to −29 %", red: true, atF: 0.62 }] });
scenes.push({ say: "Mistake two: the libero comes in for your best middle blocker. The libero replaces a back row player, and in that same Discord team it came in for Lev from Term-End, one of the main scorers. That alone cost about thirty percent. Check who your libero replaces, and keep your scorers on the court.", els: [
  { kind: "tag", x: 120, y: 110, text: "2 · Libero replaces a scorer" },
  { kind: "chip", x: 140, y: 270, head: "What happened", text: "Libero in → Lev TE out", color: "r", atF: 0.25 },
  { kind: "chip", x: 140, y: 400, head: "Cost", text: "≈ −30 % team score", color: "r", atF: 0.55 },
  { kind: "stamp", x: 160, y: 570, text: "Keep scorers on court", atF: 0.8 },
  { kind: "card", x: 1250, y: 240, id: 5802, name: "LEV", sub: "SP · TERM-END · TE", atF: 0.2, rot: 3 }] });
scenes.push({ say: `Mistake three: no substitutions. ${allSubs === 4 ? "All four" : allSubs} of our Global best teams swap three or four players in the first rallies. Some cards are strong at the start, others only after the first exchange, and some even work from the bench. In the Discord team, starting Kunimi from Sports Festival and swapping him for Kenma later added fifteen percent.`, els: [
  { kind: "tag", x: 120, y: 110, text: "3 · No substitutions" },
  { kind: "chip", x: 140, y: 270, head: "Best teams", text: "3–4 swaps in the first rallies", color: "g", atF: 0.1 },
  { kind: "chip", x: 140, y: 400, head: "Example", text: "Kunimi SpF starts → Kenma later", color: "b", atF: 0.6 },
  { kind: "stamp", x: 160, y: 570, text: "+15 %", atF: 0.85 },
  { kind: "card", x: 1250, y: 240, id: 5401, name: "KUNIMI", sub: "SP · SPORTS FESTIVAL · SpF", atF: 0.55, rot: 3 }] });
scenes.push({ say: "Mistake four: judging a team by one match. A single match swings a lot, about eleven percent up or down. We once saw the same team score three hundred eighty-six million and then four hundred thirty-one million, just by chance. Always compare two teams with two thousand simulated matches.", els: [
  { kind: "tag", x: 120, y: 110, text: "4 · One match is luck" },
  { kind: "chip", x: 140, y: 270, head: "One match", text: "± 11 % just by chance", color: "r", atF: 0.15 },
  { kind: "chip", x: 140, y: 400, head: "Same team", text: "386 M · then 431 M", color: "p", atF: 0.45 },
  { kind: "stamp", x: 160, y: 570, text: "Simulate 2000", atF: 0.8 }] });
scenes.push({ say: "Mistake five: one team for every boss. Each Club Contest boss has a specialty, and the counter rule is Power beats Receive, Receive beats Quick, Quick beats Block, and Block beats Power. Our best team is different for every boss, so build one for each specialty you face.", els: [
  { kind: "tag", x: 120, y: 110, text: "5 · Same team every week" },
  { kind: "chip", x: 140, y: 280, head: "Counter", text: "Power > Receive > Quick > Block > Power", color: "g", atF: 0.25 },
  { kind: "stamp", x: 160, y: 450, text: "A team per boss", atF: 0.75 }] });
scenes.push({ say: "Check your own lineup in the Club Contest simulator on Fly High Hub. It shows the best teams for every boss, with substitutions and libero. See you on the court!", els: [
  { kind: "big", x: 120, y: 250, lines: ["Test your lineup", "on Fly High Hub"], size: 110, at: 0.1 },
  { kind: "tag", x: 126, y: 530, text: "fly-high-hub.pages.dev/cc/best-team", white: true, at: 1.4 },
  { kind: "logo", x: 1300, y: 260, at: 0.4, rot: 4 }] });
process.stdout.write(JSON.stringify({ id: `lineup-${date}`, title: "Lineup mistakes everyone makes", poster: 30, scenes }, null, 1));
