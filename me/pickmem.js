// Fly High Hub – "Welche Memory soll ich nehmen?" (#me/pick/memory, 01.01.2027): dieselbe Seite wie "Welche SP?", für das Auswahl-Banner der Memorys.
// Oben der Rechenkern ohne Browser (window.HFHPickMem, module.exports für die Tests), darunter der Seitenteil, den me/pick.js aufruft.
//
// Gemessen wird nichts neu: pot/mem-data.js (tools/pot/mem/) sagt je Karte, wie viel jede Memory auf ihr bringt (bei Tier 1 und Tier 5, Abstand zur besten
// und zu "ohne Memory"). "Ohne Memory" ist der gemeinsame Nullpunkt: Gewinn einer Memory = ihr Wert minus der Wert der besten Memory, die man schon hat.
// Je Karte stehen nur die besten acht je Stufe da. Fehlt eine Memory in dieser Liste, zählt sie hier als "bringt nichts" und nicht als erfundene Zahl.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.HFHPickMem = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';
  // Unter MIN ist es Messrauschen, Unterschiede unter NAH gelten als gleich gut. cc in % Score, pk in Punkten Siegquote
  const MIN = { cc: 1, pk: 0.2 }, NAH = { cc: 1.5, pk: 0.15 }, MODUS = { cc: 'c', pk: 'p' };

  // Das Auswahl-Banner: das laufende, sonst das nächste, sonst keins (dann der Pool des letzten)
  function banner(M, now) {
    const t = new Date(now || Date.now()).toISOString().slice(0, 16), L = (M.gl || []).filter(x => x.sel).sort((a, b) => a.s < b.s ? -1 : 1);
    const b = L.find(x => x.e >= t) || null, x = b || L[L.length - 1];
    return { live: !!b && b.s <= t, start: b && b.s, ende: b && b.e, ids: x ? x.m.slice() : [] };
  }
  // Wert einer Memory auf einer Karte über "ohne Memory", bei einer Stufe 1 bis 5. null = steht nicht unter den besten acht
  function wert(o, mid, tier) {
    const g = (liste, ohne) => { const e = (o[liste] || []).find(x => x[0] === mid); return e && o[ohne] ? { v: Math.max(0, e[1] - o[ohne][0]), se: Math.hypot(e[2] || 0, o[ohne][1] || 0) } : null; };
    const a = g('t1', 'n1'), b = g('t5', 'n5');
    if (tier >= 5) return b; if (tier <= 1) return a;
    return a || b ? { v: (a ? a.v : 0) + ((b ? b.v : 0) - (a ? a.v : 0)) * (tier - 1) / 4, se: Math.max(a ? a.se : 0, b ? b.se : 0) } : null;
  }
  // Was bringt die Memory auf dieser Karte, verglichen mit dem, was man hat? eins = eine Kopie mehr (neu: Tier 1, sonst eine Stufe höher), voll = auf Tier 5
  function auf(o, mid, hab, m) {
    const t = +hab[mid] || 0; if (t >= 5) return { eins: 0, voll: 0 };
    let da = 0; for (const id in hab) if (+hab[id]) { const w = wert(o, +id, +hab[id]); if (w && w.v > da) da = w.v; }
    const gewinn = w => { if (!w) return 0; const d = w.v - da; return d >= Math.max(MIN[m], 2 * w.se) ? d : 0; };
    return { eins: gewinn(wert(o, mid, t + 1)), voll: gewinn(wert(o, mid, 5)) };
  }
  // Rangliste je Spielart: je Memory die Karte, auf der sie am meisten bringt (eine Kopie trägt nur einer), dazu die nächsten zwei.
  // P = POT_MEM, karten = Karten, die mitspielen, hab = {Memory: Tier}. Reihenfolge: Mittel aus eine Kopie und voll
  function rate(P, o) {
    const out = {};
    for (const m of ['cc', 'pk']) {
      const liste = o.pool.map(mid => {
        const L = o.karten.map(id => { const d = (P[MODUS[m]] || {})[id]; if (!d) return null; const g = auf(d, mid, o.hab, m); return g.eins || g.voll ? { id, eins: g.eins, voll: g.voll, s: (g.eins + g.voll) / 2 } : null; }).filter(Boolean).sort((a, b) => b.s - a.s);
        const a = L[0];
        return { mid, auf: a ? a.id : 0, eins: a ? a.eins : 0, voll: a ? a.voll : 0, s: a ? a.s : 0, mehr: L.slice(1, 3), hab: +o.hab[mid] || 0 };
      }).sort((a, b) => b.s - a.s);
      const beste = k => liste.reduce((x, y) => y[k] > (x ? x[k] : 0) ? y : x, null);
      out[m] = { liste, eins: beste('eins'), voll: beste('voll') };
    }
    return out;
  }
  const fastGleich = (m, a, b) => !!a && !!b && b.s > 0 && a.s - b.s < NAH[m];
  // Welche Karten spielen mit? Eigene SP und UR. Auf einer Position, auf der man keine hat, die SSR (die nehmen wir als vorhanden an).
  // Weiß man nichts über das Konto, alle SP und UR aus Global
  function karten(D, O, offen) {
    const global = new Set(((D.cc && D.cc.gl) || []).map(x => x[0])), oben = Object.keys(D.cards).map(Number).filter(id => global.has(id) && /^(SP|UR)$/.test(D.cards[id][1]));
    if (offen) return oben;
    const meine = oben.filter(id => O.has(id)), da = new Set(meine.map(id => D.cards[id][2]));
    return meine.concat(Object.keys(D.cards).map(Number).filter(id => global.has(id) && D.cards[id][1] === 'SSR' && !da.has(D.cards[id][2])));
  }
  return { MIN, NAH, banner, wert, auf, rate, fastGleich, karten };
});

// ---------------------------------------------------------------- Seite (nur im Browser), aufgerufen von me/pick.js
if (typeof window !== 'undefined' && typeof document !== 'undefined') (function () {
  'use strict';
  const K = window.HFHPickMem;
  let laden = null;
  const skript = src => new Promise((ok, nein) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); nein(new Error(src)); }; document.head.appendChild(s); });
  function daten() {
    return window.POT_MEM && window.HFH_MEMB ? null : laden || (laden = Promise.all([window.POT_MEM || skript('../pot/mem-data.js?v=4'), window.HFH_MEMB || skript('../wiki/lib/membanner.js?v=1')]).finally(() => { laden = null; }));
  }
  // Memorys, die man hat: aus "Mein Account" (Spiel-Login oder Inventar im CC-Simulator), darüber, was man hier angetippt hat (0 = habe ich nicht)
  function habe(A) {
    const own = (window.HFHBesitz.konto().own || {}).mems || {}, hier = A.P.mem || {}, out = {};
    for (const id in own) if (+own[id]) out[id] = +own[id];
    for (const id in hier) { if (hier[id]) out[id] = hier[id]; else delete out[id]; }
    return out;
  }

  function render(A, el, umschalter) {
    const { D, T, esc, name, card, head } = A, de = A.de, titel = `<h1>${T('Welche Memory soll ich nehmen?', 'Which memory should I pick?')}</h1>`;
    const p = daten();
    if (p) {
      el.innerHTML = `<header class="hero">${titel}</header>${umschalter}<div class="box"><p class="muted">${T('Messdaten werden geladen …', 'Loading the measured data …')}</p></div>`;
      p.then(() => { if (A.cur === 'pick') A.again(); }, () => { el.innerHTML = `<header class="hero">${titel}</header>${umschalter}<div class="box need"><p>${T('Die Messdaten konnten nicht geladen werden.', 'The measured data could not be loaded.')}</p><button type="button" class="btn pri" data-pkneu>${T('Neu laden', 'Reload')}</button></div>`; });
      return;
    }
    const P = window.POT_MEM, M = window.HFH_MEMB, B = K.banner(M), I = A.saveInputs('gl'), O = I.O, hab = habe(A);
    const karteVon = new Map(); for (const c in M.of) for (const m of M.of[c]) karteVon.set(m, +c);
    const reihe = new Map(((D.rel && D.rel.order) || []).map((id, i) => [id, i])), platz = m => reihe.has(karteVon.get(m)) ? reihe.get(karteVon.get(m)) : 999;
    const pool = B.ids.filter(m => P.m[m]).sort((a, b) => platz(a) - platz(b) || a - b), n = B.ids.length;
    const offen = !A.P.spNo && ![...O].some(id => D.cards[id] && /^(SP|UR)$/.test(D.cards[id][1])), karten = K.karten(D, O, offen), R = K.rate(P, { pool, karten, hab });
    // Name: die Karte, zu der die Memory gehört, darunter ihr Titel aus dem Spiel
    const mname = m => karteVon.has(m) && D.cards[karteVon.get(m)] ? name(karteVon.get(m)) : P.m[m][1], mtitel = m => P.m[m][0];
    const bild = (m, k) => `<span class="${k}"><img src="/wiki/img/mem/${m}.webp" alt="" loading="lazy" onerror="this.remove()"></span>`;
    const num = v => A.num(v, v < 10 ? 1 : 0), plus = (m, v) => v ? `<b class="good">+${num(v)}${m === 'cc' ? (de ? ' %' : '%') : ''}</b>` : T('<b>≈ 0</b>', '<b>≈ 0</b>');
    const einheit = m => m === 'cc' ? T('Score', 'score') : T('Punkte Siegquote', 'points win rate');

    let h = `<header class="hero">${titel}<p>`;
    if (B.live) { const d = A.days(B.ende); h += T(`Das laufende Memory-Auswahlbanner hat <b>${n} Memorys</b> zur Wahl.`, `The running select memory banner has <b>${n} memories</b> to choose from.`) + ` <span class="pill now">${d <= 1 ? T('endet heute', 'ends today') : T(`noch ${d} Tage`, `${d} days left`)}</span>`; }
    else if (B.start) h += T(`Das nächste Memory-Auswahlbanner startet am ${A.fmtDate(B.start)} und hat <b>${n} Memorys</b> zur Wahl.`, `The next select memory banner starts on ${A.fmtDate(B.start)} with <b>${n} memories</b> to choose from.`);
    else h += T(`Gerade ist kein Memory-Auswahlbanner angekündigt. Gerechnet wird mit den ${n} Memorys des letzten.`, `No select memory banner is announced right now. This uses the ${n} memories of the last one.`);
    h += `</p></header>${umschalter}`;
    if (offen) h += `<div class="box hi need"><p>${T('<b>Noch ohne deine Karten gerechnet:</b> Das ist die beste Wahl, wenn du die passende Karte hast. Tippe auf „SP-Karte“ deine Spieler an, dann passt die Antwort zu deinem Konto.', '<b>Not using your cards yet:</b> this is the best choice if you have the matching player. Tap your players under “SP card”, then the answer fits your account.')}</p></div>`;

    const antwort = (m, ttl) => {
      const Q = R[m], L = Q.liste, a = L[0];
      if (!a || !a.s) return `<section class="box pk-box"><div class="pk-mode">${ttl}</div><p>${m === 'pk' ? T('In Peak ändert keine Memory aus dieser Auswahl für deine Spieler messbar etwas. Nimm die Antwort für Club Contest.', 'In Peak no memory from this pool changes anything measurable for your players. Take the Club Contest answer.') : T('Keine Memory aus dieser Auswahl bringt deinen Spielern messbar mehr als das, was du hast.', 'No memory from this pool gives your players measurably more than what you have.')}</p></section>`;
      const satz = x => T(`Auf <b>${esc(name(x.auf))}</b>: ${plus(m, x.eins)} ${x.hab ? `mit einer weiteren Kopie (du hast Tier ${x.hab})` : 'mit einer Kopie (Tier 1)'}, ${plus(m, x.voll)} auf Tier 5 (${einheit(m)}).`, `On <b>${esc(name(x.auf))}</b>: ${plus(m, x.eins)} ${x.hab ? `with one more copy (you have Tier ${x.hab})` : 'with one copy (Tier 1)'}, ${plus(m, x.voll)} at Tier 5 (${einheit(m)}).`);
      const andere = (k, t) => { const b = Q[k]; return b && b.mid !== a.mid && b[k] > a[k] + K.NAH[m] ? `<p class="small">${t} <b>${esc(mname(b.mid))}</b> (${plus(m, b[k])}).</p>` : ''; };
      const rest = L.slice(1, 4).filter(x => x.s > 0);
      return `<section class="box hi pk-box"><div class="pk-mode">${ttl}</div>
        <div class="pk-win">${bild(a.mid, 'pm-big')}<div><b class="pk-name">${esc(mname(a.mid))}</b><p class="small muted">${esc(mtitel(a.mid))}</p><p>${satz(a)}</p></div></div>
        ${andere('eins', T('Nur eine Kopie? Dann ist besser:', 'Only one copy? Then better:'))}${andere('voll', T('Baust du sie auf Tier 5 aus, ist besser:', 'If you take it to Tier 5, better:'))}
        ${K.fastGleich(m, a, L[1]) ? `<p class="small"><b class="warn">${T('Fast gleich gut', 'Almost as good')}: ${esc(mname(L[1].mid))}.</b></p>` : ''}
        ${m === 'pk' && a.voll < 1 && a.eins < 1 ? `<p class="small muted">${T('In Peak macht die Memory nur sehr wenig aus. Entscheide eher nach Club Contest.', 'In Peak the memory matters very little. Decide by Club Contest.')}</p>` : ''}
        ${rest.length ? `<ol class="pk-next">${rest.map((x, i) => `<li>${bild(x.mid, 'pm-mini')}<span><b>${i + 2}. ${esc(mname(x.mid))}</b><small class="muted">${T('auf', 'on')} ${esc(name(x.auf))}: <span class="pk-nb">Tier 1 ${plus(m, x.eins)}</span> · <span class="pk-nb">Tier 5 ${plus(m, x.voll)}</span></small></span></li>`).join('')}</ol>` : ''}</section>`;
    };
    h += `<div class="pk-top">${antwort('cc', '🏐 Club Contest')}${antwort('pk', '⛰️ Peak')}</div>`;

    const c1 = R.cc.liste[0], p1 = R.pk.liste[0], marke = m => { const c = c1 && c1.s && c1.mid === m, q = p1 && p1.s && p1.mid === m; return c && q ? 'CC + Peak' : c ? 'CC' : q ? 'Peak' : ''; };
    h += `<section class="pk-pool" id="pk-pool"><h2>${T('Welche hast du schon?', 'Which do you have already?')} <span class="pill">${T(`${pool.filter(m => hab[m]).length} von ${n}`, `${pool.filter(m => hab[m]).length} of ${n}`)}</span></h2>
      <p class="small muted">${T('Antippen wechselt: nicht vorhanden → Tier 1 → Tier 5. Aus deinem Spiel-Login ist der Stand schon eingetragen.', 'Each tap switches: not owned → Tier 1 → Tier 5. What your game login knows is already filled in.')}</p>
      <div class="pk-grid">${pool.map(m => { const t = hab[m] || 0, mk = marke(m); return `<button type="button" class="pk-card pm-card${mk ? ' win' : ''}" data-pkmem="${m}" aria-pressed="${!!t}" title="${esc(mname(m) + ' · ' + mtitel(m))}">${mk ? `<span class="pk-tag">${mk}</span>` : ''}<span class="f"><img src="/wiki/img/mem/${m}.webp" alt="" loading="lazy">${t ? `<i>T${t}</i>` : ''}</span><span class="nm">${esc(mname(m))}</span></button>`; }).join('')}</div></section>`;

    const tab = pool.map(m => ({ m, c: R.cc.liste.find(x => x.mid === m), p: R.pk.liste.find(x => x.mid === m) })).sort((a, b) => b.c.s - a.c.s || b.p.s - a.p.s), mit = tab.filter(x => x.c.s || x.p.s);
    const zelle = (m, x) => x.s ? `${num(x.eins)} / ${num(x.voll)}${m === 'cc' ? (de ? ' %' : '%') : ''}<small class="blk muted">${esc(name(x.auf))}</small>` : '–';
    h += `<details class="more pk-why" data-pkd="warum"><summary>${T('Warum? So ist gerechnet', 'Why? How this is calculated')}</summary><ul>
      <li>${T('Jede Memory wurde im Simulator auf jeder Karte ihrer Position getestet, bei Tier 1 und Tier 5.', 'Every memory was tested in the simulator on every card of its position, at Tier 1 and Tier 5.')}</li>
      <li>${T('Gewinn = wie viel sie auf deiner Karte mehr bringt als die beste Memory, die du schon hast. Gezählt wird nur die eine Karte, auf der sie am meisten bringt.', 'Gain = how much more it gives on your card than the best memory you already have. Only the one card it helps most counts.')}</li>
      <li>${offen ? T('Gerechnet mit allen SP- und UR-Karten.', 'Calculated with all SP and UR cards.') : T('Gerechnet mit deinen SP- und UR-Karten. Auf Positionen ohne eine davon mit SSR.', 'Calculated with your SP and UR cards. For positions where you have none, with SSR cards.')}</li>
      <li>${T('Je Karte sind nur die besten acht Memorys gespeichert. Alles darunter zählt als 0. Werte ab +1 % (CC) oder +0,2 Punkten (Peak) zählen, kleinere sind Messrauschen.', 'Only the best eight memories per card are stored. Anything below counts as 0. Values from +1% (CC) or +0.2 points (Peak) count, smaller ones are noise.')}</li>
      <li>${T('Gemessen in vollen Teams. In einem kleinen Konto kann der Gewinn anders ausfallen.', 'Measured in full teams. In a small account the gain can differ.')}</li></ul>
      <div class="pk-tab"><table class="lb"><thead><tr><th>Memory</th><th>CC<br>Tier 1 / 5</th><th>Peak<br>Tier 1 / 5</th></tr></thead><tbody>${mit.map(x => `<tr><td><span class="pk-zeile">${bild(x.m, 'pm-mini')}${esc(mname(x.m))}</span></td><td class="n">${zelle('cc', x.c)}</td><td class="n">${zelle('pk', x.p)}</td></tr>`).join('')}</tbody></table></div>
      ${tab.length > mit.length ? `<p class="small muted">${T('Ohne messbaren Gewinn', 'No measurable gain')}: ${tab.filter(x => !mit.includes(x)).map(x => esc(mname(x.m))).join(', ')}.</p>` : ''}
      <p class="small muted">${T(`CC-Simulator ${esc(P.cc.ver)}, Peak ${esc(P.pk.ver)}, gemessen am ${esc(P.date)}.`, `CC simulator ${esc(P.cc.ver)}, Peak ${esc(P.pk.ver)}, measured on ${esc(P.date)}.`)}</p></details>`;
    h += `<div class="row pk-weiter"><a href="#" data-go="#wiki/memories">${T('Alle Memorys ansehen', 'See all memories')}</a></div>`;
    el.innerHTML = h + A.alt([P.cc.ver], [P.pk.ver]);
  }

  function click(A, e) {
    const k = e.target.closest('[data-pkmem]'); if (!k) return false;
    const id = +k.dataset.pkmem, t = habe(A)[id] || 0;
    A.P.mem = Object.assign({}, A.P.mem, { [id]: !t ? 1 : t < 5 ? 5 : 0 }); A.saveP();
    const vor = k.getBoundingClientRect().top; A.again();
    const n = document.querySelector(`[data-pkmem="${id}"]`); if (n) { window.scrollBy(0, n.getBoundingClientRect().top - vor); n.focus({ preventScroll: true }); }
    return true;
  }
  window.HFHPickMemPage = { render, click };
})();
