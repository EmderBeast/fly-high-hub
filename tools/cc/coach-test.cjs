// CC-Sim, Team Coach (23.12.2026): läuft bis zum Ende, findet auch ein ganzes Lineup aus dem Inventar, und jede gezeigte Zahl hat danach noch
// einmal 100 neue Matches gespielt („Ehrliche Zahlen“): aus wie vielen Matches sie stammt, wie genau sie ist, und „zu knapp“, wenn es Zufall
// sein kann. Dazu dasselbe für das Ergebnis von „Simulieren“, die Zeile „zum letzten Lauf“ und die Liste „Was die Fähigkeiten bringen“.
// Run: node tools/cc/coach-test.cjs [hub-root]   (braucht playwright). Ohne private Daten: ein schwaches Team, starke Spieler nur im Kader.
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
// auf dem Feld: Karasunos SR- und SSR-Karten; im Kader, aber nicht im Team: vier SP- und UR-Karten auf denselben Positionen
const WEAK = [1101, 1102, 1103, 1104, 1105, 1106], STRONG = [5602, 5701, 5203, 5503, 5201];
const player = id => ({ id, lv: 80, stars: 6, skills: { S1: 3, S2: 3, S3: 3, S4: 4 }, memory: null, pots: [] });

(async () => {
  await new Promise(k => server.listen(0, '127.0.0.1', k)); const BASE = `http://127.0.0.1:${server.address().port}`;
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: 'de-DE', serviceWorkers: 'block' });
  const p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e.message || e))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 300)); });
  await p.addInitScript(() => { try { const s = (k, v) => localStorage.setItem('hfh-cc-sim-v1:' + k, JSON.stringify(v)); s('tutOff', true); s('aiStepK', 'eval'); s('aiEffort', 0); s('runs', 60); s('aiCats', { plan: true, chars: true, mem: false, pot: false, coach: false, upg: false }); localStorage.setItem('hfh:lang', 'de'); } catch (e) {} });
  await p.goto(BASE + '/cc/index.html#lineup', { waitUntil: 'load' });
  await p.waitForFunction(() => window.HFH && HFH.ccApi && HFH.ccApi().S && document.getElementById('sbPick'), null, { timeout: 60000 }); await p.waitForTimeout(600);
  // je Position die ersten sechs Karten bis SSR, dazu die starken
  const team = await p.evaluate(({ strong, mk }) => {
    const A = HFH.ccApi(), D = HFH.DATA, make = id => Object.assign(JSON.parse(mk), { id }), base = c => c.name.replace(/\s*\(.*\)\s*$/, ''), used = new Set(strong.map(id => base(D.charById[id])));
    const pick = pos => { const c = D.characters.find(x => x.pos === pos && (x.rarity === 'SR' || x.rarity === 'SSR') && !used.has(base(x))); used.add(base(c)); return c.id; };
    const ids = ['S', 'WS', 'MB', 'OP', 'WS', 'MB'].map(pick), li = pick('Li');
    A.scanImport({ hfhscan: 1, src: 'mitschnitt', players: [...ids, li, ...strong].map(make) });
    const T = A.S.team, P = id => A.clone(A.S.roster[id]); ids.forEach((id, i) => { T.slots[i + 1] = P(id); }); T.libero = P(li); T.liberoFor = 'MB'; T.bench = [null, null, null, null, null, null]; T.subs = [];
    A.save(); A.renderAll(); return ids;
  }, { strong: STRONG, mk: JSON.stringify(player(0)) });
  ok(team.length === 6, 'Team mit sechs schwächeren Karten, fünf starke nur im Kader');

  // ---- 1. Ergebnis von „Simulieren“
  const sim = async n => { await p.evaluate(v => { HFH.ccApi().S.runs = v; }, n); await p.click('#sbSim'); await p.waitForFunction(() => { const b = document.querySelector('#sbSim'); return b && !b.disabled; }, null, { timeout: 120000 }); await p.waitForTimeout(150); };
  const txt = s => p.locator(s).first().innerText().catch(() => '');
  await sim(60); let t = await txt('#results .est-note');
  ok(/aus 60 Matches, auf ±\d+,\d+ % genau/.test(t), `Ø Score: „${t.split('·')[0].trim()}“`);
  await p.click('#results .est-note button.hz'); ok(/95 von 100 Fällen.*nicht, wie nah der Simulator/.test(await txt('#results .hz-tip')), 'Antippen erklärt, was das heißt');
  const a60 = +(t.match(/±(\d+,\d+)/) || [0, '0'])[1].replace(',', '.');
  // dasselbe Team noch einmal: kein grüner oder roter Unterschied
  await sim(60); t = await txt('#simLine'); ok(!/[+−]\d/.test(t), `gleiches Team, zweiter Lauf: „${t.replace(/\s+/g, ' ').trim()}“`);
  await sim(240); t = await txt('#results .est-note'); const a240 = +(t.match(/±(\d+,\d+)/) || [0, '99'])[1].replace(',', '.');
  ok(a240 < a60, `viermal so viele Matches sind genauer: ±${a60} % → ±${a240} %`);

  // ---- 2. Team Coach: der Knopf wacht auf, wenn eine Simulation fertig ist, und der Lauf endet mit einem Ergebnis
  await p.evaluate(() => { HFH.ccApi().S.runs = 200; document.querySelector('#sbSim').click(); HFH.ccApi().setNav('coach'); });
  await p.waitForSelector('#aiGo'); await p.waitForFunction(() => { const g = document.querySelector('#aiGo'); return g && !g.disabled; }, null, { timeout: 60000 }).then(() => ok(true, 'Startknopf: nach der Simulation wieder frei'), () => ok(false, 'Startknopf bleibt gesperrt'));
  await p.click('#aiGo'); const seen = new Set(); let done = false;
  for (let i = 0; i < 1800 && !done; i++) { const s = await p.evaluate(() => { const x = document.querySelector('#aiPh'); return x ? x.textContent : document.querySelector('.ai-base') ? '#' : null; }); if (s === '#') done = true; else if (s) seen.add(s.replace(/\d+/g, 'n')); if (!done) await p.waitForTimeout(100); }
  ok(done, 'Analyse läuft bis zum Ende'); ok([...seen].some(x => /Gegenprobe/.test(x)), 'Gegenprobe mit neuen Matches: ' + [...seen].map(x => x.trim()).join(' | '));
  const R = await p.evaluate(() => ({ base: (document.querySelector('.ai-base') || {}).innerText || '', foot: (document.querySelector('#aiEval') || document.body).innerText,
    rows: [...document.querySelectorAll('.ai-sg')].map(x => ({ t: x.querySelector('.ai-sgd').textContent, g: x.querySelector('.imp-gain').textContent.replace(/\s+/g, ' '), eq: !!x.querySelector('.imp-gain .hz.eq'), up: !!x.querySelector('.imp-gain .hz.up') })), combo: (document.querySelector('.ai-combo') || {}).innerText || '' }));
  ok(/aus 100 Matches, auf ±/.test(R.base), `dein Team jetzt: „${R.base.replace(/\s+/g, ' ')}“`);
  ok(R.rows.length > 3 && R.rows.every(x => /\+\d.*\+[\d.]+(,\d+)? % ±\d/.test(x.g)), `${R.rows.length} Vorschläge, jeder mit Genauigkeit, zum Beispiel „${(R.rows.find(x => !/±\d/.test(x.g)) || R.rows[0] || {}).g}“`);
  ok(R.rows.every(x => x.eq !== x.up) && R.rows.filter(x => x.eq).every(x => /zu knapp/.test(x.g)), `sicher besser: ${R.rows.filter(x => x.up).length}, zu knapp: ${R.rows.filter(x => x.eq).length}`);
  ok(R.rows.some(x => /Besseres Lineup aus deinem Inventar, [2-9] Wechsel: .+ für .+, .+ für /.test(x.t)), 'ganzes Lineup aus dem Kader: „' + ((R.rows.find(x => /Besseres Lineup/.test(x.t)) || {}).t || '–').slice(0, 140) + '“');
  ok(/neue Matches gespielt/.test(R.foot), 'unter der Liste steht, woher die Zahlen kommen');
  ok(!R.combo || /aus 100 Matches, (sicher besser|zu knapp)/.test(R.combo), 'Kombination: „' + R.combo.replace(/\s+/g, ' ').slice(0, 160) + '“');

  // ---- 3. „Automatisch verbessern“: mehrere Runden, Vergleich mit dem Team von vorher, Rückgängig
  const sig = () => p.evaluate(() => { const T = HFH.ccApi().S.team; return JSON.stringify([T.slots, T.libero, T.bench, T.subs]); }), before = await sig();
  await p.click('[data-aicat="plan"]'); await p.click('#aiAuto');
  await p.waitForFunction(() => document.querySelector('.ai-auto-run details'), null, { timeout: 120000 }).then(() => ok(true, 'zeigt während der Suche, was schon übernommen ist'), () => ok(false, 'keine Zwischenliste'));
  const leave = await p.evaluate(() => { const e = new Event('beforeunload', { cancelable: true }); dispatchEvent(e); return e.defaultPrevented; }); ok(leave, 'fragt nach, wenn man die Seite beim Rechnen schließt');
  await p.waitForSelector('#aiAutoT', { timeout: 200000 }); const A = await txt('.ai-autores'), num = x => +String(x).replace(/\./g, '').replace(',', '.');
  const m = A.replace(/\s+/g, ' ').match(/Ø Score vorher ([\d.,]+)( Mio\.)?, jetzt ([\d.,]+)( Mio\.)?/) || [], v0 = num(m[1]) * (m[2] ? 1e6 : 1), v1 = num(m[3]) * (m[4] ? 1e6 : 1);
  ok(v1 > v0 * 1.5 && /aus 200 Matches, sicher besser/.test(A), `vorher ${v0}, jetzt ${v1}: „${A.replace(/\s+/g, ' ').slice(0, 150)}“`);
  ok(await sig() !== before, 'das bessere Team steht auf dem Feld'); await p.click('#aiAutoUndo'); ok(await sig() === before, 'Rückgängig: Team wie vorher'); ok(/wieder wie vorher/.test(await txt('#aiEval, #ai')), 'und die Seite sagt es');
  ok(await p.evaluate(() => { const e = new Event('beforeunload', { cancelable: true }); dispatchEvent(e); return !e.defaultPrevented; }), 'danach lässt sich die Seite ohne Frage schließen');
  ok(!errs.length, errs.length ? 'Fehler auf der Seite: ' + errs.slice(0, 2).join(' | ') : 'keine Fehler auf der Seite');
  await b.close(); server.close(); console.log(fail ? fail + ' FEHLER' : 'alles ok'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
