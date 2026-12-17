// Prüfung Seltenheit/Karten in Videos (Emder 13.12.2026: Hintergrund muss zum Rang der Karte passen).
// node tools/video/check-rar.cjs [video.json ...]  (ohne Argument: alle videos/*.json). Exit 1 bei Abweichungen.
// Prüft je card/court-Token: Karte bekannt + Seltenheit in der Spieltabelle, Bild vorhanden, angezeigter Name passt zur Karte,
// Rang im Untertitel (z. B. "SP · …") = Seltenheit der Karte. Die Farbe selbst setzt engine.html immer aus der Seltenheit (hex_/circle_<Rang>).
const fs = require("fs"), path = require("path");
const HUB = path.resolve(__dirname, "../..");
global.window = global; require(path.join(HUB, "wiki/lib/hfh-data.js"));
const CH = HFH_RAW.characters, byId = (id) => Object.values(CH).find((c) => c.id == id);
const RAR = {}; for (const c of Object.values(CH)) RAR[c.id] = c.rarity;
const NICK = { OJIRO: "ARAN", KOZUME: "KENMA", HAIBA: "LEV" };
const norm = (s) => String(s || "").toUpperCase().replace(/[^A-Z]/g, "");
const names = (c) => { const w = c.name.replace(/ \(.+\)$/, "").split(" "); return [...w, NICK[w[w.length - 1]]].filter(Boolean).map(norm); };
const files = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(path.join(__dirname, "videos")).filter((f) => f.endsWith(".json")).map((f) => path.join(__dirname, "videos", f));
const RANKS = ["UR", "SSR", "SR", "SP", "R", "N"];
let bad = 0; const per = {};
for (const f of files) { const V = JSON.parse(fs.readFileSync(f, "utf8")); const id = V.id || path.basename(f, ".json");
  const err = (m) => { bad++; (per[id] = per[id] || []).push(m); };
  V.scenes.forEach((s, si) => (s.els || []).forEach((e) => {
    const toks = e.kind === "card" ? [{ id: e.id, name: e.name, sub: e.sub, img: "half" }] : e.kind === "court" ? (e.tokens || []).filter((t) => t.id).map((t) => ({ ...t, img: "head" })) : [];
    for (const t of toks) { const c = byId(t.id);
      if (!c || !RAR[t.id]) { err(`Szene ${si}: Karte ${t.id} unbekannt`); continue; }
      if (!fs.existsSync(path.join(HUB, "wiki/img", t.img, t.id + ".webp")) && !(t.img === "half" && fs.existsSync(path.join(HUB, "wiki/img/head", t.id + ".webp")))) err(`Szene ${si}: Bild ${t.img}/${t.id} fehlt`);   // ohne Halbbild nimmt die Engine den Kopf
      if (t.name && norm(t.name) !== norm(c.school) && !names(c).some((n) => norm(t.name).startsWith(n) || n.startsWith(norm(t.name).split(/\s/)[0]))) err(`Szene ${si}: Name "${t.name}" passt nicht zu ${c.name}`);
      const r = t.sub && (String(t.sub).match(/^(UR|SSR|SR|SP|R|N)\b/) || [])[1];
      if (r && r !== RAR[t.id]) err(`Szene ${si}: "${t.sub}" sagt ${r}, Karte ${c.name} ist ${RAR[t.id]}`);
    } })); }
for (const [id, m] of Object.entries(per)) console.log(id + ":\n  " + m.join("\n  "));
console.log(`${files.length} Videos geprüft, ${bad} Abweichungen`); if (bad) process.exitCode = 1;
