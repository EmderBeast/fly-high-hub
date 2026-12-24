// Besucherzählung und ihre Übersicht /stats/: Schritte neuer Spieler aus dem HFH Client (ev:client-…) werden gezählt und stehen in einer eigenen Karte.
// Dazu zwei Karten dafür, wo Leute abspringen, und die Fehler aus hub/fehler.js.
//   node tools/hub/stats-test.cjs [bild.png [bild2.png [bild3.png]]]
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
let fails = 0; const ok = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (c || x === undefined ? '' : '  ' + JSON.stringify(x))); if (!c) fails++; };

async function service() {
  const { fakeD1 } = await import('../client/d1.mjs'), { onRequest } = await import('../../functions/api/stats/[[path]].js');
  const { db, raw } = fakeD1({ slow: false }), env = { ACCOUNTS_DB: db };
  const send = (body, h) => onRequest({ env, params: { path: ['hit'] }, request: new Request('https://x/api/stats/hit', { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'text/plain', origin: 'https://fly-high-hub.pages.dev', 'user-agent': 'HFH-Client', ...h } }) });
  for (const e of ['client-new.20261224', 'client-new.20261224', 'client-login.20261224', 'client-ccopt-yes']) await send({ e, p: 'client' });
  await send({ e: 'client-new.20261224', p: 'client' }, { 'user-agent': 'python-requests/2' });
  await send({ e: 'client-new.20261224', p: 'client' }, { origin: 'https://irgendwo.example' });
  const rows = Object.fromEntries(raw.prepare(`SELECT k, n FROM stat_days WHERE k LIKE 'ev:%'`).all().map(r => [r.k, r.n]));
  ok(rows['ev:client-new.20261224'] === 2 && rows['ev:client-login.20261224'] === 1 && rows['ev:client-ccopt-yes'] === 1 && Object.keys(rows).length === 3, 'der Client zählt mit, fremde Seiten und Skripte nicht', rows);
  ok(!raw.prepare(`SELECT sql FROM sqlite_master WHERE name = 'stat_days'`).get().sql.match(/uid|ip|name/i), 'gespeichert werden nur Tag, Schlüssel und Zahl');
}

async function page() {
  const { chromium } = require('playwright');
  const ago = d => new Date(Date.now() - d * 864e5).toISOString().slice(0, 10), day = ago(0), rows = o => Object.entries(o).map(([k, n]) => ({ day, k, n }));
  const steps = (d, o) => Object.fromEntries(Object.entries(o).map(([k, n]) => [`ev:client-${k}.${ago(d).replace(/-/g, '')}`, n]));
  // 20 Installationen vor zehn Tagen, 20 von heute; dazu eine Gruppe, die vor dem Zeitraum begann und erst jetzt eine Woche alt wird
  let from = ago(29), data = rows({ pv: 50, uv: 9, visit: 12, 'ev:login': 4, 'ev:client-ccopt-yes': 7, 'ev:client-ccopt-no': 2, ...steps(10, { new: 20, login: 18, coach: 8, hub: 6, remind: 5, day2: 14, week: 6 }),
    ...steps(0, { new: 20, login: 12, coach: 4, hub: 3 }), ...steps(40, { login: 1, week: 90 }) });
  const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2' };
  const srv = http.createServer((q, r) => {
    const u = q.url.split('?')[0];
    if (u === '/api/stats/sum') { r.setHeader('content-type', 'application/json'); return r.end(JSON.stringify({ from, to: day, rows: data })); }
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
  ok(d.rows[5] === 'An einem anderen Tag wieder da 14 70 %' && d.rows[6] === 'Nach einer Woche noch da 6 30 %', 'wer wiederkam: nur von Installationen, die schon alt genug sind, und nie aus einer Gruppe vor dem Zeitraum', d.rows);
  ok(d.say.includes('vor „Erstes Ergebnis vom Team Coach“ verloren: 18 von 30') && d.say.includes('7 mit Ja und 2 mit Noch nicht'), 'ein Satz sagt, wo die meisten aufhören', d.say);
  ok(!/client/.test(d.ev) && d.ev.includes('Login mit Discord'), 'die Schritte stehen nicht noch einmal zwischen den Knöpfen', d.ev);
  if (process.argv[2]) await (await p.$('#client')).evaluateHandle(e => e.parentElement).then(h => h.asElement().screenshot({ path: process.argv[2] }));
  data = rows({ pv: 3, ...steps(0, { new: 2 }) }); await p.click('[data-d="7"]'); await p.waitForFunction(() => /zu wenige/.test(document.querySelector('#client').innerText));
  ok((await get()).rows[6] === 'Nach einer Woche noch da – noch zu früh', 'eine frische Installation kann noch keine Woche alt sein');
  data = rows({ pv: 3 }); await p.click('[data-d="90"]'); await p.waitForFunction(() => /Noch keine Daten/.test(document.querySelector('#client').innerText));
  // Wo Leute abspringen und was kaputtging. Der erste Tag der Zählung (24.12.2026) ist nur ein halber und zählt nicht mit; ein Fehlertext kommt von fremden Geräten und bleibt Text
  const at = (day, o) => Object.entries(o).map(([k, n]) => ({ day, k, n })), boese = 'err:wiki/home|chrome-m|TypeError|wiki/lib/wiki.js:7:9|<img src=x onerror=document.title=1>';
  data = [...at('2026-12-24', { visit: 1000, 'land:wiki/home': 1000, 'err:cc/lineup|chrome-m|TypeError|cc/index.html:9:3|x is not a function': 2 }),
    ...at('2026-12-25', { visit: 200, 'deep:2': 120, 'deep:3': 80, 'deep:5': 30, 'land:wiki/home': 100, 'stay:wiki/home': 70, 'land:page/players': 90, 'stay:page/players': 45, 'land:me/pick': 4, 'land:cc/lineup': 6, 'stay:cc/lineup': 6,
      'err:cc/lineup|webview-m|TypeError|cc/index.html:9:3|x is not a function': 5, 'err:cc/meta|chrome|TypeError|cc/index.html:9:3|x is not a function': 1, 'err:peak/meta|safari-m-old|Start|peak/index.html|': 1, 'err:pot/perfect|edge|File404|pot/app.js|': 3, [boese]: 1 })];
  await p.click('[data-d="30"]'); await p.waitForFunction(() => /nicht hoch/.test(document.querySelector('#err').innerText));
  const n = await p.evaluate(() => { const z = s => [...document.querySelectorAll(s + ' tr')].map(r => r.innerText.replace(/\s+/g, ' ').trim()); return { deep: z('#deep'), stay: z('#stay'), err: z('#err'), bild: document.querySelectorAll('#err img').length, titel: document.title }; });
  ok(n.deep.join('|') === 'Besuch begonnen 200 100 %|Zweite Seite geöffnet 120 60 %|Dritte Seite 80 40 %|Fünfte Seite 30 15 %', 'wie weit ein Besuch kommt, ab dem ersten ganzen Tag', n.deep);
  ok(n.stay.join('|') === 'page/players 45 50 % von 90|wiki/home 30 30 % von 100', 'Einstiegsseiten, die niemanden halten: die meisten Verlorenen zuerst, zu wenige Besuche bleiben weg', n.stay);
  ok(n.err.length === 4 && /^TypeError: x is not a function cc\/index.html:9:3 · Seite cc\/lineup, cc\/meta · chrome-m, webview-m, chrome · zuletzt 25\.12\. 8$/.test(n.err[0]) && /^Datei fehlt \(404\) pot\/app.js .* 3$/.test(n.err[1]) && n.err.some(x => /^Eine App kam nicht hoch peak\/index.html .*safari-m-old/.test(x)), 'derselbe Fehler steht einmal da, mit allen Seiten und Browsern', n.err);
  ok(!n.bild && n.titel !== '1' && n.err.some(x => x.includes('<img src=x')), 'ein fremder Fehlertext bleibt Text', n);
  if (process.argv[3]) await (await p.$('.grid')).screenshot({ path: process.argv[3] });
  // Das erste Ergebnis und „Hat dir das geholfen?“: je eine Karte, nicht noch einmal zwischen den Knöpfen; der 24.12. zählt auch hier nicht mit
  const leer = await p.evaluate(() => [document.querySelector('#win').innerText, document.querySelector('#help').innerText]);
  ok(leer[0] === 'Noch keine Daten.' && leer[1] === 'Noch keine Antworten.', 'ohne Ergebnisse und Antworten steht das da', leer);
  data = [...at('2026-12-24', { visit: 50, 'ev:win_cc': 30, 'ev:help_yes': 9 }),
    ...at('2026-12-25', { visit: 200, 'ev:win_cc': 40, 'ev:win_cc_example': 20, 'ev:win_me_for-you': 10, 'ev:win_neu': 1, 'ev:help_yes': 9, 'ev:help_no': 3, 'ev:help_share': 2, 'ev:login': 4,
      'evp:help_yes|cc/lineup': 8, 'evp:help_yes|peak/lineup': 1, 'evp:help_no|cc/lineup': 1, 'evp:help_no|peak/lineup': 2, 'evp:win_cc|cc/lineup': 40 })];
  await p.click('[data-d="90"]'); await p.waitForFunction(() => /👍/.test(document.querySelector('#help').innerText));
  const w = await p.evaluate(() => { const z = s => [...document.querySelectorAll(s + ' tr')].map(r => r.innerText.replace(/\s+/g, ' ').trim()); return { win: z('#win'), help: z('#help'), je: document.querySelector('#help .hint').innerText, ev: document.querySelector('#ev').innerText }; });
  ok(w.win.join('|') === 'CC-Simulator, eigenes Team 40 20 %|CC-Simulator, Beispielteam 20 10 %|Für dich, mit Karten 10 5 %|neu 1 1 %', 'je Werkzeug, wie viele ein Ergebnis bekamen, ein neues Werkzeug mit seinem Namen', w.win);
  ok(await p.evaluate(() => [...document.querySelectorAll('.grid table')].every(t => t.scrollWidth <= t.closest('.card').clientWidth)), 'keine Tabelle läuft aus ihrer Karte');
  ok(w.help.join('|') === '👍 Ja 9 75 %|👎 Nein 3 25 %' && w.je === 'cc/lineup: 8 Ja, 1 Nein · peak/lineup: 1 Ja, 2 Nein', 'die Antworten, auch je Seite', w);
  ok(!/win_|help_yes|help_no/.test(w.ev) && w.ev.includes('Link geteilt nach „Hat geholfen“'), 'Ergebnisse und Antworten stehen nicht noch einmal zwischen den Knöpfen', w.ev);
  if (process.argv[4]) await (await p.$('#win')).evaluateHandle(e => e.closest('.grid')).then(h => h.asElement().screenshot({ path: process.argv[4] }));
  ok(!errors.length, 'kein Fehler auf der Seite, auch mit wenigen oder keinen Zahlen', errors);
  await b.close(); srv.close();
}
service().then(page).then(() => { console.log(fails ? fails + ' Fehler' : 'Besucherzählung: alles in Ordnung'); process.exit(fails ? 1 : 0); }, e => { console.error(e); process.exit(1); });
