// „Alles zurücksetzen“ im CC-Simulator und das Konto (25.12.2026, Absprache in tools/acct/README.md): Wer angemeldet ist, liest vorher, dass es auch in seinem Konto
// und auf seinen anderen Geräten gilt, und der Eintrag hfh:acct:reset sagt dem Hub, dass er vorher eine Sicherung nimmt. Dazu: Tauscht ein Vorschlag eine Karte aus,
// bleibt die Aufschlag-Voreinstellung, solange das neue Paar sie spielen kann, sonst geht sie weg.
// Run: node tools/cc/zuruecksetzen-test.cjs   (braucht playwright)
'use strict';
const {chromium} = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2'};
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, {'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream'}); fs.createReadStream(f).pipe(r); });
let bad = 0; const ok = (c, t, more) => { console.log((c ? 'ok   ' : 'FAIL ') + t + (c || more == null ? '' : ': ' + String(more).slice(0, 300))); if (!c) bad++; };

(async () => {
  await new Promise(k => server.listen(0, '127.0.0.1', k)); const BASE = `http://127.0.0.1:${server.address().port}`, b = await chromium.launch(), errs = [];
  const open = async (lang, store) => {
    const c = await b.newContext({viewport: {width: 1280, height: 720}, serviceWorkers: 'block'}), p = await c.newPage(); p.setDefaultTimeout(20000); p.on('pageerror', e => errs.push(String(e.message || e)));
    await p.addInitScript(([l, s]) => { if (sessionStorage.getItem('da')) return; sessionStorage.setItem('da', '1'); const hub = l === 'de' ? 'de' : 'en'; localStorage.setItem('hfh:lang', hub); localStorage.setItem('hfhcc:lang', `${l}|${hub}`); for (const k in s) localStorage.setItem(k, s[k]); }, [lang, store]);   // nur beim ersten Laden: nach dem Zurücksetzen lädt die Seite neu
    await p.goto(BASE + '/cc/index.html', {waitUntil: 'load'}); await p.waitForFunction(() => window.HFH && HFH.ccApi && HFH.ccApi().S);
    return [p, () => c.close()];
  };
  const ask = async p => { await p.evaluate(() => { HFH.ccApi().S.tab = 'io'; HFH.ccApi().renderAll(); }); await p.click('#ioreset'); await p.waitForSelector('#ioresetY'); return p.evaluate(() => { const e = document.querySelector('#ioresetA'); return e && e.offsetParent ? e.textContent : ''; }); };
  const IN = {'hfh:acct': '{"uid":"u1","v":1}', 'hfh-cc-probe:x': '1'};

  await Promise.all([
    (async () => { const [p, zu] = await open('de', IN), t = await ask(p); ok(/^Gilt auch in deinem Konto und auf deinen anderen Geräten\. Vorher legt der Hub eine Sicherung an/.test(t), 'angemeldet: Die Frage sagt, dass es auch im Konto gilt', t || 'kein Satz');
      await Promise.all([p.waitForNavigation({waitUntil: 'load'}), p.click('#ioresetY')]); const s = await p.evaluate(() => [localStorage.getItem('hfh:acct:reset'), localStorage.getItem('hfh-cc-probe:x'), localStorage.getItem('hfh:acct')]);
      ok(s[0] === '1' && s[1] === null && s[2] === IN['hfh:acct'], 'Ja: Der Eintrag für den Hub steht, die Daten des Simulators sind weg, die Anmeldung bleibt', JSON.stringify(s)); await zu(); })(),
    // voller Speicher: Der Eintrag passt erst, wenn die Daten des Simulators weg sind
    (async () => { const [p, zu] = await open('de', IN); await ask(p); await p.evaluate(() => { const f = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'hfh:acct:reset' && localStorage.getItem('hfh-cc-probe:x')) throw new DOMException('voll', 'QuotaExceededError'); return f.call(this, k, v); }; });
      await Promise.all([p.waitForNavigation({waitUntil: 'load'}), p.click('#ioresetY')]); const s = await p.evaluate(() => [localStorage.getItem('hfh:acct:reset'), localStorage.getItem('hfh-cc-probe:x')]);
      ok(s[0] === '1' && s[1] === null, 'Voller Speicher: Es wird trotzdem gelöscht', JSON.stringify(s)); await zu(); })(),
    (async () => { const [p, zu] = await open('en', IN), t = await ask(p); ok(/^This also applies to your account and your other devices\./.test(t), 'dasselbe auf Englisch', t || 'kein Satz');
      await p.click('#ioresetN'); const s = await p.evaluate(() => localStorage.getItem('hfh:acct:reset')); ok(s === null, 'Abbrechen: kein Eintrag', s); await zu(); })(),
    (async () => { const [p, zu] = await open('pt', IN), t = await ask(p); ok(/^Isso também vale para a sua conta/.test(t), 'dasselbe auf Portugiesisch', t || 'kein Satz'); await zu(); })(),
    (async () => { const [p, zu] = await open('de', {'hfh-cc-probe:x': '1'}), t = await ask(p); ok(t === '', 'nicht angemeldet: kein Satz über ein Konto', t); await zu(); })(),
    (async () => { const [p, zu] = await open('de', {}); const r = await p.evaluate(() => {
      const A = HFH.ccApi(), D = A.D(), pos = id => D.charById[id].pos, T = A.emptyTeam(), ws = Object.values(D.charById).filter(c => c.pos === 'WS').slice(0, 3).map(c => c.id), mb = Object.values(D.charById).find(c => c.pos === 'MB').id;
      const team = () => { const t = A.clone(T); t.slots[1] = A.PL(ws[0]); t.bench = [A.PL(ws[1])]; t.serveSub = {out: ws[0], in: ws[1]}; return t; };
      const a = team(); A.impReplace(a, ws[1], A.PL(ws[2])); const b = team(); A.impReplace(b, ws[1], A.PL(mb)); return [a.serveSub, b.serveSub, ws, pos(mb)]; });
      ok(r[0] && r[0].out === r[2][0] && r[0].in === r[2][2], 'Bankkarte gegen eine derselben Position getauscht: Die Aufschlag-Voreinstellung nimmt die neue Karte', JSON.stringify(r[0]));
      ok(r[1] === null, 'gegen eine andere Position getauscht: Die Voreinstellung geht weg, statt leer zu bleiben', JSON.stringify(r[1])); await zu(); })()
  ]);
  ok(!errs.length, 'keine Fehler im Browser', errs.join(' | '));
  await b.close(); server.close(); console.log(bad ? `\n${bad} FAILED` : '\nalles ok'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
