// Prüft das gebaute Wissen (nach node tools/wissen/build.cjs): Findet die Suche des Web-Chats zu typischen Fragen den richtigen Eintrag,
// passt der Stand zum Simulator und bleibt der Prompt klein?   node tools/wissen/test.mjs
import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { searchWiki, bannerOverview, prepare } from "../../chat-api/hub.js";
import DATA from "../../chat-api/daten.js";
import { SYSTEM } from "../../chat-api/prompt.js";
import seite from "../cc-seite.cjs";

// cc/index.html: die ganze Seite, auch was sie erst bei Bedarf lädt
const root = new URL("../../", import.meta.url), read = (f) => (f === "cc/index.html" ? seite() : fs.readFileSync(new URL(f, root), "utf8"));
const bot = JSON.parse(read("discord/wissen.json")), ver = read("cc/index.html").match(/HFH\.VERSION = '([\d.]+)'/)[1];
assert.equal(bot.version, ver, "wissen.json passt nicht zum Simulator");
assert.ok(bot.files["10-beste-teams.md"].includes(ver));
assert.ok(!("00-ueber-emder.md" in bot.files), "interne Hinweise gehören nicht in die öffentliche Datei");
assert.ok(SYSTEM.length < 120000, `Prompt des Web-Chats: ${SYSTEM.length} Zeichen`);
assert.ok(!/\{\{[A-Z]+\}\}|claude\.ai\/artifact/.test(SYSTEM + JSON.stringify(bot)), "Platzhalter oder alter Link");
assert.ok(!/undefined|NaN|\[object Object\]/.test(JSON.stringify(bot)), "kaputter Text im Wissen");

prepare(DATA);
const first = (q) => (searchWiki(DATA, q).match(/^### (.*)$/m) || [])[1] || "";
for (const [q, want] of [
  ["Korai Winter Sports CC potentials", "CC potentials: Korai Hoshiumi (Winter Sports)"],
  ["Korai CC potentials why", "CC potentials why: Korai Hoshiumi (Winter Sports)"],
  ["Kageyama UR CC potentials", "CC potentials: Tobio Kageyama"],
  ["Kenma TE peak potentials", "Peak potentials: Kenma Kozume (Term-End)"],
  ["Kenma TE peak tier", "Peak tier list: Kenma Kozume (Term-End)"],
  ["Korai CC tier test", "Korai Hoshiumi (Winter Sports) CC tier test"],
  ["Korai CC resonance steps", "CC resonance steps: Korai Hoshiumi (Winter Sports)"],
  ["is R2 enough or do I need R4", "Resonance steps: is R2 enough"],
  ["best CC team Global vs Power", "Best CC team Global vs Power"],
  ["best CC team JP vs Quick", "Best CC team JP vs Quick"],
  ["peak meta global attack #1", "Peak meta: Global attack team #1"],
  ["peak meta jp defense #1", "Peak meta: JP defense team #1"],
  ["Ukai coach", "Keishin Ukai (coach)"],
  ["substitutions what stays after sub out", "Substitutions:"],
  ["how bonds work", "How bonds work"],
  ["codes", "Gift codes"],
  ["all debuff cleansers in game", "List: Debuff cleansers"],
  ["how accurate is the simulator", "How accurate is the CC simulator"],
  ["does the simulator match the real game", "How accurate is the CC simulator"],
  ["Wie genau ist der Simulator?", "How accurate is the CC simulator"],
  ["boss specialty Date Kogyo", "Club Contest opponent school of the week"],
  ["Karasuno boss specialty", "Club Contest opponent school of the week"],
]) assert.ok(first(q).startsWith(want), `"${q}" findet zuerst "${first(q)}", erwartet "${want}"`);
assert.match(bannerOverview(DATA, new Date()), /Club Contest opponent school this week: \w+/);
// Geprüfte Funde (fest/funde.json): jede Frage muss ihren Eintrag unter den ersten zwei Treffern haben. Anlass: Im Discord fragte jemand, wen der
// Libero bei zwei Mittelblockern auf 5 und 6 ersetzt. Die Regel stand im Änderungsprotokoll und weit hinten in einem Video, die Suche zeigte beides nie.
const FUNDE = JSON.parse(read("tools/wissen/fest/funde.json")).funde;
const heads = (q) => [...searchWiki(DATA, q).matchAll(/^### (.*)$/gm)].map((m) => m[1]);
const RAW_ID = new Map(DATA.release.map((x) => [x.name.toLowerCase(), x.id]));
for (const f of FUNDE) {
  const c = DATA.chunks.find((x) => x.kind === "finding" && x.id === f.id); assert.ok(c, `Fund ${f.id} fehlt im Wissen`);
  for (const q of f.ask) assert.ok(heads(q).slice(0, 2).includes(c.title), `Fund „${f.id}“: die Frage „${q}“ findet nur ${JSON.stringify(heads(q))}`);
}
assert.ok(FUNDE.some((f) => f.id === "libero-two-middles"));
// Vollständige Listen (listen.cjs): „Welche Karten …?“ muss die passende Liste ganz vorn finden. Anlass: Die Suche fand zu solchen Fragen nur
// einzelne Karten, und der Bot nannte die ersten fünf „alle“. Nur Fragen nach dem Besten („best setter“) gehören weiter zu Tierlisten und Teams.
const listOf = (t) => { const c = DATA.chunks.find((x) => x.kind === "list" && x.title.startsWith(`List: ${t}`)); assert.ok(c, `Liste „${t}“ fehlt`); return c; };
for (const [want, ...asks] of [
  ["who gives the opponent debuffs", "Which cards give the opponent debuffs?", "Welche Karten geben dem Gegner Debuffs?", "who applies debuffs", "debuffer cards"],
  ["who lowers the opponent's block", "Who lowers the opponent's block?", "Wer senkt den Block vom Gegner?", "Which cards reduce the enemy's block stat?", "opponent block debuff"],
  ["who lowers the opponent's receive", "Which players reduce the receive of the opponent?", "Welche Karten senken die Annahme des Gegners?"],
  ["who weakens the opponent's spikers", "Who applies Enrage?", "Welche Karten schwächen den Angriff vom Gegner?"],
  ["other debuffs on the opponent", "who can stop enemy ultimates", "cards that increase opponent cooldowns"],
  ["stamina", "Which cards heal stamina?", "Who drains the opponent's stamina?", "Welche Karten heilen Ausdauer?", "Who can heal my spiker's stamina?", "Welche Spieler geben Ausdauer zurück?"],
  ["which skills and resonances work from the bench", "Which cards work from the bench?", "Who buffs from the bench?", "Wer wirkt von der Bank?"],
  ["who shortens the team's cooldowns", "Which cards reduce ultimate cooldowns for the team?", "Wer kürzt Abklingzeiten?", "cooldown reduction cards"],
  ["who gives Team Morale", "Who gives Team Morale?", "Which cards have the Team Morale tag?", "Welche Karten geben Moral?", "Who gives the most morale?"],
  ["team buffs: who raises Awareness and Reflex", "Which cards buff Awareness", "who increases crit rate for the team"],
  ["team buffs: who raises Strength and Spirit", "Who raises Strength for the whole team?", "who gives strength to the whole team"],
  ["team buffs: who raises Attack Technique and Defense Technique", "Who gives Attack Technique?"],
  ["team buffs: who raises Basic Stats", "Which cards buff serve?", "Welche Karten machen das Team stärker?"],
  ["team buffs: who raises Block and Set", "which cards increase set stat"],
  ["unblockable spikes and dumps", "Which spikes can't be blocked?", "unblockable spikes", "which cards have unblockable ults", "Welche Angriffe kann man nicht blocken?"],
  ["guaranteed PERFECT or Critical touches", "Which cards guarantee a perfect receive?"],
  ["Debuff cleansers", "who removes debuffs", "Welche Karten entfernen Debuffs?"],
  ["which cards have a block skill", "which cards have a block skill?", "Welche Karten haben einen Block-Skill?"], ["which cards have a serve skill", "Which players have a serve ultimate?"],
  ["which cards have a set or setter dump skill", "Who has a setter dump?"], ["which cards have a spike", "which spikers have quick attack ults"],
  ["all wing spikers", "All SP wing spikers", "Welche Außenangreifer gibt es?"], ["all middle blockers", "Which middle blockers are SP?"], ["all setters", "Welche Karten sind Zuspieler?", "which setters exist"],
  ["all liberos", "list of all liberos", "how many liberos are in the game"],
  ["all SP and UR cards", "SP list", "Welche SP-Karten gibt es?", "which UR cards exist", "Welche SP kommen noch?"],
  ["all cards with the specialty Block", "Which cards have Block specialty?"], ["all cards with the specialty Receive", "Welche Karten haben Specialty Receive?"],
  ["highest stats at Lv 80", "Which card has the highest block stat?", "Wer hat den höchsten Annahme-Wert?"],
  ["all memories for liberos", "Which memories can a libero use?"],
]) for (const q of asks) assert.ok(first(q).startsWith(listOf(want).title), `Listenfrage „${q}“ findet zuerst „${first(q)}“, erwartet „List: ${want}“`);
for (const q of ["best setter in CC", "who is the best libero?", "Welcher Zuspieler ist der beste?", "Which memory for Korai?", "Wer nimmt auf Auto den Ball an?"]) assert.ok(!first(q).startsWith("List:"), `„${q}“ fragt nicht nach einer Liste: ${first(q)}`);
// Wer drinstehen muss und wer nicht (je Liste an den Skilltexten nachgelesen). Die meisten Namen hier fehlten einmal, weil ihr Satz anders gebaut ist als die übrigen
const textOf = (t) => (listOf(t), DATA.chunks.filter((x) => x.kind === "list" && x.title.startsWith(`List: ${t}`)).map((x) => x.text).join("\n"));
for (const [t, yes, no] of [
  ["stamina", ["Koshi Sugawara (After-School) (SP, Global 2026-02-04), S3", "Shinsuke Kita (SSR), R4", "Taketora Yamamoto (SR), S3", "Takanobu Aone (SSR), S1", "Bond KARASUNO Seniors"], ["Aran Ojiro (SSR), R4"]],
  ["which skills and resonances work from the bench", ["Akira Kunimi (Sports Festival)", "Shinsuke Kita (SSR), R2", "Lev Haiba (Term-End)", "Akinori Konoha (School Festival)", "Satori Tendo (Winter Break) (SP, Global 2026-06-10), R4"], ["Kenjiro Shirabu (Blazing Beach)", "Kenma Kozume (Term-End)"]],
  ["who shortens the team's cooldowns", ["Takanobu Aone (After-School) (SP, Global 2026-11-11), S1", "Kenjiro Shirabu (Blazing Beach)", "Reon Ohira (SSR), R4", "Coach Keishin Ukai", "Bond The Freak Quick (Shoyo Hinata [SSR card]"], ["Yu Nishinoya (After-School) (SP, Global 2026-01-21), S3"]],
  ["unblockable spikes and dumps", ["Kenma Kozume (Sakura)", "Takeru Nakashima (UR, Japan 2025-09-26, Global ≈ 2027-03-24), S3"], ["Korai Hoshiumi"]],
  ["who gives Team Morale", ["Kotaro Bokuto (UR, Global 2025-09-11), S1", "Keiji Akaashi (SSR), R2", "Haruki Komi (School Festival)"], []],
  ["Debuff cleansers", ["Kotaro Bokuto (School Festival)", "Motoya Komori (Winter Break)", "Takehito Sasaya (SSR), R2", "Hitoshi Ginjima (Cleanup)"], []],
  ["other debuffs on the opponent", ["Sachiro Hirugami (Winter Sports) (SP, Global 2026-08-05), R2: he performs a Jump Float Serve"], []],
  ["team buffs: who raises Awareness and Reflex", ["Motoya Komori (UR, Global 2025-12-03), R4", "Bond Term-End"], ["Coach Norimune Kurosu"]],
  ["team buffs: who raises Strength and Spirit", ["Tetsuro Kuroo (Fireworks Festival) (SP, Global 2026-04-01), S1", "Coach Ittetsu Takeda", "Coach Norimune Kurosu"], []],
  ["team buffs: who raises Attack Technique and Defense Technique", ["Motoya Komori (UR, Global 2025-12-03), S1", "Osamu Miya (UR, Global 2025-10-08), R4", "Satori Tendo (Winter Break) (SP, Global 2026-06-10), R4"], []],
  ["team buffs: who raises Power Attack", ["Takeharu Futamata (SR), R2", "Kenjiro Shirabu (SSR), S1", "Coach Tanji Washijo", "Coach Nobuteru Irihata"], ["Wakatoshi Ushijima (UR, Global 2025-08-28), S2", "Memory Power Attack Boost: ASAHI AZUMANE (SSR WS)"]],
  ["team buffs: who raises Receive and Save", ["Motoya Komori (UR, Global 2025-12-03), S3", "Daichi Sawamura (Practice) (SR), S3"], ["Memory Set Boost: KENMA KOZUME (SSR S)"]],
  ["team buffs: who raises Block and Set", ["Kanji Koganegawa (Practice) (SR), S3", "Takeharu Futamata (SR), S3", "Memory Set Boost: KENMA KOZUME (SSR S)"], ["Takanobu Aone (SSR), S3", "Kanji Koganegawa (SSR), R4", "Kenji Futakuchi (After-School)", "Kanji Koganegawa (Sports Festival) (SP, Global 2026-04-22), S1", "Rintaro Suna (SSR), S1"]],
]) { const x = textOf(t); for (const n of yes) assert.ok(x.includes(`- ${n}`), `Liste „${t}“: ${n} fehlt`); for (const n of no) assert.ok(!x.includes(`- ${n}`), `Liste „${t}“: ${n} gehört nicht hinein`); }
// Was im Spiel anders ist als im Skilltext, steht auch in der Liste hinter der Karte, aber nur, wenn es um ihr Thema geht
for (const [t, line, want] of [
  ["team buffs: who raises Awareness", /^- Akinori Konoha \(SSR\), R2: .*$/m, /→ Game data, not match-tested: All your players on the court get Set \+10 % and Awareness \+8 %/],
  ["other debuffs", /^- Takanobu Aone \(Blazing Beach\).*, S3: .*$/m, /→ In the game: .*again in every rally/],
  ["who lowers the opponent's block", /^- Taketora Yamamoto \(Sakura\).*, S3: .*$/m, /^(?!.*→)/],
]) assert.match((textOf(t).match(line) || [""])[0], want, `Liste „${t}“: Hinweis zu ${line}`);
// Fragen nach dem Besten und „wer außer X“: Die Liste kommt auch dann, wenn sie passt. „WS“ allein ist die Position, bei einem Spieler, den es so gibt, die Variante
for (const [q, want] of [
  ["best debuff cleansers", "List: Debuff cleansers"], ["who cleanses debuffs besides Bokuto", "List: Debuff cleansers"], ["Wer entfernt Debuffs außer Kita?", "List: Debuff cleansers"],
  ["Who besides Bokuto cleanses debuffs", "List: Debuff cleansers"], ["Which cards besides Bokuto SCF and Kita remove debuffs?", "List: Debuff cleansers"], ["Welche Karten außer Kita entfernen Debuffs?", "List: Debuff cleansers"], ["Who except Kita heals stamina", "List: stamina"], ["who can heal stamina besides the libero", "List: stamina"], ["strongest block stat", "List: highest stats"],
  ["best morale cards", "List: who gives Team Morale"], ["best card to heal stamina", "List: stamina"], ["Which WS cards are there?", "List: all wing spikers"], ["Welche SP WS gibt es?", "List: all wing spikers"], ["Korai WS", "Korai Hoshiumi (Winter Sports)"],
  // Ranglisten je Position (rang.cjs): Bis 23.12.2026 fanden diese Fragen nur Bonds („KARASUNO's Setter“)
  ["best setter in CC", "CC ranking: best setters"], ["who is the best libero?", "CC ranking: best liberos"], ["Wer ist der beste Libero im Peak?", "Peak ranking: best liberos"], ["bester Außenangreifer", "CC ranking: best wing spikers"],
  ["best WS", "CC ranking: best wing spikers"], ["strongest opposite hitter in CC", "CC ranking: best opposite hitters"], ["CC tier list", "CC ranking: best cards of all positions"], ["Is the next SP worth pulling?", "Hub video: Is the next SP worth pulling?"], ["who are the best characters in peak", "Peak ranking: best cards of all positions"],
]) assert.ok(first(q).startsWith(want), `„${q}“ findet zuerst „${first(q)}“, erwartet „${want}“`);
for (const [p, t] of [["WS", "all wing spikers"], ["MB", "all middle blockers"], ["S", "all setters"], ["OP", "all opposite hitters"], ["Li", "all liberos"]]) {
  const x = listOf(t).text.split("\n").slice(1), n = DATA.chunks.filter((c) => c.kind === "player" && new RegExp(`^[^–\\n]*– (SP|UR|SSR|SR|R|N) ${p},`).test(c.text)).length;
  assert.equal(x.length, n, `Liste „${t}“ hat ${x.length} Karten, im Wissen stehen ${n}`);
}
// Fragen nach einem ganzen Team: vorn steht das Bestteam, ohne Angabe gegen die Specialty des CC-Gegners dieser Woche, dazu das beste Peak-Team. Bis 23.12.2026
// fanden „Bestes Peak-Team“ nur Videos und „Welches Team gegen Power?“ zuerst eine Regel zu Oikawa
{
  const day = new Date("2026-12-23T12:00:00Z"), week = bannerOverview(DATA, day).match(/this week: [\w ]+ \(specialty (\w+)/)[1], cc = (reg, foe) => `Best CC team ${reg} vs ${foe}`;
  const top = (q) => [...searchWiki(DATA, q, 5, day).matchAll(/^### (.*)$/gm)].map((m) => m[1]);
  for (const [q, ...want] of [
    ["Which team is best?", cc("Global", week), "Peak meta: Global attack team #1"], ["Welches Team ist das beste?", cc("Global", week), "Peak meta: Global attack team #1"], ["Best lineup for club contest", cc("Global", week)],
    ["Which team against Power?", cc("Global", "Power")], ["Welche Aufstellung gegen Receive?", cc("Global", "Receive")], ["Bestes CC-Team Japan gegen Block", cc("JP", "Block")],
    ["Which team against Nekoma?", cc("Global", "Receive")], ["Welches Team gegen Date Kogyo?", cc("Global", "Block")], ["team vs Shiratorizawa JP", cc("JP", "Power")], ["Nekoma team against Karasuno", cc("Global", "Quick")], ["Which team against the Karasuno boss?", cc("Global", "Quick")],
    // im Club Contest ist die Schule der Gegner, auch ohne "gegen"
    ["best team for club contest Nekoma", cc("Global", "Receive")], ["Which team should I use for Shiratorizawa in CC", cc("Global", "Power")], ["bestes CC Team Nekoma", cc("Global", "Receive")], ["what is the best team for Nekoma week", cc("Global", "Receive")], ["best team to defeat Karasuno", cc("Global", "Quick")], ["Welches Team für Nekoma?", cc("Global", "Receive"), "Nekoma (school)"],
    ["team for Nekoma week", cc("Global", "Receive")], ["Lineup for Nekoma week", cc("Global", "Receive")], ["CC team Nekoma", cc("Global", "Receive"), "Nekoma (school)"], ["team for Nekoma", cc("Global", "Receive"), "Nekoma (school)"], ["best team for the week of Nekoma", cc("Global", "Receive")],
    ["best team with SSR for Nekoma", cc("Global", "Receive")], ["Bestes Team nur mit SSR für Nekoma", cc("Global", "Receive")], ["best team from Global for Nekoma", cc("Global", "Receive")], ["best team with Karasuno players against Nekoma", cc("Global", "Receive")], ["best team against Seijoh", cc("Global", "Power")], ["best team against the boss this week", "Club Contest opponent school", cc("Global", week)],
    // "power team" = Team mit dieser Specialty (im CC das gegen die Specialty, die sie kontert), "against power" = der Gegner
    ...["Global", "JP"].flatMap((reg) => DATA.chunks.map((c) => c.title.match(new RegExp(`^(Best CC team ${reg} vs \\w+) \\(own specialty (\\w+)\\)`))).filter(Boolean).flatMap(([, t, own]) => [[`best ${own.toLowerCase()} team ${reg}`, t], [`bestes ${own}-Team ${reg}`, t]])),
    // genau das Team mit dieser Nummer
    ...DATA.chunks.filter((c) => c.kind === "peak-team").flatMap((c) => [...c.title.matchAll(/(Global|JP) (attack|defense) team #(\d+)/g)].flatMap(([t, reg, side, n]) => [[`peak meta ${reg} ${side} team #${n}`, c.title], [`Peak meta: ${t}`, c.title]])),
    ["best peak team", "Peak meta: Global attack team #1"], ["Bestes Peak-Team Abwehr", "Peak meta: Global defense team #1"], ["best Peak attack team Japan", "Peak meta: JP attack team #1"],
  ]) want.forEach((w, i) => assert.ok(top(q)[i]?.startsWith(w), `Teamfrage „${q}“: Treffer ${i + 1} ist „${top(q)[i]}“, erwartet „${w}“`));
  // "mit Spielern von Karasuno" meint die eigene Schule und nicht den Gegner: vorn ihr Eintrag mit Spielern und Schulbonus
  for (const q of ["best team with Karasuno players", "best Karasuno team", "Karasuno lineup", "Bestes Team mit Karasuno", "best CC team with only Karasuno cards", "bestes Team aus Spielern von Karasuno", "best Karasuno team for club contest", "best Karasuno team for peak", "Karasuno lineup for CC",
    "which Karasuno team for CC", "best CC Karasuno team", "best Karasuno lineup for beginners", "best CC team using Karasuno", "I play Karasuno, best team for CC", "best team around Karasuno for CC", "best cc team where everyone is Karasuno", "Best CC team, all Karasuno", "which team to use for Karasuno school bonus",
    "best Karasuno defense team"]) assert.ok(top(q)[0].startsWith("Karasuno (school)"), `„${q}“ findet zuerst „${top(q)[0]}“`);
  // Wer gemeint ist, bleibt oft offen ("I play Nekoma"): Das Team gegen die Schule und ihr eigener Eintrag stehen dann beide unter den ersten drei
  for (const q of ["CC is Nekoma, best team", "we play Nekoma in CC, best team", "best team, I have Nekoma in club contest", "Nekoma best cc team", "best Nekoma team for club contest", "Which team to use for Nekoma"])
    assert.ok(["Nekoma (school)", cc("Global", "Receive")].every((w) => top(q).slice(0, 3).some((t) => t.startsWith(w))), `„${q}“: ${top(q)}`);
  for (const q of ["Bestes Team um Nekoma zu besiegen", "Welches Team um Nekoma zu schlagen?", "Which team to use Nekoma week", "which team should I use, Nekoma is the opponent", "What team is best when the enemy is Nekoma"]) assert.ok(top(q)[0].startsWith(cc("Global", "Receive")), `„${q}“ findet zuerst „${top(q)[0]}“`);
  // Nach Karten, einer Position oder einer Wirkung gefragt: Liste, Rangliste oder Regel wie ohne die Schule, das Team gegen sie nur dazu
  assert.ok(top("Which cards heal the team in Nekoma week").slice(0, 2).some((t) => /^List: .*stamina/i.test(t)), `Heiler: ${top("Which cards heal the team in Nekoma week")}`);
  assert.ok(top("which libero for my team in Nekoma week")[0].startsWith("List: all liberos"), `Libero: ${top("which libero for my team in Nekoma week")}`);
  for (const q of ["which libero for my team in Nekoma week", "Which SP helps my team for Nekoma week"]) assert.ok(top(q).some((t) => !/^(Best CC team|Peak meta)/.test(t)) && top(q).some((t) => t.startsWith(cc("Global", "Receive"))), `„${q}“: ${top(q)}`);
  for (const [q, want] of [["how many Karasuno players do I need for the bonus", "Karasuno"], ["Which cards are from Itachiyama", "Itachiyama"], ["who is in Kamomedai", "Kamomedai"], ["Welche Spieler hat Fukurodani?", "Fukurodani"], ["Date Tech cards", "Date Kogyo"], ["Seijoh team", "Aoba Johsai"]]) assert.equal(top(q)[0], `${want} (school)`, q);
  for (const [q, want] of [["Which Nekoma cards heal", "List: stamina"], ["Which Karasuno players lower the opponent's block", "List: who lowers the opponent's block"]]) assert.ok(top(q)[0].startsWith(want), `„${q}“ findet zuerst „${top(q)[0]}“`);
  assert.equal(top("all school bonuses")[0], "All school bonuses at a glance"); assert.equal(top("Welche Schulboni gibt es?")[0], "All school bonuses at a glance"); assert.ok(top("Karasuno school bonus")[0].startsWith("Karasuno (school)"));
  assert.ok(top("best Itachiyama team")[0].startsWith("Itachiyama (school)") && top("best team with Kamomedai players")[0].startsWith("Kamomedai (school)"), "auch Schulen, die im Club Contest nie der Gegner sind");
  // Team-Wertung und Team-Moral sind keine Frage nach einer Aufstellung
  for (const [q, want] of [["Karasuno team rating", "Checked rule: What does the team rating do"], ["Which Karasuno bond gives team morale", "Checked rule: How does Team Morale Awakening start"]]) assert.ok(top(q)[0].startsWith(want), `„${q}“ findet zuerst „${top(q)[0]}“`);
  // Nächste Woche ist eine andere Schule dran: das Team gegen ihre Specialty, fünf Wochen lang
  for (let w = 0; w < 5; w++) {
    const d = new Date(+day + w * 6048e5), next = cc("Global", bannerOverview(DATA, d).match(/next week: [\w ]+ \(specialty (\w+)/)[1]), at = (q) => [...searchWiki(DATA, q, 5, d).matchAll(/^### (.*)$/gm)].map((m) => m[1]).slice(0, 3);
    for (const q of ["best team for next week's club contest", "Welches Team brauche ich nächste Woche?", "best cc team next week", "bestes Team gegen den nächsten Gegner"]) assert.ok(at(q).some((t) => t.startsWith(next)), `„${q}“ am ${d.toISOString().slice(0, 10)}: ${at(q)} statt ${next}`);
  }
  // Was ist neu: das Spiel, der Simulator, der Client und die App getrennt. Einträge zu Client und App nur, wenn die Frage sie nennt
  for (const [q, want] of [["cc simulator update", /^CC simulator update/], ["peak simulator update", /^Peak simulator update/], ["latest changes", /^CC simulator update/], ["Was ist neu im Simulator?", /^CC simulator update/], ["what is new in the client", /^HFH Client: what is new/], ["newest version of the app", /^Android app/],
    ["neueste Version der App", /^Android app/], ["client download", /^HFH Client for Windows/], ["Can I get banned?", /^HFH Client: is it safe/], ["what's new in the game", /^What's new:/], ["Which cards are new in Global?", /^What's new:/]]) assert.match(top(q)[0] || "", want, `„${q}“ findet zuerst „${top(q)[0]}“`);
  const logs = top("cc simulator update").map((t) => +t.match(/(\d+) \(/)?.[1]).filter(Boolean); assert.deepEqual(logs, [...logs].sort((a, b) => b - a), "Änderungsprotokolle: die neueste Version zuerst");
  assert.ok(top("who is the boss this week")[0].startsWith("Club Contest opponent school"), "der Gegner der Woche ist keine Teamfrage");
}
// Nennt die Frage eine Karte genau (Variante oder Seltenheit), kommt ihr eigener Eintrag zuerst, keine Regel über eine andere Fassung desselben Spielers
for (const [q, want] of [
  ["Tanaka Sakura R4", /^CC resonance steps: Ryunosuke Tanaka \(Sakura\)$/], ["Bokuto SCF memory", /^CC memory test: Kotaro Bokuto \(School Festival\)$/], ["Shirabu BB skills", /^Kenjiro Shirabu \(Blazing Beach\)$/],
  ["Sugawara WS skills", /^Koshi Sugawara \(Winter Sports\)$/], ["best team around Bokuto SCF", /^Kotaro Bokuto \(School Festival\) CC tier test$/], ["Tanaka SSR R4", /Tanaka \(SSR\)|^CC resonance steps: Ryunosuke Tanaka$/],
  // Spitzname und Kürzel, sr4 = Resonanz 4, zwei Spieler mit demselben Vornamen, Team um eine Karte = ihr eigenes Bestteam (nie der Tausch in ein Meta-Team)
  ["Suga WS", /^Koshi Sugawara \(Winter Sports\)$/], ["Hoshi WS", /^Korai Hoshiumi \(Winter Sports\)$/], ["Kuroo Flag", /^Tetsuro Kuroo \(School Flag\)$/], ["Korai sr4", /^CC resonance steps: Korai Hoshiumi \(Winter Sports\)$/], ["Rintaro Numajiri", /^Rintaro Numajiri$/], ["So Inuoka", /^So Inuoka$/],
  ["best team for Korai WS", /^Korai Hoshiumi \(Winter Sports\) CC tier test$/], ["Wer passt neben Bokuto SCF ins Team?", /^Kotaro Bokuto \(School Festival\) CC tier test$/], ["Which team should I build around Atsumu WB?", /^Atsumu Miya \(Winter Break\) CC tier test$/], ["Bestes Peak-Team mit Korai", /^Peak meta role: Korai Hoshiumi \(Winter Sports\)$/],
  ["Should I pull Yaku FF?", /^Morisuke Yaku \(Fireworks Festival\) CC tier test$/],
]) assert.match(first(q), want, `„${q}“ findet zuerst „${first(q)}“`);
assert.doesNotMatch(searchWiki(DATA, "Rintaro Numajiri"), /NOTE: no variant/, "der Vorname allein darf nicht auf Rintaro Suna zeigen");
// Ein Global-Team der Peak-Meta mit einer Karte oder Memory, die in Global noch fehlt, sagt das dazu, im Eintrag und in der Liste im Prompt. Einen Coach, den es nur in Japan gibt, hat keins
{
  const never = DATA.release.filter((x) => !x.gl).map((x) => x.name), jpCoach = DATA.chunks.filter((c) => c.kind === "coach" && /Only in Japan so far/.test(c.text)).map((c) => c.title.replace(" (coach)", ""));
  assert.ok(never.includes("Takeru Nakashima") && jpCoach.includes("Norimune Kurosu"), "Karten oder Coaches, die in Global fehlen, sind anders benannt als bisher");
  const mems = new Map(DATA.chunks.filter((c) => c.kind === "memory").map((c) => [c.title.replace(" (memory)", "").toLowerCase(), (c.text.match(/In Global from (\S+) on/) || c.text.match(/Only in Japan so far/) || [])]));
  for (const c of DATA.chunks.filter((x) => x.kind === "peak-team" && /^Peak meta: Global/.test(x.title))) {
    const line = (k) => (c.text.match(new RegExp(`^${k}.*$`, "m")) || [""])[0], up = line("Lineup at kick-off") + line("Substitutions"), miss = never.filter((x) => up.replace(/\(memory [^()]*(?:\([^()]*\))?\)/g, "").includes(x)), says = line("(?:Newest card|Newest memory|Not playable)");
    assert.ok(!jpCoach.some((x) => line("Coach: ").startsWith(`Coach: ${x}`)), `${c.title}: Den Coach gibt es in Global nicht (HFH.GL_MISSING_COACH in peak/index.html, danach node tools/peak/global.cjs)`);
    for (const x of miss) assert.ok(new RegExp(`Not playable on Global exactly like this:.*${x.replace(/[()]/g, "\\$&")}`).test(says), `${c.title}: sagt nicht, dass ${x} in Global fehlt`);
    let jpMem = false;
    for (const [, name] of up.matchAll(/\(memory ([^()]*(?:\([^()]*\))?)\)/g)) {
      const m = mems.get(name.trim().toLowerCase()); assert.ok(m, `${c.title}: die Memory „${name}“ hat keinen Eintrag`);
      if (m[1]) assert.ok((says.match(/on Global from (\S+)\./) || ["", ""])[1] >= m[1], `${c.title}: braucht ${name}, in Global erst ab ${m[1]}, sagt das aber nicht`);
      else if (m.length) { jpMem = true; assert.match(says, /Not playable on Global exactly like this/, `${c.title}: ${name} fehlt in Global`); }
    }
    if (!miss.length && !jpMem) assert.ok(!/Not playable/.test(says), `${c.title}: angeblich nicht spielbar, aber es fehlt nichts`);
  }
  for (const l of bot.files["12-peak.md"].split("## JP: beste")[0].split("\n")) { if (/Nakashima/.test(l)) assert.match(l, /in Global so noch nicht spielbar/, "12-peak.md: " + l.slice(0, 80)); assert.doesNotMatch(l, /Coach (?:Kurosu|Takeda)/, "12-peak.md: " + l.slice(0, 80)); }
  // Die Regel selbst, unabhängig davon, welche Teams gerade in der Meta stehen
  const check = createRequire(import.meta.url)("./global.cjs")({ made: "2026-12-01", release: [{ id: 5304, jp: "2026-07-01", gl: "2027-01-06" }, { id: 2301, jp: "2026-08-01", gl: null, glEst: "2027-03-24" }, { id: 1503, jp: "2026-01-01", gl: "2026-01-01" }] });
  const team = (o) => ({ slots: { 1: { id: 1503, memory: { id: 211503 } } }, bench: [], ...o });
  assert.equal(check(team({})), null, "alles in Global, aber ein Hinweis");
  assert.deepEqual([check(team({ bench: [{ id: 1503, memory: { id: 215304 } }] })).last.mem, check(team({ libero: { id: 5304, memory: { id: 215304 } } })).last.mem], [215304, undefined], "Memory einer Karte, die in Global noch fehlt");
  assert.equal(check(team({ bench: [{ id: 2301 }] })).never.length, 1, "Karte, die in Global noch nie auf einem Banner war");
}
// „Nur in Japan“ steht nur bei Memorys und Bonds, deren Karte noch keinen Tag in Global hat; sonst steht der Tag da
{
  const rel = new Map(DATA.release.map((x) => [x.name, x])); let n = 0;
  for (const c of DATA.chunks) {
    for (const [, who] of c.text.matchAll(/Only in Japan so far: it belongs to (.+?), Global ≈/g)) { assert.ok(rel.has(who) && !rel.get(who).gl, `${c.title}: „nur in Japan“, aber ${who} ist seit ${rel.get(who)?.gl} in Global`); n++; }
    for (const [, d, who] of c.text.matchAll(/In Global from (\S+) on \(with (.+?)\), before that day only in Japan/g)) assert.equal(rel.get(who)?.gl, d, `${c.title}: Global-Tag von ${who}`);
  }
  assert.ok(n >= 5, `nur ${n} Einträge mit „nur in Japan“ gefunden, hat sich der Satz geändert?`);
}
// Neue und kommende Karten in Global: Liste im Prompt und Einträge der Suche. Anlass: Zu Bokuto (School Festival) stand im Wissen „bringt den besten
// Global-Teams fast nichts“, weil nur der Tausch in die heutigen Teams zählte. Das neue Bestteam mit ihm ist bis zu 29 % stärker.
const SOON = (bot.files["10-beste-teams.md"].split("## Neu und bald in Global")[1] || "").split("\n"), soon = DATA.chunks.filter((c) => c.kind === "cc-soon");
assert.ok(soon.length > 10, "keine kommenden Karten im Wissen");
for (const c of soon) {
  const name = c.title.replace("CC value for Global: ", ""), row = SOON.find((l) => l.startsWith(`- ${name} (`)), r = DATA.release.find((x) => x.id === c.id), neu = /^New best team from his release on/m.test(c.text);
  assert.ok(row, `${name} fehlt in der Liste „Neu und bald in Global“`);
  assert.ok(row.includes(r.gl || r.glEst) && c.text.includes(r.gl || r.glEst), `${name}: Global-Tag fehlt`);
  assert.equal(/neues Team/.test(row), neu, `${name}: „neues Team“ nur an einer der beiden Stellen`);
  assert.ok(!neu || !/Verdict: brings the best Global CC teams almost nothing/.test(c.text), `${name}: Urteil aus dem Tausch, obwohl es ein neues Bestteam mit ihm gibt`);
  // Ein Gegner ohne neues Team steht als Strich da, sonst liest das Modell „0 %“ und lässt den Tausch weg
  const team = neu && c.text.match(/^New best team from his release on.*$/m)[0];
  if (neu) assert.deepEqual(row.match(/neues Team ([^%]+) %/)[1].split(" / ").map((x) => x !== "–"), ["Receive", "Power", "Quick", "Block"].map((o) => team.includes(`vs ${o} `)), `${name}: Striche in „neues Team“ stimmen nicht`);
  // Peak: Liste und Eintrag müssen dasselbe Urteil haben
  const pk = DATA.chunks.find((x) => x.kind === "peak-soon" && x.id === c.id), said = row.match(/Peak (nicht gemessen|neues bestes Team|echtes Upgrade|kleines Upgrade|kein Upgrade)/)[1];
  assert.equal(pk ? pk.text.match(/Verdict: (no upgrade|a small upgrade|a real upgrade|a new best team)/)[1] : "", { "nicht gemessen": "", "kein Upgrade": "no upgrade", "kleines Upgrade": "a small upgrade", "echtes Upgrade": "a real upgrade", "neues bestes Team": "a new best team" }[said], `${name}: Peak-Urteil in Liste und Eintrag verschieden`);
  // „geht erst ab“ nennt die Karte, die dem Team auf der Seite noch fehlt, auf der er vorn ist, nicht die eines schwächeren Teams der anderen Seite
  const ab = row.match(/neues bestes Team \(geht erst ab (.*?\))\)/);
  if (ab) assert.ok(new RegExp(`^- Best calculated (${pk.text.match(/every other Global (.*?) team possible/)[1].split(" and ").join("|")}) team .*possible from ${ab[1].replace(/[()]/g, "\\$&")}\\.`, "m").test(pk.text), `${name}: „geht erst ab“ passt nicht zum Team`);
}
const SD = JSON.parse(read("cc/index.html").match(/HFH\.SOON = (\{.*\});?\s*$/m)[1]), neuesTeam = SD.tl, spOrder = JSON.parse(read("cc/index.html").match(/HFH\.SP_ORDER = (\[[\d,\s]*\])/)[1]);
// ab hier nennt extra.cjs den Zugewinn eines neuen Teams: nach der letzten Karte, die schon in Global ist. HFH.GLOBAL_LAST rückt an jedem Release-Tag weiter, SOON.now erst mit der nächsten Teamsuche
const heuteBis = Math.max(spOrder.indexOf(+(read("cc/index.html").match(/HFH\.GLOBAL_LAST = (\d+)/) || [])[1]), SD.now || 0);
for (const o of Object.keys(neuesTeam)) for (const g of neuesTeam[o]) { const c = soon.find((x) => x.id === spOrder[g.a]); if (c && g.nd === g.a && g.a > heuteBis) assert.ok(c.text.includes(`${g.sc} M instead of`), `${c.title}: neues Bestteam gegen ${o} fehlt`); }
// Die heutigen Global-Teams sind viel gründlicher gesucht als die Teams späterer Zeitpunkte. Aus dem bloßen Abstand der Scores wurden bei Bokuto (School Festival) +5 bis +10 % statt
// +14 bis +29 % (SOON.fair, zwei Teams derselben Suche). Er muss gegen alle vier Gegner ein neues Team mit deutlichem Zugewinn haben
if (SD.fair && heuteBis < spOrder.indexOf(5505)) { const row = SOON.find((l) => l.startsWith("- Kotaro Bokuto (School Festival) (")), v = ((row || "").match(/neues Team ([^%]+) %/) || ["", ""])[1].split(" / ").map(Number); assert.ok(v.length === 4 && v.every((x) => x >= 10), `Bokuto (School Festival): Zugewinn mit neuem Team steht mit ${v.join(" / ")} % da`); }
// Wer schon im heutigen Team steht, hat dort keinen Tausch: ein Strich, nicht „0 %“ (das läse sich wie „bringt nichts“)
for (const c of soon) { const t = SOON.find((l) => l.startsWith(`- ${c.title.replace("CC value for Global: ", "")} (`)).match(/getauscht ([^%]+) %/)[1].split(" / "); ["receive", "power", "quick", "block"].forEach((o, i) => { const g = SD.tl[o].find((x) => x.a === SD.now); assert.equal(t[i] === "–", !!g && [...g.s, ...g.e, g.li, ...(g.x || [])].includes(c.id), `${c.title}: „getauscht“ gegen ${o}`); }); }
// Peak-Tierliste: Karten, die nur in den JP-Teams gemessen sind, tragen ihren Global-Tag. „nur JP“ stand auch bei Karten, die längst in Global sind
for (const l of bot.files["12-peak.md"].split("\n").filter((l) => /nur in den JP-Teams gemessen/.test(l))) assert.match(l, /in Global (etwa )?ab \d{4}-\d\d-\d\d/, `Global-Tag fehlt: ${l}`);
assert.ok(!/nur JP ·|JP only so far/.test(JSON.stringify(bot)), "„nur JP“ ohne Datum im Wissen");
// Alltagsfragen, die bis 23.12.2026 nichts oder nur ein altes Video fanden: Geld, Rating, Banner, Peak-Regeln, tägliche Grenzen, Client, App, Seiten
for (const [want, ...asks] of [
  ["Real-money packs and passes", "is the monthly pass worth it", "which pack gives the most value", "Welcher Pass lohnt sich?"],
  ["What gives how much rating", "how to increase my rating", "how much rating does a coach give", "Was bringt am meisten Rating?"],
  ["Banner odds, pity, cost", "UR banner pity", "how many pulls until a UR is guaranteed", "does pity carry over to the next banner", "what do you get at pull 200 on the SP banner", "Wie viele Züge brauche ich für eine SP garantiert?", "Was bekomme ich bei 200 Zügen?"],
  ["Peak Challenge rules", "how many peak attempts per day", "when does the peak season end", "how many points do I lose in peak defense", "Wie viele Punkte bringt ein Sieg im Peak?", "Wie viele Punkte braucht man für Ace?"],
  ["HFH Client: is it safe", "is the client safe", "can I get banned for using the client", "Ist der Client sicher?", "ist der Client gegen die Regeln", "Verstößt der Client gegen die Regeln?"],
  ["HFH Client: how to install", "Wie installiere ich den Client?", "how do I uninstall the client"],
  ["Android app \"Fly High Hub\"", "how do I install the android app", "Gibt es eine App fürs Handy?"],
  ["Help test the simulator", "how can I help the sim", "how do I get the Sim Helper role"],
  ["Weekly meta report of", "what changed in the tier list", "Was hat sich diese Woche geändert?"],
  ["How to use the page \"Team Builder\"", "how do I use the team builder"],
]) for (const q of asks) assert.ok(first(q).startsWith(want), `„${q}“ findet zuerst „${first(q)}“, erwartet „${want}“`);
for (const q of ["what is new in the client", "Was ist neu im Client?"]) assert.ok(heads(q).slice(0, 2).some((t) => t.startsWith("HFH Client: what is new")), `„${q}“: ${heads(q)}`);
// Die Zahlen kommen aus den Seiten; hier nur, was sich nicht von selbst ändert: Pity, Punkte, Ränge, und dass nichts Internes hineinrutscht
const one = (kind, t = "") => { const l = DATA.chunks.filter((c) => c.kind === kind && c.title.startsWith(t)); assert.equal(l.length, 1, `${kind} „${t}“: ${l.length} Einträge`); return l[0].text; };
for (const t of ["0.1 % per pull", "pull 140 is guaranteed", "1 copy: 109 pulls for half of all players, 126 to be 90 % sure (18,900 diamonds)", "2 copies: 200 pulls for half", "3 copies: 218 pulls for half", "pull 200: a free copy"]) assert.ok(one("gacha", "Banner odds").includes(t), `Banner: „${t}“ fehlt`);
// Reruns (wiederkehr.cjs), hier noch einmal unabhängig aus dem Release-Plan gezählt
{ const t = one("gacha", "Limited players and reruns"), line = (w) => t.split("\n").find((z) => z.startsWith(w)) || "", nm = (id) => DATA.release.find((c) => c.id === id).name;
  for (const r of ["SP", "UR"]) {
    const n = {}; for (const b of DATA.banners.gl) if (b.kind === r && b.c.length === 1) (n[b.c[0]] = n[b.c[0]] || []).push(b.s.slice(0, 10));
    const ids = Object.keys(n).map(Number), once = ids.filter((i) => n[i].length === 1).sort((x, y) => (n[x][0] < n[y][0] ? -1 : 1)), z = line(`${r} players on Global`);
    assert.ok(z.includes(`${ids.length - once.length} of ${r === "SP" ? "the " : ""}${ids.length}`), `Reruns ${r}: ${ids.length - once.length} von ${ids.length}, im Eintrag „${z.slice(0, 90)}“`);
    if (r === "SP") { const l = line("Only one banner of their own"); for (const i of once) assert.ok(l.includes(`${nm(i)} ${n[i][0]}`), `Reruns: ${nm(i)} fehlt`); assert.ok(l.indexOf(nm(once[0])) < l.indexOf(nm(once[once.length - 1])), "Reruns: Wer am längsten wartet, steht vorn"); }
  }
  for (const reg of ["gl", "jp"]) for (const b of DATA.banners[reg]) if (b.c.length > 1 && !/Beginner/.test(b.name)) assert.ok(t.includes(b.s.slice(0, 10)), `Auswahl-Banner ab ${b.s} fehlt`); }
// Dasselbe für die Memorys, gezählt in wiki/lib/membanner.js
{ const t = one("gacha", "Limited memories and reruns"), gl = JSON.parse(read("wiki/lib/membanner.js").match(/const D = (\{[\s\S]*?\});\n/)[1]).gl, n = {};
  for (const b of gl) if (!b.sel) n[b.m[0]] = (n[b.m[0]] || 0) + 1; else assert.ok(t.includes(`${b.s.slice(0, 10)} to ${b.e.slice(0, 10)} (${b.m.length} memories)`), `Memory-Auswahl-Banner ab ${b.s} fehlt`);
  assert.ok(t.includes(`${Object.values(n).filter((x) => x > 1).length} of ${Object.keys(n).length} SP memories`), "Memorys mit zweitem Banner"); }
assert.match(heads("how do coffee milk vouchers work")[0], /^Checked rule: What are Healthy Milk, Banana Milk and Coffee Milk/);
for (const w of ["Banner odds, pity, cost", "Checked rule: How many copies of a card do I need"]) assert.ok(heads("how do coffee milk vouchers work").slice(0, 3).some((t) => t.startsWith(w)), `Kaffeemilch: ${heads("how do coffee milk vouchers work")}`);
// Fragen aus dem Bot-Log und aus der Prüfung am 23.12.2026: Region und Modus sagen nichts über die Liste, "apply debuff" sucht keine Entferner, fremde Regeln bleiben hinten
for (const [q, want] of [
  ["global debuff cards", "List: who gives the opponent debuffs"], ["apply debuff", "List: who gives the opponent debuffs"], ["debuff opponent blockers global", "List: who lowers the opponent's block"], ["remove debuffs jp", "List: Debuff cleansers"], ["highest Receive JP", "List: highest stats"],
  ["JP receive ranking", "List: highest stats"], ["receive stat ranking Japan", "List: highest stats"], ["top receive cards", "List: highest stats"], ["best receivers JP", "List: highest stats"], ["who is the best receiver", "List: highest stats"], ["best power attack", "List: highest stats"],
  ["best setters", "CC ranking: best setters"], ["best blockers", "CC ranking: best middle blockers"], ["best libero", "CC ranking: best liberos"],
  ["recommend lev term end potential", "CC potentials: Lev Haiba (Term-End)"], ["best korai rec rotation", "Korai Hoshiumi (Winter Sports)"], ["Peak Regeln", "Peak Challenge rules"],
  ["bester Annehmer", "List: highest stats"], ["Wer muss in Peak den Aufschlag annehmen?", "Checked rule: Who has to receive the serve"], ["Wer ist der beste Annehmer", "List: highest stats"], ["awareness down", "List: other debuffs"], ["strength down", "List: other debuffs"], ["morale down cards", "List: other debuffs"], ["basic stats down cards", "List: other debuffs"],
  ["who increases the cooldown of ultimates", "List: other debuffs"], ["is the app allowed", "HFH Client: is it safe"], ["Ist die App erlaubt", "HFH Client: is it safe"], ["is it a risk to use the app", "HFH Client: is it safe"], ["Ist das Tool erlaubt", "HFH Client: is it safe"], ["is the simulator allowed", "HFH Client: is it safe"],
  ["terms of service", "HFH Client: is it safe"], ["ist das verboten", "HFH Client: is it safe"], ["Was sind die Regeln", "Peak Challenge rules"], ["Regeln", "Peak Challenge rules"], ["what are the rules", "Peak Challenge rules"],
  ["Which cards give a debuff that is actually labelled as a debuff", "List: who gives the opponent debuffs"], ["is Kurosu bad for my awareness", "Checked rule: Is the −30 % Awareness of Coach Kurosu"],
  ["Welche SP soll ich nehmen", "Checked rule: Which SP should I pick"], ["Welchen SP soll ich wählen", "Checked rule: Which SP should I pick"], ["SP Empfehlung", "Checked rule: Which SP should I pick"], ["which SP do you recommend", "Checked rule: Which SP should I pick"], ["Wunsch SP", "Checked rule: Which SP should I pick"],
  ["wer ist der nächste Gegner", "Club Contest opponent school"], ["cc rotation", "Club Contest opponent school"], ["order of opponents cc", "Club Contest opponent school"], ["school rotation", "Club Contest opponent school"], ["opponent order", "Club Contest opponent school"], ["cc boss order", "Club Contest opponent school"],
  ["stamina rules", "Checked rule: How does stamina work"], ["rules for stamina", "Checked rule: How does stamina work"], ["who gives longer cooldown reduction", "List: who shortens the team's cooldowns"], ["was zuerst kaufen", "Checked rule: Which shops are there"], ["welches Paket zuerst kaufen", "Real-money packs and passes"],
  ["best memory for Akaashi in cc", "CC memory test: Keiji Akaashi"], ["Shirabu BB potential set crit", "CC potentials: Kenjiro Shirabu (Blazing Beach)"],
  ["Regel für Auswechslungen", "Checked rule: How do substitutions work"], ["who gives strength to the whole team", "List: team buffs: who raises Strength"], ["who gives awareness to the team", "List: team buffs: who raises Awareness"],
]) assert.ok(first(q).startsWith(want), `„${q}“ findet zuerst „${first(q)}“, erwartet „${want}“`);
for (const q of ["Lev resonance 4", "does Lev resonance 4 work"]) assert.ok(heads(q).slice(0, 2).some((t) => t.startsWith("Checked rule: What does Resonance IV of Lev (Term-End)")), `„${q}“: ${heads(q)}`);
// Vergleich der neuen Suche mit der alten auf der Live-Seite an 2.812 Fragen (23.12.2026): Diese Alltagsfragen fanden eine Zeit lang etwas Schlechteres als vorher
// oder noch nie das Richtige. [erster Treffer, Fragen]
for (const [want, ...asks] of [
  ["Resonance steps: is R2 enough", "lohnt sich R4", "lohnt sich R4 wirklich", "welche Karte braucht R4", "which SP needs resonance"],
  ["Checked rule: How are R1 to R6 counted", "what does R6 give", "what does R3 give"],
  ["What's new", "neue UR", "neue SP", "wer ist der neue SP", "wann kommt das neue Update", "lohnt sich die neue Memory", "gibt es neue Memories"],
  ["Upcoming SP cards in Global", "wann kommt die neue SP", "when does the new SP come out"],
  ["Gift codes", "neuer Code", "wann kommen neue Codes"],
  ["Best CC team Global vs Receive (own specialty Power)", "Power team", "Team Power", "team mit Power", "best cards against Nekoma that reduce block"], ["Best CC team Global vs Block (own specialty Quick)", "Quick team", "better against block", "best setter against Date Tech"],
  ["Best CC team Global vs Power (own specialty Block)", "Block team", "best cards vs Shiratorizawa with block specialty"], ["Best CC team Global vs Quick (own specialty Receive)", "Receive team", "best setter against Karasuno for power attack"],
  ["Peak meta: Global defense team #1 ", "defense team"], ["Peak meta: Global attack team #1 ", "attack team"],
  ["List: Debuff cleansers", "who cures debuffs", "debuff protection", "who can delete debuffs", "debuffs loswerden", "wer nimmt Debuffs weg", "which one removes debuffs", "which one cleanses debuffs"], ["List: stamina", "who removes stamina", "which one heals stamina"],
  ["List: team buffs: who raises Strength", "which one gives strength to the team"], ["List: who shortens the team's cooldowns", "which one shortens cooldown"], ["List: who lowers the opponent's block", "which one lowers the opponent's block"],
  ["List: team buffs: who raises Attack", "who gives the team attack"], ["List: team buffs: who raises Receive", "which cards give the team receive", "who raises block or receive"], ["List: team buffs: who raises Block", "who gives team skill block", "team block"], ["List: who gives Team Morale", "who gives morale and strength"],
  ["Checked rule: Which rewards does the Club Contest give", "club contest rewards"],
  ["What is a good Club Contest score", "highest cc score", "average cc score"],
  ["Club Contest: how it works", "how is CC score calculated", "how to increase my cc score", "CC Score verbessern", "wie funktioniert Club Contest", "cc strong opponent points", "Reihenfolge der Wechsel im CC", "in which order do I sub in cc"],
  ["Checked rule: How many rallies does a Club Contest match have?", "club contest time limit"], ["Checked rule: How do substitutions work", "how many subs are allowed"], ["Checked rule: How does the rotation work", "how does rotation work in cc", "wer soll zuerst aufschlagen"],
  ["Club Contest opponent school", "cc boss order global", "cc boss order jp", "opponent order in club contest global", "CC boss schedule for january", "opponent after Karasuno", "who comes after Nekoma", "what skills does the Nekoma boss use", "how strong is the Shiratorizawa boss", "how good is Nekoma boss", "does Nekoma boss have good receive"],
  ["Checked rule: How much does the lineup specialty bring?", "was ist eine Specialty", "what does specialty do", "Quick gegen Receive", "does block work against quick"],
  ["Checked rule: Which SP should I pick", "Kenma TE or Kuroo FF", "Oikawa SCF or Kuroo", "Hirugami WS or Kuroo", "Kenma or Kuroo first", "Kenma vs Kuroo which SP is better", "Kuroo vs Hirugami", "which SP Kenma, Kuroo, Hirugami", "Hirugami Kuroo Oikawa Kenma which is best", "which one should I pick, Kuroo or Kenma", "Kuroo or Kenma, which one", "lohnt sich der Select Banner", "which SP to pick at 200 pulls", "200 pulls choice", "free SP which one", "wen soll ich wählen"],
  ["Banner odds", "what do I get at 200 pulls"], ["Free diamonds and tickets", "where do I get SP tickets"], ["Checked rule: How often can I play", "wann ist Reset"], ["Checked rule: Does Coach Ukai shorten", "Kürzt Ukai jede Ult?"],
  ["How to use the page \"Release plan\"", "global release schedule"], ["How to use the page \"Team Builder\"", "where is the team builder"], ["Checked rule: Two players of the libero's role", "wo stelle ich den Libero hin"],
  ["Checked rule: How does stamina work", "does Lev need stamina", "does Oikawa SCF need stamina", "who is tired or slow"], ["Yasufumi Nekomata (coach)", "does Nekomata reduce stamina", "does Coach Nekomata save stamina"],
  ["Checked rule: What do rally, round", "how long do memory buffs last"], ["Checked rule: How many copies", "where should I use resonance items"], ["CC ranking: best cards", "wo finde ich die Tierliste"],
  ["Peak meta: JP attack team", "best teammates for Bokuto and Kuroo", "Bokuto and Kuroo against Nekoma"], ["The Freak Quick (bond:", "best partner for Kageyama and Hinata"],
  ["Kiyoko's Knights (bond:", "Nishinoya Tanaka bond"], ["KARASUNO Seniors (bond:", "Sawamura Sugawara bond"], ["Reception Mentors (bond:", "Yaku Haiba bond"], ["Captain and Cornerstone (bond:", "Kita Miya bond"], ["Term-End (bond:", "Lev TE bond"], ["Fireworks Festival (bond: Shinsuke Kita", "Kita bond"],
]) for (const q of asks) assert.ok(first(q).startsWith(want), `„${q}“ findet zuerst „${first(q)}“, erwartet „${want}“`);
assert.ok(heads("Hoshiumi or Hirugami").slice(0, 2).some((t) => t.startsWith("Checked rule: Which SP should I pick")), `„Hoshiumi or Hirugami“: ${heads("Hoshiumi or Hirugami")}`);
for (const q of ["allowed substitutions Peak", "Peak substitutions order"]) assert.ok(first(q).startsWith("Checked rule: How do substitutions work"), `„${q}“: ${heads(q)}`);
for (const q of ["best rotation for Kageyama Hinata", "what remains after rotation for Karasuno"]) assert.ok(heads(q).slice(0, 2).some((t) => t.startsWith("Substitutions: which skill")), `„${q}“: ${heads(q)}`);
for (const q of ["where can I use SP tickets", "where do I use tickets"]) assert.ok(heads(q).slice(0, 2).some((t) => t.startsWith("Banner odds")), `„${q}“: ${heads(q)}`);
for (const q of ["wann kommt Turnier", "wann kommt Haikyuu Staffel"]) assert.equal(first(q), "", `„${q}“: dazu steht nichts im Wissen`);
assert.match(first("SP memory"), /^CC memory test: /, `„SP memory“ findet zuerst „${first("SP memory")}“`);
// Wer ist besser: die Bewertung der Genannten, keine fremden Karten und keine Kollektionen
for (const [q, a, b] of [["Wer ist besser Kageyama oder Oikawa", "Kageyama", "Oikawa"], ["who is better Kageyama or Oikawa", "Kageyama", "Oikawa"], ["wer ist stärker Bokuto oder Ushijima", "Bokuto", "Ushijima"], ["Atsumu vs Kageyama who is better", "Atsumu", "Kageyama"], ["who is better for receive Yaku or Nishinoya", "Yaku", "Nishinoya"]])
  assert.ok(heads(q).slice(0, 2).every((t) => /CC tier test$|^Peak tier list: /.test(t) && (t.includes(a) || t.includes(b))) && heads(q).some((t) => t.includes(a)) && heads(q).some((t) => t.includes(b)), `„${q}“: ${heads(q)}`);
// Ein Team mit mehreren genannten Spielern: nur Teams, in denen alle stehen
for (const [q, ...who] of [["team Bokuto Kuroo", "Bokuto", "Kuroo"], ["team with Bokuto SCF and Kenma TE", "Bokuto (School Festival)", "Kenma Kozume (Term-End)"], ["best team with Bokuto and Hoshiumi", "Bokuto", "Hoshiumi"], ["Bokuto Hoshiumi Oikawa team", "Bokuto", "Hoshiumi", "Oikawa"], ["passt Kenma zu Bokuto", "Kenma", "Bokuto"], ["Atsumu Osamu team", "Atsumu", "Osamu"]])
  assert.ok(/^(Peak meta: .* team|Best CC team)/.test(first(q)) && who.every((w) => searchWiki(DATA, q).split(/^### /m)[1].includes(w)), `„${q}“ findet zuerst „${first(q)}“`);
{ const t = one("cc", "Club Contest: how it works"); for (const w of ["Length: 5 minutes", "leads by 3 points", "4 substitutions", "+15/20/25 %", "adds only 100", "play as often as you like"]) assert.ok(t.includes(w), `So funktioniert Club Contest: „${w}“ fehlt`); }
// Was sich beim Verbessern der Suche einmal verschlechtert hat und nicht wiederkommen soll: [darf nicht vorn stehen, Fragen]
for (const [not, ...asks] of [
  [/^Peak Challenge rules/, "bond rules", "Regeln für Bonds", "Regel Libero", "Setter Regel", "Regeln Simulator", "Regeln Potentiale", "Regeln Memory", "Regeln Banner", "rules for substitution"],
  [/^HFH Client/, "how many SPs are allowed in a team", "wie viele SP sind erlaubt", "wie viele Liberos sind erlaubt", "how many subs are allowed", "is it allowed to play same character twice", "is there a risk pulling", "in terms of stats", "in terms of damage who is best"],
  [/^List: other debuffs/, "who gives strength or awareness", "who gives morale and strength", "does morale increase stats", "who increases ultimates", "increase ult power", "wie lange ist der cooldown", "who gives longer cooldown reduction"],
  [/^Checked rule/, "Tanaka attack power", "when does Tanaka come to global", "Akaashi attack power", "Was soll ich zuerst machen"],
  [/^(Banner odds|Weekly meta report)/, "wer ist der nächste Gegner", "welche Memory lohnt sich"], [/^(HFH Client|Real-money|Android app)/, "welche Memory lohnt sich", "Lohnt sich UR ziehen", "wann kommt JP Update", "lohnt sich die neue Memory"],
  [/^Club Contest: how it works/, "how to level up fast", "Regel für Auswechslungen", "Was bringt Stufe 80", "cc boss order", "how is damage calculated in Peak", "swap order Peak", "Wechsel im Peak erlaubt", "exercising stages"],
  [/^List: stamina/, "who removes strength from the opponent", "who removes opponent awareness", "who removes opponent receive", "who removes buffs from the team", "who removes team morale"],
  [/^(List: who gives Team Morale|Best CC team)/, "which players are tall and fast", "who is strong and fast", "how many players in a team", "position in team"],
  [/^Checked rule: How much does the lineup specialty/, "does the libero receive or block", "which memory raises receive or block", "which coach gives block or receive", "which setter is good for power or quick"],
  [/^(What's new|Weekly meta report)/, "what is the last memory level worth", "last memory tier", "wie lange hält die letzte Memory"],
  [/^Club Contest opponent school/, "what remains after rotation for Karasuno", "which bond works after sub out Nekoma", "what does Nekoma do after a timeout"],
]) for (const q of asks) assert.ok(!not.test(first(q)), `„${q}“ findet zuerst „${first(q)}“`);
// Alltagswörter im Schlüssel einer Regel ("nehmen", "wie viele … brauche ich") oder des Wochengegners ("nach") holen sie nicht nach vorn, wenn es um etwas anderes geht
for (const q of ["Welchen Coach soll ich nehmen", "Welchen Libero soll ich nehmen", "Welche Memory soll ich für Libero nehmen", "Empfehlung für Anfänger", "Was bringt Stufe 80", "Wie viele Bonds brauche ich", "Wie viel Ausdauer brauche ich", "rotation order", "best rotation order", "Rotation nach Aufschlag",
  "nach dem Ballwechsel", "Was passiert nach dem Match", "Erholt sich die Ausdauer nach dem Ballwechsel"]) assert.ok(!/^Checked rule: (Which SP should I pick|How many copies)|^Club Contest opponent school/.test(first(q)), `„${q}“ findet zuerst „${first(q)}“`);
for (const t of [/Labelled as a debuff by the game itself: these are two groups, always name both\. Group 1, with the skill tag[^\n]*Ryunosuke Tanaka \(Sakura\) \(SP\) S1, S[^\n]*Lev Haiba \(SSR\) S3[^\n]*Group 2, with the name/, /with the name of the debuff in the text: \[Enrage\][^\n]*Tetsuro Kuroo[^\n]*\[Misread\][^\n]*Suna/])
  assert.match(textOf("who gives the opponent debuffs"), t, "Übersicht: die vom Spiel so genannten Debuffs fehlen");
for (const q of ["Regeln im Club Contest", "Club Contest Regeln", "Was sind die Regeln im Club Contest?"]) assert.ok(heads(q).includes("Checked rule: How many rallies does a Club Contest match have?") && !heads(q).some((t) => t.startsWith("HFH Client")), `„${q}“: ${heads(q)}`);
// Wer alle Grundwerte des Gegners senkt, senkt auch Block, Receive und Angriff
for (const t of ["who lowers the opponent's block", "who lowers the opponent's receive", "who weakens the opponent's spikers"]) assert.match(textOf(t), /Lowers all Basic Stats or the stat of every touch[^\n]*Ryunosuke Tanaka \(Sakura\)[^\n]*Kiyoomi Sakusa \(Winter Break\)/, t);
assert.match(textOf("who shortens the team's cooldowns"), /Takanobu Aone \(After-School\)[^\n]*already on cooldown drops by \d+ net crossings/, "Aone (After-School) S1: die Kürzung fehlt im gekürzten Satz");
// Eine Kopie oder eine Milch hebt eine Skill-Stufe, zwei ergeben erst eine Resonanz-Stufe
assert.deepEqual([...DATA.chunks.map((c) => [c.title, c.text]), ["Web-Regeln", read("tools/wissen/web-regeln.md")]].filter(([, x]) => /(milk|vouchers?|cop(y|ies))[^.;\n]{0,40}= ?(\+ ?1|one) reso/i.test(x)).map(([t]) => t), [], "Eine Milch ist keine ganze Resonanz-Stufe");
for (const t of ["1,000 points", "Ace from 3,500", "5 free attempts", "+50 at 1,000", "4 points in 8 of 8"]) assert.ok(one("peak-rules").includes(t), `Peak-Regeln: „${t}“ fehlt`);
assert.ok(one("program", "HFH Client: is it safe").length > 800 && one("program", "HFH Client: how to install").includes("LDPlayer") && !/(test|private)[ -]server/i.test(JSON.stringify(DATA.chunks.filter((c) => c.kind === "program"))), "HFH Client: Abschnitt leer oder zu viel erzählt");
assert.deepEqual(DATA.chunks.filter((c) => /private server/i.test(c.text)).map((c) => c.title), [], "Das Wissen erwähnt den privaten Server");
assert.ok(one("program", "Android app").includes(`Current version: ${JSON.parse(read("app/update.json")).versionName}`), "Android-App: Fassung stimmt nicht mit app/update.json überein");
assert.ok(one("report").includes(JSON.parse(read("me/reports/index.json")).list[0].date), "Wochenbericht ist nicht der neueste");
// Karte und Thema zusammen: der eigene Eintrag der Karte zum Thema kommt vor allgemeinen Regeln, auch mit deutschem „s“ am Namen
for (const [q, want] of [
  ["Korai Hoshiumi peak resonance", /^Peak resonance steps: Korai Hoshiumi/], ["how much resonance does Korai need", /resonance steps: Korai Hoshiumi/],
  ["when does Tanaka come to global", /^Ryunosuke Tanaka/], ["when does Bokuto SCF come to Global", /^Kotaro Bokuto \(School Festival\)$/], ["Wann kommt Yaku FF nach Global?", /^Morisuke Yaku \(Fireworks Festival\)$/],
  ["is Kitas memory good", /Kita/], ["Welche Memory für Lev Term-End im Peak?", /^Peak memory test: Lev Haiba \(Term-End\)/], ["best memory for Kenma Term-End CC", /^CC memory test: Kenma Kozume \(Term-End\)/],
]) assert.match(first(q), want, `„${q}“ findet zuerst „${first(q)}“`);
// Memory-Test der Seite (pot/mem-data.js): für jede Karte beide Modi, und die genannte beste Memory ist die der Seite
{
  const M = {}; M.window = M; vm.runInNewContext(read("pot/mem-data.js"), M);
  const P = M.POT_MEM, cards = Object.keys(P.cc || P.c || {}), n = (m) => DATA.chunks.filter((c) => c.kind === "cc-memtest" && c.title.startsWith(`${m} memory test: `)).length;
  assert.ok(n("CC") >= 160 && n("CC") === n("Peak"), `Memory-Test: ${n("CC")} CC, ${n("Peak")} Peak (${cards.length} Karten auf der Seite)`);
  for (const c of DATA.chunks.filter((x) => x.kind === "cc-memtest")) assert.match(c.text.split("\n")[1], /^Answer: /, `${c.title}: die Antwort muss vorn stehen`);
}
// Veraltete Quellen fallen auf: Außer Änderungen, Videos, Funden und Berichten nennt kein Eintrag einen Simulator vor 4.63.270 (die alten Memory-Tipps waren von 4.63.99)
for (const c of DATA.chunks) if (!/^(changelog|update|video|video-part|finding|report|mechanic)$/.test(c.kind)) for (const m of c.text.matchAll(/4\.63\.(\d+)/g)) assert.ok(+m[1] >= 270, `${c.title}: Stand 4.63.${m[1]}, die Quelle ist wahrscheinlich veraltet`);
// Einträge kommender Karten nennen das Urteil für Global gleich am Anfang
let nGl = 0;
for (const c of DATA.chunks.filter((x) => x.kind === "tiertest" || x.kind === "peak-tier")) {
  const m = c.kind === "peak-tier" ? "peak-soon" : "cc-soon", id = (RAW_ID.get(c.title.replace(/^Peak tier list: | CC tier test$/g, "").toLowerCase()));
  if (DATA.chunks.some((x) => x.kind === m && x.id === id) && ++nGl) assert.match(c.text.split("\n").slice(0, 3).join("\n"), /For Global \((CC|Peak)\): /, `${c.title}: Urteil für Global fehlt oben`);
}
assert.ok(nGl >= 10, `nur ${nGl} Einträge kommender Karten geprüft`);
// Jedes Event wird mit seinem Namen gefunden. Namen aus den Daten, nicht von Hand: Vorbei ist vorbei, dann verschwindet es aus wiki/lib/events.js
const EV = [...new Set(DATA.chunks.filter((c) => c.kind === "event").map((c) => c.title))];
assert.ok(EV.length > 5, "keine Events im Wissen");
for (const t of EV) { const [, reg, n] = t.match(/^(Global|JP) event: (.*)$/); assert.equal(first(`${n} event${reg === "JP" ? " Japan" : ""}`), t); }

// <today>-Block an festen Tagen, dafür ein kleiner eigener Datensatz (zweite Fassung des Moduls, die erste hat schon das echte Wissen geladen).
// Japan steht in japanischer Zeit in den Spieltabellen (UTC+9), der Club Contest wechselt montags um 06:00 UTC (wie im Wiki)
const { bannerOverview: today } = await import("../../chat-api/hub.js?fest");
const FEST = {
  chunks: [], release: [{ id: 5703, name: "Aran Ojiro (Winter Sports)", jp: "2026-12-25", glEst: "2027-06-23" }], relMade: "2026-12-23", lag: 180,
  ccOrder: DATA.ccOrder, ccSpec: DATA.ccSpec, ccCounter: DATA.ccCounter,
  banners: { gl: [], jp: [{ s: "2026-12-25T12:00", e: "2027-01-07T23:59", kind: "SP", name: "Winter Sports", c: [5703] }] },
  events: {
    gl: [["2026-11-25T06:00", "2026-12-23T05:59", "Freedom Championship"], ["2026-12-16T06:00", "2026-12-30T05:59", "Match Streak", 1], ["2026-12-23T06:00", "2027-01-06T05:59", "Match Streak", 1],
      ["2026-12-23T06:00", "2027-01-20T05:59", "Winter Trial"], ["2026-12-30T06:00", "2027-01-13T05:59", "Match Streak", 1], ["2027-01-06T06:00", "2027-01-20T05:59", "Fireworks Night"],
      ["2027-01-20T05:59", "2027-01-20T05:59", "Volleyball Coin expires"], ["2027-01-23T06:00", "2027-02-10T05:59", "Later Event"]],
    jp: [["2027-01-01T12:00", "2027-01-14T23:59", "New Year Missions"]],
  },
};
const line = (t, from, to) => { const s = today(FEST, new Date(t)), i = s.indexOf(from), j = s.indexOf(to, i); assert.ok(i >= 0 && j > i, `<today>: „${from}“ fehlt`); return s.slice(i, j); };
assert.ok(!line("2026-12-25T02:59Z", "JP running now", "JP coming next").includes("Aran") && line("2026-12-25T03:00Z", "JP running now", "JP coming next").includes("Aran"), "JP-Banner beginnt um 12:00 japanischer Zeit = 03:00 UTC");
assert.equal(line("2026-12-23T12:00Z", "Global events running now", "\n"), "Global events running now: Match Streak (until 2026-12-30 and 2027-01-06), Winter Trial (until 2027-01-20). " +
  "Global events coming next: Fireworks Night (from 2027-01-06), Volleyball Coin expires (on 2027-01-20).", "jeder Name einmal, Vergangenes und alles in mehr als 30 Tagen fehlt, was alle zwei Wochen kommt, steht nur bei den laufenden");
assert.match(line("2026-12-31T16:00Z", "JP events running now", "\n"), /running now: none known\..*New Year Missions \(from 2027-01-01\)/);
assert.match(line("2027-01-01T03:00Z", "JP events running now", "\n"), /running now: New Year Missions \(until 2027-01-14\)/);
assert.match(today(FEST, new Date("2026-12-28T05:59Z")), /this week: Karasuno \(specialty Quick, a Receive team counters it\), next week: Aoba Johsai \(specialty Power, a Block team counters it\)/);
assert.match(today(FEST, new Date("2026-12-28T06:00Z")), /this week: Aoba Johsai \([^)]*\), next week: Nekoma \(specialty Receive, a Power team counters it\)/);
// und die echten Events: jedes steht zu seinem Beginn bei den laufenden
for (const [reg, label, off] of [["gl", "Global", "Z"], ["jp", "JP", "+09:00"]]) for (const [s, e, n] of DATA.events[reg]) {
  if (s === e) continue;
  const now = bannerOverview(DATA, new Date(s + ":00" + off)).split(`${label} events running now: `)[1].split(`. ${label} events coming next`)[0];
  assert.ok(now.includes(n), `${label}: „${n}“ fehlt am ${s} bei den laufenden Events`);
}
// Specialty je Gegner-Schule: dieselbe Zuordnung wie in der Auswahl „Gegner“ des Simulators
const SPEC = [...read("cc/index.html").match(/const SPEC_OPTS = (\[.*?\]\]);/)[1].matchAll(/'(Quick|Power|Block|Receive) \(([^)]+)\)'/g)].flatMap((m) => m[2].split(", ").map((x) => [x, m[1]]));
assert.deepEqual(Object.fromEntries(SPEC.sort()), Object.fromEntries(Object.entries(DATA.ccSpec).sort()), "Specialty der Gegner-Schulen: Wissen und Simulator verschieden");
assert.deepEqual(Object.keys(DATA.ccSpec).sort(), [...DATA.ccOrder].sort());

// Wo der Skilltext nicht zum Spiel passt (wiki/lib/herkunft.js) und was Japan geändert hat (HFH_JPCHG in wiki/lib/wiki.js), muss im Eintrag
// der Karte stehen. Sonst nennt der Bot die Zahlen des Skilltexts (Lev Haiba (Term-End): 500 statt 1000 Grundwerte, bis 300 % statt 160 %).
const W = {}; W.window = W; vm.createContext(W);
for (const f of ["hfh-data", "herkunft", "wiki"]) vm.runInContext(read(`wiki/lib/${f}.js`), W);
const RAW = W.HFH_RAW, SRC = W.HFH_SRC, JP = W.HFH_JPCHG, low = (s) => String(s).toLowerCase();
const entry = (kind, name) => { const t = low(name) + (kind === "memory" ? " (memory)" : ""), c = DATA.chunks.find((x) => x.kind === kind && (kind === "bond" ? low(x.title).startsWith(t) : low(x.title) === t)); assert.ok(c, `kein Eintrag für ${kind} ${name}`); return c; };
const facts = (rec) => (rec && rec[5] && !SRC.auto.includes(rec[5]) ? [(SRC.open.includes(rec[5]) ? "→ Not confirmed: " : ["data", "partly"].includes(SRC.basis[rec[5]]) ? "→ Game data, not match-tested (this beats the text): " : "→ In the game (this beats the text): ") + SRC.en[rec[5]].split(" Simulator ")[0]] : []);
for (const c of RAW.coaches) assert.equal(/Only in Japan so far/.test(DATA.chunks.find((x) => x.kind === "coach" && x.title === `${c.name} (coach)`).text), !!W.HFH_COACH_JP[c.id], `Coach ${c.name}: Hinweis „nur Japan“ falsch`);
let nFacts = 0, nJp = 0;
for (const [kind, list, src, jp] of [["player", RAW.characters, SRC.c, JP.chars], ["memory", RAW.memories, SRC.m, JP.mems], ["bond", RAW.bonds, SRC.b, JP.bonds]]) for (const x of list) {
  const want = kind === "player" ? Object.values(src[x.id] || {}).flatMap(facts) : facts(src[x.id]);
  const rows = (kind === "player" ? (jp[x.id] || {}).rows : jp[x.id]) || [];
  if (!want.length && !rows.length) continue;
  // Bonds gleichen Namens gibt es mehrfach: der richtige Eintrag nennt die Karten
  const c = kind === "bond" ? DATA.chunks.filter((y) => y.kind === kind && low(y.title).startsWith(low(x.name))).find((y) => [...want, ...rows.map((r) => r[2])].every((t) => y.text.includes(t))) || entry(kind, x.name) : entry(kind, x.name);
  for (const t of want) { nFacts++; assert.ok(c.text.includes(t), `${c.title}: im Eintrag fehlt „${t}“`); }
  for (const r of rows) { nJp++; assert.ok(c.text.includes(r[2]) && c.text.includes(r[3] || JP.date), `${c.title}: JP-Änderung fehlt „${r[2]}“`); }
}
assert.ok(nFacts > 80 && nJp > 25, `zu wenige Hinweise (${nFacts}) oder JP-Änderungen (${nJp})`);
const lev = entry("player", "Lev Haiba (Term-End)").text;
for (const t of ["+1000 on all 7 Basic Stats", "+45 % on average", "+160 % at most"]) assert.ok(lev.includes(t), `Lev Haiba (Term-End): „${t}“ fehlt`);
assert.ok(SRC.open.length >= 3 && Object.values(SRC.c).flatMap((x) => Object.values(x)).every((r) => r[0] !== "obs" || SRC.open.includes(r[5])), "Spielerbeobachtungen müssen als unbestätigt gekennzeichnet sein");
// "Why this team works": der Hinweis muss zur Karte darüber gehören (Karten ohne Punkteanteil haben eine Überschrift ohne "· 5.0 % of points")
const idOf = new Map(RAW.characters.map((c) => [low(c.name), c.id]));
let nTeam = 0, nGanz = 0;
for (const c of DATA.chunks.filter((x) => x.kind === "cc-team" && /why it works/.test(x.title))) {
  let id = 0;
  for (const l of c.text.split("\n").slice(3)) {
    // Gründe für das ganze Team (seit 24.12.2026) stehen vor der ersten Karte: ein "•" darf nie unter einer Karte landen
    if (/^(The team as a whole|Player by player|Each number is what|• )/.test(l)) { assert.ok(!id, `${c.title}: „${l.slice(0, 60)}“ steht unter einer Karte`); nGanz += l.startsWith("• "); continue; }
    if (!l.startsWith("› ")) { id = idOf.get(low(l.split(" · ")[0])) || 0; assert.ok(id || /^Why this team works/.test(l), `${c.title}: Karte „${l}“ nicht erkannt`); continue; }
    const p = l.match(/^› (Skill|Resonance) (\d)/); if (!p) { assert.ok(!l.includes("→")); continue; }
    const want = facts(SRC.c[id][p[1][0] + p[2]])[0]; nTeam += !!want;
    assert.equal(l.includes("→") ? l.slice(l.indexOf("→")) : undefined, want, `${c.title}: falscher Hinweis bei ${l.slice(0, 60)}`);
  }
}
assert.ok(nTeam > 5, `nur ${nTeam} Hinweise in den Team-Begründungen`);
assert.ok(nGanz >= 20, `nur ${nGanz} Gründe für ganze Teams`);
const all = JSON.stringify(bot);
assert.ok(!SRC.auto.some((n) => all.includes(n) || all.includes(SRC.en[n])), "automatischer Hinweis im Wissen");
assert.ok(!/(?<!instead of )\+ ?500 (basic stats|grundwerte)/i.test(all), "Lev Haiba (Term-End): irgendwo stehen noch +500 Grundwerte für [Scoring Ace]");
// Memory-Vergleiche nur aus Teams, die es noch gibt (die Seite blendet alte Messungen genauso aus)
const CC = read("cc/index.html"), teamV = Object.fromEntries([...CC.slice(CC.indexOf("const FIXED = ")).matchAll(/\b(b_(?:g|jp)_[rpqb]): \{[^}]*?\bv: (\d+)/g)].slice(0, 8).map((m) => [m[1], +m[2]]));
const cmp = JSON.parse(CC.match(/root\.HFH\.MEM_CMP = (\{.*?\});?\s*\}\)/)[1]).tabs, TEAM = { g: "Global", jp: "JP", r: "Receive", p: "Power", q: "Quick", b: "Block" };
assert.equal(Object.keys(teamV).length, 8);
for (const c of DATA.chunks.filter((x) => x.kind === "cc-memtest" && x.title.startsWith("CC"))) for (const m of c.text.matchAll(/^- (Global|JP) team vs (\w+):/gm)) {
  const k = Object.keys(teamV).find((x) => { const [, r, o] = x.split("_"); return TEAM[r] === m[1] && TEAM[o] === m[2]; });
  assert.equal(cmp[k].v, teamV[k], `${c.title}: Messung aus einem alten Team (${m[0]})`);
}
// Lange Videos stehen in Teilen im Wissen: der ganze Sprechtext muss da sein, und eine Suche zeigt höchstens zwei Teile desselben Videos
const say = (t) => t.replace(/\s+/g, " ").trim();
let nVid = 0;
for (const v of DATA.chunks.filter((c) => c.kind === "video" && !c.id.startsWith("skills-"))) {
  const V = JSON.parse(read(`tools/video/videos/${v.id}.json`)), text = say(DATA.chunks.filter((c) => c.id === v.id && /^video/.test(c.kind)).map((c) => c.text).join(" ")); nVid++;
  const lost = V.scenes.filter((s) => s.say && !text.includes(say(s.say)));
  // Sätze aus VIDFIX stehen berichtigt im Wissen
  assert.ok(lost.length <= 5 && lost.every((s) => /Scoring Ace|Aran from Winter Sports, Pos 4|Every extra copy of a card/.test(s.say)), `${v.id}: im Wissen fehlt „${(lost[0] || {}).say}“`);
}
assert.ok(nVid > 40, `nur ${nVid} Videos geprüft`);
for (const q of ["Nekoma peak team video", "Best teams Global spot by spot", "Yaku memory and potentials", "Inarizaki Itachiyama peak team budget"]) {
  const n = {}; for (const t of heads(q)) { const m = t.match(/^Hub video: (.*?) · part \d/); if (m) n[m[1]] = (n[m[1]] || 0) + 1; }
  assert.ok(Object.values(n).every((x) => x <= 2), `„${q}“ zeigt zu viele Teile eines Videos: ${JSON.stringify(n)}`);
}
assert.ok(heads("Kenma memory and potentials Nekoma peak video").some((t) => /Nekoma.*part \d+ of/.test(t)), "der Teil des Videos zu Kenma wird nicht gefunden");
// Links [Name](Adresse) müssen aufgelöst sein, sonst fehlen Namen (am 23.12. stand in "Was ist neu" nur "Blazing Beach)](")
for (const c of DATA.chunks) assert.ok(!c.text.includes("]("), `${c.title}: Link nicht aufgelöst: ${c.text.slice(Math.max(0, c.text.indexOf("](") - 60), c.text.indexOf("](") + 20)}`);
// Die Rolle im Text eines Bestteams ("Pos 4, out after rally 1") muss zu seinem Wechselplan passen. Bei Aran (JP gegen Receive) stand der falsche Ballwechsel
const cc = createRequire(import.meta.url)("./cc.cjs")(fileURLToPath(root)), WHY = CC.match(/^const BEST_WHY = (\{.*\});?/m)[1];
let nRole = 0;
for (const [k, t] of Object.entries(JSON.parse(WHY))) {
  const [, r, o] = k.split("_"), subs = cc.best(r, o).subs;
  for (const row of t.rows) {
    const id = idOf.get(low(row.n)); assert.ok(id, `${k}: „${row.n}“ nicht erkannt`);
    for (const [i, dir, words] of [[0, "out", /geht nach Rallye (\d+) raus|, raus nach Rallye (\d+)/], [1, "out", /out after rally (\d+)/], [0, "in", /kommt nach Rallye (\d+)/], [1, "in", /comes in on pos \d after rally (\d+)/]]) {
      const said = (row.r[i].match(words) || []).slice(1).find(Boolean), plan = (subs.find((s) => s[dir] === id) || {}).afterRally;
      assert.equal(said === undefined ? undefined : +said, plan, `${k}, ${row.n}: Text „${row.r[i]}“, im Wechselplan nach Ballwechsel ${plan}`); nRole += plan !== undefined;
    }
  }
}
assert.ok(nRole > 80, `nur ${nRole} Wechsel geprüft`);
// Die Suche zeigt je Eintrag höchstens max Zeichen (Spieler 5000, sonst 3000); was dahinter steht, sieht der Bot nie
for (const c of DATA.chunks) assert.ok(c.text.length <= (c.max || (c.kind === "player" ? 5000 : 3000)), `${c.title}: ${c.text.length} Zeichen, die Suche schneidet ab`);
console.log(`Wissen ok (Simulator ${ver}, ${DATA.chunks.length} Einträge, Web-Prompt ${SYSTEM.length} Zeichen)`);
