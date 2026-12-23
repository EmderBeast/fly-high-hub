// Bleibt die Startseite leicht? (23.12.2026) Aufruf: node tools/hub/leicht-wiki-test.cjs [Hub-Ordner]
// Braucht playwright. Öffnet das Wiki in der Hülle wie ein Handy beim ersten Besuch (leerer Cache, Englisch) und zählt am eigenen
// Server mit, was die Seite holt, bevor jemand sie berührt. Rot wird der Test, wenn die Startseite wieder schwer wird:
// Video-Abspieler, Rechenkern, volle Spieldaten oder eingebaute Werkzeuge vor der ersten Berührung, oder mehr KB als GRENZE.
// Dazu: das Video holt den Abspieler erst beim Start.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const GRENZE = 460;   // KB ohne Bilder, gepackt wie bei Cloudflare (brotli)
const NIE = [/\/hls\.light\.min\.js/, /\/wiki\/lib\/engine\.js/, /\.m3u8$/, /\/wiki\/vid\/.*\.(ts|mp4|m4s)$/];
const BILD = /\.(webp|jpe?g|png|svg|ico|gif)$/i;
const TYP = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
const PACK = new Set(['.html', '.js', '.css', '.json', '.svg']), packs = new Map();
let holte = [];
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p), x = path.extname(f).toLowerCase();
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { holte.push([p, 0]); r.writeHead(404); return r.end(); }
  let b; if (PACK.has(x)) { b = packs.get(f); if (!b) packs.set(f, b = zlib.brotliCompressSync(fs.readFileSync(f), { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 } })); } else b = fs.readFileSync(f);
  holte.push([p, b.length]);
  r.writeHead(200, { 'content-type': TYP[x] || 'application/octet-stream', 'content-length': b.length, ...(PACK.has(x) ? { 'content-encoding': 'br' } : {}) }); r.end(b);
});
let rot = 0;
const pruef = (ok, was, mehr) => { console.log((ok ? '  ok   ' : '  ROT  ') + was + (ok || !mehr ? '' : ': ' + mehr)); if (!ok) rot++; };
const warte = (ms) => new Promise((ok) => setTimeout(ok, ms));

(async () => {
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok)); const BASE = `http://127.0.0.1:${server.address().port}`;
  const b = await chromium.launch();
  const auf = async (adresse, handy = true, lang = 'en') => {
    const c = await b.newContext({ viewport: handy ? { width: 390, height: 844 } : { width: 1280, height: 900 }, isMobile: handy, hasTouch: handy, serviceWorkers: 'block' });
    await c.addInitScript((l) => { try { localStorage.setItem('hfh:lang', l); localStorage.setItem('hfhtools:lang', l); } catch (e) {} }, lang);
    const p = await c.newPage(); p.fehler = []; p.on('pageerror', (e) => p.fehler.push(e.message)); holte = [];
    await p.goto(BASE + adresse); p.wiki = async () => { for (let i = 0; i < 100; i++) { const f = p.frames().find((x) => /\/wiki\//.test(x.url())); if (f) return f; await warte(50); } throw new Error('kein Wiki-Rahmen'); };
    p.zu = () => c.close(); return p;
  };

  // ---------- Startseite vor der ersten Berührung
  console.log('Startseite');
  let p = await auf('/#wiki/home'), w = await p.wiki();
  await w.locator('.wk-hero').waitFor({ timeout: 30000 }); await p.waitForFunction(() => !document.getElementById('load').classList.contains('on'), null, { timeout: 30000 }); await warte(2500);
  const da = [...new Map(holte.map((x) => [x[0], x])).values()];   // jede Datei einmal, wie mit Browser-Cache
  const kb = Math.round(da.filter(([u]) => !BILD.test(u)).reduce((a, [, n]) => a + n, 0) / 1024);
  const zuviel = da.map(([u]) => u).filter((u) => NIE.some((re) => re.test(u)));
  pruef(!zuviel.length, 'nichts Schweres vor der ersten Berührung', zuviel.join(', '));
  pruef(kb <= GRENZE, `${kb} KB ohne Bilder (Grenze ${GRENZE})`, da.filter(([u, n]) => !BILD.test(u) && n > 12000).sort((x, y) => y[1] - x[1]).map(([u, n]) => Math.round(n / 1024) + ' ' + u).join(', '));
  pruef(await w.locator('.wk-tile').count() >= 7 && await w.locator('.wk-cat').count() === 8 && await w.locator('.wk-feat .skh').count() >= 1, 'Startseite ist vollständig');
  // Video: der Abspieler kommt erst jetzt
  const v = w.locator('video[data-vid]').first(); holte = [];
  await v.evaluate((x) => { x.play().catch(() => {}); });
  for (let i = 0; i < 100 && !holte.some(([u]) => /f\.m3u8$/.test(u) && holte.some(([y]) => /hls\.light/.test(y))); i++) await warte(50);
  pruef(holte.some(([u]) => /\/hls\.light\.min\.js$/.test(u)) && holte.some(([u]) => /\.m3u8$/.test(u)), 'Video-Abspieler lädt beim Start eines Videos', JSON.stringify(holte.map((x) => x[0])));
  pruef(!p.fehler.length, 'keine Skriptfehler', p.fehler.join(' | ')); await p.zu();

  await b.close(); server.close();
  console.log(rot ? `${rot} Prüfung(en) rot` : 'alles ok'); process.exit(rot ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
