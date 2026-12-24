// Auswechsel-Wissen für die Suche von Web-Chat und Discord-Bot (14.12.2026, Discord-Frage: "what skill/resonance effects remain after a player
// has been subbed off?"). Liest die Wiki-Seite #wiki/substitutions (wiki/lib/subs.js, englische Fassung) und baut daraus einen Eintrag
// (kind "mechanic-subs"). Seit 23.12.2026 Teil von tools/wissen/build.cjs, vorher ein eigenes Skript (tools/sub-wissen.cjs) von Hand.
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");
module.exports = (ROOT) => {
const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, "wiki", "lib", "subs.js"), "utf8"), ctx);
vm.runInNewContext(fs.readFileSync(path.join(ROOT, "wiki", "lib", "hfh-data.js"), "utf8"), ctx);
const S = ctx.window.HFH_SUBS, t = S.en;
const chars = Object.fromEntries((ctx.window.HFH_RAW.characters || []).map((c) => [c.id, c.name]));
const nice = (n) => String(n || "").replace(/\b([A-Z])([A-Z']+)\b/g, (m, a, b) => a + b.toLowerCase());
const SRC = (k) => (t.src[k] || t.src.open)[0];
const L = [];
L.push(`${t.h} Reference page: https://fly-high-hub.pages.dev/wiki/substitutions/ (in the hub: #wiki/substitutions). ${t.intro}`);
L.push(`\n${t.tldrH}:`); t.tldr.forEach((x) => L.push(`- ${x[0]} [source: ${SRC(x[1])}]`));
L.push(`\n${t.readH}:`); t.read.forEach((x) => L.push(`- ${x[0]} -> ${x[1]}`));
L.push(`\n${t.exH} (card, part, what happens after he is subbed off, source):`);
S.rows.forEach((r, i) => L.push(`- ${nice(chars[r.id]) || r.id} ${r.part}: ${t.ex[i]} [source: ${SRC(r.src)}]`));
t.secs.forEach((s) => { L.push(`\n${s.h}:`); s.items.forEach((x) => L.push(`- ${x[0]} [source: ${SRC(x[1])}]`)); });
L.push(`\n${t.openH}:`); t.open.forEach((x) => L.push(`- ${x}`));
L.push(`\nSources: ${Object.entries(t.src).map(([k, v]) => `${v[0]} = ${v[1]}`).join(" ")} As of ${S.v}.`);
const chunk = {
  kind: "mechanic-subs", max: 9000,
  title: "Substitutions: which skill, resonance, bond and memory effects stay after a player is subbed off",
  keys: "substitution substitutions subbed off subbed out sub out sub off sub in subbed in leaves the court leave court enters the court bench on the bench what stays remain remains keep keeps working still work after sub buffs debuffs resonance skill bond memory memories while on the court until he leaves libero swap auswechseln auswechslung auswechslungen einwechslung einwechseln wechsel wechseln ausgewechselt eingewechselt verlässt das feld bank",
  text: L.join("\n"),
};
return { chunks: [chunk] };
};
