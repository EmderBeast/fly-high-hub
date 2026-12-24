// Das Spielerfenster im CC-Simulator zeigt die Skilltexte des Spiels (24.12.2026). Zwei Teile von ui.js hießen gleich (skvHtml, bindSkv): der
// Abschnitt im Spielerfenster mit den Reitern Skill 1–4, Resonance und Bonds, und die Liste „Was die Fähigkeiten bringen“ unter dem Ergebnis.
// Der spätere gewann, und im Spielerfenster stand seither ein leerer Kasten „What the skills bring“ statt der Skills.
// Aufruf: node tools/cc/skillfenster-test.cjs [Hub-Ordner]   (braucht playwright)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
let rot = 0; const ok = (c, m, x) => { console.log((c ? '  ok   ' : '  ROT  ') + m + (c || x === undefined ? '' : ': ' + x)); if (!c) rot++; };
(async () => {
  // jeder Name steht in ui.js nur einmal als Funktion: der zweite gewinnt sonst still
  const seite = require('../cc-seite.cjs')(p => fs.readFileSync(path.join(ROOT, p), 'utf8')), ab = seite.indexOf('// ---- ui.js\n') + 14, ui = seite.slice(ab, ab + seite.slice(ab).search(/\n\/\/ ---- [\w-]+\.js\n|<\/script>/));   // ohne die Dateien danach (soon.js …), die haben eigene Namen
  const zahl = {}; for (const [, n] of ui.matchAll(/^(?:async )?function (\w+)\(/gm)) zahl[n] = (zahl[n] || 0) + 1;
  const doppelt = Object.keys(zahl).filter(n => zahl[n] > 1); ok(Object.keys(zahl).length > 300 && !doppelt.length, `${Object.keys(zahl).length} Funktionen in ui.js, keine zwei mit demselben Namen`, doppelt.join(', '));

  await new Promise(k => server.listen(0, '127.0.0.1', k)); const b = await chromium.launch();
  for (const [name, viewport, lang] of [['PC, Englisch', { width: 1280, height: 720 }, 'en'], ['Handy, Deutsch', { width: 390, height: 844 }, 'de']]) {
    console.log(name); const c = await b.newContext({ viewport, locale: lang === 'de' ? 'de-DE' : 'en-US' });
    await c.addInitScript(l => { localStorage.setItem('hfh:lang', l); localStorage.setItem('hfhcc:lang', JSON.stringify(l)); }, lang);
    const p = await c.newPage(), fehler = []; p.on('pageerror', e => fehler.push(e.message));
    await p.goto(`http://127.0.0.1:${server.address().port}/cc/#lineup`); await p.waitForSelector('#court .bslot', { timeout: 30000 });
    await p.getByText(/^(Best teams|Beste Teams)/).first().click(); await p.waitForSelector('#court .bslot:not(.empty)', { timeout: 15000 });   // das eigene Team ist beim ersten Besuch leer
    await p.evaluate(() => { const s = document.querySelector('#tut [data-tut="skip"], #tut .tut-x'); if (s) s.click(); });
    await p.locator('#court .bslot:not(.empty)').first().click(); await p.waitForSelector('#pmodal .pm-body', { timeout: 15000 });
    const kasten = p.locator('#pmodal #pskv'); await kasten.waitFor({ timeout: 8000 }).catch(() => {});
    if (!await kasten.count()) { ok(false, 'das Spielerfenster zeigt die Skills', (await p.locator('#pmodal .pm-body').innerText()).replace(/\s+/g, ' ').slice(0, 160)); await c.close(); continue; }
    const text = () => kasten.locator('.skv-body').innerText();
    const reiter = await kasten.locator('[role="tab"]').allInnerTexts(); ok(['Skill 1', 'Skill 2', 'Skill 3', 'Skill 4'].every(x => reiter.includes(x)) && reiter.length >= 5, 'Reiter für jeden Skill, dazu Resonance und Bonds', reiter.join(' | '));
    const gesehen = new Set(); for (const t of reiter) { await kasten.getByRole('tab', { name: t, exact: true }).click(); const s = await text(); if (s.length < 60) ok(false, `${t} hat einen Text`, s); gesehen.add(s); }
    ok(gesehen.size === reiter.length, 'jeder Reiter zeigt seinen eigenen Text', gesehen.size + ' von ' + reiter.length);
    await kasten.getByRole('tab', { name: 'Skill 1', exact: true }).click(); const vorher = await text(); await kasten.locator('[data-skvlv="1"]').click(); await p.waitForTimeout(150);
    ok(await p.locator('#pmodal [data-sk="S1"]').inputValue() === '1' && await text() !== vorher, 'ein Level antippen stellt den Skill um und zeigt die Werte dieses Levels');
    await kasten.locator('.skv-tabs [aria-selected="true"]').focus(); await p.keyboard.press('ArrowRight'); ok(await kasten.locator('.skv-tabs [aria-selected="true"]').innerText() === 'Skill 2' && await p.evaluate(() => document.activeElement.dataset.skvt) === 'S2', 'die Pfeiltasten wechseln den Reiter');
    ok(await p.locator('#pmodal [data-noi18n] h2:has-text("What the skills bring"), #pmodal h2:has-text("Was die Fähigkeiten bringen")').count() === 0, 'die Liste „Was die Fähigkeiten bringen“ steht nicht im Spielerfenster');
    await p.locator('#pmodal .pm-done').first().click(); ok(await p.locator('#pmodal .pm-body').count() === 0 || !await p.locator('#pmodal .pm-body').isVisible(), 'das Fenster schließt'); ok(!fehler.length, 'keine Skriptfehler', fehler.slice(0, 2).join(' | ')); await c.close();
  }
  await b.close(); server.close(); console.log(rot ? rot + ' Prüfung(en) rot' : 'alles ok'); process.exit(rot ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
