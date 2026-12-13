// Langfassung "Welchen kommenden SP ziehen?" (je SP: Skills, CC je Boss-Typ, Peak-Tier)
// Aufruf: node tools/video/gen/sp-long.cjs gen/peak-rank.json [YYYY-MM-DD] > tools/video/videos/sp-long-<datum>.json
//: node tools/video/gen/sp-worth.cjs <peak-rank.json> [YYYY-MM-DD] > tools/video/videos/sp-worth-<datum>.json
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

global.HFH = global.HFH || {}; require(path.join(HUB, "peak/peak-tier-data-v2.js"));
const TIER = HFH.PEAK_TIER, CUT = TIER.cut, T = require("./sp-text.json");
const tierOf = (v) => { if (v == null) return "-"; for (const [k, c] of Object.entries(CUT).sort((a, b) => b[1] - a[1])) if (v >= c) return k; return "F"; };
const OPPN = { p: "Power", r: "Receive", b: "Block", q: "Quick" };
const fmtD = (d) => `${MONL[d.getUTCMonth()]} ${d.getUTCDate()}`;
const scenes = [];
scenes.push({ say: `The long version: every upcoming SP for Global, in depth. For each of the ${up.length} players: what his skills do, how much he matters against each Club Contest boss in Japan's best teams, and how strong he is in Peak Challenge attack and defense. Then the verdict. Club Contest simulator ${VER.replace(/\./g, " point ")}.`, els: [
  { kind: "big", x: 120, y: 230, lines: ["Every upcoming SP", "in depth"], size: 112, at: 0.1 },
  { kind: "tag", x: 126, y: 520, text: `CC simulator ${VER} · Peak tier list`, at: 0.8 },
  { kind: "chip", x: 126, y: 640, head: "Per player", text: "Skills · CC per boss · Peak · verdict", color: "k", at: 1.6, anim: "up" }] });
scenes.push({ say: `How to read the Peak numbers: our Peak tier list measures how many percentage points of win rate a card adds over the best common card on the same spot. ${Object.entries(CUT).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, c]) => `${k} tier starts at ${c} points`).join(", ")}. For Club Contest we use Japan's four best teams, because Japan already plays with these cards.`, els: [
  { kind: "tag", x: 120, y: 110, text: "How to read it" },
  ...Object.entries(CUT).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, c], i) => ({ kind: "chip", x: 140, y: 240 + i * 125, head: `${k} tier`, text: `+${c} points or more`, color: ["g", "b", "p", ""][i], atF: 0.2 + i * 0.1 }))] });
for (const c of up) {
  const t = T[c.id], tr = TIER.list.find((x) => x.id === c.id) || {}, av = tr.a && tr.a.v, dv = tr.d && tr.d.v;
  const per = []; for (const [k, w] of Object.entries(W)) { const m = k.match(/^b_jp_(\w)$/); if (!m) continue; const r = w.rows.find((r) => r.n.toLowerCase() === byId(c.id).name.toLowerCase()); if (r) per.push({ o: OPPN[m[1]], c: r.c || 0, s: r.s || 0, role: r.r[1], a: r.a }); }
  const sayA = `${spoken(c.id)}${t ? `, ${t.hook}` : ""}. ${c.est ? "Expected on Global around" : "On Global from"} ${fmtD(c.g)}. ${t ? t.sayS : ""}`;
  scenes.push({ say: sayA, els: [
    { kind: "tag", x: 120, y: 110, text: `${shown(c.id)} · ${c.est ? "≈ " : ""}${MON[c.g.getUTCMonth()]} ${c.g.getUTCDate()}` },
    ...(half(c.id) ? [{ kind: "card", x: 1300, y: 200, id: c.id, name: short(c.id).toUpperCase(), sub: "SP · " + setOf(c.id).toUpperCase(), atF: 0.02, rot: 3 }] : [{ kind: "photo", x: 1300, y: 200, w: 460, h: 520, src: `photo/${c.id}.webp`, label: short(c.id), atF: 0.02, rot: 3 }]),
    ...((t && t.sk) || []).slice(0, 4).map((s, j) => ({ kind: "chip", x: 140, y: 230 + j * 140, head: `Skill ${j + 1}`, text: s, w: 1060, color: j === 3 ? "p" : "", atF: 0.15 + j * 0.15 }))] });
  const ccTxt = per.length ? per.map((p) => `against ${p.o}, ${p.role}, ${p.c <= -1 ? `the best replacement ${p.a ? "costs " : "costs "}${Math.round(-p.c)} percent` : "easy to replace"}`).join("; ") : "he is in none of Japan's four best teams";
  const pk = av == null && dv == null ? "In Peak he is not on our tier list yet." : `In Peak he adds ${av != null && av >= 1 ? `${Math.round(av)} points in attack, tier ${tierOf(av)}` : "almost nothing in attack"}, and ${dv != null && dv >= 1 ? `${Math.round(dv)} points in defense, tier ${tierOf(dv)}` : "almost nothing in defense"}.`;
  const sayB = `${t ? t.sayR + " " : ""}Club Contest: ${ccTxt}. ${pk} Verdict: ${c.v === "PULL" ? "pull" : c.v === "MAYBE" ? "maybe, only if you play the matching team" : "skip"}.`;
  scenes.push({ say: sayB, els: [
    { kind: "tag", x: 120, y: 110, text: `${shown(c.id)} · CC + Peak` },
    ...per.map((p, j) => ({ kind: "chip", x: 140, y: 220 + j * 120, head: `CC vs ${p.o}`, text: p.c <= -1 ? `replacement −${Math.round(-p.c)} %` : "easy swap", color: p.c <= -10 ? "r" : "", atF: 0.3 + j * 0.08 })),
    ...(per.length ? [] : [{ kind: "chip", x: 140, y: 240, head: "CC", text: "not in Japan's best teams", atF: 0.3 }]),
    { kind: "chip", x: 1000, y: 220, head: "Peak attack", text: av != null && av >= 1 ? `+${Math.round(av)} · tier ${tierOf(av)}` : "—", color: "b", atF: 0.6 },
    { kind: "chip", x: 1000, y: 350, head: "Peak defense", text: dv != null && dv >= 1 ? `+${Math.round(dv)} · tier ${tierOf(dv)}` : "—", color: "b", atF: 0.7 },
    { kind: "stamp", x: 1000, y: 520, text: c.v === "PULL" ? "PULL" : c.v === "MAYBE" ? "MAYBE" : "SKIP", red: c.v === "SKIP", atF: 0.9 }] });
}
const P = up.filter((c) => c.v === "PULL"), M = up.filter((c) => c.v === "MAYBE");
scenes.push({ say: `Summary. Pull: ${lst(P.map((c) => spoken(c.id)))}. Maybe: ${lst(M.map((c) => short(c.id)))}. Everyone else you can skip and save for the next must-have. See you on the court!`, els: [
  { kind: "tag", x: 120, y: 110, text: "Summary" },
  { kind: "chip", x: 140, y: 250, head: "Pull", text: P.map((c) => shown(c.id)).join(" · "), color: "g", w: 1500, atF: 0.1 },
  { kind: "chip", x: 140, y: 400, head: "Maybe", text: M.map((c) => shown(c.id)).join(" · "), color: "p", w: 1500, atF: 0.45 },
  { kind: "logo", x: 1400, y: 600, at: 0.4, rot: 4, size: 260 }] });
process.stdout.write(JSON.stringify({ id: `sp-long-${NOW.toISOString().slice(0, 10)}`, title: "Every upcoming SP in depth (long)", poster: 30, scenes }, null, 1));
