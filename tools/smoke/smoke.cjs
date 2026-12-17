// Smoke test for the Hub: opens every sub page (PAGES in index.html) in headless Chromium and fails on JS errors.
// Run: node tools/smoke/smoke.cjs [hub-root]   (needs playwright; GitHub Action .github/workflows/smoke.yml runs it on every push/PR)
// Ignored: failed resource loads (fonts, /chat-api: the Cloudflare functions do not run on the local server).
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const WAIT = +(process.env.WAIT || 4000);
const src = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const PAGES = eval('(' + src.slice(src.indexOf('const PAGES = {') + 14, src.indexOf('};', src.indexOf('const PAGES = {')) + 1) + ')');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
const IGNORE = [/Failed to load resource/i, /net::ERR_/i, /chat-api/i];
(async () => {
  await new Promise(ok => server.listen(0, '127.0.0.1', ok)); const BASE = `http://127.0.0.1:${server.address().port}`;
  const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: 'en-US' });
  const bad = []; let n = 0;  // n zählt Unterseiten + Hüllen-Adressen
  for (const tab of Object.keys(PAGES).filter(t => !process.env.ONLY || process.env.ONLY.split(',').includes(t))) for (const pg of PAGES[tab]) {
    const p = await c.newPage(), errs = [], where = `#${tab}/${pg}`;
    p.on('pageerror', e => errs.push('pageerror: ' + (e.message || e)));
    p.on('console', m => { if (m.type() === 'error' && !IGNORE.some(rx => rx.test(m.text()))) errs.push('console: ' + m.text()); });
    try { await p.goto(`${BASE}/index.html${where}`, { waitUntil: 'load', timeout: 60000 }); await p.waitForTimeout(WAIT); }
    catch (e) { errs.push('load: ' + e.message.split('\n')[0]); }
    n++; const u = [...new Set(errs)];
    console.log((u.length ? 'FAIL ' : 'ok   ') + where + (u.length ? '\n  ' + u.slice(0, 5).join('\n  ') : ''));
    if (u.length) bad.push(where); await p.close();
  }
  // Hülle (Umbau 13.12.2026): Bereichs-Übersichten, Kurzadressen, alte deutsche Links, Handy + Deutsch
  const ROUTES = [['teams', 'teams'], ['cards', 'cards'], ['events', 'events'], ['tools', 'tools'], ['pro', 'pro'],
    ['players', 'wiki/players'], ['perfect-potentials', 'pot/perfect'], ['cc-simulator', 'cc/lineup'], ['peak-meta', 'peak/meta'], ['videos', 'wiki/videos'], ['cc-videos', 'wiki/cc-videos'], ['peak-videos', 'wiki/peak-videos'],
    ['wiki/spieler', 'wiki/players'], ['wiki/kommende-events', 'wiki/events'], ['cc/bestes-team', 'cc/best-team'], ['peak/aufstellung', 'peak/lineup'],
    ['wiki/player-1101', 'wiki/player-1101'], ['', 'wiki/home']];
  if (!process.env.ONLY) for (const [vp, loc] of [[{ width: 1280, height: 900 }, 'en-US'], [{ width: 390, height: 800 }, 'de-DE']]) {
    const c2 = await b.newContext({ viewport: vp, locale: loc, isMobile: vp.width < 600, hasTouch: vp.width < 600 });
    for (const [from, to] of ROUTES) {
      const p = await c2.newPage(), errs = [], where = `#${from} (${vp.width}px)`;
      p.on('pageerror', e => errs.push('pageerror: ' + (e.message || e)));
      p.on('console', m => { if (m.type() === 'error' && !IGNORE.some(rx => rx.test(m.text()))) errs.push('console: ' + m.text()); });
      try {
        await p.goto(`${BASE}/index.html${from ? '#' + from : ''}`, { waitUntil: 'load', timeout: 60000 }); await p.waitForTimeout(WAIT);
        const got = await p.evaluate(() => location.hash.slice(1));
        if (got !== to) errs.push(`address: expected #${to}, got #${got}`);
        const vis = await p.evaluate(() => !!document.querySelector('#area.on, main iframe.on'));
        if (!vis) errs.push('nothing visible');
      } catch (e) { errs.push('load: ' + e.message.split('\n')[0]); }
      n++; const u = [...new Set(errs)];
      console.log((u.length ? 'FAIL ' : 'ok   ') + where + (u.length ? '\n  ' + u.slice(0, 5).join('\n  ') : ''));
      if (u.length) bad.push(where); await p.close();
    }
    await c2.close();
  }
  // Anpinnen (15.12.2026): 📌 oben pinnt den Artikel, Startseite zeigt ihn unter „Angepinnt“, Leiste oben auch
  if (!process.env.ONLY) {
    const c3 = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: 'en-US' }), p = await c3.newPage(), errs = [];
    p.on('pageerror', e => errs.push('pageerror: ' + (e.message || e)));
    try {
      await p.goto(`${BASE}/index.html#wiki/player-1101`, { waitUntil: 'load', timeout: 60000 }); await p.waitForTimeout(WAIT);
      await p.click('#crumbs .pinb'); await p.waitForTimeout(400);
      const st = await p.evaluate(() => JSON.parse(localStorage.getItem('hfh:pins') || '[]').map(x => x.id).join());
      if (st !== 'wiki/player-1101') errs.push('pin store: ' + st);
      await p.goto(`${BASE}/index.html#wiki/home`, { waitUntil: 'load', timeout: 60000 }); await p.waitForTimeout(WAIT);
      const fr = p.frames().find(f => f.url().includes('/wiki/'));
      const n = fr ? await fr.evaluate(() => document.querySelectorAll('.hub-pinned [data-pinopen]').length) : 0;
      if (n !== 1) errs.push('home pinned list: ' + n);
      if (!(await p.$('#bar [data-pinopen="wiki/player-1101"]'))) errs.push('top bar pin missing');
    } catch (e) { errs.push('load: ' + e.message.split('\n')[0]); }
    n++; const u = [...new Set(errs)];
    console.log((u.length ? 'FAIL ' : 'ok   ') + 'pins' + (u.length ? '\n  ' + u.join('\n  ') : ''));
    if (u.length) bad.push('pins'); await c3.close();
  }
  // HFH Client auffindbar (17.12.2026, Hikenplays-Stream): Menü, Übersicht, Suche und "#client" führen auf /client/download/;
  // in der Kopfleiste heißt die Server-Einladung „Join Discord“ und die Anmeldung „Log in with Discord“ (ganz rechts)
  if (!process.env.ONLY) {
    const c4 = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: 'en-US' }), p = await c4.newPage(), errs = [];
    p.on('pageerror', e => errs.push('pageerror: ' + (e.message || e)));
    await p.route('**/api/acct/me', r => r.fulfill({ json: { on: true, user: null } }));
    try {
      await p.goto(`${BASE}/index.html#teams`, { waitUntil: 'load', timeout: 60000 }); await p.waitForTimeout(WAIT);
      if (!(await p.$('#bar .dd[data-a="teams"] a[href="/client/download/"]'))) errs.push('menu entry missing');
      if (!(await p.$('#area a.card[href="/client/download/"]'))) errs.push('overview card missing');
      const hd = await p.evaluate(() => [...document.querySelectorAll('#top > *')].filter(e => !e.hidden).map(e => e.id || e.className).join(' '));
      if (!/dcBtn.*acctBtn$/.test(hd)) errs.push('header order: ' + hd);
      const lbl = await p.evaluate(() => [document.getElementById('dcLbl').textContent, document.querySelector('#acctBtn .lg').textContent].join(' | '));
      if (lbl !== 'Join Discord | Log in with Discord') errs.push('header labels: ' + lbl);
      await p.evaluate(() => window.HFHSearch.open('client')); await p.waitForTimeout(1500);
      const first = await p.evaluate(() => { const e = document.querySelector('#hfhs-list [role="option"]'); return e ? e.textContent : ''; });
      if (!/HFH Client/.test(first)) errs.push('search "client": first hit is ' + JSON.stringify(first.slice(0, 60)));
      await p.keyboard.press('Enter'); await p.waitForURL('**/client/download/', { timeout: 15000 });
      await p.goto(`${BASE}/index.html#client`, { waitUntil: 'load', timeout: 60000 }); await p.waitForURL('**/client/download/', { timeout: 15000 });
      // Ältere Versionen (17.12.2026): Tabelle mit mindestens einer Zeile, nur Versionen ab 1.2.10
      const old = await p.evaluate(() => [...document.querySelectorAll('#oldTab tbody tr td.v')].map(e => e.textContent));
      if (!old.length) errs.push('download page: no older versions listed');
      const cmp = v => v.split('.').map(Number), lt = (a, b) => { a = cmp(a); b = cmp(b); for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] < b[i]; return false; };
      old.filter(v => lt(v, '1.2.10')).forEach(v => errs.push('download page: version ' + v + ' must not be offered (only 1.2.10 and newer)'));
    } catch (e) { errs.push('load: ' + e.message.split('\n')[0]); }
    n++; const u = [...new Set(errs)];
    console.log((u.length ? 'FAIL ' : 'ok   ') + 'client download findable' + (u.length ? '\n  ' + u.join('\n  ') : ''));
    if (u.length) bad.push('client'); await c4.close();
  }
  // Team Builder fest in der Leiste oben und unten am Handy (17.12.2026, Emder: meistgenutzte Seite)
  if (!process.env.ONLY) for (const vp of [{ width: 1280, height: 900 }, { width: 1000, height: 800 }, { width: 390, height: 800 }]) {
    const c5 = await b.newContext({ viewport: vp, locale: 'en-US', isMobile: vp.width < 600, hasTouch: vp.width < 600 }), p = await c5.newPage(), errs = [];
    p.on('pageerror', e => errs.push('pageerror: ' + (e.message || e)));
    try {
      await p.goto(`${BASE}/index.html`, { waitUntil: 'load', timeout: 60000 }); await p.waitForTimeout(WAIT);
      const sel = vp.width < 900 ? '#bottom a[href="#wiki/team-builder"]' : '#bar > a.tab.tb';
      if (!(await p.$(sel))) errs.push('team builder tab missing');
      else {
        if (vp.width >= 900 && await p.evaluate(() => { const e = document.getElementById('bar'); return e.scrollWidth > e.clientWidth; })) errs.push('top bar overflows');
        if (vp.width >= 900 && !(await p.$('#bar > a.tab.cl[href="/client/download/"]'))) errs.push('client tab missing');
        await p.click(sel); await p.waitForTimeout(1500);
        const got = await p.evaluate(s => location.hash + ' ' + (document.querySelector(s).classList.contains('cur') ? 'cur' : 'not-cur'), sel);
        if (got !== '#wiki/team-builder cur') errs.push('after click: ' + got);
      }
    } catch (e) { errs.push('load: ' + e.message.split('\n')[0]); }
    n++; const u = [...new Set(errs)];
    console.log((u.length ? 'FAIL ' : 'ok   ') + `team builder tab (${vp.width}px)` + (u.length ? '\n  ' + u.join('\n  ') : ''));
    if (u.length) bad.push('team-builder-tab'); await c5.close();
  }
  // Bereich Teams in Spalten (17.12.2026, Emder: „wo ist der Peak-Simulator, wo der CC-Simulator?“): links CC, rechts Peak, Rest darunter;
  // Aufklapp-Menü genauso, Anpassen zeigt die Spalten als Zwischenüberschriften, der Schalter CC | Peak oben geht in beide Richtungen
  if (!process.env.ONLY) for (const vp of [{ width: 1280, height: 900 }, { width: 390, height: 800 }]) {
    const c6 = await b.newContext({ viewport: vp, locale: 'en-US', isMobile: vp.width < 600, hasTouch: vp.width < 600 }), p = await c6.newPage(), errs = [];
    p.on('pageerror', e => errs.push('pageerror: ' + (e.message || e)));
    try {
      await p.goto(`${BASE}/index.html#teams`, { waitUntil: 'load', timeout: 60000 }); await p.waitForTimeout(WAIT);
      for (const [g, id] of [['cc', 'cc/lineup'], ['cc', 'cc/inventory'], ['peak', 'peak/lineup'], ['peak', 'peak/meta'], ['peak', 'peak/inventory']])
        if (!(await p.$(`#area .cols2 .col-${g} a.card[href="#${id}"]`))) errs.push(`overview: ${id} not in column ${g}`);
      if (!(await p.$('#area .cards.sm a.card[href="#wiki/team-builder"]'))) errs.push('overview: team builder not below the columns');
      const side = await p.evaluate(() => { const r = g => { const a = document.querySelector('#area .col-' + g).getBoundingClientRect(); return a.left; }; return r('cc') < r('peak'); });
      if (!side) errs.push('overview: CC is not left of Peak');
      if (vp.width >= 900) {
        for (const [g, id] of [['cc', 'cc/lineup'], ['peak', 'peak/lineup'], ['both', 'wiki/team-builder']])
          if (!(await p.$(`#bar .dd[data-a="teams"] ul[data-g="${g}"] a[href="#${id}"]`))) errs.push(`menu: ${id} not under ${g}`);
        await p.click('#prefBtn'); await p.waitForTimeout(500);
        const heads = await p.evaluate(() => [...document.querySelectorAll('#prefs [data-a="teams"] .pgh')].length);
        if (heads !== 3) errs.push('customize: expected 3 column headings in Teams, got ' + heads);
        if (!(await p.$('#prefs input[data-id="peak/lineup"]')) || !(await p.$('#prefs input[data-id="cc/lineup"]'))) errs.push('customize: CC and Peak simulator need their own tick box');
        await p.keyboard.press('Escape');
        await p.goto(`${BASE}/index.html#peak/lineup`, { waitUntil: 'load', timeout: 60000 }); await p.waitForTimeout(WAIT);
        const cur = await p.evaluate(() => { const e = document.querySelector('#side [aria-current="page"]'); return e ? e.getAttribute('href') : ''; });
        if (cur !== '#peak/lineup') errs.push('side menu marks ' + cur + ' on #peak/lineup');
        await p.click('#crumbs .twsw [data-tw="cc/lineup"]'); await p.waitForTimeout(1500);
        const got = await p.evaluate(() => location.hash); if (got !== '#cc/lineup') errs.push('switch to CC: ' + got);
        await p.click('#crumbs .twsw [data-tw="peak/lineup"]'); await p.waitForTimeout(1500);
        const got2 = await p.evaluate(() => location.hash); if (got2 !== '#peak/lineup') errs.push('switch to Peak: ' + got2);
      }
    } catch (e) { errs.push('load: ' + e.message.split('\n')[0]); }
    n++; const u = [...new Set(errs)];
    console.log((u.length ? 'FAIL ' : 'ok   ') + `teams columns (${vp.width}px)` + (u.length ? '\n  ' + u.join('\n  ') : ''));
    if (u.length) bad.push('teams-columns'); await c6.close();
  }
  await b.close(); server.close();
  console.log(`\n${n - bad.length}/${n} pages without errors` + (bad.length ? ': failed ' + bad.join(', ') : ''));
  process.exit(bad.length ? 1 : 0);
})();
