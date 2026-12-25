// Geteiltes Team per Kurzlink -> CC-Simulator (15.12.2026). Eigenständiges Zusatzskript wie scantake.js.
// Der Link https://fly-high-hub.pages.dev/t/<id> führt auf #t/<id>; die Hülle (hub/shell.js) legt "hfh:share:want" = "<id>|<zeit>"
// im sessionStorage ab und öffnet den CC-Simulator (im localStorage nahm es ein anderer Tab, in dem der Simulator schon offen war). Hier wird das Team von /api/share/<id> geholt und als neuer Team-Tab eingefügt
// (der Kader des Nutzers bleibt unberührt). Braucht HFH.ccApi (S, migrateTeam, hasCards, fixMems, save, switchTeam, renderAll, loadProfile, toast, TEAM_MAX)
// und ../com/lib.js: HFHCom.safe lässt wie bei Teams aus der Community (cc/comtake.js) nur schlichte Werte durch.
(function () {
  'use strict';
  const KEY = 'hfh:share:want';
  const api = () => { try { return window.HFH && HFH.ccApi ? HFH.ccApi() : null; } catch (e) { return null; } };
  const de = () => (window.HFH && HFH.LANG ? HFH.LANG : document.documentElement.lang || 'en').slice(0, 2) === 'de';
  // Wer den Hub noch von vor dem 24.12.2026 offen hat, dessen Hülle legt den Wunsch ins localStorage: Beim Laden zählt er deshalb auch von dort
  const want = () => { try { return sessionStorage.getItem(KEY) || localStorage.getItem(KEY); } catch (e) { return null; } }, drop = () => { try { sessionStorage.removeItem(KEY); localStorage.removeItem(KEY); } catch (e) {} };
  // line: die Links, deren Teams noch kommen, der Reihe nach. later: die, die gerade nicht zu bekommen waren. Geht die Seite zu (neu geladen, Sprache gewechselt,
  // Konto abgeglichen, weitergeblättert), legt sie alle in den Speicher zurück und lässt sie los (turn): Wer als Nächstes da ist, holt sie, und jedes Team kommt einmal.
  // Ein Link gilt fünf Minuten ab dem Klick (t). Wartet er hier auf etwas, zählt das nicht mit
  let line = [], later = [], busy = false, turn = 0; const without = (l, m) => l.filter(x => !m.some(y => y.id === x.id));
  const read = () => (want() || '').split(',').map(w => w.split('|')).filter(([id, t]) => /^[a-z2-9]{7}$/.test(id) && Date.now() - +t <= 5 * 60e3).map(([id, t]) => ({id, t: +t}));
  const keep = () => { const n = read(), l = [...without(later, n), ...without(line, n), ...n]; if (l.length) try { sessionStorage.setItem(KEY, l.map(x => x.id + '|' + x.t).join()); } catch (e) {} };
  const wait = async ms => { const t = Date.now(); await new Promise(z => setTimeout(z, ms)); line.forEach(x => { x.t += Date.now() - t; }); };
  addEventListener('pagehide', () => { keep(); line = []; later = []; busy = false; turn++; });
  addEventListener('pageshow', e => { if (e.persisted) take(); });
  async function take() {
    line.push(...without(read(), line)); later = without(later, line); drop(); if (busy) return;
    busy = true; const me = turn, gone = () => me !== turn;
    while (line.length) { const again = await bring(line[0].id, gone); if (gone()) return; if (again) later.push(line[0]); line.shift(); }
    busy = false; keep();
  }
  // true: gerade nicht zu bekommen, also beim nächsten Laden noch einmal
  async function bring(id, gone) {
    let A, later = false; while (!(A = api())) { await wait(400); if (gone()) return; }
    try {
      const r = await fetch('/api/share/' + id).catch(() => null), j = r && r.ok ? await r.json().catch(() => null) : null;
      if (gone()) return; later = !r || r.status >= 500 || (r.ok && !j); if (!j || !j.team || j.app !== 'cc') throw new Error('bad');
      const {safe} = HFHCom, T = safe(j.team); A.migrateTeam(T); A.fixMems(T);
      if (!A.hasCards(T)) throw new Error('bad');   // keine einzige bekannte Karte: kein Team
      T.guest = true;   // eigene Werte, der Kader bleibt unberührt (siehe GUEST_T in index.html)
      const {S} = A, name = safe(String(j.name || '')).slice(0, 40) || 'Team';
      if (HFH.soonOff) HFH.soonOff();   // „Bald in Global“ (oder „Lädt …“ dafür) käme sonst über das Team, auch wenn die Ansicht erst nach ihm fertig lädt
      // Nicht in einen geöffneten Beitrag aus der Community (cc/comtake.js), der ist nach dem Schließen weg. Eine laufende Suche darf dort erst fertig werden
      if (S.prof !== 'lab' && A.accCur().com) {
        for (let told; A.locked();) { if (!told) told = A.switchLock(); await wait(1000); if (gone()) return; }
        if (!HFH.hubMine()) { later = true; throw new Error('account'); }
      }
      if (S.prof === 'best') A.switchProfile('mine');   // „Beste Teams“ hat nur feste Reiter
      // voll: in den ersten leeren Reiter, nie über ein fertiges Team
      const leer = t => !A.isFixedTab(t) && !A.teamMembers(t.team).length, voll = A.normalTeams() >= A.TEAM_MAX;
      const i = voll ? S.teams.findIndex(leer) : S.teams.length;
      if (i < 0) { A.toast(de() ? 'Kein Platz für das geteilte Team' : 'No room for the shared team', de() ? 'Du hast schon ' + A.TEAM_MAX + ' Teams. Lösch eins und öffne den Link noch einmal.' : 'You already have ' + A.TEAM_MAX + ' teams. Delete one and open the link again.'); return; }
      A.save(); const old = A.clone(S.profiles[S.prof]);
      try {
        S.teams[i] = Object.assign({name, team: T}, T.shared ? {opp: T.shared.opp} : {});   // derselbe Gegner wie beim Absender
        if (i === S.cur) { S.team = T; S.teamName = name; A.oppForTab(); A.save(); A.renderAll(); } else A.switchTeam(i);
      } catch (e) { S.profiles[S.prof] = old; A.loadProfile(); A.save(); A.renderAll(); throw e; }   // lässt es sich nicht zeichnen, bleibt alles, wie es war
      A.toast(de() ? 'Geteiltes Team geöffnet' : 'Shared team opened', name);
    } catch (e) {
      try { later ? A.toast(de() ? 'Das geteilte Team lädt gerade nicht' : 'The shared team can’t be loaded right now', de() ? 'Lade die Seite gleich neu, dann kommt es.' : 'Reload the page in a moment to get it.')
        : A.toast(de() ? 'Geteiltes Team nicht gefunden' : 'Shared team not found', ''); } catch (x) {}
    }
    return later;
  }
  addEventListener('storage', e => { if (e.key === KEY && e.newValue && e.storageArea === sessionStorage) take(); });
  if (document.readyState === 'complete') setTimeout(take, 300); else addEventListener('load', () => setTimeout(take, 300));
})();
