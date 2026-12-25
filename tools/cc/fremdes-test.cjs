// CC-Sim, fremde Teams, Accounts und zwei offene Fenster (23.12.2026): Was einem nicht gehört, ändert das Eigene nicht, und was gerade
// rechnet oder da steht, geht nicht verloren. Jeder Punkt war vorher kaputt:
//   Pin mit zwölf Reitern     setzte die Charaktere auf den Stand von damals zurück
//   Scan mit zwölf Reitern    schrieb über das offene Team
//   geteiltes Team            verlor beim Import seine +12-Teile, seine Teile landeten im eigenen Inventar, sein Gegner blieb am eigenen Team hängen
//   Wechsel während der Suche ließ die Seite im falschen Account stehen (Community, App-Import)
//   Ergebnisse                standen an fremden Teams (Potential-Rechner, „Automatisch verbessern“) oder verschwanden mit einem zweiten Fenster
// Run: node tools/cc/fremdes-test.cjs [hub-root] [1,2,6,8,9,10]   (braucht playwright; die Zahlen wählen Abschnitte). Ohne private Daten.
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), NUR = (process.argv[3] || '').split(',').filter(Boolean), teil = n => !NUR.length || NUR.includes(String(n));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
const LS = o => { for (const [k, v] of Object.entries(o)) localStorage.setItem(k.includes(':') ? k : 'hfh-cc-sim-v1:' + k, k.includes(':') ? v : JSON.stringify(v)); };

(async () => {
  await new Promise(k => server.listen(0, '127.0.0.1', k)); const BASE = `http://127.0.0.1:${server.address().port}`;
  const b = await chromium.launch(), errs = [];
  const watch = p => { p.on('pageerror', e => errs.push(String(e.message || e))); return p; };
  const ctx = async () => { const c = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: 'de-DE', serviceWorkers: 'block' }); await c.addInitScript(`if (!sessionStorage.__t) { sessionStorage.__t = 1; (${LS})({tutOff: true, aiEffort: 0, runs: 40, 'hfh:lang': 'de', 'hfh:welcome': '1'}); }`); return c; };
  const ready = p => p.waitForFunction(() => window.HFH && HFH.ccApi && HFH.ccApi().S && document.getElementById('sbPick'), null, { timeout: 60000 }).then(() => p.waitForTimeout(400));
  const open = async (c, q = '#lineup') => { const p = watch(await c.newPage()); await p.goto(BASE + '/cc/index.html' + q, { waitUntil: 'load' }); await ready(p); return p; };
  // sechs Karten auf dem Feld und ein Libero, alle auf Level 80 im Kader, eigener Gegner Quick
  const grund = p => p.evaluate(() => {
    const A = HFH.ccApi(), S = A.S, D = HFH.DATA, base = x => x.name.replace(/\s*\(.*\)\s*$/, ''), used = new Set(), pick = pos => { const x = D.characters.find(x => x.pos === pos && x.rarity === 'SSR' && !used.has(base(x))); used.add(base(x)); return x.id; };
    if (S.prof !== 'mine') A.switchProfile('mine');
    const ids = ['S', 'WS', 'MB', 'OP', 'WS', 'MB'].map(pick), li = pick('Li'), sr = D.characters.find(x => x.pos === 'WS' && x.rarity === 'SR' && !used.has(base(x))).id;
    A.scanImport({ hfhscan: 1, src: 'mitschnitt', players: [...ids, li, sr].map(id => ({ id, lv: 80, stars: 6, skills: { S1: 3, S2: 3, S3: 3, S4: 4 }, memory: null, pots: [] })) });
    const T = S.team; ids.forEach((id, i) => { T.slots[i + 1] = A.clone(S.roster[id]); }); T.libero = A.clone(S.roster[li]); T.liberoFor = 'MB'; T.bench = [null, null, null, null, null, null]; T.subs = [];
    S.cc.oppWeek = false; S.cc.oppSpecialty = 'quick'; A.save(); A.renderAll(); return { ids, li, sr };
  });
  // sechs +12-Teile, wie sie ein anderer Spieler trägt
  const TEILE = `(tag => ['I','II','III','IV','V','VI'].map((slot, j) => ({ uid: 'fremd' + tag + j, set: j < 4 ? 'Power Rise' : 'Precise Set', lv: 12, main: ['Power','Serve','Power','Power','Power','Power'][j], subs: { Power: 2, Serve: 3 } })))`;

  // ---- 1. Anpinnen und Scannen mit zwölf Reitern (in der Hülle)
  if (teil(1)) {
    const c = await ctx(), p = watch(await c.newPage()); await p.goto(BASE + '/index.html#cc/lineup', { waitUntil: 'load' });
    const f = await (await p.waitForSelector('iframe[src*="cc/"]', { timeout: 60000, state: 'attached' })).contentFrame(); await ready(f);
    const { ids } = await grund(f);
    await f.evaluate(() => { const A = HFH.ccApi(), S = A.S; for (let i = S.teams.length - 1; i > 0; i--) S.teams.splice(i, 1); while (S.teams.length < A.TEAM_MAX) { const T = A.emptyTeam(); if (S.teams.length < A.TEAM_MAX - 1) T.slots[1] = A.clone(S.team.slots[1]); S.teams.push({ name: 'T' + S.teams.length, team: T }); } A.save(); });
    const alt = await f.evaluate(id => { const A = HFH.ccApi(), T = A.clone(A.S.team); T.slots[2].lv = 40; T.slots[2].skill = { S1: 0, S2: 0, S3: 0, S4: 0 }; A.switchTeam(A.TEAM_MAX - 1); return JSON.stringify(T); }, ids[1]);
    await p.evaluate(t => { localStorage.setItem('hfh:pins', JSON.stringify([{ id: 'ccteam:alt', h: 'cc/lineup', k: 'ccteam', t: 'Alt · CC', d: { name: 'Alt', team: JSON.parse(t) }, at: 1 }])); }, alt);
    await p.evaluate(() => { const a = document.createElement('a'); a.dataset.pinopen = 'ccteam:alt'; a.href = '#'; document.getElementById('bar').appendChild(a); a.click(); });
    await f.waitForFunction(() => HFH.ccApi().S.teamName === 'Alt', null, { timeout: 15000 });
    ok(await f.evaluate(id => HFH.ccApi().S.roster[id].lv === 80 && HFH.ccApi().S.team.slots[2].lv === 80, ids[1]), 'Pin in den offenen leeren Reiter: der Charakter behält Level 80');
    const voll = await f.evaluate(() => { const A = HFH.ccApi(), S = A.S, v = S.teams.map(t => JSON.stringify(t.team.slots)); sessionStorage.setItem('hfh:scan:handoff', JSON.stringify({ v: 1, t: Date.now(), name: 'Vom Foto', team: { slots: { 1: +S.team.slots[3].id }, bench: [] } })); return v; });
    await f.evaluate(() => location.reload()); await p.waitForTimeout(500); await ready(f); await p.waitForTimeout(900);
    ok(await f.evaluate(v => HFH.ccApi().S.teams.filter((t, i) => JSON.stringify(t.team.slots) !== v[i]).length === 0, voll), 'Scan mit zwölf vollen Reitern: kein Team überschrieben');
    await c.close();
  }

  // ---- 2. geteiltes Team: Import, Vorlage, Gegner
  if (teil(2)) {
    const c = await ctx(), p = await open(c), { ids, sr } = await grund(p);
    await p.evaluate(([ids, tl]) => { const A = HFH.ccApi(), S = A.S, T = A.clone(S.team), mk = eval(tl); T.guest = true; T.slots[2].pot = { set4: 'Power Rise', set2: 'Precise Set', buff: {}, slots: mk('a'), own: true }; T.slots[4].pot = { set4: 'Power Rise', set2: 'Precise Set', buff: {}, slots: mk('b'), own: true }; S.teams.push({ name: 'Geteilt', team: T, opp: 'block' }); A.switchTeam(S.teams.length - 1); }, [ids, TEILE]);
    ok(await p.evaluate(() => HFH.ccApi().S.cc.oppSpecialty) === 'block', 'geteiltes Team: spielt gegen den Gegner des Absenders (Block)');
    // Vorlage für einen Spieler des geteilten Teams: dessen Teile gehören mir nicht
    await p.evaluate(() => { document.querySelector('#court [data-kind="slot"][data-idx="4"]').click(); }); await p.waitForSelector('#ppot', { timeout: 10000 }); await p.click('#ppot'); await p.click('#ppotDD [data-pk^="g:"]'); await p.waitForTimeout(300);
    ok(await p.evaluate(() => (HFH.ccApi().S.profiles.mine.pots || { list: [] }).list.filter(q => String(q.uid).startsWith('fremd')).length) === 0, 'Vorlage im geteilten Team: seine Teile landen nicht in meinem Inventar');
    await p.keyboard.press('Escape'); await p.evaluate(() => { const x = document.querySelector('#pmodal .pm-done'); if (x) x.click(); });
    await p.evaluate(ids => { const A = HFH.ccApi(); A.scanImport({ hfhscan: 1, src: 'mitschnitt', players: ids.map(id => ({ id, lv: 80, stars: 6, skills: { S1: 3, S2: 3, S3: 3, S4: 4 }, memory: null, pots: [] })), pots: [] }); }, ids);
    ok(await p.evaluate(() => HFH.ccApi().S.team.guest && ((HFH.ccApi().S.team.slots[2].pot || {}).slots || []).filter(Boolean).length) === 6, 'Account importiert: das geteilte Team behält seine sechs +12-Teile');
    // Werte übernehmen und zurück: die eigenen Charaktere stehen danach wieder wie vorher
    await p.evaluate(() => { const A = HFH.ccApi(); A.S.team.slots[3].lv = 44; A.save(); A.setNav('lineup'); A.renderAll(); }); const kader = () => p.evaluate(() => { const S = HFH.ccApi().S; return [S.team.slots[3].id, 1, 2].map((x, i) => i ? S.team.slots[i].id : x).map(id => S.roster[id].lv + JSON.stringify(S.roster[id].memory)).join(); }), vor = await kader();
    await p.click('#guestTake'); await p.waitForTimeout(200); ok(/^44/.test(await kader()), 'Werte übernommen: der eigene Charakter hat jetzt das Level aus dem geteilten Team');
    await p.click('#guestBack'); await p.waitForTimeout(200); ok(await kader() === vor && await p.evaluate(() => HFH.ccApi().S.team.guest === true && HFH.ccApi().S.team.slots[3].lv === 44), '„Rückgängig“: eigene Werte wie vorher, das geteilte Team bleibt ein geteiltes Team');
    // der eigene Gegner kommt zurück: nach Neuladen, Löschen und Profilwechsel
    await p.reload({ waitUntil: 'load' }); await ready(p); ok(await p.evaluate(() => HFH.ccApi().S.teamName === 'Geteilt' && HFH.ccApi().S.cc.oppSpecialty === 'block'), 'nach dem Neuladen steht das geteilte Team weiter gegen Block');
    await p.evaluate(() => HFH.ccApi().switchTeam(0)); ok(await p.evaluate(() => HFH.ccApi().S.cc.oppSpecialty) === 'quick', 'Neuladen, dann eigenes Team: wieder gegen Quick');
    await p.evaluate(() => { const A = HFH.ccApi(), i = A.S.teams.findIndex(t => t.name === 'Geteilt'); A.switchTeam(i); }); await p.evaluate(() => { const b = document.querySelector('.tt.on'); if (b) b.click(); }); await p.waitForTimeout(150);
    await p.evaluate(() => document.querySelector('#ttDel').click()); await p.waitForSelector('#ttDelY'); await p.click('#ttDelY'); await p.waitForTimeout(200);
    ok(await p.evaluate(() => !HFH.ccApi().S.teams.some(t => t.name === 'Geteilt') && HFH.ccApi().S.cc.oppSpecialty) === 'quick', 'geteilten Reiter gelöscht: das eigene Team spielt gegen Quick');
    await p.evaluate(() => { const A = HFH.ccApi(), S = A.S; A.switchProfile('best'); const i = S.teams.findIndex((t, k) => { if (!A.isFixedTab(t)) return false; A.switchTeam(k); return S.cc.oppSpecialty !== 'quick'; }); A.switchTeam(i); });
    ok(await p.evaluate(() => HFH.ccApi().S.cc.oppSpecialty) !== 'quick', '„Beste Teams“: Reiter mit einem anderen Gegner offen');
    await p.evaluate(() => HFH.ccApi().switchProfile('mine')); ok(await p.evaluate(() => HFH.ccApi().S.cc.oppSpecialty) === 'quick', 'zurück in „Mein Account“: wieder gegen Quick');

    // ---- 3. Import nur mit SSR: eine SR-Karte, die nicht dabei ist, trägt ihre Teile weiter
    await p.evaluate(([sr, ids, tl]) => { const A = HFH.ccApi(), S = A.S, mk = eval(tl); S.roster[sr].pot = { set4: 'Power Rise', set2: 'Precise Set', buff: {}, slots: mk('sr'), own: true }; delete S.profiles.mine.potTabInit; S.profiles.mine.pots = { list: [] }; A.save();
      A.scanImport({ hfhscan: 1, only: ['SSR'], players: ids.map(id => ({ id, lv: 80, stars: 6, skills: { S1: 3, S2: 3, S3: 3, S4: 4 }, memory: null, pots: [] })), pots: [] }); }, [sr, ids, TEILE]);
    ok(await p.evaluate(sr => HFH.ccApi().S.profiles.mine.pots.list.filter(q => q.char === sr).length, sr) === 6, 'Import nur mit SSR: die sechs Teile der SR-Karte stehen weiter bei ihr');

    // ---- 4. Ergebnisse gehören zu ihrem Team
    await p.evaluate(tl => { const A = HFH.ccApi(), S = A.S, mk = eval(tl); A.switchTeam(0); S.profiles.mine.pots.list.push(...['I', 'II', 'III', 'IV', 'V', 'VI'].map((slot, j) => { const q = mk('inv')[j]; return { uid: 'inv' + j, slot, set: q.set, lv: 12, main: q.main, rolls: q.subs, char: null, lock: false }; }));
      const T = A.clone(S.team); [T.slots[2], T.slots[5]] = [T.slots[5], T.slots[2]]; S.teams.push({ name: 'Anderes', team: T }); A.save(); A.setNav('rcalc'); }, TEILE);
    await p.click('[data-rcg="mode"][data-rcv="team"]'); await p.click('[data-rcg="goal"][data-rcv="score"]'); await p.click('[data-rcset="team"]'); await p.waitForTimeout(200);
    const best = await p.$('[data-rcord="best"], [data-rcg="order"][data-rcv="best"]'); if (best) await best.click(); await p.waitForTimeout(200);
    await p.click('#rcGo'); await p.waitForFunction(() => { const r = HFH.ccApi().rcRes(); return r && r.sim; }, null, { timeout: 60000 }); await p.waitForTimeout(300);
    const alt = () => p.evaluate(() => { HFH.ccApi().setNav('rcalc'); HFH.ccApi().renderAll(); return /Die Auswahl hat sich geändert/.test(document.querySelector('#rcOut').innerText); });
    ok(await alt() === false, 'Potential-Rechner: das Ergebnis steht da');
    await p.evaluate(() => { const A = HFH.ccApi(); A.S.cc.oppSpecialty = 'power'; A.save(); }); ok(await alt(), 'anderer Gegner: „Die Auswahl hat sich geändert“'); await p.evaluate(() => { const A = HFH.ccApi(); A.S.cc.oppSpecialty = 'quick'; A.save(); });
    ok(await alt() === false, 'Gegner zurück: das Ergebnis steht wieder da');
    await p.evaluate(() => { const A = HFH.ccApi(); A.switchTeam(A.S.teams.findIndex(t => t.name === 'Anderes')); }); ok(await alt(), 'anderes Team mit denselben Spielern: „Die Auswahl hat sich geändert“');
    await p.evaluate(() => { HFH.ccApi().switchTeam(0); });
    ok(await alt() === false, 'zurück im ersten Team: das Ergebnis steht wieder da');

    // ---- 5. während der Suche bleibt der Account, wo er ist
    await p.evaluate(() => { const A = HFH.ccApi(), acc = A.S.accounts; acc.list.push({ id: 'zwei', name: 'Zwei' }); acc.data.zwei = A.newAccountProfile(); A.saveAccounts(); A.setNav('coach'); A.store.set('aiStepK', 'eval'); });
    await p.evaluate(() => { const A = HFH.ccApi(); A.S.accounts.list.find(a => a.id === A.S.accounts.cur).com = { post: 'aaaaaaaa', prev: 'zwei', from: 'X', title: 'T' }; A.saveAccounts(); A.setNav('lineup'); A.renderAll(); });
    const zu = await p.waitForSelector('[data-cb="x"]', { timeout: 5000, state: 'attached' }); await p.evaluate(() => HFH.ccApi().setNav('coach'));
    for (let i = 0; i < 12 && !await p.$('#aiAuto'); i++) { const n = await p.$('#aiNext, [data-ainext], .ai-next'); if (n) await n.click(); await p.waitForTimeout(150); }
    await p.click('#aiAuto'); await p.waitForTimeout(400);
    const wechsel = await p.evaluate(() => { const A = HFH.ccApi(), v = A.S.accounts.cur, r = A.switchAccount('zwei'); return { r, gleich: A.S.accounts.cur === v }; });
    ok(wechsel.r === false && wechsel.gleich, 'Account wechseln während der Suche: abgelehnt, und der Aufrufer erfährt es');
    await zu.evaluate(b => b.click());
    ok(await p.evaluate(() => { const acc = HFH.ccApi().S.accounts; return acc.list.some(a => a.id === acc.cur); }), 'Community-Team schließen während der Suche: der offene Account bleibt in der Liste');
    await p.evaluate(() => { HFH.ccApi().setNav('coach'); const s = document.querySelector('#aiStop'); if (s) s.click(); }); await p.waitForSelector('#aiAutoT', { timeout: 60000 }).catch(() => {});
    await c.close();
  }

  // ---- 6. „Automatisch verbessern“ steht nur an dem Team, das es verbessert hat
  if (teil(6)) {
    const c = await ctx(), p = await open(c); await grund(p);
    await p.evaluate(() => { const A = HFH.ccApi(), S = A.S, D = HFH.DATA; A.store.set('aiStepK', 'eval'); A.store.set('aiCats', { plan: false, chars: true, mem: false, pot: false, coach: false, upg: false });
      A.scanImport({ hfhscan: 1, src: 'mitschnitt', players: [5602, 5701, 5203].map(id => ({ id, lv: 80, stars: 6, skills: { S1: 5, S2: 5, S3: 5, S4: 5 }, memory: null, pots: [] })) }); const T = A.clone(S.team); T.slots[2].lv = 61; T.guest = true; S.teams.push({ name: 'Anderes', team: T }); A.save(); });
    await p.reload({ waitUntil: 'load' }); await ready(p); await p.evaluate(() => HFH.ccApi().setNav('coach')); await p.waitForSelector('#aiAuto:not([disabled])', { timeout: 15000 });
    await p.click('#aiAuto'); await p.waitForSelector('#aiAutoT', { timeout: 230000 }); ok(await p.locator('#aiAutoUndo').count() === 1, 'Lauf fertig, „Rückgängig“ ist da');
    await p.evaluate(() => { const A = HFH.ccApi(); A.switchTeam(A.S.teams.findIndex(t => t.name === 'Anderes')); A.setNav('coach'); A.renderAll(); }); ok(await p.locator('#aiAutoT').count() === 0, 'anderer Reiter: das Ergebnis steht nicht am falschen Team');
    await p.evaluate(() => { const A = HFH.ccApi(), S = A.S; A.switchTeam(0); S.teams.push({ name: 'Kopie', team: A.clone(S.team) }); A.switchTeam(S.teams.length - 1); A.setNav('coach'); A.renderAll(); }); ok(await p.locator('#aiAutoUndo').count() === 0, 'Kopie des verbesserten Teams: kein „Rückgängig“ am falschen Reiter');
    await p.evaluate(() => { const A = HFH.ccApi(); A.switchTeam(0); A.setNav('coach'); A.renderAll(); }); ok(await p.locator('#aiAutoUndo').count() === 1, 'zurück im verbesserten Reiter: Ergebnis und „Rückgängig“ sind wieder da');

    // ---- 7. zwei Fenster: das Ergebnis bleibt, bis man entscheidet, und der neuere Stand wird nicht überschrieben
    const q = await open(c); await q.evaluate(() => HFH.ccApi().switchTeam(HFH.ccApi().S.teams.findIndex(t => t.name === 'Anderes'))); await p.waitForTimeout(200);
    await p.mouse.click(640, 5); await p.waitForTimeout(400); ok(await p.locator('#foreignBar').count() === 0 && await p.locator('#aiAutoT').count() === 1, 'zweites Fenster zeigt nur einen anderen Reiter: hier passiert nichts');
    await q.evaluate(() => { const A = HFH.ccApi(); A.S.teamName = 'Umbenannt'; A.S.team.slots[3].lv = 55; A.save(); }); await p.waitForTimeout(300);
    await p.mouse.click(640, 5); await p.waitForTimeout(700); ok(await p.locator('#aiAutoT').count() === 1, 'zweites Fenster hat etwas geändert: das Ergebnis hier bleibt stehen'); ok(await p.locator('#foreignBar').count() === 1, 'eine Leiste fragt, welcher Stand gelten soll');
    await p.evaluate(() => { const A = HFH.ccApi(); A.S.team.slots[1].lv = 33; A.save(); A.saveAccounts(); }); ok(await p.evaluate(() => JSON.parse(localStorage.getItem('hfh-cc-sim-v1:profiles')).mine.teams.some(t => t.name === 'Umbenannt')), 'bis dahin überschreibt dieses Fenster nichts');
    await p.click('#foreignLoad', { timeout: 3000 }).catch(() => {}); await p.waitForTimeout(600); await ready(p); ok(await p.evaluate(() => HFH.ccApi().S.teams.some(t => t.name === 'Umbenannt')), '„Neuen Stand laden“: die Änderung aus dem anderen Fenster ist da');
    await c.close();
  }

  // ---- 8. Gegner je Reiter: „Bald in Global“, eigene Wahl am fremden Reiter, abgebrochener Lauf
  if (teil(8)) {
    const c = await ctx(), p = await open(c); await grund(p);
    const opp = () => p.evaluate(() => HFH.ccApi().S.cc.oppSpecialty);
    await p.evaluate(() => { const A = HFH.ccApi(), S = A.S, T = A.clone(S.team), U = A.clone(S.team); HFH.soonView([{ opp: 'power', name: 'Bald', team: T, key: 'a' }, { opp: 'block', name: 'Bald 2', team: U, key: 'b' }], 'power'); A.switchTeam(1); A.oppForTab(); HFH.soonView(null); });
    ok(await opp() === 'quick' && await p.evaluate(() => !HFH.ccApi().S.oppBack), '„Bald in Global“ angesehen und verlassen: eigener Gegner wie vorher, nichts gemerkt');
    await p.evaluate(() => { const A = HFH.ccApi(), S = A.S; S.teams.push({ name: 'Fest', team: A.clone(S.team), opp: 'block' }); A.switchTeam(S.teams.length - 1); A.oppForTab(); S.cc.oppWeek = false; A.save(); A.setNav('lineup'); A.renderAll(); });
    await p.selectOption('#oppSpec', 'receive'); await p.waitForTimeout(150); ok(await opp() === 'receive', 'Reiter mit festem Gegner: man kann einen anderen ausprobieren');
    await p.evaluate(() => HFH.ccApi().switchTeam(0)); await p.evaluate(() => HFH.ccApi().oppForTab()); ok(await opp() === 'quick', 'danach im eigenen Reiter: der eigene Gegner steht noch da');
    await p.evaluate(() => { const A = HFH.ccApi(); A.S.teams.splice(1); A.save(); A.store.set('aiStepK', 'eval'); });
    await p.reload({ waitUntil: 'load' }); await ready(p); await p.evaluate(() => HFH.ccApi().setNav('coach'));
    await p.waitForSelector('#aiAll:not([disabled])', { timeout: 15000 }); await p.click('#aiAll'); await p.waitForFunction(() => HFH.ccApi().S.teams.length > 1, null, { timeout: 20000 }); await p.waitForTimeout(500);
    await p.evaluate(() => document.querySelector('#aiStop').click()); await p.waitForFunction(() => !HFH.ccApi().locked(), null, { timeout: 60000 }); await p.waitForTimeout(200);
    ok(await p.evaluate(() => HFH.ccApi().S.teams.every(t => !t.opp || HFH.ccApi().isFixedTab(t))) && await opp() === 'quick', '„Alle 4 Specialties“ abgebrochen: kein Reiter behält einen Gegner, der eigene ist zurück');
    await c.close();
  }

  // ---- 9. Übernommene Werte, verschenkte Teile, fremde Teile
  if (teil(9)) {
    const c = await ctx(), p = await open(c), { ids, sr } = await grund(p);
    // ein Teil, das der Scan jetzt bei jemand anderem findet, hat die SR-Karte nicht mehr
    const teile = await p.evaluate(([sr, ids, tl]) => { const A = HFH.ccApi(), S = A.S, mk = eval(tl); S.roster[sr].pot = { set4: 'Power Rise', set2: 'Precise Set', buff: {}, slots: mk('sr'), own: true, low: { buff: { Power: 0.05 }, sets: { 'Power Rise': 1 } } }; delete S.profiles.mine.potTabInit; S.profiles.mine.pots = { list: [] }; A.save();
      const x = mk('sr')[0]; A.scanImport({ hfhscan: 1, only: ['SSR'], players: ids.map((id, i) => ({ id, lv: 80, stars: 6, skills: { S1: 3, S2: 3, S3: 3, S4: 4 }, memory: null, pots: i ? [] : [{ slot: 'I', set: x.set, lv: x.lv, main: x.main, rolls: x.subs }] })), pots: [] });
      const l = S.profiles.mine.pots.list; return { sr: l.filter(q => q.char === sr).length, an: ((S.roster[sr].pot || {}).slots || []).filter(Boolean).length, neu: l.filter(q => q.char === ids[0]).length, unter: !!((S.roster[sr].pot || {}).low || {}).buff }; }, [sr, ids, TEILE]);
    ok(teile.neu === 1 && teile.sr === 5 && teile.an === 6, `Teil im Spiel weitergegeben: es zählt nur beim neuen Träger, der Plan bleibt (${JSON.stringify(teile)})`);
    ok(teile.unter, 'seine Teile unter Legendary bleiben dabei erhalten');
    // Was hier geplant ist, bleibt geplant, und jedes Teil gibt es einmal: im Inventar des Spiels, bei jemand anderem, an zwei Charakteren geplant, gesperrt
    const scan = (sr, opt) => p.evaluate(([sr, b, c, opt, tl]) => { const A = HFH.ccApi(), S = A.S, mk = eval(tl), slot = ['I', 'II', 'III', 'IV', 'V', 'VI'], plan = () => ({ set4: 'Power Rise', set2: 'Precise Set', buff: {}, slots: mk('sr').map(x => ({ ...x })), own: true });
      S.potShared = !!opt.alle; for (const x of [...Object.values(S.roster), ...Object.values(S.team.slots)]) if (x) x.pot = null; S.roster[sr].pot = plan(); if (opt.zwei) { const n = A.clone(S.roster[sr]); n.id = c; S.roster[c] = Object.assign(A.clone(S.roster[c]), { pot: plan() }); }
      const eins = mk('sr').map((x, j) => ({ slot: slot[j], set: x.set, lv: x.lv, main: x.main, rolls: x.subs, lock: !!opt.zu })), t = opt.doppelt ? [...eins, ...eins] : eins, pl = (id, pots) => ({ id, lv: 80, stars: 6, skills: { S1: 3, S2: 3, S3: 3, S4: 4 }, memory: null, pots });
      A.scanImport(opt.traeger ? { hfhscan: 1, src: 'mitschnitt', players: opt.nurSsr ? [pl(b, t)] : [pl(sr, []), pl(b, t)], pots: [], ...(opt.nurSsr ? { src: 'bot', only: ['SSR'] } : {}) } : { hfhscan: 1, pots: t });
      const w = A.rcPieces().filter(q => Object.keys(q.rolls || {}).length), r = { plan: ((S.roster[sr].pot || {}).slots || []).filter(Boolean).length, wahl: w.length, wo: [...new Set(w.map(q => q.src))].join() }; S.potShared = false; return r; }, [sr, ids[1], ids[2], opt, TEILE]);
    let r = await scan(sr, {}); ok(r.plan === 6 && r.wahl === 6 && r.wo === 'unlocked', `geplant, liegt im Inventar des Spiels: sechs Teile, nicht zwölf (${JSON.stringify(r)})`);
    r = await scan(sr, { zu: true }); ok(r.wahl === 6 && r.wo === 'locked', `im Spiel gesperrt: das Schloss kommt aus dem neuen Stand (${JSON.stringify(r)})`);
    r = await scan(sr, { traeger: true }); ok(r.plan === 6 && r.wahl === 6 && r.wo === 'eq', `alle Teile im Spiel weitergegeben: sie zählen einmal, der Plan bleibt (${JSON.stringify(r)})`);
    r = await scan(sr, { zwei: true }); ok(r.wahl === 6, `an zwei Charakteren geplant: trotzdem sechs Teile (${JSON.stringify(r)})`);
    r = await scan(sr, { alle: true }); ok(r.plan === 6 && r.wahl === 6, `Potentials für alle Teams gemeinsam: auch da einmal (${JSON.stringify(r)})`);
    r = await scan(sr, { traeger: true, alle: true, nurSsr: true }); ok(r.plan === 0 && r.wahl === 6, `gemeinsam und nur SSR gescannt: was ein anderer trägt, hat die SR-Karte nicht mehr (${JSON.stringify(r)})`);
    // zwei gleiche Teile im Inventar, an zwei Charakteren geplant: es bleiben zwei
    r = await scan(sr, { zwei: true, doppelt: true }); ok(r.wahl === 12, `zwei gleiche Teile, an zwei Charakteren geplant: es bleiben zwei Stück (${JSON.stringify(r)})`);
    // von Hand eingetragen und angelegt, ohne Scan: das trägt er
    const hand = await p.evaluate(([id, tl]) => { const A = HFH.ccApi(), S = A.S, mk = eval(tl), slot = ['I', 'II', 'III', 'IV', 'V', 'VI'], t = mk('hand'); S.profiles.mine.pots = { list: t.map((x, j) => ({ uid: x.uid, slot: slot[j], set: x.set, lv: x.lv, main: x.main, rolls: x.subs, char: null })) }; S.roster[id].pot = null; const m = Object.values(S.team.slots).find(x => x && x.id === id); m.pot = { set4: 'Power Rise', set2: 'Precise Set', buff: {}, slots: t, own: true }; A.save();
      return [...new Set(A.rcPieces().filter(q => String(q.uid).startsWith('fremdhand')).map(q => q.src + '/' + (q.char === id)))].join(); }, [ids[1], TEILE]);
    ok(hand === 'eq/true', `von Hand eingetragen und angelegt: gilt als getragen (${hand})`);
    // „Werte übernehmen“ für einen Charakter, der noch in keinem Kader steht, aber in einem eigenen Reiter: zurück heißt auch dort zurück
    await p.evaluate(ids => { const A = HFH.ccApi(), S = A.S, T = A.clone(S.team); S.teams.splice(1); S.teams.push({ name: 'Zweites', team: A.clone(S.team) }); delete S.roster[ids[3]]; S.team.slots[4] = null; S.teams[1].team.slots[4].lv = 71; T.guest = true; T.slots[4].lv = 22; S.teams.push({ name: 'Geteilt', team: T }); A.switchTeam(2); A.setNav('lineup'); A.renderAll(); }, ids);
    const zwei = () => p.evaluate(() => HFH.ccApi().S.teams[1].team.slots[4].lv), vor = await zwei();
    if (await p.$('#guestTake')) { await p.click('#guestTake'); await p.waitForTimeout(200); const mit = await zwei(); await p.click('#guestBack'); await p.waitForTimeout(200); ok(await zwei() === vor, `„Rückgängig“ nach „Werte übernehmen“: der andere eigene Reiter steht wieder auf Level ${vor} (dazwischen ${mit})`); }
    else ok(false, '„Werte übernehmen“ ist nicht da');
    // Potentials, die man dort danach anlegt, bleiben
    await p.click('#guestTake'); await p.waitForTimeout(150);
    await p.evaluate(tl => { const A = HFH.ccApi(), mk = eval(tl); A.switchTeam(1); A.S.team.slots[4].pot = { set4: 'Power Rise', set2: 'Precise Set', buff: {}, slots: mk('neu'), own: true }; A.save(); A.switchTeam(2); A.setNav('lineup'); A.renderAll(); }, TEILE); await p.waitForTimeout(150);
    if (await p.$('#guestBack')) { await p.click('#guestBack'); await p.waitForTimeout(150); }
    ok(await p.evaluate(() => (((HFH.ccApi().S.teams[1].team.slots[4].pot || {}).slots || []).filter(x => x && String(x.uid).startsWith('fremdneu'))).length) === 6 && await zwei() === vor, `Potentials, die man danach im anderen Reiter anlegt, bleiben bei „Rückgängig“, das Level kommt zurück (${await zwei()})`);
    // die Teile eines geteilten Teams sind keine eigenen
    const eigene = await p.evaluate(tl => { const A = HFH.ccApi(), S = A.S, mk = eval(tl); S.team.slots[2].pot = { set4: 'Power Rise', set2: 'Precise Set', buff: {}, slots: mk('gast'), own: true }; A.save(); A.setNav('rcalc'); A.renderAll(); A.switchTeam(0); return JSON.stringify(A.rcPieces()).includes('fremdgast'); }, TEILE);
    ok(!eigene, 'Potential-Rechner: Teile aus dem geteilten Team stehen nicht zur Wahl');
    await c.close();
  }

  // ---- 10. zwei Fenster und die Module: nichts geht am Schutz vorbei
  if (teil(10)) {
    const c = await ctx(), p = await open(c); await grund(p); const q = await open(c);
    await p.evaluate(() => { const A = HFH.ccApi(), acc = A.S.accounts; acc.list.push({ id: 'zwei', name: 'Zwei' }); acc.data.zwei = A.newAccountProfile(); A.saveAccounts(); }); await q.reload({ waitUntil: 'load' }); await ready(q);
    await q.evaluate(() => { const A = HFH.ccApi(); A.S.teamName = 'Neuer'; A.save(); }); await p.waitForTimeout(300);
    const r = await p.evaluate(() => { const A = HFH.ccApi(); A.S.team.slots[1].lv = 32; A.save(); A.S.profiles.mine.x = 1; const g = A.saveProfiles(); return { bar: !!document.getElementById('foreignBar'), g, da: JSON.parse(localStorage.getItem('hfh-cc-sim-v1:profiles')).mine.teams.some(t => t.name === 'Neuer'), w: A.switchAccount('zwei'), gesperrt: A.locked() }; });
    ok(r.bar && r.g === false && r.da, 'hier geändert, dort geändert: die Leiste fragt, und auch die Module überschreiben den neueren Stand nicht');
    ok(r.w === false && r.gesperrt, 'solange die Frage offen ist: kein Accountwechsel, Importe warten');
    await p.mouse.click(640, 700); await p.waitForTimeout(500); ok(await p.locator('#foreignBar').count() === 1 && await p.evaluate(() => HFH.ccApi().S.team.slots[1].lv) === 32, 'ein Klick daneben lädt nicht einfach neu');
    await p.click('#foreignKeep'); await p.waitForTimeout(300); ok(await p.evaluate(() => !HFH.ccApi().locked() && JSON.parse(localStorage.getItem('hfh-cc-sim-v1:profiles')).mine.teams[0].team.slots[1].lv === 32), '„Diesen Stand behalten“: gespeichert, und es geht normal weiter');
    // … auch wenn das andere Fenster den Account gewechselt hat und kein Platz mehr ist: Name und Karten gehören danach zusammen, sonst stünden die von „Zwei“ hier
    await p.evaluate(() => { const A = HFH.ccApi(), S = A.S; A.D().characters.slice(0, 60).forEach(x => { const q = A.newPlayer(x.id); delete q.fresh; q.lv = 71; S.roster[x.id] = q; }); A.save(); }); await q.reload({ waitUntil: 'load' }); await ready(q);
    await q.evaluate(() => HFH.ccApi().switchAccount('zwei')); await p.waitForTimeout(300); await p.evaluate(() => { const A = HFH.ccApi(); A.S.team.slots[1].lv = 33; A.save(); }); await p.waitForSelector('#foreignBar');
    await q.close(); await p.evaluate(() => { let n = 6e6; for (let d = n; d > 5; d >>= 1) { try { localStorage.setItem('voll', 'x'.repeat(n)); n += d >> 1; } catch (e) { n -= d >> 1; } } localStorage.setItem('voll', localStorage.getItem('voll').slice(2000)); });
    await p.click('#foreignKeep'); await p.waitForTimeout(300); const stand = () => p.evaluate(() => { const g = k => JSON.parse(localStorage.getItem('hfh-cc-sim-v1:' + k)), a = g('accounts'), m = g('profiles').mine.roster; return [a.cur, Object.values(m).filter(x => x.lv === 71).length, Object.keys(a.data).join()].join(' '); }), da = await stand();
    ok(/^a1 [4-6]\d zwei$/.test(da), '„Diesen Stand behalten“ bei vollem Speicher, dort ein anderer Account: Name und Karten gehören zusammen (' + da + ')');
    await c.close();
  }
  ok(!errs.length, 'keine Fehler auf der Seite' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); server.close(); console.log(fail ? fail + ' Fehler' : 'alles in Ordnung'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
