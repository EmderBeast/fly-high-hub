#!/usr/bin/env node
/* Zahlen der großen Karte auf der Startseite (wiki/lib/start-daten.js, gebaut von tools/me/start.cjs; 24.12.2026)
   node tools/me/start-daten-test.cjs   (ohne Browser, unter 5 s)
   Geprüft wird, frisch gebaut in einen leeren Ordner:
   - bestes Team und Wert sind die der CC-Seite und der Peak-Meta, nur mit Karten, die es in Global gibt, und kein Spieler steht doppelt drin
   - „Ohne …“: von allen Karten des besten Teams ist es die, ohne die am wenigsten bleibt, gerechnet wie „Dein Team“. Ein neues, stärkeres Bestteam oder neue Regeln im Simulator machen die
     Teams ohne sie nicht stärker (bis 24.12.2026 stand in Club Contest eine feste Zahl da)
   - der Test-Stand ist der aus teams/tested.json
   - „Dein Team“ (team() in wiki/lib/start.js) ist die Rechnung von „Für dich“, bei jedem Gegner und mit jedem Konto nie mehr als das beste Team, und der nächste Schritt
     bringt immer etwas
   - die Reihenfolge der Schulen und ihre Specialty sind die der CC-Seite
   - Startseite und me/data.js im Repo gehören zusammen (Kennung), und die Datei bleibt klein */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), rd = (p, w = ROOT) => fs.readFileSync(path.join(w, p), 'utf8');
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t); };
const lies = (p, w) => { const x = {}; x.window = x; vm.runInNewContext(rd(p, w), x); return x; };

const ziel = fs.mkdtempSync(path.join(os.tmpdir(), 'start-daten-'));
require('child_process').execFileSync(process.execPath, [path.join(ROOT, 'tools/me/build.cjs'), ziel], { stdio: 'pipe' });
const D = lies('me/data.js', ziel).HFHME, Z = lies('wiki/lib/start-daten.js', ziel).HFH_START; fs.rmSync(ziel, { recursive: true });
const L = require('./lib.cjs'), C = L.cc(require('../cc-seite.cjs')(rd)), SAVE = require(path.join(ROOT, 'me/sparen.js')), T = JSON.parse(rd('teams/tested.json'));
const heute = new Date(), da = new Map(D.rel.chars.map(x => [x[0], x[1]])), global = id => !da.has(id) || !!da.get(id) && da.get(id) <= heute.toISOString();
const figur = id => (D.cards[id] || [String(id)])[0].split(' ')[0], name = id => (D.cards[id] || [id])[0], nr = Object.keys(D.cards).map(Number).filter(id => /^[NR]$/.test(D.cards[id][1]));
// wiki/lib/start.js ohne Browser: gebraucht wird nur HFHStart.team
const START = (() => { const x = { document: { addEventListener() {} }, addEventListener() {}, localStorage: { getItem: () => null, setItem() {} } }; x.window = x; vm.runInNewContext(rd('wiki/lib/start.js'), x); return x.HFHStart; })();
const meins = ids => { const O = new Set([...ids, ...nr].filter(Boolean)), P = SAVE.overview(D, 'gl', O, heute); return { P, e: START.team(D, Z, P) }; };
const WER = { r: 'Receive', p: 'Power', q: 'Quick', b: 'Block', atk: 'Angriff', def: 'Abwehr' };
const team = (k, x) => { ok(x.t.length === 7 && x.t.every(global) && new Set(x.t.map(figur)).size === 7, `${WER[k]}: sieben verschiedene Spieler, alle in Global (${x.t.map(name).join(', ')})`);
  ok(x.ok && x.ok[0] > 0 && x.ok[0] <= x.ok[1], `${WER[k]}: Test-Stand ${x.ok && x.ok.join(' von ')}`); };

// ---------------------------------------------------------------- Club Contest
for (const b of ['r', 'p', 'q', 'b']) {
  const x = Z.cc[b], best = C.bestAvg.tabs['b_g_' + b], B = D.cc.best['b_g_' + b]; team(b, x);
  ok(Math.abs(x.v - best.perfect / 1e6) <= .05 && x.t.join() === [...B.s, B.li].join(), `${WER[b]}: ${x.v} Mio und Aufstellung wie auf der CC-Seite`);
  // „Ohne …“ noch einmal aus den Daten: je Karte dasselbe Team mit dem besten Ersatz, den es in Global gibt, oder ein anderes, dem nichts fehlt, auch aus den Tierlisten
  const im = t => [...t.s, t.li, ...t.b].filter(Boolean), sk = (D.cc.skala || { gl: {} }).gl[b] || 1, liste = [[D.cc.gl, sk], [D.cc.jp, sk * D.cc.jpTop[b]]].flatMap(([l, f]) => l.filter(r => r[1] !== 'L' && r[11].includes(b)).map(r => [[...r[5], ...r[6], r[7], ...r[10]].filter(Boolean), (r[9][b] || 0) * f])).filter(([ids]) => ids.every(global));
  const rest = id => Math.max(...liste.filter(([ids]) => !ids.includes(id)).map(y => y[1]), ...(D.cc.teams || []).filter(t => t.o === b && t.v > 0 && im(t).every(y => y === id || global(y))).map(t => { if (!im(t).includes(id)) return t.v; const a = t.al[id], i = a.findIndex((y, n) => n % 2 === 0 && (!y || global(y))); return t.v * (1 + Math.min(0, a[i + 1]) / 100); })) * x.m;
  const R = [...new Set([...B.s, B.li, ...B.bench])].filter(Boolean).map(id => [id, rest(id)]).sort((p, q) => p[1] - q[1]);
  ok(x.o && Math.abs(x.o[2] - R[0][1]) < .15 && Math.abs(rest(x.o[0]) - R[0][1]) < .15 && x.o[2] < x.v && x.o[1] === name(x.o[0]), `${WER[b]}: am meisten fehlt ${name(R[0][0])}, ohne sind es ${R[0][1].toFixed(1)} Mio (danach ${R.slice(1, 4).map(y => name(y[0]) + ' ' + y[1].toFixed(1)).join(', ')})${x.o ? '' : ' – steht nicht da'}`);
  ok(x.m * 100 <= x.v * 1.01 && x.m * 100 >= x.v * ((D.cc.teams || []).length ? .99 : .7), `${WER[b]}: 100 % in „Für dich“ sind ${(x.m * 100).toFixed(1)} Mio, das beste Team schafft ${x.v}`);
  // Konten: genau das beste Team, alle Global-Karten, alle ohne die Karten des besten Teams (bis auf eine) und ein leeres
  const best7 = [...B.s, B.li, ...B.bench], alle = Object.keys(D.cards).map(Number).filter(global), zeig = [];
  const falsch = [['das beste Team', best7], ['alle Karten', alle], ['alle ohne das beste Team', alle.filter(id => !best7.includes(id) || id === B.s[0])], ['keine', []]].filter(([n, ids]) => {
    const { P, e: { [b]: e } } = meins(ids), l = P.cc.best; zeig.push(`${n}: ${e.v == null ? 'noch kein Team' : e.v.toFixed(0) + ' Mio'}${e.w.length ? `, dann ${e.x.toFixed(0)} mit ${e.n.join(' + ')}` : ''}`);
    return !(l ? Math.abs(e.v - l.per[b] * x.m) < 1e-6 : e.v === null) || e.v > x.v * 1.03 || e.w.length !== e.n.length || e.w.some(id => ids.includes(id)) || e.w.length > 0 && !(e.x > (e.v || 0) * 1.01 && e.x <= x.v * 1.03); });
  ok(!falsch.length, `${WER[b]}: „Dein Team“ ist die Rechnung von „Für dich“ (${zeig.join('; ')})${falsch.length ? ' FALSCH: ' + falsch.map(y => y[0]) : ''}`);
}
// Zufällige Konten ohne N- und R-Karten, viele davon fast leer: „Für dich“ und die Startseite raten nur zu Karten, die es in Global gibt oder deren Banner feststeht. Geht noch kein Team,
// steht bei jedem Gegner das, dem am wenigsten fehlt, und es ist auch gegen ihn gebaut
{ const plan = new Set(D.rel.gl.filter(b => b[1] >= heute.toISOString().slice(0, 16)).flatMap(b => b[4])), kommt = id => global(id) || plan.has(id), alle = Object.keys(D.cards).map(Number).filter(id => global(id) && !/^[NR]$/.test(D.cards[id][1]));
  const ohne = [], falsch = []; let z = 7, nah = 0, rat = 0; const zufall = () => (z = z * 48271 % 2147483647) / 2147483647;
  for (let i = 0; i < 60; i++) { const O = new Set(alle.filter(() => zufall() < .03 + i % 6 * .06)), P = SAVE.overview(D, 'gl', O, heute), e = START.team(D, Z, P);
    for (const k of ['cc', 'atk', 'def']) for (const ids of [...P[k].gains.map(g => [g.id]), ...P[k].near.map(r => r.miss), ...P[k].close.map(r => r.miss)]) { rat++; if (!ids.every(kommt)) falsch.push([k, ids.filter(id => !kommt(id)).map(name)]); }
    if (P.cc.best) continue; ohne.push(i);
    for (const b of ['r', 'p', 'q', 'b']) { const c = P.cc.closeBy[b], x = e[b]; nah++; if (!c || c.nur !== b || c.miss.some(id => O.has(id)) || P.cc.close.some(r => r.nur === b && r.miss.length < c.miss.length) || x.v !== null || Math.abs(x.x - c.v * Z.cc[b].m) > 1e-6 || x.w.join() !== c.miss.join()) falsch.push([b, x, c && c.v]); } }
  ok(!falsch.length && rat > 200 && ohne.length > 10 && nah > 10, `60 zufällige Konten, ${ohne.length} noch ohne Team: Alle ${rat} Vorschläge brauchen nur Karten, die man bekommen kann, und das nächste Team gilt für den richtigen Gegner (${nah})${falsch.length ? ' FALSCH: ' + JSON.stringify(falsch.slice(0, 3)) : ''}`); }
// Wer auch Karten hat, die es nur in Japan gibt: Auf der Startseite zählen sie nicht mit, sonst stünde „Dein Team“ über dem besten Global-Team
{ const alles = Object.keys(D.cards).map(Number), wert = O => { const e = START.team(D, Z, SAVE.overview(D, 'gl', O, heute)); return Object.keys(WER).map(k => e[k].v); }, mit = wert(new Set(alles)), nur = wert(new Set(alles.filter(global))), best = Object.keys(WER).map(k => (Z.cc[k] || Z.pk[k]).v);
  ok(alles.length > alles.filter(global).length && mit.join() === nur.join() && mit.every((v, i) => v <= best[i] * 1.03), `Karten nur aus Japan zählen nicht mit: ${Object.values(WER).map((n, i) => `${n} ${mit[i].toFixed(0)}`).join(', ')}`); }
// Ein neues Bestteam, das ein Viertel mehr Punkte macht: Bis es gemessen ist, schaffen alle Teams in den Daten in Prozent weniger (rutsch in lib.cjs), in Punkten aber genau so viel wie vorher
{ const X = JSON.parse(JSON.stringify(D)), Y = JSON.parse(JSON.stringify(C)); X.cc.teams.forEach(t => { for (const k of ['v', 'r']) if (t[k]) t[k] /= 1.25; }); for (const b in X.cc.skala.gl) { X.cc.skala.gl[b] /= 1.25; Y.bestAvg.tabs['b_g_' + b].perfect *= 1.25; Y.bestAvg.tabs['b_g_' + b].avg *= 1.25; }
  const S = require('./start.cjs').start({ D: X, C: Y, avg: L.listAvg(C), stand: { cc: () => null, peak: () => [] }, week: [] }).cc;
  ok(['r', 'p', 'q', 'b'].every(b => S[b].v > Z.cc[b].v * 1.24 && S[b].o[0] === Z.cc[b].o[0] && Math.abs(S[b].o[2] - Z.cc[b].o[2]) < .15), `ein neues Bestteam mit 25 % mehr Punkten ändert nichts daran, was ohne die Karte geht (${['r', 'p', 'q', 'b'].map(b => `${S[b].o[2]} statt ${Z.cc[b].o[2]}`).join(', ')})`); }
// ---------------------------------------------------------------- Peak
for (const k of ['atk', 'def']) {
  const x = Z.pk[k], G = D.peak[k].filter(t => t.g === 1), B = G.reduce((a, t) => (t.sc > a.sc ? t : a)); team(k, x);
  ok(x.v === B.sc && x.t.join() === [...B.s, B.li].join() && x.v > 50 && x.v <= 100, `${WER[k]}: ${x.v} % ist das beste Global-Team der Peak-Meta`);
  // „Ohne …“ noch einmal aus den Daten: je Karte dasselbe Team mit dem besten Ersatz, den es in Global gibt, oder ein anderes, dem nichts fehlt. Gezeigt wird die, ohne die am wenigsten bleibt.
  // Bis 24.12.2026 zählten nur fertige Teams, da standen „ohne Hirugami WS 48 %“ und „ohne Kenma TE 35 %“
  const im = t => [...t.s, ...(t.e || []), ...(t.bench || t.b), t.li].filter(Boolean), geht = (t, id) => im(t).every(y => y === id || global(y)), rest = id => Math.max(...G.filter(t => geht(t) && !im(t).includes(id)).map(t => t.sc),
    ...((D.peak.ersatz || {}).teams || []).filter(t => t.o === k && t.v > 0 && geht(t, id)).map(t => { if (!im(t).includes(id)) return t.v; const a = t.al[id], i = a.findIndex((y, n) => n % 2 === 0 && (!y || global(y))), f = 1 + Math.min(0, a[i + 1]) / 100; return SAVE.siegquote(SAVE.abstand(t.v) + Math.log(f)); }));
  const R = [...new Set([...B.s, ...B.e, B.li])].filter(Boolean).map(id => [id, rest(id)]).sort((a, b) => a[1] - b[1]);
  ok(x.o && x.o[0] === R[0][0] && Math.abs(x.o[2] - R[0][1]) < 0.06 && x.o[2] < x.v && x.o[1] === name(x.o[0]), `${WER[k]}: am meisten fehlt ${name(R[0][0])}, ohne sind es ${R[0][1].toFixed(1)} % (danach ${R.slice(1, 4).map(y => name(y[0]) + ' ' + y[1].toFixed(1)).join(', ')})${x.o ? '' : ' – steht nicht da'}`);
  const P = SAVE.overview(D, 'gl', new Set([...B.s, ...B.e, B.li, ...B.bench, ...nr].filter(Boolean)), heute); ok(P[k].best && P[k].best.sc === x.v, `${WER[k]}: wer diese Karten hat, sieht bei „Dein Team“ dieselben ${P[k].best && P[k].best.sc} %`);
}
// ---------------------------------------------------------------- Drumherum
const tested = JSON.stringify(T); for (const b of ['r', 'p', 'q', 'b']) ok(tested.includes(`b_g_${b}`), `Test-Stand kennt b_g_${b}`);
const week = JSON.parse(/const CC_WEEK = (\[\[[\s\S]*?\]\]);/.exec(rd('cc/index.html'))[1].replace(/'/g, '"')), order = JSON.parse(/CC_ORDER = (\[[^\]]+\])/.exec(rd('wiki/lib/wiki.js'))[1]);
ok(Z.opp.length === 8 && order.every((s, i) => week[i][0] === s && week[i][1][0] === Z.opp[i]), `acht Schulen in derselben Reihenfolge wie auf der CC-Seite (${Z.opp})`);
ok(Array.isArray(Z.given) && Z.given.includes('KORAI') && Z.given.join() === C.given.join(), `beim Vornamen heißen dieselben Spieler wie im CC-Simulator (${Z.given.join(', ')})`);
const { made, ...rest } = lies('me/data.js').HFHME, hier = lies('wiki/lib/start-daten.js').HFH_START;
ok(hier.sig === crypto.createHash('sha1').update(JSON.stringify(rest)).digest('hex').slice(0, 8), 'wiki/lib/start-daten.js und me/data.js gehören zusammen (sonst: node tools/me/build.cjs)');
ok(rd('wiki/lib/start-daten.js').length < 2500, `die Datei bleibt klein (${rd('wiki/lib/start-daten.js').length} Zeichen)`);
console.log(bad ? `\n${bad} Fehler` : '\nAlles ok'); process.exit(bad ? 1 : 0);
