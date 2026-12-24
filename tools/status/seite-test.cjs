/* Statusseite und Hinweis im Hub im echten Browser (23.12.2026). Antworten des Dienstes sind nachgestellt, der Dienst selbst: dienst-test.mjs.
     node tools/status/seite-test.cjs                     prüft (braucht playwright, rund 20 s)
     node tools/status/seite-test.cjs --fotos <Ordner>    macht nur Bildschirmfotos (doppelte Auflösung): 1280 × 720, 1920 × 1080, 390 × 844
   Geprüft wird:
   - ein Satz oben sagt alles, jeder Zustand hat eigenes Zeichen und eigenes Wort (nie nur Farbe), Verlauf mit Dauer
   - jeder Code, den der Dienst kennt, hat in allen fünf Sprachen einen Satz
   - antwortet der Dienst nicht, steht genau das da; danach erholt sich die Seite von selbst
   - sie fragt jede Minute neu, verdeckt fragt sie nichts
   - Einzelheiten nur, wenn der Dienst sie schickt; Text vom Dienst wird nie zu HTML
   - nichts ragt aus dem Bild, helle und dunkle Fassung sind lesbar
   - Hinweis im Hub: nur auf Geräten, die Einzelheiten bekommen haben; weggeklickt bleibt er weg, bis etwas Neues ausfällt */
'use strict';
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..'), FOTOS = process.argv.includes('--fotos') ? process.argv[process.argv.indexOf('--fotos') + 1] || 'fotos' : '';
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };
let bad = 0; const ok = (c, t, more) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + t + (c || more === undefined ? '' : '  → ' + (typeof more === 'string' ? more : JSON.stringify(more)))); };

// ---------- nachgestellte Antworten, so wie chat-api/status.js sie baut ----------
const NOW = Date.UTC(2026, 11, 23, 15, 42, 10), M = 60e3, H = 36e5, D = 864e5, V = '4.63.322';   // 16:42 in Berlin
const IDS = ['hub', 'db', 'chat', 'bot', 'srv_gl', 'srv_jp', 'sim', 'err'];
function answer(change = {}, rest = {}) {
  const own = { db: { ms: 24, pct: 34 }, bot: { at: NOW - 3 * M }, srv_gl: { at: NOW - 3 * M }, srv_jp: { at: NOW - 3 * M }, sim: { v: { core: V, cc: V, peak: V, bot: V } }, err: { n: 2, min: false } };
  const parts = IDS.map(id => ({ id, state: 'ok', code: 'ok', at: NOW, since: NOW - 3 * D, ...own[id], ...change[id] }));
  return { at: NOW, state: ['down', 'warn', 'unknown', 'ok'].find(s => parts.some(p => p.state === s)), parts, log: PAST, first: NOW - 9 * D, ...rest };
}
const PAST = [{ part: 'bot', state: 'down', code: 'silent', from: NOW - 2 * D - 40 * M, to: NOW - 2 * D - 3 * M }, { part: 'db', state: 'down', code: 'no_answer', from: NOW - 5 * D, to: NOW - 5 * D + 4 * M },
  { part: 'sim', state: 'warn', code: 'differs', from: NOW - 6 * D, to: NOW - 6 * D + 14.4 * H }];
const FRESH = Date.UTC(2026, 11, 24);   // ab dann hat die Datenbank ein neues Tageslimit: 1 Uhr in Berlin
const GONE = NOW - 37 * M, NONE = { state: 'unknown', code: 'none', since: null, at: NOW }, NODB = { state: 'unknown', code: 'no_db', since: null, at: NOW };
const A = {
  gut: answer(),
  weg: answer({ bot: { state: 'down', code: 'silent', at: GONE, since: GONE }, srv_gl: { state: 'unknown', code: 'no_bot', at: GONE, since: null }, srv_jp: { state: 'down', code: 'closed_old', at: GONE, since: GONE - 21 * M }, sim: { v: { core: V, cc: V, peak: V, bot: null } } },
    { log: [{ part: 'bot', state: 'down', code: 'silent', from: GONE, to: null }, { part: 'srv_jp', state: 'down', code: 'closed', from: GONE - 21 * M, to: null }, ...PAST] }),
  neu: answer({ bot: NONE, srv_gl: NONE, srv_jp: NONE, sim: { v: { core: V, cc: V, peak: V, bot: null } } }, { log: [], first: NOW - 2 * M }),
  hinweis: answer({ db: { state: 'warn', code: 'full', pct: 83, since: NOW - 5 * H }, sim: { state: 'warn', code: 'differs', since: NOW - 26 * H, v: { core: V, cc: V, peak: '4.63.293', bot: '4.63.320' } } }, { log: [{ part: 'db', state: 'warn', code: 'full', from: NOW - 5 * H, to: null }] }),
  beides: answer({ bot: { state: 'down', code: 'silent', at: GONE, since: GONE }, chat: { state: 'warn', code: 'off', since: NOW - H } }),
  datenbank: answer({ db: { state: 'down', code: 'no_answer', since: null, ms: null, pct: null }, chat: { state: 'down', code: 'db', since: null }, bot: NODB, srv_gl: NODB, srv_jp: NODB, err: { ...NODB, n: null } }, { log: null, first: null }),
  limit: answer({ db: { state: 'down', code: 'limit', since: null, ms: null, pct: null, until: FRESH }, chat: { state: 'down', code: 'db', since: null }, bot: NODB, srv_gl: NODB, srv_jp: NODB, err: { ...NODB, n: null } }, { log: null, first: null }),
  nah: answer({ db: { state: 'warn', code: 'near', since: NOW - 40 * M, until: FRESH } })
};
const MORE = { names: { srv_gl: 'Server Global', srv_jp: 'Server Japan' }, bot: { v: '2026.12.23-2', sim: V, start: NOW - 5 * H, at: NOW - 3 * M, jobs: { 'match guess': NOW - 12 * M, wissen: NOW - 3 * H, videos: NOW - 26 * H, bestenliste: 0 }, servers: { gl: true, jp: true } }, db: { size: 151e6, max: 440e6 },
  use: { max: { r: 5e6, w: 1e5 }, today: { r: 1234567, w: 8120, pct: 24 }, before: { r: 4100000, w: 52000, pct: 82 }, top: [{ tab: 'st_scans', r: 912345, w: 310 }, { tab: 'client_people', r: 200100, w: 7100 }], until: FRESH },
  err: [{ grp: 'client/tests', n: 1, at: NOW - 2 * H }, { grp: 'chat', n: 1, at: NOW - 9 * H }], ver: Object.fromEntries(['core', 'cc', 'peak', 'bot'].map(k => [k, { v: V, at: NOW - 30 * H }])) };

// Für lange Zeiträume eine leere Seite mit nur dem Hinweis: im ganzen Hub laufen sonst Hunderte Zeitgeber mit
const EMPTY = '<!DOCTYPE html><html lang="de" data-hub data-hub-app="shell"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/hub/theme.css"><body><script src="/status/hint.js" defer></script></body></html>';
const server = http.createServer((q, r) => {
  if (q.url === '/leer.html') { r.writeHead(200, { 'content-type': TYPES['.html'] }); return r.end(EMPTY); }
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});

let forAll = null; const view = j => j && j.parts && !j.more ? forAll(j) : j;   // ohne Einzelheiten (more) kommt an, was der Dienst Besuchern schickt: keine Server

/** Eine Seite mit gestellter Uhr. api.is = Antwort als Objekt, 'kaputt' (502, kein JSON), 'stumm' (kommt nie) oder 'offline'; api.n zählt die Anfragen */
async function open(browser, base, { api, w = 1280, h = 720, lang = 'de', ui = {}, scale = 1, at = '/status/', store = {}, time = NOW + 2000 }) {
  const phone = w < 500, c = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: scale, isMobile: phone, hasTouch: phone, locale: { de: 'de-DE', en: 'en-US', es: 'es-ES', fr: 'fr-FR', pt: 'pt-BR' }[lang], timezoneId: 'Europe/Berlin', colorScheme: 'dark', serviceWorkers: 'block' });
  const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); p.setDefaultTimeout(15000);
  await p.clock.install({ time });
  await p.addInitScript(o => {
    if (!sessionStorage.getItem('da')) { sessionStorage.setItem('da', '1'); for (const k in o) localStorage.setItem(k, o[k]); }
    let v = 'visible'; Object.defineProperty(document, 'visibilityState', { get: () => v }); Object.defineProperty(document, 'hidden', { get: () => v !== 'visible' });
    window.__sicht = s => { v = s; document.dispatchEvent(new Event('visibilitychange', { bubbles: true })); };
    const ask = window.fetch; window.__offen = 0;
    window.fetch = async (...x) => { if (!String(x[0]).endsWith('/api/status')) return ask(...x); window.__offen++; const end = () => window.__offen--;
      try { const r = await ask(...x), json = r.json.bind(r); r.json = () => json().finally(end); return r; } catch (e) { end(); throw e; } };
  }, { 'hfh:lang': lang === 'de' ? 'de' : 'en', 'hfhtools:lang': lang, 'hfh:ui': JSON.stringify(ui), ...store });
  await p.route('**/api/**', r => {
    if (new URL(r.request().url()).pathname !== '/api/status') return r.fulfill({ json: { on: true, user: null, items: [], n: 0 } });
    api.n = (api.n || 0) + 1;
    if (api.is === 'stumm') return;
    if (api.is === 'offline') return r.abort('internetdisconnected');
    return api.is === 'kaputt' ? r.fulfill({ status: 502, contentType: 'text/html', body: '<h1>Bad gateway</h1>' }) : r.fulfill({ json: view(api.is) });
  });
  // Die Uhr in kleinen Schritten vorstellen und jede Antwort erst ankommen lassen: sonst sind für die Seite 15 Sekunden vorbei, bevor sie da sein kann
  p.go = async ms => { for (let t = 0; t < ms; t += 15e3) { await p.clock.runFor(Math.min(15e3, ms - t)); if (api.is !== 'stumm') for (let i = 0; i < 500 && await p.evaluate(() => window.__offen); i++) await p.waitForTimeout(10); } };
  await p.goto(base + at, { waitUntil: 'load' });
  return p;
}
const settled = p => p.waitForFunction(() => !document.querySelector('.hero.wait') && !document.querySelector('#again[aria-busy]'));
const look = p => p.evaluate(() => {
  const tx = e => e ? e.textContent.replace(/\u00a0/g, ' ').trim() : '', $ = s => document.querySelector(s), vis = e => !!e && e.getClientRects().length > 0;
  return {
    lang: document.documentElement.lang, title: document.title, hero: $('#hero').dataset.state, h: tx($('#hero h2')), sub: tx($('#hero h2 + p')), asof: tx($('#hero .asof')), heroSign: $('#hero > svg path').getAttribute('d'),
    facts: vis($('#facts')), old: $('#parts').classList.contains('old'),
    parts: [...document.querySelectorAll('#parts > li')].map(e => ({ state: e.className.split(' ').pop(), sign: e.querySelector('svg .f') ? e.querySelector('svg .f').outerHTML : '', name: tx(e.querySelector('b')), word: tx(e.querySelector('.word')), say: tx(e.querySelector('p')), when: tx(e.querySelector('.when')) })),
    log: [...document.querySelectorAll('#log > li')].map(e => ({ name: tx(e.querySelector('b')), when: tx(e.querySelector('.when')), dur: tx(e.querySelector('.dur')) })), nolog: vis($('#nolog')) ? tx($('#nolog')) : null,
    more: vis($('#more')) ? tx($('#more')) : null, tell: tx($('#tell')), wide: document.documentElement.scrollWidth - innerWidth, all: tx(document.body.querySelector('main'))
  };
});

// ---------- Texte: alle Sprachen gleich vollständig, und zu jedem Code des Dienstes ein Satz ----------
function texts() {
  const html = fs.readFileSync(path.join(ROOT, 'status/index.html'), 'utf8'), T = new Function('return ' + html.split('const T = ')[1].split('\n};')[0] + '\n}')();
  const flat = (o, at = '') => Object.entries(o).flatMap(([k, v]) => v && typeof v === 'object' ? flat(v, at + k + '.') : [[at + k, v]]), holes = s => (s.match(/\{\w+\}/g) || []).sort().join('');
  const de = flat(T.de), langs = Object.keys(T);
  ok(langs.join() === 'de,en,es,fr,pt', 'fünf Sprachen', langs);
  const gaps = langs.flatMap(l => { const o = Object.fromEntries(flat(T[l])); return de.filter(([k, v]) => !o[k] || holes(o[k]) !== holes(v)).map(([k]) => l + ':' + k).concat(Object.keys(o).filter(k => !de.some(d => d[0] === k)).map(k => l + ':+' + k)); });
  ok(!gaps.length, `jede Sprache hat dieselben ${de.length} Texte mit denselben Lücken`, gaps);
  const dash = langs.flatMap(l => flat(T[l]).filter(([, v]) => /\s[–—-]\s|—/.test(v)).map(([k]) => l + ':' + k)); ok(!dash.length, 'keine Gedankenstriche', dash);
  const told = ['status/index.html', 'status/hint.js'].filter(f => /test[ -]?server|server (global|jap)|srv_[gj]/i.test(fs.readFileSync(path.join(ROOT, f), 'utf8'))); ok(!told.length, 'Seite und Hinweis nennen die Server nicht, auch nicht im Quelltext', told);
  const same = langs.slice(1).flatMap(l => flat(T[l]).filter(([k, v]) => k.startsWith('x.') && v === Object.fromEntries(de)[k]).map(([k]) => l + ':' + k)); ok(!same.length, 'kein deutscher Satz in einer anderen Sprache', same);
  // die Codes stehen im Dienst als ["Zustand", "Code"]
  const src = fs.readFileSync(path.join(ROOT, 'chat-api/status.js'), 'utf8').split('function judge')[1].split('\nexport ')[0];
  const codes = [...new Set([...src.matchAll(/"(?:ok|warn|down|unknown)", "(\w+)"/g)].map(m => m[1]).concat('no_answer', 'readonly', 'limit', 'limit_w', 'closed', 'closed_old'))], have = new Set(Object.keys(T.de.x).map(k => k.split('/').pop()));
  const none = codes.filter(c => !have.has(c)); ok(codes.length >= 16 && !none.length, `alle ${codes.length} Codes des Dienstes haben einen Satz`, none);
  return T;
}

async function pages(b, base) {
  const api = { is: A.gut, n: 0 };
  let p = await open(b, base, { api }); await settled(p); let s = await look(p);
  ok(s.h === 'Alles läuft' && s.hero === 'ok' && !s.sub && s.title.startsWith('✓ Alles läuft'), 'alles läuft: ein Satz', [s.h, s.sub, s.title]);
  ok(s.asof === 'Stand 16:42. Die Seite prüft jede Minute von selbst.', 'Uhrzeit in Ortszeit', s.asof);
  ok(s.parts.length === 6 && s.parts.every(x => x.state === 'ok' && x.sign && x.say && x.when) && s.parts.slice(0, 5).every(x => x.word === 'Läuft') && s.parts[5].word === 'Normal', 'sechs Teile mit Zeichen, Wort, Satz und Zeit', s.parts);
  ok(s.parts[1].say === 'Antwortet in 24 ms und ist zu 34 % voll.' && s.parts[3].when === 'letztes Zeichen vor 3 Minuten' && s.parts[4].name === 'Simulator', 'Datenbank, Bot und Simulator im Einzelnen', s.parts.slice(1, 5));
  ok(s.log.length === 3 && s.log[0].name === 'Discord-Bot' && s.log[0].dur === '37 Minuten' && /^21\. Dez\.?, 16:02.*16:39/.test(s.log[0].when) && s.log[1].dur === '4 Minuten' && s.log[2].name === 'Simulator (Hinweis)' && s.log[2].dur === '14 Std. 24 Min.', 'letzte Ausfälle mit Dauer', s.log);
  ok(s.more === null && !/Einzelheiten/.test(await p.evaluate(() => document.querySelector('main').innerText)), 'Besucher sehen keine Einzelheiten');
  const good = s;

  // Selbst nachsehen: jede Minute, verdeckt gar nicht, beim Zurückkommen gleich
  const n0 = api.n; await p.go(50e3); ok(api.n === n0, 'vor Ablauf einer Minute keine neue Anfrage', api.n - n0);
  api.is = A.weg; await p.go(20e3); await p.waitForFunction(() => document.querySelector('#hero').dataset.state === 'down'); ok(api.n === n0 + 1, 'nach einer Minute genau eine', api.n - n0);
  s = await look(p);
  ok(s.h === 'Der Discord-Bot antwortet gerade nicht' && s.sub === 'Alles andere läuft.' && s.title.startsWith('✕ '), 'Bot weg: steht im Satz', [s.h, s.sub]);
  ok(!/server/i.test(s.all.replace(/Discord-Server/g, '')), 'von den Servern steht für Besucher nirgends etwas', s.all);
  ok(s.parts[3].state === 'down' && s.parts[3].word === 'Ausfall' && /vor 3[78] Minuten/.test(s.parts[3].when), 'Ausfall mit letztem Zeichen', s.parts[3]);
  ok(s.log[0].when === 'seit 16:05, dauert noch an' && s.log.length === 4, 'ein laufender Ausfall steht oben', s.log.slice(0, 2));
  await p.evaluate(() => window.__sicht('hidden')); const n1 = api.n; await p.go(10 * M); ok(api.n === n1, 'verdeckt fragt die Seite nichts', api.n - n1);
  api.is = A.gut; await p.evaluate(() => window.__sicht('visible')); await p.waitForFunction(() => document.querySelector('#hero').dataset.state === 'ok'); ok(api.n === n1 + 1, 'wieder sichtbar: sofort eine neue Anfrage', api.n - n1);
  await p.click('#again'); await settled(p); ok(api.n === n1 + 2, '„Jetzt prüfen“ fragt sofort', api.n - n1);

  api.is = A.beides; await p.click('#again'); await settled(p); s = await look(p); ok(/^Web-Chat: /.test(s.sub) && !/Alles andere/.test(s.sub), 'ein Ausfall und ein Hinweis zugleich: der Kopf nennt beide und sagt nicht, dass alles andere läuft', s.sub); api.is = A.weg; await p.click('#again'); await settled(p); s = await look(p);
  await p.context().route('https://fly-high-hub.emder.workers.dev/**', r => { const f = path.join(ROOT, new URL(r.request().url()).pathname.replace(/\/$/, '/index.html')); return fs.existsSync(f) ? r.fulfill({ path: f, contentType: TYPES[path.extname(f)] }) : r.fulfill({ status: 404, contentType: 'text/html', body: 'nicht da' }); });
  { const q = await p.context().newPage(), asked = []; await q.route('**/api/**', r => { const u = new URL(r.request().url()); if (u.pathname !== '/api/status' || u.hostname !== 'fly-high-hub.pages.dev') return r.fulfill({ status: 404, contentType: 'text/html', body: 'nicht da' }); asked.push(r.request().headers().origin); return r.fulfill({ json: view(A.gut), headers: { 'access-control-allow-origin': 'https://fly-high-hub.emder.workers.dev' } }); });
    await q.goto('https://fly-high-hub.emder.workers.dev/status/', { waitUntil: 'load' }); await settled(q); const two = await look(q); ok(two.hero === 'ok' && asked.length === 1, 'auf der zweiten Adresse des Hubs, die keine Dienste hat, fragt sie die Hauptadresse', [two.hero, two.h, asked]); await q.close(); }

  // Zeichen und Wörter: je Zustand anders, nicht nur die Farbe
  api.is = A.hinweis; await p.click('#again'); await settled(p); const warn = await look(p); api.is = A.neu; await p.click('#again'); await settled(p); const open_ = await look(p);
  const signs = [good.parts[0].sign, s.parts[3].sign, warn.parts[1].sign, open_.parts[3].sign], words = [good.parts[0].word, s.parts[3].word, warn.parts[1].word, open_.parts[3].word];
  ok(new Set(signs).size === 4 && new Set(words).size === 4, 'vier Zustände, vier Formen, vier Wörter', words);
  ok(warn.h === 'Alles läuft, mit 2 Hinweisen' && warn.sub.includes('Datenbank: Läuft, ist aber schon zu 83 % voll.') && warn.sub.includes('Anders: Peak 4.63.293, Discord-Bot 4.63.320.') && warn.title.startsWith('! '), 'Hinweise stehen mit Grund oben', [warn.h, warn.sub]);
  ok(open_.h === 'Soweit bekannt, läuft alles' && open_.parts[3].say === 'Hat sich noch nicht gemeldet.' && !open_.parts[3].when && open_.nolog === 'Bisher kein Ausfall. Der Hub schreibt seit dem 23. Dezember 2026 mit.', 'noch nie gemeldet: unklar statt Ausfall', [open_.h, open_.parts[3], open_.nolog]);
  api.is = A.datenbank; await p.click('#again'); await settled(p); s = await look(p);
  ok(s.h === 'Die Datenbank und der Web-Chat antworten gerade nicht' && s.parts[1].when === 'geprüft 16:42' && s.parts[3].say === 'Unklar, solange die Datenbank nicht antwortet.' && !s.parts[3].when && s.nolog === 'Der Verlauf lässt sich gerade nicht laden.', 'Datenbank weg', [s.h, s.parts[1], s.parts[3], s.nolog]);
  api.is = A.limit; await p.click('#again'); await settled(p); s = await look(p);
  ok(s.h === 'Die Datenbank und der Web-Chat antworten gerade nicht' && s.sub.startsWith('Das Tageslimit der Datenbank ist erreicht. Anmelden, Speichern und Community gehen ab 1:00 Uhr wieder. Wiki und Rechner gehen schon jetzt. Noch unklar: ') && !/Alles andere/.test(s.sub) && s.parts[1].say.startsWith('Das Tageslimit der Datenbank ist erreicht.'), 'Tageslimit erreicht: oben steht, ab wann es wieder geht', [s.h, s.sub]);
  api.is = answer({ db: { state: 'down', code: 'limit_w', since: null, until: FRESH } }); await p.click('#again'); await settled(p); s = await look(p); ok(s.h === 'Die Datenbank antwortet gerade nicht' && s.sub === 'Das Tageslimit fürs Speichern ist erreicht. Speichern geht ab 1:00 Uhr wieder, Lesen schon jetzt.', 'nur das Speichern ist am Limit', [s.h, s.sub]);
  api.is = A.nah; await p.click('#again'); await settled(p); s = await look(p); ok(s.h === 'Alles läuft, mit einem Hinweis' && s.sub === 'Datenbank: Läuft, ist aber nah am Tageslimit. Wird es erreicht, gehen Anmelden, Speichern und Community bis 1:00 Uhr nicht.' && !/7\d ?%/.test(s.all), 'nah am Tageslimit: Hinweis mit Uhrzeit, ohne Zahl', [s.h, s.sub]);
  for (const [l, until, want] of [['en', FRESH, /work again from 1:00\sAM\. Wiki/], ['es', FRESH, /vuelven a partir de la 1:00\. El wiki/], ['es', FRESH - 4 * H, /vuelven a partir de las 21:00\. El wiki/], ['fr', FRESH, /remarcheront à partir de 1:00\. Le wiki/], ['pt', FRESH, /voltam a partir das 1:00\. O wiki/]]) {
    const q = await open(b, base, { api: { is: answer({ db: { ...A.limit.parts[1], until } }) }, lang: l }); await settled(q); const x = await look(q); ok(want.test(x.sub), `ebenso auf ${l}, Uhrzeit wie dort üblich`, x.sub); await q.context().close();
  }
  api.is = answer({ hub: { state: 'down', code: 'page' }, chat: { state: 'down', code: 'no_key' }, bot: { state: 'down', code: 'silent' }, sim: { state: 'down', code: 'no_answer' } }); await p.click('#again'); await settled(p); s = await look(p);
  ok(s.h === '4 Teile antworten gerade nicht', 'viele Ausfälle: Anzahl statt langer Liste', s.h);

  // Dienst antwortet nicht mehr: letzter Stand bleibt blass stehen, danach erholt sich die Seite
  api.is = 'kaputt'; await p.click('#again'); await settled(p); s = await look(p);
  ok(s.h === 'Der Status-Dienst antwortet nicht' && s.hero === 'down' && s.asof === 'Letzter bekannter Stand: 16:42.' && s.old && s.parts.length === 6, 'Dienst weg: steht da, letzter Stand bleibt blass', [s.h, s.asof, s.old]);
  api.is = A.gut; await p.go(70e3); await p.waitForFunction(() => document.querySelector('#hero').dataset.state === 'ok'); s = await look(p); ok(s.h === 'Alles läuft' && !s.old, 'Dienst wieder da: von selbst zurück', s.h);
  api.is = 'offline'; await p.context().setOffline(true); await p.click('#again'); await settled(p); s = await look(p); ok(s.h === 'Du bist offline' && s.hero === 'unknown', 'ohne Internet: kein Ausfall des Hubs', s.h);
  api.is = A.gut; const n2 = api.n; await p.context().setOffline(false); await p.waitForFunction(() => document.querySelector('#hero').dataset.state === 'ok'); ok(api.n > n2, 'Internet wieder da: fragt sofort');
  ok(!p.errs.length, 'keine Fehler in der Seite', p.errs); await p.context().close();

  // Dienst war nie da: nur der Satz, keine leeren Kästen. Und eine Anfrage, die hängt, endet nach 15 Sekunden
  api.is = 'kaputt'; p = await open(b, base, { api }); await settled(p); s = await look(p); ok(s.h === 'Der Status-Dienst antwortet nicht' && /Wiki, CC und Peak/.test(s.sub) && !s.facts && /Discord/.test(s.tell), 'nie eine Antwort: Satz statt leerer Kästen', [s.h, s.sub, s.facts]); await p.context().close();
  api.is = 'stumm'; p = await open(b, base, { api }); s = await look(p); ok(s.h === 'Wird geprüft …' && s.hero === 'unknown', 'solange nichts da ist: Wird geprüft', s.h);
  await p.go(16e3); await settled(p); s = await look(p); ok(s.h === 'Der Status-Dienst antwortet nicht', 'eine hängende Anfrage endet', s.h); await p.context().close();

  // Uhr des Geräts geht drei Stunden vor
  api.is = A.gut; p = await open(b, base, { api, time: NOW + 3 * H }); await settled(p); s = await look(p); ok(s.parts[3].when === 'letztes Zeichen vor 3 Minuten', 'falsche Uhr am Gerät: Zeiten stimmen trotzdem', s.parts[3].when); await p.context().close();

  // Fremdes vom Dienst: unbekannte Teile und Codes, HTML in Namen
  const evil = '<img src=x onerror="window.__boese=1">';
  api.is = { ...answer({ chat: { state: 'warn', code: 'ganz_neu' } }), more: { ...MORE, bot: { ...MORE.bot, v: evil, jobs: { [evil]: NOW - M } }, err: [{ grp: evil, n: 3, at: NOW }] } }; api.is.parts.push({ id: 'neuer_teil', state: 'down', code: 'x', at: NOW, since: null }); api.is.log = [{ part: 'neuer_teil', state: 'down', code: 'x', from: NOW, to: null }];
  p = await open(b, base, { api }); await settled(p); await p.waitForTimeout(100); s = await look(p);
  ok(s.parts.length === 8 && s.parts[2].word === 'Hinweis' && s.parts[2].say === '' && !s.log.length, 'unbekannter Teil fällt weg, unbekannter Code behält Zeichen und Wort', s.parts[2]);
  ok(!(await p.evaluate(() => window.__boese || document.querySelector('#more img'))) && s.more.includes(evil), 'Text vom Dienst bleibt Text');
  api.is = { ...A.gut, more: MORE }; await p.click('#again'); await settled(p); s = await look(p);
  ok(/Stand 2026\.12\.23-2/.test(s.more) && /match guessvor 1[23] Minuten/.test(s.more) && /bestenlistenoch nie/.test(s.more) && /client\/tests1, zuletzt 14/.test(s.more) && /151 MB von 440 MB/.test(s.more), 'Einzelheiten für die Verwaltung: Stand, Läufe, Fehler, Größe', s.more);
  ok(/Tageslimit24 % verbrauchtHeute 1,2 Mio\. gelesen, 8\.120 geschrieben\. Gestern 4,1 Mio\. gelesen, 52\.000 geschrieben \(82 %\)\. Erlaubt sind 5 Mio\. gelesen, 100\.000 geschrieben\. Ab 70 % kommt ein Hinweis und ein Alarm, um 1:00 Uhr beginnt es neu\.Heute je Tabellegelesengeschriebenst_scans912\.345310client_people/.test(s.more), 'und was die Datenbank heute verbraucht hat', s.more);
  api.is = { ...A.gut, more: { ...MORE, use: { ...MORE.use, max: null, top: [] } } }; await p.click('#again'); await settled(p); s = await look(p); ok(/TageslimitKein LimitHeute 1,2 Mio\. gelesen, 8\.120 geschrieben\. Gestern 4,1 Mio\. gelesen, 52\.000 geschrieben\.(?! Erlaubt)/.test(s.more), 'im bezahlten Tarif ohne Limit', s.more);
  api.is = { ...A.gut, more: { ...MORE, use: null } }; await p.click('#again'); await settled(p); s = await look(p); ok(s.more && !/Tageslimit/.test(s.more), 'hat die Datenbank dazu nichts gesagt, fehlt die Karte', s.more);
  ok(s.parts.length === 8 && s.parts[4].name === 'Server Global' && s.parts[5].name === 'Server Japan' && s.parts[5].word === 'Läuft' && s.parts[5].say && s.parts[5].when === 'letztes Zeichen vor 3 Minuten', 'nur Emder sieht seine Server, mit Namen vom Dienst', s.parts.slice(4, 6));
  api.is = { ...A.weg, more: MORE }; await p.click('#again'); await settled(p); s = await look(p);
  ok(s.h === 'Der Discord-Bot und Server Japan antworten gerade nicht' && s.sub === 'Noch unklar: Server Global. Alles andere läuft.' && s.parts[4].word === 'Unklar' && s.parts[5].word === 'Ausfall', 'Bot und Server Japan weg: bei Emder stehen beide im Satz', [s.h, s.sub]);
  ok(s.log.length === 5 && s.log[1].name === 'Server Japan' && s.log[1].when === 'seit 15:44, dauert noch an', 'und im Verlauf', s.log.slice(0, 2));
  api.is = A.gut; await p.click('#again'); await settled(p); s = await look(p); ok(s.parts.length === 6 && s.more === null, 'abgemeldet: beides ist wieder weg', s.parts.length);
  // Auf Emders Gerät, aber seine Anmeldung ist abgelaufen: Dass bei ihm etwas fehlt, steht da, was es ist, erst nach dem Anmelden
  api.is = { ...A.weg, more: MORE }; await p.click('#again'); await settled(p); api.is = A.weg; await p.click('#again'); await settled(p); s = await look(p); const kept = () => p.evaluate(() => localStorage.getItem('status:hint'));
  ok(s.h === 'Der Discord-Bot und etwas, das nur du siehst, antworten gerade nicht' && s.parts.length === 7 && s.parts[6].name === 'Nur für dich' && s.parts[6].say === 'Melde dich an, dann steht hier, was es ist.' && s.parts[6].when === 'seit 15:44' && await kept() === '1', 'Emders Gerät, nicht mehr angemeldet: es fehlt etwas, das nur er sieht', [s.h, s.parts.slice(6)]);
  api.is = A.gut; await p.click('#again'); await settled(p); s = await look(p); ok(s.h === 'Alles läuft' && s.parts.length === 6 && await kept() === null, 'nichts fehlt mehr: die Seite wie für alle, der Merker ist weg', s.h);
  ok(!p.errs.length, 'auch damit keine Fehler', p.errs); await p.context().close();
}

/** Alle Sprachen, Breiten und Codes: nichts bleibt leer, nichts ragt hinaus */
async function wide(b, base, T) {
  const every = Object.keys(T.de.x).flatMap(k => { const [a, c] = k.split('/'), id = a === 'srv' ? 'srv_gl' : a, code = c || 'no_db'; if (/^(0|1|ok0)$/.test(code) || !c) return []; const state = Object.entries({ ok: ['ok', 'bot_soon'], warn: ['full', 'near', 'slow', 'off', 'differs', 'many'], unknown: ['none', 'no_bot'] }).find(([, l]) => l.includes(code)); return [[id, { state: state ? state[0] : 'down', code }]]; });
  const rows = []; while (every.length) { const o = {}; for (let i = 0; i < every.length;) { const [id, x] = every[i]; if (o[id]) i++; else { o[id] = { ...x, since: NOW - 26 * H, ...(x.code === 'differs' ? { v: { core: V, cc: V, peak: '4.63.293', bot: '4.63.320' } } : {}), ...(x.code === 'many' ? { n: 1234, min: true } : {}), ...(/^(near|limit)/.test(x.code) ? { until: FRESH } : {}) }; every.splice(i, 1); } } rows.push(o); }
  const api = { is: A.gut }, out = [], holes = []; let shown = 0;
  for (const l of Object.keys(T)) {
    const p = await open(b, base, { api, lang: l, w: 390, h: 844 }); await settled(p);
    for (const [name, is] of [...rows.map((o, i) => ['Codes ' + i, { ...answer(o), more: MORE }]), ['Emder, abgemeldet', A.weg], ...Object.entries(A), ['more', { ...A.weg, more: MORE }], ['kaputt', 'kaputt']]) {
      api.is = is; await p.tap('#again'); await settled(p); const s = await look(p); shown++;
      if (s.lang !== l || !s.h || /[{}]|undefined|null|NaN/.test(s.all + s.title) || s.parts.some(x => !x.name || !x.word || !x.say)) holes.push([l, name, s.h, s.parts.filter(x => !x.say)]);
      for (const [w, h] of [[320, 640], [390, 844], [768, 1024], [1280, 720]]) { await p.setViewportSize({ width: w, height: h }); const over = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); if (over > 0) out.push([l, name, w, over]); }
      await p.setViewportSize({ width: 390, height: 844 });
    }
    if (p.errs.length) holes.push([l, p.errs]); await p.context().close();
  }
  ok(!holes.length, `${shown} Ansichten in fünf Sprachen: jeder Satz vollständig`, holes.slice(0, 4)); ok(!out.length, 'nichts breiter als der Bildschirm (320 bis 1280)', out.slice(0, 6));

  // Sprache wechseln: gilt danach im ganzen Hub (hfh:lang, hfhtools:lang)
  api.is = A.weg; const p = await open(b, base, { api, lang: 'en' }); await settled(p); let s = await look(p); ok(s.h === 'The Discord bot is not responding right now' && s.lang === 'en' && /^As of 4:42\sPM\./.test(s.asof), 'Englisch, Uhrzeit wie dort üblich', [s.h, s.asof]);
  const n = api.n; await p.selectOption('#lang', 'fr'); s = await look(p); const kept = await p.evaluate(() => [localStorage.getItem('hfh:lang'), localStorage.getItem('hfhtools:lang')]);
  ok(s.h === 'Le bot Discord ne répond pas pour le moment' && kept.join() === 'en,fr' && api.n === n, 'Wechsel auf Französisch ohne neue Anfrage, gemerkt wie im Hub', [s.h, kept]);
  await p.reload(); await settled(p); ok((await look(p)).lang === 'fr', 'und bleibt nach dem Neuladen'); await p.context().close();
}

/** Lesbar in hell und dunkel: Verhältnis der Helligkeiten mindestens 4,5 (WCAG AA) */
async function contrast(b, base) {
  for (const theme of ['hall', 'plain', 'light']) {
    const p = await open(b, base, { api: { is: A.weg }, ui: { theme } }); await settled(p); const api2 = await p.evaluate(() => {
      const box = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), rgb = c => { box.clearRect(0, 0, 1, 1); box.fillStyle = c; box.fillRect(0, 0, 1, 1); return [...box.getImageData(0, 0, 1, 1).data].slice(0, 3); };
      const lum = c => { const [r, g, bl] = rgb(c).map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * bl; };
      const card = lum(getComputedStyle(document.documentElement).getPropertyValue('--h-card').trim()), bg = lum(getComputedStyle(document.documentElement).getPropertyValue('--h-bg').trim());
      const q = (e, on) => { const l = lum(getComputedStyle(e).color); return (Math.max(l, on) + .05) / (Math.min(l, on) + .05); };
      return { min: Math.min(...[...document.querySelectorAll('.word, .parts p, .when, .dur, .log b, .hero h2, .hero p:not(:empty)')].map(e => q(e, card)), ...[...document.querySelectorAll('.h-lead, .note, .top a')].map(e => q(e, bg))), light: bg > .5 };
    });
    ok(api2.min >= 4.5 && api2.light === (theme === 'light'), `${{ hall: 'dunkel', plain: 'schlicht', light: 'hell' }[theme]}: alle Texte lesbar (kleinster Kontrast ${api2.min.toFixed(1)})`, api2); await p.context().close();
  }
}

/** Hinweis im Hub (status/hint.js), eingebunden in /index.html */
async function hint(b, base) {
  const api = { is: { ...A.weg, more: MORE }, n: 0 }, seen = p => p.evaluate(() => { const e = document.getElementById('stHint'); return e && e.getClientRects().length ? { t: e.children[1].textContent, cls: e.className, link: e.querySelector('a').getAttribute('href'), in: (r => r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight)(e.getBoundingClientRect()) } : null; });
  let p = await open(b, base, { api, at: '/leer.html', w: 390, h: 844 }); await p.go(20 * M); ok(api.n === 0 && !(await seen(p)), 'ohne Merker: keine Anfrage, kein Hinweis', api.n);
  await p.goto(base + '/status/'); await settled(p); ok(await p.evaluate(() => localStorage.getItem('status:hint')) === '1', 'die Statusseite merkt sich auf dem Gerät, dass hier verwaltet wird');
  await p.goto(base + '/index.html#more', { waitUntil: 'load' }); let n0 = api.n; await p.go(5e3); await p.waitForSelector('#stHint'); let s = await seen(p);
  ok(s && s.t === 'Ausfall: Discord-Bot, Server Japan' && s.cls === 'down' && s.link === '/status/' && s.in && api.n === n0 + 1, 'mit Merker: Hinweis im Hub mit Namen und Link', s); ok(!p.errs.length, 'keine Fehler im Hub', p.errs);
  await p.goto(base + '/leer.html', { waitUntil: 'load' }); n0 = api.n; await p.go(5e3); await p.waitForSelector('#stHint');
  await p.go(4 * M); ok(api.n === n0 + 1, 'danach höchstens alle fünf Minuten eine Anfrage', api.n - n0);
  await p.click('#stHint button'); ok(!(await seen(p)), 'wegklicken geht'); await p.go(5 * M); ok(!(await seen(p)) && api.n === n0 + 2, 'derselbe Ausfall kommt nicht wieder', api.n - n0);
  // Abgemeldet, oder es ließ sich nicht nachsehen, wer fragt: Emders Teile kommen ohne Namen, sind aber dieselben
  { const was = api.is; for (const [is, why] of [[A.weg, 'abgemeldet'], [{ ...A.weg, who: 'unknown' }, 'der Dienst weiß nicht, wer fragt']]) { api.is = is; const n = api.n; await p.go(5 * M); ok(api.n > n && !(await seen(p)), why + ': derselbe Ausfall kommt auch dann nicht wieder', await seen(p)); } api.is = was; }
  await p.reload({ waitUntil: 'load' }); const n1 = api.n; await p.go(5e3); await p.waitForFunction(() => true); for (let i = 0; i < 40 && api.n === n1; i++) await p.waitForTimeout(50); await p.waitForTimeout(150); ok(api.n === n1 + 1 && !(await seen(p)), 'auch nicht nach dem Neuladen');
  api.is = answer({ srv_gl: { state: 'down', code: 'closed', since: NOW - M } }, { more: MORE }); await p.go(6 * M); await p.waitForSelector('#stHint'); s = await seen(p); ok(s && s.t === 'Ausfall: Server Global' && s.in, 'ein neuer Ausfall meldet sich wieder', s);
  api.is = answer({ srv_gl: { state: 'down', code: 'closed', since: NOW - M }, srv_jp: { state: 'down', code: 'closed', since: NOW - M }, err: { state: 'warn', code: 'many', n: 30 } }); await p.go(6 * M); s = await seen(p); ok(s && s.t === 'Ausfall: etwas, das nur du siehst' && s.cls === 'down', 'abgemeldet: der Hinweis bleibt, nur ohne Namen, und zwei davon stehen einmal da', s);
  api.is = A.gut; await p.go(6 * M); await p.waitForFunction(() => { const e = document.getElementById('stHint'); return !e || !e.getClientRects().length; }); ok(true, 'alles läuft: Hinweis geht von selbst');
  api.is = answer({ chat: { state: 'warn', code: 'off' }, db: { state: 'warn', code: 'slow', ms: 2400 } }); await p.go(6 * M); await p.waitForTimeout(150); ok(!(await seen(p)), 'abgeschalteter Chat und langsame Datenbank stören nicht');
  api.is = 'kaputt'; const n2 = api.n; for (let i = 0; i < 30 && api.n === n2; i++) { await p.go(15e3); await p.waitForTimeout(60); } ok(api.n === n2 + 1 && !(await seen(p)), 'ein einzelner Aussetzer des Dienstes bleibt still', api.n - n2);
  await p.go(75e3); await p.waitForSelector('#stHint'); s = await seen(p); ok(s && s.t === 'Der Status-Dienst antwortet nicht.' && s.in, 'bleibt er weg, steht es da', s);
  api.is = { ...A.gut, who: 'unknown' }; await p.go(6 * M); s = await seen(p); ok(!s, 'er antwortet wieder: weg, auch wenn er nicht weiß, wer fragt', s);
  api.is = { ...answer({ bot: { state: 'down', code: 'silent', since: NOW - M } }), more: MORE }; await p.go(6 * M); const s1 = await seen(p); api.is = { ...A.gut, who: 'unknown' }; await p.go(6 * M); s = await seen(p); ok(s1 && !s, 'ebenso ein Ausfall, den jeder sieht', [s1, s]);
  // Er nimmt die Anfrage an und antwortet nie: der Browser selbst wartet darauf minutenlang
  api.is = 'stumm'; await p.goto(base + '/leer.html', { waitUntil: 'load' }); for (let i = 0; i < 9; i++) { await p.go(15e3); await p.waitForTimeout(60); } s = await seen(p); ok(s && s.t === 'Der Status-Dienst antwortet nicht.', 'hängt der Dienst, steht es nach gut zwei Minuten da', s);
  api.is = A.gut; await p.goto(base + '/status/'); await settled(p); ok(await p.evaluate(() => localStorage.getItem('status:hint')) === null, 'abgemeldet: der Merker verschwindet wieder');
  for (const [is, why] of [[A.datenbank, 'Datenbank weg'], [A.gut, 'Datenbank hakt gerade beim Nachsehen, der Rest sagt noch „in Ordnung“']]) {
    await p.evaluate(() => localStorage.setItem('status:hint', '1')); api.is = { ...is, who: 'unknown' }; await p.reload(); await settled(p); ok(await p.evaluate(() => localStorage.getItem('status:hint')) === '1', why + ': der Server weiß nicht, wer fragt, der Merker bleibt');
  }
  // Ist die Datenbank oder der Status-Dienst weg, ist der Beginn unbekannt. Weggeklickt gilt darum nur sechs Stunden, sonst bliebe der nächste Ausfall verborgen
  await p.goto(base + '/leer.html', { waitUntil: 'load' }); await p.go(5e3);
  const next = async (is, ms) => { api.is = is; const n = api.n; await p.clock.fastForward(ms); for (let i = 0; i < 80 && api.n === n; i++) await p.waitForTimeout(25); await p.waitForTimeout(150); const x = await seen(p); return x && x.t; }, shut = () => p.click('#stHint button');
  const full = answer({ db: { state: 'warn', code: 'full', pct: 83, since: NOW - D } });
  let t = await next(full, 6 * M); ok(t === 'Hinweis: Datenbank', 'Datenbank fast voll: Hinweis', t); await shut(); t = await next(full, 9 * H); ok(!t, 'weggeklickt: seit wann, ist bekannt, darum bleibt er auch nach neun Stunden weg', t);
  t = await next(A.nah, 6 * M); ok(t === 'Hinweis: Datenbank', 'dann nah am Tageslimit: das ist ein neuer Hinweis', t); await shut();
  t = await next(A.datenbank, 6 * M); ok(t === 'Ausfall: Datenbank, Web-Chat', 'Hinweis weggeklickt, dann fällt sie aus: das steht wieder da', t); await shut();
  t = await next(A.datenbank, 5 * H); ok(!t, 'weggeklickt: fünf Stunden später noch Ruhe', t); t = await next(A.datenbank, 2 * H); ok(t === 'Ausfall: Datenbank, Web-Chat', 'nach sieben Stunden meldet es sich wieder', t);
  await next('kaputt', 6 * M); t = await next('kaputt', 2 * M); ok(t === 'Der Status-Dienst antwortet nicht.', 'Status-Dienst weg', t); await shut();
  t = await next('kaputt', 5 * H); ok(!t, 'ebenso: fünf Stunden Ruhe', t); t = await next('kaputt', 2 * H); ok(t === 'Der Status-Dienst antwortet nicht.', 'danach wieder', t);
  ok(!p.errs.length, 'auch danach keine Fehler', p.errs); await p.context().close();
}

async function photos(b, base) {
  fs.mkdirSync(FOTOS, { recursive: true });
  const more = { ...A.gut, more: MORE }, SIZE = [[1280, 720], [1920, 1080], [390, 844]];
  const list = [...SIZE.flatMap(([w, h]) => [['alles-laeuft', A.gut, w, h], ['bot-weg', A.weg, w, h]]), ['bot-weg-ganz', A.weg, 390, 844], ['hell-bot-weg', A.weg, 1280, 720, { ui: { theme: 'light' } }], ['hell-hinweise-ganz', A.hinweis, 390, 844, { ui: { theme: 'light' } }],
    ['datenbank-weg-ganz', A.datenbank, 1280, 720], ['dienst-antwortet-nicht', 'kaputt', 1280, 720], ['dienst-antwortet-nicht', 'kaputt', 390, 844], ['einzelheiten-fuer-emder-ganz', more, 1280, 720], ['englisch-alles-laeuft', A.gut, 390, 844, { lang: 'en' }], ['franzoesisch-weg-ganz', A.weg, 390, 844, { lang: 'fr' }]];
  for (const [name, is, w, h, o = {}] of list) {
    const p = await open(b, base, { api: { is }, w, h, scale: 2, ...o }); await settled(p); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150);
    const f = path.join(FOTOS, `${name.replace('-ganz', '')}-${w}x${h}${name.endsWith('-ganz') ? '-ganze-seite' : ''}.png`); await p.screenshot({ path: f, fullPage: name.endsWith('-ganz') }); console.log(f); await p.context().close();
  }
  for (const [w, h] of [[1280, 720], [390, 844]]) {   // der Hinweis im Hub selbst
    const p = await open(b, base, { api: { is: { ...A.weg, more: MORE } }, w, h, scale: 2, at: '/index.html', store: { 'status:hint': '1' } }); await p.waitForTimeout(2500); await p.go(5e3); await p.waitForSelector('#stHint'); await p.waitForTimeout(500);
    const f = path.join(FOTOS, `hinweis-im-hub-${w}x${h}.png`); await p.screenshot({ path: f }); console.log(f); await p.context().close();
  }
}

(async () => {
  ({ forAll } = await import('../../chat-api/status.js'));
  await new Promise(done => server.listen(0, '127.0.0.1', done)); const base = `http://127.0.0.1:${server.address().port}`, b = await chromium.launch({ ...(process.env.HFH_CHROME ? { channel: 'chrome' } : {}) });
  try {
    if (FOTOS) await photos(b, base);
    else {
      const T = texts(), only = process.argv[2] || '';
      for (const [name, f] of Object.entries({ pages, wide, contrast, hint })) if (name.startsWith(only)) { const t = Date.now(); await f(b, base, T); if (process.env.ZEIT) console.log(`     (${name}: ${((Date.now() - t) / 1000).toFixed(1)} s)`); }
    }
  } catch (e) { bad++; console.log('FAIL Abbruch: ' + (e && e.stack || e)); }
  await b.close(); server.close(); if (!FOTOS) console.log(bad ? `\n${bad} Fehler` : '\nStatusseite: alles ok'); process.exitCode = bad ? 1 : 0;
})();
