// Peak-Meta-Tierliste: node tools/video/gen/peak-tier.cjs > tools/video/videos/peak-tier-<engine>.json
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
const scenes = [];
scenes.push({ say: `The Peak Challenge tier list, for attack and for defense, on Global and in Japan. Not a gut feeling: every character was measured in the best meta teams.`, els: [
  { kind: "big", x: 120, y: 230, lines: ["Peak tier list", "attack + defense"], size: 112, at: 0.1 },
  { kind: "tag", x: 126, y: 520, text: `Engine ${T.ver} · ${T.date}`, at: 0.8 },
  { kind: "chip", x: 126, y: 640, head: "Measured", text: "Every card on every slot", color: "k", at: 1.6, anim: "up" }] });
scenes.push({ say: `How we measured it: we took the best attack and defense teams of Global and Japan. Then every character was put on every slot of his position, as a starter, a sub or the libero, and played forty matches against each of the top five teams of the other side. The value is how many percentage points of win rate he adds compared with the best normal or rare card on that slot. ${T.cut.S} points or more is S tier, ${T.cut.A} or more is A.`, els: [
  { kind: "tag", x: 120, y: 110, text: "The math" },
  { kind: "chip", x: 140, y: 250, head: "Teams", text: "Best attacks + defenses of Global and Japan", atF: 0.08 },
  { kind: "chip", x: 140, y: 380, head: "Each card", text: "Every slot of his position · 40 matches vs each top-5 team", color: "p", atF: 0.25 },
  { kind: "chip", x: 140, y: 510, head: "Value", text: "Win rate points above the best N/R card", color: "b", atF: 0.6 },
  { kind: "chip", x: 140, y: 640, head: "Tiers", text: `S ≥ ${T.cut.S} · A ≥ ${T.cut.A} · B ≥ ${T.cut.B} · C ≥ ${T.cut.C}`, color: "g", atF: 0.85 }] });
for (const [pool, pname] of [["g", "Global"], ["jp", "Japan"]]) for (const [side, sname] of [["a", "attack"], ["d", "defense"]]) {
  const L = T.list.filter((x) => x[side] && (pool === "jp" || x.g) && byId(x.id)).map((x) => ({ id: x.id, v: x[side].v })).sort((a, b) => b.v - a.v);
  const S = L.filter((x) => tier(x.v) === "S"), A = L.filter((x) => tier(x.v) === "A");
  const s6 = S.slice(0, 6), a5 = A.slice(0, 5);
  const say = `${pname}, ${sname}. S tier: ${s6.length ? lst(s6.map((x) => `${spoken(x.id)}, plus ${Math.round(x.v)}`)) : "nobody"}${S.length > 6 ? `, and ${S.length - 6} more` : ""}. ` +
    (a5.length ? `A tier: ${lst(a5.map((x) => spoken(x.id)))}${A.length > 5 ? ` and ${A.length - 5} more` : ""}.` : "");
  const f = (x) => Math.max(0, say.indexOf(x)) / say.length;
  scenes.push({ say, els: [
    { kind: "tag", x: 120, y: 110, text: `${pname} · ${sname}` },
    ...s6.map((x, i) => ({ kind: "chip", x: i < 3 ? 140 : 760, y: 240 + (i % 3) * 130, head: `S · +${Math.round(x.v)} pts`, text: shown(x.id), color: "g", atF: f(spoken(x.id)) })),
    ...(a5.length ? [{ kind: "chip", x: 140, y: 680, w: 1100, head: `A tier${A.length > 5 ? ` (${A.length})` : ""}`, text: a5.map((x) => `${shown(x.id)} +${Math.round(x.v)}`).join(" · "), color: "b", atF: f("A tier") }] : []),
    ...(s6[0] && fs.existsSync(path.join(HUB, "wiki/img/half/" + s6[0].id + ".webp")) ? [{ kind: "card", x: 1420, y: 200, id: s6[0].id, name: short(s6[0].id).toUpperCase(), sub: `#1 ${sname.toUpperCase()}`, rot: 3, at: 0.4 }] : [])] });
}
scenes.push({ say: "The full list, with every tier, every slot and the teams it was measured in, is on the Peak page of Fly High Hub. See you on the court!", els: [
  { kind: "big", x: 120, y: 250, lines: ["Full tier list", "on Fly High Hub"], size: 110, at: 0.1 },
  { kind: "tag", x: 126, y: 530, text: "fly-high-hub.pages.dev/peak/tierlist", white: true, at: 1.6 },
  { kind: "chip", x: 126, y: 650, head: "Note", text: "Measured in the current meta · can change", color: "r", at: 3.0, anim: "up" },
  { kind: "logo", x: 1300, y: 260, at: 0.4, rot: 4 }] });
process.stdout.write(JSON.stringify({ id: `peak-tier-${T.ver}`, title: "Peak meta tier list", poster: 40, scenes, meta: { ver: T.ver } }, null, 1));
