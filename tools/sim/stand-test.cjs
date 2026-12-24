#!/usr/bin/env node
// Rechnen CC-Seite und Peak-Seite noch dasselbe wie beim letzten festgehaltenen Stand? (22.12.2026)
//
// tools/sim/stand.json hält Teams und ihre Ergebnisse fest (feste Seeds): die acht CC-Bestteams, eine Auswahl der Peak-Meta
// und Zufallsteams aus allen Karten, damit jedes Kit einmal spielt. Dieser Test spielt dieselben Matches mit den Seiten des
// Repos nach. Weicht etwas ab, hat sich der Rechenkern oder eine Regel geändert:
//   - ungewollt (Umbau, Aufräumen, schneller machen): Fehler suchen, die Zahlen müssen gleich bleiben.
//   - gewollt (Sim-Korrektur mit Emders Ja): node tools/sim/stand-test.cjs --update, und im PR sagen, was sich ändert.
//
//   node tools/sim/stand-test.cjs [--root <Hub-Ordner>] [--stand <Datei>]            prüfen (Exit 1 bei Abweichung)
//   node tools/sim/stand-test.cjs --update [--root <Hub-Ordner>] [--stand <Datei>]   Stand neu festhalten
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const args = process.argv.slice(2), opt = n => { const i = args.indexOf(n); return i < 0 ? null : (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true); };
const ROOT = path.resolve(opt('--root') || path.join(__dirname, '..', '..'));
const STAND = path.resolve(opt('--stand') || path.join(__dirname, 'stand.json'));
const clone = o => JSON.parse(JSON.stringify(o));
const CC_SEEDS = [1000, 8919, 16838], PEAK_N = 3, PEAK_SEED = 1000;

// ---------------------------------------------------------------- Seiten in einer Sandbox laden
function ctx() { const c = {console}; c.window = c; c.self = c; c.globalThis = c; c.navigator = {}; return vm.createContext(c); }
function loadCC() {
  const h = fs.readFileSync(path.join(ROOT, 'cc/index.html'), 'utf8'), a = h.indexOf('// ---- engine.js'), z = h.indexOf('// ---- art.js');
  const m = h.match(/<script type="application\/json" id="hfh-data">([\s\S]*?)<\/script>/);
  if (a < 0 || z < 0 || !m) throw new Error('cc/index.html: Motor oder Daten nicht gefunden');
  const c = ctx(); c.HFH = {}; vm.runInContext(h.slice(a, z), c, {filename: 'cc-core.js'});
  const best = {};
  for (const x of h.matchAll(/^const (BEST_B_(?:G|JP)_[RPQB]) = (\{.*\});\s*$/gm)) best[x[1]] = JSON.parse(x[2]);
  return {HFH: c.HFH, D: c.HFH.loadData(JSON.parse(m[1].replace(/<\\\//g, '</'))), best};
}
function loadPeak() {
  const dir = path.join(ROOT, 'peak'), page = fs.readFileSync(path.join(dir, 'index.html'), 'utf8'), c = ctx();
  const script = mark => { const i = page.indexOf(mark); if (i < 0) throw new Error('peak/index.html: ' + mark + ' nicht gefunden'); return page.slice(page.lastIndexOf('>', i) + 1, page.indexOf('</script>', i)); };
  vm.runInContext(script('window.HFH = window.HFH || {};'), c, {filename: 'peak-bundle.js'});
  vm.runInContext(script('/* HFH Peak Challenge – PvP match'), c, {filename: 'peak-pvp.js'});
  vm.runInContext(script('window.HFH_RAW = '), c, {filename: 'peak-data.js'});
  for (const f of ['peak-meta-time.js', 'peak-sub-fix.js', 'peak-meta-res.js', 'peak-meta-cal.js']) vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), c, {filename: f});
  return {HFH: c.HFH, D: c.HFH.loadData(c.HFH_RAW), M: c.PEAK_META, CHEER: c.HFH.cheerTeam(c.HFH.cheerMax())};
}

// ---------------------------------------------------------------- Teams
// Zufallsteams ohne Zufall: alle Karten der Reihe nach in Siebenergruppen (6 Feld + 1 Bank), Liberos und Memories reihum
function fuzzTeams(D) {
  const P = (id, mem) => ({id, lv: 80, R: 4, skill: {S1: 3, S2: 3, S3: 3, S4: 5}, memory: mem ? {id: mem, lv: 5} : undefined});
  const field = D.characters.filter(c => c.pos !== 'Li').map(c => c.id), lib = D.characters.filter(c => c.pos === 'Li').map(c => c.id), mems = D.memories.map(m => m.id);
  const out = []; let mi = 0;
  for (let i = 0; i + 7 <= field.length; i += 7) {
    const g = field.slice(i, i + 7).map(id => P(id, mems[mi++ % mems.length])), slots = {};
    for (let k = 0; k < 6; k++) slots[k + 1] = g[k];
    out.push({slots, libero: P(lib[out.length % lib.length], mems[mi++ % mems.length]), bench: [g[6]], liberoFor: 'MB', setterSlot: 'auto', coach: {id: 1 + out.length % 8, lv: 3}});
  }
  return out;
}
const ccRun = (S, team, seed) => { try { const r = new S.HFH.Sim(S.D, clone(team), {}, seed, {}).run(); return [Math.round(r.score), r.rallies, r.points ? r.points.us : 0]; } catch (e) { return ['ERR ' + String(e.message).slice(0, 80)]; } };
const peakRun = (S, a, d, n) => { try { const r = S.HFH.pvpSeries(S.D, Object.assign({}, a, {cheer: S.CHEER}), Object.assign({}, d, {cheer: S.CHEER}), n, S.M.rules, PEAK_SEED);
  return [r.wins, r.ptsFor, r.ptsAgainst, r.rallies, Math.round(Object.values(r.perA || {}).reduce((s, x) => s + (x.power || 0), 0) / 1e3), Math.round(Object.values(r.perB || {}).reduce((s, x) => s + (x.power || 0), 0) / 1e3)]; } catch (e) { return ['ERR ' + String(e.message).slice(0, 80)]; } };

function build() {
  const C = loadCC(), K = loadPeak(), every = (L, n) => L.filter((_, i) => i % n === 0);
  const stand = {about: 'Festgehaltener Stand der Ergebnisse von CC- und Peak-Seite. Nicht von Hand ändern: node tools/sim/stand-test.cjs --update',
    version: C.HFH.VERSION, calib: C.HFH.CALIB, peakRulesOff: K.HFH.PEAK_RULES_OFF || [],
    cc: {best: C.best, fuzz: fuzzTeams(C.D)}, peak: {atk: every(K.M.atk, 6).map(x => x.team), def: every(K.M.def, 6).map(x => x.team), fuzz: every(fuzzTeams(K.D), 2)}};
  stand.res = play(C, K, stand);
  return stand;
}
function play(C, K, st) {
  const res = {};
  for (const [k, t] of Object.entries(st.cc.best)) res['cc ' + k] = CC_SEEDS.map(s => ccRun(C, t, s));
  st.cc.fuzz.forEach((t, i) => { res['cc zufall ' + i] = CC_SEEDS.slice(0, 2).map(s => ccRun(C, t, s)); });
  st.peak.atk.forEach((a, i) => st.peak.def.forEach((d, j) => { res[`peak a${i} d${j}`] = peakRun(K, a, d, PEAK_N); }));
  st.peak.fuzz.forEach((t, i) => { res['peak zufall ' + i] = peakRun(K, t, st.peak.fuzz[(i + 1) % st.peak.fuzz.length], 2); });
  return res;
}

if (opt('--update')) {
  const st = build(); fs.writeFileSync(STAND, JSON.stringify(st) + '\n');
  console.log(`Stand festgehalten: Simulator ${st.version} (CALIB ${st.calib}), ${Object.keys(st.res).length} Reihen, Peak ohne ${st.peakRulesOff.length} Regeln -> ${path.relative(process.cwd(), STAND)}`);
} else {
  const st = JSON.parse(fs.readFileSync(STAND, 'utf8')), t0 = Date.now(), now = play(loadCC(), loadPeak(), st), bad = [];
  for (const k of Object.keys(st.res)) if (JSON.stringify(st.res[k]) !== JSON.stringify(now[k])) bad.push(k);
  const part = p => { const all = Object.keys(st.res).filter(k => k.startsWith(p)), b = bad.filter(k => k.startsWith(p)); console.log(`${b.length ? 'FAIL' : 'ok  '} ${p.trim()}: ${all.length - b.length} von ${all.length} Reihen gleich`); };
  part('cc BEST'); part('cc zufall'); part('peak a'); part('peak zufall');
  for (const k of bad.slice(0, 12)) console.log(`     ${k}: festgehalten ${JSON.stringify(st.res[k])}, jetzt ${JSON.stringify(now[k])}`);
  console.log(`${((Date.now() - t0) / 1000).toFixed(1)} s`);
  if (bad.length) { console.log(`\n${bad.length} Reihen weichen ab: Die Seiten rechnen nicht mehr wie beim festgehaltenen Stand (Simulator ${st.version}, CALIB ${st.calib}).\nUngewollt: Fehler suchen. Gewollt (Sim-Korrektur mit Emders Ja): node tools/sim/stand-test.cjs --update und im PR sagen, was sich ändert.`); process.exit(1); }
  console.log('all ok');
}
