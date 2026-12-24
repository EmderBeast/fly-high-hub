// „Ich habe Korai nicht, wen nehme ich stattdessen?“ (24.12.2026): Zu jeder Karte der Bestteams ein Eintrag mit dem besten Ersatz und dem besten Ersatz, den jedes
// Konto bekommt (SSR oder tiefer), dazu eine Übersicht. Bis dahin stand das nur auf der Seite („Why this team?“) und nur mit dem besten Ersatz, oft wieder ein SP.
// Quellen: BEST_WHY in cc/index.html (bester Ersatz im CC) und fest/ersatz.json (Ersatz bis SSR im CC, alles für Peak), gemessen mit tools/reso/ersatz.cjs.
// Nach neuen Bestteams passt die Messung nicht mehr: ersatz.json trägt den Schlüssel jedes gemessenen Teams (teamkey.cjs), bei einem anderen Team fallen die
// alten Zahlen weg, bis jemand neu misst. Der Bau bricht deshalb nicht ab, er sagt es nur (sonst könnte niemand mehr ein neues Bestteam auf die Seite bringen).
// fest/ohne.json: Trägt eine Karte das ganze Team, hilft kein Tausch, sondern ein anderes Team. Dort stehen die besten bekannten Teams ohne sie.
"use strict";
const fs = require("fs"), path = require("path");
const OPP = { p: "Power", r: "Receive", q: "Quick", b: "Block" }, REG = { gl: "Global", jp: "Japan" }, LOW = /^(SSR|SR|R|N)$/;
const COACH_LINK = "The Team Coach finds the best team from the cards you own: https://fly-high-hub.pages.dev/#cc/ai-coach and https://fly-high-hub.pages.dev/#peak/ai-coach";

const load = (hub, f) => JSON.parse(fs.readFileSync(path.join(hub, "tools", "wissen", "fest", f), "utf8"));

// keyOf(mode, reg, who) = Schlüssel des Bestteams, das heute auf der Seite steht. M und O gibt nur der Test von Hand vor
module.exports = ({ hub, raw, why, keyOf, nm, memName, M = load(hub, "ersatz.json"), O = load(hub, "ohne.json") }) => {
  const rar = new Map(raw.characters.map((c) => [c.id, c.rarity])), cards = new Map(), stale = [];
  const add = (id, mode, reg, row) => { const c = cards.get(id) || { cc: { gl: [], jp: [] }, peak: { gl: [], jp: [] } }; cards.set(id, c); c[mode][reg].push(row); };
  const who = (id) => `${nm(id)} (${rar.get(id)})`.replace(/\) \(/, ", "), pct = (v) => (v > -0.5 ? "no loss" : `−${Math.round(-v)} %`), pts = (v) => (v > -1 ? "no loss" : `−${Math.round(-v)} points`);
  // Bringen zwei Karten auf den Punkt gleich viel und steht der Platz nur auf der Bank, ist es egal, wer dort sitzt: Es fehlt nur, was die Karte von dort gibt.
  // Auf dem Feld ist Gleichstand Zufall (beide tun in dem einen Ballwechsel dasselbe), da stehen beide Namen
  const tied = (l) => (l.length > 1 && l[0][1] === l[1][1] && l[0][2] === l[1][2] ? l[1][0] : 0), row = (r, best, cheap, l) => ({ best, cheap, open: !!(r && r.idle && tied(l) && best[1] === cheap[1]), two: l.length && best[0] === l[0][0] ? tied(l) : 0 });
  for (const [reg, k] of [["gl", "g"], ["jp", "jp"]]) for (const o of "prqb") {
    const W = why[`b_${k}_${o}`]; if (!W) throw new Error(`ersatz.cjs: Bestteam b_${k}_${o} fehlt`);
    const vs = OPP[o].toLowerCase(), B = M.cc[reg][vs], fresh = B.key === keyOf("cc", reg, vs), low = new Map(fresh ? B.rows.map((r) => [r.id, r]) : []);
    if (!fresh) stale.push(`CC ${REG[reg]} against ${OPP[o]}`);
    for (const r of W.rows) {
      if (!r.ai) continue;
      const m = low.get(r.id), l = m ? m.cheap : []; let best = [r.ai, r.c], cheap = LOW.test(rar.get(r.ai)) ? best : l[0]; const top = best; if (cheap && cheap[1] > best[1]) best = cheap;
      // Kein Punkt Unterschied ist Zufall, dann stehen beide Namen da: Sonst nennt „Why this team?“ auf der Seite eine andere Karte als dieser Eintrag
      const x = row(m, best, cheap || best, l); if (!x.open && !x.two && cheap && cheap[0] !== top[0] && Math.abs(cheap[1] - top[1]) < 1) x.two = best === cheap ? top[0] : cheap[0];
      add(r.id, "cc", reg, { vs: OPP[o], ...x, low: !!cheap });
    }
  }
  for (const reg of ["gl", "jp"]) for (const side of ["a", "d"]) {
    const P = M.peak[reg][side]; if (P.key !== keyOf("peak", reg, side)) { stale.push(`Peak ${REG[reg]} ${side === "a" ? "attack" : "defense"} team`); continue; }
    for (const r of P.rows) add(r.id, "peak", reg, { vs: side === "a" ? "attack" : "defense", full: P.full, ...row(r, r.any[0], r.cheap[0], r.any[0][0] === r.cheap[0][0] ? r.cheap : r.any), low: true });
  }
  if (stale.length) console.log(`ersatz.json: Auf der Seite steht inzwischen ein anderes Bestteam (${stale.join(", ")}). Die alten Zahlen dazu bleiben draußen, neu messen mit tools/reso/ersatz.cjs`);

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
      `Measured in the simulator ${O.ver} (${O.date}), ${O.n.toLocaleString("en-US")} matches per team, all cards fully built, the main attacker spikes every ball he can reach. These teams were known already, nobody searched for better ones around these attackers yet, so a bit more is possible. The coach is the best one of those that are on ${REG[O.reg]}.${O.usual ? ` The potentials are made for these teams: with the usual ones of each card it is ${O.usual.join(" to ")} points less.` : ""}`,
      ...O.teams.map(teamLine),
      `Fewer of these cards? ${COACH_LINK}.`].join("\n"),
  };

  // ---------- Kurzantwort je Karte: CC und Peak getrennt, die meisten spielen nur eins von beiden ----------
  const clamp = (v) => Math.max(0, Math.round(-v)), range = (l) => { const a = clamp(Math.max(...l)), b = clamp(Math.min(...l)); return a === b ? `${a}` : `${a} to ${b}`; }, span = (l) => `${range(l)} %`;
  // Je Gegner kann ein anderer Ersatz vorn sein: nach ihm geordnet, der häufigste zuerst
  const swaps = (l) => { const m = new Map(); for (const x of l) { const k = x.open ? "any" : `${x.best[0]} ${x.two}`; m.set(k, [...(m.get(k) || []), x]); } return [...m.values()].sort((a, b) => b.length - a.length); };
  const name = (x, f = who) => (x.open ? "any other card" : `${f(x.best[0])}${x.two ? ` or ${f(x.two)}` : ""}`), and = (l) => l.join(", ").replace(/, ([^,]*)$/, " and $1"), loss = (l) => l.map((x) => x.best[1]);
  // Was der Verlust im CC bedeutet. Ab 40 % trägt die Karte das Team, bis 3 % merkt man es kaum
  const verdict = (id, reg, l) => {
    const S = swaps(l), all = loss(l), mid = all.reduce((a, b) => a + b, 0) / all.length, one = S.length === 1 && name(l[0]), per = S.map((g) => `${name(g[0])} against ${and(g.map((x) => x.vs))} (${range(loss(g)) === "0" ? "nothing lost" : span(loss(g))})`).join(", "), CC = `In CC ${REG[reg]}`;
    if (mid <= -40) return `${CC} nobody replaces this card: the team is built around it, even the best ${one ? `swap (${one}) loses` : "swaps lose"} ${span(all)} of the score.${id === O.without && reg === O.reg ? ` Play another team instead: the best known ones without this card reach ${about} (search "club contest without ${without}").` : (O.other[reg] || {})[id] ? ` ${O.other[reg][id]}` : ""}`;
    if (range(all) === "0") return `${CC} ${one || per.replace(/ \(nothing lost\)/g, "")} ${one && !l[0].open ? "does it as well" : "will do"}, nothing is lost.`;
    if (clamp(Math.min(...all)) <= 3) return `${CC} easy to replace: ${one ? `${one} loses only ${span(all)} of the score` : `${per}; in brackets the part of the score that is lost`}.`;
    return `${CC} ${mid <= -25 ? "hard to replace, the best swap is" : "take"} ${one ? `${one}: ${span(all)} of the score is lost` : `${per}; in brackets the part of the score that is lost`}.`;
  };
  const inPeak = (reg, l) => {
    if (l.every((x) => x.open && clamp(x.best[1]) < 1)) return `In Peak ${REG[reg]} any other card does.`;
    const lost = (x) => (x.best[1] > -1 ? "nothing lost" : `−${clamp(x.best[1])} points`);
    if (l.length === 1 && l[0].best[1] <= -30) return `In Peak ${REG[reg]} nobody replaces this card in the ${l[0].vs} team: even the best swap (${name(l[0])}) loses ${clamp(l[0].best[1])} points.`;
    if (l.length > 1 && name(l[0]) === name(l[1])) return `In Peak ${REG[reg]} take ${name(l[0])} (${l.map((x) => `${x.vs} team ${lost(x)}`).join(", ")}).`;
    return `In Peak ${REG[reg]} take ${l.map((x) => `${name(x)} in the ${x.vs} team (${lost(x)})`).join(" and ")}.`;
  };
  const line = (mode, reg, x) => {
    const f = mode === "cc" ? pct : pts, where = mode === "cc" ? `against ${x.vs}` : `best ${x.vs} team (wins ${Math.round(x.full)} %)`;
    return `${where}: ${name(x)}${x.open ? "," : ""} ${f(x.best[1])}${!x.open && x.low && x.cheap[0] !== x.best[0] && x.cheap[0] !== x.two ? `, SSR or lower ${who(x.cheap[0])} ${f(x.cheap[1])}` : ""}`;
  };
  const chunks = [...cards].map(([id, c]) => {
    const cc = ["gl", "jp"].filter((r) => c.cc[r].length), peaks = ["gl", "jp"].filter((r) => c.peak[r].length);
    return {
      kind: "ersatz", title: `Replacement for ${nm(id)}: who to use if you do not have the card`,
      keys: `replacement replace instead alternative substitute ${nm(id)} club contest cc peak team global japan ersatz ersetzen statt stattdessen alternative`.toLowerCase(),
      text: [`Short answer: ${[...cc.map((r) => verdict(id, r, c.cc[r])), ...(cc.length ? [] : ["In CC you do not need this card, it is in none of the eight best teams."]), ...peaks.map((r) => inPeak(r, c.peak[r])), ...(peaks.length || stale.some((x) => /^Peak/.test(x)) ? [] : ["In Peak you do not need this card, it is in none of the four strongest teams (Global and Japan, attack and defense)."])].join(" ")}`,
        `Measured in the simulator ${M.ver} (${M.date}): only this card is swapped in the best team, the rest of the team, the subs and the coach stay. All cards are fully built.`,
        ...cc.map((r) => `- CC ${REG[r]}, score lost: ${c.cc[r].map((x) => line("cc", r, x)).join("; ")}.`),
        ...peaks.map((r) => `- Peak ${REG[r]}, points of the win rate lost (±3): ${c.peak[r].map((x) => line("peak", r, x)).join("; ")}.`),
        `Several cards missing? Then the losses add up, and another team is usually better. ${COACH_LINK}.`].join("\n"),
    };
  });
  // Übersicht: je Modus und Region die Karten nach Verlust, mit dem häufigsten Ersatz. Was nichts kostet, steht am Ende ohne Zahl
  const table = (mode, reg) => {
    const l = [...cards].filter(([, c]) => c[mode][reg].length).map(([id, c]) => ({ id, l: c[mode][reg], r: range(loss(c[mode][reg])) })).sort((a, b) => Math.min(...loss(a.l)) - Math.min(...loss(b.l))), free = l.filter((x) => x.r === "0"), rest = l.filter((x) => x.r !== "0");
    const by = (x) => { const S = [...new Set(swaps(x).map(([y]) => (y.open ? "any other card" : nm(y.best[0]))))]; return S.length === 1 && x.every((y) => y.open) ? "" : ` → ${S.slice(0, 2).join(" or ")}${S.length > 2 ? " …" : ""}`; };
    if (!l.length) return "the best teams are new, not measured yet.";
    return `${rest.map((x) => `${nm(x.id)} ${x.r}${by(x.l)}`).join("; ")}.${free.length ? ` No loss with another card: ${free.map((x) => nm(x.id)).join(", ")}.` : ""}`;
  };
  chunks.push(noKey, {
    kind: "overview", max: 6400, title: "Which cards of the best teams can I replace, and by whom? (overview, measured)",
    keys: "replace replacement replacements instead alternative alternatives missing card cards best team teams spot ersatz ersetzen statt alternative fehlende karte karten",
    text: [`Measured in the simulator ${M.ver} (${M.date}): one card of the best team is swapped, the rest stays. The number is what is lost, behind → stands the best replacement (two names = it depends on the opponent or side, none = any other card, the spot is only on the bench).`,
      ...["gl", "jp"].map((r) => `- CC ${REG[r]}, % of the score lost: ${table("cc", r)}`),
      ...["gl", "jp"].map((r) => `- Peak ${REG[r]}, strongest attack and defense team, points of the win rate lost (±3): ${table("peak", r)}`),
      `${stale.length ? `These best teams changed after the measurement, so their replacements may be missing here: ${stale.join(", ")}.` : "A card that is not named here is in none of these teams, so you do not need it for them."} With the name of a card you also get the best replacement up to SSR (search "replacement for <name>").`,
      `Without ${without} play another CC team (search "club contest without ${without}"). Several cards missing: ${COACH_LINK.replace(/^The/, "the")}. Cheap teams: video "Best CC teams vs every boss + budget swaps".`].join("\n"),
  });
  // für „Wie viele SP brauche ich?“ (aufbau.cjs): was es im CC kostet, wenn statt der Karte die beste bis SSR spielt. low = gemessen, sonst steht hier der beste Ersatz überhaupt
  return Object.assign(chunks, { cheap: Object.fromEntries(["gl", "jp"].map((r) => [r, [...cards].flatMap(([id, c]) => c.cc[r].map((x) => ({ id, vs: x.vs, low: x.low, loss: clamp(x.cheap[1]) })))])) });
};
