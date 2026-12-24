// Überblicke für Fragen ohne Kartennamen (23.12.2026): „best memories for peak“, „peak potentials“, „best coach for cc“, „which SP should I save for“.
// Zu jeder Karte gibt es einen eigenen Eintrag, ohne Namen fand die Suche nur irgendeinen davon. Hier stehen die stärksten Karten nebeneinander. Alles kommt
// aus den fertigen Einträgen, hier wird nur gezählt und gekürzt. Die Suche (chat-api/hub.js, OVER und BUYV) zeigt sie nur auf solche Fragen.
"use strict";
const fs = require("fs"), path = require("path");
const TOP = 12, POS = ["WS", "MB", "S", "OP", "Li"], POSN = { WS: "wing spikers (WS)", MB: "middle blockers (MB)", S: "setters (S)", OP: "opposite hitters (OP)", Li: "liberos (Li)" };

// chunks = alle bisherigen Einträge, cards = id -> { name, rarity, pos }, release = Release-Plan, made = sein Stand, cc/peak = die Tierlisten, best = [{ reg, opp, coach }], memName = id -> Name einer Memory
module.exports = ({ hub, chunks, cards, release, made, cc, peak, best, memName }) => {
  const by = new Map(chunks.map((c) => [c.title, c])), name = (id) => (cards.get(+id) || {}).name, label = (id) => { const c = cards.get(+id); return `${c.name} (${c.rarity} ${c.pos})`; };
  const need = (t) => { const c = by.get(t); if (!c) throw new Error("Überblick: Eintrag fehlt: " + t); return c.text; };
  const pick = (text, re, what) => { const m = text.match(re); if (!m) throw new Error(`Überblick: ${what} nicht gefunden in „${text.slice(0, 120)}“`); return m[1]; };
  // die stärksten Karten, die es in Global schon gibt: im CC ohne Liberos (die ändern den Score kaum), im Peak zählt die bessere Seite
  const inGlobal = new Set(release.filter((r) => r.gl && r.gl <= made).map((r) => r.id)), has = (id) => cards.has(+id) && inGlobal.has(+id), side = (e) => Math.max(e.a ? e.a.v : -99, e.d ? e.d.v : -99);
  const ccTop = "SABCDEF".split("").flatMap((t) => cc.gl.filter((x) => x.t === t)).filter((x) => has(x.id)).slice(0, TOP).map((x) => +x.id);
  const peakAll = peak.list.filter((e) => e.g && has(e.id)).sort((x, y) => side(y) - side(x)).map((e) => +e.id), peakTop = peakAll.slice(0, TOP);
  const out = [], add = (title, text) => out.push({ kind: "overview", title, keys: title.toLowerCase(), text: text.flat().join("\n") });

  // ---------- Memories: je Karte die beste (Test der Seite „Perfekte Potentials“, Teil 3), dazu welche den meisten Karten hilft ----------
  const w = {}; new Function("window", fs.readFileSync(path.join(hub, "pot", "mem-data.js"), "utf8"))(w);
  // tie = ab wann zwei Memories gleich gut sind, wie auf der Seite (memory.cjs, MODE)
  const MD = w.POT_MEM, TIE = { c: 0.3, p: 0.05 }, matters = (id, k) => { const d = MD[k][id]; return !!d && -d.n5[0] > Math.max(TIE[k], 2 * d.n5[1]); };
  const mem = (id, m) => {
    const a = pick(need(`${m} memory test: ${name(id)}`), /^Answer: (.*)$/m, "Antwort"), eq = (a.match(/ Equally good: (.*?)\. If you already/) || [])[1], n = eq ? eq.split("), ").length : 0;
    return `- ${label(id)}: ${pick(a, /^Use (.*?\))\./, "beste Memory")}${n ? `, ${n} other${n > 1 ? "s are" : " is"} just as good` : ""}${/ At Tier 1 .* is better/.test(a) ? `; at Tier 1 ${pick(a, / At Tier 1 \(not upgraded\) (.*?) is better/, "Tier 1")}` : ""}`;
  };
  const list = (ids, k, m) => { const no = ids.filter((id) => !matters(id, k)); return [...ids.filter((id) => matters(id, k)).map((id) => mem(id, m)), ...(no.length ? [`- Hardly any difference, take what you have: ${no.map(name).join(", ")}`] : [])]; };
  // welche Memory bei wie vielen Karten ihrer Position die beste ist oder innerhalb der Messgenauigkeit gleich gut
  const wide = (k) => POS.map((p) => {
    const ids = Object.keys(MD[k]).filter((id) => cards.has(+id) && cards.get(+id).pos === p && matters(id, k)), n = new Map(); if (ids.length < 5) return "";
    for (const id of ids) MD[k][id].t5.forEach((x, i) => { if (!i || x[1] > -Math.max(TIE[k], 2 * x[2])) n.set(x[0], (n.get(x[0]) || 0) + 1); });
    return `- ${POSN[p]}: ${[...n].sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 3).map(([id, v]) => `${memName(id)} for ${v} of ${ids.length}`).join("; ")}`;
  }).filter(Boolean);
  const pk = Object.keys(MD.p).filter((id) => cards.has(+id));
  add("Best memories in Club Contest and Peak (overview)", [
    "There is no single best memory: it depends on the card and on the mode. Say that, name the ones below that fit, and ask which card it is for. Every card has its own test: search \"<name> memory test\". All memories of a position: search \"all memories for setters\" and so on.",
    `Club Contest, the strongest cards in Global (best memory at Tier 5, simulator ${MD.cc.ver}):`, list(ccTop, "c", "CC"),
    "Club Contest, the most useful ones by position (best or equally good for how many cards):", wide("c"),
    `Peak (simulator ${MD.pk.ver}): For ${pk.filter((id) => !matters(id, "p")).length} of ${pk.length} cards the memory hardly changes anything, so take what you have. Among the strongest cards it matters for these:`, peakAll.filter((id) => matters(id, "p")).slice(0, 8).map((id) => mem(id, "Peak")),
    "Peak, the most useful ones by position:", wide("p"),
  ]);

  // ---------- Potentials: je Karte das beste Set, dazu das häufigste je Position ----------
  const cPot = (id) => pick(need(`CC potentials: ${name(id)}`), /^- (?:[^:\n]*: )?(4x .*?) · substats/m, "CC-Potentials").replace(/ \(any other[^)]*\)/, "").replace(" · main stats:", "; main stats");
  const pPot = (id) => { const t = need(`Peak potentials: ${name(id)}`); return `${pick(t, /^(4-set .*?)\. Main stats/m, "Peak-Potentials").replace(/4-set (.*?), 2-set (.*?)(?: \(2-set stat .*\))?$/, "4x $1 + 2x $2")}; main stats ${pick(t, /Main stats: (.*?)\./, "Hauptwerte")}`; };
  const usual = (of, title) => POS.map((p) => {
    const n = new Map(); let all = 0;
    for (const [id, c] of cards) { if (c.pos !== p || !/^(SP|UR|SSR)$/.test(c.rarity) || !by.has(title(c.name))) continue; const s = of(id).match(/^4x (.*?)(?: \+| \(|;|$)/); if (!s) continue; all++; n.set(s[1], (n.get(s[1]) || 0) + 1); }
    return all ? `- ${POSN[p]}: ${[...n].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([s, k]) => `${s} (${k} of ${all})`).join(", ")}` : "";
  }).filter(Boolean);
  add("Best potentials in Club Contest and Peak (overview)", [
    "The best set depends on the card and on the mode. Name what fits, and ask which card it is for. Every card has its own entry with substats and what other sets cost: search \"CC potentials <name>\" or \"Peak potentials <name>\".",
    "Club Contest, the strongest cards in Global (from Resonance IV on):", ccTop.map((id) => `- ${label(id)}: ${cPot(id)}`),
    "Club Contest, best 4-set by position (SP, UR and SSR):", usual(cPot, (n) => `CC potentials: ${n}`),
    "Peak, the strongest cards in Global:", peakTop.map((id) => `- ${label(id)}: ${pPot(id)}`),
    "Peak, best 4-set by position:", usual(pPot, (n) => `Peak potentials: ${n}`),
  ]);

  // ---------- Coaches: wen die besten Teams nehmen ----------
  const count = (re) => { const n = new Map(); let all = 0; for (const c of chunks) { const m = c.kind === "peak-team" && c.title.match(re); if (!m || +m[1] > 10) continue; const k = pick(c.text, /^Coach: ([^,.\n]+)/m, "Coach"); all++; n.set(k, (n.get(k) || 0) + 1); } if (!all) throw new Error("Überblick: keine Peak-Teams für " + re); return `${[...n].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} (${v} of ${all})`).join(", ")}`; };
  add("Best coaches in Club Contest and Peak (overview)", [
    "Which coach is best depends on the team, so name the one of the team that fits. What each coach does: his own entry, search \"<name> coach\". Positional Advantages of a team: search the team.",
    "Club Contest (coach of the best team of the simulator):", best.map((x) => `- ${x.reg} vs ${x.opp}: ${x.coach}`),
    "Peak Challenge (coaches of the ten strongest teams of each side):",
    `- Global attack teams: ${count(/Global attack team #(\d+)/)}`, `- Global defense teams: ${count(/Global defense team #(\d+)/)}`, `- Japan attack teams: ${count(/JP attack team #(\d+)/)}`, `- Japan defense teams: ${count(/JP defense team #(\d+)/)}`,
  ]);

  // ---------- Worauf sparen: alle kommenden SP und UR mit Datum und Urteil ----------
  const verdict = (id, m) => { const c = by.get(`${m} value for Global: ${name(id)}`), v = c && pick(c.text, /^Verdict: (.*)$/m, "Urteil").replace(/ Measuring error.*$/, "").replace(/ Only swapped into.*$/, "").replace(/\.$/, "").replace(/ \(best: [^)]*\)/, "").replace(/^brings the best Global (?:CC )?teams almost nothing$/, "almost nothing").replace(/ for (?:Global CC|the best Global teams|Global Peak)/, "").replace(/\. The only place he could take there is the one of (.*?), and every team gets clearly worse$/, " (he would have to replace $1)"); 
    if (v) return v;
    // ohne eigenen Aufrüst-Test: sein Rang in der Tierliste
    const t = (by.get(m === "CC" ? `${name(id)} CC tier test` : `Peak tier list: ${name(id)}`) || {}).text || "", cc = t.match(/: (Global|JP) rank (\S+) #(\d+)/), at = t.match(/^Attack: tier (\S+)/m), de = t.match(/^Defense: tier (\S+)/m);
    if (m === "CC" ? cc : at || de) return `no test in the best Global teams yet, tier list${m === "CC" ? ` ${cc[1] === "JP" ? "Japan" : "Global"} ${cc[2]} (#${cc[3]})` : `${/rated in the Japan teams only/.test(t) ? " (in Japan teams)" : ""} ${[at && `attack ${at[1]}`, de && `defense ${de[1]}`].filter(Boolean).join(", ")}`}`;
    return "not measured"; };
  const day = (r) => r.gl || r.glEst || "9999", soon = release.filter((r) => /^(SP|UR)$/.test(r.r) && (!r.gl || r.gl > made) && day(r) !== "9999" && cards.has(+r.id)).sort((a, b) => (day(a) < day(b) ? -1 : 1));
  if (soon.length < 3) throw new Error("Überblick: keine kommenden Karten im Release-Plan");
  add("Upcoming SP cards in Global: when they come and which are worth saving for", [
    `New and upcoming SP and UR cards in Global in order, with what they add to the best Global teams (measured in the simulator). "≈" is an estimate, about 180 days after Japan; the other dates are in the Global game files. Compare the dates with today: cards with an earlier date are out already.`,
    soon.map((r) => `- ${r.gl || "≈ " + r.glEst}: ${label(r.id)}. CC: ${verdict(r.id, "CC")}. Peak: ${verdict(r.id, "Peak")}.`),
    "How to decide: save for the cards with a big or real upgrade in the mode you play, skip those with almost nothing unless you like the character. Completing Resonance IV of your main attacker can bring more than a new card (search \"which SP should I pick\"). For your own cards: https://fly-high-hub.pages.dev/#me/save (what to save for). Numbers of one card: search \"CC value for Global: <name>\" or \"Peak value for Global: <name>\". What a card costs in pulls: search \"banner odds pity\".",
  ]);
  return out;
};
