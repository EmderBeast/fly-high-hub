#!/usr/bin/env node
/* Der Schalter Global | Japan in den Rechnern (24.12.2026). node tools/dia/japan-test.cjs [hub-root]   (braucht playwright, rund 15 s)
   Japan hat eigene Preise, Chancen, Einnahmen und Banner (HFHDiaCore.of('jp') in wiki/lib/diacore.js, geprüft in tools/dia/test.cjs). Hier geht es darum, was die Seiten daraus machen:
   1. ohne Browser: der gespeicherte Stand (wiki/lib/diastate.js). Die Einnahmen stehen je Server getrennt, wer hin und her schaltet, verliert nichts
   2. Diamanten-Rechner, Pull-Planer, Charakter-Planer und Gacha-Rechner zeigen die Zahlen des Kerns von Japan; zurück auf Global steht wieder alles da wie vorher
   3. ein Login aus Japan stellt den Rechner auf Japan; „Worauf sparen?“ rechnet mit Japans Einnahmen, auch wenn der Rechner auf Global steht
   4. Handy, fünf Sprachen: nichts breiter als der Bildschirm, keine Fehler */
'use strict';
const assert = require('assert'), fs = require('fs'), http = require('http'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), lib = f => path.join(ROOT, 'wiki/lib', f);
let bad = 0; const ok = (c, t, x) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t + (c || x === undefined ? '' : '  ' + JSON.stringify(x))); };
const near = (a, b) => Math.abs(a - b) < 1e-9, w = {}; w.window = w; vm.runInNewContext(fs.readFileSync(lib('release.js'), 'utf8'), w);
const C = require(lib('diacore.js')), JP = C.of('jp'), REL = w.HFH_REL;

// ---------------------------------------------------------------- 1. Der Stand
{ const mem = {}, Uhr = Date, jetzt = Uhr.parse('2026-12-24T12:00:00'); global.localStorage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); } };
  global.Date = class extends Uhr { constructor(...a) { a.length ? super(...a) : super(jetzt); } static now() { return jetzt; } };
  const Q = require(lib('diastate.js')), neu = o => Q.heal(Object.assign(Q.defaults(), { own: 1, careful: false }, o)), cp = o => JSON.parse(JSON.stringify(o)), dia = (S, r) => (r ? C.of(r) : Q.core(S)).perDay(Q.sources(S, r), 'dia');
  const pruef = (t, f) => { for (const k in mem) delete mem[k]; try { f(); ok(true, t); } catch (e) { ok(false, t, e.message.slice(0, 400)); } }, row = (S, n) => Q.rows(S).find(s => s.name === n);
  pruef('ohne Angabe gilt Global, umgeschaltet bringt der Tag genau so viel wie im Kern', () => {
    const S = neu(), vor = cp(S.sources); assert.strictEqual(Q.reg(S), 'gl'); assert(near(dia(S), C.perDay(C.SOURCES, 'dia')));
    assert.strictEqual(Q.server(S, 'jp'), true); assert.strictEqual(Q.server(S, 'jp'), false); assert.strictEqual(Q.reg(S), 'jp'); assert(near(dia(S), JP.perDay(JP.SOURCES, 'dia')));
    assert.deepStrictEqual(Q.rows(S).map(s => s.name), JP.SOURCES.map(s => s.n)); assert.deepStrictEqual(S.sources, vor); assert.strictEqual(Q.server(S, 'gl'), true); assert(near(dia(S), C.perDay(C.SOURCES, 'dia'))); });
  pruef('eigene Zeilen, geänderte Beträge und abgewählte Quellen gelten auch in Japan, die Pässe bringen dort 160', () => {
    const S = neu({ pull: 150 }); S.sources.find(s => s.name === 'Quiz').amount = 7; S.sources.find(s => s.name === 'Specialty Trial').on = false; S.sources.push({ name: 'Eigene Zeile', amount: 30, freq: 'daily', day: 1, date: '2026-12-01', on: true });
    S.sources.push({ name: 'Monthly Pass', amount: 90, freq: 'daily', day: 1, date: '2026-12-01', on: true }, { name: 'Premium Monthly Pass', amount: 55, freq: 'daily', day: 1, date: '2026-12-01', on: true }); const vor = cp(S.sources); Q.server(S, 'jp');
    assert.deepStrictEqual([row(S, 'Quiz').amount, row(S, 'Specialty Trial').on, row(S, 'Eigene Zeile').amount, row(S, 'Monthly Pass').amount, row(S, 'Premium Monthly Pass').amount, S.pull], [7, false, 30, 160, 55, 300]);
    row(S, 'Eigene Zeile').amount = 99; Q.setRows(S, Q.rows(S).filter(s => s.name !== 'Quiz')); Q.server(S, 'gl'); assert.deepStrictEqual(S.sources, vor); assert.strictEqual(S.pull, 150);
    Q.server(S, 'jp'); assert.strictEqual(row(S, 'Eigene Zeile').amount, 99); assert.strictEqual(row(S, 'Quiz'), undefined); });
  pruef('ein eigener Preis pro Zug bleibt beim Umschalten', () => { const S = neu({ pull: 200 }); Q.server(S, 'jp'); assert.strictEqual(S.pull, 200); });
  pruef('wer im Events-Feld schon Japan gewählt hatte, bekommt Japans Einnahmen, seine alten Zeilen bleiben', () => { const S = neu(), z = S.sources; const T = Q.heal(Object.assign(cp(S), { ev: { reg: 'jp' } })); assert.deepStrictEqual(T.sources, z); assert(near(dia(T), JP.perDay(JP.SOURCES, 'dia'))); });
  pruef('ein Login stellt auf den Server des Kontos, danach gilt wieder, was jemand wählt', () => {
    const login = (t, acc) => { mem['hfh:konto:res'] = JSON.stringify({ t: jetzt + t, acc, res: { diamonds: 5000 } }); }, S = neu();
    login(1, 'jp:77'); Q.heal(S); assert.strictEqual(Q.reg(S), 'jp'); assert.strictEqual(S.cur, 5000); Q.server(S, 'gl'); Q.heal(S); assert.strictEqual(Q.reg(S), 'gl');
    login(2, '@abc'); Q.server(S, 'jp'); Q.heal(S); assert.strictEqual(Q.reg(S), 'jp'); login(3, 'na:5'); Q.heal(S); assert.strictEqual(Q.reg(S), 'gl'); });
  // Vor zwei Wochen getippt: heute() rechnet bis heute weiter
  const alt = o => neu(cp(Object.assign({ cur: 10000, startDate: '2026-12-10', todayDone: true, tix: { sp: [2, '2026-12-11'], ur: [0, '2026-12-11'], mem: [0, '2026-12-11'] } }, o))), heute = S => { Q.heute(S, () => Q.input(S)); return S; }, bild = S => cp([S.cur, S.startDate, S.todayDone, S.tix, S.rolled]);
  pruef('vor Tagen getippt, dann umgeschaltet: Auch die Tage dazwischen bringen, was es auf dem gewählten Server gibt, und zurück steht wieder dasselbe da', () => {
    const [g, j] = ['gl', 'jp'].map(reg => { delete mem['dia-stand-heute']; return bild(heute(alt({ ev: { reg } }))); }); assert(j[0] > g[0] + 1500, `${g[0]} ${j[0]}`); delete mem['dia-stand-heute'];
    const S = heute(alt()); assert.deepStrictEqual(bild(S), g); Q.server(S, 'jp'); assert.deepStrictEqual(bild(heute(S)), j); Q.server(S, 'gl'); assert.deepStrictEqual(bild(heute(S)), g); Q.server(S, 'jp'); assert.deepStrictEqual(bild(heute(S)), j); });
  pruef('was nach dem Hochrechnen jemand eingetragen hat, bleibt beim Umschalten stehen', () => { const S = heute(alt()); S.cur = 4321; S.rolled = null; Q.server(S, 'jp'); assert.deepStrictEqual([S.cur, S.startDate], [4321, '2026-12-24']); assert.strictEqual(heute(S).cur, 4321);
    const B = heute(alt()), n = B.cur; B.rolled = null; Q.server(B, 'jp'); assert.strictEqual(heute(B).cur, n, 'mit OK bestätigt'); });
  pruef('hochgerechnet wird je Server: Kommt der Wechsel von einem anderen Gerät, gelten nicht die Zahlen von vorher', () => { delete mem['dia-stand-heute']; const j = bild(heute(alt({ ev: { reg: 'jp' } }))); delete mem['dia-stand-heute']; heute(alt()); assert.deepStrictEqual(bild(heute(alt({ ev: { reg: 'jp' } }))), j); });
  pruef('fragt jemand nach dem anderen Server, ändert sich der Stand nicht', () => { const S = neu(), vor = JSON.stringify(S), i = Q.input(S, [], undefined, 'jp'); assert(near(JP.perDay(i.sources, 'dia'), JP.perDay(JP.SOURCES, 'dia'))); assert.strictEqual(JSON.stringify(S), vor); });
  global.Date = Uhr; delete global.localStorage; }

// ---------------------------------------------------------------- 2. bis 4. im Browser
(async () => {
  const { chromium } = require('playwright'), TY = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TY[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const BASE = `http://127.0.0.1:${srv.address().port}`, b = await chromium.launch();
  const D1 = 'hfh-tools-diamanten-v1', TAG = Date.parse('2026-12-24T12:00:00Z'), nf = v => new Intl.NumberFormat('de-DE').format(v);
  // Ein Tag nach Neujahr ist weit genug weg von Banner-Grenzen. zeit = wann, handy, lang, ls = was schon gespeichert ist
  const auf = async ({ hash = 'diamanten', zeit = TAG, lang = 'de', handy, ls = {}, seite = '/wiki/' } = {}) => {
    const c = await b.newContext({ viewport: handy ? { width: 390, height: 844 } : { width: 1280, height: 800 }, isMobile: !!handy, hasTouch: !!handy, locale: lang, timezoneId: 'Europe/Berlin', serviceWorkers: 'block' }), p = await c.newPage(), errs = [];
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/Failed to load resource|ERR_|frame-ancestors|preloaded using link preload|Service Worker registration blocked/.test(m.text())) errs.push(m.text()); });
    p.setDefaultTimeout(9000); await c.clock.setFixedTime(new Date(zeit));
    await c.addInitScript(({ lang, ls }) => { if (localStorage.getItem('test-da')) return; localStorage.setItem('test-da', '1'); localStorage.setItem('hfh-tools-diamanten-v1-tut', '1'); localStorage.setItem('hfh:lang', lang); localStorage.setItem('hfhtools:lang', lang); for (const k in ls) localStorage.setItem(k, typeof ls[k] === 'string' ? ls[k] : JSON.stringify(ls[k])); }, { lang, ls });
    await p.goto(`${BASE}${seite}?lang=${lang}#${hash}`, { waitUntil: 'load' }); if (seite === '/wiki/') await p.waitForSelector('#ppPanel .pp-card', { state: 'attached' }); await p.waitForTimeout(300); return { p, c, errs }; };
  const schalte = async (p, r) => { await p.click(`[data-diareg]:visible [data-reg=${r}]`); await p.waitForTimeout(350); }, ansicht = async (p, v) => { await p.click(`#diaNav [data-view=${v}]`); await p.waitForTimeout(200); };
  const text = (p, s) => p.evaluate(s => (document.querySelector(s) || {}).textContent || '', s), gesp = p => p.evaluate(k => JSON.parse(localStorage[k] || 'null'), D1), teile = [];

  teile.push(async () => { // Am PC: alle vier Rechner, hin und zurück
    const { p, c, errs } = await auf({ ls: { [D1]: { cur: 30000, startDate: '2026-12-24', todayDone: true, own: 1, v: 3, pull: '', tix: { sp: [12, '2026-12-25'], ur: [3, '2026-12-25'], mem: [0, '2026-12-25'] } } } });
    const alles = () => p.evaluate(() => document.getElementById('diaGrid').textContent.replace(/\s+/g, ' '));   // alle drei Ansichten stehen immer im Dokument
    await ansicht(p, 'char'); await p.click('#charPanel [data-cpid]'); await p.waitForTimeout(200); const karte = await p.evaluate(() => HFHDia.state().cp.id), vorher = await alles(); await ansicht(p, 'dia'); ok(!(await p.isVisible('[data-diareg] p')) && await p.getAttribute('#diaNav ~ [data-diareg] [data-reg=gl]', 'aria-pressed') === 'true', 'am Anfang steht der Schalter auf Global, ohne Hinweis zu Japan');
    await schalte(p, 'jp'); ok(await p.isVisible('#diaNav ~ [data-diareg] p') && /an keinem Japan-Konto nachgeprüft/.test(await text(p, '[data-diareg] p')), 'Japan: Der Hinweis sagt, dass die Zahlen an keinem Japan-Konto geprüft sind');
    const inc = await text(p, '#incPanel'), tag = JP.perDay(JP.sources({ careful: true }), 'dia'); ok(inc.includes(`Etwa ${nf(Math.round(tag))} Diamanten am Tag`) && (inc.match(/\+160 am Tag/g) || []).length === 2, `Diamanten am Tag wie im Kern (${Math.round(tag)}), beide Pässe +160`, inc.slice(-260));
    ok(await p.getAttribute('#pull', 'placeholder') === 'z. B. 300' && (await text(p, '#curSub')) === 'reicht für 100 SP-Züge', '30.000 Diamanten reichen für 100 Züge', await text(p, '#curSub'));
    await p.check('#incPanel [data-dsp="Monthly Pass"]'); await p.waitForTimeout(150); const pass = await p.evaluate(() => HFHDia.rows().find(s => s.name === 'Monthly Pass').amount); ok(pass === 160, 'Monatspass angehakt: 160 am Tag', pass); await p.uncheck('#incPanel [data-dsp="Monthly Pass"]');
    const zeilen = await p.evaluate(() => [...document.querySelectorAll('#srcBody tr')].map(r => [r.querySelector('[data-k=name]').value, +r.querySelector('[data-k=amount]').value]).filter(r => r[0] !== 'Monthly Pass')); ok(JSON.stringify(zeilen) === JSON.stringify(JP.SOURCES.map(s => [s.n, s.dia || 0])), 'die Tabelle zeigt Japans Einnahmen', zeilen);
    // Pull-Planer
    await ansicht(p, 'pull'); const tagJ = JP.gameDay(TAG), soll = JP.banners(REL, null, tagJ).map(x => x.k), ist = await p.evaluate(() => HFHPull.banners().map(x => x.k)), offen = soll.find(k => /-sel\d+$/.test(k) && JP.banners(REL, null, tagJ).find(x => x.k === k).open);
    ok(soll.length > 2 && JSON.stringify(ist.slice().sort()) === JSON.stringify(soll.slice().sort()), `Pull-Planer: Japans ${soll.length} Banner, keine Prognosen, keine Memory-Banner`, [ist, soll]);
    if (offen) ok(/läuft ohne Ende/.test(await text(p, `.pp-card[data-k="${offen}"]`)), 'das Auswahl-Banner ohne Ende sagt das auch', await text(p, `.pp-card[data-k="${offen}"] .pp-when`));
    ok(!(await p.isVisible('#pkPanel, #packs, [data-pk-root]').catch(() => false)) && !(await p.isVisible('[data-pppred]').catch(() => false)), 'Echtgeld-Packs und der Prognosen-Schalter sind weg');
    const K = ist.find(k => /^\d{4}-\d\d-\d\d-\d{4}$/.test(k) && JP.banners(REL, null, tagJ).find(x => x.k === k).t === 'sp' && JP.banners(REL, null, tagJ).find(x => x.k === k).s > tagJ);
    await p.fill(`.pp-card[data-k="${K}"] [data-ppn]`, '140'); await p.waitForTimeout(450); const r = await p.evaluate(k => { const r = HFHPullSim.compute().R.byKey[k]; return { made: r.made, tix: r.fromTix, dia: r.dia, sure: r.sure, txt: document.querySelector(`.pp-card[data-k="${k}"]`).textContent }; }, K);
    ok(r.sure === 1 && r.dia === (r.made - r.tix) * 300 && r.made <= 140, '140 Züge planen: Was nicht mit Tickets geht, kostet 300 Diamanten je Zug', r); ok(/alle 200 Züge wieder/.test(await text(p, '#ppPanel')) && /300 Diamanten, 0,1 % pro Zug, ab Zug 81 \+0,22 % je Zug/.test(await text(p, '#ppPanel')), 'Belohnungen und Regeln stehen mit Japans Zahlen da');
    // Charakter-Planer
    await ansicht(p, 'char'); await p.click(`#charPanel [data-cpid="${K.slice(11)}"]`); await p.waitForTimeout(300); const cp = await p.evaluate(() => { const i = HFHPull.input(), C = HFHDiaCore.of('jp'), c = HFHDia.state().cp, z = 140, t = Math.max(0, C.stock(i, C.dn(c.date)).sp); return { soll: C.pull('sp', z, t, null).fromDia * 300, ist: document.querySelector('[data-cpc="1|cap"]').textContent }; });
    ok(cp.ist.includes('140') && cp.ist.includes(nf(cp.soll)), `Charakter-Planer: sicher nach 140 Zügen, das kostet ${nf(cp.soll)} Diamanten`, cp); const plan = await text(p, '#bannerPanel'); ok(/seit \d\d\.\d\d\.2026, ohne Ende/.test(plan) && !/undefined|NaN|\[object/.test(plan), 'Banner-Plan: Japans Banner, eins davon ohne Ende', plan.slice(0, 200));
    // Gacha-Rechner im selben Fenster: derselbe Server
    await p.evaluate(() => { location.hash = '#gacha'; }); await p.waitForTimeout(500); const kern = JP.need('sp', JP.pityDist('sp', 0), 1), g = async () => (await text(p, '#tab-gacha')).replace(/\s+/g, ' ');
    let t = await g(); ok(/1 Zug = 300 Diamanten/.test(t) && t.includes(`≈ ${kern.avg.toFixed(0)} Züge`) && /Ab Zug 81 steigt die Chance mit jedem Zug um 0,22 %/.test(t) && /Banner \(Japan\)/i.test(t), `Gacha-Rechner: ein Zug 300 Diamanten, im Schnitt ${kern.avg.toFixed(0)} Züge`, t.slice(600, 1500));
    ok(await p.getAttribute('#tab-gacha [data-reg=jp]', 'aria-pressed') === 'true' && !/undefined|NaN|\[object/.test(t), 'auch dort steht der Schalter auf Japan'); await schalte(p, 'gl'); t = await g(); ok(/1 Zug = 150 Diamanten/.test(t) && /Ab Zug 91 steigt die Chance mit jedem Zug um 0,32 %/.test(t), 'zurück auf Global: ein Zug 150 Diamanten');
    // Zurück: alles wie vorher. Der Plan für Japan bleibt gespeichert, zählt in Global aber nicht
    await p.evaluate(() => { location.hash = '#diamanten'; }); await p.waitForTimeout(400); await ansicht(p, 'char'); await p.click(`#charPanel [data-cpid="${karte}"]`); await p.waitForTimeout(300); const nachher = await alles(), S = await gesp(p), i = [...nachher].findIndex((z, i) => z !== vorher[i]);
    ok(nachher === vorher, `zurück auf Global steht in allen drei Ansichten Zeichen für Zeichen dasselbe wie vorher (${vorher.length} Zeichen)`, [vorher.slice(i - 60, i + 80), nachher.slice(i - 60, i + 80)]);
    ok(S.ev.reg === 'gl' && Array.isArray(S.jp) && S.cur === 30000, 'gespeichert sind beide Listen', [S.ev.reg, Array.isArray(S.jp), S.cur]);
    await schalte(p, 'jp'); await p.reload(); await p.waitForSelector('#ppPanel .pp-card', { state: 'attached' }); ok(await p.evaluate(() => HFHDia.server()) === 'jp' && (await text(p, '#curSub')) === 'reicht für 100 SP-Züge', 'nach dem Neuladen gilt Japan noch');
    ok(!errs.length, 'keine Fehler in der Konsole', errs); await c.close(); });

  teile.push(async () => { // Nachts zwischen 0:00 und 6:00 Uhr in Japan ist das alte Banner zu, der Spieltag läuft aber noch
    const ende = Math.max(...REL.jp.filter(x => x.t === 13 && x.e).map(x => Date.parse(x.e + '+09:00')).filter(e => e < Date.parse('2027-01-01T00:00Z'))), alt = REL.jp.find(x => x.e && Date.parse(x.e + '+09:00') === ende), k = alt.s.slice(0, 10) + '-' + alt.c[0], da = {};
    for (const [n, zeit] of [['vor', ende - 36e5], ['nach', ende + 36e5]]) { const { p, c, errs } = await auf({ zeit, ls: { [D1]: { ev: { reg: 'jp' } } } }); await ansicht(p, 'pull'); da[n] = [await p.evaluate(() => HFHPull.banners().map(x => x.k)), (await p.evaluate(id => { const r = document.querySelector(`#bannerPanel [data-bid="${id}"]`); return r ? r.textContent : ''; }, alt.id)), errs]; await c.close(); }
    ok(da.vor[0].includes(k) && /läuft/i.test(da.vor[1]) && !da.nach[0].includes(k) && !da.nach[1] && !da.vor[2].length && !da.nach[2].length, 'ein Banner, das um 23:59 Uhr japanischer Zeit endet, steht eine Stunde später nicht mehr da', da); });

  teile.push(async () => { // Login aus Japan, danach „Worauf sparen?“ mit beiden Servern
    const { p, c, errs } = await auf({ ls: { 'hfh:konto:res': { t: TAG - 36e5, acc: 'jp:5', res: { diamonds: 9000, spTickets: 4, ultraTickets: 1, memoryTickets: 0, pity: 85 } } } });
    ok(await p.evaluate(() => HFHDia.server()) === 'jp' && (await text(p, '#curSub')) === 'reicht für 30 SP-Züge', 'ein Login aus Japan stellt den Rechner auf Japan', await text(p, '#curSub')); ok(!errs.length, 'Login: keine Fehler', errs); await c.close();
    const D = (() => { const w = {}; w.window = w; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'me/data.js'), 'utf8'), w); return w.HFHME; })(), chars = Object.keys(D.cards).map(Number);
    // Die Seiten unter „Ich“ und die Spielerseite im Wiki stehen nach dem Login auch auf Japan, bis jemand umschaltet; der nächste Login gilt wieder. „gl“ in den Einstellungen war nur die Vorgabe
    { const x = await auf({ seite: '/index.html', hash: 'me/save', ls: { 'hfh:own': { v: 1, t: 1, chars }, 'hfhme:prefs': { reg: 'gl', nr: true }, 'hfh:konto:res': { t: TAG - 36e5, acc: 'jp:5', res: { diamonds: 9000, spTickets: 4, pity: 85 } } } });
      const me = async () => { let f; for (let i = 0; i < 90 && !f; i++) { f = x.p.frames().find(y => y.url().includes('/me/')); if (!f) await x.p.waitForTimeout(100); } await f.waitForSelector('[data-sv="dia"]'); await x.p.waitForTimeout(300); return f; }, reg = f => f.evaluate(() => [document.querySelector('#pg-save .seg .on').dataset.reg, document.querySelector('#pg-save')._save.money.pull]);
      let f = await me(); const a = await reg(f); await f.click('#pg-save [data-reg=gl]'); await x.p.waitForTimeout(300); const zurueck = await reg(f); await x.p.reload(); f = await me(); const neu = await reg(f);
      ok(a.join() === 'jp,300', 'nach einem Login aus Japan rechnet „Worauf sparen?“ von selbst für Japan', a); ok(zurueck.join() === 'gl,150' && neu.join() === 'gl,150', 'danach gilt, was jemand wählt, auch nach dem Neuladen', [zurueck, neu]);
      await x.p.evaluate(t => { localStorage['hfh:konto:res'] = JSON.stringify({ t, acc: 'jp:5', res: { diamonds: 9300 } }); }, TAG + 36e5); await x.p.waitForTimeout(500); ok((await reg(f)).join() === 'jp,300', 'der nächste Login aus Japan stellt die offene Seite wieder um', await reg(f)); ok(!x.errs.length, 'keine Fehler', x.errs); await x.c.close(); }
    for (const [reg, zug] of [['jp', 300], ['gl', 150]]) { const x = await auf({ seite: '/index.html', hash: 'me/save', ls: { 'hfh:own': { v: 1, t: 1, chars }, 'hfhme:prefs': { reg }, [D1]: { cur: 30000, startDate: '2026-12-24', todayDone: true, own: 1, v: 3, tix: { sp: [0, '2026-12-25'], ur: [0, '2026-12-25'], mem: [0, '2026-12-25'] } } } });
      let f; for (let i = 0; i < 90 && !f; i++) { f = x.p.frames().find(y => y.url().includes('/me/')); if (!f) await x.p.waitForTimeout(100); } await f.waitForSelector('[data-sv="dia"]'); await x.p.waitForTimeout(300);
      const m = await f.evaluate(() => { const R = document.querySelector('#pg-save')._save; return { srv: R.money.srv, pull: R.money.pull, dia: R.money.dia, jetzt: R.pullsNow, tag: R.money.perDay, txt: document.querySelector('#pg-save [data-sv="dia"]').closest('.box').innerText }; }), K = C.of(reg), kern = K.pull('sp', K.PULL_MAX, 0, 30000).made, z = K.need('sp', K.pityDist('sp', 0), 1);
      ok(m.srv === reg && m.pull === zug && m.jetzt === kern && m.txt.includes(`${z.p90}`) && /geprüft sind sie nicht/.test(m.txt) === (reg === 'jp'), `„Worauf sparen?“ für ${reg === 'jp' ? 'Japan' : 'Global'}: 30.000 Diamanten sind ${kern} Züge, 90 % nach ${z.p90}`, m);
      ok(reg === 'jp' ? m.tag > 350 : m.tag < 350, `dort kommen etwa ${m.tag} Diamanten am Tag dazu, obwohl der Rechner auf Global steht`, m.tag); ok(!x.errs.length, 'keine Fehler', x.errs); await x.c.close(); } });

  teile.push(async () => { // Vor zwei Wochen getippt, ohne Neuladen umgeschaltet: wie auf der Seite, die gleich auf Japan stand
    const typ = reg => ({ [D1]: { cur: 10000, startDate: '2026-12-10', todayDone: true, own: 1, v: 3, tix: { sp: [2, '2026-12-11'], ur: [0, '2026-12-11'], mem: [0, '2026-12-11'] }, ev: { reg } } }), bild = p => p.evaluate(() => { const S = HFHDia.state(); return [S.cur, S.startDate, JSON.stringify(S.tix), document.getElementById('cur').value, document.getElementById('rollNote').textContent]; });
    const j = await auf({ ls: typ('jp') }), soll = await bild(j.p); await j.c.close(); const { p, c, errs } = await auf({ ls: typ('gl') }), g = await bild(p); await schalte(p, 'jp'); const da = await bild(p), S = await gesp(p); await schalte(p, 'gl'); const zurueck = await bild(p);
    ok(soll[0] > g[0] + 1500 && JSON.stringify(da) === JSON.stringify(soll), `10.000 Diamanten vom 10.12.: in Global heute ${g[0]}, nach dem Umschalten ${da[0]} wie auf einer Seite, die schon auf Japan stand`, [g, da, soll]);
    ok(S.cur === 10000 && S.startDate === '2026-12-10' && S.ev.reg === 'jp' && JSON.stringify(zurueck) === JSON.stringify(g), 'gespeichert bleibt, was eingetragen war, und zurück auf Global steht wieder dasselbe da', [S.cur, S.startDate, zurueck]); ok(!errs.length, 'keine Fehler', errs); await c.close(); });

  teile.push(async () => { // Umschalten mit gewähltem Filter; Wechsel aus einem anderen Fenster, während nur der Gacha-Rechner offen ist
    const { p, c, errs } = await auf(), karten = () => p.evaluate(() => [...document.querySelectorAll('#ppPanel .pp-card')].filter(e => e.offsetParent).length); await ansicht(p, 'pull'); await p.click('#ppPanel [data-ppf=mem]'); const vor = await karten(); await schalte(p, 'jp');
    ok(vor > 0 && await karten() > 0 && await p.getAttribute('#ppPanel [data-ppf=all]', 'aria-pressed') === 'true', 'Pull-Planer: Filter „Memory“ gewählt, dann Japan (dort gibt es keine Memory-Banner): Die Karten sind noch da', [vor, await karten()]);
    await schalte(p, 'gl'); await p.evaluate(() => { location.hash = '#gacha'; }); await p.waitForTimeout(400);
    const anderes = (k, v) => p.evaluate(([k, v]) => { localStorage[k] = JSON.stringify(v); dispatchEvent(new StorageEvent('storage', { key: k })); }, [k, v]), da = async () => [await p.getAttribute('#tab-gacha [data-reg=jp]', 'aria-pressed'), /1 Zug = 300 Diamanten/.test(await text(p, '#tab-gacha'))];
    await anderes('hfh:konto:res', { t: TAG - 36e5, acc: 'jp:5', res: { diamonds: 9000 } }); await p.waitForTimeout(400); const a = await da(); ok(a[0] === 'true' && a[1], 'Gacha-Rechner offen, in einem anderen Fenster kommt ein Login aus Japan dazu: Schalter und Preis stehen auf Japan', a);
    await p.evaluate(() => document.querySelector('#ldList li[data-lang="en"], .ld-list li[data-lang="en"]').click()); await p.waitForTimeout(600); const n = await text(p, '#tab-gacha [data-diareg]'); ok(/Japan/.test(n) && !/geprüft|Preise/.test(n), 'Sprache gewechselt: auch der Schalter im Gacha-Rechner', n); ok(!errs.length, 'keine Fehler', errs); await c.close(); });

  teile.push(async () => { // Japans Banner für neue Konten: Banner-Plan und Banner-Seite sagen es dazu, der Gacha-Rechner zählt es nicht
    const neu = REL.jp.find(b => !b.e && /ビギナー/.test(b.name.ja)); if (!neu) return; const { p, c, errs } = await auf({ ls: { [D1]: { ev: { reg: 'jp' } } } }), id = neu.c[0], zahl = REL.jp.filter(b => b !== neu && b.c.includes(id)).length; await ansicht(p, 'char');
    const plan = await text(p, `#bannerPanel [data-bid="${neu.id}"]`); ok(/nur für neue Konten/.test(plan), 'Banner-Plan: Das Banner für neue Konten sagt es dazu', plan);
    await p.evaluate(id => { location.hash = '#gacha'; const s = document.getElementById('gCard'); s.value = id; s.dispatchEvent(new Event('change', { bubbles: true })); }, id); await p.waitForTimeout(400);
    const n = await p.evaluate(() => document.querySelectorAll('#gInfo tbody tr').length); ok(n === zahl, `Gacha-Rechner: ${zahl} Banner der Karte, das für neue Konten ist nicht dabei`, n);
    await p.evaluate(() => { location.hash = '#banners'; }); await p.waitForTimeout(500); await p.click('#tab-banners [data-breg=jp]'); await p.waitForTimeout(300); const s = await text(p, '#tab-banners'); ok(/ビギナーガチャ\s*UR-Auswahl · nur für neue Konten/.test(s), 'Banner-Seite: auch dort', s.slice(0, 300)); ok(!errs.length, 'keine Fehler', errs); await c.close(); });

  teile.push(async () => { // Handy und fünf Sprachen
    for (const lang of ['en', 'es', 'fr', 'pt', 'de']) { const { p, c, errs } = await auf({ lang, handy: true, ls: { [D1]: { ev: { reg: 'jp' } } } }), kaputt = [];
      for (const v of ['dia', 'pull', 'char']) { await ansicht(p, v); const z = await p.evaluate(() => { document.querySelectorAll('#tab-diamanten details').forEach(d => (d.open = true)); const t = document.getElementById('tab-diamanten').textContent; return [document.documentElement.scrollWidth <= innerWidth, !/undefined|NaN|\[object/.test(t), Math.min(...[...document.querySelectorAll('#diaNav ~ [data-diareg] button')].map(x => x.getBoundingClientRect().height)) >= 43.5]; }); if (z.includes(false)) kaputt.push([v, z]); }
      const hin = await p.textContent('#diaNav ~ [data-diareg] p'); await p.evaluate(() => { location.hash = '#gacha'; }); await p.waitForTimeout(400); const g = await p.evaluate(() => [document.documentElement.scrollWidth <= innerWidth, !/undefined|NaN|\[object/.test(document.getElementById('tab-gacha').textContent)]); if (g.includes(false)) kaputt.push(['gacha', g]);
      ok(!kaputt.length && !errs.length && hin.length > 80, `Handy, ${lang}: alles passt auf den Bildschirm, keine kaputten Werte, Knöpfe groß genug`, [kaputt, errs, hin]); await c.close(); } });

  // Höchstens drei Fenster zugleich, sonst werden sie auf kleinen Rechnern zu langsam
  const nimm = async () => { for (let f; (f = teile.shift());) try { await f(); } catch (e) { ok(false, 'abgebrochen', String(e.stack || e).slice(0, 900)); } }; await Promise.all([nimm(), nimm(), nimm()]);
  await b.close(); srv.close(); console.log(bad ? `\n${bad} Fehler` : '\nAlles ok'); process.exit(bad ? 1 : 0);
})();
