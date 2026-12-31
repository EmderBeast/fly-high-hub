/* Der Hub-Helfer (hub/helper.js) im echten Browser: jede Führung muss am PC und am Handy ihre Stelle finden.
   node tools/hub/helper-test.cjs [Hub-Ordner]   (braucht playwright, rund 3 Minuten) */
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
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
    // Die eigenen Einführungen der Seiten (Diamanten-Rechner) gelten als gesehen, sonst liegt ihr Fenster über der Stelle
    await c.addInitScript(() => { try { if (!sessionStorage.getItem('t')) { sessionStorage.setItem('t', '1'); localStorage.setItem('hfh:lang', 'de'); localStorage.setItem('hfh-tools-diamanten-v1-tut', '1'); } } catch (e) {} });
    const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(BASE + '/#wiki/home'); await p.waitForFunction(() => window.HFHHelper);
    for (const f of Object.keys(await p.evaluate(() => HFHHelper.chars))) {
      for (const n of [f, f + '-head']) check(fs.existsSync(path.join(ROOT, 'hub/helper', n + '.webp')), 'image ' + n);
    }
    // Figur wechseln bleibt gespeichert
    await p.click('#hlp'); await p.click('[data-act=pickchar]'); await p.click('[data-act=char][data-id=kenma]');
    check(await p.evaluate(() => JSON.parse(localStorage.getItem('hfh:helper')).c === 'kenma'), 'character saved');
    const tours = await p.evaluate(() => Object.fromEntries(Object.entries(HFHHelper.tours).map(([k, v]) => [k, v.length])));
    for (const [id, n] of Object.entries(tours)) {
      await p.evaluate(() => { HFHHelper.setOff(true); HFHHelper.open(); });
      if (await p.locator('#hlpbox [data-act=top]').count()) await p.click('#hlpbox [data-act=top]');
      let found = false;
      const topics = await p.locator('#hlpbox [data-act=sub]').count();
      for (let i = 0; i < topics && !found; i++) {
        await p.click(`#hlpbox [data-act=sub][data-i="${i}"]`);
        const q = p.locator(`#hlpbox [data-act=go][data-id=${id}]`);
        if (await q.count()) { await q.click(); found = true; } else await p.click('#hlpbox [data-act=top]');
      }
      check(found, `${w} ${id}: not reachable through the questions`); if (!found) continue;
      for (let s = 1; s <= n; s++) {
        const ring = await p.waitForFunction(() => !document.getElementById('hlpring').hidden, null, { timeout: 12000 }).then(() => true, () => false);
        check(ring, `${w} ${id} step ${s}: spot not marked`);
        await p.click('#hlpbox [data-act=next]');
      }
    }
    // Ausblenden bleibt nach dem Neuladen, ⚙️ Anpassen holt die Figur zurück
    await p.evaluate(() => HFHHelper.open()); await p.click('[data-act=off]'); await p.reload(); await p.waitForFunction(() => window.HFHHelper);
    check(await p.locator('#hlp').isHidden(), `${w}: hidden after reload`);
    if (w < 700) { await p.click('#menuBtn'); await p.click('#side .prefOpen'); } else await p.click('#prefBtn');
    await p.click('#prefs [data-hlp="0"]'); await p.click('#prefs .pclose');
    check(await p.locator('#hlp').isVisible(), `${w}: back through Customize`);
    check(!errs.length, `${w}: page errors ${errs.join(' | ')}`);
    await c.close();
  }
  await b.close(); server.close();
  console.log(bad ? bad + ' failed' : 'helper ok'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
