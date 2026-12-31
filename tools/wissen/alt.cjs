/* Gilt eine genannte Simulator-Fassung in einem Wissens-Eintrag für Club Contest oder Peak? Seit 4.63.336 haben beide nicht mehr dieselben Regeln (hub/genau.js: RULES und RULES_PK).
   Einträge, deren Art mit „peak“ beginnt, sind Peak. Sonst entscheidet, was im Titel und im Text davor zuletzt genannt ist, ohne beides Club Contest. */
"use strict";
module.exports = (c, i) => { if (/^peak/.test(c.kind)) return "peak"; const l = `${c.title || ""}\n${String(c.text || "").slice(0, i)}`.match(/Peak|Club Contest|\bCC\b/g); return l && l[l.length - 1] === "Peak" ? "peak" : "cc"; };
