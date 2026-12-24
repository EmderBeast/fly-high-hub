#!/usr/bin/env node
/* Diamanten-Rechner, Pull-Planer und Charakter-Planer im Browser (23.12.2026). node tools/dia/seite-test.cjs   (braucht playwright, rund 15 s)
   Geprüft wird auf Deutsch und Englisch, am PC und am Handy: keine Fehler in der Konsole, nichts breiter als der Bildschirm, alte gespeicherte Stände
   werden übernommen (Kopien werden zu Zügen, Character Event 775 wird 125, eigene Zeilen und geänderte Beträge bleiben), die Zahlen auf der Seite
   sind die des Rechenkerns (wiki/lib/diacore.js), Memory-Banner zählen mit, Auswahl-Banner und Charaktere lassen sich per Bild wählen. */
'use strict';
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), TY = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
let bad = 0; const ok = (c, t, x) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t + (c || x === undefined ? '' : '  ' + JSON.stringify(x))); };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TY[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
const NOW = Date.parse('2026-12-23T12:00:00Z');
const row = (name, amount, freq, o) => Object.assign({ name, amount, freq, day: 1, date: '2026-12-02', on: true }, o);
const OLD = { 'hfh-pullplan-v1': { want: { '8027-5503': '2', 'est-5305': '200' }, tix: 20, pity: 30, tixU: 3, pityU: 0, vc: 4 },
  'hfh-tools-diamanten-v1': { cur: 25000, startDate: '2026-12-23', todayDone: true, mode: 'goal', goal: 30000, pull: '', target: '2027-01-20', cp: { id: 5503, goal: 'p90', tix: 0, date: '' },
    sources: [row('Daily Mission', 60, 'daily'), row('Character Event', 775, 'biweekly', { ev: 'sp' }), row('Specialty Trial', 400, 'weekly'), row('Eigene Zeile', 30, 'daily')] } };
// zwei Memory-Banner als Muster, im Format von wiki/lib/membanner.js
const MEM = fs.readdirSync(path.join(ROOT, 'wiki/img/mem')).filter(f => /^\d+\.webp$/.test(f)).map(f => +f.slice(0, -5)).slice(-4);
const MEMB = { made: '2026-12-23', gl: [{ id: 1, s: '2026-12-23T06:00', e: '2027-01-06T05:59', m: [MEM[0]], c: [5206] }, { id: 2, s: '2026-12-23T06:00', e: '2027-01-20T05:59', m: MEM.slice(1), c: [], sel: 1 }], of: {} };
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const BASE = `http://127.0.0.1:${srv.address().port}`, b = await chromium.launch({ args: ['--lang=en-US'] }); // Datumsfelder: Monat, Tag, Jahr
  const view = async (p, v) => { await p.click(`#diaNav [data-view=${v}]`); await p.waitForTimeout(150); };
  const open = async (lang, phone, store, v = 'pull') => { const errs = [], c = await b.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 800 }, isMobile: phone, hasTouch: phone, locale: lang, timezoneId: 'Europe/Berlin' }), p = await c.newPage();
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/Failed to load resource|ERR_|frame-ancestors/.test(m.text())) errs.push(m.text()); });
    p.setDefaultTimeout(8000); await p.clock.setFixedTime(NOW);
    await p.addInitScript(({ lang, store, MEMB }) => { try { localStorage.setItem('hfh-tools-diamanten-v1-tut', '1'); const l = lang.slice(0, 2); localStorage.setItem('hfh:lang', l === 'de' ? 'de' : 'en'); localStorage.setItem('hfhtools:lang', l); for (const k in store) if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify(store[k])); } catch (e) {} let v = MEMB; Object.defineProperty(window, 'HFH_MEMB', { get: () => v, set: () => {}, configurable: true }); }, { lang, store, MEMB });
    await p.goto(`${BASE}/wiki/?lang=${lang.slice(0, 2)}#diamanten`, { waitUntil: 'load' }); await p.waitForSelector('#ppPanel .pp-card', { state: 'attached' }); if (v) await view(p, v); await p.waitForTimeout(400); return { p, c, errs }; };
  // ---------------------------------------------------------------- 1. Alte Stände, Deutsch, PC
  { const { p, c, errs } = await open('de-DE', false, OLD), S = await p.evaluate(() => ({ P: JSON.parse(localStorage['hfh-pullplan-v1']), D: JSON.parse(localStorage['hfh-tools-diamanten-v1']) })), src = n => S.D.sources.find(s => s.name === n);
    const need2 = await p.evaluate(() => HFHDiaCore.need('sp', HFHDiaCore.pityDist('sp', 30), 2).p90);
    ok(S.P.want['2026-12-30-5503'] === need2 && S.P.want['est-5305'] === 200, 'alter Plan: 2 Kopien werden zu den Zügen für 9 von 10 Fällen, "bis Zug 200" bleibt 200', S.P.want);
    ok(S.P.old && S.P.old['8027-5503'] === '2', 'alter Plan bleibt zusätzlich gespeichert'); ok(String([S.D.tix.sp, S.D.tix.ur, S.D.tix.mem, S.P.pity, S.P.vc]) === '20,3,0,30,4', 'Tickets, Pity und Gutscheine bleiben', [S.D.tix, S.P]);
    ok(src('Character Event').amount === 125, 'Character Event 775 wird 125'); ok(src('Specialty Trial').amount === 400 && src('Eigene Zeile').amount === 30, 'geänderte Beträge und eigene Zeilen bleiben'); ok(S.D.sources.length === 4, 'eine eigene, kurze Liste bekommt keine Zeilen dazu', S.D.sources.length);
    const v = await p.evaluate(() => { const c = HFHPullSim.compute(), r = c.R.byKey['2026-12-30-5503'], el = document.querySelector('.pp-card[data-k="2026-12-30-5503"]'); return { made: r.made, any: r.any, left: r.left, txt: el.innerText, all: document.getElementById('ppPanel').innerText }; });
    ok(v.made === need2 && v.txt.includes(new Intl.NumberFormat('de').format(v.left)), 'Karte zeigt den Stand aus dem Rechenkern', v); ok(!/undefined|NaN|\[object/.test(v.all), 'keine kaputten Werte im Pull-Planer');
    // Tippen: Feld behält den Fokus, Zahlen ziehen nach
    const f = p.locator('.pp-card[data-k="2026-12-23-m' + MEM[0] + '"] [data-ppn]'); await f.click(); await p.keyboard.type('100'); await p.waitForTimeout(500);
    ok(await p.evaluate(k => document.activeElement.closest('[data-k]') && document.activeElement.closest('[data-k]').dataset.k === k && document.activeElement.value === '100', '2026-12-23-m' + MEM[0]), 'beim Tippen bleibt das Feld ausgewählt');
    ok(await p.evaluate(k => { const r = HFHPullSim.compute().R.byKey[k]; return r.made === 100 && r.sure === 1 && r.fromTix * 100 + r.dia === 10000; }, '2026-12-23-m' + MEM[0]), 'Memory: 100 Züge sind sicher, 1 Zug = 1 Memory-Ticket oder 100 Diamanten');
    ok(!errs.length, 'Deutsch, PC, alter Stand: keine Fehler in der Konsole', errs); await c.close(); }
  // ---------------------------------------------------------------- 2. Leerer Stand, Englisch, Handy
  { const { p, c, errs } = await open('en-US', true, {});
    ok(await p.evaluate(() => JSON.parse(localStorage['hfh-tools-diamanten-v1']).sources.length === HFHDiaCore.SOURCES.length), 'neuer Stand: alle Quellen aus dem Rechenkern');
    const order = await p.evaluate(() => HFHPull.banners().map(x => x.s)); ok(order.length > 8 && order.every((x, i) => !i || order[i - 1] <= x), 'Banner nach Termin geordnet');
    await p.click('.pp-card[data-k*="-sel"] [data-ppsel]'); const sel = await p.evaluate(() => { const c = document.querySelector('.pp-card[data-k*="-sel"]'); return [!!c.querySelector('.pp-pic img'), c.querySelectorAll('[data-ppsel][aria-pressed=true]').length]; }); ok(sel[0] && sel[1] === 1, 'Auswahl-Banner: Karte per Bild gewählt', sel);
    const n0 = await p.evaluate(() => HFHPull.banners().filter(x => x.est).length); await p.click('[data-pppred]'); await p.waitForTimeout(300); const n1 = await p.evaluate(() => [HFHPull.banners().filter(x => x.est).length, HFHDia.state().ev.pred]); ok(n0 > 0 && n1[0] === 0 && n1[1] === false, 'Schalter Prognosen blendet geschätzte Banner aus und lässt vorhergesagte Events weg', [n0, n1]);
    await p.click('[data-pppred]'); await p.waitForTimeout(300);
    await view(p, 'char'); await p.fill('#cpFind', 'kuroo flag'); const hit = await p.evaluate(() => [...document.querySelectorAll('[data-cpid]')].filter(x => !x.hidden).map(x => x.dataset.cpid)); ok(hit.length === 1 && hit[0] === '6001', 'Suche im Charakter-Planer findet Kuroo (School Flag)', hit);
    await p.click('[data-cpid="6001"]'); await p.waitForTimeout(300); const t = await p.evaluate(() => document.getElementById('cpRes').innerText); ok(/forecast/.test(t) && !/undefined|NaN/.test(t), 'Charakter ohne festen Termin zeigt eine Prognose', t.slice(0, 200));
    await p.click('[data-cpc="1|cap"]'); await p.click('[data-cpadd]'); await p.waitForTimeout(200); ok(await p.evaluate(() => HFHPull.state().want['est-6001'] > 0), 'Übernahme in den Pull-Planer');
    ok(await p.evaluate(() => !!document.querySelector('[data-cpgo]')), 'danach führt ein Knopf zum Pull-Planer'); await p.click('[data-cpgo]'); await p.waitForTimeout(500);
    ok(await p.evaluate(() => { const f = document.activeElement; return document.getElementById('diaGrid').dataset.view === 'pull' && f.hasAttribute('data-ppn') && f.closest('[data-k]').dataset.k === 'est-6001' && f.offsetParent !== null; }), 'er öffnet dort genau dieses Banner, das Feld ist ausgewählt');
    for (const v of ['dia', 'pull', 'char']) { await view(p, v);
      ok(await p.evaluate(() => { document.querySelectorAll('#tab-diamanten details').forEach(d => (d.open = true)); return document.documentElement.scrollWidth <= innerWidth; }), `Handy, ${v}: nichts breiter als der Bildschirm, auch alles aufgeklappt`);
      const small = await p.evaluate(() => [...document.querySelectorAll('#diaNav button, #ppPanel button, #charPanel button, #incPanel button, #incPanel label')].filter(x => x.offsetParent && x.getBoundingClientRect().height < 43.5).map(x => x.className + ' ' + Math.round(x.getBoundingClientRect().height)).slice(0, 5)); ok(!small.length, `Handy, ${v}: Knöpfe mindestens 44 px hoch`, small); }
    const noName = await p.evaluate(() => [...document.querySelectorAll('#standPanel input, #incPanel input, #goalPanel input, #ppPanel input, #charPanel input, #ppPanel button, #charPanel button')].filter(x => !(x.getAttribute('aria-label') || x.closest('label') || x.textContent.trim())).length); ok(!noName, 'alle Felder und Knöpfe haben einen Namen', noName);
    ok(!errs.length, 'Englisch, Handy, leer: keine Fehler in der Konsole', errs); await c.close(); }
  // ---------------------------------------------------------------- 3. Drei Ansichten und „Woher deine Diamanten kommen“ (wie im Client)
  { const { p, c, errs } = await open('de-DE', false, {}, ''), seen = () => p.evaluate(() => [...document.querySelectorAll('#diaGrid > *')].filter(x => x.offsetParent).map(x => x.id || (x.querySelector('[data-fold]') || { dataset: {} }).dataset.fold || 'fold'));
    let v = await seen(); ok(v.includes('standPanel') && v.includes('goalPanel') && v.includes('incPanel') && !v.includes('ppPanel') && !v.includes('charPanel'), 'zuerst die Ansicht Diamanten', v);
    const sum = () => p.evaluate(() => document.querySelector('#incPanel .ds-sum').innerText.replace(/\D+/g, ' ').trim().split(' ').map(Number)[0]), core = o => p.evaluate(o => Math.round(HFHDiaCore.perDay(HFHDiaCore.sources(o), 'dia')), o);
    ok(await sum() === await core({}), 'Summe am Tag wie im Rechenkern');
    await p.click('[data-dsg=ranks]'); await p.waitForTimeout(200); ok(await sum() === await core({ ranks: false }) && await p.evaluate(() => HFHDia.state().sources.filter(s => HFHDiaStand.groupOf(s) === 'ranks').every(s => !s.on)), 'Rang-Belohnungen aus: alle Zeilen der Gruppe zählen nicht mehr');
    ok(await p.evaluate(() => document.activeElement.dataset.dsg === 'ranks'), 'der Haken bleibt ausgewählt'); await p.click('[data-dsg=ranks]'); await p.waitForTimeout(200);
    const all = await sum(); await p.click('[data-dsp="Monthly Pass"]'); await p.waitForTimeout(200); ok(await sum() === all + 90 && await p.evaluate(() => HFHDia.state().sources.some(s => s.name === 'Monthly Pass' && s.on && s.amount === 90)), 'Monatspass zählt 90 am Tag', [await sum(), all]);
    await p.click('[data-dsp="Monthly Pass"]'); await p.waitForTimeout(200); ok(await sum() === all, 'und zählt ohne Haken nicht');
    await p.evaluate(() => { const s = HFHDia.state(); s.sources = s.sources.filter(x => HFHDiaStand.groupOf(x) !== 'shops'); HFHDia.update(); }); await p.click('[data-dsg=shops]'); await p.waitForTimeout(200); ok(await p.evaluate(() => HFHDia.state().sources.filter(s => HFHDiaStand.groupOf(s) === 'shops').length === 3), 'eine gelöschte Gruppe kommt mit einem Haken zurück');
    await p.click('[data-dsedit]'); ok(await p.evaluate(() => document.getElementById('incFold').open), '„Einzelne Beträge ändern“ öffnet die Tabelle');
    await view(p, 'pull'); v = await seen(); ok(v.includes('standPanel') && v.includes('ppPanel') && !v.includes('incPanel') && !v.includes('charPanel'), 'Ansicht Pull-Planer mit denselben Kacheln oben', v);
    const k = '2026-12-16-5502'; await p.click(`.pp-card[data-k="${k}"] [data-ppq]`); await p.waitForTimeout(200); const w0 = await p.evaluate(() => JSON.stringify(HFHPull.state().want)); await p.click('[data-ppclear]'); await p.waitForTimeout(200);
    ok(await p.evaluate(() => !Object.keys(HFHPull.state().want).length && document.activeElement.hasAttribute('data-ppundo')), 'Plan leeren, danach steht „Rückgängig“ bereit'); await p.click('[data-ppundo]'); await p.waitForTimeout(200); ok(await p.evaluate(() => JSON.stringify(HFHPull.state().want)) === w0 && w0 !== '{}', '„Rückgängig“ holt den Plan zurück', w0);
    ok(await p.evaluate(k => document.querySelector(`.pp-card[data-k="${k}"] .pp-when`).innerText, k) === 'läuft bis 30.12., 06:59', 'Ende des Banners in der Zeit des Spielers', await p.evaluate(k => document.querySelector(`.pp-card[data-k="${k}"] .pp-when`).innerText, k));
    await p.fill('[data-pp=tix]', '40'); await p.waitForTimeout(400); ok(await p.evaluate(() => HFHDia.state().tix.sp === 40 && HFHPullSim.compute().i.have.sp === 40), 'Tickets in den Kacheln oben zählen im Plan');
    await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(500); ok((await seen()).includes('ppPanel'), 'die letzte Ansicht bleibt nach dem Neuladen');
    // Bis 23.12.2026 stand der Banner-Plan still (eigene Liste bis 11.11.): jedes laufende Banner aus dem Release-Plan muss drinstehen
    const lauf = await p.evaluate((n) => { const t = new Date(n).toISOString().slice(0, 16), soll = HFH_REL.gl.filter((b) => b.s <= t && (!b.e || b.e > t)).map((b) => b.id).sort(), ist = [...document.querySelectorAll('#bannerPanel tr.run')].map((r) => +r.dataset.bid).sort(); return [soll, ist]; }, NOW);
    ok(lauf[0].length > 2 && JSON.stringify(lauf[0]) === JSON.stringify(lauf[1]), 'Banner-Plan: alle Banner, die gerade laufen, stehen da', lauf);
    await p.evaluate(() => document.querySelector('[data-fold=bannerPanel]').closest('details').open = true); await p.click('#bannerPanel [data-bpd]'); await p.waitForTimeout(300); ok(await p.evaluate(() => document.getElementById('diaGrid').dataset.view === 'dia' && document.getElementById('out').offsetParent !== null && !document.getElementById('dateBox').hidden), '„Bis dahin sparen“ im Banner-Plan zeigt das Ergebnis');
    ok(!errs.length, 'Ansichten: keine Fehler in der Konsole', errs); await c.close(); }
  // ---------------------------------------------------------------- 3b. Funde aus der Prüfung vom 24.12.2026: Datum, Tickets über Nacht, abgewählte Prognosen
  { const sources = require(path.join(ROOT, 'wiki/lib/diacore.js')).SOURCES.map(k => row(k.n, k.dia || 0, k.f, { day: k.day || 1, date: k.a || '2026-12-23', ev: k.ev }));
    const tag = (startDate, todayDone, ev) => ({ 'hfh-pullplan-v1': { v: 2, want: {}, sel: {}, tix: 20, tixU: 3, tixM: 10, pred: 2 }, 'hfh-tools-diamanten-v1': { v: 2, cur: 25000, startDate, todayDone, mode: 'date', goal: 5000, pull: '', target: '2027-01-20', sources, ev } });
    const tix = p => p.evaluate(() => { const s = HFHDia.state().tix; return [s.sp, s.ur, s.mem]; }), SP = '#startDate';
    // „Stand vom“ von Hand ändern ist eine Korrektur, es vergeht keine Zeit: die Tickets bleiben stehen
    { const { p, c, errs } = await open('de-DE', false, tag('2026-12-23', true), 'dia'); await p.fill(SP, '2026-12-31'); await p.waitForTimeout(300); const a = await tix(p); await p.fill(SP, '2026-12-23'); await p.waitForTimeout(300); const b2 = await tix(p);
      ok(String(a) === '20,3,10' && String(b2) === '20,3,10', '„Stand vom“ vor und zurück: die Tickets bleiben', [a, b2]);
      const t0 = Date.now(); await p.focus(SP); await p.keyboard.type('12312026'); await p.waitForTimeout(200); const ms = Date.now() - t0; ok(String(await tix(p)) === '20,3,10' && await p.evaluate(() => HFHDia.state().startDate) === '2026-12-31', '„Stand vom“ mit der Tastatur: Jahre wie 0002 beim Tippen zählen nicht', [await tix(p), await p.evaluate(() => HFHDia.state().startDate)]);
      ok(ms < 2500, 'dabei rechnet nichts sekundenlang', ms);
      await view(p, 'char'); await p.focus('#cpDate'); await p.keyboard.type('02152027'); await p.waitForTimeout(300); const d = await p.evaluate(() => [document.getElementById('cpDate').value, HFHDia.state().cp.date, document.querySelector('#cpRes .cp-res').innerText]);
      ok(d[0] === '2027-02-15' && d[1] === '2027-02-15' && d[2].includes('15.02.2027'), 'Charakter-Planer: „Bis wann“ lässt sich tippen', d);
      ok(!errs.length, 'Datum tippen: keine Fehler in der Konsole', errs); await c.close(); }
    // Über Nacht rücken Diamanten und Tickets zusammen vor, genau einmal und mit demselben Haken „heute schon abgeholt“
    for (const done of [true, false]) { const { p, c } = await open('de-DE', false, tag('2026-12-20', done), 'dia');
      const soll = await p.evaluate(done => { const C = HFHDiaCore, S = HFHDia.state(), was = S.startDate; S.startDate = '2026-12-20'; const i = HFHDiaEv.inp(); S.startDate = was; const r = C.stock(Object.assign(i, { start: C.dn('2026-12-20'), done, have: { dia: 25000, sp: 20, ur: 3, mem: 10 } }), C.dn('2026-12-22')); return [r.sp, r.ur, r.mem, r.dia]; }, done);
      const ist = async () => (await tix(p)).concat(await p.evaluate(() => HFHDia.state().cur)); const a = await ist(); await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(500); const b2 = await ist();
      ok(soll[2] > 10 && String(a) === String(soll) && String(b2) === String(soll), `drei Tage später${done ? ', erster Tag schon abgeholt' : ''}: Diamanten und Tickets einmal hochgerechnet`, [soll, a, b2]); await c.close(); }
    { const { p, c } = await open('de-DE', false, tag('2026-12-28', false), 'dia'); await p.clock.setFixedTime(NOW + 5 * 864e5); await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(500); // Montag, 28.12.
      const a = await tix(p); await p.check('#todayDone'); await p.waitForTimeout(200); await p.clock.setFixedTime(NOW + 6 * 864e5); await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(500); const b2 = await tix(p);
      ok(String(a) === '20,3,10' && String(b2) === '20,3,10', 'heute schon abgeholt angehakt: am nächsten Tag zählen dieselben Tickets nicht noch einmal', [a, b2]); await c.close(); }
    const all = async p => (await tix(p)).concat(await p.evaluate(() => [HFHDia.state().cur, HFHDia.state().startDate])), later = async (p, n) => { await p.clock.setFixedTime(NOW + n * 864e5); await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(500); };
    // Zwei Tabs: Der eine ist seit einer Woche offen und speichert seinen alten Stand. Diamanten und Tickets müssen vom selben Tag sein
    { const { p, c } = await open('de-DE', false, tag('2026-12-23', false), 'dia'), q = await c.newPage(); await q.clock.setFixedTime(NOW + 7 * 864e5); await q.goto(p.url(), { waitUntil: 'load' }); await q.waitForTimeout(500); const a = await all(q);
      await p.fill('#target', '2027-01-25'); await p.waitForTimeout(300); await later(q, 7); const b2 = await all(q); ok(a[0] > 20 && a[4] === '2026-12-30' && String(a) === String(b2), 'ein Tab von letzter Woche speichert: Tickets zählen trotzdem einmal', [a, b2]); await c.close(); }
    // Ganz alter Stand: Tickets standen im Charakter-Planer
    { const st = tag('2026-12-13', false), P = st['hfh-pullplan-v1'], D = st['hfh-tools-diamanten-v1'], { p: p1, c: c1 } = await open('de-DE', false, st, 'dia'), a = await all(p1); await c1.close();
      delete P.tix; D.cp = { id: 5503, goal: 'p90', tix: 20, date: '' }; const { p, c } = await open('de-DE', false, st, 'dia'), b2 = await all(p); ok(a[0] > 20 && String(a) === String(b2), 'Tickets aus dem alten Charakter-Planer bleiben', [a, b2]); await c.close(); }
    // Login aus dem Spiel: ganz, und ohne die Diamanten (Paket nicht mitgeschnitten). Was der Login kennt, gilt ab dem Login-Tag, der Rest läuft weiter
    { const soll = (from, to, have) => ({ from, to, have }), kern = (p, o) => p.evaluate(({ from, to, have }) => { const C = HFHDiaCore, S = HFHDia.state(), was = S.startDate; S.startDate = from; const i = HFHDiaEv.inp(); S.startDate = was; const r = C.stock(Object.assign(i, { start: C.dn(from), done: false, have }), C.dn(to)); return [r.sp, r.ur, r.mem, r.dia]; }, o);
      const st = Object.assign(tag('2026-12-13', false), { 'hfh:konto:res': { t: NOW - 3 * 864e5, res: { diamonds: 7000, spTickets: 50, ultraTickets: 2, memoryTickets: 5, pity: 33 } } }), { p, c } = await open('de-DE', false, st, 'dia');
      const a = await all(p), sa = await kern(p, soll('2026-12-20', '2026-12-22', { dia: 7000, sp: 50, ur: 2, mem: 5 })); ok(String(a) === String(sa.concat('2026-12-23')) && await p.evaluate(() => HFHPull.pity().sp) === 33, 'Login von vor drei Tagen: ab dort hochgerechnet', [a, sa]);
      await later(p, 1); const b2 = await all(p), sb = await kern(p, soll('2026-12-23', '2026-12-23', { sp: a[0], ur: a[1], mem: a[2], dia: a[3] })); ok(String(b2) === String(sb.concat('2026-12-24')), 'einen Tag danach: ein Tag dazu', [b2, sb]); await c.close();
      const nur = Object.assign(tag('2026-12-13', false), { 'hfh:konto:res': { t: NOW, res: { spTickets: 50 } } }), { p: q, c: c2 } = await open('de-DE', false, nur, 'dia'), d = await all(q), sd = await kern(q, soll('2026-12-13', '2026-12-22', { dia: 25000, sp: 20, ur: 3, mem: 10 }));
      ok(sd[0] > 20 && String(d) === String([50, sd[1], sd[2], sd[3], '2026-12-23']), 'Login ohne Diamanten: die Tickets gelten, der Rest ist hochgerechnet', [d, sd]); await c2.close(); }
    // Prognosen standen früher mit der Ortszeit im Schlüssel (Berlin 07:00 statt 06:00)
    { const { p, c } = await open('de-DE', false, tag('2026-12-23', true, { on: true, pred: true, reg: 'gl', rank: '', off: { 'sp|2027-01-20T07:00|Fireworks Night': 1 } }), 'dia');
      const r = await p.evaluate(() => { HFHDiaEv.inp(); return [HFHDiaEv.build(true).list.filter(x => x.e.pred && x.key === 'sp|2027-01-20T06:00|Fireworks Night').map(x => x.on), Object.keys(HFHDia.state().ev.off)]; });
      ok(String(r[0]) === 'false' && String(r[1]) === 'sp|2027-01-20T06:00|Fireworks Night', 'früher abgewählte Prognose bleibt abgewählt', r); await c.close(); } }
  // ---------------------------------------------------------------- 4. Spanisch, Französisch, Portugiesisch laden
  for (const l of ['es-ES', 'fr-FR', 'pt-BR']) { const { p, c, errs } = await open(l, false, OLD), t = await p.evaluate(() => document.getElementById('tab-diamanten').innerText); ok(!errs.length && !/undefined|NaN|\[object/.test(t), l + ': keine Fehler, keine kaputten Werte', errs); const w = { es: 'Planificador de tiradas', fr: 'Planificateur de tirages', pt: 'Planejador de giros' }[l.slice(0, 2)]; ok(t.toLowerCase().includes(w.toLowerCase()), l + ': Texte in der eigenen Sprache'); await c.close(); }
  await b.close(); srv.close(); console.log(bad ? `\n${bad} FEHLER` : '\nAlles ok'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
