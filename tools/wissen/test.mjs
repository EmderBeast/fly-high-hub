// Prüft das gebaute Wissen (nach node tools/wissen/build.cjs): Findet die Suche des Web-Chats zu typischen Fragen den richtigen Eintrag,
// passt der Stand zum Simulator und bleibt der Prompt klein?   node tools/wissen/test.mjs
import fs from "node:fs";
import assert from "node:assert/strict";
import { searchWiki, bannerOverview, prepare } from "../../chat-api/hub.js";
import DATA from "../../chat-api/daten.js";
import { SYSTEM } from "../../chat-api/prompt.js";

const root = new URL("../../", import.meta.url), read = (f) => fs.readFileSync(new URL(f, root), "utf8");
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
  ["all debuff cleansers in game", "Debuff cleansers"],
]) assert.ok(first(q).startsWith(want), `"${q}" findet zuerst "${first(q)}", erwartet "${want}"`);
assert.match(bannerOverview(DATA, new Date()), /Club Contest opponent school this week: \w+/);
console.log(`Wissen ok (Simulator ${ver}, ${DATA.chunks.length} Einträge, Web-Prompt ${SYSTEM.length} Zeichen)`);
