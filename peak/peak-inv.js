/* Peak Challenge – inventory (12.11.2026), like the CC-Simulator's menu page "Inventar": tabs Spieler, Memories and
 * Potentials (player list, potential wheel, slots I to VI, gold tiles, sort, filter, piece window with equip, unequip, lock,
 * edit and delete, new pieces by hand or from screenshots with HFH.POTREAD). It uses the CC-Simulator's CSS classes.
 * The Peak page has its own address, so it cannot read the CC-Simulator's browser storage: the inventory comes from the
 * HFH-Bot's scan file (the same file as "Scan-Datei laden" in the CC-Simulator), from your team (Export / Import) or by hand.
 * Stored in localStorage "peak.inv": {own: [ids], mems: {id: tier}, roster: {id: {lv, skill, memory}}, pots: [pieces], scan}.
 * A piece: {uid, slot, set, lv, main, rolls: {key: n}, char: wearer id or null, lock}. A player's potentials in the match are
 * the pieces he wears (like the game). HFH.peakInv(api) returns {html, bind, owns, build, count, ...}. */
(function (root) {
'use strict';
const HFH = root.HFH;
HFH.peakInv = function (api) {
const {D, esc, ch, store, posIcon, ROLE_COL, SCHOOL_COL, specStack, baseName, fmt, toast, tr} = api;
const clone = o => JSON.parse(JSON.stringify(o));
const RAR_ORDER = {SP: 0, UR: 1, SSR: 2, SR: 3, R: 4, N: 5};
// release order (hfh-builder's player bank, oldest first), as in the CC-Simulator's player selection
const REL_IDX = {}; (HFH.BUILDER_ORDER || []).forEach((id, i) => { REL_IDX[id] = i; });
const relIdx = id => REL_IDX[id] ?? 9999;
const memRel = m => relIdx(m.id % 10000);   // Memories nach Erscheinen ihres Charakters (20.12.2026)
const short = id => ch(id) ? HFH.shortName(ch(id).name) : '?';

// ---------------------------------------------------------------- potentials: the CC-Simulator's helpers
const POT_SUBKEYS = [...HFH.POT_BASIC.flatMap(s => [s + 'Flat', s + 'Pct']), ...HFH.POT_SEC];
const POT_STAT_NAME = {Power: 'Power Attack', Quick: 'Quick Attack', Set: 'Set', Serve: 'Serve', Receive: 'Receive', Block: 'Block', Save: 'Save', Awareness: 'Awareness', Reflex: 'Reflex', Strength: 'Strength', Spirit: 'Spirit', AtkTech: 'Attack Technique', DefTech: 'Defense Technique'};
const potKeyName = k => { const m = String(k).match(/^(\w+?)(Flat|Pct)$/); return m ? POT_STAT_NAME[m[1]] + (m[2] === 'Pct' ? ' %' : '') : POT_STAT_NAME[k] || k; };
const potMainOf = (slot, pc) => slot === 'I' ? HFH.setStat(pc.set) : HFH.POT_FIXED[slot] || pc.main || HFH.POT_MAIN[slot][0];
const potMainKey = (slot, st) => HFH.POT_FLATSLOT[slot] ? st + 'Flat' : HFH.POT_SEC.includes(st) ? st : st + 'Pct';
const LOC = () => ({de: 'de-DE', en: 'en-US', fr: 'fr-FR', es: 'es-ES', pt: 'pt-BR'}[api.lang()] || 'de-DE');
const potValTxt = (k, v) => /Flat$/.test(k) ? '+' + fmt(Math.round(v)) : '+' + (Math.floor(v * 100 + 1e-6) / 100).toLocaleString(LOC(), {maximumFractionDigits: 2}) + (api.lang() === 'en' ? '%' : ' %');
const potMaxRolls = lv => 4 + Math.floor((+lv || 0) / 3);
const potUsed = d => Object.values(d.subs || {}).reduce((a, n) => a + (+n || 0), 0);
const pieceStats = p => {
  const flat = !!HFH.POT_FLATSLOT[p.slot], st = potMainOf(p.slot, p);
  return [[potMainKey(p.slot, st), HFH.potMain(st, p.lv, flat)], ...Object.entries(p.rolls || {}).map(([k, n]) => [k, HFH.potSubBase(k) * n])];
};
function potCalc(slots) {
  const buff = {}, sets = {}, add = (k, v) => { if (v) buff[k] = (buff[k] || 0) + v; };
  slots.forEach((pc, i) => {
    if (!pc || !pc.set) return;
    const slot = HFH.POT_SLOTS[i], st = potMainOf(slot, pc), lv = Math.max(0, Math.min(12, Math.round(+pc.lv || 0)));
    sets[pc.set] = (sets[pc.set] || 0) + 1;
    add(potMainKey(slot, st), HFH.potMain(st, lv, !!HFH.POT_FLATSLOT[slot]));
    for (const [k, n] of Object.entries(pc.subs || {})) add(k, HFH.potSubBase(k) * (+n || 0));
  });
  for (const k of Object.keys(buff)) buff[k] = /Flat$/.test(k) ? Math.round(buff[k]) : Math.round(buff[k] * 100) / 100;
  const order = Object.entries(sets).sort((a, b) => b[1] - a[1]);
  const four = order.find(([, n]) => n >= 4), set4 = four ? four[0] : null;
  const two = order.find(([k, n]) => n >= 2 && k !== set4) || (four && four[1] >= 6 ? four : null);
  return {set4, set2: two ? two[0] : null, sets, buff};
}
const toCircle = p => { const pc = {uid: p.uid, set: p.set, lv: p.lv, subs: Object.assign({}, p.rolls)}; if (HFH.POT_MAIN[p.slot] && p.slot !== 'I') pc.main = p.main; return pc; };
// up to six pieces as a player's potentials, the way the engine reads them (HFH.applyPotential: buff and sets)
function potOf(pieces) {
  const slots = HFH.POT_SLOTS.map(s => { const p = pieces.find(x => x && x.slot === s); return p ? toCircle(p) : null; });
  if (!slots.some(Boolean)) return null;
  const r = potCalc(slots);
  return {set4: r.set4, set2: r.set2, sets: r.sets, buff: r.buff, slots, src: 'circle', own: true};
}
const IV_SETS = ['Assist Receive', 'Supreme Receive', 'Forceful Guard', 'Precise Serve', 'Precise Set', 'Power Vibe', 'Power Rise', 'Rapid Quick Attack', 'Sharp Sense', 'Precise Block', 'Block Movement', 'Morale Surge', 'Awareness EnH.', 'Setter Dump', 'Status EnH.'];
const IV_SET_NAME = {'Status EnH.': 'Status Enhancement', 'Awareness EnH.': 'Awareness Enhancement'};
const ivSetName = s => IV_SET_NAME[s] || s;
const IV_SET_DESC = {'Assist Receive': 'Enhanced Spike', 'Supreme Receive': 'Enhanced Receive', 'Forceful Guard': 'Defensive Critical enhances power', 'Precise Serve': 'Enhanced Serve',
  'Precise Set': 'Enhanced Set', 'Power Vibe': 'Enhanced Power Spike', 'Power Rise': 'Enhanced Power Spike', 'Rapid Quick Attack': 'Increases Quick Attack stat', 'Sharp Sense': 'Enhanced Quick Spike',
  'Precise Block': 'Increases Block stat', 'Block Movement': 'Enhanced Block', 'Morale Surge': 'Enhance offense during [Team Morale Awakening]', 'Awareness EnH.': 'Enhance awareness upon deployment',
  'Setter Dump': 'Enhance Setter Dump', 'Status EnH.': 'Stamina enhances offense'};
const IV_LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>';
const IV_UNLOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 7.7-1.5"/></svg>';
const IV_PIC = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="m4 17 5-4.5 3.5 3 3-2.5L20 17"/></svg>';
const IV_FILT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>';
const IV_SORT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M5 16l3 3 3-3M16 19V5M13 8l3-3 3 3"/></svg>';
const NAV_L = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6 8.5 12l6 6"/></svg>', NAV_R = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 6l6 6-6 6"/></svg>';
const AI_X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17"/></svg>';
const AI_GEAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/></svg>';
const MEM_COL = {attack: '#ff7a3d', quick: '#a06bff', receive: '#22b07a', block: '#3d7ef0', set: '#e0a21c', serve: '#ff5d8f', aware: '#2fb4cc', defense: '#5b6fe0', stats: '#d9a400'};
const ivNoF = () => ({sets: [], lock: 'all', where: 'all', who: ''});
const IV_SORTS = [['lvD', 'Stufe ↓'], ['lvA', 'Stufe ↑'], ['set', 'Set'], ['new', 'Neueste']];

// the game's pictures as CSS classes (art.js: HFH.POTIMG), once
let cssEl = null;
function invCss() {
  const I = HFH.POTIMG; if (cssEl || !I) return;
  const u = s => `url("${s}")`, r = [`.ivx-outer{background-image:${u(I.outer)}}`, `.ivx-ssr{background-image:${u(I.ssr)}}`, `.ivx-empty{background-image:${u(I.empty)}}`,
    `.ivx-ring{background-image:${u(I.ring)}}`, `.ivx-ball{background-image:${u(I.ball)}}`, `.ivx-man{background-image:${u(I.man)}}`];
  I.f.forEach((s, j) => r.push(`.ivx-f${j}{background-image:${u(s)}}`));
  I.num.forEach((s, j) => r.push(`.ivx-n${j}{background-image:${u(s)}}`));
  HFH.POT_SETS.forEach((s, i) => { if (I.icon[s]) r.push(`.ivs${i}{background-image:${u(I.icon[s])}}`); });
  r.push('.rh:has(.pk-ivart){position:relative}.pk-ivart{position:absolute;left:-50%;right:-50%;top:-22%;height:300%;display:block;pointer-events:none}.pk-ivart .hp{position:absolute;display:block;z-index:1}.pk-ivart .fig{position:absolute;inset:0;width:100%;height:40%}');
  r.push('.pk-ivimp{margin:6px 0 2px}.pk-ivown{display:flex;gap:8px;align-items:center;margin:0 0 10px;font-weight:600}.pk-lvb{font-style:normal;font-size:11px;background:rgba(0,0,0,.55);color:#fff;padding:1px 5px;border-radius:5px}');
  cssEl = document.createElement('style'); cssEl.textContent = r.join('\n'); document.head.appendChild(cssEl);
}
const ivIc = s => 'ivs' + HFH.POT_SETS.indexOf(s);
// round faces: the Peak page has the court pictures (atlas img/half-*.webp), not the CC-Simulator's head photos
const head = c => `<span class="pk-ivart">${HFH.ART.half(c)}</span>`;
const ivLabel = p => `${ivSetName(p.set)} ${p.slot} +${p.lv}`;

// ---------------------------------------------------------------- the stored inventory
const uidNew = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const okPiece = q => q && HFH.POT_SLOTS.includes(q.slot) && HFH.POT_SETS.includes(q.set);
const normPiece = (q, wearer) => ({uid: q.uid || uidNew(), slot: q.slot, set: q.set, lv: Math.max(0, Math.min(12, Math.round(+q.lv || 0))), main: potMainOf(q.slot, q),
  rolls: Object.fromEntries(Object.entries(q.rolls || {}).filter(([k, n]) => POT_SUBKEYS.includes(k) && +n > 0).map(([k, n]) => [k, Math.min(6, Math.round(+n))])), char: wearer != null ? wearer : q.char != null ? +q.char || null : null, lock: !!q.lock});
function loadInv() {
  const v = store.get('inv', null) || {};
  const own = Array.isArray(v.own) ? [...new Set(v.own.map(Number))].filter(id => ch(id)) : [];
  const mems = {}; for (const [k, t] of Object.entries(v.mems || {})) if (D.memById[+k]) mems[+k] = Math.max(1, Math.min(5, Math.round(+t || 1)));
  const roster = {}; for (const [k, p] of Object.entries(v.roster || {})) if (ch(+k) && p && typeof p === 'object') roster[+k] = p;
  const pots = (Array.isArray(v.pots) ? v.pots : []).filter(okPiece).map(q => normPiece(q));
  return {own, mems, roster, pots, scan: v.scan || null};
}
const INVD = loadInv();
const save = () => store.set('inv', INVD);
// Konto aus dem Spiel (13.12.2026): a capture of the login packets ({hfhcap: 1}, HFH app or PC relay) -> scan file
// with ../scan/konto.js; the app leaves it in localStorage "hfh:konto:cap:peak" and this page takes it at the start.
let kontoLib = null;
function capToScan(cap) {
  kontoLib = kontoLib || Promise.all([
    root.HFHKonto ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = '../scan/konto.js?v=4'; s.onload = ok; s.onerror = () => no(new Error('scan/konto.js')); document.head.appendChild(s); }),
    fetch('../scan/data/capmap.json?v=2').then(r => { if (!r.ok) throw new Error('capmap.json'); return r.json(); })
  ]).then(([, map]) => map);
  kontoLib.catch(() => { kontoLib = null; });
  return kontoLib.then(map => root.HFHKonto.toScan(cap, map).scan);
}
setTimeout(async () => {
  let cap = null; try { cap = JSON.parse(localStorage.getItem('hfh:konto:cap:peak') || 'null'); } catch (e) { /* none */ }
  if (!cap || root.PEAK_PFX === 'peakh.') return;   // ist gerade ein Beitrag aus der Community offen, wartet das eigene Konto, bis er zu ist
  try { localStorage.removeItem('hfh:konto:cap:peak'); } catch (e) { /* ignore */ }
  try { IV.msg = tr('Scan geladen') + ': ' + scanImport(await capToScan(cap)); api.changed(); toast(tr('Scan geladen'), IV.msg); }
  catch (e) { toast(window.HFHKlar(e)); }
}, 1500);
const owns = id => INVD.own.includes(+id);
const ownMem = id => INVD.mems[+id] || 0;
// a character as the inventory knows him: level, skills, memory (only one you own and that fits his position)
const memFits = (id, m) => !!(m && ch(id) && m.pos === ch(id).pos);
function rosterOf(id) {
  const c = ch(id), r = INVD.roster[id] || {};
  const skill = {}; const mx = HFH.skillMaxOf(c);
  for (const k of ['S1', 'S2', 'S3', 'S4']) skill[k] = r.skill && r.skill[k] != null ? Math.max(0, Math.min(mx[k], Math.round(+r.skill[k]))) : mx[k];
  const m = r.memory && D.memById[+r.memory.id];
  return {lv: Math.max(1, Math.min(80, Math.round(+r.lv || 80))), stars: r.stars ? +r.stars : null, skill, memory: m && memFits(id, m) ? Object.assign({id: m.id, lv: Math.max(1, Math.min(5, ownMem(m.id) || +r.memory.lv || 5))}, +r.memory.level >= 1 && +r.memory.level < 80 ? {level: Math.round(+r.memory.level), unbroken: !!r.memory.unbroken} : null) : null};
}
const worn = id => INVD.pots.filter(p => p.char === +id);
// the player for the engine: his level, skills, memory and the pieces he wears
function build(id) {
  id = +id; const r = rosterOf(id), b = {id, lv: r.lv, skill: Object.assign({}, r.skill)};
  if (r.stars) b.stars = r.stars;
  if (r.memory) b.memory = Object.assign({}, r.memory);
  const pot = potOf(worn(id)); if (pot) b.pot = pot;
  return b;
}
const setRoster = (id, fn) => { const r = Object.assign({}, INVD.roster[id] || {}); fn(r); INVD.roster[id] = r; save(); };
const setOwn = (id, on) => { const i = INVD.own.indexOf(id); if (on && i < 0) INVD.own.push(id); if (!on && i >= 0) INVD.own.splice(i, 1); save(); };
// who wears a memory (one memory, one player, like the game)
const memWearers = () => { const m = new Map(); for (const id of INVD.own) { const r = INVD.roster[id]; if (r && r.memory && r.memory.id) m.set(+r.memory.id, id); } return m; };

// ---------------------------------------------------------------- imports
// The HFH-Bot's scan file ({hfhscan: 1, players, pots, memories, ...}): players with level, stars, skills, memory and the
// pieces they wear; the stored pieces; the memories with their tier. Like "Scan-Datei laden" in the CC-Simulator: only the
// parts the file has are replaced, rarities the scan did not read keep what was there.
function scanImport(o) {
  if (!o || +o.hfhscan !== 1) throw new Error(tr('Keine Scan-Datei des HFH-Bots'));
  const msg = [];
  const scanned = (list, rarOf) => { if (Array.isArray(o.only) && o.only.length) return new Set(o.only); const r = new Set(); for (const x of list) { const v = rarOf(x); if (v) r.add(v); } return r; };
  if (Array.isArray(o.players)) {
    const own = new Set(), wornNew = [];
    for (const x of o.players) {
      const id = +x.id, c = ch(id); if (!c) continue;
      own.add(id);
      const r = Object.assign({}, INVD.roster[id] || {});
      if (+x.lv > 0) r.lv = Math.max(1, Math.min(80, Math.round(+x.lv)));
      if (+x.stars > 0) r.stars = Math.max(1, Math.min(7, Math.round(+x.stars)));
      if (x.skills) {
        const sk = {}; for (const k of ['S1', 'S2', 'S3', 'S4']) if (x.skills[k] != null) sk[k] = Math.max(0, Math.round(+x.skills[k] || 0));
        if (+x.total > 0 && sk.S3 > 0 && ['S1', 'S2', 'S3', 'S4'].reduce((a, k) => a + (sk[k] || 0), 0) - sk.S3 === +x.total && c.rarity !== 'N') sk.S3 = 0;
        r.skill = Object.assign({}, r.skill, sk);
      }
      if ('memory' in x) { const m = x.memory && D.memById[+x.memory.id]; r.memory = m && memFits(id, m) ? {id: m.id, lv: Math.max(1, Math.min(5, Math.round(+x.memory.tier || +x.memory.lv || 1)))} : null;
        const ml = r.memory && x.memory.tier != null ? Math.round(+x.memory.lv || 0) : 0; if (ml >= 1 && ml < 80) r.memory.level = ml; if (ml && +x.memory.cap === ml && [20, 40, 60, 70].includes(ml)) r.memory.unbroken = true; }
      INVD.roster[id] = r;
      if (Array.isArray(x.pots)) x.pots.filter(okPiece).forEach(q => wornNew.push(normPiece(Object.assign({}, q, {uid: null}), id)));
    }
    const rs = scanned(o.players, x => (ch(+x.id) || {}).rarity);
    const keep = INVD.own.filter(id => { const c = ch(id); return c && !rs.has(c.rarity) && !own.has(id); });
    INVD.own = [...new Set([...keep, ...own])];
    // the pieces the scanned players wear replace what they wore here
    INVD.pots = INVD.pots.filter(p => !(p.char && own.has(p.char))).concat(wornNew);
    msg.push(`${own.size} ${tr('Spieler')}`);
  }
  if (Array.isArray(o.pots)) {
    const list = o.pots.filter(okPiece).map(q => normPiece(Object.assign({}, q, {uid: null, char: null})));
    INVD.pots = INVD.pots.filter(p => p.char).concat(list);
    msg.push(`${list.length} ${tr('Potentials im Inventar')}`);
  }
  if (o.memories && typeof o.memories === 'object') {
    const mm = {};
    for (const [k, v] of Object.entries(o.memories)) if (D.memById[+k]) mm[+k] = Math.max(1, Math.min(5, Math.round(+v || 1)));
    for (const id of INVD.own) { const r = INVD.roster[id]; if (r && r.memory && r.memory.id && mm[r.memory.id] == null) mm[r.memory.id] = r.memory.lv || 1; }
    const rm = scanned(Object.keys(o.memories), k => (D.memById[+k] || {}).rarity);
    for (const [k, v] of Object.entries(INVD.mems)) { const m = D.memById[+k]; if (m && !rm.has(m.rarity) && mm[k] == null) mm[k] = v; }
    INVD.mems = mm;
    msg.push(`${Object.keys(mm).length} ${tr('Memories')}`);
  }
  INVD.scan = o.date || new Date().toISOString().slice(0, 16).replace('T', ' ');
  save();
  return msg.join(' · ');
}
// your team (the Match page, e.g. loaded with "Export / Import" from the CC-Simulator) into the inventory: its players count as
// yours with their level, skills and memory, and the pieces of their potential circle become pieces they wear
function teamImport(T) {
  if (!T) return '';
  let n = 0, k = 0;
  for (const p of [...Object.values(T.slots || {}), T.libero, ...(T.bench || [])].filter(Boolean)) {
    const id = +p.id; if (!ch(id)) continue;
    n++; if (!owns(id)) INVD.own.push(id);
    const r = Object.assign({}, INVD.roster[id] || {});
    if (+p.lv > 0) r.lv = Math.round(+p.lv);
    if (p.skill) r.skill = Object.assign({}, p.skill);
    if (p.memory && D.memById[+p.memory.id] && memFits(id, D.memById[+p.memory.id])) { r.memory = Object.assign({id: +p.memory.id, lv: +p.memory.lv || 5}, p.memory.level ? {level: +p.memory.level, unbroken: !!p.memory.unbroken} : null); INVD.mems[+p.memory.id] = Math.max(INVD.mems[+p.memory.id] || 0, +p.memory.lv || 5); }
    INVD.roster[id] = r;
    const sl = p.pot && Array.isArray(p.pot.slots) ? p.pot.slots : null;
    if (sl && sl.some(x => x && x.set)) {
      INVD.pots = INVD.pots.filter(q => q.char !== id);
      sl.forEach((pc, j) => { if (!pc || !pc.set) return; const slot = HFH.POT_SLOTS[j]; INVD.pots.push(normPiece({slot, set: pc.set, lv: pc.lv, main: potMainOf(slot, pc), rolls: pc.subs || pc.rolls || {}}, id)); k++; });
    }
  }
  save();
  return `${n} ${tr('Spieler')}, ${k} ${tr('Teile')}`;
}

// ---------------------------------------------------------------- page state
const IV = {tab: store.get('invTab', 'chars'), char: store.get('invChar', null), slot: 'all', sort: store.get('invSort', 'lvD'), f: ivNoF(), fd: null, lim: 60, q: '',
  dlg: null, sel: null, del: false, form: null, ret: null, tray: [], fresh: new Set(),
  cq: '', conly: false, cpos: 'all', crar: new Set(), mq: '', monly: false, mpos: 'all', mrar: new Set(), pl: null, msg: ''};

// ---------------------------------------------------------------- the page
function html() {
  invCss();
  const tabs = [['chars', 'Spieler'], ['mems', 'Memories'], ['pot', 'Potentials']];
  const body = IV.tab === 'chars' ? `<div class="ai iv-ai">${charsHtml()}</div>` : IV.tab === 'mems' ? `<div class="ai iv-ai">${memsHtml()}</div>` : potHtml();
  return `<div class="iv" data-ivt="${IV.tab}">
    <div class="iv-h"><h2 id="ivT" tabindex="-1">Inventar</h2><p class="hint basic">Was du im Spiel besitzt: Spieler, Memories und Potentials. Dein Team im Match spielt mit diesen Werten, und „Verbessern“ kann nur deine Spieler testen.</p><p class="hint basic">Alles, was du hier einträgst, gilt auch für den Team Coach.</p>
      <div class="ai-qb pk-ivimp"><button type="button" class="btn small" id="ivScan">Scan-Datei laden</button><button type="button" class="btn small" id="ivTeam">Dein Team übernehmen</button><button type="button" class="btn small ghost" id="ivWipe">Inventar leeren</button>
        <input type="file" id="ivScanF" accept=".json,application/json" hidden></div>
      <p class="hint basic">Die Scan-Datei schreibt der HFH-Bot aus dem CC-Simulator („Speichern & Laden“ → HFH-Bot → „k“). „Dein Team übernehmen“ nimmt die Spieler deines Teams im Match mit ihren Werten und Potentials, z. B. nach „Export / Import“ aus dem CC-Simulator.${INVD.scan ? ` <span data-noi18n>Scan: ${esc(INVD.scan)}</span>` : ''}</p>
      ${IV.msg ? `<p class="ok pk-ivmsg" role="status" data-noi18n>${esc(IV.msg)}</p>` : ''}</div>
    <div class="iv-tabs" role="tablist" aria-label="Inventar">${tabs.map(([k, l]) => `<button type="button" role="tab" id="ivTab-${k}" aria-selected="${IV.tab === k}" aria-controls="ivPanel" tabindex="${IV.tab === k ? 0 : -1}" data-ivtab="${k}">${esc(l)}</button>`).join('')}</div>
    <div class="iv-panel" id="ivPanel" role="tabpanel" aria-labelledby="ivTab-${IV.tab}">${body}</div>
    ${IV.pl != null ? playerDlgHtml(IV.pl) : ''}
  </div>`;
}

// ------- tab Spieler: tap a card to mark him as yours, the gear sets level, skills and memory
const chip = (g, v, label, on) => `<button type="button" class="chip ${on ? 'on' : ''}" data-aig="${g}" data-aiv="${v}" aria-pressed="${on}">${esc(label)}</button>`;
const POSCH = [['all', 'Alle'], ['WS', 'WS'], ['MB', 'MB'], ['S', 'S'], ['OP', 'OP'], ['Li', 'Li']];
// like the CC-Simulator's inventory (12.11.2026, wish of the user): marked / set up, mark your team, clear all marks, search with
// skill-tag suggestions ("Receive", "Ultimate" …), "Nur markierte", positions and rarities SP UR SSR SR R N
const teamUnmarked = () => [...new Set((api.teamIds() || []).map(Number))].filter(id => ch(id) && !owns(id) && (api.pool() === 'japan' || HFH.isGlobal(id)));
function charsHtml() {
  const cfg = INVD.own.filter(id => INVD.roster[id]).length, tm = teamUnmarked().length;
  return `<p class="ai-p">Markier alle Charaktere, die du im Spiel hast. Der Team Coach probiert sie in deinem Team aus. Mit dem Zahnrad stellst du Level, Skills und Memory ein; ohne das rechnet er mit Lv 80 und vollen Skills.</p>
    <p class="ai-sum"><b data-noi18n>${fmt(INVD.own.length)}</b> <span>markiert, davon</span> <b data-noi18n>${fmt(cfg)}</b> <span>eingestellt</span></p>
    <div class="ai-qb">${tm ? `<button type="button" class="btn small" id="aiCteam">Alle aus deinem Team markieren</button>` : ''}<button type="button" class="btn small ghost" id="aiCnone">Alle Markierungen entfernen</button></div>
    <div class="pk-top"><div class="tq"><input class="pk-q" id="aiCq" type="search" placeholder="Suche: Korai, Jazz, Receive …" value="${esc(IV.cq)}" aria-label="Suche: Korai, Jazz, Receive …" autocomplete="off"><div class="tsug" role="listbox" aria-label="Skill-Tags" hidden></div></div></div>
    <div class="tchips" hidden></div>
    <div class="chips">${chip('conly', '1', 'Nur markierte', IV.conly)}${POSCH.map(([v, l]) => chip('cpos', v, l, IV.cpos === v)).join('')}</div>
    <div class="chips">${['SP', 'UR', 'SSR', 'SR', 'R', 'N'].map(v => chip('crar', v, v, IV.crar.has(v))).join('')}</div>
    <p class="ai-count" id="aiCcount" aria-live="polite"></p>
    <div class="pgrid ai-cgrid" id="aiCgrid"></div>`;
}
function cardHtml(c) {
  const own = owns(c.id), cfg = !!INVD.roster[c.id], n = worn(c.id).length;
  return `<div class="ai-cw${own ? ' own' : ''}${cfg ? ' cfg' : ''}" data-aic="${c.id}">
    <button type="button" aria-pressed="${own}" class="pcard r-${c.rarity.toLowerCase()}" style="--sc:${SCHOOL_COL[c.school] || '#777'};--rc:${ROLE_COL[c.pos]}" title="${esc(c.name)}" aria-label="${esc(c.name)}, ${c.pos}, ${c.rarity}">
      <span class="tp"><i>${c.rarity}</i>${posIcon(c.pos)}</span><span class="art">${HFH.ART.half(c)}</span>${specStack(c)}
      <span class="nm">${esc(baseName(c.name))}</span><span class="ver">${esc((c.name.match(/\((.*)\)/) || [])[1] || c.school)}</span>
      <span class="fl">${own ? `<i class="pk-lvb" data-noi18n>Lv ${rosterOf(c.id).lv}${n ? ' · ' + n + '/6' : ''}</i>` : ''}${HFH.isGlobal(c.id) ? '' : '<i class="jp">JP</i>'}</span></button>
    <span class="ai-ck" aria-hidden="true">✓</span>${own ? `<button type="button" class="ai-cfg" data-aicfg="${c.id}" title="Einstellen: ${esc(c.name)}" aria-label="Einstellen: ${esc(c.name)}">${AI_GEAR}</button>` : ''}</div>`;
}
const words = q => q.toLowerCase().split(/\s+/).filter(Boolean);
// search like the CC-Simulator: every word must be in name, version, school, position or rarity; a word that is in no character's
// name (receive, block, dump …) is looked up in his skill tags. Tags picked from the suggestions stay as chips under the field.
const searchHay = c => `${c.name} ${c.school} ${c.pos} ${c.rarity}`.toLowerCase().replace(/[()]/g, ' ');
const HAY = new Map(), TAGHAY = new Map(), IN_NAME = new Map(), CTAGS = new Map(), TYPE_TAGS = new Set(['Passive', 'Active', 'Ultimate']);
const charTags = c => { let t = CTAGS.get(c.id); if (!t) { t = new Set(); for (const sk of Object.values(c.skills || {})) for (const x of (sk && sk.tags) || []) t.add(x); CTAGS.set(c.id, t); } return t; };
const hayOf = c => { let h = HAY.get(c.id); if (h == null) HAY.set(c.id, h = searchHay(c)); return h; };
const tagHay = c => { let h = TAGHAY.get(c.id); if (h == null) TAGHAY.set(c.id, h = [...charTags(c)].join(' | ').toLowerCase()); return h; };
const inSomeName = w => { let v = IN_NAME.get(w); if (v == null) IN_NAME.set(w, v = D.characters.some(c => hayOf(c).includes(w))); return v; };
const qWords = q => String(q || '').toLowerCase().replace(/[()]/g, ' ').split(/\s+/).filter(Boolean);
function hasTags(c, tags) {
  if (!tags || !tags.size) return true;
  const own = charTags(c), all = [...tags]; if (all.some(t => !own.has(t))) return false;
  const types = all.filter(t => TYPE_TAGS.has(t)); if (!types.length) return true;
  const sks = Object.values(c.skills || {}).filter(sk => sk && types.every(t => (sk.tags || []).includes(t))), eff = all.filter(t => !TYPE_TAGS.has(t));
  return eff.length ? eff.every(t => sks.some(sk => sk.tags.includes(t))) : sks.length > 0;
}
const matchQ = (c, q, tags) => (!tags || !tags.size || hasTags(c, tags)) && qWords(q).every(w => inSomeName(w) ? hayOf(c).includes(w) : tagHay(c).includes(w));
let ALL_TAGS = null;
const allTags = () => ALL_TAGS || (ALL_TAGS = [...new Set(D.characters.flatMap(c => [...charTags(c)]))]);
const tagAt = (l, f) => { if (l.startsWith(f)) return [0, 0]; let i = l.indexOf(f); while (i > 0) { if (/[\s'"(-]/.test(l[i - 1])) return [1, i]; i = l.indexOf(f, i + 1); } i = l.indexOf(f); return i < 0 ? null : [2, i]; };
if (!IV.ctags) IV.ctags = new Set();
function bindTagSearch(input, chipsEl, base, onChange) {
  const list = input.parentNode.querySelector('.tsug'), lid = 'ivtsug';
  list.id = lid; input.setAttribute('role', 'combobox'); input.setAttribute('aria-autocomplete', 'list'); input.setAttribute('aria-controls', lid); input.setAttribute('aria-expanded', 'false');
  let hits = [], act = 0, keep = '', frag = '', shut = false;
  const compute = () => {
    hits = []; keep = ''; frag = '';
    const raw = IV.cq.trim().split(/\s+/).filter(Boolean), ws = qWords(IV.cq); if (!ws.length || ws.length !== raw.length) return;
    for (let k = ws.length; k >= 1 && !hits.length; k--) {
      const f = ws.slice(-k).join(' ');
      const cand = allTags().filter(t => !IV.ctags.has(t)).map(t => ({t, at: tagAt(t.toLowerCase(), f)})).filter(h => h.at);
      if (!cand.length) continue;
      const pre = raw.slice(0, -k).join(' '), pool = base().filter(c => matchQ(c, pre, IV.ctags));
      hits = cand.map(h => Object.assign(h, {n: pool.filter(c => hasTags(c, new Set([...IV.ctags, h.t]))).length})).filter(h => h.n > 0)
        .sort((a, b) => a.at[0] - b.at[0] || b.n - a.n || a.t.localeCompare(b.t)).slice(0, 8);
      if (hits.length) { keep = pre; frag = f; }
    }
    act = Math.min(act, Math.max(0, hits.length - 1));
  };
  const hl = h => { const i = h.at[1], n = frag.length; return `${esc(h.t.slice(0, i))}<mark>${esc(h.t.slice(i, i + n))}</mark>${esc(h.t.slice(i + n))}`; };
  const draw = () => {
    const show = hits.length && !shut && document.activeElement === input;
    list.hidden = !show; input.setAttribute('aria-expanded', String(!!show));
    if (!show) { list.innerHTML = ''; input.removeAttribute('aria-activedescendant'); return; }
    list.innerHTML = `<p class="tsug-h">Skill-Tags</p>` + hits.map((h, i) => `<button type="button" role="option" tabindex="-1" id="${lid}-${i}" class="${i === act ? 'on' : ''}" aria-selected="${i === act}" data-tag="${esc(h.t)}"><span data-noi18n>${hl(h)}</span><small>${h.n === 1 ? '1 Spieler' : h.n + ' Spieler'}</small></button>`).join('');
    api.i18n(list);
    input.setAttribute('aria-activedescendant', `${lid}-${act}`);
    list.querySelectorAll('[data-tag]').forEach(b => b.addEventListener('click', () => pick(b.dataset.tag)));
  };
  const chips = () => {
    chipsEl.innerHTML = [...IV.ctags].map(t => `<button type="button" class="tchip" data-tdel="${esc(t)}" title="Tag entfernen"><span data-noi18n>${esc(t)}</span><b aria-hidden="true">×</b></button>`).join('');
    chipsEl.hidden = !IV.ctags.size; api.i18n(chipsEl);
    chipsEl.querySelectorAll('[data-tdel]').forEach(b => b.addEventListener('click', () => { IV.ctags.delete(b.dataset.tdel); chips(); compute(); draw(); onChange(); input.focus(); }));
  };
  const pick = t => { IV.ctags.add(t); input.value = keep ? keep + ' ' : ''; IV.cq = input.value; act = 0; shut = false; chips(); compute(); onChange(); input.focus(); draw(); };
  list.addEventListener('pointerdown', e => e.preventDefault());
  input.addEventListener('input', () => { IV.cq = input.value; act = 0; shut = false; compute(); draw(); onChange(); });
  input.addEventListener('focus', () => { compute(); draw(); });
  input.addEventListener('blur', () => setTimeout(draw, 0));
  input.addEventListener('keydown', e => {
    const open = !list.hidden;
    if (open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); act = (act + (e.key === 'ArrowDown' ? 1 : hits.length - 1)) % hits.length; draw(); }
    else if (open && e.key === 'Enter') { e.preventDefault(); pick(hits[act].t); }
    else if (open && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); shut = true; draw(); }
    else if (e.key === 'Backspace' && !input.value && IV.ctags.size) { e.preventDefault(); IV.ctags.delete([...IV.ctags].pop()); chips(); compute(); draw(); onChange(); }
  });
  chips();
}
function bindChars(root) {
  const grid = root.querySelector('#aiCgrid'), count = root.querySelector('#aiCcount');
  const base = () => D.characters.filter(c => (api.pool() === 'japan' || HFH.isGlobal(c.id)) && (!IV.conly || owns(c.id)) && (IV.cpos === 'all' || c.pos === IV.cpos) && (!IV.crar.size || IV.crar.has(c.rarity)));
  const draw = () => {
    const items = base().filter(c => matchQ(c, IV.cq.trim(), IV.ctags))
      .sort((a, b) => (owns(b.id) - owns(a.id)) || (RAR_ORDER[a.rarity] - RAR_ORDER[b.rarity]) || (relIdx(a.id) - relIdx(b.id)) || a.name.localeCompare(b.name));
    count.innerHTML = `<span data-noi18n>${fmt(items.length)}</span> <span>Charaktere</span>`;
    grid.innerHTML = items.map(cardHtml).join('') || '<p class="ai-p muted">Keine Treffer.</p>';
    grid.querySelectorAll('.ai-cw > .pcard').forEach(b => b.addEventListener('click', () => {
      const id = +b.closest('.ai-cw').dataset.aic; setOwn(id, !owns(id)); api.changed(); redraw(`[data-aic="${id}"] > .pcard`);
    }));
    grid.querySelectorAll('[data-aicfg]').forEach(b => b.addEventListener('click', () => { IV.pl = +b.dataset.aicfg; IV.ret = `[data-aicfg="${IV.pl}"]`; redraw(); }));
    api.i18n(grid); api.i18n(count);
  };
  bindTagSearch(root.querySelector('#aiCq'), root.querySelector('.tchips'), base, draw);
  root.querySelectorAll('[data-aig]').forEach(b => b.addEventListener('click', () => {
    const g = b.dataset.aig, v = b.dataset.aiv;
    if (g === 'conly') IV.conly = !IV.conly; else if (g === 'cpos') IV.cpos = v; else if (IV.crar.has(v)) IV.crar.delete(v); else IV.crar.add(v);
    root.querySelectorAll('[data-aig]').forEach(x => { const on = x.dataset.aig === 'conly' ? IV.conly : x.dataset.aig === 'cpos' ? IV.cpos === x.dataset.aiv : IV.crar.has(x.dataset.aiv); x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
    draw();
  }));
  root.querySelector('#aiCnone').addEventListener('click', () => { const old = INVD.own.slice(); if (!old.length) return; INVD.own = []; save(); api.changed(); redraw('#aiCnone');
    toast(tr('Markierungen entfernt'), String(old.length), [tr('Rückgängig'), () => { INVD.own = old; save(); api.changed(); redraw('#aiCnone'); }]); });
  const ct = root.querySelector('#aiCteam'); if (ct) ct.addEventListener('click', () => { const ids = teamUnmarked(); ids.forEach(id => { if (!owns(id)) INVD.own.push(id); }); save(); api.changed(); redraw('#aiCnone'); toast(tr('Markiert'), String(ids.length)); });
  draw();
}
// the player window: owned, level, skills, memory, and his potentials (to the tab Potentials)
function playerDlgHtml(id) {
  const c = ch(id); if (!c) return '';
  const r = rosterOf(id), mx = HFH.skillMaxOf(c), wear = memWearers();
  const mems = D.memories.filter(m => m.pos === c.pos && ownMem(m.id)).sort((a, b) => (RAR_ORDER[a.rarity] - RAR_ORDER[b.rarity]) || (memRel(a) - memRel(b)) || a.id - b.id);
  const sk = k => c.skills && c.skills[k] ? `<label class="field"><span>${k}</span><select data-ivsk="${k}">${Array.from({length: mx[k] + 1}, (_, v) => `<option value="${v}" ${v === r.skill[k] ? 'selected' : ''}>${v}</option>`).join('')}</select></label>` : '';
  const pcs = worn(id), pot = potOf(pcs);
  return `<dialog class="iv-dlg iv-dpiece" id="ivPdlg" aria-labelledby="ivPdT">
    <div class="iv-dh"><h3 id="ivPdT" data-noi18n>${esc(c.name)}</h3><button type="button" class="iv-x" data-ivpclose aria-label="Schließen">${AI_X}</button></div>
    <div class="iv-db">
      <label class="pk-ivown"><input type="checkbox" id="ivPown" ${owns(id) ? 'checked' : ''}> <span>Gehört mir</span></label>
      <div class="fields"><label class="field"><span>Level</span><input type="number" id="ivPlv" min="1" max="80" step="1" value="${r.lv}"></label>
        ${['S1', 'S2', 'S3', 'S4'].map(sk).join('')}</div>
      <p class="hint basic"><span>Resonance</span> <b data-noi18n>R${HFH.resFromSkills(c, r.skill)}</b></p>
      <label class="field"><span>Memory</span><select id="ivPmem"><option value="">Keine</option>${mems.map(m => { const w = wear.get(m.id); return `<option value="${m.id}" ${r.memory && r.memory.id === m.id ? 'selected' : ''} data-noi18n>${esc(m.rarity + ' · ' + m.name + ' · ★' + ownMem(m.id) + (w && w !== id ? ' · ' + short(w) : ''))}</option>`; }).join('')}</select></label>
      ${mems.length ? '' : '<p class="hint basic">Keine eigene Memory für diese Position. Im Tab Memories markierst du, welche du hast.</p>'}
      <h4>Potentials</h4>
      <p class="hint basic">${pcs.length ? `<span data-noi18n>${[pcs.length + '/6', ...Object.entries(pot ? pot.sets : {}).sort((x, y) => y[1] - x[1]).map(([s2, n]) => ivSetName(s2) + ' ' + n + '×')].map(esc).join(' · ')}</span>` : '<span>Er trägt keine Teile.</span>'}</p>
    </div>
    <div class="iv-df"><button type="button" class="btn" id="ivPpot">Zu den Potentials</button><span class="iv-gap"></span><button type="button" class="btn iv-eqbtn" data-ivpclose>Fertig</button></div>
  </dialog>`;
}
function bindPlayerDlg(dlg) {
  const id = IV.pl;
  if (!dlg.open) { try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); } }
  const close = () => { const r = IV.ret; IV.pl = null; redraw(r); };
  dlg.addEventListener('cancel', e => { e.preventDefault(); close(); });
  dlg.addEventListener('click', e => { if (e.target === dlg) close(); });
  dlg.querySelectorAll('[data-ivpclose]').forEach(b => b.addEventListener('click', close));
  dlg.querySelector('#ivPown').addEventListener('change', e => { setOwn(id, e.target.checked); api.changed(); });
  dlg.querySelector('#ivPlv').addEventListener('change', e => { setRoster(id, r => { r.lv = Math.max(1, Math.min(80, Math.round(+e.target.value || 80))); }); api.changed(); });
  dlg.querySelectorAll('[data-ivsk]').forEach(s => s.addEventListener('change', () => { setRoster(id, r => { r.skill = Object.assign({}, rosterOf(id).skill, {[s.dataset.ivsk]: +s.value}); }); api.changed(); redraw(`[data-ivsk="${s.dataset.ivsk}"]`); }));
  dlg.querySelector('#ivPmem').addEventListener('change', e => {
    const mid = +e.target.value || null;
    // one memory, one player: whoever wore it gives it up
    if (mid) for (const o of INVD.own) { const r = INVD.roster[o]; if (o !== id && r && r.memory && +r.memory.id === mid) r.memory = null; }
    setRoster(id, r => { r.memory = mid ? {id: mid, lv: ownMem(mid) || 5} : null; }); api.changed();
  });
  dlg.querySelector('#ivPpot').addEventListener('click', () => { IV.char = id; store.set('invChar', id); IV.pl = null; IV.tab = 'pot'; store.set('invTab', 'pot'); redraw('#ivTab-pot'); });
}

// ------- tab Memories: tap to mark one as yours, the stars are its tier
function memsHtml() {
  return `<p class="ai-p">Tipp auf eine Memory: Sie gehört dir oder nicht. Die Sterne sind ihre Stufe (Tier 1 bis 5).</p>
    <p class="ai-sum"><b data-noi18n>${fmt(Object.keys(INVD.mems).length)}</b> <span>Memories gehören dir</span></p>
    <div class="pk-top"><input class="pk-q" id="aiMq" type="search" placeholder="Memory suchen" value="${esc(IV.mq)}" aria-label="Memory suchen" autocomplete="off"></div>
    <div class="chips">${chip('monly', '1', 'Nur markierte', IV.monly)}${POSCH.map(([v, l]) => chip('mpos', v, l, IV.mpos === v)).join('')}</div>
    <div class="chips">${['SP', 'UR', 'SSR', 'SR', 'R'].map(v => chip('mrar', v, v, IV.mrar.has(v))).join('')}</div>
    <p class="ai-count" id="aiMcount" aria-live="polite"></p>
    <div class="ai-mgrid" id="aiMgrid"></div>`;
}
function memCardHtml(m, tier, wearer) {
  // the memory's picture (peak-mem-img.js, 12.11.2026); without one the game's pictogram
  const k = HFH.ART.memKind(m.name), pic = HFH.ART.memPic ? HFH.ART.memPic(m) : '', on = !!tier;
  return `<div class="ai-mw${tier ? ' own' : ''}" data-aim="${m.id}"><button type="button" class="mpc r-${m.rarity.toLowerCase()} ${on ? 'on' : ''}" data-mem="${m.id}" aria-pressed="${on}" title="${esc(m.rarity + ' · ' + m.name)}" data-noi18n><span class="mpp">${pic || `<span class="mpf" style="--kc:${MEM_COL[k]}">${HFH.ART.memIcon(k)}</span>`}</span><span class="mpn"><i style="--kc:${MEM_COL[k]}">${HFH.ART.memIcon(k)}</i><span>${esc(m.name)}</span></span>${on ? '<span class="mpok" aria-hidden="true">✓</span>' : ''}</button>
    ${tier ? `<div class="ai-stars" role="group" aria-label="Stufe">${[1, 2, 3, 4, 5].map(t => `<button type="button" data-aimt="${t}" class="${t <= tier ? 'on' : ''}" aria-pressed="${t === tier}" aria-label="Stufe ${t}">★</button>`).join('')}</div>` : ''}
    ${wearer ? `<span class="ai-wear" data-noi18n>${esc(short(wearer))}</span>` : ''}</div>`;
}
const memChar = (() => { const cache = {}; return m => { if (m.id in cache) return cache[m.id]; const n = m.name.toUpperCase(); let best = null; for (const c of D.characters) { const cn = c.name.toUpperCase(); if (n.includes(cn) && (!best || cn.length > best.name.length)) best = c; } return (cache[m.id] = best); }; })();
const memOk = m => { const c = memChar(m); return api.pool() === 'japan' || !c || HFH.isGlobal(c.id); };
function bindMems(root) {
  const grid = root.querySelector('#aiMgrid'), count = root.querySelector('#aiMcount');
  const draw = () => {
    const wear = memWearers(), w = words(IV.mq);
    const items = D.memories.filter(m => memOk(m) && (!IV.monly || ownMem(m.id)) && (IV.mpos === 'all' || m.pos === IV.mpos) && (!IV.mrar.size || IV.mrar.has(m.rarity)) && w.every(x => (m.name + ' ' + m.pos + ' ' + m.rarity).toLowerCase().includes(x)))
      .sort((a, b) => ((ownMem(b.id) ? 1 : 0) - (ownMem(a.id) ? 1 : 0)) || (RAR_ORDER[a.rarity] - RAR_ORDER[b.rarity]) || (memRel(a) - memRel(b)) || (a.id - b.id));
    count.innerHTML = `<span data-noi18n>${fmt(items.length)}</span> <span>Memories</span>`;
    grid.innerHTML = items.map(m => memCardHtml(m, ownMem(m.id), wear.get(m.id))).join('') || '<p class="ai-p muted">Keine Treffer.</p>';
    grid.querySelectorAll('.ai-mw > .mpc').forEach(b => b.addEventListener('click', () => {
      const id = +b.dataset.mem;
      if (ownMem(id)) { delete INVD.mems[id]; for (const o of Object.keys(INVD.roster)) { const r = INVD.roster[o]; if (r.memory && +r.memory.id === id) r.memory = null; } }
      else INVD.mems[id] = 5;
      save(); api.changed(); draw(); const f = grid.querySelector(`[data-aim="${id}"] > .mpc`); if (f) f.focus({preventScroll: true});
    }));
    grid.querySelectorAll('[data-aimt]').forEach(b => b.addEventListener('click', () => {
      const id = +b.closest('.ai-mw').dataset.aim; INVD.mems[id] = +b.dataset.aimt;
      for (const r of Object.values(INVD.roster)) if (r.memory && +r.memory.id === id) r.memory.lv = INVD.mems[id];
      save(); api.changed(); draw(); const f = grid.querySelector(`[data-aim="${id}"] [data-aimt="${b.dataset.aimt}"]`); if (f) f.focus({preventScroll: true});
    }));
    api.i18n(grid); api.i18n(count);
  };
  root.querySelector('#aiMq').addEventListener('input', e => { IV.mq = e.target.value; draw(); });
  root.querySelectorAll('[data-aig]').forEach(b => b.addEventListener('click', () => {
    const g = b.dataset.aig, v = b.dataset.aiv;
    if (g === 'monly') IV.monly = !IV.monly; else if (g === 'mpos') IV.mpos = v; else if (IV.mrar.has(v)) IV.mrar.delete(v); else IV.mrar.add(v);
    root.querySelectorAll('[data-aig]').forEach(x => { const on = x.dataset.aig === 'monly' ? IV.monly : x.dataset.aig === 'mpos' ? IV.mpos === x.dataset.aiv : IV.mrar.has(x.dataset.aiv); x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
    draw();
  }));
  draw();
}

// ------- tab Potentials: like the game's Potential Inventory
// the players: your team first, then everyone you own or who wears pieces, the most pieces first
function potChars() {
  const cnt = new Map(); INVD.pots.forEach(p => { if (p.char) cnt.set(p.char, (cnt.get(p.char) || 0) + 1); });
  const team = api.teamIds().filter(id => ch(id)), seen = new Set(team);
  const rest = [...new Set([...INVD.own, ...cnt.keys()])].filter(id => !seen.has(id) && ch(id));
  rest.sort((a, b) => ((cnt.get(b) || 0) - (cnt.get(a) || 0)) || (RAR_ORDER[ch(a).rarity] - RAR_ORDER[ch(b).rarity]) || ch(a).name.localeCompare(ch(b).name));
  return {ids: [...team, ...rest], cnt, team: new Set(team)};
}
const curOf = ids => IV.char != null && ids.includes(+IV.char) ? +IV.char : ids.length ? ids[0] : null;
function match(p, f) {
  if (f.sets.length && !f.sets.includes(p.set)) return false;
  if (f.lock === 'locked' ? !p.lock : f.lock === 'free' ? !!p.lock : false) return false;
  if (f.where === 'inv' ? !!p.char : f.where === 'eq' ? !p.char : false) return false;
  return !f.who || p.char === +f.who;
}
const fN = f => f.sets.length + (f.lock !== 'all') + (f.where !== 'all') + (f.who ? 1 : 0);
function sorted(list) {
  const SO = HFH.POT_SLOTS, so = (a, b) => SO.indexOf(a.slot) - SO.indexOf(b.slot), se = (a, b) => IV_SETS.indexOf(a.set) - IV_SETS.indexOf(b.set);
  if (IV.sort === 'lvD') list.sort((a, b) => (b.lv - a.lv) || so(a, b) || se(a, b));
  else if (IV.sort === 'lvA') list.sort((a, b) => (a.lv - b.lv) || so(a, b) || se(a, b));
  else if (IV.sort === 'set') list.sort((a, b) => se(a, b) || so(a, b) || (b.lv - a.lv));
  return list;
}
function potHtml() {
  const all = INVD.pots, {ids, cnt, team} = potChars(), cur = curOf(ids);
  const list = sorted(all.filter(p => (IV.slot === 'all' || p.slot === IV.slot) && match(p, IV.f)));
  const shown = list.slice(0, IV.lim), nF = fN(IV.f), filtered = nF || IV.slot !== 'all', sortL = (IV_SORTS.find(([v]) => v === IV.sort) || ['', ''])[1];
  const q = IV.q.trim().toLowerCase();
  const pl = ids.map(id => {
    const c = ch(id), n = cnt.get(id) || 0, on = id === cur, hide = q && !(c.name + ' ' + HFH.shortName(c.name)).toLowerCase().includes(q);
    return `<button type="button" class="iv-pi${on ? ' on' : ''}" data-ivc="${id}" data-ivn="${esc((c.name + ' ' + HFH.shortName(c.name)).toLowerCase())}" aria-pressed="${on}" style="--rc:${ROLE_COL[c.pos]}" ${hide ? 'hidden' : ''}>
      <span class="rh">${head(c)}</span><span class="iv-pn"><b data-noi18n>${esc(HFH.shortName(c.name))}</b><small><span data-noi18n>${c.rarity} · ${c.pos}</span>${team.has(id) ? ' · <span>im Team</span>' : ''}</small></span><span class="iv-pc${n === 6 ? ' full' : ''}">${n}/6</span></button>`;
  }).join('');
  const tiles = shown.map(p => tileHtml(p, IV.slot === 'all')).join('');
  return `<div class="iv-pot">
    <section class="iv-pl" aria-label="Spieler">
      ${ids.length > 6 ? `<input class="pk-q iv-q" id="ivQ" type="search" placeholder="Spieler suchen" value="${esc(IV.q)}" aria-label="Spieler suchen" autocomplete="off">` : ''}
      <div class="iv-pll">${pl || '<p class="ai-p muted">Noch keine Spieler. Markier sie im Tab Spieler oder lade eine Scan-Datei.</p>'}</div>
    </section>
    <div class="iv-rc">
    ${wheelHtml(cur, all, ids.length > 1)}
    <section class="iv-inv" aria-label="Potentials">
      <div class="iv-stabs" role="group" aria-label="Platz">${[['all', 'Alle'], ...HFH.POT_SLOTS.map(s => [s, s])].map(([v, l]) => `<button type="button" class="iv-st${IV.slot === v ? ' on' : ''}" data-ivs="${v}" aria-pressed="${IV.slot === v}">${esc(l)}</button>`).join('')}</div>
      ${trayHtml()}
      <p class="iv-cnt" aria-live="polite">${filtered ? `<span data-noi18n>${fmt(list.length)} / ${fmt(all.length)}</span>` : ''}</p>
      ${all.length ? (tiles ? `<div class="iv-grid">${tiles}</div>` : '<p class="ai-p muted">Keine Teile für diesen Filter.</p>') : '<p class="iv-empty">Noch keine Potentials. Lade eine Scan-Datei, füg Screenshots ein oder leg Teile von Hand an.</p>'}
      ${list.length > shown.length ? `<button type="button" class="btn iv-more" id="ivMore">Mehr zeigen</button>` : ''}
      <p class="hint basic iv-dh">Screenshots der Teil-Fenster aus dem Spiel kannst du hier ablegen, mit Strg+V einfügen oder auswählen. Sie werden im Browser gelesen, nichts wird hochgeladen.</p>
      <div class="iv-bar">
        <button type="button" class="iv-b" id="ivPics">${IV_PIC}<span>Bilder einfügen</span></button>
        <button type="button" class="iv-b alt" id="ivAdd"><span>Teil anlegen</span></button>
        <span class="iv-own"><small>Im Besitz</small><b>${fmt(all.length)}</b></span>
        <div class="iv-sortw"><button type="button" class="iv-b alt iv-sb" id="ivSortB" aria-haspopup="true" aria-expanded="false" aria-controls="ivSortM" aria-label="Sortieren: ${esc(sortL)}" title="Sortieren: ${esc(sortL)}">${IV_SORT}</button>
          <div class="iv-smenu" id="ivSortM" role="menu" aria-label="Sortieren" hidden>${IV_SORTS.map(([v, l]) => `<button type="button" role="menuitemradio" aria-checked="${IV.sort === v}" data-ivso="${v}" tabindex="-1">${esc(l)}</button>`).join('')}</div></div>
        <button type="button" class="iv-b${nF ? ' on' : ''}" id="ivFbtn">${IV_FILT}<span>Filter</span>${nF ? ` <b data-noi18n>(${nF})</b>` : ''}</button>
      </div>
      <input type="file" id="ivFile" accept="image/*" multiple hidden>
    </section>
    </div>
    ${IV.dlg ? dlgHtml(all, cur) : ''}
  </div>`;
}
function tileHtml(p, showSlot) {
  const c = p.char && ch(p.char), sel = IV.sel === p.uid, fresh = IV.fresh.has(p.uid);
  const lab = `${ivLabel(p)}${p.lock ? ' · ' + tr('gesperrt') : ''}${c ? ' · ' + HFH.shortName(c.name) : ''}`;
  return `<button type="button" class="iv-t${sel ? ' sel' : ''}${c ? ' eq' : ''}" data-ivp="${esc(p.uid)}" aria-label="${esc(lab)}" title="${esc(lab)}" data-noi18n>
    <i class="iv-ball ivx-ssr"></i><i class="iv-fig ${ivIc(p.set)}"></i><i class="iv-ring ivx-f0"></i>
    <span class="iv-lv">+${p.lv}</span>${p.lock ? `<span class="iv-lk">${IV_LOCK}</span>` : ''}${fresh ? `<span class="iv-nw">${esc(tr('NEU'))}</span>` : ''}
    ${showSlot ? `<span class="iv-sl">${p.slot}</span>` : ''}${c ? `<span class="iv-who" style="--rc:${ROLE_COL[c.pos]}">${head(c)}</span>` : ''}</button>`;
}
const POT_ORDER = POT_SUBKEYS;
function wheelHtml(cur, all, nav) {
  if (cur == null) return '<section class="iv-wh"><p class="ai-p muted">Noch keine Spieler. Markier sie im Tab Spieler oder lade eine Scan-Datei.</p></section>';
  const c = ch(cur), mine = all.filter(p => p.char === cur), name = HFH.shortName(c.name);
  const cells = HFH.POT_SLOTS.map(s => mine.find(x => x.slot === s) || null);
  const r = potCalc(cells.map(p => p ? toCircle(p) : null));
  const effs = Object.entries(r.sets).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]);
  const tot = Object.entries(r.buff).sort((a, b) => POT_ORDER.indexOf(a[0]) - POT_ORDER.indexOf(b[0])).map(([k, v]) => `<span class="ptot"><small data-noi18n>${esc(potKeyName(k))}</small><b>${potValTxt(k, v)}</b></span>`).join('');
  const btn = (p, j) => {
    const s = HFH.POT_SLOTS[j], on = IV.slot === s;
    return `<button type="button" class="pslot ps${j}${on ? ' on' : ''}" data-ivw="${s}" aria-pressed="${on}" aria-label="Platz ${s}${p ? ': ' + esc(ivSetName(p.set)) + ' +' + p.lv : ''}">
      <i class="ps-o ivx-outer"></i><i class="ps-f ivx-f${j}"></i>${p ? `<i class="ps-bg ivx-ssr"></i><i class="ps-ic ${ivIc(p.set)}"></i><span class="ps-lv">+${p.lv}</span>` : `<i class="ps-bg ivx-empty"></i><i class="ps-n ivx-n${j}"></i>`}</button>`;
  };
  return `<section class="iv-wh" aria-label="Potentials: ${esc(name)}">
    <div class="iv-whh">${nav ? `<button type="button" class="iv-arr" data-ivcn="-1" aria-label="Voriger Spieler" title="Voriger Spieler">${NAV_L}</button>` : ''}<span class="rh" style="--rc:${ROLE_COL[c.pos]}">${head(c)}</span><div><b data-noi18n>${esc(name)}</b><small data-noi18n>${esc(c.name)}</small></div>${nav ? `<button type="button" class="iv-arr" data-ivcn="1" aria-label="Nächster Spieler" title="Nächster Spieler">${NAV_R}</button>` : ''}</div>
    <div class="pcirc iv-circ" role="group" aria-label="Potentials: ${esc(name)}">${cells.map(btn).join('')}<i class="pc-ring ivx-ring"></i><i class="pc-ball ivx-ball"></i><i class="pc-man ivx-man"></i></div>
    ${!mine.length ? '<p class="iv-note">Er trägt keine Teile. Wähl unten ein Teil und „Ausrüsten“.</p>' : ''}
    ${effs.length ? `<div class="iv-effs">${effs.map(([s, n]) => `<span class="iv-eff"><i class="${ivIc(s)}"></i><b data-noi18n>${esc(ivSetName(s))}</b><span>${n}×</span></span>`).join('')}</div>` : ''}
    ${tot ? `<details class="iv-tot"><summary>Werte zusammen</summary><div class="ptot-l">${tot}</div></details>` : ''}
  </section>`;
}
function trayHtml() {
  if (!IV.tray.length) return '';
  const wait = IV.tray.filter(x => x.state === 'wait').length;
  const item = it => {
    const name = `<small class="iv-trf" data-noi18n>${esc(it.name)}</small>`;
    if (it.state === 'wait') return `<li class="iv-tri"><span class="iv-trs">…</span>${name}</li>`;
    const p = it.res ? dzPiece(it.res) : null, desc = p ? `<b class="iv-trp" data-noi18n>${esc(ivLabel(p))}</b>` : '';
    const x = `<button type="button" class="btn small ghost" data-ivtrx="${it.id}">Verwerfen</button>`;
    if (it.state === 'saved') return `<li class="iv-tri"><span class="iv-trs ok">Gespeichert</span>${desc}${name}<span class="iv-trb"><button type="button" class="btn small" data-ivtro="${esc(it.uid)}">Zeigen</button></span></li>`;
    if (it.state === 'dup') return `<li class="iv-tri"><span class="iv-trs">Schon im Inventar</span>${desc}${name}<span class="iv-trb"><button type="button" class="btn small" data-ivtra="${it.id}">Trotzdem speichern</button>${x}</span></li>`;
    if (it.state === 'check') return `<li class="iv-tri"><span class="iv-trs chk">Bitte prüfen</span>${desc}${name}<span class="iv-trb"><button type="button" class="btn small primary" data-ivtrc="${it.id}">Prüfen</button>${x}</span></li>`;
    return `<li class="iv-tri"><span class="iv-trs bad">Kein Teil erkannt</span>${name}<span class="iv-trb"><button type="button" class="btn small" data-ivtrc="${it.id}">Von Hand</button>${x}</span></li>`;
  };
  return `<section class="iv-tray" aria-label="Gelesene Bilder">
    <div class="iv-trh"><b>Gelesene Bilder</b><span aria-live="polite" data-noi18n>${wait ? `${IV.tray.length - wait + 1} / ${IV.tray.length}` : ''}</span>${!wait ? '<button type="button" class="btn small ghost" id="ivTrClr">Liste leeren</button>' : ''}</div>
    <ul class="iv-trl">${IV.tray.map(item).join('')}</ul>
  </section>`;
}

// ------- windows
function dlgHtml(all, cur) {
  const d = IV.dlg;
  if (d.kind === 'piece') return pieceDlg(all, cur);
  if (d.kind === 'filter') return filterDlg(all);
  if (d.kind === 'form' && IV.form) return `<dialog class="iv-dlg iv-dform" id="ivDlg" aria-label="${IV.form.uid ? 'Teil bearbeiten' : 'Neues Teil'}"><div class="iv-db">${formHtml(IV.form)}</div></dialog>`;
  return '';
}
const POTSET_TXT = () => HFH.POTSET_TXT || {};
function cardPieceHtml(p, o) {
  const st = pieceStats(p), mk = st[0][0], mv = st[0][1], t = POTSET_TXT()[p.set] || {};
  return `<article class="iv-card${o.worn ? ' worn' : ''}">
    <p class="iv-ch">${o.worn ? '<span class="iv-eqb">Getragen</span>' : ''}<span>${esc(o.head)}</span>${p.lock ? `<span class="iv-lkb">${IV_LOCK}<span>gesperrt</span></span>` : ''}</p>
    <div class="iv-ct"><span class="iv-ci"><i class="iv-ball ivx-ssr"></i><i class="iv-fig ${ivIc(p.set)}"></i><i class="iv-ring ivx-f0"></i></span><div><b data-noi18n>${esc(ivSetName(p.set))} ${p.slot}</b><span class="iv-clv">+${p.lv}</span></div></div>
    <h4>Hauptwert</h4><p class="iv-row" data-noi18n><span>${esc(potKeyName(mk))}</span><b>${potValTxt(mk, mv)}</b><small></small></p>
    <h4>Nebenwerte</h4>${st.slice(1).map(([k, v]) => `<p class="iv-row" data-noi18n><span>${esc(potKeyName(k))}</span><b>${potValTxt(k, v)}</b><small>${(p.rolls || {})[k]}×</small></p>`).join('') || '<p class="iv-row"><span>–</span></p>'}
    <h4>Set-Effekt</h4>
    <p class="iv-se${o.n >= 2 ? ' on' : ''}"><span class="iv-sp">2 Teile</span><span data-noi18n>${esc(t.two || '–')}</span></p>
    <p class="iv-se${o.n >= 4 ? ' on' : ''}"><span class="iv-sp">4 Teile</span><span data-noi18n>${esc(t.four || '–')}</span></p>
  </article>`;
}
function pieceDlg(all, cur) {
  const p = all.find(x => x.uid === IV.sel); if (!p) return '';
  const mine = cur != null ? all.filter(x => x.char === cur) : [], cn = cur != null ? short(cur) : '';
  const wornP = cur != null && p.char !== cur ? mine.find(x => x.slot === p.slot) || null : null;
  const nNow = s => mine.filter(x => x.set === s).length;
  const nWith = cur == null ? 0 : p.char === cur ? nNow(p.set) : mine.filter(x => x.slot !== p.slot && x.set === p.set).length + 1;
  let foot;
  if (IV.del) foot = '<span class="iv-ask">Dieses Teil löschen?</span><button type="button" class="btn warnb" id="ivDelY">Ja</button><button type="button" class="btn ghost" id="ivDelN">Nein</button>';
  else foot = `<button type="button" class="btn" id="ivLock" aria-pressed="${!!p.lock}">${p.lock ? IV_UNLOCK : IV_LOCK}<span>${p.lock ? 'Entsperren' : 'Sperren'}</span></button>
      <button type="button" class="btn" id="ivEdit">Bearbeiten</button>
      <button type="button" class="btn" id="ivDel" ${p.lock ? 'aria-disabled="true" title="Gesperrte Teile kann man nicht löschen"' : ''}>Löschen</button>
      <span class="iv-gap"></span>
      ${p.char ? '<button type="button" class="btn" id="ivOff">Ablegen</button>' : ''}
      ${cur != null && p.char !== cur ? `<button type="button" class="btn iv-eqbtn" id="ivOn"><span>Ausrüsten:</span> <span data-noi18n>${esc(cn)}</span></button>` : ''}`;
  return `<dialog class="iv-dlg iv-dpiece" id="ivDlg" aria-labelledby="ivDlgT">
    <div class="iv-dh"><h3 id="ivDlgT" data-noi18n>${esc(ivLabel(p))}</h3><button type="button" class="iv-x" data-ivclose aria-label="Schließen">${AI_X}</button></div>
    <div class="iv-db"><div class="iv-cards${wornP ? ' two' : ''}">
      ${wornP ? cardPieceHtml(wornP, {head: tr('Trägt jetzt') + ': ' + cn, n: nNow(wornP.set), worn: true}) : ''}
      ${cardPieceHtml(p, {head: p.char ? tr('Getragen von') + ' ' + short(p.char) : tr('Im Inventar'), n: nWith})}
    </div></div>
    <div class="iv-df">${foot}</div>
  </dialog>`;
}
function filterDlg(all) {
  const f = IV.fd, v = IV.dlg.view || 'main';
  const seg = (attr, cur2, opts) => `<div class="iv-seg" role="group">${opts.map(([k, l]) => `<button type="button" ${attr}="${k}" aria-pressed="${cur2 === k}">${esc(l)}</button>`).join('')}</div>`;
  let title = 'Filter', body, foot;
  if (v === 'main') {
    const owners = [...new Set(all.filter(p => p.char).map(p => p.char))].filter(id => ch(id)).sort((a, b) => ch(a).name.localeCompare(ch(b).name));
    body = `<section class="iv-fsec"><h4>Set</h4><div class="iv-fcs">${f.sets.map(s => `<span class="iv-fc"><span data-noi18n>${esc(ivSetName(s))}</span><button type="button" data-ivfx="${esc(s)}" aria-label="Entfernen: ${esc(s)}">${AI_X}</button></span>`).join('')}<button type="button" class="iv-pick" data-ivfv="sets">Auswählen</button></div></section>
      <section class="iv-fsec"><h4>Status</h4>${seg('data-ivfl', f.lock, [['all', 'Alle'], ['locked', 'Gesperrt'], ['free', 'Nicht gesperrt']])}</section>
      <section class="iv-fsec"><h4>Ort</h4>${seg('data-ivfw', f.where, [['all', 'Alle'], ['inv', 'Im Inventar'], ['eq', 'Getragen']])}
        ${owners.length ? `<label class="field iv-who-f"><span>Träger</span><select id="ivFwho"><option value="">Egal</option>${owners.map(id => `<option value="${id}" ${String(f.who) === String(id) ? 'selected' : ''} data-noi18n>${esc(short(id))}</option>`).join('')}</select></label>` : ''}</section>`;
    foot = '<button type="button" class="btn" id="ivFreset">Zurücksetzen</button><span class="iv-gap"></span><button type="button" class="btn iv-eqbtn" id="ivFok">OK</button>';
  } else {
    title = 'Set';
    const n = {}; all.forEach(p => { n[p.set] = (n[p.set] || 0) + 1; });
    body = `<div class="iv-sets">${IV_SETS.map(s => { const on = f.sets.includes(s), t = POTSET_TXT()[s] || {}; return `<button type="button" class="iv-set${on ? ' on' : ''}" data-ivfs="${esc(s)}" aria-pressed="${on}" title="${esc(`${ivSetName(s)}\n2: ${t.two || ''}\n4: ${t.four || ''}`)}" data-noi18n>
      <i class="${ivIc(s)}"></i><span class="iv-sn"><b>${esc(ivSetName(s))}</b><small>${esc(IV_SET_DESC[s] || '')}</small></span><span class="iv-sc">${fmt(n[s] || 0)}</span></button>`; }).join('')}</div>`;
    foot = '<button type="button" class="btn" data-ivfclr>Zurücksetzen</button><span class="iv-gap"></span><button type="button" class="btn iv-eqbtn" data-ivfv="main">OK</button>';
  }
  return `<dialog class="iv-dlg iv-dfilter" id="ivDlg" aria-labelledby="ivDlgT">
    <div class="iv-dh">${v !== 'main' ? `<button type="button" class="iv-x" data-ivfv="main" aria-label="Zurück"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>` : ''}<h3 id="ivDlgT">${esc(title)}</h3><button type="button" class="iv-x" data-ivclose aria-label="Schließen">${AI_X}</button></div>
    <div class="iv-db">${body}</div>
    <div class="iv-df">${foot}</div>
  </dialog>`;
}
// the form for a new piece or for editing one (the CC-Simulator's form: slot, set, main stat, level, substat rolls)
function formHtml(d) {
  const slot = d.slot, lv = Math.max(0, Math.min(12, +d.lv || 0)), subs = Object.entries(d.subs || {}), used = potUsed(d), cap = potMaxRolls(lv);
  const st = d.set ? potMainOf(slot, d) : null, mk = st && potMainKey(slot, st);
  const fixed = slot === 'I' ? 'kommt vom Set' : HFH.POT_FIXED[slot] ? 'fest auf diesem Platz' : '';
  const mainCtl = fixed ? `<span class="pse-fix"><b data-noi18n>${st ? esc(potKeyName(mk)) : '–'}</b> <small>${esc(fixed)}</small></span>`
    : `<select id="aiFmain" aria-label="Hauptwert">${HFH.POT_MAIN[slot].map(o => `<option value="${o}" ${o === (d.main || HFH.POT_MAIN[slot][0]) ? 'selected' : ''} data-noi18n>${esc(potKeyName(potMainKey(slot, o)))}</option>`).join('')}</select>`;
  const subRow = ([k, n]) => `<div class="pse-sub">
      <select data-aifk="${k}" aria-label="Nebenwert">${POT_SUBKEYS.map(o => `<option value="${o}" ${o === k ? 'selected' : ''} ${o !== k && d.subs[o] != null ? 'disabled' : ''} data-noi18n>${esc(potKeyName(o))}</option>`).join('')}</select>
      <span class="pse-st"><button type="button" data-aifd="${k}" aria-label="Ein Wurf weniger">−</button><b>${n}×</b><button type="button" data-aifi="${k}" ${used >= cap || n >= 5 ? 'disabled' : ''} aria-label="Ein Wurf mehr">+</button></span>
      <span class="pse-v">${potValTxt(k, HFH.potSubBase(k) * n)}</span></div>`;
  return `<section class="scard ai-pform pse" aria-label="${d.uid ? 'Teil bearbeiten' : 'Neues Teil'}">
    <div class="sc-h"><h3>${d.uid ? 'Teil bearbeiten' : 'Neues Teil'}</h3><button type="button" class="btn small ghost" id="aiFx">Abbrechen</button></div>
    <div class="pse-row"><div class="pse-k">Platz</div><div class="chips">${HFH.POT_SLOTS.map(s => `<button type="button" class="chip ${s === slot ? 'on' : ''}" data-aifs="${s}" aria-pressed="${s === slot}">${s}</button>`).join('')}</div></div>
    <div class="pse-row"><div class="pse-k">Set ${d.set ? `<b class="ai-fsn" data-noi18n>${esc(d.set)}</b>` : ''}</div>
      <div class="pse-sets" role="group" aria-label="Set">${HFH.POT_SETS.map(s => `<button type="button" class="pse-set ${d.set === s ? 'on' : ''}" data-aifset="${esc(s)}" aria-pressed="${d.set === s}" title="${esc(s)}" data-noi18n><img src="${HFH.POTIMG.icon[s] || ''}" alt="" draggable="false"><span>${esc(s)}</span></button>`).join('')}</div></div>
    ${d.set ? `<div class="pse-row"><div class="pse-k">Hauptwert</div><div class="pse-main">${mainCtl}<span class="pse-v">${potValTxt(mk, HFH.potMain(st, lv, !!HFH.POT_FLATSLOT[slot]))}</span></div></div>` : '<p class="ai-p muted">Wähl zuerst ein Set.</p>'}
    <div class="pse-row"><div class="pse-k">Stufe <b class="pse-lvn" id="aiFlvN">+${lv}</b></div><input type="range" id="aiFlv" min="0" max="12" step="1" value="${lv}" aria-label="Stufe"></div>
    <div class="pse-row"><div class="pse-k">Nebenwerte <span class="pse-cnt ${used > cap ? 'bad' : ''}" data-noi18n>${used} / ${cap}</span></div>
      ${subs.map(subRow).join('')}
      ${subs.length < 4 && used < cap ? '<button type="button" class="btn small" id="aiFadd">Nebenwert dazu</button>' : ''}</div>
    <p class="ai-p muted">Ein Teil startet mit 3 oder 4 Nebenwerten und bekommt auf +3, +6, +9 und +12 je einen Wurf dazu.</p>
    <div class="ai-qb"><button type="button" class="btn primary" id="aiFsave" ${d.set ? '' : 'disabled'}>Teil speichern</button></div>
  </section>`;
}

// ---------------------------------------------------------------- actions
// equip like the game: what he wore on that slot goes back into the inventory, the piece leaves whoever wore it
function equip(uid, id) {
  const p = INVD.pots.find(x => x.uid === uid); if (!p || id == null) return null;
  const from = p.char && p.char !== id ? p.char : null, out = INVD.pots.find(x => x.char === id && x.slot === p.slot && x.uid !== uid) || null;
  if (out) out.char = null;
  p.char = id; if (!owns(id)) INVD.own.push(id);
  save(); return {out, from};
}
function unequip(uid) { const p = INVD.pots.find(x => x.uid === uid); if (!p || !p.char) return null; p.char = null; save(); return p; }
function saveForm(d) {
  const np = {slot: d.slot, set: d.set, lv: Math.max(0, Math.min(12, +d.lv || 0)), main: potMainOf(d.slot, d), rolls: Object.assign({}, d.subs)};
  const old = d.uid ? INVD.pots.find(x => x.uid === d.uid) : null;
  if (!old) { const p = Object.assign({uid: uidNew(), char: null, lock: false}, np); INVD.pots.unshift(p); IV.fresh.add(p.uid); save(); return p.uid; }
  if (old.char && np.slot !== old.slot) { old.char = null; toast(tr('Das Teil liegt jetzt im Inventar (anderer Platz).')); }
  Object.assign(old, np); save(); return old.uid;
}
// pieces from screenshots (HFH.POTREAD, like the CC-Simulator)
const dzSame = (a, b) => a.slot === b.slot && a.set === b.set && +a.lv === +b.lv && a.main === b.main && JSON.stringify(Object.entries(a.rolls || {}).sort()) === JSON.stringify(Object.entries(b.rolls || {}).sort());
function dzPiece(r) { const p = r && r.piece; if (!p || !p.set || !p.slot || p.lv == null || !p.main) return null; return {slot: p.slot, set: p.set, lv: p.lv, main: potMainOf(p.slot, {set: p.set, main: p.main}), rolls: Object.assign({}, p.rolls)}; }
let busy = false;
async function readPics(files) {
  files = [...(files || [])].filter(f => f && (/^image\//.test(f.type || '') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(f.name || '')));
  if (!files.length) { toast(tr('Keine Bilder gefunden.')); return; }
  for (const f of files) IV.tray.push({id: uidNew(), name: f.name || 'Bild', state: 'wait', file: f});
  if (IV.tab !== 'pot') { IV.tab = 'pot'; store.set('invTab', 'pot'); }
  redraw();
  if (busy) return; busy = true;
  let saved = 0;
  try {
    let it;
    while ((it = IV.tray.find(x => x.state === 'wait'))) {
      await new Promise(r => setTimeout(r, 0));
      try { it.res = HFH.POTREAD ? await HFH.POTREAD.readFile(it.file) : {ok: false, issues: ['noPanel']}; } catch (e) { it.res = {ok: false, issues: ['noPanel']}; }
      delete it.file;
      const p = dzPiece(it.res);
      if (p && it.res.ok && !INVD.pots.some(q => dzSame(q, p))) { const np = Object.assign({uid: uidNew(), char: null, lock: false}, p); INVD.pots.unshift(np); IV.fresh.add(np.uid); it.state = 'saved'; it.uid = np.uid; saved++; save(); }
      else it.state = !p ? 'none' : it.res.ok ? 'dup' : 'check';
      if (onPage()) redraw();
    }
  } finally { busy = false; }
  if (saved) { toast(tr('Teile gespeichert') + ': ' + saved); api.changed(); }
}

// ---------------------------------------------------------------- drawing and binding
const onPage = () => !!document.querySelector('.iv');
function redraw(focusSel) {
  const keep = ['.iv-pll', '.iv-rc', '.iv-inv', '.iv-trl', '.iv-pot'].map(s => { const e = document.querySelector(s); return e ? [s, e.scrollTop] : null; }).filter(Boolean), y = window.scrollY;
  const db = document.querySelector('#ivDlg .iv-db'), dtop = db ? db.scrollTop : 0;
  api.redraw();
  keep.forEach(([s, t]) => { const e = document.querySelector(s); if (e) e.scrollTop = t; });
  if (window.scrollY !== y) window.scrollTo(0, y);
  const nd = document.querySelector('#ivDlg .iv-db'); if (nd) nd.scrollTop = dtop;
  if (focusSel) { const el = document.querySelector(focusSel); if (el) el.focus({preventScroll: true}); }
}
const open = (kind, ret, extra) => { IV.dlg = Object.assign({kind}, extra || {}); IV.ret = ret || null; IV.del = false; redraw(); };
const close = ret => { const r = ret || IV.ret; IV.dlg = null; IV.del = false; IV.form = null; IV.fd = null; redraw(r); };
const setTab = k => { IV.tab = k; store.set('invTab', k); IV.dlg = null; redraw(`#ivTab-${k}`); };
let pasteOn = false;
function bind(root) {
  const app = document.getElementById('app'); if (app) app.dataset.ivt = IV.tab;
  const tl = root.querySelector('.iv-tabs'), tbs = [...tl.querySelectorAll('[data-ivtab]')];
  tbs.forEach(b => b.addEventListener('click', () => setTab(b.dataset.ivtab)));
  tl.addEventListener('keydown', e => {
    const i = tbs.indexOf(document.activeElement); if (i < 0) return;
    const j = e.key === 'ArrowRight' ? (i + 1) % tbs.length : e.key === 'ArrowLeft' ? (i + tbs.length - 1) % tbs.length : e.key === 'Home' ? 0 : e.key === 'End' ? tbs.length - 1 : -1;
    if (j >= 0) { e.preventDefault(); setTab(tbs[j].dataset.ivtab); }
  });
  // imports
  const sf = root.querySelector('#ivScanF');
  root.querySelector('#ivScan').addEventListener('click', () => sf.click());
  sf.addEventListener('change', async () => {
    const f = sf.files[0]; sf.value = ''; if (!f) return;
    try { let o = window.HFHKlar.lies(await f.text()); if (o && o.hfhcap) o = await capToScan(o); IV.msg = tr('Scan geladen') + ': ' + scanImport(o); api.changed(); }
    catch (e) { IV.msg = window.HFHKlar(e); }
    redraw('#ivScan');
  });
  root.querySelector('#ivTeam').addEventListener('click', () => { IV.msg = tr('Übernommen') + ': ' + teamImport(api.myTeam()); api.changed(); redraw('#ivTeam'); });
  const wipe = root.querySelector('#ivWipe');
  wipe.addEventListener('click', () => {
    if (wipe.dataset.ask !== '1') { wipe.dataset.ask = '1'; wipe.textContent = tr('Wirklich leeren?'); return; }
    INVD.own = []; INVD.mems = {}; INVD.roster = {}; INVD.pots = []; INVD.scan = null; save(); IV.msg = tr('Inventar geleert.'); api.changed(); redraw('#ivWipe');
  });
  const pd = root.querySelector('#ivPdlg'); if (pd) bindPlayerDlg(pd);
  if (IV.tab === 'chars') return bindChars(root);
  if (IV.tab === 'mems') return bindMems(root);
  bindPot(root);
}
function bindPot(root) {
  const q = root.querySelector('#ivQ');
  if (q) q.addEventListener('input', e => { IV.q = e.target.value; const w = IV.q.trim().toLowerCase(); root.querySelectorAll('.iv-pi').forEach(b => { b.hidden = !!w && !b.dataset.ivn.includes(w); }); });
  root.querySelectorAll('[data-ivc]').forEach(b => b.addEventListener('click', () => { IV.char = +b.dataset.ivc; store.set('invChar', IV.char); redraw(`[data-ivc="${IV.char}"]`); }));
  root.querySelectorAll('[data-ivcn]').forEach(b => b.addEventListener('click', () => {
    const vis = [...root.querySelectorAll('.iv-pi')].filter(x => !x.hidden).map(x => +x.dataset.ivc), on0 = root.querySelector('.iv-pi.on');
    if (!vis.length) return;
    const d = +b.dataset.ivcn, k = on0 ? vis.indexOf(+on0.dataset.ivc) : -1, i = k < 0 ? (d > 0 ? -1 : 0) : k;
    IV.char = vis[(i + d + vis.length) % vis.length]; store.set('invChar', IV.char); redraw(`[data-ivcn="${d}"]`);
    const on = document.querySelector('.iv-pll .iv-pi.on'); if (on) on.scrollIntoView({block: 'nearest', inline: 'nearest'});
  }));
  const slot = (s, sel) => { IV.slot = s; IV.lim = 60; redraw(sel); };
  root.querySelectorAll('[data-ivw]').forEach(b => b.addEventListener('click', () => slot(IV.slot === b.dataset.ivw ? 'all' : b.dataset.ivw, `[data-ivw="${b.dataset.ivw}"]`)));
  root.querySelectorAll('[data-ivs]').forEach(b => b.addEventListener('click', () => slot(b.dataset.ivs, `[data-ivs="${b.dataset.ivs}"]`)));
  root.querySelectorAll('[data-ivp]').forEach(b => b.addEventListener('click', () => { IV.sel = b.dataset.ivp; open('piece', `[data-ivp="${CSS.escape(IV.sel)}"]`); }));
  const mo = root.querySelector('#ivMore'); if (mo) mo.addEventListener('click', () => { IV.lim += 60; redraw(); });
  const fi = root.querySelector('#ivFile');
  root.querySelector('#ivPics').addEventListener('click', () => fi.click());
  fi.addEventListener('change', () => { const f = [...fi.files]; fi.value = ''; readPics(f); });
  // drop pictures anywhere on the potentials, or paste them
  const pot = root.querySelector('.iv-pot');
  pot.addEventListener('dragover', e => { if ([...(e.dataTransfer.types || [])].includes('Files')) { e.preventDefault(); pot.classList.add('iv-drop'); } });
  pot.addEventListener('dragleave', e => { if (e.target === pot) pot.classList.remove('iv-drop'); });
  pot.addEventListener('drop', e => { e.preventDefault(); pot.classList.remove('iv-drop'); readPics(e.dataTransfer.files); });
  if (!pasteOn) { pasteOn = true; document.addEventListener('paste', e => { if (!onPage() || IV.tab !== 'pot' || IV.dlg) return; const fs = [...(e.clipboardData ? e.clipboardData.files : [])]; if (fs.length) { e.preventDefault(); readPics(fs); } }); }
  root.querySelector('#ivAdd').addEventListener('click', () => { IV.form = {slot: IV.slot !== 'all' ? IV.slot : 'I', set: null, lv: 12, subs: {}}; open('form', '#ivAdd'); });
  const sb = root.querySelector('#ivSortB'), sm = root.querySelector('#ivSortM'), its = [...sm.querySelectorAll('[data-ivso]')];
  const smOut = e => { if (!sm.contains(e.target) && e.target !== sb && !sb.contains(e.target)) smClose(false); };
  const smClose = focus => { if (sm.hidden) return; sm.hidden = true; sb.setAttribute('aria-expanded', 'false'); document.removeEventListener('pointerdown', smOut, true); if (focus) sb.focus(); };
  sb.addEventListener('click', () => { if (!sm.hidden) return smClose(true); sm.hidden = false; sb.setAttribute('aria-expanded', 'true'); document.addEventListener('pointerdown', smOut, true); (its.find(x => x.getAttribute('aria-checked') === 'true') || its[0]).focus(); });
  sm.addEventListener('keydown', e => {
    const i = its.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); its[(i + (e.key === 'ArrowDown' ? 1 : its.length - 1)) % its.length].focus(); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); smClose(true); }
    else if (e.key === 'Tab') smClose(false);
  });
  its.forEach(x => x.addEventListener('click', () => { document.removeEventListener('pointerdown', smOut, true); IV.sort = x.dataset.ivso; store.set('invSort', IV.sort); IV.lim = 60; redraw('#ivSortB'); }));
  root.querySelector('#ivFbtn').addEventListener('click', () => { IV.fd = clone(IV.f); open('filter', '#ivFbtn', {view: 'main'}); });
  root.querySelectorAll('[data-ivtrx]').forEach(b => b.addEventListener('click', () => { IV.tray = IV.tray.filter(x => x.id !== b.dataset.ivtrx); redraw('#ivPics'); }));
  root.querySelectorAll('[data-ivtro]').forEach(b => b.addEventListener('click', () => { IV.sel = b.dataset.ivtro; open('piece', `[data-ivtro="${CSS.escape(IV.sel)}"]`); }));
  root.querySelectorAll('[data-ivtra]').forEach(b => b.addEventListener('click', () => {
    const it = IV.tray.find(x => x.id === b.dataset.ivtra), p = it && dzPiece(it.res); if (!p) return;
    const np = Object.assign({uid: uidNew(), char: null, lock: false}, p); INVD.pots.unshift(np); IV.fresh.add(np.uid); it.state = 'saved'; it.uid = np.uid; save(); api.changed(); redraw(`[data-ivtro="${CSS.escape(np.uid)}"]`);
  }));
  root.querySelectorAll('[data-ivtrc]').forEach(b => b.addEventListener('click', () => {
    const it = IV.tray.find(x => x.id === b.dataset.ivtrc); if (!it) return;
    const p = (it.res && it.res.piece) || {};
    IV.form = {slot: p.slot || 'I', set: p.set || null, lv: p.lv != null ? p.lv : 12, main: p.main, subs: Object.assign({}, p.rolls || {}), tray: it.id}; open('form', '#ivPics');
  }));
  const tc = root.querySelector('#ivTrClr'); if (tc) tc.addEventListener('click', () => { IV.tray = IV.tray.filter(x => x.state === 'wait'); redraw('#ivPics'); });
  const dlg = root.querySelector('#ivDlg'); if (dlg) bindDlg(dlg); else IV.dlg = null;
}
function bindDlg(dlg) {
  if (!dlg.open) { try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); } }
  dlg.addEventListener('cancel', e => {
    e.preventDefault();
    if (IV.del) { IV.del = false; redraw('#ivDel'); }
    else if (IV.dlg && IV.dlg.kind === 'filter' && IV.dlg.view !== 'main') { IV.dlg.view = 'main'; redraw('#ivDlg .iv-pick'); }
    else if (IV.dlg && IV.dlg.kind === 'form' && IV.form && IV.form.uid) { IV.form = null; IV.dlg = {kind: 'piece'}; redraw('#ivEdit'); }
    else close();
  });
  dlg.addEventListener('click', e => { if (e.target === dlg) close(); });
  dlg.querySelectorAll('[data-ivclose]').forEach(b => b.addEventListener('click', () => close()));
  const k = IV.dlg.kind;
  if (k === 'piece') bindPiece(dlg);
  else if (k === 'filter') bindFilter(dlg);
  else if (k === 'form') bindForm(dlg);
}
function bindPiece(dlg) {
  const uid = IV.sel, p = INVD.pots.find(x => x.uid === uid); if (!p) return;
  const {ids} = potChars(), cur = curOf(ids);
  const on = dlg.querySelector('#ivOn'); if (on) on.addEventListener('click', () => {
    const r = equip(uid, cur); if (!r) return;
    toast(`${ivLabel(p)} → ${short(cur)}`, r.out ? tr('Zurück ins Inventar') + ': ' + ivLabel(r.out) : r.from ? tr('Vorher bei') + ' ' + short(r.from) : '');
    api.changed(); close(`[data-ivp="${CSS.escape(uid)}"]`);
  });
  const off = dlg.querySelector('#ivOff'); if (off) off.addEventListener('click', () => { if (unequip(uid)) { toast(tr('Abgelegt') + ': ' + ivLabel(p)); api.changed(); } close('#ivFbtn'); });
  const lk = dlg.querySelector('#ivLock'); if (lk) lk.addEventListener('click', () => { p.lock = !p.lock; save(); toast(tr(p.lock ? 'Gesperrt' : 'Entsperrt')); IV.ret = `[data-ivp="${CSS.escape(uid)}"]`; redraw('#ivLock'); });
  const ed = dlg.querySelector('#ivEdit'); if (ed) ed.addEventListener('click', () => { IV.form = {uid, slot: p.slot, set: p.set, lv: p.lv, main: p.slot !== 'I' && HFH.POT_MAIN[p.slot] ? p.main : undefined, subs: Object.assign({}, p.rolls || {})}; IV.dlg = {kind: 'form'}; redraw('#aiFsave'); });
  const de = dlg.querySelector('#ivDel'); if (de) de.addEventListener('click', () => { if (p.lock) { toast(tr('Gesperrte Teile kann man nicht löschen')); return; } IV.del = true; redraw('#ivDelN'); });
  const dy = dlg.querySelector('#ivDelY'); if (dy) dy.addEventListener('click', () => { INVD.pots = INVD.pots.filter(x => x.uid !== uid); save(); IV.sel = null; IV.fresh.delete(uid); toast(tr('Teil gelöscht')); api.changed(); close('#ivFbtn'); });
  const dn = dlg.querySelector('#ivDelN'); if (dn) dn.addEventListener('click', () => { IV.del = false; redraw('#ivDel'); });
}
function bindFilter(dlg) {
  const f = IV.fd, re = sel => redraw(sel), tog = (arr, v) => { const i = arr.indexOf(v); if (i < 0) arr.push(v); else arr.splice(i, 1); };
  dlg.querySelectorAll('[data-ivfv]').forEach(b => b.addEventListener('click', () => { IV.dlg.view = b.dataset.ivfv; re(IV.dlg.view === 'main' ? '#ivFok' : '#ivDlg .iv-db button'); }));
  dlg.querySelectorAll('[data-ivfx]').forEach(b => b.addEventListener('click', () => { f.sets = f.sets.filter(x => x !== b.dataset.ivfx); re('[data-ivfv="sets"]'); }));
  dlg.querySelectorAll('[data-ivfs]').forEach(b => b.addEventListener('click', () => { tog(f.sets, b.dataset.ivfs); re(`[data-ivfs="${CSS.escape(b.dataset.ivfs)}"]`); }));
  dlg.querySelectorAll('[data-ivfclr]').forEach(b => b.addEventListener('click', () => { f.sets = []; re('[data-ivfclr]'); }));
  dlg.querySelectorAll('[data-ivfl]').forEach(b => b.addEventListener('click', () => { f.lock = b.dataset.ivfl; re(`[data-ivfl="${f.lock}"]`); }));
  dlg.querySelectorAll('[data-ivfw]').forEach(b => b.addEventListener('click', () => { f.where = b.dataset.ivfw; re(`[data-ivfw="${f.where}"]`); }));
  const who = dlg.querySelector('#ivFwho'); if (who) who.addEventListener('change', e => { f.who = e.target.value; re('#ivFwho'); });
  const rs = dlg.querySelector('#ivFreset'); if (rs) rs.addEventListener('click', () => { IV.fd = ivNoF(); re('#ivFreset'); });
  const ok = dlg.querySelector('#ivFok'); if (ok) ok.addEventListener('click', () => { IV.f = IV.fd; IV.lim = 60; close('#ivFbtn'); });
}
function bindForm(dlg) {
  const d = IV.form, re = sel => redraw(sel);
  dlg.querySelectorAll('[data-aifs]').forEach(b => b.addEventListener('click', () => { d.slot = b.dataset.aifs; if (!HFH.POT_MAIN[d.slot] || !HFH.POT_MAIN[d.slot].includes(d.main)) delete d.main; re(`[data-aifs="${d.slot}"]`); }));
  dlg.querySelectorAll('[data-aifset]').forEach(b => b.addEventListener('click', () => { d.set = b.dataset.aifset; re(`[data-aifset="${CSS.escape(d.set)}"]`); }));
  const mn = dlg.querySelector('#aiFmain'); if (mn) mn.addEventListener('change', e => { d.main = e.target.value; re('#aiFmain'); });
  const lv = dlg.querySelector('#aiFlv'); if (lv) { lv.addEventListener('input', e => { dlg.querySelector('#aiFlvN').textContent = '+' + e.target.value; }); lv.addEventListener('change', e => { d.lv = +e.target.value; re('#aiFlv'); }); }
  dlg.querySelectorAll('[data-aifk]').forEach(s => s.addEventListener('change', () => { const o = s.dataset.aifk, n = d.subs[o]; delete d.subs[o]; d.subs[s.value] = n; re(`[data-aifk="${s.value}"]`); }));
  dlg.querySelectorAll('[data-aifd]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.aifd; d.subs[k] = (d.subs[k] || 0) - 1; if (d.subs[k] <= 0) delete d.subs[k]; re(d.subs[k] ? `[data-aifd="${k}"]` : '#aiFadd'); }));
  dlg.querySelectorAll('[data-aifi]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.aifi; d.subs[k] = Math.min(5, (d.subs[k] || 0) + 1); re(`[data-aifi="${k}"]`); }));
  const add = dlg.querySelector('#aiFadd'); if (add) add.addEventListener('click', () => { const k = POT_SUBKEYS.find(x => d.subs[x] == null); if (k) d.subs[k] = 1; re(`[data-aifk="${k}"]`); });
  dlg.querySelector('#aiFx').addEventListener('click', () => { if (d.uid) { IV.form = null; IV.dlg = {kind: 'piece'}; redraw('#ivEdit'); } else close(); });
  dlg.querySelector('#aiFsave').addEventListener('click', () => {
    if (!d.set) return;
    const uid = saveForm(d);
    if (d.tray) { const it = IV.tray.find(x => x.id === d.tray); if (it) { it.state = 'saved'; it.uid = uid; } }
    toast(tr('Teil gespeichert'), `${d.slot} · ${ivSetName(d.set)} +${Math.max(0, Math.min(12, +d.lv || 0))}`); api.changed();
    if (d.uid) { IV.sel = uid; IV.form = null; IV.dlg = {kind: 'piece'}; IV.ret = `[data-ivp="${CSS.escape(uid)}"]`; redraw('#ivEdit'); }
    else close(`[data-ivp="${CSS.escape(uid)}"]`);
  });
}

return {html, bind, owns, build, rosterOf, worn, potOf,
  count: () => INVD.own.length, empty: () => !INVD.own.length && !INVD.pots.length,
  ownIds: () => INVD.own.slice(), tab: () => IV.tab};
};
})(typeof window !== 'undefined' ? window : globalThis);
