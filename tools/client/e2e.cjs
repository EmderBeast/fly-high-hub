// Ende-zu-Ende-Test des HFH-Client-Dienstes (functions/api/client + client/link/).
// Braucht einen laufenden `wrangler pages dev` mit Test-Discord, genau wie tools/acct/README.md beschreibt.
// Ablauf: Client holt Code → Browser meldet sich an und bestätigt → Client bekommt Token → veröffentlicht Kosmetik →
// ein zweiter (anonymer) Client sieht sie per lookup; Schutz: fremdes Konto kann dieselbe Spieler-ID nicht übernehmen.
// Aufruf: node tools/client/e2e.cjs [http://127.0.0.1:8788] [Ordner für Screenshots]
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:8788', SHOTS = process.argv[3] || '';
const fs = require('fs'), path = require('path');
let fails = 0;
const ok = (c, msg) => { console.log((c ? 'ok   ' : 'FAIL ') + msg); if (!c) fails++; };
const shot = async (p, name) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: path.join(SHOTS, name) }); } };
const api = async (m, p, body, tok) => {
  const r = await fetch(BASE + '/api/client/' + p, { method: m, headers: Object.assign({ 'content-type': 'application/json' }, tok ? { authorization: 'Bearer ' + tok } : {}), body: body ? JSON.stringify(body) : undefined });
  let j = null; try { j = await r.json(); } catch (e) {}
  return { s: r.status, j };
};
(async () => {
  ok((await api('GET', 'status')).j.login === true, 'status: Dienst an, Login an');
  const st = await api('POST', 'link/start');
  ok(st.s === 200 && /^[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(st.j.code) && st.j.url.startsWith(BASE + '/client/link/?') && new URL(st.j.url).searchParams.get('code') === st.j.code, 'link/start gibt Code + Seite ' + (st.j && st.j.code));
  ok((await api('POST', 'link/poll', { code: st.j.code, secret: st.j.secret })).j.status === 'pending', 'poll: noch offen');
  ok((await api('POST', 'link/poll', { code: st.j.code, secret: 'x'.repeat(32) })).s === 404, 'poll mit falschem Geheimnis abgelehnt');
  ok((await api('POST', 'link/approve', { code: st.j.code })).s === 403, 'approve ohne Browser-Herkunft abgelehnt');

  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 900, height: 760 } }), p = await c.newPage();
  const errs = []; p.on('pageerror', e => errs.push(String(e.message || e)));
  await p.goto(st.j.url); await p.waitForSelector('#login:not([hidden])'); await shot(p, '1-login.png');
  await Promise.all([p.waitForURL(/\/client\/link\/\?code=/), p.click('#loginBtn')]);
  await p.waitForSelector('#confirm:not([hidden])');
  ok(await p.inputValue('#code') === st.j.code, 'nach Login zurück auf der Seite, Code vorausgefüllt');
  ok((await p.textContent('#who')).includes('Emder Test'), 'Name des Hub-Kontos sichtbar'); await shot(p, '2-bestaetigen.png');
  await p.click('#approve'); await p.waitForSelector('#done:not([hidden])'); await p.waitForTimeout(500); await shot(p, '3-verbunden.png');

  const pl = await api('POST', 'link/poll', { code: st.j.code, secret: st.j.secret, label: 'Test-PC' });
  ok(pl.j.status === 'ok' && pl.j.token && pl.j.user.name === 'Emder Test', 'poll: Token + Nutzer');
  const tok = pl.j.token;
  ok((await api('POST', 'link/poll', { code: st.j.code, secret: st.j.secret })).s === 404, 'Code nur einmal einlösbar');

  const cos = { frame: 3101, title: 50012, avatar: 1101, name_color: '#f39a2b', badge: true, skins: { '3101': 'hair:#3a7bff' } };
  ok((await api('PUT', 'profile', { region: 'gl', game_uid: '123456789', name: 'Emder', cos }, tok)).s === 200, 'Kosmetik veröffentlicht');
  ok((await api('PUT', 'profile', { region: 'gl', game_uid: '123456789', name: 'Emder', cos: { name_color: 'red' } }, tok)).s === 400, 'falsche Namensfarbe abgelehnt');
  ok((await api('PUT', 'profile', { region: 'xx', game_uid: '1', cos: {} }, tok)).s === 400, 'falsche Region abgelehnt');
  ok((await api('PUT', 'profile', { region: 'gl', game_uid: '1', cos: { big: 'x'.repeat(5000) } }, tok)).s === 400, 'zu großer Wert abgelehnt');
  ok((await api('PUT', 'profile', { region: 'gl', game_uid: '1', cos: {} })).s === 401, 'ohne Token abgelehnt');
  const meR = await api('GET', 'me', null, tok);
  ok(meR.j.profiles.length === 1 && meR.j.profiles[0].cos.frame === 3101, 'me: eigenes Profil');

  const lk = await api('POST', 'lookup', { region: 'gl', uids: ['123456789', '555', 'abc'] });
  ok(lk.j.profiles['123456789'] && lk.j.profiles['123456789'].cos.name_color === '#f39a2b' && lk.j.profiles['123456789'].client === true && !lk.j.profiles['555'], 'lookup (ohne Login): Kosmetik + Client-Abzeichen sichtbar, Unbekannte fehlen');
  ok(!(await api('POST', 'lookup', { region: 'jp', uids: ['123456789'] })).j.profiles['123456789'], 'lookup: Regionen getrennt');

  // Konto-Mitschnitte je Instanz: zwei Instanzen, eine mit zwei Logins; groß genug für mehrere D1-Stücke
  const big = 'A'.repeat(2_100_000);
  const up = (uid, inst, t, extra) => api('PUT', 'konto', { region: 'gl', game_uid: uid, instance: inst, name: 'Emder', cap: { hfhcap: 1, t, msgs: Object.assign({ '0901': 'AAEC' }, extra || {}) } }, tok);
  ok((await up('123456789', 'WCYgarch', 1, { '1801': big })).s === 200, 'Mitschnitt 1 (2,1 MB, mehrere Stücke) hochgeladen');
  ok((await up('123456789', 'WCYgarch', 2)).s === 200, 'Mitschnitt 2 derselben Instanz');
  ok((await up('987654321', 'Dizzy', 3)).s === 200, 'Mitschnitt einer zweiten Instanz');
  ok((await api('PUT', 'konto', { region: 'gl', game_uid: '1', cap: { hfhcap: 1, msgs: { 'zz': 1 } } }, tok)).s === 400, 'kaputter Mitschnitt abgelehnt');
  ok((await api('PUT', 'konto', { region: 'gl', game_uid: '1', cap: { hfhcap: 1, msgs: {} } })).s === 401, 'Mitschnitt ohne Token abgelehnt');
  await p.goto(BASE + '/client/accounts/'); await p.waitForSelector('.acc');
  ok(await p.locator('.acc:not(#bot)').count() === 2, 'Seite: zwei Instanzen getrennt');
  ok((await p.textContent('#list')).includes('WCYgarch') && (await p.textContent('#list')).includes('Dizzy'), 'Seite: Instanznamen sichtbar');
  const wcy = () => p.locator('.acc', { hasText: 'WCYgarch' });
  ok((await wcy().locator('li').count()) === 2, 'Seite: zwei Logins unter WCYgarch'); await shot(p, '5-konten.png');
  const oldId = (await p.evaluate(() => fetch('/api/client/konten').then(r => r.json()))).caps.find(c => c.size > 2e6).id;
  const full = await p.evaluate(id => fetch('/api/client/konto?id=' + id).then(r => r.json()), oldId);
  ok(full.msgs['1801'].length === 2_100_000 && full.meta.instance === 'WCYgarch', 'großer Mitschnitt vollständig zurück');
  await Promise.all([p.waitForURL(/#cc\/inventory/), wcy().locator('.row .go').click()]);
  const ls = await p.evaluate(() => JSON.parse(localStorage.getItem('hfh:konto:active') || 'null'));
  ok(ls && ls.instance === 'WCYgarch', 'Laden in CC merkt die aktive Instanz');
  await p.goto(BASE + '/client/accounts/'); await p.waitForSelector('.acc');
  ok((await wcy().textContent()).includes('in CC / Peak now') && !(await p.locator('.acc', { hasText: 'Dizzy' }).textContent()).includes('in CC / Peak now'), 'nur aktive Instanz markiert');
  p.once('dialog', d => d.accept()); await wcy().locator('summary').click(); await wcy().locator('li .del').last().click(); await p.waitForTimeout(800);
  ok((await p.evaluate(() => fetch('/api/client/konten').then(r => r.json()))).caps.length === 2, 'Mitschnitt gelöscht');

  // Extras nur für Emder: läuft der Dienst mit CLIENT_ADMINS=<Test-Konto>, wird der ganze Weg geprüft, sonst die Sperre
  const ex = await api('GET', 'extras', null, tok);
  ok(ex.s === 200 && typeof ex.j.extras === 'boolean', 'extras: Antwort ' + JSON.stringify(ex.j));
  ok((await api('GET', 'extras')).s === 401, 'extras ohne Token abgelehnt');
  const { generateKeyPairSync, sign, verify, createHash } = require('crypto');
  const kp = generateKeyPairSync('ed25519'), zip = Buffer.from('PK' + 'x'.repeat(1_500_000));
  const sig = sign(null, zip, kp.privateKey).toString('base64');
  const putX = (o, t = tok) => api('PUT', 'extras', Object.assign({ name: 'emder_tools', ver: '1.0.0', data: zip.toString('base64'), sig }, o), t);
  if (!ex.j.extras) {
    ok((await putX({})).s === 403, 'Nicht-Emder: Hochladen gesperrt');
    ok((await api('GET', 'extras/get?name=emder_tools', null, tok)).s === 403, 'Nicht-Emder: Abrufen gesperrt');
  } else {
    const r = await putX({});
    ok(r.s === 200 && r.j.sha === createHash('sha256').update(zip).digest('hex'), 'Emder: Modul (1,5 MB, mehrere Stücke) hochgeladen');
    ok((await putX({ name: '../x' })).s === 400 && (await putX({ sig: 'abc' })).s === 400 && (await putX({ data: '***' })).s === 400, 'Emder: kaputte Namen/Signatur/Daten abgelehnt');
    const l = await api('GET', 'extras', null, tok);
    ok(l.j.list.length === 1 && l.j.list[0].ver === '1.0.0' && !('data' in l.j.list[0]), 'Emder: Liste ohne Daten');
    const g = await api('GET', 'extras/get?name=emder_tools', null, tok), back = Buffer.from(g.j.data, 'base64');
    ok(back.equals(zip) && verify(null, back, kp.publicKey, Buffer.from(g.j.sig, 'base64')), 'Emder: Modul vollständig zurück, Signatur gültig');
    ok((await putX({ ver: '1.0.1', data: Buffer.from('PK2').toString('base64') })).s === 200 && (await api('GET', 'extras', null, tok)).j.list[0].ver === '1.0.1', 'Emder: neue Fassung ersetzt alte');
    ok((await api('GET', 'extras/get?name=nix', null, tok)).s === 404, 'Emder: unbekanntes Modul 404');
  }

  // Geräteliste im Hub + Trennen
  await p.goto(st.j.url); await p.waitForSelector('#devs:not([hidden])');
  ok((await p.textContent('#devList')).includes('Test-PC'), 'Hub zeigt verbundenen Client'); await shot(p, '4-geraete.png');
  await p.click('#devList a'); await p.waitForTimeout(800);
  ok((await api('GET', 'me', null, tok)).s === 401, 'nach Trennen ist Token ungültig');
  ok(lk.s === 200 && (await api('POST', 'lookup', { region: 'gl', uids: ['123456789'] })).j.profiles['123456789'], 'Profil bleibt nach Trennen sichtbar (bis gelöscht)');
  ok(!errs.length, 'keine Seitenfehler ' + errs.join(' | '));
  await b.close();
  console.log(fails ? `\n${fails} Fehler` : '\nalles ok');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
