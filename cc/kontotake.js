// Konto aus dem Spiel -> "Mein Account" (13.12.2026). Eigenständiges Zusatzskript wie scantake.js.
// Quelle: ein Mitschnitt der Login-Pakete {hfhcap: 1, msgs} (HFH-App Modus "Konto lesen" oder PC-Relay, siehe scan/konto.js).
// 1) "hfh:konto:cap" im localStorage (die App legt ihn dort ab und öffnet den CC-Sim): wird umgerechnet und übernommen.
// 2) "Scan-Datei laden" im CC-Sim nimmt neben der Datei des HFH-Bots auch eine Mitschnitt-Datei (.json mit hfhcap).
// Übernahme über accountImport (dieselbe Logik wie die Scan-Datei des HFH-Bots): Spieler, Potentials, Memories, Coaches,
// Cheers ins Profil "Mein Account" und die Karten in „Meine Karten“ (wiki/lib/besitz.js). Ergebnis in "hfh:konto:last".
// Ressourcen (Diamanten, SP-Tickets, Pity) -> "hfh:konto:res" für Diamanten-Rechner und Pull-Planer im Wiki.
// Braucht in cc/index.html in HFH.ccApi: accountImport und D (bei Hub-Updates aus hfh-sim-repo erhalten).
(function () {
  'use strict';
  const KEY = 'hfh:konto:cap';
  const get = k => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } };
  const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const del = k => { try { localStorage.removeItem(k); } catch (e) {} };
  const api = () => { try { return window.HFH && HFH.ccApi ? HFH.ccApi() : null; } catch (e) { return null; } };
  const de = () => (window.HFH && HFH.LANG ? HFH.LANG : document.documentElement.lang || 'de').slice(0, 2) === 'de';
  const here = document.currentScript ? new URL('.', document.currentScript.src).href : location.href;
  let lib = null, busy = false;

  function load() {
    if (lib) return lib;
    lib = Promise.all([
      window.HFHKonto ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = new URL('../scan/konto.js?v=9', here).href; s.onload = ok; s.onerror = () => no(new Error('scan/konto.js fehlt')); document.head.appendChild(s); }),
      fetch(new URL('../scan/data/capmap.json?v=2', here).href).then(r => { if (!r.ok) throw new Error('capmap.json fehlt'); return r.json(); })
    ]).then(([, map]) => map);
    lib.catch(() => { lib = null; });
    return lib;
  }

  // Coach-Liste aufräumen (17.12.2026, Hikenplays-Stream: neunmal „Keishin Ukai, Legendary, Lv 15“ untereinander, das Konto hatte 376 Coaches).
  // Das Spiel schickt jede Kopie einzeln, auch alle, die nur Aufwert-Material sind. In die Liste des Simulators kommen:
  //   - jeder Coach, der im Spiel in einer Aufstellung steht (used = Instanz-IDs aus den Aufstellungen),
  //   - je Coach die Kopien mit der höchsten Seltenheit und dort dem höchsten Level,
  //   - genau gleiche Kopien (Art, Seltenheit, Level, wirksame Positional Advantages) nur einmal.
  // Die ganze Liste bleibt in scan.coachesAll (cc/konten.js findet darüber den Coach einer Aufstellung).
  function tidyCoaches(list, used) {
    const lvl = c => Math.max(1, Math.min(15, Math.round(+c.level || 1))), rar = c => Math.max(1, Math.min(3, Math.round(+c.lv || 3)));
    const pas = c => (Array.isArray(c.pas) ? c.pas : []).filter(p => p && p.t && p.pos).slice(0, 5).slice(0, Math.floor(lvl(c) / 3));   // wie HFH.coachPAs: je 3 Level ein PA
    const key = c => [c.id, rar(c), lvl(c), JSON.stringify(pas(c).map(p => [p.t, p.pos, (p.v || []).map(Number)]))].join('|');
    const isUsed = c => !!(c.inst && used.has(String(c.inst)));
    const best = {};
    for (const c of list) { const b = best[c.id]; if (!b || rar(c) > b.r || (rar(c) === b.r && lvl(c) > b.l)) best[c.id] = {r: rar(c), l: lvl(c)}; }
    const seen = new Set(), out = [];
    // Kopien aus den Aufstellungen zuerst, damit von gleichen Kopien die eingesetzte bleibt
    for (const c of list.filter(isUsed).concat(list.filter(c => !isUsed(c)))) {
      const b = best[c.id];
      if (!isUsed(c) && !(rar(c) === b.r && lvl(c) === b.l)) continue;
      const k = key(c); if (seen.has(k)) continue;
      seen.add(k); out.push(c);
    }
    return out;
  }

  // from a file or a capture chosen on another page: that can be somebody else's, so the account notes first whose it is (cc/konten.js)
  const byHand = () => { if (api()) window.HFHKonten?.mark?.(); };
  // a file never goes into the account somebody else has shared, but into the own one (toMine in cc/scantake.js)
  const home = () => { if (HFH.hubMine && !HFH.hubMine()) throw new Error(de() ? 'Der Account konnte nicht gewechselt werden' : 'Could not switch the account'); byHand(); };

  async function take(cap, from) {
    const A = api(); if (!A || !A.accountImport) throw new Error(de() ? 'CC-Sim noch nicht bereit' : 'CC sim not ready yet');
    const map = await load();
    const {scan, info} = HFHKonto.toScan(cap, map);
    // coaches: the game's name -> the hub's coach
    const D = typeof A.D === 'function' ? A.D() : A.D, norm = s => String(s || '').toLowerCase().replace(/[^a-z]/g, '');
    if (Array.isArray(scan.coaches) && D && Array.isArray(D.coaches)) {
      for (const c of scan.coaches) { const h = D.coaches.find(x => norm(x.name) === norm(c.name)); c.id = h ? h.id : null; }
      scan.coaches = scan.coaches.filter(c => c.id);
      const used = new Set(); try { for (const f of HFHKonto.formations ? HFHKonto.formations(cap) : []) if (f.coachInst && f.coachInst !== '0') used.add(String(f.coachInst)); } catch (e) {}
      scan.coachesAll = scan.coaches; scan.coaches = tidyCoaches(scan.coaches, used);
    }
    if (from !== 'app' || cap.src !== 'app' || cap.meta) { if (from !== 'konto') home(); }
    else if (window.HFHKonten?.beginAndroid(cap, scan) === false) throw new Error(de() ? 'Der Account konnte nicht gewechselt werden' : 'Could not switch the account');
    // scanImport: same as "Scan-Datei laden" (report lines under the button, toast); accountImport throws on errors
    if (A.scanImport) {
      if (A.scanImport(scan) === false) throw new Error(de() ? 'Spielkonto konnte nicht geladen werden' : 'Could not load game account');
    } else A.accountImport(scan);
    // the game's own lineups as team tabs with their in-game names, coach and cheers (cc/konten.js, 17.12.2026)
    let lineups = 0; try { if (window.HFHKonten) lineups = HFHKonten.applyTeams(cap, map, scan) || 0; } catch (e) { console.warn('konten', e); }
    // From the app or the HFH Client (not a file chosen on purpose in another profile): show "Mein Account" right away,
    // otherwise the inventory page shows the profile that was open before ("0 marked") and the import looks failed.
    if (A.S && A.S.prof !== 'mine' && from !== 'datei' && typeof A.switchProfile === 'function') A.switchProfile('mine');
    else if (A.S && A.S.prof !== 'mine') setTimeout(() => A.toast(de() ? 'Gespeichert in „Mein Account“' : 'Saved in "My account"', de() ? 'Oben „Mein Account“ wählen, um es zu sehen' : 'Choose "My account" at the top to see it'), 2600);
    // every potential of every rarity -> page "Meine Potentials" (scan/pots.js); the CC keeps calculating with the legendary ones
    if (Array.isArray(scan.potsAll)) set('hfh:konto:pots', {v: 1, t: +cap.t || Date.now(), list: scan.potsAll});
    const sk = info.skipped || {}, other = (sk.lowRare || 0) + (sk.unknown || 0), nCo = Array.isArray(scan.coaches) ? scan.coaches.length : 0;
    const msg = de()
      ? [`${info.players} Spieler`, `${info.potsWorn + info.pots} legendäre Potentials` + (other ? ` (${other} andere unter „Meine Potentials“)` : ''), `${info.mems} Memories (${info.memCopies || info.mems} Exemplare)`, `${info.coaches} Coaches` + (nCo && nCo < info.coaches ? ` (${nCo} in der Liste: je Coach die beste Kopie und die aus deinen Aufstellungen)` : ''), `${info.cheers} Cheers`]
      : [`${info.players} players`, `${info.potsWorn + info.pots} legendary potentials` + (other ? ` (${other} others under "My potentials")` : ''), `${info.mems} memories (${info.memCopies || info.mems} copies)`, `${info.coaches} coaches` + (nCo && nCo < info.coaches ? ` (${nCo} in the list: the best copy of each and the ones in your lineups)` : ''), `${info.cheers} cheers`];
    if (lineups) msg.push(de() ? `${lineups} Teams aus dem Spiel als Tabs` : `${lineups} teams from the game as tabs`);
    // resources -> Diamanten-Rechner + Pull-Planer (wiki/index.html + wiki/lib/pullplan.js lesen "hfh:konto:res")
    const r = scan.res;
    if (r) {
      // Fing der Mitschnitt zu spät an, fehlen Zahlen (24.12.2026). Dann gilt die aus dem Login davor weiter: vor = {Feld: [Zahl, Login-Zeit]} (gelesen in
      // wiki/lib/diastate.js), aber nur, wenn der Login davor vom selben Spielkonto war (acc: Region und Spieler-ID, bei einer Datei ohne Spieler-ID der
      // Account hier, "@…", ebenso statt der Nummer eines Handys: die können zwei Spieler haben). Lässt sich das nicht vergleichen: nur, wenn es hier ein
      // einziges Spielkonto gibt. In der App ist ein neues Konto an dieser Stelle noch nicht als eins gekennzeichnet, darum zählt der offene Account mit
      const alt = get('hfh:konto:res'), vor = {}, ich = (A.accCur && A.accCur()) || null, m = cap.game_uid ? cap : cap.meta || {};
      const von = m.game_uid ? (m.region || 'gl') + ':' + (/^android-/.test(m.game_uid) && ich ? '@' + ich.id : m.game_uid) : ich && ich.id ? '@' + ich.id : '', acc = von ? {acc: von} : {}, hier = s => s[0] === '@';
      const gleich = alt && alt.acc && von && hier(alt.acc) === hier(von) ? alt.acc === von : ((A.S && A.S.accounts && A.S.accounts.list) || []).filter(a => a && (a.game || a.androidLocal || a === ich)).length < 2;
      if (gleich && alt && alt.res) for (const k of new Set(Object.keys(alt.res).concat(Object.keys(alt.vor || {})))) if (typeof r[k] !== 'number') {
        const x = typeof alt.res[k] === 'number' ? [alt.res[k], +alt.t] : (alt.vor || {})[k]; if (Array.isArray(x)) vor[k] = x; }
      set('hfh:konto:res', Object.assign({t: +cap.t || Date.now(), res: r}, acc, Object.keys(vor).length ? {vor} : {}));
      const nf = n => Number(n || 0).toLocaleString(de() ? 'de-DE' : 'en-US');
      if (typeof r.diamonds === 'number') msg.push(de() ? `${nf(r.diamonds)} Diamanten` : `${nf(r.diamonds)} diamonds`);
      if (typeof r.spTickets === 'number') msg.push(de() ? `${nf(r.spTickets)} SP-Tickets` : `${nf(r.spTickets)} SP tickets`);
      if (typeof r.pity === 'number') msg.push(de() ? `SP-Pity ${r.pity}/140 (im Pull-Planer)` : `SP pity ${r.pity}/140 (in the pull planner)`);
    }
    if (A.toast) setTimeout(() => A.toast(de() ? 'Konto aus dem Spiel übernommen' : 'Account taken from the game', msg.join(' · ')), 1200);
    set('hfh:konto:last', {t: Date.now(), from: from || cap.src || '', capT: +cap.t || 0, info, msg});
    return msg;
  }

  // after an import from the app the result counts, not the page tour (LDPlayer test 13.12.: tour "Step 1 of 16" lay over it)
  function quietTour() {
    try { const k = 'hfh-cc-sim-v1:tutSeen', o = JSON.parse(localStorage.getItem(k) || '{}') || {}; o.inv = 1; o.io = 1; localStorage.setItem(k, JSON.stringify(o)); } catch (e) {}
    let n = 0; const t = setInterval(() => { const b = document.getElementById('tutSkip'); if (b) { b.click(); clearInterval(t); } else if (++n > 12) clearInterval(t); }, 250);
  }
  if (get(KEY)) quietTour();

  function takeScan(A, o) { try { home(); } catch (err) { A.toast(de() ? 'Import fehlgeschlagen' : 'Import failed', HFHKlar(err)); return; } A.scanImport(o); }

  let told = false;
  async function check() {
    if (busy) return; const cap = get(KEY); if (!cap) return;
    const A = api(); if (!A) return;
    // 23.12.2026: solange eine Suche rechnet oder die Frage nach dem anderen Fenster offen ist, bleibt der Mitschnitt liegen und kommt danach
    if (A.locked()) { if (!told) { told = true; A.switchLock(); } setTimeout(check, 2000); return; }
    told = false;
    busy = true;
    try {
      await take(cap, 'app'); del(KEY);
      if (cap.src === 'app' && !cap.meta) {
        window.HFHKonten?.finishAndroid(true);
        try { window.parent.HFHAccount?.android?.offer(cap); } catch { /* local import still works */ }
      }
    }
    catch (e) { if (cap.src === 'app') window.HFHKonten?.finishAndroid(false); console.warn('kontotake', e); del(KEY); A.toast(de() ? 'Konto-Übernahme fehlgeschlagen' : 'Account import failed', HFHKlar(e)); }
    finally { busy = false; }
  }

  // "Scan-Datei laden": a capture file goes here, a scan file of the HFH-Bot on to the page as before
  document.addEventListener('change', e => {
    const inp = e.target; if (!inp || inp.id !== 'scanFile' || !inp.files || !inp.files[0]) return;
    const f = inp.files[0];
    e.stopImmediatePropagation();
    const rd = new FileReader();
    rd.onload = () => {
      let o = null; try { o = JSON.parse(String(rd.result)); } catch (err) { /* below */ }
      inp.value = '';
      const A = api();
      if (o && o.hfhcap) { take(o, 'datei').catch(err => A && A.toast(de() ? 'Import fehlgeschlagen' : 'Import failed', HFHKlar(err))); return; }
      if (o && o.hfhscan && A && A.scanImport) { takeScan(A, o); return; }
      if (A) A.toast(de() ? 'Import fehlgeschlagen' : 'Import failed', de() ? 'Keine Scan- oder Mitschnitt-Datei' : 'No scan or capture file');
    };
    rd.readAsText(f);
  }, true);

  // "Export / Import" takes a scan, too
  document.addEventListener('click', e => {
    if (!e.target || !e.target.closest || !e.target.closest('#ioimport')) return;
    const A = api(); let o = null; try { o = JSON.parse(document.getElementById('iojson').value); } catch (err) { /* the page says it */ }
    if (o && o.hfhscan && A && A.scanImport) { e.stopImmediatePropagation(); if (!A.switchLock()) takeScan(A, o); } else byHand();
  }, true);

  window.HFHKontoTake = {take, check, load, tidyCoaches, scan: async cap => { const map = await load(); return HFHKonto.toScan(cap, map).scan; }};
  addEventListener('storage', e => { if (e.key === KEY && e.newValue) setTimeout(check, 50); });
  addEventListener('focus', check);
  let n = 0; const t = setInterval(() => { if (api() || ++n > 80) { clearInterval(t); check(); } }, 250);
})();
