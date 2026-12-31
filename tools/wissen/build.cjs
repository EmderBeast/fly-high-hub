#!/usr/bin/env node
// Wissen von Discord-Bot und Web-Chat aus den Dateien des Hubs (22.12.2026). Vorher lag das in sieben Skripten im Bot-Ordner auf dem PC und
// musste von Hand gestartet werden; dadurch waren Bestteams, Potentials und Peak-Meta wochenlang alt.
//   node tools/wissen/build.cjs           (nach tools/discord/build.cjs, daraus kommen die Bestteam-Einträge)
// Schreibt
//   discord/wissen.json                   für den Bot: { hash, version, files: {"10-beste-teams.md": …}, hub: { banners, release, …, chunks } }
//   chat-api/daten.js, chat-api/prompt.js für den Web-Chat (functions/api/chat.js)
// Läuft im Workflow "Discord content" bei jeder Änderung an den Quellen. Gleiche Quellen ergeben gleiche Dateien (kein Datum von heute).
// Von Hand gepflegt: fest/*.md (Texte) und web-regeln.md (Regeln des Web-Chats).
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const HUB = path.resolve(__dirname, "../.."), CHAT = path.join(HUB, "chat-api"), { RULES, RULES_PK, old } = require("../../hub/genau.js"), woVon = require("./alt.cjs");
const read = (...p) => fs.readFileSync(path.join(HUB, ...p), "utf8").replace(/\r/g, "");
const fest = (f) => read("tools", "wissen", "fest", f).trim();

const wiki = require("./wiki.cjs")(HUB), extra = require("./extra.cjs")(HUB, wiki.release, { made: wiki.relMade }), cc = require("./cc.cjs")(HUB, wiki.release);
// geprüfte Regeln des Spiels (fest/funde.json): neue Funde kommen dorthin, jede mit eigenen Testfragen
const funde = require("./funde.cjs")(HUB);

// ---------- die acht Bestteams komplett, aus den fertigen Discord-Beiträgen ----------
// Erst die Links [Name](Adresse) auflösen, dann nackte Adressen und Fettschrift. Andersherum fraß die Adresse alles bis zum nächsten Leerzeichen,
// und in "Was ist neu" fehlten Namen und Klammern.
const plain = (s) => String(s || "").replace(/\[([^\]]*)\]\([^)\s]*\)/g, "$1").replace(/\*\*|https?:\/\/[^\s)*]+/g, "").replace(/\n{2,}/g, "\n").trim();
// "Why this team works" nennt je Karte Skilltexte: auch dort den Hinweis anhängen, was im Spiel anders ist
const spiel = require("./spiel.cjs")(HUB);
const raw = (() => { const w = {}; w.window = w; require("vm").runInNewContext(read("wiki/lib/hfh-data.js"), w); return w.HFH_RAW; })();
const idOf = new Map(raw.characters.map((c) => [c.name.toLowerCase(), c.id]));
const inGame = (txt) => { let id = 0; return txt.split("\n").map((l) => {
  // Überschrift einer Karte: "Name · 5.0 % of points", ohne Punkteanteil nur "Name"
  if (!l.startsWith("› ")) { id = idOf.get(l.split(" · ")[0].toLowerCase()) || 0; return l; }
  const part = l.match(/^› (Skill|Resonance) (\d)/);
  return part && id ? l + spiel.player(id, part[1][0] + part[2]) : l;
}).join("\n"); };
const OPP = { r: "Receive", p: "Power", q: "Quick", b: "Block" }, OWN = { r: "Power", p: "Block", q: "Receive", b: "Quick" };
const teamChunks = [], coachLines = [], ccBest = [];
// Test-Stand je Bestteam (teams/tested.json): was im echten Spiel bestätigt ist und was nicht, steht an jedem Bestteam dabei
const stand = require("./teststand.cjs")(HUB), standDe = [], standChunks = [];
// TESTED = die Wörter, die nach diesen Einträgen fragen; TESTW = Wörter, die dazu passen, allein aber etwas anderes meinen (Wechsel-Regeln, Help the Sim).
// Alles außer TESTED steht auch in weak: Ohne ein Wort aus TESTED kommt der Eintrag nicht, die Aufstellung des Teams bleibt vorn.
const TESTED = "tested untested confirmed unconfirmed proven verified getestet ungetestet bestätigt unbestätigt belegt", TESTW = "test state real game still counts after substitution subbed out bench libero";
for (const post of JSON.parse(read("discord", "content.json")).forums["top-teams"].posts) {
  const m = post.key.match(/^cc-(g|jp)-([rpqb])$/); if (!m) continue;
  const reg = m[1] === "g" ? "Global" : "JP", opp = OPP[m[2]], name = `best CC team ${reg} vs ${opp}`;
  const parts = post.messages.flatMap((x) => x.embeds || []).slice(1).map((e) => [plain(e.title), plain(e.description)]);
  const why = parts.filter(([t]) => /Why this team works/.test(t)), rest = parts.filter(([t]) => !/Why this team works|Common mistakes/.test(t));
  if (rest.length < 3 || !why.length) throw new Error("Discord-Beitrag unvollständig: " + post.key);
  const B = cc.best(m[1], m[2]), co = B.coach, coach = `${extra.coachNm(co.id)}${co.target ? `, bonus on ${extra.nm(+co.target)}` : ""}`;
  coachLines.push(`- ${reg} gegen ${opp}: ${coach}`); ccBest.push({ reg, opp, coach });
  const keys = `best cc team club contest ${reg} ${reg === "JP" ? "japan" : ""} vs against ${opp} ${OWN[m[2]]} team lineup subs coach memories potentials settings replacement`.toLowerCase();
  const join = (list) => list.map(([t, d]) => `${t.replace(/^\P{L}+/u, "")}:\n${d}`).join("\n");
  teamChunks.push({ kind: "cc-team", max: 9000, title: `Best CC team ${reg} vs ${opp} (own specialty ${OWN[m[2]]}): lineup and settings`, keys,
    text: `The ${name} of the CC simulator (${cc.gemessen(`b_${m[1]}_${m[2]}`)}), everything fully built. Page: https://fly-high-hub.pages.dev/#cc/meta\n${join(rest)}\nCoach: ${coach}.${extra.pasOf(co)}` });
  teamChunks.push({ kind: "cc-team", max: 7000, title: `Best CC team ${reg} vs ${opp}: why it works`, keys: `${keys} why works reason skills`,
    text: `Why the ${name} works (CC simulator ${cc.stand}):\n${inGame(join(why))}` });
  const ts = stand.cc(m[1], m[2]);
  if (ts) {
    // Der Eintrag mit der Aufstellung selbst bleibt, wie er ist: Die Suche gibt zusammen höchstens etwa 16 000 Zeichen zurück, und neben einer
    // langen Liste passt er schon ohne Zusatz nur knapp hinein (tools/wissen/schulen-test.mjs, bei Global vs Block bleiben 47 Zeichen).
    // Der Stand steht in 10-beste-teams.md (immer dabei) und ausführlich im eigenen Eintrag.
    standDe.push(`- ${reg} gegen ${opp}: ${stand.brief(ts)}`);
    // weak: Nach dem Team allein fragt niemand diesen Eintrag ab; er kommt erst, wenn die Frage auch nach getestet/bestätigt fragt. So bleibt auf
    // "best CC team Global vs Receive" die Aufstellung vorn.
    standChunks.push({ kind: "team-tested", max: 7000, title: `Tested in the game: best CC team ${reg} vs ${opp}`, keys: `${keys} ${TESTW} ${TESTED}`, weak: `${keys} ${TESTW}`, text: stand.detail(ts, name, "https://fly-high-hub.pages.dev/#cc/meta") });
  }
}
if (teamChunks.length !== 16) throw new Error("Es fehlen Bestteams in discord/content.json");

const coaches = ["# Coaches", "",
  "Effekte wie im Spiel, Werte je Coach-Stufe 1/2/3 durch / getrennt. Nur diese Angaben verwenden, nichts dazuerfinden. Welche PAs (Positional Advantages) ein Team nimmt, steht im Eintrag des Teams (search_wiki \"best CC team Global vs Power\" bzw. \"peak meta global attack #1\").", "",
  ...wiki.chunks.filter((c) => c.kind === "coach").map((c) => "- " + c.text.replace(/^Coach /, "").replace(/ \(values per level separated by \/\)$/, "")),
  "", "## Coach der besten CC-Teams", ...coachLines].join("\n");

const STAND_HEAD = (was) => `## Im Spiel getestet? ${was}\n\nStand Help the Sim, geprüfte Mitschnitte bis ${stand.checks}. Bestätigt = ein geprüfter Mitschnitt zeigt die Wirkung; teilweise = mindestens eine Wirkung gezeigt; nicht getestet = nur aus Spieltabelle oder Skilltext. Nennst du eines dieser Teams, sag in einem Satz dazu, wie viel bestätigt ist und was Wichtiges noch nicht. Jeder Effekt und Wechsel einzeln: Suche „tested in the game“ + Team.\n`;
const STAND_CC = standDe.length ? `\n\n${STAND_HEAD("Beste CC-Teams")}${standDe.join("\n")}` : "";
// Peak: die besten Teams je Seite und Region aus derselben Datei. Zugeordnet wird über den Inhalt des Teams (Feld id des Eintrags aus extra.cjs),
// nicht über den Rang: Die Rangfolge der Datei ist die der Seite, die des Wissens weicht davon ab. Der Rang im Text kommt aus dem Eintrag selbst.
// Zwei Teams der Seite können denselben Schlüssel haben (gleiche Sechs nach den Wechseln, andere Starter): Es zählt nur das, das der Eintrag
// beschreibt (gleiche Startaufstellung). Führt das Wissen das Team in dieser Region nicht, bleibt es hier weg.
const standPeak = [];
for (const { t: ts, reg, side, key, start, names, li } of stand.peak()) {
  const regName = reg === "gl" ? "Global" : "JP", kind = side === "atk" ? "attack" : "defense";
  const hit = Object.entries(extra.peakTeams).find(([, T]) => T.key === key && JSON.stringify(T.t.start || {}) === start), own = hit ? extra.chunks.filter((c) => c.kind === "peak-team" && c.id === hit[0]) : [];
  const rank = own.length === 1 && (own[0].title.match(new RegExp(`\\b${regName} ${kind} team #(\\d+)`)) || [])[1];
  if (!rank) continue;
  const title = `Peak meta: ${regName} ${kind} team #${rank}`, team = `peak meta team ${regName.toLowerCase()} ${reg === "jp" ? "japan" : ""} ${kind} #${rank} ${names.join(" ")}`.replace(/\s+/g, " ");
  standPeak.push([reg, side, +rank, `- ${regName} ${side === "atk" ? "Angriff" : "Abwehr"} #${rank}: ${stand.brief(ts)}`]);
  standChunks.push({ kind: "team-tested", max: 7000, title: `Tested in the game: ${title.replace("Peak meta: ", "Peak ")}`, keys: `${team} ${TESTW} ${TESTED}`, weak: `${team} ${TESTW}`,
    text: stand.detail(ts, `Peak ${regName} ${kind} team #${rank} of the meta (${names.join(", ")}${li ? ", libero " + li : ""}, as the Peak page shows it)`, "https://fly-high-hub.pages.dev/peak/") });
}
// Die Einträge der Peak-Teams selbst bleiben, wie sie sind: Zwei davon füllen die 16 000 Zeichen der Suche schon bis auf 30 Zeichen
// (tools/wissen/suche-test.mjs), eine Zeile mehr und der zweite fiele heraus. Der Stand steht für sie in 12-peak.md (immer dabei) und im eigenen Eintrag.
standPeak.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : a[2] - b[2]));
const peak = require("./peak-text.cjs")(path.join(HUB, "peak"), wiki.release, { made: wiki.relMade }).trim() + (standPeak.length ? `\n\n${STAND_HEAD("Beste Peak-Teams")}${standPeak.map((x) => x[3]).join("\n")}` : "");
const files = {
  "10-beste-teams.md": `${cc.teams.trim()}${STAND_CC}\n\n${extra.soonText(cc.jpRank)}`, "11-tierliste.md": cc.tier.trim(), "12-peak.md": peak, "14-coaches.md": coaches,
  "15-hub-seite.md": fest("15-hub-seite.md").replace("{{SEITEN}}", require("./seiten.cjs")(HUB)).replace("{{HANDY}}", require("./seiten.cjs").handy(HUB)),
  "16-ssr-cc.md": fest("16-ssr-cc.md").replace("{{TEAMS}}", () => cc.lower), "17-formel.md": `${fest("17-formel.md")}\n\n${funde.short}`, "18-videos.md": fest("18-videos.md"),
};

// gemessene Memory-Vergleiche, Auswechsel-Wissen, Videos, Simulator gegen echte Matches
const memory = require("./memory.cjs")(HUB), more = [...memory.chunks, ...["auswechslung", "videos", "genau"].flatMap((f) => require(`./${f}.cjs`)(HUB).chunks)];
// „Welche Werte soll Korai am Ende haben?“: Zahlen zum empfohlenen Umbau, wie „Stats Info“ im Spiel sie zeigt
{
  const values = require("./werte.cjs")(extra.engine);
  for (const [c, mode] of [...cc.chunks.map((c) => [c, "c"]), ...extra.chunks.map((c) => [c, "p"])]) if (c.build) { c.text += `\n- ${values(c.id, c.build, memory.best(mode, c.id), memory.memName)}`; delete c.build; }
}
// Sätze in Videos, die nicht stimmen: im Wissen steht das Richtige, das Video selbst bleibt, bis es neu gemacht wird
const VIDFIX = [
  ["When your players with Scoring Ace touch the ball, each PERFECT touch by your team this round increases its power by 20 percent of the corresponding stats, up to 300 percent maximum, lasting 2 net crossings.",
    "Each PERFECT touch by your team this round gives all your players on the court 20 percent more power (the video reads out the game text, which only names the Scoring Ace)."],
  // Eine Kopie ist eine Skill-Stufe, erst zwei sind eine Resonanz-Stufe (23.12.2026, funde.json "copies-per-resonance")
  ["Every extra copy of a card raises its resonance, up to resonance six, and resonance levels unlock extra effects.",
    "Every extra copy of a card raises one skill by one level, two extra copies are one resonance step (R4 = 7 copies in total, everything max = 11), and resonance steps unlock extra effects."],
  // Der Wechselplan des Teams (JP gegen Receive) nimmt ihn schon nach Ballwechsel 1 raus
  ["Aran from Winter Sports, Pos 4, out after rally 2.", "Aran from Winter Sports, Pos 4, out after rally 1."],
];
for (const [a, b] of VIDFIX) { let n = 0; for (const c of more) if (/^video/.test(c.kind) && c.text.includes(a)) { c.text = c.text.replaceAll(a, b); n++; } if (!n) throw new Error("Satz im Video-Wissen nicht mehr da, VIDFIX aufräumen: " + a); }
// "Was ist neu" nach Spiel-Updates (discord/update.json, dieselben Texte wie in #announcements): die letzten drei
const news = JSON.parse(read("discord", "update.json")).posts.slice(-3).map((p) => ({
  kind: "update", max: 4000, title: `What's new: ${plain(p.embeds[0].title)}`, keys: `what's new game update latest patch neu neues ${p.date}`,
  text: `Game update on ${p.date} (${p.region || "Global"}).\n` + p.embeds.flatMap((e) => [plain(e.description), ...(e.fields || []).map((f) => `${plain(f.name)}:\n${plain(f.value).replace(/<t:(\d+):\w>/g, (m, t) => new Date(t * 1000).toISOString().slice(0, 10))}`)]).filter(Boolean).join("\n"),
}));
// Help the sim: die festen Beiträge aus #help-the-sim-guide (discord/guide.json). Punkte und Rollen kommen aus derselben Quelle wie auf der Seite
const GUIDE = { what: ["What gets sent to the Hub from my matches, is it anonymous, and why it matters", "anonymous privacy data sent help the sim daten gesendet anonym was ist"],
  pc: ["Sim tests on PC: HFH Client with BlueStacks or LDPlayer, step by step", "help the sim pc computer windows client bluestacks ldplayer emulator set up start einrichten anleitung schritte"],
  android: ["Sim tests on an Android phone: no PC needed, step by step", "help the sim android phone app mobile no pc handy ohne pc anleitung schritte"],
  points: ["Sim Access: how many points unlock the Hub, the simulators and the team videos", "points roles sim helper tester analyst expert legend sim access unlock locked hub simulator punkte rollen freischalten zugang gesperrt warum"] };
const GOAL = read("chat-api", "access-rules.js").match(/^export const goal = (\d+);/m)[1];
const guide = JSON.parse(read("discord", "guide.json")).posts.map((p) => ({ kind: "help", max: 2500, title: GUIDE[p.key][0], keys: GUIDE[p.key][1],
  text: (p.key === "points" ? "The Hub is not down. The simulators, most pages and the team videos are locked on purpose until you have Sim Access. You get it for free with {goal} confirmed points from Help the sim.\n".replace("{goal}", GOAL) : "") + plain(p.text.replace(/^# .*\n/, "").replace(/(?<!\*)\*([^*\n]+)\*(?!\*)/g, "$1").replace("{roles}", JSON.parse(read("client", "tests", "list.json")).tiers.map((t) => `${t.name} ${t.pts}`).join(", "))
    .replace(/\{goal\}/g, GOAL).replace(/\{(#[\w-]+)\}/g, "$1")) }));
// "Reicht R2 oder braucht die Karte R4?" je Karte (reso/data.js, tools/reso/build.cjs)
const reso = require("./reso.cjs")(HUB).chunks;
// laufende und kommende Events mit Belohnungen; die kurze Liste (hub.events) kommt in den <today>-Block
const events = require("./events.cjs")(HUB);
// Packs und Pässe, Rating, Anleitungen zu den Seiten: Fragen, zu denen bis 23.12.2026 nichts im Wissen stand
const money = require("./einnahmen.cjs")(HUB);
const help = [...money.chunks, ...["packs", "rating", "ziehen", "programme", "hilfe"].flatMap((f) => require(`./${f}.cjs`)(HUB).chunks), ...require("./wiederkehr.cjs")(wiki).chunks];
// Ranglisten nach Position, aus den beiden Tierlisten
const cards = new Map(raw.characters.map((c) => [c.id, { name: extra.nm(c.id), rarity: c.rarity, pos: c.pos }]));
const ranks = require("./rang.cjs").rankings({ cards, release: wiki.release, made: wiki.relMade, cc: cc.tierData, peak: extra.tierData,
  verdict: (id) => ((extra.chunks.find((c) => c.kind === "cc-soon" && c.id === id) || { text: "" }).text.match(/^Verdict: (.*)$/m) || [])[1] });
const chunks = [...wiki.chunks, ...funde.chunks, ...teamChunks, ...standChunks, ...ranks, ...cc.chunks, ...extra.chunks, ...reso, ...more, ...help, ...guide, ...news, ...events.chunks];
// Neue und kommende Karten: Das Urteil für Global steht auch in ihren Tierlisten-Einträgen, gleich in der zweiten Zeile. Anlass: Auf „Lohnt sich Shirabu
// (Blazing Beach)?“ las der Bot nur seinen Test aus den Japan-Teams, sah das Urteil nicht und rechnete stattdessen fast zwei Minuten selbst.
for (const [kind, mode, test] of [["cc-soon", "CC", (n) => `${n} CC tier test`], ["peak-soon", "Peak", (n) => `Peak tier list: ${n}`]]) {
  let n = 0;
  for (const s of chunks.filter((c) => c.kind === kind)) {
    const v = (s.text.match(/^Verdict: (.*)$/m) || [])[1], t = chunks.find((c) => c.title === test(s.title.replace(/^.*?: /, "")));
    if (!v) throw new Error(`${s.title}: Zeile „Verdict: …“ fehlt`);
    if (t) { t.text = t.text.replace(/\n|$/, `\nFor Global (${mode}): ${v} Numbers: search "${s.title}".\n`).trim(); n++; }
  }
  if (!n) throw new Error(`kein Tierlisten-Eintrag zu ${kind}`);
}
// „Ich habe Korai nicht, wen nehme ich stattdessen?“: Ersatz je Karte der Bestteams
const keyOf = (mode, reg, who) => require("./teamkey.cjs")(mode === "cc" ? cc.best(reg === "gl" ? "g" : "jp", who[0]) : require("./peak-text.cjs").best[reg][who]);
const swaps = require("./ersatz.cjs")({ hub: HUB, raw, why: cc.why, keyOf, nm: extra.nm, memName: memory.memName });
// Überblicke zu Memories, Potentials, Hauptangreifern, Coaches und kommenden Karten: für Fragen ohne Kartennamen, aus den Einträgen von oben
const aufbau = require("./aufbau.cjs"), form = { ccTeam: (reg, vs) => cc.best(reg === "gl" ? "g" : "jp", vs[0]), peakTeams: extra.peakTeams }, auto = aufbau.measured({ hub: HUB, ...form });
chunks.push(...require("./ueberblick.cjs")({ hub: HUB, chunks: [...chunks, ...swaps], scorers: auto.peak.filter((x) => x.r.pts).map((x) => ({ reg: x.reg, rank: x.rank, id: x.r.pts[0][0], share: x.r.pts[0][1] })), cards, release: wiki.release, made: wiki.relMade, coachJp: raw.coaches.filter((c) => wiki.coachJp[c.id]).map((c) => c.name), cc: cc.tierData, peak: extra.tierData, best: ccBest, memName: memory.memName, potSets: cc.potSets, why: cc.why }));
// „Welche Memorys sind universell?“ und „Welche SSR sind gut für CC?“: je Position gezählt
chunks.push(...require("./empfehlung.cjs")({ hub: HUB, chunks, cards, release: wiki.release, made: wiki.relMade, memories: raw.memories, memName: memory.memName, tier: cc.tierData, ccTeam: form.ccTeam, since: cc.since }));
// „Auto oder von Hand?“ (gemessen) und „Wie baue ich ein Team?“
chunks.push(...aufbau({ auto, ...form, cards, why: cc.why, cheap: swaps.cheap }));
// „Wann wechsle ich Lev aus?“: die Wechselpläne der Bestteams, als Übersicht und je Karte
const [, rallies] = chunks.find((c) => c.title.startsWith("Club Contest: how it works")).text.match(/about (\d+) rallies/);
chunks.push(...require("./wechselplan.cjs")({ ...form, cards, rallies }));
// „Was ist gerade die Meta?“: stärkste Teams und meistgenutzte Karten
chunks.push(...require("./meta.cjs")({ auto, ...form, cards, why: cc.why, fromBench: chunks.find((c) => c.kind === "list" && c.title.startsWith("List: which skills and resonances work from the bench")).text }));
// „Wer kontert Bokuto in Peak?“: Verteidigungen je Hauptangreifer und umgekehrt
chunks.push(...require("./konter.cjs")({ M: extra.peakMeta, peakTeams: extra.peakTeams, nm: extra.nm }));
// „Was ist ein guter Score?“, „Wie hart schlägt Korai?“
chunks.push(...require("./score.cjs")({ hub: HUB, why: cc.why, keyOf, nm: extra.nm }));
// „Welcher Coach-Bonus ist der beste?“, „Bringen die Bond-Sterne etwas?“
const peakKeys = new Set(Object.values(extra.peakTeams).map((T) => require("./teamkey.cjs")(T.t.team)));
chunks.push(...require("./coachboni.cjs")({ hub: HUB, H: extra.engine, nm: extra.nm, valid: (r) => (r.mode === "cc" ? r.key === keyOf("cc", r.reg, r.who) : peakKeys.has(r.key)) }));
// Diese Messungen hängen am Team, nicht an der Fassung des Simulators: Nach neuen Regeln stünden sonst alte Punkte neben den neuen Durchschnitten der Seite
for (const f of ["zahlen", "boni"]) { const { ver } = JSON.parse(fs.readFileSync(path.join(HUB, "tools", "wissen", "fest", `${f}.json`), "utf8")); if (ver !== extra.engine.VERSION) console.log(`${f}.json: gemessen mit Simulator ${ver}, auf der Seite läuft ${extra.engine.VERSION}. Neu messen mit tools/reso/${f}.cjs`); }
// Wörterbuch: Positionen, Kürzel, Ultimate, Abklingzeit
chunks.push(...require("./glossar.cjs")({ chars: raw.characters }));
// Einsteigerfragen: Resonance Swap, wie viele Karten es gibt
chunks.push(...require("./grundfragen.cjs")({ hub: HUB, raw, release: wiki.release, made: wiki.relMade, nm: extra.nm }));
chunks.push(...swaps);
// Gemessene Zahlen nennen die Fassung des Simulators, mit der sie gemessen sind. Liegt sie vor den letzten neuen Regeln (RULES in hub/genau.js), steht das gleich dahinter, hier an einer Stelle für alle
// Einträge: bei jeder Fassung einmal (CC und Peak sind oft getrennt gemessen). Nicht, wo eine Fassung etwas anderes heißt (Änderungsprotokoll, geprüfte Regeln, Videos, Wochenbericht, „Wie genau ist der
// Simulator?“) und wo cc.cjs oder extra.cjs in derselben Zeile schon mehr dazu sagen
for (const c of chunks) if (!/^(changelog|finding|mechanic|video|report|accuracy)/.test(c.kind)) {
  const da = new Set(), e = { kind: c.kind, title: c.title, text: c.text };
  c.text = String(c.text || "").replace(/\b(4\.\d+\.\d{1,3})\b(?: \((?:\d{4}-\d\d-\d\d|\d\d\.\d\d\.\d{4})\)|, (?:\d{4}-\d\d-\d\d|\d\d\.\d\d\.\d{4}|\d{1,2} [A-Z][a-z]+ \d{4}))?/g, (m, ver, i, alles) => {
    const wo = woVon(e, i); if (da.has(ver) || !old(ver, wo)) return m; da.add(ver);
    return /^.{0,80}new rules/.test(alles.slice(i + m.length)) ? m : `${m}, before the new rules of ${wo === "peak" ? RULES_PK : RULES}`;
  });
}
const SITE = "https://fly-high-hub.pages.dev/";
for (const c of chunks) {
  c.text = String(c.text || "").replace(/https:\/\/claude\.ai\/artifact\/Hzk2J5V4nWn73TZ7fp58Mx/g, SITE);
  // Punkt hinter einem Text, der schon mit einem endet ("Awareness EnH.."); Videos bleiben wörtlich
  if (!/^video/.test(c.kind)) c.text = c.text.replace(/([^.])\.\.(?=\s|$)/g, "$1.");
}
// Die Suche (chat-api/hub.js und der Bot) zeigt je Eintrag höchstens max Zeichen, ohne Angabe 3000 (Spieler 5000). Längeres war bisher still
// abgeschnitten: bei 101 Karten fehlte das Ende des Tierlisten-Tests.
for (const c of chunks) if (c.text.length > (c.max || (c.kind === "player" ? 5000 : 3000))) {
  if (c.text.length > 9000) throw new Error(`Eintrag zu lang: ${c.title} (${c.text.length} Zeichen)`);
  c.max = c.text.length;
}
// income: Gratis-Belohnungen der Events je Tag für die Rechner im Chat (chat-api/calc.js). Die Memory-Banner (mem) braucht nur dieser Bau
const { mem: _, ...data } = wiki, hub = { ...data, events: events.list, income: money.income, chunks };

const NAME = new RegExp("\\bE" + "mre\\b");
const write = (f, txt) => {
  if (NAME.test(txt)) throw new Error("echter Name in " + f);
  fs.writeFileSync(path.join(HUB, f), txt);
};
// Testfragen zu den Funden nur für den Bot (test/): die Suche prüft tools/wissen/test.mjs hier im Hub, die Antwort des Modells der Bot
const body = { version: cc.version, files, hub: { ...hub, findings: funde.tests } };
write("discord/wissen.json", JSON.stringify({ hash: crypto.createHash("sha1").update(JSON.stringify(body)).digest("hex").slice(0, 12), ...body }));

// ---------- Web-Chat ----------
const simChars = raw.characters.map((c) => ({ id: c.id, name: c.name, rarity: c.rarity }));
// JSON.parse auf einen Text ist beim Start schneller als ein riesiges Objekt, und ein Text ohne Zeichen über U+00FF braucht dort nur halb so viel Speicher.
// Das Wortverzeichnis der Suche liegt fertig dabei: Der Start aller Dienste zusammen darf bei Cloudflare höchstens eine Sekunde rechnen (chat-api/woerter.js)
const daten = JSON.stringify({ ...hub, simChars, woerter: require("../../chat-api/woerter.js").pack(chunks) }).replace(/[^\x00-\xff]/g, (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"));
write("chat-api/daten.js", `// Erzeugt mit tools/wissen/build.cjs. Nicht von Hand ändern.\nexport default JSON.parse(${JSON.stringify(daten)});\n`);
const wissen = Object.entries({ "00-ueber-emder.md": fest("00-ueber-emder.md"), ...files }).map(([f, t]) => `<datei name="${f}">\n${t}\n</datei>`).join("\n\n");
const prompt = read("tools", "wissen", "web-regeln.md").trim().replace("{{WISSEN}}", () => wissen);
// Über 100.000 Tokens kostet jede Anfrage an Haiku das Fünffache. Gemessen: etwa 2,1 Zeichen je Token.
// Der Discord-Bot nimmt höchstens 110.000 Zeichen an (src/wissen.js, MAX_TEXT). Darüber lehnt er den ganzen Stand ab und antwortet still mit dem alten weiter
const botText = Object.values(files).reduce((n, t) => n + t.length, 0);
if (botText > 108000) throw new Error(`Texte für den Discord-Bot zu lang: ${botText} Zeichen, höchstens 108000. Neue Regeln mit "prompt": false in fest/funde.json stehen nur in der Suche`);
if (prompt.length > 170000) throw new Error(`Prompt des Web-Chats zu lang: ${prompt.length} Zeichen, höchstens 170000 (Preisstufe ab 100.000 Tokens)`);
write("chat-api/prompt.js", `// Erzeugt mit tools/wissen/build.cjs. Nicht von Hand ändern.\nexport const SYSTEM = ${JSON.stringify(prompt)};\n`);

const by = {}; for (const c of chunks) by[c.kind] = (by[c.kind] || 0) + 1;
console.log(`Simulator ${cc.version}, ${chunks.length} Einträge`, by);
console.log("Prompt-Dateien (Zeichen):", Object.fromEntries(Object.entries(files).map(([f, t]) => [f, t.length])), "Web-Prompt gesamt:", prompt.length);
