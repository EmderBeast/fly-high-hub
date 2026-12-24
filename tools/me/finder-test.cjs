#!/usr/bin/env node
/* Teamsuche aus den eigenen Karten (me/finder*.js, 24.12.2026). node tools/me/finder-test.cjs [hub-root]   (der Browser-Teil braucht playwright)
   - Rechenkern: jeder Nachbar eines Teams ist ein erlaubtes Team, Klettern macht das geschätzte Team nie schlechter, gleiche Startwerte geben dasselbe Ergebnis
   - Das Team steht nur aus eigenen Karten, und jede Karte hat Potentials und eine Memory ihrer Position
   - Im Browser: suchen, Ergebnis lesen, im CC-Simulator öffnen. Dort steht dieselbe Zahl wie in der Suche (gleiche Startwerte), der Boss stimmt */
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), vm = require('vm');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), F = require(path.join(ROOT, 'me/finder-kern.js')), M = require(path.join(ROOT, 'me/finder-modell.js')), R = require(path.join(ROOT, 'tools/reso/lib.cjs'));
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t); };
const g = {}; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'me/data.js'), 'utf8'), { window: g }); const cards = g.HFHME.cards;
const { HFH, D } = R.loadCC(), K = F.tabelle(cards, M.ids), O = F.plan(M.ids.length), B = F.bauer({ HFH, D }, M);
// Ein gewöhnliches Konto: vier SP, jede dritte UR, jede zweite SSR, alle SR und R aus Global
const KONTO = [5601, 5503, 5205, 5303].concat(...[['UR', 3], ['SSR', 2], ['SR', 1], ['R', 1]].map(([r, jede]) => M.ids.filter(id => cards[id][1] === r && HFH.isGlobal(id)).filter((id, i) => i % jede === 0)));
const eigene = KONTO.map(id => K.ix.get(id)), lv = new Uint8Array(M.ids.length).fill(2), W = F.gewichte(M, 'gl'), A = F.kader(K, eigene, M.bank.map(id => K.ix.get(id)), M.haupt.gl);
const erlaubt = x => { const alle = [...new Set([...x.s, ...x.e])].concat(x.x), subs = x.s.filter((a, k) => a !== x.e[k]).length;
  return new Set(x.s).size === 6 && new Set(x.e).size === 6 && new Set(alle).size === alle.length && alle.length === 6 + subs + x.x.length && subs <= 4 && subs + x.x.length <= 6 && x.e.includes(x.m) && x.s.includes(x.m) && K.pos[x.li] === 4 && alle.every(i => K.pos[i] !== 4) && [...alle, x.li].every(i => eigene.includes(i)) && K.pos[x.m] < 3; };

(async () => {
  // ---- Rechenkern
  const m = [...A.M][0], start = F.anfang(K, A, m, 0, F.zufall(3)); let n = 0, falsch = 0;
  const auf = F.klettern(K, O, W, start, lv, A); for (const x of [start, auf.x]) F.nachbarn(x, A, y => { n++; if (!erlaubt(y)) falsch++; });
  ok(n > 1000 && !falsch, `${n} Nachbarn, alle erlaubt (${falsch} falsch)`);
  ok(auf.v >= F.schaetze(K, O, W, start, lv) && erlaubt(auf.x), 'Klettern macht das Team nie schlechter');
  const noch = F.klettern(K, O, W, F.anfang(K, A, m, 0, F.zufall(3)), lv, A); ok(F.schluessel(noch.x) === F.schluessel(auf.x), 'gleicher Startwert, gleiches Team');
  const helfer = b => ({ klettern: async L => L.map(j => F.klettern(K, O, W, F.anfang(K, A, j.m, b, F.zufall(j.seed)), lv, A)), umfeld: async (x, z) => { const v = F.schaetze(K, O, W, x, lv), L = []; F.nachbarn(x, A, y => L.push({ d: F.schaetze(K, O, W, y, lv) - v, x: F.kopie(y) })); return L.sort((p, q) => q.d - p.d).slice(0, z); },
    spielen: async L => L.map(j => B.spielen('gl', B.team('gl', j.x, i => F.STUFEN[lv[i]]), b, j.von, j.n)) });
  const r = await F.rennen({ K, O, W, lv, A, b: 1, helfer: helfer(1), matches: 400, starts: 2, angreifer: 6 }); const zufall = []; for (let i = 0; i < 12; i++) { const x = F.anfang(K, A, [...A.M][i % A.M.size], 1, F.zufall(i)); zufall.push(...B.spielen('gl', B.team('gl', x, i => F.STUFEN[lv[i]]), 1, 0, 2)); }
  const mz = zufall.reduce((a, v) => a + v, 0) / zufall.length; ok(erlaubt(r.x) && r.n >= 60 && r.punkte > 2 * mz, `Rennen: ${(r.punkte / 1e6).toFixed(1)} Mio. aus ${r.n} frischen Matches, zufällige Teams ${(mz / 1e6).toFixed(1)} Mio.`);
  const t = B.team('gl', r.x, i => F.STUFEN[lv[i]]), leute = [...Object.values(t.slots), ...t.bench, t.libero];
  ok(leute.every(p => p.pot && p.memory && D.memById[p.memory.id].pos === HFH.DATA.charById[p.id].pos), 'jeder Spieler hat Potentials und eine Memory seiner Position');
  const meins = { id: 5503, lv: 71, skill: { S1: 2, S2: 1, S3: 1, S4: 3 }, memory: null, pot: null }, t2 = B.team('gl', Object.assign(F.kopie(auf.x), {}), i => M.ids[i] === 5503 ? meins : 4), drin = [...Object.values(t2.slots), ...t2.bench].find(p => p.id === 5503);
  ok(!drin || (drin.lv === 71 && !drin.pot && !drin.memory), 'eigene Werte gehen vor der Standard-Ausrüstung');
  // jede Karte beider Regionen hat Ausrüstung, jeder mögliche Hauptangreifer drei Angaben je Boss
  ok(['gl', 'jp'].every(reg => M.ids.every((id, i) => M.aus[reg][i] && (M.aus[reg][i].B || K.pos[i] === 4))) && Object.values(M.haupt.gl).every(h => h.length === 4 && h.every(v => v.length && v.every(f => M.pots[f[0]]))), 'Paket ist vollständig');

  // ---- im Browser
  let pw; try { pw = require('playwright'); } catch (e) { console.log('Browser-Teil übersprungen (playwright fehlt)'); process.exit(bad ? 1 : 0); }
  const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
  const srv = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s); });
  await new Promise(d => srv.listen(0, '127.0.0.1', d)); const BASE = `http://127.0.0.1:${srv.address().port}`, b = await pw.chromium.launch(), fehler = [];
  const c = await b.newContext({ viewport: { width: 1280, height: 800 }, locale: 'de-DE', serviceWorkers: 'block' }); await c.route(u => u.hostname !== '127.0.0.1' && /^https?:/.test(u.protocol), r => r.abort());
  await c.addInitScript(o => { if (!sessionStorage.once) { sessionStorage.once = 1; localStorage.setItem('hfh:lang', 'de'); localStorage.setItem('hfh:own', JSON.stringify({ v: 1, t: 1, chars: o })); localStorage.setItem('hfh:own:push', '{"t":1}'); } }, KONTO);
  const p = await c.newPage(); p.on('pageerror', e => fehler.push(e.message)); await p.goto(BASE + '/index.html#me/for-you');
  const rahmen = async re => { for (let i = 0; i < 400; i++) { const f = p.frames().find(f => re.test(f.url())); if (f) return f; await p.waitForTimeout(50); } throw new Error('kein Rahmen ' + re); };
  const me = await rahmen(/\/me\//); await me.waitForSelector('.finder [data-fgo]'); await me.evaluate(() => { HFHMeFinder.probe = { matches: 320 }; });
  await me.click('.finder [data-fgeg="block"]'); await me.click('.finder [data-fgo]'); await me.waitForSelector('.finder [data-fstop]'); await me.waitForSelector('.finder [data-fcc]', { timeout: 150000 });
  const erg = await me.evaluate(() => JSON.parse(localStorage.getItem('hfhme:finder')).gl.b), feld = await me.locator('.ffeld .fz').count(), text = await me.locator('.finder').innerText();
  ok(erg.x.b === 'block' && feld === 6 && /Hauptangreifer/i.test(text) && [...erg.x.s, ...erg.x.e, erg.x.li, ...erg.x.x].every(id => KONTO.includes(id)), `Suche im Browser: ${(erg.punkte / 1e6).toFixed(1)} Mio. gegen Block, nur eigene Karten ` + JSON.stringify([feld, erg.x]));
  // „Reicht mir“ und Abbrechen
  await me.evaluate(() => { HFHMeFinder.probe = { matches: 1e6 }; }); await me.click('.finder [data-fgeg="quick"]'); await me.click('.finder [data-fgo]'); await me.waitForSelector('.fmini', { timeout: 60000 }); await me.click('[data-fstop="2"]'); await me.waitForSelector('.finder [data-fgo]');
  ok(!(await me.evaluate(() => JSON.parse(localStorage.getItem('hfhme:finder')).gl.q)), 'Abbrechen: kein Ergebnis gespeichert');
  await me.click('.finder [data-fgo]'); await me.waitForSelector('.fmini', { timeout: 60000 }); await me.click('[data-fstop="1"]'); await me.waitForSelector('.finder [data-fcc]', { timeout: 60000 }); ok(await me.evaluate(() => JSON.parse(localStorage.getItem('hfhme:finder')).gl.q.n >= 60), '„Reicht mir“: die besten Teams spielen noch zu Ende');
  // im Simulator öffnen: derselbe Boss, dieselbe Zahl
  await me.click('.finder [data-fgeg="block"]'); await me.waitForSelector('.finder [data-fcc]'); await me.click('.finder [data-fcc]'); const cc = await rahmen(/\/cc\//);
  const da = await cc.waitForFunction(() => { try { const A = HFH.ccApi(), S = A.S; const t = S.teams[S.cur]; return t && t.solo && S.result && !S.running ? { opp: S.cc.oppSpecialty, avg: S.lastAvg, runs: S.result.scores ? S.result.scores.length : +S.runs, name: t.name, ids: [1, 2, 3, 4, 5, 6].map(k => t.team.slots[k].id), main: +t.team.attackRest } : false; } catch (e) { return false; } }, null, { timeout: 120000 }).then(h => h.jsonValue());
  // dasselbe Team hier noch einmal gebaut und mit denselben Startwerten gespielt
  const summe = { SP: 4, UR: 4, SSR: 8 }, werte = B.kontoWerte({}, id => KONTO.includes(id) ? { lv: 80 } : null), x = { b: 3, m: K.ix.get(erg.x.m), s: erg.x.s.map(i => K.ix.get(i)), e: erg.x.e.map(i => K.ix.get(i)), r: erg.x.r, li: K.ix.get(erg.x.li), lf: erg.x.lf, x: erg.x.x.map(i => K.ix.get(i)), g: erg.x.g };
  const L = B.spielen('gl', B.team('gl', x, i => summe[cards[M.ids[i]][1]] || 14, werte), 3, 0, da.runs), avg = L.reduce((a, v) => a + v, 0) / L.length;
  ok(da.opp === 'block' && da.ids.join() === erg.x.s.join() && da.main === erg.x.m, 'im Simulator steht dasselbe Team gegen denselben Boss: ' + da.name);
  ok(Math.abs(da.avg / avg - 1) < 1e-6, `gleiche Startwerte, gleiche Zahl: Simulator ${(da.avg / 1e6).toFixed(3)} Mio., Suche ${(avg / 1e6).toFixed(3)} Mio. (${da.runs} Matches)`);
  ok(!fehler.length, 'keine JavaScript-Fehler ' + [...new Set(fehler)].join(' | '));
  await b.close(); srv.close(); console.log(bad ? `${bad} Fehler` : 'Alles ok'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('ABBRUCH', e); process.exit(1); });
