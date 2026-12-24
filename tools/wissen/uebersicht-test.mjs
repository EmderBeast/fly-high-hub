#!/usr/bin/env node
// Die Übersichten für Fragen ohne Kartennamen: „Auto oder von Hand?“ und „Wie baue ich ein Team?“ (aufbau.cjs), „Was ist gerade die Meta?“ (meta.cjs), das Wörterbuch (glossar.cjs)
// und die Wechselpläne (wechselplan.cjs)
//   node tools/wissen/uebersicht-test.mjs          (nach tools/wissen/build.cjs)
// Anlässe (24.12.2026, vor dem ersten Einsatz gefunden): Bei Verteidigungen im Peak standen Wechsel, die es dort nicht gibt. Und eine Messung zählt nur, solange ihr Team noch auf der
// Seite steht. Beides prüft dieser Test an erfundenen Teams, damit er nicht rot wird, wenn auf der Seite einmal andere Teams stehen.
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url), read = (f) => fs.readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");
const teamKey = require("./teamkey.cjs"), aufbau = require("./aufbau.cjs"), meta = require("./meta.cjs"), glossar = require("./glossar.cjs"), wechselplan = require("./wechselplan.cjs");
const quiet = (f) => { const log = console.log, said = []; console.log = (...a) => said.push(a.join(" ")); try { return [f(), said.join("\n")]; } finally { console.log = log; } };
const clean = (c) => assert.doesNotMatch(c.text, /undefined|NaN|Infinity|\bnull\b|\[object|\(\)| {2}|, ,|: \./, c.title);

// ---------- Erfundene Teams ----------
// Karten 1 bis 16. Plätze 1 bis 6, Libero 7, Bank 8 bis 10: 8 kommt nach Ballwechsel 1 für 1, 9 nach Ballwechsel 2 für 8 (steht also nur kurz), 10 spielt nie
const RAR = { 1: "SR", 2: "SP", 3: "SP", 7: "SSR", 8: "SP", 9: "UR", 10: "SP" }, POS = { 1: "WS", 2: "WS", 3: "MB", 4: "MB", 5: "S", 6: "OP", 7: "Li", 8: "S", 9: "S", 10: "WS" };
const cards = new Map(Array.from({ length: 16 }, (_, i) => [i + 1, { name: `Karte ${i + 1}`, rarity: RAR[i + 1] || "R", pos: POS[i + 1] || "WS" }]));
const team = (plus = 0, subs = [{ afterRally: 1, out: 1, in: 8 }, { afterRally: 2, out: 8, in: 9 }]) => ({ slots: Object.fromEntries([1, 2, 3, 4, 5, 6].map((p) => [p, { id: p }])), libero: { id: 7 }, bench: [{ id: 8 }, { id: 9 }, { id: 10 }], subs, attackRest: 2, coach: 1 + plus });
const VS = ["receive", "power", "quick", "block"], T = { gl: Object.fromEntries(VS.map((v, i) => [v, team(i)])), jp: Object.fromEntries(VS.map((v, i) => [v, team(10 + i)])) }, ccTeam = (reg, vs) => T[reg][vs];
const atk = (n) => ({ side: "atk", t: { team: team(20 + n) }, rank: n, jpRank: n, win: { gl: [0.9 - n / 100, 0.8], jp: [0.7 - n / 100, 0.6] }, auto: { gl: 0.5 } }), def = { side: "def", t: { team: team(30, []) }, rank: 1, jpRank: 1, win: { gl: [0.6, 0.5], jp: [0.5, 0.4] }, auto: {} };
const peakTeams = { a: atk(1), b: atk(2), d: def }, why = Object.fromEntries(["g", "jp"].flatMap((r) => ["r", "p", "q", "b"].map((v) => [`b_${r}_${v}`, { rows: [{ id: 2, s: 80 }, { id: 3, s: 9 }] }])));
const row = (mode, reg, who, t, own, d, pts) => ({ mode, reg, who, key: teamKey(t), own, d, ...(pts && { pts }) });
const M = { ver: "1.2.3", date: "2026-12-24", n: 400, rows: [
  ...["gl", "jp"].flatMap((reg) => VS.map((v, i) => row("cc", reg, v, T[reg][v], 100.5 + i, { spiker: [-0.4, 0.1], subs: [-(50 + i), 1], block: [i ? -6 : 0, 1] }))),
  ...["gl", "jp"].flatMap((reg) => [row("peak", reg, "a", peakTeams.a.t.team, 90, { subs: [-30, 5] }, [[2, 77]]), row("peak", reg, "a", peakTeams.b.t.team, 88, { subs: [-20, 5] }, [[3, 66]]), row("peak", reg, "d", def.t.team, 60, { auto: [0.3, 1] })])] };
const form = { ccTeam, peakTeams }, cheap = { gl: [{ id: 2, vs: "power", low: 1, loss: 70 }, { id: 3, vs: "power", low: 1, loss: 45 }, { id: 8, vs: "quick", low: 1, loss: 12 }], jp: [] };

// 1) Passt der Schlüssel, steht die Zahl da. Steht auf der Seite inzwischen ein anderes Team, fehlt sie, und der Bau sagt, was neu zu messen ist
{
  const [A, said] = quiet(() => aufbau.measured({ hub: "", ...form, M })); assert.equal(said, "", "Alle Schlüssel passen, der Bau meldet trotzdem etwas"); assert.equal(A.peak.length, 6);
  const [auto, build] = aufbau({ auto: A, ...form, cards, why, cheap }); clean(auto); clean(build);
  assert.match(auto.text, /No planned substitutions: Global −50 % vs Receive, −51 % vs Power, −52 % vs Quick, −53 % vs Block\. Japan/); assert.match(auto.text, /leads the block[^\n]*: Global no loss vs Receive, −6 % vs Power, Quick and Block/);
  assert.match(auto.text, /the best teams lose 20 to 30 points in Global, 20 to 30 points in Japan/); assert.match(auto.text, /with Karte 2 #1 50 % instead of 89 %, #2 50 % instead of 88 %/);
  // Aufstellung: 1 (WS) geht für 8 (S), der für 9 (S): beim Anpfiff 1 S + 2 WS + 2 MB + 1 OP, danach 2 S + 1 WS. Die Verteidigung wechselt nie
  assert.match(build.text, /Club Contest Global \(the 4 best teams\): kick-off 1 S, 2 WS, 2 MB, 1 OP; after the 2 substitutions 2 S, 1 WS, 2 MB, 1 OP\./); assert.match(build.text, /Peak attack Global, after the substitutions: most often 2 S \+ 1 WS \+ 2 MB \+ 1 OP \(2 of 2\)/);
  assert.match(build.text, /Peak defense Global: most often 1 S \+ 2 WS \+ 2 MB \+ 1 OP \(1 of 1\)/); assert.match(build.text, /have 5 SP or UR cards[^\n]*Karte 2 costs 70 % of the score, Karte 3 45 %, each of the others 12 %/); assert.match(build.text, /makes 80 % of the score[^\n]*66 to 77 % of the points/);

  const alt = { ...M, rows: M.rows.map((r) => (r.reg === "gl" && (r.who === "power" || r.who === "a") ? { ...r, key: "anderes" } : r)) }, [B, sagt] = quiet(() => aufbau.measured({ hub: "", ...form, M: alt }));
  assert.match(sagt, /anderes Team \(CC Global vs Power, Peak Global atk, Peak Global atk\)[^\n]*neu messen/); assert.ok(!B.cc.gl.power && B.cc.gl.quick && !B.peak.some((x) => x.reg === "gl" && x.side === "atk"));
  const [a2] = aufbau({ auto: B, ...form, cards, why, cheap }); clean(a2); assert.match(a2.text, /No planned substitutions: Global −50 % vs Receive, −52 % vs Quick, −53 % vs Block\./); assert.match(a2.text, /the best teams lose 20 to 30 points in Japan/); assert.doesNotMatch(a2.text, /−51 % vs Power\b[^\n]*Japan|points in Global/);
  const [C] = quiet(() => aufbau.measured({ hub: "", ...form, M: { ...M, rows: M.rows.map((r) => ({ ...r, key: "anderes" })) } })), leer = aufbau({ auto: C, ...form, cards, why, cheap }); // gar nichts passt mehr: Die Übersichten bleiben, ohne die alten Zahlen
  for (const c of leer) { clean(c); assert.doesNotMatch(c.text, /−\d|\d points in/, c.title); }

  // 2) Meta: Wer spielt, zählt je Team einmal, auch von der Bank. Wer nur auf der Bank sitzt, steht extra und nur, wenn er von dort wirkt
  const [m] = meta({ auto: A, ...form, cards, why, fromBench: "- Karte 10 (SP), R2: works from the bench" }); clean(m);
  assert.deepEqual(meta.plays(team()).sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9]); assert.deepEqual(meta.sits(team()), [10]); assert.deepEqual(meta.sits(def.t.team), [8, 9, 10]);
  assert.match(m.text, /- Global: Karte 2 in all four \(vs Receive 100\.5 M, vs Power 101\.5 M, vs Quick 102\.5 M, vs Block 103\.5 M\)\./); assert.match(m.text, /- Global: #1 89 % Karte 2, #2 88 % Karte 3\./); assert.match(m.text, /- Global: #1 60 %\./);
  assert.match(m.text, /Global, SP and UR: 7× Karte 2, Karte 3; 6× Karte 8, Karte 9 \(UR\)\./); assert.match(m.text, /Global, SSR and lower: 7× Karte 7 \(SSR\), Karte 1 \(SR\), Karte 4 \(R\)/); assert.match(m.text, /On the bench for the whole match because of their bench skills \(in how many of these teams\): Global 7× Karte 10\. Japan 7× Karte 10\./);
  // Dieselbe Karte kann in einem anderen Team beginnen: Die Zeile zählt Teams und sagt nie „nie auf dem Feld“
  assert.doesNotMatch(m.text, /never on the court/i);
  const [m2] = meta({ auto: C, ...form, cards, why, fromBench: "" }); clean(m2); assert.match(m2.text, /in all four \(vs Receive, vs Power, vs Quick, vs Block\)/); assert.doesNotMatch(m2.text, /\d M\b|bench skills/);
}

// 3) Verteidigungen im Peak wechseln nie: weder in den Einträgen noch in der Datei des Bots steht dort ein Wechsel
const wissen = JSON.parse(read("discord/wissen.json"));
{
  const only = wissen.hub.chunks.filter((c) => c.kind === "peak-team" && /defense team/.test(c.title) && !/attack team/.test(c.title)); assert.ok(only.length > 10, "zu wenige Verteidigungen gefunden");
  for (const c of only) assert.doesNotMatch(c.text, /Substitutions: |after the substitutions|after rally \d/, c.title);
  const lines = wissen.files["12-peak.md"].split("\n"); let part = "", n = 0;
  for (const l of lines) { if (/^## /.test(l)) part = l; else if (/beste Verteidigungen/.test(part) && /^\d+\. /.test(l)) { n++; assert.doesNotMatch(l, /Wechsel|nach Rally/, `${part}: ${l.slice(0, 60)}`); } }
  assert.ok(n >= 6, "12-peak.md: keine Verteidigungen gefunden");
}

// 4) Wörterbuch: dieselben Kürzel wie in der Suche, jede Fassung einer Karte kommt vor, und ein Satz, der nicht mehr stimmt, bricht den Bau ab
{
  const alias = new Function(`return ${read("chat-api/hub.js").match(/^const ALIASES = (\{.*?\});$/m)[1]}`)(), low = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [v.toLowerCase(), k.toLowerCase()]));
  assert.deepEqual(low(glossar.SHORT), Object.fromEntries(Object.entries(alias)), "Kürzel im Wörterbuch und in der Suche");
  const w = {}; new Function("window", read("wiki/lib/hfh-data.js"))(w); const chars = w.HFH_RAW.characters, [g] = glossar({ chars }); clean(g);
  for (const f of new Set(chars.map((c) => (c.name.match(/\(([^)]+)\)/) || [])[1]).filter(Boolean))) assert.ok(g.text.toLowerCase().includes(f.toLowerCase()), `Fassung „${f}“ fehlt im Wörterbuch`);
  const sr = chars.find((c) => c.rarity === "SR"), neu = (o) => ({ ...sr, id: 99999, ...o });
  assert.match(glossar({ chars: [...chars, neu({ name: "Neu (Mondfest)" })] })[0].text, /Without a short name: [^.]*Mondfest/); assert.throws(() => glossar({ chars: [...chars, neu({ skills: {} })] }), /nicht jede Karte hat eine Ultimate: SR/);
  assert.throws(() => glossar({ chars: chars.filter((c) => !/Winter Sports/i.test(c.name)) }), /Fassung ohne Karte: winter sports/);
}

// 5) Wechselplan: wer wann kommt und geht, je Karte und als Übersicht. In Japan geht hier Karte 3 gegen jeden Gegner einen Ballwechsel später, Karte 8 bleibt danach
{
  const J = Object.fromEntries(VS.map((v, i) => [v, team(10 + i, [{ afterRally: 1 + i, out: 3, in: 8 }])])), [all, ...one] = wechselplan({ ccTeam: (reg, vs) => (reg === "jp" ? J : T.gl)[vs], peakTeams, cards, rallies: "11" });
  for (const c of [all, ...one]) clean(c); const of = (n) => one.find((c) => c.title.startsWith(`When to substitute Karte ${n} (`)).text; assert.deepEqual(one.map((c) => c.id).sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9]); // 10 spielt nie
  assert.match(of(1), /- Global: starts and goes out after rally 1 against all four \(in comes Karte 8 \(SP\)\)\.\n- Japan: starts and plays the whole match against all four\./); assert.match(of(1), /strongest teams:\n- Global: starts and goes out after rally 1 in team #1 and #2 \(in comes Karte 8/);
  assert.match(of(3), /- Japan: starts and goes out after rally 1 vs Receive \(in comes Karte 8 \(SP\)\), after rally 2 vs Power[^\n]*after rally 4 vs Block/); assert.match(of(2), /never taken out/); assert.doesNotMatch(of(2), /goes out|comes in/);
  assert.match(of(8), /- Global: starts on the bench and comes in after rally 1 against all four \(for Karte 1 \(SR\)\); goes out again after rally 2 against all four \(in comes Karte 9 \(UR\)\)\./); assert.match(of(8), /- Japan: [^\n]*\(for Karte 3 \(SP\)\), then stays until the end\./);
  assert.match(of(9), /- Japan: not in the best teams\./); assert.match(of(7), /libero for the whole match against all four/); assert.match(all.text, /go out after rally 1 to 4 of about 11\./);
  assert.match(all.text, /Global, best teams[^\n]*\n- Goes out: Karte 1 \(SR\) after 1, Karte 8 \(SP\) after 2\.\n- Comes in: Karte 8 \(SP\) after 1, Karte 9 \(UR\) after 2\.\n- Whole match: Karte 2/); assert.match(all.text, /- Goes out: Karte 3 \(SP\) after 1 to 4\./);
  // Der Libero in Peak ist der, den die Seite zeigt (T.libero), nicht der aus den Meta-Daten: Wo er kaum zählt, steht dort der N-Libero
  const other = Object.fromEntries(Object.entries(peakTeams).map(([k, T]) => [k, { ...T, libero: 10 }])), ten = wechselplan({ ccTeam: (reg, vs) => T.gl[vs], peakTeams: other, cards, rallies: "11" }).find((c) => c.id === 10);
  assert.match(ten.text, /strongest teams:\n- Global: is the libero for the whole match in team #1 and #2\./);
  // Und an den echten Teams: die fünf besten Angriffe, gereiht wie auf der Seite
  const { M } = require("../peak/seite.cjs")([], { li: true }), cell = new Map(M.res.map((r) => [r[0] + ":" + r[1], r[2]])), chunks = JSON.parse(read("discord/wissen.json")).hub.chunks, name = (id) => M.atk.concat(M.def).find((t) => +t.li === id).liName;
  for (const reg of ["gl", "jp"]) {
    const ok = (t) => !t.hist && (reg === "jp" || t.global), defs = M.def.map((t, j) => j).filter((j) => ok(M.def[j])), seen = new Set(), win = (i) => defs.reduce((x, j) => x + (cell.get(i + ":" + j) || 0), 0);
    const best = M.atk.map((t, i) => i).filter((i) => ok(M.atk[i])).sort((a, b) => win(b) - win(a)).filter((i) => { const t = M.atk[i], k = Object.values(t.end).sort() + "|" + (t.liOrig || t.li) + "|" + (t.subs || 0); return !seen.has(k) && seen.add(k); }).slice(0, 5);
    best.forEach((i, k) => {
      const li = +M.atk[i].li, plan = chunks.find((c) => c.kind === "subplan" && c.id === li), line = plan && plan.text.split("Peak attack")[1].split("\n").find((l) => l.startsWith(reg === "gl" ? "- Global:" : "- Japan:"));
      assert.ok(line && /is the libero/.test(line) && (line.includes(`#${k + 1}`) || /in all 5/.test(line)), `${reg} #${k + 1}: Libero ${name(li)} wie auf der Seite`);
    });
  }
}
console.log("ok: Übersichten (Auto oder von Hand, Team bauen, Meta, Wechselplan) mit erfundenen Teams, Verteidigungen ohne Wechsel, Wörterbuch");
