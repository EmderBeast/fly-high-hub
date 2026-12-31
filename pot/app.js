// Fly High Hub – "Perfekte Potentials" (#pot/perfect, 14.12.2026).
// Wunsch aus dem Discord: eine Seite, auf der für jede Karte steht, wie die Potentials GENAU sein sollen, nicht nur welche
// Werte wichtig sind. Grundlage ist der Potential-Guide des CC-Simulators (pot/data.js, gebaut von tools/pot/build.cjs aus
// cc/index.html). Zahlen wie im Simulator (src/support.js): Legendary-Teile auf +12, Hauptwert auf II/IV/VI 35 % (Grundwerte),
// 40 % Strength/Spirit, 20 % Awareness/Reflex, 15 % ATK/DEF Technique, I/III/V flach +300; je Nebenwert-Wurf immer derselbe Wert.
// "Perfekt" wie guidePresets im CC (jedes Teil: bester Nebenwert 5×, die nächsten drei je 1×), "Gut" wie die
// "durchschnittlich guten" Teile (HFH.AVG_PAT, Scan von 180 echten +12-Teilen: 30 von 45 Würfen auf den vier guten Werten).
// 18.12.2026 (Emder: „Potential Guide ist nicht in CC und Peak unterteilt, das kann sich ganz stark unterscheiden“): zwei Fassungen,
// #pot/perfect = Club Contest, #pot/perfect-peak = Peak (Daten: Peak-Potential-Guide window.PEAK_POT aus peak/peak-pot-data.js).
// Dazu (Emder): sind Resonanz-Stufen gleich, stehen sie zusammengefasst da („Gleich bei jeder Resonanz“, „R0–R3“ …).
// 19.12.2026 (Emder: „das perfect und guide zusammen gelegt, aber nach Peak und CC getrennt“): diese Seite ersetzt die beiden
// Potential-Guide-Seiten (#cc/potential-guide, #peak/potentials leiten hierher). Neu von dort: Teil 6 „Genaue Rechnung“ je Karte
// (alle getesteten Möglichkeiten mit Abstand, CC: Aktionen im Test + „Warum?“-Texte HFH.POT_WHY, erst beim Aufklappen geladen),
// Peak: Wirkung der Potentials je Karte in der Zeile, Sortierung danach und der Schnitt je Rolle.
(function () {
  'use strict';
  const P = window.POTP, PK = window.PEAK_POT || null;
  // „JP“ und „nur Global“ nach dem Release-Plan von heute: Der Merker in data.js ist vom Tag der Berechnung, neue Global-Karten standen dort noch Wochen als JP (24.12.2026)
  P.chars.forEach(c => { if (c.gl0 === undefined) c.gl0 = c.gl; const g = window.hfhInGlobal ? window.hfhInGlobal(c.id) : null; if (g != null) c.gl = g; });
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  const lang = () => ls.get('hfh:lang', 'en') === 'de' ? 'de' : 'en';   // Englisch ist Standard (13.12.2026), ES/FR/PT -> Englisch
  let de = lang() === 'de';
  const T = (d, e) => de ? d : e;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (v, d = 1) => { const r = Math.round(v * 10 ** d) / 10 ** d; return (Number.isInteger(r) ? String(r) : r.toFixed(d)).replace('.', de ? ',' : '.'); };
  const PC = () => de ? ' %' : '%';
  const TIE = 0.3;   // wie im CC-Guide: Unterschiede unter 0,3 % zählen als gleich
  // Fassung: 'cc' oder 'peak'. Peak-Zahlen sind Punkte pro Satz mit Standardfehler [Option, Abstand, SE]: gleich gut, wenn der Abstand
  // im Rauschen liegt (wie peak/peak-pot.js: tied / good)
  let M = /^#perfect-peak/.test(location.hash) ? 'peak' : 'cc';
  const isTie = x => M === 'peak' ? x[1] > -Math.max(0.05, 2 * (x[2] || 0)) : x[1] > -TIE;
  const subOk = x => M === 'peak' ? x[1] > Math.max(0.03, 1.5 * (x[2] || 0)) : x[1] > 0.005;
  const unit = v => M === 'peak' ? num(v, 2) + ' ' + T('Pkt. pro Satz', 'pts per set') : num(v) + PC();
  // Bei Gleichstand entscheidet die Rolle (25.12.2026, Regel und Daten: tools/pot/rolle.cjs). Das Empfohlene steht in seiner Liste vorne und behält seinen Abstand aus
  // dem Test. Liegt dort etwas anderes davor, war beides gleich gut: ahead() nennt es, tieNote() sagt es dazu, mit der Rolle als Grund, wo sie entschieden hat (c.rl).
  const ahead = list => { const l = list || [], x = l.slice(1).sort((p, q) => q[1] - p[1])[0]; return x && x[1] - l[0][1] > 0.004 ? { o: x[0], d: x[1] - l[0][1] } : null; };
  const tieNote = (a, name, role) => { const by = M === 'peak' ? num(a.d, 2) + ' ' + T('Pkt. pro Satz', 'pts per set') : num(a.d, 2) + PC();
    return T(`Im Test lag ${name} um ${by} vorn. Das ist kein sicherer Vorsprung${role ? ', deshalb entscheidet seine Rolle' : ': Hast du es schon, behalte es'}.`,
      `${name} was ${by} ahead in the test. That is not a reliable lead${role ? ', so his role decides' : ': if you already have it, keep it'}.`); };
  const byRole = (c, k) => (c.rl || []).includes(k);

  // ---------------------------------------------------------------- Spielbegriffe (bleiben in allen Sprachen englisch)
  const STAT = { Power: 'Power Attack', Quick: 'Quick Attack', Set: 'Set', Serve: 'Serve', Block: 'Block', Receive: 'Receive', Save: 'Save',
    Awareness: 'Awareness', Strength: 'Strength', Reflex: 'Reflex', Spirit: 'Spirit', AtkTech: 'ATK Technique', DefTech: 'DEF Technique' };
  const BASIC = ['Power', 'Quick', 'Set', 'Serve', 'Block', 'Receive', 'Save'];
  const SLOTS = ['I', 'II', 'III', 'IV', 'V', 'VI'], FLAT = { I: 1, III: 1, V: 1 };
  const isFlat = k => /Flat$/.test(k);
  const keyName = k => { const m = /^(\w+?)(Pct|Flat)$/.exec(k); return m ? STAT[m[1]] + (m[2] === 'Pct' ? ' %' : T(' (flach)', ' (flat)')) : STAT[k] || k; };
  const mainName = st => STAT[st] + (BASIC.includes(st) ? ' %' : '');
  const subVal = k => { const m = /^(\w+?)(Pct|Flat)$/.exec(k); return m ? (m[2] === 'Pct' ? P.sub.pct : P.sub.flat) : (P.sub[k] || 0); };
  const mainKey = (slot, st) => FLAT[slot] ? st + 'Flat' : BASIC.includes(st) ? st + 'Pct' : st;
  const mainVal = (slot, st) => FLAT[slot] ? P.mainVal.flat : (P.mainVal[st] || P.mainVal.pct);
  const dot = t => /\.$/.test(t) ? t : t + '.';   // "Status EnH." endet schon mit Punkt
  const val = (k, v) => '+' + (isFlat(k) ? num(v, 0) : num(v, 1) + PC());

  const ROLE = { power: ['Power-Angreifer', 'Power attacker'], quick: ['Quick-Angreifer', 'Quick attacker'], block: ['Blocker', 'Blocker'], receive: ['Annahme-Spieler', 'Receiver'],
    set: ['Zuspieler', 'Setter'], dump: ['Setter Dump', 'Setter Dump'], serve: ['Aufschläger', 'Server'] };
  const ROLEWHY = {
    power: ['Er macht seine Punkte mit Power-Spikes. Was seine Spikes stärker oder kritischer macht, bringt am meisten.', 'He scores with Power spikes. Whatever makes his spikes stronger or crit more often matters most.'],
    quick: ['Er macht seine Punkte mit Quick-Spikes. Was seine Spikes stärker oder kritischer macht, bringt am meisten.', 'He scores with Quick spikes. Whatever makes his spikes stronger or crit more often matters most.'],
    block: ['Er steht vorne am Netz und blockt. Seine eigenen Punkte zählen neben den Angreifern wenig, deshalb zählen vor allem Set-Effekte, die das Team stärker machen.', 'He blocks at the net. His own points count little next to the attackers, so set effects that help the team matter most.'],
    receive: ['Er nimmt die Bälle an. Seine eigenen Punkte zählen wenig. Wichtig ist, dass seine Annahmen den nächsten Spike stärker machen.', 'He receives. His own points count little. What matters is that his receives make the next spike stronger.'],
    set: ['Er stellt fast jeden Ball. Wichtig ist, dass seine Zuspiele die Spikes stärker machen.', 'He sets almost every ball. What matters is that his sets make the spikes stronger.'],
    dump: ['Er stellt und punktet selbst mit Setter Dumps. Deshalb zählen auch Angriffswerte.', 'He sets and scores himself with Setter Dumps, so attack stats count too.'],
    serve: ['Er schlägt auf. Was seine Aufschläge stärker macht, bringt am meisten.', 'He serves. Whatever makes his serves stronger matters most.']
  };
  const SET4 = {
    'Status EnH.': ['Stamina unter 70 gibt +10 % Awareness, jede Stamina-Erholung +10 % Strength (bis 3-mal).', 'Stamina below 70 gives +10% Awareness, every Stamina recovery +10% Strength (up to 3 times).'],
    'Power Vibe': ['+15 % Awareness, kritische Power-Spikes bekommen +10 % Strength.', '+15% Awareness, critical Power spikes get +10% Strength.'],
    'Power Rise': ['Power-Spikes bekommen +10 % ATK Technique, ein Punkt mit Power-Spike gibt 5 Stamina zurück.', 'Power spikes get +10% ATK Technique, a point with a Power spike gives back 5 Stamina.'],
    'Morale Surge': ['Jeder Spike gibt +5 Team Morale, im Awakening +10 % Awareness und +20 % Strength.', 'Every spike gives +5 Team Morale, in Awakening +10% Awareness and +20% Strength.'],
    'Rapid Quick Attack': ['Jeder Quick-Spike gibt +5 % Quick Attack (bis 5-mal).', 'Every Quick spike gives +5% Quick Attack (up to 5 times).'],
    'Sharp Sense': ['+15 % Awareness, kritische Quick-Spikes bekommen +10 % Strength.', '+15% Awareness, critical Quick spikes get +10% Strength.'],
    'Awareness EnH.': ['+22,5 % Awareness, jede kritische Aktion tauscht 10 % Awareness gegen +5 % Quick Attack (bis 3-mal).', '+22.5% Awareness, every critical action trades 10% Awareness for +5% Quick Attack (up to 3 times).'],
    'Precise Block': ['Blocks gegen Power-Spikes bekommen +20 % Block-Stärke.', 'Blocks against Power spikes get +20% block power.'],
    'Block Movement': ['Blocks mit einem weiteren Block-Spieler vorne bekommen +20 % Block-Stärke.', 'Blocks with another blocker at the front get +20% block power.'],
    'Forceful Guard': ['+15 % Spirit, nach einer kritischen Annahme oder einem kritischen Block bekommt der nächste Skill +20 %.', '+15% Spirit, after a critical receive or block the next skill gets +20%.'],
    'Assist Receive': ['Nach einer PERFECT-Annahme bekommt der nächste Spike +30 % des Angriffswerts des Angreifers.', 'After a PERFECT receive the next spike gets +30% of the spiker’s attack stat.'],
    'Supreme Receive': ['Annahmen gegen Quick-Spikes bekommen +30 % Annahme-Stärke.', 'Receives against Quick spikes get +30% receive power.'],
    'Precise Serve': ['Aufschläge gehen nie ins Aus und bekommen +15 % ATK Technique.', 'Serves never go out and get +15% ATK Technique.'],
    'Precise Set': ['Zuspiele bekommen +15 % Zuspiel-Stärke.', 'Sets get +15% set power.'],
    'Setter Dump': ['+10 % Awareness, Setter Dumps bekommen +30 % Strength.', '+10% Awareness, Setter Dumps get +30% Strength.']
  };
  const TWO = { Power: 'Power Attack +15 %', Quick: 'Quick Attack +15 %', Set: 'Set +15 %', Block: 'Block +15 %', Receive: 'Receive +15 %', Awareness: 'Awareness +7,5 %', Reflex: 'Reflex +7,5 %' };
  const twoTxt = k => de ? TWO[k] : (TWO[k] || k).replace(' %', '%').replace(',', '.');
  const STATWHY = {
    Strength: ['mehr Krit-Schaden bei Aufschlag, Zuspiel und Spike', 'more crit damage on serve, set and spike'],
    Awareness: ['mehr Krit-Chance bei Aufschlag, Zuspiel und Spike', 'more crit chance on serve, set and spike'],
    AtkTech: ['Aufschlag, Zuspiel und Spike werden stärker', 'serve, set and spike get stronger'],
    Spirit: ['mehr Krit-Schaden bei Annahme, Block und Save', 'more crit damage on receive, block and save'],
    Reflex: ['mehr Krit-Chance bei Annahme, Block und Save', 'more crit chance on receive, block and save'],
    DefTech: ['Annahme, Block und Save werden stärker', 'receive, block and save get stronger']
  };
  const statWhy = st => STATWHY[st] ? STATWHY[st][de ? 0 : 1] : T(`mehr ${STAT[st]} (+35 % auf den Grundwert)`, `more ${STAT[st]} (+35% on the base stat)`);
  const LVL = { r4: 'R4+', r2: 'R2–R3', r0: 'R0–R1' };
  const LVNUM = { r0: 0, r2: 2, r4: 4 };
  const POS = [['all', ['Alle', 'All']], ['WS', 'Wing Spiker'], ['MB', 'Middle Blocker'], ['S', 'Setter'], ['OP', 'Opposite Hitter'], ['Li', 'Libero']];
  const RAR = { SP: 0, UR: 1, SSR: 2, SR: 3, R: 4, N: 5 };

  // ---------------------------------------------------------------- Rechnen
  // the build of a card at a resonance level: no own entry = the same as R4 (like pgBuildAt in the CC guide)
  const buildAt = (c, lv) => (lv !== 'r4' && c.b[lv]) || c.b.r4;   // ohne eigenen Eintrag wie R4: gemessen wird jede Stufe für sich (pruefen.cjs --ohne r0), genauso rechnet pgBuildAt
  // the four substats of the perfect piece (like guidePresets in the CC: the best four by gain per roll)
  const top4 = b => (b.subs || []).slice().sort((x, y) => y[1] - x[1]).slice(0, 4);
  // Nebenwerte zum Anzeigen (Emder 20.12.2026: in Peak nicht nur "fast egal", sondern trotzdem die wahrscheinlich beste Reihenfolge):
  // messbar besser -> diese; Peak ohne messbaren Wert -> die CC-Reihenfolge derselben Karte (dort genau messbar; Emder: "aus CC Anhaltspunkte nehmen").
  // tiny: Wirkung winzig; cc: Reihenfolge aus Club Contest
  const subPick = (c, b) => {
    const t = top4(b), ok = t.filter(subOk);
    if (ok.length || M !== 'peak') return { list: ok.map(([k]) => k), tiny: false, cc: false };
    const cc = CH.find(x => x.id === c.id), cl = cc ? top4(cc.b.r4).filter(x => x[1] > 0.005).slice(0, 3).map(([k]) => k) : [];
    return { list: cl, tiny: !!cl.length, cc: !!cl.length };
  };
  const subNote = (sp, en) => !sp.tiny ? '' : en ? (sp.cc ? 'tiny in Peak, order from Club Contest' : 'tiny in Peak')
    : T(sp.cc ? 'winzig in Peak, Reihenfolge aus CC' : 'winzig in Peak', sp.cc ? 'tiny in Peak, order from CC' : 'tiny in Peak');
  // rolls of the four good substats over the six "average good" pieces (11 / 9 / 6 / 4)
  const AVG = (() => { const n = [0, 0, 0, 0]; for (const piece of P.avg) for (const r of piece) if (r[0] !== 'b') n[r[0]] += r[1]; return n; })();
  const AVG_ALL = P.avg.reduce((a, piece) => a + piece.reduce((s, r) => s + r[r.length - 1], 0), 0);
  // which set each slot comes from: slot I has the main stat of its set, so it comes from the set that gives the build's main stat there
  function pieces(c, b) {
    const two = (P.groups[b.two] || []).filter(s => s !== b.s4), st4 = P.setMain[b.s4] || 'Power';
    const iFrom4 = st4 === b.I || !two.some(s => (P.setMain[s] || 'Power') === b.I);
    const twoI = two.filter(s => (P.setMain[s] || 'Power') === b.I);
    const from = iFrom4 ? { I: 4, II: 4, III: 4, IV: 4, V: 2, VI: 2 } : { I: 2, II: 2, III: 4, IV: 4, V: 4, VI: 4 };
    return SLOTS.map(s => ({ slot: s, set: from[s] === 4 ? [b.s4] : (s === 'I' ? twoI : two), four: from[s] === 4,
      main: s === 'I' ? b.I : s === 'III' ? 'Serve' : s === 'V' ? 'Receive' : b[s] }));
  }
  // options of a main stat that are practically as good (only where the R4 test has them, like the CC guide)
  // a value the audit marked as useless for the card (forced crits) is never offered as "almost as good"
  const useless = (c, o) => ((c.x || []).includes('aw') && o === 'Awareness') || ((c.x || []).includes('rf') && o === 'Reflex');
  function ties(c, b, k) {
    if (b !== c.b.r4 || (b.d && b.d[k] != null)) return { list: [b[k]], any: false };
    if ((c.z || []).includes(k)) return { list: [b[k]], any: true };
    const alt = c['f' + k] || [], t = [b[k], ...alt.filter(x => x[0] !== b[k] && isTie(x) && !useless(c, x[0])).map(([o]) => o)];
    return { list: t, any: alt.length > 2 && t.length === alt.length };
  }
  // Resonanz-Stufen mit gleichem Aufbau zusammenfassen (18.12.2026, Emder): gleiche Sets, Hauptwerte und Nebenwert-Reihenfolge = eine Stufe.
  // Ergebnis: [{lv: ['r0', 'r2'], key: 'r2', label: 'R0–R3'}, …] von unten nach oben; eine Gruppe = gleich bei jeder Resonanz.
  const sig = b => [b.s4, b.two, b.I, b.II, b.IV, b.VI, top4(b).filter(subOk).map(([k]) => k).join(',')].join('|');
  const levels = c => ['r0', 'r2', 'r4'].filter(k => k === 'r4' || (k === 'r2' && c.R4) || (k === 'r0' && (c.R2 || c.R4)));
  function resGroups(c) {
    if (M === 'peak') return [{ lv: ['r0', 'r2', 'r4'], key: 'r4', label: '' }];
    const g = [];
    for (const k of levels(c)) { const s = sig(buildAt(c, k)), last = g[g.length - 1]; if (last && last.s === s) last.lv.push(k); else g.push({ s, lv: [k] }); }
    return g.map((x, i) => { const lo = LVNUM[x.lv[0]], nx = g[i + 1];
      return { lv: x.lv, key: x.lv.includes(S.lv) ? S.lv : x.lv[x.lv.length - 1], label: nx ? (LVNUM[nx.lv[0]] - 1 === lo ? 'R' + lo : 'R' + lo + '–R' + (LVNUM[nx.lv[0]] - 1)) : 'R' + lo + '+' }; });
  }
  const sameAll = c => resGroups(c).length === 1;
  // the totals the game lists under Player Potential -> Stat Buff (main stats + substats, without set bonuses)
  function totals(c, b) {
    const t = {}, add = (k, p, g) => { const o = t[k] || (t[k] = { k, p: 0, g: 0, main: 0 }); o.p += p; o.g += g; };
    for (const pc of pieces(c, b)) { const k = mainKey(pc.slot, pc.main), v = mainVal(pc.slot, pc.main); add(k, v, v); t[k].main += v; }
    top4(b).forEach(([k], i) => { const v = subVal(k), n = i ? 6 : 30; add(k, v * n, v * Math.min(n, AVG[i])); });   // "Gut" nie über "Perfekt"
    const order = top4(b).map(([k]) => k);
    return Object.values(t).sort((x, y) => { const a = order.indexOf(x.k), z = order.indexOf(y.k); return (a < 0 ? 9 : a) - (z < 0 ? 9 : z) || y.p - x.p; });
  }

  // ---------------------------------------------------------------- Zustand
  const S = { q: '', pos: ls.get('hfhpot:pos', 'all'), role: ls.get('hfhpot:role', 'all'), school: ls.get('hfhpot:school', ''), ver: ls.get('hfhpot:ver', 'all'), lv: ls.get('hfhpot:lv', 'r4'), sort: ls.get('hfhpot:sort', 'std'), open: new Set(), calc: new Set() };
  if (!LVL[S.lv]) S.lv = 'r4';
  // je Seltenheit nach Erscheinen (Emder 17./20.12.2026): erst Global nach Global-Datum, dann nur-JP nach JP-Datum (wiki/lib/relorder.js)
  const relIdx = id => window.hfhRelIdx ? window.hfhRelIdx(id) : 9999;
  const CH = (() => { const by = new Map(P.chars.map(c => [c.id, c]));
    const ids = P.chars.slice().sort((a, b) => (RAR[a.rar] - RAR[b.rar]) || (relIdx(a.id) - relIdx(b.id)) || (b.gl - a.gl) || (a.id - b.id)).map(c => c.id);
    return (window.hfhRelOrder ? window.hfhRelOrder(ids) : ids).map(id => by.get(id)); })();
  const fold = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const hay = c => fold([c.n, c.v, c.sch, c.pos, c.rar, ...(ROLE[c.r] || []), c.b.r4.s4, ...(P.groups[c.b.r4.two] || []), c.gl ? 'global' : 'jp'].join(' '));
  CH.forEach(c => { c._h = hay(c); });
  // Peak: dieselben Karten, Aufbau aus dem Peak-Potential-Guide (nur Global, eine Fassung für jede Resonanz)
  const CHP = PK ? CH.filter(c => PK.chars[c.id]).map(c => { const p = PK.chars[c.id];
    const o = Object.assign({}, c, { r: p.r, R2: false, R4: false, pk: p, b: { r4: { s4: p.s4, two: p.b2, I: p.I, II: p.II, IV: p.IV, VI: p.VI, subs: p.subs || [] } },
      f4: p.f4, f2: p.f2, fI: p.fI, fII: p.fII, fIV: p.fIV, fVI: p.fVI, z: [], tip: {}, x: p.x || [], rl: p.rl || [], t3: p.t3 ? [p.t3[0], p.t3[2], p.t3[3]] : null });
    o._h = hay(o); return o; }) : [];
  const ALL = () => M === 'peak' ? CHP : CH;
  const tc = s => String(s || '').replace(/\b([A-Z][A-Z'’-]+)\b/g, w => w[0] + w.slice(1).toLowerCase());
  const img = c => c.img ? '../cc/' + c.img : '';

  // ---------------------------------------------------------------- Ansicht
  function chip(group, v, label, on) { return `<button type="button" class="chip${on ? ' on' : ''}" data-g="${group}" data-v="${esc(v)}" aria-pressed="${on}">${esc(label)}</button>`; }
  function renderFilters() {
    $('#posChips').innerHTML = POS.map(([k, l]) => chip('pos', k, Array.isArray(l) ? l[de ? 0 : 1] : l, S.pos === k)).join('');
    $('#roleChips').innerHTML = chip('role', 'all', T('Alle Rollen', 'All roles'), S.role === 'all') + Object.entries(ROLE).map(([k, l]) => chip('role', k, l[de ? 0 : 1], S.role === k)).join('');
    $('#modeChips').innerHTML = `<span class="lab">${T('Spielmodus', 'Game mode')}</span>` + [['cc', 'Club Contest (CC)'], ['peak', 'Peak Challenge']].map(([k, l]) => `<button type="button" class="chip${M === k ? ' on' : ''}" data-mode="${k}" aria-pressed="${M === k}"${k === 'peak' && !PK ? ' disabled' : ''}>${l}</button>`).join('');
    $('#verChips').hidden = M === 'peak' && !(PK && PK.method); $('#lvChips').hidden = M === 'peak';
    $('#verChips').innerHTML = [['all', T('Global + JP', 'Global + JP')], ['gl', T('nur Global', 'Global only')], ['jp', T('nur JP', 'JP only')]].map(([k, l]) => chip('ver', k, l, S.ver === k)).join('');
    $('#lvChips').innerHTML = `<span class="lab">${T('Resonanz', 'Resonance')}</span>` + Object.entries(LVL).map(([k, l]) => chip('lv', k, l, S.lv === k)).join('');
    $('#sortChips').hidden = M !== 'peak';
    $('#sortChips').innerHTML = `<span class="lab">${T('Reihenfolge', 'Order')}</span>` + chip('sort', 'std', T('nach Release', 'by release'), S.sort !== 'gain') + chip('sort', 'gain', T('größte Wirkung zuerst', 'biggest effect first'), S.sort === 'gain');
    const schools = [...new Set(ALL().map(c => c.sch))].sort();
    $('#school').innerHTML = `<option value="">${T('alle', 'all')}</option>` + schools.map(s => `<option${S.school === s ? ' selected' : ''}>${esc(s)}</option>`).join('');
  }
  const meins = id => !window.HFHMeine || HFHMeine.zeigt(id);   // „Nur meine Karten“ (hub/meine.js)
  if (window.HFHMeine) { const rar = new Map(P.chars.map(c => [c.id, c.rar])); HFHMeine.selten = id => rar.get(id); }
  const shown = () => { const q = fold(S.q).split(/\s+/).filter(Boolean);
    return ALL().filter(c => meins(c.id) && (S.pos === 'all' || c.pos === S.pos) && (S.role === 'all' || c.r === S.role) && (!S.school || c.sch === S.school)
      && (S.ver === 'all' || (S.ver === 'gl') === c.gl) && q.every(w => c._h.includes(w)))
      .sort((a, b) => M === 'peak' && S.sort === 'gain' ? (b.pk.g - a.pk.g) : 0); };

  const mainsTxt = (c, b) => ['II', 'IV', 'VI'].map(k => { const t = ties(c, b, k); return `<span class="ms"><i>${k}</i>${t.any ? T('egal', 'any') : esc(t.list.map(mainName).join(' / '))}</span>`; }).join('');
  function rowHtml(c) {
    const b = buildAt(c, S.lv), two = (P.groups[b.two] || []).filter(s => s !== b.s4);
    const sp = subPick(c, b), subs = sp.list.map(k => esc(keyName(k)));
    const open = S.open.has(c.id), rg = resGroups(c);
    // Resonanz auf einen Blick: gleich bei jeder Stufe oder welche Stufen sich unterscheiden
    const resTag = M === 'peak' ? gainTag(c) : rg.length === 1 ? `<span class="rs eq" title="${T('Sets, Hauptwerte und Nebenwerte ändern sich mit der Resonanz nicht.', 'Sets, main stats and substats do not change with resonance.')}">= ${T('jede Resonanz', 'every resonance')}</span>`
      : `<span class="rs df" title="${T('Der Aufbau hängt von der Resonanz ab. Gezeigt: ', 'The build depends on resonance. Shown: ')}${rg.find(x => x.lv.includes(S.lv)).label}">${T('je Resonanz', 'by resonance')}: ${rg.slice().reverse().map(x => x.lv.includes(S.lv) ? '<b>' + x.label + '</b>' : x.label).join(' · ')}</span>`;
    return `<article class="card r-${c.rar.toLowerCase()}${open ? ' open' : ''}" data-id="${c.id}">
      <button type="button" class="sum" aria-expanded="${open}" aria-controls="d${c.id}">
        <span class="hd">${img(c) ? `<img src="${img(c)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : ''}</span>
        <span class="nm"><b>${esc(tc(c.n))}</b><small>${c.v ? esc(c.v) + ' · ' : ''}<span class="rb">${c.rar}</span> ${c.pos} · ${esc(ROLE[c.r][de ? 0 : 1])}${c.gl ? '' : ' <span class="jp">JP</span>'}</small>${resTag}</span>
        <span class="bl">
          <span class="sets"><b>4×</b> ${esc(b.s4)} <b>+ 2×</b> ${esc(two.join(' / '))}</span>
          <span class="mains">${mainsTxt(c, b)}</span>
          <span class="subs">${subs.length ? subs.join(' <i>›</i> ') + (sp.tiny ? ` <small>(${esc(subNote(sp))})</small>` : '') : T('Nebenwerte fast egal', 'substats barely matter')}</span>
          ${memRow(c)}
        </span>
        <span class="chev" aria-hidden="true">▾</span>
      </button>
      <div class="det" id="d${c.id}"${open ? '' : ' hidden'}>${open ? detHtml(c) : ''}</div>
    </article>`;
  }
  // 18.12.2026: values that cannot work for the card (audit of the guide) and the best 2+2+2 (three 2-sets, no 4-set effect)
  const XN = { aw: ['Awareness bringt bei ihm nichts: Seine Angriffs-Crits sind durch Skills erzwungen. Deshalb kein Awareness, wo etwas anderes gleich gut ist.', 'Awareness does nothing for him: his attack crits are forced by skills. So no Awareness where something else is just as good.'],
    rf: ['Reflex bringt bei ihm nichts: Seine Abwehr-Crits sind durch Skills erzwungen.', 'Reflex does nothing for him: his defence crits are forced by skills.'],
    s4: ['Der Sondereffekt des 4er-Sets kam im Test bei ihm nie zum Zug, es wirkt nur der 2er-Bonus des Sets.', 'The 4-set’s special effect never triggered for him in the test, only the set’s 2-piece bonus works.'],
    few: ['In seinem eigenen Bestteam spielt er kaum selbst den Ball, deshalb in einer festen Test-Rolle gerechnet.', 'In his own best team he hardly plays the ball himself, so he was calculated in a fixed test role.'] };
  const xNotes = c => (c.x || []).filter(k => XN[k]).map(k => `<li><b>${T('Hinweis', 'Note')}</b> ${esc(XN[k][de ? 0 : 1])}</li>`).join('');
  function t3Html(c) {
    if (!c.t3) return '';
    const [sets, d, se] = c.t3, tie = M === 'peak' ? d > -Math.max(0.05, 2 * (se || 0)) : d > -0.3;
    const verdict = d > (M === 'peak' ? Math.max(0.05, 2 * (se || 0)) : 0.3) ? T('besser als 4+2', 'better than 4+2') : tie ? T('fast gleich gut wie 4+2', 'about as good as 4+2') : T('4+2 ist besser', '4+2 is better');
    return `<li><b>2+2+2</b> ${esc(sets.join(' / '))}: ${d > 0 ? '+' : d < 0 ? '−' : '±'}${M === 'peak' ? num(Math.abs(d), 2) + ' ' + T('Pkt.', 'pts') : num(Math.abs(d)) + PC()} ${T('gegenüber 4+2', 'vs. 4+2')} (${verdict}). ${T('Drei 2er-Sets geben drei 2er-Boni, aber keinen 4er-Effekt.', 'Three 2-sets give three 2-piece bonuses but no 4-set effect.')}</li>`;
  }
  // ---------------------------------------------------------------- 6. Genaue Rechnung (19.12.2026, vorher auf den Potential-Guide-Seiten)
  // Peak: Wirkung der Potentials je Karte (Punkte pro Satz gegen keine Potentials), wie auf der alten Peak-Guide-Seite
  const lowGain = pk => !(pk.g > Math.max(0.1, 2 * (pk.gs || 0)));
  const gainTag = c => c.pk ? (lowGain(c.pk) ? `<span class="rs gn low">${T('Potentials: kaum messbar', 'Potentials: hardly measurable')}</span>`
    : `<span class="rs gn" title="${T('So viel bringen die Potentials dieser Karte in Peak (gegen keine Potentials).', 'What this card’s potentials bring in Peak (vs. no potentials).')}">${c.pk.g > 0 ? '+' : '−'}${num(Math.abs(c.pk.g), 2)} ${T('Pkt. pro Satz', 'pts per set')}</span>`) : '';
  const dl = v => Math.abs(v) < 0.005 ? '±0' : (v > 0 ? '+' : '−') + num(Math.abs(v), 2) + (M === 'peak' ? '' : PC());
  // all tested options of one choice, the recommended one first (with its distance when something else was ahead), then best first; the ones inside the noise are marked as equal
  function cmpHtml(list, label, role) {
    if (!list || list.length < 2) return '';
    const a = ahead(list);
    return `<p class="cmp">${list.map((x, i) => `<span class="${i === 0 ? 'on' : isTie(x) ? 'eq' : ''}">${esc(label(x[0]))}${i || a ? ' ' + dl(x[1]) : ''}</span>`).join('')}</p>${a ? `<p class="small muted">${tieNote(a, esc(label(a.o)), role)}</p>` : ''}`;
  }
  const ACT = { spike: ['Spikes', 'spikes'], serve: ['Aufschläge', 'serves'], set: ['Zuspiele', 'sets'], dump: ['Setter Dumps', 'setter dumps'], receive: ['Annahmen', 'receives'], block: ['Blocks', 'blocks'], save: ['Saves', 'saves'] };
  // CC: "Warum?"-Texte des Guides (HFH.POT_WHY, 2 MB) erst laden, wenn jemand die Rechnung aufklappt
  let whyP = null;
  const WHY = () => window.HFH && window.HFH.POT_WHY;
  function ensureWhy() {
    if (M !== 'cc' || !P.why || WHY() || whyP) return;
    window.HFH = window.HFH || {};
    whyP = new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = '../' + P.why; sc.onload = ok; sc.onerror = no; document.head.appendChild(sc); });
    whyP.then(() => { if (M !== 'cc') return; S.open.forEach(id => { const el = document.querySelector(`.card[data-id="${id}"] .det`), c = ALL().find(x => x.id === id); if (el && c && !el.hidden) el.innerHTML = detHtml(c); }); },
      () => { whyP = null; $$('.calc .wl').forEach(el => { el.textContent = T('Die ausführliche Erklärung konnte nicht geladen werden.', 'The detailed explanation could not be loaded.'); }); });
  }
  function calcHtml(c) {
    const b = c.b.r4, W = M === 'cc' && WHY() ? WHY().chars[c.id] : null;
    const para = k => W ? W.filter(p => p[0] === k).map(p => `<p>${esc(p[de ? 1 : 2] || p[2] || '').replace(/^(II|IV|VI|I):/, '<b>$1</b>')}</p>`).join('') : '';
    const blk = (k, title, list, label) => { const t = para(k), l = cmpHtml(list, label, byRole(c, k)); return t || l ? `<div class="cb"><h4>${title}</h4>${t}${l}</div>` : ''; };
    let head = '';
    if (M === 'peak') {
      const pk = c.pk;
      head = `<p>${T('Wirkung aller Potentials dieser Karte', 'Effect of all this card’s potentials')}: <b>${lowGain(pk) ? T('kaum messbar', 'hardly measurable') : dl(pk.g) + ' ' + T('Punkte pro Satz', 'points per set')}</b> (± ${num(pk.gs || 0, 2)}, ${pk.n || ''} ${T('Matches je Variante', 'matches per option')}).${pk.sd === 'a' ? ' ' + T('Nur als Herausforderer getestet.', 'Only tested as challenger.') : pk.sd === 'd' ? ' ' + T('Nur als Verteidigung getestet.', 'Only tested as defense.') : ''}</p>
        <p class="small muted">${T('Die Zahlen sind Punkte pro Satz (Satz bis 5) gegenüber der besten Wahl. Ein Satz ist kurz, deshalb schwankt das Ergebnis: Unterschiede bis etwa 0,1 Punkte liegen im Rahmen der Messgenauigkeit (hell markiert = fast gleich).', 'The numbers are points per set (set to 5) compared with the best choice. A set is short, so results vary: differences up to about 0.1 points are within measurement accuracy (light = nearly equal).')}</p>`;
    } else {
      const w = c.w || {}, acts = Object.entries(w.a || {}).filter(([, v]) => v > 0).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${num(v)} ${(ACT[k] || [k, k])[de ? 0 : 1]}`).join(', ');
      const off = ['spike', 'serve', 'set', 'dump'].some(k => (w.a || {})[k]), dfn = ['receive', 'block', 'save'].some(k => (w.a || {})[k]);
      const nums = [acts ? T('je Match ', 'per match ') + acts : '', w.sh != null ? num(w.sh) + PC() + ' ' + T('des Team-Scores', 'of the team score') : '', off && w.cO != null ? T('Krit-Quote im Angriff ', 'crit rate in attack ') + w.cO + PC() : '', dfn && w.cD != null ? T('Krit-Quote in der Abwehr ', 'crit rate in defence ') + w.cD + PC() : ''].filter(Boolean).join(' · ');
      head = `${nums ? `<p><b>${T('Im Test', 'In the test')}</b> ${esc(nums)}.</p>` : ''}
        <p class="small muted">${T('Die Prozentzahlen sind der Abstand zur besten Wahl im Team-Score (gleiche Seeds). Unter 0,3 % zählt als gleich gut (hell markiert).', 'The percentages are the distance to the best choice in team score (same seeds). Below 0.3% counts as equally good (light).')}</p>
        ${W ? para('note') + para('act') + para('crit') : P.why ? `<p class="small muted wl">${T('Lade die ausführliche Erklärung …', 'Loading the detailed explanation …')}</p>` : ''}`;
    }
    const subs = (b.subs || []).slice().sort((x, y) => y[1] - x[1]);
    const subL = subs.length ? `<p class="cmp">${subs.map(([k, v]) => `<span>${esc(keyName(k))} ${M === 'peak' ? dl(v) : v >= 0.005 ? '+' + num(v, 2) + PC() : '≈ 0'}</span>`).join('')}</p>` : '';
    const intro = W && WHY().intro ? `<details class="intro"><summary>${T('So ist gerechnet', 'How it is calculated')}</summary>${String(WHY().intro[de ? 0 : 1] || '').split('\n').map(t => `<p>${esc(t)}</p>`).join('')}</details>` : '';
    return `<details class="box wide calc" data-calc="${c.id}"${S.calc.has(c.id) ? ' open' : ''}><summary><h3>${T('8. Genaue Rechnung (alle getesteten Möglichkeiten)', '8. Exact calculation (every tested option)')}</h3></summary>
      ${head}
      <div class="cgrid">
        ${blk('s4', T('4er-Set', '4-set'), c.f4, x => x)}
        ${blk('two', T('2er-Set (Bonus)', '2-set (bonus)'), c.f2, twoTxt)}
        ${blk('I', T('Platz I', 'Slot I'), c.fI, x => STAT[x] || x)}
        ${blk('II', 'II', c.fII, mainName)}${blk('IV', 'IV', c.fIV, mainName)}${blk('VI', 'VI', c.fVI, mainName)}
        <div class="cb"><h4>${T('Nebenwerte (Gewinn je Wurf)', 'Substats (gain per roll)')}</h4>${para('subs')}${subL}</div>
        ${para('R') ? `<div class="cb"><h4>${T('Resonanz', 'Resonance')}</h4>${para('R')}</div>` : ''}
      </div>${intro}</details>`;
  }
  // Reihenfolge, Gruppen und Namen wie im Spiel; ein Grundwert kann flach und in % vorkommen
  const SGRP = [['atk', 'Basic Attack Stats', ['Quick', 'Power', 'Set', 'Serve']], ['atk', 'Bonus Attack Stats', ['Awareness', 'Strength', 'AtkTech']],
    ['def', 'Basic Defense Stats', ['Receive', 'Block', 'Save']], ['def', 'Bonus Defense Stats', ['Reflex', 'Spirit', 'DefTech']]];
  const INGAME = { Power: 'Power Attack', Quick: 'Quick Attack', AtkTech: 'Attack Technique', DefTech: 'Defense Technique' };
  function statsInfo(c, b) {
    const tot = {}; totals(c, b).forEach(o => { tot[o.k] = o; });
    const grp = ([side, title, keys]) => `<div class="sgrp ${side}"><div class="shd"><h4>${title}</h4><span class="p">${T('Perfekt', 'Perfect')}</span><span class="g">${T('Gut', 'Good')}</span></div>${keys.map(k => {
      const list = (BASIC.includes(k) ? [k + 'Flat', k + 'Pct'] : [k]).map(x => tot[x]).filter(Boolean);
      const col = f => list.length ? list.map(o => `<b>${val(o.k, o[f])}</b>`).join('') : '<b>0</b>';
      const main = list.filter(o => o.main).map(o => val(o.k, o.main)).join(' · ');
      return `<div class="srow${list.length ? '' : ' none'}"><img src="img/st_${k}.webp" alt="" width="34" height="34"><span class="sn">${INGAME[k] || STAT[k]}${main ? `<small>${T('davon Hauptwert ', 'main stat ')}${main}</small>` : ''}</span><span class="p">${col('p')}</span><span class="g">${col('g')}</span></div>`;
    }).join('')}</div>`;
    return `<div class="sinfo"><div class="stitle"><span>Stats Info</span></div><div class="sgrid">${SGRP.map(grp).join('')}</div></div>`;
  }
  function detHtml(c) {
    const b = buildAt(c, S.lv), r4 = c.b.r4, two = (P.groups[b.two] || []).filter(s => s !== b.s4), sp4 = subPick(c, b);
    // Peak ohne messbaren Nebenwert: Reihenfolge der Tabelle aus CC (alle als "bringt kaum etwas" markiert)
    const T4 = sp4.cc ? (() => { const cc = CH.find(x => x.id === c.id), t = top4(cc.b.r4).map(([k]) => k), pk = new Map((b.subs || []).map(x => [x[0], x])); return t.map(k => pk.get(k) || [k, 0, 0]); })() : top4(b);
    const rg = resGroups(c), gNow = rg.find(x => x.lv.includes(S.lv)) || rg[rg.length - 1];
    const pk = c.pk, low = pk && !(pk.g > Math.max(0.1, 2 * (pk.gs || 0)));
    const lvNote = M === 'peak'
      ? `<p class="note">${T(`<b>Peak Challenge.</b> Potentials bringen dieser Karte ${low ? 'kaum messbar etwas' : '<b>' + (pk.g > 0 ? '+' : '') + unit(pk.g) + '</b>'} (gegen keine Potentials). Ein Aufbau für jede Resonanz.`, `<b>Peak Challenge.</b> Potentials give this card ${low ? 'hardly anything measurable' : '<b>' + (pk.g > 0 ? '+' : '') + unit(pk.g) + '</b>'} (vs. no potentials). One build for every resonance.`)}${pk.sd === 'a' ? ' ' + T('Nur als Herausforderer getestet.', 'Only tested as challenger.') : pk.sd === 'd' ? ' ' + T('Nur als Verteidigung getestet.', 'Only tested as defense.') : ''}${pk.own === 0 ? ' ' + (pk.st ? T('Die Meta-Teams nutzen ihn nur als Starter-Trick (nach Ballwechsel 1 ausgewechselt) oder lassen ihn auf der Bank, deshalb auf dem Platz seiner Position im besten Team getestet.', 'The meta teams only use him as a starter trick (subbed out after rally 1) or leave him on the bench, so he was tested on his position’s spot in the best team.') : T('Kein Meta-Team spielt ihn, deshalb auf dem Platz seiner Position im besten Team getestet.', 'No meta team plays him, so he was tested on his position’s spot in the best team.')) : pk.own === 1 ? ' ' + T('Getestet im besten Meta-Team, das ihn wirklich spielt.', 'Tested in the best meta team that really plays him.') : ''}</p>`
      : rg.length === 1 ? `<p class="note eq">= ${T('<b>Gleich bei jeder Resonanz.</b> Sets, Hauptwerte und Nebenwerte ändern sich mit der Resonanz nicht, du musst nichts umbauen.', '<b>Same at every resonance.</b> Sets, main stats and substats do not change with resonance, nothing to rebuild.')}</p>`
      : b !== r4 && b.d ? `<p class="note">${T('Anders als bei R4+', 'Different from R4+')}: ${Object.entries(b.d).map(([k, d]) => `<b>${k === 's4' ? T('4er-Set', '4-set') : k === 'two' ? T('2er-Set', '2-set') : T('Platz ', 'slot ') + k}</b> ${esc(k === 's4' ? b.s4 : k === 'two' ? twoTxt(b.two) : mainName(b[k]))} (+${num(d)}${PC()})`).join(', ')}</p>` : '';
    // 1) die sechs Teile
    const rows = pieces(c, b).map(pc => {
      const fixed = pc.slot === 'III' || pc.slot === 'V';
      const t = ['II', 'IV', 'VI'].includes(pc.slot) ? ties(c, b, pc.slot) : { list: [pc.main], any: false };
      const mainCell = t.any ? `${T('egal', 'any')} <small>(${esc(mainName(pc.main))} ${val(mainKey(pc.slot, pc.main), mainVal(pc.slot, pc.main))})</small>`
        : t.list.map((st, i) => `${i ? '<small>' + T('oder', 'or') + '</small> ' : ''}<b>${esc(STAT[st] + (FLAT[pc.slot] ? '' : BASIC.includes(st) ? ' %' : ''))}</b> ${val(mainKey(pc.slot, st), mainVal(pc.slot, st))}`).join(' ');
      const why = pc.slot === 'I' ? T('fest: kommt vom Set des Teils', 'fixed: comes from the piece’s set') : fixed ? T('fest', 'fixed') : '';
      return `<tr><th scope="row">${pc.slot}</th><td>${esc(pc.set.join(' / '))}<small>${pc.four ? T('4er-Set', '4-set') : T('2er-Set', '2-set')}</small></td><td>${mainCell}${why ? `<small class="blk">${why}</small>` : ''}</td></tr>`;
    }).join('');
    // 2) Nebenwerte je Teil
    const subRows = T4.map(([k, v, se], i) => `<tr${subOk([k, v, se]) ? '' : ' class="meh"'}><th scope="row">${i + 1}.</th><td><b>${esc(keyName(k))}</b>${subOk([k, v, se]) ? '' : ` <small>${T('bringt kaum etwas', 'hardly matters')}</small>`}</td>
      <td>${i ? '1×' : '5×'}</td><td>${val(k, subVal(k) * (i ? 1 : 5))}</td><td class="muted">${T('1 Wurf', '1 roll')} = ${val(k, subVal(k))}</td></tr>`).join('');
    // 3) Stat Buff im Spiel (23.12.2026, Emder: wie das Fenster „Stats Info“ im Spiel, mit den Original-Icons)
    const statsBox = statsInfo(c, b);
    // 4) einzelnes Teil bewerten
    const good = T4.map(([k]) => esc(keyName(k))).join(', ');
    // 5) warum
    const up = k => b === r4 ? ahead(c[k]) : null, a4 = up('f4'), a2 = up('f2'), aI = up('fI');   // was im Test vor dem Empfohlenen lag
    const next4 = (c.f4 || []).find(([o]) => o !== b.s4);
    const set4Why = `${esc((SET4[b.s4] || ['', ''])[de ? 0 : 1])}${a4 ? ' ' + tieNote(a4, esc(a4.o), byRole(c, 's4')) : next4 && b === r4 ? ' ' + (isTie(next4) ? T(`Fast gleich gut: ${dot(esc(next4[0]))}`, `Almost as good: ${dot(esc(next4[0]))}`) : T(`Im Simulator ${unit(-next4[1])} vor ${dot(esc(next4[0]))}`, `In the simulator ${unit(-next4[1])} ahead of ${dot(esc(next4[0]))}`)) : ''}`;
    const alt2 = b === r4 ? (c.f2 || []).filter(x => x[0] !== b.two && !(a2 && a2.o === x[0]) && isTie(x) && !useless(c, x[0])).map(([o]) => twoTxt(o)) : [];
    const mainWhy = ['II', 'IV', 'VI'].map(k => { const t = ties(c, b, k), a = up('f' + k), more = t.list.slice(1).filter(o => !(a && a.o === o));
      return `<li><b>${k}</b> ${t.any ? (M === 'peak' ? T('Alle Hauptwerte liegen hier im Rahmen der Messgenauigkeit, nimm, was du hast.', 'All main stats are within the measuring accuracy here, use what you have.') : T('Alle Hauptwerte liegen hier unter 0,3 % auseinander, nimm, was du hast.', 'All main stats are less than 0.3% apart here, use what you have.')) : `${esc(mainName(b[k]))}: ${statWhy(b[k])}.${a ? ' ' + tieNote(a, esc(mainName(a.o)), byRole(c, k)) : ''}${more.length ? ' ' + (a ? T('Auch fast gleich gut: ', 'Also almost as good: ') : T('Fast gleich gut: ', 'Almost as good: ')) + dot(esc(more.map(mainName).join(', '))) : ''}`}</li>`; }).join('');
    const gains = (b.subs || []).slice().sort((x, y) => y[1] - x[1]).map(([k, v]) => `${esc(keyName(k))} ${v >= 0.01 ? '+' + (M === 'peak' ? num(v, 2) + ' ' + T('Pkt.', 'pts') : num(v, 2) + PC()) : '≈ 0'}`).join(' · ');
    // Tipps aller Stufen, die hier zusammengefasst sind (ohne doppelte)
    const tips = [...new Set([c.tip.all, ...gNow.lv.map(k => c.tip[k])].filter(Boolean))].map(t => `<li>${esc(t[de ? 0 : 1])}</li>`).join('');
    // Resonanz-Knöpfe nur, wenn sich der Aufbau wirklich ändert; gleiche Stufen sind ein Knopf („R0–R3“)
    return `${shareHtml(c)}<p class="note teamhint">${teamHint()}</p>${rg.length > 1 ? `<div class="chips lvin"><span class="lab">${T('Resonanz', 'Resonance')}</span>${rg.slice().reverse().map(x => chip('clv', x.key, x.label, x.lv.includes(S.lv))).join('')}</div>` : ''}${lvNote}
    <div class="grid">
      <section class="box"><h3>${T('1. Die sechs Teile (Legendary, +12)', '1. The six pieces (Legendary, +12)')}</h3>
        <table class="t"><thead><tr><th>${T('Platz', 'Slot')}</th><th>Set</th><th>${T('Hauptwert', 'Main stat')}</th></tr></thead><tbody>${rows}</tbody></table>
        <p class="small muted">${T('Welche der übrigen Plätze aus dem 4er- und welche aus dem 2er-Set kommen, ist egal. Nur Platz I hängt am Set.', 'Which of the other slots come from the 4-set or the 2-set does not matter. Only slot I depends on the set.')}</p></section>
      <section class="box"><h3>${T('2. Nebenwerte auf jedem Teil', '2. Substats on every piece')}</h3>
        <table class="t subs"><thead><tr><th></th><th>${T('Nebenwert', 'Substat')}</th><th>${T('Würfe', 'Rolls')}</th><th>${T('Wert', 'Value')}</th><th></th></tr></thead><tbody>${subRows}</tbody></table>${sp4.cc ? `<p class="small muted">${T('In Peak bringt kein Nebenwert messbar mehr Punkte (im Rauschen von 200 Matches). Warum so wenig: Ein Wurf gibt nur ein paar Punkte oder Prozent auf einen Wert. In Peak entscheiden vor allem Skills, Ults, Specialty und die Mitspieler über einen Ballwechsel, ein paar Prozent mehr drehen sehr selten einen Punkt. Bei Blockern, Liberos und Zuspielern ist es noch weniger, weil ihre eigenen Aktionen kaum direkt punkten. Die Reihenfolge oben ist deshalb die aus Club Contest, wo sie genau messbar ist.', 'In Peak no substat gives measurably more points (within the noise of 200 matches). Why so little: one roll adds only a few points or percent to one stat. In Peak, skills, ults, specialty and teammates decide most rallies, and a few % more rarely flips a point. For blockers, liberos and setters it is even less, because their own actions rarely score directly. So the order above is the one from Club Contest, where it can be measured precisely.')}</p>` : ''}
        <p class="small muted">${T('Perfekt: 4 Nebenwerte genau aus dieser Liste und alle 4 Extra-Würfe (+3, +6, +9, +12) auf Nr. 1. Gleich auf allen sechs Teilen.', 'Perfect: exactly these 4 substats and all 4 extra rolls (+3, +6, +9, +12) on no. 1. The same on all six pieces.')}</p></section>
      ${memHtml(c)}
      <section class="box wide"><h3>${T('4. So sollte es im Spiel aussehen', '4. What it should look like in the game')}</h3>
        <p class="small">${T('Im Spiel: Spieler → Potential → <b>Stat Buff</b>. Das ist die Summe aller sechs Teile (ohne Set-Boni).', 'In game: player → Potential → <b>Stat Buff</b>. It is the sum of all six pieces (without set bonuses).')}</p>
        ${statsBox}
        <p class="small muted">${T(`„Perfekt“ kommt im Spiel praktisch nie vor, es ist die Obergrenze. „Gut“ ist, was gute echte Teile schaffen (Scan von 180 Teilen auf +12): rund ${AVG.reduce((a, x) => a + x, 0)} von ${AVG_ALL} Würfen auf den vier Nebenwerten oben. Erreichst du in jeder Zeile ungefähr „Gut“ oder mehr, bist du fertig: Der Rest bringt nur noch wenig.`, `“Perfect” practically never happens in the game, it is the ceiling. “Good” is what good real pieces reach (scan of 180 pieces at +12): about ${AVG.reduce((a, x) => a + x, 0)} of ${AVG_ALL} rolls on the four substats above. If every row is about “Good” or higher, you are done: the rest only adds a little.`)}</p></section>
      <section class="box"><h3>${T('5. Ist mein Teil gut?', '5. Is my piece good?')}</h3>
        <p class="small">${T(`Zähle an einem Teil auf +12 die Würfe auf <b>${good}</b> (Wert geteilt durch „1 Wurf“). Ein Teil hat 8 Würfe.`, `On a +12 piece, count the rolls on <b>${good}</b> (value divided by “1 roll”). A piece has 8 rolls.`)}</p>
        <ul class="rate"><li><span class="tag p">${T('Perfekt', 'Perfect')}</span> ${T('8 von 8, davon 5 auf Nr. 1', '8 of 8, 5 of them on no. 1')}</li><li><span class="tag vg">${T('Sehr gut', 'Very good')}</span> ${T('6–7 von 8', '6–7 of 8')}</li><li><span class="tag g">${T('Gut', 'Good')}</span> ${T('5 von 8 (so sind gute echte Teile)', '5 of 8 (like good real pieces)')}</li><li><span class="tag w">${T('Ersetzen', 'Replace')}</span> ${T('4 oder weniger, sobald du ein besseres hast', '4 or fewer, once you have a better one')}</li></ul>
        <p class="small muted">${T('Der Hauptwert eines Teils kann auch als Nebenwert kommen. Das zählt ganz normal.', 'A piece’s main stat can also show up as a substat. That counts as normal.')}</p></section>
      <section class="box"><h3>${T('6. Warum so?', '6. Why?')}</h3>
        <ul class="why">
          <li><b>${T('Rolle', 'Role')}</b> ${esc((ROLEWHY[c.r] || ['', ''])[de ? 0 : 1])}</li>
          <li><b>${T('4er-Set', '4-set')} ${esc(b.s4)}</b> ${set4Why}</li>
          <li><b>${T('2er-Set', '2-set')}</b> ${esc(twoTxt(b.two))}${BASIC.includes(b.two) ? ' ' + T('(auf den Grundwert)', '(on the base stat)') : ''}${a2 ? '. ' + tieNote(a2, esc(twoTxt(a2.o)), byRole(c, 'two')) : ''}${alt2.length ? (a2 ? ' ' + T('Auch fast gleich gut: ', 'Also almost as good: ') : ' · ' + T('fast gleich gut: ', 'almost as good: ')) + esc(alt2.join(', ')) : ''}</li>
          ${aI ? `<li><b>I</b> ${esc(STAT[b.I])}: ${tieNote(aI, esc(STAT[aI.o]), byRole(c, 'I'))}</li>` : ''}${mainWhy}
          <li><b>${T('Nebenwerte', 'Substats')}</b> ${T('Gewinn je Wurf im Simulator', 'gain per roll in the simulator')}: ${gains}</li>
          ${xNotes(c)}${t3Html(c)}
          ${tips}
        </ul></section>
      ${calcHtml(c)}
    </div>
    ${M === 'peak' ? `<p class="small muted">${T('Dieselbe Karte im Club Contest:', 'The same card in Club Contest:')} <a href="/#cc/potentials/${c.id}" target="_top">CC Potentials</a></p>`
      : `<p class="small muted">${T('Ausprobieren mit deinen eigenen Teilen:', 'Try it with your own pieces:')} <a href="/#cc/potential-calculator" target="_top">${T('Potential-Rechner', 'Potential calculator')}</a>${PK && PK.chars[c.id] ? ` · ${T('Dieselbe Karte in Peak:', 'The same card in Peak:')} <a href="/#peak/potentials/${c.id}" target="_top">Peak Potentials</a>` : ''}</p>`}`;
  }
  // ---------------------------------------------------------------- Memory (20.12.2026, Emder: „die beste Memory mit Erklärung, warum sie so gut
  // auf ihm ist, und andere Memories, die ebenfalls gut sind, falls man die schon hat“). Daten: pot/mem-data.js (tools/pot/mem/: ccmem.cjs,
  // peakmem.js, mkmem.cjs). Je Karte und Modus: beste Memories bei Tier 5 und Tier 1 [id, Abstand zur besten, Standardfehler], ohne Memory.
  const MD = window.POT_MEM || null;
  const memOf = c => MD && MD[M === 'peak' ? 'p' : 'c'][c.id] || null;
  const mInfo = id => (MD && MD.m[id]) || null;
  const memImg = id => '/wiki/img/mem/' + id + '.webp';
  // Eine Memory kommt mit der Karte, nach der sie heißt: „JP“, solange es die in Global nicht gibt (24.12.2026)
  const memJp = id => { const m = mInfo(id), w = m && m[1] && P.chars.find(c => (c.n + (c.v ? ' (' + c.v + ')' : '')).toUpperCase() === m[1].toUpperCase()); return !!(w && !w.gl); };
  const jpTag = id => memJp(id) ? ' <span class="jp">JP</span>' : '';
  const POSN = { WS: 'WS', MB: 'MB', S: 'S', OP: 'OP', Li: 'Li' };
  // "Receive Boost: HARUKI KOMI (School Festival)" -> Haruki Komi (School Festival); generic memories ("Attack Boost: Li") -> Attack Boost (Li)
  const memWho = id => { const m = mInfo(id); if (!m) return String(id); return m[1] && !POSN[m[1]] ? tc(m[1]) : m[0] + (m[1] ? ' (' + m[1] + ')' : ''); };
  const memFull = id => { const m = mInfo(id); if (!m) return String(id); return m[1] && !POSN[m[1]] ? m[0] + ': ' + tc(m[1]) : m[0] + ' (' + m[1] + ')'; };
  const memTie = x => x[1] > -Math.max(M === 'peak' ? 0.05 : TIE, 2 * (x[2] || 0));
  const MEM_ALT = () => M === 'peak' ? 0.15 : 1;   // "also good": at most this far behind the best (CC % team score, Peak points per set)
  const memMatters = d => d && d.n5 && -d.n5[0] > Math.max(M === 'peak' ? 0.05 : TIE, 2 * (d.n5[1] || 0));
  const memGain = d => Math.max(0, Math.abs(d.n5[0]) + d.t5[0][1]);   // was die empfohlene bringt: n5 misst gegen die beste im Test, sie selbst kann knapp dahinter liegen
  const memAlts = d => d.t5.slice(1).filter(x => x[1] > -MEM_ALT() || memTie(x)).slice(0, 4);
  const memDl = v => M === 'peak' ? dl(v) + ' ' + T('Pkt.', 'pts') : dl(v);
  const ownMemOf = (c, id) => { const m = mInfo(id); return !!(m && m[1] && m[1].toUpperCase().startsWith(String(c.n).replace(/\s*\(.*$/, '').toUpperCase())); };
  // short effect for the row and the picture: "Increases the equipper's Receive stat by 24%; …" -> "+24% Receive; …"
  const effShort = t => String(t || '').replace(/\n+/g, ' ').replace(/Increases (?:the )?equipper'?s (.+?) stats? by ([\d.]+)%/gi, '+$2% $1')
    .replace(/(?:the )?equipper's/gi, 'his').replace(/\b(when|if|after|while|once|whenever|each time)\s+(?:the )?equipper\b/gi, '$1 he').replace(/(?:the )?equipper/gi, 'him')
    .replace(/your side'?s/gi, 'the team’s').replace(/\s+/g, ' ').trim();
  const clip = (t, n) => t.length > n ? t.slice(0, n - 1).replace(/[\s,;:]+\S*$/, '') + ' …' : t;
  const ACTW = { power: ['seine Power-Spikes', 'his Power spikes'], quick: ['seine Quick-Spikes', 'his Quick spikes'], block: ['seine Blocks', 'his blocks'], receive: ['seine Annahmen', 'his receives'],
    set: ['seine Zuspiele', 'his sets'], dump: ['seine Zuspiele und Setter Dumps', 'his sets and Setter Dumps'], serve: ['seine Aufschläge', 'his serves'] };
  const ACTRX = { power: /Power|Spike|ATK|Basic Stats/i, quick: /Quick|Spike|ATK|Basic Stats/i, block: /Block|DEF|Basic Stats/i, receive: /Receive|Save|touch|DEF|Basic Stats/i,
    set: /\bSet|toss|Basic Stats/i, dump: /\bSet|Dump|Basic Stats/i, serve: /Serve|Basic Stats/i };
  // the "why" of the best memory, from the effect and the measured numbers
  function memWhy(c, d) {
    const b = d.t5[0], mi = mInfo(b[0]) || [], eff = mi[4] || '', second = d.t5[1], a = ahead(d.t5);
    if (!memMatters(d)) return T(`Seine Memory macht hier kaum einen Unterschied: Ohne jede Memory ${M === 'peak' ? 'verliert sein Team nur ' + num(Math.abs(d.n5[0]), 2) + ' Pkt. pro Satz' : 'sinkt der Team-Score nur um ' + num(Math.abs(d.n5[0])) + ' %'}. Nimm irgendeine Memory seiner Position, die du schon hast. Eine neue extra für ihn lohnt sich nicht.`,
      `His memory hardly makes a difference here: without any memory ${M === 'peak' ? 'his team only loses ' + num(Math.abs(d.n5[0]), 2) + ' pts per set' : 'the team score only drops ' + num(Math.abs(d.n5[0])) + '%'}. Use any memory of his position you already have. Getting a new one just for him is not worth it.`);
    const fit = (ACTRX[c.r] || /x^/).test(eff) ? T(`Der Effekt wirkt genau auf das, was er am meisten macht: ${ACTW[c.r][0]}.`, `The effect works on exactly what he does most: ${ACTW[c.r][1]}.`)
      : /all players|your side|teammates|Morale|allies/i.test(eff) ? T('Der Effekt hilft dem ganzen Team, nicht nur ihm.', 'The effect helps the whole team, not just him.') : '';
    const own = ownMemOf(c, b[0]) ? T(' Es ist seine eigene Memory.', ' It is his own memory.') : '';
    const gain = M === 'peak' ? T(`+${num(memGain(d), 2)} Punkte pro Satz`, `+${num(memGain(d), 2)} points per set`) : T(`+${num(memGain(d))} % Team-Score`, `+${num(memGain(d))}% team score`);
    const vs = a ? ` ${tieNote(a, esc(memWho(a.o)), true)} ${T(`Hast du ${esc(memWho(a.o))} schon, behalte sie.`, `If you already have ${esc(memWho(a.o))}, keep it.`)}` : !second ? '' : memTie(second) ? T(` ${esc(memWho(second[0]))} ist praktisch genauso gut (${memDl(second[1])}): Hast du sie schon, behalte sie.`, ` ${esc(memWho(second[0]))} is practically as good (${memDl(second[1])}): if you already have it, keep it.`)
      : T(` Die nächstbeste, ${esc(memWho(second[0]))}, liegt ${memDl(-second[1]).replace('+', '')} dahinter.`, ` The next best, ${esc(memWho(second[0]))}, is ${memDl(-second[1]).replace('+', '')} behind.`);
    return `${fit ? fit + ' ' : ''}${T(`Im Simulator bringt sie ${gain} gegenüber keiner Memory.`, `In the simulator it gives ${gain} compared with no memory.`)}${own}${vs}`;
  }
  // T1: is another memory better before upgrading?
  const memT1 = d => d.t1 && d.t1.length && d.t1[0][0] !== d.t5[0][0] && !memTie((d.t1.find(x => x[0] === d.t5[0][0]) || [0, -99, 0])) ? d.t1[0] : null;
  // Peak ohne messbare Memory (Emder 20.12.2026: "nimm dann dort die beste CC-Memory"): Teil 3, Zeile und Bild zeigen die beste CC-Memory derselben Karte,
  // gerechnet mit den CC-Grenzen (asCC schaltet M dafür kurz auf 'cc'); dazu der Peak-Wert ohne Memory.
  const asCC = fn => { const s = M; M = 'cc'; try { return fn(); } finally { M = s; } };
  const ccMem = c => { if (M !== 'peak' || !MD) return null; const p = MD.p[c.id], q = MD.c[c.id]; if (!q || (p && memMatters(p))) return null; return asCC(() => memMatters(q)) ? { p, q } : null; };
  const ccCard = c => CH.find(x => x.id === c.id) || c;
  const asCCif = (q, fn) => M === 'peak' && MD && Object.values(MD.c).includes(q) ? asCC(fn) : fn();
  // die beste gibt es in Global noch nicht: dort die nächste aus der Messung
  const glMem = (c, d) => { const x = c.gl && memMatters(d) && memJp(d.t5[0][0]) && d.t5.find(y => !memJp(y[0])); return x ? `<p class="note">${T(`In Global gibt es sie noch nicht. Dort ist <b>${esc(memWho(x[0]))}</b> die beste (${memDl(x[1])}).`, `Global does not have it yet. There <b>${esc(memWho(x[0]))}</b> is the best (${memDl(x[1])}).`)}</p>` : ''; };
  function memHtml(c) {
    const cm = ccMem(c);
    if (cm) { const pk = cm.p && cm.p.n5 ? num(Math.abs(cm.p.n5[0]), 2) : '0';
      return asCC(() => memHtml(ccCard(c))).replace('<h3>' + T('3. Memory', '3. Memory') + '</h3>', '<h3>' + T('3. Memory', '3. Memory') + '</h3>' + `<p class="note">${T(`<b>In Peak ist die Memory fast egal</b> (${+pk ? `ohne Memory nur ${pk} Pkt. pro Satz weniger, im Rauschen` : 'ohne Memory kein messbarer Unterschied'}). Deshalb steht hier die <b>beste Memory aus Club Contest</b>, dort ist der Unterschied genau messbar.`, `<b>In Peak the memory barely matters</b> (${+pk ? `no memory: only ${pk} pts per set less, within the noise` : 'no measurable difference without a memory'}). So this shows the <b>best memory from Club Contest</b>, where the difference can be measured precisely.`)}</p>`); }
    const d = memOf(c); if (!d) return '';
    const b = d.t5[0], mi = mInfo(b[0]) || ['', '', '', '', '', ''], alts = memAlts(d), t1 = memT1(d), worn = id => (d.w && d.w[id] || []).map(x => tc(x)).join(', ');
    const kind = M === 'peak' ? (d.k === 'meta' ? T('Getestet im besten Peak-Meta-Team, das ihn spielt (Angriff und/oder Abwehr).', 'Tested in the best Peak meta team that plays him (attack and/or defense).') : T('Kein Meta-Team spielt ihn, deshalb auf dem Platz seiner Position im besten Team getestet.', 'No meta team plays him, so he was tested on his position’s spot in the best team.'))
      : d.k === 'own' ? T('Getestet in seinem eigenen Bestteam (gegen Receive, Power, Quick und Block).', 'Tested in his own best team (against Receive, Power, Quick and Block).') : T('In seinem eigenen Bestteam spielt er kaum selbst den Ball, deshalb in einer festen Test-Rolle getestet.', 'In his own best team he hardly plays the ball himself, so he was tested in a fixed test role.');
    const row = (x, i) => `<tr${i && !memTie(x) && x[1] < -MEM_ALT() ? ' class="meh"' : ''}><td><img src="${memImg(x[0])}" alt="" loading="lazy" decoding="async" onerror="this.remove()"></td><td><b>${esc(memWho(x[0]))}</b>${jpTag(x[0])} <span class="rb">${esc((mInfo(x[0]) || [])[2] || '')}</span><small class="blk">${esc((mInfo(x[0]) || [''])[0])}${d.w && d.w[x[0]] ? ' · ' + T('trägt im Team schon: ', 'already worn in the team by: ') + esc(worn(x[0])) : ''}</small></td><td class="dl">${i ? (memTie(x) ? '≈ ' + memDl(x[1]) : memDl(x[1])) : x[1] < -0.004 ? T('passt zur Rolle', 'fits his role') : T('beste', 'best')}</td></tr>`;
    const tbl = list => `<table class="t mt">${list.map(row).join('')}</table>`;
    const noMem = d.n5 ? `<p class="small muted">${T('Ohne Memory', 'No memory')}: ${memDl(d.n5[0])} ${T('gegenüber der besten', 'vs. the best')}.</p>` : '';
    return `<section class="box wide mem"><h3>${T('3. Memory', '3. Memory')}</h3>
      <div class="mbest"><img src="${memImg(b[0])}" alt="" loading="lazy" decoding="async" onerror="this.remove()">
        <div><p class="mn">${memMatters(d) ? '' : T('<small>Egal, z. B.</small> ', '<small>Any works, e.g.</small> ')}<b>${esc(memWho(b[0]))}</b>${jpTag(b[0])} <span class="rb">${esc(mi[2])}</span> <small>${esc(mi[0])} · Tier 5</small></p>
        <p class="small">${esc(mi[4])}</p>
        <p><b>${T('Warum?', 'Why?')}</b> ${memWhy(c, d)}</p>${glMem(c, d)}</div></div>
      ${alts.length && memMatters(d) ? `<h4>${T('Auch gut, falls du sie schon hast', 'Also good if you already have it')}</h4>${tbl([b, ...alts])}<p class="small muted">${T('„≈“ = im Rahmen der Messgenauigkeit gleich gut. Dafür lohnt sich keine neue Memory.', '“≈” = equally good within the measuring accuracy. Not worth getting a new memory for.')}</p>` : ''}
      ${t1 ? `<p class="note">${T(`<b>Bei Tier 1</b> ist ${esc(memWho(t1[0]))} besser, ${esc(memWho(b[0]))} lohnt sich erst hochgestuft.`, `<b>At Tier 1</b> ${esc(memWho(t1[0]))} is better, ${esc(memWho(b[0]))} only pays off once upgraded.`)}</p>` : memMatters(d) && d.t1 && d.t1.length ? `<p class="small">${T(`<b>Bei Tier 1</b> ist ${esc(memWho(b[0]))} auch die beste.`, `<b>At Tier 1</b> ${esc(memWho(b[0]))} is the best too.`)}</p>` : ''}
      ${noMem}<p class="small muted">${kind} ${T('Nur seine Memory wurde getauscht, alles andere blieb gleich (gleiche Seeds).', 'Only his memory was swapped, everything else stayed the same (same seeds).')}</p>
    </section>`;
  }
  const shareHtml = c => memOf(c) ? `<p class="share"><button type="button" class="chip blink" data-blink="${c.id}">🔗 ${T('Build-Link kopieren (mit Bild für Discord)', 'Copy build link (with picture for Discord)')}</button> <a class="small" href="${buildImg(c.id)}" target="_blank" rel="noopener">${T('Bild ansehen', 'View picture')}</a></p>` : '';
  const buildUrl = id => 'https://fly-high-hub.pages.dev/b/' + (M === 'peak' ? 'peak' : 'cc') + '/' + id;
  const buildImg = id => '/img/build/' + (M === 'peak' ? 'peak' : 'cc') + '/' + id + '.jpg';
  const memRow = c => { if (ccMem(c)) return asCC(() => memRow(ccCard(c))).replace(/<\/span>$/, ' <small>(' + T('aus CC', 'from CC') + ')</small></span>');
    const d = memOf(c); if (!d) return '';
    return `<span class="memr"><i>Memory</i>${memMatters(d) ? esc(memWho(d.t5[0][0])) + (memAlts(d).some(memTie) ? ' <small>' + T('oder gleich gute', 'or equal') + '</small>' : '') : T('egal (macht kaum etwas aus)', 'any (barely matters)')}</span>`; };

  // ---------------------------------------------------------------- Vorschaubild für Discord (20.12.2026): pot/?og=cc|peak&id=<id> zeichnet
  // die Karte als 1200×630-Bild (immer Englisch). tools/pot/mem/shots.cjs macht daraus img/build/<cc|peak>/<id>.jpg, die Link-Seite
  // /b/<cc|peak>/<id> (functions/b) zeigt es in Discord unter dem Link.
  // Memory-Teil des Vorschaubilds; pk = Peak-Verlust ohne Memory, wenn die CC-Memory gezeigt wird (siehe ccMem)
  function ogMem(c, d, pk) {
      const bm = d.t5[0], mi = mInfo(bm[0]) || ['', '', '', '', '', ''], matters = memMatters(d), alts = memAlts(d), eff = mi[4] || '';
      const fit = (ACTRX[c.r] || /x^/).test(eff) ? `Boosts what he does most: ${ACTW[c.r][1]}.` : /all players|your side|teammates|Morale|allies/i.test(eff) ? 'Helps the whole team, not just him.' : '';
      const gain = M === 'peak' ? `+${num(memGain(d), 2)} pts per set` : `+${num(memGain(d))}% team score`;
      const why = pk ? `Any memory works in Peak (no memory: ${+pk ? 'only −' + pk + ' pts per set' : 'no measurable loss'}), so here is the best one from Club Contest: ${fit} ${gain} there.` : matters ? `${fit} ${gain} vs. no memory in the simulator.` : `His memory barely changes the result (no memory: only ${memDl(d.n5[0])}). Keep any ${c.pos} memory you already have.`;
      return `<div class="om-best"><img src="${memImg(bm[0])}" alt=""><div class="om-tag">${pk ? 'Best memory · Club Contest' : matters ? 'Best memory · Tier 5' : 'Any memory works'}</div></div>
        <p class="om-n">${matters ? '' : '<small>e.g. </small>'}<b>${esc(memWho(bm[0]))}</b> <span class="rb">${esc(mi[2])}</span></p>
        <p class="om-e">${esc(clip(effShort(eff), 150))}</p>
        <p class="om-w"><b>Why:</b> ${esc(why.trim())}</p>
        ${matters && d.t1 && d.t1.length ? `<p class="om-a"><b>Best at Tier 1:</b> ${memT1(d) ? esc(memWho(memT1(d)[0])) : esc(memWho(bm[0])) + ' <small>(same)</small>'}</p>` : ''}
        ${matters && alts.length ? `<p class="om-a"><b>Also good if you have it:</b> ${alts.slice(0, pk ? 2 : 3).map(x => `${esc(memWho(x[0]))} <small>${memTie(x) ? '≈ same' : memDl(x[1])}</small>`).join(' · ')}</p>` : ''}`;
  }
  // noch nicht in Global: der Tag, an dem sie dort erscheint, sonst „JP“. Aus dem festen Merker in data.js und dem Release-Plan, damit ein Bild nicht am nächsten Tag veraltet ist
  function ogWhen(c) {
    if (c.gl0) return '';
    const r = ((window.HFH_REL || {}).chars || []).find(x => x.id === c.id), m = /^(\d{4})-(\d\d)-(\d\d)/.exec(r && r.gl || '');
    return `<span class="jp">${m ? `Global ${+m[3]} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m[2] - 1]} ${m[1]}` : 'JP'}</span>`;
  }
  function ogHtml(c) {
    const b = c.b.r4, two = (P.groups[b.two] || []).filter(s => s !== b.s4), d = memOf(c);
    const sp = subPick(c, b), subs = sp.list.map(k => esc(keyName(k)));
    const mains = ['II', 'IV', 'VI'].map(k => { const t = ties(c, b, k); return `<div class="os"><i>${k}</i><span>${t.any ? 'any' : t.list.map(x => esc(mainName(x))).join('<small> or </small>')}</span></div>`; }).join('');
    const pk = c.pk, low = M === 'peak' && pk && lowGain(pk);
    const cm = ccMem(c);
    const mem = cm ? asCC(() => ogMem(ccCard(c), cm.q, cm.p && cm.p.n5 ? num(Math.abs(cm.p.n5[0]), 2) : '0')) : d ? ogMem(c, d) : '';
    const img = '/wiki/img/lineup/' + c.id + '.webp';
    return `<div class="ogc r-${c.rar.toLowerCase()}">
      <div class="oa"><img src="${img}" alt=""></div>
      <div class="ob">
        <div class="ot"><span class="omode">${M === 'peak' ? 'Peak Challenge build' : 'Club Contest build'}</span>${ogWhen(c)}</div>
        <h1>${esc(tc(c.n))}</h1>
        <p class="osub">${c.v ? esc(c.v) + ' · ' : ''}<span class="rb">${c.rar}</span> ${c.pos} · ${esc(ROLE[c.r][1])}</p>
        <h2>Potentials${low ? ' <small>(hardly measurable in Peak)</small>' : ''}</h2>
        <p class="osets"><b>4×</b> ${esc(b.s4)} <b>+ 2×</b> ${esc(two.join(' / '))}</p>
        <div class="oslots"><div class="os"><i>I</i><span>${esc(STAT[b.I] || b.I || '')} <small>(from the set)</small></span></div>${mains}</div>
        <p class="osubs"><b>Substats</b> ${subs.length ? subs.join(' <i>›</i> ') + (sp.tiny ? ` <small>(${subNote(sp, true)})</small>` : '') : 'barely matter'}</p>
        <p class="orole">${sp.tiny ? '<b>Why so small?</b> In Peak, skills, ults, specialty and teammates decide most rallies. A few % more stats rarely flip a point.' : esc((ROLEWHY[c.r] || ['', ''])[1])}</p>
      </div>
      <div class="om">${mem}</div>
      <div class="of"><b>FLY HIGH HUB</b><span>Full build, every tested option and why: fly-high-hub.pages.dev</span></div>
    </div>`;
  }
  function copyTxt(t, el) {
    const done = ok => { if (!el) return; const o = el.dataset.lbl || el.textContent; el.dataset.lbl = o; el.textContent = ok ? '✓ ' + T('Link kopiert', 'Link copied') : t; setTimeout(() => { el.textContent = el.dataset.lbl; }, 2200); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(() => done(true), () => done(false));
    else { try { const x = document.createElement('textarea'); x.value = t; document.body.appendChild(x); x.select(); const r = document.execCommand('copy'); x.remove(); done(r); } catch (e) { done(false); } }
  }

  // 22.12.2026 (Emder: viele beschweren sich über die Peak-Potentials): die Seite zeigt den allgemeinen Aufbau je Karte; für das eigene Team
  // rechnen der CC-Simulator (Potential-Rechner) und der Peak-Simulator (unter der Aufstellung) Potentials und Memories einzeln aus.
  const teamHint = () => M === 'peak'
    ? T('Das hier ist der <b>allgemeine</b> Aufbau der Karte. Was in <b>deinem</b> Team am meisten bringt, rechnet der Peak-Simulator aus: <a href="/#peak/lineup" target="_top">Beste Potentials und Memories für dein Team berechnen</a> (Team aufstellen, dann unter der Aufstellung auf „Berechnen“).', 'This is the card’s <b>general</b> build. What adds the most in <b>your</b> team is worked out by the Peak simulator: <a href="/#peak/lineup" target="_top">Calculate the best potentials and memories for your team</a> (build the team, then tap “Calculate” under the lineup).')
    : T('Das hier ist der <b>allgemeine</b> Aufbau der Karte. Was in <b>deinem</b> Team am meisten bringt, rechnet der Potential-Rechner aus: <a href="/#cc/potential-calculator" target="_top">Beste Potentials und Memories für dein Team berechnen</a> (dein Team im CC-Simulator öffnen, dann oben im Potential-Rechner auf „Berechnen“).', 'This is the card’s <b>general</b> build. What adds the most in <b>your</b> team is worked out by the potential calculator: <a href="/#cc/potential-calculator" target="_top">Calculate the best potentials and memories for your team</a> (open your team in the CC simulator, then tap “Calculate” at the top of the potential calculator).');
  function render() {
    const list = shown();
    if (window.HFHMeine) $('#meineChips').innerHTML = HFHMeine.html(ALL().map(c => c.id), 'chip');
    $('#modeNote').innerHTML = M === 'peak' && PK ? T(`<b>Peak Challenge:</b> eigene Rechnung mit der Peak-Engine, nicht aus dem CC übernommen. Stand ${esc(PK.date)} (Engine ${esc(PK.ver)})${PK.method ? ', Global- und JP-Karten' : ', nur Global-Karten'}.`, `<b>Peak Challenge:</b> its own calculation with the Peak engine, not copied from CC. As of ${esc(PK.date)} (engine ${esc(PK.ver)})${PK.method ? ', Global and JP cards' : ', Global cards only'}.`)
      : T(`<b>Club Contest:</b> Rechnung mit dem CC-Simulator, Stand ${esc(P.date)} (Regeln ${esc(P.ver)}). Für Peak oben umschalten, dort ist oft etwas anderes besser.`, `<b>Club Contest:</b> calculated with the CC simulator, as of ${esc(P.date)} (rules ${esc(P.ver)}). Switch to Peak above, something else is often better there.`);
    $('#modeNote').innerHTML += `<br>${teamHint()}`;
    const n = ALL().length, same = M === 'peak' ? 0 : list.filter(sameAll).length;
    $('#count').textContent = (de ? `${list.length} von ${n} Karten` : `${list.length} of ${n} cards`) + (M === 'peak' ? T(' · Peak, ein Aufbau für jede Resonanz', ' · Peak, one build for every resonance') : list.length ? T(` · ${same} davon gleich bei jeder Resonanz`, ` · ${same} of them the same at every resonance`) : '');
    $('#list').innerHTML = list.length ? list.map(rowHtml).join('') : `<p class="empty">${T('Keine Karte passt zu Suche und Filtern.', 'No card matches the search and filters.')}</p>`;
  }
  const roleAvg = () => { const m = {}; for (const g of Object.values(PK.chars)) { const o = m[g.r] = m[g.r] || [0, 0]; o[0] += g.g; o[1]++; } return Object.entries(m).map(([r, o]) => [r, o[0] / o[1], o[1]]).sort((x, y) => y[1] - x[1]); };
  function howHtml() {
    const six = `<li>${T('<b>Teil 8 „Genaue Rechnung“</b> (in jeder Karte zum Aufklappen) zeigt alle getesteten Möglichkeiten mit ihrem Abstand zur besten, so wie früher im Potential-Guide.', '<b>Part 8 “Exact calculation”</b> (in every card, tap to open) lists every tested option with its distance to the best one, like the old potential guide.')}</li>`;
    const ex = [['Strength', 'Spirit'], ['Awareness', 'Reflex'], ['AtkTech', 'DefTech']];
    return `<ul>
      <li>${T('<b>Platz I, III und V haben feste Hauptwerte.</b> I kommt vom Set des Teils (z. B. Power Rise → Power Attack), III ist immer Serve, V immer Receive, je +300. Aussuchen kannst du nur II, IV und VI.', '<b>Slots I, III and V have fixed main stats.</b> I comes from the piece’s set (e.g. Power Rise → Power Attack), III is always Serve, V always Receive, +300 each. You only choose II, IV and VI.')}</li>
      <li>${T('<b>Hauptwert auf +12 (Legendary):</b>', '<b>Main stat at +12 (Legendary):</b>')} Power/Quick/Set/Serve/Block/Receive/Save +35${PC()}, Strength/Spirit +40${PC()}, Awareness/Reflex +20${PC()}, ATK/DEF Technique +15${PC()}.</li>
      <li>${T('<b>Nebenwerte:</b> Bis +12 hat jedes Teil 4 Nebenwerte und 8 Würfe (4 zum Start, dann je einer auf +3, +6, +9 und +12). Ein Wurf gibt immer genau gleich viel:', '<b>Substats:</b> by +12 every piece has 4 substats and 8 rolls (4 at the start, then one each on +3, +6, +9 and +12). A roll always gives exactly the same:')}
        ${T('Grundwert', 'basic stat')} % +${num(P.sub.pct)}${PC()}, ${T('Grundwert flach', 'basic stat flat')} +${P.sub.flat}, ${ex.map(([a, b2]) => `${STAT[a]}/${STAT[b2]} +${num(P.sub[a])}${PC()}`).join(', ')}.</li>
      ${six}
      <li>${T('<b>Bei Gleichstand entscheidet die Rolle.</b> Liegt im Test etwas vorn, das nicht zur Rolle der Karte passt, und etwas Passendes ist gleich gut, empfiehlt die Seite das Passende, zum Beispiel Set bei einem Zuspieler. In der Karte steht dann dabei, was im Test wie weit vorn lag. Ist etwas messbar besser, bleibt es dabei.', '<b>In a tie the role decides.</b> If something that does not fit the card’s role was ahead in the test and something fitting is equally good, the page recommends the fitting one, for example Set for a setter. The card then says what was ahead in the test and by how much. If something is measurably better, it stays.')}</li>
      <li>${T('<b>„egal“</b> heißt: Alle Möglichkeiten liegen im Simulator weniger als 0,3 % auseinander.', '<b>“any”</b> means: all options are less than 0.3% apart in the simulator.')}</li>
      ${M === 'peak' && PK ? `<li>${T('<b>Was Potentials in Peak im Schnitt bringen</b>, in Punkten pro Satz (in Klammern: Zahl der Karten):', '<b>What potentials bring in Peak on average</b>, in points per set (in brackets: number of cards):')} ${roleAvg().map(([r, v, n]) => `${esc((ROLE[r] || [r, r])[de ? 0 : 1])} ${v > 0 ? '+' : '−'}${num(Math.abs(v), 2)} (${n})`).join(' · ')}. ${T('Bei Angreifern entscheiden Potentials am meisten. Bei Zuspielern, Aufschlägern und den meisten Annahme-Spielern ändern die eigenen Potentials das Ergebnis kaum, dort ist die Wahl des Sets fast egal.', 'Potentials matter most for attackers. For setters, servers and most receivers their own potentials hardly change the result, so the choice of set barely matters there.')}</li>` : ''}
      ${M === 'peak' ? `<li>${T('<b>Peak:</b> Die Zahlen sind Punkte pro Satz (Satz bis 5). Ein Satz ist kurz, deshalb zählt alles im Rahmen der Messgenauigkeit als „fast gleich“ oder „egal“.', '<b>Peak:</b> the numbers are points per set (set to 5). A set is short, so anything within the measuring accuracy counts as “almost as good” or “any”.')}</li>`
        : `<li>${T('<b>Resonanz:</b> „= jede Resonanz“ heißt, der Aufbau ist bei jeder Stufe gleich. Nur wo „je Resonanz“ steht, braucht die Karte ohne R2 oder R4 etwas anderes; gleiche Stufen sind zusammengefasst (z. B. R0–R3).', '<b>Resonance:</b> “= every resonance” means the build is the same at every level. Only where it says “by resonance” the card needs something else without R2 or R4; equal levels are merged (e.g. R0–R3).')}</li>`}
      <li>${M === 'peak' ? T('<b>Gilt für die Peak Challenge.</b> Im Club Contest ist oft etwas anderes besser: oben auf „Club Contest“ umschalten.', '<b>Made for the Peak Challenge.</b> In Club Contest something else is often better: switch to “Club Contest” above.') : T('<b>Gilt für den Club Contest.</b> In Peak ist oft etwas anderes besser: oben auf „Peak“ umschalten.', '<b>Made for Club Contest.</b> In Peak something else is often better: switch to “Peak” above.')}</li>
    </ul>`;
  }
  const STATIC = { de: {}, en: { brand: 'Potentials', brandSub: 'guide + perfect per card', nav: 'Potentials', nav2: 'Potentials', h1: 'Potentials',
    lead: 'Everything about every card’s potentials on one page: which sets, which main stat on which slot and which substats (also per resonance level), what perfect pieces look like and how to tell a good piece, plus the simulator’s exact calculation behind it.',
    howT: 'How to read this page (short)', school: 'School' } };
  function applyLang() {
    de = lang() === 'de'; document.documentElement.lang = de ? 'de' : 'en';
    $$('[data-t]').forEach(el => { const k = el.dataset.t; if (!(k in STATIC.de)) STATIC.de[k] = el.textContent; el.textContent = de ? STATIC.de[k] : (STATIC.en[k] || STATIC.de[k]); });
    $('#q').placeholder = T('Suche: Name, Version, Schule, Set …', 'Search: name, version, school, set …');
    document.title = 'Potentials' + (M === 'peak' ? ' (Peak)' : ' (CC)') + ' – Fly High Hub';
    $('#h1m').textContent = M === 'peak' ? 'Peak Challenge' : 'Club Contest';
    document.body.dataset.pm = M;
    $$('.snav [data-tab]').forEach(b => { if ((b.dataset.tab === 'perfect-peak') === (M === 'peak')) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    $('#howB').innerHTML = howHtml();
    if (window.HFHRating && $('#rat')) { const x = HFHRating.html(M, de); $('#rat').hidden = !x; $('#ratT').textContent = HFHRating.title(de); $('#ratB').innerHTML = x; }   // was niedrigere Stufen kosten (pot/rating.js)
    $('#foot').innerHTML = M === 'peak' && PK ? (PK.method ? T(`Grundlage: Potential-Guide der Peak-Seite (Stand ${esc(PK.date)}, Engine ${esc(PK.ver)}). Jede Karte im besten Angriffs- und im besten Verteidigungs-Team ihrer Region, das sie wirklich spielt (gegen die Top 5 der Gegenseite). Spielt sie kein Meta-Team (oder nur als Starter-Trick), auf dem Platz ihrer Position im besten Team. SP, UR und SSR je ${PK.seeds.hi} Matches pro Variante, sonst ${PK.seeds.lo}. Von Emder für den Fly High Hub.`,
      `Based on the Peak page’s potential guide (as of ${esc(PK.date)}, engine ${esc(PK.ver)}). Every card in the best attack and the best defense team of its region that really plays it (against the other side’s top 5). If no meta team plays it (or only as a starter trick), on its position’s spot in the best team. SP, UR and SSR ${PK.seeds.hi} matches per option, others ${PK.seeds.lo}. By Emder for the Fly High Hub.`)
      : T(`Grundlage: Potential-Guide der Peak-Seite (Stand ${esc(PK.date)}, Engine ${esc(PK.ver)}). Jede Karte auf dem Platz ihrer Position im besten Global-Meta-Team, halb als Herausforderer gegen die Top 5 Verteidigungen, halb als Verteidigung gegen die Top 5 Angriffe; SP, UR und SSR je ${PK.seeds.hi} Matches pro Variante, sonst ${PK.seeds.lo}. Von Emder für den Fly High Hub.`,
      `Based on the Peak page’s potential guide (as of ${esc(PK.date)}, engine ${esc(PK.ver)}). Every card on its position’s spot in the best Global meta team, half as challenger against the top 5 defenses, half as defense against the top 5 attacks; SP, UR and SSR ${PK.seeds.hi} matches per option, others ${PK.seeds.lo}. By Emder for the Fly High Hub.`))
      : T(`Grundlage: Potential-Guide des CC-Simulators (Stand ${esc(P.date)}, Regeln ${esc(P.ver)}). Jede Karte in ihrem eigenen Bestteam (gegen Receive, Power, Quick und Block je 50 Matches mit gleichen Seeds); spielt sie dort kaum selbst den Ball, in einer festen Test-Rolle mit 200 Matches. Alle Teile Legendary +12. Von Emder für den Fly High Hub.`,
      `Based on the CC simulator’s potential guide (as of ${esc(P.date)}, rules ${esc(P.ver)}). Every card in its own best team (50 matches each against Receive, Power, Quick and Block with the same seeds); if it hardly plays the ball there itself, in a fixed test role with 200 matches. All pieces Legendary +12. By Emder for the Fly High Hub.`);
    renderFilters(); render(); if (window.HFHMeine) HFHMeine.neu = render;
  }

  // ---------------------------------------------------------------- Bedienung
  function setMode(m, push) {
    if (m === 'peak' && !PK) m = 'cc';
    if (m === M) return;
    M = m;
    if (push !== false) { const h = '#' + (M === 'peak' ? 'perfect-peak' : 'perfect'); if (location.hash !== h) location.hash = h; }   // die Hülle liest die Unterseite aus dem Hash
    applyLang();
  }
  addEventListener('hashchange', () => { const m = /^#perfect-peak/.test(location.hash) ? 'peak' : 'cc'; if (m !== M) setMode(m, false); });
  document.addEventListener('click', e => {
    const bl = e.target.closest('[data-blink]');
    if (bl) { copyTxt(buildUrl(+bl.dataset.blink), bl); return; }
    const md = e.target.closest('[data-mode], .snav [data-tab]');
    if (md) { setMode(md.dataset.mode || (md.dataset.tab === 'perfect-peak' ? 'peak' : 'cc')); return; }
    const ch = e.target.closest('.chip[data-g]');
    if (ch) {
      const g = ch.dataset.g, v = ch.dataset.v;
      if (g === 'clv') { S.lv = v; ls.set('hfhpot:lv', v); renderFilters(); render(); const n = document.querySelector(`.card[data-id="${ch.closest('.card').dataset.id}"] .chip[data-v="${v}"]`); if (n) n.focus(); return; }
      S[g] = v; ls.set('hfhpot:' + g, v); renderFilters(); render(); return;
    }
    const sum = e.target.closest('.sum');
    if (sum) {
      const card = sum.closest('.card'), id = +card.dataset.id, c = ALL().find(x => x.id === id), det = card.querySelector('.det');
      const open = !S.open.has(id);
      if (open) { S.open.add(id); det.innerHTML = detHtml(c); det.hidden = false; } else { S.open.delete(id); det.hidden = true; det.innerHTML = ''; }
      card.classList.toggle('open', open); sum.setAttribute('aria-expanded', open);
    }
  });
  document.addEventListener('toggle', e => { const d = e.target; if (!d || !d.dataset || !d.dataset.calc) return; const id = +d.dataset.calc;
    if (d.open) { S.calc.add(id); ensureWhy(); } else S.calc.delete(id); }, true);
  $('#q').addEventListener('input', e => { S.q = e.target.value; render(); });
  $('#school').addEventListener('change', e => { S.school = e.target.value; ls.set('hfhpot:school', S.school); render(); });
  addEventListener('storage', e => { if (e.key === 'hfh:lang') applyLang(); });
  // Link auf eine Karte: Hub-Adresse #pot/perfect/<id> (die Hülle legt den Merker hfhpot:open ab), pot/?c=<id> oder pot/#perfect/<id>
  function openCard(id) {
    const c = ALL().find(x => x.id === id); if (!c) return;
    S.open.add(id);
    if (!shown().includes(c)) { if (window.HFHMeine) HFHMeine.aus(); S.q = ''; S.pos = 'all'; S.role = 'all'; S.school = ''; S.ver = 'all'; $('#q').value = ''; renderFilters(); }
    render();
    HFHJump(() => document.querySelector(`.card[data-id="${id}"]`));
  }
  // Merker der Hülle: seit 20.12.2026 in sessionStorage (eigener Tab), ältere Hülle schreibt noch localStorage
  const ss = { get(k) { try { return sessionStorage.getItem(k) || ''; } catch (e) { return ''; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} } };
  const fresh = () => { const sv = ss.get('hfhpot:open'), m = /^(\d+)\|(\d+)$/.exec(sv || ls.get('hfhpot:open', '') || ''); if (!m || Date.now() - +m[2] > 60000) return 0; if (sv) ss.set('hfhpot:open', ''); else ls.set('hfhpot:open', ''); return +m[1]; };
  const want = +((/[?&]c=(\d+)/.exec(location.search) || /#perfect(?:-peak)?\/(\d+)/.exec(location.hash) || [])[1]) || fresh();
  if (/[?&]m=peak/.test(location.search) && PK) M = 'peak';
  const og = /[?&]og=(cc|peak)\b/.exec(location.search);
  if (og) {   // Vorschaubild (siehe ogHtml)
    M = og[1] === 'peak' && PK ? 'peak' : 'cc'; de = false; document.documentElement.lang = 'en';
    const c = ALL().find(x => x.id === +((/[?&]id=(\d+)/.exec(location.search) || [])[1]));
    const fl = document.createElement('link'); fl.rel = 'stylesheet'; fl.href = '/fonts/fonts.css'; document.head.appendChild(fl);
    document.body.className = 'og'; document.body.innerHTML = c ? ogHtml(c) : '<p>unknown card</p>';
    // lange Namen (z. B. "Ryunosuke Tanaka") auf eine Zeile verkleinern, sonst schiebt die zweite Zeile die Fußleiste aus dem Bild
    const fit = () => { const h = document.querySelector('.ob h1'); if (!h) return; h.style.whiteSpace = 'nowrap'; let fs = 40; while (h.scrollWidth > h.clientWidth + 1 && fs > 24) h.style.fontSize = (fs -= 2) + 'px'; };
    fit(); if (document.fonts) document.fonts.ready.then(fit);
    if (c) {   // Titel + Kurztext für die Link-Vorschau (shots.cjs schreibt sie nach img/build/index.json)
      const b = c.b.r4, two = (P.groups[b.two] || []).filter(x => x !== b.s4), d = memOf(c), sp = subPick(c, b), subs = sp.list.map(k => keyName(k));
      const mains = ['II', 'IV', 'VI'].map(k => { const t = ties(c, b, k); return k + ' ' + (t.any ? 'any' : t.list.map(mainName).join(' / ')); }).join(' · ');
      const cmm = ccMem(c), t1t = q => { const t = asCCif(q, () => memT1(q)); return q.t1 && q.t1.length ? ' · at Tier 1: ' + (t ? memWho(t[0]) : 'the same') : ''; }, mem = cmm ? 'Best memory (from Club Contest, barely matters in Peak): ' + memWho(cmm.q.t5[0][0]) + t1t(cmm.q) : d ? (memMatters(d) ? 'Best memory: ' + memWho(d.t5[0][0]) + (memAlts(d).some(memTie) ? ' (or an equally good one)' : '') + t1t(d) : 'Memory: any, barely matters') : '';
      window.OG_META = { t: tc(c.n) + (c.v ? ' (' + c.v + ')' : ''), d: [`Sets: 4× ${b.s4} + 2× ${two.join(' / ')}`, 'Main stats: ' + mains, 'Substats: ' + (subs.length ? subs.join(' › ') + (sp.tiny ? ' (tiny effect in Peak, order from CC)' : '') : 'barely matter'), mem].filter(Boolean).join('\n') };   // eine Zeile je Teil (Emder 20.12.: "sauber unterteilt")
    }
    return;
  }
  applyLang();
  if (want) openCard(want);
  addEventListener('storage', e => { if (e.key === 'hfhpot:open' && e.newValue && e.storageArea === sessionStorage) { const id = fresh(); if (id) openCard(id); } });
})();
