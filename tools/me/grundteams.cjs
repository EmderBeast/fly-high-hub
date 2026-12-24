#!/usr/bin/env node
/* Teams mit Ersatz (24.12.2026): Was schafft ein Konto, dem Karten fehlen? „Für dich“, „Worauf sparen?“ und „Banner-Wert“ rechnen damit (me/sparen.js).
   Keine Suche: Die Teams stehen alle schon im Hub. Je Platz wird die Karte durch jede andere ersetzt, die es gibt, und gemessen, wie viel Score das kostet
   (gleiche Startwerte wie das volle Team). Diese Teams zählen:
     gl_, jp_   die acht Bestteams von heute („Beste Teams“ im CC-Simulator)
     zeit_      die Bestteams früherer Global-Stände (Zeitachse von „Bald in Global“): für Konten, denen viele SP fehlen, das erste ganz ohne SP
     ohne_      die besten bekannten Teams ohne Korai Hoshiumi (Winter Sports). Sie stehen nur in tools/me/teams.json, mit ihrer Ausrüstung in g
     bald_      die Teams der kommenden Karten („Bald in Global“)
     def_, atk_ Peak, Abwehr und Angriff: aus der Peak-Meta das stärkste Team, dazu immer das nächste mit weniger SP, bis zu dem ganz ohne (def_gl_…, atk_jp_…)
     pkgl_      dieselbe Meta: was Japans Teams gegen die Teams halten und gewinnen, die in Global gespielt werden (nur der Wert, ohne Ersatz)

   node tools/me/grundteams.cjs messen <Ordner> [Muster]   z. B. "^gl_". Ein Neustart rechnet nur, was fehlt. WORKER=4 (Vorgabe) heißt vier Kerne:
                                                           rund 20 Minuten für die vier Bestteams einer Region, einige Stunden für alle
   node tools/me/grundteams.cjs sammeln <Ordner>           schreibt tools/me/teams.json, danach node tools/me/build.cjs. Was nicht neu gemessen ist, bleibt stehen
   node tools/me/grundteams.cjs liste                      zeigt die Teams und wie alt ihre Messung ist

   Je Platz spielen alle Karten der Region kurz vor (8 Matches), die besten jeder Gruppe (alle, ohne SP, bis SSR, R und N) 32 Matches, die besten davon mit frischen
   Startwerten 160 Matches, bei den Bestteams von heute 400. Kein Spieler steht dabei zweimal im Team, auch nicht in zwei Fassungen. Fehlt der Hauptangreifer, greift sein
   Ersatz an. Ausrüstung des Ersatzes: wie in den „Besten Teams“, sonst aus seinem eigenen Bestteam, sonst Potentials nach Guide und die Memory der fehlenden Karte, wenn
   sie zur Position passt. Genauso setzt ihn der CC-Simulator ein (cc/scantake.js, voll).
   Das Einsteiger-Team je Boss-Typ (arm, das erste der Zeitachse, in teams.json a) ist für Konten, die fast nichts haben: Für jeden seiner sechs Startplätze sind sechs R- und
   N-Karten gemessen, und me/sparen.js lässt dort auch jeden anderen spielen, zu einem vorsichtig geschätzten Wert.
   Peak genauso, nur zählt dort der Anteil gewonnener Matches gegen dieselben Teams wie auf der Peak-Seite (Global gegen Global, Japan gegen alle). Weil Siege stark streuen,
   entscheidet in den beiden Vorrunden der Punktabstand, erst am Ende die Siegquote aus 320 Matches (etwa ±3 Punkte), bei schwachen Teams aus 640.
   Gemessen am 24.12.2026 mit Fassung 4.63.325. Eine zweite, getrennte Messung der vier Global-Bestteams lag bei 162 gemeinsamen Karten im Mittel 0,2 Punkte daneben. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), { isMainThread, Worker, parentPort, workerData } = require('worker_threads');
const R = require('../reso/lib.cjs'), ZIEL = path.join(__dirname, 'teams.json'), NR = [1, 2, 3, 4, 5, 6], OPPS = ['receive', 'quick', 'power', 'block'], rd = p => fs.readFileSync(path.join(R.ROOT, p), 'utf8');
const html = require('../cc-seite.cjs')(rd), C = R.loadCC(), { HFH, D } = C, { clone } = R, zeile = k => { const i = html.indexOf(k) + k.length; return JSON.parse(html.slice(i, html.indexOf('\n', i)).replace(/;\s*$/, '')); };
const ARM = 6, ch = id => D.charById[id], figur = id => ch(id).name.replace(/\s*\(.*\)\s*$/, '').trim(), leute = t => [...NR.map(k => t.slots[k]), t.libero, ...(t.bench || [])].filter(Boolean);

// ---------------------------------------------------------------- die Teams
const SOON = zeile('HFH.SOON = '), JETZT = SOON.now, ORDER = HFH.SP_ORDER || [], TAB = (reg, o) => `BEST_B_${reg === 'jp' ? 'JP' : 'G'}_${o[0].toUpperCase()}`;
const FIT = (() => { const c = vm.createContext({ HFH: {} }); c.window = c; vm.runInContext(rd('cc/data/' + fs.readdirSync(path.join(R.ROOT, 'cc/data')).find(f => /^soon_extra\./.test(f))), c); return c.HFH.SOON_FIT; })();
// Potentials nach Guide: dieselben Funktionen wie auf der Seite
const guide = (() => { const a = html.indexOf('const POT_ROMAN = '), z = html.indexOf('// what a guide build has'), g = html.indexOf('HFH.POT_GUIDE = ') + 16;
  HFH.POT_GUIDE = new Function('return ' + html.slice(g, html.indexOf('\n', g)).replace(/;?\s*\}\)\(.*$/, ''))(); return new Function('HFH', 'clone', 'fmt', 'LOC', 'pgN', html.slice(a, z) + '; return guidePresets;')(HFH, clone, String, () => 'en', String); })();
const HEUTE = {}; for (const reg of ['gl', 'jp']) for (const o of OPPS) HEUTE[reg + o] = zeile(`const ${TAB(reg, o)} = `);
// Eine Karte voll ausgebaut, wie voll() in cc/scantake.js. alt = für wen sie einspringt, aus = eigene Ausrüstung aus tools/me/teams.json (g)
function karte(reg, id, o, alt, aus) {
  const max = R.skMax(C, ch(id)), g = guide(id)[0], G = aus && aus[id];
  if (G) return { id, lv: 80, skill: max, memory: G[0] ? { id: G[0], lv: 5 } : null, pot: G[1] ? { set4: G[1][0], set2: G[1][1], buff: G[1][2] } : g ? clone(g.pot) : null };
  for (const t of [o, ...OPPS.filter(x => x !== o)].map(x => HEUTE[reg + x]).concat(R.ptTeam(C, reg, id, o))) { const p = t && leute(t).find(x => x.id === id); if (p) return clone(p); }
  const M = alt && alt.memory && D.memById[alt.memory.id]; return { id, lv: 80, skill: max, memory: M && M.pos === ch(id).pos ? clone(alt.memory) : null, pot: g ? clone(g.pot) : null };
}
function alleTeams() {
  const T = [], page = t => Object.assign(clone(t), { cheer: HFH.cheerTeam(HFH.cheerMax()), collLv: 5, collLvs: {}, bench: (t.bench || []).filter(Boolean), setterSlot: t.setterSlot || 'auto' }), alt = fs.existsSync(ZIEL) ? JSON.parse(fs.readFileSync(ZIEL, 'utf8')) : { cc: [] };
  for (const reg of ['gl', 'jp']) for (const o of OPPS) T.push({ k: `${reg}_${o}`, art: 'heute', reg, o, at: reg === 'gl' ? JETZT : 99, q: `b_${reg === 'jp' ? 'jp' : 'g'}_${o[0]}`, t: page(HEUTE[reg + o]), n: 400 });
  for (const o of OPPS) for (const g of SOON.tl[o]) { const bald = g.a > JETZT, k = `${bald ? 'bald' : 'zeit'}_${o}_${g.a}`; if (g.a === JETZT || !FIT[`${o}_${g.a}`] || !bald && alt.cc.length && !alt.cc.some(t => t.k === k)) continue;   // von früher nur die Stände, die schon dabei sind
    const t = page(FIT[`${o}_${g.a}`].t); if (bald) t.collLvs = Object.fromEntries(HFH.DATA.collections.filter(b => Object.keys(b.chars).some(id => ORDER.indexOf(+id) > g.a)).map(b => [b.id, 0]));   // Bonds, deren Karten es dann noch nicht gibt
    T.push({ k, art: bald ? 'bald' : 'zeit', reg: bald ? 'glf' : 'gl', o, at: bald ? g.a : JETZT, ab: g.a, arm: g === SOON.tl[o][0], q: `${o}_${g.a}`, main: g.m, t, n: 160 }); }
  for (const x of alt.cc.filter(x => /^ohne_/.test(x.k))) { const o = OPPS.find(p => p[0] === x.o), w = x.t || {}, pl = id => id ? karte('gl', id, o, null, x.g) : null, F = HEUTE['gl' + o].coach;
    T.push({ k: x.k, art: 'ohne', reg: 'gl', o, at: JETZT, main: x.m, g: x.g, n: 160, t: page({ slots: Object.fromEntries(NR.map((n, i) => [n, pl(x.s[i])])), libero: pl(x.li), bench: x.b.map(pl), subs: (x.u || []).map(([r, a, z]) => ({ afterRally: r, out: a, in: z })), liberoFor: w.lf || 'MB', opening: w.op || [],
      attackRest: w.ar || null, blockLead: w.bl || null, concedeFirst: !!w.cd, priority: w.pr || [], attackPolicy: w.ap || 'smart', finisher: w.fi || null, finishPoint: w.fp, setterSlot: w.ss, coach: Object.assign(clone(F), { id: w.co, target: w.ct || 'random' }, w.cp ? { pas: w.cp } : {}), bondStar: 5 }) }); }
  for (const g of T) g.main = g.main || g.t.attackRest || (g.t.opening || [])[0] || null; return T;
}
// Was außer der Aufstellung zum Team gehört: Libero für wen, wer eröffnet, wer danach angreift, Block, erster Punkt, wer den letzten Punkt macht, Coach und sein Ziel
function taktik(t) {
  const o = {}, setz = (k, v) => { if (v !== undefined && v !== null && v !== false && v !== '' && !(Array.isArray(v) && !v.length)) o[k] = v; };
  setz('lf', t.liberoFor); setz('op', t.opening); setz('ar', t.attackRest); setz('bl', t.blockLead); if (t.concedeFirst) o.cd = 1; setz('fi', t.finisher); setz('fp', t.finisher ? t.finishPoint : null); setz('pr', t.priority);
  if (t.attackPolicy && t.attackPolicy !== 'smart') o.ap = t.attackPolicy; if (t.setterSlot && t.setterSlot !== 'auto') o.ss = t.setterSlot; if (t.coach) { setz('co', t.coach.id); if (+t.coach.target) o.ct = +t.coach.target; } return o;
}
// ---------------------------------------------------------------- Peak (die Teams und Regeln der Peak-Seite)
const PEAK = () => PEAK.x || (PEAK.x = (() => {
  process.env.LIVE = process.env.LIVE || '../../peak'; const P = require('../peak/harness9.js')(true), M = P.M, cell = new Map(M.res.map(r => [r[0] + ':' + r[1], r[2]])), L = { atk: M.atk, def: M.def };
  // Gegen wen zählt die Siegquote? Wie in tools/me/build.cjs: ein Global-Team gegen die andere Seite in Global, eins mit Karten, die es nur in Japan gibt, gegen alle
  const gegner = (seite, reg) => { const G = seite === 'atk' ? L.def : L.atk; return G.map((x, i) => i).filter(i => reg === 'jp' || G[i].global); }, sieg = (seite, i, j) => seite === 'atk' ? cell.get(i + ':' + j) : 1 - cell.get(j + ':' + i);
  const quote = (seite, i) => { const l = gegner(seite, L[seite][i].global ? 'gl' : 'jp').map(j => sieg(seite, i, j)); return l.reduce((a, b) => a + b, 0) / l.length; };
  // Schwere und leichte Gegner im Wechsel, damit auch wenige Matches ein Querschnitt sind
  const reihe = (seite, reg) => { const andere = seite === 'atk' ? 'def' : 'atk', l = gegner(seite, reg).sort((a, b) => quote(andere, b) - quote(andere, a)), n = l.length, o = []; let f = 0; while (o.length < n) { f = (f + 0.618034) % 1; let i = Math.floor(f * n); while (o.includes(l[i])) i = (i + 1) % n; o.push(l[i]); } return o.map(i => L[andere][i].team); };
  return { ...P, M, L, quote, reihe, wer: t => Object.assign({}, t, { cheer: P.CHEER }) };
})());
// Ein Match des Teams t auf der Seite g.o gegen den i-ten Gegner: [gewonnen, Punktabstand]
function pkSpiel(g, t, reg, i, frisch) {
  const P = PEAK(), k = g.o + reg, F = pkSpiel[k] || (pkSpiel[k] = P.reihe(g.o, reg).map(P.wer)), f = F[i % F.length], T = P.wer(t), s = (frisch ? 50000021 : 1000) + Math.floor(i / F.length) * 7919 + i % F.length, r = (g.o === 'atk' ? new P.HFH.PvP(P.D, T, f, P.M.rules, s) : new P.HFH.PvP(P.D, f, T, P.M.rules, s)).run(), d = (r.score[0] - r.score[1]) * (g.o === 'atk' ? 1 : -1);
  return [d > 0 ? 100 : 0, d];
}
// Das stärkste Team der Meta, dann immer das nächste mit weniger SP als alle davor (mindestens drei andere Karten), dazu die drei stärksten, die sich deutlich unterscheiden
function peakTeams() {
  const P = PEAK(), T = [], wer = t => new Set(leute(t).map(p => p.id)), sp = t => [...wer(t)].filter(id => ch(id).rarity === 'SP').length, anders = (a, b) => [...wer(a)].filter(id => !wer(b).has(id)).length;
  for (const reg of ['gl', 'jp']) for (const seite of ['def', 'atk']) {
    const l = P.L[seite].map((x, i) => ({ i, t: Object.assign(clone(x.team), { bench: (x.team.bench || []).filter(Boolean) }), sc: 100 * P.quote(seite, i), da: !!x.global === (reg === 'gl') })).filter(x => x.da).sort((a, b) => b.sc - a.sc), nimm = [];
    for (const x of l) if (nimm.every(y => anders(x.t, y.t) >= 3) && (nimm.length < 3 || nimm.every(y => sp(x.t) < sp(y.t)))) nimm.push(x);
    nimm.forEach((x, n) => T.push({ k: `${seite}_${reg}_${n}`, art: 'peak', pk: 1, arm: n === nimm.length - 1, reg, o: seite, at: reg === 'gl' ? JETZT : 99, main: x.t.attackRest || +(x.t.coach || {}).target || null, sc: x.sc, t: x.t, n: x.sc < 30 ? 640 : 320 }));
    if (reg === 'jp') for (const x of l) T.push({ k: `pkgl_${seite}_${x.i}`, art: 'liste', pk: 1, reg, o: seite, at: 99, t: x.t, sc: x.sc, n: 640 });
  }
  return T;
}
const alle = () => alleTeams().concat(peakTeams()), { peakSig } = require('./lib.cjs');
// Woran man sieht, ob eine Messung noch zum Team gehört (zwei Teams mit derselben Aufstellung können verschiedene Gegner haben)
const kennung = ({ reg, o, t }) => JSON.stringify([reg, o, NR.map(k => t.slots[k] && t.slots[k].id), t.libero && t.libero.id, t.bench.map(p => p.id), (t.subs || []).map(u => [u.afterRally, u.out, u.in]), taktik(t)]);

// Eine Karte in Peak: ihre Ausrüstung aus der Peak-Meta, sonst Potentials nach Guide und die Memory der fehlenden Karte, wenn sie zur Position passt
function pkKarte(id, alt) {
  const B = PEAK().M.builds[id], max = R.skMax(C, ch(id)); if (B) return Object.assign(clone(B), { id, lv: 80, skill: max });
  const g = guide(id)[0], M = alt && alt.memory && D.memById[alt.memory.id]; return { id, lv: 80, skill: max, memory: M && M.pos === ch(id).pos ? clone(alt.memory) : null, pot: g ? clone(g.pot) : null };
}
// Das Team g mit c auf dem Platz von weg (null = der Platz auf der Bank bleibt leer, der Starter spielt weiter)
function tausch(g, weg, c) {
  const t = clone(g.t), alt = leute(t).find(p => p.id === weg), p = c ? g.pk ? pkKarte(c, alt) : karte(g.reg === 'jp' ? 'jp' : 'gl', c, g.o, alt, null) : null, neu = q => q && q.id === weg ? p && clone(p) : q, ziel = weg === g.main ? c : g.main;
  NR.forEach(k => { t.slots[k] = neu(t.slots[k]); }); t.libero = neu(t.libero); t.bench = t.bench.map(neu).filter(Boolean); t.subs = (t.subs || []).filter(u => c || u.in !== weg && u.out !== weg).map(u => Object.assign({}, u, { out: u.out === weg ? c : u.out, in: u.in === weg ? c : u.in }));
  if (t.coach && t.coach.target === weg) t.coach.target = ziel; for (const k of ['opening', 'priority']) if (Array.isArray(t[k])) t[k] = t[k].map(i => i === weg ? ziel : i);
  if (t.attackRest === weg) t.attackRest = ziel; if (t.blockLead === weg) t.blockLead = null; if (t.finisher === weg) t.finisher = null; return t;
}

if (!isMainThread) {
  // Ein Match: [was zählt, wonach die Vorrunden sortieren]. CC: beides der Score. Peak: gewonnen (0 oder 100) und der Punktabstand
  const T = new Map((workerData.pk ? alle() : alleTeams()).map(g => [g.k, g])), ccSpiel = (g, t, reg, i, frisch) => { const v = new HFH.Sim(D, clone(t), Object.assign(HFH.defaultCC(), { oppSpecialty: g.o, region: reg }), (frisch ? 50000021 : 1000) + i * 7919, {}).run().score; return [v, v]; }, spiel = (g, ...x) => (g.pk ? pkSpiel : ccSpiel)(g, ...x), voll = {};
  // Gibt es die Karte beim Stand at (Platz in HFH.SP_ORDER, 99 = Japan)? Was keine SP ist, muss heute schon erschienen sein (Release-Plan)
  const PLAN = new Map(require('./lib.cjs').wikiVar(rd('wiki/lib/release.js'), 'HFH_REL').chars.map(c => [c.id, c.gl || ''])), TAG = new Date().toISOString().slice(0, 10);
  const mittel = (a, k = 0) => a.reduce((x, y) => x + y[k], 0) / a.length, rar = id => id ? ch(id).rarity : '-', da = (id, at) => { if (at === 99) return true; const i = ORDER.indexOf(id); return i >= 0 ? i <= at : !PLAN.has(id) || !!PLAN.get(id) && PLAN.get(id).slice(0, 10) <= TAG; };
  const basis = (g, reg, n) => { const B = voll[g.k + reg] || (voll[g.k + reg] = []), t = clone(g.t); if (reg !== g.reg && !g.pk) delete t.collLvs; while (B.length < n) B.push(spiel(g, t, reg, B.length, true)); return B.slice(0, n); };
  parentPort.on('message', ({ k, weg, n }) => {
    const g = T.get(k), N = n || g.n;
    if (!weg && g.pk) return parentPort.postMessage({ k, sc: g.sc, [g.reg === 'gl' ? 'jp' : 'gl']: mittel(basis(g, g.reg === 'gl' ? 'jp' : 'gl', n || 640)) });
    if (!weg) return parentPort.postMessage({ k, sc: mittel(basis(g, g.reg, n || 400)) / 1e6, ...(g.reg === 'jp' ? {} : { jp: mittel(basis(g, 'jp', n || 400)) / 1e6 }) });
    const ids = leute(g.t).map(p => p.id), li = !!g.t.libero && g.t.libero.id === weg, start = NR.some(x => g.t.slots[x] && g.t.slots[x].id === weg), im = new Set(ids.filter(y => y !== weg).map(figur));
    let L = D.characters.filter(y => !ids.includes(y.id) && da(y.id, g.at) && (y.pos === 'Li') === li && !im.has(figur(y.id))).map(y => ({ id: y.id })); if (!li && !start) L.push({ id: 0 }); for (const c of L) c.t = tausch(g, weg, c.id || null);
    const gruppen = [[() => true, 10, 3], [c => c.id && rar(c.id) !== 'SP', 6, 2], [c => c.id && /^(SSR|SR|R|N)$/.test(rar(c.id)), 5, 2], [c => c.id && /^(R|N)$/.test(rar(c.id)), ...(g.arm && start ? [8, ARM] : [3, 1])], ...(g.art === 'bald' ? [[c => !c.id || da(c.id, JETZT), 7, 3]] : [])];
    for (const [i, m] of [[1, 8], [2, g.pk ? 48 : 32]]) { for (const c of L) c.v = mittel(Array.from({ length: m }, (_, j) => spiel(g, c.t, g.reg, j)), 1); L.sort((a, b) => b.v - a.v); L = [...new Set([...gruppen.flatMap(q => L.filter(q[0]).slice(0, q[i])), ...L.filter(c => !c.id)])]; }
    // Verlust in % vom Wert des vollen Teams. In Peak ist das die Siegquote aus der Meta, sie ist mit viel mehr Matches gespielt als die hier
    const B = mittel(basis(g, g.reg, N)); parentPort.postMessage({ k, weg, n: N, l: L.map(c => [c.id, Math.round(1000 * (mittel(Array.from({ length: N }, (_, j) => spiel(g, c.t, g.reg, j, true))) - B) / (g.pk ? g.sc : B)) / 10]).sort((a, b) => b[1] - a[1]) });
  });
} else {
  module.exports = { alle, alleTeams, kennung, taktik, karte, tausch, ZIEL };
  const [, , was, ordner, muster] = process.argv, datei = () => path.join(ordner, 'grundteams.jsonl'), lies = () => fs.existsSync(datei()) ? fs.readFileSync(datei(), 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)) : [], r1 = v => Math.round(v * 10) / 10;
  if (require.main !== module) return;
  if (was === 'liste') { const x = JSON.parse(fs.readFileSync(ZIEL, 'utf8')), da = new Map(x.cc.concat(x.peak || []).map(t => [t.k, t])); for (const g of alle().filter(g => g.art !== 'liste')) console.log(g.k.padEnd(18), (g.main ? figur(g.main) : '').padEnd(22), da.has(g.k) ? `${da.get(g.k).v || da.get(g.k).j} %, gemessen` : 'noch nicht gemessen'); }
  else if (was === 'messen' && ordner) {
    fs.mkdirSync(ordner, { recursive: true }); const n = +process.env.MATCHES || 0, fertig = new Set(lies().filter(x => x.ver === HFH.VERSION).map(x => x.ken + '|' + (x.weg || ''))), T = alle().filter(g => !muster || new RegExp(muster).test(g.k)), ken = new Map(T.map(g => [g.k, kennung(g)]));
    const J = T.flatMap(g => [null, ...(g.art === 'liste' ? [] : new Set(leute(g.t).map(p => p.id)))].map(weg => ({ k: g.k, weg, n }))).filter(j => !fertig.has(ken.get(j.k) + '|' + (j.weg || ''))), offen = J.length, t0 = Date.now(), pk = T.some(g => g.pk); let zahl = 0; console.log(`${T.length} Teams, ${offen} Aufgaben offen (Fassung ${HFH.VERSION})`);
    Promise.all(Array.from({ length: Math.min(offen, +process.env.WORKER || 4) }, () => new Promise((ja, nein) => { const w = new Worker(__filename, { workerData: { pk } }), weiter = () => { const a = J.shift(); if (a) w.postMessage(a); else { w.terminate(); ja(); } }; w.on('error', nein);
      w.on('message', o => { fs.appendFileSync(datei(), JSON.stringify(Object.assign({ ver: HFH.VERSION, ken: ken.get(o.k) }, o)) + '\n'); console.log(`${++zahl}/${offen} ${Math.round((Date.now() - t0) / 1000)} s  ${o.k} ${o.weg ? 'ohne ' + ch(o.weg).name + ': ' + o.l.slice(0, 6).map(([id, v]) => (id ? ch(id).name : 'niemand') + ' ' + v + ' %').join(' | ') : ['sc', 'gl', 'jp'].filter(q => o[q] != null).map(q => q + ' ' + r1(o[q])).join(', ')}`); weiter(); }); weiter(); })))
      .catch(e => { console.error(e); process.exit(1); });
  } else if (was === 'sammeln' && ordner) {
    // Es zählt nur, was mit der Fassung der letzten Messung gespielt ist: Ältere Zeilen im selben Ordner gehören zu anderen Punktzahlen
    const Z = lies(), ver = (Z[Z.length - 1] || {}).ver, fremd = Z.filter(x => x.ver !== ver).length; if (fremd) console.log(`${fremd} Zeilen aus einer anderen Fassung als ${ver} zählen nicht`);
    const alt = JSON.parse(fs.readFileSync(ZIEL, 'utf8')), vorher = new Map(alt.cc.concat(alt.peak || []).map(t => [t.k, t])), M = new Map(Z.filter(x => x.ver === ver).map(x => [x.ken + '|' + (x.weg || ''), x])), T = alle(), tabs = L_CC().bestAvg.tabs, top = {}, neu = [], mess = (g, weg) => M.get(kennung(g) + '|' + (weg || ''));
    for (const g of T) if (g.art === 'heute' && mess(g)) top[g.reg + g.o] = mess(g).sc;
    // Ersatz je Platz: bis zur ersten Karte, die jeder hat (R, N), dazu eine weitere, falls die schon woanders einspringt, bei arm so viele wie Startplätze. Nach „Platz leer“ (0) kommt
    // nichts Besseres mehr
    const kurz = (l, viele) => { const o = []; let nach = 0; for (const [id, d] of l) { if (nach > (viele ? ARM - 1 : 1)) break; const jeder = id && /^(R|N)$/.test(ch(id).rarity); o.push(id || 0, r1(d)); if (!id) break; if (jeder || nach && !viele) nach++; } const leer = l.find(x => !x[0]); if (leer && !o.some((x, i) => i % 2 === 0 && !x)) o.push(0, r1(leer[1])); return o; };
    // Was nicht (ganz) gemessen ist, bleibt, wie es war
    const zeilen = (l, wert) => l.map(g => { const m = mess(g), ids = [...new Set(leute(g.t).map(p => p.id))], e = ids.map(id => mess(g, id)), a = vorher.get(g.k), w = m && e.every(Boolean) && wert(g, m, a, id => e[ids.indexOf(id)].l); if (!w) { if (!a) console.log(`${g.k}: noch nicht (ganz) gemessen, fehlt`); return a; } neu.push(g.k);
      return { k: g.k, o: g.pk ? g.o : g.o[0], ...w, ...(g.q ? { q: g.q } : {}), m: g.main, s: NR.map(k => g.t.slots[k] ? g.t.slots[k].id : null), li: g.t.libero ? g.t.libero.id : null, b: g.t.bench.map(p => p.id), u: (g.t.subs || []).map(u => [u.afterRally, u.out, u.in]),
        ...(g.pk ? g.t.specialty && g.t.specialty !== 'auto' ? { spec: g.t.specialty } : {} : { t: Object.assign(taktik(g.t), a && a.t && a.t.cp ? { cp: a.t.cp } : {}) }), ...(g.g ? { g: g.g } : {}), ...(g.arm ? { a: 1 } : {}), al: Object.fromEntries(ids.map((id, i) => [id, kurz(e[i].l, g.arm && NR.some(k => (g.t.slots[k] || {}).id === id))])) }; }).filter(Boolean);
    const cc = zeilen(T.filter(g => !g.pk), (g, m, a, l) => { const jp = g.reg === 'jp', t = top[(jp ? 'jp' : 'gl') + g.o]; if (!t) return null; if (jp) return { j: r1(100 * m.sc / t) };
      // „fair“ (Bald in Global) = Abstand zweier Teams derselben Suche: Die Teams der kommenden Karten sind weniger gründlich gesucht als die von heute, der bloße Abstand (r) wäre zu
      // klein. Das gilt nur, soweit die neuen Karten da sind: n = wie viel jede davon ausmacht (Verlust mit dem besten Ersatz, den es heute schon gibt)
      // Japan hat diese Karten schon. Dort ist nichts stärker als das Bestteam: bald_receive_46 (dasselbe Team, zwei eröffnen) lag nach 160 Matches 2,5 % darüber, nach 3.000 noch 0,7 %
      const neueKarten = g.art === 'bald' ? [...new Set(leute(g.t).map(p => p.id))].filter(id => ORDER.indexOf(id) > JETZT) : [], dabei = c => !c || ORDER.indexOf(c) <= JETZT;
      return { v: r1(100 * (g.art === 'bald' ? Math.max(m.sc / t, ((SOON.fair || {})[g.o] || {})[g.ab] || 0) : m.sc / t)), ...(g.art === 'bald' ? { r: r1(100 * m.sc / t), n: Object.fromEntries(neueKarten.map(id => [id, Math.max(1, Math.round(-100 * Math.log(1 + Math.min(0, (l(id).find(x => dabei(x[0])) || [0, 0])[1]) / 100)))])) } : {}), ...(top['jp' + g.o] ? { j: r1(Math.min(100, 100 * m.jp / top['jp' + g.o])) } : a && a.j ? { j: a.j } : {}) }; });
    // Peak: die Siegquote der eigenen Region steht auf der Peak-Seite, die in der anderen ist hier gemessen. pkgl = Japans Meta gegen die Teams in Global, je Aufstellung
    const peak = zeilen(T.filter(g => g.art === 'peak'), (g, m) => g.reg === 'gl' ? { v: r1(g.sc), j: r1(m.jp) } : { v: r1(m.gl), j: r1(g.sc) }), pkgl = Object.assign({}, alt.pkgl, Object.fromEntries(T.filter(g => g.art === 'liste' && mess(g)).map(g => [peakSig(g.o, NR.map(k => (g.t.slots[k] || {}).id), (g.t.libero || {}).id, g.t.bench.map(p => p.id)), r1(mess(g).gl)])));
    const avg = Object.assign({}, alt.avg); Object.entries(tabs).forEach(([k, t]) => { const g = T.find(x => x.q === k); if (g && neu.includes(g.k)) avg[k] = t.avg; });
    // Ein neues Bestteam ist die neuen 100 %. Teams, die nicht mit gemessen sind, zählten am alten und rutschen um denselben Anteil nach unten
    const wie = t => t && JSON.stringify([t.s, t.li, t.b, t.u, t.t]), rutsch = Object.fromEntries(cc.filter(t => /^b_/.test(t.q) && neu.includes(t.k) && alt.avg && alt.avg[t.q] && wie(t) !== wie(vorher.get(t.k))).map(t => [t.q.slice(2), alt.avg[t.q] / avg[t.q]]));
    for (const t of cc) if (!neu.includes(t.k)) for (const [f, reg] of [['v', 'g'], ['r', 'g'], ['j', 'jp']]) if (t[f] && rutsch[reg + '_' + t.o]) t[f] = r1(t[f] * rutsch[reg + '_' + t.o]);
    fs.writeFileSync(ZIEL, JSON.stringify(Object.assign({}, alt, neu.some(k => /^(gl|jp)_/.test(k)) ? { ver, date: new Date().toISOString().slice(0, 10) } : {}, { avg, cc, peak, pkgl })).replace(/\{"k":/g, '\n$&') + '\n'); console.log(`${ZIEL}: ${neu.length} Teams neu, ${cc.length + peak.length - neu.length} wie vorher`);
  } else { console.error('node tools/me/grundteams.cjs <messen|sammeln|liste> … (siehe Kopf der Datei)'); process.exit(2); }
}
function L_CC() { return require('./lib.cjs').cc(html); }
