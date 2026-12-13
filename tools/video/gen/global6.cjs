// "Was Global in den nächsten 6 Monaten bekommt": node tools/video/gen/global6.cjs [YYYY-MM-DD] > tools/video/videos/global-6m-<datum>.json
// Termine: wiki/lib/release.js (fest = Global-Tabelle, sonst Japan + LAG wie im Wiki). Wichtigkeit: CC-Simulator BEST_WHY (in wie vielen Japan-Bestteams, Anteil, Verlust ohne ihn).
const fs = require("fs"), path = require("path");
const HUB = path.resolve(__dirname, "../../..");
global.window = global; require(path.join(HUB, "wiki/lib/hfh-data.js")); require(path.join(HUB, "wiki/lib/release.js"));
const { abbr } = require("./names.cjs");
const CH = Object.values(HFH_RAW.characters), byId = (id) => CH.find((c) => c.id == id);
const html = fs.readFileSync(path.join(HUB, "cc/index.html"), "utf8");
const grab = (k) => { const i = html.indexOf(k + " = ") + k.length + 3; let d = 0, j = i, str = false, esc = false;
  for (; j < html.length; j++) { const c = html[j]; if (str) { if (esc) esc = false; else if (c === "\\") esc = true; else if (c === '"') str = false; continue; }
    if (c === '"') str = true; else if (c === "{") d++; else if (c === "}") { d--; if (!d) break; } } return JSON.parse(html.slice(i, j + 1)); };
const W = grab("BEST_WHY"), VER = (html.match(/HFH\.VERSION = '([\d.]+)'/) || [])[1];
const title = (s) => s.toLowerCase().replace(/\b[a-z]/g, (x) => x.toUpperCase());
const short = (id) => { const w = byId(id).name.replace(/ \(.+\)$/, "").split(" "), l = w[w.length - 1].toUpperCase(); return title(l === "MIYA" ? w[0] : l === "OJIRO" ? "ARAN" : l === "KOZUME" ? "KENMA" : l === "HAIBA" ? "LEV" : l); };
const setOf = (id) => (byId(id).name.match(/\((.+)\)/) || [])[1];
const spoken = (id) => short(id) + " from " + setOf(id), shown = (id) => short(id) + " " + abbr(setOf(id));
const lst = (a) => a.length < 3 ? a.join(" and ") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
const day = (s) => new Date(s.slice(0, 10) + "T00:00Z"), iso = (d) => d.toISOString().slice(0, 10);
const MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const md = (d) => `${MON[d.getUTCMonth()].slice(0, 3)} ${d.getUTCDate()}`;
const NOW = day(process.argv[2] || new Date().toISOString()), END = new Date(NOW.getTime() + 182 * 864e5);
const R = HFH_REL, sh = R.chars.filter((x) => x.gl && x.jp).sort((x, y) => (x.jp < y.jp ? -1 : 1)).slice(-6).map((x) => Math.round((day(x.gl) - day(x.jp)) / 864e5)).sort((a, b) => a - b);
const LAG = sh[Math.floor(sh.length / 2)];
const list = R.chars.map((c) => ({ ...c, g: c.gl ? day(c.gl) : c.jp ? new Date(day(c.jp).getTime() + LAG * 864e5) : null, est: !c.gl }))
  .filter((c) => c.g && c.g >= NOW && c.g <= END && byId(c.id)).sort((a, b) => a.g - b.g);
// Wichtigkeit aus dem CC-Simulator (Japan-Bestteams)
const imp = {};
for (const [k, w] of Object.entries(W)) { if (!/^b_jp_/.test(k)) continue; for (const r of w.rows) { const c = CH.find((x) => x.name.toLowerCase() === r.n.toLowerCase()); if (!c) continue;
  const o = imp[c.id] = imp[c.id] || { n: 0, s: 0, c: 0, role: r.r[1] }; o.n++; o.s = Math.max(o.s, r.s || 0); o.c = Math.min(o.c, r.c || 0); } }
const half = (id) => fs.existsSync(path.join(HUB, "wiki/img/half/" + id + ".webp"));
const mem = (id) => Object.values(HFH_RAW.memories).find((m) => m.name.includes(byId(id).name));
const scenes = [];
scenes.push({ say: `What does Global get in the next six months? ${list.length} new SP players, from ${MON[list[0].g.getUTCMonth()]} to ${MON[list[list.length - 1].g.getUTCMonth()]}. Here is the order, the dates, and which ones are worth saving for.`, els: [
  { kind: "big", x: 120, y: 230, lines: ["Global", "next 6 months"], size: 120, at: 0.1 },
  { kind: "tag", x: 126, y: 520, text: `${md(NOW)} → ${md(END)} ${END.getUTCFullYear()}`, at: 0.8 },
  { kind: "chip", x: 126, y: 640, head: "New SP players", text: `${list.length} cards · dates + CC simulator check`, color: "k", at: 1.6, anim: "up" },
  ...list.filter((c) => half(c.id)).slice(0, 2).map((c, i) => ({ kind: "card", x: 1020 + i * 300, y: 190 + i * 60, id: c.id, rot: i ? 5 : -4, at: 0.3 + i * 0.4 }))] });
const fixed = list.filter((c) => !c.est);
scenes.push({ say: `Where the dates come from: ${fixed.length ? `${lst(fixed.map((c) => short(c.id)))} ${fixed.length > 1 ? "are" : "is"} already in the Global game tables, so ${fixed.length > 1 ? "those dates are" : "that date is"} fixed.` : ""} Everyone else is an estimate. Global gets each player about ${LAG} days after Japan, that is the median of the last six releases. So: Japan date plus ${LAG} days.`, els: [
  { kind: "tag", x: 120, y: 110, text: "The math" },
  { kind: "chip", x: 140, y: 260, head: "Fixed", text: "In the Global game tables already", color: "g", atF: 0.08 },
  { kind: "chip", x: 140, y: 400, head: "Estimate", text: `Japan date + ${LAG} days`, color: "p", atF: 0.45 },
  { kind: "chip", x: 140, y: 540, head: `Why ${LAG}`, text: `Median gap of the last 6 releases: ${sh.join(", ")} days`, color: "b", atF: 0.6 },
  { kind: "stamp", x: 160, y: 700, text: "Estimates can move", red: true, atF: 0.85 }] });
// Monatsgruppen zu je höchstens 3 Spielern
const groups = []; for (const c of list) { const g = groups[groups.length - 1]; if (g && g.length < 3 && (c.g - g[0].g) < 45 * 864e5) g.push(c); else groups.push([c]); }
for (const g of groups) {
  const m0 = MON[g[0].g.getUTCMonth()], m1 = MON[g[g.length - 1].g.getUTCMonth()];
  const say = `${m0 === m1 ? m0 : m0 + " and " + m1}: ` + g.map((c) => `${spoken(c.id)}, ${"a" + (/^[aeiou]/.test(POS(byId(c.id).pos)) ? "n " : " ") + POS(byId(c.id).pos)}, ${c.est ? "expected around" : "on"} ${MON[c.g.getUTCMonth()]} ${c.g.getUTCDate()}` +
    (imp[c.id] ? `. He is in ${imp[c.id].n === 4 ? "all four" : (["", "one", "two", "three"][imp[c.id].n]) + " of the four"} Japan best teams${imp[c.id].s >= 10 ? `, scoring up to ${Math.round(imp[c.id].s)} percent of the points` : ""}` : `. He is not in our Japan best teams`)).join(". ") + ".";
  const f = (w) => Math.max(0, say.indexOf(w)) / say.length;
  scenes.push({ say, els: [
    { kind: "tag", x: 120, y: 110, text: m0 === m1 ? m0 : m0 + " · " + m1 },
    ...g.flatMap((c, i) => { const x = 140 + i * 560, at = f(spoken(c.id));
      return [half(c.id) ? { kind: "card", x: x + 40, y: 200, id: c.id, name: short(c.id).toUpperCase(), sub: `SP · ${setOf(c.id).toUpperCase()}`, rot: i % 2 ? 3 : -3, atF: at }
        : { kind: "photo", x, y: 260, w: 460, h: 270, src: `mem/${mem(c.id).id}.webp`, label: shown(c.id).toUpperCase(), rot: -2, atF: at },
        { kind: "chip", x, y: 790, head: c.est ? "Estimate" : "Fixed", text: `${md(c.g)} · ${imp[c.id] ? `CC: ${imp[c.id].n}/4 teams` : "no CC best team"}`, color: c.est ? "p" : "g", atF: at + 0.02 }]; })] });
}
// Worauf sparen
const top = list.filter((c) => imp[c.id]).sort((a, b) => (imp[b.id].n * 100 - imp[b.id].c) - (imp[a.id].n * 100 - imp[a.id].c)).slice(0, 3);
const say5 = `So what is worth saving for? Our Club Contest simulator, version ${VER.split(".").slice(0, 2).join(" point ")}, tried every character on every spot of the Japan best teams. ` +
  top.map((c, i) => `${i ? (i === 1 ? "Next is " : "Then ") : "Number one is "}${spoken(c.id)}: in ${imp[c.id].n === 4 ? "all four" : imp[c.id].n} teams, and the best replacement costs up to ${Math.round(-imp[c.id].c)} percent`).join(". ") +
  `. Everything else is nice to have. Each of these players has its own video on their wiki page.`;
const f5 = (w) => Math.max(0, say5.indexOf(w)) / say5.length;
scenes.push({ say: say5, els: [
  { kind: "tag", x: 120, y: 110, text: "Worth saving for" },
  ...top.map((c, i) => ({ kind: "chip", x: 140, y: 250 + i * 150, head: `#${i + 1} · ${md(c.g)}${c.est ? " (est.)" : ""}`, text: `${shown(c.id)} · ${imp[c.id].n}/4 teams · −${Math.round(-imp[c.id].c)} % without`, color: ["g", "b", "k"][i], atF: f5(spoken(c.id)) })),
  ...(half(top[0].id) ? [{ kind: "card", x: 1300, y: 200, id: top[0].id, name: short(top[0].id).toUpperCase(), sub: "#1 TO SAVE FOR", rot: 3, atF: f5(spoken(top[0].id)) }] : [])] });
scenes.push({ say: "The full release plan, with every date and the events, is in the wiki on Fly High Hub. See you on the court!", els: [
  { kind: "big", x: 120, y: 250, lines: ["Release plan", "on Fly High Hub"], size: 110, at: 0.1 },
  { kind: "tag", x: 126, y: 530, text: "fly-high-hub.pages.dev/wiki/release-plan", white: true, at: 1.6 },
  { kind: "chip", x: 126, y: 650, head: "Note", text: "Estimates = Japan + " + LAG + " days · can move", color: "r", at: 3.0, anim: "up" },
  { kind: "logo", x: 1300, y: 260, at: 0.4, rot: 4 }] });
function POS(p) { return { WS: "wing spiker", MB: "middle blocker", OP: "opposite", S: "setter", Li: "libero" }[p] || p; }
process.stdout.write(JSON.stringify({ id: `global-6m-${iso(NOW)}`, title: "What Global gets in the next 6 months", poster: 20, scenes, meta: { ver: VER, lag: LAG } }, null, 1));
