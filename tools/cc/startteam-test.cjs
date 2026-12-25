#!/usr/bin/env node
/* „Bestes Team aus deinen Karten“ im CC-Simulator (24.12.2026). node tools/cc/startteam-test.cjs [hub-root]   (braucht playwright, rund 60 s)
   Anlass: Wer nur seine Karten angetippt hatte, bekam vom großen Knopf „Beste Teams aus meinem Inventar“ die Meldung, er solle erst sechs Starter setzen.
   Die Suche hat keine feste Zeit: Sie spielt so viele Matches, wie das Gerät in rund 18 Sekunden schafft, mindestens 1.200.
   Geprüft wird:
   - der Knopf führt immer weiter: zum Fenster mit der schnellen Suche, ohne genug Karten zu „Meine Karten“
   - das Team besteht nur aus eigenen Karten (N und R nach dem Haken), ist besser als die sechs seltensten und kommt als eigener Reiter an, der die Werte im Kader nicht anfasst
   - es ist nie schlechter als das Team, das „Für dich“ aus denselben Karten zeigt (me/sparen.js)
   - ohne eigenen Coach hilft einer auf Stufe 15 und das Fenster sagt es, sonst spielt nur der eigene. Eingetragen wird keiner
   - Merker „hfh:quick“ (von „Meine Karten“ und „Für dich“): sucht sofort, mit den Karten aus dem Hub und denen im Simulator; ein alter Merker tut nichts
   - Abbrechen, Zurück-Taste, frühes Nehmen und „Weiter suchen“ (nie ein schlechteres Team). Was die Suche bis dahin gefunden hat, ist beim nächsten Öffnen noch da
   - die gründliche Suche stellt ohne eigenes Team selbst eins auf
   - Rundgang und Neuigkeiten legen sich nicht darüber, vier Sprachen ohne Lücke, das Fenster „Team zeigen“ der Tierliste zeigt dieselben Felder */
'use strict';
// 22 Karten eines neuen Spielers: eine SP, sechs SSR, fünfzehn SR
const KARTEN = [5903, 2705, 1105, 1507, 1204, 1110, 1216, 1112, 1533, 1246, 1234, 1309, 1304, 1207, 1512, 1341, 1302, 1135, 2203, 3202, 1106, 2702];
const OWN = { 'hfh:own': { v: 1, t: 1, chars: KARTEN } };   // nur auf „Meine Karten“ angetippt, sonst nichts gedrückt: Bis 24.12.2026 kannte der Simulator sie dann nicht

require('./uebergabe.cjs')(require('playwright').chromium, ({ open, ready, ok, D }) => {
  const nr = Object.keys(D.cards).map(Number).filter(id => /^(N|R)$/.test(D.cards[id][1])), warte = (p, f, a, ms = 90000) => p.waitForFunction(f, a, { timeout: ms }).then(() => 1).catch(() => 0);
  const knopf = async p => { await warte(p, () => document.querySelector('#court [data-ttbest]') && !HFH.ccApi().S.running); await p.locator('#court [data-ttbest]').first().click(); await warte(p, () => document.querySelector('#qtDlg'), null, 20000); };
  // Kurz nach jedem Seitenwechsel nimmt das Fenster keine Klicks an (Schutz vor dem zweiten Klick eines Doppelklicks)
  const klick = async (p, s) => { await p.waitForSelector(s); await p.waitForTimeout(380); await p.click(s); };
  const text = p => p.evaluate(() => { const d = document.querySelector('#qtDlg'); return d && d.open ? d.innerText.replace(/\s+/g, ' ') : ''; });
  const team = p => p.evaluate(() => { const S = HFH.ccApi().S, T = S.team, t = S.teams[S.cur], l = HFH.ccApi().teamMembers(T); return { ids: l.map(q => q.id), start: [1, 2, 3, 4, 5, 6].filter(i => T.slots[i]).length, subs: (T.subs || []).length, name: t.name, solo: t.solo, opp: t.opp, hub: !!t.hub, prof: S.prof, avg: S.result && S.result.avg, reiter: S.teams.length }; });
  const merker = (t = Date.now(), mehr = {}) => `try { if (!sessionStorage.mk) { sessionStorage.mk = 1; sessionStorage.setItem('hfh:quick', JSON.stringify(Object.assign({ t: ${t}, reg: 'gl' }, ${JSON.stringify(mehr)}))); } } catch (e) {}`;
  const punkte = p => p.evaluate(() => parseFloat(document.querySelector('.qt-res b').textContent.replace(/[^\d.]/g, ''))), kam = p => warte(p, () => { const S = HFH.ccApi().S; return S.result && !S.running && S.teams[S.cur].hub; });
  // die kleinste Schrift, die in einem Stück der Seite zu sehen ist
  const schrift = (p, s) => p.evaluate(s => { const w = document.createTreeWalker(document.querySelector(s), NodeFilter.SHOW_TEXT); let k = 99; while (w.nextNode()) { const e = w.currentNode.parentElement; if (w.currentNode.data.trim() && e.getClientRects().length && !e.closest('.vh')) k = Math.min(k, parseFloat(getComputedStyle(e).fontSize)); } return k; }, s);
  const mine = p => p.evaluate(() => { const A = HFH.ccApi(), m = A.S.profiles.mine; return { chars: [...A.ownIds(m)].sort((a, b) => a - b), kader: Object.keys(m.roster || {}).length, voll: Object.values(m.roster || {}).filter(r => r.memory || r.pot).length }; });

  return [
    // 1) Der große Knopf ohne ein einziges Team: Fenster, Suche, Ergebnis, übernehmen, weiter suchen
    async () => {
      const { c, p } = await open(OWN); await ready(p); await p.waitForTimeout(400); await p.evaluate(() => { HFH.ccApi().S.cc.oppSpecialty = 'power'; }); await knopf(p);   // immer derselbe Gegner: gegen den Boss der Woche hinge das Ergebnis am Kalender
      const t0 = await text(p); ok(/Best team from your cards/i.test(t0) && t0.includes(`Your cards: ${KARTEN.length}, plus ${nr.length} N and R cards.`) && !(await p.locator('.toast').filter({ hasText: /six starters/i }).count()), 'der große Knopf ohne Team öffnet die schnelle Suche und nennt die Zahl der Karten: ' + t0.slice(0, 160));
      await klick(p, '#qtGo'); ok(await warte(p, () => document.querySelector('#qtBest .lu-court') && !document.querySelector('#qtTake').disabled, null, 60000), 'schon beim Suchen steht ein Team da, das man nehmen kann');
      ok(await warte(p, () => document.querySelector('#qtMore')), 'die Suche wird fertig'); const t = await text(p), mal = parseFloat((/([\d.]+) times as many/.exec(t) || [])[1]);
      ok(mal >= 1.2, `besser als die sechs seltensten Karten (${mal}-mal so viele Punkte)`); ok(/fully built/.test(t) && /not added a coach yet, so one on level 15/.test(t) && !/\{\d\}|undefined|NaN/.test(t), 'es steht dabei, dass die Karten als voll ausgebaut zählen und ein Coach aushilft');
      const kl = await schrift(p, '#qtDlg'), co = await p.evaluate(() => document.querySelector('#qtDlg .lu-co').innerText.replace(/\s+/g, ' ')); ok(kl >= 12, `keine Schrift im Fenster ist kleiner als 12 Pixel (${kl})`); ok(/15/.test(co) && /boosts/.test(co), 'welcher Coach mitspielt und wen er stärkt, steht dabei: ' + co);
      // Weiter suchen: nie schlechter
      const a = await punkte(p); await klick(p, '#qtMore');
      ok(await p.evaluate(() => !!document.querySelector('#qtBest .lu-court') && !document.querySelector('#qtTake').disabled), 'beim Weitersuchen bleibt das gefundene Team stehen'); await warte(p, () => document.querySelector('#qtMore')); const b = await punkte(p); ok(b >= a, `danach nie schlechter (${a} -> ${b} Mio.)`);
      const vor = await mine(p); await klick(p, '#qtTake'); await kam(p); const s = await team(p), nach = await mine(p);
      ok(s.start === 6 && s.solo === 1 && s.opp && s.hub && s.prof === 'mine' && s.avg > 1e6 && /^Start team/.test(s.name) && !(await text(p)), 'das Team steht als eigener Reiter da und ist gespielt ' + JSON.stringify(s));
      const fremd = s.ids.filter(id => !KARTEN.includes(id) && !nr.includes(id)); ok(!fremd.length, 'nur eigene Karten und N/R' + (fremd.length ? ': ' + fremd.map(id => D.cards[id][0]) : ''));
      ok(JSON.stringify(vor) === JSON.stringify(nach) && !nach.voll && nach.chars.join() === KARTEN.slice().sort((x, y) => x - y).join(), 'der Kader bleibt, wie er war: niemand bekommt die angenommene Ausrüstung ' + JSON.stringify([nach.chars.length, nach.kader, nach.voll]));
      ok(await p.evaluate(() => { const A = HFH.ccApi(), k = A.S.team.coach; return !!k.id && k.level === 15 && !A.S.coaches.length; }), 'der geliehene Coach spielt in diesem Team mit und steht nicht bei den eigenen');
      // Dasselbe Team, wie „Für dich“ es aus diesen Karten zeigt, gleich danach im selben Simulator gespielt
      const H = require(require('path').join(process.argv[2] || require('path').join(__dirname, '..', '..'), 'me', 'sparen.js')), O = new Set(KARTEN.concat(nr)), r = H.overview(D, 'gl', O).cc.best.boss.p;
      await p.evaluate(h => { sessionStorage.setItem('hfh:scan:handoff', JSON.stringify(h)); dispatchEvent(new Event('focus')); }, Object.assign({ v: 2, t: Date.now(), src: 'me', reg: 'gl', run: true, est: 0, vals: {}, opp: 'power' }, H.uebergabe(r, 'Ersatz', O)));
      await warte(p, () => { const S = HFH.ccApi().S; return /^Ersatz/.test(S.teams[S.cur].name) && S.result && !S.running; }); const e = await team(p); ok(/^Ersatz/.test(e.name) && s.avg >= e.avg * 0.97, `nie schlechter als das Team von „Für dich“ (${(s.avg / 1e6).toFixed(1)} gegen ${(e.avg / 1e6).toFixed(1)} Mio.)`); await c.close();
    },

    // 2) Merker aus „Meine Karten“ und „Für dich“
    async () => {
      const alt = [1101, 1105, 5201], neu = KARTEN.slice(0, 12), { c, p } = await open({ 'hfh:own': { v: 1, t: 1, chars: neu }, 'hfh-cc-sim-v1:profiles': { mine: { teams: [], roster: {}, own: { chars: alt, mems: {} } } } }, '/cc/index.html', merker()); await ready(p);
      ok(await warte(p, () => document.querySelector('#qtDlg .progress'), null, 15000), 'der Merker öffnet das Fenster und sucht sofort los'); ok(await p.evaluate(() => sessionStorage.getItem('hfh:quick') === null), 'der Merker ist danach weg');
      const m = await mine(p), soll = [...new Set(alt.concat(neu))].sort((a, b) => a - b); ok(m.chars.join() === soll.join() && !m.kader, `Karten kommen dazu, keine fällt weg, und niemand bekommt erfundene Werte (${m.chars.length} von ${soll.length}, ${m.kader} im Kader)`);
      // früh nehmen
      const einTeam = () => warte(p, () => { const b = document.querySelector('#qtTake'); return b && !b.disabled; }, null, 60000); await einTeam(); await p.click('#qtTake'); await kam(p); const s = await team(p);
      ok(s.start === 6 && !(await text(p)) && s.ids.every(id => soll.includes(id) || nr.includes(id)), 'mitten in der Suche nehmen geht ' + JSON.stringify([s.name, s.start, s.avg])); const n = s.reiter; await p.waitForTimeout(1200); ok((await team(p)).reiter === n && !(await text(p)), 'danach kommt nichts mehr nach');
      // Zurück-Taste (schließt das Fenster von außen) und Abbrechen: beide Male ist es weg, und der Knopf geht gleich wieder
      for (const wie of ['zurück', 'abbrechen']) { await knopf(p); await klick(p, '#qtGo'); await warte(p, () => document.querySelector('#qtDlg .progress'), null, 5000); if (wie === 'zurück') await p.evaluate(() => document.querySelector('#qtDlg').close()); else await klick(p, '#qtNo'); await p.waitForTimeout(300);
        ok(await p.evaluate(() => !document.querySelector('#qtDlg') && HFH.ccApi().settled()), `${wie}: Fenster weg, nichts rechnet weiter`); }
      // mitten in der Suche geschlossen: Was bis dahin das beste war, steht beim nächsten Mal noch bereit
      await knopf(p); await klick(p, '#qtGo'); await einTeam(); const bis = await p.evaluate(() => document.querySelector('#qtBest .qt-res b').textContent); await p.click('#qtX'); await p.waitForTimeout(300); await knopf(p); const l = await p.evaluate(() => (document.querySelector('#qtLast') || {}).textContent || '');
      await klick(p, '#qtLast').catch(() => {}); ok(/Show the last result/.test(l) && await punkte(p) >= parseFloat(bis) && await p.evaluate(() => !!document.querySelector('#qtDlg .lu-court') && !document.querySelector('#qtTake').disabled), `mitten in der Suche geschlossen (${bis}): ${l}`); await c.close();
      // ein eigener Coach ist eingetragen: Nur er kommt infrage, mit seinen Werten
      { const k = await open(Object.assign({}, OWN, {}), '/cc/index.html'); await ready(k.p); const id = await k.p.evaluate(() => { const A = HFH.ccApi(), c = A.D().coaches[1]; A.S.coaches.push({ uid: 'k1', id: c.id, lv: 2, level: 6, pas: [] }); A.save(); return c.id; }); await knopf(k.p); await klick(k.p, '#qtGo'); await warte(k.p, () => { const b = document.querySelector('#qtTake'); return b && !b.disabled; }, null, 60000); await k.p.click('#qtTake'); await kam(k.p);
        const w = await k.p.evaluate(() => { const A = HFH.ccApi(), x = A.S.team.coach; return [x.id, x.level, A.S.coaches.length]; }); ok(w[0] === id && w[1] === 6 && w[2] === 1, 'mit einem eigenen Coach spielt nur dieser, auf seiner Stufe ' + JSON.stringify(w)); await k.c.close(); }
      // älter als eine Viertelstunde: nichts passiert
      const x = await open(OWN, '/cc/index.html', merker(Date.now() - 20 * 60e3)); await ready(x.p); await x.p.waitForTimeout(1500); ok(!(await text(x.p)) && await x.p.evaluate(() => sessionStorage.getItem('hfh:quick') === null), 'ein alter Merker tut nichts'); await x.c.close();
      // vor dem Neuladen ging das Fenster schon auf
      const w = await open(OWN, '/cc/index.html', merker(Date.now(), { seen: 1 })); await ready(w.p); await w.p.waitForTimeout(1500); ok(!(await text(w.p)) && await w.p.evaluate(() => sessionStorage.getItem('hfh:quick') === null), 'nach einem Neuladen fängt die Suche nicht von selbst noch einmal an'); await w.c.close();
      // ein Speicherstand ohne Reiter, Cheers und Testlabor: Vorher blieb die ganze Seite stehen
      const y = await open(Object.assign({ 'hfh-cc-sim-v1:profiles': { mine: { roster: { 1101: { id: 1101, lv: 80 } }, teams: [], own: { chars: [1101], mems: {} } } } }, OWN)); ok(await warte(y.p, () => { try { return HFH.ccApi().S.teams.length > 3 && !!HFH.ccApi().S.profiles.mine.roster[1101]; } catch (e) { return false; } }, null, 15000), 'ein unvollständiger Speicherstand hält die Seite nicht an'); await y.c.close();
    },

    // 3) Zu wenige Karten, dann die gründliche Suche ohne ein eigenes Team
    async () => {
      const { c, p } = await open({ 'hfh:own': { v: 1, t: 1, chars: [1101, 1105, 5104] }, 'hfhme:prefs': { nr: false } }, '/cc/index.html', merker()); await ready(p); await warte(p, () => document.querySelector('#qtDlg'), null, 15000); const t = await text(p);
      ok(/at least six different players/.test(t) && await p.evaluate(() => { const a = document.querySelector('#qtMark'); return a && a.getAttribute('href') === '/#scan/account' && a.target === '_top' && !document.querySelector('#qtGo'); }), 'mit drei Karten sagt das Fenster, was fehlt, und führt zu „Meine Karten“: ' + t.slice(0, 170));
      await klick(p, '#qtNr'); ok(await p.evaluate(() => !!document.querySelector('#qtGo') && document.activeElement.id === 'qtNr' && JSON.parse(localStorage.getItem('hfhme:prefs')).nr === true), 'mit dem Haken für N und R reicht es, der Haken gilt auch auf „Für dich“ und behält den Fokus');
      await klick(p, '#qtLong'); await p.waitForSelector('#btGo'); await p.click('#btGo'); ok(await warte(p, () => /First puts together a team/.test(document.body.innerText), null, 20000), 'die gründliche Suche sagt, dass sie zuerst ein Team zusammenstellt');
      ok(await p.evaluate(() => { const x = document.querySelector('#aiStop'); if (x) x.click(); return !!x; }) && await warte(p, () => !document.querySelector('#aiStop') && !/First puts together a team/.test(document.body.innerText), null, 6000), 'schon dabei lässt sie sich abbrechen'); await p.waitForTimeout(1500);
      ok(await p.evaluate(() => { const S = HFH.ccApi().S; return !document.querySelector('#aiStop') && S.teams.every(t => !Object.values(t.team.slots).some(Boolean)) && !document.querySelector('.toast.bad, .toast.err'); }) && !(await p.locator('.toast').filter({ hasText: /six starters/i }).count()), '… dann läuft nichts weiter, und kein Reiter hat sich geändert');
      await p.click('#aiAll'); await p.waitForSelector('#btGo'); await p.click('#btGo'); await warte(p, () => /First puts together a team/.test(document.body.innerText), null, 20000);
      ok(await warte(p, () => { const S = HFH.ccApi().S; return [1, 2, 3, 4, 5, 6].every(i => S.team.slots[i]); }), 'und hat dann sechs Starter'); const s = await team(p); ok(!s.solo && s.ids.every(id => [1101, 1105, 5104].includes(id) || nr.includes(id)), 'als eigenes Team mit eigenen Karten ' + JSON.stringify([s.name, s.start, s.solo || 0]));
      await c.close();
    },

    // Nichts angetippt: Die Seite nimmt dann nicht still die N- und R-Karten. Nur Karten, die es erst in Japan gibt: sagt es und sucht auf Wunsch dort
    async () => {
      { const { c, p } = await open({}, '/cc/index.html', merker()); await ready(p); await warte(p, () => document.querySelector('#qtDlg'), null, 15000); const t = await text(p); ok(/First tap the cards you own/.test(t) && await p.$('#qtMark') && !await p.$('#qtGo'), 'ohne eine Karte: erst antippen ' + t.slice(0, 120));
        await klick(p, '#qtNo'); await p.waitForTimeout(100); ok(await p.evaluate(() => !document.querySelector('#qtDlg') && !!document.querySelector('#court [data-ttex]')), 'und danach steht dort das Beispielteam'); await c.close(); }
      const { c, p } = await open({}); await ready(p); const jp = await p.evaluate(() => { const A = HFH.ccApi(), n = new Set(); return HFH.DATA.characters.filter(x => !HFH.isGlobal(x.id) && x.pos !== 'Li' && /^(SP|UR|SSR)$/.test(x.rarity) && !n.has(x.name.replace(/ \(.*/, '')) && n.add(x.name.replace(/ \(.*/, ''))).map(x => x.id).slice(0, 8); }); await c.close();
      const b = await open({ 'hfh:own': { v: 1, t: 1, chars: jp }, 'hfhme:prefs': { nr: false } }); await ready(b.p); await knopf(b.p); const t = await text(b.p); ok(jp.length > 6 && t.includes(`Only released in Japan, so not used here: ${jp.length} of your cards.`), 'nur Karten aus Japan: ' + t.slice(0, 260));
      await klick(b.p, '#qtJp'); ok(await warte(b.p, () => document.querySelector('#qtMore')), 'ein Tipp sucht mit der japanischen Fassung'); const r = await b.p.evaluate(() => ({ jp: !!document.querySelector('#qtJp'), n: document.querySelectorAll('#qtDlg .lu-court .lu-p:not(.empty)').length })); ok(!r.jp && r.n >= 6, 'und zeigt ein Team daraus ' + JSON.stringify(r)); await b.c.close();
    },

    // 4) Erster Besuch ohne Automatik-Kennung: Rundgang und Neuigkeiten warten. Dann die Sprachen und das Fenster der Tierliste
    async () => {
      const echt = "Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false });";
      { const { c, p } = await open(OWN, '/cc/index.html', echt + merker()); await ready(p); await warte(p, () => document.querySelector('#qtDlg'), null, 15000); await p.waitForTimeout(1600); ok(await p.evaluate(() => !!document.querySelector('#qtDlg') && !document.querySelector('#tut') && !HFH.ccApi().S.modal), 'über dem Fenster liegt weder Rundgang noch Neuigkeiten');
        await klick(p, '#qtNo'); await p.waitForTimeout(700); ok(await p.evaluate(() => !document.querySelector('#tut')), 'auch danach nicht'); await p.reload(); await ready(p); ok(await warte(p, () => document.querySelector('#tut'), null, 8000), 'beim nächsten Besuch kommt der Rundgang'); await c.close(); }
      const TITEL = { en: 'Best team from your cards', de: 'Bestes Team aus deinen Karten', fr: 'Meilleure équipe avec tes cartes', es: 'Mejor equipo con tus cartas' };
      for (const l of Object.keys(TITEL)) { const { c, p } = await open(Object.assign({}, OWN, { 'hfh:lang': l === 'de' ? 'de' : 'en', 'hfhcc:lang': l + '|' + (l === 'de' ? 'de' : 'en') })); await ready(p); await warte(p, l => HFH.LANG === l, l, 15000); await p.waitForTimeout(300); await knopf(p); const t = await text(p);
        ok(t.toLowerCase().includes(TITEL[l].toLowerCase()) && !/\{\d\}|undefined|NaN/.test(t), `${l}: ${t.slice(0, 90)}`); await c.close(); }
      const { c, p } = await open(); await ready(p); await p.evaluate(() => HFH.ccApi().setNav('tier', true)); await p.locator('[data-tl2c]').first().click({ timeout: 20000 });
      await p.locator('[data-tl2team]').first().click({ timeout: 10000 }); await warte(p, () => document.querySelector('#luDlg .lu-court'), null, 20000);
      const lu = await p.evaluate(() => { const d = document.querySelector('#luDlg'); return { plaetze: [...d.querySelectorAll('.lu-court')].map(x => x.querySelectorAll('.lu-c .lu-p:not(.empty)').length), ich: d.querySelectorAll('.lu-p.me').length, seite: [...d.querySelectorAll('.lu-side > div > b')].map(x => x.textContent), text: d.innerText.replace(/\s+/g, ' ') }; }); const kl = await schrift(p, '#luDlg .lu-courts'); ok(kl >= 12, `auch dort sind Namen und Positionen zu lesen (${kl} Pixel)`);
      ok(lu.plaetze.length && lu.plaetze.every(n => n === 6) && lu.ich >= 1 && lu.seite.slice(0, 2).join() === 'Libero,Coach' && /Main scorer ★/.test(lu.text) && !/undefined|\{\d\}/.test(lu.text), '„Team zeigen“ der Tierliste: ' + JSON.stringify([lu.plaetze, lu.ich, lu.seite])); await c.close();
    }
  ];
});
