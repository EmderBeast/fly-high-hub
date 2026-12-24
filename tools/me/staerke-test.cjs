#!/usr/bin/env node
/* „Wie gut ist er?“ auf den Spielerseiten des Wikis (24.12.2026). node tools/me/staerke-test.cjs [hub-root]   (braucht playwright, rund 15 s)
   Geprüft wird:
   - der kleine Auszug wiki/lib/staerke-daten.js sagt dasselbe wie der Kern von „Zwei Karten vergleichen“ und wie Tierliste und Resonanz-Seite
   - jede Karte, jede Sprache, beide Regionen: Der Kasten zeichnet ohne Fehler, ohne „undefined“ und ohne „NaN“, und nichts ist breiter als ein Handy
   - Werte, die es nicht gibt, heißen auch so: R- und N-Karten, neue Karten, Karten, die noch nicht in Global sind (dann stehen die Werte aus Japan da)
   - Global/Japan umschalten, „Habe ich“ schreibt in „Meine Karten“ (hfh:own) und nimmt es wieder zurück, andere Einträge bleiben
   - Kopien aus dem CC-Konto: eigene Stufe am Balken und der nächste Schritt, den man merkt
   - derselbe geschätzte Global-Termin wie in der Tabelle daneben; ist eine Schätzung verstrichen, heißt die Karte nicht „neu in Global“
   - wer noch nicht in Global ist, zeigt keine japanischen Banner; Kopien zählen wie auf „Welche SP soll ich nehmen?“
   - ändert ein anderer Tab die Karten, bleibt eine andere offene Wiki-Seite unberührt (ein Video liefe sonst von vorn)
   - am Handy stehen die zwei wichtigsten Werte auf dem ersten Bildschirm gleich unter dem Bild, der Kasten vor den Skills */
'use strict';
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t); };
const w = {}; w.window = w; for (const f of ['me/data.js', 'reso/data.js', 'wiki/lib/staerke-daten.js', 'wiki/lib/release.js']) vm.runInNewContext(rd(f), w);
const REL = w.HFH_REL, D = w.HFHME, R = w.RESO, X = w.HFH_STAERKE, K = require(path.join(ROOT, 'me/vergleich-kern.js')), S = require(path.join(ROOT, 'tools/me/staerke.cjs')), now = Date.now();
const KORAI = 5701, ids = Object.keys(D.cards).map(Number), beiR = (a, r) => a[Math.min(a.length, r) - 1];

// ---------------------------------------------------------------- 1. Der Auszug
{
  const neu = JSON.parse(JSON.stringify(S.staerke(D, R, now))), ohne = o => JSON.stringify(Object.assign({}, o, { soon: 0 }));   // soon hängt am Tag
  if (ohne(neu) !== ohne(X)) console.log('       Hinweis: wiki/lib/staerke-daten.js passt nicht mehr zu me/data.js und reso/data.js. Die Action baut sie auf main neu (node tools/me/build.cjs)');
  for (const g of ['gl', 'jp']) {
    const falsch = [], data = { D, R, reg: g, now };
    for (const x of D.cc[g]) { const r = neu.c[g][x[0]], y = (R.cc[g] || []).find(q => q.id === x[0]); if (!r || r[0] !== x[1] || r[1] !== x[2] || r[4] !== x[3] || (y && (r[7] !== (y.flat ? 0 : y.en) || y.lv.some(l => Math.abs(beiR(r[8], l.R) - l.v) > .051)))) falsch.push(x[0]); }
    ok(!falsch.length && Object.keys(neu.c[g]).length === D.cc[g].length, `${g}: alle ${D.cc[g].length} Karten mit Stufe, Prozent, Beitrag und Resonanz-Werten wie auf Tierliste und Resonanz-Seite${falsch.length ? ' – falsch: ' + falsch.join() : ''}`);
    const pk = ids.filter(id => { const q = K.peak(id, data), r = neu.p[g][id]; return q.def.n || q.atk.n ? !r || r[0] !== q.def.sc || r[1] !== q.atk.sc : !!r; }); ok(!pk.length, `${g}: Peak wie beim Vergleich (${Object.keys(neu.p[g]).length} Karten in ${neu.teams[g].join(' + ')} Teams)${pk.length ? ' – falsch: ' + pk.join() : ''}`);
    const T = ['r', 'p', 'q', 'b'].map(o => D.cc.best[`b_${g === 'gl' ? 'g' : 'jp'}_${o}`]).filter(Boolean), feld = t => new Set(t.s.concat(t.li, (t.subs || []).map(s => s.in))); ok(ids.every(id => (neu.top[g][id] || 0) === T.filter(t => feld(t).has(id)).length) && neu.top.of[g] === T.length, `${g}: „spielt in n von ${T.length} Bestteams“ stimmt`);
  }
  ok(Object.keys(neu.soon).every(id => !neu.c.gl[id]), `${Object.keys(neu.soon).length} Karten sind noch nicht in Global und haben dort keinen Wert`);
  // Die Schätzung im Wiki: Median der letzten sechs Karten mit beiden Terminen (LAG in wiki/lib/wiki.js)
  const l = REL.chars.filter(c => c.gl && c.jp).sort((a, b) => a.jp < b.jp ? -1 : 1).slice(-6).map(c => Math.round((new Date(c.gl) - new Date(c.jp)) / 864e5)).sort((a, b) => a - b), lag = l[Math.floor(l.length / 2)];
  const falsch = Object.entries(neu.soon).filter(([id, s]) => { const c = REL.chars.find(x => x.id === +id); return s[1] && c && c.jp && s[0] !== new Date(new Date(c.jp).getTime() + lag * 864e5).toISOString().slice(0, 10); });
  ok(D.rel.lag === lag && !falsch.length, `geschätzte Global-Termine wie im Release-Plan des Wikis (Japan + ${lag} Tage)${falsch.length ? ' – falsch: ' + falsch.map(x => x[0]).join() : ''}`);
}

// ---------------------------------------------------------------- 2. Die Seite
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
(async () => {
  await new Promise(done => server.listen(0, '127.0.0.1', done)); const BASE = `http://127.0.0.1:${server.address().port}`, b = await chromium.launch();
  const open = async (id, { w = 1280, h = 720, lang = 'de', ls = {}, handy, heute, direkt } = {}) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, isMobile: !!handy, hasTouch: !!handy, locale: 'en-US', serviceWorkers: 'block' }), p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e.message || e)));
    await c.route(u => u.hostname !== '127.0.0.1' && /^https?:/.test(u.protocol), r => r.abort());
    await p.addInitScript(o => { for (const k in o) if (localStorage.getItem(k) === null) localStorage.setItem(k, o[k]); }, Object.assign({ 'hfh:lang': lang, 'hfhtools:lang': lang }, ls));
    if (heute) await p.clock.setFixedTime(new Date(heute));
    await p.goto(BASE + (direkt ? '/wiki/#player-' : '/index.html#wiki/player-') + id); let f = direkt ? p.mainFrame() : null; for (let i = 0; i < 100 && !f; i++) { f = p.frames().find(x => x.url().includes('/wiki/')); await p.waitForTimeout(100); }
    await f.waitForSelector('.wk-st', { timeout: 20000 }); await p.waitForTimeout(400); return { p, f, c };
  };
  const text = f => f.evaluate(() => document.querySelector('.wk-st').innerText.replace(/\u00a0/g, ' ')), gross = f => f.evaluate(() => [...document.querySelectorAll('.wk-st .st-n b')].map(e => e.textContent.replace(/\u00a0/g, ' ')));
  const pc = v => Math.round(Math.min(100, v)) + ' %';

  { // Korai (Winter Sports): Werte, Umschalten, „Habe ich“
    const { p, f, c } = await open(KORAI, { ls: { 'hfh:own': JSON.stringify({ v: 1, t: 1, chars: [5501], extra: 'bleibt' }) } });
    const soll = g => { const q = X.p[g][KORAI]; return [pc(X.c[g][KORAI][1]), pc(q[1]), pc(q[0])].join(); };
    ok((await gross(f)).join() === soll('gl'), `Global: ${(await gross(f)).join(' / ')} (Club Contest / Angriff / Abwehr)`);
    ok(/Hauptangreifer: Er macht \d+ % der Punkte/.test(await text(f)) && /Braucht R\d \(\d+ Kopien\)/.test(await text(f)), 'Aufgabe, Anteil an den Punkten und „Braucht R…“ stehen da');
    await f.click('[data-st="jp"]'); ok((await gross(f)).join() === soll('jp') && await f.evaluate(() => document.querySelector('[data-st="jp"]').getAttribute('aria-pressed') === 'true' && document.activeElement.dataset.st === 'jp'), `Japan: ${(await gross(f)).join(' / ')}, der Fokus bleibt auf dem Schalter`);
    const own = () => f.evaluate(() => JSON.parse(localStorage.getItem('hfh:own')));
    await f.click('[data-st="hab"]'); let o = await own(); ok(o.chars.join() === [5501, KORAI].join() && o.extra === 'bleibt' && /✓ Hast du/.test(await text(f)), '„Habe ich“ trägt die Karte in „Meine Karten“ ein, andere Einträge bleiben');
    await f.click('[data-st="hab"]'); o = await own(); ok(o.chars.join() === '5501' && /＋ Habe ich/.test(await text(f)), 'noch einmal: wieder weg'); ok(!(o.off || []).length && o.extra === 'bleibt', 'ein Fehltipp hinterlässt nichts: Sie gilt nicht als abgewählt');
    await f.click('.st-team summary'); const t = await f.evaluate(() => ({ n: document.querySelectorAll('.st-tr a').length, er: document.querySelectorAll('.st-tr .er').length })), r = X.c.jp[KORAI]; ok(t.n === r[9].length + (r[10] ? 1 : 0) + r[11].length && t.er === 1, `„Sein bestes Team“ zeigt ${t.n} Köpfe, er selbst ist markiert`);
    await f.click('[data-st="gl"]'); ok(await f.evaluate(() => document.querySelector('.st-team').open), 'das aufgeklappte Team bleibt beim Umschalten offen');
    const l = await f.evaluate(() => [...document.querySelectorAll('.wk-st .st-l a')].map(a => a.getAttribute('href'))); ok(l.join() === ['pot/perfect', 'cc/resonance', 'pot/perfect-peak', 'peak/resonance'].map(x => `/#${x}/${KORAI}`).join(), `Wege weiter: ${l.join(' ')}`);
    ok(!p.errs.length, `keine Fehler auf der Seite${p.errs.length ? ': ' + p.errs[0] : ''}`); await c.close();
  }
  // Eine Karte, die man hatte, ist nach dem Abwählen auch für den CC-Simulator weg, egal wo sie eingetragen war
  for (const [was, ls] of [['in „Meine Karten“', { 'hfh:own': JSON.stringify({ v: 1, t: 1, chars: [KORAI] }) }], ['nur im Simulator', { 'hfh-cc-sim-v1:profiles': JSON.stringify({ mine: { roster: {}, own: { chars: [KORAI] } } }) }]]) {
    const { p, f, c } = await open(KORAI, { ls }), da = /✓ Hast du/.test(await text(f)); await f.click('[data-st="hab"]'); const o = await f.evaluate(() => JSON.parse(localStorage.getItem('hfh:own'))); ok(da && /＋ Habe ich/.test(await text(f)) && !o.chars.length && o.off.join() === String(KORAI), `${was} eingetragen: abwählen geht und ist gemerkt`); ok(!p.errs.length, 'keine Fehler auf der Seite'); await c.close(); }
  // Abgewählt zählt nicht, auch wenn die Werte der Karte noch im Kader stehen: im Simulator (own.off) oder auf einer Seite des Hubs (hfh:own.off)
  for (const [was, mine, hub, hat] of [['im Simulator abgewählt', { roster: { [KORAI]: { id: KORAI, lv: 80 } }, own: { chars: [], off: [KORAI] } }, null, false], ['im Hub abgewählt', { roster: { [KORAI]: { id: KORAI, lv: 80 } }, own: { chars: [KORAI] } }, { v: 1, t: 1, chars: [], off: [KORAI] }, false], ['nur im Simulator markiert', { roster: {}, own: { chars: [KORAI] } }, null, true]]) {
    const { p, f, c } = await open(KORAI, { ls: Object.assign({ 'hfh-cc-sim-v1:profiles': JSON.stringify({ mine }) }, hub ? { 'hfh:own': JSON.stringify(hub) } : {}) }), t = await text(f); ok(hat ? /Hast du/.test(t) : /＋ Habe ich/.test(t), `${was}: ${hat ? 'zählt' : 'zählt nicht'} als vorhanden`); ok(!p.errs.length, 'keine Fehler auf der Seite'); await c.close();
  }
  { // Kopien aus dem CC-Konto, dazu jede Karte in jeder Sprache
    const profil = JSON.stringify({ mine: { roster: { [KORAI]: { id: KORAI, lv: 80, skill: { S1: 1, S2: 1, S3: 1, S4: 3 } } } } }), { p, f, c } = await open(KORAI, { w: 360, h: 800, handy: true, ls: { 'hfh-cc-sim-v1:profiles': profil } }), s = X.c.gl[KORAI][8], t = await text(f);
    ok(new RegExp(`Hast du auf R2 \\(3 Kopien\\)\\. Noch 4 Kopien bis R4: Club Contest ${pc(beiR(s, 2))} → ${pc(beiR(s, 4))}`).test(t), 'Konto mit Korai auf R2: „Noch 4 Kopien bis R4“ mit den Werten der Resonanz-Seite');
    ok(await f.evaluate(() => [...document.querySelectorAll('.st-r')].every(x => [...x.children].findIndex(y => y.classList.contains('du')) === 1)), 'die eigene Stufe ist an beiden Balken markiert');
    ok(await f.evaluate(() => { const a = document.querySelector('.wk-ib .st-z').getBoundingClientRect(), z = document.querySelectorAll('.wk-ib .st-z').length; return z === 2 && a.bottom < innerHeight; }), 'Handy: Stufe und Prozent stehen auf dem ersten Bildschirm unter dem Bild');
    ok(await f.evaluate(() => { const y = q => document.querySelector(q).getBoundingClientRect().top; return y('.wk-st') < y('.wk-toc') && y('.wk-toc') < y('#wk-skills'); }), 'Handy: erst der Kasten, dann das Inhaltsverzeichnis und die Skills');
    const alle = await f.evaluate(({ ids }) => { const H = window.HFHStaerke, k = document.querySelector('.wk-st').parentNode, aus = [], halt = document.createElement('div'); k.prepend(halt); halt.style.width = '100%';
      const L = Object.keys(H.TXT), fehlt = L.filter(l => Object.keys(H.TXT[l]).sort().join() !== Object.keys(H.TXT.de).sort().join()); let n = 0;
      for (const l of L) { H.sprache(l); for (const g of ['gl', 'jp']) for (const id of ids) { halt.innerHTML = H.box(id, g) + `<table class="wk-ib">${H.zeilen(id, g).map(z => `<tr><th>${z[0]}</th><td>${z[1]}</td></tr>`).join('')}</table>`; n++; const t = halt.textContent;
        if (!halt.querySelector('.wk-st') || /undefined|NaN|null|\$\{|\[object/.test(t)) aus.push(`${l} ${g} ${id}: ${(/.{0,30}(undefined|NaN|null|\$\{|\[object).{0,20}/.exec(t) || ['leer'])[0]}`);
        if (id % 5 === 0 && halt.scrollWidth > halt.clientWidth + 1) aus.push(`${l} ${g} ${id}: breiter als das Handy (${halt.scrollWidth} statt ${halt.clientWidth})`); } }
      H.sprache(''); halt.remove(); return { n, aus, fehlt }; }, { ids });
    ok(!alle.fehlt.length && !alle.aus.length, `${alle.n} Kästen (${ids.length} Karten, 2 Regionen, 5 Sprachen, 360 Pixel breit) ohne Lücke${alle.aus.length ? ': ' + alle.aus.slice(0, 4).join(' | ') : ''}${alle.fehlt.length ? ', Texte fehlen in ' + alle.fehlt.join() : ''}`);
    ok(!p.errs.length, `keine Fehler auf der Seite${p.errs.length ? ': ' + p.errs[0] : ''}`); await c.close();
  }
  { // Was es nicht gibt, heißt auch so
    const bald = Object.keys(X.soon).map(Number).find(id => X.soon[id][0] > new Date(now).toISOString().slice(0, 10) && X.c.jp[id]), klein = ids.find(id => D.cards[id][1] === 'R' && !X.c.gl[id] && !X.soon[id]), neu = ids.find(id => !X.c.gl[id] && !X.soon[id] && X.c.jp[id]), { p, f, c } = await open(klein, { lang: 'en' });
    ok(/R and N cards are not measured for Club Contest/.test(await text(f)) && await f.evaluate(() => !document.querySelector('.st-hab')), `R-Karte (${D.cards[klein][0]}): „nicht gemessen“, kein Prozentwert, kein „Habe ich“`);
    const geh = async id => { await f.evaluate(i => { location.hash = '#player-' + i; }, id); await p.waitForTimeout(400); return text(f); };
    if (bald) ok(/Not in Global yet, (planned|estimated) for .* values from Japan/.test(await geh(bald)) && (await gross(f))[0] === Math.round(Math.min(100, X.c.jp[bald][1])) + '%', `noch nicht in Global (${D.cards[bald][0]}): Termin und die Werte aus Japan`);
    // Termine: Kasten und Tabelle daneben nennen denselben Tag, und japanische Banner stehen bei Global nicht als seine Banner da
    const est = Object.keys(X.soon).map(Number).filter(id => X.soon[id][1] && X.soon[id][0] > new Date(now).toISOString().slice(0, 10)), zwei = [];
    for (const id of [est[0], est[est.length - 1]].filter(Boolean)) { await geh(id); zwei.push(await f.evaluate(() => { const T = /(\d{2}\/\d{2}\/\d{4}|\d{2}\.\d{2}\.\d{4})/, a = T.exec(document.querySelector('.wk-st .st-w').textContent), z = [...document.querySelectorAll('.wk-ib tr')].find(r => /🌍/.test(r.textContent)), b = z && T.exec(z.textContent); return [a && a[1], b && b[1]]; })); }
    ok(zwei.length && zwei.every(([a, b]) => a && a === b), `geschätzter Termin im Kasten und in der Tabelle gleich (${zwei.map(x => x.join(' = ')).join(', ')})`);
    const nurJp = Object.keys(X.soon).map(Number).filter(id => REL.jp.some(b => b.c.includes(id) && b.e > new Date(now).toISOString()) && !REL.gl.some(b => b.c.includes(id))), bz = []; for (const id of nurJp.slice(0, 4)) if (/banner/i.test((await geh(id)).replace(/[\s\S]*(I have him|You have him)/, ''))) bz.push(id);
    ok(!bz.length, `Karten, die nur in Japan ein Banner haben (${nurJp.slice(0, 4).join()}), nennen es bei Global nicht als ihr nächstes${bz.length ? ' – falsch: ' + bz.join() : ''}`);
    if (neu) ok(/New in Global and not measured there yet/.test(await geh(neu)), `neu in Global (${D.cards[neu][0]}): steht so da${X.top.gl[neu] ? `, dazu „in ${X.top.gl[neu]} von ${X.top.of.gl} Bestteams“` : ''}`);
    ok(!p.errs.length, `keine Fehler auf der Seite${p.errs.length ? ': ' + p.errs[0] : ''}`); await c.close();
  }
  { // Zwei Jahre später: verstrichene Schätzung = Termin offen, verstrichener geplanter Termin = neu in Global
    const est = Object.keys(X.soon).map(Number).find(id => X.soon[id][1]), plan = Object.keys(X.soon).map(Number).find(id => !X.soon[id][1]), { p, f, c } = await open(est, { lang: 'en', heute: '2028-12-24T12:00:00Z' });
    ok(/Not in Global yet, no date so far\. /.test(await text(f)), `verstrichene Schätzung (${D.cards[est][0]}): „noch kein Termin“, nicht „neu in Global“`);
    if (plan) { await f.evaluate(i => { location.hash = '#player-' + i; }, plan); await p.waitForTimeout(400); ok(/New in Global and not measured there yet/.test(await text(f)), `geplanter Termin vorbei (${D.cards[plan][0]}): „neu in Global“`); } await c.close();
  }
  { // Kopien von „Welche SP soll ich nehmen?“ (cop = [Skill-Summe, Summe im Konto beim Eintragen]) und der Schalter bei Karten, die nur Global-Werte haben
    const konto = n => JSON.stringify({ mine: { roster: { [KORAI]: { id: KORAI, lv: 80, memory: 1, skill: { S1: n - 3, S2: 1, S3: 1, S4: 1 } } } } }), cop = JSON.stringify({ reg: 'jp', cop: { [KORAI]: [6, 4] } });
    let x = await open(KORAI, { lang: 'en', ls: { 'hfh-cc-sim-v1:profiles': konto(4), 'hfhme:prefs': cop } }); ok(/You have him at R2 \(3 copies\)/.test(await text(x.f)), 'eingetragene Kopien zählen, solange das Konto noch denselben Stand meldet');
    const nurGl = ids.find(id => !X.soon[id] && !['N'].includes(D.cards[id][1]) && (X.p.gl[id] || X.c.gl[id]) && !X.p.jp[id] && !X.c.jp[id]);
    if (nurGl) { await x.f.evaluate(i => { location.hash = '#player-' + i; }, nurGl); await x.p.waitForTimeout(400); ok(await x.f.evaluate(() => document.querySelectorAll('.wk-st .h-seg button').length === 2), `Japan gewählt, Werte gibt es nur für Global (${D.cards[nurGl][0]}): Der Schalter ist da`); }
    // Ein anderer Tab ändert die Karten, offen ist gerade eine andere Wiki-Seite
    await x.f.evaluate(() => { location.hash = '#ccvideos'; }); await x.p.waitForTimeout(600);
    ok(await x.f.evaluate(async () => { const t = [...document.querySelectorAll('[id^="tab-"]')].find(e => e.id !== 'tab-article' && e.getClientRects().length && e.children.length); if (!t) return false; const k = t.firstElementChild; dispatchEvent(new StorageEvent('storage', { key: 'hfh:own' })); await new Promise(r => setTimeout(r, 300)); return k.isConnected; }), 'Karten in einem anderen Tab geändert: Eine andere offene Wiki-Seite wird nicht neu gezeichnet'); await x.c.close();
    x = await open(KORAI, { lang: 'en', ls: { 'hfh-cc-sim-v1:profiles': konto(5), 'hfhme:prefs': cop } }); ok(/You have him at R1 \(2 copies\)/.test(await text(x.f)), 'meldet das Konto etwas Neues, gilt das Konto'); await x.c.close();
  }
  { // Ohne Hub-Rahmen steht links noch die Seitenleiste: Der Kasten wird nicht zusammengedrückt
    const { f, c } = await open(KORAI, { w: 1024, h: 768, direkt: 1 }), br = await f.evaluate(() => Math.round(document.querySelector('.wk-st').getBoundingClientRect().width)); ok(br >= 400, `Wiki ohne Hub-Rahmen, 1024 Pixel: Kasten ${br} Pixel breit`); await c.close();
  }
  await b.close(); server.close(); console.log(bad ? `\n${bad} Fehler` : '\nalles in Ordnung'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('FEHLER', e); process.exit(1); });
