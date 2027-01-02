// Bleibt die Peak-Seite leicht? (23.12.2026) Aufruf: node tools/hub/leicht-peak-test.cjs [Hub-Ordner]
// Braucht playwright. Öffnet #peak/lineup und #peak/meta in der Hülle wie ein Handy beim ersten Besuch (leerer Cache, Englisch) und zählt
// am eigenen Server mit, was die Seite holt, bevor jemand sie berührt. Rot wird der Test, wenn der erste Blick wieder schwer wird:
// peak/index.html, alles bis zur ersten Zeichnung oder alles danach über der GRENZE, oder Dateien für andere Ansichten (3D, spielbares Match,
// Team Coach, Änderungsprotokoll, Sammelbilder …) vor der ersten Berührung.
// Dazu: gleich die richtige Ansicht und nur einmal gezeichnet; ein Teil, der noch fehlt, zeigt sofort einen Lade-Zustand und nach einem
// Fehler „Noch einmal versuchen“; hängt das Netz, sagt die Seite es und fragt auf Wunsch neu; gibt es die Datei nicht mehr, bietet sie die neue
// Fassung an; ein ungeduldiger zweiter Tipp daneben bricht nichts ab, „Zurück“ schon; im Leerlauf kommt alles nach (für offline), beim
// Datensparen nichts; der Team-Link öffnet die Aufstellung; die ausgelagerten Dateien (tools/peak-schlank.py) passen zu ihren Quellen.
// „Randfälle beim Laden“: was die Code-Prüfung am 24.12.2026 gefunden hat (neuer Spieler ohne Potentials, Rahmen lädt sich neu, Speicher gesperrt …).
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm'), zlib = require('zlib'), { execFileSync } = require('child_process');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
// KB, gepackt wie bei Cloudflare (brotli): die Seite allein; je Ansicht alles, was die Peak-Seite bis zur ersten Zeichnung holt, dann alles ohne Bilder
// und die Bilder. Wächst der erste Blick mit Absicht (neue Karten, Motor), hier anheben; sonst gehört das Neue in einen Teil (TEILE in
// tools/peak-schlank.py). Die Hülle des Hubs hat ihre eigene Grenze: was dort dazukommt, bremst jede App; besser erst nach der App laden.
// Stand 25.12.2026: Seite 357, lineup 594 / 690 / 552, meta 668 / 780 / 138, Hülle 209 (dazu seit dem 24.: zehn Regeln und elf Memory-Hälften im
// Motor, Simulator 4.63.327: 13 KB; davor Match auf Global und Japan, „Bald in Global“, Block-Anführer, „Im Spiel getestet?“ mit der Testliste).
// 31.12.2026: Seite 359, meta 791 danach (vier Regeln im Motor, Simulator 4.63.334); die Grenze von meta stand bei 790, jetzt 800
// 31.12.2026: 5 bis 8 KB mehr, der gemeinsame Rechenkern hat mit 4.63.336 25 Regeln mehr (Peak lässt sie aus, der Code ist derselbe)
// 01.01.2027: 2 KB mehr, 31 weitere Regeln im Rechenkern (Simulator 4.63.337), die Grenzen von meta je 5 höher
// 01.01.2027: Seite 371, lineup 610 / 708, zwei weitere Regeln im Rechenkern (Simulator 4.63.338), die Grenzen je 5 höher
// 02.01.2027: Seite 376, lineup 616, meta 695, vier Regeln an und neun Schalter mehr im Rechenkern (Simulator 4.63.341), die Grenzen je 4 höher
// 02.01.2027: 1 KB mehr für die Regel friendBand (aus), danach-Grenzen je 2 höher
// 02.01.2027: Seite 380, lineup 620 / 717, meta 699 / 812, sieben Regeln mehr im Rechenkern (Simulator 4.63.344), die Grenzen je 4 höher
const GRENZE = { seite: 383, huelle: 220, lineup: [623, 719, 620], meta: [701, 814, 180] };
const HUELLE = /^\/(index\.html$|hub\/|chat\/|guide\/|search\/|discord\/|api\/|favicon|manifest|img\/app\/)/;
const ANSICHT = { lineup: '#court .bslot', meta: '#view .pk-list .pk-row' };
const NIE = {
  lineup: /\/peak-(3d|play|pvpg|coach|pot|potread|potread-data|bot|bot-data|hb|why|fit|fit-data|up-v3|tier-data-v2|bench-why)\.js|\/peak-(play|rest)\.css|\/changelog\.|\/half-\d/,
  meta: /\/peak-(3d|play|pvpg|coach|pot|potread|potread-data|bot|bot-data)\.js|\/peak-(play|rest)\.css|\/changelog\.|\/half-\d/
};
const SPAETER = ['peak-hb.js', 'peak-why.js', 'peak-fit.js', 'peak-up-v3.js', 'peak-pvpg.js', 'peak-play.js', 'peak-coach.js', 'peak-tier-data-v2.js', 'peak-potread.js', 'peak-pot.js', 'peak-inv.js', 'peak-bot.js', 'peak-3d.js', 'comtake.js', 'peak-play.css', 'peak-rest.css'];
const BILD = /\.(webp|jpe?g|png|svg|ico|gif)$/i;
const TYP = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
const PACK = new Set(['.html', '.js', '.css', '.json', '.svg']), packs = new Map();
const warte = (ms) => new Promise((ok) => setTimeout(ok, ms));
const packe = (f) => { let b = packs.get(f); if (!b) packs.set(f, b = zlib.brotliCompressSync(fs.readFileSync(f), { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 } })); return b; };
// zählt in der Peak-Seite mit, wie oft die Ansicht gezeichnet wird (jedes Mal ein neues erstes Element; ohne Lade-Tafel), und meldet dem Server
// das load-Ereignis, mit dem die erste Zeichnung beginnt
const ZAEHLER = `<script>window.__gezeichnet = 0; addEventListener('load', () => { const x = new XMLHttpRequest(); x.open('GET', '/__load', false); x.send(); });
  document.addEventListener('DOMContentLoaded', () => { const v = document.getElementById('view'); let alt = null;
  const zahl = () => { const e = v.firstElementChild; if (e && e !== alt && !e.matches('.pk-laden')) { alt = e; window.__gezeichnet++; } }; zahl(); new MutationObserver(zahl).observe(v, {childList: true}); });</script>`;
let holte = [], gezeichnetAb = 0, bremse = null;   // bremse(Pfad) -> 0 = gleich, -1 = Verbindung reißt ab, -2 = gibt es nicht mehr, Promise = Antwort erst, wenn es erfüllt ist
const tor = () => { let auf; const p = new Promise((ok) => { auf = ok; }); p.auf = auf; return p; };
const server = http.createServer(async (q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  if (p === '/__load') { gezeichnetAb = holte.length; r.writeHead(204); return r.end(); }
  const f = path.join(ROOT, p), x = path.extname(f).toLowerCase(), halt = bremse ? bremse(p) : 0;
  if (halt === -1) return r.destroy(); if (halt === -2) { r.writeHead(404); return r.end(); } if (halt) await halt;
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { holte.push([p, 0]); r.writeHead(404); return r.end(); }
  let b = PACK.has(x) ? packe(f) : fs.readFileSync(f); holte.push([p, b.length]);
  if (p === '/peak/index.html') b = zlib.brotliCompressSync(Buffer.from(fs.readFileSync(f, 'utf8').replace('<head>', '<head>' + ZAEHLER)), { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 1 } });
  r.writeHead(200, { 'content-type': TYP[x] || 'application/octet-stream', 'content-length': b.length, ...(PACK.has(x) ? { 'content-encoding': 'br' } : {}) }); r.end(b);
});
let rot = 0;
const pruef = (ok, was, mehr) => { console.log((ok ? '  ok   ' : '  ROT  ') + was + (ok || !mehr ? '' : ': ' + mehr)); if (!ok) rot++; };
const kb = (n) => Math.round(n / 1024);

(async () => {
  // ---------- Dateien
  console.log('Dateien');
  const seite = path.join(ROOT, 'peak/index.html'), gross = kb(packe(seite).length);
  pruef(gross <= GRENZE.seite, `peak/index.html: ${gross} KB gepackt (Grenze ${GRENZE.seite})`);
  let echo = ''; try { execFileSync('python3', [path.join(ROOT, 'tools/peak-schlank.py'), '--check'], { stdio: 'pipe' }); } catch (e) { echo = (String(e.stdout) + String(e.stderr)).trim().split('\n').slice(-3).join(' | '); }
  pruef(!echo, 'python3 tools/peak-schlank.py hat nichts mehr zu tun (ausgelagerte Dateien passen zu ihren Quellen)', echo);
  // Ein ungeteilter Stand vom PC bringt seine alten Regeln mit: was hier nur in peak-play.css oder peak-rest.css steht, darf nicht still verschwinden
  const kopie = fs.mkdtempSync(path.join(os.tmpdir(), 'peak-stil-'));
  try {
    for (const d of ['cc', 'wiki', 'hub', 'com', 'guide', 'chat', 'search', 'pot', '3d', 'sim']) if (fs.existsSync(path.join(ROOT, d))) fs.symlinkSync(path.join(ROOT, d), path.join(kopie, d));
    fs.mkdirSync(path.join(kopie, 'peak')); for (const n of fs.readdirSync(path.join(ROOT, 'peak'))) if (!/^(index\.html|peak-play\.css)$/.test(n)) fs.symlinkSync(path.join(ROOT, 'peak', n), path.join(kopie, 'peak', n));
    fs.mkdirSync(path.join(kopie, 'tools')); for (const n of ['peak-schlank.py', 'gemeinsam.py', 'peak-seite.cjs', 'peak']) (n === 'peak' ? fs.symlinkSync : fs.copyFileSync)(path.join(ROOT, 'tools', n), path.join(kopie, 'tools', n));
    fs.writeFileSync(path.join(kopie, 'peak/index.html'), fs.readFileSync(seite, 'utf8').replace(/<link rel="stylesheet" (data-)?href="peak-play\.css">/, ''));
    fs.writeFileSync(path.join(kopie, 'peak/peak-play.css'), fs.readFileSync(path.join(ROOT, 'peak/peak-play.css'), 'utf8') + '#play .nur-hier-geschrieben { color: red; }\n');
    const lauf = (...mehr) => { try { return execFileSync('python3', [path.join(kopie, 'tools/peak-schlank.py'), '--check', ...mehr], { stdio: 'pipe' }).toString(); } catch (e) { return String(e.stdout) + String(e.stderr); } };
    const ohne = lauf(), mit = lauf('--css-neu');
    pruef(/nur-hier-geschrieben/.test(ohne) && /--css-neu/.test(ohne) && !/nur-hier-geschrieben/.test(mit), 'ein ungeteilter Stand vom PC: das Skript hält an und nennt die Regeln, die nur hier stehen', ohne.trim().split('\n').slice(-2).join(' | ').slice(0, 300));
  } finally { fs.rmSync(kopie, { recursive: true, force: true }); }

  await new Promise((ok) => server.listen(0, '127.0.0.1', ok)); const BASE = `http://127.0.0.1:${server.address().port}`;
  const b = await chromium.launch(), offen = new Set();
  // Seite öffnen; sparen = Browser meldet „Daten sparen“: dann lädt die Seite von sich aus nur, was sie gleich braucht
  // kurz = aus den 20 Sekunden, nach denen „dauert lange“ kommt, wird eine
  const auf = async (adresse, { sparen = false, lang = 'en', merk = {}, kurz = false, vor = null } = {}) => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block', locale: 'en-US' }); offen.add(c);
    await c.addInitScript(([o, sparen, kurz]) => {
      if (kurz) { const st = window.setTimeout; window.setTimeout = (f, ms, ...a) => st(f, ms === 20000 ? 700 : ms, ...a); }
      try { for (const k in o) if (localStorage.getItem(k) === null) localStorage.setItem(k, o[k]); } catch (e) {}
      if (sparen) Object.defineProperty(Navigator.prototype, 'connection', { configurable: true, get: () => ({ saveData: true, effectiveType: '4g', addEventListener() {} }) });
    }, [{ 'hfh:lang': lang, ...merk }, sparen, kurz]);
    if (vor) await c.addInitScript(vor);
    const p = await c.newPage(); p.fehler = []; p.on('pageerror', (e) => p.fehler.push(e.message)); holte = [];
    p.zu = async () => { offen.delete(c); await c.close(); };
    await p.goto(BASE + adresse, { waitUntil: 'commit' });
    p.peak = async () => { for (let i = 0; i < 400; i++) { const f = p.frames().find((x) => /\/peak\/(\?|$)/.test(x.url())); if (f) return f; await warte(25); } throw new Error('kein Peak-Rahmen'); };
    // bedienbar = Ansicht sichtbar und der Ladeschirm der Hülle weg
    p.bereit = async (was, ms = 30000) => { const f = await p.peak(); await f.locator(was).first().waitFor({ timeout: ms }); if (f !== p.mainFrame()) await p.waitForFunction(() => !document.getElementById('load').classList.contains('on'), null, { timeout: ms }); return f; };
    return p;
  };
  // ein Abschnitt; bricht er ab, ist er rot und die anderen laufen weiter
  const teil = async (name, fn) => { console.log(name); bremse = null; try { await fn(); } catch (e) { pruef(false, 'läuft durch', String(e.message).split('\n')[0]); } bremse = null; for (const c of offen) await c.close(); offen.clear(); };
  const einmal = (l = holte) => [...new Map(l.map((x) => [x[0], x])).values()];   // jede Datei einmal, wie mit Browser-Cache

  const neuSeit = (da, was = /./) => einmal().map(([u]) => u).filter((u) => !da.has(u) && was.test(u)).join(', ');
  // alle Teams der Meta-Seite aufklappen: was sie dabei noch holt, fehlt ohne Netz. Erlaubt ist nur der Stand von „Im Spiel getestet?“
  // (hub/teamtested.js): er kommt vom Dienst, ohne Netz sagt die Zeile das
  const metaGanz = async (p, f, was = /^(?!\/client\/tests\/list\.json|\/api\/client\/tests|\/wiki\/lib\/(herkunft-checks|subs)\.js)/) => {
    const da = new Set(holte.map(([u]) => u)); await p.evaluate(() => { location.hash = 'peak/meta'; }); await f.locator(ANSICHT.meta).first().waitFor({ timeout: 15000 });
    for (const s of ['atk', 'def']) { await f.locator(`[data-pkside="${s}"]`).click(); await f.evaluate(() => { for (const b of document.querySelectorAll('.pk-cf[aria-expanded="false"]')) if (b.getClientRects().length) b.click(); }); for (const z of await f.locator('.pk-row:visible').all()) { await z.scrollIntoViewIfNeeded(); await warte(80); } }
    await warte(1000); const fehlt = neuSeit(da, was); pruef(!fehlt, 'danach geht die Meta-Seite ohne Netz, mit jedem aufgeklappten Team', fehlt);
  };

  // ---------- vor der ersten Berührung
  for (const sub of ['lineup', 'meta']) await teil(`#peak/${sub}, erster Besuch`, async () => {
    let p = await auf('/#peak/' + sub); let f = await p.bereit(ANSICHT[sub]);
    const frueh = einmal().map(([u]) => u).filter((u) => NIE[sub].test(u));
    pruef(!frueh.length, 'nichts für andere Ansichten, bevor sie bedienbar ist', frueh.join(', '));
    pruef(await f.evaluate(() => window.__gezeichnet) === 1, 'die Ansicht wird nur einmal gezeichnet', String(await f.evaluate(() => window.__gezeichnet)) + 'mal');
    // im Leerlauf kommt der Rest nach: danach geht alles auch ohne Netz
    const fehlt = () => SPAETER.filter((n) => !holte.some(([u, g]) => u.endsWith('/' + n) && g) && !(n === 'peak-3d.js' && sub === 'meta'));
    for (let i = 0; i < 200 && fehlt().length; i++) await warte(100);
    pruef(!fehlt().length, 'im Leerlauf kommen alle Teile nach (für offline)', 'fehlt: ' + fehlt().join(', '));
    if (sub === 'lineup') {
      const karten = einmal().filter(([u]) => /\/half\//.test(u)).length, da = new Set(holte.map(([u]) => u)); pruef(karten >= 48, `danach haben ohne Netz mindestens 48 Karten ein Bild, wie früher mit den Sammelbildern (${karten})`);
      await f.locator('[data-side="opp"]').first().click(); await warte(1000); const fehlt = neuSeit(da, /\/half\//); pruef(!fehlt, 'darunter jede des Gegners', fehlt); await metaGanz(p, f);
    }
    pruef(!p.fehler.length, 'keine Skriptfehler', p.fehler.join(' | ')); await p.zu();

    p = await auf('/#peak/' + sub, { sparen: true }); f = await p.bereit(ANSICHT[sub]); await warte(3500);
    const da = einmal(), menge = (l, was, grenze) => { const n = kb(l.reduce((a, [, g]) => a + g, 0)); pruef(n <= grenze, `${n} KB ${was} (Grenze ${grenze})`, l.filter((x) => x[1] > 15000).sort((x, y) => y[1] - x[1]).slice(0, 14).map(([u, g]) => kb(g) + ' ' + u).join(', ')); };
    const vor = einmal(holte.slice(0, gezeichnetAb)), peak = (l) => l.filter(([u]) => !HUELLE.test(u));
    menge(peak(vor), `bis zur ersten Zeichnung (mit Hülle ${kb(vor.reduce((a, [, g]) => a + g, 0))})`, GRENZE[sub][0]); menge(vor.filter(([u]) => HUELLE.test(u)), 'davon Hülle des Hubs', GRENZE.huelle);
    menge(peak(da).filter(([u]) => !BILD.test(u)), 'mit allem danach, ohne Bilder', GRENZE[sub][1]); menge(peak(da).filter(([u]) => BILD.test(u)), 'Bilder', GRENZE[sub][2]);
    const zuviel = da.map(([u]) => u).filter((u) => NIE[sub].test(u));
    pruef(!zuviel.length, 'beim Datensparen auch danach nichts für andere Ansichten', zuviel.join(', '));
    pruef(!p.fehler.length, 'keine Skriptfehler', p.fehler.join(' | '));
  });

  // früher wurde zuerst immer die Meta-Seite gezeichnet: ohne Netz ging sie auch, wenn man nur eine andere Unterseite geöffnet hatte (ohne die Karten)
  await teil('#peak/rules, erster Besuch', async () => {
    const p = await auf('/#peak/rules'), f = await p.bereit('#view .panel'); for (let n = -1; n !== holte.length;) { n = holte.length; await warte(2500); }
    await metaGanz(p, f, /^(?!.*\/half\/|\/client\/tests\/list\.json|\/api\/client\/tests|\/wiki\/lib\/(herkunft-checks|subs)\.js)/); pruef(!p.fehler.length, 'keine Skriptfehler', p.fehler.join(' | '));
  });

  await teil('Von einer anderen Hub-Seite aus', async () => {
    const p = await auf('/#peak-home', { sparen: true }); await p.waitForFunction(() => window.HFHShell && document.querySelector('#area.on, .area.on, main > .on'), null, { timeout: 15000 });
    await p.evaluate(() => { location.hash = 'peak/lineup'; }); const f = await p.bereit(ANSICHT.lineup), meta = holte.map(([u]) => u).filter((u) => /\/peak-(hb|why|fit|up-v3|bench-why)\.js/.test(u));
    pruef(await f.evaluate(() => window.__gezeichnet) === 1, 'gleich die Aufstellung, nur einmal gezeichnet', String(await f.evaluate(() => window.__gezeichnet)) + 'mal'); pruef(!meta.length, 'ohne den Teil der Meta-Seite', meta.join(', '));
  });

  // ---------- Teile auf Wunsch: Lade-Zustand, Fehler, neuer Versuch
  const LADEN = '.pk-laden', NOCHMAL = '.pk-laden button';
  await teil('Langsames Netz', async () => {
    let t = tor(); bremse = (u) => (/\/peak-why\.js$/.test(u) ? t : 0);
    let p = await auf('/#peak/meta', { sparen: true }), f = await p.bereit(LADEN);
    pruef(/\S/.test(await f.locator(LADEN).innerText()), 'Meta-Seite: Lade-Zustand steht sofort da'); t.auf();
    await f.locator(ANSICHT.meta).first().waitFor({ timeout: 15000 }); pruef(await f.locator(LADEN).count() === 0, 'danach die Meta-Teams'); pruef(!p.fehler.length, 'keine Skriptfehler', p.fehler.join(' | ')); await p.zu();
    let kaputt = true; bremse = (u) => (kaputt && /\/peak-coach\.js$/.test(u) ? -1 : 0);
    p = await auf('/#peak/ai-coach', { sparen: true }); f = await p.bereit(NOCHMAL); pruef(true, 'Teil kam nicht an: Meldung mit Knopf statt leerer Fläche');
    kaputt = false; await f.locator(NOCHMAL).click(); await f.locator('#view .ai, #view .pc, #view .panel').first().waitFor({ timeout: 15000 }); pruef(await f.locator(LADEN).count() === 0, 'neuer Versuch klappt'); await p.zu();
    kaputt = true; bremse = (u) => (kaputt && /\/peak\/data\/raw\./.test(u) ? -1 : 0);
    p = await auf('/peak/', { sparen: true }); f = await p.bereit(NOCHMAL); kaputt = false; await f.locator(NOCHMAL).click(); await f.locator(ANSICHT.meta).first().waitFor({ timeout: 20000 }); pruef(true, 'Spieldaten kamen nicht an: neuer Versuch klappt');
  });
  await teil('Netz hängt, neue Fassung, Doppeltipp', async () => {
    let n = 0; bremse = (u) => (/\/peak-coach\.js$/.test(u) && !n++ ? tor() : 0);   // die erste Anfrage bekommt nie eine Antwort
    let p = await auf('/#peak/ai-coach', { sparen: true, kurz: true }), f = await p.peak(); await f.locator(LADEN + ':has-text("taking a while") button').waitFor({ timeout: 15000 }); pruef(true, 'nach 20 Sekunden ohne Antwort sagt sie, dass es dauert');
    await f.locator(NOCHMAL).click(); await f.locator('#view .ai, #view .pc, #view .panel').first().waitFor({ timeout: 8000 }); pruef(n === 2 && await f.locator(LADEN).count() === 0, '„Noch einmal versuchen“ fragt neu an', n + ' Anfragen'); pruef(!p.fehler.length, 'keine Skriptfehler', p.fehler.join(' | ')); await p.zu();
    const t = tor(); bremse = (u) => (/\/peak-coach\.js$/.test(u) ? t : 0); p = await auf('/#peak/ai-coach', { sparen: true, kurz: true }); f = await p.peak(); await f.locator(LADEN + ':has-text("taking a while")').waitFor({ timeout: 15000 }); t.auf();
    await f.locator('#view .ai, #view .pc, #view .panel').first().waitFor({ timeout: 8000 }); pruef(await f.locator(LADEN).count() === 0, 'kommt die Antwort doch noch, geht es ohne Knopf weiter'); await p.zu();

    bremse = null; p = await auf('/#peak/lineup', { sparen: true }); f = await p.bereit(ANSICHT.lineup); let neu = 0; bremse = (u) => (/\/peak\/data\/buff\./.test(u) ? -2 : 0);
    await f.locator('#sbPlay').click(); await f.locator(LADEN + ':has-text("newer version") button').waitFor({ timeout: 10000 }); bremse = null; p.on('framenavigated', (x) => { if (x === f) neu++; }); await f.locator(NOCHMAL).click(); await warte(1500); pruef(neu === 1, 'eine Datei gibt es nicht mehr: sie sagt es und lädt die neue Fassung der Seite', neu + 'mal neu geladen'); await p.zu();

    // direkt nach dem Hochladen antwortet Cloudflare rund eine Minute lang mal aus dem alten, mal aus dem neuen Stand (gemessen am 24.12.2026)
    p = await auf('/#peak/lineup', { sparen: true }); f = await p.bereit(ANSICHT.lineup); let k = 0; bremse = (u) => (/\/peak\/data\/buff\./.test(u) && k++ < 2 ? -2 : 0);
    await f.evaluate(() => { window.__neu = false; new MutationObserver(() => { if (/newer version/.test(document.body.textContent)) window.__neu = true; }).observe(document.body, { childList: true, subtree: true }); });
    await f.locator('#sbPlay').click(); await f.locator('#play').waitFor({ state: 'attached', timeout: 12000 }).catch(() => {}); pruef(await f.locator('#play').count() === 1 && !await f.evaluate(() => window.__neu), 'eine Datei fehlt nur kurz (Hochladen läuft noch): die Seite fragt von selbst nach', k + ' Anfragen'); await p.zu();
    // Gezählt wird, wie oft die Seite lädt, nicht wie oft sie die Datei anfragt (31.12.2026): Mit langsamer Leitung (300 kB/s) fragt schon die erste Seite sie
    // ein zweites Mal an, bevor sie neu lädt. So war der Test bei GitHub einmal mit „3 Anfragen“ rot, obwohl die Seite wie gewollt genau einmal neu lud
    k = 0; let seiten = 0; bremse = (u) => { if (u === '/peak/index.html') seiten++; return /\/peak\/data\/raw\./.test(u) && k++ < 1 ? -2 : 0; }; p = await auf('/#peak/lineup', { sparen: true }); f = await p.bereit(ANSICHT.lineup, 15000); pruef(seiten === 2 && (k === 2 || k === 3) && await f.locator(LADEN).count() === 0, 'fehlen die Spieldaten nur kurz, lädt sie sich einmal selbst neu und zeigt die Aufstellung', seiten + 'mal geladen, ' + k + ' Anfragen'); await p.zu();

    // 3D ist an, und die erste Anfrage nach dem 3D-Zeichner bekommt nie eine Antwort
    k = 0; bremse = (u) => (/\/peak-3d\.js$/.test(u) && !k++ ? tor() : 0); p = await auf('/#peak/lineup', { sparen: true, kurz: true, merk: { 'hfh-peak-play-v1:settings': '{"d3":true}' } }); f = await p.bereit(ANSICHT.lineup);
    await f.locator('#sbPlay').click(); await f.locator(LADEN + ':has-text("taking a while") button').waitFor({ timeout: 10000 }); await f.locator(NOCHMAL).click(); await f.locator('#play').waitFor({ state: 'attached', timeout: 12000 }).catch(() => {});
    pruef(k === 2 && await f.locator('#play').count() === 1 && await f.evaluate(() => !!HFH.P3D), 'hängt der 3D-Zeichner, fragt „Noch einmal versuchen“ auch ihn neu an', `${k} Anfragen`); await p.zu();

    const z = tor(); p = await auf('/#peak/lineup', { sparen: true }); f = await p.bereit(ANSICHT.lineup); bremse = (u) => (/\/peak-play\.js$/.test(u) ? z : 0);
    await f.locator('#sbPlay').click(); await f.locator(LADEN).waitFor({ timeout: 2000 }); await f.locator('.gw-back').click({ position: { x: 5, y: 5 } }); const steht = await f.locator(LADEN).count(); z.auf(); await f.locator('#play').waitFor({ state: 'attached', timeout: 20000 }).catch(() => {});
    pruef(steht === 1 && await f.locator('#play').count() === 1, 'ungeduldig daneben getippt: das Match kommt trotzdem', steht + ' ' + await f.locator('#play').count()); pruef(!p.fehler.length, 'keine Skriptfehler', p.fehler.join(' | ')); await p.zu();

    const y = tor(); p = await auf('/#peak/lineup', { sparen: true }); f = await p.bereit(ANSICHT.lineup); bremse = (u) => (/\/peak-play\.js$/.test(u) ? y : 0);
    await f.locator('#sbPlay').click(); await f.locator(LADEN).waitFor({ timeout: 2000 }); await p.goBack({ waitUntil: 'commit' }).catch(() => {}); await warte(400); const weg = await f.locator(LADEN).count(), wo = p.url(); y.auf(); await warte(2500);
    pruef(weg === 0 && /#peak\/lineup$/.test(wo) && await f.locator('#play').count() === 0, '„Zurück“ beim Laden schließt nur das Fenster, das Match geht danach nicht von selbst auf', `${weg} ${wo} ${await f.locator('#play').count()}`);
  });
  await teil('Randfälle beim Laden', async () => {
    // peak.mine: ein neuer Spieler bekommt die empfohlenen Potentials seiner Karte, auch wenn sonst noch nichts nachgeladen ist
    const POT = (() => { const w = {}; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'peak/peak-pot-data.js'), 'utf8'), { window: w, HFH: {}, globalThis: w }); return w.PEAK_POT.chars; })();
    const neuer = async (f) => {
      await f.evaluate(() => document.querySelector('#court [data-kind="slot"]').click()); await f.locator('#pmodal [data-pid]').first().waitFor({ timeout: 5000 });
      const neu = await f.evaluate((mit) => { const b = [...document.querySelectorAll('#pmodal [data-pid]:not([disabled])')].find((x) => mit.includes(x.dataset.pid) && !/★/.test(x.textContent)); b.click(); return +b.dataset.pid; }, Object.keys(POT).filter((id) => POT[id].s4));
      const da = await f.evaluate((id) => Object.values(HFH.peakGearApi.S.mine.slots).concat(HFH.peakGearApi.S.mine.libero).find((x) => x && x.id === id), neu);
      return [!!(da && da.pot && da.pot.set4 === POT[neu].s4), `${neu} ${JSON.stringify(da)}`];
    };
    let p = await auf('/#peak/lineup', { sparen: true }), f = await p.bereit(ANSICHT.lineup);
    pruef(...((x) => [x[0], 'ein neuer Spieler steht gleich mit seinen empfohlenen Potentials im Team', x[1]])(await neuer(f))); await p.zu();
    // Zweimal reißt die Verbindung ab, dann kommt die Datei. Auf einem langsamen Rechner fragt der Browser sie beim Starten noch ein viertes Mal an (GitHub, 01.01.2027)
    let n = 0; bremse = (u) => (/\/peak-pot-data\.js$/.test(u) && n++ < 2 ? -1 : 0); p = await auf('/#peak/lineup', { sparen: true }); f = await p.bereit(ANSICHT.lineup); await f.waitForFunction(() => window.PEAK_POT, null, { timeout: 5000 }).catch(() => {});
    pruef(...((x) => [x[0] && (n === 3 || n === 4), 'auch wenn die Datei dafür beim Öffnen nicht ankam: die Seite holt sie gleich noch einmal', n + ' Anfragen ' + x[1]])(await neuer(f))); await p.zu();
    bremse = (u) => (/\/peak-pot-data\.js$/.test(u) ? -1 : 0); p = await auf('/#peak/lineup', { sparen: true }); f = await p.bereit(ANSICHT.lineup); await f.locator('#court .bstage .com-b').waitFor({ timeout: 8000 }).catch(() => {});
    pruef(await f.locator('#court .bstage .com-b').count() === 1 && await f.evaluate(() => !!HFH.peakInv && !window.PEAK_POT), 'kommt sie gar nicht an, gehen „Share & get help“ und das Inventar trotzdem'); pruef(!p.fehler.length, 'keine Skriptfehler', p.fehler.join(' | ')); await p.zu(); bremse = null;

    // Karten, die es seit der Berechnung der Tierliste auch in Global gibt
    p = await auf('/#peak/tierlist', { sparen: true }); f = await p.bereit('#view .tl-tile, #view [data-tl], #view .panel'); await f.waitForFunction(() => window.HFH && HFH.PEAK_TIER, null, { timeout: 15000 });
    const falsch = await f.evaluate(() => HFH.PEAK_TIER.list.filter((x) => !!x.g !== !!HFH.isGlobal(x.id)).map((x) => x.id)); pruef(!falsch.length, 'die Tierliste weiß, welche Karten es heute in Global gibt', 'falsch: ' + falsch.join(', ')); await p.zu();

    // in der Hülle eine Seite gewählt, danach in Peak selbst weitergegangen; lädt Peak sich neu (Team aus der Community, neue Fassung), bleibt es dort
    p = await auf('/#peak/lineup', { sparen: true }); f = await p.bereit(ANSICHT.lineup); await p.evaluate(() => { location.hash = 'peak/meta'; }); await f.locator(ANSICHT.meta).first().waitFor({ timeout: 15000 });
    await f.evaluate(() => { localStorage.setItem('peak.tab', '"match"'); location.reload(); }); await warte(600); f = await p.bereit('#court .bslot, .pk-list .pk-row'); await warte(400);
    pruef(await f.locator('#court .bslot').count() > 0 && await f.evaluate(() => window.__gezeichnet) === 1, 'lädt sich Peak selbst neu, steht dort wieder die Seite, auf der man war', await f.evaluate(() => localStorage.getItem('peak.tab') + ' ' + window.__gezeichnet)); await p.zu();

    // ein fremdes Team aus der Community ist offen; auf „Meta“ verlassen bleibt „Meta“, wie es Adresse und Menü des Hubs sagen
    const neuGeladen = async (tu) => { await f.evaluate(() => { window.__alt = true; }); await f.evaluate(tu); await f.waitForFunction(() => !window.__alt, null, { timeout: 8000 }).catch(() => {}); f = await p.bereit('#court .bslot, .pk-list .pk-row'); await warte(400); };
    p = await auf('/#peak/lineup', { sparen: true }); f = await p.bereit(ANSICHT.lineup);
    await neuGeladen(() => { localStorage.setItem('peakh:on', JSON.stringify({ post: 'abcdefgh', title: 'Test', from: 'x', t: Date.now() })); localStorage.setItem('peakh.tab', '"match"'); localStorage.setItem('peak.tab', '"match"'); location.reload(); });
    await p.evaluate(() => { location.hash = 'peak/meta'; }); await f.locator(ANSICHT.meta).first().waitFor({ timeout: 15000 }); await f.locator('#comHost [data-cb="x"]').waitFor({ state: 'attached', timeout: 8000 });
    await neuGeladen(() => document.querySelector('#comHost [data-cb="x"]').click());
    pruef(!await f.evaluate(() => localStorage.getItem('peakh:on')) && await f.locator(ANSICHT.meta).count() > 0 && /#peak\/meta$/.test(p.url()), 'ein fremdes Team verlassen: die Unterseite bleibt, passend zur Adresse', p.url() + ' ' + await f.evaluate(() => localStorage.getItem('peakh:on') + ' ' + localStorage.getItem('peak.tab'))); await p.zu();

    // sessionStorage lässt sich lesen, aber nicht beschreiben (voll oder gesperrt), und die Spieldaten kommen nicht an
    bremse = (u) => (/\/peak\/data\/raw\./.test(u) ? -1 : 0); let laeufe = 0;
    p = await auf('/peak/', { sparen: true, vor: () => { const s = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (this === window.sessionStorage) throw new DOMException('voll', 'QuotaExceededError'); return s.call(this, k, v); }; } });
    p.on('framenavigated', () => { laeufe++; }); f = await p.peak(); await f.locator(NOCHMAL).waitFor({ timeout: 6000 }).catch(() => {}); await warte(2000);
    pruef(laeufe <= 1 && await f.locator(NOCHMAL).count() === 1, 'ohne Speicher lädt sie sich nicht im Kreis neu, sondern zeigt den Knopf', laeufe + 'mal geladen'); await p.zu();

    // ein Konto liegt bereit, aber die Datei des Inventars kommt zuerst nicht an
    let kaputt = true; bremse = (u) => (kaputt && /\/peak-inv\.js$/.test(u) ? -1 : 0);
    p = await auf('/#peak/lineup', { sparen: true, merk: { 'hfh:konto:cap:peak': '{"hfhcap":1}' } }); f = await p.bereit(ANSICHT.lineup); await f.evaluate(() => document.querySelector('#snav [data-nav="inv"]').click());
    await f.locator(NOCHMAL).waitFor({ timeout: 12000 }).catch(() => {}); const knopf = await f.locator(NOCHMAL).count(); kaputt = false; if (knopf) await f.locator(NOCHMAL).click(); await f.locator('#ivTab-pot').waitFor({ timeout: 8000 }).catch(() => {});
    pruef(knopf === 1 && await f.locator('#ivTab-pot').count() === 1, 'kam das Inventar nicht an, geht es mit „Noch einmal versuchen“', `${knopf} ${p.fehler.join(' | ')}`); pruef(!p.fehler.length, 'keine Skriptfehler', p.fehler.join(' | ')); await p.zu();

    // der Schalter „3D-Modus“ im Match, und die erste Anfrage bekommt nie eine Antwort
    const match = async (halt) => {
      bremse = (u) => (/\/peak-3d\.js$/.test(u) ? halt() : 0); const p = await auf('/#peak/lineup', { sparen: true, kurz: true }), f = await p.bereit(ANSICHT.lineup);
      await f.locator('#sbPlay').click(); await f.locator('#play').waitFor({ state: 'attached', timeout: 20000 }); await f.evaluate(() => { document.querySelector('#plSet').click(); document.querySelector('#shD3').click(); }); return [p, f];
    };
    let k = 0; [p, f] = await match(() => (!k++ ? tor() : 0)); await f.locator('#shD3:not([disabled])').waitFor({ timeout: 5000 }).catch(() => {});
    const frei = await f.locator('#shD3:not([disabled])').count(), sagt = await f.locator('.toast').allInnerTexts(); if (frei) await f.evaluate(() => document.querySelector('#shD3').click()); await f.waitForFunction(() => HFH.P3D, null, { timeout: 8000 }).catch(() => {});
    pruef(frei === 1 && /taking a while/.test(sagt.join()) && k === 2 && await f.evaluate(() => !!HFH.P3D), 'hängt der 3D-Zeichner, sagt es das Match, und der Schalter fragt beim nächsten Druck neu an', `${frei} ${k} Anfragen ${sagt.join()}`); pruef(!p.fehler.length, 'keine Skriptfehler', p.fehler.join(' | ')); await p.zu();
    // langsam statt tot, und das Fenster mit dem Schalter ist längst wieder zu
    const t3 = tor(); [p, f] = await match(() => t3); await f.evaluate(() => document.querySelector('#shX').click()); await f.locator('.toast:has-text("taking a while")').waitFor({ timeout: 5000 }).catch(() => {}); const bescheid = await f.locator('.toast:has-text("taking a while")').count(); t3.auf();
    await f.waitForFunction(() => HFH.P3D && HFH.PKPLAY.d3(), null, { timeout: 8000 }).catch(() => {}); pruef(bescheid === 1 && await f.evaluate(() => !!HFH.P3D && HFH.PKPLAY.d3()) && !p.fehler.length, 'kommt er spät doch noch, geht 3D von selbst an, auch wenn die Einstellungen schon zu sind', `${bescheid} ${await f.evaluate(() => HFH.PKPLAY.d3())} ${p.fehler.join(' | ')}`);
  });
  await teil('Spielbares Match', async () => {
    let p = await auf('/#peak/lineup', { sparen: true }), f = await p.bereit(ANSICHT.lineup), t = tor(); bremse = (u) => (/\/peak-play\.js$/.test(u) ? t : 0);
    await f.locator('#sbPlay').click(); await f.locator(LADEN).waitFor({ timeout: 1000 }); pruef(true, 'Knopf zeigt sofort einen Lade-Zustand'); t.auf();
    await f.locator('#play').waitFor({ state: 'attached', timeout: 20000 }); pruef(!holte.some(([u]) => /peak-3d\.js/.test(u)), 'das Match startet ohne den 3D-Zeichner');
    const stil = await f.evaluate(() => { const g = getComputedStyle(document.querySelector('#play')); return g.position + ' ' + g.zIndex; }); pruef(stil === 'fixed 1000', 'sein Stylesheet ist schon da, wenn es aufgeht', stil); pruef(!p.fehler.length, 'keine Skriptfehler', p.fehler.join(' | '));
  });
  await teil('Inventar', async () => {
    // die sechs Spieler der eigenen Aufstellung (Standard: ein Meta-Team) gehören dem Besucher, einer mit eigenem Level
    const t = tor(); bremse = (u) => (/\/peak-inv\.js$/.test(u) ? t : 0); let p = await auf('/#peak/lineup', { sparen: true }), f = await p.bereit(ANSICHT.lineup);
    const ids = await f.evaluate(() => Object.values(HFH.peakGearApi.S.mine.slots).map((x) => x.id)), satz = 'players of your team are in your inventory';
    pruef(!(await f.locator('body').innerText()).includes(satz) && !await f.evaluate(() => HFH.peakInv), 'ohne Eintrag: die erste Zeichnung kommt ohne peak-inv.js aus');
    await f.evaluate(() => document.querySelector('#snav [data-nav="inv"]').click());
    await f.locator(LADEN).waitFor({ timeout: 1000 }); t.auf(); await f.locator('#ivTab-pot').waitFor({ timeout: 15000 }); pruef(!p.fehler.length, 'Ansicht Inventar: Lade-Zustand, dann das Inventar', p.fehler.join(' | '));
    pruef(await f.evaluate(() => typeof HFH.peakGearApi.INVM.potOf === 'function'), 'das richtige Inventar ersetzt das leere'); await p.zu(); bremse = null;
    const inv = { own: ids, mems: {}, roster: { [ids[0]]: { lv: 41 } }, pots: [] };
    p = await auf('/#peak/lineup', { sparen: true, merk: { 'peak.inv': JSON.stringify(inv) } }); f = await p.bereit(ANSICHT.lineup);
    pruef((await f.locator('body').innerText()).includes(satz) && await f.evaluate((id) => HFH.peakGearApi.INVM.build(id).lv, ids[0]) === 41, 'mit Eintrag: schon die erste Zeichnung kennt es'); pruef(!p.fehler.length, 'keine Skriptfehler', p.fehler.join(' | ')); await p.zu();
    p = await auf('/#peak/lineup', { sparen: true, merk: { 'hfh:konto:cap:peak': '{"hfhcap":1}' } }); f = await p.bereit(ANSICHT.lineup); pruef(holte.some(([u]) => /peak-inv\.js/.test(u)), 'ein Konto, das zum Einlesen bereitliegt, wird gleich genommen');
  });
  await teil('Team-Link', async () => {
    const roh = await (async () => { const p = await auf('/peak/'), f = await p.bereit(ANSICHT.meta), t = await f.evaluate(() => { const t = JSON.parse(JSON.stringify(window.PEAK_META.atk[3].team)); return { name: 'Linktest', slots: t.slots, libero: t.libero, bench: t.bench, subs: t.subs, coach: t.coach }; }); await p.zu(); return t; })();
    const code = 'j' + Buffer.from(JSON.stringify(roh)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    for (const [adresse, was] of [['/peak/?team=' + code, 'ohne Hülle'], ['/?team=' + code + '#peak/lineup', 'in der Hülle']]) {
      const p = await auf(adresse, { sparen: true }), f = await p.bereit('#app', 20000); await f.locator('.toast').first().waitFor({ timeout: 20000 }); await warte(600);
      const ist = await f.evaluate(() => ({ court: !!document.querySelector('#court .bslot'), name: (JSON.parse(localStorage.getItem('peak.mine') || '{}').n || ''), tab: localStorage.getItem('peak.tab') }));
      pruef(ist.court && ist.name === 'Linktest (Link)' && ist.tab === '"match"', `${was}: das Team aus dem Link steht auf dem Feld`, JSON.stringify(ist)); await p.zu(); }
  });

  await b.close(); server.close();
  console.log(rot ? `${rot} Prüfung(en) rot` : 'alles ok'); process.exit(rot ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
