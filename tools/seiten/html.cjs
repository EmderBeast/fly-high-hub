// Rahmen und Bausteine der festen Seiten. Kein Inline-Skript und kein Inline-Stil, damit eine strenge Content-Security-Policy die Seiten nicht bricht.
"use strict";
const { esc } = require("./daten.cjs");
const { mit } = require("../share/bild.cjs");   // Prüfsumme an die Bilder aus img/share
const SITE = "https://fly-high-hub.pages.dev";
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const day = (s) => { const [y, m, d] = String(s).slice(0, 10).split("-").map(Number); return `${d} ${MON[m - 1]} ${y}`; };
const time = (s) => `<time datetime="${String(s).slice(0, 10)}">${day(s)}</time>`;
// Zeitpunkt mit Zone: Global rechnet in UTC, Japan in japanischer Zeit (UTC+9). Steht nur der Tag da, zählt die übliche Uhrzeit des Bannerwechsels; Safari liest einen Tag mit Zone ohne Uhrzeit nicht
const stamp = (s, reg) => (s ? `${String(s).length > 10 ? String(s).slice(0, 16) : `${s}T${reg === "jp" ? "12:00" : "06:00"}`}${reg === "jp" ? "+09:00" : "Z"}` : "");
const list = (a, last = " and ") => (a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + last + a[a.length - 1]);
// Eine neue Karte steht manchmal schon im Release-Plan oder in einem Bond, aber noch nicht in den Spieldaten. n = so viele fehlen
const soon = (n) => (n ? `${n === 1 ? "a card that is" : `${n} cards that are`} not in the game data yet` : "");
const tag = (r) => `<span class="h-tag ${r.toLowerCase()}">${r}</span>`;
const pct = (v) => `${(Math.round(v * 10) / 10).toFixed(1).replace(/\.0$/, "")}\u00a0%`;
const sign = (v) => (v > 0 ? "+" : v < 0 ? "−" : "±") + Math.abs(Math.round(v * 10) / 10).toString();
const rank = (t, cls = "") => `<span class="pg-rank t${t === "L" ? "L" : t}${cls ? " " + cls : ""}">${t === "L" ? "Li" : t}</span>`;

// Karte eines Spielers als Link mit Kopf. extra = kleine Zeile darunter (Standard: Fassung und Position), t = Club-Contest-Stufe als Marke am Kopf
const who = (p, url, extra, attr = "", t = "") => `<a class="pg-c r-${p.rarity}" href="${url}"${attr}><span class="pg-face"><img src="${p.head}" width="70" height="78" alt="" loading="lazy" decoding="async">${t ? rank(t, "s") : ""}</span><span class="pg-cn"><b>${esc(p.short)}</b><small>${extra != null ? extra : `${p.variant ? esc(p.variant) + " · " : ""}${p.pos}`}</small></span></a>`;

const NAV = [["tier-list", "Tier lists"], ["best-teams", "Best teams"], ["players", "Players"], ["memories", "Memories"], ["bonds", "Bonds"], ["banners", "Banners"], ["release-plan", "Release plan"], ["codes", "Codes"], ["club-contest", "Club Contest"], ["exercising", "Exercising answers"], ["schools", "Schools"], ["coaches", "Coaches"]];

// Titel und Beschreibung passen immer in die Vorschau. Kürzt nur, was eine neue Karte oder ein langer Name sonst über die Grenze schiebt
const kurz = (s, n) => (s.length <= n ? s : `${s.slice(0, n - 2).replace(/\s+\S*$/, "").replace(/[\s,;:(|–-]+$/, "")} …`);

// o: { path, title, desc, image: { url, w, h, alt }, crumbs: [[path, name]…], body, updated } und für Discord, wenn es anders heißen soll: ogTitle, ogDesc
function page(o) {
  const url = `${SITE}/${o.path}`, top = o.path.split("/")[0], im = o.image || { url: "/img/share/wiki-home.jpg", w: 1200, h: 630, alt: "Fly High Hub" }, abs = im.url.startsWith("http") ? im.url : SITE + mit(im.url);
  const crumbs = [["", "Hub"], ...o.crumbs], title = kurz(o.title.length > 80 ? o.title.replace(/ \| Haikyu Fly High$/, "") : o.title, 110), desc = kurz(o.desc.replace(/\s+/g, " ").trim(), 230);   // Google zeigt rund 60 und 160 Zeichen, lange Namen gehen vor
  const ld = [{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: crumbs.map(([p, n], i) => ({ "@type": "ListItem", position: i + 1, name: n, item: `${SITE}/${p}` })) },
    { "@context": "https://schema.org", "@type": "WebPage", name: title, description: desc, url, inLanguage: "en", image: abs, isPartOf: { "@type": "WebSite", name: "Fly High Hub", url: SITE + "/" } }];
  return `<!DOCTYPE html>
<html lang="en" data-hub-app="shell">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:site_name" content="Fly High Hub">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(kurz(o.ogTitle || title, 110))}">
<meta property="og:description" content="${esc(o.ogDesc || desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${esc(abs)}">
<meta property="og:image:width" content="${im.w}"><meta property="og:image:height" content="${im.h}"><meta property="og:image:alt" content="${esc(im.alt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#13131b">
<link rel="icon" href="/favicon.ico" sizes="any"><link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="preload" href="/fonts/libre-franklin-latin-1.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/hub/pages.css">
<script src="/hub/pages.js"></script>
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>
</head>
<body>
<a class="pg-skip" href="#main">Skip to content</a>
<header class="pg-top"><div class="pg-in">
<a class="pg-brand" href="/" aria-label="Fly High Hub"><svg viewBox="0 0 31 24" aria-hidden="true"><path d="M1.4 22.4h6.4l1.98-4.4h-6.4zM4.5 15.5h9.6l1.98-4.4h-9.6zM7.6 8.6h11.2l1.98-4.4h-11.2z"/><circle cx="25.9" cy="5.4" r="4.4"/></svg><span>Fly <b>High</b> Hub</span></a>
<form class="pg-find" role="search" action="/players/"><input class="h-in" type="search" name="q" autocomplete="off" placeholder="Search the wiki …" aria-label="Search players, memories, bonds, schools and banners"></form>
<a class="h-btn s" href="/">Open the hub</a>
</div>
<nav class="pg-nav" aria-label="Pages"><div class="pg-in">${NAV.map(([p, n]) => `<a href="/${p}/"${p === top ? ` aria-current="${o.path === p + "/" ? "page" : "true"}"` : ""}>${n}</a>`).join("")}</div></nav></header>
<main id="main" class="pg-in">
<nav class="pg-crumb" aria-label="Breadcrumb">${crumbs.map(([p, n], i) => (i === crumbs.length - 1 ? `<span aria-current="page">${esc(n)}</span>` : `<a href="/${p}">${esc(n)}</a><i aria-hidden="true">›</i>`)).join("")}</nav>
${o.body}
</main>
<footer class="pg-foot"><div class="pg-in">
<p><b>Fly High Hub</b> is a fan-made wiki with team simulators for Haikyu!! Fly High (also written Haikyuu Fly High, short HFH). Not affiliated with the makers of the game.</p>
${o.updated ? `<p>${o.updated}</p>` : ""}
<p class="pg-links"><a href="/#cc/lineup">Club Contest simulator</a><a href="/#peak/meta">Peak Challenge simulator</a><a href="/#wiki/team-builder">Team Builder</a><a href="/#wiki/diamond-calculator">Diamond calculator</a><a href="/collections/">Collections</a><a href="https://discord.gg/bn7TNdfJxw" rel="noopener">Discord</a><a href="/legal/">Privacy and terms</a></p>
</div></footer>
<script src="/hub/stats.js" defer></script>
</body>
</html>
`;
}
const sec = (id, title, html, more = "") => (html ? `<section class="pg-sec" id="${id}"><h2 class="h-h2">${esc(title)}</h2>${more}${html}</section>` : "");

module.exports = { SITE, MON, NAV, esc, day, time, stamp, list, soon, tag, pct, sign, rank, who, page, sec };
