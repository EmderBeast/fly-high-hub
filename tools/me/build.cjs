#!/usr/bin/env node
// Baut me/data.js für die Seiten "For you", Banner-Rechner und JP-Vorschau (15.12.2026), me/karten.js für „Zwei Karten vergleichen“ (23.12.2026)
// und wiki/lib/staerke-daten.js für „Wie gut ist er?“ auf den Spielerseiten des Wikis (24.12.2026).
// Quelle: cc/index.html (Tierliste v2 = eigenes Bestteam je Karte, Bestteams, Kartenliste), peak/ (Peak-Meta + Ergebnisse),
// wiki/lib/release.js (Banner Global/JP), reso/data.js (Resonanz-Stufen). Nach jedem neuen CC-/Peak-Stand, Release-Plan oder
// Resonanz-Lauf neu laufen lassen:   node tools/me/build.cjs
'use strict';
const fs = require('fs'), path = require('path');
const L = require('./lib.cjs'), ERSATZ = require('./ersatz.cjs');
const ROOT = path.resolve(__dirname, '..', '..');
const rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8');

const C = L.cc(rd('cc/index.html'));
const short = L.shortNamer(C.vcode, C.given);
const OPP = ['receive', 'power', 'quick', 'block'];
const r1 = v => Math.round(v * 10) / 10;

// ---- Karten
const cards = {};
// [Kurzname, Seltenheit, Position, Schule, Specialty-Tags (p/q/b/r = Power/Quick/Block/Receive, für Peak-Konter und Resonance Swap)]
const TAG = { Power: 'p', Quick: 'q', Block: 'b', Receive: 'r' };
for (const c of C.chars) cards[c.id] = [short(c.name), c.rarity, c.pos, c.school || '', (c.spec || []).map(t => TAG[t] || '').join('')];

// ---- CC: je Karte ihr eigenes Bestteam (Tierliste v2). [id, Rang, Team %, Beitrag %, beste Specialty, Start, Ende, Libero, Hauptangreifer, {opp: Team %}, Bank]
// Bank = wer zum Team gehört, aber weder im Start noch am Ende steht: hilft nur von draußen (Sugawara AS, Kunimi SpF) oder kommt für einen Ballwechsel
// rein und geht wieder (Tanaka in JP). Letztere kennt nur das gemessene Bestteam mit denselben sechs Startern (C.best, mit Wechseln)
function tierList(list) {
  const extra = t => { const M = Object.values(C.best || {}).find(b => b.s.join() === t.s.join() && b.li === t.li), e = t.e || t.s;
    return [...new Set((t.bench || []).concat(M ? (M.subs || []).map(x => x.in).filter(id => !t.s.includes(id) && !e.includes(id)) : []))]; };
  return (list || []).filter(x => x.team && x.team.s).map(x => [x.id, x.t, r1(x.v), r1(x.b), x.best || '', x.team.s, x.team.e || x.team.s, x.team.li || null, x.team.main || null,
    Object.fromEntries(OPP.filter(o => x.per && x.per[o]).map(o => [o[0], r1(x.per[o][0])])), extra(x.team)]);
}
const T2 = C.tier2 || {};
// jpTop: Punkte des stärksten JP-Teams geteilt durch die des stärksten Global-Teams, je Gegner (HFH.BEST_AVG). Beide Listen zählen in
// Prozent vom stärksten Team ihrer Region; erst damit lassen sie sich vergleichen (me/sparen.js, 23.12.2026). „Stärkstes Team“ ist dabei das
// Bestteam, mit dem die Tierliste gerechnet ist, nicht ein neueres: neu sagt, dass es stärkere gibt ({gl: {date, from, to}}, Prozent mehr Punkte).
const AVG = L.listAvg(C), jpTop = Object.fromEntries(OPP.map(o => o[0]).filter(o => AVG['b_g_' + o] && AVG['b_jp_' + o])
  .map(o => [o, Math.round(1000 * AVG['b_jp_' + o] / AVG['b_g_' + o]) / 1000]));
const neu = Object.fromEntries(Object.keys(C.tl3.base).map(reg => [reg, L.listNew(C, reg)]).filter(x => x[1]).map(([reg, N]) => [reg, neueTeams(reg, N)]));
// Die neuen Bestteams, die die Tierliste noch nicht kennt, für die Rechnung in me/sparen.js (24.12.2026). Bis dahin hieß es auf „Für dich“ und „Worauf
// sparen?“ weiter „100 % des stärksten Teams“, obwohl es 13 bis 18 % stärkere gab, und Yaku FF und Shirabu BB, die in allen vieren stehen, kamen dort nicht vor.
//   m     Punkte des neuen Teams in % des Teams, das in der Tierliste 100 % ist, je Boss: daran misst sich ab jetzt „das stärkste Team“
//   main  Hauptangreifer aller vier Teams
//   tabs  je Boss das Team: k = Reiter auf der CC-Seite, s, e, li, bank wie in der Tierliste, trick = gibt den ersten Punkt absichtlich ab, ohne = {Karte: [[wer einspringt,
//         so viel Prozent fehlen dann], …]}, der beste zuerst. Ihn kennt BEST_WHY der CC-Seite, die anderen misst tools/me/ersatz.cjs. Wer 0 heißt: Der Bankplatz bleibt leer
function neueTeams(reg, { date, from, to, avg }) {
  const out = { date, from, to }, pre = reg === 'gl' ? 'b_g_' : 'b_jp_', K = Object.keys(avg).filter(k => C.best[k] && k.startsWith(pre)), T = (C.bestAvg || {}).tabs || {}, alt = L.listAvg(C);
  if (K.length < 4) return out;   // erst wenn alle vier neu sind, ist auch das Mittel über alle Bosse neu
  const byName = new Map(C.chars.map(c => [c.name.toLowerCase(), c.id])), nr = (k, n) => { const id = byName.get(String(n).toLowerCase()); if (!id) throw new Error(`BEST_WHY ${k}: „${n}“ steht nicht in der Kartenliste`); return id; }, tabs = {}, summe = {};
  const messung = fs.existsSync(ERSATZ.ZIEL) ? JSON.parse(fs.readFileSync(ERSATZ.ZIEL, 'utf8')) : {};
  for (const k of K) {
    const B = C.best[k], e = B.s.slice(), ohne = {}, passt = messung[k] && messung[k].team === ERSATZ.kennung(B), Mk = passt ? messung[k] : { ohne: {} };
    if (!passt) console.warn(`tools/me/ersatz.json passt nicht zu ${k}: Dort zählt nur der beste Ersatz. Neu messen: node tools/me/ersatz.cjs ${k}`);
    for (const u of B.subs.slice().sort((a, b) => a.r - b.r)) { const i = e.indexOf(u.out); if (i >= 0) e[i] = u.in; }
    for (const r of (C.why[k] || {}).rows || []) { const id = nr(k, r.n), v = r1(-Math.min(0, r.c || 0)), wer = nr(k, r.a); summe[id] = (summe[id] || 0) + v;
      ohne[id] = [[wer, v], ...(Mk.ohne[id] || []).filter(x => x[0] !== wer).map(([i, w]) => [i, Math.max(v, r1(w))])].sort((a, b) => a[1] - b[1]); }
    for (const id of new Set(B.s.concat(B.li, B.bench).filter(Boolean))) if (!ohne[id]) throw new Error(`BEST_WHY ${k}: ${id} fehlt, die Zahlen gehören zu einem anderen Team`);
    tabs[k.slice(-1)] = { k, s: B.s, e, li: B.li, bank: B.bench.filter(id => id && !B.s.includes(id) && !e.includes(id)), trick: B.trick, ohne };
  }
  const main = +Object.keys(summe).sort((a, b) => summe[b] - summe[a])[0]; if (!Object.values(tabs).every(t => t.s.concat(t.e).includes(main))) throw new Error(`Hauptangreifer ${main} steht nicht in allen neuen Bestteams (${reg})`);
  return Object.assign(out, { m: Object.fromEntries(K.map(k => [k.slice(-1), Math.round(1000 * T[k].avg / alt[k]) / 10])), main, tabs });
}
const ccOut = { date: T2.date, ver: T2.ver, sim: C.version, gl: tierList(T2.gl), jp: tierList(T2.jp), best: C.best, jpTop, ...(Object.keys(neu).length ? { neu } : {}) };

// ---- Peak: Angriffs- und Abwehr-Teams der Meta mit einfachem Wert (Siegquote gegen die Teams derselben Region)
const pf = {}; for (const f of L.PEAK_FILES) { try { pf[f] = rd('peak/' + f); } catch (e) {} }
const P = L.peak(rd('peak/index.html'), pf);
const peakOut = { date: P.meta.timeDate || P.meta.date, atk: [], def: [] };
{
  const M = P.meta, ids = o => [1, 2, 3, 4, 5, 6].map(k => o && o[k] ? +o[k] : null);
  const win = {}; (M.res || []).forEach(r => { win[r[0] + ':' + r[1]] = r[2]; });
  const reg = t => t.global ? 'g' : 'jp';
  const team = (t, k, i) => ({ k, i, g: t.global ? 1 : 0, s: ids(t.start), e: ids(t.end), li: t.li ? +t.li : null,
    bench: ((t.team && t.team.bench) || []).map(b => b && +b.id).filter(Boolean),
    subs: ((t.team && t.team.subs) || []).filter(x => x && x.in).map(x => ({ r: x.afterRally, out: +x.out, in: +x.in })),
    spec: (t.team && t.team.specialty) || '', coach: t.coach || null });
  M.atk.forEach((t, i) => {
    const ws = M.def.map((d, j) => reg(d) === reg(t) || !t.global ? win[i + ':' + j] : undefined).filter(v => v != null);
    if (!ws.length) return; const x = team(t, 'atk', i); x.sc = r1(100 * ws.reduce((a, b) => a + b, 0) / ws.length); peakOut.atk.push(x);
  });
  M.def.forEach((d, j) => {
    const ws = M.atk.map((t, i) => reg(d) === reg(t) || !d.global ? win[i + ':' + j] : undefined).filter(v => v != null);
    if (!ws.length) return; const x = team(d, 'def', j); x.sc = r1(100 * (1 - ws.reduce((a, b) => a + b, 0) / ws.length)); peakOut.def.push(x);
  });
  peakOut.atk.sort((a, b) => b.sc - a.sc); peakOut.def.sort((a, b) => b.sc - a.sc);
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

// JP-only-Karten ohne Global-Termin: geschätzter Global-Start = JP-Start + üblicher Abstand. Üblich = Median der letzten sechs Karten mit beiden
// Terminen, wie im Release-Plan des Wikis (LAG in wiki/lib/wiki.js) und im Wissen des Bots. Bis 24.12.2026 zählten hier alle Karten seit dem Start
// (208 statt 180 Tage): „Für dich“, JP-Vorschau und Vergleich nannten dieselbe Karte vier Wochen später als das Wiki. Nachgerechnet an den letzten
// 25 Karten lag der alte Weg im Mittel 32 Tage daneben, dieser 9
{
  const lags = REL.chars.filter(c => c.gl && c.jp).sort((x, y) => x.jp < y.jp ? -1 : 1).slice(-6).map(c => Math.round((new Date(c.gl) - new Date(c.jp)) / 864e5)).sort((a, b) => a - b);
  const lag = lags.length ? lags[Math.floor(lags.length / 2)] : 180;
  relOut.est = relOut.chars.filter(c => !c[3] && !c[1] && c[2] && !relOut.glPlan[c[0]]).map(c => [c[0], new Date(new Date(c[2]).getTime() + lag * 864e5).toISOString().slice(0, 10)]);
  relOut.lag = lag;
}

// ---- Kartenlisten stehen überall in der Reihenfolge des Global-Release-Plans (wiki/lib/relorder.js). Fertig sortiert, damit me/ die
// großen Release-Daten nicht laden muss.
global.HFH_REL = REL;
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

const out = { made: iso(now).slice(0, 10), cards, cc: ccOut, peak: peakOut, peakTier, rel: relOut, swap, steps, pick };
const js = '// erzeugt von tools/me/build.cjs – nicht von Hand ändern\nwindow.HFHME = ' + JSON.stringify(out) + ';\n';
fs.mkdirSync(path.join(ROOT, 'me'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'me', 'data.js'), js);
// ---- „Wie gut ist er?“ auf den Spielerseiten des Wikis: kleiner Auszug aus beidem (24.12.2026)
{ const S = require('./staerke.cjs'), t = S.datei(S.staerke(out, RESO, now.getTime())); fs.writeFileSync(path.join(ROOT, 'wiki', 'lib', 'staerke-daten.js'), t); console.log('wiki/lib/staerke-daten.js', (t.length / 1024).toFixed(0) + ' KB'); }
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
    fs.writeFileSync(path.join(ROOT, 'me', 'karten.js'), k);
    console.log('me/karten.js', (k.length / 1024).toFixed(0) + ' KB', '| Karten', Object.keys(c).length, 'Bonds', Object.keys(b).length);
  }
}
