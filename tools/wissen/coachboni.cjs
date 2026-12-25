// „Welcher Coach-Bonus ist der beste?“, „Welche Boni soll ich behalten?“, „Lohnt sich Coach-Level 15?“, „Bringen die Bond-Sterne etwas?“ (24.12.2026, aus echten Fragen an den Bot).
// Im Wissen stand nur, welche fünf Boni ein Bestteam trägt, aber nicht, welcher davon wie viel bringt. Alle Zahlen kommen aus fest/boni.json (tools/reso/boni.cjs), die Texte der Boni aus
// dem Motor der Seite. Jede Zeile trägt den Schlüssel ihres Teams (teamkey.cjs): Steht inzwischen ein anderes auf der Seite, bleiben seine Zahlen draußen, bis jemand neu misst.
"use strict";
const fs = require("fs"), path = require("path");
const REG = { gl: "Global", jp: "Japan" }, VS = { receive: "Receive", power: "Power", quick: "Quick", block: "Block" }, SOME = 1, LITTLE = 0.4; // ab so viel % Score einzeln genannt, darunter kurz, darunter gar nicht
const mean = (l) => l.reduce((a, b) => a + b, 0) / l.length, one = (x) => `${Math.abs(Math.round(x * 10) / 10)}`, signed = (x) => `${x < 0 ? "−" : "+"}${one(x)}`;
const span = (l) => [...new Set([Math.min(...l.map(Math.abs)), Math.max(...l.map(Math.abs))].map(one))].join(" to ");
// Mittel über mehrere Teams mit seiner Genauigkeit
const pool = (l) => [mean(l.map((x) => x[0])), Math.sqrt(l.reduce((s, x) => s + x[1] ** 2, 0)) / l.length];
// fest/boni.json zählt jeden Unterschied in % des fertigen Teams. Gesagt wird er gegen dasselbe Team ohne Bonus: Von dort kommt ein Spieler, und so viel steigt sein Score. Die Bonds
// (bond3, bond1) sind schon richtig, sie werden vom fertigen Team abgezogen
const rise = (r) => {
  if (r.mode !== "cc") return r;
  const k = 100 / (100 - r.five[0]), up = (x) => x.map((v) => v * k), each = (o) => o && Object.fromEntries(Object.entries(o).map(([n, x]) => [n, up(x)]));
  return { ...r, five: up(r.five), lv1: up(r.lv1), none: up(r.none), pa: each(r.pa), two: each(r.two) };
};

// H = Motor mit geladenen Spieldaten, valid(row) = steht dieses Team heute noch auf der Seite? B gibt nur der Test von Hand vor
module.exports = ({ hub, H, valid, nm, B }) => {
  B = B || JSON.parse(fs.readFileSync(path.join(hub, "tools", "wissen", "fest", "boni.json"), "utf8"));
  const now = B.rows.filter(valid).map(rise), old = B.rows.filter((r) => !valid(r)), cc = (reg) => now.filter((r) => r.mode === "cc" && r.reg === reg), peak = now.filter((r) => r.mode === "peak"), out = [];
  if (old.length) console.log(`boni.json: Auf der Seite steht inzwischen ein anderes Team (${old.map((r) => `${r.mode} ${r.reg} ${r.who}`).join(", ")}). Die alten Zahlen dazu bleiben draußen, neu messen mit tools/reso/boni.cjs`);
  const regs = ["gl", "jp"].filter((r) => cc(r).length); if (!regs.length) return out;
  const PA = new Map(H.COACH_PA.map((d) => [d.id, d])), id = (k) => k.split(":")[1], pos = (k) => k.split(":")[0], full = (k) => PA.get(id(k)).txt.replace(/\{(\d+)\}/g, (_, i) => PA.get(id(k)).max[+i]);
  // beim ersten Mal der ganze Text aus dem Spiel, danach nur sein Anfang
  const told = new Set(), short = (k) => `"${full(k).split(/[,;]/)[0]} …"`, say = (k) => { const t = told.has(id(k)) ? short(k) : `"${full(k)}"`; told.add(id(k)); return `${pos(k)} ${t}`; };
  const ver = `simulator ${B.ver}, ${B.n.cc} matches per team and bonus`, all = regs.flatMap(cc), pct = (l) => `${span(l)} %`, mythic = (x) => PA.get(id(x.k)).t === "r";
  // je Region: Mittel jedes Bonus über ihre Teams, bester zuerst
  const list = Object.fromEntries(regs.map((reg) => { const rows = cc(reg); return [reg, Object.keys(rows[0].pa).filter((k) => rows.every((r) => r.pa[k])).map((k) => ({ k, reg, v: mean(rows.map((r) => r.pa[k][0])), all: rows.map((r) => r.pa[k][0]) })).sort((x, y) => y.v - x.v)]; }));
  const star = (reg) => [...new Set(cc(reg).map((r) => r.main))].map((c) => `${nm(c)} (${H.DATA.charById[c].pos})`).join(" or "), always = all[0].has.filter((k) => all.every((r) => r.has.includes(k))), epic = regs.flatMap((r) => list[r]).filter((x) => !mythic(x)).sort((x, y) => y.v - x.v)[0];
  const lines = [
    `Short answer for Club Contest: keep what makes your main attacker hit harder, everything else is nearly worthless.${always.length ? ` All ${all.length} best teams of the site carry these ${["", "one", "two", "three", "four", "five"][always.length]}: ${always.map(say).join("; ")}.` : ""}`,
    `Each Mythic bonus alone, with its highest values: so much higher is the score than with the same team and coach without any bonus (${ver}, average of the four opponents, everything else fully built):`,
    ...regs.map((reg) => `- ${REG[reg]}, main attacker ${star(reg)}: ${list[reg].filter((x) => mythic(x) && x.v >= SOME).map((x, i) => `${i + 1}. ${say(x.k)} ${signed(x.v)} %`).join("; ")}.`),
  ];
  // zwei zusammen: das beste Paar und wer neben einem anderen nichts mehr bringt
  for (const reg of regs) {
    const rows = cc(reg).filter((r) => r.two), best = new Set(rows.map((r) => Object.entries(r.two).sort((x, y) => y[1][0] - x[1][0])[0][0].replace(/^(\w+):(.*)$/, (_, p, l) => `${p}:${l.split("+").sort().join("+")}`))); if (!rows.length || best.size !== 1) continue;
    const [p, l] = [...best][0].split(":"), [x, y] = l.split("+").map((k) => `${p}:${k}`), pair = (r, a, b) => (r.two[`${p}:${id(a)}+${id(b)}`] || r.two[`${p}:${id(b)}+${id(a)}`] || [])[0], gain = rows.map((r) => pair(r, x, y));
    const third = [...new Set(rows.flatMap((r) => Object.keys(r.two).flatMap((k) => k.split(":")[1].split("+"))))].map((k) => `${p}:${k}`).filter((k) => k !== x && k !== y), idle = third.flatMap((k) => [x, y].filter((o) => rows.every((r) => pair(r, k, o) !== undefined && pair(r, k, o) - r.pa[o][0] < 0.5)).map((o) => [k, o]));
    lines.push(`- ${REG[reg]}, the best two together for the main attacker, in every team: ${short(x)} and ${short(y)} (+${pct(gain)}).${idle.map(([k, o]) => ` ${short(k)} brings nothing more next to ${short(o)}${id(k) === "r4" && id(o) === "r10" ? ", both give him back Stamina" : ""}.`).join("")}`);
  }
  const small = new Map(); for (const x of regs.flatMap((r) => list[r])) if (mythic(x) && x.v < SOME && x.v >= LITTLE) small.set(id(x.k), [...(small.get(id(x.k)) || []), x]);
  // Ohne Zuspieler auf dem Feld spielt zu, wer den höchsten Set-Wert hat (funde.json „auto-order“). Geprüft am 24.12.2026: Mit Basic Stats auf den MBs ist das Hirugami statt Korai
  const cost = regs.flatMap((r) => list[r]).filter((x) => mythic(x) && x.v <= -SOME).map((x) => { const l = x.all.filter((v) => v <= -SOME); return `${pos(x.k)} ${short(x.k)} in ${REG[x.reg]} (${l.length} of ${x.all.length} teams, ${pct(l)}${id(x.k) === "r7" && pos(x.k) !== "S" ? ": in their first rallies there is no setter on the court, the highest Set stat sets the ball, and this bonus gives it to the wrong player" : ""})`; });
  lines.push(
    "- A bonus only works for players of the position it names. If your main attacker plays another position, you need the same bonuses there. At most two bonuses per position.",
    `- All five bonuses of a best team together: ${regs.map((reg) => `${REG[reg]} +${pct(cc(reg).map((r) => r.five[0]))}`).join(", ")}. Which five a team carries stands in its entry (search "best CC team Global vs Power lineup and settings").`,
    ...(small.size ? [`- Small ones: ${[...small.values()].map((l) => `${say(l[0].k).replace(/^\w+ /, "")} on ${l.map((x) => `${pos(x.k)} ${signed(x.v)} % (${REG[x.reg]})`).join(", ")}`).join("; ")}. Every other Mythic bonus brings less than ${LITTLE} %.`] : []),
    ...(cost.length ? [`- With the match plan of these teams left as it is, these cost score: ${cost.join("; ")}.`] : []),
    `- Rarity: Mythic is the full bonus. The Legendary version is weaker and often has only one of the two effects, for example ATK Technique +10% without the Stamina (not measured on its own). Epic is +6 % on one stat and brings ${one(epic.v)} % at best (${say(epic.k)}), Rare is +35 points on one stat, that is even less.`,
    `Is coach level 15 worth it? Yes, because of the bonuses: one comes at each of the levels 3, 6, 9, 12 and 15. The higher basic stats alone (level 15 instead of level 1) bring only ${pct(all.map((r) => r.lv1[0]))}.`,
    `Without any coach the score is lower by ${regs.map((reg) => `${pct(cc(reg).map((r) => r.none[0]))} in ${REG[reg]}`).join(" and ")} than with a level 15 coach who has no bonus, and his bonuses are missing too. Which coach fits which team: search "best coaches".`,
  );
  if (peak.length) {
    const [f, fe] = pool(peak.map((r) => r.five)), [n, ne] = pool(peak.map((r) => r.none)), idle = peak.filter((r) => H.DATA.charById[r.main].pos === "MB" && r.pa["WS:r9"] && r.pa["WS:r10"] && !r.pa["WS:r9"].some(Boolean) && !r.pa["WS:r10"].some(Boolean));
    lines.push(`Peak (${peak.length} of the strongest teams, ${B.n.peak} matches each): bonuses matter far less than in Club Contest. All five together brought ${signed(f)} points of win rate (±${one(fe)}), no single one stands out from chance. The coach himself matters more: without one the teams lost ${one(n)} points on average (±${one(ne)}), the defenses most.${idle.length ? ` Bonuses for WS did nothing at all in teams around ${[...new Set(idle.map((r) => nm(r.main)))].join(" and ")}: the main attacker there is a middle blocker, so look for bonuses for MB.` : ""}`);
  }
  lines.push(`You cannot choose the bonuses, they are random. How to get coaches, what a level costs and the chances: search "How do I get and level coaches, and can I choose their bonus".`);
  out.push({ kind: "overview", max: 7000, title: "Which coach bonus is best? Every Positional Advantage measured, coach level 15, playing without a coach",
    keys: "coach coaches trainer bonus bonuses boni positional advantage advantages pa pas substat substats sub stats perk perks skill skills reroll keep lock behalten best beste mythic legendary epic rare level 15 lvl 15 level 1 worth lohnt without coach no coach ohne coach",
    need: ["\\b(coach\\w*|trainer|positional)\\b"], text: lines.join("\n") });

  // ---------- Bond-Sterne ----------
  const none = (reg) => cc(reg).filter((r) => !r.bond1.some(Boolean) && !r.bond3.some(Boolean)), some = (reg) => cc(reg).filter((r) => !none(reg).includes(r));
  const stars = (reg) => { const s = some(reg), z = none(reg); return `${REG[reg]}: ${s.length ? `${s.length < cc(reg).length ? `the team against ${s.map((r) => VS[r.who]).join(" and ")} loses` : "the best teams lose"} ${span(s.map((r) => r.bond3[0]))} % of the score with 3 stars and ${span(s.map((r) => r.bond1[0]))} % with 1 star` : ""}${z.length ? `${s.length ? ", the others" : "the best teams"} lose nothing` : ""}.`; };
  const [b3, e3] = pool(peak.map((r) => r.bond3)), [b1, e1] = pool(peak.map((r) => r.bond1));
  out.push({ kind: "overview", title: "What do bond stars bring? Deployment bonds with 1, 3 and 5 stars measured",
    keys: "bond bonds star stars level levels lvl deployment bond level raise worth matter important bindung bindungen sterne stufe stufen lohnt bringt wichtig",
    need: ["\\b(bonds?|bindung\\w*)\\b"],
    text: [
      `Short answer: very little. In Club Contest a team with all its deployment bonds at 1 star instead of 5 loses ${one(Math.max(...all.map((x) => Math.abs(x.bond1[0]))))} % of the score at most. In Peak no difference could be measured.`,
      `Measured with the best teams of the site, everything else fully built (${ver}), all bonds of the team at once, compared with 5 stars:`,
      ...regs.map((r) => `- Club Contest ${stars(r)}`),
      ...(peak.length ? [`- Peak, ${peak.length} of the strongest teams: 3 stars ${signed(b3)} points of win rate (±${one(e3)}), 1 star ${signed(b1)} points (±${one(e1)}), so within chance.`] : []),
      "So a bond is worth having active, its stars are the last thing to work on. Skills, resonance, memories and potentials bring far more: search \"What should I upgrade first\". What bonds do and which kinds there are: search \"How bonds work\".",
    ].join("\n") });
  return out;
};
