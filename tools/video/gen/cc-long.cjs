// Langfassung Bestteams (CC je Boss-Typ Platz für Platz + Peak): node tools/video/gen/cc-long.cjs g|jp > tools/video/videos/cc-long-<reg>-<version>.json
// Quellen: cc/index.html (BEST_B_*, BEST_WHY rows: Rolle r, Punkteanteil s, bester Ersatz a/c, Skills sk mit Verlust ohne, Memory mem + alts), gen/peak-rank.json.
const fs = require("fs"), path = require("path");
const HUB = path.resolve(__dirname, "../../.."), reg = process.argv[2] || "g", R = reg.toUpperCase();
const html = fs.readFileSync(path.join(HUB, "cc/index.html"), "utf8");
const grab = (k) => { const i = html.indexOf(k + " = ") + k.length + 3; let d = 0, j = i, str = false, esc = false;
  for (; j < html.length; j++) { const c = html[j]; if (str) { if (esc) esc = false; else if (c === "\\") esc = true; else if (c === '"') str = false; continue; }
    if (c === '"') str = true; else if (c === "{") d++; else if (c === "}") { d--; if (!d) break; } } return JSON.parse(html.slice(i, j + 1)); };
const VER = (html.match(/HFH\.VERSION = '([\d.]+)'/) || [])[1] || "";
global.window = global; require(path.join(HUB, "wiki/lib/hfh-data.js"));
const { abbr } = require("./names.cjs");
const PR = require("./peak-rank.json")[reg === "g" ? "gl" : "jp"];
const CH = Object.values(HFH_RAW.characters), byId = (id) => CH.find((c) => c.id == id), byName = (n) => CH.find((c) => c.name.toLowerCase() === n.toLowerCase());
const NICK = { KOZUME: "Kenma", HAIBA: "Lev", OJIRO: "Aran" };
const title = (s) => s.toLowerCase().replace(/\b[a-z]/g, (x) => x.toUpperCase()).replace(/'S\b/g, "'s");
const nickOf = (n) => { const w = n.replace(/ \(.+\)$/, "").trim().split(" "), l = w[w.length - 1].toUpperCase(); return NICK[l] || title(l === "MIYA" ? w[0] : l); };
const setOf = (n) => (n.match(/\((.+)\)/) || [])[1];
const rar = (n) => (byName(n) || {}).rarity || "";
const spoken = (n) => nickOf(n) + (setOf(n) ? " from " + setOf(n) : rar(n) && rar(n) !== "SP" ? ` ${rar(n)}` : "");
const shown = (n) => nickOf(n) + (setOf(n) ? " " + abbr(setOf(n)) : rar(n) ? ` (${rar(n)})` : "");
const memName = (m) => { const x = m.match(/^(.*?): (.*?) \((SP|SSR|UR|SR|R)\)$/); if (!x) return m; return `${title(x[1])}, ${nickOf(x[2])}${setOf(x[2]) ? " " + abbr(setOf(x[2])) : ""} ${x[3]}`; };
const memSpoken = (m) => { const x = m.match(/^(.*?): (.*?) \((SP|SSR|UR|SR|R)\)$/); if (!x) return m; return `the ${x[3]} memory of ${spoken(x[2])}, ${x[1].toLowerCase()}`; };
const skName = (s) => s[1] ? title(s[1]) : ({ R2: "resonance two", R4: "resonance four" }[s[0]] || s[0]);
const clause = (s, n) => { let t = (s[3] || "").split(/;|\. /)[0].replace(/\[([^\]]+)\]/g, (_, x) => title(x));
  const up = n.toUpperCase(); t = t.split(up).join(nickOf(n)).split(up.replace(/ \(.+\)$/, "")).join(nickOf(n)).replace(new RegExp(nickOf(n) + "\\s*\\([^)]*\\)", "g"), nickOf(n));
  return t.replace(/time\(s\)/g, "times").replace(/stack\(s\)/g, "stacks").replace(/(\d+)%/g, "$1 percent").replace(/\bATK\b/g, "Attack").trim(); };
const num = (x) => Math.round(Math.abs(x) * 10) / 10;
const regName = reg === "g" ? "Global" : "Japan";
const OPP = [["P", "Power"], ["R", "Receive"], ["B", "Block"], ["Q", "Quick"]];
const W = grab("BEST_WHY");
const scenes = [];
scenes.push({ say: `The long version. The best Club Contest team against every boss on ${regName}, explained spot by spot. For every player: his role, his share of the points, what the best replacement costs and why, which skill matters most, and which memory he wears. At the end, the best Peak Challenge teams for ${regName}. Simulator version ${VER.replace(/\./g, " point ")}.`, els: [
  { kind: "big", x: 120, y: 230, lines: ["Best teams " + regName, "spot by spot"], size: 110, at: 0.1 },
  { kind: "tag", x: 126, y: 520, text: `CC simulator ${VER} · long version`, at: 0.8 },
  { kind: "chip", x: 126, y: 640, head: "In this video", text: "4 CC bosses · every player · Peak teams", color: "k", at: 1.6, anim: "up" }] });
scenes.push({ say: "How to read the numbers. Every team played four hundred matches. For each spot we tried every other character, and the best eight were checked again with two hundred matches against the same team. Then we switched off every skill and every memory once, to see what each part is worth. A minus twenty means the team scores twenty percent less without it. Everything above minus one percent is noise: that player is easy to replace.", els: [
  { kind: "tag", x: 120, y: 110, text: "How to read it" },
  { kind: "chip", x: 140, y: 240, head: "Team", text: "400 matches · same seeds", atF: 0.08 },
  { kind: "chip", x: 140, y: 370, head: "Replacement", text: "every character tested · best 8 re-checked", color: "p", atF: 0.25 },
  { kind: "chip", x: 140, y: 500, head: "Skills + memories", text: "each switched off once", color: "b", atF: 0.45 },
  { kind: "stamp", x: 160, y: 670, text: "Above −1 % = easy swap", atF: 0.85 }] });
for (const [k, opp] of OPP) {
  const B = grab(`BEST_B_${R}_${k}`), w = W[`b_${reg}_${k.toLowerCase()}`];
  const top = w.rows.slice().sort((a, b) => (b.s || 0) - (a.s || 0)).slice(0, 2);
  const toks = Object.entries(B.slots).map(([p, v]) => ({ side: "L", pos: +p, id: v.id, name: nickOf(byId(v.id).name).toUpperCase(), hl: top.some((t) => (byName(t.n) || {}).id === v.id) }));
  scenes.push({ say: `Against a ${opp} boss: ${Math.round(w.score)} million points on average, with a ${title(w.spec.split(" ")[0])} lineup specialty, because ${title(w.spec.split(" ")[0])} counters ${opp}. ${spoken(top[0].n)} scores ${Math.round(top[0].s)} percent of the points, ${spoken(top[1].n)} ${Math.round(top[1].s)} percent. Now every spot, one by one.`, els: [
    { kind: "tag", x: 120, y: 110, text: `${regName} · vs ${opp}` },
    { kind: "court", x: 110, y: 260, left: "START", right: `BOSS · ${opp.toUpperCase()}`, tokens: toks, atF: 0.05 },
    { kind: "stamp", x: 1080, y: 280, text: `${Math.round(w.score)} M points`, atF: 0.15 },
    { kind: "chip", x: 1080, y: 450, head: "Specialty", text: `${title(w.spec.split(" ")[0])} counters ${opp}`, color: "g", atF: 0.35 }] });
  for (const r of w.rows) {
    const id = (byName(r.n) || {}).id, sk = (r.sk || []).slice().sort((a, b) => a[2] - b[2]), s1 = sk[0], s2 = sk[1];
    const easy = r.c == null || r.c > -1;
    const memAlt = (r.alts || [])[0];
    let say = `${spoken(r.n)}, ${r.r[1]}.`;
    if (r.s >= 1) say += ` ${Math.round(r.s)} percent of the points.`;
    if (r.a) say += easy ? ` Easy to replace: ${spoken(r.a)} does the same job with almost no loss.` : ` The best replacement is ${spoken(r.a)}, and that costs the team ${num(r.c)} percent.`;
    if (s1 && s1[2] <= -1) say += ` The key part is ${skName(s1)}, worth ${num(s1[2])} percent${s1[3] ? `: ${clause(s1, r.n)}` : ""}.`;
    if (s2 && s2[2] <= -2) say += ` Then ${skName(s2)}, worth ${num(s2[2])} percent.`;
    if (r.mem && !easy) say += ` Memory: ${memSpoken(r.mem)}${memAlt ? `; the next best memory costs only ${num(memAlt[1])} percent more` : ""}.`;
    scenes.push({ say, els: [
      { kind: "tag", x: 120, y: 110, text: `vs ${opp} · ${shown(r.n)}` },
      ...(id ? [{ kind: "card", x: 1300, y: 200, id, name: nickOf(r.n).toUpperCase(), sub: `${rar(r.n)}${setOf(r.n) ? " · " + abbr(setOf(r.n)) : ""}`, atF: 0.02, rot: 3 }] : []),
      { kind: "chip", x: 140, y: 230, head: "Role", text: r.r[1], w: 1050, atF: 0.04 },
      ...(r.a ? [{ kind: "chip", x: 140, y: 360, head: easy ? "Easy swap" : "Best replacement", text: `${shown(r.a)} · ${easy ? "±0" : "−" + num(r.c)} %`, color: easy ? "g" : "r", w: 1050, atF: 0.2 }] : []),
      ...[s1, s2].filter((s) => s && s[2] <= -1).map((s, i) => ({ kind: "chip", x: 140, y: 490 + i * 130, head: `${s[0]}${s[1] ? " · " + title(s[1]) : ""}`, text: `without it −${num(s[2])} %`, color: "p", w: 1050, atF: 0.4 + i * 0.15 })),
      ...(r.mem && !easy ? [{ kind: "chip", x: 140, y: 750, head: "Memory", text: memName(r.mem), color: "b", w: 1050, atF: 0.8 }] : [])] });
  }
}
const pt = (t) => Object.values(t.end).map((id) => nickOf(byId(id).name));
const ptk = (t, side = "L") => Object.entries(t.end).map(([p, id]) => ({ side, pos: +p, id, name: nickOf(byId(id).name).toUpperCase(), hl: false }));
for (const [kind, label] of [["atk", "attack"], ["def", "defense"]]) {
  const [a, b, c] = PR[kind];
  scenes.push({ say: `Peak Challenge on ${regName}, best ${label}: it ${kind === "atk" ? "wins" : "holds"} ${Math.round(a.w * 100)} percent against the whole ${kind === "atk" ? "defense" : "attack"} pool, with ${pt(a).join(", ")}. Second best: ${Math.round(b.w * 100)} percent${c ? `, third: ${Math.round(c.w * 100)} percent` : ""}. ${kind === "atk" ? "In Peak the attacker can substitute and pick the counter specialty, so the best attacks start with specialty setters and swap them after the first rally." : "A defense cannot plan substitutions, so these six play the whole set."}`, els: [
    { kind: "tag", x: 120, y: 110, text: `Peak ${regName} · ${label} · ${Math.round(a.w * 100)} %` },
    { kind: "court", x: 110, y: 260, left: `BEST ${label.toUpperCase()}`, right: `#2 · ${Math.round(b.w * 100)} %`, tokens: [...ptk(a), ...ptk(b, "R")], atF: 0.05 },
    { kind: "chip", x: 1080, y: 280, head: "#1", text: `${Math.round(a.w * 100)} %`, color: "g", atF: 0.1 },
    { kind: "chip", x: 1080, y: 410, head: "#2", text: `${Math.round(b.w * 100)} %`, atF: 0.4 },
    ...(c ? [{ kind: "chip", x: 1080, y: 540, head: "#3", text: `${Math.round(c.w * 100)} %`, atF: 0.5 }] : [])] });
}
scenes.push({ say: "Every lineup, with substitutions, libero, potentials and memories, is in the Club Contest simulator and on the Peak page of Fly High Hub. See you on the court!", els: [
  { kind: "big", x: 120, y: 250, lines: ["All lineups", "on Fly High Hub"], size: 110, at: 0.1 },
  { kind: "tag", x: 126, y: 530, text: "fly-high-hub.pages.dev/cc/best-team", white: true, at: 1.4 },
  { kind: "logo", x: 1300, y: 260, at: 0.4, rot: 4 }] });
process.stdout.write(JSON.stringify({ id: `cc-long-${reg === "g" ? "global" : "jp"}-${VER}`, title: `Best teams ${regName}, spot by spot (long)`, poster: 30, scenes }, null, 1));
