// "Bestteams gegen jeden Gegnertyp + Budget-Alternativen": node tools/video/gen/cc-budget.cjs g|jp > tools/video/videos/cc-budget-<reg>-<version>.json
// Je Gegner: Aufstellung, Pflichtkarten (Ersatz kostet viel) und leicht ersetzbare Plätze (beste Alternative laut BEST_WHY, mit Seltenheit und Verlust).
const fs = require("fs"), path = require("path");
const HUB = path.resolve(__dirname, "../../.."), reg = process.argv[2] || "g", R = reg.toUpperCase();
const html = fs.readFileSync(path.join(HUB, "cc/index.html"), "utf8");
const grab = (k) => { const i = html.indexOf(k + " = ") + k.length + 3; let d = 0, j = i, str = false, esc = false;
  for (; j < html.length; j++) { const c = html[j]; if (str) { if (esc) esc = false; else if (c === "\\") esc = true; else if (c === '"') str = false; continue; }
    if (c === '"') str = true; else if (c === "{") d++; else if (c === "}") { d--; if (!d) break; } } return JSON.parse(html.slice(i, j + 1)); };
const VER = (html.match(/HFH\.VERSION = '([\d.]+)'/) || [])[1] || "";
global.window = global; require(path.join(HUB, "wiki/lib/hfh-data.js"));
const { abbr } = require("./names.cjs");
const CH = Object.values(HFH_RAW.characters), byId = (id) => CH.find((c) => c.id == id), byName = (n) => CH.find((c) => c.name.toLowerCase() === n.toLowerCase());
const title = (s) => s.toLowerCase().replace(/\b[a-z]/g, (x) => x.toUpperCase());
const short = (n) => { const w = n.replace(/ \(.+\)$/, "").split(" "), l = w[w.length - 1].toUpperCase(); return title(l === "MIYA" ? w[0] : l === "OJIRO" ? "ARAN" : l === "KOZUME" ? "KENMA" : l === "HAIBA" ? "LEV" : l); };
const setOf = (n) => (n.match(/\((.+)\)/) || [])[1];
const shown = (n) => short(n) + (setOf(n) ? " " + abbr(setOf(n)) : "");
const spoken = (n) => short(n) + (setOf(n) ? " from " + setOf(n) : "");
const rar = (n) => (byName(n) || {}).rarity || "";
const lst = (a) => a.length < 3 ? a.join(" and ") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
const regName = reg === "g" ? "Global" : "Japan", W = grab("BEST_WHY");
const scenes = [];
scenes.push({ say: `Best Club Contest teams on ${regName} against every boss type: Power, Receive, Block and Quick. And because nobody owns every card, for each spot: which players you really need, and which ones you can swap for something cheaper.`, els: [
  { kind: "big", x: 120, y: 230, lines: ["Every boss type", "+ budget swaps"], size: 112, at: 0.1 },
  { kind: "tag", x: 126, y: 520, text: `${regName} · simulator ${VER}`, at: 0.8 },
  { kind: "chip", x: 126, y: 640, head: "Per spot", text: "Must-have or easy to replace?", color: "k", at: 1.6, anim: "up" }] });
scenes.push({ say: "How to read it: every best team played four hundred matches. Then every other character was tried on each spot, and the best eight were checked again with two hundred matches. The number is how much of the team score you lose with the best replacement. Under five percent means: easy to replace. Over fifteen percent: a must-have.", els: [
  { kind: "tag", x: 120, y: 110, text: "The math" },
  { kind: "chip", x: 140, y: 250, head: "Team", text: "400 matches → average score", atF: 0.1 },
  { kind: "chip", x: 140, y: 380, head: "Each spot", text: "Every character tried · best 8 re-checked with 200 matches", color: "p", atF: 0.3 },
  { kind: "chip", x: 140, y: 510, head: "Easy to replace", text: "Best replacement loses under 5 %", color: "g", atF: 0.75 },
  { kind: "chip", x: 140, y: 640, head: "Must-have", text: "Best replacement loses over 15 %", color: "r", atF: 0.88 }] });
for (const [k, opp] of [["P", "Power"], ["R", "Receive"], ["B", "Block"], ["Q", "Quick"]]) {
  const B = grab(`BEST_B_${R}_${k}`), w = W[`b_${reg}_${k.toLowerCase()}`];
  const rows = w.rows.filter((r) => r.a && r.c != null);
  const must = rows.filter((r) => r.c <= -15).sort((a, b) => a.c - b.c), easy = rows.filter((r) => r.c > -5).sort((a, b) => b.c - a.c);
  const cheap = easy.filter((r) => rar(r.a) !== "SP").slice(0, 3), easyShow = (cheap.length ? cheap : easy).slice(0, 3);
  const toks = Object.entries(B.slots).map(([p, v]) => ({ side: "L", pos: +p, id: v.id, name: short(byId(v.id).name).toUpperCase(), hl: must.some((r) => byName(r.n) && byName(r.n).id === v.id) }));
  const say = `Against ${opp}: ${Math.round(w.score)} million points on average. Must-haves: ${must.length ? lst(must.map((r) => `${spoken(r.n)}, minus ${Math.round(-r.c)} percent without him`)) : "none, every spot has a close replacement"}. ` +
    (easyShow.length ? `Easy to replace: ${lst(easyShow.map((r) => `${spoken(r.n)} with ${short(r.a) === short(r.n) ? `his ${setOf(r.a) || rar(r.a)} card` : spoken(r.a)}${rar(r.a) && rar(r.a) !== "SP" && !(short(r.a) === short(r.n) && !setOf(r.a)) ? `, ${/^[SNR]/.test(rar(r.a)) ? "an" : "a"} ${rar(r.a)}` : ""}, ${Math.round(-r.c) <= 0 ? "with almost no loss" : `only ${Math.round(-r.c)} percent`}`))}.` : "");
  const f = (x) => Math.max(0, say.indexOf(x)) / say.length;
  scenes.push({ say, els: [
    { kind: "tag", x: 120, y: 110, text: `${regName} · vs ${opp}` },
    { kind: "court", x: 110, y: 260, left: "YOUR TEAM", right: "BOSS · " + opp.toUpperCase(), tokens: toks, at: 0.2 },
    { kind: "stamp", x: 1170, y: 150, text: `${Math.round(w.score)} M points`, atF: 0.02 },
    { kind: "chip", x: 1170, y: 280, w: 680, head: "Must-have", text: must.length ? must.map((r) => `${shown(r.n)} −${Math.round(-r.c)} %`).join(" · ") : "none", color: "r", atF: f("Must-haves") },
    ...easyShow.map((r, i) => ({ kind: "chip", x: 1170, y: 480 + i * 130, w: 680, head: `Easy swap · ${shown(r.n)}`, text: `${shown(r.a)}${rar(r.a) ? " (" + rar(r.a) + ")" : ""} · ${Math.round(-r.c) <= 0 ? "±0" : "−" + Math.round(-r.c)} %`, color: "g", atF: f(spoken(r.n) + " with") }))] });
}
scenes.push({ say: "The rule of thumb: spend on the must-haves first. The easy spots can wait, a cheaper card does almost the same job there. Every team, every alternative and the full numbers are in the Club Contest simulator on Fly High Hub. See you on the court!", els: [
  { kind: "big", x: 120, y: 250, lines: ["Must-haves first", "the rest can wait"], size: 104, at: 0.1 },
  { kind: "tag", x: 126, y: 530, text: "fly-high-hub.pages.dev/cc/best-team", white: true, at: 3.5 },
  { kind: "chip", x: 126, y: 650, head: "Note", text: "Simulator averages · real matches vary", color: "r", at: 5.0, anim: "up" },
  { kind: "logo", x: 1300, y: 260, at: 0.4, rot: 4 }] });
process.stdout.write(JSON.stringify({ id: `cc-budget-${reg === "g" ? "global" : "jp"}-${VER}`, title: `Best CC teams vs every boss + budget swaps (${regName})`, poster: 40, scenes, meta: { ver: VER } }, null, 1));
