// Events Global + Japan für Bot und Web-Chat (23.12.2026). Quelle: wiki/lib/events.js (Spieltabellen), Texte wie auf der Seite "Events".
// chunks: je Event ein Eintrag mit Art, Zeiten und Belohnungen (search_wiki). Gleiche Events mit gleichen Belohnungen stehen zusammen.
// list:   { gl: [[von, bis, Name, 1 = kommt alle zwei Wochen wieder]], jp: … } für den <today>-Block (chat-api/hub.js, eventLines).
//         Zeiten wie in den Spieltabellen: Global = UTC, Japan = japanische Zeit.
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), C = require("../../wiki/lib/diacore.js");

module.exports = (dir) => {
  const rd = (f) => fs.readFileSync(path.join(dir, f), "utf8").replace(/\r/g, "");
  const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
  for (const f of ["wiki/lib/events.js", "wiki/lib/hfh-data.js"]) vm.runInContext(rd(f), ctx);
  const E = ctx.HFH_EVENTS, D = ctx.HFH_RAW;
  // Arten, Beschreibungen und Überschriften stehen in wiki.js (EVT), damit Wiki und Bot dasselbe sagen
  const src = rd("wiki/lib/wiki.js").match(/const EVT = (\{[\s\S]*?\n  \});/);
  if (!src) throw new Error("Event-Texte (EVT) in wiki/lib/wiki.js nicht gefunden");
  const T = vm.runInNewContext(`(${src[1]})`).en;

  const low = (s) => String(s || "").toLowerCase().replace(/(^|[\s(\-])([a-zà-ÿ])/g, (m, a, b) => a + b.toUpperCase());
  const char = new Map(D.characters.map((c) => [c.id, low(c.name)])), OFTEN = new Set(["streak", "chain", "pre"]);
  const day = (s) => String(s).slice(0, 10), num = (n) => n.toLocaleString("en-US");
  // Karten im Beutel haben die Nummer 601000000 + Karten-ID; einzelne japanische Sachen haben noch keinen englischen Namen
  const item = (id) => { const c = char.get(id - 601000000); if (c) return `player ${c}`; const it = E.items[id]; return (it && (it.n.en || it.n.ja)) || `item ${id}`; };
  const loot = (ls) => ls.map(([id, n]) => (n > 1 ? `${num(n)}× ` : "") + item(id)).join(", ");
  const span = (a, b) => (a === b ? `${a}` : `${a}–${b}`);
  const LABEL = {
    day: (a) => T.day(a), stars: (a) => T.starsN(a), rank: (a, b) => T.rank(a, b), prize: (a, b) => T.prize(a, b), chain: (a, b) => T.chain(a, b),
    stages: (a) => T.stagesN(a), capsule: (a) => T.capsule(a), chance: (a, b) => T.chance(a, b), phase: (a, b) => span(day(a), day(b)),
    tasks: (a) => T.tasksN(a), round: (a, b) => T.round(a, Array.isArray(b) ? span(...b) : b), points: (a) => `${num(a)} ${T.pts}`,
  };
  const label = ([k, a, b]) => (LABEL[k] ? LABEL[k](a, b) : T[k] || k);
  const section = (s) => `${s.name ? (s.name.en || s.name.ja) + " – " : ""}${T.sec[s.t] || s.t}: ` + s.rows.map(([l, r]) => `${label(l)}: ${loot(r)}`).join("; ") +
    `${s.total ? `; ${T.total}: ${loot(s.total)}` : ""}.${s.days ? " " + T.capDays(s.days) : ""}`;
  // "Is the Chain Pack worth it?" (24.12.2026): Die Pakete gehen nur der Reihe nach auf, "nur die gratis nehmen" geht also nicht. Was bis zu jeder Kaufstufe bezahlt ist und was
  // seitdem in Tickets und Diamanten zurückkam. Pakete für Echtgeld lassen sich so nicht vergleichen, dort steht nichts
  const PAY = { 108: "Diamonds", 109: "Star Gems" }, BIG = /^Healthy (Banana|Coffee) Milk|Ascension Orb|Fragment\b|^player /, COPY = { "Healthy Banana Milk": " (+1 skill level for a UR you own)", "Healthy Coffee Milk": " (+1 skill level for an SP you own)", "Healthy Coffee Milk Voucher": " (20 make +1 skill level for an SP you own)" };
  const worth = (s, K) => {
    const paid = s.rows.filter(([[, p]]) => p), unit = PAY[(paid[0] || [[]])[0][1]]; if (s.t !== "chain" || paid.length < 2 || !unit || paid.some(([[, p]]) => PAY[p] !== unit)) return "";
    const VAL = { 108: 1, 109: 1, 318: K.COST.sp, 240: K.COST.ur, 327: K.COST.ur, 9901: K.COST.mem }, steps = [], first = s.rows.findIndex(([[, p]]) => p); let sum = 0, back = 0; const big = new Map();
    s.rows.forEach(([[, p, n], items], i) => {
      if (i < first) return; if (p) sum += n;
      for (const [id, k] of items) { if (VAL[id]) back += VAL[id] * k; else if (BIG.test(item(id))) big.set(item(id), (big.get(item(id)) || 0) + k); }
      const next = s.rows[i + 1]; if (!next || next[0][1]) { steps.push([sum, back, [...big].map(([n2, k]) => `${k > 1 ? `${num(k)}× ` : ""}${n2}${COPY[n2] || ""}`)]); }
    });
    const even = steps.filter(([a, b]) => b >= a).pop();
    return `Is it worth it? The packs open in order, a later free pack needs every paid one before it${first ? ` (only the first ${first > 1 ? `${first} are` : "is"} free for everyone)` : ""}. ${unit} paid so far -> what came back for them in tickets and diamonds (SP ticket ${K.COST.sp}, Memory ticket ${K.COST.mem}): ` +
      `${steps.map(([a, b, l]) => `${num(a)} -> ${num(b)}${l.length ? ` plus ${l.join(" and ")}` : ""}`).join("; ")}. ${even ? `Up to ${num(even[0])} the packs pay for themselves${even === steps.at(-1) ? "" : ", after that they are only for those who want the extras"}.` : "In tickets alone they do not pay for themselves, they are only for those who want the extras."}`;
  };
  // Memorys, die es nur in Japan gibt, heißen in den Events japanisch: der englische Name steht bei den Memorys, gefunden über die Karte,
  // deren SP-Event am selben Tag beginnt
  const memName = (e, evs) => {
    const c = evs.find((x) => x.k === "sp" && x.s === e.s && x.char), m = c && D.memories.find((x) => low(x.name).endsWith(char.get(c.char)));
    return e.n.en || (m && m.name) || (c && `for ${char.get(c.char)}`) || e.n.ja;
  };
  const name = (e, evs) => {
    if (e.k === "expire") return `${item(e.item)} expires`;
    if (e.k === "luck") return `Lucky Gacha: ${char.get(e.char)}`;
    if (e.k === "mem") return `New memory: ${memName(e, evs)}`;
    return (e.n.en || e.n.ja) + (e.char ? ` (${char.get(e.char)})` : "");
  };

  const REG = { gl: ["Global", "UTC"], jp: ["JP", "Japan time"] }, chunks = [], list = {};
  for (const [reg, [label2, zone]] of Object.entries(REG)) {
    const evs = E[reg].filter((e) => e.e < "2090");   // der tägliche Dreh läuft immer
    list[reg] = evs.map((e) => [e.s, e.e, name(e, evs), ...(OFTEN.has(e.k) ? [1] : [])]).sort((a, b) => (a[0] + a[2] < b[0] + b[2] ? -1 : 1));
    const groups = new Map();
    for (const e of evs) {
      const body = [T.kd[e.k] || "", ...(e.parts && e.parts.length > 1 ? [`${T.parts}: ${e.parts.map((p) => p.en || p.ja).join(", ")}.`] : []),
        ...(e.draw ? [T.draw(e.draw.replace("T", " ")) + "."] : []), ...(e.to ? [`What is left turns into ${loot([e.to])}.`] : []),
        ...(e.sec || []).map(section), ...(e.sec || []).map((s) => worth(s, C.of(reg)))].filter(Boolean).join("\n");
      const key = name(e, evs) + "\n" + body;
      if (!groups.has(key)) groups.set(key, { name: name(e, evs), kind: T.k[e.k] || "Event", body, when: [] });
      groups.get(key).when.push(e.s === e.e ? e.s.replace("T", " ") : `${e.s.replace("T", " ")} – ${e.e.replace("T", " ")}`);
    }
    for (const g of groups.values()) {
      chunks.push({ kind: "event", title: `${label2} event: ${g.name}`, keys: `event ${reg === "jp" ? "japan " : ""}${g.name} ${g.kind} rewards dates`.toLowerCase(),
        text: `${g.name} – ${g.kind} in ${label2}, ${g.when.join("; ")} (${zone}, from the game files of ${E.made}, can still change).${g.body ? "\n" + g.body : ""}` });
    }
  }
  return { chunks, list };
};
