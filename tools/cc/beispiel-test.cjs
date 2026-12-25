#!/usr/bin/env node
/* Beispielteam im CC-Simulator (24.12.2026): Wer noch keine Karten eingetragen hat, sieht statt „Beste Teams aus meinem Inventar“ (braucht sechs eigene Karten)
   den Knopf „Beispielteam ansehen“. Ein Tipp öffnet das beste Team gegen den Gegner dieser Woche und simuliert sofort, danach führt derselbe Knopf zu den eigenen Karten.
   node tools/cc/beispiel-test.cjs [hub-root]   (braucht playwright)
   - das Beispiel zählt nirgends als Besitz: Kader, Inventar und „Meine Karten“ bleiben leer
   - ein zweiter Tipp nimmt denselben Reiter, ein geändertes Beispiel bleibt stehen, das unveränderte der letzten Woche macht Platz
   - mit sechs eigenen Karten steht der alte Knopf da */
'use strict';
require('./uebergabe.cjs')(require('playwright').chromium, ({ open, ready, ok }) => {
  const da = f => f.evaluate(() => { const A = HFH.ccApi(), S = A.S, b = document.querySelector('.teamtabs [data-ttex]'), t = S.teams[S.cur], g = document.querySelector('.guestbar'); return { knopf: b ? b.textContent.trim() : '', ziel: b ? b.dataset.ttex : '',
    best: !!document.querySelector('#ttBest'), n: S.teams.length, name: t.name, solo: t.solo || '', ex: t.ex || '', opp: S.cc.oppSpecialty, start: Object.values(S.team.slots).filter(Boolean).length, bank: S.team.bench.filter(Boolean).length,
    leiste: g ? g.textContent.trim() : '', kader: Object.keys(S.roster).length, eigen: localStorage.getItem('hfh:own'), avg: S.result ? S.result.avg : 0, laeuft: !!S.running }; });
  const fertig = f => f.waitForFunction(() => { const S = HFH.ccApi().S; return !S.running && S.result && document.querySelector('#simLine') && /\d/.test(document.querySelector('#simLine').textContent); }, null, { timeout: 60000 }).then(() => 1).catch(() => 0);
  const tipp = f => f.locator('.teamtabs [data-ttex]').click();
  const woche = f => f.evaluate(() => HFH.ccApi().ccWeekBoss());
  return [
    async () => {
      const { c, p } = await open(); await ready(p); const a = await da(p), w = await woche(p);
      ok(a.ziel === 'team' && /example team/.test(a.knopf) && !a.best && a.kader === 0, 'ohne Karten steht „Try an example team“ da, nicht „Best teams from my inventory“ ' + JSON.stringify([a.knopf, a.best]));
      await tipp(p); ok(await fertig(p), 'ein Tipp: Das Team steht da, und die Simulation ist gelaufen'); const e = await da(p);
      ok(e.start === 6 && e.bank === 6 && e.solo === 'full' && e.name === 'Example' && e.opp === w.spec && e.avg > 2e8, `das beste Team gegen den Gegner dieser Woche (${w.school}, ${w.spec}): Ø ${(e.avg / 1e6).toFixed(1)} M`);
      ok(e.ex === w.school && e.leiste.includes(w.school) && /does not count as your cards/.test(e.leiste), 'darunter steht, dass es ein Beispiel ist: ' + e.leiste);
      ok(e.kader === 0 && !e.eigen && await p.evaluate(() => { const A = HFH.ccApi(), o = A.S.profiles.mine.own; A.save(); return !(o && o.chars && o.chars.length) && !A.aiOwnMems().size && !A.rcPieces().length; }), 'nichts davon zählt als Besitz (Kader, Karten, Memories, Potentials)');
      ok(e.ziel === 'inv' && /your cards/.test(e.knopf), 'derselbe Knopf führt jetzt zu den eigenen Karten: ' + e.knopf);
      // zurück zu Team 1 und noch einmal: derselbe Reiter
      await p.evaluate(() => HFH.ccApi().switchTeam(0)); await tipp(p); await fertig(p); const z = await da(p); ok(z.n === e.n && z.name === 'Example', `ein zweiter Tipp nimmt denselben Reiter (${z.n})`);
      // neu geladen: noch da
      await p.reload(); await ready(p); const r = await da(p); ok(r.name === 'Example' && r.ex === w.school && r.leiste === e.leiste && r.kader === 0, 'nach dem Neuladen ist es noch da');
      // nächste Woche, ein anderer Gegner: das unveränderte Beispiel macht Platz
      const andere = w.spec === 'power' ? ['Shiratorizawa', 'block'] : ['Aoba Johsai', 'power'];
      await p.evaluate(([school, spec]) => { const alt = HFH.ccApi; HFH.ccApi = () => Object.assign({}, alt(), { ccWeekBoss: () => ({ school, spec }) }); HFH.ccApi().switchTeam(0); }, andere);
      await tipp(p); await fertig(p); const n = await da(p); ok(n.n === e.n && n.opp === andere[1] && n.ex === andere[0], `eine Woche später steht das neue Beispiel im selben Reiter (${n.ex}, ${n.opp})`);
      // geändert: Es ist jetzt ein eigenes Team und bleibt stehen
      await p.evaluate(() => { const A = HFH.ccApi(), S = A.S; S.team.slots[1].lv = 71; A.save(); A.switchTeam(0); }); await tipp(p); await fertig(p); const g = await da(p);
      ok(g.n === e.n + 1 && await p.evaluate(() => HFH.ccApi().S.teams.some(t => t.ex && t.team.slots[1].lv === 71)), 'ein geändertes Beispiel bleibt stehen, das neue bekommt einen eigenen Reiter');
      // ohne die Hülle führt der zweite Schritt ins Inventar
      await tipp(p); await p.waitForTimeout(400); ok(await p.evaluate(() => document.querySelector('#snav [data-nav="inv"]').getAttribute('aria-current')) === 'page' || await p.evaluate(() => /inv/.test(location.hash)), '„Now with your cards“ öffnet ohne den Hub drumherum das Inventar'); await c.close();
    },
    async () => {   // Japan: keine feste Wochen-Reihenfolge, also gegen den eingestellten Gegner
      const { c, p } = await open(); await ready(p); await p.evaluate(() => { const A = HFH.ccApi(); A.setVer('jp', A.VER().us); }); await p.waitForTimeout(300); await tipp(p); const f = await fertig(p), e = await da(p);
      ok(f && e.start === 6 && e.avg > 3e8 && await p.evaluate(() => HFH.ccApi().VER().v) === 'jp', `Japan: bestes Team gegen ${e.ex}, Ø ${(e.avg / 1e6).toFixed(1)} M`); ok(/^(Receive|Power|Quick|Block)$/.test(e.ex) && e.opp === e.ex.toLowerCase(), 'Japan: Specialty statt Schule in der Zeile'); await c.close();
    },
    async () => {   // sechs eigene Karten: der alte Knopf. Fünf reichen nicht
      for (const [n, best] of [[5, false], [6, true]]) { const { c, p } = await open({ 'hfh:own': { v: 1, t: 1, chars: [5501, 5601, 5401, 5301, 5302, 5303].slice(0, n) }, 'hfh:own:push': { t: 1 } }); await ready(p); await p.waitForTimeout(500); const a = await da(p);
        ok(a.kader === n && a.best === best && !!a.ziel !== best, `${n} eigene Karten: ${best ? '„Best teams from my inventory“' : 'noch das Beispiel'} ` + JSON.stringify([a.kader, a.best, a.ziel])); await c.close(); }
      // im Hub angehakt, aber noch nicht an den Simulator gegeben: kein Beispiel, sondern gleich der Weg zum eigenen Team
      const { c, p } = await open({ 'hfh:own': { v: 1, t: 1, chars: [5501, 5601, 5401, 5301, 5302, 5303] } }); await ready(p); const a = await da(p); ok(a.kader === 0 && a.ziel === 'inv' && /your cards/.test(a.knopf), 'Karten nur im Hub angehakt: ' + a.knopf); await c.close();
    },
    async () => {   // alle Sprachen der Seite, und im Testlabor und bei „Beste Teams“ steht der Knopf nicht
      const { c, p } = await open(); await ready(p); const t = {}; for (const l of ['de', 'fr', 'es']) { await p.evaluate(x => { HFH.LANG = x; HFH.ccApi().renderAll(); }, l); t[l] = (await da(p)).knopf; }
      ok(/Beispielteam/.test(t.de) && /exemple/.test(t.fr) && /ejemplo/.test(t.es), 'deutsch, französisch, spanisch: ' + Object.values(t).join(' | '));
      await p.evaluate(() => { HFH.LANG = 'en'; HFH.ccApi().switchProfile('lab'); }); const lab = await da(p); await p.evaluate(() => HFH.ccApi().switchProfile('best')); const best = await da(p); ok(!lab.ziel && !best.ziel, 'nicht im Testlabor und nicht bei „Beste Teams“'); await c.close();
    },
    async () => {   // im Hub: von der leeren Seite zum Ergebnis und weiter zu „Für dich“, Zurück führt wieder hierher
      const { c, p } = await open({}, '/index.html#cc/lineup'); await p.setViewportSize({ width: 390, height: 844 });
      await p.waitForFunction(() => { const f = document.querySelector('main iframe.on'); try { return f && f.contentWindow.HFH && f.contentWindow.HFH.beispiel && f.contentWindow.HFH.ccApi().S.teams.length > 3 && !document.querySelector('#load.on'); } catch (e) { return false; } }, null, { timeout: 30000 });
      const f = p.frames().find(x => /\/cc\//.test(x.url())), b = f.locator('.tt-calc-m [data-ttex]'); ok(await b.isVisible() && await b.evaluate(e => e.getBoundingClientRect().height) >= 34, 'Handy: Der Knopf steht über dem Spielfeld');
      await b.click(); ok(await fertig(f), 'Handy: Ergebnis steht da'); const r = await f.locator('#simLine').textContent(); ok(/\d{3},\d{3},\d{3}/.test(r), 'Handy: ' + r.trim().slice(0, 40));
      await b.click(); await p.waitForFunction(() => location.hash === '#me/for-you', null, { timeout: 8000 }).catch(() => {}); ok(p.url().endsWith('#me/for-you'), '„Now with your cards“ öffnet „Für dich“ mit den Wegen zu den eigenen Karten');
      await p.waitForTimeout(700); await p.goBack(); await p.waitForFunction(() => location.hash === '#cc/lineup', null, { timeout: 8000 }).catch(() => {}); const z = await da(f); ok(p.url().endsWith('#cc/lineup') && z.name === 'Example' && z.avg > 2e8, 'Zurück: wieder beim Beispiel, das Ergebnis ist noch da'); await c.close();
    },
  ];
});
