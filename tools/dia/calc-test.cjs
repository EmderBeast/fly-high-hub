#!/usr/bin/env node
/* Eigene Seite /calculator/ (24.12.2026). node tools/dia/calc-test.cjs   (braucht playwright, rund 15 s)
   - Die Seite zeigt bei gleichen Eingaben dieselben Zahlen wie der Pull-Planer im Wiki: Diamanten, Tickets, Kosten, Chance, was fehlt.
   - Alte gespeicherte Stände (Fassung vom 22.12.2026) gehen nicht verloren: Beträge, Züge, Kopien, Milch. Vom bloßen Ansehen wird nichts gespeichert.
   - Ein Plan zieht mit um, wenn aus der Spekulation oder einer Prognose ein fester Termin wird, und kein Banner steht zweimal da.
   Mit einem Ordner als Argument läuft der Test gegen einen anderen Stand. */
'use strict';
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), TY = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml' };
let bad = 0; const ok = (c, t, x) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t + (c || x === undefined ? '' : '  ' + JSON.stringify(x))); };
const near = (a, b) => a === b || Math.abs(a - b) < 1e-9;

// ---------------------------------------------------------------- 1. Rechnung ohne Seite
function node() {
  global.window = global; const LIB = path.join(ROOT, 'wiki/lib');
  for (const f of ['events', 'release']) require(path.join(LIB, f + '.js'));
  const C = global.HFHDiaCore = require(path.join(LIB, 'diacore.js')), MEM = require(path.join(LIB, 'membanner.js')), PRED = require(path.join(LIB, 'evpred.js')); require(path.join(ROOT, 'calculator/spec.js'));
  const K = require(path.join(ROOT, 'calculator/calc.js')), REL = global.HFH_REL, EV = global.HFH_EVENTS, t = C.dn('2026-12-23'), nm = new Map(REL.chars.map(c => [c.id, (c.n && (c.n.en || c.n.ja)) || '']));
  const D = { rel: REL, mem: MEM, spec: global.HFH_CALC_SPEC, name: id => nm.get(id) || '' }, rows = K.banners(D, t, t), core = C.banners(REL, MEM, t);
  ok(core.every(b => rows.filter(r => Object.values(r.ban).includes(b.k)).length === 1), 'jedes Banner des Pull-Planers steht in genau einer Zeile');
  const twice = rows.filter(r => r.st === 'spec' && rows.some(x => x !== r && x.n === r.n && Math.abs(x.last - r.last) <= 45)); ok(!twice.length, 'kein Banner doppelt aus der Spekulation der Community', twice.map(r => r.id));
  ok(rows.some(r => r.st === 'spec') && rows.every((r, i) => !i || rows[i - 1].last <= r.last), 'Spekulation bleibt dabei, alles nach dem letzten Tag sortiert');
  // Zufällige Stände: jede Zahl wie im Kern, mit den Quellen des Kerns statt der vier Tabellen
  let seed = 7; const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; }; let n = 0, diff = [];
  for (let i = 0; i < 60; i++) {
    const st = K.defaults(); Object.assign(st, { dia: rnd(60000), sp: rnd(90), ur: rnd(30), mem: rnd(150), spPity: 140 - rnd(140), urPity: 140 - rnd(140), memPity: 100 - rnd(100), done: !rnd(2), evOn: !!rnd(4), evPred: !!rnd(3), gems: rnd(300), prem: [0, 12, 999][rnd(3)], reg: [0, 30][rnd(2)], rank: K.TIERS[rnd(11)][0] });
    core.forEach(b => { if (!rnd(3)) st.want[b.k] = 1 + rnd(b.t === 'mem' ? 120 : 220); });
    const pl = K.plan(st, EV, PRED, t), res = K.compute(st, rows, pl, t), from = t + (st.done ? 1 : 0), g = st.gems;
    const inp = { start: t, done: st.done, have: { dia: st.dia + g + Math.floor(g / 60) * 20, sp: st.sp, ur: st.ur, mem: st.mem }, sources: C.sources(), plan: st.evOn ? pl : null, pity: { sp: 140 - st.spPity, ur: 140 - st.urPity, mem: 100 - st.memPity },
      passes: [[100, st.prem], [90, st.reg]].filter(x => x[1]).map(([per, d]) => ({ per, from, to: d === 999 ? 1e9 : from + d - 1 })) };
    const R = C.pullPlan(inp, core, st.want);
    for (const r of res.rows) for (const c in r.b.ban) { const a = r.x[c], b = R.byKey[r.b.ban[c]]; n++; for (const k of ['made', 'fromTix', 'fromDia', 'dia', 'avail', 'tixIn', 'missDia', 'any', 'guar']) if (!near(a[k], b[k])) diff.push([i, r.b.id, c, k, a[k], b[k]]); }
  }
  ok(!diff.length && n > 1000, `${n} Banner aus 60 zufälligen Ständen: jede Zahl wie im Rechenkern`, diff.slice(0, 4));
  // Ränge treffen in der Tabelle des Spiels verschiedene Stufen, der beste bringt am meisten
  const e = EV.gl.concat(PRED.gl).find(x => x.k === 'sp' && (x.sec || []).some(s => s.t === 'rank')), sum = K.TIERS.map(([, no]) => { const it = C.rankRow(e.sec.find(s => s.t === 'rank').rows, no)[1]; return it.filter(x => [108, 318, 9901].includes(x[0])).reduce((a, x) => a + x[1] * (x[0] === 108 ? 1 : 100), 0); });
  ok(sum.every((x, i) => !i || sum[i - 1] >= x) && new Set(sum).size >= 9, 'jeder Rang bringt, was die Tabelle des Events sagt', sum);
  // Aus Spekulation wird Prognose, aus der Prognose ein fester Termin: Züge, Kopien und Milch ziehen mit um
  const X = { id: 9999, r: 'SP', n: { en: 'TEST TESTER (Halloween)' }, jp: '2026-10-01' }, rel = { gl: [], chars: REL.chars.filter(c => c.gl && c.jp && c.gl < '2026-12-01') }, d = o => Object.assign({ mem: { gl: [], of: { 9999: [77] } }, spec: [{ n: 'Tester HW', r: 'SP', e: '2027-04-20', st: 'spec' }, { n: 'Tester HW', r: 'SP', e: '2027-11-02', st: 'spec' }], name: () => X.n.en }, o);
  const st = K.defaults(), a = K.banners(d({ rel }), t, t); st.want['spec-Tester HW-2027-04-20:sp'] = 55; st.want['spec-Tester HW-2027-04-20:mem'] = 44; st.own['spec-Tester HW-2027-04-20'] = 2; st.milk['spec-Tester HW-2027-04-20'] = 1; K.settle(st, a);
  ok(a.length === 2 && st.want['spec-Tester HW-2027-04-20:sp'] === 55, 'Spekulation: Plan bleibt an seiner Zeile', [a.map(r => r.id), st.want]);
  const rel2 = Object.assign({}, rel, { chars: rel.chars.concat(X) }), b = K.banners(d({ rel: rel2 }), t, t); K.settle(st, b);
  ok(b.length === 2 && b[0].st === 'est' && st.want['est-9999'] === 55 && st.want['est-m77'] === 44 && st.own['est-9999'] === 2 && st.milk['est-9999'] === 1, 'aus der Spekulation wurde eine Prognose: Plan, Kopien und Milch ziehen um, die Wiederholung bleibt', [b.map(r => r.id), st]);
  const rel3 = Object.assign({}, rel2, { gl: [{ id: 1, t: 13, kind: 'SP', s: '2027-03-31T06:00', e: '2027-04-14T05:59', c: [9999] }] }), c = K.banners(d({ rel: rel3, mem: { gl: [{ id: 2, s: '2027-03-31T06:00', e: '2027-04-14T05:59', m: [77], c: [9999] }], of: { 9999: [77] } } }), t, t); K.settle(st, c);
  ok(c.length === 2 && c[0].st === 'conf' && st.want['2027-03-31-9999'] === 55 && st.want['2027-03-31-m77'] === 44 && st.own['2027-03-31-9999'] === 2 && st.milk['2027-03-31-9999'] === 1 && Object.keys(st.want).length === 2, 'aus der Prognose wurde ein fester Termin: alles zieht mit', [c.map(r => r.id), st]);
  // Kopien und Gutscheine wie in der Tabelle: 360 Züge bringen 20 Kaffeemilch, eine Milch, die nächste Zeile zählt weiter
  const s2 = K.defaults(); Object.assign(s2, { dia: 200000, rate: 120, want: { 'spec-A-2027-02-02:sp': 360, 'spec-A-2027-03-02:sp': 120 }, milk: { 'spec-A-2027-02-02': 1 }, own: { 'spec-A-2027-02-02': 1 } });
  const r2 = K.compute(s2, K.banners({ rel: { gl: [], chars: [] }, mem: null, spec: [{ n: 'A', r: 'SP', e: '2027-02-02' }, { n: 'A', r: 'SP', e: '2027-03-02' }], name: () => '' }, t, t), null, t).rows;
  ok(r2[0].coffee === 20 && r2[0].milks === 1 && r2[0].total === 6 && r2[1].auto && r2[1].own === 6 && r2[1].total === 7 && r2[1].coffee === 0, 'Kopien: 3 aus 360 Zügen, 1 gratis, 1 mit Milch, 1 von vorher; die Wiederholung zählt weiter', r2.map(r => [r.coffee, r.milks, r.own, r.total]));
  ok(!Object.keys(K.load({ v: 2, want: JSON.parse('{"__proto__":5,"x":"<b>"}'), lu: '<img>', rank: 'x', dia: 'NaN', amt: { quatsch: 3 } }).amt).length && K.load({ v: 2, lu: '<img>' }).lu === '' && K.load(null).dia === 0, 'kaputte Sicherungen stören nicht');
}

// ---------------------------------------------------------------- 2. Seite neben dem Pull-Planer im Wiki
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TY[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
const NOW = Date.parse('2026-12-23T12:00:00Z'), WANT = { '2026-12-30-5503': 126, '2026-12-30-m255503': 60, '2027-01-13-5601': 390 };
const OLD = { lu: '', dia: 12000, ur: 0, urPity: 140, banana: 0, sp: 30, spPity: 90, coffee: 3, mem: 4, expMem: 80, rate: 110, evOn: true, evPred: false, rank: 'Top 101 - 500', showDone: false, current: 0, gems: 0, extra: 0, prem: 0, reg: 0,
  D: [{ src: 'Exercise', f: '20h', v: 75, k: '' }, { src: 'Specialty Trial', f: 'Weekly', v: 400, k: '' }, { src: 'Character Event', f: 'Biweekly', v: 775, k: 'SP ev' }, { src: 'Extra', f: 'Daily', v: 20, k: '' }],
  S: [{ src: 'Character Event Store', f: 'Biweekly', v: 9, k: 'SP ev' }], M: [], U: [], pulls: { 'Ushijima SF#1': { sp: 50, mem: 7, milk: true, owned: 2 }, 'Hanamaki B + Yaku FW#1': { sp: 11 }, 'Gibt es nicht#1': { sp: 5 } } };
(async () => {
  node(); await new Promise(r => srv.listen(0, '127.0.0.1', r)); const BASE = `http://127.0.0.1:${srv.address().port}`, b = await chromium.launch({ args: ['--lang=en-US'] });
  const open = async (url, store, wait, view) => { const errs = [], c = await b.newContext({ viewport: view || { width: 1600, height: 900 }, locale: 'en-US' }), p = await c.newPage(); await p.route(u => !String(u).startsWith(BASE), r => r.abort());
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/Failed to load resource|ERR_|frame-ancestors|preloaded using link preload/.test(m.text())) errs.push(m.text()); });
    p.setDefaultTimeout(8000); await p.clock.setFixedTime(NOW); await c.addInitScript(s => { for (const k in s) if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(s[k])); }, store);
    await p.goto(BASE + url, { waitUntil: 'load' }); await p.waitForSelector(wait, { state: 'attached' }); await p.waitForTimeout(300); return { p, c, errs }; };
  const zeile = (p, id) => p.evaluate(id => { const r = document.querySelector(`#grid tr[data-id="${id}"]`); return r && [...r.children].map(td => { const i = td.querySelector('input'); return i ? (i.type === 'checkbox' ? i.checked : i.value || i.placeholder) : td.textContent; }); }, id);
  const zahl = x => +String(x).replace(/[ ,%]/g, '');
  const teile = [async () => {
    const W = await open('/wiki/?lang=en#diamanten', { 'hfh-tools-diamanten-v1-tut': 1, 'hfh:lang': 'en', 'hfh-tools-diamanten-v1': { careful: false, cur: 25000, startDate: '2026-12-23', todayDone: false, tix: { sp: [20, '2026-12-23'], ur: [3, '2026-12-23'], mem: [10, '2026-12-23'] } }, 'hfh-pullplan-v1': { v: 2, want: WANT, sel: {}, pity: 30, pityU: 5, pityM: 20 } }, '#ppPanel .pp-card');
    const w = await W.p.evaluate(() => { const c = HFHPullSim.compute(), o = {}; for (const b of c.list) { const r = c.R.byKey[b.k]; o[b.k] = { avail: r.avail, dia: r.dia, tix: r.tixIn, any: r.any, miss: r.missDia, made: r.made, want: r.want, t: b.t, c: b.c, e: b.e }; } return o; });
    const K = await open('/calculator/', { 'hfh-calc:v1': { v: 2, dia: 25000, sp: 20, ur: 3, mem: 10, spPity: 110, urPity: 135, memPity: 80, done: false, want: WANT } }, '#grid tr[data-id]');
    ok(Object.keys(WANT).every(k => w[k] && w[k].want === WANT[k]), 'Wiki kennt die drei geplanten Banner', Object.keys(w).slice(0, 8));
    const diff = []; let n = 0, spent = {};
    for (const [sp, mem] of [['2026-12-30-5503', '2026-12-30-m255503'], ['2027-01-13-5601', '2027-01-13-m225601']]) {
      const z = await zeile(K.p, sp), a = w[sp], m = w[mem]; n++;
      const soll = [a.avail, a.tix, m.tix, a.miss ? -a.miss : a.avail - a.dia - m.dia, +(a.any * 100).toFixed(1)], ist = [zahl(z[3]), zahl(z[8]), zahl(z[14]), zahl(z[19]), zahl(z[16])];
      if (soll.some((x, i) => !near(x, ist[i]))) diff.push([sp, soll, ist]);
    }
    ok(!diff.length && n === 2, 'Diamanten, Tickets, Chance und Rest stehen wie im Pull-Planer im Wiki', diff);
    const z = await zeile(K.p, '2027-01-13-5601'); ok(w['2027-01-13-5601'].miss > 0 && zahl(z[19]) < 0 && await K.p.evaluate(() => document.querySelector('[data-id="2027-01-13-5601"] td.neg').title.includes('missing')), 'zu wenig Diamanten: rot, mit der Zahl, die fehlt', z);
    ok(!W.errs.length && !K.errs.length, 'keine Fehler in der Konsole', [W.errs, K.errs]); await W.c.close(); await K.c.close();
  }, async () => {
    const { p, c, errs } = await open('/calculator/', { 'hfh-calc:v1': OLD, 'hfh:konto:res': { t: NOW - 36e5, res: { diamonds: 777, spTickets: 8, ultraTickets: 1, memoryTickets: 2, pity: 40, ultraPity: 0, memoryPity: 30, coffeeVouchers: 5, bananaVouchers: 0 } } }, '#grid tr[data-id]');
    const z = await zeile(p, '2026-12-30-5503'), y = await zeile(p, '2026-12-23-5206'), v = q => p.inputValue(`[data-p="${q}"]`), stored = () => p.evaluate(() => JSON.parse(localStorage.getItem('hfh-calc:v1')));
    ok(z[10] === '50' && z[15] === '7' && z[13] === true && z[17] === '2' && y[10] === '11', 'alter Stand: Züge, Milch und Kopien stehen in ihrer Zeile', [z, y]);
    ok(await v('dia') === '12000' && await v('memPity') === '80' && await v('rate') === '110' && await v('amt:D|Specialty Trial') === '400' && await v('amt:D|Exercising') === '45' && await v('amt:D|Character Event') === '125' && await v('amt:D|Extra daily') === '20' && await v('amt:S|Extra biweekly') === '4' && await v('evPred') === '0',
      'alter Stand: geänderte Beträge bleiben, die anderen bekommen die Richtwerte des Hubs');
    ok(!(await stored()).v, 'vom bloßen Ansehen wird nichts gespeichert');
    await p.fill('[data-p="dia"]', '13,500'); await p.keyboard.press('Tab'); await p.waitForTimeout(150); const s = await stored();
    ok(s.v === 2 && s.dia === 13500 && s.want['2026-12-30-5503'] === 50 && s.old['Gibt es nicht#1'] && Object.keys(s.old).length === 1 && await v('dia') === '13500', 'nach einer Änderung ist der neue Stand gespeichert, was keine Zeile fand, bleibt liegen', s);
    await p.selectOption('[data-p="est"]', '0'); await p.waitForTimeout(150); const st = await p.evaluate(() => [...document.querySelectorAll('#grid tr[data-id] td:first-child')].map(t => t.className.split(' ')[1])); ok(st.length > 3 && st.every(x => x === 'conf'), 'Prognosen lassen sich ausblenden', st);
    await p.selectOption('[data-p="est"]', '1'); await p.waitForTimeout(150); const all = await p.evaluate(() => ['conf', 'est', 'spec'].map(k => document.querySelectorAll('#grid td.' + k).length)); ok(all.every(x => x > 0), 'fester Termin, Prognose und Spekulation haben eigene Farben', all);
    await p.click('#rew summary'); await p.fill('[data-p="amt:D|Quiz"]', '15'); await p.keyboard.press('Tab'); await p.waitForTimeout(150); ok(await p.evaluate(() => document.querySelector('#rew details').open && document.querySelector('[data-p="amt:D|Quiz"]').closest('td').title.includes('10')), 'die Tabelle bleibt beim Ändern offen und nennt den Richtwert');
    await p.click('#bGame'); await p.waitForTimeout(150); ok(await v('dia') === '777' && await v('sp') === '8' && await v('spPity') === '100' && await v('memPity') === '70' && await v('coffee') === '5' && await v('done') === '0', 'letzter Login: Diamanten, Tickets, Pity und Gutscheine mit einem Klick');
    ok(await p.evaluate(() => [...document.querySelectorAll('input:not([type=hidden]), select')].every(x => x.getAttribute('aria-label') || x.closest('label'))), 'jedes Feld hat einen Namen für Vorleseprogramme');
    ok(!errs.length && !(await p.evaluate(() => /undefined|NaN|\[object/.test(document.body.innerText))), 'keine Fehler, keine kaputten Werte', errs); await c.close();
  }, async () => {
    const { p, c, errs } = await open('/calculator/', {}, '#grid tr[data-id]', { width: 390, height: 844 });
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Handy: nur die Tabelle scrollt seitlich, nicht die Seite', await p.evaluate(() => document.documentElement.scrollWidth));
    ok(await p.isHidden('#bGame') && !(await p.evaluate(() => localStorage.length)) && !errs.length, 'ohne Login kein Knopf dafür, nichts gespeichert, keine Fehler', errs); await c.close();
  }];
  await Promise.all(teile.map(f => f().catch(e => ok(false, 'abgebrochen: ' + String(e.message).split('\n')[0]))));
  await b.close(); srv.close(); console.log(bad ? `${bad} Fehler` : 'Alles ok'); process.exit(bad ? 1 : 0);
})();
