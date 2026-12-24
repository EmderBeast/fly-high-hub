// Match Guess je Spielserver (functions/api/client/seen.js): gezeigt wird erst, was zwei Anschlüsse am selben Tag gleich melden. Bis dahin
// bleibt der bisherige Stand stehen. Genauso, welche Runde die Kartennutzung zeigt. Dazu: Grenzen für Runde und Werte, Runden-Wechsel, neue
// Spielserver, Zwischenspeicher und wie viel ein Upload schreibt. Aufruf: node tools/client/matchguess-test.mjs [Wort]
import { readFileSync } from "node:fs";
import { welt, many } from "./welt.mjs";
import { forget } from "../../chat-api/memo.js";
let fails = 0; const only = process.argv[2] || "", ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
const w = await welt({ slow: true, users: 2 }); w.env.CLIENT_ADMINS = w.uid[1];
const real = Date.now, DAY = 864e5; let shift = 0; Date.now = () => real() + shift;
const noon = () => { shift = 0; shift = (Math.floor(real() / DAY) + 1) * DAY + 12 * 36e5 - real(); };   // immer 12 Uhr UTC, damit ein Test nie über Mitternacht läuft
const teil = async (name, f) => { if (!name.includes(only)) return; w.reset(); w.slow(true); noon(); console.log("--- " + name); await f(); w.slow(false); };

const mood = [5, 7, 8, 9, 10, 15, 18];
const side = (school, support = 0, score = 0, o = {}) => ({ school, stage: 141001 + school * 100, buff: 7, support, score, power: 100000, genre: 1, players: mood.map((m, i) => ({ card: 1001 + school * 100 + i, mood_id: m, mood_val: 100 + i })), ...o });
const GL = "garena:3019", PAIR = [[1, 5], [2, 8], [3, 6], [4, 1], [5, 7], [6, 2], [7, 4], [8, 3], [4, 5], [7, 1], [2, 6], [5, 8], [1, 7], [3, 5]];
// Runde bis zum Tag `last`: vergangene Tage mit Ergebnis, der laufende offen mit dem Support sup
const round = (last, sup = [500, 700], o = {}) => PAIR.slice(0, last + 1).map(([a, b], day) => ({ day, team1: side(a, day < last ? 9000 + day : sup[0], day < last ? 5 : 0, o), team2: side(b, day < last ? 1000 + day : sup[1], day < last ? 3 : 0, o) }));
const send = (ip, records, { term = 6, ls = GL, at = 0 } = {}) => w.call("client/seen", "", { ip, body: { hfhseen: 1, kind: "mg", ver: "1.2.60", srv: "", ls, cap: { term, captured: new Date(Date.now() - at).toISOString().slice(0, 19) + "Z", records } } });
const show = async (srv = "gl") => { forget(); const r = await w.call("client/seen", "?mg=1"); return (r.j.servers || {})[srv] || null; };
const day = (s, n) => s && s.records.find(r => r.day === n);
const A = "81.1.1.1", B = "82.2.2.2", C = "83.3.3.3", X = "99.9.9.9", X6 = "2a02:8109:1:2::5";
const ECHT = [A, B, C], FALSCH = [X, "98.8.8.8"], tage = s => s.records.map(r => r.day).join(" ");

await teil("einzelne Meldung", async () => {
  ok((await send(A, round(3))).j.ok && !await show(), "von einem Anschluss: gespeichert, aber noch nicht gezeigt");
  await send(A, round(3)); ok(!await show(), "derselbe Anschluss noch einmal: weiter nicht");
  await send(B, round(3)); let s = await show(); ok(s && s.term === 6 && s.records.length === 4 && s.reports === 2, "ein zweiter Anschluss mit demselben Stand: gezeigt");
  ok(day(s, 2).team1.score === 5 && day(s, 2).team1.support === 9002 && day(s, 3).team2.support === 700 && day(s, 3).team1.players.length === 7, "mit Aufstellung, Support und Ergebnis");
  await send(X, round(0, [1, 1], { buff: 9 }), { term: 90 }); s = await show(); ok(s.term === 6 && s.records.length === 4, "eine höhere Runde von einem einzelnen Anschluss ändert nichts");
  await send(X, round(3, [500, 700], { buff: 9 })); s = await show(); ok(day(s, 1).team1.buff === 7 && day(s, 3).team1.buff === 7, "andere Aufstellungen von einem einzelnen Anschluss auch nicht");
  await send(X, round(5, [5, 5], { buff: 9 })); s = await show(); ok(s.records.length === 4, "Tage, die nur er kennt, fehlen");
});
await teil("Support und Ergebnis", async () => {
  await send(A, round(3, [500, 700])); await send(B, round(3, [510, 720])); let d = day(await show(), 3);
  ok(d.team1.support === 500 && d.team2.support === 700, `Support so hoch, wie ihn zwei Anschlüsse gesehen haben (${d.team1.support}:${d.team2.support})`);
  await send(X, round(3, [99000000, 1])); d = day(await show(), 3); ok(d.team1.support === 500 && d.team2.support === 700, "ein einzelner riesiger Wert zählt nicht");
  await send(X, round(3, [99000000, 99000000])); d = day(await show(), 3); ok(d.team1.support <= 510 && d.team2.support <= 720, "auch nicht auf beiden Seiten");
  for (const ip of ["70.0.0.1", "70.0.0.2", "70.0.0.3"]) await send(ip, round(3)); await send("98.8.8.8", round(3, [99000000, 99000000])); d = day(await show(), 3); ok(d.team1.support <= 510 && d.team2.support <= 720, `ab fünf Anschlüssen auch nicht von zweien (${d.team1.support}:${d.team2.support})`);
  await send(A, round(3, [800, 900])); await send(C, round(3, [810, 905])); await send(B, round(3, [820, 910])); d = day(await show(), 3); ok(d.team1.support >= 800 && d.team1.support <= 820, "er wächst mit den Meldungen: " + d.team1.support);
  shift += 0.6 * DAY; for (const ip of ["71.0.0.1", "71.0.0.2"]) await send(ip, round(3, [2500, 2600])); d = day(await show(), 3); ok(d.team1.support === 2500, "nach Mitternacht reichen wieder zwei: " + d.team1.support);
  const end = sc => round(3).map(r => r.day === 3 ? { day: 3, team1: side(PAIR[3][0], 5000, sc[0]), team2: side(PAIR[3][1], 6000, sc[1]) } : r);
  await send(X, end([5, 0])); d = day(await show(), 3); ok(d.team1.score + d.team2.score === 0, "ein Ergebnis von einem Anschluss: der Tag bleibt offen");
  await send(A, end([4, 5])); await send(B, end([4, 5])); d = day(await show(), 3); ok(d.team1.score === 4 && d.team2.score === 5 && d.team1.support === 5000, "von zweien: das Ergebnis steht da");
  await send(X, end([5, 0])); await send(X6, end([5, 0])); d = day(await show(), 3); ok(d.team1.score === 4, "ein Anschluss mit IPv4 und IPv6 zählt nicht als zwei");
});
await teil("Tageswechsel", async () => {
  await send(A, round(3)); shift += DAY; await send(A, round(3)); ok(!await show(), "derselbe Anschluss an zwei Tagen: nicht bestätigt");
  await send(B, round(3)); ok((await show()).records.length === 4, "am selben Tag wie ein anderer: bestätigt");
});
await teil("Zeitpunkt", async () => {   // auto.py rechnet aus captured und dem jüngsten Tag, wann die Runde begann
  const start = Date.now() - 5.25 * DAY, passt = s => Math.floor((Date.parse(s.captured) - start) / DAY) === Math.max(...s.records.map(r => r.day));
  await send(A, round(5)); await send(B, round(5)); let s = await show(); ok(s.records.length === 6 && passt(s), "captured liegt im jüngsten gezeigten Tag");
  shift += DAY; await send(A, round(6)); s = await show(); ok(s.records.length === 6 && passt(s), "auch wenn ein Anschluss schon den nächsten Tag kennt: " + s.captured);
  await send(B, round(6)); s = await show(); ok(s.records.length === 7 && passt(s), "und danach mit ihm");
  shift += 20 * DAY; for (const ip of FALSCH) await send(ip, round(6)); s = await show(); ok(passt(s), "wer denselben Stand Wochen später noch einmal schickt, verschiebt nichts: " + s.captured);
});
await teil("Runden", async () => {
  for (const ip of [A, B, C]) await send(ip, round(6));
  for (const ip of FALSCH) await send(ip, round(2, [1, 2], { buff: 9 }), { term: 9 });
  let s = await show(); ok(s.term === 6 && s.records.length === 7, "solange eine Runde läuft, ersetzt sie nur eine Runde mit mehr Meldungen");
  shift += 25 * DAY; for (const ip of FALSCH) await send(ip, round(0, [1, 2], { buff: 9 }), { term: 9 }); s = await show(); ok(s.term === 6 && s.records.length === 7, "auch in der Pause danach");
  shift += 45 * DAY; for (const ip of [A, B]) await send(ip, round(0), { term: 7 }); s = await show(); ok(s.term === 7 && s.records.length === 1, "zehn Wochen später kommt die nächste mit zwei Meldungen");
  shift += 40 * DAY; ok((await show()).term === 7, "in der Pause bleibt die letzte Runde stehen");
  for (const ip of [X, "98.8.8.8"]) await send(ip, round(9, [1, 2], { buff: 9 }), { term: 8 }); shift += 25 * DAY; for (const ip of [A, B, C]) await send(ip, round(1), { term: 8 });
  s = await show(); ok(s.term === 8 && s.records.length === 2 && day(s, 0).team1.buff === 7, "beginnt sie wirklich, zählen Tage von früher unter derselben Nummer nicht dazu");
});
// Ein Mitschnitt darf drei Tage alt sein. Danach kommt von einer Runde nichts mehr: in der Pause schickt das Spiel eine Runde 0 ohne Tage
const GANZ = round(14), im = (s, start) => Math.floor((Date.parse(s.captured) - start) / DAY);   // alle 14 Tage mit Ergebnis; in welchem Tag liegt captured?
for (const n of [0, 5]) await teil(`Ende kommt verspätet an, vorher bis Tag ${n}`, async () => {
  const start = Date.now() - (n + 0.25) * DAY; for (const ip of [A, B]) await send(ip, round(n));
  shift += (13.9 + 2.9 - n - 0.25) * DAY; for (const ip of [A, B]) await send(ip, GANZ, { at: 2.9 * DAY });
  const s = await show(); ok(s.records.length === 14 && s.records.every(r => r.team1.score === 5) && im(s, start) === 13, `alle 14 Tage mit Ergebnis (${s.records.map(r => r.day).join(" ")}, ${s.captured})`);
  shift += 60 * DAY; for (const ip of [A, B]) await send(ip, round(1), { term: 7 }); ok((await show()).term === 7, "danach die nächste Runde");
});
for (const n of [5, 11, 12]) await teil(`erfundener Tag, am Tag ${n}`, async () => {   // eine Runde hat 14 Tage (0 bis 13), mehr nimmt der Dienst nicht an
  const start = Date.now() - (n + 0.25) * DAY, fake = { day: 27, team1: side(1, 1, 0, { buff: 9 }), team2: side(2, 1, 0, { buff: 9 }) }, passt = (s, n) => s.records.length === n + 1 && im(s, start) === n;
  for (const ip of ECHT) await send(ip, round(n)); for (const ip of FALSCH) await send(ip, [...round(n), fake]); let s = await show(); ok(passt(s, n), `laufende Runde: weiter alle Tage und nur die (${tage(s)}, ${s.captured})`);
  shift += DAY; for (const ip of FALSCH) await send(ip, [...round(n + 1), fake]); for (const ip of ECHT) await send(ip, round(n + 1)); s = await show(); ok(passt(s, n + 1), `auch wenn sie den nächsten Tag zuerst melden (${tage(s)}, ${s.captured})`);
  const done = GANZ.slice(0, n + 2); for (const ip of FALSCH) await send(ip, [...done, fake]); for (const ip of ECHT) await send(ip, done); s = await show(); ok(passt(s, n + 1), `auch wenn gerade kein Tag offen ist (${tage(s)}, ${s.captured})`);
});
// Zwei Anschlüsse, die sich absprechen, bestätigen sich auch Erfundenes. Echte Tage, die mehr Anschlüsse melden, verdecken sie damit nicht
const echt = (s, n) => s && s.term === 6 && Array.from({ length: n + 1 }, (_, i) => day(s, i)).every((r, i) => r && r.team1.buff === 7 && r.team1.school === PAIR[i][0]);   // alle Tage bis n, wie sie wirklich sind
await teil("zwei gegen drei: andere Runde am letzten Tag", async () => {
  for (const ip of ECHT) await send(ip, round(13)); for (const ip of FALSCH) await send(ip, round(0, [1, 1], { buff: 9 }), { term: 99 }); let s = await show(); ok(echt(s, 13), `die laufende Runde bleibt stehen (Runde ${s.term}: ${tage(s)})`);
  shift += 0.9 * DAY; for (const ip of FALSCH) await send(ip, round(1, [1, 1], { buff: 9 }), { term: 98 }); s = await show(); ok(echt(s, 13), `bis zu ihrem Ende (Runde ${s.term}: ${tage(s)})`);
});
for (const n of [1, 9, 12]) await teil(`zwei gegen drei: Tag 13 schon am ersten Tag, echte Meldungen erst wieder an Tag ${n}`, async () => {
  for (const ip of ECHT) await send(ip, round(0)); for (const ip of FALSCH) await send(ip, [{ ...round(13, [1, 1], { buff: 9 })[13] }]);
  shift += n * DAY; for (const ip of ECHT) await send(ip, round(n)); const s = await show(); ok(echt(s, n) && s.records.length === n + 1 && day(s, n).team1.score === 0, `alle echten Tage stehen da, und nur die (${tage(s)})`);
});
await teil("zwei gegen drei: ein Tag, den es noch nicht gibt", async () => {
  const start = Date.now() - 9.25 * DAY, mehr = [...round(9), { ...round(11, [1, 1], { buff: 9 })[11] }]; for (const ip of ECHT) await send(ip, round(9)); for (const ip of FALSCH) await send(ip, mehr);
  let s = await show(); ok(echt(s, 9) && s.records.length === 10 && im(s, start) === 9, `der offene Tag bleibt der jüngste (${tage(s)}, ${s.captured})`);
  shift += DAY; for (const ip of [A, B]) await send(ip, round(10)); s = await show(); ok(echt(s, 10) && day(s, 9).team1.score === 5, `der nächste Tag kommt weiter mit zwei Meldungen (${tage(s)})`);
  await send(C, round(10)); s = await show(); ok(echt(s, 10) && s.records.length === 11, `und mit dreien wieder nur echte (${tage(s)})`);
});
await teil("zwei gegen drei: Runde schon vor ihrem Beginn", async () => {
  for (const ip of FALSCH) await send(ip, round(13, [1, 1], { buff: 9 })); shift += 5 * DAY; for (const ip of ECHT) await send(ip, round(0)); let s = await show(); ok(echt(s, 0), `der echte erste Tag steht da (${tage(s)})`);
  shift += 13 * DAY; for (const ip of ECHT) await send(ip, round(13)); s = await show(); ok(echt(s, 13), `am Ende alle (${tage(s)})`);
});
await teil("zwei gegen drei: Ergebnis für den offenen Tag", async () => {
  for (const ip of ECHT) await send(ip, round(5)); for (const ip of FALSCH) await send(ip, round(6, [1, 1], { buff: 9 }).slice(0, 6)); let s = await show(); ok(echt(s, 5) && day(s, 5).team1.score === 0, `der offene Tag behält seine Aufstellung (Buff ${day(s, 5).team1.buff})`);
  for (const ip of FALSCH) await send(ip, round(6)); s = await show(); ok(echt(s, 6) && day(s, 5).team1.score === 5, "das echte Ergebnis steht da, sobald es zwei melden");
});
await teil("Flut erfundener Spielserver", async () => {
  w.raw.exec(`INSERT INTO client_seen_srv (ls, code, t, auto) VALUES ('garena:5001', 'na', 1, 0)`); for (const ip of [A, B]) await send(ip, round(13), { ls: "garena:5001" });
  const put = w.raw.prepare(`INSERT INTO client_seen_mg (ls, term, day, fix, data, sup1, sup2, sc1, sc2, t0, t, n) VALUES (?, ?, ?, ?, '{}', 1, 1, 0, 0, ?, ?, 2)`), late = String(Date.now() + 36e5);
  w.raw.exec("BEGIN"); for (let i = 0; i < 3500; i++) put.run("x:" + (1 + i % 50), String(1 + i % 90), String(i % 14), "f" + i, late, late); w.raw.exec("COMMIT");
  let s = await show("na"); ok(s && s.records.length === 14, `ein benannter Server behält alle Tage (${s ? tage(s) : "keine"})`);
  // dieselben echten Tage unter vielen Nummern: die ordnen sich einer Gruppe zu und zählen dort nur einmal
  w.raw.exec("BEGIN"); const srv = w.raw.prepare(`INSERT INTO client_seen_srv (ls, code, t, auto) VALUES (?, 'gl', 1, 1)`); for (let i = 0; i < 260; i++) { srv.run("garena:9" + i); w.raw.prepare(`INSERT INTO client_seen_mg SELECT ?, term, day, fix, data, sup1, sup2, sc1, sc2, t0, t, 9 FROM client_seen_mg WHERE ls = 'garena:5001'`).run("garena:9" + i); } w.raw.exec("COMMIT");
  s = await show("na"); const g = await show(); ok(s && s.records.length === 14 && g.records.length === 14 && w.n(`SELECT COUNT(*) FROM client_seen_mg`) > 7000, `auch bei ${w.n(`SELECT COUNT(*) FROM client_seen_mg`)} Zeilen (${s ? tage(s) : "keine"})`);
});
await teil("eine Runde mit mehr als 14 Tagen", async () => {   // gab es noch nie. Dann bleiben die ersten 14 Tage stehen, statt dass nichts mehr ankommt
  const pair = d => [side(1 + d % 8, 0, 0), side(1 + (d + 3) % 8, 0, 0)], lang = last => Array.from({ length: last + 1 }, (_, day) => { const [a, b] = pair(day); return { day, team1: { ...a, score: day < last ? 5 : 0 }, team2: { ...b, score: day < last ? 3 : 0 } }; });
  for (let d = 0; d <= 20; d++) { for (const ip of [A, B]) await send(ip, lang(d)); if (d < 20) shift += DAY; } const s = await show(); ok(s.records.length === 14 && s.records.every(r => r.team1.score === 5), `die ersten 14 Tage (${tage(s)})`);
  ok((await send(C, lang(20).slice(14))).s === 400, "nur spätere Tage: abgelehnt");
});
await teil("Grenzen", async () => {
  const cap = JSON.parse(readFileSync(new URL("../matchguess/capture/term6.json", import.meta.url), "utf8"));
  const recs = cap.records.map(r => ({ ...r, team1: { ...r.team1, power: 21000, genre: 0 }, team2: { ...r.team2, power: 21000, genre: 3 } }));
  ok((await send(A, recs)).s === 200 && (await send(B, cap.records)).s === 200, "der echte Mitschnitt der Runde 6 kommt durch");
  const bad = async (what, records, o) => { const r = await send(X, records, o); ok(r.s === 400 && r.j.error === "content", `${what} abgelehnt (${r.s})`); }, one = o => [{ day: 0, team1: side(1, 0, 0, o), team2: side(2) }];
  await bad("Runde 0", round(0), { term: 0 }); await bad("Runde 100", round(0), { term: 100 }); await bad("Runde 9999", round(0), { term: 9999 });
  await bad("Tag 28", [{ day: 28, team1: side(1), team2: side(2) }]); await bad("Schule 31", one({ school: 31 })); await bad("Ergebnis 10", one({ score: 10 })); await bad("Support 1e9", one({ support: 1e9 })); await bad("Laune über 100 %", one({ players: [{ card: 1101, mood_id: 1, mood_val: 1001 }] }));
  await bad("Stand von vor vier Tagen", round(0), { at: 4 * DAY }); await bad("kein Tag", []); await bad("derselbe Tag zweimal", [...round(0), ...round(0)]);
});
await teil("neue Spielserver", async () => {
  for (const ip of [A, B]) await send(ip, round(3));
  const r = await send(X, round(3), { ls: "garena:3020" }); ok(r.j.srv === "" && !w.n(`SELECT COUNT(*) FROM client_seen_srv`), "eine Meldung ordnet einen neuen Spielserver nicht zu");
  const r2 = await send(C, round(3), { ls: "garena:3020" }); ok(r2.j.srv === "", "zwei auch noch nicht: die echten Tage stehen offen in der Antwort, die könnten sie abschreiben");
  const r3 = await send(A, round(3), { ls: "garena:3020" }); ok(r3.j.srv === "gl", "drei gleiche ordnen ihn zu");
  ok((await show()).records.length === 4, "die Gruppe zeigt weiter ihren Stand");
  const na = round(3, [5, 6], { buff: 12 }); for (const ip of [A, B, C]) await send(ip, na, { ls: "garena:5001" });
  for (const ip of [X, "98.8.8.8"]) await send(ip, round(1), { ls: "garena:5001" });
  ok(!w.n(`SELECT COUNT(*) FROM client_seen_srv WHERE ls = 'garena:5001'`), "ein Spielserver mit eigenen, anderen Tagen wird nicht umbenannt");
  for (const ip of FALSCH) await send(ip, na, { ls: "garena:5002" }); for (const ip of ECHT) await send(ip, round(3), { ls: "garena:5002" });
  ok(!w.n(`SELECT COUNT(*) FROM client_seen_srv WHERE ls = 'garena:5002'`), "und keiner, zu dem es zwei bestätigte Fassungen gibt");
});
await teil("Gruppe", async () => {
  w.raw.exec(`INSERT INTO client_seen_srv (ls, code, t, auto) VALUES ('garena:3020', 'gl', 1, 0)`);
  await send(A, round(2)); await send(A, round(2), { ls: "garena:3020" }); ok(!await show(), "derselbe Anschluss auf zwei Logik-Servern zählt einmal");
  await send(B, round(2), { ls: "garena:3020" }); ok((await show()).records.length === 3, "zwei Anschlüsse auf zwei Logik-Servern bestätigen sich");
});
await teil("Stand von früher, zwei Logik-Server", async () => {   // damals eine Zeile je Aufstellung, das Ergebnis kam später dazu: einer der beiden kennt es noch nicht
  w.raw.exec(`INSERT INTO client_seen_srv (ls, code, t, auto) VALUES ('garena:3020', 'gl', 1, 0)`); const [r] = round(0), d = JSON.stringify({ team1: { ...r.team1, support: undefined, score: undefined }, team2: { ...r.team2, support: undefined, score: undefined } });
  for (const [ls, a, b] of [["garena:3020", 0, 0], [GL, 5, 3]]) w.raw.prepare(`INSERT INTO client_seen_mg (ls, term, day, fix, data, sup1, sup2, sc1, sc2, t0, t) VALUES (?, 6, 0, 'gleich', ?, 500, 500, ?, ?, ?, ?)`).run(ls, d, a, b, Date.now() - 9 * DAY, Date.now() - 9 * DAY);
  ok(day(await show(), 0).team1.score === 5, "gezeigt wird der Stand mit Ergebnis");
});
await teil("Stand von früher", async () => {
  const data = r => JSON.stringify({ team1: { ...side(r.team1.school), support: undefined, score: undefined }, team2: { ...side(r.team2.school), support: undefined, score: undefined } });
  for (const r of round(1)) w.raw.prepare(`INSERT INTO client_seen_mg (ls, term, day, fix, data, sup1, sup2, sc1, sc2, t0, t) VALUES (?, 6, ?, ?, ?, 11, 22, 3, 5, ?, ?)`).run(GL, r.day, "alt" + r.day, data(r), Date.now() - 9 * DAY, Date.now() - 9 * DAY);
  let s = await show(); ok(s && s.records.length === 2 && day(s, 1).team2.support === 22, "was vor der Umstellung gespeichert wurde, bleibt stehen");
  await send(X, round(0, [9, 9], { buff: 9 }), { term: 7 }); s = await show(); ok(s.term === 6, "bis etwas Neues bestätigt ist");
});
await teil("viele zugleich", async () => {
  const rs = await many(30, i => send(`10.0.0.${i + 1}`, round(3))); const s = await show();
  ok(rs.every(r => r.s === 200) && day(s, 3).reports === 30, `30 Anschlüsse im selben Moment: ${day(s, 3).reports} gezählt`);
  forget(); w.count.n = 0; const g = await many(20, () => w.call("client/seen", "?mg=1")); const n = w.count.n; await many(20, () => w.call("client/seen", "?mg=1"));
  ok(w.count.n === n && g[0].r.headers.get("etag") && (await w.call("client/seen", "?mg=1", { h: { "if-none-match": g[0].r.headers.get("etag") } })).s === 304, "Abrufe kommen aus dem Speicher der Instanz, unverändert = 304");
  ok((await w.call("client/seen", "?mg=1&srv=gl")).j.servers.gl && !Object.keys((await w.call("client/seen", "?mg=1&srv=na")).j.servers).length, "nur ein Server: ?srv=");
});

// ---------- Gegner-Teams
const cards = (n = 13, o = 0) => Array.from({ length: n }, (_, i) => [i, 1101 + i + o, 80, 5, 2, 3, 231700 + i, 10]), team = (who, o = {}) => ({ who, slot: 0, tier: 2, lvl: 60, pw: 190000, genre: 1, lib: 3, coach: [18, 15], sup: [2, 5], fet: [114410], cards: cards(), ...o });
const opp = (ip, teams, o = {}) => w.call("client/seen", "", { ip, body: { hfhseen: 1, kind: "opp", ver: "1.2.60", srv: "", ls: GL, t: Math.floor(Date.now() / DAY) * 86400, mode: "peak", season: 16, teams, ...o } });
const usage = async (q = "") => { forget(); return (await w.call("client/seen", "?usage=1&srv=gl&mode=peak" + q)).j; }, card = (u, id) => u.cards.find(c => c.id === id) || {};
await teil("Gegner", async () => {
  await opp(A, [team("aaaaa"), team("bbbbb", { cards: cards(7, 3), tier: 1 })]); let u = await usage();
  ok(u.teams === 2 && u.players === 2 && card(u, 1104).n === 2 && card(u, 1101).n === 1 && card(u, 1113).st === 0 && card(u, 1104).memN === 1 && card(u, 1101).mem === 231700, "Karten je Team gezählt");
  // Teams aus der Zeit, als jede Karte eine eigene Zeile hatte
  w.raw.exec(`INSERT INTO client_seen_teams (ls, mode, season, who, slot, tier, lvl, pw, genre, lib, coach, coach_lv, sup, fet, t) VALUES ('${GL}', 'peak', 16, 'ccccc', 0, 3, 1, 1, 2, 0, 18, 1, '[]', '[]', 5)`);
  for (let i = 0; i < 7; i++) w.raw.prepare(`INSERT INTO client_seen_cards (ls, mode, season, who, slot, pos, card, lv, star, reso, train, mem, mem_lv) VALUES ('${GL}', 'peak', 16, 'ccccc', 0, ?, ?, 60, 5, 2, 3, 231701, 1)`).run(i, 1101 + i);
  u = await usage(); ok(u.teams === 3 && card(u, 1101).n === 2 && card(u, 1101).lv === 70 && u.coaches[0].n === 3, `Teams von früher zählen mit (${card(u, 1101).n}, Level ${card(u, 1101).lv})`);
  ok((await usage("&tier=3")).teams === 1 && card(await usage("&tier=3"), 1101).n === 1, "auch mit Rangstufe");
  await opp(B, [team("ccccc", { cards: cards(6, 50), tier: 3 })]); u = await usage(); ok(u.teams === 3 && card(u, 1101).n === 1 && card(u, 1151).n === 1 && !w.n(`SELECT COUNT(*) FROM client_seen_cards`), "neu gesehen: der neue Stand ersetzt den alten ganz");
  const old = team("aaaaa", { cards: cards(6, 90) }); await opp(B, [old], { t: Math.floor(Date.now() / DAY) * 86400 - 86400 }); ok(!card(await usage(), 1191).n, "ein älterer Stand, der spät ankommt, ersetzt keinen neueren");
  const before = w.n(`SELECT total_changes()`); await opp(C, [team("aaaaa")]); ok(w.n(`SELECT total_changes()`) - before <= 3, `unverändert gesehen: fast nichts geschrieben (${w.n(`SELECT total_changes()`) - before})`);
});
await teil("Kartennutzung aus dem Speicher", async () => {
  w.slow(false); const ask = async (q, n = 0) => { const r = await w.call("client/seen", "?usage=1" + q), x = r.j; return [r.s, x.srv, x.mode, x.season, x.teams, x.cards.length].join("|"); };
  await opp(A, [team("aaaaa"), team("bbbbb", { tier: 1 })]); await opp(A, [team("aaaaa")], { season: 15 }); forget();
  const real = [["&srv=gl&mode=peak", "200|gl|peak|16|2|13"], ["&srv=gl&mode=peak&season=16", "200|gl|peak|16|2|13"], ["&srv=gl&mode=peak&season=15", "200|gl|peak|15|1|13"], ["&srv=gl&mode=peak&tier=1", "200|gl|peak|16|1|13"], ["&srv=" + GL + "&mode=peak", `200|${GL}|peak|16|2|13`],
    ["&srv=gl&mode=tc", "200|gl|tc|0|0|0"], ["&srv=gl&mode=peak&season=14", "200|gl|peak|14|0|0"], ["&srv=gl&mode=peak&season=15&tier=4", "200|gl|peak|15|0|0"], ["&srv=jp&mode=peak", "200|jp|peak|0|0|0"], ["&srv=garena:777&mode=peak&season=16", "200|garena:777|peak|16|0|0"], ["&srv=quatsch", "200|quatsch|peak|0|0|0"]];
  const bad = []; for (const [q, want] of real) { const got = await ask(q); if (got !== want) bad.push(`${q}: ${got}`); } ok(!bad.length, "Antworten" + (bad.length ? "  → " + bad.join(" , ") : ""));
  w.count.n = 0; for (let i = 0; i < 150; i++) { await ask("&srv=gl&mode=peak&season=" + (100 + i)); await ask(`&srv=garena:${5000 + i}&mode=tc`); } const wild = w.count.n; w.count.n = 0; for (const [q] of real) await ask(q);
  ok(wild <= 2 && w.count.n === 0, `300 Abrufe für Runden und Server ohne Daten: ${wild} Abfragen, danach kommt alles Echte weiter aus dem Speicher (${w.count.n} Abfragen)`);
});
await teil("gezeigte Runde", async () => {   // ohne ?season= zeigt die Seite die neueste Runde: welche das ist, sagen zwei Anschlüsse
  w.slow(false); const X6B = "2a02:8109:9:9::5", hex = i => i.toString(16).padStart(5, "0"), some = (n, o = 0) => Array.from({ length: n }, (_, i) => team(hex(o + i))), now = async (srv = "gl") => { forget(); return (await w.call("client/seen", `?usage=1&srv=${srv}&mode=peak`)).j; };
  await opp(A, some(8)); await opp(B, some(8, 50)); ok((await now()).season === 16 && (await now()).teams === 16, "Runde 16 von zwei Anschlüssen: gezeigt");
  await opp(X, some(1, 90), { season: 9999 }); ok((await now()).season === 16, "eine einzelne Meldung mit einer viel höheren Nummer ändert nichts: Runde " + (await now()).season);
  for (let i = 0; i < 20; i++) await opp(X, some(16, 100 + i * 16), { season: 9999 }); await opp(X6, some(4, 90), { season: 9999 }); ok((await now()).season === 16, "auch viele von demselben Anschluss nicht, mit IPv4 und IPv6: Runde " + (await now()).season);
  await opp(A, some(3), { season: 17 }); ok((await now()).season === 16 && (await usage("&season=17")).teams === 3, "eine neue Runde von einem Anschluss: noch die alte, mit Nummer schon abrufbar");
  shift += DAY; await opp(A, some(3), { season: 17 }); ok((await now()).season === 16, "derselbe an zwei Tagen: noch die alte");
  w.raw.exec(`UPDATE client_seen_rep SET k = 'x:' || hex(randomblob(8)) WHERE t < ${Date.now() - 12 * 36e5}`); ok((await now()).season === 16, "sind die Tageskennungen von gestern gelöscht, bestätigt das nichts");
  await opp(B, some(2, 60), { season: 17 }); ok((await now()).season === 17 && (await now()).teams === 5, "am selben Tag ein zweiter: gezeigt");
  const rows = () => w.n(`SELECT COUNT(*) FROM client_seen_rep`), before = rows(); for (let i = 0; i < 30; i++) await opp(`10.1.0.${i}`, some(1, 60), { season: 17 }); ok(rows() === before, "ist sie bestätigt, wird dafür nichts mehr gespeichert");
  await opp(A, some(4), { mode: "tc", season: 30 }); await opp(X, some(4), { mode: "tc", season: 16 }); ok((await now()).season === 17, "Triple Clash zählt für sich");
  // zwei Logik-Server derselben Gruppe, und die beiden Adressarten getrennt
  w.raw.exec(`INSERT INTO client_seen_srv (ls, code, t, auto) VALUES ('garena:3020', 'gl', 1, 0)`); await opp(A, some(3), { season: 18 }); await opp(A, some(3), { season: 18, ls: "garena:3020" }); ok((await now()).season === 17, "derselbe Anschluss auf zwei Logik-Servern: noch die alte");
  await opp(X6, some(3), { season: 18 }); ok((await now()).season === 17, "einer mit IPv4 und einer mit IPv6: könnte derselbe sein"); await opp(X6B, some(3), { season: 18, ls: "garena:3020" }); ok((await now()).season === 18, "zwei auf zwei Logik-Servern: gezeigt");
  // ein Server mit nur einem Nutzer: seine Daten stehen trotzdem da, und die nächste Runde kommt, sobald sie nicht mehr winzig ist
  const na = (n, season, o = 0) => opp(C, some(n, o), { ls: "garena:5001", season }), NA = () => now("garena:5001"); for (let i = 0; i < 4; i++) await na(10, 3, i * 10); ok((await NA()).season === 3 && (await NA()).teams === 40, "nur ein Nutzer auf einem Server: seine Runde steht da");
  await na(5, 4); ok((await NA()).season === 3, "eine neue mit fünf Teams noch nicht"); await na(10, 4); ok((await NA()).season === 4, "mit zehn schon");
});
await teil("gezeigte Runde, viele zugleich", async () => {
  w.slow(true); const rs = await many(20, i => opp(`10.0.0.${i + 1}`, [team(i.toString(16).padStart(5, "0"))])); ok(rs.every(r => r.s === 200) && (await usage()).season === 16 && w.n(`SELECT MAX(s1) FROM client_seen_rep`) === 2 && w.n(`SELECT COUNT(*) FROM client_seen_rep`) === 2, "20 Meldungen im selben Moment: bestätigt, zwei Zeilen dafür"); w.slow(false);
});
await teil("Grenze je Anschluss", async () => {
  w.slow(false); let n = 0, last; for (let i = 0; i < 90; i++) { last = await opp(X, Array.from({ length: 16 }, (_, k) => team((i * 16 + k).toString(16).padStart(5, "0")))); if (last.s === 200) n += 16; }
  ok(last.s === 429 && n >= 800 && n <= 1200, `ein Anschluss kann am Tag höchstens ${n} Teams melden`); ok((await opp(A, [team("fffff")])).s === 200, "andere melden weiter");
  ok((await send(X, round(1))).s === 200, "sein Match-Guess-Stand kommt noch an");
  // jeder neue Match-Guess-Stand zählt einzeln: 60 Meldungen mit je 14 anderen Ständen wären sonst 840 neue Einträge
  let last2; for (let i = 0; i < 60; i++) last2 = await send(C, Array.from({ length: 14 }, (_, day) => ({ day, team1: side(1, 0, 0, { buff: i }), team2: side(2) })));
  n = w.n(`SELECT COUNT(*) FROM client_seen_mg`); ok(last2.s === 429 && n < 350, `ein Anschluss legt am Tag höchstens ${n} neue Match-Guess-Stände an`);
  let good = 0; for (let i = 0; i < 150; i++) if ((await send(B, round(13, [500 + i, 700 + i]))).s === 200) good++; ok(good === 150, "eine ganze Runde, 150-mal am Tag mit wachsendem Support: alles kommt an");
});
console.log(fails ? `${fails} FEHLER` : "alles ok"); process.exit(fails ? 1 : 0);
