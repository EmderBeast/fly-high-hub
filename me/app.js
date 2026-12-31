// Fly High Hub – "For you" (#me/…, 15.12.2026). Emder: "Was wären noch gute Ideen, damit Leute nicht HFH Builder oder
// valkren, sondern meine Seite benutzen?" -> "baue alles". Fünf Seiten, alle im Browser, Daten aus me/data.js
// (tools/me/build.cjs aus CC-Simulator, Peak und Release-Plan) und aus dem, was der Nutzer im Hub schon eingetragen hat:
//   for-you      bestes CC-Team aus deinen Karten, die eine Karte, die am meisten bringt, bestes Peak-Team, Konto aus dem HFH Client (Ein-Klick)
//   banners      laufende/kommende Banner: lohnt sich die Karte für DEIN Konto (+x % fürs beste Team)
//   jp-preview   JP-only-Karten: Rang, eigenes Bestteam, wann sie nach Global kommen (Plan oder Schätzung)
//   meta         wöchentlicher Meta-Bericht (me/reports/, GitHub Action jeden Montag)
//   leaderboard  Bestenlisten aus HFH-Client-Daten (/api/client/board) mit Kosmetik und [HFH]-Abzeichen
// Regel (Emder 14.12.): Karten nie per Tausch ins Meta-Team bewerten, sondern mit ihrem eigenen Bestteam (Tierliste v2,
// je Karte das Team, das die Team-Suche um sie herum gebaut hat). Genau diese Teams nimmt die Seite.
(function () {
  'use strict';
  const D = window.HFHME || { cards: {}, cc: { gl: [], jp: [] }, peak: { atk: [], def: [] }, rel: { gl: [], jp: [], chars: [] } };
  const $ = s => document.querySelector(s);
  const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    raw(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  const lang = () => ls.raw('hfh:lang') === 'de' ? 'de' : 'en';   // Englisch ist Standard (13.12.2026), ES/FR/PT -> Englisch
  let de = lang() === 'de';
  const T = (d, e) => de ? d : e;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (v, d = 1) => { const r = Math.round(v * 10 ** d) / 10 ** d; return (Number.isInteger(r) ? String(r) : r.toFixed(d)).replace('.', de ? ',' : '.'); };
  const pc = v => num(v) + (de ? ' %' : '%'), quote = v => v > 0 && v < 0.95 ? T('unter 1 %', 'under 1%') : pc(v);   // quote = Siegquote in Peak: Ein kleines Konto gewinnt selten, aber nicht nie
  const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  const card = id => D.cards[id] || [String(id), '', '', ''];
  const name = id => card(id)[0];
  const head = id => '../wiki/img/head/' + id + '.webp';
  const inHub = (() => { try { return window.parent !== window && !!window.parent.document.getElementById('main'); } catch (e) { return false; } })();
  const go = h => { if (inHub) window.parent.location.hash = h; else location.href = '../' + h; };
  const toast = t => { const el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { el.hidden = true; }, 3800); };
  const OPP = { r: 'Receive', p: 'Power', q: 'Quick', b: 'Block' };
  const fmtDate = s => { if (!s) return ''; const d = new Date(s.length <= 10 ? s + 'T06:00Z' : s + 'Z'); return d.toLocaleDateString(de ? 'de-DE' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };
  const stand = s => fmtDate(String(s || '').replace(/^(\d\d)\.(\d\d)\.(\d{4})$/, '$3-$2-$1'));   // Tag der Daten: steht je nach Quelle als 22.12.2026 oder 2026-12-22 da
  const ccStand = () => [D.cc.team && [T('CC-Teams', 'CC teams'), D.cc.team], [D.cc.team ? T('CC-Tierliste', 'CC tier list') : 'CC', D.cc]].filter(Boolean).map(([was, x]) => `${was} ${stand(x.date)}${x.ver ? ` (Sim ${esc(x.ver)})` : ''}`).join(' · ');
  // Die gemessenen Zahlen liegen fertig in me/data.js. Gelten im Simulator seitdem neue Regeln, steht es dabei (RULES in hub/genau.js; eine ältere Fassung davon aus dem Zwischenspeicher kennt old nicht)
  const alt = (cc, pk) => {
    const G = window.HFHGenau, eins = (ver, vor, wo) => { const x = ver && G && G.html.old ? G.html.old(ver, wo) : ''; return x ? `<p class="small muted me-alt">${vor}${x}</p>` : ''; };
    return cc === pk && eins(cc, '').replace(/data-hz="[^"]*"/, '') === eins(pk, '', 'pk').replace(/data-hz="[^"]*"/, '') ? eins(cc, '') : eins(cc, 'CC: ') + eins(pk, 'Peak: ', 'pk');
  };
  // Welche Messungen stecken in den Zahlen? Tierliste (Ränge, Bestteam je Karte), neuere CC-Teams, Peak-Meta, die Teams mit Ersatz dazu, Resonanz-Stufen
  const VER = { rang: D.cc.ver, cc: [D.cc.ver, D.cc.team && D.cc.team.ver], meta: D.peak.ver, pk: [D.peak.ver, D.peak.ersatz && D.peak.ersatz.ver], reso: D.steps && D.steps.ver };
  const days = s => Math.ceil((new Date(s.length <= 10 ? s + 'T06:00Z' : s + 'Z') - Date.now()) / 864e5);
  const inDays = n => n <= 0 ? T('heute', 'today') : n === 1 ? T('morgen', 'tomorrow') : T(`in ${n} Tagen`, `in ${n} days`);

  // ---------------------------------------------------------------- Einstellungen
  // Für welchen Server die Seiten rechnen, sagt region() in wiki/lib/besitz.js: der letzte Login oder was jemand danach hier gewählt hat (regT = wann), sonst die Einstellung im
  // CC-Simulator. Die wird nicht mitgespeichert, sie gälte sonst als hier gewählt
  let fest = false;
  const P = {}, ladeP = () => { const s = ls.get('hfhme:prefs', {}) || {}; for (const k in P) delete P[k]; Object.assign(P, { nr: true }, s); HFHSave.server(P, ls.get('hfh:konto:res', null)); fest = !!P.regT || s.reg === 'jp'; P.reg = HFHBesitz.region(); };
  const saveP = () => ls.set('hfhme:prefs', Object.assign({}, P, fest ? {} : { reg: undefined }));
  ladeP();

  // ---------------------------------------------------------------- Deine Karten (Meine Karten, CC "Mein Account", Konto-Import)
  const ownedSources = () => HFHBesitz.liste();   // wiki/lib/besitz.js, für alle Seiten dieselbe Liste
  function owned() {
    const src = ownedSources(), O = new Set(src.alle), n = O.size;
    if (P.nr) for (const id in D.cards) { const r = D.cards[id][1]; if ((r === 'N' || r === 'R') && !src.off.has(+id)) O.add(+id); }
    return { O, n, src };
  }

  // ---------------------------------------------------------------- Rechnung: bestes Team + Karte mit dem größten Gewinn, für CC und Peak
  // (HFHSave.overview in me/sparen.js: auf allen Seiten dieselbe Rechnung wie bei „Worauf sparen?“)
  const plaene = (reg, O) => HFHSave.overview(D, reg, O);
  // Wer Karten eingetragen hat, die es bisher nur in Japan gibt, liest, dass sie für Global nicht zählen. Spielt er auf Japan, ist es ein Klick (data-reg wie im Umschalter)
  const nurJapan = (reg, s) => { const da = s.alle, hier = HFHSave.zaehlt(D, reg, da), zu = [...da].filter(id => D.cards[id] && !hier.has(id)); if (!zu.length) return '';
    const wer = zu.slice(0, 3).map(name).join(', ') + (zu.length > 3 ? T(` und ${zu.length - 3} weitere`, ` and ${zu.length - 3} more`) : '');
    return `<div class="box row jpnur"><span>${zu.length > 1 ? T(`<b>${zu.length} deiner Karten gibt es bisher nur in Japan:</b> ${esc(wer)}. Für Global zählen sie noch nicht mit.`, `<b>${zu.length} of your cards are only out in Japan so far:</b> ${esc(wer)}. They don’t count for Global yet.`) : T(`<b>${esc(wer)} gibt es bisher nur in Japan.</b> Für Global zählt die Karte noch nicht mit.`, `<b>${esc(wer)} is only out in Japan so far.</b> The card doesn’t count for Global yet.`)}</span><span class="sp"></span><button type="button" class="btn sm" data-reg="jp">${T('Ich spiele auf Japan', 'I play on Japan')}</button></div>`; };
  const jpNote = r => r.jp ? T('gemessen mit JP-Teams', 'measured with JP teams') : '';
  // Ersatz gibt es nur, wo er gemessen ist (tools/me/teams.json): cc = Club Contest, peak = Peak
  // Kopf einer Seite: ein kurzer Satz, was man hier findet. Wie gerechnet wird, steht auf Klick dahinter (25.12.2026): Am Handy schoben die langen Texte das Ergebnis aus dem ersten Bild
  const kopfText = (titel, kurz, lang) => `<header class="hero"><h1>${titel}</h1><p>${kurz}</p><details class="more wie"><summary>${T('Wie wird das gerechnet?', 'How is this worked out?')}</summary><p>${lang}</p></details></header>`;
  const ersatzSatz = () => D.peak.ersatz ? T('Fehlt dir darin jemand, spielt der beste Ersatz, den du hast.', 'Where you lack a card, the best stand-in you own plays.')
    : (D.cc.teams || []).length ? T('Fehlt dir in einem CC-Team jemand, spielt der beste Ersatz, den du hast. In Peak zählen nur Teams, für die du alle Karten hast.', 'Where you lack a card for a CC team, the best stand-in you own plays. In Peak only teams you have all the cards for count.') : '';
  // Gibt es neue, stärkere Bestteams (D.cc.neu), sind sie die 100 %: Dieselben Karten stehen dann mit einer kleineren Zahl da als gestern. Drei Wochen lang steht das dabei
  const neuNote = reg => { const N = (D.cc.neu || {})[reg], t = N ? N.date.split('.').map(Number) : null; return !N || Date.now() - Date.UTC(t[2], t[1] - 1, t[0]) > 21 * 864e5 ? '' : `<p class="small muted">${T(`Seit ${stand(N.date)} gibt es Bestteams mit ${N.from} bis ${N.to} % mehr Punkten. 100 % meint jetzt sie. Steht hier weniger als vorher, ist dein Team nicht schwächer geworden.`, `Since ${stand(N.date)} there are best teams with ${N.from} to ${N.to}% more points, and 100% now means those. If you see a lower number than before, your team has not become weaker.`)} <a href="#" data-go="#cc/meta">${T('Neue Bestteams ansehen', 'See the new best teams')}</a></p>`; };
  // In wie vielen der vier Bestteams (eins je Boss-Typ) steht die Karte?
  const bestTxt = (id, reg) => { const n = Object.keys(OPP).filter(o => { const t = (D.cc.best || {})[`b_${reg === 'jp' ? 'jp' : 'g'}_${o}`]; return t && t.s.concat(t.li, (t.subs || []).map(x => x.in)).includes(id); }).length;
    return !n ? '' : ' · ' + (n === 4 ? T('spielt in allen 4 Bestteams', 'plays in all 4 best teams') : T(`spielt in ${n} von 4 Bestteams`, `plays in ${n} of 4 best teams`)); };
  // Peak nach dem Plan, Abwehr und Angriff einzeln: Das Mittel sagt nichts, solange eine Seite noch kein Team hat
  const peakSeite = (pl, heute, k) => { const d = pl[k] - heute[k].v; return { v: pl[k], d, neu: !(heute[k].v > 0), besser: d >= 0.05, lab: k === 'def' ? T('Abwehr', 'defense') : T('Angriff', 'attack') }; };

  // ---------------------------------------------------------------- Bausteine
  const pl = (id, sub, miss) => { const c = card(id); return `<span class="pl r-${esc(c[1])}${miss ? ' miss' : ''}" title="${esc(c[0])}"><span class="f"><img src="${head(id)}" alt="" loading="lazy"></span><span>${esc(c[0])}</span>${sub ? `<small class="muted">${esc(sub)}</small>` : ''}</span>`; };
  // Spielfeld wie im Spiel: vorne 4-3-2, hinten 5-6-1 (Plätze der Aufstellung). opt.ers = [[wer fehlt, wer dafür spielt], …], opt.subs = [[Ballwechsel, raus, rein], …]
  function teamHtml(s, e, li, O, opt = {}) {
    const fuer = new Map((opt.ers || []).filter(x => x[1]).map(([weg, da]) => [da, weg])), wann = new Map((opt.subs || []).map(u => [u[2], u[0]]));
    const has = id => !O || O.has(id), order = [3, 2, 1, 4, 5, 0], statt = id => fuer.has(id) ? T('statt ', 'for ') + name(fuer.get(id)) : '';
    const court = order.map(i => s[i] ? pl(s[i], statt(s[i]), !has(s[i])) : '<span class="pl"></span>').join('');
    const subs = [...new Set((e || []).filter(id => id && !s.includes(id)))], bank = (opt.bench || []).filter(id => id && id !== li && !s.includes(id) && !subs.includes(id));   // bank = gehört dazu, steht aber weder im Start noch am Ende
    return `<div class="team"><div class="court">${court}</div><div class="side">${li ? `<span class="lab">Libero</span>${pl(li, statt(li), !has(li))}` : ''}</div>
      ${subs.length ? `<div class="bench"><span class="lab">${T('Wechsel (kommen rein)', 'Subs (come in)')}</span><div class="pls">${subs.map(id => pl(id, [wann.has(id) ? T(`nach Ballw. ${wann.get(id)}`, `after rally ${wann.get(id)}`) : '', statt(id)].filter(Boolean).join(' · '), !has(id))).join('')}</div></div>` : ''}${bank.length ? `<div class="bench"><span class="lab">${T('Auch dabei (Bank oder nur kurz auf dem Feld)', 'Also in the team (bench or on court only briefly)')}</span><div class="pls">${bank.map(id => pl(id, statt(id), !has(id))).join('')}</div></div>` : ''}</div>
      ${shirabu(s, e)}${opt.note ? `<p class="small muted">${opt.note}</p>` : ''}`;
  }
  // Teams mit Bokuto (School Festival), in denen Shirabu (Blazing Beach) rausgeht (22.12.2026); ausführlich in cc/index.html (HFH.shirabuNote)
  const shirabu = (s, e) => s.includes(5505) && s.includes(5205) && (e || []).length && !e.includes(5205) ? `<p class="small"><b>${T('Warum geht Shirabu auf die Bank?', 'Why does Shirabu go to the bench?')}</b> ${T('Er startet nur wegen seines Strength-Bonus, der auch draußen bleibt. Bliebe er stehen und spielte zu, würde sein Focused Set Bokutos Awakening beenden, und die darin aufgebauten Boni wären weg.', 'He only starts for his Strength bonus, which stays after he leaves. If he stayed and set, his Focused Set would end Bokuto’s awakening and everything Bokuto built up in it.')}</p>` : '';
  const perHtml = per => Object.keys(OPP).filter(k => per[k] != null).map(k => `${OPP[k]} ${pc(per[k])}`).join(' · ');
  // Was sich je Boss-Typ ändert, das Größte zuerst: „Receive +12 % · Power +9 %“ (r und alt = CC-Ergebnis aus me/sparen.js, danach und heute)
  const jeBossZahl = (r, alt) => Object.keys((r && r.boss) || {}).map(o => [o, r.boss[o].v - (alt && alt.boss && alt.boss[o] ? alt.boss[o].v : 0)]).filter(x => x[1] >= 0.1).sort((a, b) => b[1] - a[1]);
  const jeBoss = (r, alt) => jeBossZahl(r, alt).map(([o, d]) => `${OPP[o]} +${pc(d)}`).join(' · ');
  // Greift mit der Karte jemand anders an als heute? „ · Hauptangreifer Bokuto ScF“
  const neuAn = (r, alt) => { const da = new Set(alt ? HFHSave.angreifer(alt).map(a => a[0]) : []), n = HFHSave.angreifer(r).map(a => a[0]).filter(id => !da.has(id)); return n.length ? ' · ' + T('Hauptangreifer ', 'main scorer ') + n.map(name).map(esc).join(', ') : ''; };
  // Team an den CC-Simulator geben (dieselbe Übergabe wie der Team-Scanner, cc/scantake.js). Mit id und best nimmt er das gemessene Team samt Potentials,
  // Memories, Wechseln und Coach; die Aufstellung daneben ist die Rückfallebene. opt.duel = Teams gegeneinander stellen, opt.more = das zweite, opt.reg = Region, opt.back = Adresse für „Zurück“,
  // opt.full = fertiges Team aus der Teamsuche gegen opt.opp, opt.fest = eigene Werte nicht einsetzen (die Suche hat „alles voll“ gerechnet)
  function toCC(r, label, opt = {}) {
    // Was in der Übergabe steht: HFHSave.uebergabe in me/sparen.js. Ein Grundteam ist für genau einen Boss gebaut (opt.opp).
    // fehlt = was dir davon noch fehlt: Es spielt dort voll ausgebaut mit, und der Simulator sagt das dazu
    const O = opt.duel ? null : owned().O, one = (r, name) => HFHSave.uebergabe(r, name, O);
    // sessionStorage: nur für den Simulator in diesem Tab. Aus dem localStorage nahm es ein anderer Tab, in dem er schon offen war (24.12.2026)
    try { sessionStorage.setItem('hfh:scan:handoff', JSON.stringify(Object.assign({ v: 2, t: Date.now(), src: 'me', reg: opt.reg || P.reg, run: true, est: 0, vals: {}, opp: opt.opp }, one(r, label || 'For you'), opt.duel ? { duel: 1, back: opt.back } : {}, opt.full ? { full: opt.full, fest: opt.fest } : {}, opt.more ? { more: [one(opt.more.r, opt.more.name)] } : {}))); } catch (e) {}
    toast(opt.more ? T('Teams gehen an den CC-Simulator …', 'Sending the teams to the CC simulator …') : T('Team geht an den CC-Simulator …', 'Sending the team to the CC simulator …'));
    setTimeout(() => go('#cc/lineup'), 300);
  }
  // Peak-Team aus der Teamsuche an den Peak-Simulator (peak/comtake.js nimmt es in einem eigenen Bereich auf, das eigene Peak-Team dort bleibt)
  function toPeak(team, label, side) {
    try { sessionStorage.setItem('hfh:peak:team', JSON.stringify({ t: Date.now(), team, name: label, reg: P.reg, side })); } catch (e) { return toast(T('Dein Browser blockiert den Speicher, darum geht das hier nicht.', 'Your browser blocks storage, so this does not work here.')); }
    toast(T('Team geht an den Peak-Simulator …', 'Sending the team to the Peak simulator …')); setTimeout(() => go('#peak/lineup'), 300);
  }
  const regSeg = (on = P.reg) => `<span class="seg" role="group" aria-label="Region"><button type="button" data-reg="gl" class="${on === 'gl' ? 'on' : ''}">Global</button><button type="button" data-reg="jp" class="${on === 'jp' ? 'on' : ''}">JP</button></span>`;   // on = gezeigte Region (ein geteilter Vergleich kann von der eigenen abweichen)

  // ---------------------------------------------------------------- Seite "For you"
  let acct = null;   // {on, user} aus /api/acct/me; konten = Konto-Mitschnitte vom HFH Client (neueste zuerst)
  let konten = null;
  function renderMe() {
    if (P.start && owned().n && !HFHMeStart.ende(A, $('#pg-for-you'))) return;
    const el = $('#pg-for-you'), { O, n, src } = owned(), reg = P.reg;
    const head1 = kopfText(T('Für dich', 'For you'), T('Deine besten Teams aus deinen Karten, und die eine Karte, die dir am meisten bringt.', 'Your best teams from the cards you own, and the one card that helps you most.'),
      `${T('Mit den besten Teams aus den Simulatoren und dem eigenen Bestteam jeder Karte.', 'With the best teams from the simulators and every card’s own best team.')} ${ersatzSatz()}`);
    const k = HFHBesitz.wessen(), kn = k && esc(k.name || T('Mein Account', 'My account')), wer = !k ? '' : ' · ' + (k.frage ? T('von welchem Account?', 'from which account?') : T(`Account „${kn}“`, `account “${kn}”`));   // mehrere Accounts im CC-Simulator: Wessen Karten sind das? Ist es unklar, fragt „Meine Karten“
    const imp = importBox();
    // Noch keine Karten: zwei Fragen (me/start.js). Danach, oder wenn die Karten inzwischen per Screenshot oder Konto kamen, sucht die Seite gleich los (ende)
    if (!n) { el._plan = null; HFHMeFinder.zeig(null); HFHMePeakFinder.zeig(null); HFHMeStart.zeig(el, A); return; }
    const pk = plaene(reg, O), cp = pk.cc;
    let tz = '';
    try {
      const I = saveInputs(), R = I.warte ? nachladen() : HFHSave.plan(D, I);
      const erst = v => T('erstes Team', 'first team') + ', ' + quote(v);
      const was = (pl, isCC) => isCC ? (R.cc.now.v > 0 ? '+' + pc(pl.d) : erst(pl.v)) : ['def', 'atk'].map(k => peakSeite(pl, R.peak.now, k)).filter(x => x.besser).map(x => x.neu ? `${x.lab}: ${erst(x.v)}` : `${x.lab} +${num(x.d)}${T(' Pp.', ' pts')}`).join(' · ');
      const say = (pl, isCC) => !pl.pick.length ? T('sparen', 'save') : pl.pick.map(name).map(esc).join(' + ') + ` (${was(pl, isCC)})`;
      tz = `<div class="box hi row"><span>🐷 <b>${T('Worauf sparen?', 'What to save for?')}</b> ${R ? `CC: <b>${say(R.cc.plan, 1)}</b> · Peak: <b>${say(R.peak.plan, 0)}</b>` : T('rechnet …', 'working it out …')}</span><span class="sp"></span><button type="button" class="btn sm pri" data-go="#me/save">${T('Ganzer Plan', 'Full plan')}</button></div>`;
    } catch (e) { console.warn('save', e); }
    const oben = P.modus === 'peak' ? 'peak' : 'cc';   // was in den zwei Fragen gewählt wurde, steht oben. Umschalten geht hier
    const seit = HFHMeSeit.kasten(A, { reg, O, alle: src.alle, nr: P.nr, wer: k && !k.frage ? k.name : '', pk });   // was seit dem letzten Besuch anders ist (me/seit.js)
    const kopf = head1 + imp + seit + tz + `<div class="row" style="margin:4px 0 8px">${regSeg()}<span class="seg" role="group" aria-label="${T('Was steht oben?', 'What comes first?')}">${[['cc', 'CC'], ['peak', 'Peak']].map(([k, t]) => `<button type="button" data-modus="${k}" class="${k === oben ? 'on' : ''}" aria-pressed="${k === oben}">${t}</button>`).join('')}</span><label class="chk"><input type="checkbox" id="nrChk"${P.nr ? ' checked' : ''}> ${T('N- und R-Karten zählen als vorhanden', 'Count N and R cards as owned')}</label><span class="sp"></span><span class="small muted">${n} ${T('Karten', 'cards')}${wer} · <a href="#" data-go="#scan/account">${T('ändern', 'edit')}</a></span></div>` + nurJapan(reg, src);
    // CC
    let h = `<h2>🏐 ${T('Deine besten Club-Contest-Teams', 'Your best Club Contest teams')}</h2>`;
    if (cp.best) {
      h += `<div class="box hi" id="ccBest">${bossBox(cp.best, O)}</div><div id="finder"></div>`;
      if (cp.alt.length) h += `<details class="more"><summary>${T('Andere Teams, die du schon stellen kannst', 'Other teams you can already field')}</summary>${cp.alt.map((r, i) => `<div class="box"><div class="row"><b>${pc(r.v)}</b><span class="muted small">${T('Bestteam von', 'best team of')} ${esc(name(r.id))}${jpNote(r) && ' · ' + jpNote(r)}</span><span class="sp"></span><button type="button" class="btn sm" data-cc="alt${i}">▶ CC</button></div>${teamHtml(r.s, r.e, r.li, O, { bench: r.bank })}</div>`).join('')}</details>`;
    } else {
      h += `<div id="finder"></div><div class="box"><p>${T('Mit deinen Karten geht noch keins der gemessenen Teams auf, auch nicht mit Ersatz. Am nächsten dran:', 'Your cards do not complete any of the measured teams yet, not even with stand-ins. Closest:')}</p>${cp.close.map((r, i) => `<div class="box"><div class="row"><b>${pc(r.v)}</b>${r.nur ? `<span class="small">${T('gegen', 'vs')} ${OPP[r.nur]}</span>` : ''}<span class="warn small">${T('fehlt', 'missing')}: ${r.miss.map(name).join(', ')}</span>${jpNote(r) && `<span class="muted small">${jpNote(r)}</span>`}<span class="sp"></span><button type="button" class="btn sm" data-cc="close${i}">▶ CC</button></div>${teamHtml(r.s, r.e, r.li, O, { bench: r.bank })}</div>`).join('')}</div>`;
    }
    // Karte mit dem größten Gewinn
    h += `<h2>💎 ${T('Diese Karte bringt dir am meisten: Club Contest', 'This card helps you most: Club Contest')}</h2>`;
    if (cp.gains.length) {
      const g0 = cp.gains[0];
      h += `<div class="box hi"><div class="li r-${esc(card(g0.id)[1])}" style="border:0;padding:0;background:none"><span class="hd"><img src="${head(g0.id)}" alt=""></span><span class="t"><b>${esc(name(g0.id))}</b><small>${esc(card(g0.id)[1])} · ${esc(card(g0.id)[2])} · ${esc(card(g0.id)[3])}</small></span>${gewinn(g0, cp)}</div>
        ${gewinnTeam(g0, cp, O)}</div>`;
      if (cp.gains.length > 1) h += `<div class="list">${cp.gains.slice(1, 6).map(g => gainRow(g, cp)).join('')}</div>`;
    } else h += `<div class="box">${cp.best ? T('Keine einzelne Karte macht deine Teams um mehr als 1 % stärker (kleinere Unterschiede liegen in der Messgenauigkeit). ', 'No single card makes your teams more than 1% stronger (smaller differences are within measuring accuracy). ')
      + (cp.near.length ? T('Zwei zusammen schon, sie stehen gleich darunter.', 'Two together do, see right below.') : (cp.base >= 97 ? T('Du hast schon alles für die besten Teams. ', 'You already have everything for the best teams. ') : '') + T('Schau unter „Banner-Wert“, was als Nächstes kommt.', 'Check “Banner worth” for what comes next.')) : T('Dir fehlen für jedes Team noch mindestens zwei Karten.', 'You are at least two cards away from every team.')}</div>`;
    if (cp.near.length) h += `<details class="more"><summary>${T('Zwei Karten zusammen', 'Two cards together')}</summary><div class="list" style="margin-top:8px">${cp.near.map(r => `<div class="li"><span class="hd"><img src="${head(r.miss[0])}" alt=""></span><span class="t"><b>${r.miss.map(name).map(esc).join(' + ')}</b><small>${jeBoss(r, cp.best)}${jpNote(r) && ' · ' + jpNote(r)}</small></span><span class="v">${pc(r.v)}${cp.best ? `<small>+${pc(r.v - cp.base)}</small>` : ''}</span></div>`).join('')}</div></details>`;
    // Peak
    const cc = h;
    h = `<h2>⛰️ ${T('Dein bestes Peak-Team', 'Your best Peak team')}</h2><div class="cols" id="peakBest" style="grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr))">${['def', 'atk'].map(k => peakBox(k, pk[k], O)).join('')}</div>
      <p class="small muted">${T('Aus der Peak-Meta des Simulators: Abwehr = wie oft das Team gegen die Angriffs-Teams hält, Angriff = Siegquote gegen die Abwehr-Teams derselben Region. Das sind die stärksten Teams von heute: Gegen schwächere Gegner gewinnst du öfter.', 'From the simulator’s Peak meta: defense = how often the team holds against the attack teams, attack = win rate against the defenses of the same region. Those are today’s strongest teams: against weaker opponents you win more often.')} <a href="#" data-go="#peak/meta">${T('Zur Peak-Meta', 'Open Peak meta')}</a></p><div id="finderPeak"></div>`;
    h += `<h2>💎 ${T('Diese Karte bringt dir am meisten: Peak', 'This card helps you most: Peak')}</h2><div class="cols" style="grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr))">${['def', 'atk'].map(k => peakGainBox(k, pk[k], O)).join('')}</div>`;
    const fuss = `<p class="small muted" style="margin-top:22px">${T('Stand', 'Data')}: ${ccStand()} · Peak ${stand(D.peak.date)}${D.peak.ver ? ` (Sim ${esc(D.peak.ver)})` : ''}.</p>`;
    el.innerHTML = kopf + (oben === 'peak' ? h + cc : cc + h) + fuss + alt(VER.cc, VER.pk);
    el._plan = cp; el._peak = pk;
    finder();
  }
  // ---- CC mit Ersatz: je Boss-Typ ein eigenes Team aus deinen Karten (me/sparen.js, strongest). Vorgewählt ist der Boss dieser Woche, den kennt die Seite nur in Global
  let bossTab = null;
  const wochenBoss = () => (P.reg === 'jp' ? null : (A.week() || {}).opp) || null;
  const bossWahl = r => [bossTab, wochenBoss()].find(o => o && r.boss[o]) || Object.keys(r.boss).reduce((a, b) => r.boss[b].v > r.boss[a].v ? b : a);
  // Wer fehlt, und wer spielt dafür? ers = [[wer fehlt, wer dafür spielt (0 = niemand), was vom Wert bleibt], …], was am meisten kostet, zuerst
  const ersatzTxt = ers => T('Diese Karten fehlen dir, dafür spielt der beste Ersatz, den du hast: ', 'You are missing these cards, the best stand-in you own plays instead: ') + ers.slice().sort((a, b) => a[2] - b[2]).map(([raus, rein, f]) => { const k = (1 - f) * 100, wie = k >= 0.5 ? T(`kostet etwa ${pc(Math.round(k))}`, `costs about ${pc(Math.round(k))}`) : T('kostet fast nichts', 'costs next to nothing');
    return rein ? T(`${esc(name(rein))} statt <b>${esc(name(raus))}</b> (${wie})`, `${esc(name(rein))} for <b>${esc(name(raus))}</b> (${wie})`) : T(`niemand statt <b>${esc(name(raus))}</b> (${wie})`, `nobody for <b>${esc(name(raus))}</b> (${wie})`); }).join(', ') + '.';
  // Die Teamsuche (me/finder.js) bekommt die Karten, die Skill-Stufen und die Teams aus der Liste, gegen den Boss, der hier gewählt ist
  function finder() {
    const { O, src } = owned(), r = ($('#pg-for-you')._plan || {}).best, I = saveInputs();
    HFHMeFinder.zeig($('#finder'), A, { reg: P.reg, O: HFHSave.zaehlt(D, P.reg, O), sicher: src.alle, sk: I.sk, boss: r && r.boss ? OPP[bossWahl(r)].toLowerCase() : '', liste: r && r.boss, waehle: r && r.boss ? neuerBoss : null });
    const pk = $('#pg-for-you')._peak || {}, team = k => pk[k] && pk[k].best;
    HFHMePeakFinder.zeig($('#finderPeak'), A, { reg: P.reg, O: HFHSave.zaehlt(D, P.reg, O), sicher: src.alle, sk: I.sk, boss: '', liste: { a: team('atk'), d: team('def') }, waehle: null });
  }
  // Boss-Typ gewählt, in der Liste oder in der Suche: Beide zeigen ihn, und der Fokus bleibt in dem Kasten, der oben steht
  function neuerBoss(o) {
    const pl = $('#pg-for-you')._plan, box = $('#ccBest'); bossTab = o; if (!pl || !pl.best || !pl.best.boss || !box) return;
    box.innerHTML = bossBox(pl.best, owned().O); finder(); const k = (box.classList.contains('zweite') && $('#finder [data-fgeg].on')) || box.querySelector(`[data-boss="${o}"]`); if (k) k.focus();
  }
  function bossBox(r, O) {
    const o = bossWahl(r), t = r.boss[o], w = wochenBoss(), viel = Object.values(r.boss).some(x => (x.ers || []).length > 3);
    return `<div class="row"><div><div class="big">${pc(r.v)}</div><div class="small muted">${T('der Punkte des stärksten Teams', 'of the strongest team’s points')} (${P.reg === 'jp' ? 'JP' : 'Global'}, ${T('Mittel der vier Boss-Typen', 'average of the four boss types')})</div></div></div>
      <div class="bar" style="margin:10px 0 8px"><i style="width:${Math.max(3, Math.min(100, r.v))}%"></i></div>
      <div class="bosse" role="group" aria-label="${T('Boss-Typ', 'Boss type')}">${Object.keys(OPP).filter(k => r.boss[k]).map(k => `<button type="button" data-boss="${k}" aria-pressed="${k === o}"><b>${OPP[k]}</b><span>${pc(r.boss[k].v)}</span>${k === w ? `<small>${T('diese Woche', 'this week')}</small>` : ''}</button>`).join('')}</div>
      ${teamHtml(t.s, t.e, t.li, O, { bench: t.bank, ers: t.ers, subs: t.subs })}
      <p class="small">${T('Hauptangreifer', 'Main scorer')}: <b>${esc(name(t.main))}</b>${t.tak && t.tak.cd ? ' · ' + T('Aufschlag-Trick: an (den ersten Punkt abgeben)', 'Serve trick: on (give the first point away)') : ''}${jpNote(t) && ' · ' + jpNote(t)}</p>
      <p class="small">${(t.ers || []).length ? ersatzTxt(t.ers) : T('Dir fehlt keine Karte aus diesem Team.', 'You own every card of this team.')}</p>
      <div class="row"><button type="button" class="btn pri" data-cc="boss">▶ ${T(`Team gegen ${OPP[o]} im CC-Simulator öffnen`, `Open the team vs ${OPP[o]} in the CC simulator`)}</button></div>
      <p class="small muted">${viel ? T('Jeder Ersatz ist einzeln gemessen. Fehlen viele Karten, ist die Zahl eine Schätzung. ', 'Every stand-in is measured on its own. With many missing cards the number is an estimate. ') : ''}${T('Gerechnet wird mit vollen Werten (Level 80, Potentials nach Guide). Der CC-Simulator spielt das Team mit deinen echten Werten, und der Team Coach dort sucht von hier aus weiter.', 'This assumes full builds (level 80, potentials from the guide). The CC simulator plays the team with your real values, and the Team Coach there keeps searching from here.')}</p>${neuNote(P.reg)}`;
  }
  const gewinn = (g, p) => `<span class="v">${p.best ? '+' + pc(g.d) : T('erstes Team', 'first team')}<small>${p.best ? pc(p.base) + ' → ' : ''}${pc(g.v)}</small></span>`;
  // Was die Karte ändert, als Satz und als Aufstellung gegen den Boss-Typ, bei dem sie am meisten bringt
  function gewinnTeam(g, p, O) {
    const o = (jeBossZahl(g.r, p.best)[0] || [])[0], t = g.r.boss[o], n = esc(name(g.id));
    return `<p class="small">${p.best ? T(`Mit ${n} kommen deine Teams im Schnitt auf <b>${pc(g.v)}</b> statt ${pc(p.base)}: ${jeBoss(g.r, p.best)}.`, `With ${n} your teams average <b>${pc(g.v)}</b> instead of ${pc(p.base)}: ${jeBoss(g.r, p.best)}.`) : T(`Mit ${n} ist dein erstes Team vollständig.`, `With ${n} your first team is complete.`)} ${bannerHint(g.id)}</p>
      <p class="small muted">${T(`So steht dein Team dann gegen ${OPP[o]}:`, `Your team vs ${OPP[o]} then looks like this:`)}</p>${teamHtml(t.s, t.e, t.li, new Set([...O, g.id]), { bench: t.bank, ers: t.ers, subs: t.subs })}`;
  }
  function gainRow(g, p) {
    const c = card(g.id);
    return `<div class="li r-${esc(c[1])}"><span class="hd"><img src="${head(g.id)}" alt="" loading="lazy"></span><span class="t"><b>${esc(c[0])}</b><small>${esc(c[1])} · ${esc(c[2])} · ${jeBoss(g.r, p.best)}${jpNote(g.r) && ' · ' + jpNote(g.r)}${bannerHint(g.id, true)}</small></span>${gewinn(g, p)}</div>`;
  }
  // Ein Peak-Team mit gemessenem Ersatz (bank, me/sparen.js) zeigt auch, wer für wen spielt und wann gewechselt wird, eins aus der Meta-Liste nur seine Aufstellung
  const mitErsatz = t => t.bank ? { bench: t.bank, ers: t.ers, subs: t.subs } : {};
  function peakGainBox(k, p, O) {
    const lab = k === 'def' ? T('Abwehr (Defense)', 'Defense') : T('Angriff (Attack)', 'Attack');
    const g0 = p.gains[0], zwei = p.near.length ? `<details class="more"><summary>${T('Zwei Karten zusammen', 'Two cards together')}</summary><div class="list" style="margin-top:8px">${p.near.map(r => `<div class="li"><span class="hd"><img src="${head(r.miss[0])}" alt="" loading="lazy"></span><span class="t"><b>${r.miss.map(name).map(esc).join(' + ')}</b>${jpNote(r) && `<small>${jpNote(r)}</small>`}</span><span class="v">${pc(r.sc)}<small>+${pc(r.sc - p.base)}</small></span></div>`).join('')}</div></details>` : '';
    if (!g0) return `<div class="box" style="padding:12px"><b>${lab}</b><p class="small muted">${p.best ? zwei ? T('Keine einzelne Karte hebt dein Team um mehr als 1 Punkt. Zwei zusammen schon, sie stehen gleich darunter.', 'No single card lifts your team by more than 1 point. Two together do, see right below.') : p.top && p.base < 0.9 * p.top.sc ? T('Keine einzelne Karte hebt dein Team um mehr als 1 Punkt. Erst mehrere neue Karten zusammen machen es stärker: Welche sich lohnen, steht unter „Worauf sparen?“.', 'No single card lifts your team by more than 1 point. It takes several new cards together: “What to save for?” shows which ones pay off.') : T('Keine einzelne Karte hebt dein bestes Team um mehr als 1 Punkt – du hast hier schon ein Top-Team.', 'No single card lifts your best team by more than 1 point – you already have a top team here.') : T('Keine einzelne Karte macht ein Meta-Team komplett. Schau oben, was dir am nächsten fehlt.', 'No single card completes a meta team. See above what you are closest to.')}</p>${zwei}</div>`;
    const c = card(g0.id), val = k === 'def' ? T('hält', 'holds') : T('gewinnt', 'wins');
    return `<div class="box hi" style="padding:12px"><div class="row"><b>${lab}</b><span class="sp"></span><span class="good"><b>${p.best ? '+' + pc(g0.d) : T('erstes Team', 'first team')}</b></span></div>
      <div class="li r-${esc(c[1])}" style="border:0;padding:6px 0;background:none"><span class="hd"><img src="${head(g0.id)}" alt="" loading="lazy"></span><span class="t"><b>${esc(c[0])}</b><small>${esc(c[1])} · ${esc(c[2])} · ${esc(c[3])}</small></span><span class="v">${p.best ? pc(p.base) + ' → ' : ''}${pc(g0.r.sc)}<small>${val}</small></span></div>
      <p class="small">${(g0.r.ers || []).length ? T('So steht dein Team dann:', 'Your team then looks like this:') : T(`Damit kannst du dieses Meta-Team stellen${g0.r.spec ? ' (Specialty ' + esc(g0.r.spec) + ')' : ''}.`, `With it you can field this meta team${g0.r.spec ? ' (specialty ' + esc(g0.r.spec) + ')' : ''}.`)} ${jpNote(g0.r) && `<span class="muted">(${jpNote(g0.r)})</span> `}${bannerHint(g0.id)}</p>${teamHtml(g0.r.s, g0.r.e, g0.r.li, new Set([...O, g0.id]), mitErsatz(g0.r))}
      ${p.gains.length > 1 ? `<p class="small muted">${T('Danach', 'Next')}: ${p.gains.slice(1, 4).map(g => `${esc(name(g.id))} ${p.best ? '+' + pc(g.d) : pc(g.r.sc)}`).join(' · ')}</p>` : ''}${zwei}</div>`;
  }
  function peakBox(k, p, O) {
    const t = p.best || p.close[0]; if (!t) return `<div class="box"><b>${k === 'def' ? T('Abwehr', 'Defense') : T('Angriff', 'Attack')}</b><p class="muted small">${T('Keine Daten', 'No data')}</p></div>`;
    const lab = k === 'def' ? T('Abwehr (Defense)', 'Defense') : T('Angriff (Attack)', 'Attack');
    const val = k === 'def' ? T('hält', 'holds') : T('gewinnt', 'wins'), dazu = [t.spec && 'Specialty: ' + esc(t.spec), p.top && p.top.sc > t.sc && T('bestes Team der Meta', 'best meta team') + ': ' + pc(p.top.sc)].filter(Boolean);
    return `<div class="box${p.best ? ' hi' : ''}" style="padding:12px"><div class="row"><b>${lab}</b><span class="sp"></span><span class="good"><b>${quote(t.sc)}</b> ${val}</span></div>${t.jp ? `<p class="small muted">${jpNote(t)}</p>` : ''}
      ${p.best ? '' : `<p class="small warn">${T('Fehlt dir noch', 'Still missing')}: ${t.miss.map(name).join(', ')}</p>`}
      ${teamHtml(t.s, t.e, t.li, O, mitErsatz(t))}${(t.ers || []).length ? `<p class="small">${ersatzTxt(t.ers)}</p>` : ''}${dazu.length ? `<p class="small muted">${dazu.join(' · ')}</p>` : ''}</div>`;
  }
  // läuft/kommt die Karte als Banner? (Global-Plan)
  function nextBanner(id) {
    const now = new Date().toISOString().slice(0, 16);
    return (D.rel.gl || []).filter(b => b[1] >= now && b[4].includes(id)).sort((a, b) => a[0] < b[0] ? -1 : 1)[0] || null;
  }
  function bannerHint(id, short) {
    if (P.reg !== 'gl') return '';
    const b = nextBanner(id); if (!b) return '';
    const run = b[0] <= new Date().toISOString().slice(0, 16);
    const t = run ? T(`Banner läuft noch bis ${fmtDate(b[1])}`, `banner runs until ${fmtDate(b[1])}`) : T(`Banner ${inDays(days(b[0]))} (${fmtDate(b[0])})`, `banner ${inDays(days(b[0]))} (${fmtDate(b[0])})`);
    return short ? ' · <span class="good">' + t + '</span>' : '<span class="good">' + t + '.</span>';
  }
  // Konto aus dem HFH Client: der Client lädt nach jedem Spiel-Login den Mitschnitt je Instanz/Spieler-ID ins Hub-Konto
  // (Dienst des Client-Threads: GET /api/client/konten, GET /api/client/konto?id=N; aktive Instanz in hfh:konto:active).
  function importBox() {
    if (!acct || !acct.on) return '';
    if (!acct.user) return `<div class="box row"><span>🖥️ ${T('Mit dem <b>HFH Client</b> kommt dein Konto mit einem Klick hierher. Dafür im Hub anmelden.', 'With the <b>HFH Client</b> your account comes here in one click. Log in to the Hub for that.')}</span><span class="sp"></span><button type="button" class="btn sm" data-go="#account">${T('Anmelden', 'Log in')}</button></div>`;
    if (!konten || !konten.length) return `<div class="box row"><span>🖥️ ${T('Noch kein Konto vom HFH Client. Den Client mit dem Hub verbinden, dann kommt dein Konto nach jedem Spiel-Login von selbst.', 'No account from the HFH Client yet. Connect the client to the Hub and your account arrives after every game login.')}</span></div>`;
    const act = ls.get('hfh:konto:active', null), sel = konten.find(k => act && k.id === act.id) || konten[0];
    const mine = ls.get('hfh:konto:last', null), fresh = !mine || +mine.capT < +sel.t;
    const lab = k => [k.name, k.instance, (k.region || '').toUpperCase()].filter(Boolean).join(' · ') + ' – ' + new Date(+k.t).toLocaleString(de ? 'de-DE' : 'en-GB', { dateStyle: 'short', timeStyle: 'short' });
    return `<div class="box row${fresh ? ' hi' : ''}"><span>🖥️ ${T('Konto vom HFH Client', 'Account from the HFH Client')}:</span>
      ${konten.length > 1 ? `<select id="kontoSel" class="btn sm">${konten.map(k => `<option value="${k.id}"${k === sel ? ' selected' : ''}>${esc(lab(k))}</option>`).join('')}</select>` : `<b>${esc(lab(sel))}</b>`}
      ${fresh ? '' : `<span class="small muted">${T('schon übernommen', 'already imported')}</span>`}<span class="sp"></span>
      <button type="button" class="btn${fresh ? ' pri' : ''} sm" id="kontoTake">⬇ ${T('Mit einem Klick übernehmen', 'Import in one click')}</button></div>`;
  }
  async function takeKonto(btn) {
    const s = $('#kontoSel'), id = s ? +s.value : konten[0].id, k = konten.find(x => x.id === id) || konten[0];
    btn.disabled = true;
    try {
      const r = await fetch('/api/client/konto?id=' + k.id, { credentials: 'same-origin' }); if (!r.ok) throw new Error(r.status);
      const j = await r.json(); if (!j || !j.msgs) throw new Error('empty');
      const cap = Object.assign({}, j, { t: +k.t, src: 'HFH Client' + (k.instance ? ' · ' + k.instance : '') });
      ls.set('hfh:konto:cap', cap); ls.set('hfh:konto:cap:peak', cap);
      ls.set('hfh:konto:active', { id: k.id, region: k.region, game_uid: k.game_uid, instance: k.instance, name: k.name, t: k.t });
      toast(T('Konto übernommen – der CC-Simulator trägt alles ein …', 'Account imported – the CC simulator fills everything in …'));
      setTimeout(() => go('#cc/inventory'), 500);
    } catch (e) { btn.disabled = false; toast(T('Konto konnte nicht geladen werden.', 'Could not load the account.')); }
  }
  async function loadAcct() {
    try { const r = await fetch('/api/acct/me', { credentials: 'same-origin' }); acct = r.ok ? await r.json() : null; } catch (e) { acct = null; }
    if (acct && acct.user) { try { const r = await fetch('/api/client/konten', { credentials: 'same-origin' }); konten = r.ok ? ((await r.json()).caps || []) : null; } catch (e) { konten = null; } }
    // Sparplan: Aufstellungen (Peak-Starter, Resonance Swap) aus dem aktiven Konto-Mitschnitt
    if (konten && konten.length) {
      const act = ls.get('hfh:konto:active', null), k = konten.find(x => act && x.id === act.id) || konten[0];
      try { const r = await fetch('/api/client/konto?id=' + k.id, { credentials: 'same-origin' }); if (r.ok) kontoCap = await r.json(); } catch (e) { kontoCap = null; }
    }
    if (cur === 'for-you') renderMe(); else if (cur === 'save') renderSave(); else if (mod()) PAGES[cur]();   // Skill-Stufen aus dem Konto kommen erst jetzt
  }

  // ---------------------------------------------------------------- Banner-Wert
  // Ohne Karten: ein Satz, was fehlt, und der eine Knopf dorthin
  const needCards = txt => `<div class="box hi need"><p>${txt}</p><button type="button" class="btn pri" data-go="#scan/account">🗂️ ${T('Karten eintragen', 'Add my cards')}</button></div>`;
  function renderBanners() {
    const el = $('#pg-banners'), { O, n, src } = owned(), reg = P.reg === 'jp' ? 'jp' : 'gl';
    const pk = n ? plaene(reg, O) : null, gmap = Object.fromEntries(['cc', 'def', 'atk'].map(k => [k, new Map(pk ? pk[k].gains.map(g => [g.id, g]) : [])]));
    const peakTxt = id => ['def', 'atk'].filter(k => gmap[k].has(id)).map(k => { const g = gmap[k].get(id); return `${k === 'def' ? T('Peak-Abwehr', 'Peak defense') : T('Peak-Angriff', 'Peak attack')} ${pk[k].best ? '+' + pc(g.d) : pc(g.r.sc) + ' (' + T('erstes Team', 'first team') + ')'}${g.r.jp ? ' (' + jpNote(g.r) + ')' : ''}`; }).join(' · ');
    const res = ls.get('hfh:konto:res', null), r = res && res.res;
    const now = new Date().toISOString().slice(0, 16);
    const list = (D.rel[reg] || []).filter(b => b[1] >= now).sort((a, b) => a[0] < b[0] ? -1 : 1).slice(0, 12);
    let h = kopfText(T('Banner-Wert', 'Banner worth'), T('Lohnt sich das Banner für <b>dein</b> Konto?', 'Is the banner worth it for <b>your</b> account?'),
      T('Die Zahl ist, um wie viel deine besten Club-Contest-Teams mit der Karte stärker werden, im Mittel der vier Boss-Typen. Darunter steht der Gewinn je Boss-Typ und ob sie dein Peak-Team (Abwehr/Angriff) stärker macht.', 'The number is how much stronger your best Club Contest teams get with the card, as the average of the four boss types. Below it you see the gain per boss type, and whether the card makes your Peak team (defense/attack) stronger.')) + `
      <div class="row">${regSeg()}<span class="sp"></span><button type="button" class="btn sm" data-go="#wiki/diamond-calculator">💎 ${T('Diamanten-Rechner & Pull-Planer', 'Diamond calculator & pull planner')}</button></div>`;
    h += nurJapan(reg, src);
    if (r) h += `<div class="stat">${r.diamonds != null ? `<div><span>${T('Diamanten', 'Diamonds')}</span><b>${(+r.diamonds).toLocaleString(de ? 'de-DE' : 'en-US')}</b></div>` : ''}${r.spTickets != null ? `<div><span>${T('SP-Tickets', 'SP tickets')}</span><b>${r.spTickets}</b></div>` : ''}${r.pity != null ? `<div><span>SP pity</span><b>${r.pity} / 140</b></div>` : ''}<div><span>${T('Stand', 'As of')}</span><b style="font-size:15px">${new Date(+res.t).toLocaleDateString(de ? 'de-DE' : 'en-GB')}</b></div></div>`;
    else h += `<p class="small muted">${T('Tipp: Mit der App oder dem HFH Client stehen hier auch deine Diamanten, SP-Tickets und deine Pity.', 'Tip: with the app or the HFH Client your diamonds, SP tickets and pity show up here too.')}</p>`;
    if (!n) h += needCards(T('Trag erst deine Karten ein, dann steht bei jeder Karte, was sie dir bringt.', 'Add your cards first, then every card shows what it gives you.'));
    if (!list.length) h += `<div class="empty">${T('Keine Banner im Plan.', 'No banners in the plan.')}</div>`;
    // Wer in den gemessenen Teams dieser Region steht, auch nur als Ersatz, ist hier gemessen, selbst wenn die Tierliste ihn noch nicht kennt
    const imTeam = new Set((D.cc.teams || []).filter(t => t[reg === 'jp' ? 'j' : 'v']).flatMap(t => [...t.s, ...t.b, t.li, ...Object.values(t.al).flatMap(a => a.filter((x, i) => !(i % 2)))]));
    const art = k => T(k, k.replace('-Auswahl', ' Select'));   // SP, UR, SP-Auswahl, UR-Auswahl
    const rat = n ? ratgeber(O) : null;
    list.forEach(b => {
      const run = b[0] <= now, nm = (b[3] && (de ? b[3].de : b[3].en)) || b[2];
      h += `<div class="ban${run ? ' now' : ''}"><h3><span class="pill ${run ? 'now' : 'soon'}">${run ? T('läuft', 'live') : inDays(days(b[0]))}</span>${esc(nm)}<span class="small muted">${esc(art(b[2]))} · ${fmtDate(b[0])} – ${fmtDate(b[1])}</span></h3>${b[2] === 'SP-Auswahl' ? `<p><button type="button" class="btn" data-go="#me/pick">☝️ ${T(`Welche der ${b[4].length} SP soll ich nehmen?`, `Which of the ${b[4].length} SPs should I pick?`)}</button></p>` : rat ? rat(b, run) : ''}<div class="list">`;
      b[4].forEach(id => {
        const c = card(id), g = gmap.cc.get(id), has = O.has(id), tl0 = (D.cc[reg] || []).find(x => x[0] === id);
        const tj = !tl0 && reg === 'gl' ? (D.cc.jp || []).find(x => x[0] === id) : null, tl = tl0 || tj;
        let v = '';
        if (!n) v = tl ? `<span class="muted">${T('Rang', 'tier')} ${esc(tl[1])}</span>` : '';
        else if (has) v = `<span class="muted">${T('hast du', 'owned')}</span>`;
        else if (g) v = (pk.cc.best ? `CC +${pc(g.d)}<small>${T('für deine CC-Teams', 'for your CC teams')}</small>` : `CC ${pc(g.r.v)}<small>${T('erstes Team', 'first team')}</small>`) + (g.r.jp ? `<small>${jpNote(g.r)}</small>` : '');
        else if (tj && !imTeam.has(id)) v = `<span class="muted">CC ±0<small>${T('gemessen mit JP-Teams', 'measured with JP teams')}</small></span>`;
        else if (tl || imTeam.has(id)) v = `<span class="muted">CC ±0<small>${T('unter 1 % für dich', 'under 1% for you')}</small></span>`;
        else v = `<span class="muted small">${T('noch nicht gemessen', 'not measured yet')}</span>`;
        h += `<div class="li r-${esc(c[1])}"><span class="hd"><img src="${head(id)}" alt="" loading="lazy"></span><span class="t"><b>${tl ? `<span class="tier t-${esc(tl[1])}" title="${tj ? 'JP' : ''}">${esc(tl[1])}${tj ? ' JP' : ''}</span>` : ''}${esc(c[0])}</b><small>${esc(c[1])} · ${esc(c[2])} · ${esc(c[3])}${g ? ' · ' + jeBoss(g.r, pk.cc.best) : ''}${bestTxt(id, reg)}${n && !has && peakTxt(id) ? ' · <span class="good">' + peakTxt(id) + '</span>' : ''}</small></span><span class="v">${v}</span></div>`;
      });
      h += `</div></div>`;
    });
    if (n) h += neuNote(reg);
    h += `<p class="small muted">${T('Release-Plan aus den Spieltabellen', 'Release plan from the game tables')} (${stand(D.rel.made)}). <a href="#" data-go="#wiki/banners">${T('Alle Banner', 'All banners')}</a></p>`;
    el.innerHTML = h + alt(n ? VER.cc : VER.rang, n && VER.pk);   // ohne Karten stehen hier nur die Ränge der Tierliste
  }

  // „Warten oder ziehen?“ (25.12.2026): ein Satz je Banner, aus demselben Plan wie „Worauf sparen?“, für CC und Peak getrennt. Keine eigene Rechnung daneben
  function ratgeber(O) {
    const I = saveInputs(); if (I.warte) { nachladen(); return null; }
    const R = HFHSave.plan(D, I), da = new Set([...HFHSave.zaehlt(D, P.reg, O)].filter(id => D.cards[id])), plan = [['CC', R.cc.plan, c => c.cc], ['Peak', R.peak.plan, c => (c.pDef + c.pAtk) / 2]], cand = new Map(R.cands.map(c => [c.id, c])), und = L => L.map(esc).join(T(' und ', ' and '));
    return (b, run) => {
      const neu = b[4].filter(id => !O.has(id)), satz = (art, kopf, text) => `<p class="rat ${art}"><b>${kopf}</b> ${text} <a href="#" data-go="#me/save">${T('Zum Plan', 'See the plan')}</a></p>`;
      if (!neu.length) return `<p class="rat"><b>${T('Warten.', 'Wait.')}</b> ${b[4].length > 1 ? T('Du hast schon alle Karten daraus.', 'You already own every card in it.') : T('Du hast die Karte schon.', 'You already own the card.')}</p>`;
      if (!neu.some(id => cand.has(id))) return '';
      // [[CC, Karten], [Peak, Karten]] -> je Karte ein Eintrag: „Tendo WB für CC und Peak“
      const je = (L, f) => { const m = new Map(); L.forEach(([t, ids]) => ids.forEach(id => m.set(id, [...(m.get(id) || []), t]))); return und([...m].map(([id, t]) => f(name(id), t.join(T(' und ', ' and ')), id))); };
      const ja = plan.map(([t, p]) => [t, neu.filter(id => p.pick.includes(id))]);
      if (ja.some(x => x[1].length)) return satz('ja', run ? T('Ziehen.', 'Pull.') : T('Dafür sparen.', 'Save for it.'), T('In deinem Plan: ', 'In your plan: ') + je(ja, (n, t) => T(`${n} für ${t}`, `${n} for ${t}`)) + '.');
      // Die Teamsuche auf „Für dich“ kennt mehr Teams als der Plan: Hat sie mit der Karte ein deutlich stärkeres gefunden, steht das hier
      const fund = [['CC', window.HFHMeFinder, d => `+${num(100 * d, 0)} %`], ['Peak', window.HFHMePeakFinder, d => T(`+${num(100 * d, 0)} Punkte Siegquote`, `+${num(100 * d, 0)} points win rate`)]]
        .flatMap(([t, F, z]) => neu.map(id => [id, t, F && F.gewinn ? F.gewinn(id, P.reg, da, I.sk) : 0, z])).filter(x => x[2] > 0).sort((x, y) => y[2] - x[2]).slice(0, 3);
      if (fund.length) return satz('ja', T('Kann sich lohnen.', 'Can be worth it.'), T('Deine Teamsuche fand mit ', 'Your team search found a stronger team with ') + und(fund.map(([id, t, d, z]) => `${name(id)} (${t}: ${z(d)})`)) + T(' ein stärkeres Team. Im Plan steht die Karte nicht.', '. The card is not in your plan.'));
      // nicht im Plan: Bringt sie trotzdem etwas, und wofür lohnt sich das Sparen mehr? „Mehr“ steht nur da, wo es stimmt: für dieselbe Seite (CC oder Peak) und nur mit größerem Gewinn
      const W = plan.map(([t, p, wert]) => { const x = Math.max(0, ...neu.map(id => cand.has(id) ? wert(cand.get(id)) : 0)), L = p.pick.filter(id => cand.has(id)).sort((a, b) => cand.get(a).s < cand.get(b).s ? -1 : 1), eine = L.find(id => wert(cand.get(id)) > x);   // die nächste, die mehr bringt
        return { t, x, neu: neu.filter(id => cand.has(id) && wert(cand.get(id)) >= (t === 'CC' ? 1 : .5)), mehr: eine ? [eine] : p.d > x ? L.slice(0, 3) : [] }; });
      const gut = W.filter(w => w.neu.length), hilft = gut.length > 0, viele = new Set(gut.flatMap(w => w.neu)).size > 1, vor = (hilft ? gut : W).filter(w => w.mehr.length), knapp = gut.filter(w => !w.mehr.length);
      const lieber = vor.length && (run || hilft) ? T(' Mehr bringt dir ', ' You gain more from ') + je(vor.map(w => [w.t, w.mehr]), (n, t, id) => { const c = cand.get(id); return `${n} (${t}, ${c.live ? T('läuft', 'live now') : T('ab ', 'from ') + fmtDate(c.s)})`; }) + '.' : '';
      const geld = knapp.length && vor.length ? T(` Für ${knapp[0].t} reicht dein Guthaben noch nicht sicher.`, ` For ${knapp[0].t} your savings are not surely enough yet.`) : '';
      return satz('', T('Warten.', 'Wait.'), (hilft ? je(gut.map(w => [w.t, w.neu]), (n, t) => `${n} (${t})`) + (vor.length ? T(viele ? ' helfen dir zwar.' : ' hilft dir zwar.', ' would help you.') : T(viele ? ' helfen dir, dein Guthaben reicht aber noch nicht sicher.' : ' hilft dir, dein Guthaben reicht aber noch nicht sicher.', ' would help you, but your savings are not surely enough yet.'))
        : T(neu.length > 1 ? 'Keine der Karten macht deine Teams spürbar stärker.' : 'Die Karte macht deine Teams nicht spürbar stärker.', neu.length > 1 ? 'None of the cards makes your teams noticeably stronger.' : 'The card does not make your teams noticeably stronger.')) + lieber + geld);
    };
  }

  // ---------------------------------------------------------------- Worauf sparen? (me/sparen.js, 15.12.2026)
  // Emder: aus Karten/Teams des Spielers und den kommenden Bannern vorschlagen, was man als Nächstes holt oder worauf man spart,
  // getrennt für CC und Peak; dazu Resonance Swap (Quelle = Karte ohne Nutzen, Ziel = Spieler des besten Teams).
  let kontoCap = null;   // letzter Konto-Mitschnitt vom HFH Client (für Aufstellungen und Skill-Stufen)
  function saveInputs(srv = P.reg) {   // srv: „Welche SP?“ fragt immer nach Global, das Auswahl-Banner gibt es nur dort
    const { O, n } = owned();
    // Skill-Stufen (Resonanz): aus dem Konto-Mitschnitt, sonst aus "Mein Account" im CC-Simulator
    const ko = HFHBesitz.konto(), sk = HFHSave.rosterSk(ko.roster, D.cards, !!(ko.own || {}).game);
    let peakF = null, ccF = null;
    const cap = kontoCap || ls.get('hfh:konto:cap:peak', null);
    if (cap && window.HFHKonto && HFHKonto.formations) {
      try {
        const acc = { players: [], formations: HFHKonto.formations(cap) }, x = HFHSave.fromAccount(acc);
        peakF = x.peakF; ccF = x.ccF;
        const ss = HFHKonto.skillSums(cap); for (const id in ss) if (ss[id]) sk.set(+id, ss[id]);
      } catch (e) { /* alter Mitschnitt ohne 0x0B01 */ }
    } else {   // Peak hat den Mitschnitt schon übernommen und gelöscht: „Mein Account“ hat die Aufstellungen noch (cc/konten.js), bis etwas Neueres ohne Aufstellungen dazukommt (Scan-Datei)
      const own = HFHBesitz.konto().own || {}, tm = own.teams, list = tm && tm.game === own.game && Array.isArray(tm.list) ? tm.list : [];
      const x = HFHSave.fromAccount({ players: [], formations: list.filter(f => f && [f.court, f.bench, f.uses].every(Array.isArray)) });
      peakF = x.peakF; ccF = x.ccF;
    }
    // Diamanten, Tickets, Pity und Einnahmen: derselbe Stand wie im Diamanten-Rechner (me/geld.js). Nur eine eigene Zahl am Tag gehört dieser Seite
    const reg = srv === 'jp' ? 'jp' : 'gl', G = HFHGeld.hole(reg, P), eigen = P.perDay != null && P.perDay !== '';
    // Kopien, die jemand auf „Welche SP?“ eingetragen hat, gelten dort und beim Hinweis zum Auswahl-Banner, bis das Konto etwas Neues meldet
    const kopien = new Map(sk); for (const id in P.cop || {}) if (P.cop[id][1] === (sk.get(+id) || 0)) kopien.set(+id, P.cop[id][0]);
    // Gegner-Specialties aus Peak-Mitschnitten (HFH Client legt {p,q,b,r} ab), sonst null = Peak-Meta
    let oppMeta = null; try { oppMeta = JSON.parse(localStorage.getItem('hfh:peak:opp') || 'null'); } catch (e) {}
    return { reg, O, n, sk, kopien, res: G.res, at: G.at, stock: eigen ? null : G.stock, perDay: eigen ? +P.perDay || 0 : null, mitTix: true, eigen, vom: G.vom, warte: G.warte, kaputt: G.kaputt, peakF, ccF, oppMeta, goal: P.goal || 'p90', wish: P.wish || [] };
  }
  // Fehlen noch Dateien für den Stand aus dem Rechner (I.warte), kommen sie jetzt, und dieselbe Seite rechnet danach gleich noch einmal
  const nachladen = () => { const p = cur; HFHGeld.lade().then(() => { if (cur === p) PAGES[p](); }); };
  const GOAL = () => ({ mean: T('Durchschnitt', 'Average'), p90: T('90 % sicher', '90% sure'), cap: T('Garantie (140)', 'Guarantee (140)') });
  function renderSave() {
    const el = $('#pg-save');
    if (!window.HFHSave) { el.innerHTML = '<p class="muted">…</p>'; return; }
    const I = saveInputs(), reg = P.reg;
    let h = kopfText(T('Worauf sparen?', 'What to save for?'), T('Was du als Nächstes holen solltest, und ob deine Diamanten dafür reichen.', 'What to get next, and whether your diamonds last.'),
      `${T('Aus deinen Karten und den kommenden Bannern, getrennt für Club Contest und Peak. Jede Karte zählt mit den besten Teams, in denen sie steht, und mit deinen übrigen Karten. Weiter unten steht, was ein Resonance Swap bringt.', 'From your cards and the upcoming banners, separately for Club Contest and Peak. Every card counts with the best teams it plays in and with your other cards. Further down you see what a Resonance Swap gives.')} ${ersatzSatz()}`);
    h += `<div class="row" style="margin:4px 0 8px">${regSeg()}<span class="sp"></span><span class="small muted">${I.n} ${T('Karten', 'cards')} · <a href="#" data-go="#scan/account">${T('ändern', 'edit')}</a></span></div>`;
    if (!I.n) { el.innerHTML = h + needCards(T('Trag erst deine Karten ein (HFH Client, App oder „Meine Karten“), dann rechnet die Seite deinen Plan.', 'Add your cards first (HFH Client, app or “My cards”), then the page works out your plan.')); return; }
    h += nurJapan(reg === 'jp' ? 'jp' : 'gl', owned().src);
    if (I.warte) { el.innerHTML = h + `<div class="box"><p class="muted" style="margin:0">${T('Dein Stand aus dem Diamanten-Rechner wird geladen …', 'Loading your balance from the diamond calculator …')}</p></div>`; nachladen(); return; }
    const R = HFHSave.plan(D, I);
    el._save = R;
    const m = R.money, nf = v => Math.round(v).toLocaleString(de ? 'de-DE' : 'en-US');
    const pp = v => (v >= 0 ? '+' : '') + num(v) + T(' Pp.', ' pts');
    // ---- Geld
    const v = I.vom, tag = t => new Date(+t).toLocaleDateString(de ? 'de-DE' : 'en-GB'), hoch = v.hoch ? T(', seitdem hochgerechnet', ', projected since then') : '', dist = HFHSave.dist(m.pity, m.srv), rechner = t => `<a href="#" data-go="#wiki/diamond-calculator">${t}</a>`;
    const woher = I.kaputt ? T('Der Diamanten-Rechner konnte nicht geladen werden, die Einnahmen sind geschätzt', 'The diamond calculator could not be loaded, the income is estimated') : v.fehlt ? T('Im Login vom ', 'The login of ') + tag(v.fehlt) + T(' fehlten die Diamanten, trag sie hier ein', ' came without your diamonds, enter them here') : v.spiel ? T('aus dem Spiel vom ', 'from the game, ') + tag(v.t) + hoch : v.hand ? T('eingetragen am ', 'entered on ') + tag(v.t) + hoch : T('nicht aus dem Spiel – trag es hier ein oder lies dein Konto mit App/Client', 'not from the game – enter it here or read your account with the app/client');
    const amTag = `${nf(m.perDay)} ${T('Diamanten', 'diamonds')}${m.tixDay > 0 ? T(' und ', ' and ') + num(m.tixDay) + ' ' + T('SP-Tickets', 'SP tickets') : ''}`;
    h += `<div class="box"><div class="row"><b>💎 ${T('Dein Geld', 'Your money')}</b><span class="sp"></span><span class="small muted">${woher}</span></div>
      <div class="stat"><div><span>${T('Diamanten', 'Diamonds')}</span><input class="num" type="number" min="0" data-sv="dia" value="${m.dia}"></div><div><span>${T('SP-Tickets', 'SP tickets')}</span><input class="num" type="number" min="0" data-sv="tix" value="${m.tix}"></div>
      <div><span>SP pity</span><input class="num" type="number" min="0" max="139" data-sv="pity" value="${m.pity}"></div><div><span>${T('Diamanten pro Tag', 'Diamonds per day')}</span><input class="num" type="number" min="0" data-sv="perDay" value="${m.perDay}"></div>
      <div><span>${T('Ziel je Banner', 'Target per banner')}</span><select class="num" data-sv="goal">${Object.entries(GOAL()).map(([k, v]) => `<option value="${k}"${I.goal === k ? ' selected' : ''}>${v}</option>`).join('')}</select></div></div>
      <p class="small muted" style="margin:0">${T(`= ${R.pullsNow} Züge jetzt. Nächstes SP ab Pity ${m.pity}: im Schnitt ${dist.mean} Züge, 90 % sicher nach ${dist.p90}, sicher nach ${dist.cap}.`, `= ${R.pullsNow} pulls now. Next SP from pity ${m.pity}: ${dist.mean} pulls on average, 90% sure after ${dist.p90}, guaranteed after ${dist.cap}.`)} ${I.eigen
    ? T(`Am Tag zählen deine eigenen ${amTag}.`, `Your own ${amTag} count per day.`) + ` <button type="button" class="btn sm" data-svneu>${T('Wieder aus dem Diamanten-Rechner', 'Take it from the diamond calculator again')}</button>`
    : T(`Am Tag kommen im Schnitt ${amTag} dazu, Tag für Tag gerechnet mit Events und Prognosen wie im ${rechner('Diamanten-Rechner')}.`, `On average ${amTag} come in per day, worked out day by day with events and predictions like in the ${rechner('diamond calculator')}.`)}${m.srv === 'jp'
    ? ' ' + T(`In Japan kostet ein Zug ${m.pull} Diamanten. Preis, Chancen und Einnahmen stehen so in den Spieldateien, an einem Japan-Konto geprüft sind sie nicht.`, `In Japan one pull costs ${m.pull} diamonds. Price, rates and income come from the game files and have not been checked on a Japanese account.`) : ''}</p></div>`;
    // ---- Auswahl-Banner: läuft neben den Plänen, eine Karte frei wählen
    const W = R.sel;
    if (W) {
      const wen = [['cc', 'CC'], ['pk', 'Peak']].filter(([k]) => W[k]).map(([k, t]) => `${t}: <b>${esc(name(W[k]))}</b>`).join(' · '), ohne = [['cc', R.cc.plan, 'CC'], ['pk', R.peak.plan, 'Peak']].filter(([k, pl]) => pl.pick.length && !W.mit[k]).map(x => x[2]), pr = W.price;
      h += `<div class="box row"><span>☝️ <b>${T('Auswahl-Banner', 'Select banner')}</b> ${T('„', '“')}${esc((de ? W.name.de : W.name.en) || W.name.en || '')}${T('“', '”')} ${W.live ? T(`läuft bis ${fmtDate(W.e)}`, `is live until ${fmtDate(W.e)}`) : T(`startet am ${fmtDate(W.s)}`, `starts on ${fmtDate(W.s)}`)}: ${T(`eine von ${W.ids.length} SP-Karten, die du selbst wählst.`, `one of ${W.ids.length} SP cards of your choice.`)} ${wen ? T('Mit einer einzelnen Kopie bringt dir am meisten: ', 'With a single copy, the best for you: ') + wen + '.' : T('Für dich ist keine dabei, die messbar etwas bringt.', 'None of them helps you measurably.')}
        ${wen ? `<br><small class="muted">${GOAL()[I.goal]}: ${pr.pulls} ${T('Züge', 'pulls')} (${[pr.tix ? `${pr.tix} ${T('Tickets', 'tickets')}` : '', pr.dia ? nf(pr.dia) + ' 💎' : ''].filter(Boolean).join(' + ')}). ${!W.geht ? T('Das reicht bis zum letzten Tag nicht.', 'That is more than you have by the last day.') : ohne.length ? T(`Das reicht, aber nicht zusammen mit deinem Plan für ${ohne.join(' oder ')}.`, `You can afford that, but not together with your plan for ${ohne.join(' or ')}.`) : T('Das reicht bis zum letzten Tag.', 'You can afford that by the last day.')}</small>` : ''}</span><span class="sp"></span><button type="button" class="btn sm" data-go="#me/pick">${T('Welche SP?', 'Which SP?')}</button></div>`;
    }
    // ---- Plan je Modus
    // Hinter jedem Banner steht, wie stark die Teams danach sind. Manche Karte hilft erst zusammen mit einer späteren: Das steht dann da, statt zweimal derselbe Wert
    const steps = (pl, isCC, v0) => pl.steps.map((st, i) => {
      const vor = i ? pl.steps[i - 1] : v0, m = k => st[k] - vor[k] >= 0.05, z = isCC ? m('v') ? pc(st.v) : '' : [m('def') ? `${T('Abwehr', 'defense')} ${quote(st.def)}` : '', m('atk') ? `${T('Angriff', 'attack')} ${quote(st.atk)}` : ''].filter(Boolean).join(', ');
      return `<li><b>${esc(name(st.id))}</b> – ${st.pulls} ${T('Züge', 'pulls')}${st.tix ? ` (${st.tix} ${T('Tickets', 'tickets')})` : ''}, ${nf(st.cost)} 💎 · ${T('übrig', 'left')} ${nf(st.after)} 💎 · ${z ? `${T('dann', 'then')} <b class="good">${z}</b>` : `<span class="muted">${T('hilft erst mit einer späteren Karte', 'only helps with a later card')}</span>`}</li>`; }).join('');
    const cand = id => R.cands.find(c => c.id === id);
    const when = c => c.live ? T(`läuft bis ${fmtDate(c.e)}`, `live until ${fmtDate(c.e)}`) : (c.est ? '≈ ' : '') + `${fmtDate(c.s)} (${inDays(days(c.s))})` + (c.est ? T(' · geschätzt aus JP', ' · estimated from JP') : '');
    const planBox = (mode) => {
      const isCC = mode === 'cc', X = isCC ? R.cc : R.peak, pl = X.plan, heute = X.now, inKl = x => x.jp ? ` (${jpNote(x)})` : '';
      const ttl = isCC ? `🏐 Club Contest` : `⛰️ Peak`;
      const now = isCC ? (heute.v > 0 ? T(`Heute: <b>${pc(heute.v)}</b> im Mittel der vier Boss-Typen (${perHtml(heute.r.per)}`, `Now: <b>${pc(heute.v)}</b> as the average of the four boss types (${perHtml(heute.r.per)}`) + (heute.jp ? ', ' + jpNote(heute) : '') + ')' : T('Heute: mit deinen Karten ist noch kein gemessenes Team komplett. Am nächsten: ', 'Now: none of the measured teams is complete with your cards yet. Closest: ') + R.cc.close.map(x => `${esc(name(x.r.id))} ${pc(x.r.v)}${x.r.nur ? T(' gegen ', ' vs ') + OPP[x.r.nur] : ''} (${T('fehlt', 'missing')} ${x.miss.map(name).map(esc).join(', ')}${jpNote(x.r) && ', ' + jpNote(x.r)})`).join('; '))
        : heute.def.v > 0 || heute.atk.v > 0 ? T('Heute: ', 'Now: ') + [heute.def.v > 0 ? T(`Abwehr hält <b>${quote(heute.def.v)}</b>`, `defense holds <b>${quote(heute.def.v)}</b>`) + inKl(heute.def) : T('für die Abwehr noch kein Team komplett', 'no defense team complete yet'),
          heute.atk.v > 0 ? T(`Angriff gewinnt <b>${quote(heute.atk.v)}</b>`, `attack wins <b>${quote(heute.atk.v)}</b>`) + inKl(heute.atk) : T('für den Angriff noch kein Team komplett', 'no attack team complete yet')].join(', ')
          : T('Heute: mit deinen Karten ist noch kein Peak-Team komplett.', 'Now: your cards do not complete any Peak team yet.');
      const seite = k => { const x = peakSeite(pl, heute, k); return x.v > 0 ? `${x.lab} <b${x.besser ? ' class="good"' : ''}>${quote(x.v)}</b>${x.besser ? ` (${x.neu ? T('erstes Team', 'first team') : pp(x.d)})` : ''}` : ''; };
      let rec;
      if (!pl.pick.length) rec = `<p><b>${T('Spar lieber.', 'Better save.')}</b> ${pl.short ? T('Für die Karten, die dir helfen, reicht dein Guthaben noch nicht.', 'Your savings are not enough yet for the cards that help you.') : T('Keine kommende Karte macht deine Teams spürbar stärker (ab 1 %).', 'No upcoming card makes your teams noticeably stronger (1% or more).')}</p>`;
      else rec = `<p><b>${T('Empfehlung', 'Recommendation')}:</b> ${pl.pick.map(id => `<b>${esc(name(id))}</b>`).join(' + ')} → ${isCC ? `<b class="good">${pc(pl.v)}</b> (${pl.d >= 0 ? '+' : ''}${pc(pl.d)})` : ['def', 'atk'].map(seite).filter(Boolean).join(' · ')}</p><ol class="small">${steps(pl, isCC, isCC ? { v: heute.v } : { def: heute.def.v, atk: heute.atk.v })}</ol>`;
      const val = c => isCC ? c.cc : (c.pDef + c.pAtk) / 2, leer = x => `<span class="muted">${x}</span>`;   // Grün heißt Gewinn, „±0“ und „nicht gemessen“ sind keiner
      const zeile = c => {
        const inPlan = pl.pick.includes(c.id);
        let v, why = '';
        if (isCC) {
          v = c.cc >= 1 ? (heute.v > 0 ? '+' + pc(c.cc) : T('macht komplett: ', 'completes: ') + pc(c.ccRow.v)) : leer(c.ccMeasured ? '±0' : T('nicht gemessen', 'not measured'));
          if (c.ccJp && c.ccMeasured) v += `<small>${T('gemessen mit JP-Teams', 'measured with JP teams')}</small>`;
          if (c.ccRow && c.cc >= 1) why = jeBoss(c.ccRow, heute.r) + neuAn(c.ccRow, heute.r);
          why = (why + bestTxt(c.id, reg)).replace(/^ · /, '');
          if (c.pair) why += (why ? ' · ' : '') + T(`mit ${esc(name(c.pair.y))} dazu: ${pc(c.pair.r.v)}`, `plus ${esc(name(c.pair.y))}: ${pc(c.pair.r.v)}`);
        } else {
          v = c.pDef >= 1 || c.pAtk >= 1 ? `${T('Abw.', 'Def')} ${pp(c.pDef)}<small>${T('Angr.', 'Atk')} ${pp(c.pAtk)}</small>` : leer(c.peakMeasured ? '±0' : T('in keinem Peak-Team gemessen', 'in no measured Peak team'));
          const r = c.pDefRow || c.pAtkRow; if (r && r.spec) why = 'Specialty ' + esc(r.spec); if (c.pkJp && c.peakMeasured) why += (why ? ' · ' : '') + T('gemessen mit JP-Teams', 'measured with JP teams');
        }
        // Im Plan, aber allein kein ganzes Prozent: Der Gewinn kommt (fast) nur mit den anderen aus dem Plan
        const allein = isCC ? c.cc : Math.max(c.pDef, c.pAtk); if (inPlan && allein < 1) v = allein < 0.1 ? T('erst zusammen', 'only together') : isCC ? `+${pc(c.cc)}<small>${T('allein, zusammen mehr', 'alone, more together')}</small>` : `${T('Abw.', 'Def')} ${pp(c.pDef)}<small>${T('Angr.', 'Atk')} ${pp(c.pAtk)}</small>`;
        // Kosten gegen Nutzen: Preis bis 90 % + der Wert im anderen Modus. Im Plan steht der Preis schon oben, der Reihe nach bezahlt
        const oth = isCC ? `Peak ${pp(c.pDef)} / ${pp(c.pAtk)}` : `CC ${c.cc >= 1 ? '+' + pc(c.cc) : '±0'}`;
        if (inPlan || !c.price) why += (why ? ' · ' : '') + oth; else why += (why ? ' · ' : '') + oth + ' · ' + T(`Preis ≤${c.price.pulls} Züge`, `cost ≤${c.price.pulls} pulls`) + (c.price.tix ? ` (${c.price.tix} ${T('Tickets', 'tickets')}${c.price.dia ? ' + ' + nf(c.price.dia) + ' 💎' : ''})` : ` (${nf(c.price.dia)} 💎)`);
        return `<div class="li r-${esc(card(c.id)[1])}${inPlan ? ' hi' : ''}"><span class="hd"><img src="${head(c.id)}" alt="" loading="lazy"></span><span class="t"><b>${inPlan ? '✅ ' : ''}${esc(name(c.id))}${c.rr ? ' <span class="tier">RERUN</span>' : ''}</b><small>${when(c)}${why ? ' · ' + why : ''}</small></span><span class="v">${v}</span></div>`;
      };
      // Was etwas bringt, steht offen da, das Stärkste zuerst. Der Rest nach Termin: Bringt gar nichts etwas, stehen die nächsten drei Karten da, alles andere ist eingeklappt
      const gut = R.cands.filter(c => pl.pick.includes(c.id) || (isCC ? c.cc >= 1 : c.pDef >= 1 || c.pAtk >= 1)).sort((a, b) => val(b) - val(a)), rest = R.cands.filter(c => !gut.includes(c)), offen = rest.length < (gut.length ? 3 : 6) ? rest.length : gut.length ? 0 : 3, zu = rest.slice(offen);
      const rows = gut.concat(rest.slice(0, offen)).map(zeile).join(''), mehr = zu.length ? `<details class="more"><summary>${T(`Noch ${zu.length} kommende Karten ohne messbaren Gewinn für dein Team`, `${zu.length} more upcoming cards without a measurable gain for your team`)}</summary><div class="list">${zu.map(zeile).join('')}</div></details>` : '';
      return `<div class="box${pl.pick.length ? ' hi' : ''}"><h2 style="margin-top:0">${ttl}</h2><p class="small">${now}</p>${isCC ? neuNote(reg) : ''}${rec}<div class="list">${rows || `<p class="muted small">${T('Keine kommenden SP-Banner, die dir fehlen.', 'No upcoming SP banners you are missing.')}</p>`}</div>${mehr}</div>`;
    };
    h += `<div class="cols">${planBox('cc')}${planBox('pk')}</div>`;
    if (R.cc.plan.pick.join() !== R.peak.plan.pick.join()) h += `<p class="small">${T('Spielst du beides? Bester gemeinsamer Plan:', 'Playing both? Best shared plan:')} <b>${R.both.pick.length ? R.both.pick.map(name).map(esc).join(' + ') : T('sparen', 'save')}</b>.</p>`;
    // ---- Rerun / Wunschliste
    if (R.wish.length) h += `<h2>🔁 ${R.wish.some(w => w.sel) ? T('Lohnt sich auch (Auswahl-Banner oder Rerun)', 'Also worth it (select banner or rerun)') : T('Lohnt sich, falls sie wiederkommen (Rerun)', 'Worth it if they come back (rerun)')}</h2>${R.wish.some(w => w.sel) ? `<p class="small muted">${T('Hier zählt die Karte ausgebaut im ganzen Bestteam. Im Auswahl-Banner bekommst du eine einzelne Kopie, dafür gilt die Empfehlung oben.', 'This counts the card fully built in a complete best team. The select banner gives you a single copy, so the pick above applies there.')}</p>` : ''}<div class="list">${R.wish.map(w => `<div class="li r-${esc(card(w.id)[1])}"><span class="hd"><img src="${head(w.id)}" alt="" loading="lazy"></span><span class="t"><b>${esc(name(w.id))}</b><small>${w.ccRow ? 'CC: ' + jeBoss(w.ccRow, R.cc.now.r) + neuAn(w.ccRow, R.cc.now.r) : T('CC: kein Gewinn', 'CC: no gain')} · ${w.sel ? T('jetzt im Auswahl-Banner', 'in the select banner now') : T('noch kein Termin', 'no date yet')}</small></span><span class="v">CC ${w.cc >= 1 ? (R.cc.now.v > 0 ? '+' + pc(w.cc) : pc(w.ccRow.v)) : '±0'}<small>Peak ${pp(w.pDef)} / ${pp(w.pAtk)}</small></span></div>`).join('')}</div>`;
    // ---- Peak-Konter-Abdeckung (gegen welche Gegner-Specialty kann er kontern?)
    if (R.cover) {
      const SN = { p: 'Power', q: 'Quick', b: 'Block', r: 'Receive' };
      h += `<h2>🛡️ ${T('Peak: Konter gegen jede Gegner-Specialty', 'Peak: counters against every opponent specialty')}</h2><div class="box"><p class="small muted" style="margin-top:0">${R.cover.src === 'capture' ? T('Gegner-Anteile aus deinen Peak-Matches (HFH Client).', 'Opponent shares from your Peak matches (HFH Client).') : T('Gegner-Anteile aus der Peak-Meta (mit dem HFH Client zählen deine echten Gegner).', 'Opponent shares from the Peak meta (with the HFH Client your real opponents count).')} ${T('Konter-Specialty braucht 4 Starter mit dem Tag (Receive 5, Libero zählt nur Receive).', 'A counter specialty needs 4 starters with the tag (Receive 5, libero counts for Receive only).')}</p><div class="list">${R.cover.rows.map(r => `<div class="li nohd${r.ok ? '' : ' hi'}"><span class="t"><b>${T('gegen', 'vs')} ${SN[r.opp]} → ${SN[r.k]}</b><small>${r.ok ? (r.extra ? T(`${r.extra} Tag(s) doppelt – ein Spieler davon ist tauschbar`, `${r.extra} spare tag(s) – one of those players can be swapped`) : T('genau genug', 'just enough')) : r.alt.length ? T('stellbar mit deinen Karten: ', 'you can field it with: ') + r.alt.map(name).map(esc).join(', ') : (r.buy.length ? (r.share < 0.1 ? T('seltener Gegner, lohnt kaum: ', 'rare opponent, barely worth it: ') : T('Kaufgrund: ', 'reason to pull: ')) + r.buy.map(name).map(esc).join(', ') : T('kein kommendes Banner hilft', 'no upcoming banner helps'))}</small></span><span class="v">${r.ok ? '✅' : '❌'} ${r.n}/${r.need}<small>${Math.round(r.share * 100)} % ${T('der Gegner', 'of opponents')}</small></span></div>`).join('')}</div></div>`;
    }
    // ---- Resonance Swap
    const S = R.swap;
    h += `<h2>🔄 Resonance Swap</h2><div class="box"><p class="small muted" style="margin-top:0">${T('Das Event tauscht die Resonanz (Skill-Stufen aus Doppelten) zweier Karten derselben Seltenheit aus seiner Liste. Gut ist: viel Resonanz auf einer Karte, die du nirgends brauchst → auf einen Spieler deines besten Teams mit wenig Resonanz.', 'The event swaps the resonance (skill levels from duplicates) of two cards of the same rarity from its list. Good: lots of resonance on a card you use nowhere → onto a player of your best team with little resonance.')}${S && S.last ? T(` Zuletzt ${fmtDate(S.last[0])} – ${fmtDate(S.last[1])}; nächster Termin steht noch nicht in den Spieldaten.`, ` Last time ${fmtDate(S.last[0])} – ${fmtDate(S.last[1])}; the next date is not in the game data yet.`) : S && S.jp ? T(` In Global gab es das Event noch nicht und es steht kein Termin fest. In Japan lief es zuletzt ${fmtDate(S.jp[0])} – ${fmtDate(S.jp[1])}.`, ` Global has not had this event yet and there is no date. Japan last had it ${fmtDate(S.jp[0])} – ${fmtDate(S.jp[1])}.`) : ''}</p>`;
    if (!S || S.err === 'noskills') h += `<p>${T('Dafür braucht die Seite deine Skill-Stufen: Konto mit dem HFH Client oder der App lesen (oder Spieler in „Mein Account“ im CC-Simulator eintragen).', 'For this the page needs your skill levels: read your account with the HFH Client or the app (or set up players in “My account” in the CC simulator).')}</p>`;
    else if (S.err) h += `<p class="muted">${T('Keine Event-Daten.', 'No event data.')}</p>`;
    else {
      const sw = (x, mode) => `<div class="li r-${esc(x.rar)}"><span class="hd"><img src="${head(x.to)}" alt="" loading="lazy"></span><span class="t"><b>${esc(name(x.from))} → ${esc(name(x.to))}</b><small>${x.rar} · ${T('Skill-Stufen', 'skill levels')} ${x.fromSk} → ${x.toSk} ${T('tauschen', 'swap')} · ${esc(name(x.from))} ${(l => !l ? T('brauchst du weder in CC noch in Peak', 'is used in neither CC nor Peak') : l.cc && l.pk ? T('spielt in deinen CC- und Peak-Teams, lässt sich dort aber fast ohne Verlust ersetzen (unter 1 %)', 'plays in your CC and Peak teams, but can be replaced there with hardly any loss (under 1%)') : l.pk ? T('spielt in einem deiner Peak-Teams, lässt sich dort aber fast ohne Verlust ersetzen (unter 1 Punkt Siegquote)', 'plays in one of your Peak teams, but can be replaced there with hardly any loss (under 1 point of win rate)') : T('spielt in einem deiner CC-Teams, lässt sich dort aber fast ohne Verlust ersetzen (unter 1 %)', 'plays in one of your CC teams, but can be replaced there with hardly any loss (under 1%)'))((x.warn || []).find(w => w.k === 'srcLeicht'))}${x.cost ? ' · ' + T(`kostet 1× ${x.rar}-Resonanzvolleyball`, `costs 1× ${x.rar} Resonance Volleyball`) + (x.cost.have != null ? T(` (du hast ${x.cost.have})`, ` (you have ${x.cost.have})`) : '') : ''}${x.stale ? `<br><b class="warn">${T('Erst nach dem Banner-Plan entscheiden: mit den geplanten Karten spielt das Ziel nicht mehr.', 'Decide after the banner plan: with the planned cards the target no longer plays.')}</b>` : ''}${(x.warn || []).map(w => w.k === 'srcR' ? `<br>⚠ ${esc(name(w.id))} ${T(`fällt von R${w.from} auf R${w.to}`, `drops from R${w.from} to R${w.to}`)}` : w.k === 'dstR' ? `<br>✅ ${esc(name(w.id))} ${T(`steigt von R${w.from} auf R${w.to}`, `rises from R${w.from} to R${w.to}`)}` : w.k === 'srcFuture' ? `<br>⚠ ${esc(name(w.id))} ${T('spielt nach deinem Banner-Plan wieder mit', 'plays again after your banner plan')}` : w.k === 'srcTrick' ? `<br>⚠ ${esc(name(w.id))} ${T('startet in Peak für eine Specialty, die ein anderer schon gibt', 'starts in Peak for a specialty someone else already gives')}` : w.k === 'keep' ? `<br><span class="muted">${T('Bonds und Memories bleiben (hängen nicht an der Resonanz).', 'Bonds and memories stay (they do not depend on resonance).')}</span>` : '').join('')}</small></span><span class="v">${x.d != null ? (mode === 'cc' ? num(x.at[0]) + ' → ' + pc(x.at[1]) : pp(x.d)) : `<span class="muted small">${T('nicht gemessen', 'not measured')}</span>`}<small>${mode === 'cc' ? 'CC' : 'Peak' + (x.side ? ' ' + (x.side === 'def' ? T('Abwehr', 'defense') : T('Angriff', 'attack')) : '')}</small></span></div>`;
      h += `<div class="cols"><div><b>🏐 CC</b><div class="list" style="margin-top:6px">${S.cc.map(x => sw(x, 'cc')).join('') || `<p class="small muted">${T('Kein sinnvoller Tausch: deine CC-Spieler haben schon viel Resonanz oder es gibt keine passende freie Karte.', 'No useful swap: your CC players already have high resonance or there is no matching free card.')}</p>`}</div></div>
        <div><b>⛰️ Peak</b><div class="list" style="margin-top:6px">${S.pk.map(x => sw(x, 'pk')).join('') || `<p class="small muted">${T('Kein sinnvoller Tausch für Peak.', 'No useful swap for Peak.')}</p>`}</div></div></div>`;
      if (S.wait && (S.wait.cc.length || S.wait.pk.length)) h += `<p class="small warn">${T('Mit dem Swap warten: diese Karten aus deinem Banner-Plan starten mit R1 und brauchen die Resonanz eher:', 'Hold the swap: these cards from your banner plan start at R1 and need the resonance more:')} ${[...new Set([...S.wait.cc, ...S.wait.pk])].map(name).map(esc).join(', ')}.</p>`;
      if (S.benchUse && S.benchUse.length) h += `<p class="small">${T('Wirken in CC von der Bank (zählen als genutzt):', 'Work from the CC bench (count as used):')} ${S.benchUse.map(b => `<b>${esc(name(b.id))}</b> (${esc(de ? b.why : b.whyEn)})`).join(', ')}.</p>`;
      const pu = S.peakUse;
      if (pu) {
        const tg = k => ({ p: 'Power', q: 'Quick', b: 'Block', r: 'Receive' }[k]);
        if (pu.start.length) h += `<p class="small">${T('Peak-Starter nur für die Specialty (bleiben, weil sonst die Specialty wegfällt):', 'Peak starters only for the specialty (kept, the specialty would drop without them):')} ${pu.start.map(x => `<b>${esc(name(x.id))}</b> (${x.keeps.map(tg).join('/')})`).join(', ')}.</p>`;
        if (pu.free.length) h += `<p class="small">${T('Peak-Starter, deren Specialty schon ein anderer Spieler gibt (dürfen getauscht werden):', 'Peak starters whose specialty another player already gives (may be swapped):')} ${pu.free.map(x => `<b>${esc(name(x.id))}</b>`).join(', ')}.</p>`;
      } else h += `<p class="small muted">${T('Deine Peak-Aufstellung kennt die Seite nicht (Konto vom HFH Client laden): Peak-Spieler = die besten Peak-Teams, die du stellen kannst.', 'The page doesn’t know your Peak lineup (load your account from the HFH Client): Peak players = the best Peak teams you can field.')}</p>`;
      if (S.sources.length) h += `<p class="small muted">${T('Freie Karten mit viel Resonanz', 'Free cards with high resonance')}: ${S.sources.map(x => `${esc(name(x.id))} (${x.sk})`).join(', ')}.</p>`;
      h += `</div>`;
    }
    h += `<p class="small muted" style="margin-top:18px">${T('So wird gerechnet: CC-Zahl = wie viele Punkte deine besten Teams machen, in % des heute stärksten Teams, im Mittel der vier Boss-Typen. Je Boss-Typ zählt das stärkste Team, das mit deinen Karten geht: die Bestteams von heute, von früher und mit den kommenden Karten, dazu das eigene Bestteam jeder Karte. Fehlt dir jemand, spielt der beste Ersatz, den du hast. Dafür ist auf jedem Platz jede andere Karte einzeln gemessen. Fehlen viele Karten, ist die Zahl eine Schätzung. Karten, die es in Global noch nicht gibt, sind zum Teil mit Teams aus Japan gemessen und nach Punkten auf Global umgerechnet. Peak = Teams der Peak-Meta, auch sie mit Ersatz, gegen die stärksten Teams von heute: Abwehr = wie oft sie hält, Angriff = Siegquote, in Prozentpunkten. Plan = die Banner, mit denen deine Teams im Schnitt der nächsten Monate am stärksten sind und die mit Diamanten, Tickets und Pity aufgehen. Jedes davon muss etwas bringen: in CC mindestens 1 %, in Peak mehr als einen halben Punkt im Mittel aus Abwehr und Angriff. Gerechnet wird wie im Pull-Planer: Was zuerst endet, wird zuerst bezahlt, mit dem Guthaben an seinem letzten Tag, und bei Zug 10 und 50 bekommst du 2 und 5 SP-Tickets zurück. Resonance Swap = wie viel stärker das eigene Bestteam des Spielers mit der neuen Resonanz ist als mit der alten (jede Stufe R1 bis R6 einzeln gemessen, CC in % Score, Peak in Punkten Siegquote). „Nicht gemessen“ steht dort, wo es für die Karte keine Messung gibt oder sie in deinem Team eine andere Rolle hat.', 'How it works: CC number = how many points your best teams make, in % of today’s strongest team, as the average of the four boss types. For each boss type the strongest team your cards allow counts: the best teams of today, of earlier stages and with the upcoming cards, plus every card’s own best team. Where you lack a card, the best stand-in you own plays. For that, every other card was measured on every spot. With many missing cards the number is an estimate. Some cards that Global does not have yet are measured with teams from Japan and converted to Global’s points. Peak = teams of the Peak meta, with stand-ins too, against today’s strongest teams: defense = how often it holds, attack = win rate, in percentage points. Plan = the banners that keep your teams strongest on average over the coming months and that your diamonds, tickets and pity can pay for. Each of them has to bring something: at least 1% in CC, more than half a point on average of defense and attack in Peak. It works like the pull planner: what ends first is paid first, with your balance on its last day, and pulls 10 and 50 give 2 and 5 SP tickets back. Resonance Swap = how much stronger the player’s own best team is with the new resonance than with the old one (every step R1 to R6 measured on its own, CC in % score, Peak in win-rate points). “Not measured” means there is no measurement for the card, or it has another role in your team.')} ${T('Stand', 'Data')}: ${ccStand()} · Peak ${stand(D.peak.date)}${D.peak.ver ? ` (Sim ${esc(D.peak.ver)})` : ''} · ${T('Banner', 'banners')} ${stand(D.rel.made)}.</p>`;
    el.innerHTML = h + alt([...VER.cc, VER.reso], [...VER.pk, VER.reso]);
  }

  // ---------------------------------------------------------------- JP-Vorschau
  function jpList() {
    const glIds = new Set((D.cc.gl || []).map(x => x[0])), ch = new Map((D.rel.chars || []).map(c => [c[0], c]));
    const lag = D.rel.lag || 180;   // üblicher Abstand Japan → Global, für alle Seiten gleich (tools/me/build.cjs)
    const now = new Date().toISOString().slice(0, 16);
    const out = [];
    (D.cc.jp || []).forEach(x => {
      const id = x[0], c = ch.get(id); if (glIds.has(id)) return;
      // schon in Global erschienen (Banner gestartet oder Global-Datum vorbei)? Dann keine JP-Vorschau mehr
      if ((D.rel.gl || []).some(b => b[4].includes(id) && b[0] <= now) || (c && c[1] && c[1] <= now.slice(0, 10))) return;
      const b = (D.rel.gl || []).filter(b => b[4].includes(id) && b[0] >= now.slice(0, 10)).sort((a, b) => a[0] < b[0] ? -1 : 1)[0];
      const jpB = (D.rel.jp || []).filter(b => b[4].includes(id)).sort((a, b) => a[0] < b[0] ? -1 : 1)[0];
      const jpd = (c && c[2]) || (jpB && jpB[0].slice(0, 10)) || '';
      let gd = '', how = '';
      if (b) { gd = b[0]; how = 'plan'; } else if (D.rel.glPlan && D.rel.glPlan[id]) { gd = D.rel.glPlan[id]; how = 'plan'; } else if (c && c[1]) { gd = c[1]; how = 'plan'; }
      else if (jpd) { gd = (((D.rel.est || []).find(e => e[0] === id) || [])[1]) || new Date(new Date(jpd).getTime() + lag * 864e5).toISOString().slice(0, 10); how = 'est'; }   // rel.est: dieselbe Schätzung wie überall
      out.push({ x, id, jpd, gd, how });
    });
    return { out: out.sort((a, b) => (a.gd || '9') < (b.gd || '9') ? -1 : (a.gd || '9') > (b.gd || '9') ? 1 : b.x[3] - a.x[3]), lag };
  }
  let jpSort = 'date';
  function renderJp() {
    const el = $('#pg-jp-preview'), { out, lag } = jpList();
    const L = out.slice().sort(jpSort === 'tier' ? (a, b) => b.x[3] - a.x[3] : () => 0);
    let h = `<header class="hero"><h1>${T('JP-Vorschau', 'JP preview')}</h1><p>${T('Alle Karten, die es nur in Japan gibt: wie stark sie sind (eigenes Bestteam im JP-CC), wer im Team mit ihnen steht und wann sie nach Global kommen. Ohne festen Termin schätzt die Seite: JP-Start + der übliche Abstand', 'Every card that only exists in Japan so far: how strong it is (its own best team in JP Club Contest), who plays next to it and when it comes to Global. Without a fixed date the page estimates: JP release + the usual gap')} (${Math.round(lag)} ${T('Tage', 'days')}).</p></header>
      <div class="row"><span class="seg"><button type="button" data-jps="date" class="${jpSort === 'date' ? 'on' : ''}">${T('Nach Termin', 'By date')}</button><button type="button" data-jps="tier" class="${jpSort === 'tier' ? 'on' : ''}">${T('Nach Stärke', 'By strength')}</button></span><span class="sp"></span><button type="button" class="btn sm" data-go="#wiki/release-plan">🗓️ ${T('Release-Plan', 'Release plan')}</button></div>`;
    if (!L.length) h += `<div class="empty">${T('Gerade keine JP-only-Karten.', 'No JP-only cards right now.')}</div>`;
    h += '<div class="list" style="margin-top:10px">' + L.map((o, i) => {
      const x = o.x, c = card(o.id), d = o.gd ? days(o.gd) : null, von = o.how === 'est' && o.gd ? new Date(new Date(o.gd).getTime() - lag * 864e5).toISOString().slice(0, 10) : o.jpd;
      const when = o.gd ? `<span class="pill ${o.how === 'est' ? 'est' : 'soon'}">${o.how === 'est' ? T('geschätzt', 'estimated') : T('geplant', 'planned')}</span> ${fmtDate(o.gd)}${d != null && d > 0 ? ' · ' + inDays(d) : ''}${von !== o.jpd ? T(' · ab dem Banner in Japan vom ', ' · from the Japanese banner of ') + fmtDate(von) : ''}` : `<span class="muted">${T('unbekannt', 'unknown')}</span>`;
      return `<details class="box" style="margin:0"><summary style="list-style:none;cursor:pointer"><div class="li r-${esc(c[1])}" style="border:0;padding:0;background:none"><span class="hd"><img src="${head(o.id)}" alt="" loading="lazy"></span>
        <span class="t"><b><span class="tier t-${esc(x[1])}">${esc(x[1])}</span>${esc(c[0])}</b><small>${esc(c[1])} · ${esc(c[2])} · ${esc(c[3])}${o.jpd ? ' · JP ' + fmtDate(o.jpd) : ''}</small><small style="display:block">Global: ${when}</small></span>
        <span class="v">+${pc(x[3])}<small>${T('Beitrag', 'contribution')} · ${T('Team', 'team')} ${pc(x[2])}</small></span></div></summary>
        <p class="small muted">${T('Sein eigenes Bestteam im JP-CC', 'Its own best team in JP Club Contest')} (${T('Hauptangreifer', 'main scorer')} ${esc(name(x[8]))}). ${T('Je Boss', 'Per boss')}: ${perHtml(x[9] || {})}.</p>${teamHtml(x[5], x[6], x[7], null, { bench: x[10] })}
        <div class="row"><button type="button" class="btn sm" data-go="#cc/tierlist">${T('In der CC-Tierlist', 'In the CC tier list')}</button><button type="button" class="btn sm" data-go="#wiki/player-${o.id}">${T('Karte im Wiki', 'Card in the wiki')}</button></div></details>`;
    }).join('') + '</div>';
    h += `<p class="small muted">${T('„Beitrag“ = wie viel schwächer sein Team mit einer N-Karte auf seinem Platz wäre, in % des besten Teams (CC-Tierlist).', '“Contribution” = how much weaker his team would be with an N card on his spot, in % of the best team (CC tier list).')}</p>`;
    el.innerHTML = h + alt(VER.rang);
  }

  // ---------------------------------------------------------------- Meta-Bericht
  let reps = null, repOpen = null;
  async function renderMeta() {
    const el = $('#pg-meta');
    if (!reps) {
      el.innerHTML = `<header class="hero"><h1>${T('Meta-Bericht', 'Meta report')}</h1></header><div class="empty">…</div>`;
      try { reps = await (await fetch('reports/index.json', { cache: 'no-cache' })).json(); } catch (e) { reps = { list: [] }; }
    }
    const list = reps.list || [];
    if (!repOpen && list[0]) repOpen = list[0].file;
    let rep = null; if (repOpen) { try { rep = await (await fetch('reports/' + repOpen)).json(); } catch (e) { rep = null; } }
    let h = `<header class="hero"><h1>${T('Meta-Bericht', 'Meta report')}</h1><p>${T('Jeden Montag: was sich in der Woche geändert hat – Tierlisten, Bestteams, Simulator, Banner, Codes und Videos. Auch als Post im Discord.', 'Every Monday: what changed during the week – tier lists, best teams, simulator, banners, codes and videos. Also posted on Discord.')}</p></header>`;
    if (list.length > 1) h += `<div class="row" style="margin-bottom:8px"><label class="small muted">${T('Woche', 'Week')} <select id="repSel" class="btn sm">${list.map(r => `<option value="${esc(r.file)}"${r.file === repOpen ? ' selected' : ''}>${fmtDate(r.date)}</option>`).join('')}</select></label></div>`;
    if (!rep) h += `<div class="empty">${T('Noch kein Bericht.', 'No report yet.')}</div>`;
    else {
      h += `<div class="rep"><p class="muted small">${T('Zeitraum', 'Period')}: ${fmtDate(rep.since)} – ${fmtDate(rep.date)}${rep.sim ? ' · CC-Sim ' + esc(rep.sim[0]) + (rep.sim[0] !== rep.sim[1] ? ' → ' + esc(rep.sim[1]) : '') : ''}</p>`;
      if (rep.tldr) h += `<div class="box hi">${md(de ? rep.tldr.de : rep.tldr.en)}</div>`;
      (rep.sections || []).forEach(s => {
        if (!s.items || !s.items.length) return;
        h += `<h2>${esc(s.ico || '')} ${esc(de ? s.title.de : s.title.en)}</h2><ul>${s.items.map(it => `<li>${md(de ? it.de : it.en)}</li>`).join('')}</ul>`;
      });
      h += '</div>';
    }
    el.innerHTML = h;
    const sel = $('#repSel'); if (sel) sel.addEventListener('change', () => { repOpen = sel.value; renderMeta(); });
  }

  // ---------------------------------------------------------------- Bestenlisten
  const LB = { cc: [T('Club Contest', 'Club Contest'), T('bester Score', 'best score')], peak: ['Peak', T('Punkte', 'points')], mg: ['Match Guess', T('Trefferquote', 'hit rate')] };
  let lbSort = 'rank', lbKind = 'cc', lbWeek = '', lbRequest = 0, lbRows = [], lbScope = '';
  function downloadBoard(rows, scope) {
    const regional = rows.some(r => r.regionRank != null);
    const cell = v => {
      let s = String(v ?? '');
      if (typeof v === 'string' && /^[\s]*[=+@-]/.test(s)) s = "'" + s;
      return '"' + s.replace(/"/g, '""') + '"';
    };
    const weekly = rows.some(r => 'previous' in r);
    const lines = [['Rank', ...(regional ? ['Region rank'] : []), 'Player', 'Score', ...(weekly ? ['Previous week', 'Change'] : [])],
      ...rows.map(r => [r.rank, ...(regional ? [r.regionRank] : []), r.name, r.value, ...(weekly ? [r.previous, r.previous == null ? '' : r.value - r.previous] : [])])];
    const csv = lines.map(row => row.map(cell).join(';')).join('\r\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob(['\ufeff', csv], {type:'text/csv;charset=utf-8'}));
    link.download = 'HFH-' + scope + '.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 5000);
  }
  const clubChoice = {};
  let boardDownload = null;
  async function exportAll(button) {
    const current = boardDownload;
    if (!current || button.disabled) return;
    const seq = lbRequest, rows = [...lbRows], label = button.textContent;
    const ranks = new Set(rows.map(r => r.rank));
    button.disabled = true;
    try {
      let more = current.more;
      while (more) {
        button.textContent = T('Lade Plätze … ', 'Loading ranks … ') + rows.length;
        const params = new URLSearchParams(current.params);
        params.set('offset',String(rows.length));
        const response = await fetch('/api/client/board?' + params, current.options);
        if (!response.ok) throw Error();
        const page = await response.json();
        if (seq !== lbRequest) return;
        if (!page.rows?.length || (current.account && current.account !== page.selected)) throw Error();
        for (const row of page.rows) {
          if (!Number.isInteger(row.rank) || ranks.has(row.rank)) throw Error();
          ranks.add(row.rank);
          rows.push(row);
        }
        more = page.hasMore;
      }
      if (seq === lbRequest) downloadBoard(rows,current.filename);
    } catch {
      if (seq === lbRequest) toast(T('Export unterbrochen. Bitte die Liste neu laden.', 'Export interrupted. Please reload the list.'));
    } finally {
      button.disabled = false;
      button.textContent = label;
    }
  }
  function clubHistory(data) {
    const accounts = data.accounts || [];
    const selected = accounts.find(a => a.id === data.selected);
    if (!selected) return '';
    const choices = accounts.map((a,i) => {
      const suffix = accounts.filter(b => b.name === a.name).length > 1 ? ' · ' + a.id.slice(-4) : '';
      return `<option value="${esc(a.id)}"${a === selected ? ' selected' : ''}>${esc(a.name + suffix)}</option>`;
    }).join('');
    const st = data.standing, own = selected.history.find(w => w.week === data.week);
    const fmt = n => n.toLocaleString(de ? 'de-DE' : 'en-US');
    const metric = (label,value) => '<div><small>'+label+'</small><strong>'+value+'</strong></div>';
    const summary = !st ? '' : !st.rank || own?.value == null ? '<p>'+T('Noch kein Score','No score yet')+'</p>' :
      '<div class="club-metrics">'+
      metric(T('Dein CC-Score','Your CC score'),fmt(own.value))+
      metric(T('Clubplatz','Club rank'),'#'+fmt(st.rank)+' / '+fmt(st.total))+
      (st.regionRank ? metric(T('Regionsplatz','Region rank'),'#'+fmt(st.regionRank)+' / '+fmt(st.regionTotal)) : '')+
      metric(T('Bis zur Clubspitze','Gap to club lead'),st.best===own.value ? T('Höchstscore','Top score') : fmt(st.best-own.value))+'</div>';
    // Keep an older selected week in view when browsing the archive.
    const start = Math.max(0,selected.history.indexOf(own)-7);
    const list = selected.history.slice(start,start+8).reverse();
    const max = Math.max(1,...list.map(h => h.value || 0));
    const label = new Intl.DateTimeFormat(de ? 'de-DE' : 'en-GB',{day:'2-digit',month:'short',timeZone:'UTC'});
    const bars = list.map(h => {
      const score = h.value == null ? '—' : h.value.toLocaleString(de ? 'de-DE' : 'en-US');
      return `<button type="button" class="club-week" data-week="${h.week}" aria-pressed="${data.week===h.week}">
        <span>${label.format(new Date(h.week+'T00:00:00Z'))}</span>
        <i style="--pct:${100*(h.value || 0)/max}%" aria-hidden="true"></i><strong>${score}</strong></button>`;
    }).join('');
    return `<section class="club-history"><div class="lb-filters">
      <label>${T('Spielkonto','Game account')}<select id="clubAccount">${choices}</select></label>
      <b>${T('Deine Clubwochen','Your club weeks')}</b></div>
      ${summary}<div class="club-weeks">${bars}</div></section>`;
  }
  async function renderLb(append = false) {
    document.querySelector('dialog.club-review[open]')?.close();
    const club = cur === 'club';
    if (club) lbKind = 'cc';
    const el = $(club ? '#pg-club' : '#pg-leaderboard'), reg = P.reg === 'jp' ? 'jp' : 'gl';
    const seq = ++lbRequest, week = lbKind === 'cc' ? lbWeek || (club ? 'now' : '') : '';
    const chosen = club && clubChoice[reg];
    const makeScope = account => [club ? 'club' : lbKind, reg, week || 'all', lbSort, account || ''].join('-');
    const scope = makeScope(chosen);
    const previous = append === true && scope === lbScope ? lbRows : [];
    let h = `<header class="hero"><h1>${T('Bestenlisten', 'Leaderboards')}</h1><p>${T('Echte Werte direkt aus dem Spiel: Der <b>HFH Client</b> liest sie mit (nur lesend) und trägt sie hier ein, mit Rahmen, Titel und [HFH]-Abzeichen aus dem Client.', 'Real values straight from the game: the <b>HFH Client</b> reads them (read only) and puts them here, with frame, title and [HFH] badge from the client.')}</p></header>
      <div class="row"><span class="seg">${Object.keys(LB).map(k => `<button type="button" data-lb="${k}" class="${k === lbKind ? 'on' : ''}">${esc(LB[k][0])}</button>`).join('')}</span>${regSeg()}</div>`;
    if (club) {
      h = `<header class="hero"><h1>Club</h1><p>${T('Die höchsten CC-Werte der teilnehmenden Clubmitglieder pro Woche.', 'Weekly CC bests of participating club members.')}</p><p class="small club-open">${T('Sichtbar für alle, die diese Club-Nummer für die Woche angeben. Der Hub prüft die Mitgliedschaft im Club nicht. Geteilte Taktiken und Ballwechsel sehen alle, die diese Nummer angeben.', 'Visible to everyone who enters this club number for the week. The Hub does not check club membership. Shared tactics and rally replays are seen by everyone who enters this number.')}</p></header>
        <div class="row"><span class="seg"><button class="on" type="button" aria-current="page">Club</button><button type="button" data-go="#me/leaderboard" data-club-region>${T('Alle Spieler','All players')}</button></span>${regSeg()}</div>`;
    } else if (lbKind === 'cc') {
      h += `<div class="row"><button type="button" class="btn sm" data-go="#me/club">${T('Mein Club','My club')} →</button></div>`;
    }
    h += '<div class="lb-filters">';
    if (lbKind === 'cc') {
      const dt = new Date(Date.now() + (reg === 'jp' ? 3 : -6) * 3600000);
      dt.setUTCDate(dt.getUTCDate() - (dt.getUTCDay()+6)%7);
      const current = dt.toISOString().slice(0,10);
      h += '<div class="row"><label>' + T('Zeitraum', 'Period') + ' <select id="lbWeek">' +
        (club ? '' : '<option value="">' + T('Gesamt', 'All time') + '</option>');
      for (let i=0; i<53; i++, dt.setUTCDate(dt.getUTCDate()-7)) {
        const date = dt.toISOString().slice(0,10);
        h += '<option value="' + date + '"' + (date === week ? ' selected' : '') + '>' +
          (date === current ? T('Diese Woche · ', 'This week · ') : '') + date + '</option>';
      }
      h += '</select></label></div>';
    }
    const sorts = [['rank', T('Höchster Wert', 'Highest score')], ['low', T('Niedrigster Wert', 'Lowest score')], ['name', T('Name A–Z', 'Name A–Z')]];
    h += `<div class="row"><label>${T('Sortierung', 'Sort by')} <select id="lbSort">${sorts.map(([k,label]) => `<option value="${k}"${lbSort === k ? ' selected' : ''}>${label}</option>`).join('')}</select></label></div></div>`;
    const more = previous.length && el.querySelector('[data-lb-more]');
    if (more) {
      more.disabled = true;
      more.textContent = T('Lädt …', 'Loading …');
    } else el.innerHTML = h + '<div class="empty" role="status">…</div>';
    let d, params;
    try {
      params = new URLSearchParams({kind:lbKind,region:reg,offset:String(previous.length)});
      if (week) params.set('week',week);
      if (club) params.set('scope','club');
      if (lbSort !== 'rank') params.set('sort', lbSort);
      const response = await fetch('/api/client/board?' + params, chosen ? {headers:{'X-HFH-Account':chosen}} : {});
      if (seq !== lbRequest) return;
      if (club && response.status === 409 && chosen) {
        delete clubChoice[reg];
        return renderLb();
      }
      if (club && response.status === 401) {
        if (seq === lbRequest) el.innerHTML = h + `<div class="box"><p>${T('Melde dich mit dem gleichen Hub-Konto wie im Client an.', 'Sign in with the same Hub account you use in the client.')}</p><button class="btn pri" data-go="#account">${T('Anmelden','Sign in')}</button></div>`;
        return;
      }
      if (!response.ok) throw Error();
      d = await response.json();
      if (seq !== lbRequest) return;
      if (club) {
        if (d.selected) clubChoice[reg] = d.selected;
        h += clubHistory(d);
      }
      if (club && d.joined === false) {
        if (seq === lbRequest) el.innerHTML = h + `<div class="box"><h2>${T('Keine Teilnahme in dieser Woche','No entry for this week')}</h2><p>${T('Öffne im Spiel deinen Club. Aktiviere im HFH Client unter Profil die Bestenlisten und wähle „Diese Woche teilnehmen“.', 'Open your club in the game. In the HFH Client, open Profile, enable leaderboards and select “Join this week”.')}</p></div>`;
        return;
      }
      if (club && d.joined !== true) throw Error();

      if (!Array.isArray(d.rows)) throw Error();
      d.rows = previous.concat(d.rows.map((r,i) => ({...r, rank: r.rank ?? previous.length + i + 1})));
    } catch { d = {off:true}; }
    if (seq !== lbRequest) return;
    if (d.off && more) {
      more.disabled = false;
      more.textContent = T('Laden fehlgeschlagen · Erneut versuchen', 'Load failed · Retry');
      return;
    }
    lbRows = d.rows || []; lbScope = makeScope(club && clubChoice[reg]);
    if (d.off) h += `<div class="empty"><p>${T('Die Bestenlisten sind hier gerade nicht erreichbar (nur auf fly-high-hub.pages.dev).', 'Leaderboards aren’t reachable here right now (only on fly-high-hub.pages.dev).')}</p><button type="button" class="btn sm" data-lb-retry>↻ ${T('Neu laden', 'Retry')}</button></div>`;
    else if (!d.rows || !d.rows.length) h += `<div class="empty">${T('Für diesen Zeitraum sind keine Ergebnisse verfügbar.', 'No results available for this period.')}</div>`;
    else {
      if (d.hasMore) h += '<button type="button" class="btn sm" data-lb-all>' + T('Gesamte Liste als CSV', 'Export all rows as CSV') + '</button>';
      const fmt = v => lbKind === 'mg' ? pc(v) : Math.round(v).toLocaleString(de ? 'de-DE' : 'en-US');
      if (week) h += `<p class="small muted">${T('Änderung zum Bestwert der Vorwoche. Ein Strich bedeutet, dass kein Vergleichswert vorliegt.', 'Change from the previous week’s best. A dash means no previous score is available.')}</p>`;
      h += `<table class="lb"><thead><tr><th>#</th><th>${T('Spieler', 'Player')}</th><th class="hide-s">${club ? T('Regionsplatz','Region rank') : 'Info'}</th><th style="text-align:right">${esc(LB[lbKind][1])}</th></tr></thead><tbody>${d.rows.map((r,i) => {
        const ribbon = lbKind === 'cc' && r.rank <= 3 ? ' class="award ' + (r.rank === 1 ? 'gold' : 'silver') + '"' : '';
        const delta = r.previous == null ? null : r.value - r.previous;
        const change = !week ? '' : delta == null ? '<small class="delta">—</small>' :
          `<small class="delta ${delta > 0 ? 'up' : delta < 0 ? 'down' : ''}" title="${T('Vorwoche', 'Previous week')}: ${fmt(r.previous)}">${delta > 0 ? '+' : ''}${fmt(delta)}</small>`;
        const av = r.cos && D.cards[r.cos.avatar] ? `<img src="${head(r.cos.avatar)}" alt="" style="width:26px;height:26px;border-radius:50%;vertical-align:middle;margin-right:6px">` : '';
        const regional = club && r.regionRank ? '#' + fmt(r.regionRank) : '';
        return `<tr${ribbon}><td class="rk"><span>${r.rank}</span></td><td class="lb-player">${av}${r.cos && r.cos.badge !== false ? '<span class="hfhb">HFH</span>' : ''}<b>${esc(r.name || '?')}</b>${club && r.mine ? ` <span class="club-self">${T('Du','You')}</span>` : ''}${r.cos && r.cos.title_text ? ` <small class="muted">${esc(r.cos.title_text)}</small>` : ''}${regional ? `<small class="club-region">Region ${regional}</small>` : ''}${club && r.review ? `<button class="btn sm" data-review="${i}">${T('CC-Details','CC details')}</button>` : ''}</td><td class="hide-s small muted">${regional || esc(r.extra || '')}</td><td class="n">${fmt(r.value)}${change}</td></tr>`;
      }).join('')}</tbody></table><p class="small muted">${T('Stand', 'Updated')}: ${new Date(d.at || Date.now()).toLocaleString(de ? 'de-DE' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</p>`;
    }
    if (lbRows.length) {
      if (week && d.week) params.set('week',d.week);
      const account = club && d.selected;
      boardDownload = {
        params, account, more:d.hasMore,
        options:account ? {headers:{'X-HFH-Account':account}} : {},
        filename:[club ? 'club' : lbKind,reg,d.week || week || 'all',lbSort].join('-')
      };
      h += '<div class="row">';
      if (d.hasMore) h += '<button type="button" data-lb-more>' + T('Weitere Plätze', 'Load more') + '</button>';
      h += '<button type="button" data-lb-csv>CSV · ' + lbRows.length + ' ' + T('Einträge', 'rows') + '</button></div>';
    }
    el.innerHTML = h;
  }

  // ---------------------------------------------------------------- Seitenwechsel, Klicks
  const PAGES = { 'for-you': renderMe, save: renderSave, banners: renderBanners, 'jp-preview': renderJp, meta: renderMeta, leaderboard: renderLb, club: renderLb };
  // Weitere Seiten stehen in eigenen Dateien, die VOR app.js geladen werden und sich in HFHMEPAGES eintragen (23.12.2026):
  //   (window.HFHMEPAGES = window.HFHMEPAGES || []).push({ id: 'pick', nav: ['Welche SP?', 'Which SP?'], render(A, el) {…}, click(A, e) {…}, change(A, e) {…} })
  // A = Werkzeuge dieser App (Daten, eigene Karten, Texte, Bausteine). click/change geben true zurück, wenn sie den Klick behandelt haben.
  const MODS = window.HFHMEPAGES || [];
  const A = { D, P, saveP, ls, T, alt, VER, esc, num, pc, md, card, name, head, pl, teamHtml, perHtml, regSeg, needCards, importBox, bannerHint, nextBanner, fmtDate, days, inDays, owned, ownedSources, plaene, saveInputs, nachladen, toCC, toPeak, go, toast, $,
    // Boss dieser Club-Contest-Woche in Global: { school, opp: 'r'|'p'|'q'|'b' }. Das weiß die Hülle (hub/shell.js); für JP ist die Reihenfolge nicht bekannt
    week() { try { return parent.HFHShell.week(); } catch (e) { return null; } },
    get de() { return de; }, get cur() { return cur; }, show: showPage, again: () => { if (cur) PAGES[cur](); } };
  MODS.forEach(m => { PAGES[m.id] = () => m.render(A, $('#pg-' + m.id)); });
  let cur = null;
  function showPage(p) {
    document.querySelectorAll("dialog[open]").forEach(d => d.close());   // ein Fenster gehört zu der Seite, auf der es aufging
    if (!PAGES[p]) p = 'for-you';
    if (p !== cur && (cur === 'club' || cur === 'leaderboard')) {
      ++lbRequest;
      $('#pg-' + cur).replaceChildren();
      lbRows = [];
      boardDownload = null;
    }
    cur = p;
    document.querySelectorAll('.page').forEach(s => { s.hidden = s.id !== 'pg-' + p; });
    document.querySelectorAll('.snav [data-tab]').forEach(b => { if (b.dataset.tab === p) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    if (location.hash.slice(1) !== p) history.replaceState(null, '', '#' + p);
    PAGES[p]();
  }
  function applyLang() {
    de = lang() === 'de'; document.documentElement.lang = de ? 'de' : 'en';
    const TX = { brand: ['Für dich', 'For you'], brandSub: ['Tipps für dein Konto', 'tips for your account'], navMe: ['Für dich', 'For you'], navSave: ['Worauf sparen?', 'What to save for?'], navBan: ['Banner-Wert', 'Banner worth'], navJp: ['JP-Vorschau', 'JP preview'], navMeta: ['Meta-Bericht', 'Meta report'], navLb: ['Bestenlisten', 'Leaderboards'] };
    MODS.forEach(m => { if (m.nav) TX['nav:' + m.id] = m.nav; });
    document.querySelectorAll('[data-t]').forEach(el => { const t = TX[el.dataset.t]; if (t) el.textContent = de ? t[0] : t[1]; });
    LB.cc[1] = T('bester Score', 'best score'); LB.peak[1] = T('Punkte', 'points'); LB.mg[1] = T('Trefferquote', 'hit rate');
    if (cur) PAGES[cur]();
  }
  document.querySelector('.snav').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) showPage(b.dataset.tab); });
  const mod = () => MODS.find(m => m.id === cur);
  document.addEventListener('click', e => {
    const m = mod(); if (m && m.click && m.click(A, e) || cur === 'for-you' && (HFHMeStart.click(A, e) || HFHMeSeit.click(A, e))) return;
    if (e.target.closest('[data-club-region]') && !lbWeek) lbWeek = 'now';
    const g = e.target.closest('[data-go]'); if (g) { e.preventDefault(); go(g.dataset.go); return; }
    const rg = e.target.closest('[data-reg]'); if (rg) { P.reg = rg.dataset.reg; P.regT = Date.now(); fest = true; saveP(); PAGES[cur](); return; }
    const mo = e.target.closest('[data-modus]'); if (mo) { P.modus = mo.dataset.modus; saveP(); renderMe(); $(`[data-modus="${P.modus}"]`).focus(); return; }
    const cc = e.target.closest('[data-cc]'); if (cc) { const pl = $('#pg-for-you')._plan; if (!pl) return; const k = cc.dataset.cc;
      if (k === 'boss') { const o = bossWahl(pl.best); toCC(pl.best.boss[o], T('Für dich', 'For you'), { opp: pl.best.boss[o].best }); return; }
      const r = /^alt/.test(k) ? pl.alt[+k.slice(3)] : pl.close[+k.slice(5)]; if (r) toCC(r, T('Für dich', 'For you') + ' · ' + name(r.id), r.nur ? { opp: r.best } : {}); return; }
    const bs = e.target.closest('[data-boss]'); if (bs) { neuerBoss(bs.dataset.boss); return; }
    const js = e.target.closest('[data-jps]'); if (js) { jpSort = js.dataset.jps; renderJp(); return; }
    const review = e.target.closest('[data-review]');
    if (review && cur === 'club' && boardDownload?.account) {
      const row = lbRows[+review.dataset.review];
      if (row?.review) return window.clubReview({ref:row.review,account:boardDownload.account,
        region:boardDownload.params.get('region'),week:boardDownload.params.get('week'),player:row.name,
        T,name,esc,mine:row.mine,refresh:()=>renderLb()});
    }
    const weekButton = e.target.closest('.club-week[data-week]');
    if (weekButton) { lbWeek = weekButton.dataset.week; return renderLb(); }
    const exportButton = e.target.closest('[data-lb-all]');
    if (exportButton) return exportAll(exportButton);
    if (e.target.closest('[data-lb-csv]') && boardDownload) return downloadBoard(lbRows,boardDownload.filename);
    if (e.target.closest('[data-lb-more]')) return renderLb(true);
    if (e.target.closest('[data-lb-retry]')) return renderLb();
    const lb = e.target.closest('[data-lb]'); if (lb) { lbKind = lb.dataset.lb; renderLb(); return; }
    if (e.target.closest('[data-svneu]')) { delete P.perDay; saveP(); renderSave(); return; }
    if (e.target.closest('#kontoTake')) takeKonto(e.target.closest('#kontoTake'));
  });
  document.addEventListener('change', e => {
    const m = mod(); if (m && m.change && m.change(A, e)) return;
    if (e.target.id === 'clubAccount') {
      clubChoice[P.reg === 'jp' ? 'jp' : 'gl'] = e.target.value;
      return renderLb();
    }
    if (e.target.id === 'lbSort') { lbSort = e.target.value; renderLb(); return; }
    if (e.target.id === 'lbWeek') { lbWeek = e.target.value; renderLb(); return; }
    if (e.target.id === 'nrChk') { P.nr = e.target.checked; saveP(); renderMe(); return; }
    const sv = e.target.closest('[data-sv]'), k = sv && sv.dataset.sv; if (!sv) return;
    if (k === 'goal' || k === 'perDay') { P[k] = sv.value; saveP(); renderSave(); return; }
    // Diamanten, Tickets und Pity gehören dem Diamanten-Rechner und dem Pull-Planer. Geleert = nichts geändert
    if (sv.value === '') { renderSave(); return; }
    HFHGeld.setze(k, sv.value, { dia: P.dia, tix: P.tix, pity: P.pity }).then(ok => {
      if (ok && ['dia', 'tix', 'pity'].some(x => x in P)) { ['dia', 'tix', 'pity'].forEach(x => delete P[x]); saveP(); }
      if (!ok) toast(T('Das ließ sich gerade nicht speichern. Bitte versuch es noch einmal.', 'That could not be saved right now. Please try again.'));
      if (cur === 'save') renderSave();
    });
  });
  // Region und Haken für N und R ändern auch „Meine Karten“, die Suche im CC-Simulator und ein Login: Hier gilt immer der letzte Stand
  // Solange eine andere Seite des Hubs offen ist, wird nur gemerkt, dass sich etwas geändert hat: Sonst rechnete diese hier bei jeder Karte neu, die jemand auf „Meine Karten“ antippt, und
  // am Handy sprang die Karte erst danach um. Gerechnet wird, sobald sie wieder zu sehen ist
  let offen = false; const zeig = () => { if (!window.ResizeObserver || document.documentElement.getClientRects().length) { offen = false; PAGES[cur](); } else offen = true; };
  if (window.ResizeObserver) new ResizeObserver(() => { if (offen && cur) zeig(); }).observe(document.documentElement);
  addEventListener('storage', e => {
    const reg = P.reg; if (/^hfhme:prefs$|^hfh:own$|^hfh:konto:res$|:(gameVer|accounts)$/.test(e.key || '')) ladeP();
    if (e.key === 'hfh:lang') applyLang();
    else if (cur && (P.reg !== reg || (/^hfhme:prefs$|^hfh:own$|^hfh-cc-sim-v1:(profiles|accounts|gameVer)$|^hfh:konto:res$|^hfh-tools-diamanten-v1$|^hfh-pullplan-v1$/.test(e.key || '') && cur !== 'meta' && cur !== 'leaderboard'))) zeig();
  });
  addEventListener('hashchange', () => { const h = location.hash.slice(1); if (h && h !== cur && PAGES[h]) showPage(h); });

  applyLang();
  showPage(location.hash.slice(1) || 'for-you');
  if (location.protocol !== 'file:') loadAcct();
})();
