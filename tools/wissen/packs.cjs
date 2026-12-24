// "Welcher Pass oder Pack lohnt sich?" für Bot und Web-Chat (23.12.2026): dieselben Packs und derselbe Wert wie im Pull-Planer
// (wiki/lib/packs.js, Kasten "Echtgeld: Packs und Pässe" beim Diamanten-Rechner). Vorher fanden beide dazu nichts.
"use strict";
const path = require("path");
module.exports = (ROOT) => {
  const { factor, value, priceOf, DATA } = require(path.join(ROOT, "wiki", "lib", "packs.js"));
  const GROUP = { pass: "Passes", wsp: "SP tickets, every week", wur: "UR tickets, every week", wmem: "Memory tickets, every week", two: "New in the shop every 14 days",
    banner: "With every SP banner", urw: "With every UR rerun week", event: "Holiday packs", day: "Every day", once: "One time", gems: "Star Gems (direct top-up)" };
  const IT = [["sp", "SP tickets"], ["ur", "UR tickets"], ["ch", "tickets of your choice (SP or UR)"], ["mem", "memory tickets"], ["ssrm", "SSR memory of your choice at level 25 (not counted in the value)"], ["dia", "diamonds"], ["gem", "Star Gems"], ["milk", "Healthy Coffee Milk"]];
  const x = (p) => { const f = factor(p); return f === null ? "" : ` = ${f.toFixed(1)}x`; };
  const line = (p) => `${p.n} ${p.usd} $${p.lim > 1 ? ` (up to ${p.lim} times)` : ""}: ${[...IT.filter(([k]) => p[k]).map(([k, n]) => `${p.c ? "≈ " : ""}${p[k]} ${p[k] === 1 ? n.replace("tickets", "ticket") : n}`), ...(p.daily ? [`${p.daily} diamonds a day for ${p.days} days`] : [])].join(" + ")}${p.from ? `, ${p.from} to ${p.to}` : ""}${x(p)}`;
  const all = DATA.packs.filter((p) => !(p.to && p.to < DATA.stand)), by = (g) => all.filter((p) => p.g === g).sort((p, q) => (factor(q) || 0) - (factor(p) || 0));
  const top = all.filter((p) => p.g !== "event" && factor(p)).sort((p, q) => factor(q) - factor(p)).slice(0, 5);
  const de = DATA.prices.de[1];
  return { chunks: [{ kind: "packs", title: "Real-money packs and passes: what they cost, what you get, which are worth it", max: 6000,
    keys: "pack packs pass passes monthly pass premium battle pass volleyball pass shop buy money real money price cost worth best value dollar euro star gems top up spend spender echtgeld geld kaufen preis kosten lohnt lohnen lohnenswert monatspass monatskarte sternjuwelen aufladen angebot",
    text: [`Packs and passes for real money on Global (contents from the game files of ${DATA.stand}, US prices; page #wiki/diamond-calculator, box "Real money: packs and passes"). "x" = how many times as much you get per dollar as with a direct top-up of 980 Star Gems for 14.99 $; counted as 1 SP or UR ticket = 150 diamonds, 1 memory ticket = 100, 1 Star Gem = 1 diamond. ≈ = the contents are not in the game files (taken from valkren.app).`,
      `Best value per dollar: ${top.map((p) => `${p.n} (${p.usd} $, ${factor(p).toFixed(1)}x)`).join(", ")}. The Monthly Pass gives ${value(DATA.packs.find((p) => p.id === "month"))} diamonds and Star Gems in 30 days if you log in every day.${by("event").length ? ` Only for a few days: ${by("event").map((p) => `${p.n} (${p.usd} $, ${p.from} to ${p.to}, ${factor(p).toFixed(1)}x)`).join(", ")}.` : ""}`,
      ...Object.keys(GROUP).map((g) => `- ${GROUP[g]}: ${by(g).map(line).join("; ")}.${g === "pass" ? ' Everything in the Volleyball Pass, also the DX version (14.99 $): search "battle pass".' : ""}`),
      `Prices in other countries differ and are never converted by exchange rate. Germany in the App Store: ${Object.keys(de).map((k) => `${k} $ → ${String(priceOf("de", +k)).replace(".", ",")} €`).join(", ")} (read on ${DATA.pricesAt}); Google Play may differ.`].join("\n") }] };
};
