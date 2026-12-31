#!/usr/bin/env node
/* „Dein Geld“ auf „Worauf sparen?“, „Für dich“ und „Welche SP?“ ist derselbe Stand wie im Diamanten-Rechner und im Pull-Planer des Wikis (me/geld.js).
   node tools/me/geld-test.cjs [hub-root]   (braucht playwright, rund 30 s)
   Geprüft wird im Browser, beide Seiten nebeneinander mit demselben Speicher:
   - ohne eigene Angaben und nur mit einem Login: dieselben Zahlen wie der Rechner, ohne dass die Seite dafür weitere Dateien holt
   - mit eigenem Stand (Beträge, Zeilen, Pity, alter Pull-Plan): dieselben Zahlen, auch ein paar Tage später
   - was hier getippt wird, steht im Rechner und im Pull-Planer, und umgekehrt; nur eine eigene Zahl am Tag bleibt auf dieser Seite
   - ein neuer Login gilt, auch wenn vorher etwas getippt war; Zahlen aus der alten Fassung der Seite gelten, solange es sonst nichts gibt, und ziehen dann um
   - was der alte Rechner beim bloßen Ansehen speicherte, hat niemand eingetragen; fehlt einem Login eine Zahl, gilt die aus dem davor
   - Ansehen speichert nichts; ohne die Dateien des Rechners rechnet die Seite trotzdem und sagt es dazu
   - Kasten zum Auswahl-Banner: da, solange es läuft; Preis und Karten wie in der Rechnung; am Handy und PC nichts breiter als der Bildschirm */
'use strict';
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), TY = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TY[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
let bad = 0; const ok = (c, t, x) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t + (c || x === undefined ? '' : '  ' + JSON.stringify(x))); }, gleich = (a, b, t) => ok(JSON.stringify(a) === JSON.stringify(b), t, { ist: a, soll: b });
// Kein Geld-Stand, nur Merker dieses Geräts: was „Für dich“ beim letzten Besuch zeigte (me/seit.js) und ob die Hilfe-Figur schon gegrüßt hat (hub/helper.js)
const MERKER = new Set(['hfh3in1:seit', 'hfh3in1:helperSeen']);
const RK = 'hfh-tools-diamanten-v1', PK = 'hfh-pullplan-v1', T0 = Date.parse('2026-12-23T14:00:00Z'), TAG = 864e5;
const w = {}; w.window = w; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'me/data.js'), 'utf8'), w); const D = w.HFHME, da = new Map(D.rel.chars.map(x => [x[0], x[1]]));
const CHARS = Object.keys(D.cards).map(Number).filter(id => !da.has(id) || da.get(id) && da.get(id) <= new Date(T0).toISOString());   // alle Karten, die es in Global gibt: Dann bringt die nächste etwas, und es gibt einen Plan
const login = (t, res) => ({ 'hfh:konto:res': JSON.stringify({ t, res }) }), prefs = o => ({ 'hfhme:prefs': JSON.stringify(o) });

(async () => {
  await new Promise(done => srv.listen(0, '127.0.0.1', done)); const BASE = `http://127.0.0.1:${srv.address().port}`, b = await chromium.launch();
  const welt = async ({ ls = {}, now = T0, lang = 'de', w = 1280, h = 800, handy, ohneRechner, zone = 'Europe/Berlin' } = {}) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, isMobile: !!handy, hasTouch: !!handy, locale: lang === 'de' ? 'de-DE' : 'en-US', timezoneId: zone, serviceWorkers: 'block' }), errs = [], geholt = [];
    await c.clock.setFixedTime(new Date(now));
    await c.addInitScript(o => { if (localStorage.getItem('test-da')) return; localStorage.setItem('test-da', '1'); for (const k in o) localStorage.setItem(k, o[k]); }, Object.assign({ 'hfh:lang': lang, 'hfh-tools-diamanten-v1-tut': '1', 'hfh:own': JSON.stringify({ v: 1, t: 1, chars: CHARS }) }, ls));
    if (ohneRechner) await c.route('**/wiki/lib/{diacore,diastate,stand,events,evpred}.js*', r => r.abort());
    c.on('request', r => { if (/\/wiki\/lib\//.test(r.url())) geholt.push(r.url().split('/').pop()); });
    const page = async () => { const p = await c.newPage(); p.setDefaultTimeout(9000); p.on('pageerror', e => errs.push(String(e.message || e))); return p; };
    const W = { c, errs, geholt,
      async me(hash = 'me/save') { const p = await page(); await p.goto(BASE + '/index.html#' + hash); let f; for (let i = 0; i < 90 && !f; i++) { f = p.frames().find(x => x.url().includes('/me/')); if (!f) await p.waitForTimeout(100); }
        const pg = '#pg-' + ({ 'me/save': 'save', 'me/pick': 'pick', 'me/for-you': 'for-you' })[hash]; await f.waitForSelector(hash === 'me/save' ? '[data-sv="dia"]' : hash === 'me/pick' ? '.pk-box' : pg + ' .box'); await p.waitForTimeout(150); return { p, f, pg }; },
      async rechner() { const p = await page(); await p.goto(`${BASE}/wiki/?lang=${lang}#diamanten`); await p.waitForFunction(() => window.HFHPull && HFHPull.state && window.HFHDia && document.querySelector('#ppPanel .pp-card')); await p.waitForTimeout(150); return p; } };
    return W;
  };
  const geld = f => f.evaluate(() => { const v = k => +document.querySelector(`#pg-save [data-sv="${k}"]`).value, R = document.querySelector('#pg-save')._save; return { dia: v('dia'), tix: v('tix'), pity: v('pity'), perDay: v('perDay'), tixDay: Math.round(R.money.tixDay * 10) / 10, plan: [R.cc.plan.pick, R.peak.plan.pick].join('|') }; });
  const box = f => f.evaluate(() => document.querySelector('#pg-save [data-sv="dia"]').closest('.box').innerText);
  // Was der Rechner und der Pull-Planer zeigen, und was in den nächsten 12 Wochen dazukommt (so weit reicht der Schnitt auf „Worauf sparen?“)
  const soll = p => p.evaluate(() => { const S = HFHDia.state(), i = HFHDiaEv.inp(), C = HFHDiaCore; const a = Object.assign({}, C.walk(i, i.start)), z = C.walk(i, i.start + 84); return { dia: Math.round(S.cur), tix: Math.max(0, Math.floor(i.have.sp)), pity: HFHPull.state().pity || 0, perDay: Math.round((z.dia - a.dia) / 84), tixDay: Math.round((z.sp - a.sp) / 84 * 10) / 10 }; });
  const feld = (p, s, v) => p.evaluate(([s, v]) => { const e = document.querySelector(s); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, [s, v]);
  const tippe = async (m, k, v) => { await m.f.fill(`#pg-save [data-sv="${k}"]`, String(v)); await m.f.press(`#pg-save [data-sv="${k}"]`, 'Tab'); await m.p.waitForTimeout(350); };
  const speicher = p => p.evaluate(() => { const r = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^(hfh|peak\.|pk-pts-)/.test(k)) r[k] = localStorage.getItem(k); } return r; });
  const ohnePlan = o => { const { plan, ...r } = o; return r; };
  const teile = [];

  teile.push(async () => { // ohne alles: nur die Karten sind bekannt
    const W = await welt(), m = await W.me(), g = await geld(m.f), text = await box(m.f), vor = await speicher(m.p);
    ok(!W.geholt.some(x => /^(diacore|diastate|stand|evpred)/.test(x)), 'ohne eigene Angaben holt die Seite nichts vom Rechner', W.geholt);
    ok(/nicht aus dem Spiel/.test(text) && g.dia === 0 && g.tix === 0 && g.pity === 0, 'ohne Angaben: 0 und der Hinweis, woher Zahlen kommen', [g, text.slice(0, 90)]);
    const r = await W.rechner(), s = await soll(r); gleich([g.perDay, g.tixDay], [s.perDay, s.tixDay], `Einnahmen am Tag wie im Rechner ohne eigene Angaben (${s.perDay} und ${s.tixDay} Tickets)`);
    ok(new RegExp("\\b" + s.perDay + "\\b").test(text) && /SP-Tickets dazu/.test(text) && /Diamanten-Rechner/.test(text), 'die Einnahmen stehen als Satz da, mit Weg zum Rechner', text);
    const nach = await speicher(m.p); gleich(Object.keys(nach).filter(k => nach[k] !== vor[k] && k !== 'hfh:lang' && !MERKER.has(k)), [], 'Ansehen speichert nichts'); ok(!(RK in nach) && !(PK in nach), 'auch kein leerer Stand des Rechners');
    ok(!W.errs.length, 'keine JavaScript-Fehler', W.errs); await W.c.close(); });

  teile.push(async () => { // nur ein Login, heute und vor fünf Tagen
    for (const [t, was] of [[T0 - 36e5, 'Login von heute'], [T0 - 5 * TAG, 'Login vor fünf Tagen']]) {
      const W = await welt({ ls: login(t, { diamonds: 12345, spTickets: 7, ultraTickets: 2, memoryTickets: 31, pity: 63 }) }), m = await W.me(), g = await geld(m.f), text = await box(m.f), leer = W.geholt.slice(), r = await W.rechner(), s = await soll(r);
      gleich(ohnePlan(g), s, `${was}: Diamanten, Tickets, Pity und Einnahmen wie im Rechner`); ok(!leer.some(x => /^(diacore|diastate|stand|evpred)/.test(x)), `${was}: ohne weitere Dateien`, leer);
      ok(text.includes(`aus dem Spiel vom ${new Date(t).toLocaleDateString('de-DE')}`) && /hochgerechnet/.test(text) === (t < T0 - TAG), `${was}: Tag des Logins steht da`, text.slice(0, 120)); ok(!W.errs.length, `${was}: keine JavaScript-Fehler`, W.errs); await W.c.close();
    } });

  teile.push(async () => { // eigener Stand im Rechner, auch Tage später, und alter Pull-Plan
    const W = await welt({ ls: Object.assign(login(T0 - 9 * TAG, { diamonds: 500, spTickets: 1, pity: 5 })) }), r = await W.rechner();
    await feld(r, '#cur', 23456); await r.waitForTimeout(200);
    await r.evaluate(() => { const S = HFHDia.state(); S.sources.forEach(s => { if (['Match Streak 2v2', 'Casual Games', 'Specialty Trial'].includes(s.name)) s.on = false; }); HFHDia.update(); }); await feld(r, '[data-pp="tix"]', 44); await feld(r, '[data-pp="pity"]', 101); await r.waitForTimeout(500);
    let s = await soll(r); ok(s.dia === 23456 && s.tix === 44 && s.pity === 101, 'Rechner und Pull-Planer: getippte Zahlen stehen', s); const m = await W.me(); gleich(ohnePlan(await geld(m.f)), s, 'Zahlen aus dem Rechner und dem Pull-Planer gelten auch hier, samt abgewählten Einnahmen');
    ok(/eingetragen am 23\.12\.2026/.test(await box(m.f)), 'steht dabei: eingetragen, mit Tag', (await box(m.f)).slice(0, 90)); const alt = await speicher(m.p);
    const W2 = await welt({ now: T0 + 6 * TAG, ls: alt }), m2 = await W2.me(), g2 = await geld(m2.f), vor = await speicher(m2.p), r2 = await W2.rechner(), s2 = await soll(r2);
    gleich(ohnePlan(g2), s2, 'sechs Tage später: beide rechnen gleich weiter'); ok(g2.dia > 23456 && /eingetragen am 23\.12\.2026, seitdem hochgerechnet/.test(await box(m2.f)), 'sechs Tage später: der Tag der Eingabe bleibt', [g2.dia, (await box(m2.f)).slice(0, 90)]);
    gleich(Object.keys(vor).filter(k => vor[k] !== alt[k] && !MERKER.has(k)), [], 'Ansehen speichert auch dann nichts'); ok(!W.errs.concat(W2.errs).length, 'keine JavaScript-Fehler', W.errs.concat(W2.errs)); await W.c.close(); await W2.c.close();
    // Der Stand gehört zu einem Konto: Bis heute zählen die Events der Fassung, die im Rechner steht, auch wenn hier gerade Japan gewählt ist
    const alt12 = { [RK]: JSON.stringify({ cur: 5000, startDate: '2026-12-11', todayDone: true, tix: { sp: [3, '2026-12-12'], ur: [0, '2026-12-12'], mem: [0, '2026-12-12'] }, v: 2 }) }, zahlen = p => p.evaluate(() => { const S = HFHDia.state(); return [Math.round(S.cur), S.tix.sp, S.tix.ur, S.tix.mem]; });
    const WG = await welt({ ls: alt12 }), nurGl = await zahlen(await WG.rechner()); await WG.c.close(); const WJ = await welt({ ls: Object.assign({}, alt12, prefs({ reg: 'jp' })) }), mj = await WJ.me(), gj = await geld(mj.f), rj = await WJ.rechner();
    gleich(await zahlen(rj), nurGl, 'zuerst hier mit Japan geöffnet: Der Rechner für Global zeigt trotzdem dasselbe wie sonst'); ok(gj.dia === nurGl[0], 'und die Seite nennt dieselben Diamanten', [gj, nurGl]); await WJ.c.close();
    const W3 = await welt({ ls: { [PK]: JSON.stringify({ want: { 'est-5305': '200' }, tix: 20, pity: 30, tixU: 3 }) } }), m3 = await W3.me(), g3 = await geld(m3.f), r3 = await W3.rechner(), s3 = await soll(r3);
    ok(g3.tix === 20 && g3.pity === 30 && g3.dia === 0, 'nur ein alter Pull-Plan: seine Tickets und seine Pity, aber keine erfundenen Diamanten', g3); gleich([g3.tix, g3.pity, g3.perDay], [s3.tix, s3.pity, s3.perDay], 'nur ein alter Pull-Plan: sonst wie im Rechner'); await W3.c.close(); });

  teile.push(async () => { // hier getippt, im Rechner sichtbar; danach andersherum im selben Fenster
    const W = await welt(), m = await W.me(); await tippe(m, 'tix', 12); let g = await geld(m.f); ok(g.tix === 12 && g.dia === 0, 'Tickets getippt: gelten sofort, Diamanten bleiben 0', g);
    await tippe(m, 'dia', 8000); await tippe(m, 'pity', 77); g = await geld(m.f); gleich([g.dia, g.tix, g.pity], [8000, 12, 77], 'Diamanten, Tickets und Pity getippt'); const pr = JSON.parse((await speicher(m.p))['hfhme:prefs'] || '{}'); ok(!('dia' in pr || 'tix' in pr || 'pity' in pr), 'nichts davon bleibt nur auf dieser Seite', pr);
    const r = await W.rechner(), s = await soll(r); gleich(ohnePlan(g), s, 'der Rechner und der Pull-Planer zeigen dieselben Zahlen'); ok(await r.evaluate(() => HFHDia.state().sources.length === HFHDiaCore.SOURCES.length), 'die Einnahmen im Rechner sind vollständig');
    await feld(r, '#cur', 9100); await r.waitForTimeout(500); await m.p.waitForTimeout(500); g = await geld(m.f); ok(g.dia === 9100, 'im Rechner geändert: Diese Seite zieht im offenen Fenster nach', g);
    await tippe(m, 'dia', ''); g = await geld(m.f); ok(g.dia === 9100, 'Feld geleert: nichts geändert', g);
    await tippe(m, 'perDay', 100); g = await geld(m.f); let text = await box(m.f); ok(g.perDay === 100 && /deine eigenen 100 Diamanten/.test(text), 'eigene Zahl am Tag gilt', [g, text]); ok((await soll(r)).perDay === s.perDay, 'und ändert den Rechner nicht');
    await m.f.click('[data-svneu]'); await m.p.waitForTimeout(150); g = await geld(m.f); ok(g.perDay === s.perDay, 'ein Knopf nimmt wieder die Zahl aus dem Rechner', g); ok(!W.errs.length, 'keine JavaScript-Fehler', W.errs); await W.c.close(); });

  teile.push(async () => { // alte getippte Zahlen dieser Seite und ein neuer Login
    const alt = prefs({ reg: 'gl', dia: '3000', tix: '4', pity: '20' }); let W = await welt({ ls: alt }), m = await W.me(), g = await geld(m.f); gleich([g.dia, g.tix, g.pity], [3000, 4, 20], 'Zahlen aus der alten Fassung gelten weiter, solange es sonst nichts gibt');
    await tippe(m, 'tix', 5); g = await geld(m.f); let s = await soll(await W.rechner()); gleich([g.dia, g.tix, g.pity], [3000, 5, 20], 'beim ersten Tippen ziehen sie mit um'); gleich([s.dia, s.tix, s.pity], [3000, 5, 20], 'und stehen dann auch im Rechner'); await W.c.close();
    W = await welt({ ls: Object.assign({}, alt, login(T0 - 36e5, { diamonds: 700, spTickets: 2, pity: 9 })) }); m = await W.me(); g = await geld(m.f); gleich([g.dia, g.tix, g.pity], [700, 2, 9], 'ein Login aus dem Spiel geht vor alten getippten Zahlen');
    await tippe(m, 'dia', 5000); g = await geld(m.f); gleich([g.dia, g.tix, g.pity], [5000, 2, 9], 'danach getippt: gilt, der Rest bleibt aus dem Spiel');
    await m.p.evaluate(t => localStorage.setItem('hfh:konto:res', JSON.stringify({ t, res: { diamonds: 1234, spTickets: 3, pity: 11 } })), T0 - 6e4); await m.p.reload(); let f; for (let i = 0; i < 90 && !f; i++) { f = m.p.frames().find(x => x.url().includes('/me/')); if (!f) await m.p.waitForTimeout(100); } await f.waitForSelector('[data-sv="dia"]'); g = await geld(f);
    gleich([g.dia, g.tix, g.pity], [1234, 3, 11], 'ein neuerer Login ersetzt Getipptes'); ok(/aus dem Spiel vom/.test(await box(f)), 'und steht wieder als „aus dem Spiel“ da'); ok(!W.errs.length, 'keine JavaScript-Fehler', W.errs); await W.c.close(); });

  teile.push(async () => { // der alte Rechner speicherte schon beim Ansehen 1.000 Diamanten und rechnete sie weiter (gemessene Stände: tools/dia/offen-test.cjs)
    const Z = (freq, date, o) => Object.entries(o).map(([name, amount]) => ({ name, amount, freq, day: 1, date, on: true })), gewachsen = { [RK]: JSON.stringify({ cur: 7881, startDate: '2026-12-16', todayDone: false, rolled: { from: '2026-12-11', old: 5693 }, mode: 'goal', goal: 5000,
      sources: [].concat(Z('daily', '2026-12-05', { 'Daily Mission': 60, 'Training Program': 85, 'Peak Daily Rankings': 30, 'Peak Daily Challenge': 15, 'Daily Comfort Pack': 10, 'Quiz': 10 }), Z('biweekly', '2026-12-09', { 'Match Streak 2v2': 960, 'Match Streak 3v3': 720, 'Character Event': 775, 'Check-in Bonus': 50 }),
        Z('weekly', '2026-12-05', { 'Specialty Trial': 520, 'Casual Games': 150, 'Weekend Bonus': 120, 'Weekly Mission': 100, 'Instagram': 88, 'Triple Clash': 60, 'Club Bonus': 50, 'Garden Order Goals': 50 }), Z('monthly', '2026-12-05', { 'Peak Season Rank': 350, 'Maintenance': 300, 'Triple Clash Rank Up': 280, 'Triple Clash Final Rank': 100 })) }) };
    let W = await welt({ ls: gewachsen }), m = await W.me(), g = await geld(m.f), r = await W.rechner(), s = await soll(r), text = await box(m.f); gleich([g.dia, g.tix, g.pity], [0, 0, 0], 'alter Rechner nur angesehen: keine erfundenen Diamanten und Tickets'); ok(/nicht aus dem Spiel/.test(text) && !/hochgerechnet/.test(text), 'und kein Tag, an dem das jemand eingetragen hätte', text.slice(0, 90));
    gleich(ohnePlan(g), s, 'der Rechner zeigt dasselbe'); ok(await r.evaluate(() => document.getElementById('rollNote').hidden && document.getElementById('cur').value === '0'), 'dort steht auch kein Hinweis „automatisch hochgerechnet“');
    await r.evaluate(() => { const S = HFHDia.state(); S.sources.forEach(x => { if (x.name === 'Specialty Trial') x.on = false; }); HFHDia.update(); }); await r.waitForTimeout(300); const mehr = await speicher(r); ok(JSON.parse(mehr[RK]).v === 3 && !JSON.parse(mehr[RK]).own, 'im Rechner nur eine Zeile geändert'); ok(!W.errs.length, 'keine JavaScript-Fehler', W.errs); await W.c.close();
    W = await welt({ ls: mehr, now: T0 + 20 * TAG }); m = await W.me(); g = await geld(m.f); s = await soll(await W.rechner()); gleich([g.dia, g.tix], [0, 0], 'drei Wochen später: immer noch nichts Erfundenes'); gleich(ohnePlan(g), s, 'und die geänderte Zeile zählt auf beiden Seiten'); await W.c.close();
    W = await welt({ ls: Object.assign({}, gewachsen, prefs({ reg: 'gl', dia: '12000', tix: '30', pity: '55' })) }); m = await W.me(); g = await geld(m.f); r = await W.rechner(); gleich([g.dia, g.tix, g.pity], [12000, 30, 55], 'auf der alten Seite Getipptes gilt wieder'); gleich(ohnePlan(g), await soll(r), 'auch im Rechner und im Pull-Planer');
    await tippe(m, 'pity', 60); g = await geld(m.f); gleich([g.dia, g.tix, g.pity], [12000, 30, 60], 'Pity getippt: Diamanten und Tickets ziehen mit um'); const nach = await speicher(m.p); ok(!/dia|tix|pity/.test(nach['hfhme:prefs']), 'diese Seite behält sie nicht mehr für sich'); gleich([JSON.parse(nach[RK]).cur, JSON.parse(nach[RK]).own, JSON.parse(nach[PK]).pity], [12000, 1, 60], 'und stehen jetzt im gemeinsamen Stand'); await W.c.close();
    W = await welt({ ls: prefs({ reg: 'gl', dia: '12000', tix: '30', pity: '55' }) }); m = await W.me(); await tippe(m, 'dia', 11000); gleich(Object.values(await geld(m.f)).slice(0, 3), [11000, 30, 55], 'Diamanten getippt: Tickets und Pity ziehen mit um'); await m.p.reload(); await W.c.close();
    W = await welt({ ls: { 'hfh:konto:res': JSON.stringify({ t: T0 - 36e5, res: { spTickets: 41, pity: 9 }, vor: { diamonds: [9000, T0 - 2 * TAG] } }) } }); m = await W.me(); g = await geld(m.f); text = await box(m.f); ok(g.dia > 9000 && g.dia < 12000 && g.tix === 41 && g.pity === 9, 'Login ohne Diamanten: Die Zahl aus dem Login davor gilt weiter', g);
    gleich(ohnePlan(g), await soll(await W.rechner()), 'wie im Rechner'); ok(/aus dem Spiel vom 21\.12\.2026, seitdem hochgerechnet/.test(text), 'mit dem Tag, von dem sie ist', text.slice(0, 110)); ok(!W.errs.length, 'keine JavaScript-Fehler', W.errs); await W.c.close();
    // Dem letzten Login fehlt eine Zahl, und sie steht noch woanders: überall gilt dieselbe
    const ohne = (t, res, vor) => ({ 'hfh:konto:res': JSON.stringify(Object.assign({ t, res }, vor ? { vor } : {})) });
    for (const [ls, was, pity] of [[Object.assign({ [PK]: JSON.stringify({ v: 2, pity: 45, kontoT: T0 - 3 * TAG }) }, ohne(T0 - 36e5, { diamonds: 500, spTickets: 3 }, { pity: [70, T0 - 2 * TAG] })), 'Pity getippt, dann aus dem Spiel, dann ein Login ohne: die aus dem Spiel gilt', 70],
      [Object.assign({ [PK]: JSON.stringify({ v: 2, pity: 45, kontoT: T0 - TAG }) }, ohne(T0 - 36e5, { diamonds: 500, spTickets: 3 }, { pity: [70, T0 - 2 * TAG] })), 'nach dem Login getippt: das Getippte bleibt', 45],
      [Object.assign(prefs({ reg: 'gl', dia: '3000', tix: '4', pity: '45' }), ohne(T0 - 36e5, { diamonds: 500, spTickets: 3 })), 'auf der alten Seite getippt, dann ein Login ohne Pity: die getippte bleibt', 45],
      [ohne(T0 - 2 * TAG, { spTickets: 3, pity: 12 }), 'der allererste Login hat keine Diamanten: es werden auch später keine erfunden', 12]]) {
      W = await welt({ ls }); m = await W.me(); g = await geld(m.f); const s = await soll(await W.rechner()); ok(g.pity === pity && JSON.stringify(ohnePlan(g)) === JSON.stringify(s), was, [g, s]);
      if (!g.dia) { text = await box(m.f); ok(/Im Login vom 21\.12\.2026 fehlten die Diamanten, trag sie hier ein/.test(text) && !/eingetragen am/.test(text), 'und die Seite sagt, was fehlt', text.slice(0, 110)); await tippe(m, 'dia', 800); ok(/eingetragen am 23\.12\.2026/.test(await box(m.f)), 'getippt: dann steht der Tag da'); }
      ok(!W.errs.length, 'keine JavaScript-Fehler', W.errs); await W.c.close(); } });

  teile.push(async () => { // Dateien des Rechners nicht erreichbar
    const W = await welt({ ohneRechner: 1, ls: { [RK]: JSON.stringify({ cur: 6500, startDate: '2026-12-23', todayDone: true, tix: { sp: [9, '2026-12-24'] }, sources: [], v: 2 }), [PK]: JSON.stringify({ v: 2, pity: 33 }) } }), m = await W.me(), g = await geld(m.f), text = await box(m.f);
    gleich([g.dia, g.tix, g.pity], [6500, 9, 33], 'ohne Dateien: die gespeicherten Zahlen'); ok(/konnte nicht geladen werden/.test(text) && g.perDay > 500, 'und ein ehrlicher Satz zu den Einnahmen', text.slice(0, 120));
    const vor = await speicher(m.p); await m.f.fill('[data-sv="dia"]', '7000'); await m.f.press('[data-sv="dia"]', 'Tab'); await m.p.waitForTimeout(500); const nach = await speicher(m.p); ok(nach[RK] === vor[RK] && /nicht speichern/.test(await m.f.evaluate(() => document.body.innerText)), 'Tippen ohne Dateien: Hinweis statt stiller Verlust'); ok(!W.errs.length, 'keine JavaScript-Fehler', W.errs); await W.c.close(); });

  teile.push(async () => { // Kasten zum Auswahl-Banner und „Welche SP?“
    const ls = login(T0 - 4 * TAG, { diamonds: 12000, spTickets: 12, pity: 40 });
    for (const [lang, w, h, handy] of [['de', 1280, 800], ['en', 1280, 800], ['de', 390, 844, 1], ['en', 390, 844, 1]]) {
      const W = await welt({ lang, w, h, handy, ls }), m = await W.me(), x = await m.f.evaluate(() => { const R = document.querySelector('#pg-save')._save, b = [...document.querySelectorAll('#pg-save .box')].find(e => /☝️/.test(e.textContent)); return { sel: R.sel, text: b && b.innerText, breit: document.documentElement.scrollWidth <= innerWidth, all: document.querySelector('#pg-save').innerText }; });
      ok(x.sel && x.text && x.text.includes(String(x.sel.price.pulls)) && /27/.test(x.text) && x.breit, `Auswahl-Banner ${lang} ${w}: Kasten mit Preis, nichts zu breit`, x.text); ok(!/undefined|NaN|\[object/.test(x.all), `Auswahl-Banner ${lang} ${w}: keine kaputten Werte`);
      if (w > 1000) { await m.f.click('#pg-save .box [data-go="#me/pick"]'); await m.f.waitForSelector('.pk-geld'); const t = await m.f.evaluate(() => document.querySelector('.pk-geld').innerText.replace(/\s+/g, ' ')), g = await m.f.evaluate(() => { const m = document.querySelector('#pg-save')._save.money, z = m.at(HFHSave.day(document.querySelector('#pg-save')._save.sel.e)); return { dia: m.dia, tix: m.tix, heute: HFHSave.most(m.dia, m.tix), mehr: z.dia - m.dia, mt: z.tix - m.tix, fehlt: HFHSave.draw(200, z.tix).dia - z.dia }; });
        const n = v => v.toLocaleString(lang === 'de' ? 'de-DE' : 'en-US'); ok(g.dia > 13000 && [g.dia, g.heute, g.mehr].every(v => t.includes(n(v))) && t.includes(` ${g.tix} SP`) && t.includes(` ${g.mt} SP`) && / 7 /.test(t) && (g.fehlt <= 0 ? /Dann reicht es|Then it is enough/ : /fehlen noch|still/).test(t), `„Welche SP?“ ${lang}: rechnet mit demselben Guthaben wie „Worauf sparen?“, heute und am letzten Tag`, [t, g]); }
      ok(!W.errs.length, `Auswahl-Banner ${lang} ${w}: keine JavaScript-Fehler`, W.errs); await W.c.close();
    }
    const W = await welt({ now: Date.parse('2027-01-21T12:00:00Z'), ls }), m = await W.me(); ok(!(await m.f.evaluate(() => document.querySelector('#pg-save').innerText)).includes('☝️'), 'Banner vorbei: kein Kasten mehr'); await W.c.close(); });

  teile.push(async () => { // Zeile auf „Für dich“: derselbe Plan wie auf der Seite, auch wenn sie den Rechner erst laden muss
    const W = await welt({ ls: { [RK]: JSON.stringify({ cur: 40000, startDate: '2026-12-23', todayDone: true, tix: { sp: [30, '2026-12-24'], ur: [0, '2026-12-24'], mem: [0, '2026-12-24'] }, v: 2 }) } }), s = await W.me(), plan = await s.f.evaluate(() => { const R = document.querySelector('#pg-save')._save; return R.cc.plan.pick.concat(R.peak.plan.pick); }), z = await W.me('me/for-you');
    await z.p.waitForTimeout(400); const t = await z.f.evaluate(() => { const e = document.querySelector('#pg-for-you [data-go="#me/save"]'); return e ? e.closest('.box').innerText : ''; }); ok(plan.length > 0 && !/rechnet …/.test(t), `„Für dich“ zeigt den Plan (${plan.length} Karten)`, t); ok(!W.errs.length, 'keine JavaScript-Fehler', W.errs); await W.c.close(); });

  const NUR = process.env.TEIL ? process.env.TEIL.split(',').map(Number) : null; let i = 0; const weiter = async () => { while (i < teile.length) { const n = i++; if (NUR && !NUR.includes(n + 1)) continue; try { await teile[n](); } catch (e) { ok(false, `Teil ${n + 1}: ${String(e.message || e).split('\n')[0]}`); } } }; await Promise.all([weiter(), weiter(), weiter()]);
  await b.close(); srv.close(); console.log(bad ? `\n${bad} Fehler` : '\nAlles ok'); process.exit(bad ? 1 : 0);
})();
