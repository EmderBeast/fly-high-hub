// Tests für die Testliste und die Belohnungen: Prüfer (scan.cjs), Liste (list.json), Hub-Dienst (functions/api/client/tests.js,
// functions/api/bot/tests.js). Ohne wrangler (node:sqlite statt D1). Aufruf: node tools/tests/test.mjs
import { fakeD1 } from "../client/d1.mjs";
import { createRequire } from "node:module";
import fs from "node:fs";
const require = createRequire(import.meta.url);
const S = require("../../client/tests/scan.cjs"), F = require("./fake.cjs");
const { onRequest: client, resetList, resetMemo, verdictCode } = await import("../../functions/api/client/tests.js");
const { onRequest: review } = await import("../../functions/api/client/review.js");
const { onRequest: bot } = await import("../../functions/api/bot/tests.js"), { forget } = await import("../../chat-api/memo.js");
let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };

// ---------- Liste ----------
const LIST = JSON.parse(fs.readFileSync(new URL("../../client/tests/list.json", import.meta.url), "utf8"));
const data = fs.readFileSync(new URL("../../wiki/lib/hfh-data.js", import.meta.url), "utf8");
const D = JSON.parse(data.slice(data.indexOf("{"), data.lastIndexOf("}") + 1));
const rar = new Map(D.characters.map((c) => [c.id, c.rarity]));
ok(LIST.items.length > 500 && new Set(LIST.items.map((x) => x.k)).size === LIST.items.length, `Liste: ${LIST.items.length} Einträge, Schlüssel eindeutig`);
ok(LIST.items.filter((x) => x.t !== "b" && x.t !== "m").every((x) => ["SSR", "UR", "SP"].includes(rar.get(x.c))), "keine N/R/SR-Karte in der Liste");
ok(LIST.items.filter((x) => x.t === "b").every((x) => x.cs.some((c) => ["SSR", "UR", "SP"].includes(rar.get(c)))), "Bonds nur mit mindestens einer SSR/UR/SP-Karte");
ok(LIST.items.filter((x) => x.t === "m").every((x) => ["SSR", "UR", "SP"].includes(x.r)), "Memories nur SSR/UR/SP");
ok(["gl", "na", "sea", "jp", "tw", "kr", "cn"].every((s) => LIST.servers.some((x) => x.id === s)), "alle 7 Server");
ok(LIST.items.every((x) => x.pts >= 10 && x.pts <= (x.imp ? 100 : 50) && x.nm && x.ti), "jeder Eintrag hat Punkte, Name, Titel");
ok(LIST.items.filter((x) => x.imp).every((x) => x.w === 1 && x.pts >= 60 && x.ti.startsWith("TOP −" + x.imp.loss + "%: ") && (x.g !== null || x.imp.jp === true && x.imp.n === 0)), "wichtigste Tests: wanted, mindestens 60 Punkte, Verlust im Namen");
ok(/bench for the whole match/.test((LIST.hints || {}).n || "") && /do not sub it in/i.test(LIST.hints.n) && LIST.items.some((x) => x.t === "n"), "Bank-Tests tragen den Hinweis: ganz auf der Bank lassen, nicht einwechseln");
ok(/sub it out/.test((LIST.hints2 || {}).u || "") && !(LIST.hints || {}).u && LIST.kinds.u === "Court, then bench" && LIST.items.some((x) => x.k === "c5203:S2:out" && x.t === "u"), "Erst-Feld-dann-Bank-Tests stehen drin, mit Hinweis: erst spielen, dann auswechseln");
ok(LIST.items.filter((x) => x.t === "u").every((x) => /after the sub-out$/.test(x.ti)), "Erst-Feld-dann-Bank-Tests heißen \"… after the sub-out\"");
ok(LIST.items.some((x) => x.k === "c5506:S3:bench") && LIST.items.some((x) => x.k === "c5501:S3:bench"), "Bank-Tests stehen drin (Konoha und Oikawa School Festival S3)");

// ---------- Prüfer ----------
// Karten: 5205 SP (Shirabu BB), 5501 SP (Oikawa ScF, bleibt auf der Bank), 5401 (wird eingewechselt), 5506 SP (Konoha ScF, nur JP),
// 1101 SSR, dazu eine SR-Karte für den Ausschluss
const low = D.characters.find((c) => c.rarity === "SR").id;
const home = [5205, 1101, low, 1102, 1103, 1104, 1105, 5501, 5401, 5506, 5103];   // 7-10 = Bank
const away = [1601, 1301, 1201, 1704, 2707, 2711, 1109];
const PLAY = [0, 1, 2, 3, 4, 5, 13, 14, 15, 16, 17, 18];   // Ballkontakte: das Match wurde ausgespielt
const rallies = (hits) => [
  [{ court: [0, 1, 2, 3, 4, 5, 13, 14, 15, 16, 17, 18], hits, cast: [52051101, 11012001], buffs: [55013111, 55063111, 51031001, 110010001, 221110501, low * 10000 + 1001, 11051001], failed: [11014001], cd: [11013001] }],
  [{ court: [0, 1, 2, 3, 4, 8, 13, 14, 15, 16, 17, 18], buffs: [52055212, 54015201] }],      // 5401 jetzt eingewechselt (Platz 8)
  [{ court: [0, 1, 2, 3, 4, 8, 13, 14, 15, 16, 17, 18], buffs: [54011001, 55015401] }],
];
const text = F.match({ home, away, rallies: rallies(PLAY) });
const r = S.scanText(text);
ok(r.ok && r.kind === "cc" && r.pvp === 9 && r.frames === 3, "Match gelesen (3 Frames, CC)");
ok(r.keys.includes("c5205:S1") && r.keys.includes("c1101:S2") && r.keys.includes("c5205:R2"), "Skills und Resonanz erkannt");
ok(r.keys.includes("b1001") && r.keys.includes("m221110"), "Bond und Memory erkannt");
ok(!r.keys.includes("c1101:S4") && !r.keys.includes("c1101:S3"), "fehlgeschlagener Skill und Abklingzeiten-Liste zählen nicht");
// Bond 1241 (Blazing Beach): die Team-Marke 112411131 setzt jede Blazing-Beach-Karte auch ohne den Bond, sie belegt ihn nicht.
// Ein Beleg sind nur die Moral am Ende des Ballwechsels (112411111) und die Techniken beim Awakening (112411121-25).
{
  const mk = (cast, buffs) => S.scanText(F.match({ home, away, rallies: [[{ court: [0, 1, 2, 3, 4, 5, 13, 14, 15, 16, 17, 18], hits: PLAY, cast, buffs }]] })).keys;
  ok(!mk([112411131], [[112411131, "T", 0]]).includes("b1241"), "Blazing Beach: die Team-Marke allein belegt den Bond nicht");
  ok(mk([112411111], []).includes("b1241") && mk([], [112411121]).includes("b1241"), "Blazing Beach: Bond-Moral und Bond-Techniken belegen ihn");
}
ok(r.keys.includes("c5501:S3:bench") && r.keys.includes("c5501:R4:bench") && r.keys.includes("c5506:S3:bench"), "von der Bank: Karte stand nie auf dem Feld");
ok(r.keys.includes("c5401:R2") && r.keys.includes("c5401:S1") && !r.keys.includes("c5401:R2:bench") && !r.keys.includes("c5401:S1:bench"), "eingewechselte Karte zählt nicht als Bank");
ok(!r.keys.includes("c5205:S1:bench"), "Feldspieler zählt nicht als Bank");
ok(!r.keys.some((k) => k.endsWith(":out")), "ohne Auswechslung gibt es keinen Erst-Feld-dann-Bank-Beleg");
ok(r.keys.includes("c1105:S1") && !r.keys.includes("c1105:S1:bench"), "Libero (Platz 6), der noch nicht auf dem Feld stand, zählt nicht als Bank");
const skipped = S.scanText(F.match({ home, away, rallies: rallies([]) }));
ok(skipped.ok && !skipped.watched && skipped.keys.includes("c5501:S3") && !skipped.keys.some((k) => k.endsWith(":bench")) && skipped.benchSkipped > 0,
  "Match fast ohne Ballkontakte (abgebrochen/übersprungen): Skills zählen, Bank-Belege nicht");
const hitIn = S.scanText(F.match({ home, away, rallies: [[{ court: PLAY, hits: [...PLAY, 7] }], [{ court: PLAY, buffs: [55013111] }]] }));
ok(hitIn.watched && hitIn.keys.includes("c5501:S3") && !hitIn.keys.includes("c5501:S3:bench"), "wer den Ball gespielt hat, stand auf dem Feld (auch ohne Positionsdaten)");
// Bank-Belege gelten für das ganze Match und nur, wenn der Effekt zur Bank-Karte gehören kann (17.12.2026: von 108
// Bank-Schlüsseln in Emders Mitschnitten waren 27 Fehltreffer)
const later = S.scanText(F.match({ home, away, rallies: [[{ court: PLAY, hits: PLAY, buffs: [54015221, 55013111] }], [{ court: [0, 1, 2, 3, 4, 8, 13, 14, 15, 16, 17, 18] }]] }));
ok(later.keys.includes("c5401:R2") && !later.keys.includes("c5401:R2:bench") && later.keys.includes("c5501:S3:bench"), "später eingewechselte Karte: auch ihr Effekt vor der Einwechslung ist kein Bank-Beleg");
const npcOn = S.scanText(F.match({ home, away: [55501, 51301, 51201, 51704, 52707, 52711, 51109], rallies: [[{ court: PLAY, hits: PLAY, buffs: [[55013111, 13], 54015221] }]] }));
ok(npcOn.keys.includes("c5501:S3") && !npcOn.keys.includes("c5501:S3:bench") && npcOn.keys.includes("c5401:R2:bench"), "dieselbe Karte steht beim Computer-Gegner auf dem Feld (50000 + Karte): kein Bank-Beleg");
const oppOn = S.scanText(F.match({ pvp: 21, home, away: [5501, 1301, 1201, 1704, 2707, 2711, 1109], rallies: [[{ court: PLAY, hits: PLAY, buffs: [55013111] }]] }));
ok(!oppOn.keys.includes("c5501:S3:bench"), "dieselbe Karte steht beim Gegner auf dem Feld: kein Bank-Beleg");
const bothBench = S.scanText(F.match({ pvp: 21, home, away: [...away, 5501], rallies: [[{ court: PLAY, hits: PLAY, buffs: [[55013111, 14]] }]] }));
ok(bothBench.keys.includes("c5501:S3:bench"), "dieselbe Karte sitzt bei beiden auf der Bank: Bank-Beleg");
const npcBench = S.scanText(F.match({ home, away: [51601, 51301, 51201, 51704, 52707, 52711, 51109, 51608], rallies: [[{ court: PLAY, hits: PLAY, buffs: [[16083111, 20]] }]] }));
ok(npcBench.keys.includes("c1608:S3") && !npcBench.keys.includes("c1608:S3:bench"), "Computer-Fassung auf der Bank des Gegners belegt nichts für die Karte");
const npcAway = [51601, 51301, 51201, 51704, 52707, 52711, 51109];
const borrowed = S.scanText(F.match({ home, away: npcAway, rallies: [[{ court: PLAY, hits: PLAY, cast: [[55013111, 14]], buffs: [[55014116, 15], [55012111, "T", 1]] }]] }));
ok(borrowed.keys.includes("c5501:S3") && !borrowed.keys.some((k) => k.endsWith(":bench")), "Computer-Gegner benutzt die Nummern einer Karte, die bei mir auf der Bank sitzt: kein Bank-Beleg");
const debuff = S.scanText(F.match({ pvp: 21, home, away, rallies: [[{ court: PLAY, hits: PLAY, cast: [[55012111, 14]], buffs: [[55014116, 15], [55013111, "T", 0]] }]] }));
ok(debuff.keys.includes("c5501:S4:bench") && debuff.keys.includes("c5501:S3:bench") && !debuff.keys.includes("c5501:S2:bench"), "gegen echte Spieler: Buff auf dem Gegner und Team-Buff der eigenen Seite zählen, ein Skill-Einsatz des Gegners nicht");
// ---------- bleibt der Effekt nach dem Wechsel? (22.12.2026) ----------
{
  const LASTING = JSON.parse(fs.readFileSync(new URL("./lasting.json", import.meta.url), "utf8"));
  ok(JSON.stringify(S.LASTING) === JSON.stringify(LASTING), "scan.cjs trägt dieselbe Liste der dauerhaften Effekte wie tools/tests/lasting.json (node tools/tests/lasting.cjs)");
  const by = new Map(LIST.items.map((x) => [x.k, x]));
  const pos = new Map(Object.entries(JSON.parse(fs.readFileSync(new URL("../../client/tests/guide.json", import.meta.url), "utf8")).cards).map(([c, x]) => [c, x[1]]));
  const libero = (k) => pos.get((/^c(\d+):/.exec(k) || [])[1]) === "Li";
  ok(Object.keys(LASTING.buffs).some(libero) && !LIST.items.some((x) => x.t === "u" && libero(x.k)), "ein Libero lässt sich nicht auswechseln: für seine Karte gibt es keinen Test \"nach dem Auswechseln\"");
  ok(Object.keys(LASTING.buffs).every((k) => (libero(k) ? ["lib"] : ["out", "lib"]).every((s) => by.get(`${k}:${s}`)?.how)) && by.get("b1001:lib")?.t === "l" && by.get("b1001:out")?.t === "u" && !by.has("b1213:out"),
    "jeder dauerhafte Effekt hat einen Test für Auswechslung und Libero-Wechsel mit Anleitung; Effekte, die nur einen Ballwechsel halten, nicht");
  const A = [0, 1, 2, 3, 4, 5, 13, 14, 15, 16, 17, 18], B = [0, 7, 2, 3, 4, 5, 13, 14, 15, 16, 17, 18], LIB = [0, 6, 2, 3, 4, 5, 13, 14, 15, 16, 17, 18];
  const mine = [1001, 5702, 5701, 1102, 1103, 1104, 1105, 1106], opp = [1601, 1301, 1201, 1704, 2707, 2711, 1109];
  const BUFF = 57021131;                                 // Hirugami S1: Koreis Block-Ult -4
  const first = { round: 1, idx: 1, setup: A }, give = { round: 1, idx: 20, hits: [2], buffs: [[BUFF, 2, 0, 1]] };
  const second = (court, subs, more = {}) => [{ round: 2, idx: 1, setup: court, subs, ...more }, { round: 2, idx: 20, hits: [2] }];
  const state = (rally2, extra = {}) => { const r = S.scanText(F.match({ home: mine, away: opp, rallies: [[first, give], rally2], ...extra }));
    return { keys: r.keys.filter((k) => /:(out|lib)$/.test(k)), own: r.own.filter((k) => /:(out|lib)$/.test(k)) }; };
  const stays = state(second(B, [[1, 7]]));
  ok(stays.keys.join() === "c5702:S1:out" && stays.own.join() === "c5702:S1:out", "Auswechslung, der Effekt bleibt beim Mitspieler: belegt \":out\", als eigener");
  ok(state(second(B, [[1, 7]], { buffs: [[BUFF, 2, 0, 0]] })).keys.join() === "c5702:S1:out", "Auswechslung, das Spiel nimmt den Effekt weg: ebenfalls belegt");
  ok(state(second(LIB, [[1, 6]])).keys.join() === "c5702:S1:lib", "Libero-Wechsel zählt als \":lib\"");
  ok(state([{ round: 2, idx: 1, setup: B, subs: [[1, 7]] }]).keys.length === 0, "ohne Ballkontakt nach dem Wechsel sagt das Match nichts");
  ok(state(second(A, [])).keys.length === 0, "ohne Wechsel kein Beleg");
  const two = [first, { ...give, buffs: [[BUFF, 2, 0, 1], [BUFF, 3, 0, 1]] }];
  ok(!S.scanText(F.match({ home: mine, away: opp, rallies: [two, second(B, [[1, 7]], { buffs: [[BUFF, 2, 0, 0]] })] })).keys.includes("c5702:S1:out"), "beim einen Mitspieler weg, beim anderen nicht: kein Beleg, das liest ein Mensch");
  const on = S.scanText(F.match({ home: mine, away: opp, rallies: [[first, give]] }));
  ok(on.armed.includes("c5702:S1") && !on.keys.includes("c5702:S1:out"), "der Effekt liegt beim Mitspieler und die Karte steht: bereit zum Wechseln");
  const back = { round: 1, idx: 1, setup: LIB }, later = (rally, setup, subs = []) => [{ round: rally, idx: 1, setup, subs }, { round: rally, idx: 20, hits: [2] }];
  const early = S.scanText(F.match({ home: mine, away: opp, rallies: [[back, give], later(2, A), later(3, LIB, [[1, 6]])] }));
  ok(!early.keys.includes("c5702:S1:lib"), "der Libero stand schon da, als der Skill kam: ein späterer Tausch belegt nichts");
  // 31.12.2026, Komori (2513) im Mitschnitt vom 19.12.: Der Libero ging kurz vor Schluss und kam nicht mehr wieder
  const komori = [1001, 5702, 5701, 1102, 1103, 1104, 2513, 1106], rest = Array.from({ length: 30 }, (_, i) => ({ round: 3, idx: 2 + i, court: A, hits: [2] }));
  const goes = (home, on, buff) => S.scanText(F.match({ home, away: opp, rallies: [[{ round: 1, idx: 1, court: on, hits: [2] }], [{ round: 3, idx: 1, court: A, hits: [2] }, ...rest, { round: 3, idx: 40, court: A, buffs: [[buff, 2, 0, 1]] }]] })).keys;
  ok(!goes(komori, LIB, 25131221).includes("c2513:S1:out"), "der Libero geht zum Schluss vom Feld: kein Beleg für eine Auswechslung");
  ok(goes([1001, 5702, 5701, 1102, 1103, 1104, 1105, 5203], B, 52032141).includes("c5203:S2:out"), "ein Feldspieler, der genauso geht, zählt weiter");
  const friend = state(second(B, [[1, 7]]), { pvp: 21, home: opp, away: mine });
  ok(friend.own.length === 0, "im Freundesteam gibt es dafür keine Punkte (kein Wechsel steuerbar)");
}
// ---------- CC oder Freunde je Test (23.12.2026) ----------
{
  const { stats, place, annotate } = require("./where_stats.cjs");
  const items = [{ k: "c1:S1", t: "s", c: 1 }, { k: "b5", t: "b", cs: [1, 2] }];
  const got = stats([{ pvp: 21, on: [1, 2], able: ["c1:S1"], keys: ["c1:S1"], first: { "c1:S1": 3 }, entered: { 1: 2 } }, { pvp: 9, on: [1], able: [], keys: [], first: {}, entered: {} }], items);
  ok(JSON.stringify(got) === '{"c1:S1":[1,1,0,0,2,0],"b5":[1,0,0,0,0,0]}', "gezählt nur, wo die Karte den Teil offen hat bzw. alle Partner stehen, Ballwechsel ab Einwechslung");
  const w = (n, d = "") => { const r = place(n, d); return r.wh ? r.wh + " " + r.why : "both"; };
  ok(w([10, 0, 20, 5, 0, 14]) === "cc long", "gegen Freunde nie, im CC erst nach mehr als 9 Ballwechseln: muss CC");
  ok(w([10, 0, 20, 15, 0, 1]) === "bc cc", "gegen Freunde nie, im CC gleich zu sehen: nur Empfehlung CC");
  ok(w([10, 8, 20, 0, 2, 0], "When your side is behind, x") === "f lose", "nur beim Zurückliegen und im CC nie: muss gegen Freunde");
  ok(w([10, 8, 20, 0, 2, 0], "When X spikes") === "bf friend", "im CC nie, ohne festen Grund: nur Empfehlung");
  ok(w([10, 8, 6, 6, 1, 1], "When your side loses a point") === "both", "Punktverlust im Text, aber im CC genauso gesehen: beides");
  ok(w([10, 8, 20, 16, 1, 1]) === "both" && w([2, 0, 20, 16, 0, 1]) === "both" && w(undefined) === "both", "beides ähnlich oder zu wenig Zahlen: beides");
  const two = annotate([{ k: "c1:S1", t: "s" }, { k: "c1:S1:out", t: "u" }, { k: "c1:S1:bench", t: "n" }], { "c1:S1": [10, 0, 20, 5, 0, 14] }, () => "");
  ok(two[0].wh === "cc" && two[0].cc === 1 && two[1].wh === "cc" && !two[2].wh && String(two[0].wn) === "0,10,5,20", "Wechsel-Test erbt vom Grundtest, Bank-Test bleibt beides");
}
// genaue Zuordnung laut Spieltabellen (IDMAP): das Ziffernmuster stimmt nicht bei jeder Karte
const korai = S.scanText(F.match({ home: [5701, 1109, 5301], away, rallies: [[{ court: PLAY, hits: PLAY, cast: [57016111, 57015111, 11091111, 53015411], buffs: [57018121, 11091111, 52011151] }]] }));
ok(korai.keys.includes("c5701:R2") && korai.keys.includes("c5701:R4") && korai.keys.includes("c5701:S4"), "Korai SP: Resonanz 2/4 liegen auf 57016/57018, 57015 gehört zu Skill 4");
ok(korai.keys.includes("c1109:S2") && korai.keys.includes("c1109:S1"), "Skill- und Buff-Nummern getrennt: Skill 11091111 = Oikawa Skill 2, Buff 11091111 = Skill 1");
ok(korai.keys.includes("c5301:R2") && !korai.keys.includes("c5301:R4"), "Tsukishima SP: 53015411 ist Resonanz 2");
ok(!korai.keys.some((k) => k.startsWith("c5201:")), "Buff, den mehrere Teile verteilen, ist kein Beleg");
// ---------- eigenes Team (19.12.2026): der Test zählt von beiden Seiten, Punkte gibt es nur für eigene Karten ----------
const teamText = (extra = {}) => F.match({ kind: "peak", pvp: 14, home: [[5205, 2, 6], 1101], away: [[5601, 4, 1], 1101], bonds: [100105], awayBonds: [100205], ...extra,
  rallies: [[{ court: PLAY, hits: PLAY, cast: [52051101, [56011101, 13], [11011101, 14]], buffs: [[52055212, 14], [56015401, 0], 210005001, 220005001, 110010001, [110020001, 13]], ready: [52052101], expired: [52053101] }]] });
const ot = S.scanText(teamText());
ok(["c5205:S1", "c5205:R2", "c5601:S1", "c5601:R4", "c1101:S1", "b1001", "b1002", "m210005", "m220005"].every((k) => ot.keys.includes(k)), "beide Teams: alle Belege zählen für die Liste");
ok(JSON.stringify(ot.own) === JSON.stringify(["b1001", "c5205:R2", "c5205:S1", "m210005"]), "own nennt nur das eigene Team: " + ot.own);
ok(!ot.own.includes("c1101:S1"), "dieselbe Karte in beiden Teams, gewirkt hat sie beim Gegner: nicht meine");
ok(!ot.keys.includes("c5205:S2") && !ot.keys.includes("c5205:S3"), "ein Ultimate, das nur bereit ist oder verfällt, ist kein Beleg");
ok(S.scanText(teamText({ replay: true })).own.length === 0, "Wiederholung: eigenes Team nicht sicher, keine eigenen Belege");
// 22.12.2026: im Freundschaftsspiel zählen auch die Karten des Freundes für den, der spielt (Wiederholung weiter nicht)
const frT = { kind: "fr", pvp: 21 }, onCourt = (...more) => ({ ...frT, home: [[5205, 2, 6], 1101], away: [[5601, 4, 1], 1101], bonds: [100105], awayBonds: [100205],
  rallies: [[{ court: [...PLAY, ...more], hits: PLAY, cast: [52051101, [56011101, 13]], buffs: [[56015401, 13], [110020001, 13]] }]] });
const fo = S.scanText(F.match(onCourt(13)));
ok(fo.keys.includes("c5601:R4") && ["c5601:S1", "c5601:R4", "b1002"].every((k) => fo.own.includes(k)), "Freundschaftsspiel: Karte des Freundes auf dem Feld gibt Punkte");
ok(!S.scanText(F.match({ ...onCourt(13), replay: true })).own.length, "Wiederholung eines Freundschaftsspiels: keine Punkte");
const awB = [1101, 1102, 1103, 1104, 1105, 1106, 1107, 5601], fb = S.scanText(F.match({ ...frT, home: [5205], away: awB, rallies: [[{ court: PLAY, hits: PLAY, buffs: [[56015401, 13]] }]] }));
ok(fb.keys.includes("c5601:R4:bench") && !fb.own.some((k) => k.startsWith("c5601:")), "Freundeskarte auf der Bank: keine Punkte, auch nicht für den Feld-Test");
ok(r.own.includes("c5501:S3:bench"), "Bank-Beleg der eigenen Karte gehört zum eigenen Team");
const IDM = JSON.parse(fs.readFileSync(new URL("./idmap.json", import.meta.url), "utf8"));
const inScan = JSON.parse(/\/\* IDMAP-ANFANG \*\/\s*const IDMAP = (.*);\s*\/\* IDMAP-ENDE \*\//.exec(fs.readFileSync(new URL("../../client/tests/scan.cjs", import.meta.url), "utf8"))[1]);
ok(JSON.stringify(inScan) === JSON.stringify(IDM) && Object.keys(IDM.s).length > 30, "Zuordnung im Prüfer = tools/tests/idmap.json");
// 24.12.2026: bei einigen Bonds steht die Bond-Nummer nicht in den Stellen 2 bis 5
const bk = S.scanText(F.match({ home: [5801, 5802, 5005, 5004], away, rallies: [[{ court: PLAY, hits: PLAY, cast: [111215111, 111216121], buffs: [111225111, 124511131] }]] })).keys;
ok(["b1215", "b1216", "b1225", "b1259"].every((k) => bk.includes(k)) && !["b1121", "b1122", "b2451"].some((k) => bk.includes(k)), "Bond-Nummern laut Tabelle statt Stellen 2 bis 5: " + bk);
ok(S.keyOf(111851121, true).k === "b1185" && S.keyOf(112411131, true) === null, "Bonds mit passendem Muster bleiben, die Team-Marke zählt weiter nicht");
ok(!LIST.items.some((x) => ["b1177", "b1264", "b1265"].includes(x.k)), "Bonds ohne Skill und Buff stehen nicht in der Testliste (nicht nachweisbar)");
// 24.12.2026: Bokutos Resonanz stapelt je Angriff, gesehen waren höchstens 6: erst ab 7 Angriffen in einem Match zählt ":long"
const spikes = (n, reso = 10) => S.scanText(F.match({ home: [[5505, reso], 5802, 5005, 5004], away, rallies: [[{ court: PLAY, hits: PLAY, buffs: [55055411], spikes: Array(n).fill(0) }]] }));
ok(spikes(7).keys.includes("c5505:R4:long") && spikes(7).own.includes("c5505:R4:long") && !spikes(6).keys.includes("c5505:R4:long") && !spikes(7, 0).keys.includes("c5505:R4:long"), "Angriffe zählen: " + spikes(7).keys);
// Memory Bokuto BB auf Bokuto Schulfest: erst ein Angriff im Awakening sagt, ob die +20 % auch dann kommen
const combo = (mem, awake) => S.scanText(F.match({ home: [[5505, 0, mem], 5802, 5005, 5004], away, rallies: [[
  { court: PLAY, hits: PLAY, buffs: awake ? [[321, "T", 0, 1]] : [] }, { court: PLAY, hits: PLAY, buffs: [[215201131, 0, 0, 1]] }]] }));
ok(combo(215201, true).keys.includes("c5505:M215201") && combo(215201, true).own.includes("c5505:M215201") && !combo(215201, false).keys.includes("c5505:M215201") && !combo(215504, true).keys.includes("c5505:M215201"), "Memory im Awakening: " + combo(215201, true).keys);
{ // 01.01.2027: angehaltener Timer (nur Club Contest): mehr als 20 Ballwechsel, Stand 20 oder über 345 s Spielzeit zählt nicht
  const play = (n, f = () => ({})) => Array.from({ length: n }, (_, i) => [{ round: i + 1, idx: 1, court: PLAY }, { round: i + 1, idx: 101, court: PLAY, hits: PLAY, ...f(i) }]);
  const run = (rallies, extra = {}) => S.scanText(F.match({ home, away, rallies, ...extra }));
  ok(run(play(20)).ok && run(play(12, () => ({ score: [19, 13] }))).ok, "Timer: 20 Ballwechsel und Stand 19 sind normal");
  ok(run(play(21)).error === "timer_stopped" && run(play(12, (i) => ({ score: [i === 11 ? 20 : 5, 3] }))).error === "timer_stopped", "Timer: 21 Ballwechsel oder Stand 20 zählen nicht");
  const long = (n, len) => play(n).map((r) => [r[0], { ...r[1], idx: 1 + len }]);
  ok(run(long(15, 240)).ok && run(long(15, 260)).error === "timer_stopped", "Timer: 336 s Spielzeit sind noch normal, 364 s nicht");
  ok(run(play(25), { pvp: 2 }).ok && run(play(25), { pvp: 21 }).ok, "Timer: andere Modi werden nicht abgelehnt");
}
ok(S.scanText("kaputt").ok === false && S.scanGzip(Buffer.from("x")).ok === false, "kaputte Datei wird sauber abgelehnt");
ok(S.scanGzip(F.gz(text)).keys.length === r.keys.length, "gzip-Weg");

// ---------- Dienst ----------
const { db, raw, fail } = fakeD1({ slow: false });
raw.exec(`CREATE TABLE users (id TEXT PRIMARY KEY, name TEXT); CREATE TABLE sessions (th TEXT PRIMARY KEY, uid TEXT, expires INTEGER);
  CREATE TABLE client_tokens (id INTEGER PRIMARY KEY, th TEXT, uid TEXT, seen INTEGER);
  CREATE TABLE client_simdata (id INTEGER PRIMARY KEY AUTOINCREMENT, t INTEGER NOT NULL, kind TEXT NOT NULL, mh TEXT NOT NULL UNIQUE, ver TEXT, size INTEGER, lines INTEGER, parts INTEGER, srv TEXT DEFAULT '', ls TEXT DEFAULT '');
  CREATE TABLE client_simdata_parts (id INTEGER NOT NULL, n INTEGER NOT NULL, data BLOB, PRIMARY KEY (id, n))`);
const sha = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((x) => x.toString(16).padStart(2, "0")).join("");
const A = "d111111111111111111", Bu = "d222222222222222222", C = "d333333333333333333";
const TOK = { [A]: "a".repeat(30), [Bu]: "b".repeat(30), [C]: "c".repeat(30) };
for (const [uid, t] of Object.entries(TOK)) { raw.prepare(`INSERT INTO users VALUES (?, 'x')`).run(uid); raw.prepare(`INSERT INTO client_tokens (th, uid, seen) VALUES (?, ?, ${Date.now()})`).run(await sha(t), uid); }
const env = { TESTS_VERIFY: "0", ACCOUNTS_DB: db, HFH_BOT_KEY: "k".repeat(32), ASSETS: { fetch: async () => new Response(JSON.stringify(LIST)) } };
const U = "https://x/api/client/tests", UB = "https://x/api/bot/tests", BOT = { authorization: "Bearer " + "k".repeat(32) };
const call = async (fn, url, { headers = {}, body } = {}) => { const x = await fn({ env, request: new Request(url, { method: body ? "POST" : "GET", headers: { "content-type": "application/json", ...headers }, body: body ? JSON.stringify(body) : undefined }) }); return { s: x.status, j: x.headers.get("content-type").startsWith("application/json") ? await x.json() : null, raw: x }; };
const asUser = (uid) => ({ authorization: "Bearer " + TOK[uid] });
let seq = 0;
const upload = (srv, txt = text, age = 200e3) => { const mh = (++seq).toString(16).padStart(64, "0"), g = F.gz(txt);
  const id = Number(raw.prepare(`INSERT INTO client_simdata (t, kind, mh, ver, size, lines, parts, srv) VALUES (?, 'cc', ?, '9', ?, 4, 1, ?)`).run(Date.now() - age, mh, g.length, srv).lastInsertRowid);
  raw.prepare(`INSERT INTO client_simdata_parts VALUES (?, 0, ?)`).run(id, g); return { id, mh }; };
// der Bot: Warteschlange holen, Datei prüfen, Ergebnis melden
const botRun = async () => { const out = []; const q = (await call(bot, UB + "?op=queue", { headers: BOT })).j.items;
  for (const it of q) { const f = await bot({ env, request: new Request(UB + "?op=file&id=" + it.id, { headers: BOT }) });
    const scan = S.scanGzip(Buffer.from(await f.arrayBuffer())); out.push((await call(bot, UB, { headers: BOT, body: { op: "result", id: it.id, scan: { ok: scan.ok, keys: scan.keys, own: scan.own, error: scan.error } } })).j); }
  return out; };

ok((await call(bot, UB + "?op=queue")).s === 401, "Bot-Dienst nur für den Bot");
ok((await call(client, U, { body: { op: "claim", mh: "0".repeat(64), kind: "cc" } })).s === 401, "Melden nur mit Client-Token");
ok((await call(client, U, { headers: asUser(A), body: { op: "claim", mh: "f".repeat(64), kind: "cc", srv: "gl" } })).s === 404, "Behauptung ohne angekommenen Mitschnitt: nichts (no_upload)");

// A spielt auf Global, meldet sein Match, der Bot prüft
const u1 = upload("gl");
ok((await call(client, U, { headers: asUser(A), body: { op: "claim", mh: u1.mh, kind: "cc", srv: "gl" } })).j.state === 0, "Meldung angenommen, wartet auf die Prüfung");
ok((await call(client, U, { headers: asUser(Bu), body: { op: "claim", mh: u1.mh, kind: "cc", srv: "gl" } })).s === 409, "fremdes Match kann man nicht für sich melden");
let res = await botRun();
const by = new Map(LIST.items.map((x) => [x.k, x]));
const openGl = (k) => ((by.get(k).base || {}).gl || 0) < LIST.need;
const expect = r.own.filter((k) => by.has(k) && by.get(k).g !== null && by.get(k).g <= new Date().toISOString().slice(0, 10) && openGl(k));
ok(res.length === 1 && res[0].discord === "111111111111111111" && res[0].srv === "gl", "Bot prüft den Upload und erfährt, wem er gehört");
ok(res[0].credited.length === expect.length && expect.length > 0, `Gutschrift für genau die offenen Einträge (${expect.length})`);
ok(!res[0].credited.some((c) => c.k.startsWith("c" + low)), "SR-Karte gibt keine Punkte");
// ein Bank-Test, der auf Global noch ganz offen ist (hängt nicht am Grundstock: wird aus der Liste gesucht)
const BK = expect.find((k) => k.endsWith(":bench") && !(by.get(k).base || {}).gl);
ok(!!BK, "das Test-Match enthält einen offenen Bank-Test");
const c1 = res[0].credited.find((c) => c.k === BK);
ok(c1 && c1.first && c1.pts === by.get(BK).pts && c1.name.startsWith(by.get(BK).nm), "erster Beleg = volle Punkte, mit Namen");
ok(!res[0].credited.some((c) => c.k.startsWith("c5506")), "Karte, die es auf dem Server noch nicht gibt, zählt dort nicht");
ok((await botRun()).length === 0, "jeder Upload wird nur einmal geprüft");
let me = (await call(client, U + "?me=1", { headers: asUser(A) })).j;
ok(me.points === res[0].credited.reduce((a, c) => a + c.pts, 0) && me.rank === 1 && me.matches[0].why === "ok", "eigener Stand: Punkte, Rang 1, Grund ok");

// B spielt dasselbe: bekommt die halben Punkte (Bestätigung), A für ein zweites Match nichts mehr (je Eintrag einmal)
const u2 = upload("gl"); await call(client, U, { headers: asUser(Bu), body: { op: "claim", mh: u2.mh, kind: "cc", srv: "gl" } });
const u3 = upload("gl"); await call(client, U, { headers: asUser(A), body: { op: "claim", mh: u3.mh, kind: "cc", srv: "gl" } });
res = await botRun();
const c2 = res[0].credited.find((c) => c.k === BK);
ok(c2 && !c2.first && c2.pts === Math.ceil(by.get(BK).pts / 2), "zweiter Beleg = halbe Punkte");
ok(res[1].credited.length === 0 && res[1].why === "already_yours", "derselbe Spieler bekommt einen Eintrag nur einmal");
// jetzt 3 Matches: bestätigt. C kommt zu spät.
const u4 = upload("gl"); await call(client, U, { headers: asUser(C), body: { op: "claim", mh: u4.mh, kind: "cc", srv: "gl" } });
res = await botRun();
ok(!res[0].credited.some((c) => c.k === BK), "nach 3 Matches ist der Eintrag bestätigt und gibt nichts mehr");
const n = (await call(client, U + "?server=gl")).j.n;
ok(n[BK] === 4 && !("c" + low + ":S1" in n), "öffentliche Zählung je Server, ohne SR");
ok(Object.keys((await call(client, U + "?server=jp")).j.n).length === 0, "anderer Server bleibt unberührt");

// anonymer Upload (niemand meldet ihn): zählt für die Liste, gibt niemandem Punkte
upload("jp"); res = await botRun();
ok(res[0].discord === null && res[0].credited.length === 0 && res[0].valid > 0, "anonymer Upload zählt für die Liste, ohne Punkte");
// späte Meldung: erst geprüft, dann gemeldet
const u6 = upload("jp"); await botRun();
const late = (await call(client, U, { headers: asUser(C), body: { op: "claim", mh: u6.mh, kind: "cc", srv: "jp" } })).j;
ok(late.state === 1 && late.pts > 0, "späte Meldung wird nachgetragen");
// Server unbekannt
const u7 = upload(""); await call(client, U, { headers: asUser(C), body: { op: "claim", mh: u7.mh, kind: "cc", srv: "" } });
res = await botRun();
ok(res[0].why === "no_server" && res[0].credited.length === 0, "unbekannter Server: keine Punkte, Grund no_server");
// der Server wird später benannt (Emder ordnet die Nummer zu): das Match zählt nachträglich, genau einmal
ok((await botRun()).length === 0, "Match ohne Server liegt nicht dauernd in der Warteschlange");
raw.prepare(`UPDATE client_simdata SET srv = 'na' WHERE id = ?`).run(u7.id); forget();   // nach später benannten Servern sieht der Dienst nur alle 10 Minuten
res = await botRun();
ok(res.length === 1 && res[0].srv === "na" && res[0].credited.length > 0 && res[0].discord === "333333333333333333", "Server nachträglich benannt: Match zählt und gibt Punkte");
ok((await botRun()).length === 0 && (await call(client, U + "?server=na")).j.n[BK] === 1, "nachträglich gezählt, genau einmal");
// kaputte Datei
const u8 = upload("gl", "kaputt"); await call(client, U, { headers: asUser(C), body: { op: "claim", mh: u8.mh, kind: "cc", srv: "gl" } });
res = await botRun();
ok(res[0].why === "unreadable", "unlesbarer Upload: Grund unreadable");
{ // angehaltener Timer: eigener Grund, keine Belege, keine Punkte
  const u = upload("gl", F.match({ home: [5801, 5802, 5005, 5004], away, rallies: Array.from({ length: 22 }, (_, i) => [{ round: i + 1, idx: 1, court: PLAY, hits: PLAY, cast: [111215111] }]) }));
  await call(client, U, { headers: asUser(C), body: { op: "claim", mh: u.mh, kind: "cc", srv: "gl" } });
  res = await botRun();
  ok(res[0].why === "timer_stopped" && res[0].credited.length === 0 && !res[0].held, "angehaltener Timer: keine Punkte, Grund timer_stopped");
}

// 19.12.2026: Test-Matches aus "My list" (Practice Match = pm, Friend Challenge = fr) geben genauso Punkte
const upKind = (kind, srv) => { const u = upload(srv); raw.prepare(`UPDATE client_simdata SET kind = ? WHERE id = ?`).run(kind, u.id); return u; };
const u9 = upKind("fr", "jp");
ok((await call(client, U, { headers: asUser(Bu), body: { op: "claim", mh: u9.mh, kind: "fr", srv: "jp" } })).j.state === 0, "Freundschaftsspiel melden");
res = await botRun();
ok(res[0].credited.length > 0 && res[0].discord === "222222222222222222", "Freundschaftsspiel gibt Punkte");
// Punkte nur für das eigene Team, auch bei später Meldung; alte Ergebnisse ohne "own" wie bisher
const t1 = upload("kr", teamText()); await call(client, U, { headers: asUser(A), body: { op: "claim", mh: t1.mh, kind: "cc", srv: "kr" } });
res = await botRun();
const krN = (await call(client, U + "?server=kr")).j.n;
ok(res[0].credited.length > 0 && res[0].credited.every((c) => ot.own.includes(c.k)) && krN["c5601:R4"] === 1, "Karte des Gegners: Test zählt, aber ohne Punkte");
const t2 = upload("kr", teamText()); await botRun();
const lateOwn = (await call(client, U, { headers: asUser(C), body: { op: "claim", mh: t2.mh, kind: "cc", srv: "kr" } })).j;
const lateKeys = raw.prepare(`SELECT k FROM st_ledger WHERE uid = ? AND mh = ?`).all(C, t2.mh).map((x) => x.k);
ok(lateOwn.pts > 0 && lateKeys.every((k) => ot.own.includes(k)), "späte Meldung: auch nur das eigene Team");
const onlyOpp = F.match({ kind: "peak", pvp: 14, home: [5205], away: [5601], rallies: [[{ court: PLAY, hits: PLAY, cast: [[56011101, 13]] }]] });
const t3 = upload("tw", onlyOpp); await call(client, U, { headers: asUser(A), body: { op: "claim", mh: t3.mh, kind: "cc", srv: "tw" } });
res = await botRun();
ok(res[0].credited.length === 0 && res[0].why === "not_yours", "nur der Gegner hat etwas gezeigt: Grund not_yours");
const t4 = upload("tw", onlyOpp); raw.prepare(`INSERT INTO st_scans (sid, t, srv, kind, keys, err) VALUES (?, 1, 'tw', 'cc', '["c5601:S1"]', '')`).run(t4.id);
ok((await call(client, U, { headers: asUser(C), body: { op: "claim", mh: t4.mh, kind: "cc", srv: "tw" } })).j.pts > 0, "vor dem 19.12.2026 geprüft (ohne own): alte Regel");
const pvpRun = async (pvp) => { const q = (await call(bot, UB + "?op=queue", { headers: BOT })).j.items; const out = [];
  for (const it of q) { const f = await bot({ env, request: new Request(UB + "?op=file&id=" + it.id, { headers: BOT }) });
    const scan = S.scanGzip(Buffer.from(await f.arrayBuffer()));
    out.push((await call(bot, UB, { headers: BOT, body: { op: "result", id: it.id, scan: { ok: scan.ok, keys: scan.keys, pvp } } })).j); }
  return out; };
const u10 = upKind("pm", "jp"); await call(client, U, { headers: asUser(Bu), body: { op: "claim", mh: u10.mh, kind: "pm", srv: "jp" } });
res = await pvpRun(9);
ok(res[0].credited.length === 0 && res[0].why === "unreadable", "Practice Match, dessen Mitschnitt ein anderes Match zeigt (pvp 9): keine Punkte");
const u11 = upKind("pm", "sea"); await call(client, U, { headers: asUser(A), body: { op: "claim", mh: u11.mh, kind: "pm", srv: "sea" } });
res = await pvpRun(3);
ok(res[0].credited.length > 0, "Practice Match mit pvp 3 gibt Punkte");

// Status des Clients und Auskunft für den Bot
await call(client, U, { headers: asUser(Bu), body: { op: "status", capture: false, simdata: true, rewards: true, srv: "gl", ver: "1.2.5" } });
let d = (await call(bot, UB + "?op=user&discord=222222222222222222", { headers: BOT })).j;
ok(d.hub && d.client && d.status.capture === 0 && d.status.simdata === 1 && d.status.ver === "1.2.5" && d.points > 0, "Auskunft: Mitschnitt aus, Senden an, Punkte");
d = (await call(bot, UB + "?op=user&discord=999999999999999999", { headers: BOT })).j;
ok(!d.hub && !d.client && d.status === null && d.points === 0 && d.rank === null, "Auskunft: unbekannte Person");
// Rangliste, Vergabe von Hand
const board = (await call(bot, UB + "?op=board", { headers: BOT })).j.rows;
ok(board.length === 3 && board[0].pts >= board[1].pts && board[1].pts >= board[2].pts && board.some((r) => r.discord === "111111111111111111" && r.firsts > 0), "Rangliste, höchste Punkte zuerst");
const g = (await call(bot, UB, { headers: BOT, body: { op: "grant", discord: "333333333333333333", pts: 500, note: "video proof, Emder said so" } })).j;
ok(g.ok && g.total >= 500 && (await call(bot, UB + "?op=board", { headers: BOT })).j.rows[0].discord === "333333333333333333", "Vergabe von Hand");
ok((await call(bot, UB, { headers: BOT, body: { op: "grant", discord: "333333333333333333", pts: 0 } })).s === 400, "Vergabe ohne Punkte abgelehnt");
me = (await call(client, U + "?me=1", { headers: asUser(C) })).j;
ok(me.ledger[0].src === "grant" && me.ledger[0].note.includes("Emder"), "Vergabe steht im eigenen Stand");
const sum = (await call(client, U + "?summary=1")).j;
{ // offene Seiten fragen jede Minute nach: unverändert = 304
  const req = (h = {}) => client({ request: new Request(U + "?server=gl", { headers: h }), env });
  const r1 = await req(), tag = r1.headers.get("etag"), r2 = await req({ "if-none-match": tag });
  ok(r1.status === 200 && !!tag && r2.status === 304 && (await r2.text()) === "", "gleicher Stand: ETag und 304");
}
const gl = sum.servers.find((s) => s.id === "gl"), cn = sum.servers.find((s) => s.id === "cn");
ok(gl.total > 400 && gl.done > 100 && cn.done === 0 && cn.total === LIST.items.length && sum.testers === 3, `Übersicht: Global ${gl.done}/${gl.total}, China ${cn.done}/${cn.total}`);
// ---------- 20.12.2026: erst prüfen, dann zählen ----------
delete env.TESTS_VERIFY;
raw.exec("DELETE FROM st_claims; DELETE FROM st_ledger; DELETE FROM st_items; DELETE FROM st_scans; DELETE FROM client_simdata");
const claimIt = async (uid, u, srv = "gl") => (await call(client, U, { headers: asUser(uid), body: { op: "claim", mh: u.mh, kind: "cc", srv } })).j;
const decideIt = async (id, rows) => (await call(bot, UB, { headers: BOT, body: { op: "decide", id, by: "check", rows } })).j;
const list1 = async (srv = "gl") => (await call(client, U + "?server=" + srv)).j, mine = async (uid) => (await call(client, U + "?me=1", { headers: asUser(uid) })).j;
const v1 = upload("gl"); await claimIt(A, v1);
res = await botRun();
let cn1 = await list1();
ok(res[0].credited.length === 0 && res[0].held === expect.length + r.keys.filter((k) => by.has(k) && by.get(k).g !== null && by.get(k).g <= new Date().toISOString().slice(0, 10) && openGl(k) && !r.own.includes(k)).length
  && !Object.keys(cn1.n).length && cn1.p[BK] === 1, `neue Belege warten: keine Punkte, nichts gezählt (${res[0].held})`);
me = await mine(A);
ok(me.points === 0 && me.matches[0].state === 0 && me.claims.open === 1, "das Match steht auf wartet");
ok(me.matches[0].tests.length === res[0].held && me.matches[0].tests.every((x) => x.code === "waiting" && x.name), "je Test: wartet");
ok((await botRun()).length === 0, "wartende Matches werden nicht noch einmal gelesen");
const pend = (await call(bot, UB + "?op=pending", { headers: BOT })).j.items;
ok(pend.length === 1 && pend[0].id === v1.id && pend[0].keys.includes(BK), "Liste der wartenden Belege");
const other = pend[0].keys.find((k) => k !== BK && r.own.includes(k));
let de = await decideIt(v1.id, [{ k: BK, st: "y" }, { k: other, st: "n", why: "no effect seen" }]);
cn1 = await list1();
ok(de.credited.length === 1 && de.credited[0].k === BK && de.credited[0].first && de.discord === "111111111111111111" && cn1.n[BK] === 1 && !cn1.p[BK] && !(other in cn1.n), "passt: zählt und gibt Punkte; passt nicht: beides nicht");
ok((await decideIt(v1.id, [{ k: BK, st: "y" }, { k: other, st: "y" }])).yes === 0 && (await list1()).n[BK] === 1, "jeder Beleg wird nur einmal entschieden");
{
  const audit = (ids, headers = BOT) => call(bot, UB, { headers, body: { op: "creditAudit", ids, by: "check" } });
  ok((await audit([v1.id], {})).s === 401 && (await audit([-1])).s === 400, "Punkteprüfung nur für Bot und gültige Matches");
  const report = (await audit([v1.id, v1.id])).j;
  ok(report.matches === 1 && report.accepted === 1 && report.paid === 1 && report.points === de.credited[0].pts
    && !JSON.stringify(report).includes("111111111111111111"), "Punkteprüfung zählt nur angenommene Belege einmal und ohne Kontoangaben");
}
{
  const audit = async () => (await call(bot, UB, { headers: BOT, body: { op: "creditAudit", ids: [v1.id], by: "v:0123456789abcdef" } })).j;
  raw.exec("SAVEPOINT audit_fixture");
  raw.prepare("UPDATE st_proofs SET by = ? WHERE sid = ? AND k = ?").run("v:0123456789abcdef", v1.id, BK);
  raw.prepare("UPDATE st_ledger SET mh = 'other' WHERE k = ?").run(BK);
  ok((await audit()).otherMatchPaid === 1, "Gutschrift in einem anderen Match erkannt");
  raw.prepare("UPDATE st_proofs SET own = 0 WHERE sid = ? AND k = ?").run(v1.id, BK);
  ok((await audit()).otherTeam === 1, "Gegnernachweis erkannt");
  raw.prepare("UPDATE st_claims SET mh = 'unlinked' WHERE mh = ?").run(v1.mh);
  ok((await audit()).noClaim === 1, "Beleg ohne Teilnahme erkannt");
  raw.exec("ROLLBACK TO audit_fixture; RELEASE audit_fixture");
}
{ // 31.12.2026: Ein Beleg wartet noch, sein Test steht aber nicht mehr in der Liste (Liberos haben kein ":out" mehr)
  const old = ["c2513:S1:out"], state = (k) => raw.prepare("SELECT st FROM st_proofs WHERE sid = ? AND k = ?").get(v1.id, k).st;
  for (const k of old) raw.prepare("INSERT INTO st_proofs (sid, k, srv, st, t, own) VALUES (?, ?, 'gl', 'p', 1, 1)").run(v1.id, k);
  ok(!by.has(old[0]) && (await call(bot, UB, { headers: BOT, body: { op: "decide", id: v1.id, by: "check", rows: [{ k: old[0], st: "y" }] } })).s === 400 && state(old[0]) === "p", "Test nicht mehr in der Liste: annehmen geht nicht");
  ok((await decideIt(v1.id, [{ k: old[0], st: "n" }])).no === 1 && state(old[0]) === "n", "Test nicht mehr in der Liste: der Bot kann den wartenden Beleg ablehnen");
  for (const k of old) raw.prepare("DELETE FROM st_proofs WHERE sid = ? AND k = ?").run(v1.id, k);
}
{ // Neubewertung (22.12.2026): alle Matches; ein früher abgelehnter Beleg zählt mit by "recheck"
  const every = (await call(bot, UB + "?op=pending&every=1&since=0", { headers: BOT })).j.items;
  ok(every.length === 1 && every[0].id === v1.id && every[0].keys.includes(BK) && every[0].keys.includes(other) && !(await call(bot, UB + "?op=pending&every=1&since=" + v1.id, { headers: BOT })).j.items.length, "Neubewertung: jedes Match, seitenweise");
}
me = await mine(A);
ok(me.matches[0].state === 1 && me.matches[0].pts === by.get(BK).pts && me.points === by.get(BK).pts, "die Punkte stehen beim Match");
ok(me.matches[0].tests.find((x) => x.k === BK).code === "counted" && me.matches[0].tests.find((x) => x.k === other).code === "no_fit", "je Test: gezählt / passt nicht");
de = await decideIt(v1.id, pend[0].keys.map((k) => ({ k, st: "n" })));
for (const [st, why, own, code] of [["p", "", 1, "waiting"], ["p", "3 markers of the skill came as expected, its effect itself did not show", 1, "only_marker"],
  ["p", "2 effects came, but: another target than the tables say", 1, "cannot_check"], ["p", "court-then-bench tests are not checked by content yet", 1, "cannot_check"],
  ["n", "only the number is in the match, nothing took effect", 1, "not_triggered"], ["n", "value [0.1] instead of 0.2 (buff 1)", 1, "other_value"],
  ["y", "", 0, "other_team"], ["y", "", null, "counted"]]) ok(verdictCode({ st, why, own }) === code, "Grund " + code);
ok(de.left === 0 && (await mine(A)).points === by.get(BK).pts, "der Rest abgelehnt: die Punkte bleiben");
{ // abgelehnt vom Prüfer: "recheck" + "passt" zählt, ein gewöhnlicher Aufruf nicht
  const k2 = pend[0].keys.find((k) => k !== BK && k !== other) || other, before = (await mine(A)).points;
  ok((await decideIt(v1.id, [{ k: k2, st: "y" }])).yes === 0, "abgelehnt bleibt abgelehnt ohne Neubewertung");
  const again = (await call(bot, UB, { headers: BOT, body: { op: "decide", id: v1.id, by: "recheck", rows: [{ k: k2, st: "y", why: "fits now" }, { k: BK, st: "y" }] } })).j;
  ok(again.yes === 1 && (await mine(A)).points >= before, "recheck: nur der abgelehnte Beleg zählt neu, der gezählte nicht doppelt");
}
// späte Meldung nach der Entscheidung, und eine vor der Entscheidung
const v2 = upload("gl"); await botRun(); await decideIt(v2.id, [{ k: BK, st: "y" }]);
let l2 = await claimIt(C, v2);
ok(l2.state === 1 && l2.pts === Math.ceil(by.get(BK).pts / 2) && (await list1()).n[BK] === 2, "spät gemeldet: Punkte für das Freigegebene, nicht doppelt gezählt");
{ // die Datenbank fällt genau beim Gutschreiben aus: der Client meldet noch einmal und bekommt die Punkte, aber nur einmal
  const D9 = "d999999999999999999"; TOK[D9] = "d".repeat(30);
  raw.prepare(`INSERT INTO users VALUES (?, 'x')`).run(D9); raw.prepare(`INSERT INTO client_tokens (th, uid, seen) VALUES (?, ?, ${Date.now()})`).run(await sha(TOK[D9]), D9);
  const n1 = (await list1()).n, k = pend[0].keys.find((x) => !(x in n1) && r.own.includes(x) && !(by.get(x).base || {}).gl), w = upload("gl");
  await botRun(); await decideIt(w.id, [{ k, st: "y" }]);
  fail.on = /INSERT OR IGNORE INTO st_ledger/; const broken = await claimIt(D9, w); fail.on = null;
  const none = (await mine(D9)).points, second = await claimIt(D9, w), third = await claimIt(D9, w);
  ok(broken.error === "busy" && none === 0 && second.state === 1 && second.pts > 0 && third.dup && third.pts === second.pts && (await mine(D9)).points === second.pts && (await list1()).n[k] === 1, `Gutschrift nach einem Ausfall nachgeholt, genau einmal (${second.pts} Punkte)`);
}
{ // dasselbe an den anderen Stellen: ein Abbruch lässt nichts Halbes zurück, der nächste Versuch macht es ganz
  const w = upload("sea"), k = BK, stop = async (re, f) => { fail.on = re; const x = await f(); fail.on = null; return x; };
  const a1 = await stop(/INSERT OR IGNORE INTO st_proofs/, botRun), a2 = await botRun();
  ok(a1[0].error && a2.length === 1 && a2[0].held > 0, "Belege nicht gespeichert: der Bot prüft das Match noch einmal");
  const b1 = await stop(/INSERT INTO st_items/, () => decideIt(w.id, [{ k, st: "y" }])), mid = (await list1("sea")).n[k], b2 = await decideIt(w.id, [{ k, st: "y" }]), b3 = await decideIt(w.id, [{ k, st: "y" }]);
  ok(b1.error && !mid && b2.yes === 1 && b3.yes === 0 && (await list1("sea")).n[k] === 1, "nicht gezählt heißt auch nicht entschieden: der zweite Versuch zählt, genau einmal");
  const y1 = await claimIt(C, w, "sea"); ok(y1.state === 1 && y1.pts === by.get(k).pts, "wer als Erster belegt, bekommt die vollen Punkte, auch wenn er erst danach meldet");
}
const v3 = upload("gl"); await botRun(); l2 = await claimIt(Bu, v3);
ok(l2.state === 0 && !l2.pts, "gemeldet, bevor entschieden ist: wartet");
l2 = await claimIt(Bu, v3); ok(l2.ok && l2.state === 0 && !l2.pts, "noch einmal gemeldet: wartet weiter");
de = await decideIt(v3.id, (await call(bot, UB + "?op=pending", { headers: BOT })).j.items.find((x) => x.id === v3.id).keys.map((k) => ({ k, st: "n" })));
ok(de.left === 0 && (await mine(Bu)).matches[0].state === 1 && (await mine(Bu)).points === 0, "alles abgelehnt: kein Warten mehr, keine Punkte");
// Karte des Gegners: freigegeben zählt sie, Punkte gibt sie nicht
const v4 = upload("kr", teamText()); await claimIt(A, v4, "kr"); await botRun();
de = await decideIt(v4.id, [{ k: "c5601:R4", st: "y" }]);
ok(de.credited.length === 0 && de.why === "not_yours" && (await list1("kr")).n["c5601:R4"] === 1, "freigegebene Gegner-Karte: zählt ohne Punkte");
// vorher schon gezählt, jetzt erst gemeldet: wartet auch, und zählt beim Freigeben nicht ein zweites Mal
{ // ohne Prüfung vor dem Zählen, Server beim Prüfen unbekannt: die erste Meldung bricht beim Merken ab, die zweite zählt trotzdem nur einmal
  env.TESTS_VERIFY = "0"; const w = upload(""), n1 = (await list1("tw")).n; await botRun();
  fail.on = /UPDATE st_scans SET srv/; const x = await claimIt(C, w, "tw"); fail.on = null; const y = await claimIt(C, w, "tw"), n2 = (await list1("tw")).n; delete env.TESTS_VERIFY;
  ok(x.error === "busy" && y.state === 1 && Object.keys(n2).length > 0 && Object.keys(n2).every((k) => n2[k] === (n1[k] || 0) + 1), "Match ohne bekannten Server: zählt nach einem Ausfall genau einmal");
}
env.TESTS_VERIFY = "0"; const v5 = upload("jp"); await botRun(); delete env.TESTS_VERIFY;
const jp0 = (await list1("jp")).n, K5 = Object.keys(jp0).find((k) => r.own.includes(k) && !((by.get(k).base || {}).jp));
l2 = await claimIt(C, v5, "jp"); de = await decideIt(v5.id, [{ k: K5, st: "y" }]);
ok(l2.state === 0 && de.credited.length === 1 && de.credited[0].first && (await list1("jp")).n[K5] === jp0[K5], "alter Upload, neue Meldung: erst prüfen, nicht doppelt zählen");
const v6 = upload(""); await claimIt(C, v6, ""); res = await botRun();
raw.prepare(`UPDATE client_simdata SET srv = 'na' WHERE id = ?`).run(v6.id); forget(); res = await botRun();
ok(res.length === 1 && res[0].held > 0 && !res[0].credited.length, "Server nachträglich benannt: wartet ebenfalls");
// ---------- 20.12.2026: unklare Belege nur für Emder, Gesamtstand des Prüfers ----------
const UR = U.replace("/tests", "/review"), v7 = upload("gl"); await claimIt(A, v7); await botRun();
const p7 = (await call(bot, UB + "?op=pending", { headers: BOT })).j.items.find((x) => x.id === v7.id), [q1, q2] = p7.keys;
de = await decideIt(v7.id, [{ k: q1, st: "u", why: "another moment", lines: ["touch 7: Power +4%"] }, ...p7.keys.slice(1).map((k) => ({ k, st: "u", why: "x" }))]);
ok(de.unclear === p7.keys.length && de.yes === 0 && !(await call(bot, UB + "?op=pending", { headers: BOT })).j.items.some((x) => x.id === v7.id)
  && (await call(bot, UB + "?op=pending&all=1", { headers: BOT })).j.items.some((x) => x.id === v7.id), "unklar: wartet weiter, der Prüfer bekommt es nicht noch einmal");
ok((await call(review, UR)).s === 403 && (await call(review, UR, { headers: asUser(A) })).s === 403 && (await call(review, UR, { headers: asUser(A), body: { st: "y", rows: [{ id: v7.id, k: q1 }] } })).s === 403, "die Seite ist nur für Emder");
env.CLIENT_ADMINS = C;
let rv = (await call(review, UR, { headers: asUser(C) })).j; const it7 = rv.items.find((x) => x.id === v7.id && x.k === q1);
ok(it7 && it7.why === "another moment" && it7.lines[0].startsWith("touch 7") && !JSON.stringify(rv).includes("1111111"), "Emder sieht Grund und Auszug, kein Konto");
ok((await call(review, UR, { headers: asUser(C), body: { st: "y", rows: Array(41).fill({ id: v7.id, k: q1 }) } })).s === 400, "höchstens 40 auf einmal");
ok((await call(review, UR, { headers: { ...asUser(C), origin: "https://example.com" }, body: { st: "y", rows: [{ id: v7.id, k: q1 }] } })).s === 403, "fremde Seite darf nicht freigeben");
const deferred = (version, since=0) => call(bot, UB + "?op=deferred&version=" + version + "&since=" + since, {headers:BOT});
const revA = "1234567890abcdef", revB = "fedcba0987654321";
ok((await call(bot, UB + "?op=deferred&version="+revA)).s===401 && (await deferred("x")).s===400, "Neubewertung nur für den Bot mit Prüferversion");
const batch7 = (await deferred(revA)).j.items.find(x=>x.id===v7.id);
ok(batch7.keys.includes(q2) && !(await deferred(revA,v7.id)).j.items.some(x=>x.id===v7.id), "Unklare Belege seitenweise");
await call(bot, UB, {headers:BOT,body:{op:"decide", id:v7.id, by:"v:"+revA, rows:[{k:q2,st:"u",why:"still unclear"}]}});
const again7 = async rev => (await deferred(rev)).j.items.find(x=>x.id===v7.id)?.keys || [];
ok(!(await again7(revA)).includes(q2) && (await again7(revA)).includes(q1) && (await again7(revB)).includes(q2), "Nur eine Neubewertung je Beleg und Version");
const n7 = (await list1()).n[q1] || 0; rv = (await call(review, UR, { headers: asUser(C), body: { st: "y", rows: [{ id: v7.id, k: q1 }] } })).j;
ok(rv.yes === 1 && (await list1()).n[q1] === n7 + 1, "freigegeben: zählt");
rv = (await call(review, UR, { headers: asUser(C), body: { st: "n", rows: [{ id: v7.id, k: q1 }, { id: v7.id, k: q2 }] } })).j;
ok(rv.no === 1 && rv.yes === 0 && (await list1()).n[q1] === n7 + 1, "abgelehnt: nur das noch Offene");
raw.prepare("INSERT INTO st_proofs (sid, k, srv, st, t, own, by) VALUES (?, 'c2513:S1:out', 'gl', 'p', 1, 1, 'check')").run(v7.id);
ok((await call(review, UR, { headers: asUser(C), body: { st: "y", rows: [{ id: v7.id, k: "c2513:S1:out" }] } })).s === 400
  && (await call(review, UR, { headers: asUser(C), body: { st: "n", rows: [{ id: v7.id, k: "c2513:S1:out" }] } })).j.no === 1, "Test nicht mehr in der Liste: Emder kann den wartenden Beleg ablehnen, annehmen nicht");
ok(!(await again7(revB)).some(k=>k===q1||k===q2), "Manuelle Entscheidungen bleiben endgültig");
delete env.CLIENT_ADMINS;
const st0 = { v: "2026-12-20", gl: { k: { [q1]: ["m", 1] } }, jp: { k: {} } };
ok(Object.keys((await call(client, U + "?checks=1")).j).length === 0 && (await call(bot, UB, { body: { op: "checks", data: st0 } })).s === 401 && (await call(bot, UB, { headers: BOT, body: { op: "checks", data: { v: "x" } } })).s === 400
  && (await call(bot, UB, { headers: BOT, body: { op: "checks", data: st0 } })).j.ok && (await call(client, U + "?checks=1")).j.gl.k[q1][0] === "m", "Gesamtstand: nur der Bot schreibt, alle lesen");
// ---------- 22.12.2026: bestätigt, aber vom Prüfer nie belegt = wieder offen ----------
resetMemo();
const have = (k, m) => ((by.get(k).base || {}).gl || 0) + (m[k] || 0);
const v9 = upload("gl"); await claimIt(Bu, v9);
let nn = (await list1()).n;
const rk = r.own.find((k) => by.has(k) && /^[sr]$/.test(by.get(k).t) && openGl(k) && have(k, nn) >= LIST.need
  && !raw.prepare(`SELECT 1 FROM st_ledger WHERE uid = ? AND k = ? AND srv = 'gl'`).get(Bu, k))
  || r.own.find((k) => by.has(k) && /^[sr]$/.test(by.get(k).t) && by.get(k).g !== null && have(k, nn) >= LIST.need
  && !raw.prepare(`SELECT 1 FROM st_ledger WHERE uid = ? AND k = ? AND srv = 'gl'`).get(Bu, k));
ok(!!rk, "es gibt einen bestätigten Eintrag, den B noch nicht hat");
const done0 = (await call(client, U + "?summary=1")).j.servers.find((x) => x.id === "gl").done;
await call(bot, UB, { headers: BOT, body: { op: "checks", data: { v: "2026-12-22", gl: { k: { [rk]: ["s", 0] } }, jp: { k: {} } } } });
resetMemo();
ok(have(rk, (await list1()).n) === LIST.need - 1, "nie belegt: die Zählung zeigt einen fehlenden Beleg");
env.CLIENT_ADMINS = C;
const pv = (await call(review, U.replace("/tests", "/review") + "?revoke=1", { headers: asUser(C) })).j;
ok(pv.tests.some((x) => x.k === rk && x.srv === "gl") && pv.users.every((u) => u.lose <= u.total && u.rows.every((x) => x.k === rk && x.by))
  && (await call(review, U.replace("/tests", "/review") + "?revoke=1", { headers: asUser(A) })).s === 403, "Vorschau zum Punkteabzug: nur für Emder, liest nur");
delete env.CLIENT_ADMINS;
ok((await call(client, U + "?summary=1")).j.servers.find((x) => x.id === "gl").done === done0 - 1 || (resetMemo(), (await call(client, U + "?summary=1")).j.servers.find((x) => x.id === "gl").done === done0 - 1), "Übersicht zählt ihn nicht als fertig");
await botRun();
const p9 = (await call(bot, UB + "?op=pending", { headers: BOT })).j.items.find((x) => x.id === v9.id);
ok(p9 && p9.keys.includes(rk), "neue Matches dafür werden geprüft");
const d9 = await decideIt(v9.id, [{ k: rk, st: "y", why: "value fits" }]);
ok(d9.yes === 1 && d9.credited.some((c) => c.k === rk && c.pts === Math.ceil(by.get(rk).pts / 2)), "angenommener Beleg gibt Punkte");
resetMemo();
ok(have(rk, (await list1()).n) >= LIST.need, "nach dem Beleg wieder zu");
// Punkteabzug: Bu hat für einen anderen Eintrag Punkte, der Gesamtstand führt ihn als nie belegt
raw.prepare(`UPDATE st_proofs SET t = 0 WHERE k = ?`).run(rk);   // eine alte Bestätigung (vor dem Stichtag)
const rv0 = raw.prepare(`SELECT k, pts FROM st_ledger WHERE uid = ? AND srv = 'gl' AND src = 'auto' AND k = ?`).get(Bu, rk);
ok(!!rv0 && rv0.pts > 0, "B hat eine Gutschrift für einen bestätigten Eintrag");
const sumOf = () => raw.prepare(`SELECT SUM(pts) AS p FROM st_ledger WHERE uid = ?`).get(Bu).p, s0 = sumOf();
env.CLIENT_ADMINS = C;
resetMemo();
const post = await call(bot, UB, { headers: BOT, body: { op: "checks", data: { v: "2026-12-22", gl: { k: { [rv0.k]: ["s", 0] } }, jp: { k: {} } } } });
ok(post.j.revoked >= 1 && sumOf() < s0, "nie belegt: Punkte abgezogen");
const lostPts = s0 - sumOf();
const notes = (await call(bot, UB + "?op=notes", { headers: BOT })).j.items;
ok(notes.length === 1 && notes[0].text.includes("<@222222222222222222> −" + lostPts) && notes[0].users.includes("222222222222222222"), "Meldung für den Bot mit Person und Punkten");
await call(bot, UB, { headers: BOT, body: { op: "noted", id: notes[0].id } });
ok((await call(bot, UB + "?op=notes", { headers: BOT })).j.items.length === 0, "Meldung nur einmal");
ok((await call(review, U.replace("/tests", "/review"), { headers: asUser(C), body: { op: "revoke" } })).j.revoked === 0
  && (await call(review, U.replace("/tests", "/review"), { headers: asUser(A), body: { op: "revoke" } })).s === 403, "noch einmal abziehen ändert nichts; nur Emder");
delete env.CLIENT_ADMINS;
// neu verdienen: derselbe Betrag kommt zurück
resetMemo();
const v10 = upload("gl"); await claimIt(Bu, v10); await botRun();
const p10 = (await call(bot, UB + "?op=pending", { headers: BOT })).j.items.find((x) => x.id === v10.id);
ok(p10 && p10.keys.includes(rv0.k), "neuer Beleg wird geprüft");
const d10 = await decideIt(v10.id, [{ k: rv0.k, st: "y", why: "value fits" }]);
ok(d10.credited.some((c) => c.k === rv0.k && c.pts === rv0.pts) && sumOf() === s0 - lostPts + rv0.pts, "Punkte zurückverdient");
// Tageslimit
raw.exec("DELETE FROM st_claims");
resetList();
for (let i = 0; i < 61; i++) { const u = upload("gl"); d = await call(client, U, { headers: asUser(A), body: { op: "claim", mh: u.mh, kind: "cc", srv: "gl" } }); }
ok(d.s === 429, "höchstens 60 Meldungen am Tag je Konto");
// Test-Matches (pm/fr) haben ein eigenes Kontingent: nach 60 CC-Meldungen geht ein Freundschaftsspiel noch
const uf = upload("gl"); raw.prepare(`UPDATE client_simdata SET kind = 'fr' WHERE id = ?`).run(uf.id);
ok((await call(client, U, { headers: asUser(A), body: { op: "claim", mh: uf.mh, kind: "fr", srv: "gl" } })).s === 200, "Freundschaftsspiel-Meldungen zählen getrennt (200 am Tag)");
{ // 24.12.2026: alte Uploads neu lesen (Bond-Nummern waren falsch zugeordnet): nur fehlende Belege, nichts doppelt
  resetMemo(); resetList();
  const txt = F.match({ home: [5801, 5802, 5005, 5004], away, bonds: [121501], rallies: [[{ court: PLAY, hits: PLAY, cast: [111215111] }]] }), w = upload("gl", txt), sc = S.scanText(txt);
  await claimIt(C, w);
  await call(bot, UB, { headers: BOT, body: { op: "result", id: w.id, scan: { ok: true, keys: ["b1121"], own: ["b1121"] } } });   // so las der alte Prüfer
  const scans = (await call(bot, UB + "?op=scans&since=" + (w.id - 1), { headers: BOT })).j.items;
  ok(scans.length === 1 && scans[0].id === w.id && scans[0].srv === "gl", "Neulesen: alle gelesenen Uploads, seitenweise");
  const again = () => call(bot, UB, { headers: BOT, body: { op: "rescan", id: w.id, scan: { ok: true, keys: sc.keys, own: sc.own } } });
  const added = (await again()).j.added, p = (await call(bot, UB + "?op=pending", { headers: BOT })).j.items.find((x) => x.id === w.id);
  ok(sc.keys.includes("b1215") && added >= 1 && p && p.keys.includes("b1215") && p.keys.every((k) => /^b1215/.test(k) || k === "b1121"), "Neulesen: der fehlende Beleg wartet auf den Prüfer: " + added);
  const got = await decideIt(w.id, [{ k: "b1215", st: "y", why: "value fits" }]);
  ok(got.credited.some((c) => c.k === "b1215") && (await again()).j.added === 0, "Neulesen: gibt die Punkte, ein zweites Mal ändert nichts");
  ok((await call(bot, UB, { body: { op: "rescan", id: w.id, scan: sc } })).s === 401, "Neulesen nur für den Bot");
}
{ // 31.12.2026: genug Aufnahmen, aber nicht entscheidbar: "hold", damit niemand den Test umsonst spielt
  resetMemo(); resetList();
  const open = (await call(client, U + "?server=sea")).j, [k1, k2, k3] = LIST.items.filter((x) => x.t === "s" && !(open.n || {})[x.k] && x.g && x.g < "2026-01-01").map((x) => x.k);
  const add = raw.prepare(`INSERT INTO st_proofs (sid, k, srv, st, why, by) VALUES (?, ?, 'sea', ?, ?, 'bot')`);
  for (let i = 0; i < 5; i++) { add.run(900000 + i, k1, "p", "value only fits in part"); add.run(900000 + i, k2, "p", "3 markers of the skill came as expected, its effect itself did not show"); add.run(900000 + i, k3, "p", "value only fits in part"); }
  add.run(900005, k3, "y", "value fits");
  resetMemo();
  const got = (await call(client, U + "?server=sea")).j;
  ok(got.hold[k1] === 1 && got.p[k1] === 5, "hold: fünf unklare Belege, kein angenommener");
  ok(!got.hold[k2] && !got.hold[k3], "hold: nicht bei nur Markern und nicht, wenn schon einmal ein Beleg angenommen wurde");
}
{ // 31.12.2026: guide.json, die Hilfe der Handy-App: zu jedem Test Karte, Text und Position, nichts Unausgefülltes
  const G = JSON.parse(fs.readFileSync(new URL("../../client/tests/guide.json", import.meta.url), "utf8")), miss = [], raw = [];
  for (const it of LIST.items) {
    const head = it.k.split(":")[0], t = head[0] === "b" ? G.bonds[head.slice(1)] : it.t === "m" ? G.mems[head.slice(1)] : it.p ? G.parts[`${it.c}:${it.p}`] : it.mem ? G.mems[it.mem] : null;
    if (!t || !t[t === G.mems[it.mem || head.slice(1)] ? 2 : 1]) miss.push(it.k); else if (t.some((x) => /\{\d+\}|\[LV/i.test(x || ""))) raw.push(it.k);
    for (const c of it.cs || (it.c && it.t !== "m" ? [it.c] : [])) if (!G.cards[c]) miss.push("card " + c);
  }
  ok(!miss.length, "Hilfe: zu jedem Test gibt es Text und Karte: " + miss.slice(0, 5));
  ok(!raw.length, "Hilfe: keine Platzhalter mehr im Text: " + raw.slice(0, 5));
  ok(Object.values(G.cards).every((c) => ["WS", "MB", "OP", "S", "Li"].includes(c[1])), "Hilfe: jede Karte hat eine Position");
  const who = (c) => G.cards[c][0].split(" (")[0];
  ok(Object.entries(G.when).every(([k, w]) => (w.court || []).every((c) => who(c) !== who(/^c(\d+)/.exec(k)[1]))), "Hilfe: wer dazu aufs Feld soll, ist nie dieselbe Figur wie die Testkarte");
  ok(Object.keys(G.when).every((k) => LIST.items.some((i) => i.k === k)) && G.own[2] === "230005", "Hilfe: Bedingungen gehören zu Tests, Memory-Nummern sind da");
}
console.log(fails ? `${fails} FEHLER` : "alles ok"); process.exit(fails ? 1 : 0);
