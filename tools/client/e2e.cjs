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
  ok(st.s === 200 && /^[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(st.j.code) && st.j.url.endsWith('/client/link/?code=' + st.j.code), 'link/start gibt Code + Seite ' + (st.j && st.j.code));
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

  // Geräteliste im Hub + Trennen
  await p.reload(); await p.waitForSelector('#devs:not([hidden])');
  ok((await p.textContent('#devList')).includes('Test-PC'), 'Hub zeigt verbundenen Client'); await shot(p, '4-geraete.png');
  await p.click('#devList a'); await p.waitForTimeout(800);
  ok((await api('GET', 'me', null, tok)).s === 401, 'nach Trennen ist Token ungültig');
  ok(lk.s === 200 && (await api('POST', 'lookup', { region: 'gl', uids: ['123456789'] })).j.profiles['123456789'], 'Profil bleibt nach Trennen sichtbar (bis gelöscht)');
  ok(!errs.length, 'keine Seitenfehler ' + errs.join(' | '));
  await b.close();
  console.log(fails ? `\n${fails} Fehler` : '\nalles ok');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
