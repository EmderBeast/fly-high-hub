/* Kartendaten des Wikis (wiki/lib/hfh-data.js, daraus lesen auch Bot, Web-Chat und Suche) gegen die Daten des Simulators (sim/core/data/hfh_data.json).
   Das Wiki zeigt die Zahlen, wie sie im Spiel stehen (Global); der Simulator rechnet mit dem, was wirklich passiert. Verschieden darf eine Zahl darum nur sein, wenn
   - der Schalter Global / Japan sie umstellt (window.HFH_JPCHG in wiki/lib/wiki.js) oder
   - unter dem Skill ein Hinweis steht, was im Spiel wirklich gilt (tools/herkunft/build.py) oder
   - sie hier als bekannter Fehler im Simulator steht (KERN_FALSCH, mit Datum).
     node tools/sim/wiki-daten-test.cjs   Ende-Code 1, wenn etwas ohne Grund abweicht (23.12.2026) */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const HUB = path.resolve(__dirname, "../.."), rd = (f) => fs.readFileSync(path.join(HUB, f), "utf8");
const KERN_FALSCH = {   // Wiki nach der Spieltabelle berichtigt, der Simulator zieht nach; danach hier streichen
  "characters 5305": "Grundwerte von Suna (Fireworks Festival), gemeldet 23.12.2026",
  "bonds 1259": "Abzug beim Annehmenden 5 bis 25 %, nicht 20 bis 50 %, gemeldet 23.12.2026",
  "bonds 1070": "dritte Karte ist Ennoshita (Practice), gemeldet 23.12.2026",
};

const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
for (const f of ["wiki/lib/hfh-data.js", "wiki/lib/herkunft.js", "wiki/lib/wiki.js"]) vm.runInContext(rd(f), ctx);   // wiki.js setzt HFH_JPCHG und hört ohne Seite von selbst auf
const wiki = ctx.HFH_RAW, SRC = ctx.HFH_SRC, JP = ctx.HFH_JPCHG, kern = JSON.parse(rd("sim/core/data/hfh_data.json"));
const diff = (a, b, at) => {
  if (JSON.stringify(a) === JSON.stringify(b)) return [];
  if (a && b && typeof a === "object" && typeof b === "object") return [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap((k) => diff(a[k], b[k], at ? `${at}.${k}` : k));
  return [[at, a, b]];
};
const JPKEY = { characters: "chars", memories: "mems", bonds: "bonds" };
// Abklingzeiten: Im Datenblatt des Simulators fehlen viele, der Rechenkern kennt sie trotzdem. Darum zählt, womit er wirklich rechnet:
// jede Karte einmal mit Skills auf Stufe 1 (keine Resonanz) ins Global-Bestteam stellen und die Abklingzeiten ihrer Skills ablesen (manche Skills haben mehrere Schläge).
const cooldowns = (() => {
  const h = rd("cc/index.html"), c = { console, navigator: {} }; c.window = c.self = c.globalThis = c; vm.createContext(c); c.HFH = {};
  vm.runInContext(h.slice(h.indexOf("// ---- engine.js"), h.indexOf("// ---- art.js")), c, { filename: "cc-core.js" });
  const H = c.HFH, D = H.loadData(JSON.parse(h.match(/<script type="application\/json" id="hfh-data">([\s\S]*?)<\/script>/)[1].replace(/<\\\//g, "</")));
  const team = h.match(/^const BEST_B_G_P = (\{.*\});\s*$/m)[1], out = {};
  for (const { id } of wiki.characters) {
    const t = JSON.parse(team), q = Object.values(t.slots)[0]; Object.assign(q, { id, skill: { S1: 1, S2: 1, S3: 1, S4: 1 } });
    const p = new H.Sim(D, t, Object.assign(H.defaultCC(), { region: "gl" }), 1, {}).players.find((x) => x.id === id);
    out[id] = {}; for (const k of p ? p.skills : []) (out[id][k.slot] = out[id][k.slot] || new Set()).add(k.baseCd);
  }
  return out;
})();
let bad = 0; const jp = [], noted = [], known = new Set();
for (const kind of ["characters", "memories", "bonds"]) {
  const mine = new Map(wiki[kind].map((e) => [e.id, e]));
  for (const k of kern[kind]) {
    const w = mine.get(k.id), id = `${kind} ${k.id}`;
    if (!w) { bad++; console.log(`${id} ${k.name}: fehlt im Wiki`); continue; }
    const params = JP.params[JPKEY[kind]][k.id] || {}, row = JP[JPKEY[kind]][k.id] || {};
    const note = (part) => (kind === "characters" ? (SRC.c[k.id] || {})[part] : (kind === "memories" ? SRC.m : SRC.b)[k.id] || [])[5];
    for (const [at, a, b] of diff(w, k, "")) {
      const part = kind === "characters" ? at.split(".")[1] : "";
      if (at.endsWith(".cd")) continue;   // kommt unten
      if (at.startsWith("specialty") ? row.spec : params[part]) jp.push(id);
      else if (at !== "name" && !at.startsWith("lv80") && note(part)) noted.push(`${id} ${part}`.trim());
      else if (KERN_FALSCH[id]) known.add(id);
      else { bad++; console.log(`${id} ${k.name}, ${at}: Wiki ${JSON.stringify(a)}, Simulator ${JSON.stringify(b)}`); }
    }
  }
}
for (const c of wiki.characters) for (const [slot, sk] of Object.entries(c.skills)) {
  const text = sk.desc.replace(/\{(\d+)\}/g, (m, i) => (sk.params || [])[i] || m), inText = (n) => new RegExp(`cooldown:? ${n} net crossing`, "i").test(text);   // zusätzlicher Schlag mit eigener Abklingzeit
  const off = [...(cooldowns[c.id][slot] || [])].filter((n) => n !== sk.cd && !inText(n)); if (!off.length) continue;
  if (((SRC.c[c.id] || {})[slot] || [])[5]) noted.push(`characters ${c.id} ${slot}`);
  else { bad++; console.log(`characters ${c.id} ${c.name}, ${slot} Abklingzeit: Wiki ${sk.cd}, Simulator ${off.join("/")}`); }
}
const uniq = (l) => [...new Set(l)];
for (const id of Object.keys(KERN_FALSCH)) if (!known.has(id)) console.log(`Hinweis: ${id} stimmt jetzt überein, in KERN_FALSCH streichen (${KERN_FALSCH[id]})`);
console.log(`${bad ? "FAIL" : "ok"}  Wiki gegen Simulator: ohne Grund verschieden ${bad}, Schalter Global/Japan ${uniq(jp).length}, mit Hinweis ${uniq(noted).length}, bekannte Fehler im Simulator ${known.size}`);
process.exitCode = bad ? 1 : 0;
