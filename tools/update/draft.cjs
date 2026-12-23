// Entwurf für die "Was ist neu"-Notiz eines Spiel-Updates (22.12.2026).
//   node tools/update/draft.cjs 2026-12-23
// Liest wiki/lib/release.js (neue Karten, Banner) und wiki/lib/events.js (Events), beide nach dem Holen der neuen Spieltabellen
// neu erzeugt, und schreibt einen Entwurf nach stdout. Danach von Hand prüfen, ergänzen und in discord/update.json unter
// "posts" eintragen. Der Bot (src/updatepost.js) postet neue Einträge in #announcements und zeigt den neuesten bei /whatsnew.
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const HUB = path.resolve(__dirname, "../.."), SITE = "https://fly-high-hub.pages.dev";
const date = process.argv[2];
if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "")) { console.error("Aufruf: node tools/update/draft.cjs JJJJ-MM-TT"); process.exit(1); }
const load = (f) => { const c = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(HUB, f), "utf8"), c); return c.window; };
const REL = load("wiki/lib/release.js").HFH_REL, EV = load("wiki/lib/events.js").HFH_EVENTS;
const RAW = load("wiki/lib/hfh-data.js").HFH_RAW, CH = {};
for (const c of Object.values(RAW.characters)) CH[c.id] = c;

const tc = (s) => s.replace(/^[^(]+/, (n) => n.toLowerCase().replace(/(^|[\s\-'])([a-z])/g, (m, a, b) => a + b.toUpperCase()));
const relName = {}; for (const c of REL.chars) relName[c.id] = c.n.en || c.n.ja;
const name = (id) => tc((CH[id] && CH[id].name) || relName[id] || "#" + id);
const unix = (s) => Math.floor(Date.parse(s + (s.length <= 10 ? "T06:00" : "") + "Z") / 1000);

const fields = [];
const add = (title, lines) => {
  if (!lines.length) return;
  // Discord erlaubt 1024 Zeichen je Feld: Was nicht mehr passt, wird gezählt statt still weggelassen
  let v = "", n = 0;
  for (const l of lines) { if ((v + "\n" + l).length > 960) break; v += (v ? "\n" : "") + l; n++; }
  if (n < lines.length) v += `\n… and ${lines.length - n} more on the hub`;
  fields.push({ name: title, value: v });
};
const fresh = REL.chars.filter((c) => c.gl === date);
add("🆕 New characters", fresh.map((c) => {
  const x = CH[c.id];
  return `**[${c.r} ${name(c.id)}](${SITE}/#wiki/player-${c.id})**` + (x ? ` · ${x.pos} · ${x.specialty.join(" / ")}` : "");
}));
add("🎰 New banners", REL.gl.filter((b) => b.s.slice(0, 10) === date).map((b) =>
  `• **${b.name.en || b.name.ja}**: ${b.c.length > 4 ? `${b.c.length} characters to choose from` : b.c.map(name).join(", ")}, until <t:${unix(b.e)}:d>`));
const kind = { luck: "Lucky Gacha", bp: "Themed Season", chain: "Chain Pack", streak: "Match Streak" };
const evs = EV.gl.filter((e) => e.s.slice(0, 10) === date && e.e.slice(0, 4) < "2040" && e.k !== "guess" && e.k !== "banner");
add("🎪 New events", evs.map((e) => {
  const raw = e.n.en || e.k, n = /\b[A-Z]{3,}\b/.test(raw) ? tc(raw) : raw;
  if (e.k === "mem") return `• New SP memory **${n}**`;   // steht mit einem Zeitpunkt in den Spieldaten, nicht mit einem Ende
  return `• ${n}${kind[e.k] && !n.includes(kind[e.k]) ? ` (${kind[e.k]})` : ""}, until <t:${unix(e.e)}:d>`;
}));

const day = new Date(date + "T12:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
const post = {
  key: "update-" + date, date, ping: true,
  embeds: [{
    title: `🏐 Game update · ${day}`, url: `${SITE}/#wiki/events`, color: 0xf59e0b,
    description: "Here is what is new in Global today.",
    fields: fields.concat([{ name: "🔗 More", value: `[Events](${SITE}/#wiki/events) · [Banners](${SITE}/#wiki/banners) · [Diamond calculator](${SITE}/#wiki/diamond-calculator)` }]),
  }],
};
console.log(JSON.stringify(post, null, 1));
