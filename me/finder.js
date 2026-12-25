// Fly High Hub – „Bestes Team aus deinen Karten“ (24.12.2026): der Kasten bei den Club-Contest-Teams auf #me/for-you. Darüber steht ohne Rechnen, was die Liste
// der gemessenen Bestteams hergibt (me/sparen.js, mit Ersatz). Die Suche spielt selbst, mit den echten Skill-Stufen, und dieses Team spielt mit. Die Suche selbst steht in me/finder-kern.js,
// gerechnet wird auf dem Gerät des Spielers in zwei bis vier Workern (me/finder-worker.js). me/app.js ruft HFHMeFinder.zeig() nach jedem Aufbau der Seite.
(function () {
  'use strict';
  const V = '?v=1', KEY = 'hfhme:finder', BOSS = ['receive', 'power', 'quick', 'block'], MATCHES = 5000, HOECHSTENS = 60000;
  const KONTER = { receive: 'power', power: 'block', quick: 'receive', block: 'quick' }, AB = { receive: 5, power: 4, quick: 4, block: 4 }, PLUS = [15, 20, 25];   // womit man den Boss kontert, ab wie vielen Karten davon und was es bringt (wie im Kern: lineupSpec)
  let A = null, ort = null, K = null;   // K = {reg, O, sicher, sk}, siehe zeig() unten
  let gegner = null, lauf = null, fehler = '';
  const MACHER = [1105, 1101];   // wie in me/finder-kern.js
  const T = (d, e) => A.T(d, e), esc = s => A.esc(s), name = id => esc(A.name(id)), Gross = b => b[0].toUpperCase() + b.slice(1);
  const mio = v => A.num(v / 1e6, v < 1e8 ? 1 : 0) + ' ' + T('Mio.', 'M');

  // ---------------------------------------------------------------- Einstellungen und gemerkte Ergebnisse
  const mem = () => { const m = A.ls.get(KEY, null); return m && m.v === 1 ? m : { v: 1 }; };
  const merken = f => { const m = mem(); f(m); A.ls.set(KEY, m); };
  const mein = () => HFHBesitz.konto();   // „Mein Account“ im CC-Simulator (wiki/lib/besitz.js: der, zu dem die Karten gehören)
  // Womit wird gerechnet? konto = eigene Werte, wo welche bekannt sind, kopie = SP und UR mit einer Kopie, voll = alles voll ausgebaut
  const art = () => { const a = mem().art; return a === 'voll' || a === 'kopie' ? a : K.sk.size ? 'konto' : 'kopie'; };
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
    const m = mein(), ch = ((m.cheer || {}).list || []).filter(c => c.own), co = m.coll || {}, t = JSON.stringify([Object.keys(s).sort((a, b) => a - b).map(id => { const q = s[id]; return typeof q === 'number' ? [id, q] : [id, q.lv, q.stars, q.skill, q.memory, q.pot]; }),
      [...K.sicher].map(Number).sort((a, b) => a - b).map(id => { const q = (m.roster || {})[id] || {}; return [id, q.lv || 80, q.stars || 0]; }), ch.length ? [m.cheer.on, ch, m.cheer.slots] : 0, co.def || 0, Object.entries(co.lv || {}), !!co.scan, Object.entries(m.bstar || {})]);
    let h = 5381; for (let i = 0; i < t.length; i++) h = Math.imul(h, 33) ^ t.charCodeAt(i); return (h >>> 0).toString(36);
  };
  const woche = () => { const w = K.reg === 'gl' ? A.week() : null, b = w && BOSS.find(b => b[0] === w.opp); return b ? { b, schule: w.school } : null; };
  const wahl = () => lauf ? lauf.b : K.boss || gegner || (woche() || { b: 'receive' }).b;   // K.boss = der Boss-Typ, der im Kasten darüber gewählt ist
  // Mit Aufschlag-Trick kommt ein anderes Team heraus: Beide Ergebnisse werden getrennt gemerkt. Er ist an, solange ihn niemand ausschaltet: Auch die Bestteams der Liste spielen mit ihm
  const trick = () => mem().trick !== false, fach = b => b[0] + (trick() ? 't' : ''), ergebnis = b => (mem()[K.reg] || {})[fach(b)] || null;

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
    return { bereit: Promise.all(start), gib, ende: () => kaputt(new Error('ende')) };
  }
  const helfer = p => ({
    vorlagen: n => p.gib('vorlagen', { n }),
    klettern: L => Promise.all(L.map(d => p.gib('klettern', d))),
    umfeld: (x, n) => p.gib('umfeld', { x, n }),
    spielen: L => Promise.all(L.map(j => { const t = []; for (let i = 0; i < j.n; i += 8) t.push(p.gib('spielen', { x: j.x, von: j.von + i, n: Math.min(8, j.n - i) })); return Promise.all(t).then(r => r.flat()); }))
  });
  const geholt = new Map();   // jedes Skript nur einmal, auch wenn zwei Stellen es gleichzeitig brauchen
  const skript = src => { if (!geholt.has(src)) geholt.set(src, new Promise((ja, nein) => { const s = document.createElement('script'); s.src = src + V; s.onload = ja; s.onerror = () => { s.remove(); geholt.delete(src); nein(new Error(src)); }; document.head.append(s); })); return geholt.get(src); };
  const laden = () => Promise.all([skript('finder-kern.js'), skript('finder-modell.js')]);

  // ---------------------------------------------------------------- Suche
  const daten = (reg, b, st) => { const m = mein(); return { reg, b: BOSS.indexOf(b), trick: trick(), karten: A.D.cards, eigene: Object.keys(st).map(Number), stand: st, klasse: Object.fromEntries(Object.keys(st).map(id => [id, klasse(id, st[id])])),
    konto: { cheer: m.cheer, coll: m.coll, bstar: m.bstar, karten: [...K.sicher], leute: m.roster || {} } }; };
  // Platznummern <-> Karten-Nummern: gemerkt wird mit Karten-Nummern, die ändern sich nie
  const inIds = (x, ids) => ({ b: BOSS[x.b], m: ids[x.m], s: x.s.map(i => ids[i]), e: x.e.map(i => ids[i]), r: x.r, li: ids[x.li], lf: x.lf, x: x.x.map(i => ids[i]), g: x.g || 0, z: x.z.length ? [x.z[0], ids[x.z[1]], x.z[2]] : [], f: x.f, a: x.a });
  const inNr = (x, ix) => ({ b: BOSS.indexOf(x.b), m: ix(x.m), s: x.s.map(ix), e: x.e.map(ix), r: x.r, li: ix(x.li), lf: x.lf, x: x.x.map(ix), g: x.g || 0, z: x.z.length ? [x.z[0], ix(x.z[1]), x.z[2]] : [], f: x.f, a: x.a });
  const weg = l => { if (l.weg) throw new Error('abgebrochen'); };   // nach jedem Warten: Hat inzwischen jemand abgebrochen?
  async function suchen() {
    if (lauf) return;
    const reg = K.reg, b = wahl(), st = stand(), sig = zeichen(st), k = fach(b), l = lauf = { reg, b, anteil: 0, x: null, punkte: 0, schluss: false }, a = art(), k0 = K, mit = trick(); fehler = ''; malen();
    let p = null;
    try {
      await laden(); weg(l); const F = window.HFHFinder, M = window.HFHFinderModell, tab = F.tabelle(A.D.cards, M.ids), O = F.plan(M.ids.length), ix = id => tab.ix.get(id), nr = L => L.map(ix).filter(i => i != null);
      p = l.pool = pool(anzahl(), daten(reg, b, st)); const [{ kern }] = await p.bereit; weg(l);   // kern = Fassung, mit der gespielt wird: Sie kann neuer sein als die von me/data.js, wenn die Seite schon länger offen ist
      const t0 = Date.now(), lv = new Uint8Array(M.ids.length); M.ids.forEach((id, i) => { lv[i] = st[id] == null ? 5 : klasse(id, st[id]); });
      const kader = F.kader(tab, nr([...k0.O]), nr(M.bank), M.haupt[reg], mit), liste = k0.liste && k0.liste[b[0]] ? F.ausListe(tab, nr(M.bank), BOSS.indexOf(b), k0.liste[b[0]]) : null;
      const R = await F.rennen({ K: tab, O, W: F.gewichte(M, reg), lv, A: kader, b: BOSS.indexOf(b), dazu: liste ? [liste] : [], helfer: helfer(p), matches: (window.HFHMeFinder.probe || {}).matches || MATCHES, seed: 7, ende: () => l.schluss || Date.now() - t0 > HOECHSTENS * .8,
        melde: f => { l.anteil = Math.max(f.anteil, Math.min(1, (Date.now() - t0) / HOECHSTENS)); l.x = inIds(f.x, M.ids); l.punkte = f.punkte; l.gespielt = f.gespielt; l.teams = f.teams; fortschritt(); } });
      const fertig = await p.gib('team', { x: R.x }); weg(l);
      merken(m => { (m[reg] = m[reg] || {})[k] = { sig, ver: kern, art: a, t: Date.now(), x: inIds(R.x, M.ids), punkte: Math.round(R.punkte), n: R.n, genau: +R.genau.toFixed(4), liste: R.dazu ? +(R.punkte / R.dazu - 1).toFixed(4) : null, ohneTrick: !!(liste && liste.a && !mit), gespielt: R.gespielt, teams: R.teams, ohne: R.ohne.map(o => [M.ids[o.i], +(Math.exp(o.d) - 1).toFixed(3)]), zeug: fertig.zeug, pruef: fertig.pruef, anteil: +fertig.anteil.toFixed(3),
        neu: [...k0.O].filter(id => A.card(id)[1] !== 'N' && !tab.ix.has(id)) }; });   // Karten, die das Modellpaket noch nicht kennt
    } catch (e) { if (!l.weg) { console.warn('Teamsuche', e); fehler = String(e && e.message || e); } }
    if (p) p.ende(); const war = lauf === l && !fehler; if (war) try { parent.HFHWin('me/finder'); } catch (e) {}   // nur gezählt (/stats/), gefragt wird schon beim Kasten darunter
    if (lauf === l) lauf = null;
    malen(); if (war && ort && ort.isConnected) ort.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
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
  const seg = (b, w) => `<div class="seg fseg" role="group" aria-label="${T('Gegner', 'Opponent')}">${BOSS.map(o => `<button type="button" data-fgeg="${o}" class="${o === b ? 'on' : ''}" aria-pressed="${o === b}"${lauf ? ' disabled' : ''}>${Gross(o)}${w && w.b === o ? ' •' : ''}</button>`).join('')}</div>`;
  // Warum dieses Team? Nur, was sich an den Karten ablesen lässt oder in der Suche gemessen wurde
  function gruende(e) {
    const x = e.x, b = x.b, teil = e.anteil ? T(`<b>${name(x.m)}</b> macht ${A.num(100 * e.anteil, 0)} % eurer Punkte. Level, Skills und Potentials bringen hier am meisten:`, `<b>${name(x.m)}</b> scores ${A.num(100 * e.anteil, 0)}% of your points. Level, skills and potentials pay off most here:`) : T(`Level, Skills und Potentials bringen bei <b>${name(x.m)}</b> am meisten:`, `Level, skills and potentials pay off most on <b>${name(x.m)}</b>:`), spec = KONTER[b], hat = id => (A.card(id)[4] || '').includes(spec[0]), vorn = [...x.s, x.li].filter(hat), geht = x.s.filter((id, k) => id !== x.e[k] && hat(id)), L = [`${teil} <a href="#" data-go="#pot/perfect/${x.m}">${T('beste Potentials', 'best potentials')}</a>`];
    if (x.a) L.push(T(`<b>Aufschlag-Trick:</b> Gib den ersten Ballwechsel absichtlich ab. Danach dreht sich dein Team einen Platz weiter, und ${name(x.e[1])} schlägt den Rest des Matches auf.`, `<b>Serve trick:</b> lose the first rally on purpose. Your team then rotates by one spot and ${name(x.e[1])} serves for the rest of the match.`));
    if (vorn.length >= AB[spec]) L.push(T(`${vorn.length} Karten mit ${Gross(spec)} in der Startaufstellung kontern den Gegner: +${PLUS[Math.min(2, vorn.length - AB[spec])]} % auf alle Punkte.`, `${vorn.length} cards with ${Gross(spec)} in the starting lineup counter the opponent: +${PLUS[Math.min(2, vorn.length - AB[spec])]}% on all points.`)
      + (geht.length ? ' ' + T(`${geht.map(name).join(', ')} ${geht.length > 1 ? 'starten' : 'startet'} dafür und ${geht.length > 1 ? 'machen' : 'macht'} dann Platz: Der Bonus bleibt das ganze Match.`, `${geht.map(name).join(', ')} ${geht.length > 1 ? 'start' : 'starts'} for that and then ${geht.length > 1 ? 'make' : 'makes'} room: the bonus stays for the whole match.`) : ''));
    const schule = {}; for (const id of [...x.s, x.li]) { const s = A.card(id)[3]; schule[s] = (schule[s] || 0) + 1; } const gross = Object.keys(schule).find(s => schule[s] >= 4); if (gross) L.push(T(`Vier Karten von ${esc(gross)}: Schul-Bonus.`, `Four cards from ${esc(gross)}: school bonus.`));
    if (x.x.length) L.push(T(`${x.x.map(name).join(', ')} ${x.x.length > 1 ? 'helfen' : 'hilft'} schon von der Bank aus.`, `${x.x.map(name).join(', ')} ${x.x.length > 1 ? 'help' : 'helps'} from the bench.`));
    if (x.z.length) L.push(T(`${name(x.z[1])} spielt nur kurz: Nach Ballwechsel ${x.r[x.z[0]]} kommt die Karte rein, nach Ballwechsel ${x.z[2]} macht sie Platz für ${name(x.e[x.z[0]])}.`, `${name(x.z[1])} only plays briefly: in after rally ${x.r[x.z[0]]}, out again for ${name(x.e[x.z[0]])} after rally ${x.z[2]}.`));
    // Punktmacher (R4 von Tanaka und Daichi): dieselbe Einstellung steht im Simulator unter „Er macht unseren …“
    const macher = x.f ? MACHER.find(id => x.s.includes(id) || x.e.includes(id) || x.z[1] === id) : 0;
    if (macher) L.push(T(`Lass ${name(macher)} euren ${x.f}. Punkt machen. Punktet die Karte selbst, hilft ihr Bonus dem ganzen Team.`, `Let ${name(macher)} score your ${x.f === 1 ? 'first' : 'second'} point. When this card scores, its bonus helps the whole team.`));
    const w = (e.ohne || []).filter(o => o[1] < -.02 && o[0] !== x.m).slice(0, 4);
    if (w.length) L.push(T('Das würde fehlen: ', 'What you would lose: ') + w.map(o => `${name(o[0])} −${A.pc(-o[1] * 100)}`).join(', ') + ' ' + T('(bestes gemessenes Team ohne diese Karte).', '(best measured team without that card).'));
    return L.length ? `<section class="fgrund"><h3>${T('Warum dieses Team?', 'Why this team?')}</h3><ul>${L.map(t => `<li>${t}</li>`).join('')}</ul></section>` : '';
  }
  // Reichen die Karten für ein ganzes Team?
  const genug = () => { const da = [...K.O].filter(id => A.card(id)[1] !== 'N'), f = da.filter(id => A.card(id)[2] !== 'Li'); return new Set(f.map(id => A.card(id)[0].split(' ')[0])).size >= 7 && da.length > f.length; };   // N-Karten kennt die Suche nicht, und jeder Spieler darf nur einmal ins Team
  // Wie viel besser als das Team aus der Liste? Beide spielen mit denselben Werten. Unter 3 % ist es Zufall
  function vergleich(e) {
    if (e.liste == null || !K.boss) return ''; const d = Math.round(100 * e.liste);
    return `<p class="fvgl">${d >= 3 ? T(`<b>+${d} %</b> gegenüber dem Team aus der Liste, beide mit denselben Werten gespielt.`, `<b>+${d}%</b> over the team from the list, both played with the same values.`)
      : d > -3 ? T('Genauso stark wie das Team aus der Liste. Etwas Besseres geben deine Karten gegen diesen Boss gerade nicht her.', 'As strong as the team from the list. Your cards have nothing better against this boss right now.')
      : e.ohneTrick ? T('Das Team aus der Liste macht mehr Punkte. Es spielt mit dem Aufschlag-Trick, der hier ausgeschaltet ist.', 'The team from the list scores more. It uses the serve trick, which is switched off here.')
      : T('Das Team aus der Liste war hier stärker. Such noch einmal und lass die Suche ganz durchlaufen.', 'The team from the list was stronger here. Search again and let it run to the end.')}</p>`;
  }
  const zeug = e => !(e.zeug || []).length ? '' : `<details class="more fzeug"><summary>${T('Potentials und Memorys', 'Potentials and memories')}</summary><p class="small muted">${T('Eigene Werte stehen drin, wo dein Konto bekannt ist. Bei allen anderen steht, womit die Karte in starken Teams am besten spielt.', 'Your own values where your account is known. For all others: what the card plays best with in strong teams.')}</p>
    <div class="ftab">${e.zeug.map(z => `<div><b>${name(z.id)}</b><span>${esc(z.sets || '–')}</span><span>${esc(z.mem || T('ohne Memory', 'no memory'))}</span></div>`).join('')}</div></details>`;
  // „Im Spiel getestet?“: welche Skills, Bonds und Memorys dieses Teams schon in echten Matches nachgewiesen sind (hub/teamtested.js)
  async function getestet(e) {
    const q = ort.querySelector('[data-ftest]'); if (!q || !e.pruef) return;
    try { await skript('/hub/teamtested.js'); } catch (f) { return; }
    const { team, D } = e.pruef; D.characters.forEach(c => { c.name = A.name(c.id); });
    if (q.isConnected) q.innerHTML = window.HFH.teamTestedHtml(team, { D, mode: 'cc', srv: K.reg, lang: A.de ? 'de' : 'en' });
  }
  function malen() {
    document.documentElement.toggleAttribute('data-rechnet', !!lauf);   // Runterziehen lädt solange nicht neu (hub/handy.js)
    if (!ort || !ort.isConnected) return;
    // regeln: gesucht, bevor im Simulator neue Regeln galten (hub/genau.js; bis zum 25.12.2026 stand die Fassung nicht dabei)
    const w = woche(), b = wahl(), e = ergebnis(b), regeln = e && (!e.ver || !!HFHGenau.old && HFHGenau.old(e.ver)), neu = e && (regeln || e.sig !== zeichen(stand()));
    const kopf = `<div class="row fkopf"><b>${w && w.b === b ? T(`Diese Woche: ${esc(w.schule)}`, `This week: ${esc(w.schule)}`) + ` <span class="muted">(${Gross(b)})</span>` : T(`Gegen ${Gross(b)}`, `Against ${Gross(b)}`)}</b>${K.boss && (!e || neu || lauf) ? '' : `<span class="sp"></span>${seg(b, w)}`}</div>`;   // unter der Liste reicht deren Boss-Wahl
    let h = '';
    if (lauf) {
      h = `<div class="fbar" role="progressbar" aria-label="${T('Fortschritt', 'Progress')}"><i></i></div><p class="small muted" data-ftext aria-live="polite">${T('Lädt den Simulator …', 'Loading the simulator …')}</p><div data-fteam></div>
        <div class="row"><button type="button" class="btn sm" data-fstop="1">${T('Reicht mir, nimm das beste bisher', 'Good enough, take the best so far')}</button><button type="button" class="btn sm" data-fstop="2">${T('Abbrechen', 'Cancel')}</button></div>`;
    } else if (!genug()) h = `<p>${T('Für ein ganzes Team braucht die Suche mindestens sieben Spieler und einen Libero. Trag auch deine SR- und R-Karten ein, sie zählen für den Konter-Bonus.', 'For a full team the search needs at least seven players and a libero. Add your SR and R cards too, they count for the counter bonus.')}</p><div class="row"><button type="button" class="btn pri" data-go="#scan/account">${T('Karten eintragen', 'Add cards')}</button></div>`;
    else if (e) {
      const x = e.x;
      h = `<div class="row"><div><div class="big">${mio(e.punkte)}</div><div class="small muted">${T('Punkte im Schnitt', 'points on average')}, ${HFHGenau.html.avg({ n: e.n, pct: e.genau })}</div></div><span class="sp"></span><button type="button" class="btn pri" data-fcc="1">▶ ${T('Im CC-Simulator öffnen', 'Open in CC simulator')}</button></div>
        ${neu ? '' : vergleich(e)}${neu ? `<p class="small warn">${regeln ? T('Seitdem gelten im Simulator neue Regeln aus echten Matches. Such noch einmal, heute kann ein anderes Team vorne liegen.', 'Since then the simulator has new rules from real matches. Search again, a different team may be ahead today.') : T('Deine Karten haben sich seitdem geändert.', 'Your cards have changed since then.')}</p>` : ''}
        <div class="fteam"><div>${feld(x)}</div><div class="fdaten"><div class="fneben">${neben(T('Hauptangreifer', 'Main scorer'), [x.m])}${neben('Libero', [x.li])}${x.x.length ? neben(T('Hilft von der Bank', 'Helps from the bench'), x.x) : ''}</div>${gruende(e)}${zeug(e)}<div data-ftest></div></div></div>
        <div class="row"><button type="button" class="btn sm" data-fgo="1">🔄 ${T('Neu suchen', 'Search again')}</button><span class="small muted">${T(`${A.num(e.teams, 0)} Teams verglichen, ${A.num(e.gespielt, 0)} Matches gespielt`, `${A.num(e.teams, 0)} teams compared, ${A.num(e.gespielt, 0)} matches played`)}</span></div>${(e.neu || []).length ? `<p class="small muted">${T('Ganz neu und noch nicht in der Suche', 'Brand new and not in the search yet')}: ${e.neu.map(name).join(', ')}</p>` : ''}`;
    } else h = `<p>${K.boss ? T('Geht es noch besser? Die Suche stellt aus deinen Karten viele Teams auf und lässt sie im Simulator spielen. Das Team oben spielt mit, und das beste bleibt übrig.', 'Can you do better? The search builds many teams from your cards and plays them in the simulator. The team above plays too, and the best one stays.') : T('Die Suche stellt aus deinen Karten viele Teams auf, lässt sie im Simulator spielen und behält das beste.', 'The search builds many teams from your cards, plays them in the simulator and keeps the best one.')}</p>
        <div class="row"><button type="button" class="btn${K.boss ? '' : ' pri'}" data-fgo="1">🔍 ${T('Bestes Team aus meinen Karten suchen', 'Find the best team from my cards')}</button><span class="small muted">${T('Rechnet auf deinem Gerät, etwa eine halbe Minute.', 'Runs on your device, about half a minute.')}</span></div>`;
    if (fehler) h = `<p class="warn small">${T('Die Suche ist abgebrochen', 'The search stopped')}: ${esc(fehler)}</p>` + h;
    const a = art(), opt = (v, t) => `<option value="${v}"${a === v ? ' selected' : ''}>${t}</option>`;
    const fuss = lauf || !genug() ? '' : `<div class="ffuss small muted"><label>${T('Gerechnet mit', 'Based on')} <select data-fart>${K.sk.size ? opt('konto', T('meinen Werten aus dem Konto', 'my account’s values')) : ''}${opt('kopie', T('einer Kopie je SP und UR', 'one copy per SP and UR'))}${opt('voll', T('voll ausgebauten Karten', 'fully built cards'))}</select></label>
      <label class="ftrick"><input type="checkbox" data-ftrick${trick() ? ' checked' : ''}><span><b>${T('Aufschlag-Trick erlauben', 'Allow the serve trick')}</b><br>${T('Den ersten Ballwechsel absichtlich abgeben. Oft stärker, aber du musst im Match daran denken.', 'Lose the first rally on purpose. Often stronger, but you have to remember it in the match.')}</span></label></div>`;
    // Ist etwas gefunden, steht es über der Liste, sonst darunter
    const L = document.getElementById('ccBest'), oben = !!e && !neu && !lauf; if (L && !!(ort.compareDocumentPosition(L) & 4) !== oben) L.parentNode.insertBefore(ort, oben ? L : L.nextSibling);
    if (L) { L.classList.toggle('zweite', oben); const k = L.querySelector('[data-cc="boss"]'); if (k) k.classList.toggle('pri', !oben); L.dataset.titel = T('Zum Vergleich: das Team aus der Liste der Bestteams', 'For comparison: the team from the list of best teams'); }
    ort.innerHTML = `<div class="box hi finder">${kopf}${h}${fuss}</div>`;
    if (lauf) fortschritt(); else if (e) getestet(e);
  }
  function fortschritt() {
    const l = lauf, t = ort && ort.querySelector('[data-ftext]'); if (!l || !t) return;
    ort.querySelector('.fbar i').style.width = Math.round(100 * l.anteil) + '%'; if (!l.x) return;
    t.innerHTML = T(`${A.num(l.gespielt, 0)} Matches gespielt, ${A.num(l.teams, 0)} Teams im Rennen. Vorne liegt gerade dieses mit rund <b>${mio(l.punkte)}</b> Punkten:`, `${A.num(l.gespielt, 0)} matches played, ${A.num(l.teams, 0)} teams in the race. In the lead with about <b>${mio(l.punkte)}</b> points:`);
    ort.querySelector('[data-fteam]').innerHTML = mini(l.x);
  }
  // Der Simulator bekommt das ganze Team mit Potentials, Memorys und Coach. Gebaut wird es im Worker, dort liegt der Kern
  async function oeffnen(knopf) {
    const b = wahl(), e = ergebnis(b); if (!e) return; knopf.disabled = true; let p = null;
    try {
      await laden(); const F = window.HFHFinder, M = window.HFHFinderModell, tab = F.tabelle(A.D.cards, M.ids);
      p = pool(1, daten(K.reg, b, stand())); await p.bereit; const f = await p.gib('team', { x: inNr(e.x, id => tab.ix.get(id)) });
      A.toCC({ s: e.x.s, e: e.x.e, li: e.x.li, id: e.x.m, best: b, bank: e.x.x }, T('Dein bestes Team', 'Your best team'), { full: f.team, opp: b, fest: art() !== 'konto' });
    } catch (f) { console.warn('Teamsuche', f); fehler = String(f && f.message || f); malen(); }
    if (p) p.ende();
    knopf.disabled = false;
  }
  function klick(e) {
    const k = e.target.closest('[data-fgo],[data-fstop],[data-fcc],[data-fgeg]'); if (!k) return;
    if (k.dataset.fgo) suchen();
    else if (k.dataset.fstop && lauf) { if (k.dataset.fstop === '2') abbrechen(); else { lauf.schluss = true; k.disabled = true; } }
    else if (k.dataset.fcc) oeffnen(k);
    else if (k.dataset.fgeg && !lauf) { if (K.waehle) K.waehle(k.dataset.fgeg[0]); else { gegner = k.dataset.fgeg; malen(); } }
  }
  function abbrechen() { const l = lauf; lauf = null; l.weg = true; if (l.pool) l.pool.ende(); malen(); }
  window.HFHMeFinder = {
    probe: null,   // {matches} für die Prüfung (tools/me/finder-test.cjs)
    los: false,    // true: beim nächsten zeig() gleich suchen (me/start.js: gerade die Karten eingetragen)
    // konto = {reg, O (Set der eigenen Karten), sicher (nur die eingetragenen, ohne „N- und R-Karten zählen als vorhanden“: so zählt der Simulator die
    // Sammlungs-Bonds), sk (Map Karte -> Summe der Skill-Stufen), boss (Boss-Typ aus dem Kasten darüber oder leer), liste ({r, p, q, b}: die Teams aus der Liste), waehle (stellt den Boss-Typ für beide Kästen um)}
    zeig(el, app, konto) {
      if (!el) { if (lauf) abbrechen(); ort = null; return; }
      const neu = ort !== el; A = app; ort = el; const alt = K; K = Object.assign({}, konto, { O: new Set([...konto.O].filter(id => A.D.cards[id])) });   // Karten, die me/data.js noch nicht kennt, zählen nicht mit
      if (alt && alt.reg !== K.reg) { gegner = null; if (lauf) abbrechen(); }
      if (neu) { el.addEventListener('click', klick); el.addEventListener('change', x => { if (x.target.matches('[data-fart]')) { merken(m => { m.art = x.target.value; }); malen(); } else if (x.target.matches('[data-ftrick]')) { merken(m => { m.trick = x.target.checked; }); malen(); } }); }
      malen(); if (window.HFHMeFinder.los) { window.HFHMeFinder.los = false; if (genug()) suchen(); }
    }
  };
})();
