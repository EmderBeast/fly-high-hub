#!/usr/bin/env node
/* Teams von „Für dich" und „Zwei Karten vergleichen" im CC-Simulator, die schwierigen Fälle (23.12.2026).
   node tools/cc/uebergabe-test.cjs [hub-root]   (braucht playwright, rund 40 s). Den normalen Weg prüfen tools/me/vergleich-test.cjs und fuer-dich-test.cjs.
   Geprüft wird, was vorher im Simulator offen war:
   - „Specialty Trial": der Vergleich spielt trotzdem Club Contest gegen den Boss, der im Kasten steht
   - die Verbesserungs-Suche fürs vorige Team rechnet noch: ein Vergleich aus Japan wartet kurz und rechnet dann wirklich mit JP-Werten
   - „Bald in Global": die Ansicht geht zu, die neuen Reiter sind nach dem Neuladen noch da
   - der Simulator ist in der Hülle schon geladen: der Kasten „Team gegen Team" ist nach dem Wechsel im Bild
   und was danach mit den Reitern passiert:
   - umbenannte oder geänderte Reiter (auch Coach-Stufe, Aufschläger) bleiben, wenn es eng wird; unberührte machen Platz
   - „Coach löschen" in einem Vergleichs-Reiter lässt dem anderen Team seinen Coach
   - eine Kopie und ein geteiltes Team sind wieder normale Teams, die mit dem Kader laufen
   - „Für dich" rechnet mit den Cheers und Bonds aus „Mein Account"
   - ✕ und die Team-Zeilen reagieren auch, während gerechnet wird; eine Zeile öffnet ihr Team, auch wenn ein geänderter Reiter aus demselben Vergleich da ist
   - „Für dich" macht aus fehlenden Karten, Memories und Potentials keine eigenen, auch nicht über „Kopieren"
   - kommt gleich nach dem ersten Team ein zweites, rechnet und scrollt für das erste nichts mehr; wer selbst scrollt oder abbricht, bleibt, wo er ist */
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
global.window = {}; eval(fs.readFileSync(path.join(ROOT, 'me', 'data.js'), 'utf8')); const D = window.HFHME;

(async () => {
  await new Promise(done => server.listen(0, '127.0.0.1', done)); const BASE = `http://127.0.0.1:${server.address().port}`, b = await chromium.launch(), fehler = [];
  // Seite allein öffnen (ohne Hülle), das reicht für alles bis auf das Scrollen
  const open = async (ls = {}, url = '/cc/index.html', init = null) => {
    const c = await b.newContext({ viewport: { width: 1280, height: 800 }, locale: 'en-US', timezoneId: 'Europe/Berlin', serviceWorkers: 'block' }); await c.route(u => u.hostname !== '127.0.0.1' && /^https?:/.test(u.protocol), r => r.abort());
    await c.addInitScript(o => { if (!sessionStorage.once) { sessionStorage.once = 1; for (const k in o) localStorage.setItem(k, typeof o[k] === 'string' ? o[k] : JSON.stringify(o[k])); } }, Object.assign({ 'hfh:lang': 'en' }, ls));
    if (init) await c.addInitScript(init); const p = await c.newPage(); p.on('pageerror', e => fehler.push(e.message)); await p.goto(BASE + url); return { c, p };
  };
  const ready = f => f.waitForFunction(() => { try { return HFH.ccApi().S.teams.length > 3; } catch (e) { return false; } }, null, { timeout: 30000 });
  const row = (reg, id) => { const x = D.cc[reg].find(r => r[0] === id); return { name: D.cards[id][0], pt: id, sp: x[4], team: { slots: Object.fromEntries(x[5].map((q, i) => [i + 1, q])), libero: x[7], bench: [], subs: [], coach: null } }; };
  // Übergabe wie me/app.js toCC: ein Team (a) oder zwei gegeneinander (a, b)
  const give = (f, a, b2, reg = 'gl', extra = {}) => f.evaluate(o => { localStorage.setItem('hfh:scan:handoff', JSON.stringify(Object.assign({ v: 2, t: Date.now(), src: 'me', run: true, est: 0, vals: {} }, o))); dispatchEvent(new Event('focus')); },
    Object.assign({ reg }, row(reg, a), b2 ? { duel: 1, more: [row(reg, b2)] } : {}, extra));
  const taken = f => f.waitForFunction(() => !localStorage.getItem('hfh:scan:handoff'), null, { timeout: 60000 }).then(() => 1).catch(() => 0);
  const done = f => f.waitForFunction(() => { const d = HFH.duellState(); return d && d.done; }, null, { timeout: 60000 }).then(() => 1).catch(() => 0);
  const hub = f => f.evaluate(() => HFH.ccApi().S.teams.filter(t => t.hub).map(t => t.name));

  // Zwei Spuren nebeneinander, jeder Abschnitt hat seinen eigenen Browser-Speicher
  const spur1 = async () => {
  // 1) Specialty Trial offen
  { const { c, p } = await open(); await ready(p); await p.evaluate(() => { const A = HFH.ccApi(), m = document.querySelector('[data-mode=st], #mode [data-v=st]'); if (m) m.click(); else { A.S.cc.ccOpp = A.S.cc.oppSpecialty; A.S.cc.mode = 'st'; A.S.cc.stTrial = 'block'; } A.S.cc.stTrial = 'block'; A.save(); });
    const vor = await p.evaluate(() => HFH.ccApi().S.cc.mode); await give(p, 5501, 5902); await taken(p); await done(p);
    const st = await p.evaluate(() => { const A = HFH.ccApi(), S = A.S, sim = new HFH.Sim(A.D(), JSON.parse(JSON.stringify(A.simTeamOf(S.team))), S.cc, 1, {}); return { mode: S.cc.mode || 'cc', opp: S.cc.oppSpecialty, week: A.ccWeekBoss().spec, sim: (sim.cc || {}).oppSpecialty, kasten: document.getElementById('duel').innerText.split('\n')[1] || '', box: (HFH.duellState() || {}).side }; });
    ok(vor === 'st' && st.mode === 'cc' && st.opp === st.week && st.sim === st.week, 'aus „Specialty Trial": der Vergleich spielt Club Contest gegen den Boss der Woche ' + JSON.stringify([vor, st.mode, st.opp, st.sim]));

    // 2) Coach löschen im ersten Reiter
    const co = await p.evaluate(() => { const A = HFH.ccApi(), S = A.S, i = S.teams.findIndex(t => t.hub), j = S.teams.findIndex((t, k) => t.hub && k !== i), vorher = [i, j].map(k => (S.teams[k].team.coach || {}).id); A.switchTeam(i); document.querySelector('#sbCoach').click(); const del = document.querySelector('#cmDel'); if (del) del.click(); const y = document.querySelector('#cmDelY'); if (y) y.click(); A.save(); return { vorher, da: !!del && !!y, nachher: [i, j].map(k => (S.teams[k].team.coach || {}).id || 0) }; });
    ok(co.da && co.vorher.every(Boolean) && !co.nachher[0] && co.nachher[1] === co.vorher[1], '„Coach löschen" betrifft nur das offene Team ' + JSON.stringify(co)); await c.close(); }

  // 3) Klicks, während gerechnet wird: Maus runter, 120 ms warten, Maus hoch (so lange dauert ein normaler Klick)
  { const { c, p } = await open(); await ready(p); await give(p, 5501, 5902); await taken(p); await done(p);
    const slow = async sel => { const q = await p.locator(sel).first().boundingBox(); await p.mouse.move(q.x + q.width / 2, q.y + Math.min(12, q.height / 2)); await p.mouse.down(); await p.waitForTimeout(120); await p.mouse.up(); await p.waitForTimeout(150); };
    await p.locator('#duel').scrollIntoViewIfNeeded(); await p.waitForTimeout(600); await p.locator('#duel [data-dl=more]').click(); await p.waitForTimeout(200); const l1 = await p.evaluate(() => { const d = HFH.duellState(); return d && !d.done; });
    await slow('#duel .dl-r >> nth=1'); const off = await p.evaluate(() => { const S = HFH.ccApi().S; return S.teams[S.cur].name; }); await p.locator('#duel .dl-h').scrollIntoViewIfNeeded(); await p.waitForTimeout(500); const l2 = await p.evaluate(() => { const d = HFH.duellState(); return d && !d.done; });
    await slow('#duel [data-dl=x]'); ok(l1 && /Kageyama/.test(off), 'während gerechnet wird: Klick auf ein Team öffnet es (' + off + ')'); ok(l2 && await p.evaluate(() => !HFH.duellState() && !document.querySelector('#duel .panel')), 'während gerechnet wird: ✕ beendet den Vergleich');

    // 4) Reiter: umbenannt, Coach-Stufe geändert, unberührt
    await p.evaluate(() => { const A = HFH.ccApi(), S = A.S; [...S.teams].forEach(() => { const k = S.teams.findIndex(t => t.hub); if (k >= 0) A.deleteTeam(k); }); }); const Q = [[5501, 5902], [5601, 5302], [5702, 5502], [5602, 5104]];   // acht Karten mit acht verschiedenen Teams gegen den Boss der Woche
    for (const [a, z] of Q.slice(0, 2)) { await give(p, a, z); await taken(p); await done(p); }
    const namen = await hub(p); await p.evaluate(() => { const A = HFH.ccApi(), S = A.S, H = S.teams.map((t, i) => t.hub ? i : -1).filter(i => i >= 0); S.teams[H[0]].name = 'Mein Favorit'; if (S.cur === H[0]) S.teamName = 'Mein Favorit'; const t = S.teams[H[1]].team; t.coach.level = 3; const u = S.teams[H[2]].team; u.serveSub = { out: u.slots[1].id, in: (u.bench.find(Boolean) || {}).id, afterRally: 2 }; A.save(); });
    for (const [a, z] of Q.slice(2)) { await give(p, a, z); await taken(p); await done(p); } await give(p, 5603, 5004); await taken(p); await p.waitForTimeout(800);
    const nach = await p.evaluate(() => HFH.ccApi().S.teams.map(t => t.name)); ok(['Mein Favorit', namen[1], namen[2]].every(n => nach.includes(n)) && !nach.includes(namen[3]), `umbenannte und geänderte Reiter bleiben, der unberührte (${namen[3]}) macht Platz: ${nach.join(', ')}`);
    await give(p, 5501, 5902); await taken(p); await p.waitForTimeout(600); const neu = await p.evaluate(n => { const S = HFH.ccApi().S; return S.teams.filter(t => t.name === n).map(t => (t.team.coach || {}).level); }, namen[1]); ok(!neu.length || neu.length === 1 ? neu[0] === 3 : neu.some(l => l !== 3), 'ein geänderter Reiter wird nicht als gemessenes Team ausgegeben (Coach-Stufen ' + neu + ')');
    await done(p); const zeile = await p.evaluate(() => [0, 1].map(i => { const A = HFH.ccApi(), S = A.S; document.querySelector(`#duel [data-dl="${i}"]`).click(); return [S.teamName, (S.team.coach || {}).level]; })); ok(/^Oikawa/.test(zeile[0][0]) && /^Kageyama/.test(zeile[1][0]) && zeile[1][1] !== 3, 'die Zeilen im Kasten öffnen die Teams, die gerade gespielt haben ' + JSON.stringify(zeile));
    await p.evaluate(() => { const A = HFH.ccApi(), S = A.S; S.teamName = 'Umbau'; S.team.coach.level = 7; A.save(); A.switchTeam(0); document.querySelector('#duel [data-dl="1"]').click(); }); ok(await p.evaluate(() => HFH.ccApi().S.teamName) === 'Umbau', 'auch nach einem Umbau findet die Zeile ihren Reiter'); await c.close(); }

  }, spur2 = async () => {
  // 5) „Bald in Global" war offen
  { const { c, p } = await open({ 'hfhcc.soon': 'true' }); await ready(p); const an = await p.waitForFunction(() => HFH.soonCur && HFH.soonCur() && document.querySelector('.pf-soon.on'), null, { timeout: 30000 }).then(() => true).catch(() => false);
    await give(p, 5501, 5902); await taken(p); await done(p); await p.waitForTimeout(400); const zu = await p.evaluate(() => !document.querySelector('.pf-soon.on') && !HFH.soonCur()); await p.reload(); await ready(p); await p.waitForTimeout(600);
    ok(an && zu && (await hub(p)).length === 2, `„Bald in Global" war offen (${an}): die Ansicht geht zu (${zu}), nach dem Neuladen sind beide Reiter da (${await hub(p)})`);

    // 6) Kopie = normales Team; das Team selbst trägt keine Marke, also auch nicht beim Teilen
    const k = await p.evaluate(async () => { const A = HFH.ccApi(), S = A.S; A.switchTeam(S.teams.findIndex(t => t.hub)); const solo = S.teams[S.cur].solo; A.setNav('io', true); await new Promise(r => setTimeout(r, 300)); const btn = document.querySelector('#tsave'); if (btn) btn.click(); else S.teams.push({ name: S.teamName + ' (2)', team: JSON.parse(JSON.stringify(S.team)) }); const n = S.teams[S.teams.length - 1]; return { solo, btn: !!btn, name: n.name, kopie: n.solo || 0, imTeam: 'solo' in n.team || 'hub' in n.team }; });
    ok(k.solo === 'full' && !k.kopie && !k.imTeam, 'eine Kopie ist ein normales Team, im Team selbst steht keine Marke ' + JSON.stringify(k)); await c.close(); }

  // 7) Suche fürs vorige Team läuft noch, dann ein Vergleich aus Japan
  { const { c, p } = await open(); await ready(p); await p.evaluate(() => { const S = HFH.ccApi().S, m = S.profiles.mine; m.cheer = HFH.cheerMax(); m.coll = { def: 3, lv: {} }; S.cheer = m.cheer; S.coll = m.coll; HFH.ccApi().save(); }); await give(p, 5501); await taken(p);
    const laeuft = await p.waitForSelector('#impStop', { state: 'attached', timeout: 30000 }).then(() => 1).catch(() => 0);
    const mein = await p.evaluate(() => { const A = HFH.ccApi(), S = A.S, T = A.simTeamOf(S.team), t = JSON.stringify(T); return { prof: S.prof, name: S.teamName, cheer: JSON.stringify(S.cheer) === JSON.stringify(S.profiles.mine.cheer), coll: S.coll.def, solo: S.teams[S.cur].solo, laenge: t.length }; });
    ok(mein.prof === 'mine' && mein.solo === 1 && mein.cheer && mein.coll === 3, '„Für dich" rechnet mit Cheers und Bonds aus „Mein Account" ' + JSON.stringify(mein));
    await give(p, 5505, 5701, 'jp'); const da = await taken(p); await done(p); const jp = await p.evaluate(() => { const A = HFH.ccApi(), d = HFH.duellState(); return { ver: A.VER().v, reg: A.S.cc.region, prof: A.S.prof, side: d ? d.side.map(s => [s.name, Math.round(s.avg / 1e6)]) : [] }; });
    ok(laeuft && da && jp.ver === 'jp' && jp.reg !== 'gl' && jp.prof === 'lab' && jp.side.length === 2 && jp.side[0][1] > 300, 'Vergleich aus Japan, während die Suche noch lief: JP-Werte ' + JSON.stringify(jp)); await c.close(); }

  // 9) „Für dich" in „Mein Account": Das Team ist gemessen, nicht dein Besitz. Einmal mit einer eigenen Karte, einmal ganz ohne
  for (const eigene of [[5501], null]) { const { c, p } = await open(eigene ? { 'hfh:own': { v: 1, t: 1, chars: eigene }, 'hfh:own:push': { t: 1 } } : {}); await ready(p); await p.waitForTimeout(600); const vor = await p.evaluate(() => JSON.stringify(HFH.ccApi().S.profiles.mine.roster)); await give(p, 5501); await taken(p); await p.waitForTimeout(300);
    const inv = await p.evaluate(() => { const A = HFH.ccApi(), S = A.S, m = A.aiOwnMems().size, t = A.rcPieces().length, o = S.profiles.mine.own || {}; A.save(); return { prof: S.prof, team: A.teamMembers(S.team).length, chars: o.chars, mems: Object.keys(o.mems || {}).length, m, t }; });
    ok(inv.prof === 'mine' && inv.team > 6 && String(inv.chars) === String(eigene || []) && !inv.mems && !inv.m && !inv.t, `„Für dich" ${eigene ? 'mit einer eigenen Karte' : 'ohne eigene Karten'}: fehlende Karten, Memories und Potentials zählen nicht als deine ` + JSON.stringify(inv));
    const k = await p.evaluate(async () => { const A = HFH.ccApi(), S = A.S, team = JSON.stringify(A.simTeamOf(S.team)); A.setNav('io', true); await new Promise(r => setTimeout(r, 300)); document.querySelector('#tsave').click(); await new Promise(r => setTimeout(r, 300)); A.save(); return { name: S.teamName, hub: S.teams[S.cur].hub || 0, gleich: JSON.stringify(A.simTeamOf(S.team)) === team, m: A.aiOwnMems().size, t: A.rcPieces().length }; });
    const nach = await p.evaluate(() => JSON.stringify(HFH.ccApi().S.profiles.mine.roster)); ok(/ \(2\)$/.test(k.name) && !k.hub && k.gleich && !k.m && !k.t && vor === nach, `eine Kopie davon (${k.name}) lässt den Kader, wie er war ` + JSON.stringify([k, vor.length, nach.length])); await c.close(); }

  // 9b) Dein eigenes Inventar, während so ein Team offen ist: Es bleibt das deiner Teams, und was du hinzufügst, gehört dir
  { const { c, p } = await open({ 'hfh:own': { v: 1, t: 1, chars: [5501] }, 'hfh:own:push': { t: 1 } }); await ready(p); await p.waitForTimeout(600);
    const six = await p.evaluate(() => { const A = HFH.ccApi(), S = A.S, pl = A.clone(S.roster[5501]); pl.pot = A.aiPotOf(HFH.POT_SLOTS.map((slot, j) => ({ uid: 'eigen' + j, slot, set: 'Power Rise', lv: 12, main: (HFH.POT_MAIN[slot] || [])[0], rolls: { crit: 3 + j } }))); S.team.slots[1] = pl; S.teamName = 'Mein Team'; A.save(); A.renderAll(); return A.rcPieces().filter(q => q.char === 5501).length; });
    await give(p, 5501); await taken(p); await p.waitForTimeout(300); await p.evaluate(() => HFH.ccApi().setNav('inv', true)); await p.waitForTimeout(300); await p.evaluate(() => { const t = document.querySelector('[data-ivtab=pot]'); if (t) t.click(); }); await p.waitForTimeout(300);
    const zeig = () => p.evaluate(() => { const e = document.querySelector('[data-ivc="5501"] .iv-pc'); return e ? e.textContent : ''; }), da = await zeig();
    ok(six === 6 && da === '6/6', `Inventar, während ein gemessenes Team offen ist: dein Spieler trägt seine sechs Teile (${da})`);
    // Teile aus Bildern: das Lesen der Bilder ist hier nachgestellt, der Rest ist der normale Weg im Spieler-Fenster. Zweimal dasselbe Bild bleibt ein Teil
    await p.evaluate(() => { HFH.POTREAD = { readFile: async () => ({ ok: true, issues: [], piece: { slot: 'II', set: 'Power Vibe', lv: 9, main: HFH.POT_MAIN.II[0], rolls: { crit: 5 } } }) }; HFH.ccApi().setNav('lineup', true); }); await p.waitForTimeout(300);
    const vor = await p.evaluate(() => HFH.ccApi().rcPieces().length); let text = '';
    for (let i = 0; i < 2; i++) { await p.locator('#court [data-kind="slot"][data-idx="1"]').first().click(); await p.waitForSelector('#pmPicsIn', { state: 'attached' }); await p.setInputFiles('#pmPicsIn', { name: 'teil.png', mimeType: 'image/png', buffer: Buffer.from('x') }); await p.waitForTimeout(500); if (!i) text = await p.evaluate(() => (document.querySelector('#toast, .toast') || {}).innerText || ''); await p.keyboard.press('Escape'); await p.waitForTimeout(300); }
    const nach = await p.evaluate(() => { const A = HFH.ccApi(); return { n: A.rcPieces().length, im: A.rcPieces().filter(q => q.set === 'Power Vibe' && q.lv === 9).length, solo: A.S.teams[A.S.cur].solo, eigene: A.rcPieces().filter(q => q.char === 5501).length }; });
    ok(nach.solo === 1 && nach.n === vor + 1 && nach.im === 1 && nach.eigene === 6 && !/back in the inventory/i.test(text), 'Teile aus eigenen Bildern landen im Inventar, einmal, und niemand legt dafür etwas ab ' + JSON.stringify([vor, nach, text])); await c.close(); }

  // 10) Zwei Übergaben kurz hintereinander: für die erste rechnet nichts mehr
  { const { c, p } = await open(); await ready(p); await give(p, 5501); await taken(p); await give(p, 5601, 5302); await taken(p); await done(p); await p.waitForTimeout(1500);
    const r = await p.evaluate(() => { const S = HFH.ccApi().S, q = document.getElementById('duel').getBoundingClientRect(); return { sim: !!(S.running || S.result), suche: !!document.getElementById('impStop'), fertig: (HFH.duellState() || {}).done, top: Math.round(q.top) }; });
    ok(r.fertig && !r.sim && !r.suche && r.top > -40 && r.top < 480, 'zwei Übergaben kurz hintereinander: Simulation und Suche fürs erste Team starten nicht mehr ' + JSON.stringify(r)); await c.close(); }

  // 10b) Ein Team aus dem Scanner kommt, während der Kasten vom letzten Vergleich noch steht
  { const { c, p } = await open(); await ready(p); await give(p, 5501, 5902); await taken(p); await done(p); await p.evaluate(o => { localStorage.setItem('hfh:scan:handoff', JSON.stringify(o)); dispatchEvent(new Event('focus')); }, { v: 1, t: Date.now(), name: 'Vom Bild', team: row('gl', 5601).team, vals: {}, run: false }); await taken(p); await p.waitForTimeout(300);
    const r = await p.evaluate(() => ({ kasten: !!document.querySelector('#duel .panel'), stand: !!HFH.duellState(), offen: HFH.ccApi().S.teamName })); ok(!r.kasten && !r.stand && r.offen === 'Vom Bild', 'Team aus dem Scanner: der Kasten vom letzten Vergleich ist weg ' + JSON.stringify(r)); await c.close(); }

  // 11) Scrollen zur Vorschlagsliste: nur, wenn sie fertig ist und niemand selbst gescrollt hat. Die Seite fragt alle 500 ms nach, hier schneller; nur Vorschläge zum Wechsel-Plan (rund 10 s)
  { const { c, p } = await open({ 'hfh-cc-sim-v1:impCats': { pot: false, mem: false, skill: false, roster: false, fresh: false, plan: true } }, '/cc/index.html', () => { const si = window.setInterval.bind(window); window.setInterval = (f, ms, ...a) => si(f, ms === 500 ? 10 : ms, ...a); }); await ready(p);
    const sucht = () => p.waitForSelector('#impStop', { state: 'attached', timeout: 60000 }).then(() => p.waitForTimeout(900)), oben = () => p.evaluate(() => window.scrollTo(0, 0)), y = () => p.evaluate(() => Math.round(scrollY)), listeOben = () => p.evaluate(() => Math.round(document.getElementById('imp').getBoundingClientRect().top)), fertig = () => p.waitForFunction(() => !document.getElementById('impStop'), null, { timeout: 120000 }).then(() => p.waitForTimeout(900));
    await give(p, 5501); await sucht(); await p.evaluate(() => document.getElementById('impStop').click()); await oben(); await p.waitForTimeout(3600); ok(await y() === 0, 'Suche abgebrochen: die Seite bleibt oben stehen ' + await y());
    await give(p, 5902); await taken(p); await sucht(); await oben(); await fertig(); const t1 = await listeOben(); ok(await y() > 0 && t1 > -60 && t1 < 640, 'Suche fertig: die Liste ist im Bild ' + JSON.stringify([await y(), t1]));
    await give(p, 5601); await taken(p); await sucht(); await oben(); await p.mouse.move(400, 300); await p.mouse.wheel(0, 40); await p.waitForTimeout(400); const vorher = await y(); await fertig(); ok(await y() === vorher, 'selbst gescrollt, während gesucht wird: die Seite springt nicht ' + JSON.stringify([vorher, await y()])); await c.close(); }

  }, spur3 = async () => {
  // 8) In der Hülle: Simulator schon geladen, dann Vergleich
  for (const [w, h] of [[1280, 720], [390, 844]]) { const { c, p } = await open({}, '/index.html#cc/lineup'); await p.setViewportSize({ width: w, height: h }); const fr = async re => { for (let i = 0; i < 200; i++) { const f = p.frames().find(f => re.test(f.url())); if (f) return f; await p.waitForTimeout(50); } };
    const cc = await fr(/\/cc\//); await ready(cc); await p.evaluate(() => { location.hash = '#me/compare/5501-5902'; }); const me = await fr(/\/me\//); await me.waitForSelector('[data-act=test], [data-vs=test], .vs-test button', { timeout: 20000 }).catch(() => {}); const btn = me.locator('button', { hasText: /simulator/i }).first(); await btn.click();
    await done(cc); await p.waitForTimeout(1200); const r = await cc.evaluate(() => { const q = document.getElementById('duel').getBoundingClientRect(); return { top: Math.round(q.top), h: Math.round(q.height), ih: innerHeight, hash: parent.location.hash }; });
    ok(r.h > 150 && r.top > -40 && r.top < r.ih * 0.6, `${w} Pixel, Simulator war schon geladen: der Kasten ist im Bild ` + JSON.stringify(r)); await c.close(); }

  // 8b) Langsames Gerät: Der Simulator lädt erst, und die Hülle öffnet seine Seite nach der Übergabe. Dabei springt er nach oben. Der Kasten kommt wieder ins Bild, aber nicht mehr, sobald jemand selbst scrollt
  for (const selbst of [false, true]) { const { c, p } = await open(); await ready(p); await give(p, 5501, 5902); await p.waitForFunction(() => HFH.duellState(), null, { timeout: 30000 }); await p.waitForTimeout(150); if (selbst) { await p.mouse.move(600, 400); await p.mouse.wheel(0, 30); } await p.evaluate(() => window.scrollTo(0, 0)); await done(p); await p.waitForTimeout(1000);
    const r = await p.evaluate(() => { const q = document.getElementById('duel').getBoundingClientRect(); return { top: Math.round(q.top), y: Math.round(scrollY), ih: innerHeight }; });
    ok(selbst ? r.y < 60 : r.top > -60 && r.top < r.ih * 0.7, selbst ? 'selbst gescrollt, während gespielt wird: die Seite springt nicht ' + JSON.stringify(r) : 'die Seite springt nach der Übergabe nach oben: der Kasten kommt wieder ins Bild ' + JSON.stringify(r)); await c.close(); }

  };
  await Promise.all([spur1().then(spur3), spur2()]);
  ok(!fehler.length, 'keine JavaScript-Fehler ' + [...new Set(fehler)].join(' | '));
  await b.close(); server.close(); console.log(bad ? `${bad} Fehler` : 'Alles ok'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('ABBRUCH', e); process.exit(1); });
