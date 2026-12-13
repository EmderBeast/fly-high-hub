// Fertiges Video nachträglich in HLS-Stücke teilen (für Dateien > 24 MB, Cloudflare-Pages-Grenze 25 MiB):
// node tools/video/hls.cjs <id> [...]  -> wiki/vid/<id>/m.m3u8 + f.m3u8, die mp4 wandern nach tools/video/build/<id>/. In EVVID dann hls: true setzen.
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const HUB = path.resolve(__dirname, "../..");
for (const id of process.argv.slice(2)) for (const tag of ["m", "f"]) {
  const out = path.join(HUB, "wiki/vid", id + (tag === "f" ? "-f" : "") + ".mp4"); if (!fs.existsSync(out)) { console.log("fehlt:", out); continue; }
  const hd = path.join(HUB, "wiki/vid", id), B = path.join(__dirname, "build", id); fs.mkdirSync(hd, { recursive: true }); fs.mkdirSync(B, { recursive: true });
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", out, "-c", "copy", "-f", "hls", "-hls_time", "6", "-hls_playlist_type", "vod", "-hls_segment_filename", path.join(hd, tag + "_%03d.ts"), path.join(hd, tag + ".m3u8")], { stdio: "inherit" });
  fs.renameSync(out, path.join(B, path.basename(out))); console.log("HLS:", id, tag);
}
