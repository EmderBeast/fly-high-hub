#!/usr/bin/env node
// Die Rechner von Web-Chat und Discord-Bot (chat-api/calc.js) nennen dieselben Zahlen wie Diamanten-Rechner und Pull-Planer (24.12.2026).   node tools/dia/chat-test.mjs
// Anlass: calc.js hatte eine eigene Einnahmen-Liste vom November, ohne Tickets und ohne Gratis-Kopien. Auf „Wie viele Züge habe ich bis zum Banner?“ fehlte rund ein Viertel,
// und fünf Kopien einer SP kosteten im Chat 17.000 Diamanten mehr als im Pull-Planer.
import fs from "node:fs"; import path from "node:path"; import vm from "node:vm"; import { createRequire } from "node:module"; import { fileURLToPath } from "node:url";
import { diamonds as roh, gacha, nextBanner, findPlayer } from "../../chat-api/calc.js"; import DATA from "../../chat-api/daten.js";
const HUB = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", ".."), LIB = path.join(HUB, "wiki", "lib"), req = createRequire(import.meta.url);
globalThis.window = globalThis; const C = req(path.join(LIB, "diacore.js")), PRED = req(path.join(LIB, "evpred.js")); req(path.join(LIB, "events.js")); const EV = globalThis.HFH_EVENTS;
// Die Vergleiche unten rechnen mit allem („Take everything“); den Standard „vorsichtig“ prüft Abschnitt 2a
const diamonds = (d, i, t) => roh(d, { everything: true, ...i }, t);
let bad = 0, n = 0; const ok = (c, t, d) => { n++; if (!c) { bad++; console.log(`FEHLER ${t}${d ? `: ${d}` : ""}`); } };
const fmt = (x) => Math.round(x).toLocaleString("en-US");

// 1) Züge und Diamanten für 1 bis 5 Kopien wie im Kern. Japan mit seinen eigenen Preisen und Chancen, und die Antwort sagt dazu, dass sie an keinem japanischen Konto geprüft sind
const NAME = { sp: "SP", ur: "UR", mem: "MEMORY" }, need = new Map(), JPNOTE = /not checked on a Japan account/;
for (const region of ["gl", "jp"]) for (const t of ["sp", "ur", "mem"]) for (const pity of [0, 77, 98]) for (const copies of [1, 2, 3, 5]) for (const tickets of [0, 12]) {
  const K = C.of(region), key = `${region} ${t} ${pity} ${copies}`, w = need.get(key) || K.need(t, K.pityDist(t, pity), copies); need.set(key, w);
  const out = gacha(DATA, { rarity: NAME[t], pity, copies, tickets, diamonds: 40000, region }), dia = (z) => K.pull(t, z, tickets, null).fromDia * K.COST[t], go = K.pull(t, K.PULL_MAX, tickets, 40000).made, p = K.odds(t, K.pityDist(t, pity), go).p[copies];
  const soll = [`(50 %) ${w.half} pulls = ${fmt(dia(w.half))} diamonds`, `90 % sure ${w.p90} pulls = ${fmt(dia(w.p90))} diamonds`, `(guarantee) ${w.sure} pulls = ${fmt(dia(w.sure))} diamonds`, `= ${fmt(go)} pulls`, `${p > 1 - 1e-9 ? "100" : Math.min(99.9, p * 100).toFixed(1)} % chance`, `Average ${fmt(w.avg)} pulls`, `1 pull = ${K.COST[t]} diamonds`];
  ok(JPNOTE.test(out) === (region === "jp"), `Hinweis auf Japan, Gacha ${region}`, out);
  for (const x of soll) ok(out.includes(x), `Gacha ${NAME[t]}, ${region}, Pity ${pity}, ${copies} Kopien, ${tickets} Tickets`, `es fehlt „${x}“ in „${out.replace(/\n/g, " ")}“`);
}
// „Chance in 100 Zügen“: Die feste Zugzahl rechnet das Werkzeug. Bis 24.12.2026 machte das Modell selbst Diamanten daraus, und mit den Tickets, die das Banner zurückgibt, wurden es 107
for (const region of ["gl", "jp"]) for (const t of ["sp", "ur", "mem"]) for (const pity of [0, 77]) for (const copies of [1, 2]) for (const tickets of [0, 12]) for (const z of [1, 9, 100, 200]) {
  const K = C.of(region), p = K.odds(t, K.pityDist(t, pity), z).p[copies], line = gacha(DATA, { rarity: NAME[t], pity, copies, tickets, pulls: z, region }).split("\n").find((l) => l.startsWith("In exactly")) || "";
  ok(line.startsWith(`In exactly ${z} pull${z > 1 ? "s" : ""}: ${p > 1 - 1e-9 ? "100" : Math.min(99.9, p * 100).toFixed(1)} % chance`) && line.includes(`They cost ${fmt(K.pull(t, z, tickets, null).fromDia * K.COST[t])} diamonds${tickets ? ` plus ${Math.min(tickets, z)} tickets` : ""}`), `${z} Züge ${NAME[t]}, ${region}, Pity ${pity}, ${copies} Kopien, ${tickets} Tickets`, `„${line}“, soll ${p}`);
}
ok(!/In exactly/.test(gacha(DATA, { rarity: "SP" })), "Ohne feste Zugzahl keine Zeile dafür");
// SSR-Wunschbanner: dieselben Chancen wie im Gacha-Rechner
{ const M = vm.runInNewContext(`(${fs.readFileSync(path.join(LIB, "rechner.js"), "utf8").match(/const MODELS = (\{[\s\S]*?\n  \});/)[1]})`).ssr, S = vm.runInNewContext(`(${fs.readFileSync(path.join(HUB, "chat-api/calc.js"), "utf8").match(/const SSR = (\{[^}]*\})/)[1]})`);
  ok(JSON.stringify(M) === JSON.stringify(S), "SSR-Wunschbanner wie im Gacha-Rechner", JSON.stringify([M, S])); }

// 2) Stand an einem Tag wie im Diamanten-Rechner, mit der ganzen Event-Liste gerechnet (der Chat hat nur die Summen je Tag aus dem Wissen)
const lists = { gl: EV.gl.concat(PRED.gl), jp: EV.jp }, plan = {}, from = C.dn(EV.made); for (const r of ["gl", "jp"]) { plan[r] = C.of(r).plan(lists[r], from, {}); plan[`${r}-`] = C.of(r).plan(lists[r].filter((e) => e.k !== "streak"), from, {}); }
const TAGE = { daily: 1, "20h": 20 / 24, weekly: 7, biweekly: 14, monthly: 365.25 / 12 }, MAL = TAGE.biweekly / TAGE.monthly;
const HAVE = { dia: 4321, sp: 7, ur: 2, mem: 11 }, last = (l) => l.split("\n").find((x) => x.startsWith("On "));
for (const region of ["gl", "jp"]) for (const [was, opt, src] of [["alles", {}, {}], ["ohne Ränge", { ranks: "none" }, { ranks: false }], ["ohne Extras", { extras: "none" }, { extras: false }], ["nur Tägliches", { ranks: "none", extras: "none", shops: "none" }, { ranks: false, extras: false, shops: false }]]) for (const ab of [1, 40, 95]) for (const days of [0, 9, 33, 120]) {
  const now = new Date((from + ab) * 864e5 + 12 * 36e5), start = C.gameDay(now.getTime(), region);
  const K = C.of(region), st = K.stock({ start, done: true, have: HAVE, sources: K.sources(src), plan: opt.extras ? null : plan[opt.ranks ? `${region}-` : region] }, start + days);
  const out = last(diamonds(DATA, { current: HAVE.dia, sp_tickets: HAVE.sp, ur_tickets: HAVE.ur, memory_tickets: HAVE.mem, date: C.iso(start + days), region, ...opt }, now)), soll = `${fmt(st.dia)} diamonds, ${fmt(st.sp)} SP tickets, ${fmt(st.ur)} UR tickets, ${fmt(st.mem)} Memory tickets`;
  ok(out.includes(soll) && out.includes(`= ${fmt(K.pull("sp", K.PULL_MAX, st.sp, st.dia).made)} SP pulls`), `Stand ${region}, ${was}, ab ${C.iso(start)}, nach ${days} Tagen`, `„${out}“, soll ${soll}`);
}
// 2a) Ohne everything rechnet der Chat vorsichtig, wie der Rechner ab Werk
for (const region of ["gl", "jp"]) for (const days of [9, 40, 120]) {
  const now = new Date((from + 1) * 864e5 + 12 * 36e5), start = C.gameDay(now.getTime(), region), K = C.of(region);
  const st = K.stock({ start, done: true, have: HAVE, sources: K.sources({ careful: true }), plan: K.plan(lists[region], from, { careful: true }) }, start + days), soll = `${fmt(st.dia)} diamonds, ${fmt(st.sp)} SP tickets`;
  const out = roh(DATA, { current: HAVE.dia, sp_tickets: HAVE.sp, ur_tickets: HAVE.ur, memory_tickets: HAVE.mem, date: C.iso(start + days), region }, now);
  ok(last(out).includes(soll) && /careful numbers/.test(out), `Vorsichtig ${region}, nach ${days} Tagen`, `„${out}“, soll ${soll}`);
}
// Eine einzelne Event-Quelle abgeschaltet oder mit eigenem Betrag: Dann zählen auch die Belohnungen dieser Events nicht mehr aus dem Kalender. Kam sie bisher jeden Monat
// und jetzt alle zwei Wochen, bringt jedes Mal weniger Tickets
for (const region of ["gl", "jp"]) for (const s of C.of(region).SOURCES.filter((x) => x.ev)) for (const days of [9, 33, 120]) {
  const now = new Date((from + 1) * 864e5 + 12 * 36e5), start = C.gameDay(now.getTime(), region), ohne = C.of(region).plan(lists[region].filter((e) => C.srcKey(e) !== s.ev), from, {}), rest = C.of(region).SOURCES.filter((x) => x !== s);
  for (const [was, opt, src] of [["abgeschaltet", { off: [s.n] }, () => rest], ["eigener Betrag", { sources: [{ name: s.n, amount: 100, freq: "biweekly" }] }, (d) => [...rest, s.f === "biweekly" ? { ...s, dia: 100 } : { n: s.n, f: "biweekly", dia: 100, a: C.iso(d + ((3 - C.dow(d) + 7) % 7)), sp: s.sp * MAL, ur: (s.ur || 0) * MAL, mem: s.mem * MAL }]]]) {
    const st = C.stock({ start, done: true, have: HAVE, sources: src(start), plan: ohne }, start + days), t = (c) => fmt(Math.floor(st[c] + 1e-6)), soll = `${fmt(st.dia)} diamonds, ${t("sp")} SP tickets, ${t("ur")} UR tickets, ${t("mem")} Memory tickets`;
    const out = last(diamonds(DATA, { current: HAVE.dia, sp_tickets: HAVE.sp, ur_tickets: HAVE.ur, memory_tickets: HAVE.mem, date: C.iso(start + days), region, ...opt }, now));
    ok(out.includes(soll), `${s.n} ${was}, ${region}, nach ${days} Tagen`, `„${out}“, soll ${soll}`);
  }
}
// Eigener Betrag in einem anderen Takt: Er kommt so oft, wie gesagt, und die Tickets der Quelle bleiben in derselben Zeit gleich viele
// ("Character Event, 125 Diamanten am Tag" bringt keine 300 Tickets im Monat, "Triple Clash shop, jede Woche 100" nicht nichts)
for (const region of ["gl", "jp"]) for (const s of C.of(region).SOURCES) { const now = new Date("2026-12-24T12:00:00Z"), bis = C.iso(C.gameDay(now.getTime(), region) + 280), zahl = (l, w) => Number((l.match(new RegExp(`([\\d,]+) ${w}`)) || [0, "0"])[1].replace(/,/g, ""));
  const mit = (amount, freq) => last(diamonds(DATA, { current: 0, date: bis, region, sources: [{ name: s.n, amount, freq }] }, now)), fest = mit(0, s.f);
  for (const freq of Object.keys(TAGE)) { const out = mit(100, freq), soll = 28000 / TAGE[freq], ist = zahl(out, "diamonds") - zahl(fest, "diamonds"); ok(Math.abs(ist - soll) <= 201, `${s.n}, ${region}: 100 Diamanten im Takt ${freq}, 280 Tage`, `${ist}, soll etwa ${Math.round(soll)}`);
    for (const [c, w] of [["sp", "SP tickets"], ["ur", "UR tickets"], ["mem", "Memory tickets"]]) ok(Math.abs(zahl(out, w) - zahl(fest, w)) <= (s[c] || 0) + 1, `${s.n}, ${region}: ${w} in 280 Tagen, Takt ${freq}`, `${zahl(out, w)}, soll etwa ${zahl(fest, w)}`); }
}
// 3) Ein Banner: erster und letzter Spieltag, Pity und Tickets zählen mit. Es zählt das nächste Banner mit der Karte, auch ein Auswahl-Banner
for (const region of ["gl", "jp"]) for (const x of DATA.banners[region].filter((y) => y.c.length === 1 && ["SP", "UR"].includes(y.kind)).slice(-4)) {
  const card = DATA.release.find((c) => c.id === x.c[0]), now = new Date(Date.parse(`${x.s}Z`) - 5 * 864e5), b = DATA.banners[region].filter((y) => y.c.includes(card.id) && Date.parse(`${y.e}Z`) > now.getTime() + 864e5).sort((y, z) => (y.s < z.s ? -1 : 1))[0];
  const K = C.of(region), start = K.gameDay(now.getTime()), t = card.r === "SP" ? "sp" : "ur", bis = K.lastDay(b.e);
  const st = K.stock({ start, done: true, have: { dia: 9000, [t]: 6 }, sources: K.sources({}), plan: plan[region] }, bis), z = K.pull(t, K.PULL_MAX, st[t], st.dia).made, p = K.odds(t, K.pityDist(t, 33), z).p[1];
  const nx = nextBanner(DATA, card, region, now), out = diamonds(DATA, { current: 9000, [`${t}_tickets`]: 6, pity: 33, player: `${card.name} ${card.r}`, region }, now), zeile = out.split("\n").filter((x) => x.startsWith("On ")).pop() || out;
  ok(findPlayer(DATA, `${card.name} ${card.r}`)[0].id === card.id && nx.from === C.dn(b.s) && nx.last === bis, `Banner ${card.name} ${region}`, JSON.stringify(nx));
  ok(zeile.startsWith(`On ${C.iso(bis)}`) && zeile.includes(`= ${fmt(z)} ${card.r} pulls, ${p > 1 - 1e-9 ? "100" : Math.min(99.9, p * 100).toFixed(1)} % chance`), `Letzter Tag ${card.name} ${region}`, `„${zeile}“, soll ${z} Züge, ${p}`);
}
// Japans Auswahl-Banner hat kein Ende: Es läuft ab seinem ersten Tag und hat keinen letzten. Das Banner für neue Konten nennt der Chat nicht
{ const c = DATA.release.find((x) => x.r === "UR"), now = new Date("2026-12-24T12:00:00Z"), wer = { player: `${c.name} UR`, region: "jp" }, D = (name, s = "2026-11-20T12:00") => ({ ...DATA, banners: { gl: [], jp: [{ s, e: "", kind: "UR-Auswahl", name, c: [c.id] }] } });
  const offen = D("Ultra Select Recruit"), b = nextBanner(offen, c, "jp", now), d = diamonds(offen, { current: 20000, ...wer }, now);
  ok(b && b.running && b.last === null && b.from === C.dn("2026-11-20"), "Banner ohne Ende läuft", JSON.stringify(b));
  ok(/"Ultra Select Recruit" is running now, no end date\./.test(gacha(offen, wer, now)), "Banner ohne Ende im Gacha-Rechner", gacha(offen, wer, now));
  ok(/his banner is running now/.test(d) && !/its last day|undefined|NaN|1970/.test(d), "Banner ohne Ende im Diamanten-Rechner", d);
  ok(nextBanner(D("Beginner Recruit (ビギナーガチャ)"), c, "jp", now) === null, "Banner für neue Konten zählt nicht");
  ok(/on 2027-02-01/i.test(diamonds(D("Ultra Select Recruit", "2027-02-01T12:00"), { current: 20000, ...wer }, now)), "Banner ohne Ende, das erst kommt");
  // Kommt daneben ein Banner mit Termin, zählt der. Dass die Karte schon jetzt wählbar ist, steht dabei
  const beide = { ...offen, banners: { gl: [], jp: [...offen.banners.jp, { s: "2027-01-15T12:00", e: "2027-01-28T23:59", kind: "UR", name: "Eigenes", c: [c.id] }] } }, x = nextBanner(beide, c, "jp", now), dx = diamonds(beide, { current: 20000, ...wer }, now), gx = gacha(beide, wer, now);
  ok(x.from === C.dn("2027-01-15") && x.last === C.of("jp").lastDay("2027-01-28T23:59") && x.also === "Ultra Select Recruit", "Banner mit Termin geht vor", JSON.stringify(x));
  ok(/On 2027-01-15, the first day of/.test(dx) && /On 2027-01-28, its last day/.test(dx) && /can also be picked in "Ultra Select Recruit" right now/.test(dx), "beide Banner im Diamanten-Rechner", dx);
  ok(/Next JP banner: 2027-01-15\. .*can also be picked in "Ultra Select Recruit" right now, no end date\./.test(gx), "beide Banner im Gacha-Rechner", gx); }
// Kam eine Karte bis zu ihrem geschätzten Tag nicht nach Global, ist kein Tag bekannt. Heute ist dann nicht „ihr“ Tag
for (const c of DATA.release.filter((x) => !x.gl && x.glEst).slice(0, 3)) {
  const an = (tage) => new Date((C.dn(c.glEst) + tage) * 864e5 + 12 * 36e5), wer = `${c.name} ${c.r}`, frage = (tage) => diamonds(DATA, { current: 5000, player: wer }, an(tage)), g = (tage) => gacha(DATA, { player: wer }, an(tage));
  ok(/ESTIMATED Global date/.test(frage(-3)) && /\(estimated\)/.test(g(-3)), `Geschätzter Tag von ${wer}, drei Tage davor`, frage(-3));
  ok(/has passed/.test(frage(19)) && !/On \d{4}-/.test(frage(19)) && /has passed/.test(g(19)) && !/\(estimated\)/.test(g(19)), `Geschätzter Tag von ${wer}, 19 Tage danach`, `${frage(19)} / ${g(19)}`);
  const ziel = diamonds(DATA, { current: 5000, player: wer, goal: 9000 }, an(19));
  ok(/has passed/.test(ziel) && /Goal 9,000 diamonds reached on \d{4}-/.test(ziel) && /^Income with/m.test(ziel), `Ziel und Einnahmen fehlen nicht, wenn der geschätzte Tag von ${wer} vorbei ist`, ziel);
}
// 4) Eigene Angaben: gleicher Name ersetzt den Betrag, neue Quellen, Pässe und Einmaliges kommen dazu, Abgeschaltetes fehlt, Unsinn stört nicht
{ const now = new Date("2026-12-24T12:00:00Z"), on = (i) => Number(last(diamonds(DATA, { current: 0, date: "2027-01-23", use_defaults: false, ...i }, now)).match(/about ([\d,]+) diamonds/)[1].replace(/,/g, ""));
  const day = (name, amount, freq, date) => ({ name, amount, freq, date }), all = Number(last(diamonds(DATA, { current: 0, date: "2027-01-23" }, now)).match(/about ([\d,]+) diamonds/)[1].replace(/,/g, "")), diff = (i) => all - Number(last(diamonds(DATA, { current: 0, date: "2027-01-23", ...i }, now)).match(/about ([\d,]+) diamonds/)[1].replace(/,/g, ""));
  for (const [t, ist, soll] of [["100 am Tag", on({ sources: [day("x", 100, "daily")] }), 3000], ["einmalig ohne Datum", on({ sources: [day("x", 700, "once")] }), 700], ["einmalig danach", on({ sources: [day("x", 700, "once", "2027-02-01")] }), 0], ["alle zwei Wochen", on({ sources: [day("x", 50, "biweekly")] }), 100], ["Monatspass", on({ monthly_pass: 90 }), 2700],
    ["ohne Daily Mission", diff({ off: ["daily mission"] }), 1800], ["Daily Mission 20 statt 60", diff({ sources: [day("Daily Mission", 20, "daily")] }), 1200], ["Unsinn", on({ sources: [{ amount: "viel", freq: "daily" }, { amount: 5, freq: "nie" }, null], extra_daily: -5, sp_tickets: "abc" }), 0]]) ok(ist === soll, `Eigene Angaben: ${t}`, `${ist}, soll ${soll}`);
  ok(/not a date/.test(diamonds(DATA, { current: 1, date: "2027-02-30" }, now)) && /in the past/.test(diamonds(DATA, { current: 1, date: "2026-12-01" }, now)), "Falsches und vergangenes Datum");
  // Zehn Jahre voraus wie beim Ziel. Ein Tag im Jahr 9999 rechnete vorher 14 Sekunden, so lange wartet kein Chat
  ok(/^On 2036-12-21: about/m.test(diamonds(DATA, { current: 1, date: "2036-12-21" }, now)) && /^The date 2036-12-22 is more than 10 years away/.test(diamonds(DATA, { current: 1, date: "2036-12-22" }, now)) && /10 years/.test(diamonds(DATA, { current: 1, date: "9999-12-31" }, now)), "Höchstens zehn Jahre voraus");
  ok(/in 0 days/.test(diamonds(DATA, { current: 500, goal: 400 }, now)) && / reached on 2027-01-0\d /.test(diamonds(DATA, { current: 0, goal: 5000 }, now)), "Ziel in Diamanten", diamonds(DATA, { current: 0, goal: 5000 }, now)); }
console.log(bad ? `${bad} von ${n} Prüfungen falsch` : `Rechner im Chat: ${n} Zahlen wie Diamanten-Rechner und Pull-Planer`);
process.exit(bad ? 1 : 0);
