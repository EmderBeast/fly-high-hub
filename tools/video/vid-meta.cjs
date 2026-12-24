// Video-Metadaten für Filter/Sortierung der Videoseiten (Emder 14.12.2026: "sortieren nach cc, peak, global, jp, länge, neuste ... auch nach schulen").
// Liest alle Videos der Seite (EVVID + SPVID in wiki/lib/wiki.js) und schreibt wiki/lib/vidmeta.js:
//   window.HFH_VIDMETA = { "<id>": { len: Sekunden, d: "YYYY-MM-DD", sch: ["Nekoma", ...], reg: "gl"|"jp"|"" } }
//   len  = Länge der Männer-Fassung (ffprobe mp4, bei HLS Summe der #EXTINF in m.m3u8)
//   d    = Datum aus der id (…-2026-12-13), sonst das aus dem letzten Lauf, sonst erster Commit des Vorschaubilds wiki/vid/<id>.jpg
//   sch  = Schulen aller Karten im Video (card/court-Token/Foto-Ids aus tools/video/videos/<id>.json), häufigste zuerst
//   reg  = EVVID reg, sonst aus der id (-global-/-gl- bzw. -jp-), SP-Karten ohne Global-Banner = jp; leer = beide Server
//   fix  = Berichtigung aus korrekturen.json {d, en, de, es, fr, pt}, nur bei Videos mit einer falschen Angabe; die Seite zeigt sie über dem Video
// Aufruf: node tools/video/vid-meta.cjs   (läuft auch am Ende von vid-wissen.cjs, damit neue Videos automatisch drin sind)
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const HUB = path.resolve(__dirname, "../.."), WK = path.join(HUB, "wiki/lib/wiki.js"), VID = path.join(HUB, "wiki/vid");
global.window = global; require(path.join(HUB, "wiki/lib/hfh-data.js")); require(path.join(HUB, "wiki/lib/release.js"));
const SCH = {}; for (const c of Object.values(HFH_RAW.characters)) SCH[c.id] = c.school;
const GL = new Set(HFH_REL.gl.flatMap((b) => b.c));
const wk = fs.readFileSync(WK, "utf8");
const list = [];
for (const m of wk.matchAll(/\{ id: "([\w.-]+)", page: "[\w:-]+"([^{}]*?)t: \{/g)) list.push({ id: m[1], reg: (m[2].match(/reg: "(\w+)"/) || [])[1] || "" });
const sp = wk.match(/const SPVID = (\{[^}]*\})/);
if (sp) for (const [c, id] of Object.entries(new Function("return " + sp[1])())) list.push({ id, char: +c });
const jsonOf = (id) => [id, id.replace(/-v\d+$/, ""), id + "-v2"].map((x) => path.join(__dirname, "videos", x + ".json")).find((f) => fs.existsSync(f));
const { has, onDisk } = require("./vidfiles.cjs");
// Länge der Videos, die schon in R2 liegen: aus dem letzten Lauf (vidmeta.js), neu gemessen wird nur, was in wiki/vid liegt
const OLD = (() => { try { const w = {}; new Function("window", fs.readFileSync(path.join(HUB, "wiki/lib/vidmeta.js"), "utf8"))(w); return w.HFH_VIDMETA || {}; } catch (e) { return {}; } })();
const lenOf = (id) => {
  if (![id + "/f.m3u8", id + "-f.mp4"].some(onDisk) && [id + "/f.m3u8", id + "-f.mp4"].some(has)) return (OLD[id] || {}).len || 0;
  const hls = path.join(VID, id, "f.m3u8");
  if (fs.existsSync(hls)) return Math.round([...fs.readFileSync(hls, "utf8").matchAll(/#EXTINF:([\d.]+)/g)].reduce((a, m) => a + +m[1], 0));
  const mp4 = path.join(VID, id + "-f.mp4"); if (!fs.existsSync(mp4)) return 0;
  try { return Math.round(+execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", mp4]).toString().trim()); } catch (e) { return 0; }
};
// Ein flacher Klon kennt nur die letzten Commits und nennt für ältere Videos ein zu spätes Datum: Dort gilt das vom letzten Lauf
const SHALLOW = (() => { try { return execFileSync("git", ["rev-parse", "--is-shallow-repository"], { cwd: HUB }).toString().trim() !== "false"; } catch (e) { return true; } })();
const dateOf = (id) => {
  const m = id.match(/(\d{4}-\d{2}-\d{2})/), old = (OLD[id] || {}).d; if (m) return m[1];
  if (SHALLOW && old) return old;
  try { const d = execFileSync("git", ["log", "--diff-filter=A", "--format=%cs", "-1", "--", `wiki/vid/${id}.jpg`], { cwd: HUB }).toString().trim(); if (d) return d; } catch (e) {}
  return old || new Date().toISOString().slice(0, 10);   // Das Vorschaubild ist noch nicht im Repo: neu von heute
};
const FIX = JSON.parse(fs.readFileSync(path.join(__dirname, "korrekturen.json"), "utf8")), gone = Object.keys(FIX).filter((k) => !list.some((v) => v.id === k));
if (gone.length) throw new Error("korrekturen.json: kein Video auf der Seite mit der id " + gone.join(", ") + " (neue Fassung? dann prüfen, ob sie noch falsch ist)");
const out = {};
for (const v of list) {
  const f = jsonOf(v.id), cnt = {};
  if (f) { const V = JSON.parse(fs.readFileSync(f, "utf8"));
    const add = (id) => { const s = SCH[+id]; if (s) cnt[s] = (cnt[s] || 0) + 1; };
    for (const s of V.scenes) for (const e of s.els || []) { if (e.id) add(e.id); const sm = /(?:half|head)\/(\d+)/.exec(e.src || ""); if (sm) add(sm[1]); for (const t of e.tokens || []) add(t.id); for (const st of e.steps || []) for (const t of st.tokens || []) add(t.id); } }
  if (v.char) { const s = SCH[v.char]; if (s) cnt[s] = (cnt[s] || 0) + 1000; }
  let reg = v.reg; if (!reg) reg = /(^|-)(global|gl)(-|$)/.test(v.id) ? "gl" : /-jp(-|$)/.test(v.id) ? "jp" : v.char && !GL.has(v.char) ? "jp" : "";
  out[v.id] = { len: lenOf(v.id), d: dateOf(v.id), sch: Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]), reg, ...(FIX[v.id] && { fix: FIX[v.id] }) };
}
fs.writeFileSync(path.join(HUB, "wiki/lib/vidmeta.js"), "// erzeugt von tools/video/vid-meta.cjs, nicht von Hand ändern\nwindow.HFH_VIDMETA = " + JSON.stringify(out) + ";\n");
console.log(`vidmeta.js: ${list.length} Videos, ohne Länge: ${Object.entries(out).filter(([, x]) => !x.len).map(([k]) => k).join(", ") || "keins"}`);
