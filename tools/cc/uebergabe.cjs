// Helfer für tools/cc/uebergabe-*-test.cjs: ein kleiner Server, die Seite im Browser und die Übergabe wie aus me/app.js (toCC). Die Prüfung ist auf mehrere
// Dateien verteilt, weil sie viel simuliert und auf dem GitHub-Rechner sonst an die Grenze von 240 Sekunden stößt.
//   module.exports(chromium, bau): bau(h) gibt eine Liste von Abschnitten zurück (Funktionen), die nebeneinander laufen; jeder öffnet seine eigenen Seiten
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t); };
global.window = {}; eval(fs.readFileSync(path.join(ROOT, 'me', 'data.js'), 'utf8')); const D = window.HFHME;

module.exports = async (chromium, bau) => { try {
  await new Promise(done => server.listen(0, '127.0.0.1', done)); const BASE = `http://127.0.0.1:${server.address().port}`, b = await chromium.launch(), fehler = [];
  // Seite allein öffnen (ohne Hülle), das reicht für alles bis auf das Scrollen
  const open = async (ls = {}, url = '/cc/index.html', init = null) => {
    const c = await b.newContext({ viewport: { width: 1280, height: 800 }, locale: 'en-US', timezoneId: 'Europe/Berlin', serviceWorkers: 'block' }); await c.route(u => u.hostname !== '127.0.0.1' && /^https?:/.test(u.protocol), r => r.abort());
    await c.addInitScript(o => { if (!sessionStorage.once) { sessionStorage.once = 1; for (const k in o) localStorage.setItem(k, typeof o[k] === 'string' ? o[k] : JSON.stringify(o[k])); } }, Object.assign({ 'hfh:lang': 'en' }, ls));
    if (init) await c.addInitScript(init); const p = await c.newPage(); p.on('pageerror', e => fehler.push(e.message)); await p.goto(BASE + url); return { c, p };
  };
  // Die Seite steht. Was sie sonst erst beim Öffnen eines Fensters holt (tools/cc-schlank.py), kommt hier gleich mit: das Nachladen prüft tools/hub/cc-laden-test.cjs
  const ready = async f => { await f.waitForFunction(() => { try { return HFH.ccApi().S.teams.length > 3; } catch (e) { return false; } }, null, { timeout: 30000 }); await f.evaluate(() => Promise.all(['X_UI', 'X_CSS', 'X_READ'].filter(k => HFH.part && HFH.part(k)).map(k => HFH.lazy(k))).then(() => 1)); };
  // Matches von 40 statt 300 Sekunden: für alles, wo nur zählt, dass die Verbesserungs-Suche fertig wird. Sie spielt rund 2.000 Matches, auf dem GitHub-Rechner neben
  // drei anderen Prüfungen dauert das mit ganzen Matches über zwei Minuten
  const kurz = f => f.evaluate(() => { HFH.ccApi().S.cc.duration = 40; });
  const row = (reg, id) => { const x = D.cc[reg].find(r => r[0] === id); return { name: D.cards[id][0], pt: id, sp: x[4], team: { slots: Object.fromEntries(x[5].map((q, i) => [i + 1, q])), libero: x[7], bench: [], subs: [], coach: null } }; };
  // Übergabe wie me/app.js toCC: ein Team (a) oder zwei gegeneinander (a, b)
  const give = (f, a, b2, reg = 'gl', extra = {}) => f.evaluate(o => { sessionStorage.setItem('hfh:scan:handoff', JSON.stringify(Object.assign({ v: 2, t: Date.now(), src: 'me', run: true, est: 0, vals: {} }, o))); dispatchEvent(new Event('focus')); },
    Object.assign({ reg }, row(reg, a), b2 ? { duel: 1, more: [row(reg, b2)] } : {}, extra));
  const taken = f => f.waitForFunction(() => !sessionStorage.getItem('hfh:scan:handoff'), null, { timeout: 60000 }).then(() => 1).catch(() => 0);
  const done = f => f.waitForFunction(() => { const d = HFH.duellState(); return d && d.done; }, null, { timeout: 60000 }).then(() => 1).catch(() => 0);
  const hub = f => f.evaluate(() => HFH.ccApi().S.teams.filter(t => t.hub).map(t => t.name));
  await Promise.all(bau({ open, ready, kurz, row, give, taken, done, hub, ok, D }).map(f => f()));
  ok(!fehler.length, 'keine JavaScript-Fehler ' + [...new Set(fehler)].join(' | '));
  await b.close(); server.close(); console.log(bad ? `${bad} Fehler` : 'Alles ok'); process.exit(bad ? 1 : 0);
} catch (e) { console.error('ABBRUCH', e); process.exit(1); } };
