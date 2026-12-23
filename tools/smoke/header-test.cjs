// Prüft die Kopfzeilen in _headers, in den Seiten der Dienste und in den Antworten unter /api/ (23.12.2026).
// Ob die Seiten damit laufen, prüfen smoke.cjs (alle Unterseiten in der Hülle) und header-page-test.cjs (alle anderen).
//   node tools/smoke/header-test.cjs
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { read, headersFor, matches } = require('./headers.cjs');
const ROOT = path.resolve(__dirname, '..', '..');
let bad = 0;
const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const rules = read(ROOT), all = rules.find(r => r.path === '/*'), get = k => (all ? all.set.filter(x => x[0] === k).map(x => x[1]) : []);
const csp = s => Object.fromEntries(String(s || '').split(';').map(d => d.trim().split(/\s+/)).filter(d => d[0]).map(([k, ...v]) => [k, v]));
const files = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 }).split('\0').filter(Boolean);

(async () => {
  // ---------- die Datei selbst ----------
  ok(all && rules.filter(r => r.path === '/*').length === 1, 'ein Block /* für jede Seite');
  ok(rules.length <= 100, `höchstens 100 Regeln, sonst liest Cloudflare den Rest nicht (${rules.length})`);
  const long = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').split('\n').filter(l => !l.startsWith('#')).reduce((m, l) => Math.max(m, l.length), 0);
  ok(long < 2000, `keine Zeile mit 2.000 Zeichen oder mehr (${long})`);
  const twice = rules.flatMap(r => r.set.map(x => x[0]).filter((k, i, a) => a.indexOf(k) !== i || (r !== all && get(k).length)).map(k => `${r.path} ${k}`));
  ok(!twice.length, 'keine Kopfzeile kommt doppelt an ' + twice.join(', '));
  // zwei Regeln mit derselben Kopfzeile dürfen auf keine Datei zugleich passen
  const both = new Set(); for (const f of files) { const hit = rules.filter(r => r !== all && matches(r, '/' + f) && r.set.some(x => x[0] === 'cache-control')); if (hit.length > 1) both.add(hit.map(r => r.path).join(' + ')); }
  ok(!both.size, 'keine zwei Cache-Regeln für dieselbe Datei ' + [...both].join(', '));

  // ---------- was gilt und was nur gemeldet wird ----------
  const hard = csp(get('content-security-policy')[0]), soft = csp(get('content-security-policy-report-only')[0]);
  ok(Object.keys(hard).sort().join() === 'base-uri,frame-ancestors,object-src' && hard['frame-ancestors'].join() === "'self'" && hard['base-uri'].join() === "'self'" && hard['object-src'].join() === "'none'", 'scharf: nur Einbetten, Basis-Adresse und Plugins');
  ok(soft['default-src'] && soft['script-src'] && soft['frame-src'] && !hard['script-src'], 'der Rest steht nur in Report-Only');
  ok(soft['report-uri'].join() === '/api/csp' && soft['report-to'].join() === 'csp' && get('reporting-endpoints')[0] === 'csp="/api/csp"' && files.includes('functions/api/csp.js'), 'Meldungen gehen an /api/csp, für beide Wege der Browser');
  ok(get('x-frame-options')[0] === 'SAMEORIGIN' && get('x-content-type-options')[0] === 'nosniff' && get('referrer-policy')[0] === 'strict-origin-when-cross-origin' && get('cross-origin-opener-policy')[0] === 'same-origin-allow-popups', 'Rahmen, nosniff, Referrer und Fenster');
  const pp = get('permissions-policy')[0] || '', off = pp.split(',').map(x => x.trim());
  ok(off.length > 15 && off.every(x => /^[a-z-]+=\(\)$/.test(x)) && ['camera', 'microphone', 'geolocation', 'payment', 'usb'].every(x => off.includes(x + '=()')), 'Permissions-Policy: jeder Eintrag schaltet etwas ab');
  ok(!/clipboard|autoplay|fullscreen|picture-in-picture|web-share|local-network|loopback/.test(pp), 'was der Hub benutzt (Zwischenablage, Videos, Vollbild, Teilen, HFH Client auf dem PC), bleibt an');

  // ---------- die Hülle zeigt ihre Apps in Rahmen ----------
  const src = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), at = src.indexOf('const PAGES = {'), PAGES = eval('(' + src.slice(at + 14, src.indexOf('};', at) + 1) + ')');
  ok(Object.keys(PAGES).length > 3 && soft['frame-src'].join() === "'self'" && Object.keys(PAGES).every(a => files.includes(a + '/index.html') && headersFor(rules, `/${a}/`)['x-frame-options'] === 'SAMEORIGIN'), 'alle Apps der Hülle liegen auf der eigenen Seite und dürfen in ihren Rahmen: ' + Object.keys(PAGES).join(', '));
  // Links auf fremde Seiten öffnen nie im Rahmen (auch in Texten aus JavaScript)
  const apps = files.filter(f => /\.(html|js)$/.test(f) && Object.keys(PAGES).some(a => f.startsWith(a + '/')) && !/\/(lib\/hls|ocr|vendor)|\.min\.js$|(^|\/)data\//.test(f));
  const inside = apps.flatMap(f => [...fs.readFileSync(path.join(ROOT, f), 'utf8').matchAll(/<a\b[^>]*?\bhref=\\?["'](https?:\/\/(?!fly-high-hub\.pages\.dev)[^"'\\]+|\$\{[A-Z_]*(?:ZIP|DISCORD|URL)[A-Z_]*\})[^>]*>/g)].filter(m => !/\btarget=/.test(m[0])).map(m => `${f}: ${m[0].slice(0, 90)}`));
  ok(apps.length > 20 && !inside.length, `Links auf fremde Seiten öffnen außerhalb des Rahmens (${apps.length} Dateien)` + inside.map(x => '\n       ' + x).join(''));
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8'), v = /VERSION = "([\d-]+)([a-z]*)"/.exec(sw);
  ok(v && v[1] + v[2] >= '2026-12-23b', 'der Service Worker hat seine Seiten mit den neuen Kopfzeilen neu geholt');

  // ---------- Seiten und Antworten der Dienste ----------
  const env = { ASSETS: { fetch: async u => { const p = path.join(ROOT, new URL(u).pathname); return fs.existsSync(p) ? new Response(fs.readFileSync(p)) : new Response('', { status: 404 }); } },
    ACCOUNTS_DB: { prepare: () => ({ bind: () => ({ first: async () => ({ name: `Böse"><script>alert(1)</script>`, app: 'cc', has: 1 }) }) }) } };
  const J = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')), vids = J('discord/videos.json').videos, tabs = J('discord/tabs.json').tabs, builds = J('img/build/index.json');
  const vid = Object.keys(vids).find(k => vids[k].full), tab = Object.keys(tabs).find(k => tabs[k].vid), card = Object.keys(builds.cc)[0];
  for (const [file, url, params, embed] of [['functions/t/[id].js', '/t/abcdefg', { id: 'abcdefg' }, false], ['functions/b/[[path]].js', `/b/cc/${card}`, { path: ['cc', card] }, false], ['functions/p/[[path]].js', `/p/cc/potentials/${card}`, { path: ['cc', 'potentials', card] }, false],
    ['functions/v/[id].js', '/v/' + vid, { id: vid }, true], ['functions/p/[[path]].js', '/p/' + tab, { path: tab.split('/') }, true]]) {
    const { onRequest } = await import('file://' + path.join(ROOT, file)), r = await onRequest({ request: new Request('https://fly-high-hub.pages.dev' + url), env, params }), t = await r.text(), c = csp(r.headers.get('content-security-policy'));
    const nonce = (/<script nonce="(\w{20,})">location\.replace/.exec(t) || [])[1];
    ok(r.status === 200 && nonce && c['script-src'].join() === `'nonce-${nonce}'` && c['default-src'].join() === "'none'" && (t.match(/<script/g) || []).length === 1 && /http-equiv="refresh"/.test(t) && /og:image/.test(t), `${url}: nur das eigene Skript darf laufen, Weiterleitung und Vorschau sind da`);
    ok(r.headers.get('x-content-type-options') === 'nosniff' && r.headers.get('content-type') === 'text/html; charset=utf-8' && !r.headers.has('x-frame-options') && ("frame-ancestors" in c) === !embed && (!embed || /og:video/.test(t)), `${url}: ${embed ? 'mit Video, darf eingebettet werden' : 'nur auf der eigenen Seite im Rahmen'}`);
  }
  const { onRequest: mid } = await import('file://' + path.join(ROOT, 'functions/api/_middleware.js')), q = new Request('https://x/api/y'), log = console.log;
  const api = async next => { console.log = () => {}; try { return await mid({ request: q, next }); } finally { console.log = log; } }, two = new Headers([['set-cookie', 'a=1'], ['set-cookie', 'b=2'], ['location', '/x']]);
  const A = [await api(async () => Response.json({ a: 1 }, { status: 201 })), await api(async () => Response.redirect('https://x/z', 302)), await api(async () => new Response(null, { status: 304, headers: { etag: 'e' } })), await api(async () => new Response(null, { status: 302, headers: two })), await api(async () => { throw new Error('kaputt'); })];
  ok(A.every(r => r.headers.get('x-content-type-options') === 'nosniff') && A.map(r => r.status).join() === '201,302,304,302,500', 'Antworten unter /api/: überall nosniff, Status unverändert (' + A.map(r => r.status) + ')');
  ok((await A[0].json()).a === 1 && A[1].headers.get('location') === 'https://x/z' && A[2].headers.get('etag') === 'e' && A[3].headers.getSetCookie().join() === 'a=1,b=2' && (await A[4].json()).error === 'server', 'Inhalt, Ziel und beide Cookies bleiben');
  console.log(bad ? `\n${bad} Fehler` : '\nalles ok'); process.exitCode = bad ? 1 : 0;
})();
