// Auswechsel-Wissen für den Web-Chat und den Discord-Bot (14.12.2026, Discord-Frage: "what skill/resonance effects remain after a
// player has been subbed off?"). Liest die Wiki-Seite #wiki/substitutions (wiki/lib/subs.js, englische Fassung) und baut daraus
// einen Eintrag für search_wiki (kind "mechanic-subs").
// Aufruf: node tools/sub-wissen.cjs   -> schreibt chat-api/subwissen.json und tauscht den Eintrag in chat-api/daten.js
// Für den Discord-Bot: chat-api/subwissen.json nach wissen-hub/ kopieren (src/hub.js lädt es wie extra.json).
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const ROOT = path.join(__dirname, "..");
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
  keys: "substitution substitutions subbed off subbed out sub out sub off sub in subbed in leaves the court leave court enters the court bench on the bench what stays remain remains keep keeps working still work after sub buffs debuffs resonance skill bond memory memories while on the court until he leaves libero swap auswechseln auswechslung einwechslung bank",
  text: L.join("\n"),
};
fs.writeFileSync(path.join(ROOT, "chat-api", "subwissen.json"), JSON.stringify({ made: new Date().toISOString().slice(0, 10), chunks: [chunk] }, null, 1));
const dfile = path.join(ROOT, "chat-api", "daten.js");
const src = fs.readFileSync(dfile, "utf8");
const m = src.match(/^([\s\S]*?export default JSON\.parse\()("[\s\S]*")(\);\s*)$/);
if (!m) { console.error("daten.js: Format nicht erkannt"); process.exit(1); }
const H = JSON.parse(JSON.parse(m[2]));
H.chunks = H.chunks.filter((c) => c.kind !== "mechanic-subs").concat([chunk]);
const json = JSON.stringify(H);
if (/\bE[m]re\b/.test(json)) { console.error("Abbruch: echter Name in den Daten gefunden."); process.exit(1); }
fs.writeFileSync(dfile, m[1] + JSON.stringify(json) + m[3]);
console.log(`subwissen.json: ${chunk.text.length} Zeichen`);
