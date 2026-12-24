// Adressen der festen Seiten. Einmal vergeben, bleiben sie für immer (slugs.json), auch wenn ein Name später anders übersetzt wird:
// Der Schlüssel ist die Nummer aus dem Spiel, bei Schulen der Name und bei Bannern der erste Termin (jp119 = Banner 119 in Japan).
"use strict";
const { slug } = require("./daten.cjs");
const DIR = { player: "players", memory: "memories", bond: "bonds", school: "schools", banner: "banners" };
const schluessel = (o) => {
  if (o.kind === "school") return o.name;
  if (o.kind !== "banner") return String(o.id);
  const r = ["jp", "gl"].flatMap((reg) => o.runs[reg].map((x) => [reg, x])).sort((a, b) => (a[1].s < b[1].s ? -1 : a[1].s > b[1].s ? 1 : 0))[0];
  return r[0] + r[1].id;
};
// Gleicher Name bei Bonds: erst die Fassungen der Karten anhängen (the-freak-quick-jazz), sonst die Nachnamen (sakura-hinata-kozume), zur Not die Nummer
const teile = (X, b) => { const ps = b.chars.map((id) => X.P.get(id)); return { v: slug([...new Set(ps.map((p) => p.variant).filter(Boolean))].join(" ")), n: slug(ps.map((p) => p.short.split(" ").pop()).join(" ")) }; };
module.exports = (X, alt) => {
  const ITEMS = { player: X.players, memory: X.memories, bond: X.bonds, school: X.schools, banner: X.banners }, slugs = JSON.parse(JSON.stringify(alt));
  for (const [k, items] of Object.entries(ITEMS)) {
    const used = new Set(Object.values((slugs[k] = slugs[k] || {})));
    for (const x of items) {
      const key = schluessel(x); if (slugs[k][key]) continue;
      const base = slug(x.name) || `${k}-${slug(key)}`, twins = items.filter((y) => slug(y.name) === base), cand = [];
      if (twins.length > 1 && k === "bond") { const { v, n } = teile(X, x); if (twins.filter((y) => teile(X, y).v === v).length === 1 && v !== base) cand.push(v ? `${base}-${v}` : base); cand.push(`${base}-${n}`); } else cand.push(base);
      const s = [...cand, `${base}-${slug(key)}`].find((c) => !used.has(c));
      used.add(s); slugs[k][key] = s;
    }
  }
  // o = ein Eintrag aus daten.cjs oder { kind, id }, bei Schulen und Bannern steht in id der Name (auch in anderer Schreibung)
  const find = (o) => (ITEMS[o.kind].includes(o) ? o : ITEMS[o.kind].find((x) => x.id === o.id) || (/school|banner/.test(o.kind) && ITEMS[o.kind].find((x) => x.id === slug(o.id))));
  const url = (o) => { const x = o && find(o); if (!x) throw new Error(`keine Seite für ${o ? `${o.kind} ${o.id}` : "eine Karte, die nicht in den Spieldaten steht"}`); return `/${DIR[o.kind]}/${slugs[o.kind][schluessel(x)]}/`; };
  return { ITEMS, slugs, url };
};
Object.assign(module.exports, { DIR, schluessel });
