// CC-Sim „Bald in Global“ (24.12.2026): Zeitachse, „Die Nächsten“ und die Fenster dazu müssen zusammenpassen.
//   1. Daten: keine Lücke in der Achse, zu jedem Abschnitt „?“ und „Warum passen diese Spieler zusammen?“ für genau dieses Team. Fehlt eins, fällt die Ansicht still vom Spielfeld auf Bildchen zurück
//   2. Ab dem heutigen Stand stehen dort die Teams aus „Beste Teams“ mit gleichem Score (bis 1,5 %), oder die Seite sagt, dass es inzwischen ein stärkeres gibt
//   3. Die heutigen Global-Teams sind viel gründlicher gesucht als die späteren. Die Seite sagt dann „mindestens“ und nennt den Zugewinn aus zwei gleich gründlichen Suchen. Aus dem bloßen
//      Abstand wurde Bokuto (School Festival) sonst zu +5 %, und in den Wochen ohne fertiges Team stand „bringt kaum etwas“. „Mindestens“ gilt immer, wenn dieser Vergleich klar mehr zeigt
//   4. Rückt Global im Release-Plan weiter, bleibt alles stimmig
//   5. „Simulieren“ rechnet dort wie die Zeitachse (region 'glf'): mit 'gl' fehlten die Sammlungs-Bonds der späteren Karten, das Ergebnis lag 2 bis 3 % unter der Zahl darüber.
//      Danach und nach einem Wechsel der Version (Global/JP) steht wieder das eigene Profil mit seinem Server da, ohne Skriptfehler
//   6. Sammlungs-Bonds: Liste, Rating und Rechnung nehmen dieselben, nämlich die mit Karten, die es zu dem Zeitpunkt schon gibt. „Standardwerte“ bei den Regeln ändert daran nichts.
//      Ein Team steht oft für mehrere Zeitpunkte: Die Bonds folgen dem gewählten, nicht dem ersten des Abschnitts
//   7. Ein kopiertes oder eingelesenes Team landet gespeichert in „Mein Account“, und Inventar und Potential-Rechner zeigen immer das eigene Konto. Beides ging verloren, solange die Ansicht offen war
//   8. Ebenso alles, was von außen ins eigene Konto schreibt, während sie offen ist: Konto aus dem Client, „Meine Karten“, Wechsel des Accounts, Beitrag aus der Community
//   9. Laden ihre Teile langsam, kommt sie nicht über ein geteiltes Team, das inzwischen da ist, und „Lädt …“ verschwindet mit ihr
// Run: node tools/cc/bald-test.cjs [hub-root]   (braucht playwright). Ohne private Daten.
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
const OPPS = ['receive', 'power', 'quick', 'block'];
const ORDER = fs.readFileSync(path.join(ROOT, 'sim/core/src/data_index.js'), 'utf8').match(/HFH\.SP_ORDER = \[([\d, ]+)\]/)[1].split(',').map(Number), STAND = +fs.readFileSync(path.join(ROOT, 'sim/core/src/data_index.js'), 'utf8').match(/HFH\.GLOBAL_LAST = (\d+)/)[1];

(async () => {
  await new Promise(k => server.listen(0, '127.0.0.1', k)); const BASE = `http://127.0.0.1:${server.address().port}`, b = await chromium.launch();
  const open = async (lang, plan, tag, memoryCase = false) => {   // plan: weitere Karten mit Global-Tag, als stünden sie schon im Release-Plan, tag: die Seite wie an diesem Tag
    const c = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: lang === 'de' ? 'de-DE' : 'en-US', serviceWorkers: 'block' }), p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e.message || e)));
    await p.addInitScript(l => { try { localStorage.setItem('hfh:lang', l); localStorage.setItem('hfh-cc-sim-v1:tutOff', 'true'); } catch (e) { /* ohne Speicher */ } }, lang);
    if (memoryCase) await p.route('**/cc/data/soon.*.js*', async r => {
      const a = await r.fetch();
      const body = (await a.text()).replace(/^HFH\.SOON = (.*);$/m, (_, data) => {
        const timeline = JSON.parse(data);
        timeline.tl.block.find(g => g.a === 38).mm[5903] = 256002;
        return 'HFH.SOON = '+JSON.stringify(timeline)+';';
      });
      await r.fulfill({response: a, body});
    });
    if (plan) await p.route('**/wiki/lib/release.js', async r => { const a = await r.fetch(); await r.fulfill({ response: a, body: `${await a.text()}\n;HFH_REL.gl.push(...${JSON.stringify(plan.map(id => ({ c: [id], s: '2026-01-01T06:00' })))});` }); });
    await p.goto(BASE + `/cc/index.html${tag ? '?gldate=' + tag : ''}#lineup`, { waitUntil: 'load' }); await p.waitForFunction(() => window.HFH && HFH.ccApi && HFH.ccApi().S && document.querySelector('.pf-soon'), null, { timeout: 60000 }); await p.waitForTimeout(800);
    await p.click('.pf-soon'); await p.waitForSelector('.cs-up-intro', { timeout: 15000 });
    // Woche und Zeitpunkt wählen, dann lesen, was da steht
    p.at = (o, k) => p.evaluate(async ([o, k]) => {
      const wait = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 20)))), t = () => document.querySelector(`[data-sopp="${o}"]`) || document.querySelectorAll('.tabs [role=tab], .tt')[['receive', 'power', 'quick', 'block'].indexOf(o)];
      if (t()) t().click(); await wait(); const d = document.querySelector(`.cs-tl-dot[data-step="${k}"]`); if (d) d.click(); await wait();
      const g = HFH.SOON.tl[o].find(g => g.a <= k && k <= g.b), x = s => (document.querySelector(s) || { innerText: '' }).innerText, cards = [...document.querySelectorAll('.cs-up-list .cs-up-c')], court = HFH.ccApi().S;
      return { real: document.getElementById('app').classList.contains('cs-real'), sc: x('.cs-tl-sc'), notes: x('.cs-tl-notes'), g: { a: g.a, sc: g.sc, q: !!g.q }, cards: cards.map(c => c.innerText), rows: [...document.querySelectorAll('.cs-up-soon .cs-up-rm')].map(r => r.innerText), newer: !!document.querySelector('.cs-newer'), team: Object.values(court.team.slots || {}).filter(q => q && q.id).length + (court.team.libero ? 1 : 0) };
    }, [o, k]);
    return p;
  };
  const p = await open('de');
  const D = await p.evaluate(() => { const H = HFH, S = H.SOON, sig = g => JSON.stringify([g.s, g.e, g.li || null, (g.x || []).slice().sort(), g.m, g.p, g.mm]), key = l => [...new Set(l.filter(Boolean).map(Number))].sort((a, b) => a - b).join(), all = g => [...g.s, ...g.e, g.li, ...(g.x || [])], ids = t => new Set([...Object.values(t.slots), t.libero, ...(t.bench || [])].filter(q => q && q.id).map(q => +q.id).concat((t.subs || []).filter(x => x && x.in).map(x => +x.in))), bad = []; let n = 0;
    for (const o of Object.keys(S.tl)) S.tl[o].forEach((g, i) => { n++; const k = `${o}_${g.a}`; if (g.a !== (i ? S.tl[o][i - 1].b + 1 : 0)) bad.push(`${k}: Lücke davor`); if (!H.SOON_WHY[k]) bad.push(`${k}: „?“ fehlt`); if (!H.SOON_FIT[k] || H.SOON_FIT[k].seg !== sig(g)) bad.push(`${k}: Fenster gehört nicht zum Team`); if (all(g).some(id => H.SP_ORDER.indexOf(id) > g.a)) bad.push(`${k}: eine Karte ist dann noch nicht da`); });
    return { bad, n, now: S.now, today: H.SP_ORDER.indexOf(H.GLOBAL_LAST), last: H.SP_ORDER.length, bok: H.SP_ORDER.indexOf(5505), search: S.search, fair: S.fair, alle: Object.fromEntries(Object.keys(S.tl).map(o => [o, S.tl[o].filter(g => H.SOON_FIT[`${o}_${g.a}`]).map(g => { const nm = k => H.DATA.charById[H.SP_ORDER[k]].name.replace(/^[^(]+/, x => x.toLowerCase().replace(/(^|[ -])./g, y => y.toUpperCase())); return { a: g.a, sc: g.sc, q: g.q, nd: g.nd, d1: g.d1, d0: g.d0, n: ids(H.SOON_FIT[`${o}_${g.a}`].t).size, zeit: g.b > g.a ? `Gilt von ${nm(g.a)} bis ${nm(g.b)} (${g.b - g.a + 1} Zeitpunkte).` : `Gilt am Zeitpunkt ${nm(g.a)}.` }; })])), heute: Object.keys(S.tl).map(o => { const g = S.tl[o].find(g => g.a <= S.now && S.now <= g.b), t = H.BEST_GL(o); return { o, same: key(all(g)) === key(t.ids), d: (g.sc / t.sc - 1) * 100 }; }) }; });
  ok(!D.bad.length, `Zeitachse: ${D.n} Abschnitte ohne Lücke, jeder mit „?“ und Fenster${D.bad.length ? ': ' + D.bad.slice(0, 5).join(' | ') : ''}`);
  if (D.now != null) for (const h of D.heute) { const { newer } = await p.at(h.o, D.now); ok(h.same ? Math.abs(h.d) < 1.5 && !newer : newer, `heute gegen ${h.o}: ${h.same ? `dasselbe Team wie unter „Beste Teams“ (Score ${h.d >= 0 ? '+' : ''}${h.d.toFixed(1)} %)` : 'der Hinweis auf das neuere Team steht da'}`); }
  // jeder Zeitpunkt, jede Woche: echtes Feld mit vollem Team und der Score aus den Daten
  let n = 0; const leer = []; for (const o of OPPS) for (let k = 0; k < D.last; k += o === 'receive' || k >= D.today - 1 ? 1 : 6) { const v = await p.at(o, k); n++; if (!v.real || v.team !== 7 || !v.sc.includes(String(Math.round(v.g.sc)))) leer.push(`${o} ${k} (${v.team} Spieler, ${v.sc.split('\n')[1] || v.sc})`); }
  ok(!leer.length, `${n} Zeitpunkte zeigen das volle Team auf dem Feld${leer.length ? ': ' + leer.slice(0, 4).join(' | ') : ''}`);
  // „?“ jedes Teams: Das Fenster geht auf, beschreibt genau die Spieler dieses Teams, nennt seinen Zeitraum in der Achse und zeigt keine Lücken
  let w = 0; const frage = []; for (const o of OPPS) for (const g of D.alle[o]) {
    await p.at(o, g.a); const r = await p.evaluate(async k => { const q = document.querySelector(`[data-why="s_${k}"]`); if (!q) return null; q.click(); await new Promise(r => setTimeout(r, 30)); const b = document.querySelector('.why-box'), x = b && { rows: b.querySelectorAll('.why-tbl tbody tr').length, text: b.innerText }; document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); return x && !document.querySelector('.why-box') ? x : null; }, o);
    w++; if (!r || r.rows !== g.n || /undefined|NaN|\bnull\b/.test(r.text)) frage.push(`${o} ${g.a} (${r ? `${r.rows} statt ${g.n} Spieler` : 'geht nicht auf'})`);
    else if (!r.text.includes(g.zeit)) frage.push(`${o} ${g.a}: „${(r.text.match(/Gilt [^.]*\./) || ['kein Zeitraum'])[0]}“ statt „${g.zeit}“`);
  }
  ok(!frage.length, `„?“ der ${w} Teams: Fenster geht auf, nennt alle Spieler des Teams und seinen Zeitraum${frage.length ? ': ' + frage.slice(0, 5).join(' | ') : ''}`);
  if (await p.evaluate(() => !!HFH.SOON.uniform)) {
    const checked = await p.evaluate(() => {
      const H = HFH, S = H.SOON, { from, to } = S.uniform, bad = [];
      let n = 0;
      if (from !== S.now || to !== H.SP_ORDER.length - 1 || S.fair) bad.push('Zeitraum oder alte Schätzung');
      for (const o of ['receive', 'power', 'quick', 'block']) {
        for (let k = from + 1; k <= to; k++) {
          const g = S.tl[o].find(x => x.a <= k && k <= x.b);
          const t = g && H.SOON_FIT[o+'_'+g.a]?.t;
          const ready = t?.coach?.id && !H.GL_MISSING_COACH[t.coach.id];
          if (!ready || !g.q || g.nd > g.a || !Number.isFinite(g.sc) || g.sc <= 0 ||
              !Number.isFinite(S.up[H.SP_ORDER[k]]?.[o]?.d)) bad.push(o+' '+k);
          n++;
        }
      }
      return {bad,n};
    });
    ok(checked.n === 4*(D.last-1-D.now) && checked.n > 0 && !checked.bad.length,
       checked.n+' Vergleiche mit verfügbaren Global-Trainern, passender Freigabe und Messwerten '+checked.bad.join(', '));
    const chains = await p.evaluate(() => Object.entries(HFH.SOON.tl).flatMap(([o, seq]) =>
      seq.filter(g => g.p?.chain).map(g => [o, g.a])));
    for (const [o, a] of chains) {
      await p.at(o, a);
      const valid = await p.evaluate(([o, a]) => {
        const g = HFH.SOON.tl[o].find(x => x.a === a);
        const subs = HFH.ccApi().simTeam().subs;
        const has = (out, id, at) => subs.some(s => s.out === out && s.in === id && s.afterRally === at);
        return Object.entries(g.p.chain).every(([slot, c]) => g.x.includes(c.id) &&
          has(g.s[slot - 1], c.id, c.at) && has(c.id, g.e[slot - 1], g.p.sa[slot]));
      }, [o, a]);
      ok(valid, o+' '+a+' übernimmt beide Wechsel hintereinander in den Simulator');
    }
    for (const lang of ['de','en']) {
      const q = lang === 'de' ? p : await open(lang);
      for (const o of OPPS) {
        const v = await q.at(o,D.bok);
        ok(v.real && v.team === 7 && !/mindestens|at least|NaN|undefined/i.test(v.sc) && !q.errs.length,
           lang+' '+o+' nach der vollständigen Suche ohne alte Schätzung');
      }
    }
  }
  if (D.fair && D.today < D.bok) for (const lang of ['de', 'en']) {
    const q = lang === 'de' ? p : await open(lang), least = lang === 'de' ? 'mindestens' : 'at least', about = lang === 'de' ? 'etwa' : 'about', none = lang === 'de' ? /kaum etwas \(unter 1 %\)\.$/ : /hardly anything to the best Global team/;
    for (const o of OPPS) {
      const v = await q.at(o, D.bok), F = Object.entries(D.fair[o]), f = k => F.reduce((x, [i, y]) => +i <= k ? y : x, 1), pct = Math.round((f(D.bok) / f(D.bok - 1) - 1) * 100), card = v.cards[D.bok - D.today - 1] || '', txt = `${about} +${pct} %`;
      ok(pct >= 10 && v.notes.includes(txt) && card.includes(txt) && !none.test(card.trim()), `${lang}: Bokuto (School Festival) gegen ${o}: ${txt} oben und in „Die Nächsten“`);
      ok(v.g.a !== D.bok || (v.sc.includes(least) && v.rows.some(r => r.includes(least))), `${lang}: ${v.g.a === D.bok ? `der bloße Abstand steht dort nur mit „${least}“` : 'noch kein fertiges Team mit ihm, das steht dabei'}`);
    }
    let neu = 0; const zuWenig = []; for (const o of OPPS) for (const g of D.alle[o].filter(g => g.a > D.today && g.nd === g.a && g.d0 != null)) {
      const F = Object.entries(D.fair[o]), f = k => F.reduce((x, [i, y]) => +i <= k ? y : x, 1), mehr = (d, k) => { const v = (f(g.a) / f(k) - 1) * 100; return v >= Math.max(1, d + 1) ? v : 0; }, f1 = mehr(g.d1, g.a - 1), f0 = mehr(g.d0, D.today), v = await q.at(o, g.a); neu++;
      if ((f1 && !v.sc.includes(least)) || (f0 && !v.notes.includes(`+${Math.round(f0)} %`)) || (f0 && !v.rows.some(r => r.includes(least)))) zuWenig.push(`${o} ${g.a}`); }
    ok(neu > 10 && !zuWenig.length, `${lang}: bei ${neu} neuen Teams steht „${least}“ mit dem ehrlichen Vergleich, wo der gemessene Abstand zu klein ist${zuWenig.length ? ': fehlt bei ' + zuWenig.join(', ') : ''}`);
    ok(!q.errs.length, `${lang}: keine Skriptfehler${q.errs.length ? ': ' + q.errs[0] : ''}`);
  }
  { // die Bonds der Liste („+112“ oder „–“) gegen die, mit denen der Motor dieses Team rechnet; das Rating auf der Karte gegen HFH.rating mit genau diesen Bonds
    const bad = [], falsch = [], zeit = []; let n = 0, mehr = 0, karten = 0, neu = 0;
    // Zeitpunkte mitten in einem Abschnitt, an denen für einen Spieler des Teams ein Bond dazukommt (je Woche der letzte)
    const mitten = await p.evaluate(() => { const at = id => HFH.SP_ORDER.indexOf(+id), out = {}; for (const o of Object.keys(HFH.SOON.tl)) for (const g of HFH.SOON.tl[o]) { const ids = [...g.s, ...g.e, g.li, ...(g.x || [])];
      for (const b of HFH.DATA.collections) { const m = Math.max(...Object.keys(b.chars).map(at)); if (!b.jp && m > g.a && m <= g.b && Object.keys(b.chars).some(id => ids.includes(+id))) out[o] = [o, m]; } } return Object.values(out); });
    for (const [o, k] of [['block', D.last - 1], ['receive', D.last - 1], ['receive', D.bok], ['quick', D.now], ['power', 20], ...mitten]) {
      await p.at(o, k); const v = await p.evaluate(step => {
        const api = HFH.ccApi(), S = api.S, T = api.simTeam(), sim = new HFH.Sim(api.D(), JSON.parse(JSON.stringify(T)), S.cc, 1000, {}), out = [], uhr = []; let frisch = 0; sim.run();
        for (const [kind, idx, pl] of [...Object.entries(S.team.slots).map(([i, q]) => ['slot', +i, q]), ['libero', 0, S.team.libero], ...S.team.bench.map((q, i) => ['bench', i, q])]) { if (!pl) continue;
          S.sel = { kind, idx }; S.modal = true; S.picking = false; api.renderAll(); const rows = [...document.querySelectorAll('#pColl .crow')], card = document.querySelector(`#court [data-kind="${kind}"][data-idx="${idx}"] .kv b`), q = sim.players.find(x => x.id === pl.id);
          const zahl = x => HFH.rating(JSON.parse(JSON.stringify(pl)), Object.assign({ collLv: 5, collLvs: T.collLvs, training: true, gallery: S.cc.gallery }, x)).total;
          const at = id => HFH.SP_ORDER.indexOf(+id);   // „kommt erst später“ genau bei den Bonds, denen zu diesem Zeitpunkt noch eine Karte fehlt
          HFH.collOf(pl.id).forEach(({ b }, i) => { const spaet = Object.keys(b.chars).some(id => at(id) > step); if (/kommt erst später/.test(rows[i].innerText) !== spaet) uhr.push(`${pl.id} ${b.id}`); else if (Object.keys(b.chars).some(id => at(id) === step)) frisch++; });
          out.push({ id: pl.id, an: rows.filter(r => r.querySelector('.cv').textContent.startsWith('+')).length, motor: new Set(q.buffs.map(b => b.id || b.key).filter(x => /^coll:/.test(x))).size, japan: rows.filter(r => /nur in Japan/.test(r.innerText)).length, karte: card ? +card.textContent.replace(/\D/g, '') : null, soll: sim.debJp ? zahl({ jp: true }) : zahl({ jp: false, collOut: false }), gl: zahl({ jp: false }) }); }
        S.modal = false; api.renderAll(); return { jp: sim.debJp, out, uhr, frisch }; }, k);
      neu += v.frisch; v.uhr.forEach(x => zeit.push(`${o} ${k}: ${x}`));
      for (const x of v.out) { n++; if (x.karte != null) karten++; if (x.an !== x.motor || (v.jp && x.japan)) bad.push(`${o} ${k}: ${x.id} (${x.an} in der Liste, ${x.motor} im Motor)`); if (x.karte != null && x.karte !== x.soll) falsch.push(`${o} ${k}: ${x.id} (Karte ${x.karte}, soll ${x.soll})`); if (x.soll > x.gl) mehr++; }
    }
    ok(n > 50 && !bad.length, `Sammlungs-Bonds: bei ${n} Karten zeigt die Liste genau die Bonds, die der Motor zählt${bad.length ? ': ' + bad.slice(0, 4).join(' | ') : ''}`);
    ok(!zeit.length && (neu > 0 || !mitten.length), `„kommt erst später“ steht nur bei Bonds, denen am gewählten Zeitpunkt noch eine Karte fehlt (${mitten.map(x => x.join(' ')).join(', ')} mitten im Abschnitt)${zeit.length ? ': ' + zeit.slice(0, 4).join(' | ') : ''}`);
    ok(karten > 30 && mehr > 0 && !falsch.length, `Rating auf ${karten} Karten rechnet mit denselben Bonds (${mehr} höher als mit den heutigen Global-Bonds)${falsch.length ? ': ' + falsch.slice(0, 4).join(' | ') : ''}`);
    // Weiterklicken im selben Abschnitt: Eine fertige Simulation gilt weiter, solange sich an den Bonds dieser Spieler nichts ändert. Kommt einer dazu, gilt sie als veraltet
    const weiter = await p.evaluate(async () => { const a = HFH.ccApi(), S = a.S, warte = ms => new Promise(r => setTimeout(r, ms)), ord = id => HFH.SP_ORDER.indexOf(+id), ab = ord(HFH.GLOBAL_LAST), alt = S.runs, out = { n: 0, neu: 0, bad: [] }; S.runs = 2; a.setNav('lineup'); await warte(80);
      for (const o of Object.keys(HFH.SOON.tl)) { (document.querySelector(`[data-sopp="${o}"]`) || document.querySelectorAll('.tt')[['receive', 'power', 'quick', 'block'].indexOf(o)]).click(); await warte(60);
        for (const g of HFH.SOON.tl[o].filter(g => g.b > Math.max(g.a, ab))) { const von = Math.max(g.a, ab), dot = async k => { for (let i = 0; i < 40; i++) { const d = document.querySelector(`.cs-tl-dot[data-step="${k}"]`); if (d) { d.click(); await warte(25); return; } await warte(25); } out.bad.push(`${o} ${k} fehlt in der Achse`); }; await dot(von); a.runSim(); await warte(20); for (let i = 0; i < 500 && S.running; i++) await warte(20);
          const ids = [...Object.values(S.team.slots), S.team.libero, ...S.team.bench].filter(Boolean).map(q => +q.id); let soll = false;
          for (let k = von + 1; k <= g.b; k++) { await dot(k); soll = soll || HFH.DATA.collections.some(b => { const c = Object.keys(b.chars); return Math.max(...c.map(ord)) === k && c.some(id => ids.includes(+id)); }); out.n++; if (soll) out.neu++; if (!S.result || a.isStale() !== soll) out.bad.push(`${o} ${von}→${k} (${!S.result ? 'Ergebnis weg' : soll ? 'gilt noch' : 'veraltet'})`); } } }
      S.runs = alt; return out; });
    ok(weiter.n > 20 && !weiter.bad.length, `${weiter.n} Schritte im selben Abschnitt: Das Ergebnis gilt weiter, nur bei einem neuen Bond dieser Spieler (${weiter.neu}) steht „neu simulieren“ da${weiter.bad.length ? ': ' + weiter.bad.length + '× falsch, ' + weiter.bad.slice(0, 5).join(', ') : ''}`);
    const reg = await p.evaluate(async () => { const api = HFH.ccApi(), S = api.S; api.setNav('rules'); await new Promise(r => setTimeout(r, 50)); const b = document.querySelector('#rreset'); if (b) b.click(); const v = [!!b, S.cc.region]; api.setNav('lineup'); await new Promise(r => setTimeout(r, 50)); return v; });
    ok(reg[0] && reg[1] === 'glf', `„Standardwerte“ bei den Regeln lässt den Server der Ansicht stehen (${reg})`); ok(!p.errs.length, `keine Skriptfehler dabei${p.errs.length ? ': ' + p.errs[0] : ''}`); }
  { // eigenes Profil, „Bald in Global“ auf, Version umschalten, wieder auf und zu
    const q = await open('de'), st = () => q.evaluate(() => { const S = HFH.ccApi().S; return { prof: S.prof, reg: S.cc.region, offen: !!document.querySelector('.cs-up-intro'), team: S.teamName }; }), da = await st();
    await q.click('[data-ver="jp"]'); await q.waitForTimeout(500); const jp = await st(); await q.click('.pf-soon'); await q.waitForSelector('.cs-up-intro'); await q.waitForTimeout(300); const jp2 = await st(); await q.click('.pf-soon'); await q.waitForTimeout(500); const zu = await st();
    ok(da.reg === 'glf' && da.offen && jp2.reg === 'glf', `„Simulieren“ rechnet mit den Werten des künftigen Global (${da.reg}, ${jp2.reg})`);
    ok(!q.errs.length && jp.prof === 'mine' && jp.reg === 'jp' && !jp.offen && zu.prof === 'mine' && zu.reg === 'jp', `Wechsel auf JP schließt die Ansicht und zeigt das eigene Profil (${jp.prof}, ${jp.reg}; später ${zu.prof}, ${zu.reg})${q.errs.length ? ': ' + q.errs[0] : ''}`); await q.context().close(); }
  { // aus der offenen Ansicht: Team ins eigene Konto kopieren und neu laden; danach Inventar und Potential-Rechner öffnen, auch aus „Beste Teams“
    const q = await open('de'), st = () => q.evaluate(() => { const S = HFH.ccApi().S; return { prof: S.prof, reg: S.cc.region, offen: !!document.querySelector('.cs-up-intro'), n: S.profiles.mine.teams.length, name: S.teamName }; }), vor = await st();
    await q.evaluate(() => HFH.ccApi().setNav('io')); await q.click('#tsave'); await q.waitForTimeout(400); const da = await st();
    await q.reload({ waitUntil: 'load' }); await q.waitForFunction(() => window.HFH && HFH.ccApi && document.querySelector('.pf-soon')); await q.waitForTimeout(500); const neu = await st();
    ok(da.prof === 'mine' && da.reg === 'gl' && !da.offen && da.n === vor.n + 1 && neu.n === da.n && neu.name === da.name && neu.reg === 'gl', `Team aus der Ansicht kopiert: „${da.name}“ in „Mein Account“ mit ${da.n} Teams (${da.reg}), nach dem Neuladen ${neu.n} („${neu.name}“, ${neu.reg})`);
    const wo = []; for (const [von, auf] of [['Bald in Global', '.pf-soon'], ['Beste Teams', '[data-prof="best"]']]) for (const s of ['inv', 'rcalc']) { await q.evaluate(() => HFH.ccApi().setNav('lineup')); await q.click(auf); await q.waitForTimeout(400); await q.evaluate(s => HFH.ccApi().setNav(s), s); const v = await st(); if (v.prof !== 'mine' || v.offen) wo.push(`${s} aus ${von}: ${v.prof}`); }
    ok(!wo.length, `Inventar und Potential-Rechner zeigen immer das eigene Konto${wo.length ? ': ' + wo.join(', ') : ''}`);
    // mitten in einer Simulation der Ansicht: ihr Score gehört nicht unter das eigene Team
    await q.evaluate(() => { const a = HFH.ccApi(); a.setNav('lineup'); a.switchTeam(0); }); await q.click('.pf-soon'); await q.waitForTimeout(500);
    const lauf = await q.evaluate(async () => { const a = HFH.ccApi(), S = a.S, alt = S.runs; S.runs = 300; a.runSim(); await new Promise(r => setTimeout(r, 150)); const lief = S.running; a.setNav('inv'); for (let i = 0; i < 400 && S.running; i++) await new Promise(r => setTimeout(r, 50)); S.runs = alt; return { lief, prof: S.prof, name: S.teamName, res: S.result && S.result.teamName }; });
    ok(lauf.lief && lauf.prof === 'mine' && (!lauf.res || lauf.res === lauf.name), `eine laufende Simulation der Ansicht endet mit ihr (${lauf.res ? `Ergebnis von „${lauf.res}“` : 'kein fremdes Ergebnis'} unter „${lauf.name}“)`);
    // die Daten der Ansicht kommen erst nach dem Wechsel zum Inventar an (sie war beim letzten Mal an, die Seite lädt neu)
    await q.route('**/cc/data/soon_extra*', async r => { await new Promise(k => setTimeout(k, 1500)); await r.continue(); }); await q.evaluate(() => localStorage.setItem('hfhcc.soon', 'true')); await q.reload({ waitUntil: 'domcontentloaded' });
    await q.waitForFunction(() => window.HFH && HFH.ccApi && document.querySelector('.pf-soon')); const frueh = await q.evaluate(() => { HFH.ccApi().setNav('inv'); return !HFH.SOON_X; }); await q.waitForFunction(() => HFH.SOON_X || performance.now() > 4000); await q.waitForTimeout(400);
    const spaet = await st(); ok(frueh && spaet.prof === 'mine' && spaet.reg === 'gl' && !spaet.offen, `lädt die Ansicht noch, startet sie nicht unter dem Inventar (${spaet.prof}, ${spaet.reg})`);
    ok(!q.errs.length, `keine Skriptfehler dabei${q.errs.length ? ': ' + q.errs[0] : ''}`); await q.context().close(); }
  { // von außen ins eigene Konto geschrieben, während die Ansicht offen ist: Alles bleibt, auch nach dem Schließen und Neuladen
    const q = await open('de'), auf = async () => { await q.evaluate(() => HFH.ccApi().setNav('lineup')); await q.waitForSelector('.cs-up-intro, .pf-soon'); await q.evaluate(() => { if (!document.querySelector('.cs-up-intro')) document.querySelector('.pf-soon').click(); }); await q.waitForSelector('.cs-up-intro'); await q.waitForTimeout(300); };
    const neu = async () => { await q.evaluate(() => { const a = HFH.ccApi(); if (HFH.soonOff) HFH.soonOff(); a.save(); }); await q.reload({ waitUntil: 'load' }); await q.waitForFunction(() => window.HFH && HFH.ccApi && document.querySelector('.pf-soon')); await q.waitForTimeout(500); };
    // das Konto, so wie der Client es liefert: Spieler, Sammlungs- und Team-Bonds, Cheers, Coaches
    const soll = await q.evaluate(() => { const a = HFH.ccApi(), D = a.D(), ids = Object.keys(a.S.profiles.best.roster).map(Number).slice(0, 6), coll = D.collections[3].id, bond = Object.keys(D.bondById)[5], co = D.coaches[2].id;
      const da = !!document.querySelector('.cs-up-intro') && a.S.prof === 'best', okay = a.scanImport({ hfhscan: 1, src: 'mitschnitt', players: ids.map(id => ({ id, lv: 61, stars: 5 })), collections: { [coll]: 4 }, bonds: { [bond]: 3 }, coaches: [{ id: co, lv: 3, level: 9, pas: [] }], cheers: { list: [{ id: HFH.cheerDefault().list[1].id, stars: 4 }] } });
      return { da, okay, ids, coll, bond, co, cheer: HFH.cheerDefault().list[1].id }; });
    await neu(); const ist = await q.evaluate(w => { const S = HFH.ccApi().S, pr = S.profiles.mine, c = pr.cheer.list.find(x => x.id === w.cheer); return { spieler: w.ids.every(id => pr.roster[id] && pr.roster[id].lv === 61), sammlung: (pr.coll.lv || {})[w.coll] === 4, bond: (pr.bstar || {})[w.bond] === 3, coach: pr.coaches.length === 1 && pr.coaches[0].id === w.co && pr.coaches[0].level === 9, cheer: !!c && c.own && c.stars === 4 && pr.cheer.list.filter(x => x.own).length === 1, seite: S.prof === 'mine' && S.coll === pr.coll && S.bstar === pr.bstar }; }, soll);
    ok(soll.da && soll.okay && Object.values(ist).every(Boolean), `Konto aus dem Client bei offener Ansicht: nach dem Neuladen ist alles da${Object.keys(ist).filter(k => !ist[k]).map(k => ', es fehlt: ' + k).join('')}`);
    // „Meine Karten“ im Hub markiert, dann zurück in den Simulator
    await auf(); const karten = await q.evaluate(async () => { const ids = HFH.DATA.characters ? HFH.DATA.characters.slice(-3).map(c => c.id) : Object.keys(HFH.DATA.charById).slice(-3).map(Number); localStorage.setItem('hfh:own', JSON.stringify({ chars: ids })); window.dispatchEvent(new Event('focus')); await new Promise(r => setTimeout(r, 100)); return ids; });
    await q.reload({ waitUntil: 'load' }); await q.waitForFunction(() => window.HFH && HFH.ccApi && document.querySelector('.pf-soon')); await q.waitForTimeout(600);
    const own = await q.evaluate(() => { const A = HFH.ccApi(); return [...A.ownIds(A.S.profiles.mine)]; }); ok(karten.every(id => own.includes(id)), `„Meine Karten“ bei offener Ansicht geändert: nach dem Neuladen zählen die ${karten.length} (${own.length} insgesamt)`);
    // Account wechseln, während sie offen ist: Beide Accounts behalten ihre eigenen Teams und Charaktere
    const acc = () => q.evaluate(() => { const S = HFH.ccApi().S, A = S.accounts, von = (id, pr) => [id, pr.teams.map(t => t.name).join('+'), Object.keys(pr.roster || {}).length]; return A.list.map(x => von(x.id, x.id === A.cur ? S.profiles.mine : A.data[x.id])); });
    await q.evaluate(() => { const a = HFH.ccApi(), S = a.S; if (HFH.soonOff) HFH.soonOff(); if (S.prof !== 'mine') a.switchProfile('mine'); S.teams[S.cur].name = S.teamName = 'Haupt'; a.save(); S.accounts.list.push({ id: 'zwei', name: 'Zwei' }); const pr = a.newAccountProfile(); pr.teams[0].name = 'Zweites'; S.accounts.data.zwei = pr; a.saveAccounts(); });
    const vor = await acc(); await auf(); const ging = await q.evaluate(() => HFH.ccApi().switchAccount('zwei')); await neu(); const nach = await acc();
    ok(ging && JSON.stringify(vor) === JSON.stringify(nach), `Account gewechselt bei offener Ansicht: jeder behält seine Teams (${nach.map(x => x.join(' ')).join(' | ')}${JSON.stringify(vor) === JSON.stringify(nach) ? '' : ', vorher ' + vor.map(x => x.join(' ')).join(' | ')})`);
    ok(!q.errs.length, `keine Skriptfehler dabei${q.errs.length ? ': ' + q.errs[0] : ''}`); await q.context().close(); }
  { // die Ansicht war beim letzten Mal an, ihre Teile laden langsam: Ein geteiltes Team bleibt vorn, und „Lädt …“ geht mit der Ansicht weg
    const q = await open('de'); await q.route('**/cc/data/{soon,why,fit}*', async r => { await new Promise(k => setTimeout(k, 1500)); await r.continue(); });
    const team = await q.evaluate(() => { const a = HFH.ccApi(), t = a.clone(a.S.profiles.best.teams[0].team); return JSON.stringify({ app: 'cc', name: 'Vom Freund', team: t }); });
    await q.route('**/api/share/abcdefg', r => r.fulfill({ contentType: 'application/json', body: team }));
    const neu = async wunsch => { await q.evaluate(w => { localStorage.setItem('hfhcc.soon', 'true'); if (w) sessionStorage.setItem('hfh:share:want', 'abcdefg|' + Date.now()); }, wunsch); await q.reload({ waitUntil: 'domcontentloaded' }); await q.waitForFunction(() => window.HFH && HFH.ccApi && HFH.ccApi() && document.querySelector('.pf-soon')); };
    const st = () => q.evaluate(() => { const S = HFH.ccApi().S; return { prof: S.prof, name: S.teamName, offen: !!document.querySelector('.cs-up-intro'), laedt: !!document.querySelector('.hfh-lzw') }; });
    await neu(true); await q.waitForFunction(() => HFH.ccApi().S.teams.some(t => t.name === 'Vom Freund'), null, { timeout: 15000 }); await q.waitForFunction(() => HFH.SOON && HFH.SOON_WHY || performance.now() > 9000); await q.waitForTimeout(700); const teilt = await st();
    ok(teilt.prof === 'mine' && teilt.name === 'Vom Freund' && !teilt.offen && !teilt.laedt, `geteiltes Team, während die Ansicht noch lädt: „${teilt.name}“ bleibt vorn (${teilt.prof}${teilt.laedt ? ', „Lädt …“ liegt noch darüber' : ''})`);
    await neu(false); await q.waitForSelector('.hfh-lzw', { timeout: 8000 }); await q.evaluate(() => HFH.ccApi().setNav('inv')); await q.waitForTimeout(150); const inv = await st(); await q.waitForFunction(() => HFH.SOON && HFH.SOON_WHY || performance.now() > 9000); await q.waitForTimeout(500); const danach = await st();
    ok(!inv.laedt && !danach.laedt && inv.prof === 'mine' && !danach.offen, `beim Wechsel zum Inventar geht „Lädt …“ sofort weg${inv.laedt ? ' (es liegt noch darüber)' : ''}`);
    ok(!q.errs.length, `keine Skriptfehler dabei${q.errs.length ? ': ' + q.errs[0] : ''}`); await q.context().close(); }
  // Global rückt weiter: auf Kuroo (School Flag), dann auf Bokuto (School Festival). Beides darf nichts Unsinniges ergeben, „mindestens“ gilt nur gegen das gründlich gesuchte Team
  for (const id of [6001, 5505]) {
    const q = await open('de', ORDER.slice(ORDER.indexOf(STAND) + 1, ORDER.indexOf(id) + 1), '2026-12-24'), v = await q.at('receive', 40), n = await q.evaluate(id => ({ last: HFH.GLOBAL_LAST === id, g: HFH.SOON.tl.receive.find(g => g.a <= HFH.SP_ORDER.indexOf(id) && HFH.SP_ORDER.indexOf(id) <= g.b) }), id), all = v.sc + v.notes + v.cards.join() + v.rows.join();
    // A matched search can also show a larger gain when both teams came from the shorter search.
    const future = D.alle.receive.filter(g => g.a > n.g.b), fair = Object.entries(D.fair?.receive || {});
    const at = k => fair.reduce((value, [i, x]) => +i <= k ? x : value, 1);
    const labels = future.map(g => {
      const gain = (g.sc / n.g.sc - 1) * 100, matched = (at(g.a) / at(n.g.a) - 1) * 100;
      return !!(g.q && !n.g.q) || matched >= Math.max(1, gain + 1);
    });
    ok(n.last && v.real && v.team === 7 && !/NaN|undefined|Infinity/.test(all) && labels.length === v.rows.length &&
      labels.every((wanted, i) => /mindestens/.test(v.rows[i]) === wanted) && !q.errs.length, `Global bis ${id}: ${v.sc.split('\n').slice(-4).join(' · ')}; Liste: ${v.rows.map(r => r.split('\n')[0]).join(' | ')}`); await q.context().close(); }
  // Global hält sich nicht immer an die Reihenfolge von Japan (Kageyama (Jazz) kam vor Hinata (Jazz)): Wer überholt wurde, zählt weiter als kommend, im Knopf, in der Liste und im Zeitverlauf
  { const [erst, , dritt] = ORDER.slice(ORDER.indexOf(STAND) + 1), q = await open('de', [dritt], '2026-12-24'), rest = ORDER.length - ORDER.indexOf(STAND) - 2, lies = async id => { const k = ORDER.indexOf(id); await q.click(`.cs-tl-dot[data-step="${k}"]`); await q.waitForSelector(`.cs-tl-dot.on[data-step="${k}"]`);
      return q.evaluate(k => [document.querySelector('.cs-tl-cur .cs-up-tag').innerText, document.querySelector(`.cs-tl-dot[data-step="${k}"]`).classList.contains('fut')], k); };
    const n = await q.evaluate(() => [HFH.GLOBAL_LAST, +document.querySelector('.pf-soon i').textContent, document.querySelectorAll('.cs-up-list .cs-up-c').length, [...document.querySelectorAll('.cs-up-list .cs-up-c')].slice(0, 2).map(c => c.querySelector('.cs-up-k').textContent + ' ' + c.querySelector('.cs-up-nm b').textContent)]), a = await lies(erst), d = await lies(dritt), h = await lies(STAND), g = await q.evaluate(() => [...document.querySelectorAll('.cs-up-list .cs-up-c')].slice(0, 2).map(c => c.innerText).join(' ')), name = await q.evaluate(ids => ids.map(id => HFH.isGlobal(id)), [erst, dritt]);
    ok(n[0] === dritt && !name[0] && name[1] && n[1] === rest && n[2] === rest && /als Nächstes/.test(n[3][0]) && a[0] === 'kommt als Nächstes' && a[1] && d[0] === 'Global ist hier' && !d[1] && h[0] === 'schon in Global' && !/\+0,0 %/.test(g) && !q.errs.length, `eine Karte überholt zwei andere: ${n[1]} kommende im Knopf, ${n[2]} in der Liste (${n[3].join(', ')}), im Zeitverlauf steht beim Überholten „${a[0]}“${q.errs.length ? ' ' + q.errs[0] : ''}`); await q.context().close(); }
  // Nur im Test trägt ein Spieler Daichis noch fehlende Memory. Alle Spieler selbst sind verfügbar.
  { const q = await open('de', [5304, 5305, 5306, 6001, 5505], '2026-12-24', true); await q.at('block', 38); const [alle, ab] = await q.evaluate(() => { const g = HFH.SOON.tl.block.find(g => g.a === 38); return [[...g.s, ...g.e, g.li, ...(g.x || [])].filter(Boolean).every(id => HFH.isGlobal(id)), [...document.querySelectorAll('.cs-up-soon .cs-up-from')].map(x => x.innerText.replace(/\s+/g, ' '))]; });
    ok(alle && ab.some(x => /Sawamura|Daichi/.test(x)) && !q.errs.length, `ein Team, dem nur noch eine Memory fehlt, steht weiter in der Liste (${ab.join(' | ')})${q.errs.length ? ' ' + q.errs[0] : ''}`);
    // Quick kann Global dann schon bauen. Kuroo (School Flag) fehlt dort aber noch, also zählt der Sammlungs-Bond nicht, den Kenma (Term-End) mit ihm hat
    await q.context().close(); }
  { const q = await open('de', [5304, 5305, 5306], '2026-12-24');
    await q.at('quick', 35); await q.evaluate(() => { const api = HFH.ccApi(), S = api.S, wer = [...Object.entries(S.team.slots).map(([i, x]) => ['slot', +i, x]), ...S.team.bench.map((x, i) => ['bench', i, x])].find(x => x[2] && x[2].id === 5801); S.sel = { kind: wer[0], idx: wer[1] }; S.modal = true; S.picking = false; api.renderAll(); });
    await q.waitForSelector('#pColl .crow', { state: 'attached' }); const [wo, stufe, zeile] = await q.evaluate(() => [document.querySelector('.cs-tl-cur .cs-up-tag').innerText, HFH.ccApi().simTeam().collLvs[1253], document.querySelectorAll('#pColl .crow')[HFH.collOf(5801).findIndex(x => x.b.id === 1253)].textContent.replace(/\s+/g, ' ')]);
    ok(wo === 'Global ist hier' && stufe === 0 && /kommt erst später: [^:]*Kuroo/.test(zeile), `bei „${wo}“ zählt kein Sammlungs-Bond mit einer Karte, die Global noch fehlt (${zeile.slice(0, 90)})`); await q.context().close(); }
  // Kommt Bokuto (School Festival) vor Kuroo (School Flag), kann Global Bokutos Team gegen Receive schon bauen: Es ist das von heute, der Zugewinn der nächsten Teams zählt ab ihm,
  // und bei Kuroo steht kein „neues bestes Team“ mehr, sein eigenes ist schwächer
  { const q = await open('de', [5304, 5305, 5306, 6002, 5505], '2026-12-24'), v = await q.at('receive', 38), [wo, dann] = await q.evaluate(() => { const l = HFH.SOON.tl.receive; return [document.querySelector('.cs-tl-cur .cs-up-tag').innerText, l.filter(g => g.a > 38).map(g => (g.sc / l.find(g => g.a === 38).sc - 1) * 100)]; }), zahl = v.rows.map(r => +(/([+−]\d+(?:,\d+)?) %/.exec(r) || [0, 'NaN'])[1].replace(',', '.'));
    ok(wo === 'Global ist hier' && v.rows.length === dann.length && zahl.every((z, i) => Math.abs(z - dann[i]) < 0.06) && !q.errs.length, `Bokuto (School Festival) kommt vor Kuroo: „${wo}“ bei ihm, die nächsten Teams bringen ${zahl.map(z => '+' + z).join(', ')} % dazu${q.errs.length ? ' ' + q.errs[0] : ''}`);
    ok(/KUROO/.test(v.cards[0]) && !/möglich|−/.test(v.cards[0]), `Kuroo steht als Nächster da, ohne „neues bestes Team“: ${v.cards[0].split('\n').slice(-1)}`);
    // Der Punkt von Kuroo selbst: Dort steht er auf dem Feld, also zählen seine Sammlungs-Bonds wie sonst
    await q.evaluate(k => document.querySelector(`.cs-tl-dot[data-step="${k}"]`).click(), ORDER.indexOf(6001)); await q.waitForFunction(() => /KUROO/.test(document.querySelector('.cs-tl-cur b').innerText));
    const [auf, bond] = await q.evaluate(() => { const t = HFH.ccApi().simTeam(); const r = [JSON.stringify(t).includes('6001'), [1252, 1253].map(b => t.collLvs[b])]; document.querySelector('.cs-tl-now').click(); return r; }); ok(auf && !bond.includes(0), `bei Kuroo selbst zählen seine Sammlungs-Bonds mit Yaku und Kenma (${bond.map(x => x == null ? 'voll' : x).join(' und ')})`);
    const reihe = []; for (const o of ['receive', 'power', 'quick', 'block']) { reihe.push(await q.evaluate(async o => { (document.querySelector(`[data-sopp="${o}"]`) || document.querySelectorAll('.tabs [role=tab], .tt')[['receive', 'power', 'quick', 'block'].indexOf(o)]).click(); await new Promise(r => setTimeout(r, 120)); for (let i = 0; i < 200 && !document.querySelector('.cs-tl-cur .cs-up-tag'); i++) await new Promise(r => setTimeout(r, 50)); const t = s => [...document.querySelectorAll(s)], nr = x => x.replace(/[()]/g, '').trim();
      return [o, document.querySelector('.cs-tl-cur .cs-up-tag').innerText, [...new Set(t('.cs-up-soon .cs-up-from').map(x => nr(x.lastElementChild.textContent)))].sort().join(), t('.cs-up-list .cs-up-c').filter(c => /wird möglich/.test(c.innerText)).map(c => nr(c.querySelector('.cs-up-k').textContent)).sort().join()]; }, o)); }
    ok(reihe.every(r => r[1] === 'Global ist hier'), `beim Wechsel der Woche geht „Global ist hier“ mit (${reihe.map(r => r[1]).join(', ')})`);
    ok(reihe.every(r => r[2] && r[2] === r[3]), `„Die Nächsten“ nennt ein neues bestes Team bei genau denen, ab denen es in der Liste möglich ist (${reihe.map(r => `${r[0]}: ${r[2]} und ${r[3]}`).join('; ')})`); await q.context().close(); }
  await b.close(); server.close(); console.log(fail ? `${fail} Fehler` : 'alles in Ordnung'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
