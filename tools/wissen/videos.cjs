// Videos des Hubs für die Suche von Web-Chat und Discord-Bot (12.12.2026, Emder: "der Bot soll das Wissen aus den Videos auch haben und Fragen dazu
// beantworten"). Je Video, das auf der Seite steht (EVVID + SPVID in wiki/lib/wiki.js), der ganze Sprechtext und alle Zahlen im Bild.
// Seit 23.12.2026 Teil von tools/wissen/build.cjs, vorher tools/video/vid-wissen.cjs -> chat-api/vidwissen.json von Hand.
// Die Suche zeigt je Eintrag höchstens etwa 5000 Zeichen. Bei 19 langen Videos hat der Bot deshalb 43 % aller Videotexte nie gesehen. Lange Videos
// werden darum an den Szenen in Teile geschnitten: jeder Teil hat seine Themen im Titel und den Link an die richtige Stelle (Kapitel aus
// discord/videos.json). chat-api/hub.js zeigt höchstens zwei Teile desselben Videos (Feld grp).
"use strict";
const fs = require("fs"), path = require("path");
const SITE = "https://fly-high-hub.pages.dev", PART = 3300;
const MONTH = "January February March April May June July August September October November December".split(" ");
const KW = { "mg-guide": ["match guess", "who wins", "counter", "mood", "buff"], gacha: ["gacha", "pity", "pulls", "odds", "rates", "diamonds", "wish banner"], f2p: ["free to play", "f2p", "diamonds", "income", "save"],
  beginner: ["beginner", "new player", "start", "guide", "rarity", "resonance"], "skills-": ["skills", "ultimate", "every card", "school"], lineup: ["lineup", "libero", "diagonal", "oikawa", "inspired", "substitution", "mistake"],
  viewer: ["lineup", "libero", "rating", "rate my team", "oikawa", "kunimi"], skilltext: ["skill text", "bench", "on the court", "table", "wrong"], "jp-only": ["japan only", "jp only", "sakusa", "komori", "aran", "sugawara"],
  files: ["game files", "datamine", "hidden", "kuroo flag", "maintain"], "peak-tier": ["peak", "tier list", "meta", "attack", "defense"], "cc-guide": ["club contest", "boss", "rotation", "stages", "counter"],
  "cc-budget": ["budget", "cheap", "alternative", "replacement", "must have"], "global-6m": ["next six months", "upcoming", "release", "save for"], "sp-worth": ["worth it", "pull or skip", "should i pull"] };
const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

module.exports = (HUB) => {
  const read = (...p) => fs.readFileSync(path.join(HUB, ...p), "utf8"), wk = read("wiki/lib/wiki.js");
  const DC = JSON.parse(read("discord/videos.json")).videos, W = {};
  new Function("window", read("wiki/lib/vidmeta.js"))(W);
  const names = (() => { const w = {}; new Function("window", read("wiki/lib/hfh-data.js"))(w); return new Map(w.HFH_RAW.characters.map((c) => [c.id, `${c.name.replace(/\b([A-Z])([A-Z']+)\b/g, (m, a, b) => a + b.toLowerCase())} (${c.rarity})`.replace(") (", ", ")])); })();
  // Was ein Video falsch sagt (tools/video/korrekturen.json, im Wiki steht dieselbe Zeile über dem Video). Ohne sie nennt der Bot die Zahl aus dem
  // Video, sobald die Suche nur diesen Eintrag findet (24.12.2026: 775 statt 125 Diamanten je Character Event)
  const FIX = JSON.parse(read("tools/video/korrekturen.json"));
  const day = (d) => `${+d.slice(8)} ${MONTH[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}`;

  const list = [];
  for (const m of wk.matchAll(/\{ id: "([\w.-]+)", page: "([\w-]+)"(?:, mode: ("\w+"|\[[^\]]*\]))?(?:, cat: "\w+")?(?:, hls: true)?(?:, reg: "(\w+)")?(?:, until: "([\d-]+)")?/g)) { const mode = m[3] ? JSON.parse(m[3]) : null; list.push({ id: m[1], page: mode ? ([].concat(mode)[0] === "cc" ? "ccvideos" : "peakvideos") : m[2], reg: m[4], until: m[5] }); }
  const sp = wk.match(/const SPVID = (\{[^}]*\})/);
  if (sp) for (const [c, id] of Object.entries(new Function("return " + sp[1])())) list.push({ id, page: "player", char: +c });

  const chunks = [];
  for (const v of list) {
    const f = path.join(HUB, "tools/video/videos", v.id + ".json");
    if (!fs.existsSync(f)) { console.error("Video ohne Skript, fehlt im Wissen: " + v.id); continue; }
    const V = JSON.parse(fs.readFileSync(f, "utf8"));
    const url = SITE + "/v/" + v.id; // Teil-Link (functions/v/[id].js): spielt in Discord & Co. direkt im Chat, öffnet sonst die Videoseite; ?t=98 springt an die Stelle
    const where = (v.char ? `on the wiki page of ${V.title}` : v.page === "ccvideos" ? "on the page CC videos" : v.page === "peakvideos" ? "on the page Peak videos" : v.page === "clubcontest" ? "on the wiki page Club Contest" : v.page === "home" ? "on the wiki home page" : v.page === "videos" ? "on the wiki page Videos" : `on the wiki page Events${v.reg === "gl" ? " (Global)" : ""}`) + (v.page === "videos" ? "" : " and on the wiki page Videos (all videos)");
    const chip = (e) => (e.kind === "chip" ? `${e.head}: ${e.text}` : e.text);
    const tag = (s) => ((s.els || []).find((e) => e.kind === "tag") || {}).text || "";
    // Simulator-Stand: aus meta, der id oder der ersten Bildzeile ("CC simulator 4.63.298 · long version")
    const ver = (V.meta && V.meta.ver) || (`${v.id} ${tag(V.scenes[0])}`.match(/\b4\.\d+\.\d+/) || [])[0], d = (W.HFH_VIDMETA[v.id] || {}).d;
    const made = [d && `made on ${day(d)}`, ver && `with simulator ${ver}`].filter(Boolean).join(" ");
    const old = "Lineups, ranks and numbers are from that day (simulator averages, real matches vary): where another entry says something else, the other entry is right.";
    const keys = ["video", "videos", "clip", "explained", "youtube", V.title.toLowerCase(), v.id.replace(/[-.]/g, " ")];
    if (v.char) keys.push("sp", "skills", "resonance", "bond", "memory", "release", "global date");
    if (v.page === "ccvideos" || v.page === "clubcontest") keys.push("cc", "club contest", "best team", "best teams", "math", "why", "alternative", "replacement");
    if (v.page === "peakvideos") keys.push("peak", "peak challenge", "pvp", "attack", "defense", "tier list", "best team");
    if (/matchguess/.test(v.id)) keys.push("match guess", "prediction", "who wins");
    if (/roadmap/.test(v.id)) keys.push("roadmap", "upcoming", "events", "next banners", "global schedule");
    for (const [k, w] of Object.entries(KW)) if (v.id.startsWith(k)) keys.push(...w);
    const fix = FIX[v.id] ? `\nCorrected on ${day(FIX[v.id].d)}, this beats the script: ${FIX[v.id].en}` : ""; // steht auch in jedem weiteren Teil
    const head = `Video "${V.title}" on Fly High Hub, ${where}: ${url} (English, female voice, by Emder's Fly High Hub${made ? `, ${made}` : ""}${v.until ? `, shown until ${v.until}` : ""}). ${old}${fix}`;
    const base = { kind: "video", id: v.id, title: `Hub video: ${V.title}`, keys: keys.join(" ") };

    // Die Reihe "Every card's skills" liest nur die Skilltexte vor. Die stehen genauer (mit allen Stufen und Korrekturen) beim Spieler
    if (v.id.startsWith("skills-")) {
      const who = [...new Set(V.scenes.flatMap((s) => s.els || []).filter((e) => e.kind === "card").map((e) => names.get(e.id) || e.name))];
      chunks.push({ ...base, text: `${head}\nIt reads out the four skill names and the ultimate of each of these cards: ${who.join(", ")}.\nFor the skills with all values search the name of the card.` });
      continue;
    }

    // Szenen mit Thema und Anfang (Kapitel in derselben Reihenfolge, gleiche Überschriften hintereinander sind ein Kapitel)
    const ch = (DC[v.id] || {}).ch || []; let k = -1, at = 0;
    const scenes = V.scenes.map((s, i) => {
      const t = tag(s), next = ch[k + 1];
      if (next && (i === 0 || (t && next.t.replace(/…$/, "") === t.slice(0, next.t.replace(/…$/, "").length)))) { k++; at = next.s; }
      return { say: s.say, shown: (s.els || []).filter((e) => e.kind === "chip" || e.kind === "stamp").map(chip), topic: i ? t : "Intro", at };
    });
    const size = (l) => l.reduce((n, s) => n + s.say.length + s.shown.join("; ").length + 3, 0), total = size(scenes);
    const body = (l) => `Script: ${l.map((s) => s.say).join(" ")}\nOn screen: ${l.flatMap((s) => s.shown).join("; ")}`;
    const n = total + head.length <= 5000 ? 1 : Math.ceil(total / PART);
    if (n === 1) { chunks.push({ ...base, max: 5000, text: `${head}\n${body(scenes)}` }); continue; }
    // möglichst gleich lange Teile; ein Thema, das über mehrere Szenen geht, wird nur getrennt, wenn es allein zu lang ist
    const parts = [[]];
    for (const [i, s] of scenes.entries()) {
      const cur = parts[parts.length - 1], len = size(cur), same = i && s.topic === scenes[i - 1].topic;
      if (cur.length && len + size([s]) / 2 > (same ? PART * 1.15 : total / n)) parts.push([]);
      parts[parts.length - 1].push(s);
    }
    // Der Schluss (Adresse der Seite) lohnt keinen eigenen Teil
    if (size(parts.at(-1)) < 1200) { const l = parts.pop(); parts.at(-1).push(...l); }
    const topics = (l) => [...new Set(l.map((s) => s.topic).filter(Boolean))];
    const short = (t, len) => { let s = ""; for (const x of t) { if ((s + x).length > len) return s + "…"; s += (s ? ", " : "") + x; } return s; };
    parts.forEach((l, i) => {
      const from = l[0].at, link = from ? `${url}?t=${from}` : url, tp = topics(l), name = `part ${i + 1} of ${parts.length}`;
      const text = i === 0
        ? `${head}\nThe video in ${parts.length} parts: ${parts.map((q, j) => `${j + 1}${q[0].at ? ` (from ${clock(q[0].at)})` : ""} ${short(topics(q), 110)}`).join("; ")}.\nPart 1. ${body(l)}`
        : `Video "${V.title}", ${name}${from ? `, from ${clock(from)}` : ""}: ${link} (${made}). ${old}${fix}\n${body(l)}`;
      chunks.push({ ...base, kind: i ? "video-part" : "video", grp: v.id, max: 6000,
        title: `Hub video: ${V.title} · ${name}: ${short(tp, 130)}`,
        keys: i ? `video part ${V.title.toLowerCase()} ${tp.join(" ").toLowerCase()}` : `${base.keys} ${tp.join(" ").toLowerCase()}`, text });
    });
  }
  return { chunks };
};
