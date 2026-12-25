// Fly High Hub – „Seit deinem letzten Besuch“ auf „Für dich“ (25.12.2026): was sich an den eigenen Teams geändert hat und warum.
// Oben der Rechenkern ohne Browser (module.exports für den Test), darunter der Kasten. Gerechnet wird nur mit HFHSave.overview (me/sparen.js), also mit denselben Zahlen wie der Rest der Seite.
//   HFHMeSeit.kasten(A, U)   HTML des Kastens oder '' (U = {reg, O, alle, nr, wer, pk: Übersicht von heute})
//   HFHMeSeit.click(A, e)    true, wenn der Klick hierher gehört
// Gemerkt wird je Region, Spielkonto und Häkchen „N- und R-Karten“, was beim letzten Besuch dastand: Karten, Zahlen, Aufstellungen. Nur auf diesem Gerät (hfh3in1:…), das ist kein Besitz.
// Warum anders? Die alten Karten werden mit den Daten von heute noch einmal gerechnet. Was sich dabei schon ändert, kommt von neuen Teams und Regeln, der Rest von den eigenen Karten.
// Aussehen: me/me.css (.seit). Test: node tools/me/seit-test.cjs
(function (root) {
  'use strict';
  const TAG = 864e5, SPUER = { cc: 1, def: 1, atk: 1 };   // ab hier zeigt auch der Rest der Seite einen Unterschied (HFHSave.MIN_GAIN, MIN_PEAK)
  const wert = (U, k) => { const b = U[k].best; return b ? (k === 'cc' ? b.v : b.sc) : 0; };
  const leute = t => [...new Set([...t.s, t.li, ...(t.bank || [])].filter(Boolean))].sort((a, b) => a - b);
  const stand = D => [D.cc.ver, D.cc.date, D.cc.team && D.cc.team.ver, D.cc.team && D.cc.team.date, D.peak.ver, D.peak.date].join('|');

  // Was heute dasteht, klein genug zum Merken
  function bild(D, U, u, now) {
    const teams = {}; if (U.cc.best) for (const o in U.cc.best.boss) teams[o] = leute(U.cc.best.boss[o]);
    for (const k of ['def', 'atk']) if (U[k].best) teams[k] = leute(U[k].best);
    return { t: +now, o: [...u.alle].sort((a, b) => a - b), v: { cc: wert(U, 'cc'), def: wert(U, 'def'), atk: wert(U, 'atk') }, teams, s: stand(D) };
  }

  // Karten, die seit dem letzten Besuch in dieser Region erschienen sind, neueste zuerst
  function erschienen(D, S, reg, alt, now) {
    const alle = new Set(Object.keys(D.cards).map(Number)), tag = d => new Date(d).toISOString().slice(0, 10);
    if (reg !== 'jp') { const vor = S.zaehlt(D, reg, alle, new Date(alt)); return [...S.zaehlt(D, reg, alle, now)].filter(id => !vor.has(id)).sort((a, b) => b - a); }
    return ((D.rel || {}).chars || []).filter(c => c[2] && c[2] > tag(alt) && c[2] <= tag(now) && alle.has(c[0])).sort((a, b) => (a[2] < b[2] ? 1 : -1)).map(c => c[0]);
  }

  // null = nichts, was man wissen müsste. u = {reg, O, alle, nr}; alt = bild() von damals; U = Übersicht mit den Karten von heute
  function vergleich(D, S, alt, u, U, now) {
    now = now || new Date(); if (!alt || !alt.v) return null;
    // Mit dem Häkchen „N- und R-Karten“ zählten diese Karten schon vorher, auch ohne dass sie jemand antippt
    const zaehltEh = id => u.nr && /^[NR]$/.test((D.cards[id] || [])[1]), vorher = new Set(alt.o), dazu = [...u.alle].filter(id => !vorher.has(id) && !zaehltEh(id)), weg = alt.o.filter(id => !u.alle.has(id));
    // Was damals zählte, mit den Daten von heute. Eine Karte, die erst seitdem in Global erschienen ist, zählte noch nicht, auch wenn sie schon eingetragen war
    const frisch = erschienen(D, S, u.reg, alt.t, now), erst = u.reg === 'jp' ? [] : frisch.filter(id => u.O.has(id) && !dazu.includes(id));
    const O0 = new Set([...u.O].filter(id => !dazu.includes(id) && !erst.includes(id)).concat(weg)), U0 = dazu.length || weg.length || erst.length ? S.overview(D, u.reg, O0, now) : U;
    const zeilen = {};
    for (const k of ['cc', 'def', 'atk']) {
      const vor = alt.v[k] || 0, mitte = wert(U0, k), jetzt = wert(U, k), daten = mitte - vor, karten = jetzt - mitte;
      if (Math.max(Math.abs(jetzt - vor), Math.abs(daten), Math.abs(karten)) < SPUER[k] && !(vor > 0) === !(jetzt > 0)) continue;
      zeilen[k] = { vor, mitte, jetzt, daten: Math.abs(daten) >= SPUER[k] ? daten : 0, karten: Math.abs(karten) >= SPUER[k] ? karten : 0 };
    }
    // Andere Aufstellung? Nur wo sich auch die Zahl geändert hat: Zwei gleich gute Teams zu tauschen, ist keine Nachricht
    const neu = bild(D, U, u, now).teams, teams = [];
    for (const o in neu) { const a = (alt.teams || {})[o], k = o === 'def' || o === 'atk' ? o : 'cc'; if (!a || !zeilen[k]) continue;
      const rein = neu[o].filter(id => !a.includes(id)), raus = a.filter(id => !neu[o].includes(id)); if (rein.length || raus.length) teams.push({ o, rein, raus }); }
    // Was bringt eine neu erschienene Karte? Dieselben Zahlen wie bei „Diese Karte bringt dir am meisten“
    const plus = (k, id) => { const g = (U[k].gains || []).find(x => x.id === id); return g ? { d: g.d, erst: !U[k].best, v: g.v } : null; };
    const raus = frisch.map(id => ({ id, da: u.alle.has(id), cc: plus('cc', id), def: plus('def', id), atk: plus('atk', id) }));
    if (!raus.length && !Object.keys(zeilen).length) return null;
    return { t: alt.t, dazu, weg, zeilen, teams, raus, daten: stand(D) !== alt.s };
  }

  const kern = { bild, vergleich, erschienen, stand };
  if (typeof module === 'object' && module.exports) { module.exports = kern; return; }

  // ---------------------------------------------------------------- der Kasten
  const ORT = 'hfh3in1:seit', JUNG = 12 * 36e5, BLEIBT = TAG;
  const lies = () => { try { return JSON.parse(localStorage.getItem(ORT)) || {}; } catch (e) { return {}; } };
  const schreib = j => { try { const k = Object.keys(j).sort((a, b) => j[b].t - j[a].t).slice(0, 8); localStorage.setItem(ORT, JSON.stringify(Object.fromEntries(k.map(x => [x, j[x]])))); } catch (e) {} };
  const zuSehen = () => document.documentElement.getClientRects().length > 0;
  let letzte = null;   // [Schlüssel, bild von jetzt] für „Alles klar“

  function kasten(A, u) {
    const { D } = A, U = u.pk, now = new Date(), key = [u.reg, u.nr ? 1 : 0, u.wer || ''].join('|'), j = lies(), alt = j[key], neu = bild(D, U, u, now);
    letzte = [key, neu];
    let v = null; try { v = vergleich(D, HFHSave, alt, u, U, now); } catch (e) { console.warn('seit', e); }
    // Wer gerade Karten einträgt, weiß das selbst. Gezeigt wird es erst beim nächsten Besuch, außer es gibt auch neue Teams oder Karten
    if (v && !v.daten && !v.raus.length && now - alt.t < JUNG && !alt.g) return '';   // der alte Stand bleibt, sonst käme es nie
    if (v && alt.g && now - alt.g > BLEIBT) v = null;   // einen Tag lang stand es da
    if (!v) { if (zuSehen()) { j[key] = neu; schreib(j); } return ''; }
    if (!alt.g && zuSehen()) { alt.g = +now; schreib(j); }
    return html(A, v);
  }

  function html(A, v) {
    const { T, esc, name, head, pc, num, fmtDate } = A, namen = L => L.slice(0, 4).map(id => `<b>${esc(name(id))}</b>`).join(', ') + (L.length > 4 ? T(` und ${L.length - 4 > 1 ? L.length - 4 + ' weitere' : 'eine weitere'}`, ` and ${L.length - 4} more`) : '');
    const was = { cc: '🏐 Club Contest', def: '⛰️ ' + T('Peak, Abwehr', 'Peak, defense'), atk: '⛰️ ' + T('Peak, Angriff', 'Peak, attack') };
    const zahl = x => x > 0 ? pc(x) : T('kein Team', 'no team');
    const grund = z => {
      const L = [];
      if (z.karten) L.push(z.mitte > 0 && z.jetzt > 0 ? T(`${z.karten > 0 ? '+' : ''}${num(z.karten)} Prozentpunkte durch deine Karten`, `${z.karten > 0 ? '+' : ''}${num(z.karten)} percentage points from your cards`) : z.jetzt > 0 ? T('mit deinen neuen Karten geht ein erstes Team auf', 'your new cards complete a first team') : T('ohne die abgewählten Karten geht kein Team mehr auf', 'without the cards you unselected no team works'));
      if (z.daten) L.push(z.vor > 0 && z.mitte > 0 ? T(`${z.daten > 0 ? '+' : ''}${num(z.daten)} Prozentpunkte, weil die Teams neu gerechnet wurden`, `${z.daten > 0 ? '+' : ''}${num(z.daten)} percentage points because the teams were recalculated`) : T('die Teams wurden neu gerechnet', 'the teams were recalculated'));
      return L.join(', ');
    };
    const Z = Object.entries(v.zeilen).map(([k, z]) => `<li><span class="w">${was[k]}</span><span class="z"><s>${zahl(z.vor)}</s> → <b class="${z.jetzt > z.vor ? 'good' : ''}">${zahl(z.jetzt)}</b></span><small>${grund(z)}</small></li>`).join('');
    const cc = v.zeilen.cc, sinkt = cc && cc.daten < 0 ? `<p class="small muted">${T('100 % ist immer das stärkste bekannte Team. Wird das stärker, sinkt deine Zahl, auch wenn dein Team gleich gut geblieben ist.', '100% is always the strongest known team. When that gets stronger your number drops, even if your team is as good as before.')}</p>` : '';
    const nutzen = r => { if (r.da) return T('hast du', 'you own it'); const L = [];
      if (r.cc) L.push('CC ' + (r.cc.erst ? T('erstes Team', 'first team') : '+' + pc(r.cc.d)));
      for (const [k, t] of [['def', T('Peak-Abwehr', 'Peak defense')], ['atk', T('Peak-Angriff', 'Peak attack')]]) if (r[k]) L.push(`${t} ${r[k].erst ? T('erstes Team', 'first team') : '+' + num(r[k].d)}`);
      return L.length && `<span class="good">${T('bringt dir', 'gives you')} ${L.join(', ')}</span>`; };
    // Mit Bild steht nur da, was hilft oder schon da ist. Der Rest passt in einen Satz
    const viel = v.raus.filter(nutzen), rest = v.raus.filter(r => !nutzen(r)).map(r => r.id), wenig = rest.length ? `<p class="small muted">${T(`${namen(rest)} ${rest.length > 1 ? 'bringen' : 'bringt'} deinen Teams gerade wenig.`, `${namen(rest)} ${rest.length > 1 ? 'add' : 'adds'} little to your teams right now.`)}</p>` : '';
    const R = viel.slice(0, 6).map(r => `<li class="k"><span class="hd"><img src="${head(r.id)}" alt=""></span><span class="t"><b>${esc(name(r.id))}</b><small>${nutzen(r)}</small></span></li>`).join('');
    const OPP = { r: 'Receive', p: 'Power', q: 'Quick', b: 'Block' }, wo = o => o === 'def' ? T('Peak-Abwehr', 'Peak defense') : o === 'atk' ? T('Peak-Angriff', 'Peak attack') : T(`CC gegen ${OPP[o] || o}`, `CC vs ${OPP[o] || o}`);
    const TM = v.teams.map(t => `<li><b>${wo(t.o)}:</b> ${[t.rein.length && T(`neu dabei ${namen(t.rein)}`, `now in: ${namen(t.rein)}`), t.raus.length && T(`nicht mehr dabei ${namen(t.raus)}`, `now out: ${namen(t.raus)}`)].filter(Boolean).join('; ')}</li>`).join('');
    const heute = new Date(), vorT = new Date(v.t), tag = fmtDate(tagIso(vorT)).replace(vorT.getFullYear() === heute.getFullYear() ? / \d{4}$/ : /$^/, '').replace(/ /g, '\u00a0'), wann = heute.toDateString() === vorT.toDateString() ? T('Seit heute früher', 'Since earlier today') : T(`Seit deinem Besuch am ${tag}`, `Since your visit on ${tag}`);
    return `<section class="box seit" aria-labelledby="seit-h"><div class="kopf"><h2 id="seit-h">${wann}</h2><button type="button" class="btn sm" data-seit="ok">${T('Alles klar', 'Got it')}</button></div>
      ${Z ? `<ul class="zl">${Z}</ul>${sinkt}` : ''}
      ${v.dazu.length && Z ? `<p class="small">${T(`Neu in deinen Karten: ${namen(v.dazu)}.`, `New in your cards: ${namen(v.dazu)}.`)}</p>` : ''}
      ${v.raus.length ? `<h3>${v.raus.length > 1 ? T('Neue Karten im Spiel', 'New cards in the game') : T('Neue Karte im Spiel', 'New card in the game')} (${A.P.reg === 'jp' ? 'JP' : 'Global'})</h3>${R && `<ul class="kl">${R}</ul>`}${wenig}` : ''}
      ${TM ? `<details class="more"><summary>${T('Welche Teams sich geändert haben', 'Which teams changed')}</summary><ul class="small">${TM}</ul></details>` : ''}</section>`;
  }
  const tagIso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  function click(A, e) {
    const b = e.target.closest('[data-seit]'); if (!b) return false;
    if (letzte) { const j = lies(); j[letzte[0]] = letzte[1]; schreib(j); }
    const k = b.closest('.seit'); if (k) k.remove(); const h = document.querySelector('#pg-for-you h1'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
    return true;
  }
  root.HFHMeSeit = { kasten, click };
})(typeof window === 'object' ? window : globalThis);
