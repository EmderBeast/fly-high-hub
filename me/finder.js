// Fly High Hub – „Bestes Team aus deinen Karten“ (24.12.2026): der Kasten bei den Club-Contest-Teams auf #me/for-you. Darüber steht ohne Rechnen, was die Liste
// der gemessenen Bestteams hergibt (me/sparen.js, mit Ersatz). Die Suche spielt selbst, mit den echten Skill-Stufen, und dieses Team spielt mit. Die Suche selbst steht in me/finder-kern.js,
// gerechnet wird auf dem Gerät des Spielers in zwei bis vier Workern (me/finder-worker.js). me/app.js ruft HFHMeFinder.zeig() nach jedem Aufbau der Seite.
// Für Peak steht derselbe Kasten noch einmal da (HFHMePeakFinder): statt vier Boss-Typen Angriff und Abwehr, statt Punkten die Siegquote gegen gleich starke Gegner.
(function () {
  'use strict';
  const V = '?v=3', KEY = 'hfhme:finder', MATCHES = 5000, HOECHSTENS = 60000;
  let rechnet = null;   // der Kasten, der gerade sucht: Zwei Suchen zugleich nähmen sich die Rechenkerne weg
  function kasten(PEAK) {
  const BOSS = PEAK ? ['atk', 'def'] : ['receive', 'power', 'quick', 'block'], NAME = PEAK ? 'HFHMePeakFinder' : 'HFHMeFinder', FACH = PEAK ? 'peak_' : '';   // unter FACH + Region stehen die gemerkten Ergebnisse
  const KONTER = { receive: 'power', power: 'block', quick: 'receive', block: 'quick' }, AB = { receive: 5, power: 4, quick: 4, block: 4 }, PLUS = [15, 20, 25];   // womit man den Boss kontert, ab wie vielen Karten davon und was es bringt (wie im Kern: lineupSpec)
  let A = null, ort = null, K = null;   // K = {reg, O, sicher, sk}, siehe zeig() unten
  let gegner = null, lauf = null, nlauf = null, fehler = '', nfehler = '';   // nlauf = „Welche neue Karte?“ rechnet gerade
  const MACHER = [1105, 1101];   // wie in me/finder-kern.js
  const T = (d, e) => A.T(d, e), esc = s => A.esc(s), name = id => esc(A.name(id)), Gross = b => b === 'atk' ? T('Angriff', 'Attack') : b === 'def' ? T('Abwehr', 'Defense') : b[0].toUpperCase() + b.slice(1);
  const mio = v => A.num(v / 1e6, v < 1e8 ? 1 : 0) + ' ' + T('Mio.', 'M');

  // ---------------------------------------------------------------- Einstellungen und gemerkte Ergebnisse
  const SPUERBAR = PEAK ? .05 : .03, echt = z => z.d >= SPUERBAR && z.d > z.g;   // ab hier ist der Gewinn einer neuen Karte mehr als Zufall (g = Messfehler)
  // Mit welchen Karten wurde „Welche neue Karte?“ gerechnet? „Banner-Wert“ nimmt das Ergebnis nur für dieselben Karten und Skill-Stufen
  const stempel = (O, sk, a) => { let h = 5381; const t = JSON.stringify([a, [...O].map(Number).sort((p, q) => p - q).map(id => a === 'konto' && sk.has(id) ? [id, sk.get(id)] : id)]); for (let i = 0; i < t.length; i++) h = Math.imul(h, 33) ^ t.charCodeAt(i); return (h >>> 0).toString(36); };
  const mem = () => { const m = A.ls.get(KEY, null); return m && m.v === 1 ? m : { v: 1 }; };
  const merken = f => { const m = mem(); f(m); A.ls.set(KEY, m); };
  const mein = () => HFHBesitz.konto();   // „Mein Account“ im CC-Simulator (wiki/lib/besitz.js: der, zu dem die Karten gehören)
  // Womit wird gerechnet? konto = eigene Werte, wo welche bekannt sind, kopie = SP und UR mit einer Kopie, voll = alles voll ausgebaut
  const artVon = (a, sk) => a === 'voll' || a === 'kopie' ? a : sk.size ? 'konto' : 'kopie', art = () => artVon(mem().art, K.sk);
  const typisch = id => { const r = A.card(id)[1]; return r === 'SP' || r === 'UR' ? 4 : r === 'SSR' ? 8 : 14; };   // alle Skill-Stufen zusammen: 4 = eine Kopie, 14 = voll
  // Je Karte die Summe der Skill-Stufen oder der ganze Spieler mit seiner Ausrüstung
  function stand() {
    // Aus dem Simulator zählt nur, wen der Spieler dort eingestellt hat. Unberührte Karten stehen da voll ausgebaut (HFHSave.rosterSk), für sie gilt der Mitschnitt
    const a = art(), ro = mein().roster || {}, echt = HFHSave.rosterSk(ro, A.D.cards, !!(mein().own || {}).game), o = {};
    for (const id of K.O) o[id] = a === 'voll' ? 14 : a === 'konto' && K.sk.has(id) ? (echt.has(+id) ? Object.assign({}, ro[id], { id: +id }) : K.sk.get(id)) : typisch(id);
    return o;
  }
  const summe = s => typeof s === 'number' ? s : ['S1', 'S2', 'S3', 'S4'].reduce((a, k) => a + (+s.skill[k] || 0), 0), 
    klasse = (id, s) => { const voll = A.card(id)[1] === 'R' ? 9 : 14; return Math.max(0, Math.min(5, Math.round((summe(s) - 4) / (voll - 4) * 5))); };
  // Passt ein altes Ergebnis noch zu den Karten von heute?
  const zeichen = s => {
    // Was der Simulator beim ersten Öffnen von selbst anlegt (keine Cheers, Sammlung auf 0), ist dasselbe wie nichts
    // In Peak spielen beide Seiten mit vollen Cheers und Sammlungs-Bonds wie auf der Peak-Seite, was der Simulator dazu weiß, ändert nichts
    const m = PEAK ? {} : mein(), ch = ((m.cheer || {}).list || []).filter(c => c.own), co = m.coll || {}, t = JSON.stringify([Object.keys(s).sort((a, b) => a - b).map(id => { const q = s[id]; return typeof q === 'number' ? [id, q] : [id, q.lv, q.stars, q.skill, q.memory, q.pot]; }),
      [...K.sicher].map(Number).sort((a, b) => a - b).map(id => { const q = (m.roster || {})[id] || {}; return [id, q.lv || 80, q.stars || 0]; }), ch.length ? [m.cheer.on, ch, m.cheer.slots] : 0, co.def || 0, Object.entries(co.lv || {}), !!co.scan, Object.entries(m.bstar || {})]);
    let h = 5381; for (let i = 0; i < t.length; i++) h = Math.imul(h, 33) ^ t.charCodeAt(i); return (h >>> 0).toString(36);
  };
  const woche = () => { const w = !PEAK && K.reg === 'gl' ? A.week() : null, b = w && BOSS.find(b => b[0] === w.opp); return b ? { b, schule: w.school } : null; };
  const wahl = () => lauf || nlauf ? (lauf || nlauf).b : K.boss || gegner || (woche() || { b: BOSS[0] }).b;   // K.boss = der Boss-Typ, der im Kasten darüber gewählt ist
  // Mit Abgeben des ersten Ballwechsels kommt ein anderes Team heraus: Beide Ergebnisse werden getrennt gemerkt. Er ist an, solange ihn niemand ausschaltet: Auch die Bestteams der Liste spielen mit ihm
  const trick = () => !PEAK && mem().trick !== false, fach = b => b[0] + (trick() ? 't' : ''), ergebnis = b => (mem()[FACH + K.reg] || {})[fach(b)] || null;

  // ---------------------------------------------------------------- Worker
  // Wie im CC-Simulator: höchstens ein Viertel der Rechenkerne, zwei bis vier. Sonst ruckelt das Spiel, das nebenan läuft
  const anzahl = () => Math.max(2, Math.min(4, Math.floor((navigator.hardwareConcurrency || 2) / 4)));
  function pool(n, daten) {
    const w = [], frei = [], offen = new Map(), reihe = []; let id = 0, tot = null;
    const weiter = () => { while (frei.length && reihe.length) frei.pop().postMessage(reihe.shift()); };
    const kaputt = e => { if (tot) return; tot = e; w.forEach(k => k.terminate()); offen.forEach(f => f.nein(e)); offen.clear(); };
    const gib = (t, d, k) => new Promise((ja, nein) => { if (tot) return nein(tot); const j = { id: ++id, t, d }; offen.set(j.id, { ja, nein }); if (k) k.postMessage(j); else { reihe.push(j); weiter(); } });
    const start = Array.from({ length: n }, () => {
      const k = new Worker('finder-worker.js' + V); w.push(k);
      k.onmessage = e => { const m = e.data, f = offen.get(m.id); offen.delete(m.id); frei.push(k); if (m.fehler) kaputt(new Error(m.fehler)); else if (f) f.ja(m.o); weiter(); };
      k.onerror = e => { if (e.preventDefault) e.preventDefault(); kaputt(new Error(e.message || 'Worker')); };
      return gib('start', daten, k);
    });
    return { bereit: Promise.all(start), gib, alle: (t, d) => w.map(k => { const i = frei.indexOf(k); if (i >= 0) frei.splice(i, 1); return gib(t, d, k); }), ende: () => kaputt(new Error('ende')) };
  }
  const helfer = (p, c) => ({   // c = Platz der neuen Karte, die zum Kader dazukommt (neueKarten), sonst leer
    vorlagen: n => p.gib('vorlagen', { n, c }), mit: c => helfer(p, c),
    klettern: L => Promise.all(L.map(d => p.gib('klettern', { ...d, c }))),
    umfeld: (x, n, d = c) => p.gib('umfeld', { x, n, c: d, nur: d !== c }), neu: (c, x) => p.gib('neu', { c, x }),
    spielen: L => Promise.all(L.map(j => { const t = []; for (let i = 0; i < j.n; i += 8) t.push(p.gib('spielen', { x: j.x, c: j.c == null ? c : j.c, von: j.von + i, n: Math.min(8, j.n - i) })); return Promise.all(t).then(r => r.flat()); }))
  });
  const geholt = new Map();   // jedes Skript nur einmal, auch wenn zwei Stellen es gleichzeitig brauchen
  const skript = src => { if (!geholt.has(src)) geholt.set(src, new Promise((ja, nein) => { const s = document.createElement('script'); s.src = src + V; s.onload = ja; s.onerror = () => { s.remove(); geholt.delete(src); nein(new Error(src)); }; document.head.append(s); })); return geholt.get(src); };
  const laden = () => Promise.all([skript('finder-kern.js'), skript(PEAK ? 'finder-peak-modell.js' : 'finder-modell.js')]).then(() => ({ F: window.HFHFinder, M: PEAK ? window.HFHFinderPeak : window.HFHFinderModell }));

  // ---------------------------------------------------------------- Suche
  const daten = (reg, b, st) => { const m = mein(); return { peak: PEAK, gegen: stark(st), reg, b: BOSS.indexOf(b), trick: trick(), karten: A.D.cards, eigene: Object.keys(st).map(Number), stand: st, klasse: Object.fromEntries(Object.keys(st).map(id => [id, klasse(id, st[id])])),
    konto: { cheer: m.cheer, coll: m.coll, bstar: m.bstar, karten: [...K.sicher], leute: m.roster || {} } }; };
  // Peak: Sind die Gegner voll ausgebaut oder haben sie je SP und UR eine Kopie? So wie die eigenen SP- und UR-Karten im Schnitt (neun der vierzehn Skill-Stufen sind etwa zwei Kopien mehr)
  const stark = st => { const a = art(); if (a !== 'konto') return a; const L = Object.keys(st).filter(id => /^(SP|UR)$/.test(A.card(id)[1])).map(id => summe(st[id])).sort((x, y) => y - x).slice(0, 7); return L.length && L.reduce((x, y) => x + y, 0) / L.length >= 9 ? 'voll' : 'kopie'; };
  // Platznummern <-> Karten-Nummern: gemerkt wird mit Karten-Nummern, die ändern sich nie
  const inIds = (x, ids) => ({ b: BOSS[x.b], m: ids[x.m], s: x.s.map(i => ids[i]), e: x.e.map(i => ids[i]), r: x.r, li: ids[x.li], lf: x.lf, x: x.x.map(i => ids[i]), g: x.g || 0, z: x.z.length ? [x.z[0], ids[x.z[1]], x.z[2]] : [], f: x.f, a: x.a, ...(x.o && { o: 1 }) });
  const inNr = (x, ix) => ({ b: BOSS.indexOf(x.b), m: ix(x.m), s: x.s.map(ix), e: x.e.map(ix), r: x.r, li: ix(x.li), lf: x.lf, x: x.x.map(ix), g: x.g || 0, z: x.z.length ? [x.z[0], ix(x.z[1]), x.z[2]] : [], f: x.f, a: x.a, ...(x.o && { o: 1 }) });
  const weg = l => { if (l.weg) throw new Error('abgebrochen'); };   // nach jedem Warten: Hat inzwischen jemand abgebrochen?
  // Welche SP oder UR, die ihm fehlt, bringt diesem Team am meisten? Jede kommt mit einer Kopie dazu, und das Team wird um sie herum neu gebaut (neukarten() im Kern)
  const fehlend = () => { const da = HFHSave.zaehlt(A.D, K.reg, new Set(Object.keys(A.D.cards).map(Number).filter(id => /^(SP|UR)$/.test(A.card(id)[1])))); return [...da].filter(id => !K.O.has(id)); };
  async function neueKarten() {
    const b = wahl(), e = ergebnis(b); if (lauf || nlauf || rechnet || !e) return; const reg = K.reg, k = fach(b), st = stand(), kand = fehlend(), mit = trick(), D0 = daten(reg, b, st), marke = stempel(K.O, K.sk, art()), l = nlauf = { b, anteil: 0 }; if (e.sig !== zeichen(st)) return void (nlauf = null, malen());
    rechnet = NAME; andere(); fehler = nfehler = ''; malen(); let p = null;
    try {
      const { F, M } = await laden(); weg(l); const tab = F.tabelle(A.D.cards, M.ids, PEAK), ix = id => tab.ix.get(id); p = l.pool = pool(anzahl(), D0); await p.bereit; weg(l);
      // Peak: gegen Teams, die so stark sind wie das gefundene
      if (PEAK) { const nimm = await p.gib('stufe', { x: inNr(e.x, ix) }); await Promise.all(p.alle('stufe', { nimm })); weg(l); } const t0 = Date.now();
      const O = F.plan(M.ids.length), W = F.gewichte(M, reg), eigene = Object.keys(st).map(Number).map(ix).filter(i => i != null), bank = M.bank.map(ix).filter(i => i != null),
        kader = c => { const lv = new Uint8Array(M.ids.length); M.ids.forEach((id, i) => { lv[i] = st[id] == null ? 5 : klasse(id, st[id]); }); if (c != null) lv[c] = 0; return { lv, A: F.kader(tab, c == null ? eigene : [...eigene, c], bank, M.haupt[reg], mit) }; };
      const R = await F.neukarten({ K: tab, O, W, b: BOSS.indexOf(b), x: inNr(e.x, ix), kand: kand.map(ix).filter(i => i != null), helfer: helfer(p), kader, frisch: PEAK ? 600 : 300, ...window[NAME].probe, ende: () => Date.now() - t0 > 1.5 * HOECHSTENS, melde: f => { l.anteil = f.anteil; fortschritt(); } }); weg(l);
      // Wie viel mehr als ohne sie, mit der halben Breite des 95-%-Bereichs: in Peak als Siegquote, sonst als Anteil der Punkte
      const siege = L => L.filter(v => v > 0).length / L.length, schnitt = L => L.reduce((a, v) => a + v, 0) / L.length, feh = L => { const m = schnitt(L); return L.reduce((a, v) => a + (v - m) ** 2, 0) / (L.length - 1) / L.length; }, s0 = R.basis, m0 = schnitt(s0);
      const L = R.karten.map(q => { const w = q.werte, m = schnitt(w); return { id: M.ids[q.c], x: inIds(q.x, M.ids), d: +(PEAK ? siege(w) - siege(s0) : m / m0 - 1).toFixed(4), g: +(1.96 * (PEAK ? Math.sqrt(.5 / w.length) : Math.sqrt(feh(w) + feh(s0)) / m0)).toFixed(4) }; }).sort((p, q) => q.d - p.d);
      merken(m => { const z = (m[FACH + reg] || {})[k]; if (z && z.sig === e.sig) z.neuK = { marke, L, x0: inIds(R.x, M.ids), n: s0.length, zahl: kand.length, gespielt: R.gespielt }; });
      try { parent.HFHWin(PEAK ? 'me/peakneu' : 'me/neu'); } catch (f) {}
    } catch (f) { if (!l.weg) { console.warn('Neue Karte', f); nfehler = String(f && f.message || f); } }
    if (p) p.ende(); if (nlauf === l) { nlauf = null; rechnet = null; } malen(); andere();
  }
  async function suchen(leise) {   // leise: von selbst gestartet, während der andere Kasten schon ein Ergebnis zeigt. Dann springt die Seite nicht hierher
    if (lauf || rechnet) return;
    rechnet = NAME; andere(); const reg = K.reg, b = wahl(), st = stand(), sig = zeichen(st), k = fach(b), l = lauf = { reg, b, anteil: 0, x: null, punkte: 0, schluss: false }, a = art(), k0 = K, mit = trick(); fehler = nfehler = ''; malen();
    let p = null;
    try {
      const { F, M } = await laden(); weg(l); const tab = F.tabelle(A.D.cards, M.ids, PEAK), O = F.plan(M.ids.length), ix = id => tab.ix.get(id), nr = L => L.map(ix).filter(i => i != null);
      p = l.pool = pool(anzahl(), daten(reg, b, st)); const [{ kern }] = await p.bereit; weg(l);   // kern = Fassung, mit der gespielt wird: Sie kann neuer sein als die von me/data.js, wenn die Seite schon länger offen ist
      const t0 = Date.now(), lv = new Uint8Array(M.ids.length); M.ids.forEach((id, i) => { lv[i] = st[id] == null ? 5 : klasse(id, st[id]); });
      const kader = F.kader(tab, nr([...k0.O]), nr(M.bank), M.haupt[reg], mit), W = F.gewichte(M, reg),
        liste = !k0.liste || !k0.liste[b[0]] ? null : PEAK ? F.ausPeakListe(tab, O, W, lv, kader.X, BOSS.indexOf(b), k0.liste[b[0]]) : F.ausListe(tab, nr(M.bank), BOSS.indexOf(b), k0.liste[b[0]]);
      // Peak: gegen wen? Gegen Teams, die etwa so stark sind wie die eigenen. Bei lauter 0:5 oder 5:0 sähe die Suche keinen Unterschied
      const stufe = PEAK ? await p.gib('stufe', { x: liste }) : 0; if (PEAK) { weg(l); await Promise.all(p.alle('stufe', { nimm: stufe })); weg(l); }
      const R = await F.rennen({ K: tab, O, W, lv, A: kader, b: BOSS.indexOf(b), dazu: liste ? [liste] : [], helfer: helfer(p), matches: (window[NAME].probe || {}).matches || MATCHES, seed: 7, ende: () => l.schluss || Date.now() - t0 > HOECHSTENS * .8,
        melde: f => { l.anteil = Math.max(f.anteil, Math.min(1, (Date.now() - t0) / HOECHSTENS)); l.x = inIds(f.x, M.ids); l.punkte = f.punkte; l.gespielt = f.gespielt; l.teams = f.teams; fortschritt(); } });
      const fertig = await p.gib('team', { x: R.x }); weg(l); const siege = L => L.filter(v => v > 0).length / L.length;
      // Peak: dasselbe Team gegen einfache bis sehr starke Gegner, daneben das Team aus der Liste
      const quoten = PEAK ? await Promise.all([R.x, ...(R.dazuEinzeln ? [liste] : [])].map(x => Promise.all([0, 1, 2, 3].map(s => p.gib('quote', { x, stufe: s, n: 96 }))))) : null; weg(l);
      merken(m => { (m[FACH + reg] = m[FACH + reg] || {})[k] = { sig, ver: kern, art: a, t: Date.now(), x: inIds(R.x, M.ids), 
        ...(PEAK ? { quote: +siege(R.einzeln).toFixed(4), n: R.n, liste: R.dazuEinzeln ? +(siege(R.einzeln) - siege(R.dazuEinzeln)).toFixed(4) : null, stufe, quoten } : { punkte: Math.round(R.punkte), n: R.n, genau: +R.genau.toFixed(4), liste: R.dazu ? +(R.punkte / R.dazu - 1).toFixed(4) : null }), ohneTrick: !!(liste && liste.a && !mit), gespielt: R.gespielt, teams: R.teams, ohne: R.ohne.map(o => [M.ids[o.i], PEAK ? +o.d.toFixed(2) : +(Math.exp(o.d) - 1).toFixed(3)]), zeug: fertig.zeug, coach: fertig.coach, spec: fertig.spec, pruef: fertig.pruef, anteil: +fertig.anteil.toFixed(3),
        neu: [...k0.O].filter(id => A.card(id)[1] !== 'N' && !tab.ix.has(id)) }; });   // Karten, die das Modellpaket noch nicht kennt
    } catch (e) { if (!l.weg) { console.warn('Teamsuche', e); fehler = String(e && e.message || e); } }
    if (p) p.ende(); const war = lauf === l && !fehler; if (war) try { parent.HFHWin(PEAK ? 'me/peakfinder' : 'me/finder'); } catch (e) {}   // nur gezählt (/stats/), gefragt wird schon beim Kasten darunter
    if (lauf === l) { lauf = null; rechnet = null; }
    malen(); andere(); if (war && !leise && ort && ort.isConnected) ort.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  // ---------------------------------------------------------------- Anzeige
  // Das Feld wie im Spiel: vorne 4-3-2, hinten 5-6-1. Bei einem Wechsel steht links, wer startet, und rechts, wer kommt
  const REIHE = [3, 2, 1, 4, 5, 0];
  const platz = (x, k) => {
    const a = x.s[k], e = x.e[k], h = e === x.m ? ' haupt' : ''; if (a === e) return `<div class="fz${h}">${A.pl(a)}</div>`;
    const z = x.z[0] === k ? x.z : null, wann = z ? T(`${x.r[k]} und ${z[2]}`, `${x.r[k]} and ${z[2]}`) : x.r[k], raus = z ? [a, z[1]] : [a];
    return `<div class="fz geht${h}"><div class="raus">${raus.map(i => A.pl(i)).join('')}</div><span class="pfeil" aria-hidden="true">→</span>${A.pl(e)}<span class="wann"><span class="fuer">${T('für', 'for')} ${raus.map(name).join(', ')}<br></span><span class="gross">${T('Wechsel nach', 'sub after')}</span><span class="fuer">${T('nach', 'after')}</span> ${T('Ballwechsel', 'rally')} ${wann}</span></div>`;
  };
  const neben = (t, ids) => `<div><small>${t}</small><div class="row">${ids.map(id => A.pl(id)).join('')}</div></div>`;
  const feld = x => `<div class="ffeld">${REIHE.map(k => platz(x, k)).join('')}</div>`, mini = x => `<div class="fmini">${REIHE.map(k => A.pl(x.e[k])).join('')}</div>`;
  const seg = (b, w) => `<div class="seg fseg" role="group" aria-label="${T('Gegner', 'Opponent')}">${BOSS.map(o => `<button type="button" data-fgeg="${o}" class="${o === b ? 'on' : ''}" aria-pressed="${o === b}"${lauf || nlauf ? ' disabled' : ''}>${Gross(o)}${w && w.b === o ? ' •' : ''}</button>`).join('')}</div>`;
  // Peak: gegen gleich starke Teams gemessen, darum steht darunter die Siegquote gegen alle vier Stufen
  const proz = v => A.num(100 * v, 0) + ' %', STUFE = () => [T('einfache', 'easy'), T('mittlere', 'medium'), T('starke', 'strong'), T('stärkste', 'strongest')];
  const paar = i => { const [a, b] = i ? [i - 1, i] : [0, 1]; return STUFE()[a] + T(' und ', ' and ') + STUFE()[b]; };   // gesucht wird gegen zwei Stufen (me/finder-worker.js, stufe)
  const stufen = e => !e.quoten ? '' : `<table class="fstuf"><caption>${T(`Siegquote gegen Teams aus der ${K.reg === 'jp' ? 'Japan' : 'Global'}-Meta, so ausgebaut wie deine Karten. Cheers sind auf beiden Seiten voll`, `Win rate against teams from the ${K.reg === 'jp' ? T('Japan', 'Japan') : 'Global'} meta, built up like your cards. Cheers are maxed on both sides`)}</caption><tr><td></td>${STUFE().map((t, i) => `<th scope="col"${[e.stufe, e.stufe ? e.stufe - 1 : 1].includes(i) ? ' class="on"' : ''}>${t}</th>`).join('')}</tr>
    ${e.quoten.map((q, z) => `<tr><th scope="row">${z ? T('Listen-Team', 'List team') : T('Dieses Team', 'This team')}</th>${q.map(v => `<td>${proz(v)}</td>`).join('')}</tr>`).join('')}</table>`;
  const KONTERT = { receive: 'quick', quick: 'block', block: 'power', power: 'receive' };
  function peakGruende(e) {
    const x = e.x, geht = x.s.filter((id, k) => id !== x.e[k]), L = [];
    if (x.b === 'atk') L.push(x.f ? T('<b>Im Match:</b> Lass „Choose Spiker“ auf Auto.', '<b>In the match:</b> leave “Choose Spiker” on Auto.') : T(`<b>Im Match:</b> Tipp bei „Choose Spiker“ jedes Mal ${name(x.m)} an.`, `<b>In the match:</b> tap ${name(x.m)} every time “Choose Spiker” shows up.`));
    else L.push(T('Eine Abwehr spielt immer auf Auto. Wechsel kannst du dort nicht planen.', 'A defense always plays on Auto. You cannot plan substitutions there.'));
    if (e.coach) L.push(T(`Coach ${esc(e.coach)}, eingestellt auf ${name(x.m)}.`, `Coach ${esc(e.coach)}, set to ${name(x.m)}.`));
    if (e.spec) L.push(T(`Dein Team spielt als <b>${Gross(e.spec)}</b> und kontert damit ${Gross(KONTERT[e.spec])}-Teams.`, `Your team plays as <b>${Gross(e.spec)}</b> and counters ${Gross(KONTERT[e.spec])} teams.`));
    if (geht.length) L.push(T(`${geht.map(name).join(', ')} ${geht.length > 1 ? 'starten' : 'startet'} nur und ${geht.length > 1 ? 'gehen' : 'geht'} dann raus: Was sie dem Team am Anfang geben, zählt trotzdem.`, `${geht.map(name).join(', ')} only ${geht.length > 1 ? 'start' : 'starts'} and then ${geht.length > 1 ? 'leave' : 'leaves'}: what they give the team at the start still counts.`));
    if (x.x.length) L.push(T(`${x.x.map(name).join(', ')} ${x.x.length > 1 ? 'helfen' : 'hilft'} schon von der Bank aus.`, `${x.x.map(name).join(', ')} ${x.x.length > 1 ? 'help' : 'helps'} from the bench.`));
    const w = (e.ohne || []).filter(o => o[1] < -.15).slice(0, 4);
    if (w.length) L.push(T(`Am wichtigsten: ${w.map(o => name(o[0])).join(', ')}. Ohne ${w.length > 1 ? 'eine dieser Karten' : 'diese Karte'} fand die Suche nur schwächere Teams.`, `Most important: ${w.map(o => name(o[0])).join(', ')}. Without ${w.length > 1 ? 'one of these cards' : 'this card'} the search only found weaker teams.`));
    return `<section class="fgrund"><h3>${T('Warum dieses Team?', 'Why this team?')}</h3><ul>${L.map(t => `<li>${t}</li>`).join('')}</ul></section>`;
  }
  // Warum dieses Team? Nur, was sich an den Karten ablesen lässt oder in der Suche gemessen wurde
  function gruende(e) {
    if (PEAK) return peakGruende(e);
    const x = e.x, b = x.b, teil = e.anteil ? T(`<b>${name(x.m)}</b> macht ${A.num(100 * e.anteil, 0)} % eurer Punkte. Level, Skills und Potentials bringen hier am meisten:`, `<b>${name(x.m)}</b> scores ${A.num(100 * e.anteil, 0)}% of your points. Level, skills and potentials pay off most here:`) : T(`Level, Skills und Potentials bringen bei <b>${name(x.m)}</b> am meisten:`, `Level, skills and potentials pay off most on <b>${name(x.m)}</b>:`), spec = KONTER[b], hat = id => (A.card(id)[4] || '').includes(spec[0]), vorn = [...x.s, x.li].filter(hat), geht = x.s.filter((id, k) => id !== x.e[k] && hat(id)), L = [`${teil} <a href="#" data-go="#pot/perfect/${x.m}">${T('beste Potentials', 'best potentials')}</a>`];
    if (x.o) L.push(T(`<b>Im Match:</b> Lass das Spiel wählen, wer angreift. Das brachte hier mehr, als jedes Mal ${name(x.m)} anzutippen.`, `<b>In the match:</b> let the game choose who attacks. Here that scored more than tapping ${name(x.m)} every time.`));
    if (x.a) L.push(T(`<b>Ersten Ballwechsel abgeben:</b> Verlier ihn absichtlich. Danach dreht sich dein Team einen Platz weiter, und ${name(x.e[1])} schlägt den Rest des Matches auf.`, `<b>Give the first rally away:</b> lose it on purpose. Your team then rotates by one spot and ${name(x.e[1])} serves for the rest of the match.`));
    if (vorn.length >= AB[spec]) L.push(T(`${vorn.length} Karten mit ${Gross(spec)} in der Startaufstellung kontern den Gegner: +${PLUS[Math.min(2, vorn.length - AB[spec])]} % auf alle Punkte.`, `${vorn.length} cards with ${Gross(spec)} in the starting lineup counter the opponent: +${PLUS[Math.min(2, vorn.length - AB[spec])]}% on all points.`)
      + (geht.length ? ' ' + T(`${geht.map(name).join(', ')} ${geht.length > 1 ? 'starten' : 'startet'} dafür und ${geht.length > 1 ? 'machen' : 'macht'} dann Platz: Der Bonus bleibt das ganze Match.`, `${geht.map(name).join(', ')} ${geht.length > 1 ? 'start' : 'starts'} for that and then ${geht.length > 1 ? 'make' : 'makes'} room: the bonus stays for the whole match.`) : ''));
    const schule = {}; for (const id of [...x.s, x.li]) { const s = A.card(id)[3]; schule[s] = (schule[s] || 0) + 1; } const gross = Object.keys(schule).find(s => schule[s] >= 4); if (gross) L.push(T(`Vier Karten von ${esc(gross)}: Schul-Bonus.`, `Four cards from ${esc(gross)}: school bonus.`));
    if (x.x.length) L.push(T(`${x.x.map(name).join(', ')} ${x.x.length > 1 ? 'helfen' : 'hilft'} schon von der Bank aus.`, `${x.x.map(name).join(', ')} ${x.x.length > 1 ? 'help' : 'helps'} from the bench.`));
    if (x.z.length) L.push(T(`${name(x.z[1])} spielt nur kurz: Nach Ballwechsel ${x.r[x.z[0]]} kommt die Karte rein, nach Ballwechsel ${x.z[2]} macht sie Platz für ${name(x.e[x.z[0]])}.`, `${name(x.z[1])} only plays briefly: in after rally ${x.r[x.z[0]]}, out again for ${name(x.e[x.z[0]])} after rally ${x.z[2]}.`));
    // Punktmacher (R4 von Tanaka und Daichi): dieselbe Einstellung steht im Simulator unter „Er macht unseren …“
    const macher = x.f && !PEAK ? MACHER.find(id => x.s.includes(id) || x.e.includes(id) || x.z[1] === id) : 0;
    if (macher) L.push(T(`Lass ${name(macher)} euren ${x.f}. Punkt machen. Punktet die Karte selbst, hilft ihr Bonus dem ganzen Team.`, `Let ${name(macher)} score your ${x.f === 1 ? 'first' : 'second'} point. When this card scores, its bonus helps the whole team.`));
    const w = (e.ohne || []).filter(o => o[1] < -.02 && o[0] !== x.m).slice(0, 4);
    if (w.length) L.push(T('Das würde fehlen: ', 'What you would lose: ') + w.map(o => `${name(o[0])} −${A.pc(-o[1] * 100)}`).join(', ') + ' ' + T('(bestes gemessenes Team ohne diese Karte).', '(best measured team without that card).'));
    return L.length ? `<section class="fgrund"><h3>${T('Warum dieses Team?', 'Why this team?')}</h3><ul>${L.map(t => `<li>${t}</li>`).join('')}</ul></section>` : '';
  }
  // Reichen die Karten für ein ganzes Team?
  const genug = () => { const da = [...K.O].filter(id => A.card(id)[1] !== 'N'), f = da.filter(id => A.card(id)[2] !== 'Li'); return new Set(f.map(id => A.card(id)[0].split(' ')[0])).size >= 7 && da.length > f.length; };   // N-Karten kennt die Suche nicht, und jeder Spieler darf nur einmal ins Team
  // Wie viel besser als das Team aus der Liste? Beide spielen mit denselben Werten. Unter 3 % ist es Zufall
  function vergleich(e) {
    if (PEAK) { if (e.liste == null) return ''; const d = Math.round(100 * e.liste);   // unter 4 Punkten ist es Zufall
      if (d <= -4) return `<p class="fvgl">${T('Das Team aus der Liste war hier stärker. Such noch einmal und lass die Suche ganz durchlaufen.', 'The team from the list was stronger here. Search again and let it run to the end.')}</p>`;
      return `<p class="fvgl">${d >= 4 ? T(`<b>+${d} Punkte Siegquote</b> gegenüber dem Team aus der Liste, beide mit denselben Werten gespielt.`, `<b>+${d} points of win rate</b> over the team from the list, both played with the same values.`)
        : T('Genauso stark wie das Team aus der Liste. Etwas Besseres geben deine Karten gerade nicht her.', 'As strong as the team from the list. Your cards have nothing better right now.')}</p>`; }
    if (e.liste == null || !K.boss) return ''; const d = Math.round(100 * e.liste);
    return `<p class="fvgl">${d >= 3 ? T(`<b>+${d} %</b> gegenüber dem Team aus der Liste, beide mit denselben Werten gespielt.`, `<b>+${d}%</b> over the team from the list, both played with the same values.`)
      : d > -3 ? T('Genauso stark wie das Team aus der Liste. Etwas Besseres geben deine Karten gegen diesen Boss gerade nicht her.', 'As strong as the team from the list. Your cards have nothing better against this boss right now.')
      : e.ohneTrick ? T('Das Team aus der Liste macht mehr Punkte. Es gibt den ersten Ballwechsel absichtlich ab, und das ist hier ausgeschaltet.', 'The team from the list scores more. It gives the first rally away on purpose, which is switched off here.')
      : T('Das Team aus der Liste war hier stärker. Such noch einmal und lass die Suche ganz durchlaufen.', 'The team from the list was stronger here. Search again and let it run to the end.')}</p>`;
  }
  // „Welche neue Karte bringt hier am meisten?“ unter dem fertigen Team. Läuft oder kommt ein Banner mit der Karte, steht das dabei
  const banner = id => { const jetzt = new Date().toISOString().slice(0, 16), L = (A.D.rel[K.reg] || []).filter(q => q[1] >= jetzt && q[4].includes(id)).sort((p, q) => p[0] < q[0] ? -1 : 1)[0]; if (!L) return '';
    return L[0] <= jetzt ? T('Banner läuft gerade', 'Banner is live now') : T('Banner ab ', 'Banner from ') + new Date(L[0] + 'Z').toLocaleDateString(A.de ? 'de-DE' : 'en-GB', { day: 'numeric', month: 'long' }); };
  function neueHtml(e) {
    if (nlauf && nlauf.b === wahl()) return `<section class="fneu"><h3>${T('Welche neue Karte bringt hier am meisten?', 'Which new card helps this team most?')}</h3><div class="fbar" role="progressbar" aria-label="${T('Fortschritt', 'Progress')}"><i></i></div><p class="small muted">${T('Jede Karte, die dir fehlt, bekommt ihr eigenes Team und spielt.', 'Every card you are missing gets its own team and plays.')}</p><button type="button" class="btn sm" data-fstop="2">${T('Abbrechen', 'Cancel')}</button></section>`;
    const q = e.neuK, n = fehlend().length; if (!n) return '';
    const kopf = `<h3>${T('Welche neue Karte bringt hier am meisten?', 'Which new card helps this team most?')}</h3>${nfehler ? `<p class="warn small">${T('Das Ausrechnen ist abgebrochen', 'The calculation stopped')}: ${esc(nfehler)}</p>` : ''}`, knopf = `<button type="button" class="btn sm" data-fneu="1"${rechnet ? ' disabled' : ''}>${q ? '🔄 ' + T('Karten neu vergleichen', 'Compare cards again') : '✨ ' + T('Ausrechnen', 'Find out')}</button>`;
    if (!q) return `<section class="fneu">${kopf}<p class="small muted">${T(`Dir fehlen ${n} SP und UR. Jede kommt mit einer Kopie dazu, und das Team wird um sie herum neu gebaut. So siehst du, was sie dir wirklich bringt.`, `You are missing ${n} SP and UR. Each one joins with one copy and the team is rebuilt around it, so you see what it really does for you.`)}</p><div class="row">${knopf}<span class="small muted">${rechnet ? T('Erst wird die andere Suche fertig.', 'The other search has to finish first.') : T('Rechnet auf deinem Gerät, etwa eine Minute.', 'Runs on your device, about a minute.')}</span></div></section>`;
    const gut = q.L.filter(echt), zahl = z => PEAK ? T(`+${A.num(100 * z.d, 0)} Punkte`, `+${A.num(100 * z.d, 0)} points`) : `+${A.num(100 * z.d, 0)} %`, g = q.L.length ? Math.max(...q.L.map(z => z.g)) : 0;
    return `<section class="fneu">${kopf}${gut.length ? `<ol>${gut.slice(0, 5).map(z => { const wann = banner(z.id); return `<li>${A.pl(z.id)}<div><b>${zahl(z)}</b> ${PEAK ? `<span class="muted">${T('Siegquote', 'win rate')}</span>` : ''}${wann ? `<br><small class="fban">${wann}</small>` : ''}<details class="more"><summary>${T('Das Team mit dieser Karte', 'The team with this card')}</summary>${feld(z.x)}<p class="small muted">Libero: ${name(z.x.li)}${z.x.x.length ? ' · ' + T('hilft von der Bank', 'helps from the bench') + ': ' + z.x.x.map(name).join(', ') : ''}${z.x.m !== e.x.m ? ' · ' + (PEAK ? T('Coach stärkt', 'Coach boosts') : T('Hauptangreifer', 'Main scorer')) + ': ' + name(z.x.m) : ''}</p></details></div></li>`; }).join('')}</ol>`
      : `<p>${T('Gerade bringt keine einzelne Karte diesem Team spürbar mehr. Ausbauen lohnt sich hier mehr als ziehen.', 'Right now no single card makes this team noticeably stronger. Building up your cards pays off more than pulling.')}</p>`}
      <p class="small muted">${T(`Jede neue Karte mit einer Kopie, verglichen mit deinem besten Team ohne sie. ${q.zahl} Karten verglichen, am Ende ${A.num(q.n, 0)} frische Matches je Karte${g ? `, Genauigkeit rund ±${A.num(100 * g, 0)} ${PEAK ? 'Punkte' : '%'}` : ''}.`, `Each new card with one copy, compared with your best team without it. ${q.zahl} cards compared, ${A.num(q.n, 0)} fresh matches per card at the end${g ? `, accurate to about ±${A.num(100 * g, 0)}${PEAK ? ' points' : '%'}` : ''}.`)}</p><div class="row">${knopf}</div></section>`;
  }
  const zeug = e => !(e.zeug || []).length ? '' : `<details class="more fzeug"><summary>${T('Potentials und Memorys', 'Potentials and memories')}</summary><p class="small muted">${T('Eigene Werte stehen drin, wo dein Konto bekannt ist. Bei allen anderen steht, womit die Karte in starken Teams am besten spielt.', 'Your own values where your account is known. For all others: what the card plays best with in strong teams.')}</p>
    <div class="ftab">${e.zeug.map(z => `<div><b>${name(z.id)}</b><span>${esc(z.sets || '–')}</span><span>${esc(z.mem || T('ohne Memory', 'no memory'))}</span></div>`).join('')}</div></details>`;
  // „Im Spiel getestet?“: welche Skills, Bonds und Memorys dieses Teams schon in echten Matches nachgewiesen sind (hub/teamtested.js)
  async function getestet(e) {
    const q = ort.querySelector('[data-ftest]'); if (!q || !e.pruef) return;
    try { await skript('/hub/teamtested.js'); } catch (f) { return; }
    const { team, D } = e.pruef; D.characters.forEach(c => { c.name = A.name(c.id); });
    if (q.isConnected) q.innerHTML = window.HFH.teamTestedHtml(team, { D, mode: PEAK ? 'peak' : 'cc', srv: K.reg, lang: A.de ? 'de' : 'en' });
  }
  const veraltet = e => !!e && (!e.ver || !!HFHGenau.old && HFHGenau.old(e.ver, PEAK ? 'peak' : 'cc'));   // gesucht mit alten Regeln
  function malen() {
    document.documentElement.toggleAttribute('data-rechnet', !!rechnet);   // Runterziehen lädt solange nicht neu (hub/handy.js)
    if (!ort || !ort.isConnected) return;
    // regeln: gesucht, bevor im Simulator neue Regeln galten (hub/genau.js; bis zum 25.12.2026 stand die Fassung nicht dabei)
    const w = woche(), b = wahl(), e = ergebnis(b), regeln = veraltet(e), neu = e && !nlauf && (regeln || e.sig !== zeichen(stand()));
    const kopf = `<div class="row fkopf"><b>${w && w.b === b ? T(`Diese Woche: ${esc(w.schule)}`, `This week: ${esc(w.schule)}`) + ` <span class="muted">(${Gross(b)})</span>` : PEAK ? T('Bestes Peak-Team aus deinen Karten', 'Best Peak team from your cards') : T(`Gegen ${Gross(b)}`, `Against ${Gross(b)}`)}</b>${K.boss && (!e || neu || lauf) ? '' : `<span class="sp"></span>${seg(b, w)}`}</div>`;   // unter der Liste reicht deren Boss-Wahl
    let h = '';
    if (lauf) {
      h = `<div class="fbar" role="progressbar" aria-label="${T('Fortschritt', 'Progress')}"><i></i></div><p class="small muted" data-ftext aria-live="polite">${T('Lädt den Simulator …', 'Loading the simulator …')}</p><div data-fteam></div>
        <div class="row"><button type="button" class="btn sm" data-fstop="1">${T('Reicht mir, nimm das beste bisher', 'Good enough, take the best so far')}</button><button type="button" class="btn sm" data-fstop="2">${T('Abbrechen', 'Cancel')}</button></div>`;
    } else if (!genug()) h = `<p>${T('Für ein ganzes Team braucht die Suche mindestens sieben Spieler und einen Libero. Trag auch deine SR- und R-Karten ein, sie zählen für den Konter-Bonus.', 'For a full team the search needs at least seven players and a libero. Add your SR and R cards too, they count for the counter bonus.')}</p><div class="row"><button type="button" class="btn pri" data-go="#scan/account">${T('Karten eintragen', 'Add cards')}</button></div>`;
    else if (e) {
      const x = e.x;
      h = `<div class="row"><div>${PEAK ? `<div class="big">${proz(e.quote)}</div><div class="small muted">${b === 'def' ? T('gehalten', 'held') : T('gewonnen', 'won')}, ${T(`gegen ${paar(e.stufe)} Teams, ${A.num(e.n, 0)} Matches`, `against ${paar(e.stufe)} teams, ${A.num(e.n, 0)} matches`)}</div>` : `<div class="big">${mio(e.punkte)}</div><div class="small muted">${T('Punkte im Schnitt', 'points on average')}, ${HFHGenau.html.avg({ n: e.n, pct: e.genau })}</div>`}</div><span class="sp"></span><button type="button" class="btn pri" data-fcc="1">▶ ${PEAK ? T('Im Peak-Simulator öffnen', 'Open in Peak simulator') : T('Im CC-Simulator öffnen', 'Open in CC simulator')}</button></div>
        ${neu ? '' : vergleich(e)}${neu ? `<p class="small warn">${regeln ? T('Seitdem gelten im Simulator neue Regeln aus echten Matches. Such noch einmal, heute kann ein anderes Team vorne liegen.', 'Since then the simulator has new rules from real matches. Search again, a different team may be ahead today.') : T('Deine Karten haben sich seitdem geändert.', 'Your cards have changed since then.')}</p>` : ''}
        <div class="fteam"><div>${feld(x)}${PEAK && !neu ? stufen(e) : ''}</div><div class="fdaten"><div class="fneben">${neben(PEAK ? T('Coach stärkt', 'Coach boosts') : T('Hauptangreifer', 'Main scorer'), [x.m])}${neben('Libero', [x.li])}${x.x.length ? neben(T('Hilft von der Bank', 'Helps from the bench'), x.x) : ''}</div>${gruende(e)}${zeug(e)}<div data-ftest></div></div></div>${neu ? '' : neueHtml(e)}
        <div class="row"><button type="button" class="btn sm" data-fgo="1"${rechnet ? ' disabled' : ''}>🔄 ${T('Neu suchen', 'Search again')}</button><span class="small muted">${T(`${A.num(e.teams, 0)} Teams verglichen, ${A.num(e.gespielt, 0)} Matches gespielt`, `${A.num(e.teams, 0)} teams compared, ${A.num(e.gespielt, 0)} matches played`)}</span></div>${(e.neu || []).length ? `<p class="small muted">${T('Ganz neu und noch nicht in der Suche', 'Brand new and not in the search yet')}: ${e.neu.map(name).join(', ')}</p>` : ''}`;
    } else h = `<p>${PEAK || K.boss ? T('Geht es noch besser? Die Suche stellt aus deinen Karten viele Teams auf und lässt sie im Simulator spielen. Das Team oben spielt mit, und das beste bleibt übrig.', 'Can you do better? The search builds many teams from your cards and plays them in the simulator. The team above plays too, and the best one stays.') : T('Die Suche stellt aus deinen Karten viele Teams auf, lässt sie im Simulator spielen und behält das beste.', 'The search builds many teams from your cards, plays them in the simulator and keeps the best one.')}</p>
        <div class="row"><button type="button" class="btn${PEAK || K.boss ? '' : ' pri'}" data-fgo="1"${rechnet ? ' disabled' : ''}>🔍 ${PEAK ? T(`Besten ${b === 'def' ? 'Abwehr' : 'Angriff'} aus meinen Karten suchen`, `Find the best ${b === 'def' ? 'defense' : 'attack'} from my cards`).replace('Besten Abwehr', 'Beste Abwehr') : T('Bestes Team aus meinen Karten suchen', 'Find the best team from my cards')}</button><span class="small muted">${rechnet ? T('Erst wird die andere Suche fertig.', 'The other search has to finish first.') : T('Rechnet auf deinem Gerät, etwa eine halbe Minute.', 'Runs on your device, about half a minute.')}</span></div>`;
    if (fehler) h = `<p class="warn small">${T('Die Suche ist abgebrochen', 'The search stopped')}: ${esc(fehler)}</p>` + h;
    const a = art(), opt = (v, t) => `<option value="${v}"${a === v ? ' selected' : ''}>${t}</option>`;
    const fuss = lauf || nlauf || !genug() ? '' : `<div class="ffuss small muted"><label>${T('Gerechnet mit', 'Based on')} <select data-fart>${K.sk.size ? opt('konto', T('meinen Werten aus dem Konto', 'my account’s values')) : ''}${opt('kopie', T('einer Kopie je SP und UR', 'one copy per SP and UR'))}${opt('voll', T('voll ausgebauten Karten', 'fully built cards'))}</select></label>
      ${PEAK ? '' : `<label class="ftrick"><input type="checkbox" data-ftrick${trick() ? ' checked' : ''}><span><b>${T('Ersten Ballwechsel abgeben erlauben', 'Allow giving the first rally away')}</b><br>${T('Du verlierst ihn absichtlich. Oft stärker, aber du musst im Match daran denken.', 'You lose it on purpose. Often stronger, but you have to remember it in the match.')}</span></label>`}</div>`;
    // Ist etwas gefunden, steht es über der Liste, sonst darunter
    const L = document.getElementById(PEAK ? 'peakBest' : 'ccBest'), oben = !!e && !neu && !lauf; if (L && !!(ort.compareDocumentPosition(L) & 4) !== oben) L.parentNode.insertBefore(ort, oben ? L : L.nextSibling);
    if (L) { L.classList.toggle('zweite', oben); const k = L.querySelector('[data-cc="boss"]'); if (k) k.classList.toggle('pri', !oben); L.dataset.titel = PEAK ? T('Zum Vergleich: die Teams aus der Liste der Bestteams', 'For comparison: the teams from the list of best teams') : T('Zum Vergleich: das Team aus der Liste der Bestteams', 'For comparison: the team from the list of best teams'); }
    ort.innerHTML = `<div class="box hi finder">${kopf}${h}${fuss}</div>`;
    if (lauf || nlauf) fortschritt(); if (!lauf && e) getestet(e);
  }
  const abst = v => (v < 0 ? '−' : '+') + A.num(Math.abs(v), 1);
  function fortschritt() {
    if (nlauf) { const i = ort && ort.querySelector('.fneu .fbar i'); if (i) i.style.width = Math.max(2, Math.round(100 * nlauf.anteil)) + '%'; }
    const l = lauf, t = ort && ort.querySelector('[data-ftext]'); if (!l || !t) return;
    ort.querySelector('.fbar i').style.width = Math.round(100 * l.anteil) + '%'; if (!l.x) return;
    t.innerHTML = T(`${A.num(l.gespielt, 0)} Matches gespielt, ${A.num(l.teams, 0)} Teams im Rennen. Vorne liegt gerade dieses mit ${PEAK ? `im Schnitt <b>${abst(l.punkte)}</b> Punkten Abstand` : `rund <b>${mio(l.punkte)}</b> Punkten`}:`, `${A.num(l.gespielt, 0)} matches played, ${A.num(l.teams, 0)} teams in the race. In the lead with ${PEAK ? `an average margin of <b>${abst(l.punkte)}</b> points` : `about <b>${mio(l.punkte)}</b> points`}:`);
    ort.querySelector('[data-fteam]').innerHTML = mini(l.x);
  }
  // Der Simulator bekommt das ganze Team mit Potentials, Memorys und Coach. Gebaut wird es im Worker, dort liegt der Kern
  async function oeffnen(knopf) {
    const b = wahl(), e = ergebnis(b); if (!e) return; knopf.disabled = true; let p = null;
    try {
      const { F, M } = await laden(), tab = F.tabelle(A.D.cards, M.ids, PEAK);
      p = pool(1, daten(K.reg, b, stand())); await p.bereit; const f = await p.gib('team', { x: inNr(e.x, id => tab.ix.get(id)) });
      if (PEAK) A.toPeak(f.team, `${T('Meine Karten', 'My cards')}: ${Gross(b)}`, b); else A.toCC({ s: e.x.s, e: e.x.e, li: e.x.li, id: e.x.m, best: b, bank: e.x.x }, T('Dein bestes Team', 'Your best team'), { full: f.team, opp: b, fest: art() !== 'konto' });
    } catch (f) { console.warn('Teamsuche', f); fehler = String(f && f.message || f); malen(); }
    if (p) p.ende();
    knopf.disabled = false;
  }
  function klick(e) {
    const k = e.target.closest('[data-fgo],[data-fneu],[data-fstop],[data-fcc],[data-fgeg]'); if (!k) return;
    if (k.dataset.fgo) suchen(false);
    else if (k.dataset.fneu) neueKarten();
    else if (k.dataset.fstop && (lauf || nlauf)) { if (k.dataset.fstop === '2') abbrechen(); else { lauf.schluss = true; k.disabled = true; } }
    else if (k.dataset.fcc) oeffnen(k);
    else if (k.dataset.fgeg && !lauf && !nlauf) { if (K.waehle) K.waehle(k.dataset.fgeg[0]); else { gegner = k.dataset.fgeg; malen(); } }
  }
  function abbrechen() { const l = lauf || nlauf; lauf = nlauf = null; rechnet = null; l.weg = true; if (l.pool) l.pool.ende(); const f = window[PEAK ? 'HFHMeFinder' : 'HFHMePeakFinder']; if (f) f.los = false; malen(); andere(); }
  const andere = () => { const f = window[PEAK ? 'HFHMeFinder' : 'HFHMePeakFinder']; if (f) f.neu(); };   // der andere Kasten sperrt seinen Knopf, solange dieser rechnet
  window[NAME] = {
    // Für andere Seiten („Banner-Wert“): Wie viel stärker wird ein Team mit dieser neuen Karte laut der letzten Suche? 0 = nichts, nicht gesucht oder mit anderen Karten (O, sk wie bei zeig)
    stempel,   // für die Prüfung (tools/me/seiten-gleich-test.cjs)
    gewinn(id, reg, O, sk) { let m = null; try { m = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { /* unlesbar */ } if (!m) return 0; const marke = stempel(O, sk, artVon(m.art, sk));
      return Math.max(0, ...Object.values(m[FACH + reg] || {}).filter(e => e && e.neuK && e.neuK.marke === marke && !veraltet(e)).flatMap(e => e.neuK.L.filter(z => z.id === id && echt(z)).map(z => z.d))); },
    neu: () => { if (!ort) return; malen(); if (window[NAME].los && !rechnet) { window[NAME].los = false; if (genug()) suchen(true); } },
    probe: null,   // {matches} für die Prüfung (tools/me/finder-test.cjs)
    los: false,    // true: beim nächsten zeig() gleich suchen (me/start.js: gerade die Karten eingetragen). Sucht der andere Kasten noch, geht es danach los
    // konto = {reg, O (Set der eigenen Karten), sicher (nur die eingetragenen, ohne „N- und R-Karten zählen als vorhanden“: so zählt der Simulator die
    // Sammlungs-Bonds), sk (Map Karte -> Summe der Skill-Stufen), boss (Boss-Typ aus dem Kasten darüber oder leer), liste ({r, p, q, b}: die Teams aus der Liste), waehle (stellt den Boss-Typ für beide Kästen um)}
    zeig(el, app, konto) {
      if (!el) { ort = null; if (lauf || nlauf) abbrechen(); return; }
      const neu = ort !== el; A = app; ort = el; const alt = K; K = Object.assign({}, konto, { O: new Set([...konto.O].filter(id => A.D.cards[id])) });   // Karten, die me/data.js noch nicht kennt, zählen nicht mit
      if (alt && alt.reg !== K.reg) { gegner = null; if (lauf || nlauf) abbrechen(); }
      if (neu) { el.addEventListener('click', klick); el.addEventListener('change', x => { if (x.target.matches('[data-fart]')) { merken(m => { m.art = x.target.value; }); malen(); andere(); } else if (x.target.matches('[data-ftrick]')) { merken(m => { m.trick = x.target.checked; }); malen(); } }); }
      malen(); if (window[NAME].los && !rechnet) { window[NAME].los = false; if (genug()) suchen(); }
    }
  };
  }
  kasten(false); kasten(true);
})();
