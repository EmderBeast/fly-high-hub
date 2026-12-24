// „Wann wechsle ich Lev aus?“, „Kann ich Aone rausnehmen, wenn seine Stacks voll sind?“ (24.12.2026): die Wechselpläne der Bestteams, eine Übersicht und ein Eintrag je Karte.
// Sie standen bisher nur in den Einträgen der einzelnen Teams, und solche Fragen fanden irgendeinen Skill der Karte. Alles kommt aus den Teams der Seite, hier steht keine Karte
// von Hand. Was nach dem Wechsel bleibt und was endet, steht im Eintrag „Substitutions: which skill …“ (auswechslung.cjs).
"use strict";
const REG = { gl: "Global", jp: "Japan" }, VS = { receive: "Receive", power: "Power", quick: "Quick", block: "Block" }, TOP = 5;
// Nur Fragen nach einem Wechsel finden den Eintrag einer Karte, sonst stünde er bei jeder Frage zu ihr mit in der Liste. (Die Suche prüft das genauer, SUBASK in chat-api/hub.js. Der
// Discord-Bot lädt neues Wissen aber sofort und die neue Suche erst mit seinem nächsten Paket)
const NEED = "\\b(subs?|subbed|subbing|substitut\\w*|swap\\w*|switch\\w*|bench\\w*|bank|starts?|starters?|starting|startet|starten|court|feld|raus\\w*|rein\\w*|out|(aus|ein)(ge)?wechs\\w*|wechs\\w*|leaves?|rall(y|ies)|ballwechsel\\w*)\\b";

const and = (l) => (l.length > 1 ? `${l.slice(0, -1).join(", ")} and ${l.at(-1)}` : `${l[0]}`), uniq = (l) => [...new Set(l)];
// [Eintrag, …] -> [[Schlüssel, [Einträge]], …] in der Reihenfolge des ersten Auftretens
const group = (l, key) => { const m = new Map(); for (const x of l) m.set(key(x), [...(m.get(key(x)) || []), x]); return [...m]; };

// Wer in einem Team wann kommt und geht: from = Ballwechsel, nach dem er kommt (0 = beginnt), to = nach dem er geht (null = bleibt), forWhom = wen er ablöst, next = wer für ihn kommt
function shifts(t) {
  const out = new Map(Object.values(t.slots).map((p) => [+p.id, { from: 0, to: null }]));
  for (const s of [...(t.subs || [])].sort((a, b) => a.afterRally - b.afterRally)) {
    const off = out.get(+s.out); if (off && off.to == null) { off.to = s.afterRally; off.next = +s.in; }
    if (!out.has(+s.in)) out.set(+s.in, { from: s.afterRally, to: null, forWhom: +s.out });
  }
  return out;
}

// ccTeam(reg, vs) = Bestteam der CC-Seite, peakTeams = Teams aus extra.cjs, cards = id -> { name, rarity }, rallies = Ballwechsel eines CC-Matches (Text aus cc.cjs)
module.exports = ({ ccTeam, peakTeams, cards, rallies }) => {
  const nm = (id) => cards.get(+id).name, long = (id) => (/\(/.test(nm(id)) ? nm(id) : `${nm(id)} (${cards.get(+id).rarity})`), vs = Object.keys(VS), rows = [];
  const read = (mode, reg, at, nr, t) => { for (const [id, s] of [...shifts(t), ...(t.libero ? [[+t.libero.id, { from: 0, to: null, libero: true }]] : [])]) rows.push({ mode, reg, at, nr, id, ...s }); };
  for (const reg of ["gl", "jp"]) {
    vs.forEach((v, i) => read("cc", reg, VS[v], i, ccTeam(reg, v)));
    for (const T of Object.values(peakTeams).filter((x) => x.side === "atk")) { const rank = reg === "gl" ? (T.win.gl ? T.rank : 0) : T.jpRank; if (rank && rank <= TOP) read("peak", reg, `#${rank}`, rank, { ...T.t.team, libero: T.libero ? { id: T.libero } : T.t.team.libero }); } // Libero wie auf der Seite
  }
  const byNr = (a, b) => a.nr - b.nr, goes = (r) => r.to != null, comes = (r) => r.from > 0, whole = (r) => !comes(r) && !goes(r) && !r.libero, free = (r) => r.libero;
  // „vs Power and Block“, „in team #1 and #3“, bei allen „against all four“ und „in all 5“
  const where = (l, mode) => { const at = and([...l].sort(byNr).map((r) => r.at)); return mode === "peak" ? (l.length === TOP ? `in all ${TOP}` : `in team ${at}`) : l.length === vs.length ? "against all four" : `vs ${at}`; };
  // Ein Satz je Aufgabe einer Karte in einer Region: „goes out after rally 1 vs Quick (Oikawa comes in), after rally 2 vs Power (Lev)“
  const times = (l, mode, key, who) => group([...l].sort((a, b) => a[key] - b[key] || byNr(a, b)), (r) => r[key]).map(([n, x]) => `after rally ${n} ${group(x, (r) => r[who]).map(([w, y]) => `${where(y, mode)} (${who === "next" ? "in comes" : "for"} ${long(w)})`).join(" and ")}`).join(", ");
  const job = (l, mode) => [
    [l.filter(free), (x) => `is the libero for the whole match ${where(x, mode)}`],
    [l.filter(whole), (x) => `starts and plays the whole match ${where(x, mode)}`],
    [l.filter((r) => goes(r) && !comes(r)), (x) => `starts and goes out ${times(x, mode, "to", "next")}`],
    [l.filter(comes), (x) => `starts on the bench and comes in ${times(x, mode, "from", "forWhom")}${x.every((r) => !goes(r)) ? ", then stays until the end" : ""}`],
    [l.filter((r) => comes(r) && goes(r)), (x) => `goes out again ${times(x, mode, "to", "next")}`],
  ].filter(([x]) => x.length).map(([x, say]) => say(x)).join("; ");
  const MODES = { cc: "Club Contest, best team against each opponent", peak: `Peak attack, the ${TOP} strongest teams` };
  const KEEP = "Go by the rally of the plan, not by full stacks. What a player gave before he left runs on, only what says \"while he is on the court\" stops: search \"what stays after a sub\".";
  const ids = uniq(rows.map((r) => r.id)), one = ids.map((id) => {
    const text = Object.keys(MODES).flatMap((mode) => { const l = rows.filter((r) => r.id === id && r.mode === mode); return l.length ? [`${MODES[mode]}:`, ...Object.keys(REG).map((reg) => `- ${REG[reg]}: ${job(l.filter((r) => r.reg === reg), mode) || "not in the best teams"}.`)] : []; });
    const all = rows.filter((r) => r.id === id), other = Object.keys(MODES).filter((mode) => !all.some((r) => r.mode === mode));
    return { kind: "subplan", id, need: [NEED], title: `When to substitute ${long(id)}: after which rally he comes in or goes out (best teams)`,
      keys: `${nm(id)} when substitute sub subs subbed out off in swap take rally plan starter start bench court stay stays leave wann auswechseln einwechseln wechsel raus rein ballwechsel bank feld startet`,
      text: [`${long(id)} in today's best teams of the site. A Club Contest match has about ${rallies} rallies.`, ...text, ...other.map((mode) => (mode === "cc" ? "In none of the best Club Contest teams." : `In none of the ${TOP} strongest Peak attack teams.`)), all.some(goes) ? KEEP : all.every(free) ? "The swap of the libero with a back-row player is free, it uses none of the 4 substitutions." : "He is never taken out there."].join("\n") };
  });
  // Übersicht: je Aufgabe die Karten mit der Spanne der Ballwechsel, die häufigsten zuerst
  const span = (l, key) => { const n = l.map((r) => r[key]); return Math.min(...n) === Math.max(...n) ? `${n[0]}` : `${Math.min(...n)} to ${Math.max(...n)}`; };
  const list = (mode, reg, test, key) => { const l = rows.filter((r) => r.mode === mode && r.reg === reg && test(r)), of = (id) => l.filter((r) => r.id === id);
    return uniq(l.map((r) => r.id)).sort((a, b) => of(b).length - of(a).length).map((id) => `${long(id)}${key ? ` after ${span(of(id), key)}` : of(id).length === vs.length || mode === "peak" ? "" : ` (${where(of(id), mode)})`}`).join(", "); };
  const out = rows.filter((r) => r.mode === "cc" && goes(r)).map((r) => r.to), li = uniq(rows.filter((r) => r.mode === "cc" && free(r)).map((r) => r.id));
  return [{ kind: "overview", max: 5000, title: "When to substitute: who goes out and who comes in after which rally (best teams)",
    keys: "when substitute sub subs subbed out off in timing rally plan planned bench starter starters leave leaves court whole match swap switch take first wann auswechseln einwechseln auswechslung einwechslung wechsel wechselplan raus rein ballwechsel bleibt ganze spiel zuerst",
    text: [`Short answer: in the best teams every card has one of three jobs. Starters who bring the specialty tag, an opening buff or stacks go out after rally ${Math.min(...out)} to ${Math.max(...out)} of about ${rallies}. The strong helpers come in for them and stay until the end. The main attacker plays the whole match.`,
      `${KEEP} Your 4 substitutions per set are made by hand.`,
      ...["gl", "jp"].flatMap((reg) => [`Club Contest ${REG[reg]}, best teams against the four opponents (number = the rally after which he goes or comes):`, `- Goes out: ${list("cc", reg, goes, "to")}.`, `- Comes in: ${list("cc", reg, comes, "from")}.`, `- Whole match: ${list("cc", reg, whole)}.`]),
      ...["gl", "jp"].flatMap((reg) => [`Peak attack ${REG[reg]}, the ${TOP} strongest teams:`, `- Goes out: ${list("peak", reg, goes, "to")}.`, `- Comes in: ${list("peak", reg, comes, "from")}.`]),
      `The libero (${and(li.map(long))} in the Club Contest) plays the whole match, his swap costs no substitution. A saved Peak defense makes no substitutions.`,
      "Who comes in for whom, against which opponent: search \"when to sub out\" with the name of the card. The whole plan with potentials and memories is in the entry of the team: search \"best CC team Global vs Power\" or \"peak meta global attack 1\"."].join("\n") }, ...one];
};
module.exports.shifts = shifts;
