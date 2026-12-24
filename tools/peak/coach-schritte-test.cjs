/* Team Coach für Peak: Lässt sich jeder Schritt so ins Spiel übernehmen? (24.12.2026)   node tools/peak/coach-schritte-test.cjs [hub-root]   (braucht playwright, rund 20 s)
   Für jedes Angriffsteam der Meta (und dasselbe Team mit nur vier Leuten auf der Bank) jeden Schritt, den der Coach probiert, einzeln und in Paaren und Sechsern, die er zusammen übernehmen darf:
   - höchstens sechs auf der Bank: Bis zum 24.12. setzte „Neuer Wechsel“ einen siebten auf eine volle Bank. Nach dem Neuladen war er weg, der Wechsel blieb stehen
   - niemand doppelt, auch nicht als andere Karte desselben Charakters
   - jeder Wechsel und die Aufschlag-Voreinstellung nennen Leute, die im Team sind, und höchstens vier Wechsel
   - was dabei steht, geschieht auch: Kein Schritt, der mit den anderen zusammen nichts mehr ändert
   Dazu: Eine andere Karte desselben Charakters (Kenma Term-End statt Kenma) schlägt er auch vor. */
'use strict';
const {chromium} = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml'};
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, {'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream'}); fs.createReadStream(f).pipe(r);
});
let bad = 0; const ok = (x, t) => { if (!x) bad++; console.log((x ? 'ok   ' : 'FEHLER ') + t); };

(async () => {
  await new Promise(done => server.listen(0, '127.0.0.1', done)); const b = await chromium.launch(), c = await b.newContext({viewport: {width: 1280, height: 720}, serviceWorkers: 'block', locale: 'de-DE'}), p = await c.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(() => { try { localStorage.setItem('hfh:lang', 'de'); } catch (e) { /* leere Seite */ } });
  await p.goto(`http://127.0.0.1:${server.address().port}/peak/index.html`, {waitUntil: 'load'}); await p.waitForFunction(() => window.HFH && HFH.peakGearApi && HFH.peakCoach, null, {timeout: 60000});
  const r = await p.evaluate(() => {
    const orig = HFH.peakCoach; let M = null; HFH.peakCoach = api => (M = orig(api)); HFH.peakGearApi.S.tab = 'coach'; HFH.peakGearApi.render(); if (!M) return {err: 'Coach nicht geladen'};
    const {S, META, ch} = HFH.peakGearApi, clone = o => JSON.parse(JSON.stringify(o)), base = id => ch(id).name.replace(/\s*\(.*\)\s*$/, '').trim().toUpperCase(), bench = T => (T.bench || []).filter(Boolean);
    const all = T => [...Object.values(T.slots), T.libero, ...bench(T)].filter(Boolean).map(x => +x.id);
    const fehler = T => { const ids = all(T), court = Object.values(T.slots).map(x => +x.id), b = bench(T).map(x => +x.id), e = [], subs = T.subs || [], v = T.serveSub;
      if (b.length > 6) e.push('bank'); if (new Set(ids.map(base)).size < ids.length) e.push('doppelt'); if (subs.length > 4) e.push('wechsel');
      if (subs.some(s => !b.includes(+s.in) || !(court.includes(+s.out) || subs.some(o => +o.in === +s.out)))) e.push('plan'); if (v && (!court.includes(+v.out) || !b.includes(+v.in))) e.push('aufschlag'); return e; };
    let seed = 7; const rnd = n => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return (seed >>> 8) % n; };
    const z = {teams: 0, steps: 0, mix: 0, einzeln: {}, zusammen: {}, nichts: 0, bsp: {}, neu: 0, neuVoll: 0, version: 0}, note = (o, e, txt) => e.forEach(k => { o[k] = (o[k] || 0) + 1; if (!z.bsp[k]) z.bsp[k] = txt; });
    M.state.mode = 'atk'; M.state.cats = {plan: true, chars: true, mem: false, pot: false, coach: false, upg: false};
    for (const pool of ['global', 'japan']) for (const {m, kurz} of META.atk.filter(m => !m.hist && (pool === 'japan' || all(m.team).every(HFH.isGlobal))).flatMap(m => [{m}, {m, kurz: true}])) {
      S.pool = pool; const T = clone(m.team); if (kurz) { const need = new Set([...(T.subs || []).map(s => +s.in), ...(T.serveSub ? [+T.serveSub.in] : [])]); T.bench = bench(T).sort((a, b) => need.has(+b.id) - need.has(+a.id)).slice(0, 4); }
      if (fehler(T).length) { z.vorher = (z.vorher || []).concat(m.name + ': ' + fehler(T)); continue; }
      const L = M.steps(T, {}), voll = bench(T).length === 6; z.teams++; z.steps += L.length;
      const los = (U, c) => { const k = JSON.stringify(U); c.mut(U); return JSON.stringify(U) !== k; };
      const geht = L.filter(c => { const U = clone(T); let ch = false; try { ch = los(U, c); } catch (e) { return false; } if (!ch) return false; note(z.einzeln, fehler(U), c.txt()); if (c.keys.some(k => /^sub\+/.test(k))) { z.neu++; if (voll) z.neuVoll++; } return true; });
      z.version += geht.filter(c => c.cat === 'chars' && c.drops.some(d => base(d) === base(c.pid))).length;
      // zusammen: so, wie der Coach es tut (passt nicht zu einem früheren Schritt oder geht nicht: weglassen)
      for (let i = 0; i < 400; i++) { let U = clone(T); const take = [], n = i % 2 ? 2 : 6;
        for (let j = 0; j < 40 && take.length < n; j++) { const c = geht[rnd(geht.length)]; if (take.includes(c) || take.some(x => M.clashes(x, c))) continue; const V = clone(U); let chg; try { chg = los(V, c); } catch (e) { continue; } if (!chg) z.nichts++; U = V; take.push(c); }
        z.mix++; note(z.zusammen, fehler(U), take.map(c => c.txt()).join(' + ')); }
    }
    return z;
  });
  if (r.err) ok(false, r.err); else {
    const zahl = o => Object.entries(o).map(([k, n]) => `${k} ${n}-mal`).join(', '), bsp = o => { const k = Object.keys(o)[0]; return k ? ` (z. B. „${r.bsp[k].slice(0, 160)}“)` : ''; };
    ok(!r.vorher, 'alle Meta-Teams sind so aufstellbar' + (r.vorher ? ': ' + r.vorher.slice(0, 3).join(' · ') : ''));
    ok(!Object.keys(r.einzeln).length, `${r.steps} einzelne Schritte an ${r.teams} Teams: jeder lässt sich so aufstellen${Object.keys(r.einzeln).length ? ', aber ' + zahl(r.einzeln) + bsp(r.einzeln) : ''}`);
    ok(!Object.keys(r.zusammen).length, `${r.mix} Kombinationen aus zwei und sechs Schritten ebenso${Object.keys(r.zusammen).length ? ', aber ' + zahl(r.zusammen) + bsp(r.zusammen) : ''}`);
    ok(!r.nichts, `jeder Schritt ändert auch zusammen mit den anderen noch etwas${r.nichts ? ', aber ' + r.nichts + '-mal nicht' : ''}`);
    ok(r.neu > 0 && r.neuVoll > 0, `neue Wechsel gibt es weiter (${r.neu}), auch bei voller Bank (${r.neuVoll}): Dort macht jemand Platz, der nicht spielt`);
    ok(r.version > 0, `eine andere Karte desselben Charakters gehört dazu (${r.version}-mal)`);
  }
  ok(!errs.length, 'keine Seitenfehler' + (errs.length ? ': ' + errs[0].slice(0, 160) : ''));
  await b.close(); server.close(); console.log(bad ? `\n${bad} FEHLER` : '\nalles in Ordnung'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
