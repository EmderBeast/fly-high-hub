// Verbindungsseite /client/link/ : am PC mit den Worten des HFH Client, in der Android-App mit den Worten der App, beides
// auf Deutsch und Englisch. Jeder Zustand (kein Netz, nicht angemeldet, Code passt, Code abgelaufen, ohne Code geöffnet)
// sagt, was los ist, und hat höchstens eine Hauptaktion. Ohne Server: /api wird hier beantwortet.
//   node tools/client/link-test.cjs [Ordner für Bilder]
'use strict';
const { chromium } = require('playwright'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..'), SHOTS = process.argv[2] || '';
const APP = 'Mozilla/5.0 (Linux; Android 16; Handy; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0.0.0 Mobile Safari/537.36 FlyHighHubApp/2.6.4';
const LINK = '/client/link/?code=ABCD-2345&k=' + 'f'.repeat(24);

(async () => {
  const b = await chromium.launch(process.env.HFH_CHROME ? { channel: 'chrome' } : {});
  const errors = [];
  let n = 0;
  /** eine frische Seite: app/pc, Sprache, wer angemeldet ist, was approve antwortet */
  async function open({ app = false, lang = 'de', hub, user = { id: 'd1', name: 'Demo' }, me, approve = 200, devices = [], url = LINK, revoke = 200, after }) {
    const c = await b.newContext({ locale: lang === 'de' ? 'de-DE' : 'en-US', serviceWorkers: 'block', deviceScaleFactor: 2,
      viewport: app ? { width: 360, height: 700 } : { width: 900, height: 760 }, hasTouch: app, ...(app ? { userAgent: APP } : {}) });
    const p = await c.newPage(), sent = [];
    let tried = 0;
    p.setDefaultTimeout(5000);
    p.on('pageerror', e => errors.push(e.message));
    if (hub) await p.addInitScript(l => localStorage.setItem('hfh:lang', l), hub);
    await p.route('**/*', r => {
      const u = new URL(r.request().url()), s = u.pathname;
      if (u.hostname !== 'hub.test') return r.abort();
      if (s === '/api/acct/me') return me ? me(r) : r.fulfill({ json: { on: true, user } });
      if (s === '/api/client/devices') return r.fulfill({ json: { devices: tried && after ? after : devices } });
      if (s === '/api/client/devices/revoke') { sent.push(r.request().postDataJSON()); return r.fulfill({ status: revoke, json: {} }); }
      if (s === '/api/client/link/approve') { sent.push(r.request().postDataJSON()); tried++; return approve ? r.fulfill({ status: approve, json: {} }) : r.abort(); }
      const f = path.join(ROOT, s.endsWith('/') ? s + 'index.html' : s);
      return fs.existsSync(f) ? r.fulfill({ path: f }) : r.fulfill({ status: 404, body: '' });
    });
    await p.goto('http://hub.test' + url);
    await p.waitForFunction(() => document.querySelector('#load').hidden);
    return { p, sent, text: () => p.locator('main').innerText(), close: () => c.close() };
  }
  /** höchstens eine Hauptaktion, nichts steht über den Rand, am Handy ist alles Klickbare groß genug */
  async function look(x, name) {
    const r = await x.p.evaluate(() => {
      const seen = e => e.getClientRects().length > 0;
      const tap = [...document.querySelectorAll('main a, main button')].filter(seen);
      return { main: [...document.querySelectorAll('main .h-btn.main')].filter(seen).length, wide: document.documentElement.scrollWidth > innerWidth,
        low: innerWidth < 500 ? tap.filter(e => e.getBoundingClientRect().height < 43.5).map(e => e.textContent) : [] };
    });
    assert.ok(r.main <= 1, name + ': mehr als eine Hauptaktion');
    assert.ok(!r.wide, name + ': steht über den Rand');
    assert.deepEqual(r.low, [], name + ': zu klein zum Antippen');
    if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await x.p.screenshot({ path: path.join(SHOTS, `link-${String(++n).padStart(2, '0')}-${name}.png`) }); }
  }

  const PC = /HFH Client|\bPC\b|Rechner/, DE = /\b(und|dein|deine|der|nicht)\b/i, EN = /\b(and|your|the|not)\b/i;
  for (const lang of ['de', 'en']) {
    const own = lang === 'de' ? DE : EN, other = lang === 'de' ? EN : DE;
    // ---- in der App: kein Wort vom PC, die Sprache des Handys, auch wenn der Hub noch auf Englisch steht
    let x = await open({ app: true, lang, hub: 'en' });
    let t = await x.text();
    assert.ok(!PC.test(t), 'App: spricht vom PC-Client: ' + t);
    assert.ok(own.test(t) && !other.test(t), 'App: falsche Sprache: ' + t);
    assert.equal(await x.p.getAttribute('html', 'lang'), lang);
    assert.match(t, /ABCD-2345/, 'der Code zum Vergleichen');
    assert.match(t, /Demo/, 'das Hub-Konto, das verbunden wird');
    assert.ok(!x.p.url().includes('k='), 'der Schlüssel steht nicht mehr in der Adresse');
    await look(x, `app-${lang}-bestaetigen`);
    await x.p.getByRole('button', { name: lang === 'de' ? 'Verbinden' : 'Connect', exact: true }).click();
    await x.p.waitForSelector('#done:not([hidden])');
    assert.deepEqual(x.sent, [{ code: 'ABCD-2345', k: 'f'.repeat(24) }]);
    t = await x.text();
    assert.ok(!PC.test(t) && !/schließen|close/i.test(t), 'App: eine Seite in der App lässt sich nicht schließen: ' + t);
    await look(x, `app-${lang}-fertig`);
    await x.close();

    x = await open({ app: true, lang, user: null });
    assert.ok(!PC.test(await x.text()));
    assert.match(await x.p.getAttribute('#loginBtn', 'href'), /^\/api\/acct\/login\?back=%2Fclient%2Flink%2F%3Fcode%3DABCD-2345$/);
    await look(x, `app-${lang}-anmelden`);
    await x.close();

    // ---- Code abgelaufen: sagt, wo es einen neuen gibt, und bietet den alten nicht noch einmal an
    x = await open({ app: true, lang, approve: 404 });
    await x.p.click('#approve');
    await x.p.waitForSelector('#msg:not([hidden])');
    assert.match(await x.text(), lang === 'de' ? /Mit Hub-Konto verbinden/ : /Hub account/);
    assert.ok(await x.p.isHidden('#approve'), 'der Knopf zum abgelaufenen Code ist weg');
    await look(x, `app-${lang}-abgelaufen`);
    await x.close();

    // ---- ohne Code geöffnet, oder mit kopierter Adresse (der Schlüssel fehlt, der Hub lehnt immer ab): kein Knopf, der nur scheitern kann
    x = await open({ app: true, lang, url: '/client/link/' });
    assert.ok(await x.p.isHidden('#approve'));
    assert.ok(!PC.test(await x.text()));
    await look(x, `app-${lang}-ohne-code`);
    await x.close();
    x = await open({ lang, url: '/client/link/?code=ABCD-2345' });
    assert.ok(await x.p.isHidden('#approve'));
    t = await x.p.locator('#msg').innerText();
    assert.match(t, lang === 'de' ? /kopiert/ : /copied/, 'sagt, warum es mit dieser Adresse nicht geht: ' + t);
    assert.ok(!/fehlt|missing/.test(t), 'der Code steht doch in der Adresse: ' + t);
    await look(x, `pc-${lang}-kopierte-adresse`);
    await x.close();

    // ---- am PC: die Worte des Client
    x = await open({ lang, devices: [{ id: 7, label: 'HFH Client', seen: Date.now() }, { id: 8, label: 'Fly High Hub (Android)', seen: null }] });
    t = await x.text();
    assert.match(t, /HFH Client/);
    assert.ok(own.test(t) && !other.test(t.replace(/Fly High Hub \(Android\)/g, '')), 'PC: falsche Sprache: ' + t);
    await x.p.waitForSelector('#devs:not([hidden])');
    await look(x, `pc-${lang}-bestaetigen`);
    await x.p.locator('#devList li').first().getByRole('button').click();
    await x.p.waitForFunction(() => document.querySelectorAll('#devList li').length === 1);
    assert.deepEqual(x.sent, [{ id: 7 }]);
    await x.close();
  }

  // ---- die im Hub gewählte Sprache gilt am PC vor der des Browsers
  let x = await open({ lang: 'en', hub: 'de' });
  assert.equal(await x.p.getAttribute('html', 'lang'), 'de');
  await x.close();

  // ---- kein Netz: sagt es und bietet „nochmal“ an, danach geht es weiter
  let off = true;
  x = await open({ me: r => off ? r.abort() : r.fulfill({ json: { on: true, user: { id: 'd1', name: 'Demo' } } }) });
  assert.match(await x.p.locator('#off').innerText(), /Verbindung/);
  await look(x, 'pc-de-kein-netz');
  off = false;
  await x.p.locator('#off button').click();
  await x.p.waitForSelector('#confirm:not([hidden])');
  await x.close();

  // ---- keine Antwort auf „Verbinden“ und kein neues Gerät: verspricht nichts, der Knopf bleibt
  x = await open({ approve: 0 });
  await x.p.click('#approve');
  await x.p.waitForSelector('#msg:not([hidden])', { timeout: 12000 });
  assert.ok(await x.p.isEnabled('#approve'));
  await x.close();

  // ---- die Antwort ging verloren (oder der zweite Versuch heißt „abgelaufen“), das Gerät ist aber da: verbunden
  for (const approve of [0, 404]) {
    x = await open({ app: true, approve, devices: [{ id: 3, label: 'HFH Client' }], after: [{ id: 3, label: 'HFH Client' }, { id: 9, label: 'Fly High Hub (Android)' }] });
    await x.p.click('#approve');
    await x.p.waitForSelector('#done:not([hidden])', { timeout: 12000 });
    await x.close();
  }

  // ---- am PC steht, was andere Spieler sehen: der Client veröffentlicht mehr als Rahmen, Titel und Avatar
  x = await open({});
  assert.match(await x.text(), /Spielername[\s\S]*Abzeichen/);
  await x.close();

  // ---- Trennen ging nicht: das Gerät bleibt in der Liste und die Seite sagt es
  x = await open({ devices: [{ id: 7, label: 'HFH Client', seen: Date.now() }], revoke: 500 });
  await x.p.locator('#devList li').first().getByRole('button').click();
  await x.p.waitForSelector('#devMsg:not([hidden])');
  assert.equal(await x.p.locator('#devList li').count(), 1);
  await x.close();

  assert.deepEqual(errors, []);
  await b.close();
  console.log('ok: Verbindungsseite in App und am PC, Deutsch und Englisch, alle Zustände');
})().catch(e => { console.error('FAIL ' + (e.stack || e)); process.exit(1); });
