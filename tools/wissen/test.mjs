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
for (const f of FUNDE) {
  const c = DATA.chunks.find((x) => x.kind === "finding" && x.id === f.id); assert.ok(c, `Fund ${f.id} fehlt im Wissen`);
  for (const q of f.ask) assert.ok(heads(q).slice(0, 2).includes(c.title), `Fund „${f.id}“: die Frage „${q}“ findet nur ${JSON.stringify(heads(q))}`);
}
assert.ok(FUNDE.some((f) => f.id === "libero-two-middles"));
// Neue und kommende Karten in Global: Liste im Prompt und Einträge der Suche. Anlass: Zu Bokuto (School Festival) stand im Wissen „bringt den besten
// Global-Teams fast nichts“, weil nur der Tausch in die heutigen Teams zählte. Das neue Bestteam mit ihm ist bis zu 48 % stärker.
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
  const pk = DATA.chunks.find((x) => x.kind === "peak-soon" && x.id === c.id), said = row.match(/Peak (nicht gemessen|kein Platz|echtes Upgrade|kleines Upgrade|bringt fast nichts)/)[1];
  assert.equal(pk ? pk.text.match(/Verdict: (no upgrade|a real upgrade|a small upgrade|brings the best Global teams almost nothing)/)[1] : "", { "nicht gemessen": "", "kein Platz": "no upgrade", "echtes Upgrade": "a real upgrade", "kleines Upgrade": "a small upgrade", "bringt fast nichts": "brings the best Global teams almost nothing" }[said], `${name}: Peak-Urteil in Liste und Eintrag verschieden`);
}
const neuesTeam = JSON.parse(read("cc/index.html").match(/HFH\.SOON = (\{.*\});?\s*$/m)[1]).tl, spOrder = JSON.parse(read("cc/index.html").match(/HFH\.SP_ORDER = (\[[\d,\s]*\])/)[1]);
for (const o of Object.keys(neuesTeam)) for (const g of neuesTeam[o]) { const c = soon.find((x) => x.id === spOrder[g.a]); if (c && g.nd === g.a) assert.ok(c.text.includes(`${g.sc} M instead of`), `${c.title}: neues Bestteam gegen ${o} fehlt`); }
// Peak-Tierliste: Karten, die nur in den JP-Teams gemessen sind, tragen ihren Global-Tag. „nur JP“ stand auch bei Karten, die längst in Global sind
for (const l of bot.files["12-peak.md"].split("\n").filter((l) => /nur in den JP-Teams gemessen/.test(l))) assert.match(l, /in Global (etwa )?ab \d{4}-\d\d-\d\d/, `Global-Tag fehlt: ${l}`);
assert.ok(!/nur JP ·|JP only so far/.test(JSON.stringify(bot)), "„nur JP“ ohne Datum im Wissen");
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
  assert.ok(lost.length <= 5 && lost.every((s) => /Scoring Ace|Aran from Winter Sports, Pos 4|Tsukishima gains Intel with every touch/.test(s.say)), `${v.id}: im Wissen fehlt „${(lost[0] || {}).say}“`);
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
