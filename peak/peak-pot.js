/* Peak Challenge – tab "Potentials" (12.11.2026, new calculation 18.12.2026 with tools/peak/pot/peakpot.js: Global and JP cards,
 * each in the best meta team of his region that really plays him, see P.method; the text below is the old method of 12.11.):
 * the best potential build per Global character in Peak matches.
 * Data: window.PEAK_POT (peak-pot-data.js), made with the page's match engine (HFH.PvP, first to 5 points). Each character
 * takes the spot of his position in the best Global meta team (lineup after its substitutions; a spiker is the attacker his
 * team plays for, a setter is the one who sets): half of the matches as challenger against the top 5 Global defenses, half as the defense against the top 5
 * Global attack teams. Value: point difference per set from his team's view, the same seeds for every build (SP, UR, SSR:
 * 200 matches per build, the rest 100). Search like the CC-Simulator's Potential-Guide: 4-set, 2-set, slot I, II, IV, VI,
 * 4-set again, then 15 more rolls per substat. f4/f2/fI/fII/fIV/fVI: [option, difference to the best, its standard error].
 * The page calls HFH.peakPot.html() and HFH.peakPot.bind(view) for the tab "pot". Own texts (German, English for the rest). */
(function () {
'use strict';
const H = window.HFH, P = window.PEAK_POT;
if (!H) return;
const CH = {}; for (const c of (window.HFH_RAW && window.HFH_RAW.characters) || []) CH[c.id] = c;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const lang = () => { try { const v = JSON.parse(localStorage.getItem('peak.lang') || 'null'); if (v) return v; } catch (e) { /* no storage */ } return (document.documentElement.lang || 'de').slice(0, 2); };
const GROUPS2 = {Power: ['Status EnH.', 'Morale Surge', 'Power Vibe', 'Power Rise'], Quick: ['Rapid Quick Attack', 'Sharp Sense'], Set: ['Precise Set', 'Precise Serve', 'Setter Dump'],
  Block: ['Precise Block', 'Block Movement'], Receive: ['Assist Receive', 'Supreme Receive'], Awareness: ['Awareness EnH.'], Reflex: ['Forceful Guard']};
const STAT = {Power: 'Power Attack', Quick: 'Quick Attack', Set: 'Set', Serve: 'Serve', Block: 'Block', Receive: 'Receive', Save: 'Save', Awareness: 'Awareness', Strength: 'Strength', Reflex: 'Reflex', Spirit: 'Spirit', AtkTech: 'ATK Technique', DefTech: 'DEF Technique'};
const BONUS = {Power: 'Power Attack +15 %', Quick: 'Quick Attack +15 %', Set: 'Set +15 %', Block: 'Block +15 %', Receive: 'Receive +15 %', Awareness: 'Awareness +7.5 %', Reflex: 'Reflex +7.5 %'};
const bonus = b => (BONUS[b] || b).replace('7.5', L.loc === 'de-DE' ? '7,5' : '7.5');
const basic = k => ['Power', 'Quick', 'Set', 'Serve', 'Block', 'Receive', 'Save'].includes(k);
const mainName = k => STAT[k] + (basic(k) ? ' %' : '');
const T = {
  de: {loc: 'de-DE', title: 'Potentials für die Peak Challenge',
    mode: 'Nur für Peak. Im Club Contest ist oft ein anderer Aufbau besser: oben auf „CC“ umschalten.', cc: 'CC-Fassung', perfect: 'Perfekte Potentials (Peak)',
    intro: 'Für jeden Charakter (Global und JP) der beste Potential-Aufbau in Peak-Matches (ein Satz bis 5 Punkte): 4er- und 2er-Set, das Teil für Platz I, die Hauptwerte auf II, IV und VI und die Reihenfolge der Nebenwerte. Tippe auf einen Charakter für die Details.',
    how2: (d, v, hi, lo) => `Stand ${d} · Engine ${v}. Jeder Charakter spielt im besten Angriffs-Team und im besten Verteidigungs-Team seiner Region, das ihn wirklich einsetzt (Global-Karten in Global-Teams, JP-Karten in allen Teams), gegen die Top 5 der Gegenseite. Spielt ihn kein Meta-Team, oder nur als Starter-Trick (nach Ballwechsel 1 ausgewechselt) bzw. ungenutzt auf der Bank, übernimmt er den Platz seiner Position im besten Team. SP, UR und SSR: ${hi} Matches pro Aufbau, alle anderen ${lo}. Alle Teile auf +12.`,
    xn: {aw: 'Awareness bringt ihm nichts: Seine Angriffs-Crits sind durch Skills erzwungen.', rf: 'Reflex bringt ihm nichts: Seine Abwehr-Crits sind durch Skills erzwungen.'},
    jp: 'JP', spot: 'Kein Meta-Team spielt ihn: auf dem Platz seiner Position im besten Team getestet.', trick: 'Die Meta-Teams nutzen ihn nur als Starter-Trick oder lassen ihn auf der Bank: auf dem Platz seiner Position im besten Team getestet.',
    t3: (sets, d, v) => `2+2+2 (${sets}): ${d} gegenüber 4+2 (${v}). Drei 2er-Boni, aber kein 4er-Effekt.`, t3v: ['besser', 'fast gleich', '4+2 ist besser'],
    how: (d, v) => `Stand ${d} · Engine ${v}. Jeder Charakter übernimmt den Platz seiner Position im besten Global-Meta-Team (Aufstellung nach den Wechseln; ein Angreifer bekommt die Bälle, ein Zuspieler stellt). Die Hälfte der Matches spielt er als Herausforderer gegen die Top 5 Verteidigungen, die andere Hälfte als Verteidigung gegen die Top 5 Angriffsteams. SP, UR und SSR: 200 Matches pro Aufbau, alle anderen 100. Alle Teile auf +12.`,
    noise: 'Die Zahlen sind Punkte pro Satz. Ein Satz ist kurz, deshalb schwankt das Ergebnis: Unterschiede bis etwa 0,1 Punkte liegen im Rahmen der Messgenauigkeit. Was so nah beieinander liegt, steht als „fast gleich“ oder „egal“ da.',
    slotI: 'Platz I hat immer den Hauptwert des Sets, aus dem das Teil kommt. Den Hauptwert wählst du nur auf II, IV und VI.',
    avg: 'Was Potentials im Schnitt bringen, in Punkten pro Satz (in Klammern: Zahl der Charaktere):',
    avgNote: 'Bei Angreifern entscheiden Potentials am meisten. Ein Blocker profitiert nur, wenn er der führende Blocker seines Teams ist (der mit dem höchsten Block oder einem bereiten Block-Ult), denn nur dessen Wert zählt. Bei Zuspielern, Aufschlägern und den meisten Annahme-Spielern ändern die eigenen Potentials das Ergebnis in der Rechnung dieser Seite kaum. Dort ist die Wahl des Sets fast egal.',
    search: 'Suche: Korai, Jazz …', all: 'Alle', allRar: 'Alle Seltenheiten', allRole: 'Alle Rollen', count: n => n === 1 ? '1 Charakter' : n + ' Charaktere', none: 'Keine Treffer.', noData: 'Keine Guide-Daten geladen.',
    role: {power: 'Power-Angreifer', quick: 'Quick-Angreifer', block: 'Blocker', receive: 'Annahme-Spieler', set: 'Zuspieler', dump: 'Setter Dump', serve: 'Aufschläger'},
    gain: 'Punkte pro Satz durch Potentials', gainLow: 'kaum messbar', sets: 'Sets', sameBonus: b => `gleicher 2er-Bonus: ${b}`, slot: 'Platz I', mains: 'Hauptwerte', subs: 'Nebenwerte', test: 'Im Test',
    any: (s) => `${s} +300, egal aus welchem der Sets`, must: (s, from, other, os) => `${s} +300: nur ein Teil aus ${from}. Ein Teil aus ${other} gäbe hier ${os}.`,
    soft: (s, from, other, os) => `${s} +300 aus ${from}. Ein Teil aus ${other} gäbe hier ${os}, das macht aber kaum einen Unterschied.`, set4of: s => `dem 4er-Set (${s})`, set2of: s => `dem 2er-Set (${s})`,
    egal: 'egal', near: 'fast gleich', all4: 'Alle getesteten 4er-Sets sind fast gleich gut.', subNone: 'kein Nebenwert hebt sich messbar ab', flat: 'flach', pts: 'Pkt.', l4: '4er-Set', l2: '2er-Bonus', lsub: 'Nebenwerte (+15 Würfe)',
    sides: {a: 'Nur als Herausforderer getestet.', d: 'Nur als Verteidigung getestet.'}},
  en: {loc: 'en-US', title: 'Potentials for the Peak Challenge',
    mode: 'Peak only. In Club Contest another build is often better: switch to “CC” at the top.', cc: 'CC version', perfect: 'Perfect potentials (Peak)',
    intro: 'For every character (Global and JP) the best potential build in Peak matches (one set to 5 points): 4-set and 2-set, the piece for slot I, the main stats on II, IV and VI and the order of the substats. Tap a character for the details.',
    how2: (d, v, hi, lo) => `As of ${d} · Engine ${v}. Each character plays in the best attack team and the best defense team of his region that really uses him (Global cards in Global teams, JP cards in all teams), against the other side’s top 5. If no meta team plays him, or only as a starter trick (subbed out after rally 1) or unused on the bench, he takes his position’s spot in the best team. SP, UR and SSR: ${hi} matches per build, all others ${lo}. All pieces on +12.`,
    xn: {aw: 'Awareness does nothing for him: his attack crits are forced by skills.', rf: 'Reflex does nothing for him: his defence crits are forced by skills.'},
    jp: 'JP', spot: 'No meta team plays him: tested on his position’s spot in the best team.', trick: 'The meta teams only use him as a starter trick or leave him on the bench: tested on his position’s spot in the best team.',
    t3: (sets, d, v) => `2+2+2 (${sets}): ${d} vs. 4+2 (${v}). Three 2-piece bonuses but no 4-set effect.`, t3v: ['better', 'nearly equal', '4+2 is better'],
    how: (d, v) => `As of ${d} · Engine ${v}. Each character takes the spot of his position in the best Global meta team (lineup after its substitutions; a spiker gets the balls, a setter sets). He plays half of the matches as challenger against the top 5 defenses and the other half as the defense against the top 5 attack teams. SP, UR and SSR: 200 matches per build, all others 100. All pieces on +12.`,
    noise: 'The numbers are points per set. A set is short, so results vary: differences up to about 0.1 points are within measurement accuracy. Options that close are shown as “nearly equal” or “any”.',
    slotI: 'Slot I always has the main stat of the set its piece comes from. You only choose the main stat on II, IV and VI.',
    avg: 'What potentials bring on average, in points per set (in brackets: number of characters):',
    avgNote: 'Potentials matter most for attackers. A blocker only benefits when he is his team’s leading blocker (the one with the highest Block or a ready block Ult), because only that value counts. For setters, servers and most receivers their own potentials hardly change the result in this page’s model, so the choice of set barely matters there.',
    search: 'Search: Korai, Jazz …', all: 'All', allRar: 'All rarities', allRole: 'All roles', count: n => n === 1 ? '1 character' : n + ' characters', none: 'No matches.', noData: 'No guide data loaded.',
    role: {power: 'Power attacker', quick: 'Quick attacker', block: 'Blocker', receive: 'Receiver', set: 'Setter', dump: 'Setter dump', serve: 'Server'},
    gain: 'points per set from potentials', gainLow: 'hardly measurable', sets: 'Sets', sameBonus: b => `same 2-set bonus: ${b}`, slot: 'Slot I', mains: 'Main stats', subs: 'Substats', test: 'In the test',
    any: (s) => `${s} +300, from either set`, must: (s, from, other, os) => `${s} +300: only a piece from ${from}. A piece from ${other} would give ${os} here.`,
    soft: (s, from, other, os) => `${s} +300 from ${from}. A piece from ${other} would give ${os} here, but that hardly matters.`, set4of: s => `the 4-set (${s})`, set2of: s => `the 2-set (${s})`,
    egal: 'any', near: 'nearly equal', all4: 'All tested 4-sets are nearly equally good.', subNone: 'no substat stands out measurably', flat: 'flat', pts: 'pts', l4: '4-set', l2: '2-set bonus', lsub: 'Substats (+15 rolls)',
    sides: {a: 'Only tested as challenger.', d: 'Only tested as defense.'}}
};
let L = T.de;
const num = (v, d) => (+v).toLocaleString(L.loc, {minimumFractionDigits: d == null ? 2 : d, maximumFractionDigits: d == null ? 2 : d});
const sgn = v => (v > 0 ? '+' : v < 0 ? '−' : '±') + num(Math.abs(v));
// an option is as good as the best when its distance is inside the noise of the test
const tied = x => x[1] > -Math.max(0.05, 2 * (x[2] || 0));
const ties = list => (list || []).filter((x, i) => i === 0 || tied(x)).map(x => x[0]);
const subName = k => { const m = String(k).match(/^(\w+?)(Pct|Flat)$/); return m ? STAT[m[1]] + (m[2] === 'Pct' ? ' %' : ' ' + L.flat) : STAT[k] || k; };
const ROLE_COL = {S: '#3f9f48', WS: '#25a9c6', MB: '#d03a38', OP: '#a64cac', Li: '#e59a2f'};
const POS_TXT = {Li: [22, 20, '#9a5a12'], S: [12, 22, '#1d6427'], WS: [33, 18.5], OP: [31, 18.5], MB: [33, 18.5]};
function posIcon(pos) {
  const col = ROLE_COL[pos] || '#888', [w, fs, dark] = POS_TXT[pos] || [30, 18];
  const txt = dark ? `fill="#fff" stroke="${dark}" stroke-width="2.6"` : `fill="${col}" stroke="#fff" stroke-width="3.4"`;
  return `<svg class="posi" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19" fill="rgba(255,255,255,.62)"/><circle cx="20" cy="20" r="15.2" fill="#15151c"/><circle cx="20" cy="20" r="12.8" fill="${col}"/><text x="20" y="${(20 + fs * 0.35).toFixed(1)}" text-anchor="middle" textLength="${w}" lengthAdjust="spacingAndGlyphs" font-size="${fs}" ${txt} stroke-linejoin="round" paint-order="stroke" font-family="Arial Black, Arial, sans-serif" font-weight="900">${pos}</text></svg>`;
}
function face(c) {
  let art = ''; try { art = H.ART && H.ART.half ? H.ART.half(c) : ''; } catch (e) { art = ''; }
  return `<span class="pk-face r-${String(c.rarity).toLowerCase()}" style="--rc:${ROLE_COL[c.pos] || '#888'}" aria-hidden="true"><span class="art">${art}</span>${posIcon(c.pos)}</span>`;
}
const St = {q: '', pos: 'all', rar: 'all', role: 'all', open: new Set()};
const RAR = ['SP', 'UR', 'SSR', 'SR', 'R', 'N'];
function cmp(list, label, cls) {
  if (!list || list.length < 2) return '';
  return `<p class="pp-t">${list.map((x, i) => `<span class="${i === 0 ? 'on' : tied(x) ? 'eq' : ''}">${esc(label(x[0]))}${i === 0 ? '' : ' ' + (Math.abs(x[1]) < 0.005 ? '±0' : sgn(x[1]))}</span>`).join('')}</p>`;
}
function card(c, g) {
  const two = (GROUPS2[g.b2] || []).filter(s => s !== g.s4), st4 = H.setStat(g.s4), st2 = H.setStat(g.s2);
  const altI = (g.fI || []).find(x => x[0] !== g.I), mustI = st4 !== st2 && altI && !tied(altI);
  const from = st4 === g.I ? L.set4of(g.s4) : L.set2of(two.join(' / ')), other = st4 === g.I ? two.join(' / ') : g.s4, os = STAT[st4 === g.I ? st2 : st4];
  const slotI = st4 === st2 ? L.any(STAT[g.I]) : mustI ? L.must(STAT[g.I], from, other, os) : L.soft(STAT[g.I], from, other, os);
  const main = (slot, list, k) => { const t = list ? ties(list) : [k], all = list && list.length > 2 && t.length === list.length;
    return `<span><i>${slot}</i>${all ? L.egal : t.map(x => esc(mainName(x))).join(' / ') + (t.length > 1 ? ` <small>${L.near}</small>` : '')}</span>`; };
  const good = g.subs.filter(x => x[1] > Math.max(0.03, 1.5 * (x[2] || 0)));
  const low = !(g.g > Math.max(0.1, 2 * (g.gs || 0)));
  const t4 = ties(g.f4).filter(x => x !== g.s4), eq4 = !t4.length ? '' : `<br><small>${g.f4 && t4.length === g.f4.length - 1 ? L.all4 : L.near + ': ' + esc(t4.join(', '))}</small>`;
  const sideNote = (g.sd === 'a' || g.sd === 'd' ? `<small>${L.sides[g.sd]}</small> ` : '') + (g.own === 0 ? `<small>${g.st ? L.trick : L.spot}</small>` : '') + (g.x || []).map(k => L.xn && L.xn[k] ? ` <small>${L.xn[k]}</small>` : '').join('');
  const t3 = g.t3 ? (() => { const [sets, , d, se] = g.t3, lim = Math.max(0.05, 2 * (se || 0)); return `<div class="pp-tl">2+2+2</div><p class="pp-t"><span class="${d > -lim ? 'eq' : ''}">${esc(L.t3(sets.join(' / '), Math.abs(d) < 0.005 ? '±0' : sgn(d), L.t3v[d > lim ? 0 : d > -lim ? 1 : 2]))}</span></p>`; })() : '';
  return `<details class="pp-c" data-pp="${c.id}" ${St.open.has(c.id) ? 'open' : ''}><summary>${face(c)}
      <span class="pp-nm"><b>${esc(c.name)}</b><small>${c.rarity} · ${c.pos} · ${L.role[g.r] || g.r}${(H.isGlobal ? H.isGlobal(c.id) : g.gl !== 0) ? '' : ' · ' + L.jp}</small><span class="pp-sets"><b>4×</b> ${esc(g.s4)} <b>+ 2×</b> ${esc(two.join(' / '))}</span></span>
      <span class="pp-g${low ? ' low' : ''}"><b>${low ? L.gainLow : sgn(g.g)}</b>${low ? '' : L.gain}</span></summary>
    <dl class="pp-b">
      <dt>${L.sets}</dt><dd><b>4×</b> ${esc(g.s4)} <b>+ 2×</b> ${esc(two.join(' / '))} <small>(${esc(L.sameBonus(bonus(g.b2)))})</small>${eq4}</dd>
      <dt>${L.slot}</dt><dd>${esc(slotI)}</dd>
      <dt>${L.mains}</dt><dd class="pp-m">${main('II', g.fII, g.II)}${main('IV', g.fIV, g.IV)}${main('VI', g.fVI, g.VI)}</dd>
      <dt>${L.subs}</dt><dd class="pp-sub">${good.length ? good.map(x => `<span>${esc(subName(x[0]))}</span>`).join('<span class="sep" aria-hidden="true">›</span>') : `<small>${L.subNone}</small>`}</dd>
      <dt>${L.test}</dt><dd>${sideNote}
        <div class="pp-tl">${L.l4}</div>${cmp(g.f4, x => x)}
        <div class="pp-tl">${L.l2}</div>${cmp(g.f2, x => bonus(x))}
        <div class="pp-tl">II</div>${cmp(g.fII, mainName)}<div class="pp-tl">IV</div>${cmp(g.fIV, mainName)}<div class="pp-tl">VI</div>${cmp(g.fVI, mainName)}
        ${t3}<div class="pp-tl">${L.lsub}</div><p class="pp-t">${g.subs.map(x => `<span>${esc(subName(x[0]))} ${Math.abs(x[1]) < 0.005 ? '±0' : sgn(x[1])}</span>`).join('')}</p></dd>
    </dl></details>`;
}
function items() {
  const G = (P && P.chars) || {}, q = St.q.trim().toLowerCase();
  return Object.keys(G).map(id => CH[id]).filter(c => c && (St.pos === 'all' || c.pos === St.pos) && (St.rar === 'all' || c.rarity === St.rar) && (St.role === 'all' || G[c.id].r === St.role)
    && (!q || c.name.toLowerCase().includes(q) || String(G[c.id].s4).toLowerCase().includes(q)))
    .sort((a, b) => RAR.indexOf(a.rarity) - RAR.indexOf(b.rarity) || (window.hfhRelIdx ? window.hfhRelIdx(a.id) - window.hfhRelIdx(b.id) : 0) || a.id - b.id);   // nach Erscheinen (relorder.js)
}
const roleAvg = () => { const m = {}; for (const g of Object.values(P.chars)) { const o = m[g.r] = m[g.r] || [0, 0]; o[0] += g.g; o[1]++; } return Object.entries(m).map(([r, o]) => [r, o[0] / o[1], o[1]]).sort((x, y) => y[1] - x[1]); };
function listHtml() { const it = items(); return {n: it.length, html: it.map(c => card(c, P.chars[c.id])).join('') || `<p class="muted">${L.none}</p>`}; }
function html() {
  L = T[lang()] || T.en;
  if (!P) return `<div class="pk-page"><div class="panel"><h2>${L.title}</h2><p class="warn">${L.noData}</p></div></div>`;
  const chip = (k, v, lab) => `<button type="button" class="chip ${St[k] === v ? 'on' : ''}" data-ppf="${k}" data-ppv="${v}" aria-pressed="${St[k] === v}">${esc(lab)}</button>`;
  const roles = [...new Set(Object.values(P.chars).map(g => g.r))].filter(r => L.role[r]);
  const l = listHtml();
  return `<div class="pk-page pp" data-noi18n><div class="panel"><h2>${L.title}</h2>
    <p class="hint basic pp-mode"><b>${esc(L.mode)}</b> <a href="/#cc/potential-guide" target="_top">${esc(L.cc)} →</a> · <a href="/#pot/perfect-peak" target="_top">${esc(L.perfect)} →</a></p>
    <p class="hint basic">${L.intro}</p><p class="hint basic">${L.slotI}</p><p class="hint basic">${L.noise}</p>
    <p class="hint basic">${L.avg}</p><p class="pp-t">${roleAvg().map(([r, v, n]) => `<span>${esc(L.role[r] || r)} ${sgn(v)} <small>(${n})</small></span>`).join('')}</p><p class="hint basic">${L.avgNote}</p>
    <div class="pp-f"><input class="pp-q" id="ppQ" type="search" placeholder="${esc(L.search)}" value="${esc(St.q)}" aria-label="${esc(L.search)}" autocomplete="off">
      <div class="chips" role="group">${chip('pos', 'all', L.all)}${['WS', 'MB', 'S', 'OP', 'Li'].map(p => chip('pos', p, p)).join('')}</div>
      <div class="chips" role="group">${chip('rar', 'all', L.allRar)}${RAR.map(r => chip('rar', r, r)).join('')}</div>
      <div class="chips" role="group">${chip('role', 'all', L.allRole)}${roles.map(r => chip('role', r, L.role[r])).join('')}</div></div>
    <p class="pp-cnt" id="ppCnt" aria-live="polite">${L.count(l.n)}</p>
    <div class="pp-list" id="ppList">${l.html}</div>
    <p class="hint basic">${esc(P.method ? L.how2(P.date, P.ver, P.seeds.hi, P.seeds.lo) : L.how(P.date, P.ver))}</p></div></div>`;
}
function bind(root) {
  if (!P || !root) return;
  const list = root.querySelector('#ppList'), cnt = root.querySelector('#ppCnt'), q = root.querySelector('#ppQ'); if (!list) return;
  const draw = () => { const l = listHtml(); list.innerHTML = l.html; cnt.textContent = L.count(l.n); };
  q.addEventListener('input', () => { St.q = q.value; draw(); });
  root.querySelectorAll('[data-ppf]').forEach(b => b.addEventListener('click', () => {
    St[b.dataset.ppf] = b.dataset.ppv;
    root.querySelectorAll(`[data-ppf="${b.dataset.ppf}"]`).forEach(x => { const on = x.dataset.ppv === St[b.dataset.ppf]; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
    draw();
  }));
  list.addEventListener('toggle', e => { const d = e.target; if (d && d.dataset && d.dataset.pp) { if (d.open) St.open.add(+d.dataset.pp); else St.open.delete(+d.dataset.pp); } }, true);
}
H.peakPot = {html, bind};
})();
