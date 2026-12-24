// CC-Seite: Was erst bei Bedarf lädt (cc/data/, geteilt von tools/cc-schlank.py), kommt im Browser zur rechten Zeit (23.12.2026).
// Aufruf: node tools/hub/cc-laden-test.cjs [hub-root]   (braucht playwright; ob die Dateien zueinander passen, prüft cc-teile-test.cjs ohne Browser)
//   1. mit Datensparen lädt nichts vorab, und jede Unterseite und jedes Fenster holt sich selbst, was es braucht (jedes Mal mit frischer Seite)
//   2. klappt das Laden nicht: Meldung mit „nochmal“ statt leerer Fläche, in der Seite und als Fenster; mit Netz geht es danach weiter.
//      Fehlen nur Texte, ohne die es auch geht, kommt die Ansicht ohne sie
//   3. ohne Datensparen ist kurz nach dem Start alles da (Leerlauf), eine Unterseite braucht dann keine neue Datei
//   4. gibt es seit dem Laden eine neue Fassung (die alte Datei gibt es nicht mehr), sagt die Seite das und lädt sich auf Knopfdruck neu
//   5. erster Besuch: Der Rundgang öffnet sich von selbst, ohne vorher etwas nachzuladen
const {chromium} = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml'};
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, {'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream'}); fs.createReadStream(f).pipe(r);
});
let bad = 0; const ok = (name, x, more = '') => { console.log((x ? 'ok     ' : 'FEHLER ') + name + (more ? '  ' + more : '')); if (!x) bad++; };

// --- was sich öffnen lässt: Name, Weg (läuft in der Seite), woran man sieht, dass es da ist
const nav = t => `document.querySelector('#snav [data-nav="${t}"]').click()`, SIDE = "document.querySelector('#side').innerText.length > 120";
const click = s => `document.querySelector('${s}').click()`, win = s => `!!document.querySelector('${s}')`;
const SOON = "(HFH.X_SOON || !HFH.part('X_SOON')) && !document.querySelector('.hfh-lzw') && !!document.querySelector('.pf-soon[aria-pressed=\"true\"]')";
const LOSS = "/loses [\\d.]+ % without it/.test((document.querySelector('details.ttd .ttd-in') || {}).innerText)";   // hub/teamtested.js holt sie mit den Texten der Seite
const WEGE = [
  ...['inv', 'coach', 'pots', 'rcalc', 'tier', 'pteam', 'rules', 'io', 'news'].map(t => ['Seite ' + t, 'best', nav(t), SIDE]),
  ['Spieler', 'best', click('#court [data-kind="slot"][data-idx="1"]'), win('#pmT')],
  ['Coach', 'best', click('#sbCoach'), win('#cmT')],
  ['Match-Einstellungen', 'best', click('#sbSet'), win('#qsT')],
  ['Rating', 'best', click('#sbRate'), win('#gwT')],
  ['Bonds', 'best', click('#sbBond'), win('#gwT')],
  ['Wechsel-Plan', 'best', click('#sbSubs') + ';' + click('#spPlan'), win('#pwT')],
  ['„?“ eines Bestteams', 'best', click('[data-why]'), win('.why-bg')],
  ['„?“ des eigenen Teams', 'mine', click('[data-mwhy]'), win('.why-bg')],
  ['„Warum passen sie zusammen?“', 'best', click('[data-fit]'), win('.why-bg')],
  ['„Im Spiel getestet?“ mit den Verlust-Zahlen', 'best', click('details.ttd summary'), LOSS],
  ['Match', 'best', click('#sbPlay'), win('#play')],
  ['Bald in Global', 'mine', click('.pf-soon'), SOON],
];

(async () => {
  await new Promise(go => server.listen(0, '127.0.0.1', go)); const BASE = `http://127.0.0.1:${server.address().port}`;
  const b = await chromium.launch();
  // die Seite frisch laden; save: Datensparen; prof: Bestteams oder ein volles eigenes Team
  const open = async ({save, prof, real} = {}) => {
    const c = await b.newContext({viewport: {width: 390, height: 844}, locale: 'en-US', isMobile: true, hasTouch: true, serviceWorkers: 'block', reducedMotion: 'reduce'}), p = await c.newPage();
    p.errs = []; p.got = []; p.on('pageerror', e => p.errs.push(String(e.message || e))); p.on('request', r => { if (/\/cc\/data\//.test(r.url())) p.got.push(r.url().replace(/.*\/data\//, '')); });
    await p.addInitScript(([save, real]) => { if (save) Object.defineProperty(navigator, 'connection', {value: {saveData: true}}); if (real) Object.defineProperty(Navigator.prototype, 'webdriver', {get: () => false}); }, [!!save, !!real]);
    await p.goto(BASE + '/cc/', {waitUntil: 'load'}); await p.waitForFunction(() => window.HFH && HFH.ccApi && document.querySelector('.teamtabs'), null, {timeout: 60000});
    if (prof) {
      await p.evaluate(prof => { const A = HFH.ccApi(); A.switchProfile('best'); if (prof === 'best') return; const t = A.clone(A.S.teams[0].team); A.switchProfile('mine'); A.S.team = A.S.teams[A.S.cur].team = t; A.S.result = null; A.save(); A.renderAll(); }, prof);
      await p.waitForTimeout(400); await p.evaluate(() => { const A = HFH.ccApi(); if (!A.S.result && !A.S.running) A.runSim(); });
      await p.waitForFunction(() => HFH.ccApi().S.result && !HFH.ccApi().S.running, null, {timeout: 60000}); await p.waitForTimeout(100);
    }
    return p;
  };
  const da = p => p.evaluate(() => Object.keys(HFH).filter(k => /^X_/.test(k)));
  const wait = (p, js, ms = 30000) => p.waitForFunction(js, null, {timeout: ms}).then(() => true, () => false);

  { // 1
    const todo = WEGE.slice(), one = async () => { for (let w; (w = todo.shift());) {
      const p = await open({save: true, prof: w[1]}), before = await da(p); let msg = before.length ? 'schon vorher geladen: ' + before : '';
      await p.evaluate(w[2]).catch(e => { msg = 'Weg geht nicht: ' + String(e.message).split('\n')[0]; });
      if (!msg && !await wait(p, `(${w[3]}) && !document.querySelector('.hfh-lz')`)) msg = 'kommt nicht';
      await p.waitForTimeout(250); if (p.errs.length) msg += ' ' + p.errs.join(' | ');
      ok(w[0] + ' öffnet sich', !msg, msg || p.got.map(x => x.split('.')[0]).join(' ')); await p.context().close(); } };
    await Promise.all([one(), one()]);
  }
  { // 2
    const p = await open({save: true, prof: 'best'}); let off = true; const cut = async r => { if (!off) return r.continue(); if (/tierlisten/.test(r.request().url())) await new Promise(z => setTimeout(z, 500)); r.abort(); }; // eine Datei scheitert später als die andere
    await p.route('**/cc/data/**', cut);
    await p.evaluate(nav('tier')); ok('ohne Netz, Unterseite: Meldung mit „nochmal“', await wait(p, "!!document.querySelector('#side .hfh-lz .btn') && !!document.querySelector('#sBack')"));
    off = false; await p.evaluate(click('#side .hfh-lz .btn')); ok('mit Netz lädt „nochmal“ die Unterseite', await wait(p, `!document.querySelector('.hfh-lz') && ${SIDE}`)); await p.context().close();
    const q = await open({save: true, prof: 'best'}); off = true; await q.route('**/cc/data/**', r => off ? r.abort() : r.continue());
    await q.evaluate(click('#sbCoach')); ok('ohne Netz, Fenster: Meldung mit „nochmal“ und Schließen', await wait(q, "!!document.querySelector('.hfh-lzw .btn') && !!document.querySelector('.hfh-lzx')"));
    await q.keyboard.press('Escape'); ok('Escape schließt den Hinweis', await wait(q, "!document.querySelector('.hfh-lz')", 3000));
    await q.evaluate(click('#sbCoach')); await wait(q, "!!document.querySelector('.hfh-lzw .btn')"); off = false; await q.evaluate(click('.hfh-lzw .btn')); ok('mit Netz öffnet „nochmal“ das Fenster', await wait(q, "!document.querySelector('.hfh-lz') && !!document.querySelector('#cmT')"));
    ok('dabei keine Skriptfehler', !p.errs.length && !q.errs.length, [...p.errs, ...q.errs].join(' | ')); await q.context().close();
    const t = await open({save: true, prof: 'best'}); await t.route('**/cc/data/**', r => r.abort()); await t.evaluate(click('details.ttd summary'));
    ok('„Im Spiel getestet?“ kommt auch ohne die Verlust-Zahlen', await wait(t, "document.querySelectorAll('details.ttd .ttd-in > *').length > 2", 8000) && !await t.evaluate(LOSS) && !t.errs.length, t.errs.join(' | ')); await t.context().close();
    // „Bald in Global“ zeigt ihre Teams auch, wenn nur die Texte für ihre Fenster fehlen (offline: die lädt niemand vorab)
    const s = await open({save: true, prof: 'mine'}); await s.route('**/cc/data/soon_extra.*', r => r.abort());
    await s.evaluate(click('.pf-soon')); ok('„Bald in Global“ kommt auch ohne die Texte ihrer Fenster', await wait(s, SOON, 8000) && !s.errs.length, s.errs.join(' | ')); await s.context().close();
  }
  { // 3
    const p = await open(), all = await p.evaluate(() => ['X_UI', 'X_CSS', 'X_PLAY', 'X_WHY', 'X_TIER', 'X_GUIDE', 'X_FIT', 'X_READ', 'X_SOON'].filter(k => HFH.part(k)));
    ok('ohne Datensparen ist alles kurz nach dem Start da', all.length > 0 && await wait(p, `${JSON.stringify(all)}.every(k => HFH[k])`), all.join(' '));
    const n = p.got.length; await p.evaluate(nav('tier')); await wait(p, `!document.querySelector('.hfh-lz') && ${SIDE}`); ok('danach lädt eine Unterseite nichts mehr', p.got.length === n, p.got.slice(n).join(' '));
    ok('dabei keine Skriptfehler', !p.errs.length, p.errs.join(' | ')); await p.context().close();
  }
  for (const [teil, weg] of [['ui', nav('inv')], ['play', click('#sbPlay')]]) { // 4 (ui holt der Lader als Text, play als Skript)
    const p = await open({save: true, prof: 'best'}); let loads = 0; await p.route(`**/cc/data/${teil}.*.js`, r => r.fulfill({status: 404}));
    await p.evaluate(weg); const msg = await wait(p, "/newer version/.test((document.querySelector('.hfh-lz') || {}).textContent) && !!document.querySelector('.hfh-lz .btn')", 8000);
    p.on('load', () => loads++); if (msg) await p.evaluate(click('.hfh-lz .btn')); await p.waitForTimeout(2500); ok(`neue Fassung der Seite (${teil}): sie sagt es und lädt sich auf Knopfdruck neu`, msg && loads === 1); await p.context().close();
  }
  { // 5
    const p = await open({real: true, save: true}), tut = await wait(p, "!!document.getElementById('tut')", 8000);
    ok('erster Besuch: Der Rundgang kommt von selbst, ohne Nachladen', tut && !p.got.length && !p.errs.length, [...p.got, ...p.errs].join(' ')); await p.context().close();
  }
  await b.close(); server.close(); console.log(bad ? `\n${bad} Prüfung(en) rot` : '\nNachladen in Ordnung.'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
