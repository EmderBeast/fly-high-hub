#!/usr/bin/env node
/* „Bestes Team aus deinen Karten“: was dabei nie verloren gehen darf (24.12.2026). node tools/cc/startteam-schutz-test.cjs [hub-root]   (braucht playwright, rund 40 s)
   Jeder Punkt war vor dem Livegang ein Fund der unabhängigen Prüfung. Geprüft wird:
   - eigene Karten: Karten aus dem Hub kommen dazu, nur dort abgewählte fallen weg. Was allein der Simulator kennt, bleibt (mehr dazu: eine-liste-test.cjs)
   - eigene Werte: ein übernommenes Team ändert im Kader nichts, auch wenn mehrere dieselbe Memory tragen oder inzwischen das Konto neu eingelesen wurde
   - das gefundene Team: Doppelklick, gehaltene Eingabetaste, volle Team-Reiter, ein zweites Fenster, ein Neuladen und ein Profilwechsel kosten es nicht. Zweimal genommen steht es einmal da
   - das Fenster geht zu, bevor eine andere Seite, ein anderes Profil oder ein anderes Team aufgeht (das Menü des Hubs liegt daneben und lässt sich weiter antippen)
   - „Bestes Team suchen“ öffnet immer die schnelle Suche, eine JP-Ansicht bleibt JP, und zehn Karten von fünf Spielern enden in einem Hinweis statt in einem Fehler */
'use strict';
const KARTEN = [5903, 2705, 1105, 1507, 1204, 1110, 1216, 1112, 1533, 1246, 1234, 1309, 1304, 1207, 1512, 1341, 1302, 1135, 2203, 3202, 1106, 2702];
const EIGEN = [1105, 1507, 1204, 1110, 1112, 1533, 1309, 2705];   // acht verschiedene Spieler, damit steht ein Team
const OWN = { 'hfh:own': { v: 1, t: 1, chars: KARTEN } }, PROFILE = 'hfh-cc-sim-v1:profiles';

require('./uebergabe.cjs')(require('playwright').chromium, ({ open, ready, ok, kurz }) => {
  const warte = (p, f, a, ms = 60000) => p.waitForFunction(f, a, { timeout: ms }).then(() => 1).catch(() => 0);
  const PAUSE = 380;   // kurz nach jedem Seitenwechsel nimmt das Fenster keine Klicks an (Schutz vor dem zweiten Klick eines Doppelklicks)
  const klick = async (p, s) => { await p.waitForSelector(s, { timeout: 20000 }); await p.waitForTimeout(PAUSE); await p.click(s, { timeout: 10000 }); };
  const da = p => p.evaluate(() => { const d = document.querySelector('#qtDlg'); return !!(d && d.open); }), rechnet = p => warte(p, () => document.querySelector('#qtDlg .progress'), null, 15000);
  const auf = async p => { await warte(p, () => document.querySelector('#court [data-ttbest]') && !HFH.ccApi().S.running); await p.locator('#court [data-ttbest]').first().click(); await warte(p, () => document.querySelector('#qtDlg'), null, 20000); };
  const fertig = p => warte(p, () => document.querySelector('#qtMore')), suche = async p => { await auf(p); await klick(p, '#qtGo'); await fertig(p); };
  const kam = p => warte(p, () => { const S = HFH.ccApi().S; return S.result && !S.running && S.teams[S.cur].hub; }, null, 20000), nimm = async p => { await klick(p, '#qtTake'); return kam(p); };
  const reiter = p => p.evaluate(() => { const S = HFH.ccApi().S, t = S.teams[S.cur]; return { name: t.name, solo: !!t.solo, prof: S.prof, start: [1, 2, 3, 4, 5, 6].filter(i => S.team.slots[i]).length }; });
  const eigen = p => p.evaluate(() => { const A = HFH.ccApi(); return [...A.ownIds(A.S.profiles.mine)].sort((a, b) => a - b).join(); });
  const kader = p => p.evaluate(() => JSON.stringify(Object.entries(HFH.ccApi().S.profiles.mine.roster).sort((a, b) => a[0] - b[0])));
  // Merker wie von „Meine Karten“ und „Für dich“: schon vor dem Laden da oder später auf der offenen Seite
  const vorher = q => `try { if (!sessionStorage.mk) { sessionStorage.mk = 1; sessionStorage.setItem('hfh:quick', JSON.stringify(Object.assign({ t: Date.now() }, ${JSON.stringify(q)}))); } } catch (e) {}`;
  const merker = (p, q) => p.evaluate(q => { sessionStorage.setItem('hfh:quick', JSON.stringify(Object.assign({ t: Date.now() }, q))); dispatchEvent(new Event('focus')); }, q);
  // Eigene Werte für ids: Level 78, Potentials nach dem Guide, dazu je eine eigene Memory oder auf derselben Position dieselbe
  const werte = (p, ids, gleich) => p.evaluate(([ids, gleich]) => {
    const A = HFH.ccApi(), S = A.S, m = S.profiles.mine; m.own = { chars: ids.slice(), mems: {}, off: [] };
    ids.forEach((id, i) => { const q = A.PL(id), g = A.guidePresets(id)[0], M = A.D().memories.filter(x => x.pos === A.ch(id).pos && x.rarity === 'SSR'); q.lv = 78; q.memory = { id: M[gleich ? 0 : i % M.length].id, lv: 5 }; q.pot = g ? A.clone(g.pot) : null; A.fixRes(q); S.roster[id] = q; });
    m.roster = S.roster; A.save(); A.renderAll(); return new Set(ids.map(id => S.roster[id].memory.id)).size;
  }, [ids, !!gleich]);
  const coach = p => p.evaluate(() => { const A = HFH.ccApi(); A.S.coaches.push({ uid: 'k1', id: A.D().coaches[0].id, lv: 3, level: 9, pas: [] }); A.save(); });   // ohne eigenen Coach hilft einer aus, dann steht das Team für sich
  // Ein eigenes Team, das niemand so aufstellen würde: ohne Zuspieler. eigene: mit den Werten aus dem Kader, sonst mit Karten, an denen noch nichts eingestellt ist
  const altesTeam = (p, eigene) => p.evaluate(eigene => { const A = HFH.ccApi(), S = A.S; [1105, 1507, 1204, 1110, 1112, 1533].forEach((id, i) => { S.team.slots[i + 1] = eigene ? A.clone(S.roster[id]) : A.PL(id); }); S.teamName = 'Altes Team'; A.save(); A.renderAll(); }, !!eigene);
  const vergleich = async p => { await suche(p); return p.evaluate(() => document.querySelector('#qtDlg').innerText.replace(/\s+/g, ' ')); };
  // Teile laufen nebeneinander, die Punkte darin nacheinander. Bricht einer ab, kommen die übrigen trotzdem dran
  const teil = (...l) => async () => { for (const [was, ls, url, init, f] of l) { const { c, p } = await open(ls, url, init); try { await ready(p); await f(p, c); } catch (e) { ok(false, `${was}: abgebrochen, ${String(e.message).split('\n')[0]}`); } await c.close(); } };
  const CC = '/cc/index.html', NR0 = { 'hfhme:prefs': { nr: false } };
  const simKennt = { [PROFILE]: { mine: { teams: [], roster: { 1101: { id: 1101, lv: 71 }, 2203: { id: 2203, lv: 80 } }, own: { chars: [1101, 2203, 5104], mems: {}, off: [1106] } } } };

  return [
    // 1) Karten kommen dazu und gehen nie von selbst weg
    teil(
      ['„Bestes Team suchen“', Object.assign({ 'hfh:own': { v: 1, t: 5, chars: [1204, 1106], off: [2203, 1512] } }, simKennt), CC, vorher({}), async p => {
        await warte(p, () => document.querySelector('#qtDlg')); const e = await eigen(p); ok(e === '1101,1106,1204,5104', '„Bestes Team suchen“ nimmt Karten dazu, nur die abgewählte fällt weg: ' + e);
        ok(await p.evaluate(() => HFH.ccApi().S.profiles.mine.roster[1101].lv === 71), 'und die eigenen Werte bleiben'); }],
      ['nur geöffnet', Object.assign({ 'hfh:own': { v: 1, t: 5, chars: [1204], off: [5104] } }, simKennt), CC, null, async p => { await p.waitForTimeout(600); const e = await eigen(p); ok(e === '1101,1204,2203', 'wer den Simulator nur öffnet, hat dort genauso alle Karten: ' + e); }],
      ['Kader ohne Liste', { 'hfh:own': { v: 1, t: 5, chars: [1204] }, [PROFILE]: { mine: { teams: [], roster: simKennt[PROFILE].mine.roster } } }, CC, vorher({}), async p => { await warte(p, () => document.querySelector('#qtDlg')); const e = await eigen(p); ok(e === '1101,1204,2203', 'ohne Liste im Simulator zählt mit, wer schon im Kader steht: ' + e); }],
      ['zehn Karten von fünf Spielern', NR0, CC, null, async p => {
        const n = await p.evaluate(() => { const A = HFH.ccApi(), by = {}, m = A.S.profiles.mine; A.D().characters.forEach(x => { if (x.pos !== 'Li' && HFH.isGlobal(x.id)) (by[x.name.replace(/ \(.*/, '')] = by[x.name.replace(/ \(.*/, '')] || []).push(x.id); });
          m.own = { chars: Object.values(by).filter(l => l.length > 1).slice(0, 5).flatMap(l => l.slice(0, 2)), mems: {}, off: [] }; m.roster = A.S.roster = {}; A.save(); A.renderAll(); return m.own.chars.length; });
        await auf(p); const t = await p.evaluate(() => document.querySelector('#qtDlg').innerText); ok(n === 10 && /at least six different players/.test(t) && /So far it knows 5\./.test(t) && !await p.$('#qtGo'), 'zehn Karten von fünf Spielern: das Fenster sagt, was fehlt'); }],
      ['frische Karten', {}, CC, null, async p => { const r = await p.evaluate(() => { const A = HFH.ccApi(); return A.D().characters.filter(x => { const q = A.PL(x.id); A.fixRes(q); const frisch = A.cardBare(q) && A.cardBare(A.PL(x.id)); q.lv = 60; return !frisch || A.cardBare(q); }).map(x => x.rarity); }); ok(!r.length, 'eine Karte ohne Eintrag zählt in jeder Seltenheit als voll ausgebaut, mit eingetragenem Level nicht mehr ' + [...new Set(r)]); }]
    ),

    // 2) Eigene Werte: Der Kader bleibt Zeichen für Zeichen gleich
    teil(
      ['dieselbe Memory', NR0, CC, null, async p => { await kurz(p); const n = await werte(p, EIGEN, true), vor = await kader(p); await suche(p); await nimm(p); const r = await reiter(p); ok(n < EIGEN.length && r.start === 6 && r.solo && await kader(p) === vor, `mehrere tragen dieselbe Memory: das Team steht für sich, der Kader bleibt gleich ${JSON.stringify(r)}`); }],
      ['eigene Memorys', NR0, CC, null, async p => { await kurz(p); await coach(p); const n = await werte(p, EIGEN), vor = await kader(p); await suche(p); await nimm(p); const r = await reiter(p); ok(n === EIGEN.length && r.start === 6 && !r.solo && await kader(p) === vor, `alle spielen genau wie eingetragen: ein Team wie jedes andere ${JSON.stringify(r)}`); }],
      ['neu eingelesen', NR0, CC, null, async p => { await kurz(p); await werte(p, EIGEN); await suche(p); await p.evaluate(ids => { const A = HFH.ccApi(); ids.forEach(id => { A.S.roster[id].lv = 80; A.S.roster[id].memory.lv = 3; }); A.save(); }, EIGEN); const vor = await kader(p); await nimm(p); ok(await kader(p) === vor && (await reiter(p)).solo, 'neu eingelesene Werte überschreibt ein älteres Ergebnis nicht'); }],
      ['Vergleich mit dem eigenen Team', NR0, CC, null, async p => { await kurz(p); await coach(p); await werte(p, EIGEN.concat(2203)); await altesTeam(p, 1); const t = await vergleich(p); ok(/\+[\d.]+% compared with your team “Altes Team” \([\d.,]+M?\)/.test(t) && !/fully built/.test(t), 'mit eigenen Werten steht der Gewinn gegenüber dem eigenen Team da: ' + t.slice(24, 170)); }],
      ['Vergleich ohne eigene Werte', OWN, CC, null, async p => { await kurz(p); await altesTeam(p); const t = await vergleich(p); ok(/\+[\d.]+% compared with your team “Altes Team” \([^)]+\)\. Cards without values of yours count as fully built there too/.test(t), 'ohne eigene Werte zählt auch das eigene Team als voll ausgebaut, und das steht dabei: ' + t.slice(24, 200)); }],
      ['kaputte Liste', Object.assign({}, OWN, { [PROFILE]: { mine: { teams: [], roster: {}, own: { chars: [1101, 999999, null, 'x'], mems: {}, off: 7 } } } }), CC, null, async p => { await kurz(p); await suche(p); await nimm(p); const r = await reiter(p); ok(r.start === 6, 'eine beschädigte Kartenliste hält die Suche nicht auf ' + JSON.stringify(r)); }]
    ),

    // 3) Doppelklick, gehaltene Taste, volle Reiter
    teil(
      ['Doppelklick', OWN, CC, null, async p => {
        await kurz(p); await auf(p); await p.waitForTimeout(PAUSE); await p.dblclick('#qtGo', { timeout: 10000 }); await p.waitForTimeout(500); ok(await da(p) && !!await p.$('#qtDlg .progress'), 'Doppelklick auf „Team suchen“: es sucht'); await fertig(p);
        await p.waitForTimeout(PAUSE); await p.dblclick('#qtMore', { timeout: 10000 }); await p.waitForTimeout(500); ok(await da(p) && !!await p.$('#qtDlg .lu-court'), 'Doppelklick auf „Weiter suchen“: das Team bleibt da'); await fertig(p); }],
      ['gehaltene Taste', OWN, CC, null, async p => { await kurz(p); await suche(p); await p.waitForTimeout(PAUSE); await p.focus('#qtMore'); for (let i = 0; i < 24; i++) { await p.keyboard.down('Enter'); await p.waitForTimeout(30); } await p.keyboard.up('Enter'); ok(await da(p), 'Eingabetaste gehalten: das Fenster bleibt'); }],
      ['volle Reiter', OWN, CC, null, async p => {
        // alle zwölf Reiter belegt, darunter ein früher gefundenes Startteam, an dem niemand etwas geändert hat
        await kurz(p); await suche(p); await nimm(p); const alt = (await reiter(p)).name; await p.evaluate(() => { const A = HFH.ccApi(), S = A.S; A.save(); const v = A.clone(S.team); S.teams.forEach(t => { if (!A.isFixedTab(t) && !A.teamMembers(t.team).length) { t.team = A.clone(v); t.solo = 1; } });
          while (A.normalTeams() < A.TEAM_MAX) S.teams.push({ name: 'Voll ' + S.teams.length, team: A.clone(v), solo: 1 }); S.teams.forEach(t => { if (!t.hub) t.team.concedeFirst = !t.team.concedeFirst; }); A.save(); A.renderAll(); });
        const boss = await p.evaluate(() => HFH.ccApi().S.cc.oppSpecialty === 'power' ? 'block' : 'power'), gegen = () => p.evaluate(b => { HFH.ccApi().S.cc.oppSpecialty = b; }, boss); await gegen(); await suche(p); await klick(p, '#qtTake'); await p.waitForTimeout(400);
        ok(await da(p) && await p.evaluate(() => { const n = document.querySelector('#qtNote'); return n && /12/.test(n.textContent) && /still be here/.test(n.textContent) && n.getClientRects().length > 0; }) && await p.evaluate(n => HFH.ccApi().S.teams.some(t => t.name === n && t.hub), alt), 'alle Reiter belegt: das Fenster sagt es und bleibt offen, das frühere Startteam ist noch da');
        const pkt = await p.evaluate(() => document.querySelector('.qt-res b').textContent); await p.click('#qtX'); await p.evaluate(() => { const A = HFH.ccApi(); A.deleteTeam(A.S.teams.findIndex(t => /^Voll/.test(t.name))); A.renderAll(); }); await gegen(); await auf(p);
        const wieder = await p.evaluate(() => (document.querySelector('#qtLast') || {}).textContent || ''); ok(wieder.includes(pkt), `nach dem Löschen eines Reiters steht das Ergebnis noch bereit: ${wieder}`); await klick(p, '#qtLast'); ok(await nimm(p) && (await reiter(p)).start === 6, 'und lässt sich jetzt übernehmen'); }]
    ),

    // 4) Zweites Fenster, Profilwechsel, gründliche Suche als Gewohnheit, JP
    teil(
      ['zweites Fenster', OWN, CC, null, async (p, c) => {
        await kurz(p); await suche(p); await p.evaluate(() => { window.__noch = 1; }); const q = await c.newPage(); await q.goto(p.url()); await ready(q); await q.evaluate(() => { const A = HFH.ccApi(); A.S.teamName = 'Anderes Fenster'; A.save(); }); await p.bringToFront(); await p.waitForTimeout(300); await klick(p, '#qtTake'); await p.waitForTimeout(600);
        ok(await p.evaluate(() => window.__noch === 1 && !!document.querySelector('#foreignBar')).catch(() => false), 'ein anderes Fenster hat gespeichert: die Seite fragt, statt neu zu laden'); await p.click('#foreignKeep', { timeout: 5000 }); ok(await kam(p) && await p.evaluate(() => window.__noch === 1), 'nach „Diesen Stand behalten“ kommt das Team an'); }],
      ['zweites Fenster, neu laden', OWN, CC, null, async (p, c) => {
        await kurz(p); await suche(p); const pkt = await p.evaluate(() => document.querySelector('.qt-res b').textContent), q = await c.newPage(); await q.goto(p.url()); await ready(q); await q.evaluate(() => { const A = HFH.ccApi(); A.S.teamName = 'Anderes Fenster'; A.save(); }); await p.bringToFront(); await p.waitForTimeout(300); await klick(p, '#qtTake'); await p.waitForSelector('#foreignLoad');
        await Promise.all([p.waitForNavigation(), p.click('#foreignLoad')]); await ready(p); ok(await kam(p) && await p.evaluate(() => { const S = HFH.ccApi().S; return S.teams.some(t => t.name === 'Anderes Fenster') && /^Start team/.test(S.teams[S.cur].name) && sessionStorage.getItem('hfh:quick:team') === null; }), `nach „Neuen Stand laden“ steht beides da: der Stand des anderen Fensters und das gefundene Team (${pkt})`); }],
      ['andere Seite', OWN, CC, null, async p => {
        await kurz(p); const weg = async (was, f) => { await auf(p); await klick(p, '#qtGo'); await rechnet(p); await p.evaluate(f); await p.waitForTimeout(200); return ok(await p.evaluate(() => !document.querySelector('#qtDlg') && HFH.ccApi().settled()), `${was}: Das Fenster ist zu, und nichts rechnet weiter`); };
        await weg('Inventar geöffnet', () => HFH.ccApi().setNav('inv')); await p.evaluate(() => HFH.ccApi().setNav('lineup')); await weg('„Beste Teams“ geöffnet', () => HFH.ccApi().switchProfile('best')); await p.evaluate(() => HFH.ccApi().switchProfile('mine')); await weg('auf Japan gestellt', () => HFH.ccApi().setVer('jp', HFH.ccApi().VER().us)); await p.evaluate(() => HFH.ccApi().setVer('gl', HFH.ccApi().VER().us));
        await weg('ein Team aus dem Hub geöffnet', () => { sessionStorage.setItem('hfh:scan:handoff', JSON.stringify({ v: 2, t: Date.now(), src: 'me', reg: 'gl', run: true, est: 0, vals: {}, name: 'Aus dem Hub', team: { slots: { 1: 1105, 2: 1507, 3: 1204, 4: 1110, 5: 1112, 6: 1533 }, libero: 1246, bench: [], subs: [], coach: null } })); dispatchEvent(new Event('focus')); }); ok(await warte(p, () => HFH.ccApi().S.teamName === 'Aus dem Hub', null, 20000), 'und das Team steht da'); }],
      ['zweimal genommen', OWN, CC, null, async p => {
        await kurz(p); await suche(p); const n = () => p.evaluate(() => HFH.ccApi().S.teams.filter(t => /^Start team/.test(t.name)).length); await nimm(p); const eins = await n(); await p.evaluate(() => { const S = HFH.ccApi().S, t = S.teams[S.cur]; sessionStorage.setItem('hfh:quick:team', JSON.stringify({ t: Date.now(), name: t.name, team: S.team, opp: t.opp, reg: 'gl', solo: 1 })); HFH.ccApi().qtPut(); }); await p.waitForTimeout(700); await kam(p);
        ok(eins === 1 && await n() === 1, `dasselbe Team noch einmal genommen: Es steht nur einmal da (${await n()})`); }],
      ['Profilwechsel', OWN, CC, null, async p => { await kurz(p); await p.evaluate(() => { const A = HFH.ccApi(), T = A.emptyTeam(); [1105, 1507, 1204, 1110, 1112, 1533].forEach((id, i) => { T.slots[i + 1] = A.PL(id); }); sessionStorage.setItem('hfh:quick:team', JSON.stringify({ t: Date.now(), name: 'Start team · Power', team: T, opp: 'power', reg: 'gl', solo: 1 })); A.switchProfile('best'); A.qtPut(); }); await kam(p); const r = await reiter(p); ok(r.prof === 'mine' && r.start === 6 && r.name === 'Start team · Power' && await p.evaluate(() => !HFH.ccApi().S.profiles.best.teams.some(t => t.hub)), `auch wenn inzwischen „Beste Teams“ offen ist, landet es in „Mein Account“ ${JSON.stringify(r)}`); }],
      ['gründliche Suche', OWN, CC, null, async p => {
        await kurz(p); await werte(p, EIGEN); await p.evaluate(ids => { const A = HFH.ccApi(); ids.slice(0, 6).forEach((id, i) => { A.S.team.slots[i + 1] = A.clone(A.S.roster[id]); }); A.save(); A.renderAll(); localStorage.setItem('hfh-cc-sim-v1:btLong', 'true'); }, EIGEN); await merker(p, {});
        ok(await rechnet(p) && await p.evaluate(() => sessionStorage.getItem('hfh:quick') === null), 'wer sonst gründlich sucht, bekommt nach „Bestes Team suchen“ trotzdem sofort die schnelle Suche'); }],
      ['JP', OWN, CC, null, async p => {
        const reg = () => p.evaluate(() => HFH.ccApi().VER().v); await p.evaluate(() => { const A = HFH.ccApi(); A.setVer('jp', A.VER().us); }); await merker(p, {}); await rechnet(p); ok(await reg() === 'jp', 'ohne gewählte Region bleibt der Simulator auf JP');
        await klick(p, '#qtNo'); await merker(p, { reg: 'gl' }); await rechnet(p); ok(await reg() === 'gl', 'mit gewählter Region gilt sie'); }]
    )
  ];
});
