// Prüft die Suche von Bot und Web-Chat (chat-api/hub.js) bei kurzen Fragen ohne Kartennamen: node tools/wissen/kurzfragen-test.mjs
// "best memory for peak", "what is crit", "which SP should I save for": Zu jeder Karte gibt es eigene Einträge, ohne Namen kam früher irgendeiner davon oder eine lange
// Liste. Jede Zeile war in einem Vergleich mit rund 30 000 Kurzfragen am 23.12.2026 einmal falsch oder schlechter als auf der Seite davor.
import assert from "node:assert/strict";
import DATA from "../../chat-api/daten.js";
import { searchWiki } from "../../chat-api/hub.js";

const day = new Date("2026-12-24T12:00:00Z"), top = (q) => [...searchWiki(DATA, q, 5, day).matchAll(/^### (.*)$/gm)].map((m) => m[1]);
const R = (x) => `Checked rule: ${x}`, CC = "Club Contest: how it works", PEAK = "Peak Challenge rules", OPP = "Club Contest opponent school of the week", vs = (x) => `Best CC team Global vs ${x}`;
const MEM = "Best memories", POT = "Best potentials", COACH = "Best coaches", SOON = "Upcoming SP cards in Global", PICK = R("Which SP should I pick"), F2P = "Hub video: Complete F2P guide", BEGIN = "Hub video: Beginner start guide";
const RANK = "CC ranking: best cards of all positions", PRANK = "Peak ranking: best cards of all positions", BLOCK = R("How often does our block touch"), MULTI = R("Two or three players block together"), SERVE = R("Who has to receive the serve in Peak");
const QUICK = R("What does the team rating do in a Peak match"), LEVEL = R("My memory is at level 20"), STAM = R("How does stamina work"), SPEC = R("How much does the lineup specialty bring"), CRIT = R("Is a PERFECT the same as a critical hit"), MORALE = R("How does Team Morale Awakening start"), FULL = R("When does a full morale bar switch on");
const TESTED = "Tested in the game", SUBS = "Substitutions: which skill", CODES = "Gift codes (Global)", BONDS = "How bonds work", COUNT = R("How are R1 to R6 counted"), COPIES = R("How many copies"), CLEAN = "List: Debuff cleansers";

// [Fragen, { n: was unter den ersten n stehen muss }, was nicht unter den ersten drei stehen darf]
const CASES = [
  // Überblicke statt einer beliebigen Karte
  [["best memories for peak", "peak memories", "which memory for peak", "which memory in cc", "best memory cc", "welche Memory im Peak", "beste Memories", "memory guide", "best memory"], { 1: [MEM] }],
  [["peak potentials", "best peak potentials", "welche Peak Potentials", "best potentials", "beste Substats", "best substats cc", "potential guide cc"], { 1: [POT] }],
  [["best coach for peak", "best peak coach", "peak coach", "which coach should I use in peak", "bester Coach für Peak", "bester Trainer", "which coach for cc"], { 1: [COACH] }],
  [["beste Bonds", "best bonds", "bond guide", "how do bonds work", "Bonds"], { 1: [BONDS] }],
  // eine Position dahinter: weiter die normale Suche
  [["memory for setters", "best memory for liberos", "memories for middle blockers"], { 2: ["List: all memories for"] }, [MEM]],
  // Kaufberatung
  [["which SP should I save for", "who should I save for", "should I pull or save", "when should I save", "should I save for anniversary", "für welchen SP soll ich sparen", "auf wen soll ich sparen", "worauf soll ich sparen SP"], { 1: [SOON], 2: [F2P] }],
  [["which SP should I pull", "who should I summon", "which SP should I get", "which SP to buy", "welchen SP soll ich ziehen", "wen soll ich ziehen"], { 1: [SOON] }],
  [["which SP should I pick", "which SP should I choose", "welchen SP soll ich auswählen", "welchen SP soll ich holen", "wen soll ich auswählen", "which SP do you recommend", "which free sp to take", "free SP which one"], { 1: [PICK] }],
  [["which SP should I use for peak", "who should I use in peak", "which cards do I need in peak"], { 1: [PRANK] }], [["who should I use in cc", "welche Karten brauche ich im CC"], { 1: [RANK] }],
  [["next global banner", "global banners", "global banner", "upcoming banner", "nächstes Banner Global"], { 1: [SOON], 5: ["Hub video: Global roadmap"] }],
  [["SSR cc team", "cc team with SSR", "budget cc team", "cc team without SP", "günstiges CC Team"], { 1: ["Hub video: Best CC teams vs every boss + budget swaps"] }], [["beginner cc team", "beginner team", "Anfänger Team"], { 2: [BEGIN] }],
  [["beginner memory", "beginner bonds", "beginner tips", "Tipps für Anfänger"], { 1: [BEGIN] }],
  // Erklärungen statt langer Listen
  [["what is crit", "what does crit do", "what is critical", "was ist ein Krit", "crit"], { 2: [CRIT] }],
  [["what is morale", "what does morale do", "was macht Moral", "was bringt Moral", "how does morale work", "Moral erklärt", "team morale", "morale bar in peak"], { 3: [MORALE, FULL] }], [["does morale carry over"], { 1: [MORALE] }],
  [["how does stamina work in cc", "how does stamina work in peak", "was macht Ausdauer im Peak"], { 1: [STAM] }], [["how much does specialty matter", "does specialty matter in cc", "what does specialty do", "what counters power in peak", "which specialty is good against block"], { 3: [SPEC] }],
  [["what is resonance", "resonance", "what does resonance do", "what does R4 do"], { 1: [COUNT] }], [["R2 vs R4", "R4 vs R2", "R2 gegen R4", "Unterschied R2 R4", "R2 or R4 in cc", "R2 or R4 in peak", "R2 oder R4 im Peak", "is R2 enough"], { 1: ["Resonance steps: is R2 enough"], 3: [COPIES] }],
  [["do I need a cleanser", "do I need a cleanser in peak", "should I use a cleanser", "how does cleanse work", "is a cleanser needed"], { 1: [CLEAN] }],
  // eine Regel, die den Modus in der Überschrift trägt
  [["who receives in peak", "who should receive in peak", "how does receive work in peak", "who gets the serve in peak", "how does the serve work in peak", "who receives peak", "wer nimmt den Aufschlag an", "who does the opponent serve to"], { 1: [SERVE] }],
  [["is block good in cc", "block cc", "block in cc", "does block matter in cc", "how good is block in cc", "block value cc", "is block important in cc", "bringt Block was im CC"], { 2: [BLOCK] }],
  [["block together", "2 blockers", "when 2 players block", "do blocks add up", "whose block counts"], { 1: [MULTI] }],
  [["how does quick win work", "what does quick win mean", "quick win percentage", "quick win vs normal win", "does quick win give less points", "win without playing", "quick win in cc"], { 1: [QUICK] }],
  [["how does memory level work", "max memory level", "how to upgrade memories", "memory level effect", "what level should my memory be"], { 1: [LEVEL] }],
  [["how many copies do I need", "dupes needed in club contest"], { 1: [COPIES] }], [["can the libero set"], { 1: [R("On auto")] }], [["can I sub the libero", "sub libero in peak"], { 1: [R("Can I swap my libero")] }], [["how does the libero work in peak"], { 1: [R("Two players of the libero")] }],
  [["who can I sub out", "what stays after a sub", "substitution timing", "Substitutions", "what happens when I sub"], { 1: [SUBS] }], [["how many subs are allowed", "wie viele Wechsel habe ich im CC"], { 1: [CC] }],
  // beste Karten, auch ohne "best"
  [["beste Karten", "beste Charaktere", "wer ist der beste Charakter", "wer ist die beste Karte", "best characters", "best players", "best cards"], { 2: [RANK, PRANK] }], [["good cards for peak", "cards for peak"], { 1: [PRANK] }], [["which cards are good in cc", "good cards for cc", "gute Karten für CC"], { 1: [RANK] }],
  // ziehen ohne weiteres Wort, ein Banner, aber nicht "wie viele"
  [["should I pull", "soll ich ziehen", "soll ich jetzt ziehen", "best SP to pull", "which banner should I save for", "which banner should I pull", "should I pull on this banner", "für welches Banner soll ich sparen"], { 1: [SOON] }],
  [["how many pulls should I save for SP", "how many diamonds should I save for an SP"], { 1: ["Banner odds"], 2: ["Hub video: Gacha math"] }, [SOON]], [["200 pulls sp", "sp at 200 pulls"], { 1: [R("Which SP should I pick")] }],
  [["next memory banner", "which memory banner comes next", "welches Memory-Banner kommt als nächstes", "wann läuft das Memory-Banner", "memory banner schedule"], { 1: ["Memory banners"] }],
  [["memory banner pity", "how many pulls for a memory", "wie viele Züge brauche ich für eine Memory"], { 1: ["Banner odds"] }],
  [["next banner", "which next banner is best", "what is next banner", "best banner for peak", "cc banner"], { 1: [SOON], 2: ["Hub video: Global roadmap"] }],
  [["best SP to pull jp", "which SP should I pull in japan"], { 1: [R("Which SP should I pick")] }, [SOON]], [["should I buy diamonds", "soll ich Diamanten kaufen"], { 2: ["Real-money packs"] }, [SOON]],
  [["how many copies should I pull", "how many copies of SP should I pull"], { 1: [R("How many copies")] }], [["how to level up fast"], { 1: [R("My memory is at level")] }],
  // Angriffsarten sind keine Specialty, außer bei der Frage nach einem Team
  [["best team against power attack", "best cc team vs power spikes"], { 1: ["Best CC team Global vs Power"] }],
  // das Match dauert, nicht der Buff
  [["how long does cc morale last"], { 1: [MORALE] }], [["how long does cc buff last"], {}, [R("How many rallies")]],
  [["wie bekomme ich mehr Ausdauer", "Ausdauer erhöhen", "wie erhöhe ich Ausdauer", "how to get more stamina"], { 1: ["List: stamina"] }],
  // der ausgeschriebene Modus zählt wie die Abkürzung
  [["wer heilt Ausdauer in club contest", "who heals stamina in club contest", "wer gibt Ausdauer in peak challenge", "Ausdauer auffüllen", "wie spare ich Ausdauer in club contest", "wie bekomme ich Ausdauer zurück in cc"], { 1: ["List: stamina"] }], [["ist Ausdauer wichtig in club contest", "how does stamina work"], { 1: [R("How does stamina work")] }],
  // Budget: das Video der richtigen Region, bei genanntem Gegner hinter dem Bestteam
  [["budget team jp", "budget cc team japan"], { 1: ["Hub video: Best CC teams vs every boss + budget swaps (Japan)"] }], [["budget team vs Power", "budget cc team vs Quick", "budget team against Karasuno"], { 3: ["Hub video: Best CC teams vs every boss + budget swaps (Global)"] }],
  // Coach, Memory oder Block gegen eine Specialty: nicht zuerst die allgemeine Regel
  [["which coach against Block", "best coach against receive", "which memory against Block"], { 2: [vs("")] }], [["who can block against quick attacks"], { 5: ["List:"] }],
  [["best potentials for wing spikers", "best potentials for setters", "best potentials for opposite hitters"], { 1: [POT] }, ["List: all memories"]],
  [["how long is cc", "how long does cc take", "how long is a cc match"], { 1: [R("How many rallies")] }, [MORALE]], [["how long is a club contest match"], { 1: [R("How many rallies")] }],
  // der Modus selbst
  [["how does cc work", "how does club contest work", "club contest", "wie funktioniert CC"], { 1: [CC] }, ["List:"]], [["how does peak work", "how does peak challenge work", "how do points work in peak", "how do peak points work", "how to rank up in peak", "Peak Punkte", "wie steige ich im Peak auf"], { 1: [PEAK] }, ["List:"]],
  [["how do points work"], { 2: [CC, PEAK] }], [["how does the simulator work", "is the simulator accurate", "simulator accuracy in peak"], { 3: ["How accurate is the CC simulator"] }],
  // der Gegner der Woche, nicht wer den Gegner schwächt
  [["cc opponent", "opponent cc", "who is the cc opponent", "who is the opponent in cc", "what is the cc opponent", "cc opponent today", "CC Gegner", "wer ist der Gegner im CC"], { 1: [OPP] }, ["List:"]],
  // Codes, auch wenn ein Modus dabeisteht
  [["codes", "new codes", "gibt es neue Codes", "gibt es neue Codes im CC", "current codes in club contest", "where to enter codes"], { 1: [CODES] }],
  // die eigene Specialty des Teams
  [["best cc team block", "bestes CC Team Block", "best block cc team"], { 2: [vs("Power")] }], [["best cc team receive"], { 2: [vs("Quick")] }],
  // allgemeine Einträge bleiben vor den Regeln, in denen das Wort nur vorkommt
  [["Was bringt am meisten Rating?", "what gives rating"], { 1: ["What gives how much rating"] }], [["how many liberos are in the game", "all liberos"], { 1: ["List: all liberos"] }], [["how many diamonds are 200 pulls"], { 1: ["Banner odds"] }],
  // Test-Stand der Bestteams ("Tested in the game: ..."): kommt erst, wenn die Frage nach getestet/bestätigt fragt, und nie vor der Aufstellung.
  // (Die Einträge gibt es nur, solange teams/tested.json zum Team der Seite passt; tools/wissen/teststand-test.mjs prüft sie einzeln.)
  [["best cc team global vs power", "best cc team jp vs receive", "best peak defense team global", "help the sim", "substitutions", "what still counts after a substitution in the best cc team"], {}, [TESTED]],
  ...(DATA.chunks.some((c) => c.title === `${TESTED}: best CC team Global vs Power`) ? [[["best cc team global vs power tested in the game", "tested in the game best CC team Global vs Power"], { 1: [vs("Power")], 2: [`${TESTED}: best CC team Global vs Power`] }]] : []),
];
const bad = [];
let n = 0;
for (const [qs, want, never = []] of CASES) for (const q of qs) {
  const t = top(q); n++;
  for (const [k, l] of Object.entries(want)) for (const w of l) if (!t.slice(0, +k).some((x) => x.startsWith(w))) bad.push(`„${q}“: „${w}“ fehlt unter den ersten ${k}\n    ${t.join("\n    ")}`);
  for (const w of never) if (t.slice(0, 3).some((x) => x.startsWith(w))) bad.push(`„${q}“: „${w}“ gehört nicht nach vorn\n    ${t.join("\n    ")}`);
}
assert.deepEqual(bad, [], `${bad.length} von ${n} Kurzfragen falsch:\n${bad.join("\n")}`);
console.log(`Kurzfragen ok: ${n} Fragen`);
