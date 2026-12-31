// 20.12.2026: Vorschaubilder der Build-Links (/b/<cc|peak>/<id>, functions/b): jede Karte in pot/?og=<cc|peak>&id=<id> (pot/app.js ogHtml)
// als 1200×630-JPEG nach img/build/<cc|peak>/<id>.jpg, dazu img/build/index.json {cc: {id: {t: Titel, d: Kurztext, b: Bytes, h: Prüfsumme}}, peak: {…}}.
// Nach jeder Änderung an pot/data.js, peak/peak-pot-data.js, pot/mem-data.js oder am Bild selbst: node tools/pot/mem/shots.cjs veraltet
// (zeichnet nur, was nicht mehr stimmt; bilder-test.cjs prüft das bei jedem Pull Request).
// usage: [MODES=cc|peak] node tools/pot/mem/shots.cjs [veraltet | ids,…]   (braucht playwright; nur Karten mit Memory-Daten)
const fs = require('fs'), path = require('path'), http = require('http');
const {chromium} = require('playwright');
const {cards, outdated} = require('./og.cjs');
const ROOT = path.join(__dirname, '..', '..', '..'), OUT = path.join(ROOT, 'img', 'build'), NOW = cards();
const ONLY = process.argv[2] && process.argv[2] !== 'veraltet' ? process.argv[2].split(',').map(Number) : null, OLD = process.argv[2] === 'veraltet' ? outdated(undefined, NOW) : null;
const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2'};
const serve = () => new Promise(k => { const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, {'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream'}); fs.createReadStream(f).pipe(r); });
  s.listen(0, '127.0.0.1', () => k('http://127.0.0.1:' + s.address().port)); });
(async () => {
  const base = await serve(), b = await chromium.launch(), ctx = await b.newContext({viewport: {width: 1200, height: 630}, deviceScaleFactor: 1});
  const MODES = (process.env.MODES || 'cc,peak').split(',');
  const list = fs.existsSync(path.join(OUT, 'index.json')) && (ONLY || OLD || process.env.MODES) ? JSON.parse(fs.readFileSync(path.join(OUT, 'index.json'), 'utf8')) : {cc: {}, peak: {}};
  const page = await ctx.newPage(), errs = []; page.on('pageerror', e => errs.push(e.message));
  // which cards have a build in each mode
  await page.goto(base + '/pot/index.html'); await page.waitForTimeout(500);
  const ids = await page.evaluate(() => { const M = window.POT_MEM || {c: {}, p: {}}; return {cc: window.POTP.chars.map(c => c.id).filter(id => M.c[id]), peak: window.PEAK_POT ? Object.keys(window.PEAK_POT.chars).map(Number).filter(id => M.p[id]) : []}; });
  let n = 0;
  for (const mode of MODES) {
    list[mode] = ONLY || OLD ? list[mode] || {} : {}; for (const id in list[mode]) if (!NOW[mode][id]) delete list[mode][id];
    fs.mkdirSync(path.join(OUT, mode), {recursive: true});
    for (const id of ids[mode]) {
      if ((ONLY && !ONLY.includes(id)) || (OLD && !OLD.some(x => x.mode === mode && x.id === id))) continue;
      await page.goto(`${base}/pot/index.html?og=${mode}&id=${id}`);
      await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(30);   // Name-Anpassung (fit) nach dem Laden der Schrift
      await page.waitForFunction(() => [...document.images].every(i => i.complete), null, {timeout: 10000}).catch(() => {});
      const meta = await page.evaluate(() => window.OG_META || null); if (!meta) { console.log('no card', mode, id); continue; }
      if (meta.t !== NOW[mode][id].t || meta.d !== NOW[mode][id].d) throw new Error(`${mode} ${id}: im Browser steht etwas anderes als in og.cjs`);   // sonst wäre die Prüfsumme wertlos
      const f = path.join(OUT, mode, id + '.jpg');
      await page.screenshot({path: f, type: 'jpeg', quality: 78});
      list[mode][id] = {t: meta.t, d: meta.d, b: fs.statSync(f).size, h: NOW[mode][id].h};
      if (++n % 25 === 0) console.log(n, mode, id);
    }
  }
  fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(list));
  console.log('pictures', n, errs.length ? 'page errors: ' + [...new Set(errs)].join(' | ') : '');
  await b.close(); process.exit(errs.length ? 1 : 0);
})();
