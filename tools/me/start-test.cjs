#!/usr/bin/env node
/* „In 60 Sekunden zu deinem Team“ (me/start.js, 24.12.2026). node tools/me/start-test.cjs [hub-root]   (braucht playwright)
   Ein Spieler ohne Karten beantwortet drei Fragen. Erst am Ende zählen die Karten als Besitz, dann sucht die Teamsuche von selbst und nennt die nächsten Schritte */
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

  // ---- Die Startseite verspricht das Team in 60 Sekunden, der Knopf führt zu den Fragen
  await p.goto(BASE + '/index.html'); const wiki = await rahmen(/\/wiki\//); await wiki.waitForSelector('.h-btn.main'); ok(/60 Sekunden/.test(await wiki.locator('.h-btn.main').innerText()), 'Startseite: Der Knopf sagt „in 60 Sekunden“, solange keine Karten da sind');
  await p.goto(BASE + '/index.html#start'); await p.reload(); const me = await rahmen(/\/me\//); await me.waitForSelector('[data-start]'); ok(await me.locator('[data-start]').count() === 3 && await me.locator('#finder').count() === 0, '#start öffnet die erste Frage: Club Contest, Peak oder beides');

  // ---- Frage 1 und 2: Spielart, Karten
  await me.click('[data-start="peak"]'); await me.waitForSelector('[data-start-karte]');
  const gruppen = await me.evaluate(() => Object.fromEntries([...document.querySelectorAll('.st-gr')].map(g => [g.dataset.gr, [g.querySelectorAll('[aria-pressed="true"].pk-card').length, g.querySelectorAll('.pk-card').length]])));
  ok(gruppen.SP[0] === 0 && gruppen.SP[1] > 5 && gruppen.SR[0] === gruppen.SR[1] && gruppen.SR[1] > 5, `SR-Karten sind angekreuzt, der Rest nicht (${JSON.stringify(gruppen)})`);
  const zuFrueh = await me.evaluate(() => { const da = HFHSave.erschienen(HFHME, new Date()); return [...document.querySelectorAll('[data-start-karte]')].map(q => +q.dataset.startKarte).filter(id => !da(id)); }); ok(!zuFrueh.length, 'Global: keine Karte, die dort noch nicht erschienen ist' + (zuFrueh.length ? ' ' + zuFrueh : ''));
  const sp = await me.evaluate(() => [...document.querySelectorAll('[data-gr="SP"] [data-start-karte]')].slice(0, 6).map(q => +q.dataset.startKarte)); for (const id of sp) await me.click(`[data-start-karte="${id}"]`);
  await me.click('[data-start-alle="UR"]'); await me.click('[data-start-alle="SSR"]'); ok(await me.locator('[data-gr="UR"] [aria-pressed="true"].pk-card').count() === gruppen.UR[1], '„Habe ich alle“ kreuzt die ganze Gruppe an');
  await me.click(`[data-start-karte="${sp[5]}"]`); await me.click('[data-start-weiter]'); await me.waitForSelector('[data-start-zahl]'); ok(!(await lager('hfh:own')), 'Vor dem Ende zählt nichts als Besitz');
  await me.click('[data-start-zurueck]'); await me.waitForSelector('[data-start-karte]'); const an = await me.evaluate(ids => ids.map(id => document.querySelector(`[data-start-karte="${id}"]`).getAttribute('aria-pressed')), sp); ok(an.join() === 'true,true,true,true,true,false', 'Zurück: Die Auswahl ist noch da');

  // ---- Frage 3, danach sucht die Seite von selbst
  await me.click('[data-start-weiter]'); await me.fill('[data-start-zahl="dia"]', '12000'); await me.evaluate(() => { HFHMeFinder.probe = { matches: 320 }; }); await me.click('[data-start-fertig]');
  await me.waitForSelector('.finder [data-fstop]', { timeout: 20000 }); const own = await lager('hfh:own'), prefs = await lager('hfhme:prefs');
  ok(sp.slice(0, 5).every(id => own.chars.includes(id)) && !own.chars.includes(sp[5]) && own.chars.length === 5 + gruppen.UR[1] + gruppen.SSR[1] + gruppen.SR[1] && !!(await lager('hfh:own:push')), `Karten stehen in „Meine Karten“ (${own.chars.length}) und gehen an den CC-Simulator`);
  ok(prefs.dia === 12000 && !prefs.start && prefs.modus === 'peak', 'Diamanten sind eingetragen, der Zwischenstand ist weg'); ok(await me.evaluate(() => { const h = [...document.querySelectorAll('#pg-for-you h2')].map(q => q.textContent); return h.findIndex(t => /Peak/.test(t)) < h.findIndex(t => /Club/.test(t)); }), 'Peak gewählt: Peak steht oben');
  await me.waitForSelector('.finder [data-fcc]', { timeout: 150000 }); const erg = (await lager('hfhme:finder')).gl, x = Object.values(erg)[0].x, plan = await me.locator('.fplan li').count();
  ok(plan === 3 && await me.locator(`.fplan [data-go="#pot/perfect/${x.m}"]`).count() === 1 && await me.locator('.fplan [data-go="#me/save"]').count() === 1, 'Unter dem Team stehen drei Schritte: aufstellen, Hauptangreifer ausbauen, sparen');
  ok(await me.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Handy: nichts ragt über den Rand');
  await me.click('[data-modus="cc"]'); ok(await me.evaluate(() => /Club/.test(document.querySelector('#pg-for-you h2').textContent)), 'Umschalten: Club Contest steht oben');

  // ---- Beim nächsten Mal ohne Fragen
  await p.goto(BASE + '/index.html#me/for-you'); await p.reload(); const me2 = await rahmen(/\/me\//); await me2.waitForSelector('.finder [data-fcc]'); ok(await me2.locator('[data-start]').count() === 0, 'Beim nächsten Besuch steht das Team gleich da');
  await p.goto(BASE + '/index.html'); await p.reload(); const w2 = await rahmen(/\/wiki\//); await w2.waitForSelector('.h-btn.main'); ok(/bestes Team/.test(await w2.locator('.h-btn.main').innerText()), 'Startseite: Mit Karten heißt der Knopf wieder „Mein bestes Team finden“');
  ok(!fehler.length, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.slice(0, 3).join(' | ') : ''));
  await b.close(); srv.close(); console.log(bad ? `\n${bad} Fehler` : '\nAlles gut'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('FEHLER', e); process.exit(1); });
