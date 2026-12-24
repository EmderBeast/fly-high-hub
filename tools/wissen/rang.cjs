// Ranglisten nach Position und über alle Positionen, je eine für CC und Peak (23.12.2026): „Wer ist der beste Libero?“, „best setter in CC“, „CC tier list“. Die Tierlisten im Prompt sind nach Rang
// geordnet, alle Positionen durcheinander, und die Suche fand zu solchen Fragen nur Bonds („KARASUNO's Setter“) und Regeln. Die Werte sind die der
// Tierlisten (HFH.TIER2 in cc/index.html, peak/peak-tier-data-v2.js), hier wird nur sortiert.
"use strict";
const POS = { WS: "wing spikers (WS)", MB: "middle blockers (MB)", S: "setters (S)", OP: "opposite hitters (OP)", Li: "liberos (Li)" };
const POSKEY = { WS: "wing spiker wing spikers outside hitter ws außenangreifer", MB: "middle blocker middle blockers mb mittelblocker", S: "setter setters zuspieler", OP: "opposite opposites opposite hitter op diagonalangreifer", Li: "libero liberos li" };
const NAME = { ...POS, all: "cards of all positions" };
// steht in beiden Modi: Die Suche erkennt den Modus am Titel, und was nicht in allen Ranglisten steht, ist die Position
const KEYS = "best top strongest ranking rank ranks tier tiers tierlist list beste bester besten bestes stärkste stärkster rangliste tierliste cc club contest peak challenge pvp arena attack defense angriff abwehr";
const ROLE = { m: "main scorer", s: "whole match", w: "substitute", l: "libero" };

// Wann eine Karte erscheint, die es am Stand der Daten (made) noch nicht in beiden Fassungen gab: ", Japan 2027-01-08, Global ≈ 2027-07-07" oder ", Global from 2027-01-06", sonst "". Der Bau kennt den
// heutigen Tag nicht, Bot und Web-Chat schon, deshalb nie „noch nicht in Global“, sondern „from“ (mit „Global 2027-01-06“ zählte der Web-Chat Kita zu den Karten in Global). r = { gl, jp, glEst } aus dem Release-Plan
const later = (r, made) => [!r.gl && r.jp > made && `Japan ${r.jp}`, r.gl ? r.gl > made && `Global from ${r.gl}` : r.glEst && `Global ≈ ${r.glEst}`].filter(Boolean).map((x) => `, ${x}`).join("");

// cards = id -> { name, rarity, pos }, release = der Release-Plan, made = Stand der Daten, cc = HFH.TIER2, peak = HFH.PEAK_TIER, verdict = id -> Urteil für Global, wenn die Karte neu ist
function rankings({ cards, release, made, cc, peak, verdict }) {
  const top1 = (e) => Math.max(e.a ? e.a.v : -99, e.d ? e.d.v : -99), chunks = [], rel = new Map(release.map((r) => [r.id, r])), one = (v) => (Math.round(v * 10) / 10).toFixed(1), sign = (v) => (v > 0 ? "+" : "") + one(v);
  const who = (id) => { const c = cards.get(+id), r = rel.get(+id) || {}; return `${c.name} (${c.rarity}${later(r, made)})`; };
  const add = (mode, p, lines) => chunks.push({ kind: "ranking", title: `${mode} ranking: best ${NAME[p]}`, keys: `${mode} ranking best ${NAME[p]} ${POSKEY[p] || ""} ${KEYS}`.toLowerCase(), text: lines.join("\n") });
  const ranks = (cut, unit) => Object.entries(cut).sort((a, b) => b[1] - a[1]).map(([r, v]) => `${r} from ${v}${unit}`).join(", ");
  for (const p of Object.keys(NAME)) {
    const own = (id) => cards.has(+id) && (p === "all" || cards.get(+id).pos === p), part = (l) => (p === "all" ? l.slice(0, 40) : l);
    const row = (l) => l.map((x) => `${who(x.id)} ${x.t === "L" ? "" : `${x.t} `}${one(x.v)}${p === "Li" ? "" : ` ${ROLE[x.role]}`}`).join("; ") || "none";
    const of = (reg) => part((p === "all" ? "SABCDEF" : "SABCDEFL").split("").flatMap((t) => (cc[reg] || []).filter((x) => x.t === t && own(x.id))));
    add("CC", p, [`Club Contest (CC): ${p === "all" ? "the 40 best cards of all positions except liberos, for Global and for Japan," : `all ${POS[p]} from SR up`} by the CC tier list (${cc.date}, simulator ${cc.ver}), best first. Number = score of the card's OWN best team in % of the best team of the site, average of the four opponents. Ranks: ${ranks(Object.fromEntries((cc.cut || []).filter((c) => c[1] > -1e6)), " %")}, F below. After the number: his role in that team.`,
      ...(p === "all" ? ["The full list with all ranks: page #cc/tierlist. Best cards of one position: search \"best setters\", \"best liberos\" and so on."] : p === "Li" ? ["The libero hardly changes the CC score, so the values are close together: take the one you have built."] : []),
      `Global: ${row(of("gl"))}.`,
      // schon in Global, aber neuer als die Liste
      ...[...cards.keys()].filter((id) => own(id) && (rel.get(+id) || {}).gl && verdict(id) && !(cc.gl || []).some((x) => +x.id === +id)).map((id) => `In Global from ${rel.get(+id).gl} on, not in this list yet: ${who(id)}: ${verdict(id)}`),
      `Japan (all cards): ${row(of("jp"))}.`, "Why a card is rated like this: search \"<name> CC tier test\". Never rate a card by swapping it into a best team."]);
    const cut = Object.entries(peak.cut).sort((a, b) => b[1] - a[1]), tier = (v) => (cut.find(([, c]) => v >= c) || ["F"])[0];
    const side = (x) => (x ? `${tier(x.v)} ${sign(x.v)}` : "not measured"), top = top1;
    const list = part(peak.list.filter((e) => own(e.id) && top(e) >= peak.cut.D).sort((x, y) => top(y) - top(x)));
    add("Peak", p, [`Peak Challenge: ${p === "all" ? "the 40 best cards of all positions" : POS[p]} by the Peak tier list (${peak.date}, engine ${peak.ver}), best first (the better of attack and defense counts). Number = percentage points of win rate over the best N or R card on the same spot. Ranks: ${ranks(peak.cut, "")}, F below.`,
      ...list.map((e) => `- ${who(e.id)}: attack ${side(e.a)}, defense ${side(e.d)}${e.g ? "" : " (measured in the Japan teams only)"}`),
      `${p === "all" ? "The full list with all ranks: page #peak/tierlist." : `${POS[p][0].toUpperCase() + POS[p].slice(1)} that are missing here are rank E or F.`} Why a card is rated like this: search "Peak tier list: <name>".`]);
  }
  // „Who is the best UR?“, „best SR card“: In den Listen oben stehen fast nur SP. Hier je Seltenheit die besten, nur auf solche Fragen gezeigt (chat-api/hub.js, kind overview)
  const RAR = [["SP", 8], ["UR", 12], ["SSR", 12], ["SR", 12]], byRar = (l, id, say) => RAR.map(([r, k]) => { const m = l.filter((x) => cards.has(+id(x)) && cards.get(+id(x)).rarity === r); return m.length ? `- ${r}${m.length > k ? ` (the first ${k} of ${m.length})` : ""}: ${m.slice(0, k).map(say).join("; ")}` : ""; }).filter(Boolean);
  const plain = (id) => { const c = cards.get(+id); return `${c.name} (${c.pos}${later(rel.get(+id) || {}, made)})`; }, byT = (reg) => "SABCDEF".split("").flatMap((t) => (cc[reg] || []).filter((x) => x.t === t));
  const over = (title, lines) => chunks.push({ kind: "overview", title, keys: title.toLowerCase(), text: lines.flat().join("\n") });
  over("CC ranking by rarity: the best SP, UR, SSR and SR cards", [`Club Contest (CC), by the CC tier list (${cc.date}, simulator ${cc.ver}), best first, without liberos. Number = score of the card's OWN best team in % of the best team of the site. R and N cards are not on the list. All ranks: page #cc/tierlist.`,
    ...["gl", "jp"].flatMap((reg) => [reg === "gl" ? "Global:" : "Japan (all cards):", ...byRar(byT(reg), (x) => x.id, (x) => `${plain(x.id)} ${x.t} ${one(x.v)}`)])]);
  over("Peak ranking by rarity: the best SP, UR, SSR and SR cards", [`Peak Challenge, by the Peak tier list (${peak.date}, engine ${peak.ver}), best first (the better of attack and defense counts). Number = percentage points of win rate over the best N or R card on the same spot, so N and R cards are the zero line and none of them stands out. Cards that are only in Japan so far have their expected Global date. All ranks: page #peak/tierlist.`,
    ...byRar(peak.list.filter((e) => cards.has(+e.id)).sort((x, y) => top1(y) - top1(x)), (e) => e.id, (e) => `${plain(e.id)} ${[e.a && `attack ${sign(e.a.v)}`, e.d && `defense ${sign(e.d.v)}`].filter(Boolean).join(", ")}`)]);
  return chunks;
}
module.exports = { POS, POSKEY, later, rankings };
