#!/usr/bin/env node
/* „Die stärksten Karten, die dir fehlen“ auf „Meine Karten“ (24.12.2026). node tools/scan/fehlende-test.cjs [hub-root]   (braucht playwright, rund 10 s)
   Anlass: Der Kasten las eine eigene Kopie der CC-Tierliste vom 11.11.2026 und kannte Peak gar nicht.
   Geprüft wird gegen die Quellen der Tierlist-Seiten (HFH.TIER2 in cc/index.html, HFH.PEAK_TIER in peak/):
   - Club Contest und Peak stehen getrennt da, je die acht stärksten fehlenden Karten mit demselben Rang wie auf der Tierlist-Seite, dazu der Stand der Liste
   - Karten, die es noch nicht gibt, stehen nicht darin (Nakashima), Karten ohne Beitrag zu ihrem Team auch nicht (Sugawara After-School: Rang S, 0 %); neue in Global ohne eigene Messung stehen für sich darunter; eigene Karten fehlen darin, der Haken nimmt die JP-Karten dazu, antippen einer Karte rechnet beide Listen neu
   - Deutsch und Englisch, am Handy nichts breiter als der Bildschirm; fehlt me/data.js, verschwindet nur der Kasten */
'use strict';
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8'), L = require('../me/lib.cjs');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
let ohne = false; const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if ((ohne && p === '/me/data.js') || !f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t); };

const T2 = L.cc(require('../cc-seite.cjs')(rd)).tier2, pf = {}; for (const f of L.PEAK_FILES) try { pf[f] = rd('peak/' + f); } catch (e) {}
const PT = L.peak(require('../peak-seite.cjs')(path.join(ROOT, 'peak')), pf).tier, RANG = 'SABCDEF', cut = Object.entries(PT.cut).sort((a, b) => b[1] - a[1]), rang = v => (cut.find(c => v >= c[1]) || ['F'])[0];
const best = e => Math.max(e.a ? e.a.v : -99, e.d ? e.d.v : -99);
// Es gibt sie schon: Tag im Release-Plan oder ein Banner, das schon lief. Nakashima (UR) hat keinen Tag, stand in Japan aber auf Bannern, in Global noch nie. Karten ohne Eintrag (SSR und darunter) gibt es immer
const HEUTE = '2026-12-24', PLAN = L.wikiVar(rd('wiki/lib/release.js'), 'HFH_REL'), REL = new Map(PLAN.chars.map(c => [c.id, c])), lief = (id, reg) => { const d = REL.get(id)[reg]; return (d && d <= HEUTE) || PLAN[reg].some(b => b.c.includes(id) && b.s.slice(0, 10) <= HEUTE); }, gibt = (id, jp) => !REL.has(id) || lief(id, 'gl') || (jp && lief(id, 'jp'));
// soll: Nummer und Rang in der Reihenfolge der Seite
const NEU = T2.jp.filter(x => x.team && !T2.gl.some(y => y.team && y.id === x.id)), ccSoll = (own, jp, von = jp ? T2.jp : T2.gl, n = 8) => von.filter(x => x.team && gibt(x.id, jp) && !own.includes(x.id) && 'SAB'.includes(x.t) && x.b >= 1).sort((a, b) => RANG.indexOf(a.t) - RANG.indexOf(b.t) || b.b - a.b).slice(0, n).map(x => x.id + x.t);
const pkSoll = (own, jp) => PT.list.filter(e => gibt(e.id, jp) && !own.includes(e.id) && 'SAB'.includes(rang(best(e)))).sort((a, b) => best(b) - best(a)).slice(0, 8).map(e => e.id + rang(best(e)));

(async () => {
  await new Promise(d => server.listen(0, '127.0.0.1', d)); const BASE = `http://127.0.0.1:${server.address().port}`, b = await chromium.launch();
  const open = async ({ w = 1280, h = 800, handy, lang = 'de', own = [] } = {}) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, isMobile: !!handy, hasTouch: !!handy, serviceWorkers: 'block' }); await c.clock.setFixedTime(new Date(HEUTE + 'T12:00:00Z')); const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e.message || e)));
    await p.addInitScript(o => { for (const k in o) if (localStorage.getItem(k) === null) localStorage.setItem(k, o[k]); }, { 'hfh:lang': lang, 'hfh:own': JSON.stringify({ v: 1, t: 1, chars: own }) });
    await p.goto(BASE + '/scan/#account'); await p.waitForSelector('#accGrid [data-id]'); return { p, c };
  };
  const da = p => p.waitForSelector('#missing [data-miss="peak"] .mrow', { timeout: 10000 }).then(() => true, () => false);
  const lies = (p, m) => p.evaluate(m => [...document.querySelectorAll(`#missing [data-miss="${m}"] .miss:not(.neu) .mrow`)].map(e => e.dataset.card + e.querySelector('.tt').textContent), m), neue = p => p.evaluate(() => [...document.querySelectorAll('#missing .neu .mrow')].map(e => e.dataset.card + e.querySelector('.tt').textContent)), text = p => p.evaluate(() => (document.querySelector('#missing') || {}).innerText || '');

  { const { p, c } = await open(); ok(await da(p), 'der Kasten hat eine Peak-Liste');
    ok((await lies(p, 'cc')).join() === ccSoll([]).join(), `Club Contest: ${ccSoll([]).join(' ')} (Seite: ${(await lies(p, 'cc')).join(' ')})`); ok((await lies(p, 'peak')).join() === pkSoll([]).join(), `Peak: ${pkSoll([]).join(' ')} (Seite: ${(await lies(p, 'peak')).join(' ')})`);
    const t = await text(p); ok(t.includes(T2.date) && t.includes(PT.date) && !/11\.11\.2026|undefined|NaN/.test(t), `Stand beider Listen steht da (CC ${T2.date}, Peak ${PT.date})`);
    // die beiden stärksten eintragen: beide Listen rücken nach
    const own = [+ccSoll([])[0].slice(0, -1), +pkSoll([])[1].slice(0, -1)]; for (const id of own) await p.click(`#accGrid [data-id="${id}"]`);
    ok((await lies(p, 'cc')).join() === ccSoll(own).join() && (await lies(p, 'peak')).join() === pkSoll(own).join(), 'angetippte Karten fallen aus beiden Listen heraus');
    await p.check('#missJP'); ok((await lies(p, 'cc')).join() === ccSoll(own, 1).join() && (await lies(p, 'peak')).join() === pkSoll(own, 1).join(), 'mit Haken: Tierliste für Japan mit allen Karten'); ok(await p.isChecked('#missJP'), 'der Haken bleibt gesetzt');
    ok(!p.errs.length, 'keine JavaScript-Fehler' + (p.errs.length ? ': ' + p.errs[0] : '')); await c.close(); }
  // Neue Karten in Global, die erst in Japan gemessen sind (am 24.12.2026 Shirabu und Hanamaki, Blazing Beach), stehen für sich: 96 % vom stärksten Team in Japan sind mehr als 96 % vom stärksten in Global.
  // Nakashima steht nur mit Haken da: in Global war er noch nie auf einem Banner
  { const neu = ccSoll([], 0, NEU, 4), NAKA = 2301, own = PT.list.filter(e => best(e) > best(PT.list.find(x => x.id === NAKA))).map(e => e.id).filter(id => !neu.some(x => parseInt(x) === id));
    const { p, c } = await open({ own }); await da(p);
    ok((await neue(p)).join() === neu.join() && !!neu.length === /noch nicht in der Global-Tierlist/.test(await text(p)), `neue Karten in Global stehen für sich, mit Rang aus Japan (${neu.join(' ') || 'zurzeit keine'})`);
    const vorher = (await lies(p, 'peak')).some(x => parseInt(x) === NAKA); await p.check('#missJP'); ok(!vorher && (await lies(p, 'peak')).some(x => parseInt(x) === NAKA) && !(await neue(p)).length, 'Nakashima: in Global noch nie auf einem Banner, in Japan schon'); await c.close(); }
  { const { p, c } = await open({ w: 390, h: 844, handy: 1, lang: 'en', own: T2.gl.slice(0, 3).map(x => x.id) }); await da(p); const t = await text(p);
    ok(/Strongest cards you are missing/.test(t) && /attack/i.test(t) && !/Angriff|Abwehr|undefined/.test(t), 'Englisch');
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('#missing *')].every(e => e.getBoundingClientRect().right <= innerWidth + 1)), 'Handy: nichts ist breiter als der Bildschirm');
    ok(await p.evaluate(() => [...document.querySelectorAll('#missing *')].filter(e => e.firstChild && e.firstChild.nodeType === 3 && e.textContent.trim()).every(e => parseFloat(getComputedStyle(e).fontSize) >= 12)), 'Schrift ab 12 px'); await c.close(); }
  { ohne = true; const { p, c } = await open(); await p.waitForTimeout(500); ok(!(await p.isVisible('#missing')) && !p.errs.length, 'ohne me/data.js: kein Kasten, keine Fehler'); ohne = false; await c.close(); }
  await b.close(); server.close(); console.log(bad ? `${bad} Fehler` : 'Fehlende Karten: alles ok'); process.exit(bad ? 1 : 0);
})();
