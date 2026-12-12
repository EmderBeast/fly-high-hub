// Bestteam-Video aus dem CC-Simulator bauen: node tools/video/gen/cc-best.cjs g|jp > tools/video/videos/<id>.json
// Daten: cc/index.html (BEST_B_<G|JP>_<P|Q|R|B>, BEST_WHY, HFH.VERSION), Namen aus wiki/lib/hfh-data.js.
const fs = require("fs"), path = require("path");
const HUB = path.resolve(__dirname, "../../.."), reg = process.argv[2] || "g", R = reg.toUpperCase();
const html = fs.readFileSync(path.join(HUB, "cc/index.html"), "utf8");
const grab = (k) => { const i = html.indexOf(k + " = ") + k.length + 3; let d = 0, j = i, str = false, esc = false;
  for (; j < html.length; j++) { const c = html[j]; if (str) { if (esc) esc = false; else if (c === "\\") esc = true; else if (c === '"') str = false; continue; }
    if (c === '"') str = true; else if (c === "{") d++; else if (c === "}") { d--; if (!d) break; } } return JSON.parse(html.slice(i, j + 1)); };
const VER = (html.match(/HFH\.VERSION = '([\d.]+)'/) || [])[1] || "";
global.window = global; require(path.join(HUB, "wiki/lib/hfh-data.js"));
const CH = Object.values(HFH_RAW.characters), byId = (id) => CH.find((c) => c.id == id), byName = (n) => CH.find((c) => c.name.toLowerCase() === n.toLowerCase());
const short = (n) => { const m = n.match(/^(.*?)(?: \((.+)\))?$/), w = m[1].trim().split(" "), last = w[w.length - 1]; return (last.toUpperCase() === "MIYA" ? w[0] : last.toUpperCase() === "OJIRO" ? "ARAN" : last).toUpperCase(); };
const title = (s) => s.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());
const setOf = (n) => (n.match(/\((.+)\)/) || [])[1];
const spoken = (n) => title(short(n)) + (setOf(n) ? " from " + setOf(n) : "");
const spokenAlt = (a, n) => short(a) === short(n) && !setOf(a) ? `the regular ${title(short(a))} card` : spoken(a);
const shownAlt = (a, n) => short(a) === short(n) && !setOf(a) ? `${title(short(a))} (base card)` : shown(a);
const shown = (n) => title(short(n)) + (setOf(n) ? " " + require("./names.cjs").abbr(setOf(n)) : "");
const skLabel = (s) => s[1] ? title(s[1]) : ({ R2: "Resonance 2", R4: "Resonance 4" }[s[0]] || s[0]);
const num = (x) => Math.round(Math.abs(x));
const OPP = [["P", "Power"], ["R", "Receive"], ["B", "Block"], ["Q", "Quick"]];
const regName = reg === "g" ? "Global" : "Japan";
const scenes = [], teams = [], done = new Set();
scenes.push({ say: `Club Contest on ${regName}. These are the best teams our simulator found against each boss specialty. And for every key player, you'll see what the next best option would cost.`, els: [
  { kind: "big", x: 120, y: 230, lines: ["Best CC teams", regName], at: 0.1 },
  { kind: "tag", x: 126, y: 520, text: "Simulator " + VER, at: 0.8 },
  { kind: "chip", x: 126, y: 640, head: "With the math", text: "Why the alternatives are worse", color: "k", at: 1.6, anim: "up" }] });
scenes.push({ say: "How we calculated it: every team played four hundred matches. For each spot, we tried every other character, and the best eight were checked again with two hundred matches against the same team. We also switched off each skill once to see what it is worth.", els: [
  { kind: "tag", x: 120, y: 110, text: "The math" },
  { kind: "chip", x: 140, y: 250, head: "Step 1", text: "400 matches per team → average score", atF: 0.12 },
  { kind: "chip", x: 140, y: 380, head: "Step 2", text: "Every character on each spot · best 8 re-checked with 200 matches", color: "p", atF: 0.35 },
  { kind: "chip", x: 140, y: 510, head: "Step 3", text: "Each skill switched off → what the team loses (300 matches)", color: "b", atF: 0.75 },
  { kind: "stamp", x: 160, y: 680, text: "Same seeds for every test", atF: 0.9 }] });
for (const [k, opp] of OPP) {
  const B = grab(`BEST_B_${R}_${k}`), W = grab(`BEST_WHY`)[`b_${reg}_${k.toLowerCase()}`];
  const all = W.rows.filter((r) => r.a && r.c != null).sort((a, b) => a.c - b.c);
  const fresh = all.filter((r) => !done.has(r.n)), rows = fresh.length >= 2 ? fresh : all;
  const r1 = rows[0], r2 = rows[1]; done.add(r1.n); done.add(r2.n);
  const top = W.rows.slice().sort((a, b) => (b.s || 0) - (a.s || 0))[0];
  const s1 = (r1.sk || []).slice().sort((a, b) => a[2] - b[2])[0], s2 = (r2.sk || []).slice().sort((a, b) => a[2] - b[2])[0];
  const id1 = (byName(r1.n) || {}).id;
  const toks = Object.entries(B.slots).map(([p, v]) => ({ side: "L", pos: +p, id: v.id, name: short(byId(v.id).name), hl: v.id === id1 }));
  const lib = short(byId(B.libero.id).name), subs = (B.subs || []).map((x) => title(short(byId(x.in).name))).join(", ");
  const score = Math.round(W.score);
  const say = `Against ${opp}: ${score} million on average. ${scenes.length === 2 ? `${spoken(r1.n)} is the key player${r1.s >= 5 ? ` with ${num(r1.s)} percent of the points` : ""}` : `${spoken(top.n)} again scores ${num(top.s)} percent of the points. The big difference here is ${spoken(r1.n)}`}. The best replacement, ${spokenAlt(r1.a, r1.n)}, costs the team ${num(r1.c)} percent${s1 ? `, mainly because ${skLabel(s1)} is missing` : ""}. Next is ${spoken(r2.n)}: swapping in ${spokenAlt(r2.a, r2.n)} loses ${num(r2.c)} percent${s2 ? `, without ${skLabel(s2)}` : ""}.`;
  const L = say.length, f = (w) => Math.max(0, say.indexOf(w)) / L;
  scenes.push({ say, els: [
    { kind: "tag", x: 120, y: 110, text: "vs " + opp },
    { kind: "court", x: 110, y: 260, left: "YOUR TEAM", right: "BOSS · " + opp.toUpperCase(), tokens: toks, at: 0.2 },
    { kind: "stamp", x: 1170, y: 160, text: `${score} M points`, atF: f("million") },
    { kind: "chip", x: 1170, y: 290, head: scenes.length === 2 ? "Key player" : "Key here", text: `${shown(r1.n)}${r1.s >= 5 ? ` · ${num(r1.s)} % of points` : ""}`, color: "g", atF: Math.max(f("is the key"), f("What changes")) },
    { kind: "chip", x: 1170, y: 410, head: "Best replacement", text: `${shownAlt(r1.a, r1.n)} · −${num(r1.c)} %`, color: "r", atF: f("The best replacement") },
    ...(s1 ? [{ kind: "chip", x: 1170, y: 530, head: "Missing then", text: `${skLabel(s1)} · −${num(s1[2])} %`, color: "p", atF: f("mainly") }] : []),
    { kind: "chip", x: 1170, y: 650, head: "2nd key · " + shown(r2.n), text: `${shownAlt(r2.a, r2.n)} instead · −${num(r2.c)} %`, color: "r", atF: f("Next is") },
    { kind: "chip", x: 110, y: 860, head: "Libero · subs", text: `${title(lib)} · ${subs}`, color: "b", at: 1.0 }] });
  teams.push(new Set(Object.values(B.slots).map((v) => v.id)));
}
const core = [...teams[0]].filter((id) => teams.every((t) => t.has(id)));
scenes.push({ say: `${core.length > 1 ? "The core in all four teams" : "The one player in all four teams"}: ${core.map((id) => spoken(byId(id).name)).join(", ")}. ${core.length > 1 ? "Build these first" : "Build around him first"}.`, els: [
  { kind: "tag", x: 120, y: 110, text: "The core" },
  ...core.slice(0, 3).map((id, i) => ({ kind: "card", x: 150 + i * 470, y: 240, id, name: short(byId(id).name), sub: `${byId(id).rarity} · ${(setOf(byId(id).name) || "").toUpperCase()} · ${byId(id).pos}`.replace(" ·  ·", " ·"), at: 0.3 + i * 1.2 })),
  { kind: "stamp", x: 1450, y: 150, text: "In all 4 teams", at: 2.5 }] });
scenes.push({ say: "Full lineups with potentials, memories and every alternative are in the Club Contest simulator on Fly High Hub. See you on the court!", els: [
  { kind: "big", x: 120, y: 250, lines: ["Full lineups", "on Fly High Hub"], size: 110, at: 0.1 },
  { kind: "tag", x: 126, y: 530, text: "fly-high-hub.pages.dev/cc/best-team", white: true, at: 1.6 },
  { kind: "chip", x: 126, y: 650, head: "Note", text: "Simulator averages · real matches vary", color: "r", at: 3.0, anim: "up" },
  { kind: "logo", x: 1300, y: 260, at: 0.4, rot: 4 }] });
const id = `cc-best-${reg === "g" ? "global" : "jp"}-${VER}`;
process.stdout.write(JSON.stringify({ id, title: `Best CC teams ${regName}`, poster: 30, scenes }, null, 1));
