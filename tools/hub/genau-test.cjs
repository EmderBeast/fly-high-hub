/* Prüft hub/genau.js („Ehrliche Zahlen“, 23.12.2026): node tools/hub/genau-test.cjs
   - ci, diff und rate rechnen richtig, und die Bereiche halten, was sie versprechen (rund 95 von 100, mit ausgewürfelten Matches nachgezählt)
   - ob eine Zahl vor den letzten neuen Regeln gemessen ist, wird an den Fassungen als Zahlen verglichen
   - jeder Satz ist in allen fünf Sprachen da, ohne Platzhalter und ohne „±0,0“ */
"use strict";
const path = require("path"), fs = require("fs");
const G = require(path.join(__dirname, "..", "..", "hub", "genau.js"));
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? "ok  " : "FEHLER ") + t); };
const near = (a, b, e = 1e-9) => Math.abs(a - b) <= e;

const c = G.ci([10, 12, 14, 16]); ok(c.n === 4 && c.mean === 13 && near(c.pm, 1.96 * Math.sqrt(20 / 3 / 4)), "ci: Mittel 13, ± " + c.pm.toFixed(3));
ok(G.ci([5]).pm === Infinity && G.ci([]).n === 0, "ci: ein oder kein Match hat keine Genauigkeit");
const d = G.diff([11, 13, 15], [10, 12, 14]); ok(d.d === 1 && d.pm === 0 && d.sure === 1, "diff: immer genau 1 mehr ist sicher besser");
ok(G.diff([9, 13], [10, 12]).sure === 0, "diff: mal mehr, mal weniger ist zu knapp"); ok(G.diff([1, 2, 3], [1, 2, 3]).sure === 0, "diff: gleich ist nicht „sicher“");
const r0 = G.rate(0, 96), r1 = G.rate(48, 96); ok(r0.p === 0 && r0.pm > 1 && r0.pm < 3 && near(r1.pm, 9.8, 0.2), `rate: 0 von 96 ±${r0.pm.toFixed(1)}, 48 von 96 ±${r1.pm.toFixed(1)} Punkte`);

// zählt nach: liegt der wahre Wert in rund 95 von 100 Fällen im Bereich?
let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, gauss = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(2 * Math.PI * rnd());
let hit = 0, false1 = 0, hitR = 0; const N = 3000;
for (let i = 0; i < N; i++) {
  const x = G.ci(Array.from({ length: 60 }, () => 100 + 18 * gauss())); if (Math.abs(x.mean - 100) <= x.pm) hit++;
  const a = [], b = []; for (let k = 0; k < 60; k++) { const g = 18 * gauss(); a.push(100 + g + 4 * gauss()); b.push(100 + g + 4 * gauss()); } if (G.diff(a, b).sure) false1++;
  let w = 0; for (let k = 0; k < 96; k++) if (rnd() < 0.7) w++; const q = G.rate(w, 96); if (Math.abs(q.p - 70) <= q.pm + 0.6) hitR++;
}
ok(hit / N > 0.93 && hit / N < 0.965, `ci: der wahre Wert liegt in ${(100 * hit / N).toFixed(1)} von 100 Fällen im Bereich`);
ok(false1 / N < 0.065, `diff: zwei gleich gute Teams heißen nur in ${(100 * false1 / N).toFixed(1)} von 100 Fällen „sicher“ verschieden`);
ok(hitR / N > 0.93, `rate: ${(100 * hitR / N).toFixed(1)} von 100`);

// old: Fassungen als Zahlen vergleichen, nicht als Text (4.63.99 ist älter als 4.63.327)
{ const [x, y, z] = G.RULES.split(".").map(Number), v = (a, b, c) => [a, b, c].join(".");
  ok([v(x, y, z - 1), v(x, y, 9), v(x, y - 1, z + 50), v(x - 1, y + 9, z + 9)].every(G.old), `old: Fassungen vor ${G.RULES} sind alt`);
  ok(![G.RULES, v(x, y, z + 1), v(x, y, z + 1000), v(x, y + 1, 0), v(x + 1, 0, 0), "", null, undefined, "4.63"].some(G.old), "old: dieselbe oder eine neuere Fassung ist nicht alt, ohne Fassung gibt es keinen Hinweis");
  const L = [v(x, y, z - 1), G.RULES, v(x, y, 9), v(x, y, z - 1), undefined, v(x, y, z + 1)]; ok(G.olds(L).join() === [v(x, y, 9), v(x, y, z - 1)].join() && G.oldTxt(L, "en").includes(`${v(x, y, 9)} / ${v(x, y, z - 1)},`) && G.html.old(L).includes(" / ") && !G.old([G.RULES, null]) && G.oldTxt([], "de") === "", `old mit einer Liste: nennt nur die alten Fassungen, jede einmal, die älteste zuerst (${G.oldTxt(L, "de")})`); }

// Peak hat seit 4.63.336 eigene Regeln: dieselbe Fassung kann im Club Contest alt sein und in Peak nicht
ok(G.old(G.RULES_PK) === (G.RULES_PK !== G.RULES) && !G.old(G.RULES_PK, "peak") && G.old("4.63.9", "peak") && G.html.old(G.RULES_PK, "peak") === "" && G.oldTxt("4.63.9", "en", "peak").includes("4.63.9,"), `old: Peak fragt nach ${G.RULES_PK}, Club Contest nach ${G.RULES}`);

for (const [k, v] of Object.entries(G.T)) ok(v.length === 5 && v.every(x => x && x.trim()) && new Set(v.map(x => (x.match(/\{\w\}/g) || []).sort().join())).size === 1, `Text „${k}“ in fünf Sprachen mit denselben Platzhaltern`);
globalThis.HFH = {};
for (const l of G.LANGS) {
  HFH.LANG = l; const all = [G.avgTxt({ n: 1200, pct: 0.0123 }), G.avgTxt({ n: 100, pct: 0.0002 }), G.rateTxt({ n: 300, pm: 5.6 }), G.diffTxt({ n: 200, d: 0.02, pct: 0.01 }), G.diffTxt({ n: 200, d: 0.002, pct: 0.01 }), G.diffTxt({ n: 200, d: -3, pm: 1 }), G.html.avg({ n: 100, pct: 0.01 }), G.html.pm({ d: 0.02, pct: 0.01 }), G.html.pm({ d: 0.002, pct: 0.01 }), G.html.pm({ d: -3, pm: 1 })];
  ok(all.every(x => !/[{}]|undefined|NaN|±0[.,]0\b/.test(x)), l + ": " + all.slice(0, 5).join(" | "));
}
console.log(bad ? bad + " Fehler" : "alles ok"); process.exit(bad ? 1 : 0);
