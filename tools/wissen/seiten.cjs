// Liste aller Seiten des Hubs für Bot und Web-Chat, direkt aus dem Menü (hub/shell.js: AREAS, AREA_ORDER, R, PRETTY).
// So stimmen Namen und Adressen auch nach einem Umbau der Navigation.
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const read = (dir) => {
  const src = fs.readFileSync(path.join(dir, "hub", "shell.js"), "utf8");
  const take = (mark, end) => {
    const i = src.indexOf(mark), j = src.indexOf(end, i);
    if (i < 0 || j < 0) throw new Error("hub/shell.js: nicht gefunden: " + mark);
    return src.slice(i, j + end.length);
  };
  const c = {}; vm.createContext(c);
  vm.runInContext([take("const AREAS = {", "\n  };"), take("const AREA_ORDER = ", ";"), take("const R = [", "\n  ];"), take("const PRETTY = ", ";"),
    "this.out = { AREAS, AREA_ORDER, R, PRETTY };"].join("\n"), c);
  return c.out;
};
module.exports = (dir) => {
  const { AREAS, AREA_ORDER, R, PRETTY } = read(dir), L = [];
  for (const a of AREA_ORDER) {
    const list = R.filter((r) => r[1] === a); if (!list.length) continue;
    L.push(`**${(AREAS[a].l || AREAS[a]).en}**`);
    for (const r of list) L.push(`- ${r[4]} (#${PRETTY[r[0]] || r[0]}): ${r[6]}`);
  }
  if (L.length < 40) throw new Error("zu wenige Seiten im Menü gefunden");
  return L.join("\n");
};
// je Seite: [Schlüssel, Bereich, …, Name deutsch, Name englisch, Beschreibung deutsch, Beschreibung englisch] (für hilfe.cjs)
module.exports.rows = (dir) => read(dir).R;
