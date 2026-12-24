/* Fly High Hub – „Dein Geld“ für „Worauf sparen?“, „Für dich“ und „Welche SP?“ (24.12.2026): derselbe Stand wie im Diamanten-Rechner und im Pull-Planer des
   Wikis, in beide Richtungen. Vorher merkte sich die Seite getippte Zahlen nur für sich: Sie galten für immer, auch nach einem neuen Login, und der Rechner
   wusste nichts davon.
   - Solange nirgends etwas eingetragen ist und dem letzten Login keine Diamanten fehlen, genügt er. Die Einnahmen eines aktiven Spielers stehen in
     me/data.js (D.inc). Das sind die Zahlen, die der Rechner ohne eigene Angaben zeigt, und es braucht keine weiteren Dateien.
   - Sonst kommt alles aus dem gespeicherten Stand des Rechners (wiki/lib/diastate.js) mit seinen Zeilen, Events und Prognosen. Den Rechenkern und die Events
     holt lade() erst dann. Die Zeilen gibt es je Server: Wählt jemand hier Japan, zählen seine Einnahmen für Japan, auch wenn der Rechner auf Global steht.
   Gespeichert wird nur, was jemand tippt (wiki/lib/stand.js). Prüfung: tools/me/geld-test.cjs */
window.HFHGeld = (() => {
  'use strict';
  const RK = 'hfh-tools-diamanten-v1', PK = 'hfh-pullplan-v1', KK = 'hfh:konto:res', FILES = ['diacore.js?v=3', 'stand.js', 'diastate.js', 'events.js', 'evpred.js'];
  const lies = k => { try { const o = JSON.parse(localStorage.getItem(k)); return o && typeof o === 'object' && !Array.isArray(o) ? o : null; } catch (e) { return null; } };
  const zahl = v => typeof v === 'number' && v === v, tagVon = t => { const d = new Date(+t); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 12); };   // Mittag des Tages hier: für den Rechner zählt der Tag auf der Uhr des Spielers
  const iso = t => new Date(tagVon(t)).toISOString().slice(0, 10);
  let da = false, kaputt = false, holt = null;
  function lade() {
    return holt = holt || Promise.all(FILES.map(f => new Promise((gut, weg) => { const s = document.createElement('script'); s.src = '../wiki/lib/' + f; s.async = false; s.onload = gut; s.onerror = () => weg(new Error(f)); document.head.appendChild(s); })))
      .then(() => { da = true; kaputt = false; }, e => { holt = null; kaputt = true; console.warn('geld', e); });
  }
  // Stand des Rechners, auf heute gerechnet. Er gehört zu einem Konto: Bis heute zählen die Events der Fassung, die im Rechner steht (S.ev.reg), erst ab heute
  // die auf dieser Seite gewählte
  function stand() {
    const Q = window.HFHDiaState, st = window.HFHStand(Q.KEY, Q.SETS), S = st.open(Q.defaults()), inp = reg => Q.input(S, (window.HFH_EVENTS[reg] || []).concat(window.HFH_EVPRED[reg] || []), undefined, reg);
    st.auto(S, () => { Q.heal(S); Q.heute(S, () => inp(S.ev.reg)); });
    return { Q, st, S, inp };
  }
  /* Was hat der Spieler, und was kommt dazu? {res, at, stock} für HFHSave.plan, dazu vom = {t, spiel, hoch, fehlt}: von wann die Diamanten sind, ob aus einem
     Login, ob seitdem hochgerechnet, fehlt = der Login, in dem sie fehlten. alt = Zahlen, die diese Seite bis zum 24.12.2026 für sich behielt; sie gelten nur, solange es sonst nichts gibt (im Rechner genauso,
     heal in wiki/lib/diastate.js).
     warte = die Dateien fehlen noch, erst lade() */
  function hole(reg, alt) {
    const R = lies(RK), P = lies(PK), K = lies(KK), r = (K && K.res) || {}, t = K ? +K.t || 0 : 0, leer = !R && !P && !K, a = v => v == null || v === '' ? undefined : Math.max(0, +v || 0);
    // Pity: das Getippte, außer ein Login danach kannte sie (auch der davor, wenn dem letzten die Zahl fehlt)
    const lp = zahl(r.pity) ? [r.pity, t] : (K && K.vor && K.vor.pity) || [], pity = P && P.pity != null && zahl(+P.pity) && !(+lp[1] > (+P.kontoT || 0)) ? +P.pity : zahl(lp[0]) ? lp[0] : a(alt && alt.pity);
    if (!R && !P && (!K || !K.vor && zahl(r.diamonds))) {
      const res = leer && alt ? { diamonds: a(alt.dia), spTickets: a(alt.tix), pity } : Object.assign({}, r, zahl(pity) ? { pity } : {});
      return { res, at: t ? tagVon(t) : undefined, vom: { t, spiel: !!t, hoch: !!t && iso(t) < iso(Date.now()) } };
    }
    if (!da) {
      if (!kaputt) return { res: {}, warte: true, vom: {} };
      const S = R || {}, T = S.tix && S.tix.sp, neu = t > (+S.kontoT || 0), hand = S.own || S.kontoT || (!(S.v >= 3) && +S.cur !== 1000);   // ohne die Dateien: die Zahlen, wie sie gespeichert sind
      return { res: Object.assign({}, r, { diamonds: !neu && hand && S.cur != null ? +S.cur || 0 : r.diamonds, spTickets: !neu && T ? +T[0] || 0 : r.spTickets, pity }), kaputt: true, vom: {} };
    }
    const { Q, S, inp } = stand(), C = window.HFHDiaCore, i = inp(reg), dia = [], sp = []; C.walk(i, i.start + 400, (d, s) => { dia.push(s.dia); sp.push(s.sp); });
    const von = S.rolled ? S.rolled.from : S.startDate, basis = S.rolled ? +S.rolled.old : Q.num(S.cur), L = zahl(r.diamonds) ? [r.diamonds, t] : (K && K.vor && K.vor.diamonds) || [];
    return { res: Object.assign({}, r, { diamonds: Q.num(S.cur), spTickets: Math.max(0, i.have.sp), pity }), stock: { start: i.start, dia, sp },
      vom: { t: Date.parse(von + 'T12:00'), spiel: !!t && zahl(L[0]) && basis === Q.num(L[0]) && von === iso(L[1]), hoch: !!S.rolled, hand: !Q.leer(S), fehlt: t && !S.own && !zahl(L[0]) ? t : 0 } };
  }
  // Getippt: dia, tix oder pity. Zahlen, die bisher nur diese Seite kannte (alt), stehen dann schon im Stand und werden mit gesichert: Die Seite vergisst sie danach
  const setze = (feld, wert, alt) => lade().then(() => {
    if (!da) return false;
    const { Q, S, st } = stand(), pt = window.HFHStand(Q.PKEY, Q.PSETS), P = pt.open({ v: 2 }), um = ['dia', 'tix', 'pity'].some(k => alt && alt[k] != null && alt[k] !== '');
    pt.auto(P, () => Q.pity(P));
    if (feld === 'dia') { S.cur = Q.num(wert); S.rolled = null; }
    if (feld === 'tix') S.tix.sp = [Q.cnt(wert), Q.firstDay(S)];
    if (feld !== 'pity' || um) { S.own = 1; st.save(S); }
    if (feld === 'pity') P.pity = Math.min(139, Q.cnt(wert));
    if (feld === 'pity' || um) pt.save(P, um);
    return true;
  });
  if (lies(RK) || lies(PK)) lade();
  return { hole, setze, lade };
})();
