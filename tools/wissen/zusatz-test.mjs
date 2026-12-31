// Prüft die kurzen Blöcke vor den Suchtreffern (chat-api/zusatz.js): node tools/wissen/zusatz-test.mjs
// Paare kommen aus dem Wissen selbst, damit der Test nach jeder neuen Teamrechnung weiter stimmt.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { searchWiki, load } from "../../chat-api/hub.js";
import { withExtras, teamList } from "../../chat-api/zusatz.js";
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "../.."), DATA = JSON.parse(fs.readFileSync(path.join(ROOT, "discord/wissen.json"), "utf8")).hub, NOW = new Date("2026-12-25T12:00:00Z");
const H = load(DATA), T = teamList(H), block = (q, found = searchWiki(DATA, q, 5, NOW), D = DATA) => { const x = withExtras(D, q, found, NOW); return x === found ? "" : x.slice(0, x.search(/^### /m)); };
const together = (q) => { const m = /TEAMS WITH THESE PLAYERS TOGETHER[^]*?(?=\n\n|$)/.exec(block(q)); return m ? m[0] : ""; };
let n = 0; const ok = (v, msg) => { n++; assert.ok(v, msg); };

// Alle Teams gelesen, jeder Name ist eine Karte
const cards = new Set(H.chunks.filter((c) => c.kind === "player").map((c) => c.title)), count = (wo, art) => T.filter((t) => t.wo === wo && t.art === art).length;
for (const t of T) { ok(t.wer.size >= 7, `${t.wo} ${t.art}: nur ${t.wer.size} Karten gelesen`); for (const x of t.wer) ok(cards.has(x), `${t.wo}: „${x}“ ist keine Karte`); }
for (const reg of ["Global", "JP"]) ok(count(`CC ${reg}`, "best") === 4, `CC ${reg}: ${count(`CC ${reg}`, "best")} statt 4 Bestteams`);
const places = H.chunks.filter((c) => c.kind === "peak-team").flatMap((c) => [...c.title.matchAll(/(Global|JP) (attack|defense) team #\d+/g)]).length, own = H.chunks.filter((c) => c.kind === "tiertest").flatMap((c) => [...c.text.matchAll(/^(Global|JP) own best team \(vs /gm)]).length;
ok(places > 20 && T.filter((t) => /^Peak/.test(t.wo)).length === places, "nicht alle Peak-Teams gelesen"); ok(own > 100 && T.filter((t) => t.art === "own").length === own, "nicht alle eigenen Bestteams gelesen");

// Paare aus echten Teams
const pair = (t) => [...t.wer].filter((x) => /\(/.test(x) && x !== t.karte).slice(0, 2);
for (const reg of ["Global", "JP"]) for (const art of ["attack", "defense"]) {
  const t = T.find((x) => x.wo === `Peak ${reg}` && x.art === art && x.nr === 1), [a, b] = pair(t), s = together(`best team with ${a} and ${b}`);
  ok(new RegExp(`^- Peak ${reg}, .*${art} team #1\\b`, "m").test(s), `${a} + ${b}: ${art} #1 fehlt\n${s}`); ok(s.length < 1600, `zu lang: ${s.length}`);
}
for (const t of T.filter((x) => x.art === "best")) { const [a, b] = pair(t), s = together(`team with ${a} and ${b}`); ok(new RegExp(`^- ${t.wo}, .*best team vs [^;]*${t.vs}`, "m").test(s), `${a} + ${b}: ${t.wo} vs ${t.vs} fehlt\n${s}`); }
for (const t of T.filter((x) => x.art === "own" && /\(/.test(x.karte)).slice(0, 8)) { const s = together(`${t.karte} with ${pair(t)[0]}`); ok(s.includes(`own best team of ${t.karte} vs`) || /and \d+ more|the site's best team/.test(s), `${t.karte} mit ${pair(t)[0]}\n${s}`); }
const V = [...cards].filter((x) => /\(/.test(x)), lone = V.flatMap((a) => V.map((b) => [a, b])).find(([a, b]) => a.split(" (")[0] !== b.split(" (")[0] && !T.some((t) => t.wer.has(a) && t.wer.has(b))), none = together(`best team with ${lone[0]} and ${lone[1]}`);
ok(/^CC: none, neither in Global nor in JP/m.test(none) && /^Peak: none, /m.test(none), `${lone.join(" + ")}\n${none}`);
const later = H.release.filter((c) => /\(/.test(c.name) && cards.has(c.name) && (!c.gl || c.gl > "2026-12-25"))[0].name, soon = together(`best team with ${later} and ${V.find((x) => x.split(" (")[0] !== later.split(" (")[0])}`);
ok(soon.includes(`(not in Global yet: ${later}`), `${later}\n${soon}`);
const three = [...T.find((x) => x.wo === "CC Global" && x.art === "best").wer].filter((x) => /\(/.test(x)).slice(0, 3); ok(together(`best team with ${three.join(", ")}`).split("\n").length <= 7, "drei Namen: zu viele Zeilen");
ok(/^CC:/m.test(together("best team with kenma and lev")) && /^Peak:/m.test(together("bestes team mit korai und bokuto")), "beide Teile, CC und Peak");
for (const q of ["best team with kenma", "atsumu miya best team", "best team global", "Kenma memory Korai", "who are the best setters"]) ok(!together(q), `kein Team-Block bei „${q}“`);
// Spitznamen und Tippfehler wie in der Suche; die Seltenheit gehört zu ihrem Namen, auch in einer Liste mit Komma
ok(together("best team with noya and bokuto") === together("best team with nishinoya and bokuto") && together("best team with nishinoya and bokuto"), "Spitzname Noya"); ok(/of the 3 asked|Nishinoya/.test(together("best team with noya, bokuto and akaashi")), "Noya fällt nicht weg");
ok(together("best team with sakusa ur, bokuto sp") === together("best team with sakusa ur and bokuto sp") && !/Bokuto[ (][^)]*\bUR\b/.test(together("best team with sakusa ur, bokuto sp")), "Seltenheit nach Komma");
ok(together("best team with sakusa ur bokuto sp") === together("best team with sakusa ur and bokuto sp"), "Seltenheit ohne Komma");
const empty = { ...DATA, chunks: DATA.chunks.filter((c) => !/^(cc-team|tiertest|peak-team)$/.test(c.kind)) }; ok(teamList(empty).length === 0, "ohne Teams keine Liste");

// Von der Bank
const bench = (q) => { const m = /ON THE BENCH[^]*?(?=\n\n|$)/.exec(block(q)); return m ? m[0] : ""; };
ok(/Shinsuke Kita \(SSR\).*front row gets its bonus then too/.test(bench("does kita r2 work from the bench")), "Kita SSR von der Bank"); ok(/Fireworks Festival/.test(bench("kita sp bench")) && !/Kita \(SSR\)/.test(bench("kita sp bench")), "nur Kita SP");
ok(/Shinsuke Kita \(SSR\): nothing else listed.*need him on the court.*buff he already gave/.test(bench("does kita r4 work from the bench")), "was nicht in der Liste steht, braucht das Feld");
for (const q of ["does r4 take effect from the bench", "how many bench players can I have", "best bench players in cc", "kita r2 effect"]) ok(!bench(q), `kein Bank-Block bei „${q}“`);

// CC und Peak nebeneinander
const card = H.chunks.find((c) => c.title.startsWith("CC resonance steps: ") && H.chunks.some((x) => x.title === c.title.replace("CC", "Peak"))).title.slice(20), hit = (t) => `### ${t}\nText`;
for (const [a, b] of [["CC resonance steps", "Peak resonance steps"], ["Peak resonance steps", "CC resonance steps"]]) { ok(block(card, hit(`${a}: ${card}`)).includes(`- ${b}: ${card}: `), `${a} ohne ${b}`); ok(!block(card, `${hit(`${a}: ${card}`)}\n${hit(`${b}: ${card}`)}`).includes("ALSO IN THE HUB"), "beide da, kein Hinweis"); }
// Der Zusatz steht vor den Treffern, und alle Treffer bleiben
const q = "best team with kenma and lev", f = searchWiki(DATA, q, 5, NOW), x = withExtras(DATA, q, f, NOW); ok(x.endsWith(f.slice(f.search(/^### /m))) && x.length > f.length, "Treffer bleiben");
console.log(`Zusatz ok (${n} Prüfungen, ${T.length} Teams)`);
