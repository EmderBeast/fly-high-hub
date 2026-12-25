#!/usr/bin/env node
/* „Seit deinem letzten Besuch“ auf „Für dich“ (me/seit.js, 25.12.2026). node tools/me/seit-test.cjs
   Teil 1 ohne Browser: Der Unterschied wird richtig aufgeteilt (eigene Karten, neu gerechnete Teams, neu erschienene Karten), und ohne Anlass bleibt der Kasten weg.
   Teil 2 im Browser: Er erscheint nach einem alten Stand, nennt dieselben Zahlen wie die Seite, „Alles klar“ schließt ihn für immer, und wer gerade Karten einträgt, sieht ihn nicht. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), http = require('http');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), S = require(path.join(ROOT, 'me', 'sparen.js')), K = require(path.join(ROOT, 'me', 'seit.js'));
const w = {}; w.window = w; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'me', 'data.js'), 'utf8'), w); const D = w.HFHME;
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t); }, TAG = 864e5;
const NOW = new Date(D.peak.date + 'T12:00:00Z'), alle = Object.keys(D.cards).map(Number), gl = [...S.zaehlt(D, 'gl', new Set(alle), NOW)];
const u = (ids, reg = 'gl') => ({ reg, O: new Set(ids), alle: new Set(ids), nr: 0 }), ov = (x, now = NOW) => S.overview(D, x.reg, x.O, now);
const damals = (x, tage, tu) => { const b = JSON.parse(JSON.stringify(K.bild(D, ov(x), x, new Date(NOW - tage * TAG)))); if (tu) tu(b); return b; };
// Konto: alle Karten, die es seit 60 Tagen gibt, ohne die Hauptangreifer der stärksten Teams
const alt60 = [...S.zaehlt(D, 'gl', new Set(alle), new Date(NOW - 60 * TAG))], voll = ov(u(gl)), haupt = new Set(Object.values(voll.cc.best.boss).map(b => b.main));
const klein = u(alt60.filter(id => !haupt.has(id))), gross = u([...klein.alle, ...haupt]);

{ const juengste = Math.max(...(D.rel.chars || []).map(c => Date.parse(c[1] || 0)).filter(t => t <= +NOW)), t = Math.min(1, (NOW - juengste) / TAG / 2);
  ok(K.vergleich(D, S, damals(klein, t), klein, ov(klein), NOW) === null, 'Nichts geändert: kein Kasten'); }
{ const v = K.vergleich(D, S, damals(klein, 3), gross, ov(gross), NOW), z = v && v.zeilen.cc;
  ok(z && z.daten === 0 && z.karten > 1 && Math.abs(z.karten - (z.jetzt - z.vor)) < 1e-9 && v.dazu.length === haupt.size, `Neue eigene Karten: CC ${z && z.vor.toFixed(1)} -> ${z && z.jetzt.toFixed(1)}, alles davon durch die Karten`);
  ok(v && v.teams.length && v.teams.every(t => t.rein.every(id => gross.alle.has(id))), 'Die geänderten Teams nennen nur eigene Karten'); }
{ const v = K.vergleich(D, S, damals(klein, 3, b => { b.v.cc += 9; b.s = 'alt'; }), klein, ov(klein), NOW), z = v && v.zeilen.cc;
  ok(z && z.karten === 0 && Math.abs(z.daten + 9) < 1e-9 && v.daten, 'Neue Bestteams bei gleichen Karten: der Rückgang kommt ganz von den Daten'); }
{ const v = K.vergleich(D, S, damals(klein, 3, b => { b.v.cc -= 5; b.s = 'alt'; }), gross, ov(gross), NOW), z = v && v.zeilen.cc;
  ok(z && Math.abs(z.daten - 5) < 1e-9 && z.karten > 1 && Math.abs(z.vor + z.daten + z.karten - z.jetzt) < 1e-9, 'Beides zusammen: die zwei Teile ergeben genau den Unterschied'); }
{ const v = K.vergleich(D, S, damals(gross, 3), klein, ov(klein), NOW); ok(v && v.zeilen.cc.karten < -1 && v.weg.length === haupt.size && !v.dazu.length, 'Abgewählte Karten: die Zahl sinkt durch die Karten'); }
{ const wenig = u(alt60.slice(0, 3)), v = K.vergleich(D, S, damals(wenig, 3), gross, ov(gross), NOW), U = ov(wenig); ok(U.cc.best || (v && v.zeilen.cc.vor === 0 && v.zeilen.cc.jetzt > 0), 'Vorher kein Team, jetzt eins'); }
for (const reg of ['gl', 'jp']) { const x = u(klein.alle, reg), v = K.vergleich(D, S, damals(x, 45), x, ov(x), NOW), i = reg === 'jp' ? 2 : 1, tag = n => new Date(NOW - n * TAG).toISOString().slice(0, 10);
  const soll = D.rel.chars.filter(c => c[i] && c[i].slice(0, 10) > tag(45) && Date.parse(c[i]) <= +NOW && D.cards[c[0]]).map(c => c[0]), ist = (v ? v.raus : []).map(r => r.id);
  ok(soll.length > 0 && soll.every(id => ist.includes(id)) && ist.length <= soll.length + 1, `${reg === 'jp' ? 'Japan' : 'Global'}: ${ist.length} neu erschienene Karten in 45 Tagen, wie im Release-Plan`);
  const U = ov(x); ok(v.raus.every(r => ['cc', 'def', 'atk'].every(k => { const g = U[k].gains.find(y => y.id === r.id); return g ? r[k].d === g.d : r[k] === null; })), 'Ihr Nutzen ist dieselbe Zahl wie bei „Diese Karte bringt dir am meisten“'); }
{ const x = Object.assign(u(klein.alle), { nr: 1 }); ok(K.vergleich(D, S, damals(klein, 3), x, ov(x), NOW) === null, 'Häkchen „N- und R-Karten“ umgestellt: kein Vergleich'); }

let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('UEBERSPRUNGEN: Playwright fehlt'); process.exit(bad ? 1 : 0); }
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise(f => srv.listen(0, '127.0.0.1', f)); const base = 'http://127.0.0.1:' + srv.address().port, b = await chromium.launch();
  try {
    for (const [lang, br] of [['de', 390], ['en', 1280]]) {
      const c = await b.newContext({ viewport: { width: br, height: 900 }, deviceScaleFactor: process.env.BILD ? 2 : 1 }), p = await c.newPage(), err = []; p.on('pageerror', e => err.push(String(e)));
      await p.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.abort()); await p.clock.setFixedTime(NOW); await p.goto(base + '/legal/');
      const setz = (o, seit) => p.evaluate(([o, seit, lang]) => { localStorage.setItem('hfh:lang', lang); localStorage.setItem('hfh:own', JSON.stringify({ chars: o })); if (seit) localStorage.setItem('hfh3in1:seit', JSON.stringify(seit)); }, [o, seit, lang]);
      const auf = async () => { await p.goto(base + '/me/?x=' + Math.random() + '#for-you'); await p.waitForSelector('#pg-for-you #ccBest'); return p.evaluate(() => { const k = document.querySelector('.seit'); return { t: k && k.innerText.replace(/\s+/g, ' '), big: document.querySelector('#ccBest .big').textContent, breit: document.documentElement.scrollWidth - innerWidth, j: JSON.parse(localStorage.getItem('hfh3in1:seit') || '{}') }; }); };
      await setz([...klein.alle]); let s = await auf(); ok(!s.t && Object.keys(s.j).length === 1, lang + ': erster Besuch, kein Kasten, Stand gemerkt');
      await setz([...gross.alle]); s = await auf(); ok(!s.t, lang + ': Karten im selben Besuch eingetragen, kein Kasten');
      await setz([...gross.alle], { 'gl|': damals(klein, 45, b => { b.nr = 1; b.v.cc -= 3; b.s = 'alt'; }) }); s = await auf();
      ok(s.t && s.t.includes(s.big.trim()) && s.breit <= 0, `${lang}: nach 45 Tagen steht er da und nennt dieselbe Zahl (${s.big.trim()})${s.t ? '' : ' ' + JSON.stringify(s).slice(0, 600)}`);
      if (process.env.BILD) { await p.waitForTimeout(600); await p.screenshot({ path: `${process.env.BILD}-${br}.png` }); await p.locator('.seit summary').click().catch(() => {}); await p.locator('.seit').screenshot({ path: `${process.env.BILD}-${br}-k.png` }); }
      s = await auf(); ok(s.t, lang + ': beim Neuladen steht er noch da');
      await p.click('[data-seit]'); ok(!await p.locator('.seit').count(), lang + ': „Alles klar“ schließt ihn'); s = await auf(); ok(!s.t, lang + ': danach bleibt er weg');
      await setz([...gross.alle], { 'gl|': damals(klein, 45, b => { b.nr = 1; b.g = +NOW - 2 * TAG; }) }); s = await auf(); ok(!s.t && !s.j['gl|'].g, lang + ': einen Tag nach dem ersten Zeigen verschwindet er von selbst');
      ok(!err.length, lang + ': keine Fehler' + (err[0] ? ' ' + err[0] : '')); await c.close();
    }
  } finally { await b.close(); srv.close(); }
  console.log(bad ? `\n${bad} Fehler` : '\nAlles ok'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
