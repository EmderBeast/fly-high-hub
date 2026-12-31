// Was die Handy-App zu einem offenen Test erklären und aufstellen muss (31.12.2026, Emders Auftrag "Hilfe für offene Tests"):
// client/tests/guide.json. Wird von build.cjs mitgebaut, passt also immer zur Testliste.
//   cards  Karte -> [Name, Position, Seltenheit]; alle Karten, denn im eigenen Team stehen auch die, die kein Test braucht
//   parts  "1101:S1" -> [Name, Text englisch, Text deutsch, Art, Abklingzeit]; nur Teile, zu denen es einen Test gibt.
//          Art: u = Ultimate, a = aktiv, p = passiv, "" = unbekannt (Resonanzen); Abklingzeit in Netzüberquerungen, 0 = keine
//   bonds  Bond -> [Name, Text englisch, Text deutsch]
//   mems   Memory (Nummer der Testliste) -> [Name, Position, Text englisch, Text deutsch]
//   own    Memory-Nummer im Konto (recalling conf_id) -> Nummer der Testliste
//   when   Test -> was er außer der Karte braucht: {court: [eine dieser Karten aufs Feld], en, de}. Gleiche Bedeutung wie
//          CONDITIONS im HFH Client (hfh_client_testplan.py); nie dieselbe Figur wie die Testkarte (5501 und 1201 sind beide
//          Oikawa, das Spiel lässt jede Figur nur einmal in ein Team)
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.resolve(__dirname, "..", "..");

const WHEN = {
  "c5501:S3:bench": { court: [1203], en: "Needs Attack Tempo on the court. That comes from Hanamaki (S2).", de: "Braucht Attack Tempo auf dem Feld. Das bringt Hanamaki (S2)." },
  "c1101:R2": { en: "Only while your side is behind.", de: "Nur solange deine Seite zurückliegt." },
  "c1231:S2": { en: "Only while your side is behind at the start of a turn.", de: "Nur wenn deine Seite zu Beginn eines Ballwechsels zurückliegt." },
  "c1527:R2": { en: "Only while he stands in the front row. That comes with the rotation.", de: "Nur solange er in der vorderen Reihe steht. Das kommt mit der Rotation." },
  "c1603:S1": { en: "Only when he serves. That comes with the rotation.", de: "Nur wenn er aufschlägt. Das kommt mit der Rotation." },
  "c2707:S1": { en: "Only when he serves. That comes with the rotation.", de: "Nur wenn er aufschlägt. Das kommt mit der Rotation." },
};

const german = () => { const c = { window: {}, HFH_EVENTS: {} }; vm.runInNewContext(fs.readFileSync(path.join(ROOT, "wiki/lib/tr-game.js"), "utf8"), c); return c.window.HFH_GTR; };
/** {0} … durch die Werte ersetzt, ohne die Stufe am Anfang: "[Lv.{0}]: X serves with {1}% …" -> "X serves with 120/135/150% …" */
function words(text, params) {
  return String(text || "").replace(/^\s*\[LV\.?\s*\{\d+\}\]\s*:?\s*/i, "").replace(/\{(\d+)\}/g, (m, i) => (params && params[i] !== undefined ? params[i] : m))
    .replace(/\\n|\r?\n/g, " ").replace(/\s+/g, " ").trim();
}

const kind = (tags) => (tags.includes("Ultimate") ? "u" : tags.includes("Active") ? "a" : tags.includes("Passive") ? "p" : "");

function guide(D, items, nice) {
  const T = german(), { MEMORY } = require("../../client/tests/scan.cjs");
  const both = (x) => [words(x.desc, x.params), words((T[x.desc] || {}).de, x.params)];
  const out = { v: 1, cards: {}, parts: {}, bonds: {}, mems: {}, own: MEMORY, when: {} };
  for (const c of D.characters) out.cards[c.id] = [nice(c.name), c.pos, c.rarity];
  const ch = new Map(D.characters.map((c) => [c.id, c])), bonds = new Map(D.bonds.map((b) => [b.id, b])), mems = new Map(D.memories.map((m) => [m.id, m]));
  for (const it of items) {
    const [head] = it.k.split(":");
    if (it.t === "b" || head[0] === "b") { const b = bonds.get(+head.slice(1)); if (b) out.bonds[b.id] = [nice(b.name).replace(/"/g, ""), ...both(b)]; }
    else if (it.t === "m") { const m = mems.get(+head.slice(1)); if (m) out.mems[m.id] = [nice(m.name), m.pos, ...both(m)]; }
    else if (it.p) { const s = ((ch.get(it.c) || {}).skills || {})[it.p]; if (s) out.parts[`${it.c}:${it.p}`] = [s.name ? nice(s.name) : "", ...both(s), kind(s.tags || []), +s.cd || 0]; }
    if (it.mem) { const m = mems.get(it.mem); if (m) out.mems[m.id] = [nice(m.name), m.pos, ...both(m)]; }
    if (WHEN[it.k]) out.when[it.k] = WHEN[it.k];
  }
  return out;
}
module.exports = { guide, words, WHEN };
