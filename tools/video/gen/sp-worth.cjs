// "Welchen kommenden SP ziehen?": node tools/video/gen/sp-worth.cjs <peak-rank.json> [YYYY-MM-DD] > tools/video/videos/sp-worth-<datum>.json
// CC: BEST_WHY (Japan-Bestteams: Anzahl Teams, größter Verlust ohne ihn). Peak: Top-3-Angriffe/-Verteidigungen Japan (aus gen/peak-best.cjs-Rangliste, als JSON übergeben).
// Urteil: PULL = in 2+ CC-Teams mit >= 10 % Verlust oder in einem Peak-Top-Team mit CC-Platz; MAYBE = irgendwo dabei; SKIP = nirgends.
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
const PK = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const title = (s) => s.toLowerCase().replace(/\b[a-z]/g, (x) => x.toUpperCase());
const short = (id) => { const w = byId(id).name.replace(/ \(.+\)$/, "").split(" "), l = w[w.length - 1].toUpperCase(); return title(l === "MIYA" ? w[0] : l === "OJIRO" ? "ARAN" : l === "KOZUME" ? "KENMA" : l === "HAIBA" ? "LEV" : l); };
const setOf = (id) => (byId(id).name.match(/\((.+)\)/) || [])[1];
const spoken = (id) => short(id) + " from " + setOf(id), shown = (id) => short(id) + " " + abbr(setOf(id));
const lst = (a) => a.length < 3 ? a.join(" and ") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
const day = (s) => new Date(s.slice(0, 10) + "T00:00Z"), NOW = day(process.argv[3] || new Date().toISOString());
const R = HFH_REL, sh = R.chars.filter((x) => x.gl && x.jp).sort((x, y) => (x.jp < y.jp ? -1 : 1)).slice(-6).map((x) => Math.round((day(x.gl) - day(x.jp)) / 864e5)).sort((a, b) => a - b);
const LAG = sh[Math.floor(sh.length / 2)];
const MONL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const up = R.chars.filter((c) => byId(c.id) && byId(c.id).rarity === "SP" && c.jp && (c.gl ? day(c.gl) >= NOW : true))
  .map((c) => ({ id: c.id, g: c.gl ? day(c.gl) : new Date(day(c.jp).getTime() + LAG * 864e5), est: !c.gl }));
const peakIds = new Set(); for (const s of ["atk", "def"]) for (const t of PK.jp[s]) for (const v of [...Object.values(t.end), ...Object.values(t.start), t.li]) peakIds.add(+v);
for (const c of up) { c.cc = 0; c.loss = 0; c.share = 0;
  for (const [k, w] of Object.entries(W)) { if (!/^b_jp_/.test(k)) continue; for (const r of w.rows) if (r.n.toLowerCase() === byId(c.id).name.toLowerCase()) { c.cc++; c.loss = Math.min(c.loss, r.c || 0); c.share = Math.max(c.share, r.s || 0); } }
  c.peak = peakIds.has(c.id);
  c.v = (c.cc >= 2 && c.loss <= -10) || (c.peak && c.cc && c.loss <= -10) ? "PULL" : c.cc || c.peak ? "MAYBE" : "SKIP"; }
const ord = { PULL: 0, MAYBE: 1, SKIP: 2 }; up.sort((a, b) => ord[a.v] - ord[b.v] || a.loss - b.loss || a.g - b.g);
const half = (id) => fs.existsSync(path.join(HUB, "wiki/img/half/" + id + ".webp"));
const why = (c) => c.cc ? `${c.cc === 4 ? "all four" : ["", "one", "two", "three"][c.cc] + " of the four"} Japan CC best teams, best replacement costs ${Math.round(-c.loss)} percent${c.peak ? ", and in a top Peak team" : ""}` : c.peak ? "no CC best team, but in a top Peak team" : "no CC best team and no top Peak team";
const scenes = [];
scenes.push({ say: `Is the next SP worth pulling? We checked all ${up.length} SP players that Japan already has and Global does not, in the Club Contest simulator and in the Peak meta. Here is the verdict for each one.`, els: [
  { kind: "big", x: 120, y: 230, lines: ["Worth pulling?", `${up.length} upcoming SPs`], size: 112, at: 0.1 },
  { kind: "tag", x: 126, y: 520, text: `CC simulator ${VER} · Peak meta`, at: 0.8 },
  { kind: "chip", x: 126, y: 640, head: "Verdict", text: "Pull · Maybe · Skip", color: "k", at: 1.6, anim: "up" }] });
scenes.push({ say: "The rules: pull means he is in at least two of the four Japan best teams for Club Contest, and losing him costs ten percent or more, or he also makes a top Peak team. Maybe means he shows up somewhere. Skip means the simulator tried him on every spot and always found something better.", els: [
  { kind: "tag", x: 120, y: 110, text: "The math" },
  { kind: "chip", x: 140, y: 250, head: "Pull", text: "2+ CC best teams and −10 % without him (or top Peak team)", color: "g", atF: 0.05 },
  { kind: "chip", x: 140, y: 390, head: "Maybe", text: "In one CC team or one Peak team", color: "p", atF: 0.55 },
  { kind: "chip", x: 140, y: 530, head: "Skip", text: "Tried on every spot · always beaten", color: "r", atF: 0.72 },
  { kind: "stamp", x: 160, y: 690, text: "Same seeds for every test", atF: 0.9 }] });
for (const v of ["PULL", "MAYBE", "SKIP"]) {
  const g = up.filter((c) => c.v === v); for (let i = 0; i < g.length; i += 3) { const part = g.slice(i, i + 3);
    const say = (i ? "" : { PULL: "Pull. ", MAYBE: "Maybe. ", SKIP: "Skip, at least for Club Contest. " }[v]) + part.map((c) => `${spoken(c.id)}, ${c.est ? "expected" : "out"} on Global ${c.est ? "around" : "on"} ${MONL[c.g.getUTCMonth()]}${c.est ? "" : " " + c.g.getUTCDate()}: ${why(c)}`).join(". ") + ".";
    const f = (x) => Math.max(0, say.indexOf(x)) / say.length;
    scenes.push({ say, els: [
      { kind: "tag", x: 120, y: 110, text: { PULL: "Pull", MAYBE: "Maybe", SKIP: "Skip (for CC)" }[v] + (g.length > 3 ? ` · ${i / 3 + 1}` : "") },
      ...part.flatMap((c, j) => { const x = 140 + j * 560, at = f(spoken(c.id));
        return [half(c.id) ? { kind: "card", x: x + 40, y: 200, id: c.id, name: short(c.id).toUpperCase(), sub: `SP · ${setOf(c.id).toUpperCase()}`, rot: j % 2 ? 3 : -3, atF: at }
          : { kind: "photo", x, y: 260, w: 460, h: 270, src: `mem/${Object.values(HFH_RAW.memories).find((m) => m.name.includes(byId(c.id).name)).id}.webp`, label: shown(c.id).toUpperCase(), rot: -2, atF: at },
          { kind: "chip", x, y: 790, head: `${v} · ${c.est ? "~" : ""}${MON[c.g.getUTCMonth()]} ${c.g.getUTCFullYear()}`, text: c.cc ? `CC ${c.cc}/4 · −${Math.round(-c.loss)} %${c.peak ? " · Peak" : ""}` : c.peak ? "Peak top team" : "no best team", color: { PULL: "g", MAYBE: "p", SKIP: "r" }[v], atF: at + 0.02 }]; })] }); } }
scenes.push({ say: "Every one of these players has a full video on his wiki page, with skills, resonance and all the numbers. Find them on Fly High Hub. See you on the court!", els: [
  { kind: "big", x: 120, y: 250, lines: ["One video", "per SP player"], size: 110, at: 0.1 },
  { kind: "tag", x: 126, y: 530, text: "fly-high-hub.pages.dev/wiki/players", white: true, at: 1.6 },
  { kind: "chip", x: 126, y: 650, head: "Note", text: "Simulator averages · meta can change", color: "r", at: 3.0, anim: "up" },
  { kind: "logo", x: 1300, y: 260, at: 0.4, rot: 4 }] });
process.stdout.write(JSON.stringify({ id: `sp-worth-${NOW.toISOString().slice(0, 10)}`, title: "Is the next SP worth pulling?", poster: 30, scenes, meta: { ver: VER } }, null, 1));
