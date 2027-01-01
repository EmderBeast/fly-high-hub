// „What are the best universal memories to grab?“ und „welche SSR-Spieler sind gut für CC?“ (31.12.2026): zwei Übersichten je Position.
// Alles ist aus vorhandenen Messungen gezählt, hier wird nichts gerechnet: pot/mem-data.js (jede Memory auf jeder Karte, im eigenen Bestteam der Karte) und HFH.TIER2 (eigenes Bestteam je Karte,
// dazu sein Vorsprung vor einer N-Karte auf demselben Platz). Nur die kurzen Gründe sind von Hand geschrieben, aus den Spieltexten. Die Suche (chat-api/hub.js, START) zeigt die Einträge nur auf solche Fragen.
"use strict";
const fs = require("fs"), path = require("path");
const POS = ["WS", "MB", "S", "OP", "Li"], POSN = { WS: "Wing spikers (WS)", MB: "Middle blockers (MB)", S: "Setters (S)", OP: "Opposite hitters (OP)", Li: "Liberos (Li)" };
const VS = { receive: "Receive", power: "Power", quick: "Quick", block: "Block" }, REG = { gl: "Global", jp: "Japan" };

// Was die Memory braucht, damit sie voll wirkt (Text auf Tier 5). Fehlt eine hier, steht der Anfang des Spieltextes da
const MEMWHY = {
  215004: "+24 % Power ATK always; more against a blocker with a debuff",
  211704: "+24 % Power ATK always, more in Team Morale Awakening",
  212605: "Basic Stats grow with every skill he uses; no condition",
  215701: "+12 % Basic Stats always; more when he alternates between different skills",
  215206: "+24 % Receive always; for wing spikers who receive, stronger outside of Team Morale Awakening",
  215502: "+24 % Receive always; for wing spikers whose Ultimate is a Receive",
  212701: "+20 % Receive always; for wing spikers who receive",
  212705: "+20 % Receive always, +16 % Power ATK after a receive; for wing spikers who receive and spike",
  211204: "+20 % Receive always; Power ATK after a critical Ultimate",
  212510: "+24 % Power ATK always; more after a receive",
  215201: "+24 % Strength always; more in a long Team Morale Awakening",
  211105: "+20 % Power ATK always",
  225802: "+24 % Quick ATK always; more after PERFECT sets and receives of the team",
  225702: "+24 % Block always; the team part needs 4 Block-type players",
  225203: "+12.8 % DEF Technique always; strongest in blocks of two or three players",
  225302: "+24 % Block always; DEF Technique only if an opponent has a debuff",
  222710: "+20 % Quick ATK always; more against a blocker with a debuff",
  221605: "+28 % Block always; no condition",
  221311: "helps the back row receive and his own Quick Ultimate; needs PERFECT receives",
  225301: "+27 % Quick ATK always; Block grows with critical touches",
  225103: "+24 % Block always; more with every Block Ultimate",
  221301: "+24 % Block always; more if his own skills raise his Quick ATK",
  221702: "+24 % Block always",
  231705: "+12 % Set always; the big part (spiker +16 % Attack Technique) only in Team Morale Awakening",
  231201: "+24 % Serve always; for setters who serve hard",
  235205: "+24 % Set always; +15 % Strength for the team outside of Team Morale Awakening",
  231610: "+16 % Set always; +32 % Strength for Power Spikes after a critical set",
  235602: "+24 % Set always; more for players with low Awareness",
  235102: "+16 % on all his stats; stronger with full Stamina",
  251601: "+20 % Awareness always, extra Strength above 20 %; needs only himself",
  255401: "+24 % Power ATK always; more below 80 Stamina",
  251101: "+20 % Receive always; Power Spikes of the whole team grow, so it needs Power-type attackers",
  251216: "helps the whole team, but needs Power-type players",
  250001: "+24 % Receive for his first 3 turns on the court",
  250002: "+12 % Serve; for opposites who serve",
  255503: "+24 % Strength always, +40 % Awareness that shrinks with each spike",
  240001: "+6.4 % Basic Stats always; the next Power Spike after a good receive is stronger",
  242715: "+20 % Receive always; DEF Technique for the team after receives and saves",
  241711: "+16 % Receive and Save always; +10 Morale per good receive, next Power Spike stronger",
  242513: "+24 % Receive always; DEF Technique for the back row",
  245101: "+24 % Receive always; Reflex and Spirit with every Ultimate",
  245903: "+24 % Receive always; Spirit with every touch",
};
// Wozu die SSR-Karte gut ist (Spieltext, höchste Stufe)
const SSRWHY = {
  1604: "R4: his critical spikes and receives shorten the Ultimate cooldowns of the whole team",
  2705: "gets stronger with Receive-type teammates",
  2701: "good receiver, raises Attack Technique of the front row and (R4) Team Morale and Stamina",
  2201: "gains Power ATK with every good receive, save or set of the team; R2 helps the back row receive",
  2704: "Ultimate is ready again after 2 net crossings, needs Stamina support",
  1103: "his Ultimate grows with every use, needs a lot of Stamina",
  1105: "point maker (R4): after his Ultimate, his next spike point gives the team +40 % Power ATK for the rest of the match",
  1608: "Power ATK grows every turn, +12 Morale per point he scores",
  1204: "R2: +15 % Strength for the whole team while on the court",
  1506: "+12 % Block for the whole team while on the court",
  1331: "+12 % Block for the whole team, stronger critical Quick Spikes",
  1702: "strong block, R2: +10 Morale per point of the team",
  1111: "+15 % Strength for Quick attackers, +12 % Block for the front row, weakens attackers",
  2710: "[MISREAD]: opponent front row -10 % Block after his Quick Spike",
  1110: "+13 % Power and Quick ATK for the whole team while on the court",
  1605: "R2: opponents start the match with -10 % Power and Quick ATK",
  1311: "Quick attacker, stronger after PERFECT receives and sets",
  1507: "drains and weakens Power attackers when he blocks",
  1603: "serve: opponent back row -18 % Receive",
  1610: "+8 % Power ATK for the spiker he sets to; for Power teams",
  1705: "R2: +10 Morale at every net crossing; for Team Morale Awakening teams",
  1527: "Block-type setter, R2: -4 % Power ATK for the opponents while he is in the front row",
  1139: "stronger spikes for everyone while on the court",
  1305: "makes the receive of the whole team safer",
  1231: "+12 % Awareness for the team, more with Attack Tempo",
  1101: "+14 % Receive for the back row, the next Power Spike after his Ultimate is stronger",
  1503: "+7 % Reflex for the team, helps the block when behind",
  1216: "own Power attacker, drains the Stamina of the opponents",
  1707: "front row: +12 % Block and ATK, back row: +12 % Receive and Save, +20 Morale",
  2715: "+10 Morale per receive or save, weakens Power attackers",
  1104: "+25 Morale when he comes in, shorter cooldown for Power skills",
  1614: "R2: +10 % Receive for the back row in the first 3 turns",
  1303: "+12 % Quick Spike power, turns NORMAL receives into PERFECT",
  1711: "opponents lose Morale, strong against Power Spikes",
};

// chunks = alle bisherigen Einträge (für die Memory-Banner), cards = id -> { name, rarity, pos }, release/made = Release-Plan und sein Stand, tier = HFH.TIER2, ccTeam(reg, vs) = Bestteam der CC-Seite, since = Satz je Region zu neuen Bestteams
module.exports = ({ hub, chunks, cards, release, made, memories, memName, tier, ccTeam, since }) => {
  const w = {}; new Function("window", fs.readFileSync(path.join(hub, "pot", "mem-data.js"), "utf8"))(w);
  const MD = w.POT_MEM, plan = new Map(release.map((r) => [+r.id, r])), isGl = (id) => { const r = plan.get(+id); return !r || (!!r.gl && r.gl <= made); }, mem = new Map(memories.map((m) => [+m.id, m]));
  const cut = (s) => { const t = String(s).replace(/\s+/g, " "), e = t.search(/[.;](?=\s|$)/); return e > 0 ? t.slice(0, e) : t.slice(0, 120); }, one = (v) => (Math.round(v * 10) / 10).toFixed(1);

  // ---------- Universelle Memorys ----------
  // near = so nah an der besten Memory der Karte zählt als gut, top = so viele je Position, tie = ab wann eine Memory überhaupt etwas ändert (wie ueberblick.cjs und die Seite)
  const MODE = { c: { near: 2, tie: 0.3, top: 3 }, p: { near: 0.1, tie: 0.05, top: 2 } };
  const wide = (k, pos) => {
    const { near, tie } = MODE[k], all = Object.keys(MD[k]).filter((id) => cards.has(+id) && cards.get(+id).pos === pos && isGl(id)), ids = all.filter((id) => -MD[k][id].n5[0] > Math.max(tie, 2 * MD[k][id].n5[1])), n = new Map();
    for (const id of ids) {
      const l = MD[k][id].t5, top = Math.max(...l.map((x) => x[1]));
      // die eigene Memory eines Charakters zählt nicht mit, sie passt immer zu ihm
      for (const [m, d, se] of l) if (d - top > -Math.max(near, 2 * se) && !String(MD.m[m][1]).toUpperCase().startsWith(cards.get(+id).name.replace(/ \(.*$/, "").toUpperCase())) n.set(m, (n.get(m) || 0) + 1);
    }
    return { all: all.length, of: ids.length, rows: [...n].map(([id, v]) => ({ id: +id, n: v, rarity: mem.get(+id).rarity })).sort((a, b) => b.n - a.n || a.id - b.id) };
  };
  // Gleich viele wie die letzte gezeigte: auch zeigen. Sonst fehlte im Peak bei den WS Tanaka (Sakura), der mit den ersten beiden gleichauf liegt
  const shown = (k, p) => { const { rows } = wide(k, p), last = rows[Math.min(MODE[k].top, rows.length) - 1]; return rows.filter((x) => last && x.n >= last.n && (x.n > 2 || x.n === rows[0].n)); };
  const line = (x, of) => `  - ${memName(x.id)}: good on at least ${x.n} of ${of}. ${MEMWHY[x.id] || cut(MD.m[x.id][4])}`;
  const block = (k) => POS.flatMap((p) => {
    const W = wide(k, p), rows = shown(k, p), ssr = W.rows.find((x) => x.rarity === "SSR"); if (!rows.length) return [];
    if (ssr && ssr.n > 2 && !rows.some((x) => x.rarity === "SSR")) rows.push(ssr);
    return [`- ${POSN[p]}, ${k === "c" ? `${W.of} cards` : `it matters for only ${W.of} of ${W.all} cards`}:`, ...rows.map((x) => line(x, W.of))];
  });
  const first = Object.fromEntries(POS.map((p) => [p, wide("c", p).rows[0]]).filter(([, x]) => x)), cheap = Object.keys(first).filter((p) => first[p].rarity === "SSR"), dear = Object.keys(first).filter((p) => !cheap.includes(p));
  const sel = (chunks.find((c) => c.title.startsWith("Memory banners (Supreme Memory) in Global: running")) || { text: "" }).text.split("\n").filter((l) => /selection banner, one of/.test(l));
  const listed = [...new Set(["c", "p"].flatMap((k) => POS.flatMap((p) => shown(k, p).map((x) => x.id))))];
  const banner = sel.map((l) => { const has = listed.filter((id) => l.includes(mem.get(id).name)); return has.length ? `- ${l.match(/^- (.*?):/)[1]}, selection banner (you choose one memory). From the lists above it has: ${has.map(memName).join("; ")}.` : ""; }).filter(Boolean);
  const names = (l) => l.map((p) => `${p} ${wide("c", p).rows.filter((x) => x.n === first[p].n).map((x) => memName(x.id)).join(" or ")}`).join(", "), out = [];
  out.push({
    kind: "overview", max: 8000, title: "Universal memories: good on many cards (Club Contest and Peak)", keys: "universal memories memory universell universelle allround",
    text: [
      `Short answer (Club Contest, Global): ${names(dear)}.${cheap.length ? ` For ${cheap.join(" and ")} the best all-rounder is an SSR memory: ${names(cheap)}.` : ""} So spend memory pulls on ${dear.join(", ")} first. In Peak the memory hardly changes anything for most cards, so do not pull one only for Peak.`,
      "No memory is universal for a whole team: a memory only works on its own position. \"Universal\" here = good on many different cards of that position. The best memory for one card can be another one: search \"<name> memory test\".",
      `Counted from the memory tests of all Global cards (Tier 5, simulator ${MD.cc.ver}). Good = at most ${MODE.c.near} % behind the best memory of that card. Cards of the memory's own character are not counted. The tests list only the best 6 to 8 memories per card, so the real number can be higher; where two are close, take the one you have.`,
      "CLUB CONTEST:", ...block("c"),
      `PEAK (good = at most ${MODE.p.near} points behind the best). For most cards the memory hardly changes anything there, so do not pull a memory only for Peak:`, ...block("p"),
      ...(banner.length ? ["WHERE TO GET THE SP AND UR ONES (compare the dates with today):", ...banner] : []),
      "Which memory to pick on the select banner for your own cards and memories: https://fly-high-hub.pages.dev/#me/pick/memory",
      "Not measured: how a memory does on cards that are only out in Japan, and any mix of several memories in one team.",
    ].join("\n"),
  });

  // ---------- Gute SSR-Karten im CC ----------
  const gains = (x) => Object.entries(x.per).map(([k, p]) => [k, p[2] || 0]).filter(([, v]) => Math.abs(v) >= 2).sort((a, b) => b[1] - a[1]), best = (x) => Math.max(0, ...gains(x).map(([, v]) => v)), BIG = 10;
  const said = (x) => gains(x).map(([k, v]) => `${v > 0 ? "+" : "-"}${Math.round(Math.abs(v))} % vs ${VS[k]}`).join(", ");
  const inTeams = (reg) => {
    const t = new Map(); for (const v of Object.keys(VS)) {
      const T = ccTeam(reg, v), subs = T.subs || [], add = (id, how) => { const c = cards.get(+id); if (c && c.rarity === "SSR") t.set(+id, [...(t.get(+id) || []), `vs ${VS[v]} ${how}`]); };
      const out = (id) => subs.find((s) => +s.out === +id), into = (id) => subs.find((s) => +s.in === +id);
      for (const q of Object.values(T.slots)) if (q) add(q.id, out(q.id) ? `starts, leaves after rally ${out(q.id).afterRally}` : "plays the whole match");
      if (T.libero) add(T.libero.id, "as libero");
      for (const q of T.bench || []) if (q && into(q.id)) add(q.id, `comes in after rally ${into(q.id).afterRally}${out(q.id) && out(q.id).afterRally > into(q.id).afterRally ? `, leaves after rally ${out(q.id).afterRally}` : ""}`);
    }
    return t;
  };
  for (const reg of ["gl", "jp"]) {
    const L = tier[reg].filter((x) => cards.has(+x.id) && cards.get(+x.id).rarity === "SSR" && (reg === "jp" || isGl(x.id))), at = (p) => L.filter((x) => cards.get(+x.id).pos === p).sort((a, b) => (best(b) >= BIG) - (best(a) >= BIG) || b.v - a.v), T = inTeams(reg), nm = (id) => cards.get(+id).name;
    const miss = L.filter((x) => !SSRWHY[x.id]).map((x) => nm(x.id)); if (miss.length) console.log(`empfehlung.cjs: SSR ohne Grund in SSRWHY: ${miss.join(", ")}`);
    const top = Object.keys(VS).map((k) => [k, L.filter((x) => (x.per[k][2] || 0) >= BIG && cards.get(+x.id).pos !== "Li").sort((a, b) => b.per[k][0] - a.per[k][0])]).filter(([, l]) => l.length);
    out.push({
      kind: "overview", max: 7000, title: `Good SSR cards in Club Contest by position (${REG[reg]})`, keys: `good ssr cards players characters club contest cc ${REG[reg]}`,
      text: [
        `Short answer (${REG[reg]}): an SSR is worth a place mainly when it fits the school of the week. ${top.map(([k, l]) => `Against ${VS[k]}: ${l.map((x) => `${nm(x.id)} (${cards.get(+x.id).pos})`).join(", ")}`).join(". ")}. Mostly they help because they bring the type that is strong against that school. Highest own best team over all four schools: ${L.filter((x) => x.t !== "L").sort((a, b) => b.v - a.v).slice(0, 3).map((x) => `${nm(x.id)} (${cards.get(+x.id).pos})`).join(", ")}.`,
        T.size ? `In today's best ${REG[reg]} teams: ${[...T].map(([id, l]) => `${nm(id)} (${l.join("; ")})`).join(", ")}.` : `No SSR stands in today's best ${REG[reg]} teams, they are almost only SP cards. An SSR fills a gap until you have those.`,
        `How to read it: first the score of the card's own best team in % of the best team of the site (CC tier list ${tier.date}, simulator ${tier.ver}). Its teammates are mostly SP cards, so this is not the strength of the SSR alone. Then what he adds compared with an N card in his place. "no gain" = in that team an N card did as well (differences under 2 % left out).${since[reg] ? ` ${since[reg].kurz}` : ""}`,
        ...POS.flatMap((p) => { const l = at(p); return l.length ? [`${POSN[p]}:${p === "Li" && !l.some((x) => gains(x).length) ? " which libero you take changes the score very little" : ""}`, ...l.map((x) => `- ${nm(x.id)}: ${x.t === "L" ? "" : `${x.t} `}${one(x.v)} %, ${said(x) || "no gain"}.${SSRWHY[x.id] ? ` ${SSRWHY[x.id]}` : ""}`)] : []; }),
        `SSR memories: search "universal memories". Not measured: a team made only of SSR cards.${reg === "gl" ? ' Japan: search "good SSR cc japan".' : ""}`,
      ].join("\n"),
    });
  }
  return out;
};
