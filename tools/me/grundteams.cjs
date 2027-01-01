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
   node tools/me/grundteams.cjs zusammen <Ordner> [Muster] nach dem Sammeln: spielt je Team Zufallskonten nach und lernt, was mehrere Fehlende zusammen kosten. Danach noch einmal sammeln.
                                                           Rund eine Viertelstunde für alle Peak-Teams ("^(def|atk)_")
   node tools/me/grundteams.cjs davor                      nach einem neuen Bestteam, solange die Tierliste noch mit dem alten rechnet: merkt sich in teams.json, wie viel das Team davor neben
                                                           ihm schafft. So bleiben alle Prozentwerte richtig, wenn der Simulator später neue Regeln bekommt (sammeln macht das mit)
   node tools/me/grundteams.cjs liste                      zeigt die Teams und wie alt ihre Messung ist

   Je Platz spielen alle Karten der Region kurz vor (8 Matches), die besten jeder Gruppe (alle, ohne SP, bis SSR, R und N) 32 Matches, die besten davon mit frischen
   Startwerten 160 Matches, bei den Bestteams von heute 400. Kein Spieler steht dabei zweimal im Team, auch nicht in zwei Fassungen. Fehlt der Hauptangreifer, greift sein
   Ersatz an. Ausrüstung des Ersatzes: wie in den „Besten Teams“, sonst aus seinem eigenen Bestteam, sonst Potentials nach Guide und die Memory der fehlenden Karte, wenn
   sie zur Position passt. Genauso setzt ihn der CC-Simulator ein (cc/scantake.js, voll).
   Das Einsteiger-Team je Boss-Typ (arm, das erste der Zeitachse, in teams.json a) ist für Konten, die fast nichts haben: Für jeden seiner sechs Startplätze sind sechs R- und
   N-Karten gemessen, und me/sparen.js lässt dort auch jeden anderen spielen, zu einem vorsichtig geschätzten Wert.
   Peak genauso, nur zählt dort der Anteil gewonnener Matches gegen dieselben Teams wie auf der Peak-Seite (Global gegen Global, Japan gegen alle). Was ein Ersatz
   kostet, sagt aber der Punktabstand aus 320 Matches, bei schwachen Teams aus 640: Wer 97 % gewinnt, gewinnt auch mit einer schwächeren Karte fast jedes Match, und fünf davon
   zusammen kosteten in der Siegquote scheinbar nichts. In teams.json steht der Verlust darum an e^Punktabstand, so rechnet auch me/sparen.js.
   Japans Teams zählen auch in Global. Gegen die Teams von dort kostet dieselbe Karte im Schnitt gleich viel, einzelne aber viel mehr oder weniger (Nakashima 1,2 statt 0,5 Punkte je Match).
   Darum spielt der beste Ersatz je Karte auch gegen sie, und was er mehr oder weniger kostet (d), rechnet tools/me/build.cjs für Global auf alle Ersatzspieler der Karte an.
   Mehrere Fehlende: Die Einzelverluste ergeben zusammen nicht immer die Summe. Fehlen beide guten Zuspieler, kostet es doppelt so viel, fehlt mit dem Hauptangreifer auch der, der ihm zuspielt,
   kostet der zweite fast nichts mehr. „zusammen“ spielt darum je Team 240 Zufallskonten mit dem Ersatz nach, den me/sparen.js dafür wählt, und lernt daraus, welche Paare mehr oder weniger
   kosten (z). In Peak sank der Fehler damit im Angriff von rund 11 auf 7 Punkte Siegquote, in der Abwehr von 7 auf 5.
   Gemessen am 24.12.2026 mit Fassung 4.63.325 (ver in teams.json), Peak mit 4.63.326 (pkver). Eine zweite, getrennte Messung der vier Global-Bestteams lag bei 162 gemeinsamen Karten im Mittel 0,2 Punkte daneben. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto'), { isMainThread, Worker, parentPort, workerData } = require('worker_threads');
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
  // Ohne festen Angreifer wählt das Spiel: Dann ist es nicht, wer eröffnet, sondern wer die meisten Punkte macht (bis 01.01.2027 stand in Japan gegen Power „null“ da)
  // frei: Fehlt dann jemand, übernimmt sein Ersatz selbst, was er sollte (eröffnen, Ziel des Coachs), nicht der Hauptangreifer. So sind diese Teams gemessen
  for (const g of T) { g.main = g.main || g.t.attackRest; if (!g.main) { g.main = punktmacher(g); g.frei = true; } } return T;
}
function punktmacher(g) { const P = {}; for (let i = 0; i < 20; i++) for (const p of new HFH.Sim(D, clone(g.t), Object.assign(HFH.defaultCC(), { oppSpecialty: g.o, region: g.reg }), 1000 + i * 7919, {}).run().per) P[p.id] = (P[p.id] || 0) + p.power;
  return +Object.keys(P).reduce((a, b) => P[b] > P[a] ? b : a); }
// Was außer der Aufstellung zum Team gehört: Libero für wen, wer eröffnet, wer danach angreift, Block, erster Punkt, wer den letzten Punkt macht, Coach und sein Ziel
function taktik(t) {
  const o = {}, setz = (k, v) => { if (v !== undefined && v !== null && v !== false && v !== '' && !(Array.isArray(v) && !v.length)) o[k] = v; };
  setz('lf', t.liberoFor); setz('op', t.opening); setz('ar', t.attackRest); setz('bl', t.blockLead); if (t.concedeFirst) o.cd = 1; setz('fi', t.finisher); setz('fp', t.finisher ? t.finishPoint : null); setz('pr', t.priority);
  if (t.attackPolicy && t.attackPolicy !== 'smart') o.ap = t.attackPolicy; if (t.setterSlot && t.setterSlot !== 'auto') o.ss = t.setterSlot; if (t.coach) { setz('co', t.coach.id); if (+t.coach.target) o.ct = +t.coach.target; } return o;
}
// ---------------------------------------------------------------- Peak (die Teams und Regeln der Peak-Seite)
const PEAK = () => PEAK.x || (PEAK.x = (() => {
  process.env.LIVE = process.env.LIVE || '../../peak'; const P = require('../peak/harness9.js')(true), M = P.M, cell = new Map(M.res.map(r => [r[0] + ':' + r[1], r[2]])), L = { atk: M.atk, def: M.def };
  // Die Teams so, wie die Peak-Seite und me/data.js sie zeigen: Wo der Libero egal ist, steht dort der N-Libero, den jeder hat (peak/peak-meta-li.js). Der Rechenkern lädt sie ohne diesen Tausch
  const { peak, PEAK_FILES } = require('./lib.cjs'), zeigt = peak(require('../peak-seite.cjs')(path.join(R.ROOT, 'peak')), Object.fromEntries(PEAK_FILES.map(f => [f, rd('peak/' + f)]))).meta;
  for (const k of ['atk', 'def']) L[k].forEach((x, i) => { x.team = clone(zeigt[k][i].team); });
  // Gegen wen zählt die Siegquote? Wie auf der Peak-Seite und in tools/me/build.cjs gegen die Teams von heute (ohne hist, die Teams früherer Zeiten): ein Global-Team gegen die andere Seite
  // in Global, eins mit Karten, die es nur in Japan gibt, gegen alle
  const gegner = (seite, reg) => { const G = seite === 'atk' ? L.def : L.atk; return G.map((x, i) => i).filter(i => !G[i].hist && (reg === 'jp' || G[i].global)); }, sieg = (seite, i, j) => seite === 'atk' ? cell.get(i + ':' + j) : 1 - cell.get(j + ':' + i);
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
/* Zufallskonto i für ein Team: Von SP und UR hat es einen Anteil zwischen 20 und 90 %, von SSR fast alle oder alle, R und N hat jeder. Mindestens zwei Karten des Teams fehlen, sonst wäre es die
   Einzelmessung. t = der Eintrag aus teams.json, L = Karten der Region. Zurück kommt der Ersatz, den me/sparen.js dafür wählt (null = so ein Konto gibt es für dieses Team nicht) */
const KONTEN = 240, JE = 20, KARTEN = Object.fromEntries(D.characters.map(c => [c.id, [figur(c.id).replace(/ /g, '-'), c.rarity, c.pos]]));
function konto(g, t, L, i) {
  // Der Rest wird bei jedem Buchstaben genommen: Bei langen Namen (zeit_block_11) wurde die Zahl sonst so groß, dass i darin unterging, und aus 240 Konten wurden 13
  let s = 1 + ([...g.k].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 2147483645, 7) * 1009 + i * 7919) % 2147483645; const zuf = () => (s = s * 48271 % 2147483647) / 2147483647, q = [0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2][(i >> 1) % 8]; for (let n = 0; n < 20; n++) zuf();
  for (let n = 0; n < 60; n++) { const O = new Set(L.filter(id => /^(SP|UR)$/.test(ch(id).rarity) ? zuf() < q : ch(id).rarity !== 'SSR' || !(i % 2) || zuf() < 0.6 + 0.4 * q)), x = require('../../me/sparen.js').ersatzFuer({ cards: KARTEN }, t, id => O.has(id), !!g.pk); if (x && x.ers.length > 1) return x; }
  return null;
}
// Das Team g mit allen Ersatzspielern auf einmal
const mitErsatz = (g, ers) => ers.reduce((x, [weg, c]) => Object.assign({}, x, { t: tausch(x, weg, c || null), main: x.main === weg ? c || null : x.main }), g);
/* Was kosten mehrere Fehlende zusammen? Z = Zufallskonten [[wer fehlt], Abweichung von der Summe der Einzelverluste]. Gesucht: ein fester Wert je weiterer Fehlender (n) und einer je Paar. Es
   gibt mehr Paare, als sich sicher messen lassen: Erst wählt eine Strafe auf jeden Wert (Lasso) die aus, die wirklich etwas erklären, dann werden nur sie noch einmal ohne sie gerechnet, leicht
   gedämpft. Beide Zahlen sind an vier Teams so gewählt, dass Konten, die nicht mitgelernt haben, am besten getroffen werden */
const LASSO = 0.03, DAEMPFEN = 8;
function lerne(Z) {
  const ids = [...new Set(Z.flatMap(x => x[0]))].sort((a, b) => a - b), F = ['n', ...ids.flatMap((a, i) => ids.slice(i + 1).map(b => a + ',' + b))], X = F.map(f => { const [a, b] = f.split(',').map(Number); return Z.map(([weg]) => b ? +(weg.includes(a) && weg.includes(b)) : weg.length - 1); });
  const oft = X.map(x => x.reduce((a, y) => a + y * y, 0)), y = Z.map(x => x[1]), mitte = y.reduce((a, b) => a + b, 0) / y.length, streut = Math.sqrt(y.reduce((a, b) => a + (b - mitte) ** 2, 0) / y.length);
  const passe = (strafe, daempfen, nur) => { const w = F.map(() => 0), r = y.slice(); for (let runde = 0, d = 1; runde < 1000 && d > 1e-5; runde++) { d = 0; X.forEach((x, j) => { if (oft[j] < 5 || nur && !nur[j]) return; const g = x.reduce((a, v, i) => a + v * r[i], 0) + oft[j] * w[j], frei = !j, neu = Math.sign(g) * Math.max(0, Math.abs(g) - (frei ? 0 : strafe * Z.length)) / (oft[j] + (frei ? 0 : daempfen)), u = neu - w[j]; if (u) { x.forEach((v, i) => { r[i] -= u * v; }); w[j] = neu; d = Math.max(d, Math.abs(u)); } }); } return w; };
  const wahl = passe(LASSO * streut, 0).map((v, j) => !j || v !== 0); return Object.fromEntries(passe(0, DAEMPFEN, wahl).map((v, j) => [F[j], Math.round(1000 * v) / 10]).filter(x => Math.abs(x[1]) >= 1));
}
const alle = () => alleTeams().concat(peakTeams()), { peakSig } = require('./lib.cjs');
// Woran man sieht, ob eine Messung noch zum Team gehört (zwei Teams mit derselben Aufstellung können verschiedene Gegner haben). In Peak gehören die Gegner beider Regionen dazu, gleich in
// welcher Reihenfolge: Kommen in der Meta neue Teams dazu, zählt eine Siegquote von vorher nicht mehr
const GEGEN = {}, gegen = o => GEGEN[o] || (GEGEN[o] = crypto.createHash('sha1').update(JSON.stringify(['gl', 'jp'].map(r => PEAK().reihe(o, r).map(t => JSON.stringify(t)).sort()))).digest('hex').slice(0, 10));
const kennung = ({ reg, o, t, pk }) => JSON.stringify([reg, o, NR.map(k => t.slots[k] && t.slots[k].id), t.libero && t.libero.id, t.bench.map(p => p.id), (t.subs || []).map(u => [u.afterRally, u.out, u.in]), taktik(t), ...(pk ? [gegen(o)] : [])]);

// Eine Karte in Peak: ihre Ausrüstung aus der Peak-Meta, sonst Potentials nach Guide und die Memory der fehlenden Karte, wenn sie zur Position passt
function pkKarte(id, alt) {
  const B = PEAK().M.builds[id], max = R.skMax(C, ch(id)); if (B) return Object.assign(clone(B), { id, lv: 80, skill: max });
  const g = guide(id)[0], M = alt && alt.memory && D.memById[alt.memory.id]; return { id, lv: 80, skill: max, memory: M && M.pos === ch(id).pos ? clone(alt.memory) : null, pot: g ? clone(g.pot) : null };
}
// Das Team g mit c auf dem Platz von weg (null = der Platz auf der Bank bleibt leer, der Starter spielt weiter)
function tausch(g, weg, c) {
  const t = clone(g.t), alt = leute(t).find(p => p.id === weg), p = c ? g.pk ? pkKarte(c, alt) : karte(g.reg === 'jp' ? 'jp' : 'gl', c, g.o, alt, null) : null, neu = q => q && q.id === weg ? p && clone(p) : q, ziel = weg === g.main || g.frei ? c : g.main;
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
  parentPort.on('message', ({ k, weg, n, teil, eintrag }) => {
    const g = T.get(k), N = n || g.n;
    if (teil != null) {
      // Zufallskonten (zusammen). Teil 0 = das volle Team, mit eigenen Startwerten. In Peak spielt jedes Konto gleich oft gegen jeden Gegner, mindestens 36 Matches
      const L = D.characters.map(c => c.id).filter(id => da(id, g.at)), runde = g.pk ? PEAK().reihe(g.o, g.reg).length : 1, je = g.pk ? runde * Math.ceil(36 / runde) : 20, wert = (t, ab, m) => { const a = Array.from({ length: m }, (_, i) => spiel(g, t, g.reg, ab + i, true)); return g.pk ? mittel(a, 1) : Math.log(mittel(a)); };
      if (!teil) return parentPort.postMessage({ k, teil, voll: wert(g.t, 40000 * runde, 40 * je) });
      return parentPort.postMessage({ k, teil, l: Array.from({ length: JE }, (_, i) => (teil - 1) * JE + i).map(i => { const x = konto(g, eintrag, L, i); return x && [x.ers.map(e => e[0]), Math.round(1000 * (wert(mitErsatz(g, x.ers).t, 50000 * runde + i * je, je) + x.k)) / 1000]; }).filter(Boolean) });
    }
    if (!weg && g.pk) return parentPort.postMessage({ k, sc: g.sc, [g.reg === 'gl' ? 'jp' : 'gl']: mittel(basis(g, g.reg === 'gl' ? 'jp' : 'gl', n || 640)) });
    if (!weg) return parentPort.postMessage({ k, sc: mittel(basis(g, g.reg, n || 400)) / 1e6, ...(g.reg === 'jp' ? {} : { jp: mittel(basis(g, 'jp', n || 400)) / 1e6 }) });
    const ids = leute(g.t).map(p => p.id), li = !!g.t.libero && g.t.libero.id === weg, start = NR.some(x => g.t.slots[x] && g.t.slots[x].id === weg), im = new Set(ids.filter(y => y !== weg).map(figur));
    let L = D.characters.filter(y => !ids.includes(y.id) && da(y.id, g.at) && (y.pos === 'Li') === li && !im.has(figur(y.id))).map(y => ({ id: y.id })); if (!li && !start) L.push({ id: 0 }); for (const c of L) c.t = tausch(g, weg, c.id || null);
    const gruppen = [[() => true, 10, 3], [c => c.id && rar(c.id) !== 'SP', 6, 2], [c => c.id && /^(SSR|SR|R|N)$/.test(rar(c.id)), 5, 2], [c => c.id && /^(R|N)$/.test(rar(c.id)), ...(g.arm && start ? [8, ARM] : [3, 1])], ...(g.art === 'bald' ? [[c => !c.id || da(c.id, JETZT), 7, 3]] : [])];
    for (const [i, m] of [[1, 8], [2, g.pk ? 48 : 32]]) { for (const c of L) c.v = mittel(Array.from({ length: m }, (_, j) => spiel(g, c.t, g.reg, j)), 1); L.sort((a, b) => b.v - a.v); L = [...new Set([...gruppen.flatMap(q => L.filter(q[0]).slice(0, q[i])), ...L.filter(c => !c.id)])]; }
    // Verlust in % vom Wert des vollen Teams, in Peak dazu der Punktabstand je Match. Die Siegquote des vollen Teams ist dort die aus der Meta, sie ist mit viel mehr Matches gespielt als die hier
    const B = basis(g, g.reg, N), l = L.map(c => { const S = Array.from({ length: N }, (_, j) => spiel(g, c.t, g.reg, j, true)), v = mittel(S) - mittel(B); return [c.id, Math.round(1000 * v / (g.pk ? g.sc : mittel(B))) / 10, ...(g.pk ? [Math.round(100 * (mittel(S, 1) - mittel(B, 1))) / 100] : [])]; }).sort((a, b) => b[1] - a[1]);
    if (!g.pk || g.reg !== 'jp') return parentPort.postMessage({ k, weg, n: N, l });
    // Teams aus Japan zählen auch in Global, und gegen die Teams von dort kostet dieselbe Karte manchmal mehr oder weniger: Der beste Ersatz, den es in Global schon gibt, spielt noch einmal dort (gl)
    const c = L.find(c => c.id === l.slice().sort((a, b) => b[2] - a[2]).find(([id]) => !id || da(id, JETZT))[0]), d = mittel(Array.from({ length: N }, (_, j) => spiel(g, c.t, 'gl', j, true)), 1) - mittel(basis(g, 'gl', N), 1);
    parentPort.postMessage({ k, weg, n: N, l, gl: [c.id, Math.round(100 * d) / 100] });
  });
} else {
  module.exports = { alle, alleTeams, peakTeams, pkSpiel, kennung, taktik, karte, tausch, mitErsatz, lerne, ZIEL };
  const [, , was, ordner, muster] = process.argv, datei = (n = 'grundteams') => path.join(ordner, n + '.jsonl'), lies = n => fs.existsSync(datei(n)) ? fs.readFileSync(datei(n), 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)) : [], r1 = v => Math.round(v * 10) / 10;
  // Zufallskonten gehören zum Team und zu seinen Einzelverlusten: Wird eins davon neu gemessen, zählen sie nicht mehr
  const kennZu = (g, t) => crypto.createHash('sha1').update(kennung(g) + JSON.stringify(t.al)).digest('hex').slice(0, 12);
  // Die Aufstellung, wie sie in teams.json steht. Der Schlüssel eines Teams ist nur sein Rangplatz: Nach neuen Bestteams steht dort vielleicht ein anderes, dann gehören seine Einzelverluste nicht dazu
  const steht = g => ({ s: NR.map(k => g.t.slots[k] ? g.t.slots[k].id : null), li: g.t.libero ? g.t.libero.id : null, b: g.t.bench.map(p => p.id), u: (g.t.subs || []).map(u => [u.afterRally, u.out, u.in]) }), selbe = (g, t) => !!t && Object.entries(steht(g)).every(([k, v]) => JSON.stringify(t[k]) === JSON.stringify(v));
  if (require.main !== module) return;
  const schreib = (alt, neu) => fs.writeFileSync(ZIEL, JSON.stringify(Object.assign({}, alt, neu)).replace(/\{"k":/g, '\n$&') + '\n'), LIB = require('./lib.cjs');
  if (was === 'davor') { const alt = JSON.parse(fs.readFileSync(ZIEL, 'utf8')), davor = LIB.davorHeute(L_CC(), alt); schreib(alt, { davor }); console.log(`${ZIEL}: davor = ${JSON.stringify(davor)}`); }
  else if (was === 'liste') { const x = JSON.parse(fs.readFileSync(ZIEL, 'utf8')), da = new Map(x.cc.concat(x.peak || []).map(t => [t.k, t])); for (const g of alle().filter(g => g.art !== 'liste')) console.log(g.k.padEnd(18), (g.main ? figur(g.main) : '').padEnd(22), da.has(g.k) ? `${da.get(g.k).v || da.get(g.k).j} %, gemessen` : 'noch nicht gemessen'); }
  else if (/^(messen|zusammen)$/.test(was) && ordner) {
    fs.mkdirSync(ordner, { recursive: true }); const zu = was === 'zusammen', ziel = zu ? 'zusammen' : 'grundteams', x = JSON.parse(fs.readFileSync(ZIEL, 'utf8')), ein = new Map(x.cc.concat(x.peak || []).map(t => [t.k, t])), welche = j => zu ? j.teil : j.weg || '';
    const n = +process.env.MATCHES || 0, fertig = new Set(lies(ziel).filter(x => x.ver === HFH.VERSION).map(x => x.ken + '|' + welche(x))), W = alle().filter(g => !muster || new RegExp(muster).test(g.k)), T = zu ? W.filter(g => selbe(g, ein.get(g.k))) : W, ken = new Map(T.map(g => [g.k, zu ? kennZu(g, ein.get(g.k)) : kennung(g)]));
    if (zu) W.filter(g => g.art !== 'liste' && !T.includes(g)).forEach(g => console.log(`${g.k}: steht so nicht in teams.json, erst messen und sammeln`));
    const J = T.flatMap(g => zu ? Array.from({ length: 1 + KONTEN / JE }, (_, teil) => ({ k: g.k, teil, eintrag: ein.get(g.k) })) : [null, ...(g.art === 'liste' ? [] : new Set(leute(g.t).map(p => p.id)))].map(weg => ({ k: g.k, weg, n }))).filter(j => !fertig.has(ken.get(j.k) + '|' + welche(j))), offen = J.length, t0 = Date.now(), pk = T.some(g => g.pk); let zahl = 0; console.log(`${T.length} Teams, ${offen} Aufgaben offen (Fassung ${HFH.VERSION})`);
    Promise.all(Array.from({ length: Math.min(offen, +process.env.WORKER || 4) }, () => new Promise((ja, nein) => { const w = new Worker(__filename, { workerData: { pk } }), weiter = () => { const a = J.shift(); if (a) w.postMessage(a); else { w.terminate(); ja(); } }; w.on('error', nein);
      w.on('message', o => { fs.appendFileSync(datei(ziel), JSON.stringify(Object.assign({ ver: HFH.VERSION, ken: ken.get(o.k) }, o)) + '\n'); console.log(`${++zahl}/${offen} ${Math.round((Date.now() - t0) / 1000)} s  ${o.k} ${zu ? o.teil ? `Konten, Teil ${o.teil}` : 'voll' : o.weg ? 'ohne ' + ch(o.weg).name + ': ' + o.l.slice(0, 6).map(([id, v]) => (id ? ch(id).name : 'niemand') + ' ' + v + ' %').join(' | ') : ['sc', 'gl', 'jp'].filter(q => o[q] != null).map(q => q + ' ' + r1(o[q])).join(', ')}`); weiter(); }); weiter(); })))
      .catch(e => { console.error(e); process.exit(1); });
  } else if (was === 'sammeln' && ordner) {
    // Es zählt nur, was mit der Fassung der letzten Messung gespielt ist: Ältere Zeilen im selben Ordner gehören zu anderen Punktzahlen
    const Z = lies(), ver = (Z[Z.length - 1] || {}).ver, fremd = Z.filter(x => x.ver !== ver).length; if (fremd) console.log(`${fremd} Zeilen aus einer anderen Fassung als ${ver} zählen nicht`);
    const alt = JSON.parse(fs.readFileSync(ZIEL, 'utf8')), vorher = new Map(alt.cc.concat(alt.peak || []).map(t => [t.k, t])), M = new Map(Z.filter(x => x.ver === ver).map(x => [x.ken + '|' + (x.weg || ''), x])), T = alle(), CC = L_CC(), tabs = CC.bestAvg.tabs, top = {}, neu = [], mess = (g, weg) => M.get(kennung(g) + '|' + (weg || ''));
    for (const g of T) if (g.art === 'heute' && mess(g)) top[g.reg + g.o] = mess(g).sc;
    // Ersatz je Platz: bis zur ersten Karte, die jeder hat (R, N), dazu eine weitere, falls die schon woanders einspringt, bei arm so viele wie Startplätze. Nach „Platz leer“ (0) kommt
    // nichts Besseres mehr
    const kurz = (l, viele) => { const o = []; let nach = 0; for (const [id, d] of l) { if (nach > (viele ? ARM - 1 : 1)) break; const jeder = id && /^(R|N)$/.test(ch(id).rarity); o.push(id || 0, r1(d)); if (!id) break; if (jeder || nach && !viele) nach++; } const leer = l.find(x => !x[0]); if (leer && !o.some((x, i) => i % 2 === 0 && !x)) o.push(0, r1(leer[1])); return o; };
    // Peak: Was ein Ersatz kostet, steht als Verlust an e^Punktabstand da, me/sparen.js rechnet es in Siegquote um
    const verlust = (g, l) => g.pk ? l.map(([id, , d]) => [id, 100 * Math.expm1(d)]).sort((a, b) => b[1] - a[1]) : l;
    // Was nicht (ganz) gemessen ist, bleibt, wie es war
    const zeilen = (l, wert) => l.map(g => { const m = mess(g), ids = [...new Set(leute(g.t).map(p => p.id))], e = ids.map(id => mess(g, id)), a = vorher.get(g.k), w = m && e.every(Boolean) && wert(g, m, a, id => e[ids.indexOf(id)]); if (!w) { if (!a) console.log(`${g.k}: noch nicht (ganz) gemessen, fehlt`); return a; } neu.push(g.k);
      return { k: g.k, o: g.pk ? g.o : g.o[0], ...w, ...(g.q ? { q: g.q } : {}), m: g.main, ...(g.frei ? { fr: 1 } : {}), ...steht(g),
        ...(g.pk ? g.t.specialty && g.t.specialty !== 'auto' ? { spec: g.t.specialty } : {} : { t: Object.assign(taktik(g.t), a && a.t && a.t.cp ? { cp: a.t.cp } : {}) }), ...(g.g ? { g: g.g } : {}), ...(g.arm ? { a: 1 } : {}), al: Object.fromEntries(ids.map((id, i) => [id, kurz(verlust(g, e[i].l), g.arm && NR.some(k => (g.t.slots[k] || {}).id === id))])) }; }).filter(Boolean);
    const cc = zeilen(T.filter(g => !g.pk), (g, m, a, l) => { const jp = g.reg === 'jp', t = top[(jp ? 'jp' : 'gl') + g.o]; if (!t) return null; if (jp) return { j: r1(100 * m.sc / t) };
      // „fair“ (Bald in Global) = Abstand zweier Teams derselben Suche: Die Teams der kommenden Karten sind weniger gründlich gesucht als die von heute, der bloße Abstand (r) wäre zu
      // klein. Das gilt nur, soweit die neuen Karten da sind: n = wie viel jede davon ausmacht (Verlust mit dem besten Ersatz, den es heute schon gibt)
      // Japan hat diese Karten schon. Dort ist nichts stärker als das Bestteam: bald_receive_46 (dasselbe Team, zwei eröffnen) lag nach 160 Matches 2,5 % darüber, nach 3.000 noch 0,7 %
      const neueKarten = g.art === 'bald' ? [...new Set(leute(g.t).map(p => p.id))].filter(id => ORDER.indexOf(id) > JETZT) : [], dabei = c => !c || ORDER.indexOf(c) <= JETZT;
      return { v: r1(100 * (g.art === 'bald' ? Math.max(m.sc / t, ((SOON.fair || {})[g.o] || {})[g.ab] || 0) : m.sc / t)), ...(g.art === 'bald' ? { r: r1(100 * m.sc / t), n: Object.fromEntries(neueKarten.map(id => [id, Math.max(1, Math.round(-100 * Math.log(1 + Math.min(0, (l(id).l.find(x => dabei(x[0])) || [0, 0])[1]) / 100)))])) } : {}), ...(top['jp' + g.o] ? { j: r1(Math.min(100, 100 * m.jp / top['jp' + g.o])) } : a && a.j ? { j: a.j } : {}) }; });
    // Peak: die Siegquote der eigenen Region steht auf der Peak-Seite, die in der anderen ist hier gemessen. pkgl = Japans Meta gegen die Teams in Global, je Aufstellung (steht sie zweimal da, die stärkere)
    // d = wie viel mehr oder weniger eine fehlende Karte gegen die Teams in Global kostet als gegen die in Japan (Hundertstel Punktabstand, unter null = mehr)
    const dort = (g, l) => Object.fromEntries([...new Set(leute(g.t).map(p => p.id))].map(id => { const { l: hier, gl: [wer, d] } = l(id); return [id, Math.round(100 * (d - hier.find(x => x[0] === wer)[2]))]; }).filter(x => x[1]));
    const peak = zeilen(T.filter(g => g.art === 'peak'), (g, m, a, l) => g.reg === 'gl' ? { v: r1(g.sc), j: r1(m.jp) } : { v: r1(m.gl), j: r1(g.sc), d: dort(g, l) }), pkgl = Object.assign({}, alt.pkgl, Object.fromEntries(T.filter(g => g.art === 'liste' && mess(g)).reverse().map(g => [peakSig(g.o, NR.map(k => (g.t.slots[k] || {}).id), (g.t.libero || {}).id, g.t.bench.map(p => p.id)), r1(mess(g).gl)])));
    // Mehrere Fehlende zusammen (z): aus den nachgespielten Zufallskonten, sobald alle zu diesen Einzelverlusten da sind
    const KO = new Map(lies('zusammen').filter(x => x.ver === ver).map(x => [x.ken + '|' + x.teil, x])), ohneZ = [];
    for (const t of cc.concat(peak)) { const g = T.find(g => g.k === t.k && selbe(g, t)), ken = g && kennZu(g, t), a = vorher.get(t.k), teile = ken ? Array.from({ length: 1 + KONTEN / JE }, (_, i) => KO.get(ken + '|' + i)) : [];
      if (teile.length && teile.every(Boolean)) { const l = teile.slice(1).flatMap(x => x.l).map(([weg, v]) => [weg, v - teile[0].voll]); t.z = l.length < 60 ? {} : lerne(l); } else if (a && a.z && JSON.stringify(a.al) === JSON.stringify(t.al)) t.z = a.z; else if (g && g.pk) ohneZ.push(t.k); }
    if (ohneZ.length) console.log(`Noch keine Zufallskonten für ${ohneZ.join(', ')}: node tools/me/grundteams.cjs zusammen ${ordner}, dann noch einmal sammeln`);
    // Ein neues Bestteam ist die neuen 100 %. Teams, die nicht mit gemessen sind, zählten am alten und rutschen um seinen Vorsprung nach unten
    const RU = LIB.rutsch(CC, alt), avg = Object.assign({}, alt.avg), stand = Object.assign({}, alt.stand), nun = Object.keys(tabs).filter(k => { const g = T.find(x => x.q === k); return g && neu.includes(g.k); });
    for (const k of nun) { avg[k] = tabs[k].avg; stand[k] = tabs[k].v; }
    const altes = t => neu.includes(t.k) ? [] : [['v', 'g'], ['r', 'g'], ['j', 'jp']].map(([f, reg]) => [f, `b_${reg}_${t.o}`]).filter(([f, k]) => t[f] && nun.includes(k)), offen = cc.filter(t => altes(t).some(([, k]) => RU.offen.includes(k)));
    if (offen.length) { console.error(`Nichts geschrieben: Wie viel das Bestteam davor neben dem neuen schafft, hat niemand mit denselben Regeln gemessen. Diese Teams darum mit messen: ${offen.map(t => t.k).join(', ')}\nOder die beiden Bestteams mit derselben Fassung messen und in TL3_NEW mit ver eintragen (siehe README.md)`); process.exit(1); }
    for (const t of cc) for (const [f, k] of altes(t)) t[f] = r1(t[f] * (RU.teil[k] || 1));
    // ver = CC, pkver = Peak: Beides wird getrennt gemessen, und „Für dich“ sagt neben den Zahlen, ob sie älter sind als die letzten neuen Regeln. Peak gilt erst als neu, wenn alle Teams
    // neu sind und auch, was Japans Meta gegen die Teams in Global schafft (pkgl)
    schreib(alt, Object.assign(neu.some(k => /^(gl|jp)_/.test(k)) ? { ver, date: new Date().toISOString().slice(0, 10) } : {}, T.every(g => g.art === 'peak' ? neu.includes(g.k) : g.art !== 'liste' || mess(g)) ? { pkver: ver } : {}, { davor: LIB.davorHeute(CC, { davor: alt.davor, stand }), stand, avg, cc, peak, pkgl })); console.log(`${ZIEL}: ${neu.length} Teams neu, ${cc.length + peak.length - neu.length} wie vorher`);
  } else { console.error('node tools/me/grundteams.cjs <messen|sammeln|zusammen|davor|liste> … (siehe Kopf der Datei)'); process.exit(2); }
}
function L_CC() { return require('./lib.cjs').cc(html); }
