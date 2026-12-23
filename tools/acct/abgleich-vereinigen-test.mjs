// Was beim Konto-Abgleich herauskommt, wenn zwei Geräte vom selben Stand aus Verschiedenes geändert haben (23.12.2026): hub/account.js, fuse().
// Je Fall: gemeinsamer Stand, Stand hier, Stand im Konto → Ergebnis. Dasselbe muss herauskommen, wenn hier und Konto vertauscht sind.
//   node tools/acct/abgleich-vereinigen-test.mjs [Hub-Ordner]
import vm from "node:vm";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const HUB = path.resolve(process.argv[2] || fileURLToPath(new URL("../..", import.meta.url)));
let bad = 0; const ok = (c, t) => { console.log((c ? "ok   " : "FAIL ") + t); if (!c) bad++; }, J = JSON.stringify, klon = v => JSON.parse(J(v));
const speicher = {}, el = () => ({ classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, dataset: {}, addEventListener() {}, setAttribute() {}, appendChild() {}, querySelector: () => null, querySelectorAll: () => [] });
const w = { console, document: { visibilityState: "visible", body: el(), createElement: el, getElementById: () => null, addEventListener() {} }, location: { hostname: "x", hash: "" }, setTimeout() {}, setInterval() {}, clearTimeout() {}, addEventListener() {}, dispatchEvent() {},
  localStorage: { getItem: k => speicher[k] ?? null, setItem(k, v) { speicher[k] = v; }, removeItem(k) { delete speicher[k]; } }, fetch: () => new Promise(() => {}) };
w.window = w; vm.runInNewContext(fs.readFileSync(path.join(HUB, "hub/account.js"), "utf8"), w, { filename: "hub/account.js" });
const { _fuse, _still } = w.HFHAccount;
// k = Schlüssel; was null = gab es nicht, undefined = unbekannt. neuer: die Änderung hier ist die spätere
const eins = (k, was, hier, konto, neuer = true) => { const t = v => v === undefined ? undefined : v === null ? null : J(v), r = _fuse(was === undefined ? null : { [k]: t(was) }, { [k]: t(hier) }, { [k]: t(konto) }, neuer); return { aus: JSON.parse(r.out[k]), andere: r.other && JSON.parse(r.other[k]) }; };
// beide Richtungen: hier/Konto vertauscht (dann ist auch „neuer“ vertauscht)
function fall(name, k, was, a, b, soll, { konflikt = null, form = v => v } = {}) {
  const r1 = eins(k, was, a, b, true), r2 = eins(k, was, b, a, false), g = v => J(form(klon(v)));
  ok(g(r1.aus) === g(soll) && g(r2.aus) === g(soll) && !!r1.andere === !!konflikt && (!konflikt || g(r1.andere) === g(konflikt) && g(r2.andere) === g(konflikt)), name + (g(r1.aus) !== g(soll) ? ` · heraus kam ${g(r1.aus)}` : g(r2.aus) !== g(soll) ? ` · vertauscht ${g(r2.aus)}` : !!r1.andere !== !!konflikt ? ` · Konflikt: ${!!r1.andere}` : konflikt && g(r1.andere) !== g(konflikt) ? ` · andere Fassung ${g(r1.andere)}` : ""));
}

console.log("Team Builder");
const TB = "hfhtools:teams", leer = { slots: {}, libero: null, bench: {}, coach: null }, t = (name, ...ids) => ({ name, slots: Object.fromEntries(ids.map((id, i) => [i + 1, { id }])), libero: null, bench: {}, coach: null }), l = (...list) => ({ cur: 0, list });
const nachName = v => ({ list: v.list.map(x => [x.name, Object.values(x.slots).map(s => s.id).join()].join(":")).sort() }), W = l(t("Alpha", 1), t("Beta", 2), t("Gamma", 3)), F = { form: nachName };
fall("umbenannt hier, neues Team dort", TB, W, l(t("Alpha neu", 1), t("Beta", 2), t("Gamma", 3)), l(t("Alpha", 1), t("Beta", 2), t("Gamma", 3), t("Delta", 4)), l(t("Alpha neu", 1), t("Beta", 2), t("Gamma", 3), t("Delta", 4)), F);
fall("gelöscht hier, ein anderes geändert dort", TB, W, l(t("Beta", 2), t("Gamma", 3)), l(t("Alpha", 1), t("Beta", 9), t("Gamma", 3)), l(t("Beta", 9), t("Gamma", 3)), F);
fall("umbenannt hier, geändert dort: dasselbe Team bekommt beides", TB, W, l(t("Alpha neu", 1), t("Beta", 2), t("Gamma", 3)), l(t("Alpha", 7), t("Beta", 2), t("Gamma", 3)), l(t("Alpha neu", 7), t("Beta", 2), t("Gamma", 3)), F);
fall("gelöscht hier, dasselbe geändert dort: bleibt", TB, W, l(t("Beta", 2), t("Gamma", 3)), l(t("Alpha", 7), t("Beta", 2), t("Gamma", 3)), l(t("Alpha", 7), t("Beta", 2), t("Gamma", 3)), F);
fall("auf beiden gelöscht", TB, W, l(t("Beta", 2), t("Gamma", 3)), l(t("Beta", 2)), l(t("Beta", 2)), F);
fall("dasselbe Team auf beiden geändert: die spätere Fassung gilt, die andere ist vollständig dabei", TB, W, l(t("Alpha", 7), t("Beta", 2), t("Gamma", 3)), l(t("Alpha", 8), t("Beta", 2)), l(t("Alpha", 7), t("Beta", 2)), { ...F, konflikt: l(t("Alpha", 8), t("Beta", 2)) });
fall("auf beiden dasselbe geändert", TB, W, l(t("Alpha", 7), t("Beta", 2), t("Gamma", 3)), l(t("Alpha", 7), t("Beta", 2), t("Gamma", 3)), l(t("Alpha", 7), t("Beta", 2), t("Gamma", 3)), F);
fall("neu auf beiden mit demselben Namen: beide bleiben, eins bekommt eine Nummer", TB, W, l(...W.list, t("Neu", 5)), l(...W.list, t("Neu", 6)), l(...W.list, t("Neu", 5), t("Neu (2)", 6)), F);
fall("„Team 2“ auf beiden neu: das zweite heißt „Team 3“", TB, l(t("Team 1", 1)), l(t("Team 1", 1), t("Team 2", 5)), l(t("Team 1", 1), t("Team 2", 6)), l(t("Team 1", 1), t("Team 2", 5), t("Team 3", 6)), F);
fall("das leere „Team 1“ vom ersten Öffnen kommt nicht doppelt", TB, undefined, l({ name: "Team 1", ...leer }), l(t("Team 1", 4), t("Alpha", 1)), l(t("Team 1", 4), t("Alpha", 1)), F);
fall("ohne gemeinsamen Stand: gleiche Teams nur einmal, alle anderen bleiben", TB, null, l(t("Alpha", 1), t("Beta", 2)), l(t("Alpha", 1), t("Gamma", 3)), l(t("Alpha", 1), t("Beta", 2), t("Gamma", 3)), F);
{ const hier = { cur: 1, list: [t("Alpha", 1), t("Beta", 2), t("Gamma", 3)] }, dort = { cur: 0, list: [t("Null", 0), t("Alpha", 1), t("Beta", 2)] }; const a = eins(TB, W, hier, dort, true).aus, b = eins(TB, W, hier, dort, false).aus; ok(a.list[a.cur].name === "Beta" && b.list[b.cur].name === "Beta", "offen bleibt das Team, das auf diesem Gerät offen ist"); }

console.log("Karten, Angepinntes, Häkchen, Planer, Rechner");
const o = (...chars) => ({ v: 1, t: 5, chars });
fall("Meine Karten: hinzugefügt hier, entfernt dort", "hfh:own", o(1, 2, 3), o(1, 2, 3, 4), o(1, 3), o(1, 3, 4));
fall("Meine Karten ohne gemeinsamen Stand: vereinigt", "hfh:own", undefined, o(1, 4), o(2, 3), o(1, 2, 3, 4));
const p = (...ids) => ids.map(id => ({ id, t: "Pin " + id }));
fall("Angepinntes: hier angepinnt, dort gelöst", "hfh:pins", p("a", "b"), p("c", "a", "b"), p("a"), p("c", "a"));
fall("Codes abgehakt auf beiden", "hfhtools:codes-done", { A: 1 }, { A: 1, B: 1 }, { A: 1, C: 1 }, { A: 1, B: 1, C: 1 }, { form: v => Object.keys(v).sort() });
fall("Codes: ein Häkchen weg, eins dazu", "hfhtools:codes-done", { A: 1, B: 1 }, { B: 1 }, { A: 1, B: 1, C: 1 }, { B: 1, C: 1 }, { form: v => Object.keys(v).sort() });
fall("Karten im Wiki, je Karte", "hfhtools:own", { 1101: 1 }, { 1101: 1, 1201: 1 }, { 1101: 0, 1301: 1 }, { 1101: 0, 1201: 1, 1301: 1 });
fall("Pull-Planer: jede Karte für sich", "hfh-pullplan-v1", { want: { 1: 1, 2: 1 }, have: 100 }, { want: { 1: 2, 2: 1 }, have: 100 }, { want: { 1: 1, 3: 1 }, have: 250 }, { want: { 1: 2, 3: 1 }, have: 250 }, { form: v => [Object.entries(v.want).sort(), v.have] });
// Diamanten-Rechner: Er rechnet seinen Stand bei jedem Öffnen von selbst auf heute hoch und merkt sich in rolled, von wo aus. Eingetipptes ist ein Text.
const DI = "hfh-tools-diamanten-v1", q = (name, amount, more) => ({ name, amount, freq: "daily", day: 1, date: "2026-12-01", on: true, v: false, ...more }), Q = [q("Daily Mission", 60), q("Quiz", 10), q("Peak", 30)], kurzD = v => [v.cur, v.startDate, v.todayDone, v.kontoT || 0, v.goal, v.sources.map(x => x.name + " " + x.amount)];
const dia = (cur, tag, m = {}, sources = Q) => ({ cur, startDate: "2026-12-" + tag, todayDone: true, mode: "goal", goal: 5000, pull: "", target: "2026-12-31", sources, ...m }), hoch = (cur, tag, von) => dia(cur, tag, { todayDone: false, rolled: { from: von.startDate, old: +von.cur }, target: "2027-01-" + tag }), D1 = dia("4000", "01"), FD = { form: kurzD };
fall("Diamanten: Einnahme hier geändert, Stand dort eingetippt", DI, D1, dia("4000", "01", {}, [q("Daily Mission", 77), ...Q.slice(1)]), dia("4500", "02"), dia("4500", "02", {}, [q("Daily Mission", 77), ...Q.slice(1)]), FD);
for (const [was, a, b, soll] of [["an verschiedenen Tagen von selbst hochgerechnet: der spätere Tag gilt", hoch(4300, "04", D1), hoch(4100, "02", D1), hoch(4300, "04", D1)], ["hier hochgerechnet, dort eingetippt: Eingetipptes gilt", hoch(4300, "04", D1), dia("6000", "02"), dia("6000", "02")], ["hier eingetippt, dort das Spielkonto neu eingelesen: das gilt", dia("6000", "04"), dia(6100, "03", { kontoT: 99 }), dia(6100, "03", { kontoT: 99 })]])
  for (const [x, y] of [[a, b], [b, a]]) fall("Diamanten: " + was, DI, D1, x, y, soll, FD);
fall("Diamanten: auf beiden eingetippt", DI, D1, dia("6000", "02"), dia("7000", "02"), dia("6000", "02"), { ...FD, konflikt: dia("7000", "02") });
fall("Diamanten: auf beiden eine neue Einnahme, beide heißen noch gleich", DI, D1, dia("4000", "01", {}, [...Q, q("Neue Einnahme", 5)]), dia("4000", "01", {}, [...Q, q("Neue Einnahme", 9)]), dia("4000", "01", {}, [...Q, q("Neue Einnahme", 5), q("Neue Einnahme (2)", 9)]), FD);
{ const tag = d => Q.map(x => ({ ...x, date: "2026-12-" + d })), neu = dia(1000, "20", { target: "2027-01-20" }, tag("20")), alt = hoch(4300, "04", D1); for (const [x, y] of [[neu, alt], [alt, neu]]) fall("Diamanten beim ersten Login: ein nur geöffneter Rechner weicht dem benutzten, nichts steht doppelt da", DI, null, x, y, alt, FD);
  const [T, ...R] = tag("20"), a = dia("300", "20", {}, tag("20")), mehr = dia("300", "20", {}, [{ ...T, amount: 99 }, ...R]);
  fall("und auf beiden benutzt: ein Widerspruch, auch dann steht nichts doppelt da", DI, null, a, alt, a, { ...FD, konflikt: alt });
  fall("und eine Einnahme verschieden: sie steht nur einmal da", DI, null, a, mehr, a, { ...FD, konflikt: mehr });
  fall("und nur das Datum täglicher Einnahmen verschieden: kein Widerspruch", DI, null, a, dia("300", "20", {}, tag("18")), a, FD); }
fall("Peak-Inventar: Karte hier, Potential dort", "peak.inv", { own: [1], mems: {}, roster: { 1: { lv: 1 } }, pots: [{ uid: "a", v: 1 }] }, { own: [1, 2], mems: {}, roster: { 1: { lv: 1 }, 2: { lv: 5 } }, pots: [{ uid: "a", v: 1 }] }, { own: [1], mems: {}, roster: { 1: { lv: 9 } }, pots: [{ uid: "a", v: 1 }, { uid: "b", v: 2 }] }, { own: [1, 2], mems: {}, roster: { 1: { lv: 9 }, 2: { lv: 5 } }, pots: [{ uid: "a", v: 1 }, { uid: "b", v: 2 }] }, { form: v => [v.own, Object.entries(v.roster).sort(), v.pots] });
fall("Peak-Team, unteilbar: die spätere Änderung gilt, die andere liegt daneben", "peak.mine", { a: 1 }, { a: 2 }, { a: 3 }, { a: 2 }, { konflikt: { a: 3 } });
{ const meta = { t: { slots: { 1: { id: 1 } } }, n: "Meta-Angriff (Kageyama & Co.)" }, eigen = { t: { slots: { 1: { id: 2 } } }, n: "Meta-Angriff (Kageyama & Co.) (geändert)" }, meta2 = { t: { slots: { 1: { id: 3 } } }, n: "Meta-Angriff (Hinata & Co.)" };
  for (const [x, y] of [[meta, eigen], [eigen, meta]]) fall("Peak ohne gemeinsamen Stand: das Meta-Team, das beim ersten Öffnen dasteht, weicht dem eigenen", "peak.mine", null, x, y, eigen);
  fall("Peak ohne gemeinsamen Stand: zwei Meta-Teams sind kein Widerspruch", "peak.opp", null, meta, meta2, meta); fall("Peak: bewusst ein Meta-Team genommen, dort das eigene geändert", "peak.mine", { t: 0, n: "x" }, meta, eigen, meta, { konflikt: eigen }); }
fall("unbekannter Schlüssel: ebenso", "hfh:neueApp", { a: 1 }, { a: 2 }, { a: 3 }, { a: 2 }, { konflikt: { a: 3 } });
for (const k of ["hfh:lang", "hfh:ui", "hfh:pro", "hfhtools:navzu", "hfhtools:fTeam", "hfh-cc-sim-v1:runs100", "hfh-cc-sim-v1:tutSeen", "peak.lang", "peak.tab", "hfhhub:wikiSeen", "hfh:konto:res"]) { const r = _fuse({ [k]: '"a"' }, { [k]: '"b"' }, { [k]: '"c"' }, true); if (r.out[k] !== '"b"' || r.other || !_still(k)) ok(false, "Einstellung " + k + " geht nicht still"); }
ok(true, "Einstellungen: die spätere gilt, ohne Hinweis"); for (const k of [TB, "hfh:own", "hfh:pins", "peak.inv", "peak.mine", "hfh-cc-sim-v1:profiles", "hfh-cc-sim-v1:accounts", "hfh-cc-sim-v1:saved", "hfh-pullplan-v1", "hfh-tools-diamanten-v1", "hfhtools:own", "hfh-packs"]) if (_still(k)) ok(false, k + " darf nicht still ersetzt werden");
{ const r = _fuse({ [TB]: J(W) }, { [TB]: "kein JSON" }, { [TB]: J(l(t("Alpha", 9))) }, false); ok(r.out[TB] === J(l(t("Alpha", 9))) && r.other[TB] === "kein JSON", "ein unlesbarer Text macht nichts kaputt"); }

console.log("CC-Simulator: Teams, Kader, Spielkonten");
const PR = "hfh-cc-sim-v1:profiles", KO = "hfh-cc-sim-v1:accounts";
const sp = (id, lv = 80, more = {}) => id ? { id, lv, skill: { S1: lv > 80 ? 5 : 1 }, memory: null, ...more } : null;
const team = (name, ids, coach = null, more = {}) => ({ name, team: { slots: Object.fromEntries([1, 2, 3, 4, 5, 6].map((n, i) => [n, typeof ids[i] === "object" ? ids[i] : sp(ids[i])])), libero: null, bench: [], coach: coach ? { uid: coach.uid, id: coach.id, lv: coach.lv, target: "random" } : { id: null, target: "random" }, setterSlot: "auto", ...more } });
const co = (uid, id, lv = 1) => ({ uid, id, lv, level: lv, pas: [] });
const prof = (teams, more = {}) => ({ teams, cur: 0, roster: {}, cheer: { list: [], slots: {} }, coll: { def: 0, lv: {} }, bstar: {}, coachCfg: {}, coaches: [], ...more });
const cc = (mine, konten = null, lab = prof([team("Test 1", [])])) => ({ [PR]: { mine, lab, best: { fest: Math.random() } }, [KO]: konten });
const kto = (cur, data, ...list) => ({ cur, list: list.map(([id, name, key]) => ({ id, name, ...(key ? { game: { key } } : {}) })), data });
function paar(was, hier, konto, neuer = true) { const txt = o => o && Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v === null ? null : J(v)])), r = _fuse(txt(was), txt(hier), txt(konto), neuer), weg = o => o && Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v === null ? null : JSON.parse(v)])); return { aus: weg(r.out), andere: weg(r.other) }; }
const zeig = x => x.teams.map(z => z.name + ":" + Object.values(z.team.slots).map(s => s ? s.id : "-").join("").replace(/-+$/, "")).join(" "), mine = r => r.aus[PR].mine;
const alle = r => { const k = r.aus[KO] || kto("a1", {}, ["a1", ""]); return Object.fromEntries(k.list.map(e => [e.id, zeig(e.id === k.cur ? mine(r) : k.data[e.id])])); };
{ const A = prof([team("Team 1", [1, 2]), team("Team 2", [3])], { roster: { 1: sp(1), 2: sp(2) } });
  let r = paar(cc(A), cc(prof([team("Team 1", [1, 5]), team("Team 2", [3])], { roster: A.roster })), cc(prof([team("Team 1", [sp(1, 100), 2]), team("Team 2", [3]), team("Team 3", [7])], { roster: { 1: sp(1, 100), 2: sp(2) } })));
  ok(zeig(mine(r)) === "Team 1:15 Team 2:3 Team 3:7" && mine(r).roster[1].lv === 100 && !r.andere, "Aufstellung hier, Stufe und neues Team dort: " + zeig(mine(r)) + ", Stufe " + mine(r).roster[1].lv);
  r = paar(cc(A), cc(prof([team("Team 1", [1, 5]), A.teams[1]], { roster: A.roster })), cc(prof([team("Team 1", [1, 6]), A.teams[1]], { roster: A.roster })), false);
  ok(zeig(mine(r)) === "Team 1:16 Team 2:3" && zeig(r.andere[PR].mine) === "Team 1:15 Team 2:3", "dasselbe Team auf beiden: die spätere Fassung gilt, die andere ist dabei");
  const leer4 = [1, 2, 3, 4].map(i => team("Team " + i, [])); r = paar(null, cc(prof(leer4)), cc(A), false); ok(zeig(mine(r)) === "Team 1:12 Team 2:3 Team 3: Team 4:" && !r.andere, "leere Teams vom ersten Öffnen stören nicht: " + zeig(mine(r)));
  r = paar(cc(A), { ...cc(A), [PR]: { ...cc(A)[PR], lab: prof([team("Test 1", [9])]) } }, cc(prof([team("Team 1", [2, 1]), A.teams[1]], { roster: A.roster }))); ok(zeig(mine(r)) === "Team 1:21 Team 2:3" && zeig(r.aus[PR].lab) === "Test 1:9" && !r.andere, "eigene Teams und Test-Teams sind getrennt"); }
{ const c1 = co("x1", 7, 60), A = prof([team("Team 1", [1], c1)], { coaches: [c1] });
  let r = paar(cc(A), cc(prof([team("Team 1", [1], c1), team("Team 2", [2], co("x2", 8))], { coaches: [c1, co("x2", 8)] })), cc(prof([team("Team 1", [1, 4], co("y9", 7, 60))], { coaches: [co("y9", 7, 60)] })));
  const da = new Set(mine(r).coaches.map(z => z.uid)); ok(mine(r).teams.length === 2 && mine(r).teams.every(z => da.has(z.team.coach.uid)) && mine(r).coaches.filter(z => z.id === 7).length === 1, "Coaches: jeder nur einmal, und jedes Team findet seinen wieder (" + mine(r).coaches.map(z => z.uid + "/" + z.id).join(", ") + ")");
  const c2 = co("x2", 8), B = prof([team("Team 1", [1], c1)], { coaches: [c1, c2] }); r = paar(cc(B), cc(prof([team("Team 1", [1], c1)], { coaches: [c1] })), cc(prof([team("Team 1", [1], c1), team("Team 2", [2], c2)], { coaches: [c1, c2] })));
  ok(mine(r).coaches.some(z => z.uid === "x2") && mine(r).teams[1].team.coach.uid === "x2", "Coach hier entfernt, dort in ein neues Team gesetzt: das Team behält ihn"); }
{ const ein = (t, lv, u, more = {}) => ({ own: { chars: [1, 2, 3], game: t }, roster: { 1: sp(1, lv), 2: sp(2, lv) }, pots: { list: [{ uid: u + 1, id: 50, v: lv }, { uid: u + 2, id: 51, v: 1 }] }, coaches: [co(u + "c", 7, lv)], ...more }), A = prof([team("Team 1", [1])], ein(1000, 80, "p"));
  let r = paar(cc(A), cc(prof([team("Team 1", [1, 2])], ein(1000, 80, "p"))), cc(prof([team("Team 1", [1])], ein(2000, 100, "q")))); ok(zeig(mine(r)) === "Team 1:12" && mine(r).own.game === 2000 && mine(r).roster[1].lv === 100 && mine(r).pots.list.length === 2 && mine(r).coaches.length === 1 && !r.andere, "Konto dort neu eingelesen, Team hier geändert: beides da, nichts doppelt");
  r = paar(cc(A), cc(prof([team("Team 1", [1])], ein(3000, 90, "r"))), cc(prof([team("Team 1", [1])], ein(2000, 100, "q")))); ok(mine(r).own.game === 3000 && mine(r).roster[1].lv === 90 && mine(r).pots.list.length === 2, "auf beiden eingelesen: der spätere Mitschnitt gilt, nichts doppelt");
  const hand = prof([team("Team 1", [1])], ein(1000, 80, "p")); hand.roster[1] = sp(1, 85); r = paar(cc(A), cc(hand), cc(prof([team("Team 1", [1])], ein(2000, 100, "q")))); ok(mine(r).roster[1].lv === 100 && !!r.andere, "von Hand geänderter Kader hier, neu eingelesen dort: der Mitschnitt gilt, die Handänderung kommt in die Sicherung"); }
{ const a1 = prof([team("Team 1", [1])]), a2 = prof([team("Team 1", [2])]), L = [["a1", "Haupt"], ["a2", "Zweit"]], A = cc(a1, kto("a1", { a2 }, ...L)), e1 = prof([team("Team 1", [1, 9])]), e2 = prof([team("Team 1", [2, 8])]);
  let r = paar(A, cc(a2, kto("a2", { a1 }, ...L)), cc(e1, kto("a1", { a2 }, ...L))); ok(J(alle(r)) === J({ a1: "Team 1:19", a2: "Team 1:2" }) && r.aus[KO].cur === "a2" && zeig(mine(r)) === "Team 1:2" && !r.aus[KO].data.a2 && !r.andere, "hier das andere Spielkonto geöffnet, dort im ersten ein Team geändert: " + J(alle(r)));
  r = paar(A, cc(e2, kto("a2", { a1 }, ...L)), cc(e1, kto("a1", { a2 }, ...L)), false); ok(J(alle(r)) === J({ a1: "Team 1:19", a2: "Team 1:28" }) && r.aus[KO].cur === "a2" && !r.andere, "auf jedem Gerät ein anderes Spielkonto bearbeitet: " + J(alle(r)));
  r = paar(A, cc(a1, kto("a1", {}, L[0])), cc(a1, kto("a1", { a2: e2 }, ...L))); ok(J(alle(r)) === J({ a1: "Team 1:1", a2: "Team 1:28" }), "Spielkonto hier gelöscht, dort geändert: bleibt");
  r = paar(A, cc(a1, kto("a1", {}, L[0])), cc(e1, kto("a1", { a2 }, ...L))); ok(J(alle(r)) === J({ a1: "Team 1:19" }) && r.aus[KO].list.length === 1, "Spielkonto hier gelöscht, dort unverändert: weg");
  const B = cc(a1), n = (id, key) => cc(prof([team("Team 1", [id])]), kto("a2", { a1 }, ["a1", ""], ["a2", "Neu " + id, key])); r = paar(B, n(5, "eu:5"), n(6, "eu:6")); const k = alle(r); ok(Object.keys(k).length === 3 && k.a1 === "Team 1:1" && k[r.aus[KO].cur] === "Team 1:5" && Object.values(k).includes("Team 1:6"), "auf beiden ein neues Spielkonto mit derselben Nummer: beide bleiben (" + Object.keys(k).join(", ") + ")");
  r = paar(B, n(5, "eu:5"), cc(e1)); ok(J(alle(r)) === J({ a1: "Team 1:19", a2: "Team 1:5" }) && r.aus[KO].cur === "a2", "Spielkonto nur hier angelegt, dort das erste geändert");
  r = paar(B, cc(e1), cc(a1)); ok(r.aus[KO] === null && zeig(mine(r)) === "Team 1:19", "ohne zweites Spielkonto bleibt es bei einem Eintrag"); }
{ const dick = i => prof(Array.from({ length: 12 }, (_, t) => team("Team " + (t + 1), [i + t, i + t + 1, i + t + 2, i + t + 3, i + t + 4, i + t + 5])), { roster: Object.fromEntries(Array.from({ length: 200 }, (_, c) => [c, sp(c, 1 + (c * i) % 100, { pas: Array(20).fill(c) })])), pots: { list: Array.from({ length: 1500 }, (_, c) => ({ uid: "p" + c, id: c, v: [c, c * i] })) } }), L = [["a1", "1"], ["a2", "2"], ["a3", "3"]];
  const A = cc(dick(1), kto("a1", { a2: dick(2), a3: dick(3) }, ...L)), x = klon(A), y = klon(A); x[PR].mine.teams[0].team.slots[1].id = 99; y[KO].data.a2.teams[3].team.slots[2].id = 98; const t0 = performance.now(), r = paar(A, x, y), ms = performance.now() - t0; ok(mine(r).teams[0].team.slots[1].id === 99 && r.aus[KO].data.a2.teams[3].team.slots[2].id === 98 && ms < 1500, `drei volle Spielkonten (${Math.round((J(A).length) / 1000)} KB): ${ms.toFixed(0)} ms`); }

console.log(bad ? `\n${bad} Fehler` : "\nalles ok"); process.exit(bad ? 1 : 0);
