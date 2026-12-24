/* Fly High Hub – „Dein Geld“ für „Worauf sparen?“, „Für dich“ und „Welche SP?“ (24.12.2026): derselbe Stand wie im Diamanten-Rechner und im Pull-Planer des
   Wikis, in beide Richtungen. Vorher merkte sich die Seite getippte Zahlen nur für sich: Sie galten für immer, auch nach einem neuen Login, und der Rechner
   wusste nichts davon.
   - Solange nirgends etwas eingetragen ist, genügt der letzte Login aus dem Spiel. Die Einnahmen eines aktiven Spielers stehen in me/data.js (D.inc). Das
     sind die Zahlen, die der Rechner ohne eigene Angaben zeigt, und es braucht keine weiteren Dateien.
   - Sonst kommt alles aus dem gespeicherten Stand des Rechners (wiki/lib/diastate.js) mit seinen Zeilen, Events und Prognosen. Den Rechenkern und die Events
     holt lade() erst dann.
   Gespeichert wird nur, was jemand tippt (wiki/lib/stand.js). Prüfung: tools/me/geld-test.cjs */
window.HFHGeld = (() => {
  'use strict';
  const RK = 'hfh-tools-diamanten-v1', PK = 'hfh-pullplan-v1', KK = 'hfh:konto:res', FILES = ['diacore.js?v=2', 'stand.js', 'diastate.js', 'events.js', 'evpred.js'];
  const lies = k => { try { const o = JSON.parse(localStorage.getItem(k)); return o && typeof o === 'object' && !Array.isArray(o) ? o : null; } catch (e) { return null; } };
  const zahl = v => typeof v === 'number' && v === v, tagVon = t => { const d = new Date(+t); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 12); };   // Mittag des Tages hier: für den Rechner zählt der Tag auf der Uhr des Spielers
  const iso = t => new Date(tagVon(t)).toISOString().slice(0, 10);
  let da = false, kaputt = false, holt = null;
  function lade() {
    return holt = holt || Promise.all(FILES.map(f => new Promise((gut, weg) => { const s = document.createElement('script'); s.src = '../wiki/lib/' + f; s.async = false; s.onload = gut; s.onerror = () => weg(new Error(f)); document.head.appendChild(s); })))
      .then(() => { da = true; kaputt = false; }, e => { holt = null; kaputt = true; console.warn('geld', e); });
  }
  // Stand des Rechners, auf heute gerechnet. dia 0 statt der 1.000 aus dem Rechner: Wer hier zuerst Tickets einträgt, hat keine 1.000 Diamanten geschenkt
  // bekommen. Der Stand gehört zu einem Konto: Bis heute zählen die Events der Fassung, die im Rechner steht (S.ev.reg), erst ab heute die auf dieser Seite gewählte
  function stand() {
    const Q = window.HFHDiaState, st = window.HFHStand(Q.KEY, Q.SETS), S = st.open(Object.assign(Q.defaults(), { cur: 0 })), inp = reg => Q.input(S, (window.HFH_EVENTS[reg] || []).concat(window.HFH_EVPRED[reg] || []));
    st.auto(S, () => { Q.heal(S); Q.heute(S, () => inp(S.ev.reg)); });
    return { Q, st, S, inp };
  }
  /* Was hat der Spieler, und was kommt dazu? {res, at, stock} für HFHSave.plan, dazu vom = {t, spiel, hoch}: von wann die Diamanten sind, ob aus einem Login, ob
     seitdem hochgerechnet. alt = Zahlen, die diese Seite bis zum 24.12.2026 für sich behielt; sie gelten nur, solange es sonst nichts gibt.
     warte = die Dateien fehlen noch, erst lade() */
  function hole(reg, alt) {
    const R = lies(RK), P = lies(PK), K = lies(KK), r = (K && K.res) || {}, t = K ? +K.t || 0 : 0, leer = !R && !P && !K, a = v => v == null || v === '' ? undefined : Math.max(0, +v || 0);
    const pity = P && !(t > (+P.kontoT || 0) && zahl(r.pity)) && zahl(+P.pity) && P.pity != null ? +P.pity : r.pity;
    if (!R && !P) {
      const res = leer && alt ? { diamonds: a(alt.dia), spTickets: a(alt.tix), pity: a(alt.pity) } : Object.assign({}, r);
      return { res, at: t ? tagVon(t) : undefined, vom: { t, spiel: !!t, hoch: !!t && iso(t) < iso(Date.now()) } };
    }
    if (!da) {
      if (!kaputt) return { res: {}, warte: true, vom: {} };
      const S = R || {}, T = S.tix && S.tix.sp, neu = t > (+S.kontoT || 0);   // ohne die Dateien: die Zahlen, wie sie gespeichert sind
      return { res: Object.assign({}, r, { diamonds: !neu && S.cur != null ? +S.cur || 0 : r.diamonds, spTickets: !neu && T ? +T[0] || 0 : r.spTickets, pity }), kaputt: true, vom: {} };
    }
    const { Q, S, inp } = stand(), C = window.HFHDiaCore, i = inp(reg), dia = [], sp = []; C.walk(i, i.start + 400, (d, s) => { dia.push(s.dia); sp.push(s.sp); });
    const von = S.rolled ? S.rolled.from : S.startDate, basis = S.rolled ? +S.rolled.old : Q.num(S.cur);
    return { res: Object.assign({}, r, { diamonds: Q.num(S.cur), spTickets: Math.max(0, i.have.sp), pity }), stock: { start: i.start, dia, sp },
      vom: { t: Date.parse(von + 'T12:00'), spiel: !!t && zahl(r.diamonds) && basis === Q.num(r.diamonds) && von === iso(t), hoch: !!S.rolled, hand: true } };
  }
  // Getippt: dia, tix oder pity. Gab es bisher nur die Zahlen aus alt, ziehen sie mit um
  const setze = (feld, wert, alt) => lade().then(() => {
    if (!da) return false;
    const Q = window.HFHDiaState, neu = Object.assign({}, !lies(RK) && !lies(PK) && !lies(KK) ? alt : {}, { [feld]: wert }), gibt = k => neu[k] != null && neu[k] !== '';
    if (gibt('dia') || gibt('tix')) {
      const { S, st } = stand();
      if (gibt('dia')) { S.cur = Q.num(neu.dia); S.rolled = null; }
      if (gibt('tix')) S.tix.sp = [Q.cnt(neu.tix), Q.firstDay(S)];
      st.save(S);
    }
    if (gibt('pity')) { const st = window.HFHStand(Q.PKEY, Q.PSETS), P = st.open({ v: 2 }); st.auto(P, () => Q.pity(P)); P.pity = Math.min(139, Q.cnt(neu.pity)); st.save(P); }
    return true;
  });
  if (lies(RK) || lies(PK)) lade();
  return { hole, setze, lade };
})();
