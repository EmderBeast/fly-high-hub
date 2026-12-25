#!/usr/bin/env node
/* Download-Seite der Android-App (scan/#app, 25.12.2026). node tools/scan/app-seite-test.cjs [hub-root]   (braucht playwright, rund 5 s)
   Anlass: Fassung, Prüfsumme und Größe stehen an fünf Stellen von Hand, und der Knopf „Testversion für Tester“ blieb sichtbar, obwohl er versteckt war
   (.app-dl setzt display und gewinnt gegen das Attribut hidden).
   - app/update.json, die APK, die Seite, „const rel“ in scan/app.js und client/download/ nennen dieselbe Fassung
   - „Testversion für Tester“ ist nur zu sehen, solange im Testkanal eine neuere Fassung liegt, und führt dann zu ihr
   - dasselbe gilt für „Test version“ auf client/download/, und der Datenschutz nennt den Schalter fürs Senden mit seinem heutigen Namen
   - jeder Text der App-Seite steht auch auf Englisch da, am Handy ist nichts breiter als der Bildschirm */
'use strict';
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json' };
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t); };

const now = JSON.parse(rd('app/update.json')), apk = fs.readFileSync(path.join(ROOT, 'app/Fly-High-Hub.apk')), page = rd('scan/index.html'), js = rd('scan/app.js');
ok(now.size === apk.length && now.sha256 === crypto.createHash('sha256').update(apk).digest('hex'), `app/update.json passt zur APK (${now.versionName})`);
ok(page.includes(`<b>${now.versionName}</b>`) && page.includes(now.sha256), 'die Seite nennt dieselbe Fassung und Prüfsumme');
const mb = (now.size / 1e6).toFixed(1);
ok(page.includes(`(APK, ${mb.replace('.', ',')} MB)`) && js.includes(`(APK, ${mb} MB)`), `der Knopf nennt die richtige Größe (${mb} MB)`);
ok(new RegExp(`const rel = ${now.versionCode};`).test(js), 'scan/app.js kennt die Nummer der Fassung für alle');
ok(rd('client/download/index.html').includes(`id="apkVer">${now.versionName}<`), 'client/download/ nennt dieselbe Fassung');
const law = rd('legal/index.html');   // wer das Senden ausschalten will, muss den Schalter finden: so heißt er in der App seit 2.7.0
ok(['„Den Simulator besser machen“', '„Matches anonym schicken“', '“Make the simulator better”', '“Send matches anonymously”'].every(x => law.includes(x)), 'Datenschutz nennt den Schalter so, wie er in der App heißt');
const items = law.split('<li>').filter(x => /^<b>(Abstürze der App|Crashes of the app):<\/b>/.test(x));   // die App meldet sie von selbst (Crash.java), das muss bei den Angaben zur App stehen
ok(items.length === 2 && /„App und Hilfe“.*„Abstürze melden“/.test(items[0]) && /“App and help”.*“Report crashes”/.test(items[1]), 'Datenschutz: eigener Punkt zu Abstürzen der App, mit dem Schalter, auf Deutsch und Englisch');

let test; const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (p === '/app/test/update.json') { r.writeHead(200, { 'content-type': 'application/json' }); return r.end(JSON.stringify(test)); }
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
(async () => {
  await new Promise(d => server.listen(0, '127.0.0.1', d)); const BASE = `http://127.0.0.1:${server.address().port}`, b = await chromium.launch();
  const open = async (code, lang) => {
    test = { versionCode: code, versionName: '9.9.9', url: 'https://fly-high-hub.pages.dev/app/test/Fly-High-Hub-9.9.9.apk' };
    const c = await b.newContext({ viewport: { width: 390, height: 800 } }); await c.addInitScript(l => localStorage.setItem('hfh:lang', l), lang);
    await c.route(u => u.origin !== BASE, r => r.abort()); const p = await c.newPage(), err = []; p.on('pageerror', e => err.push(e.message));
    const asked = p.waitForResponse(r => r.url().includes('/app/test/update.json')); await p.goto(BASE + '/scan/#app'); await (await asked).finished(); await p.waitForTimeout(100);
    const got = await p.evaluate(() => ({ lang: document.documentElement.lang, wide: document.documentElement.scrollWidth - innerWidth, test: document.getElementById('appTestDl').getClientRects().length > 0,
      to: document.getElementById('appTestDl').getAttribute('href'), texts: [...document.querySelectorAll('#pg-app [data-t]')].map(e => [e.dataset.t, e.textContent.trim()]) }));
    await c.close(); return { ...got, err };
  };
  // derselbe Knopf auf der Download-Seite des Clients
  const client = async code => {
    test = { versionCode: code, versionName: '9.9.9', url: 'https://fly-high-hub.pages.dev/app/test/Fly-High-Hub-9.9.9.apk' };
    const c = await b.newContext({ viewport: { width: 390, height: 800 } }); await c.route(u => u.origin !== BASE, r => r.abort()); const p = await c.newPage();
    const asked = p.waitForResponse(r => r.url().includes('/app/test/update.json')); await p.goto(BASE + '/client/download/'); await (await asked).finished(); await p.waitForTimeout(100);
    const got = await p.evaluate(() => { const a = document.getElementById('apkTest'); return { seen: a.getClientRects().length > 0, to: a.getAttribute('href') }; });
    await c.close(); return got;
  };
  const cSame = await client(now.versionCode), cNewer = await client(now.versionCode + 1);
  ok(!cSame.seen && cNewer.seen && cNewer.to === '/app/test/Fly-High-Hub-9.9.9.apk', 'client/download/: „Test version“ ist nur bei einer neueren Fassung zu sehen');
  const same = await open(now.versionCode, 'de'), newer = await open(now.versionCode + 1, 'en');
  ok(!same.test, 'gleiche Fassung im Testkanal: der Knopf „Testversion“ ist nicht zu sehen');
  ok(newer.test && newer.to === '/app/test/Fly-High-Hub-9.9.9.apk', 'neuere Fassung im Testkanal: der Knopf ist da und führt zu ihr');
  const de = new Map(same.texts), left = newer.texts.filter(([k, v]) => !v || v === de.get(k) && v !== 'Updates').map(x => x[0]);   // „Updates“ heißt in beiden Sprachen so
  ok(same.lang === 'de' && newer.lang === 'en' && !left.length, 'alle Texte auch auf Englisch' + (left.length ? ': es fehlt ' + left.join(', ') : ''));
  ok(same.wide <= 0 && newer.wide <= 0 && !same.err.length && !newer.err.length, 'am Handy passt alles, keine Fehler ' + [...same.err, ...newer.err].join(' | '));
  await b.close(); server.close(); console.log(bad ? `${bad} Fehler` : 'App-Seite: alles ok'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
