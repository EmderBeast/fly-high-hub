// Alle Hub-Tabs für die Tab-Erklärvideos (16.12.2026): Liste R aus hub/shell.js (gleiche Reihenfolge, gleiche Namen).
// {id, area, de, en, dde, den, top, wave}  wave 1 = auf der Übersicht hervorgehoben (top), sonst 2.
const fs = require("fs"), path = require("path");
const s = fs.readFileSync(path.join(__dirname, "../../../hub/shell.js"), "utf8"), m = s.match(/const R = (\[[\s\S]*?\n  \]);/);
const R = (0, eval)(m[1]);
module.exports = R.filter(r => r[1]).map(r => ({ id: r[0], area: r[1], de: r[3], en: r[4], dde: r[5], den: r[6], top: !!r[7], wave: r[7] || r[0] === "peak/lineup" ? 1 : 2 }));
