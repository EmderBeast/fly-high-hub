// Der Schalter „Vorsichtig / Alles mitnehmen“ im Diamanten-Rechner (31.12., Standard: vorsichtig), ohne Browser.   node tools/dia/vorsichtig-test.cjs
"use strict";
const path = require("path"), assert = require("assert"), L = path.join(__dirname, "..", "..", "wiki", "lib");
global.window = global;
const C = require(path.join(L, "diacore.js")), Q = require(path.join(L, "diastate.js")); require(path.join(L, "events.js"));
const sp = global.HFH_EVENTS.gl.filter((e) => e.k === "sp" && !e.pred && C.credits(e).length).pop(), dia = (o) => C.credits(sp, o).reduce((a, c) => a + c.dia, 0);
assert(dia({ careful: true }) === 50 && dia({}) === 125, "SP-Event: vorsichtig ohne die Sterne");
const S = Q.heal(Q.defaults()), per = () => C.perDay(Q.sources(S), "dia");
assert.strictEqual(S.careful, true); const low = per(); S.careful = false; const high = per();
assert.strictEqual(high, C.perDay(C.sources({}), "dia")); assert.strictEqual(low, C.perDay(C.sources({ careful: true }), "dia")); assert(low < high);
S.careful = true; S.sources.find((s) => s.name === "Match Streak 2v2").amount = 280; assert(per() > low, "eine selbst eingetragene Zahl zählt auch vorsichtig");
const alt = Q.defaults(); delete alt.careful; assert.strictEqual(Q.heal(alt).careful, true, "alte Stände rechnen vorsichtig");
console.log(`Vorsichtig-Schalter ok: ${Math.round(low)} statt ${Math.round(high)} Diamanten am Tag aus den Zeilen`);
