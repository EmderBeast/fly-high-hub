// "JP-only cards explained": node tools/video/gen/jp-only.cjs [YYYY-MM-DD] > tools/video/videos/jp-only-<date>.json
// Quellen: wiki/lib/release.js (HFH_REL: inGl=false, JP-Datum, LAG Median), gen/sp-text.json (Skill-Kurztexte), cc/index.html (BEST_B_JP_* inkl. Wechsel).
const fs = require("fs"), path = require("path"); const HUB = path.resolve(__dirname, "../../..");
global.window = global; require(path.join(HUB, "wiki/lib/hfh-data.js")); require(path.join(HUB, "wiki/lib/release.js"));
const T = require("./sp-text.json"), html = fs.readFileSync(path.join(HUB, "cc/index.html"), "utf8");
const grab = (k) => { const i = html.indexOf(k + " = ") + k.length + 3; let d = 0, j = i, str = false, esc = false;
  for (; j < html.length; j++) { const c = html[j]; if (str) { if (esc) esc = false; else if (c === "\\") esc = true; else if (c === '"') str = false; continue; }
    if (c === '"') str = true; else if (c === "{") d++; else if (c === "}") { d--; if (!d) break; } } return JSON.parse(html.slice(i, j + 1)); };
const date = process.argv[2] || new Date().toISOString().slice(0, 10);
const R = HFH_REL.chars.filter((c) => c.inGl === false && c.r === "SP").sort((a, b) => a.jp.localeCompare(b.jp));
const g = HFH_REL.chars.filter((c) => c.gl && c.jp).sort((a, b) => b.gl.localeCompare(a.gl)).slice(0, 6).map((c) => (Date.parse(c.gl) - Date.parse(c.jp)) / 864e5).sort((a, b) => a - b);
const LAG = Math.round((g[2] + g[3]) / 2);
const MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const fmt = (s) => { const d = new Date(s + "T00:00Z"); return `${MON[d.getUTCMonth()]} ${d.getUTCDate()}`; }, add = (s, n) => new Date(Date.parse(s + "T00:00Z") + n * 864e5).toISOString().slice(0, 10);
const teams = ["P", "R", "B", "Q"].map((k) => { const B = grab("BEST_B_JP_" + k); return new Set([...Object.values(B.slots).map((v) => v.id), ...(B.subs || []).map((s) => s.in)]); });
const inT = (id) => teams.filter((t) => t.has(id)).length;
const nm = (c) => { const m = c.n.en.match(/^(.*?) \((.+)\)$/), w = m[1].split(" "), l = w[w.length - 1]; return { s: (l === "OJIRO" ? "Aran" : l[0] + l.slice(1).toLowerCase()), set: m[2] }; };
const scenes = [];
scenes.push({ say: `Japan is always about half a year ahead of Global. Right now ${R.length} SP cards are planned for Japan only: ${R.map((c) => nm(c).s).join(", ").replace(/, ([^,]*)$/, " and $1")}${R.filter((c) => c.jp > date).length ? `, and ${R.filter((c) => c.jp > date).length} of them are still coming in Japan too` : ""}. Here is what they do, when Global should get them, and if they are worth waiting for.`, els: [
  { kind: "big", x: 120, y: 230, lines: ["Japan-only", "cards"], size: 130, at: 0.1 },
  { kind: "tag", x: 126, y: 540, text: "Game tables · Japan version", at: 0.9 },
  { kind: "chip", x: 126, y: 660, head: "In this video", text: `${R.length} cards · skills · Global dates`, color: "k", at: 1.8, anim: "up" },
  ...R.map((c, i) => ({ kind: "photo", x: 1000 + (i % 2) * 400, y: 140 + Math.floor(i / 2) * 430, w: 340, h: 380, src: `photo/${c.id}.webp`, label: nm(c).s, at: 0.4 + i * 0.3, rot: i % 2 ? 3 : -2 }))] });
for (let i = 0; i < R.length; i += 2) {
  const pair = R.slice(i, i + 2);
  for (const c of pair) {
    const t = T[c.id], n = nm(c), k = inT(c.id);
    const say = `${n.s} from ${n.set}, ${t.hook}. ${t.sayS} ${t.sayR} In our Japan best teams: ${k === 0 ? "not used" : k === 4 ? "in all four" : `in ${k} of the four`}.`;
    scenes.push({ say, els: [
      { kind: "tag", x: 120, y: 110, text: `${n.s} · ${n.set}` },
      { kind: "photo", x: 1300, y: 200, w: 460, h: 520, src: `photo/${c.id}.webp`, label: `Japan: ${fmt(c.jp)}`, atF: 0.02, rot: 3 },
      ...t.sk.slice(0, 4).map((s, j) => ({ kind: "chip", x: 140, y: 230 + j * 140, head: `Skill ${j + 1}`, text: s, w: 1060, color: j === 3 ? "p" : "", atF: 0.06 + j * 0.13 })),
      { kind: "stamp", x: 160, y: 830, text: k ? `JP best teams: ${k} / 4` : "Not in JP best teams", red: !k, atF: 0.85 }] });
  }
}
const sayG = `When does Global get them? Global gets each SP about ${LAG} days after Japan, that is the median of the last six releases. So expect ${R.map((c) => `${nm(c).s} around ${fmt(add(c.jp, LAG))}`).join(", ").replace(/, ([^,]*)$/, " and $1")}. These are estimates, the game tables only fix a date shortly before.`;
scenes.push({ say: sayG, els: [
  { kind: "tag", x: 120, y: 110, text: "Expected on Global" },
  ...R.map((c, i) => ({ kind: "chip", x: 140, y: 240 + i * 140, head: `${nm(c).s} · ${nm(c).set}`, text: `Japan ${fmt(c.jp)} → Global ≈ ${fmt(add(c.jp, LAG))} ${add(c.jp, LAG).slice(0, 4)}`, atF: Math.max(0.05, sayG.indexOf(nm(c).s + " around") / sayG.length) })),
  { kind: "stamp", x: 1100, y: 800, text: `Japan + ${LAG} days`, atF: 0.9 }] });
const worth = R.filter((c) => inT(c.id) >= 2), one = R.filter((c) => inT(c.id) === 1), skip = R.filter((c) => !inT(c.id));
scenes.push({ say: `Worth waiting for? ${worth.length ? worth.map((c) => nm(c).s).join(" and ") + (worth.length > 1 ? " are" : " is") + ` in ${worth.length > 1 ? "several" : inT(worth[0].id) === 4 ? "all four" : inT(worth[0].id)} of our Japan best teams, so save for ${worth.length > 1 ? "them" : "him"}.` : "None of them is in several of our Japan best teams."}${one.length ? ` ${one.map((c) => nm(c).s).join(" and ")} ${one.length > 1 ? "are" : "is"} in one team, a nice extra.` : ""} ${skip.length ? `${skip.map((c) => nm(c).s).join(" and ")} only shine in debuff teams, so they are a pick for collectors and for that team style.` : ""} Each card has its own video on its wiki page.`, els: [
  { kind: "tag", x: 120, y: 110, text: "Worth waiting for?" },
  ...worth.map((c, i) => ({ kind: "chip", x: 140, y: 260 + i * 140, head: "Save for", text: `${nm(c).s} · ${nm(c).set}`, color: "g", atF: 0.1 + i * 0.1 })),
  ...one.map((c, i) => ({ kind: "chip", x: 140, y: 260 + (worth.length + i) * 140, head: "Nice extra", text: `${nm(c).s} · ${nm(c).set}`, color: "p", atF: 0.3 + i * 0.1 })),
  ...skip.map((c, i) => ({ kind: "chip", x: 1000, y: 260 + i * 140, head: "Team style pick", text: `${nm(c).s} · ${nm(c).set}`, color: "b", atF: 0.45 + i * 0.1 }))] });
scenes.push({ say: "Every Japan-only card, with full skills and the release plan, is in the wiki on Fly High Hub. See you on the court!", els: [
  { kind: "big", x: 120, y: 250, lines: ["Release plan", "on Fly High Hub"], size: 110, at: 0.1 },
  { kind: "tag", x: 126, y: 530, text: "fly-high-hub.pages.dev/wiki/events", white: true, at: 1.4 },
  { kind: "logo", x: 1300, y: 260, at: 0.4, rot: 4 }] });
process.stdout.write(JSON.stringify({ id: `jp-only-${date}`, title: "Japan-only cards explained", poster: 30, scenes }, null, 1));
