// Fly High Hub – „Zwei Karten vergleichen“ (#me/compare, 23.12.2026).
// Die häufigste Frage im Discord: „Oikawa oder Kageyama – wen ziehe ich, wen baue ich auf?“
// Hier steht nur die Anzeige. WAS stimmt (Zahl + Grund) rechnet me/vergleich-kern.js, die Regeln dazu stehen dort im Kopf.
// Aufbau, Handy zuerst: zwei Karten wählen -> Urteil Club Contest | Peak -> Werte nebeneinander -> Skills auf Klick -> im Simulator testen.
// Nachgeladen wird erst auf dieser Seite: karten.js (volle Namen, Bonds, Grundwerte), reso/data.js (Stärke je Kopie), Skill-Texte erst beim Aufklappen.
(function () {
  'use strict';
  const C = window.HFHCompare, L = window.HFHReso;
  // Der letzte Vergleich gehört zum Gerät: Schlüssel mit hfh3in1: gleicht hub/account.js nicht mit dem Konto ab (sonst fragte die erste Anmeldung
  // „Welchen Stand behalten?“, nur weil am PC zwei andere Karten offen waren)
  const KEY = 'hfh3in1:cmp', REG = 'hfh3in1:cmp:reg', MARK = 'hfhme:compare', PAGE = 'me/compare';
  const POS = { S: ['Zuspieler', 'Setter'], WS: ['Außenangreifer', 'Wing Spiker'], MB: ['Mittelblocker', 'Middle Blocker'], OP: ['Diagonalspieler', 'Opposite Hitter'], Li: ['Libero', 'Libero'] };
  const OPP = { r: 'Receive', p: 'Power', q: 'Quick', b: 'Block' };
  const RAR = [['', ['Alle', 'All']], ['SP', 'SP'], ['UR', 'UR'], ['SSR', 'SSR'], ['SR', 'SR'], ['RN', 'R / N']];
  let A = null, el = null, pair = null, told = '', busy = true, lost = false;
  // Region aus einem geteilten Link: gilt nur auf dieser Seite und nur, bis der Besucher selbst umschaltet. Im Tab gemerkt, damit „Neu laden“ im Hub
  // (lädt nur den Rahmen) nicht still auf die eigene Region zurückfällt
  let region = ''; try { region = sessionStorage.getItem(REG) || ''; } catch (e) {}
  const setRegion = r => { region = r; try { if (r) sessionStorage.setItem(REG, r); else sessionStorage.removeItem(REG); } catch (e) {} };
  const open = new Set(), fill = {};   // aufgeklappte Abschnitte bleiben beim Kartenwechsel offen; fill[id] baut ihren Inhalt erst beim Öffnen

  // ---------------------------------------------------------------- Dateien, die nur diese Seite braucht
  const FILES = { karten: ['karten.js?v=1', () => window.HFHKARTEN], reso: ['../reso/data.js?v=1', () => window.RESO], plan: ['../wiki/lib/relorder.js', () => window.hfhRelIdx], texte: ['../reso/text.js?v=1', () => window.RESO_TXT] };
  const wait = {};
  const load = k => FILES[k][1]() ? Promise.resolve() : wait[k] || (wait[k] = new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = FILES[k][0]; s.onload = () => ok();
    s.onerror = () => { delete wait[k]; s.remove(); no(new Error(k)); }; document.head.append(s);
  }));
  // Kartenliste nach dem Global-Release-Plan: relorder.js braucht nur die Daten, die in me/data.js schon stehen (statt release.js mit 66 KB)
  function relData() { if (!window.HFH_REL) window.HFH_REL = { chars: (A.D.rel.chars || []).map(c => ({ id: c[0], gl: c[1], jp: c[2], r: A.card(c[0])[1] })) }; }

  // ---------------------------------------------------------------- Kleine Helfer
  const T = (d, e) => A.T(d, e), t2 = p => Array.isArray(p) ? T(p[0], p[1]) : p, esc = s => A.esc(s), nm = id => esc(A.name(id)), bn = id => `<b>${nm(id)}</b>`;
  const unit = () => A.de ? ' %' : '%', p0 = v => A.num(v, 0) + unit(), p1 = v => A.pc(v), gap = v => A.num(v, v < 9.95 ? 1 : 0) + unit(), pts = v => A.num(v, v < 9.95 ? 1 : 0);
  const c0 = v => p0(Math.min(100, v)), c1 = v => p1(Math.min(100, v));   // Team-Stärke: 100 % ist das stärkste Team, 100,5 % wäre nur Messrauschen
  const cop = n => T(`${n} ${n === 1 ? 'Kopie' : 'Kopien'}`, `${n} ${n === 1 ? 'copy' : 'copies'}`), rk = (R, n) => `R${R} (${cop(n)})`;
  const and = list => list.length < 2 ? list.join('') : list.slice(0, -1).join(', ') + T(' und ', ' and ') + list[list.length - 1];
  const jpView = () => (region || A.P.reg) === 'jp';
  const data = (reg = jpView() ? 'jp' : 'gl') => ({ D: A.D, R: window.RESO || null, reg, now: Date.now() });
  const known = id => !!A.D.cards[id];
  const full = id => (window.HFHKARTEN && window.HFHKARTEN.c[id]) || null;
  const face = (id, cls = '') => `<span class="vs-f r-${esc(A.card(id)[1])}${cls ? ' ' + cls : ''}"><img src="${A.head(id)}" alt="" width="96" height="96"></span>`;
  const pos = id => t2(POS[A.card(id)[2]] || A.card(id)[2]);

  const date = d => A.fmtDate(d).replace(/ /g, '\u00a0');   // „6. Jan. 2027“ bleibt in einer Zeile
  const glue = h => h.replace(/(\d) %/g, '$1\u00a0%').replace(/≈ (?=[\d+<])/g, '≈\u00a0').replace(/(R\d) = (?=\d)/g, '$1\u00a0=\u00a0');   // „100 %“, „≈ 77“ und „R4 = 7“ nie am Zeilenende trennen

  // ---------------------------------------------------------------- Welche zwei Karten? Link/Knopf im Wiki (Merker der Hülle) -> zuletzt gewählt -> Banner von heute
  function takeMark() {
    let raw = ''; try { raw = sessionStorage.getItem(MARK) || ''; if (raw) sessionStorage.removeItem(MARK); } catch (e) {}
    const m = /^(\d+)(?:-(\d+))?(-jp)?\|(\d+)$/.exec(raw); if (!m || Date.now() - m[4] > 60000 || !known(+m[1])) return;
    setRegion(m[3] ? 'jp' : m[2] ? 'gl' : '');   // zwei Karten im Link: dieselbe Ansicht wie beim Absender (eine Karte = Knopf im Wiki, dann die eigene)
    pair = [+m[1], m[2] && known(+m[2]) ? +m[2] : C.rival(+m[1], data())]; keep();
  }
  const keep = () => A.ls.set(KEY, pair);
  const key = () => pair.join('-') + (jpView() ? '-jp' : '');
  // Die Karten in die Adresse der Hülle schreiben (#me/compare/5501-5902): so zeigen Neuladen und „Link kopieren“ dasselbe
  function tell() { const k = key(); if (k === told) return; try { const S = window.parent !== window && window.parent.HFHShell; if (S && S.extra) { S.extra(PAGE, k); told = k; } } catch (e) {} }
  function link() { const o = /^https?:/.test(location.origin) ? location.origin : 'https://fly-high-hub.pages.dev'; return `${o}/${PAGE}/?a=${pair[0]}&b=${pair[1]}${jpView() ? '&r=jp' : ''}`; }

  // ---------------------------------------------------------------- Sätze: Gründe und Einschränkungen aus dem Kern
  function reason(w, v, x) {
    const other = id => id === v.a ? v.b : v.a, at = (s, id) => id === v.a ? s.a : s.b, boss = o => and(o.map(k => OPP[k]));
    const span = r => r.from === r.to ? 'R' + r.from : r.to === r.from + 1 ? and(['R' + r.from, 'R' + r.to]) : T(`R${r.from} bis R${r.to}`, `R${r.from} to R${r.to}`);   // „R1“, „R2 und R3“, „R1 bis R4“
    const on = r => r.id ? T(`Auf ${span(r)} ist ${bn(r.id)} besser: ${c0(at(r.at, r.id))} gegen ${c0(at(r.at, other(r.id)))}.`, `At ${span(r)} ${bn(r.id)} is better: ${c0(at(r.at, r.id))} vs ${c0(at(r.at, other(r.id)))}.`)
      : T(`Auf ${span(r)} sind beide gleich gut.`, `At ${span(r)} both are equally good.`);
    switch (w.k) {
      // Club Contest
      case 'main': return T(`${bn(w.id)} ist Hauptangreifer${w.share ? ` und macht ${p0(w.share)} der Punkte seines Teams` : ''}, ${bn(other(w.id))} unterstützt nur.`,
        `${bn(w.id)} is the main attacker${w.share ? ` and scores ${p0(w.share)} of his team’s points` : ''}, ${bn(other(w.id))} only supports.`);
      case 'twin': return T(`Im Team von ${bn(w.id)} fehlt ${bn(w.by)}: Beide sind derselbe Spieler, nur einer darf aufs Feld.`, `${bn(w.id)}’s team has to do without ${bn(w.by)}: both are the same player and only one may play.`);
      case 'add': { const drop = w.lo[0] - w.lo[1] >= 1;
        return (x.kind === 'equal' ? T(`${bn(w.id)} ist wichtiger. `, `${bn(w.id)} matters more. `) : '') + T(`Ohne ihn (N-Karte auf seinem Platz) fällt sein Team von ${c0(w.hi[0])} auf ${c0(w.hi[1])}, ${drop ? `ohne ${bn(w.other)} nur von ${c0(w.lo[0])} auf ${c0(w.lo[1])}` : `ohne ${bn(w.other)} bleibt es gleich stark`}.`,
          `Without him (an N card in his spot) his team drops from ${c0(w.hi[0])} to ${c0(w.hi[1])}, ${drop ? `without ${bn(w.other)} only from ${c0(w.lo[0])} to ${c0(w.lo[1])}` : `without ${bn(w.other)} it stays just as strong`}.`); }
      case 'top': return T(`${bn(w.id)} spielt in ${w.n === w.of ? `allen ${w.of}` : `${w.n} der ${w.of}`} stärksten Teams (eins je Boss-Typ), ${bn(other(w.id))} in ${w.other || 'keinem'}.`, `${bn(w.id)} plays in ${w.n === w.of ? `all ${w.of}` : `${w.n} of the ${w.of}`} strongest teams (one per boss type), ${bn(other(w.id))} in ${w.other || 'none'}.`);
      case 'idle': return w.ids.length > 1 ? T('Beide sind in ihrem Team austauschbar: Mit einer N-Karte auf dem Platz ist es fast genauso stark.', 'Both are replaceable in their teams: with an N card in the spot they are almost as strong.')
        : T(`${bn(w.ids[0])} selbst ist austauschbar: Mit einer N-Karte auf seinem Platz ist das Team fast genauso stark.`, `${bn(w.ids[0])} himself is replaceable: with an N card in his spot the team is almost as strong.`);
      case 'always': return T(`${bn(x.win)} ist schon mit einer Kopie (R1) vorn und bleibt es auf jeder Resonanz-Stufe.`, `${bn(x.win)} is ahead from the first copy (R1) and stays ahead on every resonance step.`);
      case 'lead': return T(`Den Vorsprung holt er vor allem gegen ${OPP[w.opp]}-Bosse: ${c0(w.at[0])} gegen ${c0(w.at[1])}.`, `Most of the lead comes against ${OPP[w.opp]} bosses: ${c0(w.at[0])} vs ${c0(w.at[1])}.`);
      case 'from': return T(`Erst ab ${rk(w.R, w.n)}.`, `Only from ${rk(w.R, w.n)}.`) + w.runs.map(r => ' ' + on(r)).join('');
      case 'even': return T(`Den Unterschied merkst du erst ab ${rk(w.R, w.n)}. Bis R${w.upTo} sind beide gleich gut.`, `You only notice the difference from ${rk(w.R, w.n)}. Up to R${w.upTo} both are equally good.`);
      case 'low': { const L = w.runs.filter(r => r.id), r = L[0];
        return L.length > 1 || r.from > 1 ? L.map(on).join(' ') + (L.length < w.runs.length ? T(' Sonst sind beide gleich gut.', ' Otherwise both are equally good.') : '')
          : T(`Mit wenigen Kopien ist ${bn(r.id)} besser: R1 ${c0(at(r.at, r.id))} gegen ${c0(at(r.at, other(r.id)))}.`, `With few copies ${bn(r.id)} is better: R1 ${c0(at(r.at, r.id))} vs ${c0(at(r.at, other(r.id)))}.`) + (r.to > 1 ? T(` Das gilt bis R${r.to}.`, ` That holds up to R${r.to}.`) : ''); }
      case 'boss': return T(`Gegen ${boss(w.opp)} ist ${bn(w.id)} besser${w.opp.length === 1 ? `: ${c0(w.at[0][0])} gegen ${c0(w.at[0][1])}` : ''}.`, `Against ${boss(w.opp)} ${bn(w.id)} is better${w.opp.length === 1 ? `: ${c0(w.at[0][0])} vs ${c0(w.at[0][1])}` : ''}.`);
      case 'bosses': { const s = [[v.a, w.a], [v.b, w.b]].filter(q => q[1].length); return s.length > 1 ? T(`${bn(v.a)} ist besser gegen ${boss(w.a)}, ${bn(v.b)} gegen ${boss(w.b)}.`, `${bn(v.a)} is better against ${boss(w.a)}, ${bn(v.b)} against ${boss(w.b)}.`)
        : T(`Gegen ${boss(s[0][1])} ist ${bn(s[0][0])} etwas besser.`, `Against ${boss(s[0][1])} ${bn(s[0][0])} is slightly better.`); }
      case 'person': return T('Beide sind derselbe Spieler: Nur einer von ihnen darf in dein Team.', 'Both are the same player: only one of them can be in your team.');
      case 'both': return w.all ? T('Kein Entweder-oder: Am stärksten sind beide zusammen in einem Team.', 'No either-or: both are at their best together in one team.') : w.team ? T(`Kein Entweder-oder: Im besten Team von ${bn(w.team)} sind beide dabei.`, `No either-or: ${bn(w.team)}’s best team uses both.`)
        : T(`Kein Entweder-oder: ${w.n} der ${w.of} Teams ${w.n === 1 ? 'setzt' : 'setzen'} beide ein${w.best.length ? `, darunter ihr bestes ${w.best.length > 1 ? 'in Abwehr und Angriff' : w.best[0] === 'def' ? 'in der Abwehr' : 'im Angriff'}` : ''}.`,
          `No either-or: ${w.n} of the ${w.of} teams ${w.n === 1 ? 'plays' : 'play'} both${w.best.length ? `, including their best one on ${w.best.length > 1 ? 'defense and attack' : w.best[0] === 'def' ? 'defense' : 'attack'}` : ''}.`);
      // Peak
      case 'count': return T(`${bn(w.id)} spielt in ${w.n} der ${w.of} gemessenen Teams, ${bn(other(w.id))} in ${w.other}.`, `${bn(w.id)} plays in ${w.n} of the ${w.of} measured teams, ${bn(other(w.id))} in ${w.other}.`);
      case 'need': return T(`${bn(w.id)} braucht ${rk(w.R, w.n)}: Mit nur einer Kopie verliert sein Team ≈ ${A.num(w.loss, 0)} Punkte Siegquote.`, `${bn(w.id)} needs ${rk(w.R, w.n)}: with a single copy his team loses ≈${A.num(w.loss, 0)} points of win rate.`);
      case 'early': return T(`${and(w.ids.map(bn))} ${w.ids.length > 1 ? 'starten nur und gehen' : 'startet nur und geht'} nach 1–2 Ballwechseln wieder raus.`, `${and(w.ids.map(bn))} only ${w.ids.length > 1 ? 'start and leave' : 'starts and leaves'} again after 1–2 rallies.`);
      case 'thin': { const both = w.sides.length > 1, def = w.sides[0] === 'def';
        return T(`${bn(w.id)} steht ${both ? 'in Abwehr und Angriff' : def ? 'in der Abwehr' : 'im Angriff'} nur in einem gemessenen Team. Er kann also unterschätzt sein.`, `${bn(w.id)} is in only one measured ${both ? 'team per side' : def ? 'defense team' : 'attack team'}, so he may be underrated.`); }
      case 'late': return T(`${bn(w.id)} ist erst seit ${date(w.date)} in Global. Viele dieser Teams sind älter, er kann also unterschätzt sein.`, `${bn(w.id)} only came to Global on ${date(w.date)}. Many of these teams are older, so he may be underrated.`);
    }
    return '';
  }
  // Nicht alles auf einmal: die zwei stärksten Gründe, dazu höchstens zwei Einschränkungen (Kopien vor allem anderen; die Boss-Typen stehen ja unten als Balken)
  const RANK = { from: 1, even: 1, low: 1, late: 1, thin: 1, early: 2, person: 3, both: 4, boss: 5, bosses: 5 };
  const points = (v, x) => { const but = (x.but || []).slice().sort((p, q) => RANK[p.k] - RANK[q.k]).slice(0, 2);
    const li = (x.why || []).slice(0, 2).map(w => `<li>${reason(w, v, x)}</li>`).concat(but.map(w => `<li class="but${w.k === 'both' ? ' plus' : ''}">${reason(w, v, x)}</li>`)); return li.length ? `<ul class="vs-why">${li.join('')}</ul>` : ''; };

  // ---------------------------------------------------------------- Das Urteil: ein Kasten je Modus
  const side = (v, id) => id === v.a ? 'a' : 'b';
  const top1 = (v, id, tag, num, small, cls = ' good') => `<div class="vs-w ${side(v, id)}">${face(id)}<p class="vs-t"><b>${nm(id)}</b><span>${tag}</span></p><p class="vs-n${cls}"><b>${num}</b><small>${small}</small></p></div>`;
  const top2 = (v, head, sub, num) => `<div class="vs-w two"><span class="vs-ff">${face(v.a)}${face(v.b)}</span><p class="vs-t"><b>${head}</b><span>${sub}</span></p>${num ? `<p class="vs-n"><b>${num}</b></p>` : ''}</div>`;
  const jobs = rows => `<ul class="vs-jobs">${rows.map(r => `<li class="${r.s}">${face(r.id)}<p><b>${nm(r.id)}</b> <span>${r.job}</span><small>${r.text}</small></p></li>`).join('')}</ul>`;
  const missing = (m) => m.why === 'soon' ? (m.date ? T(`${bn(m.id)} ist noch nicht in Global. ${m.how === 'est' ? 'Geschätzt' : 'Geplant'}: ${m.how === 'est' ? '≈ ' : ''}${date(m.date)}.`, `${bn(m.id)} is not in Global yet. ${m.how === 'est' ? 'Estimated' : 'Planned'}: ${m.how === 'est' ? '≈' : ''}${date(m.date)}.`) : T(`${bn(m.id)} ist noch nicht in Global.`, `${bn(m.id)} is not in Global yet.`))
    : m.why === 'new' ? T(`${bn(m.id)} ist neu in Global und dort noch nicht gemessen.`, `${bn(m.id)} is new in Global and not measured there yet.`)
    : m.why === 'low' ? T(`${bn(m.id)} ist eine ${esc(A.card(m.id)[1])}-Karte. Die werden für Club Contest nicht gemessen.`, `${bn(m.id)} is an ${esc(A.card(m.id)[1])} card. Those are not measured for Club Contest.`) : T(`${bn(m.id)} ist nicht gemessen.`, `${bn(m.id)} has not been measured.`);
  // Liegt der Unterschied nur auf einer Seite, sagt das die Einheit
  const ptsOf = x => x.sides.length > 1 ? T('Punkte Siegquote', 'points win rate') : x.sides[0] === 'def' ? T('Punkte in der Abwehr', 'points on defense') : T('Punkte im Angriff', 'points on attack');
  // Ergebnis der JP-Messung in einem Halbsatz, wenn Global noch nichts sagen kann
  const inJp = J => { const W = J.win, big = J.pct != null ? '+' + gap(J.pct) : J.pts != null ? T('≈ +', '≈+') + pts(J.pts) + ' ' + ptsOf(J) : '';
    return J.kind === 'better' ? T(`${bn(W)} ist dort besser, ${big}.`, `${bn(W)} is better there, ${big}.`) : J.kind === 'equal' ? T('Dort sind beide gleich gut.', 'Both are equally good there.') + (J.only && J.only.length ? ' ' + T(`${J.only[0].side === 'atk' ? 'Im Angriff' : 'In der Abwehr'} wird nur ${bn(J.only[0].id)} eingesetzt.`, `On ${J.only[0].side === 'atk' ? 'attack' : 'defense'} only ${bn(J.only[0].id)} is used.`) : '') : J.kind === 'only' ? T(`Dort steht nur ${bn(W)} in einem gemessenen Team.`, `There only ${bn(W)} is in a measured team.`)
      : J.kind === 'split' ? T(`Dort ist ${bn(J.def)} in der Abwehr besser, ${bn(J.atk)} im Angriff.`, `There ${bn(J.def)} is better on defense, ${bn(J.atk)} on attack.`) : T('Dort haben beide verschiedene Aufgaben.', 'There they have different jobs.'); };
  function noneBox(v, x) {
    return top2(v, T('Noch nicht vergleichbar', 'Can’t compare yet'), T('Es fehlt eine Messung, und geraten wird hier nicht.', 'A measurement is missing, and this page does not guess.')) + `<ul class="vs-why">${(x.miss.length > 1 && x.miss.every(m => m.why === 'low') ? [T('Karten unter SR (R und N) werden für Club Contest nicht gemessen.', 'Cards below SR (R and N) are not measured for Club Contest.')] : x.miss.map(missing)).map(t => `<li class="but">${t}</li>`).join('')}</ul>`
      + (x.jp ? `<div class="vs-jp"><p><b>${T('In JP schon gemessen:', 'Already measured in JP:')}</b> ${inJp(x.jp)}</p><button type="button" class="btn sm" data-reg="jp">${T('JP-Vergleich ansehen', 'See the JP comparison')}</button></div>` : '');
  }

  const JOB = { main: ['Hauptangreifer', 'main attacker'], set: ['Zuspieler', 'setter'], lib: ['Libero', 'libero'], help: ['Unterstützer', 'support'] };
  function ccJob(f, s) {
    const need = f.job === 'main' ? T('Für dich, wenn ein Hauptangreifer fehlt.', 'Yours if you lack a main attacker.') : f.job === 'set' ? T('Für dich, wenn ein Zuspieler fehlt.', 'Yours if you lack a setter.')
      : f.job === 'lib' ? T('Für dich, wenn ein Libero fehlt.', 'Yours if you lack a libero.') : T('Für dich, wenn dein Hauptangreifer Hilfe braucht.', 'Yours if your main attacker needs support.');
    const does = f.job === 'main' && f.share ? T(` Er macht ${p0(f.share)} der Punkte seines Teams.`, ` He scores ${p0(f.share)} of his team’s points.`) : f.add >= 1 ? T(` Ohne ihn fällt sein Team von ${c0(f.v)} auf ${c0(f.v - f.add)}.`, ` Without him his team drops from ${c0(f.v)} to ${c0(f.v - f.add)}.`)
      : T(' Sein Team ist mit einer N-Karte auf seinem Platz fast genauso stark.', ' His team is almost as strong with an N card in his spot.');
    return { id: f.id, s, job: t2(JOB[f.job]) + (f.job === 'help' ? ` (${esc(A.card(f.id)[2])})` : ''), text: need + does };
  }
  function ccBox(v) {
    const x = v.cc, X = x.win === v.a ? v.b : v.a; let h;
    if (x.kind === 'none') return noneBox(v, x);
    if (x.kind === 'role') h = top2(v, T('Verschiedene Aufgaben', 'Different jobs'), T('Nicht „wer ist besser?“, sondern „was fehlt deinem Team?“', 'Not “who is better?” but “what does your team need?”')) + jobs([ccJob(x.a, 'a'), ccJob(x.b, 'b')])
      + `<p class="vs-s">${x.pct >= C.EPS.cc ? T(`Das beste Team mit ${bn(x.a.v > x.b.v ? v.a : v.b)} macht ${gap(x.pct)} mehr Score als das mit ${bn(x.a.v > x.b.v ? v.b : v.a)}.`, `The best team with ${bn(x.a.v > x.b.v ? v.a : v.b)} scores ${gap(x.pct)} more than the one with ${bn(x.a.v > x.b.v ? v.b : v.a)}.`) : T('Ihre besten Teams sind gleich stark.', 'Their best teams are equally strong.')}</p>`;
    else if (x.kind === 'equal') h = top2(v, T('Gleich gut', 'Equally good'), T('Unterschied unter 1 %', 'less than 1% apart'), '≈') + `<p class="vs-s">${x.pct < 0.05 ? T('Das beste Team mit dem einen ist genauso stark wie das beste Team mit dem anderen.', 'The best team with the one is just as strong as the best team with the other.')
      : T(`Ihre besten Teams liegen nur ${x.pct < 0.95 ? '' : 'knapp '}${gap(x.pct)} auseinander. So genau misst der Simulator nicht.`, `Their best teams are ${x.pct < 0.95 ? 'only' : 'just under'} ${gap(x.pct)} apart. The simulator is not that precise.`)}</p>`;
    else h = top1(v, x.win, T('besser im Club Contest', 'better in Club Contest'), '+' + gap(x.pct), T('mehr Score', 'more score')) + `<p class="vs-s">${T(`Das beste Team mit ihm macht <b>${gap(x.pct)} mehr Score</b> als das beste Team mit ${bn(X)}.`, `The best team with him scores <b>${gap(x.pct)} more</b> than the best team with ${bn(X)}.`)}</p>`;
    return h + points(v, x) + `<p class="vs-base">${T('Jede Karte in ihrem eigenen besten Team, je 1.000 Matches, alles voll ausgebaut (± 0,5 %).', 'Each card in its own best team, 1,000 matches each, everything maxed (±0.5%).')}</p>`;
  }

  const holds = k => k === 'def' ? T('Abwehr hält', 'Defense holds') : T('Angriff gewinnt', 'Attack wins'), wr = v => T('≈ ', '≈') + p0(v);
  // Steht einer von beiden auf einer Seite in keinem Team, sagt der letzte Satz das (stünde er vorn, bezöge sich „Sein bestes Team“ auf den Falschen)
  function peakSay(v, x, W, X) {
    const half = k => W[k].sc == null || X[k].sc == null;
    return C.SIDES.filter(k => W[k].sc != null || X[k].sc != null).sort((p, q) => half(p) - half(q)).map(k => { const w = W[k].sc, o = X[k].sc;
      if (half(k)) { const miss = w == null ? W : X; return T(`${bn(miss.id)} steht in keinem ${k === 'def' ? 'Abwehr' : 'Angriffs'}-Team.`, `${bn(miss.id)} is in no ${k === 'def' ? 'defense' : 'attack'} team.`); }
      return k === 'def' ? T(`Sein bestes Abwehr-Team hält <b>${wr(w)}</b> der Angriffe, das mit ${bn(X.id)} ${wr(o)}.`, `His best defense team holds <b>${wr(w)}</b> of attacks, the one with ${bn(X.id)} ${wr(o)}.`)
        : T(`Sein bestes Angriffs-Team gewinnt <b>${wr(w)}</b>, das mit ${bn(X.id)} ${wr(o)}.`, `His best attack team wins <b>${wr(w)}</b>, the one with ${bn(X.id)} ${wr(o)}.`); }).join(' '); }
  const peakJob = (v, f) => { const n = f.def.n + f.atk.n, use = C.SIDES.filter(k => f[k].sc != null).map(k => (k === 'def' ? T('Abwehr hält ', 'defense holds ') : T('Angriff gewinnt ', 'attack wins ')) + wr(f[k].sc));
    return { id: f.id, s: side(v, f.id), job: pos(f.id), text: n ? T(`In ${n} der ${v.peak.teams} gemessenen Teams: `, `In ${n} of the ${v.peak.teams} measured teams: `) + use.join(', ') + '.' : T(`In keinem der ${v.peak.teams} gemessenen Teams.`, `In none of the ${v.peak.teams} measured teams.`) }; };
  function peakBox(v) {
    const x = v.peak, F = id => id === v.a ? x.a : x.b, X = x.win === v.a ? v.b : v.a; let h;
    if (x.kind === 'none') {
      if (x.miss.every(m => m.why === 'no')) return top2(v, T('Nicht vergleichbar', 'Can’t compare'), T('Für Peak fehlt die Messung.', 'There is no Peak measurement.')) + `<p class="vs-s">${T(`Keiner von beiden steht in einem der ${x.teams} gemessenen Teams. Wer in Peak besser ist, lässt sich deshalb nicht sagen.`, `Neither of them is in one of the ${x.teams} measured teams, so nobody can say who is better in Peak.`)}</p>`;
      return noneBox(v, x);
    }
    if (x.kind === 'role' || (x.kind === 'only' && x.role)) h = top2(v, T('Verschiedene Aufgaben', 'Different jobs'), T('Schau, was deinem Team fehlt.', 'Look at what your team is missing.')) + jobs([peakJob(v, x.a), peakJob(v, x.b)]);
    else if (x.kind === 'only') { const f = F(x.win), n = f.def.n + f.atk.n; h = top1(v, x.win, T('spielt in Peak-Teams', 'plays in Peak teams'), `${n}/${x.teams}`, T('Teams', 'teams'), '') + `<p class="vs-s">${T(`Er steht in <b>${n} der ${x.teams} gemessenen Teams</b>, ${bn(X)} in keinem.`, `He is in <b>${n} of the ${x.teams} measured teams</b>, ${bn(X)} in none.`)}</p>`; }
    else if (x.kind === 'split') h = top2(v, T('Kommt auf die Seite an', 'Depends on the side'), T('Abwehr und Angriff sind in Peak zwei Teams.', 'Defense and attack are two teams in Peak.')) + jobs([['def', x.def], ['atk', x.atk]].map(([k, id]) => { const o = id === v.a ? v.b : v.a, a = F(id)[k].sc, b = F(o)[k].sc;
      return { id, s: side(v, id), job: k === 'def' ? T('für die Abwehr', 'for defense') : T('für den Angriff', 'for attack'), text: b == null ? T(`Bestes Team ${wr(a)}. ${bn(o)} spielt dort in keinem.`, `Best team ${wr(a)}. ${bn(o)} is in none there.`) : T(`Bestes Team ${wr(a)}, mit ${bn(o)} ${wr(b)}.`, `Best team ${wr(a)}, with ${bn(o)} ${wr(b)}.`) }; }));
    else if (x.kind === 'equal') h = (x.only.length ? top2(v, x.only[0].side === 'atk' ? T('In der Abwehr gleich gut', 'Equally good on defense') : T('Im Angriff gleich gut', 'Equally good on attack'),
        T(`${x.only[0].side === 'atk' ? 'Im Angriff' : 'In der Abwehr'} wird nur ${nm(x.only[0].id)} eingesetzt.`, `On ${x.only[0].side === 'atk' ? 'attack' : 'defense'} only ${nm(x.only[0].id)} is used.`)) : top2(v, T('Gleich gut', 'Equally good'), T('Unterschied unter 1 Punkt', 'less than 1 point apart'), '≈')) + `<p class="vs-s">${C.SIDES.filter(k => x.a[k].sc != null || x.b[k].sc != null).map(k => x.a[k].sc != null && x.b[k].sc != null ? `${holds(k)} ${wr(x.a[k].sc)}${Math.round(x.a[k].sc) === Math.round(x.b[k].sc) ? T(' mit beiden', ' with both') : T(' und ', ' and ') + wr(x.b[k].sc)}` : T(`${holds(k)} ${wr(x.a[k].sc || x.b[k].sc)} (nur mit ${nm(x.a[k].sc != null ? v.a : v.b)})`, `${holds(k)} ${wr(x.a[k].sc || x.b[k].sc)} (only with ${nm(x.a[k].sc != null ? v.a : v.b)})`)).join(' · ')}</p>`;
    else h = top1(v, x.win, T('besser in Peak', 'better in Peak'), T('≈ +', '≈+') + pts(x.pts), ptsOf(x)) + `<p class="vs-s">${peakSay(v, x, F(x.win), F(X))}</p>`;
    return h + points(v, x) + `<p class="vs-base">${T('Bestes gemessenes Team, in dem die Karte spielt, 96 Matches je Gegner, alles voll ausgebaut.', 'Best measured team that plays the card, 96 matches per opponent, everything maxed.')}</p>`;
  }

  // ---------------------------------------------------------------- Werte nebeneinander: links A, Mitte Name der Zeile, rechts B. Die bessere Seite trägt ein ✓ (nicht nur Farbe)
  const cell = (s, x, win) => `<td class="${s}${win === s ? ' w' : ''}">${x == null || x === '' ? '<span class="muted">–</span>' : x}${win === s ? `<i class="ok" role="img" aria-label="${T('besser', 'better')}">✓</i>` : ''}</td>`;
  const row = (label, x, y, win = '') => `<tr>${cell('a', x, win)}<th scope="row">${label}</th>${cell('b', y, win)}</tr>`;
  const cap = t => `<tr class="cap"><td colspan="3">${t}</td></tr>`;
  // Balken wachsen von der Mitte nach außen, immer ab 0
  const bar = (s, q, max, win, f) => `<td class="${s}${win === s ? ' w' : ''}">${q == null ? '<span class="muted">–</span>' : `<span class="vs-b"><span class="n">${f(q)}</span><span class="t"><i style="width:${Math.max(2, Math.min(100, 100 * q / max))}%"></i></span></span>`}${win === s ? `<span class="sr">${T('besser', 'better')}</span>` : ''}</td>`;
  const bars = (label, x, y, max, win, f) => `<tr class="bars">${bar('a', x, max, win, f)}<th scope="row">${label}</th>${bar('b', y, max, win, f)}</tr>`;
  const table = (v, title, rows) => `<table class="vs-tb">${title ? `<caption>${title}</caption>` : ''}<thead><tr><th class="a" scope="col"><i class="mk"></i>${nm(v.a)}</th><td aria-hidden="true">vs</td><th class="b" scope="col">${nm(v.b)}<i class="mk"></i></th></tr></thead><tbody>${rows.join('')}</tbody></table>`;
  const more = (x, y, by) => x == null || y == null ? '' : x - y >= by ? 'a' : y - x >= by ? 'b' : '';
  const need = n => n ? `R${n.R} <small>· ${cop(n.n)}</small>` : null;

  function ccValues(v) {
    const { a, b, kind, steps } = v.cc; if (!a || !b) return '';   // nur einer gemessen: eine halbe Tabelle hilft niemandem, das Urteil sagt es schon
    const tag = f => `<span class="tier t-${esc(f.tier)}">${f.tier === 'L' ? 'Li' : esc(f.tier)}</span>`, own = f => f.share == null ? null : p0(f.share), duel = kind !== 'role';
    const rows = [row(T('Rang', 'Tier'), tag(a), tag(b)), row(T('Bestes Team', 'Best team'), c1(a.v), c1(b.v), duel && v.cc.win ? side(v, v.cc.win) : ''), row(T('Beitrag', 'Contribution'), '+' + p1(a.add), '+' + p1(b.add), duel ? more(a.add, b.add, C.EPS.add) : '')];
    if (Math.max(a.share || 0, b.share || 0) >= 10) rows.push(row(T('Eigene Punkte', 'Own points'), own(a), own(b)));
    if (a.need || b.need) rows.push(row(T('Gut ab', 'Good from'), need(a.need), need(b.need), duel && a.need && b.need ? more(b.need.R, a.need.R, 1) : ''));
    rows.push(cap(T('Gegen jeden Boss-Typ, in % des stärksten Teams', 'Against each boss type, in % of the strongest team')));
    C.OPP.forEach(o => { const x = a.per[o], y = b.per[o]; rows.push(bars(OPP[o], x, y, 100, duel && x != null && y != null && C.apart(x, y) >= C.EPS.boss ? (x > y ? 'a' : 'b') : '', q => A.num(Math.min(100, q), 0))); });
    const pv = f => f.steps && f.steps.map(s => Math.min(100, s.v));
    return `<section class="box vs-box">${table(v, '🏐 Club Contest', rows)}${ladder(v, pv(a), pv(b), a.steps || b.steps, 'cc', steps)}${teams('cc', v, [a, b].map(f => [{ t: f, sc: c1(f.v) + T(' des stärksten Teams', ' of the strongest team') }]))}</section>`;
  }
  function peakValues(v) {
    const x = v.peak, { a, b } = x, has = f => C.SIDES.some(k => f[k].sc != null); if (x.kind === 'none' || (!has(a) && !has(b))) return '';
    const duel = x.kind !== 'role' && !x.role, n = f => f.def.n + f.atk.n, sc = (f, k) => f[k].sc == null ? null : wr(f[k].sc), wins = k => !duel ? '' : a[k].sc != null && b[k].sc == null ? 'a' : a[k].sc == null && b[k].sc != null ? 'b' : more(a[k].sc, b[k].sc, C.EPS.peak);
    const rows = [row(holds('def'), sc(a, 'def'), sc(b, 'def'), wins('def')), row(holds('atk'), sc(a, 'atk'), sc(b, 'atk'), wins('atk')),
      row(T('In den Teams', 'In teams'), `${n(a)} <small>${T('von', 'of')} ${x.teams}</small>`, `${n(b)} <small>${T('von', 'of')} ${x.teams}</small>`, !duel ? '' : n(a) >= 2 * n(b) && n(a) > 1 ? 'a' : n(b) >= 2 * n(a) && n(b) > 1 ? 'b' : '')];
    if (a.need || b.need) rows.push(row(T('Gut ab', 'Good from'), need(a.need), need(b.need), duel && a.need && b.need ? more(b.need.R, a.need.R, 1) : ''));
    const S = f => f.steps && f.steps.map(s => s.dw), st = f => C.SIDES.filter(k => f[k].team).map(k => ({ t: f[k].team, sc: holds(k) + ' ' + wr(f[k].sc) }));
    return `<section class="box vs-box">${table(v, '⛰️ Peak', rows)}${ladder(v, S(a), S(b), a.steps || b.steps, 'peak')}${teams('peak', v, [st(a), st(b)])}</section>`;
  }

  // Leiter R1…R6: Kurve für beide, darunter dieselben Zahlen als Tabelle (niemand muss Werte aus der Kurve ablesen). A = Linie mit Kreisen, B = Linie mit Quadraten
  function ladder(v, pa, pb, st, mode, cmp) {
    if (!st || (!pa && !pb)) return '';
    const cc = mode === 'cc', all = [].concat(pa || [], pb || []), hi = Math.max(cc ? 100 : 0, ...all), min = Math.min(...all), stp = hi - min > 60 ? 25 : hi - min > 24 ? 20 : hi - min > 9 ? 10 : 5, top = Math.floor(hi / stp) * stp, lo = Math.min(top - 2 * stp, Math.floor((min - stp / 5) / stp) * stp);
    const y = q => 6 + 88 * (hi - q) / (hi - lo), X = i => (i + .5) * 100, grid = []; for (let g = top; g >= lo; g -= stp) grid.push(g);
    const line = (P, s) => P ? `<polyline class="${s}" points="${P.map((q, i) => X(i) + ',' + y(q)).join(' ')}"/>` : '', dots = (P, s) => P ? P.map((q, i) => `<i class="mk ${s}" style="left:${X(i) / 6}%;top:${y(q)}%"></i>`).join('') : '';
    const val = q => cc ? A.num(q, 0) : Math.round(q) === 0 ? '0' : (q < 0 ? '−' : '+') + A.num(Math.abs(q), 0), win = i => cmp ? (cmp[i].win ? side(v, cmp[i].win) : '') : '';
    const tr = (P, s, id) => P ? `<tr class="${s}"><th scope="row"><i class="mk"></i><span class="sr">${nm(id)}</span></th>${P.map((q, i) => `<td class="${win(i) === s ? 'w' : ''}">${val(q)}</td>`).join('')}</tr>` : '';
    const tip = i => `R${st[i].R} · ${cop(st[i].n)}: ` + [[pa, v.a], [pb, v.b]].filter(q => q[0]).map(q => `${A.name(q[1])} ${cc ? p1(q[0][i]) : val(q[0][i])}`).join(' · ');
    return `<div class="vs-lad"><h3>${T('Wie viele Kopien brauchst du?', 'How many copies do you need?')}</h3><p>${cc ? T('Stärke seines besten Teams in %. Zwei Kopien mehr sind eine Resonanz-Stufe (R) mehr.', 'Strength of his best team in %. Two more copies are one more resonance step (R).')
      : T('So viele Punkte Siegquote verliert sein Team mit weniger Kopien.', 'How many points of win rate his team loses with fewer copies.')}</p>
      <div class="vs-ch" aria-hidden="true">${grid.map(g => `<b style="top:${y(g)}%"><span>${val(g)}</span></b>`).join('')}<div class="in"><svg viewBox="0 0 600 100" preserveAspectRatio="none">${line(pb, 'b')}${line(pa, 'a')}</svg>${dots(pb, 'b')}${dots(pa, 'a')}${st.map((s, i) => `<u title="${esc(tip(i))}" style="left:${i / .06}%"></u>`).join('')}</div></div>
      <table class="vs-lt"><thead><tr><th></th>${st.map(s => `<th scope="col">R${s.R}</th>`).join('')}</tr></thead><tbody><tr class="c"><th scope="row">${T('Kopien', 'Copies')}</th>${st.map(s => `<td>${s.n}</td>`).join('')}</tr>${tr(pa, 'a', v.a)}${tr(pb, 'b', v.b)}</tbody></table>
      ${pa && pb ? '' : `<p class="vs-base">${T(`Für ${nm(pa ? v.b : v.a)} ist das nicht gemessen.`, `Not measured for ${nm(pa ? v.b : v.a)}.`)}</p>`}</div>`;
  }
  const fold = (id, label, inner) => { fill[id] = inner; return `<details class="more vs-fold" data-fold="${id}"${open.has(id) ? ' open' : ''}><summary>${label}</summary><div class="vs-in">${open.has(id) ? inner() : ''}</div></details>`; };
  const refill = id => { const b = el.querySelector(`[data-fold="${id}"] .vs-in`); if (b) b.innerHTML = glue(fill[id]()); };
  // Die gemessenen Teams je Karte. Beide im selben Team (z. B. Korai und Hirugami): einmal zeigen, mit beiden markiert
  const teams = (mode, v, L2) => fold('t-' + mode, T('Die Teams dahinter ansehen', 'See the teams behind this'), () => {
    const mark = (h, id, s) => h.split(`title="${nm(id)}"`).join(`title="${nm(id)}" data-me="${s}"`), print = t => [t.s, t.e, t.li].join('|'), same = L2.every(l => l && l.length === 1) && print(L2[0][0].t) === print(L2[1][0].t);
    const one = (q, ids) => `<p class="small"><b>${q.sc}</b></p>${ids.reduce((h, id) => mark(h, id, side(v, id)), A.teamHtml(q.t.s, q.t.e, q.t.li, null, { bench: mode === 'cc' ? q.t.bench : null }))}`, h4 = (id, s) => `<h4 class="${s}"><i class="mk"></i>${nm(id)}</h4>`;
    if (same) return `<div class="vs-two tm"><div><p>${T('Beide spielen im selben Team.', 'Both play in the same team.')}</p>${h4(v.a, 'a')}${h4(v.b, 'b')}${one(L2[0][0], [v.a, v.b])}</div></div>`;
    return `<div class="vs-two tm">${[v.a, v.b].map((id, i) => `<div>${h4(id, i ? 'b' : 'a')}${L2[i] && L2[i].length ? L2[i].map(q => one(q, [id])).join('') : `<p class="small muted">${T('In keinem gemessenen Team.', 'In no measured team.')}</p>`}</div>`).join('')}</div>`;
  });

  // ---- Karte: Specialties, Schule, Bonds, Termine
  function cardValues(v) {
    const K = window.HFHKARTEN, fa = full(v.a), fb = full(v.b), jp = v.reg === 'jp';
    const spec = f => f ? `<span class="vs-tags">${(jp && f[5] || f[2]).map(s => `<span class="pill">${esc(s)}</span>`).join('')}</span>` : null;
    const both = fa && fb ? fa[4].filter(b => fb[4].includes(b)) : [];
    const sub = t => `<small class="l2">${t}</small>`, soon = d => sub(A.inDays(A.days(d))), launch = T('zum Spielstart', 'at launch');
    const when = r => jp ? (r.jp ? date(r.jp) + (r.jpOut ? '' : soon(r.jp)) : launch) : !r.date ? (r.out ? launch : T('kein Termin', 'no date'))
      : r.how === 'est' ? T('≈ ', '≈') + date(r.date) + sub(T('geschätzt aus JP', 'estimated from JP')) : date(r.date) + (r.out ? '' : soon(r.date));
    const next = r => { const b = r.next; if (!b) return T('keiner geplant', 'none planned'); const run = A.days(b[0]) <= 0, dm = s => date(s).replace(/\s*\d{4}$/, '');   // in den nächsten Wochen: ohne Jahr
      return (run ? T('läuft bis ', 'until ') + dm(b[1]) : dm(b[0])) + (/Auswahl/.test(b[2]) ? sub(T(b[2], b[2].replace('-Auswahl', ' Select'))) : run ? sub('Banner') : soon(b[0])); };
    const rows = [row('Specialties', spec(fa), spec(fb)), row(T('Schule', 'School'), esc(A.card(v.a)[3]), esc(A.card(v.b)[3]))];
    if (fa && fb) rows.push(row('Bonds', String(fa[4].length), String(fb[4].length)));
    if (both.length) rows.push(cap(`🔗 ${T('Gemeinsam', 'Shared')}: <b>${both.map(b => esc((K.b[b] || [b])[0])).join(', ')}</b>`));
    rows.push(row(jp ? T('JP-Start', 'JP release') : T('Global-Start', 'Global release'), when(v.rel.a), when(v.rel.b)), row(T('Nächster Banner', 'Next banner'), next(v.rel.a), next(v.rel.b)));
    return `<section class="box vs-box vs-card">${table(v, `🃏 ${T('Karte', 'Card')}`, rows)}
      ${fold('skills', T('Skills nebeneinander (max Stufe)', 'Skills side by side (max level)'), () => skills(v))}
      ${fa && fb ? fold('bonds', T('Bonds und Partner', 'Bonds and partners'), () => bonds(v, K, both)) + fold('stats', T('Grundwerte auf Level 80', 'Basic stats at level 80'), () => stats(v, fa, fb)) : ''}
      ${fold('how', T('So wird gemessen', 'How this is measured'), () => how(v))}</section>`;
  }
  const bonds = (v, K, both) => `<div class="vs-two">${[v.a, v.b].map((id, i) => `<div class="${i ? 'b' : 'a'}"><h4><i class="mk"></i>${nm(id)}</h4>${full(id)[4].map(b => { const [n, ids] = K.b[b] || [String(b), []];
    return `<div class="vs-bond"><p><b>${esc(n)}</b>${both.includes(b) ? ` <span class="pill">${T('gemeinsam', 'shared')}</span>` : ''}</p><span class="vs-pf">${ids.filter(x => x !== id && known(x)).map(x => `<span class="vs-f r-${esc(A.card(x)[1])}" title="${nm(x)}"><img src="${A.head(x)}" alt="${nm(x)}" width="40" height="40" loading="lazy"></span>`).join('')}</span></div>`; }).join('') || `<p class="small muted">${T('Keine Bonds.', 'No bonds.')}</p>`}</div>`).join('')}</div>`;
  function stats(v, fa, fb) {
    const max = Math.max(...fa[3], ...fb[3]), St = window.HFHKARTEN.st;
    return table(v, '', St.map((s, i) => bars(esc(s), fa[3][i], fb[3][i], max, C.apart(fa[3][i], fb[3][i]) >= 1 ? (fa[3][i] > fb[3][i] ? 'a' : 'b') : '', q => Math.round(q))))
      + `<p class="vs-base">${T('Nur die Karte selbst, ohne Resonanz, Memory und Potentials.', 'The card alone, without resonance, memory and potentials.')}</p>`;
  }
  // Gibt es inzwischen stärkere Bestteams als die der Tierliste (D.cc.neu), bleibt der Vergleich trotzdem bei der Tierliste: Nur dort ist für jede Karte
  // gleich gründlich gesucht. „Für dich“ und „Worauf sparen?“ zählen dagegen schon an den neuen, deshalb muss es hier dabeistehen
  const how = v => { const tag = d => { const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(d || ''); return m ? date(`${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`) : ''; }, stand = tag(A.D.cc.date), N = (A.D.cc.neu || {})[v.reg]; return `<div class="vs-how"><p><b>Club Contest:</b> ${T(`Für jede Karte ab SR sucht der Simulator ihr eigenes bestes Team, voll ausgebaut. Dieses Team spielt gegen die vier Boss-Typen (je Wert 1.000 Matches). 100 % = das stärkste Team ${N ? `am ${stand}` : 'im Spiel'}. „Beitrag“ = so viel fehlt, wenn auf seinem Platz eine N-Karte steht. ${N ? `Seit ${tag(N.date)} gibt es Bestteams mit ${N.from} bis ${N.to} % mehr Punkten. Verglichen wird trotzdem mit dem Stand davor, weil dort für jede Karte gleich gründlich gesucht wurde.` : `Stand ${stand}.`}`,
      `For every card from SR up the simulator searches its own best team, fully built. That team plays the four boss types (1,000 matches per value). 100% = the strongest team ${N ? `on ${stand}` : 'in the game'}. “Contribution” = how much is lost with an N card in his spot. ${N ? `Since ${tag(N.date)} there are best teams with ${N.from} to ${N.to}% more points. This page still compares with the teams before that, because there the search was equally thorough for every card.` : `Data: ${stand}.`}`)}</p>
    <p><b>Peak:</b> ${T(`Hier gibt es noch kein eigenes bestes Team je Karte. Gemessen sind ${v.peak.a.def.of} Abwehr- und ${v.peak.a.atk.of} Angriffs-Teams, starke und schwächere (96 Matches je Gegner). Für eine Karte zählt das beste dieser Teams, das sie wirklich aufs Feld schickt. Die Zahlen sind deshalb gröber (≈).`, `There is no own best team per card yet. ${v.peak.a.def.of} defense and ${v.peak.a.atk.of} attack teams have been measured, strong ones and weaker ones (96 matches per opponent). What counts for a card is the best of these teams that really puts him on the court. That makes these numbers rougher (≈).`)}</p>
    <p><b>${T('Kopien', 'Copies')}:</b> ${T('Jede weitere Kopie einer Karte hebt eine Skill-Stufe. Zwei weitere Kopien sind eine Resonanz-Stufe: R1 = 1 Kopie, R2 = 3, R4 = 7, alles voll = 11.', 'Every extra copy of a card raises one skill level. Two more copies are one resonance step: R1 = 1 copy, R2 = 3, R4 = 7, everything maxed = 11.')}</p>
    <p><b>${T('Gleich gut', 'Equally good')}:</b> ${T('So heißt es, wenn der Abstand unter 1 % (Club Contest) oder unter 1 Punkt (Peak) liegt.', 'That is what the page says when the gap is below 1% (Club Contest) or below 1 point (Peak).')}</p></div>`; };

  // ---- Skills auf max Stufe. Die Spieltexte sind englisch. Der eigene Name steht darin jedes Mal in voller Länge („TORU OIKAWA (School Festival)“) -> Rufname
  function skills(v) {
    const TX = window.RESO_TXT;
    if (!TX) {
      load('texte').then(() => refill('skills'), () => { const b = el.querySelector('[data-fold="skills"] .vs-in'); if (b) b.innerHTML = again(T('Die Skill-Texte konnten nicht geladen werden.', 'The skill texts could not be loaded.'), 'skills'); });
      return '<div aria-busy="true"><span class="vs-sk"></span><span class="vs-sk"></span><span class="vs-sk"></span></div>';
    }
    const CH = (window.RESO || {}).chars || {}, all = [...new Set(Object.values(CH).map(c => String(c.n)))].map(n => [n, L.tc(n)]);
    const say = (id, k) => { const s = L.text(TX, id, k, v.reg === 'jp'), c = CH[id] || { n: '' }; if (!s) return null; let d = esc(s.d).replace(/^\[LV\.[^\]]*\]:\s*/i, '');
      (c.n ? [[`${c.n} (${c.v})`, C.person(A.D, id)], [c.n, C.person(A.D, id)]] : []).concat(all).forEach(q => { if (d.includes(q[0])) d = d.split(q[0]).join(q[1]); });
      return { n: esc(L.tc(s.n || '')), d: L.fill({ d, p: s.p }, 0, q => `<b>${esc(q)}</b>`) }; };
    const KEYS = [['S1', 'Skill 1'], ['S2', 'Skill 2'], ['S3', 'Skill 3'], ['S4', T('Ultimate', 'Ultimate')], ['R2', 'R2'], ['R4', 'R4']];
    const got = KEYS.map(([k, label]) => [k, label, say(v.a, k), say(v.b, k)]).filter(r => r[2] || r[3]);
    if (!got.length) return `<p class="small muted">${T('Für diese Karten gibt es hier keine Texte. Sie stehen auf der Spielerseite im Wiki.', 'There are no texts for these cards here. You find them on the player page in the wiki.')}</p>`;
    const box = (x, s, id, k) => `<div class="${s}"><h5><i class="mk"></i>${x && k[0] === 'S' && x.n ? x.n : nm(id)}</h5><p>${x ? x.d : T('Kein Text vorhanden.', 'No text available.')}</p></div>`;
    return got.map(([k, label, x, y]) => `<section class="vs-skill"><h4>${label}${k[0] === 'R' ? ` <small>${T('Resonanz-Effekt', 'Resonance effect')}, ${cop(k === 'R2' ? 3 : 7)}</small>` : ''}</h4><div class="vs-two">${box(x, 'a', v.a, k)}${box(y, 'b', v.b, k)}</div></section>`).join('');
  }

  // ---------------------------------------------------------------- Seite bauen
  function pick(id, s, r) {
    const c = A.card(id), f = full(id), soon = jpView() ? !r.jpOut : !r.out;   // solange karten.js noch lädt, hält eine leere Zeile den Platz für die Version frei
    return `<button type="button" class="vs-c ${s} r-${esc(c[1])}" data-pick="${s}" data-f="${s}" aria-haspopup="dialog" aria-label="${esc(T(`${s === 'a' ? 'Erste' : 'Zweite'} Karte: ${A.name(id)}. Ändern`, `${s === 'a' ? 'First' : 'Second'} card: ${A.name(id)}. Change`))}">
      ${face(id)}<span class="vs-ct"><b>${esc(f || busy ? C.person(A.D, id) : A.name(id))}</b>${f && f[1] ? `<span>${esc(f[1])}</span>` : busy ? '<span>\u00a0</span>' : ''}<small><em>${esc(c[1])}</em> ${pos(id)}</small>${soon ? `<span class="pill est">${jpView() ? T('noch nicht in JP', 'not in JP yet') : T('noch nicht in Global', 'not in Global yet')}</span>` : ''}</span><span class="vs-ed">${T('Ändern', 'Change')}</span></button>`;
  }
  const chip = ([a, b]) => `<button type="button" class="vs-chip" data-pair="${a}-${b}"><span class="vs-ff">${face(a)}${face(b)}</span><span>${nm(a)} <i>vs</i> ${nm(b)}</span></button>`;
  const again = (t, what = '') => `<div class="vs-err"><p>⚠️ ${t}</p><button type="button" class="btn sm" data-again="${what}">${T('Erneut versuchen', 'Try again')}</button></div>`;
  const head = () => `<header class="hero"><h1>${T('Zwei Karten vergleichen', 'Compare two cards')}</h1><p>${T('Wen ziehen, wen aufbauen? Wähl zwei Karten und sieh, wer im Club Contest und wer in Peak besser ist.', 'Who to pull, who to build? Pick two cards and see who is better in Club Contest and who in Peak.')}</p></header>`;

  function draw() {
    if (!A.D.cards[5501] && !Object.keys(A.D.cards).length) { el.innerHTML = head() + `<div class="box empty">${again(T('Die Karten konnten nicht geladen werden. Bist du online?', 'The cards could not be loaded. Are you online?'))}</div>`; return; }
    const d = data(), [a, b] = pair, f = el.contains(document.activeElement) && document.activeElement.dataset.f, strip = el.querySelector('.vs-chips'), left = strip ? strip.scrollLeft : 0;
    const v = C.verdict(a, b, d), chips = C.chips(d).filter(p => !(p.includes(a) && p.includes(b))).slice(0, 5);
    let h = head() + `<div class="vs"><div class="row vs-bar">${A.regSeg(jpView() ? 'jp' : 'gl')}<span class="sp"></span><button type="button" class="btn sm" data-share data-f="share"><span aria-hidden="true">🔗</span> ${T('Teilen', 'Share')}</button></div>
      <div class="vs-arena">${pick(a, 'a', v.rel.a)}<div class="vs-mid"><b aria-hidden="true">VS</b><button type="button" class="btn" data-swap data-f="swap" aria-label="${T('Seiten tauschen', 'Swap sides')}" title="${T('Seiten tauschen', 'Swap sides')}"><span aria-hidden="true">⇄</span></button></div>${pick(b, 'b', v.rel.b)}</div>
      <div class="vs-chips" role="group" aria-label="${T('Beliebte Vergleiche', 'Popular comparisons')}">${chips.map(chip).join('')}</div>`;
    if (v.same) h += `<div class="box empty"><p>${T('Das ist zweimal dieselbe Karte. Wähl eine zweite zum Vergleichen.', 'This is the same card twice. Pick a second one to compare.')}</p><button type="button" class="btn pri" data-pick="b">${T('Zweite Karte wählen', 'Pick the second card')}</button></div>`;
    else if (busy) h += `<div class="vs-v2" aria-busy="true">${['🏐 Club Contest', '⛰️ Peak'].map(t => `<section class="box vs-v"><h2>${t}</h2><span class="vs-sk big"></span><span class="vs-sk"></span><span class="vs-sk"></span></section>`).join('')}</div>`;
    else {
      const run = [v.cc.a, v.cc.b].filter(Boolean), ids = run.map(x => x.id);
      h += (lost ? again(T('Ein Teil der Daten fehlt (Kopien, Bonds). Der Rest stimmt trotzdem.', 'Part of the data is missing (copies, bonds). The rest is still correct.')) : '')
        + `<div class="vs-v2"><section class="box vs-v" data-mode="cc"><h2>🏐 Club Contest</h2>${ccBox(v)}</section><section class="box vs-v" data-mode="peak"><h2>⛰️ Peak</h2>${peakBox(v)}</section></div>
        <h2 class="vs-h">${T('Werte nebeneinander', 'Side by side')}</h2><div class="vs-g">${ccValues(v)}${peakValues(v)}${cardValues(v)}</div>
        <div class="box vs-end">${ids.length ? `<div class="vs-go"><button type="button" class="btn pri" data-test>▶ ${ids.length > 1 ? T('Beide im CC-Simulator testen', 'Test both in the CC simulator') : T(`${nm(ids[0])} im CC-Simulator testen`, `Test ${nm(ids[0])} in the CC simulator`)}</button>
          <p class="small muted">${simNote(v, run)}</p></div>` : ''}
          <div class="vs-two">${[a, b].map((id, i) => `<div class="${i ? 'b' : 'a'}"><h4><i class="mk"></i>${nm(id)}</h4><p class="vs-ln"><a href="/#wiki/player-${id}" data-go="#wiki/player-${id}">${T('Spielerseite', 'Player page')}</a><a href="/#cc/potentials/${id}" data-go="#cc/potentials/${id}">${T('CC-Potentials', 'CC potentials')}</a><a href="/#peak/potentials/${id}" data-go="#peak/potentials/${id}">${T('Peak-Potentials', 'Peak potentials')}</a></p></div>`).join('')}</div></div>`;
    }
    el.innerHTML = glue(h + '</div>') + A.alt([A.VER.rang, A.VER.reso], [A.VER.meta, A.VER.reso]);
    if (left) el.querySelector('.vs-chips').scrollLeft = left;
    if (f) { const q = el.querySelector(`[data-f="${f}"]`); if (q) q.focus({ preventScroll: true }); }
    el.dataset.pair = key(); el.dataset.ready = busy ? '' : '1';
    tell();
  }
  // Was gleich im Simulator passiert, und was unsere Messung gegen genau diesen Boss sagt. Das Urteil oben ist der Schnitt aller vier Boss-Typen: gegen einen
  // einzelnen kann der andere vorn liegen, und dann sähe das Ergebnis ohne diesen Satz wie ein Widerspruch aus
  function simNote(v, run) {
    const wk = v.reg === 'gl' ? A.week() : null, k = wk ? wk.opp : v.reg === 'jp' ? run[0].best[0] : '', at = f => c0(f.per[k]);
    const boss = wk ? T(`Gegner ist der Boss dieser Woche: ${esc(wk.school)} (${OPP[k]}).`, `The opponent is this week’s boss: ${esc(wk.school)} (${OPP[k]}).`) : k ? T(`Gegner ist ein ${OPP[k]}-Boss.`, `The opponent is a ${OPP[k]} boss.`) : T('Gegner ist der Boss dieser Woche.', 'The opponent is this week’s boss.');
    if (!k || run.some(f => f.per[k] == null)) return boss;
    if (run.length < 2) return `${boss} ${T(`Bei uns gemessen: ${at(run[0])} des stärksten Teams.`, `Our measurement: ${at(run[0])} of the strongest team.`)}`;
    const [f, g] = run[0].per[k] >= run[1].per[k] ? run : [run[1], run[0]], flip = v.cc.win && v.cc.win !== f.id && C.apart(f.per[k], g.per[k]) >= C.EPS.boss;
    return `${T(`Beide Teams spielen nacheinander gegen denselben Boss.`, 'Both teams play the same boss, one after the other.')} ${boss} ${T(`Bei uns gemessen: ${bn(f.id)} ${at(f)}, ${bn(g.id)} ${at(g)}.`, `Our measurement: ${bn(f.id)} ${at(f)}, ${bn(g.id)} ${at(g)}.`)}${flip ? T(` Gegen diesen Boss liegt also ${bn(f.id)} vorn, im Schnitt aller vier ${bn(g.id)}.`, ` So ${bn(f.id)} is ahead against this boss, and ${bn(g.id)} on average over all four.`) : ''}`;
  }
  const paint = () => { if (A && A.cur === 'compare') draw(); };

  function render(app, node) {
    A = app; el = node; relData();
    if (!Object.keys(A.D.cards).length) return draw();
    takeMark();
    if (!pair) { const s = A.ls.get(KEY, null); pair = Array.isArray(s) && s.length === 2 && s.every(known) ? s.slice() : C.start(data()); }
    if (busy) fetchAll();
    told = ''; draw();
  }
  // Erst zeichnen, wenn Kopien und Namen da sind (sonst springt der Text). Kommt eine Datei nicht an, geht es ohne sie weiter und die Seite sagt es
  function fetchAll() {
    Promise.allSettled([load('karten'), load('reso'), load('plan')]).then(r => { busy = false; lost = r.slice(0, 2).some(x => x.status === 'rejected'); paint(); });
  }
  function set(a, b) { pair = [a, b]; keep(); draw(); }

  // ---------------------------------------------------------------- Karte wählen: Suche, Seltenheit, Position; Reihenfolge nach Global-Release-Plan
  const F = { q: '', rar: '', pos: '' };
  function picker(s) {
    document.querySelector('dialog.vs-dlg')?.remove();
    const d = document.createElement('dialog'), i = s === 'a' ? 0 : 1; d.className = 'vs-dlg vs'; d.setAttribute('aria-labelledby', 'vs-dt'); F.q = '';
    const seg = (name, list, key2) => `<div class="vs-seg" role="group" aria-label="${name}">${list.map(([k, t]) => `<button type="button" data-${key2}="${k}" aria-pressed="${F[key2] === k}">${t2(t)}</button>`).join('')}</div>`;
    d.innerHTML = `<header><b id="vs-dt">${i ? T('Zweite Karte wählen', 'Pick the second card') : T('Erste Karte wählen', 'Pick the first card')}</b><button type="button" class="btn sm" data-close>${T('Schließen', 'Close')}</button></header>
      <div class="vs-fl"><input type="search" id="vs-q" placeholder="${T('Name, Schule oder Event suchen', 'Search name, school or event')}" aria-label="${T('Karte suchen', 'Search a card')}" autocomplete="off" spellcheck="false" enterkeyhint="done">
      ${seg(T('Seltenheit', 'Rarity'), RAR, 'rar')}${seg('Position', [['', ['Alle', 'All']]].concat(Object.keys(POS).map(k => [k, k])), 'pos')}</div><div class="vs-list" tabindex="-1"></div>`;
    const list = d.querySelector('.vs-list'), q = d.querySelector('input'), idx = id => window.hfhRelIdx ? window.hfhRelIdx(id) : 0, gl = !jpView();
    const text = id => { const c = A.card(id), f = full(id) || ['', '']; return [c[0], f[0], f[1], c[3], c[2], t2(POS[c[2]] || '')].join(' ').toLowerCase(); };
    const ALL = Object.keys(A.D.cards).map(Number).sort((x, y) => idx(x) - idx(y)).map(id => ({ id, t: text(id), out: C.release(id, data()).out }));
    const fits = c => { const r = A.card(c.id); return (!F.rar || (F.rar === 'RN' ? 'RN'.includes(r[1]) : r[1] === F.rar)) && (!F.pos || r[2] === F.pos) && F.q.split(/\s+/).every(w => c.t.includes(w)); };
    const show = () => { const L2 = ALL.filter(fits); d.first = L2[0] && L2[0].id;
      list.innerHTML = L2.length ? L2.map(({ id, out }) => { const c = A.card(id); return `<button type="button" data-id="${id}" class="r-${esc(c[1])}"${id === pair[i] ? ' aria-current="true"' : ''}><span class="vs-f"><img src="${A.head(id)}" alt="" width="96" height="96" loading="lazy" decoding="async"></span><b>${nm(id)}</b><small>${esc(c[1])} · ${esc(c[2])}${gl && !out ? ' · <em>JP</em>' : ''}</small></button>`; }).join('')
        : `<p class="empty">${T('Keine Karte passt dazu.', 'No card matches.')} <button type="button" class="btn sm" data-clear>${T('Filter löschen', 'Clear filters')}</button></p>`; list.scrollTop = 0; };
    const done = id => { d.close(); const o = 1 - i, p = pair.slice(); if (p[o] === id) p[o] = p[i]; p[i] = id; set(p[0], p[1]); };   // steht die Karte schon drüben, tauschen beide die Plätze
    d.addEventListener('click', e => {
      if (e.target === d || e.target.closest('[data-close]')) return d.close();
      const c = e.target.closest('[data-id]'); if (c) return done(+c.dataset.id);
      if (e.target.closest('[data-clear]')) { F.q = F.rar = F.pos = q.value = ''; }
      else { const b = e.target.closest('[data-rar], [data-pos]'); if (!b) return; if (b.dataset.rar != null) F.rar = b.dataset.rar; else F.pos = b.dataset.pos; }
      d.querySelectorAll('[data-rar]').forEach(b => b.setAttribute('aria-pressed', b.dataset.rar === F.rar)); d.querySelectorAll('[data-pos]').forEach(b => b.setAttribute('aria-pressed', b.dataset.pos === F.pos)); show();
    });
    q.addEventListener('input', () => { F.q = q.value.trim().toLowerCase(); show(); });
    q.addEventListener('keydown', e => { if (e.key === 'Enter' && d.first) { e.preventDefault(); done(d.first); } });
    d.addEventListener('close', () => { d.remove(); const b = el.querySelector(`[data-f="${s}"]`); if (b) b.focus({ preventScroll: true }); });
    document.body.append(d); show(); d.showModal();
    if (matchMedia('(hover:hover) and (pointer:fine)').matches) q.focus(); else list.focus();   // am Handy nicht gleich die Tastatur über die halbe Liste legen
    if (!window.hfhRelIdx) load('plan').then(() => { ALL.sort((x, y) => idx(x.id) - idx(y.id)); if (d.open) show(); }, () => {});
  }

  // ---------------------------------------------------------------- Teilen und Testen
  async function share() {
    const url = link(), title = `${A.name(pair[0])} vs ${A.name(pair[1])}`;
    if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); A.toast(T('✓ Link kopiert', '✓ Link copied')); }
    catch (e) { const t = document.createElement('textarea'); t.value = url; document.body.append(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e2) {} t.remove(); A.toast(ok ? T('✓ Link kopiert', '✓ Link copied') : url); }
  }
  // Beide Bestteams ins Testlabor des Simulators: mit gemessener Ausrüstung, gegen denselben Boss, nebeneinander (cc/scantake.js)
  function test() {
    const d = data(), t = pair.map(id => ({ r: C.cc(id, d), name: A.name(id) })).filter(x => x.r); if (!t.length) return;
    A.toCC(t[0].r, t[0].name, { duel: 1, reg: d.reg, more: t[1], back: PAGE + '/' + key() });
  }

  function click(app, e) {
    const q = s => e.target.closest(s); let b;
    if (q('[data-reg]')) { setRegion(''); return false; }   // den Rest (merken, neu zeichnen) macht app.js wie auf den anderen Seiten
    if ((b = q('[data-pick]'))) return picker(b.dataset.pick), true;
    if (q('[data-swap]')) return set(pair[1], pair[0]), true;
    if ((b = q('.vs-chip'))) { const [x, y] = b.dataset.pair.split('-').map(Number); set(x, y); el.querySelector('.vs-chips').scrollLeft = 0; return true; }
    if (q('[data-share]')) return share(), true;
    if (q('[data-test]')) return test(), true;
    if ((b = q('[data-again]'))) { if (b.dataset.again) refill(b.dataset.again); else if (!Object.keys(A.D.cards).length) location.reload(); else { busy = true; lost = false; draw(); fetchAll(); } return true; }
    return false;
  }
  // Aufklappen füllt den Abschnitt erst jetzt (Teams und Skill-Texte sind lang, die meisten öffnen sie nie)
  document.addEventListener('toggle', e => { const d = e.target; if (!d.matches || !d.matches('.vs-fold')) return; const k = d.dataset.fold; if (d.open === open.has(k)) return; if (d.open) { open.add(k); refill(k); } else open.delete(k); }, true);
  // Hub schon auf dieser Seite offen und jemand tippt einen Vergleichs-Link an: die Hülle legt den Merker ab, das Ereignis kommt hier an
  addEventListener('storage', e => { if (e.key === MARK && e.newValue && A && A.cur === 'compare') render(A, el); });

  (window.HFHMEPAGES = window.HFHMEPAGES || []).push({ id: 'compare', nav: ['Karten vergleichen', 'Compare cards'], render, click });
})();
