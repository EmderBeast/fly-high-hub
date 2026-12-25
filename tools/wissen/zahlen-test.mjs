#!/usr/bin/env node
// Die gemessenen und gerechneten Zahlen im Wissen von Bot und Web-Chat: Zielwerte je Karte (werte.cjs), guter Score und Angriffe (score.cjs), Coach-Boni und Bond-Sterne (coachboni.cjs)
//   node tools/wissen/zahlen-test.mjs [wissen.json]          (nach tools/wissen/build.cjs)
// Die Einträge aus Messungen prüft der Test mit erfundenen Daten: Er wird nicht rot, wenn auf der Seite neue Bestteams stehen, und zeigt trotzdem, dass deren alte Zahlen dann wegfallen.
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url), HUB = fileURLToPath(new URL("../..", import.meta.url)), D = JSON.parse(fs.readFileSync(process.argv[2] || `${HUB}/discord/wissen.json`, "utf8")).hub;
const quiet = (f) => { const log = console.log, said = []; console.log = (...a) => said.push(a.join(" ")); try { return [f(), said]; } finally { console.log = log; } };

// 1) Zielwerte: jede Karte in CC und Peak, und jeder Zuwachs geht mit der Zahl der Würfe auf. Ein Wurf gibt im Spiel immer gleich viel, ein Teil hat auf +12 höchstens 5 auf einem Nebenwert
const ROLL = { Awareness: 1.6, Reflex: 1.6, Strength: 3.2, Spirit: 3.2, "Attack Technique": 1.2, "Defense Technique": 1.2 }, pots = D.chunks.filter((c) => /^(cc|peak)-pot$/.test(c.kind)); let checked = 0, plain = 0;
assert.ok(pots.length > 300, `nur ${pots.length} Potential-Einträge`);
for (const c of pots) {
  const m = c.text.match(/^- Stat values with this build, .*? before any buff of the match\): (.*?)\. That is without a single substat\. The account's collection bonds and gallery make up to ([\d,]+) of it \(([A-Za-z ]+)\), an account with less of them shows less\.(?: With substats as on good real pieces: (.*?)\. With perfect ones, as the simulator assumes: (.*?)\.)?$/m);
  assert.ok(m && !/NaN|undefined|null/.test(m[0]), `${c.title}: Zielwerte fehlen`); assert.ok(!c.build, `${c.title}: Zwischenwerte im Eintrag`);
  // die Bedingungen, ohne die ein Spieler seine Potentials für falsch hält, stehen dabei
  for (const x of ["collection bonds at level 5", "Player Gallery at 10,000 points", "six pieces at +12"]) assert.ok(m[0].includes(x), `${c.title}: "${x}" fehlt`);
  const read = (t) => Object.fromEntries(t.split(/, (?=[A-Z])/).map((x) => { const [, n, v] = x.match(/^(.*?) ([\d,.]+)( %)?$/); return [n, +v.replace(/,/g, "")]; })), bare = read(m[1]), part = +m[2].replace(/,/g, "");
  assert.ok(part > 0 && part < bare[m[3]] / 2, `${c.title}: ${part} von ${bare[m[3]]} ${m[3]} aus Kollektionen und Galerie`);
  if (!m[4]) { plain++; continue; } // einigen Karten im CC bringt kein Nebenwert etwas, dann nennt der Guide auch keinen
  const good = read(m[4]), best = read(m[5]);
  for (const [k, v] of Object.entries(good)) assert.ok(v > (bare[k] || 0), `${c.title}: ${k} steigt mit Nebenwerten nicht`);
  for (const [l, counts] of [[good, [11, 9, 6, 4]], [best, [30, 6]]]) for (const [k, v] of Object.entries(l)) if (ROLL[k]) {
    const n = (v - (bare[k] || 0)) / ROLL[k]; assert.ok(counts.some((x) => Math.abs(x - n) < 0.1), `${c.title}: ${k} ${bare[k] || 0} -> ${v} % sind ${n.toFixed(2)} Würfe`); checked++;
  }
}

assert.ok(plain < 20, `${plain} Karten ohne Werte mit Nebenwerten`);

// 2) Guter Score und Angriffe: Zahlen eines Teams, das nicht mehr auf der Seite steht, bleiben draußen
const why = Object.fromEntries(["g", "jp"].flatMap((r) => ["r", "p", "q", "b"].map((w, i) => [`b_${r}_${w}`, { score: (r === "g" ? 300 : 500) + 10 * i, rows: [{ id: 1, s: 80 }, { id: 2, s: 5 }] }])));
const row = (key, avg) => ({ reg: "gl", who: "power", key, score: 310, spread: [50, 80, 120, 140], rallies: 14, spikes: { 14: [30, 80], 16: [40, 100], 18: [30, 120] }, acts: [[1, "spike", 85, 16, avg, 30, 41, 100], [2, "block", 5, 12, 1.5, 3, 5, 90]] });
const V = { cc: [{ reg: "gl", main: 1, v: { r4: 90, r2: 20, r3: 21, skill1: 11, lv60: 80, noMem: 70, noPot: 50, base: 3 } }] }, names = { 1: "Star", 2: "Helfer" }, score = require("./score.cjs");
const made = (rows) => quiet(() => score({ hub: HUB, why, keyOf: () => "heute", nm: (id) => names[id], Z: { ver: "x", n: 400, rows }, V }));
{
  const [[good, hit], said] = made([row("heute", 17)]); assert.equal(said.length, 0);
  assert.match(good.text, /four best Global teams average 300 to 330 million/); assert.match(good.text, /only at R4 90 %, about 285 million/); assert.match(good.text, /Eight of ten matches lie between 80 and 120 %/);
  assert.match(hit.title, /^How hard does the main attacker hit/); assert.match(hit.text, /Global, Star: 16 spikes per match, 17 million each on average\. The hardest spike of a match is usually 30 million, the hardest of all 41 million/);
  const [old, warned] = made([row("gestern", 17)]); assert.equal(old.length, 1, "die Angriffe eines alten Teams stehen noch im Wissen"); assert.ok(!/Eight of ten/.test(old[0].text)); assert.match(warned.join(), /neu messen/);
}

// 3) Coach-Boni: der beste zuerst, wer neben einem anderen nichts mehr bringt, steht dabei, und alte Teams fallen weg. Die Messung zählt in % des fertigen Teams, der Text gegen das Team ohne
// Bonus: Bringen alle fünf 20 % des fertigen Teams, steigt der Score eines Teams ohne Bonus um 25 %
const boni = require("./coachboni.cjs"), { engine } = quiet(() => require("./extra.cjs")(HUB, [], {}))[0], none = { r1: 0, r2: 0, r3: 0, r5: 0, r6: 0, r7: 0, r8: 0 };
const team = (key, who, x) => ({ mode: "cc", reg: "gl", who, key, coach: 1, main: 5701, own: 300, five: [20, 1], has: ["WS:r10", "WS:r9", "S:r3"], lv1: [-1.6, 0], none: [-8, 1], bond3: [-1, 0], bond1: [-2.5, 0], two: { "WS:r10+r9": [15, 1], "WS:r10+r4": [x + 0.1, 1], "WS:r9+r4": [12, 1] },
  pa: Object.fromEntries([...Object.entries({ ...none, r10: x, r9: 6, r4: 7 }).map(([k, v]) => [`WS:${k}`, [v, 0.5]]), ["S:r3", [4, 0.2]], ["MB:r7", [-7, 1]], ["WS:pPowerQuick", [0.8, 0]]]) });
const run = (rows) => quiet(() => boni({ hub: HUB, H: engine, nm: () => "Korai", valid: (r) => r.key === "heute", B: { ver: "x", n: { cc: 200, peak: 160 }, rows } }));
{
  const [[best, stars], said] = run([team("heute", "power", 10), team("heute", "quick", 9)]); assert.equal(said.length, 0);
  assert.match(best.text, /main attacker Korai \(WS\): 1\. WS "Increases ATK Technique by 11% …" \+11\.9 %; 2\. WS "When casting skills, recovers 11 Stamina" \+8\.8 %; 3\. WS "When the ball crosses the net …" \+7\.5 %; 4\. S "When performing Set …" \+5 %\./);
  assert.match(best.text, /All five bonuses of a best team together: Global \+25 %/); assert.match(best.text, /so much higher is the score than with the same team and coach without any bonus/); assert.match(best.text, /lower by 10 % in Global than with a level 15 coach who has no bonus/);
  assert.match(best.text, /the best two together for the main attacker, in every team: "Increases ATK Technique by 11% …" and "When the ball crosses the net …" \(\+18\.8 %\)\. "When casting skills …" brings nothing more next to "Increases ATK Technique by 11% …"/);
  assert.match(best.text, /these cost score: MB "Increases Basic Stats by 11% …" in Global \(2 of 2 teams, 8\.8 %/); assert.ok(!/Peak \(/.test(best.text), "ohne Peak-Messung keine Zahlen zu Peak");
  assert.match(stars.text, /at 1 star instead of 5 loses 2\.5 % of the score at most/); for (const c of [best, stars]) assert.ok(!/NaN|undefined|null/.test(c.text), c.title);
  const [gone, warned] = run([team("gestern", "power", 10)]); assert.equal(gone.length, 0); assert.match(warned.join(), /neu messen/);
}
console.log(`Zahlen ok: Zielwerte zu ${pots.length} Einträgen (${checked} Zuwächse nachgerechnet), Score, Angriffe, Coach-Boni und Bond-Sterne`);
