// „Ich habe Korai nicht, wen nehme ich stattdessen?“ (24.12.2026): Zu jeder Karte der Bestteams ein Eintrag mit dem besten Ersatz und dem besten Ersatz, den jedes
// Konto bekommt (SSR oder tiefer), dazu eine Übersicht. Bis dahin stand das nur auf der Seite („Why this team?“) und nur mit dem besten Ersatz, oft wieder ein SP.
// Quellen: BEST_WHY in cc/index.html (bester Ersatz im CC) und fest/ersatz.json (Ersatz bis SSR im CC, alles für Peak), gemessen mit tools/reso/ersatz.cjs.
// Nach neuen Bestteams fehlen dort Plätze: Sie bleiben ohne die zweite Angabe, bis jemand neu misst. Der Bau bricht deshalb nicht ab, er sagt es nur.
// fest/ohne.json: Trägt eine Karte das ganze Team, hilft kein Tausch, sondern ein anderes Team. Dort stehen die besten bekannten Teams ohne sie.
"use strict";
const fs = require("fs"), path = require("path");
const OPP = { p: "Power", r: "Receive", q: "Quick", b: "Block" }, REG = { gl: "Global", jp: "Japan" }, LOW = /^(SSR|SR|R|N)$/;
const COACH_LINK = "The Team Coach finds the best team from the cards you own: https://fly-high-hub.pages.dev/#cc/ai-coach and https://fly-high-hub.pages.dev/#peak/ai-coach";

module.exports = ({ hub, raw, why, nm, memName }) => {
  const load = (f) => JSON.parse(fs.readFileSync(path.join(hub, "tools", "wissen", "fest", f), "utf8")), M = load("ersatz.json"), O = load("ohne.json");
  const rar = new Map(raw.characters.map((c) => [c.id, c.rarity])), cards = new Map(), missing = [];
  const add = (id, mode, reg, row) => { const c = cards.get(id) || { cc: { gl: [], jp: [] }, peak: { gl: [], jp: [] } }; cards.set(id, c); c[mode][reg].push(row); };
  const who = (id) => `${nm(id)} (${rar.get(id)})`.replace(/\) \(/, ", "), pct = (v) => (v > -0.5 ? "no loss" : `−${Math.round(-v)} %`), pts = (v) => (v > -1 ? "no loss" : `−${Math.round(-v)} points`);
  // Bringen zwei Karten auf den Punkt gleich viel, spielt der Platz selbst nicht: Es fehlt nur, was die Karte von der Bank gibt
  const any = (l) => l.length > 1 && l[0][1] === l[1][1] && l[0][2] === l[1][2], open = (x) => x.any && x.best[1] === x.cheap[1];
  for (const [reg, k] of [["gl", "g"], ["jp", "jp"]]) for (const o of "prqb") {
    const W = why[`b_${k}_${o}`]; if (!W) throw new Error(`ersatz.cjs: Bestteam b_${k}_${o} fehlt`);
    const low = new Map(((M.cc[reg] || {})[OPP[o].toLowerCase()] || { rows: [] }).rows.map((r) => [r.id, r.cheap]));
    for (const r of W.rows) {
      if (!r.ai) continue;
      const l = low.get(r.id) || []; let best = [r.ai, r.c], cheap = LOW.test(rar.get(r.ai)) ? best : l[0]; if (cheap && cheap[1] > best[1]) best = cheap;
      if (!cheap && !LOW.test(rar.get(r.id)) && r.c < -0.5) missing.push(`${nm(r.id)} CC ${REG[reg]} gegen ${OPP[o]}`);
      add(r.id, "cc", reg, { vs: OPP[o], best, cheap, any: any(l) });
    }
  }
  for (const reg of ["gl", "jp"]) for (const side of ["a", "d"]) {
    const P = (M.peak[reg] || {})[side]; if (!P) throw new Error(`fest/ersatz.json: Peak ${reg} ${side} fehlt, neu messen mit tools/reso/ersatz.cjs`);
    for (const r of P.rows) add(r.id, "peak", reg, { vs: side === "a" ? "attack" : "defense", full: P.full, best: r.any[0], cheap: r.cheap[0], any: any(r.cheap) });
  }
  if (missing.length) console.log(`ersatz.json: ${missing.length} Plätze der Bestteams ohne gemessenen Ersatz bis SSR (${missing.slice(0, 3).join("; ")}). Neu messen: tools/reso/ersatz.cjs`);

  // ---------- Teams ohne die Karte, die das Bestteam trägt ----------
  const coach = (id) => { const c = raw.coaches.find((x) => x.id === id); if (!c || (c.jp && O.reg === "gl")) throw new Error(`fest/ohne.json: Coach ${id} gibt es in ${REG[O.reg]} nicht`); return c.name; };
  const without = nm(O.without), top1 = Object.values(OPP).map((v) => { const l = O.teams.filter((t) => t.vs === v).sort((x, y) => y.pct - x.pct); if (!l.length) throw new Error(`fest/ohne.json: kein Team gegen ${v}`); return l[0]; });
  const about = `about ${Math.round(Math.min(...top1.map((t) => t.pct)))} to ${Math.round(Math.max(...top1.map((t) => t.pct)))} %`;
  for (const t of O.teams) if ([t.main, ...t.start, t.li, ...t.bench, ...t.subs.flatMap((s) => s.slice(1))].includes(O.without)) throw new Error("fest/ohne.json: Die Karte steht selbst im Team");
  // Dasselbe Team mit einem anderen Hauptangreifer nicht noch einmal ausschreiben
  const twin = (t) => O.teams.slice(0, O.teams.indexOf(t)).find((x) => x.vs === t.vs && x.li === t.li && String(x.subs) === String(t.subs) && x.start.every((id, i) => (id === x.main ? t.start[i] === t.main : id === t.start[i])));
  const teamLine = (t) => {
    const spot = t.start.map((id, i) => { const s = t.subs.find((x) => x[1] === id); return `${i + 1} ${nm(id)}${s ? `, after rally ${s[0]} ${nm(s[2])}` : ""}`; }), same = twin(t);
    return `- vs ${t.vs}, ${Math.round(t.pct)} % (${Math.round(t.score)} M), main attacker ${who(t.main)}. ${same ? `The same team with him in the place of ${nm(same.main)}.` : `Positions: ${spot.join("; ")}. Libero: ${nm(t.li)}${t.liFor === "off" ? ", stays on the bench" : ` for the ${t.liFor}`}. Bench only: ${t.bench.map(nm).join(", ")}.`} Memory of the main attacker: ${memName(t.mem)}. Coach: ${coach(t.coach)}.${t.concede ? " Let rally 1 go." : ""}`;
  };
  const noKey = {
    kind: "ersatz-team", max: 5000, title: `Club Contest without ${without}: best known ${REG[O.reg]} teams (measured)`,
    keys: `without ${without} best known team teams lineup club contest cc ${REG[O.reg]} budget alternative another main attacker ohne bestes team aufstellung anderer hauptangreifer`.toLowerCase(),
    text: [`Short answer: the best known ${REG[O.reg]} teams without ${without} reach ${about} of the score of the best team. Main attacker ${top1.map((t) => `vs ${t.vs} ${who(t.main)}`).join(", ")}.`,
      `Measured in the simulator ${O.ver} (${O.date}), ${O.n.toLocaleString("en-US")} matches per team, all cards fully built, the main attacker spikes every ball he can reach. These teams were known already, nobody searched for better ones around these attackers yet, so a bit more is possible. The coach is the best one of those that are on ${REG[O.reg]}.`,
      ...O.teams.map(teamLine),
      `Fewer of these cards? ${COACH_LINK}.`].join("\n"),
  };

  // ---------- Kurzantwort je Karte: CC und Peak getrennt, die meisten spielen nur eins von beiden ----------
  const clamp = (v) => Math.max(0, Math.round(-v)), range = (l) => { const a = clamp(Math.max(...l)), b = clamp(Math.min(...l)); return a === b ? `${a}` : `${a} to ${b}`; }, span = (l) => `${range(l)} %`;
  const most = (l) => { const n = new Map(); for (const x of l) n.set(x, (n.get(x) || 0) + 1); return [...n].sort((a, b) => b[1] - a[1])[0][0]; };
  // Was der Verlust im CC bedeutet. Ab 40 % trägt die Karte das Team, bis 3 % merkt man es kaum
  const verdict = (id, reg, l) => {
    const loss = l.map((x) => x.best[1]), top = Math.min(...loss), mid = loss.reduce((a, b) => a + b, 0) / loss.length, by = most(l.map((x) => x.best[0]));
    if (mid <= -40) return `In CC ${REG[reg]} nobody replaces this card: the team is built around it, even the best swap (${who(by)}) loses ${span(loss)} of the score.${id === O.without && reg === O.reg ? ` Play another team instead: the best known ones without this card reach ${about} (search "club contest without ${without}").` : (O.other[reg] || {})[id] ? ` ${O.other[reg][id]}` : ""}`;
    if (clamp(top) === 0) return `In CC ${REG[reg]} ${l.every(open) ? "any other card does" : `${who(by)} does it as well`}, nothing is lost.`;
    if (top >= -3) return `In CC ${REG[reg]} easy to replace: ${who(by)} loses only ${span(loss)} of the score.`;
    if (mid <= -25) return `In CC ${REG[reg]} hard to replace: even the best swap (${who(by)}) loses ${span(loss)} of the score.`;
    return `In CC ${REG[reg]} take ${who(by)}: ${span(loss)} of the score is lost.`;
  };
  const inPeak = (reg, l) => {
    if (l.every((x) => open(x) && clamp(x.best[1]) < 1)) return `In Peak ${REG[reg]} any other card does.`;
    const lost = (x) => (x.best[1] > -1 ? "nothing lost" : `−${clamp(x.best[1])} points`), worst = l.reduce((a, b) => (b.best[1] < a.best[1] ? b : a));
    if (l.length === 1 && worst.best[1] <= -30) return `In Peak ${REG[reg]} nobody replaces this card in the ${worst.vs} team: even the best swap (${who(worst.best[0])}) loses ${clamp(worst.best[1])} points.`;
    if (l.length > 1 && l[0].best[0] === l[1].best[0]) return `In Peak ${REG[reg]} take ${who(l[0].best[0])} (${l.map((x) => `${x.vs} team ${lost(x)}`).join(", ")}).`;
    return `In Peak ${REG[reg]} take ${l.map((x) => `${open(x) ? "any other card" : who(x.best[0])} in the ${x.vs} team (${lost(x)})`).join(" and ")}.`;
  };
  const line = (mode, reg, x) => {
    const f = mode === "cc" ? pct : pts, name = mode === "cc" ? `against ${x.vs}` : `best ${x.vs} team (wins ${Math.round(x.full)} %)`;
    if (open(x)) return `${name}: any other card, ${f(x.best[1])}`;
    return `${name}: ${who(x.best[0])} ${f(x.best[1])}${x.cheap && x.cheap[0] !== x.best[0] ? `, SSR or lower ${who(x.cheap[0])} ${f(x.cheap[1])}` : ""}`;
  };
  const chunks = [...cards].map(([id, c]) => {
    const cc = ["gl", "jp"].filter((r) => c.cc[r].length), peak = ["gl", "jp"].filter((r) => c.peak[r].length);
    return {
      kind: "ersatz", title: `Replacement for ${nm(id)}: who to use if you do not have the card`,
      keys: `replacement replace instead alternative substitute ${nm(id)} club contest cc peak team global japan ersatz ersetzen statt stattdessen alternative`.toLowerCase(),
      text: [`Short answer: ${[...cc.map((r) => verdict(id, r, c.cc[r])), ...(cc.length ? [] : ["In CC you do not need this card, it is in none of the eight best teams."]), ...peak.map((r) => inPeak(r, c.peak[r])), ...(peak.length ? [] : ["It is in none of the four strongest Peak teams."])].join(" ")}`,
        `Measured in the simulator ${M.ver} (${M.date}): only this card is swapped in the best team, the rest of the team, the subs and the coach stay. All cards are fully built.`,
        ...cc.map((r) => `- CC ${REG[r]}, score lost: ${c.cc[r].map((x) => line("cc", r, x)).join("; ")}.`),
        ...peak.map((r) => `- Peak ${REG[r]}, points of the win rate lost (±3): ${c.peak[r].map((x) => line("peak", r, x)).join("; ")}.`),
        `Several cards missing? Then the losses add up, and another team is usually better. ${COACH_LINK}.`].join("\n"),
    };
  });
  // Übersicht: je Modus und Region die Karten nach Verlust, mit dem häufigsten Ersatz. Was nichts kostet, steht am Ende ohne Zahl
  const table = (mode, reg) => {
    const l = [...cards].filter(([, c]) => c[mode][reg].length).map(([id, c]) => { const l = c[mode][reg]; return { id, loss: l.map((x) => x.best[1]), by: most(l.map((x) => x.best[0])), any: l.every(open) }; }).sort((a, b) => Math.min(...a.loss) - Math.min(...b.loss));
    const free = l.filter((x) => range(x.loss) === "0"), rest = l.filter((x) => !free.includes(x));
    return `${rest.map((x) => `${nm(x.id)} ${range(x.loss)}${x.any ? "" : ` → ${nm(x.by)}`}`).join("; ")}.${free.length ? ` No loss with another card: ${free.map((x) => nm(x.id)).join(", ")}.` : ""}`;
  };
  chunks.push(noKey, {
    kind: "overview", max: 5000, title: "Which cards of the best teams can I replace, and by whom? (overview, measured)",
    keys: "replace replacement replacements instead alternative alternatives missing card cards best team teams spot ersatz ersetzen statt alternative fehlende karte karten",
    text: [`Measured in the simulator ${M.ver} (${M.date}): one card of the best team is swapped, the rest stays. The number is what is lost, behind → stands the best replacement (none = any other card, the spot itself does not play).`,
      ...["gl", "jp"].map((r) => `- CC ${REG[r]}, % of the score lost: ${table("cc", r)}`),
      ...["gl", "jp"].map((r) => `- Peak ${REG[r]}, strongest attack and defense team, points of the win rate lost (±3): ${table("peak", r)}`),
      "A card that is not named here is in none of these teams, so you do not need it for them. With the name of a card you also get the best replacement up to SSR (search \"replacement for <name>\").",
      `Without ${without} play another CC team (search "club contest without ${without}"). Several cards missing: ${COACH_LINK.replace(/^The/, "the")}. Cheap teams: video "Best CC teams vs every boss + budget swaps".`].join("\n"),
  });
  return chunks;
};
