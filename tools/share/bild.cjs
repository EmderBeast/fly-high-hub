#!/usr/bin/env node
/* Vorschaubilder der Hub-Seiten (img/share, gemalt von make.cjs) mit Prüfsumme in der Adresse: /img/share/cc-lineup.jpg?v=1a2b3c (24.12.2026).
   Wird ein Bild neu gemalt, ändert sich seine Adresse, und Discord zeigt nicht mehr das alte aus seinem Speicher.
     node tools/share/bild.cjs           trägt die Prüfsummen überall ein, wo so ein Bild steht (make.cjs ruft das am Ende selbst auf)
     node tools/share/bild.cjs --check   ändert nichts und meldet, was veraltet ist oder fehlt (Ende mit 1)
   Die 418 festen Seiten holen sich die Adresse beim Bauen (mit() in tools/seiten/html.cjs), danach also node tools/seiten/build.cjs */
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const HUB = path.join(__dirname, "..", ".."), da = new Map();
const summe = (n) => { if (!da.has(n)) { const f = path.join(HUB, "img", "share", `${n}.jpg`); da.set(n, fs.existsSync(f) ? crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex").slice(0, 6) : ""); } return da.get(n); };
// Alle Adressen von Bildern aus img/share in einem Text auf den Stand der Bilder bringen
const mit = (s) => s.replace(/(img\/share\/([a-z0-9-]+)\.jpg)(?:\?v=[0-9a-f]+)?/g, (_, u, n) => (summe(n) ? `${u}?v=${summe(n)}` : u));
const namen = (s) => [...s.matchAll(/img\/share\/([a-z0-9-]+)\.jpg/g)].map((m) => m[1]);
// Wo sie stehen: jede Seite in einem Ordner des Hubs (/teams/, /calendar/ …), die kleinen Seiten hinter geteilten Links (/cc/lineup/ …), der Hub selbst und die Dienste hinter /p/… und /t/…
function dateien() {
  const ordner = (d) => fs.readdirSync(path.join(HUB, d), { withFileTypes: true }).filter((e) => e.isDirectory() && !/^(\.|node_modules$)/.test(e.name)).map((e) => path.posix.join(d, e.name));
  const seiten = [...ordner("."), ...["wiki", "cc", "peak", "scan", "pot", "reso", "me", "com"].filter((a) => fs.existsSync(path.join(HUB, a))).flatMap(ordner)].map((d) => `${d}/index.html`);
  return ["index.html", "discord/tabs.json", "functions/p/[[path]].js", "functions/t/[id].js", ...seiten].filter((f) => fs.existsSync(path.join(HUB, f)));
}
function eintragen(pruefen) {
  const alt = [], fehlt = []; da.clear();
  for (const f of dateien()) {
    const s = fs.readFileSync(path.join(HUB, f), "utf8"), neu = mit(s); for (const n of namen(s)) if (!summe(n)) fehlt.push(`${f}: img/share/${n}.jpg`);
    if (neu !== s) { alt.push(f); if (!pruefen) fs.writeFileSync(path.join(HUB, f), neu); }
  }
  return { alt, fehlt };
}
module.exports = { mit, eintragen, HUB };
if (require.main === module) {
  const pruefen = process.argv.includes("--check"), { alt, fehlt } = eintragen(pruefen);
  if (fehlt.length) console.log("Bild fehlt:", fehlt.join(", ")); if (alt.length) console.log(pruefen ? "veraltet (node tools/share/bild.cjs):" : "neu eingetragen:", alt.join(", "));
  if (!alt.length && !fehlt.length) console.log("Vorschaubilder: alle Adressen aktuell");
  process.exit(fehlt.length || (pruefen && alt.length) ? 1 : 0);
}
