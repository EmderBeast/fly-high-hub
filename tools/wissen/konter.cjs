// „Wer kontert Bokuto in Peak?“, „Welche Abwehr hält gegen Korai?“, „Wie schlage ich seine Abwehr?“ (24.12.2026, aus echten Fragen an den Bot). Bis dahin stand nirgends, welches Team gegen
// welches gut ist, nur die Quote gegen alle zusammen. Alles kommt aus der Siegquoten-Tabelle der Peak-Meta (M.res in peak-meta.js: jedes Angriffsteam gegen jede Verteidigung). Damit
// rechnet auch die Seite (#peak/meta), hier steht keine Karte und keine Zahl von Hand.
"use strict";
const REG = { gl: "Global", jp: "Japan" }, TOP = 3, STRONG = 4;
const mean = (l) => l.reduce((a, b) => a + b, 0) / l.length, pc = (x) => `${Math.round(100 * x)} %`;

// Hauptangreifer eines Angriffsteams: wen „Choose Spiker“ immer nimmt, sonst wer den Bonus des Coaches hat. Bekommt ihn ein zufälliger Spieler, zählt der erste, der in anderen Teams das Ziel
// ist und hier am Ende auf dem Feld steht (die Karte mit den meisten Teams zuerst). Mit dem Simulator geprüft (24.12.2026, 77 Teams, je 120 Matches): In 70 Teams macht er auch die meisten
// Punkte. In einem Team aus Japan ist es Konoha vor Bokuto (36 zu 26 %). Sechs Block-Teams in Global haben keinen, dort verteilen sich die Punkte auf drei Spieler
const target = (t) => +((t.team || {}).attackRest || 0) || +(((t.team || {}).coach || {}).target || 0) || 0;
function attackers(teams) {
  const n = new Map(); for (const t of teams) { const id = target(t); if (id) n.set(id, (n.get(id) || 0) + 1); }
  const stars = [...n].sort((a, b) => b[1] - a[1] || a[0] - b[0]).map(([id]) => id);
  return (t) => target(t) || stars.find((id) => Object.values(t.end).some((x) => +x === id)) || 0;
}

module.exports = ({ M, peakTeams, nm, ver }) => {
  const cell = new Map((M.res || []).map((r) => [`${r[0]}:${r[1]}`, r[2]])), n = +M.seeds || 96, star = attackers(M.atk);
  const list = (reg, side) => Object.values(peakTeams).filter((T) => T.side === side && T.win[reg]).map((T) => ({ T, i: M[side].indexOf(T.t), rank: reg === "gl" ? T.rank : T.jpRank, w: T.win[reg][0] })).sort((a, b) => a.rank - b.rank);
  const lineup = (x) => `#${x.rank} ${x.T.t.names.join(", ")}${x.T.t.liName ? `, libero ${x.T.t.liName}` : ""}`;
  const part = (reg) => {
    const A = list(reg, "atk"), B = list(reg, "def"); if (!A.length || !B.length) return null;
    const wins = (a, b) => cell.get(`${a.i}:${b.i}`) || 0, groups = new Map(), shown = new Map();
    for (const a of A) { const id = star(a.T.t); groups.set(id, [...(groups.get(id) || []), a]); }
    // die Gruppe zuerst, deren stärkstes Team am weitesten oben steht
    const against = [...groups].filter(([id]) => id).map(([id, l]) => {
      const best = B.map((b) => ({ b, h: 1 - mean(l.map((a) => wins(a, b))) })).sort((x, y) => y.h - x.h).slice(0, TOP), h = best[0].h; for (const x of best) shown.set(x.b.rank, x.b);
      const say = h < 0.4 ? `No defense stops ${l.length > 1 ? "them" : "it"}, the best hold` : h < 0.6 ? "Even the best defenses only hold about half" : "Best against them";
      return `- Against ${nm(id)} as main attacker (${l.length > 1 ? `${l.length} attack teams, the best is attack #${l[0].rank}, on average they win ${pc(mean(l.map((a) => a.w)))}` : `attack #${l[0].rank}, wins ${pc(l[0].w)}`} against all defenses). ${say}: ${best.map((x, k) => `defense #${x.b.rank} holds ${pc(x.h)} (${k ? "" : "all attacks: "}${pc(x.b.w)})`).join(", ")}.`;
    });
    const beat = B.slice(0, STRONG).map((b) => {
      shown.set(b.rank, b); const by = new Map(); for (const x of A.map((a) => ({ a, w: wins(a, b) })).sort((x, y) => y.w - x.w).slice(0, TOP)) { const id = star(x.a.T.t); by.set(id, [...(by.get(id) || []), `#${x.a.rank} ${pc(x.w)}`]); }
      return `- Defense #${b.rank}: best attacks ${[...by].map(([id, l]) => `${l.join(", ")} wins with ${id ? nm(id) : "no single main attacker"}`).join("; ")}.`;
    });
    return [`${REG[reg]}, who holds which attack:`, ...against, `${REG[reg]}, what beats the strongest defenses:`, ...beat, `${REG[reg]}, the defenses named here: ${[...shown.values()].sort((a, b) => a.rank - b.rank).map(lineup).join("; ")}.`].join("\n");
  };
  const parts = ["gl", "jp"].map(part).filter(Boolean); if (!parts.length) return [];
  return [{ kind: "overview", max: 9000, title: "Who counters whom in Peak: the best defense against each main attacker, and what beats the strong defenses", keys: "peak counter counters countered matchup matchups beat stop hold against weak weakness konter kontern kontert schlagen besiegen aufhalten halten gegen schwach schwäche pvp arena",
    text: [`From the win-rate table of the Peak meta on the Fly High Hub (${M.date}${ver ? `, simulator ${ver}` : ""}): every attack team against every defense team, ${n} matches each, everybody fully built. "holds 79 %" = the defense wins 79 of 100 matches. One pair of teams is accurate to about ±${Math.round(196 * Math.sqrt(0.25 / n))} points, a group of attack teams to about half of that. If you do not know who attacks you, take defense #1: it holds most attacks overall.`,
      ...parts,
      "What counts on top: the lineup specialty (search \"lineup specialty counter\"), players who weaken the other side (search \"who gives the opponent debuffs\"), and the team rating: from 115 % of the opponent's rating on you win at once, without a match. A single card rarely counters another one, the whole team does.",
      "A whole team with memories, potentials and substitutions: search \"peak meta global defense 1\" or \"peak meta jp attack 1\". Page: https://fly-high-hub.pages.dev/#peak/meta."].join("\n") }];
};
module.exports.attackers = attackers;
