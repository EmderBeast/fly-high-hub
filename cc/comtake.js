// CC-Simulator <-> Community (17.12.2026). Eigenständiges Zusatzskript wie sharetake.js, braucht ../com/lib.js (HFHCom) und HFH.ccApi.
//  1) Knopf „🤝 Share & get help“ am Spielfeld: Team teilen oder um Hilfe fragen. Bei Hilfe geht das ganze Konto mit
//     (alle Karten mit Level, Potentials, Memories, Coaches, Cheers), damit Helfer wirklich alles umbauen können.
//  2) Ein Beitrag aus der Community (HFHCom.open) wird als eigener Account geöffnet („🤝 Name“): Der Helfer baut dort um,
//     auch die Wechsel, und schickt das Team mit „Send suggestion“ zurück. Der eigene Account bleibt unberührt.
//  3) Der Fragende öffnet einen Vorschlag genauso („💡 Name“) und kann ihn als Team-Tab in seinen Account kopieren.
// Die Fenster und die Leiste selbst stehen in com/lib.js (Peak nutzt dieselben).
(function () {
  'use strict';
  const C = () => window.HFHCom;
  const api = () => { try { return window.HFH && HFH.ccApi ? HFH.ccApi() : null; } catch (e) { return null; } };
  const tx = (d, e) => (C() ? C().tx(d, e) : e);
  const MAX_COM = 3;   // so viele geöffnete Beiträge bleiben als Account liegen, ältere fallen weg (sie lassen sich jederzeit neu öffnen)
  const full = T => [1, 2, 3, 4, 5, 6].every(s => T.slots && T.slots[s]);

  function headsOf(A, T, name) {
    const S = A.S, D = A.D(); let score = '';
    try { const R = S.result; if (R && R.avg && !(A.isStale && A.isStale()) && (!R.teamName || R.teamName === S.teamName)) score = 'Avg. score ' + (R.avg >= 1e6 ? (R.avg / 1e6).toFixed(2) + 'M' : Math.round(R.avg)); } catch (e) {}
    return C().headsOf(T, name, id => A.ch(id), id => (D.coaches || []).find(x => x.id === id), score);
  }
  const verNow = () => { const b = document.querySelector('[data-ver].on'); return b && /^j/i.test(b.dataset.ver || '') ? 'jp' : 'gl'; };
  // das Konto: aktives Profil ohne die anderen Team-Tabs, dazu die Karten aus „Meine Karten“ (wiki/lib/besitz.js)
  function snapOf(A) { const S = A.S, pr = A.clone(S.profiles[S.prof]); pr.teams = [{ name: S.teamName, team: A.clone(S.team) }]; pr.cur = 0; const L = S.prof === 'mine' && A.ownList(); if (L) HFHBesitz.backe(pr, L); if (pr.own) delete pr.own.teams; return pr; }

  // ---- 1) Teilen / um Hilfe fragen
  function share() {
    const A = api(); if (!A || !C()) return;
    const S = A.S;
    if (S.prof === 'best') return A.toast(tx('Das ist ein Beispiel-Team', 'This is an example team'), tx('Teile ein Team aus „My account“.', 'Share a team from “My account”.'));
    if (!full(S.team)) return A.toast(tx('Das Team ist noch nicht voll', 'The team is not complete yet'), tx('Stell erst sechs Spieler auf.', 'Put six players on the court first.'));
    C().shareDlg({ mode: 'cc', name: S.teamName, build: async withSnap => { A.save(); return { ver: verNow(), heads: headsOf(A, S.team, S.teamName), team: A.clone(S.team), snap: withSnap ? snapOf(A) : null }; } });
  }

  // ---- 2) + 3) Beitrag oder Vorschlag als eigener Account öffnen
  const comOf = A => { const a = A.accCur(); return a && a.com ? a.com : null; };
  let taking = false, told = false;
  async function take() {
    if (taking || !C()) return; const A = api(); if (!A) { setTimeout(take, 400); return; }
    // 23.12.2026: solange eine Suche rechnet oder die Frage nach dem anderen Fenster offen ist, wartet der Beitrag und öffnet sich danach
    if (A.locked()) { if (C().wanted()) { if (!told) { told = true; A.switchLock(); } setTimeout(take, 2000); } return; }
    told = false;
    const w = C().takeWant('cc'); if (!w) return;
    taking = true;
    try {
      const P = await C().get('posts/' + w.post), post = P.post;
      if (post.mode !== 'cc') throw Object.assign(new Error('mode'), { code: 'not_found' });
      const sug = w.sug ? (await C().get('sugs/' + w.sug)).sug : null;
      const snap = post.snap ? C().safe(await C().snap(post.id)) : null;
      const team = C().safe(sug ? sug.team : post.team); A.migrateTeam(team); A.fixMems(team);
      const pr = snap && typeof snap === 'object' && snap.roster && typeof snap.roster === 'object' ? snap : { roster: undefined };
      const tab = sug ? ('💡 ' + sug.name).slice(0, 24) : String((post.heads && post.heads.name) || post.title).slice(0, 24);
      pr.teams = [{ name: tab, team }]; pr.cur = 0;
      if (pr.roster) A.teamMembers(team).forEach(p => { if (p && p.id) pr.roster[p.id] = A.clone(p); });   // die Karten so, wie sie im Team stehen
      A.prepProfile(pr);
      const S = A.S, acc = S.accounts, id = 'c' + post.id + (sug ? 's' + sug.id : '');
      const com = { post: post.id, sug: sug ? sug.id : 0, title: post.title, from: post.name, by: sug ? sug.name : '', own: !!post.mine, kind: post.kind, full: !!snap, t: Date.now(), prev: (comOf(A) && comOf(A).prev) || acc.cur };
      if (HFH.soonOff) HFH.soonOff();   // „Bald in Global“ holt beim Schließen das Profil von vorher zurück, dann wäre der Beitrag weg
      A.save();
      let a = acc.list.find(x => x.id === id);
      if (a && acc.cur === id) { S.profiles.mine = pr; S.prof = 'mine'; a.com = com; A.loadProfile(); S.result = null; S.resultKey = null; A.save(); A.saveAccounts(); A.renderAll(); }
      else {
        if (!a) { a = { id, name: ((sug ? '💡 ' + sug.name : '🤝 ' + post.name)).slice(0, 24), com }; acc.list.push(a); } else a.com = com;
        acc.data[id] = pr;
        const old = acc.list.filter(x => x.com && x.id !== id && x.id !== acc.cur).sort((x, y) => (x.com.t || 0) - (y.com.t || 0));
        while (acc.list.filter(x => x.com).length > MAX_COM && old.length) { const o = old.shift(); acc.list = acc.list.filter(x => x !== o); delete acc.data[o.id]; }
        A.saveAccounts(); if (!A.switchAccount(id)) return;
      }
      A.toast(sug ? tx('Vorschlag geöffnet', 'Suggestion opened') : tx('Team aus der Community geöffnet', 'Team from the community opened'), sug ? sug.name : post.name + ': ' + post.title);
      bar();
    } catch (e) {
      try { A.toast(tx('Beitrag nicht geöffnet', 'Could not open the post'), C().errText(e)); } catch (x) {}
    } finally { taking = false; }
  }
  function leave() {
    const A = api(); if (!A) return;
    const S = A.S, acc = S.accounts, a = A.accCur(); if (!a || !a.com) return;
    const back = acc.list.find(x => x.id === a.com.prev && !x.com) || acc.list.find(x => !x.com);
    if (!back) { delete a.com; a.name = a.name.replace(/^(🤝|💡)\s*/, ''); A.saveAccounts(); A.renderAll(); bar(); return; }   // kein eigener Account mehr: dieser wird einer
    if (!A.switchAccount(back.id)) return;   // läuft noch eine Suche, bleibt alles, wie es ist
    acc.list = acc.list.filter(x => x.id !== a.id); delete acc.data[a.id]; A.saveAccounts(); A.renderAll(); bar();
  }
  function suggest() {
    const A = api(), com = A && comOf(A); if (!com) return;
    if (!full(A.S.team)) return A.toast(tx('Das Team ist nicht voll', 'The team is not complete'), '');
    C().sugDlg(com, () => { A.save(); return { heads: headsOf(A, A.S.team, A.S.teamName), team: A.clone(A.S.team) }; });
  }
  // Vorschlag als Team-Tab in den eigenen Account kopieren
  function copyHome() {
    const A = api(), com = A && comOf(A); if (!com || A.switchLock()) return;
    const S = A.S, acc = S.accounts, home = acc.list.find(x => x.id === com.prev && !x.com) || acc.list.find(x => !x.com); if (!home) return;
    A.save(); const team = A.clone(S.team), own = window.HFHBesitz && HFHBesitz.liste().alle, name = ('💡 ' + (com.by || com.from)).slice(0, 24);
    const pr = acc.data[home.id]; if (!pr) return;
    if (pr.teams.length >= A.TEAM_MAX) return A.toast(tx('Dein Account hat schon die Höchstzahl an Teams', 'Your account already has the maximum number of teams'), '');
    // your cards play with your own values. With one you do not have the tab stands for itself (solo), or it would count as yours
    delete team.guest; A.applyRoster(team, pr.roster || {});
    pr.teams.push(Object.assign({ name, team }, own && A.teamMembers(team).some(p => !own.has(+p.id)) ? { solo: 1 } : {})); pr.cur = pr.teams.length - 1; A.saveAccounts();
    A.switchAccount(home.id);
    A.toast(tx('Als Team in deinen Account kopiert', 'Copied to your account as a team'), tx('Die Karten haben hier wieder deine eigenen Werte.', 'The cards use your own values here again.'));
    bar();
  }
  function bar() {
    const A = api(), court = document.getElementById('court'); if (!A || !court || !C()) return;
    C().bar(court, A.S.prof === 'mine' ? comOf(A) : null, { sug: suggest, copy: copyHome, leave });
  }
  function mount() {
    const stage = document.querySelector('#court .bstage'), w = stage && stage.querySelector('.tshot-w');
    if (w) C().shareBtn(stage, w, share);
    bar();
  }
  function start() {
    const court = document.getElementById('court'); if (!court || !C()) return;
    mount(); new MutationObserver(mount).observe(court, { childList: true, subtree: true });
    take();
  }
  addEventListener('storage', e => { if (C() && e.key === C().WANT && e.newValue && e.storageArea === sessionStorage) take(); });
  window.HFHComTake = { take, headsOf, snapOf };
  if (document.readyState === 'complete') setTimeout(start, 350); else addEventListener('load', () => setTimeout(start, 350));
})();
