// Discord-Fassungen der Hub-Videos (14.12.2026): damit die Videos direkt im Discord-Chat abspielen.
// Discord spielt nur hochgeladene Dateien sicher im Chat ab (kein HLS). Ein Bot darf ohne Server-Boost
// höchstens 10 MiB je Datei hochladen. Darum: weibliche Stimme (Standard auf der Seite), in Teile
// <= 9,5 MiB geschnitten, ohne neu zu kodieren (-c copy, Schnitt an Keyframes, also keine Qualitätsverluste).
//   node tools/discord/dcvid.cjs            -> wiki/vid/dc/<id>/<n>.mp4 + discord/videos.json
// Videos, deren -f.mp4 schon klein genug ist, bekommen keine neue Datei: der Eintrag zeigt auf die vorhandene.
// Unveränderte Videos (gleiche Quellgröße) werden übersprungen. Braucht ffmpeg/ffprobe.
// Der Bot (hfh-discord-bot, src/dcvideo.js) liest discord/videos.json von der live Seite und hängt die Teile
// an seine Beiträge im Forum hub-videos und an Chat-Antworten (Werkzeug send_video).
const fs = require("fs"), path = require("path"), os = require("os");
const { execFileSync } = require("child_process");
const HUB = path.resolve(__dirname, "../.."), VID = path.join(HUB, "wiki/vid"), OUT = path.join(VID, "dc");
const MAN = path.join(HUB, "discord/videos.json");
const LIMIT = Math.floor(9.5 * 1024 * 1024);
const run = (cmd, args) => execFileSync(cmd, args, { stdio: ["ignore", "pipe", "pipe"], maxBuffer: 64 << 20 }).toString();
const dur = (f) => +run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).trim();
const rel = (f) => path.relative(HUB, f).split(path.sep).join("/");

const old = (() => { try { return JSON.parse(fs.readFileSync(MAN, "utf8")).videos || {}; } catch { return {}; } })();
const ids = new Set();
for (const f of fs.readdirSync(VID)) {
  const st = fs.statSync(path.join(VID, f));
  if (st.isDirectory() && f !== "dc" && fs.existsSync(path.join(VID, f, "m.m3u8"))) ids.add(f);
  else if (/\.mp4$/.test(f)) ids.add(f.replace(/-f\.mp4$|\.mp4$/, ""));
}

// Quelle: weibliche Stimme bevorzugt, sonst männliche; mp4 oder HLS-Ordner
function source(id) {
  for (const v of ["f", "m"]) {
    const mp4 = path.join(VID, v === "f" ? `${id}-f.mp4` : `${id}.mp4`);
    if (fs.existsSync(mp4)) return { voice: v, mp4, sig: `${v}:${fs.statSync(mp4).size}` };
    const m3u = path.join(VID, id, `${v}.m3u8`);
    if (fs.existsSync(m3u)) {
      const txt = fs.readFileSync(m3u, "utf8"), segs = [];
      let d = 0;
      for (const line of txt.split(/\r?\n/)) {
        const m = line.match(/^#EXTINF:([\d.]+)/);
        if (m) d = +m[1];
        else if (line && !line.startsWith("#")) segs.push({ f: path.join(VID, id, line), d });
      }
      const size = segs.reduce((a, s) => a + fs.statSync(s.f).size, 0);
      return { voice: v, segs, sig: `${v}:hls:${segs.length}:${size}` };
    }
  }
  return null;
}

// Segmente (.ts) in Gruppen <= LIMIT teilen, möglichst gleich groß
function groups(segs) {
  const total = segs.reduce((a, s) => a + s.b, 0), n = Math.max(1, Math.ceil(total / (LIMIT * 0.93)));
  const target = total / n, out = [];
  let cur = [], sz = 0;
  for (const s of segs) {
    if (cur.length && (sz + s.b > LIMIT * 0.97 || (sz >= target && out.length < n - 1))) { out.push(cur); cur = []; sz = 0; }
    cur.push(s); sz += s.b;
  }
  if (cur.length) out.push(cur);
  return out;
}

function cutParts(id, src) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "dcvid-"));
  let segs = src.segs;
  if (!segs) { // mp4 erst in ~6-s-Stücke (an Keyframes) zerlegen
    run("ffmpeg", ["-v", "error", "-i", src.mp4, "-c", "copy", "-f", "segment", "-segment_time", "6", "-segment_format", "mpegts", path.join(tmp, "s%04d.ts")]);
    segs = fs.readdirSync(tmp).filter((f) => f.endsWith(".ts")).sort().map((f) => ({ f: path.join(tmp, f), d: dur(path.join(tmp, f)) }));
  }
  segs.forEach((s) => { s.b = fs.statSync(s.f).size; });
  const dir = path.join(OUT, id);
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const parts = []; let t = 0;
  const write = (g) => {
    const list = path.join(tmp, "list.txt"), out = path.join(dir, `${parts.length + 1}.mp4`);
    fs.writeFileSync(list, g.map((s) => `file '${s.f.replace(/'/g, "'\\''")}'`).join("\n"));
    run("ffmpeg", ["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", list, "-c", "copy", "-bsf:a", "aac_adtstoasc", "-movflags", "+faststart", out]);
    const b = fs.statSync(out).size;
    if (b > LIMIT && g.length > 1) { fs.rmSync(out); const h = Math.ceil(g.length / 2); write(g.slice(0, h)); write(g.slice(h)); return; }
    const d = g.reduce((a, s) => a + s.d, 0);
    parts.push({ u: rel(out), b, s: Math.round(t), e: Math.round(t + d) }); t += d;
  };
  for (const g of groups(segs)) write(g);
  fs.rmSync(tmp, { recursive: true, force: true });
  return parts;
}

const videos = {};
for (const id of [...ids].sort()) {
  const src = source(id);
  if (!src) continue;
  const o = old[id];
  if (o && o.sig === src.sig && o.parts.every((p) => fs.existsSync(path.join(HUB, p.u)))) { videos[id] = o; continue; }
  let parts;
  if (src.mp4 && fs.statSync(src.mp4).size <= LIMIT) {
    const d = dur(src.mp4);
    fs.rmSync(path.join(OUT, id), { recursive: true, force: true });
    parts = [{ u: rel(src.mp4), b: fs.statSync(src.mp4).size, s: 0, e: Math.round(d) }];
  } else parts = cutParts(id, src);
  videos[id] = { voice: src.voice, sig: src.sig, parts };
  console.log(`${id}: ${parts.length} Teil(e), ${(parts.reduce((a, p) => a + p.b, 0) / 1048576).toFixed(1)} MiB`);
}
// Teile von Videos, die es nicht mehr gibt, entfernen
if (fs.existsSync(OUT)) for (const d of fs.readdirSync(OUT)) if (!videos[d] || videos[d].parts[0].u.indexOf("/dc/") < 0) fs.rmSync(path.join(OUT, d), { recursive: true, force: true });
const same = JSON.stringify(old) === JSON.stringify(videos);
if (!same) fs.writeFileSync(MAN, JSON.stringify({ made: new Date().toISOString().slice(0, 10), limit: LIMIT, videos }, null, 1) + "\n");
console.log(`${Object.keys(videos).length} Videos in discord/videos.json`);
