// Seite auf die fertig gerenderten v3-Videos umstellen: node tools/video/v3-switch.cjs
// Für jedes Paar alt -> neu aus v3-map.json, dessen neues Video in wiki/vid liegt (mp4+f.mp4+jpg oder HLS-Ordner):
// EVVID-id + hls-Feld, SPVID, VIDALIAS (alte Links leiten weiter), client/download/index.html. Danach vid-wissen/vid-meta und tab/tabs-json laufen lassen.
const fs = require("fs"), path = require("path");
const HUB = path.resolve(__dirname, "../.."), VID = path.join(HUB, "wiki/vid");
const MAP = JSON.parse(fs.readFileSync(path.join(__dirname, "v3-map.json"), "utf8"));
const isHls = (id) => fs.existsSync(path.join(VID, id, "m.m3u8")) && fs.existsSync(path.join(VID, id, "f.m3u8"));
const done = (id) => fs.existsSync(path.join(VID, id + ".jpg")) && (isHls(id) || (fs.existsSync(path.join(VID, id + ".mp4")) && fs.existsSync(path.join(VID, id + "-f.mp4"))));
const wj = path.join(HUB, "wiki/lib/wiki.js"); let w = fs.readFileSync(wj, "utf8");
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
let n = 0; const alias = {};
for (const [o, nw] of Object.entries(MAP)) {
  if (!done(nw)) continue;
  // EVVID-Eintrag: id tauschen, hls nach neuer Datei setzen
  w = w.replace(new RegExp(`\\{ id: "${esc(o)}",([^{]*?) t: \\{`), (m, mid) => { n++; mid = mid.replace(/ hls: true,/, ""); return `{ id: "${nw}",${mid}${isHls(nw) ? " hls: true," : ""} t: {`; });
  w = w.replace(new RegExp(`(\\d+: )"${esc(o)}"`), `$1"${nw}"`);   // SPVID
  alias[o] = nw;
}
// VIDALIAS: alte ids (auch frühere Aliasse) auf die v3-Fassung
w = w.replace(/const VIDALIAS = (\{[^\n]*?\});/, (m, obj) => { const a = Function(`return ${obj}`)();
  for (const k of Object.keys(a)) if (alias[a[k]]) a[k] = alias[a[k]];
  Object.assign(a, alias); return "const VIDALIAS = " + JSON.stringify(a).replace(/":"/g, '": "').replace(/","/g, '", "').replace(/^\{/, "{ ").replace(/\}$/, " }") + ";"; });
fs.writeFileSync(wj, w);
const cd = path.join(HUB, "client/download/index.html"); let c = fs.readFileSync(cd, "utf8");
for (const [o, nw] of Object.entries(alias)) c = c.split(o + '"').join(nw + '"').split(o + ".jpg").join(nw + ".jpg");
fs.writeFileSync(cd, c);
console.log("umgestellt:", Object.keys(alias).length, "Videos, EVVID-Einträge:", n);
