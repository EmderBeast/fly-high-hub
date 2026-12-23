#!/usr/bin/env node
/* Fly High Hub – builds search/index.json for the global search palette (search/search.js).
   Reads the wiki data files in a vm sandbox (no npm deps):
     wiki/lib/hfh-data.js  -> window.HFH_RAW     (players, memories, coaches, bonds, collections)
     wiki/lib/tr-game.js   -> window.HFH_GTR     (German game texts, keyed by the English text)
     wiki/lib/events.js / events-old.js -> window.HFH_EVENTS / HFH_EVENTS_OLD
     wiki/lib/release.js   -> window.HFH_REL     (banners / release plan)
   Article ids follow wiki/lib/wiki.js: player-<id>, memory-<id>, coach-<id>, school-<slug(name)>, bond-<id>, collection-<id>
   with slug(s) = lower-case, every run of non [a-z0-9] -> "-", trimmed.
   Usage: node tools/search/build-index.cjs            */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");

const ROOT = path.resolve(__dirname, "..", "..");
const LIB = path.join(ROOT, "wiki", "lib");
const OUT = path.join(ROOT, "search", "index.json");

const ctx = { console };
ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
vm.createContext(ctx);
for (const f of ["hfh-data.js", "tr-game.js", "events.js", "events-old.js", "release.js"]) {
  const p = path.join(LIB, f);
  if (!fs.existsSync(p)) { console.warn("missing", f); continue; }
  vm.runInContext(fs.readFileSync(p, "utf8"), ctx, { filename: f });
}
const R = ctx.HFH_RAW || {}, GTR = ctx.HFH_GTR || {}, EV = ctx.HFH_EVENTS || { gl: [], jp: [] }, EVO = ctx.HFH_EVENTS_OLD || { gl: [], jp: [] }, REL = ctx.HFH_REL || null;

// ---- helpers mirroring wiki/lib/builder.js + wiki.js
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const gtDe = (s) => { if (s == null) return ""; const e = GTR[s]; return (e && e.de) || s; };
function cNameDe(n) {
  const t = GTR[n] && GTR[n].de; if (t) return t;
  const m = /^(.*) \(([^()]+)\)$/.exec(n);
  if (!m) return gtDe(n);
  return gtDe(m[1]) + " (" + gtDe(m[2]) + ")";
}
// "SHOYO HINATA (Practice)" -> "Shoyo Hinata (Practice)" (only all-caps words of 3+ letters)
const tc = (s) => String(s || "").replace(/\b([A-ZÄÖÜ][A-ZÄÖÜ'’-]{2,})\b/g, (w) => w.charAt(0) + w.slice(1).toLowerCase());
const fold = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const uniqWords = (arr, exclude) => {
  const ex = new Set(fold(exclude).split(/[^a-z0-9ß]+/).filter(Boolean)), seen = new Set(), out = [];
  for (const part of arr) for (const w of String(part || "").split(/\s+/)) {
    const f = fold(w).replace(/^[^a-z0-9ß぀-鿿]+|[^a-z0-9ß぀-鿿]+$/g, "");
    if (!f || ex.has(f) || seen.has(f)) continue; seen.add(f); out.push(f);
  }
  return out.join(" ");
};
const day = (s) => String(s || "").slice(0, 10);
const deD = (s) => { const [y, m, d] = day(s).split("-"); return d + "." + m + "." + y; };
const range = (s, e, de) => {
  if (!s) return "";
  if (!e || day(e) === day(s) || day(e) >= "2090") return de ? "ab " + deD(s) : "from " + day(s);
  return de ? deD(s) + " – " + deD(e) : day(s) + " – " + day(e);
};

const out = [];
const add = (o) => {
  const e = { k: o.k, de: o.de, en: o.en };
  if (o.de === o.en) delete e.en; // en falls back to de when identical (saves bytes)
  if (o.s_de) e.s_de = o.s_de;
  if (o.s_en && o.s_en !== o.s_de) e.s_en = o.s_en;
  if (o.x) e.x = o.x;
  e.h = o.h;
  if (o.img) e.img = o.img;
  out.push(e);
};

const chars = R.characters || [];
const byId = {}; chars.forEach((c) => { byId[c.id] = c; });
const relC = {}; if (REL) (REL.chars || []).forEach((c) => { relC[c.id] = c; });
const headImg = (id) => fs.existsSync(path.join(ROOT, "wiki/img/head", id + ".webp")) ? "wiki/img/head/" + id + ".webp" : undefined;
const nameEn = (id) => byId[id] ? tc(byId[id].name) : (relC[id] && relC[id].n && tc(relC[id].n.en)) || "";
const nameDe = (id) => byId[id] ? tc(cNameDe(byId[id].name)) : (relC[id] && relC[id].n && tc(relC[id].n.de || relC[id].n.en)) || "";

// ---- players
for (const c of chars) {
  const en = tc(c.name), de = tc(cNameDe(c.name));
  const base = /^(.*?)(?: \((.+)\))?$/.exec(c.name);
  const parts = base[1].split(/\s+/);
  const rev = parts.length === 2 ? parts[1] + " " + parts[0] : ""; // Japanese order: family name first
  const ja = relC[c.id] && relC[c.id].n && relC[c.id].n.ja;
  const skills = Object.values(c.skills || {}).filter((s) => s && s.name).map((s) => s.name + " " + gtDe(s.name));
  const sub = [c.rarity, c.pos, gtDe(c.school)].filter(Boolean).join(" · ");
  add({ k: "player", de, en, s_de: sub, s_en: [c.rarity, c.pos, c.school].filter(Boolean).join(" · "),
    x: uniqWords([rev, ja, (c.specialty || []).join(" "), ...skills], en + " " + de), h: "wiki/player-" + c.id, img: headImg(c.id) });
}

// ---- memories
for (const m of R.memories || []) {
  const en = tc(m.name), de = tc(gtDe(m.name));
  const im = fs.existsSync(path.join(ROOT, "wiki/img/mem", m.id + ".webp")) ? "wiki/img/mem/" + m.id + ".webp" : undefined;
  add({ k: "memory", de, en, s_de: [m.rarity, m.pos].filter(Boolean).join(" · "), x: "", h: "wiki/memory-" + m.id, img: im });
}

// ---- coaches
for (const c of R.coaches || []) {
  const im = fs.existsSync(path.join(ROOT, "wiki/img/coach", c.id + ".webp")) ? "wiki/img/coach/" + c.id + ".webp" : undefined;
  const parts = c.name.split(/\s+/);
  add({ k: "coach", de: tc(gtDe(c.name)), en: tc(c.name), s_de: "Coach · " + gtDe(c.school), s_en: "Coach · " + c.school,
    x: parts.length === 2 ? fold(parts[1] + " " + parts[0]) : "", h: "wiki/coach-" + c.id, img: im });
}

// ---- schools (same list/order as wiki.js: schools of the players)
const coachBy = {}; (R.coaches || []).forEach((c) => { coachBy[c.school] = c; });
for (const s of [...new Set(chars.map((c) => c.school).filter(Boolean))]) {
  const n = chars.filter((c) => c.school === s).length, co = coachBy[s];
  add({ k: "school", de: gtDe(s), en: s, s_de: n + " Spieler" + (co ? " · " + tc(co.name) : ""), s_en: n + " players" + (co ? " · " + tc(co.name) : ""),
    x: "high school oberschule", h: "wiki/school-" + slug(s), img: co ? "wiki/img/coach/" + co.id + ".webp" : undefined });
}

// ---- bonds (bond-<id>) and collections (collection-<id>, listed under Bonds as well)
for (const b of R.bonds || []) {
  const ids = b.chars || [];
  add({ k: "bond", de: tc(gtDe(b.name)), en: tc(b.name), s_de: ids.map(nameDe).filter(Boolean).join(", "), s_en: ids.map(nameEn).filter(Boolean).join(", "),
    x: "", h: "wiki/bond-" + b.id, img: ids[0] ? headImg(ids[0]) : undefined });
}
for (const b of [...(R.collections || []), ...(R.collectionsJp || [])]) {
  const nm = typeof b.name === "object" ? b.name : { en: b.name };
  const en = nm.en || Object.values(nm)[0], de = nm.de || en;
  if (!en) continue;
  const ids = Object.keys(b.chars || {}).map(Number);
  add({ k: "bond", de, en, s_de: "Kollektion · " + ids.map(nameDe).filter(Boolean).join(", "), s_en: "Collection · " + ids.map(nameEn).filter(Boolean).join(", "),
    x: uniqWords([nm.es, nm.fr, nm.pt], en + " " + de), h: "wiki/collection-" + b.id, img: ids[0] ? headImg(ids[0]) : undefined });
}

// ---- events: one entry per event name (latest occurrence), global first, then Japan-only names
{
  const seen = new Map();
  const take = (list, reg) => {
    for (const e of list || []) {
      if (!e || e.k === "expire" || !e.n) continue;
      const en = e.n.en || e.n.de; if (!en) continue;
      const key = fold(en);
      const prev = seen.get(key);
      if (prev && (prev.reg === "gl" && reg === "jp")) continue;
      if (prev && prev.reg === reg && prev.e.s >= e.s) continue;
      seen.set(key, { e, reg });
    }
  };
  take(EV.gl, "gl"); take(EVO.gl, "gl"); take(EV.jp, "jp"); take(EVO.jp, "jp");
  const list = [...seen.values()].sort((a, b) => (a.e.s < b.e.s ? 1 : -1));
  for (const { e, reg } of list) {
    const en = tc(e.n.en || e.n.de), de = tc(e.n.de || e.n.en);
    const ch = e.char ? [].concat(e.char).map((id) => nameEn(id) + " " + nameDe(id)) : [];
    const jp = reg === "jp" ? "JP · " : "";
    add({ k: "event", de, en, s_de: jp + range(e.s, e.e, true), s_en: jp + range(e.s, e.e, false),
      x: uniqWords([e.k, e.n.ja, ...ch], en + " " + de), h: "wiki/events" });
  }
}

// ---- banners (release plan): one entry per banner name + featured players
// banner kind labels as in wiki.js (KINDN)
const KIND = { de: { SP: "SP-Banner", UR: "UR-Banner", "UR-Auswahl": "UR-Auswahl", "SP-Auswahl": "SP-Auswahl", "UR-Wunsch": "UR-Wunsch" },
  en: { SP: "SP Banner", UR: "UR Banner", "UR-Auswahl": "UR Select", "SP-Auswahl": "SP Select", "UR-Wunsch": "UR Wish" } };
if (REL) {
  const seen = new Map();
  for (const reg of ["gl", "jp"]) for (const b of REL[reg] || []) {
    const en = (b.name && (b.name.en || b.name.ja)) || ""; if (!en) continue;
    const key = fold(en) + "|" + (b.c || []).join(",");
    const prev = seen.get(key);
    if (prev && (prev.reg === "gl" && reg === "jp")) continue;
    if (prev && prev.reg === reg && prev.b.s >= b.s) continue;
    seen.set(key, { b, reg });
  }
  const list = [...seen.values()].sort((a, b) => (a.b.s < b.b.s ? 1 : -1));
  for (const { b, reg } of list) {
    const ids = b.c || [];
    // Japan-only banners often have only a Japanese title: fall back to the featured player names
    const en = b.name.en || ids.map(nameEn).filter(Boolean).join(", ") || b.name.ja, de = b.name.de || (b.name.en ? en : ids.map(nameDe).filter(Boolean).join(", ")) || en;
    const jp = reg === "jp" ? "JP · " : "";
    add({ k: "banner", de, en,
      s_de: jp + (KIND.de[b.kind] || b.kind) + " · " + ids.map(nameDe).filter(Boolean).join(", ") + " · " + range(b.s, b.e, true),
      s_en: jp + (KIND.en[b.kind] || b.kind) + " · " + ids.map(nameEn).filter(Boolean).join(", ") + " · " + range(b.s, b.e, false),
      x: uniqWords([b.name.ja, "gacha banner"], en + " " + de), h: "wiki/banners", img: ids[0] ? headImg(ids[0]) : undefined });
  }
}

for (const e of out) if (!e.x) delete e.x;
const json = JSON.stringify(out);
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, json);
const counts = {}; out.forEach((e) => { counts[e.k] = (counts[e.k] || 0) + 1; });
console.log("wrote", path.relative(ROOT, OUT), (json.length / 1024).toFixed(1) + " KB", out.length, "entries", JSON.stringify(counts));
