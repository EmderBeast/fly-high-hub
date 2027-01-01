/* Der Hub-Helfer (hub/helper.js) im echten Browser: jede Führung muss am PC und am Handy ihre Stelle finden.
   node tools/hub/helper-test.cjs [Hub-Ordner]   (braucht playwright, rund 4 Minuten) */
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
let bad = 0;
const check = (ok, what) => { if (!ok) { bad++; console.log('FAIL ' + what); } };
(async () => {
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const BASE = `http://127.0.0.1:${server.address().port}`;
  const b = await chromium.launch();
  for (const [w, h] of [[1280, 800], [390, 844]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, isMobile: w < 700, hasTouch: w < 700, serviceWorkers: 'block' });
    // Die eigenen Einführungen der Seiten (Diamanten-Rechner) gelten als gesehen, sonst liegt ihr Fenster über der Stelle
    await c.addInitScript(() => { try { if (!sessionStorage.getItem('t')) { sessionStorage.setItem('t', '1'); localStorage.setItem('hfh:lang', 'de'); localStorage.setItem('hfh-tools-diamanten-v1-tut', '1'); } } catch (e) {} });
    let atSpot = 0;
    const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    // Die Figur steht auch auf der Startseite von selbst da, ohne Berührung
    const da = () => p.waitForFunction(() => { if (window.hfhHilfe) window.hfhHilfe(); return window.HFHHelper; });
    await p.goto(BASE + '/#wiki/home'); await p.waitForTimeout(1500);
    check(await p.locator('#hlpvor').isVisible(), `${w}: figure missing without a touch`);
    await da();
    check(await p.waitForFunction(() => !document.getElementById('hlpvor') && !document.querySelector('#hlp').hidden, null, { timeout: 8000 }).then(() => true, () => false), `${w}: still picture not replaced`);
    // Tipp auf die Figur öffnet ihre Sprechblase: Fragen, Feld zum freien Fragen, kein getrenntes Chatfenster
    await p.route('**/api/chat', (r) => r.fulfill({ json: { answer: 'Antwort vom Bot', left: 9 } }));
    await p.click('#hlp'); check(await p.locator('#hlpbox').isVisible() && await p.locator('#hfhchat.open').count() === 0, `${w}: figure does not open its speech box`);
    check(await p.locator('#hlpbox [data-act=sub]').count() > 3 && await p.locator('#hlpbox textarea').isVisible() && await p.locator('#hlpbox [data-act=custom]').isVisible(), `${w}: questions, input or customize missing`);
    await p.fill('#hlpbox textarea', 'Wer ist gut?'); await p.click('#hlpbox .send');
    check(await p.waitForFunction(() => /Antwort vom Bot/.test(document.querySelector('#hlpbox .msg.bot')?.textContent || ''), null, { timeout: 8000 }).then(() => true, () => false), `${w}: answer not in the speech box`);
    check(await p.locator('#hlpbox .pic').isVisible() && await p.locator('#hlpbox .clr').isVisible() && await p.locator('#hlpbox .ai').isVisible(), `${w}: screenshot, clear or AI note missing`);
    await p.click('#hlpbox footer [data-act=top]'); check(await p.locator('#hlpbox [data-act=talk]').isVisible(), `${w}: no way back to the conversation`);
    await p.click('#hlpbox [data-act=talk]'); await p.click('#hlpbox .clr'); check(await p.locator('#hlpbox [data-act=sub]').count() > 3, `${w}: clear does not return to the questions`);
    await p.click('#hlpbox .x'); check(await p.locator('#hlpbox').isHidden(), `${w}: speech box does not close`);
    // das große Fenster gibt es weiter über die Leiste
    await p.click('#hlp'); await p.click('#hlpbox .x'); await p.click('.chatbtn'); check(await p.locator('#hfhchat.open textarea').isVisible() && await p.locator('#hlpbox').isHidden(), `${w}: chat window from the top bar`);
    await p.click('#hfhchat .x');
    // Die Dateien sind am PC und am Handy dieselben: einmal prüfen reicht (sonst läuft die Prüfung in ihre Zeitgrenze)
    if (w > 700) {
      for (const f of Object.keys(await p.evaluate(() => HFHHelper.chars))) {
        for (const n of [f, f + '-head']) check(fs.existsSync(path.join(ROOT, 'hub/helper', n + '.webp')), 'image ' + n);
      }
      for (const f of Object.keys(await p.evaluate(() => HFHHelper.anim))) for (const n of [f, f + '-head']) check(fs.existsSync(path.join(ROOT, 'hub/helper', n + '.webp')), 'image ' + n);
      const strips = await p.evaluate(() => Object.keys(HFHHelper.anim).flatMap((f) => Object.keys(HFHHelper.anim[f]).filter((k) => k !== 'w').map((k) => [f + '-' + k, HFHHelper.anim[f].w, HFHHelper.anim[f][k][0]])));
      for (const [name, fw, frames] of strips) {
        const size = await p.evaluate((u) => new Promise((ok) => { const i = new Image(); i.onload = () => ok([i.width, i.height]); i.onerror = () => ok(null); i.src = u; }), BASE + '/hub/helper/' + name + '.webp');
        check(size && size[0] === fw * frames && size[1] === 240, `strip ${name}: ${size}`);
        // abgeschnitten? Kein Bild darf den Rand seiner Zelle berühren (unten stehen die Füße auf der Kante)
        const cut = await p.evaluate(([u, fw]) => new Promise((ok) => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if ((y === 0 || x % fw === 0 || x % fw === fw - 1) && d[(y * c.width + x) * 4 + 3] > 60) n++; ok(n); }; i.src = u; }), [BASE + '/hub/helper/' + name + '.webp', fw]);
        check(cut < 3, `strip ${name}: figure touches the cell edge (${cut})`);
      }
    }
    // Bewegung: Bildstreifen läuft
    check(await p.waitForFunction(() => { const s = document.querySelector('#hlp .spr'); return !s.hidden && s.getAnimations().length > 0; }, null, { timeout: 8000 }).then(() => true, () => false), `${w}: figure is not animated`);
    // Figur wechseln bleibt gespeichert
    await p.evaluate(() => HFHHelper.open()); await p.click('[data-act=pickchar]');
    // Suche in der Auswahl
    const shown = () => p.locator('#hlpbox [data-act=char]:visible').count();
    const all = await shown();
    check(all === Object.keys(await p.evaluate(() => HFHHelper.chars)).length, `${w}: picker shows ${all}`);
    await p.fill('#hlpbox .find', 'miya'); check(await shown() === 3, `${w}: search by family name`);
    await p.fill('#hlpbox .find', 'nekoma ken'); check(await shown() === 1, `${w}: search by school and name`);
    await p.fill('#hlpbox .find', 'zzz'); check(await shown() === 0 && await p.locator('#hlpbox .none').isVisible(), `${w}: empty search`);
    await p.fill('#hlpbox .find', '');
    await p.fill('#hlpbox .find', 'karasuno'); check(await p.locator('#hlpbox .girls [data-act=char]:visible').count() === 4, `${w}: girls found by school`);
    await p.fill('#hlpbox .find', '');
    await p.click('[data-act=char][data-id=kenma]');
    check(await p.evaluate(() => JSON.parse(localStorage.getItem('hfh:helper')).c === 'kenma'), 'character saved');
    check(await p.locator('#hlpbox [data-act=skin]').count() === 3, `${w}: outfits offered`);
    await p.click('[data-act=skin][data-id=kenma-sakura]');
    check(await p.evaluate(() => JSON.parse(localStorage.getItem('hfh:helper')).c === 'kenma-sakura'), 'outfit saved');
    check(await p.waitForFunction(() => document.querySelector('#hlp .spr').style.backgroundImage.includes('kenma-sakura'), null, { timeout: 8000 }).then(() => true, () => false), `${w}: outfit not animated`);
    const tours = await p.evaluate(() => Object.fromEntries(Object.entries(HFHHelper.tours).map(([k, v]) => [k, v.length])));
    for (const [id, n] of Object.entries(tours)) {
      await p.evaluate(() => { HFHHelper.setOff(true); HFHHelper.open(); });
      if (await p.locator('#hlpbox [data-act=top]').count()) await p.click('#hlpbox [data-act=top]');
      let found = false;
      const topics = await p.locator('#hlpbox [data-act=sub]').count();
      for (let i = 0; i < topics && !found; i++) {
        await p.click(`#hlpbox [data-act=sub][data-i="${i}"]`);
        const q = p.locator(`#hlpbox [data-act=go][data-id=${id}]`);
        if (await q.count()) { await q.click(); found = true; } else await p.click('#hlpbox [data-act=top]');
      }
      check(found, `${w} ${id}: not reachable through the questions`); if (!found) continue;
      for (let s = 1; s <= n; s++) {
        const ring = await p.waitForFunction(() => !document.getElementById('hlpring').hidden, null, { timeout: 12000 }).then(() => true, () => false);
        check(ring, `${w} ${id} step ${s}: spot not marked`);
        if (ring && w > 700) {
          await p.waitForTimeout(2200);
          const o = await p.evaluate(() => { const f = document.getElementById('hlp'), r = document.getElementById('hlpring').getBoundingClientRect(), a = f.getBoundingClientRect(); return { at: !!f.dataset.point, over: a.left < r.right - 2 && a.right > r.left + 2 && a.top < r.bottom - 2 && a.bottom > r.top + 2, out: a.left < 0 || a.top < 0 || a.right > innerWidth || a.bottom > innerHeight }; });
          if (o.at) atSpot++;
          check(!o.out && !(o.at && o.over), `${w} ${id} step ${s}: figure covers the spot or leaves the screen`);
        }
        await p.click('#hlpbox [data-act=next]');
      }
    }
    if (w > 700) check(atSpot > 10, `figure stood next to the spot only ${atSpot} times`);
    // Anpassen: Name, Größe, Seite, Art zu reden bleiben nach dem Neuladen, die Figur bleibt im Bild
    const stand = () => p.evaluate(() => { const r = document.getElementById('hlp').getBoundingClientRect(); return { x: r.x, r: r.right, h: r.height, out: r.left < 0 || r.right > innerWidth || r.bottom > innerHeight }; });
    await p.reload(); await da(); await p.waitForTimeout(600); const vorher = await stand();   // frisch geladen steht die Figur auf ihrem Platz
    // Das Vorlesen lädt nach und zeichnet die Seite neu: mitten im Tippen darf der Name dabei nicht verloren gehen
    await p.route('**/hub/tts/tts.js', async (r) => { await new Promise((ok) => setTimeout(ok, 700)); await r.continue(); });
    await p.evaluate(() => HFHHelper.open());
    await p.click('[data-act=custom]');
    await p.click('#hlpbox .name'); await p.keyboard.type('Su'); await p.waitForFunction(() => window.HFHRead, null, { timeout: 8000 }).catch(() => {}); await p.waitForTimeout(200); await p.keyboard.type('nny');
    check(await p.inputValue('#hlpbox .name') === 'Sunny', `${w}: typing is interrupted when reading aloud has loaded`);
    await p.fill('#hlpbox .name', 'Sunny'); for (const [k, v] of [['side', 'l'], ['size', 'l'], ['talk', 'short']]) await p.click(`[data-k=${k}][data-v=${v}]`);
    check(await p.textContent('#hlpbox header b') === 'Sunny', `${w}: own name in the header`);
    await p.reload(); await da(); await p.waitForTimeout(600); const nachher = await stand();
    check(nachher.x < w / 3 && vorher.x > w / 2 && nachher.h > vorher.h && !nachher.out, `${w}: left and large ${JSON.stringify([vorher, nachher])}`);
    await p.evaluate(() => HFHHelper.open());
    check(await p.textContent('#hlpbox header b') === 'Sunny' && await p.textContent('#hlpbox .body p') === 'Welches Thema?', `${w}: name and way of talking after reload`);
    const b2 = await p.locator('#hlpbox').boundingBox(); check(b2.x >= 0 && b2.x + b2.width <= w, `${w}: box on screen on the left`);
    await p.click('[data-act=custom]'); for (const [k, v] of [['side', 'r'], ['size', 'm'], ['talk', 'normal']]) await p.click(`[data-k=${k}][data-v=${v}]`); await p.click('#hlpbox .x');
    // Vorlesen: ab Werk kein Ton, eingeschaltet kommt nach jedem Klick der passende Satz, und jeder Satz hat seine Datei
    const toene = []; p.on('request', (r) => { if (r.url().endsWith('.mp3')) toene.push(r.url().split('/voice/')[1]); });
    await p.evaluate(() => HFHHelper.open()); await p.click('[data-act=custom]');
    check(!toene.length && await p.locator('#hlpbox .test').isHidden(), `${w}: sound although reading aloud is off`);
    await p.click('[data-k=voice][data-v=v2]'); await p.click('footer [data-act=top]'); await p.click('[data-act=sub][data-i="0"]'); await p.click('[data-act=go][data-id=ccTeam]'); await p.waitForTimeout(400);
    check(['v2/hi.mp3', 'v2/ask.mp3', 'v2/what.mp3', 'v2/ccTeam-0.mp3'].every((x) => toene.includes(x)), `${w}: sentences read ${toene}`);
    const saetze = ['hi', 'ask', 'what', 'end1'].flatMap((k) => [k, 'casual-' + k, 'short-' + k, 'cheer-' + k]).concat(await p.evaluate(() => Object.entries(HFHHelper.tours).flatMap(([id, s]) => s.map((x, i) => id + '-' + i))));
    for (const v of ['v1', 'v2', 'v3']) for (const s of saetze) check(fs.existsSync(path.join(ROOT, 'hub/helper/voice', v, s + '.mp3')), `voice ${v}/${s}`);
    // Sobald die Stelle gefunden ist, rückt das Fenster am Handy nach oben. Ein Klick genau in dem Moment trifft die Seite dahinter
    await p.waitForFunction(() => !document.getElementById('hlpring').hidden, null, { timeout: 12000 }).catch(() => {}); await p.waitForTimeout(300);
    await p.click('#hlpbox [data-act=end]'); await p.click('[data-act=custom]'); await p.click('[data-k=voice][data-v=off]'); await p.click('#hlpbox .x');
    // „Bewegung reduzieren“: nichts läuft
    await p.emulateMedia({ reducedMotion: 'reduce' }); await p.waitForTimeout(300);
    check(await p.evaluate(() => document.querySelector('#hlp .spr').hidden && !document.getElementById('hlp').getAnimations({ subtree: true }).length), `${w}: still moving with reduced motion`);
    await p.emulateMedia({ reducedMotion: 'no-preference' });
    // Erst neu laden, wenn hub/handy.js den Verlaufseintrag des Fensters weggeräumt hat (80 ms nach dem Klick): history.go() bricht ein Neuladen ab, das noch auf die Seite wartet
    // Ausblenden bleibt nach dem Neuladen, ⚙️ Anpassen holt die Figur zurück
    await p.evaluate(() => HFHHelper.open()); await p.click('[data-act=off]');
    await p.waitForFunction(() => !(history.state || {}).fenster); await p.waitForTimeout(300); await p.reload(); await da();
    check(await p.locator('#hlp').isHidden(), `${w}: hidden after reload`);
    if (w < 700) { await p.click('#menuBtn'); await p.click('#side .prefOpen'); } else await p.click('#prefBtn');
    await p.click('#prefs [data-hlp="0"]'); await p.click('#prefs .pclose');
    check(await p.locator('#hlp').isVisible(), `${w}: back through Customize`);
    check(!errs.length, `${w}: page errors ${errs.join(' | ')}`);
    await c.close();
  }
  await b.close(); server.close();
  console.log(bad ? bad + ' failed' : 'helper ok'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
