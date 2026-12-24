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
  // Der Wunsch, dessen Team gerade geholt wird. Kommt es nicht mehr an, weil die Seite vorher neu lädt (Sprache gewechselt, Konto abgeglichen)
  // oder keine Verbindung hat, liegt der Wunsch wieder da und das nächste Laden holt es. Ein neuerer Wunsch geht vor.
  let busy = null;
  const keep = () => { if (busy && !want()) try { sessionStorage.setItem(KEY, busy); } catch (e) {} };
  addEventListener('pagehide', keep);
  async function take() {
    const v = want(); if (!v || busy) return;
    const [id, t] = v.split('|');
    if (!/^[a-z2-9]{7}$/.test(id || '') || Date.now() - +t > 5 * 60e3) return drop();
    const A = api(); if (!A) { setTimeout(take, 400); return; }
    busy = v; drop(); let later = false;
    try {
      const r = await fetch('/api/share/' + id).catch(() => null), j = r && r.ok ? await r.json().catch(() => null) : null;
      later = !r || r.status >= 500 || (r.ok && !j); if (!j || !j.team || j.app !== 'cc') throw new Error('bad');
      const {safe} = HFHCom, T = safe(j.team); A.migrateTeam(T); A.fixMems(T);
      if (!A.hasCards(T)) throw new Error('bad');   // keine einzige bekannte Karte: kein Team
      T.guest = true;   // eigene Werte, der Kader bleibt unberührt (siehe GUEST_T in index.html)
      const {S} = A, name = safe(String(j.name || '')).slice(0, 40) || 'Team';
      if (HFH.soonOff) HFH.soonOff();   // „Bald in Global“ (oder „Lädt …“ dafür) käme sonst über das Team, auch wenn die Ansicht erst nach ihm fertig lädt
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
    } finally { if (later) keep(); else if (want() === v) drop(); busy = null; }
  }
  addEventListener('storage', e => { if (e.key === KEY && e.newValue && e.storageArea === sessionStorage) take(); });
  if (document.readyState === 'complete') setTimeout(take, 300); else addEventListener('load', () => setTimeout(take, 300));
})();
