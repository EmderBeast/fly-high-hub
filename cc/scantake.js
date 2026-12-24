// Team-Scanner -> CC-Simulator (13.12.2026). Eigenständiges Zusatzskript wie teamshot.js.
// 1) "hfh:scan:handoff" (von ../scan/, im sessionStorage: nur für den Simulator in diesem Tab): das erkannte Team wird ein neuer Team-Tab im offenen Profil; Karten aus dem Kader des
//    Profils behalten ihre Einstellungen (Stufen, Memory, Potentials), alle anderen kommen mit den Standardwerten (Level 80).
//    Danach auf Wunsch Simulation + "Verbesserungen finden". Teams von ../me/ (src "me") bringen ihre gemessene Ausrüstung mit, siehe takeHub.
// 2) "hfh:own" + "hfh:own:push" (Seite Meine Karten): die Karten zählen im Profil "Mein Account" als deine (own.chars),
//    fehlende kommen mit Standardwerten in den Kader, damit Team Coach und Verbesserungs-Suche sie einsetzen können.
// 3) "hfh:quick" (von Meine Karten und Für dich, im sessionStorage): sucht sofort ein Team aus den eigenen Karten (bestDlg in ui.js).
//    Karten, die der Hub kennt und "Mein Account" noch nicht, kommen dort dazu
// Braucht in cc/index.html die Zeile HFH.ccApi = () => ({...}) nach HFH.ccState (bei Hub-Updates aus hfh-sim-repo erhalten).
(function () {
  'use strict';
  const get = (k, st = localStorage) => { try { const v = st.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } };
  // aus dem localStorage nur, was ein Tab von vor dem 24.12.2026 dorthin gelegt hat
  const TEAM = 'hfh:scan:handoff', team = () => { try { return get(TEAM, sessionStorage) || get(TEAM); } catch (e) { return null; } }, weg = () => { try { sessionStorage.removeItem(TEAM); localStorage.removeItem(TEAM); } catch (e) {} };
  const api = () => { try { return window.HFH && HFH.ccApi ? HFH.ccApi() : null; } catch (e) { return null; } };
  const de = () => (window.HFH && HFH.LANG ? HFH.LANG : document.documentElement.lang || 'de').slice(0, 2) === 'de';

  // "Verbesserungen finden" steht im CC-Sim nur im erweiterten Modus; nach einem Scan auch im einfachen Modus zeigen
  const css = document.createElement('style'); css.textContent = 'body.scan-imp .adv-only:has(> #imp){display:block!important}'; document.head.appendChild(css);
  try { if (sessionStorage.getItem('hfh:scan:imp')) document.body.classList.add('scan-imp'); } catch (e) {}

  // Neue Reiter ins offene Profil. Feste Reiter („Beste Teams“, „Bestes JP-Team“) zählen auch im Simulator nicht mit. Reicht der Platz nicht,
  // kommen die leeren Reiter dran. Ein fertiges Team wird nie überschrieben, dann bleibt alles, wie es war
  // Reiter aus dem Hub, an denen niemand etwas geändert hat: gleiche werden wieder benutzt, alte machen Platz, wenn es eng wird. Ein umgebauter ist ein eigener,
  // und eins, das jemand aus den eigenen Karten gesucht hat (kept), räumt niemand weg
  function room(A, list) {
    const {S} = A, free = () => A.TEAM_MAX - A.normalTeams(), leer = t => !A.isFixedTab(t) && !A.teamMembers(t.team).length, idle = t => t.hub && t.hub === print(t), same = (t, n) => idle(t) && t.hub === n.hub;
    const add = list.filter(n => !S.teams.some(t => same(t, n))), old = t => idle(t) && !t.kept && !list.some(n => same(t, n));
    return {free, leer, idle, same, old, add, have: free() + S.teams.filter(t => old(t) || leer(t)).length};
  }
  function place(A, list) {
    const {S} = A; A.save();
    const {free, leer, idle, same, old, add, have} = room(A, list); S.teams.forEach(t => { if (t.hub && !idle(t)) delete t.hub; });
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
  // Ein Team, das die Seite selbst gefunden hat (schnelle Suche in ui.js), als Reiter öffnen, immer in „Mein Account“ und in der Region der Suche: mk() macht den
  // Reiter, wenn dort alles steht. false: kein Platz, dann steht dazu schon ein Hinweis da. hubFree sagt es vorher (in einem anderen Profil weiß es das noch nicht)
  if (window.HFH) {
    HFH.hubFree = n => { const A = api(); if (!A || A.S.prof !== 'mine') return true; const r = room(A, [Object.assign({hub: print(n)}, n)]); return r.add.length <= r.have; };
    HFH.hubTab = (mk, reg) => { const A = api(); if (!A) return false; toMine(A, reg); const n = mk(); n.hub = print(n); const at = place(A, [n]); if (!at) return false; go(A, at[0]); return true; };
  }
  // Die stärksten gemessenen Teams, die mit diesen Karten gehen, auch mit Ersatz (dieselben wie auf „Für dich“, me/sparen.js): Von ihnen aus sucht die schnelle Suche weiter.
  // Ihre Dateien laden erst dafür. Kommen sie nicht oder nicht bald, sucht sie ohne
  const skript = src => new Promise((ja, nein) => { const s = document.createElement('script'); s.src = src; s.onload = ja; s.onerror = nein; document.head.appendChild(s); });
  let daten = null;
  if (window.HFH) HFH.hubStarts = (reg, spec, ids) => {
    daten = daten || Promise.all(['../me/data.js?v=8', '../me/sparen.js?v=8'].map(skript)).catch(e => { daten = null; throw e; });
    const O = new Set(ids), da = daten.then(() => ids.length ? HFHSave.strongest(HFHME, reg, id => O.has(id)).liste('cc', spec[0], 3).filter(r => r.tak).map(r => bauer(api(), reg, spec, false, q => q)(HFHSave.uebergabe(r, ''))) : []);
    return Promise.race([da, new Promise(ja => setTimeout(ja, 6000, []))]).catch(e => { console.warn('scantake starts', e); return []; });
  };
  function toMine(A, reg) { if (HFH.soonOff) HFH.soonOff(); A.setMode('cc'); A.switchProfile('mine'); if (/^(gl|jp)$/.test(reg) && A.VER().v !== reg) A.setVer(reg, A.VER().us); }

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

  let waits = 0, hid = false, againT = 0, noPt = 0, told = 0;
  const again = ms => { clearTimeout(againT); againT = setTimeout(check, ms); return false; };
  function takeTeam() {
    const h = team(); if (!h || !(+h.v >= 1) || !h.team) return false;
    if (Date.now() - (+h.t || 0) > 15 * 60 * 1000) { weg(); return false; }   // alt: nicht mehr anwenden
    const A = api(); if (!A) return false;
    // Die Hülle zeigt diesen Rahmen erst kurz nach der Übergabe und stellt ihn dabei nach oben. Vorher ginge jedes Scrollen zum Ergebnis ins Leere
    if (!document.documentElement.getClientRects().length) { hid = true; return again(150); }
    if (hid) { hid = false; return again(250); }
    // Erst zu Ende rechnen lassen, was läuft (Simulation, Team Coach). Die Verbesserungs-Suche fürs vorige Team bricht settled() ab
    if (!A.settled()) { if (++waits === 6 && !A.switchLock()) A.toast(de() ? 'Das Team kommt gleich' : 'The team is on its way', de() ? 'Erst wird die laufende Berechnung fertig.' : 'The running calculation finishes first.'); return again(500); }
    // Die gemessenen Teams (A.ptTeam) liegen in einem Teil der Seite, der erst bei Bedarf lädt (tools/cc-schlank.py). Kommt er nicht, zählt die Aufstellung allein
    if (h.src === 'me' && noPt !== h.t && HFH.need && !HFH.need(/^[a-z]+_\d+$/.test(h.q || '') ? ['X_TIER', 'SOON_X'] : ['X_TIER'], () => again(0), null, 'still', () => { noPt = h.t; again(0); })) {
      if (told !== h.t) { told = h.t; setTimeout(() => { if ((team() || {}).t === h.t) A.toast(de() ? 'Das Team kommt gleich' : 'The team is on its way', de() ? 'Seine Ausrüstung lädt noch.' : 'Its gear is still loading.'); }, 700); }
      return false;
    }
    waits = 0; turn++; weg(); if (HFH.duell) HFH.duell([]);   // der Kasten vom letzten Vergleich gehört nicht zu diesem Team
    if (HFH.soonOff) HFH.soonOff();   // „Bald in Global“ (oder „Lädt …“ dafür) läge sonst über dem Team, und nichts würde gespeichert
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
  // opp = gegen diesen Boss, fehlt = Karten im Team, die du nicht hast. Die Teams mit Ersatz (24.12.2026) bringen dazu q, statt und tak mit: woher das Team kommt, {Karte, die dir
  // fehlt: wer auf ihrem Platz spielt} und wie es spielt
  const NR = [1, 2, 3, 4, 5, 6], SPEC = {receive: 'Receive', power: 'Power', quick: 'Quick', block: 'Block'};
  const lineup = T => NR.map(p => (T.slots[p] || {}).id || 0).join() + '|' + ((T.libero || {}).id || 0);
  // Fingerabdruck von Name und ganzem Team. Passt er noch zum Reiter, hat dort niemand gearbeitet
  const flat = v => Array.isArray(v) ? '[' + v.map(flat) + ']' : v && typeof v === 'object' ? '{' + Object.keys(v).filter(k => v[k] != null && k !== 'uid' && k !== 'fresh').sort().map(k => k + ':' + flat(v[k])) + '}' : JSON.stringify(v);
  const print = t => { const s = t.name + flat(t.team); let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a, 33) ^ c; b = Math.imul(b, 31) + c | 0; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
  // Macht aus einer Übergabe (uebergabe in me/sparen.js) das Team mit seiner gemessenen Ausrüstung. own(Spieler) = wie er wirklich spielt, wenn du an ihm schon etwas eingestellt hast
  function bauer(A, reg, spec, duel, own) {
    const leute = T => [...Object.values(T.slots), T.libero, ...(T.bench || [])].filter(Boolean);
    // Voll ausgebaut wie gemessen. aus (Karte: [Memory, Potentials oder 0 = Guide]) = das Team hat für sie eine eigene Ausrüstung. Sonst wie in den „Besten Teams“, zuerst gegen
    // denselben Boss, dann wie in ihrem eigenen Bestteam. Steht sie nirgends: Potentials aus dem Guide und die Memory der Karte (alt), für die sie einspringt, wenn die zu ihrer Position passt
    const tabs = sp => [sp, ...Object.keys(SPEC).filter(o => o !== sp)].map(o => A.fixedTeam && A.fixedTeam(`b_${reg === 'jp' ? 'jp' : 'g'}_${o[0]}`));
    const voll = (id, sp, alt, aus) => { const c = A.ch(id), g = c && A.guidePresets(id)[0], M = alt && alt.memory && A.D().memById[alt.memory.id], G = aus && aus[id]; if (!c) return null;
      if (G) return Object.assign(A.PL(id), G[1] ? {pot: {set4: G[1][0], set2: G[1][1], buff: G[1][2]}} : g ? {pot: A.clone(g.pot)} : {}, G[0] ? {memory: {id: G[0], lv: 5}} : {});
      for (const T of [...tabs(sp), A.ptTeam(reg, id, sp)]) { const q = T && leute(T).find(x => x.id === id); if (q) return q; }
      return Object.assign(A.PL(id), g ? {pot: A.clone(g.pot)} : {}, M && M.pos === c.pos ? {memory: A.clone(alt.memory)} : {}); };
    // Das gemessene Team: „b_g_r“ = Reiter der „Besten Teams“, „receive_21“ = „Bald in Global“ (lädt nur dafür, siehe takeTeam). Wer fehlt, wird auf seinem Platz ersetzt, 0 = der Platz bleibt leer
    const gemessen = (q, statt, sp) => { const F = q && ((A.fixedTeam && A.fixedTeam(q)) || (HFH.SOON_FIT && HFH.SOON_FIT[q] && A.clone(HFH.SOON_FIT[q].t))); if (!F) return null;
      Object.entries(statt || {}).forEach(([weg, da]) => { const alt = leute(F).find(x => x.id === +weg), p = alt && +da ? voll(+da, sp, alt) : null, neu = x => x && x.id === +weg ? p && A.clone(p) : x;
        NR.forEach(k => { F.slots[k] = neu(F.slots[k]); }); F.libero = neu(F.libero); F.bench = (F.bench || []).map(neu); });
      return F; };
    // Wie das Team spielt: Libero für wen, wer eröffnet, danach angreift, den Block führt und den letzten Punkt macht, Aufschlag-Trick, Coach (me/sparen.js, steht).
    // Den Coach bringt das gemessene Team mit. Hat es keinen, zählt der aus den „Besten Teams“ gegen denselben Boss, mit dem Boost seines eigenen
    const taktik = (T, x, sp) => { const K = [T, tabs(sp)[0]].map(t => t && t.coach).find(k => k && k.level) || {};
      Object.assign(T, {opening: x.op || [], attackRest: x.ar || null, blockLead: x.bl || null, concedeFirst: !!x.cd, priority: x.pr || [], attackPolicy: x.ap || 'smart', setterSlot: x.ss || 'auto', coach: Object.assign(A.clone(K), {id: x.co || null, target: x.ct || 'random'}, x.cp ? {pas: x.cp} : {})}, x.lf ? {liberoFor: x.lf} : {});
      delete T.finisher; delete T.finishPoint; if (x.fi) Object.assign(T, {finisher: x.fi, finishPoint: x.fp}); };
    return t => {
      const sp = spec || t.sp, x = t.tak, fuer = new Map(Object.entries(t.statt || {}).map(([weg, da]) => [+da, +weg])), alt = id => fuer.has(id) ? voll(fuer.get(id), sp, null, t.aus) : null;
      const seen = plain(A, t.team, id => !A.ch(+id) ? null : x ? voll(+id, sp, alt(+id), t.aus) : A.PL(+id));
      let T = x ? gemessen(t.q, t.statt, sp) : A.ptTeam(t.from === 'jp' ? 'jp' : reg, +t.pt, sp);
      if (!T || (!duel && lineup(T) !== lineup(seen))) T = seen; else if (x) T.subs = seen.subs;   // andere Aufstellung als auf der Seite davor: dann gilt die Seite
      if (x) taktik(T, x, sp);
      NR.forEach(p => { T.slots[p] = own(T.slots[p]); }); T.libero = own(T.libero); T.bench = (T.bench || []).map(own);
      if (T.coach) delete T.coach.uid;   // ohne uid gehört der Coach nur zu diesem Team
      A.migrateTeam(T); A.fixMems(T); return T;
    };
  }
  function takeHub(A, h) {
    const {S} = A, reg = h.reg === 'jp' ? 'jp' : 'gl', all = [h].concat(h.more || []).filter(t => t && t.team), duel = !!h.duel, prof = duel ? 'lab' : 'mine';
    A.setMode('cc'); A.switchProfile(prof); if (A.VER().v !== reg) A.setVer(reg, A.VER().us);
    // Ein Vergleich braucht für beide denselben Boss: in Global den dieser Woche, in JP (Reihenfolge nicht bekannt) den, gegen den die erste Karte am besten ist
    const spec = !duel ? (SPEC[h.opp] ? h.opp : '') : reg === 'gl' ? A.ccWeekBoss().spec : h.sp, mine = S.profiles.mine.roster || {};
    // Eigene Werte gehen vor. Noch keine eingetragen (so legt „Meine Karten“ sie an): gemessene Ausrüstung
    let std = 0;   // Karten ohne eigene Werte
    const own = q => { const r = q && !duel && mine[q.id]; if (!r || A.cardBare(r)) { if (q) std++; return q; } const pl = A.clone(r); delete pl.fresh; A.fixRes(pl); return pl; };
    const build = bauer(A, reg, spec, duel, own);
    const vs = spec ? ' · ' + SPEC[spec] : '', tab = t => { const n = Object.assign({name: t.name + vs, team: build(t), solo: duel ? 'full' : 1}, spec ? {opp: spec} : {}); n.hub = print(n); return n; };
    let list = all.map(tab);
    if (duel && list.length > 1 && flat(list[0].team) === flat(list[1].team)) { list = [Object.assign(list[0], {name: all.map(t => t.name).join(' + ') + vs})]; list[0].hub = print(list[0]); }   // beide Karten im selben Team
    const at = place(A, list); if (!at) return false;
    go(A, at[0]);   // der Boss steht am Reiter (opp), deiner kommt mit dem nächsten eigenen Team zurück
    A.toast(!duel ? (de() ? 'Team übernommen' : 'Team added') : list.length > 1 ? (de() ? 'Beide Teams spielen gegen denselben Boss' : 'Both teams play the same boss') : all.length > 1 ? (de() ? 'Beide spielen im selben Team' : 'Both play in the same team') : (de() ? 'Team übernommen' : 'Team added'), HFH.PTEAM || !std ? list.map(t => t.name).join(' · ')
      : de() ? 'Die gemessene Ausrüstung lud nicht. Karten ohne eigene Werte zählen hier mit Standardwerten.' : 'The measured gear did not load. Cards without your own values play with standard values here.');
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

  // Karten ohne Eintrag kommen mit Standardwerten in den Kader von „Mein Account“
  function inRoster(A, ids) {
    const {S} = A, mine = S.profiles.mine; mine.roster = mine.roster || {};
    for (const id of ids) if (!mine.roster[id]) { const pl = A.PL(id); A.fixRes(pl); mine.roster[id] = pl; }
    if (S.prof === 'mine') S.roster = mine.roster;
  }
  // Karten dazunehmen, ohne eine zu verlieren, die nur der Simulator kennt (Konto-Import, dort markiert). Weg fällt nur, was jemand im Hub selbst abgewählt hat.
  // Wieder eingetragen heißt auch: zählt wieder für die Sammlungs-Bonds (own.off). Rückgabe: wie viele neu sind und ob sich überhaupt etwas ändert
  function addOwn(A, ids, off) {
    const list = l => [...new Set((Array.isArray(l) ? l : []).map(Number))].filter(id => A.ch(id)), {S} = A, mine = S.profiles.mine, da = list(ids), weg = new Set(list(off).filter(id => !da.includes(id)));
    if (S.prof === 'mine') { A.syncRoster(); A.aiOwn(); }   // aiOwn legt die Liste beim ersten Mal an: aus dem Kader und den eigenen Teams
    const own = mine.own = Object.assign({mems: {}}, mine.own || {}, {chars: list((mine.own || {}).chars || Object.keys(mine.roster || {}))}), neu = da.filter(id => !own.chars.includes(id)), raus = own.chars.filter(id => weg.has(id));
    own.off = [...new Set([...list(own.off), ...raus, ...Object.keys(mine.roster || {}).map(Number).filter(id => weg.has(id))])].filter(id => !da.includes(id));
    own.chars = own.chars.filter(id => !weg.has(id)).concat(neu); inRoster(A, neu); if (neu.length || raus.length) A.save(); return {neu: neu.length, anders: neu.length + raus.length};
  }
  function takeOwn() {
    const p = get('hfh:own:push'), o = get('hfh:own'); if (!p || !o || !Array.isArray(o.chars)) return false;
    const done = +get('hfh:own:done') || 0; if ((+p.t || 0) <= done) return false;
    const A = api(); if (!A) return false;
    const {S} = A, mine = S.profiles && S.profiles.mine; if (!mine) return false;
    if (HFH.soonOff) HFH.soonOff();   // solange „Bald in Global“ offen ist, wird nichts gespeichert
    if (p.add) {   // im Vorbeigehen mitgenommen (Kachel „Team verbessern“): nur dazu. Der Knopf „In den CC-Simulator übernehmen“ ersetzt die Liste
      try { localStorage.setItem('hfh:own:done', JSON.stringify(+p.t)); } catch (e) {}
      const r = addOwn(A, o.chars, o.off); if (!r.anders) return false; A.renderAll();
      if (r.neu) A.toast(de() ? `${r.neu} ${r.neu === 1 ? 'Karte' : 'Karten'} dazugenommen` : `${r.neu} ${r.neu === 1 ? 'card' : 'cards'} added`, de() ? 'Profil „Mein Account“' : 'Profile "My account"');
      return true;
    }
    if (S.prof === 'mine') A.syncRoster();
    const ids = o.chars.map(Number).filter(id => A.ch(id));
    mine.own = Object.assign({chars: [], mems: {}}, mine.own || {});
    // taken off on "Meine Karten": he no longer counts for the collection bonds, also when he is set up (own.off, 23.12.2026)
    mine.own.off = [...new Set([...(mine.own.off || []), ...mine.own.chars])].filter(id => !ids.includes(+id));
    mine.own.chars = ids.slice(); inRoster(A, ids);
    try { localStorage.setItem('hfh:own:done', JSON.stringify(+p.t)); } catch (e) {}
    A.save(); A.renderAll();
    A.toast(de() ? `${ids.length} eigene Karten übernommen` : `${ids.length} own cards taken over`, de() ? 'Profil „Mein Account“' : 'Profile "My account"');
    return true;
  }

  // Sofort ein Team aus den eigenen Karten suchen: {t, own: [Karten, die der Hub kennt], off: [im Hub abgewählt], reg: gl oder jp, ohne Angabe bleibt die Region}.
  // opp: gegen diesen Boss-Typ, ohne Angabe gegen den eingestellten. Wie bei einem Team wartet es, bis der Rahmen zu sehen ist und nichts mehr rechnet
  const QUICK = 'hfh:quick'; let asked = 0;
  function takeQuick() {
    const q = get(QUICK, sessionStorage); if (!q || asked === q.t) return false;
    if (Date.now() - (+q.t || 0) > 15 * 60 * 1000) { sessionStorage.removeItem(QUICK); return false; }
    const A = api(); if (!A) return false; if (!document.documentElement.getClientRects().length) return again(150); if (!A.settled()) return again(500);
    toMine(A, q.reg); addOwn(A, q.own, q.off);
    asked = q.t; A.setNav('lineup'); A.bestDlg({start: true, opp: q.opp});   // das Fenster lädt vielleicht noch und nimmt den Merker selbst weg: solange er da ist, warten Rundgang und Neuigkeiten
    return true;
  }

  function check() { try { takeOwn(); } catch (e) { console.warn('scantake own', e); } try { takeTeam() || takeQuick(); } catch (e) { console.warn('scantake team', e); } }
  addEventListener('storage', e => { if (((e.key === TEAM || e.key === QUICK) && e.storageArea === sessionStorage) || e.key === 'hfh:own:push') setTimeout(check, 50); });
  addEventListener('focus', check);
  // nach dem Start der Seite (Profil geladen)
  let n = 0; const t = setInterval(() => { if (api() || ++n > 60) { clearInterval(t); check(); } }, 250);
})();
