// Prüft die Suche von Bot und Web-Chat (chat-api/hub.js) bei Fragen, die eine Schule nennen: node tools/wissen/schulen-test.mjs
// Im Club Contest ist eine Schule der Gegner der Woche, sie hat aber auch eigene Spieler und einen Schulbonus. Jede Zeile hier war in einer Prüfrunde am 23.12.2026
// einmal falsch oder wäre es mit einer einfacheren Regel. Geprüft wird an einem Tag, an dem der Gegner keine der meistgefragten Schulen ist (Aoba Johsai, Power).
import assert from "node:assert/strict";
import DATA from "../../chat-api/daten.js";
import { searchWiki, bannerOverview } from "../../chat-api/hub.js";

const day = new Date("2026-12-30T12:00:00Z"), top = (q) => [...searchWiki(DATA, q, 5, day).matchAll(/^### (.*)$/gm)].map((m) => m[1]);
assert.match(bannerOverview(DATA, day), /this week: Aoba Johsai \(specialty Power.*next week: Nekoma \(specialty Receive/, "Der Prüftag muss in der Woche von Aoba Johsai liegen");
const vs = (x) => `Best CC team Global vs ${x}`, school = (x) => `${x} (school)`, OPP = "Club Contest opponent school of the week", BONUS = "All school bonuses at a glance";
const KA = school("Karasuno"), NE = school("Nekoma"), AO = school("Aoba Johsai");

// [Frage(n), was unter den ersten n stehen muss, was nicht unter den ersten fünf stehen darf]
const CASES = [
  // die Schule ist der Gegner
  [["Which team against Nekoma?", "team for Nekoma week", "best team for the week of Nekoma", "best team to defeat Nekoma", "Bestes Team um Nekoma zu besiegen", "Which team to use Nekoma week", "which team should I use, Nekoma is the opponent", "What team is best when the enemy is Nekoma",
    "What's a strong team vs Nekoma?", "What are the top teams against Nekoma?", "which strong team beats Nekoma", "Welches starke Team schlägt Nekoma?", "counter team for Nekoma", "best team against the Nekoma boss", "Which players should I use in my team against Nekoma?", "best team for the boss Nekoma"], { 1: [vs("Receive")] }],
  [["How do I beat Nekoma", "Wie schlage ich Nekoma?", "what beats Nekoma", "What cards counter Nekoma", "which cards are good against Nekoma"], { 1: [vs("Receive")] }],
  [["Team gegen Date", "best team against Date Tech"], { 1: [vs("Block")] }],
  [["best team against a full Karasuno team", "best team against all Karasuno players"], { 1: [vs("Quick")] }, [vs("Power")]], [["best team against a mono Nekoma team", "best team against only Nekoma"], { 1: [vs("Receive")] }, [vs("Power")]],
  [["best team for Nekoma and Karasuno weeks", "best team against Nekoma and Karasuno", "Bestes Team gegen Nekoma oder Karasuno"], { 4: [vs("Receive"), vs("Quick")] }, [vs("Power"), KA, NE]],
  [["best team with Karasuno players against Nekoma", "Nekoma week: best Karasuno team", "Karasuno team vs Nekoma"], { 1: [vs("Receive")], 2: [KA] }, [vs("Quick"), vs("Power")]],
  [["Nekoma team against Karasuno"], { 1: [vs("Quick")], 2: [NE] }, [vs("Receive")]],
  // ihre Spieler sind gemeint: ihr Eintrag vorn, das Team gegen den Gegner der Woche dazu, nicht das gegen sie
  [["best team with Karasuno players", "best CC team with only Karasuno cards", "bestes Team aus Spielern von Karasuno", "best cc team where everyone is Karasuno", "Best CC team, all Karasuno"], { 1: [KA], 3: [vs("Power")] }, [vs("Quick")]],
  [["best CC team using Nekoma"], { 1: [NE], 3: [vs("Power")] }, [vs("Receive")]],
  [["best team with Karasuno players against the boss this week", "best team using Karasuno for this week's boss", "Bestes Team aus Karasuno gegen den Boss dieser Woche", "best Karasuno team for this week's boss", "Team aus Karasuno gegen den Boss"], { 3: [KA, OPP, vs("Power")] }, [vs("Quick")]],
  [["best CC team with only Karasuno cards next week"], { 4: [KA, OPP, vs("Receive")] }, [vs("Quick"), vs("Power")]],
  // beides möglich: das Team gegen sie und ihr eigener Eintrag
  [["CC is Nekoma, best team", "we play Nekoma in CC, best team", "best team, I have Nekoma in club contest", "Nekoma best cc team", "best Nekoma team for club contest", "Which team to use for Nekoma", "Welches Team für Nekoma?", "CC team Nekoma", "best Nekoma team", "Do I need a Nekoma team"], { 3: [NE, vs("Receive")] }],
  [["Seijoh team"], { 3: [AO, vs("Power")] }],
  // zwei Schulen ohne Gegner: beide Einträge
  [["Aoba Johsai and Karasuno team", "best team with Aoba Johsai and Karasuno"], { 2: [AO, KA] }], [["Karasuno and Nekoma players", "Spieler von Karasuno und Nekoma"], { 3: [KA, NE] }],
  // der Schulbonus: die Regel und die Übersicht, kein Gegner der Woche und kein Team gegen die eigene Schule
  [["Do I need 4 Karasuno players in the team for the bonus", "How does the Karasuno bonus work for the team", "How many Karasuno players does my team need for the school bonus"], { 1: [KA], 5: ["How bonds work"] }, [OPP, vs("Quick"), "Peak meta"]],
  [["Is the Karasuno bonus lost when my team subs a player"], { 5: ["Checked rule", KA] }, [OPP, vs("Quick"), "Peak meta"]],
  [["how many Karasuno players do I need for the bonus", "Karasuno school bonus", "which players are in Karasuno"], { 1: [KA] }], [["all school bonuses", "Welche Schulboni gibt es?"], { 1: [BONUS] }],
  // wer für die Woche einer Schule gut ist, auch ohne das Wort Team
  [["which cards for Nekoma week", "who is good for Nekoma week", "what to bring to Nekoma week", "Karten für die Nekoma Woche", "best cards for Nekoma week"], { 1: [vs("Receive")] }], [["what should I use for Date Tech boss"], { 1: [vs("Block")] }], [["Shiratorizawa week who should I use"], { 1: [vs(DATA.ccSpec.Shiratorizawa)] }], [["Karasuno week best cards"], { 1: [vs("Quick")] }],
  [["I have Karasuno and Nekoma is the opponent, best team?", "I play Karasuno and Nekoma is the boss this week, which team?", "Ich spiele Karasuno und Nekoma ist der Gegner, welches Team?"], { 3: [vs("Receive"), KA] }, [vs("Quick")]],
  [["best team for all weeks", "bestes Team für alle Wochen", "which team works for all bosses", "bestes Team der letzten Wochen", "best team in 3 weeks"], { 1: ["Best CC team Global"] }],
  // Karten einer Schule: ihre eigenen vor den Listen und Ranglisten aller Karten
  [["Karasuno Tierliste", "Rangliste Karasuno", "rank Karasuno players"], { 1: [KA] }], [["Nekoma ranking", "Nekoma tier list cc", "top Nekoma players"], { 1: [NE] }], [["top Inarizaki players"], { 1: [school("Inarizaki")] }], [["best libero from Karasuno"], { 1: [KA], 5: ["CC ranking: best liberos", "Yu Nishinoya"] }],
  [["Nekoma libero"], { 1: [NE], 2: ["Morisuke Yaku"] }], [["bester Libero von Nekoma", "best libero from Nekoma"], { 1: [NE], 5: ["CC ranking: best liberos", "Morisuke Yaku"] }, ["List: all"]], [["best setter from Aoba Johsai", "best Seijoh setter"], { 1: [AO], 5: ["CC ranking: best setters", "Toru Oikawa"] }, ["List: all"]],
  [["Karasuno memories", "Karasuno players", "Karasuno cards"], { 1: [KA] }, ["List: all"]],
  // eine Wirkung: die vollständige Liste, auch mit Spitznamen
  [["Which Nekoma cards heal", "Which Aoba Johsai cards heal", "Which Seijoh cards heal"], { 3: ["List: stamina"] }], [["Which Karasuno players lower the opponent's block", "Which Seijoh players lower the opponent's block"], { 3: ["List: who lowers the opponent's block"] }],
  // Karten, Position oder Wirkung für das Team gegen eine Schule: Liste oder Karten vorn, das Bestteam dazu
  [["Which cards heal the team in Nekoma week"], { 2: ["List: stamina"], 5: [vs("Receive")] }], [["which libero for my team in Nekoma week"], { 1: ["List: all liberos"], 5: [vs("Receive")] }], [["Which SP helps my team for Nekoma week"], { 5: [vs("Receive")] }],
  // ein eigenes Video zum Team dieser Schule
  [["full Nekoma team peak", "best Nekoma team peak"], { 2: [NE], 3: ["Hub video: Peak team: Nekoma"] }], [["best Inarizaki team peak"], { 2: [school("Inarizaki")], 3: ["Hub video: Peak team check: Inarizaki"] }],
  [["Best Nekoma middle blocker", "strongest Nekoma card"], { 3: [NE] }], [["best Karasuno middle blocker", "best middle blocker from Karasuno"], { 2: [KA], 5: ["CC ranking: best middle blockers"] }], [["best Karasuno setter"], { 2: [KA], 5: ["CC ranking: best setters"] }], [["does the school bonus count in peak"], { 1: ["How bonds work"] }],
  // der Gegner selbst
  [["When is Nekoma week", "Wann ist die Nekoma-Woche?", "Which school is next week", "welche Schule ist nächste Woche dran", "opponent school after Nekoma", "Which opponent comes after Nekoma?",
    "What week is Nekoma", "which week is Nekoma", "Is next week Nekoma?", "is this week Nekoma", "Who is the opponent next week, Nekoma?", "Can the Nekoma boss block", "Nekoma boss skills", "Karasuno boss", "welche Schule nach Nekoma"], { 3: [OPP] }],
  [["Karasuno boss specialty", "boss specialty Date Kogyo", "who is the boss this week", "opponent school after Nekoma"], { 1: [OPP] }],
  // auch Schulen, die im Club Contest nie der Gegner sind
  [["best Itachiyama team", "Itachiyama team", "Which cards are from Itachiyama"], { 1: [school("Itachiyama")] }], [["best team with Kamomedai players"], { 1: [school("Kamomedai")] }],
];
// dieselben Fragen für jede Schule, die im Club Contest drankommt: gegen sie, mit ihren Spielern, nur nach ihr
for (const s of DATA.ccOrder) {
  const t = vs(DATA.ccSpec[s]);
  CASES.push([[`Which team against ${s}?`, `Bestes Team gegen ${s}`, `team for ${s} week`, `How do I beat ${s}?`, `best team for the ${s} boss`, `Welches Team gegen ${s} im CC?`], { 1: [t] }],
    [[`best team with ${s} players`, `Bestes Team mit Spielern von ${s}`, `best team with only ${s} cards for this week`], { 2: [school(s)], 3: [vs("Power")] }], [[`best ${s} team`, `Which team for ${s}?`], { 3: [school(s), t] }],
    [[`${s} players`, `Spieler von ${s}`, `${s} school bonus`, `${s} Schulbonus`], { 1: [school(s)] }], [[`Which ${s} cards heal`, `Welche Karten von ${s} heilen?`], { 2: ["List: stamina"] }]);
}
const bad = [];
let n = 0;
for (const [qs, want, never = []] of CASES) for (const q of qs) {
  const t = top(q); n++;
  for (const [k, l] of Object.entries(want)) for (const w of l) if (!t.slice(0, +k).some((x) => x.startsWith(w))) bad.push(`„${q}“: „${w}“ fehlt unter den ersten ${k}\n    ${t.join("\n    ")}`);
  for (const w of never) if (t.some((x) => x.startsWith(w))) bad.push(`„${q}“: „${w}“ gehört nicht dazu\n    ${t.join("\n    ")}`);
}
assert.deepEqual(bad, [], `${bad.length} Fragen mit Schulnamen falsch:\n${bad.join("\n")}`);
console.log(`Schulen ok: ${n} Fragen`);
