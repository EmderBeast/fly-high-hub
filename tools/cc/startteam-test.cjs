#!/usr/bin/env node
/* „Bestes Team aus deinen Karten“ im CC-Simulator (24.12.2026). node tools/cc/startteam-test.cjs [hub-root]   (braucht playwright, rund 60 s)
   Anlass: Wer nur seine Karten angetippt hatte, bekam vom großen Knopf „Beste Teams aus meinem Inventar“ die Meldung, er solle erst sechs Starter setzen.
   Die Suche hat keine feste Zeit: Sie spielt so viele Matches, wie das Gerät in rund 18 Sekunden schafft, mindestens 1.200.
   Geprüft wird:
   - der Knopf führt immer weiter: zum Fenster mit der schnellen Suche, ohne genug Karten zu „Meine Karten“
   - das Team besteht nur aus eigenen Karten (N und R nach dem Haken), ist besser als die sechs seltensten und kommt als eigener Reiter an, der die Werte im Kader nicht anfasst
   - Merker „hfh:quick“ (von „Meine Karten“ und „Für dich“): sucht sofort, trägt fehlende Karten nach und nimmt keine weg, ein alter Merker tut nichts
   - Abbrechen, Zurück-Taste, frühes Nehmen und „Weiter suchen“ (nie ein schlechteres Team)
   - die gründliche Suche stellt ohne eigenes Team selbst eins auf
   - Rundgang und Neuigkeiten legen sich nicht darüber, vier Sprachen ohne Lücke, das Fenster „Team zeigen“ der Tierliste zeigt dieselben Felder */
'use strict';
// 22 Karten eines neuen Spielers: eine SP, sechs SSR, fünfzehn SR
const KARTEN = [5903, 2705, 1105, 1507, 1204, 1110, 1216, 1112, 1533, 1246, 1234, 1309, 1304, 1207, 1512, 1341, 1302, 1135, 2203, 3202, 1106, 2702];
const OWN = { 'hfh:own': { v: 1, t: 1, chars: KARTEN }, 'hfh:own:push': { t: 1 } };

require('./uebergabe.cjs')(require('playwright').chromium, ({ open, ready, ok, D }) => {
  const nr = Object.keys(D.cards).map(Number).filter(id => /^(N|R)$/.test(D.cards[id][1])), warte = (p, f, a, ms = 90000) => p.waitForFunction(f, a, { timeout: ms }).then(() => 1).catch(() => 0);
  const knopf = async p => { await warte(p, () => document.querySelector('#court [data-ttbest]') && !HFH.ccApi().S.running); await p.locator('#court [data-ttbest]').first().click(); await warte(p, () => document.querySelector('#qtDlg'), null, 20000); };
  // Kurz nach jedem Seitenwechsel nimmt das Fenster keine Klicks an (Schutz vor dem zweiten Klick eines Doppelklicks)
  const klick = async (p, s) => { await p.waitForSelector(s); await p.waitForTimeout(380); await p.click(s); };
  const text = p => p.evaluate(() => { const d = document.querySelector('#qtDlg'); return d && d.open ? d.innerText.replace(/\s+/g, ' ') : ''; });
  const team = p => p.evaluate(() => { const S = HFH.ccApi().S, T = S.team, t = S.teams[S.cur], l = HFH.ccApi().teamMembers(T); return { ids: l.map(q => q.id), start: [1, 2, 3, 4, 5, 6].filter(i => T.slots[i]).length, subs: (T.subs || []).length, name: t.name, solo: t.solo, opp: t.opp, hub: !!t.hub, prof: S.prof, avg: S.result && S.result.avg, reiter: S.teams.length }; });
  const merker = (own, t = Date.now()) => `try { if (!sessionStorage.mk) { sessionStorage.mk = 1; sessionStorage.setItem('hfh:quick', JSON.stringify({ t: ${t}, reg: 'gl', own: ${JSON.stringify(own)} })); } } catch (e) {}`;
  const mine = p => p.evaluate(() => { const m = HFH.ccApi().S.profiles.mine; return { chars: ((m.own || {}).chars || []).slice().sort((a, b) => a - b), kader: Object.keys(m.roster || {}).length, voll: Object.values(m.roster || {}).filter(r => r.memory || r.pot).length }; });

  return [
    // 1) Der große Knopf ohne ein einziges Team: Fenster, Suche, Ergebnis, übernehmen, weiter suchen
    async () => {
      const { c, p } = await open(OWN); await ready(p); await p.waitForTimeout(400); await knopf(p);
      const t0 = await text(p); ok(/Best team from your cards/i.test(t0) && t0.includes(String(KARTEN.length + nr.length)) && !(await p.locator('.toast').filter({ hasText: /six starters/i }).count()), 'der große Knopf ohne Team öffnet die schnelle Suche und nennt die Zahl der Karten: ' + t0.slice(0, 160));
      await klick(p, '#qtGo'); ok(await warte(p, () => document.querySelector('#qtBest .lu-court') && !document.querySelector('#qtTake').disabled, null, 60000), 'schon beim Suchen steht ein Team da, das man nehmen kann');
      ok(await warte(p, () => document.querySelector('#qtMore')), 'die Suche wird fertig'); const t = await text(p), mal = parseFloat((/([\d.]+) times as many/.exec(t) || [])[1]);
      ok(mal >= 1.2, `besser als die sechs seltensten Karten (${mal}-mal so viele Punkte)`); ok(/fully built/.test(t) && !/\{\d\}|undefined|NaN/.test(t), 'es steht dabei, dass die Karten als voll ausgebaut zählen');
      // Weiter suchen: nie schlechter
      const punkte = () => p.evaluate(() => parseFloat(document.querySelector('.qt-res b').textContent.replace(/[^\d.]/g, ''))), a = await punkte(); await klick(p, '#qtMore');
      ok(await p.evaluate(() => !!document.querySelector('#qtBest .lu-court') && !document.querySelector('#qtTake').disabled), 'beim Weitersuchen bleibt das gefundene Team stehen'); await warte(p, () => document.querySelector('#qtMore')); const b = await punkte(); ok(b >= a, `danach nie schlechter (${a} -> ${b} Mio.)`);
      const vor = await mine(p); await klick(p, '#qtTake'); await warte(p, () => { const S = HFH.ccApi().S; return S.result && !S.running && S.teams[S.cur].hub; }); const s = await team(p), nach = await mine(p);
      ok(s.start === 6 && s.solo === 1 && s.opp && s.hub && s.prof === 'mine' && s.avg > 1e6 && /^Start team/.test(s.name) && !(await text(p)), 'das Team steht als eigener Reiter da und ist gespielt ' + JSON.stringify(s));
      const fremd = s.ids.filter(id => !KARTEN.includes(id) && !nr.includes(id)); ok(!fremd.length, 'nur eigene Karten und N/R' + (fremd.length ? ': ' + fremd.map(id => D.cards[id][0]) : ''));
      ok(JSON.stringify(vor) === JSON.stringify(nach) && !nach.voll && nach.chars.join() === KARTEN.slice().sort((x, y) => x - y).join(), 'der Kader bleibt, wie er war: niemand bekommt die angenommene Ausrüstung ' + JSON.stringify([nach.chars.length, nach.kader, nach.voll])); await c.close();
    },

    // 2) Merker aus „Meine Karten“ und „Für dich“
    async () => {
      const alt = [1101, 1105, 5201], neu = KARTEN.slice(0, 12), { c, p } = await open({ 'hfh:own': { v: 1, t: 1, chars: alt }, 'hfh:own:push': { t: 1 } }, '/cc/index.html', merker(neu)); await ready(p);
      ok(await warte(p, () => document.querySelector('#qtDlg .progress'), null, 15000), 'der Merker öffnet das Fenster und sucht sofort los'); ok(await p.evaluate(() => sessionStorage.getItem('hfh:quick') === null), 'der Merker ist danach weg');
      const m = await mine(p), soll = [...new Set(alt.concat(neu))].sort((a, b) => a - b); ok(m.chars.join() === soll.join() && m.kader >= soll.length, `Karten kommen dazu, keine fällt weg (${m.chars.length} von ${soll.length})`);
      // früh nehmen
      await warte(p, () => { const b = document.querySelector('#qtTake'); return b && !b.disabled; }, null, 60000); await p.click('#qtTake'); await warte(p, () => { const S = HFH.ccApi().S; return S.result && !S.running && S.teams[S.cur].hub; }); const s = await team(p);
      ok(s.start === 6 && !(await text(p)) && s.ids.every(id => soll.includes(id) || nr.includes(id)), 'mitten in der Suche nehmen geht ' + JSON.stringify([s.name, s.start, s.avg])); const n = s.reiter; await p.waitForTimeout(1200); ok((await team(p)).reiter === n && !(await text(p)), 'danach kommt nichts mehr nach');
      // Zurück-Taste (schließt das Fenster von außen) und Abbrechen: beide Male ist es weg, und der Knopf geht gleich wieder
      for (const wie of ['zurück', 'abbrechen']) { await knopf(p); await klick(p, '#qtGo'); await warte(p, () => document.querySelector('#qtDlg .progress'), null, 5000); if (wie === 'zurück') await p.evaluate(() => document.querySelector('#qtDlg').close()); else await klick(p, '#qtNo'); await p.waitForTimeout(300);
        ok(await p.evaluate(() => !document.querySelector('#qtDlg') && HFH.ccApi().settled()), `${wie}: Fenster weg, nichts rechnet weiter`); }
      await c.close();
      // älter als eine Viertelstunde: nichts passiert
      const x = await open(OWN, '/cc/index.html', merker(neu, Date.now() - 20 * 60e3)); await ready(x.p); await x.p.waitForTimeout(1500); ok(!(await text(x.p)) && await x.p.evaluate(() => sessionStorage.getItem('hfh:quick') === null), 'ein alter Merker tut nichts'); await x.c.close();
      // ein Speicherstand ohne Reiter, Cheers und Testlabor: Vorher blieb die ganze Seite stehen
      const y = await open(Object.assign({ 'hfh-cc-sim-v1:profiles': { mine: { roster: { 1101: { id: 1101, lv: 80 } }, teams: [], own: { chars: [1101], mems: {} } } } }, OWN)); ok(await warte(y.p, () => { try { return HFH.ccApi().S.teams.length > 3 && !!HFH.ccApi().S.profiles.mine.roster[1101]; } catch (e) { return false; } }, null, 15000), 'ein unvollständiger Speicherstand hält die Seite nicht an'); await y.c.close();
    },

    // 3) Zu wenige Karten, dann die gründliche Suche ohne ein eigenes Team
    async () => {
      const { c, p } = await open({ 'hfh:own': { v: 1, t: 1, chars: [1101, 1105, 5104] }, 'hfh:own:push': { t: 1 }, 'hfhme:prefs': { nr: false } }); await ready(p); await p.waitForTimeout(400); await knopf(p); const t = await text(p);
      ok(/at least six different players/.test(t) && await p.evaluate(() => { const a = document.querySelector('#qtMark'); return a && a.getAttribute('href') === '/#scan/account' && a.target === '_top' && !document.querySelector('#qtGo'); }), 'mit drei Karten sagt das Fenster, was fehlt, und führt zu „Meine Karten“: ' + t.slice(0, 170));
      await klick(p, '#qtNr'); ok(await p.evaluate(() => !!document.querySelector('#qtGo') && document.activeElement.id === 'qtNr' && JSON.parse(localStorage.getItem('hfhme:prefs')).nr === true), 'mit dem Haken für N und R reicht es, der Haken gilt auch auf „Für dich“ und behält den Fokus');
      await klick(p, '#qtLong'); await p.waitForSelector('#btGo'); await p.click('#btGo'); ok(await warte(p, () => /First puts together a team/.test(document.body.innerText), null, 20000), 'die gründliche Suche sagt, dass sie zuerst ein Team zusammenstellt');
      ok(await warte(p, () => { const S = HFH.ccApi().S; return [1, 2, 3, 4, 5, 6].every(i => S.team.slots[i]); }), 'und hat dann sechs Starter'); const s = await team(p); ok(!s.solo && s.ids.every(id => [1101, 1105, 5104].includes(id) || nr.includes(id)), 'als eigenes Team mit eigenen Karten ' + JSON.stringify([s.name, s.start, s.solo || 0]));
      await c.close();
    },

    // 4) Erster Besuch ohne Automatik-Kennung: Rundgang und Neuigkeiten warten. Dann die Sprachen und das Fenster der Tierliste
    async () => {
      const echt = "Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false });";
      { const { c, p } = await open(OWN, '/cc/index.html', echt + merker(KARTEN)); await ready(p); await warte(p, () => document.querySelector('#qtDlg'), null, 15000); await p.waitForTimeout(1600); ok(await p.evaluate(() => !!document.querySelector('#qtDlg') && !document.querySelector('#tut') && !HFH.ccApi().S.modal), 'über dem Fenster liegt weder Rundgang noch Neuigkeiten');
        await klick(p, '#qtNo'); await p.waitForTimeout(700); ok(await p.evaluate(() => !document.querySelector('#tut')), 'auch danach nicht'); await p.reload(); await ready(p); ok(await warte(p, () => document.querySelector('#tut'), null, 8000), 'beim nächsten Besuch kommt der Rundgang'); await c.close(); }
      const TITEL = { en: 'Best team from your cards', de: 'Bestes Team aus deinen Karten', fr: 'Meilleure équipe avec tes cartes', es: 'Mejor equipo con tus cartas' };
      for (const l of Object.keys(TITEL)) { const { c, p } = await open(Object.assign({}, OWN, { 'hfh:lang': l === 'de' ? 'de' : 'en', 'hfhcc:lang': l + '|' + (l === 'de' ? 'de' : 'en') })); await ready(p); await warte(p, l => HFH.LANG === l, l, 15000); await p.waitForTimeout(300); await knopf(p); const t = await text(p);
        ok(t.toLowerCase().includes(TITEL[l].toLowerCase()) && !/\{\d\}|undefined|NaN/.test(t), `${l}: ${t.slice(0, 90)}`); await c.close(); }
      const { c, p } = await open(); await ready(p); await p.evaluate(() => HFH.ccApi().setNav('tier', true)); await p.locator('[data-tl2c]').first().click({ timeout: 20000 });
      await p.locator('[data-tl2team]').first().click({ timeout: 10000 }); await warte(p, () => document.querySelector('#luDlg .lu-court'), null, 20000);
      const lu = await p.evaluate(() => { const d = document.querySelector('#luDlg'); return { plaetze: [...d.querySelectorAll('.lu-court')].map(x => x.querySelectorAll('.lu-c .lu-p:not(.empty)').length), ich: d.querySelectorAll('.lu-p.me').length, seite: [...d.querySelectorAll('.lu-side > div > b')].map(x => x.textContent), text: d.innerText.replace(/\s+/g, ' ') }; });
      ok(lu.plaetze.length && lu.plaetze.every(n => n === 6) && lu.ich >= 1 && lu.seite.slice(0, 2).join() === 'Libero,Coach' && /Main scorer ★/.test(lu.text) && !/undefined|\{\d\}/.test(lu.text), '„Team zeigen“ der Tierliste: ' + JSON.stringify([lu.plaetze, lu.ich, lu.seite])); await c.close();
    }
  ];
});
