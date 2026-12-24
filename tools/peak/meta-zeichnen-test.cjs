#!/usr/bin/env node
/* Die Meta-Seite zeichnet, ohne Matches aufzubauen (24.12.2026). node tools/peak/meta-zeichnen-test.cjs [--root <Hub-Ordner>]   (braucht playwright, rund 10 s)
   Am gedrosselten Handy dauerte das Zeichnen 1,1 Sekunden. Zwei Drittel davon waren ganze Matches, nur um die Specialty abzulesen, und der Text „Warum ist das Team stark?“
   für alle 16 Teams, den fast niemand aufklappt. Jetzt kommt die Specialty direkt aus der Aufstellung und der Text erst beim Öffnen. Geprüft wird deshalb:
   - die Specialty aus der Aufstellung ist bei jedem Meta-Team, auf beiden Servern und gegen jede Specialty dieselbe wie im Match
   - beim Zeichnen entsteht kein Match
   - der Kasten ist beim Öffnen gefüllt, mit Maus und Tastatur, auch nach einem Wechsel von Server oder Sprache, und nie doppelt */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), {HFH, D, M, T, ROOT, ok, ende} = require('./seite.cjs')([], {li: true});

{ const clone = o => JSON.parse(JSON.stringify(o)), bad = []; let n = 0;
  for (const c of [...M.atk, ...M.def].filter(c => c.team)) for (const srv of [null, 'jp']) for (const opp of ['none', 'power', 'quick', 'block', 'receive']) { n++;
    const t = T(c), region = HFH.PVP.region(srv, t, null), cc = Object.assign(HFH.defaultCC(), {oppSpecialty: opp, region}), a = new HFH.Sim(D, clone(t), {oppSpecialty: opp, region}, 1).specialty || null, b = HFH.lineupSpec(HFH.regionData(D, t, cc), t, cc).best || null;
    if (a !== b) bad.push(`${c.src} gegen ${opp}: im Match ${a}, aus der Aufstellung ${b}`); }
  ok(n > 500 && !bad.length, `Specialty aus der Aufstellung gleich der im Match (${n} Fälle)` + (bad.length ? ': ' + bad.slice(0, 3).join('; ') : '')); }

const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml'};
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, {'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream'}); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise(done => server.listen(0, '127.0.0.1', done)); const b = await require('playwright').chromium.launch();
  try {
    const p = await b.newPage({viewport: {width: 1280, height: 720}, serviceWorkers: 'block', locale: 'en-US'}), errs = []; p.on('pageerror', e => errs.push(e.message)); p.setDefaultTimeout(20000);
    // jedes Match, das die Seite aufbaut, zählen
    await p.addInitScript(() => { let sim; window.__matches = 0; window.HFH = Object.defineProperty({}, 'Sim', {configurable: true, enumerable: true, get: () => sim, set: v => { sim = new Proxy(v, {construct: (t, a, n) => { window.__matches++; return Reflect.construct(t, a, n); }}); }}); localStorage.setItem('peak.tab', '"meta"'); });
    await p.goto(`http://127.0.0.1:${server.address().port}/peak/`, {waitUntil: 'load'}); await p.waitForSelector('.pk-two .pk-row details.pk-why');
    const zahl = () => p.evaluate(() => window.__matches), kasten = nr => p.evaluate(nr => { const d = document.querySelectorAll('.pk-two details.pk-why')[nr]; return {offen: d.open, teile: d.children.length, ueber: [...d.querySelectorAll('.pk-whyk')].map(x => x.textContent), zeichen: d.textContent.length}; }, nr);
    ok(await zahl() === 0, `beim Zeichnen entsteht kein Match (${await zahl()})`);
    ok((await p.evaluate(() => { new HFH.Sim(HFH.DATA, HFH.peakGearApi.withCheer(HFH.peakGearApi.META.atk[0].team), {oppSpecialty: 'none'}, 1); return window.__matches; })) === 1, 'Gegenprobe: ein Match wird mitgezählt');
    const zu = await kasten(0); ok(zu.teile === 2 && !zu.offen, `zugeklappt steht noch kein Text im Kasten (${zu.zeichen} Zeichen)`);

    const sum = nr => p.locator('.pk-two details.pk-why > summary').nth(nr);
    await sum(0).click(); let k = await kasten(0); const teile = k.teile;
    ok(k.offen && ['Game plan', 'Lineup and rotation', 'Memories', 'Bonds', 'Who carries the team'].every(x => k.ueber.includes(x)) && k.zeichen > 1000, `ein Klick öffnet ihn mit Text (${k.ueber.join(', ')}; ${k.zeichen} Zeichen)`);
    await p.waitForFunction(() => /\d+ %.*18 matches/.test(document.querySelector('.pk-two details.pk-why .pk-whyc').textContent)); ok(true, 'und misst, wer das Team trägt');
    await sum(0).click(); await sum(0).click(); k = await kasten(0); ok(k.offen && k.teile === teile, `zu und wieder auf: der Text steht nur einmal da (${k.teile} Teile)`);
    await sum(1).focus(); await p.keyboard.press('Enter'); k = await kasten(1); ok(k.offen && k.zeichen > 1000, `auch mit der Eingabetaste (${k.zeichen} Zeichen)`);

    await p.click('[data-pool="japan"]'); await sum(0).click(); k = await kasten(0); ok(k.offen && k.zeichen > 1000, `nach dem Wechsel auf Japan (${k.zeichen} Zeichen)`);
    await p.evaluate(() => { HFH.peakGearApi.S.lang = 'de'; HFH.peakGearApi.render(); }); await sum(0).click(); k = await kasten(0);
    ok(k.offen && k.ueber.includes('Spielidee') && k.ueber.includes('Wer trägt das Team'), `und auf Deutsch (${k.ueber.join(', ')})`);
    ok(!errs.length, 'kein Fehler auf der Seite' + (errs.length ? ': ' + errs.slice(0, 2).join(' · ') : ''));
  } catch (e) { ok(false, String(e.message || e).split('\n')[0]); } finally { await b.close(); server.close(); ende(); }
})();
