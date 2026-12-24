#!/usr/bin/env node
/* „Für dich" und „Banner-Wert" im echten Browser (23.12.2026). node tools/me/fuer-dich-test.cjs [hub-root]   (braucht playwright, rund 15 s)
   Geprüft wird:
   - Japan-Banner laufen nach japanischer Zeit (12:00 in Tokio = 03:00 UTC), egal in welcher Zeitzone der Spieler sitzt; vorher standen sie 9 Stunden zu spät
   - „Diese Karte bringt dir am meisten": die Bank des Teams steht dabei, nicht nur die sechs Starter
   - „Im CC-Simulator öffnen": das Team kommt so an, wie es gemessen wurde (Potentials, Memory, Coach, Wechsel) und wird gleich gespielt
   - ein Team zu öffnen, dessen Karten man nicht hat, trägt sie nirgends als vorhanden ein, obwohl es in „Mein Account" steht
   - geht noch kein gemessenes Team auf, führt der große Knopf zu einem Team aus den eigenen Karten: der CC-Simulator sucht sofort los, mit den Karten aus
     „Meine Karten" und aus „Mein Account", ohne N und R als markiert einzutragen. Bei den nächsten Teams steht auch, wer für die Wechsel fehlt */
'use strict';
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t); };
global.window = {}; eval(fs.readFileSync(path.join(ROOT, 'me', 'data.js'), 'utf8')); const D = window.HFHME;

(async () => {
  await new Promise(done => server.listen(0, '127.0.0.1', done)); const BASE = `http://127.0.0.1:${server.address().port}`, b = await chromium.launch();
  const frame = async (p, re) => { for (let i = 0; i < 200; i++) { const f = p.frames().find(f => re.test(f.url())); if (f) return f; await p.waitForTimeout(50); } throw new Error('Rahmen fehlt: ' + re); };
  const open = async ({ hash, ls = {}, now, tz = 'Europe/Berlin' }) => {
    const c = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: 'en-US', timezoneId: tz, serviceWorkers: 'block' }); if (now) await c.clock.setFixedTime(new Date(now));
    await c.route(u => u.hostname !== '127.0.0.1' && /^https?:/.test(u.protocol), r => r.abort());
    await c.addInitScript(o => { if (!sessionStorage.once) { sessionStorage.once = 1; for (const k in o) localStorage.setItem(k, typeof o[k] === 'string' ? o[k] : JSON.stringify(o[k])); } }, Object.assign({ 'hfh:lang': 'en' }, ls));
    const p = await c.newPage(), err = []; p.on('pageerror', e => err.push(e.message)); await p.goto(`${BASE}/index.html#${hash}`); return { c, p, err };
  };

  // Banner-Zeiten: der Wechsel am 25.12. um 12:00 in Tokio (03:00 UTC). Erwartung aus den Daten, damit der Test ein späteres Banner nicht braucht
  const alt = D.rel.jp.find(x => x[0] === '2026-12-11T03:00'), neu = D.rel.jp.find(x => x[0] === '2026-12-25T03:00');
  if (!alt || !neu) ok(false, 'Test-Banner fehlen in me/data.js (rel.jp, Start 11.12. und 25.12.2026)');
  else for (const [now, tz, live, was] of [
    ['2026-12-25T04:00:00Z', 'Europe/Berlin', neu, 'eine Stunde nach dem Start in Japan läuft das neue Banner'], ['2026-12-25T02:00:00Z', 'Asia/Tokyo', null, 'eine Stunde davor läuft keins'],
    ['2026-12-24T14:30:00Z', 'America/New_York', alt, 'eine halbe Stunde vor Schluss in Japan läuft das alte noch'], ['2026-12-24T15:30:00Z', 'America/New_York', null, 'eine halbe Stunde nach Schluss ist es weg']]) {
    const { c, p, err } = await open({ hash: 'me/banners', now, tz, ls: { 'hfhme:prefs': { reg: 'jp', nr: true } } }), f = await frame(p, /\/me\//); await f.waitForSelector('.ban');
    const got = await f.$$eval('.ban.now', l => l.map(x => x.innerHTML)), first = await f.locator('.ban').first().innerHTML(), k = id => `/head/${id}.webp`;
    ok(live ? got.length === 1 && got[0].includes(k(live[4][0])) : !got.length && first.includes(k(neu[4][0])), `JP ${now} (${tz}): ${was}`); if (err.length) ok(false, 'JavaScript-Fehler ' + err); await c.close();
  }

  // Fünf der sechs Starter des besten Teams, das auch eine reine Bankkarte hat: die sechste ist „die Karte, die dir am meisten bringt"
  const R = D.cc.gl.filter(x => x[5].includes(x[0]) && x[5].every(Boolean) && (x[10] || []).some(id => !x[5].includes(id) && !x[6].includes(id) && id !== x[7])).sort((a, b) => b[2] - a[2])[0], miss = R[5].find(id => /SP|UR|SSR/.test(D.cards[id][1])), own = R[5].filter(id => id !== miss);
  const { p, err } = await open({ hash: 'me/for-you', ls: { 'hfh:own': { v: 1, t: 1, chars: own } } }), f = await frame(p, /\/me\//);
  await f.waitForSelector('#pg-for-you .team'); const box = f.locator('#pg-for-you .box.hi', { has: f.locator(`.li img[src*="/${miss}.webp"]`) }).first();
  const html = await box.count() ? await box.innerHTML() : '', wen = (/you can field <b>(.+?)<\/b>/.exec(html) || [])[1], Z = D.cc.gl.find(x => D.cards[x[0]][0] === wen && x[5].join() === R[5].join());   // mehrere Karten können dieselben sechs Starter haben
  ok(Z, `„Diese Karte bringt dir am meisten" nennt ${D.cards[miss][0]} für das Team von ${wen}`);
  const bank = Z ? (Z[10] || []).filter(id => !Z[5].includes(id) && !Z[6].includes(id) && id !== Z[7]) : []; ok(bank.length > 0 && bank.every(id => html.includes(`/head/${id}.webp`)) && /Also in the team/.test(html), `die Bank steht dabei (${bank.map(id => D.cards[id][0])})`);
  const stand = () => f.evaluate(() => { const m = (JSON.parse(localStorage.getItem('hfh-cc-sim-v1:profiles') || '{}') || {}).mine || {}; return { own: JSON.parse(localStorage.getItem('hfh:own')).chars, konto: ((m.own || {}).chars || []).concat(Object.keys(m.roster || {}).map(Number)), text: document.querySelector('#nrChk').closest('.row').innerText }; }), vor = await stand();
  const btn = f.locator('#pg-for-you [data-cc^=close]').first(); ok(await btn.count() === 1, 'das nächste Team lässt sich trotzdem im Simulator öffnen'); await btn.click();
  const cc = await frame(p, /\/cc\//); await cc.waitForFunction(() => { try { const A = HFH.ccApi(); return A.S.team && !sessionStorage.getItem('hfh:scan:handoff') && A.S.result && !A.S.running; } catch (e) { return false; } }, null, { timeout: 60000 }).catch(() => {});
  const st = await cc.evaluate(() => { const A = HFH.ccApi(), S = A.S, T = S.team, on = [1, 2, 3, 4, 5, 6].map(i => T.slots[i]).filter(Boolean); return { prof: S.prof, name: S.teams[S.cur].name, n: on.length, mem: on.filter(q => q.memory && q.memory.id).length, pot: on.filter(q => q.pot).length, coach: !!(T.coach && T.coach.id), subs: T.subs.length, avg: S.result && S.result.avg }; });
  ok(st.prof === 'mine' && st.n === 6 && st.mem === 6 && st.pot === 6 && st.coach && st.subs > 0 && st.avg > 5e7, 'es kommt ganz an und ist schon gespielt ' + JSON.stringify(st));
  await p.evaluate(() => { location.hash = '#me/for-you'; }); await p.waitForTimeout(1200); await p.reload(); const f2 = await frame(p, /\/me\//); await f2.waitForSelector('#pg-for-you .team');
  const nach = await f2.evaluate(() => { const m = (JSON.parse(localStorage.getItem('hfh-cc-sim-v1:profiles') || '{}') || {}).mine || {}; return { own: JSON.parse(localStorage.getItem('hfh:own')).chars, konto: ((m.own || {}).chars || []).concat(Object.keys(m.roster || {}).map(Number)), text: document.querySelector('#nrChk').closest('.row').innerText }; });
  ok(nach.own.join() === vor.own.join() && !nach.konto.includes(miss) && nach.text === vor.text, `danach gilt ${D.cards[miss][0]} weiter als fehlend, die Zahl der Karten bleibt (${nach.text.replace(/\s+/g, ' ').slice(0, 90)})`);
  ok(!err.length, 'keine JavaScript-Fehler ' + err.join(' | '));

  // Ein neuer Spieler: 22 Karten, kein gemessenes Team geht auf. Eine 23. Karte steht nur in „Mein Account" des Simulators. Zwei weitere sind abgewählt, eine dort und
  // eine auf „Meine Karten": Ihre Werte stehen noch im Kader, als vorhanden zählen sie trotzdem nicht
  { const neu = [5903, 2705, 1105, 1507, 1204, 1110, 1216, 1112, 1533, 1246, 1234, 1309, 1304, 1207, 1512, 1341, 1302, 1135, 2203, 3202, 1106, 2702], nurCC = 1101, dort = 5104, hier = 1503, prof = { mine: { roster: Object.fromEntries([nurCC, dort, hier].map(id => [id, { id, lv: 80 }])), teams: [], own: { chars: [nurCC, hier], mems: {}, off: [dort] } } };
    const { c, p, err } = await open({ hash: 'me/for-you', ls: { 'hfh:own': { v: 1, t: 1, chars: neu, off: [hier] }, 'hfh-cc-sim-v1:profiles': prof } }), f = await frame(p, /\/me\//); await f.waitForSelector('#pg-for-you .team');
    const quelle = await f.evaluate(() => document.querySelector('#nrChk').closest('.row').innerText.replace(/\s+/g, ' ')); ok(/22 from “My cards”/.test(quelle) && /1 from “My account”/.test(quelle), `abgewählte Karten zählen nicht, egal wo sie abgewählt sind: ${quelle.slice(0, 120)}`);
    const nah = await f.$$eval('#pg-for-you .box > .box .warn', l => l.map(x => x.textContent)), knopf = f.locator('#pg-for-you [data-quick]');
    ok(await knopf.count() === 1 && await knopf.evaluate(b => b.classList.contains('pri') && !!b.closest('.hi')), 'ohne ein ganzes Bestteam steht ein großer Knopf da, der eins sucht');
    const soll = D.cc.gl.map(x => [...new Set(x[6])].filter(id => id && !x[5].includes(id) && !neu.includes(id) && id !== nurCC && !/^(N|R)$/.test(D.cards[id][1])).map(id => D.cards[id][0]));
    ok(nah.length && nah.some(x => /for the subs: /.test(x)) && nah.every(x => !/undefined|null/.test(x)) && nah.filter(x => /for the subs: /.test(x)).every(x => soll.some(l => l.length && l.every(n => x.includes(n)))), 'bei den nächsten Teams steht auch, wer für die Wechsel fehlt: ' + nah.join(' | '));
    await knopf.click(); const cc = await frame(p, /\/cc\//); ok(await cc.waitForFunction(() => document.querySelector('#qtDlg .progress'), null, { timeout: 40000 }).then(() => 1, () => 0) && await p.evaluate(() => location.hash === '#cc/lineup'), 'er führt in den CC-Simulator, und dort läuft die Suche schon');
    const own = await cc.evaluate(() => HFH.ccApi().S.profiles.mine.own.chars.slice().sort((x, y) => x - y)); ok(own.join() === neu.concat(nurCC).sort((x, y) => x - y).join(), `mit den ${own.length} eigenen Karten, N und R stehen nicht als markiert da, die abgewählten auch nicht`); if (err.length) ok(false, 'JavaScript-Fehler ' + err); await c.close(); }
  // Geht ein gemessenes Team auf, ist das die Antwort. Der Knopf bleibt, aber klein darunter
  { const { c, f } = await (async () => { const o = await open({ hash: 'me/for-you', ls: { 'hfh:own': { v: 1, t: 1, chars: [...new Set(R[5].concat(R[6], R[7], R[10] || []))].filter(Boolean) } } }); return { c: o.c, f: await frame(o.p, /\/me\//) }; })(); await f.waitForSelector('#pg-for-you .team');
    ok(await f.locator('#pg-for-you [data-cc=best]').count() === 1 && await f.locator('#pg-for-you [data-quick]').count() === 1 && !(await f.locator('#pg-for-you [data-quick].pri').count()), 'mit einem ganzen Bestteam steht das vorn, die Suche ist der kleine Knopf darunter'); await c.close(); }

  await b.close(); server.close(); console.log(bad ? `${bad} Fehler` : 'Alles ok'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('ABBRUCH', e); process.exit(1); });
