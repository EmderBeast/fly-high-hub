// "The skill text lies": node tools/video/gen/skilltext.cjs [YYYY-MM-DD] > tools/video/videos/skilltext-<date>.json
// Quelle: Abgleich Skilltext vs. Spieltabellen aller Karten (08./09.12.2026, Projekt-Notiz hfh-skilltext-vs-daten); Sim folgt seit 4.63.284/285 der Tabelle.
const path = require("path"); const HUB = path.resolve(__dirname, "../../..");
global.window = global; require(path.join(HUB, "wiki/lib/hfh-data.js"));
const { abbr } = require("./names.cjs");
const CH = Object.values(HFH_RAW.characters), byId = (id) => CH.find((c) => c.id == id);
const title = (s) => s.toLowerCase().replace(/\b[a-z]/g, (x) => x.toUpperCase());
const short = (id) => { const n = byId(id).name, w = n.replace(/ \(.+\)$/, "").split(" "), l = w[w.length - 1]; return title(l === "OJIRO" ? "ARAN" : l); };
const setOf = (id) => (byId(id).name.match(/\((.+)\)/) || [])[1];
const shown = (id) => short(id) + (setOf(id) ? " " + abbr(setOf(id)) : "");
const spoken = (id) => short(id) + (setOf(id) ? " from " + setOf(id) : " " + byId(id).rarity);
const date = process.argv[2] || new Date().toISOString().slice(0, 10);
const BENCH = [[5506, "S3"], [5501, "S3"], [5205, "S3"], [5203, "S3"], [1109, "S3"], [5303, "R4"], [1557, "R4"], [2605, "R2"], [5102, "R4"]];
const scenes = [];
scenes.push({ say: "The skill text lies. Not always, but more often than you think. We compared the skill text of every card with the game's own skill tables, the numbers the game really uses. Here is what we found, and what it means for your team.", els: [
  { kind: "big", x: 120, y: 230, lines: ["The skill text", "lies"], size: 130, at: 0.1 },
  { kind: "tag", x: 126, y: 540, text: "Every card · text vs game tables", at: 0.9 },
  { kind: "chip", x: 126, y: 660, head: "In this video", text: "Bench vs court · wrong numbers · what to trust", color: "k", at: 1.8, anim: "up" },
  { kind: "card", x: 1250, y: 230, id: 5506, name: "KONOHA", sub: "SP · SCHOOL FESTIVAL · ScF", at: 0.4, rot: 3 }] });
scenes.push({ say: "How we checked: every skill, resonance and bond has a row in the game tables, with its trigger, its condition and its numbers. We read all of them for every card and put them next to the text you see in the game. Global and Japan use the same tables here.", els: [
  { kind: "tag", x: 120, y: 110, text: "How we checked" },
  { kind: "chip", x: 140, y: 260, head: "Text", text: "What the skill screen says", atF: 0.05 },
  { kind: "chip", x: 140, y: 390, head: "Table", text: "Trigger · condition · numbers the game uses", color: "b", atF: 0.25 },
  { kind: "chip", x: 140, y: 520, head: "Checked", text: "All cards · skills, resonances, bonds", color: "g", atF: 0.55 },
  { kind: "stamp", x: 160, y: 680, text: "Global = Japan", atF: 0.85 }] });
const sayB = `The biggest group: the text says the skill works on the court, but the table has no court check at all. By the files, it also works from the bench. That is ${BENCH.length} cards, for example ${spoken(5506)}, ${spoken(5501)} and ${spoken(5205)}, each with skill three.`;
scenes.push({ say: sayB, els: [
  { kind: "tag", x: 120, y: 110, text: "1 · Bench or court?" },
  { kind: "chip", x: 140, y: 250, head: "Text", text: "“while on the court”", color: "r", atF: 0.08 },
  { kind: "chip", x: 140, y: 370, head: "Table", text: "no court check → also from the bench", color: "g", atF: 0.3 },
  ...[5506, 5501, 5205].map((id, i) => ({ kind: "card", x: 1000 + i * 270, y: 300 + (i % 2) * 60, w: 300, h: 427, id, name: short(id).toUpperCase(), sub: abbr(setOf(id)) + " · S3", atF: Math.max(0.05, sayB.indexOf(spoken(id)) / sayB.length), rot: i - 1 }))] });
const rest = BENCH.slice(3);
const sayL = `The other ones: ${rest.map(([id, s]) => `${spoken(id)}, ${s.replace("S", "skill ").replace("R", "resonance ")}`).join("; ")}. If you own one of them, try it on the bench in the simulator before you decide.`;
scenes.push({ say: sayL, els: [
  { kind: "tag", x: 120, y: 110, text: "Also bench-ready by the tables" },
  ...rest.map(([id, s], i) => ({ kind: "chip", x: i < 3 ? 140 : 1000, y: 260 + (i % 3) * 150, head: s, text: shown(id), color: i % 2 ? "b" : "", atF: Math.max(0.03, sayL.indexOf(spoken(id)) / sayL.length) })),
  { kind: "stamp", x: 1000, y: 760, text: "Test it on the bench", atF: 0.85 }] });
const NUM = [[1705, "S3", "text and table disagree: 12 % vs 10 %"], [2201, "S1", "the table has a 12 % part the text never mentions"], [5203, "R2", "text: once per match · table: once per set"], [1506, "S1 + S2", "the effect lists of the two skills are swapped"], [2021, "Skills", "two numbers swapped between text and table"]];
const sayN = `Second group: wrong numbers. ${spoken(1705)}: text and table of skill three disagree, twelve versus ten percent. ${spoken(2201)}: skill one has a twelve percent part that the text never mentions. ${spoken(5203)}: resonance two says once per match, the table says once per set. ${spoken(1506)}: the effects of skill one and skill two are swapped. And ${spoken(2021)} has two numbers swapped.`;
scenes.push({ say: sayN, els: [
  { kind: "tag", x: 120, y: 110, text: "2 · Wrong numbers" },
  ...NUM.map(([id, s, t], i) => ({ kind: "chip", x: 140, y: 230 + i * 135, head: `${shown(id)} · ${s}`, text: t, w: 1500, color: i % 2 ? "b" : "", atF: Math.max(0.04, sayN.indexOf(spoken(id)) / sayN.length) }))] });
scenes.push({ say: `Not every suspicion holds up. ${spoken(1106)}'s skill two says sixty percent chance, and at first the table seemed to have no chance at all. It does, in a separate column: thirty, forty-five and sixty percent by skill level. So that one is correct. This is why we always check the tables, not just the text.`, els: [
  { kind: "tag", x: 120, y: 110, text: "Double check" },
  { kind: "chip", x: 140, y: 260, head: `${shown(1106)} · S2`, text: "“60 % chance” → table: 30 / 45 / 60 %", color: "g", atF: 0.15 },
  { kind: "stamp", x: 160, y: 430, text: "Text correct", atF: 0.6 },
  { kind: "card", x: 1250, y: 250, id: 1106, name: "ENNOSHITA", sub: "SR · KARASUNO", atF: 0.1, rot: 3 }] });
scenes.push({ say: "What does it mean for you? The game plays by the tables, not by the text. Our Club Contest simulator follows the tables too, so its results already include all of this. When a skill text sounds too good or too weak, test the card in the simulator instead of trusting the text.", els: [
  { kind: "tag", x: 120, y: 110, text: "What to trust" },
  { kind: "chip", x: 140, y: 270, head: "The game", text: "plays by the tables", color: "g", atF: 0.05 },
  { kind: "chip", x: 140, y: 400, head: "Our simulator", text: "follows the tables too", color: "b", atF: 0.3 },
  { kind: "stamp", x: 160, y: 570, text: "Test it, don't trust the text", atF: 0.75 }] });
scenes.push({ say: "Every card's skills, with where each effect comes from, are in the wiki on Fly High Hub. See you on the court!", els: [
  { kind: "big", x: 120, y: 250, lines: ["Every skill", "on Fly High Hub"], size: 110, at: 0.1 },
  { kind: "tag", x: 126, y: 530, text: "fly-high-hub.pages.dev/wiki/players", white: true, at: 1.4 },
  { kind: "logo", x: 1300, y: 260, at: 0.4, rot: 4 }] });
process.stdout.write(JSON.stringify({ id: `skilltext-${date}`, title: "The skill text lies", poster: 30, scenes }, null, 1));
