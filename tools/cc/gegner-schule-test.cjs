// „Schule des Gegners“ auf der Regeln-Seite (4.63.336): Mit „Diese Woche“ gilt die Schule der laufenden Woche, sonst die eigene Wahl. Reiter mit festem Gegner und die Specialty Trial haben keine.
// Run: node tools/cc/gegner-schule-test.cjs [bild.png]   (braucht playwright)
'use strict';
const {chromium} = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2'};
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, {'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream'}); fs.createReadStream(f).pipe(r); });
let bad = 0; const ok = (c, t, more) => { console.log((c ? 'ok   ' : 'FAIL ') + t + (c || more == null ? '' : ': ' + String(more).slice(0, 300))); if (!c) bad++; };

(async () => {
  await new Promise(k => server.listen(0, '127.0.0.1', k)); const b = await chromium.launch(), errs = [];
  const c = await b.newContext({viewport: {width: 1280, height: 900}, deviceScaleFactor: 2, serviceWorkers: 'block'}), p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => errs.push(String(e.message || e)));
  await p.addInitScript(() => { if (sessionStorage.getItem('da')) return; sessionStorage.setItem('da', '1'); localStorage.setItem('hfh:lang', 'de'); localStorage.setItem('hfhcc:lang', 'de|de'); });
  await p.goto(`http://127.0.0.1:${server.address().port}/cc/index.html`, {waitUntil: 'load'}); await p.waitForFunction(() => window.HFH && HFH.ccApi && HFH.ccApi().S);
  const cc = () => p.evaluate(() => { const x = HFH.ccApi().S.cc; return [x.oppSchool, x.oppSpecialty, !!x.oppWeek].join('|'); });
  const regeln = () => p.evaluate(() => { HFH.ccApi().S.tab = 'rules'; HFH.ccApi().renderAll(); }).then(() => p.waitForSelector('[data-rule="oppSchool"]', {state: 'attached'})).then(auf);
  const auf = () => p.evaluate(() => document.querySelectorAll('details').forEach(d => { if (d.querySelector('[data-rule]')) d.open = true; }));
  await p.click('[data-prof="mine"]'); await regeln();
  const woche = await cc(), schule = woche.split('|')[0]; ok(schule && await p.evaluate(w => HFH.SCHOOL_SPEC[w[0]] === w[1] && w[2] === 'true', woche.split('|')), 'Diese Woche: die Schule der Woche mit ihrer Specialty', woche);
  const kette = []; for (const s of ['Inarizaki', 'Date Kogyo']) { await p.selectOption('[data-rule="oppSchool"]', s); await auf(); kette.push(await cc()); }
  ok(kette.join(' ') === 'Inarizaki|quick|false Date Kogyo|block|false', 'Eigene Wahl stellt auch die Specialty', kette.join(' '));
  ok(await p.$eval('[data-rule="oppSpecialty"]', e => e.value) === 'block' && await p.$eval('[data-rule="oppSchool"]', e => e.value) === 'Date Kogyo', 'beide Felder zeigen es');
  const bild = process.argv[2]; if (bild) { await p.locator('[data-rule="oppSchool"]').scrollIntoViewIfNeeded(); await p.screenshot({path: bild}); }
  await p.evaluate(() => { HFH.ccApi().S.tab = 'lineup'; HFH.ccApi().renderAll(); }); await p.click('[data-prof="best"]'); await p.waitForTimeout(300); const fest = await cc(); ok(fest.startsWith('|'), 'Bestteam mit festem Gegner: keine Schule', fest); await regeln(); ok(await p.$eval('[data-rule="oppSchool"]', e => e.disabled), 'dort ist das Feld aus'); await p.evaluate(() => { HFH.ccApi().S.tab = 'lineup'; HFH.ccApi().renderAll(); });
  await p.click('[data-prof="mine"]'); await p.waitForTimeout(300); ok(await cc() === 'Date Kogyo|block|false', 'zurück bei „Meine Teams“ gilt die eigene Wahl wieder', await cc());
  await regeln(); await p.selectOption('[data-rule="oppSpecialty"]', 'power'); await auf(); ok((await cc()).startsWith('|power'), 'andere Specialty: die Schule passt nicht mehr und zählt nicht', await cc());
  await p.selectOption('[data-rule="oppSpecialty"]', 'block'); await auf(); await p.selectOption('[data-rule="oppSchool"]', ''); ok((await cc()) === '|block|false', '„Nicht festgelegt“ nimmt sie weg, die Specialty bleibt', await cc());
  await p.click('#rreset'); ok(await cc() === woche, 'Standardwerte: wieder die Schule der Woche', await cc());
  await regeln(); await p.evaluate(() => { HFH.ccApi().S.tab = 'lineup'; HFH.ccApi().renderAll(); }); await p.click('.pf-soon').catch(() => 0); await p.waitForSelector('.cs-up-intro'); ok((await cc()).startsWith('|'), '„Bald in Global“: keine Schule', await cc());
  ok(!errs.length, 'keine Fehler auf der Seite', errs.join(' | '));
  await b.close(); server.close(); console.log(bad ? `${bad} Fehler` : 'alles ok'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
