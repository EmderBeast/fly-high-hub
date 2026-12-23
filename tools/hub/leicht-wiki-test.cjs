// Bleibt die Startseite leicht? (23.12.2026) Aufruf: node tools/hub/leicht-wiki-test.cjs [Hub-Ordner]
// Braucht playwright. Öffnet das Wiki in der Hülle wie ein Handy beim ersten Besuch (leerer Cache, Englisch) und zählt am eigenen
// Server mit, was die Seite holt, bevor jemand sie berührt. Rot wird der Test, wenn die Startseite wieder schwer wird:
// Video-Abspieler, Rechenkern, volle Spieldaten oder eingebaute Werkzeuge vor der ersten Berührung, oder mehr KB als GRENZE.
// Dazu: das Video holt den Abspieler erst beim Start, der Team Builder den Motor erst für die Wertung (Lade-Zustand, Ausfall, richtige
// Zahlen), und die abgeleiteten Dateien (tools/wiki/leicht.cjs) passen zu ihren Quellen.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib'), vm = require('vm');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const GRENZE = 460;   // KB ohne Bilder, gepackt wie bei Cloudflare (brotli)
const NIE = [/\/hls\.light\.min\.js/, /\/wiki\/lib\/engine\.js/, /\.m3u8$/, /\/wiki\/vid\/.*\.(ts|mp4|m4s)$/];
const BILD = /\.(webp|jpe?g|png|svg|ico|gif)$/i;
const TYP = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
const PACK = new Set(['.html', '.js', '.css', '.json', '.svg']), packs = new Map();
let holte = [], bremse = null;   // bremse(Pfad) -> Millisekunden Verzögerung, -1 = Verbindung reißt ab
const server = http.createServer(async (q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p), x = path.extname(f).toLowerCase(), ms = bremse ? bremse(p) : 0;
  if (ms < 0) return r.destroy(); if (ms) await warte(ms);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { holte.push([p, 0]); r.writeHead(404); return r.end(); }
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
  const auf = async (adresse, handy = true, lang = 'en', merk = {}) => {
    const c = await b.newContext({ viewport: handy ? { width: 390, height: 844 } : { width: 1280, height: 900 }, isMobile: handy, hasTouch: handy, serviceWorkers: 'block' });
    await c.addInitScript((o) => { try { for (const k in o) localStorage.setItem(k, o[k]); } catch (e) {} }, { 'hfh:lang': lang, 'hfhtools:lang': lang, ...merk });
    const p = await c.newPage(); p.fehler = []; p.on('pageerror', (e) => p.fehler.push(e.message)); holte = [];
    await p.goto(BASE + adresse); p.wiki = async () => { for (let i = 0; i < 100; i++) { const f = p.frames().find((x) => /\/wiki\//.test(x.url())); if (f) return f; await warte(50); } throw new Error('kein Wiki-Rahmen'); };
    p.zu = () => c.close(); return p;
  };

  // ---------- Startseite vor der ersten Berührung
  console.log('Startseite');
  let p = await auf('/#wiki/home'), w = await p.wiki();
  await w.locator('.wk-hero').waitFor({ timeout: 30000 }); await p.waitForFunction(() => !document.getElementById('load').classList.contains('on'), null, { timeout: 30000 }); await warte(2500);
  const da = [...new Map(holte.map((x) => [x[0], x])).values()];   // jede Datei einmal, wie mit Browser-Cache
  const kb = Math.round(da.filter(([u]) => !BILD.test(u)).reduce((a, [, n]) => a + n, 0) / 1024);
  const zuviel = da.map(([u]) => u).filter((u) => NIE.some((re) => re.test(u)));
  pruef(!zuviel.length, 'nichts Schweres vor der ersten Berührung', zuviel.join(', '));
  pruef(kb <= GRENZE, `${kb} KB ohne Bilder (Grenze ${GRENZE})`, da.filter(([u, n]) => !BILD.test(u) && n > 12000).sort((x, y) => y[1] - x[1]).map(([u, n]) => Math.round(n / 1024) + ' ' + u).join(', '));
  pruef(await w.locator('.wk-tile').count() >= 7 && await w.locator('.wk-cat').count() === 8 && await w.locator('.wk-feat .skh').count() >= 1, 'Startseite ist vollständig');
  // Video: der Abspieler kommt erst jetzt
  const v = w.locator('video[data-vid]').first(); holte = [];
  await v.evaluate((x) => { x.play().catch(() => {}); });
  for (let i = 0; i < 100 && !holte.some(([u]) => /f\.m3u8$/.test(u) && holte.some(([y]) => /hls\.light/.test(y))); i++) await warte(50);
  pruef(holte.some(([u]) => /\/hls\.light\.min\.js$/.test(u)) && holte.some(([u]) => /\.m3u8$/.test(u)), 'Video-Abspieler lädt beim Start eines Videos', JSON.stringify(holte.map((x) => x[0])));
  pruef(!p.fehler.length, 'keine Skriptfehler', p.fehler.join(' | ')); await p.zu();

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

  await b.close(); server.close();
  console.log(rot ? `${rot} Prüfung(en) rot` : 'alles ok'); process.exit(rot ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
