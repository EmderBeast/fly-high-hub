#!/usr/bin/env node
/* Teamsuche aus den eigenen Karten (me/finder*.js, 24.12.2026). node tools/me/finder-test.cjs [hub-root]   (der Browser-Teil braucht playwright)
   - Rechenkern: jeder Nachbar eines Teams ist ein erlaubtes Team, Klettern macht das geschätzte Team nie schlechter, gleiche Startwerte geben dasselbe Ergebnis
   - Kein Spieler steht zweimal im Team, auch nicht in zwei Fassungen (Aone und Aone BB). Das erlaubt das Spiel nicht
   - Das Team steht nur aus eigenen Karten, und jede Karte hat Potentials und eine Memory ihrer Position
   - Im Browser: suchen, Ergebnis lesen, im CC-Simulator öffnen. Dort steht dieselbe Zahl wie in der Suche (gleiche Startwerte), der Boss stimmt
   - Doppelter Wechsel auf einem Platz, Punktmacher (Tanaka) und Abgeben des ersten Ballwechsels kommen genauso im Simulator an
   Wie das Paket me/finder-modell.js entsteht: tools/me/finder/LIESMICH.md */
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), vm = require('vm');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), F = require(path.join(ROOT, 'me/finder-kern.js')), M = require(path.join(ROOT, 'me/finder-modell.js')), R = require(path.join(ROOT, 'tools/reso/lib.cjs'));
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t); };
const g = {}; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'me/data.js'), 'utf8'), { window: g }); const cards = g.HFHME.cards;
const { HFH, D } = R.loadCC(), K = F.tabelle(cards, M.ids), O = F.plan(M.ids.length), B = F.bauer({ HFH, D }, M);
// Ein gewöhnliches Konto: vier SP, jede dritte UR, jede zweite SSR, alle SR und R aus Global
const TANAKA = 1105, KONTO = [...new Set([5601, 5503, 5205, 5303, TANAKA].concat(...[['UR', 3], ['SSR', 2], ['SR', 1], ['R', 1]].map(([r, jede]) => M.ids.filter(id => cards[id][1] === r && HFH.isGlobal(id)).filter((id, i) => i % jede === 0))))];
const eigene = KONTO.map(id => K.ix.get(id)), lv = new Uint8Array(M.ids.length).fill(2), W = F.gewichte(M, 'gl'), A = F.kader(K, eigene, M.bank.map(id => K.ix.get(id)), M.haupt.gl), AT = Object.assign({}, A, { T: true });
const figur = i => D.charById[M.ids[i]].name.replace(/\s*\(.*\)\s*$/, '').trim();   // wie baseName() in cc/index.html
const erlaubt = (x, neu = -1) => { const alle = [...new Set([...x.s, ...x.e])].concat(x.x, x.z.slice(1, 2)), subs = x.s.filter((a, k) => a !== x.e[k]).length + (x.z.length ? 1 : 0);
  // Zwischenspieler nur auf einem Platz mit Wechsel, und er bleibt mindestens einen Ballwechsel. Punktmacher nur, wenn Tanaka oder Daichi spielt
  if (x.z.length && (x.s[x.z[0]] === x.e[x.z[0]] || x.z[2] <= x.r[x.z[0]] || x.z[2] > 4)) return false; if (x.f && F.macher(K, x) < 0) return false;
  if (new Set([...alle, x.li].map(figur)).size !== alle.length + 1 || F.doppelt(K, x)) return false;
  return new Set(x.s).size === 6 && new Set(x.e).size === 6 && new Set(alle).size === alle.length && alle.length === 6 + subs + x.x.length && subs <= 4 && subs + x.x.length <= 6 && x.e.includes(x.m) && x.s.includes(x.m) && K.pos[x.li] === 4 && alle.every(i => K.pos[i] !== 4) && [...alle, x.li].every(i => eigene.includes(i) || i === neu) && K.pos[x.m] < 3; };

const gut = x => erlaubt(x.f && F.macher(K, x) < 0 ? Object.assign(F.kopie(x), { f: 0 }) : x);   // geht der Punktmacher, streicht erst das Rennen die Angabe

(async () => {
  // ---- Rechenkern
  const m = [...A.M][0], start = F.anfang(K, A, m, 0, F.zufall(3)); let n = 0, falsch = 0, trick = 0, mit = 0;
  const auf = F.klettern(K, O, W, start, lv, A); for (const x of [start, auf.x]) { F.nachbarn(x, A, y => { n++; if (!gut(y)) falsch++; if (y.a) trick++; }); F.nachbarn(x, AT, y => { if (!gut(y)) falsch++; if (y.a) mit++; }); }
  ok(n > 1000 && !falsch && !trick && mit === 4, `${n} Nachbarn, alle erlaubt (${falsch} falsch), Abgeben des ersten Ballwechsels nur, wenn er erlaubt ist (${trick}, ${mit})`);
  ok(auf.v >= F.schaetze(K, O, W, start, lv) && erlaubt(auf.x), 'Klettern macht das Team nie schlechter');
  const noch = F.klettern(K, O, W, F.anfang(K, A, m, 0, F.zufall(3)), lv, A); ok(F.schluessel(noch.x) === F.schluessel(auf.x), 'gleicher Startwert, gleiches Team');
  ok(M.ids.every((a, i) => M.ids.every((c, j) => (figur(i) === figur(j)) === (K.fig[i] === K.fig[j]))), 'Der Rechenkern kennt dieselben Figuren wie der CC-Simulator');
  // Konten mit vielen Fassungen derselben Spieler (alle Karten der Region), und knappe: Vorlagen, eigene Vorschläge und deren Nachbarn sind erlaubte Teams
  for (const [reg, own] of [['gl', M.ids.filter(id => HFH.isGlobal(id))], ['jp', M.ids], ['gl', KONTO.filter((id, i) => i % 2)]]) {
    const L = own.map(id => K.ix.get(id)), a = F.kader(K, L, M.bank.map(id => K.ix.get(id)), M.haupt[reg], true), w = F.gewichte(M, reg), q = new Set(eigene); let z = 0, f = 0; L.forEach(i => eigene.includes(i) || eigene.push(i));
    for (let b = 0; b < 4; b++) { const T = F.vorlagen(K, O, w, M, reg, b, lv, a, 24).map(c => c.x); [...a.M].slice(0, 6).forEach((m, i) => T.push(F.klettern(K, O, w, F.anfang(K, a, m, b, F.zufall(b * 9 + i)), lv, a, 12).x));
      for (const x of T) { z++; if (!gut(x)) f++; F.nachbarn(x, a, y => { z++; if (!gut(y)) f++; }); if (z > 30000 * (b + 1)) break; } }
    eigene.length = q.size; ok(z > 5000 && !f, `${z} Teams aus ${own.length} Karten (${reg === 'gl' ? 'Global' : 'Japan'}): kein Spieler doppelt, alle erlaubt (${f} falsch)`);
  }
  const helfer = b => ({ klettern: async L => L.map(j => F.klettern(K, O, W, F.anfang(K, A, j.m, b, F.zufall(j.seed)), lv, A)), umfeld: async (x, z) => F.umfeld(K, O, W, x, lv, A, z), vorlagen: async z => F.vorlagen(K, O, W, M, 'gl', b, lv, A, z),
    spielen: async L => L.map(j => B.spielen('gl', B.team('gl', j.x, i => F.STUFEN[lv[i]]), b, j.von, j.n)) });
  const r = await F.rennen({ K, O, W, lv, A, b: 1, helfer: helfer(1), matches: 400, starts: 2, angreifer: 6 }); const zufall = []; for (let i = 0; i < 12; i++) { const x = F.anfang(K, A, [...A.M][i % A.M.size], 1, F.zufall(i)); zufall.push(...B.spielen('gl', B.team('gl', x, i => F.STUFEN[lv[i]]), 1, 0, 2)); }
  const mz = zufall.reduce((a, v) => a + v, 0) / zufall.length; ok(erlaubt(r.x) && r.n >= 60 && r.punkte > 2 * mz, `Rennen: ${(r.punkte / 1e6).toFixed(1)} Mio. aus ${r.n} frischen Matches, zufällige Teams ${(mz / 1e6).toFixed(1)} Mio.`);
  // Das Team, das die Seite schon kennt: Es spielt von Anfang an und bis zum Schluss mit, auch wenn das Modell gar nichts davon hält
  const bekannt = F.anfang(K, A, [...A.M][3], 1, F.zufall(5)), kb = F.schluessel(bekannt), hold = Object.assign({}, helfer(1), { spielen: async L => L.map(j => Array.from({ length: j.n }, (_, i) => (F.schluessel(j.x) === kb ? 3e8 : 1e8) + i % 3)) });
  const rb = await F.rennen({ K, O, W, lv, A, b: 1, helfer: hold, dazu: [bekannt], matches: 400, starts: 5, angreifer: 10 }); ok(F.schluessel(rb.x) === kb && rb.dazu === rb.punkte, 'Das Ergebnis ist nie schwächer als das Team aus der Liste');
  const zusp = eigene.find(i => K.pos[i] === 3), mitZ = F.kopie(bekannt), kz = mitZ.e.findIndex((i, k) => i === mitZ.s[k] && K.pos[i] === 3); mitZ.m = kz < 0 ? zusp : mitZ.e[kz]; if (kz < 0) mitZ.s[0] = mitZ.e[0] = zusp;
  ok(!M.haupt.gl[M.ids[mitZ.m]] && B.spielen('gl', B.team('gl', mitZ, i => F.STUFEN[lv[i]]), 1, 0, 2).every(v => v > 0), 'Hauptangreifer aus der Liste, den die Suche nicht kennt: Das Team spielt trotzdem mit');
  const sk = (id, n) => Object.values(B.skills(id, n)).join('/'), R1 = M.ids.find(id => cards[id][1] === 'R'); ok(sk(5503, 9) === '2/1/1/5' && sk(5503, 14) === '3/3/3/5' && sk(R1, 9) === '2/2/2/3' && sk(R1, 7) === '2/1/1/3', 'Skill-Stufen aus der Summe: eine volle R-Karte hat 2/2/2/3');
  const t = B.team('gl', r.x, i => F.STUFEN[lv[i]]), leute = [...Object.values(t.slots), ...t.bench, t.libero];
  ok(leute.every(p => p.pot && p.memory && D.memById[p.memory.id].pos === HFH.DATA.charById[p.id].pos), 'jeder Spieler hat Potentials und eine Memory seiner Position');
  const meins = { id: 5503, lv: 71, skill: { S1: 2, S2: 1, S3: 1, S4: 3 }, memory: null, pot: null }, t2 = B.team('gl', Object.assign(F.kopie(auf.x), {}), i => M.ids[i] === 5503 ? meins : 4), drin = [...Object.values(t2.slots), ...t2.bench].find(p => p.id === 5503);
  ok(!drin || (drin.lv === 71 && !drin.pot && !drin.memory), 'eigene Werte gehen vor der Standard-Ausrüstung');
  // Doppelter Wechsel: Der Startspieler geht für Tanaka, Tanaka zwei Ballwechsel später für die Karte, die bleibt. Tanaka macht den ersten Punkt
  const tan = K.ix.get(TANAKA), WS = eigene.filter(i => K.pos[i] === 0 && i !== tan && !r.x.s.includes(i) && !r.x.e.includes(i) && !r.x.x.includes(i)), dop = F.kopie(r.x), platz = [0, 1, 2, 3, 4, 5].find(k => dop.e[k] !== dop.m);
  dop.x = []; dop.s = dop.e.map((i, k) => k === platz ? WS[0] : i === tan ? WS[1] : i); dop.e = dop.s.map((i, k) => k === platz ? WS[2] : i); dop.r = [1, 1, 1, 1, 1, 1]; dop.z = [platz, tan, 3]; dop.f = 1;
  dop.a = 1; const zurueck = F.drehe(dop); ok(zurueck.a === 0 && zurueck.s[0] === dop.s[1] && zurueck.s[5] === dop.s[0] && F.schluessel(F.drehe(zurueck)) === F.schluessel(dop), 'Abgeben des ersten Ballwechsels: Wer auf Platz 2 beginnt, steht ohne ihn auf Platz 1');
  const td = B.team('gl', dop, i => F.STUFEN[lv[i]]), id = i => M.ids[i];
  ok(erlaubt(dop) && JSON.stringify(td.subs.map(u => [u.afterRally, u.out, u.in])) === JSON.stringify([[1, id(WS[0]), TANAKA], [3, TANAKA, id(WS[2])]]) && td.finisher === TANAKA && td.finishPoint === 1 && td.concedeFirst === true && !t.concedeFirst && [TANAKA, id(WS[2])].every(i => td.bench.some(p => p.id === i)), 'doppelter Wechsel, Punktmacher und Abgeben des ersten Ballwechsels stehen richtig im Team');
  const to = B.team('gl', Object.assign(F.kopie(dop), { o: 1 }), () => 14); ok(to.attackRest === null && !to.opening.length && td.attackRest && F.kopie({ ...dop, o: 1 }).o === 1 && !('o' in F.kopie(dop)) && F.schluessel({ ...dop, o: 1 }) !== F.schluessel(dop), 'Das Spiel wählt den Angreifer: kein fester im Team, und die Kopie behält es');
  // jede Karte beider Regionen hat Ausrüstung, jeder mögliche Hauptangreifer drei Angaben je Boss
  ok(['gl', 'jp'].every(reg => M.ids.every((id, i) => M.aus[reg][i] && (M.aus[reg][i].B || K.pos[i] === 4))) && Object.values(M.haupt.gl).every(h => h.length === 4 && h.every(v => v.length && v.every(f => M.pots[f[0]]))), 'Paket ist vollständig');

  // ---- im Browser
  let pw; try { pw = require('playwright'); } catch (e) { console.log('Browser-Teil übersprungen (playwright fehlt)'); process.exit(bad ? 1 : 0); }
  const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
  const srv = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
    // Die Seite ist schon länger offen: me/data.js nennt noch eine Fassung vor den neuen Regeln, die Worker holen den Rechenkern von heute
    if (p === '/me/data.js') return s.end(fs.readFileSync(f, 'utf8').replace(/"sim":"[\d.]+"/, '"sim":"4.63.300"')); fs.createReadStream(f).pipe(s); });
  await new Promise(d => srv.listen(0, '127.0.0.1', d)); const BASE = `http://127.0.0.1:${srv.address().port}`, b = await pw.chromium.launch(), fehler = [];
  const c = await b.newContext({ viewport: { width: 1280, height: 800 }, locale: 'de-DE', serviceWorkers: 'block' }); await c.route(u => u.hostname !== '127.0.0.1' && /^https?:/.test(u.protocol), r => r.abort());
  await c.addInitScript(o => { if (!sessionStorage.once) { sessionStorage.once = 1; localStorage.setItem('hfh:lang', 'de'); localStorage.setItem('hfh:own', JSON.stringify({ v: 1, t: 1, chars: o })); localStorage.setItem('hfh:own:push', '{"t":1}'); localStorage.setItem('hfhme:finder', '{"v":1,"trick":false}'); } }, KONTO);
  const p = await c.newPage(); p.on('pageerror', e => fehler.push(e.message)); await p.goto(BASE + '/index.html#me/for-you');
  const rahmen = async re => { for (let i = 0; i < 400; i++) { const f = p.frames().find(f => re.test(f.url())); if (f) return f; await p.waitForTimeout(50); } throw new Error('kein Rahmen ' + re); };
  const me = await rahmen(/\/me\//); await me.waitForSelector('#finder [data-fgo]'); await me.evaluate(() => { HFHMeFinder.probe = { matches: 320 }; });
  // Abbrechen, während die Skripte noch laden: Es startet kein Worker, und nichts wird gespeichert
  let frei; const halt = new Promise(d => { frei = d; }); await c.route(/finder-modell\.js/, async r => { await halt; await r.continue(); }); let arbeiter = 0; p.on('worker', () => arbeiter++);
  await me.click('#finder [data-fgo]'); await me.waitForSelector('#finder [data-fstop="2"]'); await me.click('#finder [data-fstop="2"]'); await me.waitForSelector('#finder [data-fgo]'); frei(); await me.waitForFunction(() => window.HFHFinderModell); await p.waitForTimeout(700);
  ok(arbeiter === 0 && !(await me.evaluate(() => JSON.parse(localStorage.getItem('hfhme:finder')).gl)), 'Abbrechen beim Laden: Die Suche läuft nicht heimlich weiter');
  await p.evaluate(() => { const w = window.HFHWin; window.gezaehlt = []; window.HFHWin = (n, ...a) => { gezaehlt.push(n); return w(n, ...a); }; });
  await me.click('#ccBest [data-boss=\"b\"]'); await me.click('#finder [data-fgo]'); await me.waitForSelector('#finder [data-fstop]'); await me.waitForSelector('#finder [data-fcc]', { timeout: 150000 });
  const erg = await me.evaluate(() => JSON.parse(localStorage.getItem('hfhme:finder')).gl.b), feld = await me.locator('#finder .ffeld .fz').count(), text = await me.locator('#finder').innerText();
  ok(erg.x.b === 'block' && feld === 6 && /Hauptangreifer/i.test(text) && [...erg.x.s, ...erg.x.e, erg.x.li, ...erg.x.x].every(id => KONTO.includes(id)), `Suche im Browser: ${(erg.punkte / 1e6).toFixed(1)} Mio. gegen Block, nur eigene Karten ` + JSON.stringify([feld, erg.x]));
  ok(await p.evaluate(() => gezaehlt.filter(n => n === 'me/finder').length) === 1, 'das Ergebnis wird einmal gezählt');
  // Vergleich mit dem Team aus der Liste (dieselben Werte), und das gefundene steht jetzt darüber. Bei einem anderen Boss steht wieder die Liste oben
  const lage = () => me.evaluate(() => ({ oben: !!(document.querySelector('#finder').compareDocumentPosition(document.querySelector('#ccBest')) & 4), pri: [...document.querySelectorAll('#finder .btn.pri, #ccBest .btn.pri')].length, vgl: (document.querySelector('#finder .fvgl') || {}).textContent || '', b: document.querySelectorAll('#finder').length }));
  const l1 = await lage(); await me.click('#ccBest [data-boss="r"]'); const l2 = await lage(); await me.click('#ccBest [data-boss="b"]'); const l3 = await lage(); await me.click('#finder [data-fgeg="receive"]'); const l4 = await lage(); await me.click('#ccBest [data-boss="b"]');
  ok(typeof erg.liste === 'number' && /Team aus der Liste/.test(l1.vgl) && l1.oben && l1.pri === 1 && !l2.oben && !l2.vgl && l2.pri === 1 && l3.oben && l3.vgl === l1.vgl && !l4.oben && l4.pri === 1, `gefunden steht es über der Liste, mit Vergleich, und es gibt eine Hauptaktion: ${l1.vgl} ` + JSON.stringify([l1.pri, l2.pri, l3.pri]));
  const stand = await me.waitForFunction(() => { const q = document.querySelector('#finder .ttd-sum'); return q && /\d/.test(q.textContent) ? q.textContent : false; }, null, { timeout: 20000 }).then(h => h.jsonValue(), () => ''); ok(/\d+ von \d+ Effekten bestätigt/.test(stand), 'Im Spiel getestet: ' + stand);
  // „Welche neue Karte bringt hier am meisten?“: nur SP und UR, die fehlen, jede steht in ihrem Team, und mit denselben Startwerten kommt dieselbe Zahl heraus
  await me.evaluate(() => { HFHMeFinder.probe = { frisch: 40, stufen: [[4, 100, 60], [3, 200, 100]] }; }); await me.click('#finder [data-fneu]'); await me.waitForSelector('#finder .fneu .fbar'); ok(await me.locator('#finder .fseg button:disabled, #finder [data-fgo]:disabled').count() > 0, 'solange sie rechnet, startet keine zweite Suche');
  await me.click('#ccBest [data-boss="r"]'); ok(await me.locator('#finder .fneu [data-fstop="2"]').count() === 1 && !await me.locator('#finder [data-ftrick], #finder [data-fart]').count(), 'anderer Boss, während sie rechnet: Balken und „Abbrechen“ bleiben, die Einstellungen sind solange weg'); await me.click('#ccBest [data-boss="b"]');
  await me.waitForSelector('#finder .fneu [data-fneu]', { timeout: 150000 });
  { const N = await me.evaluate(() => JSON.parse(localStorage.getItem('hfhme:finder')).gl.b.neuK), nr = i => K.ix.get(i), T = x => ({ ...x, b: 3, m: nr(x.m), s: x.s.map(nr), e: x.e.map(nr), li: nr(x.li), x: x.x.map(nr), z: x.z.length ? [x.z[0], nr(x.z[1]), x.z[2]] : [] });
    const S = { SP: 4, UR: 4, SSR: 8 }, w = c => B.kontoWerte({}, id => KONTO.includes(id) || id === c ? { lv: 80 } : null), spiel = (x, c) => B.spielen('gl', B.team('gl', T(x), i => S[cards[M.ids[i]][1]] || 14, w(c)), 3, 700000, 40).reduce((q, v) => q + v, 0), basis = spiel(N.x0);
    ok(N.L.length > 0 && N.L.every((q, i) => !KONTO.includes(q.id) && /^(SP|UR)$/.test(cards[q.id][1]) && F.hat(T(q.x), nr(q.id)) && erlaubt(T(q.x), nr(q.id)) && (!i || q.d <= N.L[i - 1].d)), `${N.L.length} neue Karten, jede im eigenen Team: ` + N.L.map(q => cards[q.id][0] + ' ' + Math.round(100 * q.d) + ' %').join(', '));
    ok(Math.abs(spiel(N.L[0].x, N.L[0].id) / basis - 1 - N.L[0].d) < .001, 'gleiche Startwerte, gleicher Gewinn (die neue Karte zählt auch für die Sammlungs-Bonds)'); ok(await me.locator('#finder [data-fcc]').count() === 1, 'das Ergebnis darüber bleibt'); }
  // Neue Werte im Simulator (hier die Sammlung): Das alte Ergebnis sagt, dass es nicht mehr stimmt. Sind sie wieder wie vorher, gilt es wieder
  const nach = async coll => { await me.evaluate(v => { const k = 'hfh-cc-sim-v1:profiles'; if (v) localStorage.setItem(k, JSON.stringify({ mine: { roster: {}, coll: v } })); else localStorage.removeItem(k); }, coll); await me.click('#ccBest [data-boss="r"]'); await me.click('#ccBest [data-boss="b"]'); return /haben sich seitdem geändert/.test(await me.locator('#finder').innerText()); };
  const g1 = await nach({ def: 3 }), g2 = await nach(null); ok(g1 && !g2, 'geänderte Werte im Simulator: Hinweis am alten Ergebnis ' + JSON.stringify([g1, g2]));
  // Genauso nach neuen Regeln im Simulator: ein Ergebnis aus einer Fassung davor und eins ganz ohne Fassung (vor dem 25.12.2026 gesucht)
  const fassung = async ver => { await me.evaluate(v => { const m = JSON.parse(localStorage.getItem('hfhme:finder')); if (v) m.gl.b.ver = v; else delete m.gl.b.ver; localStorage.setItem('hfhme:finder', JSON.stringify(m)); }, ver); await me.click('#ccBest [data-boss="r"]'); await me.click('#ccBest [data-boss="b"]');
    const t = await me.locator('#finder').innerText(); return /neue Regeln aus echten Matches/.test(t) && !/gegenüber dem Team aus der Liste|haben sich seitdem/.test(t); };
  const v1 = await fassung('4.63.300'), v2 = await fassung(''), v3 = await fassung(erg.ver); ok(erg.ver === JSON.parse(fs.readFileSync(path.join(ROOT, 'sim/core/manifest.json'), 'utf8')).version && v1 && v2 && !v3, `neue Regeln seit der Suche: Hinweis am alten Ergebnis, an einem von heute (${erg.ver}, so hat der Worker gespielt) nicht ` + JSON.stringify([v1, v2, v3]));
  // „Reicht mir“ und Abbrechen
  await me.evaluate(() => { HFHMeFinder.probe = { matches: 1e6 }; }); await me.click('#ccBest [data-boss=\"q\"]'); await me.click('#finder [data-fgo]'); await me.waitForSelector('#finder .fmini', { timeout: 60000 }); await me.click('#finder [data-fstop="2"]'); await me.waitForSelector('#finder [data-fgo]');
  ok(!(await me.evaluate(() => JSON.parse(localStorage.getItem('hfhme:finder')).gl.q)), 'Abbrechen: kein Ergebnis gespeichert');
  await me.click('#finder [data-fgo]'); await me.waitForSelector('#finder .fmini', { timeout: 60000 }); await me.click('#finder [data-fstop="1"]'); await me.waitForSelector('#finder [data-fcc]', { timeout: 60000 }); ok(await me.evaluate(() => JSON.parse(localStorage.getItem('hfhme:finder')).gl.q.n >= 60), '„Reicht mir“: die besten Teams spielen noch zu Ende');
  // im Simulator öffnen: derselbe Boss, dieselbe Zahl. Dasselbe Team wird hier noch einmal gebaut und mit denselben Startwerten gespielt
  const summe = { SP: 4, UR: 4, SSR: 8 }, werte = B.kontoWerte({}, id => KONTO.includes(id) ? { lv: 80 } : null), nr = i => K.ix.get(i), BOSS = 'block';
  const oeffne = async (x, was, staende = i => summe[cards[M.ids[i]][1]] || 14, wie = werte) => {
    const me = await rahmen(/\/me\//); await me.click(`#ccBest [data-boss=\"${BOSS[0]}\"]`); await me.waitForSelector('#finder [data-fcc]'); await me.click('#finder [data-fcc]'); const cc = await rahmen(/\/cc\//);
    const da = await cc.waitForFunction(o => { try { const A = HFH.ccApi(), S = A.S, t = S.teams[S.cur]; return t && t.solo && S.result && !S.running && [1, 2, 3, 4, 5, 6].map(k => t.team.slots[k].id).join() === o ? { opp: S.cc.oppSpecialty, avg: S.lastAvg, runs: S.result.scores ? S.result.scores.length : +S.runs, name: t.name, main: +t.team.attackRest, subs: (t.team.subs || []).map(u => [+u.afterRally, u.out, u.in]), fin: t.team.finisher ? [+t.team.finisher, t.team.finishPoint] : 0, trick: !!t.team.concedeFirst } : false; } catch (e) { return false; } }, x.s.join(), { timeout: 120000 }).then(h => h.jsonValue());
    const T = B.team('gl', { b: 3, m: nr(x.m), s: x.s.map(nr), e: x.e.map(nr), r: x.r, li: nr(x.li), lf: x.lf, x: x.x.map(nr), g: x.g, z: x.z.length ? [x.z[0], nr(x.z[1]), x.z[2]] : [], f: x.f, a: x.a }, staende, wie), L = B.spielen('gl', T, 3, 0, da.runs), avg = L.reduce((a, v) => a + v, 0) / L.length;
    ok(da.opp === BOSS && da.main === x.m && JSON.stringify(da.subs) === JSON.stringify(T.subs.map(u => [u.afterRally, u.out, u.in])) && JSON.stringify(da.fin) === JSON.stringify(T.finisher ? [T.finisher, T.finishPoint] : 0) && da.trick === !!x.a, `${was}: im Simulator steht dasselbe Team gegen denselben Boss: ${da.name} ${JSON.stringify([da.subs, da.fin, da.trick])}`);
    ok(Math.abs(da.avg / avg - 1) < 1e-6, `${was}: gleiche Startwerte, gleiche Zahl: Simulator ${(da.avg / 1e6).toFixed(3)} Mio., Suche ${(avg / 1e6).toFixed(3)} Mio. (${da.runs} Matches)`);
  };
  await oeffne(erg.x, 'gefunden');
  // Ein gemerktes Ergebnis mit doppeltem Wechsel: Anzeige und Übergabe
  const zwei = { b: BOSS, m: id(dop.m), s: dop.s.map(id), e: dop.e.map(id), r: dop.r, li: id(dop.li), lf: dop.lf, x: [], g: 0, z: [dop.z[0], TANAKA, dop.z[2]], f: 1, a: 1 };
  await p.evaluate(x => { const m = JSON.parse(localStorage.getItem('hfhme:finder')); m.gl.b = Object.assign({}, m.gl.b, { x }); m.gl.bt = m.gl.b; delete m.gl.b; delete m.trick; localStorage.setItem('hfhme:finder', JSON.stringify(m)); }, zwei); await p.goto(BASE + '/index.html#me/for-you'); await p.reload();
  const me2 = await rahmen(/\/me\//); await me2.waitForSelector('#ccBest [data-boss]'); await me2.click(`#ccBest [data-boss=\"${BOSS[0]}\"]`); const t3 = await me2.locator('#finder').innerText();
  ok(/Ballwechsel 1 und 3/.test(t3) && await me2.locator('#finder .fteam .ffeld .raus .pl').count() === 2 && /euren 1\. Punkt/.test(t3) && /Ersten Ballwechsel abgeben: Verlier ihn/.test(t3) && await me2.isChecked('#finder [data-ftrick]'), 'Anzeige: beide Wechsel auf einem Platz, dazu Punktmacher und Abgeben des ersten Ballwechsels');
  // Haken weg: Ohne Trick steht hier noch kein Ergebnis, jedes hat sein eigenes Fach
  await me2.click('#finder [data-ftrick]'); ok(await me2.locator('#finder [data-fcc]').count() === 0 && await me2.locator('#finder [data-fgo]').count() === 1, 'ohne Haken wird das Team mit Trick nicht gezeigt'); await me2.click('#finder [data-ftrick]');
  await oeffne(zwei, 'doppelter Wechsel mit Trick');
  // Mit Werten aus „Mein Account“: eine UR auf Level 60 mit eigenen Skills und drei Sternen, dazu R-Karten, die dort nur angelegt sind. Die Zahl stimmt mit eigenen Werten und auch, wenn alles als voll ausgebaut zählt
  const leer = i => ({ id: i, lv: 80, R: 6, skill: { S1: 2, S2: 2, S3: 2, S4: 3 }, memory: null, pot: null }), roster = Object.fromEntries(KONTO.filter(i => cards[i][1] === 'R').map(i => [i, leer(i)])); for (const i of KONTO.filter(i => /^(SP|UR)$/.test(cards[i][1]))) roster[i] = { id: i, lv: 60, stars: 3, skill: { S1: 2, S2: 1, S3: 1, S4: 3 }, memory: null, pot: null };
  for (const a of ['konto', 'voll']) {
    await p.evaluate(([ro, a, o]) => { const k = 'hfh-cc-sim-v1:profiles', q = JSON.parse(localStorage.getItem(k)); q.mine.roster = ro; q.mine.own = Object.assign({}, q.mine.own, { chars: o }); localStorage.setItem(k, JSON.stringify(q)); localStorage.setItem('hfhme:finder', JSON.stringify({ v: 1, art: a })); }, [roster, a, KONTO]); await p.goto(BASE + '/index.html#me/for-you'); await p.reload();
    const f = await rahmen(/\/me\//); await f.waitForSelector('#finder [data-fgo]'); await f.evaluate(() => { HFHMeFinder.probe = { matches: 320 }; }); await f.click('#ccBest [data-boss="b"]'); await f.click('#finder [data-fgo]'); await f.waitForSelector('#finder [data-fcc]', { timeout: 150000 });
    const e = await f.evaluate(() => JSON.parse(localStorage.getItem('hfhme:finder')).gl.bt), eigen = i => cards[i][1] !== 'R' && roster[i];
    await oeffne(e.x, a === 'voll' ? 'voll ausgebaut' : 'eigene Werte', i => a === 'voll' ? 14 : eigen(M.ids[i]) || summe[cards[M.ids[i]][1]] || 14, t => { const im = new Map([...Object.values(t.slots), ...t.bench, t.libero].map(q => [q.id, q])); return B.kontoWerte({}, i => im.get(i) || (KONTO.includes(i) ? roster[i] || { lv: 80 } : null)); });
    if (a === 'konto') ok([...e.x.s, ...e.x.e, e.x.li, ...e.x.x].some(i => eigen(i)) && [...e.x.s, ...e.x.e, e.x.li, ...e.x.x].some(i => cards[i][1] === 'R'), 'im Team stehen eingestellte Karten und unberührte R-Karten');
  }
  ok(!fehler.length, 'keine JavaScript-Fehler ' + [...new Set(fehler)].join(' | '));
  await b.close(); srv.close(); console.log(bad ? `${bad} Fehler` : 'Alles ok'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('ABBRUCH', e); process.exit(1); });
