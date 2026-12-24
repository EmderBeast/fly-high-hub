// „Was ist gerade die Meta?“ (24.12.2026): die stärksten Teams beider Modi und die Karten, die in den meisten davon spielen. Bis dahin fanden „current meta“ und
// „who is meta right now“ nur die Rolle einer beliebigen Karte oder ein Video. Alles wird aus den Bestteams der Seite gezählt, hier steht keine Karte von Hand.
"use strict";
const REG = { gl: "Global", jp: "Japan" }, VS = { receive: "Receive", power: "Power", quick: "Quick", block: "Block" }, SPUR = /^(SP|UR)$/;

// Alle Karten eines Teams, die spielen: wer beginnt, wer eingewechselt wird und der Libero. Eine Verteidigung im Peak hat keinen Wechselplan, dort beginnt die stärkste Sechs
const plays = (t) => [...new Set([...Object.values(t.slots).map((p) => +p.id), ...(t.subs || []).map((x) => +x.in), ...(t.libero && t.libero.id ? [+t.libero.id] : [])])];
// Wer nur auf der Bank sitzt
const sits = (t) => { const on = new Set(plays(t)); return [...new Set((t.bench || []).filter((x) => x && x.id).map((x) => +x.id))].filter((id) => !on.has(id)); };
// Wie oft jede Karte in den Teams vorkommt, die häufigste zuerst (bei gleicher Zahl die mit der höheren Seltenheit)
const RANK = ["SP", "UR", "SSR", "SR", "R", "N"];
function usage(teams, cards, who = plays) {
  const n = new Map(); for (const t of teams) for (const id of who(t)) n.set(id, (n.get(id) || 0) + 1);
  return [...n].map(([id, k]) => ({ id, n: k, rarity: cards.get(id).rarity })).sort((a, b) => b.n - a.n || RANK.indexOf(a.rarity) - RANK.indexOf(b.rarity) || a.id - b.id);
}

// auto = measured(…) aus aufbau.cjs (Punkte je Match, solange das gemessene Team noch auf der Seite steht), why = BEST_WHY der CC-Seite, fromBench = Text der Liste „wirkt von der Bank“
module.exports = ({ auto, ccTeam, peakTeams, cards, why, fromBench }) => {
  const nm = (id) => cards.get(+id).name, vs = Object.keys(VS), top = { atk: 5, def: 3 };
  const peak = (reg, side) => Object.values(peakTeams).filter((T) => T.side === side && (reg === "gl" ? T.win.gl : T.jpRank)).map((T) => ({ T, rank: reg === "gl" ? T.rank : T.jpRank, w: Math.round(T.win[reg][0] * 100) })).sort((a, b) => a.rank - b.rank).slice(0, top[side]);
  // Hauptangreifer: im CC aus „Warum dieses Team?“, im Peak die gemessenen Punkte
  const star = (reg, v) => [...why[`b_${reg === "gl" ? "g" : "jp"}_${v[0]}`].rows].sort((a, b) => (b.s || 0) - (a.s || 0))[0].id;
  const group = (l) => { const m = new Map(); for (const [k, v] of l) m.set(k, [...(m.get(k) || []), v]); return [...m]; };
  const ccLine = (reg) => `- ${REG[reg]}: ${group(vs.map((v) => [+star(reg, v), `vs ${VS[v]}${auto.cc[reg][v] ? ` ${auto.cc[reg][v].own} M` : ""}`])).map(([id, l]) => `${nm(id)} ${l.length === vs.length ? "in all four" : ""} (${l.join(", ")})`.replace("  ", " ")).join("; ")}.`;
  const scorer = (reg, side, rank) => { const x = auto.peak.find((p) => p.reg === reg && p.side === side && p.rank === rank); return x && x.r.pts ? x.r.pts[0][0] : 0; };
  const atkLine = (reg) => `- ${REG[reg]}: ${peak(reg, "atk").map((x) => { const id = scorer(reg, "atk", x.rank); return `#${x.rank} ${x.w} %${id ? ` ${nm(id)}` : ""}`; }).join(", ")}.`;
  const defLine = (reg) => `- ${REG[reg]}: ${peak(reg, "def").map((x) => `#${x.rank} ${x.w} %`).join(", ")}.`;
  const rows = (reg) => { const T = [...vs.map((v) => ccTeam(reg, v)), ...["atk", "def"].flatMap((s) => peak(reg, s).map((x) => x.T.t.team))]; return { n: T.length, l: usage(T, cards), b: usage(T, cards, sits).filter((x) => x.n > 2 && fromBench.includes(`- ${nm(x.id)} (`)) }; };
  const many = (l, k) => group(l.slice(0, k).map((x) => [x.n, `${nm(x.id)}${x.rarity === "SP" ? "" : ` (${x.rarity})`}`])).map(([n, c]) => `${n}× ${c.join(", ")}`).join("; ");
  const U = { gl: rows("gl"), jp: rows("jp") }, both = (reg, test, k) => many(U[reg].l.filter((x) => test(x.rarity) && x.n > 1), k);
  return [{ kind: "overview", title: "The meta right now: strongest teams and most used cards in Club Contest and Peak", keys: "meta current today strongest top list overview most used popular common core must have staple players running aktuell aktuelle gerade stärkste übersicht meist gespielt genutzt pflichtkarten",
    text: ["Counted from the best teams on the Fly High Hub (fully built, simulator), not from what other players use.",
      `Club Contest, the best team against each opponent, main attacker (average score):`, ccLine("gl"), ccLine("jp"),
      `Peak attack, the ${top.atk} strongest teams, average win rate against all meta defenses and main attacker:`, atkLine("gl"), atkLine("jp"),
      `Peak defense, the ${top.def} strongest teams, average win rate against all meta attacks:`, defLine("gl"), defLine("jp"),
      `Most used cards in these teams (${U.gl.n} per region: ${vs.length} Club Contest, ${top.atk} Peak attack, ${top.def} Peak defense; everybody who plays counts, also from the bench):`,
      `- Global, SP and UR: ${both("gl", (r) => SPUR.test(r), 12)}.`, `- Global, SSR and lower: ${both("gl", (r) => !SPUR.test(r), 8)}.`,
      `- Japan, SP and UR: ${both("jp", (r) => SPUR.test(r), 12)}.`, `- Japan, SSR and lower: ${both("jp", (r) => !SPUR.test(r), 8)}.`,
      U.gl.b.length || U.jp.b.length ? `On the bench for the whole match because of their bench skills (in how many of these teams): ${["gl", "jp"].filter((reg) => U[reg].b.length).map((reg) => `${REG[reg]} ${many(U[reg].b, 5)}`).join(". ")}.` : "",
      "A whole team with substitutions: search \"best CC team Global vs Power\" or \"peak meta global attack 1\". Ranking of all cards: search \"best cards\". Pages: https://fly-high-hub.pages.dev/#cc/meta and https://fly-high-hub.pages.dev/#peak/meta."].filter(Boolean).join("\n") }];
};
module.exports.plays = plays; module.exports.sits = sits; module.exports.usage = usage;
