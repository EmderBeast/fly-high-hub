// Rückblick für den Discord-Server "Fly High Hub" (13.12.2026): ältere Inhalte, damit die Kanäle nicht leer wirken.
// Erzeugt discord/backfill.json; der Bot-Ordner postet es einmalig mit tools/backfill.js (älteste zuerst, ohne Doppelposts:
// ein Eintrag wird übersprungen, wenn eine Nachricht mit demselben Embed-Titel schon im Kanal steht).
// Quellen: wiki/lib/matchguess.js (Match Guess Runde 6: Paarungen, Hub-Chance, Ergebnis), wiki/lib/release.js (Banner Global + Japan),
// wiki/lib/events.js (vergangene Events Global), wiki/lib/wiki.js (HUBNEWS). Englisch, nie Emders echten Namen.
const fs = require("fs"), path = require("path"), vm = require("vm");
const HUB = path.resolve(__dirname, "../.."), SITE = "https://fly-high-hub.pages.dev";
const load = (f) => { const c = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(HUB, f), "utf8"), c); return c.window; };
const MG = load("wiki/lib/matchguess.js").HFH_MG, REL = load("wiki/lib/release.js").HFH_REL, EV = load("wiki/lib/events.js").HFH_EVENTS;
const wiki = fs.readFileSync(path.join(HUB, "wiki/lib/wiki.js"), "utf8");
const lit = (name) => { const i = wiki.indexOf(`const ${name} = `) + name.length + 9; let d = 0, j = i, q = null;
  for (; j < wiki.length; j++) { const c = wiki[j]; if (q) { if (c === "\\") j++; else if (c === q) q = null; continue; } if (c === '"' || c === "'" || c === "`") q = c; else if (c === "[") d++; else if (c === "]" && !--d) break; }
  return vm.runInNewContext("(" + wiki.slice(i, j + 1) + ")"); };
const HUBNEWS = lit("HUBNEWS");
const today = new Date().toISOString().slice(0, 10);
const LB = "📜 Look back";
const day = (s) => new Date(s.slice(0, 10) + "T12:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const mon = (s) => new Date(s.slice(0, 7) + "-15T12:00Z").toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
const tc = (s) => s.toLowerCase().replace(/(^|[\s\-'(])([a-z])/g, (m, a, b) => a + b.toUpperCase());
const CH = {}; REL.chars.forEach((c) => { CH[c.id] = c; });
const nm = (id) => { const c = CH[id]; if (!c) return "#" + id; const n = c.n.en || c.n.ja; return n.replace(/^([A-Z' ]+)/, (m) => tc(m)); };
const out = {};
const add = (ch, item) => (out[ch] ||= []).push(item);

// ---------- Match Guess: jedes Tagesergebnis ----------
const SCH = { 1: "Karasuno", 2: "Aoba Johsai", 3: "Nekoma", 4: "Date Kogyo", 5: "Shiratorizawa", 6: "Fukurodani", 7: "Johzenji", 8: "Inarizaki" };
const days = Object.entries(MG.days || {}).filter(([d, x]) => x.res && d < today).sort((a, b) => (a[0] < b[0] ? -1 : 1));
if (days.length) add("match-guess", { key: "mg-r6-intro", embeds: [{ title: `${LB} · Match Guess round 6 (Global)`, color: 0x8b5cf6, url: `${SITE}/wiki/events/`,
  description: `Round 6 runs from ${day(Object.keys(MG.days).sort()[0])} on Global. Every day two school teams play; you guess the winner.\nBelow: each day's pairing, the win chance the Hub calculated (Peak simulator, 3000 matches with the day's mood and buffs) and the real result.\n\nLive odds and all pairings: ${SITE}/wiki/events/`,
  footer: { text: "Fly High Hub · look back" } }] });
let hit = 0;
for (const [d, x] of days) {
  const [a, b] = MG.pairs[x.pair - 1], wa = x.res[0] > x.res[1], fav = x.p >= 50 ? a : b, right = (x.p >= 50) === wa;
  if (right) hit++;
  add("match-guess", { key: "mg-" + d, embeds: [{ title: `${LB} · Match Guess ${day(d)}: ${SCH[a]} vs ${SCH[b]}`, color: right ? 0x22c55e : 0xef4444,
    description: `**Result:** ${SCH[a]} **${x.res[0]} : ${x.res[1]}** ${SCH[b]} → **${wa ? SCH[a] : SCH[b]}** won.\n**Hub chance:** ${SCH[a]} ${x.p} % · ${SCH[b]} ${100 - x.p} % (favourite: ${SCH[fav]})\n${right ? "✅ The favourite won." : "❌ Upset: the underdog won."}` +
      (x.a && x.b ? `\nLineup specialty: ${SCH[a]} ${x.a.spec} · ${SCH[b]} ${x.b.spec}` : ""),
    footer: { text: "Fly High Hub · look back" } }] });
}
if (days.length) add("match-guess", { key: "mg-r6-sum-" + days[days.length - 1][0], embeds: [{ title: `${LB} · Match Guess round 6 so far`, color: 0x8b5cf6,
  description: `The Hub's favourite won **${hit} of ${days.length}** days so far. New results are added on the Events page: ${SITE}/wiki/events/`, footer: { text: "Fly High Hub · look back" } }] });

// ---------- Banner je Monat (Global -> #banners, Japan -> #japan-server) ----------
function bannerMonths(reg, ch, flag) {
  const tz = reg === "jp" ? "+09:00" : "Z", past = REL[reg].filter((b) => new Date(b.s + tz) <= new Date() && (reg === "jp" || b.s >= "2025-07-01")).sort((x, y) => (x.s < y.s ? -1 : 1));
  const by = {}; past.forEach((b) => { (by[b.s.slice(0, 7)] ||= []).push(b); });
  for (const [m, list] of Object.entries(by)) {
    add(ch, { key: `ban-${reg}-${m}`, embeds: [{ title: `${LB} · ${flag} banners ${mon(m)}`, color: reg === "jp" ? 0xef4444 : 0x3b82f6, url: `${SITE}/wiki/banners/`,
      description: list.map((b) => `**${day(b.s)} – ${day(b.e || b.s)}** · ${b.kind.replace("-Auswahl", " Select").replace("-Wunsch", " Wish")} · ${b.name.en || b.name.ja || ""}\n› ${b.c.map(nm).join(", ") || "–"}`).join("\n\n").slice(0, 4000),
      footer: { text: "Fly High Hub · look back · release plan" } }] });
  }
}
bannerMonths("gl", "banners", "🌍 Global");
bannerMonths("jp", "japan-server", "🇯🇵 Japan");

// ---------- Vergangene Events Global je Monat -> #announcements? nein: #general bleibt für Menschen; Events zu #banners ----------
const evs = (EV.gl || []).filter((e) => e.k !== "banner" && e.k !== "common" && new Date(e.e + "Z") < new Date() && e.s >= "2025-07-01").sort((a, b) => (a.s < b.s ? -1 : 1));
const evBy = {}; evs.forEach((e) => { (evBy[e.s.slice(0, 7)] ||= []).push(e); });
for (const [m, list] of Object.entries(evBy)) add("banners", { key: `ev-gl-${m}`, sortKey: m + "-32", embeds: [{ title: `${LB} · 🌍 Global events ${mon(m)}`, color: 0x14b8a6, url: `${SITE}/wiki/events/`,
  description: list.map((e) => `**${day(e.s)} – ${day(e.e)}** · ${(e.n && (e.n.en || e.n.de)) || e.k}`).join("\n").slice(0, 4000), footer: { text: "Fly High Hub · look back · game tables" } }] });
// Banner und Events eines Monats nebeneinander (Banner zuerst)
if (out.banners) out.banners.sort((a, b) => (a.sortKey || a.key.slice(7) + "-00") < (b.sortKey || b.key.slice(7) + "-00") ? -1 : 1);

// ---------- Hub-News: alle, älteste zuerst ----------
HUBNEWS.slice().reverse().forEach(([d, de, en], i) => add("hub-updates", { key: `news-${d}-${i}`, embeds: [{ title: `${LB} · New on the Hub (${day(d)})`, color: 0x22c55e,
  description: `• ${en || de}\n\n🔗 ${SITE}`, footer: { text: "Fly High Hub · look back" } }], match: en || de }));

fs.writeFileSync(path.join(HUB, "discord/backfill.json"), JSON.stringify(require("./ref.cjs").tag({ made: today, channels: out }, "discord"), null, 1));
console.log(Object.entries(out).map(([k, v]) => `${k}: ${v.length}`).join(" · "));
