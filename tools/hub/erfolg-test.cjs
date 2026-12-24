#!/usr/bin/env node
/* „Hat dir das geholfen?“ und der Hinweis auf die App (24.12.2026, hub/erfolg.js, HFHWin in hub/shell.js, hub/pwa.js).
   node tools/hub/erfolg-test.cjs [hub-root]   (braucht playwright; NUR=cc,peak,lesen,app,zwei,sprachen nur diese Abschnitte, BILD=<Ordner> legt Bilder ab)
   - die Frage kommt erst nach dem ersten eigenen Ergebnis, steht direkt daneben und bleibt stehen, wenn die App ihr Ergebnis neu zeichnet
   - antworten oder schließen: nie wieder. Ohne Antwort höchstens bei zwei Besuchen
   - die Leiste „Hub als App“ am Handy: beim ersten Besuch nie, nach dem ersten Ergebnis oder an einem anderen Tag schon */
'use strict';
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), NUR = (process.env.NUR || '').split(',').filter(Boolean), BILD = process.env.BILD;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t); };
const TAG = 864e5, KARTEN = [5501, 5601, 5401, 5301, 5302, 5303, 5304];

(async () => {
  await new Promise(done => server.listen(0, '127.0.0.1', done)); const BASE = `http://127.0.0.1:${server.address().port}`, b = await chromium.launch(), fehler = [];
  // Eine Hülle: ls = Speicher beim ersten Laden, handy = 390 Pixel mit Finger. Die acht Sekunden Lesezeit dauern hier 1,6: länger als der Takt der Hülle, die jede Sekunde nachsieht, wo man ist. p.hits = was gezählt würde
  const open = async (hash, { ls = {}, handy = false, lang = 'en', spaet = 0 } = {}) => {
    const c = await b.newContext({ viewport: handy ? { width: 390, height: 844 } : { width: 1280, height: 800 }, isMobile: handy, hasTouch: handy, locale: 'en-US', serviceWorkers: 'block' }), hits = [];
    await c.route(u => u.hostname !== '127.0.0.1' && /^https?:/.test(u.protocol), r => r.abort());
    await c.route('**/api/**', r => { if (/stats\/hit/.test(r.request().url())) { try { hits.push(JSON.parse(r.request().postData())); } catch (e) {} } r.fulfill({ status: 204, body: '' }); });
    if (spaet) await c.route('**/hub/erfolg.js*', async r => { await new Promise(g => setTimeout(g, spaet)); r.continue(); });
    await c.addInitScript(o => { if (!sessionStorage.once) { sessionStorage.once = 1; for (const k in o) localStorage.setItem(k, typeof o[k] === 'string' ? o[k] : JSON.stringify(o[k])); }
      Object.defineProperty(navigator, 'userAgent', { get: () => 'Mozilla/5.0 (Windows NT 10.0) Chrome/140 Safari/537.36' }); navigator.sendBeacon = () => false;   // Zählung an, obwohl hier kein Mensch sitzt
      const st = window.setTimeout; window.setTimeout = (f, ms, ...x) => st(f, ms === 8000 ? 1600 : ms, ...x); },
      Object.assign({ 'hfh:lang': lang, 'st:test': '1', 'hfh-cc-sim-v1:tutOff': 'true' }, ls));
    const p = await c.newPage(); p.hits = hits; p.on('pageerror', e => fehler.push(e.message)); await p.goto(BASE + '/index.html' + hash);
    const rahmen = p => async app => { await p.waitForFunction(a => { const f = document.getElementById('panel-' + a); return f && f.contentDocument && f.classList.contains('on') && !document.querySelector('#load.on'); }, app, { timeout: 30000 }); return p.frames().find(f => new RegExp('/' + app + '/').test(f.url())); };
    const tab = async h => { const q = await c.newPage(); q.on('pageerror', e => fehler.push(e.message)); await q.goto(BASE + '/index.html' + h); return { p: q, fr: rahmen(q) }; };   // noch ein Tab im selben Browser
    return { c, p, fr: rahmen(p), tab };
  };
  const cc = async o => { const f = await o.fr('cc'); await f.waitForFunction(() => { try { return HFH.beispiel && HFH.ccApi().S.teams.length > 3; } catch (e) { return false; } }, null, { timeout: 30000 }); return f; };
  const ergebnis = f => f.waitForFunction(() => { const S = HFH.ccApi().S; return !S.running && S.result && S.result.asked; }, null, { timeout: 60000 });
  // Ein eigenes Team: das Beispiel ohne sein Kennzeichen, dann simulieren wie jemand mit eigenem Team
  const eigenes = async f => { await f.evaluate(() => { const A = HFH.ccApi(), S = A.S, T = A.fixedTeam('b_g_q'); A.migrateTeam(T); A.fixMems(T); if (T.coach) delete T.coach.uid; const da = S.teams.findIndex(t => t.name === 'Meins'); if (da >= 0) A.deleteTeam(da); S.running = false; S.runTok = (S.runTok || 0) + 1; S.teams.push({ name: 'Meins', team: T, solo: 'full', opp: 'quick' }); A.switchTeam(S.teams.length - 1); A.S.runs = 20; A.runSim(); }); await ergebnis(f); };
  const frage = (f, ms = 4000) => f.waitForSelector('.hub-hilf', { timeout: ms }).then(() => f.evaluate(() => { const e = document.querySelector('.hub-hilf'), r = e.getBoundingClientRect(); return { text: e.textContent, in: e.parentElement.id || e.parentElement.className, vor: e.previousElementSibling && (e.previousElementSibling.id || e.previousElementSibling.className) || '', h: Math.min(...[...e.querySelectorAll('button')].map(b => b.getBoundingClientRect().height)), breit: r.right <= innerWidth + 1, n: document.querySelectorAll('.hub-hilf').length }; })).catch(() => null);
  const merk = p => p.evaluate(() => JSON.parse(localStorage.getItem('hfh3in1:win') || 'null'));
  const bild = async (p, n) => { if (BILD) await p.screenshot({ path: path.join(BILD, n + '.png') }); };
  const gezaehlt = (p, e) => p.hits.filter(x => x.e === e).length;
  const angebot = p => p.evaluate(() => { const e = new Event('beforeinstallprompt'); e.prompt = () => { window.gefragt = 1; }; e.userChoice = Promise.resolve({ outcome: 'accepted' }); dispatchEvent(e); return { leiste: !!document.querySelector('#pwaBar.on'), knopf: !!document.querySelector('#pwaBtn.on') }; });

  const teile = {
    async cc() {
      const o = await open('#cc/lineup', { handy: true }), { p } = o, f = await cc(o); await f.evaluate(() => HFH.beispiel()); await ergebnis(f); await p.waitForTimeout(2200);
      ok(!await f.$('.hub-hilf') && !await merk(p) && gezaehlt(p, 'win_cc_example') === 1, 'das Beispielteam zählt für sich, gefragt wird dabei nicht');
      // am Beispiel etwas geändert: ab dann ist es das eigene Team
      const leiste = () => f.evaluate(() => (document.querySelector('.guestbar') || {}).textContent || ''), vor = await leiste(); await f.evaluate(() => { const A = HFH.ccApi(); A.S.team.slots[1].lv = 61; A.save(); A.renderAll(); A.S.runs = 20; A.runSim(); }); await ergebnis(f); await p.waitForTimeout(400);
      ok(/^Example/.test(vor) && !/Example/.test(await leiste()) && gezaehlt(p, 'win_cc') === 1 && gezaehlt(p, 'win_cc_example') === 1, 'ein geändertes Beispiel zählt als eigenes Team, und die Zeile darüber sagt es: ' + await leiste());
      await eigenes(f); const q = await frage(f); await bild(p, 'cc-handy-frage');
      ok(q && /Helpful/.test(q.text) && q.in === 'simLine' && q.breit && q.n === 1, 'erstes eigenes Ergebnis: Die Frage steht in der Ergebnis-Zeile ' + JSON.stringify(q)); ok(q && q.h >= 40, 'am Handy sind die Knöpfe groß genug: ' + (q && q.h));
      ok(gezaehlt(p, 'win_cc') === 1, 'gezählt: win_cc, einmal'); ok((await merk(p) || {}).n === 1, 'als gefragt gemerkt, weil die Zeile zu sehen war');
      await f.evaluate(() => HFH.ccApi().renderAll()); await p.waitForTimeout(200); ok((await frage(f)).n === 1, 'die App zeichnet neu: Die Frage steht wieder da, einmal');
      await f.evaluate(() => { HFH.ccApi().S.runs = 200; HFH.ccApi().runSim(); }); await p.waitForTimeout(60); ok(!await f.$('.hub-hilf'), 'während gerechnet wird, steht sie nicht allein da'); await ergebnis(f); ok(await frage(f), 'danach wieder');
      await f.locator('.hub-hilf button').first().tap(); const d = await frage(f); await bild(p, 'cc-handy-ja'); ok(d && /Thanks/.test(d.text) && /Share/.test(d.text) && !/app/i.test(d.text), 'Ja: Dank und „Teilen“. Ohne Angebot des Browsers kein „Get the app“: ' + (d && d.text));
      ok((await merk(p)).a === 1 && gezaehlt(p, 'help_yes') === 1, 'Antwort gemerkt und gezählt');
      const url = await p.evaluate(() => new Promise(r => { Object.defineProperty(navigator, 'share', { value: x => { r(x.url); return Promise.resolve(); }, configurable: true }); document.getElementById('panel-cc').contentDocument.querySelector('.hub-hilf button').click(); setTimeout(() => r(''), 1500); }));
      ok(/\/p\/cc\/lineup\?ref=share$/.test(url), 'geteilt wird die Seite mit ihrer Herkunft: ' + url);
      await p.reload(); const g = await cc(o); await eigenes(g); await p.waitForTimeout(2000); ok(!await g.$('.hub-hilf'), 'nächster Besuch: keine Frage mehr'); await o.c.close();
    },
    async peak() {
      const o = await open('#peak/lineup', {}), { p } = o, f = await o.fr('peak'); await f.waitForSelector('#simBtn', { timeout: 30000 }); await p.waitForTimeout(800);
      await f.evaluate(() => document.querySelector('#simBtn').click()); await f.waitForSelector('.pk-ms-r', { timeout: 60000 }); const q = await frage(f); await bild(p, 'peak-pc-frage');
      ok(q && q.in === 'pk-ms' && q.breit && gezaehlt(p, 'win_peak') === 1, 'Peak: Frage in der Zeile unter dem Feld ' + JSON.stringify(q));
      await f.locator('.hub-hilf button').nth(1).click(); const d = await frage(f); ok(d && /What was missing/.test(d.text) && (await merk(p)).a === 2 && gezaehlt(p, 'help_no') === 1, 'Nein: „What was missing?“ ' + (d && d.text));
      await f.locator('.hub-hilf button').first().click(); ok(await p.waitForSelector('#wrong[open], #wrong.on, #wrong dialog[open], dialog#wrong', { timeout: 6000 }).then(() => 1).catch(() => 0), '„Tell us“ öffnet das Fenster von „Wrong?“'); await o.c.close();
    },
    async lesen() {   // Seiten, die ihr Ergebnis gleich zeigen
      for (const [hash, app, wo] of [['#me/pick', 'me', 'pk-top'], ['#me/compare', 'me', 'vs-v2'], ['#me/for-you', 'me', 'ccBest']]) {
        const o = await open(hash, { handy: hash === '#me/pick', ls: { 'hfh:own': { v: 1, t: 1, chars: KARTEN } } }), f = await o.fr(app), q = await frage(f, 9000); if (hash === '#me/pick' && q) { await f.locator('.hub-hilf').scrollIntoViewIfNeeded(); await bild(o.p, 'pick-handy-frage'); }
        for (let i = 0; i < 40 && !gezaehlt(o.p, 'win_' + hash.slice(1).replace('/', '_')); i++) await o.p.waitForTimeout(100); ok(q && q.vor.includes(wo) && q.breit && gezaehlt(o.p, 'win_' + hash.slice(1).replace('/', '_')) === 1, `${hash}: Frage unter dem Ergebnis ` + JSON.stringify(q)); await o.c.close();
      }
      const o = await open('#me/for-you'), f = await o.fr('me'); await o.p.waitForTimeout(2600); ok(!await f.$('.hub-hilf') && !await merk(o.p), 'ohne Karten kein Ergebnis und keine Frage'); await o.c.close();
    },
    async langsam() {   // Die Datei mit der Frage kommt spät, inzwischen wechselt man die Seite: trotzdem nur eine Frage, und sie steht still
      const o = await open('#me/meta', { ls: { 'hfh:own': { v: 1, t: 1, chars: KARTEN } }, spaet: 500 }), { p } = o, f = await o.fr('me'); await p.evaluate(() => { location.hash = '#me/pick'; }); await p.waitForTimeout(150); await p.evaluate(() => { location.hash = '#me/save'; });
      await f.waitForSelector('.hub-hilf', { timeout: 9000 }).catch(() => {}); await p.waitForTimeout(900);
      const s = await f.evaluate(() => new Promise(g => { let n = 0; const w = new MutationObserver(l => { n += l.length; }); w.observe(document.body, { childList: true, subtree: true }); setTimeout(() => { w.disconnect(); g([document.querySelectorAll('.hub-hilf').length, n]); }, 700); })), k = await p.evaluate(() => document.querySelectorAll('script[src="hub/erfolg.js"]').length);
      ok(s[0] === 1 && s[1] < 6 && k === 1, 'langsames Netz und zwei Seitenwechsel: eine Frage, eine Datei, nichts flackert ' + JSON.stringify([...s, k])); await o.c.close();
    },
    async ohneFenster() {   // „Nein“, dann ist das Netz weg: Der Knopf sagt es, statt still zu bleiben
      const o = await open('#me/pick', { ls: { 'hfh:own': { v: 1, t: 1, chars: KARTEN } } }), { p } = o, f = await o.fr('me'); await frage(f, 9000); await p.route('**/hub/wrong.js*', r => r.abort()); await f.locator('.hub-hilf button').nth(1).click(); await f.locator('.hub-hilf button').first().click();
      ok(await f.waitForFunction(() => /No connection/.test((document.querySelector('.hub-hilf') || {}).textContent), null, { timeout: 5000 }).then(() => 1, () => 0), '„Tell us“ ohne Netz sagt „No connection“'); await o.c.close();
    },
    async nebenbei() {   // Die Rechnung wird fertig, während man eine andere Seite liest: Deren Frage bleibt stehen, und im Simulator kommt sie beim Zurückkommen
      const o = await open('#cc/lineup', { ls: { 'hfh:own': { v: 1, t: 1, chars: KARTEN } } }), { p } = o, f = await cc(o); await p.evaluate(() => { location.hash = '#me/pick'; }); const m = await o.fr('me'), q = await frage(m, 9000); await eigenes(f); await p.waitForTimeout(700);
      ok(q && await m.$('.hub-hilf') && !await f.$('.hub-hilf') && gezaehlt(p, 'win_cc') === 1, 'im Hintergrund fertig: gezählt, und die Frage auf der offenen Seite bleibt'); await p.evaluate(() => { location.hash = '#cc/lineup'; }); const z = await frage(f, 5000); ok(z && z.in === 'simLine' && !await m.$('.hub-hilf'), 'zurück im Simulator steht sie dort'); await o.c.close();
    },
    async waehrend() {   // geändert oder neu geladen, bevor jemand das Ergebnis sah
      const o = await open('#cc/lineup'), { p } = o, f = await cc(o); await f.evaluate(() => { HFH.ccApi().S.runs = 2000; HFH.beispiel(); }); await f.waitForFunction(() => HFH.ccApi().S.running); const lief = await f.evaluate(() => { const A = HFH.ccApi(); A.S.team.slots[1].lv = 61; A.save(); return A.S.running; }); await ergebnis(f); await p.waitForTimeout(700);
      ok(lief && gezaehlt(p, 'win_cc_example') === 1 && !gezaehlt(p, 'win_cc') && !await merk(p) && !await f.$('.hub-hilf'), 'während der Rechnung geändert: Das Ergebnis gehört noch zum Beispiel'); await o.c.close();
      // Peak: Die Zeile unter dem Feld steht auch ohne Ergebnis da
      const z = await open('#peak/lineup'), g = await z.fr('peak'); await g.waitForSelector('#simBtn', { timeout: 30000 }); await z.p.waitForTimeout(800); await z.p.evaluate(() => { location.hash = '#me/banners'; }); await z.fr('me'); await g.evaluate(() => document.querySelector('#simBtn').click()); await g.waitForSelector('.pk-ms-r', { timeout: 60000, state: 'attached' }); await z.p.waitForTimeout(300);
      const da = gezaehlt(z.p, 'win_peak'); await z.p.evaluate(() => HFHShell.reloadFrames()); await z.p.waitForTimeout(1500); await z.p.evaluate(() => { location.hash = '#peak/lineup'; }); const n = await z.fr('peak'); await n.waitForSelector('.pk-ms', { timeout: 30000 });
      ok(da === 1 && !await frage(n, 2500), 'nach dem Neuladen im Hintergrund ist das Ergebnis weg, dann fragt auch niemand danach'); await z.c.close();
    },
    async zwei() {
      const o = await open('#me/pick', { ls: { 'hfh:own': { v: 1, t: 1, chars: KARTEN } } }), { p } = o; const wie = [];
      // ein Besuch = ein Tab. Neu laden ist kein neuer Besuch: Es zählt weder das Ergebnis noch die Frage doppelt
      for (let i = 0; i < 3; i++) for (const neu of [0, 1]) { if (neu) await wie.o.p.reload(); else wie.o = i ? await o.tab('#me/pick') : o;
        const f = await wie.o.fr('me'), q = await frage(f, i > 1 ? 3500 : 6000); if (q) { await f.locator('.hub-hilf').scrollIntoViewIfNeeded(); await wie.o.p.waitForTimeout(400); } wie.push(!!q); }
      ok(wie.join() === 'true,true,true,true,false,false' && (await merk(p)).n === 2, 'ohne Antwort: bei zwei Besuchen gefragt, beim dritten nicht mehr, neu geladen ist kein neuer Besuch ' + wie.join());
      await wie.o.p.waitForTimeout(1800); ok(gezaehlt(p, 'win_me_pick') === 3, 'drei Besuche, sechsmal geladen: das Ergebnis zählt dreimal ' + gezaehlt(p, 'win_me_pick')); await o.c.close();
      const z = await open('#me/pick', { ls: { 'hfh:own': { v: 1, t: 1, chars: KARTEN } } }), f = await z.fr('me'); await frage(f, 5000); await f.locator('.hub-hilf .x').click(); ok((await merk(z.p)).a === 3 && !await f.$('.hub-hilf'), 'geschlossen heißt: nicht mehr fragen'); await z.c.close();
    },
    async app() {   // Leiste „Hub als App“ am Handy
      const neu = await open('#wiki/home', { handy: true }); await neu.p.waitForTimeout(900); const a = await angebot(neu.p); ok(!a.leiste && await neu.p.evaluate(() => +localStorage.getItem('pwa:first') > 1e12), 'erster Besuch: keine Leiste, auch wenn der Browser die Installation anbietet');
      await neu.p.evaluate(() => localStorage.setItem('pwa:first', String(Date.now() - 864e5))); await neu.p.reload(); await neu.p.waitForTimeout(500); ok((await angebot(neu.p)).leiste, 'am nächsten Tag: Leiste'); await bild(neu.p, 'app-leiste'); await neu.c.close();
      const alt = await open('#wiki/home', { handy: true, ls: { 'st:seen': '1' } }); await alt.p.waitForTimeout(500); ok((await angebot(alt.p)).leiste, 'wer den Hub schon kannte: Leiste'); await alt.c.close();
      const erst = await open('#wiki/home', { handy: true, ls: { 'hfh3in1:win': { t: 1 } } }); await erst.p.waitForTimeout(500); ok((await angebot(erst.p)).leiste, 'nach dem ersten Ergebnis: Leiste'); await erst.c.close();
      const pc = await open('#wiki/home'); await pc.p.waitForTimeout(500); const k = await angebot(pc.p); ok(k.knopf && !k.leiste, 'PC: der kleine Knopf im Kopf steht gleich da'); await pc.c.close();
      const ja = await open('#me/pick', { handy: true, ls: { 'hfh:own': { v: 1, t: 1, chars: KARTEN } } }), f = await ja.fr('me'); await angebot(ja.p); await frage(f, 5000); await f.locator('.hub-hilf button').first().tap(); const t = await frage(f); await bild(ja.p, 'pick-handy-ja');
      await f.locator('.hub-hilf button', { hasText: 'Get the app' }).tap(); ok(/Get the app/.test(t.text) && await ja.p.evaluate(() => window.gefragt === 1), 'nach „Yes“ gibt es den Hub als App, ein Tipp öffnet das Angebot des Browsers'); await ja.c.close();
    },
    async sprachen() {
      const o = await open('#me/pick', { ls: { 'hfh:own': { v: 1, t: 1, chars: KARTEN } } }), f = await o.fr('me'); await frage(f, 5000);
      const l = await o.p.evaluate(() => { const T = HFHFrage.TX, k = Object.keys(T.de).join(); return Object.keys(T).map(x => x + ':' + (Object.keys(T[x]).join() === k && Object.values(T[x]).every(Boolean))).join(' '); }); ok(l === 'de:true en:true es:true fr:true pt:true', 'alle fünf Sprachen vollständig: ' + l);
      await o.p.locator('#top .langSel, .langSel').first().selectOption('de').catch(() => {}); await o.p.waitForTimeout(700); const d = await frage(f); ok(d && /Hat dir das geholfen/.test(d.text), 'Sprache umgestellt: ' + (d && d.text)); await o.c.close();
    }
  };
  await Promise.all(Object.entries(teile).filter(([k]) => !NUR.length || NUR.includes(k)).map(async ([k, f]) => { try { await f(); } catch (e) { ok(false, k + ': ' + String(e && e.message || e).split('\n')[0]); } }));
  ok(!fehler.length, 'keine JavaScript-Fehler ' + [...new Set(fehler)].join(' | '));
  await b.close(); server.close(); console.log(bad ? `${bad} Fehler` : 'Alles ok'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('ABBRUCH', e); process.exit(1); });
