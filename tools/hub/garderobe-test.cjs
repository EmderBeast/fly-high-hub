/* Garderobe der Extrafigur (hub/garderobe.js) im echten Browser, mit erfundenen Farbflächen statt Bildern: nur das Inhaberkonto
   sieht sie, die Grundwahl ist da, ein Teil, das nicht lädt, fällt auf die Grundwahl zurück, die Figur übernimmt die Wahl.
   node tools/hub/garderobe-test.cjs [Hub-Ordner]   (braucht playwright) */
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
let bad = 0;
const check = (ok, what) => { if (!ok) { bad++; console.log('FAIL ' + what); } };
// je Teil ein Streifen in eigener Farbe an eigener Höhe
const PARTS = { kopf: [0, '#ff0000'], shirt: [1, '#00ff00'], gold: [1, '#ffff00'], hose: [2, '#0000ff'], rock: [2, '#ff00ff'], jacke: [3, '#00ffff'], zopf: [4, '#ffff00'], bob: [4, '#ff00ff'], anzug: [1, '#ffffff'] };
const O = (id, ...parts) => ({ id, label: id, parts });
const mit = (o, extra) => Object.assign(o, extra);
const DATA = { moods: { slot: 'oben', idle: 'gold', talk: 'gold' }, name: 'Test', w: 60, h: 110, stand: [0, 0, 60, 110], head: [0, 0, 15], order: Object.keys(PARTS), base: ['kopf'],
  slots: [{ id: 'oben', label: 'Oben', default: 'shirt', options: [O('shirt', 'shirt'), O('gold', 'gold')] },
    { id: 'unten', label: 'Unten', default: 'hose', options: [O('hose', 'hose'), O('rock', 'rock')] },
    { id: 'jacke', label: 'Jacke', default: 'keine', options: [O('keine'), O('an', 'jacke')] },
    { id: 'anzug', label: 'Anzug', default: 'aus', options: [O('aus'), mit(O('an', 'anzug'), { drop: ['oben', 'unten'] })] },
    { id: 'muetze', label: 'Muetze', default: 'keine', options: [O('keine'), mit(O('an'), { without: ['zopf', 'bob'] })] },
    { id: 'farbe', label: 'Farbe', default: 'aus', keep: true, options: [O('aus'), mit(O('haut'), { recolor: { parts: ['kopf'], mul: [0, 1, 1] } }),
      mit(O('haar'), { recolor: { parts: ['shirt'], ramp: [[255, 0, 0], [255, 0, 0]] } }), mit(O('augen'), { recolor: { parts: ['gold'], hue: 0.66 } })] },
    { id: 'statur', label: 'Statur', default: 'normal', keep: true, options: [O('normal'), mit(O('schmal'), { widen: { factor: 0.5, from: 0, keep: ['hose'] } }),
      mit(O('klein'), { grow: { factor: 0.5, feet: 110 } })] },
    { id: 'frisur', label: 'Frisur', default: 'zopf', keep: true, options: [O('zopf', 'zopf'), O('bob', 'bob')] }],
  presets: [{ label: 'Alles', pick: { oben: 'gold', unten: 'rock', jacke: 'an' } }, { label: 'Grund', pick: {} }] };
(async () => {
  await new Promise((ok) => server.listen(0, ok));
  const base = 'http://localhost:' + server.address().port + '/';
  const browser = await chromium.launch();
  const make = await browser.newPage();
  const files = {};
  for (const [id, [row, color]] of Object.entries(PARTS)) files[id] = Buffer.from((await make.evaluate(([row, color]) => {
    const c = document.createElement('canvas'); c.width = 60; c.height = 110; const g = c.getContext('2d'); g.fillStyle = color; g.fillRect(0, row * 20, 60, 20); return c.toDataURL('image/webp', 1);
  }, [row, color])).split(',')[1], 'base64');
  await make.close();
  async function run({ owner, broken = [], vp, empty, looks = [] }) {
    const ctx = await browser.newContext({ viewport: vp || { width: 1200, height: 800 } }), page = await ctx.newPage(), errors = [], asked = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.route('**/api/**', (r) => {
      const u = new URL(r.request().url()).pathname;
      if (u === '/api/acct/me') return r.fulfill({ json: { on: true, user: { id: '1', name: 'Emder', owner } } });
      if (u.startsWith('/api/priv')) {
        asked.push(u);
        if (u === '/api/priv') return r.fulfill({ json: { looks } });
        if (u === '/api/priv/garderobe/teile.json') return empty ? r.fulfill({ status: 404, body: '' }) : r.fulfill({ json: DATA });
        const id = u.split('/').pop().replace('.webp', '');
        return files[id] && !broken.includes(id) ? r.fulfill({ body: files[id], contentType: 'image/webp' }) : r.fulfill({ status: 404, body: '' });
      }
      return r.fulfill({ status: 404, json: {} });
    });
    await page.goto(base + '#wiki/home'); await page.click('#hlpvor'); await page.waitForSelector('#hlpbox', { state: 'visible' });
    await page.waitForTimeout(2000);   // das Konto wird im Sekundentakt nachgesehen
    await page.click('#hlpbox [data-act="custom"]');
    return { ctx, page, errors, asked };
  }
  const colors = (page) => page.evaluate(() => { const g = document.querySelector('#gdb canvas').getContext('2d');
    return [0, 1, 2, 3, 4].map((row) => { const d = g.getImageData(30, row * 20 + 10, 1, 1).data; return d[3] ? [0, 1, 2].map((i) => (d[i] > 127 ? 1 : 0)).join('') : '-'; }).join(' '); });
  const shows = async (page, want, what) => {
    await page.waitForFunction(() => document.querySelector('#gdb canvas'));
    let got = ''; for (let i = 0; i < 50 && got !== want; i++) { got = await colors(page); if (got !== want) await page.waitForTimeout(100); }
    check(got === want, `${what}: ${got} statt ${want}`);
  };

  for (const vp of [{ width: 1200, height: 800 }, { width: 375, height: 740 }]) {
    const { ctx, page, errors } = await run({ owner: true, vp }), at = vp.width + 'px ';
    await page.click('#hlpbox .own-wardrobe');
    await shows(page, '100 010 001 - 110', at + 'Grundwahl');
    await page.click('#gdb [data-preset="0"]');
    await shows(page, '100 110 101 011 110', at + 'Alles');
    await page.click('#gdb [data-slot="oben"][data-opt="shirt"]');
    await shows(page, '100 010 101 011 110', at + 'einzeln umziehen');
    await page.click('#gdb [data-slot="frisur"][data-opt="bob"]');
    await page.click('#gdb [data-preset="1"]');
    await shows(page, '100 010 001 - 101', at + 'Komplettlook lässt die Frisur stehen');
    check(await page.evaluate(() => { const r = document.querySelector('#gdb > div').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && document.querySelector('#gdb > div').scrollWidth <= document.querySelector('#gdb > div').clientWidth + 1; }), at + 'Fenster passt');
    await page.click('#gdb .use');
    await page.waitForFunction(() => (document.querySelector('#hlp img').getAttribute('src') || '').startsWith('data:image/png'), null, { timeout: 5000 }).catch(() => check(false, at + 'Figur übernimmt die Wahl'));
    check(await page.evaluate(() => JSON.parse(localStorage.getItem('hfh3in1:garderobe')).frisur === 'bob'), at + 'Wahl gemerkt');
    // die Bildfolge: 12 Bilder beim Warten, nur das letzte zeigt die Stimmung (gelb statt grün)
    const idle = await page.waitForFunction(() => { const a = window.HFHHelper.anim.garderobe; return a && a.idle && (document.querySelector('#hlp .spr').style.backgroundImage.includes('data:image') && a.idle.join()); }, null, { timeout: 5000 }).then((h) => h.jsonValue()).catch(() => '');
    check(idle === '12,3.6', at + 'Warten läuft als Bildfolge: ' + idle);
    const frames = await page.evaluate(() => new Promise((ok) => { const u = document.querySelector('#hlp .spr').style.backgroundImage.slice(5, -2), i = new Image();
      i.onload = () => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0);
        const s = Math.min(160 / 60, 240 / 110), y = Math.round(240 - 110 * s + 30 * s);
        ok([i.width, g.getImageData(80, y, 1, 1).data[0] > 127, g.getImageData(11 * 160 + 80, y, 1, 1).data[0] > 127].join()); }; i.src = u; }));
    check(frames === '1920,false,true', at + 'Stimmung im letzten Bild: ' + frames);
    check(!errors.length, at + 'keine Fehler: ' + errors.join(' | '));
    await ctx.close();
  }
  {
    const { ctx, page } = await run({ owner: true });
    await page.click('#hlpbox .own-wardrobe');
    await page.click('#gdb [data-slot="anzug"][data-opt="an"]');
    await shows(page, '100 111 - - 110', 'Komplett-Outfit ersetzt Ober- und Unterteil');
    await page.click('#gdb [data-slot="oben"][data-opt="gold"]');
    await shows(page, '100 110 001 - 110', 'Oberteil wählen legt das Komplett-Outfit ab');
    await page.click('#gdb [data-slot="muetze"][data-opt="an"]');
    await shows(page, '100 110 001 - -', 'Mütze blendet das Haarteil aus');
    await ctx.close();
  }
  {
    const { ctx, page } = await run({ owner: true, broken: ['anzug'] });
    await page.click('#hlpbox .own-wardrobe'); await page.click('#gdb [data-slot="anzug"][data-opt="an"]'); await page.waitForTimeout(600);
    await shows(page, '100 010 001 - 110', 'Komplett-Outfit lädt nicht: Grundkleidung bleibt');
    await ctx.close();
  }
  {
    const { ctx, page } = await run({ owner: true, broken: ['rock'] });
    await page.click('#hlpbox .own-wardrobe'); await page.click('#gdb [data-preset="0"]');
    await shows(page, '100 110 001 011 110', 'Rock lädt nicht: Hose bleibt an');
    await ctx.close();
  }
  {
    const { ctx, page } = await run({ owner: true, broken: ['rock', 'hose'] });
    await page.click('#hlpbox .own-wardrobe'); await page.waitForTimeout(600);
    check(await colors(page) === '- - - - -', 'ohne Unterteil wird nichts gezeichnet');
    await ctx.close();
  }
  {
    const { ctx, page } = await run({ owner: true });
    await page.click('#hlpbox .own-wardrobe');
    await page.click('#gdb [data-slot="farbe"][data-opt="haut"]');
    await shows(page, '000 010 001 - 110', 'Hautfarbe');
    await page.click('#gdb [data-slot="farbe"][data-opt="haar"]');
    await shows(page, '100 100 001 - 110', 'Haarfarbe');
    await page.click('#gdb [data-slot="farbe"][data-opt="augen"]');
    await page.click('#gdb [data-slot="oben"][data-opt="gold"]');
    await shows(page, '100 001 001 - 110', 'Augenfarbe');
    const deckt = (x, y) => page.evaluate(([x, y]) => document.querySelector('#gdb canvas').getContext('2d').getImageData(x, y, 1, 1).data[3] > 0, [x, y]);
    await page.click('#gdb [data-slot="statur"][data-opt="schmal"]'); await page.waitForTimeout(500);
    check(!(await deckt(5, 10)) && await deckt(30, 10) && await deckt(5, 50), 'Statur: schmaler, ausgenommene Teile bleiben');
    await page.click('#gdb [data-slot="statur"][data-opt="klein"]'); await page.waitForTimeout(500);
    check(!(await deckt(30, 10)) && await deckt(30, 60), 'Größe: kleiner, von den Füßen aus');
    await page.click('#gdb [data-preset="1"]'); await page.waitForTimeout(500);
    check(!(await deckt(30, 10)), 'Komplettlook lässt den Körper stehen');
    await ctx.close();
  }
  {
    // nach dem Neuladen steht sofort die eigene Figur da, auch solange die Bilder noch nicht da sind; ohne Konto verschwindet das Bild
    const { ctx, page } = await run({ owner: true });
    await page.click('#hlpbox .own-wardrobe'); await page.click('#gdb .use');
    await page.waitForFunction(() => (localStorage.getItem('hfh3in1:ownStand') || '').startsWith('data:image/'));
    let frei; const halt = new Promise((ok) => { frei = ok; });
    await page.route('**/api/priv/**', async (r) => { await halt; r.fulfill({ status: 404, body: '' }); });
    await page.reload(); await page.waitForSelector('#hlpvor, #hlp', { state: 'attached' });
    const bild = () => page.evaluate(() => { const v = document.querySelector('#hlpvor'), i = document.querySelector('#hlp img'); return v ? v.style.backgroundImage : i.getAttribute('src'); });
    check((await bild()).includes('data:image/'), 'Standbild vor dem Laden: ' + (await bild()).slice(0, 60));
    if (await page.$('#hlpvor')) { await page.click('#hlpvor'); await page.waitForSelector('#hlp', { state: 'attached' }); }
    check(((await page.getAttribute('#hlp img', 'src')) || '').startsWith('data:image/'), 'keine fremde Figur, solange die eigene lädt');
    frei();
    await page.unroute('**/api/**'); await page.route('**/api/**', (r) => (new URL(r.request().url()).pathname === '/api/acct/me' ? r.fulfill({ json: { on: true, user: null } }) : r.fulfill({ status: 404, json: {} })));
    await page.reload(); await page.waitForSelector('#hlpvor, #hlp', { state: 'attached' });
    if (await page.$('#hlpvor')) await page.click('#hlpvor');
    await page.waitForFunction(() => !localStorage.getItem('hfh3in1:ownStand'), null, { timeout: 15000 }).catch(() => check(false, 'abgemeldet: gemerktes Bild weg'));
    await ctx.close();
  }
  {
    // noch nichts geladen: der Ladeknopf steht schon in der Figurenauswahl und bleibt beim Suchen stehen
    const { ctx, page } = await run({ owner: true, empty: true });
    await page.click('#hlpbox [data-act="top"]'); await page.click('#hlpbox [data-act="pickchar"]');
    await page.fill('#hlpbox .find', 'zzz');
    check(await page.isVisible('#hlpbox .own-zip'), 'Ladeknopf in der Figurenauswahl');
    await ctx.close();
  }
  {
    // Darstellungen einer Figur (Pixel, Real): wechselbar über Styles hinweg, zurück auf Pixel führt in die Garderobe
    const look = (id, style, view) => ({ id, name: 'Test', style, view, order: 2, w: 60, anim: {} });
    const { ctx, page } = await run({ owner: true, looks: [look('a', 'Eins', 'pixel'), look('b', 'Eins', 'real')] });
    const chosen = () => page.evaluate(() => [...document.querySelectorAll('#hlpbox [data-act="extra"][aria-checked="true"]')].map((b) => b.textContent).join('|'));
    const view = (label) => page.click(`#hlpbox [data-act="extra"] >> text="${label}"`);
    await view('Real'); check((await chosen()).endsWith('|Real'), 'Real gewählt: ' + (await chosen()));
    await view('Pixel'); check((await chosen()) === 'Garderobe|Pixel' || (await chosen()) === 'Wardrobe|Pixel', 'zurück in die Garderobe: ' + (await chosen()));
    await ctx.close();
  }
  {
    const { ctx, page, asked } = await run({ owner: false });
    await page.waitForTimeout(600);
    check(!(await page.$('#hlpbox .own-wardrobe')) && !asked.length, 'andere Konten: kein Knopf, keine Anfrage');
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(bad ? bad + ' failed' : 'garderobe ok'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('FAIL ' + e.message); process.exit(1); });
