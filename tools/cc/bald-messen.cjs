#!/usr/bin/env node
// Zeitachse „Bald in Global“ des CC-Sims (HFH.SOON in cc/index.html) mit dem heutigen Kern nachmessen. (24.12.2026)
//
//   node tools/cc/bald-messen.cjs [--n 2000]     jedes Team ab dem heutigen Stand (SOON.now): Ø Score (sc), Zugewinn zum Zeitpunkt davor (d1) und zu heute (d0)
//        --alle      auch die Zeitpunkte vor heute (je SOON.n Matches, nur sc)
//        --pruefen   nichts eintragen, nur zeigen, was sich ändern würde (Exit 1, wenn etwas um mehr als den Messfehler abweicht)
//        --seite <datei>   eine andere cc/index.html
// Danach: node tools/wissen/build.cjs, denn Bot und Web-Chat nennen dieselben Zahlen.
// Ohne --alle behalten die Zeitpunkte vor heute ihren alten Stand (date0, ver0). Die Tausch-Werte unter „Die Nächsten“ (SOON.up) misst dieses Werkzeug nicht.
//
// Alle Teams spielen dieselben Matches (die Seeds der Seite) mit den Werten des künftigen Global (region 'glf'), durchschnittlichen Potentials und Coach und Einstellungen aus HFH.SOON_FIT und allen Cheers
// auf Maximum. Sammlungs-Bonds zählen nur, wenn es alle ihre Karten schon gibt. Gemessen ist jedes Team an seinem ersten Zeitpunkt. Die Ansicht (cc/index.html, soonView) nimmt den gewählten:
// Bonds, die innerhalb eines Abschnitts dazukommen, ändern ab heute höchstens 0,1 % (davor bis 1,1 %, bei den Teams von Zeitpunkt 21 bis 27). Mit region 'gl' blieben auch die Bonds
// der Karten aus, die es dann gibt: Jedes Team ab Bokuto (School Festival) käme 2 bis 3 % zu niedrig heraus. Zählten alle, lägen ältere Zeitpunkte bis zu 2,6 % zu hoch.
// Die Streuung liegt bei 18 % je Match: 400 Matches lassen zwischen zwei verschiedenen Teams 2,5 % offen, 2.000 noch gut 1 %.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm'), {Worker, isMainThread, parentPort, workerData} = require('worker_threads'), {spawnSync} = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..'), EIGEN = path.join(ROOT, 'cc/index.html');
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args[i + 1]; }, has = n => args.includes(n), BLOCK = 25;

// Die Tabellen liegen in cc/data/ (tools/cc-schlank.py): gelesen und geändert wird die Seite an einem Stück, danach teilt das Skript sie neu (wie in warum-daten.cjs)
const lesen = seite => require('../cc-seite.cjs')(p => fs.readFileSync(p === 'cc/index.html' ? seite : path.join(ROOT, p), 'utf8'));
function schreiben(seite, h) {
  fs.writeFileSync(seite, h); if (seite !== EIGEN) return;
  for (const exe of ['python3', 'python']) { const r = spawnSync(exe, [path.join(ROOT, 'tools/cc-schlank.py')], {encoding: 'utf8'}); if (!r.error && r.status === 0) return; }
  throw new Error('Eingetragen, aber noch nicht geteilt: bitte python3 tools/cc-schlank.py laufen lassen');
}
// der Motor der Seite, ohne Browser
function core(html) {
  const c = {console}; c.window = c; c.self = c; c.globalThis = c; c.navigator = {}; c.HFH = {}; vm.createContext(c);
  vm.runInContext(html.slice(html.indexOf('// ---- engine.js'), html.indexOf('// ---- art.js')), c, {filename: 'cc-core.js'});
  return {HFH: c.HFH, D: c.HFH.loadData(JSON.parse(html.match(/<script type="application\/json" id="hfh-data">([\s\S]*?)<\/script>/)[1].replace(/<\\\//g, '</')))};
}
if (!isMainThread) {
  const {HFH, D} = core(lesen(workerData)), cheer = HFH.cheerTeam(HFH.cheerMax());
  parentPort.on('message', j => {
    const spaet = b => Object.keys(b.chars).some(id => HFH.SP_ORDER.indexOf(+id) > j.at), aus = Object.fromEntries(HFH.DATA.collections.filter(spaet).map(b => [b.id, 0]));
    const t = Object.assign(JSON.parse(j.team), {cheer, collLv: 5, collLvs: aus}); t.bench = (t.bench || []).filter(Boolean); t.setterSlot = t.setterSlot || 'auto';
    const s = []; for (let i = j.from; i < j.to; i++) s.push(new HFH.Sim(D, JSON.parse(JSON.stringify(t)), {oppSpecialty: j.opp, region: 'glf'}, 1000 + i * 7919, {}).run().score);
    parentPort.postMessage({id: j.id, from: j.from, s});
  });
  parentPort.postMessage('bereit');
  return;
}

const PAGE = path.resolve(opt('--seite', EIGEN)), N = +opt('--n', 2000), html = lesen(PAGE);
const roh = html.match(/^HFH\.SOON = (\{.*\});?\s*$/m)[1], S = JSON.parse(roh), extra = path.join(ROOT, 'cc', html.match(/SOON_X: '(data\/soon_extra\.[0-9a-f]+\.js)'/)[1]);
const x = vm.createContext({}); x.window = x; x.HFH = {}; vm.runInContext(fs.readFileSync(extra, 'utf8'), x);
for (const [key, {t}] of Object.entries(x.HFH.SOON_FIT)) {
  if (!t.coach?.avg || [...Object.values(t.slots), t.libero, ...(t.bench || [])].some(p => p?.pot && !p.pot.avg))
    throw new Error(key + ': Durchschnittswerte für Coach und Potentials erforderlich');
}
const jobs = []; for (const o of Object.keys(S.tl)) for (const g of S.tl[o]) if (g.a >= S.now || has('--alle')) jobs.push({o, g, n: g.a >= S.now ? N : S.n, team: JSON.stringify(x.HFH.SOON_FIT[`${o}_${g.a}`].t), s: []});
const parts = []; jobs.forEach((j, id) => { for (let i = 0; i < j.n; i += BLOCK) parts.push({id, from: i, to: Math.min(j.n, i + BLOCK), team: j.team, opp: j.o, at: j.g.a}); });

const mean = a => a.reduce((s, v) => s + v, 0) / a.length, r1 = v => Math.round(v * 10) / 10;
const gain = (a, b) => { const mb = mean(b), d = a.map((v, i) => (v - b[i]) / mb), m = mean(d); return {v: m * 100, e: 196 * Math.sqrt(mean(d.map(v => (v - m) ** 2)) / (d.length - 1))}; };   // e: 95 %
(async () => {
  const t0 = Date.now(), W = Math.max(1, Math.min(+opt('--threads', os.cpus().length), os.cpus().length)); let left = parts.length;
  await new Promise((ok, no) => { for (let w = 0; w < W; w++) { const k = new Worker(__filename, {workerData: PAGE}); k.on('error', no); k.on('message', m => {
    if (m !== 'bereit') { m.s.forEach((v, i) => { jobs[m.id].s[m.from + i] = v; }); if (!--left) ok(); } const p = parts.shift(); if (p) k.postMessage(p); else k.terminate(); }); } });
  const ver = html.match(/HFH\.VERSION = '([^']+)'/)[1]; let bad = 0; console.log(`Kern ${ver}, ${jobs.length} Teams, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  for (const j of jobs) {
    const sc = r1(mean(j.s) / 1e6), of = a => jobs.find(y => y.o === j.o && y.g.a <= a && a <= y.g.b && y.s.length === j.s.length), d = {}; let t = '';
    if (j.g.a > S.now) for (const [k, a] of [['d1', j.g.a - 1], ['d0', S.now]]) { const v = gain(j.s, of(a).s); d[k] = r1(v.v); t += `  ${k} ${j.g[k]} → ${d[k]} ± ${r1(v.e)}`; if (Math.abs(v.v - j.g[k]) > v.e + 2) bad++; }
    const se = 196 * Math.sqrt(mean(j.s.map(v => (v / mean(j.s) - 1) ** 2)) / j.s.length); if (Math.abs(sc / j.g.sc - 1) * 100 > se + 2) bad++;
    console.log(`${j.o.padEnd(8)} ab ${String(j.g.a).padStart(2)}  ${j.g.sc} → ${sc} Mio. ± ${r1(se)} %${t}`); Object.assign(j.g, {sc}, d);
  }
  if (has('--pruefen')) { console.log(bad ? `${bad} Werte liegen außerhalb des Messfehlers` : 'alle Werte passen zum heutigen Kern'); process.exit(bad ? 1 : 0); }
  const heute = new Date().toLocaleDateString('de-DE', {timeZone: 'Europe/Berlin', day: '2-digit', month: '2-digit', year: 'numeric'});
  if (has('--alle')) { delete S.date0; delete S.ver0; } else if (!S.date0 && (S.date !== heute || S.ver !== ver)) { S.date0 = S.date; S.ver0 = S.ver; }   // die Zeitpunkte davor sind dann älter
  S.m = N; S.ver = ver; S.date = heute; schreiben(PAGE, html.replace(roh, () => JSON.stringify(S))); console.log('eingetragen in ' + path.relative(process.cwd(), PAGE) + '. Jetzt: node tools/wissen/build.cjs');
})().catch(e => { console.error(e); process.exit(1); });
