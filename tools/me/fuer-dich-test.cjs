#!/usr/bin/env node
/* „Für dich" und „Banner-Wert" im echten Browser (23.12.2026). node tools/me/fuer-dich-test.cjs [hub-root]   (braucht playwright, rund 30 s)
   Geprüft wird:
   - Japan-Banner laufen nach japanischer Zeit (12:00 in Tokio = 03:00 UTC), egal in welcher Zeitzone der Spieler sitzt; vorher standen sie 9 Stunden zu spät
   - „Diese Karte bringt dir am meisten": die Karte aus der Rechnung (me/sparen.js), und die Bank des Teams steht dabei, nicht nur die sechs Starter
   - wer alle Karten hat, steht bei 100 %, und das Team gegen den Boss dieser Woche öffnet sich im CC-Simulator genau so, wie es dort unter „Beste Teams" steht
     (Potentials, Memory, Coach, Wechsel, Libero, Aufschlag-Trick)
   - fehlen Karten, sagt die Seite, welche und wer dafür spielt, und im Simulator steht der Ersatz mit eigener Ausrüstung. Die Boss-Kacheln wechseln Team und Gegner
   - Karten, die es bisher nur in Japan gibt, zählen in Global nicht mit: Alle drei Seiten sagen, welche, und der Knopf daneben stellt auf Japan um
   - ein Team zu öffnen, dessen Karten man nicht hat, trägt sie nirgends als vorhanden ein, obwohl es in „Mein Account" steht
   - fehlen im gemessenen Team mehr als drei Karten, führt der große Knopf zu einem besseren aus den eigenen: der CC-Simulator sucht sofort los, mit den Karten aus
     „Meine Karten" und aus „Mein Account", ohne N und R als markiert einzutragen. Sonst steht das gemessene Team vorn. Geht gar keins auf, steht da, was fehlt
   - mehrere Spielkonten im Simulator: Die Seite nennt das, dessen Karten zählen */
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

  // ---- Konten mit allen Karten, die es in Global gibt, bis auf einzelne
  const S = require(path.join(ROOT, 'me', 'sparen.js')), nm = id => D.cards[id][0], tag = new Map(D.rel.chars.map(x => [x[0], x[1]])), heute = new Date().toISOString(), hier = Object.keys(D.cards).map(Number).filter(id => !tag.has(id) || tag.get(id) && tag.get(id) <= heute);
  const auf = async (chars, reg = 'gl') => { const x = await open({ hash: 'me/for-you', ls: { 'hfh:own': { v: 1, t: 1, chars }, 'hfhme:prefs': { reg, nr: true } } }), f = await frame(x.p, /\/me\//); await f.waitForSelector('#ccBest [data-cc=boss]', { timeout: 30000 }); return Object.assign(x, { f, text: (await f.locator('#ccBest').innerText()).replace(/\s+/g, ' ') }); };
  const hin = async x => { await x.f.click('#ccBest [data-cc=boss]'); const cc = await frame(x.p, /\/cc\//); await cc.waitForFunction(() => { try { const S = HFH.ccApi().S; return !sessionStorage.getItem('hfh:scan:handoff') && S.teams[S.cur].hub; } catch (e) { return false; } }, null, { timeout: 60000 }); return cc; };
  const leute = t => [...new Set([...t.s, ...t.e, t.li, ...t.bank].filter(Boolean))];
  for (const [reg, alle] of [['gl', hier], ['jp', Object.keys(D.cards).map(Number)]]) {
    const x = await auf(alle, reg), wo = await x.f.evaluate(() => document.querySelector('#ccBest [data-boss][aria-pressed=true]').dataset.boss), T = D.cc.teams.find(t => t.q === `b_${reg === 'jp' ? 'jp' : 'g'}_${wo}`);
    ok(/^100% of the strongest team/.test(x.text) && /You own every card of this team/.test(x.text) && /Serve trick: on/.test(x.text) === !!T.t.cd, `${reg === 'jp' ? 'Japan' : 'Global'}, alle ${alle.length} Karten: 100 %, gezeigt wird das Team gegen ${wo}${reg === 'jp' ? '' : ' (Boss dieser Woche)'}`);
    const cc = await hin(x), [ist, wie, opp, woche] = await cc.evaluate(k => { const A = HFH.ccApi(), t = q => q && [q.id, q.skill, q.memory, q.pot && [q.pot.set4, q.pot.set2, q.pot.buff]], alles = T => JSON.stringify([[1, 2, 3, 4, 5, 6].map(i => t(T.slots[i])), t(T.libero), T.bench.filter(Boolean).map(t), T.liberoFor, T.subs, T.coach && [T.coach.id, T.coach.level, T.coach.target, T.coach.pas], T.opening, T.attackRest, T.blockLead || null, !!T.concedeFirst, T.finisher || null, T.finisher ? T.finishPoint : null, T.priority, T.attackPolicy, T.setterSlot]), F = A.fixedTeam(k); A.migrateTeam(F); return [alles(A.S.team), alles(F), A.S.teams[A.S.cur].opp, A.ccWeekBoss().spec]; }, T.q);
    ok(ist === wie && ist.length > 900 && opp[0] === wo && (reg === 'jp' || opp === woche), `es öffnet sich genau so, wie es im CC-Simulator unter „Beste Teams" steht, gegen ${opp}` + (ist === wie ? '' : `\n   ist  ${ist}\n   soll ${wie}`)); ok(!x.err.length, 'keine JavaScript-Fehler ' + x.err.join(' | ')); await x.c.close(); }
  // Alle Karten eingetragen, auch die nur aus Japan. Bis 24.12.2026 stand hier in Global 161 % und auf der Startseite fast das Doppelte vom besten Global-Team
  { const alle = Object.keys(D.cards).map(Number), nur = alle.filter(id => !hier.includes(id)), x = await auf(alle), wort = async s => ((await x.f.locator(`#pg-${s} .jpnur`).innerText({ timeout: 15000 }).catch(() => '')) || '').replace(/\s+/g, ' '), text = await wort('for-you'), falsch = [];
    ok(/^100% of the strongest team/.test(x.text) && text.startsWith(`${nur.length} of your cards are only out in Japan so far: `) && nur.some(id => text.includes(nm(id))) && !hier.some(id => text.includes(nm(id) + ',')), `Global mit allen ${alle.length} Karten: 100 %, und dabei steht „${text.slice(0, 120)}“`);
    for (const s of ['banners', 'save']) { await x.p.evaluate(h => { location.hash = h; }, '#me/' + s); if (await wort(s) !== text) falsch.push(s); } ok(!falsch.length, `„Banner-Wert“ und „Worauf sparen?“ sagen dasselbe ${falsch.join(', ')}`);
    await x.f.click('#pg-save .jpnur [data-reg=jp]'); await x.f.waitForSelector('#pg-save [data-reg=jp].on', { timeout: 15000 }); ok(!await x.f.locator('#pg-save .jpnur').count() && await x.f.evaluate(() => JSON.parse(localStorage.getItem('hfhme:prefs')).reg) === 'jp', '„I play on Japan“ stellt um, dann ist der Hinweis weg'); ok(!x.err.length, 'keine JavaScript-Fehler ' + x.err.join(' | ')); await x.c.close();
    const eine = await auf([...hier, nur[0]]), e = (await eine.f.locator('#pg-for-you .jpnur').innerText()).replace(/\s+/g, ' '); ok(e.startsWith(`${nm(nur[0])} is only out in Japan so far.`), `eine einzelne Karte: „${e.slice(0, 80)}“`); await eine.c.close();
    const keine = await auf(hier); ok(!await keine.f.locator('.jpnur').count(), 'nur Global-Karten: kein Hinweis'); await keine.c.close(); }
  // Der Libero der Bestteams und ein paar SP- und UR-Karten fehlen, so dass gegen Power mindestens zwei Ersatzspieler auf dem Feld stehen: Sie bringen ihre eigene Ausrüstung mit
  { const P = D.cc.teams.find(t => t.q === 'b_g_p'), teuer = hier.filter(id => id !== P.li && id !== P.m && /SP|UR/.test(D.cards[id][1])); let w = 5, O, u, t, weg; const zuf = n => (w = (w * 48271) % 2147483647) % n;
    for (let i = 0; i < 400 && !(t && (t.ers || []).length > 1 && t.ers.some(e => e[0] === P.li && e[1])); i++) { weg = [P.li, ...Array.from({ length: 3 + i % 8 }, () => teuer[zuf(teuer.length)])]; O = hier.filter(id => !weg.includes(id)); u = S.overview(D, 'gl', new Set(O)).cc; t = u.best.boss.p; }
    const x = await auf(O);
    await x.f.click('#ccBest [data-boss=p]'); const text = (await x.f.locator('#ccBest').innerText()).replace(/\s+/g, ' '), zu = new Map(t.ers.map(e => [e[0], e[1]]));
    ok(zu.size > 0 && [...zu].every(([a, z]) => text.includes(z ? `${nm(z)} for ${nm(a)} (costs` : `nobody for ${nm(a)}`)) && text.includes(`${Math.round(u.base * 10) / 10}%`) && /vs Power in the CC simulator/.test(text), `ohne ${[...new Set(weg)].map(nm).join(', ')}: ${u.base.toFixed(1)} %, und die Seite sagt, wer dafür spielt (${[...zu].map(([a, z]) => (z ? nm(z) : 'niemand') + ' für ' + nm(a)).join(', ')})`);
    // Peak genauso, in Punkten Siegquote
    const U = S.overview(D, 'gl', new Set(O)); for (const [k, wort] of [['def', 'holds'], ['atk', 'wins']]) { const q = U[k].best, box = (await x.f.locator('#pg-for-you .box', { hasText: wort }).first().innerText()).replace(/\s+/g, ' '), zahl = v => Math.round(v * 10) / 10;
      ok(q.ers.length > 0 && q.ers.every(([a, z, f]) => box.includes((z ? `${nm(z)} for ${nm(a)}` : `nobody for ${nm(a)}`) + (100 - 100 * f >= 0.5 ? ` (costs about ${Math.round(100 - 100 * f)}%` : ' (costs next to nothing'))) && box.includes(`${zahl(q.sc)}% ${wort}`), `Peak, ${k === 'def' ? 'Abwehr' : 'Angriff'}: ${zahl(q.sc)} %, ${q.ers.map(([a, z]) => (z ? nm(z) : 'niemand') + ' für ' + nm(a)).join(', ')}`); }
    const ges = x.f.locator('#pg-for-you .box.hi', { has: x.f.locator(`.li img[src*="/${u.gains[0].id}.webp"]`) }).first(), html = await ges.count() ? await ges.innerHTML() : '', o = Object.keys(u.gains[0].r.boss).reduce((a, b) => u.gains[0].r.boss[b].v - u.best.boss[b].v > u.gains[0].r.boss[a].v - u.best.boss[a].v ? b : a), G = leute(u.gains[0].r.boss[o]);
    ok(!O.includes(u.gains[0].id) && G.length > 9 && G.every(id => html.includes(`/head/${id}.webp`)) && /Also in the team/.test(html), `„Diese Karte bringt dir am meisten" nennt ${nm(u.gains[0].id)} (+${u.gains[0].d.toFixed(1)} %), die Bank steht dabei`);
    const cc = await hin(x), r = await cc.evaluate(() => { const S = HFH.ccApi().S, T = S.team, L = [...Object.values(T.slots), T.libero, ...T.bench].filter(Boolean); return { opp: S.teams[S.cur].opp, li: T.libero.id, ids: L.map(q => q.id), ohne: L.filter(q => !q.pot || !q.memory).map(q => q.id), rein: T.subs.map(u => u.in), cd: !!T.concedeFirst, hinweis: (document.querySelector('.scan-est') || {}).innerText || '' }; });
    ok(r.opp === 'power' && r.li === t.li && r.li !== P.li && r.ids.slice().sort().join() === leute(t).sort().join() && r.ids.concat(r.rein).every(id => O.includes(id)) && r.cd === !!t.tak.cd && !r.hinweis, `im CC-Simulator steht dasselbe Team gegen Power, mit ${nm(r.li)} als Libero, nur aus eigenen Karten`);
    ok(!r.ohne.some(id => /SP|UR|SSR/.test(D.cards[id][1])), `jeder Ersatz ab SSR bringt Potentials und Memory mit${r.ohne.length ? ' (ohne: ' + r.ohne.map(nm).join(', ') + ')' : ''}`); ok(!x.err.length, 'keine JavaScript-Fehler ' + x.err.join(' | ')); await x.c.close(); }
  // Peak: Bringt keine Karte allein etwas, aber zwei zusammen, stehen sie da, dieselben wie auf der Startseite
  { const T = D.peak.ersatz.teams.filter(t => t.v > 0 && !t.n).sort((a, b) => b.v - a.v), paare = T.slice(0, 4).flatMap(t => { const l = [...new Set([...t.s, t.li, ...t.b].filter(Boolean))]; return l.flatMap((a, i) => l.slice(i + 1).map(b => [a, b])); }); let O, U, k;
    for (const w of paare) { O = hier.filter(id => !w.includes(id)); U = S.overview(D, 'gl', new Set(O)); k = ['def', 'atk'].find(k => !U[k].gains.length && U[k].near.length); if (k) break; }
    if (!k) ok(false, 'kein Konto gefunden, dem in Peak zwei Karten nur zusammen etwas bringen'); else { const x = await auf(O), q = U[k].near[0], box = x.f.locator('#pg-for-you .box', { hasText: 'Two cards together' }).filter({ hasText: 'Two together do' }), sum = box.locator('summary').first(); await sum.click(); const text = (await box.first().innerText()).replace(/\s+/g, ' '), zahl = v => Math.round(v * 10) / 10;
      ok(await box.count() === 1 && U[k].near.every(r => text.includes(r.miss.map(nm).join(' + '))) && text.includes(`${zahl(q.sc)}% +${zahl(q.sc - U[k].base)}%`), `Peak, zwei Karten zusammen: „${text.slice(0, 190)}“`); ok(!x.err.length, 'keine JavaScript-Fehler ' + x.err.join(' | ')); await x.c.close(); } }
  // Ein Team ohne Reiter im Simulator (aus = seine eigene Ausrüstung): Wer dort einspringt und nirgends eine eigene hat, trägt die Memory der Karte, die fehlt. Bis 24.12.2026 spielte er ohne
  { const eigen = new Set(D.cc.gl.map(x => x[0]).concat(D.cc.teams.filter(t => t.v === 100).flatMap(t => [...t.s, ...t.b, t.li]))); let w = 5, O, o, t, e; const zuf = n => (w = (w * 48271) % 2147483647) % n;
    for (let i = 0; i < 900 && !e; i++) { O = hier.filter(id => /^(N|R)$/.test(D.cards[id][1]) || zuf(100) < 60); const b = S.overview(D, 'gl', new Set(O)).cc.best.boss; for (o of 'rqpb') { t = b[o]; e = !t.q && t.aus && t.ers.find(([weg, da]) => da && !t.aus[da] && !eigen.has(da) && D.cards[da][2] === D.cards[weg][2] && (t.aus[weg] || [])[0]); if (e) break; } }
    if (!e) ok(false, 'kein Konto gefunden, in dem ein Ersatz die Memory der fehlenden Karte übernimmt'); else { const x = await auf(O); await x.f.click(`#ccBest [data-boss=${o}]`); const cc = await hin(x), m = await cc.evaluate(id => { const T = HFH.ccApi().S.team, q = [...Object.values(T.slots), T.libero, ...T.bench].find(q => q && q.id === id); return q && q.memory && [q.memory.id, q.memory.lv]; }, e[1]);
      ok(m && m[0] === t.aus[e[0]][0] && m[1] === 5, `Team ohne eigenen Reiter: ${nm(e[1])} spielt für ${nm(e[0])} und trägt dessen Memory (${m})`); await x.c.close(); } }

  // ---- Nur fünf der sechs Starter eines Teams, und auch N und R zählen nicht als vorhanden: Es geht noch keins, das nächste lässt sich trotzdem öffnen
  const R = D.cc.gl.filter(x => x[5].includes(x[0]) && x[5].every(Boolean)).sort((a, b) => b[2] - a[2])[0], miss = R[5].find(id => /SP|UR|SSR/.test(D.cards[id][1])), own = R[5].filter(id => id !== miss);
  const { p, err } = await open({ hash: 'me/for-you', ls: { 'hfh:own': { v: 1, t: 1, chars: own }, 'hfhme:prefs': { reg: 'gl', nr: false } } }), f = await frame(p, /\/me\//); await f.waitForSelector('#pg-for-you .team');
  const stand = () => f.evaluate(() => { const m = (JSON.parse(localStorage.getItem('hfh-cc-sim-v1:profiles') || '{}') || {}).mine || {}; return { own: JSON.parse(localStorage.getItem('hfh:own')).chars, konto: ((m.own || {}).chars || []).concat(Object.keys(m.roster || {}).map(Number)), text: document.querySelector('#nrChk').closest('.row').innerText }; }), vor = await stand();
  const btn = f.locator('#pg-for-you [data-cc^=close]').first(); ok(await btn.count() === 1, 'noch kein Team: Das nächste lässt sich trotzdem im Simulator öffnen'); await btn.click();
  const cc = await frame(p, /\/cc\//); await cc.waitForFunction(() => { try { const A = HFH.ccApi(); return A.S.team && !sessionStorage.getItem('hfh:scan:handoff') && A.S.result && !A.S.running; } catch (e) { return false; } }, null, { timeout: 60000 }).catch(() => {});
  await cc.waitForSelector('.scan-est', { timeout: 60000 }).catch(() => {});   // was fehlt, steht erst da, wenn auch das Verbessern fertig ist
  const st = await cc.evaluate(() => { const A = HFH.ccApi(), S = A.S, T = S.team, on = [1, 2, 3, 4, 5, 6].map(i => T.slots[i]).filter(Boolean); return { prof: S.prof, name: S.teams[S.cur].name, n: on.length, mem: on.filter(q => q.memory && q.memory.id).length, pot: on.filter(q => q.pot).length, coach: !!(T.coach && T.coach.id), subs: T.subs.length, avg: S.result && S.result.avg, hinweis: ((document.querySelector('.scan-est') || {}).innerText || '').replace(/\s+/g, ' ').slice(0, 80) }; });
  ok(st.prof === 'mine' && st.n === 6 && st.mem === 6 && st.pot === 6 && st.coach && st.subs > 0 && st.avg > 5e7 && /^You don’t have yet: \S/i.test(st.hinweis), 'es kommt ganz an, ist schon gespielt, und der Simulator sagt, was fehlt ' + JSON.stringify(st));
  await p.evaluate(() => { location.hash = '#me/for-you'; }); await p.waitForTimeout(1200); await p.reload(); const f2 = await frame(p, /\/me\//); await f2.waitForSelector('#pg-for-you .team');
  const nach = await f2.evaluate(() => { const m = (JSON.parse(localStorage.getItem('hfh-cc-sim-v1:profiles') || '{}') || {}).mine || {}; return { own: JSON.parse(localStorage.getItem('hfh:own')).chars, konto: ((m.own || {}).chars || []).concat(Object.keys(m.roster || {}).map(Number)), text: document.querySelector('#nrChk').closest('.row').innerText }; });
  ok(nach.own.join() === vor.own.join() && !nach.konto.includes(miss) && nach.text === vor.text, `danach gilt ${D.cards[miss][0]} weiter als fehlend, die Zahl der Karten bleibt (${nach.text.replace(/\s+/g, ' ').slice(0, 90)})`);
  ok(!err.length, 'keine JavaScript-Fehler ' + err.join(' | '));

  // Ein neuer Spieler: 22 Karten, in jedem gemessenen Team fehlen mehr als drei. Eine 23. Karte steht nur in „Mein Account" des Simulators. Zwei weitere sind abgewählt,
  // eine dort und eine auf „Meine Karten": Ihre Werte stehen noch im Kader, als vorhanden zählen sie trotzdem nicht
  const NEU = [5903, 2705, 1105, 1507, 1204, 1110, 1216, 1112, 1533, 1246, 1234, 1309, 1304, 1207, 1512, 1341, 1302, 1135, 2203, 3202, 1106, 2702];
  { const nurCC = 1101, dort = 5104, hier = 1503, prof = { mine: { roster: Object.fromEntries([nurCC, dort, hier].map(id => [id, { id, lv: 80 }])), teams: [], own: { chars: [nurCC, hier], mems: {}, off: [dort] } } };
    const { c, p, err } = await open({ hash: 'me/for-you', ls: { 'hfh:own': { v: 1, t: 1, chars: NEU, off: [hier] }, 'hfh-cc-sim-v1:profiles': prof } }), f = await frame(p, /\/me\//); await f.waitForSelector('#ccBest .team');
    const quelle = await f.evaluate(() => document.querySelector('#nrChk').closest('.row').innerText.replace(/\s+/g, ' ')); ok(/\b23 cards · edit$/.test(quelle.trim()), `abgewählte Karten zählen nicht, egal wo sie abgewählt sind: ${quelle.slice(0, 120)}`);
    ok(await f.locator('#pg-for-you .box.hi [data-go="#me/save"]').count() === 1, 'der Kasten „Worauf sparen?“ steht da: Die Rechnung mit den eigenen Karten läuft durch');
    const knopf = f.locator('#ccBest [data-quick]'), fehlt = await f.evaluate(() => (document.querySelector('#ccBest').innerText.match(/ for .+? \((costs|next)/g) || []).length);
    ok(await knopf.count() === 1 && await knopf.evaluate(b => b.classList.contains('pri')) && await f.locator('#ccBest [data-cc=boss]:not(.pri)').count() === 1, `fehlen mehr als drei Karten (${fehlt}), ist die Suche nach einem besseren Team der große Knopf und das geschätzte Team der kleine`);
    await knopf.click(); const cc = await frame(p, /\/cc\//); ok(await cc.waitForFunction(() => document.querySelector('#qtDlg .progress'), null, { timeout: 40000 }).then(() => 1, () => 0) && await p.evaluate(() => location.hash === '#cc/lineup'), 'er führt in den CC-Simulator, und dort läuft die Suche schon');
    const own = await cc.evaluate(() => { const A = HFH.ccApi(); return [...A.ownIds(A.S.profiles.mine)].sort((x, y) => x - y); }); ok(own.join() === NEU.concat(nurCC).sort((x, y) => x - y).join(), `mit den ${own.length} eigenen Karten, N und R stehen nicht als markiert da, die abgewählten auch nicht`); if (err.length) ok(false, 'JavaScript-Fehler ' + err); await c.close(); }
  // Geht gar kein gemessenes Team auf, auch nicht mit Ersatz, sagt die Seite, warum: zu wenige Spieler, oder kein Libero. Der große Knopf führt zum nächsten Schritt
  for (const [chars, was, knopf, text] of [[NEU.filter(id => D.cards[id][2] !== 'Li').slice(0, 5), 'erst fünf Karten', '[data-go="#scan/account"]', /So far you have added 5\./], [NEU.filter(id => D.cards[id][2] !== 'Li'), 'kein Libero', '[data-quick]', /In about 20 seconds/]]) {
    const { c, p, err } = await open({ hash: 'me/for-you', ls: { 'hfh:own': { v: 1, t: 1, chars }, 'hfhme:prefs': { reg: 'gl', nr: false } } }), f = await frame(p, /\/me\//); await f.waitForSelector('#pg-for-you .box.need');
    const box = f.locator('#pg-for-you .box.need'), b = box.locator('.btn.pri'); ok(await b.count() === 1 && await box.locator(knopf + '.pri').count() === 1 && text.test((await box.innerText()).replace(/\s+/g, ' ')) && await f.locator('#pg-for-you [data-cc^=close]').count() > 0, `${was}: ein großer Knopf (${await b.innerText()}), darunter die Teams, die am nächsten dran sind`); if (err.length) ok(false, 'JavaScript-Fehler ' + err); await c.close(); }
  // Fehlt keine Karte, ist das gemessene Team die Antwort. Die Suche bleibt, aber klein daneben
  { const x = await auf([...new Set(R[5].concat(R[6], R[7], R[10] || []))].filter(Boolean).concat(hier)); ok(await x.f.locator('#ccBest [data-cc=boss].pri').count() === 1 && await x.f.locator('#ccBest [data-quick]:not(.pri)').count() === 1, 'fehlt keine Karte, steht das gemessene Team vorn, die Suche ist der kleine Knopf daneben'); await x.c.close(); }
  // Zwei Spielkonten im Simulator: Die Seite sagt, wessen Karten zählen
  { const prof = l => ({ roster: {}, teams: [], own: { chars: l, mems: {}, off: [] } }), { c, p } = await open({ hash: 'me/for-you', ls: { 'hfh-cc-sim-v1:profiles': { mine: prof(NEU) }, 'hfh-cc-sim-v1:accounts': { cur: 'a2', list: [{ id: 'a1', name: '' }, { id: 'a2', name: 'Zweit<b>konto' }], data: { a1: prof([1101]) } } } }), f = await frame(p, /\/me\//); await f.waitForSelector('#ccBest .team');
    const t = (await f.evaluate(() => document.querySelector('#nrChk').closest('.row').innerText)).replace(/\s+/g, ' '); ok(/22 cards · account “Zweit<b>konto” · edit/.test(t), 'bei zwei Spielkonten steht da, wessen Karten zählen: ' + t.slice(-60)); await c.close(); }

  await b.close(); server.close(); console.log(bad ? `${bad} Fehler` : 'Alles ok'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('ABBRUCH', e); process.exit(1); });
