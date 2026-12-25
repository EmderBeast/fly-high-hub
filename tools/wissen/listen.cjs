// Vollständige Listen nach Wirkung und nach Position (23.12.2026): „Welche Karten senken den Block des Gegners?“, „Wer heilt Ausdauer?“, „Welche
// SP-Außenangreifer gibt es?“. Die Suche findet zu so einer Frage nur einzelne Karten, und der Bot hielt die ersten fünf Treffer für alle. Hier
// steht je Frage ein Eintrag mit allen Karten, gebaut aus den Skilltexten und Daten. Neue Karten kommen von selbst dazu.
//
// Ein Skilltext wird in Teilsätze zerlegt (Zeilenumbruch, Punkt, Semikolon), jede Liste wählt ihre Teilsätze mit einer Regel. Wo die Regel falsch
// liegt, steht die Ausnahme mit Karte und Skill in der Liste selbst (not = gehört nicht hinein, also = fehlt).
"use strict";
const RAR = ["SP", "UR", "SSR", "SR", "R", "N"];
const { POS, POSKEY, later: day } = require("./rang.cjs");

// release = Release-Plan je Karte (id -> { gl, jp, glEst }), made = Stand der Daten
module.exports = ({ D, release, made, title, fill, card, note, order, notGl }) => {
  const out = [];
  const checked = new Map(note.all().filter((n) => !n.open).map((n) => [`${n.id} ${n.part}`, n.text]));
  // Ein Eintrag darf höchstens 9000 Zeichen haben, die Suche zeigt zusammen 16.000: lange Listen in zwei Teilen (SP und UR, dann der Rest). Sind die SP und UR
  // allein zu lang, wird in der Mitte geteilt
  const add = (t, intro, lines, keys) => {
    if (!lines.length) throw new Error("Liste ohne Karten: " + t);
    const put = (name, l, more) => {
      const text = `${intro}${more}${l.some((x) => x.includes("→ In the game")) ? " \"→ In the game\" was checked and beats the skill text." : ""}${l.some((x) => x.includes("→ Game data")) ? " \"→ Game data\" beats the skill text, but was not tested in a match yet: say so." : ""}${l.some((x) => x.includes("Global from ")) ? " \"Global from\" a day after today = not out in Global yet." : ""}${l.some((x) => x.includes("Global ≈")) ? " Global ≈ date: not out in Global yet, no fixed day, this is the estimate." : ""}\n${l.join("\n")}`;
      if (text.length > 9000) throw new Error(`Liste zu lang (${text.length} Zeichen): ${name}`);
      out.push({ kind: "list", max: 9000, title: `List: ${name}`, keys: `${t} ${keys} list liste`.toLowerCase(), text });
    };
    if (intro.length + lines.join("\n").length < 8800) return put(t, lines, "");
    let top = lines.filter((x) => /^- [^:]*\((SP|UR)[,)]/.test(x) && !/^- (Bond|Memory|Coach) /.test(x)), low = lines.filter((x) => !top.includes(x)), what = ["SP and UR cards", "SSR, SR and R cards, bonds, memories and coaches"];
    if (intro.length + top.join("\n").length > 8600) {
      let n = 0, len = 0; while (len < lines.join("\n").length / 2) len += lines[n++].length + 1;
      top = lines.slice(0, n); low = lines.slice(n); what = ["the first half, sorted by rarity", "the second half, down to bonds, memories and coaches"];
    }
    // (im Titel ohne „SP and UR“, sonst fände „Welche SP gibt es?“ diese Teile statt der Liste aller SP)
    put(`${t} · part 1 of 2`, top, ` Part 1 of 2: ${what[0]}.`); put(`${t} · part 2 of 2`, low, ` Part 2 of 2: ${what[1]}.`);
  };
  // Wann es die Karte in Global gibt: bei SP und UR hängt die Antwort daran, die anderen gibt es in beiden Fassungen
  const when = (id) => { const r = release.get(id) || {}; return r.gl ? `, Global ${r.gl > made ? "from " : ""}${r.gl}` : r.jp ? `, Japan ${r.jp}, Global ≈ ${r.glEst}` : ""; };
  const who = (c) => `${title(c.name)} (${c.rarity}${when(c.id)})`;
  // Für die Übersichten mit vielen Namen: ein Datum nur hinter Karten, die es am Stand der Daten noch nicht in beiden Fassungen gab. Ein Bond geht erst mit seiner letzten Karte
  const later = (id) => day(release.get(id) || {}, made), last = (ids) => ids.map((id) => release.get(id)).filter((r) => r && day(r, made)).sort((a, b) => ((a.gl || a.glEst) < (b.gl || b.glEst) ? 1 : -1))[0], LATER = " A date behind a card = the day it comes out in that version; cards without a date are out in Global and Japan.";
  const byId = new Map(D.characters.map((c) => [c.id, c]));
  const chars = order([...byId.keys()]).map((id) => byId.get(id)).sort((a, b) => RAR.indexOf(a.rarity) - RAR.indexOf(b.rarity));
  // Lange Sätze: ab dem Anfang, oder mit focus so, dass die gesuchte Stelle zu sehen ist
  // focus: worum es in der Liste geht, das muss im gekürzten Satz stehen; bei mehreren zählt der erste, der vorkommt
  const short = (s, n, focus) => {
    if (s.length <= n) return s;
    const m = [focus].flat().reduce((x, re) => x || (re && re.exec(s)), null), from = m && m.index + m[0].length > n - 5 ? Math.max(0, Math.min(m.index - Math.round(n / 2), s.length - n)) : 0;
    const t = from ? `… ${s.slice(from).replace(/^\S*\s+/, "")}` : s;
    return t.length > n + 2 ? `${t.slice(0, n).replace(/\s+\S*$/, "")} …` : t;
  };
  // Der eigene Name im Text wird zu he/his: kürzer, und die Regeln sehen, wessen Wert sich ändert
  const own = (c, s) => {
    const base = c.name.replace(/\s*\([^)]*\)$/, "");
    s = s.replace(/ŌMIMI/g, "OMIMI");
    // einzelne Namensteile nicht in Skillnamen (KEI'S RETORT, IMMOVABLE HIRUGAMI)
    for (const n of new Set([c.name, base, ...base.split(" ").reverse()])) if (n.length > 2) {
      const N = `(?<![A-Z(]|[A-Z]{2} )${n.replace(/[()]/g, "\\$&")}`;
      s = s.replace(new RegExp(`${N}['’](s\\b|(?=\\s))`, "g"), "his").replace(new RegExp(`${N}(?!['’]?[A-Z]| [A-Z]{2})`, "g"), "he");
    }
    s = s.replace(/\b(by|of|with|to|from|for|than) he\b/g, "$1 him");
    return s.replace(/^\[L[Vv][^\]]*\]:\s*/, "").trim();
  };
  const cut = (s) => String(s).replace(/\\n/g, "\n").split(/\n+|(?<=[.;])\s+/).filter((x) => x.trim());
  const parts = chars.flatMap((c) => Object.entries(c.skills || {}).flatMap(([k, sk]) => (sk ? cut(fill(String(sk.desc || "").replace(/\\n/g, "\n"), sk.params)).map((s) => ({ c, k, s: own(c, s) })) : [])));
  const others = [
    ...D.bonds.map((b) => ({ id: `B${b.id}`, when: day(last(b.chars) || {}, made), who: `Bond ${b.name} (${b.chars.map(card).join(" + ")})`, txt: fill(b.desc, b.params) })),
    ...D.memories.map((m) => ({ id: `M${m.id}`, when: later(m.id % 10000), who: `Memory ${m.name} (${[m.rarity, m.pos].filter(Boolean).join(" ")})`, txt: fill(m.desc, m.params) })),
    ...D.coaches.map((c) => ({ id: `C${c.id}`, when: "", who: `Coach ${c.name}`, txt: fill(c.desc, c.params) })),
  ];
  // Was im Spiel anders ist als im Skilltext (note, aus wiki/lib/herkunft.js) steht hinter der Zeile, wenn der Hinweis um das Thema der Liste geht (about) oder
  // keinen Wert nennt und damit für den ganzen Skill gilt. Hinweise zu einem anderen Teil desselben Skills bleiben weg
  const VALUE = /Awareness|Reflex|Strength|Spirit|Technique|(Basic|Base) Stats|(Power|Quick) (ATK|Attack)|Receive|Save|Block|\bSet\b|Serve|Stamina|cooldown|Morale|Critical|PERFECT|debuff/i;
  const hint = (n, about) => (n && (about.test(n) || !VALUE.test(n)) ? short(n.replace(" (this beats the text)", ""), 250) : "");
  // Zeilen einer Liste: je Karte und Skill eine Zeile mit allen passenden Teilsätzen
  const pick = (test, { max = 240, not = [], also = {}, only = {}, rest = true, focus, about = focus || /./ } = {}) => {
    const at = new Map(), seen = new Set(); let last = "";
    for (const { c, k, s } of parts) {
      const key = `${c.id} ${k}`, yes = not.includes(key) ? (seen.add(key), false) : only[key] ? s.includes(only[key]) && !!seen.add(key) : (also[key] && s.includes(also[key]) && !!seen.add(key)) || test(s, last === key);
      if (yes) at.set(key, { c, k, s: [...((at.get(key) || {}).s || []), s] });
      last = yes ? key : last === key ? "" : last;
    }
    const lines = [...at.values()].map(({ c, k, s }) => `- ${who(c)}, ${k}: ${short(s.join(" "), max, focus)}${hint(note.player(c.id, k), about)}`);
    lines.ids = [...at.keys()];
    if (rest) for (const o of others) { if (not.includes(o.id)) { seen.add(o.id); continue; } let was = false; const s = cut(o.txt).filter((x) => (was = !!(test(x, was) || (also[o.id] && x.includes(also[o.id]) && seen.add(o.id))))); if (s.length) { lines.push(`- ${o.who}${o.when}: ${short(s.join(" "), max, focus)}${/^[BM]/.test(o.id) ? hint(note[o.id[0] === "B" ? "bond" : "memory"](o.id.slice(1)), about) : ""}`); lines.ids.push(o.id); } }
    for (const key of [...not, ...Object.keys(also), ...Object.keys(only)]) if (!seen.has(key)) throw new Error(`listen.cjs: Ausnahme ${key} trifft nichts mehr`);
    return lines;
  };

  // ---------- Gegner schwächen ----------
  const OPP = /opponent|opposing|enemy|both sides' players|both sides of the court/i;
  const DOWN = /\breduc|decreas|\bdrops?\b|\blower|fewer|cannot|will not|increas\w* the cooldown|\bappl(y|ies)\b|forced out|prevents|\[Enrage\]|\[Weaken\]|gains? \[Tense\]|(players?|opponent|spiker|blocker|receiver|they)s? (on [^.;]{0,40} )?(all )?(gains?|receives?|start the match with) \d+ stack/i;
  const hit = (s) => OPP.test(s) && DOWN.test(s);
  const SPIKE = /(Power ?\/ ?Quick|Power (ATK|Attack)|Quick ATK|spike['’]s power|spike power|next Spike|spiker gains)/i, STAM = /stamina/i;
  const isBlock = (s) => hit(s) && /(Block|blocking) (stat|power)|blocker's Block|blocks will not|blocker gains|blockers and receivers have their power/i.test(s) && !/reduces (the )?opponent.{0,3}s? (spiker|spike)|\[Enrage\]|stat from your blockers/i.test(s);
  const isRec = (s) => hit(s) && /Receive (stat|power)|players' Receive by|blockers and receivers have their power|receives the ball decrease/i.test(s) && !/this receive.s power increases/i.test(s);
  const isStam = (s) => hit(s) && STAM.test(s) && /reduc|decreas/i.test(s) && !/Power\/Quick|less than|drops below/i.test(s);
  const isSpike = (s) => hit(s) && !isBlock(s) && !isRec(s) && !isStam(s) && (SPIKE.test(s) || /\[Enrage\]|"Enrage"|\[Disruption\]/.test(s)) && !/his spike power increases|cooldown/i.test(s);
  const DEB = "debuff debuffs apply applies inflict inflicts down weaken weakens lower lowers reduce reduces reduction decrease cut stat stats power opponent opponents enemy gegner gegners schwächen schwächt senken senkt";
  const down = {
    block: pick(isBlock, { about: /Block/i, also: { "1203 S1": "Block stat", "2710 R2": "MISREAD" }, not: ["2605 S3"] }), receive: pick(isRec, { about: /Receive|Save/i }), spike: pick(isSpike, { about: /spike|Power|Quick|Enrage|Pressure/i, also: { "5003 S4": "less Strength" } }), stamina: pick(isStam, { max: 200, also: { "1507 S1": "Stamina consumption" }, focus: /[Ss]tamina/ }),
    other: pick((s) => hit(s) && !isBlock(s) && !isRec(s) && !isSpike(s) && !isStam(s), {
      also: { "5004 S1": "[Tense]", "5004 S3": "[Tense]", "6102 S4": "their Ultimate", "1601 S2": "cannot cast", B1244: "[Tranquil]", B1259: "Basic Stats decrease" }, only: { "5702 R2": "loses 40 Team Morale" }, not: ["5505 S2", "5004 S2", "5004 S4", "2606 R4", "2710 R2"] }),
  };
  // Übersicht mit allen Namen und dem, was das Spiel als Debuff zählt (daten/debuff-marke.json)
  const oname = Object.fromEntries(others.filter((o) => o.id).map((o) => [o.id, o.who.replace(/ \((?!Practice|Kitagawa)[^()]*( \+ |WS|MB|\bS\b|OP|Li)[^]*$/, "")]));
  const label = (ids) => { const m = new Map(); for (const id of ids) { const [c, k] = id.split(" "); if (!k) { const w = others.find((o) => o.id === id).when; m.set(id, [oname[id] + (w && ` (${w.slice(2)})`)]); continue; } if (!m.has(c)) m.set(c, [`${title(byId.get(+c).name)} (${byId.get(+c).rarity}${later(+c)})`]); m.get(c).push(k); } return [...m.values()].map(([n, ...k]) => (k.length ? `${n} ${k.join(", ")}` : n)).join("; "); };
  const MARK = require("./daten/debuff-marke.json"), cards = (k) => [...(MARK[k] || []), ...((MARK.bonds || {})[k] || []).map((x) => `B${x}`), ...((MARK.memories || {})[k] || []).map((x) => `M${x}`)];
  for (const id of ["both", "gl", "jp", "none"].flatMap(cards)) if (!/^[BM]/.test(id) ? !parts.some((x) => `${x.c.id} ${x.k}` === id) : !oname[id]) throw new Error(`daten/debuff-marke.json: ${id} gibt es nicht`);
  // Neue Karten stehen auf einer eigenen Zeile, bis ihre Marke aus der Spieltabelle in debuff-marke.json steht: Der Bau läuft weiter, behauptet aber nichts (listen-test.mjs schlägt an)
  const marked = new Set(["both", "gl", "jp", "none"].flatMap(cards)), fresh = [...new Set(Object.values(down).flatMap((l) => l.ids))].filter((id) => !marked.has(id));
  // "Which cards give a debuff that is actually labelled as a debuff?": Skills mit dem Schild [Apply Debuff] oder [Debuff] und alle, deren Text die Wirkung auf den
  // Gegner mit Namen einen Debuff nennt ("[Enrage] Debuff")
  const weak = new Set(Object.values(down).flatMap((l) => l.ids)), byName = new Map(), tagged = parts.filter(({ c, k }) => weak.has(`${c.id} ${k}`) && ((c.skills[k] || {}).tags || []).some((t) => /^(Apply )?Debuff$/.test(t))).map(({ c, k }) => `${c.id} ${k}`);
  for (const [id, txt] of [...parts.map((x) => [`${x.c.id} ${x.k}`, x.s]), ...others.map((o) => [o.id, o.txt])]) for (const m of weak.has(id) ? txt.matchAll(/[["“]([A-Z][\w '’-]{2,30})[\]"”]\s+debuff/gi) : []) {
    const n = m[1][0].toUpperCase() + m[1].slice(1).toLowerCase(); byName.set(n, (byName.get(n) || new Set()).add(id));
  }
  add("who gives the opponent debuffs: all cards by effect (overview)", `Every card, bond and memory that weakens the opponent, names only.${LATER} What exactly each one does is in the list of its effect (search "who lowers the opponent's block", "… receive", "who weakens the opponent's spikers", "who drains the opponent's stamina", "other debuffs on the opponent").`,
    [`- Block down: ${label(down.block.ids)}.`, `- Receive down: ${label(down.receive.ids)}.`, `- Spikes down: ${label(down.spike.ids)}.`, `- Stamina drained: ${label(down.stamina.ids)}.`, `- Awareness, Strength, Basic Stats, cooldowns, Ultimates, Team Morale: ${label(down.other.ids)}.`,
      `Labelled as a debuff by the game itself: these are two groups, always name both. Group 1, with the skill tag [Apply Debuff] or [Debuff]: ${label([...new Set(tagged)])}. Group 2, with the name of the debuff in the text: ${[...byName].sort((x, y) => y[1].size - x[1].size).map(([n, ids]) => `[${n}] ${label(ids)}`).join(". ")}.`,
      "Some skills and memories ask whether an opponent \"has a debuff\". By the game tables everything above counts for that, except:", `- counts only in Global: ${label(cards("gl"))}.`, `- counts only in Japan: ${label(cards("jp"))}.`, `- counts in neither version: ${label(cards("none"))}.`, ...(fresh.length ? [`- not checked yet: ${label(fresh)}.`] : [])],
    `${DEB} debuffer debuffers counts count effect effects apply applies labelled labeled label named called name genannt heißt bezeichnet overview übersicht`);
  // Was alle Grundwerte des Gegners senkt oder den Wert seines Ballkontakts, senkt auch Block, Receive und Angriff
  const wide = pick((s) => hit(s) && /(Basic|Base) Stats|tag-related stats|corresponding ball contact/i.test(s), { also: { "5004 S1": "[Tense]", "5004 S3": "[Tense]", B1259: "Basic Stats decrease" }, not: ["5004 S4"] }).ids;
  const AND = (x) => `Lowers all Basic Stats or the stat of every touch, so ${x} too: ${label(wide)}. What exactly is in the list "other debuffs on the opponent".`;
  add("who lowers the opponent's block (cards that weaken opposing blockers)", "Every skill, resonance, bond and memory that weakens the opponent's blockers. Spikes and dumps that no block can stop have their own list.",
    [...down.block, AND("Block")], `${DEB} blocks blocker blocking break through wall blocker brechen`);
  add("who lowers the opponent's receive (cards that weaken opposing receivers)", "Every skill, resonance, bond and memory that weakens the opponent's receivers.",
    [...down.receive, AND("Receive")], `${DEB} receivers receiver back row save annahme annehmer`);
  add("who weakens the opponent's spikers (Enrage, Pressure, Disruption, less Power or Quick Attack)", "Every skill, resonance, bond and memory that weakens the opponent's spikes. [Enrage] is Power and Quick Attack -10 %.",
    [...down.spike, AND("Power and Quick Attack")], `${DEB} spike spiker attack angriff angreifer`);
  add("other debuffs on the opponent: Awareness, Strength, Basic Stats, cooldowns, Ultimates, Team Morale", "Every skill, resonance, bond and memory that hurts the opponent in another way than block, receive, spike or stamina (those have their own lists).",
    down.other, `${DEB} reflex cooldown cooldowns ultimate ult ults silence block ultimates tense tranquil lock down germaphobe impatient`);

  // ---------- Ausdauer ----------
  const TEAM = /teammate|your (side['’]s |team['’]s |on-court )?players?|players? on your side|that player|scoring player|player with|players with|the spiker|the receiving player|all players in/i;
  const back = (s) => STAM.test(s) && /recover|restor/i.test(s) && !/condition modified/i.test(s);
  const heals = (s) => back(s) && TEAM.test(s) && !/, (he|ARAN|HOSHIUMI) recovers|to the equipper/i.test(s);
  const saves = (s) => STAM.test(s) && !hit(s) && /your side|teammates/i.test(s) && /(reduc\w*|less|not consume|by \d+% and)/i.test(s) && !back(s) && !/less than/.test(s);
  const costs = (s) => STAM.test(s) && !hit(s) && !back(s) && !saves(s) && /(your side|spiking player|players on your side)/i.test(s) && /lose stamina|decreases by|consumes? (an )?(\d+ )?additional/i.test(s);
  const st = { max: 200, about: STAM }, selfSt = parts.filter(({ c, s }) => back(s) && !heals(s)), names = (l) => [...new Set(l.map(({ c, k }) => `${title(c.name)} ${k}`))].join(", ");
  add("stamina: who heals the team, who saves it, who costs it, who drains the opponent", "Every skill, resonance, bond and memory that changes stamina.",
    ["Gives stamina back to teammates:", ...pick(heals, { ...st, also: { "5802 R2": "Stamina" }, not: ["2704 R4", "5103 S3", "5703 R4"] }), "Makes your team's skills cheaper:", ...pick(saves, { ...st, also: { B1007: "Stamina consumption" } }), "Costs your own team stamina:", ...pick(costs, st), "Drains the opponent's stamina:", ...down.stamina,
      `Only gives stamina back to himself: ${names(selfSt)}.`], "stamina ausdauer heal heals healer healers heilen heilt zurück gibt give gives back recover recovers restore restores regen energy drain drains tired");

  // ---------- Bank ----------
  const benchText = pick((s) => /\bbench\b|is not on the court|until he re-enters|is in the formation/i.test(s), { max: 230, rest: false, about: /bench|leaves|subbed out/i, also: { "5901 S3": "bench", "5601 R4": "leaves the court" } });
  // Unbestätigte Hinweise (open) nicht: „nur auf dem Feld, laut Tabelle auch von der Bank“ stünde sonst in einer Liste, die das Gegenteil sagt
  const benchSeen = note.all().filter((n) => /\bbench\b/i.test(n.text) && !n.open && !/none from the bench/i.test(n.text))
    .sort((a, b) => chars.indexOf(byId.get(a.id)) - chars.indexOf(byId.get(b.id))).map((n) => `- ${who(byId.get(n.id))}, ${n.part}: ${short(n.text, 230, /\bbench\b/i)}`);
  add("which skills and resonances work from the bench", "Rule: a skill works only while the card is on the court, unless its text or the game tables say otherwise. Everything below works or keeps counting while the card sits on the bench. Bonds never work from the bench.",
    ["The skill text says it:", ...benchText, "Only the game tables or recorded matches show it:", ...benchSeen], "bench off the court bank wirkt wirken ausgewechselt substitute reserve still work works buff buffs from bench support");

  // ---------- Abklingzeit ----------
  const cd = (s) => /cooldown/i.test(s) && !OPP.test(s.replace(/both sides' players/i, "")) && /(your (side['’]s |team['’]s |on-court |other )?players?|your team|your side['’]s|that player|both sides' players|starter player)/i.test(s) && /(cooldowns? (is|are|of your|drops?)|reduc|reset|refresh)/i.test(s) && !/'?s? cooldown is reset and (he|his)|\] cooldown|\]['’]s (maximum )?cooldown|skill cooldown to|finishes? cooldown|finish cooldown|enters? cooldown|on cooldown/i.test(s);
  add("who shortens the team's cooldowns (Ultimates and skills ready sooner)", "Every skill, resonance, bond and coach that makes skills of OTHER players ready sooner. Cards that only shorten their own cooldown are not listed; bonds that shorten the cooldown of one of their own cards are. Who makes the opponent's cooldowns longer is in the list of other debuffs.",
    pick((s) => cd(s) || /cooldown of those skills is reduced/i.test(s), { max: 230, also: { "2715 R2": "cooldown", "5702 S1": "cooldown", "5103 S1": "on cooldown drops", B1001: "cooldown", B1176: "cooldown", B1182: "cooldown", B1263: "cooldown", B1265: "cooldown" }, not: ["2513 R2", "1307 R4", "5101 S3"], about: /cooldown/i, focus: [/on cooldown drops by \d+/i, /cooldown/i] }), "cooldown cooldowns cd reduce reduces reduction shorten shorter reset resets refresh ultimate ult ults faster sooner abklingzeit abklingzeiten senken senkt kürzen kürzt verkürzen verkürzt kürzer schneller");

  // ---------- Team Morale ----------
  const mor = (s) => /morale/i.test(s) && /(increas\w*|gains?|rais\w*)[^.;]{0,60}Morale[^.;]{0,25}\d|Morale (gains|increases)|(gains?|increases?) \d+ (points? of )?(Team )?Morale|both teams' Morale|enters the \[Team Morale Awakening\] state\.$/i.test(s) && !/for every (\d+ )?(\d+ )?(points? of )?(Team )?Morale|^for every|not gained from|when your side.s Team Morale increases|has gained a total|accumulates|cannot gain/i.test(s);
  add("who gives Team Morale", "Every skill, resonance, bond, memory and coach that adds Team Morale, with the amount.",
    [`Cards with the skill tag [Team Morale] (this is what Haruki Komi (School Festival) skill 1 counts): ${names(parts.filter(({ c, k }) => (c.skills[k].tags || []).includes("Team Morale"))).replace(/ (S\d|R\d)(?=,|$)/g, "").split(", ").filter((x, i, a) => a.indexOf(x) === i).join(", ")}.`,
      ...pick(mor, { max: 125, also: { "5507 S1": "Morale increases by" }, focus: /(Team )?Morale (increases|by|gains)[^.;]{0,20}|\d+ (points? of )?(Team )?Morale|\[Team Morale Awakening\] state\.$/i })], "team morale moral awakening punkte points gives increases gain faster fast fastest most build builds up tag aufladen aufbauen bringt meisten schnellsten moral");

  // ---------- Team stärker machen ----------
  // Wem gehört der Wert? Das letzte „wer“ vor dem Wert im Satz entscheidet: „your players' Strength“ ist das Team, „his Strength“ er selbst.
  // Erste Gruppe = das Team, zweite = er selbst oder der Gegner. Wer hier wegen einer ungewöhnlichen Wendung einmal fehlte, steht namentlich in tools/wissen/test.mjs
  const MATES = ["your (?:(?:side['’]s|team['’]s|on-court|other|own|entire|(?:front|back)[- ]row|next|current|[\\w-]+ ?[\\w-]*-(?:type|tagged)) )*(?:players?|spikers?|setters?|blockers?|blocking players?|receivers?|team|side)",
    "(?:all |any )?players? on the equipper['’]s side(?= gain)", "players? (?:of [^.;]{0,20} |with [^.;,]{0,30} )?on your side", "players (?:in the same row|on the court|present)", "players with (?:the )?(?:\\[[^\\]]+\\]|Awareness)[^.;,]{0,25}",
    "(?:other )?teammates?", "allied non-Ultimate Receives", "(?:other )?(?:front|back)-row all(?:y|ies)", "that (?:player|ally)", "allied (?:[\\w-]+ ){0,3}players?", "all players", "both players", "both sides['’] players", "\\[[^\\]]+\\] players", "players on (?:the|your) court",
    "(?:touching|acting|scoring|spiking|receiving|blocking|attacking|casting|substituting|starter|other Block-type) players?", "the (?:Ultimate user|next spiker|spiker|blocker|player)", "next setter", "(?<!(?:opposing|opponent['’]?s?) )(?:front|back) row players?"].join("|");
  const OWNER = new RegExp(`(${MATES})|(\\b(?:he|his|him|its|this (?:Quick |Power |Setter )?(?:[Ss]pike|[Rr]eceive|[Bb]lock|[Ss]et|[Ss]erve|[Ss]ave|Dump)|the equipper|equipper|their|opponents?|opposing|[A-Z]{4,}[A-Z ]*)\\b|\\[x+\\](?:['’]s)?(?= power))`, "g");
  // „Strength of players on your side“, „power of the next Power Spike skill used by your Power-type player“: wem der Wert gehört, steht dahinter
  const BEHIND = /^[^.;,]{0,50}? (?:of|for|to|used by) (?:(?:your|other|all|allied|front row|back row) |players |teammates|[\w-]+(?: Attack)?-type players)(?!opponent|opposing)[^.;,]{0,40}/i;
  // Steigt genau dieser Wert? Das Zeitwort dahinter entscheidet („Awareness decreases by 30 %, and their Strength increases“), sonst das letzte davor
  const VERB = /\b(increas\w*|gain\w*|boost\w*|rais\w*|modified|decreas\w*|reduc\w*|lower\w*|drops?|los(?:es?|ing))\b/gi, FALLS = /^(decreas|reduc|lower|drop|los)/i;
  const NEXT = /^(?: stats?\b| power\b| Technique\b)?(?:(?:,? and |, |\/| \/ )(?:(?:their|his|your (?:side['’]s )?players['’]) )?[A-Z][\w/]*(?: [A-Z][\w/]*)*(?: stats?\b| power\b)?)* (?:(?:is|are|will|both|each|also|additionally|further) )*(\w+)/;
  const falls = (before, rest) => { const v = (rest.match(NEXT) || [])[1] || ""; return v.match(VERB) ? FALLS.test(v) : FALLS.test((before.match(VERB) || []).pop() || ""); };
  const teamGets = (re) => (text, before1) => {
    if (OPP.test(text.replace(/both sides' players/i, "")) && DOWN.test(text) && !/increas/i.test(text)) return false;
    if (!/increas|gain|boost|\+|modified to/i.test(text) || (/reduc|decreas/i.test(text) && !/increas/i.test(text))) return false;
    // Satzanfang klein („Your side's“), Namen in Klammern leer: [MAINTAIN] ist ein Buff, kein Spieler
    const s = text.replace(/^[^a-z]{0,12}[A-Z](?=[a-z])/, (x) => x.toLowerCase()).replace(/\[[^\]]*\]/g, (x) => `[${"x".repeat(x.length - 2)}]`);
    for (const m of s.matchAll(re)) {
      // Bedingungen („when their Awareness is above“) zählen nicht: der Wert muss steigen
      const after = s.slice(m.index, m.index + m[0].length + 90), before = s.slice(0, m.index), rest = s.slice(m.index + m[0].length);
      if (!/increas|gain|by \d|\d+(\.\d+)?(\/[\d.]+)*%/i.test(before.slice(-90) + after) || /(than|above|below|every \d+%? |exceeds?|of (his|their|the [a-z ]*player's)) *$/i.test(before.slice(-14)) || /^ (stats? )?((is|are) )?(no|not|greater|higher|lower|above|below|less|exceeds?)\b/i.test(rest)) continue;
      if (falls(before, rest)) continue;
      // „his Power Attack stat increases by 6 % of the Block stat of your players“: nur die Bezugsgröße. Dann zählt, wessen Wert im selben Satzteil davor steigt
      const ref = before.search(/(?:\d[\d./]*%|equal to)[^.;,%]{0,30}? of (?:[\w'’ -]+ )?$/);
      if (ref >= 0) { const w = [...before.slice(0, ref).replace(/^.*[,;] /, "").matchAll(OWNER)].filter((x) => x[0] !== "their").pop(); if (w && !w[1]) continue; }
      if (BEHIND.test(rest) && !/^[^.;,]{0,50}? (?:of|for|to) (?:his|him|the equipper)/i.test(rest)) return true;
      const own = [...before.matchAll(OWNER)].filter((x) => x[0] !== "their").pop() || [...s.matchAll(OWNER)].find((x) => x.index > m.index && x[1]);
      if (own ? own[1] : before1 && /\b(their|additionally)\b/.test(before)) return true;
    }
    return false;
  };
  const buff = (t, re, keys, opt, more = "") => add(`team buffs: who raises ${t} for teammates`, `Every skill, resonance, bond, memory and coach that raises ${t} of OTHER players or of the whole team. What a card only gives itself is not listed.${more}`,
    pick(teamGets(re), { max: 150, focus: new RegExp(re.source, re.flags.replace("g", "")), about: new RegExp(t.split(/, | and /).map((x) => x.replace(/^(Attack|Defense)$/, "$1 Technique")).join("|"), "i"), ...opt }), `buff buffs buffer buffers boost boosts increase increases raise stat stats team support supports stärker stärken verstärken verstärkt erhöhen erhöht ${keys}`);
  buff("Awareness and Reflex", /\b(Awareness|Reflex)\b/g, "crit critical rate krit aufmerksamkeit", { not: ["5802 S3"] });
  buff("Strength and Spirit", /\b(Strength|(?<!\[Competitive |"Competitive |"Team |\[Gritty )Spirit)\b/g, "crit damage kraft", { not: ["5802 S3"] });
  buff("Attack Technique and Defense Technique", /\b(ATK|Attack|DEF|Defense|Attack and Defense) Technique\b/g, "technik atk def", { max: 135, not: ["5802 S3"] });
  // Aufschlag: Eine eigene Liste hätte nur Oikawa (School Festival), sonst hebt ihn nur, wer alle Grundwerte hebt
  buff("Basic Stats", /\b(Basic Stats?|Base Stats?|all stats)\b/gi, "basic base grundwerte alle werte serve serves server aufschlag aufschläge", { also: { "5501 R2": "Serve stats", "5501 R4": "Serve" }, not: ["5802 S3"] },
    " Basic Stats are Serve, Block, Set, Quick Attack, Power Attack, Save and Receive. Nothing raises only the Serve of the whole team; what comes closest is listed too.");
  buff("Power Attack, Quick Attack and spike power", /\b(Power Attack|Power ATK|Quick Attack|Quick ATK|spike['’]?s? power|spike power|Power Spike power|power of (?:the |your (?:side['’]s )?)?(?:next |first \d* ?)?(?:Power |Quick )?Spikes?(?: skills?)?)\b/gi, "spike damage angriff schaden", { also: { C7: "power of the touch" }, not: ["5505 S4"] });
  buff("Receive and Save", /\b(Receive|Save)( and (Save|Block))? (stats?|power)\b/gi, "annahme abwehr defense receiver receivers", { also: { "1711 R4": "back row player", "2513 S3": "This Receive gains", C7: "power of the touch" }, not: ["M231305"] });
  // 5402 S1 und 2710 S1 geben laut Spieltabelle nur der Karte selbst etwas, die Memory von Kenma (SSR) hebt das Set der hinteren Reihe statt Receive (Hinweise in wiki/lib/herkunft.js)
  buff("Block and Set", /\b(Block|Set)( and Serve)? (stats?|power)\b/gi, "blocks blocker blockers sets setter dump zuspiel", { also: { "2203 S3": "next Set", C7: "power of the touch", M231305: "back row players" }, not: ["1507 S3", "5402 S1", "2710 S1"] });

  // ---------- nicht zu blocken, sichere Ergebnisse ----------
  add("unblockable spikes and dumps (ignore blocks, cannot be blocked)", "Every skill, resonance, bond and memory whose spike or dump no block can stop.",
    pick((s) => /unblockable|cannot be blocked|ignores? blocks/i.test(s) && !/if the spike ignores blocks/i.test(s), { max: 200, focus: /unblockable|cannot be blocked|ignores? blocks/i }), "unblockable block blocks blocked blocker ignore ignores ignoring wall setter dump ult ults ultimate skill skills nicht blockbar blocken unblockbar durch den block angriff angriffe");
  add("guaranteed PERFECT or Critical touches", "Every skill, resonance, bond and memory that guarantees a result (always PERFECT, always Critical, at least NORMAL), with its condition.",
    pick((s) => /guarantee\w*|always (a |be )?(Critical|PERFECT|perform)|result will be at least|result in at least|will always be PERFECT|will be Critical/i.test(s), { max: 165, focus: /guarantee\w*|always (a |be )?(Critical|PERFECT|perform)|at least NORMAL|will be Critical/i }), "guarantee guaranteed always sure perfect critical crit garantiert immer sicher perfekt kritisch");

  // ---------- wer entfernt Debuffs (22.12.2026, „Wrong?“-Meldung: der Bot fand mit der Suche nur einen Teil und nannte das die Liste) ----------
  add("Debuff cleansers: every card, bond and memory that removes debuffs", "Read each line: some remove debuffs from teammates, some only from the card itself. When someone asks for all cleansers, name every card here.",
    pick((s) => /(remov\w*|clear\w*|dispel\w*)[^.;]{0,90}debuff|debuff[^.;]{0,60}(removed|cleared)|(immune to|unaffected by) debuffs/i.test(s), { max: 260, focus: /(remov|clear|dispel)\w*|immune|unaffected/i }), "debuff debuffs cleanse cleanser cleansers cleansing remove removes removal clear clears immune immunity cure cures protect protection resist resistance delete erase lift anti rid entfernen entfernt immun loswerden wegmachen weg schützen schützt schutz nimmt");

  // ---------- Skills nach Art ----------
  // Abklingzeit, wie sie wirklich ist: Bei gut einem Dutzend Skills zeigt das Spiel eine falsche (geprüfte Hinweise in wiki/lib/herkunft.js). CD = Hinweise, die keine einfache Zahl nennen
  const CD = { "1501 S1": "", "5601 S4": "2 (then 2 longer with every use)", "5701 S2": "6 (for the block 10)" };
  const realCd = (id, k, cd) => {
    const n = checked.get(`${id} ${k}`); if (!n) return cd;
    if (`${id} ${k}` in CD) return CD[`${id} ${k}`];
    const m = n.match(/^(Global: )?cooldown (\d+) net crossings, not \d+(?:.*?Japan[^:]*: (\d+))?/i) || n.match(/^()A (?:Receive|Save)\b[^.]*?, cooldown (\d+),/);
    return m ? (m[3] ? `${m[2]} (Japan ${m[3]})` : m[2]) : cd;
  };
  // Gut 60 einfachen Skills (Seltenheit R und N, dazu Watari und Koganegawa) fehlt die Art in den Daten, dann steht sie im Text: "performs a Quick Spike with …".
  // Skill 4 ist bei jeder Karte die Ultimate, auch wo die Angabe fehlt (so rechnet auch der Simulator, sim/core/src/kits_base.js)
  const TYPE = /^(Block|Receive|Save|Set|Setter Dump|Power Attack|Quick Attack|Spike)$|Serve$/, DOES = /performs an? (?:Jump Float |Overhand )?(Serve|Quick Spike|Power Spike|Block|Save|Receive|Set) with/;
  const types = (sk) => ((sk.tags || []).some((t) => TYPE.test(t)) ? sk.tags : [((String(sk.desc).match(DOES) || [])[1] || "").replace(" Spike", " Attack")]);
  const byTag = (re) => chars.flatMap((c) => Object.entries(c.skills || {}).filter(([k, sk]) => sk && /^S\d$/.test(k) && types(sk).some((t) => re.test(t))).map(([k, sk]) => ({ c, k, sk, ult: k === "S4" || (sk.tags || []).includes("Ultimate") })));
  const kind = (label, re, keys, name = label) => {
    const l = byTag(re), row = ({ c, k, sk }) => { const cd = realCd(c.id, k, sk.cd); return `${title(c.name)} (${c.rarity}${later(c.id)}) ${k}${cd ? ` cd ${cd}` : ""}`; };
    add(`which cards have a ${name} skill`, `All cards with a ${label} skill, cd = cooldown in net crossings, as it really works in the game. Ult = the skill is an Ultimate.${LATER}`,
      [`- Ult: ${l.filter((x) => x.ult).map(row).join(", ") || "none"}.`, `- Not an Ult: ${l.filter((x) => !x.ult).map(row).join(", ") || "none"}.`], `skill skills ultimate ult ults ultimates cooldown ${keys}`);
  };
  kind("block", /^Block$/, "blocks blocker blocken blockskill"); kind("serve", /Serve$/, "serves server ace aufschlag aufschläge jump float");
  kind("receive or save", /^(Receive|Save)$/, "receives saves receiver annahme abwehr"); kind("set or setter dump", /^(Set|Setter Dump)$/, "sets setter setters dump dumps zuspiel zuspieler");
  kind("spike", /^(Power Attack|Quick Attack|Spike)$/, "spikes spiker spikers angriff angreifer schmetterball", "spike (Power Attack or Quick Attack)");

  // ---------- Karten nach Position ----------
  const count = (l) => `${l.length} (${RAR.map((r) => [r, l.filter((c) => c.rarity === r).length]).filter((x) => x[1]).map(([r, n]) => `${n} ${r}`).join(", ")})`;
  for (const [p, name] of Object.entries(POS)) {
    const l = chars.filter((c) => c.pos === p);
    add(`all ${name}`, `All ${name} in the game: ${count(l)}. With Global date, school and specialty.`, l.map((c) => `- ${who(c)}: ${c.school}, ${(c.specialty || []).join("/") || "no specialty"}`), `${POSKEY[p]} position sp ur ssr sr`);
  }
  // Höchste Grundwerte: „Wer hat den höchsten Block-Wert?“ (Werte des Wikis, Stufe 80)
  const STAT = ["Serve", "Block", "Set", "Quick Attack", "Power Attack", "Save", "Receive"], short1 = (c) => `${title(c.name)} (${c.rarity} ${c.pos}${later(c.id)})`;
  add("highest stats at Lv 80: Serve, Block, Set, Quick Attack, Power Attack, Save, Receive", `The 14 cards with the highest value of each stat at level 80, without resonance, potentials, memory and buffs. A high stat alone does not make a card good, its skills decide.${LATER}`,
    STAT.map((k) => `- ${k}: ${chars.filter((c) => (c.lv80 || {})[k]).sort((a, b) => b.lv80[k] - a.lv80[k]).slice(0, 14).map((c) => `${short1(c)} ${c.lv80[k]}`).join(", ")}.`),
    "stat stats value values highest high most strongest best ranking ranked rank ranks top receiver receivers blocker blockers server servers aufschläger spiker spikers angreifer wert werte höchste höchsten höchster meisten serves blocks sets attack angriff receives aufschlag annahme zuspiel");
  for (const k of [...new Set(chars.flatMap((c) => c.specialty || []))]) {
    const l = chars.filter((c) => (c.specialty || []).includes(k));
    add(`all cards with the specialty ${k}`, `All cards with the specialty ${k}: ${count(l)}. A card can have two. The specialty decides the counter bonus and which cards count for a team specialty.${LATER}`,
      [...new Set(l.map((c) => c.rarity))].map((r) => `- ${r}: ${l.filter((c) => c.rarity === r).map((c) => `${title(c.name)} (${c.pos}${later(c.id)})`).join(", ")}.`), "specialties type types spezialität spezialitäten");
  }
  const top = chars.filter((c) => c.rarity === "SP" || c.rarity === "UR");
  add("all SP and UR cards in the order of their Global release", `All SP and UR cards: ${count(top)}. "Global ≈" = not in Global yet, the date is the estimate.`,
    top.map((c) => `- ${who(c)} ${c.pos}`), "sp sps ur urs cards release released order global japan jp date dates out yet available coming upcoming soon next kommen kommt noch bald erschienen erscheinen reihenfolge neu");
  // Memories: dieselben Positionen wie in den Daten, "" = für alle
  for (const [p, name] of Object.entries(POS)) {
    const l = D.memories.filter((m) => m.pos === p).sort((a, b) => RAR.indexOf(a.rarity) - RAR.indexOf(b.rarity));
    add(`all memories for ${name}`, `All memories that ${name} can equip, with rarity and the start of the effect (values per star level separated by /). Full text: search the name of the memory.`,
      l.map((m) => `- ${m.name} (${m.rarity}${notGl([m.id % 10000]) ? when(m.id % 10000) : ""}): ${short(fill(m.desc, m.params).replace(/\\n/g, " "), 120)}`), `${POSKEY[p]} memory memories equip ausrüsten`);
  }
  return out;
};
