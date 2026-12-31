#!/usr/bin/env node
// Die Listen „Universal memories“ und „Good SSR cards in Club Contest“ (empfehlung.cjs) an erfundenen Karten und Messungen
//   node tools/wissen/empfehlung-test.mjs
// Geprüft: die eigene Memory eines Charakters zählt nicht mit, Karten ohne messbaren Unterschied zählen nicht, Karten nur aus Japan stehen nicht in Global, und ein Vorsprung steht bei der richtigen Schule.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url), hub = fs.mkdtempSync(path.join(os.tmpdir(), "empfehlung-"));
const card = (name, rarity, pos) => ({ name, rarity, pos }), cards = new Map([[1, card("Anna", "SP", "WS")], [2, card("Berta (Festival)", "SP", "WS")], [3, card("Berta", "SSR", "WS")], [4, card("Clara", "SSR", "WS")], [5, card("Dora", "SSR", "WS")], [6, card("Emma", "SSR", "Li")]]);
const memories = [{ id: 91, name: "Boost: BERTA", rarity: "SP" }, { id: 92, name: "Boost: OTTO", rarity: "SSR" }], m = { 91: ["Boost", "BERTA", "SP", "WS", "Adds 1. More text"], 92: ["Boost", "OTTO", "SSR", "WS", "Adds 2; more"] };
// 91 ist auf allen die beste, 92 nur auf Anna und Clara nah dran. Bei Dora macht die Memory nichts aus, Clara gibt es nur in Japan
const row = (d, n5 = [-9, 0.1]) => ({ k: "role", t5: [[91, 0, 0], [92, d, 0.1]], t1: [], n5, n1: n5 }), test = { 1: row(-1), 2: row(-5), 3: row(-5), 4: row(-1), 5: row(0, [-0.1, 0.1]) };
fs.mkdirSync(path.join(hub, "pot")); fs.writeFileSync(path.join(hub, "pot", "mem-data.js"), `window.POT_MEM=${JSON.stringify({ cc: { ver: "1" }, pk: { ver: "1" }, c: test, p: {}, m })};`);
const per = (quick) => ({ receive: [80, "s", 0, 0, 70], power: [80, "s", -3, 0, 70], quick: [90, "s", quick, 0, 70], block: [80, "s", 0.4, 0, 70] }), rated = (id, v, quick, t = "B") => ({ id, t, v, role: "s", per: per(quick) });
const tier = { date: "1.1.2026", ver: "1", gl: [rated(3, 80, 0), rated(5, 70, 20), rated(4, 99, 30), rated(6, 100, 0, "L")], jp: [rated(4, 95, 30)] };
const chunks = [{ title: "Memory banners (Supreme Memory) in Global: running and coming", text: "x\n- 2026-01-01 – 2026-01-20: selection banner, one of 2 memories of your choice: Boost: BERTA" }];
const team = { slots: { 1: { id: 3 } }, libero: null, bench: [{ id: 5 }], subs: [{ out: 3, in: 5, afterRally: 2 }] }, none = { slots: { 1: { id: 1 } } };
const log = console.log; console.log = () => {};
const [mem, gl, jp] = require("./empfehlung.cjs")({ hub, chunks, cards, release: [{ id: 1, gl: "2026-01-01" }, { id: 4, gl: "" }], made: "2026-02-01", memories, memName: (id) => memories.find((x) => x.id === id).name, tier, since: {}, ccTeam: (reg, vs) => (reg === "gl" && vs === "quick" ? team : none) });
console.log = log; fs.rmSync(hub, { recursive: true });

// Global: Anna, Berta und Berta (Festival) zählen, Berta nicht für ihre eigene Memory
assert.match(mem.text, /Wing spikers \(WS\), 3 cards:\n {2}- Boost: BERTA: good on at least 1 of 3\. Adds 1\n {2}- Boost: OTTO: good on at least 1 of 3\. Adds 2\n/);
assert.match(mem.text, /2026-01-01 – 2026-01-20, selection banner .*: Boost: BERTA\./);
assert.match(gl.text, /^Short answer \(Global\): .*Against Quick: Dora \(WS\)\./);
assert.match(gl.text, /In today's best Global teams: Berta \(vs Quick starts, leaves after rally 2\), Dora \(vs Quick comes in after rally 2\)\./);
assert.match(gl.text, /- Dora: B 70\.0 %, \+20 % vs Quick, -3 % vs Power\.\n- Berta: B 80\.0 %, -3 % vs Power\./);
assert.doesNotMatch(gl.text, /Clara/); assert.match(jp.text, /- Clara: B 95\.0 %, \+30 % vs Quick/); assert.match(jp.text, /No SSR stands in today's best Japan teams/);
for (const c of [mem, gl, jp]) assert.doesNotMatch(c.text, /undefined|NaN|null|\[object/, c.title);
console.log("ok: universelle Memorys und gute SSR-Karten an erfundenen Messungen");
