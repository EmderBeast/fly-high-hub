/* Die Hilfe-Figur lässt sich mit Maus oder Finger verschieben: Platz bleibt nach dem Neuladen, sie bleibt im Fenster,
   ein kurzer Klick öffnet weiter ihr Gespräch, „Seite“ unter Anpassen stellt sie zurück. node tools/hub/ziehen-test.cjs [Hub-Ordner] */
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
let bad = 0;
const check = (ok, what) => { if (!ok) { bad++; console.log('FAIL ' + what); } };
(async () => {
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const BASE = `http://127.0.0.1:${server.address().port}`;
  const b = await chromium.launch();
  for (const [w, h] of [[1280, 800], [390, 844]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, isMobile: w < 700, hasTouch: w < 700, serviceWorkers: 'block' });
    await c.addInitScript(() => localStorage.setItem('hfh:lang', 'de'));
    const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    const da = async () => { await p.waitForFunction(() => { if (window.hfhHilfe) window.hfhHilfe(); return window.HFHHelper; }); await p.waitForFunction(() => { const f = document.getElementById('hlp'); return f && getComputedStyle(f).position === 'fixed'; }); await p.waitForTimeout(300); };
    const box = (q) => p.evaluate((q) => { const e = document.querySelector(q); if (!e || e.hidden) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }, q);
    const cdp = w < 700 ? await c.newCDPSession(p) : null;
    const drag = async (x2, y2) => {   // die Figur an ihrer Mitte nehmen und dort loslassen
      const f = await box('#hlp'), x1 = f.x + f.w / 2, y1 = f.y + f.h / 2;
      if (!cdp) { await p.mouse.move(x1, y1); await p.mouse.down(); await p.mouse.move(x2, y2, { steps: 10 }); await p.mouse.up(); }
      else { const t = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }); await t('touchStart', x1, y1); for (let i = 1; i <= 10; i++) await t('touchMove', x1 + (x2 - x1) * i / 10, y1 + (y2 - y1) * i / 10); await t('touchEnd'); }
      await p.waitForTimeout(250);
    };
    const near = (f, x, y) => Math.abs(f.x + f.w / 2 - x) < 3 && Math.abs(f.y + f.h / 2 - y) < 3;
    const inside = (f) => f.x >= 0 && f.y >= 0 && f.x + f.w <= w + 0.5 && f.y + f.h <= h + 0.5;
    await p.goto(BASE + '/#wiki/home'); await da();
    const home = await box('#hlp');
    await drag(150, 300);
    check(near(await box('#hlp'), 150, 300) && await box('#hlpbox') === null, `${w}: not moved ${JSON.stringify(await box('#hlp'))}`);
    await p.reload(); await da();
    check(near(await box('#hlp'), 150, 300), `${w}: place not kept ${JSON.stringify(await box('#hlp'))}`);
    const f = await box('#hlp'); if (cdp) await p.touchscreen.tap(f.x + f.w / 2, f.y + f.h / 2); else await p.mouse.click(f.x + f.w / 2, f.y + f.h / 2);
    await p.waitForTimeout(300);
    const s = await box('#hlpbox');
    check(s && inside(s) && (w < 700 || s.x >= f.x + f.w), `${w}: short click does not open the box beside the figure ${JSON.stringify(s)}`);
    await p.click('#hlpbox .x');
    for (const [x, y] of [[0, 0], [w - 1, h - 1]]) { await drag(x, y); check(inside(await box('#hlp')), `${w}: leaves the window ${JSON.stringify(await box('#hlp'))}`); }
    await p.evaluate(() => HFHHelper.open()); await p.click('[data-act=custom]'); await p.click('[data-k=side][data-v=r]'); await p.waitForTimeout(300);
    const z = await box('#hlp'), st = await p.evaluate(() => JSON.parse(localStorage.getItem('hfh:helper')));
    check(!st.at && Math.abs(z.x - home.x) < 3, `${w}: side does not put it back ${JSON.stringify([z, home, st.at])}`);
    check(!errs.length, `${w}: ${errs}`);
    await c.close();
  }
  await b.close(); server.close();
  console.log(bad ? bad + ' Fehler' : 'ok'); process.exit(bad ? 1 : 0);
})();
