// CC-Sim: Punktmacher mit den Wahlen "Punkt, sobald er auf dem Feld ist (einmal)" und "Punkt immer, solange er auf dem Feld ist"
// (4.63.306, 16.12.2026): Wechsel-Plan > Angriff zeigt beide, die Wahl wird gespeichert, kommt beim Motor an (finishPoint
// 'first' / 'court'), steht in den Match-Einstellungen und die Simulation läuft damit.
// Run: node tools/cc/punktmacher-test.cjs [hub-root]   (braucht playwright)
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  await new Promise(k => server.listen(0, '127.0.0.1', k)); const BASE = `http://127.0.0.1:${server.address().port}`;
  const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 1360, height: 900 }, locale: 'en-US' });
  const page = await c.newPage(), errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('dialog', d => d.dismiss());
  // Ein geschlossenes Fenster nimmt kurz danach seinen Eintrag aus dem Verlauf (hub/wache.js, history.back). Fällt das Neuladen genau hinein, bricht der Browser es ab
  const zu = () => page.waitForFunction(() => !(history.state || {}).hfhWin, null, { timeout: 20000 });
  await page.goto(BASE + '/cc/index.html'); await page.waitForTimeout(2500);
  await page.evaluate(() => { const x = document.querySelector('#advSw'); if (x && !x.classList.contains('on')) x.click(); });
  await page.getByText(/Best teams|Beste Teams/).first().click(); await page.waitForTimeout(1200);
  ok(await page.evaluate(() => document.querySelectorAll('#court .bslot:not(.empty)').length >= 6), 'a best team is on the court');
  await page.click('#sbSubs'); await page.waitForTimeout(300); await page.click('#spPlan'); await page.waitForTimeout(500);
  await page.click('#pwTab-attack'); await page.waitForTimeout(500);
  const has = await page.evaluate(() => !!document.querySelector('#finP'));
  ok(has, 'plan window shows the point maker choice');
  ok(await page.evaluate(() => /almost only meant for Tanaka/.test(document.querySelector('#pmodal .pm-body').innerText)), 'the hint says the point maker is almost only for Tanaka (R4)');
  // choose a point maker if none
  if (await page.evaluate(() => document.querySelector('#finP').disabled)) {
    await page.click('[data-ap="fin"]'); await page.waitForTimeout(300);
    await page.evaluate(() => { const x = [...document.querySelectorAll('[data-apc="fin"]')].find(y => y.dataset.id); x.click(); }); await page.waitForTimeout(300);
  }
  const opts = await page.evaluate(() => [...document.querySelectorAll('#finP option')].map(o => o.value + '=' + o.textContent));
  ok(opts.length === 5 && opts[3].startsWith('first=') && opts[4].startsWith('court='), 'five choices, first and court are there');
  for (const v of ['court', 'first']) {
    await page.selectOption('#finP', v); await page.waitForTimeout(300);
    ok(await page.evaluate(v => HFH.ccApi().S.team.finishPoint === v && document.querySelector('#finP').value === v, v), `choice ${v} is stored in the team`);
  }
  await page.click('#pmodal .pm-done'); await page.waitForTimeout(300);
  // reload: the choice is saved
  await zu(); await page.reload(); await page.waitForTimeout(2500);
  ok(await page.evaluate(() => HFH.ccApi().S.team.finishPoint === 'first' && !!HFH.ccApi().S.team.finisher), 'after a reload the choice is still there');
  ok(await page.evaluate(() => HFH.ccApi().simTeam().finishPoint === 'first'), 'the engine gets finishPoint first');
  await page.click('#sbSet'); await page.waitForTimeout(400);
  const lab = await page.evaluate(() => (document.querySelector('#apl-fin') || {}).textContent);
  ok(/sobald auf dem Feld|once he is on court/.test(lab || ''), 'match settings label: ' + lab);
  await page.click('#pmodal .pm-done'); await page.waitForTimeout(300);
  await page.selectOption('#sbRuns', '100'); await page.click('#sbSim');
  await page.waitForFunction(() => !document.querySelector('#sbSim.running'), null, { timeout: 180000 }).catch(() => {});
  await page.waitForTimeout(500);
  ok(await page.evaluate(() => /\d/.test((document.querySelector('#results') || {}).innerText || '')), '100 simulations give a result: ' + (await page.evaluate(() => (document.querySelector('#results') || {}).innerText || '')).replace(/\s+/g, ' ').slice(0, 90));
  await page.evaluate(() => {
    const t=HFH.ccApi().S.team;
    t.slots[4]={id:1105,lv:80,skill:{S1:3,S2:3,S3:3,S4:5},memory:null};
    t.finisher=null;
  });
  await page.click('#sbSet');
  await page.selectOption('#spikePlan','1105');
  await page.check('#spikeWait');
  ok(await page.evaluate(()=>{const t=HFH.ccApi().simTeam();return t.concedeFirst && t.spikePlan?.id===1105 && t.spikePlan.wait}), '0:1 plan reaches engine');
  await page.click('#pmodal .pm-done');
  await zu(); await page.reload();await page.waitForTimeout(2500);
  await page.click('#sbSet');await page.waitForSelector('#spikeWait');
  ok(await page.isChecked('#spikeWait') && await page.inputValue('#spikePlan')==='1105','Tanaka plan survives reload');
  await page.click('#qsConcede');
  ok(await page.evaluate(()=>!HFH.ccApi().simTeam().spikePlan),'turning off concede clears 0:1 plan');
  await page.click('#pmodal .pm-done');
  ok(!errs.length, 'no script errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); server.close(); console.log(fails ? fails + ' failed' : 'all ok'); process.exitCode = fails ? 1 : 0;
})();
