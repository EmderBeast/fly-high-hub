// Sammelvideo "Kommende SPs in Peak Challenge" (Peak-Videos-Seite): je SP Angriff/Verteidigung aus der Peak-Tierliste
// (Prozentpunkte über der besten freien N/R-Karte auf seinem besten Platz, gemessen im Japan-Topteam Nr. rank).
// Aufruf: node tools/video/gen/sp-peak.cjs > tools/video/videos/sp-peak-<tier-ver>.json   (SP-Liste = SPVID in wiki/lib/wiki.js)
const fs = require("fs"), path = require("path");
const HUB = path.resolve(__dirname, "../../..");
global.window = global; global.HFH = global.HFH || {}; require(path.join(HUB, "wiki/lib/hfh-data.js")); require(path.join(HUB, "peak/peak-tier-data-v2.js"));
const { abbr } = require("./names.cjs");
const wj = fs.readFileSync(path.join(HUB, "wiki/lib/wiki.js"), "utf8");
const IDS = Object.keys(JSON.parse(wj.match(/const SPVID = (\{[^}]+\})/)[1].replace(/(\d+):/g, '"$1":'))).map(Number);
const CH = Object.values(HFH_RAW.characters), byId = (id) => CH.find((c) => c.id == id), TX = require("./sp-text.json");
const title = (s) => s.toLowerCase().replace(/\b[a-z]/g, (x) => x.toUpperCase());
const NICK = { OJIRO: "ARAN", KOZUME: "KENMA", HAIBA: "LEV" };
const short = (id) => { const w = byId(id).name.replace(/ \(.+\)$/, "").split(" "), l = w[w.length - 1].toUpperCase(); return title(l === "MIYA" ? w[0] : NICK[l] || l); };
const setOf = (id) => (byId(id).name.match(/\((.+)\)/) || [])[1];
const shown = (id) => short(id) + (setOf(id) ? " " + abbr(setOf(id)) : ""), spoken = (id) => short(id) + (setOf(id) ? " from " + setOf(id) : ", the regular card");
const TIER = HFH.PEAK_TIER, CUT = TIER.cut, VER = TIER.ver || TIER.date;
const tierOf = (v) => { for (const [k, c] of Object.entries(CUT).sort((a, b) => b[1] - a[1])) if (v >= c) return k; return "F"; };
const slot = (sl) => !sl ? "" : sl.kind === "start" ? `position ${sl.s}` : sl.kind === "li" ? "libero" : "the sub spot";
const ORD = ["", "first", "second", "third", "fourth", "fifth"];
const half = (id) => fs.existsSync(path.join(HUB, "wiki/img/half/" + id + ".webp"));
const side = (x, name, verb) => {
  if (!x || x.v == null || x.v < 1) return { say: `In ${name} he adds almost nothing over a free card.`, chip: "—", v: null };
  const own = x.occ === undefined ? "" : x.occ == null ? "" : "";
  return { say: `In ${name}, on ${slot(x.sl)} of Japan's ${ORD[x.rank] || "number " + x.rank} best ${name} team, he adds ${Math.round(x.v)} points of ${verb} over the best free card there, ${x.nr ? shown(x.nr).replace(/ (\w+)$/, (m) => m) : "an N or R card"}. That is tier ${tierOf(x.v)}.`,
    chip: `+${Math.round(x.v)} · tier ${tierOf(x.v)} · ${slot(x.sl)}`, v: x.v, t: tierOf(x.v) };
};
const P = IDS.map((id) => { const tr = TIER.list.find((x) => x.id === id) || {}; return { id, a: side(tr.a, "attack", "win rate"), d: side(tr.d, "defense", "held attacks") }; });
const scenes = [{ say: `Every upcoming SP in Peak Challenge. Our Peak tier list puts every card on its best spot in Japan's strongest attack and defense teams and compares it with the best free N or R card on that spot. The difference, in percentage points of win rate or held attacks, is the number you see. ${Object.entries(CUT).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, c]) => `${k} tier starts at ${c}`).join(", ")}.`, els: [
  { kind: "big", x: 120, y: 230, lines: ["Upcoming SPs", "in Peak Challenge"], size: 108, at: 0.1 },
  { kind: "tag", x: 126, y: 520, text: `Peak tier list · ${P.length} players`, cue: "Our Peak tier list" },
  ...Object.entries(CUT).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, c], i) => ({ kind: "chip", x: 126 + i * 420, y: 650, head: `${k} tier`, text: `+${c} points or more`, color: ["g", "b", "p"][i], cue: `${k} tier starts`, anim: "up" }))] }];
for (const p of P) {
  const nm = spoken(p.id), say = `${nm}${TX[p.id] ? `, ${TX[p.id].hook}` : ""}. ${p.a.say} ${p.d.say}`;
  scenes.push({ say, els: [
    { kind: "tag", x: 120, y: 110, text: `${shown(p.id)} · Peak` },
    { kind: "chip", x: 140, y: 260, w: 1000, head: "Peak attack", text: p.a.chip, color: p.a.v ? "b" : "", cue: "In attack" },
    { kind: "chip", x: 140, y: 430, w: 1000, head: "Peak defense", text: p.d.chip, color: p.d.v ? "g" : "", cue: "In defense" },
    ...(p.a.v || p.d.v ? [{ kind: "stamp", x: 160, y: 620, text: `Best: tier ${[p.a, p.d].filter((x) => x.v).sort((x, y) => y.v - x.v)[0].t}`, red: false, cue: "That is tier" }] : [{ kind: "stamp", x: 160, y: 620, text: "Not a Peak card", red: true, cue: "In defense" }]),
    half(p.id) ? { kind: "card", x: 1300, y: 200, id: p.id, name: short(p.id).toUpperCase(), sub: "SP · " + (setOf(p.id) || "").toUpperCase(), rot: 3, at: 0.2 } : { kind: "photo", x: 1300, y: 220, w: 460, h: 520, src: `photo/${p.id}.webp`, label: short(p.id), rot: 3, at: 0.2 }] });
}
const best = (k) => P.filter((p) => p[k].v).sort((x, y) => y[k].v - x[k].v).slice(0, 3).map((p) => short(p.id));
const lst = (a) => a.length < 3 ? a.join(" and ") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
scenes.push({ say: `Summary. Best upcoming SPs for Peak attack: ${lst(best("a"))}. For defense: ${lst(best("d"))}. Full teams and the tier list are in the Peak section of Fly High Hub. See you on the court!`, els: [
  { kind: "tag", x: 120, y: 110, text: "Summary" },
  { kind: "chip", x: 140, y: 250, head: "Attack", text: best("a").join(" · "), color: "b", w: 1400, cue: "Peak attack" },
  { kind: "chip", x: 140, y: 420, head: "Defense", text: best("d").join(" · "), color: "g", w: 1400, cue: "For defense" },
  { kind: "logo", x: 1400, y: 600, at: 0.4, rot: 4, size: 260 }] });
process.stdout.write(JSON.stringify({ id: `sp-peak-${VER}`, title: "Every upcoming SP in Peak Challenge", poster: 20, scenes }, null, 1));
