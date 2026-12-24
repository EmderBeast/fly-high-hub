// Erzeugt Vorschau-Seiten für Discord & Co.: /<tab>/<page>/index.html mit Open-Graph-Tags und Bild,
// leitet Besucher auf die Hub-Adresse /#<tab>/<page> weiter. Aufruf: node make.cjs <hub-root> <base-url-des-laufenden-servers>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const { eintragen } = require('./bild.cjs');
const ROOT = process.argv[2], BASE = process.argv[3] || 'http://localhost:8765', SITE = 'https://fly-high-hub.pages.dev';
const src = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const PAGES = eval('(' + src.slice(src.indexOf('const PAGES = {') + 14, src.indexOf('};', src.indexOf('const PAGES = {')) + 1) + ')');
const TABN = { wiki: 'HFH Wiki', cc: 'CC Simulator', peak: 'Peak Challenge', scan: 'Team Scanner', pot: 'Potentials', reso: 'Resonance' };
const DESC = { wiki: 'Haikyu!! FLY HIGH wiki straight from the game data: players, memories, bonds, banners, events and more.',
  cc: 'Club Contest simulator for Haikyu!! FLY HIGH: build your lineup and simulate matches.',
  peak: 'Peak Challenge simulator for Haikyu!! FLY HIGH: lineups, meta and tier list.',
  scan: 'Team Scanner for Haikyu!! FLY HIGH: upload a lineup screenshot and check it in the CC simulator.',
  pot: 'Haikyu!! FLY HIGH: the perfect potentials for every card. Sets, main stats, substats with exact values and the Stat Buff totals to aim for.',
  reso: 'Haikyu!! FLY HIGH: is R2 enough or does the card need R4? Every resonance step of every card measured in its own best team, for Club Contest and Peak.' };
// Hat eine Seite eine feste Fassung mit Inhalt (tools/seiten), zeigt canonical dorthin. Sonst nähme Google die Weiterleitung und fände nur die Startseite
const FEST = { 'wiki/players': 'players', 'wiki/memories': 'memories', 'wiki/bonds': 'bonds', 'wiki/schools': 'schools', 'wiki/banners': 'banners', 'wiki/release-plan': 'release-plan', 'wiki/codes': 'codes', 'wiki/club-contest': 'club-contest',
  'wiki/coaches': 'coaches', 'wiki/exercising-questions': 'exercising', 'wiki/tier-list': 'tier-list', 'cc/tierlist': 'tier-list/club-contest', 'cc/best-team': 'best-teams', 'peak/tierlist': 'tier-list/peak' };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
function page(tab, pg, title, img) {
  const url = `${SITE}/${tab}/${pg}/`, to = `/#${tab}/${pg}`, t = `${title} – ${TABN[tab]} | Fly High Hub`;
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<title>${esc(t)}</title>
<meta name="description" content="${esc(DESC[tab])}">
<link rel="canonical" href="${SITE}${FEST[tab + '/' + pg] ? `/${FEST[tab + '/' + pg]}/` : to}">
<meta property="og:site_name" content="Fly High Hub">
<meta property="og:title" content="${esc(t)}">
<meta property="og:description" content="${esc(DESC[tab])}">
<meta property="og:url" content="${url}">
<meta property="og:type" content="website">
<meta property="og:image" content="${SITE}${img}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${SITE}${img}">
<meta name="theme-color" content="#f5a524">
<meta http-equiv="refresh" content="0; url=${to}">
<script>(function(){var q=location.search,r=document.referrer;try{if(r&&!/[?&](ref|utm_source)=/.test(q)){var h=new URL(r).hostname;if(!/fly-high-hub/.test(h))q+=(q?"&":"?")+"ref="+encodeURIComponent(h)}}catch(e){}location.replace("/"+q+"${to.slice(1)}")})()</script>
</head><body style="background:#0f1115;color:#c9ced8;font-family:sans-serif"><a href="${to}" style="color:#f5a524">${esc(t)}</a></body></html>
`;
}
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 1200, height: 630 }, locale: 'en-US', timezoneId: 'Europe/Berlin' });
  const out = path.join(ROOT, 'img', 'share'); fs.mkdirSync(out, { recursive: true });
  // ONLY=pot,scan: nur diese Apps neu erzeugen. BILDER=1: nur die Bilder neu, die Seiten bleiben (nach einer Änderung am Aussehen; Titel und Beschreibung vieler Seiten sind von Hand geschrieben)
  for (const tab of Object.keys(PAGES).filter(t => !process.env.ONLY || process.env.ONLY.split(',').includes(t))) for (const pg of PAGES[tab]) {
    if (process.env.BILDER && !fs.existsSync(path.join(ROOT, tab, pg, 'index.html'))) continue;
    const p = await c.newPage(); let title = pg;
    try {
      await p.goto(`${BASE}/index.html#${tab}/${pg}`); await p.waitForTimeout(tab === 'wiki' ? 3500 : 6000);
      const f = p.frames().find((x) => new URL(x.url()).pathname.replace(/index\.html$/, '') === `/${tab}/`);
      if (f) title = await f.evaluate((i) => { const nav = document.querySelector('.snav'); const bs = nav ? [...nav.querySelectorAll('button')].filter((b) => !b.id || /^tab/.test(b.id)).filter((b) => !/ld-btn|(^| )sw( |$)|snav-tut/.test(b.className)) : []; return bs[i] ? [...bs[i].childNodes].filter((n) => !(n.classList && n.classList.contains('ic'))).map((n) => n.textContent).join('').replace(/\s+/g, ' ').trim() : ''; }, PAGES[tab].indexOf(pg)) || pg;
      // Die Bestenlisten brauchen den Dienst des Hubs, den es am eigenen Rechner nicht gibt: ohne die Fehlermeldung knipsen, sonst sieht die Seite in Discord kaputt aus
      if (f) await f.evaluate(() => document.querySelectorAll('[data-lb-retry]').forEach((b) => b.closest('.empty').remove()));
      await p.screenshot({ path: path.join(out, `${tab}-${pg}.jpg`), type: 'jpeg', quality: 78 });
    } catch (e) { console.log('fail', tab, pg, e.message); }
    await p.close(); if (process.env.BILDER) continue;
    fs.mkdirSync(path.join(ROOT, tab, pg), { recursive: true });
    fs.writeFileSync(path.join(ROOT, tab, pg, 'index.html'), page(tab, pg, title, `/img/share/${tab}-${pg}.jpg`));
    console.log(tab, pg, title);
  }
  await b.close(); eintragen();   // Prüfsummen in die Adressen. Danach node tools/seiten/build.cjs
})();
