// Fly High Hub – „In 60 Sekunden zu deinem Team“ (24.12.2026): drei Fragen statt eines leeren „Für dich“. Danach sucht me/finder.js sofort das Team, und
// darunter stehen die nächsten Schritte. me/app.js zeigt die Fragen, solange keine Karten bekannt sind.
//   HFHMeStart.zeig(el, A)     – die Fragen
//   HFHMeStart.klick(A, e) / tippt(A, e)   – true, wenn der Klick oder die Eingabe hierher gehört
//   HFHMeStart.schritte(A, o)  – „Deine nächsten Schritte“ als HTML
// Zwischenstand: A.P.start = {s: Schritt 1–3, w: [Karten]}. Erst am Ende landen die Karten in „Meine Karten“ (hfh:own), vorher zählt nichts als Besitz.
(function () {
  'use strict';
  const REIHEN = ['SP', 'UR', 'SSR', 'SR'];
  let zurueck = false;   // nach „Zurück“ nicht wieder nach oben springen
  const stand = A => A.P.start || (A.P.start = { s: 1, w: null });
  // Karten dieser Region in der Reihenfolge des Global-Release-Plans, ohne alles, was dort noch nicht erschienen ist
  const karten = (A, r) => {
    const rel = A.D.rel || {}, o = new Map((rel.order || []).map((id, i) => [+id, i])), p = id => o.has(id) ? o.get(id) : 999, heute = new Date().toISOString();
    const jp = new Map((rel.chars || []).map(c => [c[0], c[2]])), raus = A.P.reg === 'jp' ? id => !jp.get(id) || jp.get(id) <= heute : HFHSave.erschienen(A.D, new Date());
    return Object.keys(A.D.cards).map(Number).filter(id => A.D.cards[id][1] === r && raus(id)).sort((a, b) => p(a) - p(b) || a - b);
  };
  // SR-Karten hat fast jeder: Sie sind angekreuzt und lassen sich abwählen
  const wahl = A => { const s = stand(A); if (!s.w) { const da = A.ownedSources(); s.w = [...new Set([...da.mine, ...da.cc, ...karten(A, 'SR')])]; } return new Set(s.w); };
  const merke = (A, S) => { stand(A).w = [...S].sort((a, b) => a - b); A.saveP(); };

  function zeig(el, A) {
    const { T, esc, name, head } = A, s = stand(A), S = s.s > 1 ? wahl(A) : new Set(), titel = [T('Spielart', 'Mode'), T('Karten', 'Cards'), T('Diamanten', 'Diamonds')];
    let h = `<header class="hero"><h1>${T('In 60 Sekunden zu deinem Team', 'Your team in 60 seconds')}</h1><p>${T('Drei kurze Fragen. Dann stellt dir der Simulator aus deinen Karten das beste Team auf.', 'Three quick questions. Then the simulator builds the best team from your cards.')}</p></header>${s.s === 1 ? A.importBox() : ''}
      <section class="box hi st" aria-labelledby="st-h"><ol class="st-weg">${titel.map((t, i) => `<li${i + 1 === s.s ? ' class="jetzt" aria-current="step"' : i + 1 < s.s ? ' class="fertig"' : ''}><span>${i + 1 < s.s ? '✓' : i + 1}</span>${t}</li>`).join('')}</ol>`;
    if (s.s === 1) {
      const k = (m, ico, t, d) => `<button type="button" class="st-art" data-start="${m}"><span class="ico" aria-hidden="true">${ico}</span><b>${t}</b><small>${d}</small></button>`;
      h += `<h2 id="st-h" tabindex="-1">${T('Was willst du stärker machen?', 'What do you want to get better at?')}</h2><div class="st-arten">
        ${k('cc', '🏐', 'Club Contest', T('Jede Woche gegen das Team einer Schule. Es zählt die höchste Punktzahl.', 'A school’s team every week. The highest score counts.'))}
        ${k('peak', '⛰️', 'Peak', T('Gegen die Teams anderer Spieler. Es zählt, wer gewinnt.', 'Against other players’ teams. Winning counts.'))}
        ${k('beide', '✨', T('Beides', 'Both'), T('Du bekommst für jede Spielart ein eigenes Team.', 'You get a team of its own for each mode.'))}</div>
        <div class="row st-wo"><span class="muted">${T('Dein Server:', 'Your server:')}</span>${A.regSeg()}</div>`;
    } else if (s.s === 2) {
      const gruppe = r => {
        const L = karten(A, r), n = L.filter(id => S.has(id)).length, kopf = `<b>${r}</b> <span class="muted">${T(`${n} von ${L.length}`, `${n} of ${L.length}`)}</span>`, alle = `<button type="button" class="btn sm" data-start-alle="${r}" aria-pressed="${n === L.length}">${n === L.length ? T('Alle abwählen', 'Unselect all') : T('Habe ich alle', 'I have them all')}</button>`;
        const gitter = `<div class="pk-grid">${L.map(id => `<button type="button" class="pk-card r-${r}" data-start-karte="${id}" aria-pressed="${S.has(id)}" title="${esc(name(id))}"><span class="f"><img src="${head(id)}" alt="" loading="lazy">${S.has(id) ? '<i>✓</i>' : ''}</span><span class="nm">${esc(name(id))}</span></button>`).join('')}</div>`;
        return r === 'SR' ? `<details class="more st-gr" data-gr="SR"><summary>${kopf} · ${T('fehlt dir eine? Hier abwählen', 'missing one? Unselect it here')}</summary><div class="row">${alle}</div>${gitter}</details>` : `<div class="st-gr" data-gr="${r}"><div class="row">${kopf}<span class="sp"></span>${alle}</div>${gitter}</div>`;
      };
      h += `<h2 id="st-h" tabindex="-1">${T('Tippe an, welche Karten du hast', 'Tap the cards you have')}</h2><p class="small muted">${T('Eine Kopie reicht. R- und N-Karten zählen als vorhanden.', 'One copy is enough. R and N cards count as owned.')}</p>
        <div class="row st-schnell"><span class="muted">${T('Geht auch ohne Tippen:', 'Or without tapping:')}</span><button type="button" class="btn sm" data-go="#scan/account">📷 ${T('Screenshot der Sammlung', 'Screenshot of your collection')}</button><button type="button" class="btn sm" data-go="#client/download">🖥️ HFH Client</button><button type="button" class="btn sm" data-go="#scan/app">📱 ${T('Android-App', 'Android app')}</button></div>
        ${REIHEN.map(gruppe).join('')}`;
    } else {
      const v = k => A.P[k] != null && A.P[k] !== '' ? ` value="${esc(String(A.P[k]))}"` : '';
      h += `<h2 id="st-h" tabindex="-1">${T('Wie viele Diamanten hast du?', 'How many diamonds do you have?')}</h2><p>${T('Damit weiß die Seite, ob es für das nächste Banner reicht. Du kannst das auch leer lassen.', 'This tells the page whether you can afford the next banner. You can leave it empty.')}</p>
        <div class="st-geld"><label>💎 ${T('Diamanten', 'Diamonds')}<input type="number" inputmode="numeric" min="0" step="1" data-start-zahl="dia" placeholder="0"${v('dia')}></label><label>🎟️ ${T('SP-Tickets', 'SP tickets')}<input type="number" inputmode="numeric" min="0" step="1" data-start-zahl="tix" placeholder="0"${v('tix')}></label></div>`;
    }
    if (s.s > 1) {
      const da = [...S].filter(id => A.D.cards[id]), wenig = da.length < 7;
      h += `<div class="st-fuss"><button type="button" class="btn" data-start-zurueck>← ${T('Zurück', 'Back')}</button>${s.s === 2 ? `<span class="small muted" aria-live="polite">${T(`${da.length} Karten`, `${da.length} cards`)}</span>` : ''}<span class="sp"></span>${s.s === 2 ? `<button type="button" class="btn pri" data-start-weiter${wenig ? ' disabled' : ''}>${T('Weiter', 'Next')} →</button>` : `<button type="button" class="btn pri" data-start-fertig>🔍 ${T('Zeig mir mein Team', 'Show me my team')}</button>`}</div>`;
    }
    const auf = [...el.querySelectorAll('.st-gr[open]')].map(d => d.dataset.gr);
    el.innerHTML = h + '</section>';
    el.querySelectorAll('details.st-gr').forEach(d => { d.open = auf.includes(d.dataset.gr); });
  }
  // Neuer Schritt: nach oben, die Frage bekommt den Fokus (Vorlese-Programme sagen sie dann an)
  function neu(A) { A.saveP(); A.again(); const f = document.getElementById('st-h'); if (f) { f.focus({ preventScroll: true }); if (!zurueck) window.scrollTo(0, 0); } zurueck = false; }
  // Nach dem Antippen neu zeichnen, ohne dass die Karte unter dem Finger wegrutscht
  function bleib(A, sel) { const q = () => document.querySelector(sel), vor = q() && q().getBoundingClientRect().top; A.again(); const n = q(); if (n) { if (vor != null) window.scrollBy(0, n.getBoundingClientRect().top - vor); n.focus({ preventScroll: true }); } }

  function klick(A, e) {
    const q = s => e.target.closest(s); let k;
    if ((k = q('[data-start]'))) { A.P.modus = k.dataset.start; stand(A).s = 2; neu(A); return true; }
    if ((k = q('[data-start-karte]'))) { const id = +k.dataset.startKarte, S = wahl(A); if (S.has(id)) S.delete(id); else S.add(id); merke(A, S); bleib(A, `[data-start-karte="${id}"]`); return true; }
    if ((k = q('[data-start-alle]'))) { const r = k.dataset.startAlle, S = wahl(A), L = karten(A, r), alle = L.every(id => S.has(id)); L.forEach(id => alle ? S.delete(id) : S.add(id)); merke(A, S); bleib(A, `[data-start-alle="${r}"]`); return true; }
    if (q('[data-start-zurueck]')) { stand(A).s--; zurueck = true; neu(A); return true; }
    if (q('[data-start-weiter]')) { stand(A).s = 3; neu(A); return true; }
    if (q('[data-start-fertig]')) {
      const alt = A.ls.get('hfh:own', null) || {}, S = wahl(A);
      A.ls.set('hfh:own', Object.assign({}, alt, { v: 1, t: Date.now(), chars: [...S].filter(id => A.D.cards[id]).sort((a, b) => a - b) }));
      A.ls.set('hfh:own:push', { t: Date.now() });   // der CC-Simulator übernimmt die Karten beim nächsten Öffnen in „Mein Account“
      A.again(); window.scrollTo(0, 0); return true;   // jetzt sind Karten da: me/app.js räumt den Zwischenstand weg und lässt gleich suchen
    }
    return false;
  }
  function tippt(A, e) {
    const z = e.target.closest('[data-start-zahl]'); if (!z) return false;
    const v = Math.max(0, Math.round(+z.value)); A.P[z.dataset.startZahl] = z.value === '' || !isFinite(v) ? '' : v; A.saveP(); return true;
  }
  window.HFHMeStart = { zeig, klick, tippt };
})();
