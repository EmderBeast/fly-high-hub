#!/usr/bin/env node
/* Wiki-Seite „Banner“: laufende Banner und Tage in der Zeit des Besuchers (24.12.2026). node tools/kalender/bannerseite-test.cjs [hub-root]   (braucht playwright, rund 10 s)
   Anlass: Die Zeiten im Release-Plan stehen für Global in UTC, für Japan in japanischer Zeit. Die Seite las sie als Ortszeit: In Los Angeles lief ein Banner aus
   Global dort acht Stunden länger als im Spiel, und als letzter Tag stand der Tag danach. Startseite, Kalender und Events rechnen richtig um.
   Geprüft wird je Region und Zeitzone kurz vor und kurz nach dem Wechsel zweier Banner: Was „läuft“, und stimmen die Tage? Banner ohne Ende (Japan) laufen weiter */
'use strict';
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), w = {}; w.window = w; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'wiki/lib/release.js'), 'utf8'), w);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t); };
const OFF = { gl: 'Z', jp: '+09:00' }, ms = (s, reg) => Date.parse(s + OFF[reg]), tag = (t, tz) => new Date(t).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: tz });

(async () => {
  await new Promise(d => server.listen(0, '127.0.0.1', d)); const BASE = `http://127.0.0.1:${server.address().port}`, b = await chromium.launch();
  await Promise.all(['Europe/Berlin', 'America/Los_Angeles'].flatMap(tz => ['gl', 'jp'].map(async reg => {
    const plan = w.HFH_REL[reg], sp = plan.filter(x => x.kind === 'SP' && x.e).sort((x, y) => (x.s < y.s ? -1 : 1)), alt = sp[sp.length - 2], ende = ms(alt.e, reg);
    const c = await b.newContext({ timezoneId: tz, viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' }), p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => localStorage.setItem('hfh:lang', 'de'));
    for (const [name, jetzt] of [['zehn Minuten vor dem Wechsel', ende - 6e5], ['zwanzig Minuten danach', ende + 12e5]]) {
      await p.clock.setFixedTime(new Date(jetzt)); await p.goto(`${BASE}/wiki/?t=${jetzt}#banners`); await p.waitForSelector('#tab-banners [data-breg]'); await p.click(`#tab-banners [data-breg="${reg}"]`);
      const ist = await p.evaluate(() => [...document.querySelectorAll('#tab-banners .wk-ban tr')].map(r => { const z = r.cells[0], l = z.querySelector('.wk-live'); return l && !l.classList.contains('fut') && z.firstChild.textContent.trim(); }).filter(Boolean));
      const soll = plan.filter(x => ms(x.s, reg) <= jetzt && (!x.e || jetzt <= ms(x.e, reg))).map(x => `${tag(ms(x.s, reg), tz)} – ${x.e ? tag(ms(x.e, reg), tz) : '…'}`), a = [...new Set(ist)].sort().join(' | '), s = [...new Set(soll)].sort().join(' | ');
      ok(a === s, `${tz}, ${reg === 'gl' ? 'Global' : 'Japan'}, ${name}: es läuft ${s || 'nichts'}${a === s ? '' : ` (Seite: ${a || 'nichts'})`}`);
    }
    ok(!errs.length, `${tz}, ${reg === 'gl' ? 'Global' : 'Japan'}: keine Fehler auf der Seite ${errs.join(' | ')}`); await c.close();
  })));
  await b.close(); server.close(); console.log(bad ? `${bad} Fehler` : 'Banner-Seite: alles ok'); process.exit(bad ? 1 : 0);
})();
