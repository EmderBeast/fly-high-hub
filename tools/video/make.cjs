// Ein Video bauen: node tools/video/make.cjs <video.json> [KOKORO_DIR]
// -> wiki/vid/<id>-f.mp4 (nur Frauenstimme; Männerstimme entfernt, Emder 17.12.2026). Standbilder: STILLS=1.5,10 (nur PNGs in build/)
// PAR=4: Bilder in 4 Seiten nebeneinander rendern (schneller auf mehreren Kernen, nicht für HQ-Videos)
const fs = require("fs"), path = require("path"), { execFileSync, spawn } = require("child_process"), { pathToFileURL } = require("url");
const WIN = process.platform === "win32", PY = process.env.PYTHON || (WIN ? "python" : "python3");   // Windows: python3 ist nur der Store-Platzhalter
const HERE = __dirname, HUB = path.resolve(HERE, "../.."), [, , vj, kdir] = process.argv;
const V = JSON.parse(fs.readFileSync(vj, "utf8")), B = path.join(HERE, "build", V.id);
fs.mkdirSync(path.join(B, "a"), { recursive: true });
for (const d of ["half", "head", "mem", "ev", "ui", "photo", "mg", "vidx", "q", "skic", "coach"]) { const l = path.join(B, "a", d); if (!fs.existsSync(l)) fs.symlinkSync(path.join(HUB, "wiki/img", d), l, WIN ? "junction" : "dir"); }   // Windows: Junction braucht keine Admin-Rechte
fs.copyFileSync(path.join(HUB, "apple-touch-icon.png"), path.join(B, "a/logo.png"));
for (const f of fs.readdirSync(path.join(HERE, "fonts"))) fs.copyFileSync(path.join(HERE, "fonts", f), path.join(B, "a", f));
fs.copyFileSync(path.join(HERE, "engine.html"), path.join(B, "page.html"));
const tj = path.join(B, "timing.json");
if (!fs.existsSync(tj) || process.env.TTS) execFileSync(PY, [path.join(HERE, "tts.py"), vj, B, kdir || process.env.KOKORO_DIR || "."], { stdio: "inherit", env: { ...process.env, PYTHONUTF8: "1" } });
const T = JSON.parse(fs.readFileSync(tj, "utf8"));
// Seltenheit je Karte (Kartenrahmen/Kreis-Hintergrund im Video) + welche Karten ein Halbbild haben; vorher Prüfung (check-rar.cjs), bei Abweichung Abbruch
global.window = global; require(path.join(HUB, "wiki/lib/hfh-data.js"));
const RAR = {}, HALF = {}, QF = {}; for (const c of Object.values(HFH_RAW.characters)) { RAR[c.id] = c.rarity; HALF[c.id] = fs.existsSync(path.join(HUB, "wiki/img/half", c.id + ".webp")); QF[c.id] = fs.existsSync(path.join(HUB, "wiki/img/q", c.id + ".webp")); }   // QF: Chibi-Ganzkörperfigur aus dem Spiel (Look v3)
execFileSync(process.execPath, [path.join(HERE, "check-rar.cjs"), vj], { stdio: "inherit" });
(async () => {
  const { chromium } = require("playwright");
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  p.on("pageerror", (e) => { console.error("Seitenfehler:", e.message); process.exitCode = 1; });
  await p.addInitScript(`window.VIDEO=${JSON.stringify(V)};window.TIMING=${JSON.stringify(T)};window.RAR=${JSON.stringify(RAR)};window.HALF=${JSON.stringify(HALF)};window.QF=${JSON.stringify(QF)}`);
  await p.goto(pathToFileURL(path.join(B, "page.html")).href); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(800);
  const total = await p.evaluate(() => window.TOTAL), starts = await p.evaluate(() => TIMING.map((s) => s.start));
  if (process.env.STILLS) { for (const t of process.env.STILLS.split(",")) { await p.evaluate((t) => render(t), +t); await p.screenshot({ path: path.join(B, `still-${t}.png`) }); } await b.close(); return; }
  const FPS = V.fps || (V.hq ? 60 : 30), n = Math.ceil(total * FPS), silent = path.join(B, "silent.mp4");
  const enc = (out) => spawn("ffmpeg", ["-loglevel", "error", "-y", "-f", "image2pipe", "-framerate", String(FPS), "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", out], { stdio: ["pipe", "inherit", "inherit"] });
  const shoot = async (pg, ff, a, z) => { for (let i = a; i < z; i++) { await pg.evaluate((t) => render(t), i / FPS); const buf = await pg.screenshot({ type: "jpeg", quality: 92 }); if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r)); if (i % 300 === 0) console.log(i, "/", n); }
    ff.stdin.end(); await new Promise((r) => ff.on("close", r)); };
  // PAR=4: several pages render their part of the frames side by side (render(t) only depends on t), the parts are joined without
  // re-encoding. Not for HQ videos: their sounds (window.SFX) are collected while the frames run in order.
  const PAR = V.hq ? 1 : Math.max(1, Math.min(+process.env.PAR || 1, Math.ceil(n / FPS / 10)));
  let SFX = [];
  if (PAR === 1) { await shoot(p, enc(silent), 0, n); SFX = await p.evaluate(() => window.SFX || []); }
  else {
    const cut = (k) => Math.round(n * k / PAR), parts = [];
    await Promise.all([...Array(PAR)].map(async (_, k) => { const pg = k ? await b.newPage({ viewport: { width: 1920, height: 1080 } }) : p;
      if (k) { await pg.addInitScript(`window.VIDEO=${JSON.stringify(V)};window.TIMING=${JSON.stringify(T)};window.RAR=${JSON.stringify(RAR)};window.HALF=${JSON.stringify(HALF)};window.QF=${JSON.stringify(QF)}`);
        await pg.goto(pathToFileURL(path.join(B, "page.html")).href); await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(800); }
      parts[k] = path.join(B, `silent_${k}.mp4`); await shoot(pg, enc(parts[k]), cut(k), cut(k + 1)); }));
    fs.writeFileSync(path.join(B, "parts.txt"), parts.map((f) => `file '${f.replace(/\\/g, "/").replace(/'/g, "'\\''")}'`).join("\n"));
    execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", path.join(B, "parts.txt"), "-c", "copy", silent], { stdio: "inherit" });
    for (const f of parts) fs.unlinkSync(f);
  }
  await b.close();
  // HQ (V.hq): eigene Musik + Geräusche (music.py), Musik duckt unter der Stimme (sidechain)
  if (V.hq) { fs.writeFileSync(path.join(B, "sfx.json"), JSON.stringify(SFX)); execFileSync(PY, [path.join(HERE, "music.py"), String(total), path.join(B, "sfx.json"), B], { stdio: "inherit" }); }
  for (const tag of ["f"]) {
    const ins = [], f = [];
    T.forEach((s, i) => { ins.push("-i", path.join(B, `s${i}_${tag}.wav`)); f.push(`[${i + 1}]adelay=${Math.round(starts[i] * 1000)}:all=1[a${i}]`); });
    let fc = f.join(";") + ";" + T.map((_, i) => `[a${i}]`).join("") + `amix=inputs=${T.length}:normalize=0,loudnorm=I=-16:TP=-1.5[out]`;
    if (V.hq) { const k = T.length + 1; ins.push("-i", path.join(B, "music.wav"), "-i", path.join(B, "sfx.wav"));
      fc = f.join(";") + ";" + T.map((_, i) => `[a${i}]`).join("") + `amix=inputs=${T.length}:normalize=0,aformat=channel_layouts=stereo,asplit=2[vo][sc];` +
        `[${k}]volume=0.22[mu];[mu][sc]sidechaincompress=threshold=0.02:ratio=6:attack=40:release=600[mud];[${k + 1}]volume=0.55[fx];` +
        `[vo][mud][fx]amix=inputs=3:normalize=0,loudnorm=I=-16:TP=-1.5[out]`; }
    const out = path.join(HUB, "wiki/vid", V.id + (tag === "f" ? "-f" : "") + ".mp4");
    execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", silent, ...ins, "-filter_complex", fc, "-map", "0:v", "-map", "[out]", "-c:v", "libx264", "-crf", V.hq ? "22" : "24", "-preset", "slow", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-shortest", "-movflags", "+faststart", out], { stdio: "inherit" });
    // Cloudflare Pages nimmt höchstens 25 MiB je Datei -> größere Videos als HLS (wiki/vid/<id>/m.m3u8 bzw. f.m3u8 + 6-s-Stücke), mp4 bleibt in build/
    if (fs.statSync(out).size > 24e6 || process.env.HLS) {
      const hd = path.join(HUB, "wiki/vid", V.id); fs.mkdirSync(hd, { recursive: true });
      execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", out, "-c", "copy", "-f", "hls", "-hls_time", "6", "-hls_playlist_type", "vod", "-hls_segment_filename", path.join(hd, tag + "_%03d.ts"), path.join(hd, tag + ".m3u8")], { stdio: "inherit" });
      fs.renameSync(out, path.join(B, path.basename(out))); console.log("HLS:", hd, "(mp4 in build/)");
    }
    console.log("fertig:", out);
  }
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-ss", String(V.poster ?? 12), "-i", silent, "-frames:v", "1", "-vf", "scale=1280:-1", "-q:v", "4", path.join(HUB, "wiki/vid", V.id + ".jpg")]);
})();
