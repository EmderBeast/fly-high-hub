// Besucherzählung und ihre Übersicht /stats/: Schritte neuer Spieler aus dem HFH Client (ev:client-…) werden gezählt und stehen in einer eigenen Karte.
//   node tools/hub/stats-test.cjs [bild.png]
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
let fails = 0; const ok = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (c || x === undefined ? '' : '  ' + JSON.stringify(x))); if (!c) fails++; };

async function service() {
  const { fakeD1 } = await import('../client/d1.mjs'), { onRequest } = await import('../../functions/api/stats/[[path]].js');
  const { db, raw } = fakeD1({ slow: false }), env = { ACCOUNTS_DB: db };
  const send = (body, h) => onRequest({ env, params: { path: ['hit'] }, request: new Request('https://x/api/stats/hit', { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'text/plain', origin: 'https://fly-high-hub.pages.dev', 'user-agent': 'HFH-Client', ...h } }) });
  for (const e of ['client-new', 'client-new', 'client-login', 'client-ccopt-yes']) await send({ e, p: 'client' });
  await send({ e: 'client-new', p: 'client' }, { 'user-agent': 'python-requests/2' });
  await send({ e: 'client-new', p: 'client' }, { origin: 'https://irgendwo.example' });
  const rows = Object.fromEntries(raw.prepare(`SELECT k, n FROM stat_days WHERE k LIKE 'ev:%'`).all().map(r => [r.k, r.n]));
  ok(rows['ev:client-new'] === 2 && rows['ev:client-login'] === 1 && rows['ev:client-ccopt-yes'] === 1 && Object.keys(rows).length === 3, 'der Client zählt mit, fremde Seiten und Skripte nicht', rows);
  ok(!raw.prepare(`SELECT sql FROM sqlite_master WHERE name = 'stat_days'`).get().sql.match(/uid|ip|name/i), 'gespeichert werden nur Tag, Schlüssel und Zahl');
}

async function page() {
  const { chromium } = require('playwright');
  const day = new Date().toISOString().slice(0, 10), rows = o => Object.entries(o).map(([k, n]) => ({ day, k, n }));
  let data = rows({ pv: 50, uv: 9, visit: 12, 'ev:login': 4, 'ev:client-new': 40, 'ev:client-login': 30, 'ev:client-coach': 12, 'ev:client-hub': 9, 'ev:client-remind': 5, 'ev:client-day2': 14, 'ev:client-week': 6, 'ev:client-ccopt-yes': 7, 'ev:client-ccopt-no': 2 });
  const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2' };
  const srv = http.createServer((q, r) => {
    const u = q.url.split('?')[0];
    if (u === '/api/stats/sum') { r.setHeader('content-type', 'application/json'); return r.end(JSON.stringify({ from: day, to: day, rows: data })); }
    if (u.startsWith('/api/')) { r.setHeader('content-type', 'application/json'); return r.end('{"rows":[],"groups":0}'); }
    let f = path.join(ROOT, decodeURIComponent(u)); if (!f.startsWith(ROOT)) { r.statusCode = 403; return r.end(); }
    try { if (fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); r.setHeader('content-type', T[path.extname(f)] || 'application/octet-stream'); r.end(fs.readFileSync(f)); } catch (e) { r.statusCode = 404; r.end(); }
  }).listen(0, '127.0.0.1');
  await new Promise(d => srv.once('listening', d));
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 900 } }), errors = [];
  p.on('pageerror', e => errors.push(String(e)));
  await p.goto(`http://127.0.0.1:${srv.address().port}/stats/`); await p.waitForSelector('#client table');
  const get = () => p.evaluate(() => ({ rows: [...document.querySelectorAll('#client tr')].map(r => r.innerText.replace(/\s+/g, ' ').trim()), say: document.querySelector('#client .hint') ? document.querySelector('#client .hint').innerText : '', ev: document.querySelector('#ev').innerText }));
  let d = await get();
  ok(d.rows.length === 7 && d.rows[0] === 'Client zum ersten Mal gestartet 40 100 %' && d.rows[2] === 'Erstes Ergebnis vom Team Coach 12 30 %', 'jeder Schritt mit Zahl und Anteil, in der Reihenfolge der Schritte', d.rows);
  ok(d.say.includes('vor „Erstes Ergebnis vom Team Coach“ verloren: 18 von 30') && d.say.includes('7 mit Ja und 2 mit Noch nicht'), 'ein Satz sagt, wo die meisten aufhören', d.say);
  ok(!/client/.test(d.ev) && d.ev.includes('Login mit Discord'), 'die Schritte stehen nicht noch einmal zwischen den Knöpfen', d.ev);
  if (process.argv[2]) await (await p.$('#client')).evaluateHandle(e => e.parentElement).then(h => h.asElement().screenshot({ path: process.argv[2] }));
  data = rows({ pv: 3, 'ev:client-new': 2 }); await p.click('[data-d="7"]'); await p.waitForFunction(() => /zu wenige/.test(document.querySelector('#client').innerText));
  data = rows({ pv: 3 }); await p.click('[data-d="90"]'); await p.waitForFunction(() => /Noch keine Daten/.test(document.querySelector('#client').innerText));
  ok(!errors.length, 'kein Fehler auf der Seite, auch mit wenigen oder keinen Zahlen', errors);
  await b.close(); srv.close();
}
service().then(page).then(() => { console.log(fails ? fails + ' Fehler' : 'Besucherzählung: alles in Ordnung'); process.exit(fails ? 1 : 0); }, e => { console.error(e); process.exit(1); });
