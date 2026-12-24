// CC-Sim (24.12.2026): Was die Seite von selbst sagt, muss stimmen und dort stehen, wo man es braucht.
//   1. Erster Besuch: Es kam bei jedem Öffnen die Meldung „Position 1 ist leer.“, weil die Seite sofort ein leeres Team rechnen wollte. Auf Knopfdruck kommt sie weiter.
//   2. „Bald in Global“ sagt es, solange seine Zahlen noch mit älteren Global-Bestteams gerechnet sind, und schweigt, sobald das neue Team in der Zeitachse steht.
//   3. Tierliste: Der Hinweis auf neuere Bestteams steht offen da, nicht nur hinter dem „?“, und nennt nur Karten, die wirklich noch fehlen.
// Run: node tools/cc/hinweise-test.cjs [hub-root]   (braucht playwright). Ohne private Daten.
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
  await new Promise(k => server.listen(0, '127.0.0.1', k)); const BASE = `http://127.0.0.1:${server.address().port}`, b = await chromium.launch();
  for (const lang of ['de', 'en']) {
    const c = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: lang === 'de' ? 'de-DE' : 'en-US', serviceWorkers: 'block' }), p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e.message || e)));
    await p.addInitScript(l => { try { localStorage.setItem('hfh:lang', l); localStorage.setItem('hfh-cc-sim-v1:tutOff', 'true'); } catch (e) { /* ohne Speicher */ }
      window.__toast = []; const app = Node.prototype.appendChild; Node.prototype.appendChild = function (n) { if (n && n.className === 'toast') window.__toast.push(n.textContent); return app.call(this, n); }; }, lang);
    await p.goto(BASE + '/cc/index.html#lineup', { waitUntil: 'load' }); await p.waitForFunction(() => window.HFH && HFH.ccApi && HFH.ccApi().S && document.querySelector('.pf-soon'), null, { timeout: 60000 }); await p.waitForTimeout(1200);

    const first = await p.evaluate(() => window.__toast.slice()); ok(!first.length, `${lang}: Der erste Besuch öffnet ohne Meldung${first.length ? ', kam: ' + first.join(' | ') : ''}`);
    await p.evaluate(() => { const x = document.querySelector('[data-act="run"], #btnRun, #runBtn') || [...document.querySelectorAll('button')].find(x => /^(Simulieren|Simulate)$/i.test(x.textContent.trim())); x.click(); }); await p.waitForTimeout(200);
    ok((await p.evaluate(() => window.__toast.slice())).length === 1, `${lang}: Wer mit leerem Team auf „Simulieren“ tippt, bekommt weiter gesagt, was fehlt`);

    await p.click('.pf-soon'); await p.waitForSelector('.cs-up-intro', { timeout: 15000 });
    const week = o => p.evaluate(async o => {   // Hinweis und was dafür spricht: steht das Global-Team der Woche in der Zeitachse?
      const t = document.querySelector(`[data-sopp="${o}"]`) || document.querySelectorAll('.tabs [role=tab], .tt')[['receive', 'power', 'quick', 'block'].indexOf(o)]; if (t) t.click(); await new Promise(k => setTimeout(k, 500));
      const n = document.querySelector('.cs-newer'), key = l => [...new Set(l.filter(Boolean).map(Number))].sort((a, b) => a - b).join(), T = HFH.BEST_GL(o), segs = HFH.SOON.tl[o];
      return { on: !!n && n.offsetHeight > 0, text: n ? n.innerText : '', inside: segs.some(g => key([...g.s, ...g.e, g.li, ...(g.x || [])]) === key(T.ids)), sc: T.sc }; }, o);
    for (const o of ['receive', 'power', 'quick', 'block']) { const w = await week(o); ok(w.on ? !w.inside && w.text.includes(String(Math.round(w.sc))) : true, `${lang}: „Bald in Global“ gegen ${o}: ${w.on ? 'nennt das neuere Team mit ' + Math.round(w.sc) + ' Mio.' : 'kein Hinweis'}`); }
    // beide Fälle erzwingen: das Global-Team steht in der Achse (kein Hinweis), dann ein schwächeres anderes Team (Hinweis)
    const set = same => p.evaluate(same => { const T = HFH.BEST_GL('receive'), now = HFH.SP_ORDER.indexOf(HFH.GLOBAL_LAST), g = HFH.SOON.tl.receive.find(g => g.a <= now && now <= g.b); g.e = T.ids.slice(0, 6); g.s = T.ids.slice(0, 6); g.li = same ? T.ids[6] : null; g.x = same ? T.ids.slice(7) : []; g.sc = same ? T.sc : T.sc / 1.2; }, same);
    await week('power'); await set(true); ok(!(await week('receive')).on, `${lang}: Steht das Global-Team in der Zeitachse, kommt kein Hinweis`);
    await week('power'); await set(false); const w = await week('receive'); ok(w.on && /20[,.]0/.test(w.text), `${lang}: Ist es dort noch nicht, sagt die Seite, um wie viel es stärker ist (${w.text.slice(0, 90)} …)`);
    await p.click('.pf-soon').catch(() => {});

    await p.evaluate(() => { const n = [...document.querySelectorAll('button, a')].find(x => /^(CC-)?Tier ?list$/i.test(x.textContent.trim())); n.click(); }); await p.waitForTimeout(900);
    const t = await p.evaluate(() => { const e = document.querySelector('.tl3-since'), have = (HFH.TIER2.gl || []).map(x => HFH.shortName(HFH.DATA.charById[x.id].name)); if (!e) return null;
      const m = /(?:Noch nicht in der Liste|Not in the list yet): ([^.]+)\./.exec(e.innerText); return { hoch: e.offsetHeight, fehlt: m ? m[1].split(/, | und | and /) : [], have }; });
    ok(!t || t.hoch > 0, `${lang}: Tierliste: ${t ? 'Der Hinweis auf neuere Bestteams steht offen da' : 'kein Hinweis nötig'}`);
    ok(!t || t.fehlt.every(n => !t.have.includes(n)), `${lang}: Tierliste: „noch nicht in der Liste“ stimmt${t && t.fehlt.length ? ' (' + t.fehlt.join(', ') + ')' : ''}`);
    ok(!errs.length, `${lang}: keine Skriptfehler${errs.length ? ': ' + errs[0] : ''}`); await c.close();
  }
  await b.close(); server.close(); console.log(fail ? `${fail} Fehler` : 'alles in Ordnung'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
