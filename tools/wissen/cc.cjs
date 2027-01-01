// Club-Contest-Teil des Bot- und Web-Chat-Wissens aus den Dateien des Hubs:
//   10-beste-teams.md, 11-tierliste.md (Prompt), dazu Einträge für search_wiki: Tierlisten-Test, Potentials und deren "Warum?" je Charakter.
// Quellen: cc/index.html (BEST_WHY, HFH.TIER2, HFH.VERSION), pot/data.js (Potential-Guide), cc/data/potguide_why.*.js.
// (bis 22.12.2026 tools/wissen-aktualisieren.js und tools/tier3-wissen.cjs im Bot-Ordner, dort von Hand gestartet)
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), G = require("../../hub/genau.js");

// Objekt hinter "<marke> = " aus einer großen Seite holen (Klammern zählen, Zeichenketten überspringen)
function grab(src, mark) {
  const at = src.indexOf(mark + " = "); if (at < 0) throw new Error("nicht gefunden: " + mark);
  let i = at + mark.length + 3, d = 0, q = null;
  const from = i;
  for (; i < src.length; i++) {
    const c = src[i];
    if (q) { if (c === "\\") i++; else if (c === q) q = null; continue; }
    if (c === '"' || c === "'") q = c; else if (c === "{" || c === "[") d++; else if ((c === "}" || c === "]") && !--d) break;
  }
  return vm.runInNewContext("(" + src.slice(from, i + 1) + ")", {});
}

// release = Erscheinungstage je Karte (wiki.cjs, aus dem Release-Plan)
module.exports = (dir, release = []) => {
  const REL = new Map(release.map((r) => [r.id, r]));
  const rd = (f) => fs.readFileSync(path.join(dir, f), "utf8");
  const page = require("../cc-seite.cjs")(rd), version = page.match(/HFH\.VERSION = '([\d.]+)'/)[1];
  const c = {}; c.window = c; vm.createContext(c);
  vm.runInContext(rd("wiki/lib/hfh-data.js"), c); vm.runInContext(rd("pot/data.js"), c);
  const P = c.POTP; c.HFH = c.HFH || {}; vm.runInContext(rd(P.why), c);
  const byId = new Map(Object.values(c.HFH_RAW.characters).map((x) => [x.id, x]));
  const title = (s) => s.toLowerCase().replace(/(^|[\s(\-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
  const nm = (id) => (byId.get(+id) ? title(byId.get(+id).name) : `#${id}`);
  const de = (v) => String(v).replace(".", ",");
  const chunks = [];

  // ---------- 10-beste-teams.md ----------
  const BEST_WHY = grab(page, "BEST_WHY");
  // Mit welcher Fassung die Punkte der Bestteams gemessen sind. Liegt sie vor den letzten neuen Regeln (hub/genau.js), steht dabei, was die Regeln ausmachen (BEST_AVG.now)
  const AVG = grab(page, "HFH.BEST_AVG"), stand = AVG.ver, neu = G.old(stand) && AVG.now ? AVG.now : null;
  // Mit dem Tag der neuen Regeln: ohne ihn nannte der Bot als Grund für andere Punkte oft die neuen Teams vom 27.12.
  const regelTag = neu ? (rd("cc/data/" + fs.readdirSync(path.join(dir, "cc/data")).find((f) => /^changelog\./.test(f))).match(new RegExp(`v: ["']${neu.ver.replace(/\./g, "\\.")}["'], date: ["']([\\d.]+)["']`)) || [])[1] : "";
  const spanne = (r) => { const l = Object.entries(neu.d).filter(([k]) => k.startsWith(`b_${r}_`)).map(([, v]) => v).sort((a, b) => a - b); return [l[0], l[l.length - 1]]; };
  const mehr = (v) => (!Math.round(v) ? "about the same" : v < 0 ? `${Math.round(-v)} % less` : `${Math.round(v)} % more`);   // der Prompt des Web-Chats ist fast voll (tools/wissen/test.mjs): kurz halten
  const LABEL = { b_g_r: "Global gegen Receive", b_g_p: "Global gegen Power", b_g_q: "Global gegen Quick", b_g_b: "Global gegen Block",
    b_jp_r: "JP gegen Receive", b_jp_p: "JP gegen Power", b_jp_q: "JP gegen Quick", b_jp_b: "JP gegen Block" };
  const pct = (v) => `${v > 0 ? "+" : ""}${de(v)} %`;
  let teams = `# Beste CC-Teams (Club Contest) – gemessen mit Simulator ${stand} (aktuelle Version ${version})
${neu ? `Vor den neuen Regeln${regelTag ? ` vom ${regelTag}` : ""} gemessen, gleiche Teams. Als Punktzahl „heute“ nennen.\n` : ""}
Quelle: Tab "Beste Teams" im CC-Simulator. Je Gegner-Specialty ein Team, getrennt für Global (nur Karten, die es dort gibt) und JP (alle).
Konter-Zyklus: Power schlägt Receive, Block schlägt Power, Receive schlägt Quick, Quick schlägt Block. Die Gegner-Specialty wechselt, also vor dem Match das passende Team wählen.
Score = Durchschnitt im Simulator (Mio.), alle voll ausgebaut (Lv 80, Skills max, Memory Lv 5, Potentials wie im Guide).
Spalten: Spieler · Einsatz · Anteil am Score · Memory · "ohne ihn" = Score-Änderung, wenn man ihn durch den besten Ersatz (in Klammern) tauscht.
Aufstellung, Wechsel, Potentials und Coach stehen im Simulator, dorthin verweisen.
`;
  for (const [key, label] of Object.entries(LABEL)) {
    const t = BEST_WHY[key]; if (!t) throw new Error("Bestteam fehlt: " + key);
    teams += `\n## ${label} – ${de(t.score)} Mio.${neu ? ` (heute ${Math.round(t.score * (1 + neu.d[key] / 100))})` : ""}, eigene Specialty ${t.spec}\n`;
    for (const r of t.rows) {
      const role = Array.isArray(r.r) ? r.r[0] : r.r || "";
      teams += `- ${r.n}: ${role}${r.s == null ? "" : ` · ${de(r.s)} % vom Score`}${r.mem ? ` · Memory: ${r.mem}` : ""}${r.c == null ? "" : ` · ohne ihn ${de(r.c)} %${r.a ? ` (Ersatz ${r.a})` : ""}`}\n`;
    }
  }

  // ---------- So funktioniert Club Contest (23.12.2026) ----------
  // "How is the CC score calculated?", "How can I raise my CC score?" und "Regeln im Club Contest" fanden vorher nur einzelne Regeln. Spielzeit, Abbruch, Wechsel
  // und Konter kommen aus den Einstellungen des Simulators, Anteile und Punkte aus den Bestteams: So veraltet hier nichts
  const rules = page.slice(page.indexOf("HFH.defaultCC = ")), set = (k) => { const m = rules.match(new RegExp(`\\n  ${k}: (\\[[\\d, ]+\\]|\\d+),`)); if (!m) throw new Error(`cc/index.html: ${k} fehlt in HFH.defaultCC`); return JSON.parse(m[1]); };
  const gl = ["b_g_r", "b_g_p", "b_g_q", "b_g_b"].map((k) => BEST_WHY[k]), share = gl.map((t) => Math.max(...t.rows.map((r) => r.s || 0))), span = (l) => [...new Set([Math.min(...l), Math.max(...l)].map(Math.round))].join(" to "), [p4, p5, p6] = set("counterPct");
  // weak: Wörter, die für sich allein nicht nach dem Club Contest fragen ("how to level up fast", "exercising stages"). solo: Damit ist er gemeint, wenn sonst nichts
  // genannt ist ("how many subs are allowed", "damage formula")
  chunks.push({ kind: "cc", max: 4000, weak: "how it works rules rule explained explanation guide count counts counted counting improve improving higher more high highest boost maximum max level levels match end ends early strong allowed many attempts tries regeln regel ablauf erklärung erklärt zählt zählen gezählt verbessern mehr höher höchster stufe stufen erlaubt versuche funktioniert geht points point stage stages stufe stufen boost rewards reward belohnung belohnungen damage", solo: "substitutions subs sub swaps swap order reihenfolge wechsel allowed erlaubt damage formula formel calculate calculated calculation berechnet berechnung",
    title: "Club Contest: how it works, how the score is counted and how to raise it",
    keys: "club contest cc how it works rules rule explained explanation guide score scores scoring points point count counts counted counting calculate calculated calculation formula raise increase improve improving higher more high highest boost maximum max damage boss stage stages level levels match end ends early strong opponent funktioniert geht substitutions subs sub swaps swap order reihenfolge allowed how many rewards reward attempts tries regeln regel ablauf erklärung erklärt punkte punktzahl zählt zählen gezählt berechnet berechnung formel erhöhen steigern verbessern mehr höher höchster stufe stufen wechsel erlaubt belohnung belohnungen versuche",
    text: `Club Contest (CC): your team plays one match against the boss team of a school. Every Monday another school is up (entry "Club Contest opponent school of the week"). The boss gets stronger from stage 1 to 10.
How the score is counted: every ball contact of your own players adds its value, that is serve, receive, set, spike, block and save (when several players block together, only the one who leads the block counts). Winning a point adds only ${set("pointBonus")}, next to nothing. So the score comes from strong contacts, above all from critical spikes.
Value of one contact = (base stat × skill % + extra power) × (1.5 + Strength in attack or Spirit in defence, only if it is critical) × (1 + Technique) × 2 × specialty counter. Checked with recorded matches. The formula with colours: https://fly-high-hub.pages.dev/#wiki/formula
Length: ${set("duration") / 60} minutes, about 11 rallies. A rally that has started is played to the end. If the opponent leads by ${set("earlyFinish")} points, the match ends at once and the score so far counts. You have ${set("maxSubs")} substitutions, the libero swap is free.
How to raise the score:
- Counter the specialty of the boss: +${p4}/${p5}/${p6} % on every contact with 4/5/6 matching starters (Receive needs 5/6/7). Power beats Receive, Receive beats Quick, Quick beats Block, Block beats Power. It is counted at the kick-off and stays for the whole match, so a cheap starter with the right specialty can leave after rally 1.
- Build the team around one main attacker who gets nearly all sets. In the four best Global teams of the site he makes ${span(share)} % of the score. The others feed him: strong sets, Team Morale, shorter cooldowns, buffs.
- Use a fast device: a slow one plays fewer rallies in the same ${set("duration") / 60} minutes.
- What helps your own team most: the Team Coach (https://fly-high-hub.pages.dev/#cc/ai-coach). The best team from your own cards: CC simulator, "★ Best teams from my inventory" (https://fly-high-hub.pages.dev/#cc/lineup).
How high can it go: fully built, the four best Global teams average ${span(gl.map((t) => t.score))} million in the simulator (${stand}${neu ? `; with the new rules of ${neu.ver} between ${spanne("g").map(mehr).join(" and ")}` : ""}), one per opponent specialty. Real matches vary.
How often and what for: play as often as you like. Your best score of the day opens your own chests (gold and Club Points, from difficulty 7 also Match Records), the best daily scores of all members together open the six club chests of the week. Nobody picks the difficulty, it rises by itself. Numbers: search "Club Contest rewards".` });

  // ---------- 11-tierliste.md und Tierlisten-Test (v3: jede Karte nur mit ihrem eigenen Bestteam) ----------
  const T = grab(page, "HFH.TIER2"); if (T.m !== 3) throw new Error("HFH.TIER2 ist nicht die Tierliste v3");
  const pc = (v) => (Math.round(v * 10) / 10).toFixed(1) + " %", SP = { receive: "Receive", power: "Power", quick: "Quick", block: "Block" };
  const ROLE = { m: "main scorer", s: "plays the whole match", w: "substitute", l: "libero" };
  const RANK = { S: "97 % or more", A: "93–97 %", B: "88–93 %", C: "82–88 %", D: "75–82 %", E: "65–75 %", F: "below 65 %", L: "liberos stand apart" };
  // Hat die Seite seit der Rechnung der Liste neue Bestteams, vergleichen die Prozente noch mit den alten. Die Seite sagt das über der Liste (tl3Since: TL3_BASE =
  // Fassung der Bestteams beim Rechnen, TL3_NEW = seit wann und wie viel stärker die neuen sind, v = für welche Fassungen das gilt), Bot und Web-Chat sagen es mit denselben Angaben.
  const BASE = grab(page, "const TL3_BASE"), NEU = grab(page, "const TL3_NEW"), join = (l, w) => (l.length > 1 ? `${l.slice(0, -1).join(", ")} ${w} ${l[l.length - 1]}` : l[0]);
  const fassung = (k) => { const m = page.match(new RegExp(`\\b${k}: \\{name: "[^"]*", v: (\\d+)`)); if (!m) throw new Error(`cc/index.html: Fassung von ${k} fehlt in FIXED`); return +m[1]; };
  const since = {};
  for (const reg of ["gl", "jp"]) {
    const neu = Object.keys(BASE[reg]).filter((k) => fassung(k) !== BASE[reg][k]), N = NEU[reg]; if (!neu.length) continue;
    if (!N || neu.some((k) => fassung(k) !== N.v[k])) throw new Error(`cc/index.html: ${neu.join(", ")} ist neuer als die Tierliste, TL3_NEW.${reg} ${N ? "gehört zu anderen Fassungen" : "fehlt"} (seit wann, wie viel stärker, für welche Fassungen)`);
    const rated = new Set(T[reg].map((x) => +x.id)), named = new Set(neu.flatMap((k) => BEST_WHY[k].rows.map((r) => r.n))), opp = neu.map((k) => BEST_WHY[k].opp);
    const miss = [...byId.values()].filter((x) => ["SP", "UR", "SSR", "SR"].includes(x.rarity) && named.has(nm(x.id)) && !rated.has(x.id)).map((x) => x.id), names = miss.map(nm);
    since[reg] = {
      date: N.date, from: N.from, to: N.to, opp, miss,
      de: `${reg === "jp" ? "JP" : "Global"}${opp.length < 4 ? ` gegen ${join(opp, "und")}` : ""} ${N.from} bis ${N.to} % stärker${miss.length ? `, darin noch ohne Wert in der Liste: ${join(names, "und")}` : ""}`,
      en: `Only for the tier list: its ${reg === "jp" ? "Japan" : "Global"} percentages still compare with older best teams. The site already has newer ones against ${join(opp, "and")}, ${N.from} to ${N.to} % stronger. Against those the percentages would be lower, the order of the cards remains a good guide.${miss.length ? ` In the new teams, but not in the list yet: ${join(names, "and")}.` : ""}`,
      kurz: `The ${reg === "jp" ? "JP" : "Global"} percentages compare with the best teams before ${N.date}, today's are ${N.from} to ${N.to} % stronger.`,
    };
  }
  const per = {}; // id -> [{reg, x, rk}], rk = Platz innerhalb der Stufe ("C #2" las das Modell als zweiter Platz in ganz Global)
  for (const reg of ["gl", "jp"]) { const L = T[reg] || []; for (const t of "SABCDEFL") L.filter((x) => x.t === t).forEach((x, i) => (per[x.id] = per[x.id] || []).push({ reg, x, rk: i + 1 })); }
  for (const [id, list] of Object.entries(per)) {
    const c = byId.get(+id); if (!c) continue;
    const L = [`CC tier list (v3, ${T.date}, simulator ${T.ver}) of ${nm(id)} (${c.rarity} ${c.pos}): ` + list.map(({ reg, x, rk }) => `${reg === "jp" ? "JP" : "Global"} ${x.t === "L" ? `#${rk} of the liberos` : `rank ${x.t} (#${rk} inside rank ${x.t})`}, own best team ${pc(x.v)} of the best team`).join("; ") + ".",
      "How he is rated: per opponent the team search built a whole team AROUND him (he plays the whole match; the other slots may take any strong card, his school mates and bond partners, with subs, libero, bench, giving the first rally away). His value = that team's score in % of the site's best team (1000 paired matches), averaged over the four opponents. He is NEVER rated by being swapped into a best team ('only put in' below is shown only to see what the own team adds)." + list.map(({ reg }) => (since[reg] ? " " + since[reg].kurz : "")).join("")];
    for (const { reg, x } of list) {
      const R = reg === "jp" ? "JP" : "Global";
      L.push(`${R} per opponent: ` + Object.entries(x.per).map(([k, p]) => `vs ${SP[k]} ${pc(p[0])} (${ROLE[p[1]]}${p[2] != null && p[1] !== "l" ? `, adds ${pc(p[2])} over an N card on his slot` : ""}, ${pc(p[3])} of the score; only put into the best team: ${p[4] != null ? pc(p[4]) : "–"})`).join("; ") + ".");
      const t = x.team, sub = t.s.some((q, i) => q !== t.e[i]);
      L.push(`${R} own best team (vs ${SP[x.best]}, ${pc(x.per[x.best][0])}): ${sub ? "start" : "court"} ${t.s.map(nm).join(", ")}${sub ? `; after the subs ${t.e.map(nm).join(", ")}` : ""}; libero ${t.li ? nm(t.li) + " for " + t.lf : "none"}${(t.bench || []).length ? `; bench ${t.bench.map(nm).join(", ")}` : ""}; main scorer ${nm(t.main)}.`);
      if (x.spot != null && x.v - x.spot >= 1) L.push(`${R}: only put on his best slot of the best team he would reach ${pc(x.spot)}; his own team gets ${pc(x.v - x.spot)} more.`);
    }
    const r = REL.get(+id) || {};
    if (!list.some((x) => x.reg === "gl")) L.push(`No Global rank: he was not on Global when the list was made. ${r.gl ? `Global release: ${r.gl}` : r.glEst ? `Not on Global yet, estimated ≈ ${r.glEst}` : "No Global date yet"}. What he brings there: "CC value for Global: ${nm(id)}".`);
    L.push(`Ranks: S ${RANK.S}, A ${RANK.A}, B ${RANK.B}, C ${RANK.C}, D ${RANK.D}, E ${RANK.E}, F ${RANK.F} of the best team (own best team, average of the four opponents). To test him (upgrades, numbers, why) use own_team_of = ${nm(id)}.`);
    chunks.push({ kind: "tiertest", title: `${nm(id)} CC tier test`, keys: `${nm(id)} cc tier list test rank why ranked ranking warum own best team ${c.pos}`.toLowerCase(), text: L.join("\n") });
  }
  chunks.push({ kind: "tiertest", title: "How the CC tier list rates cards (own best team)", keys: "cc tier list how rated method own best team swap tier test ranking why",
    text: `The CC tier list (v3, ${T.date}) rates every card from SR up ONLY by his own best team: the team search builds a team around him per opponent (Receive, Power, Quick, Block), he plays the whole match, and his value is that team's score in % of the best team (average of the four, 1000 paired matches per value). Ranks: S ${RANK.S}, A ${RANK.A}, B ${RANK.B}, C ${RANK.C}, D ${RANK.D}, E ${RANK.E}, F ${RANK.F}. Liberos have their own row (the libero hardly changes the CC score). A card is never rated by being swapped into one of the site's best teams.${Object.values(since).map((x) => " " + x.en).join("")}` });
  const D = (v) => (Math.round(v * 10) / 10).toFixed(1).replace(".", ",") + " %";
  const ROLLE = { m: "H", s: "M", w: "W", l: "Li" };
  const GER = { receive: "Receive", power: "Power", quick: "Quick", block: "Block" };
  const cut = (T.cut || []).filter((c) => c[1] > -1e6), md = [];
  md.push(`# Tierliste (CC) v3 vom ${T.date}, Simulator ${T.ver}${G.old(T.ver) ? ", vor den neuen Regeln" : ""}`, "",
    "Quelle: Tab \"Tierlist\" im CC-Simulator (https://fly-high-hub.pages.dev/#cc). Jeder Charakter ab SR wird NUR mit seinem EIGENEN Bestteam bewertet: Die Teamsuche baut gegen jeden der vier Gegner (Receive, Power, Quick, Block) ein ganzes Team um ihn herum (er spielt das ganze Match). Wert = Score dieses Teams in % des besten Teams der Seite, Mittel der vier Gegner (je 1000 gepaarte Matches).",
    "NIE einen Charakter bewerten, indem man ihn nur in ein Meta-Bestteam tauscht. Für Details, Zahlen je Gegner und die Aufstellung seines eigenen Teams: search_wiki \"<Name> cc tier test\" bzw. own_team_of.",
    "Jeder Spieler darf nur einmal ins Team: Zwei Karten derselben Person (z. B. Korai UR und Korai Winter Sports) können nicht zusammen spielen, deshalb liegen schwächere Zweitkarten von Hauptangreifern weit unten.",
    "Ränge (eigenes Bestteam in % des besten Teams): " + cut.map((c) => `${c[0]} ab ${c[1]} %`).join(", ") + ", F darunter. Liberos stehen in einer eigenen Reihe (der Libero ändert den CC-Score kaum).", ...(Object.keys(since).length ? [`Nur für diese Tierliste: Ihre Prozente vergleichen noch mit älteren Bestteams. In 10-beste-teams.md stehen schon die neuen (${Object.values(since).map((x) => x.de).join("; ")}). Gegen sie wären die Prozente niedriger, die Reihenfolge der Karten bleibt ein guter Anhaltspunkt.`] : []), "");
  md.push("Zeilen: Name (Seltenheit Position) Wert · Rolle im eigenen Team · stärkster Gegner. Rollen: H Hauptangreifer, M spielt das ganze Match, W Wechselspieler, Li Libero.", "");
  for (const reg of ["gl", "jp"]) {
    md.push(`## ${reg === "jp" ? "JP (alle Charaktere)" : "Global"}`);
    for (const t of "SABCDEFL") {
      const L = (T[reg] || []).filter((x) => x.t === t && byId.has(+x.id)); if (!L.length) continue;
      md.push(`### ${t === "L" ? "Liberos" : "Rang " + t}`);
      for (const x of L) { const c = byId.get(+x.id); md.push(`- ${nm(x.id)} (${c.rarity} ${c.pos}) ${D(x.v)} · ${ROLLE[x.role] || x.role} · ${GER[x.best] || x.best}`); }
    }
    md.push("");
  }
  const tier = md.join("\n") + "\n";

  // ---------- Potential-Guide: ein Eintrag je Charakter (statt der ganzen Liste im Prompt) ----------
  const STAT = { AtkTech: "ATK Technique", DefTech: "DEF Technique", PowerPct: "Power %", PowerFlat: "Power flat", QuickPct: "Quick %", QuickFlat: "Quick flat",
    SetPct: "Set %", SetFlat: "Set flat", ServePct: "Serve %", ServeFlat: "Serve flat", BlockPct: "Block %", BlockFlat: "Block flat", ReceivePct: "Receive %",
    ReceiveFlat: "Receive flat", SavePct: "Save %", SaveFlat: "Save flat" };
  const st = (k) => STAT[k] || k || "any";
  const build = (b) => {
    const two = (P.groups[b.two] || []).find((x) => x !== b.s4), subs = (b.subs || []).filter((x) => x[1] > 0.01).map((x) => st(x[0])).join(" > ");
    return `4x ${b.s4} + 2x ${two || b.s4} (any other ${b.two} set works the same) · main stats: I ${st(b.I)}, II ${st(b.II)}, IV ${st(b.IV)}, VI ${st(b.VI)}${subs ? ` · substats in order of value: ${subs}` : " · substats: none makes a measurable difference"}`;
  };
  // gegen das Empfohlene gerechnet; lag etwas anderes davor, war es kein sicherer Vorsprung und seine Rolle entschied (tools/pot/rolle.cjs)
  const alts = (p, list, label, slot) => (list && list.length > 1 ? `${label} ${list.slice(1).map(([k, v]) => [st(k), +(v - list[0][1]).toFixed(2)]).map(([k, v]) => `${k} ${v > 0 ? "+" : ""}${v} %${v > 0 ? ` (no reliable lead${(p.rl || []).includes(slot) ? ", so his role decides" : ""})` : ""}`).join(", ")}` : "");
  for (const p of P.chars) {
    const L = [`Best CC potentials of ${nm(p.id)} (${p.rar} ${p.pos}; CC potential guide of the Fly High Hub, ${P.date}, simulator ${P.ver}, all pieces +12, page #cc/potentials/${p.id}):`,
      `- From R4: ${build(p.b.r4)}`];
    if (p.b.r2) L.push(`- With R2 or R3 only: ${build(p.b.r2)}`);
    if (p.b.r0) L.push(`- Below R2: ${build(p.b.r0)}`);
    if (!p.b.r2 !== !p.b.r0) L.push(`- ${p.b.r2 ? "Below R2" : "With R2 or R3 only"}: the same build as from R4.`);
    if (!p.b.r2 && !p.b.r0) L.push("- The same build is best at lower resonance too.");
    const other = [alts(p, p.f4, "other 4-sets:", "s4"), alts(p, p.f2, "other 2-set groups:", "two"), alts(p, p.fII, "slot II:", "II"), alts(p, p.fIV, "slot IV:", "IV"), alts(p, p.fVI, "slot VI:", "VI")].filter(Boolean);
    if (other.length) L.push(`- What another choice costs (his own value): ${other.join("; ")}.`);
    if ((p.x || []).includes("aw")) L.push("- Awareness brings him nothing.");
    if ((p.x || []).includes("rf")) L.push("- Reflex brings him nothing.");
    for (const [lv, lab] of [["all", ""], ["r4", "from R4: "], ["r2", "R2 to R3: "], ["r0", "below R2: "]]) if (p.tip && p.tip[lv]) L.push(`- Tip ${lab}${p.tip[lv][1]}`);
    const g = p.b.r4, two = (P.groups[g.two] || []).find((x) => x !== g.s4) || g.s4;
    chunks.push({ kind: "cc-pot", id: p.id, title: `CC potentials: ${nm(p.id)}`, build: { s4: g.s4, s2: two, I: g.I, II: g.II, IV: g.IV, VI: g.VI, subs: (g.subs || []).filter((x) => x[1] > 0.01).map((x) => x[0]) },
      keys: `${nm(p.id)} cc club contest potential potentials potential guide best build set main stat substats 4-set 2-set`.toLowerCase(), text: L.join("\n") });
  }
  if (chunks.filter((x) => x.kind === "cc-pot").length < 160) throw new Error("zu wenige CC-Potentials");

  // ---------- Potential-Guide "Warum?" ----------
  const PW = c.HFH.POT_WHY;
  chunks.push({ kind: "cc-potwhy", id: 0, max: 4000, title: "CC potential guide: how the \"Why?\" is calculated",
    keys: "cc potential guide why maths formula crit strength awareness reflex spirit technique threshold resonance r2 r4 without",
    text: `How the "Why?" of the CC potential guide (${PW.ver}, ${PW.date}) is calculated, from the game's formulas, not from match statistics:\n` + PW.intro[1] });
  for (const p of P.chars) {
    const why = PW.chars[p.id]; if (!why) continue;
    chunks.push({ kind: "cc-potwhy", id: p.id, max: 6000, title: `CC potentials why: ${nm(p.id)}`,
      keys: `${nm(p.id)} cc potential potentials why reason strength awareness r2 r4 resonance without low level`.toLowerCase(),
      text: `Why these CC potentials for ${nm(p.id)} (role ${p.r}; from the maths and his skills, his own values in a neutral team; numbers = gain on the value of all his actions). Guide build: ${build(p.b.r4)}.\n` + why.map((x) => "- " + x[2]).join("\n") });
  }
  const best = (reg, k) => grab(page, `BEST_B_${reg.toUpperCase()}_${k.toUpperCase()}`);

  // ---------- SSR, SR und R in den heutigen Bestteams und die SSR-Memories dort (für fest/16-ssr-cc.md) ----------
  // Von Hand geschrieben waren diese Sätze nach jeder Teamsuche falsch, darum kommen sie aus den Aufstellungen.
  const inTeam = {}, worn = {}, mem = new Map(c.HFH_RAW.memories.map((m) => [m.id, m]));
  let teamCount = 0;
  for (const [reg, regName] of [["g", "Global"], ["jp", "JP"]]) for (const [o, opp] of [["r", "Receive"], ["p", "Power"], ["q", "Quick"], ["b", "Block"]]) {
    const t = best(reg, o), subs = t.subs || [], where = `${regName} gegen ${opp}`; teamCount++;
    const role = (id, slot) => {
      const out = subs.find((x) => x.out === id), into = subs.find((x) => x.in === id);
      if (slot === "L") return `Libero`;
      if (slot) return `startet auf Position ${slot}, ${out ? `geht nach Ballwechsel ${out.afterRally} raus` : "bleibt das ganze Match"}`;
      if (!into) return "nur auf der Bank";
      return `kommt nach Ballwechsel ${into.afterRally} rein${out && out.afterRally > into.afterRally ? ` und geht nach Ballwechsel ${out.afterRally} wieder raus` : ""}`;
    };
    for (const [slot, q] of [...Object.entries(t.slots), ["L", t.libero], ...(t.bench || []).map((x) => ["", x])]) {
      if (!q) continue;
      const card = byId.get(+q.id), m = q.memory && mem.get(q.memory.id);
      if (["SSR", "SR", "R", "N"].includes(card.rarity)) (inTeam[q.id] = inTeam[q.id] || []).push(`${where}: ${role(q.id, slot)}`);
      if (m && m.rarity === "SSR") { const w = worn[m.id] = worn[m.id] || { teams: new Set(), by: new Set() }; w.teams.add(where); w.by.add(nm(q.id)); }
    }
  }
  const order = { SSR: 0, SR: 1, R: 2, N: 3 };
  const lower = `## SSR, SR und R in den heutigen besten CC-Teams (Simulator ${version})\n` +
    Object.keys(inTeam).sort((a, b) => order[byId.get(+a).rarity] - order[byId.get(+b).rarity] || inTeam[b].length - inTeam[a].length)
      .map((id) => `- ${nm(id)} (${byId.get(+id).rarity} ${byId.get(+id).pos}): ${inTeam[id].join("; ")}`).join("\n") +
    `\nAlle anderen SSR stehen in keinem der ${teamCount} besten Teams.\n\n## SSR-Memories in den heutigen besten CC-Teams\n` +
    Object.entries(worn).sort((a, b) => b[1].teams.size - a[1].teams.size)
      .map(([id, w]) => `- ${mem.get(+id).name.replace(/[^:]*$/, title)} (${mem.get(+id).pos}): in ${w.teams.size} von ${teamCount} Teams, auf ${[...w.by].join(", ")}`).join("\n");
  const jpRank = (id) => { const x = (per[id] || []).find((q) => q.reg === "jp"); return x ? `${x.x.t === "L" ? "Libero" : x.x.t}${x.x.t === "L" ? ` Platz ${x.rk}` : ""} (${D(x.x.v)})` : ""; };
  // der Zusatz für einen Text über das Bestteam key ("b_g_r"): womit seine Punkte gemessen sind und was die neuen Regeln daran ändern
  const gemessen = (key) => `${stand}${neu && neu.d[key] != null ? `, new rules since: ${mehr(neu.d[key])}` : ""}`;
  return { version, stand, gemessen, teams, tier, chunks, best, why: BEST_WHY, potSets: grab(page, "HFH.POTSET_TXT"), lower, jpRank, tierData: T, since, dates: { tier: T.date, pot: P.date } };
};
module.exports.grab = grab;
