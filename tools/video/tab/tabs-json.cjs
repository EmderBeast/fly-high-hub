// discord/tabs.json für die Teilen-Links /p/<tab> (functions/p/[[path]].js), den Knopf "So funktioniert diese Seite" und den Bot.
// node tools/video/tab/tabs-json.cjs   (nach neuen Tab-Videos oder Screenshots erneut laufen lassen)
// Video je Tab = neueste wiki/vid/tab-<app>-<seite>-<datum>[-vN].mp4, Bild = wiki/img/vidx/tab-<app>_<seite>.webp (sonst Video-Vorschau).
const fs = require("fs"), path = require("path"), ROOT = path.resolve(__dirname, "../../..");
const TABS = require("./tabs.cjs"), vids = fs.readdirSync(path.join(ROOT, "wiki/vid")).filter(f => /^tab-.*\.mp4$/.test(f) && !/-f\.mp4$/.test(f)).sort();
const out = { made: new Date().toISOString().slice(0, 10), tabs: {} };
for (const t of TABS) {
  const key = "tab-" + t.id.replace("/", "-") + "-", vf = vids.filter(f => f.startsWith(key) && /^\d{4}-\d\d-\d\d/.test(f.slice(key.length))).pop();
  const vid = vf ? vf.replace(/\.mp4$/, "") : null, shot = `wiki/img/vidx/tab-${t.id.replace("/", "_")}.webp`;
  out.tabs[t.id] = { en: t.en, de: t.de, den: t.den, dde: t.dde, area: t.area, vid, img: vid && fs.existsSync(path.join(ROOT, `wiki/vid/${vid}.jpg`)) ? `wiki/vid/${vid}.jpg` : fs.existsSync(path.join(ROOT, shot)) ? shot : null };
}
fs.writeFileSync(path.join(ROOT, "discord/tabs.json"), JSON.stringify(out, null, 1) + "\n");
console.log(Object.keys(out.tabs).length, "Tabs,", Object.values(out.tabs).filter(t => t.vid).length, "mit Video");
