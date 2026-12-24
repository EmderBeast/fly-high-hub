// Laufen die festen Seiten im Browser? (24.12.2026)   node tools/seiten/seiten-fenster-test.cjs   (braucht playwright, rund 30 s)
// Eine Seite jeder Art am Handy und am PC: nichts ragt über den Rand, keine Fehler, keine fehlende Datei, ohne JavaScript steht derselbe Inhalt da. Dazu Filter, Suche mit
// der Tastatur, „läuft noch 3 Tage“, Codes kopieren, Aussehen aus den Einstellungen, alte Adressen und „Link kopieren“ im Hub, das jetzt auf diese Seiten zeigt.
// Gezeigt wird, was tools/seiten/build.cjs aus den jetzigen Daten baut. Zahlen, Links und Titel prüft seiten-test.cjs.
'use strict';
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const { bau } = require('./build.cjs'), B = bau(), { X, out, url } = B, HUB = path.join(__dirname, '..', '..');
let rot = 0;
const T0 = Date.now(), ok = (c, was, mehr = []) => { console.log((c ? '  ok   ' : '  ROT  ') + was + (process.env.ZEIT ? ` [${((Date.now() - T0) / 1000).toFixed(1)} s]` : '') + (c ? '' : [mehr].flat().slice(0, 8).map(x => '\n         ' + String(x).slice(0, 300)).join(''))); if (!c) rot++; };
const TYP = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const RED = out.get('_redirects').split('\n').filter(l => l && !l.startsWith('#')).map(l => l.split(' '));
// Wie Cloudflare Pages: erst _redirects, dann Dateien, Ordner ohne Schrägstrich bekommen ihn, der Rest ist 404.html
const server = http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x'), p = decodeURIComponent(u.pathname);
  for (const [a, z, c] of RED) { const m = p.match(new RegExp('^' + a.replace(/:(\w+)/g, '(?<$1>[^/]+)') + '/?$')); if (m && (a.includes(':') || p === a)) { r.writeHead(+c, { location: z.replace(/:(\w+)/g, (_, k) => m.groups[k]) + u.search }); return r.end(); } }
  if (p.startsWith('/api/')) { r.writeHead(404, { 'content-type': 'application/json' }); return r.end('{}'); }
  const key = (p.endsWith('/') ? p + 'index.html' : p).slice(1), f = path.join(HUB, key);
  if (out.has(key)) { r.writeHead(200, { 'content-type': TYP[path.extname(key)] || 'text/plain' }); return r.end(out.get(key)); }
  if (f.startsWith(HUB) && fs.existsSync(f)) { if (fs.statSync(f).isDirectory()) { r.writeHead(308, { location: p + '/' + u.search }); return r.end(); } r.writeHead(200, { 'content-type': TYP[path.extname(f).toLowerCase()] || 'application/octet-stream' }); return fs.createReadStream(f).pipe(r); }
  if (out.has(key + '/index.html')) { r.writeHead(308, { location: p + '/' + u.search }); return r.end(); }
  r.writeHead(404, { 'content-type': 'text/html; charset=utf-8' }); r.end(fs.readFileSync(path.join(HUB, '404.html')));
});

(async () => {
  await new Promise(d => server.listen(0, '127.0.0.1', d)); const BASE = 'http://127.0.0.1:' + server.address().port, br = await chromium.launch();
  const open = async (opt = {}, init) => { const c = await br.newContext({ viewport: { width: 1280, height: 720 }, locale: 'en-US', serviceWorkers: 'block', ...opt }); if (init) await c.addInitScript(init); await c.route(u => u.hostname !== '127.0.0.1', r => r.abort()); c.bad = [];
    c.on('page', p => { p.on('pageerror', e => c.bad.push(`${new URL(p.url()).pathname}: ${e.message.split('\n')[0]}`)); p.on('response', r => { if (r.status() >= 400 && !r.url().includes('/api/')) c.bad.push(`${r.status()} ${new URL(r.url()).pathname}`); }); }); return c; };
  const HANDY = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };

  // ---------- eine Seite jeder Art, dazu die Karte mit dem längsten Namen und den meisten Werten ----------
  const lang = X.players.reduce((a, b) => (b.name.length > a.name.length ? b : a)), voll = X.players.reduce((a, b) => (out.get(url(b).slice(1) + 'index.html').length > out.get(url(a).slice(1) + 'index.html').length ? b : a)), mem = X.memories.reduce((a, b) => (b.name.length > a.name.length ? b : a));
  const SEITEN = [...new Set([...B.own.map(d => `/${d}/`), '/tier-list/club-contest/', '/tier-list/peak/', url(lang), url(voll), url(mem), url(X.bonds.reduce((a, b) => (b.chars.length > a.chars.length ? b : a))), url(X.schools[0]), url(X.banners[0])])];
  for (const [name, opt] of [['Handy 390 × 844', HANDY], ['PC 1280 × 720', {}]]) {
    const c = await open(opt), breit = [], p = await c.newPage();
    for (const s of SEITEN) {
      await p.goto(BASE + s, { waitUntil: 'load' });
      const r = await p.evaluate(() => { const w = document.documentElement.clientWidth, over = [...document.querySelectorAll('body *')].filter(e => { const b = e.getBoundingClientRect(); return b.width && b.right > w + 1 && !e.closest('.pg-scroll,.pg-nav,.pg-skip,.pg-sr'); }).slice(0, 2).map(e => e.tagName + '.' + e.className); return { quer: document.documentElement.scrollWidth > w, over, h1: !!document.querySelector('h1').getBoundingClientRect().height, css: getComputedStyle(document.body).fontFamily }; });
      if (r.quer || r.over.length || !r.h1 || !/Libre Franklin/.test(r.css)) breit.push(`${s}: ${JSON.stringify(r)}`);
    }
    ok(!breit.length, `${name}: ${SEITEN.length} Seiten, nichts ragt über den Rand`, breit); ok(!c.bad.length, `${name}: keine Fehler, keine fehlende Datei`, c.bad); await c.close();
  }
  { const c = await open({ javaScriptEnabled: false }), p = await c.newPage(), leer = []; for (const s of [url(voll), '/tier-list/club-contest/', '/codes/', '/exercising/', '/release-plan/']) { await p.goto(BASE + s); const n = (await p.locator('main').innerText()).length; if (n < 600) leer.push(`${s}: ${n} Zeichen`); }
    ok(!leer.length, 'ohne JavaScript steht der Inhalt da', leer); await c.close(); }

  // ---------- Filter und Suche ----------
  { const c = await open(), p = await c.newPage(); await p.goto(BASE + '/players/?q=bokuto'); const sicht = () => p.$$eval('main [data-k]', a => a.filter(x => x.getClientRects().length).map(x => x.textContent)); let a = await sicht();
    ok(a.length >= 3 && a.length < 10 && a.every(t => /Bokuto/.test(t)), `/players/?q=bokuto zeigt nur Bokutos (${a.length})`, a); const n0 = a.length;
    const sp = p.locator('.pg-filter button[data-f="SP"]'); await sp.click(); a = await sicht(); ok(a.length && a.length < n0 && await sp.getAttribute('aria-pressed') === 'true' && /of \d+/.test(await p.locator('.pg-count').innerText()), 'Knopf SP grenzt weiter ein und meldet die Zahl', a);
    await p.fill('.pg-filter input', 'zzz'); ok(!(await sicht()).length && await p.locator('.pg-count').innerText() === 'Nothing found', 'ohne Treffer steht es da');
    const f = p.locator('.pg-find input'); await f.fill('hinata sak'); await p.waitForSelector('#pg-hits:not([hidden]) a'); await f.press('ArrowDown'); const akt = await f.getAttribute('aria-activedescendant');
    ok(await f.getAttribute('aria-expanded') === 'true' && akt === 'pg-hit-0' && /Hinata \(Sakura\)/.test(await p.locator('#pg-hit-0').innerText()), 'Suche: Vorschläge, Pfeiltaste markiert den ersten');
    await f.press('Escape'); ok(await p.locator('#pg-hits').isHidden(), 'Escape schließt die Liste'); await f.fill('hinata sakura'); await p.waitForSelector('#pg-hits:not([hidden]) a'); await f.press('Enter'); await p.waitForURL('**/players/shoyo-hinata-sakura/'); ok(true, 'Eingabetaste öffnet die Karte');
    ok(!c.bad.length, 'keine Fehler beim Suchen', c.bad); await c.close(); }

  // ---------- Termine, Codes, Aussehen ----------
  { const b = X.banners.flatMap(x => x.runs.gl.map(r => [x, r])).filter(([, r]) => r.e).sort((a, z) => (a[1].s < z[1].s ? 1 : -1))[0], mitte = new Date(Date.parse(b[1].e + 'Z') - 3.5 * 864e5);
    const c = await open({ permissions: ['clipboard-read', 'clipboard-write'] }, () => localStorage.setItem('hfh:ui', JSON.stringify({ theme: 'light', acc: 'violet', size: 'l' }))), p = await c.newPage(); await p.clock.install({ time: mitte }); await p.goto(BASE + url(b[0]));
    const t = await p.locator('#dates tr.now').first().innerText(); ok(/now, 3 days left/.test(t), `am ${mitte.toISOString().slice(0, 10)} läuft „${b[0].name}“ noch 3 Tage`, t);
    ok(await p.evaluate(() => { const d = document.documentElement.dataset; return d.hubTheme === 'light' && d.hubAcc === 'violet' && d.hubSize === 'l'; }), 'Hell, Akzentfarbe und Schriftgröße kommen aus den Einstellungen des Hubs');
    await p.goto(BASE + '/codes/'); const k = p.locator('[data-copy]').first(), code = await k.getAttribute('data-copy'); await k.click(); ok(await p.evaluate(() => navigator.clipboard.readText()) === code && /Copied/.test(await k.innerText()), `Code ${code} kopiert`);
    await p.clock.setSystemTime(new Date(X.contest.anchor + 24 * 864e5)); await p.goto(BASE + '/club-contest/'); ok(!(await p.locator('#pg-week').isHidden()) && /This week/i.test(await p.locator('#pg-week').innerText()), 'Club-Contest-Plan nennt die Schule dieser Woche'); await c.close(); }

  // ---------- alte und geratene Adressen, „Link kopieren“ im Hub ----------
  { const c = await open({ permissions: ['clipboard-read', 'clipboard-write'] }), p = await c.newPage(), falsch = [];
    for (const [a, z] of [['/players/5001', '/players/shoyo-hinata-sakura/'], ['/characters/shoyo-hinata-sakura', '/players/shoyo-hinata-sakura/'], ['/tierlist', '/tier-list/'], ['/players', '/players/'], ['/players/bokuto', '/players/?q=bokuto']]) { await p.goto(BASE + a).catch(() => {}); await p.waitForURL(BASE + z, { timeout: 4000 }).catch(() => {}); if (p.url() !== BASE + z) falsch.push(`${a} → ${p.url()}`); }
    ok(!falsch.length, 'Nummer, geratener Name und Kurzform finden ihre Seite', falsch); falsch.length = 0;
    for (const [h, titel] of [['wiki/player-5001', /Shoyo Hinata/], [`wiki/memory-${X.memories[0].id}`, null], [`wiki/bond-${X.bonds[0].id}`, null], ['wiki/school-karasuno', /Karasuno/], ['wiki/coach-1', /Coaches/]]) {
      await p.goto('about:blank'); await p.goto(`${BASE}/#${h}`); await p.waitForFunction(x => { const f = document.querySelector('main iframe.on'); return f && f.contentWindow.location.hash.slice(1) === x.split('/')[1] && document.querySelector('#crumbs .cpy'); }, h, { timeout: 20000 }).catch(() => {});
      await p.evaluate(() => navigator.clipboard.writeText('')); await p.locator('#crumbs .cpy').click({ timeout: 5000 }).catch(() => {}); await p.waitForFunction(async () => await navigator.clipboard.readText(), null, { timeout: 3000 }).catch(() => {});
      const adr = await p.evaluate(() => navigator.clipboard.readText()), r = adr ? await p.request.get(adr) : null, body = r ? await r.text() : '';
      if (!r || r.status() !== 200 || !out.has(new URL(r.url()).pathname.slice(1) + 'index.html') || (titel && !titel.test(body))) falsch.push(`${h} → ${adr || 'keine Adresse'}${r ? ' ' + r.status() : ''}`); }
    ok(!falsch.length, '„Link kopieren“ auf Karte, Memory, Bond, Schule und Coach gibt die feste Seite', falsch); await c.close(); }

  await br.close(); server.closeAllConnections(); server.close(); console.log(rot ? `\n${rot} rot` : `\nalles ok (${((Date.now() - T0) / 1000).toFixed(1)} s)`); process.exitCode = rot ? 1 : 0;
})().catch(e => { console.log('  ROT  ' + e.stack); process.exit(1); });
