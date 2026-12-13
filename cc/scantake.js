// Team-Scanner -> CC-Simulator (13.12.2026). Eigenständiges Zusatzskript wie teamshot.js.
// 1) "hfh:scan:handoff" (von ../scan/): das erkannte Team wird ein neuer Team-Tab im offenen Profil; Karten aus dem Kader des
//    Profils behalten ihre Einstellungen (Stufen, Memory, Potentials), alle anderen kommen mit den Standardwerten (Level 80).
//    Danach auf Wunsch Simulation + "Verbesserungen finden".
// 2) "hfh:own" + "hfh:own:push" (Seite Meine Karten): die Karten zählen im Profil "Mein Account" als deine (own.chars),
//    fehlende kommen mit Standardwerten in den Kader, damit AI Coach und Verbesserungs-Suche sie einsetzen können.
// Braucht in cc/index.html die Zeile HFH.ccApi = () => ({...}) nach HFH.ccState (bei Hub-Updates aus hfh-sim-repo erhalten).
(function () {
  'use strict';
  const get = k => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } };
  const del = k => { try { localStorage.removeItem(k); } catch (e) {} };
  const api = () => { try { return window.HFH && HFH.ccApi ? HFH.ccApi() : null; } catch (e) { return null; } };
  const de = () => (window.HFH && HFH.LANG ? HFH.LANG : document.documentElement.lang || 'de').slice(0, 2) === 'de';

  // "Verbesserungen finden" steht im CC-Sim nur im erweiterten Modus; nach einem Scan auch im einfachen Modus zeigen
  const css = document.createElement('style'); css.textContent = 'body.scan-imp .adv-only:has(> #imp){display:block!important}'; document.head.appendChild(css);
  try { if (sessionStorage.getItem('hfh:scan:imp')) document.body.classList.add('scan-imp'); } catch (e) {}

  function takeTeam() {
    const h = get('hfh:scan:handoff'); if (!h || +h.v !== 1 || !h.team) return false;
    if (Date.now() - (+h.t || 0) > 15 * 60 * 1000) { del('hfh:scan:handoff'); return false; }   // alt: nicht mehr anwenden
    const A = api(); if (!A) return false;
    del('hfh:scan:handoff');
    const {S} = A, mk = id => {
      id = +id; if (!id || !A.ch(id)) return null;
      const r = S.roster && S.roster[id];
      const pl = r ? A.clone(r) : A.PL(id); delete pl.fresh; A.fixRes(pl); return pl;
    };
    const T = A.emptyTeam();
    for (let p = 1; p <= 6; p++) T.slots[p] = mk(h.team.slots && h.team.slots[p]);
    T.libero = mk(h.team.libero);
    A.migrateTeam(T); A.fixMems(T);
    A.save();
    let i = S.teams.length;
    if (i >= A.TEAM_MAX) { i = S.cur; S.teams[i] = {name: h.name || 'Scan', team: T}; }   // alle Tabs voll: den offenen ersetzen
    else S.teams.push({name: h.name || 'Scan', team: T});
    if (i === S.cur) { S.team = T; S.teamName = h.name || 'Scan'; A.save(); A.renderAll(); } else A.switchTeam(i);
    A.toast(de() ? 'Team aus dem Scanner übernommen' : 'Team taken from the scanner', h.name || '');
    const empty = [1, 2, 3, 4, 5, 6].some(p => !T.slots[p]);
    if (h.run && !empty) {
      document.body.classList.add('scan-imp'); try { sessionStorage.setItem('hfh:scan:imp', '1'); } catch (e) {}
      // erst die Simulation, dann die Verbesserungs-Suche (Tausch, Libero, Positionen, Memories, Potentials)
      setTimeout(() => {
        A.runSim();
        const wait = setInterval(() => {
          if (S.running) return; clearInterval(wait);
          if (!S.result) return;
          setTimeout(() => {
            A.impStart();
            // zur Liste scrollen, sobald die ersten Vorschläge da sind (die Liste wird beim Rechnen neu gezeichnet)
            let k = 0; const sc = setInterval(() => { const el = document.getElementById('imp'); if (el && (el.querySelector('.imp-row') || ++k > 240)) { clearInterval(sc); el.scrollIntoView({behavior: 'smooth', block: 'start'}); } }, 500);
            const el = document.getElementById('imp'); if (el) el.scrollIntoView({behavior: 'smooth', block: 'start'});
          }, 300);
        }, 250);
      }, 400);
    }
    return true;
  }

  function takeOwn() {
    const p = get('hfh:own:push'), o = get('hfh:own'); if (!p || !o || !Array.isArray(o.chars)) return false;
    const done = +get('hfh:own:done') || 0; if ((+p.t || 0) <= done) return false;
    const A = api(); if (!A) return false;
    const {S} = A, mine = S.profiles && S.profiles.mine; if (!mine) return false;
    if (S.prof === 'mine') A.syncRoster();
    const ids = o.chars.map(Number).filter(id => A.ch(id));
    mine.own = Object.assign({chars: [], mems: {}}, mine.own || {});
    mine.own.chars = ids.slice();
    mine.roster = mine.roster || {};
    let add = 0; for (const id of ids) if (!mine.roster[id]) { const pl = A.PL(id); A.fixRes(pl); mine.roster[id] = pl; add++; }
    if (S.prof === 'mine') S.roster = mine.roster;
    try { localStorage.setItem('hfh:own:done', JSON.stringify(+p.t)); } catch (e) {}
    A.save(); A.renderAll();
    A.toast(de() ? `${ids.length} eigene Karten übernommen` : `${ids.length} own cards taken over`, de() ? 'Profil „Mein Account“' : 'Profile "My account"');
    return true;
  }

  function check() { try { takeOwn(); } catch (e) { console.warn('scantake own', e); } try { takeTeam(); } catch (e) { console.warn('scantake team', e); } }
  addEventListener('storage', e => { if (e.key === 'hfh:scan:handoff' || e.key === 'hfh:own:push') setTimeout(check, 50); });
  addEventListener('focus', check);
  // nach dem Start der Seite (Profil geladen)
  let n = 0; const t = setInterval(() => { if (api() || ++n > 60) { clearInterval(t); check(); } }, 250);
})();
