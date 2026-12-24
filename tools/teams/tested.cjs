#!/usr/bin/env node
// Test-Stand der Bestteams als Datei (24.12.2026): teams/tested.json für alles, was nicht im Browser läuft (Videos, Bot, Berichte).
// Die Seiten selbst rechnen denselben Stand live mit hub/teamtested.js; diese Datei ist ein Abzug davon.
//
//   node tools/teams/tested.cjs            schreibt teams/tested.json mit dem Stand im Repo (herkunft-checks.js, list.json base)
//   node tools/teams/tested.cjs --live     holt Prüfer-Stand und Zählung vorher vom Hub-Dienst (https://fly-high-hub.pages.dev)
//   node tools/teams/tested.cjs --print    kurze Übersicht je Team auf die Konsole
//   Optionen: --root <Hub-Ordner>  --out <Datei>  --peak <Anzahl je Seite und Region, Standard 5>  --site <Adresse>
//
// Teams: die acht CC-Bestteams (BEST_B_* der CC-Seite) und die besten Peak-Teams je Region (Rangfolge wie die Peak-Seite: Mittel
// der Meta-Tabelle gegen alle Teams der anderen Seite im Pool). Kommt ein Team dazu oder ändert sich eins, steht es nach dem
// nächsten Lauf drin; nichts ist von Hand eingetragen.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const args = process.argv.slice(2), opt = n => { const i = args.indexOf(n); return i < 0 ? null : (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true); };
const ROOT = path.resolve(opt('--root') || path.join(__dirname, '..', '..'));
const OUT = path.resolve(opt('--out') || path.join(ROOT, 'teams', 'tested.json'));
const SITE = String(opt('--site') || 'https://fly-high-hub.pages.dev').replace(/\/$/, '');
const PEAK_N = +opt('--peak') || 5;
const TT = require(path.join(ROOT, 'hub', 'teamtested.js'));

function ctx() { const c = {console}; c.window = c; c.self = c; c.globalThis = c; c.navigator = {}; return vm.createContext(c); }
function loadCC() {
  const h = require('../cc-seite.cjs')(p => fs.readFileSync(path.join(ROOT, p), 'utf8')), a = h.indexOf('// ---- engine.js'), z = h.indexOf('// ---- art.js');
  const m = h.match(/<script type="application\/json" id="hfh-data">([\s\S]*?)<\/script>/);
  if (a < 0 || z < 0 || !m) throw new Error('cc/index.html: Motor oder Daten nicht gefunden');
  const c = ctx(); c.HFH = {}; vm.runInContext(h.slice(a, z), c, {filename: 'cc-core.js'});
  const best = {}; for (const x of h.matchAll(/^const (BEST_B_(?:G|JP)_[RPQB]) = (\{.*\});\s*$/gm)) best[x[1]] = JSON.parse(x[2]);
  const w = h.match(/^const BEST_WHY = (\{.*\});\s*$/m);
  return {HFH: c.HFH, D: c.HFH.loadData(JSON.parse(m[1].replace(/<\\\//g, '</'))), best, why: w ? JSON.parse(w[1]) : {}};
}
function loadPeak() {
  const dir = path.join(ROOT, 'peak'), page = fs.readFileSync(path.join(dir, 'index.html'), 'utf8'), c = ctx();
  const script = mark => { const i = page.indexOf(mark); if (i < 0) throw new Error('peak/index.html: ' + mark + ' nicht gefunden'); return page.slice(page.lastIndexOf('>', i) + 1, page.indexOf('</script>', i)); };
  vm.runInContext(script('window.HFH = window.HFH || {};'), c, {filename: 'peak-bundle.js'});
  // dieselben Zusätze zur Meta wie die Seite, in ihrer Reihenfolge: peak-meta-li.js (N-Libero, wo der Libero egal ist) wartet auf
  // PEAK_META und muss deshalb vor den Daten laden
  const add = f => vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), c, {filename: f});
  add('peak-meta-li.js');
  vm.runInContext(script('window.HFH_RAW = '), c, {filename: 'peak-data.js'});
  for (const f of ['peak-meta-time.js', 'peak-sub-fix.js', 'peak-meta-res.js', 'peak-meta-cal.js']) add(f);
  if (!c.PEAK_META) throw new Error('peak/index.html: PEAK_META nicht gefunden');
  return {HFH: c.HFH, D: c.HFH.loadData(c.HFH_RAW), M: c.PEAK_META};
}
// Rangfolge wie ranking() der Peak-Seite: Pool "global" = nur Teams mit global, ohne alte (hist)
function peakRank(M, japan) {
  const inPool = c => !c.hist && (japan || c.global);
  const ai = M.atk.map((c, i) => i).filter(i => inPool(M.atk[i])), dj = M.def.map((c, j) => j).filter(j => inPool(M.def[j]));
  const cell = {}; for (const r of M.res) cell[r[0] + ':' + r[1]] = r;
  const w = (i, j) => (cell[i + ':' + j] || [0, 0, 0.5])[2];
  const atk = ai.map(i => ({i, w: dj.reduce((s, j) => s + w(i, j), 0) / dj.length})).sort((a, b) => b.w - a.w);
  const def = dj.map(j => ({i: j, w: 1 - ai.reduce((s, i) => s + w(i, j), 0) / ai.length})).sort((a, b) => b.w - a.w);
  const uniq = (list, of) => { const seen = new Set(); return list.filter(x => { const c = of[x.i], k = Object.values(c.end).slice().sort().join() + '|' + c.li + '|' + (c.subs || 0); if (seen.has(k)) return false; seen.add(k); return true; }); };
  return {atk: uniq(atk, M.atk), def: uniq(def, M.def)};
}
function browserFile(file, name) { const c = ctx(); vm.runInContext(fs.readFileSync(path.join(ROOT, file), 'utf8'), c, {filename: file}); return c[name]; }
async function live() {
  const get = async u => { const r = await fetch(SITE + u, {headers: {'user-agent': 'hfh-teams-tested'}}); if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); };
  const [chk, gl, jp] = await Promise.all([get('/api/client/tests?checks=1'), get('/api/client/tests?server=gl'), get('/api/client/tests?server=jp')]);
  return {chk: chk && chk.gl && chk.jp ? chk : null, counts: {gl: gl.n || {}, jp: jp.n || {}}};
}

const CC = {b_g_r: ['G_R', 'gl', 'Receive'], b_g_p: ['G_P', 'gl', 'Power'], b_g_q: ['G_Q', 'gl', 'Quick'], b_g_b: ['G_B', 'gl', 'Block'],
  b_jp_r: ['JP_R', 'jp', 'Receive'], b_jp_p: ['JP_P', 'jp', 'Power'], b_jp_q: ['JP_Q', 'jp', 'Quick'], b_jp_b: ['JP_B', 'jp', 'Block']};

async function build() {
  const list = TT.index(JSON.parse(fs.readFileSync(path.join(ROOT, 'client/tests/list.json'), 'utf8')));
  let chk = browserFile('wiki/lib/herkunft-checks.js', 'HFH_CHK'), counts = {gl: null, jp: null}, from = 'repo';
  const subs = browserFile('wiki/lib/subs.js', 'HFH_SUBS');
  if (opt('--live')) { const l = await live(); if (l.chk && (!chk || l.chk.v >= chk.v)) chk = l.chk; counts = l.counts; from = 'live'; }
  const day = opt('--day') || new Date().toISOString().slice(0, 10);   // für "auf diesem Server schon erschienen?"
  const C = loadCC(), P = loadPeak(), teams = [];
  const slim = r => { const o = {}; for (const k of ['k', 'kind', 'card', 'part', 'who', 'title', 'role', 'st', 'n', 'eff', 'last', 'cmp', 'trig', 'diff', 'note', 'sim', 'enter', 'sub', 'lib', 'libWho', 'libFor', 'bond', 'members', 'mem', 'from', 'loss', 'imp', 'other', 'unreleased']) if (r[k] !== undefined && r[k] !== '' && !(k === 'from' && !r[k])) o[k] = r[k]; return o; };
  for (const [id, [key, srv, opp]] of Object.entries(CC)) {
    const team = C.best['BEST_B_' + key]; if (!team) continue;
    const rep = TT.report(team, {D: C.D, HFH: C.HFH, list, chk, counts, subs, srv, mode: 'cc', why: C.why[id], day});
    teams.push({id, sig: TT.teamKey(team), mode: 'cc', region: srv, name: `${srv === 'jp' ? 'JP' : 'Global'} · ${opp}`, opp: opp.toLowerCase(), sum: rep.sum, rows: rep.rows.map(slim)});
  }
  for (const [srv, japan] of [['gl', false], ['jp', true]]) {
    const rk = peakRank(P.M, japan);
    for (const [side, of] of [['atk', P.M.atk], ['def', P.M.def]]) rk[side].slice(0, PEAK_N).forEach((x, n) => {
      const c = of[x.i], rep = TT.report(c.team, {D: P.D, HFH: P.HFH, list, chk, counts, subs, srv, mode: 'peak', day});
      teams.push({id: `peak-${srv}-${side}-${n + 1}`, sig: TT.teamKey(c.team), mode: 'peak', region: srv, side, rank: n + 1, meta: x.i, win: Math.round(x.w * 1000) / 10,
        name: `${srv === 'jp' ? 'JP' : 'Global'} · ${side === 'atk' ? 'Attack' : 'Defense'} ${n + 1} (${(c.names || []).slice(0, 2).join(', ')} …)`, sum: rep.sum, rows: rep.rows.map(slim)});
    });
  }
  return {about: 'Test-Stand der Bestteams. Nicht von Hand ändern: node tools/teams/tested.cjs. Stufen st: ok = geprüfter Mitschnitt belegt es, diff = belegt, Simulator rechnet anders, seen = mindestens eine Wirkung belegt, noch nicht alle, open = Test steht auf der Liste, keine Wirkung belegt (trig = in so vielen Matches nur ausgelöst), none = kein Test auf der Liste. kind out/lib/bench = Wirkung nach Auswechslung, beim Libero-Tausch, von der Bank. sig = Kennung aus dem Inhalt des Teams (teamKey in hub/teamtested.js).',
    from, checks: chk ? chk.v : '', sim: chk ? chk.sim : '', list: list.v, need: list.need, teams};
}
const text = d => JSON.stringify(d, null, 1).replace(/\n {2,}/g, ' ').replace(/\n \]/g, ' ]').replace(/\[ \{/g, '[\n  {').replace(/\}, \{ "k"/g, '},\n  { "k"') + '\n';

if (require.main === module) build().then(d => {
  if (opt('--print')) for (const t of d.teams) console.log(`${t.id.padEnd(16)} ${t.name.padEnd(46)} ok ${String(t.sum.ok).padStart(2)}  diff ${t.sum.diff}  seen ${String(t.sum.seen).padStart(2)}  open ${String(t.sum.open + t.sum.none).padStart(2)}  / ${t.sum.all}   Wechsel ${t.sum.afterOk}/${t.sum.after}`);
  const out = text(d);
  fs.mkdirSync(path.dirname(OUT), {recursive: true}); fs.writeFileSync(OUT, out);
  console.log(`${path.relative(ROOT, OUT)}: ${d.teams.length} Teams, Prüfer-Stand ${d.checks} (${d.from}), ${(out.length / 1024).toFixed(0)} KB`);
}).catch(e => { console.error(e.message || e); process.exit(1); });
module.exports = {build, loadCC, loadPeak, peakRank};
