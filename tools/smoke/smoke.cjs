// Smoke test for the Hub: opens every sub page (PAGES in index.html) in headless Chromium and fails on JS errors.
// Run: node tools/smoke/smoke.cjs [hub-root]   (needs playwright; GitHub Action .github/workflows/smoke.yml runs it on every push/PR)
// Ignored: failed resource loads (fonts, /chat-api: the Cloudflare functions do not run on the local server).
// The pages get the real headers from _headers: whatever the protection rule there does not know counts as an error.
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const { read, headersFor } = require('./headers.cjs');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const WAIT = +(process.env.WAIT || 4000);
// Unterseiten und Adressen laufen in JOBS Browser-Fenstern gleichzeitig (22.12.2026, vorher nacheinander: ca. 9,5 Min.)
const JOBS = Math.max(1, +(process.env.JOBS || 4));
const src = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const PAGES = eval('(' + src.slice(src.indexOf('const PAGES = {') + 14, src.indexOf('};', src.indexOf('const PAGES = {')) + 1) + ')');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const RULES = read(ROOT);
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { ...headersFor(RULES, q.url.split('?')[0]), 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
// Videos laden erst beim Abspielen, nie von selbst (22.12.2026: das Rundgang-Video zog bei jedem Besuch der Startseite rund 10 MB)
const VIDEO = /\/wiki\/vid\/.*\.(ts|mp4)(\?|$)/;
const noVideo = (p, errs) => p.on('request', r => { if (VIDEO.test(r.url())) errs.push('video loads by itself: ' + r.url().replace(/^.*\/wiki\/vid\//, '').split('/')[0]); });
const watch = c => c.addInitScript(() => addEventListener('securitypolicyviolation', e => console.error(`not in _headers: ${e.effectiveDirective} ${e.blockedURI} (${e.sourceFile || location.pathname}:${e.lineNumber})`)));
const IGNORE = [/Failed to load resource/i, /net::ERR_/i, /chat-api/i];
(async () => {
  await new Promise(ok => server.listen(0, '127.0.0.1', ok)); const BASE = `http://127.0.0.1:${server.address().port}`;
  const b = await chromium.launch();
  const bad = []; let n = 0;  // n zählt Unterseiten + Hüllen-Adressen
  // Jedes Fenster hat einen eigenen Kontext (eigener localStorage), damit sich die Seiten nicht gegenseitig das Profil umstellen
  const pool = async (list, opt, fn) => {
    const q = list.slice();
    await Promise.all(Array.from({ length: Math.min(JOBS, q.length) }, async () => {
      const c = await b.newContext(opt); await watch(c);
      while (q.length) await fn(c, q.shift());
      await c.close();
    }));
  };
  const SUBS = Object.keys(PAGES).filter(t => !process.env.ONLY || process.env.ONLY.split(',').includes(t)).flatMap(tab => PAGES[tab].map(pg => [tab, pg]));
  await pool(SUBS, { viewport: { width: 1280, height: 900 }, locale: 'en-US' }, async (c, [tab, pg]) => {
    const p = await c.newPage(), errs = [], where = `#${tab}/${pg}`;
    noVideo(p, errs);
    p.on('pageerror', e => errs.push('pageerror: ' + (e.message || e)));
    p.on('console', m => { if (m.type() === 'error' && !IGNORE.some(rx => rx.test(m.text()))) errs.push('console: ' + m.text()); });
    try { await p.goto(`${BASE}/index.html${where}`, { waitUntil: 'load', timeout: 60000 }); await p.waitForTimeout(WAIT); }
    catch (e) { errs.push('load: ' + e.message.split('\n')[0]); }
    n++; const u = [...new Set(errs)];
    console.log((u.length ? 'FAIL ' : 'ok   ') + where + (u.length ? '\n  ' + u.slice(0, 5).join('\n  ') : ''));
    if (u.length) bad.push(where); await p.close();
  });
  // Hülle (Umbau 13.12.2026): Bereichs-Übersichten, Kurzadressen, alte deutsche Links, Handy + Deutsch
  const ROUTES = [['cc-home', 'cc-home'], ['peak-home', 'peak-home'], ['pulls', 'pulls'], ['cards', 'cards'], ['exercising', 'exercising'], ['tiers', 'wiki/tier-list'], ['events', 'events'], ['more', 'more'], ['pro', 'pro'],
    ['teams', 'cc-home'], ['tools', 'pulls'], ['calculators', 'pulls'],   // alte Bereichs-Adressen (bis 17.12.2026)
    ['players', 'wiki/players'], ['perfect-potentials', 'cc/potentials'], ['pot/perfect', 'cc/potentials'], ['pot/perfect-peak', 'peak/potentials'], ['reso/cc', 'cc/resonance'], ['peak/resonance', 'peak/resonance'], ['resonance', 'cc/resonance'], ['cc/potential-guide', 'cc/potentials'], ['cc-simulator', 'cc/lineup'], ['peak-meta', 'peak/meta'], ['cc/meta', 'cc/meta'], ['videos', 'wiki/videos'], ['cc-videos', 'wiki/cc-videos'], ['peak-videos', 'wiki/peak-videos'], ['which-sp', 'me/pick'], ['welche-sp', 'me/pick'],
    ['wiki/spieler', 'wiki/players'], ['wiki/kommende-events', 'wiki/events'], ['cc/bestes-team', 'cc/best-team'], ['peak/aufstellung', 'peak/lineup'],
    ['vs/5501-5902', 'me/compare/5501-5902'], ['compare/5701-5501-jp', 'me/compare/5701-5501-jp'], ['vergleich?a=5501&b=5902', 'me/compare/5501-5902'],   // Zwei Karten vergleichen (23.12.2026): beide Karten bleiben in der Adresse
    ['wiki/player-1101', 'wiki/player-1101'], ['', 'wiki/home']];
  // Ohne Adresse öffnet die Hülle die zuletzt benutzte App (hfh3in1:tab), beim ersten Besuch die Startseite: darum ein eigenes, frisches Fenster.
  // Vorher (bis 23.12.2026) hing das Ergebnis davon ab, welches der JOBS Fenster gerade frei wurde und was es zuletzt offen hatte.
  const LISTS = [ROUTES.filter(r => r[0]), ROUTES.filter(r => !r[0])];
  if (!process.env.ONLY) for (const [vp, loc] of [[{ width: 1280, height: 900 }, 'en-US'], [{ width: 390, height: 800 }, 'de-DE']]) for (const list of LISTS) {
    await pool(list, { viewport: vp, locale: loc, isMobile: vp.width < 600, hasTouch: vp.width < 600 }, async (c2, [from, to]) => {
      const p = await c2.newPage(), errs = [], where = `#${from} (${vp.width}px)`;
      noVideo(p, errs);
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
    });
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
      await p.goto(`${BASE}/index.html#more`, { waitUntil: 'load', timeout: 60000 }); await p.waitForTimeout(WAIT);
      if (!(await p.$('#bar .dd[data-a="more"] a[href="/client/download/"]'))) errs.push('menu entry missing');
      if (!(await p.$('#area a.card[href="/client/download/"]'))) errs.push('overview card missing');
      // Statusseite (24.12.2026): steht genauso im Menü, in der Übersicht und unter "#status"
      if (!(await p.$('#bar .dd[data-a="more"] a[href="/status/"]')) || !(await p.$('#area a.card[href="/status/"]'))) errs.push('status page missing in menu or overview');
      const hd = await p.evaluate(() => [...document.querySelectorAll('#top > *')].filter(e => !e.hidden).map(e => e.id || e.className).join(' '));
      if (!/dcBtn.*acctBtn$/.test(hd)) errs.push('header order: ' + hd);
      const lbl = await p.evaluate(() => [document.getElementById('dcLbl').textContent, document.querySelector('#acctBtn .lg').textContent].join(' | '));
      if (lbl !== 'Join Discord | Log in with Discord') errs.push('header labels: ' + lbl);
      await p.evaluate(() => window.HFHSearch.open('client')); await p.waitForTimeout(1500);
      const first = await p.evaluate(() => { const e = document.querySelector('#hfhs-list [role="option"]'); return e ? e.textContent : ''; });
      if (!/HFH Client/.test(first)) errs.push('search "client": first hit is ' + JSON.stringify(first.slice(0, 60)));
      await p.keyboard.press('Enter'); await p.waitForURL('**/client/download/', { timeout: 15000 });
      await p.goto(`${BASE}/index.html#status`, { waitUntil: 'load', timeout: 60000 }); await p.waitForURL('**/status/', { timeout: 15000 });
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
  // Team Builder fest in der Leiste oben (17.12.2026, Emder: meistgenutzte Seite), am Handy im Menü ☰ (24.12.2026: dort gehört die Mitte der Leiste „Mein Team“)
  if (!process.env.ONLY) for (const vp of [{ width: 1280, height: 900 }, { width: 1000, height: 800 }, { width: 390, height: 800 }]) {
    const c5 = await b.newContext({ viewport: vp, locale: 'en-US', isMobile: vp.width < 600, hasTouch: vp.width < 600 }), p = await c5.newPage(), errs = [];
    p.on('pageerror', e => errs.push('pageerror: ' + (e.message || e)));
    try {
      await p.goto(`${BASE}/index.html`, { waitUntil: 'load', timeout: 60000 }); await p.waitForTimeout(WAIT);
      const sel = vp.width < 900 ? '#side > a[href="#wiki/team-builder"]' : '#bar > a.tab.tb';
      if (vp.width < 900) { await p.click('#menuBtn'); await p.waitForTimeout(400); }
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
  // Hauptleiste nach Spielerfragen (17.12.2026, von Emder gewählt): Home, CC, Peak, Team Builder, Diamonds & pulls, Characters,
  // Events & codes, Client, More. Am Handy unten: Home, CC, Peak, Builder, More (öffnet das Menü). „My cards“ ist für Einsteiger sichtbar.
  if (!process.env.ONLY) for (const [vp, pro] of [[{ width: 1440, height: 900 }, 0], [{ width: 1280, height: 900 }, 1], [{ width: 1000, height: 800 }, 1], [{ width: 900, height: 800 }, 1], [{ width: 390, height: 800 }, 0]]) {
    const c6 = await b.newContext({ viewport: vp, locale: 'en-US', isMobile: vp.width < 600, hasTouch: vp.width < 600 }), p = await c6.newPage(), errs = [];
    p.on('pageerror', e => errs.push('pageerror: ' + (e.message || e)));
    if (pro) await p.addInitScript(() => { try { localStorage.setItem('hfh:pro', '1'); } catch (e) {} });
    try {
      await p.goto(`${BASE}/index.html`, { waitUntil: 'load', timeout: 60000 }); await p.waitForTimeout(WAIT);
      if (vp.width >= 900) {
        const seq = await p.evaluate(() => { const o = []; for (const e of document.getElementById('bar').children) { if (e.classList.contains('bfill') || e.classList.contains('bsep')) break; o.push(e.dataset.a || (e.dataset.t ? 't:' + e.dataset.t : '') || (e.classList.contains('tb') ? 'tb' : e.classList.contains('cl') ? 'cl' : 'home')); } return o.join(' '); });
        // „Exercising questions“ ist ab Werk ein eigener Reiter (Emder 22.12.2026), eigene Reiter stehen hinter den Bereichen
        const want = 'home cl cc-home peak-home tb pulls cards events exercising tiers' + (pro ? ' pro' : '') + ' t:wiki/exercising-questions more';
        if (seq !== want) errs.push('top bar order: ' + seq);
        if (await p.evaluate(() => { const e = document.getElementById('bar'); return e.scrollWidth > e.clientWidth; })) errs.push('top bar overflows');
        // Emojis vor den Reitern (Emder 17.12.2026): bei 1440 px und 1280 px sichtbar, erst bei sehr enger Leiste weg (fitBar, Stufe f3)
        if (vp.width >= 1280 && !(await p.evaluate(() => [...document.querySelectorAll('#bar > a.tab .ti, #bar > .dd > a.tab .ti')].every(e => e.offsetWidth > 0)))) errs.push('top bar: emojis hidden');
        for (const [a, id] of [['cc-home', 'cc/lineup'], ['cc-home', 'cc/ai-coach'], ['peak-home', 'peak/lineup'], ['peak-home', 'peak/meta'], ['pulls', 'wiki/diamond-calculator'], ['pulls', 'me/save'], ['pulls', 'me/pick'], ['cards', 'wiki/players'], ['cards', 'me/compare'], ['events', 'wiki/codes'], ['exercising', 'wiki/exercising-bot'], ['tiers', 'wiki/tier-list'], ['tiers', 'cc/tierlist'], ['tiers', 'peak/tierlist'], ['more', 'scan/account'], ['more', 'wiki/team-builder']])
          if (!(await p.$(`#bar .dd[data-a="${a}"] a[href="#${id}"]`))) errs.push(`menu: ${id} not under ${a}`);
        if (!(await p.$('#bar a.tab.own[data-t="wiki/exercising-questions"]'))) errs.push('own tab “Exercising questions” missing');
        // Sprache und Ansicht stehen in der Kopfleiste (22.12.2026), nicht mehr in der Leiste mit den Reitern
        if (!(await p.isVisible('#top #topopts .langSel')) || !(await p.isVisible('#top #topopts .mode'))) errs.push('language / view not in the header');
        if (await p.$('#bar .langSel, #bar .mode')) errs.push('language / view still in the tab bar');
        if (await p.evaluate(() => { const e = document.getElementById('top'); return e.scrollWidth > e.clientWidth + 1; })) errs.push('header overflows');
        // CC und Peak haben dieselben Punkte in derselben Reihenfolge (Emder 17.12.2026), erst danach kommt, was es nur auf einer Seite gibt.
        // 22.12.2026: sieben statt sechs, die Resonanz-Seite (reicht R2?) steht auf beiden Seiten nach den Potentials
        const six = a => p.evaluate(a => [...new Set([...document.querySelectorAll(`#bar .dd[data-a="${a}"] a[href^="#"]`)].map(e => e.getAttribute('href').slice(1)).filter(h => h.includes('/')))].slice(0, 7).join(' '), a);
        const ccSix = await six('cc-home'), pkSix = await six('peak-home');
        if (ccSix !== 'cc/lineup cc/potentials cc/resonance cc/meta cc/ai-coach cc/inventory wiki/cc-videos') errs.push('CC menu order: ' + ccSix);
        if (pkSix !== 'peak/lineup peak/potentials peak/resonance peak/meta peak/ai-coach peak/inventory wiki/peak-videos') errs.push('Peak menu order: ' + pkSix);
      } else {
        const bot = await p.evaluate(() => [...document.getElementById('bottom').children].map(e => e.getAttribute('href') || '.' + e.className.split(' ')[0]).join(' '));
        if (bot !== '#wiki/home #cc-home #me/for-you #peak-home #me') errs.push('bottom bar: ' + bot);   // mehr dazu: tools/hub/leiste-test.cjs
        const fit = await p.evaluate(() => [...document.getElementById('bottom').children].every(e => e.scrollWidth <= e.clientWidth + 1));
        if (!fit) errs.push('bottom bar: a label does not fit');
        await p.click('#menuBtn'); await p.waitForTimeout(500);
        if (!(await p.evaluate(() => document.body.classList.contains('drawer')))) errs.push('☰ does not open the menu');
        for (const a of ['pulls', 'cards', 'events', 'more']) if (!(await p.$(`#side .area[data-a="${a}"]`))) errs.push('menu: section ' + a + ' missing');
        await p.click('#shade', { position: { x: 380, y: 300 } }); await p.waitForTimeout(300);
        await p.click('#bottom a[href="#cc-home"]'); await p.waitForTimeout(1500);
        if (!(await p.$('#area.on a.card[href="#cc/lineup"]'))) errs.push('CC overview: simulator card missing');
        await p.click('#bottom a[href="#peak-home"]'); await p.waitForTimeout(1500);
        if (!(await p.$('#area.on a.card[href="#peak/lineup"]')) || !(await p.$('#area.on a.card[href="#peak/meta"]'))) errs.push('Peak overview: simulator or meta card missing');
      }
      if (vp.width === 1440) {
        await p.click('#prefBtn'); await p.waitForTimeout(500);
        for (const id of ['peak/lineup', 'cc/lineup', 'scan/account']) if (!(await p.$(`#prefs input[data-id="${id}"]`))) errs.push('customize: no tick box for ' + id);
        if (!(await p.evaluate(() => { const e = document.querySelector('#prefs input[data-id="scan/account"]'); return e && e.checked; }))) errs.push('customize: “My cards” must be ticked in the beginner view');
        // jede Seite als eigener Hauptreiter mit eigenem Emoji (Emder 22.12.2026)
        await p.selectOption('#prefs select[data-move="cc/meta"]', '__tab'); await p.waitForTimeout(300);
        await p.click('#prefs [data-ico="cc/meta"]'); await p.click('#prefs .icopick [data-e="🔥"]'); await p.waitForTimeout(300);
        const own = await p.evaluate(() => { const e = document.querySelector('#bar a.tab.own[data-t="cc/meta"]'); return e ? e.textContent.trim() : ''; });
        if (!own.startsWith('🔥')) errs.push('customize: own tab for CC meta missing or without its emoji: ' + own);
        if (await p.$('#bar .dd[data-a="cc-home"] a[href="#cc/meta"]')) errs.push('customize: own tab still listed in the CC menu');
        await p.click('#prefs [data-untab="cc/meta"]'); await p.waitForTimeout(300);
        if (await p.$('#bar a.tab.own[data-t="cc/meta"]') || !(await p.$('#bar .dd[data-a="cc-home"] a[href="#cc/meta"]'))) errs.push('customize: “Back into the menu” failed');
        await p.keyboard.press('Escape');
        // Reiter mit der Maus ziehen wie Browser-Tabs (Emder 22.12.2026): „Exercising questions“ vor CC, Reihenfolge bleibt gespeichert
        const from = await p.locator('#bar > [data-k="t:wiki/exercising-questions"]').boundingBox(), to = await p.locator('#bar > [data-k="cc-home"]').boundingBox();
        const before = await p.evaluate(() => location.hash);
        await p.mouse.move(from.x + from.width / 2, from.y + from.height / 2); await p.mouse.down();
        await p.mouse.move(to.x + 3, from.y + from.height / 2, { steps: 12 }); await p.mouse.up(); await p.waitForTimeout(400);
        const order = () => p.evaluate(() => [...document.getElementById('bar').children].map(e => e.dataset.k).filter(Boolean));
        const after = await order();
        if (after.indexOf('t:wiki/exercising-questions') > after.indexOf('cc-home')) errs.push('drag tab: order unchanged ' + after.join(' '));
        if (await p.evaluate(() => location.hash) !== before) errs.push('drag tab: opened the page');
        if (!(await p.evaluate(() => (JSON.parse(localStorage.getItem('hfh:ui') || '{}').order || {}).bar))) errs.push('drag tab: order not saved');
        await p.goto(`${BASE}/index.html#peak/lineup`, { waitUntil: 'load', timeout: 60000 }); await p.waitForTimeout(WAIT);
        if (await p.isVisible('#side')) errs.push('unexpected desktop sidebar');
        const cur = await p.evaluate(() => { const e = document.querySelector('#bar .dd [aria-current="page"]'); return e ? e.getAttribute('href') : ''; });
        if (cur !== '#peak/lineup') errs.push('top menu marks ' + cur + ' on #peak/lineup');
        if (!(await p.$('#bar .dd.cur[data-a="peak-home"]'))) errs.push('Peak tab not marked on #peak/lineup');
        await p.click('#crumbs .twsw [data-tw="cc/lineup"]'); await p.waitForTimeout(1500);
        const got = await p.evaluate(() => location.hash); if (got !== '#cc/lineup') errs.push('switch to CC: ' + got);
        if (!(await p.$('#bar .dd.cur[data-a="cc-home"]'))) errs.push('CC tab not marked on #cc/lineup');
        await p.click('#crumbs .twsw [data-tw="peak/lineup"]'); await p.waitForTimeout(1500);
        const got2 = await p.evaluate(() => location.hash); if (got2 !== '#peak/lineup') errs.push('switch to Peak: ' + got2);
        // „CC meta“ = CC-Simulator im Profil „Best teams“; „CC simulator“ führt zurück ins eigene Profil, die Adresse folgt dem Profil
        const ccProf = () => p.frames().find(f => /\/cc\/(index\.html)?(#.*)?$/.test(f.url())).evaluate(() => HFH.ccApi().S.prof);
        const sideCur = () => p.evaluate(() => { const e = document.querySelector('#bar .dd [aria-current="page"]'); return (e ? e.getAttribute('href') : '') + ' ' + location.hash; });
        await p.goto(`${BASE}/index.html#cc/meta`, { waitUntil: 'load', timeout: 60000 }); await p.waitForTimeout(1500);
        if (await ccProf() !== 'best') errs.push('#cc/meta does not open “Best teams”');
        if (await sideCur() !== '#cc/meta #cc/meta') errs.push('#cc/meta: menu and address show ' + await sideCur());
        await p.hover('#bar .dd[data-a="cc-home"] > .tab');
        await p.click('#bar .dd[data-a="cc-home"] a[href="#cc/lineup"]'); await p.waitForTimeout(1200);
        if (await ccProf() === 'best' || await sideCur() !== '#cc/lineup #cc/lineup') errs.push('“CC simulator” after CC meta: ' + await ccProf() + ' ' + await sideCur());
        await p.frames().find(f => /\/cc\/(index\.html)?(#.*)?$/.test(f.url())).click('[data-prof="best"]'); await p.waitForTimeout(600);
        if (await sideCur() !== '#cc/meta #cc/meta') errs.push('“Best teams” inside the simulator: menu and address show ' + await sideCur());
        await p.click('#crumbs .twsw [data-tw="peak/meta"]'); await p.waitForTimeout(1500);
        if (await p.evaluate(() => location.hash) !== '#peak/meta') errs.push('CC meta: switch to Peak meta failed');
      }
    } catch (e) { errs.push('load: ' + e.message.split('\n')[0]); }
    n++; const u = [...new Set(errs)];
    console.log((u.length ? 'FAIL ' : 'ok   ') + `main bar (${vp.width}px${pro ? ', pro view' : ''})` + (u.length ? '\n  ' + u.join('\n  ') : ''));
    if (u.length) bad.push('main-bar'); await c6.close();
  }
  await b.close(); server.close();
  console.log(`\n${n - bad.length}/${n} pages without errors` + (bad.length ? ': failed ' + bad.join(', ') : ''));
  process.exit(bad.length ? 1 : 0);
})();
