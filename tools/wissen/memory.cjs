// Gemessene Memory-Vergleiche für die Suche von Web-Chat und Discord-Bot (08.12.2026, Emder: "der Bot soll alle Memories sagen, die gut sind,
// und wie viel Unterschied sie machen"). Je Charakter und Modus ein Eintrag "CC memory test: <Name>" und "Peak memory test: <Name>" (kind
// "cc-memtest") aus drei Quellen: pot/mem-data.js (derselbe Test wie auf der Seite "Perfekte Potentials", Teil 3, alle Karten), dazu die
// Vergleiche der besten CC-Teams (HFH.MEM_CMP in cc/index.html) und der Peak-Vergleich mit und ohne Debuffs (peak/memcond-data.js).
// Bis 23.12.2026 kamen die Empfehlungen für alle Karten aus cc/guide/rm.js (10.11.2026, Simulator 4.63.99). Sie nannten bei 94 von 163 Karten
// eine andere beste Memory als die Seite, bis zu 11 % Team-Score schlechter.
// Seit 23.12.2026 Teil von tools/wissen/build.cjs, vorher ein eigenes Skript (tools/mem-wissen.cjs), das man von Hand starten musste. Dadurch nannte
// der Bot noch Vergleiche aus sieben Teams, die es nicht mehr gab.
"use strict";
const fs = require("fs");
const path = require("path");
module.exports = (ROOT) => {
const cc = require("../cc-seite.cjs")((p) => fs.readFileSync(path.join(ROOT, p), "utf8"));

// Spieldaten (Namen von Charakteren und Memories)
const a = cc.indexOf('id="hfh-data">') + 'id="hfh-data">'.length;
const D = JSON.parse(cc.slice(a, cc.indexOf("</script>", a)));
const chars = new Map(D.characters.map((c) => [c.id, c]));
const mems = new Map(D.memories.map((m) => [m.id, m]));

// ein JS-Objekt-Literal nach "key = " herausschneiden
function block(key) {
  const i = cc.indexOf(key); if (i < 0) return null;
  let j = cc.indexOf("{", i), d = 0, k = j, q = null;
  for (; k < cc.length; k++) {
    const ch = cc[k];
    if (q) { if (ch === "\\") k++; else if (ch === q) q = null; continue; }
    if (ch === '"' || ch === "'" || ch === "`") q = ch;
    else if (ch === "{") d++;
    else if (ch === "}" && --d === 0) break;
  }
  return cc.slice(j, k + 1);
}
const C = JSON.parse(block("HFH.MEM_CMP = "));
// Versionen der festen Teams: veraltete Messungen zeigt die Seite nicht, also hier auch nicht
const FIXEDV = {};
for (const m of block("const FIXED = ").matchAll(/(b_\w+): \{[^}]*?\bv: (\d+)/g)) FIXEDV[m[1]] = +m[2];

const TAB = { g: "Global", jp: "JP" }, OPP = { r: "Receive", p: "Power", q: "Quick", b: "Block" };
const tabName = (k) => { const [, s, o] = k.split("_"); return `${TAB[s]} team vs ${OPP[o]}`; };
const nice = (n) => n.toLowerCase().replace(/(^|[\s(-])([a-z])/g, (x, p, c) => p + c.toUpperCase()).replace(/\b(Ur|Sp|Ws|Mb|Op|Li|Ssr|Sr)\b/g, (x) => x.toUpperCase());
const charName = (id) => { const c = chars.get(+id); return c ? nice(c.name) : String(id); };
const memName = (id) => {
  const m = mems.get(+id); if (!m) return String(id);
  const j = m.name.indexOf(":"); const who = j < 0 ? "" : nice(m.name.slice(j + 1).trim());
  return `${j < 0 ? m.name : m.name.slice(0, j)}${who ? ": " + who : ""} (${m.rarity})`;
};
const pc = (v) => Math.abs(v) < 0.05 ? "±0 %" : (v > 0 ? "+" : "−") + Math.abs(v).toFixed(1) + " %";
const EQ = 0.3;
const up = (x) => x[0] >= EQ && x[0] > 2 * x[1], down = (x) => x[0] <= -EQ && -x[0] > 2 * x[1];

const per = new Map(); // char id -> lines
for (const [k, tb] of Object.entries(C.tabs)) {
  if (FIXEDV[k] !== tb.v) continue;
  for (const [pid, e] of Object.entries(tb.mem)) {
    const M = e.modes.avgC || e.modes.avg; if (!M) continue;
    const alts = Object.entries(M.alts).map(([id, x]) => ({ id: +id, x })).sort((p, q) => q.x[0] - p.x[0]);
    const better = alts.filter((y) => up(y.x)), equal = alts.filter((y) => !up(y.x) && !down(y.x)), worse = alts.filter((y) => down(y.x));
    const fmt = (y) => `${memName(y.id)} ${pc(y.x[0])} (±${Math.max(0.1, 2 * y.x[1]).toFixed(1)})`;
    let verdict;
    if (better.length) verdict = `Measurably better: ${better.map(fmt).join(", ")}.`;
    else if (!down(M.none)) verdict = "Any memory will do here: even no memory is not measurably worse.";
    else if (equal.length) verdict = `Best, but level with: ${equal.map(fmt).join(", ")} (within the accuracy = equally good).`;
    else verdict = "The best one of his position.";
    const t = [`- ${tabName(k)}: wears ${memName(e.id)}. Without any memory the team score changes ${pc(M.none[0])}; with only its basic stats (effect off) ${pc(M.base[0])}. ${verdict}`];
    if (worse.length) t.push(`  Worse: ${worse.slice(0, 4).map(fmt).join(", ")}.`);
    if (!per.has(+pid)) per.set(+pid, []);
    per.get(+pid).push(t.join("\n"));
  }
}

// Peak: gemessene Vergleiche mit und ohne Debuffs im Team (peak/memcond-data.js aus dem Peak-Thread)
const load = (f, key) => { const win = {}; new Function("window", fs.readFileSync(path.join(ROOT, f), "utf8"))(win); return win[key]; };
const P = load("peak/memcond-data.js", "PEAK_MEMCOND"), perPeak = new Map();
const pp = (x) => `${Math.abs(x[0]) < 0.05 ? "±0" : (x[0] > 0 ? "+" : "−") + Math.abs(x[0]).toFixed(1)} pp (±${Math.max(0.1, 2 * x[1]).toFixed(1)})`;
const sure = (x) => Math.abs(x[0]) > 2 * x[1];
for (const [cid, rows] of Object.entries(P.chars)) {
  const L = [];
  for (const r of rows) {
    const w = r.with, wo = r.without;
    const v = !sure(w) && !sure(wo) ? "within the noise in both cases: equally good"
      : sure(w) && w[0] > 0 && !(sure(wo) && wo[0] > 0) ? "only better when the team gives debuffs (debuffers in the team)"
      : w[0] > 0 && wo[0] > 0 ? "better with and without debuffers" : "worse than his own";
    L.push(`- ${memName(r.mem)} instead of his own ${memName(r.own)}: with the team's debuffs ${pp(w)}, with all debuffs switched off ${pp(wo)} win rate${r.teams ? ` (${r.teams} teams)` : ""}. ${v[0].toUpperCase() + v.slice(1)}.`);
  }
  for (const r of ((P.none || {})[cid] || [])) L.push(`- For comparison, ${memName(r.mem)} against NO memory at all: with the team's debuffs ${pp(r.with)}, without ${pp(r.without)}${r.teams ? ` (${r.teams} teams)` : ""}. The difference between the two is what the debuff condition is worth.`);
  if (L.length) perPeak.set(+cid, L);
}

// Der Test der Seite "Perfekte Potentials" (Teil 3) für alle Karten: beste Memories bei Tier 5 und Tier 1, Abstand zur besten, ohne Memory.
// Grenzen und Urteile wie auf der Seite (memTie, memMatters, memT1 in pot/app.js), sonst sagen Bot und Seite Verschiedenes.
const MD = load("pot/mem-data.js", "POT_MEM");
const MODE = {
  c: { name: "Club Contest (CC)", page: "cc", ver: MD.cc.ver, tie: 0.3, val: pc, what: "TEAM score", own: "Tested in his own best team against Receive, Power, Quick and Block.",
    other: "In his own best team he hardly plays the ball himself, so he was tested in a fixed role in which he does." },
  p: { name: "the Peak Challenge", page: "peak", ver: MD.pk.ver, tie: 0.05, val: (v) => (Math.abs(v) < 0.005 ? "±0" : (v > 0 ? "+" : "−") + Math.abs(v).toFixed(2)) + " points per set", what: "points per set",
    own: "Tested in the best Peak meta team that plays him.", other: "No Peak meta team plays him, so he was tested on the spot of his position in the best team." },
};
const matters = (d, m) => -d.n5[0] > Math.max(m.tie, 2 * d.n5[1]);
const tied = (x, m) => x[1] > -Math.max(m.tie, 2 * x[2]);
const isOwn = (mid, id) => mems.get(mid).name.split(": ").slice(1).join(": ").toUpperCase().startsWith(chars.get(id).name.toUpperCase());
function pageTest(id, k) {
  const m = MODE[k], d = MD[k][id]; if (!d) return [];
  const worn = (x) => d.w && d.w[x[0]] ? `, already worn there by ${d.w[x[0]].map(charName).join(" and ")}` : "";
  // steht vorne eine, die im Test nicht vorne lag, war es ein Gleichstand und seine Rolle entschied (tools/pot/rolle.cjs)
  const row = (x, i) => memName(x[0]) + (!i && x[1] < -0.004 ? ` (recommended because it fits his role, ${m.val(x[1])} in the test, a tie)` : i ? ` ${tied(x, m) ? "≈ " : ""}${m.val(x[1])} (±${Math.max(k === "c" ? 0.1 : 0.01, 2 * x[2]).toFixed(k === "c" ? 1 : 2)})` : " (best)") + worn(x);
  const best = d.t5[0], b = memName(best[0]), equal = d.t5.slice(1).filter((x) => tied(x, m)), low = d.t1[0], bestAt1 = d.t1.find((x) => x[0] === best[0]);
  const how = `${d.k === "own" || d.k === "meta" ? m.own : m.other} Only his memory changes; every memory of his position from SR up was tried (Global cards with Global memories only).`;
  const page = `Page: #${m.page}/potentials/${id}, part 3 (simulator ${d.v || m.ver}, ${MD.date}).`;
  const effect = (x) => `- What ${memName(x)}${isOwn(x, id) ? " (his own memory)" : ""} does at Tier 5: ${MD.m[x][4].replace(/\s+/g, " ")}`;
  if (!matters(d, m)) {
    // kein messbarer Unterschied: keine Rangliste, sonst nennt der Bot eine zufällige Reihenfolge als Empfehlung (wie auf der Seite)
    const cc = k === "p" && MD.c[id] && matters(MD.c[id], MODE.c) ? MD.c[id].t5[0][0] : 0;
    return [`Answer: ${k === "p" ? "In Peak the memory" : "His memory"} barely matters for him. ${cc ? `Take the one that is best for him in CC: ${memName(cc)}.` : "Take any memory of his position you already have, a new one just for him is not worth it."}`,
      `${how} Best memory against no memory at all: only ${m.val(Math.max(0, -d.n5[0])).replace(/^\+/, "")} at Tier 5 (accuracy ±${(2 * d.n5[1]).toFixed(k === "c" ? 1 : 2)}), so there is no ranking to give. ${page}`,
      ...(cc ? [effect(cc)] : [])];
  }
  const say = `Use ${b}.${equal.length ? ` Equally good: ${equal.map((x) => memName(x[0])).join(", ")}. If you already have one of them, keep it.` : ""}` +
    (low[0] === best[0] ? " It is the best one at Tier 1 too." : bestAt1 && tied(bestAt1, m) ? "" : ` At Tier 1 (not upgraded) ${memName(low[0])} is better: ${b} only pays off once it is upgraded.`);
  return [`Answer: ${say}`,
    `${how} Numbers = ${m.what} compared with the best memory, ± = accuracy, ≈ = inside it, so equally good. ${page}`,
    `- Fully upgraded (Tier 5): ${d.t5.map(row).join("; ")}. No memory at all: ${m.val(d.n5[0])}.`,
    `- Tier 1: ${d.t1.map(row).join("; ")}. No memory at all: ${m.val(d.n1[0])}.`,
    effect(best[0])];
}

const chunks = [];
for (const [k, mode, more] of [["c", "CC", (id) => per.has(id) ? [`In the best teams of the CC-Simulator (simulator ${C.ver}; numbers = TEAM score against the memory he wears there; also compared with memories a teammate already wears):`, ...per.get(id)] : []],
  ["p", "Peak", (id) => perPeak.has(id) ? [`With and without debuffers in the team (Global meta teams, simulator ${P.ver}, ${P.per} matches per variant; pp = win rate in percentage points against his own memory; "switched off" = the same team with every debuff removed):`, ...perPeak.get(id)] : []]]) {
  for (const id of chars.keys()) {
    const n = charName(id), lines = [...pageTest(id, k), ...more(id)]; if (!lines.length) continue;
    chunks.push({ kind: "cc-memtest", id, max: 6000, title: `${mode} memory test: ${n}`,
      keys: `${mode.toLowerCase()} memory memories which best alternative test difference tier without none welche beste ohne ${String(chars.get(id).rarity || "").toLowerCase()} memory ${n.toLowerCase()}`,
      text: `Which memory for ${n} in ${MODE[k].name}.\n${lines.join("\n")}` });
  }
}
// die beste Memory einer Karte auf Stufe 5, mode = c (Club Contest) oder p (Peak)
return { chunks, memName, best: (mode, id) => (((MD[mode][id] || {}).t5 || [])[0] || [0])[0] };
};
