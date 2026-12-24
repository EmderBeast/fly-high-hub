#!/usr/bin/env node
// Zwei Match-Regeln des Peak-Tabs (24.12.2026), in HFH.PvP (peak/index.html) und in der Match-Ansicht (peak/peak-pvpg.js):
//  1. „Das Blockergebnis ist mindestens NORMAL“ (Aone SSR R4, Tsukishima Practice SR R4): Aus einem Ball, der am Block vorbeigeht oder schlecht
//     berührt wird, wird eine Berührung mit Qualität NORMAL, nie ein gestoppter Ball; ein von sich aus gestoppter Ball bleibt gestoppt.
//     Beleg: 7 von 7 Blocks in 8 mitgeschnittenen Freundschaftsspielen. Schalter wie im Rechenkern: noLossTouch.
//  2. Eine gespeicherte Abwehr spielt ohne die Wahl des Angreifers: „Choose Spiker“ und „wer führt den Block“ (attackRest, blockLead) gelten nur für den Herausforderer.
//
//   node tools/peak/block-regel-test.cjs [--root <Hub-Ordner>]
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const args = process.argv.slice(2), opt = n => { const i = args.indexOf(n); return i < 0 ? null : args[i + 1]; };
const ROOT = path.resolve(opt('--root') || path.join(__dirname, '..', '..')), dir = path.join(ROOT, 'peak'), page = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
const c = {console}; c.window = c; c.self = c; c.globalThis = c; c.navigator = {}; vm.createContext(c);
const script = mark => { const i = page.indexOf(mark); if (i < 0) throw new Error('peak/index.html: ' + mark + ' nicht gefunden'); return page.slice(page.lastIndexOf('>', i) + 1, page.indexOf('</script>', i)); };
for (const [m, f] of [['window.HFH = window.HFH || {};', 'peak-bundle.js'], ['/* HFH Peak Challenge – PvP match', 'peak-pvp.js'], ['window.HFH_RAW = ', 'peak-data.js']]) vm.runInContext(script(m), c, {filename: f});
for (const f of ['peak-meta-time.js', 'peak-sub-fix.js', 'peak-meta-res.js', 'peak-meta-cal.js', 'peak-pvpg.js']) vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), c, {filename: f});
const HFH = c.HFH, D = HFH.loadData(c.HFH_RAW), M = c.PEAK_META, CHEER = HFH.cheerTeam(HFH.cheerMax()), T = x => Object.assign({}, x.team, {cheer: CHEER});
let fails = 0; const ok = (b, s) => { console.log((b ? 'ok   ' : 'FAIL ') + s); if (!b) fails++; };
const drive = m => { const g = m.runG(); let q = g.next(); while (!q.done) q = g.next(q.value.def); return q.value; }, WAYS = {'HFH.PvP': m => m.run(), 'Match-Ansicht': drive};

// 1. jeder Block der Abwehr bekommt den Effekt; „gewürfelt“ ist, was derselbe Wurf ohne ihn ergibt
function blocks(way, on, force) {
  const seen = [], cal = HFH.PVP.cal; let last = null, u = null;
  for (const a of M.atk.filter((_, i) => i % 12 === 0)) for (let s = 0; s < 6; s++) {
    const m = new HFH.PvP(D, T(a), T(M.def[0]), M.rules, 400 + s); m.B.cc.noLossTouch = on;
    m.B.on('blockStart', ctx => { if (force) ctx.forceNoLoss = true; });
    HFH.PVP.cal = (k, r) => { const p = cal(k, r); if (k === 'block') { last = p; u = null; } return p; };
    const rng = m.rng; m.rng = () => { const v = rng(); if (last && u === null) u = v; return v; };
    m.B.on('blockEnd', x => { const p = last; last = null; seen.push({roll: u < p[0] ? 'vorbei' : u < p[0] + p[1] ? 'schlecht' : u < p[0] + p[1] + p[2] ? 'normal' : 'gestoppt', res: x.res, q: x.quality}); });
    m.A.on('blockEnd', () => { last = null; }); WAYS[way](m);
  }
  HFH.PVP.cal = cal; return seen;
}
for (const way in WAYS) {
  const f = blocks(way, true, true), of = r => f.filter(x => x.roll === r), n = r => `${of(r).length}`, soft = f.filter(x => x.roll !== 'gestoppt');
  ok(of('vorbei').length > 20 && of('schlecht').length > 20 && soft.every(x => x.res === 'touch' && x.q === 'GOOD'), `${way}: mit dem Effekt wird jeder nicht gestoppte Ball eine Berührung mit Qualität NORMAL (${n('vorbei')} vorbei, ${n('schlecht')} schlecht berührt, ${n('normal')} normal berührt)`);
  ok(of('gestoppt').length > 5 && of('gestoppt').every(x => x.res === 'kill' || x.res === 'back'), `${way}: ein von sich aus gestoppter Ball bleibt gestoppt (${n('gestoppt')}), der Effekt macht nie einen daraus`);
  const o = blocks(way, true, false), out = o.filter(x => x.roll === 'vorbei'); ok(out.length > 20 && out.every(x => x.res === 'thru'), `${way}: ohne den Effekt geht der Ball weiter vorbei (${out.length} von ${out.length})`);
  const off = blocks(way, false, true), bad = off.filter(x => x.roll === 'vorbei'); ok(bad.length > 20 && bad.every(x => x.res === 'touch' && x.q === 'BAD'), `${way}: Regel noLossTouch aus = Stand bis 23.12.2026 (Berührung mit Qualität BAD, ${bad.length} von ${bad.length})`);
}

// 2. die Abwehr mit und ohne gespeicherte Wahl spielt gleich, der Angreifer nicht
{ const b = M.def[0], a = M.atk.find(x => x.team.attackRest) || M.atk[0], ids = m => m.players.filter(p => !p.isLibero).map(p => p.id);
  const plays = (t, u) => [0, 1, 2, 3, 4, 5, 6, 7].map(s => { const r = new HFH.PvP(D, t, u, M.rules, 900 + s).run(); return JSON.stringify([r.score, r.rallies, r.A.per.map(p => Math.round(p.power)), r.B.per.map(p => Math.round(p.power))]); }).join();
  const m = new HFH.PvP(D, T(a), T(b), M.rules, 1), who = ids(m.B), plain = plays(T(a), T(b));
  const same = who.filter(id => plays(T(a), Object.assign(T(b), {attackRest: id, blockLead: id})) === plain).length;
  ok(same === who.length, `Abwehr: „Choose Spiker“ und Blockführer ändern nichts (${same} von ${who.length} Spielern der Abwehr)`);
  const mine = ids(m.A).filter(id => plays(Object.assign(T(a), {attackRest: id}), T(b)) !== plays(Object.assign(T(a), {attackRest: null}), T(b))).length;
  ok(mine > 0, `Angreifer: „Choose Spiker“ wirkt weiter (${mine} von ${ids(m.A).length} Spielern ändern das Match)`); }
if (fails) { console.log(`\n${fails} FAIL`); process.exitCode = 1; } else console.log('\nall ok');
