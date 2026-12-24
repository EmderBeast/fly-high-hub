#!/usr/bin/env node
/* Berichtigungen zu Videos (tools/video/korrekturen.json): Die Zahlen stimmen noch mit den Rechnern, das Wissen von Bot und Web-Chat kennt sie, und die Seite zeigt sie
   über dem Video. node tools/video/korrekturen-test.cjs [hub-root]   (braucht playwright, rund 6 s)
   Anlass (24.12.2026): Das F2P-Video nennt 775 Diamanten je Character Event, es sind 125 und dazu 15 Tickets. Bot und Web-Chat gaben die falsche Zahl weiter */
'use strict';
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const FIX = JSON.parse(read('tools/video/korrekturen.json')), C = require(path.join(ROOT, 'wiki/lib/diacore.js')), D = JSON.parse(read('discord/wissen.json')).hub, LANG = ['en', 'de', 'es', 'fr', 'pt'];
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
let bad = 0; const ok = (c, t, d) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t + (c || !d ? '' : ': ' + d)); };

// Zahlen eines Textes, „30,000“ „30.000“ und „30 000“ sind dieselbe
const nums = t => new Set((t.match(/\d{1,3}(?:[., ]\d{3})+(?!\d)|\d+/g) || []).map(x => +x.replace(/\D/g, '')));
const must = (id, what, list) => { for (const l of LANG) { const n = nums(FIX[id][l] || ''), miss = list.filter(x => !n.has(x)); ok(!miss.length, `${id} (${l}): ${what}`, `im Text fehlen ${miss.join(', ')}`); } };

{ // Gacha: Kopien mit der Gratis-Kopie bei Zug 200 und den Tickets, die das Banner zurückgibt
  const d0 = C.pityDist('sp', 0), two = C.need('sp', d0, 2), five = C.need('sp', d0, 5), back = C.REW.sp.filter(x => x[1] === 't').reduce((a, x) => a + x[2], 0);
  must('gacha-2026-12-13', '2 und 5 Kopien wie im Rechner', [200, two.sure, two.sure * C.COST.sp, five.p90, five.p90 * C.COST.sp, back]);
  // F2P: was ein Character Event bringt und wie weit man mit allen Tickets kommt (Eintrag „Free diamonds and tickets“)
  const inc = D.chunks.find(c => c.kind === 'income').text;
  const line = /Character Event\*? (\d+) \+ (\d+) SP tickets \+ (\d+) Memory tickets/.exec(inc), per30 = +(/about (\d+) SP pulls in 30 days/.exec(inc) || [])[1], net = C.need('sp', d0, 1).p90 - back;
  ok(line && per30, 'Eintrag „Free diamonds and tickets“ nennt Character Event und Züge in 30 Tagen');
  must('f2p-2026-12-13', 'Character Event, Züge am Tag, Tage und SP-Spieler in sechs Monaten', [+line[1], +line[2], +line[3], Math.round(per30 / 30), C.need('sp', d0, 1).p90, Math.round(net / (per30 / 30)), Math.round(182 * per30 / 30 / net)]);
}
{ const w = {}; new Function('window', read('wiki/lib/vidmeta.js'))(w); for (const [id, f] of Object.entries(FIX)) {
  ok(JSON.stringify((w.HFH_VIDMETA[id] || {}).fix) === JSON.stringify(f), `${id}: steht in wiki/lib/vidmeta.js`, 'node tools/video/vid-meta.cjs laufen lassen');
  const c = D.chunks.filter(x => x.id === id); ok(c.length && c.every(x => x.text.includes(f.en)), `${id}: steht im Wissen von Bot und Web-Chat`, 'node tools/wissen/build.cjs laufen lassen'); } }

(async () => {
  await new Promise(d => server.listen(0, '127.0.0.1', d)); const b = await chromium.launch();
  await Promise.all(['de', 'en'].map(async lang => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(l => localStorage.setItem('hfh:lang', l), lang);
    await p.goto(`http://127.0.0.1:${server.address().port}/wiki/index.html#videos`); await p.waitForSelector('#vidMain');
    const note = () => p.$$eval('#tab-videos .vid-fix', l => l.map(x => x.textContent)), first = await note();
    ok(!first.length, `Seite (${lang}): kein Hinweis über einem Video ohne Fehler`, first.join(' | '));
    for (const [id, f] of Object.entries(FIX)) {
      // Videos mit mode stehen nicht auf #videos, sondern auf #ccvideos bzw. #peakvideos
      const mode = (read('wiki/lib/wiki.js').match(new RegExp('\\{ id: "' + id.replace(/\./g, '\\.') + '", page: "[\\w-]+"(?:, mode: "(\\w+)")?')) || [])[1] || '';
      await p.evaluate(h => { location.hash = h; }, '#' + mode + 'videos'); await p.waitForSelector(`#tab-${mode}videos #vidList`);
      await p.click(`#vidList [data-vplay="${id}"]`); await p.waitForFunction(i => document.querySelector('#vidMain').dataset.vid === i, id); const n = await p.$$eval('.vid-fix', l => l.map(x => x.textContent));
      const box = await p.evaluate(() => { const a = document.querySelector('.vid-fix'), v = document.querySelector('#vidMain'); return a && { over: a.getBoundingClientRect().bottom <= v.getBoundingClientRect().top, breit: document.documentElement.scrollWidth <= innerWidth }; });
      ok(n.length === 1 && n[0].includes(f[lang]) && box.over && box.breit, `Seite (${lang}): Berichtigung über „${id}“, nichts ragt aus dem Bild`, JSON.stringify([n, box]).slice(0, 300));
    }
    ok(!errs.length, `Seite (${lang}): keine Fehler im Browser`, errs.join(' | ')); await c.close();
  }));
  await b.close(); server.close(); console.log(bad ? `\n${bad} Prüfung(en) rot` : '\nalles ok'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
