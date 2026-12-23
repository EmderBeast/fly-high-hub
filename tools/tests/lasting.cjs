// Setzt tools/tests/lasting.json in client/tests/scan.cjs ein (der Bot holt nur die eine Prüfer-Datei).
// Die Liste (dauerhafte Buffs je Karten-Teil und Bond, Bond-Mitglieder) stammt aus den Global-Spieltabellen (22.12.2026) und ist
// gleich server/testdata/lasting.json im Server-Repo. Aufruf: node tools/tests/lasting.cjs
"use strict";
const fs = require("fs"), path = require("path");
const file = path.resolve(__dirname, "..", "..", "client", "tests", "scan.cjs");
const data = JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname, "lasting.json"), "utf8")));
const src = fs.readFileSync(file, "utf8");
const out = src.replace(/(\/\* LASTING-ANFANG \*\/\r?\n)const LASTING = .*;(\r?\n\/\* LASTING-ENDE \*\/)/, (m, a, b) => a + "const LASTING = " + data + ";" + b);
if (!out.includes(data)) throw new Error("Markierung LASTING nicht gefunden");
fs.writeFileSync(file, out);
