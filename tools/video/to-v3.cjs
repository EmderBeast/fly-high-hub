// Bestehende Videos in den Look v3 übernehmen: node tools/video/to-v3.cjs [id ...]  (ohne ids: alle aktuellen aus wiki/lib/vidmeta.js)
// Schreibt videos/<id ohne -vN>-v3.json: style v3, Fokus in Szenen mit mehreren Chips ohne Feld, Wischer nur bei Titel/Outro (Szenen mit "big").
const fs = require("fs"), path = require("path");
const HERE = __dirname, HUB = path.resolve(HERE, "../..");
global.window = global; require(path.join(HUB, "wiki/lib/vidmeta.js"));
const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(window.HFH_VIDMETA);
const out = [];
for (const id of ids) {
  if (/-v3$/.test(id)) continue;
  const f = path.join(HERE, "videos", id + ".json"); if (!fs.existsSync(f)) { console.error("fehlt:", id); continue; }
  const V = JSON.parse(fs.readFileSync(f, "utf8")), nid = id.replace(/-v\d+$/, "").replace(/-hq$/, "") + (/-hq$/.test(id) ? "-hq" : "") + "-v3";
  V.id = nid; V.style = "v3"; V.from = id;
  V.scenes.forEach((s, i) => { const els = s.els || [], chips = els.filter((e) => e.kind === "chip").length;
    if (chips >= 3 && !els.some((e) => e.kind === "court" || e.kind === "timeline")) s.focus = true;
    if (i > 0 && els.some((e) => e.kind === "big")) s.chapter = true; });
  fs.writeFileSync(path.join(HERE, "videos", nid + ".json"), JSON.stringify(V, null, 1)); out.push([id, nid]);
}
fs.writeFileSync(path.join(HERE, "v3-map.json"), JSON.stringify(Object.fromEntries(out), null, 1));
console.log(out.length, "Videos -> v3");
