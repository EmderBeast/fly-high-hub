// "Every card's skills explained" je Teil: node tools/video/gen/school.cjs <teil 1-8> [YYYY-MM-DD] > tools/video/videos/skills-<teil>-<date>.json
// Quelle: wiki/lib/hfh-data.js (Skills S1-S4 mit Namen, Text und Werten; Werte auf höchster Stufe). Je Karte: Bild, 4 Skillnamen, gesprochen Rolle + Ultimate.
const path = require("path"); const HUB = path.resolve(__dirname, "../../..");
global.window = global; require(path.join(HUB, "wiki/lib/hfh-data.js"));
const { abbr } = require("./names.cjs");
const PARTS = [null, ["Karasuno"], ["Aoba Johsai", "Kitagawa Daiichi"], ["Nekoma"], ["Date Kogyo"], ["Shiratorizawa", "Fukurodani"], ["Inarizaki", "Itachiyama"], ["Johzenji", "Kamomedai", "Ogiminami", "Wakutani Minami"], ["Tokonami", "Yukigaoka"]];
const part = +process.argv[2] || 1, date = process.argv[3] || new Date().toISOString().slice(0, 10);
const POS = { S: "setter", WS: "wing spiker", MB: "middle blocker", OP: "opposite", L: "libero", Li: "libero" };
const RO = { SP: 0, UR: 1, SSR: 2, SR: 3, R: 4 };
const title = (s) => s.toLowerCase().replace(/\b[a-z]/g, (x) => x.toUpperCase()).replace(/'S\b/g, "'s").replace(/’S\b/g, "’s");
const fill = (sk) => sk.desc.replace(/\{(\d+)\}/g, (_, i) => { const p = String(sk.params[+i] ?? ""); return p.split("/").pop(); });
const first = (s) => { s = s.replace(/\[Lv\.[^\]]*\]:?\s*/gi, ""); const m = s.match(/^.*?[.!](?=\s|$)/); return (m ? m[0] : s).trim(); };
const CH = Object.values(HFH_RAW.characters).filter((c) => PARTS[part].includes(c.school) && c.skills && c.skills.S4)
  .sort((a, b) => PARTS[part].indexOf(a.school) - PARTS[part].indexOf(b.school) || RO[a.rarity] - RO[b.rarity] || a.id - b.id);
const NICK = { KOZUME: "Kenma", HAIBA: "Lev", OJIRO: "Aran" };
const nm = (c) => { const m = c.name.match(/^(.*?)(?: \((.+)\))?$/), w = m[1].trim().split(" "), l = w[w.length - 1]; return { full: title(m[1]), set: m[2] ? title(m[2]) : null, nick: NICK[l] || (l === "MIYA" ? title(w[0]) : title(l)) }; };
const speakTxt = (t, c) => { const n = nm(c); const esc = (x) => x.replace(/[()]/g, "\\$&"), last = n.nick;
  let s = t.replace(new RegExp(esc(c.name), "gi"), last).replace(new RegExp(esc(c.name.replace(/ \(.+\)$/, "")) + "(\\s*\\([^)]*\\))?", "gi"), last).replace(/''/g, "\"").replace(/\bATK\b/g, "Attack").replace(/\[([^\]]+)\]/g, (_, x) => title(x));
  return s.replace(/(\d+)%/g, "$1 percent").replace(/\bLv\.?\s*/g, "level "); };
const scenes = [];
const schools = PARTS[part];
scenes.push({ say: `Every card's skills, part ${part}: ${schools.join(", ").replace(/, ([^,]*)$/, " and $1")}. ${CH.length} cards, strongest first. For each card you see all four skills, and we explain the ultimate. Values are at the highest skill level.`, els: [
  { kind: "big", x: 120, y: 230, lines: ["Every card's skills", `Part ${part}`], size: 110, at: 0.1 },
  { kind: "tag", x: 126, y: 520, text: schools.join(" · "), at: 0.8 },
  { kind: "chip", x: 126, y: 640, head: "In this part", text: `${CH.length} cards · all 4 skills`, color: "k", at: 1.6, anim: "up" }] });
let lastSchool = null;
for (const c of CH) {
  const n = nm(c), s4 = c.skills.S4, ult = speakTxt(first(fill(s4)), c);
  const intro = c.school !== lastSchool && schools.length > 1 ? `${c.school}. ` : ""; lastSchool = c.school;
  const say = `${intro}${n.full}${n.set ? " from " + n.set : ""}, ${c.rarity} ${POS[c.pos] || c.pos}. Ultimate, ${title(s4.name)}: ${ult.replace(/[^.!]$/, "$&.")}`;
  scenes.push({ say, els: [
    { kind: "tag", x: 120, y: 110, text: `${c.school} · ${c.rarity}` },
    { kind: "card", x: 1250, y: 200, id: c.id, name: n.nick.toUpperCase(), sub: `${c.rarity} · ${(n.set || c.school).toUpperCase()}${n.set ? " · " + require("./names.cjs").abbr(n.set) : ""}`, atF: 0.02, rot: 3 },
    ...["S1", "S2", "S3", "S4"].filter((k) => c.skills[k]).map((k, j) => ({ kind: "chip", x: 140, y: 240 + j * 140, head: `Skill ${j + 1}${k === "S4" ? " · Ultimate" : ""}`, text: title(c.skills[k].name), w: 1000, color: k === "S4" ? "p" : "", atF: 0.03 + j * 0.06 }))] });
}
scenes.push({ say: "Full skill texts, resonances and bonds for every card are in the wiki on Fly High Hub. See you on the court!", els: [
  { kind: "big", x: 120, y: 250, lines: ["Every card", "on Fly High Hub"], size: 110, at: 0.1 },
  { kind: "tag", x: 126, y: 530, text: "fly-high-hub.pages.dev/wiki/players", white: true, at: 1.4 },
  { kind: "logo", x: 1300, y: 260, at: 0.4, rot: 4 }] });
process.stdout.write(JSON.stringify({ id: `skills-${part}-${date}`, title: `Every card's skills · Part ${part}`, poster: 30, scenes }, null, 1));
