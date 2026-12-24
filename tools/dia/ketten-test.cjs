#!/usr/bin/env node
// Chain Packs: Eine Stufe für echtes Geld darf nie als gratis gelten.
//   node tools/dia/ketten-test.cjs
// Anlass (24.12.2026): In allen 49 Packs für Japan und in neun alten für Global fehlte bei den Stufen für Yen und Dollar der Preis. Die Events-Seite zeigte sie als „Free“, und der
// Diamanten-Rechner zählte Japans Belohnungen bis zur letzten Stufe als Gratis-Einnahme. Preise in tools/hfh_events.py: [Währung oder Item, Betrag], gratis ist [null, 0].
"use strict";
const assert = require("node:assert/strict"), fs = require("fs"), path = require("path"), LIB = path.join(__dirname, "..", "..", "wiki", "lib");
global.window = global; for (const f of ["events.js", "events-old.js"]) require(path.join(LIB, f));
const D = require(path.join(LIB, "diacore.js")), MONEY = { gl: "USD", jp: "JPY" };
let packs = 0, steps = 0;
for (const E of [global.HFH_EVENTS, global.HFH_EVENTS_OLD]) for (const reg of ["gl", "jp"]) for (const e of E[reg]) for (const x of (e.sec || []).filter((s) => s.t === "chain")) {
  const at = `${reg} ${e.s} ${e.k}`, paid = x.rows.findIndex(([l]) => l[1] != null); packs++;
  for (const [[kind, what, n]] of x.rows) {
    assert.equal(kind, "chain", at); steps++;
    if (what == null) assert.equal(n, 0, `${at}: gratis, aber mit Betrag`); else assert.ok([108, 109, MONEY[reg]].includes(what) && n > 0, `${at}: Preis ${what} ${n}`);
  }
  assert.ok(paid > 0, `${at}: keine einzige Stufe kostet etwas, der Preis fehlt wohl`);
  // Gezählt wird nur, was vor der ersten Bezahlstufe liegt: Danach geht es ohne Zahlen nicht weiter
  const own = D.of(reg), sum = (rows) => rows.flatMap(([, it]) => it).filter(([id]) => own.ITEM[id]).length, got = own.credits({ ...e, reg, sec: [x] }).filter((c) => c).length;
  if (!sum(x.rows.slice(0, paid))) assert.equal(got, 0, `${at}: Belohnungen hinter der ersten Bezahlstufe gezählt`);
}
assert.ok(packs > 20, `nur ${packs} Chain Packs gefunden`);
// Die Seite schreibt den Betrag mit seiner Währung und ohne das Bild der Diamanten
const js = fs.readFileSync(path.join(LIB, "wiki.js"), "utf8"), fn = js.match(/chain: (\(p, n\) => typeof p === "string"[^\n]*? : "free"),/); assert.ok(fn, "wiki.js: Preis der Chain Packs nicht gefunden");
const label = new Function(`return ${fn[1]}`)();
assert.deepEqual([label("JPY", 1600), label("USD", 1.99), label(108, 450), label(109, 90), label(null, 0)], ["¥1,600", "$1.99", "450 Diamonds", "90 Star Gems", "free"]);
console.log(`Chain Packs ok: ${packs} Packs, ${steps} Stufen, keine Geld-Stufe gilt als gratis`);
