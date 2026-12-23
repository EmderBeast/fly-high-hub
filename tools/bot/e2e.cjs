// Ende-zu-Ende-Test des Bot-Dienstes (functions/api/bot): Discord-Bot liest das Konto aus dem HFH Client.
// Braucht einen laufenden `wrangler pages dev` mit Test-Discord wie tools/acct/README.md (mock-discord.cjs kennt den Test-Bot).
// Aufruf: node tools/bot/e2e.cjs [http://127.0.0.1:8788]
const BASE = process.argv[2] || 'http://127.0.0.1:8788';
const BOT = 'Bot test-bot-token-0123456789abcdefghij';
const U1 = '111111111111111111', U2 = '222222222222222222';
let fails = 0;
const ok = (c, msg) => { console.log((c ? 'ok   ' : 'FAIL ') + msg); if (!c) fails++; };
const jar = s => (s || '').split(/,(?=\s*\w+=)/).map(x => x.split(';')[0].trim()).filter(Boolean);

// Login über den Test-Discord: login -> Status-Cookie + state, callback mit Code des gewünschten Nutzers -> Sitzung
async function login(code) {
  const a = await fetch(BASE + '/api/acct/login', { redirect: 'manual' });
  const state = new URL(a.headers.get('location')).searchParams.get('state');
  const c1 = jar(a.headers.get('set-cookie')).join('; ');
  const b = await fetch(BASE + '/api/acct/callback?code=' + code + '&state=' + encodeURIComponent(state), { redirect: 'manual', headers: { cookie: c1 } });
  return jar(b.headers.get('set-cookie')).filter(x => x.startsWith('hfh_s=')).join('; ');
}
async function call(m, p, { body, auth, cookie, origin } = {}) {
  const h = { 'content-type': 'application/json' };
  if (auth) h.authorization = auth;
  if (cookie) h.cookie = cookie;
  if (origin) h.origin = BASE;
  const r = await fetch(BASE + p, { method: m, headers: h, body: body ? JSON.stringify(body) : undefined });
  let j = null; try { j = await r.json(); } catch (e) {}
  return { s: r.status, j };
}
async function clientToken(cookie) {
  const st = await call('POST', '/api/client/link/start');
  await call('POST', '/api/client/link/approve', { body: { code: st.j.code, k: new URL(st.j.url).searchParams.get('k') }, cookie, origin: true });
  return (await call('POST', '/api/client/link/poll', { body: { code: st.j.code, secret: st.j.secret } })).j.token;
}

(async () => {
  const c1 = await login('u1'), c2 = await login('u2');
  ok(c1 && c2, 'zwei Hub-Konten angemeldet');
  // Konto-Upload wie der HFH Client (nur u1, zwei Regionen)
  const tok = await clientToken(c1);
  const put = (region, inst, t) => call('PUT', '/api/client/konto', { auth: 'Bearer ' + tok, body: { region, game_uid: '5555' + t, instance: inst, name: 'Emder', cap: { hfhcap: 1, t, msgs: { '0901': 'AAE' + t, '0407': 'CAFE' } } } });
  ok((await put('gl', 'WCYgarch', 1)).s === 200 && (await put('jp', 'JP', 2)).s === 200, 'Client hat zwei Konten hochgeladen');

  ok((await call('GET', '/api/bot/user?discord=' + U1)).s === 401, 'ohne Bot-Token abgelehnt');
  ok((await call('GET', '/api/bot/user?discord=' + U1, { auth: 'Bot fake-token-of-another-bot-xxxxxxxxxx' })).s === 401, 'fremder Bot abgelehnt');
  ok((await call('GET', '/api/bot/user?discord=' + U1, { auth: 'Bearer ' + 'x'.repeat(30) })).s === 401, 'Bot-Schlüssel ohne HFH_BOT_KEY abgelehnt');
  ok((await call('GET', '/api/bot/user?discord=' + U1, { cookie: c1 })).s === 401, 'Hub-Sitzung reicht für /user nicht');

  let u = await call('GET', '/api/bot/user?discord=' + U1, { auth: BOT });
  ok(u.s === 200 && u.j.hub && !u.j.linked && u.j.caps === 2 && !u.j.accounts, 'user: Hub-Konto, 2 Uploads, noch nicht verbunden, keine Konten-Liste');
  ok((await call('GET', '/api/bot/konto?discord=' + U1, { auth: BOT })).s === 403, 'konto ohne /link verweigert');
  ok((await call('GET', '/api/bot/user?discord=abc', { auth: BOT })).s === 400, 'kaputte Discord-ID abgelehnt');

  ok((await call('POST', '/api/bot/link', { auth: BOT, body: { discord: U1, on: true } })).j.linked === true, '/link');
  u = await call('GET', '/api/bot/user?discord=' + U1, { auth: BOT });
  ok(u.j.linked && !u.j.compare && u.j.accounts.length === 2 && u.j.accounts[0].region === 'jp' && !('game_uid' in u.j.accounts[0]), 'user nach /link: Konten-Liste, neueste zuerst, ohne Spieler-ID');
  let k = await call('GET', '/api/bot/konto?discord=' + U1, { auth: BOT });
  ok(k.s === 200 && k.j.hfhcap === 1 && k.j.msgs['0901'] === 'AAE2' && k.j.meta.region === 'jp' && !k.j.meta.game_uid, 'konto: neuester Mitschnitt, ohne Spieler-ID');
  k = await call('GET', '/api/bot/konto?discord=' + U1 + '&region=gl', { auth: BOT });
  ok(k.s === 200 && k.j.msgs['0901'] === 'AAE1', 'konto: nach Region');
  ok((await call('GET', '/api/bot/konto?discord=' + U1 + '&purpose=compare', { auth: BOT })).s === 403, 'Vergleich ohne Zustimmung verweigert');
  ok((await call('GET', '/api/bot/konto?discord=' + U2, { auth: BOT })).s === 403, 'anderes Konto ohne /link verweigert');

  // Schalter im Hub (Cookie): nur eigenes Konto, nur von der Seite selbst
  ok((await call('POST', '/api/bot/me', { cookie: c1, body: { on: true, compare: true } })).s === 403, 'Hub-Schalter ohne Origin abgelehnt');
  const me = await call('POST', '/api/bot/me', { cookie: c1, origin: true, body: { on: true, compare: true } });
  ok(me.j.linked && me.j.compare, 'Hub-Schalter: Vergleichen erlaubt');
  ok((await call('GET', '/api/bot/konto?discord=' + U1 + '&purpose=compare', { auth: BOT })).s === 200, 'Vergleich jetzt erlaubt');
  ok((await call('GET', '/api/bot/me', { cookie: c2 })).j.linked === false, 'zweites Konto bleibt aus');
  ok((await call('GET', '/api/bot/me')).s === 401, 'Hub-Schalter ohne Login abgelehnt');

  ok((await call('POST', '/api/bot/link', { auth: BOT, body: { discord: U1, on: false } })).j.linked === false, '/unlink');
  ok((await call('GET', '/api/bot/konto?discord=' + U1, { auth: BOT })).s === 403, 'nach /unlink kein Zugriff');
  ok((await call('POST', '/api/bot/link', { auth: BOT, body: { discord: U1, on: true } })).j.compare === false, 'erneutes /link: Vergleichen wieder aus');
  ok((await call('GET', '/api/bot/me', { cookie: c1 })).j.linked === true, 'Hub zeigt den Stand aus Discord');

  // Team Coach: Client lädt Ergebnis hoch, Bot liest es (nur nach /link, ohne Spieler-ID)
  const team = (n, after) => ({ n, name: 'CC', mode: 'cc', opp: 'quick', before: { score: 144.7, unit: 'M' }, after: { score: after, unit: 'M' }, matches: 400, ci95: [170.1, 190.2],
    changes: [{ kind: 'sub', out: 101, in: 202, slot: 4, rally: 1, gain_pct: 12.3, ci95: [8.1, 16.4], source: 'skill', text: 'Tanaka out after scoring', evil: 'x' }],
    lineup_after: { court: [1, 2, 3, 4, 5, 6], libero: 7, bench: [8], subs: [{ out: 4, in: 8, after_rally: 1, after_score: true }] } });
  const coach = (region, gu, after, extra = {}) => call('PUT', '/api/client/coach', { auth: 'Bearer ' + tok, body: Object.assign({ v: 1, region, instance: 'WCYgarch', game_uid: gu, t: Date.now(), engine: '4.63.305', teams: [team(2, after)] }, extra) });
  ok((await call('PUT', '/api/client/coach', { body: { v: 1 } })).s === 401, 'coach: ohne Token abgelehnt');
  ok((await coach('gl', '55551', 1, { v: 2 })).s === 400, 'coach: falsche Version abgelehnt');
  ok((await coach('gl', '55551', 1, { teams: [{ mode: 'chess' }] })).s === 400, 'coach: kaputtes Team abgelehnt');
  ok((await call('PUT', '/api/client/coach', { auth: 'Bearer ' + tok, body: { v: 1, region: 'gl', game_uid: '1', teams: [team(1, 1)], pad: 'x'.repeat(210000) } })).s === 413, 'coach: zu groß abgelehnt');
  ok((await coach('gl', '55551', 170)).s === 200 && (await coach('gl', '55551', 181.9)).s === 200 && (await coach('jp', '55552', 99)).s === 200, 'coach: drei Uploads (gl zweimal, jp)');
  ok((await call('GET', '/api/bot/coach?discord=' + U2, { auth: BOT })).s === 403, 'coach: ohne /link verweigert');
  let cc = await call('GET', '/api/bot/coach?discord=' + U1, { auth: BOT });
  ok(cc.s === 200 && cc.j.region === 'jp' && cc.j.teams[0].after.score === 99 && !('game_uid' in cc.j), 'coach: neuestes Ergebnis, ohne Spieler-ID');
  u = await call('GET', '/api/bot/user?discord=' + U1, { auth: BOT });
  const glId = u.j.accounts.find(a => a.region === 'gl').id;
  cc = await call('GET', '/api/bot/coach?discord=' + U1 + '&id=' + glId, { auth: BOT });
  const t0 = cc.j && cc.j.teams[0];
  ok(cc.s === 200 && t0.after.score === 181.9 && t0.ci95[0] === 170.1 && t0.changes[0].source === 'skill' && !('evil' in t0.changes[0]) && t0.lineup_after.subs[0].after_score === true && cc.j.engine === '4.63.305', 'coach: Spielkonto per id, nur neuestes, Felder gesäubert');
  ok((await call('GET', '/api/bot/coach?discord=' + U1 + '&id=999999', { auth: BOT })).s === 404, 'coach: fremde/unbekannte id -> 404');
  ok((await call('DELETE', '/api/client/coach?region=jp&game_uid=55552', { auth: 'Bearer ' + tok })).s === 200, 'coach: löschen');
  cc = await call('GET', '/api/bot/coach?discord=' + U1, { auth: BOT });
  ok(cc.j.region === 'gl', 'coach: nach Löschen nur noch gl');

  console.log(fails ? `\n${fails} FEHLER` : '\nalles ok');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
