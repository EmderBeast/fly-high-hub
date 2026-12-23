// Ende-zu-Ende-Test der Konten (hub/account.js + functions/api/acct): zwei "Geräte" (Browser-Kontexte) melden sich an.
// Braucht einen laufenden `wrangler pages dev` mit Test-Discord (tools/acct/mock-discord.cjs), siehe tools/acct/README.md.
// Aufruf: node tools/acct/e2e.cjs [http://127.0.0.1:8788] [Ordner für Screenshots]
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:8788', SHOTS = process.argv[3] || '';
const fs = require('fs'), path = require('path');
let fails = 0;
const ok = (c, msg) => { console.log((c ? 'ok   ' : 'FAIL ') + msg); if (!c) fails++; };
const shot = async (p, name) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: path.join(SHOTS, name) }); } };
const get = (p, k) => p.evaluate(k => localStorage.getItem(k), k);
async function device(b, name, data, vp) {
  const c = await b.newContext({ viewport: vp || { width: 1280, height: 820 }, locale: 'de-DE' });
  const p = await c.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push(String(e.message || e)));
  await p.goto(BASE + '/#wiki/home'); await p.waitForTimeout(800);
  await p.evaluate(d => { for (const k in d) localStorage.setItem(k, d[k]); }, data || {});
  await p.reload(); await p.waitForSelector('#acctBtn:not([hidden])', { timeout: 15000 });
  return { c, p };
}
async function login(p) {
  await p.click('#acctBtn'); await p.waitForSelector('#acct.on .dbtn');
  await Promise.all([p.waitForURL(/#/), p.click('#acct .dbtn')]);
  await p.waitForFunction(() => window.HFHAccount && window.HFHAccount.user, null, { timeout: 15000 });
}
(async () => {
  const b = await chromium.launch();
  // Gerät A: eigene Daten, dann Login → alles geht ins (leere) Konto
  const A = await device(b, 'A', { 'hfh:own': JSON.stringify({ v: 1, t: 1, chars: [1101, 1201] }), 'hfh-cc-sim-v1:teamName': JSON.stringify('A-Team'), 'hfh:ui': JSON.stringify({ theme: 'light', acc: 'orange' }), 'hfh:lang': 'de' });
  ok(await A.p.textContent('#acctBtn') === 'Mit Discord anmelden', 'A: Login-Knopf sichtbar');
  await A.p.click('#acctBtn'); await A.p.waitForSelector('#acct.on .dbtn'); await shot(A.p, '1-login-fenster.png'); await A.p.click('#acct .pclose');
  await login(A.p); await A.p.waitForTimeout(1500);
  ok((await A.p.textContent('#acctBtn')).includes('Emder Test'), 'A: angemeldet, Name in der Leiste');
  ok(await A.p.isVisible('#acctToast.on'), 'A: Willkommens-Hinweis'); await shot(A.p, '2a-angemeldet.png');
  await A.p.evaluate(() => window.HFHAccount.open()); await A.p.waitForSelector('#acct.on .who'); await A.p.waitForTimeout(800); await shot(A.p, '2-konto-fenster.png');
  const exp = await A.p.evaluate(() => fetch('/api/acct/export').then(r => r.json()));
  ok(exp.data['hfh-cc-sim-v1:teamName'] === '"A-Team"' && exp.data['hfh:own'], 'A: Daten im Konto (Export)');
  ok(!('hfh:acct' in exp.data) && !('hfh3in1:tab' in exp.data), 'A: Geräte-Zustände nicht im Konto');

  // Gerät B: andere Daten → Konfliktfenster, Konto-Stand nehmen; Meine Karten werden vereinigt, Einstellungen vom Konto
  const B = await device(b, 'B', { 'hfh:own': JSON.stringify({ v: 1, t: 2, chars: [1301] }), 'hfh-cc-sim-v1:teamName': JSON.stringify('B-Team'), 'peak.inv': JSON.stringify({ own: [5] }) });
  await B.p.click('#acctBtn'); await B.p.waitForSelector('#acct.on .dbtn');
  await Promise.all([B.p.waitForURL(/#/), B.p.click('#acct .dbtn')]);
  await B.p.waitForSelector('#acct.on [data-c="acc"]', { timeout: 15000 }); await shot(B.p, '3-konflikt.png');
  ok(/CC.simulator/i.test(await B.p.textContent('#acct .cf')), 'B: Konflikt nennt CC-Simulator');
  await B.p.click('#acct [data-c="acc"]'); await B.p.waitForTimeout(2500);
  ok(await get(B.p, 'hfh-cc-sim-v1:teamName') === '"A-Team"', 'B: Konto-Stand übernommen (A-Team)');
  const own = JSON.parse(await get(B.p, 'hfh:own'));
  ok(JSON.stringify(own.chars) === '[1101,1201,1301]', 'B: Meine Karten vereinigt ' + JSON.stringify(own.chars));
  ok(JSON.parse(await get(B.p, 'hfh:ui')).theme === 'light' && await B.p.evaluate(() => document.documentElement.dataset.hubTheme) === 'light', 'B: Anpassen (hell) vom Konto übernommen und angewendet');
  ok(await get(B.p, 'hfh:lang') === 'de', 'B: Sprache vom Konto');
  const bks = await B.p.evaluate(() => fetch('/api/acct/backups').then(r => r.json()));
  ok(bks.backups.length === 1 && /ersten Login|first login/.test(bks.backups[0].label), 'B: Sicherung des Geräte-Stands angelegt');
  const bk = await B.p.evaluate(id => fetch('/api/acct/backup?id=' + id).then(r => r.json()), bks.backups[0].id);
  ok(bk.data['hfh-cc-sim-v1:teamName'] === '"B-Team"', 'B: Sicherung enthält B-Team');

  // B ändert etwas in einer App (Rahmen schreibt in localStorage) → kommt auf A an
  await B.p.evaluate(() => { const f = document.querySelector('main iframe'); f.contentWindow.localStorage.setItem('hfhtools:teams', JSON.stringify({ cur: 0, list: [{ name: 'Von B' }] })); });
  await B.p.waitForTimeout(7000);
  await A.p.evaluate(() => window.HFHAccount.sync()); await A.p.waitForTimeout(1500);
  ok(await get(A.p, 'hfhtools:teams') === JSON.stringify({ cur: 0, list: [{ name: 'Von B' }] }), 'A: Änderung von B angekommen');
  ok(await A.p.isVisible('#acctToast.on'), 'A: Hinweis "Neue Daten" mit Neu laden');
  await A.p.waitForTimeout(400); await shot(A.p, '4-neue-daten.png');
  // A löscht einen Schlüssel → auf B weg
  await A.p.evaluate(() => localStorage.removeItem('peak.inv')); await A.p.waitForTimeout(6500);
  await B.p.evaluate(() => window.HFHAccount.sync()); await B.p.waitForTimeout(1500);
  ok(await get(B.p, 'peak.inv') === null, 'B: Löschen von A angekommen');

  // Gerät B neu laden: Hülle wartet auf Abgleich, keine Fehler
  await B.p.reload(); await B.p.waitForTimeout(3000);
  ok(await B.p.evaluate(() => !!document.querySelector('main iframe.on')), 'B: nach Neuladen läuft die Seite');

  // Sicherung zurückholen auf B → B-Team zurück
  await B.p.evaluate(() => window.HFHAccount.open()); await B.p.waitForSelector('#acct.on .bk [data-a="restore"]');
  await B.p.click('#acct .bk [data-a="restore"]'); await B.p.click('#acct .bk [data-a="restore2"]'); await B.p.waitForTimeout(2500);
  ok(await get(B.p, 'hfh-cc-sim-v1:teamName') === '"B-Team"', 'B: Sicherung zurückgeholt');
  await shot(B.p, '5-sicherungen.png');

  // Handy-Ansicht
  const M = await device(b, 'M', {}, { width: 390, height: 800 });
  await shot(M.p, '6-handy-leiste.png');
  ok(await M.p.isVisible('#acctBtn'), 'Handy: Konto-Knopf sichtbar');

  // Abmelden und Konto löschen
  await A.p.evaluate(() => window.HFHAccount.open()); await A.p.waitForSelector('#acct.on [data-a="del"]');
  await A.p.click('#acct [data-a="del"]'); await shot(A.p, '7-loeschen.png'); await A.p.click('#acct [data-a="del2"]'); await A.p.waitForTimeout(1000);
  const me = await A.p.evaluate(() => fetch('/api/acct/me').then(r => r.json()));
  ok(me.user === null, 'A: Konto gelöscht, abgemeldet');
  ok(await get(A.p, 'hfh-cc-sim-v1:teamName') === '"A-Team"', 'A: Daten im Browser bleiben nach dem Löschen');
  const meB = await B.p.evaluate(() => fetch('/api/acct/me').then(r => r.json()));
  ok(meB.user === null, 'B: Sitzung nach Löschen ungültig');
  const forged = await B.p.evaluate(() => fetch('/api/acct/sync', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"items":[]}' }).then(r => r.status));
  ok(forged === 401, 'B: Schreiben ohne Login abgelehnt');

  // Teil 2, echte Oberfläche: auf Gerät C in "Meine Karten" 3 Karten anklicken → auf Gerät D nach dem Login dieselben 3
  const many = {}; for (let i = 0; i < 150; i++) many['hfhtest:' + i] = 'x'.repeat(i * 50);
  const C = await device(b, 'C', many); await login(C.p); await C.p.waitForTimeout(1500);
  await C.p.goto(BASE + '/#scan/account'); await C.p.waitForTimeout(4000);
  const fc = C.p.frameLocator('#panel-scan');
  const ids = [];
  for (let i = 0; i < 3; i++) { const el = fc.locator('#accGrid [data-id]').nth(i); ids.push(+(await el.getAttribute('data-id'))); await el.click(); }
  await C.p.waitForTimeout(7000);
  const D = await device(b, 'D', {}); await login(D.p); await D.p.waitForTimeout(2500);
  await D.p.goto(BASE + '/#scan/account'); await D.p.waitForTimeout(4000);
  const fd = D.p.frameLocator('#panel-scan');
  const onIds = await fd.locator('#accGrid [data-id].on').evaluateAll(els => els.map(e => +e.dataset.id));
  ok(JSON.stringify(onIds.sort()) === JSON.stringify(ids.sort()), 'D: Meine Karten von C angekommen ' + JSON.stringify(onIds));
  await shot(D.p, '8-meine-karten-geraet-d.png');
  ok(await D.p.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('hfhtest:')).length) === 150 && await get(D.p, 'hfhtest:149') === 'x'.repeat(7450), 'D: 150 Einträge auf einmal angekommen');
  await D.p.evaluate(() => fetch('/api/acct/delete', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"confirm":"DELETE"}' }));

  for (const [n, d] of [['A', A], ['B', B], ['M', M], ['C', C], ['D', D]]) ok(!d.p.errs.length, n + ': keine JS-Fehler ' + d.p.errs.slice(0, 3).join(' | '));
  await b.close();
  console.log(fails ? `\n${fails} Prüfungen fehlgeschlagen` : '\nAlle Prüfungen bestanden');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
