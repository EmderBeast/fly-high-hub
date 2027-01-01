#!/usr/bin/env node
/* Seite "Welche SP soll ich nehmen?" im echten Browser (23.12.2026). node tools/me/pick-seite-test.cjs [hub-root]   (braucht playwright, rund 20 s)
   Geprüft wird:
   - ohne Karten: beide Antworten (Club Contest und Peak) stehen da, dazu der Hinweis und genau EIN gefüllter Hauptknopf
   - Antippen einer Karte trägt sie in "Meine Karten" (hfh:own) ein, andere Einträge bleiben, die Antwort rechnet neu und die Seite springt nicht
   - Kopien aus dem CC-Konto stehen als Resonanz am Bild; hier eingetragene Kopien ändern die Rechnung; bei Korai (Winter Sports) fragt die Seite gleich danach
   - eine Karte, die im CC-Simulator in "Mein Account" steht, lässt sich hier abwählen und mit demselben Tipp wieder anwählen; beides gilt auch dort (hfh:own.off)
   - alle Karten des Banners stehen in der Reihenfolge des Global-Release-Plans; Banner vorbei: alle SP, ohne Restzeit; Messdaten fehlen: verständlicher Satz
   - nichts ist breiter als der Bildschirm, Schrift ab 12 px, am Handy sind alle Knöpfe mindestens 40 px hoch, Deutsch und Englisch haben gleich viele Bausteine
   - Hirugami (Winter Sports) steht erst vorn, wenn Korai Hoshiumi (Winter Sports) auf R4 ist; sonst sagt die Seite, was fehlt
   - die Wege hierher: Kurzadressen, Knopf beim Auswahl-Banner unter "Banner-Wert" */
'use strict';
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
let zusatz = '';   // wird an me/data.js angehängt: Messung fehlt, ein späteres Banner
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' });
  if (zusatz && p === '/me/data.js') return r.end(fs.readFileSync(f, 'utf8') + zusatz); fs.createReadStream(f).pipe(r);
});
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t); };
const KORAI = 5701, HIRU = 5702, FREI = 5201, UR = 2605;

(async () => {
  await new Promise(done => server.listen(0, '127.0.0.1', done)); const BASE = `http://127.0.0.1:${server.address().port}`, b = await chromium.launch();
  const open = async ({ w = 1280, h = 720, handy, lang = 'de', ls = {}, now = '2026-12-23T14:00:00Z', hash = 'me/pick' } = {}) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, isMobile: !!handy, hasTouch: !!handy, locale: 'en-US', serviceWorkers: 'block' });
    await c.clock.setFixedTime(new Date(now));   // fester Tag, sonst hinge der Test am Kalender
    const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e.message || e)));
    await p.addInitScript(o => { for (const k in o) if (localStorage.getItem(k) === null) localStorage.setItem(k, o[k]); }, Object.assign({ 'hfh:lang': lang }, ls));
    await p.goto(BASE + '/index.html#' + hash); let f; for (let i = 0; i < 100 && !f; i++) { f = p.frames().find(x => x.url().includes('/me/')); await p.waitForTimeout(100); }
    await f.waitForSelector('#pg-pick h1, #pg-banners h1', { timeout: 20000 }); await p.waitForTimeout(300); return { p, f, c };
  };
  const stand = f => f.evaluate(() => { const $$ = s => [...document.querySelectorAll('#pg-pick ' + s)]; return {
    boxen: $$('.pk-box').map(e => e.querySelector('.pk-name') && e.querySelector('.pk-name').textContent), pri: $$('.btn.pri').filter(e => e.offsetParent).map(e => e.textContent.trim()), karten: $$('[data-pk]').map(e => +e.dataset.pk), da: $$('[data-pk][aria-pressed="true"]').map(e => +e.dataset.pk),
    marken: Object.fromEntries($$('[data-pk] i').map(e => [e.closest('[data-pk]').dataset.pk, e.textContent])), win: $$('.pk-card.win').map(e => +e.dataset.pk), pill: $$('.hero .pill').map(e => e.textContent), text: document.querySelector('#pg-pick').textContent.replace(/\s+/g, ' '), own: JSON.parse(localStorage.getItem('hfh:own') || 'null') }; });

  { // Memory-Auswahl: Umschalter, Link, Antippen, zurück zur SP-Karte
    const { p, f, c } = await open({ hash: 'me/pick/memory', w: 390, h: 844, handy: 1 }); await f.waitForSelector('[data-pkmem]', { timeout: 20000 });
    const t = () => f.evaluate(() => document.querySelector('#pg-pick').textContent.replace(/\s+/g, ' '));
    ok(/Welche Memory soll ich nehmen\?/.test(await t()) && (await f.$$('#pg-pick .pk-box')).length === 2 && (await f.$$('[data-pkmem]')).length === 27, 'Link #me/pick/memory: zwei Antworten und 27 Memorys');
    const m = await f.evaluate(() => +document.querySelector('[data-pkmem]').dataset.pkmem), tier = () => f.evaluate(id => (document.querySelector(`[data-pkmem="${id}"] i`) || {}).textContent || '', m);
    for (const soll of ['T1', 'T5', '']) { await f.click(`[data-pkmem="${m}"]`); ok(await tier() === soll, `antippen: ${soll || 'nicht vorhanden'}`); }
    ok(await f.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'nichts ist breiter als der Bildschirm');
    await f.click('[data-pkart="sp"]'); await f.waitForSelector('[data-pk]'); ok((await f.$$('[data-pk]')).length === 27 && !/hfh.*memory/.test(p.url()) && !p.url().endsWith('/memory'), 'zurück auf SP-Karte, auch in der Adresse');
    ok(!p.errs.length, 'keine JavaScript-Fehler' + (p.errs.length ? ': ' + p.errs[0] : '')); await c.close();
  }
  { // ohne Karten
    const { p, f, c } = await open(); let s = await stand(f); const order = await f.evaluate(() => window.HFHME.rel.order);
    ok(s.boxen.length === 2 && s.boxen.every(Boolean), `ohne Karten: zwei Antworten (${s.boxen.join(' / ')})`);
    ok(s.pri.length === 1 && /antippen/.test(s.pri[0]), `ohne Karten: genau ein gefüllter Knopf (${s.pri.join(' | ')})`);
    ok(s.karten.length === 27 && s.karten.every((id, i) => !i || order.indexOf(id) > order.indexOf(s.karten[i - 1])), `${s.karten.length} Karten in der Reihenfolge des Release-Plans`);
    ok(s.pill[0] === 'noch 28 Tage' && /Beim 200\. Zug/.test(s.text), `Restzeit und Stufe stehen da (${s.pill[0]})`);
    ok(await f.evaluate(() => [...document.querySelectorAll('#pg-pick details')].every(d => !d.open)), 'Erklärung ist eingeklappt');
    await f.click('[data-pkno]'); s = await stand(f); ok(!/Noch ohne deine Karten/.test(s.text) && s.pri.length === 1 && /Diamanten/.test(s.pri[0]), 'keine SP: Hinweis weg, Hauptknopf ist jetzt der Pull-Planer');
    ok(!p.errs.length, 'keine JavaScript-Fehler' + (p.errs.length ? ': ' + p.errs[0] : '')); await c.close();
  }
  { // antippen: gleiche Liste wie "Meine Karten", andere Einträge bleiben
    const { p, f, c } = await open({ ls: { 'hfh:own': JSON.stringify({ v: 1, t: 1, chars: [UR], extra: 'x' }) } }); const lage = () => f.evaluate(id => document.querySelector(`[data-pk="${id}"]`).getBoundingClientRect().top, HIRU);
    await f.evaluate(id => document.querySelector(`[data-pk="${id}"]`).scrollIntoView({ block: 'center' }), HIRU); const vor = await lage(); await f.click(`[data-pk="${HIRU}"]`); let s = await stand(f);
    ok(JSON.stringify(s.own.chars) === JSON.stringify([UR, HIRU]) && s.own.extra === 'x' && s.own.v === 1 && s.own.t > 1, `antippen trägt ein, der Rest bleibt (${JSON.stringify(s.own)})`);
    ok(s.da.join() === String(HIRU) && s.marken[HIRU] === 'R1', 'ohne Angabe gilt eine Kopie (R1)'); ok(Math.abs(await lage() - vor) < 2, 'die Seite springt beim Antippen nicht');
    ok(await f.evaluate(id => document.activeElement && document.activeElement.dataset.pk === String(id), HIRU), 'der Fokus bleibt auf der Karte');
    await f.click(`[data-pk="${HIRU}"]`); s = await stand(f); ok(JSON.stringify(s.own.chars) === JSON.stringify([UR]) && !s.da.length, 'noch einmal antippen nimmt sie wieder heraus');
    ok(!s.own.off.length, 'ein Fehltipp hinterlässt nichts: Sie gilt nicht als abgewählt'); await f.click(`[data-pk="${HIRU}"]`); s = await stand(f); ok(s.own.chars.includes(HIRU) && !s.own.off.length, 'wieder angetippt gilt sie wieder'); ok(!p.errs.length, 'keine JavaScript-Fehler'); await c.close();
  }
  { // Korai Hoshiumi (Winter Sports) angetippt: An seinen Kopien hängt die Antwort, also fragt die Seite sofort danach
    const { p, f, c } = await open({ w: 390, h: 844, handy: 1 }); await f.click(`[data-pk="${KORAI}"]`); let s = await stand(f); const q = `.pk-frage [data-pkc="${KORAI}"]`, oben = () => f.evaluate(id => document.querySelector(`[data-pk="${id}"]`).getBoundingClientRect().top, KORAI);
    ok(s.marken[KORAI] === 'R1' && await f.isVisible(q) && /Wie viele Kopien von Korai WS hast du\?/.test(s.text), 'Korai angetippt: Die Frage nach den Kopien steht direkt darunter, bis dahin gilt eine Kopie'); const vor = await oben(), erst = s.boxen[0];
    await f.selectOption(q, '7'); s = await stand(f); ok(s.marken[KORAI] === 'R4' && !await f.$(q) && /Hirugami/.test(s.boxen[0]) && !/Hirugami/.test(erst), `7 Kopien gewählt: R4, die Frage ist weg, die Antwort wechselt (${erst} → ${s.boxen[0]})`); ok(Math.abs(await oben() - vor) < 2, 'die Seite springt dabei nicht');
    ok(!p.errs.length, 'keine JavaScript-Fehler'); await c.close();
  }
  { // Konto aus dem CC-Simulator: Skill-Stufen, Kopien ändern, abwählen und zurück
    const roster = { [KORAI]: { id: KORAI, skill: { S1: 2, S2: 1, S3: 1, S4: 5 } } }, prof = JSON.stringify({ mine: { own: { chars: [KORAI, UR] }, roster } });
    const { p, f, c } = await open({ ls: { 'hfh-cc-sim-v1:profiles': prof } }); let s = await stand(f);
    ok(s.marken[KORAI] === 'R3', `Skill-Summe 9 aus dem Konto steht als R3 am Bild (${s.marken[KORAI]})`); ok(/macht R4 voll/.test(s.text), 'Korai auf R3 mit halber Stufe: „deine Kopie macht R4 voll“');
    const hub = () => f.evaluate(() => { const o = JSON.parse(localStorage.getItem('hfh:own') || '{}'); return [(o.chars || []).join(), (o.off || []).join()].join('|'); });
    await f.click(`[data-pk="${KORAI}"]`); s = await stand(f); ok(!s.da.includes(KORAI) && await hub() === `|${KORAI}`, `eine Karte aus „Mein Account“ lässt sich abwählen und ist dann auch für den Simulator weg (${await hub()})`);
    await f.click(`[data-pk="${KORAI}"]`); s = await stand(f); ok(s.da.includes(KORAI) && s.marken[KORAI] === 'R3' && await hub() === `${KORAI}|`, 'noch ein Tipp: Sie ist wieder da, mit derselben Stufe');
    await f.evaluate(() => { document.querySelector('[data-pkd="kop"]').open = true; }); await f.selectOption(`[data-pkc="${KORAI}"]`, '1'); s = await stand(f);
    ok(s.marken[KORAI] === 'R1' && !/macht R4 voll/.test(s.text), 'Kopien auf 1 gestellt: R1, die Empfehlung rechnet neu'); ok(await f.evaluate(() => document.querySelector('[data-pkd="kop"]').open), 'die Kopien-Liste bleibt dabei offen');
    ok(!p.errs.length, 'keine JavaScript-Fehler'); await c.close();
  }
  { // Hirugami hängt im Club Contest an Korai R4
    const konto = s4 => ({ 'hfh-cc-sim-v1:profiles': JSON.stringify({ mine: { own: { chars: [KORAI] }, roster: { [KORAI]: { id: KORAI, skill: { S1: 2, S2: 2, S3: 1, S4: s4 } } } } }) }), satz = f => f.evaluate(() => document.querySelector('.pk-box').textContent);
    let x = await open({ ls: konto(5) }), s = await stand(x.f); ok(s.marken[KORAI] === 'R4' && /Hirugami/.test(s.boxen[0]) && !/Wirkt erst/.test(await satz(x.f)), `Korai auf R4: Hirugami steht im Club Contest vorn (${s.boxen[0]})`); await x.c.close();
    x = await open({ ls: konto(1) }); s = await stand(x.f); ok(s.marken[KORAI] === 'R2' && !/Hirugami/.test(s.boxen[0]), `Korai auf R2: jemand anderes steht vorn (${s.boxen[0]})`);
    await x.f.evaluate(() => { document.querySelector('[data-pkd="warum"]').open = true; }); ok(/Hirugami WS wirkt im Club Contest erst richtig neben Korai WS ab R4/.test((await stand(x.f)).text), 'die Erklärung sagt, dass Hirugami an Korai R4 hängt'); await x.c.close();
  }
  { // Banner vorbei, Banner kommt erst, Messdaten fehlen, ein späteres Banner
    let x = await open({ now: '2027-03-01T12:00:00Z' }), s = await stand(x.f); ok(!s.pill.length && /kein Auswahl-Banner/.test(s.text) && s.karten.length >= 27 && /Noch nicht gemessen:/.test(s.text), `Banner vorbei: ${s.karten.length} SP, keine Restzeit, nicht gemessene Karten heißen auch so`); await x.c.close();
    x = await open({ now: '2026-12-20T12:00:00Z', lang: 'en' }); s = await stand(x.f); ok(/next select banner/.test(s.text) && s.pill[0] === 'in 3 days', `Banner kommt erst: ${s.pill[0]}`); await x.c.close();
    zusatz = ';delete window.HFHME.pick;'; x = await open(); s = await stand(x.f); ok(/Messdaten konnten nicht geladen werden/.test(s.text) && s.pri.length === 1 && !x.p.errs.length, 'ohne Messdaten: ein verständlicher Satz statt einer kaputten Seite'); await x.c.close();
    zusatz = `;window.HFHME.rel.gl.push(['2027-05-01T06:00', '2027-05-15T05:59', 'SP-Auswahl', { de: 'Überragende Auswahlrekrutierung', en: 'Supreme Select Recruit' }, [${[HIRU, 5302, 5801].join()}]]);`; x = await open({ now: '2027-05-03T12:00:00Z' }); s = await stand(x.f); zusatz = '';
    ok(s.karten.length === 3 && s.pill[0] === 'noch 12 Tage' && s.boxen.every(Boolean) && !/200/.test(s.text), 'ein späteres Banner mit gleichem Namen: seine Karten, seine Restzeit, aber keine Zugzahl, die niemand geprüft hat'); await x.c.close();
  }
  { // Aussehen: Handy bis großer Monitor, alles aufgeklappt
    const zahl = {}, own = JSON.stringify({ v: 1, t: 1, chars: [KORAI, FREI, 5302, 5801] });
    for (const lang of ['de', 'en']) for (const [w, h, handy] of [[360, 740, 1], [390, 844, 1], [820, 1180, 1], [1280, 720], [2560, 1440]]) {
      const { f, c } = await open({ w, h, handy, lang, ls: { 'hfh:own': own } }); await f.evaluate(() => document.querySelectorAll('#pg-pick details').forEach(d => { d.open = true; }));
      const m = await f.evaluate(() => { const E = document.documentElement, sicht = e => e.offsetParent && e.getBoundingClientRect().width; const A = [...document.querySelectorAll('#pg-pick *')].filter(sicht);
        return { ueber: E.scrollWidth - E.clientWidth, klein: [...new Set(A.filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12).map(e => e.className || e.tagName))], niedrig: A.filter(e => e.matches('button, select, summary, a')).filter(e => e.getBoundingClientRect().height < 40).map(e => e.textContent.trim().slice(0, 30)), feld: A.filter(e => e.matches('select')).map(e => parseFloat(getComputedStyle(e).fontSize)), n: A.length, undef: /undefined|NaN|\bnull\b/.test(document.querySelector('#pg-pick').textContent) }; });
      ok(m.ueber <= 0 && !m.klein.length && !m.undef && (!handy || (!m.niedrig.length && (w > 760 || m.feld.every(v => v >= 16)))), `${w} × ${h} ${lang}: nichts zu breit, zu klein oder leer${m.ueber > 0 ? ' – ' + m.ueber + ' px zu breit' : ''}${m.klein.length ? ' – Schrift unter 12 px: ' + m.klein.join(', ') : ''}${handy && m.niedrig.length ? ' – zu niedrig: ' + m.niedrig.join(' | ') : ''}`);
      if (w === 390) zahl[lang] = m.n; await c.close();
    }
    ok(zahl.de === zahl.en, `Deutsch und Englisch zeigen gleich viel (${zahl.de} / ${zahl.en} Bausteine)`);
  }
  { // Wege zur Seite
    const { p, f, c } = await open({ hash: 'me/banners' }); const kn = await f.$('.ban [data-go="#me/pick"]'); ok(!!kn, 'Banner-Wert: Knopf „Welche der 27 SP soll ich nehmen?“ beim Auswahl-Banner');
    if (kn) { await kn.click(); await p.waitForFunction(() => location.hash === '#me/pick', null, { timeout: 8000 }).catch(() => 0); ok(await p.evaluate(() => location.hash) === '#me/pick', 'der Knopf öffnet die Seite'); } await c.close();
    for (const k of ['pick', 'which-sp', 'welche-sp']) { const x = await b.newContext({ serviceWorkers: 'block' }), q = await x.newPage(); await q.goto(`${BASE}/index.html#${k}`); await q.waitForFunction(() => location.hash === '#me/pick', null, { timeout: 8000 }).catch(() => 0); ok(await q.evaluate(() => location.hash) === '#me/pick', `Kurzadresse #${k}`); await x.close(); }
  }
  await b.close(); server.close(); console.log(bad ? `\n${bad} Fehler` : '\nAlles ok'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
