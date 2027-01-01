/* Figuren-Baukasten (hub/helper-bau.js) im echten Browser, PC und Handy: öffnen, jede Rubrik, wählen, übernehmen, neu laden.
   node tools/hub/bau-test.cjs [Hub-Ordner] [Bilder-Ordner]   (braucht playwright) */
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), SHOTS = process.argv[3];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
let bad = 0;
const check = (ok, what) => { if (!ok) { bad++; console.log('FAIL ' + what); } };
(async () => {
  // jede Datei aus data.json ist da
  const dir = path.join(ROOT, 'hub/helper/bau'), data = JSON.parse(fs.readFileSync(path.join(dir, 'data.json')));
  for (const [id, hd] of Object.entries(data.heads)) for (const l of hd.layers) check(fs.existsSync(path.join(dir, `${id}-${l}.webp`)), `${id}-${l}`);
  for (const [id, b] of Object.entries(data.bodies)) for (const k in b.anim) for (const f of [`${id}-${k}.webp`, `${id}-${k}-m.png`]) check(fs.existsSync(path.join(dir, f)), f);
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const BASE = `http://127.0.0.1:${server.address().port}`, b = await chromium.launch();
  for (const [w, h] of [[1280, 800], [390, 844]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, isMobile: w < 700, hasTouch: w < 700, serviceWorkers: 'block' });
    await c.addInitScript(() => { try { localStorage.setItem('hfh:lang', 'de'); } catch (e) {} });
    const p = await c.newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.message));
    const da = () => p.waitForFunction(() => { if (window.hfhHilfe) window.hfhHilfe(); return window.HFHHelper; });
    const wait = (fn, ms) => p.waitForFunction(fn, null, { timeout: ms || 30000 }).then(() => true, () => false);
    const shot = async (n) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, `${n}-${w}.png`) }); };
    const open = async () => { await p.evaluate(() => HFHHelper.open()); await p.click('#hlpbox [data-act=pickchar]'); await p.click('#hlpbox [data-act=bau]'); };
    await p.goto(BASE + '/#wiki/home'); await p.waitForTimeout(1500); await da(); await open();
    check(await wait(() => document.querySelector('#hlpbau')?.dataset.ready && document.querySelector('#hlpbau').dataset.thumbs), `${w}: builder does not finish`);
    check(await p.locator('#hlpbau [data-tab]').count() === 11, `${w}: tabs`);
    await shot('start');
    const tab = async (t) => { await p.click(`#hlpbau [data-tab=${t}]`); check(await wait(() => document.querySelector('#hlpbau').dataset.thumbs), `${w}: thumbs ${t}`); };
    for (const [t, sel] of [['hair', '[data-k=hair][data-v=nishinoya]'], ['hair', '[data-k=hc][data-v="#466ec8"]'], ['face', '[data-k=face][data-v=tsukishima]'], ['eyes', '[data-k=ec][data-v="#5f9a55"]'],
      ['skin', '[data-k=skin][data-v="#c4906a"]'], ['top', '[data-k=body][data-v=bokuto]'], ['jacket', '[data-k=jc][data-v="#2f8c88"]'], ['pants', '[data-k=cut][data-v=skirt]'],
      ['socks', '[data-k=socks][data-v=high]'], ['shoes', '[data-k=shoes][data-v="#c8393c"]'], ['glasses', '[data-k=glasses][data-v=sun]'], ['acc', '[data-k=acc][data-v=phones]'], ['acc', '[data-k=acc][data-v=band]']]) {
      await tab(t); await p.click(`#hlpbau ${sel}`);
      check(await p.getAttribute(`#hlpbau ${sel}`, 'aria-pressed') === 'true', `${w}: ${sel} not pressed`);
      check(await wait(() => document.querySelector('#hlpbau').dataset.ready), `${w}: preview after ${sel}`);
      await shot('tab-' + t);
    }
    for (let i = 0; i < 4; i++) { await p.click('#hlpbau .rnd'); check(await wait(() => document.querySelector('#hlpbau').dataset.ready), `${w}: random ${i}`); await shot('random' + i); }
    await p.fill('#hlpbau .bau-name', 'Testi'); await p.click('#hlpbau .ok');
    check(await wait(() => !document.querySelector('#hlpbau') && document.querySelector('#hlp .spr').style.backgroundImage.includes('data:image')), `${w}: figure not taken over`);
    const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('hfh:helper')));
    check(saved.x === 'bau' && saved.name === 'Testi' && saved.bau && saved.bau.body, `${w}: not saved`);
    await shot('worn');
    await p.reload(); await p.waitForTimeout(1500);
    check(await p.evaluate(() => (document.querySelector('#hlpvor')?.style.backgroundImage || '').includes('data:image')), `${w}: start page still picture`);
    await da();
    check(await wait(() => document.querySelector('#hlp .spr').style.backgroundImage.includes('data:image')), `${w}: own figure gone after reload`);
    // zurück zu einer fertigen Figur, Abbrechen ändert nichts
    await p.evaluate(() => HFHHelper.open()); await p.click('#hlpbox [data-act=pickchar]'); await p.click('#hlpbox [data-act=char][data-id=kenma]');
    check(await wait(() => document.querySelector('#hlp .spr').style.backgroundImage.includes('kenma')), `${w}: back to a ready figure`);
    await p.click('#hlpbox .x'); await open(); await p.click('#hlpbau .no');
    check(await p.locator('#hlpbau').count() === 0 && await p.evaluate(() => JSON.parse(localStorage.getItem('hfh:helper')).x === ''), `${w}: cancel changed the choice`);
    check(!errs.length, `${w}: page errors ${errs.join(' | ')}`);
    await c.close();
  }
  await b.close(); server.close();
  console.log(bad ? bad + ' failed' : 'bau-test OK'); process.exit(bad ? 1 : 0);
})();
