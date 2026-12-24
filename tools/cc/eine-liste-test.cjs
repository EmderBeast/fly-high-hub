#!/usr/bin/env node
/* „Meine Karten“ und „Mein Account“ im CC-Simulator sind eine Liste (24.12.2026). node tools/cc/eine-liste-test.cjs [hub-root]   (braucht playwright, rund 40 s)
   Anlass: Wer auf „Meine Karten“ 22 Karten antippte und dann im Simulator auf „Bestes Team“ drückte, las dort, der Simulator kenne keine Karte. Und was jemand im einen
   abwählte, zählte im anderen weiter.
   Geprüft wird in der Hülle, mit dem echten Simulator (wiki/lib/besitz.js, cc/scantake.js, aiMark, accountImport und switchAccount in ui.js):
   - im Hub markiert zählt im Simulator, ohne einen Knopf zu drücken, und umgekehrt. Abwählen auch. Es gilt immer die letzte Wahl
   - Startseite, Spielerseite, „Für dich“, „Welche SP soll ich nehmen?“, „Meine Karten“ und der Simulator zählen dieselben Karten
   - zwei Spielkonten mischen sich nicht: Beim Wechsel im Simulator zeigt der Hub die Karten des neuen, und zurück ist alles wie davor. Auch eine Liste von früher landet beim richtigen
   - das geteilte Konto von jemand anderem verändert deine Liste nicht, und deine Liste nicht seins. Ein Team aus dem Hub kommt in deinen Account, nicht in seinen
   - ein Konto aus dem Spiel ersetzt die Liste; wer im Simulator eingestellt ist, aber nicht im Konto steht, zählt nirgends
   - „In den CC-Simulator übernehmen“: danach zählen dort genau diese Karten
   - ein zweites Fenster im Hintergrund speichert nichts, das erste wird also nicht gefragt, welcher Stand gelten soll */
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
const l = a => [...a].map(Number).sort((x, y) => x - y).join(), ohne = (a, ...x) => a.filter(id => !x.includes(id));
const A1 = [5903, 2705, 1105, 1507, 1204, 1110, 1216, 1112], A2 = [1101, 1302, 1135], P = 'hfh-cc-sim-v1:profiles', K = 'hfh-cc-sim-v1:accounts';
const konto = (chars, off = [], roster = []) => ({ teams: [], roster: Object.fromEntries(roster.map(id => [id, { id, lv: 77, skill: { S1: 3, S2: 3, S3: 1, S4: 3 } }])), own: { chars, mems: {}, off } });

(async () => {
  await new Promise(done => server.listen(0, '127.0.0.1', done)); const BASE = `http://127.0.0.1:${server.address().port}`, b = await chromium.launch();
  const kontext = async (ls = {}) => {
    const c = await b.newContext({ viewport: { width: 1280, height: 800 }, locale: 'en-US', timezoneId: 'Europe/Berlin', serviceWorkers: 'block' }); await c.route(u => u.hostname !== '127.0.0.1' && /^https?:/.test(u.protocol), r => r.abort());
    c.setDefaultTimeout(40000); const start = Object.assign({ 'hfh:lang': 'en', 'hfh-cc-sim-v1:tutOff': true }, ls); c.fehler = [];
    const p = await c.newPage(); await p.goto(BASE + '/404.html'); await p.evaluate(o => { for (const k in o) localStorage.setItem(k, typeof o[k] === 'string' ? o[k] : JSON.stringify(o[k])); }, start); await p.close(); return c; };
  const auf = async (c, hash) => { const p = await c.newPage(); p.on('pageerror', e => c.fehler.push(e.message)); await p.goto(`${BASE}/index.html#${hash}`); return p; };
  const rahmen = async (p, re) => { for (let i = 0; i < 400; i++) { const f = p.frames().find(f => re.test(f.url())); if (f) return f; await p.waitForTimeout(50); } throw new Error('Rahmen fehlt: ' + re); };
  // Zu einer Seite des Hubs gehen, wie über das Menü
  const geh = async (p, hash) => { await p.evaluate(h => { location.hash = h; }, hash); };
  const sim = async p => { const f = await rahmen(p, /\/cc\//); await f.waitForFunction(() => window.HFH && HFH.ccApi && HFH.ccApi().S.accounts && document.querySelector('#court *') && document.documentElement.getClientRects().length); await p.waitForTimeout(700); return f; };
  const imSim = f => f.evaluate(() => { const o = HFH.ccApi().S.profiles.mine.own || {}; return { chars: o.chars || [], off: o.off || [] }; }), hub = p => p.evaluate(() => { const o = JSON.parse(localStorage.getItem('hfh:own') || 'null'); return o && { chars: o.chars, off: o.off || [], acc: o.acc }; });
  // Was die Seiten des Hubs als vorhanden zählen: ihre gemeinsame Antwort, frisch aus dem Speicher
  const alle = async p => { const f = await rahmen(p, /\/(scan|me)\//); return f.evaluate(() => [...HFHBesitz.liste().alle]); };
  // Eine Karte im Inventar des Simulators antippen, wie jemand es tut
  const tippe = async (p, f, id) => { const s = `[data-aic="${id}"] > .pcard`; await geh(p, 'cc/inventory'); await f.waitForSelector('#ivTab-chars'); await f.evaluate(() => document.querySelector('#ivTab-chars').click()); await f.waitForSelector(s, { state: 'attached' }); await f.evaluate(q => document.querySelector(q).click(), s); await p.waitForTimeout(150); };

  const teile = [
    // 1) Hub -> Simulator -> Hub, immer die letzte Wahl
    async () => {
      const c = await kontext({ 'hfh:own': { v: 1, t: 1, chars: A1 } }), p = await auf(c, 'cc/lineup'), f = await sim(p); let s = await imSim(f);
      ok(l(s.chars) === l(A1), `auf „Meine Karten“ markiert zählt im Simulator, ohne dort etwas zu drücken (${s.chars.length} von ${A1.length})`); ok(/8 cards added/.test(await f.evaluate(() => (document.querySelector('.toast, #toast, #toasts') || document.body).innerText)), 'und er sagt es');
      await geh(p, 'scan/account'); const g = await rahmen(p, /\/scan\//); await g.waitForSelector('#accGrid [data-id]', { state: 'attached' }); const tipp = id => g.evaluate(i => document.querySelector(`#accGrid [data-id="${i}"]`).click(), id);
      await tipp(1101); await tipp(5903); await geh(p, 'cc/lineup'); await p.waitForTimeout(900); s = await imSim(f); ok(l(s.chars) === l(ohne(A1, 5903).concat(1101)) && l(s.off) === '5903', `eine dazu, eine weg: Beides gilt, sobald der Simulator wieder zu sehen ist (${l(s.chars)} | weg ${l(s.off)})`);
      // umgekehrt: im Inventar
      await tippe(p, f, 1101); await tippe(p, f, 5903); await tippe(p, f, 1302); s = await imSim(f); let h = await hub(p); ok(l(s.chars) === l(A1.concat(1302)) && l(h.chars) === l(A1.concat(1302)) && l(h.off) === '1101', `im Inventar des Simulators abgewählt, wieder gewählt und neu gewählt: steht sofort auch in „Meine Karten“ (${l(h.chars)} | weg ${l(h.off)})`);
      await geh(p, 'scan/account'); await p.waitForTimeout(300); const an = await g.evaluate(() => [...document.querySelectorAll('#accGrid [data-id][aria-pressed=true]')].map(x => x.dataset.id)); ok(l(an) === l(A1.concat(1302)) && await g.evaluate(() => document.querySelector('#accMore').hidden), 'und dort sind genau diese markiert, ohne Rest, den nur der Simulator kennt');
      await tipp(1101); await geh(p, 'cc/lineup'); await p.waitForTimeout(900); s = await imSim(f); ok(s.chars.includes(1101) && !s.off.includes(1101), 'die letzte Wahl gilt: im Simulator abgewählt, danach im Hub angetippt, zählt überall'); ok(l(await alle(p)) === l(s.chars), 'der Hub und der Simulator zählen dasselbe');
      // Neu laden ändert nichts mehr
      const vor = await hub(p); await p.reload(); const f2 = await sim(p); ok(l((await imSim(f2)).chars) === l(s.chars) && JSON.stringify(await hub(p)) === JSON.stringify(vor), 'nach dem Neuladen steht alles genauso da'); ok(!c.fehler.length, 'keine JavaScript-Fehler ' + c.fehler.join(' | ')); await c.close();
    },

    // 2) Alle Seiten zählen dieselben Karten: markiert, nur im Simulator, hier abgewählt, dort abgewählt
    async () => {
      const chars = A1.concat(1533, 1246, 1234), nurSim = 1309, hier = 1304, dort = 1207, c = await kontext({ 'hfh:own': { v: 1, t: 1, chars, off: [hier] }, [P]: { mine: konto([nurSim, hier], [dort], [nurSim, hier, dort]) }, 'hfhme:prefs': { reg: 'gl', nr: false } }), soll = chars.length + 1;
      const p = await auf(c, 'me/for-you'), f = await rahmen(p, /\/me\//); await f.waitForFunction(() => /\d+ cards/.test((document.querySelector('#nrChk') || { closest: () => ({ innerText: '' }) }).closest('.row').innerText)); const n1 = +(await f.evaluate(() => document.querySelector('#nrChk').closest('.row').innerText)).match(/(\d+) cards/)[1];
      await geh(p, 'scan/account'); const g = await rahmen(p, /\/scan\//); await g.waitForSelector('#accGrid [data-id]', { state: 'attached' }); await p.waitForTimeout(300); const n2 = await g.evaluate(() => +document.querySelector('#ownN').textContent + +((document.querySelector('#accMore').innerText.match(/knows (\d+) more/) || [0, 0])[1]));
      await geh(p, 'wiki'); const w = await rahmen(p, /\/wiki\//); await w.waitForFunction(() => window.HFHBesitz); const n3 = await w.evaluate(() => HFHBesitz.liste().alle.size), da = []; for (const id of [5903, nurSim, hier, dort]) { await geh(p, 'wiki/player-' + id); await w.waitForFunction(i => document.querySelector('.wk-st .st-own') && location.hash.includes(String(i)), id).catch(() => {}); await p.waitForTimeout(400); da.push(await w.evaluate(() => { const e = document.querySelector('.wk-st .st-own'); return e ? /✓/.test(e.textContent) + '' : 'fehlt'; })); }
      ok(n1 === soll && n2 === soll && n3 === soll, `„Für dich“ zählt ${n1}, „Meine Karten“ ${n2}, die Startseite ${n3} von ${soll}`); ok(da.join() === 'true,true,false,false', `die Spielerseiten auch: markiert, nur im Simulator, hier abgewählt, dort abgewählt = ${da}`);
      await geh(p, 'cc/lineup'); const s = await sim(p), x = await imSim(s); ok(x.chars.length === soll && l(x.off) === l([hier, dort]), `und der Simulator ${x.chars.length}`); await c.close();
    },

    // 3) Zwei Spielkonten
    async () => {
      const c = await kontext({ 'hfh:own': { v: 1, t: 1, chars: A1.concat(1533), off: [], acc: 'a1' }, [P]: { mine: konto(A1) }, [K]: { cur: 'a1', list: [{ id: 'a1', name: '' }, { id: 'a2', name: 'Zweitkonto' }], data: { a2: konto(A2, [1246], [1246, 1234]) } } });
      const p = await auf(c, 'cc/lineup'), f = await sim(p); await f.evaluate(() => HFH.ccApi().switchAccount('a2')); await p.waitForTimeout(400); let h = await hub(p), s = await imSim(f);
      ok(l(h.chars) === l(A2) && l(h.off) === '1246' && h.acc === 'a2', `Wechsel im Simulator: Der Hub zeigt die Karten von „Zweitkonto“ (${l(h.chars)} | weg ${l(h.off)})`); ok(!s.chars.some(id => A1.includes(id)), 'keine Karte des ersten Kontos ist mitgekommen');
      await geh(p, 'scan/account'); const g = await rahmen(p, /\/scan\//); await g.waitForSelector('#accGrid [data-id]', { state: 'attached' }); await p.waitForTimeout(300); ok(/“Zweitkonto”/.test(await g.innerText('#accWho')), '„Meine Karten“ sagt, wessen Karten das sind'); ok(l(await alle(p)) === l(A2.concat(1234)), 'wer dort nur eingestellt ist, zählt auch, wer abgewählt ist, nicht'); await g.evaluate(() => document.querySelector('#accGrid [data-id="1512"]').click());
      await geh(p, 'cc/lineup'); await p.waitForTimeout(900); s = await imSim(f); ok(s.chars.includes(1512), 'eine dort markierte Karte kommt in „Zweitkonto“'); await f.evaluate(() => HFH.ccApi().switchAccount('a1')); await p.waitForTimeout(400); h = await hub(p); s = await imSim(f);
      ok(l(h.chars) === l(A1.concat(1533)) && l(s.chars) === l(A1.concat(1533)) && h.acc === 'a1' && !h.chars.includes(1512), `und zurück: alles wie davor (${l(h.chars)})`); ok(await f.evaluate(() => HFH.ccApi().S.accounts.data.a2.own.chars.includes(1512)), '„Zweitkonto“ hat seine Karten behalten'); ok(!c.fehler.length, 'keine JavaScript-Fehler ' + c.fehler.join(' | ')); await c.close();
      // Ein ganz neuer Account: leer im Hub, die Karten des ersten bleiben dort
      const d = await kontext({ 'hfh:own': { v: 1, t: 1, chars: A1 } }), q = await auf(d, 'cc/lineup'), e = await sim(q); await e.evaluate(() => { const A = HFH.ccApi(), a = A.S.accounts; a.list.push({ id: 'neu', name: 'Neu' }); a.data.neu = A.newAccountProfile(); A.saveAccounts(); A.switchAccount('neu'); }); await q.waitForTimeout(300); const leer = await hub(q); await e.evaluate(() => { const A = HFH.ccApi(); A.switchAccount(A.S.accounts.list[0].id); }); await q.waitForTimeout(300); ok(!leer.chars.length && l((await hub(q)).chars) === l(A1), `ein neuer Account fängt leer an, danach sind die ${A1.length} Karten des ersten wieder da`); await d.close();
    },

    // 4) Eine Liste von früher, ohne Angabe, zu wem sie gehört: Sie gehört zu dem Konto, das die meisten ihrer Karten hat
    async () => {
      const ls = { 'hfh:own': { v: 1, t: 1, chars: A1.concat(1533) }, [P]: { mine: konto(A2) }, [K]: { cur: 'a2', list: [{ id: 'a1', name: 'Haupt' }, { id: 'a2', name: 'Zweitkonto' }], data: { a1: konto(A1) } } };
      const c = await kontext(ls), p = await auf(c, 'cc/lineup'), f = await sim(p), h = await hub(p), s = await imSim(f), d = await f.evaluate(() => HFH.ccApi().S.accounts.data.a1.own.chars); ok(l(s.chars) === l(A2) && l(h.chars) === l(A2) && h.acc === 'a2' && l(d) === l(A1.concat(1533)), `alte Liste: Sie geht in „Haupt“ (${d.length} Karten), offen bleibt „Zweitkonto“ mit seinen ${s.chars.length}`); await c.close();
      const e = await kontext(ls), q = await auf(e, 'scan/account'), g = await rahmen(q, /\/scan\//); await g.waitForSelector('#accGrid [data-id]', { state: 'attached' }); await q.waitForTimeout(300); await g.evaluate(() => document.querySelector('#accTeam').click()); const r = await sim(q); await r.waitForFunction(() => document.querySelector('#qtDlg')).catch(() => {});
      const x = await r.evaluate(() => [HFH.ccApi().S.accounts.cur, HFH.ccApi().S.profiles.mine.own.chars, !!document.querySelector('#qtDlg')]); ok(x[0] === 'a1' && l(x[1]) === l(A1.concat(1533)) && x[2], `wer mit der alten Liste ein Team sucht, bekommt es aus genau diesen Karten: Es öffnet sich ${x[0] === 'a1' ? '„Haupt“' : x[0]} mit ${x[1].length}`); await e.close();
    },

    // 5) Das geteilte Konto von jemand anderem ist offen
    async () => {
      const wer = [2203, 3202, 1106, 2702, 1341], c = await kontext({ 'hfh:own': { v: 1, t: 1, chars: A1, off: [], acc: 'a1' }, [P]: { mine: konto(wer) }, [K]: { cur: 'c9', list: [{ id: 'a1', name: '' }, { id: 'c9', name: '🤝 Jemand', com: { post: 9, title: 'x', from: 'Jemand', prev: 'a1', t: 1 } }], data: { a1: konto(A1) } } });
      const p = await auf(c, 'cc/lineup'), f = await sim(p); ok(l((await imSim(f)).chars) === l(wer), 'es bekommt keine Karte von dir'); await tippe(p, f, 1302); ok(l((await hub(p)).chars) === l(A1), 'was jemand dort anwählt, steht nicht in deiner Liste');
      await geh(p, 'scan/account'); const g = await rahmen(p, /\/scan\//); await g.waitForSelector('#accGrid [data-id]', { state: 'attached' }); await p.waitForTimeout(300); ok(l(await alle(p)) === l(A1) && await g.evaluate(() => document.querySelector('#accMore').hidden), 'der Hub zählt deine Karten, nicht seine'); await g.evaluate(() => document.querySelector('#accGrid [data-id="1512"]').click());
      // von dort ein Team suchen: zurück in deinen Account, mit deinen Karten, die neue inbegriffen
      await g.evaluate(() => document.querySelector('#accTeam').click()); await f.waitForFunction(() => document.querySelector('#qtDlg')).catch(() => {}); const s = await f.evaluate(() => [HFH.ccApi().S.accounts.cur, HFH.ccApi().S.profiles.mine.own.chars, HFH.ccApi().S.accounts.data.c9.own.chars]);
      ok(s[0] === 'a1' && l(s[1]) === l(A1.concat(1512)), `„Bestes Team suchen“ geht erst in deinen Account zurück und kennt dort auch die eben markierte Karte (${s[0]}, ${s[1].length} Karten)`); ok(l(s[2]) === l(wer.concat(1302)), 'das geteilte Konto ist unverändert'); await c.close();
      // ein Team aus dem Hub öffnen: auch das landet bei dir
      const d = await kontext({ 'hfh:own': { v: 1, t: 1, chars: A1, off: [], acc: 'a1' }, [P]: { mine: konto(wer) }, [K]: { cur: 'c9', list: [{ id: 'a1', name: '' }, { id: 'c9', name: '🤝 Jemand', com: { post: 9, title: 'x', from: 'Jemand', prev: 'a1', t: 1 } }], data: { a1: konto(A1) } } }), q = await auf(d, 'me/for-you'), m = await rahmen(q, /\/me\//);
      await m.waitForSelector('#ccBest [data-cc=boss]'); await m.click('#ccBest [data-cc=boss]'); const e = await sim(q); await e.waitForFunction(() => { try { const S = HFH.ccApi().S; return !sessionStorage.getItem('hfh:scan:handoff') && S.teams[S.cur].hub; } catch (x) { return false; } }).catch(() => {}); ok(await e.evaluate(() => HFH.ccApi().S.accounts.cur === 'a1' && !!HFH.ccApi().S.teams[HFH.ccApi().S.cur].hub), 'ein Team von „Für dich“ öffnet sich in deinem Account'); await d.close();
    },

    // 6) Konto aus dem Spiel, und „In den CC-Simulator übernehmen“
    async () => {
      const c = await kontext({ 'hfh:own': { v: 1, t: 1, chars: A1, off: [1246], acc: 'a1' }, [P]: { mine: konto(A1, [], [5903, 1234]) } }), p = await auf(c, 'cc/lineup'), f = await sim(p), spiel = [2705, 1105, 1302, 1246, 1207, 1309];
      await f.evaluate(ids => { HFH.ccApi().accountImport({ hfhscan: 1, src: 'mitschnitt', players: ids.map(id => ({ id, lv: 70 })) }); HFH.ccApi().save(); }, spiel); let h = await hub(p), s = await imSim(f);
      ok(l(h.chars) === l(spiel) && l(s.chars) === l(spiel) && l(await alle(await (async () => { await geh(p, 'scan/account'); await rahmen(p, /\/scan\//); await p.waitForTimeout(800); return p; })())) === l(spiel), `das Konto aus dem Spiel ersetzt die Liste auf beiden Seiten (${l(h.chars)})`); ok(s.off.includes(5903) && s.off.includes(1234), 'wer im Simulator nur eingestellt ist, aber nicht im Konto steht, zählt nirgends mehr');
      const g = await rahmen(p, /\/scan\//); await g.waitForSelector('#accGrid [data-id]', { state: 'attached' }); await g.evaluate(() => { document.querySelector('#accClear').click(); for (const id of [1101, 1302]) document.querySelector(`#accGrid [data-id="${id}"]`).click(); document.querySelector('#accToCC').click(); }); await p.waitForFunction(() => location.hash === '#cc/ai-coach'); await p.waitForTimeout(1200);
      s = await imSim(f); h = await hub(p); ok(l(s.chars) === l([1101, 1302]) && l(h.chars) === l([1101, 1302]) && l(await alle(p)) === l([1101, 1302]), `„In den CC-Simulator übernehmen“: Danach zählen überall genau diese (${l(s.chars)})`); ok(!c.fehler.length, 'keine JavaScript-Fehler ' + c.fehler.join(' | ')); await c.close();
    },

    // 7) Zwei Fenster: Das zweite steht mit dem Simulator im Hintergrund
    async () => {
      const c = await kontext({ 'hfh:own': { v: 1, t: 1, chars: A1 } }), q = await auf(c, 'cc/lineup'), hinten = await sim(q), p = await auf(c, 'scan/account'), g = await rahmen(p, /\/scan\//); await g.waitForSelector('#accGrid [data-id]', { state: 'attached' });
      await q.evaluate(() => { Object.defineProperty(document, 'hasFocus', { configurable: true, value: () => false }); });   // im Test hat sonst jedes Fenster den Fokus
      const vor = await p.evaluate(k => localStorage.getItem(k), P); await g.evaluate(() => document.querySelector('#accGrid [data-id="1101"]').click()); await p.waitForTimeout(1500); ok(await p.evaluate(k => localStorage.getItem(k), P) === vor, 'solange das zweite Fenster im Hintergrund ist, speichert sein Simulator nichts');
      await geh(p, 'cc/lineup'); const f = await sim(p); ok((await imSim(f)).chars.includes(1101) && !await f.evaluate(() => !!document.querySelector('.fgbar, #fgBar, .foreign-bar') || HFH.ccApi().locked()), 'im vorderen Fenster gilt die Karte, und niemand wird gefragt, welcher Stand gelten soll');
      await q.evaluate(() => { delete document.hasFocus; }); await q.bringToFront(); await hinten.evaluate(() => dispatchEvent(new Event('focus'))).catch(() => {}); await q.waitForTimeout(2500); const f2 = await sim(q); ok((await imSim(f2)).chars.includes(1101), 'wieder vorn, hat auch das zweite Fenster die Karte'); ok(!c.fehler.length, 'keine JavaScript-Fehler ' + c.fehler.join(' | ')); await c.close();
    }
  ];
  const nur = process.argv[3] ? process.argv[3].split(',').map(Number) : null, reihe = teile.map((t, i) => [t, i]).filter(x => !nur || nur.includes(x[1] + 1));
  await Promise.all([0, 1, 2].map(async () => { while (reihe.length) { const [t, i] = reihe.shift(); await t().catch(e => ok(false, `Abschnitt ${i + 1} abgebrochen: ${String(e && e.message || e).split('\n').slice(0, 3).join(' ')}`)); } }));
  await b.close(); server.close(); console.log(bad ? `${bad} Fehler` : 'Alles ok'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('ABBRUCH', e); process.exit(1); });
