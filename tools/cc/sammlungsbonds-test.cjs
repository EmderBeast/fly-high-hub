// CC-Sim, Sammlungs-Bonds automatisch aus dem Inventar (23.12.2026): Es zählt, wer unter „Spieler, die du hast“ angehakt ist, mit seinen
// Sternen (oder seinem Level); ohne Häkchen gilt die Stufe für alle Bonds. Und die Seite zeigt die Stufe, mit der sie rechnet.
// Run: node tools/cc/sammlungsbonds-test.cjs [hub-root]   (braucht playwright). Ohne private Daten: ein leeres Konto, die Karten sucht sich
// der Test selbst (zwei Bonds mit je zwei Mitgliedern, die in keinem anderen Bond stören, und sechs Starter).
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
(async () => {
  await new Promise(k => server.listen(0, '127.0.0.1', k)); const BASE = `http://127.0.0.1:${server.address().port}`;
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: 'de-DE', serviceWorkers: 'block' });
  const p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e.message || e)));
  await p.addInitScript(() => { try { localStorage.setItem('hfh-cc-sim-v1:tutOff', 'true'); localStorage.setItem('hfh:lang', 'de'); } catch (e) {} });
  await p.goto(BASE + '/cc/index.html#lineup', { waitUntil: 'load' });
  await p.waitForFunction(() => window.HFH && HFH.ccApi && HFH.ccApi().S && document.getElementById('sbPick'), null, { timeout: 60000 }); await p.waitForTimeout(800);
  // the level the match counts with (null: nothing computed)
  const lv = id => p.evaluate(x => HFH.collLevel(HFH.ccApi().simTeam(), x), id), auto = () => p.evaluate(() => !!HFH.ccApi().simTeam().collAuto);
  ok(!await auto() && await p.evaluate(() => HFH.DATA.collections.every(x => HFH.collLevel(HFH.ccApi().simTeam(), x.id) === 0)), 'neuer Besucher: nichts berechnet, alle Bonds auf der Standard-Stufe (aus)');

  // two bonds of two cards that exist in Global, no card in both; six starters who are in neither
  const W = await p.evaluate(() => {
    const A = HFH.ccApi(), S = A.S, two = HFH.DATA.collections.map(x => ({ id: x.id, ids: Object.keys(x.chars).map(Number), name: x.name.de || x.name.en })).filter(x => x.ids.length === 2 && x.ids.every(id => A.ch(id) && HFH.isGlobal(id) && A.ch(id).pos !== 'Li'));
    const a = two[0], z = two.find(x => !x.ids.some(id => a.ids.includes(id))), no = [...a.ids, ...z.ids], names = new Set(no.map(id => A.ch(id).name.split(' (')[0]));
    const st = []; for (const x of A.D().characters) { if (st.length === 6) break; const n = x.name.split(' (')[0]; if (!HFH.isGlobal(x.id) || x.pos === 'Li' || no.includes(x.id) || names.has(n)) continue; names.add(n); st.push(x.id); }
    const pl = (id, stars) => { const q = A.newPlayer(id); delete q.fresh; if (stars) q.stars = stars; return q; };
    st.forEach((id, i) => { S.team.slots[i + 1] = pl(id); }); z.ids.forEach((id, i) => { S.roster[id] = pl(id, i ? 3 : 6); }); A.save(); A.renderAll();
    return { a, z };
  });
  ok(await lv(W.z.id) === 2, `eingestellt mit 6 und 3 Sternen: „${W.z.name}“ Lv ${await lv(W.z.id)} (der niedrigste Rang)`);
  const chars = async () => { await p.evaluate(() => HFH.ccApi().setNav('inv')); await p.waitForTimeout(150); await p.click('[data-ivtab="chars"]'); await p.waitForSelector('#aiCgrid .ai-cw'); };
  const mark = async id => { await p.click(`[data-aic="${id}"] > .pcard`); await p.waitForTimeout(60); return p.evaluate(x => document.querySelector(`[data-aic="${x}"] > .pcard`).getAttribute('aria-pressed') === 'true', id); };
  // the page of the Team Coach loads its parts when it is opened for the first time
  const bonds = async () => { await p.evaluate(() => HFH.ccApi().setNav('coach')); await p.waitForSelector('[data-aistep][title="Bonds"]', { timeout: 60000 }); await p.evaluate(() => document.querySelector('[data-aistep][title="Bonds"]').click()); await p.waitForTimeout(150);
    await p.click('[data-aig="bkind"][data-aiv="coll"]'); await p.waitForTimeout(100); await p.click('[data-aig="bshow"][data-aiv="all"]'); await p.waitForTimeout(150); };
  // what the list shows for a bond: the level, and the members marked as missing
  const shown = w => p.evaluate(w => { const r = [...document.querySelectorAll('.ai-bd')].find(x => x.querySelector('b').textContent === w.name && w.ids.every(id => x.innerText.includes(HFH.shortName(HFH.ccApi().ch(id).name)))); if (!r) return null; const s = r.querySelector('select'), t = (s ? s.selectedOptions[0].textContent : (r.querySelector('.ai-bdauto') || {}).textContent) || '';
    return { t, n: /^aus/.test(t) ? 0 : +(t.match(/Lv (\d)/) || [])[1], miss: r.querySelectorAll('.miss').length, id: s && s.dataset.aib }; }, w);

  // ---- the marks
  await chars(); const m1 = await mark(W.a.ids[0]), l1 = await lv(W.a.id), m2 = await mark(W.a.ids[1]), l2 = await lv(W.a.id);
  ok(m1 && m2 && l1 === 0 && l2 === 5, `nur angehakt: „${W.a.name}“ erst mit beiden Mitgliedern an (Lv ${l1} → Lv ${l2}, wie Level 80)`);
  await bonds(); let v = await shown(W.a); ok(v && v.n === l2, `Team Coach zeigt „${v && v.t}“`);
  await chars(); await mark(W.a.ids[1]); const l3 = await lv(W.a.id); await bonds(); v = await shown(W.a);
  ok(l3 === 0 && v && v.n === 0 && v.miss === 1, `Häkchen weg: aus, und die Liste zeigt, wer fehlt (${v && v.miss})`);
  await chars(); const on = await p.evaluate(id => document.querySelector(`[data-aic="${id}"] > .pcard`).getAttribute('aria-pressed') === 'true', W.z.ids[1]); if (!on) await mark(W.z.ids[1]);
  await mark(W.z.ids[1]); const l4 = await lv(W.z.id); await mark(W.z.ids[1]); const l5 = await lv(W.z.id);
  ok(l4 === 0 && l5 === 2, `Häkchen weg bei einem eingestellten Spieler: aus (Lv ${l4}), wieder an: Lv ${l5}`);

  // ---- by hand upwards, and back
  await bonds(); v = await shown(W.z); if (v && v.id) { await p.selectOption(`[data-aib="${v.id}"]`, '4'); await p.waitForTimeout(100); }
  const l6 = await lv(W.z.id), rs = await p.locator('#aiBreset').count(); if (rs) await p.click('#aiBreset'); ok(l6 === 4 && rs && await lv(W.z.id) === 2, `von Hand höher (Lv ${l6}), „Eigene Stufen zurücksetzen“ führt zurück auf Lv ${await lv(W.z.id)}`);
  ok(await p.locator('#aiCdef').count() === 0, 'die Stufe für alle Bonds steht nicht da, wo sie nichts bewirkt');

  // ---- nobody marked: the level for all bonds
  await chars(); await p.click('#aiCnone'); await p.waitForTimeout(150); await bonds(); const all = await p.locator('#aiCdef').count(); if (all) await p.selectOption('#aiCdef', '3'); await p.waitForTimeout(100);
  ok(all && await lv(W.a.id) === 3 && await lv(W.z.id) === 3, `niemand angehakt: die Stufe für alle gilt (Lv ${await lv(W.a.id)})`);

  // ---- from the game: the levels are read there, also where a member is missing today
  await p.evaluate(ids => { const rec = {}; HFH.DATA.collections.forEach(x => Object.keys(x.chars).forEach(id => { rec[id] = 4; })); HFH.ccApi().scanImport({ hfhscan: 1, src: 'mitschnitt', records: rec, players: ids.map(id => ({ id, lv: 80, stars: 6 })) }); }, W.z.ids);
  await p.waitForTimeout(300); await bonds(); const g = await p.evaluate(() => { const T = HFH.ccApi().simTeam(), byName = new Map(); HFH.DATA.collections.forEach(x => { const n = x.name.de || x.name.en; byName.set(n, [...(byName.get(n) || []), HFH.collLevel(T, x.id)]); });
    let bad = 0, n = 0; document.querySelectorAll('.ai-bd').forEach(r => { const s = r.querySelector('select'), t = s ? s.selectedOptions[0].textContent : r.querySelector('.ai-bdauto').textContent, l = /^aus/.test(t) ? 0 : +(t.match(/Lv (\d)/) || [])[1]; n++; if (!byName.get(r.querySelector('b').textContent).includes(l)) bad++; }); return { n, bad }; });
  ok(g.n > 100 && !g.bad, `aus dem Spiel gelesen: bei ${g.n - g.bad} von ${g.n} Bonds steht die Stufe, mit der gerechnet wird`);

  // ---- the hint in step 1 names the right step
  await p.click('[data-aistep="0"]'); await p.waitForTimeout(150); const st = await p.evaluate(() => ({ t: [...document.querySelectorAll('.ai-p')].map(x => (x.innerText.match(/in Schritt (\d)/) || [])[1]).filter(Boolean)[0], n: [...document.querySelectorAll('[data-aistep]')].findIndex(x => x.title === 'Bonds') + 1, has: document.querySelectorAll('.blist .bl').length }));
  ok(!st.has || +st.t === st.n, `Schritt 1 verweist auf Schritt ${st.t || '–'} (Bonds ist Schritt ${st.n})`);
  ok(!errs.length, 'keine Seitenfehler' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); server.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
