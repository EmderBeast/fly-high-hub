#!/usr/bin/env node
// Baut reso/data.js und reso/text.js für die Seite "Resonance" (#cc/resonance, #peak/resonance) aus den Messungen von
// cc.cjs und peak.cjs (22.12.2026).
//   node tools/reso/build.cjs <ordner mit cc_*.jsonl und peak_*.jsonl> [hub-root]
// Regeln der Einstufung (eine Stelle, die Seite liest sie aus RESO.rule):
//   Gewinn einer Stufe = Wert mit Stufe n minus Wert mit Stufe n-1. Drei Klassen, dieselben Wörter wie die Resonanz-Skala der
//   Team-Videos: 2 = "Must", 1 = "Worth it", 0 = "Can wait".
//   Peak (wie im Video): Mittel aus Angriff und Abwehr in Punkten Siegquote, ab 2,5 Must, ab 1,2 Worth it, darunter Rauschen.
//   CC: %-Punkte des Scores mit max Skills, ab 5 Must, ab 1,5 (und über 2 Standardfehlern) Worth it.
//   "Reicht ab" = erste Stufe, mit der das eigene Bestteam mindestens 95 % seines Scores mit max Skills macht
//   (Peak: im Mittel höchstens 2,5 Punkte Siegquote unter max).
'use strict';
const fs = require('fs'), path = require('path');
const dir = process.argv[2], ROOT = path.resolve(process.argv[3] || path.join(__dirname, '..', '..'));
if (!dir) { console.error('node tools/reso/build.cjs <messordner> [hub-root]'); process.exit(2); }
process.env.HUB = ROOT;
const L = require('./lib.cjs'), C = L.loadCC(), {SK} = L;
const RULE = {cc: {must: 5, worth: 1.5, enough: 95}, peak: {must: 2.5, worth: 1.2, enough: 2.5}};
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
const lines = re => fs.readdirSync(dir).filter(f => re.test(f)).sort().flatMap(f => fs.readFileSync(path.join(dir, f), 'utf8').split('\n').filter(l => l.trim()).map(l => JSON.parse(l)));
// Karten: Name, Version, Kopfbild aus pot/data.js (dort schon aus der CC-Seite gelesen)
const sand = {}; new Function('window', fs.readFileSync(path.join(ROOT, 'pot', 'data.js'), 'utf8'))(sand);
const potC = {}; for (const c of sand.POTP.chars) potC[c.id] = c;
const tierOf = v => (C.TIER2.cut.find(x => v >= x[1]) || ['F'])[0];
const cls = (g, se) => g >= RULE.cc.must ? 2 : g >= RULE.cc.worth && g > 2 * se ? 1 : 0;
const chars = {}, need = id => { if (chars[id]) return; const c = C.D.charById[id], p = potC[id] || {}, m = /^(.*?)\s*\(([^()]+)\)\s*$/.exec(c.name);
  chars[id] = {n: m ? m[1] : c.name, v: m ? m[2] : '', pos: c.pos, rar: c.rarity, sch: c.school, img: p.img || '', gl: !!C.HFH.isGlobal(id)}; };

// ---------------------------------------------------------------- CC
const cc = {};
for (const reg of ['gl', 'jp']) {
  const rows = lines(new RegExp(`^cc_${reg}_\\d+\\.jsonl$`)).filter(x => !x.err), T2 = Object.fromEntries(C.TIER2[reg].map(x => [x.id, x]));
  const out = [];
  for (const x of rows) {
    const t = T2[x.id]; if (!t) continue; need(x.id);
    const smax = x.lv[x.lv.length - 1].st.score || 1;
    const lv = x.lv.map((l, i) => {
      // Wert in % des besten Teams: je Gegner der Tierlisten-Wert mal Anteil am eigenen Maximum, dann Mittel (wie die Tierliste)
      const v = x.sps.reduce((a, sp) => a + t.per[sp][0] * l.per[sp] / 100, 0) / x.sps.length;
      return {R: l.R, sk: SK.map(k => l.skill[k] == null ? '-' : l.skill[k]).join(''), p: i === x.lv.length - 1 ? 100 : l.v, se: l.se, v: r1(v), t: t.t === 'L' ? 'L' : tierOf(v),
        o: r1(100 * l.st.own / smax), m: r1(100 * l.st.mates / smax), cr: l.st.touch ? Math.round(100 * l.st.crit / l.st.touch) : 0, u: r1(l.st.ult), tc: r1(l.st.touch), top: l.st.top.slice(0, 4).map(([id, v]) => [id, r1(100 * v / smax)])};
    });
    // egal = jede Stufe liegt nach der Endmessung weniger als 1 % neben max (auch wenn die Vorprüfung mit weniger Matches mehr sah)
    x.flat = x.flat || lv.every(l => Math.abs(l.p - 100) < 1);
    lv.forEach((l, i) => { if (i) { l.g = r1(l.p - lv[i - 1].p); l.c = x.flat ? 0 : cls(l.g, Math.hypot(l.se, lv[i - 1].se)); } });
    const en = x.flat ? 0 : lv.findIndex(l => l.p >= RULE.cc.enough);
    // Reihenfolge der Skills: je Schritt der beste Skill und ob der Abstand zum zweitbesten über dem Rauschen liegt
    const seG = (lv.reduce((a, l) => Math.max(a, l.se), 0) || 0.5) * Math.sqrt(x.n / x.ng);
    const ord = x.order.map((k, i) => { const c = x.cand[i]; return c && c.length > 1 && c[0][1] - c[1][1] >= Math.max(0.5, 2 * seG) ? [k, r1(c[0][1] - c[1][1])] : [k]; });
    out.push({id: x.id, t: t.t, v: t.v, role: t.role, flat: x.flat ? 1 : 0, n: x.n * x.sps.length, en: x.flat ? 1 : lv[en < 0 ? lv.length - 1 : en].R, ord, lv});
  }
  // Rang je Stufe: alle Karten der Region auf derselben Stufe nebeneinander (Liberos unter sich)
  for (const grp of [out.filter(x => x.t !== 'L'), out.filter(x => x.t === 'L')]) for (let i = 0; i < 6; i++) {
    const s = grp.filter(x => x.lv[i]).sort((a, b) => b.lv[i].v - a.lv[i].v); s.forEach((x, k) => { x.lv[i].rk = k + 1; x.lv[i].of = s.length; });
  }
  cc[reg] = out;
}
// ---------------------------------------------------------------- Peak
const peakRows = lines(/^peak_\d+\.jsonl$/).filter(x => !x.err), peak = [];
for (const x of peakRows) {
  if (x.none) continue; need(x.id);
  const sides = {};
  for (const s of ['a', 'd']) { const q = x.sides[s]; if (!q) continue;
    const lv = q.lv.map(l => ({R: l.R, sk: SK.map(k => l.skill[k] == null ? '-' : l.skill[k]).join(''), w: l.win, dw: l.dw, se: l.dwSe, pd: l.pd}));
    lv.forEach((l, i) => { if (i) l.g = r1(l.w - lv[i - 1].w); });
    for (const id of [...q.start, q.li, ...q.bench].filter(Boolean)) need(id);
    sides[s] = {rank: q.rank, of: q.of, n: q.n, start: q.start, li: q.li, bench: q.bench, lv}; }
  // je Stufe das Mittel beider Seiten (hat die Karte nur ein Team, zählt diese Seite)
  const S = Object.values(sides), nl = S[0].lv.length, mean = f => r1(S.reduce((a, q) => a + f(q), 0) / S.length);
  const lv = Array.from({length: nl}, (_, i) => { const o = {R: S[0].lv[i].R, sk: S[0].lv[i].sk, dw: mean(q => q.lv[i].dw)}; if (i) { o.g = mean(q => q.lv[i].g); o.c = o.g >= RULE.peak.must ? 2 : o.g >= RULE.peak.worth ? 1 : 0; } return o; });
  const en = lv.findIndex(l => l.dw >= -RULE.peak.enough);
  peak.push({id: x.id, gl: x.gl ? 1 : 0, en: lv[en < 0 ? nl - 1 : en].R, flat: lv[0].dw > -RULE.peak.worth ? 1 : 0, lv, sides});
}
const peakNone = peakRows.filter(x => x.none).map(x => x.id);

// ---------------------------------------------------------------- Texte: Skills und Resonanz-Effekte (Global, JP nur wo andere Zahlen)
const J = C.HFH.regionData(C.D, null, Object.assign(C.HFH.defaultCC(), {region: 'jp'})), txt = {gl: {}, jp: {}};
const ids = new Set([...cc.gl, ...cc.jp, ...peak].map(x => x.id));
for (const id of ids) {
  const g = C.D.charById[id], j = J.charById[id] || g, o = {}, oj = {};
  for (const k of [...SK, 'R2', 'R4']) { const s = g.skills[k]; if (!s) continue; o[k] = {n: s.name || '', d: s.desc, p: s.params};
    const sj = j.skills[k]; if (sj && JSON.stringify(sj.params) !== JSON.stringify(s.params)) oj[k] = sj.params; }
  txt.gl[id] = o; if (Object.keys(oj).length) txt.jp[id] = oj;
}
const resPct = {}; for (const r of ['SP', 'UR', 'SSR', 'SR']) resPct[r] = C.HFH.resPct(r);
const today = new Date(), date = `${String(today.getDate()).padStart(2, '0')}.${String(today.getMonth() + 1).padStart(2, '0')}.${today.getFullYear()}`;
const data = {date, ver: C.HFH.VERSION, rule: RULE, cut: C.TIER2.cut, tierDate: C.TIER2.date, resPct, chars, cc, peak, peakNone};
fs.mkdirSync(path.join(ROOT, 'reso'), {recursive: true});
fs.writeFileSync(path.join(ROOT, 'reso', 'data.js'), `// Erzeugt von tools/reso/build.cjs aus den Messungen von tools/reso/cc.cjs und peak.cjs (Simulator ${data.ver}, ${date}). Nicht von Hand ändern.\nwindow.RESO = ${JSON.stringify(data)};\n`);
fs.writeFileSync(path.join(ROOT, 'reso', 'text.js'), `// Erzeugt von tools/reso/build.cjs: Skill- und Resonanz-Texte der Karten (Global, JP nur abweichende Zahlen). Nicht von Hand ändern.\nwindow.RESO_TXT = ${JSON.stringify(txt)};\n`);
console.log(`reso/data.js: CC Global ${cc.gl.length}, JP ${cc.jp.length}, Peak ${peak.length} (ohne eigenes Peak-Team: ${peakNone.length}) · ${fs.statSync(path.join(ROOT, 'reso', 'data.js')).size} Bytes, text.js ${fs.statSync(path.join(ROOT, 'reso', 'text.js')).size} Bytes`);
