// CC-Sim: Cheers im Fenster „Team Cheer“ mit Maus und Finger ziehen (23.12.2026): Sammlung → Platz, Platz ↔ Platz, aus den Plätzen heraus.
// Run: node tools/cc/cheer-dnd-test.cjs [hub-root]   (braucht playwright). Der Finger kommt als echte Touch-Eingabe über CDP
// (Input.dispatchTouchEvent), darum prüft der Test auch, dass Wischen weiter scrollt.
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
const OWN = ['shira', 'aoba', 'date', 'karasuno', 'takinoue', 'yachi-uni', 'kiyoko-sport', 'akiteru'];
(async () => {
  await new Promise(k => server.listen(0, '127.0.0.1', k)); const BASE = `http://127.0.0.1:${server.address().port}`;
  const b = await chromium.launch(), errs = [];
  // a page with eight collected cheers and the window open; slots: what stands on the three places
  const open = async (opts, lang) => {
    const c = await b.newContext(Object.assign({ serviceWorkers: 'block' }, opts)), p = await c.newPage(); p.on('pageerror', e => errs.push(String(e.message || e)));
    await p.addInitScript(l => { try { localStorage.setItem('hfh-cc-sim-v1:tutOff', 'true'); localStorage.setItem('hfh:lang', l); } catch (e) {} }, lang);
    await p.goto(BASE + '/cc/index.html#lineup', { waitUntil: 'load' });
    await p.waitForFunction(() => window.HFH && HFH.ccApi && HFH.ccApi().S && document.getElementById('sbBond'), null, { timeout: 60000 }); await p.waitForTimeout(800);
    return { c, p };
  };
  const set = (p, slots) => p.evaluate(([own, sl]) => {
    const A = HFH.ccApi(), x = document.querySelector('.gw-x'); if (x) x.click();
    A.S.cheer.list.forEach(c => { c.own = own.includes(c.id); if (c.own) HFH.cheerSetStars(c, 4); }); A.S.cheer.slots = sl; A.save(); A.renderCourt(); document.getElementById('sbCheer').click();
  }, [OWN, slots]);
  const slots = p => p.evaluate(() => HFH.ccApi().S.cheer.slots.map(x => x || '-').join(' '));
  const card = (p, id) => p.evaluate(x => { const i = HFH.ccApi().S.cheer.list.findIndex(c => c.id === x); document.querySelector(`[data-cwc="${i}"]`).scrollIntoView({ block: 'nearest', inline: 'center' }); return `[data-cwc="${i}"]`; }, id);
  const mid = async (p, sel) => { const r = await p.locator(sel).boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
  const view = p => p.evaluate(() => { const g = document.querySelector('.cw-ghost'), t = document.querySelector('.cw-pl.dz-ok'); return { ghost: !!g, red: !!g && g.classList.contains('del'), over: t ? +t.dataset.cwpl : null }; });
  const out = [6, 300];                     // left of the window, outside the places

  // ---- mouse
  const { c, p } = await open({ viewport: { width: 1280, height: 900 }, locale: 'de-DE' }, 'de');
  const drag = async (from, to, during) => {
    const [x, y] = typeof from === 'string' ? await mid(p, from) : from, [u, v] = typeof to === 'string' ? await mid(p, to) : to;
    await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + 6, y - 10, { steps: 3 }); await p.mouse.move(u, v, { steps: 10 });
    const w = await view(p); if (during) await during(); await p.mouse.up(); await p.waitForTimeout(120); return w;
  };
  let w, s; await set(p, ['shira', null, 'yachi-uni']); await p.waitForSelector('.gw-cheer');
  w = await drag(await card(p, 'aoba'), '[data-cwp="1"]'); s = await slots(p);
  ok(s === 'shira aoba yachi-uni' && w.ghost && w.over === 1, `Maus: Karte auf den freien Platz 2 (${s}), Bild am Zeiger, Platz 2 hervorgehoben`);
  await set(p, ['shira', 'aoba', 'yachi-uni']); await drag(await card(p, 'date'), '[data-cwp="0"]'); s = await slots(p);
  ok(s === 'date aoba yachi-uni', `Maus: Karte auf einen besetzten Platz ersetzt den Cheer (${s})`);
  await set(p, ['shira', 'aoba', 'yachi-uni']); await drag(await card(p, 'yachi-uni'), '[data-cwp="0"]'); s = await slots(p);
  ok(s === 'yachi-uni aoba shira', `Maus: schon eingesetzte Karte auf einen anderen Platz tauscht, nichts doppelt (${s})`);
  await set(p, ['shira', 'aoba', null]); await drag('[data-cwp="0"]', '[data-cwp="1"]'); s = await slots(p);
  await drag('[data-cwp="1"]', '[data-cwp="2"]'); const s2 = await slots(p);
  ok(s === 'aoba shira -' && s2 === 'aoba - shira', `Maus: Platz auf Platz tauscht (${s}) oder zieht auf den freien um (${s2})`);
  await set(p, ['shira', 'aoba', 'yachi-uni']); w = await drag('[data-cwp="2"]', out); s = await slots(p);
  ok(s === 'shira aoba -' && w.red, `Maus: aus den Plätzen heraus nimmt den Cheer ab (${s}), vorher rot`);
  await set(p, ['shira', null, 'yachi-uni']); w = await drag('[data-cwp="0"]', '[data-cwp="1"]', async () => { await p.keyboard.press('Escape'); }); s = await slots(p);
  ok(w.ghost && s === 'shira - yachi-uni' && await p.locator('.gw-cheer').count() === 1 && await p.locator('.cw-ghost').count() === 0, `Escape bricht das Ziehen ab (${s}), das Fenster bleibt offen`);
  await set(p, ['shira', null, 'yachi-uni']); const none = await p.evaluate(() => `[data-cwc="${HFH.ccApi().S.cheer.list.findIndex(x => !x.own)}"]`); await p.locator(none).scrollIntoViewIfNeeded();
  w = await drag(none, '[data-cwp="1"]'); s = await slots(p);
  ok(s === 'shira - yachi-uni' && !w.ghost, 'eine nicht gesammelte Karte lässt sich nicht ziehen');
  // tap and keyboard as before
  await set(p, ['shira', null, 'yachi-uni']); const kar = await card(p, 'karasuno'); await p.click(kar); s = await slots(p); await p.click(kar);
  ok(s === 'shira karasuno yachi-uni' && await slots(p) === 'shira - yachi-uni', `Antippen setzt ein (${s}) und nimmt wieder ab`);
  const enter = async x => { await p.focus(x); await p.keyboard.press('Enter'); };
  await enter(kar); await enter('[data-cwp="0"]'); await enter(await card(p, 'date')); s = await slots(p);
  ok(s === 'date karasuno yachi-uni', `Tastatur: Karte mit Enter auf den freien Platz, dann Platz 1 wählen und ersetzen (${s})`);
  await set(p, ['shira', null, null]); await p.click('[data-cwrm="0"]'); s = await slots(p); await p.keyboard.press('Escape'); await p.waitForTimeout(100);
  ok(s === '- - -' && await p.locator('.gw-cheer').count() === 0 && await p.locator('#sbCheer').isVisible(), `alle Plätze leer (${s}): Escape schließt das Fenster, der Knopf „Cheer“ bleibt da`);
  await c.close();

  // ---- finger on the phone, English
  const h = await open({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'en-US' }, 'en'), q = h.p, cdp = await h.c.newCDPSession(q);
  const T = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const hold = async (from, to) => {
    const [x, y] = await mid(q, from), [u, v] = typeof to === 'string' ? await mid(q, to) : to;
    await T('touchStart', x, y); await q.waitForTimeout(420); for (let i = 1; i <= 10; i++) { await T('touchMove', x + (u - x) * i / 10, y + (v - y) * i / 10); await q.waitForTimeout(16); }
    const r = await view(q); await T('touchEnd'); await q.waitForTimeout(500); return r;
  };
  await set(q, ['shira', null, 'yachi-uni']); await q.waitForSelector('.gw-cheer'); await q.waitForTimeout(300);
  ok((await q.locator('.gw-cheer').innerText()).includes('Drag onto a place or tap'), 'Hinweis auf Englisch');
  let sel = await card(q, 'aoba'); await q.waitForTimeout(400);
  w = await hold(sel, '[data-cwp="1"]'); s = await slots(q);
  ok(s === 'shira aoba yachi-uni' && w.ghost && w.over === 1, `Finger: halten und auf Platz 2 ziehen (${s})`);
  await set(q, ['shira', 'aoba', 'yachi-uni']); await hold('[data-cwp="0"]', '[data-cwp="2"]'); s = await slots(q);
  ok(s === 'yachi-uni aoba shira', `Finger: Platz 1 auf Platz 3 tauscht (${s})`);
  await set(q, ['shira', 'aoba', 'yachi-uni']); w = await hold('[data-cwp="1"]', '.cw-strip'); s = await slots(q);
  ok(s === 'shira - yachi-uni' && w.red, `Finger: in die Sammlung ziehen nimmt ab (${s})`);
  await set(q, ['shira', null, 'yachi-uni']); const [, y0] = await mid(q, '.cw-strip'), l0 = await q.evaluate(() => { const x = document.querySelector('.cw-strip'); x.scrollLeft = 0; return x.scrollLeft; });
  await T('touchStart', 300, y0); for (let i = 1; i <= 8; i++) await T('touchMove', 300 - i * 25, y0); await T('touchEnd'); await q.waitForTimeout(400);
  const l1 = await q.evaluate(() => document.querySelector('.cw-strip').scrollLeft); s = await slots(q);
  ok(l1 - l0 > 100 && s === 'shira - yachi-uni', `Finger: Wischen scrollt die Sammlung weiter (${Math.round(l0)} → ${Math.round(l1)}), nichts eingesetzt`);
  sel = await card(q, 'date'); await q.waitForTimeout(400); await q.tap(sel); s = await slots(q);
  ok(s === 'shira date yachi-uni', `Finger: kurzes Antippen setzt ein (${s})`);
  await h.c.close();

  ok(!errs.length, 'keine Seitenfehler' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); server.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
