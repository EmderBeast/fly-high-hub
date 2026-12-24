#!/usr/bin/env node
// Vorschaubilder (1200×630) der festen Seiten für Discord, Google und Co.: Memories, Bonds, Schulen und Banner nach img/og/<Art>/<Name>.jpg.
// Spieler nehmen das Bild ihres Builds (img/build, tools/pot/mem/shots.cjs), Übersichten die Bilder in img/share.
//   node tools/seiten/bilder.cjs           nur was fehlt oder sich geändert hat, danach node tools/seiten/build.cjs
//   node tools/seiten/bilder.cjs --alle    alles neu (nach einer Änderung am Aussehen)
//   node tools/seiten/bilder.cjs bonds/jazz memories/…    nur diese
// Braucht Playwright mit Chromium. img/og/index.json merkt sich je Bild, woraus es entstand. Passt das nicht mehr, nimmt build.cjs solange das Bild aus dem Spiel.
"use strict";
const fs = require("fs"), path = require("path"), http = require("http"), crypto = require("crypto");
const { esc } = require("./daten.cjs");
const HUB = path.join(__dirname, "..", "..");
const cut = (s, n) => (s.length <= n ? s : `${s.slice(0, n).replace(/\s+\S*$/, "").replace(/[,;:]$/, "")} …`);

// Der Inhalt eines Bildes als HTML. Absichtlich ohne Termine und Ranglisten, die sich ändern, während das Bild schon in Discord steht
const inhalt = (X) => {
  const rar = (r) => `<i class="h-tag ${r.toLowerCase()}">${r}</i>`, half = (id) => (fs.existsSync(path.join(HUB, "wiki/img/half", `${id}.webp`)) ? `/wiki/img/half/${id}.webp` : X.P.get(id).photo);
  const foot = (t) => `<footer><b>FLY HIGH HUB</b><span>${t}</span></footer>`;
  const cards = (ids, n) => `<div class="cards n${Math.min(ids.length, n)}">${ids.slice(0, n).map((id) => { const p = X.P.get(id); return `<figure class="r-${p.rarity}"><img src="${half(id)}"><figcaption><b>${esc(p.short)}</b>${p.variant ? esc(p.variant) : p.posName}</figcaption></figure>`; }).join("")}</div>`;
  return {
    memories: (m) => `<main class="mem r-${m.rarity}"><div class="art"><img src="${m.img}"></div><div class="t"><p class="k">Memory ${rar(m.rarity)} ${m.pos}</p><h1>${esc(m.name).replace(/\//g, "/<wbr>")}</h1><p class="d">${esc(cut(m.t5 || X.plain(m.text.join(" ")), 250))}</p></div></main>${foot("Effect at every tier and who should use it")}`,
    bonds: (b) => `<main class="bond">${cards(b.chars, 4)}<div class="t"><p class="k">Bond</p><h1>${esc(b.name)}</h1><p class="d">${esc(cut(X.plain(b.text.join(" ")), b.chars.length > 2 ? 190 : 230))}</p></div></main>${foot("Cards, effect per star and release dates")}`,
    schools: (s) => `<main class="school"><div class="t"><p class="k">School · ${s.players.length} player${s.players.length > 1 ? "s" : ""}</p><h1>${esc(s.name)}</h1><p class="d">${s.bonus ? esc(cut(s.bonus, 200)) : "All players of the school with rarity, position and tier."}</p></div><div class="heads">${s.players.slice(0, 18).map((id) => `<img class="r-${X.P.get(id).rarity}" src="${X.P.get(id).head}">`).join("")}</div></main>${foot("All players, school bonus and tiers")}`,
    banners: (b) => `<main class="bond">${cards(b.cards, 4)}<div class="t"><p class="k">${esc(b.types.join(" and "))}</p><h1>${esc(b.name)}</h1><p class="d">${b.cards.length > 4 ? `${b.cards.length} cards. ` : ""}Global and Japan dates, chance per pull, pity and the rewards for your pulls.</p></div></main>${foot("Every banner of Haikyu!! Fly High with its dates")}`,
  };
};
const STIL = `*{box-sizing:border-box}html,body{margin:0;width:1200px;height:630px;overflow:hidden;background:#0d0d12;color:#c9c9d6;font:400 25px/1.42 var(--h-f-ui)}
body{background:radial-gradient(700px 520px at 18% 45%,color-mix(in srgb,var(--rc,#63d4e2) 26%,transparent),transparent 70%),linear-gradient(120deg,#13131b,#0d0d12 60%)}
main{display:flex;gap:44px;align-items:center;height:568px;padding:34px 48px}.t{flex:1;min-width:0}h1{margin:8px 0 16px;color:#fff;font:italic 800 52px/1.06 var(--h-f-ui);text-transform:uppercase;text-wrap:balance;overflow-wrap:anywhere}
.k{display:flex;gap:10px;align-items:center;margin:0;color:var(--h-main);font-weight:800;font-size:22px;letter-spacing:.06em;text-transform:uppercase}.k .h-tag{font-size:21px;padding:2px 10px;font-style:normal}.d{margin:0;color:#c9c9d6}
.art{flex:none;width:600px;overflow:hidden;border:4px solid var(--rc);border-radius:18px;line-height:0}.art img{width:100%}
.cards{display:flex;gap:14px;flex:none}figure{position:relative;margin:0;overflow:hidden;width:250px;height:470px;border:4px solid var(--rc);border-radius:18px;background:linear-gradient(180deg,color-mix(in srgb,var(--rc) 34%,#1b1b26),#1b1b26)}.cards.n1 figure{width:360px}.cards.n3 figure{width:200px}.cards.n4 figure{width:168px}
figure img{position:absolute;left:50%;top:14px;height:100%;transform:translateX(-50%)}figcaption{position:absolute;left:0;right:0;bottom:0;padding:44px 10px 12px;background:linear-gradient(transparent,rgba(7,7,11,.94) 55%);text-align:center;font-size:18px;line-height:1.2;color:#c9c9d6}figcaption b{display:block;color:#fff;font-size:21px}
.heads{display:grid;grid-template-columns:repeat(6,94px);gap:12px;flex:none}.heads img{width:94px;height:94px;border:4px solid var(--rc);border-radius:50%;object-fit:cover;object-position:top;background:#23233a}.school{flex-direction:row}
footer{display:flex;gap:18px;align-items:center;height:62px;padding:0 48px;border-top:1px solid #2c2c40;background:#08080b;font-size:21px}footer b{color:var(--h-sel);font-style:italic;font-weight:800;font-size:24px;letter-spacing:.03em}`;
const SETS = { memories: "memories", bonds: "bonds", schools: "schools", banners: "banners" };
const pruef = (html) => crypto.createHash("sha256").update(STIL + html).digest("hex").slice(0, 10);   // STIL gehört dazu: Ein neues Aussehen malt alle Bilder neu und gibt ihnen eine neue Adresse, sonst behält Discord die alten
// Was steht in img/og/index.json? Die neue Prüfsumme nur bei Bildern, die wirklich gemalt wurden, sonst die alte. Was es nicht mehr gibt, fällt weg
const merken = (alt, neu, gemalt) => Object.fromEntries(Object.keys(neu).map((id) => [id, gemalt.has(id) ? neu[id] : alt[id]]).filter(([, h]) => h));

module.exports = { inhalt, SETS, pruef, merken };
if (require.main === module) (async () => {
  const X = require("./daten.cjs")(HUB), slugs = JSON.parse(fs.readFileSync(path.join(__dirname, "slugs.json"), "utf8")), { schluessel } = require("./adressen.cjs"), OUT = path.join(HUB, "img", "og"), f0 = path.join(OUT, "index.json");
  const alt = fs.existsSync(f0) ? JSON.parse(fs.readFileSync(f0, "utf8")) : {}, neu = {}, H = inhalt(X), all = process.argv.includes("--alle"), only = process.argv.slice(2).filter((a) => !a.startsWith("--")), todo = [], gemalt = new Set();
  for (const [dir, key] of Object.entries(SETS)) for (const x of X[key]) {
    const s = slugs[x.kind][schluessel(x)], id = `${dir}/${s}`, html = H[dir](x), h = pruef(html); neu[id] = h;
    if (only.length ? only.includes(id) : all || alt[id] !== h || !fs.existsSync(path.join(OUT, `${id}.jpg`))) todo.push([id, html]);
  }
  const TYPES = { ".css": "text/css", ".webp": "image/webp", ".woff2": "font/woff2", ".html": "text/html; charset=utf-8" }, pages = new Map(todo.map(([id, h]) => [`/${id}`, `<!DOCTYPE html><html lang="en" data-hub-app="shell"><meta charset="utf-8"><link rel="stylesheet" href="/hub/pages.css"><style>${STIL}</style><body class="${(h.match(/r-(\w+)/) || [""])[0]}">${h}</body></html>`]));
  const srv = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split("?")[0]), f = path.join(HUB, p); if (pages.has(p)) { r.writeHead(200, { "content-type": TYPES[".html"] }); return r.end(pages.get(p)); } if (!f.startsWith(HUB) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
  await new Promise((k) => srv.listen(0, "127.0.0.1", k));
  const b = await require("playwright").chromium.launch(), base = `http://127.0.0.1:${srv.address().port}`; let n = 0, bad = 0;
  await Promise.all([0, 1, 2].map(async () => {
    const page = await b.newPage({ viewport: { width: 1200, height: 630 } });
    while (todo.length) {
      const [id] = todo.shift(); await page.goto(`${base}/${id}`, { waitUntil: "load" }); await page.evaluate(() => document.fonts.ready);
      // Lange Namen und Texte: Schrift verkleinern, bis alles in die Höhe passt. Fehlende Bilder melden
      const res = await page.evaluate(() => { const t = document.querySelector(".t"), h = document.querySelector("h1"), d = document.querySelector(".d"); let a = 52, c = 25; while ((t.scrollHeight > 500 || h.scrollWidth > h.clientWidth + 1) && a > 30) { h.style.fontSize = `${--a}px`; if (a % 3 === 0 && c > 20) d.style.fontSize = `${--c}px`; } return { zu: t.scrollHeight > 520, bild: [...document.images].filter((i) => !i.naturalWidth).map((i) => i.src) }; });
      if (res.zu || res.bild.length) { bad++; console.error(`${id}: ${res.zu ? "Text passt nicht " : ""}${res.bild.join(" ")}`); continue; }   // lieber das Bild aus dem Spiel als ein kaputtes
      const f = path.join(OUT, `${id}.jpg`); fs.mkdirSync(path.dirname(f), { recursive: true }); await page.screenshot({ path: f, type: "jpeg", quality: 72 }); gemalt.add(id); if (++n % 50 === 0) console.log(`${n} Bilder`);
    }
  }));
  await b.close(); srv.close();
  for (const id of Object.keys(alt)) if (!neu[id]) fs.rmSync(path.join(OUT, `${id}.jpg`), { force: true });
  fs.writeFileSync(f0, `{\n${Object.entries(merken(alt, neu, gemalt)).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n")}\n}\n`);
  console.log(`${n} Bilder geschrieben${bad ? `, ${bad} mit Fehlern` : ""}`); process.exit(bad ? 1 : 0);
})();
