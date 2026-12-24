// Team-Scanner -> CC-Simulator (13.12.2026). Eigenständiges Zusatzskript wie teamshot.js.
// 1) "hfh:scan:handoff" (von ../scan/, im sessionStorage: nur für den Simulator in diesem Tab): das erkannte Team wird ein neuer Team-Tab im offenen Profil; Karten aus dem Kader des
//    Profils behalten ihre Einstellungen (Stufen, Memory, Potentials), alle anderen kommen mit den Standardwerten (Level 80).
//    Danach auf Wunsch Simulation + "Verbesserungen finden". Teams von ../me/ (src "me") bringen ihre gemessene Ausrüstung mit, siehe takeHub.
// 2) "hfh:own" (deine Karten, wiki/lib/besitz.js): gilt auch hier, im Profil "Mein Account" (own.chars), und umgekehrt, siehe abgleich.
//    Fehlende kommen mit Standardwerten in den Kader, damit Team Coach und Verbesserungs-Suche sie einsetzen können.
//    "hfh:own:push" (Knopf auf „Meine Karten“): danach zählen hier nur noch diese Karten
// 3) "hfh:quick" (von Meine Karten und Für dich, im sessionStorage): sucht sofort ein Team aus den eigenen Karten (bestDlg in ui.js)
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
  // „Mein Account“ in der Region reg. Ist gerade das geteilte Konto von jemand anderem offen, vorher zurück ins eigene
  function toMine(A, reg) {
    if (HFH.soonOff) HFH.soonOff(); A.setMode('cc'); A.switchProfile('mine'); const c = A.accCur(), z = c && c.com && heimat(A); if (z) A.switchAccount(z.id);
    if (/^(gl|jp)$/.test(reg) && A.VER().v !== reg) A.setVer(reg, A.VER().us);
  }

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
  // Erst zu Ende rechnen lassen, was läuft (Simulation, Team Coach). Die Verbesserungs-Suche fürs vorige Team bricht settled() ab. switchLock lädt neu oder fragt, wenn ein
  // anderes Fenster inzwischen etwas geändert hat, und sagt, wenn der Team Coach noch sucht
  const rechnet = A => { if (A.settled()) { waits = 0; return false; } if (++waits === 6 && !A.switchLock()) A.toast(de() ? 'Das Team kommt gleich' : 'The team is on its way', de() ? 'Erst wird die laufende Berechnung fertig.' : 'The running calculation finishes first.'); return true; };
  function takeTeam() {
    const h = team(); if (!h || !(+h.v >= 1) || !h.team) return false;
    if (Date.now() - (+h.t || 0) > 15 * 60 * 1000) { weg(); return false; }   // alt: nicht mehr anwenden
    const A = api(); if (!A) return false;
    // Die Hülle zeigt diesen Rahmen erst kurz nach der Übergabe und stellt ihn dabei nach oben. Vorher ginge jedes Scrollen zum Ergebnis ins Leere
    if (!document.documentElement.getClientRects().length) { hid = true; return again(150); }
    if (hid) { hid = false; return again(250); }
    if (rechnet(A)) return again(500);
    // Die gemessenen Teams (A.ptTeam) liegen in einem Teil der Seite, der erst bei Bedarf lädt (tools/cc-schlank.py). Kommt er nicht, zählt die Aufstellung allein
    if (h.src === 'me' && noPt !== h.t && HFH.need && !HFH.need(/^[a-z]+_\d+$/.test(h.q || '') ? ['X_TIER', 'SOON_X'] : ['X_TIER'], () => again(0), null, 'still', () => { noPt = h.t; again(0); })) {
      if (told !== h.t) { told = h.t; setTimeout(() => { if ((team() || {}).t === h.t) A.toast(de() ? 'Das Team kommt gleich' : 'The team is on its way', de() ? 'Seine Ausrüstung lädt noch.' : 'Its gear is still loading.'); }, 700); }
      return false;
    }
    turn++; weg(); if (HFH.duell) HFH.duell([]);   // der Kasten vom letzten Vergleich gehört nicht zu diesem Team
    const q = document.getElementById('qtDlg'); if (q) q.close();   // die schnelle Suche läge sonst über dem Team, das jemand gerade geöffnet hat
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
    if (!duel) toMine(A, reg); else { A.setMode('cc'); A.switchProfile(prof); if (A.VER().v !== reg) A.setVer(reg, A.VER().us); }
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

  // ---- „Meine Karten“ und „Mein Account“ sind eine Liste (24.12.2026) ----
  // hfh:own (wiki/lib/besitz.js) sagt, welche Karten du hast. Was jemand auf einer Seite des Hubs an- oder abwählt, gilt hier, sobald der Simulator zu sehen ist (abgleich).
  // Was jemand hier im Inventar an- oder abwählt oder aus einer Datei lädt, steht sofort auch dort (HFH.ownTold). So zählt immer die letzte Wahl.
  // Die Liste gehört zu einem Account (acc): Öffnet jemand einen anderen, geht sie vorher in den alten zurück, und der Hub zeigt die Karten des neuen. Sonst mischen sich zwei
  // Spielkonten. Das geteilte Konto von jemand anderem (com) fasst nichts davon an
  const OWN = 'hfh:own', nums = l => [...new Set((Array.isArray(l) ? l : []).map(Number).filter(Boolean))], hub = () => { const o = get(OWN); return o && Array.isArray(o.chars) ? o : null; };
  const eigene = A => A.S.accounts.list.filter(a => a && !a.com), profil = (A, a) => a.id === A.S.accounts.cur ? A.S.profiles.mine : A.S.accounts.data[a.id];
  // Die Karten eines Profils: was markiert ist, und wer eingestellt ist, ohne dass jemand ihn abgewählt hat oder das Konto aus dem Spiel ihn nicht kennt (wie qtOwn und collWho in ui.js)
  const karten = (A, pr) => { const o = (pr && pr.own) || {}, weg = nums(o.off), rar = o.game && Array.isArray(o.gameRar) ? o.gameRar : []; return nums([...nums(o.chars), ...Object.keys((pr && pr.roster) || {}).filter(id => !weg.includes(+id) && !rar.includes((A.ch(+id) || {}).rarity))]); };
  const roh = () => { try { return localStorage.getItem(OWN) || ''; } catch (e) { return ''; } }; let stand = '';   // so sah hfh:own aus, als es zuletzt hier ankam
  const hubSet = (o, chars, off, acc) => { const s = JSON.stringify(Object.assign({}, o, {v: 1, t: Date.now(), chars: nums(chars).sort((a, b) => a - b), off: nums(off).filter(id => !chars.includes(id)).sort((a, b) => a - b)}, acc ? {acc} : {})); try { localStorage.setItem(OWN, s); } catch (e) {} };
  // Der Account, zu dem die Liste gehört. Steht es nicht dabei (von früher), dann der, der die meisten dieser Karten hat, bei Gleichstand der offene. vor = der bis eben offene
  function heimat(A, vor) {
    const o = hub(), l = eigene(A), cur = l.find(a => a.id === vor) || A.accCur(), da = o && l.find(a => a.id === o.acc); if (da || l.length < 2) return da || l[0] || null;
    if (cur && cur.com) return l.find(a => a.id === cur.com.prev) || l[0];
    const n = a => { const K = new Set(karten(A, profil(A, a))); return o ? o.chars.filter(id => K.has(+id)).length : 0; }; return l.reduce((b, a) => { const x = n(a); return !b || x > b[1] || (x === b[1] && a === cur) ? [a, x] : b; }, null)[0];
  }
  // Karten in ein Profil dazunehmen, ohne eine zu verlieren, die nur der Simulator kennt (Konto-Import, dort markiert). Weg fällt nur, was jemand im Hub selbst abgewählt hat, und
  // was dazukommt, zählt auch wieder für die Sammlungs-Bonds (own.off). Rückgabe: wie viele neu sind und ob sich überhaupt etwas ändert
  function mische(A, pr, ids, off) {
    const ok = l => nums(l).filter(id => A.ch(id)), da = ok(ids), weg = ok(off).filter(id => !da.includes(id)), R = pr.roster = pr.roster || {}, vor = pr.own || {}, hat = ok(vor.chars || Object.keys(R));
    const neu = da.filter(id => !hat.includes(id)), chars = hat.filter(id => !weg.includes(id)).concat(neu), aus = nums([...nums(vor.off), ...weg.filter(id => hat.includes(id) || R[id])]).filter(id => !da.includes(id));
    const leer = da.filter(id => !R[id]); pr.own = Object.assign({mems: {}}, vor, {chars, off: aus}); inRoster(A, pr, leer);
    return {neu: neu.length, anders: neu.length + leer.length > 0 || chars.length < hat.length || aus.join() !== nums(vor.off).join()};
  }
  // Karten ohne Eintrag kommen mit Standardwerten in den Kader
  const inRoster = (A, pr, ids) => { for (const id of ids) if (!pr.roster[id]) { const pl = A.PL(id); A.fixRes(pl); pr.roster[id] = pl; } };
  // Hub -> Simulator. false = geht gerade nicht (ein anderes Fenster hat Neueres, der Team Coach sucht, „Bald in Global“ ist offen): Dann gleich noch einmal
  function abgleich() {
    const s = roh(); if (s === stand) return true;
    const A = api(), o = hub(); if (!A) return false; if (!o || (A.accCur() || {}).com) return true;
    if (A.locked() || A.S.running || A.soon()) return false;
    const h = heimat(A), {S} = A;   // die Liste eines anderen Accounts, von vor dem 24.12.2026: Wartet schon eine Suche mit ihren Karten, geht dieser Account auf
    if (h && h !== A.accCur()) { if (get(QUICK, sessionStorage) || push()) A.switchAccount(h.id); else HFH.ownSwitched(); return true; }
    if (S.prof === 'mine') { A.syncRoster(); A.aiOwn(); }   // aiOwn legt die Liste beim ersten Mal an: aus dem Kader und den eigenen Teams
    const r = mische(A, S.profiles.mine, o.chars, o.off); stand = s;
    if (r.anders) { A.save(); A.renderAll(); }
    if (r.neu && !get(QUICK, sessionStorage) && !push()) A.toast(de() ? `${r.neu} ${r.neu === 1 ? 'Karte' : 'Karten'} aus „Meine Karten“ dazugenommen` : `${r.neu} ${r.neu === 1 ? 'card' : 'cards'} added from “My cards”`, de() ? 'Profil „Mein Account“' : 'Profile "My account"');
    return true;
  }
  // Simulator -> Hub. an: gehört dir. aus: gehört dir nicht, als Liste (hier abgewählt) oder als Frage je Karte (steht nicht in der eingelesenen Datei)
  if (window.HFH) {
    HFH.ownSync = () => { try { abgleich(); } catch (e) { console.warn('scantake own', e); } };
    HFH.ownTold = (an, aus) => {
      const A = api(), o = hub(); if (!A || !o || (A.accCur() || {}).com) return;
      const frage = typeof aus === 'function', weg = frage ? nums(o.chars).filter(aus) : nums(aus), da = nums([...o.chars, ...an]).filter(id => !weg.includes(id)), neues = roh() !== stand;
      hubSet(o, da, nums([...nums(o.off), ...(frage ? [] : weg)])); if (!neues) stand = roh();   // neues: Was der Hub noch zu sagen hat, holt der nächste Abgleich
    };
    // Ein anderer Account ist offen, vor = der bis eben (switchAccount in ui.js). Ohne vor: Die Liste gehört noch keinem oder einem anderen
    HFH.ownSwitched = vor => {
      const A = api(), o = hub(), cur = A && A.accCur(); if (!o || !cur || cur.com || eigene(A).length < 2) return;
      const von = heimat(A, vor), mine = A.S.profiles.mine;
      if (von === cur) { if (o.acc !== cur.id) hubSet(o, o.chars, o.off, cur.id); setTimeout(check, 50); return; }   // zurück aus einem geteilten Konto: Was inzwischen im Hub dazukam, gilt jetzt auch hier
      const alt = von && profil(A, von); if (alt) { mische(A, alt, o.chars, o.off); A.saveAccounts(); }
      hubSet(o, nums((mine.own || {}).chars || karten(A, mine)), (mine.own || {}).off, cur.id); stand = roh();   // nur eingestellte zählen dort auch so, als „kennt der Simulator“
    };
  }
  // „In den CC-Simulator übernehmen“ auf „Meine Karten“: Danach zählen hier genau diese Karten
  const push = () => { const p = get('hfh:own:push'); return p && hub() && (+p.t || 0) > (+get('hfh:own:done') || 0) ? p : null; };
  function takeOwn() {
    const p = push(); if (!p) return false;
    const A = api(); if (!A) return false; if (A.locked()) return again(500);
    toMine(A); const {S} = A, mine = S.profiles.mine, ids = nums(hub().chars).filter(id => A.ch(id)); A.syncRoster();
    // taken off on "Meine Karten": he no longer counts, on no page and not for the collection bonds, also when he is set up (own.off, 23.12.2026)
    mine.own = Object.assign({mems: {}}, mine.own || {}, {chars: ids, off: nums([...nums((mine.own || {}).off), ...karten(A, mine)]).filter(id => !ids.includes(id))});
    mine.roster = mine.roster || {}; inRoster(A, mine, ids);
    try { localStorage.setItem('hfh:own:done', JSON.stringify(+p.t)); } catch (e) {}
    A.save(); A.renderAll();
    A.toast(de() ? `${ids.length} eigene ${ids.length === 1 ? 'Karte' : 'Karten'} übernommen` : `${ids.length} own ${ids.length === 1 ? 'card' : 'cards'} taken over`, de() ? 'Profil „Mein Account“' : 'Profile "My account"');
    return true;
  }

  // Sofort ein Team aus den eigenen Karten suchen: {t, reg: gl oder jp, ohne Angabe bleibt die Region, opp: gegen diesen Boss-Typ, ohne Angabe gegen den eingestellten}.
  // Wie bei einem Team wartet es, bis der Rahmen zu sehen ist und nichts mehr rechnet
  const QUICK = 'hfh:quick', merk = q => { try { q ? sessionStorage.setItem(QUICK, JSON.stringify(q)) : sessionStorage.removeItem(QUICK); } catch (e) {} }; let asked = 0;
  function takeQuick() {
    const q = get(QUICK, sessionStorage); if (!q || asked === q.t) return false;
    if (q.seen || Date.now() - (+q.t || 0) > 15 * 60 * 1000) { merk(); return false; }   // seen: Das Fenster ging vor dem Neuladen schon auf
    const A = api(); if (!A) return false; if (!document.documentElement.getClientRects().length) return again(150); if (rechnet(A)) return again(500);
    toMine(A, q.reg); HFH.ownSync();
    asked = q.t; merk(Object.assign({}, q, {seen: 1})); A.setNav('lineup'); A.bestDlg({start: true, opp: q.opp});   // das Fenster lädt vielleicht noch und nimmt den Merker selbst weg: solange er da ist, warten Rundgang und Neuigkeiten
    return true;
  }

  const da = () => { if (!document.documentElement.getClientRects().length) return false; try { return window.top.document.hasFocus(); } catch (e) { return document.hasFocus(); } };
  function check() {
    // Im Hintergrund wartet der Abgleich, sonst fragt ein zweites Fenster ohne Not, welcher Stand gelten soll
    try { if (da() && !abgleich()) again(1000); } catch (e) { console.warn('scantake own', e); }
    try { takeOwn(); } catch (e) { console.warn('scantake push', e); } try { takeTeam() || takeQuick(); } catch (e) { console.warn('scantake team', e); }
  }
  addEventListener('storage', e => { if (((e.key === TEAM || e.key === QUICK) && e.storageArea === sessionStorage) || e.key === 'hfh:own:push' || e.key === OWN) setTimeout(check, 50); });
  addEventListener('focus', check); document.addEventListener('visibilitychange', check); addEventListener('resize', () => { clearTimeout(sicht); sicht = setTimeout(check, 100); }); let sicht = 0;   // resize: der Hub zeigt diesen Rahmen gerade wieder
  // nach dem Start der Seite (Profil geladen)
  let n = 0; const t = setInterval(() => { if (api() || ++n > 60) { clearInterval(t); check(); const A = api(); if (A && A.qtPut) A.qtPut(); } }, 250);   // qtPut: ein Team, das vor dem Neuladen gefunden wurde
})();
