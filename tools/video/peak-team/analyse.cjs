#!/usr/bin/env node
// Alles messen, was ein ausführliches Peak-Team-Video über das beste Abwehrteam der Seite sagt (Emder 24.12.2026):
// wer zuspielt, angreift, annimmt; was jeder Skill/jede Resonanz bringt; Siegquote je Resonanz-Stufe; Top 3 Memorys auf
// Tier 1 und Tier 5; Potentials; Lineup Specialty, Libero, Bonds, Budget-Ersatz.
//
//   node tools/video/peak-team/analyse.cjs gl|jp <ausgabe.jsonl>      (WORKERS=4)
//
// Gegner: die acht stärksten Angriffsteams der Seite (Regel: Peak-Teams als Abwehrteam). Je Variante dieselben Seeds
// (gepaart). win = Siegquote der Abwehr in %, d = Punkte gegen das Team der Seite, se = Standardfehler. Fertige Zeilen
// werden beim Neustart übersprungen.
'use strict';
const fs = require('fs'), path = require('path');
const {Worker, isMainThread, parentPort, workerData} = require('worker_threads');
const ROOT = path.resolve(__dirname, '../../..');
const NOPP = 8, PER = {base: 300, step: 300, fine: 150, screen: 30};
const clone = o => JSON.parse(JSON.stringify(o));

function load(srv) {
  process.env.LIVE = '../../peak';
  const {HFH, D, M, CHEER} = require(path.join(ROOT, 'tools/peak/harness9.js'))(true);
  const T = require(path.join(ROOT, 'tools/teams/tested.cjs'));
  const P = T.loadPeak(), rk = T.peakRank(P.M, srv === 'jp');   // Rangfolge und Libero wie die Seite
  const best = rk.def[0];
  return {HFH, D, M, CHEER, P, rank: {win: Math.round(best.w * 1000) / 10, meta: best.i, names: P.M.def[best.i].names},
    team: clone(P.M.def[best.i].team), opps: rk.atk.slice(0, NOPP).map(x => ({team: clone(P.M.atk[x.i].team), names: P.M.atk[x.i].names}))};
}

function engine(srv) {
  const C = load(srv), {HFH, D, M, CHEER} = C;
  const R = Object.assign({}, M.rules, {region: srv === 'jp' ? 'jp' : null});
  const wc = t => Object.assign({}, t, {cheer: CHEER});
  const rate = T => { let s = 0; for (const p of [...Object.values(T.slots), T.libero].filter(Boolean)) s += HFH.rating(p, {collLv: 5}).total; return s + HFH.bondRating(T).total + HFH.cheerRating(CHEER, T) + (HFH.coachRating(T.coach) || 0) + HFH.schoolRating(T).total; };
  const ro = C.opps.map(o => rate(o.team));
  function play(team, per, acts) {
    const T = wc(team), rt = rate(T), out = [];
    C.opps.forEach((o, n) => {
      const O = wc(o.team), quick = ro[n] >= rt * 1.15;
      for (let i = 0; i < per; i++) {
        if (quick) { out.push(0); continue; }
        const S = new HFH.PvP(D, O, T, R, 5000 + n * 1000003 + i * 7919);
        if (acts) { const act = S.act.bind(S); S.act = (side, p, type, o2) => { if (side === S.B) { const x = acts.n[p.id] || (acts.n[p.id] = {}); x[type] = (x[type] || 0) + 1; if (p.st && p.st.inspired) acts.insp[p.id] = (acts.insp[p.id] || 0) + 1; } return act(side, p, type, o2); }; }
        const r = S.run(); out.push(r.score[1] > r.score[0] ? 1 : 0); if (acts) acts.matches++;
      }
    });
    return out;
  }
  return Object.assign(C, {play, rate});
}

// welche Lineup Specialty die Aufstellung mit ihren Tags überhaupt erreicht
const specsOf = ({HFH, D}, t, srv) => { const cc = Object.assign(HFH.defaultCC(), {oppSpecialty: 'none', region: srv}); return HFH.lineupSpec(HFH.regionData(D, t, cc), t, cc).active || []; };

// ein Auftrag = Änderungen am Team als Daten, damit er in einen Worker passt
function apply(C, job) {
  const t = clone(C.team), all = [...Object.values(t.slots), t.libero, ...(t.bench || [])].filter(Boolean);
  for (const p of all) if (p.id === job.id) {
    if (job.skill) p.skill = clone(job.skill);
    if (job.off) p.off = job.off;
    if ('memory' in job) p.memory = job.memory;
    if ('pot' in job) p.pot = job.pot;
  }
  if (job.set) Object.assign(t, job.set);
  if (job.swap) { const n = clone(job.swap); if (t.libero && t.libero.id === job.id) t.libero = n; else for (const s in t.slots) if (t.slots[s].id === job.id) t.slots[s] = n; if (t.coach && +t.coach.target === job.id) t.coach.target = n.id; t.bench = (t.bench || []).filter(x => x.id !== n.id); }
  if (job.bench) t.bench = t.bench.filter(x => x.id !== job.bench);
  return t;
}

if (!isMainThread) {
  const C = engine(workerData.srv), H = C.HFH;
  parentPort.on('message', job => {
    try {
      const t = apply(C, job); let keep;
      if (job.bond) { keep = H.BONDS[job.bond]; H.BONDS[job.bond] = null; }
      let res;
      try { const acts = job.acts ? {n: {}, insp: {}, matches: 0} : null; res = {out: C.play(t, job.per, acts), acts}; }
      finally { if (job.bond) H.BONDS[job.bond] = keep; }
      parentPort.postMessage({job, res});
    } catch (e) { parentPort.postMessage({job, err: e.stack || e.message}); }
  });
} else (async () => {
  const [, , srv, OUT] = process.argv;
  if (!['gl', 'jp'].includes(srv) || !OUT) { console.error('node tools/video/peak-team/analyse.cjs gl|jp <ausgabe.jsonl>'); process.exit(2); }
  const C = engine(srv), {HFH: H, D, M} = C, TEAM = C.team;
  const done = new Map();
  if (fs.existsSync(OUT)) for (const l of fs.readFileSync(OUT, 'utf8').split('\n')) if (l.trim()) { const x = JSON.parse(l); done.set(x.k, x); }
  const save = x => { done.set(x.k, x); fs.appendFileSync(OUT, JSON.stringify(x) + '\n'); };

  const N = +process.env.WORKERS || 4, workers = Array.from({length: N}, () => new Worker(__filename, {workerData: {srv}}));
  const queue = [], idle = [...workers];
  const pump = () => { while (idle.length && queue.length) { const w = idle.pop(), q = queue.shift(); w.once('message', m => { idle.push(w); m.err ? q.no(new Error(m.job.k + ' ' + m.err)) : q.yes(m.res); pump(); }); w.postMessage(q.job); } };
  const run = job => new Promise((yes, no) => { queue.push({job, yes, no}); pump(); });

  const BASE = {};   // Ergebnisse des Seiten-Teams je Länge
  const base = per => BASE[per] || (BASE[per] = run({k: 'base', per}).then(r => r.out));
  const mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
  const measure = async job => {
    const b = await base(job.per), a = (await run(job)).out, d = a.map((v, i) => v - b[i]), md = mean(d);
    const po = []; for (let n = 0; n < NOPP; n++) po.push(Math.round(1000 * mean(a.slice(n * job.per, (n + 1) * job.per))) / 10);
    return {win: Math.round(1000 * mean(a)) / 10, d: Math.round(1000 * md) / 10, se: Math.round(1000 * Math.sqrt(mean(d.map(x => (x - md) ** 2)) / d.length)) / 10, n: a.length, po};
  };
  const once = async (k, job, extra) => { if (!done.has(k)) save(Object.assign({k}, extra || {}, await measure(Object.assign({k}, job)))); return done.get(k); };

  const all = [...Object.values(TEAM.slots), TEAM.libero, ...(TEAM.bench || [])].filter(Boolean), ids = all.map(p => p.id);
  if (!done.has('info')) save({k: 'info', srv, specs: specsOf(C, TEAM, srv), ver: H.VERSION, rank: C.rank, opps: C.opps.map(o => ({names: o.names, spec: o.team.specialty})), team: TEAM});
  if (!done.has('roles')) { const r = await run({k: 'roles', per: PER.base, acts: true}), m = r.acts.matches || 1;
    for (const o of [...Object.values(r.acts.n)]) for (const k in o) o[k] = Math.round(100 * o[k] / m) / 100;
    for (const k in r.acts.insp) r.acts.insp[k] = Math.round(100 * r.acts.insp[k] / m) / 100;
    const po = []; for (let n = 0; n < NOPP; n++) po.push(Math.round(1000 * mean(r.out.slice(n * PER.base, (n + 1) * PER.base))) / 10);
    save({k: 'roles', win: Math.round(1000 * mean(r.out)) / 10, po, acts: r.acts.n, insp: r.acts.insp}); }

  const jobs = [];
  // Lineup Specialty, Auto Switch, Libero-Rolle, Bond-Sterne, jede Bindung, Bank
  for (const sp of ['auto', 'receive', 'power', 'quick', 'block']) jobs.push(once('spec:' + sp, {per: PER.step, set: {specialty: sp}}));
  jobs.push(once('autoswitch', {per: PER.step, set: {autoSwitch: !TEAM.autoSwitch}}, {now: !TEAM.autoSwitch}));
  for (const r of ['MB', 'WS', 'OP', 'off']) jobs.push(once('lifor:' + r, {per: PER.step, set: {liberoFor: r}}));
  for (const b of [1, 3]) jobs.push(once('bondstar:' + b, {per: PER.step, set: {bondStar: b, bondStars: null}}));
  const bonds = H.bondRating(TEAM);
  const bondIds = D.bonds.filter(b => (b.chars || []).filter(id => ids.includes(id)).length >= 2 && (b.chars || []).every(id => ids.includes(id))).map(b => b.id);
  if (!done.has('bonds')) save({k: 'bonds', list: bondIds.map(id => ({id, name: D.bondById[id].name})), rating: bonds.total});
  for (const id of bondIds) jobs.push(once('bond:' + id, {per: PER.step, bond: id}));
  for (const p of TEAM.bench || []) jobs.push(once('bench:' + p.id, {per: PER.step, bench: p.id}));

  const owner = x => { const n = (/: (.*)$/.exec(x.name) || [])[1]; return n && D.characters.find(c => c.name === n); };
  const onSrv = id => srv === 'jp' || H.isGlobal(id);
  for (const p of all) {
    const id = p.id, ch = D.charById[id];
    for (const s of ['S1', 'S2', 'S3', 'S4', 'R2', 'R4']) if (ch.skills[s]) jobs.push(once(`off:${id}:${s}`, {per: PER.step, id, off: [s]}));
    // Resonanz: feste Leiter wie tools/reso/peak.cjs (R1 1111, dann Ult bis 5, dann S1, S2)
    const max = H.skillMaxOf(ch), MAX = {}, cur = {};
    for (const k of ['S1', 'S2', 'S3', 'S4']) if (ch.skills[k]) { MAX[k] = max[k]; cur[k] = 1; }
    const sum = s => Object.values(s).reduce((a, v) => a + v, 0), order = ['S4', 'S4', 'S4', 'S4', 'S1', 'S2', 'S1', 'S2', 'S3', 'S3'].filter(k => k in MAX);
    let i = 0;
    for (let s = sum(cur); s < sum(MAX); s += 2) {
      while (sum(cur) < s && i < order.length) { const k = order[i++]; if (cur[k] < MAX[k]) cur[k]++; }
      if (sum(cur) >= sum(MAX)) break;
      const R = H.resFromSkills(ch, cur), skill = Object.assign({}, cur);
      jobs.push(once(`reso:${id}:${R}`, {per: PER.step, id, skill}, {R, skill}));
    }
    // Memorys: alle passenden grob, die besten 4 und die getragene genau
    const fit = D.memories.filter(x => x.pos === ch.pos && (srv === 'jp' || !owner(x) || H.isGlobal(owner(x).id)));
    for (const tier of [5, 1]) jobs.push((async () => {
      if (done.has(`mem:${id}:${tier}`)) return;
      const set = mid => ({id, memory: mid ? {id: mid, lv: tier} : null});
      const rough = await Promise.all(fit.map(async x => [x.id, (await measure(Object.assign({k: 'm', per: PER.screen}, set(x.id)))).d]));
      const keep = rough.sort((a, b) => b[1] - a[1]).slice(0, 4).map(x => x[0]);
      if (p.memory && !keep.includes(p.memory.id)) keep.push(p.memory.id);
      const none = await measure(Object.assign({k: 'm', per: PER.fine}, set(null)));
      const top = (await Promise.all(keep.map(async mid => Object.assign({id: mid, name: D.memById[mid].name}, await measure(Object.assign({k: 'm', per: PER.fine}, set(mid))))))).sort((a, b) => b.d - a.d);
      save({k: `mem:${id}:${tier}`, tier, none, top, checked: fit.length, worn: p.memory ? p.memory.id : null});
    })());
    jobs.push(once(`pot:none:${id}`, {per: PER.step, id, pot: null}));
    if (p.pot) jobs.push(once(`pot:lvl6:${id}`, {per: PER.step, id, pot: Object.assign({}, p.pot, {lvl: 6})}));
    // Ersatz, wenn die Karte fehlt: jede Karte der Position mit fertigem Meta-Build (nur Start-Sechs und Libero)
    if (!(TEAM.bench || []).some(x => x.id === id)) jobs.push((async () => {
      if (done.has('bud:' + id)) return;
      // jeder Spieler nur einmal: keine zweite Karte eines Spielers, der schon auf dem Feld oder der Bank steht
      const person = n => String(n).replace(/\s*\(.*\)\s*$/, '').trim(), taken = new Set(all.filter(q => q.id !== id).map(q => person(D.charById[q.id].name)));
      const cands = D.characters.filter(c => c.pos === ch.pos && !ids.includes(c.id) && !taken.has(person(c.name)) && M.builds[c.id] && onSrv(c.id));
      const rough = await Promise.all(cands.map(async c => [c.id, (await measure({k: 'b', per: PER.screen, id, swap: M.builds[c.id]})).d]));
      const keep = rough.sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]);
      const top = (await Promise.all(keep.map(async cid => Object.assign({id: cid}, await measure({k: 'b', per: PER.fine, id, swap: M.builds[cid]}))))).sort((a, b) => b.d - a.d);
      save({k: 'bud:' + id, top, checked: cands.length});
    })());
  }
  let n = 0; const t0 = Date.now(), total = jobs.length;
  await Promise.all(jobs.map(j => j.then(() => { if (++n % 10 === 0 || n === total) console.log(srv, n + '/' + total, Math.round((Date.now() - t0) / 1000) + 's'); })));
  console.log('fertig', srv);
  for (const w of workers) w.terminate();
})().catch(e => { console.error(e); process.exit(1); });
