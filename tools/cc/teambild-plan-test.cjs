// Team-Bild (cc/teamshot.js): Wechsel-Pfeile dürfen sich nicht kreuzen und nichts verdecken (Emder 24.12.2026).
// Geprüft wird die Rechnung courtPlan ohne Browser, für jede mögliche Folge von 0 bis 4 Wechseln auf alle sieben Plätze (auch mehrere
// auf denselben), mit voller und kurzer Bank, mit Spielern, die zurückkommen oder zweimal hereinkommen. Bedingungen:
//   1. kein Pfeil berührt einen anderen Pfeil, eine Karte, eine Positionsnummer, einen Kopf, ein fremdes Schild oder den Kasten oben links
//   2. Schilder, Memories und Köpfe der Bank liegen frei nebeneinander und im Bild
//   3. jeder Pfeil beginnt am Schild seines Einwechselspielers und endet an der Karte, die er ersetzt
//   4. die Mannschaft steht so eng wie in der Aufstellung der Seite: Die Pfeile ziehen die Karten nicht auseinander
// Ob die Seite wirklich so zeichnet, prüft tools/cc/teambild-test.cjs im Browser.
// Run: node tools/cc/teambild-plan-test.cjs [hub-root]
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const win = {}, doc = { readyState: 'complete', getElementById: () => null, documentElement: { lang: 'de' }, addEventListener() {} };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'cc', 'teamshot.js'), 'utf8'), { window: win, document: doc, localStorage: { getItem: () => null, setItem() {} }, console, setTimeout, clearTimeout });
const plan = win.HFH_TEAMSHOT && win.HFH_TEAMSHOT.plan;
if (!plan) { console.log('FAIL cc/teamshot.js hat keinen Bahnen-Plan (HFH_TEAMSHOT.plan)'); process.exit(1); }

// Maße wie im Bild
const KW = 165, KH = 235, CW = 1244, LINE = 5, POLY = [[82.5, 5], [152.5, 31], [160, 42], [160, 190], [152.5, 205], [142.5, 211], [82.5, 230], [22.5, 211], [12.5, 205], [5, 190], [5, 42], [12.5, 31]];   // sichtbare Kartenform, aus dem Bild gemessen
const MARKS = [[13, 17, 35, 32], [125, 15, 151, 41]];   // Seltenheit und Position in den oberen Ecken
const PILL = [950, 1084], MEM = [1090, 1152, 18.5];   // Schild und Memory-Bild auf der Bank, links vom Kopf
const TL = { l: 0, t: 0, r: 199, b: 240 };   // Team-Rating, Rad und Specialties; teambild-test.cjs misst nach, dass sie hineinpassen
const over = (a, b, gap = 0) => a.l < b.r + gap && b.l < a.r + gap && a.t < b.b + gap && b.t < a.b + gap;
const seg = (p, q, w) => ({ l: Math.min(p[0], q[0]) - w, r: Math.max(p[0], q[0]) + w, t: Math.min(p[1], q[1]) - w, b: Math.max(p[1], q[1]) + w });
const lines = e => e.pts.slice(1).map((p, i) => seg(e.pts[i], p, LINE));
const head = e => { const [x, y] = e.tip; return { l: x - 14, r: x + 14, t: Math.min(y, y - e.dir * 20) - 2, b: Math.max(y, y - e.dir * 20) + 2 }; };
// Abstand eines Punktes und einer Strecke von der Kartenform (0 = darin)
const toSeg = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], q = dx * dx + dy * dy, t = q ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / q)) : 0; return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
const side = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]), next = (P, i) => P[(i + 1) % P.length];
const dist = (p, P) => P.every((a, i) => side(a, next(P, i), p) >= 0) ? 0 : Math.min(...P.map((a, i) => toSeg(p, a, next(P, i))));
const cuts = (a, b, c, d) => side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
const segDist = (a, b, P) => P.some((c, i) => cuts(a, b, c, next(P, i))) ? 0 : Math.min(dist(a, P), dist(b, P), ...P.map(c => toSeg(c, a, b)));
const card = q => POLY.map(([x, y]) => [q.x - KW / 2 + x, q.y + y]);

const PLACES = ['L', '1', '2', '3', '4', '5', '6'], bad = {}, seen = { plans: 0, tracks: 0 };
const say = (k, T) => { (bad[k] = bad[k] || []).push(JSON.stringify(T.subs.map(s => `${s.out}>${s.in}@${s.afterRally}`))); };
function check(T) {
  win.HFH = { DATA: { charById: T.cards } }; const P = plan(T, true), n = Math.min(4, T.subs.filter(x => x.out < 900).length); seen.plans++;
  if (P.ev.length !== n) say('Pfeil fehlt', T);
  const slots = Object.entries(P.slots), cards = slots.map(([s, q]) => ({ s, P: card(q), box: { l: q.x - KW / 2 + 4, r: q.x + KW / 2 - 4, t: q.y + 4, b: q.y + KH - 4 }, marks: MARKS.map(([l, t, r, b]) => ({ l: q.x - KW / 2 + l, r: q.x - KW / 2 + r, t: q.y + t, b: q.y + b })) }));
  const nums = slots.filter(([s]) => s !== 'L').map(([, q]) => ({ l: q.x - 11, r: q.x + 11, t: q.y + KH, b: q.y + KH + 22 }));
  const heads = P.rows.map(r => ({ l: 1191 - 35, r: 1191 + 35, t: r.y - 38.5, b: r.y + 35 })), pills = P.rows.filter(r => r.e).map(r => ({ e: r.e, l: PILL[0], r: PILL[1], t: r.y - 31, b: r.y + 31 })), mems = P.rows.map(r => ({ l: MEM[0], r: MEM[1], t: r.y - MEM[2], b: r.y + MEM[2] }));
  P.ev.forEach((e, i) => {
    const mine = lines(e).concat([head(e)]);
    P.ev.slice(i + 1).forEach(f => { if (lines(f).concat([head(f)]).some(a => mine.some(b => over(a, b, 1)))) say('Pfeile berühren sich', T); });
    if (nums.some(b => mine.some(a => over(a, b, 2)))) say('Pfeil über einer Positionsnummer', T);
    if (cards.some(c => c.marks.some(b => { const [x, y] = e.tip; return x > b.l - 2 && x < b.r + 2 && y > b.t - 2 && y < b.b; }))) say('Pfeil über Seltenheit oder Position', T);
    if (heads.some(b => mine.some(a => over(a, b, 1)))) say('Pfeil über einem Kopf', T);
    if (pills.some(b => b.e !== e && mine.some(a => over(a, b, 1)))) say('Pfeil über einem fremden Schild', T);
    if (mems.some(b => mine.some(a => over(a, b, 1)))) say('Pfeil über einer Memory', T);
    if (mine.some(a => over(a, TL))) say('Pfeil über dem Kasten oben links', T);
    if (mine.some(a => a.l < 0 || a.t < 0 || a.r > CW || a.b > P.H)) say('Pfeil außerhalb des Bildes', T);
    // die Linie endet 15 px vor der Spitze, dort sitzt der Pfeilkopf (24 px breit, 20 px lang)
    const [x, y] = e.tip, way = e.pts.slice(0, -1).concat([[x, y - e.dir * 15]]), tri = [[x, y], [x - 12, y - e.dir * 20], [x + 12, y - e.dir * 20]];
    if (cards.some(c => way.slice(1).some((p, k) => segDist(way[k], p, c.P) < LINE + 1) || tri.some((p, k) => segDist(p, next(tri, k), c.P) < 3))) say('Pfeil über einer Karte', T);
    // Anfang und Ende
    const own = pills.find(b => b.e === e), to = cards.find(c => c.s === e.s); if (!own || Math.abs((own.t + own.b) / 2 - e.pts[0][1]) > 26 || e.pts[0][0] !== own.l) say('Pfeil beginnt nicht an seinem Schild', T);
    const gap = b => Math.hypot(Math.max(b.l - e.tip[0], 0, e.tip[0] - b.r), Math.max(b.t - e.tip[1], 0, e.tip[1] - b.b));
    if (!to || Math.min(dist(e.tip, to.P), ...to.marks.map(gap)) > 7) say('Pfeil endet nicht an seiner Karte', T);
    if (e.tx != null && e.tx > PILL[0] - LINE - 2) say('Spur unter den Schildern', T);
  });
  seen.tracks = Math.max(seen.tracks, new Set(P.ev.map(e => e.tx)).size);
  const S = P.slots, near = [['1', '6'], ['6', '5'], ['L', '2'], ['2', '3'], ['3', '4']].some(([a, b]) => S[b].x - S[a].x !== 218) || S[2].y - S[1].y !== 237 || S[1].x - S.L.x !== 130; if (near) say('Karten weiter auseinander als auf der Seite', T);
  pills.forEach((a, i) => { if (pills.slice(i + 1).some(b => over(a, b, 6))) say('Schilder zu eng', T); if (cards.some(c => over(a, c.box, 6))) say('Schild über einer Karte', T); if (a.t < 6 || a.b > P.H - 6) say('Schild außerhalb des Bildes', T); });
  heads.forEach((a, i) => { if (heads.slice(i + 1).some(b => over(a, b))) say('Köpfe überdecken sich', T); if (a.t < 0 || a.b > P.H) say('Kopf außerhalb des Bildes', T); });
  mems.forEach((a, i) => { if (mems.slice(i + 1).some(b => over(a, b, 6)) || heads.some(b => over(a, b)) || pills.some(b => over(a, b, 4)) || cards.some(c => over(a, c.box, 6))) say('Memory der Bank liegt nicht frei', T); });
  if (nums.some(b => cards.some(c => over(b, c.box) && dist([(b.l + b.r) / 2, (b.t + b.b) / 2], c.P) < 11))) say('Nummer unter einer Karte', T);
  if (P.rows.length !== new Set(P.rows.map(r => r.id + (r.first ? '' : ':' + (r.e && r.e.i)))).size) say('Kopf doppelt', T);
}
// alle Folgen; back: der erste Wechsel holt später einen Starter zurück; twice: der erste Einwechselspieler geht wieder und kommt noch einmal; same: alle in derselben Pause
const LI = id => id === 107 || id > 300;   // ein Libero kommt nur für den Libero
function team(places, bench, mode) {
  const slots = {}, on = { L: 107 }, nL = places.filter(s => s === 'L').length; for (let s = 1; s <= 6; s++) { slots[s] = { id: 100 + s }; on[s] = 100 + s; }
  const free = Array.from({ length: bench }, (_, i) => i < nL ? 301 + i : 201 + i), pool = free.slice(), gone = [], subs = [];
  places.forEach((s, i) => {
    const out = on[s], ok = id => LI(id) === (s === 'L') && !Object.values(on).includes(id), back = f => i >= 2 && gone.find(x => ok(x) && f(x)), next = pool.findIndex(ok);
    const inn = (mode === 'back' && back(x => x < 200)) || (mode === 'twice' && back(x => x > 200)) || (next >= 0 ? pool.splice(next, 1)[0] : gone.find(ok));
    on[s] = inn; gone.push(out); subs.push({ afterRally: 1 + (mode === 'same' ? 0 : i), out, in: inn });
  });
  return { slots, libero: { id: 107 }, bench: free.map(id => ({ id })), subs, cards: Object.fromEntries([101, 102, 103, 104, 105, 106, 107, ...free].map(id => [id, { id, name: '#' + id, pos: LI(id) ? 'Li' : 'WS' }])) };
}
const seqs = [[]]; for (let n = 1, last = [[]]; n <= 4; n++) { last = last.flatMap(a => PLACES.map(p => a.concat(p))); seqs.push(...last); }
for (const bench of [6, 4]) for (const mode of ['', 'back', 'twice', 'same']) for (const q of seqs) { if (mode && q.length < (mode === 'same' ? 2 : 3)) continue; check(team(q, bench, mode)); }
// mehr als vier Wechsel macht der Simulator in einem Match nicht: Gezeichnet werden die ersten vier, unmögliche dazwischen zählen nicht mit
for (const q of [...PLACES.map(p => Array(6).fill(p)), ['6', '6', '6', '6', '1'], ['1', '2', '3', '4', '5', '6'], ['L', '6', 'L', '6', 'L']]) for (const quer of [false, true]) { const T = team(q, 6, ''); if (quer) T.subs.splice(1, 0, { out: 998, in: 999, afterRally: 1 }); try { check(T); } catch (e) { say('Absturz (' + e.message + ')', T); } }
// Nummern und Köpfe auch ohne Pfeile frei
for (const bench of [0, 3, 6]) { const P = plan(team([], bench, ''), false); if (P.ev.length || P.rows.length !== bench || P.rows.some(r => r.y < 35 || r.y > P.H - 35) || Math.max(...Object.values(P.slots).map(q => q.x)) + KW / 2 > MEM[0] - 6) { (bad['ohne Pfeile falsch'] = bad['ohne Pfeile falsch'] || []).push(String(bench)); } }
const keys = Object.keys(bad); keys.forEach(k => console.log(`FAIL ${k}: ${bad[k].length}×, z. B. ${bad[k][0]}`));
if (!keys.length) console.log(`ok   ${seen.plans.toLocaleString('de-DE')} Aufstellungen: kein Pfeil kreuzt einen anderen oder verdeckt Karte, Nummer, Kopf, Memory, Schild oder Kasten; Karten so eng wie auf der Seite; höchstens ${seen.tracks} Spuren rechts`);
process.exit(keys.length ? 1 : 0);
