/* Gegner-Schule der Club-Contest-Woche: steht an drei Stellen (Startseite/Wiki, CC-Simulator, Übersicht in der Hülle) und muss gleich sein.
   node tools/hub/ccweek-test.cjs */
"use strict";
const fs = require("fs"), path = require("path"), assert = require("assert");
const ROOT = path.join(__dirname, "..", ".."), rd = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const order = (s, f) => { const m = /CC_ORDER = (\[[^\]]+\])/.exec(s); assert.ok(m, f + ": CC_ORDER fehlt"); return JSON.parse(m[1]); };
const anchor = (s, f) => { const m = /CC_ANCHOR = Date\.UTC\(([\d, ]+)\), CC_ANCHOR_I = (\d)/.exec(s); assert.ok(m, f + ": CC_ANCHOR fehlt"); return m[1].replace(/\s/g, "") + "|" + m[2]; };
const wiki = rd("wiki/lib/wiki.js"), shell = rd("hub/shell.js"), cc = rd("cc/index.html");
assert.deepStrictEqual(order(shell, "hub/shell.js"), order(wiki, "wiki/lib/wiki.js"));
assert.strictEqual(anchor(shell, "hub/shell.js"), anchor(wiki, "wiki/lib/wiki.js"));
const m = /const CC_WEEK = (\[\[[\s\S]*?\]\]);/.exec(cc); assert.ok(m, "cc/index.html: CC_WEEK fehlt");
assert.deepStrictEqual(JSON.parse(m[1].replace(/'/g, '"')).map(x => x[0]), order(wiki, "wiki/lib/wiki.js"));
const opp = /CC_OPP = "([rpqb]{8})"/.exec(shell); assert.ok(opp, "hub/shell.js: CC_OPP fehlt");
assert.strictEqual(opp[1], JSON.parse(m[1].replace(/'/g, '"')).map(x => x[1][0]).join(""), "Boss-Typ je Schule: Hülle und CC-Simulator sind verschieden");
// Der Simulator rechnet mit demselben Anker (Montag 09.11.2026, 06:00 UTC = Index 2), nicht mehr mit Mitternacht in der Zeitzone des Besuchers
const k = /- Date\.UTC\(([\d, ]+)\)\) \/ \(7 \* 864e5\)\), e = CC_WEEK\[\(\((\d) \+ wk\)/.exec(cc); assert.ok(k, "cc/index.html: Anker der Woche fehlt");
assert.strictEqual(k[1].replace(/\s/g, "") + "|" + k[2], anchor(wiki, "wiki/lib/wiki.js"));
console.log("ok  Club-Contest-Woche: Wiki, CC-Simulator und Übersicht nennen dieselbe Schule, Hülle und Simulator denselben Boss-Typ");
