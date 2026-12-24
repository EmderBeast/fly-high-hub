// Läuft der Hub mit den Kopfzeilen aus _headers? (23.12.2026)   node tools/smoke/header-page-test.cjs   (braucht playwright, rund 40 s)
//   - jede Seite des Hubs einzeln geöffnet: nichts verstößt gegen die Schutz-Regel (die Unterseiten in der Hülle prüft smoke.cjs)
//   - die Hülle zeigt CC, Peak und Wiki im Rahmen, am PC und am Handy; fremde Seiten dürfen den Hub nicht einrahmen
//   - Videos aus /wiki/vid laufen an, gespeicherte Seiten vom Service Worker tragen dieselben Kopfzeilen
//   - ein echter Verstoß kommt bei functions/api/csp.js an, auf beiden Wegen der Browser (report-uri und report-to)
'use strict';
const { chromium } = require('playwright'), http = require('http'), https = require('https'), fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto');
const { execFileSync } = require('child_process'), { read, headersFor } = require('./headers.cjs');
const ROOT = path.resolve(__dirname, '..', '..'), RULES = read(ROOT), JOBS = Math.max(1, +(process.env.JOBS || 3));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
let bad = 0; const T0 = Date.now(), ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t + (process.env.ZEIT ? ` [${((Date.now() - T0) / 1000).toFixed(1)} s]` : '')); if (!c) bad++; };

(async () => {
  const { onRequest: csp } = await import('../../functions/api/csp.js'), { fakeD1 } = await import('../client/d1.mjs'), { db, raw } = fakeD1({ slow: false });
  // Wie die echte Seite: Dateien mit den Kopfzeilen aus _headers, unbekannte Adressen bekommen 404.html, /api/csp ist der echte Dienst
  const serve = (q, r) => {
    const url = new URL(q.url, 'http://' + q.headers.host), p = decodeURIComponent(url.pathname);
    if (p === '/api/csp') { const c = []; q.on('data', x => c.push(x)); q.on('end', async () => { const a = await csp({ env: { ACCOUNTS_DB: db }, request: new Request('https://' + q.headers.host + '/api/csp', { method: q.method, headers: { 'content-type': q.headers['content-type'] || '' }, body: q.method === 'POST' ? Buffer.concat(c) : undefined }) }); r.writeHead(a.status); r.end(); }); return; }
    if (p.startsWith('/api/')) { r.writeHead(404, { 'content-type': 'application/json' }); return r.end('{}'); }
    if (/^\/wiki\/vid\/.*\.m3u8$/.test(p)) { r.writeHead(200, { 'content-type': 'application/vnd.apple.mpegurl' }); return r.end('#EXTM3U\n#EXT-X-VERSION:3\n#EXT-X-TARGETDURATION:2\n#EXTINF:2,\nf_000.ts\n#EXT-X-ENDLIST\n'); }
    let f = path.join(ROOT, p.endsWith('/') ? p + 'index.html' : p), s = 200;
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { f = path.join(ROOT, '404.html'); s = 404; }
    const h = { ...headersFor(RULES, url.pathname), 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' };
    if (url.searchParams.has('nur-uri')) h['content-security-policy-report-only'] = h['content-security-policy-report-only'].replace(/; report-to \w+/, '');   // so liest es ein Browser ohne report-to
    r.writeHead(s, h); fs.createReadStream(f).pipe(r);
  };
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hfh-tls-')), key = path.join(tmp, 'k.pem'), crt = path.join(tmp, 'c.pem');
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', '/CN=localhost', '-addext', 'subjectAltName=DNS:localhost,IP:127.0.0.1', '-keyout', key, '-out', crt], { stdio: 'ignore' });
  const tls = { key: fs.readFileSync(key), cert: fs.readFileSync(crt) }, pin = crypto.createHash('sha256').update(new crypto.X509Certificate(tls.cert).publicKey.export({ type: 'spki', format: 'der' })).digest('base64'); fs.rmSync(tmp, { recursive: true });
  const up = s => new Promise(done => s.listen(0, '127.0.0.1', () => done(s.address().port)));
  const site = http.createServer(serve), safe = https.createServer(tls, serve), other = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.end(`<title>fremd</title><iframe src="${BASE}/legal/"></iframe>`); });
  const BASE = 'http://127.0.0.1:' + await up(site), SAFE = 'https://localhost:' + await up(safe), OTHER = 'http://localhost:' + await up(other);
  const b = await chromium.launch(), args = ['--ignore-certificate-errors-spki-list=' + pin, '--short-reporting-delay'];
  const open = async (opt = {}, br = b) => {
    const c = await br.newContext({ viewport: { width: 1280, height: 900 }, locale: 'en-US', serviceWorkers: 'block', ...opt }); c.seen = [];
    await c.exposeBinding('__v', (s, v) => { c.seen.push(v); });
    await c.addInitScript(() => addEventListener('securitypolicyviolation', e => window.__v(`${location.pathname}: ${e.effectiveDirective} ${e.blockedURI} (${(e.sourceFile || '').split('/').slice(3).join('/')}:${e.lineNumber})`)));
    await c.route(u => u.hostname !== '127.0.0.1' && u.hostname !== 'localhost', r => r.abort()); return c;
  };
  const pool = async (list, fn) => { const q = list.slice(); await Promise.all(Array.from({ length: Math.min(JOBS, q.length) }, async () => { while (q.length) await fn(q.shift()); })); };
  const rows = () => { try { return raw.prepare(`SELECT rule, page, what, n FROM csp_reports ORDER BY page`).all().map(x => ({ ...x })); } catch { return []; } };

  // ---------- jede Seite einzeln ----------
  // Von den festen Seiten (tools/seiten) reichen je Art die Übersicht und zwei Beispiele: alle kommen aus einer Vorlage, jede einzelne prüft tools/seiten/seiten-test.cjs
  const many = {}, probe = u => { const m = u.match(/^\/(players|memories|bonds|schools|banners)\/[^/]+\/$/); return !m || (many[m[1]] = (many[m[1]] || 0) + 1) <= 2; };
  const pages = execFileSync('git', ['ls-files', '-z', '--', '*.html'], { cwd: ROOT, encoding: 'utf8' }).split('\0').filter(f => f && !f.startsWith('tools/') && f !== 'index.html').map(f => '/' + f.replace(/(^|\/)index\.html$/, '$1')).filter(probe);
  const c1 = await open(); await c1.route(u => u.pathname === '/' || u.pathname === '/index.html', r => r.fulfill({ contentType: 'text/html', body: '<title>Hub</title>' }));   // Weiterleitungen auf die Hülle: nur bis dorthin
  let direct = 0; const broken = [];
  await pool([...pages, '/gibt/es/nicht'], async u => { const p = await c1.newPage(); p.on('pageerror', e => broken.push(u + ' ' + e.message.split('\n')[0]));
    try { const r = await p.goto(BASE + u, { waitUntil: 'load', timeout: 45000 }); if (r.headers()['x-frame-options'] !== 'SAMEORIGIN') broken.push(u + ' ohne Kopfzeilen'); await p.waitForTimeout(700); if (new URL(p.url()).pathname !== '/') direct++; } catch (e) { broken.push(u + ' ' + e.message.split('\n')[0]); }
    await p.close(); });
  const list = a => [...new Set(a)].slice(0, 12).map(x => '\n       ' + x).join('');
  ok(pages.length > 70 && direct > 15 && !broken.length, `${pages.length} Seiten einzeln geöffnet, ${direct} davon eigene Seiten, der Rest führt in die Hülle` + list(broken));
  ok(!c1.seen.length, 'keine lädt etwas, das in _headers fehlt' + list(c1.seen)); await c1.close();

  // ---------- die Hülle mit ihren Rahmen, PC und Handy ----------
  const PHONE = { viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true, locale: 'de-DE', userAgent: 'Mozilla/5.0 (Linux; Android 14; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0.0.0 Mobile Safari/537.36' };
  await pool(['cc/lineup', 'peak/lineup', 'wiki/home'].flatMap(h => [[h, {}], [h, PHONE]]), async ([hash, opt]) => { const c = await open(opt), p = await c.newPage(), app = `/${hash.split('/')[0]}/`; let n = 0, pol = '';
    p.on('response', r => { if (new URL(r.url()).pathname === app && r.request().isNavigationRequest()) pol = r.headers()['x-frame-options']; });
    try { await p.goto(`${BASE}/#${hash}`, { waitUntil: 'load' }); const f = await (await p.waitForSelector(`main iframe.on[src*="${app.slice(1)}"]`, { timeout: 30000 })).contentFrame(); await f.waitForFunction(() => document.body && document.body.innerText.length > 300, null, { timeout: 30000 }); n = await f.evaluate(() => document.body.innerText.length); await p.waitForTimeout(1500); } catch (e) { c.seen.push(e.message.split('\n')[0]); }
    ok(n > 300 && pol === 'SAMEORIGIN' && !c.seen.length, `#${hash} ${opt === PHONE ? 'am Handy' : 'am PC'}: Rahmen offen, kein Verstoß` + list(c.seen)); await c.close(); });

  // ---------- Videos ----------
  { const c = await open(), p = await c.newPage(); await p.goto(BASE + '/#wiki/home', { waitUntil: 'load' }); let got = '';
    try { const f = await (await p.waitForSelector('main iframe.on[src*="wiki/"]', { timeout: 30000 })).contentFrame(); await (await f.waitForSelector('[data-reihe="videos"]', { timeout: 20000 })).click(); await f.waitForSelector('video', { state: 'attached', timeout: 20000 });   // auf der Startseite stehen die Videos in ihrer Reihe
      await f.evaluate(() => { document.querySelector('video').play().catch(() => {}); });   // der Abspieler lädt erst beim Start (tools/hub/leicht-wiki-test.cjs)
      await f.waitForFunction(() => [...document.querySelectorAll('video')].some(v => v._hls), null, { timeout: 20000 });
      await f.waitForFunction(() => [...document.querySelectorAll('video')].find(v => v._hls)._hls.levels.length > 0, null, { timeout: 15000 });
      got = await f.evaluate(async () => { const v = [...document.querySelectorAll('video')].find(x => x._hls); v._hls.startLoad(); v.play().catch(() => {});
        const m = document.createElement('video'); m.src = '/wiki/vid/x.mp4'; m.preload = 'auto'; document.body.append(m); await new Promise(r => setTimeout(r, 1500)); return v.src.split(':')[0]; }); } catch (e) { got = e.message.split('\n')[0]; }
    ok(got === 'blob' && !c.seen.length, 'Video im Wiki: Abspielliste gelesen, Player startet, mp4 darf laden' + (got === 'blob' ? '' : ' ' + got) + list(c.seen)); await c.close(); }

  // ---------- fremde Seite rahmt den Hub ein ----------
  { const c = await open(), p = await c.newPage(); await p.goto(OTHER); await p.waitForTimeout(800); const f = p.frames()[1], t = await f.evaluate(() => document.body.innerText).catch(() => '');
    ok(!/Privacy|Datenschutz/.test(t) && !f.url().startsWith(BASE), 'eine fremde Seite kann den Hub nicht in einem Rahmen zeigen'); await c.close(); }

  // ---------- Service Worker ----------
  { const c = await open({ serviceWorkers: 'allow' }), p = await c.newPage(); await p.goto(BASE + '/#wiki/home', { waitUntil: 'load' }); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 15000 });
    await p.goto(BASE + '/legal/', { waitUntil: 'load' }); await p.waitForTimeout(500); site.closeAllConnections(); await new Promise(done => site.close(done));   // Server weg
    const r = await p.reload({ waitUntil: 'load' }), h = r.headers();
    ok(r.fromServiceWorker() && h['x-frame-options'] === 'SAMEORIGIN' && /frame-ancestors 'self'/.test(h['content-security-policy']) && /report-uri/.test(h['content-security-policy-report-only']) && /Privacy|Datenschutz/.test(await p.innerText('body')), 'ohne Netz kommt die gespeicherte Seite mit denselben Kopfzeilen'); await c.close(); }

  // ---------- ein echter Verstoß wird gemeldet ----------
  // report-to beachtet nur der ganze Chromium, nicht die kleine Fassung für Tests
  { const before = rows().length, full = await chromium.launch({ channel: 'chromium', args }), c = await open({}, full), p = await c.newPage(), hurt = async u => { await p.goto(SAFE + u, { waitUntil: 'load' }); await p.evaluate(() => { const i = new Image(); i.src = 'https://fremd.example/bild.png?geheim=1'; document.body.append(i); }); };
    const has = async (page, n) => { for (let i = 0; i < 60; i++) { if (c.seen.length >= n && rows().some(r => r.page === page && r.rule === 'img-src' && r.what === 'https://fremd.example')) return c.seen.length === n; await p.waitForTimeout(150); } return false; };   // Seite (seen) und Dienst (rows) melden unabhängig voneinander: auf beide warten
    await hurt('/legal/?nur-uri=1&code=GEHEIM'); ok(before === 0 && await has('/legal/', 1), 'report-uri: ein fremdes Bild wird gemeldet und gezählt ' + JSON.stringify(rows()));
    await hurt('/calculator/?code=GEHEIM'); ok(await has('/calculator/', 2), 'report-to: ebenso ' + JSON.stringify(rows()));
    ok(!/geheim/i.test(JSON.stringify(rows())), 'nichts aus der Adresse nach dem Fragezeichen kommt mit'); await full.close(); }

  await b.close(); safe.closeAllConnections(); safe.close(); other.closeAllConnections(); other.close();
  console.log(bad ? `\n${bad} Fehler` : '\nalles ok'); process.exitCode = bad ? 1 : 0;
})().catch(e => { console.log('FAIL ' + e.stack); process.exit(1); });
