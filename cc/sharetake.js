// Geteiltes Team per Kurzlink -> CC-Simulator (15.12.2026). Eigenständiges Zusatzskript wie scantake.js.
// Der Link https://fly-high-hub.pages.dev/t/<id> führt auf #t/<id>; die Hülle (hub/shell.js) legt "hfh:share:want" = "<id>|<zeit>"
// ab und öffnet den CC-Simulator. Hier wird das Team von /api/share/<id> geholt und als neuer Team-Tab eingefügt
// (der Kader des Nutzers bleibt unberührt). Braucht HFH.ccApi (S, migrateTeam, hasCards, fixMems, save, switchTeam, renderAll, loadProfile, toast, TEAM_MAX)
// und ../com/lib.js: HFHCom.safe lässt wie bei Teams aus der Community (cc/comtake.js) nur schlichte Werte durch.
(function () {
  'use strict';
  const KEY = 'hfh:share:want';
  const api = () => { try { return window.HFH && HFH.ccApi ? HFH.ccApi() : null; } catch (e) { return null; } };
  const de = () => (window.HFH && HFH.LANG ? HFH.LANG : document.documentElement.lang || 'en').slice(0, 2) === 'de';
  let busy = false;
  async function take() {
    let v = null; try { v = localStorage.getItem(KEY); } catch (e) {}
    if (!v || busy) return;
    const [id, t] = v.split('|');
    if (!/^[a-z2-9]{7}$/.test(id || '') || Date.now() - +t > 5 * 60e3) { try { localStorage.removeItem(KEY); } catch (e) {} return; }
    const A = api(); if (!A) { setTimeout(take, 400); return; }
    busy = true; try { localStorage.removeItem(KEY); } catch (e) {}
    try {
      const r = await fetch('/api/share/' + id); if (!r.ok) throw new Error(r.status);
      const j = await r.json(); if (!j || !j.team || j.app !== 'cc') throw new Error('bad');
      const {safe} = HFHCom, T = safe(j.team); A.migrateTeam(T); A.fixMems(T);
      if (!A.hasCards(T)) throw new Error('bad');   // keine einzige bekannte Karte: kein Team
      const {S} = A, name = safe(String(j.name || '')).slice(0, 40) || 'Team';
      A.save(); const old = A.clone(S.profiles[S.prof]);
      try {
        let i = S.teams.length;
        if (i >= A.TEAM_MAX) { i = S.cur; S.teams[i] = {name, team: T}; S.team = T; S.teamName = name; A.save(); A.renderAll(); }
        else { S.teams.push({name, team: T}); A.switchTeam(i); }
      } catch (e) { S.profiles[S.prof] = old; A.loadProfile(); A.save(); A.renderAll(); throw e; }   // lässt es sich nicht zeichnen, bleibt alles, wie es war
      A.toast(de() ? 'Geteiltes Team geöffnet' : 'Shared team opened', name);
    } catch (e) {
      try { A.toast(de() ? 'Geteiltes Team nicht gefunden' : 'Shared team not found', ''); } catch (x) {}
    } finally { busy = false; }
  }
  addEventListener('storage', e => { if (e.key === KEY && e.newValue) take(); });
  if (document.readyState === 'complete') setTimeout(take, 300); else addEventListener('load', () => setTimeout(take, 300));
})();
