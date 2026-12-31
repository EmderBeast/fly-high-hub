// Einträge je Charakter aus den Teilen des Hubs, die nicht im Wiki stehen (für search_wiki): Peak-Tierliste mit Begründung,
// Peak-Potentials, Rolle in den Meta-Teams, „Bald in Global“ (CC und Peak), ganze Peak-Meta-Teams,
// CC-Zeitleiste, Änderungsprotokolle. (bis 22.12.2026 tools/hub-extra.cjs im Bot-Ordner, dort von Hand gestartet)
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const G = require("../../hub/genau.js");
const konst = require("./cc.cjs").grab; // Objekt hinter "const NAME = " aus der CC-Seite


module.exports = (dir, release = [], { made = "" } = {}) => {
const c = { console: { log() {}, warn() {}, error() {}, info() {} } }; c.window = c; c.globalThis = c; c.navigator = {}; vm.createContext(c);
// Engine und PvP stehen als Skripte in peak/index.html, die Spieldaten in peak/data/ (seite.cjs setzt sie ein), die Meta-Dateien daneben
{
  const page = require("../peak-seite.cjs")(path.join(dir, "peak"));
  const script = (mark) => { const i = page.indexOf(mark); if (i < 0) throw new Error("Skript fehlt in peak/index.html: " + mark); return page.slice(page.lastIndexOf(">", i) + 1, page.indexOf("</script>", i)); };
  for (const m of ["window.HFH = window.HFH || {};", "/* HFH Peak Challenge – PvP match", "window.HFH_RAW = "]) vm.runInContext(script(m), c, { filename: m.slice(0, 40) });
  for (const f of ["peak-meta-time.js", "peak-sub-fix.js", "peak-meta-res.js", "peak-meta-cal.js", "peak-tier-data-v2.js"]) vm.runInContext(fs.readFileSync(path.join(dir, "peak", f), "utf8"), c, { filename: f });
  // Bank-Begründungen auf Englisch (die Seite nimmt die Sprache aus localStorage)
  c.localStorage = { getItem: (k) => (k === "peak.lang" ? '"en"' : null) };
  vm.runInContext(fs.readFileSync(path.join(dir, "peak", "peak-bench-why.js"), "utf8"), c, { filename: "peak-bench-why.js" });
}
const rd = (f) => fs.readFileSync(path.join(dir, f), "utf8");
// nur die Daten-Zeilen der Seiten-Dateien (der Rest braucht die Seite)
const dataLines = (f, re) => rd(f).split("\n").filter((l) => re.test(l)).join("\n");
vm.runInContext(dataLines("peak/peak-why.js", /^window\.PEAK_WHY = /), c);
vm.runInContext(dataLines("peak/peak-up-v3.js", /^window\.PEAK_UP(_[A-Z]+)? = /), c);
vm.runInContext(rd("peak/peak-pot-data.js"), c);
vm.runInContext(rd("peak/peak-fit-data.js"), c);

const H = c.HFH, RAW = c.HFH_RAW, M = c.PEAK_META, TIER = H.PEAK_TIER, WHY = c.PEAK_WHY || {}, UP = c.PEAK_UP || {}, OWN = c.PEAK_UP_OWN || {}, UPI = c.PEAK_UP_INFO, POT = c.PEAK_POT, FIT = (c.PEAK_FIT && c.PEAK_FIT.teams) || {};
const CH = {}; for (const x of RAW.characters) CH[x.id] = x;
const MEM = {}; for (const x of RAW.memories || []) MEM[x.id] = x;
const title = (s) => String(s || "").toLowerCase().replace(/(^|[\s(\-])([a-zà-ÿ])/g, (m, a, b) => a + b.toUpperCase());
const nm = (id) => (CH[id] ? title(CH[id].name) : String(id));
const memNm = (id) => (MEM[id] ? title(MEM[id].name.replace(/\s+/g, " ")) : "memory " + id);
const ALIAS = { "winter sports": "WS", "winter break": "WB", "school festival": "ScF", "term-end": "TE", "fireworks festival": "FF", "sports festival": "SpF", "after-school": "AS", "blazing beach": "BB", halloween: "HW" };
// Global-Datum einer Karte aus dem Release-Plan (wiki/lib/release.js). Der Bot kennt das heutige Datum und sieht daran selbst, ob sie schon da ist.
const REL = new Map(release.map((r) => [r.id, r]));
const glDay = (id) => { const r = REL.get(+id); return !r ? "" : r.gl ? `Global release: ${r.gl}.` : r.glEst ? `Not on Global yet, estimated ≈ ${r.glEst}.` : ""; };
const keysOf = (id) => { const n = nm(id), v = (n.match(/\(([^)]+)\)/) || [])[1]; return [n, CH[id] && CH[id].pos, v && ALIAS[v.toLowerCase()]].filter(Boolean).join(" "); };
const skillNm = (id, slot) => { const s = CH[id] && CH[id].skills && CH[id].skills[slot]; return s && s.name ? `${slot} "${title(s.name)}"` : slot; };
const pct = (x) => (x >= 0 ? "+" : "") + (x * 100).toFixed(1) + " %";
const pts = (x) => (x >= 0 ? "+" : "") + (+x).toFixed(2);
const sig = (side, t) => side + "|" + Object.values(t.end).map(Number).sort((a, b) => a - b).join(",") + "|" + (t.liOrig || t.li) + "|" + (t.subs || 0) + "|" + t.coach;
// Meta-Teams nach Signatur, mit Rang nach mittlerer Siegquote aus M.res (Global: nur gegen Global-Teams; JP: gegen alle), wie die Meta-Liste
function ranked(side, reg) {
  // wie die Meta-Liste der Seite (ranking() in peak/index.html): Pool ohne "hist"-Teams, Japan = alle Teams, Global = nur Global-Teams;
  // Angriff = mittlere Siegquote gegen alle Verteidigungen des Pools, Verteidigung = Anteil aller Angriffe, den sie hält; doppelte Aufstellungen nur einmal
  const ok = (t) => t && !t.hist && (reg === "jp" || t.global);
  const ai = M.atk.map((t, i) => i).filter((i) => ok(M.atk[i])), dj = M.def.map((t, j) => j).filter((j) => ok(M.def[j]));
  const cell = {}, auto = {}; for (const r of M.res || []) cell[r[0] + ":" + r[1]] = r[2];
  for (const r of M.resAuto || []) auto[r[0] + ":" + r[1]] = r[2]; // dieselben Teams, wenn Auto den Angreifer wählt
  const mean = (xs) => xs.reduce((x, y) => x + y, 0) / Math.max(1, xs.length);
  const def = dj.map((j) => [j, 1 - mean(ai.map((i) => cell[i + ":" + j] || 0))]).sort((x, y) => y[1] - x[1]);
  const top5 = def.slice(0, 5).map(([j]) => j);
  const list = side === "atk"
    ? ai.map((i) => [i, mean(dj.map((j) => cell[i + ":" + j] || 0)), mean(top5.map((j) => cell[i + ":" + j] || 0)), dj.every((j) => auto[i + ":" + j] != null) ? mean(dj.map((j) => auto[i + ":" + j])) : null]).sort((x, y) => y[1] - x[1])
    : def;
  const seen = new Set(), T = M[side];
  return list.filter(([i]) => { const c = T[i], k = Object.values(c.end).slice().sort().join() + "|" + c.li + "|" + (c.subs || 0); if (seen.has(k)) return false; seen.add(k); return true; });
}
// Kurzliste = Aufstellung nach den Wechseln (t.names); bei Wechseln so beschriften, sonst wirkt sie wie die Startaufstellung. Gefragt ist der Wechselplan, nicht start und end:
// Eine Verteidigung trägt in start noch das Angriffsteam, aus dem sie gebaut wurde, und wechselt nie (bis 24.12.2026 stand hier bei fast allen „after the substitutions“)
const subbed = (t) => !!((t.team && t.team.subs) || []).length;
// Siegquote für Angriff (gegen alle und gegen die fünf besten Verteidigungen) und Verteidigung (gehaltene Angriffe). Steht ein Team auf beiden Servern in der Liste, stehen beide Quoten da:
// Bis 24.12.2026 nannte der Text dort nur die von Global und sagte es nicht dazu (Global #2 = JP #3: 90 und 87 %, in Japan 88 und 68 %)
const quote = (side, win) => {
  const p = (x) => `${(x * 100).toFixed(0)} %`, one = win.gl || win.jp, both = win.gl && win.jp;
  if (side === "def") return both ? `holds ${p(win.gl[0])} of all meta attacks in Global and ${p(win.jp[0])} in Japan` : `holds ${p(one[0])} of all meta attacks`;
  return `${both ? "Global: " : ""}${p(one[0])} average win rate against all meta defenses, ${p(one[1])} against the top 5 defenses${both ? `; Japan: ${p(win.jp[0])} against all, ${p(win.jp[1])} against the top 5` : ""}`;
};
const TEAMS = {};
for (const side of ["atk", "def"]) for (const reg of ["jp", "gl"]) {
  ranked(side, reg).forEach(([i, w, all, auto], k) => {
    const t = M[side][i], key = sig(side, t); if (reg === "gl" && !t.global) return;
    // Ein Global-Team steht auch in der JP-Liste: beide Ränge nennen (sonst fehlt z. B. "JP defense team #1"). Von mehreren Teams mit derselben Endaufstellung zeigt jede Liste nur das beste,
    // und das kann je Server ein anderes sein (24.12.2026: Global-Angriff #8 startet mit Sugawara und Ushijima, JP-Angriff #23 mit Kita und Tanaka): Dann sind es zwei Einträge
    const kind = side === "atk" ? "attack" : "defense", alt = TEAMS[key], jp = reg === "gl" && alt && alt.t === t ? alt : null;
    if (alt && !jp) TEAMS[key + "|jp"] = alt;
    const win = { ...(jp && jp.win), [reg]: [w, all] };
    TEAMS[key] = { side, t, key, rank: k + 1, jpRank: jp ? jp.rank : reg === "jp" ? k + 1 : 0, win, auto: { ...(jp && jp.auto), ...(auto != null && { [reg]: auto }) }, label: `${reg === "gl" ? "Global" : "JP"} ${kind} team #${k + 1}${jp ? ` and JP ${kind} team #${jp.rank}` : ""} of the meta (${subbed(t) ? "on court after the substitutions: " : ""}${t.names.join(", ")}${t.liName ? ", libero " + t.liName : ""}; ${quote(side, win)})` };
  });
}
// „Choose Spiker“: Manche Angriffsteams nehmen immer denselben Angreifer, und nur damit stimmt ihre Siegquote. Die Seite zeigt daneben den Wert auf Auto (24.12.2026)
const spikerOf = (T) => {
  const id = +(T.t.team && T.t.team.attackRest) || 0; if (T.side !== "atk" || !id) return "";
  const l = Object.entries(T.auto).sort(([a]) => (a === "gl" ? -1 : 1)).map(([reg, v]) => [reg, Math.round(T.win[reg][0] * 100), Math.round(v * 100)]);
  return `Choose Spiker: always pick ${nm(id)}, the win rate above counts on it.${l.length ? ` On Auto ${l.map(([reg, w, v], i) => `${v} %${i ? "" : " wins"} instead of ${w} %${l.length > 1 ? ` (${reg === "gl" ? "Global" : "Japan"})` : ""}`).join(", ")}${Math.max(...l.map(([, w, v]) => w - v)) < 5 ? ", that may be luck" : ""}.` : ""}`;
};
const tierOf = (v) => { const cut = TIER.cut; for (const k of ["S", "A", "B", "C", "D", "E"]) if (v >= cut[k]) return k; return "F"; };
const slotTxt = (sl) => (!sl ? "?" : sl.kind === "li" ? "the libero spot" : sl.kind === "start" ? "starting position " + sl.s : sl.kind === "sub" ? "the substitute who comes in" : sl.kind);

const chunks = [];
const add = (kind, id, titleTxt, text, extraKeys = "") => chunks.push({ kind, id, title: titleTxt, keys: `${keysOf(id)} ${extraKeys}`.trim(), text });

// ---------- Peak-Tierliste + Begründung ----------
const tierById = {}; for (const e of TIER.list) tierById[e.id] = e;
for (const e of TIER.list) {
  const side = (k, label) => {
    const x = e[k]; if (!x) return `${label}: not measured.`;
    const team = `the ${x.rank}. best ${x.pool === "jp" ? "JP" : "Global"} ${label.toLowerCase()} team`;
    const repl = x.occ && x.occ !== e.id ? `, in place of ${nm(x.occ)}` : "";
    return `${label}: tier ${tierOf(x.v)} (${x.v >= 0 ? "+" : ""}${x.v} percentage points of win rate over the best N/R card ${nm(x.nr)} on the same spot). Measured on ${slotTxt(x.sl)} of ${team}${repl}.`;
  };
  add("peak-tier", e.id, `Peak tier list: ${nm(e.id)}`, [
    `Peak Challenge tier list of the Fly High Hub (data ${TIER.date}, engine ${TIER.ver}) for ${nm(e.id)} (${CH[e.id] ? CH[e.id].rarity + " " + CH[e.id].pos : ""}${e.g ? ", in Global" : ", rated in the Japan teams only"}).`,
    e.g ? "" : glDay(e.id),
    side("a", "Attack"), side("d", "Defense"),
    `How the tier list is made: for the two best attack and the two best defense teams of Global and JP, every character was put on every spot of his position (starter, substitute coming in, libero), against the top 5 of the other side, 40 matches per opponent, fully built (meta build, else Lv 80, max skills, own memory, potential guide). The value is the win-rate gain over the best N or R card on that spot; his best spot counts. Tiers: S from +${TIER.cut.S}, A from +${TIER.cut.A}, B from +${TIER.cut.B}, C from +${TIER.cut.C}, D from +${TIER.cut.D}, E from ${TIER.cut.E}, below that F.`,
  ].join("\n"), "peak tier tierlist rank why");
}

// ---------- Peak-Potential-Guide ----------
if (POT) for (const [id, p] of Object.entries(POT.chars || {})) {
  const alts = (arr, label, slot) => { if (!arr || arr.length < 2) return ""; const near = arr.slice(1).filter((o) => Math.abs(o[1]) <= Math.max(0.03, 2 * (o[2] || 0))); const up = arr.slice(1).filter((o) => o[1] - arr[0][1] > 0.004).sort((a, b) => b[1] - a[1])[0];   // lag etwas anderes davor, war es ein Gleichstand; rl nennt die Plätze, auf denen dann die Rolle entschied (tools/pot/rolle.cjs)
    return (near.length ? ` ${label} just as good within the noise: ${near.map((o) => o[0]).join(", ")}.` : "") + (up ? ` (${up[0]} was ${(up[1] - arr[0][1]).toFixed(2)} ahead there, no reliable lead${(p.rl || []).includes(slot) ? ", so his role decides" : ""}.)` : ""); };
  const subs = (p.subs || []).map((s) => s[0]).join(" > ");
  add("peak-pot", +id, `Peak potentials: ${nm(+id)}`, [
    `Peak Challenge potential guide of the Fly High Hub (${POT.date}, engine ${POT.ver}) for ${nm(+id)}: the best potential build in Peak matches (not Club Contest).`,
    `4-set ${p.s4}, 2-set ${p.s2}${p.b2 && p.b2 !== p.s2 ? " (2-set stat " + p.b2 + ")" : ""}. Main stats: I ${p.I || "-"}, II ${p.II || "-"}, IV ${p.IV || "-"}, VI ${p.VI || "-"}.${subs ? " Substats in this order: " + subs + "." : ""}`,
    `Role in the test: ${p.r}. Gain of the best build: ${pts(p.g)} points per set (± ${(+p.gs).toFixed(2)}).` + alts(p.f4, "4-set:", "s4") + alts(p.f2, "2-set:", "two") + alts(p.fII, "Slot II:", "II") + alts(p.fIV, "Slot IV:", "IV") + alts(p.fVI, "Slot VI:", "VI"),
    `How it was made: the character takes his position in the best Global meta team, half the matches as challenger against the top 5 Global defenses, half as defense against the top 5 Global attack teams; value = point difference per set, same seeds for every build (${POT.seeds ? POT.seeds.hi + " matches for SP/UR/SSR, " + POT.seeds.lo + " for the rest" : ""}).`,
  ].join("\n"), "peak potential potentials build set substats");
  chunks.at(-1).build = { s4: p.s4, s2: p.s2, I: p.I, II: p.II, IV: p.IV, VI: p.VI, subs: (p.subs || []).map((x) => x[0]) };
}

// ---------- "Warum diese Spieler?" + "?" (Fit) je Charakter über alle Meta-Teams ----------
const ACT = { spike: "spikes", block: "blocks", serve: "serves", receive: "receives", set: "sets", save: "saves", dump: "dumps", ace: "aces" };
const inTeams = {};
for (const [key, w] of Object.entries(WHY)) {
  const T = TEAMS[key]; if (!T) continue;
  for (const [id, p] of Object.entries(w.pl || {})) (inTeams[id] = inTeams[id] || []).push({ T, w, p, fit: FIT[key] && FIT[key].solo && FIT[key].solo[id] });
}
for (const [id, list] of Object.entries(inTeams)) {
  // stärkste Teams zuerst: Global vor JP, dann nach Rang
  list.sort((a, b) => (b.T.win.gl ? 1 : 0) - (a.T.win.gl ? 1 : 0) || a.T.rank - b.T.rank);
  // bis zu 3 Angriffs- und 3 Verteidigungsteams, damit sich beide Seiten vergleichen lassen
  const pick = [...list.filter((x) => x.T.side === "atk").slice(0, 3), ...list.filter((x) => x.T.side === "def").slice(0, 3)];
  const lines = pick.map(({ T, w, p, fit }) => {
    const acts = Object.entries(p.acts || {}).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => `${v.toFixed(1)} ${ACT[k] || k}`).join(", ");
    const points = Object.entries(p.pts || {}).filter(([, v]) => v >= 0.05).map(([k, v]) => `${v.toFixed(2)} from ${ACT[k] || k}`).join(", ");
    const abl = Object.entries(p.abl || {}).map(([g, v]) => ({ g, w: v[0], d: v[1] })).filter((x) => x.d != null).sort((a, b) => b.d - a.d);
    const key = abl.filter((x) => x.d >= 0.5).map((x) => `${skillNm(+id, x.g)} (without it the team loses ${x.d.toFixed(2)} points per set, ${pct(-x.w)} win rate)`);
    const minor = abl.filter((x) => x.d < 0.5 && x.d >= 0.15).map((x) => skillNm(+id, x.g));
    const bad = abl.filter((x) => x.d <= -0.3).map((x) => `${skillNm(+id, x.g)} (the team is even ${(-x.d).toFixed(2)} points per set better without it)`);
    return `- In the ${T.label} (team win rate ${(w.w * 100).toFixed(0)} %, ${pts(w.d)} points per set vs the top 5): per match ${(+p.court).toFixed(1)} rallies on court${acts ? ", " + acts : ""}${points ? "; points per match " + points : ""}.` +
      (key.length ? ` Most important: ${key.join("; ")}.` : " No single skill decides (each under 0.5 points per set).") + (minor.length ? ` Helps a little: ${minor.join(", ")}.` : "") + (bad.length ? ` Hurts: ${bad.join("; ")}.` : "") +
      (fit ? ` The team without him (best N/R instead): ${pct(-fit[0])} win rate, ${pts(-fit[1])} points per set.` : "");
  });
  add("peak-why", +id, `Peak meta role: ${nm(+id)}`, [
    `"Why these players?" of the Peak meta teams on the Fly High Hub (measured 12.11.2026, team ranks from the meta of ${M.date}) for ${nm(+id)}: what he does in the meta teams and which part of his kit matters (each skill slot switched off on its own, same seeds, against the top 5 of the other side).`,
    ...lines, `(He is in ${list.filter((x) => x.T.side === "atk").length} attack and ${list.filter((x) => x.T.side === "def").length} defense meta teams with this data${pick.length < list.length ? "; the best 3 of each side are shown" : ""}.${list.some((x) => x.T.side === "def") ? "" : " No defense team with this data."})`,
  ].filter(Boolean).join("\n"), "peak meta why role skills important team");
}

// ---------- "Bald in Global": was ein kommender Charakter bringt ----------
const soon = {}; // je Karte die Zugewinne in CC und Peak, für die kurze Liste im Prompt (soonText)
const zahl = (x) => (x > 0 ? "+" : x < 0 ? "−" : "") + String(Math.abs(x)).replace(".", ",");
const ganz = (x) => Math.round(100 * x) + " %", seiten = [["atk", "Angriff", "attack", "wins"], ["def", "Abwehr", "defense", "holds"]];
const teamOf = {}; for (const side of ["atk", "def"]) for (const t of M[side]) teamOf[sig(side, t)] = teamOf[sig(side, t)] || t;
for (const [id, teams] of Object.entries(UP)) {
  const rows = Object.entries(teams).map(([key, u]) => ({ T: TEAMS[key], u })).filter((x) => x.T).sort((a, b) => b.u.dd - a.u.dd), own = OWN[id] || {}, best = UPI.best;
  // „hilft“ wie auf der Seite (helps in peak-up-v3.js): mehr, als der Zufall bei so vielen Matches ausmacht, und mindestens drei Punkte Siegquote oder ein halber Punkt pro Satz
  const hilft = rows.filter(({ u }) => u.dd > 1.96 * u.se && u.dw > 1.96 * u.sw && (u.dw >= 0.03 || u.dd >= 0.5));
  // Urteil wie das Schild auf der Seite: neues bestes Team (sein eigenes schlägt das beste ohne ihn, das zur selben Zeit geht, um mindestens vier Punkte), sonst
  // echtes Upgrade (ein Tausch schlägt das beste Team von heute um mindestens vier Punkte), sonst kleines (er hilft nur einem schwächeren Team), sonst keins
  const stark = hilft.find(({ T, u }) => u.w + u.dw - best[T.side].w >= 0.04), top = stark || hilft[0], wo = top && `${top.T.side === "atk" ? "Angriff" : "Abwehr"} ${ganz(top.u.w)} → ${ganz(top.u.w + top.u.dw)}`;
  const ziel = seiten.filter(([k]) => own[k]), mehr = ziel.filter(([k]) => own[k].w - own[k].no >= 0.04);
  // ab wann: nur die Seiten zählen, auf denen er vorn ist (ein schwächeres Team der anderen Seite kann später dran sein)
  const ab = mehr.map(([k]) => own[k].need).sort((a, b) => H.SP_ORDER.indexOf(b) - H.SP_ORDER.indexOf(a))[0], spaeter = mehr.length && +ab !== +id;
  const eigen = (l) => l.map(([k, de]) => `${de} ${ganz(own[k].w)}, bestes ohne ihn ${ganz(own[k].no)}`).join("; ");
  soon[id] = { peak: mehr.length ? `neues bestes Team${spaeter ? ` (geht erst ab ${nm(ab)})` : ""}: ${eigen(mehr)}` : stark ? `echtes Upgrade: getauscht ${wo}` : top ? `kleines Upgrade: hilft nur einem schwächeren Team, getauscht ${wo}` : `kein Upgrade${ziel.length ? ` (eigenes Team ${eigen(ziel)})` : ""}` };
  add("peak-soon", +id, `Peak value for Global: ${nm(+id)}`, [
    `${glDay(id)} "Soon in Global" of the Peak page for ${nm(+id)}, measured ${UPI.date} with simulator ${UPI.ver}: every value from ${UPI.n} matches against the ${UPI.opp} best Global teams of the other side (about ±3 points of win rate; opponents getting him too is not counted).`,
    ...ziel.map(([k, , en, does]) => { const t = teamOf[own[k].sig], miss = t && [...new Set([...Object.values(t.end), t.li].map(Number))].filter((x) => !H.isGlobal(x) && x !== +id).map(nm);
      return `- Best calculated ${en} team with him: ${does} ${ganz(own[k].w)} (best one without him at that time: ${ganz(own[k].no)}; best Global ${en} team today: ${ganz(best[k].w)}).${t ? ` Players: ${t.names.join(", ")}${t.liName ? ", libero " + t.liName : ""}.` : ""}${miss && miss.length ? ` Also needs ${miss.join(", ")}, not on Global yet; possible from ${nm(own[k].need)}.` : ""}`; }),
    ziel.length ? "" : "- No team built around him has been calculated yet.",
    `Swapped into one of the ${UPI.top} best Global attack and defense teams of today, on his best spot:`,
    ...rows.map(({ T, u }) => `- ${T.label}: in place of ${nm(u.out)}${u.sp ? " and always as Choose Spiker" : ""} ${pts(u.dd)} points per set, win rate ${ganz(u.w)} -> ${ganz(u.w + u.dw)}.`),
    rows.length ? "" : "- No spot of his position in these teams.",
    mehr.length ? `Verdict: a new best team: a team built around him beats every other Global ${mehr.map((x) => x[2]).join(" and ")} team possible at that time${spaeter ? `, but only once ${nm(ab)} is out` : ""}.${top ? "" : " Only swapped into today's teams he adds nothing."}`
      : stark ? `Verdict: a real upgrade for today's best Global teams (best: ${top.T.label.split(" (")[0]}).` : top ? `Verdict: a small upgrade: he only helps a weaker Global team (best: ${top.T.label.split(" (")[0]}).` : "Verdict: no upgrade for Global Peak.",
  ].filter(Boolean).join("\n"), "peak soon coming to global upgrade pull worth own team");
}

// ---------- Peak-Meta-Teams: ganze Aufstellung, Wechsel, Coach, Bank mit Begründung, N-Libero, Wert jedes Spielers ----------
// peak-bench-why.js läuft mit einer Mini-Seite (Sprache Englisch) und liefert den Satz der Seite je Bankspieler
c.document = { createElement: () => ({}), head: { appendChild() {} }, documentElement: { lang: "en" } };
c.localStorage = { getItem: (k) => (k === "peak.lang" ? '"en"' : null), setItem() {} };
try { vm.runInContext(rd("peak/peak-bench-why.js"), c); } catch (e) { console.log("peak-bench-why.js: " + e.message); }
// "?" der Meta-Teams (peak-fit.js): die Seite gibt dialogHtml(side, team) frei; mit Mini-Seite (Englisch) laufen lassen und als Text nehmen
// eine leere #view, damit inject() einmal läuft und die Texte auf Englisch stellt; ohne H.ART (Bilder), damit kein SVG im Text landet
const VIEW = { querySelectorAll: () => [] };
c.document.readyState = "complete"; c.document.getElementById = (id) => (id === "view" ? VIEW : null); c.requestAnimationFrame = () => 0;
c.MutationObserver = function () { this.observe = () => {}; };
const ART = H.ART; H.ART = undefined;
try { vm.runInContext(rd("peak/peak-fit.js"), c); } catch (e) { console.log("peak-fit.js: " + e.message); }
const ent = (s) => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const fitText = (side, t) => {
  if (!c.PEAK_FIT_UI) return "";
  let h; try { h = c.PEAK_FIT_UI.dialogHtml(side, t); } catch (e) { return ""; }
  h = h.replace(/<button[\s\S]*?<\/button>/g, "").replace(/<span class="pf-ini"[^>]*>[\s\S]*?<\/span>/g, "")
    .replace(/<h3[^>]*>/g, "\n").replace(/<h4[^>]*>/g, "\n## ").replace(/<\/h[34]>/g, ":").replace(/<div class="pf-p">/g, "\n* ")
    .replace(/<div class="pf-h">/g, "\n  ").replace(/<\/div>\s*<ul>/g, " ").replace(/<li[^>]*>/g, "\n  - ").replace(/<small>/g, " (").replace(/<\/small>/g, ")")
    .replace(/<span class="pf-bt">/g, " [bond ").replace(/<span class="pf-num">/g, " [").replace(/<span class="pf-ch">/g, " ").replace(/<br>/g, " ");
  h = h.replace(/(\[(?:bond )?[^\]<]*)<\/span>/g, "$1]").replace(/<[^>]+>/g, "");
  return ent(h).split("\n").map((l) => l.replace(/\s+/g, " ").trimEnd()).filter((l) => l.trim()).join("\n");
};
const LIX = (() => { const m = rd("peak/peak-meta-li.js").match(/const LI = (\{.*?\});/); return m ? JSON.parse(m[1]) : {}; })();
// Welchen Libero die Seite zeigt: Wo er kaum zählt, tauscht peak-meta-li.js ihn dort gegen den N-Libero. Es zählt der fertige Stand, den die Seite lädt, nicht der Schlüssel des Teams:
// Der Tausch läuft vor peak-sub-fix.js, das danach Wechsel ändert (24.12.2026: Bei Team #4 stand deshalb hier ein Libero, den die Seite nicht zeigt)
const SHOWN = (() => { const p = {}, { datei } = require("../peak-seite.cjs"); p.window = p; vm.runInNewContext(rd("peak/" + datei(rd("peak/index.html"), "meta")), p); return p.PEAK_META; })();
for (const T of Object.values(TEAMS)) {
  const x = SHOWN[T.side][M[T.side].indexOf(T.t)]; if (!x || Object.values(x.end).join() !== Object.values(T.t.end).join()) throw new Error(`Peak: ${T.label.slice(0, 40)} steht im fertigen Stand der Seite woanders (python3 tools/peak-schlank.py)`);
  T.libero = +x.li || 0; T.swapped = !!x.liOrig;
}
// Begründung wie auf der Seite; Zahlen gibt es nur für Teams, die dort nachgemessen sind (sonst stünde ein Fragezeichen da)
const benchLine = (side, t, id) => String(H.peakBenchWhy(t, id) || "no reason known").replace(/: \? points per set/, "");
const paText = (x) => { const p = H.paById(x.t); if (!p) throw new Error("Coach-PA unbekannt: " + x.t); return `${x.pos} (${H.PA_TIER[p.t] || p.t}): ${String(p.txt).replace(/\{(\d+)\}/g, (m, i) => (x.v && x.v[+i] != null ? x.v[+i] : m))}`; };
const pasOf = (co) => (((co && co.pas) || []).filter(Boolean).length ? ` Coach PAs: ${co.pas.filter(Boolean).map(paText).join(" | ")}.` : "");
const coachNm = (id) => ((RAW.coaches || []).find((x) => x.id === +id) || {}).name || "coach " + id;
const memOf = (p) => (p && p.memory && p.memory.id ? memNm(p.memory.id) : null);
// Global-Team mit einer Karte oder Memory, die es dort noch nicht gibt (global.cjs)
const missing = require("./global.cjs")({ release, made });
const notYet = (team) => {
  const x = missing(team); if (!x) return "";
  const never = x.never.map((r) => `${r.mem ? `the memory ${memNm(r.mem)} is not on Global so far, its card` : nm(r.id)} had no Global banner so far (≈ ${r.glEst}, estimate)`);
  return [x.last ? `Newest ${x.last.mem ? "memory" : "card"} it needs: ${x.last.mem ? memNm(x.last.mem) : nm(x.last.id)}, on Global from ${x.last.gl}.` : "", never.length ? `Not playable on Global exactly like this: ${never.join("; ")}.` : ""].filter(Boolean).join(" ");
};
for (const [key, T] of Object.entries(TEAMS)) {
  const t = T.t, tm = t.team || {}, slots = tm.slots || {};
  const start = Object.entries(slots).map(([s, p]) => `pos ${s} ${nm(p.id)}${memOf(p) ? " (memory " + memOf(p) + ")" : ""}`).join("; ");
  const subs = (tm.subs || []).map((x) => `${nm(+x.in)} for ${nm(+x.out)} after rally ${x.afterRally}`).join("; ");
  const ins = new Set((tm.subs || []).map((x) => +x.in));
  const bench = (tm.bench || []).filter((p) => p && !ins.has(p.id)).map((p) => `${nm(p.id)}: ${benchLine(T.side, t, p.id)}`);
  const li = LIX[T.key];
  const fit = FIT[T.key];
  const solo = fit && fit.solo ? Object.entries(fit.solo).sort((a, b) => b[1][1] - a[1][1]).map(([id, v]) => `${nm(+id)} ${(+v[1]).toFixed(2)} points per set and ${(v[0] * 100).toFixed(1)} % win rate`).join(", ") : "";
  const pairs = fit && fit.pair ? fit.pair.map(([a, b, dw, dd]) => `${nm(a)} + ${nm(b)} ${dd >= 0 ? "work better together than alone (" + pts(dd) : "overlap (" + pts(dd)} points per set beyond their single values)`).join("; ") : "";
  const fx = fitText(T.side, t);
  chunks.push({ kind: "peak-team", id: key, max: 9500, title: `Peak meta: ${T.label.split(" (")[0]}`,
    keys: `peak meta team ${T.win.gl ? "global" : "jp japan"} ${T.side === "atk" ? "attack offense" : "defense defence"} #${T.rank}${T.rank <= 3 ? " best top" : ""}${T.win.gl && T.jpRank ? ` jp japan #${T.jpRank}${T.jpRank <= 3 ? " best top" : ""}` : ""} ${t.names.join(" ")} ${t.liName || ""}`,
    text: [
      `Peak Challenge meta team (${M.date}, simulator ${M.resEngine}): ${T.label}.`,
      `Lineup at kick-off: ${start}. Libero ${t.liName || (tm.libero ? nm(tm.libero.id) : "none")}${tm.libero && memOf(tm.libero) ? " (memory " + memOf(tm.libero) + ")" : ""}, libero plays for ${t.liberoFor || tm.liberoFor || "?"}.`,
      spikerOf(T),
      subs ? `Substitutions: ${subs}.` : T.side === "def" ? "No sub plan (a defense does not sub, only libero and auto switch)." : "No substitutions.",
      `Coach: ${tm.coach && tm.coach.id ? coachNm(tm.coach.id) + (tm.coach.target ? ", bonus on " + (tm.coach.target === "random" ? "a random player" : nm(+tm.coach.target)) : "") : "?"}.${pasOf(tm.coach)}${tm.blockLead ? " Block leader " + nm(+tm.blockLead) + "." : ""}${(tm.opening || []).length ? " Opening spikes " + [...new Set(tm.opening.map((x) => nm(+x)))].join(", ") + "." : ""}`,
      T.win.gl ? notYet(tm) : "",
      bench.length ? `Bench players who never play: ${bench.join(" | ")}.` : "",
      li ? (li.s ? `Libero check: without its libero (N libero ${nm(3212)} instead) the team loses only ${Math.abs(li.dd).toFixed(2)} points per set and ${(Math.abs(li.dw) * 100).toFixed(1)} % win rate (${li.n} matches), so the libero hardly matters here${T.swapped ? " and the page shows the N libero" : ""}.` : `Libero check: the libero matters here (with an N libero instead the team loses ${Math.abs(li.dd).toFixed(2)} points per set and ${(Math.abs(li.dw) * 100).toFixed(1)} % win rate).`) : "",
      solo ? `Value of each player = what the team loses with the best N/R card instead of him (${fit.n} matches): ${solo}.` : "",
      pairs ? `Pairs: ${pairs}.` : "",
      fx ? `The page's "?" for this team (why the players fit: bonds, who gives whom what):\n${fx}` : "",
      `More per player: search "<name> peak meta role".`,
    ].filter(Boolean).join("\n") });
}

// ---------- CC: Bald in Global und Meta im Zeitverlauf (HFH.SOON / HFH.SOON_WHY der CC-Seite) ----------
{
  // the "?" texts of "Soon in Global" live in their own file since tools/cc-schlank.py moved them (cc/data/soon_extra.<hash>.js)
  const extra = fs.readdirSync(path.join(dir, "cc", "data")).filter((f) => /^soon_extra\..*\.js$/.test(f)).map((f) => fs.readFileSync(path.join(dir, "cc", "data", f), "utf8")).join("\n");
  const h = require("../cc-seite.cjs")((f) => fs.readFileSync(path.join(dir, f), "utf8")) + "\n" + extra;
  const grab = (k) => { const tag = "HFH." + k + " = ", i = h.indexOf(tag); if (i < 0) return null; let j = i + tag.length, d = 0; const s = j; for (; j < h.length; j++) { const ch = h[j]; if (ch === "{" || ch === "[") d++; else if (ch === "}" || ch === "]") { d--; if (!d) { j++; break; } } } return JSON.parse(h.slice(s, j)); };
  const S = grab("SOON"), SW = grab("SOON_WHY") || {}, ORDER = grab("SP_ORDER") || [], LAST = +((h.match(/HFH\.GLOBAL_LAST = (\d+)/) || [])[1] || 0);
  // die Fassung, mit der diese Werte gemessen sind, nicht die der Seite; liegt sie vor den letzten neuen Regeln (hub/genau.js), steht das dabei
  const VER = S.ver + (G.old(S.ver) ? `, before the new rules of ${G.RULES}` : "");
  const gi = ORDER.indexOf(LAST);
  // Die vier Global-Bestteams aus „Beste Teams“: wer drin ist, was der beste Ersatz auf seinem Platz kostet (c, Name a), ihr Score. Steht ein Team nicht in der Zeitachse und ist es stärker als ihr heutiger
  // Abschnitt, sind Zeitachse und Tausch-Werte noch mit dem Team davor gerechnet. Die Seite sagt das (newerHtml in „Bald in Global“), Bot und Web-Chat sagen es hier.
  const warum = konst(h, "const BEST_WHY"), key = (l) => [...new Set([...l].filter(Boolean).map(Number))].sort((a, b) => a - b).join();
  const GT = Object.fromEntries([["receive", "R"], ["power", "P"], ["quick", "Q"], ["block", "B"]].map(([o, k]) => {
    const t = konst(h, `const BEST_B_G_${k}`), w = warum[`b_g_${k.toLowerCase()}`];
    return [o, { ids: new Set([...Object.values(t.slots || {}), t.libero, ...(t.bench || [])].filter((x) => x && x.id).map((x) => +x.id).concat((t.subs || []).filter((x) => x && x.in).map((x) => +x.in))), sc: w.score, rows: w.rows }];
  }));
  const heute = (o) => ((S && S.tl && S.tl[o]) || []).find((g) => g.a <= gi && gi <= g.b);
  const neuer = Object.keys(GT).filter((o) => heute(o) && GT[o].sc > heute(o).sc * 1.01 && !S.tl[o].some((g) => key([...g.s, ...g.e, g.li, ...(g.x || [])]) === key(GT[o].ids)));
  const drin = (id) => Object.keys(GT).filter((o) => GT[o].ids.has(id)).map((o) => { const r = GT[o].rows.find((x) => x.n === nm(id)); return { o, c: r && r.c != null ? r.c : null, a: r && r.a }; });
  // bis zu welcher Karte die Teams reichen: mindestens die letzte SP-Karte, die eins davon braucht
  const last = ORDER[Math.max(gi, ...Object.values(GT).flatMap((t) => [...t.ids].map((id) => ORDER.indexOf(id))))];
  Object.defineProperty(soon, "last", { value: nm(last), enumerable: false });
  Object.defineProperty(soon, "neuer", { value: neuer.map((o) => ({ o, sc: GT[o].sc })), enumerable: false });
  const OPP = { receive: "Receive", power: "Power", quick: "Quick", block: "Block" };
  const HOW = { end: "on the court at the end (after the subs)", start: "as a starter", bench: "on the bench", li: "as libero" };
  // SOON.up rechnet seit dem 24.12.2026 mit den Global-Werten der Karten. Zwei Karten sind in Japan stärker (HFH.GL_VALUES im Rechenkern): Shirabu (Blazing Beach) mit größeren
  // S3-Werten, Kita (Fireworks Festival) mit der Specialty Power. Ihr CC-Rang kommt aus der Japan-Tierliste, das steht dann dabei.
  const JP_STAERKER = new Set(["5205", "5304"]);
  // SOON.up setzt die Karte nur in die heutigen Global-Teams. Für Karten, um die herum ein ganz neues Team entsteht, sagt das nichts: Bokuto (School Festival) bringt so 0 %. Wie viel
  // stärker das beste Team ab ihrem Tag ist, steht in der Zeitleiste (nd = letzte Karte, die das Team braucht). Die Global-Teams von heute (S.now) sind aber viel gründlicher gesucht
  // (S.search[1]) als die Teams späterer Zeitpunkte (q, S.search[0]). Der Abstand der Scores ist dann nur das Mindeste (Bokuto +5 statt +24 %), S.fair vergleicht zwei Teams derselben Suche.
  const fairAt = (o, k) => Object.entries((S.fair || {})[o] || {}).reduce((v, [i, x]) => (+i <= k ? x : v), 1), fresh = {};
  if (S && S.tl) for (const [o, segs] of Object.entries(S.tl)) for (let k = Math.max(gi, S.now || 0) + 1; k < ORDER.length; k++) {
    const g = segs.find((x) => x.a === k && x.nd === k), vor = segs.find((x) => x.a < k && k - 1 <= x.b), gleich = (fairAt(o, k) / fairAt(o, k - 1) - 1) * 100, d1 = g ? g.d1 ?? (g.sc / vor.sc - 1) * 100 : 0;
    // wie gains() in cc/index.html: auch dann „about“, wenn zwei gleich gründliche Suchen klar mehr zeigen (gegen Power ab Yamaguchi (Halloween) steht das heutige Team mit ihm statt eines neuen)
    const etwa = !!S.fair && (!g || !!g.q || gleich >= Math.max(1, d1 + 1)), pct = etwa ? Math.round(gleich) : Math.round(d1 * 10) / 10;
    if (g || pct >= 1) (fresh[ORDER[k]] = fresh[ORDER[k]] || {})[o] = { pct, etwa, text: g ? `vs ${OPP[o]} ${g.sc} M instead of ${vor.sc} M (${etwa ? "about " : ""}+${pct} %)` : `vs ${OPP[o]} about +${pct} % (a finished team with him is not found yet)` };
  }
  if (S && S.up) for (const [id, all] of Object.entries(S.up)) {
    if (!CH[id]) continue;
    const neu = fresh[id] || {}, neuBest = Math.max(0, ...Object.values(neu).map((x) => x.pct)), jpOnly = JP_STAERKER.has(id);
    const rows = Object.entries(all).map(([o, u]) => `- vs ${OPP[o] || o}: ${u.in ? `he is already in this team (${u.base} M).` : `${u.d ? (u.d > 0 ? "+" : "") + u.d + " % score" : "no gain"}${u.out ? ", " + (HOW[u.how] || u.how) + " in place of " + nm(u.out) : u.how === "bench" ? (u.d > 0 ? ", already from the free bench spot" : " (would only sit on the bench)") : ""} (team now ${u.base} M).`}`);
    const best = Math.max(...Object.values(all).map((u) => u.d || 0)); soon[id] = { ...soon[id], cc: Object.fromEntries(Object.entries(all).map(([o, u]) => [o, u.in ? null : u.d || 0])), neu: Object.fromEntries(Object.entries(neu).map(([o, x]) => [o, x.pct])), jpOnly, drin: drin(+id) };
    const inTeams = drin(+id), teuer = Math.max(0, ...inTeams.map((x) => -(x.c || 0)));
    add("cc-soon", +id, `CC value for Global: ${nm(+id)}`, [
      `${glDay(id)} "Soon in Global" of the CC simulator (${VER}) for ${nm(+id)}: what he adds to the four best Global Club Contest teams (best swap per team, score of the team search).`,
      jpOnly ? "The numbers below use his Global values. In Japan he is stronger." : "",
      ...rows, neuBest ? `New best team from his release on (he is the last card it needs): ${Object.values(neu).map((x) => x.text).join(", ")}. The teams: "CC meta over time vs …".${Object.values(neu).some((x) => x.etwa) ? ` "about" compares two teams from the same search of ${S.search[0]}. Today's Global teams were searched again on ${S.search[1]}, far more thoroughly, so the gap between the two scores is only the least he brings.` : ""}` : "",
      inTeams.length ? `He plays in ${inTeams.length === 4 ? "all four" : `${inTeams.length} of the four`} best Global teams of today: ${inTeams.map((x) => `vs ${OPP[x.o]}${x.c == null ? "" : ` (with the best replacement on his spot, ${x.a}: ${x.c} %)`}`).join(", ")}.` : "",
      inTeams.length ? (inTeams.every((x) => x.c == null) ? "Verdict: part of today's best Global CC teams, what a replacement costs is not measured." : teuer >= 8 ? `Verdict: a key card of today's best Global CC teams, hard to replace (up to -${teuer} %).` : teuer >= 3 ? `Verdict: part of today's best Global CC teams, a replacement costs up to ${teuer} %.` : `Verdict: he is in today's best Global CC teams, but easy to replace there (${teuer} % at most), so no must-pull for the Club Contest.`) : neuBest >= 5 && best < neuBest - 1 ? `Verdict: a ${neuBest >= 15 ? "very big" : "real"} upgrade for Global CC with a new team that has him, up to +${neuBest} %. ${best > 0.5 ? "Only swapped into today's teams he adds less." : "Only swapped into today's teams he adds nothing, so never judge him by that."}` : best >= 5 ? "Verdict: a big upgrade for Global CC." : best >= 2 ? "Verdict: a real upgrade for some Global CC teams." : best > 0.5 ? "Verdict: a small upgrade for Global CC." : neuBest > 0 ? `Verdict: a new Global CC team with him gains up to +${neuBest} %. Swapping him into the current teams alone adds little.` : "Verdict: brings the best Global CC teams almost nothing.",
      neuer.length ? `Careful: ${neuer.length === 4 ? "all four" : neuer.map((o) => OPP[o]).join(", ")} best Global teams were replaced by stronger ones after these swaps were measured (now ${neuer.map((o) => `vs ${OPP[o]} ${GT[o].sc} M`).join(", ")}). The swap numbers and the "New best team" line still compare with the teams before them, so in the new teams a card may add less.`
        : `The four teams were searched with the cards up to ${nm(last)}; cards that came to Global later are not in them.`,
    ].filter(Boolean).join("\n"), "cc club contest soon coming to global upgrade pull worth");
  }
  if (S && S.tl) for (const [o, segs] of Object.entries(S.tl)) {
    const lines = segs.map((g) => {
      // kurz, damit alle Zeitpunkte in einen Eintrag passen: Kurznamen, Score, Hauptangreifer und Konter aus dem "?" der Seite
      const sh = (id) => (H.shortName ? H.shortName(CH[id] ? CH[id].name : String(id)) : nm(id));
      const from = sh(ORDER[g.a]), to = sh(ORDER[g.b]), names = (g.e || []).map(sh).join(", ");
      const iw = SW[`${o}_${g.a}`] && SW[`${o}_${g.a}`].intro && SW[`${o}_${g.a}`].intro[1];
      const why = iw ? " " + iw.slice(0, g.a === S.now ? 1 : 2).join(" ") : "";
      // Ab wann dieser Abschnitt in Global gilt: der Tag seiner ersten Karte (feste Marken "Global ist hier" waren nach der nächsten Karte falsch)
      const r = REL.get(ORDER[g.a]), mark = r && r.gl ? `, Global since ${r.gl}` : r && r.glEst ? `, not on Global yet (≈ ${r.glEst})` : "";
      return `- ${from}${g.b !== g.a ? "–" + to : ""}${mark}: ${g.sc} M; ${names}${g.li ? ", Li " + sh(g.li) : ""}.${why}`;
    });
    chunks.push({ kind: "cc-time", id: o, max: 6500, title: `CC meta over time vs ${OPP[o] || o}`, keys: `cc club contest meta over time timeline soon global future best team ${o} ${OPP[o] || o}`,
      text: [`"Meta over time" of the CC simulator (${VER}): the best Club Contest team against opponent specialty ${OPP[o] || o} at each point of the SP release order (all non-SP cards plus the SP cards out by then). Global is in the last row whose date has passed. Score in millions, fully built.`,
        ...(S.fair ? [`Today's Global team (from ${nm(ORDER[S.now])} on) was searched again on ${S.search[1]}, far more thoroughly than the teams after it (${S.search[0]}). The real steps at later cards are therefore bigger than the scores below show. With two teams searched equally long: ${ORDER.slice(S.now + 1).filter((id) => fresh[id] && fresh[id][o]).map((id) => `${nm(id)} ${fresh[id][o].etwa ? "about " : ""}+${fresh[id][o].pct} %`).join(", ")}.`] : []),
        ...(neuer.includes(o) ? [`Careful: today's best Global team vs ${OPP[o]} is newer than this timeline and stronger: ${GT[o].sc} M. Its line-up is in "Best CC team Global vs ${OPP[o]}".`] : []), ...lines].join("\n") });
  }
}

// ---------- Änderungsprotokoll des Simulators (HFH.CHANGELOG, neueste zuerst); Peak hat seit 23.12.2026 keine eigene Kopie mehr ----------
// CC und Peak rechnen mit demselben Kern. Wer nach Peak fragt, bekommt deshalb eigene Einträge, aber nur mit den Punkten, die Peak nennen.
// Erklären, wie jede Funktion der Seiten arbeitet. Ein Eintrag je Version; neuere Einträge gelten vor älteren.
const readLog = (file) => {
  if (!file || !fs.existsSync(file)) return null;
  const h = fs.readFileSync(file, "utf8"), tag = "HFH.CHANGELOG = [", i = h.indexOf(tag);
  if (i < 0) return null;
  let j = i + tag.length - 1;
  // bis zum ersten "];" am Zeilenanfang, das sich auswerten lässt
  for (let k = h.indexOf("\n];", j); k > 0; k = h.indexOf("\n];", k + 1)) {
    try { return vm.runInNewContext("(" + h.slice(j, k + 2) + ")"); } catch (e) { /* weiter suchen */ }
  }
  return null;
};
const clean = (t) => String(t).replace(/<[^>]+>/g, "").replace(/\bE[m]re\w*/g, "Emder").replace(/\bHenning\b/g, "").replace(/\s+/g, " ").trim();
// Spätere Fassungen haben diesen Wert berichtigt. Das Protokoll selbst bleibt, wie es war (Teil des Simulator-Kerns), der Bot soll ihn aber nicht mehr nennen.
const FIXED = { "4.63.236": ["loses the +500 Basic Stats", "loses the +1000 Basic Stats (this entry first said +500, corrected in 4.63.246)"] };
const fixed = (v, items) => { const f = FIXED[v]; if (!f) return items; if (!items.some((x) => x.includes(f[0]))) throw new Error(`Protokoll ${v}: Stelle zum Berichtigen fehlt`); return items.map((x) => x.replace(f[0], f[1])); };
const seenLog = new Set(); // gleiche Einträge nur einmal
for (const [page, file] of [["CC simulator", path.join(dir, "cc", "data", fs.readdirSync(path.join(dir, "cc", "data")).find((f) => /^changelog\./.test(f)) || "changelog.js")]]) {
  const log = readLog(file);
  if (!log) throw new Error("kein Änderungsprotokoll: " + page);
  for (const e of log) {
    // Der Bot soll nichts über private Server sagen (web-regeln.md), darum steht das Wort auch nicht im Wissen
    const items = fixed(e.v, (e.en || e.de || []).map((x) => clean(x).replace(/private server/gi, "test server")).filter(Boolean));
    const sig = items.join(" | ");
    if (!items.length || seenLog.has(sig)) continue;
    seenLog.add(sig);
    chunks.push({ kind: "changelog", id: page + " " + e.v, max: 2500, title: `${page} update ${e.v} (${e.date})`,
      // "latest changes" meint immer die neueste Version, auch wenn das Wort in ihrem Text nicht vorkommt
      keys: `${page.toLowerCase()} update changelog new feature how does it work ${e.v}${e === log[0] ? " latest changes letzte Änderungen" : ""}`,
      text: `What version ${e.v} (${e.date}) changed: update log of the ${page} page of the Fly High Hub. Newer versions override older ones.\n` + items.map((x) => "- " + x).join("\n") });
    const pk = items.filter((x) => /\bPeak\b/.test(x));
    if (pk.length) chunks.push({ kind: "changelog", id: "Peak simulator " + e.v, max: 2500, title: `Peak simulator update ${e.v} (${e.date})`,
      keys: `peak simulator update changelog new feature how does it work ${e.v}`,
      text: `What version ${e.v} (${e.date}) changed for the Peak simulator of the Fly High Hub. CC and Peak share one engine, so the rule changes in the CC simulator updates apply to Peak too unless they say otherwise. Newer versions override older ones.\n` + pk.map((x) => "- " + x).join("\n") });
  }
}

// Kurze Liste für den Prompt: neue und kommende Karten mit Global-Tag, was sie den besten Global-Teams in CC und in Peak bringen
const VIER = ["receive", "power", "quick", "block"], vier = (x) => VIER.map((o) => (x[o] == null ? "–" : zahl(x[o]))).join(" / ") + " %";
const soonText = (rank) => [`## Neu und bald in Global: Was bringt die Karte?`,
  `Reihenfolge nach Global-Datum. Rang = CC-Tierliste in Japan mit dem eigenen Bestteam der Karte, das ist ihre Bewertung. Getauscht = Score der vier heutigen Global-Bestteams mit der Karte auf dem besten Platz, gegen Receive / Power / Quick / Block (– = sie ist schon im Team). Neues Team = so viel stärker wird das beste Global-Team ab dem Tag, an dem sie dazukommt, verglichen mit einem gleich gründlich gesuchten Team ohne sie (– = kein neues Team gegen diesen Gegner). In CC ist unter etwa ±1 % kein Unterschied. Peak = Siegquote gegen die fünf besten Global-Teams der anderen Seite, auf etwa ±3 Punkte genau: im besten gerechneten Team mit der Karte und getauscht in eins der drei besten Teams von heute.`,
  `Steht bei einem Gegner ein neues Team, gilt dieser Wert, sonst der Tausch. Die heutigen Global-Teams wurden mit den Karten bis ${soon.last} gesucht, spätere Karten stehen deshalb noch in keinem davon.`,
  ...(soon.neuer.length ? [`ACHTUNG: Die Global-Bestteams wurden danach durch stärkere ersetzt (jetzt ${soon.neuer.map((x) => `gegen ${x.o[0].toUpperCase() + x.o.slice(1)} ${String(x.sc).replace(".", ",")} Mio.`).join(", ")}). „Getauscht“ und „Neues Team“ vergleichen noch mit den Teams davor: Den neuen Teams bringt eine kommende Karte eher weniger. „Im Bestteam“ gilt dagegen für die neuen Teams.`] : []),
  ...Object.keys(soon).filter((id) => CH[id] && soon[id].cc).sort((a, b) => { const d = (id) => { const r = REL.get(+id) || {}; return r.gl || r.glEst || "9999"; }; return d(a) < d(b) ? -1 : d(a) > d(b) ? 1 : a - b; }).map((id) => {
    const r = REL.get(+id) || {}, { cc, neu, peak, jpOnly } = soon[id], day = r.gl ? `in Global ab ${r.gl}` : r.glEst ? `in Global etwa ab ${r.glEst}` : "Global-Datum offen";
    return `- ${nm(+id)} (${CH[id].rarity} ${CH[id].pos}), ${day}: CC-Rang ${rank(+id) || "offen"}${jpOnly ? " mit den Japan-Werten, in Global ist er schwächer" : ""}, getauscht ${vier(cc)}${Object.keys(neu).length ? `, neues Team ${vier(neu)}` : ""}${soon[id].drin.length ? `, im Bestteam gegen ${soon[id].drin.map((x) => x.o[0].toUpperCase() + x.o.slice(1) + (x.c == null ? "" : ` (mit dem besten Ersatz ${zahl(x.c)} %)`)).join(", ")}` : ""}; Peak ${peak || "nicht gemessen"}`;
  })].join("\n");
return { chunks, nm, coachNm, pasOf, soonText, engine: H, peakPot: POT, peakTeams: TEAMS, peakMeta: M, tierData: TIER, sources: { tier: TIER.date, pot: POT && POT.date, meta: M.date } };
};
