// Team-Bild auf der Peak-Seite (peak/peak-teambild.js + cc/teamshot.js, 25.12.2026). Run: node tools/peak/teambild-test.cjs [hub-root]   (braucht playwright)
//   1. Angriff: Feld mit Wechsel-Pfeilen, Memory und Resonanz bei jedem Spieler, Durchschnitt, leichtester und schwerster Gegner mit der Zahl der Matches,
//      und die Zahlen im Bild sind die der Rechnung. Nachgerechnet wird mit dem Match der Seite, ohne das Skript
//   2. Verteidigung: die Gewinnchance ist die der Verteidigung, die Specialty steht im Bild, Wechsel und „Choose Spiker“ nicht (die gibt es dort im Spiel nicht)
//   3. Die vier Knöpfe auf dem Feld liegen nebeneinander, die Namen unter „Top Teams“ stoßen nicht an das „?“
//   4. „Teamcode“: Code und Link stehen im Fenster, beides lässt sich kopieren, dasselbe Team gibt denselben Code, ein unbekannter Code wird gemeldet
//   5. Kurzlink /t/<id>: functions/t/[id].js führt ein Peak-Team auf die Aufstellung, Angriff und Verteidigung jeweils auf ihre Seite
'use strict';
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), EACH = 4;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
let fail = 0; const ok = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (c || x === undefined ? '' : ': ' + JSON.stringify(x).slice(0, 300))); if (!c) fail++; };

(async () => {
  await new Promise(k => server.listen(0, '127.0.0.1', k)); const BASE = `http://127.0.0.1:${server.address().port}`, b = await chromium.launch(), errs = [];
  const open = async (def, phone, ort) => {
    const c = await b.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 900 }, isMobile: !!phone, hasTouch: !!phone, serviceWorkers: 'block', locale: 'de-DE' }), p = await c.newPage(); p.on('pageerror', e => errs.push(String(e.message || e)));
    await p.addInitScript(m => { const set = (k, x) => localStorage.setItem(k, JSON.stringify(x)); localStorage.setItem('hfh:lang', 'de'); set('peak.lang', 'de'); set('peak.tab', 'match'); set('peak.prof', 'acc'); set('peak.pool', 'global'); set('peak.best', { mode: m ? 'def' : 'atk', pool: 'japan', spec: 'power' }); }, def);
    await p.goto(ort || BASE + '/peak/index.html', { waitUntil: 'load' }); await p.waitForSelector('#court .bslot', { timeout: 60000 }); await p.waitForSelector('#court .com-b', { timeout: 60000 }); return p;
  };
  // baut das Bild und liest es, bevor es abfotografiert wird: das Feld aus courtStage, die Kästen aus der Seite (.ts-box)
  const read = p => p.evaluate(async EACH => {
    await HFH.teil('bild'); HFH_SHOT_PEAK.field({ each: EACH }); const seen = {};
    const watch = new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(n => { if (n.className === 'ts-box') seen.box = n.cloneNode(true); }))); watch.observe(document.body, { childList: true });
    await HFH_SHOT_PEAK.fresh(); const st = HFH_SHOT_PEAK.state(), R = st.result, c = HFH_TEAMSHOT.stage(), all = [...Object.values(st.team.slots), st.team.libero, ...(st.team.bench || [])].filter(Boolean);
    const court = { cards: c.stage.querySelectorAll('.bslot').length, heads: c.stage.querySelectorAll('.bdot').length, mem: c.stage.querySelectorAll('.tsc-m').length, arrows: c.stage.querySelectorAll('.tsc-arr g').length, lines: c.stage.querySelectorAll('.ls-line').length, r: [...c.stage.querySelectorAll('.tsc-r')].map(x => x.textContent) }; c.root.remove();
    const q = await HFH_TEAMSHOT.build(Object.fromEntries(HFH_TEAMSHOT.parts.map(k => [k, true]))); watch.disconnect();
    // dieselben Matches noch einmal, nur mit dem Match der Seite
    const a = HFH.peakGearApi, S = a.S, def = S.side === 'opp', T = a.withCheer(def ? S.opp : a.engineTeam(S.mine)), rk = a.onServer('japan', a.ranking), rules = { target: 5, winBy: 1, region: 'jp' };
    const own = (def ? rk.atk : rk.def).slice(0, 8).map(x => { const o = a.withCheer((def ? a.META.atk[x.i] : a.META.def[x.j]).team); let w = 0; for (let i = 0; i < EACH; i++) { const r = new HFH.PvP(HFH.DATA, def ? o : T, def ? T : o, rules, 1000 + i).run(); if (r.win ? !def : def) w++; } return w; });
    const t = k => [...seen.box.querySelectorAll(k)].map(x => x.textContent.trim());
    return { png: q.blob.size, name: q.name, court, all: all.length, bench: st.team.bench.filter(Boolean).length, withMem: all.filter(x => x.memory).length, subs: (st.team.subs || []).filter(x => x.in && x.out).length, best: st.spec.best, own, w: R.list.map(o => o.w), n: R.n,
      heads: t('h3'), box: t('.ts-s b'), sub: t('.ts-sch span')[0], rows: t('.tp-r > b'), faces: [...seen.box.querySelectorAll('.tp-r')].map(x => x.querySelectorAll('.ts-face').length), spec: t('.ts-spec') };
  }, EACH);
  const pc = v => Math.round(v * 100) + ' %';
  const common = (r, who) => {
    ok(r.png > 1e5, who + ': das Bild entsteht'); ok(r.court.cards === 7 && r.court.heads === r.bench, who + ': sieben Karten und die Bank', r.court);
    ok(r.court.mem === r.withMem && r.court.r.length === r.bench && r.court.r.every(x => /^R[0-6]$/.test(x)), who + ': Memory bei jedem, Resonanz auf der Bank', r.court); ok(r.court.lines === 1, who + ': oben links nur die eigene Specialty');
    ok(r.w.join() === r.own.join(), who + ': die Siege stimmen mit einer eigenen Rechnung überein', [r.w, r.own]);
    const sum = r.own.reduce((x, y) => x + y, 0) / (8 * EACH); ok(r.box.join() === [sum, Math.max(...r.own) / EACH, Math.min(...r.own) / EACH].map(pc).join(), who + ': Durchschnitt, leichtester und schwerster Gegner stehen im Bild', r.box);
    ok(r.sub.includes(`${8 * EACH} simulierte Matches`) && r.sub.includes('Japan'), who + ': Zahl der Matches und Server', r.sub); ok(r.rows.join() === r.own.map(x => pc(x / EACH)).join() && r.faces.every(n => n === 7), who + ': eine Zeile je Gegner', [r.rows, r.faces]);
    ok(r.heads.includes('Specialty') && r.spec[0].includes('Power'), who + ': die Specialty steht im Bild', r.spec);
  };
  let links = [];
  // der Link-Dienst läuft hier nicht: /api/share wird nachgestellt, gezählt wird, wie oft ein neuer Link angelegt wird
  const teamCode = async p => {
    let posts = 0, body = null;
    await p.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await p.route('**/api/share', r => { posts++; body = JSON.parse(r.request().postData()); r.fulfill({ contentType: 'application/json', body: JSON.stringify({ id: 'abc2def', url: BASE + '/t/abc2def' }) }); });
    await p.route('**/api/share/zzzzzzz', r => r.fulfill({ status: 404, contentType: 'application/json', body: '{"error":"not_found"}' }));
    const make = async () => { await p.click('#sbCode'); await p.waitForSelector('.tsc-code:not([hidden])', { timeout: 60000 }); };
    await make();
    ok(await p.textContent('.tsc-id') === 'abc2def' && (await p.textContent('.tsc-url')).endsWith('/t/abc2def'), 'Teamcode: Code und Link stehen im Fenster');
    ok(body && body.app === 'peak' && body.team && body.team.slots && /^data:image\/jpeg/.test(body.img || ''), 'Teamcode: Team und Vorschaubild gehen an den Link-Dienst');
    const clip = () => p.evaluate(() => navigator.clipboard.readText());
    ok((await clip()).endsWith('/t/abc2def'), 'Teamcode: der Link liegt gleich in der Zwischenablage');
    await p.click('[data-copy="id"]'); await p.waitForTimeout(100); ok(await clip() === 'abc2def', 'Teamcode: „Code kopieren“');
    await p.fill('.tsc-open input', 'zzzzzzz'); await p.click('.tsc-open button'); await p.waitForFunction(() => document.querySelector('.tsc-err').textContent, null, { timeout: 10000 });
    ok((await p.textContent('.tsc-err')).includes('gibt es nicht'), 'Teamcode: unbekannter Code wird gemeldet');
    await p.click('.tsd-x'); await make(); ok(posts === 1, 'Teamcode: dasselbe Team, derselbe Code, kein neuer Link', posts); await p.click('.tsd-x');
  };
  await Promise.all([false, true].map(async def => {
    const p = await open(def); await p.click('[data-prof="best"]'); const r = await read(p), who = def ? 'Verteidigung' : 'Angriff'; common(r, who);
    if (def) ok(r.court.arrows === 0 && !r.heads.some(h => /Wechsel \(|Im Match/.test(h)) && r.sub.includes('Angriffe'), 'Verteidigung: keine Wechsel, kein „Choose Spiker“, gegen Angriffe', r.heads);
    else ok(r.subs > 0 && r.court.arrows === r.subs && r.heads.some(h => h.startsWith('Wechsel (')) && r.heads.includes('Im Match') && r.sub.includes('Verteidigungen'), 'Angriff: ein Pfeil je Wechsel, dazu die Liste und „Im Match“', [r.subs, r.court.arrows, r.heads]);
    links.push(await p.evaluate(() => { const st = HFH_SHOT_PEAK.state(); return { app: 'peak', name: st.name, team: JSON.stringify(HFH_SHOT_PEAK.pack(st)) }; }));
    if (!def) {
      const lay = await p.evaluate(() => { const box = x => x.getBoundingClientRect(), cut = [...document.querySelectorAll('.pk-best .tt-wrap')].filter(w => { const s = w.querySelector('.tt span'), q = w.querySelector('.tt-why'); return q && box(s).right > box(q).left; }).map(w => w.innerText);
        const bs = [...document.querySelectorAll('#court .tshot-w button')].map(box); return { cut, n: bs.length, over: bs.some((r, i) => i && r.left < bs[i - 1].right) }; });
      ok(!lay.cut.length, 'die Namen unter „Top Teams“ enden vor dem „?“', lay.cut); ok(lay.n === 4 && !lay.over, 'vier Knöpfe nebeneinander', lay);
      await teamCode(p);
      // Handy: dieselben Knöpfe, und das Fenster passt auf den Bildschirm
      const h = await open(false, true); await h.click('#sbShot'); await h.waitForSelector('.tsd-box', { timeout: 30000 }); const w = await h.evaluate(() => { const r = document.querySelector('.tsd-box').getBoundingClientRect(); return [r.left >= 0, r.right <= innerWidth, r.top >= 0, r.bottom <= innerHeight, document.querySelectorAll('.tsd [data-k]').length]; });
      ok(w.slice(0, 4).every(Boolean) && w[4] === 9, 'Handy: das Fenster mit neun Häkchen passt auf den Bildschirm', w); await h.context().close();
    }
    if (!def) { // wer während der Rechnung auf einen anderen Reiter oder zum Gegner geht, bekommt kein halbes Bild
      for (const [wie, weg] of [['auf einen anderen Reiter', () => { const { S, render } = HFH.peakGearApi; S.tab = 'rules'; render(); }], ['zum anderen Team', () => { const { S, render } = HFH.peakGearApi; S.side = 'opp'; render(); }]]) {
        await p.evaluate(() => { const { S, render } = HFH.peakGearApi; S.tab = 'match'; S.side = 'mine'; render(); }); await p.waitForSelector('#court .bslot');
        const g = await p.evaluate(async ([weg, n]) => { HFH_SHOT_PEAK.field({ top: 2, each: 40 + n }); const q = HFH_TEAMSHOT.build({ court: true }).then(() => 'Bild', e => e.gone ? 'gone' : String(e)); (0, eval)('(' + weg + ')()'); return q; }, [String(weg), wie.length]);
        ok(g === 'gone', `während der Rechnung ${wie}: kein Bild`, g);
      }
    }
    await p.context().close();
  }));
  // Kurzlink: der echte Code der Function mit einer nachgestellten Datenbank
  const fn = await import(pathToFileURL(path.join(ROOT, 'functions/t/[id].js')).href);
  const go = async row => { const r = await fn.onRequest({ request: new Request('https://hub.test/t/abcdefg?ref=discord'), params: { id: 'abcdefg' }, env: { ACCOUNTS_DB: { prepare: () => ({ bind: () => ({ first: async () => row }) }) } } }); return (/http-equiv="refresh" content="0;url=([^"]+)"/.exec(await r.text()) || [])[1].replace(/&amp;/g, '&'); };
  ok(await go({ app: 'cc', name: 'X', has: 1 }) === 'https://hub.test/?ref=discord#t/abcdefg', 'Kurzlink: ein CC-Team geht wie bisher in den CC-Simulator');
  await Promise.all(links.map(async row => {
    const T = JSON.parse(row.team), u = new URL(await go(row)), opp = T.side === 'opp'; ok(u.hash === '#peak/lineup' && u.href.length < 4000, 'Kurzlink: ein Peak-Team geht zur Peak-Aufstellung', [u.hash, u.href.length]);
    const p = await open(false, false, BASE + '/peak/index.html?team=' + u.searchParams.get('team')); await p.waitForFunction(() => /Link/.test(document.querySelector('.toast') ? document.querySelector('.toast').textContent : ''), null, { timeout: 30000 });
    const s = await p.evaluate(() => { const S = HFH.peakGearApi.S; return { side: S.side, name: S.side === 'opp' ? S.oppName : S.mineName, ids: Object.values(S[S.side].slots).map(x => x.id), mem: Object.values(S[S.side].slots).map(x => x.memory && x.memory.id) }; });
    ok(s.side === T.side && s.name === row.name + ' (Link)' && s.ids.join() === Object.values(T.slots).map(x => x.id).join() && s.mem.join() === Object.values(T.slots).map(x => x.memory && x.memory.id).join(), `Kurzlink: ${opp ? 'Verteidigung' : 'Angriff'} liegt auf ihrer Seite, mit Karten und Memories`, s); await p.context().close();
  }));
  ok(!errs.length, 'keine Fehler auf der Seite', errs.slice(0, 3));
  await b.close(); server.close(); console.log(fail ? `\n${fail} FEHLER` : '\nalles in Ordnung'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
