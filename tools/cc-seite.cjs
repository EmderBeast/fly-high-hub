// Die CC-Seite wieder an einem Stück (23.12.2026). Vieles aus cc/index.html lädt erst bei Bedarf (tools/cc-schlank.py, Teile X_… in
// cc/data/). Werkzeuge, die Tabellen oder Texte aus der Seite lesen (BEST_WHY, HFH.TIER2, HFH.PTEAM …), holen sie darum hiermit:
//   const html = require("../cc-seite.cjs")();              aus diesem Repo
//   const html = require("../cc-seite.cjs")(pfad => text);  woandersher, z. B. aus einem alten Git-Stand
// An jeder Marke //~X_….<nr> (im CSS /*~X_CSS.<nr>~*/) steht danach wieder der Text aus der Datei. Eine Seite ohne Marken kommt unverändert zurück.
"use strict";
const fs = require("fs"), path = require("path");
const hier = p => fs.readFileSync(path.join(__dirname, "..", p), "utf8");
module.exports = (von = hier) => {
  const lies = p => { const t = von(p); return t && t.replace(/\r\n/g, "\n"); };   // unter Windows macht Git daraus \r\n
  const s = lies("cc/index.html"), teile = {}; if (!s) return s;
  const files = Object.fromEntries([...(/HFH\.lazy = \(function \(\) \{ const files = \{([^}]*)\}/.exec(s) || ["", ""])[1].matchAll(/(\w+): '([^']+)'/g)].map(m => [m[1], m[2]]));
  const teil = k => {
    const t = files[k] && lies("cc/" + files[k]); if (!t) throw new Error(`cc/index.html: Datei für ${k} fehlt (${files[k]})`);
    const x = t.split(k === "X_CSS" ? /\/\*~X_CSS\.(\d+)~\*\// : new RegExp(`//~${k}\\.(\\d+)\\n`)), o = {}; for (let i = 1; i < x.length; i += 2) o[x[i]] = x[i + 1];
    return o;
  };
  return s.replace(/\/\/ cc-schlank: stand-ins \([\s\S]*?\/\/ cc-schlank: end of the stand-ins\n/, "")
    .replace(/(\/\/~X_\w+\.\d+)(?: [^\n]*)?\n(?:\/\/ cc-schlank: stand-in [\s\S]*?\/\/ cc-schlank: end of the stand-in\n)?/g, "$1\n")
    .replace(/\/\/~(X_[A-Z]+)\.(\d+)\n/g, (m, k, nr) => (teile[k] = teile[k] || teil(k))[nr].replace(/(?<![\w$])function (\w+)\$x\(/g, "function $1("))
    .replace(/\/\*~X_CSS\.(\d+)~\*\//g, (m, nr) => (teile.X_CSS = teile.X_CSS || teil("X_CSS"))[nr]);
};
