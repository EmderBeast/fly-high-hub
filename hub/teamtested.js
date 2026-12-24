/* "Im Spiel getestet?" je Team (24.12.2026, Emders Auftrag: "in die best teams immer dazu schreiben was schon getestet ist und was
 * nicht … zb der bond zählt noch wenn er gesubbed wird oder der skill und ob das schon getestet wurde").
 *
 * Aus einem Team (slots, libero, bench, subs wie die Bestteams der CC-Seite und PEAK_META.atk/def[].team) werden die Schlüssel der
 * Testliste (client/tests/list.json): c<Karte>:S1-S4, R2/R4 (nur wenn die Skill-Stufen die Resonanz erreichen), m<Memory> der
 * Spieler, die aufs Feld kommen, b<Bond>, dazu was am Wechsel hängt: ":out" (Karte wird laut Plan ausgewechselt), ":lib" (der
 * Libero nimmt ihren Platz), ":bench" (Karte sitzt das ganze Match auf der Bank). Der Stand je Schlüssel kommt aus denselben Quellen
 * wie die Testseite und die Wiki-Seite "Herkunft": Gesamtstand des Prüfers (wiki/lib/herkunft-checks.js, neuer vom Dienst
 * /api/client/tests?checks=1) und Zählung der Matches (list.json base + /api/client/tests?server=…). Nichts davon wird hier von Hand
 * gepflegt: ein neues Team, ein neuer Beleg oder eine neue Abweichung erscheinen von selbst.
 *
 * Stufen (st): ok = durch einen geprüften Mitschnitt belegt · diff = belegt, aber der Simulator rechnet anders · seen = im Match
 * gesehen, noch nicht ganz belegt · open = Test steht auf der Liste, kein Beleg · none = kein Test auf der Liste (auch nicht belegt).
 *
 * Browser: HFH.teamTestedHtml(team, {lang, mode: 'cc'|'peak', srv: 'gl'|'jp', why}) -> HTML (füllt sich, sobald die Daten da sind).
 * why = Zeilen von BEST_WHY oder eine Funktion, die sie erst beim Aufklappen holt (-> Promise; die CC-Seite lädt diese Texte nach).
 * Node:    require('hub/teamtested.js').report(team, ctx), siehe tools/teams/tested.cjs (schreibt teams/tested.json).
 */
(function (root, make) {
  const api = make(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root && root.document) api.mount(root);
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this), function (root) {
'use strict';
const PARTS = ['S1', 'S2', 'S3', 'S4', 'R2', 'R4'];
const ORDER = ['diff', 'open', 'none', 'seen', 'ok'];
const get = (m, id) => !m ? null : typeof m.get === 'function' ? m.get(+id) || m.get(String(id)) : m[id];
const today = () => new Date().toISOString().slice(0, 10);
// Skill-Namen stehen in den Spieldaten in Großbuchstaben
const nice = s => /[a-z]/.test(s) ? s : String(s).toLowerCase().replace(/(^|[\s\-\[("'])([a-zà-ÿ])/g, (m, a, b) => a + b.toUpperCase());

// ---------------------------------------------------------------- wer steht wann auf dem Feld
function squad(team, D, H) {
  const ch = id => get(D.charById, id) || (D.characters || []).find(c => +c.id === +id) || null;
  const starters = [1, 2, 3, 4, 5, 6].map(i => team.slots && team.slots[i]).filter(p => p && p.id);
  const bench = (team.bench || []).filter(p => p && p.id);
  const cfg = new Map([...starters, ...bench, ...(team.libero && team.libero.id ? [team.libero] : [])].map(p => [+p.id, p]));
  const subs = (team.subs || []).filter(s => s && s.out && s.in && cfg.has(+s.in)).map(s => ({after: +s.afterRally || 1, out: +s.out, in: +s.in}));
  // Zeitraum auf dem Feld in Ballwechseln: [von, bis), Startspieler ab 0
  const span = new Map(starters.map(p => [+p.id, [0, Infinity]]));
  for (const s of subs.slice().sort((a, b) => a.after - b.after)) {
    if (!span.has(s.out) || span.get(s.out)[1] !== Infinity) continue;   // wer nicht steht, kann nicht gehen
    span.get(s.out)[1] = s.after; span.set(s.in, [s.after, Infinity]);
  }
  const used = subs.filter(s => span.has(s.in) && span.get(s.in)[0] === s.after && span.has(s.out) && span.get(s.out)[1] === s.after);
  const court = [...span.keys()];
  // der Libero spielt nur, wenn jemand auf dem Feld die Position hat, für die er kommt
  const role = team.liberoFor, lib = team.libero && team.libero.id ? +team.libero.id : 0;
  const libFor = lib && role && role !== 'off' ? court.filter(id => ch(id) && ch(id).pos === role) : [];
  const res = p => { const c = ch(p.id); if (!c) return 0;
    if (H && H.resFromSkills) return H.resFromSkills(c, p.skill || {});
    const n = ['S1', 'S2', 'S3', 'S4'].reduce((a, k) => a + (c.skills && c.skills[k] ? +((p.skill || {})[k]) || 1 : 0), 0); return [4, 6, 8, 10, 12, 14].filter(t => n >= t).length; };
  return {ch, cfg, starters: starters.map(p => +p.id), bench: bench.map(p => +p.id), subs: used, span, court, lib, libOn: libFor.length > 0, libFor, res};
}

// ---------------------------------------------------------------- Team -> Zeilen
// ctx: {D, HFH, list: {by: Map, need}, mode: 'cc'|'peak'}
function rows(team, ctx) {
  const D = ctx.D, H = ctx.HFH || {}, by = ctx.list.by, peak = ctx.mode === 'peak';
  const q = squad(team, D, H), out = [];
  const short = id => { const c = q.ch(id); return c ? (H.shortName ? H.shortName(c.name) : c.name) : String(id); };
  const subOut = new Map(q.subs.map(s => [s.out, s])), subIn = new Map(q.subs.map(s => [s.in, s]));
  const title = (c, part) => part[0] === 'S' ? nice((c.skills[part] || {}).name || part) : 'Resonance ' + part.slice(1);
  const players = [...q.starters.map(id => [id, 'start']), ...(q.lib && q.libOn ? [[q.lib, 'libero']] : []), ...q.subs.map(s => [s.in, 'in']),
    ...[...q.bench, ...(q.lib && !q.libOn ? [q.lib] : [])].filter(id => !q.span.has(id)).map(id => [id, 'bench'])];
  const seen = new Set();
  for (const [id, role] of players) {
    if (seen.has(id)) continue; seen.add(id);
    const c = q.ch(id), p = q.cfg.get(id); if (!c || !p) continue;
    const R = q.res(p), who = short(id), base = {card: id, who, role, rar: c.rarity || ''};
    const parts = PARTS.filter(k => c.skills && c.skills[k] && (k[0] === 'S' || R >= +k.slice(1)));
    if (role === 'bench') {   // sitzt nur auf der Bank: es zählt, was von dort wirkt
      for (const k of parts) if (by.has(`c${id}:${k}:bench`)) out.push(Object.assign({k: `c${id}:${k}:bench`, kind: 'bench', part: k, title: title(c, k)}, base));
      continue;
    }
    const so = subOut.get(id), si = subIn.get(id);
    if (si) base.enter = {after: si.after, for: si.out, forWho: short(si.out)};
    for (const k of parts) {
      out.push(Object.assign({k: `c${id}:${k}`, kind: k[0] === 'S' ? 'skill' : 'reso', part: k, title: title(c, k)}, base));
      if (so && by.has(`c${id}:${k}:out`)) out.push(Object.assign({k: `c${id}:${k}:out`, kind: 'out', part: k, title: title(c, k)}, base, {sub: {after: so.after, in: so.in, inWho: short(so.in)}}));
      if (q.libFor.includes(id) && by.has(`c${id}:${k}:lib`)) out.push(Object.assign({k: `c${id}:${k}:lib`, kind: 'lib', part: k, title: title(c, k)}, base, {lib: q.lib, libWho: short(q.lib)}));
    }
    if (p.memory && p.memory.id) { const m = get(D.memById, p.memory.id) || (D.memories || []).find(x => +x.id === +p.memory.id);
      out.push(Object.assign({k: 'm' + p.memory.id, kind: 'memory', part: 'M', title: m ? m.name : 'Memory', mem: +p.memory.id}, base)); }
  }
  // Bonds. CC: alle Partner müssen zusammen auf dem Feld stehen (der Libero zählt mit), der Bond ruht, solange einer fehlt.
  // Peak: alle Partner in der Start-Sieben, der Bond bleibt nach Wechseln (so rechnet die Peak-Seite: bondsEndOnExit false).
  const libSpan = q.lib && q.libOn ? [[q.lib, [0, Infinity]]] : [], span = new Map([...q.span, ...libSpan]);
  const startSet = new Set([...q.starters, ...(q.lib && q.libOn ? [q.lib] : [])]), startOnly = new Set(H.START_ONLY_BONDS || []);
  for (const b of D.bonds || []) {
    const has = set => b.id === 1183 ? set(5402) && b.chars.filter(set).length >= 2 : b.chars.every(set);
    const mem = b.chars.filter(id => span.has(id)); let from = 0, to = Infinity;
    if (has(id => startSet.has(id))) { if (!peak) to = Math.min(...mem.map(id => span.get(id)[1])); }
    else if (!peak && !startOnly.has(b.id) && has(id => span.has(id))) { from = Math.max(...mem.map(id => span.get(id)[0])); to = Math.min(...mem.map(id => span.get(id)[1])); if (from >= to) continue; }
    else continue;
    const base = {card: b.chars[0], who: mem.map(short).join(' + '), role: 'bond', bond: b.id, members: mem, title: b.name, part: 'B'};
    out.push(Object.assign({k: 'b' + b.id, kind: 'bond', from}, base));
    // ein Partner wird ausgewechselt: bleibt der Bond? Eigener Test "b<id>:out", wenn die Liste einen hat; sonst gibt es keinen
    const leave = mem.map(id => subOut.get(id)).filter(Boolean).sort((a, x) => a.after - x.after)[0];
    if (leave) out.push(Object.assign({k: `b${b.id}:out`, kind: 'out', sub: {after: leave.after, out: leave.out, outWho: short(leave.out), in: leave.in, inWho: short(leave.in)}, sim: peak ? 'bond_stays' : 'bond_rests'}, base));
    const lf = mem.filter(id => q.libFor.includes(id));
    if (lf.length && by.has(`b${b.id}:lib`)) out.push(Object.assign({k: `b${b.id}:lib`, kind: 'lib', lib: q.lib, libWho: short(q.lib), libFor: short(lf[0])}, base));
  }
  return out;
}

// ---------------------------------------------------------------- Stand je Zeile
// ctx: {list, chk, counts: {gl: {k: n}|null, jp: …}, subs (window.HFH_SUBS), srv}
function available(it, s, day) { if (!s) return false; if (s.pool === 'all') return true; const a = it[s.pool === 'gl' ? 'g' : 'j']; return a !== null && a !== undefined && a <= day; }
function judgeKey(k, srv, ctx) {
  const L = ctx.list, it = L.by.get(k), s = L.srv.get(srv), need = L.need || 3, chkS = ctx.chk && ctx.chk[srv], c = chkS && chkS.k ? chkS.k[k] : null;
  const live = ctx.counts && ctx.counts[srv], base = it && s && s.base && it.base ? it.base[s.base] || 0 : 0;
  let have = base + (live ? live[k] || 0 : 0);
  const r = {st: 'open', n: 0, need, src: it ? it.src || '' : ''};
  if (it && it.imp) r.imp = it.imp;
  if (it && !available(it, s, ctx.day || today())) r.unreleased = true;
  if (it && (it.t === 'n' || it.t === 'u' || it.t === 'l')) {   // Bank und Wechsel: der Gesamtstand führt sie nicht, es zählen die geprüften Matches
    // der Dienst meldet einen Eintrag mit negativer Zahl, wenn er als bestätigt galt, der Prüfer ihn aber nie belegt hat ("wieder offen")
    if (live && live[k] < 0) { r.st = 'open'; if (base > 0) r.trig = Math.min(base, 99); return r; }
    r.n = Math.min(have, 99); r.st = have >= need ? 'ok' : have > 0 ? 'seen' : 'open'; return r;
  }
  if (c) {   // [Status, Belege, letzter Tag, gesehene Effekte, Effekte, verglichen, vergleichbar]
    r.n = c[1] || 0; if (c[2]) r.last = c[2]; if (c[4]) r.eff = [c[3] || 0, c[4]];
    // "gesehen" gilt nur, wenn der Prüfer mindestens eine WIRKUNG selbst gesehen hat. Nur ausgelöst oder nur eine Marke gesetzt
    // (Fall Bond 1241, 24.12.2026: 84 gezählte Matches zeigten bloß die Marke der Karten) bleibt "noch nicht getestet".
    r.st = c[0] === 'd' ? 'diff' : c[0] === 'm' || c[0] === 'v' ? 'ok' : c[0] === 's' && c[3] > 0 ? 'seen' : 'open';
    if (r.st === 'ok') r.cmp = c[0] === 'm' ? 'same' : 'part';
    if (r.st === 'open' && have > 0) r.trig = Math.min(have, 99);
  } else if (it) {
    // ohne Eintrag im Gesamtstand hat der Prüfer die Wirkung nie belegt: gezählte Matches sagen nur, dass etwas ausgelöst hat
    r.n = 0; r.st = 'open'; if (have > 0) r.trig = Math.min(have, 99);
  } else r.st = 'none';
  const d = ctx.chk && ctx.chk.d && ctx.chk.d[k]; if (d) { r.diff = {en: d.en, de: d.de || d.en}; if (r.st === 'ok') r.cmp = 'note'; }
  return r;
}
function judge(list, ctx) {
  const srv = ctx.srv === 'jp' ? 'jp' : 'gl', other = srv === 'jp' ? 'gl' : 'jp';
  const note = new Map(); const S = ctx.subs;
  if (S && S.rows) S.rows.forEach((x, i) => note.set(`c${x.id}:${x.part}`, {en: (S.en && S.en.ex || [])[i] || '', de: (S.de && S.de.ex || [])[i] || (S.en && S.en.ex || [])[i] || '', src: x.src}));
  for (const r of list) {
    Object.assign(r, judgeKey(r.k, srv, ctx));
    if (r.st !== 'ok' && r.st !== 'diff') { const o = judgeKey(r.k, other, ctx); if (o.st === 'ok' || o.st === 'diff') r.other = {srv: other, st: o.st, n: o.n}; }
    const n = note.get(r.k.split(':').slice(0, 2).join(':')); if (n && (r.kind === 'out' || r.kind === 'lib' || r.kind === 'bench') && n.en) r.note = n;
  }
  return list;
}
// Verlust im Simulator ohne diesen Teil (CC-Bestteams: BEST_WHY der CC-Seite, rows[].sk = [Teil, Name, Verlust %, Text] und mv)
function addLoss(list, why) {
  if (!why || !why.rows) return list;
  const m = new Map();
  for (const w of why.rows) { if (!w.id) continue; for (const s of w.sk || []) m.set(`c${w.id}:${s[0]}`, -s[2]); if (w.mid && w.mv != null) m.set('m' + w.mid + ':' + w.id, -w.mv); }
  for (const r of list) { const v = r.kind === 'memory' ? m.get(r.k + ':' + r.card) : r.card && r.part && r.kind !== 'bond' && !r.bond ? m.get(`c${r.card}:${r.part}`) : undefined; if (v > 0) r.loss = Math.round(v * 10) / 10; }
  return list;
}
function sum(list) { const s = {ok: 0, diff: 0, seen: 0, open: 0, none: 0, all: list.length}; for (const r of list) s[r.st]++; s.after = list.filter(r => r.kind === 'out' || r.kind === 'lib' || r.kind === 'bench').length; s.afterOk = list.filter(r => (r.kind === 'out' || r.kind === 'lib' || r.kind === 'bench') && r.st === 'ok').length; s.other = list.filter(r => r.other).length; return s; }
function index(L) { if (!L.by) { L.by = new Map(L.items.map(it => [it.k, it])); L.srv = new Map((L.servers || []).map(s => [s.id, s])); } return L; }
function report(team, ctx) {
  index(ctx.list);
  const list = addLoss(judge(rows(team, ctx), ctx), ctx.why);
  return {srv: ctx.srv === 'jp' ? 'jp' : 'gl', mode: ctx.mode === 'peak' ? 'peak' : 'cc', sum: sum(list), rows: list};
}

// ---------------------------------------------------------------- Texte
const TXT = {
  en: { h: 'Tested in the game?', load: 'loading …', fail: 'The test data could not be loaded.',
    head: (s) => `${s.ok + s.diff} of ${s.all} effects confirmed`, more: (s) => [s.diff ? `${s.diff} where the simulator differs` : '', s.seen ? `${s.seen} partly` : '', s.open + s.none ? `${s.open + s.none} not tested yet` : ''].filter(Boolean).join(' · '), otherN: (n, srv) => `${n} of the unconfirmed ones are confirmed on the ${srv} server`,
    intro: 'The simulator works with the game tables and the skill texts. “Confirmed” means: a recorded real match was checked and shows this effect at the right moment, on the right target and with the right value. Everything else is only assumed so far.',
    srv: {gl: 'Global', jp: 'Japan'}, on: (s) => `Checked for the ${s} server.`,
    st: {ok: 'Confirmed', diff: 'Confirmed, simulator differs', seen: 'Partly confirmed', open: 'Not tested yet', none: 'No test yet'},
    stLong: {ok: 'A checked recording of a real match shows it.', diff: 'A real match shows it, but the simulator calculates something else.', seen: 'A checked recording shows at least one of its effects, but not every effect yet, or fewer matches than needed show it.', open: 'No recording shows the effect itself yet (a trigger or a marker alone does not count). It comes from the game table or the skill text only.', none: 'There is no test for it on the list yet, so nothing is proven.'},
    keyH: 'The team relies on this, and it is not confirmed yet', keyNone: 'Every part that matters much for this team is confirmed.', loss: (v) => `team loses ${v} % without it`,
    subH: 'After a substitution', subIntro: 'This is where the plan depends on what the game keeps when a player leaves the court.', subNone: 'This team makes no planned substitution with an effect that is meant to stay.',
    out: (r) => `${r.who}: ${r.title}`, outSub: (r) => r.sub ? (r.sub.outWho && r.bond ? `${r.sub.outWho} leaves after rally ${r.sub.after}` : `he leaves after rally ${r.sub.after}${r.sub.inWho ? ', ' + r.sub.inWho + ' comes on' : ''}`) : '',
    lib: (r) => r.bond ? `${r.title} (${r.who}) while the libero ${r.libWho} stands in for ${r.libFor}` : `${r.who}: ${r.title} while the libero ${r.libWho} stands in for him`,
    bench: (r) => `${r.who}: ${r.title} from the bench (never on the court)`, bond: (r) => `Bond ${r.title} (${r.who})`,
    sim: {bond_stays: 'Simulator: the bond keeps working after the substitution (Peak rule: all partners in the starting seven).', bond_rests: 'Simulator: the bond rests while a partner is off the court; buffs it already gave stay.'},
    bondNoTest: 'There is no test for this bond after a substitution: by the game table it gives nothing that lasts beyond the moment, so nothing is recorded as staying or ending.', imp: (n) => `no. ${n} of the most important open tests`,
    afterHe: (r) => `after ${r.bond ? r.sub.outWho : 'he'} has left (rally ${r.sub.after})`, evOut: (n, a, b) => `After rally ${n}: ${a} leaves${b ? ', ' + b + ' comes on' : ''}.`, evLib: (l, w) => `While libero ${l} stands in for ${w}.`, evBench: (w) => `${w} sits on the bench the whole match.`, evN: (a, b) => `${a} of ${b} tested`,
    afterOk: 'Each chip is a part that could stay, end or start with the change. Tested means: a recording shows what the game really does then.', known: 'Known so far', diffH: 'Where the simulator differs from the game', allH: 'Every effect, player by player',
    role: {start: 'starts', libero: 'libero', in: (r) => `comes on after rally ${r.enter.after} for ${r.enter.forWho}`, bench: 'bench the whole match', bond: 'Bonds'},
    pr: (n) => `${n} proof${n === 1 ? '' : 's'}`, of: (a, b) => `${a} of ${b}`, eff: (a, b) => `${a} of ${b} effects seen`, trig: (n) => `triggered in ${n} match${n === 1 ? '' : 'es'}, but no recording shows the effect itself yet`, other: (s, st) => `confirmed on ${s}`, unrel: 'not released on this server yet',
    cmp: {same: 'simulator gives the same', part: 'simulator not fully compared', note: 'see the note'}, memory: 'Memory', reso: 'Resonance',
    foot: (v, sim) => `Recordings up to ${v}${sim ? ', compared with simulator ' + sim : ''}. It updates by itself when a test is confirmed.`, help: 'Play an open test yourself', src: 'How the checks work' },
  de: { h: 'Im Spiel getestet?', load: 'lädt …', fail: 'Die Testdaten konnten nicht geladen werden.',
    head: (s) => `${s.ok + s.diff} von ${s.all} Effekten bestätigt`, more: (s) => [s.diff ? `${s.diff}, bei denen der Simulator abweicht` : '', s.seen ? `${s.seen} teilweise` : '', s.open + s.none ? `${s.open + s.none} noch nicht getestet` : ''].filter(Boolean).join(' · '), otherN: (n, srv) => `${n} der unbestätigten sind auf dem Server ${srv} bestätigt`,
    intro: 'Der Simulator rechnet mit den Spieltabellen und den Skilltexten. „Bestätigt“ heißt: Ein Mitschnitt eines echten Matches wurde geprüft und zeigt diesen Effekt im richtigen Moment, beim richtigen Ziel und mit dem richtigen Wert. Alles andere ist bisher nur angenommen.',
    srv: {gl: 'Global', jp: 'Japan'}, on: (s) => `Geprüft für den Server ${s}.`,
    st: {ok: 'Bestätigt', diff: 'Bestätigt, Simulator weicht ab', seen: 'Teilweise bestätigt', open: 'Noch nicht getestet', none: 'Noch kein Test'},
    stLong: {ok: 'Ein geprüfter Mitschnitt eines echten Matches zeigt es.', diff: 'Ein echtes Match zeigt es, aber der Simulator rechnet etwas anderes.', seen: 'Ein geprüfter Mitschnitt zeigt mindestens eine Wirkung davon, aber noch nicht jede, oder es zeigen weniger Matches als nötig.', open: 'Noch kein Mitschnitt zeigt die Wirkung selbst (nur ausgelöst oder nur eine Marke zählt nicht). Es stammt nur aus Spieltabelle oder Skilltext.', none: 'Dafür steht noch kein Test auf der Liste, belegt ist also nichts.'},
    keyH: 'Darauf baut das Team, und es ist noch nicht bestätigt', keyNone: 'Alles, was für dieses Team viel ausmacht, ist bestätigt.', loss: (v) => `ohne das verliert das Team ${String(v).replace('.', ',')} %`,
    subH: 'Nach einem Wechsel', subIntro: 'Hier hängt der Plan daran, was das Spiel behält, wenn ein Spieler das Feld verlässt.', subNone: 'Dieses Team macht keinen geplanten Wechsel mit einem Effekt, der bleiben soll.',
    out: (r) => `${r.who}: ${r.title}`, outSub: (r) => r.sub ? (r.sub.outWho && r.bond ? `${r.sub.outWho} geht nach Ballwechsel ${r.sub.after}` : `er geht nach Ballwechsel ${r.sub.after}${r.sub.inWho ? ', ' + r.sub.inWho + ' kommt' : ''}`) : '',
    lib: (r) => r.bond ? `${r.title} (${r.who}), während Libero ${r.libWho} für ${r.libFor} steht` : `${r.who}: ${r.title}, während Libero ${r.libWho} für ihn steht`,
    bench: (r) => `${r.who}: ${r.title} von der Bank (nie auf dem Feld)`, bond: (r) => `Bond ${r.title} (${r.who})`,
    sim: {bond_stays: 'Simulator: Der Bond wirkt nach dem Wechsel weiter (Peak-Regel: alle Partner in der Start-Sieben).', bond_rests: 'Simulator: Der Bond ruht, solange ein Partner nicht auf dem Feld steht; schon gegebene Buffs bleiben.'},
    bondNoTest: 'Für diesen Bond gibt es keinen Test nach dem Wechsel: Laut Spieltabelle gibt er nichts, was über den Moment hinaus bleibt, also ist auch nichts als „bleibt“ oder „endet“ belegt.', imp: (n) => `Nr. ${n} der wichtigsten offenen Tests`,
    afterHe: (r) => `nachdem ${r.bond ? r.sub.outWho : 'er'} gegangen ist (Ballwechsel ${r.sub.after})`, evOut: (n, a, b) => `Nach Ballwechsel ${n}: ${a} geht${b ? ', ' + b + ' kommt' : ''}.`, evLib: (l, w) => `Solange Libero ${l} für ${w} auf dem Feld steht.`, evBench: (w) => `${w} sitzt das ganze Match auf der Bank.`, evN: (a, b) => `${a} von ${b} getestet`,
    afterOk: 'Jedes Feld ist ein Teil, der beim Wechsel bleiben, enden oder starten kann. Getestet heißt: Ein Mitschnitt zeigt, was das Spiel dann wirklich macht.', known: 'Bisher bekannt', diffH: 'Wo der Simulator vom Spiel abweicht', allH: 'Alle Effekte, Spieler für Spieler',
    role: {start: 'startet', libero: 'Libero', in: (r) => `kommt nach Ballwechsel ${r.enter.after} für ${r.enter.forWho}`, bench: 'ganzes Match auf der Bank', bond: 'Bonds'},
    pr: (n) => `${n} Beleg${n === 1 ? '' : 'e'}`, of: (a, b) => `${a} von ${b}`, eff: (a, b) => `${a} von ${b} Effekten gesehen`, trig: (n) => `in ${n} Match${n === 1 ? '' : 'es'} ausgelöst, die Wirkung selbst zeigt noch kein Mitschnitt`, other: (s, st) => `auf ${s} bestätigt`, unrel: 'auf diesem Server noch nicht erschienen',
    cmp: {same: 'Simulator rechnet dasselbe', part: 'Simulator nicht ganz verglichen', note: 'siehe Hinweis'}, memory: 'Memory', reso: 'Resonance',
    foot: (v, sim) => `Mitschnitte bis ${String(v).replace(/^(\d{4})-(\d\d)-(\d\d)$/, '$3.$2.$1')}${sim ? ', verglichen mit Simulator ' + sim : ''}. Der Stand ändert sich von selbst, sobald ein Test bestätigt ist.`, help: 'Einen offenen Test selbst spielen', src: 'So wird geprüft' }
};
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const ICON = {ok: '✓', diff: '≠', seen: '◐', open: '○', none: '○'};
const cls = st => st === 'none' ? 'open' : st;

// ---------------------------------------------------------------- HTML
function label(r, t) { return r.kind === 'bond' ? t.bond(r) : r.kind === 'memory' ? `${r.who}: ${t.memory} ${r.title}` : `${r.who}: ${r.part[0] === 'R' ? t.reso + ' ' + r.part.slice(1) : r.title}`; }
function facts(r, t, lang) {
  const a = [];
  if (r.st === 'ok' || r.st === 'diff' || r.n) a.push(r.kind === 'out' || r.kind === 'lib' || r.kind === 'bench' ? t.of(Math.min(r.n, r.need), r.need) + ' ' + t.pr(r.need).replace(/^\d+ /, '') : t.pr(r.n));
  if (r.st === 'seen' && r.eff) a.push(t.eff(r.eff[0], r.eff[1])); else if (r.st === 'open' && r.trig) a.push(t.trig(r.trig));
  if (r.st === 'ok' && r.cmp && r.cmp !== 'note') a.push(t.cmp[r.cmp]);
  if (r.other) a.push(t.other(t.srv[r.other.srv], r.other.st));
  if (r.unreleased) a.push(t.unrel);
  if (r.loss) a.push(t.loss(r.loss));
  if (r.imp && r.imp.n && r.st !== 'ok' && r.st !== 'diff') a.push(t.imp(r.imp.n));
  return a;
}
function chip(r, t) { return `<span class="ttd-st ttd-${cls(r.st)}" title="${esc(t.stLong[r.st])}">${ICON[r.st]} ${esc(t.st[r.st])}</span>`; }
function line(text, r, t, lang, extra) {
  const f = facts(r, t, lang), d = r.diff ? r.diff[lang] || r.diff.en : '';
  return `<li class="ttd-row"><div class="ttd-what">${text}${f.length ? ` <span class="ttd-f">${esc(f.join(' · '))}</span>` : ''}${extra ? `<div class="ttd-n">${extra}</div>` : ''}${d ? `<div class="ttd-n ttd-dn">${esc(d)}</div>` : ''}</div>${chip(r, t)}</li>`;
}
function body(rep, o) {
  const lang = o.lang === 'de' ? 'de' : 'en', t = TXT[lang], R = rep.rows, s = rep.sum, H = [];
  const tot = Math.max(1, s.all), w = k => (100 * s[k] / tot).toFixed(1);
  H.push(`<div class="ttd-bar" aria-hidden="true"><i class="ttd-ok" style="width:${w('ok')}%"></i><i class="ttd-diff" style="width:${w('diff')}%"></i><i class="ttd-seen" style="width:${w('seen')}%"></i></div>`);
  H.push(`<p class="ttd-p">${esc(t.intro)} ${esc(t.on(t.srv[rep.srv]))}${s.other ? ' ' + esc(t.otherN(s.other, t.srv[rep.srv === 'jp' ? 'gl' : 'jp'])) + '.' : ''}</p>`);
  H.push(`<p class="ttd-leg">${['ok', 'diff', 'seen', 'open'].map(k => `<span class="ttd-st ttd-${k}" title="${esc(t.stLong[k])}">${ICON[k]} ${esc(t.st[k])}${k === 'open' ? ` ${s.open + s.none}` : ` ${s[k]}`}</span>`).join(' ')}</p>`);
  // 1. wichtig und unbelegt: Verlust im Simulator ohne diesen Teil (CC) oder als wichtig markierter Test der Liste (imp)
  const after = R.filter(r => r.kind === 'out' || r.kind === 'lib' || r.kind === 'bench');
  if (R.some(r => r.loss || r.imp)) {
    const key = R.filter(r => (r.loss >= 1 || r.imp) && r.st !== 'ok' && r.kind !== 'lib').sort((a, b) => (b.loss || 0) - (a.loss || 0) || ((a.imp || {}).n || 99) - ((b.imp || {}).n || 99)).slice(0, 6);
    const what = r => r.kind === 'out' ? `${label(Object.assign({}, r, {kind: r.bond ? 'bond' : 'skill'}), t)} ${t.afterHe(r)}` : r.kind === 'bench' ? t.bench(r) : label(r, t);
    // ohne eigene Verlust-Zahlen (Peak) ist „alles Wichtige bestätigt“ nicht gedeckt: dann nur zeigen, wenn etwas offen ist
    if (key.length || R.some(r => r.loss)) H.push(`<h4 class="ttd-h">${esc(t.keyH)}</h4>` + (key.length ? `<ul class="ttd-l">${key.map(r => line(esc(what(r)), r, t, lang)).join('')}</ul>` : `<p class="ttd-p">${esc(t.keyNone)}</p>`));
  }
  // 2. nach dem Wechsel: je Wechsel, Libero-Tausch und Bankspieler ein Block
  H.push(`<h4 class="ttd-h">${esc(t.subH)}</h4>`);
  if (after.length) {
    const G = new Map(), add = (k, head, r) => { if (!G.has(k)) G.set(k, {head, rows: []}); G.get(k).rows.push(r); };
    for (const r of after.filter(r => r.kind === 'out').sort((a, b) => a.sub.after - b.sub.after)) { const who = r.bond ? r.sub.outWho : r.who, inWho = r.sub.inWho; add('o' + (r.bond ? r.sub.out : r.card), t.evOut(r.sub.after, who, inWho), r); }
    for (const r of after.filter(r => r.kind === 'lib')) add('l' + (r.bond ? r.libFor : r.card), t.evLib(r.libWho, r.bond ? r.libFor : r.who), r);
    for (const r of after.filter(r => r.kind === 'bench')) add('b' + r.card, t.evBench(r.who), r);
    const mini2 = r => `<span class="ttd-m ttd-${cls(r.st)}" title="${esc([t.st[r.st], t.stLong[r.st], ...facts(Object.assign({}, r, {loss: 0}), t, lang)].join(' · '))}">${ICON[r.st]} ${esc(r.bond ? 'Bond ' + r.title : r.part[0] === 'R' ? t.reso + ' ' + r.part.slice(1) : r.title)}</span>`;
    H.push(`<p class="ttd-p">${esc(t.subIntro)}</p><ul class="ttd-l">${[...G.values()].map(g => { const notes = [];
      for (const r of g.rows) { if (r.sim && !notes.includes(t.sim[r.sim])) notes.push(t.sim[r.sim]); if (r.bond && r.st === 'none' && !notes.includes(t.bondNoTest)) notes.push(t.bondNoTest); if (r.note) notes.push(`${r.part[0] === 'R' ? t.reso + ' ' + r.part.slice(1) : r.title}: ${r.note[lang] || r.note.en}`); }
      const okN = g.rows.filter(r => r.st === 'ok').length;
      return `<li class="ttd-ev"><div><b>${esc(g.head)}</b> <span class="ttd-f">${esc(t.evN(okN, g.rows.length))}</span></div><div class="ttd-chips">${g.rows.map(mini2).join(' ')}</div>${notes.map(x => `<div class="ttd-n">${esc(x)}</div>`).join('')}</li>`; }).join('')}</ul><p class="ttd-n">${esc(t.afterOk)}</p>`);
  } else H.push(`<p class="ttd-p">${esc(t.subNone)}</p>`);
  // 3. Abweichungen
  const df = R.filter(r => r.st === 'diff');
  if (df.length) H.push(`<h4 class="ttd-h">${esc(t.diffH)}</h4><ul class="ttd-l">${df.map(r => line(esc(label(r, t)), r, t, lang)).join('')}</ul>`);
  // 4. alles, je Spieler
  const groups = new Map();
  for (const r of R) { if (r.kind === 'out' || r.kind === 'lib') continue; const g = r.role === 'bond' ? 'bond' : 'c' + r.card; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(r); }
  const mini = r => `<span class="ttd-m ttd-${cls(r.st)}" title="${esc([r.kind === 'bond' ? r.title : r.kind === 'memory' ? t.memory + ': ' + r.title : r.title, t.st[r.st], ...facts(r, t, lang), r.diff ? r.diff[lang] || r.diff.en : ''].filter(Boolean).join(' · '))}">${ICON[r.st]} ${esc(r.kind === 'bond' ? r.title : r.kind === 'memory' ? t.memory : r.kind === 'bench' ? r.part + ' 🪑' : r.part)}</span>`;
  H.push(`<details class="ttd-all"><summary>${esc(t.allH)}</summary><table class="ttd-t">${[...groups].map(([g, a]) => { const r0 = a[0], rl = t.role[r0.role];
    return `<tr><th>${g === 'bond' ? esc(t.role.bond) : esc(r0.who)}${g === 'bond' ? '' : `<small>${esc(typeof rl === 'function' ? rl(r0) : rl)}</small>`}</th><td>${a.map(mini).join(' ')}</td></tr>`; }).join('')}</table></details>`);
  H.push(`<p class="ttd-foot">${esc(t.foot(o.v || '?', o.sim || ''))} <a href="/client/tests/${rep.srv === 'jp' ? '?server=jp' : ''}" target="_top">${esc(t.help)} ›</a> · <a href="/wiki/#sources" target="_top">${esc(t.src)} ›</a></p>`);
  return H.join('');
}
function headline(rep, lang) { const t = TXT[lang === 'de' ? 'de' : 'en'], m = t.more(rep.sum); return `<b>${esc(t.head(rep.sum))}</b>${m ? ` <span class="ttd-more">${esc(m)}</span>` : ''}`; }

// ---------------------------------------------------------------- Browser: Daten holen, Kästen füllen
const CSS = `.ttd{margin:10px 0;border:1px solid var(--line,#33333e);border-radius:12px;background:var(--surface,#1b1b21);color:var(--ink,#e9e9ef);font-size:14px;line-height:1.45;text-align:left}
.ttd>summary{cursor:pointer;padding:10px 12px;list-style:none;display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center}.ttd>summary::-webkit-details-marker{display:none}
.ttd>summary::after{content:"▾";margin-left:auto;color:var(--ink-3,#9a9aa8)}.ttd[open]>summary::after{content:"▴"}
.ttd-k{font-weight:700;color:var(--ink-2,#c9c9d4)}.ttd-more{color:var(--ink-3,#9a9aa8)}.ttd-in{padding:0 12px 12px}
.ttd-bar{display:flex;height:8px;border-radius:99px;overflow:hidden;background:var(--surface-2,#26262e);margin:2px 0 10px}.ttd-bar i{display:block;height:100%}
.ttd-bar .ttd-ok{background:var(--good,#4fd18b)}.ttd-bar .ttd-diff{background:var(--bad,#ff6b7a)}.ttd-bar .ttd-seen{background:var(--warn,#f3b33d)}
.ttd-p{margin:0 0 8px;color:var(--ink-2,#c9c9d4)}.ttd-leg{margin:0 0 4px;display:flex;flex-wrap:wrap;gap:6px}
.ttd-h{margin:14px 0 6px;font-size:14px;font-weight:700;color:var(--ink,#e9e9ef)}.ttd-l{list-style:none;margin:0;padding:0}
.ttd-row{display:flex;gap:10px;align-items:flex-start;justify-content:space-between;padding:7px 0;border-top:1px solid var(--line,#33333e)}
.ttd-what{min-width:0;flex:1 1 auto;overflow-wrap:anywhere}.ttd-f{color:var(--ink-3,#9a9aa8);font-size:13px}.ttd-n{color:var(--ink-3,#9a9aa8);font-size:13px;margin-top:2px}.ttd-dn{color:var(--ink-2,#c9c9d4)}
.ttd-st,.ttd-m{display:inline-block;white-space:nowrap;border-radius:99px;padding:2px 9px;font-size:12.5px;font-weight:600;border:1px solid transparent;flex:0 0 auto}
.ttd-m{padding:1px 7px;font-weight:500;margin:1px 0}
.ttd-st.ttd-ok,.ttd-m.ttd-ok{color:var(--good,#4fd18b);border-color:color-mix(in srgb,var(--good,#4fd18b) 45%,transparent)}
.ttd-st.ttd-diff,.ttd-m.ttd-diff{color:var(--bad,#ff6b7a);border-color:color-mix(in srgb,var(--bad,#ff6b7a) 45%,transparent)}
.ttd-st.ttd-seen,.ttd-m.ttd-seen{color:var(--warn,#f3b33d);border-color:color-mix(in srgb,var(--warn,#f3b33d) 45%,transparent)}
.ttd-st.ttd-open,.ttd-m.ttd-open{color:var(--ink-3,#9a9aa8);border-color:var(--line,#33333e)}
.ttd-ev{padding:8px 0;border-top:1px solid var(--line,#33333e)}.ttd-chips{margin:5px 0 2px;display:flex;flex-wrap:wrap;gap:5px}.ttd-bp,.ttd-wide{flex:1 1 100%}.ttd-pk{margin:0 12px 12px}
.ttd-all{margin-top:12px}.ttd-all>summary{cursor:pointer;font-weight:700;padding:4px 0}.ttd-t{width:100%;border-collapse:collapse;margin-top:4px}
.ttd-t th{text-align:left;font-weight:600;vertical-align:top;padding:6px 10px 6px 0;white-space:nowrap;border-top:1px solid var(--line,#33333e)}.ttd-t th small{display:block;font-weight:400;color:var(--ink-3,#9a9aa8);white-space:normal;max-width:170px}
.ttd-t td{padding:6px 0;border-top:1px solid var(--line,#33333e)}.ttd-foot{margin:12px 0 0;color:var(--ink-3,#9a9aa8);font-size:13px}.ttd-foot a{color:var(--accent,#46e0dc)}
@media (max-width:560px){.ttd-row{flex-direction:column;gap:4px}.ttd-t th{white-space:normal}}`;
// Kennung eines Teams aus seinem Inhalt (Karten mit Skill-Stufen und Memory, Libero, Bank, Wechsel, feste Wahl bei Choose Spiker), nicht aus
// Platz oder Reiter: So erbt ein neues Bestteam nie den Test-Stand des alten. Steht auch als sig in teams/tested.json.
const lean = p => p && p.id ? [p.id, p.skill ? [p.skill.S1, p.skill.S2, p.skill.S3, p.skill.S4] : 0, p.memory && p.memory.id || 0] : 0;
function teamKey(t, more) {
  const s = JSON.stringify([[1, 2, 3, 4, 5, 6].map(i => lean(t.slots[i])), lean(t.libero), t.liberoFor, (t.bench || []).map(lean), (t.subs || []).map(x => x && [x.afterRally, x.out, x.in]), t.attackRest || 0].concat(more || []));
  let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36) + s.length.toString(36);
}
function mount(win) {
  const doc = win.document, HFH = win.HFH = win.HFH || {}, REG = new Map(), OPEN = new Set(); let data = null, loading = null, timer = 0;
  const j = (u) => win.fetch(u, {cache: 'no-cache'}).then(r => r.ok ? r.json() : null).catch(() => null);
  const script = (src, ok) => new Promise(res => { if (ok()) return res(); const s = doc.createElement('script'); s.src = src; s.onload = s.onerror = () => res(); doc.head.appendChild(s); });
  function load() {
    return loading || (loading = Promise.all([j('/client/tests/list.json'), j('/api/client/tests?checks=1'), j('/api/client/tests?server=gl'), j('/api/client/tests?server=jp'),
      script('/wiki/lib/herkunft-checks.js', () => !!win.HFH_CHK), script('/wiki/lib/subs.js', () => !!win.HFH_SUBS)]).then(([L, live, gl, jp]) => {
      if (!L || !Array.isArray(L.items)) { data = {fail: true}; return data; }
      let chk = win.HFH_CHK || null; if (live && live.gl && live.jp && live.gl.k && live.jp.k && (!chk || live.v > chk.v)) chk = live;
      data = {list: index(L), chk, counts: {gl: gl && gl.n || null, jp: jp && jp.n || null}, subs: win.HFH_SUBS || null};
      return data;
    }));
  }
  const dataOf = () => HFH.DATA || (HFH.ccApi && HFH.ccApi().D && HFH.ccApi().D()) || (win.HFH_RAW && HFH.loadData && HFH.loadData(win.HFH_RAW));
  // ein Team bekommt immer denselben Kasten (die Seiten zeichnen sich oft neu): gleicher Inhalt = gleiche Nummer, offen bleibt offen
  const sigOf = (t, o) => teamKey(t, [o.lang, o.mode, o.srv, o.why ? o.why.score || 1 : 0]);
  function entry(el) { return REG.get(el.getAttribute('data-ttd')); }
  function open(el, e) {   // der lange Teil entsteht erst beim Aufklappen
    const inEl = el.querySelector('.ttd-in'); if (!e || !e.rep || inEl.firstChild) return;
    const show = () => { inEl.innerHTML = body(e.rep, {lang: e.lang, v: data.chk && data.chk.v, sim: data.chk && data.chk.sim}); };
    if (typeof e.o.why !== 'function') return show();
    inEl.textContent = TXT[e.lang].load; e.o.why().then(w => { addLoss(e.rep.rows, w); }, () => {}).then(show);   // kommen sie nicht an, fehlen nur die Verlust-Zahlen
  }
  function fill(el) {
    const e = entry(el); if (!e) return; el.setAttribute('data-ok', '1');
    const lang = e.lang = e.o.lang === 'de' ? 'de' : 'en', t = TXT[lang], sumEl = el.querySelector('.ttd-sum');
    if (!data || data.fail) { sumEl.textContent = t.fail; return; }
    try {
      if (!e.rep) { const D = e.o.D || dataOf(), srv = e.o.srv || (HFH.isJpTeam && HFH.isJpTeam(e.team) ? 'jp' : 'gl');
        e.rep = report(e.team, {D, HFH, list: data.list, chk: data.chk, counts: data.counts, subs: data.subs, srv, mode: e.o.mode, why: typeof e.o.why === 'function' ? null : e.o.why}); }
      sumEl.innerHTML = headline(e.rep, lang);
      el.setAttribute('data-st', e.rep.sum.diff ? 'diff' : e.rep.sum.ok === e.rep.sum.all ? 'ok' : 'part');
      if (el.open) open(el, e);
    } catch (err) { sumEl.textContent = t.fail; if (win.console) win.console.warn('teamtested', err); }
  }
  function scan() { timer = 0; const els = doc.querySelectorAll('details.ttd:not([data-ok])'); if (!els.length) return; load().then(() => els.forEach(fill)); }
  const later = () => { if (!timer) timer = win.setTimeout(scan, 30); };
  function css() { if (doc.getElementById('ttd-css')) return; const s = doc.createElement('style'); s.id = 'ttd-css'; s.textContent = CSS; doc.head.appendChild(s); }
  // HTML für ein Team. Der Kasten steht sofort da und füllt sich, sobald Liste und Stand geladen sind (einmal je Seitenaufruf).
  // o: {lang: 'de'|'en', mode: 'cc'|'peak', srv: 'gl'|'jp' (sonst aus dem Team), why: Zeilen "Warum dieses Team" der CC-Seite, cls}
  HFH.teamTestedHtml = function (team, o) {
    if (!team || !team.slots) return ''; o = o || {}; css();
    const id = sigOf(team, o); if (!REG.has(id)) { REG.set(id, {team: JSON.parse(JSON.stringify(team)), o}); if (REG.size > 400) REG.delete(REG.keys().next().value); }
    const t = TXT[o.lang === 'de' ? 'de' : 'en']; later();
    return `<details class="ttd${o.cls ? ' ' + esc(o.cls) : ''}" data-ttd="${id}" data-noi18n${OPEN.has(id) ? ' open' : ''}><summary><span class="ttd-k">🧪 ${esc(t.h)}</span> <span class="ttd-sum">${esc(t.load)}</span></summary><div class="ttd-in"></div></details>`;
  };
  HFH.teamTested = {report, rows, judge, sum, load, scan: later, TXT};
  doc.addEventListener('toggle', ev => { const el = ev.target; if (!el || !el.classList || !el.classList.contains('ttd')) return;
    const id = el.getAttribute('data-ttd'); if (el.open) { OPEN.add(id); open(el, entry(el)); } else OPEN.delete(id); }, true);
  if (win.MutationObserver && doc.documentElement) new win.MutationObserver(later).observe(doc.documentElement, {childList: true, subtree: true});
}
return {report, rows, judge, judgeKey, addLoss, sum, squad, index, body, headline, mount, teamKey, TXT, PARTS};
});
