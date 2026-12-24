// „Gibt Shirabu BB Moral?“, „Does Lev TE work from the bench“: Die Antwort steht in den Skills der Karte, also gehört ihr eigener Eintrag unter die ersten zwei Treffer. (24.12.2026)
// Anlass: Nennt die Frage die Fassung („Shirabu BB“), standen Peak- und CC-Teams vorn, in denen die Karte nur vorkommt. In 890 von 2.232 Fragen war ihr Eintrag vorn, in 899 fehlte er ganz. Dazu Fragen, die eine Memory, einen Bond, einen Coach, eine Version oder ein Set nennen.
//   node tools/wissen/karten-test.mjs [hub-root]   (rund 5 s)
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), "../..")), { searchWiki, prepare } = await import(pathToFileURL(path.join(ROOT, "chat-api/hub.js")));
const DATA = JSON.parse(fs.readFileSync(path.join(ROOT, "discord/wissen.json"), "utf8")).hub; prepare(DATA);
// So nennen Spieler die Fassungen, ohne Fassung steht die Seltenheit dahinter
const SHORT = { "School Festival": "ScF", "Blazing Beach": "BB", "Winter Sports": "WS", "Winter Break": "WB", "Term-End": "TE", "Fireworks Festival": "FF", "After-School": "AS" };
const cards = DATA.chunks.filter((c) => c.kind === "player").map((c) => {
  const [, full, variant] = c.title.match(/^(.*?)(?: \(([^)]*)\))?$/), rarity = (c.text.match(/– (SP|UR|SSR|SR|R|N) /) || [])[1];
  return { title: c.title, rarity, name: `${full.split(" ").pop()} ${variant ? SHORT[variant] || variant : rarity}` };
}).filter((c) => /^(SP|UR|SSR)$/.test(c.rarity));
assert.ok(cards.length > 80, "zu wenige Karten gefunden");

const FORMS = ["how much morale does X give", "does X give team morale", "does X debuff the opponent", "how much power does X get", "does X lower cooldowns", "does X work from the bench", "what buffs does X give the team",
  "does X remove debuffs", "how often can X use his ultimate", "what position does X play", "does X give strength to teammates", "gibt X Moral", "was bringt X dem Team", "how long does the buff of X last", "can X heal with his skills", "does X give morale with his ult"];
let front = 0, n = 0; const gone = [];
for (const form of FORMS) for (const c of cards) {
  const q = form.replace("X", c.name), hits = [...searchWiki(DATA, q).matchAll(/^### (.*)$/gm)].map((m) => m[1]), at = hits.indexOf(c.title);
  n++; if (at >= 0 && at < 2) front++; else if (at < 0) gone.push(q);
}
assert.ok(front >= 0.98 * n, `nur ${front} von ${n} Fragen haben die Karte unter den ersten zwei Treffern`);
assert.deepEqual(gone, [], "die Karte fehlt ganz");

// Fragt jemand nach einem Thema mit eigenem Eintrag, nach einem Partner oder nach zwei Karten, bleibt dieser Eintrag vorn
for (const [q, title] of [["how to build Kenma TE", "CC potentials: Kenma Kozume (Term-End)"], ["Lev TE memory", "CC memory test: Lev Haiba (Term-End)"], ["does Hirugami WS lower Korai's cooldown", "Checked rule: Hirugami (Winter Sports) shortens"],
  ["best partner for Kageyama and Hinata", "The Freak Quick (bond:"], ["Bokuto and Kuroo against Nekoma", "Peak meta: JP attack team"], ["Soll Shirabu Blazing Beach neben Bokuto auf dem Feld bleiben?", "Checked rule: Should Shirabu"]]) {
  const first = (searchWiki(DATA, q).match(/^### (.*)$/m) || [])[1] || ""; assert.ok(first.startsWith(title), `„${q}“ findet zuerst „${first}“, erwartet „${title}“`);
}
// Was sonst noch einen eigenen Namen hat: Memory, Bond, Coach, Version, Potential-Set
for (const [q, want] of [["what does Power Attack Boost: Asahi Azumane do", "Power Attack Boost: ASAHI AZUMANE (memory)"], ["is Receive Boost Hanamaki good", "Receive Boost: TAKAHIRO HANAMAKI (Blazing Beach) (memory)"], ["what does Perfect Chemistry give", "Perfect Chemistry (bond:"],
  ["was bringt The Wolf Pack", "The Wolf Pack (bond:"], ["bond partners of Lev TE", "Term-End (bond:"], ["when to use Kurosu", "Norimune Kurosu (coach)"], ["was macht Ukai", "Keishin Ukai (coach)"], ["best team for Washijo", "Tanji Washijo (coach)"], ["what changed in 4.63.300", "CC simulator update 4.63.300 "],
  ["which set for Lev TE", "CC potentials: Lev Haiba (Term-End)"], ["Bokuto BB crit or power", "CC potentials: Kotaro Bokuto (Blazing Beach)"], ["how much crit does Korai need", "CC potentials: Korai Hoshiumi (Winter Sports)"], ["does Kita FF boost receive", "Shinsuke Kita (Fireworks Festival)"], ["does Kita FF give crit", "Shinsuke Kita (Fireworks Festival)"], ["what set skill does Kageyama Jazz have", "Tobio Kageyama (Jazz)"],
  ["is there a set for Lev TE", "CC potentials: Lev Haiba (Term-End)"], ["Lev TE build crit", "CC potentials: Lev Haiba (Term-End)"], ["wie spiele ich Lev TE", "Lev Haiba (Term-End)"], ["who works best with Lev TE", "Term-End (bond: Kenma Kozume (Term-End) + Lev Haiba (Term-End))"],
  ["which cards boost Bokuto", "Kotaro Bokuto (Blazing Beach)"], ["how strong is Bokuto BB in peak", "Peak tier list: Kotaro Bokuto (Blazing Beach)"], ["what set increases Bokuto's crit", "CC potentials: Kotaro Bokuto (Blazing Beach)"], ["which set gives Lev TE the most power", "CC potentials: Lev Haiba (Term-End)"],
  ["what does the bond the king and the great king give and how many levels does it have", "The King and The Great King ("]]) {
  const two = [...searchWiki(DATA, q).matchAll(/^### (.*)$/gm)].slice(0, 2).map((m) => m[1]); assert.ok(two.some((t) => t.startsWith(want)), `„${q}“ findet „${two.join("“ und „")}“, erwartet „${want}“`);
}
console.log(`Karten ok: ${front} von ${n} Fragen mit der Karte vorn, sie fehlt nie`);
