/* „Zurück“ am Handy in Browsern, die nicht verraten, wer zurückgeht (24.12.2026): dieselben Teile wie in handy-test.cjs, einmal mit window.navigation, das nie
   die Taste des Browsers meldet (so machen es Safari und Firefox), und einmal ganz ohne window.navigation (ältere iPhones).
   node tools/hub/handy-safari-test.cjs [hub-root]   (rund 30 s) */
"use strict";
const { spawnSync } = require("child_process"), path = require("path");
const TEILE = { stumm: "0,5,6,14,18,20,21,33,35,36,38,39", ohne: "0,5,6,14,18,20" };
let bad = 0;
for (const WIE in TEILE) {
  console.log("== " + (WIE === "stumm" ? "wie Safari und Firefox" : "ohne window.navigation"));
  if (spawnSync(process.execPath, [path.join(__dirname, "handy-test.cjs"), ...process.argv.slice(2)], { env: Object.assign({}, process.env, { WIE, NUR: TEILE[WIE] }), stdio: "inherit" }).status) bad++;
}
process.exit(bad ? 1 : 0);
