/* Klickt sich durch die Peak-Seite, allein und im Hub (24.12.2026). node tools/peak/klick-test.cjs [hub-root]   (braucht playwright, rund 25 s)
   Jeder Fall hier war einmal kaputt und fiel keinem anderen Test auf, weil dafür zwei Teile der Seite zusammenkommen:
   - Meta: eine Reihe öffnen, „Als mein Team“ und „Als Gegner“, danach simulieren
   - Handy: der Schalter zwischen Verteidigungen und Angriffsteams
   - Team Coach: läuft er zu Ende, während man woanders ist, sind dort alle Knöpfe wieder frei; kommt nach der ersten Runde ein Fehler, bleibt „Rückgängig“
   - Tausch auf der Bank: Wechsel, Aufschlagwechsel, „Choose Spiker“ und Blockführung nennen danach den neuen Spieler
   - Top Teams: Der Wert auf Auto gehört zum selben Server wie die Siegquote daneben
   - Handy: Ein Fenster, das auf eine andere Seite führt, landet dort oben und nicht auf der Höhe, auf der man vorher war (hub/wache.js räumt danach den Eintrag des Fensters weg)
   - Hub: Adresse und „Zurück“ folgen der Peak-Seite, auch mit vollem Verlauf (Browser hören bei 50 Einträgen auf zu zählen) */
'use strict';
const {chromium} = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2'};
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, {'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream'}); fs.createReadStream(f).pipe(r);
});
let bad = 0; const ok = (x, t) => { if (!x) bad++; console.log((x ? 'ok   ' : 'FEHLER ') + t); };

(async () => {
  await new Promise(done => server.listen(0, '127.0.0.1', done)); const BASE = `http://127.0.0.1:${server.address().port}`, b = await chromium.launch();
  const PC = {viewport: {width: 1280, height: 720}}, HANDY = {viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true};
  const open = async (size, url, ls = {}) => {
    const c = await b.newContext({serviceWorkers: 'block', locale: 'de-DE', ...size}), p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); p.setDefaultTimeout(20000);
    await c.addInitScript(ls => { try { if (!sessionStorage.i) { sessionStorage.i = 1; for (const k in ls) localStorage.setItem(k, ls[k]); } } catch (e) { /* leere Seite */ } }, {'hfh:lang': 'de', 'peak.runs': '20', ...ls});
    await p.goto(BASE + url, {waitUntil: 'load'}); return p;
  };
  const seite = async (size, ls) => { const p = await open(size, '/peak/index.html', ls); await p.waitForFunction(() => window.HFH && HFH.peakGearApi && document.querySelector('#view').children.length && !document.querySelector('#view .pk-laden')); return p; };   // .pk-laden: der Teil der Seite lädt noch
  const S = (p, f, a) => p.evaluate(([f, a]) => (0, eval)(f)(HFH.peakGearApi.S, a), [String(f), a]);
  const clean = (p, t) => ok(!p.errs.length, t + ': kein Fehler auf der Seite' + (p.errs.length ? ': ' + p.errs.slice(0, 2).join(' · ') : ''));

  const meta = async () => {
    const p = await seite(PC, {'peak.tab': '"meta"', 'peak.compact': 'true'});
    await p.click('.pk-two .pk-row .pk-cf'); ok(await p.locator('.pk-two .pk-row.open').count() === 1, 'Meta: ein Klick auf eine Reihe öffnet sie');
    await p.click('[data-mine]'); let s = await S(p, s => ({tab: s.tab, side: s.side, name: s.mineName, six: Object.values(s.mine.slots).filter(Boolean).length}));
    ok(s.tab === 'match' && s.side === 'mine' && /^Meta-Angriff/.test(s.name) && s.six === 6, `Meta: „Als mein Team“ öffnet die Aufstellung mit dem Team (${s.name})`);
    await p.evaluate(() => { HFH.peakGearApi.S.tab = 'meta'; HFH.peakGearApi.render(); }); await p.click('[data-opp]'); s = await S(p, s => ({tab: s.tab, name: s.oppName, six: Object.values(s.opp.slots).filter(Boolean).length}));
    ok(s.tab === 'match' && /^Meta-Verteidigung/.test(s.name) && s.six === 6, `Meta: „Als Gegner“ ebenso (${s.name})`);
    await p.click('#simBtn'); await p.waitForFunction(() => HFH.peakGearApi.S.result && !HFH.peakGearApi.S.busy); const t = await p.evaluate(() => [document.querySelector('#simBtn').textContent.trim(), document.querySelector('#simBtn').disabled, /%/.test(document.querySelector('#results').textContent)]);
    ok(t[0] === 'Simulieren' && !t[1] && t[2], `Aufstellung: nach dem Simulieren steht das Ergebnis da und der Knopf heißt wieder „${t[0]}“`); clean(p, 'Meta und Aufstellung');
  };

  const handy = async () => {
    const p = await seite(HANDY, {'peak.tab': '"meta"', 'peak.compact': 'true'}), sicht = () => p.evaluate(() => [...document.querySelectorAll('.pk-two > .panel')].map(x => x.offsetParent !== null));
    const a = await sicht(); await p.click('[data-pkside="atk"]'); const z = await sicht();
    ok(a.join() === 'true,false' && z.join() === 'false,true', 'Handy: der Schalter wechselt zwischen Verteidigungen und Angriffsteams'); clean(p, 'Handy');
  };

  const coach = async () => {
    const p = await seite(PC, {'peak.tab': '"coach"', 'peak.pcStep': '"eval"', 'peak.pcEffort': '"low"'});
    // Die Rechnung selbst prüft coach-test.cjs. Hier liefert sie auf Zuruf: erst einen Vorschlag, dann einen Fehler. Auf der Seite steht nicht dessen Text, sondern was hilft (hub/klar.js)
    const KLAR = /Das hat nicht geklappt\. |That did not work\. /;
    await p.evaluate(() => { const M = PEAK_META, S = HFH.peakGearApi.S; S.mine = JSON.parse(JSON.stringify(M.atk[0].team)); S.mineName = 'Probe'; HFH.peakGearApi.render(); window.nr = 0;
      HFH.peakCoachRun.run = ({team}) => new Promise((ja, nein) => { const n = ++window.nr; window.weiter = () => n === 1 && window.erst ? ja({base: {v: 0, pm: 1, w: .5, n: 10, wins: 5}, after: null, comboNo: false, near: [], tested: 1, shares: {}, n: 10, combo: [],
        list: [{c: {cat: 'plan', keys: [], needs: [], drops: [], txt: () => 'Probe-Änderung', mut: T => { T.bondStar = 4; }}, d: 1, pm: .1, sure: 1, dw: .1, pmw: .1}]}) : nein(new Error('Probe-Fehler')); }); });
    const bereit = n => p.waitForFunction(n => window.nr === n && window.weiter, n);
    await p.click('#pcGo'); await bereit(1); await p.click('.snav [data-nav="match"]'); const zu = await p.isDisabled('#simBtn'); await p.evaluate(() => window.weiter());
    await p.waitForFunction(() => !HFH.peakGearApi.S.busy); const t = await p.evaluate(() => [document.querySelector('#simBtn').disabled, document.querySelector('#simBtn').textContent.trim(), (document.querySelector('.toast') || {}).textContent || '']);
    ok(zu && !t[0] && t[1] === 'Simulieren', `Team Coach endet, während man woanders ist: „${t[1]}“ geht wieder`); ok(/Team Coach/.test(t[2]) && /Ansehen/.test(t[2]), `und die Seite sagt es: ${t[2]}`);
    await p.click('.toast button'); ok(await S(p, s => s.tab) === 'coach' && KLAR.test(await p.innerText('#view')), 'der Knopf darin führt zum Ergebnis');
    await p.evaluate(() => { window.nr = 0; window.erst = true; }); const vor = await S(p, s => s.mine.bondStar); await p.click('#pcAuto'); await bereit(1); await p.evaluate(() => { window.weiter(); }); await bereit(2); await p.evaluate(() => { window.weiter(); });
    await p.waitForFunction(() => !HFH.peakGearApi.S.busy); const nach = await S(p, s => s.mine.bondStar), text = await p.innerText('#view');
    ok(nach === 4 && KLAR.test(text) && /Probe-Änderung/.test(text) && await p.locator('#pcUndo').count() === 1, 'Automatisch verbessern: nach einem Fehler steht da, was schon übernommen ist, mit „Rückgängig“');
    if (await p.locator('#pcUndo').count()) await p.click('#pcUndo'); ok(await S(p, s => s.mine.bondStar) === vor, 'und „Rückgängig“ stellt das alte Team wieder her');
    // noch einmal, diesmal ist man inzwischen auf der Aufstellung und ändert dort selbst etwas
    await p.evaluate(() => { window.nr = 0; window.weiter = null; }); await p.click('#pcAuto'); await bereit(1); await p.click('.snav [data-nav="match"]'); await p.evaluate(() => { window.weiter(); }); await bereit(2);
    ok(/Team Coach/.test(await p.innerText('#view .teamtabs, #view')) && await p.isDisabled('#simBtn'), 'Automatisch verbessern: wer schon auf der Aufstellung ist, sieht das neue Team sofort');
    await p.evaluate(() => { const S = HFH.peakGearApi.S; S.mine.slots[1].lv = 61; window.weiter(); }); await p.waitForFunction(() => !HFH.peakGearApi.S.busy); await p.click('.snav [data-nav="coach"]');
    ok(await p.locator('#pcUndo').count() === 0 && /währenddessen geändert/.test(await p.innerText('#view')) && await S(p, s => s.mine.slots[1].lv) === 61, 'und wer selbst etwas ändert, verliert es nicht: kein „Rückgängig“ auf den alten Stand'); clean(p, 'Team Coach');
  };

  const bank = async () => {
    const p = await seite(PC, {'peak.tab': '"match"'});
    const alt = await p.evaluate(() => { const A = HFH.peakGearApi, S = A.S, i = PEAK_META.atk.findIndex(c => !c.hist && c.global && (c.team.subs || []).some(s => s.in && A.ch(+s.in).pos !== 'S')), T = S.mine = JSON.parse(JSON.stringify(PEAK_META.atk[i].team)); T.bench = T.bench.filter(Boolean);
      const id = +T.subs.find(s => s.in && A.ch(+s.in).pos !== 'S').in, starter = +T.slots[1].id; T.attackRest = id; T.blockLead = id; T.serveSub = {out: starter, in: id}; S.side = 'mine'; S.pool = 'global'; A.render(); return {id, idx: T.bench.findIndex(q => +q.id === id)}; });
    await p.click(`#court [data-kind="bench"][data-idx="${alt.idx}"]`); const neu = +(await p.locator('#pmodal [data-pid]:not([disabled])').evaluateAll((l, id) => { const S = HFH.peakGearApi.S, T = S.mine, da = [...Object.values(T.slots), T.libero, ...T.bench].filter(Boolean).map(q => +q.id); return l.map(x => x.dataset.pid).find(x => !da.includes(+x)); }, alt.id));
    await p.click(`#pmodal [data-pid="${neu}"]`); const T = await S(p, s => ({rest: +s.mine.attackRest, lead: +s.mine.blockLead, serve: s.mine.serveSub && +s.mine.serveSub.in, ins: s.mine.subs.map(x => +x.in)}));
    ok(T.rest === neu && T.lead === neu && T.serve === neu && T.ins.includes(neu) && !T.ins.includes(alt.id), 'Tausch auf der Bank: Wechsel, Aufschlagwechsel, „Choose Spiker“ und Blockführung nennen den neuen Spieler'); clean(p, 'Tausch');
  };

  const top = async () => {
    const p = await seite(PC, {'peak.tab': '"match"', 'peak.prof': '"best"', 'peak.pool': '"japan"', 'peak.best': '{"mode":"atk","pool":"global","spec":"power"}'}); await p.evaluate(() => { const S = HFH.peakGearApi.S; S.prof = 'best'; HFH.peakGearApi.render(); });
    // das erste Fenster holt sich zuerst den Teil der Meta-Seite (HFH.teil) und geht dann auf
    await p.evaluate(() => document.querySelector('[data-bwhy^="global:"]').click()); await p.waitForSelector('#pmodal .pk-wr b'); await p.evaluate(() => { document.querySelector('#pmodal').innerHTML = ''; });
    // welches Team der Reiter zeigt, sagt die Reihe im Fenster selbst (data-mukey, derselbe Schlüssel wie in der Meta-Liste)
    const r = await p.evaluate(() => { const M = PEAK_META, mittel = glob => { const dj = M.def.map((c, j) => j).filter(j => !M.def[j].hist && (!glob || M.def[j].global)), auto = {}; for (const x of M.resAuto) if (dj.includes(x[1])) (auto[x[0]] = auto[x[0]] || []).push(x[2]);
        return Object.fromEntries(Object.entries(auto).map(([i, l]) => [i, Math.round(100 * l.reduce((a, b) => a + b, 0) / l.length)])); }, gl = mittel(true), jp = mittel(false), out = [];
      for (const b of document.querySelectorAll('[data-bwhy^="global:"]')) { b.click(); const l = document.querySelector('#pmodal .pk-cs'), w = +(document.querySelector('#pmodal .pk-wr b').textContent.match(/\d+/) || [])[0]; document.querySelector('#pmodal').innerHTML = ''; if (!l) continue;
        const dj = M.def.map((c, j) => j).filter(j => !M.def[j].hist && M.def[j].global), i = Object.keys(gl).find(i => M.atk[i].global && Math.round(100 * M.res.filter(x => x[0] === +i && dj.includes(x[1])).reduce((a, x) => a + x[2], 0) / dj.length) === w);
        out.push({text: l.textContent.trim(), w, zahl: +(l.textContent.match(/(\d+) ?%/) || [])[1], gl: gl[i], jp: jp[i]}); }
      return out; });
    ok(r.length > 0 && r.every(x => x.zahl === x.gl) && r.some(x => x.gl !== x.jp), `Top Teams, Global bei Schalter auf Japan: der Wert auf Auto zählt nur Global-Verteidigungen (${r.map(x => `${x.w} %, auf Auto ${x.zahl} %, mit Japan wären es ${x.jp} %`).join('; ')})`); clean(p, 'Top Teams');
  };

  const stelle = async () => {
    const p = await seite(HANDY, {'peak.tab': '"tier"'}); await p.waitForSelector('[data-meine]');   // der Schalter „Nur meine Karten“ lädt nach und zeichnet die Liste noch einmal
    const id = await p.evaluate(() => { const l = [...document.querySelectorAll('[data-tlc]')]; return l[Math.min(l.length - 1, 90)].dataset.tlc; });
    await p.locator(`[data-tlc="${id}"]`).scrollIntoViewIfNeeded(); await p.click(`[data-tlc="${id}"]`); const vor = await p.evaluate(() => Math.round(scrollY));
    await p.locator(`[data-tlid="${id}"]`).first().click(); await p.waitForSelector('#luMine'); await p.waitForFunction(() => (history.state || {}).hfhWin); await p.click('#luMine'); await p.waitForFunction(() => !(history.state || {}).hfhWin); await p.waitForTimeout(250);
    const nach = await p.evaluate(() => [HFH.peakGearApi.S.tab, Math.round(scrollY)]); ok(vor > 800 && nach[0] === 'match' && nach[1] === 0, `Handy: „Als dein Team laden“ aus der Tierliste (${vor} px weit unten) beginnt die Aufstellung oben (${nach[1]} px)`);
    // Neuladen mit offenem Fenster: Der Browser merkt sich die Stelle wieder selbst
    await p.click('#court [data-kind="slot"]'); await p.waitForFunction(() => (history.state || {}).hfhWin); const offen = await p.evaluate(() => history.scrollRestoration); await p.reload({waitUntil: 'load'}); const neu = await p.evaluate(() => history.scrollRestoration);
    ok(offen === 'manual' && neu === 'auto', `Neuladen mit offenem Fenster: Die Seite kommt wieder an ihre Stelle (${offen}, danach ${neu})`); clean(p, 'Fenster und Stelle');
  };

  const hub = async () => {
    const p = await open(HANDY, '/index.html#peak/meta'), fr = () => p.frames().find(f => /\/peak\//.test(f.url())), wo = () => p.evaluate(() => location.hash.slice(1)), tab = () => fr().evaluate(() => HFH.peakGearApi.S.tab);
    const da = async (h, t) => { await p.waitForFunction(h => location.hash === '#' + h, h, {timeout: 6000}).catch(() => {}); await p.waitForTimeout(150); return await wo() === h && await tab() === t; };
    await p.waitForFunction(() => { const f = document.querySelector('main iframe.on'), l = document.querySelector('#load.on'); return f && !l && window.HFHShell && HFHShell.page(); });
    await fr().click('[data-pkside="atk"]'); await fr().click('[data-mine]'); ok(await da('peak/lineup', 'match'), `Hub: „Als mein Team“ zieht die Adresse mit (${await wo()})`);
    await p.goBack(); ok(await da('peak/meta', 'meta'), `Hub: „Zurück“ führt zur Seite davor (${await wo()})`);
    await fr().click('[data-mine]'); await da('peak/lineup', 'match'); await fr().evaluate(() => document.querySelector('.snav [data-nav="tier"]').click()); ok(await da('peak/tierlist', 'tier'), `Hub: danach folgt die Adresse weiter jedem Wechsel (${await wo()})`);
    // voller Verlauf: Fenster öffnen, Team daraus laden, die neue Seite bleibt
    await p.evaluate(() => { for (let i = 0; i < 60; i++) history.pushState(null, '', location.hash); }); await fr().evaluate(() => document.querySelector('.snav [data-nav="tier"]').click()); await da('peak/tierlist', 'tier');
    await fr().evaluate(() => document.querySelector('#view [data-tlc]').click()); await fr().waitForSelector('[data-tlteam]');
    await fr().evaluate(() => document.querySelector('[data-tlteam]').click()); await fr().waitForSelector('#luMine'); await fr().evaluate(() => document.querySelector('#luMine').click()); await p.waitForTimeout(700);
    ok(await da('peak/lineup', 'match'), `Hub: ein Team aus einem Fenster laden bleibt auch bei vollem Verlauf auf der Aufstellung (${await wo()})`);
    // Fenster offen lassen, im Hub woanders hin und zurück, dann schließen
    await fr().click('#court [data-kind="slot"]'); await fr().waitForSelector('#pmodal [data-pid]'); for (const h of ['me/save', 'peak/lineup']) { await p.evaluate(h => { location.hash = h; }, h); await p.waitForTimeout(500); }
    await fr().evaluate(() => { document.querySelector('#pmodal').innerHTML = ''; }); await p.waitForTimeout(600); ok(await da('peak/lineup', 'match'), `Hub: ein Fenster schließen führt nie zu einer anderen Seite (${await wo()})`); clean(p, 'Hub');
  };

  for (const r of await Promise.allSettled([meta(), handy().then(bank).then(stelle), coach(), top().then(hub)])) if (r.status === 'rejected') ok(false, String(r.reason && r.reason.stack || r.reason).split('\n').slice(0, 3).join(' | '));
  await b.close(); server.close(); console.log(bad ? `${bad} Fehler` : 'alles ok'); process.exit(bad ? 1 : 0);
})();
