// Test-Discord: tut so, als hätte der Nutzer den Login bestätigt.
const http = require('http');
const BOT_TOKEN = 'test-bot-token-0123456789abcdefghij';
const USERS = { u1: { id: '111111111111111111', username: 'emder_test', global_name: 'Emder Test', avatar: null }, u2: { id: '222222222222222222', username: 'friend_test', global_name: 'Friend Test', avatar: null } };
http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x');
  if (u.pathname === '/oauth2/authorize') {
    const red = u.searchParams.get('redirect_uri') + '?code=u1&state=' + encodeURIComponent(u.searchParams.get('state'));
    r.writeHead(302, { location: red }); return r.end();
  }
  if (u.pathname === '/api/oauth2/token') { let b = ''; q.on('data', d => b += d); q.on('end', () => { const p = new URLSearchParams(b); const ok = p.get('client_secret') === 'test-secret' && USERS[p.get('code')]; r.writeHead(ok ? 200 : 401, { 'content-type': 'application/json' }); r.end(JSON.stringify(ok ? { access_token: 'tok-' + p.get('code'), token_type: 'Bearer' } : { error: 'invalid' })); }); return; }
  if (u.pathname === '/api/oauth2/token/revoke') { r.writeHead(200); return r.end('{}'); }
  // Bot-Token (für /api/bot): "Bot test-bot-token…" ist der Bot der App 123, alles andere ein fremder Bot
  if (u.pathname === '/api/users/@me' && /^Bot /.test(q.headers.authorization || '')) { const good = q.headers.authorization === 'Bot ' + BOT_TOKEN; r.writeHead(200, { 'content-type': 'application/json' }); return r.end(JSON.stringify({ id: good ? '123' : '999', bot: true, username: 'hfh-bot' })); }
  if (u.pathname === '/api/users/@me') { const t = (q.headers.authorization || '').replace('Bearer tok-', ''); const us = USERS[t]; r.writeHead(us ? 200 : 401, { 'content-type': 'application/json' }); return r.end(JSON.stringify(us || {})); }
  r.writeHead(404); r.end();
}).listen(8799, '127.0.0.1', () => console.log('mock discord on 8799'));
