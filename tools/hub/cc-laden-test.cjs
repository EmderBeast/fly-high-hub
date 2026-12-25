// CC-Seite: Was erst bei Bedarf lädt (cc/data/, geteilt von tools/cc-schlank.py), kommt im Browser zur rechten Zeit (23.12.2026).
// Aufruf: node tools/hub/cc-laden-test.cjs [hub-root]   (braucht playwright; ob die Dateien zueinander passen, prüft cc-teile-test.cjs ohne Browser)
//   1. mit Datensparen lädt nichts vorab, und jede Unterseite und jedes Fenster holt sich selbst, was es braucht (jedes Mal mit frischer Seite)
//   2. klappt das Laden nicht: Meldung mit „nochmal“ statt leerer Fläche, in der Seite und als Fenster; mit Netz geht es danach weiter.
//      Fehlen nur Texte, ohne die es auch geht, kommt die Ansicht ohne sie
//   3. ohne Datensparen ist kurz nach dem Start alles da (Leerlauf), eine Unterseite braucht dann keine neue Datei
//   4. gibt es seit dem Laden eine neue Fassung (die alte Datei gibt es nicht mehr), sagt die Seite das und lädt sich auf Knopfdruck neu
//   5. erster Besuch: Der Rundgang öffnet sich von selbst, ohne vorher etwas nachzuladen
//   6. was ein Spieler tut, während etwas lädt: ungeduldig zweimal tippen, Zurück drücken, das Fenster schließen, die Sprache zurückstellen, den Rundgang
//      öffnen, ein Team aus „Für dich“ oder dem Scanner holen. Und das Netz hängt, ohne dass eine Anfrage scheitert
const {chromium} = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml'};
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, {'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream'}); fs.createReadStream(f).pipe(r);
});
global.window = {}; eval(fs.readFileSync(path.join(ROOT, 'me', 'data.js'), 'utf8')); const D = window.HFHME; delete global.window;
// ein Team, wie „Für dich“ (me/app.js) und der Scanner es übergeben: reg gl oder jp, id = Karte, um die es gebaut ist
const row = (reg, id) => { const x = D.cc[reg].find(r => r[0] === id); return {name: D.cards[id][0], pt: id, sp: x[4], team: {slots: Object.fromEntries(x[5].map((q, i) => [i + 1, q])), libero: x[7], bench: [], subs: [], coach: null}}; };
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
  // die Seite frisch laden; save: Datensparen; prof: Bestteams oder ein volles eigenes Team; kurz: aus den 20 Sekunden, nach denen „dauert lange“ kommt,
  // wird eine; ls: so steht es schon im Speicher; teil: [welche Datei, wie viele Millisekunden später, oder eine Funktion, auf die sie wartet]
  const open = async ({save, prof, real, kurz, ls, teil} = {}) => {
    const c = await b.newContext({viewport: {width: 390, height: 844}, locale: 'en-US', isMobile: true, hasTouch: true, serviceWorkers: 'block', reducedMotion: 'reduce'}), p = await c.newPage();
    p.errs = []; p.got = []; p.on('pageerror', e => p.errs.push(String(e.message || e))); p.on('request', r => { if (/\/cc\/data\//.test(r.url())) p.got.push(r.url().replace(/.*\/data\//, '')); });
    await p.addInitScript(([save, real]) => { if (save) Object.defineProperty(navigator, 'connection', {value: {saveData: true}}); if (real) Object.defineProperty(Navigator.prototype, 'webdriver', {get: () => false}); }, [!!save, !!real]);
    if (kurz) await p.addInitScript(() => { const st = window.setTimeout; window.setTimeout = (f, ms, ...a) => st(f, ms === 20000 ? 700 : ms, ...a); });
    if (ls) await p.addInitScript(o => { if (!sessionStorage.once) { sessionStorage.once = 1; for (const k in o) (k === 'hfh:scan:handoff' ? sessionStorage : localStorage).setItem(k, o[k]); } }, ls);
    if (teil) await p.route('**/cc/data/**', async r => { if (teil[0].test(r.request().url())) await (typeof teil[1] === 'function' ? teil[1](p) : new Promise(z => setTimeout(z, teil[1]))); r.continue().catch(() => {}); });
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
    await q.evaluate(click('#sbCoach')); await wait(q, "!!document.querySelector('.hfh-lzw .btn')"); await q.mouse.click(12, 12); ok('nach der Meldung schließt auch ein Tipp daneben', await wait(q, "!document.querySelector('.hfh-lz')", 3000));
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
    p.on('load', () => loads++); const neu = msg && p.waitForEvent('load', {timeout: 20000}).catch(() => 0); if (msg) await p.evaluate(click('.hfh-lz .btn')); await neu; await p.waitForTimeout(1000); /* ein ausgelasteter Rechner braucht zum Neuladen mehr als 2,5 Sekunden; danach darf es kein zweites Mal laden */ ok(`neue Fassung der Seite (${teil}): sie sagt es und lädt sich auf Knopfdruck neu`, msg && loads === 1); await p.context().close();
  }
  { // direkt nach dem Hochladen antwortet Cloudflare rund eine Minute lang mal aus dem alten, mal aus dem neuen Stand (gemessen am 24.12.2026)
    const p = await open({save: true, prof: 'best'}); let n = 0, neu = false; await p.route('**/cc/data/ui.*.js', r => n++ < 2 ? r.fulfill({status: 404}) : r.continue());
    await p.evaluate(nav('inv')); const da = await wait(p, `(window.__neu = window.__neu || /newer version/.test((document.querySelector('.hfh-lz') || {}).textContent), !document.querySelector('.hfh-lz') && ${SIDE})`, 9000); neu = await p.evaluate(() => window.__neu);
    ok('eine Datei fehlt nur kurz (Hochladen läuft noch): die Seite fragt von selbst nach', da && !neu && n === 3, `${n} Anfragen`); await p.context().close();
  }
  { // 5
    const p = await open({real: true, save: true}), tut = await wait(p, "!!document.getElementById('tut')", 8000);
    ok('erster Besuch: Der Rundgang kommt von selbst, ohne Nachladen', tut && !p.got.length && !p.errs.length, [...p.got, ...p.errs].join(' ')); await p.context().close();
  }
  { // 6 (jede Datei braucht hier so lange, wie dabei steht)
    const warte = ms => new Promise(z => setTimeout(z, ms)), los = (p, re, ms) => p.route('**/cc/data/**', async r => { if (re.test(r.request().url())) await warte(ms); r.continue().catch(() => {}); });
    const tipp = async (p, s) => { const q = await p.locator(s).first().boundingBox(); await p.touchscreen.tap(q.x + q.width / 2, q.y + q.height / 2); };
    const NOTE = "!!document.querySelector('.hfh-lzw')", KEINE = "!document.querySelector('.hfh-lz')";
    const FAELLE = [
      async () => { const p = await open({save: true, prof: 'best'}); await los(p, /./, 900); await p.locator('#sbCoach').scrollIntoViewIfNeeded(); const q = await p.locator('#sbCoach').boundingBox(), tap = () => p.touchscreen.tap(q.x + q.width / 2, q.y + q.height / 2);
        await tap(); await warte(250); await tap(); ok('ungeduldig zweimal getippt: das Fenster kommt trotzdem', await wait(p, `${KEINE} && ${win('#cmT')}`, 8000), p.errs.join(' | ')); await p.context().close(); },
      async () => { const p = await open({save: true, prof: 'best'}), url = p.url(); await los(p, /./, 1500); await p.locator('#sbCoach').scrollIntoViewIfNeeded(); await tipp(p, '#sbCoach'); await warte(400); const vor = await p.evaluate(NOTE);
        await p.evaluate(() => { history.back(); }); await warte(500); const hier = p.url() === url && await p.evaluate(KEINE).catch(() => false); await warte(1800);
        ok('Zurück, während ein Fenster lädt: der Hinweis geht zu, die Seite bleibt', vor && hier && !await p.evaluate(win('#cmT')).catch(() => true), `${vor} ${hier} ${p.url()}`); await p.context().close(); },
      async () => { const p = await open({save: true, prof: 'best'}); await los(p, /potread/, 1200); await p.evaluate(WEGE.find(w => w[0] === 'Spieler')[2]); await wait(p, NOTE); await wait(p, 'HFH.X_UI && HFH.X_CSS'); await warte(200); const weg = await p.evaluate("(x => { if (x) x.click(); return !!x; })(document.querySelector('.hfh-lzx'))");
        await wait(p, 'HFH.X_READ', 5000); await p.evaluate(() => HFH.ccApi().renderAll()); await warte(300); const zu = await p.evaluate(`!${win('#pmT')} && ${KEINE} && !HFH.ccApi().S.modal`);
        await p.evaluate(WEGE.find(w => w[0] === 'Spieler')[2]); ok('Spieler-Fenster beim Laden geschlossen: es bleibt zu, der nächste Klick öffnet es', weg && zu && await wait(p, win('#pmT'), 4000), `${weg} ${zu}`); await p.context().close(); },
      async () => { const p = await open({save: true}); await los(p, /i18n_/, 900); await p.evaluate(() => { document.querySelector('.snav .ld-list [data-lang="fr"]').click(); document.querySelector('.snav .ld-list [data-lang="en"]').click(); }); await warte(1500);
        const s = await p.evaluate(() => [...document.querySelectorAll('.langdd')].map(x => [x.querySelector('.ld-btn span').textContent, x.querySelector('.ld-btn').getAttribute('aria-busy'), x.querySelector('[aria-selected="true"]').dataset.lang].join()));
        ok('Sprache doch nicht gewechselt: das Menü zeigt wieder die alte', s.length > 0 && s.every(x => x === 'English,,en') && await p.evaluate("HFH.LANG === 'en'"), s.join(' ')); await p.context().close(); },
      async () => { const p = await open({save: true, prof: 'best', kurz: true}); let n = 0; await p.route('**/cc/data/ui.*', r => { if (n++ > 1) r.continue(); }); // die ersten zwei Anfragen bekommen nie eine Antwort
        await p.evaluate(click('#sbCoach')); const sagt = await wait(p, "/taking a while/.test((document.querySelector('.hfh-lzw') || {}).textContent) && !!document.querySelector('.hfh-lzw .btn')", 6000);
        if (sagt) await p.evaluate(click('.hfh-lzw .btn')); await warte(100); await p.keyboard.press('Escape'); ok('nach „nochmal“ schließt Escape den Hinweis weiter', sagt && await wait(p, KEINE, 2000));
        await p.evaluate(click('#sbCoach')); await wait(p, "!!document.querySelector('.hfh-lzw .btn')", 6000); await p.evaluate(click('.hfh-lzw .btn')); ok('das Netz hängt: nach einer Weile sagt sie es, „nochmal“ lädt neu', await wait(p, `${KEINE} && ${win('#cmT')}`, 6000), n + ' Anfragen'); await p.context().close(); },
      async () => { const p = await open({save: true, prof: 'best', kurz: true}); await los(p, /\/ui\./, 2500); await p.evaluate(click('#sbCoach')); const sagt = await wait(p, "/taking a while/.test((document.querySelector('.hfh-lzw') || {}).textContent)", 6000);
        ok('kommt die Antwort doch noch, öffnet sich das Fenster ohne „nochmal“', sagt && await wait(p, `${KEINE} && ${win('#cmT')}`, 6000), p.got.filter(x => /^ui/.test(x)).length + ' Anfragen'); await p.context().close(); },
      async () => { const p = await open({save: true}); await los(p, /./, 1200); await p.evaluate(nav('inv')); await wait(p, "!!document.querySelector('#side .hfh-lz')"); await p.evaluate(click('#tutBtn')); await warte(300); const frueh = await p.evaluate(win('#tut'));
        const da = await wait(p, win('#tut'), 8000), n = await p.evaluate(() => (document.querySelector('#tut .tut-card') || {}).innerText || ''); ok('„Rundgang“ gedrückt, während die Seite lädt: er wartet und zeigt alle Schritte', !frueh && da && !/1 (of|von) 1\b/.test(n), JSON.stringify([frueh, n.split('\n')[0]])); await p.context().close(); },
      async () => { const p = await open({save: true}); let off = true; await p.route('**/cc/data/**', r => off ? r.abort() : r.continue()); await p.evaluate(nav('inv')); await wait(p, "!!document.querySelector('#side .hfh-lz .btn')"); await p.evaluate(click('#tutBtn'));
        ok('„Rundgang“ ohne Netz: ein Hinweis sagt, woran es liegt', await wait(p, "!!document.querySelector('.hfh-lzw .btn')", 3000)); off = false; await p.evaluate("document.querySelector('.hfh-lzw .btn, #tutBtn').click()");
        const da = await wait(p, win('#tut'), 6000), s = await p.evaluate(() => [((document.querySelector('#tut .tut-card') || {}).innerText || '').split('\n')[0], !!document.querySelector('.hfh-lz')]); ok('mit Netz kommt erst die Seite, dann der Rundgang mit allen Schritten', da && !s[1] && !/1 (of|von) 1\b/.test(s[0]), JSON.stringify(s)); await p.context().close(); },
      async () => { const p = await open({save: true}), team = row('gl', 5501), ids = [...Object.values(team.team.slots), team.team.libero]; await p.route('**/cc/data/tierlisten.*', r => r.abort()); // die gemessene Ausrüstung kommt nicht
        const gib = async eigene => { await p.evaluate(([t, ids, eigene]) => { const A = HFH.ccApi(); document.querySelectorAll('.toast').forEach(x => x.remove()); if (eigene) for (const id of ids) A.S.profiles.mine.roster[id] = Object.assign(A.PL(id), {lv: 70});
          sessionStorage.setItem('hfh:scan:handoff', JSON.stringify(Object.assign({v: 2, t: Date.now(), src: 'me', reg: 'gl', run: false, est: 0, vals: {}}, t))); dispatchEvent(new Event('focus')); }, [team, ids, eigene]);
          await wait(p, "!sessionStorage.getItem('hfh:scan:handoff') && !!document.querySelector('.toast')", 8000); return p.evaluate(() => [...document.querySelectorAll('.toast')].map(x => x.innerText).join(' ')); };
        const ohne = await gib(false), mit = await gib(true); ok('fehlt die gemessene Ausrüstung, sagt sie es, aber nur bei Karten ohne eigene Werte', /standard values/.test(ohne) && /Team added/.test(mit) && !/standard values/.test(mit), JSON.stringify([ohne, mit])); await p.context().close(); },
    ];
    for (const src of ['scan', 'me']) for (const [was, re, ms] of [['die Ansicht kommt später', /\/soon\./, 1800], ['ihre Fenster kommen später', /\/ui\./, 3500], ['die Teams kommen später', /tierlisten/, 1800], ['alles kommt gleich', /^$/, 0]]) FAELLE.push(async () => {
      const team = row('gl', 5501), h = Object.assign({v: 2, t: Date.now(), src: src === 'me' ? 'me' : undefined, reg: 'gl', run: false, est: 0, vals: {}}, team, {name: 'Probe'});
      // „Für dich“ sagt nach 0,7 s, dass die Ausrüstung noch lädt. Die Datei kommt darum erst nach diesem Satz: Mit fester Wartezeit war sie auf einer langsamen
      // Maschine manchmal schon da, bevor die Seite etwas sagen musste (24.12.2026)
      let gesagt; const satz = src === 'me' && /Teams/.test(was) && (p => gesagt = gesagt || wait(p, "/on its way/.test(document.body.innerText)", 12000));
      const p = await open({save: true, ls: {'hfhcc.soon': 'true', 'hfh:scan:handoff': JSON.stringify(h)}, teil: [re, satz || ms]});
      const sagt = !satz || await satz(p), weg = await wait(p, "!sessionStorage.getItem('hfh:scan:handoff')", 15000); await wait(p, 'HFH.X_SOON', 8000); await warte(700);
      const s = await p.evaluate(() => { const S = HFH.ccApi().S; return {name: S.teamName, soon: !!(HFH.soonCur && HFH.soonCur()) || !!document.querySelector('.pf-soon.on, .pf-soon[aria-pressed="true"]'), slot: (S.team.slots[1] || {}).id, note: !!document.querySelector('.hfh-lz')}; });
      ok(`„Bald in Global“ war an, Team aus ${src === 'me' ? '„Für dich“' : 'dem Scanner'} (${was}): das Team ist offen`, sagt && weg && !s.soon && !s.note && /^Probe/.test(s.name) && s.slot === team.team.slots[1], JSON.stringify([sagt, weg, s])); await p.context().close(); });
    const eins = async () => { for (let f; (f = FAELLE.shift());) await f().catch(e => ok('Ablauf', false, String(e.message).split('\n')[0])); }; await Promise.all([eins(), eins(), eins()]);
  }
  await b.close(); server.close(); console.log(bad ? `\n${bad} Prüfung(en) rot` : '\nNachladen in Ordnung.'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
