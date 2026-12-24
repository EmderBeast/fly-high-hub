// discord/tabs.json für die Teilen-Links /p/<tab> (functions/p/[[path]].js), den Knopf "So funktioniert diese Seite" und den Bot.
// node tools/video/tab/tabs-json.cjs   (nach neuen Tab-Videos oder Screenshots erneut laufen lassen)
// Video je Tab = neueste wiki/vid/tab-<app>-<seite>-<datum>[-vN]-f.mp4 (nur Frauenstimme seit 17.12.2026), Bild = Video-Vorschau, sonst wiki/img/vidx/tab-<app>_<seite>.webp, sonst das Teilen-Bild img/share/<app>-<seite>.jpg.
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process"), ROOT = path.resolve(__dirname, "../../..");
const TABS = require("./tabs.cjs"), VF = require("../vidfiles.cjs"), vids = VF.top().filter(f => /^tab-.*-f\.mp4$/.test(f)).map(f => f.replace(/-f\.mp4$/, ".mp4")).sort();
const OLD = (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, "discord/tabs.json"), "utf8")).tabs || {}; } catch (e) { return {}; } })();   // Länge von Videos, die schon in R2 liegen
const out = { made: new Date().toISOString().slice(0, 10), tabs: {} };
for (const t of TABS) {
  const key = "tab-" + t.id.replace("/", "-") + "-", vf = vids.filter(f => f.startsWith(key) && /^\d{4}-\d\d-\d\d/.test(f.slice(key.length))).pop();
  const v0 = vf ? vf.replace(/\.mp4$/, "") : null, vid = v0 && VF.has(`${v0}-f.mp4`) && fs.existsSync(path.join(ROOT, `wiki/vid/${v0}.jpg`)) ? v0 : null, shot = `wiki/img/vidx/tab-${t.id.replace("/", "_")}.webp`, share = `img/share/${t.id.replace("/", "-")}.jpg`;
  let d = 0, b = 0;
  if (vid) { b = VF.size(`${vid}-f.mp4`);
    if (!VF.onDisk(`${vid}-f.mp4`)) { const o = OLD[t.id]; d = o && o.vid === vid ? o.d : 0; if (!d) console.error("Länge fehlt, erst holen: node tools/video/r2.cjs pull " + vid); }
    else try { d = Math.round(+execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path.join(ROOT, `wiki/vid/${vid}-f.mp4`)]).toString().trim()); } catch (e) {} }
  out.tabs[t.id] = { en: t.en, de: t.de, den: t.den, dde: t.dde, area: t.area, vid, d, b, img: vid && fs.existsSync(path.join(ROOT, `wiki/vid/${vid}.jpg`)) ? `wiki/vid/${vid}.jpg` : require("../../share/bild.cjs").mit([shot, share].find(f => fs.existsSync(path.join(ROOT, f))) || "") || null };
}
fs.writeFileSync(path.join(ROOT, "discord/tabs.json"), JSON.stringify(out, null, 1) + "\n");
console.log(Object.keys(out.tabs).length, "Tabs,", Object.values(out.tabs).filter(t => t.vid).length, "mit Video");
