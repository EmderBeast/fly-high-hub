#!/usr/bin/env node
// Zahlen für das „?“ der fertigen Teams („Beste Teams“ in cc/index.html): „Coach im Vergleich“ (HFH.COACH_CMP) und „Wichtigste
// Substats“ (BEST_WHY[..].subv). (23.12.2026)
//
// Die Seite zeigt solche Zahlen nur, solange sie zum Stand des Teams gehören (FIXED[..].v). Nach einem neuen Team verschwinden sie still:
// Am 23.12.2026 stand „Coach im Vergleich“ nur noch bei einem von acht Teams, die Substats fehlten seit dem 19.11.2026 bei allen.
//
//   node tools/cc/warum-daten.cjs --pruefen                      zeigt je Team, was im „?“ fehlt oder zu einem alten Team gehört (Exit 1)
//   node tools/cc/warum-daten.cjs [--n 1000] [--threads 2]       rechnet (gleiche Matches für alle, die Seeds der Seite) und trägt ein
//        --stand <datei>   Zwischenstand; ein neuer Lauf macht dort weiter (Standard: warum-daten.json im Temp-Ordner)
//        --seite <datei>   eine andere cc/index.html (für den Test)
//        --nur-rechnen     nichts in cc/index.html eintragen          --eintragen   nur eintragen, was im Zwischenstand steht
//        --nur b_g_r,b_g_p nur diese Reiter, die anderen bleiben, wie sie sind (jeder Reiter merkt sich seine Zahl der Matches)
//        --ohne-coach      nur die Substats (ein Zehntel der Zeit), „Coach im Vergleich“ bleibt, wie es ist
//   node tools/cc/warum-daten.cjs --ersatz <Ordner>              trägt je Spieler die Liste „Guter Ersatz“ ein (BEST_WHY[..].rows[].al) aus den
//        why_<jp|gl>_<specialty>.json des Simulator-Repos (dort: ONLY=alts node tools/teamsearch/mkwhy.js <key> <plan.json>)
//
// Die Teams kommen aus der Seite selbst (Playwright), so wie „Simulieren“ sie im Profil „Beste Teams“ rechnet: in den vier Kombinationen
// der beiden Schalter (Potentials perfekt/durchschnittlich, Coach perfekt/durchschnittlich), Global-Teams mit den Global-Werten, JP-Teams
// mit den JP-Werten. Coach: nur die Nummer des Coaches wechselt (Level, Grundwerte und Positional Advantages bleiben). Substat: er fehlt bei
// allen Spielern aus allen Teilen, mit perfekten Potentials und perfektem Coach.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm'), {Worker, isMainThread, parentPort, workerData} = require('worker_threads'), {spawnSync} = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..'), ALLE = ['b_jp_r', 'b_jp_p', 'b_jp_q', 'b_jp_b', 'b_g_r', 'b_g_p', 'b_g_q', 'b_g_b'];
const MODES = {perfect: ['perfect', 'perfect'], avg: ['avg', 'perfect'], perfectC: ['perfect', 'avg'], avgC: ['avg', 'avg']}, BLOCK = 25;
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args[i + 1]; }, has = n => args.includes(n);
const PAGE = path.resolve(opt('--seite', path.join(ROOT, 'cc/index.html'))), KEYS = has('--nur') ? opt('--nur', '').split(',') : ALLE, COACH = !has('--ohne-coach'); if (KEYS.some(k => !ALLE.includes(k))) throw new Error('--nur kennt: ' + ALLE.join(', '));

// Die Zahlen liegen in cc/data/ (tools/cc-schlank.py): gelesen und geändert wird die Seite an einem Stück, danach teilt das Skript sie neu
const lesen = () => require('../cc-seite.cjs')(p => fs.readFileSync(p === 'cc/index.html' ? PAGE : path.join(ROOT, p), 'utf8'));
function schreiben(h) {
  fs.writeFileSync(PAGE, h); if (PAGE !== path.join(ROOT, 'cc/index.html')) return;
  for (const exe of ['python3', 'python']) { const r = spawnSync(exe, [path.join(ROOT, 'tools/cc-schlank.py')], {encoding: 'utf8'}); if (!r.error && r.status === 0) return; }
  throw new Error('Eingetragen, aber noch nicht geteilt: bitte python3 tools/cc-schlank.py laufen lassen');
}

// ---------------------------------------------------------------- der Motor der Seite, ohne Browser
function core(html) {
  const c = {console}; c.window = c; c.self = c; c.globalThis = c; c.navigator = {}; c.HFH = {}; vm.createContext(c);
  vm.runInContext(html.slice(html.indexOf('// ---- engine.js'), html.indexOf('// ---- art.js')), c, {filename: 'cc-core.js'});
  return {HFH: c.HFH, D: c.HFH.loadData(JSON.parse(html.match(/<script type="application\/json" id="hfh-data">([\s\S]*?)<\/script>/)[1].replace(/<\\\//g, '</')))};
}
if (!isMainThread) {
  const {HFH, D} = core(fs.readFileSync(workerData.page, 'utf8'));
  parentPort.on('message', j => { let s = 0; for (let i = j.from; i < j.from + BLOCK; i++) s += new HFH.Sim(D, JSON.parse(j.team), j.cc, 1000 + i * 7919, {}).run().score; parentPort.postMessage({id: j.id, s}); });
  parentPort.postMessage('bereit');
  return;
}

// ---------------------------------------------------------------- was steht in der Seite?
const block = (h, n) => { const a = h.indexOf('// ---- ' + n), b = h.indexOf('\n// ---- ', a + 5); return h.slice(a, b); };
const teamV = h => Object.fromEntries([...h.matchAll(/(b_(?:jp|g)_[rpqb]): \{name: "[^"]+", v: (\d+)/g)].map(m => [m[1], +m[2]]));
const whyOf = h => { const m = h.match(/^const BEST_WHY = (\{.*\});$/m); return {line: m[0], W: JSON.parse(m[1])}; };
const version = h => (h.match(/HFH\.VERSION = '([^']+)'/) || ['', '?'])[1];
function check() {
  const h = lesen(), V = teamV(h), {W} = whyOf(h), c = {HFH: {}}; c.window = c; vm.createContext(c);
  for (const n of ['bestnotes.js', 'coachcmp_data.js', 'memcmp_data.js']) vm.runInContext(block(h, n), c);
  const st = (x, k) => x == null ? 'fehlt' : x.v == null || x.v === V[k] ? 'ok' : `alt (Stand ${x.v})`; let bad = 0;
  for (const k of KEYS) {
    const r = {'Coach im Vergleich': st(c.HFH.COACH_CMP && c.HFH.COACH_CMP.tabs[k], k), 'Wichtigste Substats': W[k] && (W[k].subv || []).length ? st({v: W[k].subV}, k) : 'fehlt', 'Memory-Vergleich': st(c.HFH.MEM_CMP && c.HFH.MEM_CMP.tabs[k], k), Notizen: st(c.HFH.BEST_NOTES && c.HFH.BEST_NOTES[k], k),
      'Guter Ersatz': W[k] && W[k].rows.some(r => (r.al || []).length > 1) ? 'ok' : 'nur einer je Spieler'};
    bad += Object.values(r).filter(x => x !== 'ok').length; console.log(`${k.padEnd(7)} Team-Stand ${V[k]} · ` + Object.entries(r).map(([n, x]) => `${n}: ${x}`).join(' · '));
  }
  console.log(bad ? `${bad} Angaben fehlen oder gehören zu einem alten Team und werden nicht gezeigt.` : 'Alles zum heutigen Stand der Teams.');
  return bad;
}

// ---------------------------------------------------------------- Teams aus der Seite holen
async function teams() {
  const http = require('http'), {chromium} = require('playwright'), MIME = {html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css', json: 'application/json', webp: 'image/webp', png: 'image/png', svg: 'image/svg+xml'};
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split(/[?#]/)[0])); fs.readFile(f, (e, b) => { if (e || !f.startsWith(ROOT)) { r.writeHead(404); r.end(); return; }
    if (f === PAGE) b = b.toString().replace('HFH.ccApi = () => ({S,', 'HFH.ccApi = () => ({FIXED, fixedTeam, verCC, S,'); r.writeHead(200, {'content-type': MIME[path.extname(f).slice(1)] || 'application/octet-stream'}); r.end(b); }); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launch(), c = await b.newContext({serviceWorkers: 'block'}); await c.addInitScript(() => { localStorage.setItem('hfh-cc-sim-v1:tutOff', 'true'); });
  const p = await c.newPage(); await p.goto(`http://127.0.0.1:${srv.address().port}/cc/index.html`); await p.waitForFunction(() => window.HFH && HFH.ccApi && document.getElementById('sbBond'), null, {timeout: 120000});
  const out = await p.evaluate(([keys, modes]) => {
    const A = HFH.ccApi(), res = {}; A.switchProfile('best');
    for (const k of keys) {
      const jp = k.startsWith('b_jp'), i = A.S.teams.findIndex(t => t.fixed === k); if (i >= 0) A.S.cur = i; // the team bonds and collection bonds of a fixed tab
      const cc = JSON.parse(JSON.stringify(Object.assign(A.verCC(Object.assign({}, A.S.cc)), {region: jp ? 'jp' : 'gl', jpUS: false, oppSpecialty: A.FIXED[k].opp})));
      res[k] = {cc, v: A.FIXED[k].v, opp: A.FIXED[k].opp, modes: Object.fromEntries(Object.entries(modes).map(([m, [pm, cm]]) => [m, JSON.parse(JSON.stringify(A.simTeamOf(A.fixedTeam(k, pm, cm))))]))};
    }
    return {res, coaches: A.D().coaches.map(x => x.id), nurJp: Object.keys(HFH.GL_MISSING_COACH || {}).map(Number)};   // Kurosu und Takeda gibt es in Global nicht
  }, [KEYS, MODES]);
  await b.close(); srv.close(); return out;
}

// ---------------------------------------------------------------- die Matches
const members = t => [...Object.values(t.slots), t.libero, ...t.bench].filter(Boolean);
function jobsOf(T, HFH) {
  const jobs = [];
  for (const k of KEYS) {
    const x = T.res[k], add = (id, team) => jobs.push({id: k + '|' + id, team: JSON.stringify(team), cc: x.cc});
    if (!COACH) add('perfect|' + x.modes.perfect.coach.id, x.modes.perfect); // nur das Team selbst, zum Vergleich mit den Substats
    else for (const m of Object.keys(MODES)) for (const co of T.coaches) { if (!k.startsWith('b_jp') && T.nurJp.includes(co)) continue; const t = JSON.parse(JSON.stringify(x.modes[m])); t.coach.id = co; add(m + '|' + co, t); }
    // the substats, in the team as it was searched; a piece set without its six pieces only has the rolls of all six together (pot.rolls)
    const t0 = x.modes.perfect, rolls = {}, rOf = p => { const r = {}; for (const s of p.pot && p.pot.slots || []) for (const [q, n] of Object.entries(s && s.subs || {})) r[q] = (r[q] || 0) + (+n || 0); if (!Object.keys(r).length) Object.assign(r, p.pot && p.pot.rolls); return r; };
    for (const p of members(t0)) for (const [q, n] of Object.entries(rOf(p))) rolls[q] = (rolls[q] || 0) + n;
    for (const q of Object.keys(rolls)) {
      const t = JSON.parse(JSON.stringify(t0));
      for (const p of members(t)) { const n = p.pot ? rOf(p)[q] || 0 : 0; if (!n) continue; const buff = Object.assign({}, HFH.potBuff(p.pot)); buff[q] = Math.max(0, (+buff[q] || 0) - n * HFH.potSubBase(q)); p.pot = Object.assign({}, p.pot, {buff}); }
      add('sub|' + q + '|' + rolls[q], t);
    }
  }
  return jobs;
}
async function run(N, TH, file) {
  const html = fs.readFileSync(PAGE, 'utf8'), T = await teams(), jobs = jobsOf(T, core(html).HFH), sig = version(html) + ' ' + KEYS.map(k => T.res[k].v).join('.') + (has('--nur') ? ' ' + KEYS.join(',') : '') + (COACH ? '' : ' ohne Coach');
  let st = {}; try { st = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { /* neu */ }
  if (st.sig !== sig) st = {sig, ver: version(html), n: 0, sums: {}, keys: KEYS, coach: COACH};
  st.meta = Object.fromEntries(KEYS.map(k => [k, {v: T.res[k].v, opp: T.res[k].opp, own: T.res[k].modes.perfect.coach.id}]));
  console.log(`${jobs.length} Teams, ${N} Matches je Team, ${st.n} schon gerechnet`);
  const ws = await Promise.all(Array.from({length: TH}, () => new Promise((ok, no) => { const w = new Worker(__filename, {workerData: {page: PAGE}}); w.once('message', () => ok(w)); w.on('error', no); }))), t0 = Date.now(), n0 = st.n;
  while (st.n < N) { // eine Runde = 25 Matches für alle, danach ist der Zwischenstand ein fertiges Ergebnis
    const sum = {}; let i = 0;
    await Promise.all(ws.map(async w => { while (i < jobs.length) { const j = jobs[i++]; const m = await new Promise(r => { w.once('message', r); w.postMessage({id: j.id, team: j.team, cc: j.cc, from: st.n}); }); sum[m.id] = m.s; } }));
    for (const [id, s] of Object.entries(sum)) st.sums[id] = (st.sums[id] || 0) + s;
    st.n += BLOCK; fs.writeFileSync(file, JSON.stringify(st)); console.log(`${st.n} von ${N} Matches, ${Math.round((Date.now() - t0) / 1000)} s, noch etwa ${Math.round((Date.now() - t0) / (st.n - n0) * (N - st.n) / 60000)} min`);
  }
  ws.forEach(w => w.terminate()); return st;
}

// ---------------------------------------------------------------- eintragen
function put(st) {
  let h = lesen(); if (!st.keys) throw new Error('Der Zwischenstand ist von einer älteren Fassung dieses Werkzeugs. Bitte neu rechnen.');
  const V = teamV(h), keys = st.keys, teamsNow = keys.map(k => V[k]).join('.'); // welche Reiter und ob mit Coach: wie gerechnet wurde, nicht wie das Eintragen aufgerufen wird
  if (st.sig.split(' ')[1] !== teamsNow) throw new Error(`Der Zwischenstand gehört zu anderen Teams (${st.sig}), die Seite hat ${teamsNow}. Bitte neu rechnen.`);
  if (st.ver !== version(h)) console.log(`Hinweis: gerechnet mit Version ${st.ver}, die Seite hat ${version(h)}. Wenn sich seitdem Regeln geändert haben, besser neu rechnen.`);
  const {line, W} = whyOf(h), avg = id => st.sums[id] / st.n, tabs = {};
  for (const k of keys) {
    const modes = {}; for (const [id, s] of Object.entries(st.sums)) { const [q, m, c] = id.split('|'); if (q === k && m !== 'sub') (modes[m] = modes[m] || {})[c] = Math.round(s / st.n); }
    const own = avg(`${k}|perfect|${st.meta[k].own}`); tabs[k] = Object.assign({}, st.meta[k], {n: st.n, modes});
    const subv = Object.keys(st.sums).filter(id => id.startsWith(k + '|sub|')).map(id => { const [, , q, n] = id.split('|'); return [q, +n, Math.round((avg(id) / own - 1) * 1000) / 10]; }).filter(x => x[2] <= -0.1).sort((a, b) => a[2] - b[2]).slice(0, 8);
    W[k].subv = subv; W[k].subV = st.meta[k].v;
    console.log(k.padEnd(7), (own / 1e6).toFixed(1), 'Mio. ·', Object.entries(modes.perfect).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([c, v]) => `Coach ${c}${+c === st.meta[k].own ? '*' : ''} ${(Math.round((v / own - 1) * 1000) / 10 || 0).toFixed(1)} %`).join(', '), '·', subv.slice(0, 4).map(x => x[0] + ' ' + x[2]).join(', '));
  }
  if (!st.coach) { schreiben(h.replace(line, () => 'const BEST_WHY = ' + JSON.stringify(W) + ';')); console.log('Substats eingetragen in', path.relative(process.cwd(), PAGE)); return; }
  const old = block(h, 'coachcmp_data.js'), a = old.indexOf('(function (root) { root.HFH.COACH_CMP = '), z = old.indexOf('; })(typeof window', a); if (a < 0 || z < 0) throw new Error('Abschnitt coachcmp_data.js sieht anders aus');
  // die anderen Reiter behalten ihre Zahlen, auch die Zahl ihrer Matches
  const vorher = JSON.parse(old.slice(a + '(function (root) { root.HFH.COACH_CMP = '.length, z)); for (const [k, t] of Object.entries(vorher.tabs)) if (!tabs[k]) tabs[k] = Object.assign({}, t, {n: t.n || vorher.N});
  const d = new Date(), out = {date: `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`, ver: st.ver, N: st.n, tabs};
  h = h.replace(old, () => (old.slice(0, a) + '(function (root) { root.HFH.COACH_CMP = ' + JSON.stringify(out) + old.slice(z)).replace(/tools\/bestavg\/coachcmp\.js/, 'tools/cc/warum-daten.cjs'));
  h = h.replace(line, () => 'const BEST_WHY = ' + JSON.stringify(W) + ';'); schreiben(h); console.log('eingetragen in', path.relative(process.cwd(), PAGE));
}

// Guter Ersatz: bis zu vier je Spieler, der beste zuerst; nur, wenn die Datei zu genau diesen Spielern gehört
function putAlts(dir) {
  const N = {r: 'receive', p: 'power', q: 'quick', b: 'block'}, h = lesen(), {line, W} = whyOf(h);
  for (const k of KEYS) {
    const f = path.join(dir, `why_${k.slice(2, -2) === 'jp' ? 'jp' : 'gl'}_${N[k.slice(-1)]}.json`); if (!fs.existsSync(f)) { console.log(k.padEnd(7), 'keine Datei', f); continue; }
    const al = new Map(JSON.parse(fs.readFileSync(f, 'utf8')).rows.map(r => [r.id, r.al || []])), rows = W[k].rows;
    if (al.size !== rows.length || !rows.every(r => (al.get(r.id) || []).length)) { console.log(k.padEnd(7), 'nicht eingetragen: andere Spieler in', f); continue; }
    for (const r of rows) r.al = al.get(r.id).slice(0, 4);
    console.log(k.padEnd(7), rows.map(r => r.al.length).join(' '), 'Ersatzleute je Spieler');
  }
  schreiben(h.replace(line, () => 'const BEST_WHY = ' + JSON.stringify(W) + ';'));
}

(async () => {
  if (has('--pruefen')) { process.exit(check() ? 1 : 0); }
  if (has('--ersatz')) return putAlts(path.resolve(opt('--ersatz', '.')));
  const file = path.resolve(opt('--stand', path.join(os.tmpdir(), 'warum-daten.json')));
  const st = has('--eintragen') ? JSON.parse(fs.readFileSync(file, 'utf8')) : await run(+opt('--n', 1000), Math.max(1, +opt('--threads', 2)), file);
  if (!has('--nur-rechnen')) put(st);
})().catch(e => { console.error(e); process.exit(1); });
