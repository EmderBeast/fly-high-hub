// Nach jedem neuen Video: node tools/video/vid-wissen.cjs
// 1. trägt alle fertig gerenderten SP-Videos (sp-<karte>-<version>-f.mp4 in wiki/vid oder R2, neueste Version je Karte) in SPVID in wiki/lib/wiki.js ein
// 2. erneuert wiki/lib/vidmeta.js (Länge, Datum, Schulen, Server je Video für Filter und Sortierung der Videoseiten)
// 3. baut das Wissen von Bot und Web-Chat neu: tools/wissen/videos.cjs macht aus jedem Video Einträge der Suche (Sprechtext, Zahlen im Bild, Kapitel).
//    Der Bot holt sich den neuen Stand selbst von der Seite, dafür muss nichts auf den Server.
"use strict";
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const ROOT = path.join(__dirname, "..", ".."), WK = path.join(ROOT, "wiki/lib/wiki.js"), VID = path.join(ROOT, "wiki/vid");
const spv = {};
for (const f of require("./vidfiles.cjs").top()) { const m = f.match(/^(sp-(\d+)-([\d.-]+))-f\.mp4$/);
  if (m && fs.existsSync(path.join(VID, m[1] + ".jpg"))) spv[m[2]] = m[1]; }
const wk = fs.readFileSync(WK, "utf8"), LINE = /const SPVID = \{[^}]*\};/;
if (!LINE.test(wk)) { console.error("SPVID nicht in wiki.js gefunden"); process.exit(1); }
const spLine = "const SPVID = " + JSON.stringify(spv).replace(/"(\d+)":/g, "$1: ").replace(/,/g, ", ").replace(/^\{/, "{ ").replace(/\}$/, " }") + ";";
fs.writeFileSync(WK, wk.replace(LINE, spLine));
for (const f of ["tools/video/vid-meta.cjs", "tools/wissen/build.cjs"]) execFileSync(process.execPath, [path.join(ROOT, f)], { stdio: "inherit" });
