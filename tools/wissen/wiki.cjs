// Wiki-Teil des Bot- und Web-Chat-Wissens: ein Eintrag je Spieler, Memory, Coach, Bond, Kollektion, Schule und Exercising-Frage,
// dazu Banner-/Release-Plan (Global + JP), Memory-Banner (Global) und Geschenkcodes. Quelle: wiki/lib/{exercising,hfh-data,release,membanner,codes,wiki}.js.
// (bis 22.12.2026 tools/hub-wissen.cjs im Bot-Ordner, dort von Hand gestartet)
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");


module.exports = (dir) => {
const rd = (f) => fs.readFileSync(path.join(dir, f), "utf8");
const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
// aus wiki.js kommt nur die Liste HFH_JPCHG am Anfang, der Rest der Datei hört ohne die Seite von selbst auf
for (const f of ["wiki/lib/hfh-data.js", "wiki/lib/release.js", "wiki/lib/membanner.js", "wiki/lib/relorder.js", "wiki/lib/codes.js", "wiki/lib/wiki.js"]) vm.runInContext(rd(f), ctx);
const D = ctx.HFH_RAW, REL = ctx.HFH_REL, CODES = ctx.HFH_CODES, JPC = ctx.HFH_JPCHG, spiel = require("./spiel.cjs")(dir);
const html = rd("wiki/lib/exercising.js");

const title = (s) => String(s || "").toLowerCase().replace(/(^|[\s(\-])([a-zà-ÿ])/g, (m, a, b) => a + b.toUpperCase());
const fill = (desc, params) => String(desc || "").replace(/\\n/g, " ").replace(/\{(\d+)\}/g, (m, i) => (params && params[+i] != null ? params[+i] : m));
const day = (s) => String(s || "").slice(0, 10);
const byId = {}; D.characters.forEach((c) => { byId[c.id] = c; });
const cname = (id) => (byId[id] ? title(byId[id].name) : String(id));
// Genaue Karte mit Seltenheit: Bonds und Kollektionen hängen an einer bestimmten Karte, nicht am Charakter
const card = (id) => (byId[id] ? `${title(byId[id].name)} [${byId[id].rarity} card]` : String(id));
const relC = {}; (REL.chars || []).forEach((c) => { relC[c.id] = c; });

// Banner beider Regionen: [von, bis, Art, Titel (en), [Spieler-IDs]]
// Banner, die nur einen japanischen (oder gar keinen) Namen haben: englische Übersetzung davor, sonst fragt niemand danach und der Bot kann ihn nicht nennen
const JA = { "ミラクルエース": "Miracle Ace", "優勝候補校のトップスパイカー": "Top Spiker of a Title Contender", "体育館掃除": "Gym Cleanup", "ビギナーガチャ": "Beginner Recruit", "はためく！学校旗": "School Flag",
  "テクニックで空中戦を制す": "Rule the Air with Technique", "トリックオアトリート！ハロウィン": "Trick or Treat! Halloween", "食欲全開！冬休み": "Winter Break", "集まれ！冬のスポーツ": "Winter Sports" };
const banName = (b) => { const n = b.name || {}; return n.en || (n.ja ? (JA[n.ja] ? `${JA[n.ja]} (${n.ja})` : n.ja) : `${b.kind} banner`); };
const ban = (reg) => (REL[reg] || []).map((b) => ({ s: b.s, e: b.e, kind: b.kind, name: banName(b), c: b.c || [] }))
  .sort((x, y) => (x.s < y.s ? -1 : 1));
const banners = { gl: ban("gl"), jp: ban("jp") };
// geschätztes Global-Datum der JP-Spieler: Median-Abstand der letzten 6 Spieler mit beiden Daten (wie der Release-Plan im Wiki)
const dd = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5);
const lags = REL.chars.filter((c) => c.gl && c.jp).sort((x, y) => (x.jp < y.jp ? -1 : 1)).slice(-6).map((c) => dd(c.jp, c.gl)).sort((x, y) => x - y);
const LAG = lags.length ? lags[Math.floor(lags.length / 2)] : 180;
const addDays = (d, n) => { const x = new Date(d); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
// Takeru Nakashima (UR) hat im Release-Plan kein Datum: in Japan schon auf Bannern, in Global noch nie. Dann zählt sein erstes Banner; solange es in Global keines gibt, sein erstes normales
// UR-Banner in Japan plus Abstand, wie im Banner-Zeitplan der Seite (wiki/lib/bantimeline.js)
const ban1 = (reg, id, kind) => banners[reg].filter((b) => b.c.includes(id) && (!kind || b.kind === kind)).map((b) => b.s.slice(0, 10)).sort()[0] || null;
const release = REL.chars.map((c) => {
  const gl = c.gl || ban1("gl", c.id), jp = c.jp || ban1("jp", c.id), from = c.jp || ban1("jp", c.id, "UR") || jp;
  return { id: c.id, name: title(c.n.en) || cname(c.id), r: c.r, gl, jp, glEst: !gl && from ? addDays(from, LAG) : null };
});
const relOf = new Map(release.map((r) => [r.id, r]));

// Memorys und Bonds von Karten, die erst nach dem Stand der Daten oder noch gar nicht in Global sind. Die Nummer einer SP-Memory endet mit der Nummer ihrer Karte.
// Immer mit Datum: Der Bau kennt den heutigen Tag nicht, Bot und Web-Chat schon. "Noch nicht in Global" wäre ab dem Tag des Banners falsch.
const notGl = (ids) => {
  const l = ids.map((id) => release.find((c) => c.id === id)).filter((c) => c && c.jp && !(c.gl && c.gl <= REL.made)).sort((x, y) => ((x.gl || x.glEst) < (y.gl || y.glEst) ? 1 : -1))[0];
  return !l ? "" : l.gl ? ` In Global from ${l.gl} on (with ${l.name}), before that day only in Japan.` : ` Only in Japan so far: it belongs to ${l.name}, Global ≈ ${l.glEst} (estimate).`;
};

// Änderungen nur für Japan, Zeilen [Slot, deutsch, englisch]
const jpChange = (rows) => (rows && rows.length ? `\nJapan since ${[...new Set(rows.map((r) => r[3] || JPC.date))].sort().join(" and ")} (Global does not have this yet unless noted): ${rows.map((r) => (r[0] ? r[0] + ": " : "") + r[2]).join(" ")}` : "");

const chunks = [];
const add = (kind, t, text, keys = "") => chunks.push({ kind, title: t, keys: (t + " " + keys).toLowerCase(), text: text.replace(/[ \t]+\n/g, "\n").trim() });

const bondsOf = (id) => D.bonds.filter((b) => (b.chars || []).includes(id));
// Kollektionen: collections gelten auf beiden Servern, collectionsJp bisher nur in Japan (wiki/lib/hfh-data.js)
const COLLS = [...D.collections, ...(D.collectionsJp || []).map((b) => ({ ...b, jp: true }))], collJp = (b) => (b.jp ? " (only in Japan so far)" : "");
const collOf = (id) => COLLS.filter((b) => b.chars && Object.prototype.hasOwnProperty.call(b.chars, id));
for (const c of D.characters) {
  const n = title(c.name), r = relC[c.id], L = [];
  L.push(`${n} – ${c.rarity} ${c.pos}, school ${c.school}, specialty ${(c.specialty || []).join(", ")}`);
  const rl = relOf.get(c.id); if (rl) L.push(`Release: Japan ${rl.jp ? (r.jp ? `${rl.jp}${rl.jp > REL.made ? " (before that day on no server at all)" : ""}` : `${rl.jp} or earlier (first banner)`) : "unknown"}, Global ${rl.gl || (rl.glEst ? `not yet${r.jp ? "" : ", never on a banner there"} (estimated ≈ ${rl.glEst})` : "unknown")}`);
  const span = (b) => `${b.name} (${b.e ? `${day(b.s)} – ${day(b.e)}` : `since ${day(b.s)}, no end date`})`;
  const gb = banners.gl.filter((b) => b.c.includes(c.id)).map(span), jb = banners.jp.filter((b) => b.c.includes(c.id)).map(span);
  if (gb.length) L.push(`Global banners: ${gb.join("; ")}`);
  if (jb.length) L.push(`JP banners: ${jb.join("; ")}`);
  if (c.lv80) L.push(`Stats at Lv 80: ${Object.entries(c.lv80).map(([k, v]) => k + " " + v).join(", ")}`);
  for (const [k, s] of Object.entries(c.skills || {})) {
    if (!s) continue;
    const tag = /^S\d$/.test(k) ? `Skill ${k.slice(1)}` : k;
    L.push(`${tag}${s.name ? " " + s.name : ""}${s.tags ? " [" + s.tags.join(", ") + "]" : ""}${s.cd ? " (cooldown " + s.cd + ")" : ""}: ${fill(s.desc, s.params)}${spiel.player(c.id, k)}`);
  }
  const jp = jpChange((JPC.chars[c.id] || {}).rows); if (jp) L.push(jp.trim());
  const bo = bondsOf(c.id).map((b) => `${b.name} (with ${b.chars.filter((x) => x !== c.id).map(card).join(", ")})`);
  if (bo.length) L.push(`Deployment bonds (only on the court together): ${bo.join("; ")}`);
  const co = collOf(c.id).map((b) => ((b.name && (b.name.en || Object.values(b.name)[0])) || b.id) + collJp(b));
  L.push(co.length ? `Collection bonds (account-wide): ${co.join(", ")}` : "Collection bonds: none");
  const variant = (c.name.match(/\(([^)]+)\)/) || [])[1] || "";
  add("player", n, L.join("\n"), `${c.pos} ${c.rarity} ${c.school} ${variant} ${(r && r.n && r.n.ja) || ""}`);
}
// Memory-Banner (Supreme) in Global, aus den Spieltabellen: je Memory seine Termine, dazu eine Liste ab dem Stand der Daten
const MB = ctx.HFH_MEMB.gl, mbDays = (b) => `${day(b.s)} – ${day(b.e)}`, memOf = new Map(D.memories.map((m) => [m.id, m])), mname = (id) => (memOf.has(id) ? memOf.get(id).name : `Memory of ${cname(id % 10000)}`);
const mbOf = (id) => { const l = MB.filter((b) => b.m.includes(id)); return l.length ? ` Memory banner in Global: ${l.map((b) => mbDays(b) + (b.sel ? " (selection banner)" : "")).join("; ")}.` : ""; };
add("banner", "Memory banners (Supreme Memory) in Global: running and coming", `Memory banners in Global with an end date on or after ${ctx.HFH_MEMB.made} (date of the game data). Compare with today: a banner is running if today is between its two dates.\n` +
  MB.filter((b) => day(b.e) >= ctx.HFH_MEMB.made).sort((x, y) => (x.s < y.s ? -1 : 1)).map((b) => `- ${mbDays(b)}: ${b.sel ? `selection banner, one of ${b.m.length} memories of your choice: ` : ""}${b.m.map(mname).join(", ")}`).join("\n") +
  "\nThe Memory banner of a new SP player starts on the same day as the banner of the player and runs as long. Later ones are not in the game data yet. Odds, pity and cost of a Memory banner: entry \"Banner odds, pity, cost and milestone rewards\".",
  "memory memories banner banners supreme recruit next upcoming coming running current when schedule dates memory-banner nächstes kommendes läuft gerade wann welche termine");
chunks[chunks.length - 1].need = ["\\bmem(s|or(y|ies))?\\b|erinnerung"];   // "current banner", "banner schedule" ohne Memory fragt nach den Spielern
// Welche Banner in Japan laufen und kommen (24.12.2026). Vorher kam auf "next banner in japan" irgendeine Karte, die Termine stehen sonst nur auf der Banner-Seite
const JPNEW = banners.jp.filter((b) => !b.e || day(b.e) >= addDays(REL.made, -30));
add("banner-jp", "Banners in Japan: running, coming and the last ones", `Banners of the Japanese server with their dates (Japan time), from the game files. Compare with today: a banner is running if today is between its two dates.\n` +
  JPNEW.map((b) => `- ${day(b.s)} – ${b.e ? day(b.e) : "no end date"}: ${b.c.length > 3 ? `${b.name}, you choose one of ${b.c.length} players: ` : `${b.kind} `}${b.c.map(cname).join(", ")}`).join("\n") +
  "\nLater ones are not in the game data yet. Memory banners of Japan are not in this list. Odds, pity and cost in Japan: entry \"Banner odds, pity, cost and milestone rewards in Japan\". What comes to Global: entry \"Upcoming SP cards in Global\".",
  "banner banners japan jp japanese server sp ur select running current now next upcoming coming new card cards player when schedule dates last nächstes nächste kommendes kommt läuft gerade jetzt neue karte wann welche termine");
chunks[chunks.length - 1].need = ["\\b(jp|japan\\w*)\\b"];
for (const m of D.memories) add("memory", `${m.name} (memory)`, `Memory ${m.name} – ${m.rarity} ${m.pos || ""}: ${fill(m.desc, m.params)} (values per star level separated by /)${spiel.memory(m.id)}${jpChange(JPC.mems[m.id])}${notGl([m.id % 10000])}${mbOf(m.id)}`, "memory memories");
for (const c of D.coaches) add("coach", `${c.name} (coach)`, `Coach ${c.name}, ${c.school}: ${fill(c.desc, c.params)} (values per level separated by /)${ctx.HFH_COACH_JP[c.id] ? `\nOnly in Japan so far${c.jp ? ` (since ${c.jp})` : ""}, not on Global yet.` : ""}`, "coach coaches " + c.school);
// Bonds, die im Spiel anders heißen als in den Daten der Seite: Beide Namen müssen gefunden werden
const INGAME = { 1007: "KARASUNO Senior Year", 1024: "SEIJOH's Senior Year Pillars" }, ingame = (b) => (INGAME[b.id] ? ` (in the game: "${INGAME[b.id]}")` : "");
for (const b of D.bonds) add("bond", `${b.name} (bond: ${b.chars.map(cname).join(" + ")})`, `Deployment bond ${b.name}${ingame(b)} – exactly these cards: ${b.chars.map(card).join(" + ")}. Other versions of the same characters do NOT activate it. Works only while all of them are on the court (not from the bench). Effect: ${fill(b.desc, b.params)} (values per bond star 1–5 separated by /)${spiel.bond(b.id)}${jpChange(JPC.bonds[b.id])}${notGl(b.chars)}`, "bond bonds " + ingame(b) + " " + b.chars.map(cname).join(" "));
for (const b of COLLS) {
  const nm = (b.name && (b.name.en || Object.values(b.name)[0])) || String(b.id);
  add("collection", `${nm} (collection: ${Object.keys(b.chars || {}).map((id) => cname(+id)).join(" + ")})`, `Collection bond ${nm}${collJp(b)}: cards ${Object.entries(b.chars || {}).map(([id, st]) => card(+id) + (st ? " (" + st + ")" : "")).join(", ")}. Account-wide, the cards do not have to play together. Bonus per collection level (flat ${D.collLevels.flat.join("/")}, percent ${D.collLevels.pct.join("/")} %) on the listed stat.`, "collection collections collection bond bonds " + Object.keys(b.chars || {}).map((id) => cname(+id)).join(" "));
}
// Club Contest: Wochen-Reihenfolge der Gegner-Schulen (wie im Wiki-Tab Club Contest)
const CC_ORDER = ["Karasuno", "Aoba Johsai", "Nekoma", "Date Kogyo", "Shiratorizawa", "Fukurodani", "Johzenji", "Inarizaki"];
// Specialty je Schule = die, die die meisten der sechs Starter haben (Simulator 4.63.303, test.mjs vergleicht mit der Auswahl „Gegner“ in cc/index.html)
const CC_SPEC = { Karasuno: "Quick", "Aoba Johsai": "Power", Nekoma: "Receive", "Date Kogyo": "Block", Shiratorizawa: "Power", Fukurodani: "Power", Johzenji: "Power", Inarizaki: "Quick" };
const COUNTER = { Quick: "Receive", Power: "Block", Receive: "Power", Block: "Quick" };
// Nur diese Schulen haben einen Bonus; die Spieler der anderen (Kamomedai, Itachiyama …) stehen trotzdem in einem Eintrag, denn auch nach ihnen wird gefragt
const members = (s) => `Players of ${s}: ${D.characters.filter((c) => c.school === s).map((c) => title(c.name)).join(", ")}.`, BONUS = Object.entries(D.schools || {});
for (const [s, txt] of BONUS) add("school", `${s} (school)`, `School bonus of ${s}: ${txt}. ${members(s)}${CC_SPEC[s] ? ` When ${s} is the opponent school in the Club Contest (specialty ${CC_SPEC[s]}): bring a ${COUNTER[CC_SPEC[s]]} team, entry "Best CC team Global vs ${CC_SPEC[s]}".` : ""}`, "school schools school bonus schulbonus schule team bonus " + s);
for (const s of new Set(D.characters.map((c) => c.school))) if (s && !BONUS.some(([x]) => x === s)) add("school", `${s} (school)`, `${members(s)} ${s} gives no bonus for playing several of them together and is never the opponent school in the Club Contest.`, "school schools schule " + s);
add("school", "All school bonuses at a glance", `Each needs at least 4 players of the school on the team. The players: search "<school> (school)".\n${BONUS.map(([s, txt]) => `- ${s}: ${txt}`).join("\n")}\nAll other schools (Kamomedai, Itachiyama …) give no bonus.`, "all school bonuses school bonus schools bonus list which school what bonus alle schulbonus schulboni schulen welche schule vergleich compare best school");

// Vollständige Listen nach Wirkung (wer schwächt, heilt, stärkt, wirkt von der Bank …), nach Art der Skills und nach Position
chunks.push(...require("./listen.cjs")({ D, title, fill, card, note: spiel, release: relOf, made: REL.made, order: ctx.hfhRelOrder, notGl }));

// Allgemein: wie Bonds funktionieren (aus den Daten und den Texten der Hub-Seite)
{
  const ex = D.bonds.find((b) => /freak quick/i.test(b.name)) || D.bonds[0];
  add("mechanic", "How bonds work (deployment bonds, collection bonds, school bonus)",
    `There are three kinds of team bonuses in Haikyu!! Fly High:
` +
    `1. Deployment bonds (${D.bonds.length} in the game; some names exist several times for different card pairs, e.g. one per version, on the hub page simply "bonds"): a named effect between 2–3 specific CARDS. It is tied to exactly those cards, not to the character: e.g. ${ex.name} needs ${ex.chars.map(card).join(" + ")}; other versions of the same characters do not activate it. It works only while all its cards are on the court. Each bond has levels (stars) 1–5: the level is the star count of its lowest card minus 1, so raise the card with the fewest stars; copies and resonance do not count. The values per level are separated by / in the bond text. Types: combo skills (one card sets, the other spikes with X % of a stat, like a free extra attack) and passive buffs (stat %, Team Morale, Stamina). The wiki shows them under "Deployment bonds" on every player page and in the Bonds tab. In the CC and Peak simulators you set the stars per bond (buttons 1 to 5 under the court, in the player window and in the Team Coach); the Peak meta "?" lists the active bonds of each team.
` +
    `2. Collection bonds (${D.collections.length}${COLLS.length > D.collections.length ? `, plus ${COLLS.length - D.collections.length} only in Japan so far` : ""}): sets of cards with one stat each. Account-wide: the cards only have to be owned, they do not have to play. Collection level 0–5 gives flat ${D.collLevels.flat.join("/")} and percent ${D.collLevels.pct.join("/")} % on that stat. In the simulators there is one setting "level of the collection bonds".
` +
    `3. School bonus: 4 or more players of the same school on the court give a school effect (e.g. Karasuno: ${D.schools.Karasuno || "Power and Quick ATK +10 %"}).
` +
    `Team rating: the CC simulator (since 4.63.249, like the game) counts starters + libero + coach + cheers and also the deployment bonds (average skill factor of the members × bond strength of its star level); the bench does not count. For how the rating works in detail search "rating update".`,
    "bond bonds how do bonds work deployment collection school bonus stars level team bonus explain mechanic");
}

// Exercising-Fragen (DATA im Wiki)
try {
  const i = html.indexOf("const DATA = "), s = html.slice(i + 13); let d = 0, j = 0;
  for (; j < s.length; j++) { if (s[j] === "{") d++; else if (s[j] === "}") { d--; if (!d) break; } }
  const X = JSON.parse(s.slice(0, j + 1)), item = (id) => (X.items[id] && X.items[id].en) || id;
  for (const q of X.q) {
    const e = q.en || q.de; if (!e) continue;
    // Belohnung je Antwort: r = [Item A, Anzahl A, Item B, Anzahl B] (wie im Wiki: rew(q.r[i*2], q.r[i*2+1]))
    const rew = (i) => (q.r && q.r[i * 2] != null ? ` (reward: ${q.r[i * 2 + 1]}× ${item(q.r[i * 2])})` : "");
    add("exercising", `Exercising: ${e[0].slice(0, 60)}`, `Exercising question: ${e[0]}\nA: ${e[1]}${rew(0)} → ${e[3] || ""}\nB: ${e[2]}${rew(1)} → ${e[4] || ""}\nNeither answer is wrong; pick the one whose reward you want.`, "exercising question answer reward belohnung");
  }
  for (const m of X.maps) add("exercising", `Exercising route ${m.en}`, `Exercising route ${m.en}: from level ${m.lvl}, ${m.ap} AP, finish reward ${m.fin.map(([id, n]) => n + "× " + item(id)).join(", ")}`, "exercising route map");
} catch (e) { console.warn("Exercising-Daten nicht gefunden:", e.message); }

add("cc", "Club Contest opponent school of the week", `Club Contest (CC): the opponent school changes every Monday in this order: ${CC_ORDER.join(" → ")} (then again from the start). Confirmed: week from Mon 2026-11-02 Aoba Johsai, from Mon 2026-11-09 Nekoma. The current week is in the banner overview of the prompt.
Specialty of each school (the one most of its six starters have) and the team that counters it:
${Object.entries(COUNTER).map(([sp, own]) => `- ${sp}: ${CC_ORDER.filter((x) => CC_SPEC[x] === sp).join(", ")}. Bring your ${own} team (entry "Best CC team Global vs ${sp}").`).join("\n")}
In the game you see it before the match under "Opponent Specialty". If it shows something else on your stage, go by the game.`, "cc club contest boss school schools week opponent specialty weakness counter which team to bring gegner schule schulen woche reihenfolge dran");

const codes = CODES ? { date: CODES.date, active: CODES.new, old: CODES.old, expired: CODES.exp } : null;
if (codes) add("codes", "Gift codes (Global)", `Where to enter a code in the game: open the settings (cog, top left), tap the yellow "Gift Code" button at the bottom, paste the code, confirm. The reward comes by mail. No account level needed, only the tutorial. Every code works once per account and expires after a while. Errors: "Gift Code already used", "has expired", "does not exist" (typo, capital letters count), "Same type of Gift Code already used" (you had one of the same kind). Japan has its own codes and calls the button 交換コード; 引き継ぎコード is only for moving to a new phone. Gift codes Global (as of ${codes.date}), [code, reward kind, amount, date]. Newest: ${codes.active.map((x) => `${x[0]} (${x[2]} ${x[1]}, ${x[3]})`).join("; ")}. Older (may still work): ${codes.old.map((x) => x[0]).join(", ")}. Expired: ${codes.expired.map((x) => x[0]).join(", ")}. Reward kinds: mem = Memory Recruit Tickets, sp = SP tickets, dia = diamonds, ur/ssr = recruit tickets, rad = radiance.`, "code codes gift redeem geschenkcode geschenkcodes gutscheincode einlösen");

return { hubVersion: D.version, relMade: REL.made, coachJp: ctx.HFH_COACH_JP, lag: LAG, ccOrder: CC_ORDER, ccSpec: CC_SPEC, ccCounter: COUNTER, banners, release, chunks, mem: { made: ctx.HFH_MEMB.made, gl: MB, name: mname } };
};
