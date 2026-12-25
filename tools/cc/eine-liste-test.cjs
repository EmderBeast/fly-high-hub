#!/usr/bin/env node
/* „Meine Karten“ und „Mein Account“ im CC-Simulator sind eine Liste (24.12.2026). node tools/cc/eine-liste-test.cjs [hub-root]   (braucht playwright, rund 40 s)
   Anlass: Wer auf „Meine Karten“ 22 Karten antippte und dann im Simulator auf „Bestes Team“ drückte, las dort, der Simulator kenne keine Karte. Und was jemand im einen
   abwählte, zählte im anderen weiter.
   Geprüft wird in der Hülle, mit dem echten Simulator (wiki/lib/besitz.js, cc/scantake.js, ownIds, aiMark, accountImport und switchAccount in ui.js):
   - im Hub markiert zählt im Simulator, ohne einen Knopf zu drücken, und umgekehrt. Abwählen auch. Es gilt immer die letzte Wahl
   - den Simulator zu öffnen, ändert nichts am Gespeicherten: weder die Liste noch die Teams noch den Kader
   - Startseite, Spielerseite, „Für dich“, „Welche SP soll ich nehmen?“, „Meine Karten“ und der Simulator zählen dieselben Karten
   - zwei Spielkonten mischen sich nicht: Beim Wechsel im Simulator zeigt der Hub die Karten des neuen, und zurück ist alles wie davor. Bei einer Liste von früher, die zu keinem passt, fragt „Meine Karten“
   - das geteilte Konto von jemand anderem verändert deine Liste nicht, und deine Liste nicht seins. Ein Team aus dem Hub kommt in deinen Account, nicht in seinen
   - ein Konto aus dem Spiel ersetzt die Liste, eine Scan-Datei nimmt nur dazu
   - zwei Fenster: Der erste Klick in das andere geht nicht verloren, und niemand wird gefragt, welcher Stand gelten soll
   - im Inventar kostet ein Fehltipp keine eingestellte Karte, und „Alle Markierungen entfernen“ lässt sich zurücknehmen */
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
  // Wer im Simulator in „Mein Account“ zählt, und was im Profil selbst steht
  const imSim = f => f.evaluate(() => { const A = HFH.ccApi(), m = A.S.profiles.mine, o = m.own || {}; return { chars: [...A.ownIds(m)], marken: o.chars || [], off: o.off || [], kader: Object.keys(m.roster || {}) }; }), hub = p => p.evaluate(() => { const o = JSON.parse(localStorage.getItem('hfh:own') || 'null'); return o && { chars: o.chars, off: o.off || [], acc: o.acc }; });
  // Was die Seiten des Hubs als vorhanden zählen: ihre gemeinsame Antwort, frisch aus dem Speicher
  const alle = async p => { const f = await rahmen(p, /\/(scan|me)\//); return f.evaluate(() => [...HFHBesitz.liste().alle]); };
  // Eine Karte im Inventar des Simulators antippen, wie jemand es tut
  const tippe = async (p, f, id) => { const s = `[data-aic="${id}"] > .pcard`; await geh(p, 'cc/inventory'); await f.waitForSelector('#ivTab-chars'); await f.evaluate(() => document.querySelector('#ivTab-chars').click()); await f.waitForSelector(s, { state: 'attached' }); await f.evaluate(q => document.querySelector(q).click(), s); await p.waitForTimeout(150); };

  const karten = async p => { await geh(p, 'scan/account'); const g = await rahmen(p, /\/scan\//); await g.waitForSelector('#accGrid [data-id]', { state: 'attached' }); await p.waitForTimeout(300); return g; };
  const klick = (f, s) => f.evaluate(q => document.querySelector(q).click(), s), markiert = f => f.evaluate(() => [...document.querySelectorAll('#accGrid [data-id][aria-pressed=true]')].map(x => +x.dataset.id));
  const cc = async (p, f) => { await geh(p, 'cc/lineup'); await f.waitForFunction(() => document.documentElement.getClientRects().length); await p.waitForTimeout(400); return imSim(f); };

  const teile = [
    // 1) Hub -> Simulator -> Hub, immer die letzte Wahl
    async () => {
      const c = await kontext({ 'hfh:own': { v: 1, t: 1, chars: A1 } }), p = await auf(c, 'cc/lineup'), f = await sim(p); let s = await imSim(f);
      ok(l(s.chars) === l(A1) && !s.kader.length, `auf „Meine Karten“ markiert zählt im Simulator, ohne dort etwas zu drücken (${s.chars.length} von ${A1.length}), und legt keine Spieler mit erfundenen Werten an`);
      const g = await karten(p), tipp = id => klick(g, `#accGrid [data-id="${id}"]`); await tipp(1101); await tipp(5903); s = await cc(p, f); let h = await hub(p); ok(l(s.chars) === l(ohne(A1, 5903).concat(1101)), `eine dazu, eine weg: Beides gilt, sobald der Simulator wieder zu sehen ist (${l(s.chars)})`);
      // umgekehrt: im Inventar
      await tippe(p, f, 1101); await tippe(p, f, 5903); await tippe(p, f, 1302); s = await imSim(f); h = await hub(p); ok(l(s.chars) === l(A1.concat(1302)) && l(h.chars) === l(A1.concat(1302)) && l(h.off) === '1101', `im Inventar des Simulators abgewählt, wieder gewählt und neu gewählt: steht sofort auch in „Meine Karten“ (${l(h.chars)} | weg ${l(h.off)})`);
      await karten(p); ok(l(await markiert(g)) === l(A1.concat(1302)), 'und dort sind genau diese markiert');
      await tipp(1101); s = await cc(p, f); ok(s.chars.includes(1101), 'die letzte Wahl gilt: im Simulator abgewählt, danach im Hub angetippt, zählt überall'); ok(l(await alle(p)) === l(s.chars), 'der Hub und der Simulator zählen dasselbe');
      // Neu laden ändert nichts mehr
      const vor = await hub(p); await p.reload(); const f2 = await sim(p); ok(l((await imSim(f2)).chars) === l(s.chars) && JSON.stringify(await hub(p)) === JSON.stringify(vor), 'nach dem Neuladen steht alles genauso da'); ok(!c.fehler.length, 'keine JavaScript-Fehler ' + c.fehler.join(' | ')); await c.close();
    },

    // 2) Alle Seiten zählen dieselben Karten: markiert, nur im Simulator, hier abgewählt, dort abgewählt. Und den Simulator öffnen ändert nichts am Gespeicherten
    async () => {
      const chars = A1.concat(1533, 1246, 1234), nurSim = 1309, hier = 1304, dort = 1207, c = await kontext({ 'hfh:own': { v: 1, t: 1, chars, off: [hier] }, [P]: { mine: konto([nurSim, hier], [dort], [nurSim, hier, dort]) }, 'hfhme:prefs': { reg: 'gl', nr: false } }), soll = chars.length + 1;
      const p = await auf(c, 'me/for-you'), f = await rahmen(p, /\/me\//); await f.waitForFunction(() => /\d+ cards/.test((document.querySelector('#nrChk') || { closest: () => ({ innerText: '' }) }).closest('.row').innerText)); const n1 = +(await f.evaluate(() => document.querySelector('#nrChk').closest('.row').innerText)).match(/(\d+) cards/)[1];
      const g = await karten(p), n2 = await g.evaluate(() => +document.querySelector('#ownN').textContent), m2 = await markiert(g); ok(m2.includes(nurSim) && !m2.includes(hier) && !m2.includes(dort), '„Meine Karten“ zeigt auch die, die jemand nur im Simulator eingetragen hat');
      await geh(p, 'wiki'); const w = await rahmen(p, /\/wiki\//); await w.waitForFunction(() => window.HFHBesitz); const n3 = await w.evaluate(() => HFHBesitz.liste().alle.size), da = []; for (const id of [5903, nurSim, hier, dort]) { await geh(p, 'wiki/player-' + id); await w.waitForFunction(i => document.querySelector('.wk-st .st-own') && location.hash.includes(String(i)), id).catch(() => {}); await p.waitForTimeout(400); da.push(await w.evaluate(() => { const e = document.querySelector('.wk-st .st-own'); return e ? /✓/.test(e.textContent) + '' : 'fehlt'; })); }
      ok(n1 === soll && n2 === soll && n3 === soll, `„Für dich“ zählt ${n1}, „Meine Karten“ ${n2}, die Startseite ${n3} von ${soll}`); ok(da.join() === 'true,true,false,false', `die Spielerseiten auch: markiert, nur im Simulator, hier abgewählt, dort abgewählt = ${da}`);
      const lies = () => p.evaluate(([a, b]) => [localStorage.getItem('hfh:own'), (m => JSON.stringify([m.own.chars, m.own.off, Object.keys(m.roster || {}), m.teams.map(t => t.name)]))(JSON.parse(localStorage.getItem(a)).mine), localStorage.getItem(b)], [P, K]), vor = await lies(); await geh(p, 'cc/lineup'); const s = await sim(p), x = await imSim(s); ok(x.chars.length === soll, `und der Simulator ${x.chars.length}`);
      await p.waitForTimeout(2500); const nach = await lies(); ok(nach[0] === vor[0] && JSON.parse(nach[1]).slice(0, 3).join('|') === JSON.parse(vor[1]).slice(0, 3).join('|'), 'den Simulator zu öffnen, ändert weder die Liste noch die Markierungen noch den Kader'); await c.close();
      // Ein fertiges Team ist nach dem Öffnen nicht „veraltet“: Die Liste gilt schon in der ersten Rechnung
      const d = await kontext({ 'hfh:own': { v: 1, t: 1, chars } }), q = await auf(d, 'cc/lineup'); let e = await sim(q); await e.evaluate(ids => { const A = HFH.ccApi(), T = A.emptyTeam(); [1, 2, 3, 4, 5, 6].forEach((k, i) => { T.slots[k] = A.PL(ids[i]); }); A.migrateTeam(T); A.S.teams[A.S.cur].team = A.S.team = T; A.save(); }, A1); await q.reload(); e = await sim(q);
      await e.waitForFunction(() => HFH.ccApi().S.result && !HFH.ccApi().S.running); const bonds = () => e.evaluate(() => HFH.ccApi().isStale()), gleich = await bonds(); await q.waitForTimeout(1500); ok(!gleich && !await bonds(), 'die erste Simulation nach dem Öffnen gilt, niemand liest „Die Aufstellung hat sich geändert“'); await d.close();
    },

    // 3) Zwei Spielkonten
    async () => {
      const c = await kontext({ 'hfh:own': { v: 1, t: 1, chars: A1.concat(1533), off: [], acc: 'a1' }, [P]: { mine: konto(A1) }, [K]: { cur: 'a1', list: [{ id: 'a1', name: '' }, { id: 'a2', name: 'Zweitkonto' }], data: { a2: konto(A2, [1246], [1246, 1234]) } } });
      const p = await auf(c, 'cc/lineup'), f = await sim(p); await f.evaluate(() => HFH.ccApi().switchAccount('a2')); await p.waitForTimeout(400); let h = await hub(p), s = await imSim(f);
      ok(l(h.chars) === l(A2) && l(h.off) === '1246' && h.acc === 'a2', `Wechsel im Simulator: Der Hub zeigt die Karten von „Zweitkonto“ (${l(h.chars)} | weg ${l(h.off)})`); ok(l(s.chars) === l(A2.concat(1234)), 'keine Karte des ersten Kontos ist mitgekommen');
      const g = await karten(p); ok(/“Zweitkonto”/.test(await g.innerText('#accWho')), '„Meine Karten“ sagt, wessen Karten das sind'); ok(l(await alle(p)) === l(A2.concat(1234)), 'wer dort nur eingestellt ist, zählt auch, wer abgewählt ist, nicht'); await klick(g, '#accGrid [data-id="1512"]');
      s = await cc(p, f); ok(s.chars.includes(1512), 'eine dort markierte Karte kommt in „Zweitkonto“'); await f.evaluate(() => HFH.ccApi().switchAccount('a1')); await p.waitForTimeout(400); h = await hub(p); s = await imSim(f);
      ok(l(h.chars) === l(A1.concat(1533)) && l(s.chars) === l(A1.concat(1533)) && h.acc === 'a1', `und zurück: alles wie davor (${l(h.chars)})`); ok(await f.evaluate(() => HFH.ccApi().S.accounts.data.a2.own.chars.includes(1512)), '„Zweitkonto“ hat seine Karten behalten'); ok(!c.fehler.length, 'keine JavaScript-Fehler ' + c.fehler.join(' | '));
await c.close();
      // Den Account löschen, zu dem die Liste gehört (geht nur, wenn ein anderer offen ist, hier das geteilte Konto von jemand): Seine Karten gehen mit, und der Hub zeigt die des ersten
      const k = await kontext({ 'hfh:own': { v: 1, t: 1, chars: A2, off: [], acc: 'a2' }, [P]: { mine: konto([2203]) }, [K]: { cur: 'c9', list: [{ id: 'a1', name: '' }, { id: 'a2', name: 'Zweitkonto' }, { id: 'c9', name: '🤝 Jemand', com: { post: 9, title: 'x', from: 'Jemand', prev: 'a2', t: 1 } }], data: { a1: konto(A1), a2: konto(A2) } } }), o = await auf(k, 'cc/lineup'), m = await sim(o);
      for (const x of ['#accBtn', '[data-accask="a2"]', '[data-accdel="a2"]']) { await m.waitForSelector(x); await m.evaluate(q => document.querySelector(q).click(), x); } await o.waitForTimeout(300); h = await hub(o); ok(l(h.chars) === l(A1) && h.acc === 'a1' && await m.evaluate(() => HFH.ccApi().S.accounts.list.length === 2), `„Zweitkonto“ gelöscht: Der Hub zeigt die Karten des ersten (${l(h.chars)})`); await k.close();
      // Ein ganz neuer Account: leer im Hub, die Karten des ersten bleiben dort
      const d = await kontext({ 'hfh:own': { v: 1, t: 1, chars: A1 } }), q = await auf(d, 'cc/lineup'), e = await sim(q); for (const x of ['#accBtn', '#accNew']) { await e.waitForSelector(x); await klick(e, x); } await q.waitForTimeout(400); const leer = await hub(q), wo = await e.evaluate(() => HFH.ccApi().S.accounts.cur); await e.evaluate(() => { const A = HFH.ccApi(); A.switchAccount(A.S.accounts.list[0].id); }); await q.waitForTimeout(300); ok(wo !== 'a1' && !leer.chars.length && l((await hub(q)).chars) === l(A1), `ein neuer Account (${wo}) fängt leer an, danach sind die ${A1.length} Karten des ersten wieder da`); await d.close();
    },

    // 4) Eine Liste von früher, ohne Angabe, zu wem sie gehört
    async () => {
      const ls = (chars, mehr = {}) => ({ 'hfh:own': Object.assign({ v: 1, t: 1, chars }, mehr), [P]: { mine: konto(A2) }, [K]: { cur: 'a2', list: [{ id: 'a1', name: 'Haupt' }, { id: 'a2', name: 'Zweitkonto' }], data: { a1: konto(A1) } } });
      // Sie passt zu „Haupt“: Wer daraus ein Team sucht, bekommt es dort
      const e = await kontext(ls(A1)), q = await auf(e, 'scan/account'), g = await karten(q); ok(/“Haupt”/.test(await g.innerText('#accWho')) && l(await markiert(g)) === l(A1), 'alte Liste, deren Karten „Haupt“ schon hat: Sie gehört dorthin, obwohl „Zweitkonto“ offen ist'); await klick(g, '#accTeam'); const r = await sim(q); await r.waitForFunction(() => document.querySelector('#qtDlg')).catch(() => {});
      const x = await r.evaluate(() => { const A = HFH.ccApi(); return [A.S.accounts.cur, [...A.ownIds(A.S.profiles.mine)], !!document.querySelector('#qtDlg')]; }); ok(x[0] === 'a1' && l(x[1]) === l(A1) && x[2], `… und das Team wird aus genau diesen Karten gesucht: Es öffnet sich ${x[0] === 'a1' ? '„Haupt“' : x[0]} mit ${x[1].length}`); await e.close();
      // Sie passt zu keinem: Die Seite fragt, der Simulator lässt sie liegen
      const misch = A1.slice(0, 4).concat(1533, 1246, 1234, 1512), c = await kontext(ls(misch)), p = await auf(c, 'cc/lineup'), f = await sim(p); await p.waitForTimeout(500); let h = await hub(p); ok(l(h.chars) === l(misch) && !h.acc && l((await imSim(f)).chars) === l(A2), 'passt sie zu keinem, mischt der Simulator nichts, und die Liste bleibt, wie sie ist');
      const m = await karten(p); ok(await m.evaluate(() => [...document.querySelectorAll('#accWho [data-acc]')].map(b => b.textContent).join('|')) === 'Haupt|Zweitkonto|None of them' && l(await markiert(m)) === l(misch), '„Meine Karten“ fragt, zu welchem Account sie gehören, und zeigt solange genau diese');
      await klick(m, '#accTeam'); ok(await m.evaluate(() => !sessionStorage.getItem('hfh:quick') && !!document.activeElement.dataset.acc), '„Bestes Team suchen“ führt erst zu dieser Frage'); await klick(m, '#accWho [data-acc="a1"]'); ok(l(await markiert(m)) === l([...new Set(A1.concat(misch))]) && (await hub(p)).acc === 'a1', 'beantwortet: Jetzt zählen die Karten von „Haupt“ mit');
      await klick(m, '#accGrid [data-id="1101"]'); await klick(m, '#accWho [data-who="1"]'); ok(await m.evaluate(() => document.querySelectorAll('#accWho [data-acc]').length) === 3 && l((await hub(p)).chars) === l(misch.concat(1101)), '„Antwort ändern“ stellt die Frage wieder, und was inzwischen angetippt wurde, bleibt');
      await klick(m, '#accWho [data-acc=""]'); ok(await m.evaluate(() => /9 cards/.test(document.querySelector('#accWho').innerText)) && l((await hub(p)).chars) === l(misch.concat(1101)), '„Zu keinem davon“ fragt erst nach, bevor die angetippte Liste weg ist'); await klick(m, '#accWho [data-acc=""]'); ok(l(await markiert(m)) === l(A2) && (await hub(p)).acc === 'a2', '„Zu keinem davon“: Es zählen die Karten des offenen'); ok(!c.fehler.length, 'keine JavaScript-Fehler ' + c.fehler.join(' | ')); await c.close();
    },

    // 5) Das geteilte Konto von jemand anderem ist offen
    async () => {
      const wer = [2203, 3202, 1106, 2702, 1341], ls = { 'hfh:own': { v: 1, t: 1, chars: A1, off: [], acc: 'a1' }, [P]: { mine: konto(wer) }, [K]: { cur: 'c9', list: [{ id: 'a1', name: '' }, { id: 'c9', name: '🤝 Jemand', com: { post: 9, title: 'x', from: 'Jemand', prev: 'a1', t: 1 } }], data: { a1: konto(A1) } } }, c = await kontext(ls);
      const p = await auf(c, 'cc/lineup'), f = await sim(p); ok(l((await imSim(f)).chars) === l(wer), 'es bekommt keine Karte von dir'); await tippe(p, f, 1302); ok(l((await hub(p)).chars) === l(A1), 'was jemand dort anwählt, steht nicht in deiner Liste');
      const g = await karten(p); ok(l(await alle(p)) === l(A1) && l(await markiert(g)) === l(A1), 'der Hub zählt deine Karten, nicht seine'); await klick(g, '#accGrid [data-id="1512"]');
      // von dort ein Team suchen: zurück in deinen Account, mit deinen Karten, die neue inbegriffen
      await klick(g, '#accTeam'); await f.waitForFunction(() => document.querySelector('#qtDlg')).catch(() => {}); const s = await f.evaluate(() => { const A = HFH.ccApi(); return [A.S.accounts.cur, [...A.ownIds(A.S.profiles.mine)], A.S.accounts.data.c9.own.chars]; });
      ok(s[0] === 'a1' && l(s[1]) === l(A1.concat(1512)), `„Bestes Team suchen“ geht erst in deinen Account zurück und kennt dort auch die eben markierte Karte (${s[0]}, ${s[1].length} Karten)`); ok(l(s[2]) === l(wer.concat(1302)), 'das geteilte Konto ist unverändert'); await c.close();
      // ein Team aus dem Hub öffnen: auch das landet bei dir
      const d = await kontext(ls), q = await auf(d, 'me/for-you'), m = await rahmen(q, /\/me\//);
      await m.waitForSelector('#ccBest [data-cc=boss]'); await m.click('#ccBest [data-cc=boss]'); const e = await sim(q); await e.waitForFunction(() => { try { const S = HFH.ccApi().S; return !sessionStorage.getItem('hfh:scan:handoff') && S.teams[S.cur].hub; } catch (x) { return false; } }).catch(() => {}); ok(await e.evaluate(() => HFH.ccApi().S.accounts.cur === 'a1' && !!HFH.ccApi().S.teams[HFH.ccApi().S.cur].hub), 'ein Team von „Für dich“ öffnet sich in deinem Account'); await d.close();
    },

    // 6) Konto aus dem Spiel und Scan-Datei
    async () => {
      const c = await kontext({ 'hfh:own': { v: 1, t: 1, chars: A1, off: [1246], acc: 'a1' }, [P]: { mine: konto(A1, [], [5903, 1234]) } }), p = await auf(c, 'cc/lineup'), f = await sim(p), spiel = [2705, 1105, 1302, 1246, 1207, 1309], lade = (src, ids) => f.evaluate(([src, ids]) => { HFH.ccApi().accountImport({ hfhscan: 1, src, players: ids.map(id => ({ id, lv: 70 })) }); HFH.ccApi().save(); }, [src, ids]);
      // Die Scan-Datei des Bots lässt Karten unter einem Mindestlevel weg: Sie nimmt niemandem etwas
      await lade('bot', [1101, 1246]); let h = await hub(p), s = await imSim(f); ok(l(s.chars) === l(A1.concat(1234, 1101, 1246)) && l(await alle(await (async () => { await karten(p); return p; })())) === l(s.chars), `eine Scan-Datei nimmt nur dazu, auch eine abgewählte Karte (${l(s.chars)})`); await cc(p, f);
      await lade('mitschnitt', spiel); h = await hub(p); s = await imSim(f); ok(l(h.chars) === l(spiel) && l(s.chars) === l(spiel), `das Konto aus dem Spiel ersetzt die Liste auf beiden Seiten (${l(h.chars)})`); ok(s.off.includes(5903) && s.off.includes(1234), 'wer im Simulator nur eingestellt ist, aber nicht im Konto steht, zählt nirgends mehr');
      const g = await karten(p); ok(l(await markiert(g)) === l(spiel), 'auch „Meine Karten“ zeigt genau diese'); await klick(g, '#accClear'); for (const id of [1101, 1302]) await klick(g, `#accGrid [data-id="${id}"]`); s = await cc(p, f); ok(l(s.chars) === l([1101, 1302]) && l(await alle(p)) === l([1101, 1302]), `wer danach alles abwählt und zwei antippt, hat überall genau diese zwei (${l(s.chars)})`); ok(!c.fehler.length, 'keine JavaScript-Fehler ' + c.fehler.join(' | ')); await c.close();
    },

    // 7) Zwei Fenster
    async () => {
      // Beide Seiten können in eigenen Prozessen laufen: Was die eine speichert, sieht die andere einen Moment später, auf einem vollen Rechner auch erst nach einer Sekunde
      const bis = async f => { for (let i = 0; i < 400 && !await f(); i++) await new Promise(z => setTimeout(z, 50)); return f(); };
      const c = await kontext({ 'hfh:own': { v: 1, t: 1, chars: A1 } }), q = await auf(c, 'cc/inventory'), f = await sim(q); await f.waitForSelector('#ivTab-chars'); await klick(f, '#ivTab-chars'); await f.waitForSelector('[data-aic="1302"]', { state: 'attached' });
      const p = await auf(c, 'scan/account'), g = await rahmen(p, /\/scan\//); await g.waitForSelector('#accGrid [data-id]', { state: 'attached' }); const profile = () => p.evaluate(k => localStorage.getItem(k), P), vor = await profile(); await klick(g, '#accGrid [data-id="1101"]'); await klick(g, '#accGrid [data-id="1204"]');
      const kennt = await bis(async () => l((await imSim(f)).chars) === l(ohne(A1, 1204).concat(1101))); await p.waitForTimeout(700); ok(await profile() === vor, 'eine Karte im Hub antippen speichert im anderen Fenster nichts');
      ok(kennt, 'der Simulator im anderen Fenster kennt sie, ohne neu zu laden'); await q.bringToFront(); await f.locator('[data-aic="1302"] > .pcard').first().click(); await bis(async () => (await hub(p)).chars.includes(1302));
      const s = await imSim(f), h = await hub(p); ok(s.chars.includes(1302) && h.chars.includes(1302) && h.chars.includes(1101) && !h.chars.includes(1204), `der erste Klick dort zählt, und nichts von vorher geht verloren (${l(h.chars)})`); ok(!await f.evaluate(() => !!document.querySelector('#foreignBar') || HFH.ccApi().locked()), 'niemand wird gefragt, welcher Stand gelten soll');
      ok(await bis(async () => l(await markiert(g)) === l(h.chars)), '„Meine Karten“ im ersten Fenster zeigt es auch'); ok(!c.fehler.length, 'keine JavaScript-Fehler ' + c.fehler.join(' | ')); await c.close();
    },

    // 8) Im Inventar: Ein Fehltipp kostet nichts, „Alle Markierungen entfernen“ geht zurück
    async () => {
      for (const [was, ls] of [['mit „Meine Karten“', { 'hfh:own': { v: 1, t: 1, chars: A1, off: [1304], acc: 'a1' }, [P]: { mine: konto([2705], [], [1234, 2705, 1304]) } }], ['nur im Simulator', { [P]: { mine: konto(A1, [1304], [1234, 2705, 1304]) } }]]) {
        const c = await kontext(ls), p = await auf(c, 'cc/inventory'), f = await sim(p), start = await imSim(f), h0 = await hub(p); ok(start.chars.includes(1234) && !start.chars.includes(1304), `${was}: eingestellt zählt, abgewählt nicht (${l(start.chars)})`);
        await tippe(p, f, 1234); ok(!(await imSim(f)).chars.includes(1234), '… eine eingestellte Karte antippen wählt sie ab, nicht noch einmal an'); await tippe(p, f, 1234); ok(l((await imSim(f)).chars) === l(start.chars), '… noch ein Tipp, und sie ist wieder da');
        await klick(f, '#aiCnone'); await p.waitForTimeout(150); const leer = await imSim(f); ok(!leer.chars.length && await f.evaluate(() => !!document.querySelector('#aiCundo')), '… „Alle Markierungen entfernen“ nimmt alle weg und bietet „Rückgängig“ an'); await klick(f, '#aiCundo'); await p.waitForTimeout(150); const da = await imSim(f), h1 = await hub(p); ok(l(da.chars) === l(start.chars) && l(da.off) === l(start.off) && (!h0 || l(h1.off) === l(h0.off)) && !await f.evaluate(() => !!document.querySelector('#aiCundo')), `… und danach ist jede wieder da (${l(da.chars)})`);
        await p.reload(); const f2 = await sim(p); ok(l((await imSim(f2)).chars) === l(start.chars), '… auch nach dem Neuladen'); ok(!c.fehler.length, 'keine JavaScript-Fehler ' + c.fehler.join(' | ')); await c.close(); }
    },
    // Geht der Wechsel zu einem anderen Account nicht (Speicher voll, oder er lässt sich nicht zeichnen), bleibt auch die Liste beim bisherigen
    async () => {
      for (const [was, bremse] of [['Speicher voll', () => { const s = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (/:(profiles|accounts)$/.test(k)) throw new Error('voll'); return s.call(this, k, v); }; }], ['lässt sich nicht zeichnen', () => { let n = 0; const g = Document.prototype.querySelector; Document.prototype.querySelector = function (q) { if (q === '#court' && !n++) throw new Error('kaputt'); return g.call(this, q); }; }]]) {
        const c = await kontext({ 'hfh:own': { v: 1, t: 1, chars: A1, off: [], acc: 'a1' }, [P]: { mine: konto(A1) }, [K]: { cur: 'a1', list: [{ id: 'a1', name: 'Eins' }, { id: 'a2', name: 'Zwei' }], data: { a2: konto(A2) } } }), p = await auf(c, 'cc/lineup'), f = await sim(p);
        await f.evaluate(bremse); const auch = await f.evaluate(() => { const A = HFH.ccApi(); return [A.switchAccount('a2'), A.S.accounts.cur]; }), s = await imSim(f), h = await hub(p); ok(auch.join() === 'false,a1' && l(s.chars) === l(A1) && h.acc === 'a1' && l(h.chars) === l(A1), `Wechsel geht nicht (${was}): Account und Liste bleiben beide ${auch} ${h.acc} ${h.chars.length}`);
        await p.reload(); const f2 = await sim(p); ok(await f2.evaluate(() => HFH.ccApi().switchAccount('a2')) && l((await imSim(f2)).chars) === l(A2) && (await hub(p)).acc === 'a2', '… danach geht er wieder, mit den Karten des anderen'); await c.close(); }
    },
    // Ein Team vom Foto (25.12.2026): Es landet in deinem Account und bringt deine Werte mit, nie die aus dem geteilten Konto, das gerade offen ist
    async () => {
      const META = JSON.parse(fs.readFileSync(path.join(ROOT, 'scan', 'data', 'cards.json'), 'utf8')).cards.map(x => x.id), mit = (lv, chars) => { const k = konto(chars, [], META); Object.values(k.roster).forEach(q => { q.lv = lv; }); return k; };
      const c = await kontext({ 'hfh:own': { v: 1, t: 1, chars: META, off: [], acc: 'a1' }, [P]: { mine: mit(33, META) }, [K]: { cur: 'c9', list: [{ id: 'a1', name: '' }, { id: 'c9', name: '🤝 Jemand', com: { post: 9, title: 'x', from: 'Jemand', prev: 'a1', t: 1 } }], data: { a1: mit(71, META) } } });
      const p = await auf(c, 'scan/scan'), g = await rahmen(p, /\/scan\//); await g.waitForSelector('[data-ex=cc]', { state: 'attached' }); await klick(g, '[data-ex=cc]'); await g.waitForFunction(() => !document.querySelector('#result').hidden && document.querySelector('#goCC').getClientRects().length, null, { timeout: 90000 });
      await g.waitForTimeout(500); const lv = await g.evaluate(() => { let h; const s = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'hfh:scan:handoff') h = JSON.parse(v); return s.call(this, k, v); }; document.querySelector('#optRun').checked = false; document.querySelector('#goCC').click(); return Object.values(h.vals).map(v => v.lv); });
      ok(lv.length >= 6 && lv.every(x => x === 71), `geteiltes Konto offen, Team vom Foto: Vorgeschlagen werden deine Level (71), nicht seine (33): ${lv}`);
      const f = await sim(p); await f.waitForFunction(() => /^Scan/.test(HFH.ccApi().S.teamName)); ok(await f.evaluate(() => { const S = HFH.ccApi().S; return S.accounts.cur === 'a1' && Object.values(S.profiles.mine.roster).every(q => q.lv === 71) && Object.values(S.accounts.data.c9.roster).every(q => q.lv === 33); }), '… und in deinem Kader steht danach nichts von ihm'); await c.close();
      // N- und R-Karten hat jeder, solange der Haken dafür an ist: Mit ihnen bleibt es dein Team. Fehlt wirklich eine Karte, ist es Gast, deine Karten darin spielen trotzdem mit deinen Werten
      const NR = [], h = (six, bank) => ({ v: 2, t: Date.now(), name: 'Foto', run: false, est: 0, vals: {}, team: { slots: Object.fromEntries(six.map((id, i) => [i + 1, id])), libero: null, bench: bank } });
      const d = await kontext({ 'hfh:own': { v: 1, t: 1, chars: A1, off: [], acc: 'a1' }, [P]: { mine: konto(A1, [], A1) }, [K]: { cur: 'a1', list: [{ id: 'a1', name: '' }], data: {} } }), q = await auf(d, 'cc/lineup'), e = await sim(q); NR.push(...await e.evaluate(() => HFH.DATA.characters.filter(x => /^[NR]$/.test(x.rarity)).map(x => x.id).slice(0, 2)));
      const gib = async x => { await e.evaluate(t => { HFH.ccApi().S.teamName = 'x'; sessionStorage.setItem('hfh:scan:handoff', JSON.stringify(t)); dispatchEvent(new Event('focus')); }, x); await e.waitForFunction(() => !sessionStorage.getItem('hfh:scan:handoff') && /^Foto/.test(HFH.ccApi().S.teams[HFH.ccApi().S.cur].name)); return e.evaluate(() => { const S = HFH.ccApi().S, T = S.teams[S.cur].team; return [!!T.guest, ...[1, 2, 3].map(i => T.slots[i].lv)].join(); }); };
      const sechs = A1.slice(0, 6), mitN = await gib(h(sechs, NR)); ok(mitN === 'false,77,77,77', 'Foto mit N- und R-Karten: Es ist dein Team, mit deinen Leveln: ' + mitN);
      const fremd = await gib(h([1101, ...sechs.slice(0, 5)], [])); ok(fremd === 'true,80,77,77', 'eine Karte darin fehlt dir: Es bleibt Gast, und deine Karten spielen mit deinen Leveln: ' + fremd);
      await e.evaluate(id => { HFHBesitz.setze([id], true); HFHBesitz.setze([id], false); const o = JSON.parse(localStorage.getItem('hfh:own')); o.off = [id]; localStorage.setItem('hfh:own', JSON.stringify(o)); }, NR[0]); const ohneN = await gib(h(sechs, NR)); ok(/^true/.test(ohneN), 'hast du die N-Karte abgewählt, ist es wieder ein fremdes: ' + ohneN);
      await e.evaluate(([ids, r]) => { const o = HFH.ccApi().S.profiles.mine.own; o.game = 5; o.gameRar = r; localStorage.setItem('hfh:own', JSON.stringify({ v: 1, t: 1, chars: ids, off: [], acc: 'a1' })); }, [A1, ['SP', 'UR', 'SSR', 'SR', 'R', 'N']]); const ganz = await gib(h(sechs, NR)); ok(/^true/.test(ganz), 'kommt dein Konto ganz aus dem Spiel, ist eine N-Karte, die dort fehlt, auch nicht deine: ' + ganz);
      ok(!d.fehler.length && !c.fehler.length, 'keine JavaScript-Fehler ' + c.fehler.concat(d.fehler).join(' ')); await d.close();
    }
  ];
  const nur = process.argv[3] ? process.argv[3].split(',').map(Number) : null, reihe = teile.map((t, i) => [t, i]).filter(x => !nur || nur.includes(x[1] + 1));
  await Promise.all([0, 1, 2].map(async () => { while (reihe.length) { const [t, i] = reihe.shift(); await t().catch(e => ok(false, `Abschnitt ${i + 1} abgebrochen: ${String(e && e.message || e).split('\n').slice(0, 3).join(' ')}`)); } }));
  await b.close(); server.close(); console.log(bad ? `${bad} Fehler` : 'Alles ok'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('ABBRUCH', e); process.exit(1); });
