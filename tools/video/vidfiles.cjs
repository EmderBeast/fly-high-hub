// Welche Videodateien gibt es? Seit 22.12.2026 liegen die Videos in Cloudflare R2 und nicht mehr im Repo; tools/video/r2.json
// führt Buch (Pfad unter wiki/vid -> [Bytes, md5]). Neue Videos liegen bis zum Umzug (tools/video/r2.cjs) noch in wiki/vid.
// Alle Werkzeuge fragen hier nach statt mit fs in wiki/vid zu suchen.
const fs = require("fs"), path = require("path");
const HUB = path.resolve(__dirname, "../.."), VID = path.join(HUB, "wiki/vid"), MAN = path.join(__dirname, "r2.json");
const IS_VID = /\.(mp4|ts|m3u8)$/;
const r2 = () => { try { return JSON.parse(fs.readFileSync(MAN, "utf8")).files; } catch (e) { return {}; } };
const files = r2();
const onDisk = (f) => fs.existsSync(path.join(VID, f));
const has = (f) => onDisk(f) || !!files[f];
const size = (f) => onDisk(f) ? fs.statSync(path.join(VID, f)).size : files[f] ? files[f][0] : 0;
// Dateinamen direkt in wiki/vid (ohne Unterordner), sortiert
const top = () => [...new Set([...(fs.existsSync(VID) ? fs.readdirSync(VID) : []), ...Object.keys(files).filter((f) => !f.includes("/"))])].sort();
// alle Videodateien, die gerade im Repo-Ordner liegen
const local = (dir = "") => fs.existsSync(path.join(VID, dir)) ? fs.readdirSync(path.join(VID, dir), { withFileTypes: true }).flatMap((e) => {
  const f = dir ? dir + "/" + e.name : e.name; return e.isDirectory() ? local(f) : IS_VID.test(f) ? [f] : []; }) : [];
function save(all) {
  const keys = Object.keys(all).sort();
  fs.writeFileSync(MAN, '{"files":{\n' + keys.map((k) => JSON.stringify(k) + ":" + JSON.stringify(all[k])).join(",\n") + "\n}}\n");
}
module.exports = { HUB, VID, MAN, r2, has, onDisk, size, top, local, save };
