#!/usr/bin/env node
/* Gacha-Rechner, Diamanten-Rechner und Wiki-Suche kennen die Banner des Release-Plans (24.12.2026). node tools/kalender/rechner-banner-test.cjs [hub-root]   (braucht playwright, rund 5 s)
   Anlass: Rechner und Suche hatten eigene Listen, die im November stehen blieben. Sechs Wochen lang hieß es „Für heute ist noch kein Banner bekannt“, sechs Karten
   galten als „noch nicht auf dem globalen Server“, obwohl sie schon einen Banner hatten, und zehn fehlten ganz. Geprüft wird gegen wiki/lib/release.js, vor und nach dem
   Ende eines Banners und in zwei Zeitzonen, damit die Rechner beim nächsten Spiel-Update von selbst stimmen */
'use strict';
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), KERN = require(path.join(ROOT, 'wiki/lib/diacore.js')), w = {}; w.window = w; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'wiki/lib/release.js'), 'utf8'), w);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
let bad = 0; const ok = (c, t, d) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t + (c || !d ? '' : ': ' + d)); };
const REL = w.HFH_REL, plan = REL.gl.filter(b => b.e).map(b => ({ ...b, s: Date.parse(b.s + 'Z'), e: Date.parse(b.e + 'Z') })), DAY = 864e5, eigen = b => b.c.length === 1;
const diff = (a, b) => { const x = a.filter(i => !b.includes(i)), y = b.filter(i => !a.includes(i)); return [x.length && `zu viel ${x.slice(0, 5)}`, y.length && `fehlt ${y.slice(0, 5)}`].filter(Boolean).join(', '); };
const gleich = (t, ist, soll) => ok(!diff(ist, soll), `${t} (${soll.length})`, diff(ist, soll));

// Der Release-Plan selbst: keine Reste aus der Zeit vor dem Start (Global 31.07.2025 mit UR-Banner ab 24.07., Japan 28.03.2024)
ok(!REL.gl.some(b => b.s < '2025-07-24') && !REL.jp.some(b => b.s < '2024-03-28'), 'Release-Plan: kein Banner vor dem Start des Servers', JSON.stringify(REL.gl.filter(b => b.s < '2025-07-24').map(b => [b.id, b.s])));
{ const falsch = REL.chars.filter(c => { const b = plan.filter(x => eigen(x) && x.c[0] === c.id).sort((x, y) => x.s - y.s)[0]; return b && c.gl !== new Date(b.s).toISOString().slice(0, 10); }).map(c => c.id); ok(!falsch.length, 'Release-Plan: Global-Datum jeder Karte ist der Tag ihres ersten Banners', falsch); }

(async () => {
  await new Promise(d => server.listen(0, '127.0.0.1', d)); const BASE = `http://127.0.0.1:${server.address().port}`, b = await chromium.launch();
  const ende = plan.filter(x => x.kind === 'SP').sort((x, y) => x.s - y.s).slice(-3)[0].e;   // hier endet ein Banner, danach laufen noch andere
  await Promise.all([['Europe/Berlin', ende - 6e5], ['America/Los_Angeles', ende + 12e5]].map(async ([tz, jetzt]) => {
    const c = await b.newContext({ timezoneId: tz, viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' }), p = await c.newPage(), errs = [], wo = `${tz}, ${jetzt < ende ? 'zehn Minuten vor' : 'zwanzig Minuten nach'} einem Wechsel`; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { localStorage.setItem('hfh:lang', 'de'); localStorage.setItem('hfh-tools-diamanten-v1-tut', '1'); });
    const tag = t => new Date(t).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: tz });
    const offen = REL.chars.filter(x => !x.gl).map(x => x.id);
    await p.clock.setFixedTime(new Date(jetzt)); await p.goto(`${BASE}/wiki/#diamanten`); await p.waitForFunction(() => document.querySelector('#bannerPanel tr[data-bid]') && document.querySelector('#charPanel [data-cpid]'));

    // Diamanten-Rechner: Banner-Plan und Charakter-Planer (lib/charplan.js; die Zahlen dazu prüft tools/dia/seite-test.cjs)
    const dia = await p.evaluate(() => ({ plan: [...document.querySelectorAll('#bannerPanel tr[data-bid]')].map(r => +r.dataset.bid), cp: [...document.querySelectorAll('#charPanel [data-cpid]')].map(x => +x.dataset.cpid) }));
    gleich(`${wo}: Banner-Plan, laufende und angekündigte Banner`, dia.plan, plan.filter(x => x.e >= jetzt).map(x => x.id)); gleich(`${wo}: Charakter-Planer, alle SP- und UR-Karten mit Datum`, dia.cp, REL.chars.filter(x => x.gl || x.jp).map(x => x.id));

    // Gacha-Rechner: alle Karten, richtiger Stand, laufende Banner
    await p.goto(`${BASE}/wiki/?g#gacha`); await p.waitForFunction(() => document.querySelector('#gCard option'));
    const g = await p.evaluate(() => [...document.querySelectorAll('#gCard option')].map(o => [+o.value, o.textContent, o.parentElement.label])), sp = g.filter(x => x[2] !== 'SSR'), laeuft = plan.filter(x => x.s <= jetzt && jetzt <= x.e);
    const erste = +(await p.inputValue('#gCard')); ok(laeuft.some(x => eigen(x) && x.c[0] === erste), `${wo}: beim ersten Besuch ist die Karte eines laufenden Banners gewählt`, erste);
    gleich(`${wo}: Gacha-Rechner, Gruppe „Läuft gerade“`, sp.filter(x => x[2] === 'Läuft gerade').map(x => x[0]), laeuft.filter(eigen).map(x => x.c[0]));
    gleich(`${wo}: Gacha-Rechner, alle SP- und UR-Karten`, sp.map(x => x[0]), REL.chars.map(x => x.id));
    gleich(`${wo}: Gacha-Rechner, „noch nicht global“`, sp.filter(x => /noch nicht global/.test(x[1])).map(x => x[0]), offen); gleich(`${wo}: Gacha-Rechner, Gruppe „Kommt als Nächstes“`, sp.filter(x => x[2] === 'Kommt als Nächstes' && / kommt /.test(x[1])).map(x => x[0]), plan.filter(x => eigen(x) && x.s > jetzt && !laeuft.some(y => eigen(y) && y.c[0] === x.c[0])).map(x => x.c[0]));
    ok(g.filter(x => x[2] === 'SSR').length >= 34 && !g.some(x => /^\d+/.test(x[1])), `${wo}: Gacha-Rechner, SSR-Karten und alle Namen`);
    const bild = await p.evaluate(() => [...document.querySelectorAll('#gPickList .gp-opt')].map(x => [x.dataset.id, x.querySelector('img.gp-ava')?.getAttribute('src')])); ok(bild.length === g.length && bild.every(([, f]) => f && fs.existsSync(path.join(ROOT, 'wiki', f))), `${wo}: Gacha-Rechner, jede Karte mit Bild`, bild.filter(([, f]) => !f || !fs.existsSync(path.join(ROOT, 'wiki', f))).map(x => x[0]));
    const zeig = id => p.evaluate(i => { const s = document.getElementById('gCard'); s.value = i; s.dispatchEvent(new Event('change')); return document.getElementById('gInfo').innerText; }, id);
    const info = {}; for (const c of REL.chars) info[c.id] = await zeig(c.id);
    gleich(`${wo}: Gacha-Rechner, „läuft gerade“ genau bei den Karten der laufenden Banner`, REL.chars.filter(c => /läuft gerade/.test(info[c.id])).map(c => c.id), [...new Set(laeuft.flatMap(x => x.c))]);
    for (const x of laeuft.filter(eigen)) { const t = info[x.c[0]]; ok(t.includes(`${tag(x.s)} – ${tag(x.e)}`) && !/Gerade kein Banner/.test(t), `${wo}: Karte ${x.c[0]} mit den Tagen ihres Banners`, t.replace(/\s+/g, ' ')); }

    // Die Pity gehört zur Banner-Art, nicht zur Karte
    const [s1, s2] = REL.chars.filter(x => x.r === 'SP').map(x => x.id), u1 = REL.chars.find(x => x.r === 'UR').id, pity = async id => { await zeig(id); return p.inputValue('#gPity'); };
    await zeig(s1); await p.fill('#gPity', '80'); const zahl = [await pity(s2), await pity(u1), await pity(s1)]; ok(zahl.join() === '80,0,80', `${wo}: Pity 80 gilt für alle SP, nicht für UR`, zahl.join()); await zeig(s1); await p.fill('#gPity', '0');

    // Züge und Diamanten wie im gemeinsamen Kern (Pull-Planer, HFH Client): Die Gratis-Kopie bei Zug 200 und die Tickets, die das Banner zurückgibt, zählen mit
    const nf = v => v.toLocaleString('de-DE'), preis = (t, z, tix) => KERN.pull(t, z, tix, null).fromDia * KERN.COST[t];
    for (const [id, t, pity, tix, kop, dia] of [[s1, 'sp', 0, 0, 1, 15000], [s1, 'sp', 77, 12, 5, 60000], [u1, 'ur', 0, 3, 3, 40000]]) {
      await zeig(id); for (const [f, v] of [['#gPity', pity], ['#gTickets', tix], ['#gCopies', kop], ['#gDia', dia]]) await p.fill(f, String(v));
      const n = KERN.need(t, KERN.pityDist(t, pity), kop), jetztZ = KERN.pull(t, KERN.PULL_MAX, tix, dia).made, wie = `${t.toUpperCase()}, Pity ${pity}, ${tix} Tickets, ${kop} Kopien`;
      const ist = await p.evaluate(() => ({ wann: document.getElementById('gWhen').textContent, ein: HFHDiaEv.inp(), felder: [...document.querySelectorAll('#gStats .stat')].map(x => x.textContent), achse: [...document.querySelectorAll('#gChart text')].filter(x => x.getAttribute('text-anchor') === 'end').pop().textContent }));
      const soll = [...[n.half, n.p90, n.sure].map(z => `${nf(preis(t, z, tix))}${nf(z)} Züge`), `${nf(Math.round(KERN.odds(t, KERN.pityDist(t, pity), jetztZ).p[kop] * 1000) / 10)} %mit`];
      // Wann reicht es? Erster Tag, an dem Diamanten und Tickets samt allem, was bis dahin dazukommt, für die Züge der Garantie genügen
      let tagG = null; const ein = { ...ist.ein, have: { dia, [t]: tix } }; KERN.walk(ein, ein.start + 900, (d, st) => { if (tagG === null && KERN.pull(t, n.sure, st[t], st.dia).made >= n.sure) tagG = d; });
      const datum = new Date(KERN.iso(tagG) + 'T12:00Z').toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' });
      ok(ist.wann.includes(jetztZ >= n.sure ? 'schon genug, sogar für die Garantie' : `für die Garantie: ${datum}`), `${wo}: Gacha-Rechner, Tag der Garantie mit den Tickets, die dazukommen (${wie})`, `${ist.wann}, soll ${datum}`);
      ok(soll.every((x, i) => ist.felder[i].includes(x)) && ist.achse === nf(preis(t, n.sure, tix)), `${wo}: Gacha-Rechner rechnet wie der Pull-Planer (${wie})`, `${ist.felder.join(' | ')} | ${ist.achse}, soll ${soll.join(' | ')}`);
    }
    for (const [f, v] of [['#gPity', '0'], ['#gTickets', '0'], ['#gCopies', '1'], ['#gDia', '']]) await p.fill(f, v);

    // Kein Banner in Sicht: Die Abstände stammen aus dem Plan, und Karten mit den meisten eigenen Bannern bekommen keine Aussicht, die noch nie eintrat
    const own = id => plan.filter(x => eigen(x) && x.c[0] === id && x.s <= jetzt).sort((x, y) => x.s - y.s);
    for (const r of ['SP', 'UR']) {
      const ids = REL.chars.filter(x => x.r === r).map(x => x.id), gaps = ids.flatMap(id => own(id).slice(1).map((x, i) => (x.s - own(id)[i].s) / DAY / 30.4)), von = Math.round(Math.min(...gaps)), bis = Math.round(Math.max(...gaps)), meist = Math.max(...ids.map(id => own(id).length));
      const ruhig = ids.filter(id => own(id).length && !plan.some(x => x.c.includes(id) && x.e >= jetzt)), eins = ruhig.find(id => own(id).length < meist), alle = ruhig.find(id => own(id).length === meist);
      if (eins) { const t = info[eins]; ok(t.includes(von === bis ? `etwa ${von} Monate` : `${von} bis ${bis} Monate`), `${wo}: ${r}-Karte ${eins} ohne Banner, Abstand ${von} bis ${bis} Monate`, t.replace(/\s+/g, ' ')); }
      if (alle) { const t = info[alle]; ok(t.includes(`schon ${meist} eigene Banner`), `${wo}: ${r}-Karte ${alle} hatte schon ${meist} eigene Banner`, t.replace(/\s+/g, ' ')); }
    }

    // Direkt geöffnet kannte der Rechner die Events noch nicht und nannte andere Tage als nach einem Seitenwechsel
    await p.goto(`${BASE}/wiki/?w#gacha`); await p.waitForFunction(() => window.HFHDiaEv && document.querySelector('#gWhen').textContent); const wann = () => p.evaluate(() => document.querySelector('#gWhen').textContent), direkt = await wann();
    await p.evaluate(() => { location.hash = '#codes'; }); await p.waitForTimeout(200); await p.evaluate(() => { location.hash = '#gacha'; }); await p.waitForTimeout(300); const danach = await wann(); ok(/\d/.test(direkt) && direkt === danach, `${wo}: dieselben Tage direkt geöffnet und nach einem Seitenwechsel`, `„${direkt}“, dann „${danach}“`);

    // Suche: der neueste Banner steht da, ein Klick öffnet seine Karte. Danach Sprachwechsel: keine deutschen Zusätze mehr
    const neu = plan.filter(eigen).sort((x, y) => y.s - x.s)[0];
    await p.fill('#wikiSearch', neu.name.de); await p.waitForFunction(() => window.HFHSearch && document.querySelector('#wsPanel .ws-it') && !/lädt|Lade/.test(document.querySelector('.ws-foot').textContent), null, { timeout: 15000 }).catch(() => {});
    const treffer = await p.evaluate(t => { const e = [...document.querySelectorAll('#wsPanel .ws-it')].find(x => x.querySelector('small') && x.querySelector('small').textContent.includes(t)); if (e) e.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); return !!e; }, tag(neu.s));
    await p.waitForFunction(i => +document.getElementById('gCard').value === i, neu.c[0], { timeout: 5000 }).catch(() => {}); ok(treffer && +(await p.inputValue('#gCard')) === neu.c[0], `${wo}: Suche „${neu.name.de}“ findet den Banner ab ${tag(neu.s)} und öffnet Karte ${neu.c[0]}`);
    await p.evaluate(() => document.querySelector('[data-lang="en"]').click()); await p.waitForTimeout(400);
    const en = await p.evaluate(() => document.getElementById('gCard').textContent + document.getElementById('gInfo').textContent), de = [...new Set(REL.chars.filter(x => x.n.de && x.n.de !== x.n.en).map(x => /\((.+)\)/.exec(x.n.de)).filter(Boolean).map(m => m[1]))].filter(x => en.includes(x));
    ok(/Available globally|Not on the global|Coming to/i.test(en) && !de.length, `${wo}: nach dem Wechsel auf Englisch alles auf Englisch`, de.join(', ') || en.slice(-160));
    ok(!errs.length, `${wo}: keine Fehler auf den Seiten`, errs.join(' | ')); await c.close();
  }));
  // Am ersten Tag einer Karte sagen Text und Tabelle dasselbe, auch wenn der Tag vor Ort noch oder schon ein anderer ist als in UTC
  const erster = plan.filter(x => eigen(x) && x.kind === 'SP' && REL.chars.some(c => c.id === x.c[0] && c.gl === new Date(x.s).toISOString().slice(0, 10))).sort((x, y) => y.s - x.s)[0], id = erster.c[0], alt = { card: id, copies: 3, pity: 77 };
  const seite = async (tz, jetzt, ohne) => { const c = await b.newContext({ timezoneId: tz, serviceWorkers: 'block' }), p = await c.newPage(); if (ohne) await p.route('**/lib/release.js*', r => r.abort()); await p.addInitScript(a => { localStorage.setItem('hfh:lang', 'de'); if (!localStorage.getItem('hfh-tools-gacha-v1')) localStorage.setItem('hfh-tools-gacha-v1', a); }, JSON.stringify(alt));
    await p.clock.setFixedTime(new Date(jetzt)); await p.goto(`${BASE}/wiki/#gacha`); await p.waitForFunction(() => document.querySelector('#gInfo p')); return [await p.evaluate(() => ({ t: document.getElementById('gInfo').innerText.replace(/\s+/g, ' '), pity: document.getElementById('gPity').value, st: JSON.parse(localStorage.getItem('hfh-tools-gacha-v1')) })), c, p]; };
  await Promise.all([
    ...[['America/Los_Angeles', erster.s + 36e5, /^Global erhältlich seit .*läuft gerade/], ['Europe/Berlin', erster.s - 36e5, /^Kommt global am .*kommt/]].map(async ([tz, jetzt, soll]) => { const [x, c, p] = await seite(tz, jetzt), tag = new Date(erster.s).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: tz });
      ok(soll.test(x.t) && x.t.slice(0, 40).includes(tag), `${tz}, erster Tag der Karte ${id}: Text und Tabelle gleich`, x.t.slice(0, 160)); const da = await p.evaluate(() => ['gCard', 'gCopies'].map(i => document.getElementById(i).value).join());
      ok(x.pity === '77' && da === `${id},3` && JSON.stringify(x.st) === JSON.stringify(alt), `${tz}: Stand der alten Fassung übernommen, das Ansehen allein speichert nichts`, da + JSON.stringify(x));
      await p.fill('#gDia', '500'); const n = await p.evaluate(() => JSON.parse(localStorage.getItem('hfh-tools-gacha-v1'))); ok(n.pt.sp === 77 && n.card === id && n.copies === 3 && n.dia === 500, `${tz}: nach einer Eingabe steht er in der neuen Form im Speicher`, JSON.stringify(n)); await c.close(); }),
    // Was als Nächstes kommt, steht nach dem Tag sortiert da (hier sind vor dem Start des viertletzten Banners noch mindestens drei andere offen)
    (async () => { const jetzt = plan.filter(eigen).sort((x, y) => x.s - y.s).slice(-4)[0].s - 36e5, [, c, p] = await seite('Europe/Berlin', jetzt), folge = await p.evaluate(() => [...document.querySelectorAll('#gCard option')].filter(o => o.parentElement.label === 'Kommt als Nächstes').map(o => o.textContent.slice(-10).split('.').reverse().join('-')));
      ok(folge.length > 2 && folge.join() === [...folge].sort().join(), 'Gacha-Rechner, „Kommt als Nächstes“ nach Datum', folge); await c.close(); })(),
    // Ohne Release-Plan fehlen SP und UR. Das wird gesagt, und die gespeicherte Karte bleibt
    (async () => { const [x, c, p] = await seite('Europe/Berlin', erster.s, true); ok(/Banner-Plan konnte nicht geladen werden/.test(x.t) && JSON.stringify(x.st) === JSON.stringify(alt), 'ohne Release-Plan: Hinweis, gespeicherter Stand unverändert', x.t.slice(0, 90) + JSON.stringify(x.st));
      await p.unroute('**/lib/release.js*'); await p.reload(); await p.waitForFunction(() => document.querySelector('#gInfo p')); ok(+(await p.inputValue('#gCard')) === id, 'danach neu geladen: die gewählte Karte ist wieder da'); await c.close(); })()]);
  await b.close(); server.close(); console.log(bad ? `${bad} Fehler` : 'Rechner und Suche kennen die Banner: alles ok'); process.exit(bad ? 1 : 0);
})();
