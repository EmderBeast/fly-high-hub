// Wissen "Reicht R2 oder braucht die Karte R4?" für Bot und Web-Chat (22.12.2026), aus reso/data.js + reso/text.js
// (tools/reso/build.cjs). Je Karte ein Eintrag für CC ("CC resonance steps: <Name>") und, wo gemessen, für Peak.
"use strict";
const fs = require("fs"), path = require("path");
module.exports = (HUB) => {
  const f = path.join(HUB, "reso", "data.js"); if (!fs.existsSync(f)) return { chunks: [] };
  const w = {}; new Function("window", fs.readFileSync(f, "utf8") + fs.readFileSync(path.join(HUB, "reso", "text.js"), "utf8"))(w);
  const R = w.RESO, TX = w.RESO_TXT, spiel = require("./spiel.cjs")(HUB), chunks = [];
  const title = (s) => String(s || "").toLowerCase().replace(/(^|[\s(\-])([a-zà-ÿ])/g, (m, a, b) => a + b.toUpperCase());
  const nm = (id) => { const c = R.chars[id]; return c ? title(c.n) + (c.v ? ` (${c.v})` : "") : String(id); };
  const ALIAS = { "winter sports": "WS", "winter break": "WB", "school festival": "ScF", "term-end": "TE", "fireworks festival": "FF", "sports festival": "SpF", "after-school": "AS", "blazing beach": "BB", halloween: "HW", "school flag": "SF" };
  const keys = (id) => { const c = R.chars[id]; return `${nm(id)} ${c.pos} ${ALIAS[String(c.v).toLowerCase()] || ""} resonance resonanz steps stufen r1 r2 r3 r4 r5 r6 sr2 sr4 copies dupes kopien skill level`.toLowerCase(); };
  const n1 = (v) => (Math.round(v * 10) / 10).toFixed(1).replace(/\.0$/, ""), sg = (v) => (v > 0 ? "+" : "") + n1(v);
  const CLS = ["can wait", "worth it", "must"];
  const fill = (s, p) => String(s.d || "").replace(/\{(\d+)\}/g, (m, i) => (p[i] == null ? m : String(p[i]).split("/").pop())).replace(/\\n|\n/g, " ");
  const eff = (id, reg) => ["R2", "R4"].map((k) => { const s = (TX.gl[id] || {})[k]; if (!s) return null; const p = (reg === "jp" && (TX.jp[id] || {})[k]) || s.p; return `${k} effect: ${fill(s, p)}${spiel.player(id, k)}`; }).filter(Boolean);
  const verdict = (x) => (x.flat ? "resonance hardly matters" : x.en <= 2 ? `R${x.en} is enough` : `needs R${x.en}`);
  const page = (m, id) => `https://fly-high-hub.pages.dev/#${m}/resonance/${id}`;

  // ---------- CC ----------
  const per = {}; for (const reg of ["gl", "jp"]) for (const x of R.cc[reg] || []) (per[x.id] = per[x.id] || []).push([reg, x]);
  for (const [id, list] of Object.entries(per)) {
    const L = [`Resonance steps of ${nm(id)} in Club Contest (simulator ${R.ver}, ${R.date}). Measured in his OWN best team from the tier list; only his skill levels go down, his team mates stay max. Step = sum of his skill levels (R1 = 4 = all skills on 1, R2 = 6, R3 = 8, R4 = 10, R5 = 12, R6 = 14 = max). Copies in total: R1 1, R2 3, R3 5, R4 7, R5 9, R6 11 (one more copy = one skill level, the game picks the skill at random). "% of max" = score of his team in % of its score with max skills; "enough" = first step with at least ${R.rule.cc.enough} % of max.`];
    for (const [reg, x] of list) {
      const G = reg === "jp" ? "JP" : "Global";
      L.push(`${G} verdict: ${verdict(x)}.` + (x.flat ? (() => { const l6 = x.lv[x.lv.length - 1], own = (l6.top || []).find((t) => t[0] === +id), top = (l6.top || []).find((t) => t[0] !== +id);
        return ` Already on R1 his best team makes ${n1(x.lv[0].p)} % of its max score. Reason: he only gets ${n1(l6.tc)} ball touches per match there and scores ${own && own[1] >= 1 ? n1(own[1]) + " %" : "under 1 %"} of the points` + (top ? `, ${nm(top[0])} scores ${n1(top[1])} %` : "") + "."; })() : ""));
      L.push(`${G} per step: ` + x.lv.map((l, i) => `R${l.R} (skills ${l.sk.split("").join("/")}): ${n1(l.p)} % of max, ${n1(l.v)} % of the best team = rank ${l.t === "L" ? "Li" : l.t}, #${l.rk} of ${l.of} cards all on this step${i ? `, gain ${sg(l.g)} = ${CLS[l.c]}` : ""}`).join("; ") + ".");
      if (!x.flat) { const big = x.lv.slice(1).sort((a, b) => b.g - a.g)[0], i = x.lv.indexOf(big), p = x.lv[i - 1];
        L.push(`${G} biggest step: R${big.R} (${sg(big.g)} points). His own points go from ${n1(p.o)} % to ${n1(big.o)} % of the team maximum, his team mates from ${n1(p.m)} % to ${n1(big.m)} %.`); }
      const e = eff(+id, reg); if (e.length) L.push(`${G} ${e.join(" ")}`);
    }
    L.push(`R1, R3 and R5 give +${R.resPct[R.chars[id].rar] || 13} % basic stats each, R2 and R4 unlock the resonance effects, R6 gives nothing of its own. Importance of a step in CC: must from ${R.rule.cc.must} % more score, worth it from ${R.rule.cc.worth} %, else can wait. In Peak the same card can need other steps. Page: ${page("cc", id)}`);
    chunks.push({ kind: "reso", id: +id, max: 5000, title: `CC resonance steps: ${nm(+id)}`, keys: keys(+id) + " cc club contest", text: L.join("\n") });
  }
  // ---------- Peak ----------
  for (const x of R.peak || []) {
    const S = x.sides, side = (k, lab) => S[k] ? `${lab} (meta team no. ${S[k].rank} of ${S[k].of}, ${S[k].n} matches per step): ` + S[k].lv.map((l) => `R${l.R} ${n1(l.w)} % wins`).join(", ") : null;
    const L = [`Resonance steps of ${nm(x.id)} in Peak Challenge (simulator ${R.ver}, ${R.date}). Measured in the best Peak meta team that really plays him, against the eight strongest teams of the other side; only his skill levels go down (R1 1/1/1/1, R2 1/1/1/3, R3 1/1/1/5, R4 2/2/1/5, R5 3/3/1/5, R6 3/3/3/5).`,
      `Verdict: ${verdict(x)} (first step at most ${R.rule.peak.enough} win-rate points below max, average of attack and defense).`, side("a", "Attack"), side("d", "Defense"),
      "Gain per step (average of both sides, win-rate points): " + x.lv.slice(1).map((l) => `R${l.R} ${sg(l.g)} = ${CLS[l.c]}`).join(", ") + `. Must from ${R.rule.peak.must} points, worth it from ${R.rule.peak.worth}, below that noise (can wait).`,
      eff(x.id, x.gl ? "gl" : "jp").join(" "), `Page: ${page("peak", x.id)}`].filter(Boolean);
    chunks.push({ kind: "reso", id: x.id, max: 4000, title: `Peak resonance steps: ${nm(x.id)}`, keys: keys(x.id) + " peak challenge pvp", text: L.join("\n") });
  }
  // ---------- Übersicht ----------
  // alle Karten, bei denen Resonanz zählt (jede Seltenheit), nach Stufe; die übrigen nur als Zahl mit dem Grund
  const grp = (reg) => { const L = R.cc[reg] || [], need = L.filter((x) => !x.flat), g = {};
    for (const x of need) (g[x.en] = g[x.en] || []).push(nm(x.id) + (R.chars[x.id].v ? "" : ` (${R.chars[x.id].rar})`));
    const part = Object.keys(g).sort((a, b) => b - a).map((k) => `${+k <= 2 ? `R${k} is enough` : `needs R${k}`}: ${g[k].join(", ")}`).join(". ");
    return `resonance changes the team score measurably for ${need.length} of ${L.length} cards. ${part}. For the other ${L.length - need.length} cards resonance hardly matters in CC (under 1 % score): in their own best team the team mates score and they hardly touch the ball`; };
  const pk = (R.peak || []), pg = {}; for (const x of pk) { const k = x.flat ? "resonance hardly matters" : x.en <= 2 ? `R${x.en} is enough` : `needs R${x.en}`; (pg[k] = pg[k] || []).push(nm(x.id)); }
  const ptxt = Object.entries(pg).map(([k, v]) => `${k}: ${v.join(", ")}`).join(". ");
  chunks.unshift({ kind: "reso", id: 0, max: 7000, title: "Resonance steps: is R2 enough or do I need R4? (overview, how it is measured)", keys: "resonance resonanz steps overview is r2 enough need r4 reicht r2 braucht r4 which cards need r4 copies dupes sr2 sr4 how measured list",
    text: `Is R2 enough or does a card need R4? The Hub measures every card from SR up on every resonance step in its OWN best team (never swapped into another best team), separately for Club Contest and Peak (simulator ${R.ver}, ${R.date}). Pages: https://fly-high-hub.pages.dev/#cc/resonance and https://fly-high-hub.pages.dev/#peak/resonance. For one card search "<name> CC resonance steps" or "<name> Peak resonance steps".\nCC Global: ${grp("gl")}.\nCC JP: ${grp("jp")}.\nPeak: ${pk.length ? `only the ${pk.length} cards a Peak meta team really plays are measured so far; the others follow with the new Peak tier list. ${ptxt}.` : "the measurement is still running; until it is on the page say that Peak numbers are not there yet."}` });
  return { chunks };
};
