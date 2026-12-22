/* Fly High Hub – the box "Best potentials & memories for this team" (22.12.2026), the display for hub/teamfit.js.
 * Used by cc/teamgear.js (CC simulator, top of the Potential-Rechner) and peak/peak-gear.js (Peak page, tab Aufstellung).
 * One controller per page: create(cfg) keeps the choice, a running calculation and the last result, attach(el) draws them into
 * an element. Both pages redraw their views often, so attach() may be called again and again while a calculation runs.
 *
 * cfg = {mode: 'cc' | 'peak', lang: () => 'de' | 'en', ready: () => null | text why the team cannot be calculated,
 *   teamKey: () => text that changes when the team changes (an old result is then marked as old),
 *   teamLine: () => html (who is in the team), sides: null | [[key, de, en]], nPlayers: () => number, hasInv: () => bool,
 *   invHint: () => html, makeEnv: side => Promise(env), name: id => text, memName: id => text, head: id => html | '',
 *   ownerOf: uid/char id => text, apply: null | (which, result) => undo function, opponents: side => text}
 * Texts in German and English (the other Peak languages get English); the box is marked data-noi18n. */
(function (root) {
'use strict';
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const STAT = {Power: 'Power Attack', Quick: 'Quick Attack', Set: 'Set', Serve: 'Serve', Receive: 'Receive', Block: 'Block', Save: 'Save', Awareness: 'Awareness', Reflex: 'Reflex', Strength: 'Strength', Spirit: 'Spirit', AtkTech: 'Attack Technique', DefTech: 'Defense Technique'};
const SETN = {'Status EnH.': 'Status Enhancement', 'Awareness EnH.': 'Awareness Enhancement'};
const setName = s => SETN[s] || s || '–';

function create(cfg) {
  const de = () => cfg.lang() === 'de', T = (d, e) => de() ? d : e, loc = () => de() ? 'de-DE' : 'en-US';
  const st = {side: cfg.sides ? cfg.sides[0][0] : null, effort: 'normal', full: false, run: null, res: null, resKey: null, resSide: null, err: null, undo: null, el: null, t0: 0, est: 0, stage: '', done: 0};
  const num = (v, d) => (+v).toLocaleString(loc(), {minimumFractionDigits: d, maximumFractionDigits: d});
  const unit = () => cfg.mode === 'cc' ? ' %' : T(' Punkte je Satz', ' points per set');
  const dig = () => cfg.mode === 'cc' ? 1 : 2;
  const sg = v => (v > 0 ? '+' : v < 0 ? '−' : '±') + num(Math.abs(v), dig());
  const pm = x => `${sg(x.d)}${cfg.mode === 'cc' ? ' %' : ''} <span class="tf-pm">(±${num(1.96 * x.se, dig())})</span>`;
  const keyName = k => { const m = String(k).match(/^(\w+?)(Flat|Pct)$/); return m ? STAT[m[1]] + (m[2] === 'Pct' ? ' %' : T(' (fester Wert)', ' (flat)')) : STAT[k] || k; };
  const clearUp = (x, min) => x.d > Math.max(min, 1.96 * x.se), clearDown = (x, min) => -x.d > Math.max(min, 1.96 * x.se);
  const lib = () => root.HFHTeamFit;
  const EFF = [['quick', 'Schnell', 'Quick'], ['normal', 'Normal', 'Normal'], ['deep', 'Gründlich', 'Thorough']];

  // ------------------------------------------------------------------ a build as text
  const isPreset = p => !!p && !p.buff && !p.slots && !!(p.set4 || p.set2);
  function setsTxt(p) {
    if (!p) return '–';
    const sets = p.sets ? Object.entries(p.sets).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).map(([s, n]) => `${n}× ${esc(setName(s))}`)
      : p.set4 && p.set2 && p.set2 !== p.set4 ? [`4× ${esc(setName(p.set4))}`, `2× ${esc(setName(p.set2))}`] : p.set4 ? [`${p.set2 === p.set4 ? 6 : 4}× ${esc(setName(p.set4))}`] : p.set2 ? [`2× ${esc(setName(p.set2))}`] : [];
    return sets.length ? sets.join(' + ') : T('kein Set', 'no set');
  }
  function presetHtml(p) {
    const H = root.HFH, mainI = p.I || H.setStat(p.set4 || p.set2);
    const mains = [['I', mainI], ['II', p.II], ['III', 'Serve'], ['IV', p.IV], ['V', 'Receive'], ['VI', p.VI]].filter(x => x[1]).map(([s, m]) => `<span class="tf-slot"><b>${s}</b> ${esc(STAT[m] || m)}</span>`).join('');
    const subs = Object.entries(p.rolls || {}).sort((a, b) => b[1] - a[1]).map(([k, n], i) => `<span class="tf-sub${i ? '' : ' top'}">${esc(keyName(k))}${i ? '' : ' ★'}</span>`).join('');
    return `<div class="tf-build"><div class="tf-sets">${setsTxt(p)}</div><div class="tf-mains" aria-label="${T('Hauptwerte', 'Main stats')}">${mains}</div>
      <div class="tf-subs"><span class="tf-lbl">${T('Nebenwerte, wichtigster zuerst', 'Substats, most important first')}</span>${subs || '–'}</div></div>`;
  }
  function totalsHtml(p) {
    const b = root.HFH.potBuff(p) || {}, top = Object.entries(b).filter(x => +x[1] > 0).sort((x, y) => (/Flat$/.test(x[0]) ? 1 : 0) - (/Flat$/.test(y[0]) ? 1 : 0)).slice(0, 8).map(([k, v]) => `${esc(keyName(k))} +${num(v, /Flat$/.test(k) ? 0 : 1)}`).join(' · ');
    return `<div class="tf-build"><div class="tf-sets">${setsTxt(p)}</div><div class="tf-subs"><span class="tf-lbl">${T('Werte gesamt', 'Totals')}</span> ${top || '–'}</div></div>`;
  }
  const potHtml = p => !p || !(p.set4 || p.set2 || p.buff || p.sets) ? `<div class="tf-build">${T('keine Potentials', 'no potentials')}</div>` : isPreset(p) ? presetHtml(p) : totalsHtml(p);
  const memHtml = m => m && m.id ? `<b>${esc(cfg.memName(m.id))}</b> <span class="tf-tier">T${+m.lv || 5}</span>` : T('keine Memory', 'no memory');
  function piecesHtml(P) {
    const H = root.HFH, ps = (P.inv && P.inv.pieces) || [];
    if (!P.inv.changed) return `<p class="tf-note">${T('Potentials: bleiben, wie sie sind. Kein Tausch aus deinem Inventar hat im Nachspielen gewonnen.', 'Potentials: keep them as they are. No swap from your inventory won when it was played out.')}</p>`;
    if (!ps.length) return `<p class="tf-note">${T('Für ihn ist kein freies Teil übrig.', 'No free piece is left for him.')}</p>`;
    const row = p => { const main = p.slot === 'I' ? H.setStat(p.set) : H.POT_FIXED[p.slot] || p.main, subs = Object.entries(p.rolls || p.subs || {}).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${esc(keyName(k))} ×${+n}`).join(', ');
      const from = p.char && +p.char !== +P.id ? T('trägt jetzt ', 'now worn by ') + esc(cfg.name(p.char)) : p.char ? T('trägt er schon', 'he already wears it') : T('aus dem Inventar', 'from the inventory');
      return `<li><b>${esc(p.slot)}</b> ${esc(setName(p.set))} +${+p.lv || 0} · ${esc(STAT[main] || main || '')}<small>${subs}</small><small class="tf-from${p.char && +p.char !== +P.id ? ' warn' : ''}">${from}</small></li>`; };
    const order = H.POT_SLOTS;
    return `<div class="tf-sets">${setsTxt(P.inv.pot)}</div><ul class="tf-pieces">${ps.slice().sort((a, b) => order.indexOf(a.slot) - order.indexOf(b.slot)).map(row).join('')}</ul>`;
  }

  // ------------------------------------------------------------------ the result
  function verdict(R) {
    const min = R.minEff, out = [];
    const base = cfg.mode === 'cc' ? T(`Dein Team jetzt: ${num(R.cur.v / 1e6, 1)} Mio. Punkte im Schnitt.`, `Your team now: ${num(R.cur.v / 1e6, 1)}M points on average.`)
      : T(`Dein Team jetzt: ${sg(R.cur.v)} Punkte je Satz gegen diese Gegner.`, `Your team now: ${sg(R.cur.v)} points per set against these opponents.`);
    out.push(base);
    if (clearUp(R.ideal, min)) out.push(T(`Mit der besten Ausrüstung für genau dieses Team wären es <b>${pm(R.ideal)}</b>${cfg.mode === 'cc' ? '' : unit()}.`, `With the best gear for exactly this team it would be <b>${pm(R.ideal)}</b>${cfg.mode === 'cc' ? '' : unit()}.`));
    else out.push(T('Deine Ausrüstung ist schon so gut wie die beste, die die Suche gefunden hat: der Unterschied liegt im Zufall der Matches.', 'Your gear is already as good as the best the search found: the difference is within the luck of the matches.'));
    if (clearUp(R.idealVsGuide, min)) out.push(T(`Gegenüber den allgemeinen Builds der Karten-Seiten bringt die Anpassung an dein Team <b>${pm(R.idealVsGuide)}</b>${cfg.mode === 'cc' ? '' : unit()}.`, `Compared with the general builds of the card pages, fitting the gear to your team adds <b>${pm(R.idealVsGuide)}</b>${cfg.mode === 'cc' ? '' : unit()}.`));
    else out.push(T('Die allgemeinen Builds der Karten-Seiten passen für dieses Team: Die Suche hat nichts gefunden, das sicher besser ist. Wo unten „wie allgemein“ steht, kannst du dich daran halten.', 'The general builds of the card pages fit this team: the search found nothing that is reliably better. Where it says “same as general” below, you can follow them.'));
    if (R.inv) out.push(clearUp(R.inv, min) ? T(`Mit dem, was du schon hast, sind <b>${pm(R.inv)}</b>${cfg.mode === 'cc' ? '' : unit()} drin, wenn du so umbaust wie unten.`, `With what you already own you get <b>${pm(R.inv)}</b>${cfg.mode === 'cc' ? '' : unit()} if you rebuild as shown below.`)
      : clearDown(R.inv, min) ? T('Aus deinem Inventar findet die Suche nichts Besseres: Lass deine Teile und Memories, wie sie sind.', 'The search finds nothing better in your inventory: keep your pieces and memories as they are.')
        : T('Aus deinem Inventar ist kein sicherer Gewinn drin: Die Umverteilung unten ist gleich gut wie jetzt.', 'Your inventory gives no reliable gain: the redistribution below is as good as what you have now.'));
    // a short Peak set scatters a lot: several small differences can put your own pieces level with the "best" gear
    if (R.inv && R.invVsIdeal && R.invVsIdeal.d >= 0 && clearUp(R.inv, min)) out.push(T('Dein Inventar liegt damit gleichauf mit der besten Ausrüstung, die die Suche gefunden hat: Zwischen guten Builds gibt es in diesem Team keinen sicheren Unterschied mehr.', 'That puts your inventory level with the best gear the search found: between good builds there is no reliable difference left in this team.'));
    return out.map(x => `<p>${x}</p>`).join('');
  }
  function barRow(label, x, max, cls, note) {
    const w = x ? Math.max(0, Math.min(100, Math.abs(x.d) / max * 100)) : 0;
    return `<div class="tf-bar ${cls || ''}"><span class="tf-bl">${label}</span><span class="tf-bt"><i style="width:${w.toFixed(1)}%" class="${x && x.d < 0 ? 'neg' : ''}"></i></span><span class="tf-bv">${x ? pm(x) : '–'}</span>${note ? `<small>${note}</small>` : ''}</div>`;
  }
  function resultHtml(R) {
    const min = R.minEff, max = Math.max(R.guide ? Math.abs(R.guide.d) : 0, Math.abs(R.ideal.d), R.inv ? Math.abs(R.inv.d) : 0, min * 4);
    const sum = `<div class="tf-sum"><h4>${T('Ergebnis', 'Result')}</h4>${verdict(R)}
      <div class="tf-bars" role="group" aria-label="${T('Gewinn gegenüber deinem Team jetzt', 'Gain over your team now')}">
        ${barRow(T('Allgemeine Builds', 'General builds'), R.guide, max, 'g', T('wie auf den Karten-Seiten', 'as on the card pages'))}
        ${barRow(T('Beste für dieses Team', 'Best for this team'), R.ideal, max, 'i', T('jedes Teil möglich, Memories auf Tier 5', 'any piece possible, memories at Tier 5'))}
        ${R.inv ? barRow(T('Aus deinem Inventar', 'From your inventory'), R.inv, max, 'v', T('nur Teile und Memories, die du hast', 'only pieces and memories you own')) : ''}
      </div><p class="tf-note">${T('Gewinn gegenüber deinem Team jetzt, gemessen auf', 'Gain over your team now, measured on')} ${num(R.cur.n, 0)} ${T('neuen Matches, die die Suche nicht gesehen hat. In Klammern der Bereich, in dem der wahre Wert zu 95 % liegt.', 'new matches the search has not seen. In brackets the range that holds the true value with 95 %.')}</p></div>`;
    // where gear matters
    const mx = Math.max(...R.players.map(p => Math.max(-p.potOff.d, -p.memOff.d)), min * 4);
    const wRow = p => { const a = clearDown(p.potOff, min), b = clearDown(p.memOff, min);
      const cell = (x, on) => `<span class="tf-wt"><i style="width:${Math.max(0, Math.min(100, -x.d / mx * 100)).toFixed(1)}%"></i></span><span class="tf-wv${on ? '' : ' dim'}">${on ? pm(x) : T('nicht messbar', 'not measurable')}</span>`;
      return `<li><span class="tf-wn">${cfg.head(p.id)}<b>${esc(cfg.name(p.id))}</b><small>${num(p.share * 100, 0)} % ${T('eurer Punkte-Wirkung', 'of your scoring power')}</small></span>
        <span class="tf-wc"><em>Potentials</em>${cell(p.potOff, a)}</span><span class="tf-wc"><em>Memory</em>${cell(p.memOff, b)}</span></li>`; };
    const where = `<div class="tf-where"><h4>${T('Bei wem zählt Ausrüstung in diesem Team?', 'Whose gear matters in this team?')}</h4>
      <p class="tf-note">${T('So viel verliert das Team, wenn dieser eine Spieler ohne Potentials oder ohne Memory spielt. Wer oben steht, bekommt zuerst deine besten Teile.', 'This is what the team loses when this one player plays without potentials or without a memory. Whoever is on top gets your best pieces first.')}</p>
      <ul class="tf-wl">${R.players.map(wRow).join('')}</ul></div>`;
    // per player
    const card = (p, i) => {
      const later = T('bei diesem Aufwand nicht einzeln gesucht („Gründlich“ sucht bei allen)', 'not searched one by one at this effort (“Thorough” searches everyone)');
      const idl = p.ideal, memTxt = idl.memFromInv ? `${T('eine Memory, die du hast: schlägt auf Tier 5 die allgemeine um', 'a memory you own: at Tier 5 it beats the general one by')} ${pm(p.memConf)}${cfg.mode === 'cc' ? '' : unit()}${T(', auf neuen Matches bestätigt', ', confirmed on new matches')}`
        : !p.memDone ? (clearDown(p.memOff, min) ? later : T('nicht einzeln gesucht, Memory zählt hier kaum', 'not searched one by one, the memory hardly matters here'))
        : idl.memSame ? T('wie allgemein: keine andere war sicher besser', 'same as general: no other one was reliably better') : `${pm(p.memConf)}${cfg.mode === 'cc' ? '' : unit()} ${T('gegenüber der allgemeinen, auf neuen Matches bestätigt', 'over the general one, confirmed on new matches')}`;
      const potTxt = idl.fromInv ? `${T('Aufbau aus deinen eigenen Teilen: schlägt den allgemeinen Build um', 'build made of your own pieces: beats the general build by')} ${pm(p.potConf)}${cfg.mode === 'cc' ? '' : unit()}${T(', auf neuen Matches bestätigt', ', confirmed on new matches')}`
        : !p.potDone ? (clearDown(p.potOff, min) ? later + T(': allgemeiner Build', ': general build') : T('nicht einzeln gesucht, Potentials zählen bei ihm hier kaum: allgemeiner Build', 'not searched one by one, his potentials hardly matter here: general build'))
        : idl.potSame ? T('wie allgemein: kein anderer Build war sicher besser', 'same as general: no other build was reliably better') : `${pm(p.potConf)}${cfg.mode === 'cc' ? '' : unit()} ${T('gegenüber dem allgemeinen Build, auf neuen Matches bestätigt', 'over the general build, confirmed on new matches')}`;
      const alts = (p.memRace || []).filter(c => c.id && (!idl.memory || c.id !== idl.memory.id) && c.n >= (p.memRace[0] || {}).n).slice(0, 3);
      const best = (p.memRace || []).find(c => idl.memory && c.id === idl.memory.id);
      const altTxt = alts.length ? `<p class="tf-note">${T('Die nächsten', 'Next best')}: ${alts.map(c => `${esc(cfg.memName(c.id))} (${sg(c.d - (best ? best.d : 0))}${cfg.mode === 'cc' ? ' %' : ''})`).join(', ')}</p>` : '';
      const worth = (p.worth || []).filter(w => w.d > w.se && w.d > 0).slice(0, 6), weak = (p.worth || []).filter(w => !(w.d > w.se && w.d > 0));
      const gs4 = p.guide && p.guide.pot && p.guide.pot.set4, sets4 = (p.potRace || []).filter((c, i, L) => c.pot && c.pot.set4 && c.pot.set4 !== gs4 && L.findIndex(x => x.pot && x.pot.set4 === c.pot.set4) === i).slice(0, 4);
      const why = p.potDone ? `<details class="tf-why"><summary>${T('Warum? Was die ersten', 'Why? What the first')} ${p.rollA} ${T('Würfe eines Werts bei ihm in diesem Team bringen', 'rolls of a stat add for him in this team')}</summary>
        ${worth.length ? `<ul>${worth.map(w => `<li>${esc(keyName(w.k))}: <b>${pm(w)}</b>${cfg.mode === 'cc' ? '' : unit()}</li>`).join('')}</ul>` : `<p>${T('Kein einzelner Wert hebt sich vom Zufall ab.', 'No single stat stands out from the noise.')}</p>`}
        ${weak.length ? `<p class="tf-note">${T('Nicht messbar bei ihm', 'Not measurable for him')}: ${weak.map(w => esc(keyName(w.k))).join(', ')}</p>` : ''}
        ${sets4.length ? `<p class="tf-note">${T('Andere 4er-Sets im Vergleich zum allgemeinen Build', 'Other 4-sets compared with the general build')}: ${sets4.map(c => `${esc(setName(c.pot.set4))} ${sg(c.d)}${cfg.mode === 'cc' ? ' %' : ''} (±${num(1.96 * c.se, dig())})`).join(' · ')}</p>` : ''}</details>` : '';
      const inv = R.inv && p.inv ? `<div class="tf-col v"><h6>${T('Aus deinem Inventar', 'From your inventory')}</h6><div class="tf-mem">${memHtml(p.inv.memory)}</div><p class="tf-note">${p.inv.memChanged ? T('neue Memory', 'new memory') + (p.invMemGain ? ': ' + pm(p.invMemGain) + (cfg.mode === 'cc' ? '' : unit()) : '') : T('Memory bleibt', 'memory stays')}${p.inv.changed && p.invGain ? ' · ' + T('Teile-Tausch', 'piece swap') + ': ' + pm(p.invGain) + (cfg.mode === 'cc' ? '' : unit()) : ''}</p>${piecesHtml(p)}</div>` : '';
      return `<details class="tf-card"${i < 2 ? ' open' : ''}><summary>${cfg.head(p.id)}<b>${esc(cfg.name(p.id))}</b><span class="tf-cs">${idl.memory ? esc(cfg.memName(idl.memory.id)) : ''} · ${setsTxt(idl.pot)}</span></summary>
        <div class="tf-cols"><div class="tf-col i"><h6>${T('Beste für dieses Team', 'Best for this team')}</h6>
          <div class="tf-mem">${memHtml(idl.memory)}</div><p class="tf-note">${memTxt}</p>${altTxt}
          ${potHtml(idl.pot)}<p class="tf-note">${potTxt}</p>${why}</div>${inv}</div></details>`;
    };
    const cards = `<div class="tf-cards"><h4>${T('Spieler für Spieler', 'Player by player')}</h4>${R.players.map(card).join('')}</div>`;
    const apply = cfg.apply ? `<div class="tf-apply">${st.undo ? `<button type="button" class="btn small" data-tf="undo">${T('Rückgängig', 'Undo')}</button>` : `<button type="button" class="btn small" data-tf="ap-ideal">${T('Beste Ausrüstung ins Team übernehmen (nur im Simulator)', 'Put the best gear on the team (simulator only)')}</button>${R.inv ? `<button type="button" class="btn small" data-tf="ap-inv">${T('Inventar-Verteilung ins Team übernehmen', 'Put the inventory layout on the team')}</button>` : ''}`}</div>` : '';
    const foot = `<p class="tf-note tf-foot">${num(R.matches, 0)} ${T('Matches gespielt', 'matches played')}${cfg.opponents ? ' · ' + esc(cfg.opponents(st.resSide)) : ''} · ${T('jeder Vergleich auf denselben Matches für beide Seiten. Gesucht wird bei den Spielern, bei denen Ausrüstung am meisten zählt; „Gründlich“ sucht bei allen.', 'every comparison on the same matches for both sides. The search runs for the players whose gear matters most; “Thorough” searches all of them.')}${R.errors ? ` · ${R.errors} ${T('Matches mit Fehler übersprungen', 'matches skipped with an error')}` : ''}</p>`;
    return sum + where + cards + apply + foot;
  }

  // ------------------------------------------------------------------ the box
  const STAGE = {load: ['Lädt den Match-Motor …', 'Loading the match engine …'], base: ['Dein Team und die allgemeinen Builds spielen …', 'Your team and the general builds play …'],
    weight: ['Misst, bei wem Ausrüstung zählt …', 'Measuring whose gear matters …'], mem: ['Memories für', 'Memories for'], pot: ['Potentials für', 'Potentials for'],
    inv: ['Verteilt deine Teile …', 'Distributing your pieces …'], invmem: ['Deine Memories für', 'Your memories for'], final: ['Letzter Vergleich auf neuen Matches …', 'Final comparison on new matches …']};
  function html() {
    const why = cfg.ready(), run = !!st.run, n = cfg.nPlayers ? cfg.nPlayers() : 7;
    const est = lib() ? lib().estimate(cfg.mode, st.effort, n, cfg.hasInv()) : 0;
    const chips = (list, cur, grp) => list.map(([k, d, e]) => `<button type="button" class="chip ${cur === k ? 'on' : ''}" data-tf="${grp}" data-v="${k}" aria-pressed="${cur === k}" ${run ? 'disabled' : ''}>${esc(T(d, e))}</button>`).join('');
    const old = st.res && st.resKey !== cfg.teamKey();
    return `<h3>${T('Beste Potentials & Memories für dieses Team', 'Best potentials & memories for this team')}</h3>
      <p class="tf-lead">${T('Die Karten-Seiten zeigen, was eine Karte im Schnitt will. Hier wird für genau dieses Team gespielt: bei wem Ausrüstung zählt, welche Sets, Haupt- und Nebenwerte und welche Memory am meisten bringen. Einmal allgemein (jedes Teil möglich) und einmal nur aus dem, was du hast.', 'The card pages show what a card wants on average. Here matches are played for exactly this team: whose gear matters, which sets, main stats, substats and which memory add the most. Once in general (any piece possible) and once only from what you own.')}</p>
      <div class="tf-team">${cfg.teamLine()}</div>
      ${cfg.sides ? `<div class="tf-row" role="group" aria-label="${T('Seite', 'Side')}">${chips(cfg.sides, st.side, 'side')}</div>` : ''}
      <div class="tf-row" role="group" aria-label="${T('Aufwand', 'Effort')}">${chips(EFF, st.effort, 'effort')}<label class="tf-full"><input type="checkbox" data-tf="full" ${st.full ? 'checked' : ''} ${run ? 'disabled' : ''}> ${T('Volle Geschwindigkeit', 'Full speed')}</label></div>
      ${cfg.hasInv() ? '' : `<p class="tf-note">${cfg.invHint()}</p>`}
      <div class="tf-row"><button type="button" class="btn primary" data-tf="go" ${why || run ? 'disabled' : ''}>${run ? T('Rechnet …', 'Calculating …') : T('Berechnen', 'Calculate')}</button>
        ${run ? `<button type="button" class="btn small" data-tf="stop">${T('Abbrechen', 'Stop')}</button>` : `<small class="tf-est">${why ? esc(why) : est ? T(`etwa ${num(est, 0)} Matches`, `about ${num(est, 0)} matches`) : ''}</small>`}</div>
      <div class="tf-prog" ${run ? '' : 'hidden'} aria-hidden="true"><i></i></div><small class="tf-status" role="status">${st.err ? esc(st.err) : ''}</small>
      ${old ? `<p class="tf-note warn">${T('Das Team hat sich seit dieser Rechnung geändert. Tipp auf „Berechnen“ für den neuen Stand.', 'The team has changed since this calculation. Tap “Calculate” for the new state.')}</p>` : ''}
      <div class="tf-out">${st.res ? resultHtml(st.res) : ''}</div>`;
  }
  function tick() {
    const el = st.el; if (!el || !el.isConnected || !st.run) return;
    const bar = el.querySelector('.tf-prog i'), s = el.querySelector('.tf-status'); if (!bar || !s) return;
    const f = st.est ? Math.min(0.99, st.done / st.est) : 0, sec = (Date.now() - st.t0) / 1000, left = f > 0.03 ? sec * (1 - f) / f : 0;
    bar.style.width = (f * 100).toFixed(1) + '%';
    const g = STAGE[st.stage] || ['', ''], who = st.who ? ' ' + cfg.name(st.who) + ' …' : '';
    s.textContent = T(g[0], g[1]) + who + (left ? ' · ' + T(`noch etwa ${left > 90 ? Math.round(left / 60) + ' Min.' : Math.max(5, Math.round(left / 5) * 5) + ' Sek.'}`, `about ${left > 90 ? Math.round(left / 60) + ' min' : Math.max(5, Math.round(left / 5) * 5) + ' s'} left`) : '');
  }
  async function go() {
    if (st.run || cfg.ready()) return;
    const handle = {}, side = st.side, key = cfg.teamKey();
    st.run = handle; st.err = null; st.undo = null; st.t0 = Date.now(); st.done = 0; st.stage = 'load'; st.who = null; draw();
    try {
      if (cfg.load) await cfg.load();
      const env = await cfg.makeEnv(side);
      st.est = lib().estimate(cfg.mode, st.effort, cfg.nPlayers ? cfg.nPlayers() : 7, !!env.inv);
      const res = await lib().solve(env, {effort: st.effort, full: st.full, handle, onProgress: n => { st.done = n; }, onStage: (s, who) => { st.stage = s; st.who = who || null; tick(); }});
      st.res = res; st.resKey = key; st.resSide = side;
    } catch (e) {
      if (String(e && e.message) !== 'stop') { st.err = String(e && e.message) === 'nobody' ? T('In diesem Team berührt niemand den Ball. Stell zuerst sechs Spieler auf.', 'Nobody in this team touches the ball. Put six players on the court first.')
        : T('Die Rechnung ist fehlgeschlagen. Bitte noch einmal versuchen.', 'The calculation failed. Please try again.'); if (root.console) console.warn('team fit', e); }
    } finally { st.run = null; if (st.timer) { clearInterval(st.timer); st.timer = null; } draw(); }
  }
  function draw() {
    const el = st.el; if (!el || !el.isConnected) return;
    el.classList.add('tf'); el.setAttribute('data-noi18n', ''); el.innerHTML = html();
    el.querySelectorAll('[data-tf]').forEach(b => {
      const k = b.dataset.tf;
      if (k === 'full') b.addEventListener('change', () => { st.full = b.checked; });
      else b.addEventListener('click', () => {
        if (k === 'side') { st.side = b.dataset.v; draw(); } else if (k === 'effort') { st.effort = b.dataset.v; draw(); }
        else if (k === 'go') go(); else if (k === 'stop') { if (st.run && st.run.stop) st.run.stop(); }
        else if (k === 'ap-ideal' || k === 'ap-inv') { st.undo = cfg.apply(k === 'ap-ideal' ? 'ideal' : 'inv', st.res) || null; st.resKey = cfg.teamKey(); draw(); }
        else if (k === 'undo') { const u = st.undo; st.undo = null; if (u) u(); st.resKey = cfg.teamKey(); draw(); }
      });
    });
    if (st.run) { if (!st.timer) st.timer = setInterval(tick, 500); tick(); }
  }
  return {attach(el) { if (!el) return; st.el = el; draw(); }, state: st, go, draw};
}
root.HFHTeamFitUI = {create};
})(typeof window !== 'undefined' ? window : globalThis);
