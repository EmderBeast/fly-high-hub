// Fly High Hub – „In 60 Sekunden zu deinem Team“ (25.12.2026): zwei Fragen statt eines leeren „Für dich“. Danach sucht me/finder.js sofort das Team.
// me/app.js zeigt die Fragen, solange keine Karten bekannt sind.
//   HFHMeStart.zeig(el, A)    die Fragen
//   HFHMeStart.click(A, e)    true, wenn der Klick hierher gehört
//   HFHMeStart.ende(A, el)    es sind Karten da: Zwischenstand auflösen und suchen lassen. false = die Seite ist gerade nicht zu sehen, dann erst beim Zurückkommen
// Zwischenstand: A.P.start = {s: Schritt 1 oder 2, w: [Karten]}, damit nach einem Neuladen nichts weg ist. Erst am Ende landen die Karten in „Meine Karten“
// (hfh:own), vorher zählt nichts als Besitz. Die Spielart steht in A.P.modus: Was gewählt ist, steht auf „Für dich“ oben.
// Aussehen: me/start.css. Test: node tools/me/start60-test.cjs
(function () {
  'use strict';
  const REIHEN = ['SP', 'UR', 'SSR', 'SR'];
  let zurueck = false;   // nach „Zurück“ nicht wieder nach oben springen
  const stand = A => A.P.start || (A.P.start = { s: 1, w: null });
  // Karten dieser Region in der Reihenfolge des Global-Release-Plans, ohne alles, was dort noch nicht erschienen ist
  const karten = (A, r) => {
    const rel = A.D.rel || {}, o = new Map((rel.order || []).map((id, i) => [+id, i])), p = id => o.has(id) ? o.get(id) : 999, heute = new Date().toISOString();
    const jp = new Map((rel.chars || []).map(c => [c[0], c[2]])), da = HFHSave.zaehlt(A.D, A.P.reg, new Set(Object.keys(A.D.cards).map(Number))), raus = id => da.has(id) && !(jp.get(id) > heute);
    return Object.keys(A.D.cards).map(Number).filter(id => A.D.cards[id][1] === r && raus(id)).sort((a, b) => p(a) - p(b) || a - b);
  };
  // SR-Karten hat fast jeder: Sie sind angekreuzt und lassen sich abwählen. Es zählt nur, was auch zu sehen ist: Nach einem Wechsel auf Global sind Karten, die es nur
  // in Japan gibt, nicht mehr dabei
  const wahl = A => { const s = stand(A); if (!s.w) { const da = A.ownedSources(); s.w = [...new Set([...da.mine, ...da.cc, ...karten(A, 'SR')])]; } const zeigbar = new Set(REIHEN.flatMap(r => karten(A, r))); return new Set(s.w.filter(id => zeigbar.has(id))); };
  const merke = (A, S) => { stand(A).w = [...S].sort((a, b) => a - b); A.saveP(); };

  function zeig(el, A) {
    const { T, esc, name, head } = A, s = stand(A), S = s.s > 1 ? wahl(A) : new Set(), titel = [T('Spielart', 'Mode'), T('Karten', 'Cards'), T('Dein Team', 'Your team')];
    let h = `<header class="hero"><h1>${T('In 60 Sekunden zu deinem Team', 'Your team in 60 seconds')}</h1><p>${T('Zwei kurze Fragen, dann steht hier das beste Team aus deinen Karten.', 'Two quick questions, then the best team from your cards is right here.')}</p></header>${s.s === 1 || /kontoTake/.test(A.importBox()) ? A.importBox() : ''}
      <section class="box hi st" aria-labelledby="st-h"><ol class="st-weg">${titel.map((t, i) => `<li${i + 1 === s.s ? ' class="jetzt" aria-current="step"' : i + 1 < s.s ? ' class="fertig"' : ''}><span>${i + 1 < s.s ? '✓' : i + 1}</span>${t}</li>`).join('')}</ol>`;
    if (s.s === 1) {
      const k = (m, ico, t, d) => `<button type="button" class="st-art" data-start="${m}"><span class="ico" aria-hidden="true">${ico}</span><b>${t}</b><small>${d}</small></button>`;
      h += `<h2 id="st-h" tabindex="-1">${T('Was willst du stärker machen?', 'What do you want to get better at?')}</h2><div class="st-arten">
        ${k('cc', '🏐', 'Club Contest', T('Jede Woche gegen das Team einer Schule. Es zählt die höchste Punktzahl.', 'A school’s team every week. The highest score counts.'))}
        ${k('peak', '⛰️', 'Peak', T('Gegen die Teams anderer Spieler. Es zählt, wer gewinnt.', 'Against other players’ teams. Winning counts.'))}
        ${k('beide', '✨', T('Beides', 'Both'), T('Du bekommst für jede Spielart ein eigenes Team.', 'You get a team of its own for each mode.'))}</div>
        <div class="row st-wo"><span class="muted">${T('Dein Server:', 'Your server:')}</span>${A.regSeg()}</div>`;
    } else {
      const gruppe = r => {
        const L = karten(A, r), n = L.filter(id => S.has(id)).length, kopf = `<b>${r}</b> <span class="muted">${T(`${n} von ${L.length}`, `${n} of ${L.length}`)}</span>`, alle = `<button type="button" class="btn sm" data-start-alle="${r}" aria-pressed="${n === L.length}">${n === L.length ? T('Alle abwählen', 'Unselect all') : T('Habe ich alle', 'I have them all')}</button>`;
        const gitter = `<div class="pk-grid">${L.map(id => `<button type="button" class="pk-card r-${r}" data-start-karte="${id}" aria-pressed="${S.has(id)}" title="${esc(name(id))}"><span class="f"><img src="${head(id)}" alt="" loading="lazy">${S.has(id) ? '<i>✓</i>' : ''}</span><span class="nm">${esc(name(id))}</span></button>`).join('')}</div>`;
        return r === 'SR' ? `<details class="more st-gr" data-gr="SR"><summary>${kopf} · ${T('fehlt dir eine? Hier abwählen', 'missing one? Unselect it here')}</summary><div class="row">${alle}</div>${gitter}</details>` : `<div class="st-gr" data-gr="${r}"><div class="row">${kopf}<span class="sp"></span>${alle}</div>${gitter}</div>`;
      };
      h += `<h2 id="st-h" tabindex="-1">${T('Tippe an, welche Karten du hast', 'Tap the cards you have')}</h2><p class="small muted">${T('Eine Kopie reicht. R- und N-Karten zählen als vorhanden.', 'One copy is enough. R and N cards count as owned.')}</p>
        <div class="row st-schnell"><span class="muted">${T('Geht auch ohne Tippen:', 'Or without tapping:')}</span><button type="button" class="btn sm" data-go="#scan/account">📷 ${T('Screenshot der Sammlung', 'Screenshot of your collection')}</button><button type="button" class="btn sm" data-go="#client/download">🖥️ HFH Client</button><button type="button" class="btn sm" data-go="#scan/app">📱 ${T('Android-App', 'Android app')}</button></div>
        ${REIHEN.map(gruppe).join('')}`;
    }
    if (s.s > 1) {
      const da = [...S].filter(id => A.D.cards[id]), wenig = da.length < 7;
      h += `<div class="st-fuss"><button type="button" class="btn" data-start-zurueck>← ${T('Zurück', 'Back')}</button><span class="small muted" aria-live="polite">${T(`${da.length} Karten`, `${da.length} cards`)}</span><span class="sp"></span><button type="button" class="btn pri" data-start-fertig${wenig ? ' disabled' : ''}>${T('Zeig mir mein Team', 'Show me my team')}</button></div>`;
    }
    const auf = [...el.querySelectorAll('.st-gr[open]')].map(d => d.dataset.gr);
    el.innerHTML = h + '</section>';
    el.querySelectorAll('details.st-gr').forEach(d => { d.open = auf.includes(d.dataset.gr); });
  }
  // Neuer Schritt: nach oben, die Frage bekommt den Fokus (Vorlese-Programme sagen sie dann an)
  function neu(A) { A.saveP(); A.again(); const f = document.getElementById('st-h'); if (f) { f.focus({ preventScroll: true }); if (!zurueck) window.scrollTo(0, 0); } zurueck = false; }
  // Nach dem Antippen neu zeichnen, ohne dass die Karte unter dem Finger wegrutscht
  function bleib(A, sel) { const q = () => document.querySelector(sel), vor = q() && q().getBoundingClientRect().top; A.again(); const n = q(); if (n) { if (vor != null) window.scrollBy(0, n.getBoundingClientRect().top - vor); n.focus({ preventScroll: true }); } }

  function click(A, e) {
    const q = s => e.target.closest(s); let k;
    if ((k = q('[data-start]'))) { A.P.modus = k.dataset.start; stand(A).s = 2; neu(A); return true; }
    if ((k = q('[data-start-karte]'))) { const id = +k.dataset.startKarte, S = wahl(A); if (S.has(id)) S.delete(id); else S.add(id); merke(A, S); bleib(A, `[data-start-karte="${id}"]`); return true; }
    if ((k = q('[data-start-alle]'))) { const r = k.dataset.startAlle, S = wahl(A), L = karten(A, r), alle = L.every(id => S.has(id)); L.forEach(id => alle ? S.delete(id) : S.add(id)); merke(A, S); bleib(A, `[data-start-alle="${r}"]`); return true; }
    if (q('[data-start-zurueck]')) { stand(A).s--; zurueck = true; neu(A); return true; }
    if (q('[data-start-fertig]')) {
      if (!eintragen(A, wahl(A))) { voll(A); return true; }
      A.again(); window.scrollTo(0, 0); return true;
    }
    return false;
  }
  // Karten nach „Meine Karten“, zu denen, die dort oder in „Mein Account“ im CC-Simulator schon stehen: Der übernimmt danach genau diese Liste. false = der Browser hat nichts gespeichert
  function eintragen(A, S) {
    const alt = A.ls.get('hfh:own', null) || {}, chars = [...new Set([...(alt.chars || []).map(Number), ...A.ownedSources().cc, ...S])].sort((a, b) => a - b);
    A.ls.set('hfh:own', Object.assign({}, alt, { v: 1, t: Date.now(), chars })); if (((A.ls.get('hfh:own', null) || {}).chars || []).length !== chars.length) return false;
    A.ls.set('hfh:own:push', { t: Date.now() }); return true;
  }
  const voll = A => A.toast(A.T('Dein Browser speichert gerade nichts, der Speicher ist voll oder gesperrt. Deine Auswahl bleibt hier stehen, solange die Seite offen ist.', 'Your browser is not saving anything right now, its storage is full or blocked. Your selection stays here as long as this page is open.'));
  // Jemand tippt gerade in „Meine Karten“ oder scannt ein Bild, hier oder in einem anderen Tab: nicht im Hintergrund mit einer einzigen Karte suchen
  const zuSehen = () => !document.hidden && !(window.frameElement && !window.frameElement.getClientRects().length);
  let wache = null, gesagt = false;
  function warte(A, el) {
    if (wache) return; const los = () => { if (!zuSehen()) return; wache.disconnect(); wache = null; document.removeEventListener('visibilitychange', los); if (A.cur === 'for-you') A.again(); };
    wache = new IntersectionObserver(los); wache.observe(el); document.addEventListener('visibilitychange', los);
  }
  // Gleich suchen: für Club Contest, für Peak das Angriffsteam oder beides nacheinander
  const suchen = A => { const m = A.P.modus; window.HFHMeFinder.los = m !== 'peak'; window.HFHMePeakFinder.los = m === 'peak' || m === 'beide'; };
  function ende(A, el) {
    if (!zuSehen()) { warte(A, el); return false; }
    // Wer hier schon selbst Karten angetippt hatte und den Rest per Screenshot oder Konto holt, behält beide. Die SR-Karten waren nur vorgeschlagen, die weiß die andere Quelle besser
    const S = A.P.start.w ? [...wahl(A)].filter(id => A.D.cards[id][1] !== 'SR') : [];
    if (S.length && !eintragen(A, S)) { if (!gesagt) voll(A); gesagt = true; return true; }
    delete A.P.start; A.saveP(); suchen(A); return true;
  }
  window.HFHMeStart = { zeig, click, ende };
})();
