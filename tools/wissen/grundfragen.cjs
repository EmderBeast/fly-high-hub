// Fragen von Einsteigern, zu denen bis 24.12.2026 nichts im Wissen stand: „How does Resonance Swap work?“, „How many characters are in the game?“.
// raw = HFH_RAW, release = Release-Plan (UR und SP mit Global-Datum), made = sein Stand, nm = id -> Name mit Variante, schools = Namen der Schulen
"use strict";
const fs = require("fs"), path = require("path");

module.exports = ({ hub, raw, release, made, nm }) => {
  const S = JSON.parse(fs.readFileSync(path.join(hub, "tools", "me", "resswap.json"), "utf8")), day = (x) => x.slice(0, 10), RAR = ["SP", "UR", "SSR"];
  if (!S.last || !S.last.jp || RAR.some((r) => !(S[r] || []).length)) throw new Error("tools/me/resswap.json: Termin in Japan oder Karten fehlen");
  const when = S.last.gl ? `- Global: last time ${day(S.last.gl[0])} to ${day(S.last.gl[1])}.` : "- Global: never so far. Its game files only hold a placeholder instead of a date, so nobody can say when it comes. Do not promise a date.";
  const swap = {
    kind: "overview", title: "Resonance Swap event: move Resonance and Skill Levels to another card",
    keys: "resonance swap event exchange transfer move switch resonance skill level levels dupes copies to another other card player volleyball volleyballs item sp ur ssr resonanztausch resonanz-tausch tauschen übertragen resonanzvolleyball",
    text: ["In this event two of your cards of the same rarity (SP, UR or SSR) trade their Resonance Level and their Skill Levels with each other: the card with few levels gets the many, the other one gets the few. Nothing else moves; the rule text names only these two. (From the rule text and the tables in the game files, not tried in the game.)",
      "What you need:",
      "- You own both cards, they have the same rarity but not the same Resonance Level, and both are on the list of the event (below).",
      "- Both are trained far enough. The rule says: \"A player's training module must be developed enough to unlock a new skill before they can participate in Resonance Swap.\"",
      "- One item for each swap: SP, UR or SSR Resonance Volleyball, matching the rarity. Unused ones are removed when the event ends.",
      "When:", `- Japan: last time ${day(S.last.jp[0])} to ${day(S.last.jp[1])}, with the 2.5-year anniversary. There was one SSR volleyball on the first day of the anniversary check-in, and one SP and one UR volleyball in the event shop for 6,000 anniversary medals each. The files name no other source, so that is one swap per rarity.`, when,
      "What is worth it: a card with many skill levels that plays in none of your teams, onto a starter with few. Do not plan duplicates for it, the date is open. For your own cards, Club Contest and Peak separately: https://fly-high-hub.pages.dev/#me/save (needs your account from the HFH Client or the app).",
      "Cards on the list (Japan 2026, the Global files hold the same one):", ...RAR.map((r) => `- ${r} (${S[r].length}): ${S[r].map(nm).join(", ")}`)].join("\n"),
  };

  // Global = alle mit bekanntem Global-Datum. Die Datei soll sich nicht täglich ändern: Der Eintrag nennt den Stand des Release-Plans und danach jede Karte mit ihrem Datum
  const rel = new Map(release.map((c) => [c.id, c])), out = (c) => { const r = rel.get(c.id); return !r || !!r.gl; }, all = raw.characters, gl = all.filter(out), late = gl.filter((c) => (rel.get(c.id) || {}).gl > made).sort((x, y) => (rel.get(x.id).gl < rel.get(y.id).gl ? -1 : 1));
  const steps = [...tally(late, (c) => rel.get(c.id).gl)].reduce((a, [d, k]) => { a.n += k; a.t.push(`${a.n} from ${d} (${late.filter((c) => rel.get(c.id).gl === d).map((c) => nm(c.id)).join(" and ")})`); return a; }, { n: gl.length - late.length, t: [] }).t;
  const person = (c) => nm(c.id).replace(/\s*\(.*\)$/, "");
  function tally(list, key) { const n = new Map(); for (const c of list) n.set(key(c), (n.get(key(c)) || 0) + 1); return n; }
  const two = (key, order, label) => { const a = tally(all, key), g = tally(gl, key); return (order || [...a.keys()].sort((x, y) => a.get(y) - a.get(x))).map((k) => `${label ? label[k] : k} ${g.get(k) || 0}${g.get(k) === a.get(k) ? "" : ` (Japan ${a.get(k)})`}`).join(", "); };
  const POS = { WS: "wing spikers (WS)", MB: "middle blockers (MB)", S: "setters (S)", OP: "opposite hitters (OP)", Li: "liberos (Li)" }, R5 = ["SP", "UR", "SSR", "SR", "R", "N"], mem = tally(raw.memories, (m) => m.rarity), JPC = raw.coaches.filter((c) => c.jp).map((c) => c.name);
  const top = [...tally(all, person)].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 6), missing = all.filter((c) => !out(c));
  const count = {
    kind: "overview", title: "How many cards are in the game: players, memories, bonds and coaches",
    keys: "how many cards characters players are there in the game total number count sp ur ssr sr r n rarity rarities position school global japan memories bonds coaches versions wie viele karten spieler charaktere gibt es anzahl insgesamt memorys bindungen trainer",
    text: [`Player cards in Global: ${gl.length - late.length} on ${made}${steps.length ? `, ${steps.join(", ")}; compare with today's date` : ""}. In Japan: ${all.length}. The ${missing.length} cards without a Global date yet are all SP or UR (search "upcoming SP cards in Global"). The cards show ${new Set(all.map(person)).size} different people, because many have several versions, e.g. ${top.map(([n, k]) => `${n} ${k}`).join(", ")}.`,
      `Global${steps.length ? " with all cards named above" : ""}, by rarity: ${two((c) => c.rarity, R5)}.`, `By position: ${two((c) => c.pos, Object.keys(POS), POS)}.`, `By school: ${two((c) => c.school || "other")}.`,
      `Memories: ${raw.memories.length} (${R5.filter((r) => mem.get(r)).map((r) => `${r} ${mem.get(r)}`).join(", ")}); those of cards that are only in Japan so far are included.`,
      `Deployment bonds: ${raw.bonds.length}. Collection bonds: ${raw.collections.length + (raw.collectionsJp || []).length}. Coaches: ${raw.coaches.length}${JPC.length ? ` (${JPC.join(", ")} only in Japan so far)` : ""}. Schools with a school bonus: ${Object.keys(raw.schools).length}.`,
      "All cards with pictures: https://fly-high-hub.pages.dev/#wiki/players. The names behind a number: ask for the list, for example \"all setters\" or \"all SP cards\"."].join("\n"),
  };
  if (missing.some((c) => !/^(SP|UR)$/.test(c.rarity))) throw new Error("Karten zählen: Es fehlen nicht nur SP und UR in Global, Satz anpassen");
  return [swap, count, first({ hub, nm })];
};

// „What should I upgrade first?“: gemessen mit tools/reso/verbessern.cjs (dort steht, was genau). Nach einem neuen Bestteam oder Simulator-Stand neu messen
function first({ hub, nm }) {
  const M = JSON.parse(fs.readFileSync(path.join(hub, "tools", "wissen", "fest", "verbessern.json"), "utf8")), p = (x) => `${Math.round(x)} %`, pick = (list, f) => { const t = list.find(f); if (!t) throw new Error("tools/wissen/fest/verbessern.json: es fehlen Teams, neu messen mit tools/reso/verbessern.cjs"); return t; };
  const G = pick(M.cc, (t) => t.reg === "gl" && t.main === 5701), U = pick(M.cc, (t) => t.reg === "gl" && t.main === 2605), J = pick(M.cc, (t) => t.reg === "jp"), PK = [["gl", "a"], ["gl", "d"], ["jp", "a"], ["jp", "d"]].map(([reg, side]) => pick(M.peak, (t) => t.reg === reg && t.side === side));
  // Die Reihenfolge im ersten Satz muss aus den Zahlen kommen, nicht aus dem Gedächtnis: fehlt den Karten etwas (oben) und bekommen frische Karten nur eines davon (unten)
  const up = (t, keys) => keys.every((k, i) => !i || t.v[k] > t.v[keys[i - 1]]);
  for (const t of M.cc) if (!up(t, ["skill1", "noPot", "noMem", "lv60"]) || !up(t, ["baseLv", "baseMem", "basePot", "baseSkill"]) || !up(t, ["lv20", "noMem"])) throw new Error(`verbessern.json: Im CC stimmt die Reihenfolge Skills, Potentials, Memorys, Level nicht mehr (${nm(t.main)}), Text anpassen`);
  for (const t of PK) if (!up(t, ["skill1", "noPot", "noMem", "lv60"]) || !up(t, ["lv20", "noMem"])) throw new Error(`verbessern.json: Im Peak (${t.reg}, ${t.side}) stimmt die Reihenfolge Skills, Potentials, Memorys, Level nicht mehr, Text anpassen`);
  const cc = (k) => `CC ${p(G.v[k])} Global, ${p(J.v[k])} JP`, peak = (k) => `Peak ${PK.map((t) => Math.round(t.v[k])).join(" / ")}`, top = (t) => t.solo.filter((x) => x[2] > 1).slice(0, 5).map(([id, x]) => `${nm(id)} −${p(x)}`).join(", ");
  return {
    kind: "overview", max: 3400, title: "What should I upgrade first: skills and resonance, potentials, memories or levels? (measured)",
    keys: "upgrade first order priority invest build level train resonate focus skills skill copies resonance potentials memories memory levels before stronger strongest improve better weak team zuerst reihenfolge verbessern aufwerten leveln hochziehen ausbauen investieren stärker besser wichtigste",
    text: [`Short answer, by effect and the same in both modes. Before all of it finish the Player Training of the cards you play, Skill 3 stays locked until its 7 steps are done. 1. Skill levels (copies or milk; they also bring the resonance), main attacker first and up to R4. 2. Potentials: right sets and main stats at +12, substats later. 3. The right memories, Tier 1 is almost enough. 4. Card levels 60 to 80, memory levels and Tiers. Cards far below level 60 come earlier: at level 20 only ${p(G.v.lv20)} of the CC score is left, without potentials it is ${p(G.v.noPot)}. What a step costs is not part of this order: level 60 to 80 alone takes 1,080,500 EXP for an SSR, UR or SP, 55 % of all EXP.`,
      `Measured in the simulator ${M.ver} (${M.date}) with the best teams of ${nm(G.main)} (Global) and ${nm(J.main)} (JP), everything maxed. Then ONE thing is taken away from every card. CC = score left, average of all four opponents. Peak = matches won in % without Quick Wins, Global attack / Global defense / JP attack / JP defense, fully built ${PK.map((t) => Math.round(t.v.full)).join(" / ")}.`,
      `- No copies, all skills on level 1: ${cc("skill1")}. ${peak("skill1")}.`,
      `- Resonance, random skills, everything else maxed. Every card only at R2: CC ${p(G.v.r2)} of the score left Global, ${p(J.v.r2)} JP. Only at R3: ${p(G.v.r3)}, ${p(J.v.r3)}. Only at R4: ${p(G.v.r4)}, ${p(J.v.r4)}. Only at R5: ${p(G.v.r5)}, ${p(J.v.r5)}. At R4 ${peak("r4")}. So the big step is R4, not R2 or R3.`,
      `- No potentials: ${cc("noPot")}. ${peak("noPot")}. Right sets and main stats without any substat: ${cc("mainPot")}. ${peak("mainPot")}.`,
      `- No memories: ${cc("noMem")}. ${peak("noMem")}. All memories at Tier 1: ${cc("mem1")}. All at level 40 instead of 80: ${cc("memLv40")}.`,
      `- Card level 60 instead of 80: ${cc("lv60")}. ${peak("lv60")}. Level 40: ${cc("lv40")}. ${peak("lv40")}. Level 20: ${cc("lv20")}. ${peak("lv20")}.`,
      `- The other way round, fresh cards (level 60, nothing else) keep ${p(G.v.base)} Global and ${p(J.v.base)} JP in CC. With only skills maxed ${p(G.v.baseSkill)} / ${p(J.v.baseSkill)}, only potentials ${p(G.v.basePot)} / ${p(J.v.basePot)}, only memories ${p(G.v.baseMem)} / ${p(J.v.baseMem)}, only level 80 ${p(G.v.baseLv)} / ${p(J.v.baseLv)}.`,
      `Which card first: only the main attacker built, all others fresh: ${cc("mainOnly")}. All others built, only he is fresh: ${cc("allButMain")}. In CC he is worth as much as the rest of the team together. In Peak he alone wins little (${PK.map((t) => Math.round(t.v.mainOnly)).join(" / ")}), there the whole lineup counts.`,
      `Loss in CC while one card is still fresh, Global: ${top(G)}. JP: ${top(J)}. With the UR ${nm(U.main)} as main attacker the order is the same (no copies ${p(U.v.skill1)}, no potentials ${p(U.v.noPot)}, no memories ${p(U.v.noMem)}, level 60 ${p(U.v.lv60)}).`,
      "Whether a card really needs more copies: https://fly-high-hub.pages.dev/#cc/resonance and https://fly-high-hub.pages.dev/#peak/resonance (or search \"<name> CC resonance steps\"). For your own cards the Team Coach measures it: https://fly-high-hub.pages.dev/#cc/ai-coach and https://fly-high-hub.pages.dev/#peak/ai-coach."].join("\n"),
  };
}
