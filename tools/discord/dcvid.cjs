// Discord-Fassungen der Hub-Videos (14.12.2026): damit die Videos direkt im Discord-Chat abspielen.
// Discord spielt nur hochgeladene Dateien sicher im Chat ab (kein HLS). Ein Bot darf ohne Server-Boost
// höchstens 10 MiB je Datei hochladen. Darum: weibliche Stimme (Standard auf der Seite), in Teile
// <= 9,5 MiB geschnitten, ohne neu zu kodieren (-c copy, Schnitt an Keyframes, also keine Qualitätsverluste).
//   node tools/discord/dcvid.cjs            -> wiki/vid/dc/<id>/<n>.mp4 + discord/videos.json
// Videos, deren -f.mp4 schon klein genug ist, bekommen keine neue Datei: der Eintrag zeigt auf die vorhandene.
// Unveränderte Videos (gleiche Quellgröße) werden übersprungen. Braucht ffmpeg/ffprobe.
// Videos, die schon in Cloudflare R2 liegen (tools/video/r2.json, nicht mehr in wiki/vid), behalten ihren Eintrag unverändert.
// Sollen sie neu gebaut werden (z. B. neue AUDIO-Fassung): erst holen mit node tools/video/r2.cjs pull <id>.
// Der Bot (hfh-discord-bot, src/dcvideo.js) liest discord/videos.json von der live Seite und hängt die Teile
// an seine Beiträge im Forum hub-videos und an Chat-Antworten (Werkzeug send_video).
const fs = require("fs"), path = require("path"), os = require("os");
const { execFileSync } = require("child_process");
const HUB = path.resolve(__dirname, "../.."), VID = path.join(HUB, "wiki/vid"), OUT = path.join(VID, "dc");
const MAN = path.join(HUB, "discord/videos.json");
const LIMIT = Math.floor(9.5 * 1024 * 1024);
const VF = require("../video/vidfiles.cjs"), there = (p) => VF.has(p.u.replace(/^wiki\/vid\//, ""));   // auf der Platte oder in R2
const run = (cmd, args) => execFileSync(cmd, args, { stdio: ["ignore", "pipe", "pipe"], maxBuffer: 64 << 20 }).toString();
const dur = (f) => +run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).trim();
const rel = (f) => path.relative(HUB, f).split(path.sep).join("/");

// Titel für die Teil-Links /v/<id> (functions/v/[id].js): aus EVVID/SPVID in wiki/lib/wiki.js
const TITLE = (() => {
  const src = fs.readFileSync(path.join(HUB, "wiki/lib/wiki.js"), "utf8"), vm = require("vm"), out = {};
  const lit = (name) => { const m = src.match(new RegExp(`const ${name}\\s*=\\s*`)); if (!m) return null; const st = m.index + m[0].length, open = src[st], close = open === "[" ? "]" : "}";
    let d = 0, q = null; for (let i = st; i < src.length; i++) { const c = src[i]; if (q) { if (c === "\\") i++; else if (c === q) q = null; continue; }
      if (c === '"' || c === "'" || c === "`") q = c; else if (c === open) d++; else if (c === close && --d === 0) { try { return vm.runInNewContext("(" + src.slice(st, i + 1) + ")", {}); } catch { return null; } } } return null; };
  for (const v of lit("EVVID") || []) if (v.id && v.t) out[v.id] = (v.t.en || v.t.de || "").replace(/^Video: /, "");
  const sp = lit("SPVID") || {};
  if (Object.keys(sp).length) { global.window = global; require(path.join(HUB, "wiki/lib/hfh-data.js"));
    const tc = (x) => x.toLowerCase().replace(/(^|[\s\-'(])([a-z])/g, (m, a, b) => a + b.toUpperCase());
    for (const [c, id] of Object.entries(sp)) { const ch = Object.values(HFH_RAW.characters).find((x) => String(x.id) === c); if (!out[id]) out[id] = `${ch ? tc(ch.name.replace(/ \(.*$/, "")) + (/\((.+)\)/.test(ch.name) ? " (" + ch.name.match(/\((.+)\)/)[1] + ")" : "") : "SP " + c}: skills, teams and the math`; } }
  return out;
})();
const AUDIO = "st2:"; // Fassung der Discord-Dateien (Stereo-Ton); Änderung erzwingt Neubau aller Videos
const EMBED = Math.floor(24 * 1024 * 1024); // Pages: höchstens 25 MiB je Datei
// Eine einzige Datei fürs Discord-Vorschaufenster (og:video auf /v/<id>): -f.mp4, wenn klein genug, sonst neu kodiert
function fullFile(id, src, master) {
  const out = path.join(OUT, id, "full.mp4");
  if (fs.statSync(master).size <= EMBED) { fs.copyFileSync(master, out); return { u: rel(out), b: fs.statSync(out).size, w: 1920, h: 1080 }; }
  const input = src.mp4 || path.join(VID, id, `${src.voice}.m3u8`), d = dur(input);
  let kb = Math.floor((EMBED * 0.93 * 8) / d / 1000) - 48;
  for (let k = 0; k < 3; k++) {
    const [w, h, fps] = kb >= 380 ? [1280, 720, 30] : kb >= 160 ? [960, 540, 25] : [854, 480, 15];
    run("ffmpeg", ["-v", "error", "-y", "-i", input, "-vf", `scale=${w}:${h}:flags=lanczos,fps=${fps}`, "-c:v", "libx264", "-preset", "veryfast", "-tune", "stillimage",
      "-b:v", kb + "k", "-maxrate", Math.round(kb * 1.6) + "k", "-bufsize", kb * 4 + "k", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "64k", "-ac", "2", "-ar", "48000", "-movflags", "+faststart", out]);
    const b = fs.statSync(out).size;
    if (b <= EMBED) return { u: rel(out), b, w, h };
    kb = Math.floor(kb * EMBED / b * 0.95);
  }
  throw new Error(id + ": full.mp4 zu groß");
}
// Kapitel (Zeitstempel) aus dem Video-Skript tools/video/videos/<id>.json: je Szene die Überschrift (tag/big oben),
// Startzeit grob nach Textlänge geschätzt und dann auf den nächsten echten Bildwechsel (ffmpeg scene) gezogen.
function chapters(id, input, total) {
  const jf = path.join(HUB, "tools/video/videos", id + ".json");
  if (!fs.existsSync(jf)) return [];
  const V = JSON.parse(fs.readFileSync(jf, "utf8")), sc = V.scenes || [];
  const len = sc.map((x) => String(x.say || "").length + 20), sum = len.reduce((a, b) => a + b, 0) || 1;
  let acc = 0; const est = len.map((l) => { const t = (acc / sum) * total; acc += l; return t; });
  let cuts = [];
  try {
    const r = require("child_process").spawnSync("ffmpeg", ["-hide_banner", "-i", input, "-an", "-vf", "fps=4,scale=192:-2,select='gt(scene,0.2)',showinfo", "-f", "null", "-"], { maxBuffer: 64 << 20 });
    cuts = [...String(r.stderr).matchAll(/pts_time:([\d.]+)/g)].map((m) => +m[1]);
  } catch (e) {}
  const head = (x) => { const e = (x.els || []).find((e) => (e.kind === "tag" || e.kind === "big") && (e.y || 0) < 260); return e ? String(e.text || (e.lines || []).join(" ")).replace(/\s+/g, " ").trim() : null; };
  const out = []; let prev = -1;
  sc.forEach((x, i) => {
    let t = i ? est[i] : 0;
    if (i) { const c = cuts.filter((c) => c > prev + 3 && Math.abs(c - est[i]) < 25).sort((a, b) => Math.abs(a - est[i]) - Math.abs(b - est[i]))[0]; if (c != null) t = c; }
    t = Math.max(prev + 1, Math.round(t)); prev = t;
    const h = head(x);
    if (h && (!out.length || out[out.length - 1].t !== h)) out.push({ s: t, t: h.length > 70 ? h.slice(0, 68) + "…" : h });
  });
  return out;
}
const old = (() => { try { return JSON.parse(fs.readFileSync(MAN, "utf8")).videos || {}; } catch { return {}; } })();
const ids = new Set();
for (const f of fs.readdirSync(VID)) {
  if (/^tab-/.test(f)) continue;   // Tab-Erklärvideos (16.12.2026): Discord-Vorschau über /p/<tab> direkt mit <id>-f.mp4 (< 24 MiB), keine Extra-Kopien
  const st = fs.statSync(path.join(VID, f));
  if (st.isDirectory() && f !== "dc" && fs.existsSync(path.join(VID, f, "f.m3u8"))) ids.add(f);
  else if (/\.mp4$/.test(f)) ids.add(f.replace(/-f\.mp4$|\.mp4$/, ""));
}

// Quelle: Frauenstimme (einzige Stimme seit 17.12.2026); mp4 oder HLS-Ordner
function source(id) {
  for (const v of ["f"]) {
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
for (const id of [...new Set([...ids, ...Object.keys(old)])].sort()) {
  if (!ids.has(id)) { const o = old[id]; if (o.full && [...o.parts, o.full].every(there)) videos[id] = { ...o, t: TITLE[id] || o.t || id }; continue; }
  const src = source(id);
  if (!src) continue;
  src.sig = AUDIO + src.sig;
  const o = old[id];
  if (o && o.sig === src.sig && o.full && [...o.parts, o.full].every(there)) { videos[id] = { ...o, t: TITLE[id] || o.t || id }; if (!o.ch) { videos[id].ch = chapters(id, path.join(HUB, o.full.u), o.d || dur(path.join(HUB, o.full.u))); console.log(`${id}: ${videos[id].ch.length} Kapitel`); } continue; }
  // Ton für Discord: Stereo AAC-LC 48 kHz (die Seiten-Videos haben Mono-Ton; Discord-Apps spielten den teils stumm ab).
  // Bild wird nur kopiert. Aus dieser Fassung entstehen die Teile und, wenn klein genug, die Vorschau-Datei.
  const tmpM = fs.mkdtempSync(path.join(os.tmpdir(), "dcm-")), master = path.join(tmpM, "m.mp4");
  run("ffmpeg", ["-v", "error", "-y", "-i", src.mp4 || path.join(VID, id, `${src.voice}.m3u8`), "-map", "0:v:0", "-map", "0:a:0", "-c:v", "copy",
    "-c:a", "aac", "-ac", "2", "-ar", "48000", "-b:a", "128k", "-movflags", "+faststart", master]);
  let parts;
  if (fs.statSync(master).size <= LIMIT) {
    const dir = path.join(OUT, id), out = path.join(dir, "1.mp4");
    fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    fs.copyFileSync(master, out);
    parts = [{ u: rel(out), b: fs.statSync(out).size, s: 0, e: Math.round(dur(out)) }];
  } else parts = cutParts(id, { mp4: master });
  const full = parts.length === 1 ? { u: parts[0].u, b: parts[0].b, w: 1920, h: 1080 } : fullFile(id, src, master);
  fs.rmSync(tmpM, { recursive: true, force: true });
  videos[id] = { t: TITLE[id] || id, voice: src.voice, sig: src.sig, d: parts[parts.length - 1].e, parts, full };
  videos[id].ch = chapters(id, path.join(HUB, full.u), videos[id].d);
  console.log(`${id}: ${parts.length} Teil(e), ${(parts.reduce((a, p) => a + p.b, 0) / 1048576).toFixed(1)} MiB`);
}
// Teile von Videos, die es nicht mehr gibt, entfernen
if (fs.existsSync(OUT)) for (const d of fs.readdirSync(OUT)) if (!videos[d] || ![...videos[d].parts, videos[d].full].some((p) => p.u.indexOf("/dc/") >= 0)) fs.rmSync(path.join(OUT, d), { recursive: true, force: true });
const same = JSON.stringify(old) === JSON.stringify(videos);
if (!same) fs.writeFileSync(MAN, JSON.stringify({ made: new Date().toISOString().slice(0, 10), limit: LIMIT, videos }, null, 1) + "\n");
console.log(`${Object.keys(videos).length} Videos in discord/videos.json`);
