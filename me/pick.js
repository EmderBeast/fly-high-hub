// Fly High Hub – "Welche SP soll ich nehmen?" (#me/pick, 23.12.2026). Auswahl-Banner: eine Box, eine SP frei wählen, genau EINE Kopie.
// Oben der Rechenkern ohne Browser (window.HFHPick, module.exports für die Tests), darunter die Seite (meldet sich in HFHMEPAGES an).
//
// Warum nicht einfach "die stärkste Karte der Tierliste": Die Tierliste misst volle Teams mit voll ausgebauten Karten. Eine einzelne Kopie
// in einem kleinen Konto wirkt ganz anders. Deshalb baut tools/me/wahl-messen.cjs Beispiel-Konten verschiedener Größe im echten Simulator
// auf und gibt jede Karte mit EINER Kopie dazu (D.pick in me/data.js). Das Konto des Spielers liegt dazwischen, daher überall "≈".
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.HFHPick = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';
  // 1 Kopie = Skill-Summe 4 (R1), jede weitere +1, 11 Kopien = 14 (alles voll). Zwei Kopien sind eine Resonanz-Stufe.
  const VOLL = 14, stufe = t => Math.max(1, Math.min(6, Math.floor((t - 2) / 2))), summe = k => k + 3, kopien = t => t - 3;
  const am = (a, r, sonst) => a && a.length ? a[Math.min(a.length, r) - 1] : sonst;   // Liste je Stufe; gleiche Werte am Ende sind weggelassen

  // Karten stehen überall in der Reihenfolge des Global-Release-Plans
  function sortiert(D, ids) { const o = new Map(((D.rel && D.rel.order) || []).map((id, i) => [id, i])), p = id => o.has(id) ? o.get(id) : 999; return ids.slice().sort((a, b) => p(a) - p(b) || a - b); }
  // Alle SP, die es in Global gibt
  function alleSP(D) { return ((D.cc && D.cc.gl) || []).map(x => x[0]).filter(id => D.cards[id] && D.cards[id][1] === 'SP'); }
  // Auswahl-Banner: das laufende, sonst das nächste, sonst keins (dann zählen alle Global-SP)
  function banner(D, now) {
    const t = new Date(now || Date.now()).toISOString().slice(0, 16);
    const b = ((D.rel && D.rel.gl) || []).filter(x => x[2] === 'SP-Auswahl' && x[1] >= t).sort((a, c) => a[0] < c[0] ? -1 : 1)[0] || null;
    return { live: !!b && b[0] <= t, start: b && b[0], ende: b && b[1], name: b && b[3], ids: sortiert(D, b ? b[4] : alleSP(D)) };
  }

  // Größe des Kontos = Kopien aller eigenen SP. Zwischen den gemessenen Konten wird auf der Log-Skala geschätzt.
  const lage = k => Math.log(1 + k);
  function groesse(D, O, sk) { let k = 0; for (const id of alleSP(D)) if (O.has(id)) k += kopien(sk.get(id) || 4); return k; }
  function zwischen(X, Y, x) {
    if (x <= X[0]) return Y[0];
    for (let i = 1; i < X.length; i++) if (x <= X[i]) return Y[i - 1] + (Y[i] - Y[i - 1]) * (x - X[i - 1]) / (X[i] - X[i - 1]);
    return Y[Y.length - 1];
  }
  // Mittel der Kurve von heute bis e: Die Karte bleibt dir, also zählt auch, was sie später bringt. "Später" heißt nicht das volle Team, das dauert
  // Jahre, sondern ein Konto mit rund dreimal so vielen Kopien (spaeter)
  const spaeter = k => lage(3 * k + 10);
  function weg(X, Y, x, e) {
    e = Math.min(e == null ? Infinity : e, X[X.length - 1]); if (x >= e) return zwischen(X, Y, x);
    const P = [x, ...X.filter(v => v > x && v < e), e], v = P.map(p => zwischen(X, Y, p)); let s = 0;
    for (let i = 1; i < P.length; i++) s += (v[i] + v[i - 1]) / 2 * (P[i] - P[i - 1]);
    return s / (e - x);
  }

  // Volles Team: Was bringt die nächste Stufe einer Karte, die man schon hat? Bis dahin spielt an ihrer Stelle der beste Ersatz (alt).
  function schritt(D, m, id, r1, r2) {
    if (r2 <= r1) return 0;
    if (m === 'cc') { const p = D.steps && D.steps.cc.gl[id], a = D.pick.cc.alt[id]; if (!p || a == null) return 0; return (Math.max(a, am(p, r2)) / Math.max(a, am(p, r1)) - 1) * 100; }
    const p = D.steps && D.steps.pk[id], a = D.pick.pk.alt[id]; if (!p || !a) return 0;
    const seite = (k, i) => { const d = p[k]; return d ? Math.max(-a[i], am(d, r2)) - Math.max(-a[i], am(d, r1)) : 0; };
    return Math.max(0, (seite('a', 0) + seite('d', 1)) / 2);
  }
  // Was bringt genau eine Kopie? m = 'cc' (in % Score) oder 'pk' (Punkte Siegquote, Mittel aus Angriff und Abwehr)
  // heute = in einem Konto dieser Größe, voll = im vollen Team, s = Mittel von heute bis zu einem rund dreimal so großen Konto (danach wird sortiert)
  // Karten außerhalb der Messung (D.pick.ids) bekommen keinen erfundenen Wert, sondern ungemessen
  const KORAI = 5701;
  function eine(D, m, id, O, sk, x, e) {
    if (D.pick.ids && !D.pick.ids.includes(id)) return { id, neu: !O.has(id), ungemessen: true, von: 0, auf: 0, halb: false, heute: 0, voll: 0, s: 0 };
    // Manche Karten hängen an einer zweiten (eigene Messreihe): Kenma (Term-End) und Oikawa (School Festival) ersetzen sich gegenseitig,
    // Hirugami (Winter Sports) wirkt erst neben Korai Hoshiumi (Winter Sports) ab R4. braucht = diese zweite Karte fehlt noch
    const M = D.pick[m], X = M.k.map(lage), z = M.paar && M.paar[id], da = z && O.has(z.mit) && stufe(sk.get(z.mit) || 4) >= (z.ab || 1), n = (da ? z.neu : M.neu[id]) || X.map(() => 0), voll = n[n.length - 1], braucht = z && z.ab && !da ? [z.mit, z.ab] : null;
    // Fehlt die zweite Karte noch, ist das volle Team (mit ihr) kein Maßstab für heute: dann höchstens der Wert des größten Kontos ohne sie
    if (!O.has(id)) return { id, neu: true, von: 0, auf: 1, halb: false, heute: zwischen(X, n, braucht ? Math.min(x, X[X.length - 2]) : x), voll, s: weg(X, n, x, e), braucht };
    const t = sk.get(id) || 4, r = stufe(t); if (t >= VOLL) return { id, neu: false, von: r, auf: r, fertig: true, halb: false, heute: 0, voll: 0, s: 0 };
    // Schon da: +1 Skill-Stufe. Macht die Kopie die Resonanz-Stufe voll, zählt der gemessene Sprung, sonst die Hälfte (es fehlt noch eine).
    const halb = stufe(t + 1) === r, v = schritt(D, m, id, r, Math.min(6, r + 1)) * (halb ? 0.5 : 1);
    // Wie viel davon kommt in einem Konto dieser Größe an? Korai Hoshiumi (Winter Sports) R3 → R4 ist einzeln gemessen, sonst wie bei der neuen Karte
    // (dieselbe Kurve gilt für seine Stufen danach). Gibt es für eine Karte keine Messung kleiner Konten, zählt der Sprung nur im vollen Team
    const ganz = schritt(D, m, id, 3, 4), F = m === 'cc' && id === KORAI && r >= 3 && M.korai ? [...M.korai.map(g => Math.min(1, g / ganz)), 1] : X.map((k, i) => voll > 0 ? Math.min(1, n[i] / voll) : i === X.length - 1 ? 1 : 0);
    return { id, neu: false, von: r, auf: Math.min(6, r + 1), halb, heute: v * zwischen(X, F, x), voll: v, s: v * weg(X, F, x, e), braucht };
  }
  // Rangliste je Spielart, dazu die eine Karte für beide: 1 % im Club Contest zählt so viel wie 1 Punkt Siegquote in Peak.
  // Eine Karte, die erst neben einer anderen wirkt, die noch fehlt, steht nur vorn, wenn sonst keine mehr etwas bringt, und zählt für "beides" nicht mit.
  // Bringt eine Karte weder heute noch im vollen Team MIN, ist das Messrauschen und zählt als 0.
  const MIN = 2;
  function rate(D, o) {
    const O = o.O, sk = o.sk || new Map(), k = groesse(D, O, sk), x = lage(k), e = spaeter(k), out = { k };
    for (const m of ['cc', 'pk']) { const L = out[m] = o.ids.map(id => { const r = eine(D, m, id, O, sk, x, e); return r.heute < MIN && r.voll < MIN ? Object.assign(r, { s: 0 }) : r; }).sort((a, b) => b.s - a.s), i = L.findIndex(r => !r.braucht); if (i > 0 && L[i].s) L.unshift(...L.splice(i, 1)); }
    const s = new Map(o.ids.map(id => [id, 0])); for (const m of ['cc', 'pk']) out[m].forEach(r => s.set(r.id, s.get(r.id) + (r.braucht ? 0 : r.s)));
    out.beide = o.ids.map(id => ({ id, s: s.get(id) })).sort((a, b) => b.s - a.s);
    return out;
  }
  // "Fast gleich": Unterschied kleiner als die Messgenauigkeit
  const NAH = { cc: 5, pk: 3 }, fastGleich = (m, a, b) => !!a && !!b && b.s > 0 && !b.braucht && a.s - b.s < NAH[m];

  return { VOLL, MIN, stufe, summe, kopien, am, banner, sortiert, alleSP, groesse, lage, spaeter, zwischen, weg, schritt, rate, fastGleich };
});

// ---------------------------------------------------------------- Seite (nur im Browser)
if (typeof window !== 'undefined' && typeof document !== 'undefined') (function () {
  'use strict';
  const K = window.HFHPick;
  // Was über ein Auswahl-Banner belegt ist (im Spiel nachgesehen), je Startzeit: Ein späteres Banner kann gleich heißen und andere Stufen haben.
  // Ohne Eintrag hier kommt ein allgemeiner Satz ohne Zahl.
  const BOX = { '2026-12-23T06:00': { zug: 200, stufen: ['10: 2 SP-Tickets · 20: 5 Memory-Tickets · 50: 5 SP-Tickets · 80, 120 und 160: Kaffeemilch-Gutscheine · 200: die Box', '10: 2 SP tickets · 20: 5 memory tickets · 50: 5 SP tickets · 80, 120 and 160: coffee milk vouchers · 200: the box'] } };

  // Stand des Spielers: eigene SP mit Skill-Summe. Hier eingetragene Kopien gelten, solange das Konto nichts Neues meldet; ohne Angabe 1 Kopie.
  function stand(A, B) {
    const I = A.saveInputs('gl'), cop = A.P.cop || {}, sk = new Map(), wieviel = new Set();   // wieviel = eigene Karten, deren Kopien niemand gemeldet hat
    for (const id of new Set([...K.alleSP(A.D), ...B.ids])) if (I.O.has(id)) { const k = I.sk.get(id) || 0, c = cop[id], hier = c && c[1] === k; sk.set(id, hier ? c[0] : k || 4); if (!hier && !k) wieviel.add(id); }
    return { O: I.O, sk, wieviel, I, offen: !sk.size && !I.n && !A.P.spNo };   // offen = wir wissen noch nichts über das Konto
  }
  // In wie vielen gemessenen Bestteams steht die Karte auf dem Feld?
  function zaehle(D) {
    const cc = D.cc.gl.filter(x => x[1] !== 'L').map(x => new Set([...x[5], ...x[6], x[7]])), pk = [...D.peak.atk, ...D.peak.def].filter(x => x.g).map(x => new Set([...x.s, ...x.e, x.li]));
    return { cc: id => [cc.filter(s => s.has(id)).length, cc.length], pk: id => [pk.filter(s => s.has(id)).length, pk.length] };
  }

  // Umschalter SP-Karte / Memory (me/pickmem.js). Die Wahl bleibt gespeichert; ein Link #me/pick/memory (hub/shell.js) stellt sie über hfhme:pickart um
  function umschalter(A) {
    let art = null; try { const m = String(sessionStorage.getItem('hfhme:pickart') || '').split('|'); if (m[1] && Date.now() - m[1] < 3e5) art = m[0]; sessionStorage.removeItem('hfhme:pickart'); } catch (e) {}
    if (art) { A.P.pickArt = art; A.saveP(); }
    const mem = A.P.pickArt === 'memory' && !!window.HFHPickMemPage, b = (w, on, t) => `<button type="button" data-pkart="${w}"${on ? ' class="on" aria-current="page"' : ''}>${t}</button>`;
    try { parent.HFHShell.extra('me/pick', mem ? 'memory' : ''); } catch (e) {}
    return { mem, html: window.HFHPickMemPage ? `<div class="row pk-art"><span class="seg">${b('sp', !mem, A.T('SP-Karte', 'SP card'))}${b('memory', mem, 'Memory')}</span></div>` : '' };
  }

  function render(A, el) {
    const { D, T, esc, name, card, head, P } = A, de = A.de, U = umschalter(A);
    const auf = new Set([...el.querySelectorAll('details[open][data-pkd]')].map(d => d.dataset.pkd));
    if (U.mem) return window.HFHPickMemPage.render(A, el, U.html);
    const titel = `<h1>${T('Welche SP soll ich nehmen?', 'Which SP should I pick?')}</h1>`;
    if (!D.pick || !D.pick.cc) { el.innerHTML = `<header class="hero">${titel}</header><div class="box need"><p>${T('Die Messdaten konnten nicht geladen werden.', 'The measured data could not be loaded.')}</p><button type="button" class="btn pri" data-pkneu>${T('Neu laden', 'Reload')}</button></div>`; return; }
    const B = K.banner(D), S = stand(A, B), R = K.rate(D, { ids: B.ids, O: S.O, sk: S.sk }), Z = zaehle(D), n = B.ids.length, bn = B.name ? (de ? B.name.de : B.name.en) || B.name.en : '', box = BOX[B.start];
    const tage = s => A.days(s), num = v => A.num(Math.round(v), 0), hat = B.ids.filter(id => S.sk.has(id)).length;
    const wert = (m, v) => `≈&nbsp;<b class="good">+${m === 'cc' ? A.pc(Math.round(v)) : num(v)}</b>`, einheit = m => m === 'cc' ? T(' Score', ' score') : T(' Punkte Siegquote', ' points win rate');

    // ---- 1. Worum es geht
    let h = `<header class="hero">${titel}<p>`;
    if (B.live) { const d = tage(B.ende); h += (box ? T(`Beim ${box.zug}. Zug von „${esc(bn)}“ bekommst du eine Box und suchst dir <b>eine von ${n} SP-Karten</b> aus.`, `On pull ${box.zug} of “${esc(bn)}” you get a box and choose <b>one of ${n} SP cards</b>.`) : T(`Bei „${esc(bn)}“ suchst du dir <b>eine von ${n} SP-Karten</b> aus.`, `In “${esc(bn)}” you choose <b>one of ${n} SP cards</b>.`)) + ` <span class="pill now">${d <= 1 ? T('endet heute', 'ends today') : T(`noch ${d} Tage`, `${d} days left`)}</span>` + (box ? ' ' + T('Laut Spieltabellen legst du dich schon vor dem ersten Zug auf eine davon fest. Genau die kommt dann spätestens bei Pity 140, die Box gibt es zusätzlich.', 'By the game tables you also choose one of them before your first pull. That one then comes at pity 140 at the latest, and the box is on top.') : ''); }
    else if (B.name) h += T(`Das nächste Auswahl-Banner „${esc(bn)}“ startet am ${A.fmtDate(B.start)}. Dann suchst du dir <b>eine von ${n} SP-Karten</b> aus.`, `The next select banner “${esc(bn)}” starts on ${A.fmtDate(B.start)}. You then choose <b>one of ${n} SP cards</b>.`) + ` <span class="pill soon">${A.inDays(tage(B.start))}</span>`;
    else h += T('Gerade läuft kein Auswahl-Banner. Für das nächste siehst du hier schon, welche SP-Karte dir am meisten bringt.', 'There is no select banner right now. For the next one you can already see which SP card helps you most.');
    h += '</p></header>' + U.html;
    if (S.offen) h += `<div class="box hi need"><p>${T('<b>Noch ohne deine Karten gerechnet.</b> Tippe an, welche SP du hast. Dann passt die Antwort zu deinem Konto.', '<b>Not using your cards yet.</b> Tap the SPs you have. Then the answer fits your account.')}</p><div class="row"><button type="button" class="btn pri" data-pkgo>☝️ ${T('Meine SP antippen', 'Tap my SPs')}</button><button type="button" class="btn" data-pkno>${T('Ich habe noch keine SP', 'I have no SP yet')}</button></div></div>`;

    // ---- 2. Zwei Antworten: Club Contest und Peak
    // Ein Satz zu einer Karte: was sie heute bringt und was im vollen Team
    const satz = (m, r) => {
      const e = einheit(m), H = r.heute >= K.MIN, V = r.voll >= K.MIN;
      if (r.neu) return S.offen ? T(`In einem kleinen Konto ${H ? wert(m, r.heute) : 'wenig'}, in einem vollen Team ${V ? wert(m, r.voll) : 'nichts mehr'}${e}.`, `In a small account ${H ? wert(m, r.heute) : 'little'}, in a full team ${V ? wert(m, r.voll) : 'nothing more'}${e}.`)
        : H && V ? T(`Bringt dir heute ${wert(m, r.heute)}, in einem vollen Team ${wert(m, r.voll)}${e}.`, `Gives you ${wert(m, r.heute)} today, ${wert(m, r.voll)}${e} in a full team.`)
          : V ? T(`Bringt dir heute noch wenig, in einem vollen Team aber ${wert(m, r.voll)}${e}.`, `Gives you little today, but ${wert(m, r.voll)}${e} in a full team.`)
            : T(`Bringt dir heute ${wert(m, r.heute)}${e}. In einem vollen Team ersetzen ihn bessere Karten.`, `Gives you ${wert(m, r.heute)}${e} today. In a full team, better cards replace him.`);
      const f = r.halb ? 2 : 1;
      return r.halb ? T(`Du hast ihn auf R${r.von}. Deine Kopie ist die halbe Stufe zu R${r.auf}, danach fehlt noch 1 Kopie. Beide zusammen: ${wert(m, r.voll * f)}${e} in einem vollen Team.`, `You have him at R${r.von}. Your copy is half the step to R${r.auf}, then 1 more copy is missing. Both together: ${wert(m, r.voll * f)}${e} in a full team.`)
        : T(`Deine Kopie macht R${r.auf} voll: heute ${H ? wert(m, r.heute) : 'wenig'}, in einem vollen Team ${wert(m, r.voll)}${e}.`, `Your copy completes R${r.auf}: ${H ? wert(m, r.heute) : 'little'} today, ${wert(m, r.voll)}${e} in a full team.`);
    };
    const grund = (m, r) => { const [a, b] = Z[m](r.id), p = m === 'cc' && r.neu && D.steps && D.steps.cc.gl[r.id]; return T(`Steht in ${a} von ${b} gemessenen Bestteams.`, `In ${a} of ${b} measured best teams.`) + (p && a > b / 4 ? ' ' + T(`Schon mit 1 Kopie schafft ein volles Team ${A.pc(Math.round(p[0]))} seines Bestwerts.`, `With just 1 copy a full team already reaches ${A.pc(Math.round(p[0]))} of its best.`) : '') + (r.braucht ? ' ' + T(`<b class="warn">Wirkt erst richtig neben ${esc(name(r.braucht[0]))} ab R${r.braucht[1]} (${2 * r.braucht[1] - 1} Kopien).</b>`, `<b class="warn">Only really works next to ${esc(name(r.braucht[0]))} from R${r.braucht[1]} (${2 * r.braucht[1] - 1} copies).</b>`) : ''); };
    const kurz = (m, r) => {
      if (!r.neu && r.halb) return T(`halbe Stufe zu R${r.auf}`, `half a step to R${r.auf}`);
      const w = (t, v) => `<span class="pk-nb">${t} ${v < K.MIN ? '≈ 0' : '≈ +' + num(v) + (m === 'cc' ? (de ? ' %' : '%') : '')}</span>`;
      return w(S.offen ? T('kleines Konto', 'small account') : T('heute', 'today'), r.heute) + ' · ' + w(T('volles Team', 'full team'), r.voll) + (r.braucht ? ` · <span class="pk-nb">${T('braucht', 'needs')} ${esc(name(r.braucht[0]))} R${r.braucht[1]}</span>` : '');
    };
    const kopf = (id, k) => `<span class="${k} r-${esc(card(id)[1])}"><img src="${head(id)}" alt=""></span>`;
    const antwort = (m, ttl) => {
      const L = R[m], a = L[0], x = L.slice(1, 3).filter(r => r.s > 0);
      if (!a || !a.s) return `<section class="box pk-box"><div class="pk-mode">${ttl}</div><p>${T('Hier bringt dir keine SP mehr etwas Messbares. Nimm die Karte für die andere Spielart.', 'No SP gives you anything measurable here anymore. Take the card for the other mode.')}</p></section>`;
      return `<section class="box hi pk-box"><div class="pk-mode">${ttl}</div>
        <div class="pk-win">${kopf(a.id, 'pk-face')}<div><b class="pk-name">${esc(name(a.id))}</b><p>${satz(m, a)}</p></div></div>
        <p class="small muted">${grund(m, a)}${K.fastGleich(m, a, L[1]) ? ' ' + T(`<b class="warn">Fast gleich gut: ${esc(name(L[1].id))}.</b>`, `<b class="warn">Almost as good: ${esc(name(L[1].id))}.</b>`) : ''}</p>
        ${x.length ? `<ol class="pk-next">${x.map((r, i) => `<li>${kopf(r.id, 'pk-mini')}<span><b>${i + 2}. ${esc(name(r.id))}</b><small class="muted">${kurz(m, r)}</small></span></li>`).join('')}</ol>` : ''}</section>`;
    };
    h += `<div class="pk-top">${antwort('cc', '🏐 Club Contest')}${antwort('pk', '⛰️ Peak')}</div>`;
    const c1 = R.cc[0], p1 = R.pk[0], b1 = R.beide[0], platz = (m, id) => { const i = R[m].findIndex(r => r.id === id), t = m === 'cc' ? T('im Club Contest', 'in Club Contest') : T('in Peak', 'in Peak'); return !R[m][i].s ? T(`${t} kein Gewinn`, `no gain ${t}`) : T(`Platz ${i + 1} ${t}`, `no. ${i + 1} ${t}`); };
    if (b1 && b1.s) h += `<p class="pk-both">${T('Du spielst beides?', 'Playing both?')} → <b>${esc(name(b1.id))}</b>${c1.id === p1.id && c1.id === b1.id ? T(', in beiden vorn.', ', first in both.') : ` (${platz('cc', b1.id)}, ${platz('pk', b1.id)})`}</p>`;

    // ---- 3. Der Pool als Bild, wie die Wunschliste im Spiel
    const kopien = (id, k) => Array.from({ length: 11 }, (x, i) => i + 1).map(i => `<option value="${i}"${i === k ? ' selected' : ''}>${i} ${i === 1 ? T('Kopie', 'copy') : T('Kopien', 'copies')} · ${i === 11 ? T('alles voll', 'all maxed') : 'R' + K.stufe(K.summe(i))}</option>`).join('');
    // An den Kopien dieser Karte hängt eine andere (Hirugami an Korai R4): gleich nach dem Antippen fragen, direkt unter der Karte
    const haengt = Object.values(D.pick.cc.paar || {}).filter(z => z.ab).map(z => z.mit), frage = id => haengt.includes(id) && S.wieviel.has(id) ? `<label class="pk-frage"><span>${T(`<b>Wie viele Kopien von ${esc(name(id))} hast du?</b> Davon hängt die Antwort im Club Contest ab.`, `<b>How many copies of ${esc(name(id))} do you have?</b> The Club Contest answer depends on it.`)}</span><select data-pkc="${id}"><option value="">${T('Kopien wählen', 'Choose copies')}</option>${kopien(id)}</select></label>` : '';
    const marke = id => { const c = c1.id === id && c1.s, p = p1.id === id && p1.s; return c && p ? 'CC + Peak' : c ? 'CC' : p ? 'Peak' : ''; };
    h += `<section class="pk-pool" id="pk-pool"><h2>${T('Tippe deine SP an', 'Tap the SPs you have')} <span class="pill">${T(`${hat} von ${n}`, `${hat} of ${n}`)}</span></h2>
      <p class="small muted">${T('Antippen heißt: habe ich. Die Antwort rechnet sofort neu.', 'Tap means: I have it. The answer updates right away.')}</p>
      <div class="pk-live" aria-live="polite"><span>CC → <b>${c1.s ? esc(name(c1.id)) : '–'}</b></span><span>Peak → <b>${p1.s ? esc(name(p1.id)) : '–'}</b></span></div>
      <div class="pk-grid">${B.ids.map(id => { const da = S.sk.has(id), t = S.sk.get(id), m = marke(id); return `<button type="button" class="pk-card${m ? ' win' : ''} r-${esc(card(id)[1])}" data-pk="${id}" aria-pressed="${da}" title="${esc(name(id))}">${m ? `<span class="pk-tag">${m}</span>` : ''}<span class="f"><img src="${head(id)}" alt="" loading="lazy">${da ? `<i>${t >= K.VOLL ? 'max' : 'R' + K.stufe(t)}</i>` : ''}</span><span class="nm">${esc(name(id))}</span></button>${frage(id)}`; }).join('')}</div>`;
    // Kopien nur für Karten, bei denen eine Resonanz-Stufe messbar etwas ändert
    const mehr = B.ids.filter(id => S.sk.has(id) && (D.pick.cc.alt[id] != null || D.pick.pk.alt[id]));
    if (mehr.length) h += `<details class="more" data-pkd="kop"><summary>${T('Du hast eine davon öfter? Kopien eintragen', 'Have one of them more than once? Enter copies')}</summary><p class="small muted">${T('Nur diese Karten: Bei den anderen ändert die Resonanz hier nichts.', 'Only these cards: for the others resonance changes nothing here.')}</p><div class="pk-kop">${mehr.map(id => `<label>${kopf(id, 'pk-mini')}<span>${esc(name(id))}</span><select data-pkc="${id}">${kopien(id, K.kopien(S.sk.get(id)))}</select></label>`).join('')}</div></details>`;
    h += '</section>';

    // ---- 4. Warum?
    const Q = D.pick, reihe = new Map(R.beide.map((r, i) => [r.id, i])), tab = B.ids.map(id => ({ id, c: R.cc.find(r => r.id === id), p: R.pk.find(r => r.id === id) })).sort((a, b) => reihe.get(a.id) - reihe.get(b.id));
    const leer = r => r.heute < K.MIN && r.voll < K.MIN, ohne = B.ids.filter(id => tab.find(q => q.id === id).c.ungemessen), rest = B.ids.filter(id => { const x = tab.find(q => q.id === id); return leer(x.c) && leer(x.p) && !ohne.includes(id); });
    const liste = (ids, t) => ids.length ? `<p>${t}</p><div class="pk-rest">${ids.map(id => `<span>${kopf(id, 'pk-mini')}${esc(name(id))}</span>`).join('')}</div>` : '';
    const zelle = (r, e) => leer(r) ? '–' : `${num(r.heute)}${e} / ${num(r.voll)}${e}`;
    // Karten, die mit einer Kopie schwächer sind als ihr Ersatz (Korai Hoshiumi, Winter Sports): ab welcher Stufe lohnen sie sich?
    const erst = B.ids.map(id => { const p = D.steps && D.steps.cc.gl[id], a = Q.cc.alt[id], r = p && a != null && p[0] < a ? [2, 3, 4, 5, 6].find(r => K.am(p, r) > a * 1.05) : 0; return r ? [id, r] : null; }).filter(Boolean);
    // Karten, die an einer zweiten hängen: zwei Zuspieler, die sich ersetzen, und Hirugami neben Korai (Grund aus den Skill-Texten: Korai R4, Hirugami S1)
    const Y = Q.cc.paar || {}, paare = B.ids.filter(id => Y[id]).map(id => { const z = Y[id], a = esc(name(id)), b = esc(name(z.mit)); return z.ab ? T(`<li><b>${a}</b> wirkt im Club Contest erst richtig neben ${b} ab R${z.ab}: Dann zählt der Block von ${b} als Ultimate, und ${a} verkürzt ihm die Abklingzeit.</li>`, `<li><b>${a}</b> only really works in Club Contest next to ${b} from R${z.ab}: then the block of ${b} counts as an Ultimate, and ${a} shortens its cooldown.</li>`) : id < z.mit ? T(`<li><b>${a}</b> und <b>${b}</b> sind beide Zuspieler. Hast du einen davon, bringt der andere viel weniger.</li>`, `<li><b>${a}</b> and <b>${b}</b> are both setters. If you have one of them, the other one adds much less.</li>`) : ''; }).join('');
    h += `<details class="more pk-why" data-pkd="warum"><summary>${T('Warum? So ist gerechnet', 'Why? How this is calculated')}</summary><ul>
      <li>${T('<b>Eine Kopie:</b> Eine neue Karte steht auf R1. Hast du sie schon, bekommt sie +1 Skill-Stufe. Zwei Kopien sind eine Resonanz-Stufe, 7 Kopien sind R4.', '<b>One copy:</b> a new card is at R1. If you already have it, it gets +1 skill level. Two copies are one resonance step, 7 copies are R4.')}</li>
      <li>${T(`<b>Heute:</b> Im Simulator haben wir Beispiel-Konten mit 0, 6, 16 und 27 SP gebaut (Peak: 0 und 6) und die Karten mit einer Kopie dazugegeben. Dein Konto (${R.k} ${R.k === 1 ? 'SP-Kopie' : 'SP-Kopien'}) schätzen wir daraus. Deshalb steht überall ≈, und Unterschiede unter 5 % (CC) oder 3 Punkten (Peak) zählen als gleich.`, `<b>Today:</b> in the simulator we built sample accounts with 0, 6, 16 and 27 SPs (Peak: 0 and 6) and added the cards with one copy. Your account (${R.k} SP ${R.k === 1 ? 'copy' : 'copies'}) is estimated from them. That is why you see ≈ everywhere, and differences below 5% (CC) or 3 points (Peak) count as equal.`)}</li>
      <li>${T('<b>Volles Team:</b> die Karte mit einer Kopie in ihrem eigenen Bestteam, alle anderen voll ausgebaut, verglichen mit dem besten Ersatz.', '<b>Full team:</b> the card with one copy in its own best team, everyone else maxed, compared with the best replacement.')}</li>
      <li>${T('<b>Reihenfolge:</b> das Mittel aus heute und später (bis du rund dreimal so viele SP-Kopien hast), denn die Karte bleibt dir. Eine Karte, die erst mit einer anderen richtig wirkt, steht nur vorn, wenn dir sonst keine mehr etwas bringt. Für beides zusammen zählt 1 % im Club Contest so viel wie 1 Punkt in Peak.', '<b>Order:</b> the average of today and later (until you have about three times as many SP copies), because the card stays with you. A card that only really works together with another one is first only if no other card helps you anymore. For both together, 1% in Club Contest counts as much as 1 point in Peak.')}</li>
      ${paare}${erst.map(([id, r]) => `<li>${T(`<b>${esc(name(id))}</b> lohnt sich im Club Contest erst ab R${r} (${2 * r - 1} Kopien). Mit weniger ist der beste Ersatz gleich gut oder stärker.`, `<b>${esc(name(id))}</b> is worth it in Club Contest only from R${r} (${2 * r - 1} copies). With fewer, the best replacement is just as good or stronger.`)}</li>`).join('')}
      <li>${T('UR-, SSR- und SR-Karten: Wir nehmen an, dass du sie hast.', 'UR, SSR and SR cards: we assume you have them.')}</li>${box ? `<li>${T('<b>Stufen des Banners</b> (Züge): ', '<b>Banner steps</b> (pulls): ')}${box.stufen[de ? 0 : 1]}.</li>` : ''}</ul>
      <div class="pk-tab"><table class="lb"><thead><tr><th>${T('Karte', 'Card')}</th><th>CC<br>${T('heute / voll', 'today / full')}</th><th>Peak<br>${T('heute / voll', 'today / full')}</th></tr></thead><tbody>${tab.filter(x => !rest.includes(x.id) && !ohne.includes(x.id)).map(x => `<tr><td><span class="pk-zeile">${kopf(x.id, 'pk-mini')}${esc(name(x.id))}</span></td><td class="n">${zelle(x.c, de ? ' %' : '%')}</td><td class="n">${zelle(x.p, '')}</td></tr>`).join('')}</tbody></table></div>
      ${liste(rest, T('<b>Kein messbarer Gewinn für dich</b> (unter 2):', '<b>No measurable gain for you</b> (below 2):'))}${liste(ohne, T('<b>Noch nicht gemessen:</b>', '<b>Not measured yet:</b>'))}
      <p class="small muted">${T(`CC-Simulator ${esc(Q.ver)}, gemessen am ${A.fmtDate(Q.date)}. Peak in Punkten Siegquote, Mittel aus Angriff und Abwehr: heute gegen Teams mit 0 bis 8 SP, volles Team gegen die acht besten.`, `CC simulator ${esc(Q.ver)}, measured on ${A.fmtDate(Q.date)}. Peak in points of win rate, average of attack and defense: today against teams with 0 to 8 SPs, full team against the eight best.`)}</p></details>`;

    // ---- 5. Weiter: Reicht es bis zur Box? Züge und Kosten wie im Pull-Planer (me/sparen.js): zuerst Tickets, bei Zug 10 und 50 kommen welche zurück
    if (box && S.I.warte) A.nachladen();
    else if (box) {
      const X = window.HFHSave, nf = v => Math.round(v).toLocaleString(de ? 'de-DE' : 'en-US'), m = X.purse(D, S.I), dia = m.dia, tix = m.tix, z = X.most(dia, tix), voll = X.draw(box.zug, 0).dia, f = X.draw(box.zug, tix).dia - dia, v = S.I.vom, am = m.at(X.day(B.ende)), f2 = X.draw(box.zug, am.tix).dia - am.dia, gut = t => `<b class="good">${t}</b>`;
      // Reicht es heute nicht, zählt der letzte Tag des Banners: Bis dahin kommen die Einnahmen aus dem Diamanten-Rechner dazu
      const reicht = f <= 0 ? gut(T('Das reicht.', 'That is enough.')) : T(`Bis zum letzten Tag kommen etwa 💎 ${nf(am.dia - dia)} und ${am.tix - tix} SP-Tickets dazu.`, `By the last day about 💎 ${nf(am.dia - dia)} and ${am.tix - tix} SP tickets come in.`) + ' ' + (f2 <= 0 ? gut(T('Dann reicht es.', 'Then it is enough.')) : `<b class="warn">${T(`Dann fehlen noch 💎 ${nf(f2)}.`, `Then you are still 💎 ${nf(f2)} short.`)}</b>`);
      const zurueck = box.zug - voll / X.PULL, kosten = T(`Bis zur Box sind es ${box.zug} Züge. ${zurueck} davon bezahlst du mit den SP-Tickets, die du bei Zug 10 und 50 bekommst.`, `The box takes ${box.zug} pulls. ${zurueck} of them are paid by the SP tickets you get at pulls 10 and 50.`);
      h += `<p class="pk-geld">${kosten} ${S.I.res.diamonds == null ? T(`Ohne eigene Tickets kostet das 💎 ${nf(voll)}, jedes SP-Ticket spart 💎 ${X.PULL}.`, `Without tickets of your own that costs 💎 ${nf(voll)}, every SP ticket saves 💎 ${X.PULL}.`)
        : T(`Mit 💎 ${nf(dia)} und ${tix} SP-Tickets schaffst du heute ${nf(z)} Züge.`, `With 💎 ${nf(dia)} and ${tix} SP tickets you can do ${nf(z)} pulls today.`) + ' ' + reicht + (v.t ? ` <span class="small muted">${T('Stand', 'As of')} ${new Date(+v.t).toLocaleDateString(de ? 'de-DE' : 'en-GB')}${v.hoch ? T(', seitdem hochgerechnet', ', projected since then') : ''}</span>` : '')}</p>`;
    }
    h += `<div class="row pk-weiter"><button type="button" class="btn${S.offen ? '' : ' pri'}" data-go="#wiki/diamond-calculator">💎 ${box ? T(`Reichen meine Diamanten bis Zug ${box.zug}?`, `Do my diamonds last until pull ${box.zug}?`) : T('Reichen meine Diamanten?', 'Do I have enough diamonds?')}</button><a href="#" data-go="#me/save">${T('Worauf sonst sparen?', 'What else to save for?')}</a></div>`;
    const ver = [D.pick.ver, A.VER.reso]; el.innerHTML = h + A.alt(ver, ver);
    el.querySelectorAll('details[data-pkd]').forEach(d => { if (auf.has(d.dataset.pkd)) d.open = true; });
  }

  // Karte an- oder abwählen: dieselbe Liste wie auf allen Seiten (wiki/lib/besitz.js)
  function tippe(A, id) {
    HFHBesitz.setze([id], !A.ownedSources().alle.has(id));
    if (A.P.cop && A.P.cop[id]) { delete A.P.cop[id]; A.saveP(); }
  }
  // Nach dem Antippen neu zeichnen, ohne dass die Seite unter dem Finger wegrutscht
  function neu(A, sel) {
    const q = () => document.querySelector(sel), vor = q() && q().getBoundingClientRect().top; A.again();
    try { if (parent.HFHFrage) parent.HFHFrage.gleich(); } catch (e) {}   // „Hat dir das geholfen?“ steht über der Liste und gehört dazu, bevor gemessen wird (hub/erfolg.js)
    const n = q();
    if (n) { if (vor != null) window.scrollBy(0, n.getBoundingClientRect().top - vor); n.focus({ preventScroll: true }); }
  }
  function click(A, e) {
    const a = e.target.closest('[data-pkart]'); if (a) { A.P.pickArt = a.dataset.pkart; A.saveP(); A.again(); const n = document.querySelector(`[data-pkart="${a.dataset.pkart}"]`); if (n) n.focus({ preventScroll: true }); return true; }
    if (window.HFHPickMemPage && window.HFHPickMemPage.click(A, e)) return true;
    const k = e.target.closest('[data-pk]'); if (k) { tippe(A, +k.dataset.pk); neu(A, `[data-pk="${+k.dataset.pk}"]`); return true; }
    if (e.target.closest('[data-pkgo]')) { document.getElementById('pk-pool').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); return true; }
    if (e.target.closest('[data-pkno]')) { A.P.spNo = true; A.saveP(); A.again(); return true; }
    if (e.target.closest('[data-pkneu]')) { location.reload(); return true; }
    return false;
  }
  function change(A, e) {
    const s = e.target.closest('[data-pkc]'); if (!s || !s.value) return !!s;
    const id = +s.dataset.pkc, frage = !!s.closest('.pk-frage'); A.P.cop = Object.assign({}, A.P.cop, { [id]: [K.summe(+s.value), A.saveInputs('gl').sk.get(id) || 0] }); A.saveP(); neu(A, frage ? `[data-pk="${id}"]` : `.pk-kop [data-pkc="${id}"]`); return true;
  }
  (window.HFHMEPAGES = window.HFHMEPAGES || []).push({ id: 'pick', nav: ['Welche SP?', 'Which SP?'], render, click, change });
})();
