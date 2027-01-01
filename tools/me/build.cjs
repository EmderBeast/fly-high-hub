#!/usr/bin/env node
// Baut me/data.js für die Seiten "For you", Banner-Rechner und JP-Vorschau (15.12.2026), me/karten.js für „Zwei Karten vergleichen“ (23.12.2026)
// wiki/lib/staerke-daten.js für „Wie gut ist er?“ auf den Spielerseiten des Wikis und wiki/lib/start-daten.js für die Startseite (24.12.2026).
// Quelle: cc/index.html (Tierliste v2 = eigenes Bestteam je Karte, Bestteams, Kartenliste), peak/ (Peak-Meta + Ergebnisse),
// wiki/lib/release.js (Banner Global/JP), reso/data.js (Resonanz-Stufen). Nach jedem neuen CC-/Peak-Stand, Release-Plan oder
// Resonanz-Lauf neu laufen lassen:   node tools/me/build.cjs
'use strict';
const fs = require('fs'), path = require('path');
const L = require('./lib.cjs');
const ROOT = path.resolve(__dirname, '..', '..'), ZIEL = path.resolve(process.argv[2] || ROOT);   // anderer Ordner: nur ansehen, zum Beispiel für tools/dia/gleich-test.cjs
const rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8');

const C = L.cc(require('../cc-seite.cjs')(rd));
const short = L.shortNamer(C.vcode, C.given);
const OPP = ['receive', 'power', 'quick', 'block'];
const r1 = v => Math.round(v * 10) / 10;

// ---- Karten
const cards = {};
// [Kurzname, Seltenheit, Position, Schule, Specialty-Tags (p/q/b/r = Power/Quick/Block/Receive, für Peak-Konter und Resonance Swap)]
const TAG = { Power: 'p', Quick: 'q', Block: 'b', Receive: 'r' };
for (const c of C.chars) cards[c.id] = [short(c.name), c.rarity, c.pos, c.school || '', (c.spec || []).map(t => TAG[t] || '').join('')];

// ---- CC: je Karte ihr eigenes Bestteam (Tierliste v2). [id, Rang, Team %, Beitrag %, beste Specialty, Start, Ende, Libero, Hauptangreifer, {opp: Team %}, Bank, gilt]
// Bank = wer zum Team gehört, aber weder im Start noch am Ende steht: hilft nur von draußen (Sugawara AS, Kunimi SpF) oder kommt für einen Ballwechsel
// rein und geht wieder (Tanaka in JP)
// Gegen jeden Boss-Typ hat die Karte ein eigenes Bestteam (HFH.PTEAM), hier steht nur das gegen ihren besten. gilt = die Boss-Typen, gegen die es genau dieses Team ist:
// Nur dort darf {opp: Team %} für dieses Team stehen, sonst gehört die Zahl zu einer anderen Aufstellung mit anderen Karten (me/sparen.js, 24.12.2026)
function tierList(list, reg) {
  const PT = (C.pteam || {})[reg], pt = (id, o) => { const R = PT && PT.T[id] && PT.T[id][o], t = R && R[3], p = i => i == null ? null : PT.P[i].id; return t && { s: [1, 2, 3, 4, 5, 6].map(k => p(t.slots[k])), li: p(t.libero), b: (t.bench || []).map(p).filter(Boolean), u: (t.subs || []).filter(x => x && x.in).map(x => [x.afterRally, x.out, x.in]) }; };
  const extra = (t, T) => { const M = T || Object.values(C.best || {}).map(b => ({ s: b.s, li: b.li, b: (b.subs || []).map(x => x.in) })).find(b => b.s.join() === t.s.join() && b.li === t.li), e = t.e || t.s;
    return [...new Set((t.bench || []).concat(M ? M.b.filter(id => !t.s.includes(id) && !e.includes(id)) : []))]; };
  const gleich = (a, b) => a && b && ['s', 'li', 'u'].every(k => JSON.stringify(a[k]) === JSON.stringify(b[k])) && a.b.slice().sort().join() === b.b.slice().sort().join();
  return (list || []).filter(x => x.team && x.team.s).map(x => { const T = pt(x.id, OPP.find(o => o[0] === (x.best || '')[0])), passt = T && T.s.join() === x.team.s.join() && T.li === (x.team.li || null);
    if (PT && x.t !== 'L' && !passt) throw new Error(`Tierliste und HFH.PTEAM passen nicht zusammen: ${reg} ${x.id}`);
    return [x.id, x.t, r1(x.v), r1(x.b), x.best || '', x.team.s, x.team.e || x.team.s, x.team.li || null, x.team.main || null, Object.fromEntries(OPP.filter(o => x.per && x.per[o]).map(o => [o[0], r1(x.per[o][0])])), extra(x.team, passt && T),
      passt ? OPP.filter(o => gleich(pt(x.id, o), T)).map(o => o[0]).join('') : (x.best || '')[0] || '']; });
}
const T2 = C.tier2 || {};
// jpTop: Punkte des stärksten JP-Teams geteilt durch die des stärksten Global-Teams, je Gegner (HFH.BEST_AVG). Beide Listen zählen in
// Prozent vom stärksten Team ihrer Region; erst damit lassen sie sich vergleichen (me/sparen.js, 23.12.2026). „Stärkstes Team“ ist dabei das
// Bestteam, mit dem die Tierliste gerechnet ist, nicht ein neueres: neu sagt, dass es stärkere gibt ({gl: {date, from, to}}, Prozent mehr Punkte).
const AVG = L.listAvg(C), jpTop = Object.fromEntries(OPP.map(o => o[0]).filter(o => AVG['b_g_' + o] && AVG['b_jp_' + o])
  .map(o => [o, Math.round(1000 * AVG['b_jp_' + o] / AVG['b_g_' + o]) / 1000]));
const neu = Object.fromEntries(Object.keys(C.tl3.base).map(reg => [reg, L.listNew(C, reg)]).filter(x => x[1]).map(([reg, { date, from, to }]) => [reg, { date, from, to }]));
const ccOut = { date: T2.date, ver: T2.ver, sim: C.version, gl: tierList(T2.gl, 'gl'), jp: tierList(T2.jp, 'jp'), best: C.best, jpTop, ...(Object.keys(neu).length ? { neu } : {}) };

// ---- Grundteams (24.12.2026): Teams, die im Hub stehen, vom Einsteiger ohne SP bis zu den kommenden Karten, je Platz mit dem gemessenen Ersatz (tools/me/teams.json,
// gemessen mit tools/me/grundteams.cjs). Daraus rechnet me/sparen.js das stärkste Team, das jemand mit seinen Karten stellen kann. 100 % ist dort das Bestteam von heute:
//   skala = Bestteam, mit dem die Tierliste gerechnet ist, geteilt durch das von heute (je Region und Boss-Typ; 1, solange die Tierliste zum heutigen gehört)
//   Kommt ein neues Bestteam dazu, bevor die Grundteams neu gemessen sind, rutschen sie um denselben Anteil nach unten, statt weiter als 100 % dazustehen (rutsch in lib.cjs)
const TM = (() => { try { return JSON.parse(rd('tools/me/teams.json')); } catch (e) { return null; } })();
if (TM) {
  const heute = Object.fromEntries(Object.entries((C.bestAvg && C.bestAvg.tabs) || {}).map(([k, t]) => [k, t.avg])), key = (reg, o) => `b_${reg === 'jp' ? 'jp' : 'g'}_${o}`, teil = (a, b) => a && b ? a / b : 1, je = f => Object.fromEntries(OPP.map(o => o[0]).map(o => [o, f(o)]));
  ccOut.skala = Object.fromEntries(['gl', 'jp'].map(reg => [reg, je(o => Math.round(1e4 * teil(AVG[key(reg, o)], heute[key(reg, o)])) / 1e4)]));
  const RU = L.rutsch(C, TM), rutsch = Object.fromEntries(['gl', 'jp'].map(reg => [reg, je(o => RU.teil[key(reg, o)] || 1)])), pz = (x, l) => l.map(k => `${k} ${Math.round(100 * (x[k] - 1))} %`).join(', '), regel = Object.keys(RU.regel).filter(k => Math.abs(RU.regel[k] - 1) > 0.02);
  if (RU.neu.length) console.log(`Hinweis: „Beste Teams“ ist neuer als die Grundteams (${pz(RU.teil, RU.neu)}). Neu messen: node tools/me/grundteams.cjs${RU.offen.length ? `. Bei ${RU.offen.join(', ')} hat niemand beide Teams mit denselben Regeln gemessen, die Zahl kann falsch sein` : ''}`);
  if (regel.length) console.log(`Hinweis: Dieselben Bestteams machen andere Punkte als bei der Messung der Grundteams (${pz(RU.regel, regel)}), der Simulator hat neue Regeln. Was ein Ersatz kostet, neu messen: node tools/me/grundteams.cjs`);
  ccOut.teams = TM.cc.map(({ k, ...t }) => Object.assign(t, t.v ? { v: r1(t.v * rutsch.gl[t.o]) } : {}, t.r ? { r: r1(t.r * rutsch.gl[t.o]) } : {}, t.j ? { j: r1(t.j * rutsch.jp[t.o]) } : {}));
  ccOut.ers = TM.ers; ccOut.team = { date: TM.date, ver: TM.ver };
}

// ---- Peak: Angriffs- und Abwehr-Teams der Meta mit einfachem Wert: Siegquote gegen die Teams von heute, für Global die in Global, wie auf der Peak-Seite. Bis 24.12.2026 zählten auch die Teams
// früherer Zeiten als Gegner (hist, „Meta im Zeitverlauf“): Die beste Abwehr in Global stand hier mit 79 %, auf der Peak-Seite mit 69 %
const pf = {}; for (const f of L.PEAK_FILES) { try { pf[f] = rd('peak/' + f); } catch (e) {} }
const P = L.peak(require('../peak-seite.cjs')(path.join(ROOT, 'peak')), pf);
// date = Stand der Zahlen: der jüngere Tag, bis 24.12.2026 stand da noch „Peak 13. Nov.“, obwohl alles neu gerechnet war. such = als die Teams dazu gesucht wurden: Wer danach kam, kann
// unterschätzt sein (me/vergleich-kern.js)
const peakOut = { date: [P.meta.date, P.meta.timeDate].filter(Boolean).sort().pop(), ver: P.meta.resEngine, such: P.meta.timeDate || P.meta.date, atk: [], def: [] };
{
  const M = P.meta, ids = o => [1, 2, 3, 4, 5, 6].map(k => o && o[k] ? +o[k] : null);
  const win = {}; (M.res || []).forEach(r => { win[r[0] + ':' + r[1]] = r[2]; });
  const reg = t => t.global ? 'g' : 'jp';
  const team = (t, k, i) => ({ k, i, g: t.global ? 1 : 0, ...(t.hist ? { h: 1 } : {}), s: ids(t.start), e: ids(t.end), li: t.li ? +t.li : null,
    bench: ((t.team && t.team.bench) || []).map(b => b && +b.id).filter(Boolean),
    subs: ((t.team && t.team.subs) || []).filter(x => x && x.in).map(x => ({ r: x.afterRally, out: +x.out, in: +x.in })),
    spec: (t.team && t.team.specialty) || '', coach: t.coach || null });
  M.atk.forEach((t, i) => {
    const ws = M.def.map((d, j) => !d.hist && (reg(d) === reg(t) || !t.global) ? win[i + ':' + j] : undefined).filter(v => v != null);
    if (!ws.length) return; const x = team(t, 'atk', i); x.sc = r1(100 * ws.reduce((a, b) => a + b, 0) / ws.length); peakOut.atk.push(x);
  });
  M.def.forEach((d, j) => {
    const ws = M.atk.map((t, i) => !t.hist && (reg(d) === reg(t) || !d.global) ? win[i + ':' + j] : undefined).filter(v => v != null);
    if (!ws.length) return; const x = team(d, 'def', j); x.sc = r1(100 * (1 - ws.reduce((a, b) => a + b, 0) / ws.length)); peakOut.def.push(x);
  });
  peakOut.atk.sort((a, b) => b.sc - a.sc); peakOut.def.sort((a, b) => b.sc - a.sc);
  // Teams mit Ersatz auch hier (tools/me/teams.json): Die Siegquote in der eigenen Region ist die aus der Liste, sobald das Team dort steht, die in der anderen ist gemessen.
  // gs = was ein Team aus Japan gegen die Teams schafft, die in Global gespielt werden. z = was mehrere Fehlende zusammen mehr oder weniger kosten (me/sparen.js, zusammen). Steht extra unter
  // ersatz und nicht wie in CC unter teams: Bot und Client laden me/sparen.js und me/data.js getrennt, und die Fassung davor rechnete Verluste unter teams in Prozent der Siegquote
  if (TM && TM.peak && TM.peak.length) {
    const sc = new Map(), wer = o => [1, 2, 3, 4, 5, 6].map(k => o[k] ? +o[k].id : null), sig = (k, T) => L.peakSig(k, wer(T.slots), T.libero && T.libero.id, (T.bench || []).filter(Boolean).map(b => +b.id));
    // Dieselbe Aufstellung kann zweimal in der Meta stehen (anderer Coach): Es zählt die stärkere, sie steht zuerst
    for (const k of ['atk', 'def']) for (const x of peakOut[k]) { const id = sig(k, M[k][x.i].team), gs = (TM.pkgl || {})[id]; if (!sc.has(id)) sc.set(id, [x.g ? 'v' : 'j', x.sc]); if (!x.g && gs != null) x.gs = gs; }
    const teams = TM.peak.map(t => { const x = sc.get(L.peakSig(t.o, t.s, t.li, t.b)); if (!x) console.log(`Hinweis: ${t.k} steht nicht mehr in der Peak-Meta. Neu messen: node tools/me/grundteams.cjs`); return x ? { ...t, [x[0]]: x[1] } : t; });
    peakOut.ersatz = { ver: TM.pkver, teams };
  }
  // Kurznamen aus der Peak-Meta für Karten ohne Eintrag
  M.atk.concat(M.def).forEach(t => { const s = t.start || {}; (t.startNames || []).forEach((n, k) => { const id = s[k + 1]; if (id && !cards[id]) cards[id] = [n, '', '', '']; }); });
}

// ---- Peak-Tierliste (peak/peak-tier-data-v2.js) für „Die stärksten Karten, die dir fehlen“ (scan/app.js): [id, in Global gemessen, Angriff, Abwehr] in Punkten
// Siegquote über der besten N- oder R-Karte auf demselben Platz. Die Seite hatte bis 24.12.2026 eine eigene Kopie der CC-Tierliste vom 11.11. und gar keine für Peak
const PT = P.tier, peakTier = PT && { date: PT.date, ver: PT.ver, cut: PT.cut, list: PT.list.map(e => [e.id, e.g ? 1 : 0, e.a ? r1(e.a.v) : null, e.d ? r1(e.d.v) : null]) };

// ---- Banner (Global + JP), Termine je SP/UR-Karte
const REL = L.wikiVar(rd('wiki/lib/release.js'), 'HFH_REL') || { gl: [], jp: [], chars: [] };
const now = new Date(), iso = d => d.toISOString().slice(0, 16);
const from = iso(new Date(now - 45 * 864e5));
// Alle Zeiten hier in UTC. In den Spieltabellen steht Global schon in UTC, Japan aber in japanischer Zeit (UTC+9, wie EVOFF in wiki/lib/wiki.js)
const ban = off => b => [...[b.s, b.e].map(t => t && iso(new Date(t + off))), b.kind, { de: b.name && b.name.de, en: b.name && b.name.en }, b.c || []];
const relOut = {
  made: REL.made,
  gl: (REL.gl || []).filter(b => b.e >= from).map(ban('Z')),
  jp: (REL.jp || []).map(ban('+09:00')),
  // Nakashima (UR) hat keinen Tag im Release-Plan, stand in Japan aber auf Bannern: dann zählt der Beginn des ersten
  chars: (REL.chars || []).map(c => [c.id, ...['gl', 'jp'].map(r => c[r] || (REL[r] || []).filter(b => (b.c || []).includes(c.id)).map(b => b.s.slice(0, 10)).sort()[0] || ''), c.inGl ? 1 : 0]),
  glPlan: C.glRelease
};

// ---- Termine und Einnahmen aus dem Rechenkern (wiki/lib/diacore.js), damit „Worauf sparen?“ (me/sparen.js) dieselben kommenden Banner und dasselbe
// Guthaben kennt wie der Diamanten-Rechner und der Pull-Planer. Der Bot und der HFH Client laden nur me/data.js, nicht den Kern. Prüfung: tools/dia/gleich-test.cjs
const CORE = require('../../wiki/lib/diacore.js'), heute = CORE.dn(iso(now));
{
  // SP-Karten ohne festen Global-Banner: geschätzter Start = JP-Start + üblicher Abstand (Median der letzten sechs Karten mit beiden Terminen). Bis
  // 24.12.2026 fehlten hier Karten, die schon in den Global-Dateien liegen: „Worauf sparen?“ kannte neun kommende SP nicht, die im Pull-Planer stehen.
  // Hier steht der geschätzte Tag selbst, auch wenn er vorbei ist: Wer zu spät dran ist, rückt erst in me/sparen.js auf heute (sonst wäre die Datei jeden Tag neu)
  const lag = relOut.lag = CORE.lag(REL.chars), von = c => c.gl || CORE.iso(CORE.dn(c.jp) + lag);
  relOut.est = CORE.banners(REL, null, heute).filter(b => b.est && b.t === 'sp').map(b => [b.c, von(REL.chars.find(c => c.id === b.c))]);
  // Karten ohne SP, die es in Global noch nicht gibt (Nakashima, UR), für „Für dich“ und den Vergleich; „Worauf sparen?“ lässt sie aus. Der Release-Plan
  // nennt für sie keinen Tag: Es zählt ihr erstes normales UR-Banner in Japan, wie im Banner-Zeitplan (wiki/lib/bantimeline.js) und beim Bot (tools/wissen/wiki.cjs)
  const hat = new Set(relOut.est.map(e => e[0])), erstes = id => (REL.jp || []).filter(b => b.kind === 'UR' && (b.c || []).includes(id)).map(b => b.s.slice(0, 10)).sort()[0];
  for (const c of relOut.chars) if (!c[1] && c[2] && !relOut.glPlan[c[0]] && !hat.has(c[0])) relOut.est.push([c[0], CORE.iso(CORE.dn(erstes(c[0]) || c[2]) + lag)]);
}
// Was man je Spieltag vorsichtig gerechnet bekommt (wie der Rechner ab Werk) (Diamanten, SP-Tickets), mit allen Events und Prognosen: das Guthaben im Diamanten-Rechner ohne eigene
// Angaben. from = erster Tag als Zahl; er rückt nur einmal im Monat weiter, damit die Datei nicht jeden Tag neu ist
const EVENTS = L.wikiVar(rd('wiki/lib/events.js'), 'HFH_EVENTS') || {}, PROGNOSE = L.wikiVar(rd('wiki/lib/evpred.js'), 'HFH_EVPRED') || {};
const inc = Object.fromEntries(['gl', 'jp'].map(reg => {
  const from = CORE.dn(iso(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1)))), dia = [], sp = []; let v = { dia: 0, sp: 0 };
  const K = CORE.of(reg);   // jeder Server hat eigene Einnahmen
  K.walk({ start: from, sources: K.sources({ careful: true }), plan: K.plan((EVENTS[reg] || []).concat(PROGNOSE[reg] || []), from, { careful: true }) }, from + 299, (d, s) => { dia.push(s.dia - v.dia); sp.push(s.sp - v.sp); v = { dia: s.dia, sp: s.sp }; });
  return [reg, { from, dia, sp }];
}));

// ---- Kartenlisten stehen überall in der Reihenfolge des Global-Release-Plans (wiki/lib/relorder.js). Fertig sortiert, damit me/ die
// großen Release-Daten nicht laden muss.
global.HFH_REL = REL;
// Peak-Teams mit Ersatz für Global. Ein Team aus Japan zählt dort erst, wenn eine seiner neuen Karten da ist (n, wie in CC bei „Bald in Global“): Sind sie alle ersetzt, ist es nur eine Schätzung
// neben den gründlich gesuchten Teams von heute und stand trotzdem manchmal über dem besten von ihnen. Neu ist eine Karte, solange kein Global-Team der Meta sie kennt, nicht nur bis zu ihrem
// Banner: Bis die Meta neu gesucht ist, zeigt nur das Team aus Japan, was sie bringt. Gegen die Teams in Global kostet dieselbe Karte manchmal mehr oder weniger (d, tools/me/grundteams.cjs):
// Jedes Team aus Japan steht darum zweimal da, einmal für jede Region.
// In manchen Teams spielt Nakashima (UR), den es in Global nie gab und für den kein Banner feststeht. Für Global steht an seinem Platz der beste gemessene Ersatz, den es dort gibt, und was die
// anderen für diesen Platz bringen, zählt von ihm aus. Auf keinem anderen Platz darf er dann noch einspringen, auch nicht in einer anderen Fassung. Für Japan bleibt das Team, wie es ist.
// Verluste zählen an e^Punktabstand, und ein Ersatz höchstens als voller Ersatz, wie in me/sparen.js. Weil Nakashima in Global immer fehlt, ist dort jeder andere „ein weiterer Fehlender“: Was er
// mit ihm zusammen mehr kostet (z), gehört dann schon zu seinem Verlust
if (peakOut.ersatz) {
  const { abstand, siegquote } = require('../../me/sparen.js'), tag = new Map(relOut.chars.map(c => [c[0], c[1]])), da = id => !tag.has(id) || !!tag.get(id) && tag.get(id) <= iso(now), kennt = new Set([...peakOut.def, ...peakOut.atk].filter(t => t.g).flatMap(t => [...t.s, ...t.e, ...t.bench, t.li])), bleibt = x => 1 + Math.min(0, x) / 100, wer = id => id && cards[id][0].split(' ')[0];
  peakOut.ersatz.teams = peakOut.ersatz.teams.flatMap(({ k, d, ...team }) => {
    const t = d ? { ...team, al: Object.fromEntries(Object.entries(team.al).map(([id, a]) => [id, a.map((x, n) => n % 2 ? r1((100 + x) * Math.exp((d[id] || 0) / 100) - 100) : x)])) } : team;
    const alle = [...new Set([...t.s, ...t.b, t.li])].filter(Boolean), weg = alle.find(id => tag.has(id) && !tag.get(id) && cards[id][1] !== 'SP'), neu = /_jp_/.test(k) ? alle.filter(id => tag.has(id) && !kennt.has(id) && id !== weg) : [], n = neu.length ? { n: Object.fromEntries(neu.map(id => [id, 1])) } : {};
    const { v, j, al: { [weg]: alt, ...al }, ...rest } = t, jp = j ? [{ ...rest, j, al: team.al }] : []; if (/_jp_/.test(k) && !neu.length) return jp;
    const a = weg && v ? t.al[weg] : [], i = a.findIndex((x, n) => !(n % 2) && x && da(x)); if (i < 0) return d ? [{ ...rest, ...n, v, al: t.al }, ...jp] : [{ ...t, ...n }];
    const ers = a[i], f = bleibt(a[i + 1]), z = t.z || {}, mehr = id => Math.exp(((z.n || 0) + (z[[+id, weg].sort((x, y) => x - y)] || 0)) / 100), statt = id => id === weg ? ers : id;
    for (const id in al) al[id] = al[id].filter((x, n, l) => wer(l[n - n % 2]) !== wer(ers)).map((x, n) => n % 2 ? r1(100 * bleibt(x) * mehr(id) - 100) : x);
    al[ers] = a.map((x, n) => n % 2 ? r1(bleibt(x) / f * 100 - 100) : x).filter((x, n) => n >> 1 !== i >> 1);
    return [{ ...rest, ...n, v: r1(siegquote(abstand(v) + Math.log(f))), ...(t.z ? { z: Object.fromEntries(Object.entries(z).filter(([x]) => x !== 'n' && !x.split(',').includes(String(weg)))) } : {}), m: statt(t.m), s: t.s.map(statt), li: statt(t.li), b: t.b.map(statt), u: t.u.map(([r, raus, rein]) => [r, statt(raus), statt(rein)]), al }, ...jp];
  });
}
relOut.order = require('../../wiki/lib/relorder.js').hfhRelOrder().filter(id => cards[id] && ['SP', 'UR', 'SSR'].includes(cards[id][1]));

// ---- Sparplan (15.12.2026): Resonance-Swap-Listen aus den Spieltabellen (tools/me/resswap.json = resonancereplacementconf.json)
const opt = p => { try { return JSON.parse(rd(p)); } catch (e) { return null; } };
const swap = opt('tools/me/resswap.json');

// ---- Resonanz-Stufen (23.12.2026): die Messung der Resonanz-Seite (reso/data.js, tools/reso), jede Karte in ihrem eigenen Bestteam.
// Je Karte die Werte für R1..R6. CC: Score in % des Scores mit max Skills. Peak: Punkte Siegquote gegen max Skills, Angriff (a) und
// Abwehr (d) getrennt. Karten, bei denen Resonanz "fast egal" ist (Unterschiede im Messrauschen), haben nur einen Wert: 100 bzw. 0.
// Am Ende gleiche Werte fallen weg, es gilt dann der letzte.
const RESO = L.wikiVar(rd('reso/data.js'), 'RESO') || { cc: {}, peak: [] };
const kurz = a => { a = a.map(r1); while (a.length > 1 && a[a.length - 1] === a[a.length - 2]) a.pop(); return a; };
const steps = {
  ver: RESO.ver, date: RESO.date,
  cc: Object.fromEntries(['gl', 'jp'].map(reg => [reg, Object.fromEntries((RESO.cc[reg] || []).map(x => [x.id, x.flat ? [100] : kurz(x.lv.map(l => l.p))]))])),
  pk: Object.fromEntries((RESO.peak || []).map(x => [x.id, Object.fromEntries(['a', 'd'].filter(k => x.sides[k]).map(k => [k, x.flat ? [0] : kurz(x.sides[k].lv.map(l => l.dw))]))]))
};

// ---- "Welche SP soll ich nehmen?" (23.12.2026): was EINE Kopie bringt, je nach Größe des Kontos (tools/me/wahl-messen.cjs)
const pick = opt('tools/me/wahl.json');

const out = { made: iso(now).slice(0, 10), cards, cc: ccOut, peak: peakOut, peakTier, rel: relOut, inc, swap, steps, pick };
const js = '// erzeugt von tools/me/build.cjs – nicht von Hand ändern\nwindow.HFHME = ' + JSON.stringify(out) + ';\n';
for (const d of ['me', 'wiki/lib']) fs.mkdirSync(path.join(ZIEL, d), { recursive: true });
fs.writeFileSync(path.join(ZIEL, 'me', 'data.js'), js);
// ---- „Wie gut ist er?“ auf den Spielerseiten des Wikis: kleiner Auszug aus beidem (24.12.2026)
{ const S = require('./staerke.cjs'), t = S.datei(S.staerke(out, RESO, now.getTime())); fs.writeFileSync(path.join(ZIEL, 'wiki', 'lib', 'staerke-daten.js'), t); console.log('wiki/lib/staerke-daten.js', (t.length / 1024).toFixed(0) + ' KB'); }
// ---- Startseite: die Balken der großen Karte (24.12.2026)
{ const S = require('./start.cjs'), week = JSON.parse(/const CC_WEEK = (\[\[[\s\S]*?\]\]);/.exec(rd('cc/index.html'))[1].replace(/'/g, '"'));
  const t = S.datei(S.start({ D: out, C, avg: AVG, stand: require('../wissen/teststand.cjs')(ROOT), week, pkVer: P.meta.resEngine })); fs.writeFileSync(path.join(ZIEL, 'wiki', 'lib', 'start-daten.js'), t); console.log('wiki/lib/start-daten.js', (t.length / 1024).toFixed(1) + ' KB'); }
console.log('me/data.js', (js.length / 1024).toFixed(0) + ' KB', '| CC gl', ccOut.gl.length, 'jp', ccOut.jp.length, '| Peak atk', peakOut.atk.length, 'def', peakOut.def.length, '| Banner gl', relOut.gl.length, 'jp', relOut.jp.length);

// ---- „Zwei Karten vergleichen“ (#me/compare): eigene kleine Datei, die nur diese Seite nachlädt (rund 5 KB gepackt; wiki/lib/hfh-data.js hätte 117 KB)
// c = {id: [Name, Version, Specialties, Grundwerte auf Level 80 in der Reihenfolge von st, Bond-ids, Specialties in JP (nur wenn dort mehr)]}, b = {id: [Name, Karten]}
{
  const H = L.wikiVar(rd('wiki/lib/hfh-data.js'), 'HFH_RAW'), jpc = (L.wikiVar(rd('wiki/lib/wiki.js'), 'HFH_JPCHG') || {}).chars || {}, st = ['Serve', 'Block', 'Set', 'Quick Attack', 'Power Attack', 'Save', 'Receive'];
  if (H) {
    const low = s => s.replace(/\b([A-Z][A-Z'’-]+)\b/g, w => w[0] + w.slice(1).toLowerCase()), c = {}, b = {};
    for (const x of H.characters) { const m = /^(.*?)\s*\(([^()]+)\)\s*$/.exec(x.name); c[x.id] = [low(m ? m[1] : x.name), m ? low(m[2]) : '', x.specialty || [], st.map(k => (x.lv80 || {})[k] || 0), x.bonds || []];
      const jp = ((jpc[x.id] || {}).spec || []).filter(q => !c[x.id][2].includes(q)); if (jp.length) c[x.id].push(c[x.id][2].concat(jp)); }
    for (const x of H.bonds) b[x.id] = [low(x.name), x.chars || []];
    const k = '// erzeugt von tools/me/build.cjs – nicht von Hand ändern\nwindow.HFHKARTEN = ' + JSON.stringify({ st, c, b }) + ';\n';
    fs.writeFileSync(path.join(ZIEL, 'me', 'karten.js'), k);
    console.log('me/karten.js', (k.length / 1024).toFixed(0) + ' KB', '| Karten', Object.keys(c).length, 'Bonds', Object.keys(b).length);
  }
}
