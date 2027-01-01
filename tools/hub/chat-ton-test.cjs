/* Chat-Antworten vorlesen (hub/tts/) im echten Browser, mit nachgestelltem Sprachmodell (das echte sind 125 MB):
   nichts lädt vor dem Ja, Abbrechen und Löschen gehen, „Sure!“ fällt weg, Stumm stoppt und bleibt gespeichert.
   node tools/hub/chat-ton-test.cjs [Hub-Ordner] */
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
// Stellvertreter für hub/tts/worker.js: "Laden" bleibt bei der Hälfte stehen, bis die Prüfung weiter will, und spricht eine halbe Minute Stille (lang, damit Stumm auch auf langsamen Rechnern noch etwas zu stoppen hat)
const FAKE = `let go;
onmessage = async (e) => { const d = e.data;
  if (d.cmd === "load") { postMessage({ type: "progress", done: 60e6, total: 125e6 }); setTimeout(async () => { const c = await caches.open("hfh-voice"); for (let i = 0; i < 7; i++) await c.put("/voice-test-" + i, new Response("x")); postMessage({ type: "ready" }); }, 700); }
  if (d.cmd === "speak") postMessage({ type: "audio", id: d.id, rate: 24000, pcm: new Float32Array(24000 * 30) });
};`;
let bad = 0;
const check = (ok, what) => { if (!ok) { bad++; console.log('FAIL ' + what); } };
(async () => {
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const BASE = `http://127.0.0.1:${server.address().port}`;
  const b = await chromium.launch();
  for (const [w, h] of [[1280, 800], [390, 844]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, isMobile: w < 700, hasTouch: w < 700, serviceWorkers: 'block' });
    await c.addInitScript(() => {
      localStorage.setItem('hfh:lang', 'de'); window.__said = []; window.__played = 0; window.__stopped = 0;
      const W = window.Worker; window.Worker = function (u, o) { const x = new W(u, o), post = x.postMessage.bind(x); x.postMessage = (m, t) => { if (m.cmd === 'speak') window.__said.push(m); post(m, t); }; return x; };
      const P = AudioBufferSourceNode.prototype, start = P.start, stop = P.stop;
      P.start = function (t) { window.__played++; return start.call(this, t); }; P.stop = function () { window.__stopped++; return stop.call(this); };
    });
    const fremd = [];
    await c.route('https://huggingface.co/**', (r) => { fremd.push(r.request().url()); r.abort(); });
    await c.route('**/hub/tts/worker.js', (r) => r.fulfill({ contentType: 'text/javascript', body: FAKE }));
    const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    const geladen = []; p.on('request', (r) => { if (/\/hub\/tts\//.test(r.url())) geladen.push(r.url().split('/hub/tts/')[1]); });
    let answer = 'Sure! Start with **Kageyama** and the best team you have:\n- level the ultimate first\n- keep the libero 😀';
    await p.route('**/api/chat', (r) => r.fulfill({ json: { answer, left: 9 } }));
    // Die Hülle schreibt nach dem Laden ihre Adresse um (history.replaceState). Fällt das genau in ein Neuladen, bricht Chromium es ab: dann noch einmal
    const neuLaden = () => p.reload().catch((e) => { if (!/ERR_ABORTED/.test(e.message)) throw e; return p.reload(); });
    const da = () => p.waitForFunction(() => { if (window.hfhHilfe) window.hfhHilfe(); return window.HFHHelper; });
    const wait = (fn, arg) => p.waitForFunction(fn, arg, { timeout: 8000 }).then(() => true, () => false);
    const ask = async (q) => { await p.evaluate(() => HFHHelper.open()); if (await p.locator('#hlpbox footer [data-act=top]').count()) await p.click('#hlpbox footer [data-act=top]'); const n = await p.locator('#hfhchat .msg.bot').count(); await p.fill('#hlpbox textarea', q); await p.click('#hlpbox .send'); await wait((n) => document.querySelectorAll('#hfhchat .msg.bot').length > n, n); await p.waitForTimeout(150); };

    await p.goto(BASE + '/#wiki/home'); await da();
    await ask('Who?');
    check(!geladen.length && !fremd.length && await p.locator('#hlpmute').isHidden(), `${w}: something loaded or mute button shown although off (${geladen})`);
    await p.click('#hfhchat .snd'); await p.waitForSelector('#hlpbox .read');
    await p.click('[data-act=read][data-do=on]');
    check(/125 MB/.test(await p.textContent('#hlpbox .read')) && !geladen.includes('worker.js'), `${w}: no size notice before loading`);
    await p.click('[data-do=load]'); check(await wait(() => document.querySelector('#hlpbox .read progress')?.value === 60e6), `${w}: no progress`);
    await p.click('[data-do=cancel]'); await p.waitForTimeout(900);
    check(await p.evaluate(() => !JSON.parse(localStorage.getItem('hfh:helper') || '{}').read) && await p.locator('#hlpbox .read progress').count() === 0 && await p.locator('[data-do=delete]').count() === 0, `${w}: cancel does not cancel`);
    await p.click('[data-act=read][data-do=on]'); await p.click('[data-do=load]');
    check(await wait(() => !!document.querySelector('#hlpbox [data-do=delete]')), `${w}: no delete button after loading`);
    check(await p.evaluate(() => JSON.parse(localStorage.getItem('hfh:helper')).read === 1), `${w}: not switched on`);
    await ask('Who now?');
    const said = await p.evaluate(() => window.__said.map((m) => m.text));
    check(said.length === 1 && said[0] === 'Start with Kageyama and the best team you have: level the ultimate first. keep the libero.', `${w}: spoken text ${JSON.stringify(said)}`);
    check(await wait(() => window.__played === 1), `${w}: no sound`);
    // Stumm: ein Tipp auf den Knopf an der Figur stoppt, bleibt gespeichert, gilt auch für die festen Tipps
    await p.click('#hlpbox .x'); check(await p.locator('#hlpmute').isVisible(), `${w}: no mute button on the figure`);
    await p.click('#hlpmute'); check(await wait(() => window.__stopped >= 1) && await p.evaluate(() => JSON.parse(localStorage.getItem('hfh:helper')).mute === 1), `${w}: mute does not stop`);
    await ask('And muted?');
    check(await p.evaluate(() => window.__said.length) === 1, `${w}: spoken although muted`);
    await neuLaden(); await da();
    check(await wait(() => document.getElementById('hlpmute')?.textContent === '🔇'), `${w}: mute not kept after reload`);
    await p.click('#hlpmute'); await p.waitForTimeout(500);
    answer = 'Nimm Hinata und den Libero, das ist für dich nicht schwer und geht mit der Aufstellung.';
    await ask('Auf Deutsch?');
    check(await wait(() => /nur bei englischen/.test(document.querySelector('#hfhchat .msg.info')?.textContent || '')) && await p.evaluate(() => window.__said.length) === 0, `${w}: German answer read or no note`);
    answer = 'No! Keep your setter.'; await ask('Sell him?');
    check(await wait(() => window.__said[0]?.text === 'No, Keep your setter.'), `${w}: ${await p.evaluate(() => JSON.stringify(window.__said.map((m) => m.text)))}`);
    await p.evaluate(() => HFHHelper.open()); await p.click('[data-act=custom]'); await p.click('[data-do=delete]');
    check(await wait(async () => !(await caches.keys()).includes('hfh-voice')) && await p.evaluate(() => !JSON.parse(localStorage.getItem('hfh:helper')).read), `${w}: not deleted`);
    // Lautstärke und Tempo: Regler und Zahl gehören zusammen, 0 bis 100, die früheren drei Knöpfe gelten weiter
    const gespeichert = () => p.evaluate(() => JSON.parse(localStorage.getItem('hfh:helper')));
    await p.evaluate(() => localStorage.setItem('hfh:helper', JSON.stringify({ volume: 'low', speed: 'fast' }))); await neuLaden(); await da();
    await p.evaluate(() => HFHHelper.open()); await p.click('[data-act=custom]');
    const wert = (k) => p.evaluate((k) => [...document.querySelectorAll(`#hlpbox [data-r=${k}]`)].map((x) => x.value).join('/'), k);
    check(await wert('volume') === '35/35' && await wert('speed') === '70/70', `${w}: old settings ${await wert('volume')} ${await wert('speed')}`);
    // Das Vorlesen lädt nach und malt das Kästchen dabei bis zu zweimal neu (Skript da, Speicher geprüft). Erst danach tippen, sonst landet die Zahl im alten Feld
    check(await wait(() => { const f = document.querySelector('#hlpbox [type=number][data-r=volume]'), t = Date.now(); if (!window.HFHRead || window.__feld !== f) { window.__feld = f; window.__seit = t; } return window.HFHRead && t - window.__seit > 500; }), `${w}: settings never settle`);
    const zahl = p.locator('#hlpbox [type=number][data-r=volume]');
    await zahl.fill('150'); await zahl.press('Enter'); check(await wert('volume') === '100/100' && (await gespeichert()).volume === 100, `${w}: not limited ${await wert('volume')}`);
    await zahl.fill('-5'); await zahl.press('Enter'); check(await wert('volume') === '0/0', `${w}: below zero ${await wert('volume')}`);
    await zahl.fill(''); await zahl.press('Tab'); check(await wert('volume') === '0/0', `${w}: empty field ${await wert('volume')}`);
    await p.locator('#hlpbox [type=range][data-r=speed]').focus(); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight');
    check(await wert('speed') === '72/72' && (await gespeichert()).speed === 72, `${w}: keyboard ${await wert('speed')}`);
    await p.locator('#hlpbox [data-r=speed]').first().scrollIntoViewIfNeeded(); if (process.env.BILD) await p.screenshot({ path: `${process.env.BILD}-${w}.png` });
    check(!fremd.length, `${w}: ${fremd}`);
    check(!errs.length, `${w}: ${errs}`);
    await c.close();
  }
  await b.close(); server.close();
  console.log(bad ? bad + ' Fehler' : 'ok'); process.exit(bad ? 1 : 0);
})();
