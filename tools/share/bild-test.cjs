#!/usr/bin/env node
/* node tools/share/bild-test.cjs   (ohne Browser, unter 1 s)
   Jede Hub-Seite, die ein Vorschaubild aus img/share zeigt, nennt es mit seiner jetzigen Prüfsumme. Sonst zeigt Discord nach einem neuen Bild weiter das alte */
"use strict";
const { mit, eintragen } = require("./bild.cjs"); let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? "ok     " : "FEHLER ") + t); };
const a = mit('content="https://fly-high-hub.pages.dev/img/share/wiki-home.jpg"'), b = mit(a);
ok(/\/img\/share\/wiki-home\.jpg\?v=[0-9a-f]{6}"$/.test(a) && a === b, `eine Prüfsumme, nicht zwei (${a.slice(-24)})`);
ok(mit("/img/share/gibt-es-nicht.jpg") === "/img/share/gibt-es-nicht.jpg", "ein Bild, das es nicht gibt, bleibt ohne");
ok(mit('/img/share/wiki-home.jpg?v=000000"') === mit('/img/share/wiki-home.jpg"'), "eine alte Prüfsumme wird ersetzt");
const { alt, fehlt } = eintragen(true); ok(!alt.length, `alle Adressen aktuell${alt.length ? ` (node tools/share/bild.cjs): ${alt.join(", ")}` : ""}`); ok(!fehlt.length, `jedes Bild ist da ${fehlt.join(", ")}`);
process.exit(bad ? 1 : 0);
