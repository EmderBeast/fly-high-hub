// Team-Scanner im Bot (src/teamscan.js): Emders CC-Aufstellung und Matims Screenshot
import assert from "node:assert";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { scanTeam, scanText, judge, canScan } from "../src/teamscan.js";
const root = fileURLToPath(new URL("..", import.meta.url));
assert.ok(canScan(root));
assert.strictEqual(judge(null).ok, false);
for (const [f, want] of [["emder-cc.png", [5701, 5302, 5702, 1203, 5401, 5502, 1207]], ["matim.png", [5005, 5103, 5302, 5901, 5801, 2605, 2513]]]) {
  const p = new URL("./bilder/" + f, import.meta.url);
  if (!fs.existsSync(p)) { console.log("(ohne Bild " + f + ")"); continue; }
  const s = await scanTeam(root, fs.readFileSync(p), "image/png");
  assert.ok(s.ok, f + ": " + s.why);
  assert.deepStrictEqual([...s.court.map((x) => x.id), s.libero.id], want, f);
  assert.match(scanText(s), /Team scanner \(image matching, no AI\)/);
}
console.log("teamscan ok");
process.exit(0);
