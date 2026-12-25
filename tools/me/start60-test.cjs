#!/usr/bin/env node
/* „In 60 Sekunden zu deinem Team“ (me/start.js, 25.12.2026). node tools/me/start60-test.cjs [hub-root]   (braucht playwright)
   Ein Spieler ohne Karten beantwortet zwei Fragen. Erst am Ende zählen die Karten als Besitz, dann sucht die Teamsuche von selbst */
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t); };
let pw; try { pw = require('playwright'); } catch (e) { console.log('übersprungen (playwright fehlt)'); process.exit(0); }
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };

(async () => {
  const srv = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); s.end(fs.readFileSync(f)); });
  await new Promise(d => srv.listen(0, '127.0.0.1', d)); const BASE = `http://127.0.0.1:${srv.address().port}`, b = await pw.chromium.launch(), fehler = [];
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'de-DE', serviceWorkers: 'block' }); await c.route(u => u.hostname !== '127.0.0.1' && /^https?:/.test(u.protocol), r => r.abort());
  await c.addInitScript(() => { localStorage.setItem('hfh:lang', 'de'); });
  const p = await c.newPage(); p.on('pageerror', e => fehler.push(e.message));
  const rahmen = async re => { for (let i = 0; i < 400; i++) { const f = p.frames().find(f => re.test(f.url())); if (f) return f; await p.waitForTimeout(50); } throw new Error('kein Rahmen ' + re); };
  const lager = k => p.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), k);

  // ---- Frage 1: Der große Knopf der Startseite und #first-team führen hierher
  await p.goto(BASE + '/index.html#first-team'); const me = await rahmen(/\/me\//); await me.waitForSelector('[data-start]'); ok(await me.locator('[data-start]').count() === 3 && await me.locator('#finder').count() === 0, '#first-team öffnet die erste Frage: Club Contest, Peak oder beides');
  await me.click('[data-start="beide"]'); await me.waitForSelector('[data-start-karte]');

  // ---- Frage 2: Karten
  const gruppen = await me.evaluate(() => Object.fromEntries([...document.querySelectorAll('.st-gr')].map(g => [g.dataset.gr, [g.querySelectorAll('[aria-pressed="true"].pk-card').length, g.querySelectorAll('.pk-card').length]])));
  ok(gruppen.SP[0] === 0 && gruppen.SP[1] > 5 && gruppen.SR[0] === gruppen.SR[1] && gruppen.SR[1] > 5, `SR-Karten sind angekreuzt, der Rest nicht (${JSON.stringify(gruppen)})`);
  const zuFrueh = await me.evaluate(() => { const alle = [...document.querySelectorAll('[data-start-karte]')].map(q => +q.dataset.startKarte), da = HFHSave.zaehlt(HFHME, 'gl', new Set(alle)); return alle.filter(id => !da.has(id)); }); ok(!zuFrueh.length, 'Global: keine Karte, die dort noch nicht erschienen ist' + (zuFrueh.length ? ' ' + zuFrueh : ''));
  const sp = await me.evaluate(() => [...document.querySelectorAll('[data-gr="SP"] [data-start-karte]')].slice(0, 6).map(q => +q.dataset.startKarte)); for (const id of sp) await me.click(`[data-start-karte="${id}"]`);
  await me.click('[data-start-alle="UR"]'); await me.click('[data-start-alle="SSR"]'); ok(await me.locator('[data-gr="UR"] [aria-pressed="true"].pk-card').count() === gruppen.UR[1], '„Habe ich alle“ kreuzt die ganze Gruppe an');
  await me.click(`[data-start-karte="${sp[5]}"]`); ok(!(await lager('hfh:own')), 'Vor dem Ende zählt nichts als Besitz');
  await me.click('[data-start-zurueck]'); await me.click('[data-start="cc"]'); await p.reload(); const me1 = await rahmen(/\/me\//); await me1.waitForSelector('[data-start-karte]');
  const an = await me1.evaluate(ids => ids.map(id => document.querySelector(`[data-start-karte="${id}"]`).getAttribute('aria-pressed')), sp); ok(an.join() === 'true,true,true,true,true,false', 'Zurück und neu laden: Die Auswahl ist noch da');
  ok(await me1.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector('[data-start-fertig]').getBoundingClientRect().bottom <= innerHeight + 1), 'Handy: nichts ragt über den Rand, der Knopf steht immer im Bild');

  // ---- Fertig: Die Seite sucht von selbst
  await me1.evaluate(() => { HFHMeFinder.probe = { matches: 320 }; }); await me1.click('[data-start-fertig]');
  await me1.waitForSelector('#finder [data-fstop]', { timeout: 20000 }); const own = await lager('hfh:own'), prefs = await lager('hfhme:prefs');
  ok(sp.slice(0, 5).every(id => own.chars.includes(id)) && !own.chars.includes(sp[5]) && own.chars.length === 5 + gruppen.UR[1] + gruppen.SSR[1] + gruppen.SR[1] && !!(await lager('hfh:own:push')), `Karten stehen in „Meine Karten“ (${own.chars.length}) und gehen an den CC-Simulator`);
  ok(!prefs.start && prefs.modus === 'cc', 'der Zwischenstand ist weg'); await me1.waitForSelector('#finder [data-fcc]', { timeout: 150000 }); ok(await me1.locator('.ffeld .fz').count() === 6, 'das Team steht da');
  const erste = () => me1.evaluate(() => document.querySelector('#pg-for-you h2').textContent); const h1 = await erste(); await me1.click('[data-modus="peak"]'); const h2 = await erste(); ok(/Club/.test(h1) && /Peak/.test(h2) && await me1.locator('#finder [data-fcc]').count() === 1, `Umschalten: erst „${h1}“, dann „${h2}“`);

  // ---- Beim nächsten Mal ohne Fragen
  await p.reload(); const me2 = await rahmen(/\/me\//); await me2.waitForSelector('#finder [data-fcc]'); ok(await me2.locator('[data-start]').count() === 0 && /Peak/.test(await me2.evaluate(() => document.querySelector('#pg-for-you h2').textContent)), 'Beim nächsten Besuch steht das Team gleich da, in der gewählten Reihenfolge');

  // ---- Im CC-Simulator öffnen und zurück: Der Simulator legt dabei „Mein Account“ an, das Ergebnis bleibt gültig
  await me2.click('#finder [data-fcc]'); const cc = await rahmen(/\/cc\//); await cc.waitForFunction(() => { try { return Object.keys(JSON.parse(localStorage.getItem('hfh-cc-sim-v1:profiles')).mine.roster).length > 20; } catch (e) { return false; } }, null, { timeout: 60000 });
  await p.goto(BASE + '/index.html#me/for-you'); await p.reload(); const me4 = await rahmen(/\/me\//); await me4.waitForSelector('#finder [data-fcc]'); ok(!/haben sich seitdem geändert/.test(await me4.locator('#finder').innerText()), 'Nach dem Besuch im CC-Simulator gilt das Ergebnis weiter');

  // ---- Mitten in den Fragen zu „Meine Karten“: Im Hintergrund wird nicht gesucht, und die angetippten Karten bleiben
  const leer = () => p.evaluate(() => { for (const k of ['hfh:own', 'hfh:own:push', 'hfhme:prefs', 'hfhme:finder', 'hfh-cc-sim-v1:profiles']) localStorage.removeItem(k); });
  await leer(); await p.reload(); const me5 = await rahmen(/\/me\//); await me5.click('.st [data-reg="jp"]'); await me5.click('[data-start="cc"]'); await me5.waitForSelector('[data-start-karte]'); const nurJp = await me5.evaluate(() => { const alle = [...document.querySelectorAll('[data-gr="SP"] [data-start-karte]')].map(q => +q.dataset.startKarte), da = HFHSave.zaehlt(HFHME, 'gl', new Set(alle)); return alle.find(id => !da.has(id)); });
  await me5.click(`[data-start-karte="${nurJp}"]`); await me5.click(`[data-start-karte="${sp[0]}"]`); await me5.click('[data-start-zurueck]'); await me5.click('.st [data-reg="gl"]'); await me5.click('[data-start="cc"]'); await me5.waitForSelector('[data-start-karte]');
  const zahl = await me5.evaluate(() => [document.querySelector('.st-fuss .small').textContent, document.querySelectorAll('[aria-pressed="true"].pk-card').length]); ok(parseInt(zahl[0], 10) === zahl[1], `Von Japan auf Global: Es zählt nur, was zu sehen ist (${zahl})`);
  await me5.evaluate(() => { HFHMeFinder.probe = { matches: 320 }; }); await me5.click('.st-schnell [data-go="#scan/account"]'); const scan = await rahmen(/\/scan\//); await p.waitForTimeout(600); await scan.evaluate(id => { localStorage.setItem('hfh:own', JSON.stringify({ v: 1, t: Date.now(), chars: [id, 999999] })); }, sp[1]); await p.waitForTimeout(900);
  const still = await me5.evaluate(() => document.querySelectorAll('#finder').length); await p.evaluate(() => { location.hash = '#me/for-you'; }); await me5.waitForSelector('#finder [data-fcc]', { timeout: 60000 }); const beide = await lager('hfh:own');
  ok(still === 0 && beide.chars.includes(sp[0]) && beide.chars.includes(sp[1]) && !beide.chars.includes(nurJp) && beide.chars.includes(999999) && beide.chars.length === 3, 'Karten aus dem Scan und die angetippten stehen beide da, keine nur vorgeschlagenen, gesucht wird erst beim Zurückkommen ' + JSON.stringify([still, beide.chars]));

  // ---- Der Browser speichert nichts: Das steht da, und die Auswahl bleibt
  await leer(); await p.reload(); const me6 = await rahmen(/\/me\//); await me6.click('[data-start="cc"]'); await me6.waitForSelector('[data-start-karte]'); await me6.evaluate(() => { Storage.prototype.setItem = () => { throw new Error('voll'); }; }); await me6.click(`[data-start-karte="${sp[0]}"]`); await me6.click('[data-start-fertig]');
  ok(/speichert gerade nichts/.test(await me6.locator('#toast').innerText()) && await me6.locator(`[data-start-karte="${sp[0]}"][aria-pressed="true"]`).count() === 1, 'Speicher voll: Die Seite sagt es, die Auswahl bleibt stehen');

  // ---- Nur Peak: Das Angriffsteam wird gesucht, Club Contest nicht ungefragt
  const peakStart = async modus => { await leer(); await p.reload(); const f = await rahmen(/\/me\//); await f.click(`[data-start="${modus}"]`); await f.waitForSelector('[data-start-karte]'); await f.click('[data-start-alle="UR"]'); await f.click('[data-start-alle="SSR"]');
    await f.evaluate(() => { HFHMeFinder.probe = { matches: 320 }; HFHMePeakFinder.probe = { matches: 320 }; }); await f.click('[data-start-fertig]'); return f; };
  const me3 = await peakStart('peak'); await me3.waitForSelector('#finderPeak [data-fstop]'); ok(/Peak/.test(await me3.evaluate(() => document.querySelector('#pg-for-you h2').textContent)) && await me3.locator('#finder [data-fstop]').count() === 0, 'Peak gewählt: Peak steht oben, gesucht wird das Angriffsteam und nichts für Club Contest');
  await me3.waitForSelector('#finderPeak [data-fcc]', { timeout: 150000 }); ok(await me3.locator('#finder [data-fcc]').count() === 0 && await me3.locator('#finderPeak .ffeld .fz').count() === 6, 'das Angriffsteam steht da');

  // ---- Beides: erst Club Contest, dann Peak. Wer die erste Suche abbricht, bekommt auch die zweite nicht ungefragt
  const me7 = await peakStart('beide'); await me7.waitForSelector('#finder [data-fstop]'); const wartet = await me7.locator('#finderPeak [data-fstop]').count(); await me7.waitForSelector('#finder [data-fcc]', { timeout: 150000 }); await me7.waitForSelector('#finderPeak [data-fcc]', { timeout: 150000 }); ok(wartet === 0, 'Beides gewählt: erst das Team für Club Contest, danach das für Peak');
  const me8 = await peakStart('beide'); await me8.waitForSelector('#finder [data-fstop="2"]'); await me8.click('#finder [data-fstop="2"]'); await p.waitForTimeout(800); ok(await me8.locator('[data-fstop]').count() === 0, 'Abgebrochen heißt abgebrochen: Es startet keine zweite Suche');
  ok(!fehler.length, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.slice(0, 3).join(' | ') : ''));
  await b.close(); srv.close(); console.log(bad ? `\n${bad} Fehler` : '\nAlles gut'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('FEHLER', e); process.exit(1); });
