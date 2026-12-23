// Wiki-Teil des Bot- und Web-Chat-Wissens: ein Eintrag je Spieler, Memory, Coach, Bond, Kollektion, Schule und Exercising-Frage,
// dazu Banner-/Release-Plan (Global + JP) und Geschenkcodes. Quelle: wiki/lib/{exercising,hfh-data,release,codes,wiki}.js.
// (bis 22.12.2026 tools/hub-wissen.cjs im Bot-Ordner, dort von Hand gestartet)
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");


module.exports = (dir) => {
const rd = (f) => fs.readFileSync(path.join(dir, f), "utf8");
const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
// aus wiki.js kommt nur die Liste HFH_JPCHG am Anfang, der Rest der Datei hört ohne die Seite von selbst auf
for (const f of ["wiki/lib/hfh-data.js", "wiki/lib/release.js", "wiki/lib/codes.js", "wiki/lib/wiki.js"]) vm.runInContext(rd(f), ctx);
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
const ban = (reg) => (REL[reg] || []).map((b) => ({ s: b.s, e: b.e, kind: b.kind, name: (b.name && (b.name.en || b.name.ja)) || "", c: b.c || [] }))
  .sort((x, y) => (x.s < y.s ? -1 : 1));
const banners = { gl: ban("gl"), jp: ban("jp") };
// geschätztes Global-Datum der JP-Spieler: Median-Abstand der letzten 6 Spieler mit beiden Daten (wie der Release-Plan im Wiki)
const dd = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5);
const lags = REL.chars.filter((c) => c.gl && c.jp).sort((x, y) => (x.jp < y.jp ? -1 : 1)).slice(-6).map((c) => dd(c.jp, c.gl)).sort((x, y) => x - y);
const LAG = lags.length ? lags[Math.floor(lags.length / 2)] : 180;
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
const release = REL.chars.map((c) => ({ id: c.id, name: title(c.n.en) || cname(c.id), r: c.r, gl: c.gl || null, jp: c.jp || null, glEst: !c.gl && c.jp ? addDays(c.jp, LAG) : null }));

// Änderungen nur für Japan, Zeilen [Slot, deutsch, englisch]
const jpChange = (rows) => (rows && rows.length ? `\nJapan since ${JPC.date} (Global does not have this yet unless noted): ${rows.map((r) => (r[0] ? r[0] + ": " : "") + r[2]).join(" ")}` : "");

const chunks = [];
const add = (kind, t, text, keys = "") => chunks.push({ kind, title: t, keys: (t + " " + keys).toLowerCase(), text: text.replace(/[ \t]+\n/g, "\n").trim() });

const bondsOf = (id) => D.bonds.filter((b) => (b.chars || []).includes(id));
// Kollektionen: collections gelten auf beiden Servern, collectionsJp bisher nur in Japan (wiki/lib/hfh-data.js)
const COLLS = [...D.collections, ...(D.collectionsJp || []).map((b) => ({ ...b, jp: true }))], collJp = (b) => (b.jp ? " (only in Japan so far)" : "");
const collOf = (id) => COLLS.filter((b) => b.chars && Object.prototype.hasOwnProperty.call(b.chars, id));
for (const c of D.characters) {
  const n = title(c.name), r = relC[c.id], L = [];
  L.push(`${n} – ${c.rarity} ${c.pos}, school ${c.school}, specialty ${(c.specialty || []).join(", ")}`);
  if (r) L.push(`Release: Japan ${r.jp || "unknown"}, Global ${r.gl || (r.jp ? "not yet (estimated ≈ " + addDays(r.jp, LAG) + ")" : "unknown")}`);
  const gb = banners.gl.filter((b) => b.c.includes(c.id)).map((b) => `${b.name} (${day(b.s)} – ${day(b.e)})`);
  const jb = banners.jp.filter((b) => b.c.includes(c.id)).map((b) => `${b.name} (${day(b.s)} – ${day(b.e)})`);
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
for (const m of D.memories) add("memory", `${m.name} (memory)`, `Memory ${m.name} – ${m.rarity} ${m.pos || ""}: ${fill(m.desc, m.params)} (values per star level separated by /)${spiel.memory(m.id)}${jpChange(JPC.mems[m.id])}`, "memory memories");
for (const c of D.coaches) add("coach", `${c.name} (coach)`, `Coach ${c.name}, ${c.school}: ${fill(c.desc, c.params)} (values per level separated by /)`, "coach coaches " + c.school);
for (const b of D.bonds) add("bond", `${b.name} (bond: ${b.chars.map(cname).join(" + ")})`, `Deployment bond ${b.name} – exactly these cards: ${b.chars.map(card).join(" + ")}. Other versions of the same characters do NOT activate it. Works only while all of them are on the court (not from the bench). Effect: ${fill(b.desc, b.params)} (values per bond star 1–5 separated by /)${spiel.bond(b.id)}${jpChange(JPC.bonds[b.id])}`, "bond bonds " + b.chars.map(cname).join(" "));
for (const b of COLLS) {
  const nm = (b.name && (b.name.en || Object.values(b.name)[0])) || String(b.id);
  add("collection", `${nm} (collection: ${Object.keys(b.chars || {}).map((id) => cname(+id)).join(" + ")})`, `Collection bond ${nm}${collJp(b)}: cards ${Object.entries(b.chars || {}).map(([id, st]) => card(+id) + (st ? " (" + st + ")" : "")).join(", ")}. Account-wide, the cards do not have to play together. Bonus per collection level (flat ${D.collLevels.flat.join("/")}, percent ${D.collLevels.pct.join("/")} %) on the listed stat.`, "collection collections collection bond bonds " + Object.keys(b.chars || {}).map((id) => cname(+id)).join(" "));
}
for (const [s, txt] of Object.entries(D.schools || {})) add("school", `${s} (school)`, `School bonus of ${s}: ${txt}. Players of ${s}: ${D.characters.filter((c) => c.school === s).map((c) => title(c.name)).join(", ")}`, "school schools school bonus schulbonus schule team bonus " + s);

// Übersicht „wer entfernt Debuffs“ (22.12.2026, „Wrong?“-Meldung: der Bot fand mit der Suche nur einen Teil und nannte das die Liste).
// Aus den Skilltexten: je Karte die Sätze, in denen Debuffs entfernt werden.
{
  const CLEAR = /(remov\w*|clear\w*|dispel\w*)[^.;]{0,90}debuff|debuff[^.;]{0,60}(are|is) (removed|cleared)/i;
  const lines = [];
  const scan = (who, label, txt) => {
    let head = label;
    for (const part of String(txt).split(/(?=\bR[24]: )/)) {
      const r = /^(R[24]): /.exec(part); if (r) head = r[1];
      const hit = part.replace(/^R[24]: /, "").split(/(?<=\.)\s+/).filter((x) => CLEAR.test(x));
      if (hit.length) lines.push(`- ${who}, ${head}: ${hit.join(" ").replace(/^\[L[Vv][^\]]*\]: /, "").slice(0, 300)}`);
    }
  };
  for (const c of D.characters) for (const [k, sk] of Object.entries(c.skills || {})) if (sk) scan(`${title(c.name)} (${c.rarity})`, /^S\d$/.test(k) ? `Skill ${k.slice(1)}` : k, fill(sk.desc, sk.params));
  for (const b of D.bonds) scan(`Bond ${b.name} (${b.chars.map(card).join(" + ")})`, "bond", fill(b.desc, b.params));
  add("mechanic", "Debuff cleansers: every card and bond that removes debuffs",
    `Complete list from the skill texts of all cards (Japan-only cards included, see each card for release). Read each line: some remove debuffs from teammates, some only from the card itself. When someone asks for all cleansers, name every card here.\n${lines.join("\n")}`,
    "debuff debuffs cleanse cleanser cleansers remove removes removal clear clears all list who");
  chunks[chunks.length - 1].max = 7000;
}

// Allgemein: wie Bonds funktionieren (aus den Daten und den Texten der Hub-Seite)
{
  const ex = D.bonds.find((b) => /freak quick/i.test(b.name)) || D.bonds[0];
  add("mechanic", "How bonds work (deployment bonds, collection bonds, school bonus)",
    `There are three kinds of team bonuses in Haikyu!! Fly High:
` +
    `1. Deployment bonds (${D.bonds.length} in the game; some names exist several times for different card pairs, e.g. one per version, on the hub page simply "bonds"): a named effect between 2–3 specific CARDS. It is tied to exactly those cards, not to the character: e.g. ${ex.name} needs ${ex.chars.map(card).join(" + ")}; other versions of the same characters do not activate it. It works only while all its cards are on the court. Each bond has stars 1–5; the values per star are separated by / in the bond text. Types: combo skills (one card sets, the other spikes with X % of a stat, like a free extra attack) and passive buffs (stat %, Team Morale, Stamina). The wiki shows them under "Deployment bonds" on every player page and in the Bonds tab. In the CC and Peak simulators you set the stars per bond (buttons 1 to 5 under the court, in the player window and in the Team Coach); the Peak meta "?" lists the active bonds of each team.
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

// Club Contest: Wochen-Reihenfolge der Gegner-Schulen (wie im Wiki-Tab Club Contest)
const CC_ORDER = ["Karasuno", "Aoba Johsai", "Nekoma", "Date Kogyo", "Shiratorizawa", "Fukurodani", "Johzenji", "Inarizaki"];
// Specialty je Schule = die, die die meisten der sechs Starter haben (Simulator 4.63.303, test.mjs vergleicht mit der Auswahl „Gegner“ in cc/index.html)
const CC_SPEC = { Karasuno: "Quick", "Aoba Johsai": "Power", Nekoma: "Receive", "Date Kogyo": "Block", Shiratorizawa: "Power", Fukurodani: "Power", Johzenji: "Power", Inarizaki: "Quick" };
const COUNTER = { Quick: "Receive", Power: "Block", Receive: "Power", Block: "Quick" };
add("cc", "Club Contest opponent school of the week", `Club Contest (CC): the opponent school changes every Monday in this order: ${CC_ORDER.join(" → ")} (then again from the start). Confirmed: week from Mon 2026-11-02 Aoba Johsai, from Mon 2026-11-09 Nekoma. The current week is in the banner overview of the prompt.
Specialty of each school (the one most of its six starters have) and the team that counters it:
${Object.entries(COUNTER).map(([sp, own]) => `- ${sp}: ${CC_ORDER.filter((x) => CC_SPEC[x] === sp).join(", ")}. Bring your ${own} team (entry "Best CC team Global vs ${sp}").`).join("\n")}
In the game you see it before the match under "Opponent Specialty". If it shows something else on your stage, go by the game.`, "cc club contest boss school schools week opponent specialty weakness counter which team to bring");

const codes = CODES ? { date: CODES.date, active: CODES.new, old: CODES.old, expired: CODES.exp } : null;
if (codes) add("codes", "Gift codes (Global)", `Gift codes Global (as of ${codes.date}), [code, reward kind, amount, date]. Newest: ${codes.active.map((x) => `${x[0]} (${x[2]} ${x[1]}, ${x[3]})`).join("; ")}. Older (may still work): ${codes.old.map((x) => x[0]).join(", ")}. Expired: ${codes.expired.map((x) => x[0]).join(", ")}. Reward kinds: mem = Memory Recruit Tickets, sp = SP tickets, dia = diamonds, ur/ssr = recruit tickets, rad = radiance.`, "code codes gift redeem");

return { hubVersion: D.version, relMade: REL.made, lag: LAG, ccOrder: CC_ORDER, ccSpec: CC_SPEC, ccCounter: COUNTER, banners, release, chunks };
};
