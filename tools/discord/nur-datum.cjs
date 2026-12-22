// Setzt gebaute Dateien auf den Stand im Repo zurück, wenn sich nur ihr Erstellungsdatum ("made") geändert hat.
// Sonst gäbe jeder Lauf einen Commit und damit einen Deploy ohne neuen Inhalt.
//   node tools/discord/nur-datum.cjs discord/content.json discord/mg.json me/data.js
const fs = require("fs"), { execFileSync } = require("child_process");
const strip = (s) => s.replace(/"made":\s*"[^"]*"/, "");
for (const f of process.argv.slice(2)) {
  let old; try { old = execFileSync("git", ["show", `HEAD:${f}`], { encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"] }); } catch { continue; }
  const now = fs.readFileSync(f, "utf8");
  if (now !== old && strip(now) === strip(old)) { fs.writeFileSync(f, old); console.log(f + ": nur das Datum war neu, bleibt"); }
}
