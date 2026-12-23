// Team-Scanner -> CC-Simulator (13.12.2026). Eigenständiges Zusatzskript wie teamshot.js.
// 1) "hfh:scan:handoff" (von ../scan/): das erkannte Team wird ein neuer Team-Tab im offenen Profil; Karten aus dem Kader des
//    Profils behalten ihre Einstellungen (Stufen, Memory, Potentials), alle anderen kommen mit den Standardwerten (Level 80).
//    Danach auf Wunsch Simulation + "Verbesserungen finden".
// 2) "hfh:own" + "hfh:own:push" (Seite Meine Karten): die Karten zählen im Profil "Mein Account" als deine (own.chars),
//    fehlende kommen mit Standardwerten in den Kader, damit Team Coach und Verbesserungs-Suche sie einsetzen können.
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
    const h = get('hfh:scan:handoff'); if (!h || !(+h.v >= 1) || !h.team) return false;
    if (Date.now() - (+h.t || 0) > 15 * 60 * 1000) { del('hfh:scan:handoff'); return false; }   // alt: nicht mehr anwenden
    const A = api(); if (!A) return false;
    del('hfh:scan:handoff');
    // Mehrere Teams auf einmal („Zwei Karten vergleichen“, me/vergleich.js): nur ganz oder gar nicht. Ohne Platz bliebe eins weg oder ein eigenes Team würde ersetzt
    const all = [h].concat((h.more || []).filter(m => m && m.team)), free = A.TEAM_MAX - A.S.teams.length;
    if (all.length > 1 && free < all.length) {
      A.toast(de() ? 'Zu wenig freie Team-Reiter' : 'Not enough free team tabs', de() ? `Zum Vergleichen braucht es ${all.length}, frei ${free === 1 ? 'ist 1' : 'sind ' + Math.max(0, free)}. Lösch einen Reiter und tippe noch einmal auf „Beide testen“.`
        : `Comparing needs ${all.length}, ${Math.max(0, free)} ${free === 1 ? 'is' : 'are'} free. Delete a tab and press “Test both” again.`);
      return false;
    }
    const {S} = A, vals = h.vals || {}, mk = id => {
      id = +id; if (!id || !A.ch(id)) return null;
      const r = S.roster && S.roster[id], v = vals[id];
      const pl = r ? A.clone(r) : A.PL(id); delete pl.fresh;
      if (v) applyVals(A, pl, v);
      A.fixRes(pl); return pl;
    };
    const build = t => {
      const T = A.emptyTeam();
      for (let p = 1; p <= 6; p++) T.slots[p] = mk(t.slots && t.slots[p]);
      T.libero = mk(t.libero);
      (t.bench || []).slice(0, 6).forEach((id, i) => { T.bench[i] = mk(id); });
      if (Array.isArray(t.subs)) T.subs = t.subs.filter(x => x && +x.in && +x.out).map(x => ({afterRally: Math.max(1, +x.r || 1), out: +x.out, in: +x.in}));   // Wechsel (me/app.js toCC)
      if (t.coach) T.coach = Object.assign({}, T.coach, {id: +t.coach});
      A.migrateTeam(T); A.fixMems(T); return T;
    };
    const T = build(h.team);
    A.save();
    let i = S.teams.length;
    if (i >= A.TEAM_MAX) { i = S.cur; S.teams[i] = {name: h.name || 'Scan', team: T}; }   // alle Tabs voll: den offenen ersetzen
    else S.teams.push({name: h.name || 'Scan', team: T});
    const more = all.slice(1);   // weitere Teams derselben Übergabe: eigene Reiter dahinter
    more.forEach(m => S.teams.push({name: m.name || 'Scan', team: build(m.team)}));
    if (i === S.cur) { S.team = T; S.teamName = h.name || 'Scan'; A.save(); A.renderAll(); } else A.switchTeam(i);
    if (more.length) A.toast(de() ? 'Teams übernommen' : 'Teams added', [h.name].concat(more.map(m => m.name)).filter(Boolean).join(' · '));
    else A.toast(de() ? 'Team aus dem Scanner übernommen' : 'Team taken from the scanner', h.name || '');
    setTimeout(() => estNote(+h.est || 0), 300);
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
            A.impStart(); estNote(+h.est || 0);
            // zur Liste scrollen, sobald die ersten Vorschläge da sind (die Liste wird beim Rechnen neu gezeichnet)
            let k = 0; const sc = setInterval(() => { const el = document.getElementById('imp'); if (el && (el.querySelector('.imp-row') || ++k > 240)) { clearInterval(sc); el.scrollIntoView({behavior: 'smooth', block: 'start'}); } }, 500);
            const el = document.getElementById('imp'); if (el) el.scrollIntoView({behavior: 'smooth', block: 'start'});
          }, 300);
        }, 250);
      }, 400);
    }
    return true;
  }

  // Werte aus dem Scanner auf einen Spieler legen: Level, R (über die Skill-Stufen), Memory, Potentials
  function applyVals(A, pl, v) {
    const c = A.ch(pl.id);
    if (v.lv) pl.lv = Math.max(1, Math.min(80, +v.lv));
    if (v.sk && c && HFH.skillMaxOf) {   // genaue Skill-Stufen aus dem Screenshot (Texterkennung)
      const mx = HFH.skillMaxOf(c), sk = {};
      ['S1', 'S2', 'S3', 'S4'].forEach(k => { sk[k] = c.skills && c.skills[k] ? Math.max(1, Math.min(mx[k] || 1, +v.sk[k] || 1)) : 0; });
      pl.skill = sk;
    } else if (v.R != null && c && HFH.resRule && HFH.skillMaxOf) {
      const need = HFH.resRule(c.rarity).need || [], mx = HFH.skillMaxOf(c), R = Math.max(0, Math.min(need.length, +v.R));
      const has = k => c.skills && c.skills[k];
      const sk = {}; ['S1', 'S2', 'S3', 'S4'].forEach(k => { sk[k] = has(k) ? Math.min(1, mx[k]) : 0; });
      const target = R >= need.length ? Infinity : R ? need[R - 1] : 0, order = ['S1', 'S2', 'S4', 'S3'];
      let sum = () => HFH.skillSum(c, sk), guard = 0;
      while (sum() < target && guard++ < 40) { let moved = false; for (const k of order) { if (sum() >= target) break; if (has(k) && sk[k] < mx[k]) { sk[k]++; moved = true; } } if (!moved) break; }
      pl.skill = sk;
    }
    if (v.mem !== undefined) pl.memory = v.mem ? {id: +v.mem, lv: Math.max(1, Math.min(5, +v.mlv || 5))} : null;
    if (v.pot === 'none') pl.pot = null;
    else if (v.pot === 'guide' || v.pot === 'half') {
      try {
        const gp = A.guidePresets && A.guidePresets(pl.id)[0];
        if (gp) {
          if (v.pot === 'guide') pl.pot = JSON.parse(JSON.stringify(gp.pot));
          else {
            const rolls = {}; Object.entries(gp.raw.rolls || {}).forEach(([k, n]) => { rolls[k] = Math.round(n * 0.4); });
            const r = A.potCalc(A.potSlotsFromPreset(Object.assign({}, gp.raw, {lvl: 6, rolls})));
            pl.pot = {set4: r.set4, set2: r.set2, buff: r.buff};
          }
        }
      } catch (e) { console.warn('scantake pot', e); }
    }
  }
  // Hinweis über "Verbesserungen finden", solange Werte fehlen
  function estNote(n) {
    document.querySelectorAll('.scan-est').forEach(x => x.remove());
    const el = document.getElementById('imp'); if (!el || !el.parentNode) return;
    const d = document.createElement('div'); d.className = 'scan-est';
    d.style.cssText = 'margin:8px 0 10px;padding:10px 12px;border-radius:10px;font-size:14px;line-height:1.4;' + (n ? 'background:rgba(243,179,61,.12);border:1px solid rgba(243,179,61,.45);color:#f6d38f' : 'background:rgba(70,224,220,.10);border:1px solid rgba(70,224,220,.4);color:#bdf3f1');
    d.innerHTML = n
      ? (de() ? `<b>Schätzung mit Standardwerten:</b> Für ${n} Spieler aus dem Scan fehlen Angaben (gerechnet mit Level 80, R6, ohne Memory, ohne Potentials). Vorschläge zu Memories und Potentials fallen dadurch zu groß aus, nimm die Prozente nur als grobe Richtung.`
        : `<b>Estimate with standard values:</b> ${n} scanned player${n === 1 ? ' has' : 's have'} no values (counted as level 80, R6, no memory, no potentials). Suggestions about memories and potentials come out too big; take the percentages as a rough direction only.`)
      : (de() ? '<b>Team aus dem Scanner:</b> alle Spieler mit deinen Werten.' : '<b>Team from the scanner:</b> all players with your values.');
    el.parentNode.insertBefore(d, el);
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
