#!/usr/bin/env node
/* Gacha-Rechner: Was niemand einträgt, kommt aus dem Login, und er nennt die Züge bis zum Ende des Banners (24.12.2026).
   node tools/dia/gacha-login-test.cjs [hub-root]   (braucht playwright, rund 15 s)
   Vorher stand dort Pity 0 und 0 Tickets, während der Pull-Planer auf derselben Seite Pity 56 und 36 Tickets aus dem Login zeigte: 14.850 statt 2.130 Diamanten für dieselbe
   Karte. Geprüft wird: Beide Rechner zeigen dieselben Zahlen; eigene Eingaben gelten bis zum nächsten Login; ein leer gemachtes Feld bekommt beim Verlassen wieder die
   bekannte Zahl und lässt sich vorher in Ruhe ausfüllen; die Züge bis zum Ende stimmen mit dem gemeinsamen Kern überein; alles in fünf Sprachen und am Handy.
   Dazu die beiden Diagramme: Am Handy war ihre Schrift 5 Pixel hoch, weil sie immer 1.000 breit gezeichnet und dann verkleinert wurden */
'use strict';
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), KERN = require(path.join(ROOT, 'wiki/lib/diacore.js')), w = {}; w.window = w; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'wiki/lib/release.js'), 'utf8'), w);
const TY = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TY[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
let bad = 0; const ok = (c, t, x) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t + (c || x === undefined ? '' : ': ' + (typeof x === 'string' ? x : JSON.stringify(x)))); };

// Ein laufender und ein kommender eigener SP-Banner, dazu Karten ohne Banner. Die Uhr steht zwei Tage nach dem Start des laufenden, der Login war gestern
const DAY = 864e5, own = w.HFH_REL.gl.filter(b => b.e && b.c.length === 1 && b.kind === 'SP').map(b => ({ id: b.c[0], s: Date.parse(b.s + 'Z'), e: Date.parse(b.e + 'Z') })).sort((a, b) => a.s - b.s), LAEUFT = own[own.length - 2], KOMMT = own[own.length - 1];
const NOW = LAEUFT.s + 2 * DAY < KOMMT.s ? LAEUFT.s + 2 * DAY : KOMMT.s - 36e5, OHNE = w.HFH_REL.chars.filter(c => c.r === 'SP' && c.gl).map(c => c.id).find(id => !w.HFH_REL.gl.some(b => b.c.includes(id) && Date.parse(b.e + 'Z') > NOW)), UR = w.HFH_REL.chars.find(c => c.r === 'UR').id, SSR = 1101;
const RES = { diamonds: 8200, spTickets: 31, ultraTickets: 4, recruitTickets: 17, memoryTickets: 22, coffeeVouchers: 45, bananaVouchers: 5, coffeeMilk: 1, bananaMilk: 2, pity: 56, ultraPity: 12 }, LOGIN = { t: NOW - DAY, res: RES };

(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const BASE = `http://127.0.0.1:${srv.address().port}/wiki/`, b = await chromium.launch();
  const fertig = p => p.waitForFunction(() => window.HFHDiaEv && window.HFHDiaStand && document.querySelector('#gStats .stat, #gOut .result'));
  const open = async (store = {}, { lang = 'de', handy = false, zeit = NOW } = {}) => {
    const c = await b.newContext({ viewport: handy ? { width: 390, height: 844 } : { width: 1280, height: 800 }, isMobile: handy, hasTouch: handy, serviceWorkers: 'block', timezoneId: 'Europe/Berlin' }), p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); p.setDefaultTimeout(15000);
    await p.clock.setFixedTime(zeit); await c.addInitScript(([s, l]) => { if (localStorage.getItem('hfhtools:lang')) return; localStorage.setItem('hfh:lang', l === 'de' ? 'de' : 'en'); localStorage.setItem('hfhtools:lang', l); localStorage.setItem('hfh-tools-diamanten-v1-tut', '1'); for (const k in s) localStorage.setItem(k, JSON.stringify(s[k])); }, [store, lang]);
    await p.goto(`${BASE}?lang=${lang}#gacha`, { waitUntil: 'load' }); await fertig(p); await p.waitForTimeout(300); return p; };
  const karte = (p, id) => p.evaluate(i => { const s = document.getElementById('gCard'); s.value = i; s.dispatchEvent(new Event('change')); }, id);
  const felder = p => p.evaluate(() => Object.fromEntries(['gPity', 'gTickets', 'gDia', 'gMilk', 'gVouch'].map(i => [i, document.getElementById(i).value])));
  const text = (p, id) => p.evaluate(i => document.getElementById(i).innerText.replace(/\s+/g, ' ').trim(), id), zu = p => p.context().close();
  const js = JSON.stringify, tests = [];
  // Höhe der kleinsten Schrift im Diagramm (Zeilenhöhe) und ob alles hineinpasst
  const diagramm = (p, id) => p.evaluate(i => { const e = document.getElementById(i), k = e.getBoundingClientRect(), t = [...e.querySelectorAll('text')].map(x => x.getBoundingClientRect()); return { breite: Math.round(k.width), schrift: Math.round(Math.min(...t.map(r => r.height))), raus: t.filter(r => r.left < k.left - 1 || r.right > k.right + 1).length }; }, id);
  const lesbar = m => m.schrift >= 11 && !m.raus;

  tests.push(async () => { // ohne Login: Nullen wie bisher, die Diamanten aus dem Diamanten-Rechner, und nur Ansehen speichert nichts
    const p = await open(), f = await felder(p), d = await p.evaluate(() => HFHDia.state().cur);
    ok(js([f.gPity, f.gTickets, f.gMilk, f.gVouch]) === js(['0', '0', '0', '0']) && +f.gDia === d, 'ohne Login: Pity, Tickets, Milch und Gutscheine 0, Diamanten aus dem Diamanten-Rechner', f);
    ok(/^Was du nicht selbst einträgst, .*Pull-Planer\.$/.test(await text(p, 'gDiaNote')), 'ohne Login: Der Hinweis nennt keinen Login', await text(p, 'gDiaNote'));
    ok(await p.evaluate(() => Object.keys(localStorage).filter(k => /gacha/.test(k)).join()) === '', 'Ansehen allein speichert nichts'); ok(!p.errs.length, 'ohne Login: keine Fehler', p.errs[0]); await zu(p); });

  tests.push(async () => { // mit Login: dieselben Zahlen wie im Pull-Planer
    const { recruitTickets, ...ohne } = RES, p = await open({ 'hfh:konto:res': { t: LOGIN.t, res: ohne, vor: { recruitTickets: [recruitTickets, LOGIN.t - DAY] } } }); await karte(p, LAEUFT.id); const sp = await felder(p); await karte(p, UR); const ur = await felder(p); await karte(p, SSR); const ssr = await felder(p); await karte(p, LAEUFT.id);
    await p.evaluate(() => { location.hash = '#diamanten'; }); await p.click('#diaNav [data-view=pull]'); await p.waitForSelector('#ppPanel [data-pp="vc"]', { state: 'attached' });
    const kachel = await p.evaluate(() => { const v = k => +document.querySelector(`#ppTiles [data-pp="${k}"], #ppPanel [data-pp="${k}"]`).value; return { sp: [v('pity'), v('tix'), v('vc')], ur: [v('pityU'), v('tixU'), v('vb')] }; }); await p.evaluate(() => { location.hash = '#gacha'; }); await p.waitForTimeout(200);
    ok(js([sp.gPity, sp.gTickets, sp.gVouch].map(Number)) === js(kachel.sp) && kachel.sp[0] === 56 && kachel.sp[1] >= 31, `SP: Pity, Tickets und Gutscheine wie im Pull-Planer (${kachel.sp.join(', ')})`, [sp, kachel]);
    ok(js([ur.gPity, ur.gTickets, ur.gVouch].map(Number)) === js(kachel.ur) && kachel.ur[0] === 12, `UR: ebenso (${kachel.ur.join(', ')})`, [ur, kachel]);
    ok(sp.gMilk === '1' && ur.gMilk === '2' && ssr.gTickets === '17' && ssr.gPity === '0', 'Milch aus dem Login, SSR-Tickets aus dem Login davor (im letzten fehlten sie), für SSR keine fremde Pity', [sp, ur, ssr]);
    ok((await text(p, 'gDiaNote')).includes('(dein Login vom ' + new Date(LOGIN.t).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Berlin' }) + ')'), 'der Hinweis nennt den Tag des Logins', await text(p, 'gDiaNote'));
    // dieselbe Rechnung wie von Hand eingetragen
    const auto = await text(p, 'gOut'), h = await open(); await karte(h, LAEUFT.id); for (const k in sp) await h.fill('#' + k, sp[k]); ok(auto === await text(h, 'gOut'), 'das Ergebnis ist dasselbe wie mit denselben Zahlen von Hand', [auto, await text(h, 'gOut')]); await zu(h);
    ok(!p.errs.length, 'mit Login: keine Fehler', p.errs[0]); await zu(p); });

  tests.push(async () => { // eigene Eingaben: gelten nach dem Neuladen, bis ein neuer Login kommt, auch aus einem zweiten Fenster
    const p = await open({ 'hfh:konto:res': LOGIN }); await karte(p, LAEUFT.id); await p.fill('#gPity', '100'); await p.fill('#gDia', '500'); await p.reload(); await fertig(p); let f = await felder(p);
    ok(f.gPity === '100' && f.gDia === '500' && f.gVouch === '45', 'eigene Eingaben stehen nach dem Neuladen noch da, der Rest kommt weiter aus dem Login', f);
    const q = await p.context().newPage(); await q.clock.setFixedTime(NOW); await q.goto(BASE + '#codes'); await q.evaluate(r => localStorage.setItem('hfh:konto:res', r), js({ t: NOW - 6e4, res: { ...RES, diamonds: 9999, pity: 3 } }));
    await p.waitForFunction(() => document.getElementById('gPity').value === '3', null, { timeout: 5000 }).catch(() => {}); f = await felder(p); ok(f.gPity === '3' && +f.gDia >= 9999, 'ein neuer Login ersetzt sie, sofort auch im offenen Fenster', f);
    await q.evaluate(() => { const P = JSON.parse(localStorage.getItem('hfh-pullplan-v1') || '{"v":2}'), k = JSON.parse(localStorage.getItem('hfh:konto:res')); localStorage.setItem('hfh-pullplan-v1', JSON.stringify(Object.assign(P, { pity: 41, kontoT: k.t }))); });
    await p.waitForFunction(() => document.getElementById('gPity').value === '41', null, { timeout: 5000 }).catch(() => {}); f = await felder(p); ok(f.gPity === '41', 'eine Pity, die im Pull-Planer eingetragen wird, gilt auch hier', f);
    // Feld verlassen, in dem am Ende dasselbe steht wie vorher: Der Browser meldet dann keine Änderung
    await p.bringToFront(); await p.click('#gPity'); await p.keyboard.press('End'); await p.keyboard.type('7'); await p.keyboard.press('Backspace'); await p.click('#gSearch'); await q.evaluate(r => localStorage.setItem('hfh:konto:res', r), js({ t: NOW - 3e4, res: { ...RES, pity: 5 } }));
    await p.waitForFunction(() => document.getElementById('gPity').value === '5', null, { timeout: 5000 }).catch(() => {}); f = await felder(p); ok(f.gPity === '5', 'danach zeigt ein verlassenes Feld wieder die Zahl des nächsten Logins', f); await zu(p); });

  tests.push(async () => { // zwei Logins hintereinander, dem zweiten fehlen Zahlen: Es gilt der erste, nicht das, was davor eingetragen war
    const p = await open({ 'hfh:konto:res': LOGIN }); await karte(p, LAEUFT.id); for (const [k, v] of [['gPity', '100'], ['gTickets', '77'], ['gMilk', '9'], ['gDia', '500']]) await p.fill('#' + k, v); const eins = { ...RES, pity: 3, spTickets: 40, coffeeMilk: 0, diamonds: 60000 }, t1 = NOW - 6e4, { memoryTickets, ...rest } = eins;
    await p.evaluate(r => localStorage.setItem('hfh:konto:res', r), js({ t: t1, res: eins })); await p.reload(); await fertig(p); const nach1 = await felder(p);
    await p.evaluate(r => localStorage.setItem('hfh:konto:res', r), js({ t: NOW - 3e4, res: { memoryTickets }, vor: Object.fromEntries(Object.entries(rest).map(([k, v]) => [k, [v, t1]])) })); await p.reload(); await fertig(p); const nach2 = await felder(p);
    ok(nach1.gPity === '3' && +nach1.gTickets >= 40 && +nach1.gTickets < 77 && nach1.gMilk === '0' && +nach1.gDia >= 60000, 'der erste Login ersetzt die eigenen Eingaben', nach1); ok(js(nach2) === js(nach1), 'der zweite, dem diese Zahlen fehlen, holt sie nicht zurück', [nach1, nach2]);
    // wer danach etwas einträgt, behält es: Der Login davor ist älter als die Eingabe
    await p.fill('#gPity', '12'); await p.reload(); await fertig(p); ok((await felder(p)).gPity === '12', 'eine Eingabe von danach bleibt', await felder(p)); await zu(p); });

  tests.push(async () => { // Feld leer machen und neu schreiben
    const p = await open({ 'hfh:konto:res': LOGIN }); await karte(p, LAEUFT.id); await p.click('#gPity'); await p.keyboard.press('Control+A'); await p.keyboard.press('Backspace'); await p.waitForTimeout(150); const leer = await p.inputValue('#gPity'); await p.evaluate(() => HFHGacha.refresh()); const noch = await p.inputValue('#gPity');
    await p.keyboard.type('7'); const sieben = await p.inputValue('#gPity'), out7 = await text(p, 'gOut'); await p.keyboard.press('Backspace'); await p.click('#gSearch'); await p.waitForTimeout(150); const zurueck = await p.inputValue('#gPity');
    ok(js([leer, noch, sieben, zurueck]) === js(['', '', '7', '56']), 'leeres Feld bleibt beim Schreiben leer, nach dem Verlassen steht wieder die Zahl aus dem Login da', [leer, noch, sieben, zurueck]); ok(out7 !== await text(p, 'gOut'), 'und gerechnet wird mit ihr');
    await p.fill('#gPity', '0'); await p.click('#gSearch'); await p.reload(); await fertig(p); ok(await p.inputValue('#gPity') === '0', 'eine eingetragene 0 bleibt eine 0, auch nach dem Neuladen', await p.inputValue('#gPity')); await zu(p); });

  tests.push(async () => { // Stand der alten Fassung: was eingetragen ist, gilt bis zum nächsten Login; Nullen hieß dort „nichts eingetragen“
    const alt = { card: LAEUFT.id, copies: 1, tk: { sp: 0, ur: 0, ssr: 0 }, milk: { sp: 0, ur: 0, ssr: 0 }, vouch: { sp: 0, ur: 0, ssr: 0 }, pt: { sp: 77, ur: 0, ssr: 0 }, owned: 0, lost: false, dia: null, auto: false };
    const p = await open({ 'hfh:konto:res': LOGIN, 'hfh-tools-gacha-v1': alt }), f = await felder(p); ok(f.gPity === '77' && +f.gTickets >= 31 && f.gVouch === '45', 'alter Stand: die eingetragene Pity bleibt, leere Felder füllt der Login', f);
    await p.reload(); await fertig(p); const f2 = await felder(p); await p.evaluate(r => localStorage.setItem('hfh:konto:res', r), js({ t: NOW - 6e4, res: { ...RES, pity: 3 } })); await p.reload(); await fertig(p); const f3 = await felder(p);
    ok(f2.gPity === '77' && f3.gPity === '3', 'nur angesehen und dann neu eingeloggt: Der neue Login ersetzt sie', [f2.gPity, f3.gPity]); await zu(p); });

  tests.push(async () => { // Züge bis zum Ende: dieselbe Rechnung wie im gemeinsamen Kern
    const p = await open({ 'hfh:konto:res': { t: LOGIN.t, res: { ...RES, diamonds: 900, spTickets: 2, pity: 12 } } }), nf = v => v.toLocaleString('de-DE'), tag = t => new Date(t).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Berlin' });
    for (const [x, name] of [[LAEUFT, 'laufender Banner'], [KOMMT, 'kommender Banner']]) { await karte(p, x.id); const ein = await p.evaluate(() => HFHDiaEv.inp()), t = await text(p, 'gWhen'); let am; KERN.walk(ein, KERN.gameDay(x.e), (d, st) => { am = { dia: st.dia, sp: st.sp }; });
      const n = KERN.pull('sp', KERN.PULL_MAX, am.sp, am.dia).made, ch = KERN.odds('sp', KERN.pityDist('sp', 12), n).p[1], soll = ch > 1 - 1e-9 ? 'Das reicht sicher.' : `Das reicht in ${(Math.round(Math.min(.999, ch) * 1000) / 10).toLocaleString('de-DE')} % der Fälle.`;
      ok(t.startsWith(`Bis zum Ende des Banners (${tag(x.e)}) hast du mit deinen Einnahmen etwa ${nf(n)} Züge. ${soll}`), `${name}: ${n} Züge bis zum Ende, ${soll}`, t); }
    await karte(p, OHNE); ok(!/Ende des Banners/.test(await text(p, 'gWhen')) && /im Schnitt/.test(await text(p, 'gWhen')), 'Karte ohne Banner: nur, wann es reicht', await text(p, 'gWhen'));
    await karte(p, LAEUFT.id); await p.fill('#gDia', '90000'); ok(await text(p, 'gWhen') === 'Du hast jetzt schon genug, sogar für die Garantie.', 'reicht es schon für die Garantie, steht nur das da', await text(p, 'gWhen'));
    ok(!p.errs.length, 'Züge bis zum Ende: keine Fehler', p.errs[0]); await zu(p);
    // Vier Stunden vor dem Ende: In Berlin ist schon der nächste Tag, seine Belohnungen gibt es im Spiel aber erst, wenn der Banner weg ist
    const spaet = await open({ 'hfh:konto:res': { t: LAEUFT.e - 5 * 36e5, res: { ...RES, diamonds: 900, spTickets: 2, pity: 12 } } }, { zeit: LAEUFT.e - 4 * 36e5 }); await karte(spaet, LAEUFT.id); const z = await felder(spaet), zuege = KERN.pull('sp', KERN.PULL_MAX, +z.gTickets, +z.gDia).made;
    ok((await text(spaet, 'gWhen')).includes(`etwa ${nf(zuege)} Züge`), `kurz vor dem Ende: nur, was schon da ist (${zuege} Züge)`, [z, await text(spaet, 'gWhen')]); await zu(spaet); });

  tests.push(async () => { // fünf Sprachen, am Handy nichts zu breit, „läuft gerade“ ganz zu sehen
    const wort = { de: /Bis zum Ende.*Was du nicht/, en: /By the end of the banner.*pulls.*Anything you don't enter/, es: /Hasta el final del banner.*tiradas.*Lo que no indiques/, fr: /D'ici la fin de la bannière.*tirages.*Ce que tu n'indiques pas/, pt: /Até o fim do banner.*giros.*O que você não preencher/ };
    for (const lang of Object.keys(wort)) { const p = await open({ 'hfh:konto:res': { t: LOGIN.t, res: { ...RES, diamonds: 900, spTickets: 2, pity: 12 } } }, { lang, handy: true }); await karte(p, LAEUFT.id); const t = await text(p, 'gWhen') + ' ' + await text(p, 'gDiaNote');
      const m = await p.evaluate(() => { const l = document.querySelector('#gInfo td:last-child b').getBoundingClientRect(), k = document.querySelector('#gInfo .tablewrap').getBoundingClientRect(); return { breit: document.documentElement.scrollWidth, frei: Math.round(k.right - l.right) }; });
      ok(wort[lang].test(t) && (lang === 'de' || !/Züge|Einnahmen|Banners \(/.test(t)) && !p.errs.length, `${lang}: beide Texte in dieser Sprache`, p.errs[0] || t); ok(m.breit <= 390 && m.frei >= 0, `${lang}: Handy, nichts zu breit und der Zustand des Banners ganz zu sehen`, m);
      const d = await diagramm(p, 'gChart'); ok(lesbar(d), `${lang}: Diagramm am Handy lesbar (${d.schrift} px)`, d); if (lang !== 'de') { await zu(p); continue; }
      // der Diamanten-Rechner ebenso, sein Diagramm ist am Handy zugeklappt; gedreht wird neu gezeichnet
      await p.evaluate(() => { location.hash = '#diamanten'; }); await p.waitForFunction(() => document.querySelector('#chart svg')); await p.evaluate(() => { const x = document.getElementById('chart').closest('details'); if (x) x.open = true; }); await p.waitForTimeout(200);
      const hoch = await diagramm(p, 'chart'); await p.setViewportSize({ width: 844, height: 390 }); await p.waitForFunction(() => +document.querySelector('#chart svg').getAttribute('viewBox').split(' ')[2] > 600, null, { timeout: 8000 }).catch(() => {}); const quer = await diagramm(p, 'chart'); ok(lesbar(hoch) && lesbar(quer) && quer.breite > hoch.breite && quer.schrift === hoch.schrift, 'Verlauf im Diamanten-Rechner: am Handy lesbar, hochkant und quer', [hoch, quer]); await zu(p); } });

  await Promise.all(tests.map(f => f().catch(e => ok(false, String(e.message || e).split('\n')[0])))); await b.close(); srv.close(); console.log(bad ? `${bad} Fehler` : 'Gacha-Rechner und Login: alles ok'); process.exitCode = bad ? 1 : 0;
})();
