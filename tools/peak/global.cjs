// Welche Teams der Peak-Meta zählen für Global? (23.12.2026) Schreibt `global` in peak/peak-meta-cal.js neu.
// Regel: Ein Team zählt für Global, wenn alle, die SPIELEN, in Global sind: Start, Einwechslungen, Libero. Wer nur auf der Bank sitzt und nie reinkommt,
// darf es nicht verhindern; er fliegt dann von der Bank. Auch den Coach muss es in Global geben (HFH.GL_MISSING_COACH, 24.12.2026). Vorher verlangte tools/peak/mkmetacal10.js auch die ganze Bank in Global: Fünf Teams mit Yamaguchi
// (Halloween) auf der Bank fehlten in der Global-Liste, darunter das beste (90,9 ± 2,7 % gegen die Global-Abwehrteams, die bisherige Nr. 1 67 %).
// Wer in Global ist, sagt HFH.isGlobal aus peak/index.html (HFH.GLOBAL_LAST, HFH.GL_MISSING). Geprüft werden auch die Teams in peak/peak-meta-time.js, die heute noch zählen (ohne hist). Deshalb nach jedem neuen Global-Stand noch einmal laufen lassen, danach
// tools/me/build.cjs und tools/wissen/build.cjs. Rührt die Siegquoten (M.res) nicht an.
// Aufruf: node tools/peak/global.cjs          schreibt
//         node tools/peak/global.cjs --check  Fehler (Code 1), wenn ein Team falsch einsortiert ist
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const { jsonAfter } = require("../me/lib.cjs");
const PEAK = path.join(__dirname, "../../peak"), FILES = ["peak-meta-cal.js", "peak-meta-time.js"], CHECK = process.argv.includes("--check");
const page = require("../peak-seite.cjs")(PEAK);
const line = (start) => { const i = page.indexOf("\n" + start); if (i < 0) throw new Error("peak/index.html: " + start + " fehlt"); return page.slice(i + 1, page.indexOf("\n", i + 1)); };
const ctx = vm.createContext({ HFH: {} });
vm.runInContext([line("HFH.SP_ORDER = "), line("HFH.GLOBAL_LAST = "), line("HFH.GL_MISSING = "), line("HFH.GL_MISSING_COACH = "), line("HFH.isGlobal = ")].join("\n"), ctx);
const isG = (id) => ctx.HFH.isGlobal(+id);
const zaehlt = (c) => [...Object.values(c.team.slots).map((p) => p.id), c.li, ...(c.team.subs || []).map((x) => x.in)].filter(Boolean).every(isG) && !ctx.HFH.GL_MISSING_COACH[c.team.coach && c.team.coach.id];
const say = (c, side, g) => console.log(`${c.src} (${side === "atk" ? "Angriff" : "Abwehr"}: ${(c.names || []).join(", ")}): ${g ? "zählt für Global" : "nur JP"}`);
let changed = 0, n = 0, other = 0;
const out = FILES.map((f) => { const vorher = changed, von = n, text = fs.readFileSync(path.join(PEAK, f), "utf8").split("\n").map((l) => {
  const m = l.match(/^(\s*M\.(atk|def)\.push\(\.\.\.)(\[.*\])(\);(?:\s*\/\/.*)?)$/); if (!m) return l;
  const list = JSON.parse(m[3]); if (JSON.stringify(list) !== m[3]) throw new Error("Zeile nicht unverändert lesbar: " + l.slice(0, 80));
  for (const c of list) {
    n++; if (c.hist || !c.team || !c.team.slots) continue;
    const g = zaehlt(c), bank = (c.team.bench || []).filter((p) => p && !isG(p.id));
    if (g === !!c.global && !(g && bank.length)) continue;
    say(c, m[2], g); c.global = g; if (g) c.team.bench = c.team.bench.filter((p) => !p || isG(p.id)); changed++;
  }
  return m[1] + JSON.stringify(list) + m[4];
}).join("\n");
if (n - von !== (text.match(/"src":/g) || []).length) throw new Error("nicht alle Teams in " + f + " gefunden");
return { f, text, n: changed - vorher }; });
// ältere Teams stehen im Grundstand peak/peak-meta-base.js: nur melden
const M = jsonAfter(page, "window.PEAK_META = ");
for (const side of ["atk", "def"]) for (const c of M[side]) { if (c.hist || !c.team || !c.team.slots) continue; const g = zaehlt(c); if (g === !!c.global) continue; say(c, side, g); console.log("  steht in peak/peak-meta-base.js (window.PEAK_META), dort von Hand ändern"); other++; }
if (CHECK) { console.log(changed + other ? `${changed + other} Teams falsch einsortiert: node tools/peak/global.cjs` : "alle Teams richtig einsortiert"); process.exit(changed + other ? 1 : 0); }
for (const o of out) if (o.n) fs.writeFileSync(path.join(PEAK, o.f), o.text);
console.log(`${changed} von ${n} Teams geändert${changed ? ": " + out.filter((o) => o.n).map((o) => `${o.n} in ${o.f}`).join(", ") : ""}`); process.exit(other ? 1 : 0);
