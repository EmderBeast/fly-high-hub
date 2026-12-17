// Video-Wissen für Web-Chat und Discord-Bot (12.12.2026, Emder: "der Bot soll das Wissen aus den Videos auch haben und Fragen dazu beantworten").
// Liest alle Videos, die auf der Seite stehen (EVVID + SPVID in wiki/lib/wiki.js), und baut je Video einen search_wiki-Eintrag (kind "video")
// mit dem ganzen Sprechtext und allen Zahlen, die im Bild stehen.
// Aufruf: node tools/video/vid-wissen.cjs [Bot-Ordner]
//   -> chat-api/vidwissen.json + Tausch in chat-api/daten.js (Web-Chat)
//   -> mit Bot-Ordner zusätzlich <Bot>/wissen-hub/videos.json (Discord-Bot, danach deploy\hochladen.bat)
// Neue Videos: nach dem Eintrag in wiki.js einfach erneut laufen lassen.
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..", ".."), SITE = "https://fly-high-hub.pages.dev";
// SP-Videos auf der Seite = alle fertig gerenderten wiki/vid/sp-<karte>-<version>(-f).mp4 (neueste Version je Karte) -> SPVID in wiki.js
const WK = path.join(ROOT, "wiki/lib/wiki.js"), VID = path.join(ROOT, "wiki/vid");
const spv = {};
for (const f of fs.readdirSync(VID).sort()) { const m = f.match(/^(sp-(\d+)-([\d.-]+))-f\.mp4$/);
  if (m && fs.existsSync(path.join(VID, m[1] + ".mp4")) && fs.existsSync(path.join(VID, m[1] + ".jpg"))) spv[m[2]] = m[1]; }
let wk = fs.readFileSync(WK, "utf8");
const spLine = "const SPVID = " + JSON.stringify(spv).replace(/"(\d+)":/g, "$1: ").replace(/,/g, ", ").replace(/^\{/, "{ ").replace(/\}$/, " }") + ";";
if (!/const SPVID = \{[^}]*\};/.test(wk)) { console.error("SPVID nicht in wiki.js gefunden"); process.exit(1); }
wk = wk.replace(/const SPVID = \{[^}]*\};/, spLine); fs.writeFileSync(WK, wk);
const list = [];
for (const m of wk.matchAll(/\{ id: "([\w.-]+)", page: "([\w-]+)"(?:, mode: ("\w+"|\[[^\]]*\]))?(?:, cat: "\w+")?(?:, hls: true)?(?:, reg: "(\w+)")?(?:, until: "([\d-]+)")?/g)) { const mode = m[3] ? JSON.parse(m[3]) : null; list.push({ id: m[1], page: mode ? ([].concat(mode)[0] === "cc" ? "ccvideos" : "peakvideos") : m[2], reg: m[4], until: m[5] }); }
const sp = wk.match(/const SPVID = (\{[^}]*\})/);
if (sp) for (const [c, id] of Object.entries(new Function("return " + sp[1])())) list.push({ id, page: "player", char: +c });
const PAGE = { ccvideos: "/#cc-videos", peakvideos: "/#peak-videos", events: "/#wiki/events", clubcontest: "/#wiki/club-contest", videos: "/#wiki/videos", home: "/#wiki/home" };
const chunks = [];
for (const v of list) {
  const f = path.join(__dirname, "videos", v.id + ".json");
  if (!fs.existsSync(f)) { console.error("fehlt: " + f); continue; }
  const V = JSON.parse(fs.readFileSync(f, "utf8"));
  const url = SITE + "/v/" + v.id; // Teil-Link (functions/v/[id].js): spielt in Discord & Co. direkt im Chat, öffnet sonst die Videoseite
  const where = (v.char ? `on the wiki page of ${V.title}` : v.page === "ccvideos" ? "on the page CC videos" : v.page === "peakvideos" ? "on the page Peak videos" : v.page === "clubcontest" ? "on the wiki page Club Contest" : v.page === "home" ? "on the wiki home page" : v.page === "videos" ? "on the wiki page Videos" : `on the wiki page Events${v.reg === "gl" ? " (Global)" : ""}`) + (v.page === "videos" ? "" : " and on the wiki page Videos (all videos)");
  const say = V.scenes.map((s) => s.say).join(" ");
  const shown = V.scenes.flatMap((s) => s.els).filter((e) => e.kind === "chip" || e.kind === "stamp")
    .map((e) => e.kind === "chip" ? `${e.head}: ${e.text}` : e.text).join("; ");
  const keys = ["video", "videos", "clip", "explained", "youtube", V.title.toLowerCase(), v.id.replace(/[-.]/g, " ")];
  if (v.char) keys.push("sp", "skills", "resonance", "bond", "memory", "release", "global date");
  if (v.page === "ccvideos") keys.push("cc", "club contest", "best team", "best teams", "math", "why", "alternative", "replacement");
  if (v.page === "peakvideos") keys.push("peak", "peak challenge", "pvp", "attack", "defense", "tier list", "best team");
  if (v.page === "clubcontest") keys.push("cc", "club contest", "best team", "best teams", "math", "why", "alternative", "replacement");
  if (/matchguess/.test(v.id)) keys.push("match guess", "prediction", "who wins");
  if (/roadmap/.test(v.id)) keys.push("roadmap", "upcoming", "events", "next banners", "global schedule");
  const KW = { "mg-guide": ["match guess", "who wins", "counter", "mood", "buff"], gacha: ["gacha", "pity", "pulls", "odds", "rates", "diamonds", "wish banner"], f2p: ["free to play", "f2p", "diamonds", "income", "save"],
    beginner: ["beginner", "new player", "start", "guide", "rarity", "resonance"], "skills-": ["skills", "ultimate", "every card", "school"], lineup: ["lineup", "libero", "diagonal", "oikawa", "inspired", "substitution", "mistake"],
    viewer: ["lineup", "libero", "rating", "rate my team", "oikawa", "kunimi"], skilltext: ["skill text", "bench", "on the court", "table", "wrong"], "jp-only": ["japan only", "jp only", "sakusa", "komori", "aran", "sugawara"],
    files: ["game files", "datamine", "hidden", "kuroo flag", "maintain"], "peak-tier": ["peak", "tier list", "meta", "attack", "defense"], "cc-guide": ["club contest", "boss", "rotation", "stages", "counter"],
    "cc-budget": ["budget", "cheap", "alternative", "replacement", "must have"], "global-6m": ["next six months", "upcoming", "release", "save for"], "sp-worth": ["worth it", "pull or skip", "should i pull"] };
  for (const [k, w] of Object.entries(KW)) if (v.id.startsWith(k)) keys.push(...w);
  chunks.push({
    kind: "video", id: v.id, max: 5000,
    title: `Hub video: ${V.title}`,
    keys: keys.join(" "),
    text: `Video "${V.title}" on Fly High Hub, ${where}: ${url} (English voice, male or female; made by Emder's Fly High Hub with the game tables and the CC simulator${(V.meta && V.meta.ver) || (v.id.match(/\d+\.\d+\.\d+/) || [])[0] ? " " + ((V.meta && V.meta.ver) || v.id.match(/\d+\.\d+\.\d+/)[0]) : ""}${v.until ? `; shown until ${v.until}` : ""}). Numbers are simulator averages, real matches vary.\nFull script: ${say}\nOn screen: ${shown}`,
  });
}
const out = { made: new Date().toISOString().slice(0, 10), chunks };
const js = JSON.stringify(out, null, 1);
if (/\bE[m]re\b/.test(js)) { console.error("Abbruch: echter Name in den Daten."); process.exit(1); }
fs.writeFileSync(path.join(ROOT, "chat-api", "vidwissen.json"), js);
// Web-Chat: in chat-api/daten.js tauschen
const dfile = path.join(ROOT, "chat-api", "daten.js"), src = fs.readFileSync(dfile, "utf8");
const m = src.match(/^([\s\S]*?export default JSON\.parse\()("[\s\S]*")(\);\s*)$/);
if (!m) { console.error("daten.js: Format nicht erkannt"); process.exit(1); }
const H = JSON.parse(JSON.parse(m[2]));
H.chunks = H.chunks.filter((c) => c.kind !== "video").concat(chunks);
fs.writeFileSync(dfile, m[1] + JSON.stringify(JSON.stringify(H)) + m[3]);
// Discord-Bot
if (process.argv[2]) { const p = path.join(process.argv[2], "wissen-hub", "videos.json"); fs.writeFileSync(p, js); console.log("Bot: " + p); }
console.log(`${chunks.length} Videos im Chat-Wissen`);

// Filter-/Sortier-Daten der Videoseiten (Länge, Datum, Schulen, Server) gleich mit erneuern
require("child_process").execFileSync(process.execPath, [require("path").join(__dirname, "vid-meta.cjs")], { stdio: "inherit" });
