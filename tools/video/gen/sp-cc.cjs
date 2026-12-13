// Sammelvideo "Kommende SPs im Club Contest" (CC-Videos-Seite): je SP die Rechnung aus gen/sp.cjs (MODE=cc), vorne Einleitung, hinten Fazit.
// Aufruf: node tools/video/gen/sp-cc.cjs [YYYY-MM-DD] > tools/video/videos/sp-cc-<version>.json   (SP-Liste = SPVID in wiki/lib/wiki.js)
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const HUB = path.resolve(__dirname, "../../..");
const wj = fs.readFileSync(path.join(HUB, "wiki/lib/wiki.js"), "utf8");
const IDS = Object.keys(JSON.parse(wj.match(/const SPVID = (\{[^}]+\})/)[1].replace(/(\d+):/g, '"$1":')));
const VER = (fs.readFileSync(path.join(HUB, "cc/index.html"), "utf8").match(/HFH\.VERSION = '([\d.]+)'/) || [])[1];
const P = IDS.map((id) => ({ id, ...JSON.parse(execFileSync("node", [path.join(__dirname, "sp.cjs"), id], { env: { ...process.env, MODE: "cc" } }).toString()) }));
const scenes = [{ say: `Every upcoming SP in Club Contest. For all ${P.length} players we checked the four best teams of each region in our simulator: how many points he scores, what the best replacement costs, and which part of his kit matters most. Skills and release dates are in the player videos on the wiki, here it is only Club Contest.`, els: [
  { kind: "big", x: 120, y: 230, lines: ["Upcoming SPs", "in Club Contest"], size: 112, at: 0.1 },
  { kind: "tag", x: 126, y: 520, text: `CC simulator ${VER} · ${P.length} players`, cue: "For all" },
  { kind: "chip", x: 126, y: 640, head: "Per player", text: "Points share · best replacement · key skill", color: "k", cue: "how many points", anim: "up" }] }];
for (const p of P) scenes.push({ say: p.say1, els: p.els });
const inAll = P.filter((p) => /all four best/.test(p.say1)).map((p) => p.last), none = P.filter((p) => /did not make/.test(p.say1)).map((p) => p.last);
const lst = (a) => a.length < 3 ? a.join(" and ") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
scenes.push({ say: `Summary. ${inAll.length ? `In every best team of a region: ${lst(inAll)}.` : ""} ${none.length ? `In no best team: ${lst(none)}.` : ""} The full teams with subs and libero are in the Club Contest simulator on Fly High Hub. See you on the court!`, els: [
  { kind: "tag", x: 120, y: 110, text: "Summary" },
  ...(inAll.length ? [{ kind: "chip", x: 140, y: 250, head: "In every best team", text: inAll.join(" · "), color: "g", w: 1500, cue: "In every" }] : []),
  ...(none.length ? [{ kind: "chip", x: 140, y: 420, head: "In no best team", text: none.join(" · "), color: "r", w: 1500, cue: "In no best" }] : []),
  { kind: "logo", x: 1400, y: 600, at: 0.4, rot: 4, size: 260 }] });
process.stdout.write(JSON.stringify({ id: `sp-cc-${VER}`, title: "Every upcoming SP in Club Contest", poster: 20, scenes }, null, 1));
