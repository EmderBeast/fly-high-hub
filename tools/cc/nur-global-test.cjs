// Unter „Global“ steht nur, was es dort schon gibt (24.12.2026): Karten, Memories und Coaches.
// Anlass: HFH.isGlobal kannte nur die SP-Karten. Takeru Nakashima (UR) hatte in Global nie ein Banner, zählte dort aber überall mit und stand in zwei Peak-Abwehrteams für Global. Dazu
// kamen Coach Kurosu (nur Japan) in Vergleich, Peak-Teams und Team Coach und bei 301 von 456 Global-Teams je Charakter eine Memory, die es dort noch nicht gibt. Umgekehrt standen Hanamaki, Yaku und
// Shirabu auf den Seiten Potentials und Resonanz als „JP“, obwohl es sie in Global schon gab: Der Merker dort war vom Tag der Berechnung.
//   1. Wurzel: Jede SP- und UR-Karte, die als Global gilt, hatte laut Release-Plan schon ein Global-Banner. Fehlt eine neue, gehört sie in HFH.GL_MISSING (sim/core/src/data_index.js und peak/index.html).
//      Die Coaches, die es in Global nicht gibt, heißen im Rechenkern, in Peak und im Wiki gleich
//   2. Club Contest: „Beste Teams“ mit Ersatz, Coach- und Memory-Vergleich, „Bald in Global“ ab heute, Tierliste und Teams je Charakter
//      und „seine Memory“ im Team Coach: die, die genau nach der Karte heißt, nicht die einer anderen Fassung
//   3. Peak: alle Teams der Global-Liste und der Standard-Aufbau jeder Karte
//   4. Potentials und Resonanz: „JP“ und „nur Global“ kommen aus dem Release-Plan (hfhInGlobal in wiki/lib/relorder.js) und sagen heute und bei jedem geplanten Global-Banner dasselbe wie der Rechenkern
//   5. Was noch kommt: „Für dich“, Vergleich, „Wie gut ist er?“ und Banner-Zeitplan nennen für jede Karte ohne Termin denselben geschätzten Tag wie das Wissen des Bots, und „Worauf sparen?“ lässt keine
//      SP aus. Dort fehlten neun, von Suna (Fireworks Festival) bis Yamaguchi (Halloween): Sie lagen schon in den Global-Dateien und galten deshalb nicht als „kommt noch“
// Run: node tools/cc/nur-global-test.cjs   (ohne Browser, rund 2 s; anderer Ordner: HUB=<Hub-Ordner>)
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.resolve(process.env.HUB || path.join(__dirname, '..', '..')), at = process.argv.indexOf('--root'); if (at < 0) process.argv.push('--root', ROOT); process.env.HUB = ROOT;
const lies = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), da = f => fs.existsSync(path.join(ROOT, f)), sandbox = f => { const w = {}; new Function('window', lies(f))(w); return w; };
let fail = 0; const ok = (liste, was) => { const l = [...new Set(liste)]; if (l.length) fail++; console.log(l.length ? `FAIL ${was}: ${l.slice(0, 6).join('; ')}${l.length > 6 ? ` und ${l.length - 6} weitere` : ''}` : `ok   ${was}`); };
const html = da('tools/cc-seite.cjs') ? require(path.join(ROOT, 'tools/cc-seite.cjs'))(lies) : lies('cc/index.html'), C = require(path.join(ROOT, 'tools/reso/lib.cjs')).loadCC(), P = require(path.join(ROOT, 'tools/peak/seite.cjs'))(['peak-tier-data-v2.js']);
const json = (re, was) => { const m = html.match(re); if (!m) throw new Error('cc/index.html: ' + was + ' nicht gefunden'); return JSON.parse(m[1]); };

// was es in Global gibt: H = Rechenkern der Seite, D = seine Daten, bis = so weit in der Reihenfolge der SP-Karten (ohne Angabe: heute)
const regeln = (H, D) => {
  const name = id => D.charById[id] ? D.charById[id].name + (D.charById[id].rarity === 'SP' ? '' : ' ' + D.charById[id].rarity) : 'Karte ' + id, von = new Map(D.characters.map(c => [c.name.toUpperCase(), c.id]));
  const karte = (id, bis) => { const i = H.SP_ORDER.indexOf(+id); return i >= 0 && bis != null ? i <= bis : H.isGlobal(+id); };
  const memory = (id, bis) => { const m = D.memById[id], wer = m && von.get(m.name.split(':').slice(1).join(':').trim().toUpperCase()); return !wer || karte(wer, bis); };   // „ATK Boost: SHOYO HINATA (Sakura)“ kommt mit Hinata (Sakura)
  const coach = c => !c || !c.id || !(H.GL_MISSING_COACH || {})[c.id], cname = id => 'Coach ' + ((D.coaches.find(x => x.id === +id) || {}).name || id);
  // alle Fehler eines Teams; bank = false: nur, wer spielt
  const team = (t, {bis, bank = true} = {}) => { const spielt = new Set([...Object.values(t.slots), t.libero, ...(t.subs || []).map(s => ({id: +s.in}))].filter(Boolean).map(p => +p.id)), out = [];
    for (const p of [...Object.values(t.slots), t.libero, ...(t.bench || [])].filter(Boolean)) { if (!bank && !spielt.has(+p.id)) continue; if (!karte(p.id, bis)) out.push(name(p.id)); if (p.memory && p.memory.id && !memory(p.memory.id, bis)) out.push(`${name(p.id)} mit Memory ${D.memById[p.memory.id].name}`); }
    if (!coach(t.coach)) out.push(cname(t.coach.id)); return out; };
  return {name, karte, memory, coach, cname, team}; };
const cc = regeln(C.HFH, C.D), pk = regeln(P.HFH, P.D);

// 1. Wurzel
{ const jetzt = Date.now(), raus = new Set((sandbox('wiki/lib/release.js').HFH_REL.gl || []).filter(b => b.s && Date.parse(b.s + 'Z') <= jetzt).flatMap(b => b.c || []));
  for (const [wo, H, D, g] of [['CC-Kern', C.HFH, C.D, cc], ['Peak', P.HFH, P.D, pk]]) {
    ok(D.characters.filter(c => ['SP', 'UR'].includes(c.rarity) && H.isGlobal(c.id) && !raus.has(c.id)).map(c => g.name(c.id)), `${wo}: jede SP- und UR-Karte, die als Global gilt, hatte dort laut Release-Plan schon ein Banner`);
    const wiki = JSON.stringify(Object.keys(JSON.parse((/HFH_COACH_JP = (\{[^}]*\})/.exec(lies('wiki/lib/wiki.js')) || [0, '{}'])[1].replace(/(\d+):/g, '"$1":'))).sort()); ok(JSON.stringify(Object.keys(H.GL_MISSING_COACH || {}).sort()) === wiki ? [] : [`Kern ${Object.keys(H.GL_MISSING_COACH || {}).join(', ') || 'keine'}, Wiki ${wiki}`], `${wo}: dieselben Coaches fehlen in Global wie im Wiki`); }
  ok(JSON.stringify(Object.keys(C.HFH.GL_MISSING || {})) === JSON.stringify(Object.keys(P.HFH.GL_MISSING || {})) ? [] : ['HFH.GL_MISSING ist verschieden'], 'CC und Peak halten dieselben Karten ohne SP für „nur Japan“'); }

// 2. Club Contest
const G = ['b_g_r', 'b_g_p', 'b_g_q', 'b_g_b'];
ok([...html.matchAll(/^const BEST_B_G_([RPQB]) = (\{.*\});$/gm)].flatMap(m => cc.team(JSON.parse(m[2])).map(x => `${m[1]}: ${x}`)).concat((html.match(/^const BEST_B_G_[RPQB] = \{/gm) || []).length === 4 ? [] : ['nicht vier Teams gefunden']), 'Beste Teams: Karten, Memories und Coaches');
{ const W = json(/^const BEST_WHY = (\{.*\});$/m, 'BEST_WHY'); ok(G.flatMap(k => W[k].rows.flatMap(r => [...(r.al || []).map(a => a[0]), r.ai].filter(id => id != null && !cc.karte(id)).map(id => `${k}: ${cc.name(id)}`))), 'Beste Teams: „Guter Ersatz“'); }
{ const T = json(/root\.HFH\.COACH_CMP = (\{.*\}); \}\)/, 'HFH.COACH_CMP').tabs; ok(G.flatMap(k => Object.values(T[k].modes).flatMap(m => Object.keys(m).filter(id => !cc.coach({id})).map(id => `${k}: ${cc.cname(id)}`))), 'Beste Teams: „Coach im Vergleich“'); }
{ const T = json(/root\.HFH\.MEM_CMP = (\{.*\}); \}\)/, 'HFH.MEM_CMP').tabs; ok(G.flatMap(k => Object.values(T[k].mem).flatMap(x => [x.id, ...Object.values(x.modes).flatMap(m => Object.keys(m.alts || {}))].filter(id => id && !cc.memory(+id)).map(id => `${k}: ${C.D.memById[id].name}`))), 'Beste Teams: Memory-Vergleich'); }
{ const S = json(/^HFH\.SOON = (\{.*\});?\s*$/m, 'HFH.SOON'); ok(Object.entries(S.tl).flatMap(([o, l]) => l.filter(e => e.b >= S.now).flatMap(e => { const bis = Math.max(e.a, S.now), von = `${o} ab ${cc.name(C.HFH.SP_ORDER[e.a])}`;   // was vorher war, ist Geschichte: diese Teams stammen aus älteren Suchen
    return [...[...e.s, ...e.e, e.li, ...(e.x || [])].filter(id => id && !cc.karte(id, bis)).map(id => `${von}: ${cc.name(id)}`), ...Object.values(e.mm || {}).filter(id => !cc.memory(id, bis)).map(id => `${von}: ${C.D.memById[id].name}`), ...(cc.coach({id: e.c && e.c.id || e.c}) ? [] : [`${von}: Coach`])]; })), '„Bald in Global“: jedes Team nur mit dem, was es zu dem Zeitpunkt gibt'); }
ok(C.TIER2.gl.filter(x => !cc.karte(x.id)).map(x => cc.name(x.id)), 'Tierliste: Karten');
ok(Object.entries(C.PTEAM.gl.T).flatMap(([id, per]) => [...(cc.karte(id) ? [] : [`Teams um ${cc.name(id)}`]), ...Object.keys(per).flatMap(sp => cc.team(require(path.join(ROOT, 'tools/reso/lib.cjs')).ptTeam(C, 'gl', id, sp)))]), 'Bestes Team je Spieler: Karten, Memories und Coaches');

{ const f = (html.match(/^function memChar\(m\) \{[\s\S]*?^\}$/m) || [''])[0], g = (html.match(/^const ownMemId = .*$/m) || [''])[0], D = C.D;   // die Funktion der Seite, ohne die Seite
  const own = f && g ? new Function('D', 'ch', `const memCharCache = {}; ${f}\n${g}\nreturn ownMemId;`)(D, id => D.charById[id]) : () => 0, nach = m => m.name.split(':').slice(1).join(':').trim().toUpperCase();
  ok(D.characters.flatMap(c => { const m = D.memories.find(x => nach(x) === c.name.toUpperCase()), id = own(c.id); return (m ? m.id : null) === id ? [] : [`${cc.name(c.id)} bekommt ${id ? D.memById[id].name : 'keine'}`]; }), 'Team Coach und Verbessern: „seine Memory“ ist die, die nach genau dieser Karte heißt'); }

// 3. Peak
for (const [s, was] of [['atk', 'Angriff'], ['def', 'Abwehr']]) { const l = P.M[s].filter(x => x.global && !x.hist); ok(l.flatMap(x => pk.team(x.team).map(y => `${x.src}: ${y}`)), `Peak, Global-Liste ${was} (${l.length} Teams): Karten, Memories und Coaches`); }

{ const b = P.M.builds || {}; ok(Object.keys(b).filter(id => pk.karte(id) && b[id].memory && !pk.memory(b[id].memory.id)).map(id => `${pk.name(id)} mit Memory ${P.D.memById[b[id].memory.id].name}`), 'Peak, Standard-Aufbau der Karten: Memories'); }
{ const T = P.HFH.PEAK_TIER, l = T && T.list || []; ok((l.length ? [] : ['keine Karten gefunden']).concat(l.filter(x => x.g && !pk.karte(x.id)).map(x => pk.name(x.id))), 'Peak-Tierliste: in Global gemessen sind nur Karten, die es dort gibt'); }

// 4. Potentials und Resonanz
{ const w = {HFH_REL: sandbox('wiki/lib/release.js').HFH_REL}, jetzt = Date.now(), H = C.HFH, weg = []; new Function('window', lies('wiki/lib/relorder.js'))(w);
  for (const t of [jetzt, ...new Set(w.HFH_REL.gl.map(b => Date.parse(b.s + 'Z')).filter(x => x > jetzt))]) { const bis = H.SP_ORDER.indexOf(H.globalLastAt(t, w.HFH_REL)), fehlt = H.glMissingAt ? H.glMissingAt(t, w.HFH_REL) : {};
    for (const c of C.D.characters) { const i = H.SP_ORDER.indexOf(c.id), kern = i >= 0 ? i <= bis : !fehlt[c.id]; if (!w.hfhInGlobal || w.hfhInGlobal(c.id, t) !== kern) weg.push(`${new Date(t).toISOString().slice(0, 10)}: ${cc.name(c.id)}, Kern sagt ${kern ? 'Global' : 'nur Japan'}`); } }
  ok(weg, 'Release-Plan und Rechenkern nennen heute und bei jedem geplanten Global-Banner dieselben Karten');
  for (const [d, was] of [['pot', 'Potentials'], ['reso', 'Resonanz']]) { const h = lies(d + '/index.html'), l = ['wiki/lib/release.js', 'wiki/lib/relorder.js', 'app.js'].map(f => h.indexOf(f)); ok(l[0] > 0 && l[0] < l[1] && l[1] < l[2] && /hfhInGlobal\(/.test(lies(d + '/app.js')) ? [] : [`${d}/app.js nimmt noch den gespeicherten Merker`], `${was}: „JP“ kommt aus dem Release-Plan`); }
  ok(sandbox('reso/data.js').RESO.cc.gl.filter(x => !cc.karte(x.id)).map(x => cc.name(x.id)), 'Resonanz: Global-Liste'); }
// 5. Was noch kommt
{ const REL = sandbox('wiki/lib/release.js').HFH_REL, me = sandbox('me/data.js').HFHME, soll = new Map(JSON.parse(lies('discord/wissen.json')).hub.release.filter(r => !r.gl && r.glEst).map(r => [r.id, r.glEst])), heute = new Date().toISOString().slice(0, 10), weg = [], fehlt = [];
  const V = require(path.join(ROOT, 'me/vergleich-kern.js')), S = require(path.join(ROOT, 'me/sparen.js')), est = new Map(me.rel.est), plan = new Map(require(path.join(ROOT, 'wiki/lib/bantimeline.js')).model(REL, heute, me.rel.lag).est.neu.map(x => [x.id, x.d])), W = (sandbox('wiki/lib/staerke-daten.js').HFH_STAERKE || {}).soon || {};
  if (!soll.size) weg.push('keine Karte ohne Termin gefunden');
  for (const [id, tag] of soll) { for (const [wo, x] of [['„Für dich“', est.get(id)], ['Vergleich', V.release(id, {D: me, reg: 'gl', now: Date.now()}).date], ['„Wie gut ist er?“', (W[id] || [])[0]], ['Banner-Zeitplan', plan.has(id) ? plan.get(id) : tag]]) if (x !== tag) weg.push(`${cc.name(id)}: ${wo} ${x || 'nichts'}, Bot ${tag}`);
    if (C.D.charById[id].rarity === 'SP' && !S.upcoming(me, 'gl', new Date(Date.parse(tag) - 864e5)).some(c => c.id === id)) fehlt.push(cc.name(id)); }
  ok(weg, `Geschätzter Global-Start: überall derselbe Tag (${soll.size} Karten)`); ok(fehlt, '„Worauf sparen?“ zeigt jede kommende SP'); }
console.log(fail ? `\n${fail} Fehler` : '\nall ok'); process.exit(fail ? 1 : 0);
