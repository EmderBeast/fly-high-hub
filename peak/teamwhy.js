/* 08.12.2026 (the owner: "mach das auch für ähnliche Sachen", after the memory explanations of memwhy.js):
 * the same kind of reason for the other choices of a team: potentials (4-set and 2-set), coach (effect, who profits,
 * positional advantages) and bonds (what they do, why they are on, when they stop). Everything comes from the game texts
 * in HFH.DATA / HFH.POTSET_TXT and, on the Peak page, from the measured potential guide (window.PEAK_POT).
 * HFH.teamWhy(team, {lang, mode: 'peak'|'cc', nameOf(id, full), esc}) -> {pot, coach, bond}: HTML lists (or '').
 * Used by the Peak page (meta "why", tier list team window) and the CC-Simulator (team window of the tier list). */
(function (root) {
'use strict';
const HFH = root.HFH = root.HFH || {};
const lvl = (params, i, k) => { const p = String((params || [])[i] == null ? '' : params[i]).split('/'); return p[Math.max(0, Math.min(p.length - 1, k))]; };
const fill = (desc, params, k) => String(desc || '').replace(/\{(\d+)\}/g, (_, i) => lvl(params, +i, k)).replace(/\\n/g, ' ');
const cut = (s, n) => s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + ' …' : s;
const list = (a, de) => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + (de ? ' und ' : ' and ') + a[a.length - 1];
const fmt = (v, de) => (v > 0 ? '+' : '') + (de ? String(v).replace('.', ',') : String(v));

// 4-sets: [who it is for (de, en), when it pays off (de, en), condition key for the team check]
const SET = {
  'Precise Serve': ['Für den Aufschläger: Aufschläge gehen nie ins Aus, und beim Aufschlag gibt es +15 % Technik.', 'For the server: serves never miss, and serving gets +15 % technique.', null],
  'Precise Set': ['Für den Zuspieler: Jedes Zuspiel wird stärker, das macht die Angriffe seiner Spiker stärker. Wirkt immer, ohne Bedingung.', 'For the setter: every set gets stronger, which makes his spikers\' attacks stronger. Always on, no condition.', 'set'],
  'Power Vibe': ['Für Power-Angreifer: mehr Awareness heißt mehr kritische Treffer, und jeder kritische Power Spike gibt noch Strength dazu.', 'For power spikers: more awareness means more criticals, and each critical power spike adds strength.', 'power'],
  'Power Rise': ['Für Power-Angreifer, die oft punkten: mehr Technik bei jedem Power Spike und 5 Ausdauer zurück nach jedem Punkt, so bleibt er länger stark.', 'For power spikers who score a lot: more technique on every power spike and 5 stamina back after each point, so he stays strong longer.', 'power'],
  'Rapid Quick Attack': ['Für Quick-Angreifer, die sehr viele Bälle bekommen: Jeder Quick gibt +5 %, bis +25 %.', 'For quick spikers who get many balls: each quick adds +5 %, up to +25 %.', 'quick'],
  'Sharp Sense': ['Für Quick-Angreifer: mehr Awareness heißt mehr kritische Treffer, und jeder kritische Quick gibt noch Strength dazu.', 'For quick spikers: more awareness means more criticals, and each critical quick adds strength.', 'quick'],
  'Precise Block': ['Für Blocker gegen Power-Teams: Der Zusatz greift nur gegen Power Spikes.', 'For blockers against power teams: the extra only works against power spikes.', 'block'],
  'Block Movement': ['Für Blocker, die nicht allein vorne stehen: Der Zusatz greift nur, wenn noch ein Block-Spieler in der vorderen Reihe steht.', 'For blockers who are not alone at the net: the extra only works when another block-type player is in the front row.', 'block2'],
  'Assist Receive': ['Für den besten Annahme-Spieler: Jede PERFECT-Annahme macht den nächsten Angriff um 30 % stärker. Lohnt sich, wenn danach ein starker Angreifer kommt.', 'For the best receiver: each PERFECT receive makes the next spike 30 % stronger. Pays off when a strong spiker follows.', 'receive'],
  'Supreme Receive': ['Für Annahme gegen Quick-Teams: Der Zusatz greift nur bei Quick Spikes des Gegners.', 'For receiving against quick teams: the extra only works on the opponent\'s quick spikes.', 'receive'],
  'Morale Surge': ['Für Teams, die Moral sammeln: Jeder Spike gibt +5 Moral, und im [Team Morale Awakening] bekommen alle Spieler mehr Awareness und Strength.', 'For teams that build morale: each spike gives +5 morale, and in [Team Morale Awakening] every player gets more awareness and strength.', 'morale'],
  'Awareness EnH.': ['Für Quick-Angreifer mit vielen Kritischen: viel Awareness zu Beginn, jeder kritische Treffer tauscht etwas davon gegen Quick-Angriff.', 'For quick spikers with many criticals: a lot of awareness at the start, each critical swaps some of it for quick attack.', 'quick'],
  'Setter Dump': ['Nur für Zuspieler mit Setter-Dump-Skill: Der Dump bekommt +30 % Strength.', 'Only for setters with a setter dump skill: the dump gets +30 % strength.', 'dump'],
  'Forceful Guard': ['Für Abwehr-Spieler (Annahme, Block): mehr Spirit, und nach einer kritischen Annahme oder einem kritischen Block wird der nächste Skill stärker. Bringt auch ohne Bedingung etwas.', 'For defenders (receive, block): more spirit, and after a critical receive or block the next skill gets stronger. Helps even without a condition.', null],
  'Status EnH.': ['Für Angreifer, deren Ausdauer sinkt: unter 70 Ausdauer mehr Awareness, und jede Heilung gibt Strength (bis 3×). Stark neben Mitspielern, die Ausdauer zurückgeben.', 'For spikers whose stamina drops: below 70 stamina more awareness, and each heal gives strength (up to 3×). Strong next to team mates who restore stamina.', 'stamina'],
};
const MODE_NOTE = {
  'Rapid Quick Attack': ['Im kurzen Peak-Satz bis 5 wird es selten voll.', 'In a short Peak set to 5 it rarely gets full.', 'Im langen CC-Match wird es schnell voll.', 'In a long CC match it fills up quickly.'],
  'Morale Surge': ['Im kurzen Peak-Satz kommt das Team seltener ins Awakening.', 'In a short Peak set the team reaches awakening less often.', 'Im langen CC-Match ist das Team oft im Awakening.', 'In a long CC match the team is often in awakening.'],
  'Status EnH.': ['Im kurzen Peak-Satz sinkt die Ausdauer kaum unter 70; dann zählt vor allem der 2er-Bonus und die Heilungen.', 'In a short Peak set stamina rarely drops below 70; then mostly the 2-set bonus and the heals count.', 'Im langen CC-Match sinkt die Ausdauer, dann greift der Awareness-Zusatz.', 'In a long CC match stamina drops, then the awareness extra works.'],
};
const tags = c => { const t = new Set(); for (const s of Object.values((c && c.skills) || {})) for (const g of (s && s.tags) || []) t.add(g); return t; };
const kind = c => { const t = tags(c); return {power: t.has('Power Attack'), quick: t.has('Quick Attack'), block: [...t].some(g => /Block/.test(g)) || (c && c.pos === 'MB'), receive: [...t].some(g => /Receive/.test(g)) || (c && c.pos === 'Li'), heal: [...t].some(g => /Stamina/i.test(g)),
  dump: Object.values((c && c.skills) || {}).some(s => s && /Setter Dump|Dump/i.test(String(s.name) + ' ' + String(s.desc) + ' ' + ((s.tags || []).join(' ')))), setter: c && c.pos === 'S'}; };

HFH.teamWhy = function (team, o) {
  const D = HFH.DATA; if (!D || !team) return {pot: '', coach: '', bond: ''};
  const de = o.lang === 'de', mode = o.mode || 'peak', esc = o.esc, nm = id => esc(o.nameOf(id));
  const C = id => D.charById && D.charById[id];
  const slots = [1, 2, 3, 4, 5, 6].map(i => team.slots && team.slots[i]).filter(Boolean);
  const bench = (team.bench || []).filter(Boolean), li = team.libero || null, liOff = team.liberoFor === 'off';
  const subs = (team.subs || []).filter(s => s && s.in && s.out), inIds = new Set(subs.map(s => +s.in));
  const byId = id => [...slots, li, ...bench].find(p => p && +p.id === +id);
  // lineup after all subs
  const endIds = (() => { const m = new Map(subs.map(s => [+s.out, +s.in])); return slots.map(p => { let x = +p.id; const seen = new Set(); while (m.has(x) && !seen.has(x)) { seen.add(x); x = m.get(x); } return x; }); })();
  const played = [...slots, ...(li ? [li] : []), ...bench.filter(p => inIds.has(+p.id))];
  const out = {pot: '', coach: '', bond: ''};

  // ---- potentials
  const PP = mode === 'peak' && root.PEAK_POT && root.PEAK_POT.chars;
  const blockers = endIds.filter(id => kind(C(id)).block).length, healers = played.filter(p => kind(C(p.id)).heal).length;
  const rows = [];
  for (const p of played) { const q = p.pot; if (!q || !q.set4) continue; const c = C(p.id), k = kind(c), s = SET[q.set4], tx = (HFH.POTSET_TXT || {})[q.set4] || {}, two = (HFH.POTSET_TXT || {})[q.set2] || {};
    const why = s ? (de ? s[0] : s[1]) : (tx.four || '');
    const mn = MODE_NOTE[q.set4], note = mn ? (mode === 'peak' ? (de ? mn[0] : mn[1]) : (de ? mn[2] : mn[3])) : '';
    // does the 4-set fit this player and this team?
    let fit = '';
    const cond = s && s[2];
    if (cond === 'power' && !k.power && k.quick) fit = de ? 'Achtung: Er greift mit Quick an, der Zusatz wirkt nur bei Power Spikes.' : 'Note: he spikes quick, the extra only works on power spikes.';
    else if (cond === 'quick' && !k.quick && k.power) fit = de ? 'Achtung: Er greift mit Power an, der Zusatz wirkt nur bei Quick Spikes.' : 'Note: he spikes power, the extra only works on quick spikes.';
    else if (cond === 'block2') fit = blockers >= 2 ? (de ? `Passt: ${blockers} Block-Spieler stehen nach den Wechseln auf dem Feld.` : `Fits: ${blockers} block players are on court after the subs.`) : (de ? 'Achtung: Kaum ein zweiter Block-Spieler im Team, der Zusatz greift selten.' : 'Note: hardly a second block player in the team, the extra rarely works.');
    else if (cond === 'dump' && !k.dump) fit = de ? 'Achtung: Er hat keinen Setter-Dump-Skill, nur der Awareness-Teil wirkt.' : 'Note: he has no setter dump skill, only the awareness part works.';
    else if (cond === 'stamina' && healers) fit = de ? `Passt: ${healers} Spieler im Team geben Ausdauer zurück.` : `Fits: ${healers} players in the team restore stamina.`;
    else if (cond === 'set' && !k.setter) fit = de ? 'Achtung: Er ist kein Zuspieler.' : 'Note: he is not a setter.';
    // measured on the Peak page: the potential guide's best 4-set for this character
    let meas = '';
    const g = PP && PP[p.id];
    if (g && g.f4 && g.f4.length) { const best = g.f4[0][0], me = g.f4.find(x => x[0] === q.set4);
      if (best === q.set4) meas = de ? 'Im Potential-Guide gemessen: auch dort das beste 4er-Set.' : 'Measured in the potential guide: also the best 4-set there.';
      // the guide's first option was not ahead in the test: a tie, there his role may have decided (tools/pot/rolle.cjs)
      else if (me && me[1] >= g.f4[0][1]) meas = de ? `Im Potential-Guide gemessen genauso gut wie ${esc(best)}, das der Guide ${(g.rl || []).includes('s4') ? 'wegen seiner Rolle ' : ''}empfiehlt.` : `Measured in the potential guide just as good as ${esc(best)}, which the guide recommends${(g.rl || []).includes('s4') ? ' because of his role' : ''}.`;
      else if (me) { const v = me[1] - g.f4[0][1], d = Math.round(v * 100) / 100, near = Math.abs(v) <= Math.max(0.1, 2 * (me[2] || 0));
        meas = de ? `Im Potential-Guide gemessen ist ${esc(best)} am besten; ${esc(q.set4)} liegt ${fmt(Math.abs(d), de).replace("+", "")} Punkte pro Satz dahinter${near ? ', das ist fast gleich (Messgenauigkeit)' : ''}. Das Meta-Team nutzt es trotzdem, weil es im ganzen Team gesucht wurde.`
          : `Measured in the potential guide ${esc(best)} is best; ${esc(q.set4)} is ${fmt(Math.abs(d), de).replace("+", "")} points per set behind${near ? ', which is about equal (measuring accuracy)' : ''}. The meta team still uses it because it was searched with the whole team.`; }
      else meas = de ? `Im Potential-Guide ist ${esc(best)} das beste 4er-Set.` : `In the potential guide ${esc(best)} is the best 4-set.`; }
    const mains = ['II', 'IV', 'VI'].filter(x => q[x]).map(x => `${x} ${esc(q[x])}`).join(', ');
    rows.push(`<li><b>${nm(p.id)}</b>: <span>${esc(q.set4)}</span>${q.set2 ? ` + ${esc(q.set2)}` : ''}${mains ? ` <small>(${mains})</small>` : ''} · ${esc(why)}${two.two && q.set2 ? ` <small>${de ? '2er' : '2-set'}: ${esc(two.two)}.</small>` : ''}${note ? ` <i>${esc(note)}</i>` : ''}${fit ? ` <i>${esc(fit)}</i>` : ''}${meas ? ` <small class="tw-meas">${meas}</small>` : ''}</li>`); }
  if (rows.length) out.pot = `<ul class="mw-list tw-list">${rows.join('')}</ul>`;

  // ---- coach
  const cobj = team.coach && typeof team.coach === 'object' ? team.coach : null, cid = cobj ? +cobj.id : +team.coach;
  const co = (D.coaches || []).find(x => x.id === cid);
  if (co) { const k = Math.max(0, Math.min(2, ((cobj && +cobj.lv) || 3) - 1)), eff = fill(co.desc, co.params, k);
    const on = endIds.map(C).filter(Boolean), cnt = f => on.filter(c => f(kind(c))).length, n = on.length;
    const who = {
      1: [cnt(x => x.quick), de ? 'Quick-Angreifer' : 'quick spikers'], 2: [cnt(x => x.power), de ? 'Power-Angreifer' : 'power spikers'],
      3: [cnt(x => x.receive), de ? 'Annahme-Spieler' : 'receivers'], 4: [cnt(x => x.block), de ? 'Block-Spieler' : 'block players'],
      5: [cnt(x => x.power), de ? 'Power-Angreifer' : 'power spikers'], 8: [cnt(x => x.power || x.quick), de ? 'Angreifer' : 'spikers'],
    }[co.id];
    const li2 = [];
    li2.push(`<li><b>${esc(co.name)}</b> <small>(${esc(co.school || '')}${cobj && cobj.lv ? `, ${de ? 'Stufe' : 'grade'} ${cobj.lv}` : ''})</small> · ${esc(eff)}</li>`);
    let why = '';
    const extra = {1: de ? 'die Ult-Verkürzung zu Beginn' : 'the ultimate cut at the start', 5: de ? 'den Power-Schub für den stärksten Starter' : 'the power boost for the strongest starter', 4: de ? 'die Moral nach PERFECT-Blocks' : 'the morale after PERFECT blocks', 3: de ? 'den Angriffs-Bonus für die hintere Reihe' : 'the attack bonus for the back row'}[co.id];
    if (who) why = who[0] * 2 >= n ? (de ? `Passt, weil ${who[0]} von ${n} Spielern auf dem Feld ${who[1]} sind und den Haupt-Bonus nutzen.` : `Fits because ${who[0]} of ${n} players on court are ${who[1]} and use the main bonus.`)
      : (de ? `Den Haupt-Bonus nutzen nur ${who[0]} von ${n} Spielern (${who[1]}). Der Coach lohnt sich hier eher durch ${extra || 'die Positionsvorteile'}${extra ? ' und die Positionsvorteile' : ''}.` : `Only ${who[0]} of ${n} players use the main bonus (${who[1]}). Here the coach pays off more through ${extra || 'the positional advantages'}${extra ? ' and the positional advantages' : ''}.`);
    if (co.id === 6) why = de ? `Startet mit Moral und stärkt alle Angriffe im [Team Morale Awakening]. ${mode === 'peak' ? 'Im kurzen Peak-Satz zählt der Moral-Vorsprung am Anfang viel.' : 'Im langen CC-Match ist das Team oft im Awakening.'}` : `Starts with morale and boosts all spikes in [Team Morale Awakening]. ${mode === 'peak' ? 'In a short Peak set the morale head start counts a lot.' : 'In a long CC match the team is often in awakening.'}`;
    if (co.id === 7) why = de ? 'Tauscht Awareness gegen Strength: gut für Spieler mit hoher Angriffs-Technik (über 40 %), deren Ballkontakte dann zusätzlich stärker werden.' : 'Swaps awareness for strength: good for players with high attack technique (over 40 %), whose touches then get stronger as well.';
    if (co.id === 1 && cobj && cobj.target && cobj.target !== 'random') why += (why ? ' ' : '') + (de ? `Die Ult-Verkürzung ist auf ${nm(cobj.target)} gestellt, damit sein Ultimate früher kommt.` : `The ultimate cut is set on ${nm(cobj.target)}, so his ultimate comes sooner.`);
    if (co.id === 5) why += (why ? ' ' : '') + (de ? 'Dazu bekommt der Starter mit dem höchsten Power-Angriff zu Beginn noch mehr Power.' : 'Plus the starter with the highest power attack gets even more power at the start.');
    if (why) li2.push(`<li><i>${esc(why)}</i></li>`);
    if (cobj && HFH.coachPAs && HFH.paText) { const pas = HFH.coachPAs(cobj); if (pas.length) {
      li2.push(`<li>${de ? 'Positionsvorteile' : 'Positional advantages'} <small>(${de ? 'gelten für alle Spieler dieser Position' : 'apply to every player of that position'})</small>: ${pas.map(pa => `<b>${esc(pa.pos)}</b> ${esc(HFH.paText(pa))}`).join(' · ')}</li>`);
      const pos = new Set(on.map(c => c.pos === 'Li' ? 'Li' : c.pos)); if (li) pos.add('Li');
      const miss = [...new Set(pas.map(pa => pa.pos))].filter(x => !pos.has(x));
      if (miss.length) li2.push(`<li><i>${esc(de ? `Achtung: Kein ${miss.join('/')} auf dem Feld, diese Vorteile wirken hier nicht.` : `Note: no ${miss.join('/')} on court, these advantages do nothing here.`)}</i></li>`); } }
    out.coach = `<ul class="mw-list tw-list">${li2.join('')}</ul>`; }

  // ---- bonds: on when all members are in the first seven (libero only if he plays), off while a member is off the court
  const first = new Set([...slots.map(p => +p.id), ...(li && !liOff ? [+li.id] : [])]);
  const endSet = new Set([...endIds, ...(li && !liOff ? [+li.id] : [])]);
  const all = new Set([...first, ...bench.map(p => +p.id), ...(li ? [+li.id] : [])]);
  const need = b => { const m = /(?:deploying|activates with) (\{\d+\}|\d+) players/i.exec(b.desc || ''); if (!m) return b.chars.length; const t = m[1]; return +(t[0] === '{' ? lvl(b.params, +t.slice(1, -1), 0) : t) || b.chars.length; };
  const meets = (b, has) => b.id === 1183 ? has(5402) && b.chars.filter(has).length >= 2 : b.chars.filter(has).length >= Math.min(b.chars.length, need(b));
  const star = id => (team.bondStars && team.bondStars[id]) || team.bondStar || 5;
  const br = [];
  for (const b of D.bonds || []) { if (!b.chars.some(x => all.has(x))) continue;
    const st = meets(b, x => first.has(x)), en = meets(b, x => endSet.has(x)), anyTeam = meets(b, x => all.has(x));
    if (!st && !anyTeam) continue;
    const mem = b.chars.filter(x => all.has(x)).map(nm), eff = cut(fill(b.desc, b.params, star(b.id) - 1), 260);
    let state;
    if (st && en) state = de ? `Aktiv: ${list(mem, de)} stehen von Anfang an auf dem Feld.` : `On: ${list(mem, true && de)} are on court from the start.`;
    else if (st) { const gone = b.chars.filter(x => first.has(x) && !endSet.has(x)).map(nm); state = de ? `Aktiv am Anfang, endet aber, wenn ${list(gone, de)} ausgewechselt wird${mode === 'peak' ? ' (danach greifen nur noch einmalige Effekte)' : ''}.` : `On at the start, but stops when ${list(gone, de)} is subbed out.`; }
    else if (en) state = de ? 'Greift erst, wenn alle Partner nach den Wechseln auf dem Feld stehen.' : 'Only starts once all partners are on court after the subs.';
    else { const bn = b.chars.filter(x => all.has(x) && !first.has(x)).map(nm); state = de ? `Nicht aktiv: ${list(bn, de)} sitzt nur auf der Bank. Bonds brauchen alle Partner auf dem Feld.` : `Off: ${list(bn, de)} only sits on the bench. Bonds need all partners on court.`; }
    br.push(`<li><b>${esc(b.name)}</b> <small>(${de ? 'Stufe' : 'level'} ${star(b.id)})</small> · ${esc(eff)} <i>${esc(state)}</i></li>`); }
  if (br.length) out.bond = `<ul class="mw-list tw-list">${br.join('')}</ul>`;
  return out;
};
// the three lists with headings, for the team windows
HFH.teamWhyHtml = function (team, o) {
  const de = o.lang === 'de', w = HFH.teamWhy(team, o), H = [['pot', de ? 'Potentials: warum dieses Set' : 'Potentials: why this set'], ['coach', 'Coach'], ['bond', 'Bonds']];
  return H.filter(([k]) => w[k]).map(([k, h]) => `<div class="tw-sec" data-noi18n><b>${h}</b>${w[k]}</div>`).join('');
};
})(typeof window !== 'undefined' ? window : globalThis);
