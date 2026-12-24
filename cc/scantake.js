// Team-Scanner -> CC-Simulator (13.12.2026). Eigenständiges Zusatzskript wie teamshot.js.
// 1) "hfh:scan:handoff" (von ../scan/): das erkannte Team wird ein neuer Team-Tab im offenen Profil; Karten aus dem Kader des
//    Profils behalten ihre Einstellungen (Stufen, Memory, Potentials), alle anderen kommen mit den Standardwerten (Level 80).
//    Danach auf Wunsch Simulation + "Verbesserungen finden". Teams von ../me/ (src "me") bringen ihre gemessene Ausrüstung mit, siehe takeHub.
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

  // Neue Reiter ins offene Profil. Feste Reiter („Beste Teams“, „Bestes JP-Team“) zählen auch im Simulator nicht mit. Reicht der Platz nicht,
  // kommen die leeren Reiter dran. Ein fertiges Team wird nie überschrieben, dann bleibt alles, wie es war
  function place(A, list) {
    const {S} = A, free = () => A.TEAM_MAX - A.normalTeams(), leer = t => !A.isFixedTab(t) && !A.teamMembers(t.team).length, idle = t => t.hub && t.hub === print(t), same = (t, n) => idle(t) && t.hub === n.hub;
    A.save();
    // Reiter aus dem Hub, an denen niemand etwas geändert hat: gleiche werden wieder benutzt, alte machen Platz, wenn es eng wird. Ein umgebauter ist ein eigener
    S.teams.forEach(t => { if (t.hub && !idle(t)) delete t.hub; });
    const add = list.filter(n => !S.teams.some(t => same(t, n))), old = t => idle(t) && !list.some(n => same(t, n)), have = free() + S.teams.filter(t => old(t) || leer(t)).length;
    if (add.length > have) {
      A.toast(de() ? 'Zu wenig freie Team-Reiter' : 'Not enough free team tabs', de() ? `Gebraucht: ${add.length}, frei: ${Math.max(0, have)}. Lösch einen Reiter und tippe dann noch einmal auf den Knopf.`
        : `Needed: ${add.length}, free: ${Math.max(0, have)}. Delete a tab, then press the button again.`);
      return null;
    }
    while (add.length > free() && S.teams.some(old)) A.deleteTeam(S.teams.findIndex(old));
    add.forEach(n => { if (free() > 0) { S.teams.push(n); return; } const i = S.teams.findIndex(leer); S.teams[i] = n; if (i === S.cur) { S.team = n.team; S.teamName = n.name; } });
    return list.map(n => S.teams.findIndex(t => t === n || same(t, n)));
  }
  const go = (A, i) => { if (i === A.S.cur) { A.oppForTab(); A.save(); A.renderAll(); } else A.switchTeam(i); };

  // Erst die Simulation, dann die Verbesserungs-Suche (Tausch, Libero, Positionen, Memories, Potentials).
  // turn zählt die Übergaben: Kommt inzwischen ein anderes Team, rechnet und scrollt für dieses hier nichts mehr. hands: zuletzt selbst gescrollt, geklickt oder getippt
  let turn = 0, hands = 0;
  ['wheel', 'touchmove', 'pointerdown', 'keydown'].forEach(e => addEventListener(e, () => { hands = Date.now(); }, {capture: true, passive: true}));
  function simAndImprove(A, note) {
    document.body.classList.add('scan-imp'); try { sessionStorage.setItem('hfh:scan:imp', '1'); } catch (e) {}
    const me = turn, since = Date.now(), imp = () => document.getElementById('imp'), show = () => { if (imp() && hands < since) imp().scrollIntoView({behavior: 'smooth', block: 'start'}); };
    setTimeout(() => {
      if (me !== turn) return;
      A.runSim();
      const wait = setInterval(() => {
        if (me === turn && A.S.running) return; clearInterval(wait);
        if (me !== turn || !A.S.result) return;
        setTimeout(() => {
          if (me !== turn) return;
          A.impStart(); note(); show();
          // noch einmal, wenn die Vorschläge da sind (die Liste wird beim Rechnen neu gezeichnet). Wer die Suche abbricht, bleibt, wo er ist
          const sc = setInterval(() => { if (me === turn && document.getElementById('impStop')) return; clearInterval(sc); if (me === turn && imp() && imp().querySelector('.imp-row')) show(); }, 500);
        }, 300);
      }, 250);
    }, 400);
  }

  let waits = 0, hid = false, againT = 0;
  const again = ms => { clearTimeout(againT); againT = setTimeout(check, ms); return false; };
  function takeTeam() {
    const h = get('hfh:scan:handoff'); if (!h || !(+h.v >= 1) || !h.team) return false;
    if (Date.now() - (+h.t || 0) > 15 * 60 * 1000) { del('hfh:scan:handoff'); return false; }   // alt: nicht mehr anwenden
    const A = api(); if (!A) return false;
    // Die Hülle zeigt diesen Rahmen erst kurz nach der Übergabe und stellt ihn dabei nach oben. Vorher ginge jedes Scrollen zum Ergebnis ins Leere
    if (!document.documentElement.getClientRects().length) { hid = true; return again(150); }
    if (hid) { hid = false; return again(250); }
    // Erst zu Ende rechnen lassen, was läuft (Simulation, Team Coach). Die Verbesserungs-Suche fürs vorige Team bricht settled() ab
    if (!A.settled()) { if (++waits === 6 && !A.switchLock()) A.toast(de() ? 'Das Team kommt gleich' : 'The team is on its way', de() ? 'Erst wird die laufende Berechnung fertig.' : 'The running calculation finishes first.'); return again(500); }
    waits = 0; turn++; del('hfh:scan:handoff'); if (HFH.duell) HFH.duell([]);   // der Kasten vom letzten Vergleich gehört nicht zu diesem Team
    if (HFH.soonOff) HFH.soonOff();   // „Bald in Global“ läge sonst über dem Team, und nichts würde gespeichert
    if (h.src === 'me') return takeHub(A, h);
    const {S} = A, vals = h.vals || {}, mk = id => {
      id = +id; if (!id || !A.ch(id)) return null;
      const r = S.roster && S.roster[id], v = vals[id];
      const pl = r ? A.clone(r) : A.PL(id); delete pl.fresh;
      if (v) applyVals(A, pl, v);
      A.fixRes(pl); return pl;
    };
    if (S.prof === 'best') A.switchProfile('mine');   // dort gibt es nur die festen Teams
    const T = plain(A, h.team, mk), at = place(A, [{name: h.name || 'Scan', team: T}]); if (!at) return false;
    go(A, at[0]);
    A.toast(de() ? 'Team aus dem Scanner übernommen' : 'Team taken from the scanner', h.name || '');
    const note = () => estNote(+h.est || 0); setTimeout(note, 300);
    if (h.run && NR.every(p => T.slots[p])) simAndImprove(A, note);
    return true;
  }
  // Nur die Aufstellung: mk(id) macht aus einer Karte einen Spieler
  function plain(A, t, mk) {
    const T = A.emptyTeam();
    NR.forEach(p => { T.slots[p] = mk(t.slots && t.slots[p]); });
    T.libero = mk(t.libero);
    (t.bench || []).slice(0, 6).forEach((id, i) => { T.bench[i] = mk(id); });
    if (Array.isArray(t.subs)) T.subs = t.subs.filter(x => x && +x.in && +x.out).map(x => ({afterRally: Math.max(1, +x.r || 1), out: +x.out, in: +x.in}));
    if (t.coach) T.coach = Object.assign({}, T.coach, {id: +t.coach});
    A.migrateTeam(T); A.fixMems(T); return T;
  }

  // ---- Teams aus „Für dich“ und „Zwei Karten vergleichen“ (me/app.js toCC, 23.12.2026) ----
  // pt = Karte, um die das Team gebaut ist, sp = Boss-Typ: dazu kennt der Simulator das gemessene Team (HFH.PTEAM, „Bestes Team je Spieler“) mit
  // Potentials, Memories, Wechseln und Coach. Ohne sie spielten alle mit Standardwerten, und hier ständen andere Zahlen als auf der Seite davor.
  // Der Reiter steht für sich (solo in cc/index.html): sonst zählten Karten, die dir fehlen, danach als deine. Ein Vergleich öffnet im Testlabor, voll
  // ausgebaut wie gemessen. Ein Team aus „Für dich“ öffnet in „Mein Account“: mit deinen Werten, Cheers und Bonds, und Vorschläge kommen aus deinem Kader
  // tab = Reiter der „Besten Teams“, opp = gegen diesen Boss, statt = {Karte, die dir fehlt: wer auf ihrem Platz spielt}, fehlt = Karten im Team, die du nicht hast
  const NR = [1, 2, 3, 4, 5, 6], SPEC = {receive: 'Receive', power: 'Power', quick: 'Quick', block: 'Block'};
  const lineup = T => NR.map(p => (T.slots[p] || {}).id || 0).join() + '|' + ((T.libero || {}).id || 0);
  const pots = q => q.pot && (q.pot.set4 || q.pot.set2 || Object.values(q.pot.buff || {}).some(v => +v) || (q.pot.slots || []).some(Boolean)) ? q.pot : null;
  // Fingerabdruck von Name und ganzem Team. Passt er noch zum Reiter, hat dort niemand gearbeitet
  const flat = v => Array.isArray(v) ? '[' + v.map(flat) + ']' : v && typeof v === 'object' ? '{' + Object.keys(v).filter(k => v[k] != null && k !== 'uid' && k !== 'fresh').sort().map(k => k + ':' + flat(v[k])) + '}' : JSON.stringify(v);
  const print = t => { const s = t.name + flat(t.team); let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a, 33) ^ c; b = Math.imul(b, 31) + c | 0; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
  function takeHub(A, h) {
    const {S} = A, reg = h.reg === 'jp' ? 'jp' : 'gl', all = [h].concat(h.more || []).filter(t => t && t.team), duel = !!h.duel, prof = duel ? 'lab' : 'mine';
    A.setMode('cc'); A.switchProfile(prof); if (A.VER().v !== reg) A.setVer(reg, A.VER().us);
    // Ein Vergleich braucht für beide denselben Boss: in Global den dieser Woche, in JP (Reihenfolge nicht bekannt) den, gegen den die erste Karte am besten ist
    const spec = !duel ? (SPEC[h.opp] ? h.opp : '') : reg === 'gl' ? A.ccWeekBoss().spec : h.sp, mine = S.profiles.mine.roster || {};
    // Eigene Werte gehen vor. Noch keine eingetragen (Level 80, alle Skills voll, keine Memory, keine Potentials, so legt „Meine Karten“ sie an): gemessene Ausrüstung
    const bare = r => { const d = A.PL(r.id).skill || {}; return !r.memory && !pots(r) && (+r.lv || 80) === 80 && ['S1', 'S2', 'S3', 'S4'].every(k => (+(r.skill || {})[k] || 0) === (+d[k] || 0)); };
    const own = q => { const r = q && !duel && mine[q.id]; if (!r || bare(r)) return q; const pl = A.clone(r); delete pl.fresh; A.fixRes(pl); return pl; };
    // Wer für eine fehlende Karte einspringt, bringt Potentials und Memory aus seinem eigenen gemessenen Team mit. Hat er keins, gelten die Potentials aus dem Guide und die
    // Memory der fehlenden Karte, wenn sie zu seiner Position passt. So ist der Verlust auf der Seite davor gemessen (tools/me/ersatz.cjs). neu = 0: Der Platz auf der Bank bleibt leer
    const leute = T => [...Object.values(T.slots), T.libero, ...(T.bench || [])].filter(Boolean), einsetzen = (T, statt, sp) => Object.entries(statt || {}).forEach(([weg, neu]) => {
      weg = +weg; neu = +neu; const alt = leute(T).find(x => x.id === weg), c = neu ? A.ch(neu) : null; if (!alt || neu && !c) return;
      const Q = c && A.ptTeam(reg, neu, sp), gp = c && A.guidePresets(neu)[0], M = alt.memory && A.D().memById[alt.memory.id];
      const p = c && (Q && leute(Q).find(x => x.id === neu) || Object.assign(A.PL(neu), gp ? {pot: A.clone(gp.pot)} : {}, M && M.pos === c.pos ? {memory: A.clone(alt.memory)} : {})), da = x => x && x.id === weg ? p && A.clone(p) : x;
      NR.forEach(k => { T.slots[k] = da(T.slots[k]); }); T.libero = da(T.libero); T.bench = (T.bench || []).map(da);
      T.subs = (T.subs || []).filter(u => neu || +u.out !== weg && +u.in !== weg); T.subs.forEach(u => { if (+u.out === weg) u.out = neu; if (+u.in === weg) u.in = neu; });
      if (+T.blockLead === weg) T.blockLead = c && c.pos === 'MB' ? neu : null; if (+T.finisher === weg) { delete T.finisher; delete T.finishPoint; }   // Punktmacher ist er wegen seiner eigenen R4
    });
    const build = t => {
      // tab = eins der „Besten Teams“ dieser Seite, das die Tierliste (und damit PTEAM) noch nicht kennt
      let T = !duel && t.tab && A.fixedTeam ? A.fixedTeam(t.tab) : A.ptTeam(t.from === 'jp' ? 'jp' : reg, +t.pt, spec || t.sp); if (T && t.tab) einsetzen(T, t.statt, spec || t.sp); const seen = plain(A, t.team, id => A.ch(+id) ? A.PL(+id) : null);
      if (!T || (!duel && lineup(T) !== lineup(seen))) T = seen;   // andere Aufstellung als auf der Seite davor: dann gilt die Seite
      NR.forEach(p => { T.slots[p] = own(T.slots[p]); }); T.libero = own(T.libero); T.bench = (T.bench || []).map(own);
      if (T.coach) delete T.coach.uid;   // ohne uid gehört der Coach nur zu diesem Team
      A.migrateTeam(T); A.fixMems(T); return T;
    };
    const vs = spec ? ' · ' + SPEC[spec] : '', tab = t => { const n = Object.assign({name: t.name + vs, team: build(t), solo: duel ? 'full' : 1}, spec ? {opp: spec} : {}); n.hub = print(n); return n; };
    let list = all.map(tab);
    if (duel && list.length > 1 && flat(list[0].team) === flat(list[1].team)) { list = [Object.assign(list[0], {name: all.map(t => t.name).join(' + ') + vs})]; list[0].hub = print(list[0]); }   // beide Karten im selben Team
    const at = place(A, list); if (!at) return false;
    go(A, at[0]);   // der Boss steht am Reiter (opp), deiner kommt mit dem nächsten eigenen Team zurück
    A.toast(!duel ? (de() ? 'Team übernommen' : 'Team added') : list.length > 1 ? (de() ? 'Beide Teams spielen gegen denselben Boss' : 'Both teams play the same boss') : all.length > 1 ? (de() ? 'Beide spielen im selben Team' : 'Both play in the same team') : (de() ? 'Team übernommen' : 'Team added'), list.map(t => t.name).join(' · '));
    const wk = reg === 'gl' && A.ccWeekBoss(), boss = wk ? `${wk.school} (${SPEC[spec]})` : (de() ? 'gegen ' : 'against ') + SPEC[spec];
    const open = n => () => { const k = S.teams.findIndex(t => t.hub === n.hub); if (S.prof === prof && k >= 0) { A.switchTeam(k); document.getElementById('court').scrollIntoView({behavior: 'smooth', block: 'start'}); } };
    if (duel && list.length > 1) HFH.duell(list.map((t, i) => ({name: t.name.slice(0, -vs.length), team: S.teams[at[i]].team, open: open(t)})), {boss, back: h.back});
    else simAndImprove(A, () => fehltNote((h.fehlt || []).map(id => A.ch(+id)).filter(Boolean).map(c => c.name.replace(/[A-Z]{2,}/g, w => w[0] + w.slice(1).toLowerCase()))));   // in den Spieldaten steht KOSHI SUGAWARA (After-School)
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
  function hinweis(html, warnung) {
    document.querySelectorAll('.scan-est').forEach(x => x.remove()); if (!html) return;
    const el = document.getElementById('imp'); if (!el || !el.parentNode) return;
    const d = document.createElement('div'); d.className = 'scan-est';
    d.style.cssText = 'margin:8px 0 10px;padding:10px 12px;border-radius:10px;font-size:14px;line-height:1.4;' + (warnung ? 'background:rgba(243,179,61,.12);border:1px solid rgba(243,179,61,.45);color:#f6d38f' : 'background:rgba(70,224,220,.10);border:1px solid rgba(70,224,220,.4);color:#bdf3f1');
    d.innerHTML = html; el.parentNode.insertBefore(d, el);
  }
  function estNote(n) {
    hinweis(n
      ? (de() ? `<b>Schätzung mit Standardwerten:</b> Für ${n} Spieler aus dem Scan fehlen Angaben (gerechnet mit Level 80, R6, ohne Memory, ohne Potentials). Vorschläge zu Memories und Potentials fallen dadurch zu groß aus, nimm die Prozente nur als grobe Richtung.`
        : `<b>Estimate with standard values:</b> ${n} scanned player${n === 1 ? ' has' : 's have'} no values (counted as level 80, R6, no memory, no potentials). Suggestions about memories and potentials come out too big; take the percentages as a rough direction only.`)
      : (de() ? '<b>Team aus dem Scanner:</b> alle Spieler mit deinen Werten.' : '<b>Team from the scanner:</b> all players with your values.'), !!n);
  }
  // Team aus „Für dich“, zu dem dir noch Karten fehlen: Sie spielen hier voll ausgebaut mit, dein Ergebnis im Spiel liegt also darunter
  function fehltNote(N) {
    const u = de() ? ' und ' : ' and ', wer = N.length > 1 ? N.slice(0, -1).join(', ') + u + N[N.length - 1] : N[0];
    hinweis(N.length && (de() ? `<b>Dir ${N.length > 1 ? 'fehlen' : 'fehlt'} noch:</b> ${wer}. Hier ${N.length > 1 ? 'spielen sie' : 'spielt er'} voll ausgebaut mit, ohne ${N.length > 1 ? 'sie' : 'ihn'} kommst du auf weniger Punkte.`
      : `<b>You don’t have yet:</b> ${wer}. Here ${N.length > 1 ? 'they play' : 'he plays'} fully built; without ${N.length > 1 ? 'them' : 'him'} you score less.`), true);
  }

  function takeOwn() {
    const p = get('hfh:own:push'), o = get('hfh:own'); if (!p || !o || !Array.isArray(o.chars)) return false;
    const done = +get('hfh:own:done') || 0; if ((+p.t || 0) <= done) return false;
    const A = api(); if (!A) return false;
    const {S} = A, mine = S.profiles && S.profiles.mine; if (!mine) return false;
    if (S.prof === 'mine') A.syncRoster();
    const ids = o.chars.map(Number).filter(id => A.ch(id));
    mine.own = Object.assign({chars: [], mems: {}}, mine.own || {});
    // taken off on "Meine Karten": he no longer counts for the collection bonds, also when he is set up (own.off, 23.12.2026)
    mine.own.off = [...new Set([...(mine.own.off || []), ...mine.own.chars])].filter(id => !ids.includes(+id));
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
