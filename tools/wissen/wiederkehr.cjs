// "Welche Karten sind limitiert?", "Kommt der Banner von Korai zurück?", "Wann gab es Auswahl-Banner?" für Bot und Web-Chat (24.12.2026).
// Bis dahin fand die Suche auf 30 solche Fragen keinen passenden Eintrag, und im Prompt stehen nur die laufenden und die nächsten Banner.
// Dasselbe für die Memorys (wiki/lib/membanner.js). Alles aus den Tabellen gerechnet und mit festen Tagen geschrieben: Der Bau kennt das heutige Datum nicht, Bot und Web-Chat schon.
"use strict";
module.exports = ({ banners, release, relMade, mem }) => {
  const day = (t) => t.slice(0, 10), names = new Map(release.map((c) => [c.id, c.name])), nm = (x) => names.get(x.id || x), who = (l) => l.map(nm).join(", ");
  const days = (a, b) => Math.round((Date.parse(day(b)) - Date.parse(day(a))) / 864e5), plus = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
  // eigene Banner je Karte, in der Reihenfolge der ersten; gap = Tage vom ersten bis zum zweiten
  const runs = (reg, r) => release.filter((c) => c.r === r).map((c) => ({ id: c.id, own: banners[reg].filter((b) => b.kind === r && b.c.length === 1 && b.c[0] === c.id).map((b) => day(b.s)) }))
    .filter((x) => x.own.length).map((x) => ({ ...x, first: x.own[0], gap: x.own[1] && days(x.own[0], x.own[1]) })).sort((a, b) => (a.first < b.first ? -1 : a.first > b.first ? 1 : 0));
  const back = (l) => l.filter((x) => x.gap), once = (l) => l.filter((x) => !x.gap), span = (l) => { const g = back(l).map((x) => x.gap), lo = Math.min(...g), hi = Math.max(...g); return lo === hi ? `${lo}` : `${lo} to ${hi}`; };
  const thirds = (l) => { const n = l.filter((x) => x.own.length > 2).length; return n ? `${n} of them already had a third` : "nobody has had a third yet"; };
  const inOrder = (l) => back(l).every((x, i, a) => !i || a[i - 1].own[1] <= x.own[1]) && !once(l).some((x) => back(l).some((y) => y.first > x.first));
  const sp = runs("gl", "SP"), ur = runs("gl", "UR"), jp = runs("jp", "SP"), jpUr = runs("jp", "UR"), wait = once(sp), last = back(sp).slice(-4), pace = last[last.length - 1].gap, steady = last.every((x) => x.gap === pace);
  // Japan: wer übersprungen wurde, weil neuere Karten zuerst wiederkamen
  const jpLate = back(jp).filter((x) => once(jp).some((y) => y.first < x.first)), skipped = once(jp).filter((x) => jpLate.some((y) => y.first > x.first));
  const KIND = { "SP-Auswahl": "SP select", "UR-Auswahl": "UR select", "UR-Wunsch": "UR wish" }, group = (b) => {
    const l = (b.kind.startsWith("SP") ? sp : ur).filter((x) => b.c.includes(x.id)), all = (b.kind.startsWith("SP") ? sp : ur).slice(0, b.c.length);
    if (b.c.length < 5 || l.length !== b.c.length) return who(b.c);
    return b.kind.startsWith("UR") && l.length === ur.length ? `all ${l.length} UR players` : all.every((x) => b.c.includes(x.id)) ? `${l.length} players: every SP from ${nm(l[0])} to ${nm(l[l.length - 1])}, by first banner` : who(b.c);
  };
  const pick = (reg) => banners[reg].filter((b) => b.c.length > 1 && !/Beginner/.test(b.name)), until = banners.gl.map((b) => day(b.e || b.s)).sort().pop(), months = (d) => Math.round(d / 30.4);
  // noch einmal zu haben: mit einem zweiten eigenen Banner oder in einem Auswahl-Banner nach dem ersten
  const again = (l) => l.filter((x) => x.gap || pick("gl").some((b) => b.c.includes(x.id) && day(b.s) > x.first)), never = sp.filter((x) => !again(sp).includes(x));
  const g = back(sp).map((x) => x.gap), text = [
    `From the banner tables of the game (release plan of ${relMade}, Global banners known until ${until}), pages #wiki/banners and #wiki/release-plan. Compare the dates with today's date.`,
    `Limited are all SP and UR players: they only come from their own banner (normally two weeks) or from a select banner, never from the SSR wish banner. SSR, SR, R and N players are not limited: the SSR wish banner is always open.`,
    `SP players on Global: ${back(sp).length} of the ${sp.length} with a banner of their own got (or have a date for) a second one, ${span(sp)} days after the first${steady ? ` (the last ${last.length}: ${pace} days each)` : ""}; ${thirds(sp)}.${inOrder(sp) ? " So far they came back exactly in the order of their first banners." : ""}`,
    `Only one banner of their own on Global so far${inOrder(sp) ? ", next in line first" : ""} (day it started): ${wait.map((x) => `${nm(x)} ${x.first}`).join(", ")}.`,
    `A guess for the next one, not announced by the game: first banner + ${pace} days, so ${nm(wait[0])} ≈ ${plus(wait[0].first, pace)}.` + (skipped.length && jpLate.length ? ` It is not safe, because Japan broke the order: ${who(jpLate)} came back there ${span(jpLate)} days after their first banner, while ${who(skipped)} (first banners there ${skipped[0].first} to ${skipped[skipped.length - 1].first}) still have no second one.` : ""),
    `UR players on Global: ${back(ur).length} of ${ur.length} had a second banner of their own, ${span(ur)} days after the first, the latest one started on ${ur.flatMap((x) => x.own).sort().pop()}; ${thirds(ur)}. In Japan ${jpUr.filter((x) => x.own.length > 2).length} of ${jpUr.length} had a third.`,
    `Select banners (you choose the player you pull) on Global: ${pick("gl").map((b) => `${KIND[b.kind] || b.kind} "${b.name}" ${day(b.s)} to ${day(b.e)} (${group(b)})`).join("; ")}. There is no fixed rhythm; the files show the next one only a few weeks ahead.`,
    `Select banners in Japan: ${pick("jp").map((b) => `"${b.name}" ${day(b.s)} ${b.e ? `to ${day(b.e)}` : "without an end date"} (${b.c.length} ${b.kind.slice(0, 2)} players)`).join("; ")}.`,
    `In short: ${again(ur).length} of ${ur.length} UR and ${again(sp).length} of ${sp.length} SP could be pulled again after their first banner on Global, with a second banner of their own or in a select banner.${never.length ? ` Not yet: ${who(never)}.` : ""} So look at the select banners first; a second banner of their own took an SP ${months(Math.min(...g))} to ${months(Math.max(...g))} months.`,
  ].join("\n");
  // Memorys: Ihr Banner läuft mit dem der Karte mit, auch beim zweiten Mal (Belege in tools/dia/membanner.py)
  const one = mem.gl.filter((b) => !b.sel), sel = mem.gl.filter((b) => b.sel), mit = one.filter((b) => banners.gl.some((x) => x.c.length === 1 && x.c[0] === b.c[0] && day(x.s) === day(b.s) && day(x.e || x.s) === day(b.e))), ohne = one.filter((b) => !mit.includes(b));
  const mine = [...new Set(one.map((b) => b.m[0]))].map((m) => ({ m, own: one.filter((b) => b.m[0] === m).map((b) => day(b.s)) })), twice = mine.filter((x) => x.own.length > 1), first = mine.filter((x) => x.own.length < 2);
  const memText = [
    `From the banner tables of the game (Global, data of ${mem.made}). Compare the dates with today's date. What runs now and comes next: entry "Memory banners (Supreme Memory) in Global".`,
    `SP memories are limited: in these tables they only come from a Supreme Memory banner, their own one (normally two weeks) or a select banner. UR memories and lower ones are not in this data.`,
    `The Memory banner goes with the banner of its player: same first and last day for ${mit.length} of ${one.length} banners, also the second time.${ohne.length ? ` The other ${ohne.length} (${ohne.map((b) => day(b.s)).sort()[0]} to ${ohne.map((b) => day(b.e)).sort().pop()}) were ${who([...new Set(ohne.flatMap((b) => b.c))])}, in another order than the players.` : ""} So a memory comes back when its player comes back; how long that took and who is next: entry "Limited players and reruns".`,
    `Second banner of their own so far: ${twice.length} of ${mine.length} SP memories: ${twice.map((x) => `${mem.name(x.m)} ${x.own.slice(1).join(", ")}`).join("; ")}.`,
    `Only one so far (day it started): ${first.map((x) => `${mem.name(x.m)} ${x.own[0]}`).join("; ")}.`,
    `Memory select banners (you choose the memory you pull) on Global so far: ${sel.map((b) => `${day(b.s)} to ${day(b.e)} (${b.m.length} memories)`).join(", ")}, each together with a select banner for SP players.`,
  ].join("\n");
  if (sel.some((b) => !banners.gl.some((x) => x.kind === "SP-Auswahl" && day(x.s) === day(b.s)))) throw new Error("wiederkehr.cjs: ein Memory-Auswahl-Banner ohne SP-Auswahl-Banner am selben Tag, Satz anpassen");
  return { chunks: [{ kind: "gacha", title: "Limited memories and reruns: which SP memories had a second banner, select banners so far", max: 6000,
    need: ["\\b(mems?|memor(y|ies))\\b|erinnerung", "\\b(re-?run|rebanner|vaulted|banners?\\b|select(ion)?\\b|auswahl)"], keys: "memory memories memorys erinnerung erinnerungen rerun reruns rebanner select banner auswahl-banner supreme memory", text: memText },
  { kind: "gacha", title: "Limited players and reruns: which SP and UR had a second banner, select banners so far", max: 6000,
    // Nur eindeutige Wörter: "limited", "kommt … wieder", "come back", "missed" erkennt die Suche selbst (COMEBACK in chat-api/hub.js), hier zögen sie Fragen nach Ausdauer, Wechseln
    // oder Coaches an. need = ohne eines dieser Wörter zeigt nur die Suche den Eintrag
    need: ["\\b(re-?run|rebanner|vaulted|banners?\\b|select(ion)?\\b|auswahl|supreme|ultra)"],
    keys: "rerun reruns rebanner rebanners vaulted select banner auswahl-banner auswahlbanner ultra supreme select recruit", text }] };
};
