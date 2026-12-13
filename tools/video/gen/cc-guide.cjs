// Club-Contest-Guide: node tools/video/gen/cc-guide.cjs [YYYY-MM-DD] > tools/video/videos/cc-guide-<version>.json
// Quellen: wiki/lib/wiki.js (CC_ORDER, CC_BOSS = Gegner-Aufstellungen je Stufe aus den Global-Tabellen, CC_ANCHOR), cc/index.html (BEST_WHY: Spezialität der Bestteams je Boss-Typ, Score).
const fs = require("fs"), path = require("path");
const HUB = path.resolve(__dirname, "../../..");
global.window = global; require(path.join(HUB, "wiki/lib/hfh-data.js"));
const { abbr } = require("./names.cjs");
const CH = Object.values(HFH_RAW.characters), byId = (id) => CH.find((c) => c.id == id), byName = (n) => CH.find((c) => c.name.toLowerCase() === n.toLowerCase());
const wk = fs.readFileSync(path.join(HUB, "wiki/lib/wiki.js"), "utf8");
const ORDER = JSON.parse(wk.match(/const CC_ORDER = (\[[^\]]*\])/)[1]), BOSS = JSON.parse(wk.match(/const CC_BOSS = (\[.*?\]);\n/)[1]);
const html = fs.readFileSync(path.join(HUB, "cc/index.html"), "utf8");
const grab = (k) => { const i = html.indexOf(k + " = ") + k.length + 3; let d = 0, j = i, str = false, esc = false;
  for (; j < html.length; j++) { const c = html[j]; if (str) { if (esc) esc = false; else if (c === "\\") esc = true; else if (c === '"') str = false; continue; }
    if (c === '"') str = true; else if (c === "{") d++; else if (c === "}") { d--; if (!d) break; } } return JSON.parse(html.slice(i, j + 1)); };
const W = grab("BEST_WHY"), VER = (html.match(/HFH\.VERSION = '([\d.]+)'/) || [])[1];
const title = (s) => s.toLowerCase().replace(/\b[a-z]/g, (x) => x.toUpperCase());
const short = (n) => { const w = n.replace(/ \(.+\)$/, "").split(" "), l = w[w.length - 1].toUpperCase(); return title(l === "MIYA" ? w[0] : l === "OJIRO" ? "ARAN" : l === "KOZUME" ? "KENMA" : l === "HAIBA" ? "LEV" : l); };
const setOf = (n) => (n.match(/\((.+)\)/) || [])[1], shown = (n) => short(n) + (setOf(n) ? " " + abbr(setOf(n)) : "");
const lst = (a) => a.length < 3 ? a.join(" and ") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
const OPP = [["r", "Receive"], ["q", "Quick"], ["b", "Block"], ["p", "Power"]];
const cnt = (reg, o) => title(W[`b_${reg}_${o}`].spec.split(" ")[0]);
const scenes = [];
scenes.push({ say: "Club Contest, explained. Who you play each week, what changes from stage one to ten, and the one rule that decides which team you should bring: the specialty counter.", els: [
  { kind: "big", x: 120, y: 230, lines: ["Club Contest", "boss guide"], size: 120, at: 0.1 },
  { kind: "tag", x: 126, y: 520, text: `Game tables + CC simulator ${VER}`, at: 0.8 },
  { kind: "chip", x: 126, y: 640, head: "In this video", text: "Rotation · stages · counter · best teams", color: "k", at: 1.6, anim: "up" }] });
const sayR = `Every week your club faces another school. There are eight, always in the same order: ${lst(ORDER)}. After ${ORDER[7]} it starts again with ${ORDER[0]}. So you always know next week's boss in advance.`;
scenes.push({ say: sayR, els: [
  { kind: "tag", x: 120, y: 110, text: "The weekly rotation" },
  ...ORDER.map((s, i) => ({ kind: "chip", x: i < 4 ? 140 : 1000, y: 250 + (i % 4) * 140, head: `Week ${i + 1}`, text: s, color: i % 2 ? "b" : "", atF: Math.max(0.02, sayR.indexOf(s) / sayR.length) })),
  { kind: "stamp", x: 1000, y: 830, text: "Then it repeats", atF: 0.75 }] });
const b0 = BOSS[0], top = b0[b0.length - 1];
const toks = top[2].slice(0, 6).map((id, i) => ({ side: "R", pos: [4, 3, 2, 1, 6, 5][i] || i + 1, id, name: short(byId(id).name).toUpperCase() }));
const sayS = `The boss team gets stronger with the stage, from one to ten. The game's tables also change the lineup: ${ORDER[0]} brings ${lst(b0[0][2].slice(0, 3).map((id) => short(byId(id).name)))} on stage one, and from stage ${top[0]} on it is ${lst(top[2].slice(0, 6).map((id) => short(byId(id).name)))}. These are the normal cards of the players, no SP versions.`;
scenes.push({ say: sayS, els: [
  { kind: "tag", x: 120, y: 110, text: `Stages · ${ORDER[0]}` },
  { kind: "court", x: 110, y: 260, left: "YOUR TEAM", right: `STAGE ${top[0]}–${top[1]}`, tokens: toks, at: 0.3 },
  { kind: "chip", x: 1170, y: 280, head: "Stage 1 → 10", text: "Stronger boss · new lineup", color: "k", atF: 0.05 },
  { kind: "chip", x: 1170, y: 420, head: "Source", text: "Global game tables (lineup per stage)", color: "b", atF: 0.4 },
  { kind: "chip", x: 1170, y: 560, head: "Cards", text: "Normal versions, no SP", color: "p", atF: 0.85 }] });
const sayC = `The most important rule: the lineup specialty. It is counted from the tags of your seven starters at kick-off, and it stays the whole match. Countering the boss's specialty gives your whole team a bonus. ${OPP.map(([o, n]) => `Against ${n}, bring ${cnt("g", o)}`).join(". ")}. That is why our best teams often start with cheap cards that only bring the right tag, and swap them out after the first rally.`;
const fC = (x) => Math.max(0, sayC.indexOf(x)) / sayC.length;
scenes.push({ say: sayC, els: [
  { kind: "tag", x: 120, y: 110, text: "The counter" },
  ...OPP.map(([o, n], i) => ({ kind: "chip", x: 140, y: 250 + i * 140, head: `Boss: ${n}`, text: `Bring ${cnt("g", o)} (${W[`b_g_${o}`].spec})`, color: ["", "g", "b", "p"][i], atF: fC(`Against ${n}`) })),
  { kind: "chip", x: 1000, y: 250, w: 800, head: "Lineup specialty", text: "Tags of the 7 starters at kick-off · lasts the whole match", color: "k", atF: fC("It is counted") },
  { kind: "stamp", x: 1000, y: 480, text: "Cheap starter → swap after rally 1", atF: fC("That is why") }] });
for (const reg of ["g", "jp"]) {
  const name = reg === "g" ? "Global" : "Japan";
  const keys = OPP.map(([o]) => W[`b_${reg}_${o}`].rows.slice().sort((a, b) => (b.s || 0) - (a.s || 0))[0].n), one = keys.every((k) => k === keys[0]);
  const say = `Our best teams ${reg === "g" ? "on Global" : "in Japan"}: ` + (one ? `one player carries all four, ${short(keys[0])}${setOf(keys[0]) ? " from " + setOf(keys[0]) : ""}. ` : "") +
    OPP.map(([o, n], i) => `Against ${n}, ${Math.round(W[`b_${reg}_${o}`].score)} million points${one ? "" : `, carried by ${short(keys[i])}`}`).join(". ") + ".";
  const f = (x) => Math.max(0, say.indexOf(x)) / say.length;
  scenes.push({ say, els: [
    { kind: "tag", x: 120, y: 110, text: `Best teams · ${name}` },
    ...OPP.map(([o, n], i) => { const w = W[`b_${reg}_${o}`], key = w.rows.slice().sort((a, b) => (b.s || 0) - (a.s || 0))[0];
      return { kind: "chip", x: 140, y: 250 + i * 150, w: 900, head: `vs ${n} · ${Math.round(w.score)} M`, text: `${w.spec} · key: ${shown(key.n)} (${Math.round(key.s)} % of points)`, color: ["", "g", "b", "p"][i], atF: f(`Against ${n}`) }; })] });
}
scenes.push({ say: "So each week: check the boss, bring the team with the counter specialty, and push the stage as high as your score allows. Every lineup, with subs and potentials, is in the Club Contest simulator on Fly High Hub. See you on the court!", els: [
  { kind: "big", x: 120, y: 250, lines: ["Check the boss", "bring the counter"], size: 104, at: 0.1 },
  { kind: "tag", x: 126, y: 530, text: "fly-high-hub.pages.dev/wiki/club-contest", white: true, at: 3.0 },
  { kind: "chip", x: 126, y: 650, head: "Note", text: "Simulator averages · real matches vary", color: "r", at: 4.5, anim: "up" },
  { kind: "logo", x: 1300, y: 260, at: 0.4, rot: 4 }] });
process.stdout.write(JSON.stringify({ id: `cc-guide-${VER}`, title: "Club Contest boss guide", poster: 40, scenes, meta: { ver: VER } }, null, 1));
