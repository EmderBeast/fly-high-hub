// Was im Spiel anders ist als im Skilltext: die Hinweise aus tools/herkunft/build.py (wiki/lib/herkunft.js), englisch und ohne den Satz
// zum Simulator. Bis 23.12.2026 kannte das Wissen nur den Skilltext, und der Bot nannte falsche Zahlen (Lev Haiba (Term-End): +500 statt
// +1000 Grundwerte). Jeder Eintrag, der einen Skilltext nennt, hängt den Hinweis direkt dahinter.
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
module.exports = (HUB) => {
  const w = {}; w.window = w; vm.runInNewContext(fs.readFileSync(path.join(HUB, "wiki", "lib", "herkunft.js"), "utf8"), w);
  const S = w.HFH_SRC;
  // S.open = noch nicht bestätigt (Spielerbeobachtung oder nur in der Tabelle gefunden): das darf den Skilltext nicht schlagen
  // Überschrift nach der Herkunft der Aussage (S.basis): „In the game“ nur mit Mitschnitt oder Spielern, sonst klar: nur Spieldaten
  const head = (n) => (S.open.includes(n) ? "Not confirmed" : ["data", "partly"].includes((S.basis || {})[n]) ? "Game data, not match-tested (this beats the text)" : "In the game (this beats the text)");
  const note = (rec) => (rec && rec[5] && !S.auto.includes(rec[5]) ? ` → ${head(rec[5])}: ${S.en[rec[5]].split(" Simulator ")[0]}` : "");
  // all = alle Hinweise zu Karten, für die Listen (listen.cjs)
  const all = () => Object.entries(S.c).flatMap(([id, p]) => Object.entries(p).filter(([, r]) => r[5] && !S.auto.includes(r[5])).map(([part, r]) => ({ id: +id, part, open: S.open.includes(r[5]), text: S.en[r[5]].split(" Simulator ")[0] })));
  return { player: (id, part) => note((S.c[id] || {})[part]), memory: (id) => note(S.m[id]), bond: (id) => note(S.b[id]), all };
};
