#!/usr/bin/env node
// Peak: Teamstärke in Freundschaftsspielen (Regel friendBand, 02.01.2027, ab Werk aus). Aus 309 Matches: außerhalb des Bandes der
// Spieltabelle powercanwin gewinnt die stärkere Seite (257 von 257). Prüft: aus, im Band, im echten Peak und ohne Teamstärken ist jedes
// Match Zug für Zug wie vorher, außerhalb gewinnt die stärkere Seite, egal auf welcher Seite sie steht.
//   node tools/peak/friendband-test.cjs [--root <Hub-Ordner>]
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const args = process.argv.slice(2), ri = args.indexOf('--root');
const ROOT = path.resolve(ri >= 0 ? args[ri + 1] : path.join(__dirname, '..', '..'));
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };

function loadPeak() {
  const c = {console}; c.window = c; c.self = c; c.globalThis = c; c.navigator = {}; vm.createContext(c);
  const dir = path.join(ROOT, 'peak'), page = require('../peak-seite.cjs')(dir);
  const script = mark => { const i = page.indexOf(mark); if (i < 0) throw new Error('peak/index.html: ' + mark + ' nicht gefunden'); return page.slice(page.lastIndexOf('>', i) + 1, page.indexOf('</script>', i)); };
  vm.runInContext(script('window.HFH = window.HFH || {};'), c, {filename: 'peak-bundle.js'});
  vm.runInContext(script('/* HFH Peak Challenge – PvP match'), c, {filename: 'peak-pvp.js'});
  vm.runInContext(script('window.HFH_RAW = '), c, {filename: 'peak-data.js'});
  for (const f of ['peak-meta-time.js', 'peak-sub-fix.js', 'peak-meta-res.js', 'peak-meta-cal.js']) vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), c, {filename: f});
  return {HFH: c.HFH, D: c.HFH.loadData(c.HFH_RAW), M: c.PEAK_META, CHEER: c.HFH.cheerTeam(c.HFH.cheerMax())};
}
const K = loadPeak(), P = K.HFH.PVP;


const atk = K.M.atk.map(x => x.team), def = K.M.def.map(x => x.team), T = t => Object.assign({}, t, {cheer: K.CHEER}), N = 60;
ok(P.defaults().friendBand === false, 'ab Werk aus');
for (const k of ['block', 'bad', 'normal', 'serve']) ok(P.strTabs[k].length === 4 && P.strTabs[k].every(r => Math.abs(r.reduce((a, b) => a + b, 0) - 1) < 0.006), `${k}: Zeilen vollständig, Summe 1`);
const run = (r, region) => { const o = {A: 0, B: 0, a: 0, b: 0, all: ''}; for (let i = 0; i < N; i++) { const m = new K.HFH.PvP(K.D, T(atk[i % atk.length]), T(def[(i * 3) % def.length]), Object.assign({}, K.M.rules, {region}, r), 100 + i, {}), w = m.run(), x = w.win ? 'A' : 'B'; o[x]++; o.a += m.A.points.us; o.b += m.B.points.us; o.all += x + m.A.points.us + m.B.points.us + ' '; } return o; };
const on = (a, b, x) => Object.assign({friendBand: true, matchType: 'friendly', strA: a, strB: b}, x), base = run({}, 'gl').all;
ok(run(on(250000, 200000, {friendBand: false}), 'gl').all === base, 'aus: wie vorher');
ok(run(on(209000, 200000), 'gl').all === base, 'im Band: wie vorher');
ok(run(on(250000, 200000, {matchType: 'peak'}), 'gl').all === base, 'echtes Peak: wie vorher');
ok(run(on(250000, 0), 'gl').all === base, 'nur eine Teamstärke bekannt: wie vorher');
{ const b = P.friendBand, glob = [...atk, ...def].filter(t => !K.HFH.isJpTeam(t)), m = (g, w) => new K.HFH.PvP(K.D, T(g[0]), T(g[g.length - 1]), Object.assign({}, K.M.rules, on(212000, 200000), {region: w}), 1, {}).str;
  const g = glob.length ? glob : null; ok(b.gl === 9950 && b.jp === 15900 && m(atk, 'jp') === null && (!g || m(g, 'gl') !== null), `12 000 Punkte: in Japan im Band, in Global nicht (${glob.length} Global-Teams)`); }
{ const s = run(on(260000, 200000), 'gl'), w = run(on(200000, 260000), 'gl'), e = run(on(317000, 300000), 'gl');
  ok(s.A === N && s.b / N < 1, `stärkerer Angreifer gewinnt ${s.A} von ${N}, Gegner macht ${(s.b / N).toFixed(2)} Punkte`);
  ok(w.B === N && w.a / N < 1, `stärkere Abwehr gewinnt ${w.B} von ${N}, Angreifer macht ${(w.a / N).toFixed(2)} Punkte`);
  ok(e.A >= N * 0.9, `knapp außerhalb bei hoher Teamstärke: ${e.A} von ${N}, Gegner ${(e.b / N).toFixed(2)} Punkte`); }
console.log(bad ? bad + ' Fehler' : 'alles ok'); process.exit(bad ? 1 : 0);
