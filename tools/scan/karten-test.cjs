#!/usr/bin/env node
/* „Meine Karten“ in der Hülle, am Handy und am PC (24.12.2026). node tools/scan/karten-test.cjs [hub-root]   (braucht playwright, rund 15 s)
   Anlass: Am Handy standen zwei Karten je Reihe, 167 Karten waren 36 Bildschirme lang, und der Knopf zum Team stand nur ganz oben.
   Geprüft wird:
   - vier Karten je Reihe, die Seite ist höchstens zwölf Bildschirme lang, jede Karte steht genau einmal da, nach Seltenheit
   - zugeklappt: was es in Global noch nicht gibt (nicht für JP-Spieler und nicht, wenn man so eine Karte hat) und N und R mit dem Haken von „Für dich“
   - ein Tipp markiert (auch mit der Tastatur), die Zahlen stimmen, „alle“, „keine“ und „Alle abwählen“ lassen sich zurücknehmen
   - die Leiste mit Zahl und Knopf ist immer zu sehen und liegt frei, auch über dem runden Knopf der Hülle
   - „Bestes Team suchen“ führt in den Simulator, der mit genau diesen Karten sofort sucht
   - was der Simulator sonst noch kennt, geht dabei nie verloren, steht aber als Zeile da. Abgewählt gilt auf beiden Seiten, ein Fehltipp und „Rückgängig“ kosten keine Karte
   - gesucht wird in der Region, die jemand gewählt hat, hier oder im Simulator. Bei mehreren Spielkonten steht da, wessen Karten das sind
   - ein zweiter Tipp auf „keine“ oder „Alle abwählen“ kostet das Zurück nicht, eine Änderung in einem anderen Fenster schon: sie bekäme sonst den alten Stand
   - nichts läuft über den Rand (320 bis 1280 Pixel), keine Schrift unter 12 Pixel, Deutsch und Englisch ohne Lücke */
'use strict';
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t); };
const META = JSON.parse(fs.readFileSync(path.join(ROOT, 'scan', 'data', 'cards.json'), 'utf8')).cards, RAR = ['SP', 'UR', 'SSR', 'SR', 'R', 'N'];
const KARTEN = [5903, 2705, 1105, 1507, 1204, 1110, 1216, 1112, 1533, 1246, 1234, 1309, 1304, 1207, 1512, 1341, 1302, 1135, 2203, 3202, 1106, 2702];   // eine SP, sechs SSR, fünfzehn SR
const JP = 6001, JETZT = '2026-12-24T12:00:00Z';   // Kuroo (School Flag): an diesem Tag in Global noch nicht da

(async () => {
  await new Promise(done => server.listen(0, '127.0.0.1', done)); const BASE = `http://127.0.0.1:${server.address().port}`, b = await chromium.launch(), fehler = [];
  const open = async ({ w = 390, h = 844, lang = 'en', own = KARTEN, ls = {}, hash = 'scan/account' } = {}) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, locale: 'en-US', timezoneId: 'Europe/Berlin', serviceWorkers: 'block', hasTouch: w < 700, isMobile: w < 700 }); await c.clock.setFixedTime(new Date(JETZT));
    await c.route(u => u.hostname !== '127.0.0.1' && /^https?:/.test(u.protocol), r => r.abort());
    await c.addInitScript(o => { if (!sessionStorage.once) { sessionStorage.once = 1; for (const k in o) localStorage.setItem(k, typeof o[k] === 'string' ? o[k] : JSON.stringify(o[k])); } }, Object.assign({ 'hfh:lang': lang }, own ? { 'hfh:own': { v: 1, t: 1, chars: own } } : {}, ls));
    const p = await c.newPage(); p.on('pageerror', e => fehler.push(e.message)); await p.goto(`${BASE}/index.html#${hash}`);
    let f; for (let i = 0; i < 200 && !(f = p.frames().find(x => /\/scan\//.test(x.url()))); i++) await p.waitForTimeout(50);
    await f.waitForSelector('#accGrid [data-id]', { state: 'attached', timeout: 20000 }); await p.waitForTimeout(300); return { c, p, f };
  };
  const tun = (f, s) => f.evaluate(q => document.querySelector(q).click(), s), eigene = f => f.evaluate(() => JSON.parse(localStorage.getItem('hfh:own')).chars.slice().sort((x, y) => x - y)), sort = l => l.slice().sort((x, y) => x - y).join();
  const zahl = f => f.evaluate(() => [document.querySelector('#ownN').textContent, document.querySelector('#accN').textContent].join('/')), an = f => f.evaluate(() => [...document.querySelectorAll('#accGrid [data-id][aria-pressed=true]')].map(x => +x.dataset.id).sort((x, y) => x - y).join());
  // Die Leiste liegt ganz im sichtbaren Teil des Rahmens, und an allen Ecken des Knopfs trifft ein Tipp auch wirklich ihn
  const leiste = async p => p.evaluate(() => { const fr = [...document.querySelectorAll('iframe')].find(x => /\/scan\//.test(x.src) && x.getClientRects().length), r = fr.getBoundingClientRect(), d = fr.contentDocument, t = d.querySelector('#accTeam').getBoundingClientRect(), l = d.querySelector('#accBar').getBoundingClientRect();
    return [[t.left + 6, t.top + 6], [t.right - 6, t.top + 6], [t.left + 6, t.bottom - 6], [t.right - 6, t.bottom - 6], [l.left + 20, l.bottom - 8]].every(([x, y]) => document.elementFromPoint(x + r.left, y + r.top) === fr && (d.elementFromPoint(x, y) || d.body).closest('#accBar')); });

  const teile = [
    // 1) Am Handy: Aufbau, antippen, zurücknehmen
    async () => {
      const { c, p, f } = await open(), bild = await f.evaluate(() => { const g = [...document.querySelectorAll('#accGrid > .cg')], reihe = g[0] ? [...g[0].querySelectorAll('[data-id]')].map(x => x.getBoundingClientRect().top) : [];
        return { hoch: document.documentElement.scrollHeight / innerHeight, reihe: reihe.filter(t => t === reihe[0]).length, gruppen: g.map(x => x.dataset.grp), ids: [...document.querySelectorAll('#accGrid [data-id]')].map(x => +x.dataset.id), zu: [...document.querySelectorAll('#accGrid details')].map(d => [d.dataset.mehr, d.open, d.querySelectorAll('[data-id]').length]), text: [...document.querySelectorAll('#accGrid .cg-h')].map(x => x.innerText.replace(/\s+/g, ' ')) }; });
      ok(bild.reihe === 4, `vier Karten je Reihe (${bild.reihe})`); ok(bild.hoch <= 12, `höchstens zwölf Bildschirme lang (${bild.hoch.toFixed(1)})`);
      ok(bild.ids.length === META.length && new Set(bild.ids).size === META.length && bild.gruppen.join() === 'SP,UR,SSR,SR', `jede der ${META.length} Karten steht genau einmal da, nach Seltenheit: ${bild.gruppen}`);
      const nr = META.filter(x => /^(N|R)$/.test(x.rarity)).length; ok(bild.zu.length === 2 && bild.zu[0][0] === 'jp' && bild.zu[0][2] > 0 && bild.zu[1].join() === `nr,false,${nr}` && !bild.zu[0][1], 'zugeklappt: noch nicht in Global, N und R ' + JSON.stringify(bild.zu));
      ok(await f.evaluate(id => !!document.querySelector(`[data-mehr=jp] [data-id="${id}"]`), JP), 'eine Karte, die es nur in Japan gibt, liegt bei „noch nicht in Global“');
      ok(/^SP 1 \/ \d+ all$/.test(bild.text[0]) && await zahl(f) === '22/22' && await an(f) === sort(KARTEN), 'die Zahlen stimmen: ' + bild.text.slice(0, 4).join(', '));
      // ein Tipp, dann die Tastatur
      const neu = 1101; await f.locator(`#accGrid [data-id="${neu}"]`).tap(); ok((await eigene(f)).includes(neu) && await zahl(f) === '23/23' && await f.getAttribute(`#accGrid [data-id="${neu}"]`, 'aria-pressed') === 'true', 'ein Tipp markiert die Karte und zählt sie');
      await f.locator(`#accGrid [data-id="${neu}"]`).focus(); await p.keyboard.press('Space'); ok(sort(await eigene(f)) === sort(KARTEN) && await zahl(f) === '22/22', 'mit der Leertaste geht es genauso wieder weg'); ok(await f.evaluate(() => document.querySelector('#accUndo').hidden), 'nach einzelnen Tipps gibt es nichts zurückzunehmen');
      // ganze Gruppe
      await tun(f, '[data-grp=SR] [data-grpall]'); const sr = await f.evaluate(() => [...document.querySelectorAll('#accGrid > [data-grp=SR] [data-id]')].map(x => +x.dataset.id)), alle = await eigene(f);
      ok(sr.length > 20 && sr.every(id => alle.includes(id)) && KARTEN.every(id => alle.includes(id)) && await f.innerText('#accGrid > [data-grp=SR] [data-grpall]') === 'none', `„all“ markiert die ganze Gruppe (${alle.length} Karten)`);
      await f.locator('#accUndo').tap(); ok(sort(await eigene(f)) === sort(KARTEN) && await an(f) === sort(KARTEN) && await f.evaluate(() => document.querySelector('#accUndo').hidden), '„Undo“ stellt genau die Karten von davor wieder her');
      await tun(f, '#accClear'); ok(!(await eigene(f)).length && await f.isDisabled('#accTeam') && /Tap the cards/.test(await f.innerText('#accBar')), '„Unselect all“ leert die Liste, der Knopf ist aus und sagt, was zu tun ist');
      await tun(f, '#accUndo'); ok(sort(await eigene(f)) === sort(KARTEN) && await f.isEnabled('#accTeam'), 'auch das lässt sich zurücknehmen');
      await tun(f, '#accClear'); await tun(f, `#accGrid [data-id="${neu}"]`); ok(await f.evaluate(() => document.querySelector('#accUndo').hidden) && (await eigene(f)).join() === String(neu) && /1 card$/m.test((await f.innerText('#accBar p')).trim()), 'wer weiter antippt, bekommt die alte Liste nicht mehr untergeschoben');
      await c.close();
    },

    // 2) Leiste, Filter, Haken und der Weg zum Team, alles in der Hülle
    async () => {
      const { c, p, f } = await open({ ls: { 'hfhme:prefs': { reg: 'gl', nr: true, x: 7 } } }); const orte = [];
      for (const wo of [0, 0.5, 1]) { await f.evaluate(w => scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * w), wo); await p.waitForTimeout(150); orte.push(await leiste(p)); } ok(orte.every(Boolean), 'die Leiste mit dem Knopf ist oben, in der Mitte und ganz unten frei zu sehen ' + orte);
      ok(await f.evaluate(() => document.querySelector('#accBulk').hidden), 'ohne Filter gibt es keinen Knopf, der alle Karten auf einmal ändert');
      await f.fill('#accQ', 'hinata'); await p.waitForTimeout(300); const h = await f.evaluate(() => ({ n: [...document.querySelectorAll('#accGrid [data-id]')].map(x => +x.dataset.id), zu: document.querySelectorAll('#accGrid details').length, bulk: !document.querySelector('#accBulk').hidden }));
      ok(h.n.length > 3 && !h.zu && h.bulk, `die Suche zeigt alle Treffer offen (${h.n.length})`); await tun(f, '#accBulk [data-bulk="1"]'); ok(sort(await eigene(f)) === sort([...new Set(KARTEN.concat(h.n))]), 'und markiert auf Wunsch genau diese'); await tun(f, '#accUndo'); await f.fill('#accQ', ''); await p.waitForTimeout(300);
      ok(sort(await eigene(f)) === sort(KARTEN), 'auch das geht zurück');
      await f.evaluate(() => { const d = document.querySelector('[data-mehr=nr]'); d.open = true; document.querySelector('#accNr').click(); }); const pr = await f.evaluate(() => JSON.parse(localStorage.getItem('hfhme:prefs'))); ok(pr.nr === false && pr.x === 7 && pr.reg === 'gl' && !/count as yours/.test(await f.innerText('[data-mehr=nr] summary')), 'der Haken für N und R ist derselbe wie auf „Für dich“ und lässt den Rest stehen'); await tun(f, '#accNr');
      // „In den CC-Simulator übernehmen“ heißt: dort zählen danach nur noch diese. „Team verbessern“ ist ein einfacher Link, der Simulator holt sich die Karten von selbst
      ok(await f.evaluate(() => { const a = document.querySelector('#accNext a[href$="cc/ai-coach"]'); a.addEventListener('click', e => e.preventDefault()); a.click(); return !localStorage.getItem('hfh:own:push'); }), '„Team verbessern“ ist nur ein Link und schreibt dem Simulator nichts vor');
      await c.clock.setSystemTime(new Date()); await f.locator('#accTeam').tap(); ok(await p.waitForFunction(() => location.hash === '#cc/lineup', null, { timeout: 10000 }).then(() => 1, () => 0), 'der Knopf führt in den CC-Simulator');
      let cc; for (let i = 0; i < 200 && !(cc = p.frames().find(x => /\/cc\//.test(x.url()))); i++) await p.waitForTimeout(50);
      ok(cc && await cc.waitForFunction(() => document.querySelector('#qtDlg .progress'), null, { timeout: 40000 }).then(() => 1, () => 0), 'dort läuft die Suche schon'); const da = cc ? await cc.evaluate(() => HFH.ccApi().S.profiles.mine.own.chars) : []; ok(sort(da) === sort(KARTEN), `mit genau diesen Karten (${da.length})`);
      await c.close();
    },

    // 3) Wer JP spielt oder schon eine Karte aus Japan hat, sieht alles offen
    async () => {
      for (const [was, o] of [['JP-Spieler', { ls: { 'hfhme:prefs': { reg: 'jp' } } }], ['mit einer Karte aus Japan', { own: KARTEN.concat(JP) }]]) { const { c, f } = await open(o); ok(await f.evaluate(id => !document.querySelector('[data-mehr=jp]') && !!document.querySelector(`#accGrid > .cg [data-id="${id}"]`), JP), `${was}: nichts ist versteckt`); await c.close(); }
      const { c, f } = await open({ own: null }); ok(await f.isDisabled('#accTeam') && await zahl(f) === '0/' && await f.evaluate(() => document.querySelector('#accUndo').hidden), 'ohne eine einzige Karte ist der Knopf aus'); await c.close();
    },

    // 4) Ränder, Schrift und Sprachen
    async () => {
      for (const [w, h, lang] of [[320, 640, 'de'], [360, 740, 'en'], [390, 844, 'de'], [1280, 720, 'en']]) { const { c, p, f } = await open({ w, h, lang });
        const r = await f.evaluate(() => { document.querySelectorAll('#accGrid details').forEach(d => { d.open = true; }); const sec = document.querySelector('#accGrid').closest('section') || document.body, klein = [], raus = [];
          sec.querySelectorAll('*').forEach(e => { if (!e.getClientRects().length || e.closest('.vh')) return; const t = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()); if (t && parseFloat(getComputedStyle(e).fontSize) < 12) klein.push(e.className || e.tagName); const q = e.getBoundingClientRect(); if (q.right > innerWidth + 1 || q.left < -1) raus.push(e.className || e.tagName); });
          return { breit: document.documentElement.scrollWidth - innerWidth, klein: [...new Set(klein)], raus: [...new Set(raus)], text: sec.innerText, tipp: Math.min(...[...sec.querySelectorAll('.cg-h button, .acc-bar button, summary')].filter(e => e.getClientRects().length).map(e => e.getBoundingClientRect().height)) }; });
        ok(r.breit <= 0 && !r.raus.length && !r.klein.length && r.tipp >= 36, `${w} × ${h} ${lang}: nichts läuft raus, keine Schrift unter 12 Pixel, Knöpfe mindestens 36 hoch ` + JSON.stringify([r.breit, r.raus, r.klein, r.tipp]));
        ok(await leiste(p) && !/undefined|\{\d\}|=>/.test(r.text) && (lang === 'de' ? /Bestes Team suchen/.test(r.text) && !/Find my best team|Not in Global|Tap every card/.test(r.text) : /Find my best team/.test(r.text) && !/Karten zählen|Noch nicht in Global|Tipp alle/.test(r.text)), `${w} × ${h} ${lang}: Leiste frei, Texte in der richtigen Sprache`); await c.close(); }
    },

    // 5) Der CC-Simulator kennt schon Karten von einem, hier ist noch keine markiert (so nach dem Einlesen eines Kontos)
    async () => {
      const sim = { 'hfh-cc-sim-v1:profiles': { mine: { teams: [], roster: {}, own: { chars: KARTEN, mems: {}, off: [] } } } }, mehr = f => f.evaluate(() => { const e = document.querySelector('#accMore'); return e && !e.hidden ? e.innerText.replace(/\s+/g, ' ').trim() : ''; });
      const zumSim = async p => { let cc; for (let i = 0; i < 200 && !(cc = p.frames().find(x => /\/cc\//.test(x.url()))); i++) await p.waitForTimeout(50); await cc.waitForFunction(() => window.HFH && HFH.ccApi && HFH.ccApi().S.profiles && document.querySelector('#court *'), null, { timeout: 40000 }); return cc; }, imSim = cc => cc.evaluate(() => HFH.ccApi().S.profiles.mine.own.chars);
      { const { c, p, f } = await open({ own: null, ls: sim }); ok(/^The CC simulator knows 22 more cards of yours that are not marked here\. Add them$/.test(await mehr(f)), 'es steht da, wie viele Karten nur der Simulator kennt: ' + await mehr(f));
        await tun(f, '#accToCC'); ok(await f.evaluate(() => !localStorage.getItem('hfh:own:push') && /Tap the cards/.test(document.querySelector('#accMsg').textContent)), 'mit null Karten gibt es nichts zu übernehmen: „In den CC-Simulator übernehmen“ nähme ihm sonst alle weg');
        await tun(f, '#accNext a[href$="cc/ai-coach"]'); const cc = await zumSim(p); await p.waitForTimeout(800); const da = await imSim(cc); ok(sort(da) === sort(KARTEN), `„Team verbessern“ nimmt dem Simulator keine Karte weg (${da.length} von 22)`); await c.close(); }
      { const { c, p, f } = await open({ own: null, ls: sim }); await tun(f, '#accMore button').catch(() => {}); ok(await an(f) === sort(KARTEN) && !await mehr(f) && await f.isEnabled('#accTeam'), '„Add them“ markiert sie, die Zeile ist weg');
        // eine davon abwählen: sie gilt ab jetzt auf beiden Seiten als weg und wird nicht wieder angeboten
        await tun(f, `#accGrid [data-id="${KARTEN[0]}"]`); ok((await f.evaluate(() => JSON.parse(localStorage.getItem('hfh:own')).off || [])).join() === String(KARTEN[0]), 'eine abgewählte Karte ist als abgewählt gespeichert'); await p.reload(); let g; for (let i = 0; i < 200 && !(g = p.frames().find(x => /\/scan\//.test(x.url()))); i++) await p.waitForTimeout(50); await g.waitForSelector('#accGrid [data-id]', { state: 'attached', timeout: 20000 }); await p.waitForTimeout(300);
        ok(!await mehr(g), 'sie wird nicht wieder angeboten'); await tun(g, '#accFromCC'); ok(await an(g) === sort(KARTEN.slice(1)), '„Load from the CC simulator“ holt sie auch nicht zurück'); const m = await g.evaluate(() => { document.querySelector('#accTeam').click(); return JSON.parse(sessionStorage.getItem('hfh:quick')); }); ok(m.t && m.reg === 'gl' && Object.keys(m).join() === 't,reg', '„Bestes Team suchen“ sagt dem Simulator nur, dass und für welche Region er suchen soll ' + JSON.stringify(m));
        const cc = await zumSim(p); await cc.waitForFunction(() => document.querySelector('#qtDlg'), null, { timeout: 40000 }).catch(() => {}); const da = await imSim(cc); ok(sort(da) === sort(KARTEN.slice(1)), `der Simulator zählt sie dann auch nicht mehr (${da.length} von 22)`); await c.close(); }
      // „Rückgängig“ nach „Alle abwählen“ und ein Fehltipp kosten auch im Simulator keine Karte
      { const { c, p, f } = await open({ ls: sim }); await tun(f, '#accClear'); await tun(f, '#accUndo'); await tun(f, '#accGrid [data-id="1101"]'); await tun(f, '#accGrid [data-id="1101"]'); const o = await f.evaluate(() => JSON.parse(localStorage.getItem('hfh:own')));
        await p.evaluate(() => { location.hash = '#cc/lineup'; }); const cc = await zumSim(p); await p.waitForTimeout(800); const da = await imSim(cc); ok(!o.off.length && sort(da) === sort(KARTEN), `„Alle abwählen“, „Rückgängig“ und ein Fehltipp: Der Simulator hat noch jede Karte (${da.length} von 22, abgewählt ${o.off.length})`); await c.close(); }
      for (const [was, ls, soll] of [['Japan auf „Für dich“ gewählt', { 'hfhme:prefs': { reg: 'jp' } }, 'jp'], ['Japan nur im Simulator gewählt', { 'hfh-cc-sim-v1:gameVer': '"jp"', 'hfhme:prefs': { nr: true } }, 'jp'], ['auf „Für dich“ bewusst Global', { 'hfh-cc-sim-v1:gameVer': '"jp"', 'hfhme:prefs': { reg: 'gl', regOk: 1 } }, 'gl']]) {
        const { c, f } = await open({ ls }), m = await f.evaluate(() => { document.querySelector('#accTeam').click(); return JSON.parse(sessionStorage.getItem('hfh:quick')); }); ok(m.reg === soll, `${was}: gesucht wird für ${m.reg}`); await c.close(); }
      // Zwei Spielkonten im Simulator: Die Seite nennt das, dessen Karten hier stehen
      { const { c, f } = await open({ ls: Object.assign({ 'hfh-cc-sim-v1:accounts': { cur: 'a2', list: [{ id: 'a1', name: '' }, { id: 'a2', name: 'Zweitkonto' }], data: { a1: { teams: [], roster: {}, own: { chars: [1101], mems: {}, off: [] } } } }, 'hfh:own': { v: 1, t: 1, chars: KARTEN, off: [], acc: 'a2' } }, sim) }), w = await f.evaluate(() => { const e = document.querySelector('#accWho'); return e.hidden ? '' : e.textContent; });
        ok(/“Zweitkonto”/.test(w), 'bei zwei Spielkonten steht da, wessen Karten das sind: ' + w); await c.close(); }
      { const { c, f } = await open({ ls: sim }); ok(await f.evaluate(() => document.querySelector('#accWho').hidden), 'bei einem Konto steht das nicht da'); await c.close(); }
    },

    // 6) Zweimal getippt, und ein zweites Fenster daneben
    async () => {
      const { c, f } = await open(), weg = () => f.evaluate(() => document.querySelector('#accUndo').hidden);
      await tun(f, '#accClear'); await tun(f, '#accClear'); if (!await weg()) await tun(f, '#accUndo'); ok(sort(await eigene(f)) === sort(KARTEN), `zweimal „Unselect all“: die Liste kommt zurück (${(await eigene(f)).length} von 22)`);
      await tun(f, '[data-grp=SR] [data-grpall]'); await tun(f, '[data-grp=SR] [data-grpall]'); const zwei = await eigene(f); if (!await weg()) await tun(f, '#accUndo'); ok(zwei.length === 7 && sort(await eigene(f)) === sort(KARTEN), `zweimal „all“ (erst alle, dann keine): auch die kommt zurück (${(await eigene(f)).length} von 22)`);
      // im zweiten Fenster kommt eine Karte dazu, während hier noch „Undo“ steht
      await tun(f, '#accClear'); const q = await c.newPage(); await q.goto(BASE + '/404.html'); await q.evaluate(l => { localStorage.setItem('hfh:own', JSON.stringify({ v: 1, t: 9, chars: l })); }, KARTEN.concat(1101)); await f.waitForFunction(() => document.querySelector('#ownN').textContent === '23', null, { timeout: 5000 }).catch(() => {});
      ok(await zahl(f) === '23/23' && await weg(), 'was ein anderes Fenster speichert, steht sofort hier, und „Undo“ überschreibt es nicht ' + await zahl(f));
      // „Für dich“ in einem anderen Fenster: der Haken für N und R und die Region
      const nr = () => f.evaluate(() => [document.querySelector('#accNr').checked, document.querySelector('[data-mehr=nr] summary').textContent, !!document.querySelector('[data-mehr=jp]')]), vor = await nr(); await q.evaluate(() => { localStorage.setItem('hfhme:prefs', JSON.stringify({ reg: 'jp', nr: false })); }); await f.waitForFunction(() => !document.querySelector('#accNr').checked, null, { timeout: 5000 }).catch(() => {});
      const nach = await nr(); ok(vor[0] === true && vor[2] === true && nach[0] === false && !/count as yours/.test(nach[1]) && nach[2] === false, 'der Haken für N und R und die Region ziehen mit ' + JSON.stringify([vor, nach])); await c.close();
    }
  ];
  await Promise.all(teile.map((t, i) => t().catch(e => ok(false, `Abschnitt ${i + 1} abgebrochen: ${String(e.message).split('\n')[0]}`)))); ok(!fehler.length, 'keine JavaScript-Fehler ' + [...new Set(fehler)].join(' | '));
  await b.close(); server.close(); console.log(bad ? `${bad} Fehler` : 'Alles ok'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('ABBRUCH', e); process.exit(1); });
