// "Was bringt wie viel Rating?" für Bot und Web-Chat (23.12.2026): aus der Rating-Formel des Simulators (HFH.rating, sim/core/src/support.js),
// das ist die Formel aus dem Spiel-Client. Bei jedem Bau neu gerechnet, Durchschnitt über alle Karten einer Seltenheit.
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
module.exports = (ROOT) => {
  const h = require("../cc-seite.cjs")((p) => fs.readFileSync(path.join(ROOT, p), "utf8")), c = { console: { log() {}, warn() {}, error() {} } }; c.window = c; c.globalThis = c; c.HFH = {}; vm.createContext(c);
  vm.runInContext(h.slice(h.indexOf("// ---- engine.js"), h.indexOf("// ---- art.js")), c, { filename: "cc-core.js" });
  const H = c.HFH, D = H.loadData(JSON.parse(h.match(/<script type="application\/json" id="hfh-data">([\s\S]*?)<\/script>/)[1].replace(/<\\\//g, "</")));
  const best = JSON.parse(h.match(/^const BEST_B_G_R = (\{.*\});\s*$/m)[1]);
  const card = (id, o) => Object.assign({ id, lv: 80, skill: Object.assign({}, H.skillMaxOf(D.charById[id])), memory: null, pot: null }, o);
  const rate = (p) => H.rating(p, { collLv: 5 }).total;
  const mean = (l) => l.reduce((a, b) => a + b, 0) / l.length, n = (v) => (Math.round(v / 10) * 10).toLocaleString("en-US");
  const ids = {}; for (const x of D.characters) if (x.rarity !== "N") (ids[x.rarity] = ids[x.rarity] || []).push(x.id);
  const avg = (r, o) => mean(ids[r].map((id) => rate(card(id, typeof o === "function" ? o(D.charById[id]) : o))));
  const RAR = ["SP", "UR", "SSR", "SR", "R"], full = Object.fromEntries(RAR.map((r) => [r, avg(r)]));
  // Memory auf der passenden Position, gemessen auf SP-Karten
  const mem = (r, lv) => { const v = []; for (const id of ids.SP) { const m = D.memories.find((x) => x.rarity === r && x.pos === D.charById[id].pos); if (m) v.push(rate(card(id, { memory: { id: m.id, lv } })) - rate(card(id))); } return mean(v); };
  const step = (s) => avg("SP", { skill: { S1: s[0], S2: s[1], S3: s[2], S4: s[3] } });
  const steps = [[1, 1, 1, 1], [1, 1, 1, 3], [1, 1, 1, 5], [3, 1, 1, 5], [3, 3, 1, 5], [3, 3, 3, 5]].map(step);
  // sechs Potentials: Haupt- und Nebenwerte je Position wie im Potential-Guide üblich
  const pot = (lvl, rolls) => mean(ids.SP.map((id) => rate(card(id, { pot: { set4: "Status EnH.", set2: "Morale Surge", I: "Power", II: "Strength", IV: "Spirit", VI: "AtkTech", lvl, rolls } })) - rate(card(id))));
  const p0 = pot(0, {}), p12 = pot(12, {}), sub = (pot(12, { Strength: 10, Awareness: 10, AtkTech: 10 }) - p12) / 30;
  const perfect = mean(Object.values(best.slots).filter((p) => p.pot && D.charById[p.id].rarity === "SP").map((p) => rate(p) - rate(Object.assign({}, p, { pot: null }))));
  const coach = (lv, level, pas) => H.coachRating({ id: 1, lv, level, pas });
  const team = [...Object.values(best.slots), best.libero], players = team.reduce((a, p) => a + rate(p), 0), cheers = H.cheerRating(H.cheerTeam(H.cheerMax()), best);
  const bond = H.bondRating(best).list.map((b) => b.pts);
  // Was weniger als das Maximum im Match kostet, gemessen von tools/pot/rating.cjs (dieselbe Tabelle steht auf den Seiten Potentials und Resonance)
  const w = {}; new Function("window", fs.readFileSync(path.join(ROOT, "pot", "rating-data.js"), "utf8"))(w);
  const R = w.HFH_RATING, sg = (v) => (v > 0 ? "+" : "") + v, WHAT = { p9: "potentials at +9 instead of +12", p6: "potentials at +6 instead of +12", m1: "memories at Tier 1 instead of 5", ssr: "the best SSR memory instead of SP or UR", r4: "resonance 4 instead of 6", r2: "resonance 2 instead of 6" };
  const kostet = Object.keys(WHAT).map((k) => `${WHAT[k]}: rating ${sg(R.cc.rows[k][0])} %, CC score ${sg(R.cc.rows[k][1])} % (${sg(R.cc.rows[k][2])} to ${sg(R.cc.rows[k][3])} depending on the team), Peak win rate ${sg(R.peak.atk.rows[k][1])} points attacking and ${sg(R.peak.def.rows[k][1])} defending`).join("; ");
  return { chunks: [{ kind: "rating", title: "What gives how much rating (player rating and team rating)", max: 6000,
    keys: "rating team rating player rating ovr power level overall how to increase raise higher more what gives points per level memory potentials skills resonance coach cheers collection bonds school bonus bewertung stärke kampfkraft erhöhen steigern bekommen wie viel bringt gibt zählt berechnet formel",
    text: [`How the rating adds up, from the formula of the game client (the simulator uses the same one; simulator ${H.VERSION}). Averages, rounded to 10. Team rating = the 7 players of the lineup (6 starters + libero) + coach + cheers + school bonus + bonds. The bench does not count.`,
      `- The card itself, level 80, all skills maxed, no memory, no potentials: ${RAR.map((r) => `${r} ${n(full[r])}`).join(", ")}.`,
      `- Level: from 60 to 70 an SP card gains ${n(avg("SP", { lv: 70 }) - avg("SP", { lv: 60 }))}, from 70 to 80 another ${n(full.SP - avg("SP", { lv: 70 }))}.`,
      `- Skills and resonance: from all skills on level 1 to all maxed: ${RAR.slice(0, 3).map((r) => `${r} +${n(full[r] - avg(r, { skill: { S1: 1, S2: 1, S3: 1, S4: 1 } }))}`).join(", ")}. Step by step for an SP card: ${steps.slice(1).map((v, i) => `R${i + 2} +${n(v - steps[i])}`).join(", ")}.`,
      `- Memory (only if it fits the position of the player), on an SP card at Tier 5 / Tier 1: ${RAR.map((r) => `${r} memory +${n(mem(r, 5))} / +${n(mem(r, 1))}`).join(", ")}. Which memory of a rarity it is hardly changes the rating, but it does change the match.`,
      `- Six potentials: +${n(p0)} at +0 and +${n(p12)} at +12 with main stats only, every substat roll about +${Math.round(sub)} more; perfect pieces as in the best teams give +${n(perfect)}. For the rating it hardly matters which main stats and sets you take, for the match it does.`,
      `- Coach: ${n(coach(1, 1, []))} at one star level 1, ${n(coach(3, 15, []))} at three stars level 15, up to ${n(coach(3, 15, best.coach.pas))} with five red (highest) abilities.`,
      `- Cheers: about +${n(cheers)} for the whole team with everything maxed.`,
      `- Bonds: only +${n(Math.min(...bond))} per active bond at 5 stars (a few big ones up to about five times as much). School bonus: 4 or more players of one school in the lineup.`,
      `Example: the best Global CC team against Receive, everything maxed: players ${n(players)}, coach ${n(H.coachRating(best.coach))}, cheers ${n(cheers)}, bonds ${n(H.bondRating(best).total)}.`,
      `- What lower levels cost when ALL players have them, the same best teams in the same matches (simulator ${R.ver}, ${R.date}; table on the pages #cc/potentials and #cc/resonance): ${kostet}.`,
      `What a rating is good for: it does not change the points in Club Contest. In Peak it only counts for Quick Win (115 % of the opponent's team rating). So never swap in a card only because the number goes up.`].join("\n") }] };
};
