// Kleines Wörterbuch für Einsteiger (24.12.2026): „what does WS mean“, „what is an ultimate“, „what is cooldown“, „abbreviations“ fanden vorher ein Bestteam, eine Liste oder gar nichts.
// Was sich aus den Karten zählen lässt (Fassungen, wer eine Ultimate hat, Abklingzeiten), zählt dieser Bau. Hat etwas einen eigenen Eintrag, steht hier nur ein Satz und die Suche dazu.
"use strict";
// Kürzel der Fassungen wie im Discord und in der Suche (ALIASES in chat-api/hub.js, uebersicht-test.mjs vergleicht beide)
const SHORT = { "after-school": "AS", "blazing beach": "BB", "fireworks festival": "FF", halloween: "HW", "school festival": "ScF", "school flag": "Flag", "sports festival": "SpF", "term-end": "TE", "winter break": "WB", "winter sports": "WS" };
const cap = (s) => s.toLowerCase().replace(/(^|[ -])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()), and = (l) => l.join(", ").replace(/, ([^,]*)$/, " and $1");

// chars = Karten aus wiki/lib/hfh-data.js
module.exports = ({ chars }) => {
  const forms = [...new Set(chars.map((c) => (c.name.match(/\(([^)]+)\)/) || [])[1]).filter(Boolean).map((s) => s.toLowerCase()))].sort(), gone = Object.keys(SHORT).filter((k) => !forms.includes(k));
  if (gone.length) throw new Error("glossar.cjs: Fassung ohne Karte: " + gone.join(", "));
  const skills = chars.flatMap((c) => Object.entries(c.skills || {}).map(([slot, s]) => ({ c, slot, cd: s.cd, tags: s.tags || [] }))), ult = skills.filter((s) => s.tags.includes("Ultimate") && s.slot === "S4"), act = skills.filter((s) => s.cd && (s.tags.includes("Active") || s.tags.includes("Ultimate")));
  // eine Seltenheit hat ganz oder gar nicht eine Ultimate, sonst stimmt der Satz unten nicht
  const rar = ["SP", "UR", "SSR", "SR", "R", "N"], has = rar.filter((r) => ult.some((s) => s.c.rarity === r)), part = has.filter((r) => ult.filter((s) => s.c.rarity === r).length !== chars.filter((c) => c.rarity === r).length);
  if (part.length) throw new Error("glossar.cjs: nicht jede Karte hat eine Ultimate: " + part.join(", "));
  const n = new Map(); for (const s of act) n.set(s.cd, (n.get(s.cd) || 0) + 1); const cds = [...n].filter(([, v]) => v >= act.length / 20).map(([k]) => k).sort((a, b) => a - b), rest = act.length - cds.reduce((a, k) => a + n.get(k), 0);
  return [{ kind: "overview", title: "Glossary: what the words and short names of the game mean",
    keys: "glossary dictionary abbreviation abbreviations acronym acronyms term terms terminology vocabulary slang jargon worterbuch lexikon abkurzung abkurzungen kurzel begriff begriffe fachworter", text: [
      "Positions: WS wing spiker (outside hitter), MB middle blocker, S setter, OP opposite hitter, Li libero.",
      "Rarity from high to low: SP, UR, SSR, SR, R, N. SP and UR cards have their own banners and tickets (search \"which ticket\").",
      `Versions of a card (the name in brackets): ${Object.entries(SHORT).map(([k, v]) => `${v} ${cap(k)}`).join(", ")}. Without a short name: ${and(forms.filter((f) => !SHORT[f]).map(cap))}. "WS" behind a name is the version (Korai WS = Korai Hoshiumi (Winter Sports)), alone it is the position.`,
      "Skills S1 to S4: a passive skill works by itself. An active skill comes at a ball contact, costs stamina and is then on cooldown.",
      `Ultimate (Ult): the strongest skill of a card, always S4. Every ${and(has)} card has one, ${and(rar.filter((r) => !has.includes(r)))} cards have none.`,
      `Cooldown (CD): how often the ball has to cross the net until the skill is ready again, ${cds.slice(0, -1).join(", ")} or ${cds.at(-1)} times${rest ? " for almost all of them" : ""}. At the start of a match everything is ready.`,
      "Resonance R1 to R6: steps a card reaches by the sum of its four skill levels, and those go up with extra copies of the card or with milk. R2 and R4 unlock new effects (search \"how many copies\").",
      "Buff: raises values of your side. Debuff: lowers values of a player. Stack: an effect that adds up several times. \"Back row\" = spots 1, 6 and 5, \"front row\" = 2, 3 and 4.",
      "Specialty or tag (Power, Quick, Receive, Block): printed on the card. Enough starters with the tag that counters the opponent make the whole team stronger (search \"lineup specialty\").",
      "Rally (also round or turn): from the serve to the point. Net crossing: the ball flies over the net once.",
      "Team Morale: the bar that starts Team Morale Awakening, +20 % basic stats for a while. Stamina: a tired player gets weaker.",
      "Bond: bonus for certain players together. Memory: the picture card a player wears. Potentials: six pieces of equipment per card. Cheers: groups of fans you collect, their stats count for all your players. Coach: one per team, gives a bonus too.",
      "CC = Club Contest (weekly match against a school, the score counts). Peak = Peak Challenge (against teams of other players, attack and defense). Pity: after this many pulls the card is certain. Rerun: a banner that comes back. F2P: playing without paying. Carry or main attacker: the player who makes the points. Meta: the strongest teams right now.",
    ].join("\n") }];
};
module.exports.SHORT = SHORT;
