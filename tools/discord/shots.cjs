// Teambilder für den Discord-Kanal #top-teams: öffnet den CC-Simulator (Profil "Best teams") in Chromium,
// schaltet je Region (Global/JP) jeden Bestteam-Tab ein und speichert das Bild vom Knopf "Download team" (cc/teamshot.js).
//   node tools/discord/shots.cjs <hub-url> <out-dir>     z. B. http://localhost:8765 discord/img
const { chromium } = require("playwright"), fs = require("fs"), path = require("path");
const base = (process.argv[2] || "http://localhost:8765").replace(/\/$/, ""), out = process.argv[3] || "discord/img";
const LS = "hfh-cc-sim-v1:";
// nur die Bilder, deren Teamdaten sich geändert haben (discord/img/todo.json aus build.cjs); "--all" = alle
const todoFile = path.join(out, "todo.json"), T = fs.existsSync(todoFile) ? JSON.parse(fs.readFileSync(todoFile, "utf8")) : null;
const want = (key) => process.argv.includes("--all") || !T || T.todo.includes(key);
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1400, height: 1000 }, acceptDownloads: true });
  const p = await ctx.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message));
  for (const reg of ["gl", "jp"]) {
    await p.goto(base + "/cc/"); await p.waitForTimeout(1500);
    await p.evaluate(([LS, reg]) => { localStorage.setItem(LS + "prof", JSON.stringify("best")); localStorage.setItem(LS + "gameVer", JSON.stringify(reg)); }, [LS, reg]);
    for (const [k, opp] of [["r", "Receive"], ["p", "Power"], ["q", "Quick"], ["b", "Block"]]) {
      const key = `cc-${reg === "gl" ? "g" : "jp"}-${k}`; if (!want(key)) continue;
      await p.reload(); await p.waitForTimeout(3500);
      const label = (reg === "gl" ? "Global" : "JP") + " · " + opp;
      await p.locator("button", { hasText: new RegExp("^" + label + "$") }).first().click();
      await p.waitForTimeout(2500);
      const name = await p.evaluate(() => HFH.ccState().teamName);
      if (name !== label) throw new Error(`Tab ${label} nicht aktiv (${name})`);
      const [dl] = await Promise.all([p.waitForEvent("download", { timeout: 90000 }), p.evaluate(() => HFH_TEAMSHOT.shoot())]);
      const file = path.join(out, `cc-${reg === "gl" ? "g" : "jp"}-${k}.png`);
      await dl.saveAs(file); console.log("Bild", file, fs.statSync(file).size);
      if (T) { const hf = path.join(out, "hashes.json"), h = fs.existsSync(hf) ? JSON.parse(fs.readFileSync(hf, "utf8")) : {}; h[key] = T.hashes[key]; fs.writeFileSync(hf, JSON.stringify(h, null, 1)); }
    }
  }
  await b.close();
  if (errs.length) { console.error("Seitenfehler:", errs.slice(0, 5)); process.exit(1); }
})().catch((e) => { console.error(e.message); process.exit(1); });
