/* Peak Challenge – "Best potentials & memories for this team" under the lineup (22.12.2026, Emder: many players complain about
 * the Peak potentials; everyone should build his team and let the page work out the best potentials and memories for exactly
 * that team, from the inventory and in general).
 * The Peak side of the shared calculation ../hub/teamfit.js and its display ../hub/teamfit-ui.js (the CC simulator uses the same
 * two files through cc/teamgear.js):
 * - "Your team" of the tab Aufstellung as the page plays it. Attack: with its subs (up to 4) against the top 5 defenses of the
 *   chosen server. Defense: without a sub plan against the top 5 attack teams. Quick Win counts like in the Team Coach.
 * - general builds: sets and main stats of the Peak card page (peak-pot-data.js), substats in the Club Contest order of the card
 *   (pot/data.js) because Peak alone cannot tell them apart for most cards; the meta build joins the race as a challenger.
 *   General memory: the Peak card page's one, where Peak measures no difference the Club Contest one (like the card pages).
 * - inventory: the pieces and memories of the tab Inventar (localStorage peak.inv), only in the profile "Mein Account".
 * - matches on workers with the page's own engine (the inline bundle, the PvP script and the data script).
 * Needs in peak/index.html (hub only, keep with the next Peak build from the PC sources): the line
 *   HFH.peakGearApi = {S, D, META, INVM, store, ch, short, headOf, ranking, withCheer, teamRating, rulesNow, engineTeam, render, saveTeams, markChanged};
 * before init() and the tag <script src="peak-gear.js?v=3"></script>. Works on its own otherwise (watches #view). */
(function () {
'use strict';
const A = window.HFH && HFH.peakGearApi; if (!A) return;
const {S, D, META, INVM, store, ch, short, headOf, ranking, withCheer, teamRating, rulesNow, engineTeam, render, saveTeams, markChanged} = A;
const clone = o => JSON.parse(JSON.stringify(o));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const lang = () => S.lang === 'de' ? 'de' : 'en', T = (d, e) => lang() === 'de' ? d : e;
const files = new Map();
const load = url => {
  if (!files.has(url)) files.set(url, new Promise((ok, fail) => {
    const el = document.createElement(url.indexOf('.css') > 0 ? 'link' : 'script');
    el.onload = () => ok(el); el.onerror = () => { files.delete(url); fail(new Error(url)); };
    if (el.tagName === 'LINK') { el.rel = 'stylesheet'; el.href = url; } else el.src = url;
    document.head.append(el);
  }));
  return files.get(url);
};
const members = t => t ? [...Object.values(t.slots || {}), t.libero, ...(t.bench || [])].filter(Boolean) : [];
const full = t => !!t && [1, 2, 3, 4, 5, 6].every(i => t.slots && t.slots[i] && ch(t.slots[i].id));
const QW = (HFH.PVP && HFH.PVP.quickWinRatio) || 1.15, TOP = 5;
// the page's engine for a worker: the bundle and the PvP match (inline scripts of this page) and the game data, which the worker loads from
// their own file (peak/data/raw.<hash>.js, tools/peak-schlank.py; already in the browser cache). window.HFH_RAW of the page would not do: loadData() adds to it.
function workerSrc() {
  const find = mark => { const s = [...document.scripts].find(x => !x.src && x.textContent.slice(0, 400).indexOf(mark) >= 0); return s ? s.textContent : null; };
  const raw = document.querySelector('script[src^="data/raw."]');
  // a worker has no release plan: what the page made of it goes along, or the same team would play with other values there from the day a new card is out in Global
  const state = `HFH.GLOBAL_LAST = ${JSON.stringify(HFH.GLOBAL_LAST)}; HFH.GL_MISSING = ${JSON.stringify(HFH.GL_MISSING)};`;
  const srcs = [find('window.HFH = window.HFH || {};'), state, find('HFH Peak Challenge – PvP match'), raw ? 'importScripts(' + JSON.stringify(raw.src) + ')' : find('window.HFH_RAW = ')];
  return srcs.every(Boolean) ? {srcs, dataJson: null} : null;
}
// the card pages' builds
function ccGuide(p) {
  const G = window.POTP, c = G && G.chars.find(x => +x.id === +p.id), b = (c && c.b) || {}, g = b.r4 || b.r2 || b.r0;
  if (!g || !g.s4) return null;
  const rolls = {}; (g.subs || []).slice().sort((x, y) => y[1] - x[1]).slice(0, 4).forEach((x, i) => { rolls[x[0]] = i ? 6 : 30; });
  const grp = (G.groups || {})[g.two] || [], out = {set4: g.s4, set2: grp.find(x => x !== g.s4) || grp[0] || g.s4, II: g.II, IV: g.IV, VI: g.VI, lvl: 12, rolls};
  if (g.I) out.I = g.I;
  return out;
}
const metaPot = p => { const b = META.builds && META.builds[p.id]; return b && b.pot && b.pot.set4 ? clone(b.pot) : null; };
function guidePot(p) {
  const g = ((window.PEAK_POT || {}).chars || {})[p.id], cc = ccGuide(p);
  if (!g || !g.s4) return metaPot(p) || cc;
  const out = {set4: g.s4, set2: g.s2 || g.s4, II: g.II, IV: g.IV, VI: g.VI, lvl: 12, rolls: cc ? cc.rolls : (metaPot(p) || {}).rolls || {}};
  if (g.I) out.I = g.I;
  return out;
}
const memChar = (() => { const m = {}; return x => { if (x.id in m) return m[x.id]; const n = x.name.toUpperCase(); let best = null;
  for (const c of D.characters) { const cn = c.name.toUpperCase(); if (n.includes(cn) && (!best || cn.length > best.name.length)) best = c; } return (m[x.id] = best); }; })();
const memOk = m => !!m && m.rarity !== 'R' && (S.pool === 'japan' || !memChar(m) || HFH.isGlobal(memChar(m).id));
function guideMem(p) {
  const M = window.POT_MEM || {}, pk = (M.p || {})[p.id], cc = (M.c || {})[p.id], ids = x => ((x && x.t5) || []).map(y => +y[0]);
  // Peak measures a memory only where playing without one clearly loses; elsewhere the Club Contest order comes first
  const counts = pk && pk.n5 && -pk.n5[0] > Math.max(0.05, 2 * pk.n5[1]);
  return [...new Set(counts ? [...ids(pk), ...ids(cc)] : [...ids(cc), ...ids(pk)])].filter(id => memOk(D.memById[id]));
}
const invData = () => { const v = (S.prof === 'acc' && store.get('inv', null)) || {}; return {pots: (Array.isArray(v.pots) ? v.pots : []).filter(p => p && p.uid && HFH.POT_SLOTS.includes(p.slot) && HFH.POT_SETS.includes(p.set)), mems: v.mems || {}}; };
const fieldOf = side => { const rk = ranking(); return side === 'd' ? rk.atk.slice(0, TOP).map(x => withCheer(META.atk[x.i].team)) : rk.def.slice(0, TOP).map(x => withCheer(META.def[x.j].team)); };
const forEngine = (t, side) => { const X = engineTeam(t); X.subs = side === 'd' ? [] : (X.subs || []).slice(0, 4); return X; };
function makeEnv(side) {
  const team = forEngine(S.mine, side), opps = fieldOf(side), rules = rulesNow(), rO = opps.map(o => teamRating(o));
  const qwMemo = new Map();
  const qw = t => { const k = JSON.stringify(members(t).map(p => [p.id, p.pot, p.memory])); if (!qwMemo.has(k)) { const r = teamRating(t); qwMemo.set(k, rO.map(o => r > 0 && o > 0 && (side === 'd' ? o >= r * QW : r >= o * QW))); } return qwMemo.get(k); };
  const iv = invData(); let inv = null;
  if (iv.pots.length || Object.keys(iv.mems).length) inv = {pieces: iv.pots, potOf: ps => INVM.potOf(ps),
    mems: new Map(Object.entries(iv.mems).filter(([id]) => D.memById[+id]).map(([id, t]) => [+id, {lv: Math.max(1, Math.min(5, Math.round(+t || 1))), n: 1}]))};
  return {mode: 'peak', unit: 'pts', HFH, D, worker: workerSrc, team, qw, inv,
    job: {side, opps: opps.map(o => JSON.stringify(o)), rules, target: +rules.target || 5},
    guidePot, guideMem, extraPots: p => [metaPot(p), ccGuide(p)].filter(Boolean),
    mems: p => D.memories.filter(m => m.pos === ch(p.id).pos && memOk(m)).map(m => m.id)};
}
// put a result on "Your team" (simulator only); returns the way back
function apply(which, R) {
  const before = clone(S.mine), name = S.mineName;
  for (const P of R.players) { const p = members(S.mine).find(x => +x.id === +P.id); if (!p) continue;
    if (which === 'ideal') { p.pot = P.ideal.pot ? clone(P.ideal.pot) : null; p.memory = P.ideal.memory ? clone(P.ideal.memory) : null; }
    else if (P.inv) { if (P.inv.changed) p.pot = P.inv.pot ? clone(P.inv.pot) : null; p.memory = P.inv.memory ? clone(P.inv.memory) : null; } }
  markChanged('mine'); render();
  return () => { S.mine = before; S.mineName = name; S.result = null; saveTeams(); render(); };
}
let ctl = null;
function controller() {
  if (ctl) return ctl;
  ctl = HFHTeamFitUI.create({
    mode: 'peak', lang, apply,
    sides: [['a', 'Angriff', 'Attack'], ['d', 'Abwehr', 'Defense']],
    ready: () => full(S.mine) ? null : T('Stell zuerst sechs Spieler auf.', 'Put six players on the court first.'),
    teamKey: () => JSON.stringify([S.mine ? engineTeam(S.mine) : null, S.pool]),
    teamLine: () => S.mine ? members(S.mine).map(p => esc(short(p.id))).join(' · ') : '',
    nPlayers: () => 8,
    hasInv: () => { const v = invData(); return v.pots.length > 0 || Object.keys(v.mems).length > 0; },
    invHint: () => T('Für „aus deinem Inventar“ trag unter „Inventar“ deine Teile und Memories ein (oder hol dein Konto aus dem HFH Client). Ohne sie rechnet die Seite nur „allgemein“.', 'For “from your inventory” enter your pieces and memories under “Inventory” (or take your account from the HFH Client). Without them the page only calculates “in general”.'),
    // peak-inv.js kommt nach dem ersten Blick und ist beim ersten Antippen vielleicht noch nicht da, peak-pot-data.js nur nach einem Fehler (tools/peak/lader.js)
    load: () => Promise.all([load('/pot/data.js'), load('/pot/mem-data.js'), window.PEAK_POT || !HFH.lazy ? null : HFH.lazy('peak-pot-data.js').catch(() => null), INVM.potOf || !HFH.lazy ? null : HFH.lazy('peak-inv.js').then(HFH.invDa)]),
    makeEnv: async side => makeEnv(side),
    name: id => short(id), memName: id => (D.memById[id] || {}).name || String(id),
    head: id => { try { return headOf(id); } catch (e) { return ''; } },
    opponents: side => side === 'd' ? T(`als Abwehr ohne Wechselplan gegen die ${TOP} besten Angriffsteams (${S.pool === 'japan' ? 'Japan' : 'Global'})`, `as the defense without a sub plan against the top ${TOP} attack teams (${S.pool === 'japan' ? 'Japan' : 'Global'})`)
      : T(`als Angriff mit deinen Wechseln gegen die ${TOP} besten Verteidigungen (${S.pool === 'japan' ? 'Japan' : 'Global'})`, `as the attack with your subs against the top ${TOP} defenses (${S.pool === 'japan' ? 'Japan' : 'Global'})`)
  });
  return ctl;
}
// the box sits between the lineup and the result of "Simulieren"; the page redraws #view often, so it is put back each time
let loading = null;
function inject() {
  const v = document.getElementById('view'), app = document.getElementById('app');
  if (!v || !app || app.dataset.tab !== 'pk-match' || v.querySelector('#tfHost')) return;
  const res = v.querySelector('#results'); if (!res) return;
  const host = document.createElement('section'); host.id = 'tfHost'; host.className = 'tf'; host.setAttribute('data-noi18n', '');
  res.parentNode.insertBefore(host, res);
  loading = loading || Promise.all([load('/hub/teamfit.css?v=1'), load('/hub/teamfit.js?v=3'), load('/hub/teamfit-ui.js?v=2')]);
  loading.then(() => { if (host.isConnected) controller().attach(host); }, () => { loading = null; host.remove(); });
}
let queued = false;
const later = () => { if (queued) return; queued = true; Promise.resolve().then(() => { queued = false; inject(); }); };
const start = () => { const v = document.getElementById('view'); if (!v) return; new MutationObserver(later).observe(v, {childList: true}); inject(); };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
HFH.peakGear = {makeEnv, workerSrc, controller: () => ctl};
})();
