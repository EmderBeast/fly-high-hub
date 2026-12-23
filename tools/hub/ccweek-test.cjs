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
assert.ok(/new Date\(2026, 10, 9\)\) \/ \(7 \* 864e5\)\), e = CC_WEEK\[\(\(2 \+ wk\)/.test(cc), "cc/index.html: Anker 09.11.2026 = Index 2");
console.log("ok  Club-Contest-Woche: Wiki, CC-Simulator und Übersicht nennen dieselbe Schule");
