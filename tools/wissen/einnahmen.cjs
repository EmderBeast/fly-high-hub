// "Wie bekomme ich Diamanten?", "Woher kommen SP-Tickets?", "Wie viele Diamanten im Monat?" für Bot und Web-Chat (24.12.2026).
// Gelesen aus dem gemeinsamen Rechenkern (wiki/lib/diacore.js, SOURCES), mit dem Diamanten-Rechner, Pull-Planer und HFH Client rechnen.
// Bis dahin stand dazu nur das Video vom 13.12. im Wissen: 775 Diamanten je Character Event (es sind 125) und kein Wort zu Tickets.
// income: Gratis-Belohnungen der Events Tag für Tag, samt Prognosen, für die Rechner im Chat (chat-api/calc.js). Dieselben Listen wie auf der Seite.
// Je ein Eintrag für Global und Japan (andere Beträge, ein Zug kostet dort doppelt so viel). Der für Japan kommt nur, wenn die Frage Japan nennt (need).
"use strict";
const path = require("path");
module.exports = (ROOT) => {
  const LIB = path.join(ROOT, "wiki", "lib"), C = require(path.join(LIB, "diacore.js")), had = global.window; global.window = global;
  require(path.join(LIB, "events.js")); const E = global.HFH_EVENTS, PRED = require(path.join(LIB, "evpred.js")); if (had === undefined) delete global.window;

  // ---------- Events Tag für Tag und je Art, wie der Kern sie unterscheidet: { sp: { "20811": [Diamanten, SP-, UR-, Memory-Tickets] }, … }. Wer eine Art nicht bekommt oder eigene Zahlen nennt, rechnet ohne sie ----------
  const from = C.dn(E.made), days = (list, reg, opt) => Object.fromEntries(Object.entries(C.of(reg).plan(list, from, opt || {}).day).map(([d, v]) => [d, C.CUR.map((c) => v[c])]));
  // Zeiträume, die sich berühren, zu einem zusammenfassen: covers() fragt nur, ob ein Tag drin liegt
  const join = (l) => l.sort((a, b) => a[0] - b[0]).reduce((out, [a, b]) => { const p = out[out.length - 1]; if (p && a <= p[1] + 1) p[1] = Math.max(p[1], b); else out.push([a, b]); return out; }, []);
  const income = Object.fromEntries([["gl", E.gl.concat(PRED.gl)], ["jp", E.jp]].map(([reg, list]) => { const iv = Object.fromEntries(Object.entries(C.of(reg).plan(list, from, {}).iv).map(([k, l]) => [k, join(l)]));
    return [reg, { day: Object.fromEntries(Object.keys(iv).map((k) => [k, days(list.filter((e) => C.srcKey(e) === k), reg)])), careful: Object.fromEntries(Object.keys(iv).map((k) => [k, days(list.filter((e) => C.srcKey(e) === k), reg, { careful: true })])), iv }]; }));

  // ---------- Eintrag: jede Quelle mit Takt, je Gruppe und zusammen ----------
  const n = (v) => Math.round(v).toLocaleString("en-US"), EVERY = { daily: "a day", "20h": "every 20 hours", weekly: "a week", biweekly: "every two weeks", monthly: "a month" };
  const TIX = [["sp", "SP"], ["ur", "UR"], ["mem", "Memory"]], what = (s) => [s.dia && `${n(s.dia)}`, ...TIX.map(([k, t]) => s[k] && `${s[k]} ${t} ticket${s[k] > 1 ? "s" : ""}`)].filter(Boolean).join(" + ");
  const GROUP = { dailies: "Daily missions and training", ranks: "Ranks, wins and stars", extras: "Club, events and extras", base: "Weekly mission, weekend, check-in, maintenance", shops: "Monthly shops and event shops" };
  const about = (K, S) => { const m = (c) => n(K.perDay(S, c) * 30), d = K.perDay(S, "dia"); return `${n(d)} diamonds a day = ${n(d * 7)} a week = ${m("dia")} in 30 days, plus in 30 days about ${m("sp")} SP tickets (Supreme Recruit Ticket), ${m("ur")} UR tickets (Ultra Recruit Ticket) and ${m("mem")} Memory tickets (Memory Recruit Ticket).`; };
  const JPKEYS = "japan jp japanese server japanisch japanischer", JPNEED = "\\b(jp|japan\\w*)\\b"; // ohne need stünde Japans Eintrag auch bei Fragen vorn, die ihn nicht meinen
  const entry = (K) => {
    const jp = K.server === "jp", S = K.SOURCES, of = (g) => S.filter((s) => s.g === g), day = (l, c) => K.perDay(l, c), month = (l, c) => day(l, c) * 30;
    for (const s of S) if (!GROUP[s.g] || !EVERY[s.f]) throw new Error(`einnahmen.cjs kennt die Gruppe oder den Takt von „${s.n}“ nicht`);
    const line = (s) => `${s.n}${s.v ? "*" : ""} ${what(s)} ${EVERY[s.f]}${s.est ? " (estimate)" : ""}`;
    const sum = (l) => [day(l, "dia") && `${n(day(l, "dia"))} diamonds a day`, ...TIX.map(([k, t]) => month(l, k) && `${n(month(l, k))} ${t} tickets in 30 days`)].filter(Boolean).join(", ");
    const pulls = (l) => day(l, "dia") / K.COST.sp + day(l, "sp"), base = S.filter((s) => s.g === "dailies" || s.g === "base"), back = K.pull("sp", K.CURVE.sp.cap, 0, null).fromTix;
    const need = K.CURVE.sp.cap - back, until = (l) => Math.ceil(need / pulls(l)), ticket = (k) => S.filter((s) => s[k]).map((s) => `${s.n} (${s[k]} ${EVERY[s.f]})`).join(", ");
    return { kind: jp ? "income-jp" : "income", title: jp ? "Free diamonds and tickets in Japan: every source, how much you get per day, week and month" : "Free diamonds and tickets: every source, how much you get per day, week and month", max: 5000,
      keys: "diamonds diamond dia gems free f2p income source sources get earn farm collect where per day week month daily weekly monthly dailies tickets ticket supreme ultra memory recruit sp ur shop shops exchange triple clash match streak bonus training character event club bonus mission quiz exercising specialty trial maintenance instagram casual games garden order check-in how many pulls per month " +
        "diamanten kostenlos gratis einnahmen quelle quellen bekommen bekomme verdienen sammeln farmen woher am tag pro woche monat täglich wöchentlich monatlich laden tauschen wie viele züge im monat" + (jp ? ` ${JPKEYS}` : ""),
      need: ["\\b(dia(mond)?s?|gems?|diamant\\w*|tickets?|income|einnahmen|pulls?|zuge)\\b", ...(jp ? [JPNEED] : [])],
      text: [jp ? `The free income on the Japanese server, from its game tables of 12 December 2026 (not checked on a Japan account yet). An active player who takes everything gets about ${about(K, S)}`
        : `The free income in Global, the same list the Diamond calculator uses (#wiki/diamond-calculator), checked against the game tables where they name an amount. An active player who takes everything gets about ${about(K, S)}`,
      `The calculator starts in careful mode: only what you get without wins, ranks, codes and mini games, about ${n(K.perDay(K.sources({ careful: true }), "dia"))} diamonds a day before events. "Take everything" counts all of it.`,
      `One pull costs ${K.COST.sp} diamonds or 1 ticket${jp ? ` (Global: ${C.COST.sp})` : ""}, so that is about ${n(pulls(S) * 30)} SP pulls in 30 days, and a guaranteed SP (pull ${K.CURVE.sp.cap}, ${back} of them paid with tickets the banner gives back) takes about ${until(S)} days. With only the daily things and the weekly mission, weekend, check-in and maintenance: ${n(day(base, "dia"))} diamonds a day, about ${n(pulls(base) * 30)} pulls in 30 days, ${until(base)} days for a guaranteed SP.`,
      "* = depends on your rank, wins, stars or club: the amount is that of a good active player.",
      ...Object.entries(GROUP).map(([g, t]) => `- ${t} (${sum(of(g))}): ${of(g).map(line).join(", ")}.`),
      `SP tickets come from ${ticket("sp")}. The Character Event runs with each new SP banner: 5 tickets from the free check-in, 5 from its event shop.`,
      `UR tickets come from ${ticket("ur")}.`,
      "Not in this list: gift codes, festivals and other big events (see the running events), real-money packs and passes. For your own numbers use the calculator tool or the page, it adds the free rewards of the running and forecast events day by day."].join("\n") };
  };
  return { income, chunks: [entry(C), entry(C.of("jp"))] };
};
