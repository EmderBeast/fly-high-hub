#!/usr/bin/env node
/* Resonance Swap im Sparplan (23.12.2026). node tools/me/swap-test.cjs   (ohne Browser, rund 20 s)
   Anlass: "Worauf sparen?" rechnete mit einer Messung vom 15.12. (alte Teams, ohne Wechsel, nur R1 gegen max) und verteilte den Verlust
   gleichmäßig auf alle Stufen. Je nach Team kostete Korai Hoshiumi (Winter Sports) auf R1 zwischen 0 und 45 %, mit den Karten aus dem
   Bestteam von Hinata (Sakura) kam er als Ziel gar nicht erst vor. Die Messung vom 22.12. (reso/data.js, jede Stufe einzeln) sagt 61 %,
   und fast der ganze Sprung liegt auf R4.
   Geprüft wird:
   - me/data.js enthält die Stufen aus reso/data.js (jede Karte, CC und Peak, gleicher Simulator-Stand)
   - der Wert eines Tausches ist der gemessene Unterschied der beiden Stufen, bei ungerader Skill-Summe zählt die untere Stufe
   - Karten, bei denen Resonanz "fast egal" ist (Unterschiede im Messrauschen), werden nicht vorgeschlagen
   - hat die Karte in deinem Team eine andere Rolle als in der Messung (Hauptangreifer oder nicht), steht "nicht gemessen" statt einer falschen Zahl
   - Peak: nur die Seite (Angriff oder Abwehr) zählt, auf der die Karte im eigenen Team gebraucht wird, und kein Lückenfüller bekommt Resonanz
   - Skill-Stufen aus dem CC-Simulator: unveränderte Standardwerte gelten nicht als bekannte Kopien
   - wer in den vier Bestteams steht und dort fehlen würde, gibt keine Kopien ab; wen eine andere eigene Karte dort ersetzt, der darf, und dann steht dabei, dass er dort spielt
   - Schnittstelle für Discord-Bot und HFH Client unverändert; eine alte Datendatei ohne die neuen Stufen stürzt nicht ab */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t); };
const load = (f, k) => { const w = {}; w.window = w; vm.runInNewContext(rd(f), w); return w[k]; };
const D = load('me/data.js', 'HFHME'), R = load('reso/data.js', 'RESO'), S = require(path.join(ROOT, 'me', 'sparen.js'));
const NOW = new Date('2026-12-23T12:00:00Z'), near = (a, b, e = 0.16) => a != null && Math.abs(a - b) <= e;
const KORAI = 5701;
const lv = (reg, id) => R.cc[reg].find(x => x.id === id).lv.map(l => l.p), step = t => Math.max(1, Math.min(6, Math.floor((t - 2) / 2)));
// Konto: genau die Karten eines Bestteams samt Bank (alle auf der Grundstufe) + freie Karten mit viel Resonanz
function konto(row, sk, extra) {
  const O = new Set([...row[5], ...row[6], row[7], ...(row[10] || [])].filter(Boolean)), m = new Map([...O].map(id => [id, 4]));
  for (const [id, t] of extra) { O.add(id); m.set(id, t); }
  for (const [id, t] of Object.entries(sk || {})) m.set(+id, t);
  return { O, sk: m, res: { diamonds: 0, spTickets: 0, pity: 0 }, perDay: 0, now: NOW };
}
const team = (reg, id) => D.cc[reg].find(x => x[0] === id);
// eine SP-Karte, die neben diesem Team nichts bringt, auch nicht als Ersatz in Peak: Sie kann Kopien abgeben (Bokuto gibt neben den Karten von Hinatas Bestteam selbst ein stärkeres Team)
const freiBei = (row, reg = 'gl') => { const { O } = konto(row, null, []), v = x => { const u = S.overview(D, reg, new Set([...O, ...x]), NOW); return ['cc', 'def', 'atk'].map(k => u[k].base.toFixed(2)).join(); }, v0 = v([]); return D.swap.SP.find(id => !O.has(id) && v([id]) === v0); };
const swapOf = (data, reg, o, id) => { const r = S.plan(data, Object.assign({ reg }, o)); return { r, x: (r.swap.cc || []).find(x => x.to === id) }; };

// ---------------------------------------------------------------- 1. Der alte Fehler
{
  const p = lv('gl', KORAI), T = team('gl', KORAI), FREI = freiBei(T);
  const { r, x } = swapOf(D, 'gl', konto(T, null, [[FREI, 14]]), KORAI);
  ok(r.cc.base && r.cc.base.main === KORAI, 'Beispiel-Konto: im besten Team greift Korai an');
  ok(x && x.measured && near(x.d, p[5] - p[0]) && x.d > 55, `Korai R1 → R6: ${x ? (x.d == null ? 'nicht gemessen' : x.d.toFixed(1)) : 'kein Vorschlag'} %, gemessen sind ${(p[5] - p[0]).toFixed(1)} %`);
  for (const [t, name] of [[6, 'R1 → R2'], [8, 'R1 → R3'], [9, 'R1 → R3 (Summe 9, die untere Stufe zählt)'], [10, 'R1 → R4'], [12, 'R1 → R5']]) {
    const y = swapOf(D, 'gl', konto(T, null, [[FREI, t]]), KORAI).x, want = p[step(t) - 1] - p[0];
    ok(y && near(y.d, want), `Korai ${name}: ${y && y.d != null ? y.d.toFixed(1) : 'kein Wert'} %, gemessen ${want.toFixed(1)} %`);
  }
  const z = swapOf(D, 'gl', konto(T, { [KORAI]: 8 }, [[FREI, 10]]), KORAI).x;
  ok(z && near(z.d, p[3] - p[2]) && z.d > 40, `Korai R3 → R4: der große Sprung (${z && z.d != null ? z.d.toFixed(1) : 'kein Wert'} %)`);
  // Karten aus dem Bestteam von Hinata (Sakura): hier fehlte Korai ganz, weil die alte Messung "auf R1 sogar besser" sagte
  const h = swapOf(D, 'gl', konto(team('gl', 5001), null, [[freiBei(team('gl', 5001)), 14]]), KORAI).x;
  ok(h && near(h.d, p[5] - p[0]), `mit den Karten aus Hinatas (Sakura) Bestteam: ${h && h.d != null ? h.d.toFixed(1) + ' %' : 'Korai wird nicht vorgeschlagen'}`);
}

// ---------------------------------------------------------------- 2. Alle Bestteams beider Regionen: Wert = Messung, oder ehrlich "nicht gemessen"
{
  let n = 0, unm = 0; const falsch = [];
  for (const reg of ['gl', 'jp']) for (const T of D.cc[reg]) {
    if (T[1] === 'L') continue;
    const r = S.plan(D, Object.assign({ reg }, konto(T, null, D.swap.SP.concat(D.swap.UR, D.swap.SSR).filter(id => ![...T[5], ...T[6], T[7], ...(T[10] || [])].includes(id)).map(id => [id, 14]))));
    const base = r.cc.now.r; if (!base) continue;
    for (const x of r.swap.cc) {
      const own = team(reg, x.to), roleOk = !own || own[1] === 'L' || (own[8] === x.to) === (base.main === x.to), p = R.cc[reg].find(q => q.id === x.to);
      if (!p || !roleOk) { unm++; if (x.measured || x.d != null) falsch.push(`${reg} ${base.id}: ${x.to} hat andere Rolle, trotzdem Wert ${x.d}`); continue; }
      if (p.flat) { falsch.push(`${reg} ${base.id}: bei ${x.to} ist Resonanz fast egal, trotzdem vorgeschlagen (${x.d})`); continue; }
      const want = Math.max(0, p.lv[Math.min(p.lv.length, step(x.fromSk)) - 1].p - p.lv[Math.min(p.lv.length, step(x.toSk)) - 1].p); n++;
      if (!x.measured || !near(x.d, want)) falsch.push(`${reg} ${base.id}: ${x.to} ${x.toSk}→${x.fromSk} = ${x.d}, gemessen ${want.toFixed(1)}`);
    }
  }
  ok(n > 150 && !falsch.length, `${n} Vorschläge aus allen Bestteams stimmen mit der Messung überein, ${unm} ehrlich ohne Wert${falsch.slice(0, 6).map(f => '\n         ' + f).join('')}`);
  // andere Rolle: kommt heute in keinem Bestteam vor, darum mit einer geänderten Kopie der Daten (ein anderer macht dort die Punkte)
  const D2 = JSON.parse(JSON.stringify(D)); D2.cc.gl.forEach(x => { if (x[0] !== KORAI && x[8] === KORAI) x[8] = 5702; }); D2.cc.teams.forEach(t => { if (t.m === KORAI) t.m = 5702; delete t.a; if (t.al[t.m]) t.al[t.m] = t.al[t.m].filter((x, i, l) => l[i - i % 2] !== KORAI); });   // auch als Ersatz greift er nicht an
  const o = konto(team('gl', 5001), null, [[freiBei(team('gl', 5001)), 14]]); o.sk.forEach((v, id) => { if (id !== KORAI) o.sk.set(id, 14); });   // nur Korai braucht noch Resonanz
  const y = swapOf(D2, 'gl', o, KORAI);
  ok(y.r.cc.base.main !== KORAI && y.x && !y.x.measured && y.x.d == null, 'greift im Team ein anderer an, steht bei Korai "nicht gemessen"');
}

// ---------------------------------------------------------------- 3. Peak: Angriff und Abwehr getrennt gemessen. Es zählt nur die Seite, die ohne die Karte mindestens einen Punkt verliert. Seit dort
// Ersatz spielt, hat fast jedes Konto beide Teams, und nicht jeder darin wird gebraucht
{
  const mem = t => t ? [...t.s, ...(t.e || []), ...(t.bench || []), t.li].filter(Boolean) : [], g = (id, k, a, b) => { const P = R.peak.find(x => x.id === id), q = P && P.sides[k]; return q && !P.flat ? q.lv[step(b) - 1].dw - q.lv[step(a) - 1].dw : null; };
  const imPeak = new Set([...D.peak.def, ...D.peak.atk].flatMap(mem)), frei = [...D.swap.SP, ...D.swap.UR, ...D.swap.SSR].filter(id => !imPeak.has(id)).slice(0, 40), wert = (O, weg) => S.strongest(D, 'gl', id => id !== weg && O.has(id)).heute;
  const kto = T => { const ids = mem(T); return { O: new Set([...ids, ...frei]), sk: new Map([...ids.map(id => [id, 4]), ...frei.map(id => [id, 14])]), res: {}, perDay: 0, now: NOW }; };
  let n = 0, eine = 0; const falsch = [], fuell = [];
  for (const [seite, L] of [['def', D.peak.def], ['atk', D.peak.atk]]) for (const T of L.filter(t => t.g && !t.h)) {
    const K = kto(T), r = S.plan(D, Object.assign({ reg: 'gl' }, K)), v0 = wert(K.O, 0);
    for (const x of r.swap.pk) {
      const v = wert(K.O, x.to), seiten = ['def', 'atk'].filter(k => v0[k].v - v[k].v >= 1 - 1e-6), w = seiten.map(k => g(x.to, k[0], x.toSk, x.fromSk)).filter(v => v != null), want = w.length ? Math.max(0, ...w) : null; n++; if (seiten.length === 1) eine++; if (!seiten.length) fuell.push(x.to);
      if (x.measured ? !seiten.includes(x.side) || want == null || !near(x.d, want) : want != null) falsch.push(`${seite}-Team ${T.i}: ${x.to} +${x.d} (${x.side}), gebraucht in: ${seiten.join('+') || 'keiner Seite'}, gemessen dort ${want}`);
    }
  }
  ok(n > 40 && eine > 5 && !falsch.length, `Peak: ${n} Vorschläge aus allen Global-Teams von heute (${eine} für Karten, die nur auf einer Seite gebraucht werden)${falsch.slice(0, 6).map(f => '\n         ' + f).join('')}${falsch.length > 6 ? `\n         … ${falsch.length} falsche` : ''}`);
  ok(!fuell.length, `kein Lückenfüller bekommt Resonanz${fuell.length ? ' – ' + [...new Set(fuell)].map(id => D.cards[id][0]).join(', ') : ''}`);
}

// ---------------------------------------------------------------- 4. Daten: vollständig, gleicher Stand, nicht zu groß
{
  const st = D.steps || {}, miss = [];
  for (const reg of ['gl', 'jp']) for (const x of R.cc[reg]) { const a = ((st.cc || {})[reg] || {})[x.id]; if (!a || x.lv.some((l, i) => !near(a[Math.min(i, a.length - 1)], x.flat ? 100 : l.p, 0.051))) miss.push(reg + ' ' + x.id); }
  for (const x of R.peak) for (const k of ['a', 'd']) { const a = ((st.pk || {})[x.id] || {})[k]; if (x.sides[k] ? !a || x.sides[k].lv.some((l, i) => !near(a[Math.min(i, a.length - 1)], x.flat ? 0 : l.dw, 0.051)) : !!a) miss.push('peak ' + x.id + k); }
  ok(!miss.length, 'me/data.js hat alle Stufen aus reso/data.js ("fast egal" = ein Wert)' + (miss.length ? `, es fehlen ${miss.length}: ${miss.slice(0, 6).join(', ')} (node tools/me/build.cjs)` : ''));
  ok(st.ver === R.ver && st.date === R.date, `gleicher Stand: Simulator ${st.ver}, ${st.date}`);
  ok(!D.reso, 'die alte Messung vom 15.12. ist nicht mehr dabei');
  // Gepackt zählt, was über die Leitung geht. Die Teams mit Ersatz (D.cc.teams, D.peak.ersatz.teams) sind davon etwa die Hälfte
  const roh = Buffer.from(rd('me/data.js')), kb = require('zlib').gzipSync(roh, { level: 6 }).length / 1024; ok(kb < 50, `me/data.js ist gepackt ${kb.toFixed(0)} KB groß (${(roh.length / 1024).toFixed(0)} KB ungepackt)`);
}

// ---------------------------------------------------------------- 5. Schnittstelle: Bot und Client laden sparen.js und data.js getrennt, alt und neu müssen zusammen laufen
{
  const o = konto(team('gl', KORAI), null, [[freiBei(team('gl', KORAI)), 14]]), r = S.plan(D, Object.assign({ reg: 'gl' }, o)), x = r.swap.cc[0];
  ok(['plan', 'text', 'dist', 'chance', 'fromAccount', 'peakUse', 'upcoming', 'PULL', 'CAP', 'MIN_GAIN', 'MIN_PEAK'].every(k => k in S), 'HFHSave hat dieselben Funktionen');
  ok(['cc', 'pk', 'wait', 'benchUse', 'sources', 'peakUse', 'last', 'pools'].every(k => k in r.swap), 'swap: dieselben Felder');
  ok(x && ['to', 'from', 'rar', 'toSk', 'fromSk', 'd', 'f', 'measured', 'side', 'stale', 'cost', 'warn'].every(k => k in x), 'swap.cc[]: dieselben Felder');
  for (const l of ['de', 'en']) { const t = S.text(D, r, l); const z = (t.split('\n').find(q => /(mit|with) Korai WS/.test(q)) || '').trim(), v = v => v.toFixed(1).replace('.', l === 'de' ? ',' : '.');
    ok(x.at && near(x.at[1] - x.at[0], x.d) && z.includes(v(x.at[0])) && z.includes(v(x.at[1])) && !/undefined|NaN/.test(t), `Kurztext ${l} nennt beide Stufen: ${z.slice(0, 200)}`); }
  const alt = Object.assign({}, D); delete alt.steps; alt.reso = { cc: { gl: { [KORAI]: { m: { [KORAI]: 3.8 } } } } };
  let y = null; try { y = S.plan(alt, Object.assign({ reg: 'gl' }, o)); S.text(alt, y, 'de'); } catch (e) { console.log(e); }
  ok(y && y.swap.cc.length && y.swap.cc.every(q => !q.measured && q.d == null), 'alte Datendatei ohne die neuen Stufen: kein Absturz, "nicht gemessen" statt der alten Zahl');
  // Global hatte das Event noch nie (Platzhalter 2055 in den Tabellen). Bis 24.12.2026 stand dort Japans Termin
  const jp = S.plan(D, Object.assign({ reg: 'jp' }, konto(team('jp', KORAI), null, [[freiBei(team('jp', KORAI), 'jp'), 14]]))), ohne = S.plan(D, Object.assign({ reg: 'gl' }, o, { sk: null })).swap;
  ok(!r.swap.last && !ohne.last && ohne.jp && r.swap.jp && jp.swap.last && jp.swap.last[0] === r.swap.jp[0], 'Termin: Global hatte noch keinen, Japans letzter steht dabei');
  // Zeiten in me/data.js sind UTC, in der Spieltabelle steht japanische Zeit (Ende 22.10. um 23:59 dort). Bis 24.12.2026 stand sie unverändert da, die Seite nannte den 23. Oktober
  const tag = (x, z) => new Date(x + ':00Z').toLocaleDateString('sv-SE', { timeZone: z }), ende = D.swap.last.jp.map(x => ['Asia/Tokyo', 'Europe/Berlin', 'America/New_York'].map(z => tag(x, z)));
  ok(ende[1].every(x => x === '2026-10-22') && ende[0][0] === '2026-09-25' && ende[0][1] === '2026-09-25', `letzter Termin in Japan: Beginn ${ende[0].join(', ')}, Ende ${ende[1].join(', ')} (Japan, Berlin, New York)`);
  ok(/in Global gab es das noch nicht/i.test(S.text(D, r, 'de')) && /Global has not had it yet/.test(S.text(D, r, 'en')) && !/has not had it yet/.test(S.text(D, jp, 'en')), 'Kurztext sagt es für Global, für Japan nicht');
  ok(S.plan(D, Object.assign({ reg: 'gl' }, o, { sk: null })).swap.err === 'noskills' && S.plan(Object.assign({}, D, { swap: null }), Object.assign({ reg: 'gl' }, o)).swap.err === 'nodata', 'ohne Skill-Stufen oder Event-Daten: dieselben Fehler-Kennungen');
}
// ---------------------------------------------------------------- 6. „Meine Karten“ legt im CC-Simulator Standardspieler an (alle Skills voll): Das sind keine bekannten Kopien
{
  const std = { id: 5701, lv: 80, R: 6, skill: { S1: 3, S2: 3, S3: 3, S4: 5 }, memory: null, pot: null }, m = S.rosterSk ? S.rosterSk({ 5701: std, 5702: Object.assign({}, std, { id: 5702, memory: { id: 215702, lv: 5 } }), 5801: { id: 5801, lv: 80, skill: { S1: 1, S2: 1, S3: 0, S4: 2 }, memory: null, pot: null }, 1101: Object.assign({}, std, { id: 1101, pot: { set4: 'Status EnH.' } }), 1107: Object.assign({}, std, { id: 1107, skill: { S1: 2, S2: 2, S3: 2, S4: 3 } }), 5803: Object.assign({}, std, { id: 5803, skill: { S1: 1, S2: 1, S3: 1, S4: 1 } }), 3102: Object.assign({}, std, { id: 3102, skill: { S1: 2, S2: 2, S3: 2, S4: 3 } }), 5804: Object.assign({}, std, { id: 5804, skill: { S1: 2, S2: 2, S3: 2, S4: 3 } }) }, { 1107: ['', 'R'], 3102: ['', 'N'], 5804: ['', 'UR'] }) : new Map([[5701, 14]]);
  ok(!m.has(5701) && !m.has(1107) && !m.has(3102) && m.get(5803) === 4 && m.get(5804) === 9 && m.get(5702) === 14 && m.get(5801) === 4 && m.get(1101) === 14, 'Standardwerte des Simulators zählen nicht als „voll ausgebaut“, eingestellte Spieler schon');
}
// ---------------------------------------------------------------- 7. In den vier Bestteams stehen zusammen bis zu 25 Karten: Kopien abgeben darf nur, wen dort eine andere deiner Karten so gut wie ersetzt
for (const [reg, B] of [['gl', /^b_g_/], ['jp', /^b_jp_/]]) {
  const tag = NOW.toISOString(), da = new Map(D.rel.chars.map(x => [x[0], x[1]])), alle = Object.keys(D.cards).map(Number).filter(id => reg === 'jp' || !da.has(id) || da.get(id) && da.get(id) <= tag), O = new Set(alle), nm = l => l.map(id => D.cards[id][0]).join(', ');
  const wert = weg => S.strongest(D, reg, id => id !== weg && O.has(id)).heute.cc.v, v0 = wert(0), im = [...new Set(D.cc.teams.filter(t => B.test(t.q)).flatMap(t => [...t.s, ...t.b, t.li]))].filter(Boolean), kostet = new Map(im.map(id => [id, v0 - wert(id)]));
  const peak = new Set(D.peak.def.concat(D.peak.atk).flatMap(t => [...t.s, ...(t.e || []), ...(t.bench || []), t.li])), tauschbar = id => (D.swap[D.cards[id][1]] || []).includes(id);
  const fest = im.filter(id => kostet.get(id) >= S.MIN_GAIN), frei = im.filter(id => kostet.get(id) < S.MIN_GAIN && !peak.has(id) && tauschbar(id));
  // sources zeigt nur die acht am weitesten ausgebauten Karten: Die geprüften sind hier voll ausgebaut, die übrigen nicht ganz
  const plan = (voll, leer = [KORAI]) => S.plan(D, { reg, O, sk: new Map(alle.map(id => [id, leer.includes(id) ? 4 : voll.includes(id) ? 14 : 8])), res: { diamonds: 0, spTickets: 0, pity: 0 }, perDay: 0, now: NOW }).swap, r = plan(fest), falsch = fest.filter(id => r.sources.some(x => x.id === id) || r.cc.some(x => x.from === id));
  ok(near(v0, 100, 0.2) && fest.length > 8 && !falsch.length, `${reg}, alle Karten im Konto: keine der ${fest.length} Karten, ohne die die vier Bestteams mindestens 1 % verlieren, soll Kopien abgeben${falsch.length ? ' – ' + nm(falsch) : ''}`);
  // Sie steht aber in einem gezeigten Team: Bei „brauchst du weder in CC noch in Peak“ hat sie nichts zu suchen, und am Tausch steht der Hinweis
  // Ziele sind hier Karten derselben Seltenheit, denen volle Kopien deutlich mehr bringen als halbe
  const fehlt = [], falschDa = [], stufe = (id, n) => ((D.steps.cc[reg] || {})[id] || [])[n - 1] || 0;
  for (const id of frei) { const ziele = fest.filter(t => D.cards[t][1] === D.cards[id][1] && tauschbar(t) && stufe(t, 6) - stufe(t, 3) > 2), q = plan([id], ziele), x = q.cc.filter(x => x.from === id);
    if (ziele.length && (!x.length || !x.every(y => y.warn.some(w => w.k === 'srcLeicht' && w.id === id)))) fehlt.push(id); if (q.sources.some(x => x.id === id)) falschDa.push(id); if (!ziele.length) console.log(`       (${nm([id])}: kein Ziel mit derselben Seltenheit, nur die Liste geprüft)`); }
  ok(!fehlt.length && !falschDa.length, `${reg}: wen dort eine andere Karte so gut wie ersetzt, der darf, mit Hinweis (${nm(frei) || 'niemand'})${fehlt.length ? ' – es fehlen ' + nm(fehlt) : ''}${falschDa.length ? ' – steht als ungenutzt da: ' + nm(falschDa) : ''}`);
}
// ---------------------------------------------------------------- 8. Auch in Peak spielt jetzt fast immer ein Ersatz mit: Resonanz bekommt nur, ohne wen ein Team mindestens einen Punkt verliert, kein Lückenfüller
{
  let z = 5; const rnd = () => (z = (z * 48271) % 2147483647) / 2147483647, da = new Map(D.rel.chars.map(x => [x[0], x[1]])), hier = Object.keys(D.cards).map(Number).filter(id => !da.has(id) || da.get(id) && da.get(id) <= NOW.toISOString()), nm = id => D.cards[id][0], fuell = [], quelle = [], eigen = []; let n = 0, m = 0;
  for (let i = 0; i < 14; i++) {
    const O = new Set(hier.filter(id => /^(R|N)$/.test(D.cards[id][1]) || rnd() < 0.3 + 0.05 * i)), sk = new Map([...O].map(id => [id, 4 + Math.floor(rnd() * 11)])), v = (k, weg) => S.strongest(D, 'gl', id => id !== weg && O.has(id)).heute[k].v, verlust = id => Math.max(...['def', 'atk'].map(k => v(k, 0) - v(k, id)));
    const q = S.plan(D, { reg: 'gl', O, sk, res: { diamonds: 0, spTickets: 0, pity: 0 }, perDay: 0, now: NOW }).swap;
    for (const x of q.pk) { n++; if (verlust(x.to) < S.MIN_PEAK - 1e-6) fuell.push(nm(x.to)); } for (const x of q.cc.concat(q.pk)) if (verlust(x.from) >= S.MIN_PEAK) quelle.push(nm(x.from));
    // Dasselbe mit der Aufstellung aus dem Spiel, in der andere stehen: Wen das beste Team braucht, der gibt trotzdem nichts ab (bis 24.12.2026 sollte Kenma seine Skill-Stufen Tanaka geben, die beste Abwehr fiel damit von 27 auf 18 %)
    const l = [...O].filter(id => D.cards[id][2] !== 'Li').sort(() => rnd() - 0.5), e = S.plan(D, { reg: 'gl', O, sk, peakF: { court: l.slice(0, 6), libero: [...O].find(id => D.cards[id][2] === 'Li'), bench: l.slice(6, 10), uses: ['Peak'] }, res: { diamonds: 0, spTickets: 0, pity: 0 }, perDay: 0, now: NOW }).swap;
    for (const id of new Set(e.cc.concat(e.pk).map(x => x.from).concat(e.sources.map(x => x.id)))) { m++; if (verlust(id) >= S.MIN_PEAK) eigen.push(nm(id)); }
  }
  ok(n > 5 && !fuell.length && !quelle.length, `Peak, 14 Konten: ${n} Tausche, jeder für eine Karte, ohne die Abwehr oder Angriff schwächer wird${fuell.length ? ' – Lückenfüller: ' + [...new Set(fuell)].join(', ') : ''}${quelle.length ? ' – gibt ab, obwohl er gebraucht wird: ' + [...new Set(quelle)].join(', ') : ''}`);
  // „Dürfen getauscht werden“ steht nur bei Startern, ohne die auch das beste Team auskommt. Der HFH Client schickt mit, wer im gespielten Match früh draußen war (startOnly)
  { const O = new Set(hier), T = S.overview(D, 'gl', O, NOW).def.best, sk = new Map(hier.map(id => [id, 10])), starter = T.s.filter(Boolean), p = S.plan(D, { reg: 'gl', O, sk, peakF: { court: starter, libero: T.li, bench: T.bank, uses: ['Peak'], startOnly: starter }, res: { diamonds: 0, spTickets: 0, pity: 0 }, perDay: 0, now: NOW }).swap, weg = id => S.strongest(D, 'gl', x => x !== id && O.has(x)).heute.def.v, voll = S.strongest(D, 'gl', x => O.has(x)).heute.def.v, frei = S.peakUse(D, { court: starter, libero: T.li, bench: T.bank, startOnly: starter }).free.map(x => x.id), zuViel = p.peakUse.free.map(x => x.id).filter(id => voll - weg(id) >= S.MIN_PEAK);
    ok(frei.some(id => voll - weg(id) >= S.MIN_PEAK) && !zuViel.length, `„dürfen getauscht werden“ nennt niemanden, den die beste Abwehr braucht (nach der Specialty allein wären es ${frei.map(nm).join(', ')})${zuViel.length ? ' – doch: ' + zuViel.map(nm).join(', ') : ''}`); }
  ok(m > 20 && !eigen.length, `Peak mit eigener Aufstellung aus dem Spiel: ${m} Karten dürfen Kopien abgeben, keine davon braucht das beste Team${eigen.length ? ' – doch: ' + [...new Set(eigen)].join(', ') : ''}`);
}
console.log(bad ? `\n${bad} Fehler` : '\nAlles ok'); process.exit(bad ? 1 : 0);
