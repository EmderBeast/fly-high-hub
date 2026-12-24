// Kennt der Gacha-Rechner den Release-Plan? (24.12.2026) Aufruf: node tools/hub/gacha-termine-test.cjs [Hub-Ordner]
// Braucht playwright. Der Rechner und die Wiki-Suche hatten eine eigene Liste mit Karten und Bannern. Sie blieb am 11.11.2026 stehen:
// Sechs Karten standen auf „noch nicht global“, obwohl sie da waren, laufende Banner fehlten. Rot wird der Test, wenn
// - ein Termin in lib/release.js älter ist als das Spiel oder nicht zum ersten Banner der Karte passt,
// - eine SP- oder UR-Karte aus dem Release-Plan im Rechner fehlt oder dort ein anderes Datum hat,
// - ein Banner, das gerade läuft, bei seinen Karten nicht als laufend steht (heute und kurz nach dem Start der letzten Banner, zwei Zeitzonen),
// - der Rechner direkt geöffnet andere Termine nennt als nach einem Seitenwechsel,
// - die Suche ein laufendes Banner nicht findet, seinen Namen nur auf Deutsch zeigt oder zur falschen Karte führt.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const TYP = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYP[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
let rot = 0;
const pruef = (ok, was, mehr) => { console.log((ok ? '  ok   ' : '  ROT  ') + was + (ok || !mehr ? '' : ': ' + mehr)); if (!ok) rot++; };
const START = '2025-07-24';   // erstes Banner in Global. Offiziell offen seit 31.07.2025, ältere Einträge der Spieltabellen stammen aus anderen Ländern
const c0 = {}; c0.window = c0; vm.createContext(c0); vm.runInContext(fs.readFileSync(path.join(ROOT, 'wiki/lib/release.js'), 'utf8'), c0);
const REL = JSON.parse(JSON.stringify(c0.HFH_REL)), von = (b) => Date.parse(b.s + 'Z'), bis = (b) => Date.parse(b.e + 'Z') + 6e4;
const karten = REL.chars.filter((c) => c.r === 'SP' || c.r === 'UR'), name = (id) => { const c = karten.find((x) => x.id === id); return c ? c.n.en : String(id); };

(async () => {
  console.log('Release-Plan');
  const alt = REL.gl.filter((b) => b.s < START); pruef(!alt.length, 'kein Global-Banner ist älter als das Spiel', alt.map((b) => `${b.id} ${b.s} ${b.c.map(name)}`).join(', '));
  const erst = (id) => (REL.gl.filter((b) => b.c.includes(id)).sort((x, y) => (x.s < y.s ? -1 : 1))[0] || { s: '' }).s.slice(0, 10);
  const schief = REL.chars.filter((c) => (c.gl || '') !== erst(c.id)); pruef(!schief.length, 'jedes Global-Datum ist das erste Banner der Karte', schief.map((c) => `${c.n.en} ${c.gl} statt ${erst(c.id)}`).join(', '));

  await new Promise((ok) => server.listen(0, '127.0.0.1', ok)); const BASE = `http://127.0.0.1:${server.address().port}`;
  const b = await chromium.launch();
  const auf = async (hash, uhr, zone = 'Europe/Berlin', lang = 'en') => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block', timezoneId: zone });
    await c.addInitScript((l) => { try { localStorage.setItem('hfh:lang', l); localStorage.setItem('hfhtools:lang', l); } catch (e) {} }, lang);
    await c.clock.setFixedTime(new Date(uhr));
    const p = await c.newPage(); p.fehler = []; p.on('pageerror', (e) => p.fehler.push(e.message)); p.zu = () => c.close();
    await p.goto(BASE + '/wiki/' + hash); return p;
  };
  const bereit = (p) => p.waitForFunction(() => document.querySelector('#gCard option') && document.querySelector('#gWhen').textContent && !document.querySelector('.wk-laden:not([hidden])') && window.HFHDiaEv, null, { timeout: 30000 });

  // Welche Tage? Heute und je ein Tag nach dem Start der letzten drei Banner
  const letzte = [...new Set(REL.gl.map(von))].sort((x, y) => x - y).slice(-3).map((t) => t + 864e5);
  for (const [uhr, zone] of [[Date.now(), 'Europe/Berlin'], ...letzte.map((t, i) => [t, i % 2 ? 'Europe/Berlin' : 'America/Los_Angeles'])]) {
    const tag = new Date(uhr).toISOString().slice(0, 10), laufen = REL.gl.filter((x) => von(x) <= uhr && uhr < bis(x)); console.log(`Gacha-Rechner am ${tag}, ${zone}, ${laufen.length} Banner laufen`);
    const p = await auf('#gacha', uhr, zone); await bereit(p);
    const seite = await p.evaluate(async (ids) => {
      const sel = document.querySelector('#gCard'), aus = {};
      for (const id of ids) { if (![...sel.options].some((o) => o.value === String(id))) { aus[id] = null; continue; } sel.value = id; sel.dispatchEvent(new Event('change')); aus[id] = document.querySelector('#gInfo').innerText; }
      return aus;
    }, karten.map((c) => c.id));
    const fehlt = karten.filter((c) => !seite[c.id]); pruef(!fehlt.length, `alle ${karten.length} SP- und UR-Karten stehen zur Wahl`, fehlt.map((c) => c.n.en).join(', '));
    const datum = (t) => new Intl.DateTimeFormat('en-US', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: zone }).format(new Date(t));
    const falsch = karten.filter((c) => c.gl && seite[c.id] && !seite[c.id].includes(datum(von(REL.gl.filter((x) => x.c.includes(c.id)).sort((x, y) => (x.s < y.s ? -1 : 1))[0]))));
    pruef(!falsch.length, 'jede Karte nennt ihr Global-Datum', falsch.slice(0, 4).map((c) => `${c.n.en} (${c.gl}): ${seite[c.id].split('\n')[0]}`).join(' | '));
    const still = laufen.flatMap((x) => x.c.filter((id) => karten.some((c) => c.id === id) && !new RegExp(datum(von(x)) + '[^\\n]*live now', 'i').test((seite[id] || '').replace(/\t/g, ' '))).map((id) => `${x.id} ${name(id)}`));
    pruef(!still.length, 'jedes laufende Banner steht bei seinen Karten als laufend', still.slice(0, 6).join(', ') + (still.length > 6 ? ` und ${still.length - 6} mehr` : ''));
    const zuviel = karten.filter((c) => !laufen.some((x) => x.c.includes(c.id)) && /live now/i.test(seite[c.id] || '')); pruef(!zuviel.length, 'und sonst keines', zuviel.map((c) => c.n.en).join(', '));
    pruef(!p.fehler.length, 'keine Fehler', p.fehler.join(' | ')); await p.zu();
  }

  console.log('Direkt geöffnet oder nach einem Seitenwechsel');
  { const uhr = Date.now(), p = await auf('#gacha', uhr); await bereit(p); await p.waitForTimeout(600); const direkt = await p.textContent('#gWhen');
    await p.evaluate(() => { location.hash = '#codes'; }); await p.waitForTimeout(500); await p.evaluate(() => { location.hash = '#gacha'; }); await p.waitForTimeout(700);
    const danach = await p.textContent('#gWhen'); pruef(/\d/.test(direkt) && direkt === danach, 'der Rechner nennt dieselben Termine', `„${direkt.trim()}“ und dann „${danach.trim()}“`);
    const wahl = await p.evaluate(() => +document.querySelector('#gCard').value), lauf = REL.gl.filter((x) => x.c.length === 1 && uhr < bis(x)).sort((x, y) => von(x) - von(y));
    pruef(!lauf.length || lauf.some((x) => x.c[0] === wahl), 'beim ersten Besuch ist eine Karte gewählt, deren Banner läuft oder kommt', name(wahl)); await p.zu(); }

  console.log('Suche im Wiki');
  for (const lang of ['en', 'fr']) {
    const uhr = Date.now(), lauf = REL.gl.filter((x) => von(x) <= uhr && uhr < bis(x)), p = await auf('#codes', uhr, 'Europe/Berlin', lang);
    const feld = p.locator('#wikiSearch'); await feld.waitFor({ state: 'visible', timeout: 20000 }); await feld.click(); await p.waitForTimeout(1500);
    const schlecht = [];
    for (const x of lauf) {
      await feld.fill(x.name[lang] || x.name.en); await p.waitForTimeout(450);
      const text = await p.evaluate(() => document.body.innerText); const k = karten.find((c) => c.id === x.c[0]);
      if (!text.includes((x.name[lang] || x.name.en) + ' (') || !text.includes(k.n[lang] || k.n.en)) schlecht.push(`${x.id} ${x.name[lang]}`);
    }
    pruef(!schlecht.length, `findet jedes laufende Banner mit seinem Namen (${lang})`, schlecht.join(', '));
    const eins = lauf.filter((x) => x.c.length === 1).pop(), k = eins && karten.find((c) => c.id === eins.c[0]);
    if (eins) {
      await feld.fill(eins.name[lang] || eins.name.en); await p.waitForTimeout(450); await p.locator('#wsPanel .ws-it', { hasText: (eins.name[lang] || eins.name.en) + ' (' }).filter({ hasText: k.n[lang] || k.n.en }).first().click();
      await p.waitForFunction(() => document.querySelector('#gInfo') && document.querySelector('#gInfo').textContent, null, { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(300);
      const wahl = await p.evaluate(() => +document.querySelector('#gCard').value); pruef(wahl === k.id, `der Treffer öffnet den Rechner mit der Karte des Banners (${lang})`, name(wahl) + ' statt ' + k.n.en);
    }
    await p.zu();
  }

  await b.close(); server.close();
  console.log(rot ? `\n${rot} Prüfungen ROT` : '\nalles ok'); process.exit(rot ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
