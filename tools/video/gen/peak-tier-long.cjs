// Langfassung Peak-Tierliste (alle S/A/B-Karten mit Wert und bestem Platz): node tools/video/gen/peak-tier.cjs > tools/video/videos/peak-tier-<engine>.json
// Quelle: peak/peak-tier-data-v2.js (HFH.PEAK_TIER): je Charakter Wert v (Prozentpunkte Siegquote über der besten N/R-Karte auf dem Platz)
// für Angriff (a) und Verteidigung (d); Stufen laut cut (S >= 20, A >= 12 ...). g: 1 = auf Global erhältlich.
const fs = require("fs"), path = require("path");
const HUB = path.resolve(__dirname, "../../..");
global.window = global; require(path.join(HUB, "wiki/lib/hfh-data.js")); require(path.join(HUB, "peak/peak-tier-data-v2.js"));
const { abbr } = require("./names.cjs");
const T = window.HFH.PEAK_TIER, CH = Object.values(HFH_RAW.characters), byId = (id) => CH.find((c) => c.id == id);
const title = (s) => s.toLowerCase().replace(/\b[a-z]/g, (x) => x.toUpperCase());
const short = (id) => { const w = byId(id).name.replace(/ \(.+\)$/, "").split(" "), l = w[w.length - 1].toUpperCase(); return title(l === "MIYA" ? w[0] : l === "OJIRO" ? "ARAN" : l === "KOZUME" ? "KENMA" : l === "HAIBA" ? "LEV" : l); };
const setOf = (id) => (byId(id).name.match(/\((.+)\)/) || [])[1];
const shown = (id) => short(id) + (setOf(id) ? " " + abbr(setOf(id)) : ""), spoken = (id) => short(id) + (setOf(id) ? " from " + setOf(id) : "");
const lst = (a) => a.length < 3 ? a.join(" and ") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
const tier = (v) => Object.entries(T.cut).find(([, c]) => v >= c)?.[0] || "F";

const slotTxt = (sl) => !sl ? "" : sl.kind === "start" ? `as a starter on spot ${sl.s}` : sl.kind === "sub" ? "as a substitute" : sl.kind === "li" ? "as libero" : "";
const scenes = [];
scenes.push({ say: `The long version of the Peak Challenge tier list. Every card in tiers S, A and B, for attack and for defense, on Global and in Japan, with its exact value and the spot where it helps most.`, els: [
  { kind: "big", x: 120, y: 230, lines: ["Peak tier list", "every card"], size: 112, at: 0.1 },
  { kind: "tag", x: 126, y: 520, text: `Engine ${T.ver} · long version`, at: 0.8 },
  { kind: "chip", x: 126, y: 640, head: "Tiers", text: `S ≥ ${T.cut.S} · A ≥ ${T.cut.A} · B ≥ ${T.cut.B}`, color: "k", at: 1.6, anim: "up" }] });
scenes.push({ say: `How we measured it: we took the best attack and defense teams of Global and Japan. Every character was put on every slot of his position, as a starter, a substitute or the libero, and played forty matches against each of the top five opposing teams. His value is how many percentage points of win rate he adds over the best common N or R card on that slot. S tier means plus ${T.cut.S} or more, A tier plus ${T.cut.A}, B tier plus ${T.cut.B}.`, els: [
  { kind: "tag", x: 120, y: 110, text: "The math" },
  { kind: "chip", x: 140, y: 250, head: "Each card", text: "every slot · 40 matches vs each top-5 team", color: "p", atF: 0.2 },
  { kind: "chip", x: 140, y: 380, head: "Value", text: "win-rate points above the best N/R card", color: "b", atF: 0.55 },
  { kind: "chip", x: 140, y: 510, head: "Tiers", text: `S ≥ ${T.cut.S} · A ≥ ${T.cut.A} · B ≥ ${T.cut.B}`, color: "g", atF: 0.85 }] });
for (const [pool, pname] of [["g", "Global"], ["jp", "Japan"]]) for (const [side, sname] of [["a", "attack"], ["d", "defense"]]) {
  const L = T.list.filter((x) => x[side] && (pool === "jp" || x.g) && byId(x.id)).map((x) => ({ id: x.id, v: x[side].v, sl: x[side].sl })).sort((a, b) => b.v - a.v);
  for (const tn of ["S", "A", "B"]) {
    const X = L.filter((x) => tier(x.v) === tn); if (!X.length) continue;
    for (let i = 0; i < X.length; i += 8) {
      const part = X.slice(i, i + 8);
      const say = `${pname} ${sname}, ${tn} tier${X.length > 8 ? `, part ${i / 8 + 1}` : ""}: ` + part.map((x) => `${spoken(x.id)}, plus ${Math.round(x.v)}${slotTxt(x.sl) ? ", " + slotTxt(x.sl) : ""}`).join(". ") + ".";
      scenes.push({ say, els: [
        { kind: "tag", x: 120, y: 110, text: `${pname} · ${sname} · ${tn} tier` },
        ...part.map((x, j) => ({ kind: "chip", x: j < 4 ? 140 : 1000, y: 240 + (j % 4) * 150, head: `${tn} · +${Math.round(x.v)}`, text: shown(x.id), color: tn === "S" ? "g" : tn === "A" ? "b" : "", atF: Math.max(0.03, say.indexOf(spoken(x.id)) / say.length) }))] });
    }
  }
}
scenes.push({ say: "The full list with every tier, and the teams behind it, is on the Peak page of Fly High Hub. See you on the court!", els: [
  { kind: "big", x: 120, y: 250, lines: ["Full tier list", "on Fly High Hub"], size: 110, at: 0.1 },
  { kind: "tag", x: 126, y: 530, text: "fly-high-hub.pages.dev/peak/tierlist", white: true, at: 1.4 },
  { kind: "logo", x: 1300, y: 260, at: 0.4, rot: 4 }] });
process.stdout.write(JSON.stringify({ id: `peak-tier-long-${T.ver}`, title: "Peak tier list, every card (long)", poster: 30, scenes }, null, 1));
