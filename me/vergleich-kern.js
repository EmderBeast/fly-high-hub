/* Fly High Hub – Rechenkern für „Zwei Karten vergleichen“ (#me/compare, 23.12.2026).
   Die häufigste Frage im Discord: „Oikawa oder Kageyama – wen ziehe ich, wen baue ich auf?“
   Hier steht nur, WAS stimmt (Zahl + Grund als Daten). Die Sätze dazu baut me/vergleich.js, geprüft wird der Kern in tools/me/vergleich-test.cjs.

   Regeln (Emder): Club Contest und Peak immer getrennt. Eine Karte zählt mit ihrem EIGENEN Bestteam, nie per Tausch ins Meta-Team.
   Unterschiede innerhalb der Messgenauigkeit heißen „gleich gut“. Was nicht gemessen ist, wird so genannt und nicht geraten.
   Zwei Karten mit verschiedener Aufgabe (Libero und Angreifer, Zuspieler und Hauptangreifer) sind nicht besser oder schlechter: „wofür“.

   daten = { D: window.HFHME, R: window.RESO oder null, reg: 'gl' | 'jp', now: Zeit in ms }
     D.cc[reg]  = [id, Stufe, Wert, Beitrag, bester Boss, Start, Ende, Libero, Hauptangreifer, {r,p,q,b}, Bank (hilft nur von draußen)]
                  Wert    = Score des eigenen Bestteams in % des stärksten Teams (Mittel der vier Boss-Typen)
                  Beitrag = so viel davon ginge verloren, wenn auf seinem Platz eine N-Karte stünde (nicht: sein Anteil an den Punkten)
     D.peak     = gemessene Teams, starke und schwächere, sc = Siegquote; g 1 = Global, 0 = JP. Peak hat (noch) kein eigenes Bestteam je
                  Karte: es zählt das beste gemessene Team, das die Karte wirklich einsetzt.
     R          = Stärke je Resonanz-Stufe (reso/data.js). Fehlt es noch, kommt das Urteil ohne die Aussagen zu den Kopien. */
(function (root, make) {
  const api = make(typeof module === 'object' && module.exports ? require('../reso/lib.js') : root.HFHReso);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.HFHCompare = api;
})(typeof window !== 'undefined' ? window : globalThis, function (L) {
  'use strict';
  // Ab hier ist ein Unterschied echt: Tierliste ±0,5 % (1.000 Matches je Wert) -> 1 %. Resonanz-Stufen sind mit 100 Matches je Boss gemessen -> 2 %
  const EPS = { cc: 1, peak: 1, step: 2, boss: 2, add: 3 };
  const OPP = ['r', 'p', 'q', 'b'];
  const card = (D, id) => D.cards[id] || [String(id), '', '', '', ''];
  const pos = (D, id) => card(D, id)[2];
  const person = (D, id) => card(D, id)[0].split(' ')[0];   // „Hinata Jazz“ und „Hinata Sakura“ sind derselbe Spieler: nur einer darf ins Team
  const rel = (a, b) => 100 * (a / b - 1);
  const apart = (a, b) => rel(Math.max(a, b), Math.min(a, b));   // Abstand in %, egal in welcher Reihenfolge die Karten stehen
  const time = s => new Date(s.length <= 10 ? s + 'T06:00Z' : s + 'Z').getTime();   // wie fmtDate/days in app.js: Datum allein = 06:00 UTC, dann starten die Banner

  // ---------------------------------------------------------------- Ist die Karte in Global schon da? Sonst: geplant (plan) oder aus JP geschätzt (est)
  // jpOut = in JP schon da (manche Karten sind aus den Spieldateien gemessen, bevor ihr Banner startet); next = nächster (oder laufender) Banner in der gewählten Region
  function release(id, { D, reg, now }) {
    const c = (D.rel.chars || []).find(x => x[0] === id) || [], ban = (D.rel.gl || []).filter(b => b[4].includes(id)).sort((x, y) => x[0] < y[0] ? -1 : 1);
    const gl = c[1] || (D.rel.glPlan || {})[id] || (ban[0] && ban[0][0]) || '';
    // Kein Global-Termin: dieselbe Schätzung wie in der JP-Vorschau (JP-Start + üblicher Abstand)
    const est = gl ? '' : ((D.rel.est || []).find(x => x[0] === id) || [])[1] || (c[2] ? new Date(time(c[2]) + (D.rel.lag || 300) * 864e5).toISOString().slice(0, 10) : '');
    const out = (D.cc.gl || []).some(x => x[0] === id) || (gl ? time(gl) <= now : !est);   // ohne jeden Termin = Grundkarte, die gab es zum Start
    return { out, date: gl || (out ? '' : est), how: gl ? 'plan' : out || !est ? '' : 'est', jp: c[2] || '', jpOut: !c[2] || time(c[2]) <= now, next: (reg === 'jp' ? (D.rel.jp || []).filter(b => b[4].includes(id)) : ban).find(b => time(b[1]) > now) || null };
  }

  // ---------------------------------------------------------------- Club Contest: was über eine Karte gemessen ist
  const row = (id, { D, reg }) => (D.cc[reg] || []).find(x => x[0] === id) || null;
  const inTeam = (f, id) => !!f && (f.s.includes(id) || f.e.includes(id) || f.li === id || f.bench.includes(id));
  // In wie vielen der vier stärksten Teams (eins je Boss-Typ) steht er auf dem Feld, von Anfang an oder eingewechselt?
  function strongest(id, { D, reg }) {
    const T = OPP.map(o => (D.cc.best || {})[`b_${reg === 'gl' ? 'g' : 'jp'}_${o}`]).filter(Boolean);
    return { of: T.length, n: T.filter(t => t.s.includes(id) || t.li === id || (t.subs || []).some(s => s.in === id)).length };
  }
  function cc(id, data) {
    const { D, R, reg } = data, x = row(id, data); if (!x) return null;
    const y = R && ((R.cc || {})[reg] || []).find(r => r.id === id) || null, max = y && y.lv[y.lv.length - 1];
    return { id, tier: x[1], v: x[2], add: x[3], best: x[4], s: x[5], e: x[6], li: x[7], main: x[8], per: x[9] || {}, bench: x[10] || [],
      job: pos(D, id) === 'Li' ? 'lib' : pos(D, id) === 'S' ? 'set' : x[8] === id ? 'main' : 'help',
      share: max ? max.o : null,   // Punkte, die er selbst macht, in % der Punkte seines Teams
      top: strongest(id, data),
      steps: y ? y.lv.map(l => ({ R: l.R, n: L.copies(l.sk), v: l.v })) : null, need: y ? { R: y.en, n: L.copies(y.lv.find(l => l.R === y.en).sk), flat: !!y.flat } : null };
  }
  // Gleiche Aufgabe = es geht um denselben Platz. Bei gleicher Position immer, sonst nur, wenn beide den Hauptangreifer unterstützen
  const sameJob = (D, a, b, fa, fb) => pos(D, a) === pos(D, b) || fa.job === fb.job;

  // Wer ist auf welcher Resonanz-Stufe vorn? Beide auf derselben Stufe, jeder in seinem Bestteam
  const ladder = (fa, fb) => !fa.steps || !fb.steps ? null : fa.steps.map((l, i) => { const m = fb.steps[i]; return { R: l.R, n: l.n, a: l.v, b: m.v, win: apart(l.v, m.v) < EPS.step ? null : l.v > m.v ? fa.id : fb.id }; });

  // Aufeinanderfolgende Stufen mit demselben Ergebnis: [{id: wer vorn liegt (null = gleich gut), from, to, at: Werte der ersten Stufe}]
  const runs = st => st.reduce((l, s) => { const q = l[l.length - 1]; if (q && q.id === s.win) q.to = s.R; else l.push(Object.assign({ id: s.win, from: s.R, to: s.R }, s.win ? { at: { a: s.a, b: s.b } } : {})); return l; }, []);

  // Warum fehlt die Messung? low = R/N werden im CC nicht gemessen, soon = noch nicht in Global, new = in Global da, aber dort noch nicht gemessen
  function missing(id, data) {
    const r = release(id, data);
    if (data.reg === 'gl' && !r.out) return { id, why: 'soon', date: r.date, how: r.how };
    return { id, why: ['R', 'N'].includes(card(data.D, id)[1]) ? 'low' : data.reg === 'gl' && !row(id, data) && row(id, { D: data.D, reg: 'jp' }) ? 'new' : 'no' };
  }

  function verdictCC(a, b, data) {
    const { D } = data, fa = cc(a, data), fb = cc(b, data), out = { a: fa, b: fb };
    if (a === b) return Object.assign(out, { kind: 'same' });
    if (!fa || !fb) {
      const jp = data.reg === 'gl' && row(a, { D, reg: 'jp' }) && row(b, { D, reg: 'jp' }) ? verdictCC(a, b, Object.assign({}, data, { reg: 'jp' })) : null;
      return Object.assign(out, { kind: 'none', miss: [fa ? null : missing(a, data), fb ? null : missing(b, data)].filter(Boolean), jp });
    }
    const d = apart(fa.v, fb.v), W = d < EPS.cc ? null : fa.v > fb.v ? fa : fb, X = W === fa ? fb : fa, same = sameJob(D, a, b, fa, fb);
    Object.assign(out, { kind: !same ? 'role' : W ? 'better' : 'equal', win: W ? W.id : null, pct: d, why: [], but: [] });

    // ---- Gründe, der stärkste zuerst
    if (same) {
      if (W && W.job === 'main' && X.job !== 'main') out.why.push({ k: 'main', id: W.id, share: W.share });
      const twin = W && person(D, a) !== person(D, b) && twinOf(X, data); if (twin) out.why.push({ k: 'twin', id: X.id, by: twin });
      // So viel macht jeder in seinem Team aus: der Wert mit ihm und mit einer N-Karte auf seinem Platz
      const hi = fa.add >= fb.add ? fa : fb, lo = hi === fa ? fb : fa;
      if (hi.add - lo.add >= EPS.add && (!W || W === hi)) out.why.push({ k: 'add', id: hi.id, other: lo.id, hi: [hi.v, hi.v - hi.add], lo: [lo.v, lo.v - lo.add] });
      if (Math.abs(fa.top.n - fb.top.n) >= 2 && (!W || (fa.top.n > fb.top.n) === (W === fa))) out.why.push({ k: 'top', id: (fa.top.n > fb.top.n ? fa : fb).id, n: Math.max(fa.top.n, fb.top.n), other: Math.min(fa.top.n, fb.top.n), of: fa.top.of });
      // Wer selbst nichts ausmacht, ist austauschbar: sein Team ist auch ohne ihn so stark
      const idle = [fa, fb].filter(f => f.add < 1 && (!W || f === W)); if (idle.length) out.why.push({ k: 'idle', ids: idle.map(f => f.id) });
      // Sonst kein Grund greifbar: wenigstens sagen, gegen welchen Boss-Typ der Vorsprung entsteht
      if (W && !out.why.length) { const o = OPP.filter(k => W.per[k] != null && X.per[k] != null).sort((p, q) => rel(W.per[q], X.per[q]) - rel(W.per[p], X.per[p]))[0]; if (o && rel(W.per[o], X.per[o]) >= EPS.boss) out.why.push({ k: 'lead', id: W.id, opp: o, at: [W.per[o], X.per[o]] }); }
    }

    // ---- Einschränkungen: Kopien, Boss-Typen, derselbe Spieler, beide zusammen
    const st = out.steps = ladder(fa, fb);
    if (st && same) {
      // from = die Stufe, ab der er messbar vorn liegt, NACHDEM der andere zuletzt vorn war (nicht schon bei Gleichstand); runs = was auf den Stufen davor gilt.
      // Holt er den Vorsprung auf keiner Stufe messbar, bleibt nur die Aussage, bis wohin der andere besser ist (low)
      const other = st.filter(s => s.win && (!W || s.win !== W.id)), last = other[other.length - 1], from = W && last && st.slice(st.indexOf(last) + 1).find(s => s.win === W.id);
      const low = () => { const r = runs(st).find(q => q.id && (!W || q.id !== W.id)); return { k: 'low', id: r.id, upTo: r.to, at: st.find(s => s.R === r.from) }; };
      if (from) out.but.push({ k: 'from', id: W.id, R: from.R, n: from.n, other: X.id, runs: runs(st.slice(0, st.indexOf(from))) });
      else if (last) out.but.push(low());
      else if (W) { const first = st.find(s => s.win); if (first === st[0] && st.every(s => s.win)) out.why.push({ k: 'always', at: st[0] }); else if (first && first !== st[0]) out.but.push({ k: 'even', id: W.id, R: first.R, n: first.n, upTo: st[st.indexOf(first) - 1].R }); }
    }
    if (same) {
      const ahead = (p, q) => OPP.filter(o => p.per[o] != null && q.per[o] != null && rel(p.per[o], q.per[o]) >= EPS.boss);
      if (W) { const o = ahead(X, W); if (o.length) out.but.push({ k: 'boss', id: X.id, opp: o, at: o.map(k => [X.per[k], W.per[k]]) }); }
      else { const oa = ahead(fa, fb), ob = ahead(fb, fa); if (oa.length || ob.length) out.but.push({ k: 'bosses', a: oa, b: ob }); }
    }
    if (person(D, a) === person(D, b)) out.but.push({ k: 'person' });
    else { const T = [fa, fb].filter(f => inTeam(f, a) && inTeam(f, b)); if (T.length) out.but.push({ k: 'both', team: T[0].id, all: T.length > 1 }); }   // all: jeder steht auch im Bestteam des anderen
    return out;
  }
  // Schwache Version eines starken Spielers: neben ihm darf sie nicht spielen, also fehlt ihrem Team der Starke (Beispiel: Korai UR neben Korai WS)
  function twinOf(f, data) {
    const { D, reg } = data, me = person(D, f.id);
    const T = (D.cc[reg] || []).filter(x => x[0] !== f.id && person(D, x[0]) === me && x[2] - f.v >= 10 && strongest(x[0], data).n > 0).sort((p, q) => q[2] - p[2])[0];
    return T ? T[0] : 0;
  }

  // ---------------------------------------------------------------- Peak: bestes gemessenes Team, in dem die Karte steht
  // Auf dem Feld = Libero, Starter oder eingewechselt (wer nur auf der Bank sitzt, zählt nicht). early = Starter, der nach Ballwechsel 1-2 wieder
  // rausgeht: er gehört zum Team, spielt aber kaum (dieselbe Grenze wie tools/reso/peak.cjs, dort bekommen solche Karten keine Resonanz-Messung)
  const fields = (t, id) => t.li === id || t.s.includes(id) || (t.subs || []).some(x => x.in === id);
  const early = (t, id) => t.li !== id && t.s.includes(id) && (t.subs || []).some(x => x.out === id && +x.r <= 2) && !(t.subs || []).some(x => x.in === id);
  const pool = (k, { D, reg }) => ((D.peak || {})[k] || []).filter(t => t.g === (reg === 'gl' ? 1 : 0)).sort((x, y) => y.sc - x.sc);
  function peak(id, data) {
    const side = k => { const P = pool(k, data), my = P.filter(t => fields(t, id)); return { of: P.length, n: my.length, sc: my.length ? my[0].sc : null, team: my[0] || null, early: my.length > 0 && my.every(t => early(t, id)) }; };
    // Die Stufen sind in EINEM Meta-Team gemessen, bei Global-Karten in einem aus Global. In der anderen Region spielt die Karte oft eine andere Rolle -> dort nicht verwenden
    const y = data.R && (data.R.peak || []).find(r => r.id === id && !!r.gl === (data.reg === 'gl')) || null;
    return { id, def: side('def'), atk: side('atk'), steps: y ? y.lv.map(l => ({ R: l.R, n: L.copies(l.sk), dw: l.dw })) : null,
      need: y ? { R: y.en, n: L.copies(y.lv.find(l => l.R === y.en).sk), flat: !!y.flat, loss: -y.lv[0].dw } : null };
  }
  const SIDES = ['def', 'atk'];
  const group = p => p === 'Li' ? 'lib' : p === 'S' ? 'set' : 'att';

  function verdictPeak(a, b, data) {
    const { D } = data, fa = peak(a, data), fb = peak(b, data), has = f => SIDES.some(k => f[k].sc != null), out = { a: fa, b: fb, teams: fa.def.of + fa.atk.of };
    if (a === b) return Object.assign(out, { kind: 'same' });
    // Noch nicht in Global oder dort noch nicht gemessen (der Simulator nimmt für CC und Peak dieselben Global-Karten): dass er in keinem Team steht, heißt dann nichts
    const miss = [fa, fb].filter(f => !has(f)).map(f => missing(f.id, data)).filter(m => m.why === 'soon' || m.why === 'new');
    if (miss.length || (!has(fa) && !has(fb))) {
      const J = miss.length ? verdictPeak(a, b, Object.assign({}, data, { reg: 'jp' })) : null;
      return Object.assign(out, { kind: 'none', miss: miss.length ? miss : [{ id: a, why: 'no' }, { id: b, why: 'no' }], jp: J && J.kind !== 'none' ? J : null });
    }
    if (!has(fa) || !has(fb)) { const W = has(fa) ? fa : fb, X = W === fa ? fb : fa; return Object.assign(out, { kind: 'only', win: W.id, other: X.id, role: group(pos(D, a)) !== group(pos(D, b)), why: needs([W]), but: late(X.id, data) }); }

    // je Seite: Unterschied in Punkten Siegquote; null = nur einer von beiden wird dort eingesetzt
    const diff = out.diff = {}; SIDES.forEach(k => { diff[k] = fa[k].sc != null && fb[k].sc != null ? fa[k].sc - fb[k].sc : null; });
    const both = SIDES.filter(k => diff[k] != null), real = both.filter(k => Math.abs(diff[k]) >= EPS.peak), plus = real.filter(k => diff[k] > 0);
    const together = SIDES.map(k => pool(k, data).filter(t => fields(t, a) && fields(t, b)));
    Object.assign(out, { why: [], but: [], together: together[0].length + together[1].length });
    out.only = SIDES.flatMap(k => diff[k] == null && (fa[k].sc != null || fb[k].sc != null) ? [{ side: k, id: fa[k].sc != null ? a : b }] : []);
    // Wer ist auf dieser Seite der Richtige: der mit dem besseren Team, oder der einzige, der dort überhaupt eingesetzt wird
    const pick = k => (out.only.find(o => o.side === k) || { id: diff[k] > 0 ? a : b }).id;
    // „Besser in Peak“ heißt es nur, wenn der andere nicht auf der zweiten Seite allein eingesetzt wird: sonst hängt es an der Seite
    if (group(pos(D, a)) !== group(pos(D, b))) out.kind = 'role';
    else if (!both.length || (plus.length && plus.length < real.length) || (real.length && out.only.some(o => o.id !== (plus.length ? a : b)))) { out.kind = 'split'; out.def = pick('def'); out.atk = pick('atk'); }
    else if (!real.length) out.kind = 'equal';   // out.only sagt dann, wer die andere Seite allein hat
    else { out.kind = 'better'; out.win = plus.length ? a : b; out.sides = real; out.pts = Math.abs(real.reduce((s, k) => s + diff[k], 0) / real.length); }

    const W = out.win === a ? fa : out.win === b ? fb : null, X = W === fa ? fb : fa, cnt = f => f.def.n + f.atk.n;
    if (W && cnt(W) >= 2 * cnt(X)) out.why.push({ k: 'count', id: W.id, n: cnt(W), other: cnt(X), of: out.teams });
    if (out.kind !== 'role') out.why.push(...needs(W ? [W] : [fa, fb]));
    // Wer dort, wo er zurückliegt, nur in EINEM gemessenen Team steht, hat vielleicht nur noch kein gutes bekommen
    const thin = SIDES.filter(k => real.includes(k)).map(k => ({ side: k, f: diff[k] > 0 ? fb : fa })).filter(q => q.f[q.side].n === 1), ids = [...new Set(thin.map(q => q.f.id))];
    if (out.kind === 'better' || out.kind === 'split') ids.forEach(id => out.but.push({ k: 'thin', id, sides: thin.filter(q => q.f.id === id).map(q => q.side) }));
    const brief = [fa, fb].filter(f => SIDES.every(k => f[k].sc == null || f[k].early)); if (brief.length) out.but.push({ k: 'early', ids: brief.map(f => f.id) });
    if (person(D, a) === person(D, b)) out.but.push({ k: 'person' });
    else if (out.together) out.but.push({ k: 'both', n: out.together, of: out.teams, best: SIDES.filter(k => fa[k].team && fa[k].team === fb[k].team) });
    return out;
  }
  // Erst nach der großen Team-Suche nach Global gekommen: er kann noch unterschätzt sein
  const late = (id, data) => { const r = release(id, data), at = (data.D.peak || {}).date || '9'; return data.reg === 'gl' && r.date.slice(0, 10) > at ? [{ k: 'late', id, date: r.date, at }] : []; };
  // Braucht er Kopien? Ohne sie verliert sein Team so viele Punkte Siegquote
  const needs = list => list.filter(f => f.need && !f.need.flat && f.need.R >= 3).map(f => ({ k: 'need', id: f.id, R: f.need.R, n: f.need.n, loss: f.need.loss }));

  function verdict(a, b, data) {
    a = +a; b = +b;
    return { a, b, reg: data.reg, same: a === b, person: person(data.D, a) === person(data.D, b), rel: { a: release(a, data), b: release(b, data) }, cc: verdictCC(a, b, data), peak: verdictPeak(a, b, data) };
  }

  // ---------------------------------------------------------------- Vorschläge: alles aus den Daten, damit nichts veraltet
  // Zuletzt im Gespräch: der jüngste SP-Banner der letzten Wochen (auch ein Rerun) oder der nächste, sonst das erste Erscheinen
  function seen(id, { D, reg, now }) {
    const c = (D.rel.chars || []).find(x => x[0] === id) || [], B = (D.rel[reg] || []).filter(b => b[2] === 'SP' && b[4].includes(id) && time(b[0]) <= now + 30 * 864e5).map(b => b[0]);
    return [reg === 'gl' ? c[1] || (D.rel.glPlan || {})[id] || '' : c[2] || '', ...B].sort().pop();
  }
  // Der stärkste andere mit derselben Position: gegen ihn fragt man sich „lohnt der Neue?“
  function rival(id, data) {
    const { D, reg } = data, L2 = (D.cc[reg] || []).filter(x => x[0] !== id && pos(D, x[0]) === pos(D, id)).sort((x, y) => Math.abs(y[2] - x[2]) >= EPS.cc ? y[2] - x[2] : y[3] - x[3]);
    if (L2.length) return L2[0][0];
    const any = Object.keys(D.cards).map(Number).find(x => x !== id && pos(D, x) === pos(D, id)); return any || (id === 5501 ? 5701 : 5501);
  }
  // Startvorschlag: laufende, dann nächste SP-Banner, soweit sie gemessen sind; am liebsten zwei mit derselben Aufgabe
  function start(data) {
    const { D, reg, now } = data, B = (D.rel[reg] || []).filter(b => b[2] === 'SP' && b[1] && time(b[1]) > now);
    const live = B.filter(b => time(b[0]) <= now).sort((x, y) => x[0] < y[0] ? 1 : -1), soon = B.filter(b => time(b[0]) > now).sort((x, y) => x[0] < y[0] ? -1 : 1);
    const ids = [...new Set(live.concat(soon).flatMap(b => b[4]))].filter(id => row(id, data));
    for (let j = 1; j < ids.length; j++) for (let i = 0; i < j; i++) if (sameJob(D, ids[i], ids[j], cc(ids[i], data), cc(ids[j], data))) return [ids[i], ids[j]];
    if (ids.length) return [ids[0], rival(ids[0], data)];
    const sp = (D.cc[reg] || []).filter(x => card(D, x[0])[1] === 'SP').map(x => x[0]).sort((x, y) => seen(x, data) < seen(y, data) ? 1 : -1);
    return sp.length > 1 ? [sp[0], rival(sp[0], data)] : [5501, 5902];
  }
  // Fertige Vergleiche: die Banner, je Position die zwei neuesten SP, dazu ein Spieler mit zwei SP-Versionen
  function chips(data, max = 6) {
    const { D, reg, now } = data, list = [], add = (x, y) => { if (x && y && x !== y && !list.some(p => p.includes(x) && p.includes(y))) list.push([x, y]); };
    const sp = (D.cc[reg] || []).map(x => x[0]).filter(id => card(D, id)[1] === 'SP' && seen(id, data) && time(seen(id, data)) <= now + 30 * 864e5).sort((x, y) => seen(x, data) < seen(y, data) ? 1 : -1);
    add(...start(data));
    ['S', 'WS', 'MB', 'OP', 'Li'].forEach(p => add(...sp.filter(id => pos(D, id) === p)));
    const two = sp.find(id => sp.some(x => x !== id && person(D, x) === person(D, id))); if (two) list.splice(3, 0, [two, sp.find(x => x !== two && person(D, x) === person(D, two))]);
    return list.filter((p, i) => list.findIndex(q => q.includes(p[0]) && q.includes(p[1])) === i).slice(0, max);
  }

  return { EPS, OPP, SIDES, apart, verdict, cc, peak, release, rival, start, chips, person };
});
