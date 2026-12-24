#!/usr/bin/env node
/* „Für dich" und „Banner-Wert" im echten Browser (23.12.2026). node tools/me/fuer-dich-test.cjs [hub-root]   (braucht playwright, rund 15 s)
   Geprüft wird:
   - Japan-Banner laufen nach japanischer Zeit (12:00 in Tokio = 03:00 UTC), egal in welcher Zeitzone der Spieler sitzt; vorher standen sie 9 Stunden zu spät
   - „Diese Karte bringt dir am meisten": die Bank des Teams steht dabei, nicht nur die sechs Starter
   - „Im CC-Simulator öffnen": das Team kommt so an, wie es gemessen wurde (Potentials, Memory, Coach, Wechsel) und wird gleich gespielt
   - ein Team zu öffnen, dessen Karten man nicht hat, trägt sie nirgends als vorhanden ein, obwohl es in „Mein Account" steht
   - gibt es stärkere Bestteams als die der Tierliste (D.cc.neu): Wer alle Karten hat, bekommt das neue mit 100 %, und es öffnet sich genau so, wie es auf der
     CC-Seite unter „Beste Teams" steht (Potentials, Memory, Coach, Wechsel, Libero) */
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
  const cc = await frame(p, /\/cc\//); await cc.waitForFunction(() => { try { const A = HFH.ccApi(); return A.S.team && !localStorage.getItem('hfh:scan:handoff') && A.S.result && !A.S.running; } catch (e) { return false; } }, null, { timeout: 60000 }).catch(() => {});
  const st = await cc.evaluate(() => { const A = HFH.ccApi(), S = A.S, T = S.team, on = [1, 2, 3, 4, 5, 6].map(i => T.slots[i]).filter(Boolean); return { prof: S.prof, name: S.teams[S.cur].name, n: on.length, mem: on.filter(q => q.memory && q.memory.id).length, pot: on.filter(q => q.pot).length, coach: !!(T.coach && T.coach.id), subs: T.subs.length, avg: S.result && S.result.avg }; });
  ok(st.prof === 'mine' && st.n === 6 && st.mem === 6 && st.pot === 6 && st.coach && st.subs > 0 && st.avg > 5e7, 'es kommt ganz an und ist schon gespielt ' + JSON.stringify(st));
  await p.evaluate(() => { location.hash = '#me/for-you'; }); await p.waitForTimeout(1200); await p.reload(); const f2 = await frame(p, /\/me\//); await f2.waitForSelector('#pg-for-you .team');
  const nach = await f2.evaluate(() => { const m = (JSON.parse(localStorage.getItem('hfh-cc-sim-v1:profiles') || '{}') || {}).mine || {}; return { own: JSON.parse(localStorage.getItem('hfh:own')).chars, konto: ((m.own || {}).chars || []).concat(Object.keys(m.roster || {}).map(Number)), text: document.querySelector('#nrChk').closest('.row').innerText }; });
  ok(nach.own.join() === vor.own.join() && !nach.konto.includes(miss) && nach.text === vor.text, `danach gilt ${D.cards[miss][0]} weiter als fehlend, die Zahl der Karten bleibt (${nach.text.replace(/\s+/g, ' ').slice(0, 90)})`);
  ok(!err.length, 'keine JavaScript-Fehler ' + err.join(' | '));

  const N = (D.cc.neu || {}).gl; if (N && N.row) {
    const [, , , , , s, e, li, , , bank, tab] = N.row, { c, p, err } = await open({ hash: 'me/for-you', ls: { 'hfh:own': { v: 1, t: 1, chars: [...new Set([...s, ...e, li, ...bank])] } } }), f = await frame(p, /\/me\//);
    await f.waitForSelector('#pg-for-you [data-cc=best]'); const text = await f.locator('#pg-for-you').innerText(); ok(/\b100\s?%\s+of the strongest team/.test(text.replace(/\s+/g, ' ')) && text.includes(`Since ${N.date}`), 'nur die Karten des neuen Bestteams: 100 %, und der Satz dazu steht da'); await f.click('#pg-for-you [data-cc=best]');
    const cc = await frame(p, /\/cc\//); await cc.waitForFunction(() => { try { const S = HFH.ccApi().S; return !localStorage.getItem('hfh:scan:handoff') && S.teams[S.cur].hub; } catch (e) { return false; } }, null, { timeout: 60000 }).catch(() => {});
    const [ist, soll] = await cc.evaluate(k => { const A = HFH.ccApi(), t = q => q && [q.id, q.skill, q.memory, q.pot && [q.pot.set4, q.pot.set2, q.pot.buff]], alles = T => JSON.stringify([[1, 2, 3, 4, 5, 6].map(i => t(T.slots[i])), t(T.libero), T.liberoFor, T.subs, T.coach && [T.coach.id, T.coach.level], T.serveSub, T.concedeFirst, T.finisher, T.finishPoint]), F = A.fixedTeam(k); A.migrateTeam(F); A.fixMems(F); return [alles(A.S.team), alles(F)]; }, tab);
    ok(ist === soll && ist.length > 900, `es öffnet sich so, wie es auf der CC-Seite steht (${tab})` + (ist === soll ? '' : `\n   ist  ${ist}\n   soll ${soll}`)); ok(!err.length, 'keine JavaScript-Fehler ' + err.join(' | ')); await c.close();
  }

  await b.close(); server.close(); console.log(bad ? `${bad} Fehler` : 'Alles ok'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('ABBRUCH', e); process.exit(1); });
