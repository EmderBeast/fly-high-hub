// Memory-Wissen für den Chat und den Discord-Bot (08.12.2026, Emder: "der Bot soll alle Memories sagen, die gut sind, und wie viel
// Unterschied sie machen"). Liest die gemessenen Memory-Vergleiche der besten CC-Teams (HFH.MEM_CMP in cc/index.html) und baut je
// Charakter einen Eintrag "CC memory test: <Name>" (kind "cc-memtest") für search_wiki.
// Aufruf: node tools/mem-wissen.cjs            -> schreibt chat-api/memwissen.json und tauscht die Einträge in chat-api/daten.js
// Für den Discord-Bot: chat-api/memwissen.json nach wissen-hub/ kopieren (wird wie extra.json geladen, siehe tools/chat-wissen.cjs).
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");
const cc = fs.readFileSync(path.join(ROOT, "cc", "index.html"), "utf8");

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

const chunks = [];
for (const [id, lines] of [...per.entries()].sort((p, q) => p[0] - q[0])) {
  const n = charName(id);
  chunks.push({
    kind: "cc-memtest", id, max: 6000,
    title: `CC memory test: ${n}`,
    keys: `cc memory memories which memory best memory alternative test difference ${n.toLowerCase()}`,
    text: `Which memory for ${n} in CC, measured in the best teams of the CC-Simulator (simulator ${C.ver}; only his memory swapped, everything else the same; numbers = change of the TEAM score against the memory he wears; ± = measurement accuracy; below 0.3 % or within ± counts as equal; compared with every memory of his position, also ones a teammate already wears; Global only with Global memories).\n${lines.join("\n")}`,
  });
}
// Peak: gemessene Memory-Vergleiche mit/ohne Debuffs im Team (peak/memcond-data.js aus dem Peak-Thread), falls vorhanden
const pfile = path.join(ROOT, "peak", "memcond-data.js");
if (fs.existsSync(pfile)) {
  const win = {}; new Function("window", fs.readFileSync(pfile, "utf8"))(win);
  const P = win.PEAK_MEMCOND;
  const pp = (x) => `${Math.abs(x[0]) < 0.05 ? "±0" : (x[0] > 0 ? "+" : "−") + Math.abs(x[0]).toFixed(1)} pp (±${Math.max(0.1, 2 * x[1]).toFixed(1)})`;
  const sure = (x) => Math.abs(x[0]) > 2 * x[1];
  for (const [cid, rows] of Object.entries((P && P.chars) || {})) {
    const n = charName(cid), L = [];
    for (const r of rows) {
      const w = r.with, wo = r.without;
      const v = !sure(w) && !sure(wo) ? "within the noise in both cases: equally good"
        : sure(w) && w[0] > 0 && !(sure(wo) && wo[0] > 0) ? "only better when the team gives debuffs (debuffers in the team)"
        : w[0] > 0 && wo[0] > 0 ? "better with and without debuffers" : "worse than his own";
      L.push(`- ${memName(r.mem)} instead of his own ${memName(r.own)}: with the team's debuffs ${pp(w)}, with all debuffs switched off ${pp(wo)} win rate${r.teams ? ` (${r.teams} teams)` : ""}. ${v[0].toUpperCase() + v.slice(1)}.`);
    }
    for (const r of ((P.none || {})[cid] || [])) L.push(`- For comparison, ${memName(r.mem)} against NO memory at all: with the team's debuffs ${pp(r.with)}, without ${pp(r.without)}${r.teams ? ` (${r.teams} teams)` : ""}. The difference between the two is what the debuff condition is worth.`);
    if (!L.length) continue;
    chunks.push({
      kind: "cc-memtest", id: +cid, max: 6000,
      title: `Peak memory test: ${n}`,
      keys: `peak memory memories which memory best memory debuff debuffer alternative test difference ${n.toLowerCase()}`,
      text: `Which memory for ${n} in the Peak Challenge, measured in the Global Peak meta teams${P.ver ? ` (${P.ver})` : ""}${P.per ? `, ${P.per} matches per variant` : ""}; pp = change of the win rate in percentage points against his own memory; ± = measurement accuracy (2 standard errors), a difference inside it is noise. "With the team's debuffs" = the meta team as it is; "switched off" = the same team with every debuff removed, i.e. without debuffers. Peak only (sets to 5); for CC use the CC memory test.\n${L.join("\n")}`,
    });
  }
}
fs.writeFileSync(path.join(ROOT, "chat-api", "memwissen.json"), JSON.stringify({ made: new Date().toISOString().slice(0, 10), chunks }, null, 1));

// in chat-api/daten.js tauschen (ohne die Bot-Daten neu zu bauen)
const dfile = path.join(ROOT, "chat-api", "daten.js");
const src = fs.readFileSync(dfile, "utf8");
const m = src.match(/^([\s\S]*?export default JSON\.parse\()("[\s\S]*")(\);\s*)$/);
if (!m) { console.error("daten.js: Format nicht erkannt"); process.exit(1); }
const H = JSON.parse(JSON.parse(m[2]));
H.chunks = H.chunks.filter((c) => c.kind !== "cc-memtest").concat(chunks);
const json = JSON.stringify(H);
if (/\bE[m]re\b/.test(json)) { console.error("Abbruch: echter Name in den Daten gefunden."); process.exit(1); }
fs.writeFileSync(dfile, m[1] + JSON.stringify(json) + m[3]);
console.log(`${chunks.length} Charaktere mit Memory-Test, ${[...per.values()].reduce((s, l) => s + l.length, 0)} Team-Einträge`);
