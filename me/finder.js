// Fly High Hub – „Bestes Team aus deinen Karten“ (24.12.2026): der Kasten oben auf #me/for-you. Die Suche selbst steht in me/finder-kern.js,
// gerechnet wird auf dem Gerät des Spielers in zwei bis vier Workern (me/finder-worker.js). me/app.js ruft HFHMeFinder.zeig() nach jedem Aufbau der Seite.
(function () {
  'use strict';
  const V = '?v=1', KEY = 'hfhme:finder', BOSS = ['receive', 'power', 'quick', 'block'], MATCHES = 5000, HOECHSTENS = 60000;
  const VOLL = 14;   // Summe aller Skill-Stufen, wenn alles voll ist
  let A = null, ort = null, K = null;   // K = {reg, O, sk}: Region, eigene Karten, bekannte Skill-Stufen
  let gegner = null, lauf = null, fehler = '';
  const T = (d, e) => A.T(d, e), esc = s => A.esc(s), name = id => esc(A.name(id));
  const mio = v => A.num(v / 1e6, v < 1e8 ? 1 : 0) + ' ' + T('Mio.', 'M');

  // ---------------------------------------------------------------- Einstellungen und gemerkte Ergebnisse
  const mem = () => { const m = A.ls.get(KEY, null); return m && m.v === 1 ? m : { v: 1 }; };
  const merken = f => { const m = mem(); f(m); A.ls.set(KEY, m); };
  // Wie weit sind die Skills? konto = aus dem eingelesenen Konto, kopie = SP und UR mit einer Kopie, voll = alles voll
  const art = () => { const a = mem().art; return a === 'voll' || a === 'kopie' ? a : K.sk && K.sk.size ? 'konto' : 'kopie'; };
  const typisch = id => { const r = A.card(id)[1]; return r === 'SP' || r === 'UR' ? 4 : r === 'SSR' ? 8 : VOLL; };
  function stand() { const a = art(), o = {}; for (const id of K.O) o[id] = a === 'voll' ? VOLL : a === 'konto' && K.sk.get(id) || typisch(id); return o; }
  const klasse = summe => Math.max(0, Math.min(5, Math.round((summe - 4) / 2)));
  // Passt ein altes Ergebnis noch zu den Karten von heute?
  const zeichen = s => { let h = 5381; for (const id of Object.keys(s).sort((a, b) => a - b)) h = Math.imul(h, 33) ^ (+id * 8 + klasse(s[id])); return (h >>> 0).toString(36); };
  const woche = () => { const w = K.reg === 'gl' ? A.week() : null; return w && BOSS.find(b => b[0] === w.opp) ? { b: BOSS.find(b => b[0] === w.opp), schule: w.school } : null; };
  const wahl = () => gegner || (woche() || { b: 'receive' }).b;
  const Gross = b => b[0].toUpperCase() + b.slice(1);

  // ---------------------------------------------------------------- Worker
  // Wie im CC-Simulator: höchstens ein Viertel der Rechenkerne, zwei bis vier. Sonst ruckelt das Spiel, das nebenan läuft
  const anzahl = () => Math.max(2, Math.min(4, Math.floor((navigator.hardwareConcurrency || 2) / 4)));
  function pool(n, daten) {
    const w = [], frei = [], offen = new Map(), reihe = []; let id = 0, tot = null;
    const weiter = () => { while (frei.length && reihe.length) { const k = frei.pop(), j = reihe.shift(); k.job = j.id; k.postMessage(j); } };
    const kaputt = e => { if (tot) return; tot = e; w.forEach(k => k.terminate()); offen.forEach(f => f.nein(e)); offen.clear(); };
    const gib = (t, d, k) => new Promise((ja, nein) => { if (tot) return nein(tot); const j = { id: ++id, t, d }; offen.set(j.id, { ja, nein }); if (k) { k.job = j.id; k.postMessage(j); } else { reihe.push(j); weiter(); } });
    const start = Array.from({ length: n }, () => {
      const k = new Worker('finder-worker.js' + V); w.push(k);
      k.onmessage = e => { const m = e.data, f = offen.get(m.id); offen.delete(m.id); frei.push(k); if (m.fehler) kaputt(new Error(m.fehler)); else if (f) f.ja(m.o); weiter(); };
      k.onerror = e => { if (e.preventDefault) e.preventDefault(); kaputt(new Error(e.message || 'Worker')); };
      return gib('start', daten, k);
    });
    return { bereit: Promise.all(start), gib, ende: () => kaputt(new Error('ende')), n };
  }
  const helfer = p => ({
    klettern: L => Promise.all(L.map(d => p.gib('klettern', d))),
    umfeld: (x, n) => p.gib('umfeld', { x, n }),
    spielen: L => Promise.all(L.map(j => { const t = []; for (let i = 0; i < j.n; i += 8) t.push(p.gib('spielen', { x: j.x, team: j.team, von: j.von + i, n: Math.min(8, j.n - i) })); return Promise.all(t).then(r => r.flat()); }))
  });
  const skript = src => new Promise((ja, nein) => { if (document.querySelector(`script[data-f="${src}"]`)) return ja(); const s = document.createElement('script'); s.src = src + V; s.dataset.f = src; s.onload = ja; s.onerror = () => { s.remove(); nein(new Error(src)); }; document.head.append(s); });
  const laden = () => Promise.all([skript('finder-kern.js'), skript('finder-modell.js')]);

  // ---------------------------------------------------------------- Suche
  const daten = (reg, b, st) => ({ reg, b: BOSS.indexOf(b), karten: A.D.cards, eigene: Object.keys(st).map(Number), stand: st, klasse: Object.fromEntries(Object.keys(st).map(id => [id, klasse(st[id])])) });
  // Platznummern <-> Karten-Nummern: gemerkt wird mit Karten-Nummern, die ändern sich nie
  const inIds = (x, ids) => ({ b: BOSS[x.b], m: ids[x.m], s: x.s.map(i => ids[i]), e: x.e.map(i => ids[i]), r: x.r, li: ids[x.li], lf: x.lf, x: x.x.map(i => ids[i]), g: x.g || 0 });
  const inNr = (x, ix) => ({ b: BOSS.indexOf(x.b), m: ix(x.m), s: x.s.map(ix), e: x.e.map(ix), r: x.r, li: ix(x.li), lf: x.lf, x: x.x.map(ix), g: x.g || 0 });
  async function suchen() {
    if (lauf) return;
    const reg = K.reg, b = wahl(), st = stand(), sig = zeichen(st), l = lauf = { reg, b, anteil: 0, von: Date.now(), x: null, punkte: 0, schluss: false }; fehler = ''; malen();
    let p = null;
    try {
      await laden(); const F = window.HFHFinder, M = window.HFHFinderModell, tab = F.tabelle(A.D.cards, M.ids), O = F.plan(M.ids.length);
      p = l.pool = pool(anzahl(), daten(reg, b, st)); await p.bereit; const h = helfer(p), t0 = Date.now();
      const nr = L => L.map(id => tab.ix.get(id)).filter(i => i != null), lv = new Uint8Array(M.ids.length); M.ids.forEach((id, i) => { lv[i] = st[id] == null ? 5 : klasse(st[id]); });
      const R = await F.rennen({ K: tab, O, W: F.gewichte(M, reg), lv, A: F.kader(tab, nr([...K.O]), nr(M.bank)), b: BOSS.indexOf(b), helfer: h, matches: MATCHES, seed: 7,
        ende: () => l.schluss || Date.now() - t0 > HOECHSTENS * .8,
        melde: f => { l.anteil = Math.max(f.anteil, Math.min(1, (Date.now() - t0) / HOECHSTENS)); l.x = inIds(f.x, M.ids); l.punkte = f.punkte; l.gespielt = f.gespielt; l.teams = f.teams; fortschritt(); } });
      merken(m => { (m[reg] = m[reg] || {})[b[0]] = { sig, art: art(), t: Date.now(), x: inIds(R.x, M.ids), punkte: Math.round(R.punkte), n: R.n, gespielt: R.gespielt, teams: R.teams }; });
    } catch (e) { if (!l.weg) { console.warn('Teamsuche', e); fehler = String(e && e.message || e); } }
    if (p) p.ende();
    if (lauf === l) lauf = null;
    malen();
  }

  // ---------------------------------------------------------------- Anzeige
  // Das Feld wie im Spiel: vorne 4-3-2, hinten 5-6-1. Wird ein Platz gewechselt, steht der Neue direkt darunter
  function feld(x, klein) {
    const platz = k => {
      const a = x.s[k], e = x.e[k], h = e === x.m ? ' haupt' : '';
      return a === e ? `<div class="fz${h}">${A.pl(a)}</div>` : `<div class="fz geht${h}">${A.pl(a)}<span class="pfeil" aria-hidden="true">→</span>${A.pl(e)}<span class="wann">${T(`Wechsel nach Ballwechsel ${x.r[k]}`, `sub after rally ${x.r[k]}`)}</span></div>`;
    };
    if (klein) return `<div class="fmini">${[3, 2, 1, 4, 5, 0].map(k => A.pl(x.e[k])).join('')}</div>`;
    return `<div class="ffeld">${[3, 2, 1, 4, 5, 0].map(platz).join('')}</div>`;
  }
  const seg = (b, w) => `<div class="seg fseg" role="group" aria-label="${T('Gegner', 'Opponent')}">${BOSS.map(o => `<button type="button" data-fgeg="${o}" class="${o === b ? 'on' : ''}" aria-pressed="${o === b}">${Gross(o)}${w && w.b === o ? ' •' : ''}</button>`).join('')}</div>`;
  function malen() {
    if (!ort || !ort.isConnected) return;
    const w = woche(), b = wahl(), e = ((mem()[K.reg] || {})[b[0]]) || null, neu = e && e.sig !== zeichen(stand());
    const kopf = `<div class="row fkopf"><div><b>${w && w.b === b ? T(`Diese Woche: ${esc(w.schule)}`, `This week: ${esc(w.schule)}`) + ` <span class="muted">(${Gross(b)})</span>` : T(`Gegen ${Gross(b)}`, `Against ${Gross(b)}`)}</b></div><span class="sp"></span>${seg(b, w)}</div>`;
    let h = '';
    if (lauf) {
      h = `<div class="fbar"><i></i></div><p class="small muted" data-ftext>${T('Lädt den Simulator …', 'Loading the simulator …')}</p><div data-fteam></div>
        <div class="row"><button type="button" class="btn sm" data-fstop="1">${T('Reicht mir, nimm das beste bisher', 'Good enough, take the best so far')}</button><button type="button" class="btn sm" data-fstop="2">${T('Abbrechen', 'Cancel')}</button></div>`;
    } else if (e) {
      const x = e.x, wx = x.s.filter((id, k) => id !== x.e[k]).length;
      h = `<div class="row"><div><div class="big">${mio(e.punkte)}</div><div class="small muted">${T(`Punkte im Schnitt aus ${e.n} Matches`, `points on average over ${e.n} matches`)}</div></div><span class="sp"></span><button type="button" class="btn pri" data-fcc="1">▶ ${T('Im CC-Simulator öffnen', 'Open in CC simulator')}</button></div>
        ${neu ? `<p class="small warn">${T('Deine Karten haben sich seitdem geändert.', 'Your cards have changed since then.')}</p>` : ''}
        ${feld(x)}
        <div class="row small fzeile"><span>${T('Hauptangreifer', 'Main scorer')}: <b>${name(x.m)}</b></span><span>Libero: <b>${name(x.li)}</b></span>${x.x.length ? `<span>${T('Hilft von der Bank', 'Helps from the bench')}: <b>${x.x.map(name).join(', ')}</b></span>` : ''}<span>${wx ? T(`${wx} Wechsel`, `${wx} subs`) : T('ohne Wechsel', 'no subs')}</span></div>
        <div class="row"><button type="button" class="btn sm" data-fgo="1">🔄 ${T('Neu suchen', 'Search again')}</button><span class="small muted">${T(`${e.teams} Teams verglichen, ${A.num(e.gespielt, 0)} Matches gespielt`, `${e.teams} teams compared, ${A.num(e.gespielt, 0)} matches played`)}</span></div>`;
    } else h = `<p>${T(`Die Suche stellt aus deinen ${K.O.size} Karten viele Teams auf, lässt sie im Simulator spielen und behält das beste.`, `The search builds many teams from your ${K.O.size} cards, plays them in the simulator and keeps the best one.`)}</p>
        <div class="row"><button type="button" class="btn pri" data-fgo="1">🔍 ${T('Bestes Team aus meinen Karten suchen', 'Find the best team from my cards')}</button><span class="small muted">${T('Rechnet auf deinem Gerät, etwa eine halbe Minute.', 'Runs on your device, about half a minute.')}</span></div>`;
    if (fehler) h = `<p class="warn small">${T('Die Suche ist abgebrochen', 'The search stopped')}: ${esc(fehler)}</p>` + h;
    const a = art(), opt = (v, t) => `<option value="${v}"${a === v ? ' selected' : ''}>${t}</option>`;
    const fuss = lauf ? '' : `<label class="small muted ffuss">${T('Skills', 'Skills')}: <select data-fart>${K.sk && K.sk.size ? opt('konto', T('aus deinem Konto', 'from your account')) : ''}${opt('kopie', T('SP und UR mit einer Kopie', 'SP and UR with one copy'))}${opt('voll', T('alles voll ausgebaut', 'everything maxed'))}</select></label>`;
    ort.innerHTML = `<div class="box hi finder">${kopf}${h}${fuss}</div>`;
    if (lauf) fortschritt();
  }
  function fortschritt() {
    const l = lauf, t = ort && ort.querySelector('[data-ftext]'); if (!l || !t) return;
    ort.querySelector('.fbar i').style.width = Math.round(100 * l.anteil) + '%'; if (!l.x) return;
    t.innerHTML = T(`${A.num(l.gespielt, 0)} Matches gespielt, ${l.teams} Teams im Rennen. Vorne liegt gerade eins mit rund <b>${mio(l.punkte)}</b> Punkten:`, `${A.num(l.gespielt, 0)} matches played, ${l.teams} teams in the race. In the lead: one with about <b>${mio(l.punkte)}</b> points:`);
    ort.querySelector('[data-fteam]').innerHTML = feld(l.x, true);
  }
  // Der Simulator bekommt das ganze Team mit Potentials, Memories und Coach. Gebaut wird es im Worker, dort liegt der Kern
  async function oeffnen(knopf) {
    const b = wahl(), e = (mem()[K.reg] || {})[b[0]]; if (!e) return; knopf.disabled = true;
    try {
      await laden(); const F = window.HFHFinder, M = window.HFHFinderModell, tab = F.tabelle(A.D.cards, M.ids), p = pool(1, daten(K.reg, b, stand())); await p.bereit;
      const team = await p.gib('team', { x: inNr(e.x, id => tab.ix.get(id)) }); p.ende();
      A.toCC({ s: e.x.s, e: e.x.e, li: e.x.li, id: e.x.m, best: b, bank: e.x.x }, T('Dein bestes Team', 'Your best team'), { full: team, opp: b });
    } catch (f) { console.warn('Teamsuche', f); fehler = String(f && f.message || f); malen(); }
    knopf.disabled = false;
  }
  function klick(e) {
    const k = e.target.closest('[data-fgo],[data-fstop],[data-fcc],[data-fgeg]'); if (!k) return false;
    if (k.dataset.fgo) suchen();
    else if (k.dataset.fstop && lauf) { if (k.dataset.fstop === '2') { lauf.weg = true; if (lauf.pool) lauf.pool.ende(); lauf = null; malen(); } else lauf.schluss = true; }
    else if (k.dataset.fcc) oeffnen(k);
    else if (k.dataset.fgeg && !lauf) { gegner = k.dataset.fgeg; malen(); }
    return true;
  }
  window.HFHMeFinder = {
    zeig(el, app, konto) { A = app; ort = el; if (K && K.reg !== konto.reg) gegner = null; K = konto; if (!el._f) { el._f = 1; el.addEventListener('click', klick); el.addEventListener('change', x => { if (x.target.matches('[data-fart]')) { merken(m => { m.art = x.target.value; }); malen(); } }); } malen(); }
  };
})();
