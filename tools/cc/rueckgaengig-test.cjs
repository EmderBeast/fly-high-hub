// CC-Sim, „Rückgängig“ (23.12.2026): „Automatisch verbessern“ und „Alle Potentials ablegen“ nehmen nur zurück, was sie selbst geändert haben.
// Vorher schrieb das Zurücksetzen alle Reiter und den ganzen Kader auf den Stand vor dem Lauf: Was der Spieler danach in einem anderen Reiter
// gebaut, geholt oder geändert hatte, war weg. Und der Knopf verschwand schon, wenn man einen anderen Reiter nur ansah.
// Run: node tools/cc/rueckgaengig-test.cjs [hub-root]   (braucht playwright). Ohne private Daten.
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
const STRONG = [5602, 5701, 5203, 5503, 5201];

(async () => {
  await new Promise(k => server.listen(0, '127.0.0.1', k)); const BASE = `http://127.0.0.1:${server.address().port}`;
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: 'de-DE', serviceWorkers: 'block' });
  const p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e.message || e))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 300)); });
  await p.addInitScript(() => { try { const s = (k, v) => localStorage.setItem('hfh-cc-sim-v1:' + k, JSON.stringify(v)); s('tutOff', true); s('aiStepK', 'eval'); s('aiEffort', 0); s('runs', 60); s('aiCats', { plan: false, chars: true, mem: false, pot: false, coach: false, upg: false }); localStorage.setItem('hfh:lang', 'de'); } catch (e) {} });
  await p.goto(BASE + '/cc/index.html#lineup', { waitUntil: 'load' });
  await p.waitForFunction(() => window.HFH && HFH.ccApi && HFH.ccApi().S && document.getElementById('sbPick'), null, { timeout: 60000 }); await p.waitForTimeout(500);
  // Reiter 1: sechs schwächere Karten. Reiter „Zweites“ und „Drittes“: je drei Karten. Starke Karten nur im Kader und in den anderen Reitern
  const ids = await p.evaluate(strong => {
    const A = HFH.ccApi(), S = A.S, D = HFH.DATA, base = x => x.name.replace(/\s*\(.*\)\s*$/, ''), used = new Set(strong.map(id => base(D.charById[id])));
    const make = id => ({ id, lv: 80, stars: 6, skills: { S1: 3, S2: 3, S3: 3, S4: 4 }, memory: null, pots: [] });
    const pick = pos => { const x = D.characters.find(x => x.pos === pos && (x.rarity === 'SR' || x.rarity === 'SSR') && !used.has(base(x))); used.add(base(x)); return x.id; };
    const ids = ['S', 'WS', 'MB', 'OP', 'WS', 'MB'].map(pick), li = pick('Li'), extra = ['WS', 'MB', 'S'].map(pick);
    A.scanImport({ hfhscan: 1, src: 'mitschnitt', players: [...ids, li, ...strong, ...extra].map(make) });
    const P = id => A.clone(S.roster[id]), mk = l => { const T = A.emptyTeam(); l.forEach((id, i) => { T.slots[i + 1] = P(id); }); return T; }, T = S.team;
    ids.forEach((id, i) => { T.slots[i + 1] = P(id); }); T.libero = P(li); T.liberoFor = 'MB'; T.bench = [null, null, null, null, null, null]; T.subs = [];
    for (let i = S.teams.length - 1; i > 0; i--) if (!A.isFixedTab(S.teams[i])) S.teams.splice(i, 1);
    S.teams.push({ name: 'Zweites', team: mk([ids[1], strong[0], ids[2]]) }, { name: 'Drittes', team: mk([strong[1], ids[4], extra[0]]) });
    A.save(); A.renderAll(); return { ids, extra };
  }, STRONG);
  const stand = () => p.evaluate(() => { const A = HFH.ccApi(), f = x => x ? x.id + '/' + x.lv + '/' + JSON.stringify(x.skill || x.skills || 0) : '-'; return { teams: Object.fromEntries(A.S.teams.filter(t => !A.isFixedTab(t)).map(t => [t.name, [1, 2, 3, 4, 5, 6].map(k => f(t.team.slots[k])).join(' ') + ' | ' + f(t.team.libero) + ' | ' + (t.team.bench || []).map(f).join(' ')])), kader: Object.fromEntries(Object.entries(A.S.roster).map(([k, v]) => [k, f(v)])) }; });
  const erster = await p.evaluate(() => HFH.ccApi().S.teamName), da = () => p.locator('#aiAutoUndo').count(), zeig = () => p.evaluate(() => { HFH.ccApi().setNav('coach'); HFH.ccApi().renderAll(); });
  const vor = await stand();

  // ---- 1. ein echter Lauf
  await p.evaluate(() => HFH.ccApi().setNav('coach')); await p.waitForSelector('#aiAuto:not([disabled])'); await p.click('#aiAuto'); await p.waitForSelector('#aiAutoT', { timeout: 230000 });
  const nach = await stand(); ok(nach.teams[erster] !== vor.teams[erster], 'Lauf fertig: ' + (await p.locator('.ai-autores .imp-gain').innerText().catch(() => 'ohne Ergebnis')).replace(/\s+/g, ' '));
  ok(await da() === 1, '„Rückgängig“ wird angeboten');

  // ---- 2. der Knopf bleibt, solange nichts davon geändert ist, was der Lauf angefasst hat
  await p.evaluate(() => { const A = HFH.ccApi(); A.switchTeam(A.S.teams.findIndex(t => t.name === 'Drittes')); A.switchTeam(0); }); await zeig();
  ok(await da() === 1, 'anderen Reiter nur angesehen: Knopf bleibt');
  const lv = await p.evaluate(() => { const A = HFH.ccApi(), m = A.S.team.slots[1], l = m.lv; m.lv = 61; A.save(); return l; }); await zeig();
  ok(await da() === 0, 'Spieler im verbesserten Team geändert: kein „Rückgängig“ mehr');
  await p.evaluate(l => { const A = HFH.ccApi(); A.S.team.slots[1].lv = l; A.save(); }, lv); await zeig(); ok(await da() === 1, 'Änderung zurückgenommen: Knopf ist wieder da');

  // ---- 3. was der Spieler danach woanders macht, bleibt
  const neu = await p.evaluate(({ ids, extra }) => {
    const A = HFH.ccApi(), S = A.S, D = HFH.DATA, k = S.teams.findIndex(t => t.name === 'Drittes'); A.switchTeam(k); S.team.slots[4] = A.clone(S.roster[extra[1]]); A.save(); A.switchTeam(0);
    S.teams.splice(S.teams.findIndex(t => t.name === 'Zweites'), 1); S.roster[extra[2]].lv = 71;
    const id = D.characters.find(x => !S.roster[x.id] && x.rarity === 'UR').id; A.scanImport({ hfhscan: 1, src: 'mitschnitt', players: [{ id, lv: 80, stars: 6, skills: { S1: 5, S2: 5, S3: 5, S4: 5 }, memory: null, pots: [] }] }); A.save(); A.renderAll(); return id;
  }, ids);
  const mitte = await stand(); await zeig(); ok(await da() === 1, 'anderer Reiter umgebaut, einer gelöscht, neuer Spieler geholt: Knopf bleibt');
  await p.click('#aiAutoUndo'); await p.waitForTimeout(200); const ende = await stand();
  ok(ende.teams[erster] === vor.teams[erster], 'das verbesserte Team steht wieder wie vorher');
  ok(ende.teams.Drittes === mitte.teams.Drittes && ende.teams.Drittes !== vor.teams.Drittes, 'der umgebaute Reiter „Drittes“ bleibt umgebaut'); ok(!('Zweites' in ende.teams), 'der gelöschte Reiter bleibt gelöscht');
  ok(!!ende.kader[neu], 'der neue Spieler bleibt im Kader'); ok(ende.kader[ids.extra[2]] === mitte.kader[ids.extra[2]], 'der geänderte Spieler behält sein Level');
  const rest = Object.keys(vor.kader).filter(id => +id !== ids.extra[2] && ende.kader[id] !== vor.kader[id]); ok(!rest.length, 'alle anderen Spieler wie vor dem Lauf' + (rest.length ? ': ' + rest.join(', ') : ''));

  ok(!errs.length, 'keine Fehler auf der Seite' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); server.close(); console.log(fail ? fail + ' Fehler' : 'alles in Ordnung'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
