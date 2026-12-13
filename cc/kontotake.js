// Konto aus dem Spiel -> "Mein Account" (13.12.2026). Eigenständiges Zusatzskript wie scantake.js.
// Quelle: ein Mitschnitt der Login-Pakete {hfhcap: 1, msgs} (HFH-App Modus "Konto lesen" oder PC-Relay, siehe scan/konto.js).
// 1) "hfh:konto:cap" im localStorage (die App legt ihn dort ab und öffnet den CC-Sim): wird umgerechnet und übernommen.
// 2) "Scan-Datei laden" im CC-Sim nimmt neben der Datei des HFH-Bots auch eine Mitschnitt-Datei (.json mit hfhcap).
// Übernahme über accountImport (dieselbe Logik wie die Scan-Datei des HFH-Bots): Spieler, Potentials, Memories, Coaches,
// Cheers ins Profil "Mein Account"; dazu "hfh:own" (Seite Meine Karten). Ergebnis in "hfh:konto:last".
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
      window.HFHKonto ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = new URL('../scan/konto.js?v=1', here).href; s.onload = ok; s.onerror = () => no(new Error('scan/konto.js fehlt')); document.head.appendChild(s); }),
      fetch(new URL('../scan/data/capmap.json?v=1', here).href).then(r => { if (!r.ok) throw new Error('capmap.json fehlt'); return r.json(); })
    ]).then(([, map]) => map);
    lib.catch(() => { lib = null; });
    return lib;
  }

  async function take(cap, from) {
    const A = api(); if (!A || !A.accountImport) throw new Error(de() ? 'CC-Sim noch nicht bereit' : 'CC sim not ready yet');
    const map = await load();
    const {scan, info} = HFHKonto.toScan(cap, map);
    // coaches: the game's name -> the hub's coach
    const D = typeof A.D === 'function' ? A.D() : A.D, norm = s => String(s || '').toLowerCase().replace(/[^a-z]/g, '');
    if (Array.isArray(scan.coaches) && D && Array.isArray(D.coaches)) {
      for (const c of scan.coaches) { const h = D.coaches.find(x => norm(x.name) === norm(c.name)); c.id = h ? h.id : null; }
      scan.coaches = scan.coaches.filter(c => c.id);
    }
    // scanImport: same as "Scan-Datei laden" (report lines under the button, toast); accountImport throws on errors
    if (A.scanImport) A.scanImport(scan); else A.accountImport(scan);
    if (A.S && A.S.prof !== 'mine') setTimeout(() => A.toast(de() ? 'Gespeichert in „Mein Account“' : 'Saved in "My account"', de() ? 'Oben „Mein Account“ wählen, um es zu sehen' : 'Choose "My account" at the top to see it'), 2600);
    const msg = [`${info.players} Spieler`, `${info.potsWorn + info.pots} Potentials`, `${info.mems} Memories`, `${info.coaches} Coaches`, `${info.cheers} Cheers`];
    set('hfh:own', {v: 1, t: Date.now(), chars: scan.players.map(p => p.id).filter(id => A.ch(id)).sort((a, b) => a - b)});
    set('hfh:konto:last', {t: Date.now(), from: from || cap.src || '', capT: +cap.t || 0, info, msg});
    return msg;
  }

  async function check() {
    if (busy) return; const cap = get(KEY); if (!cap) return;
    if (!api()) return;
    busy = true;
    try { await take(cap, 'app'); del(KEY); }
    catch (e) { console.warn('kontotake', e); del(KEY); const A = api(); if (A) A.toast(de() ? 'Konto-Übernahme fehlgeschlagen' : 'Account import failed', e.message); }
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
      if (o && o.hfhcap) { take(o, 'datei').catch(err => A && A.toast(de() ? 'Import fehlgeschlagen' : 'Import failed', err.message)); return; }
      if (o && o.hfhscan && A && A.scanImport) { A.scanImport(o); return; }
      if (A) A.toast(de() ? 'Import fehlgeschlagen' : 'Import failed', de() ? 'Keine Scan- oder Mitschnitt-Datei' : 'No scan or capture file');
    };
    rd.readAsText(f);
  }, true);

  window.HFHKontoTake = {take, check};
  addEventListener('storage', e => { if (e.key === KEY && e.newValue) setTimeout(check, 50); });
  addEventListener('focus', check);
  let n = 0; const t = setInterval(() => { if (api() || ++n > 80) { clearInterval(t); check(); } }, 250);
})();
