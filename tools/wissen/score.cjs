// „Was ist ein guter Score?“, „Warum ist er jedes Mal anders?“, „Wie hart schlägt Korai?“ (24.12.2026, aus echten Fragen an den Bot). Bis dahin stand nur der Durchschnitt der Bestteams im
// Wissen: kein Wort dazu, was man mit weniger ausgebauten Karten erreicht, warum zwei Matches mit demselben Team so weit auseinander liegen, und keine Zahl zu einem einzelnen Angriff.
// Quellen: fest/zahlen.json (tools/reso/zahlen.cjs), fest/verbessern.json (tools/reso/verbessern.cjs) und die echten Matches der Wiki-Seite „Sim vs. echtes Spiel“. Die Messungen tragen den
// Schlüssel ihres Teams (teamkey.cjs): Steht inzwischen ein anderes auf der Seite, bleiben seine Zahlen draußen, bis jemand neu misst.
"use strict";
const fs = require("fs"), path = require("path");
const REG = { gl: "Global", jp: "Japan" }, VS = { receive: "Receive", power: "Power", quick: "Quick", block: "Block" }, ACT = { spike: "spikes", block: "blocks", receive: "receives", serve: "serves", set: "sets", save: "saves" };
const mean = (l) => l.reduce((a, b) => a + b, 0) / l.length, span = (l, f = Math.round) => [...new Set([Math.min(...l), Math.max(...l)].map(f))].join(" to "), one = (x) => (x >= 20 ? `${Math.round(x)}` : x.toFixed(1)), mio = (x) => (x >= 100 ? Math.round(x / 5) * 5 : Math.round(x));

// why = BEST_WHY der CC-Seite, keyOf(mode, reg, who) = Schlüssel des Bestteams, das heute auf der Seite steht. Z und V gibt nur der Test von Hand vor
module.exports = ({ hub, why, keyOf, nm, Z, V }) => {
  const load = (...f) => JSON.parse(fs.readFileSync(path.join(hub, ...f), "utf8")), S = load("wiki", "lib", "sim-vs-spiel.json"), out = [];
  Z = Z || load("tools", "wissen", "fest", "zahlen.json"); V = V || load("tools", "wissen", "fest", "verbessern.json");
  const site = (reg, who) => why[`b_${reg === "gl" ? "g" : "jp"}_${who[0]}`].score, all = (reg) => Object.keys(VS).map((v) => site(reg, v)), now = Z.rows.filter((r) => r.key === keyOf("cc", r.reg, r.who)), old = Z.rows.filter((r) => !now.includes(r));
  if (old.length) console.log(`zahlen.json: Auf der Seite steht inzwischen ein anderes Team (${old.map((r) => `${REG[r.reg]} vs ${VS[r.who]}`).join(", ")}). Die alten Zahlen dazu bleiben draußen, neu messen mit tools/reso/zahlen.cjs`);
  const of = (reg) => now.filter((r) => r.reg === reg), star = (r) => r.acts.find((a) => a[1] === "spike"), ver = `simulator ${Z.ver}, ${Z.n} matches per team`;

  // ---------- Was ist ein guter Score? ----------
  const gl = all("gl"), [worst, best] = [Math.min, Math.max].map((f) => [Math.round(f(...gl)), Object.values(VS)[gl.indexOf(f(...gl))]]), top = +(why.b_g_r.rows.reduce((a, b) => ((b.s || 0) > (a.s || 0) ? b : a)).id), L = (V.cc.find((r) => r.reg === "gl" && r.main === top) || {}).v, full = mean(gl), part = (k) => `${Math.round(L[k])} %, about ${mio(full * L[k] / 100)} million`;
  const real = S.zeilen.map((z) => z.echt), strong = S.zeilen.filter((z) => S.teams[z.team].klasse === "ueber 100 Mio.").map((z) => z.echt).sort((a, b) => a - b), q = (l, p) => l[Math.round(p * (l.length - 1))];
  // Wie viel der Score davon abhängt, wie oft der Hauptangreifer angreift: das Fünftel der Matches mit den wenigsten und das mit den meisten Angriffen
  const edge = (r, up) => { const l = Object.entries(r.spikes).map(([k, [n, s]]) => [+k, n, s]).sort((a, b) => (up ? b[0] - a[0] : a[0] - b[0])), t = []; for (const x of l) { t.push(x); if (t.reduce((s, y) => s + y[1], 0) >= 20) break; } return [t.at(-1)[0], Math.round(t.reduce((s, y) => s + y[1] * y[2], 0) / t.reduce((s, y) => s + y[1], 0))]; };
  const swing = (reg) => { const r = of(reg)[0]; if (!r) return ""; const [lo, a] = edge(r, false), [hi, b] = edge(r, true), n = Object.keys(r.spikes).map(Number); return `${REG[reg]} vs ${VS[r.who]}: ${nm(star(r)[0])} spikes ${Math.min(...n)} to ${Math.max(...n)} times per match. With ${lo} or fewer the score is ${100 - a} % below the average, with ${hi} or more ${b - 100} % above it.`; };
  out.push({ kind: "overview", title: "What is a good Club Contest score, and why is it different every match?",
    keys: "good score average score normal score usual typical score high score record score highest score best score top score max score how much score how many million points guter score normaler score durchschnitt höchster score rekord score top players best players top club best clubs club points week weekly beste spieler woche different every match varies vary fluctuate random luck spread schwankt unterschiedlich jedes mal anders glück zufall cc club contest",
    text: [
      `Short answer: it depends on how far your cards are built. Fully built, the four best Global teams average ${span(gl)} million in the simulator and the four best Japan teams ${span(all("jp"))} million, one team per opponent specialty. Real matches: the ${real.length} recorded ones of ${Object.keys(S.teams).length} teams (https://fly-high-hub.pages.dev/#wiki/sim-accuracy) reach from ${Math.round(Math.min(...real))} to ${Math.round(Math.max(...real))} million, half of those of the strong accounts lie between ${Math.round(q(strong, 0.25))} and ${Math.round(q(strong, 0.75))} million.`,
      // Echte Scores aus der Club-Liste eines der drei besten Global-Clubs (Mitschnitte Dezember 2026), nur Zahlen, das eigene Konto ist herausgelassen
      "Real top players (members of one of the three best Global clubs, December 2026, highest difficulty): best single match of a day 324 million on 7 December and 241 million on 14 December, 10th place of the club 110 and 145 million, the middle one of 70 players 63 million. A whole week (the best match of each day added up): best player 1,378 and 1,205 million, 10th place 801 and 629 million, average 354 and 281 million. The best club had 35.7 billion points in a week, the 10th club 7.6 billion. The game has no ranking of single players over all clubs, so the highest score of all is not known.",
      L && `What the best Global teams still score when ONE thing is missing and the rest is fully built (average of the four opponents, fully built = ${mio(full)} million): every card only at R4 ${part("r4")}. Only at R2 or R3 ${Math.round(L.r2)} to ${Math.round(L.r3)} %, about ${mio(full * L.r2 / 100)} million. No copies at all ${part("skill1")}. Card level 60 instead of 80 ${part("lv60")}. No memories ${part("noMem")}. No potentials ${part("noPot")}. Fresh cards, level 60 and nothing else: ${part("base")}. So a jump in the score comes from R4, first on the main attacker (search "What should I upgrade first").`,
      now.length && `Why the same team scores differently every match: chance (best teams, ${ver}). Eight of ten matches lie between ${Math.min(...now.map((r) => r.spread[1]))} and ${Math.max(...now.map((r) => r.spread[2]))} % of the team's average, the worst of ${Z.n} was ${Math.min(...now.map((r) => r.spread[0]))} %, the best ${Math.max(...now.map((r) => r.spread[3]))} %. What decides it most is how often the main attacker gets to spike and which boosts are active at that moment.`,
      ...["gl", "jp"].map((reg) => swing(reg) && `- ${swing(reg)}`),
      `So judge a team by the average of several matches, not by one, and compare only matches against the same opponent: every Monday another school is up, and the best Global team makes ${worst[0]} million against ${worst[1]} but ${best[0]} million against ${best[1]}.`,
      "Does the server matter? The score is counted the same way everywhere. Japan's best teams reach more because Japan has cards that come to Global later. A slow phone or emulator costs score, it plays fewer rallies in the 5 minutes.",
      "How the points are counted and what raises them: entry \"Club Contest: how it works\". How exact the simulator is: \"How accurate is the CC simulator\".",
    ].filter(Boolean).join("\n") });

  // ---------- Wie hart schlägt der Hauptangreifer? ----------
  if (!now.length) return out;
  const who = (reg) => { const l = of(reg).map(star); return l.length ? [...new Set(l.map((a) => a[0]))].map((id) => { const x = l.filter((a) => a[0] === id); return `${REG[reg]}, ${nm(id)}: ${span(x.map((a) => a[3]))} spikes per match, ${span(x.map((a) => a[4]))} million each on average. The hardest spike of a match is usually ${span(x.map((a) => a[5]))} million, the hardest of all ${Math.round(Math.max(...x.map((a) => a[6])))} million.`; }).join(" ") : ""; };
  const line = (r) => {
    const s = star(r), more = r.acts.filter((a) => a !== s), say = (a) => `${Math.round(a[3])} ${ACT[a[1]] || a[1]} of ${one(a[4])} million (${Math.round(a[2])} % of the score)`, his = more.filter((a) => a[0] === s[0]), rest = more.filter((a) => a[0] !== s[0]);
    return `- ${REG[r.reg]} vs ${VS[r.who]} (${Math.round(site(r.reg, r.who))} million per match): ${nm(s[0])} makes ${say(s)}, the hardest of a match usually ${Math.round(s[5])}, the hardest of all ${Math.round(s[6])} million${his.length ? `, plus ${his.map(say).join(" and ")}` : ""}.${rest.length ? ` The others: ${rest.map((a) => `${nm(a[0])} ${say(a)}`).join("; ")}.` : ""}`;
  };
  const names = [...new Set(now.map((r) => nm(star(r)[0])))];
  out.push({ kind: "overview", title: "How hard does the main attacker hit in Club Contest? Points per spike, hardest spike, spikes per match (measured)",
    keys: `how hard hits hit damage per spike per hit per attack hardest spike strongest spike highest hit highest damage max damage biggest hit single hit one hit one spike dmg points per spike spikes per match wie hart schlägt schaden pro angriff pro schlag stärkster angriff höchster schlag härtester angriff ${names.join(" ")}`.toLowerCase(),
    need: ["\\b(hard|hardest|damage|dmg|hits?|hitting|per (spike|attack|hit)|(strongest|highest|biggest|max\\w*|single|one) (spike|attack|hit)|spikes per|schaden|schlag\\w*|schlagt|hart\\w*|(pro|je) (angriff|schlag|spike)|(starkster|hochster|hartester) (angriff|schlag|spike))\\b"],
    text: [
      `Short answer, best teams of the site, everything fully built (${ver}): ${["gl", "jp"].map(who).filter(Boolean).join(" ")}`,
      ...now.map(line),
      `${Math.min(...now.map((r) => star(r)[7])) >= 98 ? "Practically all these spikes are critical" : "Most of these spikes are critical"}, that is what the teams are built for. The value of a spike goes into the score one to one.`,
      "Less built cards hit much lower: search \"What is a good Club Contest score\". Why a spike gets this high: https://fly-high-hub.pages.dev/#wiki/formula",
    ].join("\n") });
  return out;
};
