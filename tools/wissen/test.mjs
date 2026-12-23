// Prüft das gebaute Wissen (nach node tools/wissen/build.cjs): Findet die Suche des Web-Chats zu typischen Fragen den richtigen Eintrag,
// passt der Stand zum Simulator und bleibt der Prompt klein?   node tools/wissen/test.mjs
import fs from "node:fs";
import vm from "node:vm";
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
  ["Winter Trial event rewards", "Global event: Winter Trial"],
  ["Winter Treasure Hunt", "Global event: Winter Treasure Hunt"],
  ["match streak rewards", "Global event: Match Streak"],
]) assert.ok(first(q).startsWith(want), `"${q}" findet zuerst "${first(q)}", erwartet "${want}"`);
assert.match(bannerOverview(DATA, new Date()), /Club Contest opponent school this week: \w+/);
// <today>-Block an festen Tagen. Japan steht in japanischer Zeit in den Spieltabellen (UTC+9), der Club Contest wechselt montags um 06:00 UTC (wie im Wiki)
const at = (t, h) => { const s = bannerOverview(DATA, new Date(t)), i = s.indexOf(h); assert.ok(i >= 0, `<today>: „${h}“ fehlt`); return s.slice(i, s.indexOf("\n" + (h.startsWith("JP") ? "Not in" : "JP"), i)); };
const run = (t, reg, what) => at(t, `${reg} ${what}running now`).split(/coming next/)[0];
assert.ok(!run("2026-12-25T02:59Z", "JP", "").includes("Aran Ojiro (Winter Sports)") && run("2026-12-25T03:00Z", "JP", "").includes("Aran Ojiro (Winter Sports)"), "JP-Banner beginnt um 12:00 japanischer Zeit = 03:00 UTC");
assert.match(bannerOverview(DATA, new Date("2026-12-28T05:59Z")), /this week: Karasuno, next week: Aoba Johsai/);
assert.match(bannerOverview(DATA, new Date("2026-12-28T06:00Z")), /this week: Aoba Johsai, next week: Nekoma/);
const ev = run("2026-12-23T12:00Z", "Global", "events ");
for (const n of ["Winter Trial (until 2027-01-20)", "Winter Treasure Hunt (until 2027-01-20)", "Exchange Gifts (until 2027-01-06)", "Match Streak (until 2026-12-30 and 2027-01-06)"]) assert.ok(ev.includes(n), `Events in Global am 23.12.: „${n}“ fehlt in ${ev}`);
assert.ok(!/BBQ Showdown|Daily Spin/.test(ev) && ev.split("Match Streak").length === 2, "vorbei, immer da oder doppelt");
const nextGl = at("2026-12-23T12:00Z", "Global events running now").split("coming next: ")[1];
for (const n of ["Fireworks Night (Shinsuke Kita (Fireworks Festival)) (from 2027-01-06)", "Volleyball Coin (Winter) expires (on 2027-01-20)"]) assert.ok(nextGl.includes(n), `„${n}“ fehlt in ${nextGl}`);
assert.ok(!/Match Streak|Chain Pack/.test(nextGl), "was alle zwei Wochen wiederkommt, steht nur bei den laufenden Events");
assert.ok(run("2026-12-31T16:00Z", "JP", "events ").includes("New Year Missions") === false && run("2027-01-01T03:00Z", "JP", "events ").includes("New Year Missions (until 2027-01-14)"));

// Wo der Skilltext nicht zum Spiel passt (wiki/lib/herkunft.js) und was Japan geändert hat (HFH_JPCHG in wiki/lib/wiki.js), muss im Eintrag
// der Karte stehen. Sonst nennt der Bot die Zahlen des Skilltexts (Lev Haiba (Term-End): 500 statt 1000 Grundwerte, bis 300 % statt 160 %).
const W = {}; W.window = W; vm.createContext(W);
for (const f of ["hfh-data", "herkunft", "wiki"]) vm.runInContext(read(`wiki/lib/${f}.js`), W);
const RAW = W.HFH_RAW, SRC = W.HFH_SRC, JP = W.HFH_JPCHG, low = (s) => String(s).toLowerCase();
const entry = (kind, name) => { const t = low(name) + (kind === "memory" ? " (memory)" : ""), c = DATA.chunks.find((x) => x.kind === kind && (kind === "bond" ? low(x.title).startsWith(t) : low(x.title) === t)); assert.ok(c, `kein Eintrag für ${kind} ${name}`); return c; };
const facts = (rec) => (rec && rec[5] && !SRC.auto.includes(rec[5]) ? [(SRC.open.includes(rec[5]) ? "→ Not confirmed: " : "→ In the game (this beats the text): ") + SRC.en[rec[5]].split(" Simulator ")[0]] : []);
let nFacts = 0, nJp = 0;
for (const [kind, list, src, jp] of [["player", RAW.characters, SRC.c, JP.chars], ["memory", RAW.memories, SRC.m, JP.mems], ["bond", RAW.bonds, SRC.b, JP.bonds]]) for (const x of list) {
  const want = kind === "player" ? Object.values(src[x.id] || {}).flatMap(facts) : facts(src[x.id]);
  const rows = (kind === "player" ? (jp[x.id] || {}).rows : jp[x.id]) || [];
  if (!want.length && !rows.length) continue;
  // Bonds gleichen Namens gibt es mehrfach: der richtige Eintrag nennt die Karten
  const c = kind === "bond" ? DATA.chunks.filter((y) => y.kind === kind && low(y.title).startsWith(low(x.name))).find((y) => [...want, ...rows.map((r) => r[2])].every((t) => y.text.includes(t))) || entry(kind, x.name) : entry(kind, x.name);
  for (const t of want) { nFacts++; assert.ok(c.text.includes(t), `${c.title}: im Eintrag fehlt „${t}“`); }
  for (const r of rows) { nJp++; assert.ok(c.text.includes(r[2]) && c.text.includes(JP.date), `${c.title}: JP-Änderung fehlt „${r[2]}“`); }
}
assert.ok(nFacts > 80 && nJp > 25, `zu wenige Hinweise (${nFacts}) oder JP-Änderungen (${nJp})`);
const lev = entry("player", "Lev Haiba (Term-End)").text;
for (const t of ["+1000 on all 7 Basic Stats", "+44 % on average", "+160 % at most"]) assert.ok(lev.includes(t), `Lev Haiba (Term-End): „${t}“ fehlt`);
assert.ok(SRC.open.length >= 3 && Object.values(SRC.c).flatMap((x) => Object.values(x)).every((r) => r[0] !== "obs" || SRC.open.includes(r[5])), "Spielerbeobachtungen müssen als unbestätigt gekennzeichnet sein");
// "Why this team works": der Hinweis muss zur Karte darüber gehören (Karten ohne Punkteanteil haben eine Überschrift ohne "· 5.0 % of points")
const idOf = new Map(RAW.characters.map((c) => [low(c.name), c.id]));
let nTeam = 0;
for (const c of DATA.chunks.filter((x) => x.kind === "cc-team" && /why it works/.test(x.title))) {
  let id = 0;
  for (const l of c.text.split("\n").slice(3)) {
    if (!l.startsWith("› ")) { id = idOf.get(low(l.split(" · ")[0])) || 0; assert.ok(id || /^Why this team works/.test(l), `${c.title}: Karte „${l}“ nicht erkannt`); continue; }
    const p = l.match(/^› (Skill|Resonance) (\d)/); if (!p) { assert.ok(!l.includes("→")); continue; }
    const want = facts(SRC.c[id][p[1][0] + p[2]])[0]; nTeam += !!want;
    assert.equal(l.includes("→") ? l.slice(l.indexOf("→")) : undefined, want, `${c.title}: falscher Hinweis bei ${l.slice(0, 60)}`);
  }
}
assert.ok(nTeam > 5, `nur ${nTeam} Hinweise in den Team-Begründungen`);
const all = JSON.stringify(bot);
assert.ok(!SRC.auto.some((n) => all.includes(n) || all.includes(SRC.en[n])), "automatischer Hinweis im Wissen");
assert.ok(!/(?<!instead of )\+ ?500 (basic stats|grundwerte)/i.test(all), "Lev Haiba (Term-End): irgendwo stehen noch +500 Grundwerte für [Scoring Ace]");
// Die Suche zeigt je Eintrag höchstens max Zeichen (Spieler 5000, sonst 3000); was dahinter steht, sieht der Bot nie
for (const c of DATA.chunks) if (c.kind !== "video") assert.ok(c.text.length <= (c.max || (c.kind === "player" ? 5000 : 3000)), `${c.title}: ${c.text.length} Zeichen, die Suche schneidet ab`);
console.log(`Wissen ok (Simulator ${ver}, ${DATA.chunks.length} Einträge, Web-Prompt ${SYSTEM.length} Zeichen)`);
