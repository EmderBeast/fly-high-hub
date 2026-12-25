/* „Team herunterladen“ auf der Peak-Seite (25.12.2026): was im Team-Bild anders ist als im Club Contest. Feld, Wechsel-Pfeile, Kästen, Fenster und das
 * Abfotografieren kommen aus cc/teamshot.js, damit alle Team-Bilder gleich aussehen. Dieses Skript läuft vor teamshot.js, beide im Teil „bild“
 * (tools/peak-schlank.py): er kommt mit dem ersten Tipp auf einen der beiden Knöpfe oder im Leerlauf.
 *
 * Statt des Scores steht die Gewinnchance. Das Team auf dem Feld spielt dafür gegen die stärksten Meta-Teams der anderen Seite, auf dem Server, der über der
 * Aufstellung gewählt ist: ein Angriff gegen Verteidigungen, eine Verteidigung gegen Angriffe, mit den Regeln des Spiels (ein Satz bis 5 Punkte). Im Bild
 * stehen immer der Durchschnitt, der leichteste und der schwerste Gegner, wie viele Matches es waren und wie genau der Durchschnitt damit ist.
 * Eine Verteidigung plant im Spiel keine Wechsel und spielt auf Auto, darum fehlen dort die Wechsel und „Choose Spiker“. Kommandozeile: tools/cc/teambild.cjs --peak. */
(function () {
'use strict';
const TOP = 8, EACH = 100;   // so viele Gegner, so viele Matches gegen jeden: höchstens ±10 Punkte je Gegner und ±3,5 im Durchschnitt, dafür ist das Bild auch am Handy schnell da
const NAME = {power: 'Power', quick: 'Quick', block: 'Block', receive: 'Receive'}, clone = x => JSON.parse(JSON.stringify(x));
const A = () => window.HFH.peakGearApi;
let K = null, last = null, set = {top: TOP, each: EACH};   // K: die Bausteine aus teamshot.js, last: das letzte Ergebnis mit dem Team, zu dem es gehört

const text = {
  de: {
    always: 'Gewinnchance im Durchschnitt, der leichteste und der schwerste Gegner sind immer im Bild.', quickTip: 'Aufstellung mit Wechsel-Pfeilen, Gewinnchance, Wechsel, Libero und Coach in die Zwischenablage kopieren',
    parts: {court: 'Aufstellung (Rating, Level/R, Bank)', arrows: 'Wechsel-Pfeile auf der Aufstellung', spec: 'Lineup Specialty und was sie kontert', subs: 'Wechsel-Liste', libero: 'Libero-Wechsel + Auto-Wechsel', attack: 'Choose Spiker und Block', field: 'Gewinnchance gegen jeden Gegner', coach: 'Coach', bonds: 'Bonds'},
    pts: (a, b) => `${a} : ${b} Punkte im Schnitt`, scoreA: 'Gewinnchance im Angriff', scoreD: 'Gewinnchance in der Verteidigung', avg: 'Durchschnitt', hi: 'Leichtester Gegner', lo: 'Schwerster Gegner',
    vsD: n => `gegen die ${n} stärksten Verteidigungen`, vsA: n => `gegen die ${n} stärksten Angriffe`, fieldD: 'Gegen die stärksten Verteidigungen', fieldA: 'Gegen die stärksten Angriffe', each: (n, x) => `Je ${n} Matches, auf höchstens ±${x} % genau`,
    also: 'Auch möglich', beats: 'Kontert', beatsT: p => `+${p} % auf alle Aktionen`, loses: 'Wird gekontert von', alsoT: 'Gespielt wird die Specialty, die den Gegner kontert',
    atk: 'Im Match', spiker: 'Choose Spiker', lead: 'Führt den Block', every: 'immer', auto1: 'Auto', site: 'Peak-Simulator'
  },
  en: {
    always: 'The average win chance, the easiest and the hardest opponent are always in the image.', quickTip: 'Copy lineup with sub arrows, win chance, subs, libero and coach to the clipboard',
    parts: {court: 'Lineup (rating, level/R, bench)', arrows: 'Sub arrows on the lineup', spec: 'Lineup specialty and what it counters', subs: 'Sub list', libero: 'Libero switch + auto switch', attack: 'Choose Spiker and block', field: 'Win chance against each opponent', coach: 'Coach', bonds: 'Bonds'},
    pts: (a, b) => `${a} : ${b} points on average`, scoreA: 'Win chance on attack', scoreD: 'Win chance on defense', avg: 'Average', hi: 'Easiest opponent', lo: 'Hardest opponent',
    vsD: n => `vs the ${n} strongest defenses`, vsA: n => `vs the ${n} strongest attacks`, fieldD: 'Against the strongest defenses', fieldA: 'Against the strongest attacks', each: (n, x) => `${n} matches each, accurate to ±${x}% or better`,
    also: 'Also possible', beats: 'Counters', beatsT: p => `+${p}% on all actions`, loses: 'Countered by', alsoT: 'The specialty that counters the opponent is played',
    atk: 'In the match', spiker: 'Choose Spiker', lead: 'Leads the block', every: 'always', auto1: 'Auto', site: 'Peak Simulator'
  }
};
const parts = ['court', 'arrows', 'spec', 'subs', 'libero', 'attack', 'field', 'coach', 'bonds'];
const quick = {court: true, arrows: true, spec: false, subs: true, libero: true, attack: false, field: false, coach: true, bonds: false};

// ---- das Team auf dem Feld und seine Gegner
const members = T => [...Object.values(T.slots || {}), T.libero, ...(T.bench || [])].filter(Boolean);
// Unter „Top Teams“ gehört jeder Reiter zu seinem Server, sonst gilt der Schalter über der Aufstellung
function now() {
  const a = A(), S = a.S, def = S.side === 'opp', T = S[S.side]; if (!T) return null;
  return {def, T: a.withCheer(def ? T : a.engineTeam(T)), name: a.nameTr((def ? S.oppName : S.mineName) || (def ? 'Gegner' : 'Dein Team')), pool: S.prof === 'best' ? S.best.pool : S.pool};
}
const keyOf = q => JSON.stringify([q.T, q.def, q.pool, set.top, set.each]);
const full = T => [1, 2, 3, 4, 5, 6].every(i => T.slots[i]);
function field(q) {
  const a = A();
  return a.onServer(q.pool, () => {
    const rk = a.ranking(), rules = Object.assign(a.rulesNow(), {target: 5, winBy: 1});
    return {rules, list: (q.def ? rk.atk : rk.def).slice(0, set.top).map(x => { const T = a.withCheer((q.def ? a.META.atk[x.i] : a.META.def[x.j]).team); return {T, spec: a.pvOf(T).specialty || null, n: 0, w: 0, us: 0, them: 0}; })};
  });
}
// in kleinen Schritten, damit die Seite bedienbar bleibt; tick(0 bis 1) meldet den Fortschritt
async function measure(q, tick) {
  const {rules, list} = field(q), D = window.HFH.DATA, all = list.length * set.each; let done = 0, t = performance.now();
  for (const o of list) while (o.n < set.each) {
    const r = new window.HFH.PvP(D, q.def ? o.T : q.T, q.def ? q.T : o.T, rules, 1000 + o.n).run();
    o.n++; done++; if (!!r.win !== q.def) o.w++; o.us += r.score[q.def ? 1 : 0]; o.them += r.score[q.def ? 0 : 1];
    if (performance.now() - t > 40) { if (tick) tick(done / all); await new Promise(k => setTimeout(k, 0)); t = performance.now(); }
  }
  const byP = list.slice().sort((x, y) => y.w - x.w), sum = k => list.reduce((s, o) => s + o[k], 0), w = sum('w');
  return {list, n: all, w, avg: w / all, us: sum('us') / all, them: sum('them') / all, best: byP[0], worst: byP[byP.length - 1]};
}
async function fresh(tick) {
  // ändert jemand währenddessen das Team, gehört das Ergebnis nicht mehr dazu: dann noch einmal
  for (let i = 0; i < 3; i++) {
    const q = now(), key = q && full(q.T) && keyOf(q); if (!key || last && last.key === key) return;
    last = Object.assign(await measure(q, tick), {key});
  }
}
function state() {
  const q = now(); if (!q) return {team: null, name: 'Team'};
  const R = last && last.key === keyOf(q) ? last : null, HFH = window.HFH, a = A(), T = q.T;
  members(T).forEach(p => { p.R = HFH.resFromSkills(a.ch(p.id), p.skill); });
  // die Specialty ohne Gegner: die mit den meisten Tags oder die fest gewählte; also = weitere, die das Team auch spielen kann
  const ls = HFH.lineupSpec(HFH.regionData(HFH.DATA, T, {region: q.pool === 'japan' ? 'jp' : null}), T, Object.assign(HFH.defaultCC(), {oppSpecialty: 'none'}));
  return {team: T, name: q.name, def: q.def, pool: q.pool, cc: {region: q.pool === 'japan' ? 'jp' : 'gl'}, result: R,
    spec: {best: ls.best, cnt: ls.cnt, also: T.specialty && T.specialty !== 'auto' ? [] : ls.active.filter(k => k !== ls.best)}};
}

// ---- was im Bild steht
const img = k => { const u = (window.HFH.SPEC_IMG || {})[k]; return u ? `<img src="${u}" alt="">` : ''; };
const pc = v => K.lang() === 'de' ? Math.round(v * 100) + ' %' : Math.round(v * 100) + '%';
const col = v => v >= .6 ? '#7ee787' : v >= .4 ? '#ffd166' : '#ff9a7a';
const heads = (T, sz) => [1, 2, 3, 4, 5, 6].map(i => T.slots[i]).concat(T.libero).filter(Boolean).map(p => K.face(p.id, sz)).join('');
const num = (v, d) => v.toLocaleString(K.LOC(), {minimumFractionDigits: d, maximumFractionDigits: d});
const css = `.tp-o{display:flex;align-items:center;gap:5px;margin-top:8px;min-height:38px}.tp-o img.i{width:26px;height:26px;margin-right:2px}.ts-s .tp-o span{display:inline-block;margin:0;letter-spacing:0}.tp-o>small{font-size:16px;color:#adadc0;font-weight:600}
.tp-r{display:flex;align-items:center;gap:10px;padding:6px 0;border-top:1px solid rgba(255,255,255,.06)}.tp-r:first-of-type{border-top:0}.tp-r>i{font-style:normal;width:20px;flex:none;color:#adadc0;font-weight:700;font-size:15px;text-align:right}
.tp-r>img{width:26px;height:26px;flex:none}.tp-r>.e{width:26px;flex:none}.tp-h{display:flex;gap:4px;flex:none}.tp-b{flex:1;min-width:30px;height:10px;border-radius:5px;background:#13131b;overflow:hidden}.tp-b u{display:block;height:100%;border-radius:5px;background:var(--c)}.tp-r>b{flex:none;width:58px;text-align:right;font-size:19px;color:var(--c)}`;
function score(st, l) {
  const R = st.result, G = window.HFHGenau, box = (sub, body) => `<section class="ts-sc"><div class="ts-sch"><h3>${K.esc(st.def ? l.scoreD : l.scoreA)}</h3><span>${sub}</span></div>${body}</section>`;
  if (!R) return box(K.esc(l.noScore), '');
  const pm = G ? ` (±${num(G.rate(R.w, R.n).pm, 1)}${K.lang() === 'de' ? ' ' : ''}%)` : '', t = (c, k, v, o) => `<div class="ts-s" style="--c:${c}"><span>${K.esc(k)}</span><b>${pc(v)}</b><div class="tp-o">${o}</div></div>`;
  const opp = o => (o.spec ? img(o.spec).replace('<img', '<img class="i"') : '') + heads(o.T, 38);
  return box([K.esc(l.games(R.n) + pm), K.esc((st.def ? l.vsA : l.vsD)(R.list.length)), K.esc(l.reg[st.cc.region])].join('<span>·</span>'),
    `<div class="ts-s3">${t('#ffd166', l.avg, R.avg, `<small>${K.esc(l.pts(num(R.us, 1), num(R.them, 1)))}</small>`)}${t('#7ee787', l.hi, R.best.w / R.best.n, opp(R.best))}${t('#ff9a7a', l.lo, R.worst.w / R.worst.n, opp(R.worst))}</div>`);
}
function spec(st, l) {
  const {best, cnt, also} = st.spec, C = window.HFH.COUNTERS, of = k => `${NAME[k]} ${cnt[k]}/${k === 'receive' ? 7 : 6}`, line = (k, ic, v) => `<div class="ts-spec"><span class="k">${K.esc(k)}</span>${ic}<b>${K.esc(v)}</b></div>`;
  if (!best) return K.card(l.spec, line(l.lineup, '', l.none0) + `<div class="ts-muted" style="margin-top:6px;font-size:15px">${K.esc(l.cntNone)}</div>`);
  const a = A(), pct = a.onServer(st.pool, () => a.pvOf(st.team, C[best])).counterPct, foe = Object.keys(C).find(k => C[k] === best);
  return K.card(l.spec, line(l.lineup, img(best), of(best)) + also.map(k => line(l.also, img(k), of(k))).join('') + line(l.beats, img(C[best]), `${NAME[C[best]]}: ${l.beatsT(pct)}`) + (foe ? line(l.loses, img(foe), NAME[foe]) : '')
    + (also.length ? `<div class="ts-muted" style="margin-top:6px;font-size:15px">${K.esc(l.alsoT)}</div>` : ''));
}
function attack(st, l) {
  const c = A().CHO, one = (k, id) => `<div class="ts-sub"><span class="ts-rl" style="width:150px;color:#adadc0">${K.esc(k)}</span>${id ? K.who(id, l.every) : `<b style="font-size:19px">${K.esc(l.auto1)}</b>`}</div>`;
  return st.def ? '' : K.card(l.atk, one(l.spiker, c.spiker(st.team)) + one(l.lead, c.leader(st.team)));
}
function rows(st, l) {
  const R = st.result, G = window.HFHGenau; if (!R) return '';
  const pm = G ? Math.max(...R.list.map(o => G.rate(o.w, o.n).pm)) : 0;
  return K.card(st.def ? l.fieldA : l.fieldD, R.list.map((o, i) => `<div class="tp-r" style="--c:${col(o.w / o.n)}"><i>${i + 1}</i>${o.spec ? img(o.spec) : '<span class="e"></span>'}<span class="tp-h">${heads(o.T, 38)}</span><span class="tp-b"><u style="width:${Math.round(o.w / o.n * 100)}%"></u></span><b>${pc(o.w / o.n)}</b></div>`).join('')
    + (pm ? `<div class="ts-muted" style="margin-top:8px;font-size:14px">${K.esc(l.each(K.fmt(R.list[0].n), num(pm, 0)))}</div>` : ''));
}
// der Kasten oben links auf dem Feld: das Rating bleibt, die Zeile „Gegner“ fällt weg, denn gerechnet wird gegen viele
function corner(c, st) {
  const w = c.querySelector('.bs-wh'), ln = c.querySelectorAll('.ls-line'), s = st.spec.best; if (w) w.innerHTML = A().wheelSvg(s ? [s] : [], null);
  if (ln[1]) ln[1].remove(); if (!ln[0]) return;
  ln[0].classList.toggle('none', !s); const ic = ln[0].querySelector('.ls-ic'); if (ic) ic.innerHTML = s ? img(s) : '';
}

window.HFH_SHOT_PEAK = {
  key: 'hfh-teamshot-opts-peak', file: 'HFH_Peak_Team_', text, parts, quick, css, state, fresh, score, corner,
  init(k) { K = k; }, here: () => document.querySelector('#court .bslot') ? A().S.side : null, lang: () => A().S.lang, say: t => A().toast(t),
  // Kommandozeile: mehr Gegner oder mehr Matches je Gegner
  field: o => { set = Object.assign({top: TOP, each: EACH}, o || {}); },
  cards: (st, l, o, bonds) => [['spec', o.spec && spec(st, l)], ['subs', o.subs && !st.def && K.partSubs(st.team, l)], ['libero', o.libero && K.partLibero(st.team, l)], ['attack', o.attack && attack(st, l)], ['field', o.field && rows(st, l)], ['coach', o.coach && K.partCoach(st.team, l)], ['bonds', bonds]],
  // für den Kurzlink: das Team ohne das, was die Seite selbst wieder dazutut
  pack(st) { const T = clone(st.team); delete T.cheer; members(T).forEach(p => { delete p.R; }); T.side = st.def ? 'opp' : 'mine'; return T; }
};
})();
