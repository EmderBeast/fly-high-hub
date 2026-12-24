#!/usr/bin/env node
// Baut die festen Seiten des Hubs: /players/…, /memories/…, /bonds/…, /schools/…, /banners/…, /coaches/, /collections/, /tier-list/…, /best-teams/, /release-plan/, /codes/,
// /exercising/, /club-contest/ und dazu sitemap.xml, _redirects, search/seiten.json und hub/pages.css. Anleitung: tools/seiten/LIESMICH.md
//   node tools/seiten/build.cjs            schreibt, was sich geändert hat
//   node tools/seiten/build.cjs --check    schreibt nichts und meldet, was veraltet ist (Ende mit 1)
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const HUB = path.join(__dirname, "..", ".."), CHECK = process.argv.includes("--check");
const rd = (f) => fs.readFileSync(path.join(HUB, f), "utf8"), has = (f) => fs.existsSync(path.join(HUB, f)), hash = (s) => crypto.createHash("sha256").update(s).digest("hex").slice(0, 10);
const H = require("./html.cjs"), { SITE, DIR, esc, slug } = H;
const X = require("./daten.cjs")(HUB);

// ---------- Adressen: einmal vergeben, bleiben sie für immer (slugs.json), auch wenn ein Name später anders übersetzt wird ----------
const SLUGS = JSON.parse(rd("tools/seiten/slugs.json")), slugs = JSON.parse(JSON.stringify(SLUGS));
const bannerKey = (b) => { const r = [...b.runs.jp.map((x) => ["jp", x]), ...b.runs.gl.map((x) => ["gl", x])].sort((a, c) => (a[1].s < c[1].s ? -1 : a[1].s > c[1].s ? 1 : 0))[0]; return r[0] + r[1].id; };
const KEY = { player: (p) => String(p.id), memory: (m) => String(m.id), bond: (b) => String(b.id), school: (s) => s.name, banner: bannerKey };
const ITEMS = { player: X.players, memory: X.memories, bond: X.bonds, school: X.schools, banner: X.banners };
// Gleicher Name: erst die Fassungen der Karten anhängen (the-freak-quick-jazz), sonst die Nachnamen (sakura-hinata-kozume), zur Not die Nummer
const bondNames = (b) => { const ps = b.chars.map((id) => X.P.get(id)), v = slug([...new Set(ps.map((p) => p.variant).filter(Boolean))].join(" ")); return { v, l: slug(ps.map((p) => p.short.split(" ").pop()).join(" ")) }; };
for (const [k, items] of Object.entries(ITEMS)) {
  const used = new Set(Object.values((slugs[k] = slugs[k] || {})));
  for (const x of items) {
    const key = KEY[k](x); if (slugs[k][key]) continue;
    const base = slug(x.name), twins = items.filter((y) => slug(y.name) === base); let cand = [base];
    if (twins.length > 1) { const n = k === "bond" ? bondNames(x) : { v: "", l: "" }, vs = twins.map((y) => (k === "bond" ? bondNames(y).v : "")); cand = [vs.filter((v) => v === n.v).length === 1 && n.v !== base ? (n.v ? `${base}-${n.v}` : base) : n.l ? `${base}-${n.l}` : base, `${base}-${n.v}-${n.l}`]; }
    const s = [...cand, `${base}-${slug(key)}`].map((c) => c.replace(/-+$/, "")).find((c) => c && !used.has(c));
    used.add(s); slugs[k][key] = s;
  }
}
const find = (o) => (o.name && ITEMS[o.kind].includes(o) ? o : ITEMS[o.kind].find((x) => x === o || x.name === o.id || x.id === o.id));
const url = (o) => { const x = find(o); if (!x) throw new Error(`keine Seite für ${o.kind} ${o.id}`); return `/${DIR[o.kind]}/${slugs[o.kind][KEY[o.kind](x)]}/`; };

// ---------- Vorschaubilder: img/og/<Art>/<Name>.jpg aus tools/seiten/bilder.cjs, sonst das Bild aus dem Spiel ----------
X.og = (kind, id, alt, fall) => {
  const x = ITEMS[{ memories: "memory", bonds: "bond", schools: "school", banners: "banner" }[kind]], s = x ? url({ kind: { memories: "memory", bonds: "bond", schools: "school", banners: "banner" }[kind], id }).split("/")[2] : id, f = `img/og/${kind}/${s}.jpg`;
  if (has(f)) return { url: `/${f}?v=${hash(fs.readFileSync(path.join(HUB, f)))}`, w: 1200, h: 630, alt };
  return fall ? { ...fall, alt } : null;
};
// ---------- Chancen und Belohnungen eines Banners, aus demselben Text wie Bot und Web-Chat ----------
X.gacha = (types) => {
  const L = X.gachaText.split("\n"), sorts = ["SP", "UR"].filter((t) => types.includes(`${t} banner`)); if (!sorts.length) return "";
  const line = (re) => { const l = L.find((x) => re.test(x)); if (!l) throw new Error("Gacha-Text ohne " + re); return l; }, end = L.findIndex((l) => /^SSR wish banner/.test(l));
  const cop = L.slice(0, end).map((l) => l.match(/^- (?:(SP|UR), )?(\d) cop(?:y|ies): (\d+) pulls for half of all players, (\d+) to be 90 % sure \(([\d,]+) diamonds\), (\d+) at the very worst \(([\d,]+)\)/)).filter(Boolean).filter((m) => !m[1] || sorts.includes(m[1]));
  if (cop.length < 5) throw new Error("Gacha-Text: Zeilen mit den Kopien nicht erkannt");
  const rew = (t) => line(new RegExp(`^- ${t} banner: pull`)).replace(/^- \w+ banner: |\.$/g, "").split(/, (?=pull \d)/).map((x) => x.match(/^pull (\d+): (.*)$/));
  return `<p>One pull costs 150 diamonds or one ticket of the banner. ${esc(line(/^SP and UR banners:/).replace(/^SP and UR banners: 0/, "The chance is 0"))}</p>
<div class="pg-scroll"><table class="pg-tbl"><caption>Pulls you need on one banner, starting without pity, the free copy included</caption><thead><tr><th scope="col">Copies</th><th scope="col">Half of all players</th><th scope="col">90 % sure</th><th scope="col">At the very worst</th></tr></thead><tbody>${cop.map((m) => `<tr><td>${m[2]}${m[1] && sorts.length > 1 ? ` (${m[1]})` : ""}</td><td>${m[3]}</td><td>${m[4]} <small>${m[5]} diamonds</small></td><td>${m[6]} <small>${m[7]} diamonds</small></td></tr>`).join("")}</tbody></table></div>
${sorts.map((t) => `<details><summary>Rewards for the number of pulls on one ${t} banner</summary><div class="pg-scroll"><table class="pg-tbl"><thead><tr><th scope="col">Pull</th><th scope="col">Reward</th></tr></thead><tbody>${rew(t).map((m) => `<tr><td>${m[1]}</td><td>${esc(m[2])}</td></tr>`).join("")}</tbody></table></div></details>`).join("")}`;
};

// ---------- Seiten ----------
const W = require("./wiki.cjs")(X, url), L = require("./listen.cjs")(X, url, W), S = require("./spieler.cjs")(X, url), pages = [];
pages.push(L.tierAll(), L.tierCC(), L.tierPk(), L.bestTeams(), L.players(), ...X.players.map(S), L.memories(), ...X.memories.map(W.memory), L.bonds(), ...X.bonds.map(W.bond), L.banners(), ...X.banners.map(W.banner), L.plan(), L.codes(), L.contest(), L.exercising(),
  L.schools(), ...X.schools.map(W.school), W.coaches(), W.collections());

const out = new Map(), put = (f, s) => out.set(f, s);
for (const p of pages) { if (out.has(p.path + "index.html")) throw new Error("Adresse doppelt: " + p.path); put(p.path + "index.html", H.page(p).replace(/\n{2,}/g, "\n")); }
const OWN = [...new Set(pages.map((p) => p.path.split("/")[0]))];

// ---------- Aussehen: Farben und Bausteine aus hub/theme.css, dazu tools/seiten/seiten.css. So bleibt eine Quelle, und die Seiten laden nur einen kleinen Stil ----------
const th = rd("hub/theme.css"), cut = (a, b) => { const i = th.indexOf(a), j = th.indexOf(b, i); if (i < 0 || j < 0) throw new Error(`hub/theme.css: „${a}“ oder „${b}“ fehlt`); return th.slice(i, j); };
const faces = rd("fonts/fonts.css").split("@font-face").filter((f) => /'Libre Franklin'/.test(f) && /font-weight: 400/.test(f)).map((f) => "@font-face" + f.slice(0, f.indexOf("}") + 1).replace("font-weight: 400", "font-weight: 400 800"));
if (faces.length !== 2) throw new Error("fonts/fonts.css: Libre Franklin nicht gefunden");
const mini = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s*\n\s*/g, "\n").replace(/\n{2,}/g, "\n").trim();
put("hub/pages.css", `/* Aussehen der festen Seiten. Erzeugt von tools/seiten/build.cjs aus hub/theme.css, fonts/fonts.css und tools/seiten/seiten.css, nicht von Hand ändern */\n${mini(faces.join("\n") + "\n" + cut("/* tokens:start", "/* tokens:end") + "\n" + cut("/* ---------- Bausteine", "/* ---------- Schrift:") + "\n" + rd("tools/seiten/seiten.css"))}\n`);

// ---------- Suche auf den festen Seiten und Adressen für „Link kopieren“ im Hub: [Name, Adresse, Art, Nummer] ----------
const SUCH = { player: "Player", memory: "Memory", bond: "Bond", school: "School", banner: "Banner" };
const rows = Object.entries(ITEMS).flatMap(([k, a]) => a.map((x) => [k === "bond" ? `${x.name} (${x.chars.map((id) => X.P.get(id).short.split(" ").pop()).join(", ")})` : x.name, url(x), SUCH[k], k === "banner" ? 0 : x.id]));
const seiten = [["Tier lists", "/tier-list/"], ["Club Contest tier list", "/tier-list/club-contest/"], ["Peak tier list", "/tier-list/peak/"], ["Best teams", "/best-teams/"], ["Release plan", "/release-plan/"], ["Banner schedule", "/banners/"], ["Gift codes", "/codes/"], ["Club Contest schedule", "/club-contest/"], ["Exercising answers", "/exercising/"], ["Coaches", "/coaches/"], ["Collections", "/collections/"]].map((r) => [...r, "Page", 0]);
put("search/seiten.json", `[\n${[...seiten, ...rows].map((r) => JSON.stringify(r)).join(",\n")}\n]\n`);

// ---------- Weiterleitungen: Nummern aus dem Spiel und Adressen, die man rät. Cloudflare Pages erlaubt 2.000 feste und 100 mit Platzhalter ----------
const nums = ["player", "memory", "bond"].flatMap((k) => ITEMS[k].map((x) => `/${DIR[k]}/${x.id} ${url(x)} 301`));
const gone = Object.entries(slugs).flatMap(([k, m]) => { const now = new Set(ITEMS[k].map(KEY[k])); return Object.entries(m).filter(([key]) => !now.has(key)).map(([, s]) => `/${DIR[k]}/${s}/ /${DIR[k]}/ 302`); });
const alias = [["tierlist", "tier-list/"], ["tier", "tier-list/"], ["tiers", "tier-list/"], ["tier-list/cc", "tier-list/club-contest/"], ["tierlist/cc", "tier-list/club-contest/"], ["tierlist/peak", "tier-list/peak/"], ["characters", "players/"], ["character", "players/"], ["player", "players/"], ["memory", "memories/"], ["bond", "bonds/"], ["school", "schools/"], ["banner", "banners/"], ["code", "codes/"], ["gift-codes", "codes/"], ["release", "release-plan/"], ["releases", "release-plan/"], ["best-team", "best-teams/"], ["exercise", "exercising/"], ["clubcontest", "club-contest/"], ["coach", "coaches/"], ["collection", "collections/"]];
const spots = [["characters", "players"], ["character", "players"], ["player", "players"], ["memory", "memories"], ["bond", "bonds"], ["school", "schools"], ["banner", "banners"]];
put("_redirects", `# Weiterleitungen von Cloudflare Pages. Erzeugt von tools/seiten/build.cjs, nicht von Hand ändern\n# Adressen, die man rät oder abkürzt\n${alias.map(([a, b]) => `/${a} /${b} 301`).join("\n")}\n${spots.map(([a, b]) => `/${a}/:name /${b}/:name 301`).join("\n")}\n# Nummer aus dem Spiel → Seite (so können Bot, Client und App ohne Namensliste verlinken)\n${nums.join("\n")}\n${gone.length ? `# Seiten, die es nicht mehr gibt\n${gone.join("\n")}\n` : ""}`);

// ---------- Sitemap: das Datum ändert sich nur, wenn sich der Inhalt einer Seite ändert (stand.json) ----------
const STAND = JSON.parse(rd("tools/seiten/stand.json")), today = process.env.SEITEN_HEUTE || new Date().toISOString().slice(0, 10), stand = {};
for (const p of pages) { const h = hash(p.title + p.desc + p.body), old = STAND[p.path]; stand[p.path] = old && old[0] === h ? old : [h, today]; }
const HAND = [["", "2026-12-24"], ["wiki/", "2026-12-24"], ["cc/", "2026-12-24"], ["me/", "2026-12-15"], ["peak/", "2026-12-24"], ["legal/", "2026-12-17"]];
put("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<!-- Erzeugt von tools/seiten/build.cjs, nicht von Hand ändern. Oben die Apps des Hubs, darunter jede feste Seite mit dem Tag ihrer letzten Änderung.
     Die #-Adressen des Hubs zählen für Suchmaschinen zur Startseite, und die Ordner /wiki/players/ usw. sind nur Weiterleitungen: beide gehören nicht hierher. -->
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...HAND, ...pages.map((p) => [p.path, stand[p.path][1]])].map(([p, d]) => `  <url><loc>${SITE}/${p}</loc><lastmod>${d}</lastmod></url>`).join("\n")}
</urlset>
`);
const js = (o) => JSON.stringify(o, null, 1) + "\n";
put("tools/seiten/slugs.json", js(slugs)); put("tools/seiten/stand.json", `{\n${Object.entries(stand).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n")}\n}\n`);

// ---------- Schreiben ----------
const old = OWN.filter(has).flatMap((d) => fs.readdirSync(path.join(HUB, d), { recursive: true }).map((f) => path.posix.join(d, f.split(path.sep).join("/"))).filter((f) => f.endsWith(".html"))), stale = old.filter((f) => !out.has(f)), diff = [...out].filter(([f, s]) => !has(f) || rd(f).replace(/\r\n/g, "\n") !== s).map(([f]) => f);
if (CHECK) {
  if (diff.length || stale.length) { console.error(`Feste Seiten veraltet: ${diff.length} anders oder neu, ${stale.length} übrig.\n${[...diff, ...stale].slice(0, 12).map((f) => "  " + f).join("\n")}\nNeu bauen: node tools/seiten/build.cjs`); process.exit(1); }
  console.log(`Feste Seiten aktuell: ${pages.length} Seiten`);
} else {
  for (const f of diff) { fs.mkdirSync(path.dirname(path.join(HUB, f)), { recursive: true }); fs.writeFileSync(path.join(HUB, f), out.get(f)); }
  for (const f of stale) { fs.rmSync(path.join(HUB, f)); const d = path.dirname(path.join(HUB, f)); if (!fs.readdirSync(d).length) fs.rmdirSync(d); }
  console.log(`${pages.length} feste Seiten, ${diff.length} Dateien geschrieben, ${stale.length} entfernt`);
}
