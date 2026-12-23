// CC-Sim: Stolperstellen aus dem ersten Stream mit Hub + HFH Client (17.12.2026).
//   1) Coach-Liste: der Import räumt die Kopien auf (cc/kontotake.js tidyCoaches), die Liste zeigt, welches Team eine Kopie nutzt
//   2) Gegner: neue Besucher starten mit dem Gegner der laufenden CC-Woche, gespeicherte Regeln bleiben, wie sie sind
//   3) Hinweis über dem Ergebnis: Specialty Trial statt Club Contest, oder kein Konter-Bonus
// Run: node tools/cc/einstieg-test.cjs [hub-root]   (braucht playwright). Ohne private Daten: der Mitschnitt wird hier gebaut.
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };

// ---- kleiner Protobuf-Schreiber (wie tools/cc/konten-test.cjs) ----
const vint = v => { v = BigInt(v); const o = []; do { let b = Number(v & 127n); v >>= 7n; if (v) b |= 128; o.push(b); } while (v); return Buffer.from(o); };
const fv = (n, v) => Buffer.concat([vint((n << 3) | 0), vint(v)]);
const fb = (n, buf) => Buffer.concat([vint((n << 3) | 2), vint(buf.length), buf]);
const INST = id => 1500000000000000000n + BigInt(id), CINST = n => 1600000000000000000n + BigInt(n);
// coaches: [{n (Instanz), conf, level, pas: [[job, buffId], …]}], lineup: {court[6], libero, coachN}
function capOf(cards, coaches, lineup) {
  const m0901 = Buffer.concat(cards.map(id => fb(1, fb(1, Buffer.concat([fv(1, INST(id)), fv(3, id), fv(4, 80), fv(6, 5)])))));
  const m5501 = Buffer.concat(coaches.map(c => fb(1, Buffer.concat([fv(1, CINST(c.n)), fv(2, c.conf), fv(3, c.level), ...(c.pas || []).map(([job, buff]) => fb(6, Buffer.concat([fv(1, job), fv(2, buff)])))]))));
  const m0B01 = Buffer.concat([
    fb(1, Buffer.concat([fv(1, 0), fb(3, Buffer.concat([...lineup.court, lineup.libero, 0, 0, 0, 0, 0, 0].map(id => vint(id ? INST(id) : 0)))), fv(12, CINST(lineup.coachN))])),
    fb(3, Buffer.concat([fv(1, 0), fb(2, Buffer.from('Main', 'utf8'))])), fb(4, Buffer.concat([fv(1, 9), fv(2, 0)]))]);
  return { hfhcap: 1, src: 'client', t: Date.now(), msgs: { '0901': m0901.toString('base64'), '5501': m5501.toString('base64'), '0B01': m0B01.toString('base64') } };
}

(async () => {
  await new Promise(k => server.listen(0, '127.0.0.1', k)); const BASE = `http://127.0.0.1:${server.address().port}`;
  const capmap = JSON.parse(fs.readFileSync(path.join(ROOT, 'scan/data/capmap.json'), 'utf8'));
  const b = await chromium.launch();
  const page = async (init) => {
    const c = await b.newContext({ viewport: { width: 1400, height: 1000 }, locale: 'en-US' }), p = await c.newPage(); p.errs = [];
    p.on('pageerror', e => p.errs.push(String(e.message || e)));
    await p.addInitScript(o => { try { localStorage.setItem('hfh-cc-sim-v1:tutOff', 'true'); localStorage.setItem('hfh:lang', 'en'); for (const k in o) localStorage.setItem(k, o[k]); } catch (e) {} }, init || {});
    await p.route('**/api/**', r => r.fulfill({ status: 404, body: '{}' }));
    await p.goto(BASE + '/cc/index.html#lineup', { waitUntil: 'load' });
    await p.waitForFunction(() => window.HFH && HFH.ccApi && HFH.ccApi().S && window.HFHKontoTake && window.HFHKonten && document.querySelector('.teamtabs'), null, { timeout: 60000 });
    await p.waitForTimeout(1200);
    return p;
  };

  // ---------- 1) Coach-Liste ----------
  let p = await page();
  // a) die Regel für sich: beste Seltenheit und dort bestes Level je Coach, genau gleiche einmal, Kopien aus Aufstellungen immer
  const tidy = await p.evaluate(() => {
    const pa = (t, pos) => ({ t, pos, v: [35] }), c = (inst, id, lv, level, pas) => ({ inst: String(inst), id, name: 'x', lv, level, pas: pas || [] });
    const five = [pa('a', 'WS'), pa('b', 'WS'), pa('c', 'MB'), pa('d', 'S'), pa('e', 'OP')], other = [pa('a', 'MB'), pa('b', 'MB'), pa('c', 'MB'), pa('d', 'S'), pa('e', 'OP')];
    const list = [c(1, 1, 3, 15, five), c(2, 1, 3, 15, five), c(3, 1, 3, 15, five), c(4, 1, 3, 15, other), c(5, 1, 3, 9, five), c(6, 1, 2, 15, five), c(7, 1, 1, 1), c(8, 1, 1, 1),
      c(9, 2, 2, 6, five), c(10, 2, 2, 6, five), c(11, 2, 1, 15, five), c(12, 3, 1, 1), c(13, 3, 1, 1), c(14, 3, 1, 1)];
    const out = HFHKontoTake.tidyCoaches(list, new Set(['3', '11']));
    return out.map(x => x.inst).join(',');
  });
  // Coach 1: Kopie 3 steht in einer Aufstellung (bleibt statt 1 und 2), 4 hat andere PAs, 5 bis 8 sind schwächer. Coach 2: 9 = beste, 11 eingesetzt. Coach 3: eine von drei.
  ok(tidy === '3,11,4,9,12', 'Coach-Liste: je Coach die beste Kopie, gleiche nur einmal, eingesetzte immer (' + tidy + ')');

  // b) über den echten Weg: Mitschnitt mit 14 Coach-Kopien, die Aufstellung nutzt eine bestimmte
  const D = await p.evaluate(() => { const D = HFH.ccApi().D(), o = {}; D.characters.forEach(x => { (o[x.pos] = o[x.pos] || []).push(x.id); }); return { pos: o, coaches: D.coaches.map(x => [x.id, String(x.name).toLowerCase().replace(/[^a-z]/g, '')]) }; });
  const byName = {}; for (const k of Object.keys(capmap.coach)) { const n = String(capmap.coach[k][0]).toLowerCase().replace(/[^a-z]/g, ''); if (D.coaches.some(x => x[1] === n)) (byName[n] = byName[n] || {})[capmap.coach[k][1]] = +k; }
  const names = Object.keys(byName).filter(n => byName[n][4] && byName[n][2]); const N1 = byName[names[0]], N2 = byName[names[1]];
  const buffs = Object.keys(capmap.cbuff).filter(k => capmap.cbuff[k][0]).map(Number), B = i => buffs[i % buffs.length];
  const pas = (o) => [[1, B(o)], [1, B(o + 1)], [2, B(o + 2)], [3, B(o + 3)], [5, B(o + 4)]];
  const coaches = [];
  for (let i = 0; i < 4; i++) coaches.push({ n: 1 + i, conf: N1[4], level: 15, pas: pas(0) });        // vier genau gleiche Legendary Lv 15
  const mythic = Object.keys(capmap.cbuff).filter(k => /^r/.test(capmap.cbuff[k][0] || '')).map(Number);
  coaches.push({ n: 5, conf: N1[4], level: 15, pas: [[1, mythic[0]], [1, mythic[1]], [2, mythic[2]], [3, mythic[3]], [5, mythic[4]]] });   // eine mit anderen (Mythic-)PAs
  for (let i = 0; i < 5; i++) coaches.push({ n: 6 + i, conf: N1[2], level: 1 });                          // Aufwert-Material
  coaches.push({ n: 11, conf: N2[4], level: 12, pas: pas(3).slice(0, 4) }, { n: 12, conf: N2[4], level: 15, pas: pas(3) }, { n: 13, conf: N2[2], level: 1 }, { n: 14, conf: N2[2], level: 1 });
  const P = D.pos, court = [P.S[0], P.WS[0], P.MB[0], P.OP[0], P.WS[1], P.MB[1]], libero = P.Li[0];
  const cap = capOf([...court, libero], coaches, { court, libero, coachN: 11 });                          // die Aufstellung nutzt die Lv-12-Kopie von Coach 2
  const msg = await p.evaluate(cap => HFHKontoTake.take(cap, 'app'), cap);
  await p.waitForTimeout(800);
  const st = await p.evaluate(() => { const S = HFH.ccApi().S; return { n: S.coaches.length, rows: S.coaches.map(c => [c.id, c.lv, c.level, (c.pas || []).length].join('/')).sort().join(' '), tab: S.teams[S.cur].name, game: !!S.teams[S.cur].game, coach: S.team.coach ? [S.team.coach.id, S.team.coach.level].join('/') : '' }; });
  const id1 = D.coaches.find(x => x[1] === names[0])[0], id2 = D.coaches.find(x => x[1] === names[1])[0];
  ok(st.n === 4, 'Import: aus 14 Coach-Kopien werden 4 Zeilen (' + st.rows + ')');
  ok(st.game && st.coach === id2 + '/12', 'die Aufstellung aus dem Spiel behält ihre eigene Kopie (Lv 12), Tab „' + st.tab + '“');
  ok(/14 coaches \(4 in the list/.test(msg.join(' · ')), 'Meldung nennt beide Zahlen: ' + msg.find(x => /coaches/.test(x)));
  await p.click('#sbCoach'); await p.waitForSelector('.cm-it');
  const rows = await p.evaluate(() => [...document.querySelectorAll('.cm-it')].map(b => b.innerText.replace(/\s+/g, ' ').trim()));
  ok(rows.filter(r => /Team: Main/.test(r)).length === 1 && /Lv 12 · 4 PA \(2× WS, MB, S\) Rating [\d.,]+ Team: Main/.test(rows.find(r => /Team: Main/.test(r))), 'Liste: die eingesetzte Kopie trägt „Team: Main“, ihre PA-Plätze und ihr Rating');
  ok(new Set(rows).size === rows.length, 'Liste: keine zwei Zeilen sehen gleich aus (' + rows.length + ' Zeilen)');
  ok(!p.errs.length, 'keine JS-Fehler' + (p.errs.length ? ': ' + p.errs[0] : ''));
  await p.context().close();

  // ---------- 2) Gegner der Woche ----------
  p = await page();
  const wk = await p.evaluate(() => { const S = HFH.ccApi().S, o = document.querySelector('#oppSpec'); return { week: S.cc.oppWeek, opp: S.cc.oppSpecialty, sel: o.value, txt: o.selectedOptions[0].textContent }; });
  ok(wk.week === true && wk.sel === 'week' && /^This week: .+ \((Power|Quick|Block|Receive)\)$/.test(wk.txt) && wk.txt.toLowerCase().includes('(' + wk.opp + ')'), 'neuer Besucher: Gegner = diese CC-Woche (' + wk.txt + ')');
  // Reihenfolge wie im Wiki: Woche ab Mo 09.11.2026 Nekoma (Receive), ab 14.12.2026 Inarizaki (Quick), ab 21.12.2026 Karasuno (Quick), ab 28.12.2026 Aoba Johsai (Power)
  const rota = await p.evaluate(() => [[2026, 10, 9], [2026, 10, 15], [2026, 10, 16], [2026, 11, 14], [2026, 11, 20], [2026, 11, 21], [2026, 11, 28]].map(([y, m, d]) => { const o = document.querySelector('#oppSpec'), N = Date; let t = ''; try { window.Date = class extends N { constructor(...a) { if (a.length) super(...a); else super(y, m, d, 12); } }; HFH.ccApi().renderAll(); t = document.querySelector('#oppSpec').options[0].textContent; } finally { window.Date = N; } return t.replace(/^(This week|Diese Woche): /, ''); }).join(' | '));
  ok(rota === 'Nekoma (Receive) | Nekoma (Receive) | Date Kogyo (Block) | Inarizaki (Quick) | Inarizaki (Quick) | Karasuno (Quick) | Aoba Johsai (Power)', 'Wochen-Reihenfolge wie im Wiki, Wechsel montags: ' + rota);
  // das Spiel wechselt montags um 06:00 UTC (CC_ANCHOR in wiki/lib/wiki.js), nicht um Mitternacht
  const hour = await p.evaluate(() => [[5, 59], [6, 0]].map(([h, mi]) => { const N = Date; let t = ''; try { window.Date = class extends N { constructor(...a) { if (a.length) super(...a); else super(N.UTC(2026, 11, 28, h, mi)); } }; HFH.ccApi().renderAll(); t = document.querySelector('#oppSpec').options[0].textContent; } finally { window.Date = N; } return t.replace(/^(This week|Diese Woche): /, ''); }).join(' | '));
  ok(hour === 'Karasuno (Quick) | Aoba Johsai (Power)', 'Wechsel montags um 06:00 UTC: ' + hour);
  await p.evaluate(() => HFH.ccApi().renderAll());
  await p.selectOption('#oppSpec', 'receive');
  const man = await p.evaluate(() => { const S = HFH.ccApi().S; return [S.cc.oppWeek, S.cc.oppSpecialty, document.querySelector('#oppSpec').value].join(); });
  ok(man === 'false,receive,receive', 'eigene Wahl schaltet „diese Woche“ aus (' + man + ')');
  await p.context().close();
  // gespeicherte Regeln von früher (Gegner „immer Konter“) bleiben unverändert
  p = await page({ 'hfh-cc-sim-v1:cc': JSON.stringify({ oppSpecialty: 'always', calib: 999 }) });
  const old = await p.evaluate(() => { const S = HFH.ccApi().S; return [S.cc.oppWeek, S.cc.oppSpecialty, document.querySelector('#oppSpec').value].join(); });
  ok(old === ',always,always', 'wer schon Regeln gespeichert hat, behält seinen Gegner (' + old + ')');

  // ---------- 3) Hinweis über dem Ergebnis ----------
  await p.evaluate(() => { const A = HFH.ccApi(), S = A.S, T = A.clone(S.profiles.best.teams.find(t => t.fixed === 'b_g_r').team); if (T.coach) delete T.coach.uid; A.linkCoach(T); S.team = T; S.teams[S.cur].team = T; S.runs = 10; A.save(); A.renderAll(); });
  const run = async () => { await p.evaluate(() => HFH.ccApi().runSim()); await p.waitForFunction(() => { const S = HFH.ccApi().S; return S.result && !document.querySelector('#staleNote:not([hidden])'); }, null, { timeout: 120000 }); await p.waitForTimeout(400);
    return p.evaluate(() => { const S = HFH.ccApi().S, w = document.querySelector('#modeWarn'); return { avg: S.result.avg, mode: S.cc.mode || 'cc', opp: S.cc.oppSpecialty, warn: w ? w.innerText.replace(/\s+/g, ' ') : '' }; }); };
  let r = await run(); const base = r.avg;
  ok(!r.warn, 'Club Contest mit Konter: kein Hinweis');
  await p.click('.mode-tabs [data-mode="st"]'); r = await run();
  ok(/Specialty Trial mode \(Block Trial\), not for Club Contest/.test(r.warn) && /Switch to Club Contest/.test(r.warn), 'Specialty Trial: Hinweis mit Knopf über dem Ergebnis');
  await p.click('#modeWarnBtn'); await p.waitForTimeout(300); r = await run();
  ok(r.mode === 'cc' && r.opp === 'always' && !r.warn && Math.abs(r.avg - base) < 1, 'Knopf stellt auf Club Contest zurück und rechnet neu (gleiches Ergebnis wie vorher)');
  await p.selectOption('#oppSpec', 'block'); r = await run();
  ok(/opponent is set to Block\. Your Power specialty does not counter it/.test(r.warn) && r.avg < base, 'Gegner ohne Konter: Hinweis, Ergebnis niedriger (' + Math.round(r.avg / 1e6) + ' statt ' + Math.round(base / 1e6) + ' Mio.)');
  ok(!p.errs.length, 'keine JS-Fehler' + (p.errs.length ? ': ' + p.errs[0] : ''));

  // ---------- 4) Team Coach: Knopf unter dem Ergebnis, Name, PC schonen, Hinweis zu „Apply“ (17.12.2026, Stream-Punkte 25, 31, 33) ----------
  const cta = await p.evaluate(() => { const c = document.querySelector('#impCta'); return c ? c.innerText.replace(/\s+/g, ' ') : ''; });
  ok(/Team Coach/.test(cta) && /Improve this team/.test(cta), 'unter dem Ergebnis steht „Improve this team“');
  await p.click('#impCtaBtn'); await p.waitForTimeout(500);
  const co = await p.evaluate(() => ({ tab: HFH.ccApi().S.tab, head: (document.querySelector('.ai-eb') || {}).innerText || '', stat: (document.querySelector('#ai') || {}).innerText || '', old: /AI Coach/.test(document.body.innerText) }));
  ok(co.tab === 'coach' && /team coach/i.test(co.head) && /6 of 6 starters/.test(co.stat), 'der Knopf öffnet den Team Coach mit genau diesem Team (6 of 6 starters)');
  ok(!co.old, 'nirgends auf der Seite steht noch „AI Coach“');
  const last = await p.evaluate(() => document.querySelectorAll('[data-aistep]').length - 1); await p.click(`[data-aistep="${last}"]`); await p.waitForTimeout(500);
  const full = await p.evaluate(() => { const c = document.querySelector("#aiFull"); return c ? { on: c.checked, txt: c.closest('label').innerText } : null; });
  ok(full && full.on === false && /Full speed/.test(full.txt), 'Schalter „Full speed“ ist da und ab Werk aus');
  ok(!p.errs.length, 'keine JS-Fehler' + (p.errs.length ? ': ' + p.errs[0] : ''));

  await b.close(); server.close();
  console.log(fail ? `\n${fail} FEHLER` : '\nalles ok'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
