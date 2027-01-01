#!/usr/bin/env node
/* Teamsuche für Peak (me/finder*.js, 25.12.2026). node tools/me/finder-peak-test.cjs [hub-root]   (der Browser-Teil braucht playwright)
   - Rechenkern: jeder Nachbar eines Teams ist ein erlaubtes Team, eine Abwehr hat nie Wechsel, kein Spieler steht doppelt
   - Paket: jede Karte ist ausgerüstet, je Region und Seite vier Stufen Gegner aus den gemessenen Peak-Teams
   - Dasselbe Match wie auf der Peak-Seite: gleiches Team, gleiche Startwerte, gleicher Punktestand
   - Im Browser: Angriff und Abwehr suchen, beide Kästen sperren sich gegenseitig, Ergebnis im Peak-Simulator öffnen. Das eigene Peak-Team dort bleibt
   Wie das Paket me/finder-peak-modell.js entsteht: tools/me/finder/LIESMICH.md, Abschnitt „Peak“ */
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), vm = require('vm');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), F = require(path.join(ROOT, 'me/finder-kern.js')), M = require(path.join(ROOT, 'me/finder-peak-modell.js'));
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t); };
const g = {}; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'me/data.js'), 'utf8'), { window: g }); const cards = g.HFHME.cards;
process.env.LIVE = path.relative(path.join(__dirname, '../peak'), path.join(ROOT, 'peak')); const H = require('../peak/harness9.js')(true), { HFH, D } = H;
const K = F.tabelle(cards, M.ids, true), O = F.plan(M.ids.length), B = F.bauer({ HFH, D, regeln: M.regeln }, M), nr = id => K.ix.get(id), da = M.ids.map((id, i) => i);
// Ein gewöhnliches Konto: vier SP, jede dritte UR, jede zweite SSR, alle SR und R aus Global
const KONTO = [...new Set([5601, 5503, 5205, 5303].concat(...[['UR', 3], ['SSR', 2], ['SR', 1], ['R', 1]].map(([r, jede]) => M.ids.filter(id => cards[id][1] === r && HFH.isGlobal(id)).filter((id, i) => i % jede === 0))))];
const lv = new Uint8Array(M.ids.length).fill(2), STAND = i => F.STUFEN[lv[i]];
const erlaubt = (x, eigene) => { const alle = [...new Set([...x.s, ...x.e])].concat(x.x, x.z.slice(1, 2)), subs = x.s.filter((a, k) => a !== x.e[k]).length + (x.z.length ? 1 : 0);
  return !(x.b && (subs || x.f)) && !x.a && !F.doppelt(K, x) && new Set(x.s).size === 6 && new Set(x.e).size === 6 && new Set([...alle, x.li].map(i => K.fig[i])).size === alle.length + 1 && subs <= 4 && subs + x.x.length <= 6 && x.e.includes(x.m) && K.pos[x.li] === 4 && alle.every(i => K.pos[i] !== 4) && [...alle, x.li].every(i => eigene.has(i)); };

(async () => {
  // ---- Rechenkern
  for (const [reg, own] of [['gl', M.ids.filter(id => HFH.isGlobal(id))], ['jp', M.ids], ['gl', KONTO]]) for (const b of [0, 1]) {
    const L = own.map(nr), set = new Set(L), W = F.gewichte(M, reg), A = F.kader(K, L, M.bank.map(nr), M.haupt[reg], false), T = F.vorlagen(K, O, W, M, reg, b, lv, A, 16).map(c => c.x); let z = 0, f = 0, wechsel = 0;
    [...A.M].slice(0, 6).forEach((m, i) => { const v = F.anfang(K, A, m, b, F.zufall(b * 9 + i)), k = F.klettern(K, O, W, v, lv, A, 12); if (k.v < F.schaetze(K, O, W, v, lv)) f++; T.push(k.x); });
    for (const x of T) { z++; if (!erlaubt(x, set)) f++; F.nachbarn(x, A, y => { z++; if (!erlaubt(y, set)) f++; if (y.s.some((a, k) => a !== y.e[k])) wechsel++; }); if (z > 40000) break; }
    ok(z > 1500 && !f && (b ? !wechsel : wechsel > 0), `${b ? 'Abwehr' : 'Angriff'} aus ${own.length} Karten (${reg === 'gl' ? 'Global' : 'Japan'}): ${z} Teams, ${f} falsch, ${wechsel} mit Wechsel`);
  }
  const W = F.gewichte(M, 'gl');
  // ---- Paket
  ok(['gl', 'jp'].every(reg => da.every(i => M.aus[reg][i] && (M.aus[reg][i].B || K.pos[i] === 4)) && Object.values(M.haupt[reg]).every(h => [0, 1].every(b => (h[b] || []).length && h[b].every(v => M.pots[v[0]])))), 'jede Karte hat Potentials, jeder Hauptangreifer Angaben für Angriff und Abwehr');
  const G = ['gl', 'jp'].flatMap(reg => [0, 1].map(s => B.gegner(reg, s, 'kopie'))); ok(G.every(s => s.length === 4 && s.every(t => t.length >= 2)), 'vier Stufen Gegner je Region und Seite: ' + JSON.stringify(G.map(s => s.map(t => t.length))));
  ok(M.gegner.gl.every(T => T.every(t => [...t.s, t.l, ...t.b].every(q => HFH.isGlobal(q[0])))), 'Gegner in Global: niemand, den es dort nicht gibt, auch nicht auf der Bank');
  // Das Team aus der Liste spielt so, wie es dort steht: mit seinen Wechselzeiten und den Karten, die von der Bank helfen
  const SV = require(path.join(ROOT, 'me/sparen.js')), alleGl = new Set(M.ids.filter(id => HFH.isGlobal(id))), lt = SV.strongest(g.HFHME, 'gl', id => alleGl.has(id)).heute.atk.r, lx = F.ausPeakListe(K, O, F.gewichte(M, 'gl'), new Uint8Array(M.ids.length).fill(5), M.bank.map(nr), 0, lt);
  ok(lx && lx.x.length > 0 && lx.x.every(i => lt.bank.includes(M.ids[i])) && lt.subs.every(([n, raus, rein]) => lx.s.some((i, k) => M.ids[i] === raus && M.ids[lx.e[k]] === rein && lx.r[k] === n)), `Listen-Team mit Bank (${lx && lx.x.length}) und Wechseln ${JSON.stringify(lt.subs)}`);
  const mittel = L => L.reduce((a, v) => a + v, 0) / L.length, Agl = F.kader(K, KONTO.map(nr), M.bank.map(nr), M.haupt.gl, false);
  const auf = F.klettern(K, O, W, F.anfang(K, Agl, [...Agl.M][0], 0, F.zufall(1)), lv, Agl).x, st = [0, 3].map(s => mittel(B.spiele('gl', B.team('gl', auf, STAND), 0, 0, 60, B.gegner('gl', 0, 'kopie')[s]))); ok(st[0] > st[1], `einfache Gegner sind leichter als die stärksten: Abstand ${st.map(v => v.toFixed(1)).join(' gegen ')}`);
  // Neue Peak-Regeln oder neue Meta-Teams holt .github/workflows/finder.yml nach dem Merge ins Paket. Bis dahin ist das kein Fehler dieser Änderung
  if (JSON.stringify(M.regeln) !== JSON.stringify(H.M.rules)) console.log('Hinweis: Das Paket hat noch die alten Peak-Regeln (SPIEL=peak node tools/me/finder/vorlagen.cjs)');

  // Jedes Team der Peak-Meta genau so, wie es in me/data.js steht: Wer all seine Karten hat, bekommt es aus der Liste, und die Suche kann damit anfangen
  for (const [k, b] of [['atk', 0], ['def', 1]]) {
    const wer = L => [...new Set(L)].join(', '), fehler = []; let n = 0, da = 0;
    for (const reg of ['gl', 'jp']) for (const t of g.HFHME.peak[k]) {
      const eigene = new Set([...t.s, t.li, ...(t.e || []), ...(t.subs || []).map(u => u.in), ...(t.bench || [])].filter(Boolean).concat(M.ids.filter(id => /^[NR]$/.test(cards[id][1]))));
      try { const r = SV.overview(g.HFHME, reg, SV.zaehlt(g.HFHME, reg, eigene), new Date())[k].best; if (!r) continue; n++; if (F.ausPeakListe(K, O, F.gewichte(M, reg), new Uint8Array(M.ids.length).fill(5), M.bank.map(nr), b, r)) da++; } catch (e) { fehler.push(e.message); }
    }
    ok(n > 50 && da >= n * .95 && !fehler.length, `${b ? 'Abwehr' : 'Angriff'}: ${da} von ${n} Teams aus der Liste spielen in der Suche mit ${wer(fehler)}`);
  }
  ok(JSON.stringify(F.mische([1, 2, 3], [7, 8])) === '[1,7,2,8,3,7]' && F.passt([2, 1, -.4, -3]) === 2 && F.passt([-2, -3, -4, -5]) === 0, 'gesucht wird abwechselnd gegen zwei Stufen, passend zum Team');
  // ---- im Browser
  let pw; try { pw = require('playwright'); } catch (e) { console.log('Browser-Teil übersprungen (playwright fehlt)'); process.exit(bad ? 1 : 0); }
  const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
  const srv = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s); });
  await new Promise(d => srv.listen(0, '127.0.0.1', d)); const BASE = `http://127.0.0.1:${srv.address().port}`, br = await pw.chromium.launch(), fehler = [];
  const c = await br.newContext({ viewport: { width: 1280, height: 800 }, locale: 'de-DE', serviceWorkers: 'block' }); await c.route(u => u.hostname !== '127.0.0.1' && /^https?:/.test(u.protocol), r => r.abort());
  const EIGEN = JSON.stringify({ t: H.M.atk[5].team, n: 'Mein altes Team' }), leute = v => { const q = JSON.parse(v || '{}'); return q.n + ' ' + [1, 2, 3, 4, 5, 6].map(k => (((q.t || {}).slots || {})[k] || {}).id).join(); };
  await c.addInitScript(([o, e]) => { if (!sessionStorage.once) { sessionStorage.once = 1; localStorage.setItem('hfh:lang', 'de'); localStorage.setItem('hfh:own', JSON.stringify({ v: 1, t: 1, chars: o })); localStorage.setItem('hfh:own:push', '{"t":1}'); localStorage.setItem('hfhme:prefs', JSON.stringify({ reg: 'gl', modus: 'peak' })); localStorage.setItem('peak.mine', e); } }, [KONTO, EIGEN]);
  const p = await c.newPage(); p.on('pageerror', e => fehler.push(e.message)); await p.goto(BASE + '/index.html#me/for-you');
  const rahmen = async re => { for (let i = 0; i < 400; i++) { const f = p.frames().find(f => re.test(f.url())); if (f) return f; await p.waitForTimeout(50); } throw new Error('kein Rahmen ' + re); };
  const me = await rahmen(/\/me\//), Q = '#finderPeak '; await me.waitForSelector(Q + '[data-fgo]'); await me.evaluate(() => { HFHMePeakFinder.probe = { matches: 400 }; });
  const erg = () => me.evaluate(() => JSON.parse(localStorage.getItem('hfhme:finder')).peak_gl);
  for (const [k, wort, b] of [['atk', /gewonnen/, 0], ['def', /gehalten/, 1]]) {
    await me.click(Q + `[data-fgeg="${k}"]`); await me.click(Q + '[data-fgo]'); await me.waitForSelector(Q + '[data-fstop]');
    ok(await me.locator('#finder [data-fgo]').isDisabled(), 'solange Peak sucht, wartet die Suche für den Club Contest');
    await me.waitForSelector(Q + '[data-fcc]', { timeout: 150000 }); const e = (await erg())[k[0]], t = await me.locator(Q).innerText(), x = e.x;
    ok(erlaubt({ ...x, b, m: nr(x.m), s: x.s.map(nr), e: x.e.map(nr), li: nr(x.li), x: x.x.map(nr), z: [] }, new Set([...KONTO, ...M.ids.filter(id => cards[id][1] === 'N')].map(nr))) && wort.test(t) && await me.locator(Q + '.ffeld .fz').count() === 6, `${k}: ${Math.round(100 * e.quote)} % gegen Stufe ${e.stufe}, ${e.n} Matches, nur eigene Karten (N zählt als vorhanden)`);
    ok(e.quoten.every(q => q.length === 4 && q.every(v => v >= 0 && v <= 1)) && await me.locator(Q + '.fstuf th[scope=col]').count() === 4, `${k}: Siegquote gegen vier Stufen ` + JSON.stringify(e.quoten));
    ok(!(await me.locator('#finder [data-fgo]').isDisabled()), 'danach ist die andere Suche wieder frei');
  }
  ok(/Choose Spiker/.test(await me.click(Q + '[data-fgeg="atk"]').then(() => me.locator(Q).innerText())), 'im Angriff steht, wen man bei „Choose Spiker“ antippt');
  await me.evaluate(() => { HFHMePeakFinder.probe = { frisch: 40, stufen: [[4, 100, 60], [3, 200, 100]] }; }); await me.click(Q + '[data-fneu]'); await me.waitForSelector(Q + '.fneu .fbar'); await me.waitForSelector(Q + '.fneu [data-fneu]', { timeout: 150000 });
  { const N = (await erg()).a.neuK, T = x => ({ ...x, b: 0, m: nr(x.m), s: x.s.map(nr), e: x.e.map(nr), li: nr(x.li), x: x.x.map(nr), z: x.z.length ? [x.z[0], nr(x.z[1]), x.z[2]] : [] });
    ok(N.zahl > 10 && N.L.every(q => !KONTO.includes(q.id) && /^(SP|UR)$/.test(cards[q.id][1]) && F.hat(T(q.x), nr(q.id)) && erlaubt(T(q.x), new Set(da))), `Welche neue Karte? ${N.zahl} verglichen, jede im eigenen Team: ` + N.L.map(q => cards[q.id][0] + ' ' + Math.round(100 * q.d)).join(', ')); }
  const stand = await me.waitForFunction(() => { const q = document.querySelector('#finderPeak .ttd-sum'); return q && /\d/.test(q.textContent) ? q.textContent : false; }, null, { timeout: 20000 }).then(h => h.jsonValue(), () => ''); ok(/\d+ von \d+ Effekten bestätigt/.test(stand), 'Im Spiel getestet: ' + stand);
  // Im Peak-Simulator: dasselbe Team mit derselben Ausrüstung, gleiche Startwerte geben denselben Punktestand. Das eigene Team bleibt gespeichert
  const x = (await erg()).a.x, X = { ...x, b: 0, m: nr(x.m), s: x.s.map(nr), e: x.e.map(nr), li: nr(x.li), x: x.x.map(nr), z: x.z.length ? [x.z[0], nr(x.z[1]), x.z[2]] : [] };
  await me.click(Q + '[data-fcc]'); const pk = await rahmen(/\/peak\//); await pk.waitForFunction(() => localStorage.getItem('peakh:on') && document.querySelector('.com-bar'), null, { timeout: 60000 });
  const dort = await p.evaluate(() => ({ t: JSON.parse(localStorage.getItem('peakh.mine')).t, alt: localStorage.getItem('peak.mine'), pool: localStorage.getItem('peakh.pool') })), TYP = { SP: 4, UR: 4, SSR: 8 };
  const wir = B.team('gl', X, i => TYP[cards[M.ids[i]][1]] || 14), gegner = B.gegner('gl', 0, 'kopie')[1];
  ok(leute(dort.alt) === leute(EIGEN) && dort.pool === '"global"', 'das eigene Peak-Team dort bleibt, wie es war: ' + leute(dort.alt));
  ok(JSON.stringify([1, 2, 3, 4, 5, 6].map(k => dort.t.slots[k].id)) === JSON.stringify(x.s) && JSON.stringify(B.spiele('gl', dort.t, 0, 0, 30, gegner)) === JSON.stringify(B.spiele('gl', wir, 0, 0, 30, gegner)), 'im Peak-Simulator steht dasselbe Team: 30 Matches mit gleichen Startwerten enden gleich');
  ok(/Teamsuche/.test(await pk.locator('.com-bar').innerText()), 'die Leiste dort sagt, woher das Team kommt');
  await pk.click('.com-bar [data-cb="x"]'); await p.waitForFunction(() => !localStorage.getItem('peakh:on')); const danach = await p.evaluate(() => localStorage.getItem('peak.mine')); ok(leute(danach) === leute(EIGEN), 'nach „Schließen“ ist wieder das eigene Team da');
  // Im Bereich der Suche gehört das Inventar weiter einem selbst: Was dort eingetragen wird, bleibt beim Schließen. Übernehmen nimmt auch die Region mit
  const oeffne = async reg => { await pk.waitForFunction(() => document.readyState === 'complete' && window.HFHComTakePeak && !document.querySelector('.com-bar'), null, { timeout: 60000 }); await pk.evaluate(([t, reg]) => { localStorage.setItem('peak.inv', '{"own":[5601]}'); localStorage.setItem('peak.pool', '"global"'); sessionStorage.setItem('hfh:peak:team', JSON.stringify({ t: Date.now(), team: t, name: 'Fund', reg, side: 'atk' })); dispatchEvent(new StorageEvent('storage', { key: 'hfh:peak:team', newValue: 'x', storageArea: sessionStorage })); }, [H.M.atk[6].team, reg]).catch(() => {});
    await p.waitForFunction(() => localStorage.getItem('peakh:on')); await pk.waitForFunction(() => document.querySelector('.com-bar') && window.HFHComTakePeak && localStorage.getItem('peakh:on'), null, { timeout: 60000 }); };
  await oeffne('jp'); const invOrt = await pk.evaluate(() => { window.alt = true; localStorage.setItem(PEAK_KEY('inv'), '{"own":[5601,5503]}'); return [PEAK_KEY('inv'), PEAK_KEY('mine')].join(); }); await pk.click('.com-bar [data-cb="copy"]'); await pk.click('.com-bar [data-cb="copy"]'); await p.waitForFunction(() => !localStorage.getItem('peakh:on'));
  const nach = await p.evaluate(() => [localStorage.getItem('peak.inv'), localStorage.getItem('peak.pool'), localStorage.getItem('peak.mine')]);
  ok(invOrt === 'peak.inv,peakh.mine' && JSON.parse(nach[0]).own.join() === '5601,5503' && nach[1] === '"japan"' && /Fund/.test(nach[2]), 'Übernommen: Inventar, Region und Team sind jetzt die eigenen');
  // Nach dem Übernehmen lädt die Seite neu, mit offenem Fenster erst bis zu 600 ms später (neu() in peak/comtake.js). Weiter geht es erst in der neuen Seite:
  // Die alte hat dieselben Werkzeuge, und der nächste Schritt bräche mitten im Neuladen ab (1.1.2027, so bei GitHub passiert)
  await pk.waitForFunction(() => !window.alt && document.readyState === 'complete' && window.HFHComTakePeak && window.HFHCom, null, { timeout: 60000 });
  // Browser-Speicher voll, während ein Beitrag aus der Community offen ist: Der bleibt stehen, wie er war
  const voll = await pk.evaluate(t => {
    const FREMD = JSON.stringify({ t, n: 'Beitrag' }), AN = JSON.stringify({ post: 7, title: 'Beitrag', from: 'x', t: Date.now() }), echt = Storage.prototype.setItem; let zu = true;
    localStorage.setItem('peakh.mine', FREMD); localStorage.setItem('peakh:on', AN); sessionStorage.setItem('hfh:peak:team', JSON.stringify({ t: Date.now(), team: t, name: 'Neu', reg: 'gl', side: 'atk' }));
    Storage.prototype.setItem = function (k, v) { if (zu && k === 'peakh.mine' && this === localStorage) { zu = false; throw new Error('voll'); } return echt.call(this, k, v); };
    dispatchEvent(new StorageEvent('storage', { key: 'hfh:peak:team', newValue: 'x', storageArea: sessionStorage })); Storage.prototype.setItem = echt; return localStorage.getItem('peakh.mine') === FREMD && localStorage.getItem('peakh:on') === AN;
  }, H.M.atk[6].team); ok(voll, 'Browser-Speicher voll: Ein geöffneter Beitrag bleibt, wie er war');
  ok(!fehler.length, 'keine JavaScript-Fehler ' + [...new Set(fehler)].join(' | '));
  await br.close(); srv.close(); console.log(bad ? `${bad} Fehler` : 'Alles ok'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('ABBRUCH', e); process.exit(1); });
