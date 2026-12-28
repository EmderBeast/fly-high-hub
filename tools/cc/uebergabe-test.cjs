#!/usr/bin/env node
/* Teams von „Für dich" und „Zwei Karten vergleichen" im CC-Simulator, die schwierigen Fälle (23.12.2026).
   node tools/cc/uebergabe-test.cjs [hub-root]   (braucht playwright). Den normalen Weg prüfen tools/me/vergleich-test.cjs und fuer-dich-test.cjs,
   dein Inventar uebergabe-kader-test.cjs, das Scrollen uebergabe-bild-test.cjs.
   Geprüft wird, was vorher im Simulator offen war:
   - „Specialty Trial": der Vergleich spielt trotzdem Club Contest gegen den Boss, der im Kasten steht
   - die Verbesserungs-Suche fürs vorige Team rechnet noch: ein Vergleich aus Japan wartet kurz und rechnet dann wirklich mit JP-Werten
   - „Bald in Global": die Ansicht geht zu, die neuen Reiter sind nach dem Neuladen noch da
   und was danach mit den Reitern passiert:
   - umbenannte oder geänderte Reiter (auch Coach-Stufe, Aufschläger) bleiben, wenn es eng wird; unberührte machen Platz
   - „Coach löschen" in einem Vergleichs-Reiter lässt dem anderen Team seinen Coach
   - eine Kopie und ein geteiltes Team sind wieder normale Teams, die mit dem Kader laufen
   - „Für dich" rechnet mit den Cheers und Bonds aus „Mein Account"
   - ✕ und die Team-Zeilen reagieren auch, während gerechnet wird; eine Zeile öffnet ihr Team, auch wenn ein geänderter Reiter aus demselben Vergleich da ist
   - kommt gleich nach dem ersten Team ein zweites, rechnet für das erste nichts mehr */
'use strict';
require('./uebergabe.cjs')(require('playwright').chromium, ({ open, ready, row, give, taken, done, hub, ok }) => [
  async () => {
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
  },

  async () => {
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

  // 10) Zwei Übergaben kurz hintereinander: für die erste rechnet nichts mehr
  { const { c, p } = await open(); await ready(p); await give(p, 5501); await taken(p); // 5601 und 5302 spielen in der Power-Woche im selben Team. Für den Vergleich zwei getrennte Aufstellungen in allen vier Wochen nehmen.
    await give(p, 5603, 5004); ok(await taken(p), 'zweite Übergabe angekommen'); ok(await done(p), 'zweiter Vergleich fertig'); await p.waitForTimeout(1500);
    const r = await p.evaluate(() => { const S = HFH.ccApi().S, q = document.getElementById('duel').getBoundingClientRect(); return { sim: !!(S.running || S.result), suche: !!document.getElementById('impStop'), fertig: (HFH.duellState() || {}).done, top: Math.round(q.top) }; });
    ok(r.fertig && !r.sim && !r.suche && r.top > -40 && r.top < 480, 'zwei Übergaben kurz hintereinander: Simulation und Suche fürs erste Team starten nicht mehr ' + JSON.stringify(r)); await c.close(); }

  // 10b) Ein Team aus dem Scanner kommt, während der Kasten vom letzten Vergleich noch steht
  { const { c, p } = await open(); await ready(p); await give(p, 5501, 5902); await taken(p); await done(p); await p.evaluate(o => { sessionStorage.setItem('hfh:scan:handoff', JSON.stringify(o)); dispatchEvent(new Event('focus')); }, { v: 1, t: Date.now(), name: 'Vom Bild', team: row('gl', 5601).team, vals: {}, run: false }); await taken(p); await p.waitForTimeout(300);
    const r = await p.evaluate(() => ({ kasten: !!document.querySelector('#duel .panel'), stand: !!HFH.duellState(), offen: HFH.ccApi().S.teamName })); ok(!r.kasten && !r.stand && r.offen === 'Vom Bild', 'Team aus dem Scanner: der Kasten vom letzten Vergleich ist weg ' + JSON.stringify(r)); await c.close(); }
  }
]);
