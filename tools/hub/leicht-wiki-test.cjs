// Bleibt die Startseite leicht? (23.12.2026) Aufruf: node tools/hub/leicht-wiki-test.cjs [Hub-Ordner]
// Braucht playwright. Öffnet das Wiki in der Hülle wie ein Handy beim ersten Besuch (leerer Cache, Englisch) und zählt am eigenen
// Server mit, was die Seite holt, bevor jemand sie berührt. Rot wird der Test, wenn die Startseite wieder schwer wird:
// Video-Abspieler, Rechenkern, volle Spieldaten oder eingebaute Werkzeuge vor der ersten Berührung, oder mehr KB als GRENZE.
// Dazu: Mit dem kleinen Auszug der Spieldaten sieht die Startseite genauso aus wie mit den vollen, auch in den Reihen, die erst beim Antippen
// aufgehen, Bilder halten sie nicht auf und laden erst in der Nähe des Fensters, das Video holt den Abspieler erst beim Start, andere Unterseiten holen ihre Dateien nach (Lade-Zustand,
// Ausfall, schneller Wechsel), der Team Builder den Motor erst für die Wertung (Lade-Zustand, Ausfall, richtige Zahlen), und die
// abgeleiteten Dateien (tools/wiki/leicht.cjs) passen zu ihren Quellen.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib'), vm = require('vm');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const GRENZE = 440;   // KB ohne Bilder, gepackt wie bei Cloudflare (brotli). Stand 24.12.2026: 427 KB. Das Fenster „Stimmt nicht?“ (12 KB) lädt erst beim Antippen, die Kurzhilfe (19 KB) mit der ersten Berührung
const NIE = [/\/hub\/(account|android-sync)\.js/, /\/guide\/guide\.js/, /\/hls\.light\.min\.js/, /\.m3u8$/, /\/wiki\/vid\/.*\.(ts|mp4|m4s)$/, /\/com\/lib\.js/, /\/discord\/videos\.json/,
  /\/wiki\/lib\/(hfh-data|events|tr-game|engine|exercising|rechner|banner|diaev|packs|packs-data|pullplan|matchguess|herkunft|herkunft-checks|herkunft-texte|formel|subs|simacc|vidmeta|vidcom)\.js/];
const BILD = /\.(webp|jpe?g|png|svg|ico|gif)$/i;
const TYP = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
const PACK = new Set(['.html', '.js', '.css', '.json', '.svg']), packs = new Map();
let holte = [], bremse = null, dazu = null;   // bremse(Pfad) -> Millisekunden Verzögerung, -1 = Verbindung reißt ab, -2 = Fehler 503. dazu(Pfad) -> Text, der ans Ende der Datei kommt
const server = http.createServer(async (q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p), x = path.extname(f).toLowerCase(), ms = bremse ? bremse(p) : 0;
  if (ms === -2) { r.writeHead(503); return r.end(); } if (ms < 0) return r.destroy(); if (ms) await warte(ms);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { holte.push([p, 0]); r.writeHead(404); return r.end(); }
  const mehr = dazu && dazu(p); if (mehr) { holte.push([p, 0]); r.writeHead(200, { 'content-type': TYP[x] }); return r.end(fs.readFileSync(f, 'utf8') + mehr); }
  let b; if (PACK.has(x)) { b = packs.get(f); if (!b) packs.set(f, b = zlib.brotliCompressSync(fs.readFileSync(f), { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 } })); } else b = fs.readFileSync(f);
  holte.push([p, b.length]);
  r.writeHead(200, { 'content-type': TYP[x] || 'application/octet-stream', 'content-length': b.length, ...(PACK.has(x) ? { 'content-encoding': 'br' } : {}) }); r.end(b);
});
let rot = 0;
const pruef = (ok, was, mehr) => { console.log((ok ? '  ok   ' : '  ROT  ') + was + (ok || !mehr ? '' : ': ' + mehr)); if (!ok) rot++; };
const warte = (ms) => new Promise((ok) => setTimeout(ok, ms));

// Dateien des Wikis ohne Browser laden
const laden = (...dateien) => { const c = { console, URL, URLSearchParams }; c.window = c; vm.createContext(c); for (const f of dateien) vm.runInContext(fs.readFileSync(path.join(ROOT, 'wiki/lib', f), 'utf8'), c); return c; };

(async () => {
  // ---------- Abgeleitete Dateien
  console.log('Abgeleitete Dateien');
  let echo = ''; try { require('child_process').execFileSync(process.execPath, [path.join(ROOT, 'tools/wiki/leicht.cjs'), '--check'], { stdio: 'pipe' }); } catch (e) { echo = String(e.stdout) + String(e.stderr); }
  pruef(!echo, 'passen zu ihren Quellen', echo);
  const roh = laden('hfh-data.js').HFH_RAW, motor = laden('engine.js').HFH, klein = laden('werte.js').HFH; motor.loadData(roh); klein.loadData(roh);
  let zahl = 0, anders = ''; const gleich = (was, a, b) => { zahl++; if (JSON.stringify(a) !== JSON.stringify(b)) anders = anders || was; };
  for (const c of roh.characters) { gleich('skillMaxOf ' + c.id, motor.skillMaxOf(c), klein.skillMaxOf(c)); for (const lv of [1, 19, 20, 21, 40, 45, 60, 70, 71, 80]) for (const st of [undefined, 2, 4, 6]) gleich(`baseStats ${c.id} ${lv} ${st}`, motor.baseStats(c.id, lv, false, st), klein.baseStats(c.id, lv, false, st)); }
  for (const m of roh.memories) for (let lv = 1; lv <= 80; lv++) gleich(`memStats ${m.id} ${lv}`, motor.memStats(m, lv, roh), klein.memStats(m, lv, roh));
  for (const c of roh.coaches) for (let lv = 1; lv <= 15; lv++) for (const r of [1, 2, 3]) { const co = { id: c.id, level: lv, lv: r, pas: motor.COACH_PA.slice(lv, lv + 5).map((x, i) => ({ t: x.id, pos: motor.PA_POS[i] })) }; gleich(`Coach ${c.id} ${lv}`, [motor.coachRatingEst(co), motor.coachRating(co)], [klein.coachRatingEst(co), klein.coachRating(co)]); }
  for (const k of ['COACH_PA', 'PA_POS', 'POT_SETS', 'POT_SEC']) gleich(k, motor[k], klein[k]);
  pruef(!anders, `werte.js rechnet wie der Motor (${zahl} Vergleiche)`, anders);

  await new Promise((ok) => server.listen(0, '127.0.0.1', ok)); const BASE = `http://127.0.0.1:${server.address().port}`;
  const b = await chromium.launch();
  let uhr = 0;   // steht die Uhr der Seite auf einem anderen Tag?
  const auf = async (adresse, handy = true, lang = 'en', merk = {}) => {
    const c = await b.newContext({ viewport: handy ? { width: 390, height: 844 } : { width: 1280, height: 900 }, isMobile: handy, hasTouch: handy, serviceWorkers: 'block' });
    await c.addInitScript((o) => { try { for (const k in o) localStorage.setItem(k, o[k]); } catch (e) {} }, { 'hfh:lang': lang, 'hfhtools:lang': lang, ...merk });
    if (uhr) await c.clock.setFixedTime(new Date(uhr));
    const p = await c.newPage(); p.fehler = []; p.on('pageerror', (e) => p.fehler.push(e.message)); holte = [];
    await p.goto(BASE + adresse); p.wiki = async () => { for (let i = 0; i < 100; i++) { const f = p.frames().find((x) => /\/wiki\//.test(x.url())); if (f) return f; await warte(50); } throw new Error('kein Wiki-Rahmen'); };
    p.zu = () => c.close(); return p;
  };
  // Alle Reihen der Startseite aufklappen (per Skript: das zählt nicht als erste Berührung)
  const reihen = (f) => f.evaluate(() => { const zu = [...document.querySelectorAll('#tab-wiki [data-reihe][aria-expanded=false]')]; zu.forEach((x) => x.click()); return zu.length; });

  // ---------- Startseite vor der ersten Berührung
  console.log('Startseite');
  let p = await auf('/#wiki/home'), w = await p.wiki();
  await w.locator('.sta-gross').waitFor({ timeout: 30000 }); await p.waitForFunction(() => !document.getElementById('load').classList.contains('on'), null, { timeout: 30000 }); await warte(2500);
  const da = [...new Map(holte.map((x) => [x[0], x])).values()];   // jede Datei einmal, wie mit Browser-Cache
  const kb = Math.round(da.filter(([u]) => !BILD.test(u)).reduce((a, [, n]) => a + n, 0) / 1024);
  const zuviel = da.map(([u]) => u).filter((u) => NIE.some((re) => re.test(u)));
  pruef(!zuviel.length, 'nichts Schweres vor der ersten Berührung', zuviel.join(', '));
  pruef(kb <= GRENZE, `${kb} KB ohne Bilder (Grenze ${GRENZE})`, da.filter(([u, n]) => !BILD.test(u) && n > 12000).sort((x, y) => y[1] - x[1]).map(([u, n]) => Math.round(n / 1024) + ' ' + u).join(', '));
  pruef(await w.locator('.sta-bk').count() === 3 && await w.locator('.sta-fragen a').count() === 8 && await w.locator('.sta-jetzt .sta-z').count() >= 2, 'Startseite ist vollständig');
  // Aufgeklappt wird es wieder eine lange Seite
  pruef(await reihen(w) === 7 && await w.locator('.wk-cat').count() === 8 && await w.locator('.wk-feat .skh').count() >= 1 && await w.locator('.ev-vid video').count() >= 1, 'alle sieben Reihen gehen auf'); await warte(1200);
  // Bilder: was unter dem Fenster steht, lädt erst beim Blättern. Hintergründe und Vorschaubilder ab 500 px vorher (bilderSpaeter in wiki.js),
  // <img> holt der Browser selbst schon früher: 1250 px bei gutem Netz, 3000 px, solange er das Netz nicht kennt (wie hier)
  const bilder = () => w.evaluate(() => [...document.querySelectorAll('#tab-wiki *')].filter((x) => x.offsetParent).map((x) => { const bg = /url\("?([^")]+)/.exec(getComputedStyle(x).backgroundImage), u = x.tagName === 'IMG' ? (x.complete && x.naturalWidth ? x.currentSrc : '') : x.poster || (bg && bg[1]) || '';
    return u && !u.startsWith('data:') ? [Math.round(x.getBoundingClientRect().top - innerHeight) - (x.tagName === 'IMG' ? 3100 : 600), new URL(u, location.href).pathname] : null; }).filter(Boolean));
  const alle = await bilder(), nahe = new Set(alle.filter(([y]) => y <= 0).map(([, u]) => u)), fern = [...new Set(alle.filter(([y, u]) => y > 0 && !nahe.has(u)).map(([, u]) => u))];
  pruef(nahe.size > 5 && !fern.length, `Bilder weit unter dem Fenster warten (${nahe.size} geladen)`, fern.join(', '));
  pruef(!holte.some(([u]) => NIE.some((re) => re.test(u))), 'auch das Aufklappen holt nichts Schweres', [...new Set(holte.map(([u]) => u).filter((u) => NIE.some((re) => re.test(u))))].join(', '));
  // Auszug der Spieldaten (hfh-kern.js, auf Deutsch dazu tr-kern-de.js) gegen die vollen Daten: heute und in den nächsten Wochen dieselbe Seite, ohne
  // dass ein Feld oder Text fehlt, und dieselben Fenster hinter den Events. Rot? KERN oder events() in tools/wiki/leicht.cjs ergänzen
  const seite = (f, neu) => f.evaluate((neu) => { if (neu) HFHW.route(); const r = document.querySelector('#tab-wiki').cloneNode(true); r.querySelectorAll('.vidCh').forEach((x) => x.remove()); r.querySelectorAll('[data-ck]').forEach((x) => { x.textContent = ''; }); return r.innerHTML; }, neu)
    .then((h) => h.replace(/ poster="[^"]*"/g, '').replace(/background-image: ?url\([^)]*\);?/g, '').replace(/ style=""/g, ''));   // Bilder und Kapitel kommen erst beim Blättern dazu, die Uhren laufen weiter
  const T = [0, 2, 5, 9, 14, 21, 30], jetzt = Date.now(), sprach = (l) => { localStorage.setItem('hfh:lang', l === 'de' ? 'de' : 'en'); localStorage.setItem('hfhtools:lang', l); };
  for (const lang of ['en', 'de']) {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), f = await c.newPage(); await c.addInitScript(sprach, lang); await f.goto(BASE + '/wiki/'); await f.locator('.sta-gross').waitFor({ timeout: 30000 }); await reihen(f);   // was offen ist, baut route() mit auf
    const tage = async () => { const o = []; for (const t of T) { await c.clock.setFixedTime(new Date(jetzt + t * 864e5)); o.push(await seite(f, true)); }
      await c.clock.setFixedTime(new Date(jetzt)); o.push(await f.evaluate(() => { HFHW.route(); return [...document.querySelectorAll('#tab-wiki [data-hev]')].map((x) => { x.click(); return document.querySelector('.ev-modal').innerHTML; }).join('\n'); })); return o; };
    const klein = await tage(), fehlt = await f.evaluate(() => HFH_KERN.fehlt), kern = await f.evaluate(() => !HFHB._.D.characters[0].hasOwnProperty('lv80') && (S.lang === 'en' || HFH_GTR === HFH_GTR_KERN));
    await f.evaluate(() => HFHLade.holeAlle(HFHLade.VOLL)); const voll = await tage(), ab = [...T, 'Event-Fenster'].filter((t, i) => klein[i] !== voll[i]);
    pruef(kern && !fehlt && !ab.length && klein.every((h) => h.length > 20000), `kleiner Auszug der Spieldaten reicht für die Startseite (${lang}, ${T.length} Tage und alle Event-Fenster)`, fehlt || 'anders: ' + ab.join(', ')); await c.close();
  }
  // Video: der Abspieler kommt erst jetzt
  const v = w.locator('video[data-vid]').first(); holte = [];
  await v.evaluate((x) => { x.play().catch(() => {}); });
  for (let i = 0; i < 100 && !holte.some(([u]) => /f\.m3u8$/.test(u) && holte.some(([y]) => /hls\.light/.test(y))); i++) await warte(50);
  pruef(holte.some(([u]) => /\/hls\.light\.min\.js$/.test(u)) && holte.some(([u]) => /\.m3u8$/.test(u)), 'Video-Abspieler lädt beim Start eines Videos', JSON.stringify(holte.map((x) => x[0])));
  // ganz nach unten: jetzt sind alle Bilder da, auch in den aufgeklappten Kästen
  await w.evaluate(async () => { document.querySelectorAll('#tab-wiki details:not([open])').forEach((x) => { x.open = true; });
    for (let y = 0; y < document.scrollingElement.scrollHeight; y += 500) { document.scrollingElement.scrollTo(0, y); await new Promise((ok) => setTimeout(ok, 60)); } });
  await warte(700);
  const leer = await w.evaluate(() => [...document.querySelectorAll('#tab-wiki img, #tab-wiki video, #tab-wiki .hev-pic')].filter((x) => x.offsetParent && !(x.tagName === 'IMG' ? x.complete && x.naturalWidth : x.tagName === 'VIDEO' ? x.poster : /url\(/.test(x.style.backgroundImage))).map((x) => x.outerHTML.slice(0, 120)));
  pruef(!leer.length, 'beim Blättern kommen alle Bilder', leer.slice(0, 3).join(' '));
  pruef(holte.some(([u]) => u === '/wiki/lib/hfh-data.js') && holte.some(([u]) => u === '/guide/guide.js') && await w.evaluate(() => !HFHLade.fertig('players')), 'erste Berührung holt die vollen Spieldaten und die Kurzhilfe vorab');
  pruef(!p.fehler.length, 'keine Skriptfehler', p.fehler.join(' | ')); await p.zu();
  // Was erst beim Blättern dazukommt (Kapitel und Kommentare unter dem Video, Bilder), schiebt nichts weg: ihr Platz ist von Anfang an frei
  bremse = (u) => (/\/(videos\.json|com\/lib\.js)$/.test(u) ? 700 : 0); p = await auf('/#wiki/home'); w = await p.wiki(); await w.locator('.sta-gross').waitFor({ timeout: 30000 }); await p.waitForFunction(() => !document.getElementById('load').classList.contains('on'), null, { timeout: 30000 }); await warte(500);
  await reihen(w); await warte(500);
  const ruck = await w.evaluate(async () => { let s = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) s += e.value; }).observe({ type: 'layout-shift' }); const r = document.scrollingElement, warte = (ms) => new Promise((ok) => setTimeout(ok, ms)), ch = document.querySelector('#tab-wiki .ev-vid .vidCh'), leer = !ch.childNodes.length;
    r.scrollTo(0, ch.getBoundingClientRect().top + r.scrollTop - innerHeight / 2); await warte(1800); const voll = ch.childNodes.length > 0 && !!ch.nextElementSibling; for (let y = r.scrollTop; y < r.scrollHeight; y += 400) { r.scrollTo(0, y); await warte(80); } await warte(500); return { s, leer, voll }; });
  pruef(ruck.leer && ruck.voll && ruck.s < 0.002, 'beim Blättern rückt nichts', JSON.stringify(ruck)); await p.zu(); bremse = null;
  // Bilder hängen im Netz: die Seite steht trotzdem (der Hub zeigt das Wiki erst, wenn sein Rahmen fertig geladen ist)
  let los = 0; bremse = (u) => (/\/wiki\/(img|vid)\//.test(u) ? Math.max(0, los - Date.now()) : 0); los = Date.now() + 9000;
  p = await auf('/#wiki/home'); w = await p.wiki(); await p.waitForFunction(() => !document.getElementById('load').classList.contains('on'), null, { timeout: 30000 });
  pruef(Date.now() < los && await w.locator('.sta-gross').isVisible(), 'Bilder halten die Startseite nicht auf'); los = 0; await p.zu(); bremse = null;

  // Die Startseite will ein Feld, das der Auszug nicht hat: dann kommen die vollen Daten von selbst, und nichts fehlt
  dazu = (u) => (u === '/wiki/lib/hfh-kern.js' ? '(function(){var c=HFH_RAW.characters,P=Object.getPrototypeOf(c[0]);c.forEach(function(x){delete x.name});Object.defineProperty(P,"name",{get:function(){HFH_KERN.fehlt=HFH_KERN.fehlt||"characters.name";return""}})})();' : '');
  p = await auf('/#wiki/home'); w = await p.wiki(); await w.waitForFunction(() => window.HFHB && Object.hasOwn(HFHB._.D.characters[0], 'lv80'), null, { timeout: 30000 }); await warte(300);
  pruef(await seite(w) === await seite(w, true) && !p.fehler.length, 'fehlt doch ein Feld, holt sie die vollen Daten nach', p.fehler.join(' | ')); await p.zu();
  // Fehlt es erst in einer Reihe, kommen sie beim Aufklappen: die Namen der Fähigkeiten stehen nur beim „Spieler des Tages“
  dazu = (u) => (u === '/wiki/lib/hfh-kern.js' ? '(function(){var P;HFH_RAW.characters.forEach(function(c){if(!Object.hasOwn(c,"skills"))return;for(var k in c.skills){P=Object.getPrototypeOf(c.skills[k]);delete c.skills[k].name}});Object.defineProperty(P,"name",{get:function(){HFH_KERN.fehlt=HFH_KERN.fehlt||"skill.name";return""}})})();' : '');
  p = await auf('/#wiki/home'); w = await p.wiki(); await w.locator('.sta-gross').waitFor({ timeout: 30000 }); await warte(800); const zuFrueh = await w.evaluate(() => Object.hasOwn(HFHB._.D.characters[0], 'lv80'));
  await reihen(w); const spaeter = await w.waitForFunction(() => Object.hasOwn(HFHB._.D.characters[0], 'lv80') && document.querySelector('#sta-wiki .skh b').textContent, null, { timeout: 15000 }).then(() => true, () => false); await warte(300);
  pruef(!zuFrueh && spaeter && await seite(w) === await seite(w, true) && !p.fehler.length, 'fehlt es erst in einer Reihe, kommen sie beim Aufklappen', [zuFrueh, spaeter, ...p.fehler].join(' | ')); await p.zu(); dazu = null;

  // ---------- Andere Sprachen: am Anfang nur der Auszug der Spieltexte, beim Umschalten und auf anderen Seiten die ganzen
  console.log('Sprachen');
  const TR = laden('tr-game.js').HFH_GTR, held = '#tab-wiki .sta-jetzt .sta-t b', zeigt = (soll) => w.waitForFunction(([s, x]) => document.querySelector(s).textContent === x, [held, soll], { timeout: 15000 }).then(() => true, () => false);
  const kam = (d) => holte.some(([u]) => u === '/wiki/lib/' + d + '.js'), um = (l) => w.evaluate((l) => document.querySelector('#ldList [data-lang="' + l + '"]').click(), l);
  // Die erste Karte in „Jetzt im Spiel“, „Hanamaki (Blazing Beach)“: ihr Zusatz ist Spieltext. Er wechselt mit den Bannern: den nächsten Tag nehmen, an dem es geht
  let en, wer; for (uhr = Date.now(); ; uhr += 864e5) { p = await auf('/#wiki/home'); w = await p.wiki(); await w.locator('.sta-gross').waitFor({ timeout: 30000 }); en = await w.locator(held).first().textContent();
    const [, ruf, zusatz] = /^(.*) \((.*)\)$/.exec(en) || []; wer = ruf && roh.characters.find((c) => c.name.endsWith(` (${zusatz})`) && c.name.split(' ').includes(ruf.toUpperCase())); if (wer && TR[wer.name] && TR[wer.name].de && TR[wer.name].fr) break; await p.zu(); }
  const heisst = (l) => en.split(' (')[0] + ' (' + TR[wer.name][l].split(' (')[1]; await um('de');
  pruef(await zeigt(heisst('de')) && heisst('de') !== en && kam('tr-game') && !p.fehler.length, `Umschalten auf Deutsch holt die Spieltexte nach („${en}“ → „${heisst('de')}“)`, p.fehler.join(' | ')); await p.zu();
  p = await auf('/#wiki/home', true, 'de'); w = await p.wiki(); await w.locator('.sta-gross').waitFor({ timeout: 30000 }); await warte(1500);
  pruef(await zeigt(heisst('de')) && kam('tr-kern-de') && !kam('tr-game') && !kam('hfh-data'), 'deutsche Startseite kommt mit dem Auszug der Spieltexte aus'); await um('fr');
  pruef(await zeigt(heisst('fr')) && kam('tr-game'), 'von dort auf Französisch: ganze Spieltexte'); await um('de'); await zeigt(heisst('de')); await p.evaluate(() => { location.hash = '#wiki/player-5104'; }); await w.locator('h1.wk-h1').waitFor({ timeout: 15000 });
  const n5104 = roh.characters.find((c) => c.id === 5104).name.split(/ \(|\)/); pruef((await w.locator('h1.wk-h1').textContent()).includes(TR[n5104[1]].de) && !p.fehler.length, `Spielerseite auf Deutsch („${TR[n5104[1]].de}“)`, await w.locator('h1.wk-h1').textContent() + ' ' + p.fehler.join(' | ')); await p.zu();
  dazu = (u) => (u === '/wiki/lib/tr-kern-de.js' ? 'delete HFH_GTR[' + JSON.stringify(wer.name) + '];' : '');
  p = await auf('/#wiki/home', true, 'de'); w = await p.wiki(); pruef(await w.locator(held).first().waitFor({ timeout: 30000 }).then(() => zeigt(heisst('de'))) && kam('tr-game') && !p.fehler.length, 'fehlt doch ein Text, holt sie die ganzen nach', p.fehler.join(' | ')); await p.zu(); dazu = null;

  // Kommen die Spieltexte beim ersten Versuch nicht an, steht am Ende trotzdem alles auf Deutsch da: der nächste Versuch zählt, auch wenn das Wiki schon läuft
  for (const [adr, datei, sel, soll] of [['/#wiki/home', 'tr-kern-de', held, heisst('de')], ['/#wiki/player-5104', 'tr-game', 'h1.wk-h1', TR[n5104[1]].de]]) for (const oft of [1, 2, 3]) {
    let ab = oft; bremse = (u) => (u === '/wiki/lib/' + datei + '.js' && ab-- > 0 ? -2 : 0); p = await auf(adr, true, 'de'); w = await p.wiki();
    const da = await w.waitForFunction(([s, t]) => { const x = document.querySelector(s), b = document.querySelector('.wartet > .lade button'); if (b) b.click(); return x && x.textContent.includes(t); }, [sel, soll], { timeout: 12000 }).then(() => true, () => false);
    pruef(da && !p.fehler.length, `${datei}.js kommt ${oft}-mal nicht an: ${adr.slice(1)} steht trotzdem auf Deutsch da`, await w.locator(sel).first().textContent({ timeout: 1000 }).catch(() => 'keine Seite') + ' ' + p.fehler.join(' | ')); await p.zu(); bremse = null; }
  uhr = 0;

  // ---------- Unterseiten, deren Dateien erst mit ihnen kommen
  console.log('Unterseiten');
  const bremsen = (o) => { bremse = (u) => { for (const k in o) if (u.endsWith('/' + k)) return typeof o[k] === 'function' ? o[k]() : o[k]; return 0; }; };
  // Der Hub trägt jede Sekunde die Adresse der offenen Seite ein und überschreibt dabei selten eine gerade erst gesetzte: dann noch einmal
  const hin = async (x) => { for (let i = 0; i < 9; i++) { await p.evaluate((h) => { location.hash = h; }, '#wiki/' + x); await warte(60); if (await p.evaluate(() => location.hash) === '#wiki/' + x) return; } };
  const sieht = (sel) => w.locator(sel).first().isVisible();
  const offen = () => p.waitForFunction(() => !document.getElementById('load').classList.contains('on'), null, { timeout: 30000 });
  p = await auf('/legal/'); const eins = await p.evaluate(() => history.length); await p.zu();
  p = await auf('/#wiki/home'); w = await p.wiki(); await w.locator('.sta-gross').waitFor({ timeout: 30000 }); await offen(); await warte(400);
  pruef(await p.evaluate(() => history.length) === eins, 'Startseite legt keinen zweiten Eintrag im Verlauf an (Zurück-Taste)');
  bremsen({ 'hfh-data.js': 1500 }); await hin('players'); await warte(350);
  pruef(await sieht('#tab-players > .lade') && !(await sieht('#tab-players .pcard3')), 'Spielerliste bei langsamem Netz: sofort „Loading …“'); await w.locator('#tab-players .pcard3').first().waitFor({ timeout: 15000 }); await warte(800);
  pruef(await w.locator('#tab-players .pcard3').count() === roh.characters.length && await sieht('.hub-how[data-help=guide]') && !(await w.locator('.wartet, .lade').count()), 'danach stehen alle Spieler da, mit „How it works“', String(await w.locator('#tab-players .pcard3').count()));
  bremsen({ 'rechner.js': 1500 }); await hin('diamond-calculator'); await warte(350);
  pruef(await sieht('#tab-diamanten > .lade') && !(await sieht('#tab-diamanten h2')), 'langsames Netz: sofort „Loading …“ statt halber Seite', await w.locator('#tab-diamanten').innerText());
  await w.locator('#incPanel label').first().waitFor({ timeout: 15000 }); await warte(500);
  const teile = [await w.locator('#srcBody tr').count() > 15, (await w.locator('#evPanel').textContent()).length > 100, (await w.locator('#bannerPanel').textContent()).length > 100, !(await w.locator('.wartet, .lade').count())];
  for (const [v, sel] of [['pull', '#ppPanel .pp-card'], ['char', '#charPanel .cp-t'], ['dia', '#incPanel']]) { await w.evaluate((x) => document.querySelector(`#diaNav [data-view=${x}]`).click(), v); teile.push(await sieht(sel)); }   // per Skript: beim ersten Besuch liegt das Tutorial darüber
  pruef(teile.every(Boolean), 'danach steht der ganze Rechner mit seinen drei Ansichten', teile.join(' '));
  let bruch = 99; bremsen({ 'exercising.js': () => (bruch-- > 0 ? -1 : 0) }); await hin('exercising-questions'); await w.locator('#tab-exercising > .lade button').waitFor({ timeout: 15000 }); bruch = 0;
  pruef(!(await sieht('#q')), 'Netz weg: Knopf statt leerer Seite');
  await w.locator('#tab-exercising > .lade button').click(); await w.locator('#rows tr').first().waitFor({ timeout: 15000 });
  pruef(await w.locator('#rows tr').count() > 40 && await sieht('#q') && await w.locator('#pageTitle').textContent() === 'Exercising: Questions', 'neuer Versuch klappt');
  bremsen({ 'herkunft.js': 1200, 'simacc.js': 300 }); await hin('sources'); await warte(200); await hin('sim-accuracy'); await w.locator('#tab-simacc .wk-panel').first().waitFor({ timeout: 15000 }); await warte(1500);
  pruef(await sieht('#tab-simacc .wk-tbl') && !(await sieht('#tab-sources')) && await w.locator('#pageTitle').textContent() === 'Sim vs. real game', 'schneller Wechsel: die letzte Seite gewinnt');
  await hin('player-5104'); await w.locator('h1.wk-h1').waitFor({ timeout: 15000 }); await warte(300);
  pruef(await w.locator('#tab-article .src-tbl').count() === 1 && (await w.locator('#pageTitle').textContent()).includes(roh.characters.find((c) => c.id === 5104).name.split(' ')[0]) && await p.evaluate(() => location.hash) === '#wiki/player-5104', 'Spieler-Artikel ist vollständig', await w.locator('#pageTitle').textContent());
  pruef(!p.fehler.length, 'keine Skriptfehler', p.fehler.join(' | ')); await p.zu(); bremse = null;
  // Der Release-Plan ist in die Bannerseite gewandert: die alte Adresse führt dorthin, und zwar nur einmal
  p = await auf('/#wiki/release-plan'); w = await p.wiki(); await w.waitForFunction(() => location.hash === '#banners' && document.querySelector('#tab-banners .wk-tbl'), null, { timeout: 30000 }); await offen(); await warte(800);
  pruef(await p.evaluate(() => history.length) === eins && await p.evaluate(() => location.hash) === '#wiki/banners' && !p.fehler.length, 'alte Adresse #wiki/release-plan führt weiter, ohne im Verlauf stehen zu bleiben', await p.evaluate(() => history.length + ' ' + location.hash) + ' statt ' + eins + ' ' + p.fehler.join(' | ')); await p.zu();
  // Ein geteilter Video-Link kommt als #wiki/videos an, erst das Wiki weiß, auf welcher der drei Videoseiten das Video steht. Der Klick des Hubs danach darf das nicht zurückdrehen
  p = await auf('/#wiki/peak-videos'); w = await p.wiki(); await w.locator('#tab-peakvideos #vidMain').waitFor({ timeout: 30000 }); const film = await w.locator('#vidList [data-vplay]').last().getAttribute('data-vplay'); await p.zu();
  for (const [von, h] of [['/#video/' + film, ''], ['/#more', '#video/' + film]]) {
    p = await auf(von); if (h) { await p.locator('#area.on').waitFor({ timeout: 30000 }); await p.evaluate((x) => { location.hash = x; }, h); }
    w = await p.wiki(); await w.locator('#vidMain').waitFor({ state: 'attached', timeout: 30000 }); await offen(); await warte(800); const da = await w.locator('#vidMain').getAttribute('data-vid'), adr = await p.evaluate(() => location.hash);
    pruef(da === film && /^#wiki\/(cc|peak)-videos$/.test(adr) && !kam('hfh-kern') && !p.fehler.length, `Video-Link${h ? ' aus dem Hub heraus' : ''} öffnet genau dieses Video`, [da, 'statt', film, adr, kam('hfh-kern'), ...p.fehler].join(' ')); await p.zu(); }
  // Spielerseite direkt: ihre Dateien kommen gleich mit, die Startseite wird dafür nicht erst aufgebaut
  p = await auf('/#wiki/player-5104'); w = await p.wiki(); await w.locator('h1.wk-h1').waitFor({ timeout: 30000 }); await offen(); await warte(300);
  pruef(await w.locator('#tab-article .src-tbl').count() === 1 && !(await w.locator('#tab-wiki .sta-gross').count()), 'Spielerseite direkt: vollständig, ohne Umweg über die Startseite');
  pruef(!holte.some(([u]) => /\/(hfh-kern|exercising|rechner|hls\.light\.min|engine)\.js$/.test(u)) && !p.fehler.length, 'ohne fremde Werkzeuge und Skriptfehler', p.fehler.join(' | '));
  await p.evaluate(() => { location.hash = '#wiki/home'; }); await w.locator('.sta-gross').waitFor({ timeout: 15000 }); pruef(await sieht('.sta-gross'), 'von dort zur Startseite'); await p.zu();
  // Genauso direkt mit einer Kurzadresse und aus dem Hub heraus, wenn das Wiki noch gar nicht offen war
  p = await auf('/#team-builder'); w = await p.wiki(); await w.locator('.court2').waitFor({ timeout: 30000 }); await offen(); const kurz = kam('hfh-kern'); await p.zu();
  p = await auf('/#more'); await p.locator('#area.on').waitFor({ timeout: 30000 }); await p.evaluate(() => { location.hash = '#wiki/players'; }); w = await p.wiki(); await w.locator('#tab-players .pcard3').first().waitFor({ timeout: 30000 }); await offen(); await warte(300);
  pruef(!kurz && !kam('hfh-kern') && await p.evaluate(() => location.hash) === '#wiki/players' && !p.fehler.length, 'Kurzadresse und Wechsel aus dem Hub: auch ohne Umweg über die Startseite', [kurz, kam('hfh-kern'), await p.evaluate(() => location.hash), ...p.fehler].join(' | ')); await p.zu();
  // Suche: findet auch, was sonst erst mit anderen Seiten lädt. Am Handy im Hub über die Lupe oben und die letzte Zeile ihrer Liste
  p = await auf('/#wiki/home'); w = await p.wiki(); await w.locator('.sta-gross').waitFor({ timeout: 30000 }); await offen(); await warte(400);
  await p.locator('#searchBtn').click(); await p.keyboard.type('puddle'); await p.locator('.hfhs-wiki').click(); await w.locator('.ws-it').first().waitFor({ timeout: 15000 }); await w.locator('.ws-it').first().click(); await w.locator('#rows tr').first().waitFor({ timeout: 15000 }); await warte(200);
  pruef(await w.locator('#rows tr').count() < 5 && /puddle/i.test(await w.locator('#rows').innerText()), 'Suche findet eine Exercising-Frage und öffnet sie', await w.locator('#rows').innerText());
  pruef(!p.fehler.length, 'keine Skriptfehler', p.fehler.join(' | ')); await p.zu();
  // Kommen die vollen Daten, während jemand mit den Pfeiltasten schon etwas gewählt hat, rutscht die Liste: gewählt bleibt trotzdem dasselbe
  p = await auf('/#wiki/home', false); w = await p.wiki(); await w.locator('.sta-gross').waitFor({ timeout: 30000 }); await offen(); await warte(400); bremsen({ 'exercising.js': 1500 });
  await w.evaluate(() => hfhSuche('spirit')); await w.locator('.ws-it').first().waitFor({ timeout: 15000 });
  const gewaehlt = () => w.locator('.ws-it[aria-selected=true] .ws-t b').textContent(), stelle = () => w.evaluate(() => [...document.querySelectorAll('.ws-it')].findIndex((x) => x.getAttribute('aria-selected') === 'true'));
  for (let i = 0; i < 2; i++) await w.locator('#wikiSearch').press('ArrowDown'); const vor = [await gewaehlt(), await stelle()];
  await w.waitForFunction((t) => !document.querySelector('.ws-foot').textContent.includes(t), await w.evaluate(() => KURZ[S.lang].lade[0]), { timeout: 15000 }); const nachher = [await gewaehlt(), await stelle()];
  pruef(nachher[0] === vor[0] && nachher[1] !== vor[1] && !p.fehler.length, `Suche: gewählt bleibt „${vor[0]}“, wenn mehr Treffer dazukommen`, vor + ' / ' + nachher + ' ' + p.fehler.join(' | ')); await p.zu(); bremse = null;
  // Kommentare unter dem großen Video stehen offen, auch wenn der Abspieler beim Start eines anderen Videos noch lädt
  bremsen({ 'hls.light.min.js': 1800 }); p = await auf('/legal/'); await p.context().route('**/api/com/**', (x) => x.fulfill({ json: { ok: true, comments: [], list: [] } })); await p.goto(BASE + '/#wiki/videos'); w = await p.wiki(); await w.locator('#tab-videos #vidMain').waitFor({ timeout: 30000 }); await offen(); await w.locator('#tab-videos .vidCom').first().waitFor({ state: 'attached', timeout: 15000 });
  const lang = await w.evaluate(() => { for (const id of [...document.querySelectorAll('#vidList [data-vplay]')].map((x) => x.dataset.vplay)) { document.querySelector(`#vidList [data-vplay="${id}"]`).click(); if (/\.m3u8$/.test(document.querySelector('#vidMain').getAttribute('src'))) return id; } }); await warte(900);
  const kom = await w.evaluate(() => [!!document.querySelector('#tab-videos .vd-wait'), document.querySelector('#vidMain').dataset.vid, !!document.querySelector('#tab-videos .vidCom[open]')]);
  pruef(kom[0] && kom[1] === lang && kom[2] && !p.fehler.length, 'Kommentare unter dem Video sind offen, auch während der Abspieler noch lädt', kom + ' ' + p.fehler.join(' | ')); await warte(1200); await p.zu(); bremse = null;

  // ---------- Ohne Netz gehen wie bisher alle Seiten, sobald der Service Worker die Seite kennt (zweiter Besuch): die übrigen Dateien kommen in Ruhe nach
  console.log('Ohne Netz');
  { const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); p = await c.newPage(); p.fehler = []; p.on('pageerror', (e) => p.fehler.push(e.message));
    const besuch = async () => { await p.goto('about:blank'); await p.goto(BASE + '/#wiki/home'); await offen(); };
    await besuch(); await p.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 30000 }); await besuch(); holte = []; await warte(1000);
    const frueh = holte.filter(([u]) => NIE.some((re) => re.test(u))).map(([u]) => u); await p.waitForFunction(() => localStorage.getItem('pwa:wiki'), null, { timeout: 60000 }); await c.setOffline(true); w = p.frames().find((x) => /\/wiki\//.test(x.url()));
    const ohne = []; for (const [h, sel] of [['players', '#tab-players .pcard3'], ['sources', '#tab-sources .src-tbl'], ['formula', '#tab-formula .fx-grid'], ['diamond-calculator', '#incPanel label'], ['exercising-questions', '#rows tr'], ['player-5104', 'h1.wk-h1'], ['release-plan', '.wk-rel tr']]) { await hin(h); await w.locator(sel).first().waitFor({ timeout: 8000 }).catch(() => ohne.push(h)); }
    pruef(!frueh.length && !ohne.length, 'nach dem zweiten Besuch gehen alle Seiten ohne Netz, und das Nachladen beginnt erst in Ruhe', 'zu früh ' + frueh.join(' ') + ' fehlt ' + ohne.join(' '));
    await hin('home'); await w.locator('.sta-gross').waitFor({ timeout: 8000 }); await reihen(w); await w.evaluate(async () => { for (let y = 0; y < document.scrollingElement.scrollHeight; y += 500) { document.scrollingElement.scrollTo(0, y); await new Promise((ok) => setTimeout(ok, 40)); } }); await warte(400);
    const klein = await w.evaluate(() => ['[data-clmeta]', '.ev-vid .vidCh'].map((s) => document.querySelector('#tab-wiki ' + s).textContent)); pruef(/^v\d/.test(klein[0]) && /\d/.test(klein[1]), 'auch was die Startseite erst beim Blättern holt (Fassung des Clients, Kapitel)', klein.join(' | ').slice(0, 200));
    pruef(!p.fehler.length, 'keine Skriptfehler', p.fehler.join(' | ')); await c.close(); }

  // ---------- Team Builder: Feld sofort, Wertung mit Lade-Zustand, danach richtige Zahlen
  console.log('Team Builder');
  const Team = { cur: 0, list: [{ name: 'Test', slots: { 4: { id: 5201, lv: 80 }, 3: { id: 5301, lv: 70, stars: 5 }, 2: { id: 1101, lv: 80 } }, libero: null, bench: {}, coach: { id: roh.coaches[0].id, level: 15, pas: [] } }] };
  const soll = Object.values(Team.list[0].slots).reduce((a, x) => a + motor.rating({ ...x }, { collLv: 5, training: true, gallery: 10000 }).total, 0) + motor.coachRating(Team.list[0].coach);
  const zahlIn = (f) => f.locator('#tab-teambuilder .rt-tile.hero .v').textContent().then((x) => +x.replace(/\D/g, ''));
  const profi = { 'hfhtools:teams': JSON.stringify(Team), 'hfhtools:adv': 'true', 'hfh:pro': '1' };
  p = await auf('/#wiki/team-builder', true, 'en', { 'hfhtools:teams': JSON.stringify(Team) }); w = await p.wiki(); await w.locator('.court2 .cc.full').first().waitFor({ timeout: 30000 }); await warte(800);
  pruef(!holte.some(([u]) => /\/engine\.js$/.test(u)), 'ohne erweiterten Modus kein Motor'); await p.zu();
  bremse = (u) => (/\/wiki\/lib\/engine\.js$/.test(u) ? 2500 : 0);
  p = await auf('/#wiki/team-builder', true, 'en', profi); w = await p.wiki(); await w.locator('.court2 .cc.full').first().waitFor({ timeout: 30000 });
  pruef(await w.locator('[data-mot]').count() === 1 && await w.locator('.cc.full').count() === 3 && !(await zahlIn(w)), 'Feld steht sofort, Wertung zeigt „loading …“');
  await w.locator('[data-mot]').waitFor({ state: 'detached', timeout: 15000 }); let ist = await zahlIn(w);
  pruef(ist === soll, `danach die Wertung des Motors (${soll})`, String(ist)); pruef(!p.fehler.length, 'keine Skriptfehler', p.fehler.join(' | ')); await p.zu();
  let kaputt = 9; bremse = (u) => (/\/wiki\/lib\/engine\.js$/.test(u) && kaputt-- > 0 ? -1 : 0);
  p = await auf('/#wiki/team-builder', true, 'en', profi); w = await p.wiki(); await w.locator('[data-motor]').waitFor({ timeout: 30000 }); kaputt = 0;
  await w.locator('[data-motor]').click(); await w.locator('[data-mot]').waitFor({ state: 'detached', timeout: 15000 }); ist = await zahlIn(w);
  pruef(ist === soll, 'Motor kam nicht an: neuer Versuch klappt', String(ist)); await p.zu(); bremse = null;

  // Der Motor kommt an, während das Team-Bild entsteht: das Bild wird trotzdem fertig, die Wertung danach
  bremse = (u) => (/\/wiki\/lib\/engine\.js$/.test(u) ? 2500 : /html-to-image/.test(u) ? 4000 : 0);
  p = await auf('/#wiki/team-builder', false, 'en', profi); w = await p.wiki(); await w.locator('.court2 .cc.full').first().waitFor({ timeout: 30000 }); await offen();
  const frueher = await w.locator('[data-mot]').count(), bild = p.waitForEvent('download', { timeout: 30000 }).then((d) => d.path()).then((f) => fs.readFileSync(f), () => Buffer.alloc(24)); await w.locator('[data-tshot]').click(); const png = await bild;
  await w.locator('[data-mot]').waitFor({ state: 'detached', timeout: 15000 }).catch(() => {});
  pruef(frueher === 1 && png.length > 200000 && png.readUInt32BE(20) > 800 && await zahlIn(w) === soll && !p.fehler.length, 'Motor kommt an, während das Team-Bild entsteht: Bild und Wertung stimmen', [frueher, png.length, png.readUInt32BE(20), await zahlIn(w), ...p.fehler].join(' ')); await p.zu(); bremse = null;

  await b.close(); server.close();
  console.log(rot ? `${rot} Prüfung(en) rot` : 'alles ok'); process.exit(rot ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
