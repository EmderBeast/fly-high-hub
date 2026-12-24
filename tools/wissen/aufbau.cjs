// Zwei Übersichten für Einsteiger (24.12.2026): „Auto oder von Hand?“ und „Wie baue ich ein Team?“. Bis dahin fanden „manual or auto“ und „does auto play well“ den Preis
// zum Leveln, „how many setters do I need“ eine Liste aller Zuspieler. Was Auto kostet, misst tools/reso/auto.cjs (fest/auto.json). Jede Zahl trägt den Schlüssel ihres
// Teams (teamkey.cjs): Steht inzwischen ein anderes auf der Seite, bleibt sie draußen, bis jemand neu misst. Die Positionen zählt dieser Bau aus den Teams selbst.
"use strict";
const fs = require("fs"), path = require("path"), teamKey = require("./teamkey.cjs");
const REG = { gl: "Global", jp: "Japan" }, VS = { receive: "Receive", power: "Power", quick: "Quick", block: "Block" }, POS = ["S", "WS", "MB", "OP"];

// Messungen, deren Team noch auf der Seite steht: cc[reg][vs] und peak = [{ reg, side, rank, T, r }]. ccTeam(reg, vs) = Bestteam, peakTeams = Teams aus extra.cjs. M gibt nur der Test von Hand vor
const measured = ({ hub, ccTeam, peakTeams, M = JSON.parse(fs.readFileSync(path.join(hub, "tools", "wissen", "fest", "auto.json"), "utf8")) }) => {
  const cc = { gl: {}, jp: {} }, peak = [], old = [], teams = new Map(Object.values(peakTeams).map((T) => [`${T.side}:${teamKey(T.t.team)}`, T]));
  for (const r of M.rows) {
    if (r.mode === "cc") { if (teamKey(ccTeam(r.reg, r.who)) === r.key) cc[r.reg][r.who] = r; else old.push(`CC ${REG[r.reg]} vs ${VS[r.who]}`); continue; }
    const side = r.who === "a" ? "atk" : "def", T = teams.get(`${side}:${r.key}`), rank = T && (r.reg === "gl" ? T.win.gl && T.rank : T.jpRank);
    if (rank) peak.push({ reg: r.reg, side, rank, T, r }); else old.push(`Peak ${REG[r.reg]} ${side}`);
  }
  if (old.length) console.log(`auto.json: Auf der Seite steht inzwischen ein anderes Team (${old.join(", ")}). Die alten Zahlen dazu bleiben draußen, neu messen mit tools/reso/auto.cjs`);
  return { ver: M.ver, date: M.date, n: M.n, cc, peak: peak.sort((a, b) => a.rank - b.rank) };
};

const day = (d) => new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
// „62 to 69“, bei gleichen Werten nur einer
const span = (l, u = "") => { const a = Math.min(...l), b = Math.max(...l); return `${a === b ? a : `${a} to ${b}`}${u}`; };

// cards = id -> { name, rarity, pos }, auto = measured(…), why = BEST_WHY der CC-Seite, cheap = Verluste mit Ersatz bis SSR (ersatz.cjs)
module.exports = ({ auto: A, ccTeam, peakTeams, cards, why, cheap }) => {
  const nm = (id) => cards.get(+id).name, out = [], add = (title, keys, lines) => out.push({ kind: "overview", title, keys, text: lines.flat().filter(Boolean).join("\n") });
  const loss = (r, k) => Math.max(0, Math.round(-r.d[k][0])), vs = Object.keys(VS);

  // ---------- Auto oder von Hand ----------
  const ccRow = (reg, k) => vs.filter((v) => A.cc[reg][v] && A.cc[reg][v].d[k]).map((v) => [loss(A.cc[reg][v], k), VS[v]]);
  // gleiche Verluste zusammen: „−22 % vs Power and Block, −26 % vs Quick“, bei vier gleichen ohne die Gegner
  const same = (l) => { const m = new Map(); for (const [v, o] of l) m.set(v, [...(m.get(v) || []), o]); return [...m].map(([v, o]) => `${v ? `−${v} %` : "no loss"}${o.length < 4 ? ` vs ${o.length > 1 ? `${o.slice(0, -1).join(", ")} and ` : ""}${o.at(-1)}` : ""}`).join(", "); };
  const ccLine = (label, k) => { const t = ["gl", "jp"].map((reg) => { const l = ccRow(reg, k); return l.length ? `${REG[reg]} ${same(l)}` : ""; }).filter(Boolean); return t.length ? `- ${label}: ${t.join(". ")}.` : ""; };
  const atk = (reg) => A.peak.filter((x) => x.reg === reg && x.side === "atk"), def = A.peak.filter((x) => x.side === "def");
  // Teams mit fester Wahl des Angreifers, bei denen Auto mindestens 5 Punkte kostet: die drei besten je Region, nach Angreifer
  const fixed = ["gl", "jp"].map((reg) => {
    const l = Object.values(peakTeams).filter((T) => T.side === "atk" && T.auto[reg] != null).map((T) => ({ rank: reg === "gl" ? T.rank : T.jpRank, id: +T.t.team.attackRest, w: Math.round(T.win[reg][0] * 100), a: Math.round(T.auto[reg] * 100) })).filter((x) => x.w - x.a >= 5).sort((x, y) => x.rank - y.rank).slice(0, 3);
    return l.length ? `${REG[reg]} ${[...new Set(l.map((x) => x.id))].map((id) => `with ${nm(id)} ${l.filter((x) => x.id === id).map((x) => `#${x.rank} ${x.a} % instead of ${x.w} %`).join(", ")}`).join("; ")}` : "";
  }).filter(Boolean);
  const pSubs = ["gl", "jp"].map((reg) => [REG[reg], atk(reg).filter((x) => x.r.d.subs).map((x) => loss(x.r, "subs"))]).filter(([, l]) => l.length), anyCC = vs.some((v) => A.cc.gl[v] || A.cc.jp[v]), spike = ["gl", "jp"].flatMap((reg) => ccRow(reg, "spiker").map(([v]) => v));
  add("Auto or by hand: what may the game decide in Club Contest and Peak? (measured)", "auto or manual by hand autoplay automatic auto play mode itself decide control worth good bad smart planned substitutions choose spiker block leader ultimate serve awakening selbst automatisch hand steuern", [
    `Short answer: always make the planned substitutions yourself. "Auto Switch" only replaces tired players, it knows no plan. In the Club Contest Auto may pick who spikes${spike.length ? ` (costs the best teams ${Math.max(...spike) ? `at most ${Math.max(...spike)} %` : "nothing"})` : ""}. In a Peak attack pick your main attacker yourself.`,
    anyCC ? `Club Contest: what the best teams lose when the game decides (simulator ${A.ver}, ${day(A.date)}, ${A.n} matches each, its Auto picks in the order that recorded matches show):` : "",
    ccLine("No planned substitutions", "subs"),
    ccLine("Rally 1 is played to win although the plan of the team gives it away", "first"),
    ccLine("Auto picks who leads the block although the plan names somebody", "block"),
    ccLine("Auto picks who spikes", "spiker"),
    pSubs.length || fixed.length ? "Peak attack (win rate):" : "",
    pSubs.length ? `- No planned substitutions: the best teams lose ${pSubs.map(([r, l]) => `${span(l)} points in ${r}`).join(", ")}.` : "",
    fixed.length ? `- "Choose Spiker" on Auto in teams that live from one attacker: ${fixed.join(". ")}.` : "",
    `Peak defense: the game plays it alone, there is nothing to decide during the match.${def.length ? ` Auto Switch on or off changes at most ${Math.max(1, ...def.map((x) => Math.ceil(Math.abs(x.r.d.auto[0]))))} point of win rate.` : ""}`,
    "What you can decide by hand during a match: where the serve goes and when you let go (the Perfect Zone makes it clearly stronger, \"Auto Serve\" and \"Manual Serve\" are a setting of their own), who leads the block while the opponent sets, who spikes, when an Ultimate comes, when Team Morale Awakening starts, and \"Substitute\". How much a perfect serve or a saved Ultimate brings is not measured.",
    'Auto Play opens with stage 2-2 of the Training Camp, a faster speed with account level 10, Skip with level 32. "Auto-Clear" is something else: the weekly Club Contest reward without playing (search "club contest rewards").',
    "The exact plan of a team (who for whom, after which rally) is in its entry: search \"best CC team Global vs Power\" or \"peak meta global attack 1\". How Auto picks: search \"on auto who receives\". Rules for substitutions: search \"how do substitutions work\".",
  ]);

  // ---------- Ein Team aufbauen ----------
  const count = (ids) => { const n = ids.map((id) => (cards.get(+id) || {}).pos); return POS.map((p) => n.filter((x) => x === p).length); };
  const kick = (t) => Object.values(t.slots).map((p) => +p.id), last = (t) => { const s = kick(t); for (const x of [...(t.subs || [])].sort((a, b) => a.afterRally - b.afterRally)) { const i = s.indexOf(+x.out); if (i >= 0) s[i] = +x.in; } return s; };
  const parts = (rows) => POS.map((p, i) => [p, rows.map((r) => r[i])]).filter(([, v]) => Math.max(...v)).map(([p, v]) => `${span(v)} ${p}`).join(", ");
  const often = (rows) => { const n = new Map(); for (const r of rows) { const k = POS.map((p, i) => (r[i] ? `${r[i]} ${p}` : "")).filter(Boolean).join(" + "); n.set(k, (n.get(k) || 0) + 1); } return [...n].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k, v]) => `${k} (${v} of ${rows.length})`).join(", "); };
  const ccForm = (reg) => { const T = vs.map((v) => ccTeam(reg, v)), a = T.map((t) => count(kick(t))), b = T.map((t) => count(last(t))); return `- Club Contest ${REG[reg]} (the ${T.length} best teams): kick-off ${parts(a)}${a.every((r) => !r[0]) ? ", no setter yet" : ""}; after the ${span(T.map((t) => (t.subs || []).length))} substitutions ${parts(b)}.`; };
  const pkForm = (reg, side) => { const T = Object.values(peakTeams).filter((x) => x.side === side && (reg === "gl" ? x.win.gl : x.jpRank)).map((x) => x.t.team); return T.length ? `- Peak ${side === "atk" ? "attack" : "defense"} ${REG[reg]}${side === "atk" ? ", after the substitutions" : ""}: most often ${often(T.map((t) => count(last(t))))}.` : ""; };
  const most = (rows) => Math.round(Math.max(...rows.map((r) => r.s || 0))), ccShare = Object.values(why).map((t) => most(t.rows)), pkShare = atk("gl").concat(atk("jp")).filter((x) => x.r.pts).map((x) => x.r.pts[0][1]);
  // „Wie viele SP brauche ich?“: was die Global-Bestteams verlieren, wenn statt je einer SP- oder UR-Karte die beste bis SSR spielt. Die zwei teuersten mit Namen, vom Rest die höchste Zahl
  const isSP = (id) => /^(SP|UR)$/.test((cards.get(+id) || {}).rarity), whole = (t) => [...kick(t), ...[t.libero, ...(t.bench || [])].filter((x) => x && x.id).map((x) => +x.id)], sp = cheap.gl.filter((x) => isSP(x.id)), dear = [...new Set(sp.map((x) => x.id))].map((id) => ({ id, l: sp.filter((x) => x.id === id).map((x) => x.loss) })).sort((a, b) => Math.max(...b.l) - Math.max(...a.l));
  const many = dear.length > 2 && sp.every((x) => x.low) ? `How many SP cards? There is no fixed number. The best Global teams of the Club Contest have ${span(vs.map((v) => whole(ccTeam("gl", v)).filter(isSP).length))} SP or UR cards, but only a few decide. If the best SSR or lower card plays instead, ${nm(dear[0].id)} costs ${span(dear[0].l)} % of the score, ${nm(dear[1].id)} ${span(dear[1].l)} %, each of the others ${span(dear.slice(2).flatMap((x) => x.l))} %. So first the main attacker, then his strongest helper. Every card: search "which cards can I replace".` : "";
  add("How to build a team for Club Contest and Peak: roles, positions, how many setters and SP cards, substitutions", "build make create set up team lineup formation composition structure roles positions order how many setters middle blockers wing spikers opposite hitters starters bench who starts aufbau aufbauen aufstellung zusammenstellen zusammenstellung formation baue bauen erstellen wie viele zuspieler setter mittelblocker aussenangreifer", [
    "Short answer: one main attacker who scores, everybody else feeds him. A lineup has 7 starters, exactly one of them a libero, and 6 bench players. Let cheap cards with the right specialty tag start and bring the strong helpers in after rally 1 to 4.",
    `1. Main attacker first. He makes ${span(ccShare)} % of the score in the best teams of the Club Contest${pkShare.length ? ` and ${span(pkShare)} % of the points in the best attack teams in Peak` : ""}. Search "best main attackers".`,
    "2. Counter the opponent: Power beats Receive, Receive beats Quick, Quick beats Block, Block beats Power. You need at least 4 starters with that tag (5 for Receive). It counts once at kick-off, so tag cards may leave early. In a Peak attack you see the defense before you start.",
    "3. Helpers: setters and cards whose skills, bonds or memories raise your main attacker. His card page shows his own best team.",
    "4. Libero: choose under \"Switch Libero\" which position he replaces. Two cards of the same character cannot be in one team. Everything else is free, you may even start without a setter.",
    "5. Plan the substitutions: 4 per set, you make them yourself. A saved Peak defense has none, so its strongest six start. Bench and substitutions open at account level 19, until then simply start your best seven.",
    "How many of each position? There is no fixed formation. This is what the best teams do (S setter, WS wing spiker, MB middle blocker, OP opposite hitter, without the libero):",
    ccForm("gl"), ccForm("jp"), pkForm("gl", "atk"), pkForm("gl", "def"), pkForm("jp", "atk"), pkForm("jp", "def"), many,
    "Let the site build it from your own cards: https://fly-high-hub.pages.dev/#cc/ai-coach (Club Contest) and https://fly-high-hub.pages.dev/#peak/ai-coach (Peak). Ready teams to copy: search \"best CC team Global vs Power\" or \"peak meta global attack 1\".",
  ]);
  return out;
};
module.exports.measured = measured;
