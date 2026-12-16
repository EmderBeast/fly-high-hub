// CC-Sim: "Mein Account" aus dem Spiel bietet in der Spielerauswahl nur die Karten des Kontos an (16.12.2026).
// Run: node tools/cc/own-test.cjs [hub-root]   (braucht playwright). Ohne echten Mitschnitt: das Konto kommt als
// Scan-Datei mit 12 Spielern über HFH.ccApi().scanImport, so wie cc/kontotake.js es nach dem Umrechnen übergibt.
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
(async () => {
  await new Promise(k => server.listen(0, '127.0.0.1', k)); const BASE = `http://127.0.0.1:${server.address().port}`;
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 1400, height: 900 }, locale: 'en-US' });
  const p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e.message || e)));
  await p.addInitScript(() => { try { localStorage.setItem('hfh-cc-sim-v1:tutOff', 'true'); } catch (e) {} });
  const open = async () => {
    await p.goto('about:blank'); await p.goto(BASE + '/cc/index.html#lineup', { waitUntil: 'load' });
    await p.waitForFunction(() => window.HFH && HFH.ccApi && HFH.ccApi().S && document.getElementById('sbPick'), null, { timeout: 60000 });
    await p.waitForTimeout(1200); await p.evaluate(() => { const s = document.getElementById('tutSkip'); if (s) s.click(); });
  };
  const strip = async () => {
    await p.evaluate(() => { if (!document.getElementById('psel')) document.getElementById('sbPick').click(); }); await p.waitForSelector('#psel .ps-row'); await p.waitForTimeout(250);
    return p.evaluate(() => { const o = document.getElementById('psOwn'); return { ids: [...document.querySelectorAll('#psel .pscard')].map(x => +x.dataset.id), btn: !!o, on: !!o && o.classList.contains('on'), no: document.querySelectorAll('#psel .pscard.noown').length }; });
  };
  await open();
  let s = await strip(); const ALL = s.ids.length;
  ok(ALL > 100 && !s.btn, `ohne Konto: alle ${ALL} Karten, kein Schalter`);
  // the account from the game: every third card of the version
  const mine = s.ids.filter((id, i) => i % 3 === 0).slice(0, 12);
  await p.evaluate(ids => HFH.ccApi().scanImport({ hfhscan: 1, src: 'mitschnitt', players: ids.map(id => ({ id, lv: 80 })) }), mine);
  await p.waitForTimeout(400); s = await strip();
  ok(s.btn && s.on && s.ids.length === mine.length && s.ids.every(id => mine.includes(id)), `Konto aus dem Spiel: nur die ${mine.length} eigenen Karten, Schalter an`);
  await p.click('#psOwn'); s = await strip();
  ok(!s.on && s.ids.length === ALL && s.no === ALL - mine.length, `Schalter aus: alle ${ALL} Karten, ${s.no} als "nicht im Besitz" markiert`);
  await open(); s = await strip();
  ok(!s.on && s.ids.length === ALL, 'die Wahl bleibt nach dem Neuladen');
  await p.click('#psOwn'); s = await strip();
  ok(s.on && s.ids.length === mine.length, 'Schalter wieder an: nur eigene');
  // an import from before this change left no mark: the note of cc/kontotake.js stands in
  await p.evaluate(n => { const A = HFH.ccApi(), o = A.S.profiles.mine.own; delete o.game; delete o.gameRar; delete o.only; A.save(); localStorage.setItem('hfh:konto:last', JSON.stringify({ t: Date.now(), info: { players: n } })); }, mine.length);
  await open(); s = await strip();
  ok(s.on && s.ids.length === mine.length, 'alter Import ohne Marke: trotzdem nur eigene');
  await p.evaluate(() => HFH.ccApi().switchProfile('lab')); await p.waitForTimeout(400); s = await strip();
  ok(!s.btn && s.ids.length === ALL, 'Testlabor: alle Karten, kein Schalter');
  // a scan of "only SP, UR and SSR" says nothing about SR, R and N: they stay on offer
  await p.evaluate(() => HFH.ccApi().switchProfile('mine')); await p.waitForTimeout(300);
  const part = await p.evaluate(ids => { const A = HFH.ccApi(); A.scanImport({ hfhscan: 1, only: ['SP', 'UR', 'SSR'], players: ids.filter(id => ['SP', 'UR', 'SSR'].includes(A.ch(id).rarity)).map(id => ({ id, lv: 80 })) });
    return { rar: A.S.profiles.mine.own.gameRar }; }, mine);
  await p.waitForTimeout(300); s = await strip();
  const low = await p.evaluate(ids => ids.filter(id => ['SR', 'R', 'N'].includes(HFH.ccApi().ch(id).rarity)).length, s.ids);
  ok(part.rar.join() === 'SP,UR,SSR' && low > 20 && s.on, `Teil-Scan (SP, UR, SSR): ${low} SR/R/N-Karten bleiben wählbar`);
  ok(!errs.length, 'keine Seitenfehler' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); server.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
