/* Why this value? (4.63.253, the user: "bei jedem Log-Eintrag ein kleiner Pfeil nach unten, der aufklappt, welche Buffs auf dem
   Charakter waren und welche Stats er in dem Moment hatte"). The engine (opts.explain) writes a breakdown per action (Sim.explainAct);
   here every buff gets its source as a plain label at that moment (so the breakdown can be stored and shown later), and
   HFH.whyHtml draws it: stat = base + buffs, x skill %, + extra power, x crit, x technique, x2, x counter, x specialty, = value. */
(function (root) {
'use strict';
const HFH = root.HFH;
const de = () => HFH.LANG === 'de';
const tc = s => String(s || '').toLowerCase().replace(/(^|[\s(\-\/„"])([a-zà-ÿ])/g, (m, a, b) => a + b.toUpperCase());
const STATN = {de: {Power: 'Power', Quick: 'Quick', Set: 'Set', Serve: 'Serve', Receive: 'Receive', Block: 'Block', Save: 'Save', Awareness: 'Awareness', Reflex: 'Reflex', Strength: 'Strength', Spirit: 'Spirit', AtkTech: 'ATK Technique', DefTech: 'DEF Technique'}};
const sn = s => STATN.de[s] || s;
// label of a buff's source like in the game ("Source: KORAI HOSHIUMI (Winter Sports)"), without the match window's helpers
HFH.whyLabel = function (sim, b, p) {
  const f = b.from, k = String(b.key || ''), D = de();
  const bondName = nm => nm ? (typeof nm === 'object' ? (nm[HFH.LANG] || nm.en || '') : nm) : '';
  if (/^pot:/.test(k)) return {name: 'Potentials', sub: ''};
  if (/^cheer:/.test(k)) return {name: 'Cheers', sub: ''};
  if (/^res:/.test(k)) return {name: D ? 'Resonanz' : 'Resonance', sub: ''};
  if (/^train:/.test(k)) return {name: 'Training', sub: ''};
  if (/^collp?:/.test(k)) return {name: D ? 'Sammlungs-Bond' : 'Collection bond', sub: ''};
  if (/^gallery:/.test(k)) return {name: D ? 'Galerie' : 'Gallery', sub: ''};
  if (/^mem:base:/.test(k)) return {name: D ? 'Memory-Werte' : 'Memory stats', sub: p && p.memory ? p.memory.name.split(':')[0].trim() : ''};
  if (k === 'coach:basic') return {name: D ? 'Coach-Grundwerte' : 'Coach basic stats', sub: sim && sim.coach ? String(sim.coach) : ''};
  if (!f) return {name: k ? k.split(':')[0] : '?', sub: ''};
  if (f.kind === 'kit') {
    // the slot: the numbers the effect reads (b.src, kits_base.js), else the skill that ran, else the key ("suR2:Reflex")
    const sl = String(b.src || '').match(/\b(S[1-4]|R[1-5])\b/g);
    let sk = '', slot = '';
    if (sl) { const u = [...new Set(sl)]; slot = u.join(' + '); const d = u.length === 1 && f.p && f.p.ch.skills[u[0]]; sk = d && d.name ? d.name : ''; }
    else if (f.skill) { sk = f.skill.name || ''; slot = f.skill.slot || ''; }
    if (!slot && !sk) { const m = String(b.src || k).match(/(S[1-4]|R[24])/); slot = m ? m[1] : ''; const d = slot && f.p && f.p.ch.skills[slot]; sk = d && d.name ? d.name : ''; }
    if (slot === 'BOND') return {name: 'Bond' + (sk ? ' „' + tc(sk) + '“' : ''), sub: f.p ? f.p.short : ''};
    // a resonance step has no name of its own: say that it is one
    if (/^R\d/.test(slot) && !sk) slot = (D ? 'Resonanz ' : 'Resonance ') + slot;
    else if (/^R\d/.test(slot) && /\(R\d\)$/.test(sk)) sk = sk.replace(/\s*\(R\d\)$/, '');
    return {name: f.p ? f.p.name : '?', sub: [slot, sk ? tc(sk) : ''].filter(Boolean).join(' · ')};
  }
  if (f.kind === 'mem') return {name: 'Memory' + (f.p && f.p.memory ? ': ' + f.p.memory.name.split(':')[0].trim() : ''), sub: f.p && f.p !== p ? f.p.short : ''};
  if (f.kind === 'set') { const c = f.p && f.p.cfg && f.p.cfg.pot; const s = c && (/2/.test(k) ? c.set2 : c.set4); return {name: (s || c && c.set4 || 'Set') + (D ? ' (Set-Bonus)' : ' (set bonus)'), sub: f.p && f.p !== p ? f.p.short : ''}; }
  if (f.kind === 'bond') return {name: 'Bond' + (bondName(f.name) ? ' „' + bondName(f.name) + '“' : ''), sub: ''};
  if (f.kind === 'coachpa') return {name: D ? 'Coach · Positional Advantage' : 'Coach · Positional Advantage', sub: ''};
  if (f.kind === 'coach') return {name: 'Coach' + (sim && sim.coach ? ' ' + sim.coach : ''), sub: ''};
  if (f.kind === 'school') return {name: D ? 'Schul-Bonus' : 'School bonus', sub: ''};
  if (f.kind === 'static') return {name: k.split(':')[0], sub: ''};
  return {name: f.kind || '?', sub: ''};
};
// numbers
const n0 = v => Math.round(v).toLocaleString(de() ? 'de-DE' : 'en-US');
const n1 = v => (Math.round(v * 10) / 10).toLocaleString(de() ? 'de-DE' : 'en-US', {maximumFractionDigits: 1});
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const sg = v => (v >= 0 ? '+' : '−') + n1(Math.abs(v));
const MODE = {de: {flat: 'fest', late: 'fest, nach %', base: 'vom Grundwert', pct: '', mul: ''}, en: {flat: 'flat', late: 'flat, after %', base: 'of base', pct: '', mul: ''}};
function itemVal(it, sec) {
  if (it.mode === 'mul') return '×' + n1(it.v);
  if (sec) return sg(it.v) + ' %';
  if (it.mode === 'flat' || it.mode === 'late') return sg(it.v);
  return sg(it.v) + ' %';
}
function itemRow(it, sec) {
  const M = MODE[de() ? 'de' : 'en'];
  const stk = it.stacks > 1 || it.max > 1 ? ` <span class="wy-stk">${it.stacks}${it.max ? '/' + it.max : ''}×</span>` : '';
  const kind = sec ? '' : ` <span class="wy-md">${esc(M[it.mode] || '')}</span>`;
  return `<li class="${it.v < 0 || it.debuff ? 'neg' : ''}"><span class="wy-src">${esc(it.label)}${it.sub ? ` <small>${esc(it.sub)}</small>` : ''}</span><span class="wy-v">${itemVal(it, sec)}${stk}${kind}</span></li>`;
}
function statBlock(title, st, sec, extraLines) {
  const D = de(), items = (st.items || []).slice().sort((a, b) => Math.abs(b.v) - Math.abs(a.v));
  const base = sec ? n1(st.base) + ' %' : n0(st.base);
  const val = sec ? n1(st.value) + ' %' : n0(st.value);
  return `<div class="wy-st"><div class="wy-h"><b>${esc(title)}</b><span>${D ? 'Grundwert' : 'Base'} ${base} → <b>${val}</b></span></div>${items.length || (extraLines && extraLines.length) ? `<ul>${items.map(i => itemRow(i, sec)).join('')}${(extraLines || []).join('')}</ul>` : `<p class="wy-none">${D ? 'keine Buffs' : 'no buffs'}</p>`}</div>`;
}
// the whole breakdown of one action
HFH.whyHtml = function (w) {
  if (!w) return '';
  const D = de(), L = [];
  const st = w.st, extraL = [];
  if (st.awaken) extraL.push(`<li><span class="wy-src">${D ? 'Team-Morale-Awakening' : 'Team Morale Awakening'}</span><span class="wy-v">${sg(st.awaken)} %</span></li>`);
  if (st.tired) extraL.push(`<li class="neg"><span class="wy-src">${D ? 'Müdigkeit (Ausdauer)' : 'Fatigue (stamina)'}</span><span class="wy-v">−${n1(st.tired)} %</span></li>`);
  L.push(statBlock(sn(w.stat) + (D ? ' im Moment' : ' at that moment'), st, false, extraL));
  // the value step by step
  const steps = [];
  let v = st.value * w.pct / 100;
  steps.push([`${sn(w.stat)} ${n0(st.value)} × ${D ? 'Skill' : 'skill'} ${n1(w.pct)} %`, n0(v)]);
  for (const e of w.extra || []) { v += e.v; steps.push([`+ ${esc(e.label || (D ? 'Extra-Power' : 'Extra power'))}${e.sub ? ` <small>${esc(e.sub)}</small>` : ''}${e.pct != null ? ` (${n1(e.pct)} % ${sn(e.ref)})` : ''}${e.crit ? (D ? ' · bei Krit' : ' · on crit') : e.nonCrit ? (D ? ' · ohne Krit' : ' · no crit') : ''}`, sg(e.v)]); }
  // every factor with the running value after it (as in the engine: crit and technique, then the co-blockers, then the factors)
  v = Math.max(0, v);
  const mul = (f, txt) => { v *= f; steps.push([txt, n0(v)]); };
  if (w.crit) { const s = w.critS.value + (w.critS.add || 0); mul(w.critF, `× ${D ? 'Krit' : 'Crit'} ${n1(w.critF)} (${sn(w.critS.name)} ${n1(s)} %${w.forceCrit ? (D ? ', sicherer Krit' : ', sure crit') : ''})`); }
  const tech = w.tech.value + (w.tech.add || 0);
  if (tech) mul(1 + tech / 100, `× ${sn(w.tech.name)} ${n1(1 + tech / 100)} (${n1(tech)} %)`);
  if (w.pool) { const pv = w.pool / (w.x2 || 1); v += pv; steps.push([`+ ${D ? 'Mitblocker (ihr Block × Skill des Anführers)' : 'Co-blockers (their Block × the leader’s skill)'}`, sg(pv)]); }
  if (w.x2 > 1) mul(w.x2, `× 2 (${D ? 'jede Aktion, wie auf dem Server' : 'every action, as on the server'})`);
  if (w.counter) mul(1 + w.counter / 100, `× ${n1(1 + w.counter / 100)} (${D ? 'Konter-Specialty' : 'counter specialty'} ${sg(w.counter)} %)`);
  if (w.spec) mul(1 + w.spec / 100, `× ${n1(1 + w.spec / 100)} (${D ? 'eigene Specialty' : 'own specialty'} ${sg(w.spec)} %)`);
  if (w.blockers > 1) mul(w.blockers, `× ${w.blockers} (${D ? 'Blocker' : 'blockers'})`);
  if (w.mult !== 1) mul(w.mult, `× ${n1(w.mult)} (${D ? 'weitere Faktoren' : 'other factors'})`);
  steps.push([`<b>= ${D ? 'Wert' : 'Value'}</b>`, `<b>${n0(w.power)}</b>`]);
  L.push(`<div class="wy-st"><div class="wy-h"><b>${D ? 'So entsteht der Wert' : 'How the value comes about'}</b></div><ul class="wy-steps">${steps.map(([a, b]) => `<li><span class="wy-src">${a}</span><span class="wy-v">${b}</span></li>`).join('')}</ul></div>`);
  // crit chance, crit size, technique: the stats behind them
  const ch = w.chance;
  L.push(statBlock(`${sn(ch.name)} (${D ? 'Krit-Chance' : 'crit chance'})${w.noCrit ? (D ? ' · kein Krit möglich' : ' · no crit possible') : ''}`, ch, true));
  L.push(statBlock(`${sn(w.critS.name)} (${D ? 'Krit-Stärke' : 'crit size'})`, w.critS, true, w.critS.add ? [`<li><span class="wy-src">${D ? 'Skill-Zusatz' : 'Skill extra'}</span><span class="wy-v">${sg(w.critS.add)} %</span></li>`] : null));
  L.push(statBlock(sn(w.tech.name), w.tech, true, w.tech.add ? [`<li><span class="wy-src">${D ? 'Skill-Zusatz' : 'Skill extra'}</span><span class="wy-v">${sg(w.tech.add)} %</span></li>`] : null));
  L.push(`<p class="wy-foot">${D ? 'Ausdauer' : 'Stamina'} ${w.stamina}/${w.maxStamina} · Morale ${w.morale}${w.awake ? (D ? ' · Awakening aktiv' : ' · Awakening on') : ''}</p>`);
  return `<div class="wy">${L.join('')}</div>`;
};
// the plain data the engine keeps (labels instead of the live source objects)
HFH.whyPlain = function (sim, p, w) {
  const lab = it => { const l = HFH.whyLabel(sim, it, p); const o = Object.assign({}, it, {label: l.name, sub: l.sub}); delete o.from; delete o.key; delete o.src; return o; };
  const fix = st => st && Object.assign({}, st, {items: (st.items || []).map(lab)});
  return Object.assign({}, w, {st: fix(w.st), chance: fix(w.chance), critS: fix(w.critS), tech: fix(w.tech), extra: (w.extra || []).map(e => e.from || e.key ? lab(e) : Object.assign({}, e, {label: de() ? 'Extra-Power des Skills' : 'Skill extra power', sub: ''}))});
};
// style of the breakdown (match window and result log)
if (typeof document !== 'undefined' && !document.getElementById('wy-css')) {
  const css = `.wy{font:12px/1.45 var(--f-body,system-ui);display:grid;gap:8px;padding:8px 6px 6px;white-space:normal}
.wy-st{background:rgba(127,140,170,.10);border-radius:8px;padding:6px 8px}
.wy-h{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:3px}
.wy-h span{opacity:.85}
.wy ul{list-style:none;margin:0;padding:0;display:grid;gap:2px}
.wy li{display:flex;justify-content:space-between;gap:10px}
.wy li.neg .wy-v{color:#e0605a}
.wy-src small{opacity:.7}
.wy-v{white-space:nowrap;font-variant-numeric:tabular-nums;text-align:right}
.wy-md,.wy-stk{opacity:.65;font-size:11px}
.wy-none,.wy-foot{margin:0;opacity:.75}
.wy-tg{border:0;background:none;color:inherit;cursor:pointer;padding:0 4px;font-size:11px;line-height:1;opacity:.7;transition:transform .15s}
.wy-tg:hover{opacity:1}.wy-tg[aria-expanded="true"]{transform:rotate(180deg)}
.log .wy-ln{display:flex;align-items:baseline;gap:2px}.log .wy-ln .wy-tg{flex:none}
.log .wy{font-family:var(--f-body,system-ui)}
.log .wy-box{display:block}.log .wy-box[hidden]{display:none}`;
  const add = () => { const el = document.createElement('style'); el.id = 'wy-css'; el.textContent = css; document.head.appendChild(el); };
  if (document.head) add(); else document.addEventListener('DOMContentLoaded', add);
}
})(typeof window !== 'undefined' ? window : globalThis);
