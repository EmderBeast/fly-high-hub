#!/usr/bin/env node
/* Resonance Swap im Sparplan (23.12.2026). node tools/me/swap-test.cjs   (ohne Browser, unter 1 s)
   Anlass: "Worauf sparen?" rechnete mit einer Messung vom 15.12. (alte Teams, ohne Wechsel, nur R1 gegen max) und verteilte den Verlust
   gleichmäßig auf alle Stufen. Je nach Team kostete Korai Hoshiumi (Winter Sports) auf R1 zwischen 0 und 45 %, mit den Karten aus dem
   Bestteam von Hinata (Sakura) kam er als Ziel gar nicht erst vor. Die Messung vom 22.12. (reso/data.js, jede Stufe einzeln) sagt 61 %,
   und fast der ganze Sprung liegt auf R4.
   Geprüft wird:
   - me/data.js enthält die Stufen aus reso/data.js (jede Karte, CC und Peak, gleicher Simulator-Stand)
   - der Wert eines Tausches ist der gemessene Unterschied der beiden Stufen, bei ungerader Skill-Summe zählt die untere Stufe
   - Karten, bei denen Resonanz "fast egal" ist (Unterschiede im Messrauschen), werden nicht vorgeschlagen
   - hat die Karte in deinem Team eine andere Rolle als in der Messung (Hauptangreifer oder nicht), steht "nicht gemessen" statt einer falschen Zahl
   - Peak: nur die Seite (Angriff oder Abwehr) zählt, auf der die Karte im eigenen Team steht
   - Skill-Stufen aus dem CC-Simulator: unveränderte Standardwerte gelten nicht als bekannte Kopien
   - Schnittstelle für Discord-Bot und HFH Client unverändert; eine alte Datendatei ohne die neuen Stufen stürzt nicht ab */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t); };
const load = (f, k) => { const w = {}; w.window = w; vm.runInNewContext(rd(f), w); return w[k]; };
const D = load('me/data.js', 'HFHME'), R = load('reso/data.js', 'RESO'), S = require(path.join(ROOT, 'me', 'sparen.js'));
const NOW = new Date('2026-12-23T12:00:00Z'), near = (a, b, e = 0.16) => a != null && Math.abs(a - b) <= e;
const KORAI = 5701, FREI = 5201;                                          // Bokuto (Blazing Beach): steht in keinem Global-Bestteam und keinem Peak-Team
const lv = (reg, id) => R.cc[reg].find(x => x.id === id).lv.map(l => l.p), step = t => Math.max(1, Math.min(6, Math.floor((t - 2) / 2)));
// Konto: genau die Karten eines Bestteams (alle auf der Grundstufe) + freie Karten mit viel Resonanz
function konto(row, sk, extra) {
  const O = new Set([...row[5], ...row[6], row[7]].filter(Boolean)), m = new Map([...O].map(id => [id, 4]));
  for (const [id, t] of extra) { O.add(id); m.set(id, t); }
  for (const [id, t] of Object.entries(sk || {})) m.set(+id, t);
  return { O, sk: m, res: { diamonds: 0, spTickets: 0, pity: 0 }, perDay: 0, now: NOW };
}
const team = (reg, id) => D.cc[reg].find(x => x[0] === id);
const swapOf = (data, reg, o, id) => { const r = S.plan(data, Object.assign({ reg }, o)); return { r, x: (r.swap.cc || []).find(x => x.to === id) }; };

// ---------------------------------------------------------------- 1. Der alte Fehler
{
  const p = lv('gl', KORAI), T = team('gl', KORAI);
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
  const h = swapOf(D, 'gl', konto(team('gl', 5001), null, [[FREI, 14]]), KORAI).x;
  ok(h && near(h.d, p[5] - p[0]), `mit den Karten aus Hinatas (Sakura) Bestteam: ${h && h.d != null ? h.d.toFixed(1) + ' %' : 'Korai wird nicht vorgeschlagen'}`);
}

// ---------------------------------------------------------------- 2. Alle Bestteams beider Regionen: Wert = Messung, oder ehrlich "nicht gemessen"
{
  let n = 0, unm = 0; const falsch = [];
  for (const reg of ['gl', 'jp']) for (const T of D.cc[reg]) {
    if (T[1] === 'L') continue;
    const r = S.plan(D, Object.assign({ reg }, konto(T, null, D.swap.SP.concat(D.swap.UR, D.swap.SSR).filter(id => ![...T[5], ...T[6], T[7]].includes(id)).map(id => [id, 14]))));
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
  const D2 = JSON.parse(JSON.stringify(D)); D2.cc.gl.forEach(x => { if (x[0] !== KORAI && x[8] === KORAI) x[8] = 5702; });
  const o = konto(team('gl', 5001), null, [[FREI, 14]]); o.sk.forEach((v, id) => { if (id !== KORAI) o.sk.set(id, 14); });   // nur Korai braucht noch Resonanz
  const y = swapOf(D2, 'gl', o, KORAI);
  ok(y.r.cc.base.main !== KORAI && y.x && !y.x.measured && y.x.d == null, 'greift im Team ein anderer an, steht bei Korai "nicht gemessen"');
}

// ---------------------------------------------------------------- 3. Peak: Angriff und Abwehr getrennt gemessen. Es zählt nur die Seite, auf der die Karte im eigenen Team steht
{
  const mem = t => t ? [...t.s, ...(t.e || []), ...(t.bench || []), t.li].filter(Boolean) : [], g = (id, k, a, b) => { const P = R.peak.find(x => x.id === id), q = P && P.sides[k]; return q && !P.flat ? q.lv[step(b) - 1].dw - q.lv[step(a) - 1].dw : null; };
  const imPeak = new Set([...D.peak.def, ...D.peak.atk].flatMap(mem));   // freie Karten stehen in keinem Peak-Team, damit das Konto wirklich nur das eine Team kann
  const kto = T => { const ids = mem(T), frei = [...D.swap.SP, ...D.swap.UR, ...D.swap.SSR].filter(id => !imPeak.has(id)); return { O: new Set([...ids, ...frei.slice(0, 40)]), sk: new Map([...ids.map(id => [id, 4]), ...frei.slice(0, 40).map(id => [id, 14])]), res: {}, perDay: 0, now: NOW }; };
  let n = 0, eine = 0; const falsch = [];
  for (const [seite, L] of [['def', D.peak.def], ['atk', D.peak.atk]]) for (const T of L.filter(t => t.g)) {
    const r = S.plan(D, Object.assign({ reg: 'gl' }, kto(T))), B = { def: r.peak.now.def.r, atk: r.peak.now.atk.r }; if (!B.def || !B.atk) eine++;
    for (const x of r.swap.pk) {
      const seiten = ['def', 'atk'].filter(k => mem(B[k]).includes(x.to)), w = seiten.map(k => g(x.to, k[0], x.toSk, x.fromSk)).filter(v => v != null), want = w.length ? Math.max(0, ...w) : null; n++;
      if (x.measured ? !seiten.includes(x.side) || want == null || !near(x.d, want) : want != null) falsch.push(`${seite}-Team ${T.i}: ${x.to} +${x.d} (${x.side}), im Team auf: ${seiten.join('+') || 'keiner Seite'}, gemessen dort ${want}`);
    }
  }
  ok(n > 60 && eine > 5 && !falsch.length, `Peak: ${n} Vorschläge aus allen Global-Teams (${eine} Konten können nur eine Seite stellen)${falsch.slice(0, 6).map(f => '\n         ' + f).join('')}${falsch.length > 6 ? `\n         … ${falsch.length} falsche` : ''}`);
}

// ---------------------------------------------------------------- 4. Daten: vollständig, gleicher Stand, nicht zu groß
{
  const st = D.steps || {}, miss = [];
  for (const reg of ['gl', 'jp']) for (const x of R.cc[reg]) { const a = ((st.cc || {})[reg] || {})[x.id]; if (!a || x.lv.some((l, i) => !near(a[Math.min(i, a.length - 1)], x.flat ? 100 : l.p, 0.051))) miss.push(reg + ' ' + x.id); }
  for (const x of R.peak) for (const k of ['a', 'd']) { const a = ((st.pk || {})[x.id] || {})[k]; if (x.sides[k] ? !a || x.sides[k].lv.some((l, i) => !near(a[Math.min(i, a.length - 1)], x.flat ? 0 : l.dw, 0.051)) : !!a) miss.push('peak ' + x.id + k); }
  ok(!miss.length, 'me/data.js hat alle Stufen aus reso/data.js ("fast egal" = ein Wert)' + (miss.length ? `, es fehlen ${miss.length}: ${miss.slice(0, 6).join(', ')} (node tools/me/build.cjs)` : ''));
  ok(st.ver === R.ver && st.date === R.date, `gleicher Stand: Simulator ${st.ver}, ${st.date}`);
  ok(!D.reso, 'die alte Messung vom 15.12. ist nicht mehr dabei');
  const kb = Buffer.byteLength(rd('me/data.js')) / 1024; ok(kb < 125, `me/data.js ist ${kb.toFixed(0)} KB groß`);
}

// ---------------------------------------------------------------- 5. Schnittstelle: Bot und Client laden sparen.js und data.js getrennt, alt und neu müssen zusammen laufen
{
  const o = konto(team('gl', KORAI), null, [[FREI, 14]]), r = S.plan(D, Object.assign({ reg: 'gl' }, o)), x = r.swap.cc[0];
  ok(['plan', 'text', 'dist', 'chance', 'fromAccount', 'peakUse', 'upcoming', 'PULL', 'CAP', 'MIN_GAIN', 'MIN_PEAK'].every(k => k in S), 'HFHSave hat dieselben Funktionen');
  ok(['cc', 'pk', 'wait', 'benchUse', 'sources', 'peakUse', 'last', 'pools'].every(k => k in r.swap), 'swap: dieselben Felder');
  ok(x && ['to', 'from', 'rar', 'toSk', 'fromSk', 'd', 'f', 'measured', 'side', 'stale', 'cost', 'warn'].every(k => k in x), 'swap.cc[]: dieselben Felder');
  for (const l of ['de', 'en']) { const t = S.text(D, r, l); const z = (t.split('\n').find(q => /(mit|with) Korai WS/.test(q)) || '').trim(), v = v => v.toFixed(1).replace('.', l === 'de' ? ',' : '.');
    ok(x.at && near(x.at[1] - x.at[0], x.d) && z.includes(v(x.at[0])) && z.includes(v(x.at[1])) && !/undefined|NaN/.test(t), `Kurztext ${l} nennt beide Stufen: ${z.slice(0, 200)}`); }
  const alt = Object.assign({}, D); delete alt.steps; alt.reso = { cc: { gl: { [KORAI]: { m: { [KORAI]: 3.8 } } } } };
  let y = null; try { y = S.plan(alt, Object.assign({ reg: 'gl' }, o)); S.text(alt, y, 'de'); } catch (e) { console.log(e); }
  ok(y && y.swap.cc.length && y.swap.cc.every(q => !q.measured && q.d == null), 'alte Datendatei ohne die neuen Stufen: kein Absturz, "nicht gemessen" statt der alten Zahl');
  ok(S.plan(D, Object.assign({ reg: 'gl' }, o, { sk: null })).swap.err === 'noskills' && S.plan(Object.assign({}, D, { swap: null }), Object.assign({ reg: 'gl' }, o)).swap.err === 'nodata', 'ohne Skill-Stufen oder Event-Daten: dieselben Fehler-Kennungen');
}
// ---------------------------------------------------------------- 6. „Meine Karten“ legt im CC-Simulator Standardspieler an (alle Skills voll): Das sind keine bekannten Kopien
{
  const std = { id: 5701, lv: 80, R: 6, skill: { S1: 3, S2: 3, S3: 3, S4: 5 }, memory: null, pot: null }, m = S.rosterSk ? S.rosterSk({ 5701: std, 5702: Object.assign({}, std, { id: 5702, memory: { id: 215702, lv: 5 } }), 5801: { id: 5801, lv: 80, skill: { S1: 1, S2: 1, S3: 0, S4: 2 }, memory: null, pot: null }, 1101: Object.assign({}, std, { id: 1101, pot: { set4: 'Status EnH.' } }) }) : new Map([[5701, 14]]);
  ok(!m.has(5701) && m.get(5702) === 14 && m.get(5801) === 4 && m.get(1101) === 14, 'Standardwerte des Simulators zählen nicht als „voll ausgebaut“, eingestellte Spieler schon');
}
// ---------------------------------------------------------------- 7. Das neue Bestteam hat vier Aufstellungen mit 18 Karten: Kopien abgeben darf, wen dort eine andere deiner Karten so gut wie ersetzt
if ((D.cc.neu || {}).gl) {
  const tag = NOW.toISOString(), da = new Map(D.rel.chars.map(x => [x[0], x[1]])), alle = Object.keys(D.cards).map(Number).filter(id => !da.has(id) || da.get(id) && da.get(id) <= tag), T = Object.values(D.cc.neu.gl.tabs), nm = id => D.cards[id][0];
  const im = [...new Set(T.flatMap(t => [...t.s, ...t.e, t.li, ...t.bank]))], kostet = id => T.reduce((a, t) => a + (t.ohne[id] || [[0, 0]])[0][1] / T.length, 0), peak = new Set(D.peak.def.concat(D.peak.atk).flatMap(t => [...t.s, ...(t.e || []), ...(t.bench || []), t.li]));
  // sources zeigt nur die acht am weitesten ausgebauten Karten: die geprüften sind hier voll ausgebaut, die übrigen nicht ganz
  const plan = voll => S.plan(D, { reg: 'gl', O: new Set(alle), sk: new Map(alle.map(id => [id, id === KORAI ? 4 : voll.includes(id) ? 14 : 8])), res: { diamonds: 0, spTickets: 0, pity: 0 }, perDay: 0, now: NOW }), quelle = r => r.swap.sources.map(x => x.id || x);
  const fest = im.filter(id => kostet(id) >= S.MIN_GAIN), frei = im.filter(id => kostet(id) < S.MIN_GAIN && !peak.has(id)), r = plan(fest), Q = quelle(r), F = quelle(plan(frei));
  ok(r.cc.now.r.neu && fest.length > 8 && !Q.some(id => fest.includes(id)) && !r.swap.cc.some(x => fest.includes(x.from)), `alle Karten im Konto: keine der ${fest.length} Karten, ohne die das neue Bestteam mindestens 1 % verliert, soll Kopien abgeben${Q.some(id => fest.includes(id)) ? ' – ' + Q.filter(id => fest.includes(id)).map(nm) : ''}`);
  ok(frei.length > 0 && frei.length <= 8 && frei.every(id => F.includes(id) || !D.swap[D.cards[id][1]] || !D.swap[D.cards[id][1]].includes(id)), `wen eine andere Karte dort so gut wie ersetzt, der darf (${frei.map(nm).join(', ')})`);
}
console.log(bad ? `\n${bad} Fehler` : '\nAlles ok'); process.exit(bad ? 1 : 0);
