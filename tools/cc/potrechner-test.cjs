// CC-Sim, Potential-Rechner (23.12.2026): Reihenfolge nach dem Match, Spieler weglassen, „Nur Inventar | Mit ausgerüsteten Teilen“ mit
// Schutz einzelner Spieler, „Alle Potentials des Teams ablegen“ mit Rückgängig, und dass „Anziehen“ und ein zweiter Import sich merken,
// wer welches Teil trägt.
// Run: node tools/cc/potrechner-test.cjs [hub-root]   (braucht playwright). Ohne private Daten: 14 erfundene Spieler mit 77 Teilen,
// 30 freie dazu, als Scan-Datei über HFH.ccApi().scanImport, so wie cc/kontotake.js sie nach dem Umrechnen übergibt.
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };

// ---- das Konto: Zufall mit festem Startwert, zwei Läufe sind gleich
let seed = 20261223; const rnd = () => { seed ^= seed << 13; seed >>>= 0; seed ^= seed >>> 17; seed ^= seed << 5; seed >>>= 0; return seed / 4294967296; };
const SLOTS = ['I', 'II', 'III', 'IV', 'V', 'VI'], ROLE = {
  S: [['Precise Set', 'Setter Dump'], { II: 'Set', IV: 'Receive', VI: 'Set' }, ['SetFlat', 'SetPct', 'Awareness', 'ServeFlat', 'Strength']],
  WS: [['Status EnH.', 'Power Vibe'], { II: 'Power', IV: 'Receive', VI: 'Power' }, ['PowerFlat', 'PowerPct', 'Strength', 'AtkTech', 'ReceiveFlat']],
  MB: [['Precise Block', 'Block Movement'], { II: 'Quick', IV: 'Block', VI: 'Block' }, ['BlockFlat', 'BlockPct', 'QuickFlat', 'QuickPct', 'Strength']],
  Li: [['Supreme Receive', 'Assist Receive'], { II: 'Awareness', IV: 'Receive', VI: 'Receive' }, ['ReceiveFlat', 'ReceivePct', 'Reflex', 'Spirit', 'SaveFlat']] };
const piece = (role, slot, set, lv) => {
  const [, main, pool] = ROLE[role], subs = pool.slice().sort(() => rnd() - .5).slice(0, 4), rolls = {}; subs.forEach(k => { rolls[k] = 1; });
  for (let n = lv / 3; n > 0; n--) rolls[subs[Math.floor(rnd() * 4)]]++;
  return { slot, set, lv, main: main[slot] || (slot === 'III' ? 'Serve' : slot === 'V' ? 'Receive' : null), rolls };
};
// Feld 1 bis 6, Libero, Bank; dazu zwei Spieler außerhalb des Teams, die auch Teile tragen
const TEAM = [[5602, 'S'], [5701, 'WS'], [5203, 'MB'], [5503, 'WS'], [5201, 'WS'], [5601, 'MB'], [5101, 'Li'], [5902, 'S'], [5004, 'WS'], [5502, 'WS'], [1601, 'WS'], [1507, 'MB']], OUT = [[1201, 'S'], [2605, 'WS']];
const player = ([id, role], n) => ({ id, lv: 80, stars: 6, skills: { S1: 3, S2: 3, S3: 3, S4: 4 }, memory: null, pots: SLOTS.slice(0, n).map((s, j) => piece(role, s, ROLE[role][0][j < 4 ? 0 : 1], rnd() < .6 ? 12 : 9)) });
const SCAN = { hfhscan: 1, src: 'mitschnitt', players: [...TEAM.map(x => player(x, 6)), player(OUT[0], 3), player(OUT[1], 2)], pots: Array.from({ length: 30 }, (_, i) => piece(Object.keys(ROLE)[i % 4], SLOTS[i % 6], ROLE[Object.keys(ROLE)[i % 4]][0][i % 2], [6, 9, 12][i % 3])) };
const WORN = 77, ALL = WORN + 30;

(async () => {
  await new Promise(k => server.listen(0, '127.0.0.1', k)); const BASE = `http://127.0.0.1:${server.address().port}`;
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: 'de-DE', serviceWorkers: 'block' });
  const p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e.message || e)));
  await p.addInitScript(() => { try { localStorage.setItem('hfh-cc-sim-v1:tutOff', 'true'); localStorage.setItem('hfh:lang', 'de'); } catch (e) {} });
  await p.goto(BASE + '/cc/index.html#lineup', { waitUntil: 'load' });
  await p.waitForFunction(() => window.HFH && HFH.ccApi && HFH.ccApi().S && document.getElementById('sbPick'), null, { timeout: 60000 }); await p.waitForTimeout(800);
  // wer trägt was: Zahl der Teile, getragene, und die Träger als Text zum Vergleichen
  const gear = () => p.evaluate(() => { const l = HFH.ccApi().rcPieces(), on = l.filter(x => x.src === 'eq'); return { all: l.length, worn: on.length, who: on.map(x => x.uid + '@' + x.char).sort().join() }; });
  const load = () => p.evaluate(o => HFH.ccApi().scanImport(o), SCAN);
  await load(); let g = await gear(); ok(g.all === ALL && g.worn === WORN, `Import: ${g.all} Teile, ${g.worn} getragen`);
  await load(); g = await gear(); ok(g.all === ALL && g.worn === WORN, `derselbe Import noch einmal: ${g.all} Teile, weiter ${g.worn} getragen`);
  await p.evaluate(o => HFH.ccApi().scanImport(o), { hfhscan: 1, src: 'mitschnitt', players: SCAN.players }); g = await gear();
  ok(g.all === ALL && g.worn === WORN, `eine Datei nur mit den Spielern: kein Teil doppelt (${g.all})`);
  await p.evaluate(ids => { const A = HFH.ccApi(), T = A.S.team, P = i => A.clone(A.S.roster[ids[i]]); for (let i = 0; i < 6; i++) T.slots[i + 1] = P(i); T.libero = P(6); T.liberoFor = 'MB'; T.bench = [7, 8, 9, 10, 11].map(P).concat(null);
    T.subs = [{ afterRally: 3, out: ids[4], in: ids[8] }, { afterRally: 7, out: ids[0], in: ids[7] }]; A.save(); A.renderAll(); A.setNav('rcalc'); }, TEAM.map(x => x[0]));
  await p.waitForSelector('.rcalc');
  const has = s => p.locator(s).count().then(n => n > 0), set = async (g, v) => { await p.click(`[data-rcg="${g}"][data-rcv="${v}"]`); };
  const calc = async () => { await p.click('#rcGo'); await p.waitForSelector('#rcOut .rc-card', { timeout: 60000 }); await p.waitForTimeout(150); };
  await set('mode', 'team'); await p.click('[data-rcset="team"]');
  // „Nach Vorrang“ und sofort „Berechnen“, die Matches für die Reihenfolge laufen da noch
  await p.evaluate(() => { document.querySelector('[data-rcg="order"][data-rcv="prio"]').click(); document.querySelector('#rcGo').click(); });

  // ---- 1. Reihenfolge nach dem Match
  const play = await p.waitForFunction(() => { const l = [...document.querySelectorAll('.rc-prl li')].map(x => x.innerText.replace(/\s+/g, ' ')); return l.length === 12 && /bleibt/.test(l.join()) ? l : null; }, null, { timeout: 60000 }).then(h => h.jsonValue(), () => null);
  const stay = l => /bleibt|kommt/.test(l), pct = l => +((l.match(/([\d,]+) % vom Score/) || [0, '0'])[1].replace(',', '.'));
  const on = (play || []).filter(stay), off = (play || []).filter(l => !stay(l));
  ok(play && play.slice(0, on.length).every(stay) && on.every((l, i) => !i || pct(on[i - 1]) >= pct(l)) && off.every((l, i) => !i || pct(off[i - 1]) >= pct(l)), `Vorrang: erst wer bis zum Ende spielt (${on.length}), dann der Rest, je nach Anteil am Score`);
  ok(play && /vom Libero ersetzt/.test(play.join()) && /nur Bank/.test(play.join()) && /geht nach Rallye 3/.test(play.join()) && /kommt nach Rallye 7/.test(play.join()), 'je Spieler Anteil und Status (bleibt, geht/kommt nach Rallye n, vom Libero ersetzt, nur Bank)');
  ok(await p.waitForSelector('#rcOut .rc-card', { timeout: 20000 }).then(() => true, () => false), '„Berechnen“, während diese Matches noch laufen: rechnet gleich danach');

  // ---- 2. Spieler weglassen
  const sel = () => p.evaluate(() => document.querySelectorAll('.rc-prl li').length);
  if (await has('[data-rcless]')) {
    await p.click('[data-rcless="out"]'); const a = await sel(); await p.click('[data-rcless="out"]'); const z = await sel(); ok(a === 10 && z === 12, `„Ohne Ausgewechselte“: ${a} Spieler, noch einmal: wieder ${z}`);
    await p.click('[data-rcless="li"]'); const l = await sel(); await p.click('[data-rcless="li"]'); ok(l < 12 && await sel() === 12, `„Ohne den vom Libero ersetzten“: ${l}`);
    await p.click('[data-rcless="few"]'); const f = await sel(); await p.click('[data-rcless="few"]'); const y = await sel(); ok(f < l && y === 12, `„Ohne Spieler mit wenig Punkten“ (unter 1 %, auch reine Bank): ${f}, noch einmal: ${y}`);
    await p.click('[data-rcless="li"]'); await p.click('[data-rcless="few"]'); await p.click('[data-rcless="few"]'); const x = await sel(); await p.click('[data-rcless="li"]'); ok(x === l && await sel() === 12, `zwei Schnellwahlen: nur die eine zurück lässt die andere stehen (${x})`);
  } else ok(false, 'Schnellwahl „Ohne …“ fehlt');

  // ---- 3. nur Inventar oder auch ausgerüstete Teile, mit Schutz
  const from = () => p.evaluate(() => { const R = HFH.ccApi().rcRes(), on = new Map(HFH.ccApi().rcPieces().map(x => [x.uid, x.src === 'eq' ? x.char : null])), used = []; let other = 0, out = 0;
    R.ids.forEach((id, i) => R.cfg[i].pick.forEach(q => { if (!q) return; used.push(q.uid); const w = on.get(q.uid); if (w && w !== id) { other++; if (!R.ids.includes(w)) out++; } })); return { other, out, twice: used.length - new Set(used).size, empty: R.cfg.reduce((n, x) => n + x.pick.filter(q => !q).length, 0) }; });
  let r;
  if (await has('[data-rcoth]')) {
    await p.click('[data-rcoth="0"]'); await calc(); r = await from(); ok(!r.other && !r.twice && !r.empty, `„Nur Inventar“: ${r.other} Teile von anderen, ${r.twice} doppelt, ${r.empty} Plätze leer`);
    await p.click('[data-rcoth="1"]'); await p.click('[data-rckall="1"]'); await calc(); r = await from(); ok(r.other > 0 && !r.out && !r.twice, `„Mit ausgerüsteten Teilen“, alle außerhalb geschützt: ${r.other} im Team getauscht, ${r.out} von außerhalb`);
    await p.click('[data-rckall="0"]'); await calc(); r = await from(); ok(!r.twice, `ohne Schutz: ${r.out} Teile von außerhalb, ${r.twice} doppelt`);
  } else { ok(false, 'Reiter „Nur Inventar | Mit ausgerüsteten Teilen“ fehlt'); await calc(); }
  const loss = await p.evaluate(() => { const R = HFH.ccApi().rcRes(), l = R.ids.map((id, i) => R.cfg[i].v - R.cur[i]), cards = [...document.querySelectorAll('#rcOut .rc-card')].map(x => x.innerText); return { lose: l.filter(v => v < -0.05).length, shown: cards.filter(t => /−\d/.test(t)).length }; });
  ok(loss.shown >= loss.lose, `wer Teile abgibt, steht mit Minus da (${loss.lose} Verlierer, ${loss.shown} Karten mit Minus)`);

  // ---- „Anziehen“ merkt sich den Träger, danach ist nichts mehr zu holen
  const more = () => p.evaluate(() => { const R = HFH.ccApi().rcRes(); return Math.max(...R.ids.map((id, i) => R.cfg[i].v - R.cur[i])); });
  const m0 = await more(); await p.click('#rcEqAll'); await p.waitForTimeout(400); g = await gear(); await calc(); const m1 = await more();
  ok(g.all === ALL && g.worn >= WORN - 5 && m1 < 1 && m1 < m0, `„Alle anziehen“: ${g.all} Teile, ${g.worn} getragen; noch einmal gerechnet bringt höchstens ${m1.toFixed(1)} % (vorher ${m0.toFixed(1)} %)`);

  // ---- 5. alles ablegen, nur beim aktuellen Team, mit Rückfrage und Rückgängig
  await p.evaluate(() => { HFH.ccApi().setNav('inv'); }); await p.waitForTimeout(200); await p.click('[data-ivtab="pot"]'); await p.waitForTimeout(200);
  if (await has('[data-ivclr="ask"]')) {
    const was = await gear(); await p.click('[data-ivclr="ask"]'); const q = await p.locator('.iv-clr').innerText(); const mid = await gear();
    await p.click('[data-ivclr="yes"]'); await p.waitForTimeout(200); const z = await gear(), left = await p.evaluate(ids => HFH.ccApi().rcPieces().filter(x => x.src === 'eq' && ids.includes(x.char)).length, TEAM.map(x => x[0]));
    ok(/\d+ Teile von 12 Spielern ablegen\?/.test(q) && mid.who === was.who && !left && z.worn > 0 && z.all === ALL, `„Alle Potentials des Teams ablegen“: erst die Frage (${q.replace(/\s+/g, ' ')}), dann trägt das Team ${left} Teile, die anderen behalten ihre ${z.worn}`);
    // inzwischen ein Teil gesperrt, das nicht dazugehört: „Rückgängig“ bleibt möglich und nimmt die Sperre nicht mit weg
    const lk = await p.evaluate(ids => { const A = HFH.ccApi(), l = A.S.profiles[A.S.prof].pots.list, q = l.find(x => !x.lock && x.char && !ids.includes(x.char)); q.lock = true; A.save(); A.renderAll(); return q.uid; }, TEAM.map(x => x[0]));
    await p.click('[data-ivclr="undo"]'); await p.waitForTimeout(200); ok((await gear()).who === was.who, 'Rückgängig: jedes Teil wieder beim selben Spieler');
    ok(await p.evaluate(uid => { const A = HFH.ccApi(); return A.S.profiles[A.S.prof].pots.list.find(x => x.uid === uid).lock === true; }, lk), 'die inzwischen gesetzte Sperre eines anderen Teils bleibt');
  } else ok(false, '„Alle Potentials des Teams ablegen“ fehlt');
  ok(!errs.length, 'keine Seitenfehler' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); server.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
