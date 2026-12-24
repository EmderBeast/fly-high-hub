// CC-Sim, Team Coach (24.12.2026): Passt zusammen, was er zusammen vorschlägt? Der Kader hat von mehreren Charakteren zwei Karten, die nicht im Team
// sind. Jede Änderung einzeln und alle Paare, die er zusammen übernehmen darf: niemand steht doppelt im Team (auch nicht mit einer anderen Karte), und
// Wechsel und Aufschlag-Voreinstellung nennen nur Leute, die dabei sind. Bis zum 24.12. zählten zwei Karten desselben Charakters als zwei Leute.
// Run: node tools/cc/coach-schritte-test.cjs [hub-root]   (braucht playwright, rund 5 s)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };

(async () => {
  await new Promise(k => server.listen(0, '127.0.0.1', k)); const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: 'de-DE', serviceWorkers: 'block' });
  const p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e.message || e)));
  await p.addInitScript(() => { try { localStorage.setItem('hfh-cc-sim-v1:tutOff', 'true'); } catch (e) { /* leere Seite */ } });
  await p.goto(`http://127.0.0.1:${server.address().port}/cc/index.html#coach`, { waitUntil: 'load' }); await p.waitForFunction(() => window.HFH && HFH.ccApi && HFH.ccApi().S && HFH.coachSteps, null, { timeout: 60000 });
  const r = await p.evaluate(() => {
    const A = HFH.ccApi(), D = HFH.DATA, Z = HFH.coachSteps, base = id => D.charById[id].name.replace(/\s*\(.*\)\s*$/, '').trim(), by = new Map(); for (const c of D.characters) if (HFH.isGlobal(c.id) && c.pos !== 'Li') { const k = base(c.id) + '|' + c.pos; by.set(k, [...(by.get(k) || []), c]); }
    const zwei = [...by.values()].filter(l => l.length > 1).slice(0, 6), names = new Set(zwei.map(l => base(l[0].id))), used = new Set(names);
    const pick = pos => { const c = D.characters.find(x => x.pos === pos && HFH.isGlobal(x.id) && !used.has(base(x.id))); used.add(base(c.id)); return c.id; }, mk = id => ({ id, lv: 80, stars: 6, skills: { S1: 3, S2: 3, S3: 3, S4: 4 }, memory: null, pots: [] });
    const ids = ['S', 'WS', 'MB', 'OP', 'WS', 'MB'].map(pick), li = pick('Li'), bank = ['WS', 'MB', 'S'].map(pick), extra = zwei.flatMap(l => l.slice(0, 2).map(c => c.id));
    A.scanImport({ hfhscan: 1, src: 'mitschnitt', players: [...ids, li, ...bank, ...extra].map(mk) });
    const T = A.S.team, P = id => A.clone(A.S.roster[id]); ids.forEach((id, i) => { T.slots[i + 1] = P(id); }); T.libero = P(li); T.liberoFor = 'MB'; T.bench = [...bank.map(P), null, null, null];
    T.subs = [{ afterRally: 2, out: ids[1], in: bank[0] }]; T.serveSub = { out: ids[2], in: bank[1] }; A.save(); A.renderAll();
    const cats = JSON.stringify({ plan: true, chars: true, mem: false, pot: false, coach: false, upg: false }), L = Z.cands(A.clone(T), () => 0).filter(c => ['plan', 'chars'].includes(c.cat));
    const all = U => [...Object.values(U.slots), U.libero, ...(U.bench || [])].filter(Boolean).map(x => +x.id);
    const fehler = U => { const l = all(U), feld = Object.values(U.slots).filter(Boolean).map(x => +x.id), e = []; if (new Set(l.map(base)).size < l.length) e.push('doppelt'); if ((U.bench || []).filter(Boolean).length > 6) e.push('bank');
      for (const s of (U.subs || []).filter(s => s.in && s.out)) if (!l.includes(+s.in) || !l.includes(+s.out)) e.push('wechsel'); const v = U.serveSub; if (v && (!feld.includes(+v.out) || !l.includes(+v.in) || feld.includes(+v.in))) e.push('aufschlag'); return e; };
    const z = { n: L.length, chars: L.filter(c => c.cat === 'chars').length, paare: 0, einzeln: {}, zusammen: {}, bsp: {}, extra: extra.length }, note = (o, e, t) => e.forEach(k => { o[k] = (o[k] || 0) + 1; if (!z.bsp[k]) z.bsp[k] = t; });
    if (fehler(T).length) z.vorher = fehler(T);
    for (const c of L) { const U = A.clone(T); c.mut(U); note(z.einzeln, fehler(U), c.txt()); }
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { if (Z.clash(L[i], L[j])) continue; z.paare++; const U = A.clone(T); L[i].mut(U); L[j].mut(U); note(z.zusammen, fehler(U), L[i].txt() + ' + ' + L[j].txt()); }
    return z;
  });
  const zahl = o => Object.entries(o).map(([k, n]) => `${k} ${n}-mal (z. B. „${r.bsp[k].slice(0, 170)}“)`).join(', ');
  ok(!r.vorher && r.chars > 20 && r.extra >= 8, `Team mit Wechsel und Aufschlag-Voreinstellung, dazu ${r.extra} Karten von ${r.extra / 2} Charakteren nur im Kader`);
  ok(!Object.keys(r.einzeln).length, `${r.n} Änderungen einzeln: jede lässt sich so aufstellen${Object.keys(r.einzeln).length ? ', aber ' + zahl(r.einzeln) : ''}`);
  ok(!Object.keys(r.zusammen).length, `${r.paare} Paare zusammen ebenso${Object.keys(r.zusammen).length ? ', aber ' + zahl(r.zusammen) : ''}`);
  ok(!errs.length, 'keine Seitenfehler' + (errs.length ? ': ' + errs[0].slice(0, 160) : ''));
  await b.close(); server.close(); console.log(fail ? `\n${fail} Fehler` : '\nalles in Ordnung'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
