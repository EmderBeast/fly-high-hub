#!/usr/bin/env node
/* Links, wenn der Hub schon in einem anderen Tab offen ist (24.12.2026). node tools/share/zwei-fenster-test.cjs [hub-root]   (braucht playwright, rund 30 s)
   Die Hülle (hub/shell.js) legt für jeden Link einen Merker ab, den die App abholt, und genauso geben Community, „Für dich“ und Scanner ein Team an den Simulator. Lag er
   im localStorage, holte ihn der Tab, der schon offen war: Das Team oder der Beitrag ging dort auf, und der Tab, in dem jemand geklickt hat, zeigte seine gewohnte Seite.
   Im sessionStorage sieht ihn nur der richtige Tab. */
'use strict';
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), TY = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TY[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
let bad = 0; const ok = (c, t, x) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t + (c || x === undefined ? '' : ': ' + JSON.stringify(x))); };
const pl = id => ({ id, lv: 80, skill: { S1: 3, S2: 3, S3: 3, S4: 5 } }), TEAM = { id: 'abcdefg', app: 'cc', name: 'Vom Freund', team: { slots: { 1: pl(5902), 2: pl(5203), 3: pl(5901), 4: pl(5802), 5: pl(5701), 6: pl(5801) }, libero: pl(5903), bench: [pl(5601)], liberoFor: 'MB' } };

(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const BASE = `http://127.0.0.1:${srv.address().port}`, b = await chromium.launch(), c = await b.newContext({ locale: 'de-DE', serviceWorkers: 'block', viewport: { width: 1280, height: 800 } });
  await c.addInitScript(() => { if (!localStorage.getItem('hfh:lang')) localStorage.setItem('hfh:lang', 'de'); });
  const post = { id: 'abcd2345', kind: 'talk', title: 'Beitrag vom Freund', text: 'Hallo', at: Date.now(), name: 'Freund', comments: [], sugs: [] };
  await c.route('**/api/**', r => { const u = new URL(r.request().url()); const j = u.pathname === '/api/share/abcdefg' ? TEAM : /abcd2345/.test(u.href) ? { post, comments: [], sugs: [], suggestions: [] } : null;
    return r.fulfill({ status: j ? 200 : 404, contentType: 'application/json', body: JSON.stringify(j || { error: 'not_found' }) }); });
  const seite = async () => { const p = await c.newPage(); p.api = []; p.on('request', q => { if (/\/api\/(share|com)\//.test(q.url())) p.api.push(q.url().replace(BASE, '')); }); return p; };
  const rahmen = (p, app) => p.frames().find(f => new RegExp(`/${app}/`).test(f.url())), warte = async (f, ms = 20000) => { const bis = Date.now() + ms; while (Date.now() < bis) { if (await Promise.resolve().then(f).catch(() => 0)) return true; await new Promise(r => setTimeout(r, 100)); } return false; };
  const sim = p => rahmen(p, 'cc').evaluate(() => { const S = HFH.ccApi().S; return { offen: S.teamName, reiter: S.teams.map(t => t.name) }; }), bereit = p => warte(() => rahmen(p, 'cc').evaluate(() => !!(window.HFH && HFH.ccApi && HFH.ccApi() && HFH.ccApi().S && window.HFHCom)), 40000);

  // Geteiltes Team: Tab A steht schon im CC-Simulator, der Link /t/<id> geht in Tab B auf
  const A = await seite(); await A.goto(BASE + '/#cc/lineup'); await bereit(A); const vor = await sim(A);
  const B = await seite(); await B.goto(BASE + '/#t/abcdefg'); await bereit(B); await warte(async () => (await sim(B)).offen === 'Vom Freund', 8000); const a = await sim(A), n = await sim(B);
  ok(n.offen === 'Vom Freund', 'geteiltes Team: Es geht in dem Tab auf, in dem der Link geöffnet wurde', n); ok(a.offen === vor.offen && !A.api.some(u => /share/.test(u)), 'und der andere Tab bleibt, wie er war', [a, A.api]);
  // derselbe Weg noch einmal im selben Tab, während der Simulator schon offen ist
  await B.evaluate(() => { location.hash = '#cc/lineup'; }); await B.evaluate(() => { location.hash = '#t/abcdefg'; }); ok(await warte(() => B.api.filter(u => /share/.test(u)).length === 2, 8000), 'im selben Tab noch einmal geöffnet: kommt auch an, wenn der Simulator schon offen ist', B.api);

  // Beitrag der Community: Tab A liest gerade die Liste, der Link #com/feed/<id> geht in Tab B auf
  for (const p of [A, B]) p.api.length = 0; await A.goto(BASE + '/#com/feed'); await warte(() => rahmen(A, 'com').evaluate(() => !!window.HFHCom && document.readyState === 'complete')); await A.waitForTimeout(500);
  const D = await seite(); await D.goto(BASE + '/#com/feed/abcd2345'); await warte(() => D.api.some(u => /abcd2345/.test(u)), 8000);
  ok(D.api.some(u => /abcd2345/.test(u)), 'Beitrag: Er geht in dem Tab auf, in dem der Link geöffnet wurde', D.api); ok(!A.api.some(u => /abcd2345/.test(u)), 'und der andere Tab bleibt bei seiner Liste', A.api);
  D.api.length = 0; await D.evaluate(() => { location.hash = '#com/feed'; }); await D.evaluate(() => { location.hash = '#com/feed/abcd2345'; }); ok(await warte(() => D.api.some(u => /abcd2345/.test(u)), 8000), 'im selben Tab noch einmal geöffnet: kommt auch an', D.api);
  // Klick aus einer anderen App im selben Tab (HFHCom.goFeed, zum Beispiel aus dem Simulator)
  D.api.length = 0; await D.evaluate(() => { location.hash = '#cc/lineup'; }); await bereit(D); await rahmen(D, 'cc').evaluate(() => HFHCom.goFeed('abcd2345')); ok(await warte(() => D.api.some(u => /abcd2345/.test(u)), 8000), 'aus dem Simulator heraus: der Beitrag geht im selben Tab auf', D.api);

  // Teams, die eine andere App im selben Tab an den Simulator gibt: Community („Im Simulator öffnen“) und „Für dich“ (derselbe Weg wie beim Scanner)
  // Tab A hat inzwischen Teams aus dem anderen Tab gesehen und lädt sich dafür einmal neu: warten, bis er steht
  await A.evaluate(() => { location.hash = '#cc/lineup'; }); await A.waitForTimeout(1200); await bereit(A); await A.waitForTimeout(800); await bereit(A); for (const p of [A, D]) p.api.length = 0; const vorA = await sim(A);
  await D.evaluate(() => { location.hash = '#com/feed'; }); await warte(() => rahmen(D, 'com').evaluate(() => !!window.HFHCom)); await rahmen(D, 'com').evaluate(() => HFHCom.open('cc', 'abcd2345')); await warte(() => D.api.some(u => /abcd2345/.test(u)), 6000);
  ok(D.api.some(u => /abcd2345/.test(u)) && !A.api.some(u => /abcd2345/.test(u)), 'Team aus der Community: Der Simulator im selben Tab holt es, der andere Tab nicht', [D.api, A.api]);
  await D.evaluate(() => { location.hash = '#me/compare/5501-5902'; }); await warte(() => rahmen(D, 'me').evaluate(() => !!document.querySelector('[data-test]'))); await rahmen(D, 'me').evaluate(() => document.querySelector('[data-test]').click());
  const duell = p => rahmen(p, 'cc').evaluate(() => !!(HFH.duellState && HFH.duellState())); await warte(() => duell(D), 15000); const nachA = await sim(A);
  ok(await duell(D), '„Für dich“: Die beiden Teams treten im selben Tab gegeneinander an'); ok(!await duell(A) && JSON.stringify(nachA) === JSON.stringify(vorA), 'und der andere Tab bleibt, wie er war', [vorA, nachA]);

  // Scanner: Beispielbild lesen, Team übergeben. Einmal im Hub, einmal als eigene Seite, beide Male mit Tab A daneben
  const scanne = async f => { await warte(() => f().evaluate(() => !!document.querySelector('[data-ex]'))); await f().evaluate(() => document.querySelector('[data-ex]').click()); await warte(() => f().evaluate(() => !document.getElementById('result').hidden), 60000); await f().evaluate(() => { document.getElementById('optRun').checked = false; document.getElementById('goCC').click(); }); };
  const gescannt = p => sim(p).then(s => /^Scan \d/.test(s.offen));
  await D.evaluate(() => { location.hash = '#scan/team'; }); await scanne(() => rahmen(D, 'scan')); await warte(() => gescannt(D), 15000); ok(await gescannt(D) && !await gescannt(A), 'Scanner im Hub: Das Team kommt im selben Tab an', [await sim(D), await sim(A)]);
  const E = await seite(); await E.goto(BASE + '/scan/'); await scanne(() => E.mainFrame()); await bereit(E); await warte(() => gescannt(E), 15000); ok(/#cc\/lineup/.test(E.url()) && await gescannt(E) && !await gescannt(A), 'Scanner als eigene Seite: Der Simulator geht im selben Tab auf und hat das Team', [E.url(), await sim(A)]);

  // Wer den Hub noch von vor dem 24.12.2026 offen hat, dessen Hülle legt den Merker ins localStorage: Beim Laden zählt er auch von dort, sonst ginge er verloren
  for (const p of [A, B, D, E]) await p.close(); const F = await seite(); await F.goto(BASE + '/leer'); await F.evaluate(() => localStorage.setItem('hfh:share:want', 'abcdefg|' + Date.now())); await F.goto(BASE + '/#cc/lineup'); await bereit(F);
  ok(await warte(() => F.api.some(u => /share/.test(u)), 8000) && await F.evaluate(() => !localStorage.getItem('hfh:share:want')), 'Merker einer alten Hülle: Das geteilte Team kommt beim Laden trotzdem', F.api);
  await F.evaluate(() => localStorage.setItem('hfh:com:open', 'abcd2345|' + Date.now())); await F.evaluate(() => { location.hash = '#com/feed'; }); ok(await warte(() => F.api.some(u => /posts\/abcd2345/.test(u)), 8000), 'und der Beitrag auch', F.api);

  await b.close(); srv.close(); console.log(bad ? `${bad} Fehler` : 'Links bei zwei offenen Tabs: alles ok'); process.exitCode = bad ? 1 : 0;
})().catch(e => { console.error(e); process.exit(1); });
